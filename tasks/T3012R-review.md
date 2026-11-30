# T3012R — Fact-check nội dung mới của T3012

Status: DONE
Agent: opencode
Owns: `js/data/q-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3012 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa lỗi kỹ thuật trong sql-133: phần giải thích Foreign key bị ngược.
- Trước: "PostgreSQL 12+ cho phép FK tới partitioned table, nhưng FK từ partitioned table tới bảng khác OK" — sai.
- Sau: "PostgreSQL 12+ cho phép FK **từ** partitioned table **tới** bảng thường. FK **tới** partitioned table **KHÔNG hỗ trợ** (thiếu global unique index). FK giữa hai partitioned table cũng **KHÔNG hỗ trợ**." — đúng với PostgreSQL 15.

Các câu sql-131, sql-132, sql-133 còn lại không có lỗi kỹ thuật, markup hợp lệ.
