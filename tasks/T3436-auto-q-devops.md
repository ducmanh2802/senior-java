# T3436 — 3 câu hỏi Senior Java (devops) vào q-devops.js

Status: DONE
Agent: kilo
Owns: `js/data/q-devops.js`
After: T3414

Thêm **3 câu hỏi phỏng vấn mới** (topic: devops) vào `js/data/q-devops.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-devops.js`); đọc danh sách để **không trùng ý**.

Chủ đề: rollout an toàn trên Kubernetes cho service Java (readinessProbe vs livenessProbe vs startupProbe, graceful shutdown, preStop), canary với số liệu SLO và tự rollback, quản lý cấu hình nhiều môi trường không lộ secret.

> Vòng 8 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Không viết thêm** về các chủ đề đã có quá nhiều bài/câu: circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit, cache stampede. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-devops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- Đã thêm 3 câu vào `js/data/q-devops.js` (id nối tiếp sau devops-267, đếm trước/sau bằng `node scripts/qtool.js list`: 267 → 270 câu devops, không mất mục nào):
  - `devops-268` (senior): rollout với kết nối SSE dài hạn — vì sao `server.shutdown=graceful` không cứu được request không bao giờ kết thúc, stream hữu hạn tuổi + jitter, điểm drain qua preStop httpGet, readiness DOWN khi drain, ngân sách grace period, client reconnect backoff có jitter + Last-Event-ID replay. Góc này khác devops-004/017/016/234 (HTTP ngắn/Kafka/probe cơ bản).
  - `devops-269` (senior): traffic mirroring/shadow trước canary — vì sao mirror thẳng POST thanh toán tạo tác dụng phụ lần hai, dry-run chặn ở điểm nghẽn dùng chung, stub downstream, che dữ liệu nhạy cảm; cổng SLO hai lớp với ngưỡng mẫu tuyệt đối và trạng thái inconclusive trước khi tự rollback. Khác các bài Argo Rollouts canary nặng (devops-042/184/202/235/247) ở bước shadow và thống kê mẫu tối thiểu.
  - `devops-270` (lead): promote cấu hình DEV→SIT→UAT→PROD cho 20 team — phần không nhạy cảm trong Git dạng base/overlay có version, secret ngoài Git qua External Secrets Operator theo từng môi trường, pipeline render + validate schema + quét secret + contract test khởi động Spring bằng tên biến PROD giá trị giả, rollback config version độc lập với image digest. Khác devops-248 (drift/checksum) và devops-183/236 (ESO/rotation) ở góc promote có cổng kiểm tra và quy trình nền tảng cho nhiều team.
- Không viết về các chủ đề cấm (circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket, cache stampede).
- Nghiệm thu đã chạy: `node --check js/data/q-devops.js` OK; `node scripts/build-light-index.js` đã ghi lại `js/data/index-light.js`; `node scripts/validate.js` → `OK — không có lỗi.` (còn cảnh báo có từ trước ở file khác và related/search index cũ, không thuộc phạm vi task). Không commit.
Reviewed-by: kilo (T3436R)
