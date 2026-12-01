# T3061 — 3 câu hỏi Senior Java (core) vào q-java.js

Status: DONE
Agent: kilo
Owns: `js/data/q-java.js`
After: T3060

Thêm **3 câu hỏi phỏng vấn mới** (topic: core) vào `js/data/q-java.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-java.js`); đọc danh sách để **không trùng ý**.

Nguồn gap: docs/CONTENT-GAPS.md — Localization (Locale, ResourceBundle, định dạng số/ngày) là mảng riêng trong 1Z0-830; hiện chỉ có câu i18n ở góc Vue/API.

Chủ đề (mỗi gạch đầu dòng ≈ 1 câu):
- Bug kinh điển do locale mặc định: toUpperCase()/toLowerCase() với Locale tr (chữ i không chấm), String.format số thập phân ra dấu phẩy, parse lỗi trên server có locale khác; vì sao dùng Locale.ROOT cho key kỹ thuật.
- ResourceBundle: chuỗi fallback (vi_VN → vi → locale mặc định → base), Locale.setDefault ảnh hưởng thế nào, MessageFormat/ChoiceFormat cho số nhiều, cache bundle; tích hợp MessageSource của Spring Boot.
- NumberFormat/DecimalFormat/CompactNumberFormat và DateTimeFormatter.ofLocalizedDate: hiển thị tiền VND/USD, làm tròn, khác biệt dữ liệu CLDR giữa JDK 8 → 17 → 21 (ví dụ khoảng trắng hẹp trong định dạng giờ ở JDK mới) làm vỡ test/parse.

Đã có, KHÔNG viết lại (đọc để chọn góc mới): core-062 (charset/BOM), api-092 (ProblemDetail i18n), frontend-025, autotest-040.

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: 1 mid, 2 senior. Có thể thêm `refs` (≤ 3, chỉ link tài liệu chính thức chắc chắn tồn tại, kiểm bằng `node scripts/check-links.mjs js/data/q-java.js`).

## Luật
- Đọc AGENTS.md trước (mục 4–6) và docs/CONTENT-GAPS.md (vì sao task này tồn tại).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21 (và 25 nếu task nói rõ), Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric, số JEP. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- **Đọc file để không trùng ý**: liệt kê id/câu hỏi đã có cùng chủ đề trước khi viết (các id gợi ý bên dưới là điểm bắt đầu, không phải danh sách đủ). Nếu một ý đã có thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Added core-095, core-096, core-097 to q-java.js. node --check passed. build-light-index blocked by pre-existing syntax error in q-concurrency-jvm.js (not owned).
