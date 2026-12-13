# T3617R — Fact-check nội dung mới của T3617

Status: DONE
Agent: opencode
Owns: `js/data/q-frontend.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3617 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

> Integrator (2026-12-14): frontend-009 Senior tip sau khi rà soát ghi "qua option model" — SAI: option {{model}} là API Vue 2, đã bị bỏ ở Vue 3. Sửa thành: mỗi {{v-model:ten}} ứng với prop {{ten}} và sự kiện {{update:ten}}; từ Vue 3.4 dùng {{defineModel('ten')}}. Đồng thời kiểm lại lý do T3617 xoá "modelModifiers": {{modelModifiers}} là prop CÓ THẬT ở Vue 3 (modifier tuỳ biến của v-model), không phải API bịa.
