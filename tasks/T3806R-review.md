# T3806R — Fact-check nội dung mới của T3806

Status: DONE
Agent: opencode
Owns: `js/data/q-security.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3806 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa 2 lỗi kỹ thuật trong 3 câu hỏi mới:

**security-145 (SSRF redirect chain):**
- Sửa phương thức `isInternalAddress`: `isSiteLocalAddress()` KHÔNG bao phủ RFC1918 IPv4 (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16). Hàm này chỉ dành cho IPv6 site-local (fec0::/10, deprecated). Thêm check RFC1918 thủ công cho IPv4 và xử lý đúng IPv6 unique-local (fc00::/7).

**security-146 (Jackson PTV + ObjectInputFilter):**
- Sửa tên method: `denyForExactBaseType` → `denyForBaseType` (method thực tế trong BasicPolymorphicTypeValidator.Builder).
- Sửa nhận định "mặc định DENIED": BasicPolymorphicTypeValidator trả về `Validity.INDETERMINATE` khi không khớp rule allow nào, không tự DENY. Để deny-by-default cần custom PTV (StrictPtv) hoặc dùng `.denyForBaseType(Object.class)`.
