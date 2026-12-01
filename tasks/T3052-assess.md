# T3052 — Bài test năng lực đầu vào → chọn công ty mục tiêu → lộ trình cá nhân (#/assess)

Status: DONE
Agent: claude
Owns: `js/views/assess.js`, `css/views/assess.css`, `js/data/assess.js`, `js/core/data-manifest.js`, `index.html`, `js/core/i18n.js`, `js/views/path.js`, `js/views/dashboard.js`, `scripts/validate.js`, `scripts/check-assess.js`, `docs/ASSESS.md`

Người dùng muốn: làm 1 bài test để biết năng lực trước khi học, sau đó chọn công ty và có lộ trình phù hợp.

## Notes

- Done (claude): #/assess = hồ sơ → test 28 câu (10 mảng, lấy từ App.quiz() bằng PRNG seed, hỗ trợ multi, timer không dừng, phím 1–9/Enter/→/←) → kết quả (điểm mảng, level, mạnh/yếu, xem lại từng câu + explain) → chọn công ty (focus × độ yếu) → lộ trình theo tuần từ window.PATH (Kahn theo requires, ưu tiên yếu × công ty, review/skip khi ≥80/≥90) → lưu App.store.data.assess. Banner ở #/path, card nhỏ ở dashboard. Config + ngưỡng: js/data/assess.js; quy tắc: docs/ASSESS.md.
- scripts/check-assess.js chạy riêng được và đã gắn vào scripts/validate.js (require + call).
- Kiểm tra: node --check mọi file JS; script Node tạm (browser-shim) chạy hết các bước, 27/27 assert (plan có tuần, đúng requires, không 'undefined'/'NaN'; path + dashboard render được) rồi đã xoá; check-assess OK; check-budget OK (route assess 742 KB). validate.js: không có lỗi mới; lỗi còn lại có sẵn từ file chưa commit của agent khác (q-system-design.js, lessons-jpa.js lỗi cú pháp → path.js/projects.js/lessons-architecture.js báo thiếu câu hỏi, index-light.js cũ).
- Giới hạn: câu quiz chưa có field level nên chưa trộn độ khó; path-13/14/15 (ai/claude/banking/autotest) không có mảng test → coi là 50 điểm; chỉ dùng lộ trình Java (không PATH_PLATFORM); dashboard dùng inline style layout cho card (không sở hữu dashboard.css).
