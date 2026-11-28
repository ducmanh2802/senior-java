# T2932R — Fact-check nội dung mới của T2932

Status: DONE
Agent: opencode
Owns: `js/data/labs-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2932 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 2 bài MỚI của T2932 (lab-sql-064, lab-sql-065). Kiến thức cốt lõi đúng; chỉ sửa lỗi số liệu tự mâu thuẫn trong artifact của lab-sql-065.

- **lab-sql-064** (OFFSET sâu / keyset pagination): không có lỗi kiến thức. Cơ chế OFFSET đọc-rồi-vứt, LIMIT không đẩy xuống dưới Index Scan khi có OFFSET, keyset `(created_at, id) < (:last)` + ORDER BY DESC, đánh đổi không nhảy trang — đều đúng. Không sửa.
- **lab-sql-065** (NOT IN với NULL): sửa mâu thuẫn số liệu trong artifact 1. Subquery `status='CANCELLED'` được mô tả chỉ trả `rows=1` (1 dòng NULL) trong khi artifact 3 lại ghi 157.883 đơn CANCELLED → tự mâu thuẫn, dễ gây hiểu nhầm. Đã sửa cho nhất quán:
  - artifact 1: Seq Scan orders `rows=1 → 157885`, `Rows Removed by Filter 61399999 → 61242115`, Hash `rows=1 → 157885`; sửa 2 dòng chú thích (danh sách con trả 157.885 dòng gồm 2 dòng customer_id NULL).
  - artifact 3: `count(*) cancelled_orders 157883 → 157885` (157.883 khách + 2 đơn NULL); `count(DISTINCT customer_id) IS NOT NULL = 157883` giữ nguyên; đẳng thức 2.000.000 − 157.883 = 1.842.117 vẫn đúng.
  - answer (mục Dẫn chứng), hint 2, rubric: đổi `Seq Scan orders rows=1 (NULL)` → `rows=157885 (có NULL)`.
  - Phần logic ba trị, NOT EXISTS, cách sửa, phòng ngừa: giữ nguyên (đúng).

Nghiệm thu: `node --check js/data/labs-sql.js` OK; `node scripts/validate.js` không báo lỗi nào cho `labs-sql.js` (các lỗi còn lại thuộc `q-frontend.js` — file của agent khác đang dở, không thuộc quyền sở hữu của task này nên không sửa theo luật 3). Không chạy git commit.
