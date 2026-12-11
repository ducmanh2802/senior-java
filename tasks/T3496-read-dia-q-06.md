# T3496 — Thêm dấu tiếng Việt (lô dia-q-06: ai-096)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/dia-q-06/`

## Vì sao
Các mục trong lô này có đoạn tiếng Việt viết KHÔNG DẤU (ví dụ "Cach sua trong bai…"), người học đọc rất mệt và dễ hiểu sai. Cần thêm dấu, giữ nguyên mọi thứ khác.

## Việc cần làm
1. Tạo file để sửa: `node scripts/readability/show.js dump logs/readability/in/dia-q-06.json` → mỗi field cần sửa thành một file `logs/readability/out/dia-q-06/<id>__<field>.txt`.
2. Sửa từng file .txt: **CHỈ THÊM DẤU** tiếng Việt ("Cach sua trong bai" → "Cách sửa trong bài"). Không đổi/thêm/bớt chữ, không sửa câu, không đổi xuống dòng, khoảng trắng, dấu câu, markup ({{…}}, **…**, ###, ~~~). Giữ nguyên thuật ngữ tiếng Anh, tên biến, code; comment và chuỗi tiếng Việt trong khối code thì cũng thêm dấu. Đoạn đã có dấu thì để nguyên.
   Chọn dấu theo ngữ cảnh (ban → bạn/bán/bàn; dung → dùng/dụng/đúng/dung). File ngắn thì ghi lại cả file một lần; file dài thì sửa từng đoạn bằng Edit.
3. Chạy `node scripts/readability/check.js logs/readability/out/dia-q-06`: bỏ dấu bản mới phải TRÙNG KHÍT bản cũ. Nếu lệch, check.js chỉ ra vị trí: sửa rồi chạy lại đến khi in `OK` và không còn file "chưa đổi gì" (trừ khi file đó thật sự đã có dấu sẵn).

## Luật
- KHÔNG sửa file nào trong `js/` hay bất kỳ chỗ nào khác: chỉ ghi đầu ra của lô này (Owns). Integrator duyệt rồi mới áp dụng vào dữ liệu.
- Tiếng Việt CÓ DẤU đầy đủ; thuật ngữ kỹ thuật giữ tiếng Anh. Không backtick, không `${`, không { } bên trong {{…}}, không chữ Hán/Nhật/Nga/Ả Rập/Thái.
- Không chạy trình duyệt, không chạy lệnh git.
- Xong: đổi dòng `Status:` đầu file thành `Status: DONE`, ghi vào Notes số mục đã làm và số mục bỏ qua (kèm lý do ngắn).

## Notes
- Đã làm 1/1 mục: `ai-096__a.txt` (thêm dấu toàn bộ phần không dấu; phần đã có dấu giữ nguyên). Bỏ qua 0 mục.
- Kiểm chứng: `node scripts/readability/check.js logs/readability/out/dia-q-06` → `OK — 1 dòng hợp lệ (dia-q-06)`, không còn file chưa đổi gì. Đã chạy `node scripts/validate.js`: báo nhiều lỗi có sẵn của worktree dùng chung (lessons-modern/path.js related id, index-light cũ…) không liên quan lô này (lô chỉ ghi `logs/readability/out/dia-q-06/`, không sửa `js/`).
- Lưu ý cho integrator: bản gốc không dấu có một số từ viết thiếu/sai chữ cái so với ý định rõ ràng, nhưng luật chỉ-thêm-dấu + strip() phải khớp nên giữ nguyên chữ cái và chỉ thêm dấu khớp nhất: `duoc`→`được` (khoảng 20 chỗ, ý định là “dùng” trong “người dùng”), `vay`→`vày` (3 chỗ, ý định “vài”), `Tra`→`Trả` (“Trải nghiệm”), `Dung`→`Đúng` (2 ô bảng, ý định có thể là “Dễ”), `thu`→`thư` (“Thông thường”), `tinh`→`tính` (“tốn request”), `ngau chua`→`ngẫu chưa`, `cong`→`công` (“hàng chờ trống”), `Don`→`Đơn` (“Đừng”), `doi doi`→`đối đổi`, `lang lang`→`lặng lặng`, và `nghaje` giữ nguyên không thêm dấu (không có dấu nào hợp lệ). Nên sửa các chỗ này ở lượt duyệt riêng, không lẫn vào lượt thêm dấu.

