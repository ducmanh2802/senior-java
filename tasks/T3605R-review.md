# T3605R — Fact-check nội dung mới của T3605

Status: DONE
Agent: opencode
Owns: `js/data/q-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3605 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã fact-check nội dung mới của T3605 trong `js/data/q-microservices.js` (diff vs HEAD chỉ gồm 1 dòng `seen` cho `microservices-004`):
- Đã sửa: không có lỗi kỹ thuật — schema `seen` hợp validator (company NAB, year 2025, round technical, url https không có space/parenthesis); URL đã kiểm tra mở được trên viblo.asia; id câu hỏi không đổi (156 = 156, không thêm câu mới).
- Không sửa nội dung đã có ở HEAD (q, a, follow, tags, refs của microservices-004 giữ nguyên).
- node --check js/data/q-microservices.js: OK; node scripts/validate.js: OK.
