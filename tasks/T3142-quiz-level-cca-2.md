# T3142 — Gắn độ khó (level) cho mọi câu trắc nghiệm trong quiz-cca-2.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-cca-2.js`

File `js/data/quiz-cca-2.js` có **55 câu** (topic: claude). Bài test năng lực `#/assess` trộn câu dễ/khó theo field `level` của câu trắc nghiệm
và tính điểm có trọng số (mid 1 · senior 1.5 · lead 2), xem AGENTS.md mục 4 ("Câu trắc nghiệm") và `docs/ASSESS.md` (T3138).
Nhiệm vụ: gắn `level: 'mid' | 'senior' | 'lead'` cho **MỌI** câu trong file, đúng với độ khó thật.

## Các bước
1. Xem gợi ý (chỉ in ra, không ghi file):
   `node scripts/tag-quiz-level.js --file js/data/quiz-cca-2.js`
   Mỗi dòng: id, level gợi ý, điểm heuristic và lý do (multi, độ dài, từ khoá). Heuristic chỉ là điểm khởi đầu.
2. **Đọc từng câu và tự quyết định độ khó thật**, đừng nhận gợi ý một cách mù quáng. Thước đo:
   - **mid**: kiến thức nền, một khái niệm, một API/lệnh, đọc code ngắn có một bẫy quen thuộc; dev 2–4 năm phải trả lời được.
   - **senior**: hiểu cơ chế bên trong, debug/tuning, sự cố production, nhiều yếu tố tương tác (concurrency, transaction, cache…), câu (Chọn N) khó.
   - **lead**: quyết định kiến trúc / trade-off giữa nhiều phương án, chi phí, vận hành ở quy mô lớn, rủi ro tổ chức/migration.
3. Ghi vào file: `node scripts/tag-quiz-level.js --file js/data/quiz-cca-2.js --apply` (chỉ chèn `level: '…'` ngay sau `topic: '…'` cho câu chưa có level,
   không đổi gì khác; script tự từ chối nếu file lỗi cú pháp). Sau đó **sửa tay giá trị level** của những câu bạn thấy gợi ý sai.
   Hoặc bỏ qua `--apply` và tự thêm `level: '…',` ngay sau `topic: '…',` cho từng câu.
4. Phân bố mục tiêu cho cả file: khoảng **30% mid / 50% senior / 20% lead** (lệch ±10% được nếu nội dung file thật sự dễ/khó hơn; ghi lý do vào Notes).
   Kiểm tra: `node scripts/tag-quiz-level.js --file js/data/quiz-cca-2.js --summary` → dòng "đã gắn level: 55/55 (mid … · senior … · lead …)".

## Luật
- Đọc AGENTS.md trước (mục 2, 4).
- **Chỉ thêm/sửa field `level`** trong file sở hữu. Không sửa q, options, answer, explain, không thêm/xoá câu, không sửa file khác.
- Không chạy `--apply` cho file khác. Đếm số câu trước/sau phải bằng nhau (55).

## Nghiệm thu
`node --check js/data/quiz-cca-2.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi số câu mid / senior / lead và các câu đã đổi so với gợi ý (vài ví dụ kèm lý do).

## Notes

- Đã gắn `level` cho 55/55 câu (topic claude), không đổi q/options/answer/explain, không thêm/xoá câu, không sửa file khác. Số câu trước/sau bằng nhau (55).
- Phân bố cuối: mid 21 (38%) / senior 25 (45%) / lead 9 (16%), nằm trong khoảng ±10% mục tiêu 30/50/20. File này chủ yếu là cấu hình Claude Code (1 khái niệm/1 API mỗi câu) nên mức mid cao hơn đối với heuristic; câu multi (Chọn N) và các quyết định quy mô/org đều được đánh giá senior/lead.
- Các câu đổi so với gợi ý heuristic (và lý do):
  - lead→mid: qz-ccaf-001 (1 khái niệm phân chia CLAUDE.md project/user), qz-ccaf-008/019/043/055 (multi nhưng kết hợp 2 khái niệm cơ bản, không trade-off kiến trúc).
  - senior→mid: qz-ccaf-002, 006, 007, 010, 017, 018, 031, 034, 035, 037, 039, 042, 044, 045, 051 (mỗi câu 1 khái niệm/file/lệnh duy nhất, dev 2–4 năm trả lời được).
  - mid→senior: qz-ccaf-003 (ranh giới bảo mật: hướng dẫn mềm vs quy tắc quyền cưỡng chế), qz-ccaf-015 (tối ưu hook), qz-ccaf-047 (quản lý ngữ cảnh phiên dài).
  - senior→lead: qz-ccaf-005 (quyết định scope quy tắc monorepo), qz-ccaf-009 (xung đột enterprise deny vs project allow, fail-closed), qz-ccaf-014 (cổng kiểm tra release production), qz-ccaf-020 (quy trình plan mode cho tính năng đa dịch vụ), qz-ccaf-033 (strategy scope MCP cá nhân qua nhiều repo), qz-ccaf-036 (trade-off nguồn sự thật vs độ dài context), qz-ccaf-046 (thiết kế quyền script triển khai production), qz-ccaf-048 (quyết định fail-closed hook).
  - lead→senior: qz-ccaf-016, 026, 029, 032, 040 (câu Chọn 2 nhưng nội dung không đòi hỏi quyết định kiến trúc/trade-off lớn).
- Giữ nguyên level heuristic cho các câu chưa kể trên (004, 011, 012, 013, 021, 022, 023, 024, 025, 027, 028, 030, 041, 046, 049, 050, 052, 054…).
- `node --check` OK, `node scripts/build-light-index.js` OK, `node scripts/validate.js` → `OK — không có lỗi.`
Reviewed-by: kilo (T3142R)
