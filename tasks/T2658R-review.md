# T2658R — Fact-check nội dung mới của T2658

Status: DONE
Agent: opencode
Owns: `js/data/labs-incident.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2658 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
**lab-incident-066 (Thundering herd cache stampede):**
- Sửa metric `db_query` từ 2.010/100ms (vô lý: 20k qps với 160 connection) thành ~350/100ms (phù hợp throughput thực tế ~3.5k qps = 160 conn / 45ms)
- Sửa Redis MONITOR SET count từ 1.250/key thành ~180/key (phù hợp: 500 req/s/key × 0.3s window ≈ 150 request hoàn tất)
- Cập nhật answer & rubric khớp số liệu thực tế

**lab-incident-067 (Mobile retry unkind duplicate orders):**
- Sửa mobile retry config artifact: thêm comment "CO BUG" và giải thích lỗi logic (`retryCount >= 3` nên là `< 3`, `!error.response` bắt cả timeout)
- Sửa correlationId timestamps trong log từ 2023 (1702345212104) thành 2026 (1765497612104)
- Sửa mobile retry fix code: phân biệt đúng network error (`!error.response && error.code !== 'ECONNABORTED'`) vs timeout/5xx
- Sửa backend idempotency code: dùng atomic `SET NX` (setIfAbsent) thay vì check-then-set race condition
- Sửa hint & guideline: điều kiện retry chính xác `!error.response && error.code !== 'ECONNABORTED'`
- Sửa định lượng: giải thích chênh lệch 1.410 vs 920 req/s do retry cascading
