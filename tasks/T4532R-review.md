# T4532R — Fact-check nội dung mới của T4532

Status: CANCELLED
Agent: opencode
Owns: `js/data/q-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4532 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Duyệt nội dung mới sql-170..sql-179 trong js/data/q-sql.js (git diff HEAD, 10 câu mới). Không có chữ nước ngoài, không lỗi markup, không thêm/xoá mục. Sửa lỗi kiến thức theo id:

- sql-170: không có lỗi ('' là NULL trong Oracle; NVL/NVL2/COALESCE/NULLIF đúng; IS DISTINCT FROM chỉ PostgreSQL, Oracle không có).
- sql-171: không có lỗi ((+) đúng, ORA-01719, FULL OUTER cũ phải qua UNION).
- sql-172: sửa:
  * ROLLUP(a,b) = ((a,b),(a),()), không có mức (b) (cũ bị nhầm với CUBE).
  * GROUPING(warehouse_id)=1 chỉ ở tổng toàn bộ; 0 ở mức (wh,month) và (wh). GROUPING(month)=1 ở mức (wh) và tổng toàn bộ.
  * Số nhóm: CUBE ≈ 39×13=507; ROLLUP(warehouse_id,month) ≈ 38×12+38+1=495 (không phải 52).
  * Ví dụ đời thực: CUBE(warehouse_id, month) ≈ 507 nhóm.
  * Nhãn GROUPING sửa cho đúng cả hai mức subtotal.
- sql-173: không có lỗi (ROWS/RANGE peer đúng; LAG NULL đầu đúng).
- sql-174: sửa: Oracle yêu cầu UNION ALL nối phần đệ quy; dùng UNION bị ORA-32040 (không thể "loại trùng" bằng UNION).
- sql-175: không có lỗi (MERGE ORA-30926, ON CONFLICT, PostgreSQL 15+ MERGE).
- sql-176: sửa: Oracle không hỗ trợ so sánh row constructor với `<` (chỉ =/<> hoặc IN) → bỏ câu tuple, viết rõ điều kiện ORDER BY cả hai cột DESC nhất quán.
- sql-177: sửa: literal thời gian múi giờ dùng `TIMESTAMP '2026-12-01 00:00:00 +00:00'`, không phải `TIMESTAMPTZ '...'` (là cú pháp PostgreSQL).
- sql-178: sửa: thứ tự mệnh đề `ORDER BY ... FETCH FIRST ... FOR UPDATE SKIP LOCKED` (không ngược lại); điều chỉnh khuyến nghị thứ tự khóa (ORDER BY đơn thuần không đảm bảo thứ tự khoá, cần cùng kế hoạch truy cập/index).
- sql-179: sửa: LISTAGG WITHIN GROUP là tùy chọn (bắt buộc nếu cần thứ tự ổn định); giới hạn 4000 byte là mặc định MAX_STRING_SIZE=STANDARD (nếu EXTENDED là 32767 byte); null trong measure_expr bị bỏ qua.

Lưu ý validate: node scripts/check-owned.js → OK (js/data/q-sql.js), node --check OK. `node scripts/validate.js` chưa in OK do `js/data/q-soft.js` (không thuộc nhiệm vụ này, đang bị agent khác sửa/main, có cú pháp lỗi "Unexpected identifier 'tắt'") đang bị edit liên tục và chặn `node scripts/build-light-index.js` → index-light.js còn cũ. Khi q-soft.js ổn định, chạy `node scripts/build-light-index.js` rồi `node scripts/validate.js` để hoàn tất Nghiệm thu.

Status: DONE

- 2026-12-24T00:41 pipeline-doctor: huỷ review treo (task gốc đã commit / Verify-failed / không còn), vì nó chặn commit của các task khác cùng file.
