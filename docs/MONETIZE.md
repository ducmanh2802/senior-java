# Kiếm tiền & hoàn thiện sản phẩm: kế hoạch quyết định

Cập nhật: 2026-11-30. Số liệu nội bộ lấy từ repo (`scripts/browser-shim.js` nạp mọi group dữ liệu, `node scripts/validate.js`). Mọi dữ kiện bên ngoài đều có link nguồn. Chỗ nào là **giả định** thì ghi rõ.

## 1. Tóm tắt

Sản phẩm đã có nội dung rất lớn (gần 3.000 câu tự luận, 3.441 câu trắc nghiệm, 525 bài học, AI chấm và phỏng vấn giọng nói). Thứ còn thiếu để thu tiền là: **trang giá + thanh toán + phân quyền gói**, tầng AI **trả phí ổn định**, và **pháp lý/hạ tầng cho phép kinh doanh**.

Ba việc nên làm trong 2 tuần tới:

| # | Việc | Effort | Vì sao làm trước |
|---|---|---|---|
| 1 | **Thanh toán VietQR qua payOS (hoặc SePay)**: thêm `profiles.plan_expires_at`, bảng `payments`, `api/pay.js` + `api/pay-webhook.js`, sửa `consume_ai_quota` để đọc hạn mức theo gói. Thêm view `#/pricing`. | M (4–6 ngày) | Không có thì chưa thu được đồng nào. Auth, role và quota đã có sẵn, chỉ cần nối thêm. |
| 2 | **Đủ điều kiện pháp lý để bán**: nâng Vercel lên Pro (Hobby cấm dùng thương mại), thêm chính sách hoàn tiền và điều khoản thanh toán vào `#/legal`, công khai việc dữ liệu AI có thể đi qua provider free, đăng ký hộ kinh doanh/cá nhân kinh doanh để khai thuế. | S (1–2 ngày + thủ tục) | Không làm thì rủi ro bị khoá tài khoản Vercel hoặc khiếu nại thanh toán. |
| 3 | **Tầng AI trả phí cho user Pro**: user Pro gọi thẳng Claude Haiku 5.5 (có thể thêm Sonnet 5.5 cho phần tổng kết phỏng vấn và CV), user free vẫn dùng chuỗi provider free. Song song, sửa 11 lỗi validate và làm landing page tối thiểu. | S–M (2–3 ngày) | Người đã trả tiền thì không chấp nhận "hết lượt AI miễn phí của Groq". Chi phí mỗi lượt rất thấp (xem mục 3.4). |

## 2. Hiện trạng sản phẩm

### 2.1 Đã có

Có 29 view, ví dụ: `dashboard`, `roadmap`, `path`, `learn`, `bank`, `flash`, `quiz`, `exam`, `algo`, `mock`, `interview` (AI voice), `speak`, `labs`, `bugs`, `sdlc`, `sd`, `projects`, `companies`, `career` (STAR/CV/JD), `jobs`, `news`, `aws`, `ckad`, `toeic`, `toeiclr`, `freelance`, `upwork`, `account`, `legal`.

Khối lượng nội dung (đếm bằng shim):

| Loại | Số lượng | Loại | Số lượng |
|---|---|---|---|
| Câu tự luận (28 topic) | 2.956 (mid 387 / senior 1.863 / lead 706; 281 câu EN) | Trắc nghiệm | 3.441 |
| Bài học có bài tập Java tự chấm | 525 | Thuật toán | 165 |
| Debug lab | 215 | Bug production | 60 |
| System design | 79 | SDLC | 12 |
| Drill | 806 | Đề thi mô phỏng | 9 (gồm CKAD, các chứng chỉ Claude) |
| AWS câu hỏi / lab | 514 / 72 | TOEIC / TOEIC LR | 204 / 309 |
| Công ty | 48 | Upwork case | 37 |

Hạ tầng hiện có:
- Supabase auth (Google, magic link, mật khẩu) đã cấu hình trong `js/config.js`.
- `profiles.role ∈ {user, admin}` và `profiles.ai_daily_limit` (mặc định **10 lượt/ngày**). Đếm lượt qua RPC `consume_ai_quota` (`supabase/schema.sql`).
- Có sync tiến độ và PWA (`manifest.json`, `sw.js`).
- Dữ liệu nặng (51 MB) được phục vụ từ **jsDelivr qua repo GitHub public** (`js/core/data-base.js`, `DATA_SHA`).

### 2.2 Hỏng hoặc dở dang

- `node scripts/validate.js` đang báo **11 lỗi**:
  - `lesson-modern-018/019`: tiêu đề `###` bị thụt đầu dòng, có ký tự Trung "晋升".
  - `lesson-modern-020/021/023`: body chỉ 1.063–1.622 ký tự, dưới mức tối thiểu 2.500.
  - `qz-autotest-095`: `{{…}}` lồng nhau.
  - `lesson-testing-017/019`: related trỏ tới `testing-057`, id này không tồn tại.

  Ngoài ra có cảnh báo **330 bài học không nằm trong lộ trình PATH**.
- **Chưa có khái niệm "gói"**: không có `plan`, không có hạn dùng, không có bảng payments. Thông báo khi hết lượt vẫn ghi "hết lượt AI miễn phí".
- **SEO gần như bằng 0**: SPA hash-route, cả site chỉ có một `<title>`, chưa có landing page hay trang giá.
- **Không có analytics**. `#/legal` còn cam kết "không analytics", nên muốn đo phải sửa chính sách.
- `#/legal` có `about/privacy/terms` nhưng **chưa có hoàn tiền / thanh toán**.
- `jobs` và `news` phụ thuộc cron + bảng Supabase. Chưa cấu hình thì hiện "chưa có bản tin".
- Mất cân đối level: mid chỉ chiếm 13%, mục tiêu trong AGENTS.md là 25%.

### 2.3 Chi phí phát sinh

| Tính năng | Endpoint | Lượt quota | Kích thước gọi AI (từ code) |
|---|---|---|---|
| Chấm tự luận / speak / lab | `api/grade.js` | 1 | reference ≤ 12.000 ký tự, answer ≤ 8.000, history 4 lượt |
| Review code | `api/grade.js` | 1 | code ≤ 12.000, đề ≤ 6.000, lời giải ≤ 8.000 |
| Phỏng vấn AI | `api/interview.js` | **1 cho cả phiên**, tối đa 24 câu trả lời, 90 phút | mỗi lượt gửi lại toàn bộ transcript (≤ 4.000 ký tự/tin), 12 seed × (400 + 600) ký tự, `maxTokens` 4.000 |
| JD / STAR / CV | `api/jd.js`, `api/coach.js` | 1 | JD ≤ 12.000, CV ≤ 15.000, `maxTokens` 6.000–8.000 |
| Chạy Java | `api/run.js` | 0 | Wandbox free hoặc runner riêng |

Provider hiện tại (`api/_claude.js`, `docs/AI-PROVIDERS.md`):
- Xoay vòng các provider **free tier** (Groq, Gemini, OpenRouter `:free`, GitHub Models…).
- Claude Haiku 5.5 chỉ được gọi khi tất cả provider free cùng lỗi.

Nghĩa là **chi phí AI hiện gần bằng 0, nhưng chất lượng và độ ổn định không đảm bảo**. Bản free của Gemini còn ghi rõ dữ liệu "human reviewers may read, annotate, and process your API input and output" và khuyên không gửi dữ liệu cá nhân ([Gemini API terms](https://aistudio.google.com/docs/terms)). CV người dùng là dữ liệu cá nhân.

Một lỗ hổng chi phí: **một phiên phỏng vấn chỉ trừ 1 lượt nhưng có thể dài tới 24 câu**. Một user free 10 lượt/ngày có thể mở 10 phiên dài mỗi ngày.

## 3. Mô hình kiếm tiền

### 3.1 Nguyên tắc: bán AI và sự tiện lợi, không bán nội dung

Toàn bộ dữ liệu nằm trên **repo GitHub public, phục vụ qua jsDelivr**, nên không thể paywall nội dung bằng JS phía client. Ai cũng tải được. Vì vậy:
- **Giữ miễn phí toàn bộ nội dung tĩnh**: ngân hàng câu hỏi, flashcard, quiz, bài học, lab, bug, SD. Đây là kênh SEO và tạo uy tín.
- **Thu tiền ở phần tốn chi phí thật và tạo giá trị khác biệt**: AI chấm, phỏng vấn AI giọng nói, review code, CV/JD/STAR, chạy code, sync nhiều thiết bị, báo cáo tiến độ.
- Thêm `LICENSE` cho nội dung (ví dụ CC BY-NC-ND 4.0) để có cơ sở pháp lý khi bị sao chép thương mại.

### 3.2 Bậc giá đề xuất (VND)

| Gói | Giá | Quyền lợi | Lý do |
|---|---|---|---|
| **Free** | 0 | Toàn bộ nội dung; **3 lượt AI/ngày** (provider free); **2 phiên phỏng vấn AI/tuần** (≤ 12 câu) | Đủ để trải nghiệm. Hạ từ 10 xuống 3 lượt để có lý do nâng cấp. |
| **Pro tháng** | **99.000** | 40 lượt AI/ngày bằng Claude (ổn định); 30 phiên phỏng vấn/tháng (≤ 24 câu); CV/JD không giới hạn hợp lý; ưu tiên runner | Mức thấp, dễ chuyển khoản một lần, không cần thẻ. |
| **Pro 3 tháng ("mùa phỏng vấn")** | **249.000** | Như Pro | Một đợt tìm việc thường kéo dài vài tháng. Gói này bán tốt nhất. |
| **Pro năm** | **699.000** | Như Pro | Thấp hơn ELSA Pro 1 năm (khoảng 1.095.000đ theo [FPT Shop](https://fptshop.com.vn/tin-tuc/giai-tri/elsa-speak-la-gi-199928)), nhưng hẹp hơn vì chỉ nhắm dev. |
| **Gói phiên lẻ** | 49.000 / 5 phiên phỏng vấn | Không hết hạn trong 90 ngày | Cho người chỉ cần luyện trước một buổi phỏng vấn. |

Tham chiếu giá thị trường:
- Công cụ AI mock interview quốc tế dao động "From $25/month (annual)" tới khoảng $90/tháng ([Final Round AI tự so sánh](https://www.finalroundai.com/blog/final-round-ai-vs-interviewing-io); [DEV, 2026](https://dev.to/finalroundai/final-round-ai-alternatives-in-2026-what-engineers-should-actually-pay-attention-to-41oc); đây là nguồn vendor/affiliate nên chỉ tham khảo).
- Mock interview với người thật trên interviewing.io khoảng $179–$339/buổi ([Final Round AI](https://www.finalroundai.com/blog/final-round-ai-vs-interviewing-io)).

Mức 99k/tháng đặt sản phẩm ở phân khúc "rẻ hơn ELSA, rẻ hơn 1 buổi học trung tâm". **Giá này cần A/B test bằng mã giảm giá trong 2–4 tuần đầu.**

### 3.3 B2B và nguồn khác

1. **Bootcamp / trung tâm đào tạo Java** (FUNiX, các lớp Spring): bán license theo cohort, ví dụ 30 tài khoản Pro × 3 tháng giá 3–5 triệu, kèm dashboard tiến độ lớp (cần làm view `#/org`). Effort L.
2. **Công ty outsource có vị trí client-facing** (cần dev giao tiếp tiếng Anh với khách hàng): bài **đánh giá tiếng Anh kỹ thuật** gồm phỏng vấn AI tiếng Anh 15 phút + rubric grammar/fluency có sẵn trong `App.ai.grade` (`language.grammar`, `fluency`). Bán theo lượt (ví dụ 50–100k/ứng viên) kèm báo cáo PDF. Sản phẩm gần như đã có, chỉ thiếu link mời và trang báo cáo cho HR. Effort M.
3. **Recruiter / headhunter**: cho tự gửi link luyện tập miễn phí tới ứng viên, sau đó bán gói "ứng viên đã luyện", hoặc thu phí đăng job trong `#/jobs`. Để sau khi đã có traffic.
4. **Affiliate**: khoá AWS/CKAD chính hãng, sách (O'Reilly, Manning), Udemy. Thu nhỏ, chỉ nên gắn vào `refs` và trang track AWS/CKAD.
5. **Coaching 1-1 / review CV** do chủ sản phẩm làm: 300–500k/buổi 60 phút, đặt lịch qua form. Đây là nguồn thu **nhanh nhất** và đồng thời là kênh nghiên cứu user. Có thể làm thêm gói "Upwork profile review" dựa trên track `#/upwork`.

### 3.4 Unit economics (giả định ghi rõ)

Giá model ([Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing), bảng cache 2026-11-03):
- Claude Haiku 5.5: **$0.10 / $0.50** mỗi 1M token input/output.
- Claude Sonnet 5.5: **$2 / $10**.

Giả định: tiếng Việt có dấu khoảng 2,5 ký tự/token; adaptive thinking cộng thêm khoảng 50% output; không dùng prompt caching.

| Lượt | Input | Output | Haiku 5.5 | Sonnet 5.5 |
|---|---|---|---|---|
| Chấm 1 câu tự luận (ref ~4k ký tự + đáp ~2k + system ~3k) | ~4,5k tok | ~3k tok | **≈ $0,002** | ≈ $0,04 |
| Phỏng vấn 12 câu + tổng kết (mỗi lượt gửi lại seeds + transcript) | ~145k tok | ~12k tok | **≈ $0,02** | ≈ $0,41 |
| Phỏng vấn 24 câu (trần hiện tại) | ~350k tok | ~20k tok | ≈ $0,045 | ≈ $0,90 |

Trường hợp user Pro dùng **tối đa** trong tháng (40 lượt/ngày × 30 ngày + 30 phiên dài), giả định 1 USD ≈ 26.000 VND (cần kiểm tra tỷ giá thực):
- Toàn bộ chạy Haiku: khoảng 1.200 × $0,002 + 30 × $0,045 ≈ **$3,8 ≈ 99k**. Chỉ hoà vốn ở mức dùng cực đoan. User trung bình thường dùng dưới 20% trần, nên biên lợi nhuận vẫn tốt.
- Toàn bộ chạy Sonnet: khoảng $75/tháng, **lỗ nặng**.

Kết luận:
- Chạy Haiku 5.5 cho chấm bài và từng lượt phỏng vấn.
- Chỉ dùng Sonnet 5.5 cho bước **tổng kết phỏng vấn** (1 lượt/phiên, khoảng $0,05–0,1) và CV review.
- Bật **prompt caching** cho phần system + seeds của phỏng vấn, vì phần prefix này lặp lại ở mọi lượt.
- Đặt **trần chi tiêu tháng** trong Anthropic Console.

Chi phí cố định:
- Vercel Pro $20/người/tháng (bắt buộc khi bán, xem mục 7).
- Supabase (free tier có thể đủ giai đoạn đầu).
- Cổng thanh toán (0–120k/tháng, xem mục 4).

Điểm hoà vốn khoảng **8–10 user Pro tháng**.

## 4. Thanh toán & kỹ thuật

### 4.1 Lựa chọn cổng

| Cổng | Dùng được cho solo dev VN? | Phí / ghi chú | Nguồn |
|---|---|---|---|
| **payOS** (VietQR, tự xác nhận) | Có: "Đăng ký đơn giản với 1 chiếc CCCD", hướng tới "cá nhân kinh doanh, MMO, freelancer" | Tự giới thiệu là cổng "miễn phí". Webhook ký bằng checksum key, SDK có `webhooks.verify()`. | [payos.vn](https://payos.vn/), [@payos/node README](https://app.unpkg.com/@payos/node@2.0.3/files/README.md) |
| **SePay** (đọc biến động số dư → webhook) | Có | FREE 50 giao dịch/tháng, STARTUP 120.000đ/tháng. Webhook ký HMAC-SHA256 qua header `X-SePay-Signature` + `X-SePay-Timestamp`. | [sepay.vn/bang-gia](https://sepay.vn/bang-gia.html), [SePay webhook docs](https://developer.sepay.vn/en/sepay-webhooks/tao-webhook) |
| MoMo / VNPay | Cần hồ sơ doanh nghiệp/hộ KD, tích hợp nặng hơn | Để giai đoạn sau | — |
| Stripe | Theo các nguồn bên thứ ba, Stripe **không hỗ trợ** Việt Nam (cần kiểm tra lại trên trang global của Stripe) | — | [Dodo Payments](https://dodopayments.com/blogs/merchant-of-record-vietnam) |
| Lemon Squeezy | Có payout ngân hàng VN, nhưng "**no longer accepting new sign-ups and will shut down on March 31, 2027**" | **Không dùng** | [LS supported countries](https://docs.lemonsqueezy.com/help/getting-started/supported-countries) |
| Paddle | VN nằm trong danh sách được hỗ trợ, nhưng **VND không dùng được cho payout/balance** | Có thể dùng cho khách quốc tế | [Paddle countries](https://developer.paddle.com/concepts/sell/supported-countries-locales), [Paddle VND](https://developer.paddle.com/changelog/2024/vietnamese-dong-vnd-supported-currency) |
| **Polar** (merchant of record) | Danh sách payout có Việt Nam (qua Stripe Connect Express) | Dùng cho khách quốc tế, ví dụ track Upwork/English | [Polar supported countries](https://polar.sh/docs/merchant-of-record/supported-countries) |

**Khuyến nghị**:
- **payOS** cho thị trường VN vì miễn phí, đăng ký bằng CCCD và có link checkout sẵn.
- **SePay** là phương án dự phòng (gói FREE đủ cho 50 đơn đầu tiên).
- Khi có khách nước ngoài thì thêm **Polar** sau.
- Biểu phí payOS sau hạn mức miễn phí chưa xác minh được; cần đọc bài "Bảng giá payOS 2026" trên payos.vn trước khi chốt.

### 4.2 Thiết kế tích hợp (khớp stack hiện tại)

Luồng thanh toán:

~~~
#/pricing → POST /api/pay {plan}         (guard: Bearer Supabase, rate limit)
          → server tự tra giá từ bảng PLANS (không tin giá client gửi)
          → insert payments(order_code, user_id, plan, amount, status='pending')
          → gọi payOS tạo payment link → trả checkoutUrl / QR
payOS ──webhook──> POST /api/pay-webhook
          → verify chữ ký (HMAC-SHA256, timingSafeEqual) trên payload gốc
          → RPC activate_plan(order_code, provider_ref, amount)  (atomic, idempotent)
client ← poll /api/me mỗi 3s (tối đa 5 phút) → hiện "Đã kích hoạt Pro đến dd/mm"
~~~

**Thay đổi DB** (`supabase/schema.sql`):
- `profiles`: thêm `plan text default 'free'` và `plan_expires_at timestamptz`.
- Bảng `payments`:
  - Cột: `order_code bigint primary key` (sinh ngẫu nhiên, không tuần tự), `user_id`, `plan`, `amount`, `status`, `provider_ref text unique`, `created_at`, `paid_at`.
  - Bật RLS: user chỉ được đọc đơn của mình.
- RPC `activate_plan` (security definer, chỉ service role được gọi):
  - `update payments set status='paid' … where order_code=$1 and status='pending' and amount=$3 returning …`. Nếu không có dòng nào được cập nhật thì là webhook lặp, trả OK và không làm gì thêm.
  - `plan_expires_at = greatest(now(), coalesce(plan_expires_at, now())) + interval`. Mua gia hạn thì cộng dồn thời gian.
- `consume_ai_quota`:
  - Tính limit hiệu lực bằng `case when plan_expires_at > now() then pro_limit else free_limit end` thay cho `ai_daily_limit` cố định. Gói tự hết hạn, **không cần cron**.
  - Giữ `ai_daily_limit` làm override cho admin.
- Thêm `kind='interview'` với hạn mức tháng riêng, để bịt lỗ hổng "1 lượt = 24 câu".

**File cần sửa** (đều do integrator sở hữu):

| File | Việc |
|---|---|
| `supabase/schema.sql` | Như mô tả ở trên |
| `api/_lib.js` | Hàm `verifyHmac`, trả `plan` cho `guard` |
| `api/pay.js` (mới) | Tạo đơn |
| `api/pay-webhook.js` (mới) | Nhận và xác thực webhook |
| `api/me.js` | Trả `plan`, `plan_expires_at` |
| `api/_claude.js` | Chọn provider theo gói: Pro gọi Claude trước, free dùng chuỗi provider free |
| `js/core/auth.js` | `App.auth.plan()` |
| `js/core/ai.js` | Thông báo khi hết quota kèm nút "Nâng cấp" |
| `js/views/pricing.js` + `css/views/pricing.css` (mới) | Trang giá |
| `js/views/account.js` | Hiện gói và lịch sử thanh toán |
| `js/views/legal.js` | Thêm hoàn tiền và thanh toán |
| `index.html` | Thêm script view mới |
| `vercel.json` | Thêm route nếu cần |

Không cần npm dependency: tự tính HMAC bằng `crypto` có sẵn của Node, giống `safeEqual` trong `_lib.js`.

**Bẫy bảo mật**:
1. Phải verify chữ ký trên **raw body**. Vercel tự parse JSON, nên với payOS phải tính lại chuỗi ký theo đúng thứ tự key mà docs quy định. Với SePay, kiểm tra thêm `X-SePay-Timestamp` lệch không quá 5 phút để chống replay.
2. **Idempotency**: webhook có thể được gửi lại (SePay docs nêu rõ trường hợp retry). Cột `provider_ref unique` cùng điều kiện `status='pending'` chặn việc kích hoạt hai lần.
3. **Đối chiếu số tiền và order_code** phía server. Không bao giờ kích hoạt gói dựa trên redirect `returnUrl` phía client.
4. Bỏ qua mọi webhook có `order_code` không tồn tại. Log lại nhưng **không** log toàn bộ payload chứa thông tin tài khoản ngân hàng.
5. Service key chỉ đặt trong Vercel env. RLS không cho user tự `update` cột `plan` hay `plan_expires_at` (schema hiện đã chặn update role/quota).
6. Có job đối soát: cron hằng ngày gọi API tra trạng thái của các đơn `pending` quá 30 phút, phòng trường hợp webhook bị mất.
7. Với SePay (chuyển khoản tự do), nội dung chuyển khoản phải chứa mã đơn. Tiền về sai nội dung thì đưa vào hàng chờ xử lý tay, không tự kích hoạt.

## 5. Hoàn thiện sản phẩm (ưu tiên giảm dần)

| # | Gap | Việc cụ thể | Effort |
|---|---|---|---|
| 1 | Trang giá + paywall mềm | `#/pricing`; khi hết quota thì hiện modal so sánh Free/Pro; badge "Pro" trên nút AI | M |
| 2 | Landing page / SEO | `landing.html` tĩnh (không build step) có `<title>`/OG riêng; sinh **trang HTML tĩnh cho khoảng 200 câu hỏi hay nhất** bằng script node rồi commit (không vi phạm luật "no build" vì là file tĩnh); thêm `sitemap.xml` | M |
| 3 | Analytics | Vercel Web Analytics (Hobby có 50.000 event/tháng, theo [Vercel Hobby](https://vercel.com/docs/plans/hobby)), đo funnel: đăng ký → dùng AI lần đầu → chạm quota → trả tiền. **Phải sửa đoạn "không analytics" trong privacy.** | S |
| 4 | Pháp lý | Thêm điều khoản thanh toán, hoàn tiền (ví dụ hoàn 100% trong 7 ngày nếu dùng dưới 5 lượt AI), xử lý dữ liệu AI (liệt kê provider), thông tin liên hệ và mã số thuế; thêm `LICENSE` nội dung | S |
| 5 | Onboarding | Lần đầu vào: chọn mục tiêu (Senior/Lead, tiếng Anh, AWS, Upwork) và ngày phỏng vấn, rồi sinh lộ trình và đưa thẳng tới 1 phiên phỏng vấn AI dùng thử. Hiện có 29 view nên người mới dễ bị ngợp. | M |
| 6 | Chất lượng nội dung | Sửa 11 lỗi validate; đưa 330 bài học vào PATH; tăng câu level mid; rà ký tự lạ và lỗi model viết lẫn ngôn ngữ trên toàn bộ dữ liệu | M |
| 7 | AI ổn định cho Pro | Gọi Claude trước cho user Pro, bật caching, đặt timeout và hiển thị lỗi rõ ràng | S |
| 8 | Mobile | Kiểm tra 360px cho `interview`, `algo` (editor), `labs` (artifact dài); bật lại phím tắt và mic trên iOS Safari | M |
| 9 | Email vòng đời | Nhắc ôn SRS hằng tuần, báo gói sắp hết hạn (Supabase + Resend/SMTP) | M |
| 10 | Dashboard B2B | `#/org`: admin lớp xem tiến độ học viên | L |

## 6. Kênh phân phối

- **Nhóm Facebook dev Việt** (Java, Spring Boot, "Cộng đồng Java Việt Nam", nhóm review lương/phỏng vấn): mỗi tuần đăng 2 bài "1 câu phỏng vấn Senior + đáp án rút gọn + link". Nội dung sẵn có gần 3.000 câu nên đủ cho nhiều năm.
- **Viblo**: chuyển các bài `labs` và `bugs` (sự cố production có log và jstack) thành series "Debug production thật", kèm CTA "tự sửa bug trong trình duyệt". Viblo đang tổ chức workshop giao tiếp tiếng Anh cho dân tech ([Viblo](https://viblo.asia/announcements/httt-chinh-thuc-mo-don-dang-ky-chuoi-workshop-tech-career-growth-cho-dan-tech-Nj4vg8WqJ6r)), là nơi phù hợp để đưa tính năng phỏng vấn AI tiếng Anh.
- **LinkedIn**: carousel "System design 1 trang" lấy từ `sd`, đăng bằng tiếng Anh để kéo user nước ngoài và remote.
- **TopDev / ITviec**: bài blog khách mời, hoặc hợp tác cho phép "luyện phỏng vấn AI theo JD" ngay từ tin tuyển dụng (`App.ai.jd` đã có).
- **Voz / Facebook review phỏng vấn** (đã có nghiên cứu `docs/research/voz-*.md`): trả lời thread hỏi về phỏng vấn bằng đáp án cụ thể, không spam link.
- **YouTube/TikTok ngắn**: quay màn hình một phiên phỏng vấn AI giọng nói 60 giây. Đây là demo gây ấn tượng nhất của sản phẩm.
- **Referral**: mời 1 người trả phí thì cả hai được thêm 1 tháng Pro (cột `referrer_id` trong `payments`).

## 7. Rủi ro

1. **Bản quyền và nhãn hiệu**: các đề CKAD, các chứng chỉ Claude (CCA-F, CCAO-F, CCAR-P…) và TOEIC phải **tự viết 100%**, tuyệt đối không dùng câu hỏi lộ đề (dump). Phải ghi rõ "đề mô phỏng, không liên kết với CNCF/Anthropic/ETS". Không dùng logo hay tên chứng chỉ theo cách gợi ý là đối tác chính thức. Nội dung trong ~~~ copy từ docs thì cần trích nguồn.
2. **Vercel Hobby cấm thương mại**: "You shall only use the Services under a Hobby plan for your personal or non-commercial use" ([Vercel Terms §4](https://vercel.com/legal/terms)). Phải lên Pro **trước** khi nhận tiền.
3. **Lạm dụng chi phí AI**: phiên phỏng vấn tính 1 lượt; tạo nhiều tài khoản free để lấy quota. Biện pháp:
   - Hạn mức phiên/tuần cho user free.
   - Yêu cầu xác thực email.
   - Rate limit theo IP (`rateLimited` hiện chỉ giới hạn trong từng instance, nên thêm bảng đếm trên Supabase).
   - Trần chi tiêu Anthropic theo tháng.
   - Cắt transcript dài.
4. **Provider free**: hạn mức thay đổi bất ngờ, Gemini bản free cho phép con người đọc dữ liệu ([terms](https://aistudio.google.com/docs/terms)), và một số bên có thể cấm dùng thương mại trên free tier. Với user trả tiền **chỉ dùng API trả phí**. Phải công bố provider trong privacy.
5. **Wandbox** (`api/run.js`) là dịch vụ cộng đồng miễn phí. Với user Pro nên chuyển sang runner riêng (`runner/`) để tránh lạm dụng và sự cố.
6. **Nội dung public bị sao chép** (repo GitHub + jsDelivr): chấp nhận rủi ro này, vì lợi thế cạnh tranh nằm ở AI và trải nghiệm. Thêm LICENSE để có cơ sở xử lý nếu bị sao chép thương mại.
7. **Thuế**: từ 2026, ngưỡng doanh thu không chịu thuế của hộ/cá nhân kinh doanh theo nhiều nguồn là **500 triệu đồng/năm**, dưới ngưỡng vẫn phải ghi sổ và thông báo doanh thu ([Thời báo Tài chính](https://thoibaotaichinhvietnam.vn/ho-kinh-doanh-ca-nhan-kinh-doanh-co-doanh-thu-tren-500-trieu-dongnam-moi-phai-nop-thue-193205.html), [VOH](https://voh.com.vn/phap-luat/tu-2026-ho-kinh-doanh-co-doanh-thu-duoi-500-trieu-can-lam-gi-de-tranh-rui-ro-ve-thue-645684.html)). Có nguồn nêu mức 1 tỷ theo Nghị định 141/2026 ([Tuổi Trẻ](https://tuoitre.vn/nang-nguong-chiu-thue.html)). Cần xác minh với văn bản gốc hoặc kế toán.
8. **Hoàn tiền và khiếu nại**: chuyển khoản VietQR không có chargeback như thẻ, nhưng vẫn cần quy trình hoàn tiền thủ công và lưu log `payments` để đối chiếu.
