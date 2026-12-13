# T3623 — Duyệt đề xuất dễ đọc (verdict) lô ascii-09 (11 dòng)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/ascii-09.verdict.json`

## Vì sao
Lô `ascii-09` (kind: ascii) đã có file đề xuất `logs/readability/out/ascii-09.json` do một agent khác viết. Chưa ai kiểm nên chưa áp vào js/data.
Việc của bạn: là người duyệt, quyết định từng dòng đề xuất nên áp hay không. Sau khi bạn ghi verdict, autopilot tự áp dụng và commit.

## Việc cần làm
1. Đọc `scripts/readability/README.md` và `docs/DIAGRAMS.md` (nếu lô có sơ đồ).
2. Xem đề xuất: `logs/readability/out/ascii-09.json` (mỗi dòng có `id`, `why`, và `q_new` hoặc `old`/`new`/`block`).
   Xem nội dung HIỆN TẠI để đối chiếu: `node scripts/readability/show.js brief logs/readability/in/ascii-09.json` (hoặc `show.js q <id>` / `show.js lesson <id>`).
3. Với MỖI dòng đề xuất chọn một verdict:
   - `approve`: đúng kỹ thuật, giữ nghĩa, không vỡ markup, thật sự dễ đọc hơn.
   - `fix`: ý đúng nhưng cần sửa nhỏ. Ghi bản cuối vào `q_final` (đề câu hỏi) hoặc `new_final` (khối sơ đồ/đoạn mới; thêm `old_final` nếu phải đổi đoạn gốc).
   - `reject`: bỏ. BẮT BUỘC reject khi: (a) đã áp rồi hoặc nội dung HIỆN TẠI đã có sơ đồ/đề y hệt ý này; (b) sơ đồ trùng với sơ đồ đã có trong cùng đáp án/bài; (c) đổi nghĩa, thêm dữ kiện bịa hoặc làm đề lộ đáp án; (d) làm vỡ markup (~~~flow/~~~seq sai cú pháp, backtick, `${`); (e) đề dài/khó đọc hơn bản cũ; (f) khối ASCII gốc là bảng/layout bộ nhớ/log mà sơ đồ làm mất thông tin.
4. Ghi mảng JSON vào `logs/readability/out/ascii-09.verdict.json`, MỖI dòng đề xuất đúng một phần tử (cùng `id` và `field` nếu có):
   `{"id": "...", "field": "a|body (nếu đề xuất có)", "verdict": "approve|fix|reject", "note": "≤ 100 ký tự", "q_final"/"new_final"/"old_final": "chỉ khi fix"}`
5. Chạy `node scripts/readability/check.js logs/readability/out/ascii-09.verdict.json` đến khi in `OK`.
6. Thử áp vào bản sao: `node scripts/readability/apply.js --batches ascii-09 --target head --outdir <thư mục tạm>` và đọc báo cáo: mọi dòng `approve|fix` phải nằm trong `applied` hoặc `already`, không có `failed` (dòng failed thì đổi thành reject hoặc sửa). KHÔNG dùng `--target worktree`.

## Luật
- KHÔNG sửa file nào trong `js/` hay chỗ nào khác ngoài file Owns. Không chạy git, không mở trình duyệt.
- Không chắc về độ đúng kỹ thuật của một dòng thì reject (thà bỏ còn hơn áp sai).
- Tiếng Việt CÓ DẤU. Không backtick, không `${`, không chữ Hán/Nhật/Nga/Ả Rập/Thái.
- Xong: đổi dòng `Status:` đầu file thành `Status: DONE`, Notes ghi số dòng approve / fix / reject.

## Notes
Duyệt xong lô ascii-09: 11 đề xuất, tất cả `approve` (0 fix, 0 reject).
- Mỗi ý được đối chiếu với đáp án HIỆN TẠI qua `show.js`: chưa có sơ đồ `~~~flow`/`~~~seq` nào trong cùng đáp án (không trùng/lập lại), không có massage backtick/`${`, không ký tự Hán/Nhật/Nga/Ả Rập/Thái.
- Tất cả 11 khối `new` parse được bởi `Diagram.parseFlow/parseSeq` (node id [A-Za-z_]\w*, nhãn ≤ 40 ký tự, không nhãn trên chuỗi mũi tên, 2–16 node, ≤ 32 mũi tên, không tự trỏ; seq 2 actors, 7 bước, `Client -> Client` tự xử lý được phép).
- Ý kỹ thuật giữ nguyên nghĩa bản cũ (key→partition→consumer; phân loại DLT 780k/320k/100k; TIME_WAIT 60s cổng 53123; pool 200→60ms vs 15→7ms; store-and-forward WAL+idempotency; máy→ERP idempotency/outbox/reconciliation; URL shortener; state machine thanh toán; fan-out hybrid <10k/celebrity; định tuyến chat; scheduler claim job) — không thêm dữ kiện, không làm lộ đáp án, không thành bảng/layout bộ nhớ/log bị mất thông tin.
- `node scripts/readability/check.js logs/readability/out/ascii-09.verdict.json` → OK (11 dòng hợp lệ).
- `apply.js --batches ascii-09 --target head --outdir /tmp/kilo-apply-09` → 11 applied, 0 failed (ghi vào thư mục tạm, không chạm worktree/js/data).
- Chỉ file Owns `logs/readability/out/ascii-09.verdict.json` bị tạo; `node scripts/validate.js` → OK.
