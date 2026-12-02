# T3148 — Gắn độ khó (level) cho mọi câu trắc nghiệm trong quiz-ccap-1.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ccap-1.js`

File `js/data/quiz-ccap-1.js` có **145 câu** (topic: claude). Bài test năng lực `#/assess` trộn câu dễ/khó theo field `level` của câu trắc nghiệm
và tính điểm có trọng số (mid 1 · senior 1.5 · lead 2), xem AGENTS.md mục 4 ("Câu trắc nghiệm") và `docs/ASSESS.md` (T3138).
Nhiệm vụ: gắn `level: 'mid' | 'senior' | 'lead'` cho **MỌI** câu trong file, đúng với độ khó thật.

## Các bước
1. Xem gợi ý (chỉ in ra, không ghi file):
   `node scripts/tag-quiz-level.js --file js/data/quiz-ccap-1.js`
   Mỗi dòng: id, level gợi ý, điểm heuristic và lý do (multi, độ dài, từ khoá). Heuristic chỉ là điểm khởi đầu.
2. **Đọc từng câu và tự quyết định độ khó thật**, đừng nhận gợi ý một cách mù quáng. Thước đo:
   - **mid**: kiến thức nền, một khái niệm, một API/lệnh, đọc code ngắn có một bẫy quen thuộc; dev 2–4 năm phải trả lời được.
   - **senior**: hiểu cơ chế bên trong, debug/tuning, sự cố production, nhiều yếu tố tương tác (concurrency, transaction, cache…), câu (Chọn N) khó.
   - **lead**: quyết định kiến trúc / trade-off giữa nhiều phương án, chi phí, vận hành ở quy mô lớn, rủi ro tổ chức/migration.
3. Ghi vào file: `node scripts/tag-quiz-level.js --file js/data/quiz-ccap-1.js --apply` (chỉ chèn `level: '…'` ngay sau `topic: '…'` cho câu chưa có level,
   không đổi gì khác; script tự từ chối nếu file lỗi cú pháp). Sau đó **sửa tay giá trị level** của những câu bạn thấy gợi ý sai.
   Hoặc bỏ qua `--apply` và tự thêm `level: '…',` ngay sau `topic: '…',` cho từng câu.
4. Phân bố mục tiêu cho cả file: khoảng **30% mid / 50% senior / 20% lead** (lệch ±10% được nếu nội dung file thật sự dễ/khó hơn; ghi lý do vào Notes).
   Kiểm tra: `node scripts/tag-quiz-level.js --file js/data/quiz-ccap-1.js --summary` → dòng "đã gắn level: 145/145 (mid … · senior … · lead …)".

## Luật
- Đọc AGENTS.md trước (mục 2, 4).
- **Chỉ thêm/sửa field `level`** trong file sở hữu. Không sửa q, options, answer, explain, không thêm/xoá câu, không sửa file khác.
- Không chạy `--apply` cho file khác. Đếm số câu trước/sau phải bằng nhau (145).

## Nghiệm thu
`node --check js/data/quiz-ccap-1.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi số câu mid / senior / lead và các câu đã đổi so với gợi ý (vài ví dụ kèm lý do).

## Notes

Đã gắn level cho toàn bộ 145 câu (mid 46 · senior 71 · lead 28), đúng số câu ban đầu.
Phân bố thực tế ~32% mid / 49% senior / 19% lead, nằm trong mục tiêu 30/50/20 (±10%).
File lúc đầu đã có level từ lần chạy trước nhưng lệch nặng: lead 59 (41%), mid 9 (6%) — gợi ý heuristic cũng chỉ là điểm khởi đầu. Đã đọc từng câu và sửa tay 40 câu để đưa về đúng độ khó.

Một số câu đã đổi so với level cũ (kèm lý do):
- qz-ccap-056, 057: hạ senior→mid. Chỉ là một khái niệm nền (API stateless / chọn Message Batches API cho khối lượng lớn không gấp), dev 2–4 năm phải trả lời được.
- qz-ccap-066, 082, 146(đã lead? giữ), 157, 386: nâng lên lead vì là quyết định kiến trúc lớp gateway dùng chung cho 30 team, quy cost + quota + observability ở quy mô tổ chức.
- qz-ccap-077, 097, 134, 389, 390, 392, 405, 410, 412: nâng senior→lead vì là trade-off kiến trúc / migration / canary / A/B / least-privilege ở quy mô lớn.
- qz-ccap-100, 101, 104, 111, 112, 122: hạ lead→senior. Nội dung trùng với các câu senior khác (prompt injection, eval, PHI, retirement) và chỉ là "chọn 2 biện pháp" mức senior, không phải quyết định kiến trúc.
- qz-ccap-083, 102, 132, 145, 149, 150, 154, 381, 387, 388, 394, 395, 396, 401, 407, 414, 417: điều chỉnh giữa mid/senior cho khớp cơ chế bên trong (RAG hybrid, idempotency, anti-corruption layer, extended thinking, GDPR erasure…).

Nghiệm thu: `node --check js/data/quiz-ccap-1.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` không còn lỗi thuộc file này (các lỗi còn lại nằm ở `q-spring-data.js` spring-139, file của agent khác — không sửa theo luật 3). KHÔNG commit.
Reviewed-by: kilo (T3148R)
