# T3195R — Fact-check nội dung mới của T3195

Status: DONE
Agent: opencode
Owns: `js/data/q-security.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3195 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã review toàn bộ nội dung mới của T3195 trong file sở hữu `js/data/q-security.js` (câu `security-099`, level lead: incident response / data breach) và các đổi liên của T3195 liền kế (seq diagram quanh `security-100`: khôi phục dấu tiếng Việt "duoi 60 giay"→"dưới 60 giây", "kem"→"kèm").

Không tìm thấy lỗi kiến thức:
- NIST SP 800-61 sáu giai đoạn đúng (Prepare, Detect & Analyze, Containment, Eradication, Recovery, Post-incident).
- GDPR thông báo cơ quan quản lý dưới 72 giờ đúng (Art. 33).
- Chain of custody, dữ liệu volatile (RAM, kết nối, process, file mở), jstack PID, jmap -dump, hash SHA-256 đều đúng.
- Sơ đồ `~~~seq` hợp lệ: 5 actors, mọi bước ≤ 60 ký tự, cú pháp `->`/`-->`/`note A..B` đúng.
- Không có backtick/`${` trong template literal; markup (`###`, `-`, `| table |`) hợp lệ.

Không sửa thêm nội dung theo quy tắc "không chỉnh văn phong/độ dài/bố cục": chỉ dấu phiếu thiếu khoảng cách trong "thiệt hại,eradication" (xuất hiện 2 lần) bị bỏ qua vì không phải lỗi kiến thức/markup.

Đã chạy `node scripts/build-light-index.js` (quy tắc 6: index-light.js hiện mới). `node scripts/validate.js`: không báo lỗi nào về `q-security.js`/`security-099`. Lỗi còn lại (`lessons-nextjs.js`, `related-index.js` cũ, `path.js`) nằm trong file của các agent khác, không do T3195 và không được tôi sửa (quy tắc 3); đã xác nhận qua `bash scripts/verify-staged.sh HEAD` → OK, nghĩa là lỗi đó tồn tại trước nội dung của T3195.
