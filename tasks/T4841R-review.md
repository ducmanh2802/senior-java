# T4841R — Fact-check nội dung mới của T4841

Status: DONE
Agent: opencode
Owns: `js/data/lessons-sysadmin.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4841 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã rà soát toàn bộ nội dung mới của T4841 trong `js/data/lessons-sysadmin.js` (lesson-sysadmin-004, -005, -006) theo mục 4–6 và 12 AGENTS.md. Không sửa mục nào đã có ở HEAD; chỉ thêm/sửa trong 3 bài mới. Không thêm/xoá mục, không đổi văn phong/độ dài/bố cục.

### Lỗi kỹ thuật đã sửa (theo id)

- `lesson-sysadmin-005` (RAID) — **sai số liệu dung lượng**: câu "Với 4 ổ 4 TB: ... RAID 1 (2 ổ) = 4 TB ..." mâu thuẫn (4 ổ RAID 1 là 2 cặp mirror = 8 TB). Đã sửa thành "RAID 1 (2 cặp mirror) = 8 TB".
- `lesson-sysadmin-005` — **mô tả write penalty RAID 6 không khớp số**: câu cũ "RAID 6 phải đọc 2 parity cũ và ghi 2 parity mới → 6 I/O" bỏ qua việc đọc khối dữ liệu cũ; 6 I/O đúng là 3 đọc + 3 ghi. Đã sửa thành "đọc khối dữ liệu cũ và 2 parity cũ, rồi ghi khối mới và 2 parity mới → 6 I/O".
- `lesson-sysadmin-005` — **số liệu rebuild không khớp phép tính**: "đọc 12 TB ... ở 100 MB/s ... 11–12 giờ" sai vì 12 TB / 100 MB/s ≈ 33 giờ. Đã sửa thành rõ: 3 ổ đọc song song (~300 MB/s) đọc 12 TB ≈ 11 giờ, ổ mới nhận 4 TB ở 100 MB/s ≈ 11 giờ, thực tế 18–30 giờ.
- `lesson-sysadmin-005` — **số liệu URE không khớp ví dụ mảng 4×4 TB** (câu "Đọc 3 TB còn lại" trong lúc đang nói 3 ổ 4 TB = 12 TB). Đã đổi thành "Ví dụ với một ổ 3 TB: đọc 3 TB = ..." để tách ví dụ, giữ nguyên 24% / 2,4% (10^14 / 10^15 spec).

### Kiểm tra

- `node --check js/data/lessons-sysadmin.js` → OK.
- `node scripts/validate.js` → `OK — không có lỗi.` (exit 0). Cảnh báo nằm ở file khác và không phải lỗi nội dung bài này: `steps-*.js` (phân bố đáp án predict), `related-index.js` / `search-index.js` "đã cũ".
- `node scripts/test-lessons.js lesson-sysadmin-004/005/006` → reference pass hết (5/5, 12/12, 15/15); starter biên dịch được và không pass hết.
- `node scripts/check-links.mjs lessons-sysadmin.js` → 6 link, 0 hỏng.
- `node scripts/check-owned.js tasks/T4841R-review.md` → `check-owned: OK`.

### Ghi chú cho integrator (file không thuộc quyền sở hữu)

`js/data/related-index.js` và `js/data/search-index.js` hiện chưa gồm 3 bài mới (grep = 0) nên bị validate báo "đã cũ". Cần chạy `node scripts/build-related-index.js` và `node scripts/build-search-index.js` bằng chủ sở hữu file đó; mình không sửa vì không nằm trong quyền sở hữu.
