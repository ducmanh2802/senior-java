# T3252R — Fact-check nội dung mới của T3252

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ccap-2.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3252 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Reviewed all 24 translated single-answer questions (qz-ccap-300, 301, 303, 305, 306, 308, 309, 311, 312, 314, 315, 316, 317, 319, 320, 321, 322, 323, 325, 326, 327, 328, 329, 331, 332). Multi-answer qz-ccap-302/304/307/310/313/318/324/330 and qz-ccap-333 already English at HEAD — untouched (rule: don't modify HEAD content). Technical content correct; no knowledge/API errors. English terms kept per AGENTS.md §5 (system prompt, soft constraint, etc.).
- Fixes applied:
  - qz-ccap-314: `taux sai phân biệt giới tính` (French "taux") → `tỷ lệ sai phân biệt giới tính`.
  - qz-ccap-328: `hộ Spielt (sandbox)` (German "Spielt") → `hộ cát (sandbox)` ×3 (lines 1847, 1849, 1850).
- `node --check js/data/quiz-ccap-2.js` → OK. `node scripts/validate.js` reports NO error for this file.
- BLOCKER (not mine, per AGENTS.md rule 3 cannot touch): `quiz-claude.js` and `quiz-ccdv-1.js` carry pre-existing uncommitted syntax errors in the shared worktree (HEAD versions are clean). These crash `node scripts/build-light-index.js` at `quiz-claude.js:1014`, so `index-light.js` cannot be regenerated and `validate.js` cannot reach OK. Flag for integrator to fix those two files, then re-run build-light-index + validate.
