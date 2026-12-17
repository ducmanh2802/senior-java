# T3957 — 2 bài học WebFlux/Reactor và R2DBC (CF-09)

Status: DONE
Agent: kilo
Owns: `js/data/lessons-spring.js`

Thêm 2 bài học (AGENTS.md mục 12, đọc bài mẫu lesson-collections-001): (1) Reactive cơ bản: Publisher/Subscriber, backpressure, Mono/Flux, bài tập mô phỏng backpressure bằng Java thuần; (2) Khi nào chọn WebFlux/R2DBC vs MVC + virtual threads (Java 21), bài tập mô phỏng event loop bị block. Chạy thêm: node scripts/test-lessons.js

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ.**
- Chỉ sửa file trong Owns. Cần đổi file khác (core, index.html, base.css, data-manifest) thì ghi đề xuất vào Notes, không tự sửa.
- File data: chỉ THÊM, không sửa/xoá mục có sẵn. Không backtick, không `${` trong template literal.
- Kiến thức phải đúng (Java 17/21/25, Spring Boot 3.x/4.x). Không chắc thì viết ở mức nguyên lý.
- KHÔNG commit, không git stash/checkout/reset.

## Nghiệm thu
`node --check` file sở hữu; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/<file này>` → `check-owned: OK`. KHÔNG commit.
Xong: đổi dòng `Status:` thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- Đã thêm lesson-spring-037 (order 37) vào js/data/lessons-spring.js: phần (2) WebFlux/R2DBC vs MVC + virtual thread (Java 21) + bài tập mô phỏng event-loop bị block (EventLoop, post/blockFor/tick/pending, chạy xác định theo bộ đếm tick).
- Phần (1) Reactive cơ bản (Publisher/Subscriber, backpressure request(n), Mono/Flux, bài tập ListPublisher) ĐÃ CÓ SẴN là lesson-spring-027 (commit trước), không thêm trùng để tuân thủ quy tắc "chỉ THÊM, không sửa/xoá mục có sẵn".
- Các kiểm tra của bài này đều OK: node --check lessons-spring.js; check-owned: OK; test-lessons lesson-spring-037 → RESULT 3/3 (reference pass 3 test, starter compile được nhưng không pass).
- Chưa chạy được build-light-index.js và validate.js toàn repo do NGUYÊN NHÂN TRONG FILE CỦA NHỮNG AGENT KHÁC (không do task này, không sửa theo quy tắc chỉ sửa file sở hữu):
  + js/data/q-banking.js: lỗi cú pháp "Unexpected identifier 'follow'" (dòng 5130) khiến build-light-index.js crash.
  + Do đó index-light.js được báo cũ trong validate.js (không thể sinh lại khi build-light-index crash).
  + Các lỗi liên quan banking trong bugs.js, lessons-banking.js, projects.js, path.js (related tham chiếu id câu hỏi không tồn tại) — đều do file khác, nằm ngoài Owns của task này.
Reviewed-by: kilo (T3957R)
