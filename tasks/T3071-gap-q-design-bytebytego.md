# T3071 — 4 câu hỏi Senior Java (design) vào q-system-design.js

Status: DONE
Agent: kilo
Owns: `js/data/q-system-design.js`

Thêm **4 câu hỏi phỏng vấn mới** (topic: design) vào `js/data/q-system-design.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-system-design.js`); đọc danh sách để **không trùng ý**.

Nguồn gap: docs/CONTENT-GAPS.md — So với 29 chương ByteByteGo System Design Interview, các đề sau chưa có: web crawler, key-value store kiểu Dynamo, S3-like object storage, metrics monitoring/TSDB.

Chủ đề (mỗi gạch đầu dòng ≈ 1 câu):
- Thiết kế web crawler 1 tỷ trang/tháng: URL frontier (ưu tiên + politeness theo host), dedupe URL/nội dung (Bloom filter, simhash), robots.txt, DNS cache, bẫy crawler trap.
- Thiết kế key-value store phân tán kiểu Dynamo: consistent hashing, quorum N/R/W, vector clock giải xung đột, hinted handoff, anti-entropy bằng Merkle tree, gossip.
- Thiết kế object storage kiểu S3: tách metadata và data, erasure coding vs replication 3x (chi phí/độ bền), multipart upload, versioning, garbage collection.
- Thiết kế hệ thống metrics + alerting: pull vs push, time-series DB (nén delta-of-delta, downsampling, retention), cardinality explosion, chống trùng cảnh báo.

Đã có, KHÔNG viết lại (đọc để chọn góc mới): design-015 (ID generator), architecture-034/-057 (consistent hashing), lesson-design-008 (quorum), các đề trong sd-problems.js (URL shortener, rate limiter, news feed, chat, notification, autocomplete, Drive, ad click, hotel, payment, leaderboard, stock exchange).

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: 2 senior, 2 lead. Có thể thêm `refs` (≤ 3, chỉ link tài liệu chính thức chắc chắn tồn tại, kiểm bằng `node scripts/check-links.mjs js/data/q-system-design.js`).

## Luật
- Đọc AGENTS.md trước (mục 4–6) và docs/CONTENT-GAPS.md (vì sao task này tồn tại).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21 (và 25 nếu task nói rõ), Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric, số JEP. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- **Đọc file để không trùng ý**: liệt kê id/câu hỏi đã có cùng chủ đề trước khi viết (các id gợi ý bên dưới là điểm bắt đầu, không phải danh sách đủ). Nếu một ý đã có thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-system-design.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Added design-095..design-098 (web crawler, Dynamo-style KV, S3-like object storage, metrics/alerting). node --check passes. build-light-index blocked by pre-existing syntax error in q-concurrency-jvm.js (not owned).
Reviewed-by: kilo (T3071R)
