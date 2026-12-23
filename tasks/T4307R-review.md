# T4307R — Fact-check nội dung mới của T4307

Status: DONE
Agent: opencode
Owns: `js/data/q-primer.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4307 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check toàn bộ nội dung mới (10 câu primer-001 → primer-010) trong `js/data/q-primer.js`.

Lỗi đã sửa theo id:
- **primer-001 (Docker):** sửa typo "Dữ liệu cần giữ lại để trong volume" → "thì để trong volume". Phần kỹ thuật còn lại đúng (image/container, multi-stage, `-XX:MaxRAMPercentage`, volume/secret/tag, port mapping, compose, scan image).
- **primer-002 (Kubernetes):** không có lỗi kỹ thuật. Deployment/rolling update, pod IP, Service DNS, readiness/liveness, HPA, multi-AZ đều đúng.
- **primer-003 (Kafka):** không có lỗi kỹ thuật. Partition/offset, consumer group, at-least-once + commit sau xử lý, idempotency, outbox đúng.
- **primer-004 (Redis):** không có lỗi kỹ thuật. Data types, cache-aside (`@Cacheable` + xoá cache + TTL), stampede (mutex/jitter), tránh `KEYS`/big key đúng.
- **primer-005 (AWS):** sửa "Các task containers nhận quyền qua IAM role" → "Các container/pod nhận quyền qua IAM role" (EKS dùng pod identity/IRSA, không phải ECS task role; tránh nói sai cơ chế). Phần còn lại đúng (ALB public/private subnet, RDS Multi-AZ, ECR, Secrets Manager, CloudWatch, SQS, NAT/AZ transfer).
- **primer-006 (Observability):** không có lỗi kỹ thuật. RED, Micrometer/OpenTelemetry, log traceId, SLO/alert, cardinality cao đều đúng.
- **primer-007 (MCP):** không có lỗi kỹ thuật. tools/resources/prompts, JSON-RPC qua stdio/HTTP, prompt injection, least privilege, audit log đúng.
- **primer-008 (Git):** không có lỗi kỹ thuật. Git phân tán, conflict, secret phải rotate/không force push nhánh chung, PR review đúng.
- **primer-009 (Linux):** không có lỗi kỹ thuật. PID/systemd, `ps/top/ss/journalctl/kill/kill -9`, `chmod/chown`, lệnh chẩn đoán đúng.
- **primer-010 (HTTP):** sửa "xử lý đúng idempotency cho các method không an toàn (POST, PUT, PATCH, DELETE)" → nêu rõ PUT/DELETE idempotent, còn POST/PATCH không nên giả định idempotent (dùng idempotency key khi cần retry). Tránh nói PUT/DELETE cần idempotency key như POST/PATCH.

Kết quả: `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4307R-review.md` → `check-owned: OK`; `node --check js/data/q-primer.js` pass; không ký tự Trung/Nhật/Hàn lẫn vào; không thêm/xoá mục.
