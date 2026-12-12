# T3548 — Thêm sơ đồ cho bài học (lô lesson-25: lesson-microservices-002, lesson-microservices-004, lesson-microservices-005, lesson-microservices-006, lesson-microservices-007, lesson-microservices-013, lesson-microservices-016, lesson-microservices-017)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/lesson-25.json`

## Vì sao
Bài học dành cho người hổng nền tảng nhưng các bài trong lô này chưa có hình minh hoạ. Một sơ đồ đúng chỗ giúp nắm ý chính nhanh hơn nhiều. App vẽ sơ đồ SVG từ khối ~~~flow / ~~~seq (js/core/diagram.js).

## Việc cần làm
1. Đọc kỹ `docs/DIAGRAMS.md` (cú pháp, giới hạn, ví dụ).
2. Đọc từng bài: `node scripts/readability/show.js batch logs/readability/in/lesson-25.json`.
3. Mỗi bài chọn khái niệm cần hình nhất (vòng đời object/request, luồng gọi qua các tầng, cấu trúc dữ liệu, chuyển trạng thái, cây "khi nào dùng gì", trước/sau khi sửa lỗi) và vẽ ~~~flow (hoặc ~~~seq cho thông điệp theo thời gian giữa nhiều bên).
4. Đặt ngay sau dòng giải thích khái niệm đó: op `insert_after`, `old` = MỘT dòng nguyên văn của body (chép đúng từ show.js; không nằm trong khối ~~~). Sau khối sơ đồ có thể thêm 1 câu chú thích ngắn.
5. Ghi mảng JSON vào `logs/readability/out/lesson-25.json`, mỗi bài một phần tử: `{"id": "...", "field": "body", "op": "insert_after", "old": "<dòng>", "new": "~~~flow\n...\n~~~\nChú thích.", "why": "≤ 80 ký tự"}`. Bài mà sơ đồ thật sự không giúp gì thì bỏ qua (ghi lý do vào Notes).
6. Chạy `node scripts/readability/check.js logs/readability/out/lesson-25.json` đến khi in `OK`.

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

- Đã làm 8/8 bài, bỏ qua 0 bài. File đầu ra: `logs/readability/out/lesson-25.json` (8 dòng `insert_after` trên `body`).
  - lesson-microservices-002: ~~~flow luồng consumer idempotent (INSERT inbox, rẽ nhánh duplicate/version cũ, commit DB trước offset).
  - lesson-microservices-004: ~~~flow retry có ngân sách (transient chờ backoff lặp lại, permanent thẳng vào DLQ).
  - lesson-microservices-005: ~~~seq trace context qua HTTP (header) và thread pool (capture/set/clear), vì ThreadLocal đứt ở cả hai ranh giới.
  - lesson-microservices-006: ~~~flow máy trạng thái idempotency key (so hash trước, rồi rẽ theo PENDING/COMPLETED/FAILED/TTL-phantom).
  - lesson-microservices-007: ~~~flow xoá từng id DB → blob → notify, lỗi giữa chừng ghi ledger, tổng hợp 200/207, reconcile chỉ chạy bước thiếu.
  - lesson-microservices-013: ~~~flow bulkhead tách permit theo từng dependency (Auth/Payment/LLM), hết permit thì fast reject.
  - lesson-microservices-016: ~~~flow vòng đời CLOSED → OPEN → HALF_OPEN theo tỉ lệ lỗi trên cửa sổ; chú thích nêu rõ khác biệt với Resilience4j ở HALF_OPEN.
  - lesson-microservices-017: ~~~flow execute tra breaker theo tên trong registry, OPEN thì fallback đúng dependency đó, dependency khác vẫn chạy.
- Kiểm tra: `node scripts/readability/check.js logs/readability/out/lesson-25.json` → `OK — 8 dòng hợp lệ`. `node scripts/check-owned.js tasks/T3548-read-lesson-25.md` → `check-owned: no js/data file owned, nothing to check`.
- `node scripts/validate.js` còn 1 lỗi không liên quan tới lô này và có từ trước khi task chạy: `labs-incident.clean.js: file không được khai báo trong js/core/data-manifest.js` (file lạc trong `js/data/`, không phải file task sở hữu; task cấm sửa `js/` nên không tự xử lý — integrator xem xét xoá file lạc hoặc khai báo trong manifest). Ngoài lỗi đó validate không báo lỗi nào ở các bài trong lô (đề xuất này chỉ nằm ở `logs/`, chờ integrator áp vào dữ liệu).
