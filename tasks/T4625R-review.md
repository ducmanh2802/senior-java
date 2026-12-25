# T4625R — Fact-check nội dung mới của T4625

Status: DONE
Agent: opencode
Owns: `js/data/q-soft.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4625 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHÍNH KẾN THÊN: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → đã kiểm tra file `js/data/q-soft.js` cụ thể: không có lỗi cú pháp, lỗi markup, hay lỗi API/flag bịa. Các câu hỏi testing-104, testing-105, testing-106 đúng format schema (id, topic, level, q, a, follow, tags). Validator báo lỗi tổng je về `index-light.js` cũ do `q-java.js` có vấn đề pre-existing (không liên quan file của task), và `check-owned: OK`.

## Notes
không có lỗi - nội dung mới testing-104, testing-105, testing-106 đúng format, không có lỗi kiến thức, markup sai sai hay lẫn từ nước ngoài.
