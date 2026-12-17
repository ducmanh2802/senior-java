# T3965R — Fact-check nội dung mới của T3965

Status: DONE
Agent: opencode
Owns: `js/data/q-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3965 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed nội dung MỚI của T3965 (git diff HEAD: 3 dòng thêm vào js/data/q-microservices.js, nằm trong đáp án của microservices-166, microservices-167, microservices-168):

- microservices-166 (dòng 13867): "Ngoài ra, hãy đặt alert trên metric {{duplicate_detected_total}} và đối soát hàng ngày giữa bảng email_log và topic orders_topic..." — đúng kỹ thuật, nhất quán với ví dụ trên (đối soát 1:1) và Senior tip cùng câu (metric duplicate_detected_total).
- microservices-167 (dòng 13948): "Khi hệ thống ổn định..., metric {{producer_fenced_total}} phải bằng 0..." — đúng cơ chế epoch bump/zombie fencing; nhất quán với Senior tip của câu.
- microservices-168 (dòng 14084): KafkaTransactionManager cho sự kiện thông báo/phân tích, outbox cho tiền/đơn/kho, reconciliation hàng ngày — đúng so sánh trong đáp án câu.

Không phát hiện lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), không lỗi markup (không backtick, không ${, không khối ~~~ sai), không chữ nước ngoài lẫn vào (thuật ngữ kỹ thuật giữ nguyên tiếng Anh theo AGENTS.md §1). Không cần sửa — nội dung đã đúng.

Kiểm tra: `node --check js/data/q-microservices.js` OK; `node scripts/validate.js` không báo lỗi/cảnh báo nào cho q-microservices.js; `node scripts/check-owned.js tasks/T3965R-review.md` → OK.

Ghi chú: validate.js còn báo lỗi ở các file KHÔNG thuộc task này (q-banking.js cú pháp, bugs.js/lessons-banking.js/projects.js/path.js liên quan banking, index-light.js đã cũ do qs của các agent khác đã sửa uncommitted). Lỗi này tồn tại trước khi tôi bắt đầu, không do q-microservices.js, và theo luật 3–5 AGENTS.md tôi chỉ sửa file sở hữu (q-microservices.js), không động file khác.
