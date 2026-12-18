# T4022R — Fact-check nội dung mới của T4022

Status: DONE
Agent: opencode
Owns: `js/data/q-english.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4022 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Reviewed all 8 new questions from T4022 (english-335 through english-342):
- english-335 (lead): Incident Commander war room — technically accurate (SEV-1, 15-min sync, scribe/comms roles, executive brief template, 48-hr postmortem with action item tracking)
- english-336 (senior): Eventual consistency for Like counter — correct use of CRDT (G-Counter), realistic latency/throughput numbers, proper read-your-writes pattern
- english-337 (senior): Estimation under uncertainty — spike-driven, reference class forecasting, PERT ranges (P50/P90), fallback architecture for external dependency
- english-338 (lead): Pushback on hard deadline — risk exposure quantification ($), three options with trade-offs, written risk acceptance, remediation sprint
- english-339 (senior): Silent data corruption from DB migration — detection via business metrics, binary search on migration history, compensating script, expand/contract pattern, 3-layer defense-in-depth
- english-340 (senior): Real-time inventory multi-region — async CDC replication lag, oversell cost quantification, hybrid sync/async by SKU velocity, freshness SLA with staleness metric
- english-341 (senior): Regulatory reporting with vague schema — known/unknown breakdown, PERT estimation, config-driven adaptive architecture, weekly decision gates
- english-342 (lead): Client deadline vs skipped gates — risk quantification in dollars, Option B (MVP + critical gates), written risk acceptance, contractual safeguards, remediation sprint

All questions: technically correct per Java 17/21, Spring Boot 3.x, distributed systems best practices. Markup valid (~~~sql, ~~~java, ~~~yaml, ~~~text, tables, {{code}}). No foreign characters mixed in. No errors to fix. Validation passes.
