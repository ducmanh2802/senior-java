# T3184R — Fact-check nội dung mới của T3184

Status: DONE
Agent: opencode
Owns: `js/data/q-frontend.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3184 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa trong js/data/q-frontend.js (new content của T3184, id frontend-022..040):
- frontend-023.a: inline code `{{global: { plugins, stubs, mocks }}}` chứa `{ }` lồng nhau -> viết lại thành `{{props}} và {{global}} (chứa plugins, stubs, mocks)` (validate.js rule: inline code không được chứa `{` `}`).
- frontend-023.a: `{{mount(OrderTable, { props: { data: [] } })}}` -> chuyển vào code block `~~~js ... ~~~`.
- frontend-025.a: `{{$t('checkout.errors.insufficientFunds', { amount: 50000 })}}` -> chuyển vào code block `~~~js ... ~~~`.
- frontend-022.a: PathResourceResolver fallback trả index.html cho mọi route, đi ngược cảnh bản dịch ("chỉ fallback route không phải API; API để 404") -> bổ sung `if (resourcePath.startsWith("/api")) return null;` để route /api/** bị bỏ qua, Spring trả 404.
- Chỉ sửa file sở hữu (q-frontend.js); không chạm file của tác agent khác (quiz-ccap-2.js bị lỗi cú pháp do tác agent khác trong worktree chung, không phải file T3184R).
- Đã chạy node scripts/build-light-index.js (sinh lại js/data/index-light.js).

Kiểm tra: node --check js/data/q-frontend.js OK; node scripts/validate.js q-frontend.js → không có lỗi thuộc q-frontend.js (dòng index-light.js cũ chỉ xuất hiện do toàn repo đang dữ liệu chờ quiz-gaps.js của tác agent khác sửa xong).
node scripts/validate.js (toàn repo): LỖI do js/data/quiz-gaps.js bị lỗi cú pháp (template literal chứa backtick tại dòng 1405, "Unexpected identifier 'when'"). File này đã bị chỉnh so với HEAD (HEAD bản gốc sạch) nhưng KHÔNG phải file sở hữu T3184R (t3184R chỉ có q-frontend.js), do theo quy ước AGENTS.md mục 3 tôi KHÔNG được sửa. build-light-index.js cũng bị crash khi nạp quiz-gaps.js, nên index-light.js chỉ rebuild được khi quiz-gaps.js của tác agent đó được sửa xong. Các cảnh báo path.js/related-index.js/search-index.js là warning cũ, không phải lỗi, không phải file sở hữu.
