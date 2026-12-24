# T4588R — Fact-check nội dung mới của T4588

Status: DONE
Agent: opencode
Owns: `js/data/quiz-gaps.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4588 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Nội dung mới của T4588 trong `js/data/quiz-gaps.js` là 10 câu trắc nghiệm Python/Polars (qz-python-019 → qz-python-028). Đã fact-check từng câu: không có lỗi kiến thức (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), không lỗi markup, không ký tự Trung/Nhật/Hàn.
  - qz-python-019: select() chỉ giữ cột liệt kê, with_columns() giữ toàn bộ — đúng.
  - qz-python-020: is_null()/is_nan(), fill_null()/fill_nan() phân biệt null vs NaN — đúng.
  - qz-python-021: semi ≈ IN, anti ≈ NOT IN, không nhân dòng — đúng.
  - qz-python-022: cast(..., strict=True) ném ComputeError khi tràn Int16 (-32768..32767), strict=False → null — đúng.
  - qz-python-023: lambda late binding, sửa bằng b=b — đúng.
  - qz-python-024: is kiểm tra danh tính, == kiểm tra giá trị; intern -5..256 — đúng.
  - qz-python-025: collect() nạp RAM, sink_parquet() ghi streaming (chỉ LazyFrame) — đúng.
  - qz-python-026: group_by() không đảm bảo thứ tự, cần sort()/maintain_order=True, join theo khoá — đúng.
  - qz-python-027: generator dùng một lần, list() cạn iterator — đúng.
  - qz-python-028: sum().over("wh") giữ số dòng (window), group_by().agg() giảm chiều — đúng.
  → Không cần sửa câu nào. check-owned: OK (js/data/quiz-gaps.js).
- Lỗi validate.js còn lại không do file này: labs-sql-2.js lỗi cú pháp do nhánh chưa commit của agent khác (HEAD hợp lệ, AGENTS.md §3/§5 cấm sửa file người khác); index-light.js cũ vì build-light-index.js bị crash bởi labs-sql-2.js. Hai lỗi không tên quiz-gaps.js, không thể khắc phục trong quyền sở hữu của task này.
