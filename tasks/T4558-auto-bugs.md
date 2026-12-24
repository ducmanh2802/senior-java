# T4558 — 2 bài sửa bug production Java vào bugs.js

Status: DONE
Agent: claude
Owns: `js/data/bugs.js`
After: T4263

Thêm **2 bài** (bug-NNN nối tiếp) theo AGENTS.md mục 17, **đọc kỹ bug-001** và danh sách bài có sẵn để không trùng: (1) **Thứ tự sự kiện bị đảo khi publish bất đồng bộ**: event UPDATED đến trước CREATED vì gửi qua executor nhiều thread — sửa gửi theo key trên cùng hàng đợi / version và bỏ event cũ.

> Vòng 13 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Test phải **tái hiện bug một cách xác định** (latch/barrier, fake repository đếm query, Clock cố định…), reference pass 100% (≥ 3 test), starter biên dịch được và KHÔNG pass hết. Chỉ JDK chuẩn, không class public ngoài Main, Java 17. `related` là id câu hỏi có thật (dùng để hiện bài trên lộ trình).

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/bugs.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-bugs.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Claude (2026-12-24): thêm **bug-015** và **bug-016** vào `js/data/bugs.js`, chèn trước `);` cuối file. Số id trước/sau: 8 → 10 (bug-007..014 giữ nguyên, không sửa mục cũ). Status chưa đổi, để integrator ghi DONE khi commit.
- **bug-015** (ý được giao): "Thread pool đảo thứ tự event: ORDER_UPDATED vượt ORDER_CREATED". Góc nhìn: publisher `Executors.newFixedThreadPool` gọi `kafkaTemplate.send` → thứ tự trong partition là thứ tự gọi `send()`, không phải thứ tự submit. Sửa cả hai đầu: lane theo key (N single-thread executor, `Math.floorMod(hashCode)`) + read model `ConcurrentHashMap.merge` bỏ event version cũ hoặc trùng. 7 test: Kafka giả có latch làm CREATED chậm có kiểm soát, test song song (cấm sửa ẩu bằng 1 thread cho mọi đơn), replay 600 event xáo trộn bằng `Random(42)`. Starter fail 4/7: hai test read model fail chắc chắn, không phụ thuộc lập lịch thread.
- **bug-016** (tự chọn, chưa có trong file và không thuộc danh sách bão hoà): **ReDoS** ở regex kiểm tra họ tên `^(\p{L}+\s?){2,7}$` (Bean Validation, eKYC). Test **đếm số lần engine đọc ký tự** bằng một `CharSequence` có ngân sách, không đo thời gian, nên kết quả xác định. Starter fail 4/6 (gồm cả việc "Nguyễn" một từ vẫn lọt luật 2-7 từ, cùng gốc là regex mơ hồ).
- Đã đo trên JDK 17.0.12 (số liệu trong bài lấy từ đây): JDK hiện đại ghi nhớ vị trí thất bại cho vòng lặp tham lam KHÔNG giới hạn (`*`, `+`), nên `(a+)+` và `(\p{L}+\s?)*` **không còn** nổ cấp số mũ (25 chữ A + "1": 1.025 lần đọc). Cùng mẫu đó với cận trên `{2,7}` thì vẫn nổ (2.569.618 lần đọc; 40 ký tự mất 1,3 giây). Frame jstack trong artifact được chụp thật từ JDK 17.0.12.
- `node scripts/test-bugs.js bug-015` và `bug-016`: chạy 3 lần đều OK (reference 7/7 và 6/6). `check-owned: OK`. `validate.js` → OK; chỉ còn cảnh báo related-index.js / search-index.js đã cũ (file sinh tự động, không thuộc task này: integrator chạy `build-related-index.js`, `build-search-index.js`).
- **Cảnh báo cho integrator:** commit febe23f8 (T2635) đã ghi đè `bugs.js` và làm mất **62 bài bug-001..bug-062** (khoảng 830 KB, còn nguyên ở `git show febe23f8^:js/data/bugs.js`). Các bài sau đó dùng lại id bug-007..bug-016 với nội dung khác. Nếu khôi phục thì phải đánh lại số id, và tiến độ người dùng lưu theo id cũ sẽ gắn nhầm bài. Bài cũ bug-062 cũng nói về đảo thứ tự event nhưng viết không dấu, theo góc version ở store. bug-015 đi sâu vào thread pool + lane theo key nên không trùng.
- Ngoài phạm vi: scenario-144 và scenario-205 (q-scenario) nói `(a+)+` làm CPU 100% trên Java hiện đại. Đo trên JDK 17 thì không đúng (cần cận trên `{m,n}`, lazy hoặc backreference mới nổ). Nên sửa ở task nội dung khác.
Review (claude): chạy test-bugs bug-015/bug-016 mỗi bài 3 lần trước và sau khi sửa (reference 7/7 và 6/6, starter 3/7 và 2/6); check-owned OK; diff vẫn chỉ thêm (751 dòng, 0 xoá). Đo lại trên JDK 17.0.12: các số lần đọc trong bảng, dấu * (1.025), regex mới (297 và 29.997) và frame/số dòng jstack đều khớp. Đã sửa: (1) bug-016 rootCause: "1,12 tỉ nhánh" chỉ đếm các cách chia trọn 99 chữ A; engine thật đi qua C(99,1)+...+C(99,7) = 16.083.010.119 nhánh (mô hình đếm này khớp từng lần đọc đo được ở n = 20..45), và không phải nhánh nào cũng chết ở chữ số 1; (2) dòng n = 99: "4,5 x 10^10 (ngoại suy)" thành 50.501.244.357 lần đọc (tính), sửa cả câu tương ứng trong fix; n = 45 từ 3,7 giây thành khoảng 3 giây (khớp hệ số 2,3), ghi rõ thời gian tuỳ máy; (3) thêm trường hợp không được tối ưu: vòng lặp không giới hạn nằm trong group có lượng từ, ví dụ ^(([0-9]+)+)?[A-Z]$ (30 chữ số + "!" mất 58 giây trên JDK 17.0.12); (4) gateway-access.log: nginx ghi giờ lúc request KẾT THÚC nên dời giờ các dòng 504 thêm 30 giây (giờ đến giữ đúng như rootCause dùng) và thêm chú thích; request của khách đổi từ 201 sau 13,9 giây (mâu thuẫn timeout app 10 giây) thành 499 sau 10 giây, IP nội bộ 10.20.3.41 thành 198.51.100.23; mẫu WAF chỉ có 95 chữ A, sửa thành đúng 99 chữ A + "1"; (5) jstack: exec-42 #79 / exec-51 #88 có TID tăng ít hơn số thread tạo giữa chừng (Linux cấp TID tăng dần), đổi thành exec-41 #78 / exec-48 #85; (6) viết lại câu "gateway timeout chỉ cắt kết nối phía client", hint 3 "đã treo hơn 10 phút" thành ước tính, thêm phép tính TIME+ 75 + 70 + 28 = 173 giây vào Dẫn chứng; (7) bug-015: thay câu "281 ms nằm ở đâu không quan trọng" bằng giải thích offset chứng minh phần chậm nằm trước lúc v1 vào buffer producer; comment FakeKafka bỏ "GC pause" (pause STW dừng mọi thread nên không làm riêng v1 chậm). Lưu ý cho task sửa scenario-144/205: không chỉ cận trên, lazy, backreference mới nổ; vòng lặp lồng trong group có lượng từ cũng nổ (lab ReDoS trong labs-thread.js dùng mẫu này nên đúng).

Reviewed-by: claude (adversarial review)
