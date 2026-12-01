# T3025R — Fact-check nội dung mới của T3025

Status: DONE
Agent: opencode
Owns: `js/data/labs-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3025 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed new labs lab-sql-074 (PostgreSQL ALTER TABLE AccessExclusiveLock / lock queue amplification) and lab-sql-075 (OR query: BitmapOr cannot push LIMIT, UNION ALL + LIMIT per branch).

- Kỹ thuật đúng PostgreSQL 15: ADD COLUMN const DEFAULT chỉ ghi metadata (PG 11+) nhưng vẫn cần AccessExclusiveLock; hàng đợi lock FIFO chặn cả lock yếu hơn; lock_timeout; CONCURRENTLY ngoài transaction block; NOT VALID + VALIDATE CONSTRAINT; BitmapOr không đẩy LIMIT vào mỗi nhánh; composite index không giúp OR.
- Không lỗi markup (không backtick/`${` bên trong nội dung; {{}} dùng đúng), không từ nước ngoài lẫn vào (thuật ngữ kỹ thuật giữ tiếng Anh theo AGENTS.md).
- Không cần sửa code labs-sql.js: node --check OK, validate.js không báo lỗi labs-sql.js (Debug lab sql = 75, không có lỗi lab).
- validate.js vẫn in LỖI cho các file KHÔNG do T3025R sở hữu (sd-problems.js, lessons-design.js, lessons-db.js, lessons-aws.js, index-light.js) — lỗi trước đó, theo quy tắc 3 AGENTS.md không được sửa; ghi chú ở đây.