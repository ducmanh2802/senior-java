# T3162 — Khác hoá câu hỏi trùng trong q-ai.js

Status: DONE
Agent: kilo
Owns: `js/data/q-ai.js`
After: T3161

Các cặp dưới đây có câu hỏi `q` trùng ~60 ký tự đầu (sau chuẩn hoá). **Không xoá id nào** (lesson.related, path, tiến độ người dùng trỏ tới chúng). Với mỗi cặp `cũ ↔ MỚI`: giữ nguyên câu cũ; **viết lại câu MỚI** (q, a, follow, tags) sang một **góc hỏi rõ ràng khác** cùng topic và level (ví dụ: tình huống production khác, mức sâu hơn, so sánh/trade-off khác, cách điều tra/đo lường), không trùng ý với các câu khác trong file (đọc `node scripts/qtool.js list js/data/q-ai.js`). Câu mới phải đạt chuẩn đầy đủ. Nếu câu có `lang: 'en'` (topic english) thì viết tiếng Anh, theo phong cách các câu english hiện có.

- ai-156 ↔ **ai-159** (viết lại ai-159)
- ai-154 ↔ **ai-160** (viết lại ai-160)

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
`node --check js/data/q-ai.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
- Đã sửa (viết lại góc hỏi khác, giữ id, topic, level): ai-159 (đối đôi ai-156) và ai-160 (đối đôi ai-154).
- Giữ nguyên ai-156 và ai-154 (câu cũ) theo yêu cầu; không xoá id, không sửa mục khác, không sửa file khác.
- ai-159: output guardrails / content-moderation (phát hiện nội dung nhạy cảm, thô tục, ngoài phạm vi trong phản hồi LLM trước khi hiển thị), khác rõ với ai-156 (chống prompt injection qua tài liệu truy xuất).
- ai-160: quy trình đánh giá và triển khai prompt/model (offline eval golden set, A/B champion-challenger, tiêu chí chấp nhận, rollback qua feature flag), khác rõ với ai-154 (kiem soát chi phí theo team qua LLM Gateway).
- node --check js/data/q-ai.js: OK; qtool check js/data/q-ai.js ai-159 ai-160: OK; build-light-index.js: OK.
- validate.js: không có lỗi/cảnh báo liên quan q-ai.js. Các LỖI còn lại là sơ đồ ~~~flow trong lessons-*.js (file sở hữu của integrator, không được sửa theo quy tắc 3) và cảnh báo related-index.js cũ — không liên quan task này.
Reviewed-by: kilo (T3162R)
