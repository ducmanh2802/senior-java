# T4157R — Fact-check nội dung mới của T4157

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4157 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức trong nội dung mới của T4157 (10 câu trắc nghiệm SQL: qz-sql-097 → qz-sql-106) được thêm vào js/data/quiz-spring.js.

- Kỹ thuật: đều đúng (LEFT JOIN + WHERE biến mất thành INNER JOIN; COUNT(*) vs COUNT(cột NOT NULL) sau LEFT JOIN; window function chạy sau WHERE/HAVING, OVER() hợp lệ; IN(...) với NULL → UNKNOWN; chỉ số composite đặt cột equality trước range; Bitmap Heap Scan / Rows Removed by Filter; NOT IN với cột NULL; ON CONFLICT DO NOTHING RETURNING chỉ trả hàng đã chèn; GROUP BY cột không nhóm báo lỗi PostgreSQL; frame mặc định RANGE gộp peer cùng giá trị ORDER BY).
- Markup: fence ~~~ cân bằng, {{}} khớp, không backtick, không `${`, không ký tự Trung/Nhật/Hàn.
- multi: (Chọn 2) khớp answer.length (2) cho qz-sql-099 và qz-sql-102; answer tăng dần, trong khoảng options.
- Đã chạy node scripts/build-light-index.js (sinh lại index-light.js) và node scripts/validate.js js/data/quiz-spring.js → OK — không có lỗi.
- Không sửa nội dung đã có ở HEAD, không thêm/xoá mục, không commit.
