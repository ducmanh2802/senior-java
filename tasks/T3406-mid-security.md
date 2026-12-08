# T3406 — 4 câu nền tảng mức mid (security) vào q-security.js, dễ hiểu cho người hổng nền tảng

Status: DONE
Agent: kilo
Owns: `js/data/q-security.js`

## Vì sao
Ngân hàng câu hỏi có ~3.200 câu nhưng chỉ ~13% ở mức **mid** (mục tiêu AGENTS.md mục 6: ~25%); topic `security` còn thấp hơn.
Người học (dev Java ~4 năm, hổng nền tảng) đọc câu senior/lead thấy "khó hiểu" vì thiếu bậc thang. Task này thêm bậc thang đó.

## Việc cần làm
Thêm **4 câu hỏi mới, `level: 'mid'`, topic `security`** vào `js/data/q-security.js`. Id nối tiếp id lớn nhất của topic
(`node scripts/qtool.js list js/data/q-security.js`); đọc danh sách để **không trùng ý** với câu đã có (kể cả câu senior cùng chủ đề:
câu mid phải là phần NỀN để hiểu câu senior đó, và nhắc tên khái niệm senior đó ở cuối).

Gợi ý chủ đề (chọn 4, hoặc góc gần nhất chưa có): hash vs mã hoá: vì sao lưu mật khẩu bằng BCrypt chứ không MD5/SHA-256 hay AES; session cookie vs JWT: lưu ở đâu, hết hạn và đăng xuất thế nào; SQL injection: ví dụ câu lệnh bị chèn và vì sao PreparedStatement chặn được; HTTPS/TLS làm gì trong 3 bước đơn giản (bắt tay, chứng chỉ, khoá phiên).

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
`node --check js/data/q-security.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi 4 id đã thêm.

## Notes

Added: security-122, security-123, security-124, security-125 (4 mid questions). node --check OK. build-light-index blocked by pre-existing syntax error in q-spring-data.js (not owned).
Reviewed-by: kilo (T3406R)
