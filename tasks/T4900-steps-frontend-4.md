# T4900 — Màn chơi thật: steps đợt 4 cho track frontend (4 bài)

Status: DONE
Agent: kilo
Owns: `js/data/steps-frontend.js`
After: T4876

Thuộc dự án **"Học như chơi game"** (`#/play`): mỗi bài học được chơi thành chuỗi thẻ, step là câu tương tác gắn vào giữa các thẻ. Schema và luật chơi: **AGENTS.md mục 19**. Mẫu tốt: `js/data/steps-core.js` (xem vài step bằng `node scripts/qtool.js show js/data/steps-core.js step-core-001 step-core-002 step-core-003`). File `js/data/steps-frontend.js` đã được tạo rỗng và khai báo trong manifest; step đầu tiên là `step-frontend-001`.

## Việc cần làm
1. Bài cần làm (ĐÚNG các id sau, không chọn bài khác): `lesson-frontend-007`, `lesson-frontend-008`, `lesson-frontend-009`, `lesson-frontend-010` trong `js/data/lessons-frontend.js`. Đọc từng bài: `node scripts/qtool.js show js/data/lessons-frontend.js <id> --skip exercises` (không đọc cả file).
2. Mỗi bài **2–4 step** (cả task ≥ 10 step), gắn vào các mục `###` **chưa có câu `check` hỏi cùng ý**. `heading` chép **NGUYÊN VĂN** dòng `###` (bỏ `### `), hoặc `''` cho đoạn mở đầu. Sai một ký tự là step mồ côi (chơi sau thẻ cuối).
3. Cả task có đủ **4 type**: predict, order, tapline, blank. Đáp án predict rải đều 0–3 (không chỉ số nào chiếm > 40%).
4. id `step-frontend-NNN` nối tiếp id lớn nhất đang có trong file, tăng dần.
5. Code đúng **Java 17** (SQL: PostgreSQL 15+; YAML: Spring Boot 3.x). Step predict có code Java phải **chạy thử** bằng `"/c/Program Files/Java/jdk-17/bin/java"` (file tạm trong `.tmp/`) và dùng output thật.
6. `explain` nói **vì sao đúng và vì sao phương án sai là sai** (predict), vì sao thứ tự đó (order), dòng sai sai ở đâu và sửa thế nào (tapline), đáp án chấp nhận và lý do (blank).
7. Ràng buộc mục 19: order 3–8 dòng không trùng; tapline `bad` 1–2 số dòng 1-based theo `code.split('\n')`, không trỏ dòng trống; blank số `___` = `blanks.length`, không có 4 dấu `_` liền nhau, mỗi ô là mảng đáp án chấp nhận; predict đúng 4 options không trùng, `answer` 0..3. Không thêm field của type khác.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ**, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-frontend.js`; **chỉ THÊM** (chèn trước dòng `);` cuối file), không sửa step đã có, không sửa lessons-*.js hay file khác.
- Không backtick, không `${` trong chuỗi. Nội dung step bám đúng bài (không bịa kiến thức ngoài bài; không chắc thì bỏ).

## Nghiệm thu
`node --check js/data/steps-frontend.js`; `node scripts/check-steps.js` → 0 lỗi, không cảnh báo mồ côi cho step của bạn; đếm step theo bài `node -e "global.window={};require('./js/data/steps-frontend.js');const c={};for(const s of window.LESSON_STEPS)c[s.lesson]=(c[s.lesson]||0)+1;console.log(c)"` → mỗi bài trong danh sách ≥ 2; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4900-steps-frontend-4.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`, Notes: bảng bài → số step theo type.

## Notes
- Giữ 18 step cũ (001-018) và 13 step 019-031 đã có cho 4 bài; đã kiểm tra schema/nội dung, không sửa step cũ hay lessons-*.js.
- Bảng bài → step theo type:
  | Bài | Step | Số step | Theo type |
  |---|---|---|---|
  | lesson-frontend-007 | 019-022 | 4 | order 1, predict 1, blank 1, tapline 1 |
  | lesson-frontend-008 | 023-026 | 4 | predict 1, order 2, blank 1 |
  | lesson-frontend-009 | 027-029 | 3 | predict 1, order 1, tapline 1 |
  | lesson-frontend-010 | 030-031 | 2 | predict 1, blank 1 |
- Tổng 13 step (>= 10), đủ 4 type; predict đáp án 0/1/2/3 đều 1 bước.
- Kiểm tra: node --check OK; check-steps 0 lỗi, không step frontend mồ côi (13 cảnh báo đều ở file khác: microservices 8 field, predict-spread 5 ở db/security/modern/sysadmin/devops); validate OK — không có lỗi.; test-steps 100 passed, 0 failed; check-owned OK. Không commit.
Reviewed-by: verify-only (code/UI task)
