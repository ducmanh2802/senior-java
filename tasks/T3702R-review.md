# T3702R — Fact-check nội dung mới của T3702

Status: DONE
Agent: opencode
Owns: `js/data/sd-problems.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3702 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Review sd-108, sd-109 (js/data/sd-problems.js, nội dung mới của T3702): không có lỗi kiến thức cần sửa. API S3 presigned (SDK v2), multipart 5 MiB/ETag, Hạn giữ/tombstone, HMAC-SHA256 (Java 17), Luhn, segment bất biến đúng kỹ thuật; số liệu ước lượng tự kếDouble-check tính toán khớp (600 GB/ngày, 54/108 TB, 8,6 triệu dòng, 17 triệu dòng/ngày, tỷ lệ 10.000× và 50×).
- Markup: 2 ~~~flow và 2 ~~~seq parse được bằng js/core/diagram.js; không backtick, không ${, không ký tự lạ; id liên kết api-059, security-047, security-021 có thật trong ngân hàng.
- node scripts/validate.js → OK; node scripts/check-owned.js tasks/T3702R-review.md → OK. Không sửa nội dung đã có ở HEAD, không thêm/xoá mục.
