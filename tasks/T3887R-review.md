# T3887R — Fact-check nội dung mới của T3887

Status: DONE
Agent: opencode
Owns: `js/data/q-soft.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3887 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã review 10 câu mới của T3887 (`behavioral-125` → `behavioral-134`) trong `js/data/q-soft.js`. Lỗi đã sửa theo từng id:

- `behavioral-129`: "sifiée" (từ Pháp lẫn) → "điểm quý"; "knowledge (kiến thức)" → "kiến thức"; "bản án khẩn cấp" → "đang bận một việc khẩn cấp".
- `behavioral-130`: ví dụ 16 điểm / velocity 8 điểm/sprint = 2 sprint; đã nêu rõ sprint 2 tuần → 4 tuần + buffer 20% = 4,8 tuần (trước là "hai tuần rưỡi" — sai số học).
- `behavioral-131`: "đoiscope" → "thay đổi scope"; "gia hạn hạn hạn" → "gia hạn thời hạn"; ví dụ "còn hai tuần làm" → "đã làm một tuần, còn ba tuần công việc, tổng bốn tuần".
- `behavioral-132`: ví dụ API thanh toán bị lẫn với câu "phần giao diện" đã sửa thành "thiết kế API này phản hồi nhanh hơn" (2 chỗ: kỹ thuật 1 và trả lời mẫu).
- `behavioral-133`: "discut (thảo luận)" → "thảo luận".
- `behavioral-134`: "miligiaws" → "miligiây" (3 chỗ).

Không sửa nội dung khác, không thêm/xoá mục. Các câu 125–128, 129 (phần còn lại), 130 (phần còn lại), 131 (phần còn lại) không có lỗi kiến thức/markup.

- `node scripts/validate.js` → OK — không có lỗi.
- `node scripts/check-owned.js tasks/T3887R-review.md` → check-owned: OK (js/data/q-soft.js)
- Không commit, không branch, không sửa file ngoài phần sở hữu.
