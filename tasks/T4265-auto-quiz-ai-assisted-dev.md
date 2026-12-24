# T4265 — 15 câu trắc nghiệm: làm việc với AI coding assistant và triển khai AI trong team

Status: DONE
Agent: kilo

Owns: `js/data/quiz-ops.js`
After: T4217

## Việc cần làm
Thêm 15 câu topic `ai`, id tiếp theo sau qz-ai lớn nhất hiện có (grep mọi quiz-*.js; hiện là qz-ai-110 → dùng qz-ai-111..125), cuối `js/data/quiz-ops.js`, theo AGENTS.md mục 4 (quiz). Có `level`. 4–5 câu `multi: true` "(Chọn 2)". Đáp án đúng rải đều vị trí.
Nội dung: tình huống thực tế — AI sửa lỗi nhiều lần không xong thì làm gì; bối cảnh nên đưa vào prompt; lỗi điển hình trong code AI viết (self-invocation @Transactional, N+1, retry POST không idempotent, thread-safety, API bịa, javax vs jakarta); TDD với AI; đo năng suất khi rollout AI (chỉ số tốt/xấu); secret/PII trong prompt; review PR do AI sinh; khi nào không nên dùng AI.
explain: giải thích vì sao đúng VÀ vì sao từng phương án sai.

## Luật chung
- Đọc AGENTS.md (mục 4–6 và mục riêng của loại nội dung bên dưới) + bài mẫu được chỉ định. Chỉ sửa file Owns, chỉ THÊM, không sửa mục đã có. Không commit.
- Công ty/nhân vật HƯ CẤU. Không gắn `seen`. Không bịa tính năng/giá của sản phẩm AI cụ thể; nói ở mức nguyên lý khi không chắc. `refs` chỉ khi đã chạy `node scripts/check-links.mjs`.
- Không trùng nội dung đã có: grep q-ai.js (ai-193..200 về quy trình dùng AI coding assistant), q-soft.js (behavioral-141..148), lessons-ai.js trước khi viết.

## Nghiệm thu
`node scripts/build-light-index.js`; `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/T4265-auto-quiz-ai-assisted-dev.md` → OK. Xong: `Status: DONE` + Notes.

## Notes
Đã thêm 15 câu `qz-ai-111`..`qz-ai-125` vào cuối `js/data/quiz-ops.js` (topic `ai`, có `level`; 5 câu `multi: true` "(Chọn 2)": 113, 115, 118, 119, 121; đáp án rải đều). Nội dung gói các tình huống: AI sửa lỗi nhiều lần không xong; bối cảnh prompt; @Transactional self-invocation/proxy; N+1 và đo query; retry POST không idempotent/idempotency key; thread-safety SimpleDateFormat/DateTimeFormatter; API bịa/sai phiên bản (javax-jakarta, dependency/BOM); TDD với AI và test tautological/mutation; đo năng suất rollout (flow/chi phí vs lines/commit/token); secret/PII đã lộ (rotate, redact, incident); review PR AI (diff/test/checklist, AI self-review không thay thế); migration production (vai trò AI, lock/backfill/rollback); test tautological; code compile đúng nhưng quy mô/timeout/memory/batch; giới hạn use/don't-use của AI.
Đã chạy `node scripts/build-light-index.js` và `node scripts/validate.js` → `OK — không có lỗi.` (validate in `OK — không có lỗi.`; cảnh báo path/assess/related/search là warning có sẵn, không lỗi). `node scripts/check-owned.js tasks/T4265-auto-quiz-ai-assisted-dev.md` → `check-owned: OK`. Chỉ thêm vào file sở hữu (không sửa nội dung cũ), không commit/branch.
Reviewed-by: kilo (T4265R)
