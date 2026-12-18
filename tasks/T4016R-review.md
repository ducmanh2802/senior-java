# T4016R — Fact-check nội dung mới của T4016

Status: DONE
Agent: opencode
Owns: `js/data/quiz-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4016 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review 10 câu trắc nghiệm Kotlin mới (qz-kotlin-101 đến qz-kotlin-110) trong quiz-java.js:
- qz-kotlin-101: Platform type & NPE khi gán nullable Java String vào Kotlin non-nullable String — đúng.
- qz-kotlin-102: data class equals/hashCode so sánh tất cả property trong primary constructor — đúng.
- qz-kotlin-103: Extension function static dispatch theo kiểu khai báo, không dynamic dispatch — đúng.
- qz-kotlin-104: ?.let + ?: chuyển nullable thành non-nullable, kiểu Int — đúng.
- qz-kotlin-105: when expression với sealed class nullable bắt buộc xử lý null — đúng.
- qz-kotlin-106 (multi): launch non-blocking, cancel non-blocking, coroutine phải tự cooperate qua isActive/delay — đúng.
- qz-kotlin-107: Structured concurrency: coroutineScope hủy sibling khi một child fail — đúng.
- qz-kotlin-108: lateinit từ Java ném UninitializedPropertyAccessException (subclass IllegalStateException) — đúng.
- qz-kotlin-109 (multi): let trả về kết quả lambda, apply trả receiver, also trả receiver — đúng.
- qz-kotlin-110: by lazy chạy lần đầu truy cập, cache, mặc định SYNCHRONIZED thread-safe — đúng.
Không tìm thấy lỗi kỹ thuật, markup, hay ký tự lạ. Validate OK, check-owned OK.
