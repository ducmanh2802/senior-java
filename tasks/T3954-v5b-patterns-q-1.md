# T3954 — 8 câu hỏi Design Patterns (CJ-02 phần 1)

Status: DONE
Agent: kilo
Owns: `js/data/q-patterns.js`

Thêm 8 câu topic patterns (patterns-NNN nối tiếp) theo AGENTS.md mục 4–6 và 18: Strategy, Template Method, Observer, Decorator, Factory/Builder trong Spring thực tế, khi nào KHÔNG dùng pattern. Không trùng 12 câu có sẵn. Level ~2 mid, 4 senior, 2 lead.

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

Đã thêm 8 câu patterns-013..020 vào `js/data/q-patterns.js` (chỉ thêm, không sửa 12 câu cũ):
- patterns-013 Decorator (mid), 014 Template Method (senior), 015 Observer (mid), 016 Factory trong Spring (senior),
- patterns-017 Builder trong Spring (senior), 018 Khi nào KHÔNG dùng pattern (lead),
- patterns-019 Abstract Factory vs Factory Method vs Builder (senior), 020 Strategy trong Spring thực tế (lead).
Level: 2 mid, 4 senior, 2 lead. Đã `node scripts/build-light-index.js`, `node scripts/validate.js` → `OK — không có lỗi.`, `node scripts/check-owned.js tasks/T3954-v5b-patterns-q-1.md` → `check-owned: OK`, `node --check` OK. `node scripts/check-links.mjs q-patterns.js`: 0 link hỏng (2 cảnh báo Baeldung 403 bot-blocking ở patterns-007, lỗi trước đây không liên quan file này). Không commit; chỉ thêm nội dung, không sửa/xoá câu cũ.
Reviewed-by: kilo (T3954R)
