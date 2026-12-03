# T3189 — Khác hoá câu hỏi trùng trong q-microservices.js

Status: DONE
Agent: kilo
Owns: `js/data/q-microservices.js`

Các cặp dưới đây có câu hỏi `q` trùng ~60 ký tự đầu (sau chuẩn hoá). **Không xoá id nào** (lesson.related, path, tiến độ người dùng trỏ tới chúng). Với mỗi cặp `cũ ↔ MỚI`: giữ nguyên câu cũ; **viết lại câu MỚI** (q, a, follow, tags) sang một **góc hỏi rõ ràng khác** cùng topic và level (ví dụ: tình huống production khác, mức sâu hơn, so sánh/trade-off khác, cách điều tra/đo lường), không trùng ý với các câu khác trong file (đọc `node scripts/qtool.js list js/data/q-microservices.js`). Câu mới phải đạt chuẩn đầy đủ. Nếu câu có `lang: 'en'` (topic english) thì viết tiếng Anh, theo phong cách các câu english hiện có.

- microservices-132 ↔ **microservices-135** (viết lại microservices-135)
- microservices-128 ↔ **microservices-137** (viết lại microservices-137)
- microservices-132 ↔ **microservices-138** (viết lại microservices-138)
- microservices-136 ↔ **microservices-139** (viết lại microservices-139)
- microservices-128 ↔ **microservices-140** (viết lại microservices-140)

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
`node --check js/data/q-microservices.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
- Đã viết lại 5 câu (giữ nguyên id, không xoá mục nào): microservices-135, -137, -138, -139, -140. Mỗi câu đổi sang góc hỏi khác hẳn, không trùng các câu khác trong file:
  - 135 (senior): gRPC/protobuf + HTTP/2 cho giao tiếp nội bộ (deadline, streaming, schema evolution).
  - 137 (senior): phân trang offset/limit vs keyset/cursor (cursor opaque, tie-breaker).
  - 138 (senior): GraphQL BFF (resolver, N+1, DataLoader, persisted queries, query cost).
  - 139 (lead): Istio zero-trust L7 (PeerAuthentication/RequestAuthentication/AuthorizationPolicy/cert rotation/revision upgrade).
  - 140 (senior): chiến lược cache (cache-aside/write-through/write-behind, multi-tier Caffeine+Redis, chống stampede, invalidation).
- Lần chạy trước bị gián đoạn đã làm hỏng file (trùng id 139, mất 136, lỗi backtick ở 138/140, 135 trùng 141). Đã reset file về HEAD rồi làm lại sạch 5 câu; `qtool added ... HEAD` xác nhận chỉ 5 id trên thay đổi, id 136 và 141 giữ nguyên.
- Kiểm tra: `node --check` OK; `node scripts/qtool.js check js/data/q-microservices.js ...` → OK cho file này (các lỗi validate còn lại nằm ở file của task khác: labs-gc.js, lessons-testing/devops/autotest — không thuộc quyền sửa).
- Đã chạy `node scripts/build-light-index.js`. Không commit.
Reviewed-by: kilo (T3189R)
