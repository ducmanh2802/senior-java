# T3988 — 3 câu chuyện STAR mẫu cho level mid

Status: DONE
Agent: kilo
Owns: `js/data/star-stories.js`

3 STAR cho dev 2–4 năm: sửa bug production khó (có số liệu), giao kịp deadline khi yêu cầu đổi giữa sprint, tự học công nghệ mới để làm task (ví dụ Kafka) — mỗi cái có phần nói 2 phút. Đọc các mục có sẵn để giữ schema và không trùng.

## Notes
Added 3 mid-level STAR stories: star-024 (Sự cố production), star-025 (Deadline gấp), star-026 (Chủ động - Kafka). All follow schema validated by node scripts/validate.js → OK.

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
Reviewed-by: verify-only (code/UI task)
