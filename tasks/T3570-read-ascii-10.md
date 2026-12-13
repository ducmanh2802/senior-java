# T3570 — Đổi sơ đồ ASCII trong đáp án thành sơ đồ SVG (lô ascii-10, 12 câu)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/ascii-10.json`

## Vì sao
Trong các đáp án này, sơ đồ vẽ bằng ký tự ASCII (┌─┐, ──>, |…|) vỡ hàng trên điện thoại và khó đọc. App đã có sơ đồ SVG: khối ~~~flow và ~~~seq (js/core/diagram.js).

## Việc cần làm
1. Đọc kỹ `docs/DIAGRAMS.md` (cú pháp, giới hạn, ví dụ).
2. Xem từng khối ASCII kèm ngữ cảnh: `node scripts/readability/show.js brief logs/readability/in/ascii-10.json` (cần thì `show.js q <id>` để xem toàn bộ đáp án và số block).
3. Mỗi câu chọn khối ASCII giá trị nhất, chuyển thành ~~~flow (luồng, kiến trúc, cây quyết định, cấu trúc dữ liệu, trạng thái) hoặc ~~~seq (thông điệp giữa nhiều bên theo thời gian). Khối là bảng, layout byte/bộ nhớ, log, cột căn thẳng… thì bỏ qua.
4. Ghi mảng JSON vào `logs/readability/out/ascii-10.json`, mỗi phần tử: `{"id": "...", "field": "a", "op": "replace_block", "block": N, "new": "~~~flow\n...\n~~~", "why": "≤ 80 ký tự"}` (N = số block mà show.js in ra). Mỗi id tối đa 1 phần tử.
5. Chạy `node scripts/readability/check.js logs/readability/out/ascii-10.json` đến khi in `OK`.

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
- Đã làm 11/12 mục trong `logs/readability/out/ascii-10.json` (mỗi mục 1 `replace_block`, kiểm bằng `node scripts/readability/check.js logs/readability/out/ascii-10.json` → `OK — 11 dòng hợp lệ`). Chọn khối giá trị nhất theo từng câu: architecture-004 block 2 (dependency rule), design-014 block 2 (state machine), design-016 block 4 (kiến trúc giữ chỗ), design-017 block 1, design-019 block 1, design-020 block 1, design-021 block 3 (seq gửi SMS/DLR), architecture-019 block 1, design-023 block 1 (state machine), design-028 block 1 (seq async job), architecture-027 block 3 (nạp snapshot rồi replay).
- Bỏ qua 1 mục: architecture-024 — khối cây package lặp cùng cấu trúc api/internal/persistence cho 3 module; vẽ flow sẽ thành ~13 node lặp lại, không dễ đọc hơn cây text kèm đoạn văn ngay sau.
- `node scripts/validate.js` không đổi file nào do task này sở hữu (chỉ ghi `logs/readability/out/ascii-10.json`); lần chạy trực tiếp bị harness cắt tiến trình khi quá lâu, chạy nền hơn 300 giây chỉ in 2 dòng INFO đầu rồi đứng yên nên đã dừng tiến trình do chính mình khởi động — lỗi treo này có sẵn ở môi trường/dữ liệu hiện tại, không phát sinh từ thay đổi của lô này (check.js của readability đã parse toàn bộ dữ liệu và OK; `check-owned` in `no js/data file owned, nothing to check`).
