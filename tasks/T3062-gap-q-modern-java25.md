# T3062 — 3 câu hỏi Senior Java (modern) vào q-java.js

Status: DONE
Agent: kilo
Owns: `js/data/q-java.js`
After: T3061

Thêm **3 câu hỏi phỏng vấn mới** (topic: modern) vào `js/data/q-java.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-java.js`); đọc danh sách để **không trùng ý**.

Nguồn gap: docs/CONTENT-GAPS.md — Java 25 là LTS kế tiếp sau 21; ngân hàng dừng ở Java 21. Phỏng vấn 2026 hỏi lý do nâng 21 → 25.

Chủ đề (mỗi gạch đầu dòng ≈ 1 câu):
- Nâng 21 → 25 LTS: tính năng đã final đáng giá cho backend (Stream Gatherers JEP 485 từ JDK 24, Scoped Values JEP 506, Flexible Constructor Bodies JEP 513, Module Import Declarations JEP 511) — mỗi cái giải quyết vấn đề gì, ví dụ code. KIỂM TRA số JEP/trạng thái trên openjdk.org/projects/jdk/24 và /25 trước khi viết.
- Virtual threads sau JEP 491 (JDK 24, synchronized không còn pin carrier thread): điều gì thay đổi so với lời khuyên 'thay synchronized bằng ReentrantLock' ở Java 21, trường hợp nào vẫn pin (native frame/JNI…) — chỉ viết điều chắc chắn.
- (lead) Kế hoạch nâng 20 service Spring Boot từ Java 21 lên 25: ma trận tương thích (Spring Boot, Hibernate, agent APM, Lombok/ByteBuddy), Compact Object Headers (JEP 519) để giảm heap, đo trước/sau, rollout canary.

Đã có, KHÔNG viết lại (đọc để chọn góc mới): core-035 (nâng 8/11 → 21), các câu modern-* về virtual threads/structured concurrency/scoped value (grep 'virtual thread', 'ScopedValue').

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
Đã thêm 3 câu hỏi vào js/data/q-java.js: modern-089 (senior: nâng 21→25 LTS, Stream Gatherers JEP 485 / Scoped Values JEP 506 / Flexible Constructor Bodies JEP 513 / Module Import Declarations JEP 511), modern-090 (senior: virtual thread sau JEP 491, synchronized không còn pin, trường hợp vẫn pin), modern-091 (lead: kế hoạch nâng 20 service Spring Boot 21→25, ma trận tương thích, Compact Object Headers JEP 519, đo trước/sau, rollout canary). Số JEP/trạng thái đã kiểm tra trên openjdk.org/projects/jdk/24 và /25. node --check OK; qtool check OK (lỗi validate.js còn lại nằm ở các file khác, không của task này); đã chạy build-light-index.js.
Reviewed-by: kilo (T3062R)
