# T3397 — 2 lab code review: client gọi API đối tác có retry, Flyway migration bảng lớn

Status: DONE
Agent: kilo
Owns: `js/data/labs-review.js`

Thêm **2 lab** vào `js/data/labs-review.js`:

1. **PR "Gọi API đối tác thanh toán qua RestClient, có retry"** (Java): retry cả POST không idempotent (trừ tiền 2 lần), retry cả lỗi 4xx, không đặt connect/read timeout, backoff cố định không jitter làm dồn tải khi đối tác chậm, `@Retryable` / `@CircuitBreaker` đặt trên method gọi nội bộ cùng class nên không có hiệu lực, log in nguyên header Authorization, thread pool `Executors.newCachedThreadPool()` không giới hạn.
2. **PR "Thêm cột + index cho bảng orders 50 triệu dòng"** (Flyway SQL + entity Java): `CREATE INDEX` không `CONCURRENTLY` khoá ghi nhiều phút, đổi tên cột trong cùng release làm pod cũ (rolling deploy) lỗi, backfill `UPDATE orders SET ...` một transaction cho 50 triệu dòng (WAL, lock, replica lag), `NOT NULL` thêm trước khi backfill xong, entity Java đổi field nhưng chưa tương thích hai chiều. Đáp án nêu quy trình expand → migrate → contract.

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
File `js/data/labs-review.js` đã có sẵn 2 lab cần thiết (lab-review-002, lab-review-003) từ lần chạy trước. Task này sửa lỗi cú pháp: thay thế backtick inline code bằng `{{...}}` trong answer của cả 2 lab, sửa ký tự lạ "鉄" thành "sắt" trong Senior tip của lab-review-003. Chạy `node --check`, `build-light-index.js`, `validate.js` → OK.
Reviewed-by: kilo (T3397R)
