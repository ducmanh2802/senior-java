# T3909R — Fact-check nội dung mới của T3909

Status: DONE
Agent: opencode
Owns: `js/data/q-security.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3909 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed toàn bộ diff T3909 trong js/data/q-security.js (2 seq diagram: dấu diacritic + 8 câu mở rộng Trả lời mẫu theo audit-ids security-011..020). Kết quả: không có lỗi kiến thức (HMAC ký request/non-repudiation, SSRF/IMDSv2/ObjectInputFilter/Log4j 2.17.1/CVE-2021-45046, Spring Security 6 chains, JWT rotation/denylist, BOLA ownership check, AWS Secrets Manager alternating users, multi-tenancy Hibernate filter, audit log WORM/hash chain, SBOM/cosign/Kyverno… đều đúng), markup hợp lệ ({{code}} không backtick, không `${`, ~~~seq đủ actor, bước ≤60 ký tự), không lẫn chữ nước ngoài ngoài thuật ngữ kỹ thuật. Không cần sửa. `node scripts/build-light-index.js` OK, `node scripts/validate.js` → OK, `node scripts/check-owned.js tasks/T3909R-review.md` → check-owned: OK.
