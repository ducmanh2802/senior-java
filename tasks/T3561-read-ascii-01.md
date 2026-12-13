# T3561 — Đổi sơ đồ ASCII trong đáp án thành sơ đồ SVG (lô ascii-01, 12 câu)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/ascii-01.json`

## Vì sao
Trong các đáp án này, sơ đồ vẽ bằng ký tự ASCII (┌─┐, ──>, |…|) vỡ hàng trên điện thoại và khó đọc. App đã có sơ đồ SVG: khối ~~~flow và ~~~seq (js/core/diagram.js).

## Việc cần làm
1. Đọc kỹ `docs/DIAGRAMS.md` (cú pháp, giới hạn, ví dụ).
2. Xem từng khối ASCII kèm ngữ cảnh: `node scripts/readability/show.js brief logs/readability/in/ascii-01.json` (cần thì `show.js q <id>` để xem toàn bộ đáp án và số block).
3. Mỗi câu chọn khối ASCII giá trị nhất, chuyển thành ~~~flow (luồng, kiến trúc, cây quyết định, cấu trúc dữ liệu, trạng thái) hoặc ~~~seq (thông điệp giữa nhiều bên theo thời gian). Khối là bảng, layout byte/bộ nhớ, log, cột căn thẳng… thì bỏ qua.
4. Ghi mảng JSON vào `logs/readability/out/ascii-01.json`, mỗi phần tử: `{"id": "...", "field": "a", "op": "replace_block", "block": N, "new": "~~~flow\n...\n~~~", "why": "≤ 80 ký tự"}` (N = số block mà show.js in ra). Mỗi id tối đa 1 phần tử.
5. Chạy `node scripts/readability/check.js logs/readability/out/ascii-01.json` đến khi in `OK`.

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

- Đã chuyển 9/12 câu sang sơ đồ SVG trong `logs/readability/out/ascii-01.json`: jvm-016 (flow độ mạnh reference), jvm-020 (flow GC roots), concurrency-028 (flow publish volatile), jvm-027 block 2 (flow phân loại OOMKilled/OutOfMemoryError), jvm-029 block 2 (flow ngưỡng OmitStackTraceInFastThrow), jvm-039 (flow remembered set G1), concurrency-071 (flow vòng đời cờ interrupt), jvm-082 (seq VMThread/safepoint), db-004 (seq deadlock Tx1/Tx2/DB). `node scripts/readability/check.js logs/readability/out/ascii-01.json` → `OK — 9 dòng hợp lệ`.
- Bỏ qua 3/12 câu: jvm-001 và jvm-041 là layout ngân sách bộ nhớ dạng cột xếp chồng (mất ý nghĩa tỉ lệ khi chuyển thành hộp flow); db-006 vẽ 3 cột song song (replication/partitioning/sharding), gộp vào một flow sẽ rối và mất mapping customer→shard.
- Không sửa file nào trong `js/`; chỉ ghi file đầu ra của lô và file task này.
- `node scripts/validate.js` đã chạy xong toàn bộ nhưng còn đúng 1 lỗi có sẵn ngoài phạm vi task: `labs-incident.clean.js: file không được khai báo trong js/core/data-manifest.js` (file đang dang dở của agent khác trong worktree dùng chung; manifest do integrator sở hữu nên không tự sửa). Phần việc của task này do `check.js` ở trên xác nhận OK.
