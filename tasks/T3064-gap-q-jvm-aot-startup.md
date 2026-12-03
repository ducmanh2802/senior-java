# T3064 — 3 câu hỏi Senior Java (jvm) vào q-concurrency-jvm.js

Status: DONE
Agent: kilo
Owns: `js/data/q-concurrency-jvm.js`
After: T3063

Thêm **3 câu hỏi phỏng vấn mới** (topic: jvm) vào `js/data/q-concurrency-jvm.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-concurrency-jvm.js`); đọc danh sách để **không trùng ý**.

Nguồn gap: docs/CONTENT-GAPS.md — Startup/footprint (Leyden AOT cache, Spring AOT, CDS, native image) có ~6 câu tổng quan; thiếu cơ chế cụ thể và thực hành Spring Boot 3.3+.

Chủ đề (mỗi gạch đầu dòng ≈ 1 câu):
- Spring Boot 3.3+ CDS: training run, -XX:SharedArchiveFile, extract jar; AOT cache của JDK 24/25 (JEP 483, 514, 515 — kiểm tra trên openjdk.org): lưu cái gì, vì sao phải cùng JDK + classpath, số liệu startup trước/sau.
- Spring AOT + GraalVM native image: closed-world assumption, RuntimeHints/@RegisterReflectionForBinding, vì sao @Profile/@ConditionalOnProperty bị 'đóng băng' lúc build, test bằng nativeTest; khi nào KHÔNG đáng làm.
- (lead) Chọn giữa JIT + CDS/AOT cache, CRaC, native image cho 3 loại workload (API chạy lâu, Lambda/serverless, CLI/job ngắn): bảng startup, RSS, peak throughput, chi phí build, độ phức tạp vận hành.

Đã có, KHÔNG viết lại (đọc để chọn góc mới): jvm-008, jvm-017, jvm-064 (so sánh tổng quan), aws-002 (Lambda SnapStart).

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

Đã thêm 3 câu hỏi topic jvm vào js/data/q-concurrency-jvm.js (tiếp id lớn nhất jvm-097):
- jvm-098 (senior): Spring Boot 3.3+ CDS / AOT cache JDK 24/25 (JEP 483, 514, 515) — training run, -XX:SharedArchiveFile, vì sao phải cùng JDK + classpath, số liệu startup trước/sau.
- jvm-099 (senior): Spring AOT + GraalVM native image — closed-world, RuntimeHints/@RegisterReflectionForBinding, @Profile/@ConditionalOnProperty đóng băng lúc build, nativeTest, khi KHÔNG đáng làm.
- jvm-100 (lead): quyết định theo workload — JIT + CDS/AOT cache vs CRaC vs native image cho API chạy lâu, Lambda scale-to-zero, CLI/job ngắn (bảng khởi động, RSS, throughput đỉnh, chi phí build, vận hành).

Mỗi câu: **Tóm tắt:** → cơ chế từng bước + VÌ SAO → code Java → bảng đánh đổi → lỗi hay gặp → ### Ví dụ đời thực (có số liệu) → ### Trả lời mẫu khi phỏng vấn → > Senior tip:; follow 2–3 câu; level 2 senior + 1 lead; refs chỉ link openjdk.org đã kiểm tra.

Xác thực:
- node --check js/data/q-concurrency-jvm.js → OK.
- node scripts/qtool.js check js/data/q-concurrency-jvm.js → OK cho file này (các lỗi còn lại trong qtool check là của file khác, không do tác vụ này).
- node scripts/qtool.js append đã xác thực object-by-object, không làm ảnh hưởng câu hỏi cũ.

Ghi chú chặn (không do tác vụ này, không sửa theo quy sở hữu AGENTS.md quy tắc 3):
- node scripts/build-light-index.js bị crash do q-spring-data.js (file của tác vụ khác) có lỗi cú pháp tại dòng 24150 (trước khi tác vụ này bắt đầu) → không thể sinh lại js/data/index-light.js → validate.js báo index-light.js đã cũ (liên quan trực tiếp đến việc thêm 3 câu này).
- validate.js chạy hết nhưng exit 1 do lỗi trước đó trong các file khác (q-microservices.js cú pháp, labs-gc.js ký tự lạ, bugs.js/lessons-microservices.js related id microservices-*, path.js, projects.js) — không liên quan đến file sở hữu.
Reviewed-by: kilo (T3064R)
