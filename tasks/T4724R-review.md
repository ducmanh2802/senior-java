# T4724R — Fact-check nội dung mới của T4724

Status: DONE
Agent: opencode
Owns: `js/data/labs-incident.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4724 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check hai lab mới (chỉ sửa nội dung thêm trong `git diff HEAD`):

- **lab-incident-086**: thêm dòng `- locked <0x00000006c0a12340>` vào frame `getPrice` của thread exec-42 trong jstack để khớp với khẳng định trong đáp án là lock id của thread nắm giữ khớp thread chờ; sửa định nghĩa WAITING (Object.wait() nhả monitor của đối tượng đó trước khi chờ, không phải "không giữ khóa nào"); sửa con số "pool treo trong vài phút" → 199 luồng × 30 giây ≈ gần 100 phút; bỏ chữ lẫn "Nguyên bản" → "Nguyên tắc", "Falsely assuming" → "Ngộ nhận".
- **lab-incident-087**: sửa Hikari active/idle bị ngược — kết nối bị rò vẫn bị Hikari tính là leased nên phải là total=20, **active=20, idle=0** (không phải active=0, idle=20); sửa artifact pg_stat_activity: cột `query` của phiên idle là truy vấn cuối (SELECT * FROM orders...) chứ không phải `<IDLE>`, và sửa mốc thời gian/tốc độ cho tự nhất quán (API xem đơn ~1 lần/9,5 phút, 20 kết nối rò từ 07:04:12 đến 10:04:42, request chờ timeout 30 giây vào 10:05:12 khớp log); sửa log Hikari theo định dạng thật (`Timeout failure stats`, bỏ metric bịa trong exception); sửa ý "chỉ đóng Connection là không đủ"; ghi đủ tên metric `hikaricp_connections_active/idle/pending`; sửa dấu hiệu rò rỉ từ "active=0 idle=max" thành active=max, idle=0 (phía Hikari) trong khi PostgreSQL nhàn rỗi; bỏ chữ lẫn "Nguyên bản", "which", "supplementary", "Falsely assuming".

`node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/T4724R-review.md` → OK.
