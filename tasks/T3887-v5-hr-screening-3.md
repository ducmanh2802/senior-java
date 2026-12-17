# T3887 — 10 câu vòng HR/manager/lead (IR-06 phần 3)

Status: DONE
Agent: kilo
Owns: `js/data/q-soft.js`
After: T3886

Phần 3/3 của IR-06 trong docs/drafts/plan-v5/analyze-interview-rounds.md: 10 câu vòng manager/tech lead (cách làm việc nhóm, xung đột, mentoring, ước lượng).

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

Thêm 10 câu vòng manager/tech lead vào js/data/q-soft.js (topic behavioral, IDs behavioral-125..134): làm việc nhóm (125, 133), xung đột (126, 127, 132), mentoring (128, 129), ước lượng (130, 131), postmortem không đổ lỗi (134). Từng câu có **Tóm tắt:**, giải thích thuật ngữ lần đầu xuất hiện, ví dụ đời thực có số liệu, trả lời mẫu, > Senior tip:, 2–3 follow-up và tags. Đã chạy node --check, build-light-index.js, validate.js (OK), check-owned.js (OK).
Reviewed-by: kilo (T3887R)
