# T3107 — 10 câu trắc nghiệm (kotlin) vào quiz-java.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-java.js`
After: T3026

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-java.js` (topic `kotlin`; id `qz-kotlin-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-kotlin-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: null safety, data class, extension function, scope function (let/apply/also/run), sealed class + when, coroutines suspend/launch/async, gọi qua lại với Java (@JvmStatic, @JvmOverloads). Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-kotlin đã có.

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
`node --check js/data/quiz-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 10 câu trắc nghiệm kotlin vào js/data/quiz-java.js: qz-kotlin-061 → qz-kotlin-070 (nối tiếp số lớn nhất qz-kotlin-060).
Chủ đề: null safety (platform type), extension function, scope function (let/apply/also/run), sealed class + when, coroutines (launch/async, suspend), Java interop (@JvmOverloads, @JvmField).
- 2 câu multi: true (061, 066), q kết "(Chọn 2)", đáp án tăng dần.
- Đáp án rải đều các vị trí 0/1/2/3.
- explain giải thích đáp án đúng + vì sao từng phương án sai; kết > Senior tip.
- Viết tiếng Việt có dấu đầy đủ; không backtick, không ${} trong nội dung template literal.
- node --check js/data/quiz-java.js: OK.
- node scripts/build-light-index.js: OK (sinh lại js/data/index-light.js).
- node scripts/validate.js: quiz-java.js không còn lỗi.
- Còn 2 LỖI trước đó trong js/data/q-concurrency-jvm.js (concurrency-109.refs[1] url không https/có khoảng trắng; concurrency-110.a inline code có dấu { } lồng nhau) — file KHÔNG thuộc task này (task sở hữu quiz-java.js), theo AGENTS.md mục 3 không được sửa, cần task sở hữu q-concurrency-jvm.js xử lý. Cũng có Cảnh báo path.js (311 bài học không trong PATH) — không liên quan task này.
Reviewed-by: kilo (T3107R)
