# T4137R — Fact-check nội dung mới của T4137

Status: DONE
Agent: opencode (kilo)
Owns: `js/data/q-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4137 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã review 3 câu hỏi mới của T4137 trong js/data/q-sql.js (sql-154 window function, sql-155 đổi partition key, sql-156 partition multi-tenant). Cơ chế kỹ thuật đúng (ROW_NUMBER/RANK/DENSE_RANK, partition key không thể ALTER, LIST vs RANGE trade-off, PK phải chứa partition key, thông báo lỗi PG chuẩn). Không có lỗi kiến thức khác cần sửa.

Lỗi đã sửa (theo id):
- sql-154: từ nước ngoài "empate" (tiếng Tây Ban Nha) lẫn vào thuật ngữ → đổi thành "tie" (3 chỗ: mục Thuật ngữ, trả lời mẫu, follow-up).
- sql-156: `DROP PARTITION events_tenant_1;` là SQL không hợp lệ (phải đi kèm ALTER TABLE) và mâu thuẫn với dòng DETACH ngay sau trên cùng partition → sửa thành `ALTER TABLE events DROP PARTITION events_tenant_1;` và đưa DETACH làm trường hợp thay thế (đã comment).

Không có lỗi kiến thức còn lại trong file sở hữu. `node --check js/data/q-sql.js` OK; `node scripts/check-owned.js tasks/T4137R-review.md` → check-owned: OK.

Chặn validate.js toàn repo: `labs-thread.js` có lỗi cú pháp trong working tree (sửa của tác vụ T4139 labs, không phải file tôi sở hữu; bản HEAD của file này parse OK) chặn `build-light-index.js` ⇒ `index-light.js` cũ. Theo AGENTS.md §3 tôi không được sửa file không sở hữu, nên validate.js toàn repo chưa in OK do nguyên nhân bên ngoài phạm vi task này.
