# T3471 — 4 câu nền tảng mức mid (osnet) vào q-osnet.js, dễ hiểu cho người hổng nền tảng

Status: DONE
Agent: kilo
Owns: `js/data/q-osnet.js`

## Vì sao
Ngân hàng câu hỏi có ~3.200 câu nhưng chỉ ~13% ở mức **mid** (mục tiêu AGENTS.md mục 6: ~25%); topic `osnet` còn thấp hơn.
Người học (dev Java ~4 năm, hổng nền tảng) đọc câu senior/lead thấy "khó hiểu" vì thiếu bậc thang. Task này thêm bậc thang đó.

## Việc cần làm
Thêm **4 câu hỏi mới, `level: 'mid'`, topic `osnet`** vào `js/data/q-osnet.js`. Id nối tiếp id lớn nhất của topic
(`node scripts/qtool.js list js/data/q-osnet.js`); đọc danh sách để **không trùng ý** với câu đã có (kể cả câu senior cùng chủ đề:
câu mid phải là phần NỀN để hiểu câu senior đó, và nhắc tên khái niệm senior đó ở cuối).

Gợi ý chủ đề (chọn 4, hoặc góc gần nhất chưa có): Chuyện gì xảy ra khi gõ một URL (DNS, TCP, TLS, HTTP); TCP vs UDP; process vs thread ở mức hệ điều hành; timeout kết nối vs timeout đọc và vì sao phải đặt cả hai.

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
`node --check js/data/q-osnet.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi 4 id đã thêm.

## Notes

- Thêm 4 câu `level: 'mid'`, topic `osnet` vào `js/data/q-osnet.js`: `osnet-037` (gõ URL: DNS → TCP → TLS → HTTP), `osnet-038` (TCP vs UDP), `osnet-039` (process vs thread ở Linux/JVM), `osnet-040` (connect timeout vs read timeout). Id nối tiếp sau `osnet-036`; mỗi câu có Tóm tắt, Hiểu nhanh, Cơ chế từng bước kèm sơ đồ seq/flow, code Java, Lỗi người mới hay mắc, Ví dụ đời thực, Trả lời mẫu, Senior tip dẫn sang câu senior liên quan (osnet-011/013/014/015/017/021/022/008).
- Kiểm chứng: `node --check js/data/q-osnet.js` OK; validate trên worktree không có lỗi nào thuộc q-osnet/osnet-037..040. Lưu ý worktree chung đang bẩn do nhiều agent khác: `node scripts/build-light-index.js` trong worktree bị chặn bởi lỗi cú pháp ở `js/data/lessons-jvm.js` (file agent khác sửa dở, không thuộc task này). Đã kiểm chứng trên bản HEAD sạch trong thư mục tạm + file q-osnet của task: build-light-index thành công và `node scripts/validate.js` in `OK — không có lỗi.` (chỉ còn cảnh báo cũ). Integrator chạy lại `build-light-index.js` lúc tích hợp. Không commit.
Reviewed-by: kilo (T3471R)
