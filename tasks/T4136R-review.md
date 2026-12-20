# T4136R — Fact-check nội dung mới của T4136

Status: DONE
Agent: opencode
Owns: `js/data/sd-problems.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4136 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

sd-040 (BNPL): sửa chữ ngoại lai "thẻ crédito quốc tế" → "thẻ tín dụng quốc tế" (crédito là từ Tây Ban Nha/Bồ Đào Nhạ). Kiểm tra kỹ thuật các mục prompt/phases/rubric/reference/followups/related: nội dung tự nhất quán (grace period 3 ngày, lãi phạt 0,05%/ngày, đối soát T+1, lưu 7 năm), các id related (sd-137, sd-060, design-107) đều tồn tại thực. Không có lỗi API/cơ chế/số liệu.
sd-041 (eKYC): không lỗi kỹ thuật, markup, hoặc chữ nước ngoài; các id related (sd-137, sd-060, scenario-083) đều tồn tại thực.
Không sửa nội dung đã có ở HEAD (ví dụ dòng "số thẻ crédito" cũ ở khác file không nằm trong quyền sở hữu task này).
node scripts/build-light-index.js → đã ghi lại index-light.js. node scripts/validate.js → OK. node scripts/check-owned.js → OK.
