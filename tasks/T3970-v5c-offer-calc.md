# T3970 — Tab Offer trong #/career: máy tính gross↔net + checklist đàm phán (IR-14)

Status: DONE
Agent: kilo
Owns: `js/views/career.js`, `css/views/career.css`

Làm phần (a) của IR-14 trong docs/drafts/plan-v5/analyze-interview-rounds.md. Bảng tham số thuế TNCN luỹ tiến 7 bậc, bảo hiểm bắt buộc, giảm trừ gia cảnh đặt thành hằng số trong career.js kèm ghi chú 'cập nhật đến <tháng/năm>, nguồn luật'. Không tạo file data mới. Có test logic bằng node (scripts/browser-shim.js) ghi trong Notes.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ.**
- Chỉ sửa file trong Owns. Cần đổi file khác (core, index.html, base.css, data-manifest) thì ghi đề xuất vào Notes, không tự sửa.
- File data: chỉ THÊM, không sửa/xoá mục có sẵn. Không backtick, không `${` trong template literal.
- Kiến thức phải đúng (Java 17/21/25, Spring Boot 3.x/4.x). Không chắc thì viết ở mức nguyên lý.
- KHÔNG commit, không git stash/checkout/reset.

## Nghiệm thu
`node --check` file sở hữu; `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/<file này>` → OK. Không mở trình duyệt. Escape dữ liệu bằng App.esc. KHÔNG commit.
Xong: `Status: DONE`, Notes ghi đã đổi gì (hàm/dòng) để integrator test UI.

## Notes
Đã hoàn thành Tab Offer (IR-14a) trong #/career. File sở hữu: `js/views/career.js`, `css/views/career.css`. Không tạo file data mới. Không commit.

- VN_TAX (7 bậc thuế TNCN luỹ tiến), BHXH 8% / BHYT 1.5% / BHTN 1% (tổng 10.5%), giảm trừ bản thân 11tr, phụ thuộc 4.4tr, trần BH theo vùng (20× lương tối thiểu vùng), có hiệu lực từ 1/7/2025 (Nghị định 111/2013/NĐ-CP, sửa đổi bởi 223/2025/NĐ-CP) đã đặt thành hằng số ở cấp cao IIFE của `career.js` (sau `const saveStore`, trước `App.registerView`) kèm ghi chú nguồn luật + ngày cập nhật.
- Thêm test hook `App.careerOfferCalc = {VN_TAX, calcGrossToNet, calcNetToGross, pitOnBase, fmtMoney}` (`career.js:170`) để kiểm tra logic mà không cần trình duyệt.
- Đã test bằng `node scripts/browser-shim.js`: 23/23 case pass (pitOnBase mốc 0/5tr/10tr/15.85tr/100tr; calcGrossToNet gross 30tr → net 25.222.500đ, BH 3.15tr, TNCN 1.6275tr; trần BH vùng 1 tại gross 200tr; net→gross roundtrip 25.222.500đ → ~30tr; fmtMoney; hình thức VN_TAX: 7 bậc, mức cao 35%, hiệu lực 2025-07-01).
- `node --check js/views/career.js` OK; `node scripts/validate.js` → OK; `node scripts/check-owned.js` → OK.
- UI đã có sẵn (máy tính gross↔net, so sánh 2–3 offer, checklist đàm phán 10 mục) trong `renderOffer` + `css/views/career.css`; integrator test UI bằng cách mở `#/career/offer`.
Reviewed-by: verify-only (code/UI task)
