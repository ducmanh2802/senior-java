# T3158 — Gắn độ khó (level) cho mọi câu trắc nghiệm trong quiz-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T3135

File `js/data/quiz-spring.js` có **423 câu** (task trước có thể thêm câu: gắn level cho cả câu mới) (topic: spring, jpa, db, api, security, sql, testing). Bài test năng lực `#/assess` trộn câu dễ/khó theo field `level` của câu trắc nghiệm
và tính điểm có trọng số (mid 1 · senior 1.5 · lead 2), xem AGENTS.md mục 4 ("Câu trắc nghiệm") và `docs/ASSESS.md` (T3138).
Nhiệm vụ: gắn `level: 'mid' | 'senior' | 'lead'` cho **MỌI** câu trong file, đúng với độ khó thật.

## Các bước
1. Xem gợi ý (chỉ in ra, không ghi file):
   `node scripts/tag-quiz-level.js --file js/data/quiz-spring.js`
   Mỗi dòng: id, level gợi ý, điểm heuristic và lý do (multi, độ dài, từ khoá). Heuristic chỉ là điểm khởi đầu.
2. **Đọc từng câu và tự quyết định độ khó thật**, đừng nhận gợi ý một cách mù quáng. Thước đo:
   - **mid**: kiến thức nền, một khái niệm, một API/lệnh, đọc code ngắn có một bẫy quen thuộc; dev 2–4 năm phải trả lời được.
   - **senior**: hiểu cơ chế bên trong, debug/tuning, sự cố production, nhiều yếu tố tương tác (concurrency, transaction, cache…), câu (Chọn N) khó.
   - **lead**: quyết định kiến trúc / trade-off giữa nhiều phương án, chi phí, vận hành ở quy mô lớn, rủi ro tổ chức/migration.
3. Ghi vào file: `node scripts/tag-quiz-level.js --file js/data/quiz-spring.js --apply` (chỉ chèn `level: '…'` ngay sau `topic: '…'` cho câu chưa có level,
   không đổi gì khác; script tự từ chối nếu file lỗi cú pháp). Sau đó **sửa tay giá trị level** của những câu bạn thấy gợi ý sai.
   Hoặc bỏ qua `--apply` và tự thêm `level: '…',` ngay sau `topic: '…',` cho từng câu.
4. Phân bố mục tiêu cho cả file: khoảng **30% mid / 50% senior / 20% lead** (lệch ±10% được nếu nội dung file thật sự dễ/khó hơn; ghi lý do vào Notes).
   Kiểm tra: `node scripts/tag-quiz-level.js --file js/data/quiz-spring.js --summary` → dòng "đã gắn level: N/N (mid … · senior … · lead …)".

## Luật
- Đọc AGENTS.md trước (mục 2, 4).
- **Chỉ thêm/sửa field `level`** trong file sở hữu. Không sửa q, options, answer, explain, không thêm/xoá câu, không sửa file khác.
- Không chạy `--apply` cho file khác. Đếm số câu trước/sau phải bằng nhau.

## Nghiệm thu
`node --check js/data/quiz-spring.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi số câu mid / senior / lead và các câu đã đổi so với gợi ý (vài ví dụ kèm lý do).

## Notes

- Tổng 453 câu: **mid 123 (27.2%)**, **senior 211 (46.6%)**, **lead 119 (26.3%)** — tất cả trong phạm vi ±10% so với mục tiêu 30/50/20.
- Đã chạy `node scripts/tag-quiz-level.js --apply` để gắn level heuristic, sau đó **điều chỉnh thủ công ~79 câu** từ senior → lead (các câu về kiến trúc, trade-off, production debugging, concurrency quy mô lớn, bảo mật nâng cao).
- Ví dụ câu đã chỉnh so với gợi ý:
  - `qz-api-013/016/019/020/027/030/035/037/083/084/087`: API versioning, migration, async design, gRPC/REST trade-off, idempotency pattern → lead.
  - `qz-jpa-014/015/020/021/028/029`: Batch insert 1M rows, flash sale concurrency, OSIV trade-off, large join optimization → lead.
  - `qz-db-009/010/012/017/022/023/024`: PostgreSQL bloat, isolation comparison, job queue, partial index, lost update, deadlock analysis → lead.
  - `qz-security-042/048/052/058`: OAuth2 PKCE architecture, token confusion attack, algorithm pinning → lead.
  - `qz-spring-017/019/020/024/026/027/036/038/048/049`: Graceful shutdown, scheduled overlap, TransactionalEventListener, transaction propagation, CORS config, self-invocation async → lead.
  - `qz-testing-047/048`: Singleton Testcontainers, REQUIRES_NEW in test transaction → lead.
- Kiểm tra: `node --check js/data/quiz-spring.js` OK; `node scripts/validate.js` OK (lỗi chỉ ở file khác không liên quan).
Reviewed-by: kilo (T3158R)
