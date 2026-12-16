# T3879 — Audit nội dung nhóm Java (primer, core, collections, modern, kotlin, concurrency, jvm, patterns)

Status: DONE
Agent: kilo
Owns: `docs/drafts/plan-v5/audit-content-java.md`

Đối chiếu độ phủ câu hỏi/quiz/bài học/lab của các topic trên với docs/market-jd-trends.md, docs/CONTENT-GAPS.md: chủ đề thiếu (Java 21/25: virtual threads, structured concurrency, scoped values, records/sealed/pattern matching), topic mỏng (patterns 12 câu), lệch level, câu lỗi thời. Lấy mẫu 6 câu kiểm chuẩn mục 6 AGENTS.md. Mã mục: CJ.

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
- Đã viết báo cáo tại docs/drafts/plan-v5/audit-content-java.md (mới tạo, không đụng file khác).
- Đối chiếu 8 chủ sở hữu (primer/core/collections/modern/kotlin/concurrency/jvm/patterns): 645 câu hỏi, quiz 25–155/topic, bài học 0–50/topic. So với docs/market-jd-trends.md và docs/CONTENT-GAPS.md.
- Lấy mẫu 6 câu (primer-001, core-001, modern-004, concurrency-007, jvm-002, patterns-001): đủ tiêu chí mục 6 AGENTS.md (Tóm tắt, ###, ví dụ đời thực có số liệu, trả lời mẫu, > Senior tip, >1500 ký tự).
- Lỗi nghiêm trọng CJ-01: 3 câu gán nhãn sai "Java 25 LTS" (modern-089, modern-091, jvm-076) — Java 25 không phải LTS (LTS: 21, 27). Các lỗ hổng khác: patterns chỉ 12 câu (CJ-02), lệch level trong topic (CJ-03), bài học thiếu primer/kotlin (CJ-04), seen chỉ 3/645 (CJ-05), 0 câu tiếng Anh (CJ-06), refs kotlin/primer = 0 (CJ-07), đề xuất mở rộng mẫu kiểm chuẩn (CJ-08).
- Quiz không phải lỗ hổng: 694 quiz các chủ sở hữu đều có level; điểm mạnh là coverage Java 21/25 tốt (virtual thread 92, record 156, sealed 41…).
- node scripts/validate.js → OK. node scripts/check-owned.js → OK. Không commit, không git stash/checkout/reset, không mở trình duyệt.Reviewed-by: verify-only (code/UI task)
