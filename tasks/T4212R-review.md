# T4212R — Fact-check nội dung mới của T4212

Status: DONE
Agent: opencode
Owns: `js/data/labs-sql-2.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4212 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- lab-sql-128: Sửa lỗi kỹ thuật lớn — lab gốc claim PostgreSQL ép kiểu ngầm `varchar → numeric` khi so sánh cột varchar với tham số numeric, gây seq scan. **Sai:** PostgreSQL không có implicit cast giữa kiểu ký tự và numeric; truy vấn đó ném `ERROR: operator does not exist: character varying = numeric` (SQLSTATE 42883), không bao giờ chạy thành seq scan. Đã viết lại lab-sql-128 dùng cột `date` vs tham số `timestamp` (PostgreSQL có implicit cast `date → timestamp` nhưng không ngược, đúng mô hình cột bị cast → mất chỉ mục). Cấu trúc, độ dài, bố cục giữ nguyên; chỉ đổi tên kiểu dữ liệu và giải thích cơ chế cho đúng.
- lab-sql-129: Kiểm tra kỹ thuật — deadlock, FOR UPDATE, SQLSTATE 40P01, pg_locks phân biệt khóa bảng/hàng, fix thứ tự khóa + retry 40P01 đều đúng. Không sửa.
- validate.js: không xuất OK do lỗi cú pháp đã có sẵn ở HEAD trong `js/data/lessons-design.js` (không phải file do task này sở hữu, không được sửa). check-owned.js → OK cho `js/data/labs-sql-2.js`.
