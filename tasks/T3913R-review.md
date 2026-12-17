# T3913R — Fact-check nội dung mới của T3913

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3913 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed 2 thay đổi mới trong `js/data/q-system-design.js` (do model free viết, chưa review):

1. Spring transaction proxy mặc định (sau `~~~java` OrderService/REQUIRES_NEW): cũ nói "Spring Boot mặc định dùng CGLIB" → mới nêu đúng: mặc định `proxy-target-class=false`, bean có interface dùng JDK dynamic proxy (chỉ method public của interface), bean không có interface hoặc bật `proxy-target-class=true` dùng CGLIB; CGLIB yêu cầu class/method không `final`; cả hai đều không proxy method `private`. Kiến thức đúng, không cần sửa.
2. `design-112` (Nhập file Excel 500.000 dòng): sửa typo "đọc file dòng demi dòng" → "đọc file từng dòng". Đã đúng.

Không còn lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), không lỗi markup, không chữ nước ngoài lẫn vào → không cần sửa nội dung.

`node scripts/validate.js` → `OK — không có lỗi.`
`node scripts/check-owned.js tasks/T3913R-review.md` → `check-owned: OK (js/data/q-system-design.js)`
