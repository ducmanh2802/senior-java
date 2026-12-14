# T3681 — Duyệt đề xuất dễ đọc (verdict) lô lesson-27 (8 dòng)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/lesson-27.verdict.json`

## Vì sao
Lô `lesson-27` (kind: lesson) đã có file đề xuất `logs/readability/out/lesson-27.json` do một agent khác viết. Chưa ai kiểm nên chưa áp vào js/data.
Việc của bạn: là người duyệt, quyết định từng dòng đề xuất nên áp hay không. Sau khi bạn ghi verdict, autopilot tự áp dụng và commit.

## Việc cần làm
1. Đọc `scripts/readability/README.md` và `docs/DIAGRAMS.md` (nếu lô có sơ đồ).
2. Xem đề xuất: `logs/readability/out/lesson-27.json` (mỗi dòng có `id`, `why`, và `q_new` hoặc `old`/`new`/`block`).
   Xem nội dung HIỆN TẠI để đối chiếu: `node scripts/readability/show.js brief logs/readability/in/lesson-27.json` (hoặc `show.js q <id>` / `show.js lesson <id>`).
3. Với MỖI dòng đề xuất chọn một verdict:
   - `approve`: đúng kỹ thuật, giữ nghĩa, không vỡ markup, thật sự dễ đọc hơn.
   - `fix`: ý đúng nhưng cần sửa nhỏ. Ghi bản cuối vào `q_final` (đề câu hỏi) hoặc `new_final` (khối sơ đồ/đoạn mới; thêm `old_final` nếu phải đổi đoạn gốc).
   - `reject`: bỏ. BẮT BUỘC reject khi: (a) đã áp rồi hoặc nội dung HIỆN TẠI đã có sơ đồ/đề y hệt ý này; (b) sơ đồ trùng với sơ đồ đã có trong cùng đáp án/bài; (c) đổi nghĩa, thêm dữ kiện bịa hoặc làm đề lộ đáp án; (d) làm vỡ markup (~~~flow/~~~seq sai cú pháp, backtick, `${`); (e) đề dài/khó đọc hơn bản cũ; (f) khối ASCII gốc là bảng/layout bộ nhớ/log mà sơ đồ làm mất thông tin.
4. Ghi mảng JSON vào `logs/readability/out/lesson-27.verdict.json`, MỖI dòng đề xuất đúng một phần tử (cùng `id` và `field` nếu có):
   `{"id": "...", "field": "a|body (nếu đề xuất có)", "verdict": "approve|fix|reject", "note": "≤ 100 ký tự", "q_final"/"new_final"/"old_final": "chỉ khi fix"}`
5. Chạy `node scripts/readability/check.js logs/readability/out/lesson-27.verdict.json` đến khi in `OK`.
6. Thử áp vào bản sao: `node scripts/readability/apply.js --batches lesson-27 --target head --outdir <thư mục tạm>` và đọc báo cáo: mọi dòng `approve|fix` phải nằm trong `applied` hoặc `already`, không có `failed` (dòng failed thì đổi thành reject hoặc sửa). KHÔNG dùng `--target worktree`.

## Luật
- KHÔNG sửa file nào trong `js/` hay chỗ nào khác ngoài file Owns. Không chạy git, không mở trình duyệt.
- Không chắc về độ đúng kỹ thuật của một dòng thì reject (thà bỏ còn hơn áp sai).
- Tiếng Việt CÓ DẤU. Không backtick, không `${`, không chữ Hán/Nhật/Nga/Ả Rập/Thái.
- Xong: đổi dòng `Status:` đầu file thành `Status: DONE`, Notes ghi số dòng approve / fix / reject.

## Notes

- Đã duyệt đủ 8 dòng đề xuất của lô `lesson-27`: **1 approve, 7 fix, 0 reject**.
- Approve (1): `lesson-microservices-029` — sơ đồ probe half-open đúng logic của bài, giữ nguyên bản đề xuất.
- Fix (7): `lesson-microservices-030, 032, 033, 034, 035, 036, 037` — bản cuối nằm ở `new_final` trong `logs/readability/out/lesson-27.verdict.json`. Các sửa chính: thêm dấu tiếng Việt cho nhãn/chú thích (bản đề xuất đa số bỏ dấu); 030 tách DB/Redis thành hai nhánh thay thế thay vì bốn pod chạy song song; 032 sửa nhãn quyết định "Chưa có?" dễ đọc ngược thành "Đã có entry?" + ghi scope account; 033 nối các bucket rời vào luồng chính và gộp failure/slow rate thành một quyết định kèm nhánh chưa đủ `minimumCalls`; 034 đi đúng thứ tự TTL → fingerprint → trạng thái và bổ sung nhánh 422 còn thiếu; 035 sửa thứ tự retry (chỉ khi breaker CLOSED) và nối nhánh OPEN bị đứt vào fallback (bản cũ có hai node OPEN trùng); 036 gộp INSERT với unique index thành một bước nguyên tử, nhìn từ request thắng/thua; 037 tách 429 khỏi nhóm 4xx (400/401/403/404), thêm nhánh UNKNOWN coi như transient và biến degraded thành rẽ nhánh có điều kiện thay vì nối tiếp vô điều kiện.
- Kiểm tra: `node scripts/readability/check.js logs/readability/out/lesson-27.verdict.json` → `OK — 8 dòng hợp lệ`; `node scripts/readability/apply.js --batches lesson-27 --target head --outdir <thư mục tạm>` → 8 `applied`, 0 `already`, 0 `failed` (file `lessons-microservices.js`); `node scripts/validate.js` → `OK — không có lỗi.` (chỉ còn cảnh báo cũ không liên quan: 5 bài patterns ngoài PATH và related/search index cũ). Chưa áp vào worktree, chờ autopilot.

