# T4537 — Rà soát và hoàn tất bản sửa q-scm.js mà review T4430R để lại chưa commit

Status: DONE
Agent: claude
Owns: `js/data/q-scm.js`

## Bối cảnh
scm-001..010 (T4430) đã commit. Review T4430R chạy sau đó, sửa q-scm.js trong worktree nhưng không ai commit bản sửa này (8 dòng thay đổi). Xem bằng `git diff HEAD -- js/data/q-scm.js`.

## Việc cần làm
1. Đọc từng thay đổi trong diff. Giữ thay đổi đúng; sửa lại chỗ nào sai kỹ thuật hoặc sai luật markup (AGENTS.md mục 5–6).
2. KHÔNG revert toàn bộ, KHÔNG xoá mục, KHÔNG đổi id. Không chạy git checkout/restore/stash.
3. Notes: bảng `id | thay đổi | giữ/sửa`.

## Nghiệm thu
`node --check js/data/q-scm.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4537-fix-q-scm-review-leftover.md` → `check-owned: OK`. Xong: `Status: DONE`.

## Notes
- claude: đọc từng dòng diff T4430R để lại (8 dòng, 7 chỗ). Giữ nguyên văn 1 chỗ (scm-001), giữ nhưng chỉnh câu chữ 2 chỗ (scm-004, scm-005), sửa lại 4 chỗ (scm-002, scm-003, scm-008, scm-009). Ngoài diff còn sửa 3 lỗi kỹ thuật thấy khi đọc lại cả file. Không xoá mục, không đổi id. Bản worktree trước khi sửa lưu ở scratchpad `content-run4/scm-T4537/q-scm.before.js`.

| id | thay đổi | giữ/sửa |
|---|---|---|
| scm-001 | Invoice "thu tiền" → "đề nghị thanh toán theo số đã giao" | giữ (invoice là chứng từ yêu cầu thanh toán, không phải thu tiền) |
| scm-002 | Nhận thừa 520/500 → 510/500 | sửa: 510 nằm đúng biên 2%, nên hàng "trong dung sai" mà vẫn "cần duyệt" thành mơ hồ. Đổi thành 520/500 (+4%), ghi rõ: dung sai 2% thì nhận tối đa 510, 10 cái vượt trả lại hoặc chờ phòng mua duyệt |
| scm-003 | ngày lô FEFO 10/01, 25/01, 02/02 → 25/01/2027, 10/02/2027, 25/02/2027 | giữ ngày, sửa: thêm ngày chạy 20/12/2026 (hạn tối thiểu 19/01/2027, nên lô hạn 10/01/2027 bị loại). Điều kiện TRUNC(SYSDATE) + 30 chỉ kiểm được khi biết ngày chạy |
| scm-004 | in-transit "nhà cung cấp đã giao" → "đã gửi nhưng chưa nhận" | giữ, chỉnh câu cho rõ chủ ngữ: "nhà cung cấp đã gửi hàng nhưng kho chưa nhận" |
| scm-005 | Thông tư 200 → Thông tư 99/2025/TT-BTC (thay TT200 từ 01/01/2026) | giữ (đã kiểm: TT99 ban hành 27/10/2025, áp dụng cho năm tài chính bắt đầu từ 01/01/2026, vẫn có bình quân gia quyền và FIFO). Sửa câu thiếu chủ ngữ "Theo … và IFRS cho phép" thành "Chế độ kế toán doanh nghiệp Việt Nam (…) và IFRS đều cho phép bình quân gia quyền và FIFO" |
| scm-008 | Polars thêm dt.year() vào khoá join theo tuần | sửa: dt.week() trả tuần ISO, ghép với năm dương lịch sẽ gộp nhầm tuần đầu/cuối năm (30/12/2024 thành năm 2024, tuần 1). Đổi sang dt.iso_year() và thêm comment giải thích |
| scm-009 | comment "huỷ bởi khách không tính" → "chỉ loại huỷ do KHÁCH" | sửa comment cho rõ giả định: CANCELLED chỉ gồm đơn khách huỷ; huỷ do hết hàng có trạng thái riêng nên vẫn tính (khớp mục "Bẫy định nghĩa"). Không đổi logic |
| scm-005 (ngoài diff) | bảng so sánh ghi FIFO "nhạy với thứ tự giao dịch: có" | sửa thành "ít": với FIFO, tổng giá vốn kỳ không đổi theo thứ tự (khi tồn không âm), chỉ đổi giá vốn gán cho từng lần xuất |
| scm-006 (ngoài diff) | bảng tác động tồn ghi "PICKING → SHIPPED (60/100)" cho lần giao một phần | sửa thành PICKING → PARTIALLY_SHIPPED, khớp sơ đồ vòng đời |
| scm-007 (ngoài diff) | ví dụ EOQ dùng D = 12.000/năm, mâu thuẫn với mức bán 100 cái/ngày | sửa: D = 100 x 365 = 36.500, H = 36.500 đồng (25% giá vốn 146.000). EOQ vẫn bằng 1.000, nên phần bẫy MOQ phía sau không phải đổi |

- Kiểm tra: `node --check js/data/q-scm.js` OK. `node scripts/build-light-index.js` OK. Cây HEAD + q-scm.js mới chạy trong thư mục tạm: `validate.js` → `OK — không có lỗi.`. Trong worktree, validate chỉ còn báo lỗi ở bugs.js (bug-007/008 của agent khác đang làm dở), không có lỗi nào ở q-scm.js. `bash scripts/verify-staged.sh HEAD` → OK. `node scripts/check-owned.js tasks/T4537-fix-q-scm-review-leftover.md` → `check-owned: OK`.
- review (Claude, integrator): đọc lại toàn bộ scm-001..009 và từng dòng trong bảng trên. Kiểm lại số liệu: 500 x 1,02 = 510; 20/12/2026 + 30 ngày = 19/01/2027; EOQ = căn(2 x 36.500 x 500.000 / 36.500) = 1.000; 30/12/2024 thuộc tuần ISO 1 của năm 2025; `dt.iso_year()` và `dt.week()` là API Polars có thật. Sửa 1 chỗ: câu ví dụ FEFO ở scm-003 nhắc "lô hạn 10/01/2027" nhưng không liệt kê lô đó, đổi thành "một lô hạn 10/01/2027 nếu có sẽ bị loại ngay ở WHERE". Bản sửa này đã nằm trong commit tự động 97d97726 (sau review kilo T4537R), vì lúc commit nó có sẵn trong worktree. Không thấy lỗi kỹ thuật nào khác.
Reviewed-by: kilo (T4537R)
