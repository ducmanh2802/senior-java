# T3017R — Fact-check nội dung mới của T3017

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3017 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 3 câu MỚI của T3017 (jpa-106, jpa-107, jpa-108). Các lỗi kỹ thuật đã sửa:

- **jpa-106** (bulk insert 1 triệu dòng, PostgreSQL 15):
  - URL JDBC sai: `jdbc:postgresql://db:5432/app?reWriteBatchedInserts=true` — `reWriteBatchedInserts` là cờ của **MySQL Connector/J**, pgjdbc **không có** cờ này (pgjdbc tự gom batch khi đặt `batch_size`). Đã bỏ tham số, thêm comment.
  - "undo log" là cơ chế của **InnoDB/Oracle**, PostgreSQL **không có undo log** (transaction dài ở PostgreSQL làm phình WAL + dead tuple/bloat, chặn vacuum). Đã sửa 3 chỗ: bước 5 (kết luận), bảng trade-off (hàng "Chia transaction ngắn"), và đoạn "Trả lời mẫu" → chỉ còn "WAL".
- **jpa-107** (DTO projection + join one-to-many): không có lỗi kiến thức. Constructor expression, DISTINCT/nhân bản dòng, interface projection vẫn SELECT full entity, Page COUNT(*)/Slice/keyset — đều đúng. Giữ nguyên.
- **jpa-108** (second-level cache):
  - `@Cache(usage = READ_WRITE, region = "product", maxEntries = 10000, timeToLiveSeconds = 300)` — annotation `org.hibernate.annotations.Cache` chỉ có `usage`, `region`, `includeLazy`; `maxEntries`/`timeToLive`/`timeToIdle` là **cấu hình region ở cache provider** (Ehcache/Caffeine/JCache), **không phải thuộc tính annotation** → code không biên dịch. Đã bỏ 2 thuộc tính, thêm comment giải thích.

Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.

**Nghiệm thu:** `node scripts/validate.js` — file `js/data/q-spring-data.js` KHÔNG có lỗi (đã `node --check` → OK). Các lỗi còn lại trong output validate đều thuộc file của agent khác (q-system-design.js, lessons-modern.js, lessons-jpa.js, lessons-architecture.js, projects.js, path.js) và `index-light.js` đã cũ — theo luật 3 AGENTS.md không được sửa file ngoài quyền sở hữu; `build-light-index.js` không chạy được vì các file dữ liệu khác đang có lỗi cú pháp (không thuộc task này).
