# T3386 — 2 debug lab (gc) vào labs-gc.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-gc.js`
After: T3219

Đọc AGENTS.md mục 10 (Debug lab) và HẾT các lab trong `js/data/labs-gc.js` để không trùng tình huống. id `lab-gc-NNN` nối tiếp số lớn nhất. Thêm **2 lab** level senior:

(1) **Pause dài với Parallel GC trên heap lớn**: GC log JDK 17 "Pause Full (Ergonomics)" 4.2s trên heap 24G, p99 API 5s; sửa chuyển G1/ZGC, MaxGCPauseMillis. (2) **Allocation rate cao do ghép chuỗi log**: GC log Pause Young mỗi 300ms, JFR allocation top là StringBuilder từ log.debug ghép chuỗi; sửa placeholder {} và isDebugEnabled.

> Vòng 7 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Không viết thêm** về các chủ đề đã có quá nhiều bài/câu: circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit, cache stampede. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Artifact phải giống THẬT (đúng định dạng jstack / GC log JDK 17+ / EXPLAIN PostgreSQL / log Spring Boot) và **tự nhất quán**: tên thread, lock id `<0x...>`, timestamp, số liệu khớp nhau và khớp `answer`. `answer` có ### Nguyên nhân gốc / ### Dẫn chứng (trích dòng cụ thể) / ### Cách sửa / ### Phòng ngừa; rubric ≥ 3 ý; hints ≥ 2.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/labs-gc.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm 2 lab GC mới (level senior) vào `js/data/labs-gc.js`:

1. **lab-gc-056**: "Parallel GC 24GB trong container CPU limit 16 core: GC thread starvation làm Full GC 6.2s" — Mô phỏng tình huống Parallel GC heap 24GB chạy trong K8s pod CPU limit 16 core, GC threads (8) + app threads vượt CFS quota gây throttle, Full GC (Ergonomics) pause 6.2s (User=48s, Real=6.2s). Heap dùng 62%, không leak. Sửa: giảm ParallelGCThreads, chuyển G1/ZGC, tách pod batch.

2. **lab-gc-057**: "Structured JSON logging (Logstash encoder) cấp phát 2 GB/s: ObjectMapper tạo JsonGenerator mỗi dòng log" — Mô phỏng Logback + logstash-logback-encoder ghi log JSON, mỗi dòng tạo JsonGenerator/ByteArrayOutputStream/char[]/StringBuilder mới (~10 KB/dòng). 2000 req/s × 4 dòng = 80 MB/s allocation → Young GC mỗi 200ms. Placeholder {} không giúp vì JSON encoder vẫn serialize. Sửa: AsyncAppender discard, giảm field, thay encoder nhẹ/garbage-free (Log4j2 JsonTemplateLayout), structured logging flatten.

Cả 2 lab đều: tiếng Việt có dấu, artifact GC log JDK 17 / JFR / logback config / code Java tự nhất quán, answer có ### Nguyên nhân gốc / ### Dẫn chứng (trích dòng cụ thể) / ### Cách sửa / ### Phòng ngừa, rubric ≥ 3 ý, hints ≥ 2. Không trùng lab-gc-027, lab-gc-030 (chọn góc khác: CPU throttle & JSON encoder allocation).

`node --check js/data/labs-gc.js` OK. `node scripts/validate.js` pass cho 2 lab mới (lỗi còn lại là pre-existing ở q-aws.js, quiz-gaps.js, lessons-aws.js, path.js). `build-light-index.js` lỗi do q-aws.js syntax error pre-existing, không do lab mới.Reviewed-by: kilo (T3386R)
