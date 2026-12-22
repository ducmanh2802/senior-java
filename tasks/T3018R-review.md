# T3018R — Fact-check nội dung mới của T3018

Status: DONE
Agent: opencode
Owns: `js/data/lessons-db.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3018 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Sửa trực tiếp 2 lỗi văn bản trong nội dung mới của T3018 (hai bài học cuối file):
- lesson-db-032 (isolation level): dòng "phát hiện cácensi đường đọc/ghi xung đột" hỏng không có nghĩa → sửa thành "phát hiện xung đột đọc/ghi". Kiến thức khác đã xác nhận đúng: bảng 4 mức isolation (PG: READ COMMITTED mặc định, mỗi câu lệnh một snapshot; REPEATABLE READ một snapshot toàn transaction và ngăn lost update qua lỗi 40001; SERIALIZABLE qua SSI, abort 40001 serialization_failure, phải retry); READ UNCOMMITTED trong PG coi như READ COMMITTED; cách ngăn các hiện tượng; ví dụ chuyển tiền; lỗi hay gặp/pitfall/liên hệ phỏng vấn.
- lesson-db-033 (B-tree range search): từ lẫn tiếng Đức "zählen" → sửa thành "đếm". Kiến thức khác đã xác nhận đúng: tìm kiếm nhị phân ~ceil(log2(n+1)) bước; B-tree range search = tìm điểm bắt đầu (≈ chiều cao) rồi quét liên tục qua sibling pointers của leaf; planner chọn seq scan khi selectivity cao.
- Chạy `node scripts/test-lessons.js`: lesson-db-032 pass 5/5, lesson-db-033 pass 6/6 (reference pass hết, starter biên dịch được JDK 17 nhưng không pass, deterministic, không thread).
- `node scripts/validate.js`: không lỗi liên quan lessons-db.js / lesson-db-032 / lesson-db-033. `node scripts/check-owned.js tasks/T3018R-review.md` → OK.
- Không sửa: `index-light.js` (`build-light-index.js` thất bại do lỗi cú pháp sẵn có trong `lessons-api.js` — file agent khác, luật 3 không chạm); các LỖI còn lại của validate (`lessons-api.js`, `path.js`, `index-light` cũ) là của file người khác sở hữu, trước khi bắt đầu task, ghi vào đây thay vì tự sửa.
