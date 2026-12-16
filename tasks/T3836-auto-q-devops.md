# T3836 — 3 câu hỏi Senior Java (devops) vào q-devops.js

Status: DONE
Agent: kilo
Owns: `js/data/q-devops.js`
After: T3793

Thêm **3 câu hỏi phỏng vấn mới** (topic: devops) vào `js/data/q-devops.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-devops.js`); đọc danh sách để **không trùng ý**.

Chủ đề: rollout an toàn trên Kubernetes cho service Java (readinessProbe vs livenessProbe vs startupProbe, graceful shutdown, preStop), canary với số liệu SLO và tự rollback, quản lý cấu hình nhiều môi trường không lộ secret.

> Vòng 10 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

- Đã thêm 3 câu vào `js/data/q-devops.js` (id nối tiếp sau devops-283): **devops-284** (senior, rollout/probe: readiness cascade khi phụ thuộc dùng chung như Redis chớp mắt — readiness chỉ cục bộ, health group, ngưỡng probe, cảnh báo số Pod sẵn sàng bằng 0), **devops-285** (lead, canary: phân tích theo phân đoạn khách hàng/cohort để lỗi tập trung không bị SLO tổng pha loãng, nhãn cardinality và quy tắc tự rollback ba điều kiện), **devops-286** (senior, cấu hình đa môi trường: khóa timeout gõ sai tên rơi về mặc định 30 giây thay vì 3 giây — fail-fast bằng @Validated và ignoreUnknownFields=false, schema values ở CI, đối chiếu danh mục khóa giữa môi trường, smoke test xác nhận giá trị hiệu lực).
- Các ý cơ bản về startup/readiness/liveness probe, preStop/graceful shutdown và canary SLO tổng đã có nhiều câu trong file (ví dụ devops-016, 017, 042, 054, 184, 192, 207–209, 234, 278, 279), nên task này chọn góc sâu/chưa có thay vì viết lại và không đụng các chủ đề đã bão hoà được liệt kê.
- Kiểm tra: `node --check js/data/q-devops.js` OK; `node scripts/qtool.js check js/data/q-devops.js devops-284 devops-285 devops-286` OK; `node scripts/check-owned.js tasks/T3836-auto-q-devops.md` in `check-owned: OK`; đã chạy `node scripts/build-light-index.js`. `node scripts/validate.js` hiện còn báo lỗi có sẵn ở file của agent khác (`q-security.js` security-148/149, `quiz-spring.js` qz-db-969/970), không thuộc file sở hữu của task này.
Reviewed-by: kilo (T3836R)
