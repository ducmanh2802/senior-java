# T3810R — Fact-check nội dung mới của T3810

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3810 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- qz-testing-081: sửa `findById(99)` thành `findById(99L)` trong phương án đúng (tham số `Long`, nhất quán với phần đầu câu hỏi).
- qz-testing-086: bổ sung yêu cầu nested **static** cho `@TestConfiguration` (phương án đúng, phần giải thích và Senior tip — cơ chế phát hiện của Spring Test/Boot chỉ tự nhận nested static class); sửa Senior tip: bỏ khẳng định sai "cấu hình nested ở lớp cha vẫn được tính khi thừa kế" — thực tế (Boot 3.x/Framework 6.x) nested ở lớp cha thường không tự được phát hiện nếu lớp cha chưa khai báo qua `@ContextConfiguration`/`@Import`.
- qz-testing-089: sửa tên biến môi trường bịa `TESTCONTAINERS_REUSE_ENABLED=true` thành đúng `TESTCONTAINERS_REUSE_ENABLE=true` (theo tài liệu chính thức Testcontainers Java; không có biến *_ENABLED).
- qz-testing-090: sửa chữ tiếng Anh lẫn vào "mock behave" thành "mock hoạt động".
- Các câu mới còn lại (082–085, 087, 088) đã đối chiếu tài liệu chính thức (JUnit 5 `EnumSource`/`assertThrowsExactly`, Mockito `RETURNS_DEFAULTS`/`RETURNS_SELF`/`thenAnswer`, Testcontainers `disabledWithoutDocker`) — không có lỗi kiến thức.
- Kiểm tra: `node --check js/data/quiz-spring.js` OK; `node scripts/check-owned.js tasks/T3810R-review.md` → `check-owned: OK`. `node scripts/validate.js` toàn cục vẫn báo lỗi ở file không sở hữu do agent khác đang sửa dở trong worktree dùng chung (`labs-thread.js` lỗi cú pháp, `index-light.js`/`related-index.js`/`search-index.js` cũ) — không lỗi nào thuộc `quiz-spring.js`; integrator cần build lại các index khi tích hợp.
