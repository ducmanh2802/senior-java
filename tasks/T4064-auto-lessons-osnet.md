# T4064 — 2 bài học (osnet) vào lessons-osnet.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-osnet.js`
After: T3859

Thêm **2 bài học mới** (track `osnet`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) TCP và connection pool nhìn từ Java: bài tập mô phỏng pool kết nối có giới hạn, timeout khi mượn và trả kết nối hỏng (Java thuần, không cần socket thật); (2) I/O multiplexing: bài tập mô phỏng một event loop phục vụ nhiều kết nối không chặn bằng hàng đợi sự kiện, so sánh với thread-per-connection.

> Vòng 11 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Mỗi bài theo AGENTS.md mục 12: goals, body ≥ 2500 ký tự (kết bằng "### Liên hệ phỏng vấn"), 1–2 bài tập **Java thuần** tự chấm (chỉ JDK chuẩn, Java 17, không class public ngoài Main), tests ≥ 3 case deterministic, reference pass 100%, starter biên dịch được và không pass hết; 2–4 câu check; related là id câu hỏi có thật.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/lessons-osnet.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Them 2 bai hoc track osnet, id/order noi tiep bai cuoi (lesson-osnet-017):
- lesson-osnet-018 (order 18): Connection pool nhin tu TCP - gioi han, timeout khi muon, tra ket noi hong va kiem tra suc khoe. Bai tap mo phong TcpConnectionPool (tao lazily, borrow tra null neu het slot, return broken huy va tao thay the, quet ket noi bo quenn).
- lesson-osnet-019 (order 19): I/O multiplexing - mot event loop phuc vu nhieu ket noi khong chan so voi thread-per-connection. Bai tap mo phong EventLoop (dang ky quan tam doc/ghi, danh dau san sang, xu ly FIFO, ghi mot phan).

Ket qua kiem tra:
- node --check js/data/lessons-osnet.js: OK
- node scripts/build-light-index.js: OK (sinh lai index-light.js)
- node scripts/test-lessons.js lesson-osnet-018: 5/5 PASS
- node scripts/test-lessons.js lesson-osnet-019: 5/5 PASS
- node scripts/validate.js: khong bao loi ve lessons-osnet.js. Co mot LOI chua co lien quan: labs-thread-test.js chua khai bao trong data-manifest.js (file chua duoc theo doi, khong thuoc file cua task nay, khong sua theo quy tắc chi sua file so huu).
Reviewed-by: kilo (T4064R)
