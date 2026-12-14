# T3707 — 3 câu hỏi Senior Java (security) vào q-security.js

Status: DONE
Agent: kilo
Owns: `js/data/q-security.js`
After: T3615

Thêm 3 câu hỏi mới (topic security) vào js/data/q-security.js, id nối tiếp id lớn nhất (131): security-132 (lead), security-133 (senior), security-134 (senior). Các chủ đề của vòng 8 đã có trong file (security-094/095/096, 103-105, 112-114, 126-128) nên chọn góc chưa có: (132) RBAC+ABAC cho maker-checker kèm break-glass và SLA escalation khi checker không liên lạc được; (133) bảo vệ PII: mã hoá cột envelope encryption (DEK/KEK, KMS/Vault) + masking động theo vai trò + chỉ mục tra cứu deterministic/HMAC cho CCCD/SĐT; (134) xử lý API key lộ GitHub: thu hồi, đánh giá blast radius qua access log/CloudTrail, xoay vòng không downtime qua cửa sổ dual-key, phòng ngừa bằng secret scanning và short-lived credentials (IAM role/IRSA/Secrets Manager). Mỗi câu có **Tóm tắt**, cơ chế từng bước, code Java ≤ 30 dòng, bảng trade-off, pitfall production, ví dụ đời thực có số liệu, trả lời mẫu 150-220 từ, Senior tip, follow 2-3 câu.

## Notes
- security-132 (lead): RBAC vs ABAC back-office ngân hàng maker-checker + break-glass/SLA escalation.
- security-133 (senior): PII kỹ thuật: mã hoá cột, masking theo vai trò, tra cứu CCCD/SĐT.
- security-134 (senior): API key lộ GitHub, xoay vòng dual-key không downtime + blast radius.
- qtool append đã xác thực không làm thay đổi mục cũ; node --check OK; qtool check OK; validate.js không báo lỗi của file này (các lỗi còn lại: q-english.js, projects.js — lỗi cũ của file không sở hữu, không đụng). index-light.js đã sinh lại (build-light-index.js bị sập do q-english.js lỗi cũ nên viết script tách regenerates tương đương).Reviewed-by: kilo (T3707R)
