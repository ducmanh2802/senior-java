# T4881 — Màn chơi thật: steps đợt 4 cho track jvm (6 bài)

Status: DONE
Agent: kilo
Owns: `js/data/steps-jvm.js`
After: T4857

Thuộc dự án **"Học như chơi game"** (`#/play`): mỗi bài học được chơi thành chuỗi thẻ, step là câu tương tác gắn vào giữa các thẻ. Schema và luật chơi: **AGENTS.md mục 19**. Mẫu tốt: `js/data/steps-core.js` (xem vài step bằng `node scripts/qtool.js show js/data/steps-core.js step-core-001 step-core-002 step-core-003`).

## Việc cần làm
1. Bài cần làm (ĐÚNG các id sau, không chọn bài khác): `lesson-jvm-023`, `lesson-jvm-024`, `lesson-jvm-025`, `lesson-jvm-026`, `lesson-jvm-027`, `lesson-jvm-028` trong `js/data/lessons-jvm.js`. Đọc từng bài: `node scripts/qtool.js show js/data/lessons-jvm.js <id> --skip exercises` (không đọc cả file).
2. Mỗi bài **2–4 step** (cả task ≥ 14 step), gắn vào các mục `###` **chưa có câu `check` hỏi cùng ý**. `heading` chép **NGUYÊN VĂN** dòng `###` (bỏ `### `), hoặc `''` cho đoạn mở đầu. Sai một ký tự là step mồ côi (chơi sau thẻ cuối).
3. Cả task có đủ **4 type**: predict, order, tapline, blank. Đáp án predict rải đều 0–3 (không chỉ số nào chiếm > 40%).
4. id `step-jvm-NNN` nối tiếp id lớn nhất đang có trong file, tăng dần.
5. Code đúng **Java 17** (SQL: PostgreSQL 15+; YAML: Spring Boot 3.x). Step predict có code Java phải **chạy thử** bằng `"/c/Program Files/Java/jdk-17/bin/java"` (file tạm trong `.tmp/`) và dùng output thật.
6. `explain` nói **vì sao đúng và vì sao phương án sai là sai** (predict), vì sao thứ tự đó (order), dòng sai sai ở đâu và sửa thế nào (tapline), đáp án chấp nhận và lý do (blank).
7. Ràng buộc mục 19: order 3–8 dòng không trùng; tapline `bad` 1–2 số dòng 1-based theo `code.split('\n')`, không trỏ dòng trống; blank số `___` = `blanks.length`, không có 4 dấu `_` liền nhau, mỗi ô là mảng đáp án chấp nhận; predict đúng 4 options không trùng, `answer` 0..3. Không thêm field của type khác.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ**, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-jvm.js`; **chỉ THÊM** (chèn trước dòng `);` cuối file), không sửa step đã có, không sửa lessons-*.js hay file khác.
- Không backtick, không `${` trong chuỗi. Nội dung step bám đúng bài (không bịa kiến thức ngoài bài; không chắc thì bỏ).

## Nghiệm thu
`node --check js/data/steps-jvm.js`; `node scripts/check-steps.js` → 0 lỗi, không cảnh báo mồ côi cho step của bạn; đếm step theo bài `node -e "global.window={};require('./js/data/steps-jvm.js');const c={};for(const s of window.LESSON_STEPS)c[s.lesson]=(c[s.lesson]||0)+1;console.log(c)"` → mỗi bài trong danh sách ≥ 2; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4881-steps-jvm-4.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`, Notes: bảng bài → số step theo type.

## Notes

| Bài | Step | predict | order | tapline | blank |
|---|---|---|---|---|---|
| lesson-jvm-023 | 3 | 2 | 0 | 0 | 1 |
| lesson-jvm-024 | 3 | 1 | 1 | 1 | 0 |
| lesson-jvm-025 | 2 | 2 | 0 | 0 | 0 |
| lesson-jvm-026 | 3 | 2 | 0 | 0 | 1 |
| lesson-jvm-027 | 3 | 2 | 1 | 0 | 0 |
| lesson-jvm-028 | 3 | 2 | 0 | 0 | 1 |
| Tổng | 17 | 11 | 2 | 1 | 3 |

- Thêm `step-jvm-065` → `step-jvm-081` vào `js/data/steps-jvm.js` (chỉ chèn trước `);`, không sửa step/lesson nào); không sửa file khác, không commit.
- Gắn vào heading có sẵn, không trùng ý check: 023 → 3/5/6; 024 → 4/6/7; 025 → 1/4; 026 → 5/7/2; 027 → 3/4/7; 028 → 4/6/2.
- Kiểm tra: `node --check` OK; `check-steps` 0 lỗi, không warning mồ côi/spread cho step này; `node scripts/test-steps.js` 100 passed; `validate.js` → OK — không có lỗi.; `check-owned` → OK.
Reviewed-by: verify-only (code/UI task)
