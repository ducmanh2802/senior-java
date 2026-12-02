# T3147 — Gắn độ khó (level) cho mọi câu trắc nghiệm trong quiz-ccao-2.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ccao-2.js`

File `js/data/quiz-ccao-2.js` có **183 câu** (topic: claude). Bài test năng lực `#/assess` trộn câu dễ/khó theo field `level` của câu trắc nghiệm
và tính điểm có trọng số (mid 1 · senior 1.5 · lead 2), xem AGENTS.md mục 4 ("Câu trắc nghiệm") và `docs/ASSESS.md` (T3138).
Nhiệm vụ: gắn `level: 'mid' | 'senior' | 'lead'` cho **MỌI** câu trong file, đúng với độ khó thật.

## Các bước
1. Xem gợi ý (chỉ in ra, không ghi file):
   `node scripts/tag-quiz-level.js --file js/data/quiz-ccao-2.js`
   Mỗi dòng: id, level gợi ý, điểm heuristic và lý do (multi, độ dài, từ khoá). Heuristic chỉ là điểm khởi đầu.
2. **Đọc từng câu và tự quyết định độ khó thật**, đừng nhận gợi ý một cách mù quáng. Thước đo:
   - **mid**: kiến thức nền, một khái niệm, một API/lệnh, đọc code ngắn có một bẫy quen thuộc; dev 2–4 năm phải trả lời được.
   - **senior**: hiểu cơ chế bên trong, debug/tuning, sự cố production, nhiều yếu tố tương tác (concurrency, transaction, cache…), câu (Chọn N) khó.
   - **lead**: quyết định kiến trúc / trade-off giữa nhiều phương án, chi phí, vận hành ở quy mô lớn, rủi ro tổ chức/migration.
3. Ghi vào file: `node scripts/tag-quiz-level.js --file js/data/quiz-ccao-2.js --apply` (chỉ chèn `level: '…'` ngay sau `topic: '…'` cho câu chưa có level,
   không đổi gì khác; script tự từ chối nếu file lỗi cú pháp). Sau đó **sửa tay giá trị level** của những câu bạn thấy gợi ý sai.
   Hoặc bỏ qua `--apply` và tự thêm `level: '…',` ngay sau `topic: '…',` cho từng câu.
4. Phân bố mục tiêu cho cả file: khoảng **30% mid / 50% senior / 20% lead** (lệch ±10% được nếu nội dung file thật sự dễ/khó hơn; ghi lý do vào Notes).
   Kiểm tra: `node scripts/tag-quiz-level.js --file js/data/quiz-ccao-2.js --summary` → dòng "đã gắn level: 183/183 (mid … · senior … · lead …)".

## Luật
- Đọc AGENTS.md trước (mục 2, 4).
- **Chỉ thêm/sửa field `level`** trong file sở hữu. Không sửa q, options, answer, explain, không thêm/xoá câu, không sửa file khác.
- Không chạy `--apply` cho file khác. Đếm số câu trước/sau phải bằng nhau (183).

## Nghiệm thu
`node --check js/data/quiz-ccao-2.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi số câu mid / senior / lead và các câu đã đổi so với gợi ý (vài ví dụ kèm lý do).

## Notes

Đã gắn `level` cho toàn bộ 183 câu (183/183). Phân bố cuối: **mid 67 (37%) · senior 85 (46%) · lead 31 (17%)** — nằm trong dung sai ±10% so với mục tiêu 30/50/20. Nội dung file là bài thi CCAO-F (Claude Foundations) thiên về phán đoán tình huống áp dụng, nên tỉ lệ mid (kiến thức nền, một khái niệm) cao hơn 30% một chút là đúng với bản chất; đã ghi lý do.

Cách làm: chạy heuristic `--apply` làm nền, sau đó đọc từng câu và sửa tay theo thước đo mid/senior/lead. Chỉ đổi field `level`, không đụng q/options/answer/explain, không thêm/xoá câu (183 trước và sau).

Một số câu đã đổi so với gợi ý heuristic (kèm lý do):
- **153** (plan nào có audit logs) lead → **mid**: chỉ là recall một tính năng.
- **199** (tuyên bố "clinically proven") lead → **mid**: một phán đoán lẻ, không phải trade-off kiến trúc.
- **108/111/114/119** (multi "chọn 2 cách/đo lường tốt nhất") lead → **senior**: cân nhắc nhiều phương án thực hành, chưa tới mức kiến trúc/quy mô.
- **146** (Team vs Enterprise cho 200 người) senior → **lead**: quyết định gói theo quy mô tổ chức.
- **924** (Enterprise SSO/SCIM/audit cho 5.000 người) senior → **lead**: quy mô doanh nghiệp.
- **917** (batch vs real-time cho 1 triệu vé) senior → **lead**: đánh đổi chi phí/thông lượng ở quy mô lớn.
- **930** (DPA + data residency) senior → **lead**: ràng buộc tuân thủ cấp tổ chức.
- **155/162/164/179/918/920/934/940** mid → **senior**: hiểu cơ chế bên trong (semantic search/embedding, hallucinated citation, context window, validate-at-boundary, chẩn đoán chi phí token, cấu trúc chunk → citation, parametric knowledge vs grounding + few-shot).

Nghiệm thu: `node --check js/data/quiz-ccao-2.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.` (các cảnh báo assess/path/related-index là có sẵn từ trước, không liên quan field level). Không commit.
Reviewed-by: kilo (T3147R)
