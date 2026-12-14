# T3677 — Duyệt đề xuất dễ đọc (verdict) lô lesson-25 (8 dòng)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/lesson-25.verdict.json`

## Vì sao
Lô `lesson-25` (kind: lesson) đã có file đề xuất `logs/readability/out/lesson-25.json` do một agent khác viết. Chưa ai kiểm nên chưa áp vào js/data.
Việc của bạn: là người duyệt, quyết định từng dòng đề xuất nên áp hay không. Sau khi bạn ghi verdict, autopilot tự áp dụng và commit.

## Việc cần làm
1. Đọc `scripts/readability/README.md` và `docs/DIAGRAMS.md` (nếu lô có sơ đồ).
2. Xem đề xuất: `logs/readability/out/lesson-25.json` (mỗi dòng có `id`, `why`, và `q_new` hoặc `old`/`new`/`block`).
   Xem nội dung HIỆN TẠI để đối chiếu: `node scripts/readability/show.js brief logs/readability/in/lesson-25.json` (hoặc `show.js q <id>` / `show.js lesson <id>`).
3. Với MỖI dòng đề xuất chọn một verdict:
   - `approve`: đúng kỹ thuật, giữ nghĩa, không vỡ markup, thật sự dễ đọc hơn.
   - `fix`: ý đúng nhưng cần sửa nhỏ. Ghi bản cuối vào `q_final` (đề câu hỏi) hoặc `new_final` (khối sơ đồ/đoạn mới; thêm `old_final` nếu phải đổi đoạn gốc).
   - `reject`: bỏ. BẮT BUỘC reject khi: (a) đã áp rồi hoặc nội dung HIỆN TẠI đã có sơ đồ/đề y hệt ý này; (b) sơ đồ trùng với sơ đồ đã có trong cùng đáp án/bài; (c) đổi nghĩa, thêm dữ kiện bịa hoặc làm đề lộ đáp án; (d) làm vỡ markup (~~~flow/~~~seq sai cú pháp, backtick, `${`); (e) đề dài/khó đọc hơn bản cũ; (f) khối ASCII gốc là bảng/layout bộ nhớ/log mà sơ đồ làm mất thông tin.
4. Ghi mảng JSON vào `logs/readability/out/lesson-25.verdict.json`, MỖI dòng đề xuất đúng một phần tử (cùng `id` và `field` nếu có):
   `{"id": "...", "field": "a|body (nếu đề xuất có)", "verdict": "approve|fix|reject", "note": "≤ 100 ký tự", "q_final"/"new_final"/"old_final": "chỉ khi fix"}`
5. Chạy `node scripts/readability/check.js logs/readability/out/lesson-25.verdict.json` đến khi in `OK`.
6. Thử áp vào bản sao: `node scripts/readability/apply.js --batches lesson-25 --target head --outdir <thư mục tạm>` và đọc báo cáo: mọi dòng `approve|fix` phải nằm trong `applied` hoặc `already`, không có `failed` (dòng failed thì đổi thành reject hoặc sửa). KHÔNG dùng `--target worktree`.

## Luật
- KHÔNG sửa file nào trong `js/` hay chỗ nào khác ngoài file Owns. Không chạy git, không mở trình duyệt.
- Không chắc về độ đúng kỹ thuật của một dòng thì reject (thà bỏ còn hơn áp sai).
- Tiếng Việt CÓ DẤU. Không backtick, không `${`, không chữ Hán/Nhật/Nga/Ả Rập/Thái.
- Xong: đổi dòng `Status:` đầu file thành `Status: DONE`, Notes ghi số dòng approve / fix / reject.

## Notes
- Verdict: approve 3 (lesson-microservices-004, lesson-microservices-005, lesson-microservices-016), fix 5 (lesson-microservices-002, lesson-microservices-006, lesson-microservices-007, lesson-microservices-013, lesson-microservices-017), reject 0.
- Các fix: 002 thêm nhánh event cộng dồn qua dedup không qua cổng version; 006 đổi nhãn nút PENDING thành hỏi còn TTL; 007 thêm nhánh notify lỗi ghi ledger; 013 đổi nhãn gate thành semaphore đã chọn; 017 đổi nhãn metric chung theo tên breaker.
- Đã chạy check.js cho verdict: OK (8 dòng). Áp thử bằng apply.js với target head vào thư mục tạm: applied 8, already 0, failed rỗng.
- Đã chạy node scripts/validate.js: OK — không có lỗi (chỉ cảnh báo cũ không liên quan).
