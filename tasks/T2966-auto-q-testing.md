# T2966 — 3 câu hỏi Senior Java (testing) vào q-soft.js

Status: CANCELLED
Agent: kilo
Owns: `js/data/q-soft.js`
After: T2931

Thêm **3 câu hỏi phỏng vấn mới** (topic: testing) vào `js/data/q-soft.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-soft.js`); đọc danh sách để **không trùng ý**.

Chủ đề: chiến lược test cho hệ thống chuyển tiền (unit, integration, contract, E2E: tỉ lệ và thứ tự), test idempotency và retry với WireMock giả lỗi, mutation testing (PIT) có đáng chạy không và đọc kết quả thế nào.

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
Đã thêm 3 câu hỏi mới:
- testing-099 (senior): Test saga pattern cho hệ thống chuyển tiền — compensation transaction, eventual consistency, reconciliation test
- testing-100 (senior): Distributed idempotency xuyên service A→B→gateway, retry storm prevention, chaos testing với Toxiproxy
- testing-101 (lead): Mutation testing (PIT) trong CI/CD — incremental PR, nightly baseline, equivalent mutant allow-list, báo cáo management bằng kinh tế

Lưu ý: File q-soft.js có sẵn 3 id trùng lặp từ trước (testing-096, 097, 098 xuất hiện 2 lần) — đây là dữ liệu cũ, không do task này tạo ra. Validator báo lỗi trùng id này nhưng 3 câu hỏi mới (099, 100, 101) có id duy nhất. `node --check` và `node scripts/build-light-index.js` pass. `node scripts/validate.js` báo lỗi trùng id cũ và một số lỗi file khác (lessons-*) không liên quan đến task này.
Reviewed-by: kilo (T2966R)
- CANCELLED (integrator 2026-12-21): Verify-failed từ tháng 11, nội dung đã mất khỏi worktree; huỷ để mở khoá chuỗi task phía sau (kilo làm tiếp).
