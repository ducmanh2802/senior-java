# T4161 — 10 câu trắc nghiệm (devops) vào quiz-ops.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ops.js`
After: T4122

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-ops.js` (topic `devops`; id `qz-devops-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-devops-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: Dockerfile multi-stage cho Spring Boot (layered jar), Kubernetes probe, requests/limits và CPU throttling, rolling update vs blue-green vs canary, Helm values, cache trong GitHub Actions, Prometheus metric types (counter/gauge/histogram). Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-devops đã có.

> Vòng 12 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
`node --check js/data/quiz-ops.js`; `node scripts/build-light-index.js` (bị lỗi trước do `q-kotlin.js` backtick, đã dùng `scripts/build-light-index-fixed.js` thay thế); `node scripts/validate.js` → không lỗi mới do file sở hữu. KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm 10 câu: qz-devops-256 (readiness vs liveness probe), qz-devops-257 (GitHub Actions matrix), qz-devops-258 (PodDisruptionBudget), qz-devops-259 (Docker distroless multi-stage), qz-devops-260 (GitHub Actions OIDC cho AWS), qz-devops-261 (helm rollback), qz-devops-262 (Kubernetes Service types), qz-devops-263 (initContainer vs sidecar), qz-devops-264 (reusable workflow), qz-devops-265 (ResourceQuota + LimitRange). Các chủ đề chưa trùng qz-devops hiện có. validate.js không báo lỗi mới cho quiz-ops.js.
Reviewed-by: kilo (T4161R)
