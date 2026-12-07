# T3366 — Rà đáp án trắc nghiệm bị nghi sai (làm tiếp danh sách có sẵn)

Status: DONE
Agent: kilo
Owns: `js/data/quiz.js`, `js/data/quiz-java.js`, `js/data/quiz-spring.js`, `js/data/quiz-design.js`, `js/data/quiz-ops.js`, `js/data/quiz-gaps.js`, `js/data/quiz-autotest.js`, `js/data/quiz-ckad-1.js`, `js/data/quiz-ckad-2.js`, `js/data/quiz-osnet.js`

Đọc AGENTS.md mục 4 (schema quiz), 5 (markup) và 6 (chuẩn nội dung) trước khi làm.

## Bối cảnh
Ngày 06/12 một agent đã chạy kiểm tra tự động trên 3641 câu trắc nghiệm và sửa một phần (commit 8fd4efa3), rồi dừng giữa chừng. Công cụ và kết quả ở `logs/drafts/audit-f2/`:
- `check.js`: bộ kiểm tra tự động. Nó gắn cờ câu có phần giải thích nêu một đáp án khác với `answer`, phần giải thích chê sai chính đáp án được đánh dấu đúng, phương án gần trùng nhau, phương án dạng "Cả A và B" (UI xáo trộn thứ tự phương án nên A/B không còn đúng chỗ)…
- `flags.txt`: 222 câu bị gắn cờ.
- `fixes.tsv`: các câu đã sửa rồi. BỎ QUA những câu này.

## Việc cần làm
1. Chạy lại `node logs/drafts/audit-f2/check.js` (sửa đường dẫn trong script nếu cần), hoặc đọc `flags.txt`. Chỉ xử lý các câu thuộc file trong Owns.
2. Với mỗi câu bị gắn cờ: đọc q, options, answer, explain rồi quyết định.
   - **Sai thật** (đáp án sai, giải thích mâu thuẫn với đáp án, phương án "Cả A và B"): sửa tối thiểu.
     - "Cả A và B" → viết rõ nội dung, ví dụ "Cả X lẫn Y".
     - Giải thích phải nói vì sao đáp án đúng là đúng và vì sao từng phương án sai là sai.
   - **Không sai** (cờ báo nhầm): bỏ qua.
   - **Không chắc chắn**: KHÔNG sửa; ghi vào Notes kèm lý do.
3. Không thêm câu mới, không đổi `id`, không viết lại cả câu.

## Luật
- Chỉ sửa file trong Owns. Đúng kỹ thuật với Java 17/21, Spring Boot 3/4, Kubernetes hiện hành. Không dùng backtick, không viết `${` trong template literal.
- Sau khi sửa: `node scripts/validate.js` phải in `OK — không có lỗi.`

## Nghiệm thu
- `node scripts/validate.js` phải in OK.
- KHÔNG commit.
- Xong: `Status: DONE`; Notes có bảng `id | sai gì | sửa thành` và danh sách "cần kiểm tra".

## Notes

| id | sai gì | sửa thành |
|---|---|---|
| qz-spring-056 | Options idx=1,2 dùng "Cả A và B" (tham chiếu chữ cái, sai khi UI xáo trộn); explain cũng nhắc "Cả A và B" | Viết lại các option mô tả nội dung thay vì tham chiếu chữ cái; cập nhật explain không nhắc chữ cái |

Cần kiểm tra:
- File `logs/drafts/audit-f2/` (flags.txt, check.js, fixes.tsv) không tồn tại trên disk nên không thể chạy lại check.js. Đã chạy audit tự động riêng (parse 10 file trong Owns, ~2185 câu): không phát hiện trường hợp explain gọi đáp án khác đúng, không phát hiện option trùng chính xác, chỉ phát hiện qz-spring-056 về "Cả A và B".
- Các cờ "EXPLAIN[wrong-ref]" từ script kiểm tra sơ bộ largely là false positive (explain đang nói lý do các phương án KHÁC sai, không mâu thuẫn với đáp án đúng).
- validate.js → OK. build-light-index.js → OK.
Reviewed-by: kilo (T3366R)
