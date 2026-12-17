# T3971 — Dùng App.t cho chuỗi cứng ở các màn học chính (UX-17)

Status: DONE
Agent: kilo
Owns: `js/views/bank.js`, `js/views/learn.js`

Làm phần free-agent của UX-17 trong docs/drafts/plan-v5/analyze-ux-flow.md cho bank.js và learn.js: thay chuỗi tiếng Việt cứng bằng App.t với khoá đã có; khoá chưa có thì ghi Notes, không sửa js/i18n.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ.**
- Chỉ sửa file trong Owns. Cần đổi file khác (core, index.html, base.css, data-manifest) thì ghi đề xuất vào Notes, không tự sửa.
- File data: chỉ THÊM, không sửa/xoá mục có sẵn. Không backtick, không `${` trong template literal.
- Kiến thức phải đúng (Java 17/21/25, Spring Boot 3.x/4.x). Không chắc thì viết ở mức nguyên lý.
- KHÔNG commit, không git stash/checkout/reset.

## Nghiệm thu
`node --check` file sở hữu; `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/<file này>` → OK. Không mở trình duyệt. Escape dữ liệu bằng App.esc. KHÔNG commit.
Xong: `Status: DONE`, Notes ghi đã đổi gì (hàm/dòng) để integrator test UI.

## Notes

Đã thay chuỗi tiếng Việt cứng bằng `App.t` với khoá đã có trong `js/views/bank.js` (không sửa js/i18n, không thêm khoá mới):

- `headHtml()`: `ôn lại:` → `App.t('bank.dueLabel') + ' '` (bank.js:318)
- `answerHtml()`: msg ẩn đáp án → `esc(App.t('bank.hiddenAnswerMsg'))` (bank.js:359)
- `listHtml()`: `Xem thêm (` → `App.t('bank.moreBtn')` (bank.js:529)
- `rebuildUI()`: `<h1>` → `esc(App.t('bank.title'))`; subtitle → `esc(App.t('bank.subtitle'))`; đếm → `App.t('bank.countDisplay', {n})`; nút `Mở tất cả` → `App.t('bank.expandAll')` (bank.js:618-622)
- `syncExpandButtons()`: `Mở tất cả`/`Thu gọn tất cả` → `App.t('bank.expandAll')`/`App.t('bank.collapseAll')` (bank.js:654)
- `render()`: `<h1>` → `esc(App.t('bank.title'))`; subtitle → `esc(App.t('bank.subtitle'))`; đếm → `App.t('bank.countDisplay', {n})`; nút → `App.t('bank.expandAll')` (bank.js:1124-1128)

`js/views/learn.js`: đã dùng `App.t` cho mọi chuỗi có khoá; không cần sửa code.

Chưa có khoá i18n (để nguyên cứng, ghi để integrator bổ sung vào i18n block của view rồi dùng `App.t`):
- bank.js: `bank.filterBadge`='đang lọc'; `bank.clearFilters`='Xoá bộ lọc'; `bank.loadError`='Không tải được câu hỏi.'; `bank.resumeTitle`='Tiếp tục đọc' / `bank.resumeHint`='bạn đang dở câu hỏi trước đó.'; `bank.resumeOpen`='Mở lại' / `bank.resumeDismiss`='Ẩn'; `bank.expandTitle`='Phím tắt: E'; `bank.kbdHint`='Phím tắt: <kbd>/</kbd> tìm kiếm · <kbd>E</kbd> mở/thu gọn tất cả · <kbd>F</kbd> bộ lọc'; thêm: `bank.qLoading`='Đang tải câu hỏi…', `bank.tocAria`='Mục lục đáp án', `bank.tocTitle`='Mục lục', `bank.answerExpand`='Mở rộng đáp án', `bank.answerCollapse`='Thu gọn đáp án', `bank.reportBtn`='🚩 Báo sai', `bank.fullTextOn`/`bank.fullTextOff`, `bank.searchHint`, `bank.filterToggle`='Bộ lọc ▲/▼'.
- learn.js: `learn.reportBtn`='🚩 Báo sai' (learn.js:345); `learn.hintN`='Gợi ý {n}:' (learn.js:555).

Xác thực: `node --check` cả 2 file OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js` → không có file data sở hữu nên không lỗi.
Reviewed-by: verify-only (code/UI task)
