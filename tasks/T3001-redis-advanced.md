# T3001 — 3 câu Redis nâng cao (topic db) từ thảo luận cộng đồng

Status: DONE
Agent: kilo
Owns: `js/data/q-spring-data.js`

Dev hỏi "ví dụ nâng cao khi dùng Redis"; các ý hay gặp đã có (lock, rate limit Lua, stampede, Streams, leaderboard). Thêm **3 câu** góc **chưa có** vào `js/data/q-spring-data.js` (topic `db`, id nối tiếp `db-NNN` lớn nhất: `node scripts/qtool.js list js/data/q-spring-data.js`):
1. Dispatch xe gần nhất tần suất cao: GEOADD/GEOSEARCH vị trí tài xế cập nhật mỗi vài giây, TTL vị trí cũ, chia key theo thành phố, kết hợp sorted set trạng thái rảnh/bận, tránh 2 đơn cùng gán 1 tài xế (Lua hoặc SET NX). So sánh với PostGIS.
2. "Dùng Redis làm database chính" được không: AOF appendfsync always/everysec, RDB, replication bất đồng bộ (mất ghi khi failover), WAIT, maxmemory-policy noeviction; khi nào chấp nhận được (session, bot Telegram vài chục nghìn user) và khi nào không (tiền, đơn hàng).
3. "Redis chết thì backend không được chết": phân loại theo use case — cache (fail-open, đọc DB có bulkhead/limit), distributed lock (fail-closed hoặc fallback DB row lock), rate limit (fail-open có local limiter), session; timeout Lettuce, circuit breaker Resilience4j, Sentinel/Cluster failover; số liệu thật.
Level: 1 mid, 2 senior. Mỗi câu ~~~java ngắn có comment hoặc ~~~seq.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `;` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm 3 câu hỏi mới vào `js/data/q-spring-data.js`:
- db-073 (mid): Dispatch xe gần nhất với Redis GEO (GEOADD/GEOSEARCH, TTL, Lua/SET NX atomic assign, so sánh PostGIS)
- db-074 (senior): Redis làm database chính được không (AOF, RDB, replication async, WAIT, maxmemory-policy, SLO durability tier)
- db-075 (senior): Redis chết backend không chết (fail-open/fail-closed theo use case, Lettuce timeout, Resilience4j circuit breaker, bulkhead, fallback DB advisory lock, local rate limiter, số liệu thực tế)
Reviewed-by: kilo (T3001R)
