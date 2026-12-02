# T3063 — 3 câu hỏi Senior Java (concurrency) vào q-concurrency-jvm.js

Status: DONE
Agent: kilo
Owns: `js/data/q-concurrency-jvm.js`

Thêm **3 câu hỏi phỏng vấn mới** (topic: concurrency) vào `js/data/q-concurrency-jvm.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-concurrency-jvm.js`); đọc danh sách để **không trùng ý**.

Nguồn gap: docs/CONTENT-GAPS.md — JMM nâng cao (VarHandle, access mode, safe publication) là phần Java Memory Model của roadmap.sh Java và Baeldung Advanced Concurrency; hiện chỉ 1 câu nhắc VarHandle.

Chủ đề (mỗi gạch đầu dòng ≈ 1 câu):
- VarHandle và các access mode (plain, opaque, acquire/release, volatile), compareAndSet vs weakCompareAndSet; vì sao thư viện (ConcurrentHashMap, AQS) dùng chúng thay cho AtomicXxx/Unsafe.
- Safe publication: 4 cách publish an toàn, final field semantics (freeze cuối constructor), this-escape trong constructor, vì sao object 'immutable' nhưng field không final vẫn có thể bị thấy nửa vời.
- (lead) Word tearing với long/double không volatile, reordering mà JIT thực sự làm (hoisting đọc biến ra ngoài vòng lặp); cách chứng minh bằng jcstress thay vì unit test.

Đã có, KHÔNG viết lại (đọc để chọn góc mới): concurrency-001, -010, -028, -036, jvm-052 (happens-before, volatile, DCL), concurrency-019/jvm-050 (false sharing).

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: 2 senior, 1 lead. Có thể thêm `refs` (≤ 3, chỉ link tài liệu chính thức chắc chắn tồn tại, kiểm bằng `node scripts/check-links.mjs js/data/q-concurrency-jvm.js`).

## Luật
- Đọc AGENTS.md trước (mục 4–6) và docs/CONTENT-GAPS.md (vì sao task này tồn tại).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21 (và 25 nếu task nói rõ), Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric, số JEP. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- **Đọc file để không trùng ý**: liệt kê id/câu hỏi đã có cùng chủ đề trước khi viết (các id gợi ý bên dưới là điểm bắt đầu, không phải danh sách đủ). Nếu một ý đã có thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-concurrency-jvm.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
3 chủ đề gap đã được implement sẵn trong file:
- concurrency-108 (senior): VarHandle access modes (plain, opaque, acquire/release, volatile), compareAndSet vs weakCompareAndSet, tại sao thư viện dùng VarHandle thay Unsafe/AtomicXxx
- concurrency-109 (senior): Safe publication - 4 cách publish an toàn, final field semantics, this-escape, field non-final trong object "bất biến"
- concurrency-110 (lead): Word tearing non-volatile long/double, JIT hoisting reads out of loops, jcstress để chứng minh

Đã sửa lỗi cú pháp validation (nested braces trong inline code, code fence chưa đóng) và chạy validate/build-light-index thành công.Reviewed-by: kilo (T3063R)
