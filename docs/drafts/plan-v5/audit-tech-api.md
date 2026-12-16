# Bảo mật, chi phí và hàm serverless api/

Tóm tắt: api/ có 11 hàm route (status, run, pay, pay-webhook, me, news, grade, jd, interview, coach, cron-news) và 4 helper nội bộ (_lib, _claude, _feeds, _pay-reconcile). Vercel Hobby giới hạn 12 hàm/một triển khai, nên chỉ còn 1 chỗ trống. Mô hình bảo mật dựa vào Supabase RLS (mỗi user chỉ đọc/ghi dữ liệu của mình), JWT session cho /api có auth, HMAC constant-time cho webhook payOS, session token ký HMAC cho phỏng vấn AI, và giới hạn tốc độ per-IP trong _lib.js (best-effort vì serverless instance không chia sẻ bộ nhớ). Không có secret nào gửi về client. Hạn mức AI được tính per-user qua Supabase RPC (consume_ai_quota), code run có ngân sách riêng (consume_run_quota), passcode chung có tủ đọc toàn cầu (consume_passcode_quota). Chưa có test tự động cho bất kỳ hàm api/ nào.

## Điểm mạnh

- Không lộ secret ở client: ANTHROPIC_API_KEY, SUPABASE_SECRET_KEY, PAYOS_* chỉ nằm ở env Vercel; js/config.js chỉ chứa Supabase URL + anon key (mà RLS cần). api/_lib.js không ghi log header hay chi tiết thanh toán (pay-webhook, pay.js dòng 117).
- Webhook payOS xác thực chữ ký HMAC constant-time trước khi xử lý bất kỳ gì (api/pay-webhook.js:47-50); trường counterAccount/virtualAccount không được lưu hay log (PRIVATE_FIELDS, api/pay-webhook.js:22-34).
- Session token phỏng vấn ký HMAC, gán với user, hiệu lực 90 phút, tối đa 24 lượt (api/interview.js:26-48, 252-256); summary yêu cầu token hợp lệ, trả bad_session nếu hết hạn.
- RLS Supabase hạn chế mọi bảng (profiles, user_state, ai_usage, payments, news_items, job_digest) chỉ lấy/ghi của chủ sở hữu (supabase/schema.sql); hàm consume_ai_quota/consume_run_quota/consume_passcode_quota/activate_plan chạy với security definer, browser role không gọi được.
- Tách ngân sách: code run dùng consume_run_quota (RUN_LIMITS free 60/ngày, pro 300/ngày), không吃 vào ai_daily_limit (api/_lib.js:164-206, schema.sql T3326); phỏng vấn dùng kind 'interview' riêng (free 2/tuần, pro 30/tháng, credits 5/90 ngày).
- Xử lý lỗi không rò stack trace: guard() và các handler trả thông điệp chung (401/403/429/502/503 có code), ai.js bắt lỗi và hiển thị qua App.ui.error(e).
- payOS redirect (/api/pay?r=paid|cancel) không cấp quyền gì, chỉ điều hướng về trang pricing (api/pay.js:49-58); plan chỉ được kích hoạt bởi webhook đã ký hoặc reconcile cron (không từ trình duyệt quay lại).

## Lỗ hổng & đề xuất

### TA-01 — Gần hết chỗ 함수 Vercel Hobby (11/12, chỉ còn 1)
- Tác động: high · Effort: S · Ai làm: integrator
- Bằng chứng: 11 file route trong api/ (status, run, pay, pay-webhook, me, news, grade, jd, interview, coach, cron-news) = 11 hàm, giới hạn 12 trên Hobby. api/_pay-reconcile.js không phải hàm riêng: vercel.json rewrite /api/pay-reconcile → /api/pay?job=reconcile, api/pay.js dispatch qua handler này (đã tránh lỗi deploy từ 2026-12-02 đến 2026-12-06 khi hàm thứ 13 gây fail). Chỉ còn 1 chỗ trống.
- Đề xuất: Không tạo file api/ mới. Cần thêm endpoint thì gộp vào hàm hiện có (thêm action vào /api/coach, /api/grade, hoặc /api/pay) thay vì file riêng; nếu thật sự cần hàm thứ 12 thì xếp ưu tích cao nhất và không thêm nữa.

### TA-02 — Không có test tự động cho bất kỳ hàm api/ nào
- Tác động: medium · Effort: M · Ai làm: integrator
- Bằng chứng: scripts/ có test-lessons, test-algos, test-bugs, test-cleancode, test-clean, test-ai-shape, test-providers, test-openrouter, test-sync, test-rls… nhưng không có file test-* nào cho api/*.js. Các hàm grade, interview, jd, coach, pay, pay-webhook, me, run, news, digest, status chưa được kiểm thử tự động; một thay đổi sai trong _lib.js (guard, charge, verifyHmac) có thể xuống production mà không phát hiện sớm.
- Đề xuất: Viết test cho các hàm không cần tiền AI (status, run với mock fetch, pay-webhook chữ ký, me, digest, news) dùng Node assert hoặc node --check; rồi tích hợp vào pipeline kiểm tra trước khi deploy.

### TA-03 — Giới hạn tốc độ per-IP chỉ đúng trong mỗi serverless instance
- Tác động: medium · Effort: S · Ai làm: integrator
- Bằng chứng: api/_lib.js rateLimited() dùng Map hits trong bộ nhớ instance (dòng 43-49). Comment trong file tự nhận: "serverless instances are short-lived; auth + quota are the real guard" và "best-effort: serverless instances do not share it, so the ceiling is looser". Một tấn công có thể chia gửi qua nhiều instance để vượt 20 lần/phút (guard mặc định) hoặc 15/10/6 cho các hàm nhạy hơn.
- Đề xuất: Ghi rõ trong tài liệu vận hành rằng rate limit per-IP là best-effort; nếu muốn chặt chắn hơn thì dùng Supabase/Redis counter hoặc Vercel KV. Không bắt buộc sửa code nếu integrator chấp nhận rủi ro hiện tại.

### TA-04 — Mật mã chung APP_PASSCODE lưu dạng plaintext trong localStorage trình duyệt
- Tác động: medium · Effort: S · Ai làm: user/integrator
- Bằng chứng: js/core/ai.js dòng 173-174: getPasscode/setPasscode dùng localStorage.getItem/setItem('sjp.passcode', v). Mật mã này là shared secret của owner, cấp quyền gọi AI không qua hạn mức per-user (chargePasscode, api/_lib.js:126-142). Nếu trình duyệt bị XSS hoặc người dùng chia sẻ máy, mật mã lộ và kẻ đó có thể gọi AI không giới hạn (trừ tủ đọc toàn cầu 200/ngày).
- Đề xuất: Hướng dẫn user: chỉ nhập APP_PASSCODE trên thiết bị cá nhân, không lưu trên máy công cộng; có thể xóa trong dialog cài đặt AI. Integrator có thể thêm nút "Xoá mật mã" trong dialog cài đặt (js/core/ai.js openSettings).

### TA-05 — interview.js ký session_token bằng khóa dự phòng SUPABASE_SECRET_KEY / APP_PASSCODE
- Tác động: low · Effort: S · Ai làm: integrator
- Bằng chứng: api/interview.js dòng 30-31: secret() trả về INTERVIEW_SECRET || SUPABASE_SECRET_KEY || SUPABASE_SERVICE_ROLE_KEY || APP_PASSCODE || ''. SUPABASE_SECRET_KEY là service role key của Supabase, dùng để gọi Admin API, không nên dùng làm khóa ký token phiên phỏng vấn. Nếu chỉ có SUPABASE_SECRET_KEY, nó sẽ được dùng chung cho cả hai mục đích.
- Đề xuất: Bắt buộc phải có INTERVIEW_SECRET riêng (thêm vào env Vercel, ghi vào docs/PAYMENTS.md hoặc docs/MONETIZE.md); nếu thiếu, /api/interview trả 503 not_configured thay vì dùng service key làm khóa ký.

### TA-06 — Gọi API từ ai.js (trình duyệt) không có timeout côté client
- Tác động: medium · Effort: S · Ai làm: integrator
- Bằng chứng: js/core/ai.js call() (dòng 180-215) dùng fetch('/api/' + path) không kèm AbortSignal/timeout. Serverless function Vercel Hobby giới hạn 10 giây, nhưng nếu hàm treo bên trên (ví dụ Wandbox 25 giây trong api/run.js dòng 69) thì client chờ vô thời hạn cho tới khi navigator ngắt kết nối.
- Đề xuất: Thêm AbortSignal.timeout(30000) vào fetch trong ai.js call(); khi timeout, ném AiError có mã 'timeout' và hiển thị "Hết thời gian chờ, thử lại sau".

### TA-07 — Hai endpoint công khai đọc-only không cần đăng nhập (digest, news)
- Tác động: low · Effort: S · Ai làm: integrator (chú thích)
- Bằng chứng: api/digest.js guard(req,res,{maxPerMinute:60,auth:false,method:'GET'}) (dòng 23); api/news.js guard(...,{maxPerMinute:60,auth:false,...}) (dòng 15). Mọi người có URL có thể gọi, không giới hạn theo user. Theo thiết kế (bản tin công khai), nhưng có thể bị scrape hoặc dùng để enumerates nội dung.
- Đề xuất: Giữ nguyên (để công khai), có thể thêm rate limit chặt hơn hoặc yêu cầu header X-Client-Id nếu bị lạm dụng. Không phải lỗi bảo mật, chỉ ghi chép để bewusst.

### TA-08 — API response không gửi các header bảo mật (X-Content-Type-Options, v.v.)
- Tác động: low · Effort: M · Ai làm: integrator
- Bằng chứng: api/_lib.js send() chỉ設 Cache-Control: no-store và Content-Type (dòng 30-35). Không có Content-Security-Policy, X-Content-Type-Options: nosniff, X-Frame-Options: DENY. Các endpoint trả JSON nên ít bị ảnh hưởng, nhưng không có header bảo vệ defense-in-depth.
- Đề xuất: Thêm X-Content-Type-Options: nosniff vào send() trong api/_lib.js. CSP được đặt ở vercel.json/index.html (sở hữu integrator). Thấp ưu tiên.

### TA-09 — Chạy code (/api/run) phụ thuộc Wandbox dịch vụ chia sẻ miễn phí, chưa hiển thị số lượt chạy còn lại
- Tác động: medium · Effort: M · Ai làm: integrator/user
- Bằng chứng: api/run.js dòng 60-102 dùng Wandbox (https://wandbox.org) khi không có RUNNER_URL/RUNNER_TOKEN. Wandbox là dịch vụ chia sẻ miễn phí, đôi khi 504 hoặc "OCI runtime error", được retry 3 lần. api/_lib.js RUN_LIMITS (free 60/ngày, pro 300/ngày) nhưng giao diện chưa hiển thị số lượt chạy còn lại (chỉ hiện khi hết hết: run_quota_exceeded, api/_lib.js:192-198).
- Đề xuất: Hiển thị remaining runs trong trang cài đặt hoặc kế invocation chạy code (dùng App.pay.plan() hoặc mở rộng /api/status). Có thể bỏ qua nếu người dùng chủ yếu chạy local (Tải Main.java, js/core/ai.js code.offline).

### TA-10 — Không có circuit breaker phía client khi mọi nhà cung cấp AI đều hết lượt / bận
- Tác động: low · Effort: M · Ai làm: integrator
- Bằng chứng: api/_claude.js askJson() failover qua tối đa 3 nhà cung cấp miễn phí rồi Claude trả phí (opt-in). Khi hết hết, trả về fail(429/502). Client (js/core/ai.js) nhận lỗi và hiển thị qua ui.error(), không có cơ chế "thử lại sau X giây" tự động (retry_after có trong một số trường hợp từ mapError, api/_claude.js:176-178, nhưng client không dùng).
- Đề xuất: Trong js/core/ai.js call(), khi nhận code 429 kèm retry_after, hiển thị "Thử lại sau {n} giây" và disable nút AI trong khoảng đó. Tùy chọn, không khẩn cấp.

### TA-11 — /api/me xóa tài khoản không yêu cầu xác nhận lại mật khẩu / mã xác nhận
- Tác động: medium · Effort: S · Ai làm: integrator
- Bằng chứng: api/me.js DELETE /api/me chỉ kiểm tra Authorization Bearer token qua guard (auth: true), rồi xóa user qua Supabase Admin API (dòng 16). AGENTS.md §10 mô tả "xoá tài khoản (bắt buộc confirm 2 bước)" nhưng code API không enforced; nếu session bị hijack, tài khoản bị xoá ngay khi gọi endpoint này.
- Đề xuất: Thêm bước xác nhận lại ở phía client (dialog xác nhận hai lần, hoặc yêu cầu nhập lại mật khẩu) trước khi gọi DELETE /api/me; hoặc API yêu cầu header X-Confirm-Password. Đây là kháng Gap so với契約 AGENTS.md §10.

## Nguồn

- D:/Senior/api/_lib.js, api/grade.js, api/jd.js, api/coach.js, api/interview.js, api/run.js, api/pay.js, api/pay-webhook.js, api/_pay-reconcile.js, api/me.js, api/news.js, api/digest.js, api/status.js, api/cron-news.js, api/_claude.js, api/_feeds.js
- D:/Senior/js/core/ai.js, js/core/auth.js
- D:/Senior/supabase/schema.sql
- D:/Senior/vercel.json
- D:/Senior/docs/AUDIT.md, docs/PAYMENTS.md, docs/MONETIZE.md
- D:/Senior/AGENTS.md (§2, §9, §10)

Status: DONE
