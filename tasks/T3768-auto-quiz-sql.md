# T3768 — 10 câu trắc nghiệm (sql) vào quiz-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T3757

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-spring.js` (topic `sql`; id `qz-sql-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-sql-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: JOIN và NULL, GROUP BY + HAVING, window function, EXISTS vs IN vs JOIN, index composite và thứ tự cột, đọc EXPLAIN (Seq Scan/Index Scan/Bitmap), NOT IN với NULL, UPSERT ON CONFLICT. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-sql đã có.

> Vòng 9 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
Đã thêm 10 câu trắc nghiệm sql: qz-sql-077 đến qz-sql-086.
- qz-sql-077: LEFT JOIN + WHERE trên bảng phải biến thành INNER JOIN (senior)
- qz-sql-078: Composite index cho GROUP BY date() với expression index (lead, multi)
- qz-sql-079: Window function running total sliding window với ROWS BETWEEN (senior)
- qz-sql-080: Atomic UPDATE có điều kiện vs Optimistic locking vs FOR UPDATE cho hot row (lead, multi)
- qz-sql-081: EXPLAIN Hash Join vs Nested Loop khi không có index (senior)
- qz-sql-082: NOT IN vs NOT EXISTS vs LEFT JOIN ... IS NULL với NULL (lead, multi)
- qz-sql-083: UPSERT ON CONFLICT với EXCLUDED vs now() cho updated_at (senior)
- qz-sql-084: EXPLAIN ANALYZE Buffers: shared hit/read, chỉ có với ANALYZE (lead, multi)
- qz-sql-085: Index Scan Backward trên composite index (status, created_at) với ORDER BY DESC (senior)
- qz-sql-086: DELETE an toàn cho user chưa có order: NOT EXISTS và LEFT JOIN IS NULL (lead, multi)
Tất cả câu hỏi đều có explain chi tiết, tiếng Việt có dấu, đúng kỹ thuật PostgreSQL 15+.Reviewed-by: kilo (T3768R)
