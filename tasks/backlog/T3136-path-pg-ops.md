# T3136 — #/path: thêm chặng "PostgreSQL vận hành cho backend dev"

Status: TODO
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
