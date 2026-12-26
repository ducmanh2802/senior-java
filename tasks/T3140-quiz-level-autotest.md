# T3140 — Gắn độ khó (level) cho mọi câu trắc nghiệm trong quiz-autotest.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-autotest.js`
After: T3097

File `js/data/quiz-autotest.js` có **90 câu** (task trước có thể thêm câu: gắn level cho cả câu mới) (topic: autotest). Bài test năng lực `#/assess` trộn câu dễ/khó theo field `level` của câu trắc nghiệm
và tính điểm có trọng số (mid 1 · senior 1.5 · lead 2), xem AGENTS.md mục 4 ("Câu trắc nghiệm") và `docs/ASSESS.md` (T3138).
Nhiệm vụ: gắn `level: 'mid' | 'senior' | 'lead'` cho **MỌI** câu trong file, đúng với độ khó thật.

## Các bước
1. Xem gợi ý (chỉ in ra, không ghi file):
   `node scripts/tag-quiz-level.js --file js/data/quiz-autotest.js`
   Mỗi dòng: id, level gợi ý, điểm heuristic và lý do (multi, độ dài, từ khoá). Heuristic chỉ là điểm khởi đầu.
2. **Đọc từng câu và tự quyết định độ khó thật**, đừng nhận gợi ý một cách mù quáng. Thước đo:
   - **mid**: kiến thức nền, một khái niệm, một API/lệnh, đọc code ngắn có một bẫy quen thuộc; dev 2–4 năm phải trả lời được.
   - **senior**: hiểu cơ chế bên trong, debug/tuning, sự cố production, nhiều yếu tố tương tác (concurrency, transaction, cache…), câu (Chọn N) khó.
   - **lead**: quyết định kiến trúc / trade-off giữa nhiều phương án, chi phí, vận hành ở quy mô lớn, rủi ro tổ chức/migration.
3. Ghi vào file: `node scripts/tag-quiz-level.js --file js/data/quiz-autotest.js --apply` (chỉ chèn `level: '…'` ngay sau `topic: '…'` cho câu chưa có level,
   không đổi gì khác; script tự từ chối nếu file lỗi cú pháp). Sau đó **sửa tay giá trị level** của những câu bạn thấy gợi ý sai.
   Hoặc bỏ qua `--apply` và tự thêm `level: '…',` ngay sau `topic: '…',` cho từng câu.
4. Phân bố mục tiêu cho cả file: khoảng **30% mid / 50% senior / 20% lead** (lệch ±10% được nếu nội dung file thật sự dễ/khó hơn; ghi lý do vào Notes).
   Kiểm tra: `node scripts/tag-quiz-level.js --file js/data/quiz-autotest.js --summary` → dòng "đã gắn level: N/N (mid … · senior … · lead …)".

## Luật
- Đọc AGENTS.md trước (mục 2, 4).
- **Chỉ thêm/sửa field `level`** trong file sở hữu. Không sửa q, options, answer, explain, không thêm/xoá câu, không sửa file khác.
- Không chạy `--apply` cho file khác. Đếm số câu trước/sau phải bằng nhau.

## Nghiệm thu
`node --check js/data/quiz-autotest.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi số câu mid / senior / lead và các câu đã đổi so với gợi ý (vài ví dụ kèm lý do).

## Notes
- File hiện có 110 câu (không phải 90 như dòng mô tả: các task trước đã thêm 20 câu). Đã gắn level cho 110/110; số câu trước = sau = 110, không thêm/xoá câu.
- Phân bố sau khi chấm: **mid 36 (32.7%) · senior 57 (51.8%) · lead 17 (15.5%)**.
  Lý do lead thấp hơn 20%: file chủ yếu là API/tooling (Playwright, Selenium, RestAssured, Testcontainers, JUnit/Mockito) cho dev Java 4 năm chưa nhiều automation; lead chỉ dành cho câu có quyết định chiến lược/pipeline/suite (sharding, CI, secrets, parallel suite, merge report, test pyramid...). 17/110 = 15.5% vẫn trong khoảng lệch ±10% (10–30%).
- Chỉ sửa 40 dòng `level:`. So sánh dữ liệu trước/sau: **0 thay đổi** ở q/options/answer/explain/multi; chỉ field level đổi (đã kiểm tra bằng script, không dùng git checkout/stash).
- Ví dụ đổi so với gợi ý heuristic (kèm lý do):
  - `qz-autotest-020`: mid -> senior — web-first assertion vs `textContent()` khác nhau ở cơ chế auto-retry/điều kiện chờ, không chỉ syntax.
  - `qz-autotest-026`: mid -> senior — `--shard=1/4` trên nhiều máy CI là kiến trúc chạy song song, không chỉ một cú pháp.
  - `qz-autotest-035`: mid -> senior — `ArgumentCaptor` (Chọn 2) cho đối tượng tham số phức tạp, cần hiểu stub/verify.
  - `qz-autotest-091`: mid -> senior — locator theo row (`tr:has-text` + `getByRole`) trộn bộ lọc/vị trí, dễ gãy nếu hiểu sai.
  - `qz-autotest-096`: mid -> senior — email duy nhất/dọn dẹp là chiến lược dữ liệu chống flaky, không chỉ một dòng code.
  - `qz-autotest-058`: mid -> senior — `StaleElementReference` do DOM re-render; cần tìm lại/`refreshed`, lỗi debug cụ thể.
  - `qz-autotest-015`, `039`, `043`, `056`, `090`, `095`, `102`: heuristic senior -> lead — practice/pipeline/suite-level (CI, Testcontainers vs H2, test pyramid, E2E stability, JUnit parallel, báo cáo).
  - `qz-autotest-028`: heuristic lead, trước đang senior -> lead — chiến lược secrets/ổn định suite.
  - `qz-autotest-057`, `059`, `066`, `094`, `109`: heuristic mid -> lead — chiến lược parallel suite/Selenium Grid/CI matrix/reuse spec/sharding vs parallel; `099`: heuristic senior -> lead — merge report nhiều shard.
  - `qz-autotest-110`: trước đang senior -> mid (heuristic mid) — `page.onConsoleMessage` chỉ là listener log console, API cơ bản.
- `node --check js/data/quiz-autotest.js` -> OK; `node scripts/build-light-index.js` -> ghi `js/data/index-light.js` (file dẫn xuất, Nghiệm thu yêu cầu chạy); `node scripts/validate.js` -> `OK — không có lỗi.` (cảnh báo khác file không thuộc task); `node scripts/check-owned.js tasks/T3140-quiz-level-autotest.md` -> `check-owned: OK`.
- KHÔNG commit/push, KHÔNG tạo branch.
