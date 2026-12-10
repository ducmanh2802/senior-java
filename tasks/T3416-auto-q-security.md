# T3416 — 3 câu hỏi Senior Java (security) vào q-security.js

Status: DONE
Agent: kilo
Owns: `js/data/q-security.js`
After: T3406

Thêm **3 câu hỏi phỏng vấn mới** (topic: security) vào `js/data/q-security.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-security.js`); đọc danh sách để **không trùng ý**.

Chủ đề: phân quyền RBAC vs ABAC cho back-office ngân hàng (maker-checker), bảo vệ dữ liệu cá nhân ở mức kỹ thuật (mã hoá cột, masking log, quyền truy cập theo vai trò), xử lý khi phát hiện lộ API key trên GitHub.

> Vòng 7 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Không viết thêm** về các chủ đề đã có quá nhiều bài/câu: circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit, cache stampede. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-security.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 3 câu vào `js/data/q-security.js` (chỉ thêm, 252 dòng chèn, 0 dòng xoá; id nối tiếp lớn nhất 125): **security-126** (senior — RBAC vs ABAC cho maker-checker: vì sao kiểm vai trò lúc duyệt chưa đủ, bất biến creatorId ≠ approverId đóng băng lúc tạo, chuyển trạng thái có điều kiện + CHECK constraint PostgreSQL, góc khác với 094/103/112 về OPA và sự cố tự duyệt), **security-127** (senior — bảo vệ PII truy vấn được: mã hoá ngẫu nhiên AES-GCM + blind index HMAC bằng khoá riêng trong KMS cho tra cứu số điện thoại/CCCD, masking ở mọi đầu ra gồm log/SQL-bind/export/APM, xem rõ break-glass có nhật ký; góc khác với 095/104/113 về envelope per-customer và crypto-shredding), **security-128** (lead — API key lộ trên GitHub public: quy trình 60 phút đầu, revoke-ngay vs cửa sổ hai khoá theo đặc quyền của key, săn dấu vết CloudTrail/nhật ký nhà cung cấp, vô hiệu hoá bí mật phái sinh, phân biệt "chưa có bằng chứng đã dùng" với "chắc chắn chưa dùng"; góc khác với 096/105/114).
- Kiểm chứng: `node --check js/data/q-security.js` OK; `node scripts/qtool.js check js/data/q-security.js security-126 127 128` OK; `node scripts/build-light-index.js` đã ghi `js/data/index-light.js`; `node scripts/validate.js` → `OK — không có lỗi.` (chỉ còn cảnh báo có sẵn không liên quan: core-109 ngắn, bài học ngoài PATH). Trong lúc làm, validate toàn repo từng bị chặn bởi file WIP của agent khác (q-sql.js, q-system-design.js, lessons-collections.js, q-sql.js.bak) — đã chờ họ sửa xong và chạy lại tới OK như trên.
- Không commit (theo luật task).
Reviewed-by: kilo (T3416R)
