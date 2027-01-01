# T4871 — Màn chơi thật: steps đợt 3 cho track autotest (6 bài)

Status: DONE
Agent: kilo
Owns: `js/data/steps-autotest.js`

Thuộc dự án **"Học như chơi game"** (`#/play`): mỗi bài học được chơi thành chuỗi thẻ, step là câu tương tác gắn vào giữa các thẻ. Schema và luật chơi: **AGENTS.md mục 19**. Mẫu tốt: `js/data/steps-core.js` (xem vài step bằng `node scripts/qtool.js show js/data/steps-core.js step-core-001 step-core-002 step-core-003`). File `js/data/steps-autotest.js` đã được tạo rỗng và khai báo trong manifest; step đầu tiên là `step-autotest-001`.

## Việc cần làm
1. Bài cần làm (ĐÚNG các id sau, không chọn bài khác): `lesson-autotest-001`, `lesson-autotest-002`, `lesson-autotest-003`, `lesson-autotest-004`, `lesson-autotest-005`, `lesson-autotest-006` trong `js/data/lessons-autotest.js`. Đọc từng bài: `node scripts/qtool.js show js/data/lessons-autotest.js <id> --skip exercises` (không đọc cả file).
2. Mỗi bài **2–4 step** (cả task ≥ 14 step), gắn vào các mục `###` **chưa có câu `check` hỏi cùng ý**. `heading` chép **NGUYÊN VĂN** dòng `###` (bỏ `### `), hoặc `''` cho đoạn mở đầu. Sai một ký tự là step mồ côi (chơi sau thẻ cuối).
3. Cả task có đủ **4 type**: predict, order, tapline, blank. Đáp án predict rải đều 0–3 (không chỉ số nào chiếm > 40%).
4. id `step-autotest-NNN` nối tiếp id lớn nhất đang có trong file, tăng dần.
5. Code đúng **Java 17** (SQL: PostgreSQL 15+; YAML: Spring Boot 3.x). Step predict có code Java phải **chạy thử** bằng `"/c/Program Files/Java/jdk-17/bin/java"` (file tạm trong `.tmp/`) và dùng output thật.
6. `explain` nói **vì sao đúng và vì sao phương án sai là sai** (predict), vì sao thứ tự đó (order), dòng sai sai ở đâu và sửa thế nào (tapline), đáp án chấp nhận và lý do (blank).
7. Ràng buộc mục 19: order 3–8 dòng không trùng; tapline `bad` 1–2 số dòng 1-based theo `code.split('\n')`, không trỏ dòng trống; blank số `___` = `blanks.length`, không có 4 dấu `_` liền nhau, mỗi ô là mảng đáp án chấp nhận; predict đúng 4 options không trùng, `answer` 0..3. Không thêm field của type khác.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ**, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-autotest.js`; **chỉ THÊM** (chèn trước dòng `);` cuối file), không sửa step đã có, không sửa lessons-*.js hay file khác.
- Không backtick, không `${` trong chuỗi. Nội dung step bám đúng bài (không bịa kiến thức ngoài bài; không chắc thì bỏ).

## Nghiệm thu
`node --check js/data/steps-autotest.js`; `node scripts/check-steps.js` → 0 lỗi, không cảnh báo mồ côi cho step của bạn; đếm step theo bài `node -e "global.window={};require('./js/data/steps-autotest.js');const c={};for(const s of window.LESSON_STEPS)c[s.lesson]=(c[s.lesson]||0)+1;console.log(c)"` → mỗi bài trong danh sách ≥ 2; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4871-steps-autotest-3.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`, Notes: bảng bài → số step theo type.

## Notes

Đã thêm 20 step vào `js/data/steps-autotest.js` (chỉ THÊM, id `step-autotest-001..020` nối tiếp từ rỗng), 3–4 step/bài cho `lesson-autotest-001..006`:

| Bài | Tổng | predict | order | tapline | blank |
|---|---|---|---|---|---|
| lesson-autotest-001 | 3 | 1 | 1 | 0 | 1 |
| lesson-autotest-002 | 3 | 1 | 1 | 1 | 0 |
| lesson-autotest-003 | 3 | 2 | 0 | 0 | 1 |
| lesson-autotest-004 | 3 | 1 | 1 | 1 | 0 |
| lesson-autotest-005 | 4 | 1 | 1 | 1 | 1 |
| lesson-autotest-006 | 4 | 1 | 1 | 1 | 1 |
| **Cả task** | **20** | **7** | **5** | **4** | **4** |

Ghi chú kỹ thuật:
- Step predict có code Java: `step-autotest-010` (POM fluent trả `DashboardPage`), đã biên dịch/chạy bằng JDK 17 (`.tmp/Main.java`) và in đúng `DashboardPage`.
- Heading chép nguyên văn các thẻ `###` (kể cả heading `Implicit wait: "..."` có ngoặc kép); không step mồ côi.
- Predict rải đáp án 0:2 / 1:2 / 2:2 / 3:1 (không chỉ số > 40%).
- Chỉ sửa `js/data/steps-autotest.js`; không commit, không branch, không kill tiến trình, không mở trình duyệt.

Kết quả kiểm tra: `node --check js/data/steps-autotest.js` OK; `node scripts/check-steps.js` → 0 lỗi, không cảnh báo nào cho file autotest; đếm step theo bài ≥ 2 mỗi bài; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4871-steps-autotest-3.md` → `check-owned: OK`.
Reviewed-by: verify-only (code/UI task)
