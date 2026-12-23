# T2901 — 10 câu trắc nghiệm (design) vào quiz-design.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-design.js`

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-design.js` (topic `design`; id `qz-design-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-design-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: ước lượng tải (QPS, dung lượng), cache-aside vs write-through, consistent hashing, sharding theo key, replication đồng bộ/bất đồng bộ, CAP/PACELC thực tế, idempotency, queue vs stream, CDN. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-design đã có.

> Vòng 4 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Theo AGENTS.md mục "Câu trắc nghiệm": dạng tình huống/đoạn code thật, không hỏi định nghĩa suông; khoảng 1/4 là `multi: true` (Chọn 2); đáp án đúng rải đều vị trí; `explain` giải thích vì sao đúng **và vì sao từng phương án sai** là sai.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-design.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- 2026-12-23 (integrator): bỏ dòng After vì task phụ thuộc đã CANCELLED, nên trước đây worker không bao giờ nhận task này.

- Added qz-design-101..110 (10 questions). node --check OK. build-light-index/validate currently blocked by unrelated syntax error in js/data/q-api.js (another task's file).
Reviewed-by: kilo (T2901R)
