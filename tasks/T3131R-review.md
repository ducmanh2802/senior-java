# T3131R — Fact-check nội dung mới của T3131

Status: DONE
Agent: opencode
Owns: `js/data/labs-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3131 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Da review lab-sql-082 va lab-sql-083 (moi them trong diff cua T3131, chua co o HEAD). Sua loi ki thuat:
- lab-sql-082: bo autovacuum_freeze_max_age = 400000000 khoi ALTER TABLE ... SET (khong phai reloption cua mot bang; la GUC cua toan cluster) va chinh loi giai kèm theo.
- lab-sql-082: sua sai sot "datfrozenxid cham 200 tram => PostgreSQL ngung nhan giao dich" (hint 3, phan kiem thuc nen, rubric 3): o muc 200 tram (= autovacuum_freeze_max_age) PostgreSQL ep anti-wraparound vacuum; tu choi giao dich moi xay ra khi tuoi xid tien gan ~2 ty (gioi han wraparound), khong o 200 tram.
- lab-sql-082: dong bo xact_age trong pg-stat-activity (03:02:11 -> 3 days 03:02:25) va chu thich ke theo, phu hop voi kich ban "idle in transaction tu 17/11 (3 ngay)" va log artifact.
- lab-sql-083: khong loi ki thuat (Patroni fencing, SQLSTATE 25006, targetSessionAttrs=read-write, multi-host, maxLifetime/keepalive, retry idempotency dung).
validate.js: khong loi moi tu labs-sql.js (cac LOI con lai o lessons-*.js/index-light.js cua task khac, khong thuoc nhiem vu).
