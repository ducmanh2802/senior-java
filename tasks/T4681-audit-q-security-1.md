# T4681 — Rà soát chất lượng 6 câu hỏi trong q-security.js (chủ đề security)

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
Owns: `js/data/q-security.js`
Audit-ids: security-165 security-166 security-167 security-168 security-169 security-170

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 6 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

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
`node --check js/data/q-security.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4681-audit-q-security-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

Rà 6 id trong js/data/q-security.js. Writer và reviewer chỉ sửa bằng `qtool apply` (`@@ fix`): writer 29 lệnh, reviewer 10 lệnh (file tạm review.qt). Số object trước/sau: 170 → 170. Số từ của Trả lời mẫu (đếm thật): 165=180, 166=187, 167=192, 168=174, 169=161, 170=179.

Đã kiểm chứng:
- Spring Security: source tag 7.2.0 có `setPermissionEvaluator` tự nhận bean (commit 29f8dd53cd "Pick Up PermissionEvaluator Bean", gh-19084); các tag 6.5.9, 7.0.10, 7.1.4 không có. Jar 7.1.1 có `DenyAllPermissionEvaluator` log WARN "Denying user %s permission '%s' on object %s". Docs method-security ghi "@PostAuthorize is not recommended for classes that perform database writes".
- Spring Boot 4.1.1 (jar): `spring.jpa.open-in-view` mặc định true, có câu WARN; `JacksonAutoConfiguration` tắt FAIL_ON_UNKNOWN_PROPERTIES, không đụng FAIL_ON_EMPTY_BEANS.
- Jackson 3.1.5 (chạy thật): FAIL_ON_UNKNOWN_PROPERTIES và FAIL_ON_EMPTY_BEANS mặc định đều false.
- Optional trong record (chạy thật với Jackson 2.15.4, 2.19.2, 3.1.5): field thiếu và field gửi null đều thành Optional.empty, nên bullet PATCH-null đúng.
- Vòng lặp serialize (chạy thật): 2.15.4 báo "Infinite recursion (StackOverflowError)"; 2.19.2 báo "Document nesting depth (1001)…(1000)"; 3.1.5 báo "(501)…(500)". Boot 3.2.12 dùng Jackson 2.15.4, Boot 3.3.0 dùng 2.17.1.

| id | lỗi | đã sửa |
|---|---|---|
| security-165 | Trả lời mẫu chỉ có 104 từ. Câu "policy tách khỏi code, đổi không cần deploy" chỉ đúng với policy engine bên ngoài (OPA), sai với AuthorizationManager viết trong code | Writer viết lại Trả lời mẫu thành 180 từ: lý do RBAC thuần không chặn được tự duyệt; dùng AuthorizationManager khi ít quy tắc, OPA khi quy tắc nhiều và đổi thường xuyên (không cần deploy); audit ghi kèm lý do allow/deny. Reviewer không thấy lỗi thêm |
| security-166 | Blind index ghi "(hash)", pitfall khuyên "thêm pepper/salt": salt ngẫu nhiên từng dòng làm mất khả năng tra cứu, còn hash trần dễ brute force. Trả lời mẫu 131 từ. (reviewer) Mục masking log khuyên "log chỉ ghi hash/token": hash trần của số điện thoại/CCCD dễ brute force ngược, mâu thuẫn với chính pitfall | Writer đổi sang HMAC với key bí mật (pepper) giữ trong KMS/secret manager, tách khỏi DB, không dùng salt ngẫu nhiên từng dòng; Trả lời mẫu thành 187 từ (TDE chỉ chống mất đĩa/lộ backup, chỉ mã hoá cột thật sự nhạy cảm vì mất LIKE/sort, dùng HMAC). Reviewer sửa masking log: chỉ ghi giá trị đã che (090xxxx567) hoặc token, không ghi PII rõ và không ghi hash trần |
| security-167 | "HikariCP refresh" không phải tính năng có thật, xuất hiện ở Bước 3 và Trả lời mẫu. Trả lời mẫu 135 từ | Writer thay bằng: rotate password rồi rolling restart để pool mở connection mới bằng password mới (HikariCP không tự đọc lại secret). Trả lời mẫu thành 192 từ: revoke ngay vì bot quét repo public, trade-off gián đoạn service, lọc CloudTrail theo access key ID. Reviewer không thấy lỗi thêm |
| security-168 | (1) PermissionEvaluator chỉ gắn @Component: Spring Security 6.x đến 7.1 không tự nhận, nên hasPermission dùng DenyAllPermissionEvaluator và luôn false. (2) Thiếu pitfall @PostAuthorize trên method ghi DB (đặt cùng @Transactional thì đã commit trước khi kiểm tra). (3) Tham số tên targetId nhưng nhận object. (reviewer) Tóm tắt nói @PostAuthorize dùng để "kiểm tra/lọc danh sách trả về", mâu thuẫn với bảng và pitfall; lặp chữ "mới mới"; Senior tip dùng sai từ "lỗi mẫu mã" | Writer thêm ghi chú phiên bản và snippet static MethodSecurityExpressionHandler gọi setPermissionEvaluator (từ 7.2 bean được tự gắn); thêm bullet @PostAuthorize + @Transactional theo docs Spring Security; đổi tên tham số thành targetDomainObject. Reviewer sửa Tóm tắt thành "load object rồi mới biết chủ sở hữu; muốn lọc danh sách thì dùng @PostFilter, vì @PostAuthorize không lọc từng phần tử", sửa tip thành "không phải lỗi có mẫu code cố định để công cụ quét ra" |
| security-169 | user::setPhone() sai cú pháp (javac JDK 17 báo lỗi); "bản đồ" dịch sai cho Map (6 chỗ); bảng ghi BeanUtils.copyProperties "từ bản đồ"; "thuan tiện"; heading rác; ví dụ đời thực "set role = USER cứng" hạ quyền admin; câu FAIL_ON_UNKNOWN_PROPERTIES chưa phân biệt phiên bản. (reviewer) Code lỗi không có transaction mà comment khẳng định "save không bắt buộc, flush ghi tự động": ngoài transaction (kể cả có OSIV) thay đổi không được flush; bullet "Entity managed" thiếu điều kiện transaction; "người nhập tận tình điền thêm" sai nghĩa | Writer sửa thành user::setPhone; đổi "bản đồ" thành Map; hàng bảng thành copy phản chiếu (BeanWrapper từ Map, BeanUtils.copyProperties từ object rộng); sửa "thuận tiện"; bỏ rác ở heading; luồng hồ sơ không đụng role, đổi role qua API quản trị riêng; ghi rõ Boot 3.x tắt sẵn, Jackson 3 (Boot 4.x) mặc định false. Reviewer thêm @Transactional vào code lỗi, comment thành "không cần gọi save: entity managed, commit transaction tự flush (dirty checking)"; bullet Entity managed ghi "trong transaction … (ngoài transaction thì thay đổi không được ghi)"; đổi thành "cố tình" |
| security-170 | "mã hoá password/mật khẩu" sai khái niệm (4 chỗ); "JsonMappingException … thường được gọi là StackOverflowError"; thiếu điều kiện OSIV; thiếu sắc thái proxy to-one theo Jackson 2/3; typo "chủ thích"; heading rác; Trả lời mẫu 143 từ. (reviewer) Câu writer sửa ("Jackson bắt StackOverflowError rồi ném Infinite recursion") chỉ đúng với Jackson ≤ 2.15 (Boot 3.0–3.2). Jackson 2.16+ (Boot 3.3+) dừng ở độ sâu 1000 với lỗi "Document nesting depth"; Jackson 3 (Boot 4.x) dừng ở 500 | Writer đổi thành password hash; viết lại đoạn FetchType.LAZY: open-in-view=true mặc định kèm WARN, proxy to-one khác nhau theo Jackson 2/3 (ByteBuddyInterceptor, FAIL_ON_EMPTY_BEANS), tắt OSIV thì ném LazyInitializationException; thêm comment getItems() chỉ chạy được nhờ OSIV; Trả lời mẫu thành 179 từ (tắt spring.jpa.open-in-view, map DTO trong service có transaction). Reviewer ghi lỗi vòng lặp theo phiên bản ở Tóm tắt, đoạn quan hệ hai chiều và bullet "Vòng lặp hai chiều" (đã chạy thật với 2.15.4, 2.19.2, 3.1.5) |

Gate: `node --check` OK; `qtool check` → check: OK for q-security.js; `build-light-index` đã ghi index-light.js; `validate.js` → OK — không có lỗi.; `check-owned` → check-owned: OK (js/data/q-security.js).

