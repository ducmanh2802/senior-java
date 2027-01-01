# T4879 — Màn chơi thật: steps đợt 4 cho track banking (6 bài)

Status: DONE
Agent: kilo
Owns: `js/data/steps-banking.js`
After: T4855

Thuộc dự án **"Học như chơi game"** (`#/play`): mỗi bài học được chơi thành chuỗi thẻ, step là câu tương tác gắn vào giữa các thẻ. Schema và luật chơi: **AGENTS.md mục 19**. Mẫu tốt: `js/data/steps-core.js` (xem vài step bằng `node scripts/qtool.js show js/data/steps-core.js step-core-001 step-core-002 step-core-003`). File `js/data/steps-banking.js` đã được tạo rỗng và khai báo trong manifest; step đầu tiên là `step-banking-001`.

## Việc cần làm
1. Bài cần làm (ĐÚNG các id sau, không chọn bài khác): `lesson-banking-007`, `lesson-banking-008`, `lesson-banking-009`, `lesson-banking-010`, `lesson-banking-011`, `lesson-banking-012` trong `js/data/lessons-banking.js`. Đọc từng bài: `node scripts/qtool.js show js/data/lessons-banking.js <id> --skip exercises` (không đọc cả file).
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
`node --check js/data/steps-banking.js`; `node scripts/check-steps.js` → 0 lỗi, không cảnh báo mồ côi cho step của bạn; đếm step theo bài `node -e "global.window={};require('./js/data/steps-banking.js');const c={};for(const s of window.LESSON_STEPS)c[s.lesson]=(c[s.lesson]||0)+1;console.log(c)"` → mỗi bài trong danh sách ≥ 2; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4879-steps-banking-4.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`, Notes: bảng bài → số step theo type.

## Notes

Đã thêm 20 step (`step-banking-019` → `step-banking-038`) cho 6 bài; file chỉ bị thêm (258 dòng `+`, 0 dòng `-`), không sửa step cũ.

| Bài | Tổng | predict | order | tapline | blank |
|---|---:|---:|---:|---:|---:|
| lesson-banking-007 (hold/BigDecimal) | 3 | 0 | 1 | 1 | 1 |
| lesson-banking-008 (race/hạn mức) | 3 | 0 | 1 | 1 | 1 |
| lesson-banking-009 (EOD batch) | 4 | 1 | 1 | 1 | 1 |
| lesson-banking-010 (QR/IPN/HMAC) | 3 | 0 | 1 | 1 | 1 |
| lesson-banking-011 (card lifecycle) | 3 | 0 | 1 | 1 | 1 |
| lesson-banking-012 (eKYC) | 4 | 1 | 1 | 1 | 1 |
| **Tổng mới** | **20** | **2** | **6** | **6** | **6** |

Kiểm tra: `node --check js/data/steps-banking.js` OK; `node scripts/check-steps.js` 0 lỗi (cảnh báo còn lại thuộc file khác, không có bước mồ côi của task); `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4879-steps-banking-4.md` → `check-owned: OK`. Predict trong file: 7, phân bố 0:2 1:2 2:2 3:1 (≤ 40%). Không commit.
Reviewed-by: verify-only (code/UI task)
