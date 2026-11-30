# T2991R — Fact-check nội dung mới của T2991

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2991 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- architecture-090: Sửa "Số liệu để quyết định" — đổi ngưỡng tuyệt đối (< 15 phút, < 1/tháng) thành tham khảo "(tham khảo: < 15 phút thường không cần tách)", "(tham khảo: < 1/tháng thường chấp nhận được)" vì là số liệu vô căn cứ khi đưa ra như quy tắc chung.
- architecture-091: Sửa "Số liệu cần đo" — đổi "target 99.9%" thành "(tham khảo: ≥ 99.9%)" vì ngưỡng parity không phải quy tắc chung.
- architecture-092: Không có lỗi kỹ thuật, markup, hay từ lẫn ngôn ngữ.
- validate.js: OK cho q-system-design.js (các lỗi khác là pre-existing ở file khác).
