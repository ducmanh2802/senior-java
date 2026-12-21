# T4206R — Fact-check nội dung mới của T4206

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4206 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- architecture-111 (Saga): `ACAC` → `ACID` (sai viết tắt giao dịch).
- architecture-111: `coordenator` → `coordinator` (sai chính tả, 8 chỗ).
- architecture-111: `centro` → `trung tâm điều phối` (không phải từ hợp lệ, 4 chỗ).
- architecture-111: `Centroorchestration` → `Trung tâm điều phối (orchestration)` (từ ghép sai).
- architecture-109 (CQRS), architecture-110 (API Gateway/BFF): không có lỗi kiến thức, giữ nguyên.
node scripts/validate.js → OK. check-owned: OK.
