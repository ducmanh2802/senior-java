# T2926R — Fact-check nội dung mới của T2926

Status: DONE
Agent: opencode
Owns: `js/data/labs-gc.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2926 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Reviewed all 13 new GC labs (lab-gc-028 through lab-gc-040). All pass validation with no technical errors found.

Verified per lab:
- lab-gc-028: Humongous allocation from BufferedImage (G1 region 2MB → threshold 1MB, TYPE_INT_RGB int[] 8MB = 4 humongous regions, JFR weight 8.2MB/3.8MB matches, GC(113) proves no leak)
- lab-gc-029: Metaspace leak from prototype @Transactional + CGLIB (2500+ proxy classes, Metadata GC Threshold Full GC doesn't reclaim, static cache holds ClassLoaders)
- lab-gc-030: Parallel GC Ergonomics on 24GB heap (AdaptiveSizePolicy expands Old Gen 11G→19G, Full GC Ergonomics 4s, batch ends young GC reclaims 17.6G→1.2G)
- lab-gc-031: log.debug string concatenation allocation (SLF4J placeholder {} vs + concat, JFR StringBuilder 1.2GB+1.1GB, String 850MB+780MB, young GC 300ms)
- lab-gc-032: Excel export humongous from SXSSFWorkbook (windowSize=100 → _randomAccessWindow 3.1MB > 2MB threshold, 50 sheets + wb.write() + toByteArray() = 52 humongous/export, IHOP 45% triggers marking but Full GC first)
- lab-gc-033: Metaspace OOM Groovy script reload (static cache holds 50 GroovyClassLoader, each with loadedClasses Vector of 1.2M Script classes, MaxMetaspaceSize=1g doesn't help, compile-once cache Class best fix)
- lab-gc-034: GC overhead limit exceeded batch (5M transactions in List, 42 GB/min allocation, young GC 100ms reclaims only 20MB/3.2GB, 98% GC time <2% reclaim)
- lab-gc-035: G1 Concurrent Mode Failure (IHOP=45% → marking starts at 7.2GB, allocation rate 5GB/min too fast, marking interrupted → Full GC 3s, heap stable ~10GB)
- lab-gc-036: Parallel GC pause on 24GB heap (stop-the-world Full GC, fix with G1/ZGC + MaxGCPauseMillis)
- lab-gc-037: Allocation rate from log string concat (same issue as 031, fix with placeholder and isDebugEnabled)
- lab-gc-038: Direct memory leak (no MaxDirectMemorySize → defaults to -Xmx 4GB, DirectBuffer 4GB committed, container 8Gi limit exceeded → OOMKill exit 137, GC log normal)
- lab-gc-039: System.gc()/RMI DGC Full GC (JDK 17 honors System.gc() by default, HealthMonitor + RMI DGC every 10 min, Pause Full (System), heap stable 4GB/8GB)
- lab-gc-040: PostgreSQL BYTEA humongous (region 4MB → threshold 2MB, BYTEA 1-5MB humongous, 50k rows × 3MB = 150GB allocation, To-space exhausted, streaming cursor fix)

All JVM flags, GC causes, mechanisms, metrics, and fixes are technically correct per Java 17/21, G1/Parallel/ZGC behavior. No markup errors (no backticks in template literals, no unescaped ${), no foreign language mixing.
