# T4859 — Màn chơi thật: steps đợt 3 cho track design (6 bài)

Status: DONE
Agent: kilo
Owns: `js/data/steps-design.js`

Thuộc dự án **"Học như chơi game"** (`#/play`): mỗi bài học được chơi thành chuỗi thẻ, step là câu tương tác gắn vào giữa các thẻ. Schema và luật chơi: **AGENTS.md mục 19**. Mẫu tốt: `js/data/steps-core.js` (xem vài step bằng `node scripts/qtool.js show js/data/steps-core.js step-core-001 step-core-002 step-core-003`). File `js/data/steps-design.js` đã được tạo rỗng và khai báo trong manifest; step đầu tiên là `step-design-001`.

## Việc cần làm
1. Bài cần làm (ĐÚNG các id sau, không chọn bài khác): `lesson-design-001`, `lesson-design-002`, `lesson-design-003`, `lesson-design-004`, `lesson-design-005`, `lesson-design-006` trong `js/data/lessons-design.js`. Đọc từng bài: `node scripts/qtool.js show js/data/lessons-design.js <id> --skip exercises` (không đọc cả file).
2. Mỗi bài **2–4 step** (cả task ≥ 14 step), gắn vào các mục `###` **chưa có câu `check` hỏi cùng ý**. `heading` chép **NGUYÊN VĂN** dòng `###` (bỏ `### `), hoặc `''` cho đoạn mở đầu. Sai một ký tự là step mồ côi (chơi sau thẻ cuối).
3. Cả task có đủ **4 type**: predict, order, tapline, blank. Đáp án predict rải đều 0–3 (không chỉ số nào chiếm > 40%).
4. id `step-design-NNN` nối tiếp id lớn nhất đang có trong file, tăng dần.
5. Track ít code chạy được: `order` = sắp các bước của một luồng/quy trình thật trong bài; `tapline` = tìm dòng sai trong cấu hình/code/quy trình (YAML, JSON, lệnh, pseudo-code rõ ràng); `predict` = tình huống "điều gì xảy ra nếu…"; `blank` = điền tên khái niệm/tham số/lệnh then chốt. Con số trong step phải tự tính lại cho khớp với bài.
6. `explain` nói **vì sao đúng và vì sao phương án sai là sai** (predict), vì sao thứ tự đó (order), dòng sai sai ở đâu và sửa thế nào (tapline), đáp án chấp nhận và lý do (blank).
7. Ràng buộc mục 19: order 3–8 dòng không trùng; tapline `bad` 1–2 số dòng 1-based theo `code.split('\n')`, không trỏ dòng trống; blank số `___` = `blanks.length`, không có 4 dấu `_` liền nhau, mỗi ô là mảng đáp án chấp nhận; predict đúng 4 options không trùng, `answer` 0..3. Không thêm field của type khác.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ**, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-design.js`; **chỉ THÊM** (chèn trước dòng `);` cuối file), không sửa step đã có, không sửa lessons-*.js hay file khác.
- Không backtick, không `${` trong chuỗi. Nội dung step bám đúng bài (không bịa kiến thức ngoài bài; không chắc thì bỏ).

## Nghiệm thu
`node --check js/data/steps-design.js`; `node scripts/check-steps.js` → 0 lỗi, không cảnh báo mồ côi cho step của bạn; đếm step theo bài `node -e "global.window={};require('./js/data/steps-design.js');const c={};for(const s of window.LESSON_STEPS)c[s.lesson]=(c[s.lesson]||0)+1;console.log(c)"` → mỗi bài trong danh sách ≥ 2; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4859-steps-design-3.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`, Notes: bảng bài → số step theo type.

## Notes

Đã thêm 20 step (`step-design-001`..`step-design-020`) cho 6 bài, mỗi bài 3–4 step và đủ 4 type.
`node scripts/check-steps.js`: 0 lỗi, không cảnh báo mồ côi cho step design.
`node scripts/validate.js`: `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4859-steps-design-3.md`: `check-owned: OK`.
Không commit.

| Bài | Số step | predict | order | tapline | blank |
|---|---|---|---|---|---|
| lesson-design-001 | 3 | 1 | 0 | 1 | 1 |
| lesson-design-002 | 4 | 2 | 0 | 1 | 1 |
| lesson-design-003 | 3 | 1 | 1 | 0 | 1 |
| lesson-design-004 | 3 | 1 | 0 | 1 | 1 |
| lesson-design-005 | 4 | 1 | 1 | 1 | 1 |
| lesson-design-006 | 3 | 0 | 1 | 1 | 1 |
| **Tổng** | **20** | **6** | **3** | **5** | **6** |
Reviewed-by: verify-only (code/UI task)
