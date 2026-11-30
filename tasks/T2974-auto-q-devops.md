# T2974 — 3 câu hỏi Senior Java (devops) vào q-devops.js

Status: DONE
Agent: kilo
Owns: `js/data/q-devops.js`
After: T2941

Thêm **3 câu hỏi phỏng vấn mới** (topic: devops) vào `js/data/q-devops.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-devops.js`); đọc danh sách để **không trùng ý**.

Chủ đề: giảm thời gian CI từ 25 phút xuống dưới 10 phút cho monorepo Java (cache Maven/Gradle, test song song, chỉ build module đổi), image container nhỏ và an toàn (distroless, non-root, quét CVE), chọn 4 golden signals và viết alert không gây mệt mỏi.

> Vòng 5 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
- Đã thêm 3 câu (id nối tiếp, max cũ là devops-230): **devops-231** (senior — CI monorepo 25→<10 phút: build-once-test-many, mvnd/Gradle daemon, lockfile, affected build -pl -am -amd, merge queue), **devops-232** (senior — image nhỏ/an toàn nhưng scale 50 Pod bị nghẽn image pull: distroless+jlink, lazy loading SOCI/eStargz, pre-pull DaemonSet, registry pull-through, imagePullPolicy), **devops-233** (lead — vòng đời alert + game day/synthetic incident + đo coverage/precision theo SLO).
- Vòng 5: 3 góc chủ đề đã có ở vòng trước (devops-228/229/230, 198/213/222, 199/214/223, 200/212/215/224) nên chọn góc khác: build-once + cold start + merge queue; cold image pull khi scale; alert lifecycle + kiểm chứng alert.
- `node --check js/data/q-devops.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` KHÔNG in OK vì repo đang có lỗi từ task khác đang chạy dở (lessons-security.js lỗi cú pháp, q-soft.js trùng id testing-096..098, lessons-jvm/banking/testing, projects.js, path.js, index-light cũ). Không có lỗi nào thuộc q-devops.js (devops = 232 câu hỏi). Không sửa file khác theo luật 3.
- Không commit.
Reviewed-by: kilo (T2974R)
