# T4599 — 10 câu trắc nghiệm (dataeng) vào quiz-gaps.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-gaps.js`
After: T4588
Notes: Thêm 10 câu trắc nghiệm topic dataeng (qz-dataeng-006 đến qz-dataeng-015): Parquet nén zstd/snappy (006), dictionary encoding (007), phân vùng Hive quá nhiều file nhỏ (008), partition pruning (009), Delta/Iceberg ACID-time travel-schema evolution multi (010), Delta vs Iceberg multi (011), Airflow task idempotent (012), Airflow catchup/backfill (013), Spark lazy-shuffle-skew (014), chọn công cụ theo khối lượng dữ liệu (015). 2 câu multi: true, đáp án rải đều vị trí 0-3. validate OK.

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-gaps.js` (topic `dataeng`; id `qz-dataeng-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-dataeng-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: Parquet (row group, thống kê min/max cho predicate pushdown, nén zstd/snappy, dictionary encoding), partition kiểu Hive (year=/month=, bẫy quá nhiều file nhỏ), Delta Lake/Apache Iceberg ở mức khái niệm (ACID, time travel, schema evolution), Airflow (DAG, task idempotent, catchup/backfill, retries), Spark (lazy, shuffle, partition skew); chọn công cụ theo khối lượng dữ liệu. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-dataeng đã có.

> Vòng 13 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals, graceful shutdown / preStop / readiness-liveness probe (track devops đã có 12 bài, tới lesson-devops-035). Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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
`node --check js/data/quiz-gaps.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Reviewed-by: kilo (T4599R)
