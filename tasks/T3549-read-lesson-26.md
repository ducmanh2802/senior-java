# T3549 — Thêm sơ đồ cho bài học (lô lesson-26: lesson-microservices-019, lesson-microservices-020, lesson-microservices-021, lesson-microservices-022, lesson-microservices-025, lesson-microservices-026, lesson-microservices-027, lesson-microservices-028)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/lesson-26.json`

## Vì sao
Bài học dành cho người hổng nền tảng nhưng các bài trong lô này chưa có hình minh hoạ. Một sơ đồ đúng chỗ giúp nắm ý chính nhanh hơn nhiều. App vẽ sơ đồ SVG từ khối ~~~flow / ~~~seq (js/core/diagram.js).

## Việc cần làm
1. Đọc kỹ `docs/DIAGRAMS.md` (cú pháp, giới hạn, ví dụ).
2. Đọc từng bài: `node scripts/readability/show.js batch logs/readability/in/lesson-26.json`.
3. Mỗi bài chọn khái niệm cần hình nhất (vòng đời object/request, luồng gọi qua các tầng, cấu trúc dữ liệu, chuyển trạng thái, cây "khi nào dùng gì", trước/sau khi sửa lỗi) và vẽ ~~~flow (hoặc ~~~seq cho thông điệp theo thời gian giữa nhiều bên).
4. Đặt ngay sau dòng giải thích khái niệm đó: op `insert_after`, `old` = MỘT dòng nguyên văn của body (chép đúng từ show.js; không nằm trong khối ~~~). Sau khối sơ đồ có thể thêm 1 câu chú thích ngắn.
5. Ghi mảng JSON vào `logs/readability/out/lesson-26.json`, mỗi bài một phần tử: `{"id": "...", "field": "body", "op": "insert_after", "old": "<dòng>", "new": "~~~flow\n...\n~~~\nChú thích.", "why": "≤ 80 ký tự"}`. Bài mà sơ đồ thật sự không giúp gì thì bỏ qua (ghi lý do vào Notes).
6. Chạy `node scripts/readability/check.js logs/readability/out/lesson-26.json` đến khi in `OK`.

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
Đã làm 8 mục, mỗi bài một phần tử (sơ đồ ~~~flow sau dòng giải thích khái niệm, op insert_after, old là 1 dòng nguyên văn của body, không nằm trong khối ~~~):
- lesson-microservices-019: luồng outbox -> relay -> Kafka -> consumer dedup theo event id (sau đoạn giải thích at-least-once/idempotent)
- lesson-microservices-020: luồng message -> transaction database -> inbox dedup (unique constraint) -> version -> commit offset (sau "Bảng inbox có unique key...")
- lesson-microservices-021: luồng trạng thái hiện tại + sự kiện -> quyết định chuyển hợp lệ hay từ chối (sau "Mọi chuyển khác...")
- lesson-microservices-022: task -> timer start -> kiểm tra quá SLA -> escalate hoặc tiếp tục (sau "1. Khi task được gán...")
- lesson-microservices-025: trạng thái closed/open/half-open và hành vi probe (sau đoạn Half-open storm)
- lesson-microservices-026: luồng request -> tra store theo idempotency key -> trạng thái in-flight/completed/mismatch (sau "Vấn đề: hai request cùng key...")
- lesson-microservices-027: luồng cửa sổ -> loại kết quả cũ (evict) -> tính tỉ lệ -> mở hoặc đóng (sau "2. **Loại kết quả cũ (evict):**...")
- lesson-microservices-028: máy trạng thái của idempotency key (chưa có/in-flight/completed/mismatch) (sau "1. Client sinh key = UUID...")

Không mục nào bị bỏ qua (8/8 bài có sơ đồ hữu ích).
`node scripts/readability/check.js logs/readability/out/lesson-26.json` -> OK (8 dòng hợp lệ).
Lưu ý: `node scripts/validate.js` hiện lỗi do các file ngoài phạm vi task (js/data/labs-incident.clean.js chưa khai báo trong js/core/data-manifest.js, related-index.js/search-index.js lỗi "đã cũ") — đã tồn tại từ trước, không sửa vì task chỉ sở hữu logs/readability/out/lesson-26.json.