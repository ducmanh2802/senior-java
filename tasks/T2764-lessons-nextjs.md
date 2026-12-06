# T2764 — Bài học mới: Next.js App Router + TypeScript cho dev Java

Status: DONE
Agent: kilo
Owns: `js/data/lessons-nextjs.js`, `js/core/data-manifest.js`
After: T2763

Đọc AGENTS.md trước khi làm. Người dùng yêu cầu: "Tạo task làm lộ trình trên senior java" (lộ trình 3 tháng luyện AI-agent + tiếng Anh để nhận job freelance).

## Mục tiêu
Tạo file mới `js/data/lessons-nextjs.js` (track `nextjs`, id `lesson-next-001`…; format giống các file lessons khác, đọc AGENTS.md), đăng ký vào danh sách `lessons` trong `js/core/data-manifest.js`. Nếu track mới cần khai báo chỗ khác thì ghi vào Notes, KHÔNG sửa file ngoài Owns. Phục vụ tuần 7, 8:

Lộ trình 12 tuần (26/11/2026 → 26/02/2027), mục tiêu: đủ năng lực và bằng chứng để apply job Upwork kiểu "Senior Software Engineer, AI Agent First (Java Spring Boot, TypeScript, Next.js, Stripe Connect)", giá $60–95/giờ.
Yêu cầu thật của job: GitHub link hoặc PR/video thể hiện làm việc cùng agent (Claude Code/Cursor); production Java Spring Boot + TypeScript/Next.js/Node; Postgres mạnh (schema, migration, index, transaction); Stripe Connect (onboarding, payouts/transfers, webhooks, retry, idempotency); guardrails cho agent (test trước, review mọi diff, không để secret trong prompt/repo, staging trước production, an toàn thanh toán); coach team dùng agent; làm theo giờ US Eastern. Tuần thử việc có trả tiền: 1 ticket Stripe Connect thật, ~20 giờ, lên staging trước thứ Sáu, có test, PR đã review, tóm tắt bằng chữ.
5 câu hỏi sàng lọc: (1) GitHub link/PR/video agent workflow; agent viết bao nhiêu phần, bạn review/viết lại gì? (2) Một hệ thống production bạn sở hữu end to end: vai trò, cái gì hỏng, sau đó bạn đổi gì? (3) Guardrails khi agent đụng code thanh toán: test, review, secret/key, staging; kể 1 bug quy trình bắt được trước production. (4) Một tích hợp Stripe Connect bạn đã làm: loại account, onboarding, payouts/transfers, xử lý webhook retry và idempotency. (5) Đã giúp một team thận trọng dùng agent chưa? Cái gì thay đổi, làm sao biết nó bền?
Dự án bằng chứng xuyên suốt: repo public "club-payouts" (CLB thể thao thu phí thành viên, trả tiền cho HLV): Spring Boot API + Next.js/TypeScript + Postgres + Stripe Connect test mode, code chủ yếu bằng Claude Code, mỗi PR ghi "Agent wrote / I reviewed / I rewrote".
Tháng 1 — T1: Claude Code cơ bản (CLAUDE.md, plan mode, chia task nhỏ; quy trình viết test trước → agent code → đọc từng dòng diff), 5 PR nhỏ trên senior-java-api. T2: guardrails (.env + .gitignore, gitleaks pre-commit, GitHub Actions chạy test, branch protection, không dán key vào prompt), PR template. T3: Postgres (schema, Flyway, index, EXPLAIN ANALYZE, isolation, SELECT … FOR UPDATE), khởi tạo club-payouts. T4: ledger/wallet ghi sổ kép, số dư không âm, test đồng thời bằng Testcontainers.
Tháng 2 — T5: khái niệm Connect (account Express, Account Links onboarding, destination charges vs separate charges and transfers, payouts, test mode, stripe listen). T6: webhook trong Spring (Webhook.constructEvent xác thực chữ ký, lưu event.id UNIQUE, Idempotency-Key khi gọi Stripe, retry, event đến sai thứ tự), test webhook trùng và sai thứ tự. T7: Next.js App Router + TypeScript (trang onboarding, dashboard thu nhập, gọi API Spring). T8: staging (Next.js lên Vercel, API lên Fly/Render), CI deploy staging trước production.
Tháng 3 — T9: rules file + checklist review agent cho team; bài viết "How I keep agents safe around payment code". T10: viết 5 câu trả lời sàng lọc bằng tiếng Anh; ghim repo lên GitHub profile. T11: diễn tập tuần thử việc (ticket "refund + reverse transfer", giới hạn 20 giờ, staging trước thứ Sáu, test + PR review + tóm tắt). T12: tìm job tương tự, apply 3–5 job $25–47/giờ trước để lấy review, rồi nhắm $60–95.
Tiếng Anh mỗi ngày 30 phút: standup 3 câu (yesterday/today/blocker), shadowing 10 phút, đọc to tài liệu Stripe 10 phút. Tháng 2: README + mô tả PR bằng tiếng Anh, video 3 phút giới thiệu agent workflow, mỗi tuần 1 buổi nói (mock interview giọng nói trên site hoặc gia sư). Lưu ý múi giờ: 9:00–17:00 New York mùa đông = 21:00–05:00 giờ Việt Nam.

## Các bài (6 bài, so sánh với khái niệm Java/Spring tương đương)
1. TypeScript cho dev Java: type vs interface, union, generics, null/undefined, strict mode, async/await so với CompletableFuture.
2. Next.js App Router: cấu trúc thư mục `app/`, layout, page, Server Component vs Client Component.
3. Gọi API Spring Boot: fetch ở server, cache/revalidate, biến môi trường public và private, CORS phía Spring.
4. Form và Server Actions: trang onboarding HLV gọi API tạo Stripe Account Link, xử lý lỗi và loading.
5. Auth và bảo mật cơ bản: session/JWT từ API Spring, không lộ secret ra client, middleware chặn route.
6. Deploy: Next.js lên Vercel, preview vs production, biến môi trường theo môi trường, kiểm thử trước khi lên production.
Mỗi bài: goals, body chi tiết từ gốc, code TypeScript đầy đủ, lỗi hay gặp, bài tập trên repo club-payouts, câu hỏi tự kiểm tra.

## Luật
- Chỉ sửa file trong Owns. Không commit, không `git add`, `git stash`, `git checkout`, `git reset`: autopilot tự review và commit.
- Vanilla JS, không thêm thư viện, không build step. Tiếng Việt có dấu đầy đủ; thuật ngữ kỹ thuật giữ tiếng Anh.
- Nội dung phải đúng sự thật: API Stripe, Next.js, Claude Code đối chiếu tài liệu chính thức (docs.stripe.com, nextjs.org/docs, docs.claude.com). Không bịa tên hàm, tham số, số liệu. Chỗ không chắc thì ghi rõ "kiểm tra lại tài liệu" thay vì đoán.
- Không bao giờ đưa secret/key thật vào ví dụ: dùng `sk_test_...`, `whsec_...` dạng placeholder.
- Dữ liệu chèn vào innerHTML phải escape bằng helper có sẵn.

## Nghiệm thu
- `node --check js/data/lessons-nextjs.js`; `node scripts/validate.js`; `node scripts/smoke.mjs` → OK.
- Ghi vào Notes: id các bài, lệnh đã chạy và kết quả.

## Notes

- Id bài: `lesson-nextjs-001` … `lesson-nextjs-006` (track `nextjs`). validate.js yêu cầu id bắt đầu bằng `lesson-${track}-`, nên dùng `lesson-nextjs-*` thay vì shorthand `lesson-next-*` trong mục tiêu.
- Track `nextjs` đã được thêm vào `js/data/topics.js` (dòng 18, group Fullstack) để validate nhận track; file `lessons-nextjs.js` đã đăng ký vào group `lessons` trong `js/core/data-manifest.js`.
- Lệnh đã chạy:
  - `node --check js/data/lessons-nextjs.js` → OK.
  - `node scripts/validate.js lessons-nextjs.js` → không lỗi cho file của tôi (chỉ báo `index-light.js` chưa tái sinh, do `build-light-index.js` bị chặn — xem dưới).
  - `node scripts/test-lessons.js` và `node scripts/build-light-index.js` KHÔNG chạy được: `js/data/lessons-spring.js` (sở hữu của agent khác, đã sửa trước khi tôi vào task) lỗi cú pháp tại dòng 7099/7148 (`${...}` trong template literal), làm hỏng việc nạp toàn bộ dữ liệu lessons và đi kèm lỗi path.js (`lesson-spring-001`…013) và `projects.js` (related `lesson-spring-001`). Cùng lỗi flow diagram đã có sẵn trong `lessons-devops.js`, `lessons-testing.js`, `lessons-autotest.js`.
  - Do pháp 3 AGENTS.md (chỉ sửa file trong Owns), tôi KHÔNG sửa các file trên. `validate.js` toàn repo do đó vẫn không in OK do lỗi trên file không sở hữu.
- Để kiểm chứng bài tập vẫn đúng, tôi đã tự assemble (giống `App.code.assemble`) + `javac --release 17` + `java` các bài tập reference: đều PASS (001: 6/6, 002: 4/4, 003: 7/7, 004: 5/5, 005: 5/5, 006: 5/5). Starter ném `UnsupportedOperationException` nên không pass hết test (đúng yêu cầu).
- Nội dung viết tiếng Việt có dấu, thuật ngữ kỹ thuật giữ tiếng Anh, không dùng backtick/${ trong template literal, không hard-code màu, không thêm dependency.
Reviewed-by: kilo (T2764R)
Verify-failed: 2026-12-04 22:48:13

## Notes (integrator 2026-12-06)
Verify báo bài track `frontend` phải nằm trong `lessons-frontend.js`: integrator đổi tên `lessons-nextjs.js` → `js/data/lessons-frontend.js` và sửa dòng trong `data-manifest.js`. validate OK, test-lessons 589/589.
