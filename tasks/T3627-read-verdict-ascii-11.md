# T3627 — Duyệt đề xuất dễ đọc (verdict) lô ascii-11 (12 dòng)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/ascii-11.verdict.json`

## Vì sao
Lô `ascii-11` (kind: ascii) đã có file đề xuất `logs/readability/out/ascii-11.json` do một agent khác viết. Chưa ai kiểm nên chưa áp vào js/data.
Việc của bạn: là người duyệt, quyết định từng dòng đề xuất nên áp hay không. Sau khi bạn ghi verdict, autopilot tự áp dụng và commit.

## Việc cần làm
1. Đọc `scripts/readability/README.md` và `docs/DIAGRAMS.md` (nếu lô có sơ đồ).
2. Xem đề xuất: `logs/readability/out/ascii-11.json` (mỗi dòng có `id`, `why`, và `q_new` hoặc `old`/`new`/`block`).
   Xem nội dung HIỆN TẠI để đối chiếu: `node scripts/readability/show.js brief logs/readability/in/ascii-11.json` (hoặc `show.js q <id>` / `show.js lesson <id>`).
3. Với MỖI dòng đề xuất chọn một verdict:
   - `approve`: đúng kỹ thuật, giữ nghĩa, không vỡ markup, thật sự dễ đọc hơn.
   - `fix`: ý đúng nhưng cần sửa nhỏ. Ghi bản cuối vào `q_final` (đề câu hỏi) hoặc `new_final` (khối sơ đồ/đoạn mới; thêm `old_final` nếu phải đổi đoạn gốc).
   - `reject`: bỏ. BẮT BUỘC reject khi: (a) đã áp rồi hoặc nội dung HIỆN TẠI đã có sơ đồ/đề y hệt ý này; (b) sơ đồ trùng với sơ đồ đã có trong cùng đáp án/bài; (c) đổi nghĩa, thêm dữ kiện bịa hoặc làm đề lộ đáp án; (d) làm vỡ markup (~~~flow/~~~seq sai cú pháp, backtick, `${`); (e) đề dài/khó đọc hơn bản cũ; (f) khối ASCII gốc là bảng/layout bộ nhớ/log mà sơ đồ làm mất thông tin.
4. Ghi mảng JSON vào `logs/readability/out/ascii-11.verdict.json`, MỖI dòng đề xuất đúng một phần tử (cùng `id` và `field` nếu có):
   `{"id": "...", "field": "a|body (nếu đề xuất có)", "verdict": "approve|fix|reject", "note": "≤ 100 ký tự", "q_final"/"new_final"/"old_final": "chỉ khi fix"}`
5. Chạy `node scripts/readability/check.js logs/readability/out/ascii-11.verdict.json` đến khi in `OK`.
6. Thử áp vào bản sao: `node scripts/readability/apply.js --batches ascii-11 --target head --outdir <thư mục tạm>` và đọc báo cáo: mọi dòng `approve|fix` phải nằm trong `applied` hoặc `already`, không có `failed` (dòng failed thì đổi thành reject hoặc sửa). KHÔNG dùng `--target worktree`.

## Luật
- KHÔNG sửa file nào trong `js/` hay chỗ nào khác ngoài file Owns. Không chạy git, không mở trình duyệt.
- Không chắc về độ đúng kỹ thuật của một dòng thì reject (thà bỏ còn hơn áp sai).
- Tiếng Việt CÓ DẤU. Không backtick, không `${`, không chữ Hán/Nhật/Nga/Ả Rập/Thái.
- Xong: đổi dòng `Status:` đầu file thành `Status: DONE`, Notes ghi số dòng approve / fix / reject.

## Notes
- Verdict ascii-11: 5 approve / 7 fix / 0 reject (12 dòng). Fix chính: architecture-033 khôi phục dòng thứ tự Lamport và đưa e4 về đúng thứ tự cục bộ của P1; architecture-053 sửa "màn hình đọc" thành Read Replica và giữ đủ Kafka/DB sync/CRDT; scenario-038 bỏ hai hộp kết quả thừa; scenario-045 giữ đủ tuple outbox; scenario-046 bổ sung rule_version vào khóa duy nhất; scenario-057 sửa đầu vào thành checkout() và bỏ khẳng định proxy mở transaction khi tự gọi this; scenario-059 đổi chuỗi tuyến tính thành hai nhánh lazy-load cùng về response.
- Đã chạy `node scripts/readability/check.js logs/readability/out/ascii-11.verdict.json` → OK; áp thử `--target head` vào thư mục tạm → 12 applied, 0 failed (q-system-design.js 6, q-scenario.js 6). `node scripts/validate.js` → OK (cảnh báo index cũ/path có từ trước, không thuộc task này).
