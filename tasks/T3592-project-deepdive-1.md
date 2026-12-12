# T3592 — Đào sâu dự án (1/3): 6 câu "interviewer đào sâu dự án trong CV" vào js/data/q-scenario.js

Status: DONE
Agent: (free)
Owns: `js/data/q-scenario.js`

## Vì sao
Phỏng vấn senior Java ở Việt Nam dành phần lớn thời gian **đào sâu dự án trong CV**: interviewer chọn một dự án rồi hỏi xuống 5 tầng (bối cảnh & quy mô → kiến trúc → vì sao chọn công nghệ → sự cố production → "nếu tải x10 / mất DB / message trùng thì sao"). Người học cần mẫu để tự chuẩn bị dự án của mình.

## Việc cần làm
Thêm 6 câu topic `scenario`, id nối tiếp (`node scripts/qtool.js list js/data/q-scenario.js`; đọc để không trùng ý). Level: 1 mid, 4 senior, 1 lead. Thêm tag `'Đào sâu dự án'` cho cả 6 câu. Mỗi câu là MỘT loại dự án:
1. Hệ thống chuyển tiền / ví điện tử (microservice, gọi core banking, idempotency, đối soát) — senior
2. Thương mại điện tử có flash sale (tồn kho, Redis, đơn hàng + thanh toán, saga) — senior
3. Microservices + Kafka xử lý sự kiện (thứ tự, trùng lặp, consumer lag, DLQ, outbox) — senior
4. Bảo trì / nâng cấp hệ thống legacy (Java 8 → 17, Spring Boot 2 → 3, javax → jakarta, không có test) — mid
5. Báo cáo / batch dữ liệu lớn (query chậm, EXPLAIN, keyset pagination, batch triệu dòng, Spring Batch) — senior
6. Dẫn dắt kỹ thuật một dự án: chọn kiến trúc, bất đồng trong team, nợ kỹ thuật, ước lượng — lead

`q` viết như interviewer mở đầu, ví dụ: "CV của bạn ghi đã xây hệ thống chuyển tiền bằng microservice. Hãy mô tả kiến trúc, rồi cho tôi biết: khi gọi core bị timeout thì tiền đã trừ chưa?"

## Cấu trúc đáp án `a` (4000–6000 ký tự)
1. `**Tóm tắt:**` cách trả lời tốt trong 30 giây.
2. `### Interviewer đào theo 5 tầng`: bảng 5 dòng (tầng | câu interviewer hỏi | họ muốn nghe gì | câu trả lời yếu bị trừ điểm vì sao).
3. `### Kiến trúc mẫu`: sơ đồ `~~~flow` hệ thống (dir TB) và một `~~~seq` cho luồng khó nhất (ví dụ timeout + inquiry). Xem docs/DIAGRAMS.md.
4. `### Trả lời mẫu từng tầng`: mỗi tầng 3–6 câu nói tự nhiên, **có số liệu cụ thể** (TPS, p99, số bản ghi, kết quả trước/sau), công ty hư cấu.
5. `### Câu hỏi "nếu…thì sao"`: 3–4 câu giả định (x10 tải, mất DB primary, message trùng/sai thứ tự, deploy lỗi) kèm hướng trả lời ngắn.
6. `### Lỗi hay gặp khi kể dự án`: nói "chúng tôi" mà không rõ phần mình, không có số liệu, kể công nghệ không đào được, không biết trade-off.
7. `### Checklist tự chuẩn bị dự án của bạn`: 6–8 câu người học tự trả lời cho dự án thật của mình.
8. Kết `> Senior tip:`.
`follow`: 3 câu đào tiếp khó dần. Code Java (nếu có) ≤ 20 dòng, có comment.

## Kiểm tra
`node scripts/build-light-index.js`, `node scripts/validate.js` → OK.

## Notes
Thêm scenario-225..230 (chuyển tiền, flash sale, Kafka, nâng cấp legacy, báo cáo/batch, tech lead), tag 'Đào sâu dự án'. Rút mỗi đáp án về dưới 6000 ký tự, bỏ đoạn giải thuật ngữ và khối Java, sửa flow của 228. validate OK, check-owned OK.
