# T2963 — 3 câu hỏi Senior Java (remote) vào undefined

Status: CANCELLED
Agent: kilo
Owns: `js/data/undefined`
After: T2893

Thêm **3 câu hỏi phỏng vấn mới** (topic: remote) vào `js/data/undefined`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/undefined`); đọc danh sách để **không trùng ý**.

Chủ đề: làm remote cho công ty nước ngoài: viết design doc bất đồng bộ để team khác múi giờ review, báo cáo tiến độ khi bị chặn bởi team khác, xử lý sự cố production lúc 2 giờ sáng giờ Việt Nam khi on-call.

> Vòng 5 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `;` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/undefined`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

id: remote-067, remote-068, remote-069 đã được thêm vào js/data/undefined.
CANCELLED (integrator 2026-11-30): mk-backlog thiếu topic remote nên task trỏ vào js/data/undefined; bản viết lỗi cú pháp (chuỗi "..." nhiều dòng), đã chuyển sang logs/trash. mk-backlog đã sửa, vòng sau sẽ ghi vào q-remote.js.
