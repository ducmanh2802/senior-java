# T4258R — Fact-check nội dung mới của T4258

Status: DONE
Agent: opencode
Owns: `js/data/q-devops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4258 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- devops-025: sửa câu "Kiểm tra bằng kubectl exec in env..." → "{{kubectl exec tên-pod -- env}} hoặc gọi {{/actuator/env}}..." (lệnh kubectl sai cú pháp, trộn chữ Anh vào câu Tiếng Việt).
- Các phần thêm khác của T4258 (compose profiles/.env/Kafka advertised listeners, debug container stdout/getent/nc/host.docker.internal/bind mount non-root, ConfigMap subPath, immutability tag + SHA digest + OCI label, OIDC xoá access key, CronJob checkpoint, PDB/Kyverno, namespace onboarding, IRSA) đã review: đúng kỹ thuật, không lỗi markup, không thêm/xoá mục, không động nội dung đã có ở HEAD.
- node scripts/validate.js → OK; node scripts/check-owned.js tasks/T4258R-review.md → check-owned: OK.
