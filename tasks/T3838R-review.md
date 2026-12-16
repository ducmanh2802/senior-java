# T3838R — Fact-check nội dung mới của T3838

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3838 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed new content of `js/data/q-concurrency-jvm.js` vs HEAD (git diff = 1 line changed: `jvm-037` "Trả lời mẫu khi phỏng vấn" safepoint/TTSP paragraph).
Kiểm tra từng phát biểu kỹ thuật: Safepoint dừng mọi thread để làm GC/deopt/class redefinition (đúng); TTSP = thời gian từ yêu cầu dừng đến thread cuối cùng dừng (đúng); counted loop có thể bị C2 bỏ safepoint poll trong thân vòng → thread không dừng đúng lúc → TTSP tăng (đúng); cờ `-Xlog:safepoint` dùng để quan sát TTSP (đúng); `-XX:+UseCountedLoopSafepoints` thêm poll vào counted loop, giảm TTSP (đúng); TTSP lớn hay bị nhầm với GC pause (đúng).
Markup: không có backtick, không `${`, dùng `{{code}}` đúng, không có ký tự Trung/Nhật/Hàn.
Không có lỗi kiến thức, không chỉnh văn phong/độ dài/bố cục, không thêm nội dung.
`node scripts/validate.js` → OK — không có lỗi.
