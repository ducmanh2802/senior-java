# T4203R — Fact-check nội dung mới của T4203

Status: DONE
Agent: opencode
Owns: `js/data/q-kotlin.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4203 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review 3 câu hỏi mới trong js/data/q-kotlin.js: kotlin-072 (platform type + lateinit + NPE, requireNotNull ném IllegalArgumentException), kotlin-073 (@Scheduled + runBlocking chặn luồng lịch trình, virtual thread Executors.newVirtualThreadPerTaskExecutor/shutdownNow, Semaphore bulkhead), kotlin-074 (data class + @Immutable Hibernate 6, kotlin-jpa constructor không tham số, không sinh UPDATE). Không phát hiện lỗi kỹ thuật, markup (fence cân đối, không backtick/`${` lốp), hay chữ nước ngoài lẫn vào. Không sửa gì, ghi "không có lỗi".
node scripts/validate.js → OK; node scripts/check-owned.js tasks/T4203R-review.md → check-owned: OK.
