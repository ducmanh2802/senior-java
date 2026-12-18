# T4039R — Fact-check nội dung mới của T4039

Status: DONE
Agent: opencode
Owns: `js/data/q-devops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4039 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed nội dung mới của T4039 trong `js/data/q-devops.js`: devops-290 (Kubernetes rolling update, readiness/liveness/startup probe `/actuator/health/*`, `server.shutdown=graceful`, `spring.lifecycle.timeout-per-shutdown-phase`, preStop, terminationGracePeriodSeconds = preStop + shutdown + buffer, exit 137, mặc định 30s), devops-291 (Argo Rollouts canary setWeight/pause, AnalysisTemplate, PromQL, SLO/SLI/burn-rate), devops-292 (ConfigMap/Secret, envFrom/secretKeyRef, SPRING_DATASOURCE_PASSWORD, SealedSecret bitnami.com/v1alpha1, ESO, namespace isolation) — không phát hiện lỗi API/flag bịa, mặc định sai, cơ chế ngược, số liệu vô căn cứ, lỗi markup, ký tự nước ngoài (Java 17/21, Spring Boot 3.x, K8s).
Lỗi đã sửa: devops-292 dòng "Cách xử lý: quay terug commit..." — chữ Đức "zurück" lẫn vào, sửa thành "hoàn tác commit".
`node --check js/data/q-devops.js`: OK. `node scripts/build-light-index.js`: OK (index-light.js tái sinh). `node scripts/validate.js`: không báo lỗi thuộc q-devops.js (lỗi labs-thread-test.js là file untracked của agent khác, tồn tại trước, không sở hữu, không sửa). `node scripts/check-owned.js tasks/T4039R-review.md`: OK.
