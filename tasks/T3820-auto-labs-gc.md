# T3820 — 2 debug lab (gc) vào labs-gc.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-gc.js`
After: T3770

Đọc AGENTS.md mục 10 (Debug lab) và HẾT các lab trong `js/data/labs-gc.js` để không trùng tình huống. id `lab-gc-NNN` nối tiếp số lớn nhất. Thêm **2 lab** level senior:

(1) **Humongous allocation trên G1**: GC log JDK 17 có nhiều "Pause Young (Concurrent Start) (G1 Humongous Allocation)", region size 4M, mảng byte 3MB từ export Excel; sửa: stream export, tăng G1HeapRegionSize. (2) **Metaspace tăng mãi do tạo class động**: log "Metaspace" tăng sau mỗi lần reload script/Groovy, Full GC (Metadata GC Threshold); sửa cache class/classloader.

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

- **Đã thêm 2 lab vào `js/data/labs-gc.js` (63 → 65 bài, gc):**
  - `lab-gc-064`: **Cache file Excel trong static Map không TTL: mảng byte[] 3 MB humongous tích lũy 20 ngày, Full GC lặp.** Bối cảnh FinLedger report-export (Spring Boot 3.2, JDK 17.0.10, G1 region 4M). Góc mới: humongous không tự hết sau đợt export vì static Map là GC root giữ file mãi; metric theo ngày cached_files 48→512, heap sau GC 1920→3450 MB; dẫn chứng GC log `Pause Young (Concurrent Start) (G1 Humongous Allocation)`, `Pause Full (Allocation Failure) 1834.902ms` nhưng `Humongous regions: 512->512` không giảm. Sửa: ghi file ra đĩa/object storage + StreamingResponseBody (Map chỉ giữ Path), Caffeine maximumWeight+TTL nếu cache RAM; G1HeapRegionSize=16m và tăng heap 12 GB chỉ trì hoãn (dữ liệu tăng ~75 MB/ngày).
  - `lab-gc-065`: **DevTools bật trên staging: RestartClassLoader mới mỗi lần redeploy làm Metaspace tăng mãi, Full GC (Metadata GC Threshold) lặp.** Bối cảnh ShopVN price-engine staging; mỗi lần restart tạo RestartClassLoader mới chứa class cũ, DevTools giữ trong registry nên class không unload được; Metaspace 60M→100M→150M→200M→220M, Full GC (Metadata GC Threshold) mỗi 2 giờ không giảm. Artifact VM.classloader_stats có nhiều RestartClassLoader. Sửa: tắt DevTools trên staging/production (spring.devtools.restart.enabled=false); tăng heap không giúp vì Metaspace nằm ngoài heap.
- **Lý do chọn góc này:** Hai ý được giao đã có nhiều lab trùng (humongous Excel/byte[] 3 MB: lab-gc-001/024/032/048/060; Metaspace GroovyClassLoader mới mỗi lần: lab-gc-003/015/025/033/049/061). Theo ghi chú vòng 10 và bão hoà trong task, chọn hai góc chưa có: (1) humongous tích lũy dài hạn do static cache giữ file không TTL (không tự hết sau đợt, phân biệt bằng Humongous regions 512->512 sau Full GC); (2) Metaspace do DevTools RestartClassLoader (không phải Groovy, không tìm thấy "devtools" nào trong labs-gc.js trước khi thêm).
- **Kiểm tra số liệu:** Cả hai lab tự nhất quán số học: 512 file × 3 MB ≈ 1536 MB khớp mức tăng heap sau GC 1920→3450 MB (1530 MB); Metaspace tăng đúng chuỗi GC log 60M→220M gần MaxMetaspaceSize 256m với class space 12M→16M.
- **Nghiệm thu đã chạy:** `node --check js/data/labs-gc.js` OK. `node scripts/validate.js`: 2 lab mới không báo lỗi nào (markup, {{}} đều hợp lệ); còn 2 lỗi có sẵn từ trước không thuộc file sở hữu — `quiz-java.js` có lỗi cú pháp từ dòng 14730 và `index-light.js` cũ do build-light-index.js lỗi ở quiz-java.js (không sửa file integrator theo luật 3). Không commit, không sửa file khác ngoài `js/data/labs-gc.js` và file task này.

Reviewed-by: kilo (T3820R)
