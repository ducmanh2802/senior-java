# T3525 — Thêm sơ đồ cho bài học (lô lesson-02: lesson-collections-011, lesson-collections-012, lesson-collections-013, lesson-collections-014, lesson-collections-015, lesson-collections-016, lesson-collections-017, lesson-collections-018)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/lesson-02.json`

## Vì sao
Bài học dành cho người hổng nền tảng nhưng các bài trong lô này chưa có hình minh hoạ. Một sơ đồ đúng chỗ giúp nắm ý chính nhanh hơn nhiều. App vẽ sơ đồ SVG từ khối ~~~flow / ~~~seq (js/core/diagram.js).

## Việc cần làm
1. Đọc kỹ `docs/DIAGRAMS.md` (cú pháp, giới hạn, ví dụ).
2. Đọc từng bài: `node scripts/readability/show.js batch logs/readability/in/lesson-02.json`.
3. Mỗi bài chọn khái niệm cần hình nhất (vòng đời object/request, luồng gọi qua các tầng, cấu trúc dữ liệu, chuyển trạng thái, cây "khi nào dùng gì", trước/sau khi sửa lỗi) và vẽ ~~~flow (hoặc ~~~seq cho thông điệp theo thời gian giữa nhiều bên).
4. Đặt ngay sau dòng giải thích khái niệm đó: op `insert_after`, `old` = MỘT dòng nguyên văn của body (chép đúng từ show.js; không nằm trong khối ~~~). Sau khối sơ đồ có thể thêm 1 câu chú thích ngắn.
5. Ghi mảng JSON vào `logs/readability/out/lesson-02.json`, mỗi bài một phần tử: `{"id": "...", "field": "body", "op": "insert_after", "old": "<dòng>", "new": "~~~flow\n...\n~~~\nChú thích.", "why": "≤ 80 ký tự"}`. Bài mà sơ đồ thật sự không giúp gì thì bỏ qua (ghi lý do vào Notes).
6. Chạy `node scripts/readability/check.js logs/readability/out/lesson-02.json` đến khi in `OK`.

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
- Đã làm 8/8 mục (lesson-collections-011..018), bỏ qua 0 mục. Mỗi bài một sơ đồ mới, tránh trùng với sơ đồ đã có sẵn trong body: 011 tìm khe trống bằng floorEntry + tailMap (flow), 012 cơ chế modCount/expectedModCount (flow), 013 cây quyết định chọn HashMap/TreeMap/ConcurrentSkipListMap (flow), 014 hai luồng cùng sửa ArrayList (seq), 015 bẫy comparator trả 0 ghi đè im lặng (flow), 016 duyệt thuận + remove(i) bỏ sót phần tử (flow), 017 headMap(cutoff).clear() xoá thật trên cây gốc (flow), 018 xoá phần tử cuối không còn next() để báo lỗi (flow).
- Bản out của lần chạy trước chọn sơ đồ trùng gần như nguyên văn với sơ đồ sẵn có trong bài (floorEntry, ListIterator.set, kiểm tra modCount trong next()...) nên đã thay toàn bộ bằng các khái niệm trên.
- Output: logs/readability/out/lesson-02.json (8 dòng: {id, field: "body", op: "insert_after", old, new, why}); kiểm tra: node scripts/readability/check.js logs/readability/out/lesson-02.json → OK — 8 dòng hợp lệ. node scripts/check-owned.js tasks/T3525-read-lesson-02.md → OK (không có file js/data sở hữu).
- node scripts/validate.js bị kill/timeout lặp lại trong môi trường chạy này (3 lần, máy quá tải) nên chưa lấy được kết quả toàn repo; task này không sửa file js/ nào (chỉ ghi logs/readability/out/lesson-02.json và file task) nên integrator chạy validate lại khi duyệt/áp dụng.
