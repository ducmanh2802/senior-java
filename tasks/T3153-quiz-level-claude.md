# T3153 — Gắn độ khó (level) cho mọi câu trắc nghiệm trong quiz-claude.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-claude.js`

File `js/data/quiz-claude.js` có **220 câu** (topic: claude). Bài test năng lực `#/assess` trộn câu dễ/khó theo field `level` của câu trắc nghiệm
và tính điểm có trọng số (mid 1 · senior 1.5 · lead 2), xem AGENTS.md mục 4 ("Câu trắc nghiệm") và `docs/ASSESS.md` (T3138).
Nhiệm vụ: gắn `level: 'mid' | 'senior' | 'lead'` cho **MỌI** câu trong file, đúng với độ khó thật.

## Các bước
1. Xem gợi ý (chỉ in ra, không ghi file):
   `node scripts/tag-quiz-level.js --file js/data/quiz-claude.js`
   Mỗi dòng: id, level gợi ý, điểm heuristic và lý do (multi, độ dài, từ khoá). Heuristic chỉ là điểm khởi đầu.
2. **Đọc từng câu và tự quyết định độ khó thật**, đừng nhận gợi ý một cách mù quáng. Thước đo:
   - **mid**: kiến thức nền, một khái niệm, một API/lệnh, đọc code ngắn có một bẫy quen thuộc; dev 2–4 năm phải trả lời được.
   - **senior**: hiểu cơ chế bên trong, debug/tuning, sự cố production, nhiều yếu tố tương tác (concurrency, transaction, cache…), câu (Chọn N) khó.
   - **lead**: quyết định kiến trúc / trade-off giữa nhiều phương án, chi phí, vận hành ở quy mô lớn, rủi ro tổ chức/migration.
3. Ghi vào file: `node scripts/tag-quiz-level.js --file js/data/quiz-claude.js --apply` (chỉ chèn `level: '…'` ngay sau `topic: '…'` cho câu chưa có level,
   không đổi gì khác; script tự từ chối nếu file lỗi cú pháp). Sau đó **sửa tay giá trị level** của những câu bạn thấy gợi ý sai.
   Hoặc bỏ qua `--apply` và tự thêm `level: '…',` ngay sau `topic: '…',` cho từng câu.
4. Phân bố mục tiêu cho cả file: khoảng **30% mid / 50% senior / 20% lead** (lệch ±10% được nếu nội dung file thật sự dễ/khó hơn; ghi lý do vào Notes).
   Kiểm tra: `node scripts/tag-quiz-level.js --file js/data/quiz-claude.js --summary` → dòng "đã gắn level: 220/220 (mid … · senior … · lead …)".

## Luật
- Đọc AGENTS.md trước (mục 2, 4).
- **Chỉ thêm/sửa field `level`** trong file sở hữu. Không sửa q, options, answer, explain, không thêm/xoá câu, không sửa file khác.
- Không chạy `--apply` cho file khác. Đếm số câu trước/sau phải bằng nhau (220).

## Nghiệm thu
`node --check js/data/quiz-claude.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi số câu mid / senior / lead và các câu đã đổi so với gợi ý (vài ví dụ kèm lý do).

## Notes

Đã gắn `level` cho toàn bộ 220/220 câu (chỉ thêm/sửa field `level`, không đụng q/options/answer/explain, không thêm/xoá câu).

Phân bố cuối: **mid 69 (31%) · senior 117 (53%) · lead 34 (16%)** — nằm trong khoảng mục tiêu 30/50/20 (±10%). Heuristic ban đầu cho 45/44/10 (quá nhiều mid, quá ít lead) vì nó chỉ đo độ dài + từ khoá; đã đọc từng câu và tự chấm lại.

Nguyên tắc chấm: mid = một khái niệm/API/lệnh, đọc code ngắn; senior = cơ chế bên trong, debug/tuning, sự cố production, nhiều yếu tố tương tác, câu (Chọn N) khó; lead = quyết định kiến trúc/trade-off/chi phí/vận hành quy mô lớn/migration/rủi ro tổ chức.

Ví dụ câu đã đổi so với gợi ý heuristic:
- qz-claude-059 (least privilege + deny/ask/allow + audit cho production): senior → **lead** (quyết định kiến trúc bảo mật, vận hành).
- qz-claude-060 (xây bộ eval có success criteria + regression): mid → **lead** (chiến lược đo lường, không phải định nghĩa).
- qz-claude-065 (timeout theo route + bulkhead + circuit breaker): mid → **lead** (thiết kế chịu lỗi quy mô lớn).
- qz-claude-170 (memory tool vs compaction vs context editing): mid → **lead** (chọn cơ chế quản lý context qua nhiều phiên).
- qz-claude-021 (chọn Haiku cho phân loại khối lượng lớn): lead → **mid** (chỉ là chọn model theo một tiêu chí, không phải trade-off kiến trúc).
- qz-claude-028 (ghép kết quả batch theo custom_id): mid → **senior** (cơ chế, thứ tự không đảm bảo — bẫy production).
- qz-claude-114 (regex tên tool hợp lệ): giữ **mid** (một quy tắc cú pháp).

Nghiệm thu: `node --check js/data/quiz-claude.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.` (các cảnh báo còn lại là có sẵn từ trước, thuộc topic khác / related-index cũ, không liên quan file này). KHÔNG commit.
Reviewed-by: kilo (T3153R)
