# T3959 — 3 đề system design mid + fintech VN (CA-04)

Status: DONE
Agent: kilo
Owns: `js/data/sd-problems.js`

Thêm 3 đề đúng schema các đề có sẵn: 1 đề level mid (URL shortener nội bộ có thống kê), 2 đề fintech VN (chuyển tiền 24/7 liên ngân hàng có đối soát; ví điện tử nạp tiền qua QR có idempotency). Công ty hư cấu. Xem mục CA-04 trong docs/drafts/plan-v5/audit-content-arch.md.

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
Đã thêm 3 đề system design:
- sd-041: URL shortener nội bộ có thống kê (mid)
- sd-042: Chuyển tiền 24/7 liên ngân hàng VN có đối soát (senior, fintech)
- sd-043: Ví điện tử nạp tiền qua QR có idempotency (senior, fintech)

Tất cả validation pass: node --check, build-light-index, validate.js, check-owned.
