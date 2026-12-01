# T3009R — Fact-check nội dung mới của T3009

Status: DONE
Agent: opencode
Owns: `js/data/lessons-jpa.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3009 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check nội dung MỚI (lesson-jpa-029..032). Sửa lỗi kiến thức (không đụng văn phong/bố cục):

- **lesson-jpa-029 (StatelessSession)** — 3 lỗi kỹ thuật:
  1. API bịa: `(JPA: EntityManagerFactory.createStatelessEntityManager())` không tồn tại trong JPA → sửa thành `(Hibernate: SessionFactory.openStatelessSession())` (đúng cách lấy StatelessSession).
  2. Cơ chế nói ngược về @Version: bài viết "StatelessSession không tự tăng version, phải tự quản" / gợi ý dùng `session.update(entity, LockModeType.OPTIMISTIC_FORCE_INCREMENT)`. Thực tế (Hibernate 6, `StatelessSessionImpl.doUpdate`) `update()` **tự tăng @Version** và thêm `WHERE version=?` (0 row → `StaleObjectStateException`); không có overload `update(entity, LockModeType)`. Đã sửa body, mục "Khi nào KHÔNG dùng", "Lưu ý", ví dụ, trả lời mẫu, liên hệ phỏng vấn, và 1 đáp án check.
  3. Bỏ mệnh đề sai "@DynamicUpdate ... (trừ khi entity có @DynamicUpdate và bạn tự so sánh)" (không có snapshot thì @DynamicUpdate không thể biết cột đổi).
  - Bài tập mô phỏng giữ nguyên hành vi (version không đổi) nhưng chỉnh câu chữ để không khẳng định sai "StatelessSession không tự quản version".
- **lesson-jpa-030 (OPTIMISTIC / OPTIMISTIC_FORCE_INCREMENT)** — không có lỗi kiến thức (tên LockModeType, hành vi lúc flush, so sánh pessimistic đều đúng).
- **lesson-jpa-031 / 032** — không có lỗi kiến thức (mặc định update all columns; dynamic-update chỉ cột đổi; @Version tăng khi UPDATE thành công; 0 row → StaleObjectStateException). Phần chữ không dấu và lặp section là lỗi văn phong/bố cục — ngoài phạm vi fact-check nên KHÔNG sửa.

Nghiệm thu:
- `node --check js/data/lessons-jpa.js` → OK.
- `node scripts/test-lessons.js` → 545/545 pass.
- `node scripts/validate.js`: **0 lỗi ở lessons-jpa.js**. Validate chưa in "OK — không có lỗi." vì còn lỗi ở `lessons-concurrency.js` (file của task khác, đang sửa dở trong working tree) — không thuộc quyền sở hữu của task này.
