# T4869 — Màn chơi thật: steps đợt 3 cho track api (6 bài)

Status: DONE
Agent: kilo
Owns: `js/data/steps-api.js`

Thuộc dự án **"Học như chơi game"** (`#/play`): mỗi bài học được chơi thành chuỗi thẻ, step là câu tương tác gắn vào giữa các thẻ. Schema và luật chơi: **AGENTS.md mục 19**. Mẫu tốt: `js/data/steps-core.js` (xem vài step bằng `node scripts/qtool.js show js/data/steps-core.js step-core-001 step-core-002 step-core-003`).

## Việc cần làm
1. Bài cần làm (ĐÚNG các id sau, không chọn bài khác): `lesson-api-009`, `lesson-api-010`, `lesson-api-011`, `lesson-api-012`, `lesson-api-013`, `lesson-api-014` trong `js/data/lessons-api.js`. Đọc từng bài: `node scripts/qtool.js show js/data/lessons-api.js <id> --skip exercises` (không đọc cả file).
2. Mỗi bài **2–4 step** (cả task ≥ 14 step), gắn vào các mục `###` **chưa có câu `check` hỏi cùng ý**. `heading` chép **NGUYÊN VĂN** dòng `###` (bỏ `### `), hoặc `''` cho đoạn mở đầu. Sai một ký tự là step mồ côi (chơi sau thẻ cuối).
3. Cả task có đủ **4 type**: predict, order, tapline, blank. Đáp án predict rải đều 0–3 (không chỉ số nào chiếm > 40%).
4. id `step-api-NNN` nối tiếp id lớn nhất đang có trong file, tăng dần.
5. Code đúng **Java 17** (SQL: PostgreSQL 15+; YAML: Spring Boot 3.x). Step predict có code Java phải **chạy thử** bằng `"/c/Program Files/Java/jdk-17/bin/java"` (file tạm trong `.tmp/`) và dùng output thật.
6. `explain` nói **vì sao đúng và vì sao phương án sai là sai** (predict), vì sao thứ tự đó (order), dòng sai sai ở đâu và sửa thế nào (tapline), đáp án chấp nhận và lý do (blank).
7. Ràng buộc mục 19: order 3–8 dòng không trùng; tapline `bad` 1–2 số dòng 1-based theo `code.split('\n')`, không trỏ dòng trống; blank số `___` = `blanks.length`, không có 4 dấu `_` liền nhau, mỗi ô là mảng đáp án chấp nhận; predict đúng 4 options không trùng, `answer` 0..3. Không thêm field của type khác.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ**, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-api.js`; **chỉ THÊM** (chèn trước dòng `);` cuối file), không sửa step đã có, không sửa lessons-*.js hay file khác.
- Không backtick, không `${` trong chuỗi. Nội dung step bám đúng bài (không bịa kiến thức ngoài bài; không chắc thì bỏ).

## Nghiệm thu
`node --check js/data/steps-api.js`; `node scripts/check-steps.js` → 0 lỗi, không cảnh báo mồ côi cho step của bạn; đếm step theo bài `node -e "global.window={};require('./js/data/steps-api.js');const c={};for(const s of window.LESSON_STEPS)c[s.lesson]=(c[s.lesson]||0)+1;console.log(c)"` → mỗi bài trong danh sách ≥ 2; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4869-steps-api-3.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`, Notes: bảng bài → số step theo type.

## Notes

Đã thêm 16 step (`step-api-026` → `step-api-041`) vào `js/data/steps-api.js`, chỉ THÊM, không sửa step cũ.

| Bài | Số step | Theo type |
|---|---|---|
| lesson-api-009 (ETag/If-Match, lost update) | 3 | blank 1, predict 1, tapline 1 |
| lesson-api-010 (Idempotency từ gốc, race condition) | 3 | predict 1, tapline 1, blank 1 |
| lesson-api-011 (Token bucket từ gốc, công thức/thread-safe) | 3 | predict 1, tapline 1, blank 1 |
| lesson-api-012 (Idempotency-Key end-to-end) | 2 | predict 1, order 1 |
| lesson-api-013 (Rate limiting: token bucket tự cài) | 2 | predict 1, tapline 1 |
| lesson-api-014 (Phân trang cursor/keyset) | 3 | tapline 1, blank 1, predict 1 |
| **Cả task** | **16** | blank 4, predict 6, tapline 5, order 1 |

Đã gắn step vào các heading `###` không trùng ý với câu `check` của bài (đặc biệt 010: tapline chuyển sang "Production: DB hay Redis?", blank chuyển sang ý bộ nhớ trong "TTL và bộ nhớ" để không trùng C4 về TTL > cửa sổ retry). Predict mới rải đều 0:2, 1:1, 2:2, 3:1.

Kiểm tra: `node --check js/data/steps-api.js` OK; `node scripts/check-steps.js` → 0 lỗi, không warning mồ côi/field lạ cho `steps-api.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4869-steps-api-3.md` → `check-owned: OK`. Không commit, không sửa file ngoài `js/data/steps-api.js`.
Reviewed-by: verify-only (code/UI task)
