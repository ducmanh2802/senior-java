# T3060 — 3 câu hỏi Senior Java (modern) vào q-java.js

Status: DONE
Agent: kilo
Owns: `js/data/q-java.js`

Thêm **3 câu hỏi phỏng vấn mới** (topic: modern) vào `js/data/q-java.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-java.js`); đọc danh sách để **không trùng ý**.

Nguồn gap: docs/CONTENT-GAPS.md — JPMS / packaging là 1 trong 10 mảng của đề OCP 1Z0-830; ngân hàng gần như chưa có câu nào (0 câu hỏi nhắc module-info).

Chủ đề (mỗi gạch đầu dòng ≈ 1 câu):
- Module system (JPMS) khi nâng cấp dự án: module-info, exports vs opens, requires transitive/static, vì sao Spring/Hibernate cần opens cho reflection, classpath vs module path, unnamed/automatic module, split package.
- jdeps + jlink: dựng custom runtime cho image Docker Spring Boot (fat jar vẫn chạy trên classpath), --add-modules, đo kích thước image trước/sau, bẫy thiếu module (jdk.crypto.ec, java.naming…).
- (lead) Strong encapsulation từ JDK 17 (JEP 403, --illegal-access bị gỡ): chẩn đoán InaccessibleObjectException khi lên Java 17/21, sửa đúng bằng nâng thư viện hoặc --add-opens có phạm vi hẹp thay vì mở toang.

Đã có, KHÔNG viết lại (đọc để chọn góc mới): core-035 (lộ trình nâng cấp, jdeps), devops-156, devops-163 (base image, jlink nhắc qua).

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: 2 senior, 1 lead. Có thể thêm `refs` (≤ 3, chỉ link tài liệu chính thức chắc chắn tồn tại, kiểm bằng `node scripts/check-links.mjs js/data/q-java.js`).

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
- Đã thêm 3 câu (id nối tiếp lớn nhất topic là modern-085 → modern-086/087/088):
  - modern-086 (senior): JPMS khi nâng cấp — module-info, exports vs opens, requires transitive/static, classpath vs module path, unnamed/automatic module, split package, vì sao Spring/Hibernate cần opens.
  - modern-087 (senior): jdeps + jlink dựng custom runtime cho image Docker Spring Boot (fat jar chạy classpath), --add-modules, đo image trước/sau, bẫy thiếu module (jdk.crypto.ec, java.naming, java.instrument, jdk.unsupported).
  - modern-088 (lead): strong encapsulation JDK 17 (JEP 403, gỡ --illegal-access), chẩn đoán InaccessibleObjectException, sửa đúng bằng nâng thư viện hoặc --add-opens hẹp (ALL-UNNAMED) thay vì mở toang java.base.
- Góc mới, không trùng: các câu migrate/strong-encapsulation sẵn có (core-035, modern-030/038/046, core-094...) nói ở mức lộ trình; 3 câu này đi sâu JPMS internals, jlink runtime và chẩn đoán InaccessibleObjectException — phần ngân hàng gần như chưa có.
- refs đã kiểm: `node scripts/check-links.mjs q-java.js` → Links 91 · hỏng 0 · cảnh báo 0.
- Nghiệm thu: `node --check` OK; `node scripts/build-light-index.js`; `node scripts/validate.js` → OK — không có lỗi. Không commit.
- Chỉ sửa file sở hữu `js/data/q-java.js` (chỉ THÊM, không đụng mục cũ).
Reviewed-by: kilo (T3060R)
