# T4162R — Fact-check nội dung mới của T4162

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4162 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức trong nội dung mới T4162 (js/data/q-java.js): 4 câu bổ sung (selector null NPE + case null trong switch pattern Java 21; text block Java 15 stable vs switch pattern Java 21 stable; @Scheduled fixedRate chạy chồng lấn với virtual thread → fixedDelay/khóa phân tán; Jackson @JsonTypeInfo/@JsonSubTypes bắt buộc cho sealed hierarchy khi deserialize) và 3 câu hỏi mới core-141 (String.intern/StringTable), core-142 (Error vs Exception, death spiral catch Throwable), core-143 (wildcard capture, PECS) đều đúng kỹ thuật Java 17/21. Đã verify StringTableSize mặc định JDK 17 = 65536 bằng `java -XX:+PrintFlagsFinal` (khớp nội dung). Không lỗi markup, không ký tự Trung/Nhật/Hàn, không thêm/xoá mục. validate.js không báo lỗi q-java.js (các LỖI lessons-jvm.js là của task khác, không sở hữu). check-owned: OK.