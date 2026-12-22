# T4256 — 8 câu behavioral: dev thời AI — tư duy giải quyết vấn đề, communication, performance

Status: DONE
Agent: claude
Owns: `js/data/q-soft.js`

## Bối cảnh
Khi AI viết được phần lớn code, nhà tuyển dụng chấm dev chủ yếu ở 3 năng lực: **(1) tư duy giải quyết vấn đề**, **(2) communication**, **(3) performance** (năng suất ra kết quả + hiệu năng hệ thống). Cùng công cụ AI: người hiểu nền tảng thì giao việc đúng, kiểm được kết quả nên làm nhẹ nhàng; người thiếu nền thì bắt AI "fix đi fix lại", đốt token mà vẫn lỗi. Người phỏng vấn muốn nghe ứng viên chứng minh 3 năng lực này bằng tình huống thật.

## Việc cần làm
Thêm ĐÚNG 8 câu, topic `behavioral`, id `behavioral-141` → `behavioral-148` (tiếp sau behavioral-140), đẩy vào cuối `js/data/q-soft.js`. Mỗi câu là câu hỏi phỏng vấn thật, không hỏi định nghĩa suông:
1. behavioral-141 (senior): Kể một bug khó bạn đã xử lý có dùng AI hỗ trợ: bạn chia bài toán, lập giả thuyết, kiểm chứng thế nào, và lúc nào bạn ngừng hỏi AI để tự điều tra?
2. behavioral-142 (senior): AI sửa một lỗi 3–4 lần vẫn không xong. Bạn làm gì tiếp? (chẩn đoán gốc, thu hẹp phạm vi, viết test tái hiện, đưa lại AI bối cảnh chính xác)
3. behavioral-143 (mid): Bạn đánh giá và review code do AI sinh ra thế nào trước khi merge? (race condition, transaction, bảo mật, N+1, test)
4. behavioral-144 (senior): Bạn viết yêu cầu/đặc tả cho AI (hoặc cho đồng đội) thế nào để ra đúng ngay lần đầu? So sánh prompt tồi và prompt tốt cho một tính năng Spring Boot.
5. behavioral-145 (senior): Giải thích một quyết định kỹ thuật có trade-off cho BA/PM không rành kỹ thuật — ví dụ cụ thể và cách bạn trình bày.
6. behavioral-146 (lead): Trong team, mức dùng AI rất chênh lệch (người đốt token không ra kết quả, người làm nhanh). Là lead, bạn đo năng suất và nâng kỹ năng dùng AI của team thế nào?
7. behavioral-147 (senior): Kể lần code (do bạn hoặc AI viết) chạy đúng nhưng chậm trên production: bạn phát hiện, đo (profiler, EXPLAIN, metric) và tối ưu ra sao, số liệu trước/sau?
8. behavioral-148 (lead): Có AI, dev giờ ôm thêm phân tích nghiệp vụ, viết test, tài liệu, RCA. Bạn chứng minh giá trị của mình (không chỉ "code được") trong phỏng vấn và đánh giá hiệu suất thế nào?

Mỗi đáp án theo AGENTS.md mục 6: **Tóm tắt:**, các mục ### đi sâu (khung tư duy từng bước, ví dụ Java/Spring cụ thể khi hợp), ### Ví dụ đời thực (công ty HƯ CẤU, có số liệu: triệu chứng → điều tra → xử lý → kết quả đo được), ### Trả lời mẫu khi phỏng vấn (150–220 từ, giọng STAR tự nhiên), kết bằng > Senior tip:. 3000–5000 ký tự. `follow` 2–3 câu. `tags` gồm 'AI' và năng lực tương ứng ('problem-solving' | 'communication' | 'performance'). Không trùng nội dung câu behavioral/ai đã có (grep trước).

## Luật
- Đọc AGENTS.md mục 4–6. Chỉ sửa file Owns, chỉ THÊM. Không commit.
- Không gắn `seen`. Không thêm `refs` trừ khi đã chạy `node scripts/check-links.mjs`.

## Nghiệm thu
`node --check js/data/q-soft.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4256-auto-q-soft-ai-era.md` → `check-owned: OK`. Xong: `Status: DONE` + Notes ngắn.

## Notes
- DONE (claude): thêm behavioral-141..148 (tags AI + problem-solving/communication/performance), đáp án 3700–4650 ký tự, công ty hư cấu; build-light-index chạy lại; validate OK; check-owned OK.
