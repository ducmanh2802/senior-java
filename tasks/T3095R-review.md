# T3095R — Fact-check nội dung mới của T3095

Status: DONE
Agent: opencode
Owns: `js/data/q-security.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3095 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức trong 3 câu MỚI của T3095 (security-112, security-113, security-114). Đã fact-check:
- security-112 (RBAC/ABAC/OPA): OPA là policy engine, policy viết bằng Rego, nhận JSON input → allow/deny + lý do; RBAC coarse-grained + ABAC fine-grained; Spring Security ACL có thật. Đúng.
- security-113 (envelope encryption/KMS/GDPR): DEK per-customer wrap bằng KEK trong KMS, AES-256-GCM; crypto-shredding = xóa DEK; audit giữ SHA-256; rotate KEK. Đúng.
- security-114 (secret leak/rotation): gitleaks/trufflehog, GitHub Secret Scanning + Push Protection, AWS Secrets Manager rotation qua Lambda, CloudTrail audit blast radius, rotate-trước-revoke. Đúng.
Không có backtick/`${` trap, không lẫn chữ nước ngoài, field đúng schema. `node --check js/data/q-security.js` OK; file q-security.js KHÔNG sinh lỗi nào trong validate.

Lưu ý (không sửa — ngoài phạm vi sở hữu): `node scripts/validate.js` hiện còn LỖI nhưng TẤT CẢ đều ở file task khác KHÔNG thuộc T3095R (q-devops.js lỗi cú pháp, q-concurrency-jvm.js refs/inline-code, lessons-devops.js + path.js + projects.js tham chiếu devops-*, index-light.js cũ). Theo luật 3 AGENTS.md, không tự sửa/không rebuild index-light.js. Cần task sở hữu các file đó xử lý để validate về OK.
