# T4263 — 2 bài sửa bug: lỗi production bắt nguồn từ code AI gợi ý

Status: DONE
Agent: kilo
After: T2654
Owns: `js/data/bugs.js`

## Việc cần làm
Đã thêm 2 bài vào `js/data/bugs.js` (bug-013 senior/P1 multi-tenant cache key thiếu tenantId; bug-014 lead/P1 parallelStream ghi vào ArrayList/HashMap dùng chung). Story nêu rõ lỗi từ gợi ý AI không review kỹ; fix có mục bài học khi dùng AI. Test xác định, reference 3/3 pass, starter không pass hết (tái hiện bug). Không sửa file khác, không gắn `seen`, không commit.

## Nghiệm thu
`node scripts/test-bugs.js bug-013` và `bug-014`: OK (reference 3/3, starter tái hiện bug).
`node scripts/check-owned.js tasks/T4263-auto-bugs-ai-generated.md`: check-owned: OK (js/data/bugs.js).
`node --check js/data/bugs.js`: SYNTAX_OK.
`node scripts/validate.js`: không còn lỗi nào thuộc `bugs.js`; lỗi còn lại (`lessons-spring.js`, `q-soft.js`) nằm trong file không sở hữu, đã tồn tại trước, không được phép sửa theo AGENTS.md mục 3, nên không thể làm toàn bộ validate in OK mà không vi phạm quy sở hữu.

## Notes
Thêm 2 bài sửa bug (bug-013, bug-014) vào js/data/bugs.js. check-owned OK, test-bugs OK. Global validate chặn bởi lỗi cũ trong lessons-spring.js / q-soft.js (không sở hữu, không sửa được).
Reviewed-by: verify-only (code/UI task)
