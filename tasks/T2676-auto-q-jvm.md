# T2676 — 3 câu hỏi Senior Java (jvm) vào q-concurrency-jvm.js

Status: DONE
Agent: kilo
Owns: `js/data/q-concurrency-jvm.js`
After: T2601

Thêm **3 câu hỏi phỏng vấn mới** (topic: jvm) vào `js/data/q-concurrency-jvm.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-concurrency-jvm.js`); đọc danh sách để **không trùng ý**.

Chủ đề: chọn GC cho service latency thấp (G1 vs ZGC generational JDK 21) có số liệu, container memory: -XX:MaxRAMPercentage và vì sao pod bị OOMKilled dù heap chưa đầy (native memory, thread stack, direct buffer), đọc JFR để tìm allocation hotspot.

> Vòng 2 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác). Đã chọn 3 góc chưa có: safepoint/RevokeBias (jvm-082), JFR ExecutionSample profiling CPU (jvm-083), code cache đầy (jvm-084).

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-concurrency-jvm.js` → OK. `node scripts/validate.js` schema không báo lỗi nào về jvm-082/083/084.

**Chặn validate OK (ngoài phạm vi task này, không sửa theo AGENTS.md luật 3):**
- `node scripts/build-light-index.js` ném SyntaxError tại `lessons-design.js:3583` (file của T2673, đã bị sửa/hỏng trước phiên này, 2027 dòng trong git diff) → không thể sinh lại `js/data/index-light.js`.
- `node scripts/validate.js` báo `index-light.js: đã cũ` (do thêm 3 câu hỏi jvm) plus các lỗi cũ trong `lessons-design.js`, `lessons-jvm.js`, `path.js`. Lỗi về `jvm-082/083/084`: không có.
- Nếu cần: sửa `lessons-design.js:3583` (chuỗi template của lesson-design-014 thiếu dấu phẩy / không đóng đúng), rồi chạy `node scripts/build-light-index.js` và `node scripts/validate.js` lại.

## Notes
- Id đã thêm: jvm-082 (safepoint/RevokeBias, lead), jvm-083 (JFR ExecutionSample profiling CPU, senior), jvm-084 (code cache đầy, senior). Không trùng G1/ZGC, MaxRAMPercentage OOMKilled, JFR allocation hotspot (đã có ở jvm-068/079/057/080/067/075/081).
- Chỉ sửa `js/data/q-concurrency-jvm.js` (chèn 3 mục trước dòng `);` cuối file). Không sửa file khác.
Reviewed-by: kilo (T2676R)
Verify-failed: 2026-11-25 05:36:03

### Integrator (Claude, 31/12/2026)
Đóng, không làm lại: verify fail từ tháng 11, nội dung không vào HEAD và đã mất khỏi worktree. HEAD đã có các câu cùng chủ đề trong q-concurrency-jvm.js: chọn GC cho service latency thấp (ZGC), tuning heap trong container/OOMKilled, JFR + JMC continuous profiling. Viết thêm sẽ trùng.
