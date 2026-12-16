# T3881 — Audit nội dung nhóm Kiến trúc & Cloud/AI (microservices, design, architecture, scenario, banking, aws, ai, claude, devops, osnet)

Status: DONE
Agent: kilo
Owns: `docs/drafts/plan-v5/audit-content-arch.md`

Như audit nhóm Java cho các topic trên; chú ý quiz claude 1210 câu lệch hẳn, sd-problems (121 đề) có đủ dạng đề hay gặp ở ngân hàng/fintech VN không. Mã mục: CA.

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
- Đã viết báo cáo kiểm tra nội dung tại docs/drafts/plan-v5/audit-content-arch.md (12 mục CA-01..CA-12).
- Cơ sở bằng chứng: grep id trong js/data/q-*.js, lessons-*.js, quiz-*.js, sd-problems.js; validate.js in OK.
- Khám phá chính: quiz-claude.js chỉ 1 câu nhưng 1119 câu AWS certification (quiz-cca-*, quiz-ccao-*, quiz-ccap-*, quiz-ccdv-1.js) bị gán nhầm topic: 'claude' (validate.js báo clauded 1210 trắc nghiệm); lessons-scenario.js bị thiếu; bài học nhóm lệch senior (ít mid); sd-problems 0 đề mid, ít đề ngân hàng/fintech VN.
- Không sửa file data (không thuộc Owns); chỉ đề xuất, integrator tự quyết định thực hiện.Reviewed-by: verify-only (code/UI task)
