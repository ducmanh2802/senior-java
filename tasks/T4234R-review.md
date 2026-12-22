# T4234R — Fact-check nội dung mới của T4234

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4234 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Review toàn bộ nội dung mới của T4234 trong js/data/q-concurrency-jvm.js (các câu đã sửa: concurrency-126 retry, concurrency-127 token bucket, jvm-129 JFR custom event, concurrency-129 fallback chain). Không còn lỗi kiến thức (API/flag bịa, cơ chế ngược, số liệu vô căn cứ), lỗi markup, hay chữ nước ngoài trong diff: các từ nước ngoài đã đổi sang tiếng Việt (densité→dồn, trafic→lưu lượng, breakthrough→đập vào, llamada→lời gọi, exploding→tách) và API giả `Clock.nanos()` đã được sửa thành `LongSupplier.getAsLong()` — hết đúng kỹ thuật Java 17/21. Không cần sửa thêm. node scripts/validate.js → OK; node scripts/check-owned.js → OK.
