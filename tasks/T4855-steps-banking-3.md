# T4855 — Màn chơi thật: steps đợt 3 cho track banking (6 bài)

Status: DONE
Agent: kilo
Owns: `js/data/steps-banking.js`

Thuộc dự án **"Học như chơi game"** (`#/play`): mỗi bài học được chơi thành chuỗi thẻ, step là câu tương tác gắn vào giữa các thẻ. Schema và luật chơi: **AGENTS.md mục 19**. Mẫu tốt: `js/data/steps-core.js` (xem vài step bằng `node scripts/qtool.js show js/data/steps-core.js step-core-001 step-core-002 step-core-003`). File `js/data/steps-banking.js` đã được tạo rỗng và khai báo trong manifest; step đầu tiên là `step-banking-001`.

## Việc cần làm
1. Bài cần làm (ĐÚNG các id sau, không chọn bài khác): `lesson-banking-001`, `lesson-banking-002`, `lesson-banking-003`, `lesson-banking-004`, `lesson-banking-005`, `lesson-banking-006` trong `js/data/lessons-banking.js`. Đọc từng bài: `node scripts/qtool.js show js/data/lessons-banking.js <id> --skip exercises` (không đọc cả file).
2. Mỗi bài **2–4 step** (cả task ≥ 14 step), gắn vào các mục `###` **chưa có câu `check` hỏi cùng ý**. `heading` chép **NGUYÊN VĂN** dòng `###` (bỏ `### `), hoặc `''` cho đoạn mở đầu. Sai một ký tự là step mồ côi (chơi sau thẻ cuối).
3. Cả task có đủ **4 type**: predict, order, tapline, blank. Đáp án predict rải đều 0–3 (không chỉ số nào chiếm > 40%).
4. id `step-banking-NNN` nối tiếp id lớn nhất đang có trong file, tăng dần.
5. Track ít code chạy được: `order` = sắp các bước của một luồng/quy trình thật trong bài; `tapline` = tìm dòng sai trong cấu hình/code/quy trình (YAML, JSON, lệnh, pseudo-code rõ ràng); `predict` = tình huống "điều gì xảy ra nếu…"; `blank` = điền tên khái niệm/tham số/lệnh then chốt. Con số trong step phải tự tính lại cho khớp với bài.
6. `explain` nói **vì sao đúng và vì sao phương án sai là sai** (predict), vì sao thứ tự đó (order), dòng sai sai ở đâu và sửa thế nào (tapline), đáp án chấp nhận và lý do (blank).
7. Ràng buộc mục 19: order 3–8 dòng không trùng; tapline `bad` 1–2 số dòng 1-based theo `code.split('\n')`, không trỏ dòng trống; blank số `___` = `blanks.length`, không có 4 dấu `_` liền nhau, mỗi ô là mảng đáp án chấp nhận; predict đúng 4 options không trùng, `answer` 0..3. Không thêm field của type khác.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ**, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-banking.js`; **chỉ THÊM** (chèn trước dòng `);` cuối file), không sửa step đã có, không sửa lessons-*.js hay file khác.
- Không backtick, không `${` trong chuỗi. Nội dung step bám đúng bài (không bịa kiến thức ngoài bài; không chắc thì bỏ).

## Nghiệm thu
`node --check js/data/steps-banking.js`; `node scripts/check-steps.js` → 0 lỗi, không cảnh báo mồ côi cho step của bạn; đếm step theo bài `node -e "global.window={};require('./js/data/steps-banking.js');const c={};for(const s of window.LESSON_STEPS)c[s.lesson]=(c[s.lesson]||0)+1;console.log(c)"` → mỗi bài trong danh sách ≥ 2; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4855-steps-banking-3.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`, Notes: bảng bài → số step theo type.

## Notes

Đã thêm 18 step mới (001–018) vào `js/data/steps-banking.js` (chèn trước `);`, không sửa step cũ; file lúc nhận job đang rỗng nên toàn bộ là step mới). 3 step/bài, đủ 4 type, predict rải 0/1/2/3.

| Bài | predict | order | tapline | blank | Tổng |
|---|---|---|---|---|---|
| lesson-banking-001 | 001 | 003 | – | 002 | 3 |
| lesson-banking-002 | – | 004 | 005 | 006 | 3 |
| lesson-banking-003 | 007 | 008 | – | 009 | 3 |
| lesson-banking-004 | 012 | 010 | 011 | – | 3 |
| lesson-banking-005 | 013 | 015 | 014 | – | 3 |
| lesson-banking-006 | 017 | 016 | 018 | – | 3 |
| **Cộng** | **5** | **6** | **4** | **3** | **18** |

Kiểm tra: `node --check` OK; `check-steps.js` 0 lỗi, 0 cảnh báo mồ côi cho step banking (17 cảnh báo còn lại là dữ liệu cũ của steps-db/microservices và predict-spread ở file khác, không thuộc task); đếm 3 step/bài; `validate.js` → `OK — không có lỗi.`; `check-owned` → `check-owned: OK`. Không commit.
Reviewed-by: verify-only (code/UI task)
