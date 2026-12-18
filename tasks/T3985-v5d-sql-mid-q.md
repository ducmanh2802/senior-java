# T3985 — 4 câu SQL mức mid hay hỏi ở vòng kỹ thuật

Status: DONE
Agent: kilo
Owns: `js/data/q-sql.js`
After: T3960

4 câu: viết query top-N mỗi nhóm (window function ROW_NUMBER) và cách làm khi không có window function; khác nhau WHERE/HAVING/ON trong LEFT JOIN (bẫy lọc mất dòng); vì sao query chậm khi dùng hàm trên cột có index / LIKE '%x' / ép kiểu ngầm; transaction isolation và lost update khi 2 người sửa cùng lúc (SELECT FOR UPDATE vs optimistic version). Kiểm tra trùng với câu có sẵn trước khi viết (grep q và tags).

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
Đã thêm 4 câu hỏi mid-level mới:
- sql-147: Top-N per group với ROW_NUMBER + LATERAL JOIN (cách không dùng window function)
- sql-148: LEFT JOIN bẫy WHERE vs ON (lọc mất dòng khi đặt điều kiện bảng phải ở WHERE)
- sql-149: Transaction isolation levels + Lost Update (SELECT FOR UPDATE vs @Version optimistic locking)
- sql-150: Index, LIKE '%x', implicit cast, SARGable - tại sao query chậm khi hàm/ LIKE %x / ép kiểu

Tất cả validation pass: node --check, build-light-index.js, validate.js, check-owned.js → OK.
Reviewed-by: kilo (T3985R)
