# T3154 — Gắn độ khó (level) cho mọi câu trắc nghiệm trong quiz-design.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-design.js`
After: T2901

File `js/data/quiz-design.js` có **236 câu** (task trước có thể thêm câu: gắn level cho cả câu mới) (topic: design, architecture, microservices, scenario, banking). Bài test năng lực `#/assess` trộn câu dễ/khó theo field `level` của câu trắc nghiệm
và tính điểm có trọng số (mid 1 · senior 1.5 · lead 2), xem AGENTS.md mục 4 ("Câu trắc nghiệm") và `docs/ASSESS.md` (T3138).
Nhiệm vụ: gắn `level: 'mid' | 'senior' | 'lead'` cho **MỌI** câu trong file, đúng với độ khó thật.

## Các bước
1. Xem gợi ý (chỉ in ra, không ghi file):
   `node scripts/tag-quiz-level.js --file js/data/quiz-design.js`
   Mỗi dòng: id, level gợi ý, điểm heuristic và lý do (multi, độ dài, từ khoá). Heuristic chỉ là điểm khởi đầu.
2. **Đọc từng câu và tự quyết định độ khó thật**, đừng nhận gợi ý một cách mù quáng. Thước đo:
   - **mid**: kiến thức nền, một khái niệm, một API/lệnh, đọc code ngắn có một bẫy quen thuộc; dev 2–4 năm phải trả lời được.
   - **senior**: hiểu cơ chế bên trong, debug/tuning, sự cố production, nhiều yếu tố tương tác (concurrency, transaction, cache…), câu (Chọn N) khó.
   - **lead**: quyết định kiến trúc / trade-off giữa nhiều phương án, chi phí, vận hành ở quy mô lớn, rủi ro tổ chức/migration.
3. Ghi vào file: `node scripts/tag-quiz-level.js --file js/data/quiz-design.js --apply` (chỉ chèn `level: '…'` ngay sau `topic: '…'` cho câu chưa có level,
   không đổi gì khác; script tự từ chối nếu file lỗi cú pháp). Sau đó **sửa tay giá trị level** của những câu bạn thấy gợi ý sai.
   Hoặc bỏ qua `--apply` và tự thêm `level: '…',` ngay sau `topic: '…',` cho từng câu.
4. Phân bố mục tiêu cho cả file: khoảng **30% mid / 50% senior / 20% lead** (lệch ±10% được nếu nội dung file thật sự dễ/khó hơn; ghi lý do vào Notes).
   Kiểm tra: `node scripts/tag-quiz-level.js --file js/data/quiz-design.js --summary` → dòng "đã gắn level: N/N (mid … · senior … · lead …)".

## Luật
- Đọc AGENTS.md trước (mục 2, 4).
- **Chỉ thêm/sửa field `level`** trong file sở hữu. Không sửa q, options, answer, explain, không thêm/xoá câu, không sửa file khác.
- Không chạy `--apply` cho file khác. Đếm số câu trước/sau phải bằng nhau.

## Nghiệm thu
`node --check js/data/quiz-design.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi số câu mid / senior / lead và các câu đã đổi so với gợi ý (vài ví dụ kèm lý do).

## Notes
- File hiện có **306 câu** (task trước đã thêm câu), tất cả đều đã có `level`; đã rà lại từng câu và chỉ sửa field `level` (59 câu), không đổi q/options/answer/explain, số câu trước/sau đều 306.
- Phân bố cuối: **mid 89 (29,1%) · senior 167 (54,6%) · lead 50 (16,3%)**. Mid và senior sát mục tiêu; lead thấp hơn 20% khoảng 3,7 điểm vì nhiều câu `design`/`scenario` là điều tra, cấu hình, xử lý sự cố production cụ thể (senior) chứ không phải quyết định tổ chức/migration/chi phí quy mô lớn; vẫn giữ 50 câu lead cho các trade-off kiến trúc, chi phí, migration, vận hành quy mô lớn.
- Ví dụ đã sửa so với gợi ý heuristic:
  - `qz-design-024` (strong vs eventual consistency), `qz-design-026` (Kafka key theo order_id), `qz-design-052`/`055` (SOLID OCP/DIP đọc code), `qz-design-092`/`100`/`110` (cache-aside, hot key), `qz-architecture-039` (lợi ích Hexagonal), `qz-banking-039`/`046`/`075` (idempotency/retry cơ bản): lead → mid.
  - `qz-design-010` (distributed lock hết TTL khi GC pause), `qz-microservices-008` (max.poll.records gây rebalance), `qz-scenario-018`/`032`/`038`/`042`/`046` (CPU throttling, deadlock, circuit breaker, Hikari, thread pool): mid/lead → senior.
  - `qz-design-011`/`025`/`028` (cache stale, bảo vệ khi downstream chậm), `qz-architecture-007`/`014`/`057`/`065` (proxy self-invocation, Spring Modulith, ADR, Event Sourcing trade-off), `qz-banking-050`/`052`/`059` (chia tiền làm tròn, timezone cut-off, idempotency key): lead → senior.
- Đã chạy `node --check js/data/quiz-design.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3154-quiz-level-design.md` → `check-owned: OK`.
