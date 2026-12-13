# T3613 — 6 câu nghiệp vụ công ty chứng khoán: bảng giá, nến, lãi/lỗ, sức mua realtime

Status: DONE
Agent: (free)
Owns: `js/data/q-banking.js`
After: T3591

Bối cảnh: phỏng vấn Senior Java backend ở **một công ty chứng khoán số (hư cấu, không dùng tên thật)**: app giao dịch cho nhà đầu tư cá nhân, khoảng 1 triệu lượt truy cập/ngày, yêu cầu realtime, async, tối ưu SQL (PostgreSQL), concurrency. Topic **banking** trong js/data/q-banking.js. ĐỌC TRƯỚC để không trùng: banking-082 OMS, banking-083/105 order book + matching, banking-084 phiên ATO/ATC + loại lệnh, banking-085 hold tiền/CK + T+2, banking-086/106/112 ký quỹ, banking-111 mark-to-market. Thêm 6 câu, level 1 mid / 4 senior / 1 lead:
1. Nhận market data feed từ sở (luồng giá liên tục, có thể mất gói/lặp/sai thứ tự): ingest, sequence number, gap-fill/snapshot, chuẩn hoá, phát cho nhiều service (Kafka topic theo mã, partition key), độ trễ mục tiêu.
2. Tổng hợp nến OHLC 1m/5m/1D từ tick khớp lệnh: windowing, tick đến muộn, lưu trữ (bảng partition theo thời gian / TimescaleDB-style rollup trên PostgreSQL), truy vấn biểu đồ nhanh, tính lại khi có điều chỉnh.
3. Lãi/lỗ (P&L) và giá trị danh mục realtime cho 1 triệu tài khoản khi giá nhảy liên tục: tính push vs pull, chỉ tính cho user đang online, cache giá, giá vốn bình quân, độ chính xác BigDecimal.
4. Sức mua realtime: công thức (tiền mặt + tiền bán chờ về + sức mua ký quỹ − hold), cache và invalidation khi giá/khớp lệnh thay đổi, race khi hai lệnh đặt cùng lúc (khoá dòng, optimistic version, atomic update có điều kiện), không trùng banking-085/086.
5. (mid) Bảng giá chậm đúng lúc ATO: điều tra từng bước (metrics, thread dump, DB lock, GC, connection pool), nguyên nhân hay gặp, cách xử lý; kể như sự cố thật có số liệu.
6. (lead) Đối soát cuối ngày giữa hệ thống core của công ty với dữ liệu khớp lệnh của sở và trung tâm lưu ký: thiết kế batch idempotent, phát hiện lệch, quy trình xử lý lệch, báo cáo.
Mỗi câu cần ~~~seq hoặc ~~~flow khi có luồng nhiều bên. Đúng nghiệp vụ chứng khoán Việt Nam (HOSE/HNX, T+2, lô 100); không chắc số liệu quy định thì nói chung, không bịa.

> **CẢNH BÁO GHI ĐÈ:** file này có thể đang chứa nội dung chưa commit của task khác. **Chỉ THÊM** bằng cách chèn object mới ngay trước dòng `);` cuối file, KHÔNG viết lại cả file, KHÔNG xoá/sửa object có sẵn. Trước khi đánh DONE: đếm số id trước và sau (`grep -c "id: '"`), số sau = số trước + số mục bạn thêm. Id luôn dùng nháy đơn.
> Đánh DONE bằng cách **sửa dòng `Status:` ở đầu file** (không thêm dòng Status mới ở cuối).
> Sơ đồ luồng nhiều bên (≥ 3 hệ thống): dùng khối `~~~seq` (cú pháp trong AGENTS.md mục 5).

## Quy tắc chung (bắt buộc)
- Đọc AGENTS.md mục 4, 5, 6. Người đọc: dev Java 4 năm, ít va chạm doanh nghiệp lớn, cần giải thích **từ gốc, rất chi tiết, có ví dụ đời thực**.
- **Chỉ THÊM** câu mới vào cuối mảng trong `js/data/q-banking.js`; id tiếp nối số lớn nhất hiện có của topic (kiểm tra trùng id trước khi ghi). Không sửa câu cũ.
- TRƯỚC khi viết, đọc hết câu cùng topic để **không trùng ý**.
- Mỗi đáp án: `**Tóm tắt:**` → các mục ### (bối cảnh thật, cách làm từng bước, ví dụ số liệu/artifact, bảng trade-off, pitfall) → `> Senior tip:`. 2500–4500 ký tự. `follow` 2–3 câu.
- Không backtick, không `${` trong template literal. Không chạy file .js trực tiếp, luôn dùng `node`. Đúng kỹ thuật với Java 17/21, Spring Boot 3.x; không bịa API/flag; không chắc thì bỏ.

## Nghiệm thu
`node --check js/data/q-banking.js`, `node scripts/build-light-index.js` rồi `node scripts/validate.js` → OK. KHÔNG commit. Ghi Status: DONE + danh sách id mới vào Notes.


## Notes
- Đã thêm 6 câu vào cuối `js/data/q-banking.js` (chỉ chèn trước `);` cuối file, không sửa câu cũ): `banking-157` market data feed ingest/gap-fill/snapshot/Kafka partition key (senior, ~~~seq), `banking-158` nến OHLC 1m/5m/1D, tick muộn, partition PostgreSQL + rollup, điều chỉnh giá (senior, ~~~flow), `banking-159` lãi/lỗ + danh mục realtime 1 triệu tài khoản, push vs pull, giá vốn bình quân, BigDecimal (senior, ~~~flow), `banking-160` sức mua realtime, cache invalidation, race hai lệnh bằng atomic conditional update (senior, ~~~seq + ~~~sql), `banking-161` điều tra bảng giá chậm lúc ATO theo metrics/thread dump/DB lock/GC/pool, kể sự cố có số liệu (mid, ~~~flow), `banking-162` đối soát EOD ba bên core ↔ sở ↔ lưu ký, batch idempotent theo run-id, phân loại break, suspense + maker-checker, báo cáo chốt ngày (lead, ~~~flow).
- Đếm id `grep -c "id: '"`: trước 156, sau 162 (+6 đúng số thêm); id lớn nhất trước là banking-156, không trùng.
- Kiểm tra: `node --check js/data/q-banking.js` OK; `node scripts/build-light-index.js` rồi `node scripts/validate.js` → `OK — không có lỗi.` (còn warning cũ không liên quan: path.js thiếu 5 lesson-patterns, related/search index cũ); `node scripts/check-owned.js tasks/T3613-q-banking-broker-realtime.md` → `check-owned: OK`.
- Không git commit/push, không mở trình duyệt.
Reviewed-by: kilo (T3613R)
