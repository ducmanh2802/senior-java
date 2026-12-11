# T3484 — Thêm dấu tiếng Việt (lô dia-lesson-03: lesson-concurrency-015, lesson-concurrency-027)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/dia-lesson-03/`

## Vì sao
Các mục trong lô này có đoạn tiếng Việt viết KHÔNG DẤU (ví dụ "Cach sua trong bai…"), người học đọc rất mệt và dễ hiểu sai. Cần thêm dấu, giữ nguyên mọi thứ khác.

## Việc cần làm
1. Tạo file để sửa: `node scripts/readability/show.js dump logs/readability/in/dia-lesson-03.json` → mỗi field cần sửa thành một file `logs/readability/out/dia-lesson-03/<id>__<field>.txt`.
2. Sửa từng file .txt: **CHỈ THÊM DẤU** tiếng Việt ("Cach sua trong bai" → "Cách sửa trong bài"). Không đổi/thêm/bớt chữ, không sửa câu, không đổi xuống dòng, khoảng trắng, dấu câu, markup ({{…}}, **…**, ###, ~~~). Giữ nguyên thuật ngữ tiếng Anh, tên biến, code; comment và chuỗi tiếng Việt trong khối code thì cũng thêm dấu. Đoạn đã có dấu thì để nguyên.
   Chọn dấu theo ngữ cảnh (ban → bạn/bán/bàn; dung → dùng/dụng/đúng/dung). File ngắn thì ghi lại cả file một lần; file dài thì sửa từng đoạn bằng Edit.
3. Chạy `node scripts/readability/check.js logs/readability/out/dia-lesson-03`: bỏ dấu bản mới phải TRÙNG KHÍT bản cũ. Nếu lệch, check.js chỉ ra vị trí: sửa rồi chạy lại đến khi in `OK` và không còn file "chưa đổi gì" (trừ khi file đó thật sự đã có dấu sẵn).

## Luật
- KHÔNG sửa file nào trong `js/` hay bất kỳ chỗ nào khác: chỉ ghi đầu ra của lô này (Owns). Integrator duyệt rồi mới áp dụng vào dữ liệu.
- Tiếng Việt CÓ DẤU đầy đủ; thuật ngữ kỹ thuật giữ tiếng Anh. Không backtick, không `${`, không { } bên trong {{…}}, không chữ Hán/Nhật/Nga/Ả Rập/Thái.
- Không chạy trình duyệt, không chạy lệnh git.
- Xong: đổi dòng `Status:` đầu file thành `Status: DONE`, ghi vào Notes số mục đã làm và số mục bỏ qua (kèm lý do ngắn).

## Notes
- Đã làm 2/2 mục: `lesson-concurrency-015__body.txt`, `lesson-concurrency-027__body.txt` (chỉ thêm dấu, giữ nguyên chữ/khoảng trắng/markup/code). `node scripts/readability/check.js logs/readability/out/dia-lesson-03` → `OK — 2 dòng hợp lệ (dia-lesson-03)`, không còn file chưa đổi gì. Bỏ qua: 0 mục.
- Một số từ gốc viết sai chữ cái ở dạng bỏ dấu nên không thể thêm đúng dấu mà vẫn giữ strip trùng khít bản cũ (check.js bắt buộc strip(new) === strip(old)); các từ này để nguyên không dấu hoặc chọn từ cùng chữ gốc gần nhất, integrator sửa chữ gốc khi áp dụng: 015: `thong` (thường trực), `rang` x2 (rảnh), `GIOU` (GIỚI HẠN), `tan` trong "Hệ tan quan trọng", `sinh hoa`, `bao gi`→"bao gì" x3 (giờ), `ban` (biến thành), `chat den`→"chất đến" (chất đống?), `gaya` (gãy). 027: `vinH viem` (vĩnh viễn), `rang` (rảnh), `tin` trong "yên tin" (tĩnh), `vie` ("bảo vie"/"bao nhiêu vie", vệ/việc), `soa` trong "cửa soa" (sổ), `phin` (phình), `vien` trong heading "phỏng vien" (vấn), `khang` (khả năng), `luan` trong "Nhầm luan" (lẫn).
- Đã chạy `node scripts/validate.js`: vẫn báo lỗi có sẵn ở `js/data` (q-java.js ký tự lạ/cú pháp, nhiều related id core/collections/modern không tồn tại, index-light/related/search cũ) — không liên quan lô này vì task chỉ sửa `logs/readability/out/dia-lesson-03/`, không sửa file nào trong `js/`.
