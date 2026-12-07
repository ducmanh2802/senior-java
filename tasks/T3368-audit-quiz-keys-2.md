# T3368 — Rà đáp án trắc nghiệm bị nghi sai, đợt 2 (214 cờ còn lại)

Status: TODO
Agent: kilo
Owns: `js/data/quiz.js`, `js/data/quiz-java.js`, `js/data/quiz-spring.js`, `js/data/quiz-design.js`, `js/data/quiz-ops.js`, `js/data/quiz-gaps.js`, `js/data/quiz-autotest.js`, `js/data/quiz-ckad-1.js`, `js/data/quiz-ckad-2.js`, `js/data/quiz-osnet.js`

Đọc AGENTS.md mục 4 (schema quiz), 5 (markup) và 6 (chuẩn nội dung) trước khi làm.

## Bối cảnh
T3366 chỉ sửa được 1 câu vì không thấy thư mục công cụ: `logs/` nằm trong .gitignore nên công cụ tìm/đọc file của agent bỏ qua nó. **Thư mục vẫn tồn tại.** Hãy dùng shell (`node`, `cat`, `sed -n`, `grep`) để đọc và chạy, không dùng công cụ tìm file.

Công cụ ở `logs/drafts/audit-f2/` (đường dẫn trong script đã sửa để đọc `js/data` thật của repo):
- `node logs/drafts/audit-f2/check.js > logs/drafts/audit-f2/flags-now.txt`: kiểm tra tự động, mỗi dòng một cờ `LOẠI<TAB>id<TAB>file<TAB>chi tiết`. Dòng đầu là số cờ theo loại (lần chạy 07/12: 214 cờ).
- `node logs/drafts/audit-f2/show.js <id> [<id>…] --full`: in câu hỏi, các phương án (`*` = đáp án đang đánh dấu đúng) và explain.
- `node logs/drafts/audit-f2/setfield.js <id> explain <file.txt>`: thay `explain` (hoặc `q`) của một câu bằng nội dung file text. Text không được chứa backtick hay `${`.
- `logs/drafts/audit-f2/fixes.tsv`: 26 câu đã sửa ở đợt trước, BỎ QUA.

## Việc cần làm (theo thứ tự ưu tiên, làm hết loại này rồi mới sang loại sau)
1. `CLAIM_MISMATCH` (33), `CLAIM_MULTI_MISMATCH` (21): explain có vẻ khẳng định một phương án khác với `answer`.
2. `EXPLAIN_QUOTES_WRONG_AS_CORRECT` (7), `LETTER_REF` (3: phương án viết "Cả A và B", sai vì UI xáo trộn thứ tự), `MULTI_COUNT_WORD` (2), `SINGLE_HAS_CHOOSEN` (1).
3. `WRONG_BULLET_IS_KEY` (56): explain gạch đầu dòng "sai" cho chính đáp án đúng.
4. `NEAR_DUP` (62): hai phương án gần trùng. Chỉ sửa khi đúng là trùng ý; nếu có thời gian.

Với mỗi câu: chạy `show.js <id> --full`, đọc kỹ rồi quyết định.
- **Sai thật**: sửa tối thiểu.
  - Đáp án sai → đổi `answer`.
  - Explain mâu thuẫn → sửa explain sao cho nói vì sao đáp án đúng là đúng và vì sao từng phương án sai là sai.
  - "Cả A và B" → viết rõ nội dung ("Cả X lẫn Y").
- **Cờ báo nhầm** (rất nhiều: explain đang giải thích vì sao phương án KHÁC sai): bỏ qua, ghi id vào Notes dòng "false positive".
- **Không chắc**: KHÔNG sửa; ghi vào Notes kèm lý do.
- Không thêm câu, không đổi `id`, không viết lại cả câu.

## Luật
- Chỉ sửa file trong Owns. Đúng kỹ thuật với Java 17/21, Spring Boot 3/4, Kubernetes hiện hành. Không dùng backtick, không viết `${` trong template literal.
- `multi`: `answer` là mảng tăng dần, `q` ghi "(Chọn N)" khớp số đáp án.
- Sau khi sửa: `node scripts/build-light-index.js` rồi `node scripts/validate.js` phải in `OK — không có lỗi.`

## Nghiệm thu
- `node scripts/validate.js` phải in OK.
- Chạy lại `check.js`: số cờ của nhóm 1 và 2 giảm, phần còn lại đều có ghi chú lý do.
- KHÔNG commit.
- Xong: `Status: DONE`; Notes có bảng `id | sai gì | sửa thành`, danh sách "false positive" và "cần kiểm tra".

## Notes
