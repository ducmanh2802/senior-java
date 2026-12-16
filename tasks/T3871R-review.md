# T3871R — Fact-check nội dung mới của T3871

Status: DONE
Agent: opencode
Owns: `js/data/sd-problems.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3871 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ mechanism nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHÍNH XÁC VÀ KẾT QUẢ:
1. sd-121: Sửa lỗi index Lua script (off-by-2) — dùng `ARGV[1 + i*3]` cho warehouse, `ARGV[2 + i*3]` cho sku, `ARGV[3 + i*3]` cho qty thay vì `ARGV[3 + i*3]` / `+1` / `+2`, để truy cập đúng warehouse_1/sku_1/qty_1…warehouse_2/sku_2/qty_2.
2. sd-121: Sửa lỗi tính toán ước lượng — "15M reserve ops/ngày = 173 ops/s" sai, đúng là "6M reserve ops/ngày đỉnh = ~69 ops/s" (2M đơn × 3 SKU = 6M).
Không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Chưa có lỗi validate trong file sở hữu.

## Nghiệm thu
- `node scripts/check-owned.js tasks/T3871R-review.md` → check-owned: OK
- `node scripts/validate.js` → còn lỗi pre-existing ở file khác (quiz-ops.js, quiz-java.js), không liên quan đến file sở hữu; các file của task hiện không có lỗi riêng.

## Notes
- Đã sửa Lua index bug và sai số liệu ước lượng trong sd-121 (xem mục CHÍNH XÁC VÀ KẾT QUẢ).
- Validator toàn repo vẫn báo lỗi pre-existing ở quiz-ops.js (SyntaxError) và quiz-java.js (inline code lồng dấu) — file không thuộc task này; build-light-index.js cũng bị chặn bởi lỗi cú pháp quiz-ops.js nên index-light.js chưa cập nhật cho sd-120/sd-121.
