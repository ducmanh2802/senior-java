# T3454R — Fact-check nội dung mới của T3454

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3454 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review 10 câu hỏi mới (qz-devops-194 đến qz-devops-203). Tất cả đều đúng kỹ thuật:
- 194: Multi-stage Dockerfile benefit (image nhỏ, bảo mật) ✓
- 195: Liveness vs Readiness probe behavior ✓
- 196: CPU throttling vs OOM kill ✓
- 197: Canary deployment use case ✓
- 198: Helm --set override syntax ✓
- 199: GitHub Actions cache key best practice ✓
- 200: Prometheus counter vs gauge metric types ✓
- 201: RollingUpdate maxSurge/maxUnavailable for zero-downtime ✓
- 202: Memory limit -> OOMKilled ✓
- 203: Spring Boot layered jar caching benefit ✓
Validation OK — không có lỗi.
