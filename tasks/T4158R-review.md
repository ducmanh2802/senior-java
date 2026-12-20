# T4158R — Fact-check nội dung mới của T4158

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4158 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- design-118: sửa lỗi kỹ thuật "XML/JSON" → "XML" ở 2 chỗ (tóm tắt, mục 2 Định dạng chuẩn): e hóa đơn gửi cơ quan thuế (Quy định GDT/Thông tư 78/2021/TT-BTC) dùng XML, không phải JSON. Còn lại trong design-118 và design-116, design-117: kỹ thuật đúng (outbox pattern, idempotency key = số hóa đơn, backoff, 4xx không retry, unique constraint cặp bác sĩ/giờ, FOR UPDATE, pre-offer TTL 10–15 phút, streaming reader + checkpoint 1.000 dòng + upsert idempotency…).
- Markup: không có backtick/`${` trong template literal, sơ đồ ~~~seq parse OK, không có chữ nước ngoài lẫn vào (thuật ngữ kỹ thuật preserved tiếng Anh theo quy ước).
- Không thêm/xoá mục, không sửa nội dung đã có ở HEAD.