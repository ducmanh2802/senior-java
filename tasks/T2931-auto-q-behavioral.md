# T2931 — 3 câu hỏi Senior Java (behavioral) vào q-soft.js

Status: DONE
Agent: kilo
Owns: `js/data/q-soft.js`
After: T2920

Thêm **3 câu hỏi phỏng vấn mới** (topic: behavioral) vào `js/data/q-soft.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-soft.js`); đọc danh sách để **không trùng ý**.

Chủ đề: bất đồng kỹ thuật với tech lead về kiến trúc, nhận một hệ thống legacy không có test và phải giao tính năng trong 2 tuần, mentor junior viết code chậm/lỗi nhiều — trả lời theo STAR có số liệu.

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
`node --check js/data/q-soft.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 3 câu hỏi behavioral vào js/data/q-soft.js, id nối tiếp từ id lớn nhất của topic (behavioral-089): behavioral-090 (senior), behavioral-091 (senior), behavioral-092 (lead).
- behavioral-090: bất đồng với tech lead về áp dụng Clean Architecture (nhiều layer) cho team nhỏ 5 người — góc chưa có (khác behavioral-081/084/087 là microservices/Kafka-vs-REST).
- behavioral-091: legacy không tài liệu/không test, dùng Strangler Fig tách module khuyến mãi ra service riêng + giao tính năng giảm giá trong 2 tuần — góc chưa có (khác behavioral-082/085 thêm tính năng vào legacy, 088 sửa báo cáo legacy).
- behavioral-092: thành viên cùng cấp (không trực tiếp dưới quyền) viết code khó đọc/không convention/gây regression, ảnh hưởng qua code review + 1:1 không thẩm quyền — góc chưa có (khác behavioral-083/086/089 mentor junior dưới quyền).
- node --check js/data/q-soft.js OK. validate.js không báo lỗi cho q-soft.js; topic behavioral tăng 89 → 92 câu hỏi.
- CHƯA đạt validate.js OK toàn repo: build-light-index.js và validate.js bị chặn bởi lỗi cú pháp MÃ NGUỒN TRỌC ĐÓ trong js/data/q-frontend.js (frontend-041 có backtick nội dòng `user.profile`/`props.user` bên trong template literal đáp án). q-frontend.js không thuộc quyền sở hữu của task này (T2576), nên theo AGENTS.md mục 3 tôi KHÔNG sửa file đó. index-light.js cũng cũ do build-light-index không chạy được. Cần chủ sở hữu q-frontend.js sửa backtick nội dòng rồi chạy build-light-index + validate lại.
Reviewed-by: kilo (T2931R)
