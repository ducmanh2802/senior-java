# T3770 — 2 debug lab (gc) vào labs-gc.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-gc.js`
After: T3726

Đọc AGENTS.md mục 10 (Debug lab) và HẾT các lab trong `js/data/labs-gc.js` để không trùng tình huống. id `lab-gc-NNN` nối tiếp số lớn nhất. Thêm **2 lab** level senior:

(1) **Pause dài với Parallel GC trên heap lớn**: GC log JDK 17 "Pause Full (Ergonomics)" 4.2s trên heap 24G, p99 API 5s; sửa chuyển G1/ZGC, MaxGCPauseMillis. (2) **Allocation rate cao do ghép chuỗi log**: GC log Pause Young mỗi 300ms, JFR allocation top là StringBuilder từ log.debug ghép chuỗi; sửa placeholder {} và isDebugEnabled.

> Vòng 9 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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

- Thêm 2 lab senior vào `js/data/labs-gc.js` (id nối tiếp 062, 063; tổng gc 61 → 63): `lab-gc-062` (config drift — một nửa pod còn sót template Parallel GC cũ trên heap 24 GB, Pause Full (Ergonomics) 4,2 s, p99 5 s, sửa bằng hợp nhất cấu hình G1 + MaxGCPauseMillis, kiểm tra collector lúc khởi động, alert theo pod) và `lab-gc-063` (retry storm khi downstream chậm: log.debug nối payload 240 KB mỗi attempt, allocation 1,05 GB/s, young GC mỗi 300 ms, sửa bằng bỏ payload khỏi log + placeholder/guard isDebugEnabled + deadline tổng/jitter).
- Góc chọn khác các lab đã có (vòng bão hoà): Parallel GC đã có ở lab-gc-026/030/036/056 (batch/ergonomics/CFS) nên chọn góc config drift giữa hai Deployment cùng selector; ghép chuỗi log đã có ở lab-gc-005/011/027/031/047/057 (mapper trong log, vòng lặp item, level DEBUG bật) nên chọn góc retry storm nhân allocation của `PaymentClient.callWithRetry`.
- Đã chạy `node --check js/data/labs-gc.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → `OK — không có lỗi.` (cảnh báo còn lại là của file khác: q-frontend ngắn, path/index cũ) và `node scripts/check-owned.js tasks/T3770-auto-labs-gc.md` → `check-owned: OK`. Không commit.
Reviewed-by: kilo (T3770R)
