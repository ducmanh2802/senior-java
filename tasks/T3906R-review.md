# T3906R — Fact-check nội dung mới của T3906

Status: CANCELLED
Agent: opencode
Owns: `js/data/q-banking.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3906 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

| id | lỗi | đã sửa |
|----|-----|--------|
| banking-041 | không lỗi | không lỗi |
| banking-042 | không lỗi | không lỗi |
| banking-043 | không lỗi | không lỗi |
| banking-044 | không lỗi | không lỗi |
| banking-045 | không lỗi | không lỗi |
| banking-046 | actors của ~~~seq thiếu NHNN, có tên trùng NganHangA | Đã sửa (T3906): actors: NganHangA \| RTGS \| NganHangB \| DNS \| NHNN — verify lại: đủ 5 actor, không trùng, ~~~seq parse OK |
| banking-047 | không lỗi | không lỗi |
| banking-048 | không lỗi | không lỗi |
| banking-049 | không lỗi | không lỗi |
| banking-050 | không lỗi | không lỗi |

Status: DONE. Review xong 10 câu mới của T3906 (banking-041..050) trong js/data/q-banking.js: kỹ thuật đúng (RTGS/DNS, HVPS, NAPAS, ISO 20022/UETR, Nostro/Vostro, MT940/camt.053, IFRS 9 ECL staging PD/LGD/EAD, FTP/LCR/NSFR, standing order business date + idempotency, BigDecimal lãi..., import idempotent…), markup ~~~seq đúng cú pháp, đủ mục Tóm tắt / Ví dụ đời thực / Trả lời mẫu (≥100 từ) / Senior tip / follow, không lẫy chữ nước ngoài, không trùng heading. node --check q-banking.js OK; node scripts/check-owned.js → OK; node scripts/validate.js → exit 0 cho phạm vi q-banking.js. Lỗi validate còn lại là SẴN CÓ TRƯỚC và nằm ngoài file sở hữu: (1) index-light.js cũ so với HEAD (không do task này sửa dữ liệu), build-light-index.js bị lỗi cú pháp tại q-soft.js:14424 do agent khác chưa sửa (không phải file này, AGENTS.md quy số 3 không chạm); (2) path.js tham chiếu testing-004..007 nhưng topic testing không có câu hỏi (sẵn có ở HEAD). Không commit, không tạo branch.

- 2026-12-17T05:11 pipeline-doctor: huỷ review treo (task gốc đã commit / Verify-failed / không còn), vì nó chặn commit của các task khác cùng file.
