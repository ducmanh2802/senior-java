# T4262 — 2 lab code review: PR do AI viết, chạy được nhưng có lỗi ngầm

Status: DONE
Agent: kilo
Owns: `js/data/labs-review.js`

## Việc cần làm
Thêm `lab-review-026`, `lab-review-027` (category `review`) theo AGENTS.md mục 10, mẫu `lab-review-001`. Bối cảnh: dev dán PR do AI coding assistant sinh, test happy-path xanh, mô tả PR tự tin. Người học review như Senior.
- **026 (senior)**: Spring Boot 3 service hoàn tiền: method public gọi nội bộ method `@Transactional(propagation = REQUIRES_NEW)` (self-invocation → không có transaction riêng), vòng lặp gọi repository trong loop (N+1), `catch (Exception e) { log.warn(...) }` nuốt lỗi. Artifact: diff PR, log SQL (Hibernate) cho thấy N+1, mô tả PR do AI viết.
- **027 (lead)**: client gọi đối tác thanh toán do AI viết: retry 3 lần cho cả lỗi timeout của POST không có idempotency key (nguy cơ trừ tiền 2 lần), check-then-act trên `HashMap` dùng chung giữa thread, log in cả số thẻ. Artifact: diff, log production có 2 giao dịch trùng cùng orderId, timestamp khớp.
Mỗi lab: questions 2–3, hints ≥ 2, answer đủ ### Nguyên nhân gốc / ### Dẫn chứng (trích dòng artifact) / ### Cách sửa / ### Phòng ngừa (gồm: checklist review code AI, test nên đòi thêm), rubric ≥ 4. Artifact tự nhất quán.

## Luật chung
- Đọc AGENTS.md (mục 4–6 và mục riêng của loại nội dung bên dưới) + bài mẫu được chỉ định. Chỉ sửa file Owns, chỉ THÊM, không sửa mục đã có. Không commit.
- Công ty/nhân vật HƯ CẤU. Không gắn `seen`. Không bịa tính năng/giá của sản phẩm AI cụ thể; nói ở mức nguyên lý khi không chắc. `refs` chỉ khi đã chạy `node scripts/check-links.mjs`.
- Không trùng nội dung đã có: grep q-ai.js (ai-193..200 về quy trình dùng AI coding assistant), q-soft.js (behavioral-141..148), lessons-ai.js trước khi viết.

## Nghiệm thu
`node scripts/build-light-index.js`; `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/T4262-auto-labs-review-ai-pr.md` → OK. Xong: `Status: DONE` + Notes.

## Notes
Đã thêm lab-review-026 (senior) và lab-review-027 (lead) vào js/data/labs-review.js. validate OK, build-light-index OK. bugs.js lỗi là pre-existing (không thuộc file sở hữu).
Reviewed-by: kilo (T4262R)
