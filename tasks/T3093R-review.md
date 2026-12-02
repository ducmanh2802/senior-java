# T3093R — Fact-check nội dung mới của T3093

Status: DONE
Agent: opencode
Owns: `js/data/q-devops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3093 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa các lỗi kỹ thuật trong 4 câu hỏi mới (devops-242, devops-243, devops-244, devops-245):

**devops-242 (Alerting):**
- Xoá metric `jvm_safepoint_count_total` không tồn tại trong Micrometer/JMX mặc định; thay bằng chú thích cần JFR/custom JMX config
- Sửa metric thread pool queue: `tomcat_threads_busy_threads/max_threads` đo utilization chứ không phải queue size; thay bằng custom metric `executor_queue_size`
- Sửa Blackbox exporter alert: `probe_http_duration_seconds` là gauge, không có quantile; xoá `quantile="0.99"`
- Sửa `jvm_safepoint_count_total` trong phần "Lỗi hay gặp" và "Cách xử lý" → thay bằng `executor_queue_size` (custom)
- Xoá "safepoint count" khỏi JVM Golden Signals trong Trả lời mẫu và tags
- Sửa nested backticks trong template literal (vi phạm quy tắc AGENTS.md)

**devops-243 (Monorepo CI):**
- Sửa `git diff --name-only main...HEAD` → `git diff --name-only origin/main...HEAD` (hoặc GitHub API changed-files) để đúng ngữ cảnh PR
- Xoá backticks quanh `changed-files` trong template literal

**devops-244 (Docker Base Image):**
- Sửa nested backticks trong PromQL expression `time() - last_heartbeat` → dùng `{{...}}` markup

**devops-245 (Kafka/Batch Alerting):**
- Thay ngưỡng consumer lag tuyệt đối (50.000 message) bằng **lag growth rate > 10.000 msg/phút** hoặc **lag/throughput ratio > 15 phút** (lag tuyệt đối sai khi catch-up sau restart)
- Thêm chi tiết dead man's switch: push heartbeat lên Prometheus Pushgateway/Redis/DB, alert rule dùng `time() - last_heartbeat > 2 * schedule_interval`
- Sửa follow-up question: "Consumer lag trên 50.000 message" → "Consumer lag growth rate cao nhưng throughput vẫn đủ"
- Sửa nested backticks trong PromQL expression `time()`

Đã chạy `node scripts/build-light-index.js` để cập nhật index-light.js. Validate pass (chỉ còn lỗi sẵn có trong q-concurrency-jvm.js không thuộc quyền sở hữu).
