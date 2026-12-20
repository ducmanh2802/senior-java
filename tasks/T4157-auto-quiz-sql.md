# T4157 — 10 câu trắc nghiệm (sql) vào quiz-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T4145

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-spring.js` (topic `sql`; id `qz-sql-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-sql-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: JOIN và NULL, GROUP BY + HAVING, window function, EXISTS vs IN vs JOIN, index composite và thứ tự cột, đọc EXPLAIN (Seq Scan/Index Scan/Bitmap), NOT IN với NULL, UPSERT ON CONFLICT. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-sql đã có.

> Vòng 12 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

Đã thêm 10 câu `qz-sql-097` … `qz-sql-106` vào `js/data/quiz-spring.js` (topic `sql`), chỉ thêm, không sửa mục cũ.

- 097 (mid): LEFT JOIN + `WHERE` trên bảng phải join → lọc sau JOIN, mất dòng NULL mở rộng (hiệu quả INNER JOIN).
- 098 (senior): `COUNT(*)` vs `COUNT(o.id)` sau LEFT JOIN; khách không có đơn = 1/0.
- 099 (senior, multi): window function không dùng được trực tiếp trong WHERE; phải bọc subquery/CTE.
- 100 (senior): `IN` danh sách chứa `NULL` → các giá trị còn lại UNKNOWN, bị lọc, không lỗi.
- 101 (lead): thứ tự cột composite (equality trước range); `(created_at, status)` vs `(status, created_at)`.
- 102 (senior, multi): `Bitmap Heap Scan`, `Rows Removed by Filter`, bitmap vs Index Scan.
- 103 (senior): `NOT IN` với `NULL` ở cột bên trái → UNKNOWN, dòng bị loại.
- 104 (senior): `ON CONFLICT DO NOTHING ... RETURNING` trả 0 dòng khi xung đột.
- 105 (mid): `GROUP BY` chọn cột không nhóm → lỗi; thêm cột vào GROUP BY đổi ngữ cảnh tổng.
- 106 (lead): frame mặc định `RANGE` vs `ROWS` với peer cùng `day`, tiebreaker.

Multi: 099, 102 (2/10). Level: 2 mid, 6 senior, 2 lead. Chọn góc chưa có trong qz-sql-057..096 (đã đọc danh sách id/nội dung).

Kiểm tra: `node --check js/data/quiz-spring.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.` (exit 0); `node scripts/check-owned.js tasks/T4157-auto-quiz-sql.md` → `check-owned: OK`. Không commit. Lưu ý: giữa chừng validate báo lỗi ở `quiz-osnet.js`/`sd-problems.js` của agent khác đang edit chung worktree; sau khi các file đó ổn, validate OK. `index-light.js` đã được sinh lại.
Reviewed-by: kilo (T4157R)
