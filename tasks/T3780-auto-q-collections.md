# T3780 — 3 câu hỏi Senior Java (collections) vào q-java.js

Status: DONE
Agent: kilo
Owns: `js/data/q-java.js`
After: T3766

Thêm **3 câu hỏi phỏng vấn mới** (topic: collections) vào `js/data/q-java.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-java.js`); đọc danh sách để **không trùng ý**.

Chủ đề: cache LRU trong bộ nhớ (LinkedHashMap accessOrder + removeEldestEntry) và giới hạn khi đa luồng, đếm top-K sản phẩm bán chạy trong luồng sự kiện (HashMap + PriorityQueue), Collections.unmodifiableList vs List.copyOf vs List.of khi trả về từ API.

> **Tỉ lệ level:** ít nhất 40% số câu phải là `level: 'mid'` (câu nền tảng Senior phải nắm chắc: cơ chế cơ bản, so sánh 2 lựa chọn, lỗi phổ biến), phần còn lại senior/lead.

> Vòng 9 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm 3 câu hỏi mới vào js/data/q-java.js, appended sau collections-070, trước dòng `);`:
- collections-071 (mid): LRU cache bằng LinkedHashMap accessOrder — góc chưa có: containsKey, computeIfAbsent, replace KHÔNG cập nhật access-order nên key hot bị evict sớm; cách dùng get() trực tiếp rồi put khi miss. Khác collections-058/061 (đa luồng/Caffeine).
- collections-072 (mid): top-5 sản phẩm theo DOANH THU (BigDecimal) từ luồng đơn hàng; min-heap tăng dần, xử lý entry stale, tie-break theo mã sản phẩm; lý do tiền tệ phải dùng BigDecimal không phải double. Khác collections-069 (top-K số lượng theo danh mục), 059 (rebuild mỗi cửa sổ + gộp shard), 062 (batch ngày).
- collections-073 (lead): Map.copyOf vs Collections.unmodifiableMap — bản copy shallow không bảo vệ value mutable; Map.copyOf từ chối null key và null value; trả record value immutable. Khác collections-070 (chỉ về danh sách List).

Tỷ lệ level: 2 mid + 1 lead (thỏa mãn "≥40% mid" và "1 câu lead" với 3 câu).

Kiểm tra: node --check js/data/q-java.js OK; validate.js không báo lỗi nào của q-java.js (check-owned: OK). build-light-index.js KHÔNG chạy được do q-scenario.js (của tác vụ T3784 trong worktree chung) đang bị lỗi cú pháp — tôi không chạm file của người khác (luật 3); index-light.js cần build lại sau khi q-scenario.js được khôi phục, rồi chạy validate lại.
Reviewed-by: kilo (T3780R)
