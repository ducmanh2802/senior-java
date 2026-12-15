# T3817R — Fact-check nội dung mới của T3817

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3817 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Không có lỗi kiến thức trong phần mới của T3817 (diff 66 dòng trên `js/data/q-concurrency-jvm.js`); không sửa file sở hữu. Đã kiểm chứng từng claim mới theo id:
  - jvm-007: `DriverManager` do PlatformClassLoader nạp (đã chạy thử JDK 17: `jdk.internal.loader.ClassLoaders$PlatformClassLoader`), thứ tự parent delegation application → platform → bootstrap đúng.
  - jvm-008/jvm-009: C1/C2 + deoptimize, escape analysis, time-to-safepoint, humongous ≥ nửa region — đúng.
  - jvm-010: header 12 byte + int 4 = 16 byte cho Integer; compact strings (Java 9, Latin-1 1 byte/ký tự) — đúng.
  - jvm-011: generational là mặc định từ JDK 23 (JEP 474), JDK 24 obsolete cờ `ZGenerational` (JEP 490) — đúng.
  - jvm-012: `jfr view` thêm ở JDK 21; `maxage`/`maxsize` tự xoá chunk cũ — đúng.
  - jvm-013/jvm-014/jvm-015/jvm-016: dominator/Path to GC Roots/merge shortest paths trong MAT; `VM.metaspace`, `MALLOC_ARENA_MAX`, SerialGC trên pod 1 CPU; soft/weak/phantom + Cleaner từ JDK 9 — đúng.
  - jvm-017/jvm-018: AppCDS/Spring AOT/CRaC (Azul Zulu, BellSoft Liberica có CRaC)/native image; async-profiler wall/lock/alloc và safepoint bias — đúng.
  - jvm-019/jvm-020/jvm-021/jvm-023: JDK/JRE từ Java 11, GC roots, tenuring tối đa 15 (4 bit), `-Xlog:gc+age` được JVM chấp nhận (đã thử JDK 17), Generational ZGC concurrent + load barrier — đúng.
  - jvm-022: StackOverflowError và OutOfMemoryError đều kế thừa `VirtualMachineError` (đã chạy thử JDK 17); phân biệt OOMKilled exit 137 đúng.
  - concurrency-116: thêm kiểm tra null trong `offer` khớp `put`, ném NullPointerException — đúng.
  - concurrency-117: sửa typo "ver hai" → "thứ hai"; mô tả Sleeper/Clock giả — đúng.
  - concurrency-118: `nextNanos = Math.max(now, cur.lastNanos())` giữ bất biến mốc thời gian không đi ngược, khớp `elapsed` đã chặn ≥ 0 — đúng.
- Không thấy ký tự Trung/Nhật/Hàn hay lỗi markup trong phần mới.
- Nghiệm thu: `node scripts/check-owned.js tasks/T3817R-review.md` → `check-owned: OK (js/data/q-concurrency-jvm.js)`. `node scripts/validate.js` toàn repo hiện đỏ ở các file ngoài phạm vi sở hữu (lessons-design.js, lessons-architecture.js, projects.js, path.js, index-light.js — worktree dùng chung đang có thay đổi chưa commit của agent khác; `bash scripts/verify-staged.sh HEAD` → OK). File sở hữu không có lỗi validate nào.
