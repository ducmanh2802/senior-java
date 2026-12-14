# T3730 — 3 câu hỏi Senior Java (jvm) vào q-concurrency-jvm.js

Status: DONE
Agent: kilo
Owns: `js/data/q-concurrency-jvm.js`
After: T3711

Thêm **3 câu hỏi phỏng vấn mới** (topic: jvm) vào `js/data/q-concurrency-jvm.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-concurrency-jvm.js`); đọc danh sách để **không trùng ý**.

Chủ đề: chọn GC cho service latency thấp (G1 vs ZGC generational JDK 21) có số liệu, container memory: -XX:MaxRAMPercentage và vì sao pod bị OOMKilled dù heap chưa đầy (native memory, thread stack, direct buffer), đọc JFR để tìm allocation hotspot.

> Vòng 9 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
`node --check js/data/q-concurrency-jvm.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm/sửa hoàn chỉnh 3 câu vào `js/data/q-concurrency-jvm.js`: `jvm-112` (senior, G1 vs ZGC generational trên pod 2 vCPU heap 2 GB — góc đo CPU throttling, allocation stall và quy trình A/B cùng kịch bản tải thay vì chỉ nhìn pause GC), `jvm-113` (lead, OOMKill exit 137 dù heap 800 MB — góc bảng ngân sách RSS: heap committed + stack đã chạm + metaspace + code cache/GC + direct buffer, tính MaxRAMPercentage từ phần còn lại sau khi trừ ngân sách ngoài heap và dự phòng), `jvm-114` (senior, JFR tìm allocation hotspot trong vòng lặp tính phí — góc quy trình ghi profile 60 giây, xếp hạng theo tổng byte kèm stack trace, phân biệt với heap dump, sửa boxing Long/nối chuỗi log và đo lại cùng tải).
- File khi tiếp nhận đã có bản nháp dở dang của lần chạy trước cho đúng 3 id trên (chưa có dấu tiếng Việt, thiếu dấu đóng template literal và dấu phẩy sau đáp án gây SyntaxError ở `jvm-113`). Đã giữ khung ý tốt, sửa lỗi cú pháp và viết lại toàn bộ 3 đáp án bằng tiếng Việt có dấu đầy đủ, không thêm id trùng.
- Các chủ đề bão hoà trong danh sách cấm không được làm góc chính: virtual thread chỉ được nhắc như một lựa chọn giảm stack trong bảng của `jvm-113`, không phải nội dung chính của câu.
- Nghiệm thu đã chạy: `node --check js/data/q-concurrency-jvm.js` OK; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` (chỉ còn cảnh báo cũ không thuộc file sở hữu: frontend-047..049 ngắn, bài học ngoài PATH, related-index/search-index cũ); `node scripts/check-owned.js tasks/T3730-auto-q-jvm.md` → `check-owned: OK`. Không commit.
Reviewed-by: kilo (T3730R)
