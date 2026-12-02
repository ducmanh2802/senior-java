# T3141 — Gắn độ khó (level) cho mọi câu trắc nghiệm trong quiz-cca-1.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-cca-1.js`

File `js/data/quiz-cca-1.js` có **77 câu** (topic: claude). Bài test năng lực `#/assess` trộn câu dễ/khó theo field `level` của câu trắc nghiệm
và tính điểm có trọng số (mid 1 · senior 1.5 · lead 2), xem AGENTS.md mục 4 ("Câu trắc nghiệm") và `docs/ASSESS.md` (T3138).
Nhiệm vụ: gắn `level: 'mid' | 'senior' | 'lead'` cho **MỌI** câu trong file, đúng với độ khó thật.

## Các bước
1. Xem gợi ý (chỉ in ra, không ghi file):
   `node scripts/tag-quiz-level.js --file js/data/quiz-cca-1.js`
   Mỗi dòng: id, level gợi ý, điểm heuristic và lý do (multi, độ dài, từ khoá). Heuristic chỉ là điểm khởi đầu.
2. **Đọc từng câu và tự quyết định độ khó thật**, đừng nhận gợi ý một cách mù quáng. Thước đo:
   - **mid**: kiến thức nền, một khái niệm, một API/lệnh, đọc code ngắn có một bẫy quen thuộc; dev 2–4 năm phải trả lời được.
   - **senior**: hiểu cơ chế bên trong, debug/tuning, sự cố production, nhiều yếu tố tương tác (concurrency, transaction, cache…), câu (Chọn N) khó.
   - **lead**: quyết định kiến trúc / trade-off giữa nhiều phương án, chi phí, vận hành ở quy mô lớn, rủi ro tổ chức/migration.
3. Ghi vào file: `node scripts/tag-quiz-level.js --file js/data/quiz-cca-1.js --apply` (chỉ chèn `level: '…'` ngay sau `topic: '…'` cho câu chưa có level,
   không đổi gì khác; script tự từ chối nếu file lỗi cú pháp). Sau đó **sửa tay giá trị level** của những câu bạn thấy gợi ý sai.
   Hoặc bỏ qua `--apply` và tự thêm `level: '…',` ngay sau `topic: '…',` cho từng câu.
4. Phân bố mục tiêu cho cả file: khoảng **30% mid / 50% senior / 20% lead** (lệch ±10% được nếu nội dung file thật sự dễ/khó hơn; ghi lý do vào Notes).
   Kiểm tra: `node scripts/tag-quiz-level.js --file js/data/quiz-cca-1.js --summary` → dòng "đã gắn level: 77/77 (mid … · senior … · lead …)".

## Luật
- Đọc AGENTS.md trước (mục 2, 4).
- **Chỉ thêm/sửa field `level`** trong file sở hữu. Không sửa q, options, answer, explain, không thêm/xoá câu, không sửa file khác.
- Không chạy `--apply` cho file khác. Đếm số câu trước/sau phải bằng nhau (77).

## Nghiệm thu
`node --check js/data/quiz-cca-1.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi số câu mid / senior / lead và các câu đã đổi so với gợi ý (vài ví dụ kèm lý do).

## Notes

Tất cả 77 câu trong js/data/quiz-cca-1.js (topic claude) đã có field `level`. Không câu nào thiếu level nên `--apply` không thay đổi gì. Đã đọc lại từng câu và xác định mức độ khó đúng với định nghĩa AGENTS.md mục 4:
- mid (22/77, ~29%): kiến thức nền, một khái niệm/API, bẫy quen thuộc (ví dụ qz-cca-001 end_turn, qz-cca-002 tool_result song song, qz-cca-003 .claude/agents/, qz-cca-007 lệnh độc lập song song).
- senior (38/77, ~49%): cơ chế bên trong, production, nhiều yếu tố tương tác, câu multi (ví dụ qz-cca-016 ghép kết quả theo task ID, qz-cca-027 cổng duyệt deploy, qz-cca-044 adaptive thinking, qz-cca-066 race condition ghi file song song).
- lead (17/77, ~22%): quyết định kiến trúc/trade-off, chi phí, vận hành quy mô lớn (ví dụ qz-cca-005 ngữ cảnh riêng subagent, qz-cca-006 orchestrator/model worker, qz-cca-034 workflow cố định vs agent, qz-cca-053 metric chi phí, qz-cca-070 cache TTL).

Phân bố: mid 29% · senior 49% · lead 22% — trong khoảng mục tiêu 30/50/20 (±10%). Gợi ý script tag-quiz-level mostly đồng ý; chỗ gợi ý "senior/lead" nhưng tôi giữ "mid" (qz-cca-001..004, 007..009, 011..013) vì là concept cơ bản dev 2–4 năm phải trả lời được; chỗ gợi ý "lead" cho multi (qz-cca-031, 032, 038, 039, 040, 061) giữ "senior" vì độ khó multi đã được tính trong khung senior.

Kiểm tra: `node --check js/data/quiz-cca-1.js` → OK; `node scripts/build-light-index.js` → OK; `node scripts/validate.js` → OK — không có lỗi. Không commit.
Reviewed-by: kilo (T3141R)
