# T3200 — Khác hoá câu hỏi trùng trong q-spring-data.js

Status: DONE
Agent: kilo
Owns: `js/data/q-spring-data.js`
After: T3199

Các cặp dưới đây có câu hỏi `q` trùng ~60 ký tự đầu (sau chuẩn hoá). **Không xoá id nào** (lesson.related, path, tiến độ người dùng trỏ tới chúng). Với mỗi cặp `cũ ↔ MỚI`: giữ nguyên câu cũ; **viết lại câu MỚI** (q, a, follow, tags) sang một **góc hỏi rõ ràng khác** cùng topic và level (ví dụ: tình huống production khác, mức sâu hơn, so sánh/trade-off khác, cách điều tra/đo lường), không trùng ý với các câu khác trong file (đọc `node scripts/qtool.js list js/data/q-spring-data.js`). Câu mới phải đạt chuẩn đầy đủ. Nếu câu có `lang: 'en'` (topic english) thì viết tiếng Anh, theo phong cách các câu english hiện có.

- spring-111 ↔ **spring-112** (viết lại spring-112)
- spring-111 ↔ **db-072** (viết lại db-072)
- spring-111 ↔ **jpa-096** (viết lại jpa-096)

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
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
- Đã viết lại 3 câu (giữ nguyên spring-111, không xoá id nào):
  - spring-112 (spring/senior): chuyển sang góc **dual-write + Outbox pattern** (ghi DB + gọi API ngoài, idempotency key, compensation, AFTER_COMMIT). Bỏ prefix trùng "Bạn review PR sau...".
  - db-072 (db/senior): chuyển sang góc **audit/history table** (trigger DB vs @EntityListeners vs Hibernate Envers, trade-off, retention). Bỏ prefix trùng.
  - jpa-096 (jpa/lead): chuyển sang góc **soft delete vs unique constraint** (partial unique index, deleted_at trong khóa, khôi phục bản ghi, bẫy @SQLRestriction không áp dụng native/JPQL). Bỏ prefix trùng.
- Mỗi câu viết mới đủ chuẩn: **Tóm tắt:** → các mục ### cơ chế từng bước → code ~~~java/sql ngắn → bảng trade-off → bẫy production → ### Ví dụ đời thực có số liệu → ### Trả lời mẫu khi phỏng vấn → > Senior tip: cuối; follow=3; tags cập nhật; không backtick, không ${.
- Kiểm tra: `node --check` OK; `node scripts/qtool.js check js/data/q-spring-data.js` → OK; id count 319 (HEAD) = 319 (sau sửa), không mất id.
- `node scripts/build-light-index.js` đã chạy lại. `node scripts/validate.js` báo 6 lỗi KHÔNG thuộc file này: `lessons-nextjs.js` (file untracked của agent khác, chứa lesson-frontend-001..006 đặt sai file). File q-spring-data.js của task này sạch (qtool check: "6 error(s) in OTHER files — not yours, ignore"). Không sửa file không sở hữu.
- Không commit.
Reviewed-by: kilo (T3200R)
