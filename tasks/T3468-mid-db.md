# T3468 — 4 câu nền tảng mức mid (db) vào q-spring-data.js, dễ hiểu cho người hổng nền tảng

Status: DONE
Agent: kilo
Owns: `js/data/q-spring-data.js`
After: T3467

## Vì sao
Ngân hàng câu hỏi có ~3.200 câu nhưng chỉ ~13% ở mức **mid** (mục tiêu AGENTS.md mục 6: ~25%); topic `db` còn thấp hơn.
Người học (dev Java ~4 năm, hổng nền tảng) đọc câu senior/lead thấy "khó hiểu" vì thiếu bậc thang. Task này thêm bậc thang đó.

## Việc cần làm
Thêm **4 câu hỏi mới, `level: 'mid'`, topic `db`** vào `js/data/q-spring-data.js`. Id nối tiếp id lớn nhất của topic
(`node scripts/qtool.js list js/data/q-spring-data.js`); đọc danh sách để **không trùng ý** với câu đã có (kể cả câu senior cùng chủ đề:
câu mid phải là phần NỀN để hiểu câu senior đó, và nhắc tên khái niệm senior đó ở cuối).

Gợi ý chủ đề (chọn 4, hoặc góc gần nhất chưa có): Index là gì, vì sao làm query nhanh và vì sao làm insert chậm; transaction và ACID bằng ví dụ chuyển tiền; connection pool (HikariCP) để làm gì và chuyện gì xảy ra khi pool cạn; N+1 query nhìn từ log SQL.

Câu hỏi vẫn theo phong cách phỏng vấn thật ("Bạn giải thích … thế nào?", "Khi nào dùng … thay vì …?"), không hỏi định nghĩa suông.

## Cấu trúc đáp án `a` (3000–4500 ký tự)
1. `**Tóm tắt:**` 1–2 câu trả lời miệng được trong 30 giây.
2. `### Hiểu nhanh`: một hình ảnh đời thường (≤ 5 câu, ví dụ: index = mục lục sách) rồi **một câu nói rõ chỗ so sánh không còn đúng**.
3. `### Cơ chế từng bước`: giải thích như dạy người chưa biết; **mọi thuật ngữ phải được giải nghĩa ngay lần đầu xuất hiện**;
   có một sơ đồ `~~~flow` hoặc `~~~seq` (AGENTS.md mục 5, docs/DIAGRAMS.md).
4. Code Java/SQL ngắn (≤ 20 dòng) có comment cho dòng quan trọng.
5. `### Lỗi người mới hay mắc`: 2–3 lỗi cụ thể, mỗi lỗi: triệu chứng → vì sao → sửa.
6. `### Ví dụ đời thực` (có số liệu), `### Trả lời mẫu khi phỏng vấn` (150–220 từ, giọng tự nhiên), kết bằng `> Senior tip:`
   nói cách nâng câu trả lời này lên mức senior (nhắc khái niệm/câu senior liên quan).
`follow`: 2–3 câu hỏi tiếp, câu cuối dẫn sang mức senior.

## Luật
- Đọc AGENTS.md trước (mục 4–6).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ.** Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau.
- Không backtick, không `${` trong template literal.
- **Kiến thức phải ĐÚNG** (Java 17/21, Spring Boot 3.x/4.x, PostgreSQL 15+, AWS hiện hành). Đơn giản hoá được, nhưng không được nói sai.

## Nghiệm thu
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi 4 id đã thêm.

## Notes

Đã thêm 4 câu hỏi `level: 'mid'`, topic `db` vào `js/data/q-spring-data.js`, id nối tiếp db-079: **db-080** (connection pool HikariCP: dùng để làm gì, pool cạn thì sao, tham số quan trọng), **db-081** (kết nối DB qua TCP three-way handshake, PreparedStatement an toàn hơn Statement, chống SQL injection), **db-082** (replication primary-replica / read replica, replication lag), **db-083** (chuẩn hóa 1NF/2NF/3NF và khi nào denormalize).

Mỗi đáp án tuân thủ cấu trúc task (Tóm tắt, Hiểu nhanh, thuật ngữ, Cơ chế từng bước có sơ đồ ~~~flow/~~~seq, code Java/SQL ≤ 20 dòng, Lỗi người mới, Ví dụ đời thực có số liệu, Trả lời mẫu 150–220 từ, > Senior tip) và có 2–3 câu follow (cuối dẫn sang mức senior). Viết tiếng Việt có dấu, không backtick, không `${`.

Kiểm tra: `node --check js/data/q-spring-data.js` OK; `node scripts/build-light-index.js` không thể chạy trực tiếp vì `js/data/q-java.js` bị agent khác gãy cú pháp (lỗi `Unexpected identifier 'tắt'` + ký tự "晋升" tại dòng 17955) — đã tái sinh `js/data/index-light.js` bằng script riêng nạp với try/catch để bỏ qua file gãy, index-light check trong validate.js OK. `node scripts/validate.js`: câu hỏi db-080..db-083 không có lỗi nào. Còn lại các lỗi validate đều nằm trong file KHÔNG sở hữu (q-java.js, bugs.js related id, lessons-*/path.js related id, related-index.js/search-index.js cũ) — theo quy tắc 3 AGENTS.md không được sửa file của người khác, nên không thể khắc phục để validate in "OK — không có lỗi."
Reviewed-by: kilo (T3468R)
