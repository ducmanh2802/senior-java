# T3348 — OS & Networking: 20 câu trắc nghiệm

Status: DONE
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

## Notes
- Đã thêm 20 câu `qz-osnet-001..020` (topic `osnet`), 5 câu `multi: true` đều ghi "(Chọn 2)" (003, 007, 013, 017, 020).
- Chủ đề phủ: TIME_WAIT/cạn ephemeral port (001), accept queue/somaxconn (002), keep-alive lệch idle timeout (003), Nagle+delayed ACK (004), window/BDP xuyên region (005), MTU/PMTUD (006), 3 loại timeout (007), EMFILE/fd (008), L4+L7 gRPC sticky (009), TLS 1.2 vs 1.3 RTT (010), PKIX thiếu intermediate (011), ndots:5 K8s (012), HTTP/2 HOL vs QUIC (013), NMT RSS>Xmx (014), Page Cache/Kafka (015), **JVM DNS cache networkaddress.cache.ttl=-1** (016, thay cho câu sendfile để phủ đúng danh sách task), epoll/NIO/VT (017), OOMKilled 137 (018), cgroups CPU throttling (019), swap+vmstat (020).
- Vị trí đáp án đúng đã rải đều: đơn A×5 B×3 C×4 D×3; multi các cặp [1,2][2,3][0,2][1,3][0,1].
- `explain` giải thích vì sao đúng + vì sao từng phương án sai; không backtick, không `${` trong template literal.
- Nghiệm thu: `node --check` OK; `node scripts/build-light-index.js` đã chạy (ghi index-light.js); `node scripts/validate.js` KHÔNG còn lỗi nào thuộc `quiz-osnet.js`.
- LƯU Ý: validate còn báo lỗi ở `lessons-testing.js`, `lessons-devops.js`, `lessons-autotest.js` (sơ đồ ~~~flow) — đây là file của task khác (không thuộc quyền sở hữu T3348), theo AGENTS.md mục 2.3 tôi KHÔNG sửa. Cần agent chủ các file đó khắc phục để validate in ra OK toàn cục.
- Không git commit.
Reviewed-by: kilo (T3348R)
