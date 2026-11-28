# T2931R — Fact-check nội dung mới của T2931

Status: DONE
Agent: opencode
Owns: `js/data/q-soft.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2931 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review 3 mục mới (behavioral-090 Clean Architecture/over-engineering, behavioral-091 Strangler Fig/characterization test/feature flag, behavioral-092 peer code review/convention/regression) tại tail js/data/q-soft.js (lines 12410–12662). Không có lỗi kỹ thuật (API/flag bịa, cơ chế nói ngược, số liệu vô căn cứ), không lỗi markup (không backtick/`${` bên trong đáp án, dùng đúng `{{code}}`/`~~~java`/`~~~seq`), không chữ nước ngoài lạ. `node scripts/validate.js` không báo lỗi nào thuộc q-soft.js (lỗi q-frontend.js và index-light.js cũ là thuộc file khác, không do tác vụ này). Notes: không có lỗi.