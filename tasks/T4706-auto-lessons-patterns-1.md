# T4706 — 2 bài học Design Pattern (Strategy, Observer) vào lessons-patterns.js

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial fact-check subagent + integrator check)
Owns: `js/data/lessons-patterns.js`

Thêm **2 bài học mới** (track `patterns`, dự kiến `lesson-patterns-016` và `lesson-patterns-017`; kiểm tra số lớn nhất thực tế). **Tiêu đề BẮT BUỘC bắt đầu bằng tên pattern GoF** (ví dụ "Strategy: …", "Observer: …") theo AGENTS.md mục 18 để tab `#/clean/patterns` tự gắn link. Đọc kỹ bài mẫu `lesson-collections-001` và 10 bài hiện có trong `lessons-patterns.js` để không trùng.

Nội dung:
1. **Strategy**: thay chuỗi if/else theo loại phí/kênh thanh toán bằng Strategy + Context; chọn implementation qua cấu hình/DI/Factory; so sánh với State và Factory Method; khi nào Strategy là over-engineering. Bài tập Java thuần: tính phí giao dịch theo nhiều chính sách, thêm chính sách mới không sửa hàm tính.
2. **Observer**: đăng ký theo dõi và phát sự kiện trong bộ nhớ; thứ tự gọi listener, lỗi một listener không làm hỏng listener khác, listener leak khi quên unsubscribe; liên hệ Spring `ApplicationEventPublisher`/`@EventListener` và pub/sub qua message broker (chỉ nguyên lý). Bài tập Java thuần: event bus có subscribe/unsubscribe, đảm bảo gỡ listener và phát đúng số lần.

Mỗi bài theo AGENTS.md mục 12: id `lesson-<track>-NNN` nối tiếp, `order` nối tiếp, level mid/senior, minutes 20–35, goals 2–5; body ≥ 2500 ký tự có các mục `###` giải thích từ gốc kèm ví dụ và kết bằng "### Liên hệ phỏng vấn"; 1–2 bài tập **Java 17 thuần** (chỉ JDK chuẩn, không Spring/thư viện ngoài; không class public ngoài Main; import chuẩn được harness tự thêm theo mục 12), starter biên dịch được với phần chưa làm ném UnsupportedOperationException("TODO"), tests ≥ 3 case xác định in PASS/FAIL và RESULT passed/total, reference pass 100%, explain lỗi hay gặp, hints ≥ 1; check 2–4 câu; related là id câu hỏi có thật trong ngân hàng (tìm bằng qtool list).

## Luật
- Đọc AGENTS.md trước (mục 4–6, 9, 10, 12, 16 tuỳ loại nội dung). **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ**; không lẫn chữ Trung/Nhật/Hàn.
- Trong nội dung đưa vào js/data: **không** dùng dấu huyền (backtick), **không** dùng chuỗi nội suy đô-la-mở-ngoặc của template literal; chỉ dùng markup AGENTS.md mục 5 (**đậm**, {{code}}, ###, bảng, ~~~java/sql/yaml/json/seq/flow).
- **Chỉ THÊM** nội dung mới vào đúng file Owns; không sửa mục đã có, không sửa file khác, không commit, không chạy git, không mở trình duyệt, không npm install.
- Trước khi viết: đọc nhanh nội dung hiện có của file/chủ đề để **không trùng ý** (qtool list/show, grep id + tiêu đề). Nếu ý được giao đã có, chọn góc gần nhất chưa có và ghi Notes.
- Kiến thức phải ĐÚNG: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa API/flag/giá trị mặc định/số liệu; không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm chuẩn bị phỏng vấn Senior/Lead: giải thích từ gốc, từng bước, VÌ SAO, ví dụ cụ thể có số liệu khớp nhau.
- Bài học: đọc kỹ mục 12 (starter phải biên dịch được; tests xác định; reference pass 100%; test-lessons chạy thật với JDK 17).

## Nghiệm thu
`node --check js/data/lessons-patterns.js`; chạy `node scripts/test-lessons.js <id-bài-mới>` cho từng bài mới (mỗi lệnh một id; chạy 3 lần) tới khi reference pass hết và starter biên dịch được nhưng không pass hết; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4706-auto-lessons-patterns-1.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes
- Đã thêm `lesson-patterns-016` (Strategy, order 16, body ~12.2k ký tự, 1 bài tập 9 test) và `lesson-patterns-017` (Observer, order 17, body ~15.0k ký tự, 1 bài tập 6 test); tiêu đề bắt đầu bằng tên pattern GoF, related id đều có thật.
- `node scripts/test-lessons.js` bị chặn bởi lỗi cú pháp của file không thuộc quyền sở hữu `js/data/lessons-design.js`; đã chạy kèm hook Node tạm ngoài repo chỉ bỏ qua file đó: cả 2 bài pass 3/3 lần (016: 9/9, 017: 6/6), starter biên dịch được và không pass hết.
- `node scripts/validate.js` không báo lỗi nào cho 2 bài mới; các lỗi còn lại thuộc file/index khác không sở hữu. Không đổi Status/Agent/Owns theo yêu cầu.

Reviewed-by: kilo (T4706R)
Verify-failed (đã xử lý 31/12/2026, Claude làm lại): 2026-12-26 20:56:50

### Claude (31/12/2026)
## Notes (T4706, Claude writer, làm lại trên bản HEAD)
- Đã thêm `lesson-patterns-016`: **Strategy: thay chuỗi if-else theo kênh thanh toán bằng các chính sách phí hoán đổi được, chọn qua registry, cấu hình hoặc DI**. Thông tin: mid, 30 phút, order 16, thân bài 12.393 ký tự.
  - Nội dung chính: vấn đề if-else theo kênh của ví hư cấu PayNhanh, sơ đồ ~~~flow Context/Strategy và ~~~seq luồng gọi, cách chọn strategy qua registry/cấu hình/Spring DI (gom `List` bean thành Map bằng `Collectors.toMap`, trùng key thì fail fast; giải thích vì sao không dùng tên bean làm key).
  - Có bảng Strategy vs State vs Factory Method, ví dụ trong JDK/Spring (Comparator, RejectedExecutionHandler, DelegatingPasswordEncoder), mục khi nào Strategy là over-engineering (kèm enum có method), các bẫy production và một ví dụ đời thực có số liệu.
  - Bài tập: FeePolicy với PercentFee (làm tròn nửa lên, có mức tối thiểu), FlatFee, FreeBelowFee và FeeCalculator dùng registry. Đăng ký trùng thì ném ISE, kênh lạ hoặc amount âm thì ném IAE; kênh BNPL được thêm bằng lambda mà không sửa Context. **10 test.**
  - check 3 câu (answer 0/2/3); related `patterns-004, patterns-020, patterns-008, patterns-003`; refs: video Geekific Strategy và refactoring.guru.
- Đã thêm `lesson-patterns-017`: **Observer: subject phát sự kiện cho nhiều listener — thứ tự gọi, cô lập lỗi, gỡ đăng ký, và liên hệ Spring event với message broker**. Thông tin: senior, 35 phút, order 17, thân bài 13.136 ký tự.
  - Nội dung chính: sơ đồ ~~~flow và ~~~seq cho trường hợp listener thứ hai lỗi, cùng 5 bẫy: lỗi một listener (kèm hành vi mặc định của SimpleApplicationEventMulticaster), thứ tự và @Order, re-entrancy/ConcurrentModificationException (cả trường hợp listener áp chót tự gỡ thì listener cuối bị bỏ qua âm thầm), listener leak (kèm bẫy WeakReference), thread/@Async.
  - Có bảng Observer tự viết vs Spring ApplicationEventPublisher/@EventListener/@TransactionalEventListener vs pub/sub qua broker (viết ở mức nguyên lý), mục khi nào không dùng Observer và một ví dụ đời thực về leak WebSocket.
  - Bài tập: EventBus với subscribe trả về Runnable hủy (idempotent, chỉ gỡ đúng bản đăng ký của nó), publish theo thứ tự trên snapshot, cô lập lỗi và trả về danh sách lỗi, listenerCount. Listener null bị từ chối ngay. Có vòng 1.000 request để kiểm tra không leak. **9 test.**
  - check 4 câu (answer 1/3/0/2); related `patterns-015, patterns-009, spring-016, spring-067`; refs: video Geekific Observer, refactoring.guru, 2 trang tài liệu Spring (events, transaction-bound events).
- Không trùng ý với 10 bài hiện có. Bài State (010) và SOLID (015) chỉ nhắc Strategy ở mức so sánh; bài này đi sâu vào registry/DI và bài tập phí.
- Code Java chỉ dùng JDK, không có class public ngoài Main, biên dịch với `--release 17`. Starter ném `UnsupportedOperationException("TODO")`.
- Đã thử các cài đặt ngây thơ để chắc test bắt được lỗi thật: ArrayList + `remove(listener)` + không try/catch chỉ đạt 4/9; CopyOnWriteArrayList + `remove(listener)` đạt 8/9 (rớt test hủy idempotent).
- `node --check js/data/lessons-patterns.js`: OK.
- `node scripts/test-lessons.js lesson-patterns-016`: chạy 3 lần, cả 3 lần reference 10/10, starter biên dịch được và không pass hết (0/10).
- `node scripts/test-lessons.js lesson-patterns-017`: chạy 3 lần, cả 3 lần reference 9/9, starter 0/9.
- `node scripts/qtool.js check js/data/lessons-patterns.js`: OK.
- `node scripts/build-light-index.js`: đã chạy.
- `node scripts/validate.js`: `OK — không có lỗi.` Không có lỗi hay cảnh báo nào nhắc tới file hoặc id của task này. Cảnh báo PATH có sẵn từ trước (192 bài chưa nằm trong PATH) đề nghị integrator xem xét đưa 016/017 vào path.js.
- `check-owned.js` không chạy được trong vrepo vì vrepo không phải git repo và không có file task. Cần chạy lại trong d:/Senior khi tích hợp.

### Review phản biện

| id | lỗi | đã sửa |
|---|---|---|
| lesson-patterns-017 | Test gap: the leak test only checked listenerCount(). A broken EventBus whose cancel just set an 'inactive' flag and never removed the registration still passed 9/9. The bus kept 1000 strong references to cancelled listeners, which is exactly the unsubscribe leak the lesson teaches. | Added a helper retained(bus) to the tests. It uses reflection to add up the sizes of the EventBus Collection and Map fields plus the non-null cells of its array fields. The leak test now records a baseline after the long-lived subscribe and fails if, after the 1000 subscribe/cancel loop, the bus holds more than 100 extra elements. Mutant m6 now fails with 'bus still holds 1000 cancelled registrations'. Two other correct designs still pass 9/9: a LinkedHashMap<Long, Listener> with a synchronized snapshot, and a manual copy-on-write array. |
| lesson-patterns-017 | Test gap: the prompt requires publish to return the exceptions 'theo thứ tự xảy ra', but the test had only one failing listener. An implementation that returned the errors in reverse order still passed 9/9. | The failing-listener test now has two failing listeners, loyalty (IllegalStateException) and sms (IllegalArgumentException). It checks that the calls are [email, audit] and that the errors are ['loyalty down', 'sms down'] in that order. It was renamed to 'failing listeners do not stop the others, errors kept in order'. The reversed-order mutant now fails. |
| lesson-patterns-017 | The prompt did not say that cancel must physically remove the registration, so the new reflection-based leak test would surprise learners. Explain also lacked this common mistake. | The prompt now says the leak test uses reflection to count elements in the Collection, Map and array fields of EventBus, so cancel must remove the registration and not just mark it 'inactive'. Added a 'Hủy bằng cờ inactive mà không gỡ khỏi danh sách' bullet to the explain section's list of common mistakes. |
| lesson-patterns-016 | Weak test and an unsupported claim. Explain said double + Math.round 'dễ lệch' but gave no example, and no test caught the common double approach Math.round(amount * (basisPoints / 10_000.0)). | Found a real case: 110 bps of 11.500 đ is exactly 126,5 đ, but 11_500 * 0.011 = 126.49999999999999, so Math.round gives 126 instead of 127 (checked in IEEE doubles; Java gives the same). Added eq(127L, new PercentFee(110, 0).feeFor(11_500)) to the rounding test (test count stays 10). Added this example to the prompt with advice to use integer math only. Replaced the vague explain bullet with this concrete case. The double mutant now fails 9/10. amount*bps/10_000.0 is still accepted, because exact .5 quotients are representable in a double, so it gives correct results. |
| lesson-patterns-016 | The explain for check question 1 read 'Các Concrete Strategy độc lập, không biết nhau (đó là đặc điểm của State...)'. Grammatically this says being independent is the State trait, which inverts the meaning. | Reworded to 'không tham chiếu lẫn nhau (biết và chuyển sang class kế tiếp là đặc điểm của State, không phải Strategy)'. |
| lesson-patterns-017 | Imprecise threading advice in the body (Bẫy 3) and the explain. They said copying with new ArrayList<>(listeners) only needs the modifications synchronized. With several threads, the copy itself must hold the same lock, or it can throw ConcurrentModificationException or see a torn state. | Both places now say: if several threads use the bus, the copy step, subscribe and cancel must all hold one lock. |
| lesson-patterns-017 | Bẫy 4 said a listener lambda 'giữ luôn cả object bao quanh'. That is wrong for lambdas: a lambda captures only the variables it uses, and captures this only if its body uses instance members. Anonymous inner classes always capture the enclosing instance. | Rewrote the sentence: a lambda keeps the variables it captures (e.g. session) and also this if its body uses fields or methods of the enclosing object; a non-static anonymous inner class always keeps the enclosing object. |
| lesson-patterns-017 | Comparison table, broker column, 'Thứ tự' row: 'Chỉ đảm bảo trong một partition hoặc một queue' overstates the guarantee. A queue with several competing consumers, or with redelivery, does not keep processing order. | Changed to 'Thường chỉ trong một partition, hoặc một queue có một consumer'. |
| lesson-patterns-016/017 | The writer's mutation claims were checked on only a few broken implementations. | Ran 16 broken implementations (mutants) through a separate harness in D:/tmp-claude/wf-T4706r/. For 016: put-overwrite, truncating division, <= threshold, else-return-0, missing negative check, and the double rate. For 017: ArrayList without try/catch, index loop, try/catch around the whole loop, no null check, soft-cancel leak, removeIf by listener, reversed errors, LIFO order, CopyOnWriteArraySet. Every wrong one now fails at least one test. The only one that still passes for 016 (amount*bps/10_000.0) gives correct results. |

**Còn lưu ý (không chặn):**
- Topic overlap with another file: js/data/lessons-design.js already has several Strategy fee-by-channel lessons, mainly lesson-design-009, -019 and -027 (Strategy + Factory/Registry, duplicate key throws ISE, unknown channel throws IAE). lesson-patterns-016 covers the same topic in a different track (patterns vs design). The task spec mandates this topic, and the exercise differs (long VND, basis points with half-up rounding, min fee, FreeBelow threshold, lambda plug-in, State/Factory Method comparison, over-engineering section). The integrator may still want to cross-link or accept the overlap. lesson-design-033 (Observer, WeatherData) is basic and does not overlap with 017's error isolation, re-entrancy and leak content.
- The header comment of lessons-patterns.js (HEAD content, not touched) says lesson-patterns-001..005 (Strategy, Decorator, Observer, Template Method, Builder, T3582) exist, but they are not in the file. 016/017 now effectively cover Strategy and Observer. The integrator may want to fix the header and add '016..017: Strategy, Observer (T4706)'. I did not do it because it would break the append-only diff.
- The 017 leak test reaches into EventBus fields by reflection (Collection, Map, array). It is deterministic and works on JDK 17 and 21 (same unnamed module). A bus that stores registrations in a custom linked structure would not be counted, so the test can miss a leak there, but it never false-fails.
- check-owned.js cannot run in vrepo (not a git repo, no task file). It must be run in d:/Senior at integration: node scripts/check-owned.js tasks/T4706-auto-lessons-patterns-1.md. The task file Notes still describe the old lost kilo attempt (016: 9 tests, 017: 6 tests). The integrator should replace them with the writer's notes plus these fixes: 016 has 10 tests, 017 has 9 tests, with the strengthened rounding, error-order and leak checks.
- validate still warns that 016/017 are not in path.js (an existing PATH warning). Adding them to path.js is up to the integrator.
