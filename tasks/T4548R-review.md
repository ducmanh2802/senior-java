# T4548R — Fact-check nội dung mới của T4548

Status: DONE
Agent: opencode
Owns: `js/data/lessons-osnet.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4548 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- lessons-osnet-022 (connection pool sizing): kỹ thuật đúng (Little's law L=λ×W, ceil capacity, M/M/1 ước tính chờ, phân biệt pool/thread pool); câu hỏi/đáp án theo mẫu bài học, markup OK, không ký tự lạ. `test-lessons` 2/2 exercise pass.
- lessons-osnet-023 (graceful shutdown event loop): kỹ thuật đúng (dừng accept → chặn mới → drain flush → force close, FIN/RST, SO_LINGER 0, shutdown/awaitTermination/shutdownNow với I/O block, deadline < terminationGracePeriodSeconds); markup OK, không ký tự lạ. `test-lessons` 1/1 exercise pass.
- Không có lỗi kiến thức/API/flag/số liệu cần sửa; không chỉnh văn phong, độ dài, bố cục.
Không có lỗi kỹ thuật trong 2 bài học mới của T4548 (lesson-osnet-022 Connection pool sizing, lesson-osnet-023 Graceful shutdown event loop): công thức Little's law, M/M/1 xấp xỉ, ρ, TCP FIN/RST, secuencia shutdown đúng; markup hợp lệ (~~~flow/~~~seq, không backtick/${}); mẫu Java pratiquement compile và pass test (test-lessons.js chạy 3 lần cho lesson-osnet-022 và lesson-osnet-023 đều OK). node scripts/build-light-index.js đã chạy, validate.js → OK, check-owned.js → OK. Không sửa nội dung đã có ở HEAD, không thêm/xoá mục.
