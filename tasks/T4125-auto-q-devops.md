# T4125 — 3 câu hỏi Senior Java (devops) vào q-devops.js

Status: DONE
Agent: kilo
Owns: `js/data/q-devops.js`
After: T4091

Thêm **3 câu hỏi phỏng vấn mới** (topic: devops) vào `js/data/q-devops.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-devops.js`); đọc danh sách để **không trùng ý**.

Chủ đề: rollout an toàn trên Kubernetes cho service Java (readinessProbe vs livenessProbe vs startupProbe, graceful shutdown, preStop), canary với số liệu SLO và tự rollback, quản lý cấu hình nhiều môi trường không lộ secret.

> Vòng 12 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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
- Đã thêm: `devops-299` (senior) — rollout nhiều lớp proxy/LB: vì sao preStop 15s/graceful 30s/grace 60s vẫn 502-503; thứ tự endpoint → deregistration → preStop → SIGTERM → graceful; bảng cấu hình theo lớp; pitfalls; ví dụ 6 replica/1200 rps/47 lỗi/30 deploy 0 lỗi; follow 3.
  Góc chọn: file đã rất dày về probe/rolling/graceful (ví dụ 151, 193, 201, 207), nên chuyển sang **deregistration delay và drain nhiều tầng** (chưa có: `deregistration`/`connection draining` = 0).
- Đã thêm: `devops-300` (lead) — canary khi không có Argo/Service mesh: DNS vs Nginx L7 weight/header/cookie, vì DNS TTL/cache/connection reuse không cho 5%; metric theo `version`, sample size, multi-window burn rate, vòng lặp tự rollback; Java Micrometer + flow; bảng cách tách; pitfalls; ví dụ 800 rps/5%/10 phút/24.000 request/3,2% thực/rollback 2 phút; follow 3.
  Góc chọn: canary đã có nhiều (196, 202, 208, 226, 285) nhưng chủ yếu Argo/mesh; đây là góc **chỉ có Nginx + DNS** và bài toán sample size/tỉ lệ thực.
- Đã thêm: `devops-301` (senior) — rotate DB password + API key cho 4 môi trường/20 Pod mỗi nơi qua AWS Secrets Manager + ESO: 3 bước mới→chuyển→revoke, cửa sổ dual/grace, env/subPath không cập nhật, file mount/CSI/reload/rollout, leak trong log/CI/diff/heap dump, RBAC, gate verify; Java đọc file + flow; bảng cách nén; pitfalls; ví dụ SIT 12 phút/PROD ~55 phút/0 downtime; follow 3.
  Góc chọn: rotation/ESO đã có (183, 206, 236, 248, 270), nhưng chưa có **rotate đồng thời nhiều môi trường với shared credential + chống leak + gate chuyển consumer**.
- Đếm id: trước khi thêm có 297 id devops (001–298, trừ 050 vốn đã thiếu), sau khi thêm có 300 id (001–301, vẫn trừ 050); không có id trùng, 299–301 nối tiếp 298.
- Chạy: `node --check js/data/q-devops.js` OK; `node scripts/build-light-index.js` OK (index-light đã cập nhật); `node scripts/validate.js` → `OK — không có lỗi.` (các warning path.js/assess là có sẵn, không phải lỗi và không thuộc file này); `node scripts/check-owned.js tasks/T4125-auto-q-devops.md` → `check-owned: OK (js/data/q-devops.js)`.
- Không commit/push, không tạo branch, không kill tiến trình, không mở trình duyệt. Chỉ thay `js/data/q-devops.js` (nội dung) và `js/data/index-light.js` (file sinh ra theo yêu cầu task).
Reviewed-by: kilo (T4125R)
