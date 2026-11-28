# T2933 — 3 câu hỏi Senior Java (jvm) vào q-concurrency-jvm.js

Status: DONE
Agent: kilo
Owns: `js/data/q-concurrency-jvm.js`
After: T2867

Thêm **3 câu hỏi phỏng vấn mới** (topic: jvm) vào `js/data/q-concurrency-jvm.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-concurrency-jvm.js`); đọc danh sách để **không trùng ý**.

Chủ đề: chọn GC cho service latency thấp (G1 vs ZGC generational JDK 21) có số liệu, container memory: -XX:MaxRAMPercentage và vì sao pod bị OOMKilled dù heap chưa đầy (native memory, thread stack, direct buffer), đọc JFR để tìm allocation hotspot.

> Vòng 5 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
`node --check js/data/q-concurrency-jvm.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 3 câu topic jvm vào js/data/q-concurrency-jvm.js, id nối tiếp sau jvm-091 (largest id của topic): jvm-092 (senior), jvm-093 (senior), jvm-094 (lead). Không sửa mục cũ, không chạm file khác (chỉ file sở hữu).
- Góc viết đã chọn để tránh trùng lặp nội dung đã có trong file (vòng trước đã viết): jvm-023/051/068/073/079/085/086/089 (GC G1 vs ZGC heap lớn), jvm-080/087/090 (MaxRAMPercentage/OOMKilled), jvm-075/081/088 (JFR allocation hotspot):
  * jvm-092: G1 vs ZGC generational (JDK 21) cho service heap nhỏ 1,5 GB, allocation 30 MB/s, p99 < 50 ms — tại sao không nhất quyết chọn ZGC (chi phí colored pointer + load barrier, không đáng trên heap nhỏ).
  * jvm-093: Pod limit 4 GB, -Xmx2 GB, heap sau GC 1,2 GB nhưng RSS 3,8 GB → OOMKilled; nguyên nhân native memory (thread stack -Xss 1 MB × 800 thread, direct buffer, metaspace), điều tra bằng NMT (jcmd VM.native_memory baseline/detail.diff, jstack), sửa bằng -Xss512k, -XX:MaxDirectMemorySize, -XX:MaxMetaspaceSize, -XX:MaxRAMPercentage để để lại chỗ native.
  * jvm-094: p99 nhảy 20 ms → 8 giây, GC log có "Evacuation failed" + Full GC serial lặp lại do humongous object trong G1; quy trình điều tra (GC log, jstat -gcutil, JFR jdk.GCHeapSummary, heap dump + MAT), flags khắc phục (-XX:G1HeapRegionSize=16m,streaming/chunk thay vì load toàn bộ file), khi nào chấp nhận rủi ro đổi ZGC kèm rollback plan.
- Mỗi câu tuân thủ AGENTS.md mục 4–6: **Tóm tắt:** → thuật ngữ giải thích khi lần đầu xuất hiện → cơ chế từng bước + VÌ SAO → bảng trade-off → flags Java ~~~java (≤ 30 dòng, có comment) → lỗi hay gặp → ### Ví dụ đời thực có số liệu → ### Trả lời mẫu khi phỏng vấn (~150–220 từ) → > Senior tip: → follow 2–3 câu. Tiếng Việt có dấu đầy đủ, không backtick, không ${ trong nội dung, mã dùng {{code}}.
- node --check js/data/q-concurrency-jvm.js: OK.
- node scripts/qtool.js check js/data/q-concurrency-jvm.js: OK cho file này (không có lỗi/cảnh báo của file task; 1 lỗi nằm ở file khác, bỏ qua).
- node scripts/build-light-index.js: THẤT BẠC — js/data/q-frontend.js (sửa của agent khác, không liên quan task này) lỗi cú pháp dòng 3364: backtick lồng trong template literal (`user.profile`) khiến vm.runInContext ném SyntaxError, script dừng ở loadSources. Không thể sinh lại index-light.js.
- node scripts/validate.js (chạy đầy đủ): vẫn báo 2 lỗi đã tồn tại trước khi task này bắt đầu — q-frontend.js "lỗi cú pháp/chạy" và index-light.js "đã cũ" (không rebuild được vì lý do trên). Cả hai nằm ngoài quyền sở hữu của task (AGENTS.md mục 3), tôi không sửa file của người khác.
- Cần integrator: sửa js/data/q-frontend.js (escape backtick ở dòng 3364), rồi chạy node scripts/build-light-index.js và node scripts/validate.js cho đến khi in "OK — không có lỗi."
Reviewed-by: kilo (T2933R)
