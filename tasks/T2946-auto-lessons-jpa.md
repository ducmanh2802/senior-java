# T2946 — 2 bài học (jpa) vào lessons-jpa.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-jpa.js`
After: T2749

Thêm **2 bài học mới** (track `jpa`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) Persistence context và dirty checking — bài tập tự viết "persistence context" nhỏ lưu snapshot và sinh UPDATE chỉ cho field đổi; (2) Optimistic locking với @Version — bài tập mô phỏng 2 transaction cập nhật cùng bản ghi, phát hiện xung đột và retry.

> Vòng 5 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Mỗi bài theo AGENTS.md mục 12: goals, body ≥ 2500 ký tự (kết bằng "### Liên hệ phỏng vấn"), 1–2 bài tập **Java thuần** tự chấm (chỉ JDK chuẩn, Java 17, không class public ngoài Main), tests ≥ 3 case deterministic, reference pass 100%, starter biên dịch được và không pass hết; 2–4 câu check; related là id câu hỏi có thật.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/lessons-jpa.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 2 bài học mới (track jpa, nối tiếp order sau bài cuối):
- `lesson-jpa-027` (order 27) — "Persistence context theo propagation: REQUIRED dùng chung, REQUIRES_NEW tách riêng". Góc mới so với các bài persistence context đã có (001/008/010/014/017/019/021): scope context theo propagation, lost update khi outer flush sau inner, LazyInitializationException khi truyền entity qua ranh giới. Bài tập: mô phỏng REQUIRED (dùng chung Ctx) vs REQUIRES_NEW (Ctx mới) — reference pass 5/5.
- `lesson-jpa-028` (order 28) — "@Version và aggregate: version của cha không bảo vệ collection con". Góc mới so với 003/011/018/020/022/026: @Version chỉ bảo vệ 1 hàng, sửa con không tăng version cha, bất biến nhiều dòng cần lock cha/constraint. Bài tập: Store với version cha + version từng dòng — reference pass 7/7.

Cả hai: body ≥ 4000 ký tự (kết "### Liên hệ phỏng vấn"), 1 bài tập Java thuần (chỉ JDK chuẩn, không class public ngoài Main, Java 17), tests ≥ 3 case deterministic, 3 câu check, related là id câu hỏi có thật (jpa-010/jpa-013, jpa-004/jpa-022).

Đã SỬA lỗi cú pháp do lần chạy trước bị gián đoạn để lại trong chính file này (không xoá nội dung, chỉ sửa token):
- lesson-jpa-023: mảng `check` bị hỏng (thừa `]` sau mỗi object, object thứ 4 thiếu `}`).
- lesson-jpa-024: `check` kết thúc bằng `]]` thừa một `]`.

Kiểm chứng:
- `node --check js/data/lessons-jpa.js` → OK.
- `node scripts/test-lessons.js lesson-jpa-027` → reference 5/5; `lesson-jpa-028` → reference 7/7 (runner xác nhận starter biên dịch được và KHÔNG pass hết).
- Schema 2 bài mới tự kiểm (đủ field, body ≥ 2500, check 4 options/answer 0..3, exercises đủ title/prompt/starter/tests/reference/hints/explain, tests ≥ 3 case) → OK. Không có `${`, backtick cân bằng.

BLOCKER ngoài phạm vi (KHÔNG sửa vì không sở hữu): `node scripts/build-light-index.js` và `node scripts/validate.js` hiện dừng ở `js/data/labs-thread.js` (thuộc task T2950, agent khác) — file này đang có template literal chưa đóng (lỗi parse ở dòng ~6123, nguyên nhân thật ở đoạn trước đó). Theo luật 3/5 của AGENTS.md, T2946 không được sửa file của task khác; khi T2950 hoàn tất, validate toàn repo sẽ chạy tiếp và file lessons-jpa.js của T2946 đã sẵn sàng (đã qua node --check + test-lessons + schema).
Reviewed-by: kilo (T2946R)
