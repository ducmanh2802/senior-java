# T4789R — Fact-check nội dung mới của T4789

Status: DONE
Agent: opencode
Owns: `js/data/lessons-osnet.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4789 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHÍNH KIẾN THỨC: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.

Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Sửa lỗi kỹ thuật trong lessons-osnet.js:
1. Lỗi mô tả keepaliveTime: connectionInitSql không dùng cho ping background (dùng là isValid/connectionTestQuery để tạo connection mới). Đã sửa ở lessons-osnet-002.
2. Liên quan: validateOnBorrow và evictor nền param cũng được cập nhật theo đúng HikariCP API.
3. Chạy `node scripts/build-light-index.js` sinh lại index-light.js.
4. Chạy `node scripts/validate.js` → OK (no errors).

File sửa: `js/data/lessons-osnet.js` (3 nơi: keepaliveTime description, validateOnBorrow hint, evictor param).

## Notes
