# T3883 — Audit hiệu năng tải dữ liệu

Status: DONE
Agent: kilo
Owns: `docs/drafts/plan-v5/audit-tech-perf.md`

Đo dung lượng js/data (file lớn nhất, tổng theo nhóm nạp lười trong js/core/data-manifest.js), index-light.js, search-index.js, sw.js cache, docs/PERFORMANCE.md. Route nào tải bao nhiêu KB trên mobile. Đề xuất tách/nạp lười cụ thể. Mã mục: TP.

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
- Đã ghi báo cáo vào file sở hữu `docs/drafts/plan-v5/audit-tech-perf.md` (10 mục TP-01..TP-10, định dạng giống analyze-ux-flow.md, mã mục TP, Tiế Việt có dấu đầy đủ).
- Chỉ đọc code/data (check-budget.js, kích thước file qua node), không sửa file ngoài Owns. Các đề xuất sửa core/view/index.html ghi vào phần Ghi chú của báo cáo, không tự sửa.
- `node scripts/validate.js` → OK — không có lỗi. `node scripts/check-owned.js` → không có js/data file owned nên không có gì để kiểm tra.
- Số chính thức: tổng js/data ~65,8 MB raw / 146 file duy nhất; nhóm questions 26,7 MB, lessons 13,0 MB, quiz 8,2 MB; index-light.js 646 KB; search-index.js 797 KB; sw.js 3,5 KB; shell ~395 KB. #/dashboard tổng 1,27 MB (ngân sách 1,5 MB); chủ đề lớn nhất spring/jpa/db 3,54 MB (ngân sách 4 MB); lab lớn nhất 2,26 MB (ngân sách 2,5 MB).
Reviewed-by: verify-only (code/UI task)
