# T4261 — Bài học: triển khai AI cho team an toàn (chặn secret/PII trước khi gửi, hạn mức token theo team)

Status: DONE
Notes: Added lesson-ai-026 with SecretScanner and TokenQuota exercises. validate OK.
Agent: kilo
After: T4562
Owns: `js/data/lessons-ai.js`

## Việc cần làm
Thêm 1 bài học `lesson-ai-026` (id 023–025 đã có, kể cả id viết trong backtick; kiểm lại id lớn nhất trước khi viết) (track `ai`, level lead, ~40 phút) theo AGENTS.md mục 12. Chủ đề: đưa AI coding assistant / LLM vào doanh nghiệp (ngân hàng): chính sách dữ liệu, gateway nội bộ, chặn secret, đo chi phí, audit log. Không lặp lại bài PiiMasker đã có (lesson về che PII); tập trung vào secret và quản trị chi phí. body ≥ 2500 ký tự, ~~~flow kiến trúc AI gateway, bảng rủi ro → biện pháp, "### Liên hệ phỏng vấn".
Bài tập (Java thuần, deterministic, ≥ 4 test mỗi bài):
1. **SecretScanner**: quét text trước khi gửi prompt, phát hiện AWS access key id (AKIA + 16 ký tự hoa/số), private key PEM header, chuỗi dạng JWT (3 phần base64url ngăn bởi dấu chấm), và cặp `password=...`/`secret: ...`; trả danh sách finding {type, line} và bản đã thay bằng `[REDACTED:type]`. Test: không có false positive với text thường, nhiều secret một dòng.
2. **TokenQuota**: hạn mức token theo team mỗi ngày với `Clock` truyền vào; `tryConsume(team, tokens)` trả ALLOWED / WARN (≥ 80%) / DENIED, reset khi sang ngày mới, thread-safe (test với ExecutorService + awaitTermination: tổng tiêu thụ không vượt hạn mức).
check: 3 câu. tags: ['AI governance', 'secret scanning', 'cost'].

## Luật chung
- Đọc AGENTS.md (mục 4–6 và mục riêng của loại nội dung bên dưới) + bài mẫu được chỉ định. Chỉ sửa file Owns, chỉ THÊM, không sửa mục đã có. Không commit.
- Công ty/nhân vật HƯ CẤU. Không gắn `seen`. Không bịa tính năng/giá của sản phẩm AI cụ thể; nói ở mức nguyên lý khi không chắc. `refs` chỉ khi đã chạy `node scripts/check-links.mjs`.
- Không trùng nội dung đã có: grep q-ai.js (ai-193..200 về quy trình dùng AI coding assistant), q-soft.js (behavioral-141..148), lessons-ai.js trước khi viết.

## Nghiệm thu
`node scripts/test-lessons.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/T4261-auto-lessons-ai-guardrails.md` → OK. Xong: `Status: DONE` + Notes.

## Notes
Reviewed-by: kilo (T4261R)
