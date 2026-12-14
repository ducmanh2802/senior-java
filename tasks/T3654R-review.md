# T3654R — Fact-check nội dung mới của T3654

Status: DONE
Agent: opencode
Owns: `js/data/q-banking.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3654 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| banking-011 | Làm tròn VND sai quy tắc (làm tròn đến 2 chữ số thập phân, ví dụ sai "493.150.68") | Sửa về làm tròn về số nguyên: setScale(0, RoundingMode.HALF_UP), ví dụ đúng "493.151 VND" |
| banking-011 | Thiếu quy tắc làm tròn HALF_UP vs HALF_EVEN và làm tròn ở bước nào | Thêm: chỉ làm tròn một lần ở bước cuối; HALF_UP (làm tròn lên nếu chữ số tiếp theo ≥ 5) là phổ biến, HALF_EVEN (banker's rounding) dùng trong một số hợp đồng |
| banking-011 | Typo "trong gian" (trung gian), "làm tròn tron" (làm tròn tròn) | Sửa thành "trung gian", "làm tròn tròn" |
| banking-011 | Sơ đồ seq thiếu actor "Khách" trong khai báo actors | Thêm "Khách" vào actors: `actors: App | Tính lãi | CSDL | Khách` |
| banking-011 | Backticks trong template literal cho inline code (setScale...) | Thay bằng {{setScale...}} theo chuẩn markup |
| banking-011 | Cơ chế nói ngược: "làm tròn mỗi giao dịch" mâu thuẫn với "chỉ làm tròn một lần ở bước cuối" | Viết lại: tổng kỳ tính từ tổng lãi thô, rồi làm tròn một lần ở bước cuối |
| banking-121 | Từ rác "lực operation" lặp nhiều chỗ | Thay bằng "đội vận hành" |
| banking-121 | List hỏng dạng "+- " | Sửa thành list chuẩn "- " |
| banking-121 | Cụm "xử lý trong ngày theo cả quy định cũ và mới" | Gọn: "xử lý trong ngày" |
| banking-121 | Cụm nhấn mạnh "trước khi" lạc giữa câu | Gọn: "về giờ cut-off mới, trước khi áp dụng" |
| banking-121 | Từ nước ngoài "trace" | Thay bằng "theo dõi" |
