# T3491 — Thêm dấu tiếng Việt (lô dia-q-01: spring-102, db-081)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/dia-q-01/`

## Vì sao
Các mục trong lô này có đoạn tiếng Việt viết KHÔNG DẤU (ví dụ "Cach sua trong bai…"), người học đọc rất mệt và dễ hiểu sai. Cần thêm dấu, giữ nguyên mọi thứ khác.

## Việc cần làm
1. Tạo file để sửa: `node scripts/readability/show.js dump logs/readability/in/dia-q-01.json` → mỗi field cần sửa thành một file `logs/readability/out/dia-q-01/<id>__<field>.txt`.
2. Sửa từng file .txt: **CHỈ THÊM DẤU** tiếng Việt ("Cach sua trong bai" → "Cách sửa trong bài"). Không đổi/thêm/bớt chữ, không sửa câu, không đổi xuống dòng, khoảng trắng, dấu câu, markup ({{…}}, **…**, ###, ~~~). Giữ nguyên thuật ngữ tiếng Anh, tên biến, code; comment và chuỗi tiếng Việt trong khối code thì cũng thêm dấu. Đoạn đã có dấu thì để nguyên.
   Chọn dấu theo ngữ cảnh (ban → bạn/bán/bàn; dung → dùng/dụng/đúng/dung). File ngắn thì ghi lại cả file một lần; file dài thì sửa từng đoạn bằng Edit.
3. Chạy `node scripts/readability/check.js logs/readability/out/dia-q-01`: bỏ dấu bản mới phải TRÙNG KHÍT bản cũ. Nếu lệch, check.js chỉ ra vị trí: sửa rồi chạy lại đến khi in `OK` và không còn file "chưa đổi gì" (trừ khi file đó thật sự đã có dấu sẵn).

## Luật
- KHÔNG sửa file nào trong `js/` hay bất kỳ chỗ nào khác: chỉ ghi đầu ra của lô này (Owns). Integrator duyệt rồi mới áp dụng vào dữ liệu.
- Tiếng Việt CÓ DẤU đầy đủ; thuật ngữ kỹ thuật giữ tiếng Anh. Không backtick, không `${`, không { } bên trong {{…}}, không chữ Hán/Nhật/Nga/Ả Rập/Thái.
- Không chạy trình duyệt, không chạy lệnh git.
- Xong: đổi dòng `Status:` đầu file thành `Status: DONE`, ghi vào Notes số mục đã làm và số mục bỏ qua (kèm lý do ngắn).

## Notes
- Đã làm: 2/2 mục (`spring-102__a.txt`, `db-081__a.txt`) — chỉ thêm dấu tiếng Việt, giữ nguyên chữ/markup/code. `node scripts/readability/check.js logs/readability/out/dia-q-01` → `OK — 2 dòng hợp lệ (dia-q-01)`.
- Bỏ qua: 0 mục.
- Lưu ý integrator: trong `db-081`, từ gốc `CUONG:` (comment Java, đối nghịch với `DUNG:` → `ĐÚNG:`) không rõ nghĩa; đã thêm dấu thành `CƯỜNG:` vì đây là từ có dấu khớp khung chữ CUONG và check.js yêu cầu bỏ dấu phải trùng khít bản cũ. Nếu muốn đổi hẳn thành nhãn `SAI:` thì cần sửa cả chữ ở bước áp dụng (ngoài phạm vi chỉ-thêm-dấu của lô này).
- `node scripts/validate.js` đã chạy nhưng vẫn báo lỗi có sẵn ở các file khác do agent/worktree khác (q-java.js, q-scenario.js, bugs.js related, lessons-*, path.js, index-light.js cũ, labs-incident.clean.js chưa khai báo…); không có lỗi nào nhắc spring-102/db-081. Không sửa các file đó vì task chỉ sở hữu `logs/readability/out/dia-q-01/`.
