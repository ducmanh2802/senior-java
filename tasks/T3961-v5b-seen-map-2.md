# T3961 — Đối chiếu review phỏng vấn thật → câu hỏi, 20 bài tiếp (IR-15 phần 2)

Status: DONE
Agent: kilo
Owns: `docs/drafts/plan-v5/seen-map-2.md`

Như T3891 (đọc seen-map-1.md để biết đã làm bài nào), làm 20 bài review tiếp theo trong kho (xem IR-15 trong docs/drafts/plan-v5/analyze-interview-rounds.md). Cùng định dạng bảng. CHỈ ghi khi có url nguồn thật. Không sửa file data.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ.**
- Chỉ sửa file trong Owns. Cần đổi file khác (core, index.html, base.css, data-manifest) thì ghi đề xuất vào Notes, không tự sửa.
- File data: chỉ THÊM, không sửa/xoá mục có sẵn. Không backtick, không `${` trong template literal.
- Kiến thức phải đúng (Java 17/21/25, Spring Boot 3.x/4.x). Không chắc thì viết ở mức nguyên lý.
- KHÔNG commit, không git stash/checkout/reset.

## Nghiệm thu
Chỉ ĐỌC code/data, chỉ GHI file trong Owns. KHÔNG commit.
Xong: Status: DONE.

## Notes

- Đã làm: docs/drafts/plan-v5/seen-map-2.md, phủ #21–#40 (20 bài), có bảng chi tiết, bảng id đề xuất gắn seen, ghi chú bài chưa khớp.
- check-owned: OK (task không sở hữu js/data, không có file nào để kiểm).
- verify-staged.sh HEAD: OK (content-only). validate trên working tree đỏ do q-banking.js syntax error của agent khác, không thuộc phạm vi task; validate HEAD + file này OK.
- Không commit, không stash/checkout/reset, không sửa file ngoài Owns.
Reviewed-by: verify-only (code/UI task)
