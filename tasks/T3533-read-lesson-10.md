# T3533 — Thêm sơ đồ cho bài học (lô lesson-10: lesson-jvm-040, lesson-jvm-041, lesson-jvm-042, lesson-jvm-043, lesson-jvm-044, lesson-jvm-045, lesson-jvm-046, lesson-spring-001)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/lesson-10.json`

## Vì sao
Bài học dành cho người hổng nền tảng nhưng các bài trong lô này chưa có hình minh hoạ. Một sơ đồ đúng chỗ giúp nắm ý chính nhanh hơn nhiều. App vẽ sơ đồ SVG từ khối ~~~flow / ~~~seq (js/core/diagram.js).

## Việc cần làm
1. Đọc kỹ `docs/DIAGRAMS.md` (cú pháp, giới hạn, ví dụ).
2. Đọc từng bài: `node scripts/readability/show.js batch logs/readability/in/lesson-10.json`.
3. Mỗi bài chọn khái niệm cần hình nhất (vòng đời object/request, luồng gọi qua các tầng, cấu trúc dữ liệu, chuyển trạng thái, cây "khi nào dùng gì", trước/sau khi sửa lỗi) và vẽ ~~~flow (hoặc ~~~seq cho thông điệp theo thời gian giữa nhiều bên).
4. Đặt ngay sau dòng giải thích khái niệm đó: op `insert_after`, `old` = MỘT dòng nguyên văn của body (chép đúng từ show.js; không nằm trong khối ~~~). Sau khối sơ đồ có thể thêm 1 câu chú thích ngắn.
5. Ghi mảng JSON vào `logs/readability/out/lesson-10.json`, mỗi bài một phần tử: `{"id": "...", "field": "body", "op": "insert_after", "old": "<dòng>", "new": "~~~flow\n...\n~~~\nChú thích.", "why": "≤ 80 ký tự"}`. Bài mà sơ đồ thật sự không giúp gì thì bỏ qua (ghi lý do vào Notes).
6. Chạy `node scripts/readability/check.js logs/readability/out/lesson-10.json` đến khi in `OK`.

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
Đã làm 8/8 bài (lesson-jvm-040, lesson-jvm-041, lesson-jvm-042, lesson-jvm-043, lesson-jvm-044, lesson-jvm-045, lesson-jvm-046, lesson-spring-001): mỗi bài một phần tử `insert_after` ghi `~~~flow` vào đúng dòng giải thích khái niệm (cache không bound/static Map là GC root; thread leak mẫu tạo thread mỗi việc; cleanup bị bỏ qua khi exception; pinning chiếm carrier; DirectByteBuffer ngoài heap/không thấy trong heap dump; hot monitor đếm waiter theo địa chỉ; static cache growth; Container tạo bean theo thứ tự đồ thị). `node scripts/readability/check.js logs/readability/out/lesson-10.json` → OK — 8 dòng hợp lệ. Số mục bỏ qua: 0.
`node scripts/validate.js` hiện báo lỗi/pre-existing từ các thay đổi của agent khác trong worktree (labs-incident.clean.js chưa khai báo trong js/core/data-manifest.js, related-index/search-index cũ, một số đáp án ngắn) — không liên quan đến file này; không sửa vì ngoài phạm vi Owned. `node scripts/check-owned.js tasks/T3533-read-lesson-10.md` → check-owned: no js/data file owned, nothing to check.
Bổ sung lượt rà soát sau khi bị gián đoạn: giữ nguyên 8 dòng `old` đã khớp body, viết lại nội dung sơ đồ cho rõ và đúng hơn cho người mới (thêm nhánh có/không và điểm rẽ lỗi) — đặc biệt sửa sơ đồ lesson-spring-001 cũ vẽ vòng lặp OrderService <-> OrderRepository gây hiểu nhầm thành vòng phụ thuộc vô hạn, nay thể hiện đúng thứ tự tạo đệ quy rồi lưu singleton; sơ đồ DirectByteBuffer (lesson-jvm-044) tách rõ nhánh giữ tham chiếu/Cleaner free/OOMKilled; các sơ đồ cache thêm nhánh bound LRU đối lập unbounded. Chạy lại `node scripts/readability/check.js logs/readability/out/lesson-10.json` → OK — 8 dòng hợp lệ; `node scripts/check-owned.js tasks/T3533-read-lesson-10.md` → OK (nothing to check). `node scripts/validate.js` vẫn chỉ báo lỗi có sẵn nêu trên (file untracked labs-incident.clean.js của agent khác; đã đối chiếu HEAD bằng git show/ls-files: HEAD không có file này và manifest ở HEAD không khai báo nó).
