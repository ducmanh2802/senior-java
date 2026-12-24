# T4592 — 2 debug lab (incident) vào labs-incident.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-incident.js`
After: T4544

Đọc AGENTS.md mục 10 (Debug lab) và HẾT các lab trong `js/data/labs-incident.js` để không trùng tình huống. id `lab-incident-NNN` nối tiếp số lớn nhất. Thêm **2 lab** level senior:

(1) **Đĩa đầy vì log không xoay vòng**: log "No space left on device", ứng dụng không ghi được file upload, logback không có RollingPolicy/totalSizeCap; sửa + cảnh báo đĩa. (2) **Đổi package của event làm consumer cũ không deserialize được message Kafka**: log lỗi không tìm thấy type sau deploy; sửa schema tương thích ngược, type mapping, rollback an toàn.

> Vòng 13 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals, graceful shutdown / preStop / readiness-liveness probe (track devops đã có 12 bài, tới lesson-devops-035). Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Artifact phải giống THẬT (đúng định dạng jstack / GC log JDK 17+ / EXPLAIN PostgreSQL / log Spring Boot) và **tự nhất quán**: tên thread, lock id `<0x...>`, timestamp, số liệu khớp nhau và khớp `answer`. `answer` có ### Nguyên nhân gốc / ### Dẫn chứng (trích dòng cụ thể) / ### Cách sửa / ### Phòng ngừa; rubric ≥ 3 ý; hints ≥ 2.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/labs-incident.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 2 lab incident level senior vào js/data/labs-incident.js, id nối tiếp số lớn nhất (079): lab-incident-080 (đĩa đầy vì log không xoay vòng: "No space left on device", logback thiếu RollingPolicy/totalSizeCap; sửa + cảnh báo đĩa) và lab-incident-081 (đổi package event làm consumer Kafka cũ không deserialize được message; sửa schema tương thích ngược, type mapping, rollback an toàn).
- node --check js/data/labs-incident.js: OK. scripts/check-owned.js: OK (js/data/labs-incident.js). validate.js không báo lỗi nào tên labs-incident.js.
- validate.js không đạt "OK — không có lỗi" toàn repo do lỗi trước đó đã có sẵn trong các file KHÔNG do task này sở hữu (quiz-gaps.js lỗi cú pháp/CJK chặn build-light-index; lessons-security.js, projects.js, path.js có lỗi validate). Theo AGENTS.md mục 3 không sửa file ngoài file sở hữu, nên không khắc phục được những lỗi đó.
Reviewed-by: kilo (T4592R)
