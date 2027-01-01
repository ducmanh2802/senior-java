# T4856 — Màn chơi thật: steps đợt 3 cho track microservices (6 bài)

Status: DONE
Agent: kilo
Owns: `js/data/steps-microservices.js`

Thuộc dự án **"Học như chơi game"** (`#/play`): mỗi bài học được chơi thành chuỗi thẻ, step là câu tương tác gắn vào giữa các thẻ. Schema và luật chơi: **AGENTS.md mục 19**. Mẫu tốt: `js/data/steps-core.js` (xem vài step bằng `node scripts/qtool.js show js/data/steps-core.js step-core-001 step-core-002 step-core-003`).

## Việc cần làm
1. Bài cần làm (ĐÚNG các id sau, không chọn bài khác): `lesson-microservices-009`, `lesson-microservices-010`, `lesson-microservices-011`, `lesson-microservices-012`, `lesson-microservices-013`, `lesson-microservices-014` trong `js/data/lessons-microservices.js`. Đọc từng bài: `node scripts/qtool.js show js/data/lessons-microservices.js <id> --skip exercises` (không đọc cả file).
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
`node --check js/data/steps-microservices.js`; `node scripts/check-steps.js` → 0 lỗi, không cảnh báo mồ côi cho step của bạn; đếm step theo bài `node -e "global.window={};require('./js/data/steps-microservices.js');const c={};for(const s of window.LESSON_STEPS)c[s.lesson]=(c[s.lesson]||0)+1;console.log(c)"` → mỗi bài trong danh sách ≥ 2; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4856-steps-microservices-3.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`, Notes: bảng bài → số step theo type.

## Notes

### Kết quả: 20 step mới (id 032-051), chỉ thêm vào `js/data/steps-microservices.js`

| Bài | Tổng | order | predict | tapline | blank |
|---|---:|---:|---:|---:|---:|
| lesson-microservices-009 | 4 | 1 | 1 | 1 | 1 |
| lesson-microservices-010 | 3 | 1 | 0 | 1 | 1 |
| lesson-microservices-011 | 3 | 1 | 0 | 1 | 1 |
| lesson-microservices-012 | 4 | 1 | 1 | 1 | 1 |
| lesson-microservices-013 | 3 | 1 | 0 | 1 | 1 |
| lesson-microservices-014 | 3 | 0 | 1 | 1 | 1 |
| Cộng | 20 | 4 | 3 | 5 | 5 |

- File sau khi thêm: 51 step (31 step cũ 001-031 + 20 step mới). Bài 009-014 mỗi bài 3-4 step (đúng 2-4). Cả file đủ 4 type; predict 12 và đáp án rải [3,3,3,3] (25% mỗi chỉ số, ≤ 40%).
- Kiểm tra: `node --check js/data/steps-microservices.js` OK; `node scripts/check-steps.js` → `lỗi: 0`, `check-steps: OK`, không warning mồ côi/field lạ cho 032-051 (các warning còn lại là dữ liệu cũ ở step 001-031 và file khác); `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4856-steps-microservices-3.md` → `check-owned: OK`.
- Không commit, không tạo branch, không sửa file ngoài owned; chỉ chèn 20 object trước dòng `);` cuối.
Reviewed-by: verify-only (code/UI task)
