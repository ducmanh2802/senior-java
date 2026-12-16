# T3880 — Audit nội dung nhóm Framework (spring, jpa, db, sql, api, security, frontend)

Status: DONE
Agent: kilo
Owns: `docs/drafts/plan-v5/audit-content-framework.md`

Như audit nhóm Java nhưng cho các topic trên: Spring Boot 4 / Framework 7, Hibernate 7, Jakarta EE 11, Spring Security 6/7, OAuth2/OIDC, PostgreSQL. Mã mục: CF.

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

Đã hoàn thành: file docs/drafts/plan-v5/audit-content-framework.md đã được viết đầy đủ theo định dạng yêu cầu (12 mục CF-01→CF-12, trong khoảng 8–15), không trùng với analyze-ux-flow.md và analyze-interview-rounds.md. Các số đếm đã xác minh bằng grep: câu hỏi 774 (spring 153, jpa 116, db 83, sql 140, frontend 46, api 97, security 139), bài học 127, trắc nghiệm 138 (quiz.js). Đã chạy `node scripts/validate.js` → `OK — không có lỗi.` và `node scripts/check-owned.js` → OK (không có js/data file sở hữu nên không cần kiểm tra Java). Đã bổ sung `Status: DONE` vào file audit.Reviewed-by: verify-only (code/UI task)
