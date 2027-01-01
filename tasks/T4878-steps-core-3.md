# T4878 — Màn chơi thật: steps đợt 3 cho track core (3 bài)

Status: DONE
Agent: kilo
Owns: `js/data/steps-core.js`

Thuộc dự án **"Học như chơi game"** (`#/play`): mỗi bài học được chơi thành chuỗi thẻ, step là câu tương tác gắn vào giữa các thẻ. Schema và luật chơi: **AGENTS.md mục 19**. Mẫu tốt: `js/data/steps-core.js` (xem vài step bằng `node scripts/qtool.js show js/data/steps-core.js step-core-001 step-core-002 step-core-003`).

## Việc cần làm
1. Bài cần làm (ĐÚNG các id sau, không chọn bài khác): `lesson-core-018`, `lesson-core-019`, `lesson-core-020` trong `js/data/lessons-core.js`. Đọc từng bài: `node scripts/qtool.js show js/data/lessons-core.js <id> --skip exercises` (không đọc cả file).
2. Mỗi bài **2–4 step** (cả task ≥ 8 step), gắn vào các mục `###` **chưa có câu `check` hỏi cùng ý**. `heading` chép **NGUYÊN VĂN** dòng `###` (bỏ `### `), hoặc `''` cho đoạn mở đầu. Sai một ký tự là step mồ côi (chơi sau thẻ cuối).
3. Cả task có đủ **4 type**: predict, order, tapline, blank. Đáp án predict rải đều 0–3 (không chỉ số nào chiếm > 40%).
4. id `step-core-NNN` nối tiếp id lớn nhất đang có trong file, tăng dần.
5. Code đúng **Java 17** (SQL: PostgreSQL 15+; YAML: Spring Boot 3.x). Step predict có code Java phải **chạy thử** bằng `"/c/Program Files/Java/jdk-17/bin/java"` (file tạm trong `.tmp/`) và dùng output thật.
6. `explain` nói **vì sao đúng và vì sao phương án sai là sai** (predict), vì sao thứ tự đó (order), dòng sai sai ở đâu và sửa thế nào (tapline), đáp án chấp nhận và lý do (blank).
7. Ràng buộc mục 19: order 3–8 dòng không trùng; tapline `bad` 1–2 số dòng 1-based theo `code.split('\n')`, không trỏ dòng trống; blank số `___` = `blanks.length`, không có 4 dấu `_` liền nhau, mỗi ô là mảng đáp án chấp nhận; predict đúng 4 options không trùng, `answer` 0..3. Không thêm field của type khác.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ**, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-core.js`; **chỉ THÊM** (chèn trước dòng `);` cuối file), không sửa step đã có, không sửa lessons-*.js hay file khác.
- Không backtick, không `${` trong chuỗi. Nội dung step bám đúng bài (không bịa kiến thức ngoài bài; không chắc thì bỏ).

## Nghiệm thu
`node --check js/data/steps-core.js`; `node scripts/check-steps.js` → 0 lỗi, không cảnh báo mồ côi cho step của bạn; đếm step theo bài `node -e "global.window={};require('./js/data/steps-core.js');const c={};for(const s of window.LESSON_STEPS)c[s.lesson]=(c[s.lesson]||0)+1;console.log(c)"` → mỗi bài trong danh sách ≥ 2; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4878-steps-core-3.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`, Notes: bảng bài → số step theo type.

## Notes

DONE 2027-01-02. Chỉ thêm 9 step `step-core-074`..`step-core-082` vào `js/data/steps-core.js` (chèn trước `);` cuối), không sửa step/lesson/file khác.

| Bài | Step | Theo type |
|---|---|---|
| lesson-core-018 — Generics PECS | 074 predict, 075 tapline, 076 blank | 3 |
| lesson-core-019 — Charset/UTF-8/code point | 077 order, 078 tapline, 079 predict | 3 |
| lesson-core-020 — java.time/DST/Clock | 080 predict, 081 tapline, 082 blank | 3 |

- 9 step, đủ 4 type; predict đáp án 0/1/2 (rải 3 chỉ số, mỗi chỉ số 1/3).
- Heading bám nguyên văn `###`; không step mồ côi; không thêm field của type khác; `bad` 1-2 dòng thật, không trỏ dòng trống.
- Code predict chạy JDK 17 và khớp answer: 074 → `Integer 1.0`, 079 → `2 1 false`, 080 → `2024-04-08T13:00:00Z 2024-04-08T14:00:00Z`.
- `node --check js/data/steps-core.js` OK; `node scripts/check-steps.js` 0 lỗi (cảnh báo còn lại là dữ liệu cũ ở steps-db/microservices/spring/sysadmin, không phải step này); `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4878-steps-core-3.md` → `check-owned: OK`.
- Không commit/push, không tạo branch, không sửa file ngoài quyền sở hữu.
Reviewed-by: verify-only (code/UI task)
