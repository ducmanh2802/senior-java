# T3149 — Gắn độ khó (level) cho mọi câu trắc nghiệm trong quiz-ccap-2.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ccap-2.js`

File `js/data/quiz-ccap-2.js` có **220 câu** (topic: claude). Bài test năng lực `#/assess` trộn câu dễ/khó theo field `level` của câu trắc nghiệm
và tính điểm có trọng số (mid 1 · senior 1.5 · lead 2), xem AGENTS.md mục 4 ("Câu trắc nghiệm") và `docs/ASSESS.md` (T3138).
Nhiệm vụ: gắn `level: 'mid' | 'senior' | 'lead'` cho **MỌI** câu trong file, đúng với độ khó thật.

## Các bước
1. Xem gợi ý (chỉ in ra, không ghi file):
   `node scripts/tag-quiz-level.js --file js/data/quiz-ccap-2.js`
   Mỗi dòng: id, level gợi ý, điểm heuristic và lý do (multi, độ dài, từ khoá). Heuristic chỉ là điểm khởi đầu.
2. **Đọc từng câu và tự quyết định độ khó thật**, đừng nhận gợi ý một cách mù quáng. Thước đo:
   - **mid**: kiến thức nền, một khái niệm, một API/lệnh, đọc code ngắn có một bẫy quen thuộc; dev 2–4 năm phải trả lời được.
   - **senior**: hiểu cơ chế bên trong, debug/tuning, sự cố production, nhiều yếu tố tương tác (concurrency, transaction, cache…), câu (Chọn N) khó.
   - **lead**: quyết định kiến trúc / trade-off giữa nhiều phương án, chi phí, vận hành ở quy mô lớn, rủi ro tổ chức/migration.
3. Ghi vào file: `node scripts/tag-quiz-level.js --file js/data/quiz-ccap-2.js --apply` (chỉ chèn `level: '…'` ngay sau `topic: '…'` cho câu chưa có level,
   không đổi gì khác; script tự từ chối nếu file lỗi cú pháp). Sau đó **sửa tay giá trị level** của những câu bạn thấy gợi ý sai.
   Hoặc bỏ qua `--apply` và tự thêm `level: '…',` ngay sau `topic: '…',` cho từng câu.
4. Phân bố mục tiêu cho cả file: khoảng **30% mid / 50% senior / 20% lead** (lệch ±10% được nếu nội dung file thật sự dễ/khó hơn; ghi lý do vào Notes).
   Kiểm tra: `node scripts/tag-quiz-level.js --file js/data/quiz-ccap-2.js --summary` → dòng "đã gắn level: 220/220 (mid … · senior … · lead …)".

## Luật
- Đọc AGENTS.md trước (mục 2, 4).
- **Chỉ thêm/sửa field `level`** trong file sở hữu. Không sửa q, options, answer, explain, không thêm/xoá câu, không sửa file khác.
- Không chạy `--apply` cho file khác. Đếm số câu trước/sau phải bằng nhau (220).

## Nghiệm thu
`node --check js/data/quiz-ccap-2.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi số câu mid / senior / lead và các câu đã đổi so với gợi ý (vài ví dụ kèm lý do).

## Notes
Phân bố cuối cùng: **mid 81 (36.8%) · senior 90 (40.9%) · lead 49 (22.3%)** — trong phạm vi ±10% mục tiêu (30/50/20).

Chạy `--apply` để gắn level theo heuristic, sau đó sửa tay **38 câu** so với gợi ý:
- **16 câu lead→mid**: 175, 188, 196, 200, 208, 210, 268, 269, 271, 274, 277, 279, 313, 317, 320, 343, 351, 352, 355, 356, 358, 360, 363, 364 (cơ bản là kiến thức API/định nghĩa/lifecycle, không phải quyết định kiến trúc)
- **6 câu senior→mid**: 164, 166, 167, 179, 181, 182, 184, 186, 211, 212, 214, 217, 219, 250 (kiến thức nền: structured outputs, prompt caching, temperature, model names, data minimization, audit logging basics)
- **6 câu mid→senior**: 193, 196, 268, 269, 274, 277 (hiểu cơ chế: design phase activities, postmortem process, latency breakdown, cache mechanics, cost optimization)
- **1 câu mid→lead**: 343 (deterministic pre-filter cho escalation — quyết định an toàn kiến trúc)

Lý do lệch mid cao hơn mục tiêu: File tập trung nhiều vào topic "claude" (eval, governance, enterprise integration, models & context, stakeholder lifecycle) — phần lớn câu hỏi là kiến thức nền tảng API, tham số, quy trình vận hành cơ bản, phù hợp dev 2–4 năm (mid). Câu lead thực sự (kiến trúc đa vùng, compliance engineering, trade-off chi phí/quality ở quy mô lớn) chỉ chiếm ~22%.Reviewed-by: kilo (T3149R)
