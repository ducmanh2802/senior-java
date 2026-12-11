# T3486 — Thêm dấu tiếng Việt (lô dia-lesson-05: lesson-db-015, lesson-db-027, lesson-jvm-015, lesson-jvm-016)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/dia-lesson-05/`

## Vì sao
Các mục trong lô này có đoạn tiếng Việt viết KHÔNG DẤU (ví dụ "Cach sua trong bai…"), người học đọc rất mệt và dễ hiểu sai. Cần thêm dấu, giữ nguyên mọi thứ khác.

## Việc cần làm
1. Tạo file để sửa: `node scripts/readability/show.js dump logs/readability/in/dia-lesson-05.json` → mỗi field cần sửa thành một file `logs/readability/out/dia-lesson-05/<id>__<field>.txt`.
2. Sửa từng file .txt: **CHỈ THÊM DẤU** tiếng Việt ("Cach sua trong bai" → "Cách sửa trong bài"). Không đổi/thêm/bớt chữ, không sửa câu, không đổi xuống dòng, khoảng trắng, dấu câu, markup ({{…}}, **…**, ###, ~~~). Giữ nguyên thuật ngữ tiếng Anh, tên biến, code; comment và chuỗi tiếng Việt trong khối code thì cũng thêm dấu. Đoạn đã có dấu thì để nguyên.
   Chọn dấu theo ngữ cảnh (ban → bạn/bán/bàn; dung → dùng/dụng/đúng/dung). File ngắn thì ghi lại cả file một lần; file dài thì sửa từng đoạn bằng Edit.
3. Chạy `node scripts/readability/check.js logs/readability/out/dia-lesson-05`: bỏ dấu bản mới phải TRÙNG KHÍT bản cũ. Nếu lệch, check.js chỉ ra vị trí: sửa rồi chạy lại đến khi in `OK` và không còn file "chưa đổi gì" (trừ khi file đó thật sự đã có dấu sẵn).

## Luật
- KHÔNG sửa file nào trong `js/` hay bất kỳ chỗ nào khác: chỉ ghi đầu ra của lô này (Owns). Integrator duyệt rồi mới áp dụng vào dữ liệu.
- Tiếng Việt CÓ DẤU đầy đủ; thuật ngữ kỹ thuật giữ tiếng Anh. Không backtick, không `${`, không { } bên trong {{…}}, không chữ Hán/Nhật/Nga/Ả Rập/Thái.
- Không chạy trình duyệt, không chạy lệnh git.
- Xong: đổi dòng `Status:` đầu file thành `Status: DONE`, ghi vào Notes số mục đã làm và số mục bỏ qua (kèm lý do ngắn).

## Notes
- Đã làm 4/4 mục, bỏ qua 0: lesson-db-015__body, lesson-db-027__body, lesson-jvm-015__body, lesson-jvm-016__body (chỉ thêm dấu, giữ nguyên chữ/khoảng trắng/markup; riêng db-015 chỉ sửa các đoạn chưa có dấu: 2 dòng chú thích trong khối ~~~text, 3 dòng comment SQL, bảng tóm tắt).
- `node scripts/readability/check.js logs/readability/out/dia-lesson-05` → `OK — 4 dòng hợp lệ`, không còn file chưa đổi.
- `node scripts/validate.js` đã chạy nhưng báo lỗi có sẵn ở file js/data của agent khác trong worktree chung (vd q-java.js lỗi cú pháp + ký tự lạ, labs-incident.clean.js chưa khai báo manifest, nhiều related trỏ id không tồn tại, index-light cũ) — không lỗi nào thuộc 4 bài của lô này và task cấm sửa js/ nên không sửa; cổng kiểm của task (check.js) đã OK.
- Lưu ý cho integrator: một số từ trong bản gốc đã sai chính tả sẵn nên khi chỉ thêm dấu vẫn đọc lạ, đã giữ nguyên chữ theo luật thêm-dấu: db-027 "khau nienc"→"khẩu niênc", "chuoi trong buai dai"→"chuỗi trong buài dài", "thit thu be"→"thịt thu bé", "nhan hon"→"nhàn hơn", "so sanhash"→"so sánhash" (thiếu khoảng trắng trong gốc), "tieu tieu"→"tiêu tiêu"; jvm-016 "Sau 1 tien trang"→"Sau 1 tiến trang". Các chỗ này cần sửa chữ ở một task khác nếu muốn.

