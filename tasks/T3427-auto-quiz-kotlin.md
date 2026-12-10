# T3427 — 10 câu trắc nghiệm (kotlin) vào quiz-java.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-java.js`
After: T3391

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-java.js` (topic `kotlin`; id `qz-kotlin-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-kotlin-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: null safety, data class, extension function, scope function (let/apply/also/run), sealed class + when, coroutines suspend/launch/async, gọi qua lại với Java (@JvmStatic, @JvmOverloads). Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-kotlin đã có.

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
`node --check js/data/quiz-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- Đã thêm **10 câu** `qz-kotlin-071` … `qz-kotlin-080` vào cuối `js/data/quiz-java.js` (id lớn nhất trước đó toàn repo là 070; nối tiếp). Chỉ thêm: `git diff --stat HEAD` = 345 insertions, 0 deletions. Đếm kiểm chứng: validate báo kotlin 80 trắc nghiệm (trước 70).
- Các góc chọn (khác với 021–070 đã có ở các vòng trước): 071 `requireNotNull` ném IllegalArgumentException khác `!!` ở ranh giới API; 072 `copy()` — `==` true nhưng `===` false; 073 extension dispatch tĩnh theo kiểu khai báo (extension của lớp con không được gọi qua biến kiểu cha); 074 (multi) lồng `let`, `it` bị che khuất và cách đặt tên tham số; 075 when dạng câu lệnh trên sealed bỏ qua subclass lặng lẽ vs when biểu thức bắt buộc exhaustive; 076 `delay` vs `Thread.sleep` làm nghẽn thread pool Default (số liệu 4 nhân/8 tác vụ); 077 (multi, lead) hủy coroutine hợp tác — vòng lặp CPU không điểm suspend/`ensureActive()` thì `cancel()` không dừng được; 078 `@JvmStatic` trên `object` để Java gọi trực tiếp thay vì qua INSTANCE; 079 `@JvmOverloads` trên constructor cho Java; 080 (multi) data class khóa HashSet có `var id` trong constructor chính: đổi id làm mất dấu trong tập (bucket), cách sửa remove-trước-khi-sửa/dùng `val`.
- Phân bố: 3 câu multi (074, 077, 080 — đều ghi "(Chọn 2)"), đáp án đơn rải đều 0/1/2/3; level: 3 mid, 5 senior, 2 lead. Mọi `explain` giải thích cả vì sao từng phương án sai; thuật ngữ giải thích ở lần đầu xuất hiện.
- Kiểm chứng phía mình: `node --check js/data/quiz-java.js` OK; `node scripts/validate.js` không báo lỗi nào thuộc `quiz-java.js`/`qz-kotlin-071..080`.
- **Chưa chạy được trọn nghiệm thu build/validate toàn cục** vì worktree dùng chung đang có file của agent khác sửa dở bị lỗi cú pháp: `lessons-banking.js` (SyntaxError quanh dòng 10986, đang được sửa liên tục trong lúc chạy) và `q-kotlin.js` (kotlin-064 inline code chứa `{ }` lồng). Hệ quả: `build-light-index.js` dừng ở lessons-banking nên validate báo thêm `index-light.js đã cũ` và path lesson-banking knock-on. Đã kiểm chứng nền HEAD sạch bằng `bash scripts/verify-staged.sh HEAD` → OK, và `git diff HEAD -- js/data/quiz-java.js` chỉ gồm phần thêm ở trên. Theo luật sở hữu file, không tự sửa hai file kia. **Integrator cần chạy lại `node scripts/build-light-index.js` rồi `node scripts/validate.js` sau khi các agent kia hoàn tất** (dự kiến chỉ còn lỗi index cũ thuộc về phần build lại).
- Không commit, không đổi file nào khác ngoài `js/data/quiz-java.js` và file task này.
Reviewed-by: kilo (T3427R)
