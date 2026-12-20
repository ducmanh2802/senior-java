# T4175R — Fact-check nội dung mới của T4175

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4175 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức trong nội dung mới của T4175 (mô free) trên js/data/q-system-design.js — 2 chỗ sửa (q về import Excel và design-118 hóa đơn điện tử): chỉ chuyển chữ không dấu sang có dấu và sửa tiêu đề "### Tra loi mau khi phỏng vien" sang "### Trả lời mẫu khi phỏng vấn". Kiểm tra: kỹ thuật đúng (streaming reader + checkpoint + upsert; outbox + Idempotency-Key = số hóa đơn + sandbox + đối soát), không backtick/`${` trong template literal, không API bịa, thuật ngữ kỹ thuật giữ nguyên tiếng Anh. `node scripts/build-light-index.js` đã chạy (index-light.js mới), `node scripts/validate.js`: không lỗi trong js/data/q-system-design.js, `node scripts/check-owned.js tasks/T4175R-review.md`: OK. Lỗi còn lại của validate.js (lessons-jvm.js lesson-jvm-052) là file khác, không do task này sở hữu.
