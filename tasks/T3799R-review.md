# T3799R — Fact-check nội dung mới của T3799

Status: DONE
Agent: opencode
Owns: `js/data/labs-review.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3799 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- lab-review-012: bỏ số "6 phút" warm-up vô căn cứ (PR ghi chưa đo) → "chặn tới khi nạp xong 84.000 entry"; sửa tính dung lượng thiếu ×2 locale: 42.000×150KB≈6,3GB → 84.000 entry≈12,6GB (hint, bảng, rubric) và bản sửa <2KB/entry: <100MB → <170MB cho 84.000 entry. Sửa bản sửa: (1) xoá cache phải sau commit (afterCommit), xoá trong transaction chưa commit bị request khác nạp lại giá cũ; (2) negative-cache TTL riêng chỉ đúng khi method trả null trên cache riêng — code bản sửa ném exception thì exception không được cache, đã ghi rõ đánh đổi này.
- lab-review-013: (1) SUM null: code thật ném NullPointerException tại compareTo(null) và rollback cả batch trước khi tạo bút toán, không phải "tạo bút toán lệch giả" — sửa tóm tắt/bảng/rubric. (2) Mất lượt bắn chỉ khi cả 3 pod không sẵn sàng lúc 1:00 (một pod restart lẻ vẫn có pod khác bắn @Scheduled tranh ShedLock) — sửa hint/bảng/comment/rubric. (3) Bản sửa giữ cron 01:00 kèm cổng import xong ~01:20 thì cổng chặn mọi lượt bình thường: đổi cron bản sửa sang 02:00 (sau import, trước khoá sổ 08:00), test chạy bù bật lại 1:30 sau import, test giao dịch muộn bỏ mốc 1:00 cũ. (4) catchUpMissedRuns thêm @SchedulerLock cùng tên (không có thì 3 pod cùng chạy bù trùng). (5) insertIfAbsent giữ nguyên bút toán sai số tiền khi dữ liệu muộn làm đổi độ lệch → đổi thành upsert theo unique(entry_date, wallet_id).
- Đã kiểm tra các cơ chế còn lại của 012/013 (khoá thật product:: khi use-key-prefix, ShedLock chỉ ôm method được gọi qua proxy, snapshot một câu lệnh PostgreSQL, rollback batch/poison-row): đúng, giữ nguyên. Không sửa nội dung HEAD, không thêm/xoá mục.
- validate: `node scripts/validate.js` → OK (chỉ cảnh báo có sẵn frontend/path/index cũ); `node scripts/check-owned.js tasks/T3799R-review.md` → check-owned: OK.
