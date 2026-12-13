# T3614 — 5 câu system design cho app chứng khoán realtime: push giá 1 triệu user, OpenAPI đối tác, thông báo khớp lệnh

Status: DONE
Agent: (free)
Owns: `js/data/q-system-design.js`
After: T3604

Bối cảnh: vòng system design khi phỏng vấn Senior Java backend ở **một công ty chứng khoán số (hư cấu, không dùng tên thật)**: RESTful API cho web/app/SDK và OpenAPI cho đối tác, hệ thống backend bảo mật, scale, benchmark hiệu năng, realtime, async, K8s. Topic **design** trong js/data/q-system-design.js. ĐỌC TRƯỚC để không trùng: design-017 matching engine, design-068 ATO 5.000 lệnh/giây, và các câu WebSocket/notification đã có (grep websocket, notification). Thêm 5 câu, level 1 mid / 3 senior / 1 lead:
1. Thiết kế hệ thống đẩy bảng giá realtime cho 1 triệu user đồng thời (WebSocket/SSE gateway, subscribe theo mã, fan-out qua Kafka/Redis pub-sub, conflation khi giá nhảy nhanh, backpressure với client chậm, reconnect + snapshot, scale ngang gateway trên K8s, ước lượng băng thông).
2. Thiết kế nền tảng OpenAPI cho đối tác (fintech, robo-advisor) đặt lệnh thay khách: OAuth2 client credentials + consent của khách, ký request HMAC + timestamp chống replay, idempotency key, rate limit theo đối tác, versioning, sandbox, audit log. Không lặp api-011/035/068 (đọc trước): tập trung kiến trúc tổng thể.
3. Thiết kế thông báo khớp lệnh (push app, in-app, email/SMS) đảm bảo không mất, không trùng, đúng thứ tự theo tài khoản, độ trễ < 1 giây: outbox, consumer idempotent, retry, DLQ.
4. (mid) Benchmark và capacity planning cho một API đặt lệnh trước go-live: chọn công cụ (Gatling/k6/JMeter), kịch bản tải giờ mở cửa, chỉ số p95/p99, tìm bottleneck (DB pool, lock, GC), cách đọc kết quả.
5. (lead) Kiến trúc tổng thể backend công ty chứng khoán số: tách service (auth, account, OMS, market data, portfolio, payment, notification, partner API), đồng bộ vs async, dữ liệu nào strong consistency, đường đi một lệnh từ app tới sở và ngược lại; ~~~flow kiến trúc + ~~~seq một lệnh.
Mỗi câu có ~~~flow hoặc ~~~seq. Có ước lượng số liệu (QPS, băng thông, storage).

> **CẢNH BÁO GHI ĐÈ:** file này có thể đang chứa nội dung chưa commit của task khác. **Chỉ THÊM** bằng cách chèn object mới ngay trước dòng `);` cuối file, KHÔNG viết lại cả file, KHÔNG xoá/sửa object có sẵn. Trước khi đánh DONE: đếm số id trước và sau (`grep -c "id: '"`), số sau = số trước + số mục bạn thêm. Id luôn dùng nháy đơn.
> Đánh DONE bằng cách **sửa dòng `Status:` ở đầu file** (không thêm dòng Status mới ở cuối).
> Sơ đồ luồng nhiều bên (≥ 3 hệ thống): dùng khối `~~~seq` (cú pháp trong AGENTS.md mục 5).

## Quy tắc chung (bắt buộc)
- Đọc AGENTS.md mục 4, 5, 6. Người đọc: dev Java 4 năm, ít va chạm doanh nghiệp lớn, cần giải thích **từ gốc, rất chi tiết, có ví dụ đời thực**.
- **Chỉ THÊM** câu mới vào cuối mảng trong `js/data/q-system-design.js`; id tiếp nối số lớn nhất hiện có của topic (kiểm tra trùng id trước khi ghi). Không sửa câu cũ.
- TRƯỚC khi viết, đọc hết câu cùng topic để **không trùng ý**.
- Mỗi đáp án: `**Tóm tắt:**` → các mục ### (bối cảnh thật, cách làm từng bước, ví dụ số liệu/artifact, bảng trade-off, pitfall) → `> Senior tip:`. 2500–4500 ký tự. `follow` 2–3 câu.
- Không backtick, không `${` trong template literal. Không chạy file .js trực tiếp, luôn dùng `node`. Đúng kỹ thuật với Java 17/21, Spring Boot 3.x; không bịa API/flag; không chắc thì bỏ.

## Nghiệm thu
`node --check js/data/q-system-design.js`, `node scripts/build-light-index.js` rồi `node scripts/validate.js` → OK. KHÔNG commit. Ghi Status: DONE + danh sách id mới vào Notes.


## Notes

- Đã thêm 5 câu vào cuối `js/data/q-system-design.js` (chỉ chèn trước `);`, không sửa câu cũ): `design-102` (senior, bảng giá realtime 1 triệu user, ~~~seq), `design-103` (senior, nền tảng OpenAPI đối tác, ~~~seq), `design-104` (senior, thông báo khớp lệnh, ~~~flow), `design-105` (mid, benchmark/capacity API đặt lệnh, ~~~flow), `design-106` (lead, kiến trúc tổng thể broker số, ~~~flow + ~~~seq).
- Số id `grep -c "id: '"`: trước 179, sau 184 (+5). Id tiếp nối từ design-101 (lớn nhất trước đó).
- Đã chạy `node --check`, `node scripts/build-light-index.js`, `node scripts/validate.js` → OK (còn cảnh báo cũ related/search-index và 5 lesson-patterns không thuộc task này), `node scripts/check-owned.js tasks/T3614-q-design-broker-realtime.md` → OK. Không commit.
Reviewed-by: kilo (T3614R)
