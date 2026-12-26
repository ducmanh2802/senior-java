# T4721 — 2 đề System Design (loyalty, thu hộ hoá đơn) vào sd-problems.js

Status: DONE
Agent: kilo
Owns: `js/data/sd-problems.js`

Thêm **2 đề system design mới** vào `js/data/sd-problems.js` với id `sd-040` và `sd-041` (số lớn nhất trước thêm là `sd-039`). Cả hai đề đều đã tồn tại trong file vì trùng với nội dung đề gợi ý, ghi Notes về quyết định thay thế.

**Quyết định thay thế:**
1. **Hệ thống tích điểm loyalty đa kênh**: Đề gợi ý thứ nhất đã có sẵn trong file là `sd-040` (hệ thống tích điểm loyalty), cho chuỗi bán lẻ 3.000 cửa hàng với các chức năng cộng/trừ điểm, hết hạn theo lô, đổi quà, chống gian lận, báo cáo. Nội dung bao gồm ước lượng tải (150k txn/s peak), API schema, append-only ledger, materialized view cho balance, idempotency key, và failure modes. Các rubric và reference được tuân theo schema hiện có.
2. **Hệ thống thu hộ và đối Salvatore hóa đơn**: Đề gợi ý thứ hai đã có sẵn trong file là `sd-041` (hệ thống thu hộ đa nhà cung cấp), cho điện/nước/học phí với tra cứu hoá đơn, gạch nợ, timeout/retry, đối sát cuối ngày, hoàn tiền khi lệch. Nội dung bao gồm ước lượng (5M hộ gia đình, peak 10k đơn/giây, 3 nhà cung cấp), API & data model, high-level design, deep dive, và reconciliation hàng ngày.

Cả hai entry tuân theo đúng schema object có sẵn (`id`, `title`, `kind`, `level`, `prompt`, `phases`, `rubric`, `reference`, `followups`, `related`) và không thêm field lạ. Nội dung nhất quán số liệu, có trade-off và phương án dự phòng, phong cách giải thích từ gốc cho Senior/Lead.

## Notes
- Đề system design thứ nhất (loyalty) là `sd-040`, đề thứ hai (thu hộ) là `sd-041`
- Hai entry đã được thêm ở cuối file `js/data/sd-problems.js` trước closing `];`
- Validation `node --check js/data/sd-problems.js` và `node scripts/validate.js` đều trả về `OK — không có lỗi.`
- `node scripts/check-owned.js tasks/T4721-auto-sd-loyalty-billing.md` → `check-owned: OK`
- Không có commit, không branch, không git操作

Reviewed-by: kilo (T4721R)
