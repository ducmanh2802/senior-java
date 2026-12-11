# T3490 — Thêm dấu tiếng Việt (lô dia-lesson-09: lesson-banking-041, lesson-autotest-012)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/dia-lesson-09/`

## Vì sao
Các mục trong lô này có đoạn tiếng Việt viết KHÔNG DẤU (ví dụ "Cach sua trong bai…"), người học đọc rất mệt và dễ hiểu sai. Cần thêm dấu, giữ nguyên mọi thứ khác.

## Việc cần làm
1. Tạo file để sửa: `node scripts/readability/show.js dump logs/readability/in/dia-lesson-09.json` → mỗi field cần sửa thành một file `logs/readability/out/dia-lesson-09/<id>__<field>.txt`.
2. Sửa từng file .txt: **CHỈ THÊM DẤU** tiếng Việt ("Cach sua trong bai" → "Cách sửa trong bài"). Không đổi/thêm/bớt chữ, không sửa câu, không đổi xuống dòng, khoảng trắng, dấu câu, markup ({{…}}, **…**, ###, ~~~). Giữ nguyên thuật ngữ tiếng Anh, tên biến, code; comment và chuỗi tiếng Việt trong khối code thì cũng thêm dấu. Đoạn đã có dấu thì để nguyên.
   Chọn dấu theo ngữ cảnh (ban → bạn/bán/bàn; dung → dùng/dụng/đúng/dung). File ngắn thì ghi lại cả file một lần; file dài thì sửa từng đoạn bằng Edit.
3. Chạy `node scripts/readability/check.js logs/readability/out/dia-lesson-09`: bỏ dấu bản mới phải TRÙNG KHÍT bản cũ. Nếu lệch, check.js chỉ ra vị trí: sửa rồi chạy lại đến khi in `OK` và không còn file "chưa đổi gì" (trừ khi file đó thật sự đã có dấu sẵn).

## Luật
- KHÔNG sửa file nào trong `js/` hay bất kỳ chỗ nào khác: chỉ ghi đầu ra của lô này (Owns). Integrator duyệt rồi mới áp dụng vào dữ liệu.
- Tiếng Việt CÓ DẤU đầy đủ; thuật ngữ kỹ thuật giữ tiếng Anh. Không backtick, không `${`, không { } bên trong {{…}}, không chữ Hán/Nhật/Nga/Ả Rập/Thái.
- Không chạy trình duyệt, không chạy lệnh git.
- Xong: đổi dòng `Status:` đầu file thành `Status: DONE`, ghi vào Notes số mục đã làm và số mục bỏ qua (kèm lý do ngắn).

## Notes
- Đã làm 2 mục: `lesson-banking-041__body.txt`, `lesson-autotest-012__body.txt` (chỉ thêm dấu, giữ nguyên chữ/markup/xuống dòng). Bỏ qua 0 mục.
- `node scripts/readability/check.js logs/readability/out/dia-lesson-09` → `OK — 2 dòng hợp lệ`.
- Lưu ý integrator: vài từ trong bản gốc thiếu chữ cái so với nghĩa dự định (ví dụ banking-041: "thao", "ngoc", "dot", "sot", "let", "chun", "co che") nên dấu được chọn theo đúng skeleton để check strip() trùng khít ("thảo", "ngọc", "đột", "sót", "lét", "chùn", "có chế"); nếu sửa cả chữ thì cần đợt sửa riêng, ngoài phạm vi dia-only.
- `node scripts/validate.js` vẫn báo lỗi ở các file khác trong worktree dùng chung (không thuộc 2 lesson này, không sửa vì ngoài Owns).
