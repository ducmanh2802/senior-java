# T3181R — Fact-check nội dung mới của T3181

Status: DONE
Agent: opencode
Owns: `js/data/q-devops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3181 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Đã sửa lỗi markup trong câu hỏi devops-091 (QoS/Eviction): xóa ghi chú meta `(tránh lồng ngoặc nhọn trong inline code — dùng code block nếu cần)` đã lọt vào Senior tip. Đây là ghi chú nội bộ về định dạng markup, không phải nội dung trả lời phỏng vấn.
- Các câu hỏi devops-001 đến devops-025: nội dung kỹ thuật chính xác (Dockerfile multi-stage, JVM container support, Kubernetes Service/Ingress, rolling update zero-downtime, CronJob, PDB/topologySpreadConstraints, namespace boundary, SBOM/cosign/Kyverno, IRSA, PostgreSQL connection pooling, CPU 100% troubleshooting, load average, deleted file descriptor, TIME_WAIT/CLOSE_WAIT, JVM DNS cache, OOMKilled vs OOME, file descriptor limit, incident runbook, Pod Pending, QoS/eviction, CPU throttling/CFS, OOMKilled non-heap, kube-proxy/conntrack/gRPC load balancing, zero-downtime deploy guardrail, HPA custom metric, Kafka consumer graceful shutdown, Java 21 virtual threads/ZGC, log cost reduction Loki). Không phát hiện lỗi API/flag/cơ chế/số liệu sai.
- Validation `node scripts/validate.js` chạy OK cho q-devops.js (lỗi khác nằm ở lessons-nextjs.js, projects.js, path.js, index-light.js không thuộc phạm vi task).
