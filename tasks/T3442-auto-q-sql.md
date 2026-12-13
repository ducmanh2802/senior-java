# T3442 — 3 câu hỏi Senior Java (sql) vào q-sql.js

Status: DONE
Agent: kilo
Owns: `js/data/q-sql.js`
After: T3405

Thêm **3 câu hỏi phỏng vấn mới** (topic: sql) vào `js/data/q-sql.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-sql.js`); đọc danh sách để **không trùng ý**.

Chủ đề: window function cho báo cáo (ROW_NUMBER lấy giao dịch mới nhất mỗi tài khoản, SUM OVER số dư luỹ kế), phân trang keyset vs OFFSET có số liệu trên 50 triệu dòng, partition bảng giao dịch theo tháng trong PostgreSQL: lợi ích, cạm bẫy (unique key, query không có điều kiện partition).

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
`node --check js/data/q-sql.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- Đã thêm 3 câu vào `js/data/q-sql.js` (id nối tiếp sau sql-140): **sql-141** (senior) sao kê theo kỳ với số dư đầu kỳ từ snapshot + ROW_NUMBER/SUM OVER, phân biệt VOIDED/REVERSAL và backdate phá snapshot; **sql-142** (senior) cơ chế trùng/thiếu trang khi ghi đồng thời với OFFSET vs keyset, chi phí COUNT(*) và cache tổng số trang; **sql-143** (lead) partition RANGE theo value_date bất biến thay cho created_at, grace period trước DETACH, giao dịch POS đến trễ vào staging rồi gộp bằng ATTACH, unique toàn cục bằng registry HASH(account_id).
- Các ý cơ bản (ROW_NUMBER latest + SUM OVER, keyset vs OFFSET, lợi ích/cạm bẫy partition) đã có nhiều từ sql-119/sql-120/sql-121 tới sql-136 nên chọn các góc sâu/chưa có ở trên thay vì viết lại.
- Kiểm tra: `node --check js/data/q-sql.js` OK; `node scripts/build-light-index.js` đã chạy; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3442-auto-q-sql.md` → `check-owned: OK`. Không commit.
