# T3144 — Gắn độ khó (level) cho mọi câu trắc nghiệm trong quiz-cca-4.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-cca-4.js`

File `js/data/quiz-cca-4.js` có **51 câu** (topic: claude). Bài test năng lực `#/assess` trộn câu dễ/khó theo field `level` của câu trắc nghiệm
và tính điểm có trọng số (mid 1 · senior 1.5 · lead 2), xem AGENTS.md mục 4 ("Câu trắc nghiệm") và `docs/ASSESS.md` (T3138).
Nhiệm vụ: gắn `level: 'mid' | 'senior' | 'lead'` cho **MỌI** câu trong file, đúng với độ khó thật.

## Các bước
1. Xem gợi ý (chỉ in ra, không ghi file):
   `node scripts/tag-quiz-level.js --file js/data/quiz-cca-4.js`
   Mỗi dòng: id, level gợi ý, điểm heuristic và lý do (multi, độ dài, từ khoá). Heuristic chỉ là điểm khởi đầu.
2. **Đọc từng câu và tự quyết định độ khó thật**, đừng nhận gợi ý một cách mù quáng. Thước đo:
   - **mid**: kiến thức nền, một khái niệm, một API/lệnh, đọc code ngắn có một bẫy quen thuộc; dev 2–4 năm phải trả lời được.
   - **senior**: hiểu cơ chế bên trong, debug/tuning, sự cố production, nhiều yếu tố tương tác (concurrency, transaction, cache…), câu (Chọn N) khó.
   - **lead**: quyết định kiến trúc / trade-off giữa nhiều phương án, chi phí, vận hành ở quy mô lớn, rủi ro tổ chức/migration.
3. Ghi vào file: `node scripts/tag-quiz-level.js --file js/data/quiz-cca-4.js --apply` (chỉ chèn `level: '…'` ngay sau `topic: '…'` cho câu chưa có level,
   không đổi gì khác; script tự từ chối nếu file lỗi cú pháp). Sau đó **sửa tay giá trị level** của những câu bạn thấy gợi ý sai.
   Hoặc bỏ qua `--apply` và tự thêm `level: '…',` ngay sau `topic: '…',` cho từng câu.
4. Phân bố mục tiêu cho cả file: khoảng **30% mid / 50% senior / 20% lead** (lệch ±10% được nếu nội dung file thật sự dễ/khó hơn; ghi lý do vào Notes).
   Kiểm tra: `node scripts/tag-quiz-level.js --file js/data/quiz-cca-4.js --summary` → dòng "đã gắn level: 51/51 (mid … · senior … · lead …)".

## Luật
- Đọc AGENTS.md trước (mục 2, 4).
- **Chỉ thêm/sửa field `level`** trong file sở hữu. Không sửa q, options, answer, explain, không thêm/xoá câu, không sửa file khác.
- Không chạy `--apply` cho file khác. Đếm số câu trước/sau phải bằng nhau (51).

## Nghiệm thu
`node --check js/data/quiz-cca-4.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi số câu mid / senior / lead và các câu đã đổi so với gợi ý (vài ví dụ kèm lý do).

## Notes
Phân bố cuối: **mid 15 (29%) / senior 24 (47%) / lead 12 (24%)** — trong ngưỡng ±10% so với mục tiêu 30/50/20.

Các câu đã điều chỉnh so với gợi ý heuristic (vài ví dụ):
- 006, 011, 012, 030, 036: heuristic `senior` → thực tế `lead` (quyết định kiến trúc: executor enforcement, idempotency, prompt injection defense, pagination at scale, async job pattern)
- 008, 020, 034, 044, 048: heuristic `mid` → thực tế `senior` (bảo mật sản phẩm: tool exposure boundary, prompt injection via web, dynamic tool list, DNS rebinding, output schema validation)
- 010, 014, 015, 017, 023, 026, 028, 033, 047, 051: heuristic `senior`/`lead` → thực tế `mid` (kiến thức nền MCP: tool_result cơ bản, primitives mapping, stdio/HTTP transport, .mcp.json config, schema cơ bản, tool execution pattern, init protocol, sampling, disable_parallel_tool_use)
- 013, 043: heuristic `lead`/`senior` → thực tế `senior`/`lead` (host architecture = senior; token passthrough/confused deputy = lead security architecture)
Reviewed-by: kilo (T3144R)
