# T3595 — Từ dự án maintain legacy sang job ngân hàng (1/2): 6 câu vào js/data/q-soft.js (topic behavioral)

Status: DONE
Agent: (free)
Owns: `js/data/q-soft.js`

## Vì sao
Người học làm nhiều năm ở dự án **maintain hệ thống legacy tại một tập đoàn lớn** (Java cũ, ít test, quy trình chặt, chủ yếu xử lý ticket/sự cố), nay ứng tuyển vị trí Java ở **ngân hàng số / công ty nhiều công nghệ** (Spring Boot 3, microservice, Kafka, Redis, cloud). Interviewer sẽ thăm dò "maintain = chỉ fix bug?" và hỏi công nghệ chưa dùng. Người học cần cách kể **trung thực** nhưng đúng ngôn ngữ của job mới.

## Việc cần làm
Đọc trước các câu tag `samsung`/`legacy` trong `js/data/q-scenario.js` (task T3476, T3477) và các câu `behavioral` trong `q-soft.js` để **không trùng ý**. Thêm 6 câu topic `behavioral`, id nối tiếp (`node scripts/qtool.js list js/data/q-soft.js`). Level: 2 mid, 3 senior, 1 lead. Tag chung: `'Legacy sang ngân hàng'`. Công ty, ngân hàng trong ví dụ là **hư cấu** (không nêu tên tập đoàn thật).
1. "Dự án của bạn chủ yếu là maintain. Bạn có code tính năng mới không, hay chỉ fix bug?" — cách kể lại thành "chịu trách nhiệm ổn định hệ thống production" có số liệu — mid
2. "Kể sự cố production khó nhất bạn từng xử lý" — kể theo STAR + post-mortem: triệu chứng → log/thread dump/heap dump/slow query → nguyên nhân gốc → sửa → số liệu sau; nối sang vì sao kỹ năng này quan trọng ở ngân hàng — senior
3. "CV của bạn không có microservice/Kafka/cloud. Bạn đáp ứng JD này thế nào?" — trung thực, project cá nhân mô phỏng nghiệp vụ ngân hàng, kế hoạch học, chuyển giao kỹ năng (debug, hiệu năng, tính ổn định) — mid
4. "Bạn tiếp cận một codebase hơn 10 năm, không tài liệu, không test thế nào?" — đọc luồng, characterization test, log, seam, thay đổi nhỏ an toàn; liên hệ core banking/kênh số cũ ở ngân hàng — senior
5. "Bạn đã chủ động cải thiện gì ngoài ticket được giao?" — tự động hoá, monitoring/alert, nâng thư viện lỗ hổng bảo mật, giảm ticket lặp lại; cách đo tác động — senior
6. "Vì sao bạn muốn rời môi trường tập đoàn sang ngân hàng? Bạn sẽ đóng góp gì trong 90 ngày đầu?" — lý do tích cực, không chê công ty cũ; quy trình chặt (release, hotfix, change management) là điểm cộng ở ngân hàng — lead

## Cấu trúc đáp án `a` (3500–5000 ký tự)
1. `**Tóm tắt:**` cách trả lời tốt trong 30 giây.
2. `### Interviewer thật sự muốn kiểm tra gì`.
3. `### Cách kể lại cho đúng ngôn ngữ job ngân hàng`: bảng "Đừng nói | Nói thế này (đúng sự thật, đúng từ khoá JD)" 4–6 dòng.
4. `### Khung trả lời` (STAR hoặc các bước), một sơ đồ `~~~flow` (ví dụ: kỹ năng maintain → giá trị cho ngân hàng, hoặc các bước điều tra sự cố) hoặc `~~~seq` khi hợp.
5. `### Trả lời mẫu khi phỏng vấn` (150–220 từ, giọng tự nhiên, có số liệu cụ thể như số ticket, thời gian xử lý, phần trăm cải thiện).
6. `### Câu trả lời yếu và vì sao bị trừ điểm` (2–3 ví dụ: nói "team em", không số liệu, nhận vơ công nghệ chưa dùng, chê công ty cũ).
7. `### Tự chuẩn bị`: 5–7 câu người học tự trả lời cho dự án thật của mình.
8. Kết `> Senior tip:`.
`follow`: 3 câu interviewer đào tiếp (khó dần, câu cuối hỏi kỹ thuật cụ thể).

## Kiểm tra
`node scripts/build-light-index.js`, `node scripts/validate.js` → OK.

## Notes
Added behavioral-103..108 in q-soft.js (6 questions). node --check passed. validate.js has pre-existing syntax error in q-patterns.js (unrelated).
