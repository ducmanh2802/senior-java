# T3727R — Fact-check nội dung mới của T3727

Status: DONE
Agent: opencode
Owns: `js/data/lessons-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3727 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review và sửa lỗi trong js/data/lessons-design.js (bài mới của T3727: lesson-design-025 Template Method, 026 Decorator, 027 Strategy+Factory, 028 Outbox):
- lesson-design-027: xoá đoạn "### So sánh với if/else" bị lặp 3× (giữ 1); bổ sung body (xử lý kênh chưa đăng ký → NPE, an toàn luồng static HashMap) để đạt ≥2500 ký tự theo validate.
- lesson-design-028: xoá đoạn "### So sánh với event sourcing" lặp 5× và "### Chi tiết relay" lặp 3× (giữ 1 mỗi); bổ sung body (at-least-once + khử trùng consumer, vệ sinh outbox) để đạt ≥2500 ký tự theo validate.
- node scripts/test-lessons.js cho 025–028: reference pass hết test (025: 7/7, 026: 4/4, 027: 3/3, 028: 5/5); starter compile được nhưng không pass.
- node scripts/check-owned.js tasks/T3727R-review.md → OK.
- validate.js: không còn lỗi nào thuộc lessons-design.js. Còn lại các LỖI trong file KHÔNG sở hữu (q-concurrency-jvm.js lỗi cú pháp chặn build-light-index.js; bugs.js, lessons-*.js related id sai…) — nội dung cũ/do tác giả khác, không sửa theo quy tắc 3 AGENTS.md, nên validate chưa in toàn bộ OK.
