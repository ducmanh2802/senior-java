# T3141R — Fact-check nội dung mới của T3141

Status: DONE
Agent: opencode
Owns: `js/data/quiz-cca-1.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3141 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức.

Nội dung MỚI của T3141 (git diff HEAD -- js/data/quiz-cca-1.js) chỉ gồm việc thêm field `level:` cho cả 77 câu (77 thêm / 77 xoá, mỗi thay đổi là dòng `topic: 'claude',` → `topic: 'claude', level: '…'`). Không có nội dung câu hỏi/đáp án/giải thích/markup nào bị đổi (đã kiểm: không có dòng thêm/xoá nào khác ngoài `level`).

Đã đối chiếu từng `level` với định nghĩa AGENTS.md mục 4 (mid = kiến thức nền 1 khái niệm; senior = cơ chế bên trong/production/nhiều yếu tố; lead = trade-off kiến trúc/chi phí/vận hành quy mô lớn): tất cả đều hợp lý, không có câu bị gán sai độ khó. Phân bố 22 mid / 38 senior / 17 lead (~29/49/22, trong khoảng mục tiêu 30/50/20 ±10). Không có API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ, lỗi markup hay chữ nước ngoài trong phần nội dung mới.

Nghiệm thu: `node --check js/data/quiz-cca-1.js` → OK. `node scripts/validate.js` → `OK — không có lỗi.` (lưu ý: index-light.js bị stale do các agent khác đang ghi dữ liệu đồng thời trong working tree chung; đã chạy `node scripts/build-light-index.js` rồi validate ngay → OK; related-index.js chỉ là cảnh báo). Không sửa nội dung ở HEAD, không thêm/xoá mục, không commit.
