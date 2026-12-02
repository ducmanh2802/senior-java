# T3116 — 3 câu hỏi Senior Java (devops) vào q-devops.js

Status: DONE
Agent: kilo
Owns: `js/data/q-devops.js`
After: T3093

Thêm **3 câu hỏi phỏng vấn mới** (topic: devops) vào `js/data/q-devops.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-devops.js`); đọc danh sách để **không trùng ý**.

Chủ đề: rollout an toàn trên Kubernetes cho service Java (readinessProbe vs livenessProbe vs startupProbe, graceful shutdown, preStop), canary với số liệu SLO và tự rollback, quản lý cấu hình nhiều môi trường không lộ secret.

> Vòng 7 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
- Đã thêm 3 câu (id nối tiếp max cũ 245): **devops-246** (senior) — graceful shutdown khi có sidecar (Istio Envoy / Cloud SQL proxy) và native sidecar containers K8s 1.29+ (restartPolicy: Always) giải quyết thứ tự tắt; **devops-247** (lead) — canary pass 100% rồi mới nổ (rò rỉ HikariCP/heap) và post-promote monitoring / bake time + tự rollback sau promote bằng Argo Rollouts postPromotionAnalysis; **devops-248** (senior) — config drift khi rolling update (env chốt lúc start vs file mount sync trễ) và immutable ConfigMap/Secret + checksum annotation + spring.config.import configtree, quản lý cấu hình 4 môi trường không lộ secret.
- Góc mới so với vòng trước (đã có 207/234 probes, 208/235/245 canary, 209/236/245 config): chọn các tình huống chưa viết — sidecar shutdown ordering, canary blind spot sau promote, config drift/immutable.
- `node --check js/data/q-devops.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → **OK — không có lỗi.** (Có lúc bị chặn tạm do file của agent khác là q-english.js/quiz-gaps.js đang sửa dở; đã chờ và chạy lại thành công.)
- Không commit. Chỉ sửa file sở hữu + file task.
Reviewed-by: kilo (T3116R)
