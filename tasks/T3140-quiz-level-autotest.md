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

Đã gắn/điều chỉnh level cho toàn bộ 110 câu: **mid 43 (39.1%) · senior 54 (49.1%) · lead 13 (11.8%)**.
Heuristic ban đầu (mid 61 / senior 47 / lead 2) lệch khá nhiều: nhiều câu API/công cụ bị xếp mid; trong khi Lead thực sự ít vì file chủ yếu hỏi cách dùng API/framework, chỉ ~13 câu về chiến lược, kiến trúc hoặc trade-off quy mô/chi phí (vẫn nằm trong biên ±10% của mục tiêu 20% lead).

Ví dụ các câu đã đổi so với gợi ý:
- **mid → lead**: `qz-autotest-026` (sharding 200 test/40 phút thành 4 máy — bài toán chi phí/thời gian CI, cân bằng lịch sử chạy), `qz-autotest-028` (chiến lược login/storageState, secrets, nhiều job CI), `qz-autotest-038` (một container dùng chung cho cả suite — trade-off tái dùng vs cô lập), `qz-autotest-043` (chiến lược Test Pyramid), `qz-autotest-046` (Contract Test trong kiến trúc microservices), `qz-autotest-056` (practice pipeline CI), `qz-autotest-059` (Selenium Grid phân tán), `qz-autotest-066` (ma trận CI, trade-off runner/thời gian).
- **senior → lead**: `qz-autotest-063` (thiết kế BasePage/framework POM), `qz-autotest-079` (workers vs sharding — tài nguyên/cost), `qz-autotest-097` (Allure history/environment qua nhiều build — monitoring flaky ở quy mô CI), `qz-autotest-099` (gộp kết quả allure từ nhiều shard).
- **mid → senior**: `qz-autotest-020` (web-first assertion vs textContent — cơ chế retry), `qz-autotest-023` (frameLocator/iframe), `qz-autotest-031` (lifecycle JUnit, vì sao static), `qz-autotest-051`, `qz-autotest-052`, `qz-autotest-057`, `qz-autotest-058` (Selenium wait/stale element/parallel — debug production), `qz-autotest-071` (pageerror/event order), `qz-autotest-077` (OAuth2 token), `qz-autotest-083` (networkidle), `qz-autotest-091` (scoped locator trong bảng), `qz-autotest-094` (RequestSpecification), `qz-autotest-096` (flaky dữ liệu), `qz-autotest-098` (Docker trên CI).
- **senior → mid**: `qz-autotest-086` (lợi ích POM — kiến thức nền), `qz-autotest-110` (onConsoleMessage — API đơn lẻ).
- Các câu `(Chọn 2)/(Chọn 3)` khó và câu debug/race condition được xếp senior; câu hỏi chiến lược/trade-off/chi phí được xếp lead.

Kiểm tra: `node --check js/data/quiz-autotest.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → `OK — không có lỗi.`, `node scripts/check-owned.js tasks/T3140-quiz-level-autotest.md` → `check-owned: OK`.
