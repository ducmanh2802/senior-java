# T3777 — Rà soát chất lượng 10 câu hỏi trong q-concurrency-jvm.js (chủ đề concurrency)

Status: DONE
Agent: (free)
Owns: `js/data/q-concurrency-jvm.js`
Audit-ids: concurrency-102 concurrency-103 concurrency-104 concurrency-105 concurrency-106 concurrency-107 concurrency-108 concurrency-109 concurrency-110 concurrency-111

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-concurrency-jvm.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-concurrency-jvm.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3777-audit-q-concurrency-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| concurrency-102 | follow/tags/refs bị nhốt trong `a` kèm rác `},`; hai mục trả lời trùng nhau, mẫu chỉ 76 từ; sai kỹ thuật: WebClient dùng virtual thread, class `WebMvcMDCFilter` không có thật, `StructuredTaskScope.open()` không có ở JDK 21, metric carrier bịa tên, version driver JDBC 8.0.33/42.6.0 không chắc | Tách follow/tags/refs thành field thật (bỏ ref MySQL 8.0.33), gộp hai mục trả lời thành mẫu 170 từ; sửa nội dung WebClient → HTTP blocking/WebFlux, bỏ WebMvcMDCFilter, bỏ `StructuredTaskScope.open()`, đổi tên metric carrier, bỏ version driver cụ thể |
| concurrency-103 | follow/tags/refs bị nhốt trong `a` kèm rác `},`; hai mục trả lời trùng nhau, mẫu 74 từ; snippet thiếu đóng ngoặc `)` (3 chỗ); test dùng `completeOnTimeout` 4 tham số + `delayedExecutor` không tồn tại; typo "canh báo" | Tách follow/tags/refs ra field thật, gộp trả lời thành mẫu 204 từ; đóng đủ ngoặc, bỏ `orTimeout(300)` thừa trên cùng future với `completeOnTimeout`; viết lại test bằng mock chậm + timeout ngắn và ghi rõ API không nhận executor; sửa "cảnh báo" |
| concurrency-104 | follow/tags/refs bị nhốt trong `a` kèm rác `},`; hai mục trả lời trùng nhau, mẫu 77 từ; từ lạ "corredor"; snippet gọi `acquire()` (checked exception) trong lambda Supplier không biên dịch được; tên metric queue depth thread-pool bịa | Tách follow/tags/refs ra field thật, gộp trả lời thành mẫu 187 từ; "corredor" → "hành lang"; đổi snippet sang `tryAcquire` có xử lý `InterruptedException` và release trong finally; bỏ tên metric bịa, ghi mô tả generic |
| concurrency-105 | Trả lời mẫu 126 từ (thiếu chuẩn 150–220); tên metric HikariCP viết lẫn gạch dưới | Thêm quy trình bật thử theo nhóm instance + kiểm tra `supplyAsync` không executor, mẫu đạt 196 từ; đổi `hikaricp_connections_active` → `hikaricp.connections.active` |
| concurrency-106 | Trả lời mẫu 125 từ; bảng ghi sai `cancel(true)` "gọi interrupt thread" (thực tế CompletableFuture bỏ qua tham số này) | Thêm cách phân bổ ngân sách song song/tuần tự và log fallback, mẫu đạt ~206 từ; sửa ô bảng thành "Không gọi interrupt thread (tham số bị bỏ qua)" |
| concurrency-107 | Trả lời mẫu 121 từ; từ tiếng Anh lạc "compartment(s)" nhiều chỗ gây khó hiểu cho người mới | Thêm đoạn tính permit theo Little's law + metric/cảnh báo từ chối, mẫu đạt 182 từ; đổi toàn bộ "compartment(s)" → "khoang" |
| concurrency-108 | Thiếu heading chuẩn (đặt "Trả lời phỏng vấn 1 phút", 103 từ); claim chắc nịch "JDK 18+ map weakCompareAndSet thành strong CAS"; nêu JDK nội bộ LongAdder/Striped64 đã dùng VarHandle (không chắc); code mẫu thụt dòng lệch + chữ "pushed" lạc | Đổi heading thành `### Trả lời mẫu khi phỏng vấn`, viết lại mẫu 189 từ; làm mềm claim thành "nhiều JDK hiện triển khai bằng strong CAS"; bỏ nêu LongAdder/Striped64; sửa thụt dòng và "pushed" → "đẩy ra cho thread khác thấy" |
| concurrency-109 | Thiếu heading chuẩn ("Trả lời phỏng vấn 1 phút", 93 từ); bảng 4 cách publish chứa code fence `~~~java` trong ô bảng làm hỏng render bảng | Đổi heading thành `### Trả lời mẫu khi phỏng vấn`, viết lại mẫu 182 từ; thay code fence trong bảng bằng inline code `{{...}}` |
| concurrency-110 | Thiếu heading chuẩn ("Trả lời phỏng vấn 1 phút", 95 từ); snippet jcstress sai API: actor nhận tham số state, outcome dùng chuỗi "TERMINATED"/"RUNNING" và `S_Result` cho String; ví dụ tearing không phân biệt được giá trị đúng/sai | Đổi heading thành `### Trả lời mẫu khi phỏng vấn`, viết lại mẫu 179 từ; viết lại 2 snippet jcstress đúng chuẩn (actor không nhận state, `Z_Result`, outcome số) và sửa ví dụ tearing: writer đảo giữa hai giá trị A/B để outcome rách `0, 0` và `-1, -1` phân biệt được |
| concurrency-111 | Trả lời mẫu 149 từ (thiếu 1 từ so với chuẩn 150); từ sai "bếp sĩ"; câu garbled "Một câu nói rõ chỗ so sánh này không còn đúng"; ghi quá "mỗi thread vài megabyte" | Thêm câu về từ chối nhanh 503 khi pool đầy, mẫu đạt 186 từ; "bếp sĩ" → "đầu bếp"; viết lại câu garbled thành "Một quan niệm sai cần tránh"; đổi thành "mỗi thread khoảng 1 MB, tùy cấu hình -Xss" |

Reviewed-by: kilo (T3777R)
