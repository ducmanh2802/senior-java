# T4182 — 3 câu hỏi Senior Java (devops) vào q-devops.js

Status: DONE
Agent: kilo
Owns: `js/data/q-devops.js`
After: T4125

Thêm **3 câu hỏi phỏng vấn mới** (topic: devops) vào `js/data/q-devops.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-devops.js`); đọc danh sách để **không trùng ý**.

Chủ đề: giảm thời gian CI từ 25 phút xuống dưới 10 phút cho monorepo Java (cache Maven/Gradle, test song song, chỉ build module đổi), image container nhỏ và an toàn (distroless, non-root, quét CVE), viết alert theo SLO burn-rate không gây mệt mỏi.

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
Thêm 3 câu hỏi devops mới vào js/data/q-devops.js, id nối tiếp id lớn nhất (devops-304): devops-305 (senior, CI test song song bị flaky do chia sẻ trạng thái), devops-306 (senior, image distroless non-root read-only rootfs hỏng ở production, không shell/jcmd/ghi file/HTTPS CA cert), devops-307 (lead, SLO burn-rate theo tier khách hàng VIP/thường, page đúng nhóm bị ảnh hưởng không gây mệt mỏi tổng thể).
- Chỉ sửa js/data/q-devops.js (file sở hữu), không sửa file khác.
- node --check js/data/q-devops.js: OK.
- node scripts/build-light-index.js: OK (sinh lại index-light.js).
- node scripts/check-owned.js tasks/T4182-auto-q-devops.md: check-owned: OK.
- node scripts/validate.js: js/data/q-devops.js KHÔNG có lỗi. Còn báo LỖI ở js/data/lessons-jvm.js (các bài lesson-jvm-052/057/059/060/063/064) — lỗi này do các agent khác đã sửa lessons-jvm.js trong working tree (+4241 dòng, không phải tác nghiệp của task này), tồn tại trước khi bắt đầu T4182. Theo AGENTS.md mục 3 và 4 không được sửa file không sở hữu và không git checkout/restore, nên không thể khắc phục để validate in OK toàn repo. verify-staged.sh HEAD in OK (content-only), chứng minh lỗi lessons-jvm.js không ở HEAD mà là thay đổi không cam kết của agent khác.
- Không commit (luật AGENTS.md mục 4).
Reviewed-by: kilo (T4182R)
