# T4598R — Fact-check nội dung mới của T4598

Status: DONE
Agent: opencode
Owns: `js/data/q-dataeng.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4598 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

dataeng-022: bảng thiết kế ghi `is_current | boolean` nhưng Oracle SQL không có kiểu BOOLEAN cho cột bảng (chỉ PL/SQL), còn mã MERGE dùng `'Y'`/`'N'` → sửa thành `cờ 'Y'/'N' tiện lọc (Oracle SQL không có kiểu BOOLEAN)`.
dataeng-023, dataeng-024: không có lỗi kiến thức, markup, hay từ nước ngoài lẫn vào.
LỖI còn lại của `node scripts/validate.js` nằm ở `q-python.js` (python-047/048/049 backtick), file không thuộc task này nên không sửa (luật 3 AGENTS.md). check-owned: OK cho js/data/q-dataeng.js.
