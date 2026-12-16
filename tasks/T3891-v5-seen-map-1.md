# T3891 — Đối chiếu bài review phỏng vấn thật → câu hỏi (IR-15 phần 1)

Status: DONE
Agent: kilo
Owns: `docs/drafts/plan-v5/seen-map-1.md`

Làm theo đề xuất IR-15 trong docs/drafts/plan-v5/analyze-interview-rounds.md, 20 bài đầu của kho review: với mỗi câu kỹ thuật trong bài, tìm id câu tương ứng trong ngân hàng. Ghi bảng: id câu | company | year | round | url nguồn | trích câu gốc. CHỈ ghi khi có url nguồn thật; integrator sẽ gắn `seen`. Không sửa file data.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ.**
- Chỉ sửa file trong Owns. Cần đổi file khác (core, index.html, base.css, data-manifest) thì ghi đề xuất vào Notes, không tự sửa.
- File data: chỉ THÊM, không sửa/xoá mục có sẵn. Không backtick, không `${` trong template literal.
- Kiến thức phải đúng (Java 17/21/25, Spring Boot 3.x/4.x). Không chắc thì viết ở mức nguyên lý.
- KHÔNG commit, không git stash/checkout/reset.

## Nghiệm thu
Chỉ ĐỌC code/data (dùng node -e, grep; không đọc nguyên file data lớn), chỉ GHI file trong Owns. KHÔNG commit.
Xong: `Status: DONE`.

## Notes

Đã tạo `docs/drafts/plan-v5/seen-map-1.md` với bảng đối chiếu 20 bài review đầu trong `docs/research/voz-interview-reviews.md` → câu hỏi ngân hàng `js/data/q-*.js`.
- Chỉ ghi dòng khi câu kỹ thuật có id câu khớp rõ trong ngân hàng và có URL nguồn thật (tất cả review #1-#20 có URL voz.vn thật).
- Không sửa file `js/data` (integrator sẽ gắn `seen` dựa trên bảng này).
- Id câu đề xuất gắn `seen`: collections-001, collections-003, sql-035, sql-038, sql-047, osnet-011, osnet-022, osnet-039, devops-008, security-001, security-003, api-003/006, api-013.
- Các review iOS/Frontend/Embedded (#3, #4, #5, #7, #8, #9, #10, #11, #13, #14, #16, #18) và câu Algorithm/SD/patterns không có câu khớp trong `q-*.js` → liệt kê trong phần Ghi chú, không gắn seen.
- Kiểm tra: `node scripts/check-owned.js tasks/T3891-v5-seen-map-1.md` → OK; `node scripts/validate.js` → OK — không có lỗi.
Reviewed-by: verify-only (code/UI task)
