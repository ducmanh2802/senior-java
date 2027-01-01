# T4891 — Màn chơi thật: steps đợt 4 cho track osnet (6 bài)

Status: DONE
Agent: kilo

## Notes

Đã thêm 19 step (015–033) vào `js/data/steps-osnet.js`, trước dòng `);` cuối. Không sửa step có sẵn, không sửa file khác.

| Bài | Số step | predict | order | tapline | blank |
|---|---|---|---|---|---|
| lesson-osnet-007 | 4 | 1 (015) | 1 (016) | 1 (017) | 1 (018) |
| lesson-osnet-008 | 3 | 1 (019) | 1 (020) | 1 (021) | 0 |
| lesson-osnet-009 | 3 | 1 (022) | 1 (023) | 1 (024) | 0 |
| lesson-osnet-010 | 3 | 1 (025) | 1 (026) | 1 (027) | 0 |
| lesson-osnet-011 | 3 | 1 (028) | 1 (029) | 0 | 1 (030) |
| lesson-osnet-012 | 3 | 1 (031) | 1 (032) | 1 (033) | 0 |

Tổng mới 19: predict 6, order 6, tapline 4, blank 2. File sau khi thêm: 33 step, predict 12, order 9, tapline 7, blank 5.

Kết quả kiểm tra:
- `node --check js/data/steps-osnet.js` → OK
- `node scripts/check-steps.js` → 0 lỗi, không cảnh báo mồ côi cho step osnet (các warning còn lại là dữ liệu cũ của file khác: microservices/code-field, db/sysadmin/devops/predict-spread)
- `node scripts/validate.js` → `OK — không có lỗi.`
- `node scripts/check-owned.js tasks/T4891-steps-osnet-4.md` → `check-owned: OK`
- Đếm theo bài: 007:4, 008:3, 009:3, 010:3, 011:3, 012:3 (mỗi bài ≥ 2); không trùng id, id tăng dần 001–033.

Không commit, không git push, không branch.
Agent: kilo
Owns: `js/data/steps-osnet.js`
After: T4867

Thuộc dự án **"Học như chơi game"** (`#/play`): mỗi bài học được chơi thành chuỗi thẻ, step là câu tương tác gắn vào giữa các thẻ. Schema và luật chơi: **AGENTS.md mục 19**. Mẫu tốt: `js/data/steps-core.js` (xem vài step bằng `node scripts/qtool.js show js/data/steps-core.js step-core-001 step-core-002 step-core-003`). File `js/data/steps-osnet.js` đã được tạo rỗng và khai báo trong manifest; step đầu tiên là `step-osnet-001`.

## Việc cần làm
1. Bài cần làm (ĐÚNG các id sau, không chọn bài khác): `lesson-osnet-007`, `lesson-osnet-008`, `lesson-osnet-009`, `lesson-osnet-010`, `lesson-osnet-011`, `lesson-osnet-012` trong `js/data/lessons-osnet.js`. Đọc từng bài: `node scripts/qtool.js show js/data/lessons-osnet.js <id> --skip exercises` (không đọc cả file).
2. Mỗi bài **2–4 step** (cả task ≥ 14 step), gắn vào các mục `###` **chưa có câu `check` hỏi cùng ý**. `heading` chép **NGUYÊN VĂN** dòng `###` (bỏ `### `), hoặc `''` cho đoạn mở đầu. Sai một ký tự là step mồ côi (chơi sau thẻ cuối).
3. Cả task có đủ **4 type**: predict, order, tapline, blank. Đáp án predict rải đều 0–3 (không chỉ số nào chiếm > 40%).
4. id `step-osnet-NNN` nối tiếp id lớn nhất đang có trong file, tăng dần.
5. Track ít code chạy được: `order` = sắp các bước của một luồng/quy trình thật trong bài; `tapline` = tìm dòng sai trong cấu hình/code/quy trình (YAML, JSON, lệnh, pseudo-code rõ ràng); `predict` = tình huống "điều gì xảy ra nếu…"; `blank` = điền tên khái niệm/tham số/lệnh then chốt. Con số trong step phải tự tính lại cho khớp với bài.
6. `explain` nói **vì sao đúng và vì sao phương án sai là sai** (predict), vì sao thứ tự đó (order), dòng sai sai ở đâu và sửa thế nào (tapline), đáp án chấp nhận và lý do (blank).
7. Ràng buộc mục 19: order 3–8 dòng không trùng; tapline `bad` 1–2 số dòng 1-based theo `code.split('\n')`, không trỏ dòng trống; blank số `___` = `blanks.length`, không có 4 dấu `_` liền nhau, mỗi ô là mảng đáp án chấp nhận; predict đúng 4 options không trùng, `answer` 0..3. Không thêm field của type khác.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ**, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-osnet.js`; **chỉ THÊM** (chèn trước dòng `);` cuối file), không sửa step đã có, không sửa lessons-*.js hay file khác.
- Không backtick, không `${` trong chuỗi. Nội dung step bám đúng bài (không bịa kiến thức ngoài bài; không chắc thì bỏ).

## Nghiệm thu
`node --check js/data/steps-osnet.js`; `node scripts/check-steps.js` → 0 lỗi, không cảnh báo mồ côi cho step của bạn; đếm step theo bài `node -e "global.window={};require('./js/data/steps-osnet.js');const c={};for(const s of window.LESSON_STEPS)c[s.lesson]=(c[s.lesson]||0)+1;console.log(c)"` → mỗi bài trong danh sách ≥ 2; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4891-steps-osnet-4.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`, Notes: bảng bài → số step theo type.

## Notes
Reviewed-by: verify-only (code/UI task)
