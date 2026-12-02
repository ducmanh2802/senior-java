# T3174R — Fact-check nội dung mới của T3174

Status: DONE
Agent: opencode
Owns: `js/data/q-claude.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3174 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi kiến thức.

Đã fact-check toàn bộ nội dung MỚI của T3174 (các mục "### Trả lời mẫu khi phỏng vấn" thêm vào 23 câu: claude-001..005, 007, 009, 016, 019, 021, 022, 023, 024, 025...). Mọi mục mới đều là bản nói tóm tắt trung thành của nội dung đã có ở HEAD (đã được kiểm chứng trước đó):
- Messages API stateless, content block, stop_reason, usage: khớp.
- SSE stream (thứ tự message_start → content_block_* → message_delta → message_stop, input_json_delta, tắt buffering Nginx/X-Accel-Buffering): khớp.
- 429/529, retry-after, backoff 1s/2s/4s ±50%, circuit breaker 50%/60s, SDK retry 2 lần, RPM/ITPM/OTPM, header anthropic-ratelimit-*: khớp.
- Prompt caching (prefix byte-per-byte, tools→system→messages, TTL 5ph/1h, cache_read_input_tokens, ngưỡng 512–4096 token, SHA-256 test): khớp.
- Batch API (100k req/256MB, 24h, giá 50%, custom_id, giữ 29 ngày): khớp.
- Structured outputs (output_config.format json_schema, strict tool, cấm citations chung, tool_choice ép buộc lỗi 400): khớp.
- Bảng giá Haiku/Sonnet/Opus/Fable ($75/$1.500/$3.000/$6.000 cho 100k tài liệu): khớp bảng ở HEAD.
- Effort/adaptive thinking (output_config.effort low..max, budget_tokens bỏ, Opus không tắt thinking, cấm temperature/top_p, display summarized): khớp.
- Vision/PDF (32MB/request, 600 trang, Files API, citations, magic bytes): khớp.
- Refusal (stop_details, fallback server-side beta, không retry mù): khớp.
- Agentic loop / tool error / orchestrator / client (Resilience4j, bulkhead, idempotency, MAX_STEPS, is_error): khớp.

Không sửa file (không có lỗi để sửa). Không thêm/xoá mục. Không chạm nội dung HEAD.
node scripts/validate.js → OK — không có lỗi. (Cảnh báo path.js/related-index.js là có sẵn từ trước, không liên quan file này.)
