# T2990 — 2 debug lab (gc) vào labs-gc.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-gc.js`
After: T2958

Đọc AGENTS.md mục 10 (Debug lab) và HẾT các lab trong `js/data/labs-gc.js` để không trùng tình huống. id `lab-gc-NNN` nối tiếp số lớn nhất. Thêm **2 lab** level senior:

(1) **Humongous allocation trên G1**: GC log JDK 17 có nhiều "Pause Young (Concurrent Start) (G1 Humongous Allocation)", region size 4M, mảng byte 3MB từ export Excel; sửa: stream export, tăng G1HeapRegionSize. (2) **Metaspace tăng mãi do tạo class động**: log "Metaspace" tăng sau mỗi lần reload script/Groovy, Full GC (Metadata GC Threshold); sửa cache class/classloader.

> Vòng 6 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Artifact phải giống THẬT (đúng định dạng jstack / GC log JDK 17+ / EXPLAIN PostgreSQL / log Spring Boot) và **tự nhất quán**: tên thread, lock id `<0x...>`, timestamp, số liệu khớp nhau và khớp `answer`. `answer` có ### Nguyên nhân gốc / ### Dẫn chứng (trích dòng cụ thể) / ### Cách sửa / ### Phòng ngừa; rubric ≥ 3 ý; hints ≥ 2.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/labs-gc.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 2 lab level senior vào `js/data/labs-gc.js` (id nối tiếp max cũ là lab-gc-047):
  - **lab-gc-048** — Humongous allocation trên G1 với **region 4M** (ngưỡng 2M), mảng `byte[]` 3MB từ export Excel; 10 request song song → ~300 region humongous (1200MB) đẩy old gen vượt IHOP 45% → **nhiều `Pause Young (Concurrent Start) (G1 Humongous Allocation)` + 3 `Concurrent Mark Cycle`, KHÔNG có Pause Full**; chứng minh không leak (GC(515) 300→8 region, heap về 1532MB); sửa: stream `StreamingResponseBody`, bulkhead, `G1HeapRegionSize=8m` (giảm triệu chứng).
  - **lab-gc-049** — Metaspace OOM do **biên dịch Java lúc chạy bằng `javax.tools.JavaCompiler`**: endpoint preview dùng id `preview-<UUID>` làm key cho `static` cache dùng chung → mỗi lần bấm Thử sinh 1 class mới qua `RuleClassLoader` mới, `unloaded=0`; 28.417 loader, classes_loaded 20238→52116; sửa: tách preview (loader dùng-một-lần), cache theo hash + giới hạn, đổi thế hệ; không tăng `MaxMetaspaceSize`.
- Góc khác các lab gc đã có (001/009/013 dùng region 2M + file lớn nhiều region + Full GC; 003/010/015 dùng Groovy/Nashorn): 048 dùng region 4M + object 1 region + KHÔNG Full GC; 049 dùng javac API + lỗi id preview duy nhất.
- Artifact tự nhất quán (region 4M, 1024 region, IHOP 1843MB, old_after_gc 1500→2700→1532; 28.417 loader × 5120B ≈ 139MB; 256m Metaspace).
- `node --check js/data/labs-gc.js` OK; `node scripts/build-light-index.js` đã chạy; `node scripts/validate.js labs-gc.js` → **OK — không có lỗi** (gc 47→49).
- `node scripts/validate.js` (toàn bộ) vẫn còn lỗi ở file KHÁC không thuộc task này (q-java.js, bugs.js, lessons-*.js, quiz-autotest.js, undefined.js) — không sửa theo luật 3.
- Không commit.
Reviewed-by: kilo (T2990R)
