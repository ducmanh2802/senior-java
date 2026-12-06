# T3255R — Fact-check nội dung mới của T3255

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ccdv-1.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3255 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã review toàn bộ phần MỚI của T3255 (diff HEAD: thêm mệnh đề "because..." vào các phương án sai + trích dẫn đáp án đúng). Chỉ sửa 1 lỗi kỹ thuật:

- **qz-ccdv-028** (chi phí Haiku 5.5): T3255 đổi 2 phương án nhiễu rõ ràng sai thành phát biểu ĐÚNG ("About 2.00 USD total before tax." và "About 2 USD for 12 million tokens."), khiến câu có 2 đáp án đúng (cả 0 và 1/2 đều đúng). Đã khôi phục 2 phương án nhiễu thành giá trị sai rõ ràng, khớp với phần "Vì sao các phương án còn lại sai" trong explain: "About 2000 USD total before tax." và "About 0.20 USD total before tax.". Nay chỉ phương án 0 đúng.

Các thay đổi còn lại của T3255 (mệnh đề "because" giải thích vì sao phương án sai, trích dẫn đáp án) đều đúng kỹ thuật, không có API/flag bịa, không có backtick/`${`, không lẫn chữ nước ngoài. Không sửa nội dung ở HEAD, không thêm/xoá mục.

Nghiệm thu: `node --check js/data/quiz-ccdv-1.js` OK; `node scripts/validate.js` không còn lỗi nào thuộc `quiz-ccdv-1.js`. (Validate tổng vẫn báo lỗi ở `lessons-nextjs.js` — file của task khác đang dở, KHÔNG thuộc phạm vi T3255R; `scripts/verify-staged.sh HEAD` = OK nên lỗi này không có ở HEAD và không do file của tôi.)
