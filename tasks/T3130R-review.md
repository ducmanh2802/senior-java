# T3130R — Fact-check nội dung mới của T3130

Status: DONE
Agent: opencode
Owns: `js/data/labs-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3130 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 2 bài mới (T3130): `lab-sql-080`, `lab-sql-081`. Các lỗi kỹ thuật đã sửa:

- **lab-sql-080** (số liệu vô căn cứ): "1,2 triệu / 45 triệu ≈ 2,7%" chứ không phải "khoảng 30% bảng" → sửa thành "khoảng 2,7% bảng".
- **lab-sql-080** (cơ chế PITR sai): thiếu `recovery_target_inclusive = false`. Mặc định `true` khiến recovery chạy QUA cả record COMMIT (LSN 0/0AC010100) → transaction DELETE vẫn bị commit, không loại được. Đã thêm `recovery_target_inclusive = false` vào config, quy trình, hint và rubric.
- **lab-sql-080** (flag/API bịa): `log_statement = 'ddl' + 'utility'` không hợp lệ (`utility` không phải giá trị của `log_statement`; `ddl` không ghi DELETE). Sửa thành `log_statement = 'mod'` (ghi INSERT/UPDATE/DELETE) hoặc `'all'`.
- **lab-sql-080** (chữ nước ngoài lẫn vào): "làm演练" (ký tự Trung) → "làm diễn tập".
- **lab-sql-081** (số liệu mâu thuẫn): scenario ghi `write_lag 5 phut` nhưng artifact/answer là `00:00:05` (5 giây) → sửa thành `write_lag 5 giay`.
- **lab-sql-081** (artifact không nhất quán): artifact 2 gán nhãn "Sync replica" trong khi artifact 1 `sync_state = async` → đổi thành "Standby replica" cho khớp.

Không sửa nội dung đã có ở HEAD, không thêm/xoá mục, không chỉnh văn phong/bố cục.
`node --check js/data/labs-sql.js` OK; `node scripts/validate.js` → OK — không có lỗi.
(Ghi chú: `related-index.js` được sinh lại bằng `node scripts/build-related-index.js` theo quy trình; `index-light.js`/`q-spring-data.js` do agent khác xử lý.)
