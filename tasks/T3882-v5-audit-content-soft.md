# T3882 — Audit nội dung nhóm Soft skills & English (behavioral, english, remote, testing, autotest, star-stories, drills)

Status: DONE
Agent: kilo
Owns: `docs/drafts/plan-v5/audit-content-soft.md`

Như audit nhóm Java cho các topic trên; quiz english chỉ 27 câu; STAR stories 19; drills 806. Mã mục: CS.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ.**
- Chỉ sửa file trong Owns. Cần đổi file khác (core, index.html, base.css, data-manifest) thì ghi đề xuất vào Notes, không tự sửa.
- File data: chỉ THÊM, không sửa/xoá mục có sẵn. Không backtick, không `${` trong template literal.
- Kiến thức phải đúng (Java 17/21/25, Spring Boot 3.x/4.x). Không chắc thì viết ở mức nguyên lý.
- KHÔNG commit, không git stash/checkout/reset.

## Nghiệm thu
Chỉ ĐỌC code/data (dùng node -e, grep; không đọc nguyên file data lớn), chỉ GHI file trong Owns. Định dạng giống docs/drafts/plan-v5/analyze-ux-flow.md: `# Khu vực`, tóm tắt 5–10 câu, `## Điểm mạnh`, `## Lỗ hổng & đề xuất` mỗi mục `### <MÃ>-NN — tiêu đề` + Tác động (high/medium/low) · Effort (S/M/L) · Ai làm (free-agent/integrator/user) + Bằng chứng (file, số đếm) + Đề xuất cụ thể (file nào, bao nhiêu mục). 8–15 mục, không đoán, không trùng với 2 báo cáo đã có trong docs/drafts/plan-v5/. KHÔNG commit.
Xong: `Status: DONE`.

## Notes

Hoàn tất audit nhóm Soft skills & English (behavioral, english, remote, testing, autotest). Số liệu chính xác qua `node` eval + validate.js: 661 câu hỏi (testing 93, behavioral 113, english 329, remote 81, autotest 45), 336 quiz (testing 90, behavioral 89, english 27, remote 40, autotest 90), lessons testing 28 / autotest 15 (behavioral/english/remote thiếu), STAR 19, drills 806 (qa 241 / shadow 325 / term 240). `node scripts/validate.js` → OK. Báo cáo viết vào docs/drafts/plan-v5/audit-content-soft.md (8 mục CS-01..CS-08, định dạng analyze-ux-flow.md, mã CS), không trùng 2 báo cáo đã có (java, framework, arch). Không commit, không sửa file data.
Reviewed-by: verify-only (code/UI task)
