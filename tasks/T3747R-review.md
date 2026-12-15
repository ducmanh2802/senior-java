# T3747R — Fact-check nội dung mới của T3747

Status: DONE
Agent: opencode
Owns: `js/data/lessons-jpa.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3747 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Đã fact-check toàn bộ nội dung MỚI của T3747 trong `js/data/lessons-jpa.js` (chỉ `lesson-jpa-037`, `lesson-jpa-038`; đối chiếu Hibernate 6 User Guide/Javadoc/mã nguồn `SessionImpl`/`AbstractEntityEntry`, cơ chế `@Version` timestamp). Không sửa nội dung ở HEAD, không thêm/xoá mục.
- `lesson-jpa-037` — sửa 2 lỗi:
  - Cụm lẫn tiếng Anh chưa hoàn chỉnh "hai query/two transaction" → "hai query/hai transaction".
  - "bật read-only bằng hint mặc định cho cả Session" → nêu đúng API `setDefaultReadOnly(true)` (đây là method đặt mặc định của Session, không phải query hint). Các khẳng định còn lại đã kiểm chứng đúng: hint `org.hibernate.readOnly`, `session.setReadOnly`, `@Immutable` bỏ snapshot/bỏ qua dirty checking, và `setReadOnly(entity,false)` chụp snapshot theo trạng thái hiện tại tại thời điểm chuyển (khớp mã nguồn Hibernate 6.5).
- `lesson-jpa-038` — sửa lỗi cơ chế ở phần tóm tắt, trả lời mẫu và câu trắc nghiệm: bản cũ nói hai transaction "đọc cùng mốc và ghi trong cùng một giây/ô thời gian" thì version mới bằng nhau "nên điều kiện vẫn khớp" — thiếu tiền đề quyết định. Thực tế lost update chỉ lọt lưới khi lần ghi đầu vẫn nằm trong cùng ô thời gian với mốc version đã đọc (version mới vẫn bằng mốc cũ); nếu hai lần ghi cùng giây khác với giây của mốc đã đọc, người ghi sau vẫn bị phát hiện xung đột (đúng như đoạn "Lưu ý điểm tinh vi" trong thân bài đã nêu). Đã bổ sung tiền đề này vào: `**Tóm tắt:**`, `### Trả lời mẫu khi phỏng vấn`, câu `check` 1 (`q`), đáp án đúng + `explain` của câu `check` 3 (MySQL TIMESTAMP).
- Kiểm tra: `node --check js/data/lessons-jpa.js` OK; `node scripts/test-lessons.js lesson-jpa-037` PASS 5/5; `node scripts/test-lessons.js lesson-jpa-038` PASS 5/5; `node scripts/check-owned.js tasks/T3747R-review.md` → `check-owned: OK`.
- `node scripts/validate.js`: không có lỗi thuộc `lessons-jpa.js`/`lesson-jpa-037`/`lesson-jpa-038`; toàn cục còn lỗi ở các file không sở hữu đang được agent khác sửa dở trong cùng worktree (`lessons-sql.js`/`q-sql.js`, `lessons-spring.js`, `index-light.js` cũ) nên chưa thể in OK toàn cục — integrator cần chạy lại sau khi các file đó ổn định (và build lại index) trước khi commit.
