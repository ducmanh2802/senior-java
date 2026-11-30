# T3003 — Thanh toán payOS (VietQR) + trang #/pricing + gói Pro

Status: DONE
Agent: claude
Owns: `api/pay.js`, `api/pay-webhook.js`, `api/_lib.js`, `api/_claude.js`, `api/grade.js`, `api/interview.js`, `api/coach.js`, `api/jd.js`, `api/me.js`, `supabase/schema.sql`, `js/core/auth.js`, `js/core/ai.js`, `js/views/pricing.js`, `css/views/pricing.css`, `index.html`, `js/core/data-manifest.js`, `js/core/i18n.js`, `docs/PAYMENTS.md`

Người dùng duyệt kế hoạch trong `docs/MONETIZE.md` mục 3–4 (bảng giá: Free / Pro 99k tháng / 249k 3 tháng / 699k năm / gói 5 phỏng vấn 49k). Làm theo thiết kế mục 4, chế độ thử: chạy được khi chưa có key (trả lỗi `not_configured` thân thiện).

## Notes

Done (claude, 2026-11-30). Test-safe: no payOS keys → POST /api/pay 503 not_configured, #/pricing shows "Thanh toán chưa mở".

Files changed: supabase/schema.sql (appended idempotent T3003 section), api/_lib.js (PRODUCTS price table, payOS sign/verify helpers, quota message per kind), api/pay.js (new: POST create order + payOS link; GET return/cancel redirect), api/pay-webhook.js (new), js/core/auth.js (App.pay: checkout/plan/order/orders; profile() reads plan columns with fallback; usageToday() excludes interviews, Pro limit), js/core/ai.js (quota_exceeded error links to #/pricing), js/views/pricing.js + css/views/pricing.css (new), js/core/data-manifest.js (views + route), index.html (nav entry in "Sự nghiệp"), js/core/i18n.js (nav.pricing/navd.pricing vi+en), docs/PAYMENTS.md (setup, flow, test, security).
Not changed: api/me.js (profile is read client-side via Supabase RLS), api/_claude.js, grade/interview/coach/jd.js (they already go through charge(); plan logic lives in SQL consume_ai_quota).

Env: PAYOS_CLIENT_ID, PAYOS_API_KEY, PAYOS_CHECKSUM_KEY, APP_URL (optional). Owner must run supabase/schema.sql and register webhook https://<domain>/api/pay-webhook (docs/PAYMENTS.md).

Decisions: interview pack = 5 credits valid 90 days from the latest pack purchase (stacking, expiry reset). Interviews now have their own allowance (free 2/week Mon–Sun VN time, Pro 30/calendar month, then credits) and no longer count toward the daily AI quota → fixes the "1 daily unit = 24-answer interview" loophole. Free daily AI default lowered to 3 for NEW profiles only; existing rows keep their limit (optional UPDATE in docs). Pro = max(ai_daily_limit, 40). returnUrl goes through GET /api/pay → 302 /#/pricing/paid/<order>, because payOS appends ?code=00 which supabase-js PKCE would treat as an auth callback.

Verified: node --check on all changed JS; temp Node tests (scratchpad, outside repo): payosDataSignature reproduces the payOS docs example (key 1a54…7675 → 412e915d…aa03), request signature string, price table, verifyHmac; handlers with mocked fetch: unconfigured 503, passcode/no user 401, bad product 400, payOS body (amount from server, description ≤ 9 chars), webhook bad sig 400, valid 200 activated, duplicate 200, non-success ignored, DB error 500 (retry), counterAccount fields stripped, return redirect only accepts digits. check-budget OK. validate: only pre-existing errors (q-java.js syntax error from another uncommitted edit → path.js missing ids, index-light stale), none from this task.
Unverified: real payOS call / webhook (no keys), SQL not executed against Postgres (review the migration before running), UI not opened in a browser (per rules).

Proposals for other owners: js/views/account.js show plan + App.pay.orders(); js/views/interview.js 'ai.interview.error.quotaExceeded' says "daily" — should say weekly/monthly + link #/pricing; js/views/legal.js add payment/refund terms; api/status.js could report payments configured; cron reconciliation of pending orders (GET /v2/payment-requests/{id}); plan-based MAX_TURNS (free 12) and Claude-first provider for Pro in api/_claude.js.Reviewed-by: verify-only (code/UI task)
