# T3414 — 3 câu hỏi Senior Java (devops) vào q-devops.js

Status: DONE
Agent: kilo
Owns: `js/data/q-devops.js`
After: T3367

Thêm **3 câu hỏi phỏng vấn mới** (topic: devops) vào `js/data/q-devops.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-devops.js`); đọc danh sách để **không trùng ý**.

Chủ đề: giảm thời gian CI từ 25 phút xuống dưới 10 phút cho monorepo Java (cache Maven/Gradle, test song song, chỉ build module đổi), image container nhỏ và an toàn (distroless, non-root, quét CVE), chọn 4 golden signals và viết alert không gây mệt mỏi.

> Vòng 7 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

- 2026-12-10 integrator: bản trước làm hỏng cú pháp JS (backtick trong template literal / object cắt dở) nên file đã được đưa về HEAD. Làm lại từ đầu; inline code PHẢI dùng {{code}}, không backtick; chạy node --check <file> sau mỗi lần ghi.
- 2026-12-10 (agent T3414): Đã thêm 3 câu bằng `qtool append` (atomic, không đụng mục cũ): **devops-265** (senior, CI monorepo 25→~8,7 phút: đo timeline đường găng + tính tập module ảnh hưởng gồm cả dependent để tránh CI xanh giả khi sửa thư viện dùng chung — góc sâu hơn các câu CI cũ vốn tập trung cache/shard/flaky), **devops-266** (senior, image distroless non-root + read-only rootfs: lỗi quyền ghi file /tmp, ghi log, volume qua fsGroup; securityContext mẫu + Dockerfile — góc vận hành quyền file, khác các câu Dockerfile/CVE chung đã có), **devops-267** (lead, 4 golden signals theo từng workload HTTP/Kafka/batch: page cho triệu chứng, ticket cho saturation dẫn trước như Hikari pending/Kafka lag/tiến độ batch). Mỗi câu đủ cấu trúc Tóm tắt → cơ chế → code/YAML → bảng trade-off → pitfall → Ví dụ đời thực có số liệu → Trả lời mẫu → Senior tip, follow=3, không backtick, không `${`.
- Kiểm chứng: `node --check js/data/q-devops.js` OK sau mỗi lần append; `node scripts/qtool.js check js/data/q-devops.js` → "check: OK"; `node scripts/validate.js` chạy hết và **không báo lỗi nào cho q-devops.js/devops-265..267**.
- **Chưa chạy được phần toàn cục**: `node scripts/build-light-index.js` và `validate.js` toàn cục vẫn đỏ do `js/data/q-sql.js` (file của agent khác, đang sửa dở trong cùng worktree) còn lỗi cú pháp backtick trong template literal (lỗi nhảy từ dòng 11687 xuống 12007 khi thử lại) → hệ quả: topic sql = 0 câu, lỗi lan sang lessons-sql/projects/path, và `index-light.js` bị báo cũ. Đề xuất integrator/agent sở hữu q-sql.js sửa các backtick thành {{code}} rồi chạy lại `node scripts/build-light-index.js` + `node scripts/validate.js` để chốt (file q-devops.js đã sẵn sàng, không cần sửa thêm). Không commit theo luật.
Reviewed-by: kilo (T3414R)
