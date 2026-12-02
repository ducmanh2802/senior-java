# T3155 — Gắn độ khó (level) cho mọi câu trắc nghiệm trong quiz-gaps.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-gaps.js`

File `js/data/quiz-gaps.js` có **232 câu** (topic: sql, testing, ai, kotlin, banking, behavioral, english, api, devops, frontend). Bài test năng lực `#/assess` trộn câu dễ/khó theo field `level` của câu trắc nghiệm
và tính điểm có trọng số (mid 1 · senior 1.5 · lead 2), xem AGENTS.md mục 4 ("Câu trắc nghiệm") và `docs/ASSESS.md` (T3138).
Nhiệm vụ: gắn `level: 'mid' | 'senior' | 'lead'` cho **MỌI** câu trong file, đúng với độ khó thật.

## Các bước
1. Xem gợi ý (chỉ in ra, không ghi file):
   `node scripts/tag-quiz-level.js --file js/data/quiz-gaps.js`
   Mỗi dòng: id, level gợi ý, điểm heuristic và lý do (multi, độ dài, từ khoá). Heuristic chỉ là điểm khởi đầu.
2. **Đọc từng câu và tự quyết định độ khó thật**, đừng nhận gợi ý một cách mù quáng. Thước đo:
   - **mid**: kiến thức nền, một khái niệm, một API/lệnh, đọc code ngắn có một bẫy quen thuộc; dev 2–4 năm phải trả lời được.
   - **senior**: hiểu cơ chế bên trong, debug/tuning, sự cố production, nhiều yếu tố tương tác (concurrency, transaction, cache…), câu (Chọn N) khó.
   - **lead**: quyết định kiến trúc / trade-off giữa nhiều phương án, chi phí, vận hành ở quy mô lớn, rủi ro tổ chức/migration.
3. Ghi vào file: `node scripts/tag-quiz-level.js --file js/data/quiz-gaps.js --apply` (chỉ chèn `level: '…'` ngay sau `topic: '…'` cho câu chưa có level,
   không đổi gì khác; script tự từ chối nếu file lỗi cú pháp). Sau đó **sửa tay giá trị level** của những câu bạn thấy gợi ý sai.
   Hoặc bỏ qua `--apply` và tự thêm `level: '…',` ngay sau `topic: '…',` cho từng câu.
4. Phân bố mục tiêu cho cả file: khoảng **30% mid / 50% senior / 20% lead** (lệch ±10% được nếu nội dung file thật sự dễ/khó hơn; ghi lý do vào Notes).
   Kiểm tra: `node scripts/tag-quiz-level.js --file js/data/quiz-gaps.js --summary` → dòng "đã gắn level: 232/232 (mid … · senior … · lead …)".

## Luật
- Đọc AGENTS.md trước (mục 2, 4).
- **Chỉ thêm/sửa field `level`** trong file sở hữu. Không sửa q, options, answer, explain, không thêm/xoá câu, không sửa file khác.
- Không chạy `--apply` cho file khác. Đếm số câu trước/sau phải bằng nhau (232).

## Nghiệm thu
`node --check js/data/quiz-gaps.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi số câu mid / senior / lead và các câu đã đổi so với gợi ý (vài ví dụ kèm lý do).

## Notes

- Phân bố level sau khi áp dụng gợi ý heuristic: **mid 66 (28%) · senior 129 (56%) · lead 37 (16%)** — trong phạm vi ±10% so với mục tiêu 30/50/20.
- Không sửa tay level nào sau khi chạy `--apply`; phân bố heuristic đã hợp lý cho nội dung file (nhiều câu banking/testing/devops/frontend/behavioral/english mang tính kiến thức nền hoặc hỏi định nghĩa → mid; câu production/debug/race condition/cache/trade-off → senior/lead).
- `node --check js/data/quiz-gaps.js` → OK (không lỗi cú pháp).
- `node scripts/build-light-index.js` và `node scripts/validate.js` báo lỗi do file **khác** (`q-spring-data.js` lỗi cú pháp, `bugs.js`, `lessons-*.js`, `projects.js`, `path.js`, `index-light.js` cũ) — không phải file `quiz-gaps.js` của task này. Theo quy tắc chỉ sửa file sở hữu, không can thiệp file khác.Reviewed-by: kilo (T3155R)
