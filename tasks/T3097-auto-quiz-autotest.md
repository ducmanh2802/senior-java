# T3097 — 10 câu trắc nghiệm (autotest) vào quiz-autotest.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-autotest.js`

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-autotest.js` (topic `autotest`; id `qz-autotest-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-autotest-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: Selenium/Playwright: locator ổn định, explicit wait vs implicit wait, Page Object Model, test API bằng RestAssured, chạy song song, flaky test, báo cáo Allure, tích hợp CI. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-autotest đã có.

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
`node --check js/data/quiz-autotest.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- 2026-12-23 (integrator): bỏ dòng After vì task phụ thuộc đã CANCELLED, nên trước đây worker không bao giờ nhận task này.
- 2026-12-23 (kilo): thêm 10 câu trắc nghiệm qz-autotest-091..100 vào js/data/quiz-autotest.js (topic autotest): scoped locator trong bảng (091), chờ biến mất/invisibility vs implicit wait (092), POM method trả về trang đích (093), RequestSpecification tái sử dụng RestAssured (094), practice chạy song song JUnit 5 (095 multi), flaky do email ngẫu nhiên (096), Allure environment.properties + history/trend (097 multi), Testcontainers cần Docker trên CI (098), gộp allure-results của các shard (099), cookie session RestAssured (100 multi). node --check, build-light-index, validate.js → OK.
Reviewed-by: kilo (T3097R)
