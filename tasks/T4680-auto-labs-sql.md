# T4680 — 2 debug lab (sql) vào labs-sql-2.js

Status: DONE
Agent: claude
Owns: `js/data/labs-sql-2.js`
After: T4590

Đọc AGENTS.md mục 10 (Debug lab) và HẾT các lab trong `js/data/labs-sql-2.js` để không trùng tình huống. id `lab-sql-NNN` nối tiếp số lớn nhất. Thêm **2 lab** level senior:

(1) **Index không được dùng do ép kiểu ngầm**: cột phone varchar so với tham số numeric, EXPLAIN PostgreSQL Seq Scan + Filter ((phone)::numeric = ...); sửa đúng kiểu tham số. (2) **Deadlock giữa 2 transaction cập nhật số dư theo thứ tự khác nhau**: log PostgreSQL "deadlock detected" có Process/transaction id; sửa: khoá theo thứ tự id cố định.

> Vòng 14 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals, graceful shutdown / preStop / readiness-liveness probe (track devops đã có 12 bài, tới lesson-devops-035). Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Artifact phải giống THẬT (đúng định dạng jstack / GC log JDK 17+ / EXPLAIN PostgreSQL / log Spring Boot) và **tự nhất quán**: tên thread, lock id `<0x...>`, timestamp, số liệu khớp nhau và khớp `answer`. `answer` có ### Nguyên nhân gốc / ### Dẫn chứng (trích dòng cụ thể) / ### Cách sửa / ### Phòng ngừa; rubric ≥ 3 ý; hints ≥ 2.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/labs-sql-2.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm lab-sql-137 (implicit cast varchar vs numeric) và lab-sql-138 (deadlock cập nhật số dư theo thứ tự khác nhau). node --check OK.
Verify-failed (đã xử lý 31/12/2026, Claude làm lại): 2026-12-26 09:21:41

### Claude (31/12/2026)
## Notes
Đã thêm 2 lab (level senior) vào `js/data/labs-sql-2.js`, đúng file theo labSplit (từ id 43 trở đi nằm ở labs-sql-2.js):
- **lab-sql-137**: Tìm vận đơn theo đầu mã từ 0,08 ms lên 11 giây sau khi chuyển cụm PostgreSQL 12 sang 16: database mới dùng collation en_US.UTF-8, B-tree không còn phục vụ LIKE tiền tố. Artifact: runbook cutover, log ứng dụng + Grafana (HikariCP total=10 active=10 waiting=64), pg_stat_statements, EXPLAIN (ANALYZE, BUFFERS) của cụm cũ (Index Cond >= / <) và cụm mới (Parallel Seq Scan, Filter ~~), pg_database/pg_attribute/pg_indexes. Cách sửa: CREATE INDEX CONCURRENTLY ... varchar_pattern_ops (Index Cond ~>=~ / ~<~); lâu dài đổi collation cột sang "C"; checklist migration so sánh locale và plan.
- **lab-sql-138**: Bật SERIALIZABLE để chống đặt trùng lịch khám: 31% request lỗi 40001 lúc 07:00 vì Seq Scan giữ SIReadLock cả bảng và code không retry. Artifact: BookingService.java + ApiExceptionHandler, DDL, log PostgreSQL (ERROR/DETAIL "Reason code: Canceled on identification as a pivot, during commit attempt / during write"/HINT/STATEMENT, log_line_prefix '%m [%p] %u@%d '), pg_locks lọc SIReadLock (relation trên appointment, page/tuple trên doctor), pg_settings max_pred_locks_*, EXPLAIN câu đếm, log ứng dụng + metric theo phút. Cách sửa: index (doctor_id, slot_start) CONCURRENTLY + retry cả transaction theo SQLSTATE 40001/40P01 ở ngoài @Transactional; hoặc UPDATE có điều kiện trên bảng doctor_slot.

**Chủ đề gợi ý đã có sẵn nên chọn góc khác:** ép kiểu ngầm varchar/numeric làm hỏng index đã có ít nhất 12 lab (006, 016, 018, 036, 042, 058, 070, 088, 102, 112, 118, 128); deadlock do cập nhật số dư theo thứ tự khác nhau đã có ít nhất 8 lab (007, 027, 037, 059, 071, 101, 113, 129, cùng các biến thể 077, 089, 103, 111, 119). Vì vậy:
- (1) thay bằng bẫy **collation/locale** (LIKE tiền tố cần collation C hoặc *_pattern_ops). Chưa lab nào có text_pattern_ops/varchar_pattern_ops; lab-sql-001 chỉ nói về date_trunc trên timestamptz không IMMUTABLE.
- (2) thay bằng vấn đề khoá khác hẳn deadlock: **predicate lock của SSI (SIReadLock mức relation do Seq Scan)** gây serialization failure 40001 hàng loạt. Chưa lab nào có SIReadLock.

Không đụng các chủ đề đã bão hoà (không circuit breaker, idempotency key cơ bản, keyset/OFFSET...).

**Bàn giao (31/12/2026):** người dùng dừng Claude để tiết kiệm token. Bản writer nằm trong worktree, CHƯA review phản biện. Autopilot cần chạy review (T4680R) rồi verify + commit.
Reviewed-by: opencode (T4680R)
