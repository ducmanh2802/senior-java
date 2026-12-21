# T4204R — Fact-check nội dung mới của T4204

Status: DONE
Agent: opencode
Owns: `js/data/q-frontend.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4204 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed nội dung mới của T4204 (frontend-056 → frontend-061, diff chỉ thêm, không sửa nội dung HEAD). Kết quả: không có lỗi kiến thức — Java 17/21, Spring Boot 3.x, Jakarta Bean Validation, Vue 3/Pinia, CORS, ProblemDetail RFC 9457, BroadcastChannel, keyset pagination, optimistic locking đều đúng. Markup hợp (validate OK, không backtick lỗi, không `${` chưa escape, không chữ Trung/Nhật/Hàn). Không cần sửa, không thêm/xoá mục.