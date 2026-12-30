# T4720R — Fact-check nội dung mới của T4720

Status: DONE
Agent: opencode
Owns: `js/data/q-patterns.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4720 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 4 câu mới của T4720 trong `js/data/q-patterns.js` (patterns-029..032): không có lỗi kiến thức (Java 17/21, Spring Boot 3.x, Hibernate 6/JPA, H2/PostgreSQL, HikariCP, Spring AOP/@Transactional, CGLIB, OSIV, Little's Law, các phép tính phí/thuế và số liệu đều đúng; không bịa API; refs hợp lệ).

- patterns-029 (Builder): không có lỗi.
- patterns-030 (Decorator): không có lỗi.
- patterns-031 (Template Method vs Strategy): không có lỗi.
- patterns-032 (Mediator/Repository/Unit of Work): sửa 1 lỗi chữ nghĩa kỹ thuật: liệt kê công việc DB trong tx1 ghi "resource, reserve, save" → "reserve, save" (không có bước resource).

Ghi chú: `node scripts/check-owned.js tasks/T4720R-review.md` → `check-owned: OK (js/data/q-patterns.js)`. `node scripts/validate.js` hiện còn lỗi ở `js/data/sdlc.js` (sdlc-014, ký tự Hán ở dòng 12213) do file của agent khác đang sửa dở trong worktree, không thuộc file task này sở hữu nên không sửa.
