# T2914 — 3 câu hỏi Senior Java (devops) vào q-devops.js

Status: DONE
Agent: kilo
Owns: `js/data/q-devops.js`
After: T2837

Thêm **3 câu hỏi phỏng vấn mới** (topic: devops) vào `js/data/q-devops.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-devops.js`); đọc danh sách để **không trùng ý**.

Chủ đề: giảm thời gian CI từ 25 phút xuống dưới 10 phút cho monorepo Java (cache Maven/Gradle, test song song, chỉ build module đổi), image container nhỏ và an toàn (distroless, non-root, quét CVE), chọn 4 golden signals và viết alert không gây mệt mỏi.

> Vòng 4 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
- Đã thêm 3 câu (id nối tiếp max cũ devops-221 → devops-222/223/224), tổng 223 câu topic devops.
- devops-222 (senior): CI monorepo 40 module 25 phút → <10 phút, góc CHƯA có: tách flaky khỏi bug thật (đo lặp 5 lần, quarantine), predictive test selection + test distribution, cache key theo NỘI DUNG (không gồm timestamp/run id) — khác devops-210 (sharding) và devops-213 (40 module chung chung).
- devops-223 (senior): distroless + non-root + read-only rootfs nhưng vẫn debug được lúc 2h sáng bằng ephemeral container (kubectl debug, /proc/1/root), emptyDir cho /tmp, JFR/jcmd — góc debug image an toàn chưa có (các câu 156/163/199/214 chỉ so base image).
- devops-224 (lead): 4 golden signals cho workload PHI HTTP (5 Kafka consumer + 3 batch) thay vì RED: consumer lag/throughput/p99/DLQ + batch success/duration/records/freshness, alert burn-rate, page theo triệu chứng — khác các câu golden signals HTTP (200/215/186/187).
- Node --check OK; build-light-index + validate → "OK — không có lỗi." (lúc đầu validate bị chặn tạm do file khác đang ghi dở quiz-ccdv-1.js; sau khi file kia được sửa thì validate OK, không phải lỗi của file này).
- Không commit.
Reviewed-by: kilo (T2914R)
