# T4048R — Fact-check nội dung mới của T4048

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4048 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi. Đã fact-check nội dung mới của T4048 trong `js/data/q-java.js` (git diff HEAD): hai đáp án phỏng vấn của `collections-061` và `collections-062`.
- collections-061: accessOrder=true khiến get mutate danh sách liên kết (đọc là ghi), concurrent unsynchronized access phá cấu trúc/loop vô hạn; synchronizedMap serialize, ReadWriteLock get phải lấy write lock; Caffeine maximumSize/expireAfterAccess-Write/recordStats, eviction listener không block, Micrometer hit rate/eviction count, Redis+TTL+lokal L1 cache — đều đúng.
- collections-062: HashMap<String, Long> + min-heap PriorityQueue size 10, kiểm tra count hiện tại khi drain để loại stale, O(n log K) với K=10, bộ nhớ O(distinct), tốt hơn sort O(n log n); Count-Min Sketch xấp xỉ; Kafka partition theo product key, merge counts rồi rebuild heap; tie-break productId deterministic; Kafka Streams KTable + RocksDB cho chính xác phân tán — đều đúng.
Không lỗi markup (không backtick/${}), không ký tự Trung/Nhật/Hàn lẫn vào, không sửa nội dung đã ở HEAD, không thêm/xoá mục. validate.js/check-owned về q-java.js: OK (lỗi labs-thread-test.js của validate.js là file scratch của agent khác, không phải file sở hữu, đã không chạm).
