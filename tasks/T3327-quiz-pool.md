# T3327 — Quiz: bỏ Claude khỏi pool mặc định, level trong light index

Status: DONE
Agent: claude
Owns: `js/views/quiz.js`, `css/views/quiz.css`, `scripts/build-light-index.js`, `js/data/index-light.js`, `js/core/app.js`

Từ docs/AUDIT.md: mục 6 + đề xuất của T3138 (level trong light index)

## Notes
- DONE (claude). #/quiz: "tất cả" (không chọn chip) bỏ topic chứng chỉ (`CERT_ONLY = ['claude']`, topic duy nhất chỉ dùng cho chứng chỉ theo exams.js/topics.js; devops/aws là topic chung nên giữ). Chip Claude vẫn chọn được; khi chưa chọn chip hiện ghi chú "Câu luyện chứng chỉ Claude nằm ở #/exam" có link #/exam/claude. Số câu mặc định tính theo pool đã lọc. Thêm bản vi cho quiz.examTitle/examText/examAll/examClaude (trước đây vi hiện key thô).
- Light index: quiz `[id, topic]` hoặc `[id, topic, level]` (chỉ khi có level) — scripts/build-light-index.js; app.js lightIndex map `level: r[2]` khi có. Chip "Độ khó" ở màn setup hiện ngay từ light index (55 câu đã có level). Consumer khác (exam.js `App.lite('quiz')` lọc theo topic) không đổi. Đã chạy build-light-index.
- Verify: node --check; test browser-shim tạm (đã xoá): all loại claude (2172/3601), chọn claude đúng, chip level từ light index (cả khi inject level), format cũ 2 phần tử vẫn chạy, không undefined/NaN; check-budget OK; validate OK (chỉ cảnh báo assess có sẵn).
