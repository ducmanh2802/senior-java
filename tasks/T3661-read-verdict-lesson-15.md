# T3661 — Duyệt đề xuất dễ đọc (verdict) lô lesson-15 (8 dòng)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/lesson-15.verdict.json`

## Vì sao
Lô `lesson-15` (kind: lesson) đã có file đề xuất `logs/readability/out/lesson-15.json` do một agent khác viết. Chưa ai kiểm nên chưa áp vào js/data.
Việc của bạn: là người duyệt, quyết định từng dòng đề xuất nên áp hay không. Sau khi bạn ghi verdict, autopilot tự áp dụng và commit.

## Việc cần làm
1. Đọc `scripts/readability/README.md` và `docs/DIAGRAMS.md` (nếu lô có sơ đồ).
2. Xem đề xuất: `logs/readability/out/lesson-15.json` (mỗi dòng có `id`, `why`, và `q_new` hoặc `old`/`new`/`block`).
   Xem nội dung HIỆN TẠI để đối chiếu: `node scripts/readability/show.js brief logs/readability/in/lesson-15.json` (hoặc `show.js q <id>` / `show.js lesson <id>`).
3. Với MỖI dòng đề xuất chọn một verdict:
   - `approve`: đúng kỹ thuật, giữ nghĩa, không vỡ markup, thật sự dễ đọc hơn.
   - `fix`: ý đúng nhưng cần sửa nhỏ. Ghi bản cuối vào `q_final` (đề câu hỏi) hoặc `new_final` (khối sơ đồ/đoạn mới; thêm `old_final` nếu phải đổi đoạn gốc).
   - `reject`: bỏ. BẮT BUỘC reject khi: (a) đã áp rồi hoặc nội dung HIỆN TẠI đã có sơ đồ/đề y hệt ý này; (b) sơ đồ trùng với sơ đồ đã có trong cùng đáp án/bài; (c) đổi nghĩa, thêm dữ kiện bịa hoặc làm đề lộ đáp án; (d) làm vỡ markup (~~~flow/~~~seq sai cú pháp, backtick, `${`); (e) đề dài/khó đọc hơn bản cũ; (f) khối ASCII gốc là bảng/layout bộ nhớ/log mà sơ đồ làm mất thông tin.
4. Ghi mảng JSON vào `logs/readability/out/lesson-15.verdict.json`, MỖI dòng đề xuất đúng một phần tử (cùng `id` và `field` nếu có):
   `{"id": "...", "field": "a|body (nếu đề xuất có)", "verdict": "approve|fix|reject", "note": "≤ 100 ký tự", "q_final"/"new_final"/"old_final": "chỉ khi fix"}`
5. Chạy `node scripts/readability/check.js logs/readability/out/lesson-15.verdict.json` đến khi in `OK`.
6. Thử áp vào bản sao: `node scripts/readability/apply.js --batches lesson-15 --target head --outdir <thư mục tạm>` và đọc báo cáo: mọi dòng `approve|fix` phải nằm trong `applied` hoặc `already`, không có `failed` (dòng failed thì đổi thành reject hoặc sửa). KHÔNG dùng `--target worktree`.

## Luật
- KHÔNG sửa file nào trong `js/` hay chỗ nào khác ngoài file Owns. Không chạy git, không mở trình duyệt.
- Không chắc về độ đúng kỹ thuật của một dòng thì reject (thà bỏ còn hơn áp sai).
- Tiếng Việt CÓ DẤU. Không backtick, không `${`, không chữ Hán/Nhật/Nga/Ả Rập/Thái.
- Xong: đổi dòng `Status:` đầu file thành `Status: DONE`, Notes ghi số dòng approve / fix / reject.

## Notes
- Đã duyệt đủ 8 dòng của `lesson-15` (lesson-jpa-018..025): **approve 0 / fix 0 / reject 8** trong `logs/readability/out/lesson-15.verdict.json`.
- Đánh giá nội dung trước khi thử áp: 018, 020, 021, 022 approve được; 019 (nhãn UPDATE mặc định), 023 (thứ tự chuỗi flush), 024 (nhánh NOWAIT ngược) và 025 (nút cuối sai với MANUAL) cần fix.
- Thử áp `--target head` vào thư mục tạm: cả 8 dòng failed "không tìm thấy file" vì `apply.js` tìm `id: '...'` (có dấu cách) trong khi `js/data/lessons-jpa.js` dùng `id:'...'` (không dấu cách) — cùng lỗi idNeedles đã gặp ở lesson-13/14. Theo bước 6 của task, đã chuyển cả 8 thành reject kèm note nêu rõ tình trạng nội dung.
- `node scripts/readability/check.js` → OK (8 dòng, note ≤100 ký tự); áp lại `--target head` → edits 0, không failed; `node scripts/validate.js` → OK (chỉ cảnh báo cũ không liên quan).
