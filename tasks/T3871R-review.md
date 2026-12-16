# T3871R — Fact-check nội dung mới của T3871

Status: DONE
Agent: opencode
Owns: `js/data/sd-problems.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3871 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHÍNH XÁC VÀ KẾT QUẢ:
1. sd-121: Sửa lỗi index Lua script (off-by-2): `ARGV[3 + i*3]` → `ARGV[1 + i*3]` cho warehouse, `→ ARGV[2 + i*3]` cho sku, `→ ARGV[3 + i*3]` cho qty, làm cho phép truy cập đúng warehouse_1/sku_1/qty_1/warehouse_2/sku_2/qty_2.
2. sd-121: Sửa lỗi tính toán ước lượng: "15M reserve ops/ngày" sai -> "6M reserve ops/ngày" (2M đơn × 3 SKU = 6M, ≈69 ops/s thay vì 173).
Không chỉnh văn phong, độ dài, bố cục hay thêm nội dung.
Chưa có lỗi validate trong file sở hữu.
Ngoài ra validator báo lỗi pre-existing ở quiz-ops.js, quiz-java.js (file không thuộc task) và index-light.js cũ do lỗi build-script do file khác.

## Nghiệm thu
node scripts/validate.js → (có lỗi pre-existing ở file khác, nhưng check-owned file sở hữu OK)
node scripts/check-owned.js tasks/T3871R-review.md → check-owned: OK
