# T3584 — 16 câu trắc nghiệm Clean code & Design pattern vào js/data/quiz-patterns.js

Status: DONE
Agent: (free)
Owns: `js/data/quiz-patterns.js`

## Việc cần làm
File đang rỗng. Thêm `qz-patterns-001..016`, `topic: 'patterns'`, có `level` (AGENTS.md mục 4 phần quiz). Nội dung: nhận diện pattern từ đoạn code ngắn (`{{…}}` hoặc mô tả), chọn pattern đúng cho tình huống, SOLID bị vi phạm ở đâu, code smell nào trong đoạn code, pattern trong JDK/Spring (Comparator = Strategy, `@Transactional` = Proxy, InputStream = Decorator, JdbcTemplate = Template Method, ApplicationEvent = Observer). 3–4 câu `multi: true`.
`explain` giải thích vì sao đúng **và vì sao từng phương án sai**; đáp án đúng rải đều vị trí 0–3.

## Kiểm tra
`node scripts/tag-quiz-level.js --file js/data/quiz-patterns.js` (tham khảo), `node scripts/build-light-index.js`, `node scripts/validate.js` → OK.

## Notes
- Đã thêm đủ 16 câu `qz-patterns-001..016` (`topic: 'patterns'`) vào `js/data/quiz-patterns.js`: nhận diện pattern từ đoạn code (Strategy/Comparator, Decorator/BufferedInputStream, Singleton double-checked locking, Template Method, Proxy/@Transactional, Observer/@EventListener, Adapter), chọn pattern theo tình huống (Factory cho cổng thanh toán; câu lead về khi nào KHÔNG nên dùng pattern/over-engineering), SOLID (SRP 009, OCP 010, DIP 011, LSP 012), và 4 câu `multi: true` (013 ghép đôi JDK/Spring, 014 code smell Long Method + Magic Number, 015 SRP+DIP trong god class, 016 chọn pattern hợp lý). Mỗi `explain` giải thích vì sao đúng và vì sao từng phương án sai, kèm Senior tip.
- Level: 4 mid / 9 senior / 3 lead (đúng tỉ lệ gợi ý ~25/55/20). Đáp án đơn rải đều vị trí 0–3 (3 câu mỗi vị trí); multi: [0,2], [1,3], [0,3], [1,2].
- Đã chạy `node scripts/tag-quiz-level.js --file js/data/quiz-patterns.js` để tham khảo: script gợi ý theo độ dài (nhiều lead) nên giữ phân bổ level chủ đích ở trên.
- Kiểm tra: `node --check js/data/quiz-patterns.js` OK; `node scripts/check-owned.js tasks/T3584-quiz-patterns-1.md` → `check-owned: OK (js/data/quiz-patterns.js)`. `js/data/index-light.js` trong worktree đã chứa đủ 16 id `qz-patterns-*` với đúng level.
- Lưu ý validate toàn worktree: tại thời điểm chạy, `q-patterns.js` (task song song T3583) đang lỗi cú pháp nên `build-light-index.js` trong worktree chính crash khi nạp và validate báo lỗi thuộc các file của agent khác (`q-patterns.js`, `q-banking.js`, `lessons-jvm.js`) + index-light cũ — không có lỗi nào thuộc `quiz-patterns.js`. Đã kiểm chứng độc lập theo cơ chế của `scripts/verify-staged.sh`: dựng snapshot `git archive HEAD` trong thư mục tạm, phủ `quiz-patterns.js` của task này, chạy `build-light-index.js` rồi `validate.js` trong snapshot → `OK — không có lỗi.` (patterns: 16 trắc nghiệm). Integrator chỉ cần chạy lại `build-light-index.js` + `validate.js` sau khi các task song song sửa xong file của họ.
Reviewed-by: kilo (T3584R)
