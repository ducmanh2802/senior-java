# T3320R — Fact-check nội dung mới của T3320

Status: DONE
Agent: opencode
Owns: `js/data/quiz.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3320 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- qz-sql-021: sửa lỗi chữ ngoại ngữ "Enough" → "đủ" trong explain ("…không Enough để khắc phục" → "…không đủ để khắc phục").
- Các id mới khác của T3320 trong quiz.js (qz-sql-022/024/027/029/030/031, qz-microservices-021..032, qz-jvm-047..056): đã fact-check kỹ thuật (Java 17/21, PostgreSQL 15, Kafka 3.x, Resilience4j, Spring Boot 3), markup OK (không backtick/`${` trong template literal, answer/options không đổi), không cần sửa.
- validate.js: quiz.js trong sạch. Lỗi còn lại là sd-problems.js (cú pháp 'ONLINE') và q-java.js (core-099…core-103) — file của task khác, không thuộc quyền sở hữu T3320R, không đục theo luật 3 AGENTS.md. build-light-index.js chưa chạy được do sd-problems.js lỗi cú pháp (nạp tất cả file qua vm.runInContext). index-light.js cũ do các task khác thêm câu hỏi; edit của T3320 chỉ đổi text explain nên không ảnh hưởng (index-light chỉ lưu id/topic/level).
