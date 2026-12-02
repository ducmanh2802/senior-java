# T3138 — Quiz có độ khó (level) để bài test năng lực trộn câu dễ/khó

Status: DONE
Agent: claude
Owns: `scripts/validate.js`, `js/views/assess.js`, `js/data/assess.js`, `scripts/check-assess.js`, `docs/ASSESS.md`, `AGENTS.md`, `scripts/tag-quiz-level.js`, `js/views/quiz.js`

## Notes
- DONE (claude). Quiz items có field tuỳ chọn `level: 'mid'|'senior'|'lead'` (validate.js chấp nhận, giá trị khác báo lỗi; AGENTS.md §4 thêm 1 ví dụ + 1 dòng).
- `scripts/tag-quiz-level.js`: heuristic xác định (multi, độ dài q/options/explain, từ khoá lead/senior/định nghĩa), in gợi ý từng id; `--summary`; `--file f --apply` chỉ chèn `level` sau `topic` (giữ nguyên style key bare/JSON), tự kiểm tra file nạp lại đúng các câu + level, lỗi thì không ghi. Dry-run apply trên cả 20 file quiz: OK hết (KHÔNG ghi file nào). Toàn ngân hàng: gợi ý 31% mid · 53% senior · 16% lead.
- Assess: `ASSESS.levelMix` (count 3 = mid+senior+lead), `levelWeight` (1 / 1.5 / 2), cổng `levels.seniorItems/leadItems/minLevelItems`; không có câu gắn level → chọn câu y hệt cũ (test Node: hash 5 seed trùng với bản HEAD). History lưu `levelAcc` + `answers[].level`. Review hiện badge level. docs/ASSESS.md + check-assess.js (cảnh báo khi chưa có level / area thiếu câu senior hoặc lead; validate.js hiện cảnh báo này).
- Quiz view: chip "Độ khó" chỉ hiện khi câu của topic đang chọn có level.
- Backlog: T3140–T3159 (mỗi file quiz*.js một task, Agent kilo; After: T3097 autotest, T2901 design, T3123R java, T3135 spring).
- Đề xuất cho integrator (file không thuộc task này):
  1. `scripts/build-light-index.js`: quiz → `[id, topic, level]` và `js/core/app.js` lightIndex map `level: r[2]`, để chip độ khó hiện ngay ở màn setup `#/quiz` (hiện chỉ hiện sau khi nhóm quiz đã nạp).
  2. `scripts/mk-backlog.js` / template task quiz: yêu cầu câu mới có `level`; sau khi T3140–T3159 xong có thể cho validate.js cảnh báo câu quiz thiếu level.
  3. Task T1489 (UX quiz, Owns js/views/quiz.js) nếu còn mở thì rebase lên thay đổi nhỏ này.
- validate.js hiện lỗi KHÔNG do task này: q-ai.js lỗi cú pháp (đang có người sửa), path.js thiếu ai-*, index-light cũ.
Reviewed-by: verify-only (code/UI task)
