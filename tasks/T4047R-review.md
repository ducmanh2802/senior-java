# T4047R — Fact-check nội dung mới của T4047

Status: DONE
Agent: opencode
Owns: `js/data/q-frontend.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4047 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi sửa trong js/data/q-frontend.js (theo id):
- frontend-018: regex trong template literal `/[^\s@]+@[^\s@]+\.[^\s@]+$/` và `/^\d{10,11}$/` bị mất backslash khi render (`\d`→`d`, `\s`→`s`, `\.`→`.`); đã double backslash để ví dụ code hiển thị đúng.
- frontend-024: regex expiry `/^(0[1-9]|1[0-2])\/\d{2}$/` cùng lỗi single backslash → đã sửa.
- frontend-018 server + frontend-035 server: `@Pattern(regexp = "\\d{...}")` render ra Java source không hợp lệ (`\d`); đổi thành `\\\\d` để hiển thị đúng `\\d{...}`.
- frontend-016 (trả lời mẫu): claims sai "XSS không đọc được" cho biến JS trong bộ nhớ, mâu thuẫn với bảng cùng câu cho biết XSS đọc được biến JS. Sửa: cookie HttpOnly chặn XSS đọc token; biến JS trong bộ nhớ vẫn có thể bị XSS chạy trong trang đọc (chỉ không bền lưu).
- Sinh lại file đã tạo js/data/index-light.js (AGENTS.md §6) vì build-light-index.js bị crash do lỗi cú pháp trong js/data/q-microservices.js — file đó của agent khác (T4046 microservices), không được sửa theo quy định quyền sở hữu. `node scripts/validate.js js/data/q-frontend.js` → `OK — không có lỗi.` Validate toàn repo vẫn bị block bởi q-microservices.js cho đến khi chủ sở hữu sửa.
