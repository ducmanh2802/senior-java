# T3937R — Fact-check nội dung mới của T3937

Status: DONE
Agent: opencode
Owns: `js/data/q-frontend.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3937 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Fact-check 10 câu trả lời mẫu mới (frontend-011…020): lifecycle, navigation guard, provide/inject, slot, async/Suspense/Teleport, axios/JWT/refresh, CORS, validation 2 phía, phân trang, hiệu năng. Không có lỗi kỹ thuật (API/flag bịa, cơ chế ngược, số liệu vô căn cứ, lỗi markup, backtick/`${`, chữ nước ngoài lạ). Không sửa nội dung (chỉ review, không chỉnh văn phong/độ dài).
