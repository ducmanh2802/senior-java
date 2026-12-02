# T3329 — Giảm dữ liệu tải theo route (mock/interview/jobs/legal/projects/learn)

Status: TODO
Agent: claude
Owns: `js/core/data-manifest.js`, `js/core/app.js`, `scripts/check-budget.js`, `docs/PERFORMANCE.md`, `js/views/legal.js`, `js/views/mock.js`, `js/views/interview.js`, `js/views/jobs.js`, `js/views/projects.js`, `scripts/build-light-index.js`, `js/data/index-light.js`

Từ docs/AUDIT.md mục 12.

## Notes

Ghi chú integrator 2026-12-02: lần chạy trước bị dừng giữa chừng, đã hoàn tác. Làm lại từ đầu theo docs/AUDIT.md mục 12: legal/about đếm từ light index; mock/interview/jobs chỉ tải file câu hỏi của topic đã chọn (thêm App.needTopics hoặc mở rộng App.need, giữ tương thích); projects và learn/path dùng light index, tải dữ liệu khi mở; hạ ngân sách trong check-budget.js; cập nhật docs/PERFORMANCE.md. Nghiệm thu: node --check, node scripts/check-budget.js (ghi trước/sau), script Node tạm với scripts/browser-shim.js render các route đã đổi, node scripts/validate.js OK. Không commit, không mở trình duyệt.
