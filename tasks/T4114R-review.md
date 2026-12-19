# T4114R — Fact-check nội dung mới của T4114

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4114 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- jvm-125 (mục Direct memory): sửa sai markup `({-XX:MaxDirectMemorySize}` → `({{-XX:MaxDirectMemorySize}}`.
- jvm-125 (pitfall Direct memory): sửa cùng lỗi markup `({-XX:MaxDirectMemorySize}` → `({{-XX:MaxDirectMemorySize}}`.
- jvm-126: xoá phiên bản sai của `{{jfr}} CLI` ("có từ JDK 12 (11.0.6)"), không chắc chắn → viết lại thành `{{jfr}} CLI:`.
- Không có lỗi kiến thức khác (JEP 439 ZGC generational JDK 21, cờ -XX:+ZGenerational, MaxGCPauseMillis là mục tiêu, NMT baseline/summary.diff, MaxDirectMemorySize mặc định = max heap, allOf không fail-fast, commonPool cho *Async) — đã giữ nguyên, không chỉnh văn phong/dộ dài.
- validate.js: OK; check-owned: OK.
