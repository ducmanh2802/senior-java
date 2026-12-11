# T3482 — Thêm dấu tiếng Việt (lô dia-lesson-01: lesson-collections-020, lesson-collections-021, lesson-collections-022, lesson-core-010)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/dia-lesson-01/`

## Vì sao
Các mục trong lô này có đoạn tiếng Việt viết KHÔNG DẤU (ví dụ "Cach sua trong bai…"), người học đọc rất mệt và dễ hiểu sai. Cần thêm dấu, giữ nguyên mọi thứ khác.

## Việc cần làm
1. Tạo file để sửa: `node scripts/readability/show.js dump logs/readability/in/dia-lesson-01.json` → mỗi field cần sửa thành một file `logs/readability/out/dia-lesson-01/<id>__<field>.txt`.
2. Sửa từng file .txt: **CHỈ THÊM DẤU** tiếng Việt ("Cach sua trong bai" → "Cách sửa trong bài"). Không đổi/thêm/bớt chữ, không sửa câu, không đổi xuống dòng, khoảng trắng, dấu câu, markup ({{…}}, **…**, ###, ~~~). Giữ nguyên thuật ngữ tiếng Anh, tên biến, code; comment và chuỗi tiếng Việt trong khối code thì cũng thêm dấu. Đoạn đã có dấu thì để nguyên.
   Chọn dấu theo ngữ cảnh (ban → bạn/bán/bàn; dung → dùng/dụng/đúng/dung). File ngắn thì ghi lại cả file một lần; file dài thì sửa từng đoạn bằng Edit.
3. Chạy `node scripts/readability/check.js logs/readability/out/dia-lesson-01`: bỏ dấu bản mới phải TRÙNG KHÍT bản cũ. Nếu lệch, check.js chỉ ra vị trí: sửa rồi chạy lại đến khi in `OK` và không còn file "chưa đổi gì" (trừ khi file đó thật sự đã có dấu sẵn).

## Luật
- KHÔNG sửa file nào trong `js/` hay bất kỳ chỗ nào khác: chỉ ghi đầu ra của lô này (Owns). Integrator duyệt rồi mới áp dụng vào dữ liệu.
- Tiếng Việt CÓ DẤU đầy đủ; thuật ngữ kỹ thuật giữ tiếng Anh. Không backtick, không `${`, không { } bên trong {{…}}, không chữ Hán/Nhật/Nga/Ả Rập/Thái.
- Không chạy trình duyệt, không chạy lệnh git.
- Xong: đổi dòng `Status:` đầu file thành `Status: DONE`, ghi vào Notes số mục đã làm và số mục bỏ qua (kèm lý do ngắn).

## Notes
- Đã làm 4/4 mục (lesson-collections-020.body, lesson-collections-021.body, lesson-collections-022.body, lesson-core-010.body), bỏ qua 0 mục. Chỉ ghi đầu ra trong `logs/readability/out/dia-lesson-01/`, không sửa file `js/` nào.
- Kiểm tra: `node scripts/readability/check.js logs/readability/out/dia-lesson-01` → `OK — 4 dòng hợp lệ (dia-lesson-01)` (không còn file chưa đổi).
- `node scripts/validate.js` đã chạy nhưng báo nhiều lỗi có sẵn ở các file dữ liệu khác (q-java.js, related id của lessons/bugs…) — không liên quan tới lô này vì task chỉ ghi file trong `logs/readability/out/`; integrator xử lý khi áp dụng.
- Lưu ý giữ nguyên chữ gốc (chỉ thêm dấu nên không đổi chữ): một số chỗ bản gốc sai/thiếu chữ khiến không thêm dấu được mà vẫn giữ strip trùng khớp, integrator cân nhắc sửa riêng khi áp dụng — 020: "vin viien" (ý là vĩnh viễn), "bao gi" (ý là bao giờ), tiêu đề "pham van" (giữ "pham", ý là phỏng vấn) và "Liet he" (gốc viết Liet thay vì Lien); core-010: "duy tra" giữ nguyên hai âm tiết không dấu.
