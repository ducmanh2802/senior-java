# T4613R — Fact-check nội dung mới của T4613

Status: DONE
Agent: opencode
Owns: `js/data/lessons-api.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4613 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- lesson-api-027 (GCRA/leaky bucket): công thức T=1000/refill, tau=(C-1)*T, neo TAT lần đầu, retryAfterMillis thuần — đúng. LeakyQueue drain bằng floor(rate*elapsed/1000), capacity check — đúng. test-lessons pass.
- lesson-api-028 (HTTP/2 vs HTTP/1.1): framing/multiplexing/HPACK, hai tầng HOL (TCP), h2 qua HTTPS ALPN, HTTP/3 QUIC — đúng. HttpScheduling h1=4200ms, h2 ideal=300ms, with loss=900ms — đúng. Http2Tracks stream id lẻ tăng dần, không reuse id đã đóng — đúng.
- validate.js → OK, test-lessons.js → 819/819 pass. Không có lỗi kiến thức.
