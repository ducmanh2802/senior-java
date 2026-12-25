# T4636R — Fact-check nội dung mới của T4636

Status: DONE
Agent: opencode
Owns: `js/data/q-security.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4636 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed nội dung mới của T4636 trong js/data/q-security.js (security-165, security-166, security-167):
- security-165 RBAC vs ABAC maker-checker: đúng kỹ thuật (RBAC không ngăn auto-approve khi user trùng 2 vai trò; ABAC model subject/resource/action/env chuẩn; OPA + Spring AuthorizationManager hợp lệ).
- security-166 PII mã hoá 3 lớp: đúng (TDE không đủ vì DBA/credential vẫn đọc plaintext; application-level encryption + KMS + blind index/deterministic encryption + envelope encryption KEK/DEK + log masking bao gồm stack trace).
- security-167 API key rò rỉ GitHub: đúng (revoke ngay trước khi điều tra, audit log provider/CloudTrail, rotate qua secret manager + HikariCP refresh, gitleaks/trufflehog, pre-commit + GitHub push protection, backdoor audit).
Không có lỗi kiến thức (API/flag bịa, mặc định sai, cơ chế ngược, số liệu vô căn cứ), không lỗi markup (không backtick, không `${` trong template literal), không chữ nước ngoài lẫn ngoài thuật ngữ kỹ thuật.
`node --check js/data/q-security.js` → OK. `node scripts/validate.js` không báo lỗi trên file này (các LỖI còn lại: lessons-testing.js cú pháp, path.js, index-light stale do agent khác sửa đồng thời worktree, không phải task này sở hữu).
