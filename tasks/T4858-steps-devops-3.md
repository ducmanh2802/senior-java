# T4858 — Màn chơi thật: steps đợt 3 cho track devops (6 bài)

Status: DONE
Agent: kilo
Owns: `js/data/steps-devops.js`

Thuộc dự án **"Học như chơi game"** (`#/play`): mỗi bài học được chơi thành chuỗi thẻ, step là câu tương tác gắn vào giữa các thẻ. Schema và luật chơi: **AGENTS.md mục 19**. Mẫu tốt: `js/data/steps-core.js` (xem vài step bằng `node scripts/qtool.js show js/data/steps-core.js step-core-001 step-core-002 step-core-003`). File `js/data/steps-devops.js` đã được tạo rỗng và khai báo trong manifest; step đầu tiên là `step-devops-001`.

## Việc cần làm
1. Bài cần làm (ĐÚNG các id sau, không chọn bài khác): `lesson-devops-001`, `lesson-devops-002`, `lesson-devops-003`, `lesson-devops-004`, `lesson-devops-005`, `lesson-devops-006` trong `js/data/lessons-devops.js`. Đọc từng bài: `node scripts/qtool.js show js/data/lessons-devops.js <id> --skip exercises` (không đọc cả file).
2. Mỗi bài **2–4 step** (cả task ≥ 14 step), gắn vào các mục `###` **chưa có câu `check` hỏi cùng ý**. `heading` chép **NGUYÊN VĂN** dòng `###` (bỏ `### `), hoặc `''` cho đoạn mở đầu. Sai một ký tự là step mồ côi (chơi sau thẻ cuối).
3. Cả task có đủ **4 type**: predict, order, tapline, blank. Đáp án predict rải đều 0–3 (không chỉ số nào chiếm > 40%).
4. id `step-devops-NNN` nối tiếp id lớn nhất đang có trong file, tăng dần.
5. Track ít code chạy được: `order` = sắp các bước của một luồng/quy trình thật trong bài; `tapline` = tìm dòng sai trong cấu hình/code/quy trình (YAML, JSON, lệnh, pseudo-code rõ ràng); `predict` = tình huống "điều gì xảy ra nếu…"; `blank` = điền tên khái niệm/tham số/lệnh then chốt. Con số trong step phải tự tính lại cho khớp với bài.
6. `explain` nói **vì sao đúng và vì sao phương án sai là sai** (predict), vì sao thứ tự đó (order), dòng sai sai ở đâu và sửa thế nào (tapline), đáp án chấp nhận và lý do (blank).
7. Ràng buộc mục 19: order 3–8 dòng không trùng; tapline `bad` 1–2 số dòng 1-based theo `code.split('\n')`, không trỏ dòng trống; blank số `___` = `blanks.length`, không có 4 dấu `_` liền nhau, mỗi ô là mảng đáp án chấp nhận; predict đúng 4 options không trùng, `answer` 0..3. Không thêm field của type khác.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ**, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-devops.js`; **chỉ THÊM** (chèn trước dòng `);` cuối file), không sửa step đã có, không sửa lessons-*.js hay file khác.
- Không backtick, không `${` trong chuỗi. Nội dung step bám đúng bài (không bịa kiến thức ngoài bài; không chắc thì bỏ).

## Nghiệm thu
`node --check js/data/steps-devops.js`; `node scripts/check-steps.js` → 0 lỗi, không cảnh báo mồ côi cho step của bạn; đếm step theo bài `node -e "global.window={};require('./js/data/steps-devops.js');const c={};for(const s of window.LESSON_STEPS)c[s.lesson]=(c[s.lesson]||0)+1;console.log(c)"` → mỗi bài trong danh sách ≥ 2; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4858-steps-devops-3.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`, Notes: bảng bài → số step theo type.

## Notes

Đã thêm 18 step vào `js/data/steps-devops.js` (chèn trước dòng `);`, không sửa step nào khác, không sửa lessons-*.js). Mỗi bài 3 step; type: 4 predict (002, 007, 011, 015 — mỗi chỉ số đáp án 0–3 đúng 1), 6 order (001, 004, 009, 010, 013, 016), 4 tapline (005, 012, 014, 018), 4 blank (003, 006, 008, 017).

| Bài | Step | order | predict | tapline | blank |
|---|---|---|---|---|---|
| lesson-devops-001 | 001, 002, 003 | 001 | 002 | – | 003 |
| lesson-devops-002 | 004, 005, 006 | 004 | – | 005 | 006 |
| lesson-devops-003 | 007, 008, 009 | 009 | 007 | – | 008 |
| lesson-devops-004 | 010, 011, 012 | 010 | 011 | 012 | – |
| lesson-devops-005 | 013, 014, 015 | 013 | 015 | 014 | – |
| lesson-devops-006 | 016, 017, 018 | 016 | – | 018 | 017 |

Kiểm tra: `node --check js/data/steps-devops.js` OK; `node scripts/check-steps.js` → 0 lỗi, không cảnh báo mồ côi/field cho step devops (17 cảnh báo còn lại là của file khác, có trước); `node scripts/check-owned.js tasks/T4858-steps-devops-3.md` → `check-owned: OK`; đếm theo bài = 3/3/3/3/3/3.

Lưu ý: `node scripts/validate.js` hiện lỗi ở file khác ngoài quyền sở hữu (do agent đang làm song song, đã bị modify trong worktree): `quiz-sysadmin.js` qz-sysadmin-066/073/077 answer ngoài 0..3, và `index-related.js`/`search-index.js` đã cũ. Không có lỗi nào trỏ vào `steps-devops.js`; không sửa các file đó theo luật chỉ sửa file mình sở hữu. Chưa commit.
Reviewed-by: verify-only (code/UI task)
