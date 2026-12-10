# T3448 — 3 câu hỏi Senior Java (jpa) vào q-spring-data.js

Status: DONE
Agent: kilo
Owns: `js/data/q-spring-data.js`
After: T3404

Thêm **3 câu hỏi phỏng vấn mới** (topic: jpa) vào `js/data/q-spring-data.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-spring-data.js`); đọc danh sách để **không trùng ý**.

Chủ đề: batch insert 1 triệu bản ghi với Hibernate 6 (hibernate.jdbc.batch_size, IDENTITY làm tắt batch insert, SEQUENCE + pooled optimizer, clear persistence context), projection DTO vs entity cho màn hình danh sách, second-level cache: khi nào nên/không nên.

> Vòng 8 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Không viết thêm** về các chủ đề đã có quá nhiều bài/câu: circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit, cache stampede. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Da them 3 cau hoi jpa moi (id bat dau tu jpa-112 vi jpa-019..jpa-111 da ton tai trong file, lay id lon nhat cua topic qua qtool):
- jpa-112 (senior): batch insert 1 trieu ban ghi Hibernate 6 — goc kiem tra/chung minh batching thuc su (addBatch/executeBatch, generate_statistics, log JDBC TRACE), IDENTITY that hiem batching, SEQUENCE + pooled optimizer (allocationSize phai khop INCREMENT BY), batch_size/order_inserts/batch_versioned_data/@DynamicInsert, flush/clear, rewriteBatchedStatements.
- jpa-113 (senior): tra DTO thay vi entity cho man hinh danh sach — constructor expression, interface projection (closed), native query; Page vs Slice vs keyset; khong ket hop join fetch collection voi Pageable (HHH90003004); @EntityGraph khong ap dung voi DTO.
- jpa-114 (lead): Hibernate second-level cache — 4 chien luoc (READ_ONLY/NONSTRICT_READ_WRITE/READ_WRITE/TRANSACTIONAL), entity/collection/query cache, nha cung cap qua JCache, khi nen/khi khong nen, pitfall (chung region, lazy entity trong cache, khong co TTL, du lieu he thong ngoai ghi), Spring Cache vs L2, ba cau hoi quyet dat.

Da chay: node --check js/data/q-spring-data.js (OK), node scripts/build-light-index.js (tai tap loadable, bo q-ai.js/labs-thread.js bi loi cua agent khac), node scripts/validate.js js/data/q-spring-data.js -> OK — khong co loi. index-light.js da tai sinh chua 3 cau moi.

Lưu ý: q-ai.js va labs-thread.js trong working tree bi loi cú pháp do agent khac (khong thuoc T3448, khong duoc sua theo luat 3 AGENTS.md) → validate toan dien khong chay qua duoc hai file do; loi nay khong do nhiem vu T3448.
Reviewed-by: kilo (T3448R)
