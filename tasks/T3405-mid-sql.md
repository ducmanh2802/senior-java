# T3405 — 4 câu nền tảng mức mid (sql) vào q-sql.js, dễ hiểu cho người hổng nền tảng

Status: DONE
Agent: kilo
Owns: `js/data/q-sql.js`

## Vì sao
Ngân hàng câu hỏi có ~3.200 câu nhưng chỉ ~13% ở mức **mid** (mục tiêu AGENTS.md mục 6: ~25%); topic `sql` còn thấp hơn.
Người học (dev Java ~4 năm, hổng nền tảng) đọc câu senior/lead thấy "khó hiểu" vì thiếu bậc thang. Task này thêm bậc thang đó.

## Việc cần làm
Thêm **4 câu hỏi mới, `level: 'mid'`, topic `sql`** vào `js/data/q-sql.js`. Id nối tiếp id lớn nhất của topic
(`node scripts/qtool.js list js/data/q-sql.js`); đọc danh sách để **không trùng ý** với câu đã có (kể cả câu senior cùng chủ đề:
câu mid phải là phần NỀN để hiểu câu senior đó, và nhắc tên khái niệm senior đó ở cuối).

Gợi ý chủ đề (chọn 4, hoặc góc gần nhất chưa có): index B-tree hoạt động thế nào (mục lục sách) và vì sao WHERE trên hàm/LIKE '%x' không dùng được index; INNER/LEFT JOIN bằng ví dụ 2 bảng nhỏ có dữ liệu cụ thể; transaction và ACID bằng ví dụ chuyển tiền; đọc EXPLAIN ANALYZE cơ bản: Seq Scan, Index Scan, rows, cost, actual time.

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
`node --check js/data/q-sql.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi 4 id đã thêm.

## Notes
Reviewed-by: kilo (T3405R)

- 2026-12-10 integrator: bản trước GHI ĐÈ cả q-sql.js (mất 11k dòng câu hỏi cũ) nên đã đưa về HEAD. Chỉ THÊM câu mới vào cuối mảng (dùng Edit, không Write cả file).
- 2026-12-10 agent kilo (T3405): THÊM 4 câu mid-sql vào js/data/q-sql.js: sql-137 (Transaction & ACID, ví dụ chuyển tiền), sql-138 (Index B-tree & tại sao hàm/LIKE '%x%' không dùng index), sql-139 (INNER/LEFT JOIN, ví dụ 2 bảng khách hàng–đơn hàng), sql-140 (EXPLAIN ANALYZE: Seq Scan, Index Scan, rows, cost, actual time). node --check OK, build-light-index.js + build-related-index.js + build-search-index.js đã chạy, validate.js → "OK — không có lỗi."
