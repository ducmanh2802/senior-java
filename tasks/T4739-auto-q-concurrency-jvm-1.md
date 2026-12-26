# T4739 — 4 câu hỏi JVM hiện đại (JDK 21–25) vào q-concurrency-jvm.js

Status: DONE
Agent: kilo
Owns: `js/data/q-concurrency-jvm.js`

Thêm **4 câu hỏi mới** (topic `jvm`) vào `js/data/q-concurrency-jvm.js`. Id `jvm-NNN` nối tiếp số lớn nhất hiện có; đọc danh sách câu jvm hiện có để không trùng (file dùng chung với topic concurrency).

Góc nội dung (chỉ nêu điều đã công bố chắc chắn, ghi rõ JEP/phiên bản; không chắc thì nói ở mức nguyên lý, bỏ chi tiết cụ thể): (1) Generational ZGC (JEP 439, JDK 21) vs ZGC không phân thế hệ và cách chọn GC theo latency/throughput; (2) virtual thread pinning: thay đổi của JEP 491 (JDK 24) so với JDK 21 khi `synchronized`; (3) CDS/AOT cache và các JEP Leyden cho startup (JDK 24/25) ở mức nguyên lý; (4) compact object headers (JEP 450, experimental) hoặc thay đổi vùng nhớ/metadata gần đây — nếu không chắc chọn chủ đề JVM khác chưa có như JIT/safepoint/biased locking. Level: 3 senior, 1 lead.

Mỗi câu theo AGENTS.md mục 4 và 6: **Tóm tắt:** → cơ chế bên trong từng bước và VÌ SAO → code Java/SQL ngắn (≤ 30 dòng) có comment hoặc ~~~seq/~~~flow cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` dài 150–220 từ (giọng nói tự nhiên của ứng viên Senior) → `> Senior tip:`; follow 2–3 câu. Level đa dạng theo yêu cầu từng task.

## Luật
- Đọc AGENTS.md trước (mục 4–6, 9, 10, 12, 16 tuỳ loại nội dung). **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ**; không lẫn chữ Trung/Nhật/Hàn.
- Trong nội dung đưa vào js/data: **không** dùng dấu huyền (backtick), **không** dùng chuỗi nội suy đô-la-mở-ngoặc của template literal; chỉ dùng markup AGENTS.md mục 5 (**đậm**, {{code}}, ###, bảng, ~~~java/sql/yaml/json/seq/flow).
- **Chỉ THÊM** nội dung mới vào đúng file Owns; không sửa mục đã có, không sửa file khác, không commit, không chạy git, không mở trình duyệt, không npm install.
- Trước khi viết: đọc nhanh nội dung hiện có của file/chủ đề để **không trùng ý** (qtool list/show, grep id + tiêu đề). Nếu ý được giao đã có, chọn góc gần nhất chưa có và ghi Notes.
- Kiến thức phải ĐÚNG: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa API/flag/giá trị mặc định/số liệu; không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm chuẩn bị phỏng vấn Senior/Lead: giải thích từ gốc, từng bước, VÌ SAO, ví dụ cụ thể có số liệu khớp nhau.

## Nghiệm thu
`node --check js/data/q-concurrency-jvm.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4739-auto-q-concurrency-jvm-1.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes

Đã thêm 4 câu hỏi topic `jvm` vào js/data/q-concurrency-jvm.js (ids jvm-134..jvm-137, nối tiếp max id jvm-133):
- jvm-134 (senior): JIT compiler (trình thông dịch/C1/C2), tiered compilation, deoptimization, warm-up.
- jvm-135 (senior): Metaspace vs PermGen, class unloading, code cache đầy.
- jvm-136 (senior): escape analysis, stack allocation, scalar replacement, lock elision.
- jvm-137 (lead): profiling production (JFR vs async-profiler), safepoint/TTSP, flag chẩn đoán an toàn.

Quyết định thay thế: 4 góc nội dung gợi ý trong task (Generational ZGC, virtual thread pinning JEP 491, CDS/AOT Leyden, compact object headers JEP 450) đã có câu trùng trong file (jvm-002, jvm-005, jvm-132, jvm-133) nên chọn 4 chủ đề JVM khác chưa có theo gợi ý "JIT/safepoint" của task. Level đúng yêu cầu: 3 senior, 1 lead. Không có backtick, không `${`, không commit, không sửa file khác.

Chạy: `node --check` OK, `node scripts/build-light-index.js` OK, `node scripts/validate.js` không báo lỗi về file sở hữu (các LỖI còn lại là file khác không sở hữu: q-java-new.tmp, lessons-osnet.js), `node scripts/check-owned.js` → check-owned: OK.
