# T3591 — 6 câu nghiệp vụ ngân hàng số tiếp theo cho dev (eKYC, đối soát, hạn mức, BPM/ECM)

Status: DONE
Agent: (free)
After: T3585
Owns: `js/data/q-banking.js`

## Việc cần làm
Đọc file task T3585 (cùng định dạng, cùng yêu cầu chất lượng và cách kiểm tra) và phần đã thêm ở task đó để **không trùng ý**, id nối tiếp.
Chủ đề: eKYC và mở tài khoản online (luồng, chống giả mạo, lưu ảnh/ECM); đối soát cuối ngày kênh số vs core vs NAPAS (lệch thì xử lý sao); hạn mức giao dịch theo ngày/khách hàng chịu tải cao (Redis, race); tích hợp BPM cho luồng duyệt khoản vay; thông báo biến động số dư (Kafka, đảm bảo không mất/không trùng); di chuyển kênh số cũ (monolith J2EE) sang microservice không downtime (lead). Ngân hàng hư cấu, có ~~~seq.

## Kiểm tra
Như task T3585; cuối cùng `node scripts/build-light-index.js` (nếu đổi dữ liệu câu hỏi/bài học/quiz) và `node scripts/validate.js` → OK.

## Notes
- Đã thêm 6 câu nối tiếp banking-151..156 vào `js/data/q-banking.js` (5 senior + 1 lead): 151 eKYC mở tài khoản online (OCR/chip, liveness active/passive, face match 1-1, chống deepfake/ảnh chụp lại, giới hạn lần thử, vùng xám chuyển người duyệt, lưu ảnh ECM mã hoá + nhật ký xem, ~~~seq; phân biệt với banking-008 cơ bản và 069 hỏi PO); 152 đối soát ba bên kênh-core-NAPAS khi lệch (phân loại break một phía/khác tiền/trùng/thời điểm, suspense truy vết từng lệnh, aging + chủ sở hữu + hạn, bút toán điều chỉnh append-only có maker-checker, sign-off chốt ngày, cấm bút toán cân bằng số tròn); 153 hạn mức ngày tải cao bằng Redis Lua reserve nguyên tử (reserve/confirm/release idempotent theo mã lệnh, TTL tới cuối ngày nghiệp vụ, dựng lại từ sổ lệnh khi Redis mất dữ liệu, fail-closed theo rủi ro, hot key khách trả lương); 154 BPM duyệt khoản vay (BPMN, user task hộp thư việc, timer SLA/leo thang, gọi chấm điểm theo mẫu chờ sự kiện, phiên bản hoá quy trình, chốt chặn giải ngân một lần phía core); 155 thông báo biến động số dư qua Kafka (outbox cùng transaction chống dual-write, partition key theo tài khoản giữ thứ tự, commit offset sau khi gửi + dedup theo event+kênh, at-least-once vs exactly-once từng chặng, DLQ, đối soát bù hằng giờ); 156 lead di chuyển monolith J2EE sang microservice không downtime (strangler fig, chuyển theo năng lực từ thông báo đến chuyển tiền, shadow traffic + canary + đường lui ở gateway, CDC/expand-contract chia dữ liệu, session rút khỏi bộ nhớ tiến trình, ~~~flow+~~~seq).
- Mỗi câu viết cho người mới tiếp xúc công nghệ: mở đầu **Tóm tắt:**, mục thuật ngữ giải thích lần đầu kèm ví dụ đời thường, luồng từng bước, ~~~seq, code Java/Lua ngắn (153 có ~~~text cho Lua), bảng trade-off, ### Ví dụ đời thực có số liệu (ngân hàng hư cấu), ### Trả lời mẫu khi phỏng vấn, > Senior tip:, follow=3, độ dài 10.000–11.900 ký tự/câu. Không bịa API T24/NAPAS cụ thể: chỉ mô tả khái niệm file quyết toán/mã tham chiếu xuyên suốt.
- Refs: đã kiểm bằng `node scripts/check-links.mjs q-banking.js` → 14 link, hỏng 0, cảnh báo 0 (link Redis Lua ban đầu 404 đã thay bằng trang eval-intro đã kiểm chứng; còn lại NIST SP 800-63B, microservices.io transactional outbox, Kafka documentation, BPMN.org, martinfowler.com StranglerFig).
- Kiểm tra: `node --check js/data/q-banking.js` OK; `node scripts/build-light-index.js` đã chạy (ghi lại `js/data/index-light.js`); `node scripts/validate.js` → OK — không có lỗi (chỉ còn cảnh báo cũ ngoài phạm vi: lesson-patterns-006..010 chưa nằm trong PATH, related-index/search-index cũ do dữ liệu chung nhiều agent thay đổi — integrator chạy thêm `node scripts/build-related-index.js` và `node scripts/build-search-index.js` khi tích hợp nếu cần); `node scripts/check-owned.js tasks/T3591-q-banking-t24-2.md` → "check-owned: OK (js/data/q-banking.js)".

Reviewed-by: kilo (T3591R)
