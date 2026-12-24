# T4582 — Rà soát chất lượng 3 câu hỏi trong q-java.js (chủ đề core)

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
Owns: `js/data/q-java.js`
Audit-ids: core-144 core-145 core-146

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 3 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-java.js <id>...`. KHÔNG đọc cả file.
2. Với MỖI câu kiểm tra:
   - Đúng kỹ thuật Java 17/21, Spring Boot 3.x/4.x, Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành: không bịa API/flag/giá trị mặc định, đúng cơ chế, số liệu hợp lý, không nói đã lỗi thời.
   - Markup đúng AGENTS.md mục 5 (không backtick, không `${`, ~~~ khối đóng mở đủ, ~~~seq/~~~flow đúng cú pháp).
   - Không lẫn chữ Trung/Nhật/Hàn hay từ nước ngoài lạc vào.
   - Đủ các phần theo mục 6: **Tóm tắt:**, ### Ví dụ đời thực, ### Trả lời mẫu khi phỏng vấn, > Senior tip:, follow.
   - Mỗi id phải có `### Trả lời mẫu khi phỏng vấn` dài **150–220 từ** (đếm thật); thiếu hoặc dưới 100 từ thì **thêm/viết lại** (giọng nói tự nhiên của ứng viên Senior).
   - Không có mục trùng lặp (ví dụ hai heading "Cơ chế" / hai "### Ví dụ đời thực"): gộp lại; không còn từ rác/chữ vô nghĩa, không còn dấu đầu dòng hỏng kiểu `+- ` (đổi thành `- `).
   - Mọi ~~~seq phải khai báo đủ actor ở dòng `actors:` (mọi tên xuất hiện trong mũi tên đều phải có trong danh sách).
3. **Chỉ sửa chỗ SAI/THIẾU.** Không viết lại cho hay hơn, không kéo dài cho đủ chữ, không xoá mục, không đổi id. Không chắc thì viết ở mức nguyên lý, bỏ chi tiết bịa. Số object trước/sau phải bằng nhau.

## Luật
- Đọc AGENTS.md (mục 4–6). Chỉ sửa file Owns, và chỉ các id trong Audit-ids (qtool `apply` với `@@ fix` an toàn nhất).
- Ngoại lệ cho luật "chỉ thêm": task rà soát được sửa nội dung có sẵn.
- Không commit.

## Nghiệm thu
`node --check js/data/q-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4582-audit-q-core-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

## Notes (Claude, 2026-12-25)

Rà soát T4582 (Claude: writer rồi reviewer đối kháng): chỉ sửa 3 id trong `js/data/q-java.js`, ghi bằng `node scripts/qtool.js apply` (`@@ fix`). Số object trước/sau: 315/315. Không đổi id, không xoá mục nào. So với HEAD chỉ 3 id này thay đổi. Số từ của Trả lời mẫu sau review: core-144 203, core-145 156, core-146 191 (đều trong khoảng 150–220).
Đã chạy kiểm chứng trên JDK 17.0.12:
- Cờ `PrintStringDeduplicationStatistics` báo "Unrecognized VM option".
- Serial, Parallel và ZGC kèm `UseStringDeduplication` báo "not supported by selected GC".
- `-Xlog:stringdedup*=debug` in ra Inspected/Deduplicated.
- Literal được resolve lazy ở lần chạy `ldc` đầu tiên.
- StringTable tự grow từ 65536 lên 262144.
- Code mẫu của core-145 chạy với stub.
- Các lời gọi trong core-146 kiểm bằng javac.

| id | lỗi | đã sửa |
|---|---|---|
| core-144 | (1) Cờ `-XX:+PrintStringDeduplicationStatistics` xuất hiện 3 chỗ, nhưng cờ này đã bị gỡ: JDK 17 báo "Unrecognized VM option" và JVM không khởi động. (2) Ghi "chỉ G1" là lỗi thời. (3) Ghi literal vào StringPool "khi class được load" là sai: HotSpot resolve lazy ở lần chạy `ldc` đầu tiên. (4) Senior tip thiếu chữ "không" nên ngược nghĩa. (5) Bảng ghi intern "tiết kiệm pool", vô nghĩa. (6) Code gọi `MAPPER.readTree` nhưng không khai báo checked exception của Jackson 2.x. (7) Trả lời mẫu ghi "dưới hai lần", lệch với Ví dụ đời thực. (8, reviewer) Số liệu không khớp. Đo thật mỗi chuỗi trạng thái 7–10 ký tự tốn khoảng 50 byte, mảng byte chỉ chiếm khoảng một nửa. Vậy 2GB mảng byte kéo theo thêm khoảng 2GB object String, tổng khoảng 4GB, lớn hơn heap 3.2GB, trong khi heap chỉ giảm 1.3GB. Thêm nữa, "dedup hàng trăm triệu bản ghi" đặt cạnh "hàng trăm MB" là lệch khoảng 10 lần. (9, reviewer) Ghi dedup "chạy trong GC" là sai: GC chỉ chọn ứng viên lúc evacuate, còn việc dedup chạy trên thread nền song song với ứng dụng (JEP 192; log JDK 17 ghi "Concurrent String Deduplication"). | Thay bằng `-Xlog:stringdedup*=debug` (tag `gc+stringdedup` không còn khớp ở JDK 17) và ghi chú cờ cũ chỉ có ở Java 8. Ghi rõ: G1 có từ 8u20, Shenandoah cũng hỗ trợ, từ JDK 18 có thêm Serial, Parallel và ZGC. Sửa thời điểm resolve thành lazy lúc chạy `ldc`. Thêm chữ "không". Đổi thành "tiết kiệm heap (1 instance mỗi giá trị)". Thêm `throws JsonProcessingException`, đúng chữ ký `readTree(String)` của Jackson 2.10+. Đồng bộ thành "khoảng hai lần". Reviewer: ở q, Ví dụ đời thực và Trả lời mẫu, đổi "2GB mảng byte" thành "khoảng 2GB String trùng nội dung (tính cả object String lẫn mảng byte)"; đổi thành "đã kiểm tra hàng trăm triệu chuỗi"; sửa mục cơ chế và Senior tip thành: GC chọn ứng viên lúc copy object, thread nền dedup song song với ứng dụng và tốn CPU. |
| core-145 | (1) Lỗi chính tả: "lầm lặng" (ở q và trong bảng), "nửa vở", và chữ dính "BusinessExceptionunchecked". (2) Code ném `BatchException(msg, null)` nên mất danh sách errors, trái với Tóm tắt; biến `ok` khai báo mà không dùng. (3) Bảng thiếu dòng phân cách. (4) Pitfall quy chi phí log stack cho fillInStackTrace là sai, vì fillInStackTrace chạy lúc tạo exception. (5) "Bắt SQLException của repository" thiếu điều kiện: JdbcTemplate và Spring Data đã dịch lỗi sang `DataAccessException`. (6) Thiếu cảnh báo về ranh giới transaction: nếu `@Transactional` bao cả `process()` thì lỗi ném ở cuối rollback mọi dòng tốt; còn BusinessException từ `processOne` (REQUIRED) đánh dấu rollback-only, nên lúc commit sẽ gặp `UnexpectedRollbackException`. | Sửa thành "thầm lặng", "nửa vời" và "BusinessException (unchecked)". Ném `BatchException("Xong " + ok + ..., errors)`. Thêm dòng `\|---\|---\|---\|`. Sửa lý do thành: mỗi stack phải dựng mảng `StackTraceElement` rồi format. Thêm điều kiện "JDBC thuần". Thêm pitfall: transaction theo từng dòng hoặc từng chunk (`REQUIRES_NEW`, `TransactionTemplate`, chunk của Spring Batch). Reviewer: không thấy lỗi thêm. Đã chạy lại code với stub trên JDK 17: in ra "Xong 3 dòng, lỗi 2 dòng", có đủ danh sách lỗi và giữ cause. |
| core-146 | (1) Ví dụ invariance bị đảo chiều (ở Tóm tắt, mục lý do và Trả lời mẫu). (2) Dùng `sort` thay cho `sorted`. (3) Ghi "Comparator&lt;Object&gt; so sánh theo mã chung" là sai, vì Object không có mã. (4) Chưa trả lời phần "gọi được hay không được" của đề. (5) Bảng thiếu dòng phân cách. (6, reviewer) Vẫn còn Stream "sort" ở q "(map, sort, filter)", ở comment code "// Stream sort" và ở Trả lời mẫu "Trong Stream, list.sort(...)": Stream chỉ có `sorted`, còn `sort` là của List. | Viết lại đúng chiều: `List<PhieuThu>` không phải subtype của `List<DonHang>`. Thêm `sorted` và `List.sort`. Sửa chú thích Comparator&lt;Object&gt;. Thêm 3 gạch đầu dòng về gọi được/không được. Thêm `\|---\|---\|---\|---\|`. Reviewer: đổi q thành "(map, sorted, filter)", comment thành "// như List.sort / Stream.sorted", Trả lời mẫu thành "Với list.sort hay stream.sorted, Comparator&lt;? super DonHang&gt; chấp nhận…". Đã chạy lại javac 17: 4 lời gọi sai đều báo lỗi đúng như nội dung mô tả, còn PecsDemo biên dịch và chạy được. |

