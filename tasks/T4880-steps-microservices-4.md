# T4880 — Màn chơi thật: steps đợt 4 cho track microservices (6 bài)

Status: DONE
Agent: kilo
Owns: `js/data/steps-microservices.js`
After: T4856

Thuộc dự án **"Học như chơi game"** (`#/play`): mỗi bài học được chơi thành chuỗi thẻ, step là câu tương tác gắn vào giữa các thẻ. Schema và luật chơi: **AGENTS.md mục 19**. Mẫu tốt: `js/data/steps-core.js` (xem vài step bằng `node scripts/qtool.js show js/data/steps-core.js step-core-001 step-core-002 step-core-003`).

## Việc cần làm
1. Bài cần làm (ĐÚNG các id sau, không chọn bài khác): `lesson-microservices-015`, `lesson-microservices-016`, `lesson-microservices-017`, `lesson-microservices-018`, `lesson-microservices-019`, `lesson-microservices-020` trong `js/data/lessons-microservices.js`. Đọc từng bài: `node scripts/qtool.js show js/data/lessons-microservices.js <id> --skip exercises` (không đọc cả file).
2. Mỗi bài **2–4 step** (cả task ≥ 14 step), gắn vào các mục `###` **chưa có câu `check` hỏi cùng ý**. `heading` chép **NGUYÊN VĂN** dòng `###` (bỏ `### `), hoặc `''` cho đoạn mở đầu. Sai một ký tự là step mồ côi (chơi sau thẻ cuối).
3. Cả task có đủ **4 type**: predict, order, tapline, blank. Đáp án predict rải đều 0–3 (không chỉ số nào chiếm > 40%).
4. id `step-microservices-NNN` nối tiếp id lớn nhất đang có trong file, tăng dần.
5. Track ít code chạy được: `order` = sắp các bước của một luồng/quy trình thật trong bài; `tapline` = tìm dòng sai trong cấu hình/code/quy trình (YAML, JSON, lệnh, pseudo-code rõ ràng); `predict` = tình huống "điều gì xảy ra nếu…"; `blank` = điền tên khái niệm/tham số/lệnh then chốt. Con số trong step phải tự tính lại cho khớp với bài.
6. `explain` nói **vì sao đúng và vì sao phương án sai là sai** (predict), vì sao thứ tự đó (order), dòng sai sai ở đâu và sửa thế nào (tapline), đáp án chấp nhận và lý do (blank).
7. Ràng buộc mục 19: order 3–8 dòng không trùng; tapline `bad` 1–2 số dòng 1-based theo `code.split('\n')`, không trỏ dòng trống; blank số `___` = `blanks.length`, không có 4 dấu `_` liền nhau, mỗi ô là mảng đáp án chấp nhận; predict đúng 4 options không trùng, `answer` 0..3. Không thêm field của type khác.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ**, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-microservices.js`; **chỉ THÊM** (chèn trước dòng `);` cuối file), không sửa step đã có, không sửa lessons-*.js hay file khác.
- Không backtick, không `${` trong chuỗi. Nội dung step bám đúng bài (không bịa kiến thức ngoài bài; không chắc thì bỏ).

## Nghiệm thu
`node --check js/data/steps-microservices.js`; `node scripts/check-steps.js` → 0 lỗi, không cảnh báo mồ côi cho step của bạn; đếm step theo bài `node -e "global.window={};require('./js/data/steps-microservices.js');const c={};for(const s of window.LESSON_STEPS)c[s.lesson]=(c[s.lesson]||0)+1;console.log(c)"` → mỗi bài trong danh sách ≥ 2; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4880-steps-microservices-4.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`, Notes: bảng bài → số step theo type.

## Notes

Đã thêm 18 step `step-microservices-052` → `069`, 3 step/bài, chỉ THÊM vào `js/data/steps-microservices.js` (không sửa step/lesson cũ, không file khác).

| Bài | Step | predict | order | tapline | blank |
|---|---|---|---|---|---|
| lesson-microservices-015 | 052-054 | 054 | 052 | - | 053 |
| lesson-microservices-016 | 055-057 | 056 | 057 | - | 055 |
| lesson-microservices-017 | 058-060 | 059 | - | 060 | 058 |
| lesson-microservices-018 | 061-063 | 063 | 061 | - | 062 |
| lesson-microservices-019 | 064-066 | 066 | 065 | 064 | - |
| lesson-microservices-020 | 067-069 | - | 068 | 069 | 067 |

Tổng 18 step: predict 5 (054, 056, 059, 063, 066), order 5 (052, 057, 061, 065, 068), tapline 3 (060, 064, 069), blank 5 (053, 055, 058, 062, 067). Đáp án predict rải 0/2/0/3/2 (không chỉ số nào > 40%).

Kiểm tra: `node --check` OK; `node scripts/check-steps.js` → 0 lỗi (cảnh báo `field-not-for-type` chỉ còn 8 step cũ 001-027 có `code: ''`; step mới không cảnh báo, không step mồ côi); `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4880-steps-microservices-4.md` → `check-owned: OK`. Không commit.
Reviewed-by: verify-only (code/UI task)
