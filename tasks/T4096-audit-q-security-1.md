# T4096 — Rà soát chất lượng 10 câu hỏi trong q-security.js (chủ đề security)

Status: DONE
Agent: (free)
Owns: `js/data/q-security.js`
Audit-ids: security-121 security-122 security-123 security-124 security-125 security-126 security-127 security-128 security-129 security-130

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-security.js <id>...`. KHÔNG đọc cả file.
2. Với MỖI câu kiểm tra:
   - Đúng kỹ thuật Java 17/21, Spring Boot 3.x/4.x, Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành: không bịa API/flag/giá trị mặc định, đúng cơ chế, số liệu hợp lý, không nói đã lỗi thời.
   - Markup đúng AGENTS.md mục 5 (không backtick, không `${`, ~~~ khối đóng mở đủ, ~~~seq/~~~flow đúng cú pháp).
   - Không lẫn chữ Trung/Nhật/Hàn hay từ nước ngoài lạc vào.
   - Đủ các phần theo mục 6: **Tóm tắt:**, ### Ví dụ đời thực, ### Trả lời mẫu khi phỏng vấn, > Senior tip:, follow.
   - Mỗi id phải có `### Trả lời mẫu khi phỏng vấn` dài **150–220 từ** (đếm thật); thiếu hoặc dưới 100 từ thì **thêm/viết lại** (giọng nói tự nhiên của ứng viên Senior).
   - Không có mục trùng lặp (ví dụ hai heading "Cơ chế" / hai "### Ví dụ đời thực"): gộp lại; không còn từ rác/chữ vô nghĩa, không còn dấu đầu dòng hỏng kiểu `+- ` (đổi thành `- `).
   - Mọi ~~~seq phải khai báo đủ actor ở dòng `actors:` (mọi tên xuất hiện trong mũi tên đều phải có trong danh sách).
3. **Chỉ sửa chỗ SAI/THIẾU.** Không viết lại cho hay hơn, không kéo dài cho đủ chữ, không xoá mục, không đổi id. Không chắc thì viết ở mức nguyên lý, bỏ chi tiết bịa. Số object trước/sau phải bằng nhau.

## Luật
- Đọc AGENTS.md (mục 4–6). Chỉ sửa file Owns, và chỉ các id trong Audit-ids (qtool `apply` với `@@ fix` an toàn nhất).
- Ngoại lệ cho luật "chỉ thêm": task rà soát được sửa nội dung có sẵn.
- Không commit.

## Nghiệm thu
`node --check js/data/q-security.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4096-audit-q-security-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| security-121 | `### Trả lời mẫu khi phỏng vấn` ~132 từ (< 150) | Mở rộng lên ~190 từ: bổ sung lưu hash token, hết hạn ngắn (15 phút), rate limit chặn brute OTP, tái dùng SecureRandom (thread-safe, tránh seed kém) |
| security-122 | `### Trả lời mẫu khi phỏng vấn` ~80 từ (< 100) | Viết lại lên ~165 từ: bổ sung salt per-user, cost factor, BCryptPasswordEncoder(12), matches() constant-time, DelegatingPasswordEncoder + upgradeEncoding, không log mật khẩu, rate limit + MFA |
| security-123 | `### Trả lời mẫu khi phỏng vấn` ~65 từ (< 100) | Viết lại lên ~160 từ: bổ sung access token ngắn 5–10 phút, refresh token one-time + rotation, blacklist jti trong Redis, token version, trade-off session vs JWT theo cửa sổ thu hồi |
| security-124 | `### Trả lời mẫu khi phỏng vấn` ~60 từ (< 100) | Viết lại lên ~155 từ: bổ sung ORDER BY động/tên bảng cột động/LIKE wildcard cần whitelist/escape, least privilege DB, không lưu SQL lỗi trong log, ví dụ JPQL nối chuỗi đã vá |
| security-125 | `### Trả lời mẫu khi phỏng vấn` ~55 từ (< 100) | Viết lại lên ~160 từ: bổ sung verify certificate, TLS 1.2/1.3 không dùng 1.0/1.1, tránh mixed content, Spring Boot server.ssl config, mTLS, certificate pinning, OCSP/CRL, HSTS |
| security-126 | không lỗi | không sửa |
| security-127 | không lỗi | không sửa |
| security-128 | không lỗi | không sửa |
| security-129 | `### Trả lời mẫu khi phỏng vấn` ~135 từ (< 150) | Mở rộng lên ~175 từ: bổ sung overlap giữa user cũ/mới, catch SQLState 28P01/28000 retry 1 lần, nguyên tắc rotation Lambda giữ user cũ đủ lâu, test staging với traffic thật |
| security-130 | `### Trả lời mẫu khi phỏng vấn` ~145 từ (< 150) | Mở rộng lên ~175 từ: bổ sung threshold chi tiết per IP/user/user+IP, gửi OTP cooldown 60s, constant-time compare tránh user enumeration, fallback local cache TTL ngắn khi Redis down |
Reviewed-by: kilo (T4096R)
