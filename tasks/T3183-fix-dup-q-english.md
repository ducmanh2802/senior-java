# T3183 — Khác hoá câu hỏi trùng trong q-english.js

Status: DONE
Agent: kilo
Owns: `js/data/q-english.js`

Các cặp dưới đây có câu hỏi `q` trùng ~60 ký tự đầu (sau chuẩn hoá). **Không xoá id nào** (lesson.related, path, tiến độ người dùng trỏ tới chúng). Với mỗi cặp `cũ ↔ MỚI`: giữ nguyên câu cũ; **viết lại câu MỚI** (q, a, follow, tags) sang một **góc hỏi rõ ràng khác** cùng topic và level (ví dụ: tình huống production khác, mức sâu hơn, so sánh/trade-off khác, cách điều tra/đo lường), không trùng ý với các câu khác trong file (đọc `node scripts/qtool.js list js/data/q-english.js`). Câu mới phải đạt chuẩn đầy đủ. Nếu câu có `lang: 'en'` (topic english) thì viết tiếng Anh, theo phong cách các câu english hiện có.

- english-062 ↔ **english-146** (viết lại english-146)
- english-130 ↔ **english-239** (viết lại english-239)
- english-246 ↔ **english-258** (viết lại english-258)
- english-082 ↔ **english-260** (viết lại english-260)
- english-240 ↔ **english-264** (viết lại english-264)
- english-241 ↔ **english-265** (viết lại english-265)
- english-241 ↔ **english-277** (viết lại english-277)
- english-266 ↔ **english-278** (viết lại english-278)
- english-244 ↔ **english-280** (viết lại english-280)
- english-245 ↔ **english-281** (viết lại english-281)
- english-246 ↔ **english-282** (viết lại english-282)

Chuẩn đáp án (AGENTS.md mục 6): `**Tóm tắt:**` (1–2 câu) → các mục `###` cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ, giọng nói tự nhiên) → `> Senior tip:` ở cuối; độ dài 3000–5000 ký tự.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ sửa các id được liệt kê (không đổi id, không xoá mục)**; không sửa mục khác, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nên sửa bằng `node scripts/qtool.js show <file> <id>` rồi `node scripts/qtool.js apply <patch.qt>` (chèn mục / thay chính xác, có khoá file và tự kiểm tra chỉ id được phép thay đổi). File patch đặt trong `.tmp/`.
- Danh sách lấy từ commit HEAD lúc tạo task; id nào kiểm tra thấy đã đạt chuẩn (báo nhầm hoặc đã có người sửa) thì bỏ qua và ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-english.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

Đã viết lại 11 câu MỚI (giữ nguyên id, không xoá mục nào) sang góc hỏi rõ ràng khác, cùng topic `english`, `lang: 'en'`, độ dài 3615–4779 ký tự, đủ `**Tóm tắt:**` → `###` cơ chế từng bước và VÌ SAO → code/bảng trade-off → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` → `> Senior tip:`:

- english-146: mentoring một junior **không tiến bộ** — chẩn đoán nguyên nhân (kỹ năng / động lực / rõ ràng) trước khi huấn luyện (khác english-062 là mentoring thành công).
- english-239: sự cố **dữ liệu hỏng** (không phải downtime) — reconciliation, backfill idempotent, compensation (khác english-130 là incident downtime + rollback).
- english-258: tối ưu **throughput CPU-bound** — JFR, parallel stream, batching (khác english-246 là slow DB query).
- english-260: trade-off **build / buy / open-source** cho insurance PO (khác english-082 là trade-off search options).
- english-264: eventual consistency + **read-your-writes** khi user thấy dữ liệu cũ (khác english-240 là analogy + trade-off chung).
- english-265: **giữa chừng phát hiện trễ gấp đôi** — re-baseline, báo sớm, phương án (khác english-241 là estimate khi yêu cầu mơ hồ).
- english-277: estimate khi **công nghệ mới** (monolith → Kafka/K8s) — PoC, learning buffer (khác english-241).
- english-278: push back deadline vì **migration không tương thích ngược** — expand-contract (khác english-266 là push back vì security).
- english-280: describe architecture cho **finance director** + biện luận component đắt nhất (khác english-244/256).
- english-281: 2 a.m. on-call, deploy của **team khác**, không biết code (khác english-245).
- english-282: **pool saturation** giờ cao điểm — HikariCP, bulkhead, backpressure (khác english-246/258).

Kiểm tra trùng: script so 60 ký tự đầu (chuẩn hoá) trên toàn file → **0 nhóm trùng** (trước có 11), tổng vẫn **297 câu hỏi** (không mất id).

Nghiệm thu: `node --check js/data/q-english.js` OK; `node scripts/build-light-index.js` đã chạy; `node scripts/qtool.js check js/data/q-english.js` → OK (0 lỗi/cảnh báo của file này). `node scripts/validate.js` không còn lỗi thuộc q-english.js; các lỗi còn lại nằm ở `js/data/lessons-nextjs.js` (file untracked của agent khác, không thuộc task này) và cảnh báo `related-index.js`/`path.js` có sẵn từ trước — không sửa vì ngoài quyền sở hữu. Không commit.

Đã sửa lỗi ký tự lạ "托管" (Trung) trong english-277.a thành "dịch vụ được quản lý (managed)".
Reviewed-by: kilo (T3183R)
