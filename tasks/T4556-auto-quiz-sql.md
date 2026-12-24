# T4556 — 10 câu trắc nghiệm (sql) vào quiz-spring.js

Status: DONE
Agent: claude
Owns: `js/data/quiz-spring.js`
After: T4505

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-spring.js` (topic `sql`; id `qz-sql-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-sql-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: JOIN và NULL, GROUP BY + HAVING, window function, EXISTS vs IN vs JOIN, index composite và thứ tự cột, đọc EXPLAIN (Seq Scan/Index Scan/Bitmap), NOT IN với NULL, UPSERT ON CONFLICT. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-sql đã có.

> Vòng 13 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
- (claude, 2026-12-24) Đã thêm 10 câu `qz-sql-123` … `qz-sql-132` vào cuối `js/data/quiz-spring.js` (chèn trước `);` cuối file; số id trong file 673 → 683, không sửa mục cũ). Level: 3 mid, 5 senior, 2 lead. 3 câu multi (Chọn 2): 124 [1,3], 131 [0,2], 132 [2,4]. Đáp án câu đơn: 123→2, 125→1, 126→3, 127→0, 128→2, 129→3, 130→1.
- Góc chọn (đã đọc hết 112 câu qz-sql trong quiz.js, quiz-gaps.js, quiz-spring.js và các câu qz-db cùng chủ đề):
  - 123 EXISTS/IN: tên cột trong subquery IN không có ở bảng con nên bị phân giải sang câu ngoài (subquery tương quan), DELETE xoá gần hết bảng; staging blacklist rỗng nên không lộ.
  - 124 JOIN + NULL: FULL JOIN đối soát, WHERE `<>` loại dòng một phía NULL (planner rút thành inner join); sửa bằng IS DISTINCT FROM. MySQL không có FULL OUTER JOIN.
  - 125 JOIN + GROUP BY: fan-out/chasm trap khi JOIN hai bảng con một-nhiều rồi SUM; SUM(DISTINCT) sai.
  - 126 GROUP BY: COUNT trả bigint nên bigint/bigint chia nguyên ra 0; FILTER, thứ tự phép tính, so sánh MySQL/Oracle.
  - 127 Index composite: ORDER BY trộn DESC/ASC; index (status, priority, created_at) chỉ cho Incremental Sort, cần (status, priority DESC, created_at).
  - 128 Window: WHERE chạy trước ROW_NUMBER ("đơn đầu tiên bị huỷ" khác "đơn huỷ đầu tiên").
  - 129 Window: gaps and islands (day − ROW_NUMBER), lỗi date − bigint nếu thiếu ::int, bẫy trùng ngày và múi giờ.
  - 130 UPSERT: mỗi INSERT … ON CONFLICT (cả DO UPDATE/DO NOTHING) đều gọi nextval của serial, cạn integer sau ~60 ngày; CYCLE gây duplicate key.
  - 131 EXPLAIN: Workers Planned 4 / Launched 0 do pool worker cạn hoặc PgJDBC fetchSize (Execute có fetch count khác 0).
  - 132 EXPLAIN Bitmap: BitmapOr cho OR hai cột, bitmap mất thứ tự nên LIMIT không dừng sớm; index composite giữ nguyên OR vẫn không giúp, phải tách UNION.
- Bỏ qua NOT IN với NULL: đã có ít nhất 9 câu (001, 060, 074, 082, 086, 093, 103, 112, 113), không còn góc mới đáng viết. Không đụng danh sách bão hoà (keyset/OFFSET, idempotency key, cache stampede…).
- Kiểm chứng: chạy thật mọi kết quả truy vấn, thông báo lỗi và hình dạng plan (Incremental Sort, BitmapOr rows=0, top-N heapsort, lỗi nextval/duplicate key, date − bigint) trên PGlite 0.6.4 (PostgreSQL 19 bản WASM, cài trong thư mục tạm, không thêm vào repo). Câu 131 (parallel query) không chạy được trên PGlite, viết theo tài liệu PostgreSQL mục "When Can Parallel Query Be Used?". Plan trong đề viết theo định dạng PG 15 (rows số nguyên, không có dòng Index Searches của PG 18+).
- Kiểm tra: `node --check js/data/quiz-spring.js` OK; `node scripts/build-light-index.js` (ghi lại js/data/index-light.js); `node scripts/validate.js` → OK — không có lỗi (cảnh báo related-index/search-index cũ đến từ QUESTIONS/LESSONS của agent khác; search index không đọc QUIZ); `node scripts/check-owned.js tasks/T4556-auto-quiz-sql.md` → check-owned: OK.
- Không sửa dòng Status/Agent theo chỉ dẫn của workflow (integrator đặt DONE khi commit). Bản sao lưu file: scratchpad `claude-tasks/T4556-quiz-spring.js`.
- Review (claude): đã sửa trực tiếp trong `js/data/quiz-spring.js`, diff vẫn chỉ thêm dòng (534+/0−), không đụng mục cũ. (1) Lộ đáp án theo độ dài (docs/AUDIT.md mục 4): cả 10 câu đều có đáp án đúng là phương án dài nhất (có câu gấp 7,4 lần trung bình các phương án khác). Đã viết lại options để đáp án đúng không còn dài nhất (tỷ lệ 0,04–1,08), distractor nêu lý do sai cụ thể, explain cập nhật để bác từng lý do; câu 126 để đáp án dạng số `0`. (2) 127: thêm "mà vẫn giữ đúng thứ tự nghiệp vụ" vào câu hỏi, vì phương án đổi sang `created_at DESC` về kỹ thuật cũng đọc 50 entry, không sort. Sửa lời bác phương án `(status, created_at, priority DESC)`: index cũ còn nên plan không đổi (150.001 dòng); chỉ khi dùng riêng index mới thì mới phải đọc 900.000 dòng rồi sort. Thêm lý do BitmapAnd không áp dụng được (WHERE không lọc priority/created_at). Ghi "(trích các dòng chính)" vì EXPLAIN ANALYZE thật còn in thêm dòng Full-sort/Pre-sorted Groups. (3) 132: câu "mỗi nhánh UNION là Index Scan Backward, buffer xuống vài chục" không chắc đúng. Chạy PGlite với đúng dữ liệu đề (1 triệu dòng, 7.353 trang): nhánh buyer (250 dòng) planner chọn Bitmap Heap Scan rồi sort, tổng 260 buffer; đã viết lại cho đúng. Bổ sung: 40.250 là số đo thật, không phải ước lượng; tăng work_mem không bớt trang nào. (4) 131: ghi "(trích, đã lược phần cost)" vì auto_explain không tắt được cost. Bỏ ý 2,1 s → 11,8 s chỉ do mất worker (5,6 lần, vượt mức 5 process; lúc 9 giờ máy còn tải BI). Hai báo cáo × 4 worker là hết 8 suất max_parallel_workers. (5) 129: senior tip LAG/SUM thêm `PARTITION BY user_id`. Đã kiểm chứng lại trên PGlite 0.6.4 (PG 19): kết quả 123–126, 128–130, plan 124/127 (thu nhỏ 1/10)/132, lỗi `window functions are not allowed in WHERE`, `column "rn" does not exist`, `date - bigint`, `nextval: reached maximum value`, CYCLE gây duplicate pkey cho device mới (device cũ vẫn upsert được), `ALTER SEQUENCE ... AS bigint` nâng max_value, identity cũng đốt sequence, index composite + OR vẫn BitmapOr + Sort. Không trùng câu qz-sql/qz-db có sẵn (qz-sql-099 chỉ nói window chạy sau WHERE ở mức định nghĩa). Ngoài phạm vi, chưa sửa vì là mục cũ: `qz-api-092` trong cùng file sai 3 chỗ: explain nói index (ASC, ASC) buộc full sort cho ORDER BY DESC, DESC (sai, B-tree quét ngược được); explain coi phương án index `(created_at DESC, id DESC)` là đúng trong khi answer là [0,2]; điều kiện keyset `created_at < ? AND id < ?` sai (cần `(created_at, id) < (?, ?)`). Kiểm tra: `node --check` OK; `build-light-index` OK; `check-owned` OK; `validate` chỉ còn lỗi `sd-problems.js` (ký tự Hán, file của agent khác).

Reviewed-by: claude (adversarial review)
