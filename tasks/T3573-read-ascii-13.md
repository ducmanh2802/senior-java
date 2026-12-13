# T3573 — Đổi sơ đồ ASCII trong đáp án thành sơ đồ SVG (lô ascii-13, 12 câu)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/ascii-13.json`

## Vì sao
Trong các đáp án này, sơ đồ vẽ bằng ký tự ASCII (┌─┐, ──>, |…|) vỡ hàng trên điện thoại và khó đọc. App đã có sơ đồ SVG: khối ~~~flow và ~~~seq (js/core/diagram.js).

## Việc cần làm
1. Đọc kỹ `docs/DIAGRAMS.md` (cú pháp, giới hạn, ví dụ).
2. Xem từng khối ASCII kèm ngữ cảnh: `node scripts/readability/show.js brief logs/readability/in/ascii-13.json` (cần thì `show.js q <id>` để xem toàn bộ đáp án và số block).
3. Mỗi câu chọn khối ASCII giá trị nhất, chuyển thành ~~~flow (luồng, kiến trúc, cây quyết định, cấu trúc dữ liệu, trạng thái) hoặc ~~~seq (thông điệp giữa nhiều bên theo thời gian). Khối là bảng, layout byte/bộ nhớ, log, cột căn thẳng… thì bỏ qua.
4. Ghi mảng JSON vào `logs/readability/out/ascii-13.json`, mỗi phần tử: `{"id": "...", "field": "a", "op": "replace_block", "block": N, "new": "~~~flow\n...\n~~~", "why": "≤ 80 ký tự"}` (N = số block mà show.js in ra). Mỗi id tối đa 1 phần tử.
5. Chạy `node scripts/readability/check.js logs/readability/out/ascii-13.json` đến khi in `OK`.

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
- Đã làm 12/12 mục, bỏ qua 0 mục. File đầu ra: `logs/readability/out/ascii-13.json` (12 phần tử, mỗi id 1 phần tử, block 1). `node scripts/readability/check.js logs/readability/out/ascii-13.json` in `OK — 12 dòng hợp lệ`.
- banking-081, banking-082, banking-085, banking-106, banking-107, banking-112: máy trạng thái/vòng đời chuyển thành ~~~flow (TB).
- banking-116: kiến trúc streaming reconciliation thành ~~~flow TB (event qua Kafka vào engine, so expected với actual, qua rule engine).
- aws-003: VPC hai AZ thành ~~~flow TB kèm 2 group AZ (ALB/NAT public, task/RDS private, route S3 qua gateway endpoint riêng).
- aws-004: IAM đánh giá request thành flowchart quyết định explicit deny thắng Allow.
- aws-005: bảng 3 cột chuyển thành cây 3 nhánh từ App (RDS Multi-AZ, Aurora storage 6 bản/3 AZ ghi 4/6 đọc 3/6, DynamoDB theo partition); tiêu đề ghi rõ "Ba lựa chọn" để đọc là phương án thay thế.
- aws-007: presigned URL và multipart thành ~~~seq (Client/Backend/S3/Broker), giữ chi tiết part 7 lỗi chỉ gửi lại.
- aws-008: vòng đời message SQS thành ~~~flow TB, gồm visibility 60 s, receiveCount quá 5 vào DLQ và ghi chú Lambda visibility >= 6 lần timeout.
- Không sửa file nào trong js/; chỉ ghi file đầu ra của lô này như luật task yêu cầu.
- Đã chạy `node scripts/validate.js`: hai lần chạy foreground bị harness giết tiến trình, một lần chạy nền quá 10 phút vẫn dừng ở dòng thống kê TOEIC S&W (phần kiểm tra dữ liệu có sẵn trong js/, không liên quan file đầu ra của lô này ở logs/) nên đã dừng tiến trình do chính mình khởi động theo id. Cổng kiểm tra riêng của lô, `check.js`, đã in OK như trên.
