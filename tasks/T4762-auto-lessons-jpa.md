# T4762 — 2 bài học (jpa) vào lessons-jpa.js

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial fact-check subagent + integrator check)
Owns: `js/data/lessons-jpa.js`
After: T4134

Thêm **2 bài học mới** (track `jpa`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) Persistence context và dirty checking — bài tập tự viết "persistence context" nhỏ lưu snapshot và sinh UPDATE chỉ cho field đổi; (2) Optimistic locking với @Version — bài tập mô phỏng 2 transaction cập nhật cùng bản ghi, phát hiện xung đột và retry.

> Vòng 14 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals, graceful shutdown / preStop / readiness-liveness probe (track devops đã có 12 bài, tới lesson-devops-035). Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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
`node --check js/data/lessons-jpa.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

### Claude (31/12/2026)
## Notes (T4762)

**Đã thêm** vào `js/data/lessons-jpa.js` (chỉ chèn trước `);` cuối file; diff so với HEAD có 0 dòng bị xoá và 455 dòng thêm; số bài 45 lên 47):

- `lesson-jpa-046` (order 46, mid, 30 phút): **equals/hashCode của entity: persistence context bảo đảm identity tới đâu, id sinh tự động và proxy**. Body 11.287 ký tự. Có bảng ==/equals theo tình huống, ~~~seq "dòng đơn hàng biến mất khỏi HashSet", công thức equals/hashCode an toàn (instanceof, getId(), hashCode hằng), bảng lựa chọn (natural id, UUID, Lombok), quy tắc isNew của Spring Data (Persistable, rồi @Version kiểu wrapper, rồi id), ví dụ đời thực, trả lời mẫu, Senior tip; kết bằng "### Liên hệ phỏng vấn".
  - Bài tập 1 "OrderLine.equals/hashCode: sống sót qua persist và proxy": 8 test (persist làm đổi id, hai entity mới phân biệt, cùng id ở hai context, proxy theo cả hai chiều, equals không làm proxy phải tải).
  - Bài tập 2 "save() của Spring Data: persist hay merge, đếm câu SQL": 6 test (id tự gán dẫn tới SELECT+INSERT, version null tức là entity mới, Persistable, 1000 entity cho 2000 câu so với 1000 câu).
  - check có 4 câu (đáp án 2,0,3,1). related: jpa-009, jpa-019, jpa-002.
- `lesson-jpa-047` (order 47, senior, 35 phút): **@Version khi flush bằng JDBC batch: kiểm tra row count từng câu và lúc xung đột bị lọt**. Body 10.826 ký tự. Có bảng giá trị phần tử của executeBatch (1/0/>1/-2/-3) kèm việc Hibernate 6 làm với từng giá trị, batch_versioned_data, yaml Spring Boot, ~~~seq chunk 200 sản phẩm, thiết kế job theo chunk và retry ngoài transaction, bảng kích thước chunk, những thứ làm batch vỡ nhỏ (@DynamicUpdate, order_updates, bulk JPQL).
  - Bài tập "BatchFlusher: kiểm tra row count từng phần tử, rollback khi lệch": 7 test (3 round trip với batch 50, xung đột ở lô 1 và lô 2 làm rollback toàn bộ, tắt batch thì chạy từng câu, driver trả -2 làm lọt xung đột, đặt cờ false thì phát hiện lại, lô cuối lẻ).
  - check có 4 câu (đáp án 1,3,0,2). related: jpa-076, jpa-024, jpa-034, jpa-004.

**Chọn góc:** dirty checking và snapshot (008, 014, 019, 021, 031, 042, 044), @Version và retry (003, 011, 018, 022, 032, 043, 045), bulk update (020), FORCE_INCREMENT (030, 040), flush mode (025, 039), merge và persist (013, 035) đều đã có. Hai góc chưa có:
1. equals/hashCode và giới hạn identity của persistence context. Trước đây chỉ được nhắc như pitfall ở 004, 006, 033.
2. Cơ chế row count của optimistic lock trong JDBC batch. Cụm `batch_versioned_data` và `SUCCESS_NO_INFO` có 0 lần xuất hiện trong các bài học.

**Kiểm chứng kiến thức (đã đọc nguồn chính thức):**
- Javadoc Hibernate 6.6 `BatchSettings`: BATCH_VERSIONED_DATA "Generally true, though can vary based on Dialect"; ORDER_UPDATES mặc định false.
- Mã nguồn Hibernate 6.6 `Expectations.checkBatched`: -2 chỉ ghi `LOG.debugf`; -3 ném `BatchFailedException`; số hàng nhỏ hơn mong đợi ném `StaleStateException`; lớn hơn ném `BatchedTooManyRowsAffectedException`.
- Mã nguồn Hibernate 6.6 `BasicLazyInitializer`: entity có override equals thì lời gọi equals/hashCode được chuyển sang object thật; gọi getter id khi proxy chưa khởi tạo thì trả id mà không initialize.

**Đề xuất cho integrator (file không thuộc task này):** đáp án `jpa-076` trong `q-spring-data.js` viết "Theo mặc định nó tắt batching cho loại này" về `batch_versioned_data`. Điều này mâu thuẫn với javadoc Hibernate 6 (mặc định thường là true, tuỳ Dialect). Nên sửa câu đó.

**Kết quả kiểm tra:**
- `node --check js/data/lessons-jpa.js`: OK.
- `node scripts/test-lessons.js lesson-jpa-046` chạy 3 lần: lần nào cũng RESULT 8/8 và 6/6, "Lesson exercises OK: 2/2".
- `node scripts/test-lessons.js lesson-jpa-047` chạy 3 lần: lần nào cũng RESULT 7/7, "OK: 1/1".
- Starter biên dịch được, 0 test pass. Đã thử thêm các lời giải sai hay gặp: Objects.hash(id) với getClass() chỉ pass 4/8; đọc field `other.id` pass 6/8. Nghĩa là test phân biệt được lời giải đúng và sai.
- `node scripts/build-light-index.js`: đã ghi index-light.js.
- `node scripts/validate.js`: "OK — không có lỗi.". Chỉ còn cảnh báo cũ về related-index/search-index, không liên quan file này.
- `find-nodiac.js`: không có dòng không dấu nào trong 2 bài mới.
- Không có ký tự Trung/Nhật/Hàn/Nga.
- `check-owned.js` không chạy được trong vrepo: script dùng `git diff` và vrepo không phải git repo. Các bước của nó đã được làm thủ công ở trên.

Script sinh bài và file Java nằm ở D:/tmp-claude/wf-T4762/ (gen.js, content046.js, content047.js, ex1..ex3, run.sh).

### Review phản biện

| id | lỗi | đã sửa |
|---|---|---|
| lesson-jpa-047 | The lesson treated hibernate.jdbc.batch_versioned_data as valid for every version: Tóm tắt, Bước 3, the yaml (shown for 'Spring Boot 3.x và 4.x'), Lỗi hay gặp, Trả lời mẫu, Liên hệ phỏng vấn 2 and check q2 all recommended setting it to false. Hibernate 7 removed the setting (commit 5958f3d, HHH-18621). It is absent from BatchSettings in 7.0 and 7.1, and the 7.1 AbstractMutationCoordinator.resolveBatchKeyAccess no longer reads it. So on Spring Boot 4.x the advice does nothing. | Marked the setting as Hibernate 6.x / Spring Boot 3.x only everywhere it appears. Added a 'Khác biệt phiên bản' paragraph: Hibernate 7 batches versioned entities like any other entity; the old key is ignored; with a driver that returns -2 the only options left are turning batching off for those writes or upgrading the driver. Updated the yaml comment, goal 2, Lỗi hay gặp, Trả lời mẫu (now 190 words), Liên hệ phỏng vấn 2, the check q2 option and explain, and the exercise prompt (the flag 'mô phỏng ... của Hibernate 6.x'). Renamed the table column to 'Hibernate 6/7 làm gì', because checkBatched is unchanged in 7.1. |
| lesson-jpa-047 | The lesson said @DynamicUpdate only splits batches because 'chuỗi SQL khác nhau thì không gom chung lô được' (body bullet, check q4, Liên hệ phỏng vấn 4). In the Hibernate 6.6 and 7.1 source, resolveBatchKeyAccess returns NoBatchKeyAccess for dynamicUpdate and for OptimisticLockStyle ALL/DIRTY. Those UPDATEs are never batched, even when every entity changes the same columns. @OptimisticLocking ALL/DIRTY was not mentioned at all. | Rewrote the bullet: Hibernate 6.6 and 7 do not batch UPDATEs of @DynamicUpdate entities, so each statement is its own round trip. Added a bullet for @OptimisticLocking(type = OptimisticLockType.ALL/DIRTY). Updated the correct option and explain of check q4 and Liên hệ phỏng vấn 4. The answer index stays 2. |
| lesson-jpa-046 | Exercise 2 (save() simulation) and the body taught that merge with no matching row always INSERTs. Since Hibernate 6.6 (Spring Boot 3.4+, and Hibernate 7 in Boot 4.x), merging an entity that is definitely detached (generated @Id, or a non-primitive @Version that is not null) throws OptimisticLockException when the row is missing. The 6.6 migration guide section 'Merge versioned entity when row is deleted' documents this. The reference INSERTed for a versioned entity in that case. Separately, the hint said 'Persistable trước, version sau', but no test checked that order. Doc had no factory that combines Persistable and version, so a version-first implementation passed. | Body: added a 'Lưu ý phiên bản' paragraph to the UUID/save section. Exercise 2: added the Doc.persistableVersioned factory and a simulated OptimisticLockException class (in both starter and reference). Reference: persist now seeds the version only when it is null (matches Hibernate's seedVersion); merge with a missing row now throws when the version is not null. Updated the prompt spec. Added a third hint. Added 2 tests: persistable_beats_version and detached_versioned_missing_row_throws (6 tests become 8). Added explain bullets for both. Mutation check with javac 17: starter 0/8, reference 8/8, version-checked-before-Persistable 7/8, old always-INSERT merge 7/8. |
| lesson-jpa-046 | The real-world example fixed the bug with 'một ArchUnit rule cấm @Data trên class @Entity'. Lombok annotations, including @Data, have RetentionPolicy.SOURCE, so they are not in bytecode and ArchUnit cannot see them. The fix described cannot work. | Replaced it with a lombok.config file in the entity package containing lombok.data.flagUsage = error (a real Lombok config key; lombok.config applies per directory). Added one sentence explaining why ArchUnit cannot do this. Also changed 'trong cùng phiên' to 'trong cùng một request (cùng persistence context)'. |
| lesson-jpa-046 | Check q3 was ambiguous: 'So một entity đã tải với proxy'. Direction matters. loaded.equals(proxy) is false (the class check fails, and the proxy's id field is null). proxy.equals(loaded) is delegated to the target: Hibernate initializes the proxy with a SELECT and the result is true. That is exactly distractor C, so a learner reading it the other way would be marked wrong. | The question now names loaded, proxy (from getReference, uninitialized) and asks what loaded.equals(proxy) returns. The answer stays index 3. The explain now covers the reverse direction, says why option C describes proxy.equals(loaded), and names the symmetry violation. |
| lesson-jpa-046 | Small inaccuracies. Check q4's explain said EntityExistsException 'chỉ xảy ra khi persist một entity đã tồn tại trong context', which overstates it. The ex1 prompt said every non-getId proxy call 'tăng loads', but loads only increments on the first initialization. | q4 explain now says EntityExistsException belongs to the persist path (duplicate id), while here save() calls merge. The ex1 prompt now says the proxy is initialized on the first such call (simulated SELECT, loads + 1). |

**Còn lưu ý (không chặn):**
- Proposal for the integrator, file not owned by T4762: jpa-009 in js/data/q-spring-data.js (around line 1630) recommends 'ArchUnit rule cấm @Data/@EqualsAndHashCode trên class @Entity'. This cannot work, because Lombok annotations are SOURCE-retention. Suggest replacing it with lombok.config (lombok.data.flagUsage = error, lombok.equalsAndHashCode.flagUsage = error).
- Proposal for the integrator: jpa-076 in q-spring-data.js. Besides the writer's note (it says batching of versioned data is off by default, but Hibernate 6 defaults to 'Generally true, though can vary based on Dialect'), it should also say that Hibernate 7 / Spring Boot 4.x removed hibernate.jdbc.batch_versioned_data (HHH-18621).
- Not verified at source level, so the text was kept to the verified scope: whether Hibernate 6.0–6.5 also refuses to batch @DynamicUpdate UPDATEs (only the 6.6 and 7.1 code was checked; the lesson now says '6.6 và 7'). Also not verified that Hibernate silently ignores the removed batch_versioned_data key in 7.x; this is believed true because Hibernate does not validate unknown hibernate.* properties.
- Lesson 047 seq diagram shows 'Hibernate --> Job: OptimisticLockingFailureException'. Strictly, Spring's JpaTransactionManager translates the Hibernate exception into that one. Left as is as an acceptable simplification.
- Lesson 046 overlaps in topic with question jpa-009 (same equals/hashCode advice). It is acceptable because the lesson teaches the topic in more depth with exercises, adds proxy and Spring Data isNew coverage, and lists jpa-009 in related.
- check-owned.js was not run because vrepo is not a git repo. Its steps were done by hand: node --check, test-lessons x3, foreign-character scan, find-nodiac, validate.
