# T4861 — Màn chơi thật: steps đợt 3 cho track jpa (6 bài)

Status: DONE
Notes: Đã thêm step-jpa-035..049 (15 step) vào js/data/steps-jpa.js, gắn vào lesson-jpa-017..022.

Bài → số step / type:
- lesson-jpa-017: 3 (predict 035, order 036, tapline 037)
- lesson-jpa-018: 2 (blank 038, predict 039)
- lesson-jpa-019: 2 (order 040, tapline 041)
- lesson-jpa-020: 2 (predict 042, blank 043)
- lesson-jpa-021: 3 (predict 044, order 045, tapline 046)
- lesson-jpa-022: 3 (predict 047, blank 048, order 049)

Tổng task: 15 step, đủ 4 type. check-steps OK (0 lỗi, không cảnh báo mồ côi), validate OK, check-owned OK. step-035 code Java biên dịch+chạy thử output: after flush: db=3 pending=0 / after clear: db=3.
Agent: kilo
Owns: `js/data/steps-jpa.js`

Thuộc dự án **"Học như chơi game"** (`#/play`): mỗi bài học được chơi thành chuỗi thẻ, step là câu tương tác gắn vào giữa các thẻ. Schema và luật chơi: **AGENTS.md mục 19**. Mẫu tốt: `js/data/steps-core.js` (xem vài step bằng `node scripts/qtool.js show js/data/steps-core.js step-core-001 step-core-002 step-core-003`).

## Việc cần làm
1. Bài cần làm (ĐÚNG các id sau, không chọn bài khác): `lesson-jpa-017`, `lesson-jpa-018`, `lesson-jpa-019`, `lesson-jpa-020`, `lesson-jpa-021`, `lesson-jpa-022` trong `js/data/lessons-jpa.js`. Đọc từng bài: `node scripts/qtool.js show js/data/lessons-jpa.js <id> --skip exercises` (không đọc cả file).
2. Mỗi bài **2–4 step** (cả task ≥ 14 step), gắn vào các mục `###` **chưa có câu `check` hỏi cùng ý**. `heading` chép **NGUYÊN VĂN** dòng `###` (bỏ `### `), hoặc `''` cho đoạn mở đầu. Sai một ký tự là step mồ côi (chơi sau thẻ cuối).
3. Cả task có đủ **4 type**: predict, order, tapline, blank. Đáp án predict rải đều 0–3 (không chỉ số nào chiếm > 40%).
4. id `step-jpa-NNN` nối tiếp id lớn nhất đang có trong file, tăng dần.
5. Code đúng **Java 17** (SQL: PostgreSQL 15+; YAML: Spring Boot 3.x). Step predict có code Java phải **chạy thử** bằng `"/c/Program Files/Java/jdk-17/bin/java"` (file tạm trong `.tmp/`) và dùng output thật.
6. `explain` nói **vì sao đúng và vì sao phương án sai là sai** (predict), vì sao thứ tự đó (order), dòng sai sai ở đâu và sửa thế nào (tapline), đáp án chấp nhận và lý do (blank).
7. Ràng buộc mục 19: order 3–8 dòng không trùng; tapline `bad` 1–2 số dòng 1-based theo `code.split('\n')`, không trỏ dòng trống; blank số `___` = `blanks.length`, không có 4 dấu `_` liền nhau, mỗi ô là mảng đáp án chấp nhận; predict đúng 4 options không trùng, `answer` 0..3. Không thêm field của type khác.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ**, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-jpa.js`; **chỉ THÊM** (chèn trước dòng `);` cuối file), không sửa step đã có, không sửa lessons-*.js hay file khác.
- Không backtick, không `${` trong chuỗi. Nội dung step bám đúng bài (không bịa kiến thức ngoài bài; không chắc thì bỏ).

## Nghiệm thu
`node --check js/data/steps-jpa.js`; `node scripts/check-steps.js` → 0 lỗi, không cảnh báo mồ côi cho step của bạn; đếm step theo bài `node -e "global.window={};require('./js/data/steps-jpa.js');const c={};for(const s of window.LESSON_STEPS)c[s.lesson]=(c[s.lesson]||0)+1;console.log(c)"` → mỗi bài trong danh sách ≥ 2; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4861-steps-jpa-3.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`, Notes: bảng bài → số step theo type.

## Notes
Reviewed-by: verify-only (code/UI task)
