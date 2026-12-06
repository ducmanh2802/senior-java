/*
 * POST /api/pay — create a payOS (VietQR) checkout for a paid plan. See docs/PAYMENTS.md.
 *
 * Body:     { product: 'pro_1m' | 'pro_3m' | 'pro_12m' | 'interview_5' }
 * Auth:     "Authorization: Bearer <Supabase session access token>" (the owner passcode cannot buy).
 * Response: { orderCode, product, amount, checkoutUrl, qrCode }
 *
 * GET /api/pay?r=paid|cancel&o=<orderCode> — payOS returnUrl / cancelUrl. payOS appends its own query
 * (code=00&id=…&status=…&orderCode=…); a "code" param on the page URL would be mistaken by supabase-js for a
 * PKCE sign-in callback, so the browser lands here first and is redirected (302, fixed path) to
 * /#/pricing/paid/<orderCode> or /#/pricing/cancel/<orderCode>. This redirect grants nothing.
 *
 * The price comes from PRODUCTS in api/_lib.js, never from the client. A 'pending' row is written to
 * public.payments first; the plan is granted only by the signed webhook (api/pay-webhook.js), never by
 * the browser coming back on returnUrl.
 * Env: PAYOS_CLIENT_ID, PAYOS_API_KEY, PAYOS_CHECKSUM_KEY (+ SUPABASE_*); missing → 503 { code: 'not_configured' }.
 *      APP_URL optional: site origin for returnUrl / cancelUrl (default: the request's host).
 */
'use strict';

const crypto = require('crypto');
const { send, guard, supabase, supabaseConfigured, PRODUCTS, payosConfigured, payosRequestSignature } = require('./_lib');
const reconcile = require('./_pay-reconcile');   // cron /api/pay-reconcile, rewritten here (12-function Hobby limit)

const PAYOS_URL = 'https://api-merchant.payos.vn/v2/payment-requests';
const LINK_MINUTES = 30;

function siteOrigin(req) {
  const env = String(process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (/^https?:\/\/[^/\s]+$/.test(env)) return env;
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  if (!/^[a-z0-9.-]+(:\d+)?$/i.test(host)) return null;
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host);
  return (local ? 'http://' : 'https://') + host;
}

// random, non-sequential, fits a JS safe integer and a Postgres bigint
const newOrderCode = () => crypto.randomInt(1e9, 2 ** 47);

async function markFailed(orderCode) {
  try {
    await supabase('/rest/v1/payments?order_code=eq.' + orderCode + '&status=eq.pending', {
      method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ status: 'failed' }),
    });
  } catch (e) { /* best effort */ }
}

/** GET: payOS return / cancel → hash route of the pricing page (works even when payOS is not configured). */
function returnRedirect(req, res) {
  const q = new URL(String(req.url || '/'), 'http://x').searchParams;
  const which = q.get('r') === 'cancel' || q.get('cancel') === 'true' ? 'cancel' : 'paid';
  const digits = v => (/^\d{1,16}$/.test(v || '') ? v : '');
  const order = digits(q.get('o')) || digits(q.get('orderCode'));
  res.statusCode = 302;
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Location', '/#/pricing/' + which + (order ? '/' + order : ''));
  res.end();
}

module.exports = async function handler(req, res) {
  // vercel.json rewrites the cron path /api/pay-reconcile to /api/pay?job=reconcile; that handler checks CRON_SECRET
  if (req.query && req.query.job === 'reconcile') return reconcile(req, res);
  if (req.method === 'GET') return returnRedirect(req, res);
  if (!payosConfigured() || !supabaseConfigured()) {
    return send(res, 503, { error: 'Thanh toán chưa mở (server chưa cấu hình payOS)', code: 'not_configured' });
  }
  const ctx = await guard(req, res, { maxPerMinute: 6 });
  if (!ctx) return;
  if (!ctx.user) return send(res, 401, { error: 'Đăng nhập để mua gói', code: 'no_auth' });

  const productId = String(ctx.body.product || '');
  const product = Object.prototype.hasOwnProperty.call(PRODUCTS, productId) ? PRODUCTS[productId] : null;
  if (!product) return send(res, 400, { error: 'Gói không hợp lệ', code: 'bad_product' });

  const origin = siteOrigin(req);
  if (!origin) return send(res, 400, { error: 'Không xác định được địa chỉ trang' });

  const orderCode = newOrderCode();
  const returnUrl = origin + '/api/pay?r=paid&o=' + orderCode;
  const cancelUrl = origin + '/api/pay?r=cancel&o=' + orderCode;

  // 1) pending order row (server key; RLS lets the user only read it)
  try {
    const r = await supabase('/rest/v1/payments', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({
        order_code: orderCode, user_id: ctx.user.id, product: productId, amount: product.amount,
        plan_days: product.planDays, credits: product.credits, credit_days: product.creditDays, status: 'pending',
      }),
    });
    if (!r.ok) {
      console.error('payments insert', r.status, (await r.text().catch(() => '')).slice(0, 300));
      return send(res, 502, { error: 'Không tạo được đơn hàng (đã chạy migration trong supabase/schema.sql chưa?)' });
    }
  } catch (e) {
    console.error('payments insert', e && e.message);
    return send(res, 502, { error: 'Không kết nối được máy chủ dữ liệu' });
  }

  // 2) payOS payment link
  const payload = {
    orderCode, amount: product.amount, description: product.description, returnUrl, cancelUrl,
    expiredAt: Math.floor(Date.now() / 1000) + LINK_MINUTES * 60,
  };
  payload.signature = payosRequestSignature(process.env.PAYOS_CHECKSUM_KEY, payload);
  let out;
  try {
    const r = await fetch(PAYOS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-client-id': process.env.PAYOS_CLIENT_ID, 'x-api-key': process.env.PAYOS_API_KEY },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000),
    });
    out = await r.json().catch(() => null);
    if (!r.ok || !out || out.code !== '00' || !out.data || !out.data.checkoutUrl) {
      // payOS error codes/descriptions carry no secrets; never log the request headers
      console.error('payOS create', r.status, out && out.code, out && out.desc);
      await markFailed(orderCode);
      return send(res, 502, { error: 'Cổng thanh toán từ chối tạo đơn' + (out && out.desc ? ': ' + String(out.desc).slice(0, 120) : ''), code: 'payos_error' });
    }
  } catch (e) {
    console.error('payOS create', e && e.message);
    await markFailed(orderCode);
    return send(res, 502, { error: 'Không kết nối được cổng thanh toán, thử lại sau', code: 'payos_error' });
  }

  if (out.data.paymentLinkId) {
    // awaited: a serverless instance may be frozen right after the response
    await supabase('/rest/v1/payments?order_code=eq.' + orderCode, {
      method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ payment_link_id: String(out.data.paymentLinkId).slice(0, 100) }),
    }).catch(() => {});
  }

  return send(res, 200, {
    orderCode, product: productId, amount: product.amount,
    checkoutUrl: out.data.checkoutUrl, qrCode: out.data.qrCode || null,
  });
};

module.exports._test = { siteOrigin, newOrderCode, returnRedirect };
