# T3447 — 10 câu trắc nghiệm (api) vào quiz-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T3368

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-spring.js` (topic `api`; id `qz-api-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-api-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: REST status code đúng tình huống (409 vs 422 vs 400, 202 cho tác vụ dài), idempotency PUT/POST/PATCH, ETag + If-Match, phân trang cursor, ProblemDetail, HTTP caching header, gRPC vs REST. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-api đã có.

> Vòng 8 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Không viết thêm** về các chủ đề đã có quá nhiều bài/câu: circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit, cache stampede. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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

- Đã thêm 10 câu `qz-api-096` … `qz-api-105` (nối tiếp số lớn nhất 095 trước đó) vào cuối `js/data/quiz-spring.js` bằng `node scripts/qtool.js append`; chỉ thêm, không sửa mục cũ (diff HEAD của file: +347/−0, đúng một hunk ở cuối file). Đếm trước/sau trong `quiz-spring.js`: tổng 453 → 463 mục, topic `api` 82 → 92 mục.
- Góc chọn (đã đọc toàn bộ `qz-api-009`…`095` để tránh trùng; các chủ đề cấm thêm — circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit, cache stampede — đều không viết):
  - 096 (senior): phân biệt 502/503/504/500 ở tầng gateway khi deploy tắt pod giữa chừng.
  - 097 (senior): 202 cho job nhập CSV 2 triệu dòng + poll GET trạng thái (kể cả trường hợp job FAILED vẫn GET 200).
  - 098 (mid, multi [0,3]): DELETE idempotent về hiệu ứng đích dù lần hai trả 404, đối chiếu safe/idempotent với PUT/PATCH/POST.
  - 099 (senior): lost update do If-Unmodified-Since/Last-Modified chỉ chính xác tới giây; sửa bằng strong ETag theo cột version.
  - 100 (lead, multi [1,4]): cursor đổi limit giữa chừng vẫn đúng + timestamp trong cursor phải giữ độ vi giây của cột DB (lỗi sót/trùng ở ranh giới) + không tin userId trong cursor unsigned.
  - 101 (senior): ProblemDetail 422 cho lỗi chéo trường/nghiệp vụ (returnDate trước departDate, vượt sức chứa) với extension `errors[]` gắn đúng field, giữ status trong body khớp đường truyền.
  - 102 (mid): `stale-if-error=60` cho catalog khi origin sập, đối chiếu must-revalidate/stale-while-revalidate/max-age dài hơn.
  - 103 (senior): shared cache không lưu response của request có Authorization nếu thiếu public/s-maxage/must-revalidate (hit rate ~0% dù có max-age).
  - 104 (lead): gRPC retry storm khuếch đại tải (1.000 rps × 4 lần thử), sửa bằng retry có backoff+jitter, chỉ RPC idempotent + lỗi tạm thời, tôn trọng deadline còn lại; `maxAttempts` tính cả lần đầu.
  - 105 (senior): thứ tự pipeline kiểm tra 415 → 400 → 422 → 409 khi một request mắc cả bốn vấn đề.
- Đáp án đúng rải đều: các câu đơn có answer lần lượt 2,0,1,3,2,0,1,3; 2 câu multi; level 2 mid / 6 senior / 2 lead.
- Kiểm tra: `node --check js/data/quiz-spring.js` OK; `node scripts/build-light-index.js` đã chạy (ghi `js/data/index-light.js`); `node scripts/qtool.js check js/data/quiz-spring.js qz-api-096…105` → OK cho file của task.
- Lưu ý về validate toàn cục: `node scripts/validate.js` hiện còn 8 lỗi ở `labs-thread-057/058` trong `js/data/labs-thread.js` — file này thuộc agent khác đang làm dở trong cùng worktree (không phải file task sở hữu, không tự sửa theo Luật 3). Đã đối chiếu bằng `bash scripts/verify-staged.sh HEAD` → OK ở HEAD và qtool check khẳng định "8 error(s) in OTHER files — not yours"; phần của task (`quiz-spring.js` + `index-light.js`) không phát sinh lỗi validate nào. Khi agent sở hữu labs-thread hoàn thiện 057/058, validate toàn cục sẽ về OK.
- Không git commit/push, không mở trình duyệt, không npm install.
Reviewed-by: kilo (T3447R)
