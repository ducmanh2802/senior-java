# T3656R — Fact-check nội dung mới của T3656

Status: DONE
Agent: opencode
Owns: `js/data/quiz-design.js`, `js/data/quiz-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3656 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- qz-banking-059 (js/data/quiz-design.js): T3656 đổi đáp án 0 và 3 thành mô hình an toàn (bảng idempotency chung, lưu key cùng transaction) nên `answer: [1, 2]` đã đúng, nhưng phần "Vì sao các phương án khác sai" vẫn nhắc văn bản cũ ("bảng key riêng", "Lưu key sau commit") — cơ chế nói ngược so với đáp án hiện tại. Đã sửa lại giải thích cho 2 đáp án này cho khớp với nội dung đáp án mới.
- qz-kotlin-074 (js/data/quiz-java.js): T3656 đổi `multi: true`/`answer: [0, 2]` thành `answer: 0` — đúng kỹ thuật (Kotlin `let` trả về kết quả lambda, không phải chuỗi gốc; lồng `let` là hợp lệ; `it` trong let trong thuộc let trong). Đã xóa "(Chọn 2)" và `multi` đi kèm. Không cần sửa thêm.
