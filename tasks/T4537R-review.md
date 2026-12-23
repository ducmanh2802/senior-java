# T4537R — Fact-check nội dung mới của T4537

Status: DONE
Agent: opencode
Owns: `js/data/q-scm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4537 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check nội dung mới của T4537 trong `js/data/q-scm.js` (xem `git diff HEAD -- js/data/q-scm.js`). Đã kiểm tra kỹ thuật từng thay đổi:
- Dòng Invoice: "đề nghị thanh toán theo số đã giao" — đúng, hoá đơn là chứng từ yêu cầu thanh toán, không đổi tồn.
- Nhận thừa (520/500, +4%) với dung sai 2%: nhận tối đa 510, 10 cái vượt cần duyệt — tính đúng (500 × 1,02 = 510).
- Ví dụ FEFO chạy 20/12/2026, hạn tối thiểu 19/01/2027: lô A 25/01, B 10/02, C 25/02/2027 đều ≥ hạn tối thiểu; cum_before 0/120/270 → lấy 120/150/30 = 300 — tính đúng.
- Nhạy với thứ tự giao dịch: bình quân có, FIFO ít (tổng giá vốn kỳ không đổi khi tồn không âm, chỉ đổi giá gán mỗi xuất) — đúng.
- Thông tư 99/2025/TT-BTC thay 200/2014/TT-BTC từ 01/01/2026 — ĐÃ XÁC MINH THỰC qua công báo (bộ Tài chính ban hành 27/10/2025, hiệu lực 01/01/2026), nội dung đúng.

Không có lỗi kiến thức cần sửa (không chỉnh văn phong, độ dài, bố cục, không thêm/xoá mục, không sửa nội dung đã có ở HEAD).
validate.js: không báo lỗi nào tên `q-scm.js`; check-owned: OK (js/data/q-scm.js).
