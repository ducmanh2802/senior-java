# T3772 — 10 câu trắc nghiệm (devops) vào quiz-ops.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ops.js`
After: T3737

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-ops.js` (topic `devops`; id `qz-devops-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-devops-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: Dockerfile multi-stage cho Spring Boot (layered jar), Kubernetes probe, requests/limits và CPU throttling, rolling update vs blue-green vs canary, Helm values, cache trong GitHub Actions, Prometheus metric types (counter/gauge/histogram). Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-devops đã có.

> Vòng 9 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Theo AGENTS.md mục "Câu trắc nghiệm": dạng tình huống/đoạn code thật, không hỏi định nghĩa suông; khoảng 1/4 là `multi: true` (Chọn 2); đáp án đúng rải đều vị trí; `explain` giải thích vì sao đúng **và vì sao từng phương án sai** là sai.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-ops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- Đã thêm 10 câu trắc nghiệm vào js/data/quiz-ops.js (topic devops), id qz-devops-216 .. qz-devops-225 (nối tiếp qz-devops-215, lớn nhất trong mọi file quiz).
- Các câu mới, không trùng với câu đã có (đã quét canary/blue-green/rolling-update, Helm values, actions/cache, Prometheus counter/gauge/histogram, multi-stage Dockerfile/layered jar, Kubernetes probe, requests/limits + CPU throttling):
  * qz-devops-216 (mid): Docker multi-stage + .dockerignore (giữ build context, tránh copy file nhạy cảm; không thay thế multi-stage).
  * qz-devops-217 (mid): Kubernetes liveness probe dạng exec (test -f file tín hiệu) cho worker không có web server.
  * qz-devops-218 (senior): CPU request 250m / limit 1000m — scheduling theo request, burst đến limit, vượt limit bị CFS throttle không kill; HPA tính theo request.
  * qz-devops-219 (senior): chỉ khai báo limit không khai báo request → Kubernetes tự gán request = limit → Pod Guaranteed.
  * qz-devops-220 (senior, multi Chọn 2): RollingUpdate maxSurge 2 / maxUnavailable 1 với 10 replica — tối đa 12 Pod sống, ít nhất 9 Ready, Deployment không tự rollback.
  * qz-devops-221 (senior): Helm chart bắt buộc Chart.yaml; values.yaml/templates/charts/ là tuỳ chọn; ưu tiên merge values (chart → -f files → --set).
  * qz-devops-222 (mid): GitHub Actions truyền file JAR giữa job bằng upload-artifact/download-artifact, không dùng cache cho artifact build.
  * qz-devops-223 (lead): Prometheus Summary không tổng hợp được p99 qua nhiều instance; phải dùng Histogram + histogram_quantile(sum(rate(...bucket)) by (le)).
  * qz-devops-224 (mid): actions/cache key hashFiles pom.xml thay đổi → cache miss; restore-keys là fallback tiền tố khớp, không đảm bảo.
  * qz-devops-225 (lead, multi Chọn 2): Counter http_requests_total reset về 0 khi restart; rate()/increase() xử lý reset, không dùng rate() trên Gauge.
- Tất cả câu viết tiếng Việt có dấu đầy đủ, không backtick, không ${, có **Tóm tắt:**, phân tích sai cho từng phương án, kết thúc > Senior tip:, đáp án đúng rải đều vị trí, 2 câu multi (≈1/4).
- `node --check js/data/quiz-ops.js`: OK.
- BLOCKER (bên ngoài quyền sở hữu task này): `node scripts/build-light-index.js` bị crash do lỗi cú pháp trong js/data/q-aws.js — file đã bị sửa (385 dòng thêm) bởi agent khác trong worktree chung, KHÔNG thuộc task T3772, theo AGENTS.md quy tắc 3 tôi không được đụng. Do đó js/data/index-light.js chưa thể sinh lại và `node scripts/validate.js` báo "index-light.js đã cũ" + thoát 1 (cùng có cảnh báo cũ từ lessons-aws.js/path.js). Cần chủ sở hữu q-aws.js sửa lỗi cú pháp, rồi chạy build-light-index.js và validate.js lại để đạt OK — không có lỗi.
Reviewed-by: kilo (T3772R)
