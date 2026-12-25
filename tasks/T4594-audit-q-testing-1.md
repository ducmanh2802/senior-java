# T4594 — Rà soát chất lượng 10 câu hỏi trong q-soft.js (chủ đề testing)

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
Owns: `js/data/q-soft.js`
Audit-ids: testing-037 testing-038 testing-039 testing-040 testing-041 testing-042 testing-043 testing-044 testing-045 testing-046

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-soft.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-soft.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4594-audit-q-testing-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

## Notes (Claude, 2026-12-25)

Đã rà soát 10 id testing-037..046 trong js/data/q-soft.js qua hai lượt: writer, rồi reviewer đối kháng. Chỉ field `a` thay đổi. Số object là 251 cả trước và sau.
- Lượt writer: một lệnh `qtool apply` gồm 24 `@@ fix`, sửa 7 id (037, 039, 041, 042, 043, 044, 046).
- Lượt reviewer: một lệnh `qtool apply` gồm 7 `@@ fix`, sửa thêm 3 id (041, 043, 045).
- So với HEAD, các id đã đổi là 037, 039, 041, 042, 043, 044, 045, 046. Hai id 038 và 040 giữ nguyên.

Kiểm chứng của writer (chạy thật hoặc javap trên jar thật):
- Flyway 12.4.0: `MigrateResult.success`, `ValidateResult.validationSuccessful` và `validateMigrationNaming(boolean)` đều có thật. Đã chạy: `cleanDisabled` mặc định là true.
- Testcontainers 2.0.5, chạy thật với Docker 29.8.2 và JUnit 6.0.3:
  - `@Container` static ở class cha trừu tượng: 2 class con nhận 2 container khác nhau, id và port đều khác. Start trong khối static: 2 class con dùng chung 1 container.
  - Ryuk bật, JVM gọi `Runtime.halt()` (giống kill -9, không chạy shutdown hook): container bị xoá sau 14 giây.
  - `TESTCONTAINERS_RYUK_DISABLED=true` và JVM gọi halt: container vẫn chạy sau 25 giây. Ryuk tắt nhưng JVM thoát bình thường: shutdown hook xoá container.
  - javap: PostgreSQLContainer mặc định chờ dòng log "ready to accept connections" xuất hiện 2 lần. Container reuse mang label `org.testcontainers.hash` và không đăng ký với ResourceReaper. Ryuk mount Docker socket.
  - README moby-ryuk: Ryuk dọn khi kết nối đóng, sau `RYUK_RECONNECTION_TIMEOUT` (mặc định 10s).
- JSONAssert 1.5.3, chạy thật: LENIENT cho qua trường thừa và mảng đổi thứ tự. Đổi tên trường, đổi kiểu hay mất trường đều fail.
- WireMock 3.13.1 (javap): `baseUrl()`, `verify(int, …)`, `Fault.CONNECTION_RESET_BY_PEER` và `withFixedDelay` đều có thật.
- ArchUnit 1.5.1 (javap): `freeze.store.default.allowStoreCreation` mặc định là "false". `consideringAllDependencies()` và `NO_CLASSES_SHOULD_USE_FIELD_INJECTION` có thật.
- Spring: spring-boot-test 4.1.2 không còn MockBean/SpyBean. spring-test 7.0.10: `@MockitoSpyBean` xử lý được JDK proxy (repository Spring Data). `BeanOverrideContextCustomizer` có equals theo tập handler, nên mỗi tổ hợp mock khác nhau tạo một context khác.

Kiểm chứng thêm của reviewer:
- Chạy lại độc lập thí nghiệm Testcontainers 2.0.5 với Docker 29.8.2, kết quả khớp writer:
  - Class cha có `@Container`: 2 container khác id và port. Khối static: 1 container chung.
  - Ryuk bật và halt: container bị xoá sau khoảng 10 giây.
  - Ryuk tắt và halt: container còn chạy sau 20 giây; reviewer tự xoá theo id. Ryuk tắt và thoát bình thường: container bị xoá.
- javap Testcontainers 2.0.5:
  - Nhánh reuse không gọi `ResourceReaper.register`.
  - Lớp cũ `org.testcontainers.containers.PostgreSQLContainer<SELF>` vẫn còn, bên cạnh lớp mới `org.testcontainers.postgresql.PostgreSQLContainer`. Cả hai đều chờ log 2 lần, timeout 60 giây.
  - Khi không có Docker, Testcontainers báo "Could not find a valid Docker environment". Chuỗi "Cannot connect to the Docker daemon" không có trong jar.
- spring-test 6.2.0 (Boot 3.4.0) đã có nhánh `Proxy.isProxyClass` trong `MockitoSpyBeanOverrideHandler`. Vì vậy ghi chú "Spring Boot 3.4+" ở testing-045 là đúng.
- JSONAssert 1.5.3, chạy đúng comparator mới của testing-043:
  - Qua: thời điểm khác nhưng cùng định dạng, trường thừa.
  - Đỏ: số epoch, mất offset, dạng dd/MM/yyyy, mất createdAt, đổi tên trường, đổi kiểu trường.
- Tài liệu GitHub: service containers cần runner Linux, và runner self-hosted phải cài Docker. Runner ubuntu-latest có sẵn Docker.
- Flyway 9 đổi mặc định sang tắt clean (theo bài "Version 9 is coming" của Redgate).

Độ dài Trả lời mẫu sau hai lượt (số từ): 037=164, 038=184, 039=155, 040=167, 041=186, 042=181, 043=190, 044=176, 045=150, 046=153.

Gate:
- `node --check`: OK.
- `qtool check`: OK cho q-soft.js.
- `check-owned`: OK.
- Đã chạy lại `build-light-index.js`.
- `validate.js` chỉ còn 2 lỗi, đều ở lessons-security.js (agent khác đang làm).

| id | lỗi | đã sửa |
|---|---|---|
| testing-037 | Expand/contract sai: ghi "Release 3 (contract): ngừng ghi cột cũ, xoá cột cũ" trong cùng một release, nên pod release 2 còn chạy lúc rolling deploy sẽ lỗi. Điều này mâu thuẫn với test tương thích ngược ở Lớp 3 | Writer: tách thành Release 3 (ngừng ghi cột cũ) và Release 4 (migration xoá cột khi không còn pod nào dùng), kèm một câu giải thích |
| testing-038 | Không lỗi | Không sửa |
| testing-039 | Trả lời mẫu ghi gom 46 context xuống 5 "tiết kiệm hơn 8 phút", nhưng 41 × 11 giây chỉ ≈ 7,5 phút. Bảng chỉ nhắc @MockBean, không ghi Boot 3.4 đã deprecate và Boot 4 đã bỏ | Writer: đổi thành "khoảng bảy phút rưỡi". Thêm ghi chú: Boot 3.4+ dùng @MockitoBean, Boot 4 đã bỏ @MockBean, mỗi tổ hợp mock khác nhau vẫn tạo context mới |
| testing-040 | Không lỗi | Không sửa |
| testing-041 | Writer tìm: (1) Ryuk được mô tả là nhận lệnh qua "API HTTP khi JVM tắt" và "kill -9 thì không dọn"; thực tế Ryuk dọn khi kết nối TCP đứt, kể cả khi kill -9. (2) disableRyuk() là API bịa, Trả lời mẫu còn ghi Ryuk "không tắt được". (3) Reuse không "đặt tên cố định" mà dùng hash label; container reuse không bị Ryuk dọn. (4) Code singleton dùng @Testcontainers/@Container ở class cha nên mỗi class con khởi động container mới; comment thiếu chữ "không". (5) @ServiceConnection không "tự gán spring.datasource.*" mà tạo bean JdbcConnectionDetails. (6) pg_isready không phải wait strategy mặc định; new PostgreSQLContainer chưa tạo container. (7) "Chậm hơn H2 8-15 giây" mâu thuẫn với ví dụ 1 phút lên 4 phút 20 giây; Ví dụ ghi 5 sự cố (có deadlock dưới tải, Testcontainers không bắt được) trong khi Trả lời mẫu và Senior tip ghi 4; có chữ hỏng ("nhúc giây", "trăm trăm MB", "chạy đồng bộ"). Reviewer tìm thêm: (8) "GitHub Actions có thể dùng service containers" đứng như lối thoát khi runner thiếu Docker, nhưng service containers cũng cần Docker. (9) "Cannot connect to the Docker daemon" là lỗi của Docker CLI; Testcontainers báo "Could not find a valid Docker environment" | Writer: viết lại mục Ryuk (kết nối TCP, label phiên, chờ mặc định 10 giây; đặt TESTCONTAINERS_RYUK_DISABLED=true thì chỉ còn shutdown hook) và mục reuse (label org.testcontainers.hash, không đăng ký với Ryuk). Singleton đổi sang start trong khối static, bỏ @Container. Ghi @ServiceConnection tạo JdbcConnectionDetails, wait strategy chờ log 2 lần. Sửa số liệu và chữ hỏng, Ví dụ còn 4 sự cố, sửa Trả lời mẫu. Reviewer: ghi runner ubuntu-latest có sẵn Docker và service containers cũng cần Docker. Thêm chuỗi lỗi thật của Testcontainers, giữ chuỗi của Docker CLI kèm chú thích |
| testing-042 | Trả lời mẫu 148 từ, dưới 150 | Writer: thêm câu kết lấy số liệu từ Ví dụ đời thực (code cũ fail 20/20 lần, sau khi sửa xanh 200/200) |
| testing-043 | Writer tìm: Trả lời mẫu 147 từ. Reviewer tìm: code bỏ qua hẳn createdAt bằng (a, b) -> true, nên "đổi định dạng ngày" mà câu hỏi nêu sẽ lọt qua (thí nghiệm của writer: createdAt "x" vẫn PASS) | Writer: thêm câu kết (25 endpoint mobile, chặn 4 thay đổi phá vỡ trong 6 tháng). Reviewer: đổi createdAt sang RegularExpressionValueMatcher kiểm ISO-8601 có offset (đã chạy thật), thêm một câu giải thích sau code. Tóm tắt và Trả lời mẫu đổi thành "chỉ bỏ qua giá trị, vẫn kiểm định dạng" (Trả lời mẫu 190 từ) |
| testing-044 | Trả lời mẫu 148 từ, dưới 150 | Writer: thêm câu kết lấy 2 lỗi trong Ví dụ đời thực (chưa cấu hình timeout đọc, retry POST không có idempotency key) |
| testing-045 | Reviewer tìm: verify(repo, times(2)).findById ngầm giả định updatePrice không gọi findById. Cách viết phổ biến (findById rồi đổi giá) cho ra 3 lần, nên test đỏ dù cache đúng | Reviewer: thêm comment nêu rõ giả định ("nếu updatePrice cũng gọi findById thì là 3"). Không dùng clearInvocations, vì bean được inject có thể là AOP proxy bọc spy |
| testing-046 | Mục freeze không nói ArchUnit mặc định không tự tạo violation store (freeze.store.default.allowStoreCreation=false), nên lần chạy đầu báo lỗi thay vì ghi store | Writer: thêm ghi chú bật allowStoreCreation=true trong archunit.properties |

