# T4090R — Fact-check nội dung mới của T4090

Status: DONE
Agent: opencode
Owns: `js/data/q-english.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4090 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa 3 lỗi trong 4 câu hỏi mới (english-343..346):
- english-343: Xoá comment nội bộ "SAY:" trong code example (dòng 19642)
- english-346: Xoá ghi chú nội bộ "Không dùng virtual threads (cấm trong chủ đề này)" khỏi Tóm tắt
- english-346: Sửa typo "moves" → "move" trong phần Cơ chế GC
- english-346: Xoá comment nội bộ "SAY:" trong code example (dòng 19872)
Nội dung kỹ thuật của 4 câu hỏi đều ĐÚNG (HashMap contract, system architecture tracing, compensating transaction, GC profiling). Không có lỗi kiến thức, không có ký tự nước ngoài lẫn vào, markup hợp lệ.
