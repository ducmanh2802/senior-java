# T4708 — 10 câu trắc nghiệm Design Pattern vào quiz-patterns.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-patterns.js`

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-patterns.js` (topic `patterns`; id `qz-patterns-NNN` nối tiếp số lớn nhất hiện có: `grep -ho "qz-patterns-[0-9]*" js/data/quiz-patterns.js | sort -V | tail -1`).

Chủ đề: Strategy (khi nào thay if/else, khác State), Observer (leak/unsubscribe, thứ tự), Builder (invariant, validate), Decorator vs Proxy, Template Method vs Strategy, Abstract Factory, Memento, Mediator, Visitor, Service Locator/DI anti-pattern. Đọc 32 câu hiện có để chọn góc chưa có; không hỏi lại định nghĩa suông.

Theo AGENTS.md mục 4 (Câu trắc nghiệm): dạng tình huống/đoạn code thật, không hỏi định nghĩa suông; khoảng 1/4 là `multi: true` (Chọn 2: 4–6 options không trùng, answer là mảng 2–3 index tăng dần, câu hỏi ghi rõ "(Chọn N)"); câu một đáp án có đúng 4 options không trùng, answer 0..3; đáp án đúng rải đều vị trí; `level` tuỳ chọn đặt ngay sau `topic` (mid/senior/lead); `explain` giải thích vì sao đáp án đúng **và vì sao từng phương án sai** là sai.

## Luật
- Đọc AGENTS.md trước (mục 4–6, 9, 10, 12, 16 tuỳ loại nội dung). **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ**; không lẫn chữ Trung/Nhật/Hàn.
- Trong nội dung đưa vào js/data: **không** dùng dấu huyền (backtick), **không** dùng chuỗi nội suy đô-la-mở-ngoặc của template literal; chỉ dùng markup AGENTS.md mục 5 (**đậm**, {{code}}, ###, bảng, ~~~java/sql/yaml/json/seq/flow).
- **Chỉ THÊM** nội dung mới vào đúng file Owns; không sửa mục đã có, không sửa file khác, không commit, không chạy git, không mở trình duyệt, không npm install.
- Trước khi viết: đọc nhanh nội dung hiện có của file/chủ đề để **không trùng ý** (qtool list/show, grep id + tiêu đề). Nếu ý được giao đã có, chọn góc gần nhất chưa có và ghi Notes.
- Kiến thức phải ĐÚNG: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa API/flag/giá trị mặc định/số liệu; không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm chuẩn bị phỏng vấn Senior/Lead: giải thích từ gốc, từng bước, VÌ SAO, ví dụ cụ thể có số liệu khớp nhau.

## Nghiệm thu
`node --check js/data/quiz-patterns.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4708-auto-quiz-patterns.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes
- Đã thêm qz-patterns-033..042 vào `js/data/quiz-patterns.js` (senior: 033 Strategy trạng thái dùng chung, 034 Observer leak/CME [multi], 035 Builder validate/invariant [multi], 036 Proxy động JDK, 037 Template Method vs Strategy bùng nổ lớp con, 039 Memento đóng gói, 041 Visitor; mid: 038 Abstract Factory, 040 Mediator; lead: 042 Service Locator [multi]). Không sửa Status/Agent/Owns theo yêu cầu subagent.
- Đã chạy `node --check js/data/quiz-patterns.js` (OK) và `node scripts/validate.js`: không có lỗi thuộc quiz-patterns.js; còn lỗi index-light và file khác (bugs.js, lessons-concurrency.js, path.js) ngoài phạm vi sở hữu, không chạy build-light-index/check-owned theo chỉ dẫn.

Reviewed-by: kilo (T4708R)
