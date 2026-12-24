# T4567 — Sửa câu trắc nghiệm qz-api-092 (sai 3 chỗ) trong quiz-spring.js

Status: DONE
Agent: (free)
Owns: `js/data/quiz-spring.js`
After: T4556

## Việc cần làm
Chỉ sửa `qz-api-092` (đọc: `node scripts/qtool.js show js/data/quiz-spring.js qz-api-092`). Reviewer của T4556 phát hiện:
1. `explain` nói index (created_at ASC, id ASC) buộc sort toàn bộ khi ORDER BY created_at DESC, id DESC: SAI, B-tree quét ngược được (Index Scan Backward).
2. `explain` coi phương án index (created_at DESC, id DESC) là đúng nhưng `answer` là [0,2]: q/options/answer/explain phải khớp nhau.
3. Điều kiện keyset `created_at < ? AND id < ?` SAI (bỏ sót dòng cùng created_at). Đúng: `(created_at, id) < (?, ?)` (row comparison, PostgreSQL dùng được index).
Sửa để câu hỏi đúng với PostgreSQL 15+, giữ nguyên id, giữ quy tắc trắc nghiệm AGENTS.md mục 4 (multi thì "(Chọn N)" khớp answer). explain giải thích vì sao đúng và vì sao từng phương án sai.

## Luật
Tiếng Việt có dấu. Không backtick, không `${` trong template literal. Chỉ sửa qz-api-092. Không commit.

## Nghiệm thu
`node --check js/data/quiz-spring.js`; `node scripts/build-light-index.js`; `node scripts/validate.js`; `node scripts/check-owned.js tasks/T4567-fix-quiz-qz-api-092.md` → OK. Xong: `Status: DONE` + Notes.

## Notes

Sửa qz-api-092 (quiz-spring.js) 3 lỗi reviewer, id giữ nguyên, đa đáp án "(Chọn 3)" khớp answer.length = 3:
1. `q`: `WHERE created_at < ? AND id < ?` (AND, bỏ sót dòng cùng created_at) → `WHERE (created_at, id) < (?, ?)` (row comparison, PostgreSQL dùng được index, không lượt dòng trùng timestamp).
2. `answer`: [0, 2] → [0, 2, 4]. Phương án 4 "index (created_at DESC, id DESC) tối ưu" đúng với row comparison + ORDER BY DESC/DESC nên phải nằm trong đáp án; explain đã coi nó đúng → nay khớp (0,2,4).
3. `explain` bullet index: bỏ câu sai "index (created_at ASC, id ASC) phải quét toàn bộ rồi sort"; B-tree quét được cả hai chiều nên ASC cũng dùng (backward scan), không filesort — (DESC) là scan hướng tìm kiếm, (ASC) là backward scan, cả hai không sort full.

Kiểm tra: `node --check` OK; `node scripts/build-light-index.js` OK; `node scripts/check-owned.js tasks/T4567-fix-quiz-qz-api-092.md` → `check-owned: OK (js/data/quiz-spring.js)`. `node scripts/validate.js`: không có LỖI nào ở quiz-spring.js, nhưng hiện bị pre-existing LỖI ở labs-gc.js (lab-gc-078, lab-gc-079 — file khác agent, chưa sửa theo luật 3) nên validate chưa in "OK — không có lỗi" toàn repo; warning path.js/assess/related-index/search-index là index cũ.
Reviewed-by: kilo (T4567R)
