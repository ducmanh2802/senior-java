# T4288R — Fact-check nội dung mới của T4288

Status: DONE
Agent: opencode
Owns: `js/data/q-scenario.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4288 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review T4288 (q-scenario.js). Kết quả kiểm tra kỹ thuật theo từng id trong diff:

| id | lỗi tìm thấy | đã sửa |
|---|---|---|
| scenario-190 | Bịa ArchUnit API (`onlyBeCalledFromOutsideTheClass()` không tồn tại) trong senior tip | Xoá ví dụ API bịa, giữ mô tả đúng: rule kiểm tra mục tiêu @Transactional chỉ được gọi từ ngoài class |
| scenario-191 | không lỗi | — |
| scenario-192 | Từ nước ngoài "tachycardia spin" trong pitfall | Đổi thành "**- Spin-loop (busy wait)**:" |
| scenario-193 | không lỗi | — |
| scenario-194 | không lỗi | — |
| scenario-195 | không lỗi (câu bổ sung đạt số từ là kỹ thuật đúng) | — |
| scenario-196 | không lỗi | — |
| scenario-197 | không lỗi | — |
| scenario-198 | không lỗi | — |
| scenario-199 | không lỗi | — |
| scenario-200 | không lỗi | — |

`node --check js/data/q-scenario.js` OK; `node scripts/validate.js` → OK — không có lỗi.; `node scripts/check-owned.js` → check-owned: OK. Không có lỗi kiến thức còn lại.
