# T3180R — Fact-check nội dung mới của T3180

Status: DONE
Agent: opencode
Owns: `js/data/q-devops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3180 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi kiến thức. 25 mục mới "### Trả lời mẫu khi phỏng vấn" (devops-001 → devops-025) là bản rút gọn, đúng kỹ thuật của phần "Trả lời miệng 1 phút" đã có sẵn; không sửa nội dung, không thêm/xoá mục.

Đã đối chiếu các điểm dễ sai và đều đúng:
- devops-001: `-Djarmode=tools` (Boot 3.3+), BuildKit secret, thứ tự layer, exec form PID 1 nhận SIGTERM, non-root.
- devops-002/015: `MaxRAMPercentage=75`, `-Xmx` ghi đè MaxRAMPercentage, cgroup v2 `cpu.max`/`memory.max`, 2 CPU/4GiB → G1, metric `container_cpu_cfs_throttled_periods_total`.
- devops-006/018: HPA `ceil(current*metric/target)`, sync 15s, CPU tính theo request, KEDA lag, Prometheus Adapter → custom/external.metrics.k8s.io.
- devops-013: `proxy_read_timeout` là khoảng lặng giữa hai lần đọc (không phải tổng), nginx ≥1.9.13 không retry non-idempotent, `client_max_body_size` mặc định 1m.
- devops-016/017: startup 5s×30=150s, liveness chỉ `livenessState`, readiness thêm `db`, Kafka không có indicator mặc định; `server.shutdown=graceful` chỉ lo HTTP, hai nhánh tắt Pod chạy song song.
- devops-021: Flyway Community không có undo, expand-contract, forward-fix, PITR mất cửa sổ dữ liệu.
- devops-023/024/025: `spring-boot-docker-compose` (3.1+), user-defined network có DNS theo tên (bridge mặc định không), relaxed binding `SPRING_DATASOURCE_URL`→`spring.datasource.url`, `configtree`, W3C `traceparent`.
Không có API/flag bịa, không có cơ chế nói ngược, không lẫn chữ nước ngoài, không lỗi markup/backtick/`${`.

Về validate: `node scripts/validate.js` hiện còn lỗi KHÔNG thuộc file này (lessons-nextjs.js chứa bài track "frontend", related-index.js cũ) do thay đổi chưa commit của agent khác trong worktree chung; `bash scripts/verify-staged.sh HEAD` → OK (HEAD sạch), và không có lỗi nào của q-devops.js. Không tự sửa file ngoài quyền sở hữu (mục 3 AGENTS.md).
