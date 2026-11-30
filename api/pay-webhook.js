/*
 * POST /api/pay-webhook — payOS payment notification. See docs/PAYMENTS.md.
 *
 * payOS body: { code, desc, success, data: { orderCode, amount, description, reference, paymentLinkId, code, desc,
 *               counterAccount…, … }, signature }
 * signature = HMAC_SHA256(PAYOS_CHECKSUM_KEY, data fields sorted by key as "k=v&k=v") — hex (payOS docs,
 * "Kiểm tra dữ liệu với signature"). Checked in constant time BEFORE anything else.
 *
 *   bad / missing signature            → 400
 *   valid, not a success notification  → 200 { ok: true, ignored }
 *   valid, unknown order (also payOS's "confirm webhook URL" test call with a sample order) → 200 { ok: true, result: 'not_found' }
 *   valid, paid                        → RPC activate_plan(order_code, amount, …): atomic + idempotent; a repeated
 *                                        webhook returns 'duplicate' and changes nothing → 200
 *   database error                     → 500 (payOS retries)
 * The plan is never granted from the browser's returnUrl. Counter-account (payer bank) fields are neither logged
 * nor stored.
 */
'use strict';

const { send, supabase, supabaseConfigured, payosConfigured, payosDataSignature, verifyHmac } = require('./_lib');

const PRIVATE_FIELDS = /^(counterAccount|virtualAccount)/;

function readBody(req) {
  let b = req.body;
  if (Buffer.isBuffer(b)) b = b.toString('utf8');
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = null; } }
  return b && typeof b === 'object' ? b : null;
}

function publicData(data) {
  const out = {};
  for (const k of Object.keys(data)) if (!PRIVATE_FIELDS.test(k)) out[k] = data[k];
  return out;
}

module.exports = async function handler(req, res) {
  // a plain GET (someone opening the URL, uptime check) gets a harmless answer
  if (req.method === 'GET' || req.method === 'HEAD') return send(res, 200, { ok: true });
  if (req.method !== 'POST') return send(res, 405, { error: 'Chỉ hỗ trợ POST' });
  if (!payosConfigured() || !supabaseConfigured()) return send(res, 503, { error: 'Thanh toán chưa cấu hình', code: 'not_configured' });

  const body = readBody(req);
  if (!body || !body.data || typeof body.data !== 'object' || Array.isArray(body.data)) return send(res, 400, { error: 'Payload không hợp lệ' });

  const expected = payosDataSignature(process.env.PAYOS_CHECKSUM_KEY, body.data);
  if (!verifyHmac(expected, body.signature)) {
    console.warn('pay-webhook: bad signature');
    return send(res, 400, { error: 'Sai chữ ký', code: 'bad_signature' });
  }

  const d = body.data;
  const orderCode = Number(d.orderCode);
  const amount = Number(d.amount);
  const success = String(body.code) === '00' && String(d.code) === '00' && body.success !== false;
  if (!success || !Number.isSafeInteger(orderCode) || orderCode <= 0 || !Number.isSafeInteger(amount) || amount <= 0) {
    return send(res, 200, { ok: true, ignored: true });
  }

  let result;
  try {
    const r = await supabase('/rest/v1/rpc/activate_plan', {
      method: 'POST',
      body: JSON.stringify({
        p_order_code: orderCode, p_amount: amount,
        p_ref: d.reference ? String(d.reference).slice(0, 100) : null,
        p_raw: publicData(d),
      }),
    });
    if (!r.ok) {
      console.error('activate_plan', r.status, (await r.text().catch(() => '')).slice(0, 300));
      return send(res, 500, { error: 'activate_plan failed' });
    }
    result = await r.json();
  } catch (e) {
    console.error('activate_plan', e && e.message);
    return send(res, 500, { error: 'activate_plan failed' });
  }

  if (result !== 'activated' && result !== 'duplicate') console.warn('pay-webhook: order', orderCode, result);
  return send(res, 200, { ok: true, result });
};

module.exports._test = { publicData, readBody };
