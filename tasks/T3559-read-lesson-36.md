# T3559 — Thêm sơ đồ cho bài học (lô lesson-36: lesson-claude-018, lesson-claude-020, lesson-autotest-007, lesson-autotest-010, lesson-frontend-001, lesson-frontend-002, lesson-frontend-003, lesson-frontend-004)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/lesson-36.json`

## Vì sao
Bài học dành cho người hổng nền tảng nhưng các bài trong lô này chưa có hình minh hoạ. Một sơ đồ đúng chỗ giúp nắm ý chính nhanh hơn nhiều. App vẽ sơ đồ SVG từ khối ~~~flow / ~~~seq (js/core/diagram.js).

## Việc cần làm
1. Đọc kỹ `docs/DIAGRAMS.md` (cú pháp, giới hạn, ví dụ).
2. Đọc từng bài: `node scripts/readability/show.js batch logs/readability/in/lesson-36.json`.
3. Mỗi bài chọn khái niệm cần hình nhất (vòng đời object/request, luồng gọi qua các tầng, cấu trúc dữ liệu, chuyển trạng thái, cây "khi nào dùng gì", trước/sau khi sửa lỗi) và vẽ ~~~flow (hoặc ~~~seq cho thông điệp theo thời gian giữa nhiều bên).
4. Đặt ngay sau dòng giải thích khái niệm đó: op `insert_after`, `old` = MỘT dòng nguyên văn của body (chép đúng từ show.js; không nằm trong khối ~~~). Sau khối sơ đồ có thể thêm 1 câu chú thích ngắn.
5. Ghi mảng JSON vào `logs/readability/out/lesson-36.json`, mỗi bài một phần tử: `{"id": "...", "field": "body", "op": "insert_after", "old": "<dòng>", "new": "~~~flow\n...\n~~~\nChú thích.", "why": "≤ 80 ký tự"}`. Bài mà sơ đồ thật sự không giúp gì thì bỏ qua (ghi lý do vào Notes).
6. Chạy `node scripts/readability/check.js logs/readability/out/lesson-36.json` đến khi in `OK`.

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

- Đã làm 8/8 bài, bỏ qua 0 bài: `logs/readability/out/lesson-36.json` gồm 8 mục `insert_after` (mỗi bài một sơ đồ `~~~flow`, riêng lesson-frontend-003 dùng `~~~seq` cho luồng preflight CORS theo thời gian).
- Vị trí chèn: 018 sau đoạn gitleaks (hai cửa chặn secret); 020 sau Tóm tắt (vòng lặp demo → chuẩn chung → đo lường); autotest-007 sau tiêu đề "Cucumber chạy thế nào" (rẽ nhánh undefined/ambiguous); autotest-010 sau đoạn giới thiệu LPT (vòng lặp gán vào shard nhẹ nhất); frontend-001 sau đoạn type guard (thu hẹp union theo typeof); frontend-002 sau đoạn layout lồng nhau (layout gốc → dashboard → page settings); frontend-003 sau đoạn CORS (OPTIONS preflight → GET thật); frontend-004 sau đoạn trạng thái pending/done/error (ba trạng thái form onboarding Stripe).
- Kiểm tra: `node scripts/readability/check.js logs/readability/out/lesson-36.json` in `OK — 8 dòng hợp lệ`. Không sửa file nào trong `js/`.
- `node scripts/validate.js` (chạy đủ một lần) báo đúng 1 lỗi có sẵn, không liên quan lô này: `labs-incident.clean.js: file không được khai báo trong js/core/data-manifest.js` — file đó đang untracked (`??`) của agent khác trong worktree dùng chung, ngoài quyền sở hữu của task này nên không sửa.
