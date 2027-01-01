# T4838R — Fact-check nội dung mới của T4838

Status: DONE
Agent: opencode
Owns: `js/data/q-sysadmin.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4838 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Phạm vi: review toàn bộ nội dung mới `js/data/q-sysadmin.js` (001–040). HEAD có 001–032; T4838 thêm 033–040 và re-format lại file (đã giữ nguyên nội dung câu cũ). Không sửa nội dung của HEAD, không thêm/bớt câu.

Lỗi đã sửa:
- sysadmin-011: `ip routing` nằm dưới `interface Vlan10` trong ví dụ L3 switch/SVI — `ip routing` là command global IOS, không phải subcommand interface. Đã chuyển ra cấp global trước khi tạo SVI.
- sysadmin-011: phần "Ví dụ đời thực" có câu tiếng Anh lẫn ("Actually mismatch caused leak.") và mechanism không khớp triệu chứng (camera rơi vào VLAN server 30). Đã viết lại: frame untagged bị hiểu native 1 (A) vs 40 (B), traffic camera rơi vào VLAN 1/native ở một phía → lộ ra ngoài VLAN 40; đồng bộ lại triệu chứng ở đầu đoạn.
- sysadmin-013: dòng "Ghi log rule" sai markup `{{-j LOG ...}}` (thiếu command/chain, chỉ có `-j LOG`). Đã viết thành 2 rule đầy đủ: `iptables -t filter -A INPUT -p tcp --dport 443 -j LOG ...` rồi `-j DROP`.
- sysadmin-019: 4740 được ghi trên DC xử lý việc khóa, không phải "PDC emulator tổng hợp sự kiện khóa". Sửa ở Tóm tắt, glossary và bước 2 ("Trên DC xử lý khóa (thường tra PDC emulator để nhanh) hoặc collector WEF"); khuyến nghị tra tất cả DC/WEF/SIEM.
- sysadmin-020: typo "signging" → "signing" (mẫu trả lời phỏng vấn).

Kiểm tra lại: không còn lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế ngược, số liệu vô căn cứ) ở các câu còn lại; markup `~~~flow/~~~text/~~~bash` hợp lệ; không có chữ nước ngoài lẫn.

Kết quả:
- `node scripts/validate.js` → OK — không có lỗi.
- `node scripts/check-owned.js tasks/T4838R-review.md` → check-owned: OK (js/data/q-sysadmin.js).
- `node --check js/data/q-sysadmin.js` → SYNTAX_OK.

Lưu ý (không thuộc file sở hữu): `related-index.js`/`search-index.js` báo "đã cũ" — do các file data khác đang modified trong worktree, không phải lỗi của file này; không rebuild vì không sở hữu.
