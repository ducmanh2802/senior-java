# T4062R — Fact-check nội dung mới của T4062

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4062 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức trong 5 hunk T4062 sửa trên js/data/q-spring-data.js:
- transaction_timeout (PostgreSQL 17+): PG 17 đã phát hành (2024-09-26), bỏ "chưa phát hành" đúng.
- Cache-aside/write-through/stampede/single-flight/TTL jitter: đúng kỹ thuật.
- MongoDB BSON, transaction multi-document 4.0 (replica set) / 4.2 (sharded), shard key: đúng kỹ thuật.
- Redis eviction policy (noeviction/allkeys-lru/volatile-lru/allkeys-lfu/volatile-ttl), maxmemory, INFO memory/stats, --bigkeys: đúng kỹ thuật.
- Sentinel (3+, quorum, promote replica) vs Cluster (16384 slot, hash tag multi-key, replication async): đúng kỹ thuật.
Không lỗi markup (không backtick, không `${`, không {{code}} bị vỡ), không chữ nước ngoài ngoài thuật ngữ kỹ thuật. Không chỉnh văn phong/độ dài/bố cục theo quy định task.
