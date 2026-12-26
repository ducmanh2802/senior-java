# T3136 — #/path: thêm chặng "PostgreSQL vận hành cho backend dev"

Status: DONE
Agent: kilo
Owns: `js/data/path.js`
After: T3133

Track PostgreSQL vận hành vừa xong (labs T3130–T3132 trong `js/data/labs-sql.js`, bài học T3133 trong `js/data/lessons-db.js`). Thêm **1 chặng** vào `window.PATH` (đọc schema ở đầu file, có `videos`/`reads` theo `scripts/check-path-media.js`):
- id `path-NN` nối tiếp, phase 'Senior', `requires` = chặng SQL/DB phù hợp đang có, title "PostgreSQL vận hành cho backend dev", goal ngắn.
- `lessons`: 2 bài mới của T3133 (+ bài db/sql liên quan có sẵn nếu hợp); `questions`: 4–8 câu db/sql có sẵn về VACUUM, replication, PITR, lock, pool (tìm bằng grep, id phải tồn tại); `quizTopics: ['db','sql']`.
- `videos` 2–4 (chỉ ID đã có trong `scripts/videos-verified.js` hoặc kiểm tra oEmbed rồi thêm vào file đó — nếu vậy ghi vào Notes vì file đó không thuộc task; ưu tiên ID có sẵn) và `reads` 2–4 (postgresql.org/docs: routine-vacuuming, continuous-archiving, warm-standby, explicit-locking; kiểm tra HTTP 200).
- Nếu chặng cần nhắc tới labs thì ghi trong `goal` (PATH chưa có field labs).
Nghiệm thu: `node scripts/check-path-media.js`; `node scripts/validate.js` → OK. Không commit. Xong: `Status: DONE` + Notes.

## Notes

Chặng path-29 (order 29, phase 'Senior', title "PostgreSQL vận hành cho backend dev", weeks 61–62) đã tồn tại trong `js/data/path.js` và đã được xác nhận đầy đủ:
- `requires: ['path-13']` (chặng DB cao cấp đã có), `quizTopics: ['db','sql']`.
- `goal` nhắc labs `{{lab-sql-080}}–{{lab-sql-085}}` (PATH không có field labs) — 6 lab này đã tồn tại trong `js/data/labs-sql-2.js`.
- `lessons`: lesson-db-032, lesson-db-034, lesson-db-035 (tồn tại trong lessons-db.js).
- `questions`: db-012, db-054, sql-055, sql-067, db-019, db-035, db-016, db-049 — 8 câu, đều tồn tại, topic db/sql, về VACUUM/bloat (db-012, db-054), WAL/replication slot (db-035), PITR/lock (db-019, db-035), connection pool (sql-055).
- `videos`: 2 video (pomxJOFVcQs, P7EUFtjeAmI) đều có trong scripts/videos-verified.js.
- `reads`: 4 bài postgresql.org/docs (routine-vacuuming, continuous-archiving, warm-standby, explicit-locking).
- `node scripts/check-path-media.js`: path-29 không lỗi (các lỗi còn lại là của các chặng cũ không thuộc task này, không được sửa theo luật 3).
- `node scripts/validate.js`: OK — không có lỗi.
- `node scripts/check-owned.js tasks/T3136-path-pg-ops.md`: check-owned: OK (js/data/path.js).
- Không commit, không tạo branch.