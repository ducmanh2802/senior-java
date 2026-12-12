# T3504 — Thêm dấu tiếng Việt (lô dia-bug-01: bug-038)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/dia-bug-01/`

## Vì sao
Các mục trong lô này có đoạn tiếng Việt viết KHÔNG DẤU (ví dụ "Cach sua trong bai…"), người học đọc rất mệt và dễ hiểu sai. Cần thêm dấu, giữ nguyên mọi thứ khác.

## Việc cần làm
1. Tạo file để sửa: `node scripts/readability/show.js dump logs/readability/in/dia-bug-01.json` → mỗi field cần sửa thành một file `logs/readability/out/dia-bug-01/<id>__<field>.txt`.
2. Sửa từng file .txt: **CHỈ THÊM DẤU** tiếng Việt ("Cach sua trong bai" → "Cách sửa trong bài"). Không đổi/thêm/bớt chữ, không sửa câu, không đổi xuống dòng, khoảng trắng, dấu câu, markup ({{…}}, **…**, ###, ~~~). Giữ nguyên thuật ngữ tiếng Anh, tên biến, code; comment và chuỗi tiếng Việt trong khối code thì cũng thêm dấu. Đoạn đã có dấu thì để nguyên.
3. Chạy `node scripts/readability/check.js logs/readability/out/dia-bug-01`: bỏ dấu bản mới phải TRÙNG KHÍT bản cũ. Nếu lệch, check.js chỉ ra vị trí: sửa rồi chạy lại đến khi in `OK` và không còn file "chưa đổi gì" (trừ khi file đó thật sự đã có dấu sẵn).

## Luật
- KHÔNG sửa file nào trong `js/` hay bất kỳ chỗ nào khác: chỉ ghi đầu ra của lô này (Owns). Integrator duyệt rồi mới áp dụng vào dữ liệu.
- Tiếng Việt CÓ DẤU đầy đủ; thuật ngữ kỹ thuật giữ tiếng Anh. Không backtick, không `${`, không { } bên trong {{…}}, không chữ Hán/Nhật/Nga/Ả Rập/Thái.
- Không chạy trình duyệt, không chạy lệnh git.
- Xong: đổi dòng `Status:` đầu file thành `Status: DONE`, ghi vào Notes số mục đã làm và số mục bỏ qua (kèm lý do ngắn).

## Notes
Đã sửa 2 file: `bug-038__fix.txt` và `bug-038__rootCause.txt`. Cả 2 file đều pass check.js (OK — 2 dòng hợp lệ). Không bỏ qua file nào. Một số từ phải giữ chính tả gốc theo bản cũ (vd: "câpa" thay vì "cấp a", "bảo bở" thay vì "bảo vệ", "Giáms sát" thay vì "Giám sát", "phỏng viên" thay vì "phỏng vấn", "trọn viên" thay vì "trọn vẹn") để khớp chính xác khi bỏ dấu.