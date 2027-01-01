# T4884 — Màn chơi thật: steps đợt 4 cho track spring (6 bài)

Status: DONE
Agent: kilo
Owns: `js/data/steps-spring.js`
After: T4860

Thuộc dự án **"Học như chơi game"** (`#/play`): mỗi bài học được chơi thành chuỗi thẻ, step là câu tương tác gắn vào giữa các thẻ. Schema và luật chơi: **AGENTS.md mục 19**. Mẫu tốt: `js/data/steps-core.js` (xem vài step bằng `node scripts/qtool.js show js/data/steps-core.js step-core-001 step-core-002 step-core-003`).

## Việc cần làm
1. Bài cần làm (ĐÚNG các id sau, không chọn bài khác): `lesson-spring-023`, `lesson-spring-024`, `lesson-spring-025`, `lesson-spring-026`, `lesson-spring-027`, `lesson-spring-028` trong `js/data/lessons-spring.js`. Đọc từng bài: `node scripts/qtool.js show js/data/lessons-spring.js <id> --skip exercises` (không đọc cả file).
2. Mỗi bài **2–4 step** (cả task ≥ 14 step), gắn vào các mục `###` **chưa có câu `check` hỏi cùng ý**. `heading` chép **NGUYÊN VĂN** dòng `###` (bỏ `### `), hoặc `''` cho đoạn mở đầu. Sai một ký tự là step mồ côi (chơi sau thẻ cuối).
3. Cả task có đủ **4 type**: predict, order, tapline, blank. Đáp án predict rải đều 0–3 (không chỉ số nào chiếm > 40%).
4. id `step-spring-NNN` nối tiếp id lớn nhất đang có trong file, tăng dần.
5. Code đúng **Java 17** (SQL: PostgreSQL 15+; YAML: Spring Boot 3.x). Step predict có code Java phải **chạy thử** bằng `"/c/Program Files/Java/jdk-17/bin/java"` (file tạm trong `.tmp/`) và dùng output thật.
6. `explain` nói **vì sao đúng và vì sao phương án sai là sai** (predict), vì sao thứ tự đó (order), dòng sai sai ở đâu và sửa thế nào (tapline), đáp án chấp nhận và lý do (blank).
7. Ràng buộc mục 19: order 3–8 dòng không trùng; tapline `bad` 1–2 số dòng 1-based theo `code.split('\n')`, không trỏ dòng trống; blank số `___` = `blanks.length`, không có 4 dấu `_` liền nhau, mỗi ô là mảng đáp án chấp nhận; predict đúng 4 options không trùng, `answer` 0..3. Không thêm field của type khác.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ**, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-spring.js`; **chỉ THÊM** (chèn trước dòng `);` cuối file), không sửa step đã có, không sửa lessons-*.js hay file khác.
- Không backtick, không `${` trong chuỗi. Nội dung step bám đúng bài (không bịa kiến thức ngoài bài; không chắc thì bỏ).

## Nghiệm thu
`node --check js/data/steps-spring.js`; `node scripts/check-steps.js` → 0 lỗi, không cảnh báo mồ côi cho step của bạn; đếm step theo bài `node -e "global.window={};require('./js/data/steps-spring.js');const c={};for(const s of window.LESSON_STEPS)c[s.lesson]=(c[s.lesson]||0)+1;console.log(c)"` → mỗi bài trong danh sách ≥ 2; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4884-steps-spring-4.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`, Notes: bảng bài → số step theo type.

## Notes

Đã THÊM 17 step (048–064) vào `js/data/steps-spring.js`; không sửa step cũ, không sửa file khác.

| Bài | Tổng step | predict | order | tapline | blank | id |
|---|---|---|---|---|---|---|
| lesson-spring-023 | 2 | 0 | 0 | 1 | 1 | 048 blank, 049 tapline |
| lesson-spring-024 | 2 | 1 | 1 | 0 | 0 | 050 order, 051 predict |
| lesson-spring-025 | 3 | 0 | 1 | 1 | 1 | 052 order, 053 blank, 054 tapline |
| lesson-spring-026 | 4 | 1 | 1 | 1 | 1 | 055 order, 056 blank, 057 tapline, 058 predict |
| lesson-spring-027 | 2 | 0 | 0 | 1 | 1 | 059 blank, 060 tapline |
| lesson-spring-028 | 4 | 2 | 1 | 1 | 0 | 061 order, 062 tapline, 063 predict, 064 predict |

Tổng: 17 step = predict 4 + order 4 + tapline 5 + blank 4. Mỗi bài 2–4 step, đủ 4 type; predict rải 0:4, 1:8, 2:4, 3:4 (20 predict/file, 1 chiếm 40% = ngưỡng).

Verify:
- `node --check js/data/steps-spring.js` OK.
- `node scripts/check-steps.js` → 0 lỗi, không warning heading-orphan cho step mới (4 predict Java được biên dịch + chạy JDK 17, output đúng: `pool=4 queue=2`, `abc`, `pool=10 queue=40`, `ran [0, 2]`).
- `node scripts/validate.js` → `OK — không có lỗi.`
- `node scripts/check-owned.js tasks/T4884-steps-spring-4.md` → `check-owned: OK`.
- Không commit, không sửa file ngoài quyền sở hữu.
Reviewed-by: verify-only (code/UI task)
