# T3847R — Fact-check nội dung mới của T3847

Status: DONE
Agent: opencode
Owns: `js/data/sd-problems.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3847 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi. Đã review toàn bộ nội dung mới của T3847 trong js/data/sd-problems.js (sd-116 BNPL retry auto-debit/cam kết/cơ cấu, sd-117 eKYC phiên bỏ dở/chống trùng): cơ chế (DPD đếm từ ngày sau hạn trong ân hạn, waterfall phí→lãi→gốc, phí một lần/kỳ, retry theo ngày lương, giới hạn 4 lần, partial unique index, version/khoản cleared, đối soát bank_ref), số liệu ước lượng và ví dụ số học đã kiểm chứng, markup `~~~seq`/`~~~sql`/`~~~text` hợp lệ, không backtick/`${` trong template literal, các id trong `related` tồn tại. Không sửa nội dung đã có ở HEAD (bao gồm thay đổi `{{Lua}}` của sd-006, không phải lỗi). `node scripts/validate.js` → OK, `check-owned` → OK.
