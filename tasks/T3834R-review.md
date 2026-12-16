# T3834R — Fact-check nội dung mới của T3834

Status: DONE
Agent: opencode
Owns: `js/data/q-english.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3834 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check 4 câu mới của T3834 (`english-327`..`english-330`, so với HEAD) trong `js/data/q-english.js`. Đã sửa 2 lỗi kiến thức, không chỉnh văn phong/độ dài/bố cục, không thêm/xoá mục:

- `english-328`: bảng "Thay thế chấp nhận được" gộp mã hoá và hash cùng khẳng định "không thể đảo ngược để lấy số thẻ" — sai với mã hoá (đảo ngược được bằng khoá). Đã sửa ô lý do thành: hash không đảo ngược; mã hoá chỉ dùng kèm quản lý khoá nghiêm ngặt. Phần còn lại đúng: PCI DSS cấm lưu CVV sau uỷ quyền và ghi PAN đầy đủ vào log; log bị sao lưu/chia sẻ rộng hơn DB thanh toán; chỉ ghi 4 số cuối + transaction/correlation ID là thay thế đúng.
- `english-329`: "Trả lời mẫu khi phỏng vấn" nói dành 1 tuần chuẩn bị rồi "ship in week three", lệch với đoạn thoại đàm phán phía trên (chuẩn bị 1 tuần, ship tuần sau) và với mốc "ship in two weeks" ở lựa chọn 1. Đã sửa thành "ship the following week".
- `english-327`, `english-330`: không có lỗi kiến thức (cấu trúc thông báo sự cố cho khách hàng, cấm đổ lỗi/hứa quá mức; nội dung handoff on-call, ngưỡng/ngân sách ví dụ tự nhất quán trong mẫu, không có API/flag bịa nào được khẳng định như mặc định toàn cục).

Kiểm tra:
- `node --check js/data/q-english.js` → OK.
- `node scripts/check-owned.js tasks/T3834R-review.md` → `check-owned: OK (js/data/q-english.js)`.
- `node scripts/validate.js`: không có lỗi nào thuộc `q-english.js`/`english-327`..`330`; validate toàn cục vẫn đỏ do lỗi ở file khác có sẵn trong worktree dùng chung (`q-security.js` lỗi cú pháp kéo theo hàng loạt related trỏ tới `security-*`, cộng cảnh báo index cũ) — ngoài phạm vi sở hữu của task này, không tự sửa.
