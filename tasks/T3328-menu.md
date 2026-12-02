# T3328 — Gộp menu 28 → ~16 mục, roadmap thành tab của path

Status: DONE
Agent: claude
Owns: `index.html`, `js/core/i18n.js`, `js/views/path.js`, `css/views/path.css`, `js/views/roadmap.js`, `css/views/roadmap.css`, `js/views/labs.js`, `js/views/mock.js`, `js/views/exam.js`, `css/base.css`

Từ docs/AUDIT.md: mục 15, 20, 24 (roadmap/interview min-width ở 360px)

## Notes

- Menu 29 → 17 mục hiển thị (+ Tổng quan; "Học đầu tư" admin-only vẫn ẩn/hiện như cũ). Học: Kiểm tra năng lực, Lộ trình học, Bài học, Ngân hàng câu hỏi, Ôn tập hôm nay · Luyện: Trắc nghiệm, Thuật toán, Debug & sửa bug, System Design, Dự án · Phỏng vấn: Phỏng vấn thử, Theo công ty · Chứng chỉ: Thi thử, TOEIC · Sự nghiệp: Việc làm, STAR/CV, Freelance.
- Gộp ở mức nav: mục gộp là `div.nav-item` = link chính + `div.nav-sub` (chip nhỏ) tới các route còn lại (roadmap, bugs, sdlc, interview, speak, ckad, aws, toeic, news, freelance). Sub-link giữ `data-route` + `<small hidden>` nên app.js vẫn gắn `.active`/`aria-current` và #secbar vẫn đúng; base.css tô sáng cả link chính qua `.nav-item:has(.nav-sub a.active)`. Không sửa app.js; mọi route cũ giữ nguyên.
- Pricing rời menu, sang footer (link có `data-route="pricing"` để smoke.mjs vẫn quét); #/account vẫn có nút tới #/pricing.
- Tab bar trong view (`.view-tabs`, base.css): path|roadmap (Lộ trình chặng / Kế hoạch 26 tuần, hiện ở cả 2 view), labs → bugs, mock → interview, speak (landing "Phỏng vấn thử" là #/mock vì interview.js không thuộc task), exam → ckad, aws (chỉ ở trang chọn đề). Nhãn dùng khoá `nav.*` (vi+en): thêm `nav.debug/project/toeicAll/freelanceAll`, `nav.sub.*`, `footer.pricing`; đổi `nav.flash`, `navd.path/mock/exam/jobs`.
- #24: roadmap.css — wrapper bảng `max-width:100%`, card `min-width:0`, ≤480px bảng thu `min-width:420px`. interview.css:186 (`min-width:430px`) đã nằm trong `.iv-jd-table-wrap { overflow-x:auto }` — không thuộc quyền, chỉ cần xác nhận khi test UI 360px.
- Đề xuất cho owner khác: thêm cùng `.view-tabs` vào bugs.js (labs|bugs), interview.js + speak.js (mock|interview|speak), ckad.js + aws.js (exam|ckad|aws), projects.js + sdlc.js, toeiclr.js + toeic.js, jobs.js + news.js, upwork.js + freelance.js. app.js `SECTION` chưa có `certGroup` nên trang Chứng chỉ không có secbar/màu nhóm (có từ trước). AUDIT mục 3 đề xuất redirect #/roadmap → #/path/plan: chưa làm (cần app.js); hiện roadmap là tab liên kết.
- **Redo after loss**: phần lớn thay đổi bị mất trước khi commit; base.css + mock.js được khôi phục, phần còn lại làm lại: index.html (nav 5 nhóm, 17 mục + pricing ở footer, giữ thứ tự nhóm như HEAD: Học · Luyện · Chứng chỉ · Phỏng vấn · Sự nghiệp), i18n.js (vi+en), path.js + roadmap.js (PLAN_TABS), labs.js (DEBUG_TABS), exam.js (CERT_TABS, chỉ trang chọn đề), roadmap.css (#24). Kiểm tra lại: 31 route `href="#/…"` của HEAD đều còn, không mất `data-route`, 17 mục hiển thị, mọi khoá `data-i18n*` có vi+en; browser-shim render path/roadmap/labs/exam/mock (vi+en) mỗi view đúng 1 tab active, không undefined/NaN; validate.js chỉ còn lỗi `index-light.js` cũ có sẵn.
- Kiểm tra: `node --check` các file JS; script tạm parse nav (29 route cũ đều còn tới được, không mất `data-route` nào, mọi khoá `data-i18n` có vi+en) + render bằng browser-shim path/roadmap/labs/mock/exam (vi/en: tab bar đúng, có active, không undefined/NaN). `validate.js` chỉ còn lỗi `index-light.js` cũ có sẵn (dữ liệu của agent khác, không thuộc task).
