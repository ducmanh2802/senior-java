# T3740 — 3 câu hỏi Senior Java (devops) vào q-devops.js

Status: DONE
Agent: kilo
Owns: `js/data/q-devops.js`
After: T3705

Thêm **3 câu hỏi phỏng vấn mới** (topic: devops) vào `js/data/q-devops.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-devops.js`); đọc danh sách để **không trùng ý**.

Chủ đề: rollout an toàn trên Kubernetes cho service Java (readinessProbe vs livenessProbe vs startupProbe, graceful shutdown, preStop), canary với số liệu SLO và tự rollback, quản lý cấu hình nhiều môi trường không lộ secret.

> Vòng 9 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-devops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- **Id đã thêm:** `devops-278` (senior — startup/readiness/livenessProbe + graceful shutdown + preStop cho service Java nạp Lucene chậm), `devops-279` (senior — canary với cổng SLO tự rollback: ngưỡng tuyệt đối + so baseline + cỡ mẫu tối thiểu, dấu hiệu dừng dù SLO xanh, tương thích ngược schema), `devops-280` (lead — tách config thường/secret, nạp vào Spring Boot/Kubernetes, xoay vòng secret không downtime theo cửa sổ hai bộ cùng tồn tại: hai user DB, hai khóa API, khóa ký JWT theo kid). Đếm id trước khi sửa: 279 id (001–280, một mã thiếu từ trước); sau khi sửa: vẫn 279 id trong working tree, so với HEAD là +3 thuần thêm ở cuối file (một hunk duy nhất, không sửa mục cũ nào).
- **Xử lý nội dung có sẵn từ lần chạy trước bị gián đoạn:** file đã chứa bản nháp 278–280 nhưng vỡ template literal (backtick lọt vào đáp án làm `node scripts/qtool.js list` ném ReferenceError), lẫn ký tự Hán/Tây Ban Nha/Pháp và nhiều chỗ sai số học. Đã giữ nguyên id/topic/góc câu hỏi, viết lại nội dung 3 câu cho đúng kỹ thuật và thêm định nghĩa mọi thuật ngữ ở lần xuất hiện đầu (pod, Kubelet, SLO/SLI/p99/error budget, secret manager, rotation...). Góc phân biệt với câu đã có: 278 khác câu SSE drain (devops-268) ở startupProbe và nhóm health startup tự định nghĩa; 279 khác shadow mirroring (devops-269) và burn-rate alerting (devops-277) ở ngưỡng rollback định lượng, điều kiện cỡ mẫu và mẫu phân tích Argo Rollouts; 280 khác promote ConfigMap (devops-270) ở cơ chế xoay vòng secret theo từng loại secret và giới hạn "đóng băng" của biến môi trường trong pod. Không viết thêm về các chủ đề đã bão hoà được liệt kê trong task.
- **Kiểm tra:** `node --check js/data/q-devops.js` OK; `node scripts/build-light-index.js` đã chạy; `node scripts/validate.js` in `OK — không có lỗi.` (còn cảnh báo có sẵn không thuộc file sở hữu: frontend-047..049 ngắn, related-index/search-index cũ); `node scripts/check-owned.js tasks/T3740-auto-q-devops.md` in `check-owned: OK`. Độ dài đáp án 278/279/280: 12.059 / 9.951 / 12.746 ký tự; đoạn trả lời mẫu 173 / 192 / 196 từ. Không commit.
Reviewed-by: kilo (T3740R)
