# T3116R — Fact-check nội dung mới của T3116

Status: DONE
Agent: opencode
Owns: `js/data/q-devops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3116 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức. Đã fact-check 3 mục mới của T3116:
- devops-246 (native sidecar K8s 1.29+ / Istio Envoy / Cloud SQL proxy): đúng về SIGTERM đồng thời cho mọi container, native sidecar (init container restartPolicy: Always) tắt sau app, preStop đặt trên app, terminationGracePeriodSeconds = preStop + drain + buffer, holdApplicationUntilProxyStarts, EXIT_ON_ZERO_DURATION, port 15001/15006, image cloud-sql-proxy:2, sleep action K8s 1.30+ cho distroless.
- devops-247 (bake time / postPromotionAnalysis / rollbackWindow / scaleDownDelaySeconds): đúng field Argo Rollouts, metric Micrometer hikaricp_connections_active & jvm_memory_used_bytes{area="heap"}, burn-rate 14.4 = 2% budget 30 ngày ở cửa sổ 1h. `http_requests_total` giữ nguyên vì là quy ước metric chung đã dùng xuyên suốt file.
- devops-248 (immutable ConfigMap/Secret + checksum + spring.config.import configtree): đúng immutable: true, checksum annotation gây rollout nguyên tử, configtree optional, thứ tự ưu tiên env đè file mount, ESO/gitleaks.

Không sửa nội dung (không có lỗi để sửa). node scripts/validate.js → OK.
