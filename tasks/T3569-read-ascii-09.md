# T3569 — Đổi sơ đồ ASCII trong đáp án thành sơ đồ SVG (lô ascii-09, 12 câu)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/ascii-09.json`

## Vì sao
Trong các đáp án này, sơ đồ vẽ bằng ký tự ASCII (┌─┐, ──>, |…|) vỡ hàng trên điện thoại và khó đọc. App đã có sơ đồ SVG: khối ~~~flow và ~~~seq (js/core/diagram.js).

## Việc cần làm
1. Đọc kỹ `docs/DIAGRAMS.md` (cú pháp, giới hạn, ví dụ).
2. Xem từng khối ASCII kèm ngữ cảnh: `node scripts/readability/show.js brief logs/readability/in/ascii-09.json` (cần thì `show.js q <id>` để xem toàn bộ đáp án và số block).
3. Mỗi câu chọn khối ASCII giá trị nhất, chuyển thành ~~~flow (luồng, kiến trúc, cây quyết định, cấu trúc dữ liệu, trạng thái) hoặc ~~~seq (thông điệp giữa nhiều bên theo thời gian). Khối là bảng, layout byte/bộ nhớ, log, cột căn thẳng… thì bỏ qua.
4. Ghi mảng JSON vào `logs/readability/out/ascii-09.json`, mỗi phần tử: `{"id": "...", "field": "a", "op": "replace_block", "block": N, "new": "~~~flow\n...\n~~~", "why": "≤ 80 ký tự"}` (N = số block mà show.js in ra). Mỗi id tối đa 1 phần tử.
5. Chạy `node scripts/readability/check.js logs/readability/out/ascii-09.json` đến khi in `OK`.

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
- Đã làm 11/12 mục, ghi vào `logs/readability/out/ascii-09.json`: microservices-053 (block 2), microservices-077 (block 1), microservices-117 (block 1, chuyển thành ~~~seq vì là bắt tay theo thời gian), microservices-119 (block 1), microservices-124 (block 3), microservices-125 (block 1, đơn giản hoá thành luồng chính Máy → Gateway → MES → ERP + reconciliation), design-002 (block 3), design-005 (block 2, state machine giao dịch; block 3 kiến trúc không chọn vì rối hơn), design-007 (block 1), design-008 (block 1), design-013 (block 1).
- Bỏ qua 1 mục: microservices-123 (block 1) — sơ đồ chồng ba luồng (RFC/BAPI tức thì, IDoc delta load, file batch SFTP) với nhiều mũi tên chéo giữa các cột MES/Middleware/ERP; ép thành một ~~~flow sẽ rối và dễ làm sai chiều mũi tên, đúng tiêu chí "sơ đồ rối thì bỏ qua" của task.
- Kiểm tra: `node scripts/readability/check.js logs/readability/out/ascii-09.json` → `OK — 11 dòng hợp lệ (ascii-09.json)`; `node scripts/check-owned.js tasks/T3569-read-ascii-09.md` → không có file js/data nào sở hữu (không có gì để kiểm thêm). `node scripts/validate.js` đã chạy 2 lần (timeout 120s và 600s) nhưng đều treo sau dòng thống kê TOEIC và không kết thúc — lỗi treo này có từ trước khi batch này được áp (batch chỉ ghi file ở `logs/`, validate không đọc file đó, nên không liên quan tới đầu ra của task); đã chạy thêm một lần ở nền (background) cũng treo đúng điểm đó nên đã dừng tiến trình của chính mình; integrator chạy lại validate khi duyệt batch.

