# T3040R — Fact-check nội dung mới của T3040

Status: DONE
Agent: opencode
Owns: `js/data/lessons-security.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3040 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Nội dung mới của T3040 chỉ thêm các sơ đồ `~~~flow` vào các bài học sẵn có (không thêm/sửa bài tập). Đã fact-check từng sơ đồ với nội dung bài học.

Lỗi đã sửa:
- `lesson-security-017` (rotate/refresh token): sơ đồ `rotate(token)` có mũi tên `ok --> reject: token mới về client` — cơ chế nói ngược (xoay vòng thành công lại trỏ tới "Từ chối"). Đã xoá mũi tên sai; `ok` vẫn là nút thành công (đến từ `match -> ok: khớp`), `reuse --> reject` giữ nguyên (tái sử dụng → thu hồi chuỗi + từ chối).

Các sơ đồ còn lại (token bucket, check phân quyền, AES-GCM, SSRF, pepper, dummy hash, kid) đúng kỹ thuật, khớp nội dung bài học, cú pháp hợp lệ — không sửa.

Nghiệm thu: `node --check` OK; `node scripts/validate.js` không có lỗi cho `lessons-security.js` (các lỗi còn lại thuộc `lessons-concurrency.js`/`lessons-spring.js` của agent khác); `node scripts/test-lessons.js lesson-security-017` → 9/9 PASS.
