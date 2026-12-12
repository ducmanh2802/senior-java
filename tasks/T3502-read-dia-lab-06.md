# T3502 — Thêm dấu tiếng Việt (lô dia-lab-06: lab-review-006)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/dia-lab-06/`

## Vì sao
Các mục trong lô này có đoạn tiếng Việt viết KHÔNG DẤU (ví dụ "Cach sua trong bai…"), người học đọc rất mệt và dễ hiểu sai. Cần thêm dấu, giữ nguyên mọi thứ khác.

## Việc cần làm
1. Tạo file để sửa: `node scripts/readability/show.js dump logs/readability/in/dia-lab-06.json` → mỗi field cần sửa thành một file `logs/readability/out/dia-lab-06/<id>__<field>.txt`.
2. Sửa từng file .txt: **CHỈ THÊM DẤU** tiếng Việt ("Cach sua trong bai" → "Cách sửa trong bài"). Không đổi/thêm/bớt chữ, không sửa câu, không đổi xuống dòng, khoảng trắng, dấu câu, markup ({{…}}, **…**, ###, ~~~). Giữ nguyên thuật ngữ tiếng Anh, tên biến, code; comment và chuỗi tiếng Việt trong khối code thì cũng thêm dấu. Đoạn đã có dấu thì để nguyên.
3. Chọn dấu theo ngữ cảnh (ban → bạn/bán/bàn; dung → dùng/dụng/đúng/dung). File ngắn thì ghi lại cả file một lần; file dài thì sửa từng đoạn bằng Edit.
4. Chạy `node scripts/readability/check.js logs/readability/out/dia-lab-06`: bỏ dấu bản mới phải TRÙNG KHÍT bản cũ. Nếu lệch, check.js chỉ ra vị trí: sửa rồi chạy lại đến khi in `OK` và không còn file "chưa đổi gì" (trừ khi file đó thật sự đã có dấu sẵn).

## Luật
- KHÔNG sửa file nào trong `js/` hay bất kỳ chỗ nào khác: chỉ ghi đầu ra của lô này (Owns). Integrator duyệt rồi mới áp dụng vào dữ liệu.
- Tiếng Việt CÓ DẤU đầy đủ; thuật ngữ kỹ thuật giữ tiếng Anh. Không backtick, không `${`, không { } bên trong {{…}}, không chữ Hán/Nhật/Nga/Ả Rập/Thái.
- Không chạy trình duyệt, không chạy lệnh git.
- Xong: đổi dòng `Status:` đầu file thành `Status: DONE`, ghi vào Notes số mục đã làm và số mục bỏ qua (kèm lý do ngắn).

## Notes
Đã sửa 2 file (lab-review-006__scenario.txt, lab-review-006__answer.txt). Thêm dấu tiếng Việt cho toàn bộ nội dung, bảo toàn chính xác ký tự gốc (chỉ thêm dấu, không thêm/xóa/sửa chữ). Lưu ý dữ liệu gốc có nhiều chỗ viết không nhất quán (ví dụ "DB cham", "DB ch lam", "DB cham lam" cho cùng một khái niệm "chậm làm"), đã bảo toàn sự khác biệt này khi thêm dấu. `node scripts/readability/check.js` báo OK.
