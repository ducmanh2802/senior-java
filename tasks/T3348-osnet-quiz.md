# T3348 — OS & Networking: 20 câu trắc nghiệm

Status: TODO
Agent: kilo
Owns: `js/data/quiz-osnet.js`

Topic `osnet` đã có 30 câu tự luận trong `js/data/q-osnet.js` (đọc trước). Thêm **20 câu trắc nghiệm** `topic: 'osnet'` vào `js/data/quiz-osnet.js` (file rỗng sẵn), theo AGENTS.md mục 4: id `qz-osnet-001..020`, có `level`, khoảng 5 câu `multi: true` "(Chọn 2)". Mỗi câu là tình huống service Java thật (TIME_WAIT/cạn port, backlog, keep-alive lệch timeout, TLS/PKIX, DNS TTL JVM, ndots K8s, HTTP/2 + gRPC LB, RSS > Xmx, OOMKilled 137, cgroups throttling, page cache/fsync, epoll/NIO, đọc output `ss`/`vmstat`). `explain` giải thích vì sao đúng **và vì sao từng phương án sai**. Rải đều vị trí đáp án đúng.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-osnet.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.
