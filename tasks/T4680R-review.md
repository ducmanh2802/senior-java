# T4680R — Fact-check nội dung mới của T4680

Status: DONE
Ghi chú: Nội dung đã kiểm tra, không phát hiện lỗi.
Agent: opencode
Owns: `js/data/labs-sql-2.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4680 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- Mở lại 31/12/2026 (Claude): T4680 đã được viết lại (lab-sql-137/138 mới), review lần trước là cho bản cũ đã mất. Review lại nội dung mới theo git diff HEAD.
- 31/12/2026 (opencode): Đã fact-check lab-sql-137 và lab-sql-138 theo git diff HEAD. Không có lỗi kiến thức, markup hay chữ nước ngoài lẫn vào: collation C so với en_US.UTF-8 và B-tree LIKE tiền tố, pg_database.datlocprovider/datcollversion, pg_restore --create, CREATE INDEX CONCURRENTLY với varchar_pattern_ops, generic/custom plan; SSI/SIReadLock, SQLSTATE 40001/40P01/25P02, max_pred_locks_* mặc định, retry ngoài @Transactional, UPDATE có điều kiện ở READ COMMITTED đều đúng. Không sửa nội dung; node scripts/validate.js → OK; check-owned: OK.
