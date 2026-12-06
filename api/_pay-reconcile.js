/*
 * GET /api/pay-reconcile — Vercel cron (vercel.json "crons", daily 01:15 UTC: Hobby plans allow only daily crons and
 *   fail the deploy on anything more frequent; on Vercel Pro switch to hourly "15 * * * *"). Safety net for lost webhooks.
 * See docs/PAYMENTS.md §6.
 * Not a function of its own: the Hobby plan allows at most 12 functions per deployment, and as api/pay-reconcile.js
 * (the 13th) every deploy failed from 2026-12-02 to 2026-12-06. vercel.json rewrites /api/pay-reconcile to
 * /api/pay?job=reconcile, and api/pay.js hands that request to this handler.
 *
 * Auth:  Vercel cron sends "Authorization: Bearer <CRON_SECRET>" (same scheme as api/cron-news.js).
 *        CRON_SECRET missing → 503 not_configured; wrong / missing header → 401.
 * Needs: PAYOS_CLIENT_ID, PAYOS_API_KEY, PAYOS_CHECKSUM_KEY, SUPABASE_URL, SUPABASE_SECRET_KEY → else 503 not_configured.
 *
 * For each payments row with status 'pending', created between 48 h and 10 min ago (oldest first, ≤ BATCH):
 *   GET https://api-merchant.payos.vn/v2/payment-requests/{orderCode}  (x-client-id / x-api-key)
 *   data.status 'PAID' and data.amount == row.amount and data.amountPaid >= row.amount
 *       → RPC activate_plan(order_code, amount, reference, minimal raw) — the same atomic, idempotent function the
 *         webhook calls, so a webhook arriving at the same time cannot grant twice ('duplicate').
 *   PAID with any amount mismatch → skipped (logged with the order code only), left pending for a human.
 *   'CANCELLED' / 'EXPIRED' → row set to 'cancelled' (only while still pending).
 *   anything else (PENDING, PROCESSING, UNDERPAID…) or a payOS / network error → nothing changes.
 * The payOS response is trusted because it comes straight from payOS over TLS with our API key; payOS does not
 * document how to verify the response "signature" of this endpoint, so it is not checked here.
 * Never logs keys, headers or payer bank details.
 */
'use strict';

const { send, supabase, supabaseConfigured, payosConfigured, safeEqual } = require('./_lib');

const PAYOS_URL = 'https://api-merchant.payos.vn/v2/payment-requests/';
const MIN_AGE_MS = 10 * 60 * 1000;
const MAX_AGE_MS = 48 * 60 * 60 * 1000;
const BATCH = 40;
const BUDGET_MS = 50000;   // stop starting new orders after this, keep well under the function timeout

async function pendingOrders(now) {
  const older = encodeURIComponent(new Date(now - MIN_AGE_MS).toISOString());
  const newer = encodeURIComponent(new Date(now - MAX_AGE_MS).toISOString());
  const r = await supabase('/rest/v1/payments?select=order_code,amount,created_at&status=eq.pending' +
    '&created_at=lt.' + older + '&created_at=gt.' + newer + '&order=created_at.asc&limit=' + BATCH);
  if (!r.ok) throw new Error('payments select ' + r.status);
  const rows = await r.json();
  return Array.isArray(rows) ? rows : [];
}

/** payOS payment link info → data object, or null on any error. */
async function payosInfo(orderCode) {
  try {
    const r = await fetch(PAYOS_URL + encodeURIComponent(String(orderCode)), {
      headers: { 'x-client-id': process.env.PAYOS_CLIENT_ID, 'x-api-key': process.env.PAYOS_API_KEY },
      signal: AbortSignal.timeout(10000),
    });
    const out = await r.json().catch(() => null);
    if (!r.ok || !out || String(out.code) !== '00' || !out.data || typeof out.data !== 'object') {
      console.warn('pay-reconcile: payOS', orderCode, r.status, out && out.code);
      return null;
    }
    return out.data;
  } catch (e) {
    console.warn('pay-reconcile: payOS', orderCode, e && e.name);
    return null;
  }
}

function firstReference(data) {
  const list = Array.isArray(data.transactions) ? data.transactions : [];
  const t = list.find(x => x && x.reference);
  return t ? String(t.reference).slice(0, 100) : null;
}

async function activate(orderCode, amount, data) {
  const ref = firstReference(data);
  const r = await supabase('/rest/v1/rpc/activate_plan', {
    method: 'POST',
    body: JSON.stringify({
      p_order_code: orderCode, p_amount: amount, p_ref: ref,
      // no transactions[] / counter-account fields: they hold the payer's bank details
      p_raw: { source: 'reconcile', status: data.status, amount: data.amount, amountPaid: data.amountPaid,
        paymentLinkId: data.id || null, reference: ref },
    }),
  });
  if (!r.ok) throw new Error('activate_plan ' + r.status);
  return String(await r.json());
}

async function markCancelled(orderCode) {
  const r = await supabase('/rest/v1/payments?order_code=eq.' + orderCode + '&status=eq.pending', {
    method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ status: 'cancelled' }),
  });
  if (!r.ok) throw new Error('payments cancel ' + r.status);
}

/** One order → 'activated' | 'duplicate' | 'amount_mismatch' | 'cancelled' | 'pending' | 'error' | other activate_plan result. */
async function reconcileOne(row) {
  const orderCode = Number(row.order_code), amount = Number(row.amount);
  if (!Number.isSafeInteger(orderCode) || orderCode <= 0 || !Number.isSafeInteger(amount)) return 'error';
  const data = await payosInfo(orderCode);
  if (!data) return 'error';
  if (Number(data.orderCode) !== orderCode) return 'error';
  const status = String(data.status || '').toUpperCase();
  try {
    if (status === 'PAID') {
      if (Number(data.amount) !== amount || !(Number(data.amountPaid) >= amount)) {
        console.warn('pay-reconcile: amount mismatch, order', orderCode);
        return 'amount_mismatch';
      }
      return await activate(orderCode, amount, data);
    }
    if (status === 'CANCELLED' || status === 'EXPIRED') { await markCancelled(orderCode); return 'cancelled'; }
    return 'pending';
  } catch (e) {
    console.error('pay-reconcile:', orderCode, e && e.message);
    return 'error';
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    console.error('pay-reconcile: CRON_SECRET is not set (add it in Vercel env, then redeploy)');
    return send(res, 503, { error: 'CRON_SECRET not configured', code: 'not_configured' });
  }
  if (!safeEqual(req.headers.authorization || '', 'Bearer ' + secret)) {
    return send(res, 401, { error: 'invalid cron secret', code: 'unauthorized' });
  }
  if (!payosConfigured() || !supabaseConfigured()) {
    return send(res, 503, { error: 'Thanh toán chưa cấu hình', code: 'not_configured' });
  }

  const started = Date.now();
  let rows;
  try { rows = await pendingOrders(started); } catch (e) {
    console.error('pay-reconcile:', e && e.message);
    return send(res, 502, { error: 'Không đọc được danh sách đơn', code: 'db_error' });
  }

  const counts = {};
  let checked = 0;
  for (const row of rows) {
    if (Date.now() - started > BUDGET_MS) break;
    const result = await reconcileOne(row);
    counts[result] = (counts[result] || 0) + 1;
    checked++;
  }
  console.log('pay-reconcile: pending ' + rows.length + ', checked ' + checked + ', ' + JSON.stringify(counts));
  return send(res, 200, { ok: true, pending: rows.length, checked, results: counts });
};

module.exports._test = { reconcileOne, firstReference };
