# T3004 — 3 câu hỏi Senior Java (devops) vào q-devops.js

Status: DONE
Agent: kilo
Owns: `js/data/q-devops.js`
After: T2974

Thêm **3 câu hỏi phỏng vấn mới** (topic: devops) vào `js/data/q-devops.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-devops.js`); đọc danh sách để **không trùng ý**.

Chủ đề: rollout an toàn trên Kubernetes cho service Java (readinessProbe vs livenessProbe vs startupProbe, graceful shutdown, preStop), canary với số liệu SLO và tự rollback, quản lý cấu hình nhiều môi trường không lộ secret.

> Vòng 6 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-devops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- Đã thêm 3 câu hỏi mới (id lớn nhất trước đó là devops-233):
  - **devops-234** (senior) — probe cho service khởi động 60–90s + graceful shutdown với virtual thread (Java 21); góc: rollout an toàn, virtual thread shutdown, vì sao liveness không check DB.
  - **devops-235** (senior) — canary cho Kafka consumer (tách group.id / shadow topic, metric SLO, rebalance storm, idempotent, schema Avro FULL); góc canary SLO cho workload phi HTTP.
  - **devops-236** (senior) — quản lý secret đa môi trường: ESO refreshInterval, rotation dual-user/overlap, drift detection (Kyverno/Argo CD ignoreDifferences/CI drift check), SOPS pattern plain/sensitive cho Helm values.
- Mỗi câu có đủ `**Tóm tắt:**` → cơ chế từng bước & VÌ SAO → code/seq → bảng trade-off → pitfall → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` → `> Senior tip:`; follow 2–3 câu.
- Lần chạy trước bị gián đoạn để lại trong file (đã sửa, chỉ trong file sở hữu):
  - devops-056 (cũ) thiếu dấu phẩy sau `q:` → thêm `,`.
  - 3 chỗ `${...}` chưa escape trong template literal (devops-055/056 cũ) → escape thành `\${` (build-light-index báo `spring is not defined`).
  - 3 câu trên bị đặt trùng id 054/055/056 (đã có bản gốc ở dòng ~5271/5473/5596) → đổi thành 234/235/236.
  - Dính ký tự ngoại lai (争, 金库, 偷偷, "keo Ausnahme daemon") → viết lại bằng tiếng Việt.
- Nghiệm thu: `node --check js/data/q-devops.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → **q-devops.js: 0 lỗi**.
- **Blocker ngoài phạm vi (không sửa được theo luật 3):** `node scripts/validate.js` vẫn báo lỗi ở `lessons-modern.js` (lesson-modern-018/019/020/021/023: tiêu đề thụt dòng, ký tự lạ "晋升", body < 2500 ký tự) và `path.js` (303 bài học không nằm trong PATH). Đây là file của task khác, chưa hoàn tất; cần agent sở hữu lessons-modern.js/path.js hoàn thiện để validate toàn repo OK.
- KHÔNG commit.
Reviewed-by: kilo (T3004R)
