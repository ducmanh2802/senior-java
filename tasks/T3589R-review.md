# T3589R — Fact-check nội dung mới của T3589

Status: DONE
Agent: opencode
Owns: `js/data/q-patterns.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3589 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- patterns-008 (Template Method vs Strategy): sửa 1 lỗi ngược cơ chế — bản cũ nói `InputStream.read()` là "khung đọc một khối"; thực tế `read()` không tham số là bước nguyên thủy abstract (đọc một byte, subclass hiện thực), còn khung đọc khối là `read(byte[] b, int off, int len)` với hiện thực mặc định lặp gọi `read()`. Đã viết lại đúng câu đó, giữ nguyên các ví dụ còn lại (`AbstractApplicationContext.refresh()`, `Collections.sort`/`Comparator`, `JdbcTemplate` callback).
- patterns-007: không có lỗi kỹ thuật (Stack extends Vector/fragile base class, is-a/has-a, Liskov đều đúng).
- patterns-009: không có lỗi (ApplicationEvent đồng bộ cùng transaction/chỉ trong một instance, `@TransactionalEventListener(AFTER_COMMIT)`, partition/offset/consumer group, transactional outbox; `KafkaTemplate.send(...).whenComplete(...)` + `getRecordMetadata().offset()` đúng với Spring Kafka 3.x/Spring Boot 3.x).
- patterns-010: không có lỗi (record từ Java 16, thành phần final, compact constructor chạy trước gán giá trị, không hợp JPA entity; Builder/telescoping đúng bản chất).
- patterns-011: không có lỗi (định nghĩa seam/Sprout Method/Wrap Method của Feathers đúng hướng; ví dụ seam và mầm nhất quán).
- patterns-012: không có lỗi (CODEOWNERS/CI/static analysis đúng khái niệm; chữ ký `jdbcTemplate.query(sql, rowMapper, args...)` tham số hóa có thật).
- Kiểm tra: `node --check js/data/q-patterns.js` OK; `node scripts/check-owned.js tasks/T3589R-review.md` → `check-owned: OK (js/data/q-patterns.js)`. `node scripts/validate.js` toàn cục hiện báo lỗi ở file không sở hữu (`quiz-patterns.js` qz-patterns-018 inline code chứa `{ }` lồng, `index-light.js` cũ) do các agent khác đang sửa cùng worktree — không thuộc phạm vi T3589R, integrator xử lý khi tích hợp (chạy lại validate lần đầu cho OK, chỉ còn 2 cảnh báo index cũ).
