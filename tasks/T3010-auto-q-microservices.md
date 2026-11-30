# T3010 — 3 câu hỏi Senior Java (microservices) vào q-microservices.js

Status: DONE
Agent: kilo
Owns: `js/data/q-microservices.js`
After: T2947

Thêm **3 câu hỏi phỏng vấn mới** (topic: microservices) vào `js/data/q-microservices.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-microservices.js`); đọc danh sách để **không trùng ý**.

Chủ đề: API gateway vs BFF cho app mobile + web của ngân hàng, service mesh (Istio) có đáng với 15 service không, distributed tracing với OpenTelemetry + Micrometer Tracing trên Spring Boot 3: propagate trace qua Kafka.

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
`node --check js/data/q-microservices.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 3 câu (id nối tiếp 140): **microservices-141** (senior, BFF làm confidential client giữ token ở server vs localStorage/PKCE, cookie HttpOnly + SameSite + CSRF), **microservices-142** (lead, Istio VirtualService traffic mirroring/shadow + fault injection, cạm bẫy side-effect/POST nhân đôi), **microservices-143** (senior, sampling không nhất quán làm gãy trace → ParentBased + TraceIdRatioBased, baggage tenant/tier qua HTTP + Kafka header).
- Góc mới so với vòng trước (126–140 đã có BFF/gateway, Istio cost/sidecar, tracing cơ bản + tail-based): 141 đào sâu **bảo mật giữ token** (chưa có), 142 đào sâu **mirror + fault injection** (chưa có, khác canary weight), 143 đào sâu **consistent sampling theo traceId + baggage** (chưa có, khác head/tail cơ bản).
- `node --check` OK; `node scripts/qtool.js check` → OK cho 3 id mới; `node scripts/build-light-index.js` đã chạy; `node scripts/validate.js` không báo lỗi nào ở `q-microservices.js`.
- LƯU Ý: `node scripts/validate.js` còn 8 lỗi nhưng TẤT CẢ nằm ở `lessons-modern.js` (body < 2500 ký tự, tiêu đề ### bị thụt, ký tự lạ "晋升") — file KHÔNG thuộc task này (task nội dung khác sở hữu). Theo AGENTS.md mục 2.3, không tự sửa file của người khác; đề nghị integrator/task chủ sở hữu lessons-modern.js xử lý.
- Không commit (theo luật).
Reviewed-by: kilo (T3010R)
