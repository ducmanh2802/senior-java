# T4662R — Fact-check nội dung mới của T4662

Status: DONE
Agent: opencode
Owns: `js/data/labs-thread.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4662 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

lab-thread-097, lab-thread-098: không có lỗi kỹ thuật, markup hợp lệ (không backtick, không `${` trong nội dung đáp án), id tăng dần (096 → 097 → 098 sau HEAD). Các cơ chế nêu đúng: supplyAsync mặc định commonPool dùng chung với parallelStream, worker = CPU−1, socketRead RUNNABLE khi block I/O; synchronized instance serializes mọi id bất kể key, 199 BLOCKED + 1 RUNNABLE giữ lock trong socketRead là đúng pattern, pool DB còn rảnh ⇒ bottleneck là lock không phải DB. Không cần sửa.
