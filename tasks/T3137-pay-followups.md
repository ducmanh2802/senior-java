# T3137 — Thanh toán: trang tài khoản hiện gói + lịch sử, thông báo hạn mức phỏng vấn, điều khoản hoàn tiền, đối soát đơn

Status: DONE
Agent: claude
Owns: `js/views/account.js`, `css/views/account.css`, `js/views/interview.js`, `js/views/legal.js`, `css/views/legal.css`, `api/pay-reconcile.js`, `api/_lib.js`, `vercel.json`, `docs/PAYMENTS.md`

## Notes

Done (claude, 2026-12-02).
- #/account: card "Gói & thanh toán" (Free/Pro badge, hạn + số ngày còn, lượt AI hôm nay dùng chung promise usageToday() với card hạn mức, phỏng vấn tuần (Free) / tháng (Pro) qua App.pay.plan(), phiên lẻ + hạn, nút #/pricing, 10 đơn gần nhất từ App.pay.orders()). Migration chưa chạy: hiện ghi chú + "Thanh toán chưa được bật". Chỉ hiện khi đã đăng nhập. Chuỗi mới qua App.i18n.add trong account.js (vi + en), không đụng js/core/i18n.js.
- #/interview: lỗi quota_exceeded ở lượt đầu → thông điệp riêng (Free 2/tuần, Pro 30/tháng, gói lẻ) + link #/pricing, #/account; costHint vi/en sửa theo mô hình mới.
- #/legal: privacy có mục "Bên xử lý dữ liệu" (OpenRouter, Groq, Gemini, GitHub Models, Cerebras, Mistral, Anthropic fallback; Wandbox, payOS, Supabase, Vercel), sửa câu cũ "chỉ Anthropic", "mặc định 10 lượt"; terms mục 7 Thanh toán & gia hạn, 8 Hoàn tiền; ngày hiệu lực 02/12/2026. Bản mẫu: TEMPLATE_REVIEWED=false hiện cảnh báo, SUPPORT_EMAIL='' hiện chỗ cần điền.
- api/pay-reconcile.js + vercel.json cron "15 1 * * *" (DAILY, không phải hourly: Vercel Hobby làm deploy thất bại với cron dày hơn 1 lần/ngày; tài khoản Vercel không có team → nhiều khả năng là Hobby. Lên Pro thì đổi "15 * * * *"). CRON_SECRET bắt buộc (thiếu → 503), payOS PAID + khớp amount/amountPaid → activate_plan; CANCELLED/EXPIRED → status 'cancelled' (check constraint cho phép).
- docs/PAYMENTS.md: CRON_SECRET, mục 4b đối soát, 5b quy trình hoàn tiền bằng SQL.
Verified: node --check; temp Node tests (đã xoá): reconcile (503 not configured, 401, 405, paid→activate 1 lần, duplicate, amount mismatch skip, payOS 500/timeout/orderCode lệch → không đổi, cancelled/expired patch, no secrets in logs); account qua browser-shim + fake DOM (auth off, logged out, free chưa migration, free hết hạn Pro + usage lỗi, Pro có đơn + product lạ được escape, pay.plan throw) không throw, không undefined/NaN; legal 3 trang. validate: chỉ lỗi có sẵn (q-ai.js syntax, quiz-spring, index-light) — không từ task này.
Unverified: payOS GET /v2/payment-requests/{id} gọi thật (docs: id = orderCode hoặc paymentLinkId; status list ngoài PENDING/CANCELLED không được liệt kê trong docs, dựa theo SDK: PAID/EXPIRED); chữ ký phản hồi không kiểm (docs không mô tả); UI chưa mở trình duyệt.
Proposal (core owner): ai.js key 'ai.interview.error.quotaExceeded' ("hôm nay") không được dùng; nên sửa/xoá. App.pay.plan() chỉ trả lượt phỏng vấn của cửa sổ đang áp dụng (tuần hoặc tháng), không cả hai.

Reviewed-by: verify-only (code/UI task)
