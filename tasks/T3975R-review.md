# T3975R — Fact-check nội dung mới của T3975

Status: DONE
Agent: opencode
Owns: `js/data/q-kotlin.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3975 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Fact-check 4 đoạn mới trong `git diff HEAD -- js/data/q-kotlin.js` (phần "Trả lời mẫu" của kotlin-036, kotlin-019, kotlin-039, kotlin-040):
- kotlin-036: requireNotNull() cho phần tử bắt buộc, filterNotNull() cho phần tử hợp lệ bỏ qua, sao chép sang danh sách Kotlin read-only, contract test fixture null — đúng kỹ thuật, không sửa.
- kotlin-019: virtual thread giữ ThreadLocal nên @Transactional JDBC rollback đúng; coroutine suspend mất ThreadLocal cần truyền MDC/SecurityContext rõ ràng — đúng kỹ thuật, không sửa.
- kotlin-039: Kotlin source có thể gắn annotation Java (JSpecify/Jakarta/Spring), Java caller đọc từ bytecode; hạn chế default argument nullable ở API Java-facing — đúng kỹ thuật, không sửa.
- kotlin-040: cancellation cooperative, blocking JDBC/HTTP không tự dừng, dùng use/finally + timeout + isActive — đúng kỹ thuật, không sửa.

Không có lỗi kiến thức, markup, backtick, `${`, hoặc chữ nước ngoài trong phần mới. Không thêm/xoá câu hỏi, không sửa nội dung đã có ở HEAD.
node scripts/check-owned.js tasks/T3975R-review.md → check-owned: OK (js/data/q-kotlin.js).
node scripts/validate.js không in OK toàn cục do lỗi trước đó trong file KHÔNG sở hữu: q-remote.js (working tree của agent khác) bị syntax error tại dòng 5385, làm crash build-light-index.js → index-light "đã cũ"; cùng lỗi related id của upwork. Tất cả không liên quan kotlin và tôi không được chạm (luật 3 AGENTS.md). Validate không báo lỗi nào thuộc kotlin.
