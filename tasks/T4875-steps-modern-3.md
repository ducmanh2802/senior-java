# T4875 — Màn chơi thật: steps đợt 3 cho track modern (6 bài)

Status: DONE
Agent: kilo
Owns: `js/data/steps-modern.js`

Thuộc dự án **"Học như chơi game"** (`#/play`): mỗi bài học được chơi thành chuỗi thẻ, step là câu tương tác gắn vào giữa các thẻ. Schema và luật chơi: **AGENTS.md mục 19**. Mẫu tốt: `js/data/steps-core.js` (xem vài step bằng `node scripts/qtool.js show js/data/steps-core.js step-core-001 step-core-002 step-core-003`).

## Việc cần làm
1. Bài cần làm (ĐÚNG các id sau, không chọn bài khác): `lesson-modern-017`, `lesson-modern-018`, `lesson-modern-019`, `lesson-modern-020`, `lesson-modern-021`, `lesson-modern-022` trong `js/data/lessons-modern.js`. Đọc từng bài: `node scripts/qtool.js show js/data/lessons-modern.js <id> --skip exercises` (không đọc cả file).
2. Mỗi bài **2–4 step** (cả task ≥ 14 step), gắn vào các mục `###` **chưa có câu `check` hỏi cùng ý**. `heading` chép **NGUYÊN VĂN** dòng `###` (bỏ `### `), hoặc `''` cho đoạn mở đầu. Sai một ký tự là step mồ côi (chơi sau thẻ cuối).
3. Cả task có đủ **4 type**: predict, order, tapline, blank. Đáp án predict rải đều 0–3 (không chỉ số nào chiếm > 40%).
4. id `step-modern-NNN` nối tiếp id lớn nhất đang có trong file, tăng dần.
5. Code đúng **Java 17** (SQL: PostgreSQL 15+; YAML: Spring Boot 3.x). Step predict có code Java phải **chạy thử** bằng `"/c/Program Files/Java/jdk-17/bin/java"` (file tạm trong `.tmp/`) và dùng output thật.
6. `explain` nói **vì sao đúng và vì sao phương án sai là sai** (predict), vì sao thứ tự đó (order), dòng sai sai ở đâu và sửa thế nào (tapline), đáp án chấp nhận và lý do (blank).
7. Ràng buộc mục 19: order 3–8 dòng không trùng; tapline `bad` 1–2 số dòng 1-based theo `code.split('\n')`, không trỏ dòng trống; blank số `___` = `blanks.length`, không có 4 dấu `_` liền nhau, mỗi ô là mảng đáp án chấp nhận; predict đúng 4 options không trùng, `answer` 0..3. Không thêm field của type khác.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ**, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-modern.js`; **chỉ THÊM** (chèn trước dòng `);` cuối file), không sửa step đã có, không sửa lessons-*.js hay file khác.
- Không backtick, không `${` trong chuỗi. Nội dung step bám đúng bài (không bịa kiến thức ngoài bài; không chắc thì bỏ).

## Nghiệm thu
`node --check js/data/steps-modern.js`; `node scripts/check-steps.js` → 0 lỗi, không cảnh báo mồ côi cho step của bạn; đếm step theo bài `node -e "global.window={};require('./js/data/steps-modern.js');const c={};for(const s of window.LESSON_STEPS)c[s.lesson]=(c[s.lesson]||0)+1;console.log(c)"` → mỗi bài trong danh sách ≥ 2; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4875-steps-modern-3.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`, Notes: bảng bài → số step theo type.

## Notes

Đã thêm 16 step (966–981) vào `js/data/steps-modern.js`, trước dòng `);` cuối, không sửa step nào có sẵn.

| Bài | Step | Số step | Theo type |
|---|---|---|---|
| lesson-modern-017 | 966–968 | 3 | tapline 1, predict 1, order 1 |
| lesson-modern-018 | 969–971 | 3 | blank 1, order 1, predict 1 |
| lesson-modern-019 | 972–974 | 3 | blank 1, predict 1, order 1 |
| lesson-modern-020 | 975–976 | 2 | blank 1, predict 1 |
| lesson-modern-021 | 977–979 | 3 | blank 1, predict 1, order 1 |
| lesson-modern-022 | 980–981 | 2 | order 1, predict 1 |

Tổng: 16 step (tapline 1, predict 6, order 5, blank 4). Đáp án predict rải 0:1, 1:2, 2:2, 3:1. Mỗi step gắn heading `###` nguyên văn của bài, không trùng ý với câu `check` (đã kiểm bằng `check-steps.js` riêng cho 16 step này: 0 lỗi, 0 cảnh báo).

Kiểm tra: `node --check js/data/steps-modern.js` OK; `node scripts/check-steps.js` → lỗi 0, check-steps OK (16 cảnh báo còn lại nằm ở file của task khác: db/microservices/spring/sysadmin); `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4875-steps-modern-3.md` → `check-owned: OK`. Code predict/tapline biên dịch và chạy bằng JDK 17: output `[2, 4, 6]`, `Shipped`, `8,12`; dòng 4 của step 966 ném `NoSuchElementException` (đúng dòng bad). Không commit.
Reviewed-by: verify-only (code/UI task)
