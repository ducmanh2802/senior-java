# T3792 — 4 câu hỏi Senior Java (english) vào q-english.js

Status: DONE
Agent: kilo
Owns: `js/data/q-english.js`
After: T3738

Thêm **4 câu hỏi phỏng vấn mới** (topic: english) vào `js/data/q-english.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-english.js`); đọc danh sách để **không trùng ý**.

Chủ đề: phỏng vấn tiếng Anh vòng technical: explain how a HashMap works, describe your current system architecture in 2 minutes, what would you do if a deployment breaks production, tell me about a time you improved performance — có bản trả lời mẫu tiếng Anh tự nhiên, từ vựng và lỗi người Việt hay mắc.

> Vòng 9 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead. Câu hỏi topic english có `lang: 'en'`.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-english.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- Đã thêm 4 câu (id nối tiếp english-322, đếm trước/sau bằng grep: 309 → 313 câu trong file): `english-323` (senior, HashMap trong vòng live coding: vừa gõ vừa kể cơ chế put/bucket/load factor 0.75/resize, chọn initial capacity từ số từ khác nhau dự kiến, ứng dụng đếm từ file log 8 triệu dòng), `english-324` (senior, mô tả kiến trúc hệ thống hai phút khi hệ thống được kế thừa và có phần chưa từng chạm: khung ba lớp phần sở hữu / phần qua contract / một giới hạn thừa nhận kèm cách kiểm chứng, kèm ~~~seq luồng đặt hàng), `english-325` (lead, deployment hỏng production lúc 17h thứ Sáu cao điểm: rollback theo lát 10% → 50% → 100% kèm drain, đóng băng triển khai, pause consumer; khác góc khung quyết định rollback/fix-forward/flag đã có ở english-317), `english-326` (senior, cải thiện hiệu năng và trả lời phản biện nhân quả: load test lặp lại cùng 500 request/giây lấy trung vị sau warm-up, canary song song cùng thời điểm, xác nhận ở traffic cao hơn 620 request/giây; số liệu thống nhất p95 480 → 140 mili giây).
- Bốn ý được giao (HashMap, architecture 2 phút, deployment hỏng, cải thiện hiệu năng) đều đã có nhiều biến thể trong file (ví dụ english-011/243/251/255/267/271/279/287/299/315 cho HashMap; english-002/193/244/252/256/280/288 cho kiến trúc hai phút; english-006/046/076/194/245/253/257/269/281/289/301/317 cho deployment; english-015/246/254/258/270/282/290/302 cho hiệu năng), nên đã chọn các góc chưa có như ghi ở trên thay vì viết lại nội dung cũ; đồng thời tránh toàn bộ chủ đề đã bão hoà được liệt kê trong task.
- Kiểm chứng đã chạy: `node --check js/data/q-english.js` OK; `node scripts/qtool.js append js/data/q-english.js` thêm đúng 4 object (qtool tự kiểm tra các object cũ không đổi); `node scripts/qtool.js check js/data/q-english.js english-323 english-324 english-325 english-326` → OK; `node scripts/build-light-index.js` đã sinh lại index; `node scripts/validate.js` → `OK — không có lỗi.` (các cảnh báo còn lại thuộc file frontend/path/index không thuộc task này). Không commit.
Reviewed-by: kilo (T3792R)
