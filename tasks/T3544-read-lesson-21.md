# T3544 — Thêm sơ đồ cho bài học (lô lesson-21: lesson-api-004, lesson-api-005, lesson-api-011, lesson-api-012, lesson-api-013, lesson-api-014, lesson-api-015, lesson-api-016)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/lesson-21.json`

## Vì sao
Bài học dành cho người hổng nền tảng nhưng các bài trong lô này chưa có hình minh hoạ. Một sơ đồ đúng chỗ giúp nắm ý chính nhanh hơn nhiều. App vẽ sơ đồ SVG từ khối ~~~flow / ~~~seq (js/core/diagram.js).

## Việc cần làm
1. Đọc kỹ `docs/DIAGRAMS.md` (cú pháp, giới hạn, ví dụ).
2. Đọc từng bài: `node scripts/readability/show.js batch logs/readability/in/lesson-21.json`.
3. Mỗi bài chọn khái niệm cần hình nhất (vòng đời object/request, luồng gọi qua các tầng, cấu trúc dữ liệu, chuyển trạng thái, cây "khi nào dùng gì", trước/sau khi sửa lỗi) và vẽ ~~~flow (hoặc ~~~seq cho thông điệp theo thời gian giữa nhiều bên).
4. Đặt ngay sau dòng giải thích khái niệm đó: op `insert_after`, `old` = MỘT dòng nguyên văn của body (chép đúng từ show.js; không nằm trong khối ~~~). Sau khối sơ đồ có thể thêm 1 câu chú thích ngắn.
5. Ghi mảng JSON vào `logs/readability/out/lesson-21.json`, mỗi bài một phần tử: `{"id": "...", "field": "body", "op": "insert_after", "old": "<dòng>", "new": "~~~flow\n...\n~~~\nChú thích.", "why": "≤ 80 ký tự"}`. Bài mà sơ đồ thật sự không giúp gì thì bỏ qua (ghi lý do vào Notes).
6. Chạy `node scripts/readability/check.js logs/readability/out/lesson-21.json` đến khi in `OK`.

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
- Đã làm 8/8 bài (lesson-api-004, lesson-api-005, lesson-api-011, lesson-api-012, lesson-api-013, lesson-api-014, lesson-api-015, lesson-api-016), mỗi bài một sơ đồ `~~~flow` (dir: TB) chèn `insert_after` đúng sau dòng nguyên văn của body; bỏ qua 0 bài.
- Các sơ đồ (mỗi bài một `~~~flow`, `dir: TB`): client retry cùng key xử lý 3 phản hồi (200/201, 409 chờ, 422 body khác) (004); chèn bản ghi X giữa hai trang, offset trùng còn cursor không trùng/sót (005); tryAcquire đủ token trừ và cho qua, thiếu thì giữ token lẻ (011); vòng đời Idempotency-Key ở server: IN_PROGRESS rồi DONE, 409 khi đang chạy, 422 khi body khác, job đối soát khi crash (012); năm bước xử lý request với token bucket (nạp token, cập nhật mốc, quyết định, trừ hoặc từ chối 429) (013); trang sau cursor query theo mốc (createdAt, id) với index (014); mỗi clientId một bucket riêng rồi quyết định đủ token (015); sinh cursor Base64 URL-safe, validate khi decode (016).
- `node scripts/readability/check.js logs/readability/out/lesson-21.json` → OK (8 dòng hợp lệ). `node scripts/check-owned.js tasks/T3544-read-lesson-21.md` → OK (no js/data file owned).
- `node scripts/validate.js` còn đúng 1 lỗi có từ trước của worktree dùng chung, không thuộc lô này: `labs-incident.clean.js` chưa được khai báo trong `js/core/data-manifest.js` (file integrator sở hữu; task này không sửa file js/ nào).
