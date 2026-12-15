# T3751R — Fact-check nội dung mới của T3751

Status: DONE
Agent: opencode
Owns: `js/data/labs-thread.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3751 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review 2 lab mới (lab-thread-065, lab-thread-066). Cả hai đều đúng kỹ thuật:
- lab-thread-065: ShedLock lockAtMostFor hết hạn giữa chừng khi job phình từ 2p→20p, gây chạy trùng đa pod; fixedRate 5p khiến scheduler đơn luồng dồn lịch; fix: nới lockAtMostFor, claim-first UPDATE WHERE status=PENDING, recovery PROCESSING.
- lab-thread-066: Logback RollingFileAppender nén gzip đồng bộ khi rollover 200MB, chặn request thread giữ khóa appender ~25s, 186/200 thread BLOCKED; chu kỳ ~3.5p khớp log rate 1MB/s; fix: bỏ .gz/ghi stdout, AsyncAppender tradeoff đã phân tích đúng.
Không có lỗi markup, không có ký tự lạ. validate.js OK, check-owned OK.
