# T3539 — Thêm sơ đồ cho bài học (lô lesson-16: lesson-jpa-026, lesson-jpa-027, lesson-jpa-028, lesson-jpa-029, lesson-jpa-030, lesson-jpa-031, lesson-jpa-032, lesson-jpa-033)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/lesson-16.json`

## Vì sao
Bài học dành cho người hổng nền tảng nhưng các bài trong lô này chưa có hình minh hoạ. Một sơ đồ đúng chỗ giúp nắm ý chính nhanh hơn nhiều. App vẽ sơ đồ SVG từ khối ~~~flow / ~~~seq (js/core/diagram.js).

## Việc cần làm
1. Đọc kỹ `docs/DIAGRAMS.md` (cú pháp, giới hạn, ví dụ).
2. Đọc từng bài: `node scripts/readability/show.js batch logs/readability/in/lesson-16.json`.
3. Mỗi bài chọn khái niệm cần hình nhất (vòng đời object/request, luồng gọi qua các tầng, cấu trúc dữ liệu, chuyển trạng thái, cây "khi nào dùng gì", trước/sau khi sửa lỗi) và vẽ ~~~flow (hoặc ~~~seq cho thông điệp theo thời gian giữa nhiều bên).
4. Đặt ngay sau dòng giải thích khái niệm đó: op `insert_after`, `old` = MỘT dòng nguyên văn của body (chép đúng từ show.js; không nằm trong khối ~~~). Sau khối sơ đồ có thể thêm 1 câu chú thích ngắn.
5. Ghi mảng JSON vào `logs/readability/out/lesson-16.json`, mỗi bài một phần tử: `{"id": "...", "field": "body", "op": "insert_after", "old": "<dòng>", "new": "~~~flow\n...\n~~~\nChú thích.", "why": "≤ 80 ký tự"}`. Bài mà sơ đồ thật sự không giúp gì thì bỏ qua (ghi lý do vào Notes).
6. Chạy `node scripts/readability/check.js logs/readability/out/lesson-16.json` đến khi in `OK`.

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

Đã thêm sơ đồ ~~~flow cho 8/8 bài lô lesson-16 (lesson-jpa-026, 027, 028, 029, 030, 031, 032, 033), chèn vào field body qua op insert_after ngay sau dòng giải thích khái niệm tương ứng:
- 026: conflict hai request cùng version 5 (sau "### Cơ chế từng bước")
- 027: REQUIRED dùng chung context vs REQUIRES_NEW mở context mới (sau "### Vì sao entity outer thành \"cũ\" trong REQUIRES_NEW")
- 028: hai transaction sửa dòng con khác nhau, @Version cha không theo dõi (sau "### Bất biến trên nhiều dòng: @Version cha không cứu")
- 029: StatelessSession không persistence context, INSERT ngay xuống DB (sau "### Khi nào dùng StatelessSession")
- 030: OPTIMISTIC_FORCE_INCREMENT ép tăng version khi flush (sau "### So sánh nhanh")
- 031: dirty checking flush so sánh với snapshot (sau "4. clear → xoá identity map và snapshot.")
- 032: conflict version và luồng retry (sau "### Ví dụ đời thực")
- 033: collection dirty checking flush so sánh snapshot (sau "4. **Sau flush**: cập nhật snapshot collection = collection hiện tại.")

Mỗi sơ đồ có title, dir: TB, id nodes chỉ chữ/số/_ (không deklarasi trùng), nhãn ≤ 40 ký tự, 6–9 nút, 6–8 mũi tên, không mũi tên tự trỏ, không backtick/${. check.js: OK — 8 dòng hợp lệ. validate.js: lỗi còn lại nằm trong các file không do task này sở hữu (q-java.js, bugs.js, lessons-*.js, path.js, index-light.js…), không chạm vào. Số mục bỏ qua: 0.
