# T3497 — Thêm dấu tiếng Việt (lô dia-lab-01: lab-thread-017, lab-gc-018, lab-gc-027)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/dia-lab-01/`

## Vì sao
Các mục trong lô này có đoạn tiếng Việt viết KHÔNG DẤU (ví dụ "Cach sua trong bai…"), người học đọc rất mệt và dễ hiểu sai. Cần thêm dấu, giữ nguyên mọi thứ khác.

## Việc cần làm
1. Tạo file để sửa: `node scripts/readability/show.js dump logs/readability/in/dia-lab-01.json` → mỗi field cần sửa thành một file `logs/readability/out/dia-lab-01/<id>__<field>.txt`.
2. Sửa từng file .txt: **CHỈ THÊM DẤU** tiếng Việt ("Cach sua trong bai" → "Cách sửa trong bài"). Không đổi/thêm/bớt chữ, không sửa câu, không đổi xuống dòng, khoảng trắng, dấu câu, markup ({{…}}, **…**, ###, ~~~). Giữ nguyên thuật ngữ tiếng Anh, tên biến, code; comment và chuỗi tiếng Việt trong khối code thì cũng thêm dấu. Đoạn đã có dấu thì để nguyên.
   Chọn dấu theo ngữ cảnh (ban → bạn/bán/bàn; dung → dùng/dụng/đúng/dung). File ngắn thì ghi lại cả file một lần; file dài thì sửa từng đoạn bằng Edit.
3. Chạy `node scripts/readability/check.js logs/readability/out/dia-lab-01`: bỏ dấu bản mới phải TRÙNG KHÍT bản cũ. Nếu lệch, check.js chỉ ra vị trí: sửa rồi chạy lại đến khi in `OK` và không còn file "chưa đổi gì" (trừ khi file đó thật sự đã có dấu sẵn).

## Luật
- KHÔNG sửa file nào trong `js/` hay bất kỳ chỗ nào khác: chỉ ghi đầu ra của lô này (Owns). Integrator duyệt rồi mới áp dụng vào dữ liệu.
- Tiếng Việt CÓ DẤU đầy đủ; thuật ngữ kỹ thuật giữ tiếng Anh. Không backtick, không `${`, không { } bên trong {{…}}, không chữ Hán/Nhật/Nga/Ả Rập/Thái.
- Không chạy trình duyệt, không chạy lệnh git.
- Xong: đổi dòng `Status:` đầu file thành `Status: DONE`, ghi vào Notes số mục đã làm và số mục bỏ qua (kèm lý do ngắn).

## Notes

- Đã làm 3/3 mục: `lab-thread-017__answer.txt`, `lab-gc-018__answer.txt`, `lab-gc-027__answer.txt` (chỉ thêm dấu, giữ nguyên chữ/khoảng trắng/dấu câu/markup/code). Bỏ qua: 0 mục.
- Kiểm chứng: `node scripts/readability/check.js logs/readability/out/dia-lab-01` → `OK — 3 dòng hợp lệ (dia-lab-01)`. Không sửa file `js/` nào (chỉ ghi `logs/readability/out/dia-lab-01/` + file task này).
- `node scripts/validate.js` đã chạy nhưng báo lỗi ở các file dữ liệu KHÔNG thuộc lô này / của agent khác trong worktree chung (ví dụ `q-java.js` lỗi cú pháp, `q-scenario.js` ký tự lạ, related/path/index-light cũ, `labs-incident.clean.js` chưa khai báo) — không liên quan 3 mục trên, không tự sửa vì ngoài Owns. `bash scripts/verify-staged.sh HEAD` → `verify: OK`.
- LƯU Ý cho integrator khi áp dụng — một số chữ gốc sai/thiếu chữ (không phải lỗi dấu) nên để qua được check.js (bỏ dấu bản mới phải trùng bản cũ) đã giữ đúng chữ gốc và thêm dấu theo chữ đó; integrator nên sửa luôn chữ khi áp:
  - lab-thread-017: `bao giu` (3 chỗ) viết `bao giữ` — ý định là `bao giờ` (chỗ khác trong cùng bài đã viết đúng `bao gio`); `khuyen nghich` viết `khuyến nghịch` — ý định `khuyến nghị`; `Quy tuc` viết `Quy tục` — ý định `Quy tắc`; `khoong` (chữ o đôi ở cuối Senior tip) giữ nguyên `khoong` — ý định `không`. Cụm mơ hồ giữ nguyên chữ: `man hanh` → `màn hành`, `tien thong` → `tiến thông`, `ngoai lai` → `ngoại lại`, `dung ung` → `dừng ứng`, `khoi bao` → `khởi báo`.
  - lab-gc-018: `kich thuc` viết `kích thực` — ý định `kích thước` (thiếu chữ o); `thay het bo` viết `thay hết bộ` — có thể ý định `thay thế bộ`.
  - lab-gc-027: giữ nguyên `silencio` và `rot rinh` → `rột rình` (cụm mơ hồ, có thể ý định `thầm lặng` / `rò rỉ`); `gat` viết `gặt` (“gặt Young GC”).
- Một số từ để nguyên không dấu vì vốn đã đúng chính tả không dấu (qua, sau, lan, cao, trong, ngay, tham, trung gian…), không phải bỏ sót.
