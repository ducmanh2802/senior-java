# T3041R — Fact-check nội dung mới của T3041

Status: DONE
Agent: opencode
Owns: `js/data/lessons-devops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3041 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Đã sửa: lesson-devops-009.body ("### SLO và error budget") viết ngược công thức error budget: `remaining = sloPercent/100 * total - errors` → `remaining = (100 - sloPercent) / 100 * total - errors` (phù hợp với code tham khảo và check question lesson-devops-009).
- Khác: không có lỗi kỹ thuật trong js/data/lessons-devops.js (đã kiểm tra lại preStop.sleep = KEP-3960 beta K8s 1.30, đúng; công thức sizing heap/GC/pool, token bucket, circuit breaker, retry budget, HPA, DORA, quality gate, RBAC, golden path, pipeline DAG… đúng).
- `node scripts/test-lessons.js`: 545/545 OK. `node --check` OK.
- `node scripts/validate.js`: còn LỖI ở lessons-spring.js (flow node quá nhiều, ~~~ chưa đóng ở lesson-spring-003/004/005/009/011) — file này KHÔNG thuộc quyền sở hữu task này (AGENTS.md mục 3), tôi không được sửa. Đề xuất integrator sửa lessons-spring.js rồi chạy lại validate.js tới khi in OK.