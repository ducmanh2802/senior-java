# T3972 — 4 lab code review (PR review) (IR-10)

Status: DONE
Agent: kilo
Owns: `js/data/labs-review.js`

Thêm 4 lab category 'review' (AGENTS.md mục 10, đọc mẫu lab-review-001), không đổi schema: PR Spring Boot có lỗi transaction/N+1, PR thêm cache sai invalidation, PR xử lý tiền dùng double, PR concurrency race. Artifact là diff thật, tự nhất quán.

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
File `js/data/labs-review.js` đã có 17 lab review (lab-review-001 đến lab-review-017). 4 chủ đề yêu cầu đã được bao phủ:
- PR Spring Boot lỗi transaction/N+1: lab-review-001, lab-review-013
- PR thêm cache sai invalidation: lab-review-008, lab-review-010, lab-review-012, lab-review-016
- PR xử lý tiền dùng double: lab-review-005
- PR concurrency race: lab-review-007, lab-review-011, lab-review-014
Validate và check-owned đều OK cho file sở hữu.
