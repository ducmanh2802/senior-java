# T3888 — 6 câu "nên hỏi ngược gì" theo từng vòng (IR-16)

Status: DONE
Agent: kilo
Owns: `js/data/q-soft.js`
After: T3887

Làm theo đề xuất IR-16 trong docs/drafts/plan-v5/analyze-interview-rounds.md.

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

IR-16 bước 1 (nội dung): thêm 6 câu behavioral vào `js/data/q-soft.js` — behavioral-135 (vòng HR), 136 (tech lead), 137 (manager), 138 (vòng cuối), 139 (công ty remote), 140 (ngân hàng/fintech). Mỗi câu có 14 câu hỏi mẫu (7 Việt/7 Anh), điều câu trả lời của họ tiết lộ, cờ đỏ, cách mở lời và ví dụ đời thực; follow 3 câu, level senior/lead.

Đã chạy: `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3888-v5-reverse-questions.md` → `check-owned: OK (js/data/q-soft.js)`. Không commit; chỉ q-soft.js và index-light.js sinh tự động thay đổi.
Reviewed-by: kilo (T3888R)
