# T3074R — Fact-check nội dung mới của T3074

Status: DONE
Agent: opencode
Owns: `js/data/lessons-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3074 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- lesson-spring-021 (Reactive Streams): sửa lỗi markup ký tự generic dư `>` trong `{{ }}` ( Publisher<T>> → Publisher<T>, Subscriber<T>> → Subscriber<T>, Subscription>> → Subscription, Mono<T>> → Mono<T>, Flux<T>> → Flux<T>, Flow.Publisher<Integer>> → Flow.Publisher<Integer>, Flow.Publisher<R>> → Flow.Publisher<R>, Flow.Subscriber<T>> → Flow.Subscriber<T> ); sửa lỗi chữ nước ngoài `ignorring` → `ignoring` trong câu trắc nghiệm. Kiến thức kỹ thuật đúng theo quy tắc Reactive Streams (request(n) là backpressure, n<=0 báo onError IllegalArgumentException, onComplete/onError terminal đúng 1 lần, Reactor Mono/Flux triển khai Flow, WebFlux+JPA blocking là thiết kế sai). Không chỉnh văn phong/dài này.
- lesson-spring-022 (Spring Modulith): không có lỗi kiến thức (module = segment đầu tiên package, internal chỉ giữa module, vòng phụ thuộc DFS ba màu, spring-modulith/@ApplicationModule/ArchUnit đúng). Không sửa.
- node scripts/test-lessons.js: lesson-spring-021 6/6, lesson-spring-022 6/6 (reference pass hết; starter build được và không pass hết).
- Sinh lại js/data/index-light.js và js/data/related-index.js (quy tắc 6) trước khi validate.
- node scripts/validate.js → OK — không có lỗi.
- Lưu ý: lỗi validate từng lần xuất hiện ở q-spring-data.js (spring-139) là file ngoài quyền sở hữu T3074R (chỉ sở hữu lessons-spring.js), không được sửa theo quy tắc 3; hiện validate OK.
