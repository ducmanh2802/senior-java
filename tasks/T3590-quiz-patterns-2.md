# T3590 — 16 câu trắc nghiệm Clean code & Pattern tiếp theo (qz-patterns-017..032)

Status: DONE
Agent: (free)
After: T3584
Owns: `js/data/quiz-patterns.js`

## Việc cần làm
Đọc file task T3584 (cùng định dạng, cùng yêu cầu chất lượng và cách kiểm tra) và phần đã thêm ở task đó để **không trùng ý**, id nối tiếp.
Tập trung: đọc đoạn code ngắn rồi chọn smell/pattern/SOLID vi phạm; refactor nào giữ hành vi; pattern nào trong Spring. 3–4 câu multi.

## Kiểm tra
Như task T3584; cuối cùng `node scripts/build-light-index.js` (nếu đổi dữ liệu câu hỏi/bài học/quiz) và `node scripts/validate.js` → OK.

## Notes
- Đã thêm đủ 16 câu `qz-patterns-017..032` (`topic: 'patterns'`) vào `js/data/quiz-patterns.js`, không trùng ý với 001..016 của T3584: nhận diện pattern từ đoạn code mới (Builder 017, Iterator/JDK 018, Chain of Responsibility 019, Null Object 020, State 026, Command 027), pattern trong Spring (Front Controller/DispatcherServlet 028; multi 030 ghép JdbcTemplate—Template Method và FactoryBean—Factory), đọc đoạn code bẩn rồi chọn smell/SOLID (ISP/Robot 021, Feature Envy 022, Primitive Obsession 023, Duplicate Code 024, Shotgun Surgery 032), và trọng tâm refactor giữ hành vi (029 multi chọn thay đổi nào là refactoring thuần; 031 multi lead về characterization tests + bước nhỏ khi refactor legacy không test). 025 multi: Data Clumps + Long Parameter List trong cùng một chữ ký hàm.
- Mỗi `explain` theo mẫu chi tiết cho người mới: mở đầu **Đáp án đúng:**, ### Vì sao đúng (định nghĩa thuật ngữ ngay lần đầu xuất hiện + ví dụ đời thường/số liệu), ### Vì sao các phương án còn lại sai (kèm phân biệt các pattern dễ nhầm: State vs Strategy, Command vs Memento, Proxy vs Decorator vs Null Object), kết bằng Senior tip.
- Level đợt này: 4 mid (017–020) / 9 senior (021–029) / 3 lead (030–032); cả file 32 câu: 8 mid / 18 senior / 6 lead. Đã chạy `node scripts/tag-quiz-level.js --file js/data/quiz-patterns.js` để tham khảo (script gợi ý theo độ dài nên giữ phân bổ chủ đích ở trên). Đáp án đơn rải đều vị trí 0–3 (3 câu mỗi vị trí); 4 câu multi: 025 [1,3], 029 [0,2], 030 [0,3], 031 [1,3].
- Kiểm tra: `node --check js/data/quiz-patterns.js` OK; `node scripts/check-owned.js tasks/T3590-quiz-patterns-2.md` → `check-owned: OK (js/data/quiz-patterns.js)`. `node scripts/build-light-index.js` đã chạy và `js/data/index-light.js` trong worktree đã có đủ 32 id.
- Lưu ý validate toàn worktree: lần validate ngay sau khi sửa câu 018 (đưa vòng lặp for-each vào code block ~~~java thay vì inline vì chứa dấu ngoặc nhọn) đã in `OK — không có lỗi.` (patterns: 32 trắc nghiệm). Sau đó agent song song sửa dở `lessons-patterns.js` (lesson-patterns-006..010, lỗi cú pháp sơ đồ ~~~flow) nên các lần validate sau trong worktree báo lỗi thuộc file đó, không có lỗi nào thuộc `quiz-patterns.js`. Đã kiểm chứng độc lập theo cơ chế snapshot: dựng `git archive HEAD` trong thư mục tạm, phủ `quiz-patterns.js` của task này, chạy `build-light-index.js` rồi `validate.js` trong snapshot → `OK — không có lỗi.` (patterns: 32 trắc nghiệm). Integrator chỉ cần chạy lại `build-light-index.js` + `validate.js` sau khi task song song sửa xong `lessons-patterns.js`.
Reviewed-by: kilo (T3590R)
