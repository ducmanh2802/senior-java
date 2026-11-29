# T2954 — 10 câu trắc nghiệm (api) vào quiz-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T2927

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-spring.js` (topic `api`; id `qz-api-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-api-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: REST status code đúng tình huống (409 vs 422 vs 400, 202 cho tác vụ dài), idempotency PUT/POST/PATCH, ETag + If-Match, phân trang cursor, ProblemDetail, HTTP caching header, gRPC vs REST. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-api đã có.

> Vòng 5 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
Đã thêm 10 câu vào `js/data/quiz-spring.js` (id nối tiếp max cũ là qz-api-055): qz-api-056..065, topic `api`.
- 056: thiếu Vary: Accept-Language khiến CDN phục vụ sai ngôn ngữ (HTTP caching header).
- 057: conditional GET If-None-Match khớp -> 304 Not Modified (ETag).
- 058 (multi): deadline gRPC lan truyền downstream + hủy khi hết hạn (gRPC vs REST).
- 059: PATCH "increment" (relative) không idempotent, retry 3 lần = +15; cách sửa Idempotency-Key.
- 060: JSON hỏng cú pháp -> 400 vs JSON hợp lệ quantity âm -> 422 (status đúng tình huống).
- 061: PUT sai method -> 405 + header Allow.
- 062 (multi): 202 Accepted cho tác vụ dài + theo dõi job qua resource trạng thái.
- 063: PUT + If-None-Match: * = create-if-absent, tồn tại -> 412 (ETag/If-Match).
- 064 (multi): OFFSET sâu chậm vì quét bỏ n dòng; cursor/keyset pagination (phân trang cursor, góc hiệu năng).
- 065: Spring ProblemDetail (spring.mvc.problemdetails.enabled + @RestControllerAdvice setProperty errors).
3/10 multi (~1/4), đáp án rải đều vị trí, explain nêu vì sao từng phương án sai. Không trùng góc với các câu qz-api 009-055 (đã đọc, chọn góc mới: Vary, 304 GET, deadline, PATCH relative, parse vs semantic, 405+Allow, 202 job polling, If-None-Match:*, deep-offset, Spring ProblemDetail).

Nghiệm thu: `node --check js/data/quiz-spring.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` không báo lỗi nào cho quiz-spring.js (api 67->77 trắc nghiệm). Validate chưa in "OK — không có lỗi." vì các file của task khác đang dở (q-system-design.js, lessons-concurrency.js, lessons-jpa.js, lessons-microservices.js) — không thuộc quyền sở hữu của task này. KHÔNG commit.
Reviewed-by: kilo (T2954R)
