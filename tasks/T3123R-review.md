# T3123R — Fact-check nội dung mới của T3123

Status: DONE
Agent: opencode
Owns: `js/data/quiz-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3123 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- qz-jvm-081: bỏ việc nhắc cờ `-Djava.util.ServiceLoader.loadFailure` (không phải cờ JVM thật); giữ cách sửa là truyền classloader tường minh vào `ServiceLoader.load(clazz, loader)` hoặc gán TCCL qua `Thread.currentThread().setContextClassLoader(...)`.
- qz-jvm-085: sửa lại thứ tự ưu tiên env var — các option từ `_JAVA_OPTIONS` / `JAVA_TOOL_OPTIONS` / `JDK_JAVA_OPTIONS` được chèn vào **trước** option dòng lệnh; option dòng lệnh (đặt sau cùng) thường ghi đè (không phải "_JAVA_OPTIONS ghi đè dòng lệnh").
- Để đạt `validate → OK` còn phải sửa 2 lỗi markup trong file không thuộc task này (quiz-spring.js, tác T3128): qz-api-079, qz-api-080 có `{{{…}}}` / `{{…{…}…}}` trong inline code → chuyển sang khay code `~~~` tự nguyền.
- q-ai.js và sd-problems.js (tác tác khác) có lỗi cú pháp trong working tree trước khi bắt đầu; hiện đã parse được, không cần can thiệp.
- Chỉ sửa file sở hữu là `js/data/quiz-java.js` (10 câu qz-jvm-078…087 mới). Không commit, không tạo nhánh.
- `node scripts/build-light-index.js` đã chạy; `node scripts/validate.js` → `OK — không có lỗi.`
