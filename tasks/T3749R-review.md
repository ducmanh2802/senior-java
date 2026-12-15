# T3749R — Fact-check nội dung mới của T3749

Status: DONE
Agent: opencode
Owns: `js/data/q-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3749 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Fact-check sql-144/145/146 (nội dung mới của T3749), chỉ sửa lỗi kỹ thuật, không sửa nội dung ở HEAD:
- sql-144: bỏ `CREATE INDEX CONCURRENTLY` trực tiếp trên bảng partitioned (PG15 không hỗ trợ); sửa "Index Scan Backward" sai hướng cho index DESC; sửa khẳng định ROW_NUMBER bắt buộc Sort O(N log N) (index khớp thứ tự thì tránh Sort, vẫn phải quét/WindowAgg); sửa bảng pruning (account_id không prune được, chỉ created_at mới prune, cả hai cách như nhau); sửa Heap Fetches 184k/120k bất khả thi (> số dòng trả về 500) thành 487/500; bỏ gợi ý "bỏ INCLUDE" như cách giảm Heap Fetch.
- sql-145: premake bỏ `CREATE INDEX CONCURRENTLY` trong DO block (không chạy được trong transaction/function, partition rỗng dùng CREATE INDEX thường), script vòng lặp tạo đủ 2 tháng tới và ghi chú subindex tự sinh từ partitioned index của cha; viết lại mục ATTACH quý (bảng cha cũ thiếu mọi cột + tạo bảng tháng rỗng trùng tên với bảng đã DETACH khiến không attach được; nay tạo cha đủ cột bằng LIKE rồi attach thẳng bảng tháng đã DETACH, CHECK phải đặt trên bảng sắp attach); xoá trường bịa "Partitions Selected (PG14+)", sửa mẫu EXPLAIN (prune lúc planning thì 1 partition, không Append/Subplans Removed) và cơ chế Subplans Removed; sửa khẳng định generic plan không prune được (vẫn prune lúc executor khởi tạo, chỉ tốn planning/lock); sửa khẳng định DEFAULT không có index của cha (partitioned index tự lan xuống DEFAULT); n_tup_ins là bộ đếm tích luỹ nên điều kiện là "không tăng thêm" chứ không phải "= 0".
- sql-146: premise sai — từ PG12+ FK được phép ở cả hai phía partition nếu khoá tham chiếu chứa partition key, nên viết lại câu hỏi/Tóm tắt/giải pháp 1 thành FK composite `(transaction_id, transaction_created_at) REFERENCES transaction(id, created_at)` với PK `(id, created_at)` trên bảng cha (id đơn độc không tồn tại unique constraint); trigger nay kiểm tra composite để prune 1 partition, ghi rõ chỉ bao phủ INSERT/UPDATE chứ không chặn DELETE phía cha, sửa chữ nước ngoài lẫn "brevemente"; sửa `ON CONFLICT (external_id)` bất khả thi trên bảng partitioned (phải gồm created_at); ghi rõ với FK thật DETACH partition cha còn dòng con sẽ bị chặn, race chỉ xảy ra ở trigger/app logic; sửa lời khuyên retry mù sau DETACH (dòng cha không hiện lại trong bảng cha, phải tra archive); sửa case "mất 1.200 dòng" (dữ liệu còn nguyên hai phía, chỉ bị báo mồ côi) và "giảm grace period" thành thêm grace period; sửa hàm bịa `pg_advisory_xact_lock(..., false)` thành `pg_try_advisory_xact_lock_shared(7002, 202603)` và câu follow tương ứng.
- Kiểm tra: `node --check js/data/q-sql.js` OK; `node scripts/validate.js` → `OK — không có lỗi.` (còn warning cũ ngoài phạm vi); `node scripts/check-owned.js tasks/T3749R-review.md` → `check-owned: OK`. Không chạy build-light-index vì file đó ngoài quyền sở hữu của task review này.
