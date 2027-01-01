# T4839R — Fact-check nội dung mới của T4839

Status: DONE
Agent: opencode
Owns: `js/data/q-sysadmin.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4839 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 041–048 (nội dung mới của T4839). Chỉ sửa lỗi kỹ thuật/số liệu, không đổi văn phong/độ dài/bố cục.

- **042** — timeline không khớp SLA: ticket mở 08:35, SLA khôi phục 4 giờ → 11:35 mới là 3 giờ, không "đã quá". Đã đổi 11:35 → 12:40; các mốc 14:00/15:35/17:00 và tổng 7 giờ vẫn khớp.
- **047** — danh mục ứng dụng tự mâu thuẫn: "12 ứng dụng" nhưng 3 replatform + 10 retire/retain + 5 nghiên cứu = 18. Đã đổi "danh mục 12 ứng dụng" → "danh mục 18 ứng dụng"; "12 ứng dụng trọng yếu" ở mở bài giữ là tập con trọng yếu.
- **048** — định nghĩa UC sai so với ITIL: "UC là thời gian chờ vendor/third party" → "UC là hợp đồng nền tảng (underpinning contract) với vendor/third party, quy định thời gian phản hồi/khôi phục của họ".
- **041, 043, 044, 045, 046** — đọc kỹ, không tìm thấy lỗi kỹ thuật/số liệu/markup: định nghĩa MTTD/MTTA/MTTR, RHCSA/EX200, RHCE/EX294, CCNA 200-301, SAA-C03, AZ-104 (hiệu lực 1 năm, gia hạn miễn phí), `df -P -x tmpfs -x devtmpfs`, bảng TCO 100/100, 4 IT/120 người dùng/3 hệ thống... Không sửa.

Kiểm tra: `node --check js/data/q-sysadmin.js` OK; `node scripts/validate.js` → `OK — không có lỗi.` (chỉ cảnh báo có sẵn ngoài file); `node scripts/check-owned.js tasks/T4839R-review.md` → `check-owned: OK`; `node scripts/check-links.mjs q-sysadmin.js` → 10 links, 0 hỏng. Không commit, không sửa file khác.

Lưu ý diff: working tree đã dùng LF, HEAD dùng CRLF (do lần chạy trước), nên `git diff` hiện nhiều dòng; `git diff -w` cho thấy nội dung 001–040 không thay đổi, chỉ 041–048 là nội dung mới + 3 sửa trên.
