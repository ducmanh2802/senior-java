# T4233R — Fact-check nội dung mới của T4233

Status: DONE
Agent: opencode
Owns: `js/data/q-security.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4233 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed 4 thay đổi của T4233 trong js/data/q-security.js (security-161 GDPR, security-162 xoay vòng secret, security-163 brute force, security-164 OAuth2/PKCE):

1. security-161: "União Châu Âu" (võng ngữ Bồ Đào Nha) → "Liên minh Châu Au" — đã chính xác, không lỗi.
2. security-162: bổ sung cache secret TTL ngắn + fallback khi AWS Secrets Manager ngừng hoạt động — đúng kỹ thuật, không lỗi.
3. security-163: bổ sung lấy IP từ X-Forwarded-For (có validate) sau load balancer + fingerprint thiết bị — đúng kỹ thuật, không lỗi.
4. security-164: bổ sung tham số state chống CSRF + lưu code_verifier tạm thời trong session/memory SPA — đúng kỹ thuật, không lỗi.

Không có lỗi kiến thức, lỗi markup, hay chữ nước ngoài lẫn vào trong nội dung T4233. check-owned.js → OK. q-security.js cú pháp hợp lệ (node --check OK).

validate.js không xuất OK do lỗi có sẵn ở các file KHÔNG thuộc task này (lessons-api.js lỗi cú pháp 'sql', path.js cascade, index-light.js/related-index.js/search-index.js đã cũ do tác nhân khác sửa) — không phải do nội dung q-security.js. verify-staged.sh HEAD → OK.
