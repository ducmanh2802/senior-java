# T4230R — Fact-check nội dung mới của T4230

Status: DONE
Agent: opencode
Owns: `js/data/q-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4230 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa (theo từng id, file `js/data/q-sql.js`):
- sql-157 (senior): Sai kỹ thuật — dạy `SUM(...) FILTER (...) OVER w` như hợp lệ PostgreSQL. PostgreSQL **KHÔNG** hỗ trợ FILTER với window function (chỉ dùng với aggregate trong GROUP BY), phải dùng `CASE WHEN`. Sửa q (bỏ chỉ dẫn dùng FILTER, dùng CASE WHEN), viết lại a (Ví dụ SQL dùng CASE WHEN; mục mới "FILTER không dùng được với window function" kèm SQL SAI/ĐÚNG; câu trả lời mẫu dùng CASE WHEN), sửa follow-up về FILTER.
- sql-159 (senior): Có từ nước ngoài "Gewinn" trong follow-up → đổi thành "lợi ích".
- sql-158 (lead): kỹ thuật đúng (partition key trong PK, BIGSERIAL/UUIDv7, pruning) → không sửa.

Không thêm/xoá mục, không sửa nội dung đã có ở HEAD.

Chú ý validate đầy: `node scripts/build-light-index.js` crash do lỗi cú pháp trước đó trong `js/data/lessons-api.js` (file của agent khác, không thuộc task này, không được sửa theo luật 3 AGENTS.md) ⇒ `node scripts/validate.js` đầy không thể in OK do `index-light.js` stale + lỗi lessons-api.js. `node scripts/validate.js q-sql.js` không báo lỗi nào tên `q-sql.js`; `node scripts/check-owned.js tasks/T4230R-review.md` → `check-owned: OK (js/data/q-sql.js)`.
