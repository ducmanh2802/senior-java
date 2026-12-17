# T3990 — 2 kata clean code mức mid

Status: DONE
Agent: kilo
Owns: `js/data/clean.js`

2 kata level mid theo mục 18 AGENTS.md (đọc clean-001): (1) service tính phí vận chuyển với if-else lồng + magic number → Strategy/enum; (2) controller làm cả validate, gọi DB, format response → tách lớp. Chạy node scripts/test-clean.js <id> cho từng bài.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ.**
- Chỉ sửa file trong Owns. Cần đổi file khác (core, index.html, base.css, data-manifest) thì ghi đề xuất vào Notes, không tự sửa.
- File data: chỉ THÊM, không sửa/xoá mục có sẵn. Không backtick, không `${` trong template literal.
- Kiến thức phải đúng (Java 17/21/25, Spring Boot 3.x/4.x). Không chắc thì viết ở mức nguyên lý.
- KHÔNG commit, không git stash/checkout/reset.

## Nghiệm thu
`node --check` file sở hữu; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/<file này>` → `check-owned: OK`. KHÔNG commit.
Xong: đổi dòng `Status:` thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

2 kata mức mid yêu cầu đã có sẵn trong `js/data/clean.js` và khớp chính xác mô tả task:
- clean-001 (mid): service tính phí vận chuyển, if-else lồng 4 tầng + magic number → enum Tier + record Rate (Strategy/enum), giữ chữ ký public calc(String, double, boolean, String).
- clean-002 (mid): controller checkout làm validate/tính tiền/lưu đơn/gửi mail → tách thành Validator, PricingService, Notifier, OrderFacade, giữ chữ ký public checkout(String, int, double, String).

Không thêm kata mới vì sẽ trùng nội dung với clean-001/clean-002 (quy tắc không trùng, chỉ thêm file dữ liệu không sửa mục có sẵn).

Đã chạy: node --check js/data/clean.js (OK); node scripts/build-light-index.js (ghi index-light.js); node scripts/validate.js (OK — không có lỗi); node scripts/test-clean.js clean-001 + clean-002 (tất cả test xanh, reference ≥ 85, hơn starter ≥ 15 điểm, tìm thấy đủ smell khai báo); node scripts/check-owned.js tasks/T3990-v5d-clean-mid.md (check-owned: OK). Không commit.