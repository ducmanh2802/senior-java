# T4267 — Kata clean code: refactor code AI sinh ra dài dòng, over-engineered

Status: DONE
Agent: kilo
Owns: `js/data/clean.js`

## Việc cần làm
Thêm 1 kata id tiếp theo sau clean lớn nhất (hiện clean-009 → clean-010), level senior, theo AGENTS.md mục 18, mẫu `clean-001`. Story: module tính phí chuyển khoản do AI sinh trong 1 buổi, chạy đúng (test xanh) nhưng: lặp code giữa các nhánh, if lồng sâu, số ma thuật, method 80 dòng, interface/factory thừa chỉ có 1 implementation, comment lặp lại code. Ràng buộc: giữ chữ ký public. `smells` chỉ ghi id rule có thật trong `App.clean.RULES` (xem js/core/cleancode.js) mà máy chấm tìm thấy trong starter.
explain ≥ 1200 ký tự, có mục "Vì sao code AI hay bị như vậy và prompt/review thế nào để tránh", bảng trước/sau, > Senior tip:.

## Luật chung
- Đọc AGENTS.md (mục 4–6 và mục riêng của loại nội dung bên dưới) + bài mẫu được chỉ định. Chỉ sửa file Owns, chỉ THÊM, không sửa mục đã có. Không commit.
- Công ty/nhân vật HƯ CẤU. Không gắn `seen`. Không bịa tính năng/giá của sản phẩm AI cụ thể; nói ở mức nguyên lý khi không chắc. `refs` chỉ khi đã chạy `node scripts/check-links.mjs`.
- Không trùng nội dung đã có: grep q-ai.js (ai-193..200 về quy trình dùng AI coding assistant), q-soft.js (behavioral-141..148), lessons-ai.js trước khi viết.

## Nghiệm thu
`node scripts/test-clean.js clean-010`; `node scripts/build-light-index.js`; `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/T4267-auto-clean-ai-overengineered.md` → OK. Xong: `Status: DONE` + Notes.

## Notes
Đã thêm clean-010 vào js/data/clean.js (starter + tests + reference + explain + rubric). Sửa 2 lỗi từ bản trước: (1) test `loai_tien_khong_ho_tro` mong đợi 15000 nhưng cả starter lẫn reference trả 50000 (tiền quốc tế ưu tiên: 1.000.000×0,03+20.000) → đổi expectation thành 50000 và rename test thành `quoc_te_uu_tien_tien_khac`; (2) thêm biến cục bộ validAmount/validCurrency/applyWeekend vào starter để method dài 32 dòng hiệu lực, kích hoạt smell long-method theo máy chấm. Tất cả declared smells (deep-nesting, magic-number, duplicate-block, commented-code, unused-private, long-method) đều được phát hiện trong starter; reference 86/100 (cao hơn starter 35/100 ≥ 15 điểm, không tìm cao); starter và reference đều 10/10 test; validate.js OK.
Reviewed-by: verify-only (code/UI task)
