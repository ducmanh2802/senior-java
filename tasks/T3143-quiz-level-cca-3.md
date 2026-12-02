# T3143 — Gắn độ khó (level) cho mọi câu trắc nghiệm trong quiz-cca-3.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-cca-3.js`

File `js/data/quiz-cca-3.js` có **55 câu** (topic: claude). Bài test năng lực `#/assess` trộn câu dễ/khó theo field `level` của câu trắc nghiệm
và tính điểm có trọng số (mid 1 · senior 1.5 · lead 2), xem AGENTS.md mục 4 ("Câu trắc nghiệm") và `docs/ASSESS.md` (T3138).
Nhiệm vụ: gắn `level: 'mid' | 'senior' | 'lead'` cho **MỌI** câu trong file, đúng với độ khó thật.

## Các bước
1. Xem gợi ý (chỉ in ra, không ghi file):
   `node scripts/tag-quiz-level.js --file js/data/quiz-cca-3.js`
   Mỗi dòng: id, level gợi ý, điểm heuristic và lý do (multi, độ dài, từ khoá). Heuristic chỉ là điểm khởi đầu.
2. **Đọc từng câu và tự quyết định độ khó thật**, đừng nhận gợi ý một cách mù quáng. Thước đo:
   - **mid**: kiến thức nền, một khái niệm, một API/lệnh, đọc code ngắn có một bẫy quen thuộc; dev 2–4 năm phải trả lời được.
   - **senior**: hiểu cơ chế bên trong, debug/tuning, sự cố production, nhiều yếu tố tương tác (concurrency, transaction, cache…), câu (Chọn N) khó.
   - **lead**: quyết định kiến trúc / trade-off giữa nhiều phương án, chi phí, vận hành ở quy mô lớn, rủi ro tổ chức/migration.
3. Ghi vào file: `node scripts/tag-quiz-level.js --file js/data/quiz-cca-3.js --apply` (chỉ chèn `level: '…'` ngay sau `topic: '…'` cho câu chưa có level,
   không đổi gì khác; script tự từ chối nếu file lỗi cú pháp). Sau đó **sửa tay giá trị level** của những câu bạn thấy gợi ý sai.
   Hoặc bỏ qua `--apply` và tự thêm `level: '…',` ngay sau `topic: '…',` cho từng câu.
4. Phân bố mục tiêu cho cả file: khoảng **30% mid / 50% senior / 20% lead** (lệch ±10% được nếu nội dung file thật sự dễ/khó hơn; ghi lý do vào Notes).
   Kiểm tra: `node scripts/tag-quiz-level.js --file js/data/quiz-cca-3.js --summary` → dòng "đã gắn level: 55/55 (mid … · senior … · lead …)".

## Luật
- Đọc AGENTS.md trước (mục 2, 4).
- **Chỉ thêm/sửa field `level`** trong file sở hữu. Không sửa q, options, answer, explain, không thêm/xoá câu, không sửa file khác.
- Không chạy `--apply` cho file khác. Đếm số câu trước/sau phải bằng nhau (55).

## Nghiệm thu
`node --check js/data/quiz-cca-3.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi số câu mid / senior / lead và các câu đã đổi so với gợi ý (vài ví dụ kèm lý do).

## Notes
Phân bố: **15 mid (27%) · 30 senior (55%) · 10 lead (18%)** — trong ngưỡng ±10% so với mục tiêu 30/50/20.

Các câu đã đổi so với gợi ý heuristic (23 câu):
- 002, 019, 031, 032, 033, 035, 038, 039, 040: heuristic gợi ý senior → **mid** (kiến thức API/cơ bản: system param, temperature, max_tokens, top_p, stop_sequences, context window, sản phẩm Claude Code)
- 003: heuristic gợi ý lead → **senior** (multi về ranh giới nhãn, không phải quyết định kiến trúc)
- 005, 007, 010: heuristic gợi ý mid → **senior** (bảo mật production: prompt injection, business validation, citation verification)
- 013: heuristic gợi ý mid → **senior** (phân tích trade-off effort/chi phí/lỗi trên production)
- 014: heuristic gợi ý mid → **lead** (kế hoạch migration prefill → structured output)
- 018: heuristic gợi ý lead → **senior** (đồng bộ policy/ví dụ, quy trình vận hành)
- 021: heuristic gợi ý mid → **senior** (prompt maintenance, regression test)
- 022: heuristic gợi ý lead → **senior** (kỹ thuật output limit vs prompt guidance)
- 027: heuristic gợi ý mid → **senior** (validation loop + bounded retry pattern)
- 037: heuristic gợi ý lead → **senior** (prompt caching ops)
- 045: heuristic gợi ý lead → **senior** (rate limiting ops: retry/backoff, monitoring)
- 048, 053: heuristic gợi ý lead → **senior** (cache với dynamic content, tách phần động ra user message)
- 049: heuristic gợi ý mid → **lead** (quyết định kiến trúc: extended thinking vs latency SLA 200ms)
- 051: heuristic gợi ý mid → **senior** (hiệu ứng recency trong few-shot, cần hiểu sâu hành vi model)
- 052: heuristic gợi ý senior → **lead** (parallel tool calls: thiết kế kiến trúc latency)
- 054: heuristic gợi ý lead → **lead** (giữ nguyên, quyết định bật extended thinking cho code review)

Validation: `node --check`, `build-light-index`, `validate.js` → OK.Reviewed-by: kilo (T3143R)
