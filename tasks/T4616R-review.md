# T4616R — Fact-check nội dung mới của T4616

Status: DONE
Agent: opencode
Owns: `js/data/q-banking.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4616 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

banking-175 (T4616, level senior): 2 lỗi đã sửa.
1. "làm tròn theo rule của ngân hàng" → "làm tròn theo quy tắc của ngân hàng" — chữ tiếng Anh "rule" lẫn vào câu tiếng Việt.
2. Tóm tắt gốc viết actual/365 "chỉ tính các ngày làm việc, ngày nghỉ được lùi..." — sai kiến thức: actual/365 đếm số ngày thực/lịch ngày; cuối tuần/lễ chỉ điều chỉnh ngày đáo hạn/thanh toán theo business day convention (Modified Following), không dùng làm cơ sở đếm số ngày lãi. Sửa tóm tắt và đoạn trả lời mẫu cho nhất quán với mục 4 của bài (ngày nghỉ tùy sản phẩm tính hay không tính).

banking-176, banking-177: đã kiểm tra kỹ thuật (công thức cut-off/value date, code Java 17, số liệu ví dụ) — không có lỗi kiến thức, markup, hay chữ nước ngoài lẫn vào; không sửa.

node scripts/check-owned.js tasks/T4616R-review.md → OK (js/data/q-banking.js). node scripts/validate.js không báo lỗi tên q-banking.js (file index-light.js đã cũ là do dữ liệu của các task khác trong worktree, không phải do file này; bản sửa của task này chỉ thay đổi văn bản đáp án, không ảnh hưởng id/topic/level trong index-light).
