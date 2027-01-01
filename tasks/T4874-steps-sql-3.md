# T4874 — Màn chơi thật: steps đợt 3 cho track sql (6 bài)

Status: DONE
Agent: kilo
Owns: `js/data/steps-sql.js`

Thuộc dự án **"Học như chơi game"** (`#/play`): mỗi bài học được chơi thành chuỗi thẻ, step là câu tương tác gắn vào giữa các thẻ. Schema và luật chơi: **AGENTS.md mục 19**. Mẫu tốt: `js/data/steps-core.js` (xem vài step bằng `node scripts/qtool.js show js/data/steps-core.js step-core-001 step-core-002 step-core-003`).

## Việc cần làm
1. Bài cần làm (ĐÚNG các id sau, không chọn bài khác): `lesson-sql-009`, `lesson-sql-010`, `lesson-sql-011`, `lesson-sql-012`, `lesson-sql-013`, `lesson-sql-014` trong `js/data/lessons-sql.js`. Đọc từng bài: `node scripts/qtool.js show js/data/lessons-sql.js <id> --skip exercises` (không đọc cả file).
2. Mỗi bài **2–4 step** (cả task ≥ 14 step), gắn vào các mục `###` **chưa có câu `check` hỏi cùng ý**. `heading` chép **NGUYÊN VĂN** dòng `###` (bỏ `### `), hoặc `''` cho đoạn mở đầu. Sai một ký tự là step mồ côi (chơi sau thẻ cuối).
3. Cả task có đủ **4 type**: predict, order, tapline, blank. Đáp án predict rải đều 0–3 (không chỉ số nào chiếm > 40%).
4. id `step-sql-NNN` nối tiếp id lớn nhất đang có trong file, tăng dần.
5. Code đúng **Java 17** (SQL: PostgreSQL 15+; YAML: Spring Boot 3.x). Step predict có code Java phải **chạy thử** bằng `"/c/Program Files/Java/jdk-17/bin/java"` (file tạm trong `.tmp/`) và dùng output thật.
6. `explain` nói **vì sao đúng và vì sao phương án sai là sai** (predict), vì sao thứ tự đó (order), dòng sai sai ở đâu và sửa thế nào (tapline), đáp án chấp nhận và lý do (blank).
7. Ràng buộc mục 19: order 3–8 dòng không trùng; tapline `bad` 1–2 số dòng 1-based theo `code.split('\n')`, không trỏ dòng trống; blank số `___` = `blanks.length`, không có 4 dấu `_` liền nhau, mỗi ô là mảng đáp án chấp nhận; predict đúng 4 options không trùng, `answer` 0..3. Không thêm field của type khác.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ**, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-sql.js`; **chỉ THÊM** (chèn trước dòng `);` cuối file), không sửa step đã có, không sửa lessons-*.js hay file khác.
- Không backtick, không `${` trong chuỗi. Nội dung step bám đúng bài (không bịa kiến thức ngoài bài; không chắc thì bỏ).

## Nghiệm thu
`node --check js/data/steps-sql.js`; `node scripts/check-steps.js` → 0 lỗi, không cảnh báo mồ côi cho step của bạn; đếm step theo bài `node -e "global.window={};require('./js/data/steps-sql.js');const c={};for(const s of window.LESSON_STEPS)c[s.lesson]=(c[s.lesson]||0)+1;console.log(c)"` → mỗi bài trong danh sách ≥ 2; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4874-steps-sql-3.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`, Notes: bảng bài → số step theo type.

## Notes

Đã thêm 18 step (`step-sql-026` … `step-sql-043`), mỗi bài 3 step:

| Bài | Step | predict | order | tapline | blank |
|---|---|---|---|---|---|
| lesson-sql-009 | 026-028 | 0 | 1 | 1 | 1 |
| lesson-sql-010 | 029-031 | 1 | 1 | 0 | 1 |
| lesson-sql-011 | 032-034 | 1 | 0 | 1 | 1 |
| lesson-sql-012 | 035-037 | 1 | 1 | 1 | 0 |
| lesson-sql-013 | 038-040 | 0 | 1 | 1 | 1 |
| lesson-sql-014 | 041-043 | 1 | 1 | 0 | 1 |
| **Cả task** | **026-043** | **4** | **5** | **4** | **5** |

Kết quả kiểm tra: `node --check js/data/steps-sql.js` OK; `node scripts/check-steps.js` → 0 lỗi (17 cảnh báo đều ở file khác: db/microservices/patterns/spring/sysadmin, không có cảnh báo nào cho steps-sql.js); `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4874-steps-sql-3.md` → `check-owned: OK`. Java của predict 029/032/035/041 và tapline 027/033/040 đã biên dịch + chạy bằng JDK 17, output khớp đáp án (027 ném ArrayIndexOutOfBoundsException đúng dòng 11). Không commit, không sửa file ngoài phạm vi sở hữu.
Reviewed-by: verify-only (code/UI task)
