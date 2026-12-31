# T4802 — Màn chơi thật: schema steps, check-steps.js, renderer

Status: DONE
Agent: kilo
After: T4798
Owns: `scripts/check-steps.js`, `js/data/steps-core.js`, `scripts/validate.js`, `js/core/data-manifest.js`, `js/views/play.js`, `scripts/test-play.js`, `AGENTS.md`

Thuộc dự án "Học như chơi game" (người dùng duyệt 31/12/2026: "làm hết đi", "chia task làm dần").

- Spec: `docs/superpowers/specs/2026-12-31-game-learning-design.md`
- Plan: `docs/superpowers/plans/2026-12-31-game-learning.md` — **Task 12** (đọc đủ Global Constraints, Review Focus và Interfaces của task này).

Nghiệm thu: các bước kiểm tra ghi trong Task 12 của plan; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-budget.js` không lỗi.

## Notes
- 2026-12-31 integrator: chuyển từ claude sang agent free (người dùng: "claude giữ token"). Đọc kỹ plan Task tương ứng + spec; App.game và view play đã có (6e9ddd05). Không mở trình duyệt; integrator kiểm UI sau.
Reviewed-by: verify-only (code/UI task)
- 2026-12-31 integrator: đổi thứ tự cho nội dung step chạy sớm: T4802 chỉ cần T4798 (đã xong), T4801 chạy sau T4802 (cùng sửa play.js). Bổ sung yêu cầu: (1) đăng ký sẵn group `st:steps-<track>.js` cho các track core, collections, concurrency, jvm, modern, spring, jpa, db, microservices, testing, security, api, ai, sql, patterns; file chưa tồn tại thì manifest, validate, check-budget và play.js đều **bỏ qua êm** (không lỗi, không cảnh báo đỏ), để task nội dung chỉ cần tạo file `js/data/steps-<track>.js` mà không phải sửa data-manifest.js; (2) thêm dòng `#/play[/map]` vào bảng route ở AGENTS.md mục 1 cùng lúc viết mục 19.
