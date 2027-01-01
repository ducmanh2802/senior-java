# T4868 — Màn chơi thật: steps đợt 3 cho track security (6 bài)

Status: DONE
Agent: kilo
Owns: `js/data/steps-security.js`

Thuộc dự án **"Học như chơi game"** (`#/play`): mỗi bài học được chơi thành chuỗi thẻ, step là câu tương tác gắn vào giữa các thẻ. Schema và luật chơi: **AGENTS.md mục 19**. Mẫu tốt: `js/data/steps-core.js` (xem vài step bằng `node scripts/qtool.js show js/data/steps-core.js step-core-001 step-core-002 step-core-003`).

## Việc cần làm
1. Bài cần làm (ĐÚNG các id sau, không chọn bài khác): `lesson-security-009`, `lesson-security-010`, `lesson-security-011`, `lesson-security-012`, `lesson-security-013`, `lesson-security-014` trong `js/data/lessons-security.js`. Đọc từng bài: `node scripts/qtool.js show js/data/lessons-security.js <id> --skip exercises` (không đọc cả file).
2. Mỗi bài **2–4 step** (cả task ≥ 14 step), gắn vào các mục `###` **chưa có câu `check` hỏi cùng ý**. `heading` chép **NGUYÊN VĂN** dòng `###` (bỏ `### `), hoặc `''` cho đoạn mở đầu. Sai một ký tự là step mồ côi (chơi sau thẻ cuối).
3. Cả task có đủ **4 type**: predict, order, tapline, blank. Đáp án predict rải đều 0–3 (không chỉ số nào chiếm > 40%).
4. id `step-security-NNN` nối tiếp id lớn nhất đang có trong file, tăng dần.
5. Track ít code chạy được: `order` = sắp các bước của một luồng/quy trình thật trong bài; `tapline` = tìm dòng sai trong cấu hình/code/quy trình (YAML, JSON, lệnh, pseudo-code rõ ràng); `predict` = tình huống "điều gì xảy ra nếu…"; `blank` = điền tên khái niệm/tham số/lệnh then chốt. Con số trong step phải tự tính lại cho khớp với bài.
6. `explain` nói **vì sao đúng và vì sao phương án sai là sai** (predict), vì sao thứ tự đó (order), dòng sai sai ở đâu và sửa thế nào (tapline), đáp án chấp nhận và lý do (blank).
7. Ràng buộc mục 19: order 3–8 dòng không trùng; tapline `bad` 1–2 số dòng 1-based theo `code.split('\n')`, không trỏ dòng trống; blank số `___` = `blanks.length`, không có 4 dấu `_` liền nhau, mỗi ô là mảng đáp án chấp nhận; predict đúng 4 options không trùng, `answer` 0..3. Không thêm field của type khác.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ**, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-security.js`; **chỉ THÊM** (chèn trước dòng `);` cuối file), không sửa step đã có, không sửa lessons-*.js hay file khác.
- Không backtick, không `${` trong chuỗi. Nội dung step bám đúng bài (không bịa kiến thức ngoài bài; không chắc thì bỏ).

## Nghiệm thu
`node --check js/data/steps-security.js`; `node scripts/check-steps.js` → 0 lỗi, không cảnh báo mồ côi cho step của bạn; đếm step theo bài `node -e "global.window={};require('./js/data/steps-security.js');const c={};for(const s of window.LESSON_STEPS)c[s.lesson]=(c[s.lesson]||0)+1;console.log(c)"` → mỗi bài trong danh sách ≥ 2; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4868-steps-security-3.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`, Notes: bảng bài → số step theo type.

## Notes

Đã thêm 23 step mới (017-039) vào `js/data/steps-security.js`, chỉ thêm trước `);`, không sửa step cũ.

| Bài | Số step | Theo type |
|---|---|---|
| lesson-security-009 | 4 | order 1, predict 2, tapline 1 |
| lesson-security-010 | 4 | order 1, predict 2, tapline 1 |
| lesson-security-011 | 3 | order 1, blank 1, predict 1 |
| lesson-security-012 | 4 | predict 2, tapline 1, blank 1 |
| lesson-security-013 | 4 | predict 2, tapline 1, blank 1 |
| lesson-security-014 | 4 | order 1, predict 2, tapline 1 |

Cả task: 23 bước mới, đủ 4 type (predict 11, order 4, tapline 5, blank 3). Heading lấy nguyên văn `###`; id nối tiếp sau 016.

Chạy: `node --check js/data/steps-security.js` → OK; `node scripts/check-steps.js` → 0 lỗi, không cảnh báo cho step mới; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4868-steps-security-3.md` → `check-owned: OK`. Không commit.
Reviewed-by: verify-only (code/UI task)
