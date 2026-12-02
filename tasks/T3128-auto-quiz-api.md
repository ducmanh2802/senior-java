# T3128 — 10 câu trắc nghiệm (api) vào quiz-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T3115

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-spring.js` (topic `api`; id `qz-api-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-api-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: REST status code đúng tình huống (409 vs 422 vs 400, 202 cho tác vụ dài), idempotency PUT/POST/PATCH, ETag + If-Match, phân trang cursor, ProblemDetail, HTTP caching header, gRPC vs REST. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-api đã có.

> Vòng 7 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Theo AGENTS.md mục "Câu trắc nghiệm": dạng tình huống/đoạn code thật, không hỏi định nghĩa suông; khoảng 1/4 là `multi: true` (Chọn 2); đáp án đúng rải đều vị trí; `explain` giải thích vì sao đúng **và vì sao từng phương án sai** là sai.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-spring.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm 10 câu qz-api-086 đến qz-api-095:
- qz-api-086: 412 Precondition Failed cho optimistic locking (If-Match) vs 409/422
- qz-api-087: Idempotency-Key pattern (POST), đúng/sai về response cached
- qz-api-088 (multi): ETag strong, If-None-Match GET 304, If-Match PUT optimistic lock
- qz-api-089: Spring 6 ProblemDetail + spring.mvc.problemdetails.enabled tự xử lý validation error
- qz-api-090: Cache-Control public, max-age, must-revalidate cho force reload (F5/Ctrl+F5)
- qz-api-091: gRPC deadline propagation, context deadline exceeded lan ngược
- qz-api-092 (multi): Cursor pagination encode created_at+id, không lệch khi chèn mới, index composite DESC
- qz-api-093: API versioning chuyển tiếp an toàn cho mobile (Sunset header, deploy song song, monitor)
- qz-api-094 (multi): Webhook HMAC verify constant-time, raw body, deduplication Redis SETNX
- qz-api-095: Sliding window log vs token bucket — độ chính xác tuyệt đối, trade-off bộ nhớ/hiệu năng

Tất cả câu hỏi: tiếng Việt có dấu, explain chi tiết đúng/sai từng phương án, multi: true cho 3/10 câu, đáp án rải đều vị trí.Reviewed-by: kilo (T3128R)
