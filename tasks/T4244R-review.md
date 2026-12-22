# T4244R — Fact-check nội dung mới của T4244

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4244 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã rà đúng 2 id trong `Audit-ids` bằng `node scripts/qtool.js show js/data/q-java.js modern-105 modern-106`.
Không sửa nội dung có ở HEAD; chỉ sửa phần T4244 thêm vào ở `### Trả lời mẫu khi phỏng vấn`.

| id | lỗi | đã sửa |
|---|---|---|
| modern-105 | "Văn thực" là cụm vô nghĩa; "đội ngõi" sai chính tả; "lessons" lẫn tiếng Anh; ví dụ mâu thuẫn (liệt kê 4 variant đã có Refunded rồi lại "thêm Refunded"); số switch 3 khác body 7; nêu năm 2024 và "0 incident" là chi tiết bịa; đáp án 221 từ vượt trần 220 | Thay bằng đoạn đúng: 3 variant trước khi thêm Refunded, không nêu năm/số incident; "đội ngõi" → "đội ngũ", "lessons" → "bài học"; bỏ số switch bịa; đáp án 220 từ |
| modern-106 | "Văn thực" vô nghĩa; "không vẫn không có" mâu thuẫn; "Các lỗi common" lẫn tiếng Anh; "dùng HashSet làm dẫn đến" sai ngữ pháp; "GC pause 50ms→5ms" là số liệu bịa; "gây race condition" không chính xác cho vấn đề view stale | Thay bằng đoạn đúng: bỏ số GC bịa; "common" → "thường gặp"; "làm dẫn đến" → "dẫn đến"; "không vẫn không có" → "không phát sinh"; đổi "race condition" → "dữ liệu không đồng bộ khi collection gốc bị thay đổi"; đáp án 194 từ |

Phần còn lại của cả 2 id không có lỗi kiến thức/markup. Đã chạy lại `node scripts/build-light-index.js`.
`node --check js/data/q-java.js` pass; `node scripts/validate.js` → `OK — không có lỗi.`;
`node scripts/check-owned.js tasks/T4244R-review.md` → `check-owned: OK (js/data/q-java.js)`.
