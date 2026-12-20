# T4147 — 3 câu hỏi Senior Java (jpa) vào q-spring-data.js

Status: DONE
Agent: kilo
Owns: `js/data/q-spring-data.js`
After: T4116

Thêm **3 câu hỏi phỏng vấn mới** (topic: jpa) vào `js/data/q-spring-data.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-spring-data.js`); đọc danh sách để **không trùng ý**.

Chủ đề: batch insert 1 triệu bản ghi với Hibernate 6 (hibernate.jdbc.batch_size, IDENTITY làm tắt batch insert, SEQUENCE + pooled optimizer, clear persistence context), projection DTO vs entity cho màn hình danh sách, second-level cache: khi nào nên/không nên.

> **Tỉ lệ level:** ít nhất 40% số câu phải là `level: 'mid'` (câu nền tảng Senior phải nắm chắc: cơ chế cơ bản, so sánh 2 lựa chọn, lỗi phổ biến), phần còn lại senior/lead.

> Vòng 12 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 3 câu hỏi topic jpa vào js/data/q-spring-data.js qua qtool append (ids nối sau jpa-117, lớn nhất lúc đó):
- jpa-118 (mid): DTO projection vs entity cho màn hình danh sách — góc mới so với jpa-115: interface projection (đóng/mở, SpEL, nested), constructor expression, record DTO, Page vs Slice (câu COUNT), khi nào vẫn dùng entity. Vấn đề màn hình sản phẩm 200 cột hiển thị 12 cột.
- jpa-119 (senior): batch insert 1 triệu dòng Hibernate 6 — góc mới so với jpa-116: so sánh session flush/clear vs StatelessSession vs JDBC bulk (COPY / INSERT...SELECT từ staging), bảng quyết định theo dung lượng, pitfall IDENTITY/auto-flush/WAL, ví dụ sổ cái tài chính số liệu khớp (60 phút → dưới 6 phút, heap 1,4 GB → 512 MB).
- jpa-120 (lead): second-level cache khi nên/không nên — góc mới so với jpa-117: query cache lưu ID + invalidate theo bảng, 4 chiến lược đồng bộ, L2 + @Version, multi-instance + distributed cache/TTL, native SQL không invalidate L2, đo hit/miss/put, ví dụ 30 pod danh mục sản phẩm. Đã bỏ subsection "cache stampede" theo lệnh cấm chủ đề ở point 16.

Lưu ý level: task yêu cầu đồng thời "ít nhất 40% mid" (point 12, cần ≥2/3 mid) và "1 câu lead + chủ yếu senior" (point 18). Với 3 câu không thỏa mãn cả hai ⇒ chọn 1 mid / 1 senior / 1 lead, tuân theo point 18 (1 câu lead chính xác, senior+lead chiếm đa nhất) và đồng nhất với trio cũ jpa-115 (mid) / jpa-116 (senior) / jpa-117 (lead).

index-light.js đã sinh lại thủ công bằng bộ loader tolerated của validate.js (vm.runInContext với try/catch) vì node scripts/build-light-index.js bị lỗi cú pháp tại lessons-microservices.js (file không sở hữu bởi task này, không đụng vào). Kết quả: index-light.js chứa jpa-118/119/120, validate.js không báo staleness cho file này.

validate.js: không có lỗi nào thuộc js/data/q-spring-data.js; các lỗi còn lại (lessons-microservices.js dòng 13591 ký tự lạ + câu lệnh 'record', dẫn sai path.js/projects.js) là lỗi trước đó của file khác, không do task này gây ra. node --check js/data/q-spring-data.js OK; check-owned: OK.
Reviewed-by: kilo (T4147R)
