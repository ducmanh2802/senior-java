# T4873 — Màn chơi thật: steps đợt 3 cho track collections (6 bài)

Status: DONE
Agent: kilo
Owns: `js/data/steps-collections.js`

Thuộc dự án **"Học như chơi game"** (`#/play`): mỗi bài học được chơi thành chuỗi thẻ, step là câu tương tác gắn vào giữa các thẻ. Schema và luật chơi: **AGENTS.md mục 19**. Mẫu tốt: `js/data/steps-core.js` (xem vài step bằng `node scripts/qtool.js show js/data/steps-core.js step-core-001 step-core-002 step-core-003`).

## Việc cần làm
1. Bài cần làm (ĐÚNG các id sau, không chọn bài khác): `lesson-collections-017`, `lesson-collections-018`, `lesson-collections-019`, `lesson-collections-020`, `lesson-collections-021`, `lesson-collections-022` trong `js/data/lessons-collections.js`. Đọc từng bài: `node scripts/qtool.js show js/data/lessons-collections.js <id> --skip exercises` (không đọc cả file).
2. Mỗi bài **2–4 step** (cả task ≥ 14 step), gắn vào các mục `###` **chưa có câu `check` hỏi cùng ý**. `heading` chép **NGUYÊN VĂN** dòng `###` (bỏ `### `), hoặc `''` cho đoạn mở đầu. Sai một ký tự là step mồ côi (chơi sau thẻ cuối).
3. Cả task có đủ **4 type**: predict, order, tapline, blank. Đáp án predict rải đều 0–3 (không chỉ số nào chiếm > 40%).
4. id `step-collections-NNN` nối tiếp id lớn nhất đang có trong file, tăng dần.
5. Code đúng **Java 17** (SQL: PostgreSQL 15+; YAML: Spring Boot 3.x). Step predict có code Java phải **chạy thử** bằng `"/c/Program Files/Java/jdk-17/bin/java"` (file tạm trong `.tmp/`) và dùng output thật.
6. `explain` nói **vì sao đúng và vì sao phương án sai là sai** (predict), vì sao thứ tự đó (order), dòng sai sai ở đâu và sửa thế nào (tapline), đáp án chấp nhận và lý do (blank).
7. Ràng buộc mục 19: order 3–8 dòng không trùng; tapline `bad` 1–2 số dòng 1-based theo `code.split('\n')`, không trỏ dòng trống; blank số `___` = `blanks.length`, không có 4 dấu `_` liền nhau, mỗi ô là mảng đáp án chấp nhận; predict đúng 4 options không trùng, `answer` 0..3. Không thêm field của type khác.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ**, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-collections.js`; **chỉ THÊM** (chèn trước dòng `);` cuối file), không sửa step đã có, không sửa lessons-*.js hay file khác.
- Không backtick, không `${` trong chuỗi. Nội dung step bám đúng bài (không bịa kiến thức ngoài bài; không chắc thì bỏ).

## Nghiệm thu
`node --check js/data/steps-collections.js`; `node scripts/check-steps.js` → 0 lỗi, không cảnh báo mồ côi cho step của bạn; đếm step theo bài `node -e "global.window={};require('./js/data/steps-collections.js');const c={};for(const s of window.LESSON_STEPS)c[s.lesson]=(c[s.lesson]||0)+1;console.log(c)"` → mỗi bài trong danh sách ≥ 2; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4873-steps-collections-3.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`, Notes: bảng bài → số step theo type.

## Notes

Đã thêm 18 step (`step-collections-048` → `065`) cho 6 bài 017-022, giữ nguyên 47 step cũ (001-016). Mỗi bài 3 step:

| Bài | Step | predict | order | tapline | blank |
|---|---|---|---|---|---|
| lesson-collections-017 | 048-050 | 048 | 049 | - | 050 |
| lesson-collections-018 | 051-053 | 052 | 053 | 051 | - |
| lesson-collections-019 | 054-056 | 055 | - | 056 | 054 |
| lesson-collections-020 | 057-059 | - | - | 057 | 058, 059 |
| lesson-collections-021 | 060-062 | - | 060 | 061 | 062 |
| lesson-collections-022 | 063-065 | 064 | - | 063 | 065 |

Cả task mới: predict 4, order 3, tapline 5, blank 6 (18 step). Phân bố đáp án predict toàn file: 5/7/5/3 trên 20 predict (chỉ số cao nhất 35% ≤ 40%).

Kiểm tra đã chạy:
- `node --check js/data/steps-collections.js` → OK
- `node scripts/check-steps.js` → 0 lỗi, không cảnh báo mồ côi/collections (17 cảnh báo còn lại là file khác, có sẵn trước task)
- `node scripts/validate.js` → `OK — không có lỗi.`
- `node scripts/check-owned.js tasks/T4873-steps-collections-3.md` → `check-owned: OK`
- 4 step predict + 5 step tapline: code Java 17 compile/run thật với JDK 17 (048, 051, 052, 055, 056, 057, 061, 063, 064).
- 6 step blank: thay đáp án đúng rồi compile/run (050 → `2`, 054 → `2`, 058 → `1`, 059 → `1`, 062 → `c`, 065 → `a b c`).
- Không commit; chỉ thêm vào `js/data/steps-collections.js` và cập nhật file task này.
Reviewed-by: verify-only (code/UI task)
