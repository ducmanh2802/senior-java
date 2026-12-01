# T3034R — Fact-check nội dung mới của T3034

Status: DONE
Agent: opencode
Owns: `js/data/lessons-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3034 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã review toàn bộ thay đổi của T3034 trong `js/data/lessons-jvm.js` (7 flow diagram mới thay thế text diagram cũ). Kết quả:
- `node scripts/validate.js` → OK
- `node scripts/test-lessons.js` → 543/543 bài tập pass
- Tất cả 7 flow diagram tuân thủ cú pháp AGENTS.md (title, dir, node id[label], edge a -> b: label, group)
- Nội dung kỹ thuật chính xác: GC root path, leak detection qua live set, CPU profiling workflow, negative caching leak, lock wait graph deadlock vs contention, HikariCP pool exhaustion, circular wait deadlock
- Không có lỗi API/flag bịa, mặc định sai, cơ chế ngược, số liệu vô căn cứ, lỗi markup, hay chữ nước ngoài lẫn vào

→ **không có lỗi**
