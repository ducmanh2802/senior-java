# T3571 — Đổi sơ đồ ASCII trong đáp án thành sơ đồ SVG (lô ascii-11, 12 câu)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/ascii-11.json`

## Vì sao
Trong các đáp án này, sơ đồ vẽ bằng ký tự ASCII (┌─┐, ──>, |…|) vỡ hàng trên điện thoại và khó đọc. App đã có sơ đồ SVG: khối ~~~flow và ~~~seq (js/core/diagram.js).

## Việc cần làm
1. Đọc kỹ `docs/DIAGRAMS.md` (cú pháp, giới hạn, ví dụ).
2. Xem từng khối ASCII kèm ngữ cảnh: `node scripts/readability/show.js brief logs/readability/in/ascii-11.json` (cần thì `show.js q <id>` để xem toàn bộ đáp án và số block).
3. Mỗi câu chọn khối ASCII giá trị nhất, chuyển thành ~~~flow (luồng, kiến trúc, cây quyết định, cấu trúc dữ liệu, trạng thái) hoặc ~~~seq (thông điệp giữa nhiều bên theo thời gian). Khối là bảng, layout byte/bộ nhớ, log, cột căn thẳng… thì bỏ qua.
4. Ghi mảng JSON vào `logs/readability/out/ascii-11.json`, mỗi phần tử: `{"id": "...", "field": "a", "op": "replace_block", "block": N, "new": "~~~flow\n...\n~~~", "why": "≤ 80 ký tự"}` (N = số block mà show.js in ra). Mỗi id tối đa 1 phần tử.
5. Chạy `node scripts/readability/check.js logs/readability/out/ascii-11.json` đến khi in `OK`.

## Quy tắc sơ đồ (đọc kỹ docs/DIAGRAMS.md trước)
- Đúng kỹ thuật, khớp nội dung đang có; không bịa thêm dữ kiện.
- Luôn có dòng `title:`. Ưu tiên `dir: TB` (đọc trên điện thoại); chỉ dùng `dir: LR` cho chuỗi ngang tối đa 5 hộp.
- id node chỉ gồm chữ, số, `_`; nhãn ≤ 40 ký tự; 2–16 node; ≤ 32 mũi tên; ≤ 4 group; không mũi tên tự trỏ; chuỗi `a -> b -> c` không gắn nhãn (cần nhãn thì tách từng dòng).
- Nhãn tiếng Việt có dấu, ngắn gọn; thuật ngữ giữ tiếng Anh. Sơ đồ rối, khó đọc thì thà bỏ qua.
- Trong JSON, xuống dòng của sơ đồ viết là `\n`.
- Giữ đủ thông tin của khối ASCII (cùng node, nhánh, nhãn).

## Ví dụ đã duyệt (concurrency-003)
~~~flow
title: ThreadPoolExecutor xử lý submit(task)
dir: TB
submit[submit(task)] -> core{threads < core?}
core -> newCore[Tạo thread mới, chạy task ngay]: có
core -> offer{queue.offer ok?}: không
offer -> queued[Nằm chờ trong queue]: có
offer -> max{threads < max?}: không (đầy)
max -> extra[Tạo thread "thời vụ"]: có
max -> reject[Rejection policy]: không
~~~

## Luật
- KHÔNG sửa file nào trong `js/` hay bất kỳ chỗ nào khác: chỉ ghi đầu ra của lô này (Owns). Integrator duyệt rồi mới áp dụng vào dữ liệu.
- Tiếng Việt CÓ DẤU đầy đủ; thuật ngữ kỹ thuật giữ tiếng Anh. Không backtick, không `${`, không { } bên trong {{…}}, không chữ Hán/Nhật/Nga/Ả Rập/Thái.
- Không chạy trình duyệt, không chạy lệnh git.
- Xong: đổi dòng `Status:` đầu file thành `Status: DONE`, ghi vào Notes số mục đã làm và số mục bỏ qua (kèm lý do ngắn).

## Notes
- Đã làm 12/12 mục, bỏ qua 0 mục; ghi vào `logs/readability/out/ascii-11.json`: architecture-033 (block 2, ~~~seq Lamport clock qua P1/P2/P3, kèm note quy tắc), architecture-053 (block 1, client/DNS tới ba region primary rồi nhân bản liên region), architecture-054 (block 1, sáu phase migration kèm ba điểm đối soát), architecture-055 (block 5, Redis nóng + Kafka async + consumer ghi DB + rollup), architecture-056 (block 1, bốn tầng rate limiting kèm hạn mức chính), design-088 (block 1, state machine hóa đơn điện tử với nhánh lỗi và DLQ), scenario-038 (block 1, tách Redis A cache / Redis B session+lock), scenario-045 (block 1, luồng outbox với dedup theo event_id), scenario-046 (block 1, batch EOD chia partition có checkpoint và khóa duy nhất), scenario-057 (block 2, ~~~seq tự gọi this bỏ qua proxy), scenario-058 (block 1, ~~~seq ThreadLocal không truyền sang thread async), scenario-059 (block 1, OSIV gây N+1 ẩn khi serialize).
- Kiểm tra: `node scripts/readability/check.js logs/readability/out/ascii-11.json` → `OK — 12 dòng hợp lệ (ascii-11.json)` (mọi `why` ≤ 80 ký tự); `node scripts/check-owned.js tasks/T3571-read-ascii-11.md` → `check-owned: no js/data file owned, nothing to check`. `node scripts/validate.js` đã chạy tới cuối và còn đúng 1 lỗi không liên quan batch này: `labs-incident.clean.js: file không được khai báo trong js/core/data-manifest.js` (file `js/data` ngoài phạm vi sở hữu của task, batch chỉ ghi JSON ở `logs/` nên integrator chạy lại validate khi duyệt batch sẽ thấy lỗi này thuộc diện khác).

