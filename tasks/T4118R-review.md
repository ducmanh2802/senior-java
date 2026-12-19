# T4118R — Fact-check nội dung mới của T4118

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4118 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi. Đã review 9 bổ sung của T4118 trong js/data/q-java.js (câu modern-017…025, phần "Trả lời mẫu khi phỏng vấn"): stream forEach/peek/Sonar, record+compact constructor vs Lombok, String.strip/trim/isBlank/NBSP-U+00A0/ZWSP-U+200B (xác thực JDK 17: cả hai không bị strip, U+3000/U+2003 bị cắt), Period/Duration/ChronoUnit/DST-plusDays/yyyy-HH-Clock, functional interface orElseGet/andThen/tùy chỉnh, sealed switch không default, lỗi stream thành dữ liệu UncheckedIOException cause/partitioning, Quản lý JDK LTS/latest/Oracle license, record không làm JPA entity. Tất cả đúng kỹ thuật, markup sạch (không backtick/`${`), không chữ nước ngoài lẫn vào; không cần sửa. node --check OK, node scripts/check-owned.js OK. LỖI validate.js còn lại ở quiz-java.js (không sở hữu, không sửa theo quy tắc 3 AGENTS.md).
