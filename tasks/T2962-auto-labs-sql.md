# T2962 — 2 debug lab (sql) vào labs-sql.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-sql.js`
After: T2944

Đọc AGENTS.md mục 10 (Debug lab) và HẾT các lab trong `js/data/labs-sql.js` để không trùng tình huống. id `lab-sql-NNN` nối tiếp số lớn nhất. Thêm **2 lab** level senior:

(1) **ALTER TABLE giờ cao điểm làm treo API**: pg_locks có AccessExclusiveLock đang chờ, hàng trăm query xếp hàng sau nó; sửa lock_timeout, migration an toàn (cột nullable, CREATE INDEX CONCURRENTLY). (2) **Query chậm do OR giữa 2 cột**: EXPLAIN Seq Scan với Filter (a = x OR b = y) dù có 2 index; sửa UNION ALL hoặc để planner dùng BitmapOr, đo lại.

> Vòng 5 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Artifact phải giống THẬT (đúng định dạng jstack / GC log JDK 17+ / EXPLAIN PostgreSQL / log Spring Boot) và **tự nhất quán**: tên thread, lock id `<0x...>`, timestamp, số liệu khớp nhau và khớp `answer`. `answer` có ### Nguyên nhân gốc / ### Dẫn chứng (trích dòng cụ thể) / ### Cách sửa / ### Phòng ngừa; rubric ≥ 3 ý; hints ≥ 2.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/labs-sql.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 2 lab mới (id nối tiếp từ lab-sql-067): **lab-sql-068** (ALTER TABLE ... SET NOT NULL giờ cao điểm quét 45 triệu dòng, AccessExclusiveLock + hàng chờ 512 query, sửa bằng CHECK NOT VALID -> VALIDATE -> SET NOT NULL metadata trên PG12+, lock_timeout, CREATE INDEX CONCURRENTLY) và **lab-sql-069** (OR giữa owner_id và lower(shared_with): một vế bọc hàm phá BitmapOr dù cả 2 cột có index, sửa bằng expression index lower(shared_with) + UNION ALL/UNION distinct).
- Góc mới so với các vòng trước: 068 khác ADD COLUMN (011/017), REINDEX (015), ADD CONSTRAINT CHECK (051), ALTER COLUMN TYPE (054), ADD CONSTRAINT UNIQUE (056) — đây là SET NOT NULL full-scan + đường CHECK NOT VALID. 069 khác OR thuần (041), OR + implicit cast (042), BitmapOr selectivity cao (055), OR + ORDER BY LIMIT (063) — đây là OR một vế bọc hàm (lower) làm BitmapOr bất khả.
- Artifact tự nhất quán (số dòng, lock id, xact_age, số phiên chờ khớp nhau và khớp answer); rubric 5 ý, hints 3; không backtick/`${` trong template literal.
- Nghiệm thu: `node --check js/data/labs-sql.js` OK; `node scripts/build-light-index.js` đã chạy lại; `node scripts/validate.js` không còn lỗi liên quan labs-sql (sql = 69 lab). Các lỗi LỖI còn lại nằm ở `lessons-microservices.js` và `lessons-db.js` — file của task khác, không sửa theo luật 3.
- KHÔNG commit.
Reviewed-by: kilo (T2962R)
