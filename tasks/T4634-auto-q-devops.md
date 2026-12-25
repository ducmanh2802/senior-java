# T4634 — 3 câu hỏi Senior Java (devops) vào q-devops.js

Status: DONE
Agent: kilo
Owns: `js/data/q-devops.js`
After: T4606

Thêm **3 câu hỏi phỏng vấn mới** (topic: devops) vào `js/data/q-devops.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-devops.js`); đọc danh sách để **không trùng ý**.

Chủ đề: giảm thời gian CI từ 25 phút xuống dưới 10 phút cho monorepo Java (cache Maven/Gradle, test song song, chỉ build module đổi), image container nhỏ và an toàn (distroless, non-root, quét CVE), viết alert theo SLO burn-rate không gây mệt mỏi.

> Vòng 13 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals, graceful shutdown / preStop / readiness-liveness probe (track devops đã có 12 bài, tới lesson-devops-035). Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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
Đã thêm 3 câu vào `js/data/q-devops.js` (file bây giờ 312 câu, id nối tiếp 311–313, không trùng):
- `devops-311` (senior): CI monorepo 40 module ngân hàng giảm 25 → <10 phút nhưng giữ audit trail, build tái lập, artifact immutable/digest, build-once promote many, cache dependency/output/configuration đúng khóa, tập ảnh hưởng = module sửa + dependent, shard test theo thời lượng với dữ liệu cô lập, merge queue, kiểm soát bắt buộc song song/fast lane. Góc mới: audit/reproducibility/time-to-merge, không trùng 265/302/239.
- `devops-312` (senior): image <100 MB distroless/jlink nhưng app cần native/JNI, PDF, font tiếng Việt, tzdata/locale, CA, /tmp, read-only. Góc mới: chọn runtime và thêm đúng data/native, jlink vs reflection, smoke test trong image, CVE/SBOM; không trùng 276/241/306/190.
- `devops-313` (lead): SLO/SLI cho async/batch: Kafka lag count vs age/throughput, job success/duration/rows, reconciliation; burn-rate cho tỉ lệ lỗi hoặc thời gian healthy (không áp trực tiếp cho gauge), multi-window, volume/synthetic e2e, tách lỗi kỹ thuật vs nghiệp vụ, replay/idempotency/DLQ. Góc mới: async/batch gauge + reconciliation; không trùng 110/171/176/289/277.

Kiểm tra: `node --check js/data/q-devops.js` OK; `node scripts/qtool.js check js/data/q-devops.js devops-311 devops-312 devops-313` OK; `node scripts/build-light-index.js` đã chạy; `node scripts/check-owned.js tasks/T4634-auto-q-devops.md` → `check-owned: OK`; `bash scripts/verify-staged.sh HEAD` → OK. `node scripts/validate.js` hiện còn lỗi ở `js/data/lessons-collections.js` (033, file khác đang thay đổi) và warning related/search index; không có lỗi nào ở q-devops. Không sửa file khác; q-devops có 312 câu và check-owned OK. Không commit, không branch.
Reviewed-by: kilo (T4634R)
