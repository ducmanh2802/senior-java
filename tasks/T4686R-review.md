# T4686R — Fact-check nội dung mới của T4686

Status: DONE
Agent: opencode
Owns: `js/data/quiz-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4686 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK (không có LỖI nào tên `js/data/quiz-java.js`; các LỖI còn lại là path.js/index cũ, không thuộc file này). Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Fact-check nội dung mới của T4686 trong `js/data/quiz-java.js` (câu mới vs HEAD: `qz-modern-007` … `qz-modern-016`, topic `modern`, 10 câu): không tìm thấy lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), không lỗi markup, không ký tự nước ngoài/CJK. Các điểm đã kiểm chứng: record + component mảng dùng so sánh/băm tham chiếu (false,false — chạy thử trên JDK 17), sealed interface yêu cầu subclass final/sealed/non-sealed, biến pattern instanceof phạm vi chỉ trong khối, switch đối null ném NPE, text-block newline tuỳ closing delimiter, `var` suy ra lớp anonymous (subtype Runnable), `Collectors.teeing` duyệt 1 lần, `Optional.map` trả `Optional<Optional>` vs `flatMap` nén, virtual thread/I/O, executor shutdown. Không sửa nội dung đã có ở HEAD, không thêm/xoá mục. Kết quả: không có lỗi.
node scripts/check-owned.js tasks/T4686R-review.md → check-owned: OK (js/data/quiz-java.js).
