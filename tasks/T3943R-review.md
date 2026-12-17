# T3943R — Fact-check nội dung mới của T3943

Status: DONE
Agent: opencode
Owns: `js/data/quiz-gaps.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3943 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- qz-behavioral-094: sửa chữ nước ngoài "gather câu hỏi" → "gom câu hỏi".
- qz-behavioral-096: sửa chữ nước ngoài "suy entscheiden" (tiếng Đức) → "suy nghĩ".
- Nội dung kỹ thuật còn lại (behavioral/soft skills, ids 090–109) đã kiểm tra: đúng kiến thức, không bịa API/flag, markup hợp lệ, không thêm/xoá mục, không sửa nội dung tại HEAD.
- node scripts/validate.js → OK. node scripts/check-owned.js → OK.
