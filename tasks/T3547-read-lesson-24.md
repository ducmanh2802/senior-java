# T3547 — Thêm sơ đồ cho bài học (lô lesson-24: lesson-testing-022, lesson-security-010, lesson-security-012, lesson-security-013, lesson-security-015, lesson-security-019, lesson-security-021, lesson-microservices-001)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/lesson-24.json`

## Vì sao
Bài học dành cho người hổng nền tảng nhưng các bài trong lô này chưa có hình minh hoạ. Một sơ đồ đúng chỗ giúp nắm ý chính nhanh hơn nhiều. App vẽ sơ đồ SVG từ khối ~~~flow / ~~~seq (js/core/diagram.js).

## Việc cần làm
1. Đọc kỹ `docs/DIAGRAMS.md` (cú pháp, giới hạn, ví dụ).
2. Đọc từng bài: `node scripts/readability/show.js batch logs/readability/in/lesson-24.json`.
3. Mỗi bài chọn khái niệm cần hình nhất (vòng đời object/request, luồng gọi qua các tầng, cấu trúc dữ liệu, chuyển trạng thái, cây "khi nào dùng gì", trước/sau khi sửa lỗi) và vẽ ~~~flow (hoặc ~~~seq cho thông điệp theo thời gian giữa nhiều bên).
4. Đặt ngay sau dòng giải thích khái niệm đó: op `insert_after`, `old` = MỘT dòng nguyên văn của body (chép đúng từ show.js; không nằm trong khối ~~~). Sau khối sơ đồ có thể thêm 1 câu chú thích ngắn.
5. Ghi mảng JSON vào `logs/readability/out/lesson-24.json`, mỗi bài một phần tử: `{"id": "...", "field": "body", "op": "insert_after", "old": "<dòng>", "new": "~~~flow\n...\n~~~\nChú thích.", "why": "≤ 80 ký tự"}`. Bài mà sơ đồ thật sự không giúp gì thì bỏ qua (ghi lý do vào Notes).
6. Chạy `node scripts/readability/check.js logs/readability/out/lesson-24.json` đến khi in `OK`.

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

Da them so do cho tat ca 8 bai trong lô lesson-24:
1. lesson-testing-022: flow tinh phi tre han voi Clock.fixed (chèn sau "- fee = daysLate * dailyRate.")
2. lesson-security-010: flow ky JWT bang HMAC-SHA256 (chèn sau buoc 6 Ghép token)
3. lesson-security-012: flow BCrypt bam mat khau voi salt va cost (chèn sau doan BCrypt: salt + cost factor)
4. lesson-security-013: flow thu tu verify JWT (chèn sau bullet aud)
5. lesson-security-015: flow JWT tu ben trong ky va kiem tra (chèn sau doan HMAC)
6. lesson-security-019: flow verify JWT voi exp, nbf, leeway (chèn sau buoc 5 iss/aud)
7. lesson-security-021: flow rehash mat khau khi dang nhap (chèn sau vi du chuoi luu)
8. lesson-microservices-001: flow transactional outbox tu DB den Kafka (chèn sau buoc 4 Commit)

check.js: OK — 8 dong hop valid. Khong bai nao bo qua.
