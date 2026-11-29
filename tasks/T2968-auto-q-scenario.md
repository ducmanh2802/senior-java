# T2968 — 3 câu hỏi Senior Java (scenario) vào q-scenario.js

Status: DONE
Agent: kilo
Owns: `js/data/q-scenario.js`
After: T2900

Thêm **3 câu hỏi phỏng vấn mới** (topic: scenario) vào `js/data/q-scenario.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-scenario.js`); đọc danh sách để **không trùng ý**.

Chủ đề: tình huống: bảng production bị xoá nhầm lúc 15:00 — các bước khôi phục (PITR) và giao tiếp; sau deploy CPU tăng từ 30% lên 90% — điều tra bằng JFR/async-profiler; đối tác báo nhận webhook trùng 3 lần — tìm nguyên nhân và sửa.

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
`node --check js/data/q-scenario.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Lần chạy trước bị gián đoạn để lại 3 stub (scenario-197/198/199) chỉ ~1000–1200 ký tự, thiếu `### Trả lời mẫu`, thiếu ví dụ đời thực, và trùng góc với 185–196. Đã viết lại cả 3 ở chất lượng đầy đủ (3968–5658 ký tự) với góc CHƯA có:
  - scenario-197 (lead): PITR — restore sang **instance phụ rồi merge ngược** để không đè mất dữ liệu mới ghi sau sự cố; cơ chế base backup + WAL, giao tiếp nhịp 15 phút.
  - scenario-198 (senior): CPU tăng sau deploy do **luồng nền mới** (@Scheduled/warm-up) — điều tra bằng thread dump + top -H + async-profiler wall-clock + JFR (khác 186/192/195 vốn tập trung request/alloc/lock).
  - scenario-199 (senior): webhook trùng 3 lần do **tổ hợp** check-then-act race + dual-write (ack trước commit) + retry do timeout; sửa bằng cổng dedup nguyên tử ON CONFLICT + inbound outbox cùng transaction (khác 187/193/196).
- Đã sửa 2 lỗi validator của chính mình (inline code lồng `{ }` trong scenario-199 → chuyển sang mô tả text).
- `node --check` OK; `node scripts/build-light-index.js` đã chạy lại; `node scripts/validate.js` không còn lỗi nào thuộc q-scenario.js. Các lỗi còn lại thuộc file task khác (lessons-*, sd-problems.js, undefined.js) — không sở hữu, không sửa theo luật 3.
- Không commit.
Reviewed-by: kilo (T2968R)
