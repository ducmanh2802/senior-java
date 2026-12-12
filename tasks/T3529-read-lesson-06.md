# T3529 — Thêm sơ đồ cho bài học (lô lesson-06: lesson-jvm-001, lesson-jvm-002, lesson-jvm-003, lesson-jvm-005, lesson-jvm-008, lesson-jvm-009, lesson-jvm-010, lesson-jvm-011)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/lesson-06.json`

## Vì sao
Bài học dành cho người hổng nền tảng nhưng các bài trong lô này chưa có hình minh hoạ. Một sơ đồ đúng chỗ giúp nắm ý chính nhanh hơn nhiều. App vẽ sơ đồ SVG từ khối ~~~flow / ~~~seq (js/core/diagram.js).

## Việc cần làm
1. Đọc kỹ `docs/DIAGRAMS.md` (cú pháp, giới hạn, ví dụ).
2. Đọc từng bài: `node scripts/readability/show.js batch logs/readability/in/lesson-06.json`.
3. Mỗi bài chọn khái niệm cần hình nhất (vòng đời object/request, luồng gọi qua các tầng, cấu trúc dữ liệu, chuyển trạng thái, cây "khi nào dùng gì", trước/sau khi sửa lỗi) và vẽ ~~~flow (hoặc ~~~seq cho thông điệp theo thời gian giữa nhiều bên).
4. Đặt ngay sau dòng giải thích khái niệm đó: op `insert_after`, `old` = MỘT dòng nguyên văn của body (chép đúng từ show.js; không nằm trong khối ~~~). Sau khối sơ đồ có thể thêm 1 câu chú thích ngắn.
5. Ghi mảng JSON vào `logs/readability/out/lesson-06.json`, mỗi bài một phần tử: `{"id": "...", "field": "body", "op": "insert_after", "old": "<dòng>", "new": "~~~flow\n...\n~~~\nChú thích.", "why": "≤ 80 ký tự"}`. Bài mà sơ đồ thật sự không giúp gì thì bỏ qua (ghi lý do vào Notes).
6. Chạy `node scripts/readability/check.js logs/readability/out/lesson-06.json` đến khi in `OK`.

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

- Đã làm: 8/8 bài trong `logs/readability/out/lesson-06.json` (lesson-jvm-001, 002, 003, 005, 008, 009, 010, 011), mỗi bài một khối `~~~flow` (riêng lesson-jvm-010 dùng `~~~seq` cho parent delegation theo thời gian), đặt ngay sau dòng giải thích khái niệm tương ứng, kèm một câu chú thích.
- Bỏ qua: 0 bài.
- File đầu ra đã có sẵn một bản dở dang từ lần chạy trước; đã giữ cấu trúc mảng 8 mục nhưng viết lại các sơ đồ bị lỗi/chưa chuẩn: sửa cú pháp decision node `{{...}}` thành `{...}` (lesson-jvm-003, lesson-jvm-011), rút nhãn vượt 40 ký tự (lesson-jvm-008, lesson-jvm-009), thay `old` không tồn tại ở lesson-jvm-003 (dòng bảng class loader của lesson-jvm-010) bằng dòng giải thích ba pha nạp class, và sửa chiều logic của sơ đồ reference ở lesson-jvm-001 cùng sơ đồ tri-color ở lesson-jvm-002.
- Kiểm chứng: `node scripts/readability/check.js logs/readability/out/lesson-06.json` in `OK — 8 dòng hợp lệ (lesson-06.json)`; `node scripts/check-owned.js tasks/T3529-read-lesson-06.md` in `check-owned: no js/data file owned, nothing to check`.
- `node scripts/validate.js` vẫn còn 1 lỗi ngoài phạm vi sở hữu của task này, có sẵn trên worktree dùng chung: `labs-incident.clean.js: file không được khai báo trong js/core/data-manifest.js`. File này không thuộc Owns của T3529 nên không sửa; `check.js` của lô này đã OK.
