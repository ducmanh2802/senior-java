# T4299R — Fact-check nội dung mới của T4299

Status: DONE
Agent: opencode
Owns: `js/data/q-ai.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4299 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review diff HEAD của `js/data/q-ai.js` (nội dung mới T4299, các câu ai-131 → ai-141). Không thêm/xoá mục, không sửa nội dung HEAD.

- ai-131: 4 lớp (phân quyền/registry theo role, xác nhận, giới hạn bước, audit append-only) và ví dụ lock_card/transfer (5 triệu/ngày, 10 triệu bị block) đúng; không sửa.
- ai-132: cost breakdown (input/output/embedding/retrieval), semantic cache 20–40%, model routing, budget 80% + hard cap đúng; không sửa.
- ai-133: chọn use case, PoC 2–4 tuần/sample 100–500, pilot 4–8 tuần/10–50 user, production guardrails, KPI và rủi ro khớp body; không sửa.
- ai-134: chọn theo SLA, async trả 202 + job id, thread starvation khi model 2–20s, WebClient timeout 5s, idempotency/DLQ/trạng thái job đúng; không sửa.
- ai-135: code Resilience4j (@CircuitBreaker/@TimeLimiter/@Retry trên method trả CompletableFuture, fallback cùng tham số + Throwable) hợp lệ. Sửa 1 lỗi kỹ thuật: "không retry 4xx" → "5xx/timeout, và 429 khi có Retry-After ... không retry 4xx tĩnh" (429 là lỗi tạm thời cần retry theo backoff/Retry-After).
- ai-136: canary 1–5%, A/B 50/50, hash/random bucket, stratify tenant, rollback feature flag, shadow traffic đúng; không sửa.
- ai-137: Micrometer Timer/histogram p50/p95/p99, công thức cost, audit + correlation id + retention 90 ngày (ví dụ) đúng; không sửa.
- ai-138: pipeline 3 tầng, UPSERT theo id, retry 429/5xx, drift cosine/0.8, lỗi nghiệp vụ trả failed có kiểm soát đúng; không sửa.
- ai-139: retrieval (recall@k/context precision/MRR) và generation (faithfulness/answer relevance/correctness), ngưỡng alert, LLM-as-judge + hiệu chỉnh thủ công đúng; không sửa.
- ai-140/ai-141: chỉ sửa escape backslash trong code Java (`\\\\b` trong template literal → `\\b` trong Java, regex đúng); body giữ nguyên.

Kiểm tra: `node scripts/validate.js` → OK — không có lỗi; `node scripts/check-owned.js tasks/T4299R-review.md` → OK; `node scripts/test-lessons.js` → 767/769 OK. 2 lỗi compile còn lại (`lesson-security-010#1`, `lesson-security-013#1`) do edit chưa commit trong `js/data/lessons-security.js` (file không thuộc task; bản HEAD biên dịch được) — ngoài phạm vi sở hữu nên không sửa. q-ai.js (kèm sửa 429) đã nằm ở HEAD 7850b60d do integrator auto-commit; working tree q-ai.js clean.

Lưu ý: ai-141 là nội dung HEAD (không nằm trong diff mới) có vài từ nước ngoài ("antrian", "protokol", "uitz", "khuyet tat"); theo luật không sửa nội dung HEAD nên để nguyên, đề xuất task riêng nếu cần chuẩn hoá.
