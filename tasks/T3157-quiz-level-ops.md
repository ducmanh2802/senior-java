# T3157 — Gắn độ khó (level) cho mọi câu trắc nghiệm trong quiz-ops.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ops.js`

File `js/data/quiz-ops.js` có **289 câu** (topic: devops, aws, security, primer, ai). Bài test năng lực `#/assess` trộn câu dễ/khó theo field `level` của câu trắc nghiệm
và tính điểm có trọng số (mid 1 · senior 1.5 · lead 2), xem AGENTS.md mục 4 ("Câu trắc nghiệm") và `docs/ASSESS.md` (T3138).
Nhiệm vụ: gắn `level: 'mid' | 'senior' | 'lead'` cho **MỌI** câu trong file, đúng với độ khó thật.

## Các bước
1. Xem gợi ý (chỉ in ra, không ghi file):
   `node scripts/tag-quiz-level.js --file js/data/quiz-ops.js`
   Mỗi dòng: id, level gợi ý, điểm heuristic và lý do (multi, độ dài, từ khoá). Heuristic chỉ là điểm khởi đầu.
2. **Đọc từng câu và tự quyết định độ khó thật**, đừng nhận gợi ý một cách mù quáng. Thước đo:
   - **mid**: kiến thức nền, một khái niệm, một API/lệnh, đọc code ngắn có một bẫy quen thuộc; dev 2–4 năm phải trả lời được.
   - **senior**: hiểu cơ chế bên trong, debug/tuning, sự cố production, nhiều yếu tố tương tác (concurrency, transaction, cache…), câu (Chọn N) khó.
   - **lead**: quyết định kiến trúc / trade-off giữa nhiều phương án, chi phí, vận hành ở quy mô lớn, rủi ro tổ chức/migration.
3. Ghi vào file: `node scripts/tag-quiz-level.js --file js/data/quiz-ops.js --apply` (chỉ chèn `level: '…'` ngay sau `topic: '…'` cho câu chưa có level,
   không đổi gì khác; script tự từ chối nếu file lỗi cú pháp). Sau đó **sửa tay giá trị level** của những câu bạn thấy gợi ý sai.
   Hoặc bỏ qua `--apply` và tự thêm `level: '…',` ngay sau `topic: '…',` cho từng câu.
4. Phân bố mục tiêu cho cả file: khoảng **30% mid / 50% senior / 20% lead** (lệch ±10% được nếu nội dung file thật sự dễ/khó hơn; ghi lý do vào Notes).
   Kiểm tra: `node scripts/tag-quiz-level.js --file js/data/quiz-ops.js --summary` → dòng "đã gắn level: 289/289 (mid … · senior … · lead …)".

## Luật
- Đọc AGENTS.md trước (mục 2, 4).
- **Chỉ thêm/sửa field `level`** trong file sở hữu. Không sửa q, options, answer, explain, không thêm/xoá câu, không sửa file khác.
- Không chạy `--apply` cho file khác. Đếm số câu trước/sau phải bằng nhau (289).

## Nghiệm thu
`node --check js/data/quiz-ops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi số câu mid / senior / lead và các câu đã đổi so với gợi ý (vài ví dụ kèm lý do).

## Notes

Đã gắn level cho toàn bộ 289/289 câu (không thêm/bớt câu, chỉ chạm field `level`).

Phân bố cuối: **mid 101 (35%) · senior 154 (53%) · lead 34 (12%)**.
So với mục tiêu 30/50/20: mid +5%, senior +3%, lead −8% — đều nằm trong biên ±10%.
Lý do lead hơi thấp: file nghiêng về câu vận hành/sự cố cụ thể (devops/aws/security) vốn ở mức senior;
nhiều câu "quyết định kiến trúc/chi phí/vận hành quy mô lớn" đã được nâng lên lead nhưng không đủ 20%.

Ví dụ câu đã sửa so với gợi ý heuristic (giữ heuristic làm điểm khởi đầu, tự đọc rồi quyết):
- qz-devops-010: gợi ý mid → **senior** (shell form vs exec form, PID 1, forward SIGTERM, graceful shutdown — phải hiểu cơ chế tín hiệu).
- qz-devops-015: gợi ý senior → **lead** (CPU limit = CFS quota 100ms, throttle, quyết định bỏ CPU limit cho service latency-sensitive ở quy mô lớn).
- qz-devops-024: gợi ý lead → **senior** (liveness vs readiness, sự cố restart dây chuyền khi DB failover — nhiều yếu tố tương tác).
- qz-devops-026: gợi ý mid → **senior** (ndots/search domain, cơ chế resolver + tuning dnsConfig).
- qz-devops-028: gợi ý mid → **senior** (Argo CD self-heal vs HPA, hai controller giành một field).
- qz-aws-019: gợi ý senior → **lead** (quyết định thiết kế/chi phí ở quy mô tổ chức).
- qz-primer-005: gợi ý lead → **mid** (kiến thức nền, một khái niệm).

Nghiệm thu: `node --check` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.`
(các cảnh báo còn lại là pre-existing, thuộc topic khác, không liên quan quiz-ops).
Reviewed-by: kilo (T3157R)
