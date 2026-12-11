# T3494 — Thêm dấu tiếng Việt (lô dia-q-04: scenario-143, scenario-144, banking-039)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/dia-q-04/`

## Vì sao
Các mục trong lô này có đoạn tiếng Việt viết KHÔNG DẤU (ví dụ "Cach sua trong bai…"), người học đọc rất mệt và dễ hiểu sai. Cần thêm dấu, giữ nguyên mọi thứ khác.

## Việc cần làm
1. Tạo file để sửa: `node scripts/readability/show.js dump logs/readability/in/dia-q-04.json` → mỗi field cần sửa thành một file `logs/readability/out/dia-q-04/<id>__<field>.txt`.
2. Sửa từng file .txt: **CHỈ THÊM DẤU** tiếng Việt ("Cach sua trong bai" → "Cách sửa trong bài"). Không đổi/thêm/bớt chữ, không sửa câu, không đổi xuống dòng, khoảng trắng, dấu câu, markup ({{…}}, **…**, ###, ~~~). Giữ nguyên thuật ngữ tiếng Anh, tên biến, code; comment và chuỗi tiếng Việt trong khối code thì cũng thêm dấu. Đoạn đã có dấu thì để nguyên.
   Chọn dấu theo ngữ cảnh (ban → bạn/bán/bàn; dung → dùng/dụng/đúng/dung). File ngắn thì ghi lại cả file một lần; file dài thì sửa từng đoạn bằng Edit.
3. Chạy `node scripts/readability/check.js logs/readability/out/dia-q-04`: bỏ dấu bản mới phải TRÙNG KHÍT bản cũ. Nếu lệch, check.js chỉ ra vị trí: sửa rồi chạy lại đến khi in `OK` và không còn file "chưa đổi gì" (trừ khi file đó thật sự đã có dấu sẵn).

## Luật
- KHÔNG sửa file nào trong `js/` hay bất kỳ chỗ nào khác: chỉ ghi đầu ra của lô này (Owns). Integrator duyệt rồi mới áp dụng vào dữ liệu.
- Tiếng Việt CÓ DẤU đầy đủ; thuật ngữ kỹ thuật giữ tiếng Anh. Không backtick, không `${`, không { } bên trong {{…}}, không chữ Hán/Nhật/Nga/Ả Rập/Thái.
- Không chạy trình duyệt, không chạy lệnh git.
- Xong: đổi dòng `Status:` đầu file thành `Status: DONE`, ghi vào Notes số mục đã làm và số mục bỏ qua (kèm lý do ngắn).

## Notes
- Đã thêm dấu cho 3/3 mục (scenario-143.a, scenario-144.a, banking-039.a) trong `logs/readability/out/dia-q-04/`; bỏ qua 0 mục.
- `node scripts/readability/check.js logs/readability/out/dia-q-04` → `OK — 3 dòng hợp lệ (dia-q-04)` (bỏ dấu bản mới trùng khít bản cũ, gồm cả khối ~~~seq và comment trong ~~~java).
- `node scripts/validate.js` đã chạy nhưng vẫn báo lỗi ở các file `js/data/` không thuộc lô này (q-java, q-scenario, bugs, lessons-*, path, index-light…); các lỗi này nằm ngoài quyền sở hữu của task (chỉ ghi `logs/readability/out/dia-q-04/`), không tự sửa theo luật task.
- Một số token gốc thiếu chữ so với từ dự kiến nên bắt buộc chọn dạng giữ nguyên chữ cái để qua check strip, ví dụ: scenario-143 `Nhu`→`Như`, `nhan vu`→`nhân vụ`, `lat`→`lát`, token `din` giữ nguyên (muốn là `đỉnh` nhưng thêm `h` sẽ lệch strip); scenario-144 `vi dieu`→`ví điều`, `kha the`→`khả thể`, `chien`→`chiến`, `Thuvien`→`Thưviện` (giữ 1 token), `kiloba` giữ nguyên; banking-039 `Gia`→`Giá`, `bao gi`→`bao gì`, `chuan`→`chuẩn`, `yeu tuong`→`yêu tương`, `tre nhien`→`trễ nhiên`. Integrator cân nhắc sửa các lỗi thiếu chữ này ở bước áp dụng nếu muốn.

