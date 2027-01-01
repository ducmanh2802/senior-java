# T4888 — Màn chơi thật: steps đợt 4 cho track testing (6 bài)

Status: DONE
Agent: kilo
Owns: `js/data/steps-testing.js`
After: T4864

Thuộc dự án **"Học như chơi game"** (`#/play`): mỗi bài học được chơi thành chuỗi thẻ, step là câu tương tác gắn vào giữa các thẻ. Schema và luật chơi: **AGENTS.md mục 19**. Mẫu tốt: `js/data/steps-core.js` (xem vài step bằng `node scripts/qtool.js show js/data/steps-core.js step-core-001 step-core-002 step-core-003`).

## Việc cần làm
1. Bài cần làm (ĐÚNG các id sau, không chọn bài khác): `lesson-testing-015`, `lesson-testing-016`, `lesson-testing-017`, `lesson-testing-018`, `lesson-testing-019`, `lesson-testing-020` trong `js/data/lessons-testing.js`. Đọc từng bài: `node scripts/qtool.js show js/data/lessons-testing.js <id> --skip exercises` (không đọc cả file).
2. Mỗi bài **2–4 step** (cả task ≥ 14 step), gắn vào các mục `###` **chưa có câu `check` hỏi cùng ý**. `heading` chép **NGUYÊN VĂN** dòng `###` (bỏ `### `), hoặc `''` cho đoạn mở đầu. Sai một ký tự là step mồ côi (chơi sau thẻ cuối).
3. Cả task có đủ **4 type**: predict, order, tapline, blank. Đáp án predict rải đều 0–3 (không chỉ số nào chiếm > 40%).
4. id `step-testing-NNN` nối tiếp id lớn nhất đang có trong file, tăng dần.
5. Code đúng **Java 17** (SQL: PostgreSQL 15+; YAML: Spring Boot 3.x). Step predict có code Java phải **chạy thử** bằng `"/c/Program Files/Java/jdk-17/bin/java"` (file tạm trong `.tmp/`) và dùng output thật.
6. `explain` nói **vì sao đúng và vì sao phương án sai là sai** (predict), vì sao thứ tự đó (order), dòng sai sai ở đâu và sửa thế nào (tapline), đáp án chấp nhận và lý do (blank).
7. Ràng buộc mục 19: order 3–8 dòng không trùng; tapline `bad` 1–2 số dòng 1-based theo `code.split('\n')`, không trỏ dòng trống; blank số `___` = `blanks.length`, không có 4 dấu `_` liền nhau, mỗi ô là mảng đáp án chấp nhận; predict đúng 4 options không trùng, `answer` 0..3. Không thêm field của type khác.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ**, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-testing.js`; **chỉ THÊM** (chèn trước dòng `);` cuối file), không sửa step đã có, không sửa lessons-*.js hay file khác.
- Không backtick, không `${` trong chuỗi. Nội dung step bám đúng bài (không bịa kiến thức ngoài bài; không chắc thì bỏ).

## Nghiệm thu
`node --check js/data/steps-testing.js`; `node scripts/check-steps.js` → 0 lỗi, không cảnh báo mồ côi cho step của bạn; đếm step theo bài `node -e "global.window={};require('./js/data/steps-testing.js');const c={};for(const s of window.LESSON_STEPS)c[s.lesson]=(c[s.lesson]||0)+1;console.log(c)"` → mỗi bài trong danh sách ≥ 2; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4888-steps-testing-4.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`, Notes: bảng bài → số step theo type.

## Notes

Đã thêm 16 step (id `step-testing-051` → `066`) vào `js/data/steps-testing.js`, chèn trước `);` cuối, không sửa step nào có sẵn. Cả 4 type có trong task.

| Bài | predict | order | tapline | blank | Tổng |
|---|---|---|---|---|---|
| lesson-testing-015 | 1 (053) | 0 | 1 (051) | 1 (052) | 3 |
| lesson-testing-016 | 1 (056) | 1 (054) | 0 | 1 (055) | 3 |
| lesson-testing-017 | 0 | 1 (058) | 1 (057) | 1 (059) | 3 |
| lesson-testing-018 | 1 (060) | 0 | 0 | 1 (061) | 2 |
| lesson-testing-019 | 0 | 1 (062) | 1 (063) | 1 (064) | 3 |
| lesson-testing-020 | 0 | 0 | 1 (066) | 1 (065) | 2 |
| **Cả task** | **3** | **3** | **4** | **6** | **16** |

Ghi chú kỹ thuật:
- `step-testing-056` có code Java, đã biên dịch/chạy bằng JDK 17 (`java .tmp/Step056.java`) → output thật `2026-01-01T00:00:15Z`, khớp đáp án 00:00:15Z (1+2+4+8 giây).
- 051/057/063/066 là tapline: `bad` trỏ đúng dòng có lỗi (sleep cố định; thiếu `return` sau khi gửi thành công; `commit` trong catch lỗi; `isAfter` thay cho `!isBefore` tại biên), không trỏ dòng trống.
- 052/055/059/061/064/065 là blank: số `___` = `blanks.length`, mỗi ô một đáp án chấp nhận, không có 4 `_` liền nhau.
- 054/058/062 là order 5 dòng, không dòng trùng; 060/053 predict 4 options không trùng.
- Toàn bộ step gắn heading `###` có thật trong lesson (không mồ côi); không dùng backtick/`${`.

Kết quả kiểm tra:
- `node --check js/data/steps-testing.js` → pass
- `node scripts/check-steps.js` → 0 lỗi, 0 cảnh báo cho step của bài 015–020 (các cảnh báo còn lại là dữ liệu cũ của file khác: `field-not-for-type` và `predict-spread` ở steps-db/spring/sysadmin/devops)
- `node scripts/validate.js` → `OK — không có lỗi.`
- `node scripts/check-owned.js tasks/T4888-steps-testing-4.md` → `check-owned: OK`
- Không git commit/push, không sửa file ngoài `js/data/steps-testing.js` và file task này.
Reviewed-by: verify-only (code/UI task)
