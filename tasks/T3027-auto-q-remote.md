# T3027 — 3 câu hỏi Senior Java (remote) vào q-remote.js

Status: DONE
Agent: kilo
Owns: `js/data/q-remote.js`
After: T2776

Thêm **3 câu hỏi phỏng vấn mới** (topic: remote) vào `js/data/q-remote.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-remote.js`); đọc danh sách để **không trùng ý**.

Chủ đề: làm remote cho công ty nước ngoài: viết design doc bất đồng bộ để team khác múi giờ review, báo cáo tiến độ khi bị chặn bởi team khác, xử lý sự cố production lúc 2 giờ sáng giờ Việt Nam khi on-call.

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
`node --check js/data/q-remote.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 3 câu hỏi vào `js/data/q-remote.js`, id nối tiếp `remote-066`: `remote-067` (senior, viết design doc bất đồng bộ để team khác múi giờ review + chốt quyết định), `remote-068` (senior, báo cáo tiến độ khi bị chặn bởi team khác + escalate theo lựa chọn/tác ảnh), `remote-069` (lead, on-call xử lý sự cố production lúc 2 sáng giờ VN + postmortem). Mỗi câu có `**Tóm tắt:**`, cơ chế/Vì sao, `~~~seq` (067/068) hoặc code Java ≤30 dòng (069), bảng trade-off/khi nào dùng, pitfall, `### Ví dụ đời thực` có số liệu, `### Trả lời mẫu khi phỏng vấn`, `> Senior tip:`, `follow` 3 câu, tags. Tiếng Việt có dấu đầy đủ, không backtick, không `${`.
- Không trùng ý đã có: `remote-023` chỉ trình bày cấu trúc design doc chung + chặn theo một người; 067/068 góc khác (luồng review bất đồng bộ chốt quyết định giữa múi giờ; chặn do team khác và escalate theo lựa chọn/tác ảnh). 069 on-call incident là mới, chưa có trong file.
- `node --check js/data/q-remote.js`: OK.
- `node scripts/validate.js q-remote.js`: sạch (remote: 69 câu hỏi, không lỗi riêng file).
- `node scripts/build-light-index.js` + `node scripts/validate.js` toàn repo: KHÔNG đạt OK do lỗi cú pháp đã có TRƯỚC trong `js/data/lessons-jpa.js` (sở hữu task T3009-auto-lessons-jpa; quy tắc 3 AGENTS.md không được sửa file khác). Lỗi này làm `build-light-index.js` crash và `index-light.js` báo đã cũ (hậu quả mong đợi sau khi thêm câu hỏi). Cần task T3009 sửa `lessons-jpa.js` rồi chạy `build-light-index.js` để `index-light.js` đồng bộ.
Reviewed-by: kilo (T3027R)
