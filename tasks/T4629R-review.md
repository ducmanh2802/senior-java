# T4629R — Fact-check nội dung mới của T4629

Status: DONE
Agent: opencode
Owns: `js/data/lessons-architecture.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4629 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- `lesson-architecture-022` (Event sourcing): sửa lỗi tên sự kiện `type (DEPOSIT/RWITHDRAW)` → `type (DEPOSIT/WITHDRAW)` ở phần "Sự kiện và replay" (dòng body). `RWITHDRAW` sai, không khớp phần còn lại của bài và test harness (mọi sự kiện đều dùng `WITHDRAW`).
- `lesson-architecture-021` (Hexagonal) và `lesson-architecture-022`: kiểm tra kỹ thuật toàn bộ (port/adapter, DIP, replay/snapshot/upcasting, mã Java, tính toán số dư) — không còn lỗi kiến thức. `related` (`architecture-010`, `architecture-027`) trỏ tới câu hỏi thực trong `q-system-design.js`. Markup sạch (không backtick, `${`, HTML, thẻ lẻ, ký tự lạ).
- Chạy `node scripts/test-lessons.js` cho cả 2 bài: reference pass 4/4, starter không pass → OK.
- Sinh lại `js/data/index-light.js` (`node scripts/build-light-index.js`) theo AGENTS.md mục 6 vì T4629 thêm 2 bài học mới.
- `node scripts/validate.js` → OK — không có lỗi. `node scripts/check-owned.js tasks/T4629R-review.md` → OK.