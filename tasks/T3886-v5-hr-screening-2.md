# T3886 — 10 câu vòng HR screening tiếng Việt (IR-06 phần 2)

Status: DONE
Agent: kilo
Owns: `js/data/q-soft.js`
After: T3885

Phần 2/3 của IR-06 trong docs/drafts/plan-v5/analyze-interview-rounds.md: 10 câu khác phần 1 (đọc file trước).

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

Đã thêm 10 câu vòng HR screening tiếng Việt vào js/data/q-soft.js: behavioral-115 (giới thiệu bản thân 60–90 giây), behavioral-116 (điểm mạnh và điểm yếu), behavioral-117 (làm việc với đồng nghiệp khó xử), behavioral-118 (thời gian báo trước / sẵn sàng làm việc), behavioral-119 (môi trường làm việc và kiểu quản lý ưng ý), behavioral-120 (làm việc độc lập hay nhóm), behavioral-121 (thất bại lớn nhất và bài học), behavioral-122 (làm thêm giờ và cân bằng công việc-cuộc sống), behavioral-123 (từ chối offer), behavioral-124 (định nghĩa thành công). Tất cả câu có đáp án theo chuẩn mục 6 AGENTS.md (**Tóm tắt**, các mục ###, Ví dụ đời thực, Trả lời mẫu, > Senior tip), tiếng Việt có dấu đầy đủ, không backtick, không `${`, không ký tự Trung/Nhật/Hàn. `node scripts/validate.js` → OK, `node scripts/check-owned.js` → OK.
Reviewed-by: kilo (T3886R)
