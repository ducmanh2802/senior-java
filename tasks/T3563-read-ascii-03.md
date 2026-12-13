# T3563 — Đổi sơ đồ ASCII trong đáp án thành sơ đồ SVG (lô ascii-03, 12 câu)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/ascii-03.json`

## Vì sao
Trong các đáp án này, sơ đồ vẽ bằng ký tự ASCII (┌─┐, ──>, |…|) vỡ hàng trên điện thoại và khó đọc. App đã có sơ đồ SVG: khối ~~~flow và ~~~seq (js/core/diagram.js).

## Việc cần làm
1. Đọc kỹ `docs/DIAGRAMS.md` (cú pháp, giới hạn, ví dụ).
2. Xem từng khối ASCII kèm ngữ cảnh: `node scripts/readability/show.js brief logs/readability/in/ascii-03.json` (cần thì `show.js q <id>` để xem toàn bộ đáp án và số block).
3. Mỗi câu chọn khối ASCII giá trị nhất, chuyển thành ~~~flow (luồng, kiến trúc, cây quyết định, cấu trúc dữ liệu, trạng thái) hoặc ~~~seq (thông điệp giữa nhiều bên theo thời gian). Khối là bảng, layout byte/bộ nhớ, log, cột căn thẳng… thì bỏ qua.
4. Ghi mảng JSON vào `logs/readability/out/ascii-03.json`, mỗi phần tử: `{"id": "...", "field": "a", "op": "replace_block", "block": N, "new": "~~~flow\n...\n~~~", "why": "≤ 80 ký tự"}` (N = số block mà show.js in ra). Mỗi id tối đa 1 phần tử.
5. Chạy `node scripts/readability/check.js logs/readability/out/ascii-03.json` đến khi in `OK`.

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
- Đã chuyển 8/12 câu sang ~~~flow/~~~seq trong `logs/readability/out/ascii-03.json`: jpa-105 (seq, ghi ngoài Hibernate không xóa L2), spring-134 (flow cây module), sql-003 (flow NOT EXISTS/NOT IN), sql-004 (flow WHERE→GROUP BY→HAVING), sql-005 (flow ROW_NUMBER/RANK/DENSE_RANK), sql-007 (flow Gaps and Islands), sql-009 (flow cây category đệ quy), sql-010 (seq race condition vs ON CONFLICT).
- Bỏ qua 4/12 câu: spring-149 block 1 và spring-152 block 6 là cây thư mục starter sâu/rộng (nhiều package, file con, 9 module con lặp lại), chuyển sang flow sẽ rối hoặc mất chi tiết file; sql-014 block 1 là thang thời gian khoảng nửa mở căn hàng ngang, flow làm mất mốc UTC chính xác; sql-015 block 1 là bảng so sánh 3 kiểu scan căn cột (số trang/thời gian), không phải luồng.
- `node scripts/readability/check.js logs/readability/out/ascii-03.json` → OK (8 dòng hợp lệ). `node scripts/check-owned.js tasks/T3563-read-ascii-03.md` → no js/data file owned, nothing to check.
- `node scripts/validate.js` còn lỗi có sẵn không thuộc file task này sở hữu (labs-incident.clean.js chưa khai báo trong data-manifest, related-index.js và search-index.js đã cũ) — worktree dùng chung nhiều agent, không tự sửa các file ngoài Owns.
