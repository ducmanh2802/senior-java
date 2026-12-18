# T3991 — Bản đồ câu hỏi 'đã gặp' (đợt 3): spring, jpa, concurrency, microservices, jvm, core

Status: DONE
Agent: kilo
Owns: `docs/drafts/plan-v5/seen-map-3.md`

Giống seen-map-1/2 trong docs/drafts/plan-v5/: tìm nguồn công khai thật (bài review phỏng vấn, blog, Glassdoor/ITviec review có link) cho câu hỏi đã có trong ngân hàng thuộc 6 topic trên. Mỗi dòng: id câu hỏi | công ty | năm | round | url. Chỉ ghi khi có link thật; không đoán. Mục tiêu 40–80 dòng.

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
Reviewed-by: verify-only (code/UI task)
