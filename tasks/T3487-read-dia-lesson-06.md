# T3487 — Thêm dấu tiếng Việt (lô dia-lesson-06: lesson-jvm-037)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/dia-lesson-06/`

## Vì sao
Các mục trong lô này có đoạn tiếng Việt viết KHÔNG DẤU (ví dụ "Cach sua trong bai…"), người học đọc rất mệt và dễ hiểu sai. Cần thêm dấu, giữ nguyên mọi thứ khác.

## Việc cần làm
1. Tạo file để sửa: `node scripts/readability/show.js dump logs/readability/in/dia-lesson-06.json` → mỗi field cần sửa thành một file `logs/readability/out/dia-lesson-06/<id>__<field>.txt`.
2. Sửa từng file .txt: **CHỈ THÊM DẤU** tiếng Việt ("Cach sua trong bai" → "Cách sửa trong bài"). Không đổi/thêm/bớt chữ, không sửa câu, không đổi xuống dòng, khoảng trắng, dấu câu, markup ({{…}}, **…**, ###, ~~~). Giữ nguyên thuật ngữ tiếng Anh, tên biến, code; comment và chuỗi tiếng Việt trong khối code thì cũng thêm dấu. Đoạn đã có dấu thì để nguyên.
   Chọn dấu theo ngữ cảnh (ban → bạn/bán/bàn; dung → dùng/dụng/đúng/dung). File ngắn thì ghi lại cả file một lần; file dài thì sửa từng đoạn bằng Edit.
3. Chạy `node scripts/readability/check.js logs/readability/out/dia-lesson-06`: bỏ dấu bản mới phải TRÙNG KHÍT bản cũ. Nếu lệch, check.js chỉ ra vị trí: sửa rồi chạy lại đến khi in `OK` và không còn file "chưa đổi gì" (trừ khi file đó thật sự đã có dấu sẵn).

## Luật
- KHÔNG sửa file nào trong `js/` hay bất kỳ chỗ nào khác: chỉ ghi đầu ra của lô này (Owns). Integrator duyệt rồi mới áp dụng vào dữ liệu.
- Tiếng Việt CÓ DẤU đầy đủ; thuật ngữ kỹ thuật giữ tiếng Anh. Không backtick, không `${`, không { } bên trong {{…}}, không chữ Hán/Nhật/Nga/Ả Rập/Thái.
- Không chạy trình duyệt, không chạy lệnh git.
- Xong: đổi dòng `Status:` đầu file thành `Status: DONE`, ghi vào Notes số mục đã làm và số mục bỏ qua (kèm lý do ngắn).

## Notes
- Đã làm 1/1 mục (lesson-jvm-037__body): thêm dấu tiếng Việt toàn văn, giữ nguyên code/markup/thuật ngữ Anh; `node scripts/readability/check.js logs/readability/out/dia-lesson-06` → OK (1 dòng hợp lệ).
- Bỏ qua: 0 mục. Lưu ý 1 từ viết tắt trong bản gốc "coti" (trong "tính năng coti") giữ nguyên vì mở thành "cốt lõi" sẽ đổi chữ, lệch strip; "**the**" trong bảng thành "**thể**" để giữ nguyên chữ cái (bản gốc thiếu "có").
- `node scripts/validate.js` đã chạy nhưng báo lỗi có sẵn ở file ngoài phạm vi task này (vd q-java.js, labs-incident.js, path.js, index-light.js cũ) trong worktree dùng chung; task này không sửa file js/ nào nên không xử lý các lỗi đó.
