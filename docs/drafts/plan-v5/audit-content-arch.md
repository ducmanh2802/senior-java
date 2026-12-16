# Kiến trúc & Cloud/AI — nội dung

Nhóm Kiến trúc & Cloud/AI gồm 9 chủ đề: microservices (165 câu), design+architecture (190 câu), scenario (254 câu), banking (171 câu), aws (147 câu), ai (180 câu), claude (48 câu), devops (285 câu), osnet (41 câu) — tổng 1481 câu hỏi trong `js/data/q-*.js`. Hệ thống hiện có bài học cho hầu hết chủ đề (lessons-*.js) và đề system design (sd-problems.js, 124 đề), nhưng phân bố nội dung rất không đều: scenario không có bài học nào, quiz claude bị lệch dữ liệu do các file chứng chỉ AWS gán nhầm topic, các bài học chủ yếu là level senior và thiếu level mid. Báo cáo này chỉ kiểm tra nội dung nhóm trên, không trùng với analyze-ux-flow.md (luồng giao diện) và analyze-interview-rounds.md (vòng phỏng vấn).

## Điểm mạnh

- Nhóm có đủ câu hỏi tự luận cho mọi chủ đề (41–285 câu/chủ đề), mỗi câu có đáp án mẫu dài, follow-up và tags; nội dung đúng kỹ thuật Java 17/21, Spring Boot 3.x/4.x.
- sd-problems.js có 124 đề system design, mỗi đề 5 pha (requirements, estimation, API, HLD, deep dive) kèm rubric, reference và follow-up; 45 đề kind 'bank' và 2 đề 'fintech' đã có ngữ cảnh ngân hàng/thanh toán (Napas, ISO 8583, reconciliation, idempotency, double-entry ledger).
- banking (171 câu, 46 bài học) và microservices (165 câu, 50 bài học) là hai chủ đề giàu nhất, có đáp án có ví dụ/code, lỗi hay gặp và trả lời mẫu phỏng vấn.
- devops (285 câu, 26 bài học) và osnet (41 câu, 17 bài học) đã bổ sung kiến trúc hạ tầng và mạng cho nhóm vốn سابق là pur Java.
- validate.js in `OK — không có lỗi.` cho schema dữ liệu hiện tại.

## Lỗ hổng & đề xuất

### CA-01 — Không có bài học cho chủ đề Tình huống thực tế (scenario)
- Tác động: high · Effort: S · Ai làm: free-agent
- Bằng chứng: q-scenario.js có 254 câu hỏi (nhiều nhất nhóm) nhưng không tồn tại file js/data/lessons-scenario.js (ls js/data/lessons-*.js); mọi chủ đề khác trong nhóm đều có ít nhất 12 bài học.
- Đề xuất: Tạo js/data/lessons-scenario.js với 8–12 bài học (track: scenario, level mix mid/senior/lead), mỗi bài body ≥2500 ký tự, 1–2 bài tập, 2–4 câu check; sau đó chạy node scripts/test-lessons.js và node scripts/validate.js.

### CA-02 — Quiz Claude bị lệch hẳn: 1 câu thực sự, 1119 câu AWS certification gán nhầm topic 'claude'
- Tác động: high · Effort: S · Ai làm: integrator
- Bằng chứng: js/data/quiz-claude.js chỉ có 1 câu (qz-claude-220); grep tìm 1120 entry `topic: 'claude'` trong js/data/quiz*.js, trong đó 1119 câu nằm trong các file chứng chỉ AWS: quiz-cca-1..5 (306), quiz-ccao-1..2 (198), quiz-ccap-1..2 (365), quiz-ccdv-1 (250); validate.js báo topic claude có 1210 trắc nghiệm → rõ bị lệch.
- Đề xuất: Sửa `topic: 'claude'` → `topic: 'aws'` cho 1119 câu trong quiz-cca-*.js, quiz-ccao-*.js, quiz-ccap-*.js, quiz-ccdv-1.js; sau đó chạy node scripts/validate.js và node scripts/build-light-index.js. (File này không nằm trong Owns của task, chỉ đề xuất; integrator thực hiện.)

### CA-03 — Bài học nhóm lệch nặng về level senior, thiếu level mid
- Tác động: high · Effort: M · Ai làm: free-agent
- Bằng chứng: lessons-microservices.js 49/50 bài là senior; lessons-banking.js 43/46 senior; lessons-ai.js 19/22 senior; lessons-design.js 8/9 senior; lessons-architecture.js 10/14 senior (grep level: '*' trong lessons-*.js). Tiêu chuẩn AGENTS §6: khoảng 25% mid, 55% senior, 20% lead.
- Đề xuất: Viết thêm 18–24 bài học level mid cho microservices, banking, ai, design, architecture (mỗi chủ đề 4–6 bài), gắn trường level theo schema, giữ các bài senior đã có.

### CA-04 — sd-problems không có đề mid và ít đề ngân hàng/fintech Việt Nam
- Tác động: medium · Effort: M · Ai làm: free-agent
- Bằng chứng: sd-problems.js 124 đề: 90 senior, 34 lead, 0 mid (grep level); kind: bank 45, fintech 2, enterprise 9, bigtech 66, observability 1, streaming 1 (grep kind) → chỉ 47 đề bank/fintech, tập trung chuyển tiền Napas, chưa đủ dạng đề ngân hàng/fintech VN thường gặp (ATM, thanh toán QR, ví điện tử, CTCP core banking, đối soát).
- Đề xuất: Thêm 10–15 đề sd level mid về ngân hàng/fintech VN vào js/data/sd-problems.js, mỗi đề 5 pha, rubric 7–8 ý, reference ≥6000 ký tự; tránh trùng đề bank đã có (sd-001 Napas…).

### CA-05 — Năm chủ đề nhóm không có file trắc nghiệm riêng
- Tác động: medium · Effort: S · Ai làm: integrator
- Bằng chứng: ls js/data/quiz*.js không có quiz-aws.js, quiz-banking.js, quiz-microservices.js, quiz-scenario.js, quiz-ai.js, quiz-devops.js; hiện chỉ có quiz-claude.js (1 câu), quiz-design.js (221), quiz-osnet.js (58) trong nhóm; tổng 3954 trắc nghiệm phân bố không đều.
- Đề xuất: Tạo file quiz riêng cho aws, banking, microservices, scenario (mỗi file 20–30 câu, một/multi đáp án, có explain giải thích đúng/sai từng phương án); thêm vào nhóm 'quiz' của js/core/data-manifest.js; chạy node scripts/validate.js. (File data không thuộc Owns, chỉ đề xuất.)

### CA-06 — osnet là chủ đề mỏng nhất của nhóm
- Tác động: medium · Effort: S · Ai làm: free-agent
- Bằng chứng: q-osnet.js 41 câu hỏi (ít nhất nhóm), lessons-osnet.js 17 bài, quiz-osnet.js 58 câu; đối comparación q-devops.js 285 câu, lessons-devops.js 26 bài.
- Đề xuất: Thêm 20–30 câu hỏi osnet (TCP/TLS, DNS, HTTP/2, Linux hệ thống tệp, ssh, iptables, socks/proxy) vào q-osnet.js và 8–10 bài học vào lessons-osnet.js, kèm ví dụ lệnh Linux và số liệu thực tế.

### CA-07 — Bài học design và architecture còn mỏng so với 190 câu hỏi system design
- Tác động: medium · Effort: M · Ai làm: free-agent
- Bằng chứng: q-system-design.js 190 câu (design + architecture) nhưng lessons-design.js chỉ 9 bài và lessons-architecture.js 14 bài; ít bài về DDD, hexagonal, CQRS, event sourcing, API gateway, circuit breaker, bulkhead.
- Đề xuất: Thêm 12–16 bài học vào lessons-design.js và lessons-architecture.js (mỗi bài có ~~~flow cấu trúc class, ví dụ Java, bảng trade-off), gắn level mid/senior/lead phù hợp.

### CA-08 — aws có 147 câu hỏi nhưng bài học chỉ 12 và không có trắc nghiệm
- Tác động: medium · Effort: S · Ai làm: free-agent
- Bằng chứng: q-aws.js 147 câu hỏi, lessons-aws.js 12 bài, không tồn tại quiz-aws.js; ít bài về EC2, S3, RDS, Lambda, CloudWatch, IAM, VPC ngữ cảnh doanh nghiệp Việt Nam.
- Đề xuất: Thêm 8–10 bài học vào lessons-aws.js và tạo quiz-aws.js 20 câu (IAM, VPC, RDS, Lambda, billing, well-architected); sau đó validate.js.

### CA-09 — ai và claude ít bài học thực hành gọi LLM từ Java
- Tác động: medium · Effort: M · Ai làm: free-agent
- Bằng chứng: lessons-ai.js 22 bài, lessons-claude.js 20 bài; q-ai.js 180 câu, q-claude.js 48 câu; nhưng ít bài về prompt engineering, RAG, function calling, Agent từ Java (Spring AI, LangChain4j).
- Đề xuất: Thêm 10–12 bài học vào lessons-ai.js và lessons-claude.js về gọi LLM từ Java, prompt cơ bản, RAG đơn giản, chấm điểm và an toàn; mỗi bài có ví dụ code Java ≤30 dòng.

### CA-10 — banking ít bài học về nghiệp vụ核心 và chuẩn thanh toán Việt Nam
- Tác động: medium · Effort: M · Ai làm: free-agent
- Bằng chứng: q-banking.js 171 câu, lessons-banking.js 46 bài; nhưng ít bài về Napas, ISO 8583/20022, reconciliation, AML/KYC, PCI-DSS trong ngữ cảnh ngân hàng VN.
- Đề xuất: Thêm 8–10 bài học về nghiệp vụ ngân hàng và chuẩn thanh toán VN vào lessons-banking.js; gắn trường seen (có company, year, round, url) nếu có nguồn thật, không đoán.

### CA-11 — microservices trùng lặp circuit breaker/idempotency, thiếu chaos và observability
- Tác động: medium · Effort: L · Ai làm: free-agent
- Bằng chứng: q-microservices.js 165 câu, lessons-microservices.js 50 bài (nhiều nhất nhóm); analyze-ux-flow UX-14 đã ghi 17 bài 'circuit breaker' và ≥33 bài 'idempotency' trùng lặp trong toàn hệ thống.
- Đề xuất: Dedupe cluster circuit breaker/idempotency (dùng trường supersededBy hoặc hidden: ẩn khỏi TOC #/learn và PATH, giữ id); gộp thành chuỗi cơ bản→nâng cao bằng order; thêm bài về chaos engineering và observability (metrics, logs, trace) vào lessons-microservices.js.

### CA-12 — Thiếu chỉ số liên kết chéo giữa câu hỏi nhóm với bài học/lab
- Tác động: low · Effort: S · Ai làm: integrator
- Bằng chứng: validate.js cảnh báo js/data/related-index.js đã cũ so với dữ liệu (câu hỏi, bài học, lab, bug, dự án); js/data/search-index.js cũng đã cũ.
- Đề xuất: Chạy node scripts/build-related-index.js và node scripts/build-search-index.js để làm mới chỉ số liên kết chéo; thêm trường related (id câu hỏi/bài học thật) cho 20–30 câu hỏi chủ sd-problems, banking, aws. (Chỉ chạy script, không sửa file data của người khác.)

## Hạn chế của bản kiểm tra

- Chỉ đọc dữ liệu (node -e, grep), không đọc nguyên file data lớn; không thay đổi file data nào (Owns chỉ là docs/drafts/plan-v5/audit-content-arch.md).
- Số câu hỏi/bài học đếm bằng grep trên id (cú pháp có thể khác nhau nhẹ giữa file).
- Không kiểm tra link ref/seen bằng node scripts/check-links.mjs vì không chắc link tồn tại; đề xuất không gắn seen mới nếu không có nguồn thật.

Status: DONE
