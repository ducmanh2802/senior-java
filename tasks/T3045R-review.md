# T3045R — Fact-check nội dung mới của T3045

Status: DONE
Agent: opencode
Owns: `js/data/lessons-banking.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3045 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review toàn bộ nội dung mới của T3045 trong `js/data/lessons-banking.js` (xem `git diff HEAD`). Các thêm mới bao gồm các sơ đồ `~~~flow` và `~~~seq` minh hoạ cho:
- lesson-banking-005: máy trạng thái chuyển khoản (PENDING/TIMEOUT/SUCCESS/FAILED/NEEDS_INQUIRY)
- lesson-banking-006: race condition hai thread đọc-ghi spent (sequence diagram)
- lesson-banking-008: vòng lặp chunk EOD (commit trước, checkpoint sau)
- lesson-banking-011: vòng đời giao dịch thẻ (AUTHORIZED→CAPTURED→SETTLED→REFUNDED/CHARGED_BACK, EXPIRED)
- lesson-banking-012: luồng 6 bước eKYC và máy trạng thái OnboardingFlow (NEW/DOC_OK/SELFIE_OK/DONE/FAILED)
- lesson-banking-013: chính sách quyết định từ điểm rủi ro (ALLOW/CHALLENGE/BLOCK)
- lesson-banking-014: xử lý timeout gọi core (tra cứu trạng thái trước khi quyết định)

Tất cả sơ đồ đúng kỹ thuật, đúng cú pháp markup, không có lỗi API/flag bịa, mặc định sai, cơ chế ngược, số liệu vô căn cứ, lỗi markup, hay từ nước ngoài lẫn vào. Chạy `node scripts/validate.js` → OK, `node scripts/test-lessons.js` → 545/545 pass, `node scripts/build-light-index.js` → OK.
