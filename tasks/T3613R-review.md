# T3613R — Fact-check nội dung mới của T3613

Status: DONE
Agent: opencode
Owns: `js/data/q-banking.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3613 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check toàn bộ nội dung mới của T3613 trong `js/data/q-banking.js` (banking-157–162, đối chiếu Java 17/21, Kafka 3.x, PostgreSQL 15 và các câu gốc banking-082/085/086/026). Đã sửa trực tiếp 2 lỗi kỹ thuật còn lại trong văn bản hiện tại, không thêm/xoá mục, không chỉnh văn phong:

- **banking-158**: chỉ mục phụ `(symbol, timeframe, bucket_start desc)` trùng hoàn toàn với chỉ mục của khoá chính hợp nhất `(symbol, timeframe, bucket_start)` — PostgreSQL duyệt ngược chỉ mục B-tree cho thứ tự giảm dần nên chỉ mục thứ hai chỉ tốn ghi/đĩa mà không thêm lợi ích truy vấn. Sửa bullet này thành "không cần chỉ mục phụ trùng cột".
- **banking-162**: mốc thanh toán T+2 bị lệch một ngày ở hai chỗ — ví dụ viết "thanh toán T+2 sáng hôm sau" (sau EOD của ngày giao dịch T) và câu follow-up viết "phải thanh toán T+2 sáng mai", trong khi theo banking-085, giao dịch ngày T thanh toán vào ngày làm việc T+2. Sửa thành "thanh toán T+2 vào sáng ngày T+2" và "đến hạn thanh toán vào sáng ngày T+2".
- **banking-157, banking-159, banking-160, banking-161** và phần còn lại của banking-162: không phát hiện thêm lỗi kiến thức (cơ chế sequence/gap-fill/snapshot và thứ tự trong phân vùng Kafka, rollup OHLC theo giờ sở, giá vốn bình quân/BigDecimal, công thức sức mua nhất quán với định nghĩa tiền khả dụng đã trừ hold ở banking-085, khoá ACCESS EXCLUSIVE của TRUNCATE xung đột thật với SELECT trong PostgreSQL, batch đối soát idempotent theo run-id/phiên + dấu băm — đều đúng; các tham chiếu banking-082/085/086/026 đều tồn tại).

Đã chạy `node scripts/build-light-index.js` (sinh lại index-light theo luật 6), `node scripts/validate.js` → `OK — không có lỗi.` (còn 3 cảnh báo có sẵn không thuộc file sở hữu: path.js thiếu 5 lesson-patterns, related/search index cũ), `node scripts/check-owned.js tasks/T3613R-review.md` → `check-owned: OK`. Diff chỉ chứa câu hỏi tự luận, không có bài học nên không chạy test-lessons.
