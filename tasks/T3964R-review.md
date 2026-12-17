# T3964R — Fact-check nội dung mới của T3964

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3964 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| db-012 | Trích dẫn cờ `transaction_timeout` (PG 17) không tồn tại trong PostgreSQL — đã được task T3964 xoá (đúng PG 18 mới có) | Đã xoá dòng sai (task T3964) |
| db-013 | không lỗi | - |
| db-014 | không lỗi | - |
| db-015 | không lỗi | - |
| db-016 | không lỗi | - |
| db-017 | không lỗi | - |
| db-018 | không lỗi | - |
| db-019 | không lỗi | - |
| db-020 | không lỗi | - |
| db-021 | không lỗi | - |

`node --check js/data/q-spring-data.js` OK, `node scripts/check-owned.js tasks/T3964R-review.md` → `check-owned: OK`. 10 câu hỏi db-012..db-021 đã review kỹ thuật đầy đủ: MVCC/VACUUM/wraparound, index types, partitioning, join algorithms, read replica lag/read-your-writes, window functions, stored procedure vs Java logic, PITR/RPO/RTO, ACID, normalization/denormalization — tất cả đúng chuẩn PostgreSQL 15+, không phát hiện lỗi kiến thức mới.
