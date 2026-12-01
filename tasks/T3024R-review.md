# T3024R — Fact-check nội dung mới của T3024

Status: DONE
Agent: opencode
Owns: `js/data/sd-problems.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3024 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- sd-083: sửa sơ đồ `~~~seq` có 7 actor (vượt giới hạn 2–6) thành 6 actor bằng gộp actor "Cam bao nhiet" vào Shipper (tin nhắn tự xử lý `Shipper -> Shipper`). (lỗi markup)
- sd-085: sửa ký tự Nga "для" → "for" trong comment schema local DB (line 13550). (chữ nước ngoài lẫn vào)
- Không có lỗi kiến thức (API/flag bịa, số liệu vô căn cứ, cơ chế nói ngược) nào cần sửa trong nội dung mới (sd-082, sd-083, sd-084, sd-085, sd-086, sd-087). Không thêm/xoá mục, không sửa nội dung HEAD. node scripts/validate.js → OK.