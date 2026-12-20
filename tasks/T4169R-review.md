# T4169R — Fact-check nội dung mới của T4169

Status: DONE
Agent: opencode
Owns: `js/data/quiz-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4169 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức trong nội dung mới T4169 (qz-core-075…084 trong js/data/quiz-java.js): hợp đồng equals/hashCode, String immutable, Integer cache/== vs unboxing, ghi đè ném checked exception rộng hơn, try-with-resources resource effectively final, mảng generic type erasure, final class/method, truyền tham trị + Integer immutable, checked exception trong lambda, final/static đều đúng Java 17. ID không trùng HEAD (cuối HEAD là qz-core-074), cross-ref qz-core-062/064 tồn tại, markup không có backtick/`${`, câu multi có "(Chọn 2)" khớp độ dài answer. validate.js → OK, check-owned → OK. Không chỉnh văn phong/độ dài/bố cục theo quy định task.
