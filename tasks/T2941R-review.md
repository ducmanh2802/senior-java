# T2941R — Fact-check nội dung mới của T2941

Status: DONE
Agent: opencode
Owns: `js/data/q-devops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2941 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi. Ba câu hỏi mới (devops-225, devops-226, devops-227) đều chính xác kỹ thuật:
- devops-225: readiness/liveness/startup probe phân biệt đúng, readiness check DB là anti-pattern, preStop sleep 5s + Spring Boot graceful shutdown config đúng.
- devops-226: Canary metric tách version, relative threshold vs baseline, Argo Rollouts analysis template với failureLimit 3, rollback weight 0/100.
- devops-227: ConfigMap/Secret phân tầng đúng, ESO sync từ Vault/AWS Secrets Manager, Git chỉ chứa ExternalSecret CRD, refreshInterval 1h, pod annotation reload.
Validation pass, không cần sửa file dữ liệu.
