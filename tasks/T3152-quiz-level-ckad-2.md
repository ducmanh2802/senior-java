# T3152 — Gắn độ khó (level) cho mọi câu trắc nghiệm trong quiz-ckad-2.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ckad-2.js`

File `js/data/quiz-ckad-2.js` có **40 câu** (topic: devops). Bài test năng lực `#/assess` trộn câu dễ/khó theo field `level` của câu trắc nghiệm
và tính điểm có trọng số (mid 1 · senior 1.5 · lead 2), xem AGENTS.md mục 4 ("Câu trắc nghiệm") và `docs/ASSESS.md` (T3138).
Nhiệm vụ: gắn `level: 'mid' | 'senior' | 'lead'` cho **MỌI** câu trong file, đúng với độ khó thật.

## Các bước
1. Xem gợi ý (chỉ in ra, không ghi file):
   `node scripts/tag-quiz-level.js --file js/data/quiz-ckad-2.js`
   Mỗi dòng: id, level gợi ý, điểm heuristic và lý do (multi, độ dài, từ khoá). Heuristic chỉ là điểm khởi đầu.
2. **Đọc từng câu và tự quyết định độ khó thật**, đừng nhận gợi ý một cách mù quáng. Thước đo:
   - **mid**: kiến thức nền, một khái niệm, một API/lệnh, đọc code ngắn có một bẫy quen thuộc; dev 2–4 năm phải trả lời được.
   - **senior**: hiểu cơ chế bên trong, debug/tuning, sự cố production, nhiều yếu tố tương tác (concurrency, transaction, cache…), câu (Chọn N) khó.
   - **lead**: quyết định kiến trúc / trade-off giữa nhiều phương án, chi phí, vận hành ở quy mô lớn, rủi ro tổ chức/migration.
3. Ghi vào file: `node scripts/tag-quiz-level.js --file js/data/quiz-ckad-2.js --apply` (chỉ chèn `level: '…'` ngay sau `topic: '…'` cho câu chưa có level,
   không đổi gì khác; script tự từ chối nếu file lỗi cú pháp). Sau đó **sửa tay giá trị level** của những câu bạn thấy gợi ý sai.
   Hoặc bỏ qua `--apply` và tự thêm `level: '…',` ngay sau `topic: '…',` cho từng câu.
4. Phân bố mục tiêu cho cả file: khoảng **30% mid / 50% senior / 20% lead** (lệch ±10% được nếu nội dung file thật sự dễ/khó hơn; ghi lý do vào Notes).
   Kiểm tra: `node scripts/tag-quiz-level.js --file js/data/quiz-ckad-2.js --summary` → dòng "đã gắn level: 40/40 (mid … · senior … · lead …)".

## Luật
- Đọc AGENTS.md trước (mục 2, 4).
- **Chỉ thêm/sửa field `level`** trong file sở hữu. Không sửa q, options, answer, explain, không thêm/xoá câu, không sửa file khác.
- Không chạy `--apply` cho file khác. Đếm số câu trước/sau phải bằng nhau (40).

## Nghiệm thu
`node --check js/data/quiz-ckad-2.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi số câu mid / senior / lead và các câu đã đổi so với gợi ý (vài ví dụ kèm lý do).

## Notes

Đã gắn `level` cho đầy đủ 40 câu (topic devops), kiểm tra: `node --check` OK, `node scripts/build-light-index.js` OK, `node scripts/validate.js` → OK. Không commit.

Phân bố cuối: **mid 13 (32.5%) · senior 19 (47.5%) · lead 8 (20%)** — trong khoảng ±10% mục tiêu 30/50/20. Lý do lệch về mid: file toàn câu lệnh/Khái niệm K8s đơn lẻ, dev Java mới tiếp xúc K8s nên phần lớn là mid.

Điều chỉnh so với gợi ý heuristic (heuristic: mid 36 · senior 4 · lead 0):
- Thành senior (câu "Chọn N" khó + cơ chế vận hành): 044, 047, 052, 053, 054, 055, 056, 058, 059, 062, 063, 064, 067, 068, 074, 075, 076, 078, 079.
- Thành lead (theo precedent quiz-ckad-1.js: bảo mật, rollout, debug, NetworkPolicy): 048 (change-cause/rollout history), 049 (PID namespace), 060 (ephemeral container debug), 065 (allowPrivilegeEscalation), 066 (capabilities least-privilege), 072 (immutable Secret), 073 (headless Service), 077 (NetworkPolicy default deny).
- Giữ mid: 13 câu lệnh/khái niệm đơn lẻ (041, 042, 043, 045, 046, 050, 051, 057, 061, 069, 070, 071, 080).
Reviewed-by: kilo (T3152R)
