# T3124 — 3 câu hỏi Senior Java (sql) vào q-sql.js

Status: DONE
Agent: kilo
Owns: `js/data/q-sql.js`
After: T3012

Thêm **3 câu hỏi phỏng vấn mới** (topic: sql) vào `js/data/q-sql.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-sql.js`); đọc danh sách để **không trùng ý**.

Chủ đề: window function cho báo cáo (ROW_NUMBER lấy giao dịch mới nhất mỗi tài khoản, SUM OVER số dư luỹ kế), phân trang keyset vs OFFSET có số liệu trên 50 triệu dòng, partition bảng giao dịch theo tháng trong PostgreSQL: lợi ích, cạm bẫy (unique key, query không có điều kiện partition).

> Vòng 7 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-sql.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 3 câu mới vào cuối `js/data/q-sql.js` (id nối tiếp max cũ là sql-133): **sql-134** (senior, window frame ROWS/RANGE/GROUPS + EXCLUDE, running balance), **sql-135** (senior, keyset "đến trang N" bằng bảng landmark/sparse index + JdbcTemplate), **sql-136** (lead, các nguyên nhân partition pruning thất bại + EXPLAIN + linter). Cả 3 chọn góc CHƯA có ở vòng trước (frame GROUPS/EXCLUDE chưa được giải thích sâu; landmark/random-access cho keyset chưa có; pruning failure modes chưa có).
- `node --check js/data/q-sql.js` → OK. qtool list xác nhận sql-134/135/136 (follow=3, độ dài 6067/5405/4793 ký tự). Không sửa mục cũ, không sửa file khác.
- **Nghiệm thu bị chặn BỞI FILE KHÁC (không thuộc task này):** `node scripts/build-light-index.js` và `node scripts/validate.js` hiện fail do `js/data/sd-problems.js` (task khác, đang ở trạng thái 'M' trong working tree) có **backtick trong template literal** tại dòng ~14928 ("Feature store: Redis Cluster key = `risk:features:{customer_id}`...") → SyntaxError. Lỗi này cũng khiến `index-light.js` không regenerate được (báo "đã cũ"). Theo AGENTS.md mục 2.3, KHÔNG tự sửa file của task khác.
- Việc cần làm để đóng (integrator/agent T3122-auto-sd): sửa escape backtick trong `sd-problems.js`, sau đó chạy `node scripts/build-light-index.js` rồi `node scripts/validate.js` → kỳ vọng "OK — không có lỗi." (phần q-sql.js đã sẵn sàng, không cần đổi thêm).
Reviewed-by: kilo (T3124R)
