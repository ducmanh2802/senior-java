# T3071R — Fact-check nội dung mới của T3071

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3071 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check nội dung MỚI của T3071 trong `js/data/q-system-design.js` (4 câu design-095..098). KHÔNG có lỗi kiến thức — không sửa gì.

Đã đối chiếu từng câu với chuẩn (Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x, distributed-systems):
- design-095 (web crawler): 1 tỷ trang/tháng ≈ 385 QPS (1e9/2.592e6) đúng; URL frontier front/back queue + politeness per-host (Mercator) đúng; Bloom filter URL dedupe + rolling/cuckoo khi cần xoá đúng; simhash 64-bit Hamming ≤ 3 (Manku/Charikar) đúng; robots.txt cache 24h, DNS cache theo TTL đúng; crawler trap (calendar/facet/session) + max depth/URL length/blacklist đúng; Bloom 10 tỷ URL ≈ 12 GB (10 bit/URL) đúng.
- design-096 (Dynamo): ring 0..2^128 + virtual node 256 token, O(1/N) data movement đúng; quorum R+W>N (intersection), N=3/R=2/W=2 chịu 1 node đúng; vector clock (node→counter) phát hiện concurrent write đúng; hinted handoff, Merkle anti-entropy, gossip O(log N) đúng; vector clock prune đúng.
- design-097 (object storage S3): tách metadata/data đúng; EC 10+4 → (k+m)/k = 1.4x, chịu m shard chết đúng; replication 3x đúng; multipart 5MB–5GB đúng; versioning + delete marker, GC idempotent đúng.
- design-098 (metrics/alerting): pull (Prometheus, service discovery, Pushgateway) vs push (StatsD/OTLP) đúng; Gorilla delta-of-delta timestamp + XOR value đúng; downsampling/retention tier đúng; cardinality explosion (tránh high-cardinality label, limit) đúng; PromQL + for duration, Alertmanager group/dedup/inhibit/silence, fingerprint = hash(rule+labels) đúng.
- Markup: không có backtick/`${` lẫn trong template literal; không có ký tự lạ; không có foreign word lẫn vào (thuật ngữ tiếng Anh giữ nguyên theo quy ước).

Nghiệm thu `node scripts/validate.js`: KHÔNG in OK, nhưng toàn bộ 175 lỗi đều NẰM NGOÀI file này và là lỗi CÓ SẴN do task khác đang dở (không thuộc T3071R):
- `js/data/q-microservices.js` (working tree, task khác) lỗi cú pháp tại dòng 12067 (`### Hiểu nhanh` bị rò ra ngoài template literal) → file hỏng → 0 câu microservices → dây chuyền "microservices-xxx không tồn tại" ở bugs.js / lessons-microservices.js / lessons-devops.js / lessons-architecture.js / projects.js / path.js.
- `js/data/q-concurrency-jvm.js` (task khác): inline code lồng `{ }`, ký tự lạ "據", refs url sai.
- `index-light.js` cũ (file generated, integrator sở hữu).
- `node --check js/data/q-system-design.js` → SYNTAX OK; grep lỗi validate cho design-09x/system-design → 0 dòng.
Theo AGENTS.md luật 3 (chỉ sửa file mình sở hữu), KHÔNG sửa các file trên; đề xuất integrator/task chủ sở hữu q-microservices.js xử lý lỗi cú pháp dòng 12067 rồi chạy lại validate + build-light-index.
