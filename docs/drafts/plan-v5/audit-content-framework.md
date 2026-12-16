# Nội dung nhóm Framework (Spring Boot 4 / Framework 7, Hibernate 7, Jakarta EE 11, Spring Security 6/7, OAuth2/OIDC, PostgreSQL)

Nhóm Framework trong topics.js gồm 7 chủ đề: spring, jpa, db, sql, frontend, api, security. Dữ liệu nằm trong js/data/q-spring-data.js (spring, jpa, db), q-sql.js, q-frontend.js, q-api.js, q-security.js; bài học trong lessons-*.js; trắc nghiệm trong quiz.js. Đếm theo dữ liệu đang có trên nhánh content (17/12/2026):

- Câu hỏi tự luận: spring 153, jpa 116, db 83, sql 140, frontend 46, api 97, security 139 → tổng 774 câu.
- Bài học: spring 36, jpa 2, db 23, sql 20, frontend 6, api 18, security 22 → tổng 127 bài.
- Câu trắc nghiệm: spring 28, jpa 6, db 24, sql 32, frontend 20, api 20, security 8 → tổng 138 câu.

Phân bố level (mid/senior/lead): mid chỉ 9–23%, senior 56–67%, lead 17–36%; chuẩn khuyến nghị trong AGENTS §6 là khoảng 25% mid / 55% senior / 20% lead. Không có câu hỏi trùng chính xác giữa 7 file framework. Mọi câu hỏi đều có đáp án mẫu dài (trung bình 4.600–6.900 ký tự, không có câu nào dưới 1.500 ký tự nên validator không báo độ dài), có follow-up và tags; phong cách là phỏng vấn thực tế ("Xử lý thế nào?", "So sánh khi nào chọn cái nào?") chứ không phải định nghĩa suông.

Báo cáo này chỉ xét nội dung dữ liệu framework (độ phủ, cân bằng, phiên bản, chất lượng đáp án), không xem lại giao diện/lưu ý UX (đã có analyze-ux-flow.md) và không xem lại vòng phỏng vấn (đã có analyze-interview-rounds.md). Mã mục: CF. 12 mục dưới, không trùng với 2 báo cáo đã có.

## Điểm mạnh

- Bộ câu hỏi framework rộng và đều chất lượng: 774 câu, mỗi câu có đáp án mẫu, 2–3 follow-up, tags; không có câu trùng lặp chính xác giữa các file (kiểm tra chuỗi q của 7 file = 0 trùng). Phong câu đúng phỏng vấn Senior, kèm ví dụ đời thực và số liệu (ví dụ api-001 mô hình hệ thống 2.000 QPS, p99 120ms, thiệt hại tiềm năng 4 tỷ VND/ngày do retry trùng).
- PostgreSQL được nhấn mạnh đúng tiêu chí nhóm: 610 nhắc trong q-spring-data.js, 583 nhắc trong q-sql.js.
- Bảo mật có lượng câu lớn và đậm đà: JWT 201, OAuth2 65, OIDC 35 (q-security.js/q-api.js); 22 bài học bảo mật.
- Đã có nội dung Spring Boot 3 (106 nhắc), Spring Boot 4 (22), Spring Framework 6/7, Hibernate 6 (96), Hibernate 7 (3), Jakarta EE 11 (10) — khởi đầu đúng hướng tiêu chí mới của tác giả.
- Không có câu trả lời mẫu dưới 1.500 ký tự (ngưỡng cảnh báo của validate.js), và không có câu trùng chính xác giữa các chủ đề framework.

## Lỗ hổng & đề xuất

### CF-01 — JPA: 116 câu hỏi nhưng chỉ 2 bài học, cả hai đều là nâng cao
- Tác động: medium · Effort: S · Ai làm: free-agent
- Bằng chứng: lessons-jpa.js chỉ có 2 bài (vòng đời persistence context readOnly và bẫy @Version dạng thời gian), cả hai thuộc cấp advanced; trong khi q-spring-data.js có 116 câu hỏi topic jpa. So sánh: spring 36 bài/153 câu, security 22 bài/139 câu, db 23 bài/83 câu.
- Đề xuất: Viết thêm 4–6 bài học JPA cho dev mới vào lessons-jpa.js (vòng đời entity, managed/detached, fetch type LAZY/EAGER, transaction propagation, N+1 và cách khắc phục, optimistic vs pessimistic lock). Mỗi bài có `### Tóm tắt:`, ví dụ mã Java ngắn, `### Ví dụ đời thực` có số liệu, `### Trả lời mẫu khi phỏng vấn`; gắn `related` từ các câu hỏi jpa tương ứng.

### CF-02 — Bảo mật: 139 câu hỏi nhưng chỉ 8 câu trắc nghiệm
- Tác động: medium · Effort: S · Ai làm: free-agent
- Bằng chứng: q-security.js có 139 câu hỏi, nhưng quiz.js chỉ có 8 câu topic security (như vậy sql 32, spring 28, db 24). Bảo mật là chủ đề thực hành cao (mật mã, OAuth2, JWT) nên trắc nghiệm giúp tự đánh giá kiến thức nhanh trước khi đọc đáp án dài.
- Đề xuất: Thêm 12–15 câu quiz bảo mật vào quiz.js (hoặc file quiz-security.js mới nếu integrator đồng ý tách nhóm): luồng OIDC mã otorg + PKCE, JWT access/refresh token, rotation, CSRF, CORS preflight, lưu mật khẩu bcrypt/scrypt, @PreAuthorize vs @Secured, method security. Mỗi câu có `explain` giải thích cả đáp án đúng và lý do từng đáp án sai (quy ước quiz).

### CF-03 — Phiên bản framework trộn lẫn: Spring Boot 2/3/4, Hibernate 5/6/7, Jakarta EE 10/11 cùng xuất hiện
- Tác động: medium · Effort: M · Ai làm: free-agent (nội dung), integrator (chốt chuẩn)
- Bằng chứng: q-spring-data.js có "Spring Boot 4" 22 lần, "Spring Boot 3" 106 lần, "Spring Boot 2" 10 lần; "Hibernate 7" 3, "Hibernate 6" 96, "Hibernate 5" 16; "Jakarta EE 11" 10, "Jakarta EE 10" 2. lessons-spring.js còn "Spring Boot 2" 11, "Hibernate 5" 3. AGENTS §6 yêu cầu đúng Java 17/21, Spring Boot 3.x/4.x, Hibernate 6/7 và ghi rõ phiên bản khi hành vi khác nhau. CONTENT-GAPS.md ghi: Spring Boot 4 / Framework 7 (GA 11/2025) chưa đủ nội dung, cần đổi chuẩn trong AGENTS.md trước khi mở rộng sâu.
- Đề xuất: (1) Duyệt khoảng 10+ chỗ nhắc Spring Boot 2 / Hibernate 5 / Jakarta EE 10, thêm chú thích phiên bản rõ ràng hoặc viết lại theo SB 3.x/4.x, Hibernate 6/7, Java 17/21. (2) Sau khi AGENTS.md chốt chuẩn SB 4 / FW 7, bổ sung câu hỏi về điểm khác biệt thực tế (null-safety JSpecify, Jakarta EE 11 migration, Jackson 3, thay đổi behavior). Không bịa API không chắc.

### CF-04 — Đáp án dài, trung bình vượt 5000 ký tự (khuyến cáo 3000–5000)
- Tác động: medium · Effort: M · Ai làm: free-agent
- Bằng chứng: độ dài đáp án trung bình (ký tự): sql 6.956, db 6.546, security 6.364, spring 6.244, jpa 5.258, api ~5.944, frontend 4.664. Có 105 câu spring, 98 câu sql, 101 câu security dài trên 5.000 ký tự. Đáp án dài làm nặng màn hình flashcard và ôn SRS trên mobile (đã nêu ở UX-03, nhưng căn nguyên ở nội dung nhóm này).
- Đề xuất: Viết lại phần mở đầu "**Tóm tắt:**" ngắn gọn (1–2 câu, đủ trả lời miệng 30 giây), đưa phần chi tiết vào các mục `###` sau; xem xét tách câu dài thành 2 câu liên quan thay vì một bài tựa tiểu luận. Ưu tiên sửa các câu dài (>5.000 ký tự) trong sql, db, security, spring.

### CF-05 — `refs` và `seen` chưa khai thác ở nhóm framework
- Tác động: low · Effort: S · Ai làm: free-agent
- Bằng chứng: refs = 0 ở sql và frontend; seen = 0 ở sql, frontend, api, security; chỉ spring (2), jpa (3), db (3) có `seen`. docs/research/voz-interview-reviews.md có 118 bài review phỏng vấn kèm URL (2023–2026) chưa được khai thác cho nội dung framework.
- Đề xuất: Gắn `refs` (tối đa 5, link đã kiểm bằng `node scripts/check-links.mjs`) cho câu khó, ưu tiên tài liệu chính thức docs.spring.io, hibernate.org, postgresql.org, docs.jboss.org/hibernate. Gắn `seen` cho ít nhất 10–15 câu security/sql/api có nguồn review thật (có URL), tuân thủ quy tắc chỉ gắn khi có nguồn thật.

### CF-06 — Phân bố level lệch senior, mid quá ít (dưới chuẩn ~25%)
- Tác động: low · Effort: S · Ai làm: free-agent
- Bằng chứng: tỉ lệ mid: spring 13% (20/153), jpa 9% (10/116), sql 11% (16/140), db 23% (19/83), frontend 9% (4/46), api 16% (16/97), security 11% (15/139). Chủ sở hữu nhóm Framework cần cân bằng hơn khi viết câu mới.
- Đề xuất: Khi thêm câu mới cho nhóm, ưu tiên level mid cho nền tảng (IoC/DI, vòng lives bean, JPA entity, connection pool, SQL JOIN, JWT cơ bản, mã trạng thái REST). Giữ tỉ lệ rough 25% mid / 55% senior / 20% lead theo AGENTS §6.


### CF-07 — Frontend cho dev Java mỏng: 46 câu hỏi, 6 bài học, 20 trắc nghiệm
- Tác động: low · Effort: S · Ai làm: free-agent
- Bằng chứng: q-frontend.js 46 câu; lessons-frontend.js 6 bài; quiz frontend 20 câu. Đây là chủ đề liên quan trực tiếp đến fullstack Java, nhưng nội dung ít nhất nhóm (trừ frontend mới được đưa vào nhóm Framework theo tác giả T3880).
- Đề xuất: Thêm 4–6 bài học (vòng lives Vue component, fetch/axios gọi API từ góc Java dev, CORS và SameSite cookie, TypeScript cho dev Java) và 10 câu hỏi mới (CSRF, CORS preflight, token lưu ở đâu, quy trình build). Mỗi bài học có ví dụ mã JavaScript/TypeScript ngắn kèm comment giải thích thuật ngữ lần đầu xuất hiện.

### CF-08 — SQL viết query (sql-005/006/007/016…) thiếu block `~~~sql` đầy đủ và giải thích từng mệnh đề cho người mới
- Tác động: medium · Effort: S · Ai làm: free-agent
- Bằng chứng: q-sql.js có 140 câu, trong đó ít nhất sql-005 (top 3 mỗi khách), sql-006 (sao kê số dư), sql-007 (streak), sql-016 (đối soát 2 bảng) là dạng viết query (theo analyze-interview-rounds IR-07), nhưng người đọc là dev Java chưa nhiều tiếp xúc SQL cần câu trả lời dạy từng bước: từ khoá, mệnh đề, thứ tự thực thi, ví dụ số liệu.
- Đề xuất: Đảm bảo mỗi câu viết query trong q-sql.js có đáp án chứa block `~~~sql …~~~` đầy đủ (có thể chạy trên PostgreSQL), giải thích từng mệnh đề (FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT), ví dụ dữ liệu nhỏ (2–3 dòng) và lỗi sai phổ biến (NULL trong NOT IN, mất dòng khi JOIN). Lưu ý: tính năng chạy SQL thật (IR-07) thuộc việc view, không nằm trong phạm vi báo cáo nội dung này.

### CF-09 — Reactive (WebFlux/Reactor), R2DBC, Spring Cloud Gateway/Config: 0 bài học
- Tác động: medium · Effort: M · Ai làm: free-agent
- Bằng chứng: theo CONTENT-GAPS.md: WebFlux 7 câu/44 nhắc/0 bài học, Reactor 3/38/0, R2DBC 0/13/0; Spring Cloud Gateway 1/11, Config Server 0/11. Các công nghệ này xuất hiện trong phỏng vấn Senior nhưng nhóm Framework chưa có bài học dạy từ cơ bản.
- Đề xuất: Viết 4–6 bài học vào lessons-spring.js (track spring): programming bất đồng bộ với Reactor (Flux/Mono, backpressure đơn giản), WebFlux vs Spring MVC khi nào dùng, R2DBC kết nối DB không chặn, Spring Cloud Gateway và Config Server cơ bản. Mỗi bài có sơ đồ `~~~flow` hoặc `~~~seq` nếu minh hoạ luồng, và `### Liên hệ phỏng vấn` kết bài.

### CF-10 — OAuth2/OIDC: nhiều câu hỏi nhưng ít bài học luồng thực tế cho người chưa tiếp xúc
- Tác động: medium · Effort: S · Ai làm: free-agent
- Bằng chứng: q-security.js có OAuth2 65, OIDC 35, JWT 201 nhắc, nhưng lessons-security.js (22 bài) chủ yếu tập trung lỗ hổng OWASP (Broken Access Control, Cryptographic Failures, Injection); chưa rõ có bài học luồng OIDC mã otorg + PKCE, refresh token rotation, Resource Server. Dev Java 4 năm chưa nhiều tiếp xúc OAuth2 cần bài dạy từ khái niệm.
- Đề xuất: Thêm 2–3 bài học bảo mật vào lessons-security.js: (1) luồng OIDC mã otorg + PKCE từng bước (mã ↔ token ↔ userinfo), (2) JWT access token vs refresh token, rotation và thu hồi, (3) Resource Server trong Spring Security 6/7 xác thực JWT. Mỗi bài có ví dụ cấu hình mã ngắn, `> Senior tip:` và số liệu (thời gian hết hạn token ví dụ 15 phút access / 7 ngày refresh).

### CF-11 — Spring Testing slice (Testcontainers, @ServiceConnection, slice test) mỏng ở Boot 3.1–3.4
- Tác động: low · Effort: M · Ai làm: free-agent
- Bằng chứng: CONTENT-GAPS.md đánh giá cơ chế testing Boot 3.1–3.4 là "mỏng" (task T3066); Testcontainers chỉ 17 câu/91 nhắc, slice test 10/26. Đây là phần hay bị hỏi ở phỏng vấn thực tế và dev mới cần ví dụ chạy được.
- Đề xuất: Thêm 3–4 bài học/câu hỏi về testing Spring Boot: slice test (@WebMvcTest, @DataJpaTest), Testcontainers với PostgreSQL, @ServiceConnection (Boot 3.1+), test slice với @MockitoBean. Code bài học chỉ dùng JDK chuẩn hoặc Spring Test thực tế (không bịa API).

### CF-12 — Code còn nhắc phiên bản cũ (Spring Boot 2, Hibernate 5, Jakarta EE 10, Java 8) cần gắn nhãn hoặc chuyển chuẩn
- Tác động: low · Effort: S · Ai làm: free-agent
- Bằng chứng: q-spring-data.js: "Spring Boot 2" 10, "Hibernate 5" 16, "Jakarta EE 10" 2, "Java 8" 3; lessons-spring.js: "Spring Boot 2" 11, "Hibernate 5" 3. AGENTS §6 chỉ hỗ trợ Java 17/21, Spring Boot 3.x/4.x, Hibernate 6/7; nhắc phiên bản cũ mà không nhãn có thể làm dev mới nhầm tưởng đó là khuyến nghị hiện tại.
- Đề xuất: Thêm chú thích phiên bản (ví dụ "(cũ, Spring Boot 2.x, đã thay đổi ở 3.x)") hoặc viết lại phần đó theo chuẩn hiện tại. Ưu tiên q-spring-data.js và lessons-spring.js.

## Nguồn
- D:/Senior/js/data/topics.js (nhóm Framework: spring, jpa, db, sql, frontend, api, security)
- D:/Senior/js/data/q-spring-data.js, q-sql.js, q-frontend.js, q-api.js, q-security.js
- D:/Senior/js/data/lessons-spring.js, lessons-jpa.js, lessons-db.js, lessons-sql.js, lessons-api.js, lessons-security.js, lessons-frontend.js
- D:/Senior/js/data/quiz.js
- D:/Senior/docs/CONTENT-GAPS.md (khoảng trống framework T3060–T3078, ngày 1/12/2026)
- D:/Senior/docs/AGENTS.md (§4–§6: schema câu hỏi, markup, chuẩn chất lượng nội dung)
- Kết quả đếm bằng scripts tạm (node) đã chạy trong lần làm này: câu hỏi 774, bài học 127, trắc nghiệm 138 (trong quiz.js); phân bố level; refs/seen; độ dài đáp án; nhắc phiên bản framework.

Status: DONE

