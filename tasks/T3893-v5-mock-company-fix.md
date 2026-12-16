# T3893 — Sửa mock theo công ty + preset (IR-02 phần sửa nhanh)

Status: DONE
Agent: kilo
Owns: `js/views/mock.js`, `js/views/companies.js`
After: T3892

Làm mục "1) Sửa nhanh" của IR-02 trong docs/drafts/plan-v5/analyze-interview-rounds.md. Không làm phần rounds.js (cần integrator).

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
- js/views/mock.js:
  * Thêm hàm applyCompanyPreset() đọc localStorage key 'sjp.mock.preset' (ghi bởi companies.js khi bấm 'Phỏng vấn thử theo công ty này'), áp dụng topics/english/coding/codingCount vào S.cfg rồi xoá key; gọi ở đầu render() (view 'mock').
  * Thay preset 'full': topics từ null thành ['core','spring','jpa','db','scenario','behavioral'] (giữ coding: true, codingCount: 1).
  * Sửa buildItems(): preset 'full' chọn 5 câu Java/Spring/DB (core/spring/jpa/db) + 1 scenario + 1 behavioral, bổ sung từ pool còn lại cho đủ count; preset khác giữ nguyên logic.
- js/views/companies.js:
  * Nút 'Phỏng vấn thử theo công ty này' (mockBtn) gửi thêm algoWeight vào 'sjp.mock.preset': ≥0.5 → 2 bài coding, 0.25–0.5 → 1, dưới 0.25 → 0; đồng thời gửi coding (boolean) và codingCount.
- Kiểm tra: node --check cả hai file OK; node scripts/validate.js → OK; node scripts/check-owned.js → OK (không có js/data file sở hữu).
Reviewed-by: verify-only (code/UI task)
