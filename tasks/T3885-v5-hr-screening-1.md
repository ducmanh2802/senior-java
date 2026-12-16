# T3885 — 10 câu vòng HR screening tiếng Việt (IR-06 phần 1)

Status: DONE
Agent: kilo
Owns: `js/data/q-soft.js`

Làm theo đề xuất IR-06 trong docs/drafts/plan-v5/analyze-interview-rounds.md: phần 1/3 — 10 câu topic behavioral (giới thiệu bản thân 60–90 giây, lý do nghỉ việc, mong muốn lương, điểm yếu…) bối cảnh ngân hàng/outsourcing/product VN, đáp án theo chuẩn mục 6 AGENTS.md. Không trùng câu có sẵn.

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

Đã thêm 10 câu topic behavioral vào js/data/q-soft.js: behavioral-105 (giới thiệu bản thân), behavioral-106 (lý do nghỉ việc), behavioral-107 (mong muốn lương), behavioral-108 (vì sao chọn công ty), behavioral-109 (mục tiêu nghề nghiệp 2–3 năm), behavioral-110 (làm việc dưới áp lực), behavioral-111 (xung đột đồng nghiệp), behavioral-112 (tại sao nên tuyển bạn), behavioral-113 (on-call/ca làm ngân hàng 24/7), behavioral-114 (thay đổi ưu tiên đột ngột). Tất cả câu có đáp án theo chuẩn mục 6 AGENTS.md, không backtick, không `${`, tiếng Việt có dấu đầy đủ.
Reviewed-by: kilo (T3885R)
