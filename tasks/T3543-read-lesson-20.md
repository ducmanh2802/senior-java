# T3543 — Thêm sơ đồ cho bài học (lô lesson-20: lesson-sql-010, lesson-sql-011, lesson-sql-012, lesson-sql-022, lesson-sql-023, lesson-api-001, lesson-api-002, lesson-api-003)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/lesson-20.json`

## Vì sao
Bài học dành cho người hổng nền tảng nhưng các bài trong lô này chưa có hình minh hoạ. Một sơ đồ đúng chỗ giúp nắm ý chính nhanh hơn nhiều. App vẽ sơ đồ SVG từ khối ~~~flow / ~~~seq (js/core/diagram.js).

## Việc cần làm
1. Đọc kỹ `docs/DIAGRAMS.md` (cú pháp, giới hạn, ví dụ).
2. Đọc từng bài: `node scripts/readability/show.js batch logs/readability/in/lesson-20.json`.
3. Mỗi bài chọn khái niệm cần hình nhất (vòng đời object/request, luồng gọi qua các tầng, cấu trúc dữ liệu, chuyển trạng thái, cây "khi nào dùng gì", trước/sau khi sửa lỗi) và vẽ ~~~flow (hoặc ~~~seq cho thông điệp theo thời gian giữa nhiều bên).
4. Đặt ngay sau dòng giải thích khái niệm đó: op `insert_after`, `old` = MỘT dòng nguyên văn của body (chép đúng từ show.js; không nằm trong khối ~~~). Sau khối sơ đồ có thể thêm 1 câu chú thích ngắn.
5. Ghi mảng JSON vào `logs/readability/out/lesson-20.json`, mỗi bài một phần tử: `{"id": "...", "field": "body", "op": "insert_after", "old": "<dòng>", "new": "~~~flow\n...\n~~~\nChú thích.", "why": "≤ 80 ký tự"}`. Bài mà sơ đồ thật sự không giúp gì thì bỏ qua (ghi lý do vào Notes).
6. Chạy `node scripts/readability/check.js logs/readability/out/lesson-20.json` đến khi in `OK`.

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
- Đã làm 8/8 bài, bỏ qua 0 bài: mỗi bài một sơ đồ insert_after trong `logs/readability/out/lesson-20.json` (6 ~~~flow, 2 ~~~seq).
  - lesson-sql-010: cây quyết định chọn thuật toán join (Nested Loop / Merge / Hash) theo dấu = và kích thước.
  - lesson-sql-011: luồng keyset pagination từ cursor qua Index B-tree, vòng lại ở trang sau.
  - lesson-sql-012: cây chọn Seq Scan / Index Scan / Bitmap Scan theo selectivity.
  - lesson-sql-022: ~~~seq timeline deadlock T1/T2 khóa ngược nhau, Database abort victim lỗi 40P01.
  - lesson-sql-023: cây chọn propagation REQUIRED / REQUIRES_NEW / NESTED theo mức độc lập với transaction cha.
  - lesson-api-001: cấu trúc HTTP message từ dòng đầu, header, dòng trống tới body và cách biết độ dài body.
  - lesson-api-002: cây quyết định mã lỗi 404 / 405 (+Allow) / 400-422 theo từng tầng kiểm tra.
  - lesson-api-003: ~~~seq retry cùng Idempotency-Key: response mất, gửi lại, server trả kết quả đã lưu không chạy lại nghiệp vụ.
- `node scripts/readability/check.js logs/readability/out/lesson-20.json` → `OK — 8 dòng hợp lệ`. Dòng `old` được trích nguyên văn theo từng dòng body (kiểm tra khớp đúng 1 lần trước khi ghi).
- `node scripts/validate.js` còn báo lỗi có sẵn không liên quan lô này (file stray `js/data/labs-incident.clean.js` chưa khai báo trong data-manifest, và related-index/search-index cũ do thay đổi của agent khác trong worktree); proposals của lô này nằm ngoài phạm vi validate và không sửa file js/ nào.

