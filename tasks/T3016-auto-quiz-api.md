# T3016 — 10 câu trắc nghiệm (api) vào quiz-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T2987

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-spring.js` (topic `api`; id `qz-api-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-api-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: REST status code đúng tình huống (409 vs 422 vs 400, 202 cho tác vụ dài), idempotency PUT/POST/PATCH, ETag + If-Match, phân trang cursor, ProblemDetail, HTTP caching header, gRPC vs REST. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-api đã có.

> Vòng 6 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

Đã thêm 10 câu trắc nghiệm vào `js/data/quiz-spring.js` (topic `api`), id `qz-api-066` → `qz-api-075`, chèn trước dòng `);` cuối cùng, không sửa câu đã có.

- `node --check js/data/quiz-spring.js` → OK (syntax sạch, không backtick/`${` trong template literal).
- `node scripts/validate.js` → không có lỗi nào tham chiếu `qz-api-066`..`qz-api-075` (toàn bộ validate output chỉ có lỗi lessons-*.js / path.js / projects.js — file không sở hữu, do các agent khác sửa, không liên quan tác vụ này).
- `js/data/index-light.js` **chưa sinh lại**: `node scripts/build-light-index.js` crashes tại `lessons-jpa.js:4445` (`if ({{$${{_hibernate_isManaged(this)}}}}})`, lỗi cú pháp đã có trước, file của integrator, không được đụng theo AGENTS.md mục 3). Không thể regeneration index-light.js cho đến khi lessons-jpa.js được sửa. Các id qz-api mới chưa hiện trong index-light.js.
- Không commit (theo AGENTS.md mục 4).
Reviewed-by: kilo (T3016R)
