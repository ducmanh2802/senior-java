# T3766R — Fact-check nội dung mới của T3766

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3766 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- core-121: bỏ gợi ý dùng PowerMock (đã ngừng bảo trì từ 2020, không tương thích tốt Java 17+) để test static state; thay bằng Mockito `mockStatic`.
- core-122: sửa "chỉ dùng được public/protected method" — interface method không có protected/package (chỉ public, hoặc private helper của chính interface); default method chỉ gọi được các method public khai báo trong interface.
- core-125: sửa cơ chế Shenandoah — colored pointer là của ZGC; Shenandoah dùng forwarding pointer trong header object kèm load reference barrier. Đồng thời mềm hoá khẳng định tuyệt đối "pause < 10ms" thành "pause thường dưới 10ms".
- Các id còn lại trong diff T3766 (core-120, core-123, core-124, core-126, core-127 và sửa static block của core-121): đã đối chiếu, không phát hiện lỗi kỹ thuật/markup/ký tự lạ cần sửa. Không sửa nội dung đã có ở HEAD, không chỉnh văn phong.
- Kiểm tra: `node scripts/validate.js` → OK (chỉ còn cảnh báo cũ ở file khác); `node scripts/check-owned.js tasks/T3766R-review.md` → check-owned: OK.
