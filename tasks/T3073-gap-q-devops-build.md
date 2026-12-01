# T3073 — 3 câu hỏi Senior Java (devops) vào q-devops.js

Status: DONE
Agent: kilo
Owns: `js/data/q-devops.js`

Thêm **3 câu hỏi phỏng vấn mới** (topic: devops) vào `js/data/q-devops.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-devops.js`); đọc danh sách để **không trùng ý**.

Nguồn gap: docs/CONTENT-GAPS.md — Build tool (Maven/Gradle) có trong roadmap.sh Java và Hyperskill; ngân hàng chỉ có primer-011 nhập môn và các câu CI nhắc qua.

Chủ đề (mỗi gạch đầu dòng ≈ 1 câu):
- Xung đột version dependency: Maven nearest-wins vs Gradle chọn version cao nhất, BOM (spring-boot-dependencies) với dependencyManagement/platform(), mvn dependency:tree / gradle dependencyInsight, NoSuchMethodError lúc runtime.
- Multi-module lớn: Maven reactor + parent POM vs Gradle version catalog (libs.versions.toml) + convention plugin, chỉ build module thay đổi, Maven Enforcer (dependencyConvergence, bannedDependencies).
- Build nhanh và tái lập được: Gradle build cache + configuration cache, Maven/Gradle wrapper, khoá version dependency, reproducible build (project.build.outputTimestamp), ký và publish artifact.

Đã có, KHÔNG viết lại (đọc để chọn góc mới): primer-011, devops-027, devops-099, devops-164, devops-210, devops-211.

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: 1 mid, 2 senior. Có thể thêm `refs` (≤ 3, chỉ link tài liệu chính thức chắc chắn tồn tại, kiểm bằng `node scripts/check-links.mjs js/data/q-devops.js`).

## Luật
- Đọc AGENTS.md trước (mục 4–6) và docs/CONTENT-GAPS.md (vì sao task này tồn tại).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21 (và 25 nếu task nói rõ), Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric, số JEP. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- **Đọc file để không trùng ý**: liệt kê id/câu hỏi đã có cùng chủ đề trước khi viết (các id gợi ý bên dưới là điểm bắt đầu, không phải danh sách đủ). Nếu một ý đã có thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-devops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm 3 câu hỏi mới: devops-237 (mid, xung đột version dependency Maven/Gradle + BOM), devops-238 (senior, multi-module Maven reactor + Gradle version catalog + Enforcer), devops-239 (senior, build nhanh/tái lập Gradle build cache + configuration cache + reproducible build + ký artifact).
- `node --check js/data/q-devops.js` → OK
- `node scripts/validate.js` → không lỗi cho devops-237/238/239 (các lỗi còn lại là pre-existing ở q-microservices.js, microservices-*, path.js, projects.js)
- `node scripts/build-light-index.js` → THẤT BẠI do lỗi cú pháp pre-existing tại q-microservices.js:12172 (backtick trong `inactivityGap`), không liên quan đến file này. Không thể sinh lại index-light.js cho đến khi q-microservices.js được sửa.
Reviewed-by: kilo (T3073R)
