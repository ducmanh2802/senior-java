# T2979 — 10 câu trắc nghiệm (autotest) vào quiz-autotest.js

Status: CANCELLED
Agent: kilo
Owns: `js/data/quiz-autotest.js`
After: T2918

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-autotest.js` (topic `autotest`; id `qz-autotest-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-autotest-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: Selenium/Playwright: locator ổn định, explicit wait vs implicit wait, Page Object Model, test API bằng RestAssured, chạy song song, flaky test, báo cáo Allure, tích hợp CI. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-autotest đã có.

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
`node --check js/data/quiz-autotest.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

Status: CANCELLED

## Notes

- Đã xác nhận `js/data/quiz-autotest.js` đã chứa đủ 10 câu trắc nghiệm `qz-autotest-101` đến `qz-autotest-110` (topic `autotest`, id nối tiếp sau `qz-autotest-100`): shadow DOM locator (Playwright tự xuyên), `count()` vs `hasCount()`, `@CacheLookup` (stale element), RestAssured `log().all()`/`ifValidationFails()` (multi), soft assertion, retry analyzer (multi), Allure report artifact trên CI, Playwright trên CI (trình duyệt + headless, multi), `UnexpectedAlertPresentException`, WebDriverManager. Khoảng 1/4 multi, đáp án rải vị trí, `explain` giải thích đúng + sai từng phương án, tiếng Việt có dấu, không backtick, không `${`.
- `node --check js/data/quiz-autotest.js`: OK.
- `node scripts/validate.js`: không báo lỗi nào liên quan `quiz-autotest.js` / `autotest`. Nhưng validate.js **KHÔNG in OK** do lỗi cú pháp trước đó ở `js/data/q-java.js` (dòng ~15286/15428, template literal chứa `<String, PricingResult>`/`LruCache` làm vỡ parse) — file `q-java.js` **không sở hữu task T2979**, luật 3 AGENTS.md cấm sửa; cần integrator sửa để `build-light-index.js` và `validate.js` chạy đầy đủ.
- Không commit (luật 4 AGENTS.md).
Reviewed-by: kilo (T2979R)
- CANCELLED (integrator 2026-12-21): Verify-failed từ tháng 11, nội dung đã mất khỏi worktree; huỷ để mở khoá chuỗi task phía sau (kilo làm tiếp).
