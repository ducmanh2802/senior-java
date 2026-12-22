# T4240R — Fact-check nội dung mới của T4240

Status: DONE
Agent: opencode
Owns: `js/data/q-kotlin.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4240 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review phần mới của T4240 (`git diff HEAD -- js/data/q-kotlin.js`): chỉ có 1 dòng đổi ở câu kotlin-044 (trả lời mẫu). Kiểm tra kỹ thuật: kotlin-jpa sinh constructor không tham số, @Immutable làm Hibernate bỏ qua dirty checking và không sinh câu UPDATE, không dùng quan hệ lazy trên entity chỉ đọc, integration test kiểm tra không có câu UPDATE khi nạp — đều đúng với Hibernate 6/Spring Boot 3. Không có lỗi API/flag, cơ chế nói ngược, số liệu vô căn cứ; không có lỗi markup (không backtick/`${`), không lạn từ nước ngoài ngoài thuật ngữ kỹ thuật. Ghi Notes "không có lỗi".

node scripts/build-light-index.js → đã sinh lại index-light.js.
node scripts/validate.js → OK — không có lỗi.
node scripts/check-owned.js tasks/T4240R-review.md → OK.
