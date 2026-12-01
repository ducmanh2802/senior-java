# T3079 — Mục "Học đầu tư" (#/invest): bài học, công cụ tính, quiz, nhật ký nghiên cứu

Status: DONE
Agent: claude
Owns: `js/views/invest.js`, `css/views/invest.css`, `js/data/invest.js`, `js/core/data-manifest.js`, `index.html`, `js/core/i18n.js`, `scripts/check-invest.js`, `scripts/validate.js`, `docs/INVEST.md`

Người dùng (dev Java ở Việt Nam) muốn một mục trong app để nghiên cứu đầu tư dần dần. Giáo dục, không phải khuyến nghị mua bán.

## Notes

**Đã làm (claude):**
- `js/data/invest.js`: 10 module (`inv-01`…`inv-10`) gồm nền tảng tài chính, lãi kép/lạm phát, lớp tài sản, TTCK Việt Nam, đọc BCTC, đầu tư thụ động, cổ phiếu Mỹ/IPO/ngoại hối/CFD/token, phái sinh/margin/lừa đảo, tâm lý & nhật ký, kế hoạch dài hạn. Mỗi module có 2–3 câu kiểm tra, explain giải thích cả đáp án sai, kết bằng "> Lưu ý: nội dung giáo dục, không phải khuyến nghị đầu tư.". Không có mã cổ phiếu; phí/thuế/luật chỉ mô tả cơ chế và nói chỗ kiểm tra.
- `js/views/invest.js` + `css/views/invest.css`: tab Bài học / Công cụ / Nhật ký (phím 1/2/3; trong module ←/→ chuyển bài, D đánh dấu đã học). Công cụ thuần client: lãi kép & DCA (bảng + SVG danh nghĩa/thực), quỹ dự phòng, phân bổ theo tuổi & khẩu vị (minh hoạ), khối lượng vị thế/lỗ tối đa. VND định dạng `1.000.000 ₫`. Nhật ký: thêm/sửa/xoá → `App.store.data.invest.journal` (id + updatedAt, xoá = `deleted: true`).
- `scripts/check-invest.js` (gọi từ `scripts/validate.js`), `docs/INVEST.md`, i18n vi+en (`nav.invest`, `invest.*`).
- **Gate:** link nav trong nhóm "Sự nghiệp" có `data-admin-only hidden`; script inline cuối `index.html` hiện link khi `(await App.auth.profile()).role === 'admin'`, chạy lại khi `App.auth.onChange`. Route tự kiểm tra lại quyền; không phải admin thì chỉ hiện thẻ trung tính và **không** tải data. Group `invest` trong manifest là gated (non-enumerable + `M.gated`) nên idle prefetch không tải; chỉ `App.need(['invest'])` sau khi qua kiểm tra quyền.
- **Giới hạn:** đây là UI gate. `js/data/invest.js` vẫn tải công khai được từ repo/Vercel/jsDelivr, nên chỉ chứa tài liệu giáo dục chung. Ghi chú cá nhân nằm trong `App.store.data.invest` (riêng theo tài khoản).

**Kiểm tra:** `node --check` mọi file JS đã sửa; `node scripts/check-invest.js` OK; script Node tạm (browser-shim) đã chạy rồi xoá: non-admin (auth tắt / role user / đã đăng xuất / profile lỗi) → chỉ thẻ từ chối, không gọi `App.need`; admin → tải group `invest` đúng 1 lần, render danh sách + cả 10 module + phản hồi quiz; công cụ: 1.000.000 ₫/tháng, 12%/năm, 10 năm = 230.038.689 ₫ (khớp công thức), quỹ dự phòng / phân bổ / vị thế đúng, có trạng thái lỗi; nhật ký thêm/sửa/xoá (tombstone), HTML được escape; không có `undefined`/`NaN`. `node scripts/validate.js`: không có lỗi mới (các lỗi còn lại là của `lessons-concurrency.js`/`lessons-spring.js` đang sửa dở, có từ trước); `node scripts/validate.js invest.js` → OK; `check-budget` OK.

**Đề xuất cho integrator (file không thuộc task):**
1. `js/core/auth.js` `merge()`: thêm `invest` vào bộ gộp theo id. Hiện cả object `invest` dùng bản local thắng (`Object.assign({}, b, a)`), nên nhật ký ghi trên 2 thiết bị có thể mất bản của thiết bị kia. Đề xuất: `journal` union theo id (updatedAt mới thắng, như `stories`); `done` gộp kiểu union; `answers` local thắng theo module; `tools` local thắng.
2. Nếu sau này cần nội dung admin thật sự riêng tư: chuyển sang bảng Supabase có RLS `role = 'admin'` hoặc API function kiểm tra JWT; không để trong `js/data/`.
3. `scripts/browser-shim.js` thiếu `document.removeEventListener` (cleanup của `App.onKey` ném lỗi trong Node); test phải tự stub.
