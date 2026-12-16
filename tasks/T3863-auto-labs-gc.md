# T3863 — 2 debug lab (gc) vào labs-gc.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-gc.js`
After: T3820

Đọc AGENTS.md mục 10 (Debug lab) và HẾT các lab trong `js/data/labs-gc.js` để không trùng tình huống. id `lab-gc-NNN` nối tiếp số lớn nhất. Thêm **2 lab** level senior:

(1) **Pause dài với Parallel GC trên heap lớn**: GC log JDK 17 "Pause Full (Ergonomics)" 4.2s trên heap 24G, p99 API 5s; sửa chuyển G1/ZGC, MaxGCPauseMillis. (2) **Allocation rate cao do ghép chuỗi log**: GC log Pause Young mỗi 300ms, JFR allocation top là StringBuilder từ log.debug ghép chuỗi; sửa placeholder {} và isDebugEnabled.

> Vòng 10 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

Đã thêm 2 lab GC senior vào js/data/labs-gc.js (id lab-gc-066, lab-gc-067, nối tiếp max id lab-gc-065):
- lab-gc-066: System.gc() gọi trực tiếp từ agent giám sát gây Full GC (Pause Full/System) mỗi 5 phút, heap 24G. Sửa: -XX:+DisableExplicitGC, tìm và xóa gọi System.gc(), cấu hình agent không gọi GC định kỳ.
- lab-gc-067: Lớp có finalize() tạo hàng triệu đối tượng, hàng đợi Finalizer tràn, Old Gen tăng và Full GC (Allocation Failure) lặp. Sửa: bỏ finalize(), dùng try-with-resources/AutoCloseable hoặc Cleaner (Java 9+).

Chủ đề đã chọn tránh các góc đã có trong file (promotion failed lab-gc-058, WeakHashMap lab-gc-059, humongous lab-gc-060/064, metaspace classloader lab-gc-061/065, Parallel vs G1 config drift lab-gc-062, StringBuilder log.debug lab-gc-063) và các chủ đề bão hoà (không dùng circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket, cache stampede, keyset/OFFSET phân trang, virtual threads, 4 golden signals).

Validate: node --check OK, node scripts/build-light-index.js OK, node scripts/validate.js → OK — không có lỗi.
Reviewed-by: kilo (T3863R)
