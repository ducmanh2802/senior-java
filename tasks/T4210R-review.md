# T4210R — Fact-check nội dung mới của T4210

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4210 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review diff T4210 trong `js/data/q-java.js` (6 chỗ đổi tên mục "### Ví dụ thực sự" → "### Ví dụ đời thực" theo tiêu chuẩn AGENTS.md mục 6; viết lại câu trả lời mẫu topic `modern` bỏ claim không chắc "ScopedValue chính thức từ Java 25 (JEP 506)"; viết lại câu trả lời record/DTO topic `spring`).

Kết quả fact-check:
- String templates: preview JDK 21 (JEP 430), preview lại JDK 22 (JEP 459), rút bỏ trước JDK 23 (JEP 465), không JDK chính thức nào có tính này → ĐÚNG.
- Record pattern, pattern matching switch, sequenced collections, virtual thread: final từ Java 21 → ĐÚNG.
- Structured concurrency / ScopedValue preview Java 21, cần --enable-preview, chưa khuyến khích production → ĐÚNG, an toàn.
- Spring Data JPA 3.0 hỗ trợ record constructor projection; Hibernate yêu cầu no-arg constructor, mutable state (dirty checking), proxy subclass cho lazy loading nên record (final, bất biến) không dùng làm entity → ĐÚNG.

Không tìm thấy lỗi kỹ thuật, markup, hoặc chữ nước ngoài lẫn vào trong phần diff T4210. Không sửa nội dung đã có ở HEAD. `node scripts/build-light-index.js`, `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/T4210R-review.md` → OK.
