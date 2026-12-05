# T3183R — Fact-check nội dung mới của T3183

Status: DONE
Agent: opencode
Owns: `js/data/q-english.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3183 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa (theo id):
- english-277: code comment viết sai `4*l likely` → `4*likely`; số liệu ước lượng sai — PERT (8 + 4×14 + 30)/6 + 5 ≈ 20.7 ngày, comment và ví dụ viết "16.8"/"17 ngày" → đã sửa thành "khoảng 20.7 ngày" / "khoảng 21 ngày". (số liệu vô căn cứ)
- english-146, 239, 258, 260, 264, 278, 280, 281, 282: đã review toàn bộ nội dung mới (q/a/follow/tags/markup `~~~seq`, `~~~text`, `~~~java`), không còn lỗi kiến thức, markup, hay chữ nước ngoài lẫn vào.

validate.js: không báo lỗi nào liên quan js/data/q-english.js. Các LỖI còn lại của validate.js (lessons-nextjs.js, related-index.js cũ…) nằm trong file của agent khác, task này không sở hữu, không sửa theo luật 3 AGENTS.md.
