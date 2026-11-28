# T2929R — Fact-check nội dung mới của T2929

Status: DONE
Agent: opencode
Owns: `js/data/lessons-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2929 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- lesson-design-019 (Strategy + Factory): Sửa 3 chỗ "fail an toàn" → "fail-safe" (thuật ngữ tiếng Anh chuẩn, tránh lẫn tiếng Việt trong cụm từ kỹ thuật). Nội dung kỹ thuật, markup, code/test đều đúng.
- lesson-design-020 (Outbox + Inbox): Không có lỗi. Kỹ thuật chính xác (dual-write, at-least-once relay, inbox dedup, effectively-once), markup đúng, code/test pass.
- node scripts/validate.js: OK (chỉ báo lỗi file khác q-frontend.js, index-light.js - không thuộc sở hữu).
- node scripts/test-lessons.js: lesson-design-019 và lesson-design-020 đều pass tất cả test.
