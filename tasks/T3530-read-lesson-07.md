# T3530 — Thêm sơ đồ cho bài học (lô lesson-07: lesson-jvm-012, lesson-jvm-013, lesson-jvm-014, lesson-jvm-015, lesson-jvm-016, lesson-jvm-017, lesson-jvm-018, lesson-jvm-019)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/lesson-07.json`

## Vì sao
Bài học dành cho người hổng nền tảng nhưng các bài trong lô này chưa có hình minh hoạ. Một sơ đồ đúng chỗ giúp nắm ý chính nhanh hơn nhiều. App vẽ sơ đồ SVG từ khối ~~~flow / ~~~seq (js/core/diagram.js).

## Việc cần làm
1. Đọc kỹ `docs/DIAGRAMS.md` (cú pháp, giới hạn, ví dụ).
2. Đọc từng bài: `node scripts/readability/show.js batch logs/readability/in/lesson-07.json`.
3. Mỗi bài chọn khái niệm cần hình nhất (vòng đời object/request, luồng gọi qua các tầng, cấu trúc dữ liệu, chuyển trạng thái, cây "khi nào dùng gì", trước/sau khi sửa lỗi) và vẽ ~~~flow (hoặc ~~~seq cho thông điệp theo thời gian giữa nhiều bên).
4. Đặt ngay sau dòng giải thích khái niệm đó: op `insert_after`, `old` = MỘT dòng nguyên văn của body (chép đúng từ show.js; không nằm trong khối ~~~). Sau khối sơ đồ có thể thêm 1 câu chú thích ngắn.
5. Ghi mảng JSON vào `logs/readability/out/lesson-07.json`, mỗi bài một phần tử: `{"id": "...", "field": "body", "op": "insert_after", "old": "<dòng>", "new": "~~~flow\n...\n~~~\nChú thích.", "why": "≤ 80 ký tự"}`. Bài mà sơ đồ thật sự không giúp gì thì bỏ qua (ghi lý do vào Notes).
6. Chạy `node scripts/readability/check.js logs/readability/out/lesson-07.json` đến khi in `OK`.

## Quy tắc sơ đồ (đọc kỹ docs/DIAGRAMS.md trước)
- Đúng kỹ thuật, khớp nội dung đang có; không bịa thêm dữ kiện.
- Luôn có dòng `title:`. Ưu tiên `dir: TB` (đọc trên điện thoại); chỉ dùng `dir: LR` cho chuỗi ngang tối đa 5 hộp.
- id node chỉ gồm chữ, số, `_`; nhãn ≤ 40 ký tự; 2–16 node; ≤ 32 mũi tên; ≤ 4 group; không mũi tên tự trỏ; chuỗi `a -> b -> c` không gắn nhãn (cần nhãn thì tách từng dòng).
- Nhãn tiếng Việt có dấu, ngắn gọn; thuật ngữ giữ tiếng Anh. Sơ đồ rối, khó đọc thì thà bỏ qua.
- Trong JSON, xuống dòng của sơ đồ viết là `\n`.

## Ví dụ đã duyệt (lesson-core-006, chèn sau đoạn giải thích hashCode/equals)
~~~flow
title: map.get(k): hashCode chọn bucket, equals xác nhận
dir: TB
g((get với key k)) -> b[Chỉ xét MỘT bucket]: k.hashCode() chọn
b -> e{Bucket trống?}
e -> miss1((Trả null)): có
e -> q{Node này cùng hash và equals?}: không
q -> hit((Trả value)): có
q -> more{Còn node kế tiếp?}: không
more -> q: có, xét node kế
more -> miss2((Trả null)): không
~~~
Nếu {{a.equals(b)}} nhưng hashCode khác nhau, {{get(b)}} nhìn sai bucket nên trả {{null}} dù {{a}} đã được put.

## Luật
- KHÔNG sửa file nào trong `js/` hay bất kỳ chỗ nào khác: chỉ ghi đầu ra của lô này (Owns). Integrator duyệt rồi mới áp dụng vào dữ liệu.
- Tiếng Việt CÓ DẤU đầy đủ; thuật ngữ kỹ thuật giữ tiếng Anh. Không backtick, không `${`, không { } bên trong {{…}}, không chữ Hán/Nhật/Nga/Ả Rập/Thái.
- Không chạy trình duyệt, không chạy lệnh git.
- Xong: đổi dòng `Status:` đầu file thành `Status: DONE`, ghi vào Notes số mục đã làm và số mục bỏ qua (kèm lý do ngắn).

## Notes
- Đã làm 8/8 bài, bỏ qua 0 bài: lesson-jvm-012 (vòng lặp đuổi LRU khi cache đạt maximumSize), lesson-jvm-013 (đồ thị giữ-chờ hai chiều của transfer-1/transfer-2), lesson-jvm-014 (cây GC root static tới Order đã xử lý), lesson-jvm-015 (pool hết thread rảnh rồi đầy queue và reject khi downstream chậm), lesson-jvm-016 (chuỗi A-B-C, retained của A gồm cả B, C khi chỉ mình A giữ), lesson-jvm-017 (ba dump nối tiếp bắt chu kỳ ngắt quãng), lesson-jvm-018 (nhánh không remove khiến giá trị ThreadLocal dính thread khi quay lại pool), lesson-jvm-019 (vòng đếm BLOCKED theo monitor, tìm lock nóng rồi đếm lại). Mỗi bài chèn đúng một khối ~~~flow (dir: TB, có title) ngay sau dòng giải thích khái niệm, kèm một câu chú thích.
- Kiểm tra: `node scripts/readability/check.js logs/readability/out/lesson-07.json` in `OK — 8 dòng hợp lệ`. File đầu ra là `logs/readability/out/lesson-07.json` (8 phần tử, op insert_after), không sửa file nào trong `js/`.
- `node scripts/validate.js` trên working tree báo 1 lỗi duy nhất `labs-incident.clean.js: file không được khai báo trong js/core/data-manifest.js` — file này untracked của agent khác đang làm dở trong cùng worktree (`git ls-files` rỗng), không thuộc lô này. `bash scripts/verify-staged.sh HEAD` (kiểm tra HEAD trong thư mục tạm) đã in `verify: OK`, xác nhận lỗi kia không có ở HEAD và không do lô này gây ra.
