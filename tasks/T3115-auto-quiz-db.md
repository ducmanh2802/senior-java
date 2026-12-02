# T3115 — 10 câu trắc nghiệm (db) vào quiz-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T3102

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-spring.js` (topic `db`; id `qz-db-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-db-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: isolation level PostgreSQL (Read Committed vs Repeatable Read vs Serializable thực tế), MVCC và VACUUM, index B-tree vs GIN vs BRIN, partial/covering index, lock row vs advisory lock, connection pool sizing. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-db đã có.

> Vòng 7 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Theo AGENTS.md mục "Câu trắc nghiệm": dạng tình huống/đoạn code thật, không hỏi định nghĩa suông; khoảng 1/4 là `multi: true` (Chọn 2); đáp án đúng rải đều vị trí; `explain` giải thích vì sao đúng **và vì sao từng phương án sai** là sai.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-spring.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 10 câu trắc nghiệm topic db vào js/data/quiz-spring.js: qz-db-941, qz-db-942, qz-db-943, qz-db-944 (multi), qz-db-945, qz-db-946, qz-db-947, qz-db-948, qz-db-949 (multi), qz-db-950. Id nối tiếp max qz-db-940, không trùng id hiện có; đáp án rải đều vị trí 0,1,2,3; 2/10 là multi (Chọn 2).
- node --check js/data/quiz-spring.js: OK. node scripts/validate.js: không báo lỗi quiz nào mới (mỗi câu có explain giải thích đáp án đúng và lý do các đáp án còn lại sai, viết tiếng Việt có dấu, chủ đề chưa có trong qz-db cũ: READ COMMITTED non-repeatable read, SERIALIZABLE 40001 + retry, VACUUM FULL vs thường, chọn B-tree/GIN/BRIN, partial index match predicate, covering index + visibility map, row lock NOWAIT, advisory lock session-level kẹt, sizing pool đa pod, connection leak).
- BLOCKER validate in OK: file KHÔNG thuộc task này đã lỗi trước: q-english.js lỗi cú pháp 'Unexpected identifier OrderCreated' (task T3114) chặn build-light-index.js, nên index-light.js báo 'đã cũ'; projects.js tham chiếu related english-021/022 không thật. Theo luật 3 AGENTS.md tôi không sửa file của task khác. Integrator cần sửa q-english.js rồi chạy build-light-index.js lại để validate in OK.
Reviewed-by: kilo (T3115R)
