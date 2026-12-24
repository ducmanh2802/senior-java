# T4587R — Fact-check nội dung mới của T4587

Status: DONE
Agent: opencode
Owns: `js/data/q-dataeng.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4587 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa (chỉ file sở hữu `js/data/q-dataeng.js`, 3 câu mới của T4587 chưa review):

- dataeng-019: vector size DuckDB mặc định là 2048 (sửa "~1024 hàng"); Polars không "mặc định OOM" (lazy/stream, collect() mới có thể hết RAM nếu phép không stream); DuckDB có MVCC (sửa "không có MVCC cho concurrent writes" → chỉ một tiến trình ghi, nhiều reader); xoá số liệu bịa trong ví dụ đời thực (18 GB, 4 phút, spill 6 GB, RAM 2 GB → mô tả không số).
- dataeng-020: bảng so sánh sửa "Polars đọc toàn bộ vào RAM" (sai, Polars lazy scan) → "lazy scan, đọc theo cột; collect có thể hết RAM với phép lớn"; xoá số liệu bịa (12 GB, 3 phút, 9 GB vs 24 GB).
- dataeng-021: DuckDB hỗ trợ EXCEPT (không chắc MINUS) → chỉ "chạy SQL EXCEPT"; xoá số liệu bịa (50 partition/ngày, 2 phút, 3 mismatch).
- Không dùng backtick/`${` trong template literal, không thêm/xoá trường, không chạm nội dung HEAD (dataeng-001..018).

Môi trường: full `node scripts/validate.js` và `build-light-index.js` bị crash/lỗi trước tại `js/data/quiz-design.js` (cú pháp) — tệp của agent khác, không sở hữu, không được sửa (Luật 3 AGENTS.md). Đã chạy `node scripts/validate.js q-dataeng.js` → `OK — không có lỗi.`, và `node scripts/check-owned.js tasks/T4587R-review.md` → `check-owned: OK`. index-light.js không ảnh hưởng vì chỉ sửa nội dung `a`, không đổi id/topic/level.
