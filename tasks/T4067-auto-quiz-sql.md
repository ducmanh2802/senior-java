# T4067 — 10 câu trắc nghiệm (sql) vào quiz-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T4058

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-spring.js` (topic `sql`; id `qz-sql-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-sql-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: JOIN và NULL, GROUP BY + HAVING, window function, EXISTS vs IN vs JOIN, index composite và thứ tự cột, đọc EXPLAIN (Seq Scan/Index Scan/Bitmap), NOT IN với NULL, UPSERT ON CONFLICT. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-sql đã có.

> Vòng 11 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Theo AGENTS.md mục "Câu trắc nghiệm": dạng tình huống/đoạn code thật, không hỏi định nghĩa suông; khoảng 1/4 là `multi: true` (Chọn 2); đáp án đúng rải đều vị trí; `explain` giải thích vì sao đúng **và vì sao từng phương án sai** là sai.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-spring.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Thêm 10 câu trắc nghiệm topic `sql` vào `js/data/quiz-spring.js` (tôi sở hữu, file duy nhất bị sửa): qz-sql-087, 088, 089, 090, 091, 092, 093, 094, 095, 096 (nối tiếp qz-sql-086, tăng dần, không chạm câu của agent khác).
Chủ đề đã chọn góc chưa có so với 057–086: 087 JOIN trên cột nullable làm mất dòng (NULL=NULL là UNKNOWN), 088 GROUP BY gom các NULL thành 1 nhóm, 089 window LAG cần CTE sau GROUP BY, 090 IN có NULL → chỉ giữ dòng khớp TRUE (khác NOT IN rỗng), 091 index composite tiền tố trái (multi), 092 EXPLAIN ANALYZE estimated≠actual → stale stats/ANALYZE, 093 NOT IN tập con rỗng xóa hết vs tập có NULL xóa không, 094 ON CONFLICT target bắt buộc cho DO UPDATE, DO NOTHING không cần target (multi), 095 HAVING với SUM+MAX, 096 external merge sort do work_mem nhỏ.
2 câu multi: true (091, 094), đáp án rải đều vị trí 0/1/2/3, level 3 mid / 5 senior / 2 lead, explain nêu lý do đúng và lý do từng sai, tiếng Việt có dấu, không backtick/${} trong nội dung.
node --check, build-light-index, validate (không lỗi từ quiz-spring.js), check-owned OK. (2 LỖI toàn cục validate do file rác ?? labs-thread-test.js, quiz-spring_fixed.js của session khác, không liên quan file sở hữu.)
Reviewed-by: kilo (T4067R)
