# T2949R — Fact-check nội dung mới của T2949

Status: DONE
Agent: opencode
Owns: `js/data/q-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2949 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa 3 câu hỏi mới (sql-128, sql-129, sql-130):

**sql-128 (latest per account - Window Function vs LATERAL):**
- Xóa artifact `82.` thừa trong nội dung (dòng 10934 cũ)
- Sửa index definition: thêm `NULLS LAST` cho `created_at DESC` để khớp với `ORDER BY created_at DESC NULLS LAST` trong query (trước đó index mặc định `NULLS FIRST` cho DESC, gây mismatch với query dùng `NULLS LAST`). Áp dụng cho: Tóm tắt, Cơ chế Window Function, Cơ chế LATERAL, So sánh hiệu năng, Lỗi hay gặp, Trả lời miệng, Ví dụ đời thực, Senior tip.

**sql-129 (keyset pagination):**
- Sửa `valid_cursor` subquery: dùng `COALESCE(status, '')` trong tuple comparison để NULL-safe (trước đó dùng tuple comparison thô `(created_at, status, id)` bị loại sai dòng có `status` NULL vì `NULL < 'value'` trả về UNKNOWN).
- Sửa forward pagination query: thêm `COALESCE(status, '')` trong tuple comparison.
- Sửa backward pagination query: thêm `COALESCE(status, '')` trong tuple comparison.
- Cập nhật "Trả lời miệng 1 phút" phản ánh fix COALESCE.

**sql-130 (declarative partitioning):** Không có lỗi kỹ thuật, nội dung chính xác.

validate.js không báo lỗi cho 3 câu hỏi này. Các lỗi khác (lessons-concurrency.js, lessons-jpa.js, quiz-java.js, projects.js, path.js) là pre-existing, không thuộc file q-sql.js.
