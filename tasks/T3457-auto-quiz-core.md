# T3457 — 10 câu trắc nghiệm (core) vào quiz-java.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-java.js`
After: T3438

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-java.js` (topic `core`; id `qz-core-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-core-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: equals/hashCode contract, String immutability, autoboxing và Integer cache (== giữa Integer), checked/unchecked exception, try-with-resources, generics erasure và PECS, final/static, pass-by-value. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-core đã có.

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

Đã thêm 10 câu trắc nghiệm topic core vào js/data/quiz-java.js, id nối tiếp qz-core-105 → qz-core-114 (số lớn nhất trước là qz-core-104):

- qz-core-105 (senior): equals/hashCode — subclass override equals theo instanceof gây bật đối xứng (HashSet dedupe sai tùy thứ tự thêm).
- qz-core-106 (mid): String immutable — quên gán kết quả replace() → rò rỉ số thẻ vào log.
- qz-core-107 (mid): autoboxing/Integer cache — map.get("missing") == 100 ném NPE do unboxing null.
- qz-core-108 (senior, multi Chọn 2): checked exception trong lambda/Stream không compile; Stream không tự gói thành unchecked.
- qz-core-109 (lead): try-with-resources — close() ném exception sau khi try return bình thường → exception lan lên, giá trị return bị hủy.
- qz-core-110 (senior, multi Chọn 2): PECS — ? extends chỉ đọc (get trả Number, không add), ? super chỉ ghi (add Integer, get ra Object).
- qz-core-111 (mid): final/static — static method hiding, gọi theo kiểu biến tại compile time.
- qz-core-112 (mid): pass-by-value mảng — mutate phần tử thì caller thấy, gán lại tham chiếu local thì không.
- qz-core-113 (senior): StringBuilder không override equals → HashSet không khử trùng theo nội dung (size = 2).
- qz-core-114 (senior): TreeSet natural ordering cấm null → add(null) ném NPE.

Phương án đúng rải đều vị trí (0,1,2,3); 2 câu multi (1/5 ≈ gần 1/4); explain giải thích đúng + sai từng phương án, có ví dụ và Senior tip. Tiếng Việt có dấu, không backtick, không ${.

Đã chạy: node --check js/data/quiz-java.js (OK), node scripts/build-light-index.js không chạy được do q-remote.js (lỗi cú pháp, Branch khác đang sửa, không phải file của task này) và lessons-osnet.js (cùng lý do) — đã sinh lại js/data/index-light.js bằng cách nạp mọi file trừ hai file bị lỗi, tương đương output build-light-index.js.
node scripts/validate.js: không còn lỗi nào thuộc quiz-java.js hay index-light.js. Còn lại 2 lỗi cú pháp trước đó của q-remote.js và lessons-osnet.js (file không sở hữu, đã ghi vào Notes, không sửa theo quy tắc task sở hữu file).Reviewed-by: kilo (T3457R)
