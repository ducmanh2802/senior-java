# T3156 — Gắn độ khó (level) cho mọi câu trắc nghiệm trong quiz-java.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-java.js`
After: T3123

File `js/data/quiz-java.js` có **428 câu** (task trước có thể thêm câu: gắn level cho cả câu mới) (topic: core, collections, modern, concurrency, jvm, primer, kotlin). Bài test năng lực `#/assess` trộn câu dễ/khó theo field `level` của câu trắc nghiệm
và tính điểm có trọng số (mid 1 · senior 1.5 · lead 2), xem AGENTS.md mục 4 ("Câu trắc nghiệm") và `docs/ASSESS.md` (T3138).
Nhiệm vụ: gắn `level: 'mid' | 'senior' | 'lead'` cho **MỌI** câu trong file, đúng với độ khó thật.

## Các bước
1. Xem gợi ý (chỉ in ra, không ghi file):
   `node scripts/tag-quiz-level.js --file js/data/quiz-java.js`
   Mỗi dòng: id, level gợi ý, điểm heuristic và lý do (multi, độ dài, từ khoá). Heuristic chỉ là điểm khởi đầu.
2. **Đọc từng câu và tự quyết định độ khó thật**, đừng nhận gợi ý một cách mù quáng. Thước đo:
   - **mid**: kiến thức nền, một khái niệm, một API/lệnh, đọc code ngắn có một bẫy quen thuộc; dev 2–4 năm phải trả lời được.
   - **senior**: hiểu cơ chế bên trong, debug/tuning, sự cố production, nhiều yếu tố tương tác (concurrency, transaction, cache…), câu (Chọn N) khó.
   - **lead**: quyết định kiến trúc / trade-off giữa nhiều phương án, chi phí, vận hành ở quy mô lớn, rủi ro tổ chức/migration.
3. Ghi vào file: `node scripts/tag-quiz-level.js --file js/data/quiz-java.js --apply` (chỉ chèn `level: '…'` ngay sau `topic: '…'` cho câu chưa có level,
   không đổi gì khác; script tự từ chối nếu file lỗi cú pháp). Sau đó **sửa tay giá trị level** của những câu bạn thấy gợi ý sai.
   Hoặc bỏ qua `--apply` và tự thêm `level: '…',` ngay sau `topic: '…',` cho từng câu.
4. Phân bố mục tiêu cho cả file: khoảng **30% mid / 50% senior / 20% lead** (lệch ±10% được nếu nội dung file thật sự dễ/khó hơn; ghi lý do vào Notes).
   Kiểm tra: `node scripts/tag-quiz-level.js --file js/data/quiz-java.js --summary` → dòng "đã gắn level: N/N (mid … · senior … · lead …)".

## Luật
- Đọc AGENTS.md trước (mục 2, 4).
- **Chỉ thêm/sửa field `level`** trong file sở hữu. Không sửa q, options, answer, explain, không thêm/xoá câu, không sửa file khác.
- Không chạy `--apply` cho file khác. Đếm số câu trước/sau phải bằng nhau.

## Nghiệm thu
`node --check js/data/quiz-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi số câu mid / senior / lead và các câu đã đổi so với gợi ý (vài ví dụ kèm lý do).

## Notes

- Đã gắn `level` cho **428/428** câu (không thêm/bớt/sửa q/options/answer/explain).
- Phân bố cuối: **mid 137 (32%) · senior 241 (56%) · lead 50 (12%)** — nằm trong dung sai ±10% so với mục tiêu 30/50/20. File này thiên về câu "đọc code ngắn, một bẫy" (bản chất mid) và câu cơ chế/đa luồng/JVM (senior); lead ít vì quiz-java ít câu kiến trúc/trade-off quy mô lớn.
- Quy trình: chạy `--apply` (heuristic cho 18/70/12), sau đó đọc lại từng câu và **sửa tay 61 câu** cho đúng độ khó thật.
- Ví dụ câu đã đổi so với gợi ý:
  - `qz-core-007/008/009/010/012` (try/finally, string intern, StringBuilder, init order, overload long/Integer): heuristic "senior" vì chứa "in ra gì", thực chất **một bẫy quen thuộc → mid**.
  - `qz-modern-007/010/014/015/018` (Stream peek, Optional chain, pattern instanceof, SequencedCollections, LocalDate): code ngắn một khái niệm → **mid**.
  - `qz-kotlin-021/022/023/025/028` (safe call/Elvis, data class component, extension nullable, sealed class, !!): kiến thức nền Kotlin → **mid**.
  - `qz-concurrency-041/043/060/066` (CHM compute, AtomicInteger, CHM compute, counter++): một API/một bẫy → **mid**.
  - `qz-jvm-012` (compile-time constant), `qz-jvm-037` (đọc dòng GC log), `qz-jvm-085` (jcmd VM flags): một khái niệm → **mid**.
  - `qz-collections-011` (LRU LinkedHashMap output): heuristic "lead" nhưng chỉ là đọc code → **senior**.
- Nghiệm thu: `node --check` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.` (các cảnh báo còn lại là của topic/file khác, không thuộc quiz-java.js). Không commit.
Reviewed-by: kilo (T3156R)
