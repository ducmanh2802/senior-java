# T4034R — Fact-check nội dung mới của T4034

Status: CANCELLED
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4034 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Duyệt 3 thay đổi của T4034 trong js/data/q-spring-data.js (git diff HEAD):
- db-039: xoá đoạn trùng cuối "Bước 5" (sao chép cuối "Bước 4", có typo "đối sát") — đúng, không lỗi kỹ thuật.
- db-042: `~~~` → `~~~text` cho khối ví dụ deadlock InnoDB — markup đúng, nội dung khớp mẫu deadlock tài liệu MySQL, không lỗi.
- db-048: bổ sung 4 refs (pg_stat_statements, auto_explain, RDS Performance Insights, pgMustard) — tất cả URL đã kiểm tra bằng `node scripts/check-links.mjs`, đều sống, không lỗi.

Không có lỗi kiến thức (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ) trong nội dung mới; không lẫn backtick, `${` hay chữ nước ngoài vào phần đã thêm. Không có lỗi cần sửa theo id.

check-owned: OK (js/data/q-spring-data.js). Lưu ý: validate.js toàn repo vẫn báo LỖI labs-thread-test.js (file của agent khác, chưa vào manifest, không thuộc task này) và Cảnh báo index cũ do dữ liệu agent khác — không tên file tôi sở hữu, không sửa.

Status: DONE

- 2026-12-18T18:31 pipeline-doctor: huỷ review treo (task gốc đã commit / Verify-failed / không còn), vì nó chặn commit của các task khác cùng file.
