# T4562 — Bài học: làm việc cùng AI coding assistant có kỷ luật (thu hẹp lỗi + đóng gói bối cảnh)

Status: DONE
Agent: claude
Owns: `js/data/lessons-ai.js`

## Việc cần làm
Thêm 1 bài học `lesson-ai-023` (track `ai`, order tiếp theo, level senior, ~40 phút) theo AGENTS.md mục 12, mẫu `lesson-collections-001`. Chủ đề: vì sao "bảo AI fix lại" thất bại và quy trình đúng: tái hiện bằng test → thu hẹp phạm vi (bisect) → đưa AI bối cảnh vừa đủ → kiểm chứng. body ≥ 2500 ký tự, có ~~~flow quy trình, bảng so sánh, kết bằng "### Liên hệ phỏng vấn".
Bài tập (Java thuần, deterministic, ≥ 4 test mỗi bài):
1. **Bisector**: cho danh sách commit theo thứ tự và một `Predicate<String>` oracle "commit này có lỗi không" (giả định đơn điệu), tìm commit đầu tiên gây lỗi bằng tìm kiếm nhị phân, trả về id và số lần gọi oracle (≤ ceil(log2 n)+1). Test: lỗi ở đầu, cuối, giữa, không có lỗi.
2. **ContextPacker**: cho các file ứng viên {path, tokens, relevance}, ngân sách token, và danh sách file bắt buộc; chọn tập file đưa vào prompt: bắt buộc trước, rồi tham lam theo relevance/tokens, không vượt ngân sách, thứ tự ổn định khi hoà. Test: bắt buộc vượt ngân sách → ném IllegalArgumentException, hoà điểm, ngân sách 0.
check: 3 câu. tags: ['AI-assisted dev', 'debugging', 'context'].

## Luật chung
- Đọc AGENTS.md (mục 4–6 và mục riêng của loại nội dung bên dưới) + bài mẫu được chỉ định. Chỉ sửa file Owns, chỉ THÊM, không sửa mục đã có. Không commit.
- Công ty/nhân vật HƯ CẤU. Không gắn `seen`. Không bịa tính năng/giá của sản phẩm AI cụ thể; nói ở mức nguyên lý khi không chắc. `refs` chỉ khi đã chạy `node scripts/check-links.mjs`.
- Không trùng nội dung đã có: grep q-ai.js (ai-193..200 về quy trình dùng AI coding assistant), q-soft.js (behavioral-141..148), lessons-ai.js trước khi viết.

## Nghiệm thu
`node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết); `node scripts/build-light-index.js`; `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/T4260-auto-lessons-ai-assisted-dev.md` → OK. Xong: `Status: DONE` + Notes.

## Notes
- claude (2026-12-24): đã thêm **`lesson-ai-025`**, không phải `lesson-ai-023`. HEAD đã có `lesson-ai-023` (Human-in-the-loop cho agent) và `lesson-ai-024` (Structured output an toàn). Hai bài đó ghi id bằng dấu nháy ngược, nên grep `id: 'lesson-ai-` bỏ sót chúng. Bài mới: `order: 25`, track `ai`, level senior, 40 phút. Chỉ nối thêm vào cuối `js/data/lessons-ai.js` (434 dòng thêm, 0 dòng xoá), không sửa bài nào đã có.
- Nội dung: body khoảng 13.600 ký tự. Gồm Tóm tắt; bảng 4 bước (thu hẹp điều gì, công cụ, đầu ra đưa cho AI); `~~~flow` quy trình có vòng lặp; test tái hiện xác định (lỗi múi giờ, mốc 17:30 UTC = 00:30 giờ Việt Nam); `git bisect run` với giao thức exit code (0 good, 1..127 trừ 125 bad, 125 skip) và script tách test-compile; bảng so sánh duyệt tuần tự và bisect (180 commit: 180 so với 8 lần, 45 giây mỗi lần); đóng gói bối cảnh theo ngân sách (bắt buộc trước, tham lam relevance/token, ví dụ phản chứng knapsack, tính xác định, nhân chéo); checklist kiểm chứng; ví dụ đời thực (ví điện tử hư cấu MeoPay, số liệu khớp nhau); kết bằng "### Liên hệ phỏng vấn" và Senior tip. Không có `seen`, không có `refs`, không nêu tên hay giá sản phẩm AI nào. Không trùng ai-193/ai-194 (các câu đó nói quy trình ở mức hỏi đáp; bài này dạy cơ chế bisect và thuật toán chọn bối cảnh). `related: ai-193, ai-194, ai-196, behavioral-142`.
- Bài tập 1 `Bisector` (lower-bound binary search, trả `BisectResult(firstBad, oracleCalls)`): 7 test. Gồm lỗi ở giữa, ở đầu, ở cuối; không có lỗi; danh sách rỗng; 1000 commit tối đa 11 lần gọi; quét hết mọi vị trí với n = 1..64. Test kiểm tra số lần gọi ≤ ceil(log2 n)+1, `oracleCalls` khớp số lần gọi thật, không hỏi lại commit đã hỏi.
- Bài tập 2 `ContextPacker`: 8 test. Gồm bắt buộc trước rồi tham lam; bắt buộc vượt ngân sách → IAE; path bắt buộc lạ → IAE; ngân sách 0; file không vừa thì bỏ qua, không dừng; hoà giữ thứ tự đầu vào; relevance 0 không được chọn; không lặp file bắt buộc. Đầu vào là `List.of` bất biến.
- Đã chạy mutation thủ công trên scratch: chia int, sắp xếp chỉ theo relevance, `break` thay `continue`, không loại file bắt buộc, duyệt tuần tự, `hi = n - 1`. Test bắt được cả 6 lỗi.
- Kiểm tra đã chạy: `node --check js/data/lessons-ai.js` OK. `node scripts/test-lessons.js lesson-ai-025` chạy 3 lần: OK 2/2, reference 7/7 và 8/8; starter biên dịch được, 0/7 và 0/8. `node scripts/build-light-index.js` đã sinh lại `js/data/index-light.js`. `node scripts/validate.js` → `OK — không có lỗi.` (chỉ có cảnh báo, ví dụ `search-index.js` cũ: file đó không thuộc task này, đã để nguyên). `node scripts/check-owned.js tasks/T4562-auto-lessons-ai-assisted-dev.md` → `check-owned: OK`.
- Lưu ý cho integrator:
  - T4261 (`After: T4562`) đang ghi thêm `lesson-ai-024`. Id đó đã có ở HEAD, id trống tiếp theo là `lesson-ai-026` (order 26).
  - `check-owned.js` chỉ nhận id viết bằng nháy đơn, nên không thấy `lesson-ai-023`/`024` (nháy ngược). Đây là vấn đề có từ trước, task này không đụng tới.
  - Bản sao file: `C:/Users/Windows/AppData/Local/Temp/claude/858555b61d7ac783/a5e994f2-c246-4aed-9187-616f77a202f2/scratchpad/claude-tasks/T4562-lessons-ai.js`.

Review (claude): đã soát `lesson-ai-025` và sửa ngay trong `js/data/lessons-ai.js` (vẫn chỉ thêm dòng: `git diff HEAD --numstat` = 469 thêm, 0 xoá). (1) Body mục 4 nói "so sánh số thực làm hoà thành không hoà", sai với một phép chia đơn lẻ: phép chia `double` được làm tròn đúng theo IEEE 754 nên hai tỉ lệ bằng nhau vẫn cho cùng giá trị. Đã sửa: chỉ lệch khi điểm đi qua nhiều phép tính, kèm ví dụ đã chạy bằng Java 17 (`1.0 / 9` = 0.1111111111111111, `5 * (1.0 / 45)` = 0.11111111111111112). (2) Bẫy chia int: "mọi tỉ lệ bằng 0" chỉ đúng khi tokens > relevance, đã sửa thành "gần như mọi" ở body và explain bài 2; explain bài 2 nói rõ dùng double cũng đúng ở bài này. (3) Đề bài 1 "đúng cách git bisect run làm" đổi thành "theo đúng ý tưởng"; explain nêu khác biệt (git đã biết sẵn commit bad, mỗi bước chọn commit chia đôi tập ứng viên). (4) Test ContextPacker từ 8 lên 11: file bắt buộc vừa khít ngân sách (2000) phải được nhận; budget âm → IAE (đề đã ghi nhưng chưa test); test ngẫu nhiên seed cố định 42, 300 vòng, kiểm tra bắt buộc đứng đầu, không vượt ngân sách, không trùng, không chọn relevance 0, không còn file đủ điều kiện mà vẫn vừa. Mutation trên scratch: 21/21 mutant không tương đương bị bắt (gồm `used >= budget && used > 0`, budget âm trả rỗng, vượt ngân sách 1 token); 1 mutant tương đương (bỏ kiểm `budget < 0`, vẫn ném IAE nhờ `used > budget`); 3 lời giải hợp lệ khác (so sánh double, kiểm commit cuối trước, mid lệch trên) vẫn pass. Kiểm tra: `node scripts/test-lessons.js lesson-ai-025` ×3 (7/7, 11/11, OK 2/2), `lesson-ai-023` ×3 OK, `node --check` OK, `build-light-index` đã chạy, `validate` OK (chỉ còn cảnh báo `related-index.js`/`search-index.js` cũ, không thuộc task), `check-owned` OK.

Reviewed-by: claude (adversarial review)
