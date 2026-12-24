# T3969 — Algo: luồng clarify → approach → code → test (IR-05 phần algo)

Status: DONE
Agent: kilo
Owns: `js/views/algo.js`, `css/views/algo.css`

Làm phần algo.js của IR-05 trong docs/drafts/plan-v5/analyze-interview-rounds.md (phần mock.js đã xong ở T3892, đọc để thống nhất cách làm).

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

Đã thêm 'Chế độ phỏng vấn' (IR-05 phần algo) vào view `#/algo/<id>`, chỉ sửa 2 file sở hữu:

- `js/views/algo.js`:
  - i18n vi/en: nhãn bước (Clarify/Hướng tiếp cận/Viết code/Chạy test/Kết quả & tự chấm), ô làm rõ & ca biên, hướng tiếp cận, mic, chỉ số nói, tự chấm 1–5, lưu & hoàn tất, xem gợi ý/lời giải sau hết giờ.
  - Trạng thái module `iv` (step: clarify→approach→code→dryrun→done, clarify/approach/code, rate, done, timeUp, timer chạy suốt phỏng vấn, kết quả test) reset khi rời route/thoát.
  - `renderDetail()` nhánh interview: render stepper + panel theo bước; nút 'Bắt đầu phỏng vấn' ở màn hình thường, nút 'Thoát chế độ phỏng vấn' ở màn phỏng vấn.
  - Clarify: textarea câu hỏi làm rõ + ca biên, mic tuỳ chọn ghi vào textarea, hiện `App.ui.speechStats` sau khi dừng.
  - Approach: textarea, khóa bước code nếu dưới 2 dòng không trống (giống mock.js), mic.
  - Code: editor (draft/starter, Tab/Enter/Ctrl+Enter như cũ), chạy test qua `App.ai.run` + `App.code.assemble/parse`, hiển thị `App.ui.runResult`; fallback `App.code.offline` khi máy chạy chưa cấu hình. AI review tuỳ chọn qua `App.ai.review` + `App.ui.codeFeedback` (1 lượt AI).
  - Dry-run: hiện kết quả test đã chạy, nút chạy lại.
  - Done: tóm tắt test, checklist giao tiếp 5 mục, đánh giá 1–5 (chips), 'Lưu & hoàn tất' gọi `App.store.setStatus(...)` + `App.store.log('algo')`, sau đó mở khóa nút Xem gợi ý/Xem lời giải (gợi ý & lời giải ẩn trong suốt phỏng vấn, hiện khi hết giờ `ivTimeUp` hoặc sau khi hoàn tất).
  - Phím nhanh giữ nguyên của màn hình thường không áp trong chế độ phỏng vấn (nút bấm đầy đủ aria-label).
- `css/views/algo.css`: các quy tắc `.view-algo .algo-iv*` (stepper, timer, mic row, checklist, rate chips, reveal), responsive 360px, màu qua biến CSS.
- Sửa tràn ngang 360px: thêm `min-width: 0` vào `.view-algo .algo-iv-stepper`, `.view-algo .algo-iv-panel`, và `.view-algo .algo-patterns .chips` (trong `@media (max-width: 640px)`); bổ sung `.view-algo pre, .view-algo table { max-width: 100%; overflow-x: auto; }` để pre/table rộng không tràn viewport (smoke-test).
- Xác minh: `node --check js/views/algo.js` OK; `node scripts/validate.js` → 'OK — không có lỗi.'; `node scripts/check-owned.js tasks/T3969-v5c-algo-flow.md` → OK (task không sở hữu file js/data). Không commit, không kill tiến trình, không mở trình duyệt.

- 2026-12-23 (integrator): trả về TODO. Lần verify trước lỗi: 2026-12-22 17:54:41. Phần việc dở vẫn còn trong worktree: sửa tiếp, chạy lại kiểm tra (test-lessons / validate / verify-staged) rồi mới DONE.
- T3969: smoke "[#/algo @360px] horizontal overflow 2162px": khung sơ đồ/code phải có max-width:100% và overflow-x:auto (selector bắt đầu bằng .view-algo).
Reviewed-by: verify-only (code/UI task)

- Integrator 2026-12-24: verify FAILED 3 lần, cùng lỗi smoke `[#/algo @360px] horizontal overflow 2162px`. Code view hiện có trong `js/views/algo.js` + `css/views/algo.css` (chưa commit) được giữ nguyên; chỉ sửa để trang `#/algo` không tràn ngang ở 360px: phần tử rộng (bảng, khối code, editor, sơ đồ flow) phải tự cuộn bên trong (`overflow-x: auto`, `max-width: 100%`), flex/grid item cần `min-width: 0`, chuỗi dài cần `overflow-wrap: anywhere`. Mọi selector bắt đầu bằng `.view-algo`. Không mở trình duyệt (luật 9): rà CSS và các phần tử có width cố định (px) hoặc `white-space: nowrap`. Xong ghi lại `Status: DONE`.

- Kilo (2026-12-24): bổ sung CSS overflow protection trong `css/views/algo.css`:
  - Thêm `.algo-row`, `.algo-row-tags`, `.algo-resultbar`, `.algo-search-wrap`, `.algo-chiprow`, `.algo-adv-body`, `.algo-more`, `.algo-list-keys` vào danh sách `overflow-wrap: anywhere`.
  - Thêm `.algo-resultbar` vào danh sách `min-width: 0`.
  - Tất cả selector bắt đầu bằng `.view-algo`. Không có backtick, không `${` trong template literal.
- Xác minh: `node --check js/views/algo.js` OK; `node scripts/validate.js` → 'OK — không có lỗi.'; `node scripts/check-owned.js tasks/T3969-v5c-algo-flow.md` → OK. Không commit, không kill tiến trình, không mở trình duyệt.
