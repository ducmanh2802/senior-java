# T3865R — Fact-check nội dung mới của T3865

Status: DONE
Agent: opencode
Owns: `js/data/q-banking.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3865 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi. Đã review toàn bộ `js/data/q-banking.js` (banking-155 đến banking-171, 171 câu hỏi tổng thể trong topic banking). Kỹ thuật: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x — các nội dung về Kafka outbox pattern, strangler fig migration, market data sequence/gap-fill/snapshot, OHLC windowing/rollup, BigDecimal P&L, buying power atomic update, incident điều tra (ATO/thread dump/GC/connection pool), EOD đối soát ba bên, lãi quá hạn/lãi phạt ba tầng, spot FX T+2 joint business day, middleware fixed-width/ESB, AML sanction screening, clearing/settlement, partial reversal ledger, group matching reconciliation, settlement gridlock/finality — đều đúng cơ chế, số liệu ví dụ khớp, markup `~~~java`/`~~~seq`/`~~~flow`/`~~~sql`/`~~~text` đóng đúng, không có markup lỗi, không có chữ nước ngoài lẫn vào cần sửa. `node scripts/validate.js` → OK. `node scripts/check-owned.js` → OK.
