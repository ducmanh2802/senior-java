# T3601R — Fact-check nội dung mới của T3601

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3601 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- concurrency-115: sửa thuật ngữ **Work-stealing** (task lớn thường dễ bị trộm, khớp cơ chế trong các câu cùng chủ đề: steal theo FIFO ở đầu deque của worker khác); sửa công thức **Amdahl** dùng f_seq (speedup_max = 1/(1-f_seq)) thay vì "X%"; sửa ví dụ I/O-bound (core 4, chờ DB 100 ms, tính toán 10 ms → W/C = 10 → khoảng 44 thread thay vì W/C = 9 → khoảng 40); URL `seen` Viblo xác minh tồn tại (4 vòng phỏng vấn tại Axon). node scripts/validate.js → OK; node scripts/build-light-index.js, build-related-index.js, build-search-index.js chạy lại; node scripts/check-owned.js tasks/T3601R-review.md → OK; node scripts/test-lessons.js → Lesson exercises OK: 639/639.
