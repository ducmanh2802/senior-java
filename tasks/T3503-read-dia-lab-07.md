# T3503 — Thêm dấu tiếng Việt (lô dia-lab-07: lab-review-007)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/dia-lab-07/`

## Vì sao
Các mục trong lô này có đoạn tiếng Việt viết KHÔNG DẤU (ví dụ "Cach sua trong bai…"), người học đọc rất mệt và dễ hiểu sai. Cần thêm dấu, giữ nguyên mọi thứ khác.

## Việc cần làm
1. Tạo file để sửa: `node scripts/readability/show.js dump logs/readability/in/dia-lab-07.json` → mỗi field cần sửa thành một file `logs/readability/out/dia-lab-07/<id>__<field>.txt`.
2. Sửa từng file .txt: **CHỈ THÊM DẤU** tiếng Việt ("Cach sua trong bai" → "Cách sửa trong bài"). Không đổi/thêm/bớt chữ, không sửa câu, không đổi xuống dòng, khoảng trắng, dấu câu, markup ({{…}}, **…**, ###, ~~~). Giữ nguyên thuật ngữ tiếng Anh, tên biến, code; comment và chuỗi tiếng Việt trong khối code thì cũng thêm dấu. Đoạn đã có dấu thì để nguyên.
   Chọn dấu theo ngữ cảnh (ban → bạn/bán/bàn; dung → dùng/dụng/đúng/dung). File ngắn thì ghi lại cả file một lần; file dài thì sửa từng đoạn bằng Edit.
3. Chạy `node scripts/readability/check.js logs/readability/out/dia-lab-07`: bỏ dấu bản mới phải TRÙNG KHÍT bản cũ. Nếu lệch, check.js chỉ ra vị trí: sửa rồi chạy lại đến khi in `OK` và không còn file "chưa đổi gì" (trừ khi file đó thật sự đã có dấu sẵn).

## Luật
- KHÔNG sửa file nào trong `js/` hay bất kỳ chỗ nào khác: chỉ ghi đầu ra của lô này (Owns). Integrator duyệt rồi mới áp dụng vào dữ liệu.
- Tiếng Việt CÓ DẤU đầy đủ; thuật ngữ kỹ thuật giữ tiếng Anh. Không backtick, không `${`, không { } bên trong {{…}}, không chữ Hán/Nhật/Nga/Ả Rập/Thái.
- Không chạy trình duyệt, không chạy lệnh git.
- Xong: đổi dòng `Status:` đầu file thành `Status: DONE`, ghi vào Notes số mục đã làm và số mục bỏ qua (kèm lý do ngắn).

## Notes

- Đã làm 2/2 mục: `lab-review-007__scenario.txt` và `lab-review-007__answer.txt` trong `logs/readability/out/dia-lab-07/` (dump bằng `show.js dump`, chỉ thêm dấu, giữ nguyên chữ/dấu câu/markup/code; trong khối code chỉ thêm dấu cho comment và chuỗi tiếng Việt, giữ nguyên từ đã có dấu "ném").
- Kiểm tra: `node scripts/readability/check.js logs/readability/out/dia-lab-07` → `OK — 2 dòng hợp lệ (dia-lab-07)`, không còn file "chưa đổi gì". Quét thêm từ thiếu dấu theo bộ lọc NODIA: không còn.
- Bỏ qua: 0 mục.
- Lưu ý cho integrator: bản gốc có vài chỗ chữ viết chưa chuẩn nhưng luật chỉ cho thêm dấu nên giữ đúng chữ gốc: "Tech lead nhi ban review" → "nhị" (gốc dường như muốn "nhờ" như các lab có dấu cùng mẫu; lô dia-lab-06 cũng xử lý "nhị" — muốn thành "nhờ" thì sửa chữ ở `js/data` khi apply); "tuy nhung" → "tuy nhưng"; "giua chua commit" → "giữa chưa commit"; "4 chot chuot" → "4 chốt chuột".
- `node scripts/validate.js` toàn dự án vẫn đỏ vì lỗi có sẵn ở `js/data` của agent khác đang làm dở (q-java.js lỗi cú pháp "Unexpected identifier 'tắt'", ký tự lạ trong q-java.js/q-scenario.js, hàng loạt lỗi related/path hệ quả...) — không dòng nào nhắc `lab-review-007` hay `out/dia-lab-07`; lô này không sửa file `js/` nào, cổng kiểm của lô (check.js) đã OK.
