# T4844R — Fact-check nội dung mới của T4844

Status: DONE
Agent: opencode
Owns: `js/data/quiz-sysadmin.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4844 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức. Đã rà toàn bộ 40 câu mới `qz-sysadmin-001`–`qz-sysadmin-040` (topic sysadmin):
đáp án đơn và `multi` ([0,2], [0,1], [0,2], [0,1], [0,2]) khớp nội dung; không API/flag bịa
(`systemctl enable --now`, `resize2fs`/`xfs_growfs`, Entra Connect, DKIM/DMARC, PTR/FCrDNS…); không
số liệu sai (/26 = 62 host, RAID 10 4×1TB = 2TB, 0755 = rwxr-xr-x); không cơ chế nói ngược; không
lỗi markup (không backtick/${ lạ, không bảng rác); không chữ Trung/Nhật/Hàn lẫn vào (0 ký tự CJK).
`node --check` OK, `node scripts/check-owned.js tasks/T4844R-review.md` → OK, và
`node scripts/validate.js` không có lỗi nào thuộc file tôi sở hữu. Lưu ý: lúc chạy repo-wide, validate
báo lỗi cú pháp trong `js/data/lessons-sysadmin.js` (không phải file tôi sở hữu, đang được agent khác
ghi dở) khiến validate tổng không đạt OK; `js/data/index-light.js` cũng tạm cũ vì lesson mới đó.
