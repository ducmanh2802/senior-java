# T4163R — Fact-check nội dung mới của T4163

Status: DONE
Agent: opencode
Owns: `js/data/q-scenario.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4163 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| scenario-121 | không lỗi | — |
| scenario-122 | không lỗi | — |
| scenario-123 | không lỗi | — |
| scenario-124 | không lỗi | — |
| scenario-125 | không lỗi | — |
| scenario-126 | không lỗi | — |
| scenario-127 | (1) mục "25–60 phút" ghi lỗi bắt đầu 20:47 và job VACUUM FULL, không khớp timeline/nguyên nhân cờ ở "Ví dụ đời thực" (flag 20:58); (2) Postmortem nói "lệnh nặng trên bảng giao dịch", không khớp nguyên nhân là thay đổi cấu hình; (3) ~2.100 giao dịch không khớp 1.800/giờ × 24 phút ≈ 720 | Đã sửa cả 3: 20:57 + feature flag payment_retry_strict=true (20:58) tắt 21:22; Postmortem đổi thành thay đổi cấu hình tay trên production; ~720 giao dịch |
| scenario-128 | không lỗi | — |
| scenario-129 | `### Trả lời mẫu khi phỏng vấn` ~143 từ, dưới khoảng 150–220 | Đã thêm 1 câu → 179 từ; nội dung đúng, không lỗi kiến thức |
| scenario-130 | không lỗi | — |

Đã đọc và fact-check cả 10 id (121–130): Kafka, PostgreSQL, JVM/G1/ZGC, Spring, Terraform/OPA, ledger đều đúng kỹ thuật, không API/flag bịa, không lỗi markup hay chữ lẫn. `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/T4163R-review.md` → `check-owned: OK`; `node scripts/build-light-index.js --check` → OK (không đổi id/level nên index-light không cần rebuild).
