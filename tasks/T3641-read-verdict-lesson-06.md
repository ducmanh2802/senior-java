# T3641 — Duyệt đề xuất dễ đọc (verdict) lô lesson-06 (8 dòng)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/lesson-06.verdict.json`

## Vì sao
Lô `lesson-06` (kind: lesson) đã có file đề xuất `logs/readability/out/lesson-06.json` do một agent khác viết. Chưa ai kiểm nên chưa áp vào js/data.
Việc của bạn: là người duyệt, quyết định từng dòng đề xuất nên áp hay không. Sau khi bạn ghi verdict, autopilot tự áp dụng và commit.

## Việc cần làm
1. Đọc `scripts/readability/README.md` và `docs/DIAGRAMS.md` (nếu lô có sơ đồ).
2. Xem đề xuất: `logs/readability/out/lesson-06.json` (mỗi dòng có `id`, `why`, và `q_new` hoặc `old`/`new`/`block`).
   Xem nội dung HIỆN TẠI để đối chiếu: `node scripts/readability/show.js brief logs/readability/in/lesson-06.json` (hoặc `show.js q <id>` / `show.js lesson <id>`).
3. Với MỖI dòng đề xuất chọn một verdict:
   - `approve`: đúng kỹ thuật, giữ nghĩa, không vỡ markup, thật sự dễ đọc hơn.
   - `fix`: ý đúng nhưng cần sửa nhỏ. Ghi bản cuối vào `q_final` (đề câu hỏi) hoặc `new_final` (khối sơ đồ/đoạn mới; thêm `old_final` nếu phải đổi đoạn gốc).
   - `reject`: bỏ. BẮT BUỘC reject khi: (a) đã áp rồi hoặc nội dung HIỆN TẠI đã có sơ đồ/đề y hệt ý này; (b) sơ đồ trùng với sơ đồ đã có trong cùng đáp án/bài; (c) đổi nghĩa, thêm dữ kiện bịa hoặc làm đề lộ đáp án; (d) làm vỡ markup (~~~flow/~~~seq sai cú pháp, backtick, `${`); (e) đề dài/khó đọc hơn bản cũ; (f) khối ASCII gốc là bảng/layout bộ nhớ/log mà sơ đồ làm mất thông tin.
4. Ghi mảng JSON vào `logs/readability/out/lesson-06.verdict.json`, MỖI dòng đề xuất đúng một phần tử (cùng `id` và `field` nếu có):
   `{"id": "...", "field": "a|body (nếu đề xuất có)", "verdict": "approve|fix|reject", "note": "≤ 100 ký tự", "q_final"/"new_final"/"old_final": "chỉ khi fix"}`
5. Chạy `node scripts/readability/check.js logs/readability/out/lesson-06.verdict.json` đến khi in `OK`.
6. Thử áp vào bản sao: `node scripts/readability/apply.js --batches lesson-06 --target head --outdir <thư mục tạm>` và đọc báo cáo: mọi dòng `approve|fix` phải nằm trong `applied` hoặc `already`, không có `failed` (dòng failed thì đổi thành reject hoặc sửa). KHÔNG dùng `--target worktree`.

## Luật
- KHÔNG sửa file nào trong `js/` hay chỗ nào khác ngoài file Owns. Không chạy git, không mở trình duyệt.
- Không chắc về độ đúng kỹ thuật của một dòng thì reject (thà bỏ còn hơn áp sai).
- Tiếng Việt CÓ DẤU. Không backtick, không `${`, không chữ Hán/Nhật/Nga/Ả Rập/Thái.
- Xong: đổi dòng `Status:` đầu file thành `Status: DONE`, Notes ghi số dòng approve / fix / reject.

## Notes

- Đã duyệt đủ 8/8 dòng trong `logs/readability/out/lesson-06.verdict.json`: **approve 4, fix 4, reject 0**.
- Fix gồm: lesson-jvm-001 chỉnh nhãn weak thành "Bị clear khi GC quét vùng chứa" cho khớp sắc thái trong bảng gốc; lesson-jvm-002 chuyển neo từ giữa danh sách màu xuống sau đoạn write barrier (thêm `old_final`); lesson-jvm-008 thêm nhánh "Eden chưa đầy" còn thiếu và sửa câu chữ tăng tuổi; lesson-jvm-010 vẽ lại `~~~seq` vì bản đề xuất báo ClassNotFoundException trước khi Webapp tự `findClass()`.
- Approve: lesson-jvm-003, lesson-jvm-005, lesson-jvm-009, lesson-jvm-011 — số liệu và cú pháp sơ đồ đã đối chiếu với body hiện tại, không trùng sơ đồ sẵn có trong cùng bài.
- Kiểm chứng: `node scripts/readability/check.js logs/readability/out/lesson-06.verdict.json` in OK (8 dòng); áp thử `--target head` vào thư mục tạm cho kết quả 8 dòng `applied`, 0 `failed`; `node scripts/validate.js` in `OK — không có lỗi.` (cảnh báo index cũ là việc có từ trước, không thuộc file sở hữu của task này).
