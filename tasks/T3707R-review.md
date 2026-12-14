# T3707R — Fact-check nội dung mới của T3707

Status: DONE
Agent: opencode
Owns: `js/data/q-security.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3707 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Fact-check 3 câu mới (security-132/133/134) trong `js/data/q-security.js`, sửa trực tiếp các lỗi sau (không sửa nội dung ở HEAD, không thêm/xoá mục):

- **security-132**: (1) Thao tác duyệt minh hoạ bằng `GET .../approve` → đổi `POST` (thay đổi trạng thái không dùng GET). (2) `@PreAuthorize` của `create()` kiểm tra `@transferSecurity.isMaker(#request.createdBy())` — tin `createdBy` từ payload request (giả mạo được) và sai vai trò kiểm tra → bỏ, chỉ giữ `hasRole('MAKER')`, và `setCreatedBy(securityUtil.currentUserId())` lấy từ principal đã xác thực. (3) Trong SpEL của `approve()`, `securityUtil.currentUserId()` thiếu `@` (tham chiếu bean phải là `@securityUtil...`, viết trần sẽ lỗi resolve biến) → sửa. (4) Ghi chú nói annotation "ngăn một tài khoản đồng thời là maker và checker" → thu hẹp đúng phạm vi: `isNotMakerOf` chỉ kiểm tra theo từng yêu cầu, việc không cấp đồng thời hai vai trò là bước cấu hình phân quyền riêng. (5) Break-glass "mỗi lần kích hoạt là một lần duy nhất" → lấy qua vault theo từng lần kích hoạt, ghi người dùng thực, xoay mật khẩu sau khi dùng.
- **security-133**: (1) Bước 3 envelope nói ứng dụng mã hoá DEK bằng KEK (RSA-OAEP/AES key wrap) → sửa đúng cơ chế KMS/Vault: gọi API (GenerateDataKey/Decrypt) để bọc/gỡ DEK, KEK không rời khỏi KMS/Vault, ứng dụng không tự cầm KEK; áp dụng nhất quán ở tóm tắt, bước 3–4 và Senior tip. (2) "chỉ ghi hash vào log" (tóm tắt, mục masking, code, ví dụ, trả lời mẫu) → HMAC có khóa: CCCD ít entropy nên hash trần dò ngược được bằng cách thử mọi số hợp lệ; đồng thời bỏ dòng `dto.setCccdHash(...)` đưa hash vào DTO trả client. (3) Từ/tín hiệu rối: "chì khóa" → "chìa khóa", ví dụ phong bì "(biểu dữ liệu)" vô nghĩa → viết lại ví dụ, "khi gọi centro" → "khi nhân viên tra cứu", "bùa chìm" → "mã hoá cột một mình không đủ", "(viết từng giá trị)" → liệt kê/thử mọi CCCD hợp lệ rồi đối chiếu.
- **security-134**: (1) Mâu thuẫn/nguy hiểm chính: tóm tắt + Bước 4 + ví dụ đời thực + trả lời mẫu vừa "thu hồi ngay" vừa "chạy dual-key 7–14 ngày rồi mới thu hồi key cũ" — giữ key đã lộ trên GitHub public sống thêm nhiều ngày là sai → sửa nhất quán: key đã lộ vô hiệu hoá ngay trong cùng đợt rollout (overlap chỉ bằng thời gian cập nhật client khi nhà cung cấp cho hai key tạm tồn tại, vd AWS tối đa 2 access key); dual-key 7–14 ngày chỉ dành cho xoay vòng định kỳ khi key chưa lộ (áp dụng ở định nghĩa, Bước 1/4, bảng so sánh, Senior tip). (2) Claim "ứng dụng reload tự động khi secret thay đổi, không cần restart" và "Secrets Manager tự xoay không cần ứng dụng thay đổi code" → sửa: Secrets Manager/Vault không tự đẩy giá trị mới vào tiến trình; ứng dụng phải poll/agent đồng bộ, chỉ đọc lúc khởi động thì vẫn giữ giá trị cũ. (3) Code `KeyPair`/chữ ký gây hiểu nhầm với API key đối xứng (AWS/Stripe) → thêm lưu ý phân biệt, dual-key phía server là chấp nhận hai giá trị secret (nên lưu bản băm). (4) Từ nước ngoài lẫn vào: "khóa conosci" → "khóa bí mật", "một sviluppatore" → "một lập trình viên", "access key AWS lỗi" → "bị lộ trên GitHub public", "chì khóa" → "chìa khóa", sửa câu định nghĩa API key thiếu động từ.

Kiểm tra: `node --check js/data/q-security.js` OK; `node scripts/check-owned.js tasks/T3707R-review.md` → `check-owned: OK (js/data/q-security.js)`. `node scripts/validate.js` còn 4 lỗi có sẵn từ trước ở file ngoài phạm vi sở hữu (không thay đổi so với baseline trước khi sửa): `q-english.js` Unexpected identifier 'tắt', `projects.js` related english-021/022 không tồn tại, `index-light.js` cũ (cần integrator chạy build-light-index sau khi tích hợp). Không có lỗi nào thuộc `q-security.js`; diff của file chỉ nằm ở đoạn nội dung mới từ dòng 10803.
