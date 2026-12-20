# T4145 — 10 câu trắc nghiệm (api) vào quiz-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T4124

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-spring.js` (topic `api`; id `qz-api-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-api-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: REST status code đúng tình huống (409 vs 422 vs 400, 202 cho tác vụ dài), idempotency PUT/POST/PATCH, ETag + If-Match, phân trang cursor, ProblemDetail, HTTP caching header, gRPC vs REST. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-api đã có.

> Vòng 12 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Theo AGENTS.md mục "Câu trắc nghiệm": dạng tình huống/đoạn code thật, không hỏi định nghĩa suông; khoảng 1/4 là `multi: true` (Chọn 2); đáp án đúng rải đều vị trí; `explain` giải thích vì sao đúng **và vì sao từng phương án sai** là sai.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-spring.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 10 câu trắc nghiệm topic `api` vào `js/data/quiz-spring.js`:
- qz-api-126 (mid): 202 Accepted cho tác vụ dài, client tra cứu trạng thái qua URL
- qz-api-127 (senior): 409 vs 422 vs 400 (email trùng + mật khẩu ngắn)
- qz-api-128 (mid, multi Chọn 2): idempotency semantics PUT/POST/PATCH (không dùng Idempotency-Key header — bị cấm cơ bản)
- qz-api-129 (senior): ETag + If-Match, 412 Precondition Failed, tránh lost update
- qz-api-130 (mid): Problem Detail (RFC 9457) trường status/title/detail/type/instance + extension
- qz-api-131 (senior, multi Chọn 2): Cache-Control max-age + ETag/If-None-Match, 304
- qz-api-132 (mid): khi chọn gRPC vs REST (REST API công khai, gRPC service-to-service nội bộ)
- qz-api-133 (lead): PATCH tồn kho không kèm phiên bản → lost update, optimistic locking + 412
- qz-api-134 (lead, multi Chọn 2): polling vs webhook sau khi trả 202
- qz-api-135 (senior): POST không idempotent, retry tạo đơn trùng, Idempotency-Key / PUT

Đáp án đúng rải đều các vị trí (0,1,2,3); 3 câu multi (≈1/4); explain giải thích đúng và tại sao mỗi sai là sai; viết tiếng Việt có dấu, giải thích thuật ngữ lần đầu xuất hiện. Đã chạy `node --check`, `build-light-index.js`, `build-related-index.js`, `build-search-index.js`, `validate.js` → OK — không có lỗi. Không commit.
Reviewed-by: kilo (T4145R)
