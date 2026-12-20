# T4177R — Fact-check nội dung mới của T4177

Status: DONE
Agent: opencode
Owns: `js/data/q-scenario.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4177 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Reviewed 9 edited lines in js/data/q-scenario.js vs HEAD (T4177's new content): memory-leak answer (-Xlog:gc*, Eclipse MAT, Dominator Tree, Path to GC Roots, Caffeine maximumSize/expireAfterWrite, live set after Full GC), HikariCP (pool ≈ QPS × hold time, circuit breaker, read replica), Kafka consumer lag (hot partition, consumers > partitions = rebalance only), cache deploy (stale-while-revalidate, single-flight, TTL jitter), K8s UnknownHostException/DiskPressure (CoreDNS CrashLoopBackOff, cordon, requests/limits), Instant + TIMESTAMPTZ vs DATE, busy spin (jstack nid, distroless → jcmd/log), Prometheus high-cardinality labels (→ Loki/ELK, tier_customer), CompletableFuture (orTimeout doesn't cancel, per-service bulkhead, shared commonPool). Không tìm thấy lỗi kỹ thuật (API/flag bịa, cơ chế nói ngược, số liệu vô căn cứ), không lỗi markup, không chữ nước ngoài cần việt hóa. Các lỗi validate còn lại (lessons-jvm.js brace/Korean, index-stale) nằm file không sở hữu, trước HEAD, không touche. check-owned: OK.
