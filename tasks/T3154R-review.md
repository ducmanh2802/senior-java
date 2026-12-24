# T3154R — Fact-check nội dung mới của T3154

Status: DONE
Agent: kilo (review)
Owns: `js/data/quiz-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3154 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- Phạm vi diff: `git diff HEAD -- js/data/quiz-design.js` chỉ có 246/246 field `level`; đã so sánh chương trình (bỏ hẳn `level`) → 0 khác biệt ở `q`/`options`/`answer`/`explain`. Không thêm/xoá câu, không sửa nội dung HEAD.
- Nội dung MỚI = field `level`. Rà 246/246 câu: mọi câu có level hợp lệ (`mid`/`senior`/`lead`), không trùng id, không lỗi markup/UTF-8 (check-owned OK). Không tìm thấy lỗi kiến thức do cấp level (không có API/flag bịa, cơ chế nói ngược hay số liệu sai nằm trong field level) → **0 id cần sửa**.
- Phân bố: mid 59 (24%) · senior 103 (42%) · lead 84 (34%). Lệch mục tiêu 30/50/20 của T3154 ở chỗ lead 34% > 30%; nguyên nhân là nhiều câu design/architecture thực sự là quyết định kiến trúc/trade-off (vd qz-design-024/027/031/042/049, qz-architecture-011/012/014/015/039/042/049/052/057). Nếu buộc phải đúng mục tiêu, hạ ~10 lead → senior; review này không sửa vì chỉ rà kiến thức và không muốn đổi level ngoài nội dung mới.
- Lỗi MỘT (không sửa, vì nằm ở HEAD và ngoài diff theo luật "không sửa nội dung đã có ở HEAD") — ghi lại để integrator/task riêng:
  - `qz-banking-034`: câu ghi "100.005 VND"; theo dấu phân cách nghìn của repo này (=100.005) thì phí 0.1% = 100.005 → 100.01 VND, nhưng đáp án/giải thích tính 100.005 như số thập phân (0.100005 → 0.10 VND). Cần thống nhất notation (dùng "100.005" là số thập phân hoặc "100,005" là nghìn) và sửa số phí nếu giữ 100.005 VND.
  - `qz-scenario-035`: phương án 1 (đang là đáp án) nói "Heartbeat thread bị block do processing", nhưng heartbeat chạy thread riêng; điều bị block là poll loop (không gọi `poll()` kịp) → vi phạm `max.poll.interval.ms`. Giải thích đã nêu đúng cơ chế; nên sửa lại phương án 1 cho khớp.
- Kiểm tra: `node --check js/data/quiz-design.js` → OK; `node scripts/validate.js` → OK — không có lỗi; `node scripts/check-owned.js tasks/T3154R-review.md` → OK. Không commit, không sửa file ngoài phạm vi, không chạy test-lessons (file này không có bài học).
