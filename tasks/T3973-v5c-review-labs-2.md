# T3973 — 4 lab code review kiến trúc / bảo mật (IR-10, IR-12)

Status: DONE
Agent: kilo
Owns: `js/data/labs-review.js`
After: T3972

4 lab review khác phần 1: PR lộ secret/log PII, PR API không idempotent, PR thêm dependency nặng/không cần, PR đổi schema DB không backward-compatible (migration zero-downtime).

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
- Đã thêm lab-review-018 (PR lộ secret/log PII), lab-review-019 (PR API không idempotent), lab-review-020 (PR thêm dependency nặng/không cần), lab-review-021 (PR đổi schema DB không backward-compatible) vào js/data/labs-review.js.
Reviewed-by: kilo (T3973R)
