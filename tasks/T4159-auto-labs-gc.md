# T4159 — 2 debug lab (gc) vào labs-gc.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-gc.js`
After: T4109

Đọc AGENTS.md mục 10 (Debug lab) và HẾT các lab trong `js/data/labs-gc.js` để không trùng tình huống. id `lab-gc-NNN` nối tiếp số lớn nhất. Thêm **2 lab** level senior:

(1) **Pause dài với Parallel GC trên heap lớn**: GC log JDK 17 "Pause Full (Ergonomics)" 4.2s trên heap 24G, p99 API 5s; sửa chuyển G1/ZGC, MaxGCPauseMillis. (2) **Allocation rate cao do ghép chuỗi log**: GC log Pause Young mỗi 300ms, JFR allocation top là StringBuilder từ log.debug ghép chuỗi; sửa placeholder {} và isDebugEnabled.

> Vòng 12 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
- Đã thêm 2 lab level senior: `lab-gc-074` (G1 MaxGCPauseMillis 20 ms → pause ngắn nhưng GC Worker tăng ~2,5–3 core, CPU 7,6/8, throughput -40%) và `lab-gc-075` (cached thread pool không giới hạn → 11.842 thread, stack native ~2,1 GB, pod OOMKilled exit 137 dù heap 1,45/2 GB).
- Vòng 12: hai tình huống trong mô tả đã có sẵn — `lab-gc-068` (Full GC Ergonomics 4,2 s Parallel GC heap 24 GB) và `lab-gc-069`/`lab-gc-071` (log.debug/StringBuilder allocation). Theo luật chọn góc chưa có, 074 lấy góc MaxGCPauseMillis quá thấp làm GC bão hoà CPU/throughput (pause vẫn ngắn), 075 lấy góc thread stack/unbounded pool OOMKilled native (không phải direct buffer như lab-gc-004). Không viết về chủ đề đã bão hoà trong luật.
- Kiểm tra: `node --check` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4159-auto-labs-gc.md` → `check-owned: OK`. Đếm id `lab-gc-`: 73 trước → 75 sau. `git diff --numstat -- js/data/labs-gc.js`: 345 insertions, 0 deletions (chỉ thêm). Không commit.
- `node scripts/build-light-index.js` đã sinh lại `js/data/index-light.js` (file sinh tự động, gồm thêm lab 074/075 và dữ liệu của agent khác đang worktree); không sửa tay.
Reviewed-by: kilo (T4159R)
