# T3593R — Fact-check nội dung mới của T3593

Status: DONE
Agent: opencode
Owns: `js/data/q-scenario.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3593 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed nội dung mới của T3593 trong js/data/q-scenario.js (scenario-230..236, 7 câu mới): strangler fig/monolith→microservice, API công khai OAuth2/mTLS/rate-limit, WebSocket 480k kết nối, đặt chỗ khám (hold/unique constraint), AWS ECS/RDS Multi-AZ/SQS, CRUD nội bộ optimistic lock/audit log, tech lead ADR/spike.
- Kỹ thuật: đúng (Java 17/21, Spring Boot 3, Hibernate 6, PostgreSQL, AWS; không bịa API/flag, cơ chế không nói ngược, số liệu chỉ là ví dụ trong case hư cấu). Không lỗi kiến thức cần sửa.
- Markup: ~~~flow/~~~seq hợp lệ, không backtick, không ${, không ký tự Trung/Nhật/Hàn.
- Không chỉnh văn phong/độ dài/bố cục theo chỉ dẫn task.
- Đã chạy node scripts/build-light-index.js (câu hỏi mới làm index-light.js cũ). node scripts/validate.js q-scenario.js → OK. check-owned: OK.