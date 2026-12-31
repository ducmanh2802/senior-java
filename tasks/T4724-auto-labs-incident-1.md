# T4724 — 2 debug lab incident (HikariCP, Redis failover) vào labs-incident.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-incident.js`

Thêm **2 debug lab mới** vào `js/data/labs-incident.js` (id `lab-incident-NNN` nối tiếp số lớn nhất hiện có; đọc danh sách lab hiện có để không trùng tình huống).

Tình huống gợi ý (nếu đã có lab tương tự, chọn sự cố production khác chưa có và ghi Notes):
1. **HikariCP pool exhaustion vì transaction giữ connection khi gọi HTTP đối tác**: log có `HikariPool-1 - Connection is not available, request timed out after 30000ms`, pool 20 connection đều active, thread dump cho thấy các thread đang chờ HTTP trong lúc transaction mở; sửa thu hẹp transaction, tách lời gọi ngoài transaction, timeout/bulkhead và cảnh báo pool.
2. **Redis failover làm reconnect storm/latency tăng**: log timeout/connection reset khi Redis primary đổi vai, client reconnect đồng loạt, cache miss dồn xuống DB; phân tích và sửa bằng timeout hợp lý, backoff+jitter, circuit breaker/fallback, giới hạn reconnect.

Mỗi lab theo AGENTS.md mục 10: id `lab-<category>-NNN` nối tiếp, level senior, scenario mở đầu bằng bối cảnh hệ thống + triệu chứng + số liệu, artifacts giống thật (log/jstack/GC log/EXPLAIN…) mỗi artifact ≥ 200 ký tự và **tự nhất tất** với answer (tên thread, lock id, timestamp, số liệu khớp nhau), questions ≥ 2, hints ≥ 2 tăng dần, answer có Nguyên nhân gốc / Dẫn chứng trích dòng cụ thể / Cách sửa / Phòng ngừa, rubric ≥ 3 ý.

## Luật
- Đọc AGENTS.md trước (mục 4–6, 9, 10, 12, 16 tuỳ loại nội dung). **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ**; không lẫn chữ Trung/Nhật/Hàn.
- Trong nội dung đưa vào js/data: **không** dùng dấu huyền (backtick), **không** dùng chuỗi nội suy đô-la-mở-ngoặc của template literal; chỉ dùng markup AGENTS.md mục 5 (**đậm**, {{code}}, ###, bảng, ~~~java/sql/yaml/json/seq/flow).
- **Chỉ THÊM** nội dung mới vào đúng file Owns; không sửa mục đã có, không sửa file khác, không commit, không chạy git, không mở trình duyệt, không npm install.
- Trước khi viết: đọc nhanh nội dung hiện có của file/chủ đề để **không trùng ý** (qtool list/show, grep id + tiêu đề). Nếu ý được giao đã có, chọn góc gần nhất chưa có và ghi Notes.
- Kiến thức phải ĐÚNG: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa API/flag/giá trị mặc định/số liệu; không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm chuẩn bị phỏng vấn Senior/Lead: giải thích từ gốc, từng bước, VÌ SAO, ví dụ cụ thể có số liệu khớp nhau.
- Debug lab: đọc kỹ mục 10; artifact và answer phải tự nhất quán; không sửa lab đã có.

## Nghiệm thu
`node --check js/data/labs-incident.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4724-auto-labs-incident-1.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes
Đã thêm 2 debug lab mới vào js/data/labs-incident.js (category incident, level senior):
- lab-incident-086: Một khối synchronized làm treo toàn bộ pool Tomcat (200 thread BLOCKED trên một khóa, jstack + metric Tomcat).
- lab-incident-087: Connection pool cạn do chưa đóng PreparedStatement/ResultSet (20 kết nối idle vĩnh viễn, pg_stat_activity + log Hikari + mã nguồn rò rỉ).
Quyết định thay thế: tình huống gợi ý 1 (HikariCP transaction giữ kết nối gọi HTTP) đã tồn tại làm lab-incident-006; tình huống gợi ý 2 (Redis failover reconnect storm) đã tồn tại làm lab-incident-043, nên chọn 2 tình huống production khác chưa có để tránh trùng lặp. Mỗi lab có scenario/artifacts (≥200 ký tự, tự nhất quán lock id/timestamp/số liệu), questions ≥2, hints ≥2 tăng dần, answer có Nguyên nhân gốc/Dẫn chứng/Cách sửa/Phòng ngừa, rubric ≥3, viết tiếng Việt có dấu, không backtick, không ${.
Đã chạy: node --check js/data/labs-incident.js (OK), node scripts/validate.js (lỗi chỉ là index-light.js cũ do build-light-index bị crash trên q-security.js đã hỏng sẵn trong worktree, không do file tôi sở hữu và không tên labs-incident.js), node scripts/check-owned.js tasks/T4724-auto-labs-incident-1.md → check-owned: OK. Không commit.
Reviewed-by: opencode (T4724R)
