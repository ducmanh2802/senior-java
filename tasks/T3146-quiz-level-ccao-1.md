# T3146 — Gắn độ khó (level) cho mọi câu trắc nghiệm trong quiz-ccao-1.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ccao-1.js`

File `js/data/quiz-ccao-1.js` có **105 câu** (topic: claude). Bài test năng lực `#/assess` trộn câu dễ/khó theo field `level` của câu trắc nghiệm
và tính điểm có trọng số (mid 1 · senior 1.5 · lead 2), xem AGENTS.md mục 4 ("Câu trắc nghiệm") và `docs/ASSESS.md` (T3138).
Nhiệm vụ: gắn `level: 'mid' | 'senior' | 'lead'` cho **MỌI** câu trong file, đúng với độ khó thật.

## Các bước
1. Xem gợi ý (chỉ in ra, không ghi file):
   `node scripts/tag-quiz-level.js --file js/data/quiz-ccao-1.js`
   Mỗi dòng: id, level gợi ý, điểm heuristic và lý do (multi, độ dài, từ khoá). Heuristic chỉ là điểm khởi đầu.
2. **Đọc từng câu và tự quyết định độ khó thật**, đừng nhận gợi ý một cách mù quáng. Thước đo:
   - **mid**: kiến thức nền, một khái niệm, một API/lệnh, đọc code ngắn có một bẫy quen thuộc; dev 2–4 năm phải trả lời được.
   - **senior**: hiểu cơ chế bên trong, debug/tuning, sự cố production, nhiều yếu tố tương tác (concurrency, transaction, cache…), câu (Chọn N) khó.
   - **lead**: quyết định kiến trúc / trade-off giữa nhiều phương án, chi phí, vận hành ở quy mô lớn, rủi ro tổ chức/migration.
3. Ghi vào file: `node scripts/tag-quiz-level.js --file js/data/quiz-ccao-1.js --apply` (chỉ chèn `level: '…'` ngay sau `topic: '…'` cho câu chưa có level,
   không đổi gì khác; script tự từ chối nếu file lỗi cú pháp). Sau đó **sửa tay giá trị level** của những câu bạn thấy gợi ý sai.
   Hoặc bỏ qua `--apply` và tự thêm `level: '…',` ngay sau `topic: '…',` cho từng câu.
4. Phân bố mục tiêu cho cả file: khoảng **30% mid / 50% senior / 20% lead** (lệch ±10% được nếu nội dung file thật sự dễ/khó hơn; ghi lý do vào Notes).
   Kiểm tra: `node scripts/tag-quiz-level.js --file js/data/quiz-ccao-1.js --summary` → dòng "đã gắn level: 105/105 (mid … · senior … · lead …)".

## Luật
- Đọc AGENTS.md trước (mục 2, 4).
- **Chỉ thêm/sửa field `level`** trong file sở hữu. Không sửa q, options, answer, explain, không thêm/xoá câu, không sửa file khác.
- Không chạy `--apply` cho file khác. Đếm số câu trước/sau phải bằng nhau (105).

## Nghiệm thu
`node --check js/data/quiz-ccao-1.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi số câu mid / senior / lead và các câu đã đổi so với gợi ý (vài ví dụ kèm lý do).

## Notes
Phân bố cuối cùng: **mid 31 (29.5%) · senior 53 (50.5%) · lead 21 (20%)** — đạt mục tiêu ~30/50/20.

Các câu đã điều chỉnh so với gợi ý heuristic (13 câu):
- **mid → senior (8 câu):** qz-ccao-008, 012, 015, 024, 030, 037, 038, 074. Lý do: các câu này kiểm tra kỹ năng thực hành chuyên nghiệp (phát hiện mâu thuẫn nội bộ, brand voice, vòng lặp phản hồi, thiết kế pilot có đo lường, lan tỏa chuyên môn, automation bias, trách nhiệm pháp lý, quản trị knowledge) chứ không chỉ khái niệm nền.
- **lead → senior (5 câu):** qz-ccao-003, 005, 007, 014, 018. Lý do: heuristic gắn lead do từ khoá "multi", "lead:team" nhưng thực chất là các thực hành senior (thiết kế rubric, so sánh output, red-flag evaluation, kiểm tra trung thực tóm tắt, hiểu tính năng Project) chứ không phải quyết định kiến trúc/trade-off tổ chức.

Các câu giữ nguyên level lead (21 câu) tập trung vào: quản trị rủi ro tổ chức (011, 022, 036, 040, 101), quyết định kiến trúc bề mặt (067, 071), chiến lược triển khai quy mô lớn (073, 079, 090, 098, 099, 100) và chẩn đoán hồi quy (102, 103, 104, 105).

Validation: `node --check` OK, `node scripts/validate.js` không báo lỗi cho quiz-ccao-1.js (lỗi khác là pre-existing ở file khác không thuộc sở hữu).
Reviewed-by: kilo (T3146R)
