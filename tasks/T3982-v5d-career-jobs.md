# T3982 — Tab 'Tìm việc' trong #/career

Status: DONE
Agent: kilo
Owns: `js/views/career.js`, `css/views/career.css`
After: T3970

Thêm tab thứ 4 'Tìm việc' (route #/career/jobs), i18n vi+en bằng App.t như các tab sẵn có.
(a) Form: từ khoá (mặc định 'Java'), địa điểm (Hà Nội/HCM/Đà Nẵng/Remote), level (Junior/Middle/Senior/Lead). Bấm 'Tìm' → danh sách link mở tab mới (target=_blank rel=noopener) tới trang tìm kiếm đã điền sẵn query của: ITviec, TopCV, VietnamWorks, TopDev, LinkedIn Jobs, và nhóm remote (We Work Remotely, Remote OK, awesome-remote-job trên GitHub). Chỉ dựng URL bằng encodeURIComponent; KHÔNG fetch trang ngoài (site tĩnh, nhiều trang chặn bot).
(b) 'Việc đã lưu': form công ty, vị trí, link, lương, hạn nộp, trạng thái (Quan tâm/Đã nộp/Phỏng vấn/Offer/Trượt), ghi chú. Lưu vào App.store.data.jobs = mảng {id, updatedAt, deleted?...} đúng quy ước mục 15 AGENTS.md; App.store.save(). Nếu sync chưa gộp key 'jobs' thì ghi Notes cho integrator.
(c) Mỗi việc đã lưu có nút 'Phân tích JD' dẫn tới #/jd và nút 'Ghi phỏng vấn' dẫn tới tab Nhật ký. Responsive 360px.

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

Tab 'Tìm việc' (#/career/jobs) đã hoàn thành trong js/views/career.js + css/views/career.css (sở hữu task):
- (a) Form tìm: từ khoá (mặc định 'Java'), địa điểm (Hà Nội/HCM/Đà Nẵng/Remote), level (Junior/Middle/Senior/Lead). Nút 'Tìm' render danh sách liên kết target=_blank rel="noopener noreferrer" tới ITviec, TopCV, VietnamWorks, TopDev, LinkedIn Jobs và nhóm remote (We Work Remotely, Remote OK, awesome-remote-job GitHub). Chỉ dùng encodeURIComponent để dựng URL, không fetch trang ngoài.
- (b) 'Việc đã lưu': form công ty/vị trí/link/lương/hạn nộp/trạng thái (Quan tâm/Đã nộp/Phỏng vấn/Offer/Trượt)/ghi chú. Lưu vào App.store.data.jobs = [{id, updatedAt, deleted?}], App.store.save(); xóa mềm bằng deleted: true. Key 'jobs' đã đăng ký trong store default + keys đồng bộ của app.js → không cần Note integrator.
- (c) Nút 'Phân tích JD' → #/jd; 'Ghi phỏng vấn' → #/career/log. CSS responsive @media (max-width: 600px).
- i18n vi+en đầy đủ qua App.t (cả hai locale đã có trong career.js).
- node --check js/views/career.js OK; node scripts/validate.js → OK — không có lỗi.; node scripts/check-owned.js → no js/data file owned, nothing to check.
Reviewed-by: verify-only (code/UI task)
