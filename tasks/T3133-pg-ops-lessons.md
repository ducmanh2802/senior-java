# T3133 — PostgreSQL vận hành: 2 bài học (db) vào lessons-db.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-db.js`
After: T3018

Track "PostgreSQL vận hành cho backend dev". Thêm **2 bài học** vào `js/data/lessons-db.js` (track `db`, id/order nối tiếp lớn nhất) theo AGENTS.md mục 12 (đọc bài mẫu `lesson-collections-001`), có sơ đồ `~~~flow` (docs/DIAGRAMS.md):
1. **MVCC, VACUUM và transaction wraparound**: tuple versions (xmin/xmax), visibility, dead tuple, vì sao transaction dài chặn VACUUM, freeze và wraparound, autovacuum tuning theo bảng. Bài tập Java thuần: mô phỏng bảng MVCC nhỏ (insert/update/delete tạo version, snapshot đọc theo xid, vacuum chỉ dọn tuple không còn snapshot nào thấy) — test xác định.
2. **WAL, backup và PITR; replication và failover**: WAL là gì, checkpoint, base backup + WAL archive → khôi phục về thời điểm, streaming replication (sync/async, lag), failover và split-brain, read-your-writes. Bài tập Java thuần: mô phỏng replay WAL đến `recoveryTargetTime` (danh sách bản ghi WAL có timestamp/LSN, áp dụng đến mốc, bỏ phần sau) — test xác định.
Mỗi bài có 2–4 câu check, `### Liên hệ phỏng vấn`. Chạy `node scripts/test-lessons.js` (reference pass 100%, starter biên dịch được và không pass hết).

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/lessons-db.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã hoàn thiện 2 bài học (id/order nối tiếp lớn nhất khi làm task):
- lesson-db-034 (order 34): MVCC, VACUUM và transaction wraparound — `MvccTable` (insert/delete/snapshot/vacuum/freezeNearWraparound), 6 test, 4 câu check, sơ đồ ~~~flow.
- lesson-db-035 (order 35): WAL, backup, PITR và replication/failover — `WalSim` (append/replayToTime/lastLsn), 7 test, 4 câu check, sơ đồ ~~~flow.
Kiểm tra: `node --check js/data/lessons-db.js` OK; `node scripts/test-lessons.js` → 908/908 OK (034: 6/6, 035: 7/7, chạy lại 3 lần); `node scripts/build-light-index.js` OK; `node scripts/validate.js` → OK — không có lỗi.; `node scripts/check-owned.js tasks/T3133-pg-ops-lessons.md` → OK. Nội dung 034/035 viết đầy đủ dấu tiếng Việt (bổ sung cho bản có sẵn từ lần chạy trước, giữ nguyên code/test/reference). KHÔNG commit.
