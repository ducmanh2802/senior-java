/*
 * Shared helpers for the serverless functions in api/ (files starting with "_" are not routes on Vercel).
 *
 * Environment variables (Vercel → Project → Settings → Environment Variables):
 *   SUPABASE_URL         accounts: project URL, e.g. https://xxxx.supabase.co
 *   SUPABASE_SECRET_KEY  accounts: secret (service_role) key — server only, never in js/config.js.
 *                        With both set, signed-in users call the API with their session token and each
 *                        call consumes one unit of their daily quota (profiles.ai_daily_limit);
 *                        /api/run has its own budget instead (RUN_LIMITS, consume_run_quota).
 *   APP_PASSCODE         owner/admin fallback — shared secret sent in x-app-passcode, no per-user quota but a GLOBAL
 *                        daily ceiling: PASSCODE_DAILY_LIMIT (default 200 AI calls/day, Asia/Ho_Chi_Minh day), counted in
 *                        Supabase (table passcode_usage + rpc consume_passcode_quota, supabase/schema.sql). Without Supabase,
 *                        or if the rpc is not installed yet, it falls back to a per-instance in-memory counter
 *                        (rolling 24 h, best effort: serverless instances do not share it, so the ceiling is looser).
 *                        At least one of (Supabase, APP_PASSCODE) must be configured.
 *   ANTHROPIC_API_KEY  required for /api/grade
 *   CLAUDE_MODEL       optional, default claude-opus-5-5
 *   WANDBOX_URL        optional, default https://wandbox.org — /api/run compiles & runs Java there (free, no key)
 *   WANDBOX_COMPILER   optional, default openjdk-jdk-21+35 (falls back to the newest OpenJDK Wandbox lists)
 *   RUNNER_URL, RUNNER_TOKEN  optional — own Java runner (runner/README.md); /api/run uses it first, Wandbox as fallback
 *   PAYOS_CLIENT_ID, PAYOS_API_KEY, PAYOS_CHECKSUM_KEY  paid plans via payOS (docs/PAYMENTS.md); missing → /api/pay
 *                        answers 503 not_configured. APP_URL optional (https://your-domain) for payOS return/cancel URLs.
 *   CRON_SECRET          Vercel cron auth ("Authorization: Bearer <CRON_SECRET>") for /api/cron-news and
 *                        /api/pay-reconcile (pending payOS orders → activate_plan when a webhook was lost).
 */
'use strict';

const crypto = require('crypto');

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

function safeEqual(a, b) {
  const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || ''));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

// Best-effort per-instance limiter: serverless instances are short-lived; auth + quota are the real guard.
const hits = new Map();
function rateLimited(key, max, windowMs) {
  const now = Date.now();
  const list = (hits.get(key) || []).filter(t => now - t < windowMs);
  list.push(now);
  hits.set(key, list);
  return list.length > max;
}

function supabaseConfigured() {
  return !!(process.env.SUPABASE_URL && (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY));
}

/** fetch against Supabase with the server key (new sb_secret_ keys go in apikey only; legacy JWT keys also as Bearer). */
function supabase(path, init) {
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  const headers = Object.assign({ apikey: key, 'Content-Type': 'application/json' }, init && init.headers);
  if (key.startsWith('eyJ') && !headers.Authorization) headers.Authorization = 'Bearer ' + key;
  return fetch(process.env.SUPABASE_URL.replace(/\/+$/, '') + path, Object.assign({}, init, { headers, signal: AbortSignal.timeout(10000) }));
}

/** Resolve the Supabase user from "Authorization: Bearer <access token>". Returns {id, email} or null. */
async function userFromToken(req) {
  const m = /^Bearer\s+(\S+)$/.exec(String(req.headers.authorization || ''));
  if (!m || !supabaseConfigured()) return null;
  const r = await supabase('/auth/v1/user', { headers: { Authorization: 'Bearer ' + m[1] } });
  if (!r.ok) return null;
  const u = await r.json();
  return u && u.id ? { id: u.id, email: u.email } : null;
}

/** Atomically take one unit of today's quota. Returns the new count, or -1 when the limit is reached. */
async function consumeQuota(userId, kind) {
  const r = await supabase('/rest/v1/rpc/consume_ai_quota', { method: 'POST', body: JSON.stringify({ p_user: userId, p_kind: kind }) });
  if (!r.ok) throw new Error('consume_ai_quota ' + r.status);
  return Number(await r.json());
}

/**
 * Common request gate: method, rate limit, authentication, JSON body.
 * Auth: a Supabase session token or the owner passcode. Call charge() once the input is validated.
 * Returns { body, user } — user is null for passcode / public calls — or null after sending an error.
 */
async function guard(req, res, { maxPerMinute = 20, auth = true, method = 'POST' } = {}) {
  if (req.method !== method) { send(res, 405, { error: 'Chỉ hỗ trợ ' + method }); return null; }
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (rateLimited(ip, maxPerMinute, 60000)) { send(res, 429, { error: 'Gửi quá nhanh, thử lại sau ít phút' }); return null; }

  let user = null;
  if (auth) {
    const hasToken = /^Bearer\s/.test(String(req.headers.authorization || ''));
    const hasPass = !!req.headers['x-app-passcode'];
    if (!supabaseConfigured() && !process.env.APP_PASSCODE) {
      send(res, 503, { error: 'Server chưa cấu hình đăng nhập (SUPABASE_*) hoặc APP_PASSCODE', code: 'not_configured' }); return null;
    }
    if (hasToken) {
      try { user = await userFromToken(req); } catch (e) { send(res, 502, { error: 'Không kiểm tra được phiên đăng nhập, thử lại sau' }); return null; }
      if (!user) { send(res, 401, { error: 'Phiên đăng nhập hết hạn, hãy đăng nhập lại', code: 'bad_token' }); return null; }
    } else if (hasPass) {
      if (!process.env.APP_PASSCODE || !safeEqual(req.headers['x-app-passcode'], process.env.APP_PASSCODE)) {
        send(res, 401, { error: 'Sai mật mã truy cập', code: 'bad_passcode' }); return null;
      }
      res.__passcode = true;   // charge() applies the global daily ceiling to passcode callers
    } else {
      send(res, 401, { error: 'Đăng nhập để dùng tính năng này', code: 'no_auth' }); return null;
    }
  }

  let body = {};
  if (method === 'POST') {
    body = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
    if (!body || typeof body !== 'object') { send(res, 400, { error: 'Body JSON không hợp lệ' }); return null; }
  }

  return { body, user };
}

/**
 * Take one unit of the signed-in user's daily AI quota (passcode callers have no quota).
 * Returns true to continue, false after sending the error response.
 */
/** Global per-day ceiling for the shared owner passcode (PASSCODE_DAILY_LIMIT, default 200). Returns false after sending 429. */
async function chargePasscode(res, kind) {
  const limit = Math.max(1, Number(process.env.PASSCODE_DAILY_LIMIT) || 200);
  let over = false, done = false;
  if (supabaseConfigured()) {
    try {
      const r = await supabase('/rest/v1/rpc/consume_passcode_quota', { method: 'POST', body: JSON.stringify({ p_limit: limit }) });
      if (r.ok) { over = Number(await r.json()) < 0; done = true; }
      else console.error('consume_passcode_quota ' + r.status + ' (run the SQL in supabase/schema.sql); using the in-memory limiter');
    } catch (e) { console.error('consume_passcode_quota failed; using the in-memory limiter', e && e.message); }
  }
  if (!done) over = rateLimited('passcode-daily', limit, 24 * 3600 * 1000);
  if (over) {
    send(res, 429, { error: 'Mật mã chung đã dùng hết hạn mức AI của hôm nay. Quay lại vào ngày mai hoặc đăng nhập bằng tài khoản riêng.', code: 'quota_exceeded', kind });
    return false;
  }
  return true;
}

async function charge(res, user, kind) {
  if (!user) return res && res.__passcode ? chargePasscode(res, kind) : true;
  let used;
  try { used = await consumeQuota(user.id, kind); } catch (e) { console.error(e); send(res, 502, { error: 'Không kiểm tra được hạn mức, thử lại sau' }); return false; }
  if (used < 0) {
    const error = kind === 'interview'
      ? 'Bạn đã dùng hết lượt phỏng vấn AI của tuần/tháng này. Nâng cấp Pro hoặc mua gói 5 phiên ở trang Bảng giá.'
      : 'Bạn đã dùng hết lượt AI hôm nay. Quay lại vào ngày mai, hoặc nâng cấp Pro (40 lượt/ngày) ở trang Bảng giá.';
    send(res, 429, { error, code: 'quota_exceeded', kind });
    return false;
  }
  return true;
}

// ---------- code runs (/api/run): own budget, NOT the AI quota (T3326) ----------
/**
 * Single source of truth for code-run limits (docs/PAYMENTS.md quotes these). Passed to the SQL function
 * consume_run_quota (supabase/schema.sql), which records runs in ai_usage kind 'run' without touching
 * ai_daily_limit. Passcode callers (owner) are not limited here; the per-IP guard() limit still applies.
 */
const RUN_LIMITS = Object.freeze({ freePerDay: 60, proPerDay: 300, perMinute: 10 });

// Fallback burst limiter used only while the consume_run_quota migration has not been applied yet.
const runHits = new Map();

/**
 * Take one code run for a signed-in user. Returns true to continue, false after sending the error response.
 * Errors: 429 code 'run_quota_exceeded' (daily) or 'run_rate_limited' (burst, retry_after seconds).
 */
async function chargeRun(res, user) {
  if (!user) return true;
  let r;
  try {
    r = await supabase('/rest/v1/rpc/consume_run_quota', {
      method: 'POST',
      body: JSON.stringify({ p_user: user.id, p_daily_free: RUN_LIMITS.freePerDay, p_daily_pro: RUN_LIMITS.proPerDay, p_per_minute: RUN_LIMITS.perMinute }),
    });
  } catch (e) { console.error(e); send(res, 502, { error: 'Không kiểm tra được hạn mức chạy code, thử lại sau' }); return false; }
  if (r.status === 404) {
    // migration not applied yet (PGRST202 function not found): keep runs free of the AI quota, limit bursts in memory
    console.warn('consume_run_quota missing: run supabase/schema.sql (T3326). Using in-memory burst limit only.');
    if (rateLimited('run:' + user.id, RUN_LIMITS.perMinute, 60000)) return runLimited(res);
    return true;
  }
  if (!r.ok) { console.error('consume_run_quota ' + r.status); send(res, 502, { error: 'Không kiểm tra được hạn mức chạy code, thử lại sau' }); return false; }
  const used = Number(await r.json().catch(() => NaN));
  if (!Number.isFinite(used)) { send(res, 502, { error: 'Không kiểm tra được hạn mức chạy code, thử lại sau' }); return false; }
  if (used === -2) return runLimited(res);
  if (used < 0) {
    send(res, 429, {
      error: 'Bạn đã chạy code hết ' + RUN_LIMITS.freePerDay + ' lần (Free) / ' + RUN_LIMITS.proPerDay + ' lần (Pro) của hôm nay. Bạn vẫn có thể tải Main.java về chạy trên máy, hoặc nâng cấp Pro.',
      code: 'run_quota_exceeded', kind: 'run', limits: RUN_LIMITS,
    });
    return false;
  }
  return true;
}

function runLimited(res) {
  res.setHeader('Retry-After', '60');
  send(res, 429, { error: 'Chạy code quá nhanh (tối đa ' + RUN_LIMITS.perMinute + ' lần/phút). Đợi khoảng 1 phút rồi thử lại.', code: 'run_rate_limited', kind: 'run', retry_after: 60 });
  return false;
}

// ---------- paid plans (payOS) ----------
/**
 * Server-side price table (VND). The client only sends a product id; amount / days / credits come from here.
 * description: text shown in the bank transfer; payOS allows only 9 characters for bank accounts not linked
 * through payOS, so keep it ≤ 9 (A–Z, 0–9, space).
 */
const PRODUCTS = Object.freeze({
  pro_1m:      Object.freeze({ amount: 99000,  planDays: 30,  credits: 0, creditDays: 0,  description: 'SJP PRO1M' }),
  pro_3m:      Object.freeze({ amount: 249000, planDays: 90,  credits: 0, creditDays: 0,  description: 'SJP PRO3M' }),
  pro_12m:     Object.freeze({ amount: 699000, planDays: 365, credits: 0, creditDays: 0,  description: 'SJP PRO1Y' }),
  interview_5: Object.freeze({ amount: 49000,  planDays: 0,   credits: 5, creditDays: 90, description: 'SJP IV5' }),
});

function payosConfigured() {
  return !!(process.env.PAYOS_CLIENT_ID && process.env.PAYOS_API_KEY && process.env.PAYOS_CHECKSUM_KEY);
}

function hmacHex(key, text) {
  return crypto.createHmac('sha256', String(key)).update(String(text), 'utf8').digest('hex');
}

/** Signature for POST /v2/payment-requests: the 5 fields sorted alphabetically, "k=v&k=v" (payOS docs). */
function payosRequestSignature(key, o) {
  return hmacHex(key, 'amount=' + o.amount + '&cancelUrl=' + o.cancelUrl + '&description=' + o.description +
    '&orderCode=' + o.orderCode + '&returnUrl=' + o.returnUrl);
}

function sortObj(o) {
  return Object.keys(o).sort().reduce((acc, k) => { acc[k] = o[k]; return acc; }, {});
}

/** Signature of a webhook "data" object: keys sorted, null/undefined → '', arrays as JSON of key-sorted objects. */
function payosDataSignature(key, data) {
  const parts = Object.keys(data || {}).filter(k => data[k] !== undefined).sort().map(k => {
    let v = data[k];
    if (Array.isArray(v)) v = JSON.stringify(v.map(x => (x && typeof x === 'object' && !Array.isArray(x) ? sortObj(x) : x)));
    else if (v && typeof v === 'object') v = JSON.stringify(sortObj(v));
    if (v === null || v === undefined || v === 'null' || v === 'undefined') v = '';
    return k + '=' + v;
  });
  return hmacHex(key, parts.join('&'));
}

/** Constant-time check of a hex HMAC (case-insensitive). */
function verifyHmac(expectedHex, givenHex) {
  const a = String(expectedHex || '').toLowerCase(), b = String(givenHex || '').toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(b)) return false;
  return safeEqual(a, b);
}

function str(v, max) {
  if (v == null) return '';
  return String(v).slice(0, max);
}

module.exports = { send, guard, charge, chargeRun, RUN_LIMITS, str, supabase, supabaseConfigured, userFromToken, safeEqual,
  PRODUCTS, payosConfigured, hmacHex, payosRequestSignature, payosDataSignature, verifyHmac };
