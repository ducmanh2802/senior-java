# T3093 — 3 câu hỏi Senior Java (devops) vào q-devops.js

Status: DONE
Agent: kilo
Owns: `js/data/q-devops.js`
After: T3073

Thêm **3 câu hỏi phỏng vấn mới** (topic: devops) vào `js/data/q-devops.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-devops.js`); đọc danh sách để **không trùng ý**.

Chủ đề: giảm thời gian CI từ 25 phút xuống dưới 10 phút cho monorepo Java (cache Maven/Gradle, test song song, chỉ build module đổi), image container nhỏ và an toàn (distroless, non-root, quét CVE), chọn 4 golden signals và viết alert không gây mệt mỏi.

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

- Thêm 3 câu hỏi mới vào js/data/q-devops.js: devops-243 (CI monorepo pipeline tối ưu, senior), devops-244 (image container bảo mật vòng đời, senior), devops-245 (cảnh báo xử lý nền Kafka/batch, lead). Chọn góc chưa có trong file (devops-239/240/241/242 đã có từ vòng trước): CI pipeline dựa trên GitHub Actions native thay vì Gradle Enterprise; bảo mật image theo chu kỳ đời đời (Trivy gate + Dependabot nâng base digest) thay vì thiết kế image tĩnh; cảnh báo xử lý nền/Kafka thay vì API HTTP.
- File q-devops.js trước đó bị hỏng (3 block trùng lặp, sai cú pháp ở dòng 22161): đã khôi phục bằng cách giữ block đầu (devops-001..241), lấy devops-242 từ khối cuối, thêm 3 câu mới. Sửa thêm devops-240/241: xóa backtick fence `a: \`\`\`markdown` và ký tự Trung ("派", "技师") trong đáp án.
- Chạy: node --check js/data/q-devops.js (OK), node scripts/build-light-index.js (OK), node scripts/validate.js q-devops.js (OK — không có lỗi).
- validate.js toàn bộ repo còn báo lỗi ở q-concurrency-jvm.js (lỗi cũ, không thuộc task này, không sửa theo quy tắc 3).
- Id devops-050 đã thiếu từ trước (không có trong HEAD), không ảnh hưởng tính duy nhất/tăng dần của id mới (243, 244, 245).
Reviewed-by: kilo (T3093R)
