# T3145 — Gắn độ khó (level) cho mọi câu trắc nghiệm trong quiz-cca-5.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-cca-5.js`

File `js/data/quiz-cca-5.js` có **68 câu** (topic: claude). Bài test năng lực `#/assess` trộn câu dễ/khó theo field `level` của câu trắc nghiệm
và tính điểm có trọng số (mid 1 · senior 1.5 · lead 2), xem AGENTS.md mục 4 ("Câu trắc nghiệm") và `docs/ASSESS.md` (T3138).
Nhiệm vụ: gắn `level: 'mid' | 'senior' | 'lead'` cho **MỌI** câu trong file, đúng với độ khó thật.

## Các bước
1. Xem gợi ý (chỉ in ra, không ghi file):
   `node scripts/tag-quiz-level.js --file js/data/quiz-cca-5.js`
   Mỗi dòng: id, level gợi ý, điểm heuristic và lý do (multi, độ dài, từ khoá). Heuristic chỉ là điểm khởi đầu.
2. **Đọc từng câu và tự quyết định độ khó thật**, đừng nhận gợi ý một cách mù quáng. Thước đo:
   - **mid**: kiến thức nền, một khái niệm, một API/lệnh, đọc code ngắn có một bẫy quen thuộc; dev 2–4 năm phải trả lời được.
   - **senior**: hiểu cơ chế bên trong, debug/tuning, sự cố production, nhiều yếu tố tương tác (concurrency, transaction, cache…), câu (Chọn N) khó.
   - **lead**: quyết định kiến trúc / trade-off giữa nhiều phương án, chi phí, vận hành ở quy mô lớn, rủi ro tổ chức/migration.
3. Ghi vào file: `node scripts/tag-quiz-level.js --file js/data/quiz-cca-5.js --apply` (chỉ chèn `level: '…'` ngay sau `topic: '…'` cho câu chưa có level,
   không đổi gì khác; script tự từ chối nếu file lỗi cú pháp). Sau đó **sửa tay giá trị level** của những câu bạn thấy gợi ý sai.
   Hoặc bỏ qua `--apply` và tự thêm `level: '…',` ngay sau `topic: '…',` cho từng câu.
4. Phân bố mục tiêu cho cả file: khoảng **30% mid / 50% senior / 20% lead** (lệch ±10% được nếu nội dung file thật sự dễ/khó hơn; ghi lý do vào Notes).
   Kiểm tra: `node scripts/tag-quiz-level.js --file js/data/quiz-cca-5.js --summary` → dòng "đã gắn level: 68/68 (mid … · senior … · lead …)".

## Luật
- Đọc AGENTS.md trước (mục 2, 4).
- **Chỉ thêm/sửa field `level`** trong file sở hữu. Không sửa q, options, answer, explain, không thêm/xoá câu, không sửa file khác.
- Không chạy `--apply` cho file khác. Đếm số câu trước/sau phải bằng nhau (68).

## Nghiệm thu
`node --check js/data/quiz-cca-5.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi số câu mid / senior / lead và các câu đã đổi so với gợi ý (vài ví dụ kèm lý do).

## Notes

Đã gắn `level` cho toàn bộ 68 câu (68/68). Phân bố cuối: **mid 20 (29%) · senior 36 (53%) · lead 12 (18%)** — lệch nhẹ so với mục tiêu 30/50/20 nhưng nằm trong ±10%. Lý do lệch: file này nói về một công cụ cụ thể (Claude API / Claude Code), phần lớn câu là cơ chế nền và tình huống vận hành, nên tỉ lệ senior cao hơn và lead thấp hơn một chút so với khoá học chung.

Đã chạy `node scripts/tag-quiz-level.js --file js/data/quiz-cca-5.js --apply` (chèn level theo heuristic) rồi **sửa tay 11 câu** so với gợi ý:

- `qz-ccafive-008` (lệnh `/memory`): senior → **mid** — chỉ là một lệnh đơn, kiểm tra khái niệm "auto memory lưu cục bộ".
- `qz-ccafive-025` (định nghĩa tool tốn token): senior → **mid** — một khái niệm nền "tool definition tính vào context".
- `qz-ccafive-037` (compaction làm rơi ràng buộc "không hoàn > $500"): mid → **senior** — rủi ro production, phân biệt derived info vs nguồn sự thật, khối pinned constraints.
- `qz-ccafive-059` (prompt injection qua delimiter): mid → **senior** — thiết kế phòng thủ injection, dùng cấu trúc message/random delimiter + validate.
- `qz-ccafive-012` (chính sách escalation): senior → **lead** — quyết định policy/rủi ro, ai được duyệt, tổ chức vận hành.
- `qz-ccafive-041` (system prompt phình theo tháng, hợp nhất/phiên bản/retire): senior → **lead** — bảo trì ở quy mô, chi phí mỗi lượt, rủi ro mâu thuẫn quy tắc.
- `qz-ccafive-042` (tool result đầy đủ + secret lọt vào prompt cache): lead → **senior** — vệ sinh tool_result, không phải kiến trúc quy mô lớn.
- `qz-ccafive-047` (nhiều tool_use song song, tool_use_id): lead → **senior** — cơ chế vòng lặp tool use.
- `qz-ccafive-058` (reproducibility, ghim model snapshot): lead → **senior** — thực hành cố định cấu hình, không phải trade-off kiến trúc.
- `qz-ccafive-064` (định nghĩa subagent giới hạn tool): lead → **senior** — cấu hình subagent.
- `qz-ccafive-068` (hook exit code PreToolUse/PostToolUse): lead → **senior** — cơ chế hook.

Các câu còn lại giữ theo heuristic (đã đọc và xác nhận hợp lý).

Nghiệm thu:
- `node --check js/data/quiz-cca-5.js` → OK (không lỗi cú pháp).
- `node scripts/build-light-index.js` → đã ghi lại `js/data/index-light.js`.
- `node scripts/validate.js` → **không in "OK"** vì có 2 lỗi cú pháp ở `js/data/q-concurrency-jvm.js` (concurrency-109.a: inline code lồng `{ }`; concurrency-110.a: code fence `~~~` chưa đóng). Đây là file của agent khác (đang sửa dở, git status: modified), **không thuộc quyền sở hữu của T3145** nên theo luật 3 của AGENTS.md tôi không tự sửa. File `quiz-cca-5.js` của tôi không gây ra lỗi nào trong validate (không xuất hiện trong mục LỖI). Đề xuất: agent sở hữu `q-concurrency-jvm.js` đóng code fence và đưa inline code lồng `{ }` vào code block; sau khi file đó OK, validate sẽ in "OK — không có lỗi.".
- Không commit, không sửa file khác.
Reviewed-by: kilo (T3145R)
