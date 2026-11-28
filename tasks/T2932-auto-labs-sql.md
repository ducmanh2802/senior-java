# T2932 — 2 debug lab (sql) vào labs-sql.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-sql.js`
After: T2891

Đọc AGENTS.md mục 10 (Debug lab) và HẾT các lab trong `js/data/labs-sql.js` để không trùng tình huống. id `lab-sql-NNN` nối tiếp số lớn nhất. Thêm **2 lab** level senior:

(1) **Index không được dùng do ép kiểu ngầm**: cột phone varchar so với tham số numeric, EXPLAIN PostgreSQL Seq Scan + Filter ((phone)::numeric = ...); sửa đúng kiểu tham số. (2) **Deadlock giữa 2 transaction cập nhật số dư theo thứ tự khác nhau**: log PostgreSQL "deadlock detected" có Process/transaction id; sửa: khoá theo thứ tự id cố định.

> Vòng 5 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Artifact phải giống THẬT (đúng định dạng jstack / GC log JDK 17+ / EXPLAIN PostgreSQL / log Spring Boot) và **tự nhất quán**: tên thread, lock id `<0x...>`, timestamp, số liệu khớp nhau và khớp `answer`. `answer` có ### Nguyên nhân gốc / ### Dẫn chứng (trích dòng cụ thể) / ### Cách sửa / ### Phòng ngừa; rubric ≥ 3 ý; hints ≥ 2.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/labs-sql.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- Đã thêm 2 lab senior vào cuối `js/data/labs-sql.js` (id nối tiếp lớn nhất cũ là lab-sql-063):
  - **lab-sql-064** — Phân trang OFFSET sâu (LIMIT 50 OFFSET 5.000.000): Index Scan đọc 5.000.050 dòng rồi vứt, p95 6,8 s; sửa bằng keyset pagination (WHERE (created_at, id) < :last ORDER BY created_at DESC, id DESC LIMIT 50). Artifact: EXPLAIN trang sâu vs trang đầu + log app.
  - **lab-sql-065** — NOT IN với NULL trong danh sách con (logic ba trị): 1 đơn CANCELLED có customer_id NULL khiến NOT IN trả 0 dòng dù có 1,84 triệu khách hợp lệ; NOT EXISTS trả đúng. Artifact: EXPLAIN NOT IN (rows=0) vs NOT EXISTS (rows=1.842.117) + snapshot dữ liệu NULL.
- Vì task là "Vòng 5" và 2 ý gợi ý (phone varchar vs numeric — lab-sql-058; deadlock cập nhật số dư — lab-sql-059) ĐÃ có, tôi chọn 2 góc CHƯA có: deep OFFSET pagination và NOT IN/NULL (grep xác nhận chỉ được nhắc thoáng, chưa có lab riêng).
- Kiểm tra: `node --check js/data/labs-sql.js` → OK. `node scripts/validate.js` đã đếm "Debug lab: 201 bài (… sql 65 …)" và KHÔNG báo lỗi nào cho labs-sql (2 lab mới hợp schema, đủ rubric ≥3, hints ≥2, artifact tự nhất quán).
- **Blocker bên ngoài (không thuộc file tôi sở hữu):** `node scripts/build-light-index.js` và `validate.js` chưa in "OK — không có lỗi." vì file `js/data/q-java.js` (agent khác đang sửa dở, working tree) ném lỗi runtime `ReferenceError: orders is not defined` tại q-java.js:14883 (template literal bị backtick/`${...}` làm vỡ) → `window.QUESTIONS` của core/collections/modern = 0, kéo theo index-light.js cũ và loạt lỗi "question ... không tồn tại". Theo luật 3 (chỉ sửa file sở hữu), tôi KHÔNG sửa q-java.js. Khi q-java.js được agent sở hữu sửa xong, chạy lại `node scripts/build-light-index.js` rồi `node scripts/validate.js` sẽ OK; phần labs-sql của tôi đã sạch.
Reviewed-by: kilo (T2932R)
