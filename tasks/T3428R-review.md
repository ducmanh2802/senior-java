# T3428R — Fact-check nội dung mới của T3428

Status: DONE
Agent: opencode
Owns: `js/data/labs-sql-2.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3428 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 2 lab mới của T3428 trong `js/data/labs-sql-2.js` (lab-sql-088, lab-sql-089) theo PostgreSQL 15 và sửa trực tiếp các lỗi kỹ thuật sau; không sửa nội dung đã có ở HEAD, không thêm/xoá mục:

- **lab-sql-088 — hướng implicit cast nói ngược.** Bản gốc viết cột `phone varchar(20)` so với tham số `Long`/numeric thì PostgreSQL ép ngầm `(phone)::numeric` gây Seq Scan. Sai chiều: cast text→numeric chỉ là explicit/assignment, nên `varchar = numeric` báo lỗi `operator does not exist` (42883) chứ không chạy Seq Scan. Đã sửa thành cặp đúng cơ chế: cột `phone bigint` so với tham số `BigDecimal`/numeric (`setBigDecimal`) — cast `bigint -> numeric` là implicit, chiều ngược numeric->bigint chỉ là assignment, nên planner ép cột thành `(phone)::numeric`, Filter/Seq Scan trong artifact mới đúng. Đồng bộ toàn lab: tiêu đề, scenario, 3 artifact (EXPLAIN trước/sau, schema phone=bigint), questions/hints, cách sửa đổi thành bind/cast tham số về `bigint` (`$1::bigint`, `setLong`) thay vì `::varchar`, sửa bullet literal/thập phân, tags `varchar` -> `bigint`. Kèm ghi chú đối xứng: chiều varchar so với số thì lỗi chứ không Seq Scan. Lỗi chữ kèm theo: "gạch ngách" -> "gạch ngang".
- **lab-sql-089 — nhầm khóa bảng với khóa hàng, chu kỳ không thể xảy ra như viết.** Bản gốc mô tả INSERT lấy `ShareLock` cấp bảng trên wallet xung đột `RowExclusiveLock` của UPDATE balance thuần, và pg_locks chờ ShareLock trên relation wallet. Sai ở PostgreSQL 15: FK check lấy khóa HÀNG `FOR KEY SHARE` trên hàng cha (chỉ xung đột `FOR UPDATE`, tương thích với `FOR NO KEY UPDATE` mà UPDATE balance không đổi khóa lấy); khóa bảng RowExclusiveLock/RowShareLock đều granted và tương thích; khóa hàng không hiện trong pg_locks mà hiện qua dòng chờ `ShareLock on transaction`. Đã sửa: thêm bước khóa đọc `SELECT ... FOR UPDATE` trên ví của mình vào scenario/artifact/đáp án để chu kỳ FOR UPDATE <-> FOR KEY SHARE thật sự xảy ra; viết lại artifact deadlock-log (DETAIL/CONTEXT nhất quán, một ERROR block) và pg-locks.txt (khóa bảng granted=t, hàng chờ là locktype=transaction granted=f theo đúng xid); sửa cách sửa gốc thành hạ khóa đọc xuống `FOR NO KEY UPDATE` (hoặc bỏ khóa đọc) cho balance không đổi khóa, chỉ dùng `FOR UPDATE` + khóa cả hai ví theo thứ tự id khi thật cần; sửa rubric/tags (`for-key-share`, `for-update`, `for-no-key-update`, `row-lock`). Lỗi chữ kèm theo: câu phòng ngừa "helper trung cam, cam dev tự sắp xếp" (vô nghĩa) -> "helper dùng chung... cấm khóa bằng FOR UPDATE khi không đổi khóa/xóa"; nhãn T1/T2 lệch nhau ở artifact app-log.

Kiểm tra: `node --check js/data/labs-sql-2.js` OK; `node scripts/validate.js` -> `OK — không có lỗi.` (các cảnh báo còn lại thuộc file khác đã có từ trước).
