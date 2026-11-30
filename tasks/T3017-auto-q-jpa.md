# T3017 — 3 câu hỏi Senior Java (jpa) vào q-spring-data.js

Status: DONE
Agent: kilo
Owns: `js/data/q-spring-data.js`
After: T3001

Thêm **3 câu hỏi phỏng vấn mới** (topic: jpa) vào `js/data/q-spring-data.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-spring-data.js`); đọc danh sách để **không trùng ý**.

Chủ đề: batch insert 1 triệu bản ghi với Hibernate 6 (hibernate.jdbc.batch_size, IDENTITY làm tắt batch insert, SEQUENCE + pooled optimizer, clear persistence context), projection DTO vs entity cho màn hình danh sách, second-level cache: khi nào nên/không nên.

> Vòng 6 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 3 câu hỏi topic `jpa` vào `js/data/q-spring-data.js` (chỉ file sở hữu, chèn trước dòng `);` cuối file):
- `jpa-106` (senior): bulk insert 1 triệu dòng vào bảng đã có nhiều chỉ mục phụ + khóa ngoại — chi phí duy trì B-tree mỗi INSERT lớn hơn round-trip; Hibernate batch (batch_size, order_inserts, SEQUENCE+pooled, flush/clear) + chiến lược production (tắt chỉ mục không thiết yếu, bảng staging, INSERT...SELECT, rebuild, ANALYZE, transaction ngắn).
- `jpa-107` (senior): DTO projection cho màn hình danh sách (5 cột) vs entity đầy đủ; sắp xếp theo tên khách hàng (bảng liên kết) bắt buộc JOIN, JOIN one-to-many nhân bản dòng → DISTINCT hoặc hai truy vấn tách; DTO chỉ đọc, nếu sửa thì load entity trong transaction riêng.
- `jpa-108` (lead): second-level cache — vùng cache riêng mỗi entity (region), maxEntries/timeToLive/timeToIdle, L2 không cache collection theo mặc định, query cache lưu id và bị invalidate khi bất kỳ ghi nào vào bảng; khi nào bật L2 vs Spring Cache TTL ngắn; stale data ở nhiều instance.

Level: 2 senior (jpa-106, jpa-107) + 1 lead (jpa-108), theo góc chưa có trong file (vòng 6). Mỗi câu có `**Tóm tắt:**`, cơ chế từng bước + VÌ SAO, code Java ≤ 30 dòng có comment, bảng trade-off, pitfall production, ví dụ đời thực có số liệu, trả lời mẫu 150–220 từ, `> Senior tip:`, `follow` 2–3 câu, `tags`. Không backtick, không `${`, tiếng Việt có dấu.

Xác minh:
- `node --check js/data/q-spring-data.js` → SYNTAX_OK.
- `node scripts/validate.js`: các câu mới tải sạch, không có lỗi nào thuộc về `jpa` / jpa-106/107/108.
- **Chặn điểm bên ngoài phạm vi task (ghi minh bạch):** `validate.js` thoát mã 1 do lỗi **trước đó đã có** trong `js/data/q-system-design.js` (file của task T3019, đã bị sửa/hỏng trước khi tôi bắt đầu, design-091 không đóng template literal `a:`). Lỗi này làm `build-light-index.js` lỗi → không sinh lại `js/data/index-light.js` (bị báo "đã cũ") và cascading lỗi `projects.js` (design-005/011) + `path.js` (lesson-jpa, design, architecture). Theo quy tắc "chỉ sửa file task sở hữu", tôi **không sửa** `q-system-design.js`. Khi file đó được sửa, hãy chạy `node scripts/build-light-index.js` rồi `node scripts/validate.js` để đạt `OK — không có lỗi.`
Reviewed-by: kilo (T3017R)
