# T3989 — 2 lab SQL mức mid

Status: DONE
Agent: kilo
Owns: `js/data/labs-sql-2.js`

2 lab level mid theo mục 10 AGENTS.md (file labs-sql-2.js, id tiếp theo): (1) API danh sách đơn chậm do thiếu index composite + ORDER BY, artifact EXPLAIN ANALYZE PostgreSQL trước/sau; (2) deadlock giữa 2 transaction cập nhật tồn kho theo thứ tự khác nhau, artifact log PostgreSQL 'deadlock detected' với process id, relation khớp nhau. Artifact tự nhất quán.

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

Đã thêm 2 lab SQL mức mid vào js/data/labs-sql-2.js:
- lab-sql-110: API danh sách đơn hàng chậm do thiếu chỉ mục hợp lẻ kèm ORDER BY, artifact EXPLAIN ANALYZE PostgreSQL trước/sau
- lab-sql-111: Deadlock hai giao dịch cập nhật tồn kho theo thứ tự khác, artifact log 'deadlock detected' với process id (23454, 23459) và relation OID (24591) khớp nhau
Reviewed-by: kilo (T3989R)
