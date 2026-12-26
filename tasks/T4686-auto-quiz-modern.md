# T4686 — 10 câu trắc nghiệm (modern) vào quiz-java.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-java.js`
After: T4651

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-java.js` (topic `modern`; id `qz-modern-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-modern-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: record, sealed class, pattern matching instanceof/switch (Java 21), text block, var, Stream API (Collectors, teeing, toList bất biến), Optional dùng đúng/sai, virtual threads cơ bản. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-modern đã có.

> Vòng 14 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals, graceful shutdown / preStop / readiness-liveness probe (track devops đã có 12 bài, tới lesson-devops-035). Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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
Đã thêm 10 câu qz-modern-007..016 vào `js/data/quiz-java.js` (topic `modern`), kế tiếp 006 trong `js/data/quiz.js`.
Nội dung: 007 record + component mảng (equals/hashCode reference), 008 sealed subclass bắt buộc modifier, 009 instanceof pattern scope, 010 switch pattern null, 011 text block newline/indentation, 012 var + anonymous class, 013 toList vs Collectors.toUnmodifiableList (multi Chọn 2), 014 Collectors.teeing, 015 Optional.map vs flatMap, 016 virtual threads (multi Chọn 2). 2/10 multi; đáp án rải 0,1,2,3,0,1,2,3 và [0,2], [1,3].
Kiểm tra: `node --check js/data/quiz-java.js` OK; `node scripts/validate.js quiz-java.js` không lỗi của file; `node scripts/check-owned.js tasks/T4686-auto-quiz-modern.md` → OK. `build-light-index`/full validate tạm thời bị chặn bởi lỗi cú pháp chưa sửa trong `js/data/lessons-design.js` (file khác, đang edit bởi agent khác) — không sửa file này theo luật sở hữu file; cần chạy lại build-light-index khi file đó được sửa xong.
Reviewed-by: kilo (T4686R)
