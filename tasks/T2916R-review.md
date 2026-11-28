# T2916R — Fact-check nội dung mới của T2916

Status: DONE
Agent: opencode
Owns: `js/data/q-security.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2916 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
không có lỗi — Đã review 3 câu hỏi mới (security-094, security-095, security-096):
- security-094: RBAC vs ABAC cho maker-checker — Spring Security 6+ AuthorizationManager, hasRole(), SimpleGrantedAuthority, SoD, PCI-DSS/Basel, OPA — tất cả đúng kỹ thuật.
- security-095: Bảo vệ PII — JPA AttributeConverter AES-256-GCM, random IV (IND-CPA), KMS/Vault key rotation, blind index (HMAC), GDPR/PDPA data minimization, log masking — tất cả đúng.
- security-096: Xử lý API key leak — revoke first principle, GitHub secret scanning bots, rotate/audit/clean history/notify, gitleaks/trufflehog/Push Protection, Vault dynamic secrets, AWS STS, git filter-repo/BFG — tất cả đúng.
Markup tuân thủ: không backtick, \${ escaped, {{code}}, ~~~lang, ###, tables, > notes, - lists. Validate không báo lỗi cho q-security.js.
