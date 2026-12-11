# T3483 — Thêm dấu tiếng Việt (lô dia-lesson-02: lesson-core-014, lesson-concurrency-014)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/dia-lesson-02/`

## Vì sao
Các mục trong lô này có đoạn tiếng Việt viết KHÔNG DẤU (ví dụ "Cach sua trong bai…"), người học đọc rất mệt và dễ hiểu sai. Cần thêm dấu, giữ nguyên mọi thứ khác.

## Việc cần làm
1. Tạo file để sửa: `node scripts/readability/show.js dump logs/readability/in/dia-lesson-02.json` → mỗi field cần sửa thành một file `logs/readability/out/dia-lesson-02/<id>__<field>.txt`.
2. Sửa từng file .txt: **CHỈ THÊM DẤU** tiếng Việt ("Cach sua trong bai" → "Cách sửa trong bài"). Không đổi/thêm/bớt chữ, không sửa câu, không đổi xuống dòng, khoảng trắng, dấu câu, markup ({{…}}, **…**, ###, ~~~). Giữ nguyên thuật ngữ tiếng Anh, tên biến, code; comment và chuỗi tiếng Việt trong khối code thì cũng thêm dấu. Đoạn đã có dấu thì để nguyên.
   Chọn dấu theo ngữ cảnh (ban → bạn/bán/bàn; dung → dùng/dụng/đúng/dung). File ngắn thì ghi lại cả file một lần; file dài thì sửa từng đoạn bằng Edit.
3. Chạy `node scripts/readability/check.js logs/readability/out/dia-lesson-02`: bỏ dấu bản mới phải TRÙNG KHÍT bản cũ. Nếu lệch, check.js chỉ ra vị trí: sửa rồi chạy lại đến khi in `OK` và không còn file "chưa đổi gì" (trừ khi file đó thật sự đã có dấu sẵn).

## Luật
- KHÔNG sửa file nào trong `js/` hay bất kỳ chỗ nào khác: chỉ ghi đầu ra của lô này (Owns). Integrator duyệt rồi mới áp dụng vào dữ liệu.
- Tiếng Việt CÓ DẤU đầy đủ; thuật ngữ kỹ thuật giữ tiếng Anh. Không backtick, không `${`, không { } bên trong {{…}}, không chữ Hán/Nhật/Nga/Ả Rập/Thái.
- Không chạy trình duyệt, không chạy lệnh git.
- Xong: đổi dòng `Status:` đầu file thành `Status: DONE`, ghi vào Notes số mục đã làm và số mục bỏ qua (kèm lý do ngắn).

## Notes
- Đã làm: 2 mục (lesson-core-014__body, lesson-concurrency-014__body) trong `logs/readability/out/dia-lesson-02/`. Bỏ qua: 0.
- `node scripts/readability/check.js logs/readability/out/dia-lesson-02` → `OK — 2 dòng hợp lệ (dia-lesson-02)`, không còn file chưa đổi.
- Một số token gốc thiếu/sai chữ so với từ chuẩn (ví dụ "thap chi", "ranh gio", "khoong", "nhat qua", "xuoi", "doa", "duoa", "nhi", "Vien") đã được thêm dấu theo đúng chữ gốc để strip khớp bản cũ, nên integrator nên rà soát riêng các token này khi áp dụng (xem các file .txt).
- `node scripts/validate.js` trên working tree vẫn báo lỗi có sẵn ngoài phạm vi lô này (q-java.js lỗi cú pháp/ký tự lạ và các related trỏ tới câu hỏi core/collections/modern — các file js/ không thuộc owned của task này). `bash scripts/verify-staged.sh HEAD` → `verify: OK (content-only, smoke skipped)`, xác nhận lỗi không do lô này gây ra.
