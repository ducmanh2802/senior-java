# T4208R — Fact-check nội dung mới của T4208

Status: DONE
Agent: opencode
Owns: `js/data/quiz-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4208 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Reviewed nội dung mới của T4208 trong js/data/quiz-java.js (qz-kotlin-031 → qz-kotlin-040, 10 câu trắc nghiệm Kotlin). Không tìm thấy lỗi kỹ thuật (nullable/safe-call/Elvis, data class equals+copy, extension static dispatch, scope functions let/apply/also/run/with, sealed class when exhaustiveness, companion @JvmStatic, @JvmOverloads constructor, Dispatchers.IO cho blocking JDBC, platform type gọi Java, destructuring componentN), không lỗi markup (~~~java fence cân bằng, \${ đã escape, không backtick trong nội dung), không ký tự ngoại ngữ. Tham chiếu chéo qz-kotlin-025/026/027/028 đều tồn tại. validate.js → OK, check-owned: OK.