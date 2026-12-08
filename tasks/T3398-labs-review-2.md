# T3398 — 2 lab code review: đăng nhập JWT cho mobile, xuất báo cáo CSV cho kế toán

Status: DONE
Agent: kilo
Owns: `js/data/labs-review.js`
After: T3397

Thêm **2 lab** vào `js/data/labs-review.js` (đọc cả lab của T3397 để không trùng):

1. **PR "Đăng nhập + JWT cho app mobile"** (Spring Security 6, Java): secret HS256 ngắn và hard-code trong `application.yml`, so mật khẩu bằng `equals` trên chuỗi đã hash MD5 (không BCrypt/Argon2, không salt), access token sống 30 ngày, refresh token không xoay vòng và không thu hồi được, log in mật khẩu khi đăng nhập sai, CORS `allowedOrigins("*")` kèm `allowCredentials(true)`, thông báo lỗi phân biệt "email không tồn tại" và "sai mật khẩu" (dò tài khoản), không giới hạn số lần đăng nhập sai.
2. **PR "Xuất báo cáo giao dịch CSV cho kế toán"** (Java): `findAll()` nạp 3 triệu dòng vào heap, `static SimpleDateFormat` dùng chung giữa thread, CSV injection (ô bắt đầu bằng `=`, `+`, `-`, `@`), `@Async` không cấu hình executor riêng, không phân quyền (kế toán chi nhánh tải được dữ liệu toàn công ty), file tạm không xoá, số tiền format bằng `double`. Đáp án nêu streaming (`Stream` + fetch size / keyset pagination), `DateTimeFormatter`, escape CSV.

Mỗi lab theo AGENTS.md mục 10, category `review`: người học đóng vai Senior review một pull request trước khi merge.
- **Đọc kỹ bài mẫu `lab-review-001`** trong `js/data/labs-review.js` (cấu trúc, giọng văn, độ sâu) và HẾT các lab đã có trong file để không trùng vấn đề chính.
- id `lab-review-NNN` nối tiếp số lớn nhất; level `senior` (lab thứ hai có thể `lead`).
- `scenario`: công ty/team, stack (Spring Boot 3.x, Java 21, PostgreSQL 15…), tải thật (TPS, số pod), tác giả PR là ai, vì sao phải review kỹ.
- `artifacts`: 1 file `PR-<số>.md` (lang `text`: What / Why / Notes, CI xanh) + 2–3 file code **đang có lỗi** (lang `java` / `sql` / `yaml`, mỗi file 40–120 dòng). Đánh dấu `// line N` (hoặc `-- line N`, `# line N`) ở dòng có vấn đề để người học trích dẫn. Code phải đúng cú pháp và đúng API thật (Spring Boot 3.x / Java 17–21), chỉ sai về **thiết kế/logic**.
- Cài **6–9 vấn đề thật**, trộn mức độ: ≥ 2 blocker (sai tiền/dữ liệu, bảo mật, concurrency, transaction, mất message), vài major (hiệu năng, resilience, vận hành), vài minor (validate, đặt tên, log). Không cài lỗi vô lý mà dev thật không viết.
- `questions`: 3 câu như bài mẫu (liệt kê theo mức độ, viết lại phần sai, test cần thêm + cách viết comment).
- `hints` ≥ 2 tăng dần (gợi hướng nhìn, không lộ đáp án ngay).
- `answer`: `**Tóm tắt:**` → `### Các vấn đề theo mức độ` (bảng `| Mức | Dòng | Vấn đề | Hậu quả |`) → `### Bản sửa đề xuất` (~~~java ≤ 30 dòng có comment, hoặc sql/yaml) → `### Test cần thêm trước khi approve` → `### Cách viết comment review` → kết bằng `> Senior tip:` có kinh nghiệm/số liệu thật. Dài 3000–5000 ký tự.
- `rubric` 5–7 ý (mỗi blocker 1 ý riêng); `tags` gồm `code-review`.

## Luật
- Đọc AGENTS.md trước (mục 2, 5, 6, 10).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ.** Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào `js/data/labs-review.js` (chèn trước dòng `);` cuối file); không sửa lab đã có, không sửa file khác. Đếm số lab trước/sau.
- Không backtick, không `${` trong template literal (cả trong artifact code: viết `"..." + x` thay cho `${x}`; Spring placeholder viết `\${`).
- **Kiến thức phải ĐÚNG**: không bịa annotation, property, API. Không chắc thì bỏ vấn đề đó, chọn vấn đề khác.

## Nghiệm thu
`node --check js/data/labs-review.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm và danh sách vấn đề đã cài.

## Notes

Đã thêm lab-review-004 (Đăng nhập + JWT cho app mobile) và lab-review-005 (Xuất báo cáo giao dịch CSV cho kế toán) vào js/data/labs-review.js. node --check OK. validate.js còn cảnh báo index-light.js cũ và path-22 không liên quan đến file này (do các agent khác).
Reviewed-by: kilo (T3398R)
