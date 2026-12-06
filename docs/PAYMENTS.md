# Thanh toán payOS (VietQR) và gói Pro

Tài liệu cho chủ sản phẩm: bật thanh toán, kiểm thử, và các lưu ý bảo mật. Thiết kế gốc nằm ở `docs/MONETIZE.md` mục 3–4. Task: `tasks/T3003-payments.md`.

## 1. Bảng giá (nguồn duy nhất: `api/_lib.js` → `PRODUCTS`)

| Mã `product` | Giá | Quyền lợi |
|---|---|---|
| (không mua) Free | 0đ | Toàn bộ nội dung; `ai_daily_limit` lượt AI/ngày (mặc định **3** cho tài khoản mới); **2 phiên phỏng vấn AI/tuần** (thứ 2 đến chủ nhật, giờ VN); **60 lần chạy code/ngày** (hạn mức riêng, không trừ lượt AI) |
| `pro_1m` | 99.000đ | Pro 30 ngày |
| `pro_3m` | 249.000đ | Pro 90 ngày |
| `pro_12m` | 699.000đ | Pro 365 ngày |
| `interview_5` | 49.000đ | +5 phiên phỏng vấn AI, hạn **90 ngày** kể từ lần mua gói phiên gần nhất |

- **Pro** = `max(ai_daily_limit, 40)` lượt AI/ngày, **30 phiên phỏng vấn/tháng dương lịch** và **300 lần chạy code/ngày**.
- Mua Pro khi đang còn hạn thì **cộng dồn**: hạn mới = `max(now, hạn cũ) + số ngày`.
- **Gói phiên**: chỉ bị trừ khi đã dùng hết lượt phỏng vấn của gói (tuần với Free, tháng với Pro). Mua thêm gói phiên thì số phiên còn hạn được cộng dồn và hạn của **toàn bộ** số phiên được đặt lại thành 90 ngày kể từ lần mua mới. Lý do chọn 90 ngày thay vì không hết hạn: giới hạn nghĩa vụ phải phục vụ vô thời hạn, và khớp với thông điệp "Không hết hạn trong 90 ngày" ở MONETIZE.md.
- Giá hiển thị trên trang `#/pricing` lấy từ `App.pay.PRODUCTS` trong `js/core/auth.js`. Server **không** đọc giá này. Đổi giá thì sửa cả hai chỗ.
- Phỏng vấn AI **không còn trừ** vào lượt AI hằng ngày: mỗi phiên tính 1 lượt của hạn mức phỏng vấn riêng.
- **Chạy code** (nút Chạy test ở `#/algo`, bài tập `#/learn`, `#/bugs` → `/api/run`) **không trừ** lượt AI (T3326). Chạy code có hạn mức riêng, nguồn duy nhất là `api/_lib.js` → `RUN_LIMITS`, server truyền vào hàm SQL `consume_run_quota`:

  | Gói | Chạy code/ngày (giờ VN) | Burst |
  |---|---|---|
  | Free | **60** | tối đa **10 lần/phút**/người |
  | Pro | **300** | tối đa **10 lần/phút**/người |
  | Mật mã (`APP_PASSCODE`, chủ site) | không giới hạn | giới hạn theo IP của `guard()` (10/phút) |

  Lượt chạy vẫn ghi vào `ai_usage` với `kind = 'run'` (trang tài khoản đọc được), nhưng `consume_ai_quota` không cộng chúng vào `ai_daily_limit`. Hết lượt ngày → `429 {code: 'run_quota_exceeded'}`. Chạy quá nhanh → `429 {code: 'run_rate_limited', retry_after: 60}`. Chưa chạy migration T3326 (hàm chưa có) thì server vẫn cho chạy, chỉ giới hạn burst trong bộ nhớ của instance.
  Khi không chạy được trên server (mở qua `file://`, chưa đăng nhập, hết lượt, máy chạy code lỗi), view hiện khung **Chạy test trên máy của bạn**: tải `Main.java` (code + bộ test), chạy `javac -encoding UTF-8 Main.java && java Main` (hoặc `java Main.java` với JDK 18+), rồi dán output để chấm PASS/FAIL ngay trong trang.
  Đổi số: sửa `RUN_LIMITS` rồi deploy, không cần chạy lại SQL.

## 2. Các bước bật thanh toán

1. **Tạo tài khoản payOS** tại https://my.payos.vn (đăng ký bằng CCCD), liên kết tài khoản ngân hàng nhận tiền, tạo một **kênh thanh toán**. Kênh cung cấp 3 khoá: Client ID, API Key, Checksum Key.
2. **Chạy migration**: mở Supabase → SQL Editor, dán toàn bộ `supabase/schema.sql` rồi Run. File idempotent, chạy lại không hỏng dữ liệu. Phần mới nằm cuối file (`T3003`): thêm cột `plan`, `plan_expires_at`, `interview_credits`, `interview_credits_expires_at` vào `profiles`, tạo bảng `payments`, hàm `activate_plan`, thay `consume_ai_quota` và tạo view `my_interview_usage`. Phần `T3326` (cuối file): bảng `run_burst`, hàm `consume_run_quota`, và bản `consume_ai_quota` mới không tính `run` vào lượt AI.
   - Tài khoản cũ giữ nguyên `ai_daily_limit` hiện tại (thường là 10). Muốn áp mức Free 3 lượt cho mọi người thì chạy thêm, một lần:
     ~~~sql
     update public.profiles set ai_daily_limit = 3 where role = 'user' and ai_daily_limit = 10;
     ~~~
3. **Đặt biến môi trường trên Vercel** (Project → Settings → Environment Variables, cho Production và Preview):

   | Biến | Bắt buộc | Ghi chú |
   |---|---|---|
   | `PAYOS_CLIENT_ID` | có | |
   | `PAYOS_API_KEY` | có | |
   | `PAYOS_CHECKSUM_KEY` | có | Dùng để ký đơn và kiểm tra chữ ký webhook. **Bí mật.** |
   | `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | có (đã có sẵn) | Webhook ghi DB bằng service key |
   | `APP_URL` | nên đặt | Ví dụ `https://senior-java.vercel.app`. Dùng để dựng `returnUrl`/`cancelUrl`. Nếu bỏ trống, server lấy host của request |
   | `CRON_SECRET` | nên đặt | Chuỗi ngẫu nhiên ≥ 16 ký tự (ví dụ `openssl rand -hex 32`). Vercel Cron tự gửi `Authorization: Bearer <CRON_SECRET>`; thiếu biến này thì job đối soát `/api/pay-reconcile` (và `/api/cron-news`) trả 503 và không chạy. **Bí mật** |

   Thiếu bất kỳ khoá payOS nào thì `POST /api/pay` trả `503 {code: 'not_configured'}` và trang `#/pricing` hiện "Thanh toán chưa mở". Mọi tính năng khác vẫn chạy.
4. **Redeploy** để function nhận biến mới.
5. **Khai báo webhook** trong my.payos.vn → kênh thanh toán → Webhook URL: `https://<domain>/api/pay-webhook`, rồi bấm lưu/kiểm tra. payOS gửi một giao dịch mẫu để xác minh URL; endpoint trả 200 khi chữ ký đúng (đơn mẫu không có trong DB → `result: 'not_found'`, không kích hoạt gì). Có thể đăng ký bằng API `POST https://api-merchant.payos.vn/confirm-webhook` với body `{webhookUrl}`.

## 3. Luồng hoạt động

~~~text
#/pricing  → App.pay.checkout('pro_3m')
           → POST /api/pay {product}            (Bearer Supabase session, rate limit 6/phút/IP)
               server tra giá trong PRODUCTS, sinh orderCode ngẫu nhiên
               insert payments(status='pending', amount, plan_days, credits…)
               POST payOS /v2/payment-requests (ký HMAC) → checkoutUrl
           ← redirect sang trang thanh toán payOS (quét VietQR)
payOS ──webhook──> POST /api/pay-webhook
               verify HMAC-SHA256 của data (key sắp xếp a→z) bằng timingSafeEqual
               RPC activate_plan(order_code, amount, reference, data đã bỏ thông tin tài khoản người trả)
payOS ──trình duyệt──> GET /api/pay?r=paid&o=<orderCode>&code=00&…  → 302 /#/pricing/paid/<orderCode>
#/pricing/paid/<orderCode>: đọc payments (RLS: chỉ đơn của mình) mỗi 3 giây, tối đa 2 phút → "Đã kích hoạt"
~~~

- `returnUrl` trỏ vào `/api/pay` (GET) chứ không trỏ thẳng vào trang, vì payOS gắn thêm `?code=00…` vào URL. Nếu tham số `code` nằm trên trang, supabase-js (PKCE) sẽ tưởng đó là callback đăng nhập. Redirect này **không** cấp quyền gì.
- Gói chỉ được kích hoạt bởi webhook đã xác thực chữ ký, **không bao giờ** bởi `returnUrl`.

## 4. Kiểm thử

1. Trước khi có khoá: mở `#/pricing` trên bản deploy, bấm mua → thấy thông báo "Thanh toán chưa mở".
2. Có khoá, đã chạy migration, đã khai báo webhook: đăng nhập, mua `interview_5` (49.000đ, rẻ nhất) bằng app ngân hàng thật.
   - Trang quay về `#/pricing/paid/<orderCode>` và hiện "Thanh toán thành công" trong vài giây.
   - Supabase → Table editor: `payments` có dòng `status='paid'`, `profiles.interview_credits = 5`.
   - Gửi lại cùng webhook (payOS dashboard có nút gửi lại, hoặc replay request) → phản hồi `result: 'duplicate'`, `interview_credits` vẫn là 5.
3. Bấm "Huỷ" trên trang payOS → về `#/pricing/cancel/<orderCode>`, hiện "Bạn đã huỷ thanh toán".
4. Kiểm tra hạn mức (SQL Editor, thay `<uid>`):
   ~~~sql
   select public.consume_ai_quota('<uid>', 'interview');   -- -1 khi hết lượt tuần và hết phiên mua thêm
   ~~~
5. Kiểm tra chữ ký không cần payOS: ví dụ trong tài liệu payOS (checksum key `1a54716c…7675`, đơn 123, 3000đ) phải ra chữ ký `412e915d2871504ed31be63c8f62a149a4410d34c4c42affc9006ef9917eaa03`; `payosDataSignature` trong `api/_lib.js` đã được kiểm với ví dụ này.

6. Đối soát (không cần payOS thật): `GET /api/pay-reconcile` không có header → 401; có `Authorization: Bearer <CRON_SECRET>` → `{ok, pending, checked, results}`. Trên Vercel: Project → Settings → Cron Jobs → `/api/pay-reconcile` → **Run** để chạy ngay.

## 4b. Đối soát đơn `pending` (cron `/api/pay-reconcile`, code trong `api/_pay-reconcile.js`)

Phòng khi webhook bị mất (payOS lỗi, deploy đúng lúc, function timeout…).

- Lịch: `vercel.json` → `crons`: `15 1 * * *` (01:15 UTC = 08:15 giờ VN, mỗi ngày). Gói **Hobby** của Vercel chỉ cho cron chạy tối đa 1 lần/ngày, biểu thức dày hơn làm **deploy thất bại**. Nếu project ở gói **Pro**, đổi thành `15 * * * *` (mỗi giờ).
- Bảo vệ: bắt buộc `Authorization: Bearer <CRON_SECRET>` (so sánh constant-time). Thiếu `CRON_SECRET` → 503 `not_configured`; thiếu khoá payOS/Supabase → 503 `not_configured`; header sai → 401.
- Mỗi lần chạy lấy tối đa 40 đơn `pending` tạo cách đây **từ 10 phút đến 48 giờ** (cũ nhất trước), gọi `GET https://api-merchant.payos.vn/v2/payment-requests/{orderCode}` (header `x-client-id`, `x-api-key`):

  | payOS `data.status` | Hành động |
  |---|---|
  | `PAID`, `amount` = số tiền của đơn và `amountPaid` ≥ số tiền | RPC `activate_plan` (cùng hàm với webhook: atomic, idempotent; webhook đến cùng lúc thì một bên nhận `duplicate`) |
  | `PAID` nhưng lệch số tiền | bỏ qua, ghi log mã đơn, đơn vẫn `pending` để người xử lý |
  | `CANCELLED`, `EXPIRED` | đặt `status='cancelled'` (chỉ khi đơn còn `pending`) |
  | `PENDING`, `PROCESSING`, `UNDERPAID`…, payOS/mạng lỗi | không đổi gì, lần chạy sau thử lại |

- Tin phản hồi của payOS vì gọi thẳng tới payOS qua TLS bằng API key của mình; tài liệu payOS không mô tả cách kiểm chữ ký phản hồi của endpoint này nên không kiểm. Cột `raw` chỉ lưu `{source:'reconcile', status, amount, amountPaid, paymentLinkId, reference}`, không lưu `transactions[]` (có thông tin tài khoản người trả). Log chỉ có mã đơn và mã lỗi, không có khoá hay header.
- Đơn quá 48 giờ vẫn `pending` sẽ không được đối soát tự động: tra trên my.payos.vn và xử lý tay (mục 5b).

## 5b. Hoàn tiền (thủ công)

Chính sách hiển thị ở `#/legal/terms` mục 7–8 (bản mẫu, chủ site rà soát; điền `SUPPORT_EMAIL` và đặt `TEMPLATE_REVIEWED = true` trong `js/views/legal.js`). Mặc định: hoàn toàn bộ trong 7 ngày nếu chưa dùng quá 10 lượt AI và chưa dùng phiên lẻ, hoặc lỗi kỹ thuật không khắc phục được trong 3 ngày làm việc, hoặc trừ tiền mà không kích hoạt được.

1. Xác minh đơn (SQL Editor, thay `<order_code>`):
   ~~~sql
   select p.*, u.email from public.payments p join auth.users u on u.id = p.user_id where p.order_code = <order_code>;
   -- lượt AI đã dùng từ khi thanh toán
   select day, kind, count from public.ai_usage
    where user_id = (select user_id from public.payments where order_code = <order_code>)
      and day >= (select (paid_at at time zone 'Asia/Ho_Chi_Minh')::date from public.payments where order_code = <order_code>)
    order by day;
   ~~~
2. Chuyển khoản trả lại đúng số tiền vào tài khoản đã thanh toán (xem giao dịch trên my.payos.vn / sao kê ngân hàng). payOS không có API hoàn tiền cho chuyển khoản VietQR.
3. Đánh dấu đơn và thu hồi quyền lợi (một transaction; thay `<order_code>`):
   ~~~sql
   begin;
   update public.payments set status = 'cancelled', raw = coalesce(raw, '{}'::jsonb) || jsonb_build_object('refunded_at', now())
    where order_code = <order_code> and status = 'paid';
   -- đơn Pro: trừ số ngày của đơn khỏi hạn Pro
   update public.profiles pr set plan_expires_at = pr.plan_expires_at - make_interval(days => p.plan_days)
     from public.payments p where p.order_code = <order_code> and p.plan_days > 0 and pr.id = p.user_id;
   -- đơn gói phiên: trừ số phiên (không âm)
   update public.profiles pr set interview_credits = greatest(0, pr.interview_credits - p.credits)
     from public.payments p where p.order_code = <order_code> and p.credits > 0 and pr.id = p.user_id;
   commit;
   ~~~
   Nếu `plan_expires_at` sau khi trừ ≤ `now()` thì tài khoản tự về Free (không cần sửa cột `plan`).
4. Trả lời email người dùng, ghi lại mã đơn + ngày hoàn tiền.

## 5. Bảo mật

- **Giá do server quyết định** (`PRODUCTS`). Client chỉ gửi mã gói; `amount` client gửi kèm bị bỏ qua. `activate_plan` chỉ kích hoạt khi `amount` trong webhook **bằng** `amount` của đơn.
- **Chữ ký webhook** được kiểm trước mọi thao tác khác, so sánh constant-time. Chữ ký sai → 400.
- **Idempotent**: `activate_plan` chỉ cập nhật đơn đang `pending` (`update … where status='pending' returning`). Webhook lặp trả `duplicate` và không đổi gì. `provider_ref` là unique.
- **RLS**: người dùng chỉ **đọc** được đơn của mình; không có policy insert/update/delete cho `anon`/`authenticated`. `profiles` chỉ cho người dùng sửa `display_name`, nên không ai tự nâng `plan`/`plan_expires_at`/`interview_credits`. `activate_plan` và `consume_ai_quota` đã `revoke` khỏi `public, anon, authenticated` (chỉ service role gọi được).
- **Không log bí mật**: không log header, khoá hay payload webhook. Cột `raw` lưu `data` của webhook **sau khi bỏ** các trường `counterAccount*` / `virtualAccount*` (thông tin tài khoản người trả).
- `orderCode` sinh ngẫu nhiên (`crypto.randomInt`), không tuần tự, nên không đoán được đơn của người khác (dù RLS vẫn chặn).
- Đơn bị bỏ dở vẫn ở trạng thái `pending` (link payOS hết hạn sau 30 phút). Không ảnh hưởng gì.

## 6. Việc còn để sau

- Khách báo đã trả mà chưa kích hoạt và đơn quá 48 giờ (ngoài cửa sổ đối soát): tra đơn trên my.payos.vn rồi gọi `select public.activate_plan(<order_code>, <amount>, '<reference>', null);` trong SQL Editor.
- Chọn provider theo gói (`api/_claude.js`: Pro gọi Claude trước) và giới hạn số câu theo gói trong phỏng vấn (Free ≤ 12 câu, Pro ≤ 24) chưa làm; hiện mọi phiên tối đa 24 câu (`MAX_TURNS`).
- Đã làm (T3137): `#/account` có card "Gói & thanh toán" (gói, hạn, lượt AI hôm nay, lượt phỏng vấn tuần/tháng, phiên lẻ, lịch sử 10 đơn gần nhất); `#/legal` có mục thanh toán, hoàn tiền, bên xử lý dữ liệu (bản mẫu); cron đối soát.
