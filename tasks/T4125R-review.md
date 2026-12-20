# T4125R — Fact-check nội dung mới của T4125

Status: DONE
Agent: opencode
Owns: `js/data/q-devops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4125 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed nội dung mới T4125 trong js/data/q-devops.js: devops-299 (rolling update 502/503, preStop/graceful/terminationGracePeriodSeconds, ALB deregistration), devops-300 (canary L7 weight vs DNS, TTL/connection reuse, tự rollback), devops-301 (rotate secret AWS Secrets Manager + ESO, subPath, dual credential, revoke).
Không tìm thấy lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), không lỗi markup (không backtick, không ${, ~~~seq/~~~flow hợp lệ), không chữ nước ngoài lẫn vào ngoài thuật ngữ kỹ thuật. Không sửa nội dung, không thêm/xoá mục.
node scripts/build-light-index.js → OK. node scripts/validate.js → OK — không có lỗi. node scripts/check-owned.js → OK.