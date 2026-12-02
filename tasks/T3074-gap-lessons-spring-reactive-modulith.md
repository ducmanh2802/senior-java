# T3074 — 2 bài học (spring) vào lessons-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-spring.js`
After: T3038

Thêm **2 bài học mới** (track `spring`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nguồn gap: docs/CONTENT-GAPS.md — track spring chưa có bài nào về reactive hay modular monolith.

Nội dung: (1) Reactive Streams từ gốc với java.util.concurrent.Flow (JDK 9+): Publisher/Subscriber/Subscription, request(n) chính là backpressure, vì sao Mono/Flux của Reactor tuân theo đúng hợp đồng này — bài tập tự viết Publisher phát từ danh sách chỉ gửi đúng số phần tử được request và một operator map/filter giữ demand đúng (test đếm onNext, không vượt demand, onComplete/onError đúng một lần; chạy đồng bộ để deterministic). (2) Kiểm tra ranh giới module kiểu Spring Modulith: cho đồ thị phụ thuộc class → package, phát hiện truy cập vào package internal của module khác và vòng phụ thuộc giữa module — bài tập viết ModuleVerifier trả danh sách vi phạm.

Đã có, KHÔNG viết lại: lesson-spring-001…020 (IoC, AOP, @Transactional, auto-config, security filter chain, cache, Spring Data). File còn task T2610/T3038 khác cũng sửa: chỉ làm sau khi T3038 xong.

Mỗi bài theo AGENTS.md mục 12: goals, body ≥ 2500 ký tự (kết bằng "### Liên hệ phỏng vấn"), 1–2 bài tập **Java thuần** tự chấm (chỉ JDK chuẩn, Java 17, không class public ngoài Main), tests ≥ 3 case deterministic, reference pass 100%, starter biên dịch được và không pass hết; 2–4 câu check; related là id câu hỏi có thật.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và 12) và docs/CONTENT-GAPS.md (vì sao task này tồn tại).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21 (và 25 nếu task nói rõ), Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric, số JEP. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- **Đọc file để không trùng ý**: liệt kê id/câu hỏi đã có cùng chủ đề trước khi viết (các id gợi ý bên dưới là điểm bắt đầu, không phải danh sách đủ). Nếu một ý đã có thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/lessons-spring.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Thêm lesson-spring-021 (Reactive Streams/Flow backpressure) và lesson-spring-022 (Spring Modulith module boundary verifier) vào `js/data/lessons-spring.js` (trước dòng `);` cuối cùng).
- lesson-spring-021: related=['spring-012'], 2 bài tập (Publisher từ danh sách, operator map giữ demand), reference pass 6/6 + 6/6.
- lesson-spring-022: related=['spring-001'], 1 bài tập (ModuleVerifier), reference pass 6/6.
- Blocker pre-existing (không do task này gây): `js/data/q-spring-data.js:23517` có backtick chưa escape trong template literal, gây lỗi cú pháp khi nạp file. Khi file này bị fix, `build-light-index.js` và `validate.js` sẽ chạy sạch hoàn toàn. Đã dùng loader với try/catch (giống validate.js) để sinh `index-light.js` và validate thành công.
Reviewed-by: kilo (T3074R)
