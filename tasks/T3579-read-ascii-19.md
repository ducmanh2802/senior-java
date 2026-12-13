# T3579 — Đổi sơ đồ ASCII trong đáp án thành sơ đồ SVG (lô ascii-19, 9 câu)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/ascii-19.json`

## Vì sao
Trong các đáp án này, sơ đồ vẽ bằng ký tự ASCII (┌─┐, ──>, |…|) vỡ hàng trên điện thoại và khó đọc. App đã có sơ đồ SVG: khối ~~~flow và ~~~seq (js/core/diagram.js).

## Việc cần làm
1. Đọc kỹ `docs/DIAGRAMS.md` (cú pháp, giới hạn, ví dụ).
2. Xem từng khối ASCII kèm ngữ cảnh: `node scripts/readability/show.js brief logs/readability/in/ascii-19.json` (cần thì `show.js q <id>` để xem toàn bộ đáp án và số block).
3. Mỗi câu chọn khối ASCII giá trị nhất, chuyển thành ~~~flow (luồng, kiến trúc, cây quyết định, cấu trúc dữ liệu, trạng thái) hoặc ~~~seq (thông điệp giữa nhiều bên theo thời gian). Khối là bảng, layout byte/bộ nhớ, log, cột căn thẳng… thì bỏ qua.
4. Ghi mảng JSON vào `logs/readability/out/ascii-19.json`, mỗi phần tử: `{"id": "...", "field": "a", "op": "replace_block", "block": N, "new": "~~~flow\n...\n~~~", "why": "≤ 80 ký tự"}` (N = số block mà show.js in ra). Mỗi id tối đa 1 phần tử.
5. Chạy `node scripts/readability/check.js logs/readability/out/ascii-19.json` đến khi in `OK`.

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

- Đã làm 6/9 mục, ghi vào `logs/readability/out/ascii-19.json`, `node scripts/readability/check.js logs/readability/out/ascii-19.json` in `OK — 6 dòng hợp lệ`:
  - `remote-061` block 1 → `~~~seq` IDOR (1001 OK, đổi ID 1002 lộ đơn của B, kèm note cách kiểm tra chủ sở hữu).
  - `remote-063` block 2 → `~~~flow` chống đơn trùng bằng idempotency key (nhánh key đã tồn tại trả kết quả cũ; transaction trừ tồn theo `qty >= 1`, rollback khi âm).
  - `frontend-017` block 1 → `~~~seq` CORS preflight OPTIONS trước GET thật.
  - `osnet-011` block 1 → `~~~flow` so sánh 3 mức RTT (TLS 1.2: 2, TLS 1.3: 1, 0-RTT: 0 cho data) kèm cảnh báo replay cho Early Data.
  - `osnet-018` block 1 → `~~~flow` L4 chọn Pod A theo 4-tuple, 3 stream gRPC dồn vào Pod A, Pod B/C/D rảnh.
  - `osnet-036` block 1 → `~~~flow` hai nhánh không TFO (chờ 1 RTT mới gửi GET) và có TFO cookie (SYN kèm cookie và GET).
- Bỏ qua 3/9 mục:
  - `frontend-014`: cả 2 block là code Vue (template Card/slot và DataTable scoped slot); đổi thành sơ đồ sẽ mất code người học cần đọc.
  - `frontend-015`: cả 2 block là code Vue (Suspense và Teleport); lý do tương tự frontend-014.
  - `frontend-025` block 5: cây thư mục i18n dạng layout text, đọc tốt nguyên trạng và chú thích load ngay/lazy nằm ngay trên từng dòng; vẽ flow cây thư mục không tăng giá trị.
- Mọi nhãn node/mũi tên ≤ 40 ký tự, nhãn seq ≤ 60 ký tự, `why` ≤ 80 ký tự; không sửa file nào trong `js/`.
- `node scripts/check-owned.js tasks/T3579-read-ascii-19.md` in `check-owned: no js/data file owned, nothing to check` (lô này không sở hữu file js/data).
- `node scripts/validate.js` (chạy nền ~7 phút) còn lỗi sẵn trong worktree chung, không liên quan lô này: `q-banking.js: banking-141.a` sơ đồ flow sai cú pháp và các index sinh sẵn (`index-light.js`, `related-index.js`, `search-index.js`) đã cũ do agent khác đang sửa dữ liệu dở. Lô ascii-19 chưa áp vào `js/` nên không tạo thêm lỗi validate nào; cổng kiểm tra của task là `check.js` ở trên đã OK.
