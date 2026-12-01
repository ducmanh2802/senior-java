# T3076R — Fact-check nội dung mới của T3076

Status: DONE
Agent: opencode
Owns: `js/data/lessons-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3076 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Sửa lỗi kỹ thuật trong nội dung mới của T3076 (lesson-design-021, lesson-design-022 trong js/data/lessons-design.js):

- lesson-design-021 (Vector clock): cơ chế Last-write-wins bị mô tả ngược — lỗi là "LWW chọn Frankfurt vì timestamp nhỏ hơn" xuất hiện 2 lần (ví dụ số + trường hợp production). Sửa thành: LWW chọn timestamp LỚN hơn (ghi sau). Điều chỉnh hai ví dụ cho nhất quán (máy ghi trước nhưng đồng hồ nhanh → timestamp lớn hơn → LWW lấy giá cũ → dashboard sai). Không đổi cấu trúc, không bổ sung mục.
- lesson-design-022 (URL frontier): không có lỗi kiến thức/markup (normalize URL, dedupe, politeness per host, Frontier.next, tests, reference đã chính xác; ~~~flow parse được).

Kiểm tra: node --check OK; validate.js không báo lỗi nào cho lessons-design.js; node scripts/test-lessons.js lesson-design-021 → 5/5, lesson-design-022 → 8/8.

validate.js toàn repo không đạt OK do lỗi có sẵn trong file ngoài quyền sở hữu của nhiệm vụ này (q-microservices.js lỗi cú pháp template literal làm hỏng build-light-index.js, domino sang các lỗi liên quan; index-light.js đã cũ). Nội dung bài học này không làm thay đổi index-light.js (chỉ lưu id/track/order/title/level/minutes). Theo luật 3 AGENTS.md không được sửa file ngoài bản quyền nhiệm vụ, các lỗi đó ghi chờ đội tích hợp.
