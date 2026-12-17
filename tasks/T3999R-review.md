# T3999R — Fact-check nội dung mới của T3999

Status: DONE
Agent: opencode
Owns: `js/data/q-scenario.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3999 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi kiến thức trong 23 điểm thay đổi của T3999 trên `js/data/q-scenario.js` (bổ sung câu trả lời mẫu, follow, mục Cơ chế từng bước). Kỹ thuật đã kiểm chứng: virtual threads SB 3.2+/JDK 21, ContextPropagatingTaskDecorator SF 6.x, self-call @Transactional qua `this` bypass proxy, checked exception không rollback mặc định, OSIV/N+1, outbox + idempotent consumer, escrow quota + fencing epoch, Lua atomicity trên 1 Redis primary, Kafka key ordering, BigDecimal cộng phần dư vào kỳ cuối. Không có backtick/`${` sai markup, không có chữ nước ngoài ngoài thuật ngữ kỹ thuật. Giữ nguyên nội dung, không thêm/xoá mục. `node --check js/data/q-scenario.js` OK, `node scripts/validate.js` OK, `node scripts/check-owned.js` OK.
