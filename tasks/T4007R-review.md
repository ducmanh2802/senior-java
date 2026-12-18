# T4007R — Fact-check nội dung mới của T4007

Status: DONE
Agent: opencode
Owns: `js/data/labs-thread.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4007 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi kỹ thuật đã sửa trong `js/data/labs-thread.js` (nội dung mới lab-thread-075..078):

- **lab-thread-076:** Xóa 4 dòng rác diff leak (`4780:`–`4783:`) vào template literal artifact.
- **lab-thread-076:** Sửa fences hỏng `~~yaml`/`~~` → `~~~yaml`/`~~~` trong "Cách 3".
- **lab-thread-076:** Sửa số liệu HikariCP vô căn cứ (active=30/idle=0/pending=170 mâu thuẫn với 199 thread BLOCKED trước getConnection) → active=1/idle=29/pending=0 qua scenario, artifact, câu hỏi, hints, answer, rubric.
- **lab-thread-076 "Cách 3":** Thay config sai `jakarta.persistence.query.timeout` (không ảnh hưởng JdbcTemplate) bằng `jdbcTemplate.setQueryTimeout(5)` trong `~~~java`, cập nhật văn bản đi kèm cho khớp.
- **lab-thread-077:** Nhất quán timeline shutdown: `awaitTermination(60, SECONDS)` + "pod không thoát sau 60 giây" → 30s (khớp log 22:15:10 → 22:15:40 và jstack comment) trong scenario, artifact on-call comment, và answer "SIGKILL sau 60s" → 30s.

Validate: `node scripts/validate.js` → OK (lỗi còn lại `labs-thread-test.js` chưa khai báo manifest là pre-existing, không thuộc file task, không sửa). `check-owned: OK`.
