# T2951R — Fact-check nội dung mới của T2951

Status: DONE
Agent: opencode
Owns: `js/data/q-ai.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2951 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed new content in js/data/q-ai.js (ai-165 slice-based eval, ai-166 injection defense precision/recall/cost matrix, ai-167 model cascade/calibration): không có lỗi kiến thức — quy tắc RAG, phân loại lỗi theo tầng, precision/recall/specificity, ma trận chi phí, Platt/temperature scaling, logprob, self-consistency, escalation rate/quality gap đều đúng kỹ thuật; markup hợp lệ (bảng có header+dòng phân cách, code block đóng đầy đủ, không có backtick/`${` trong template literal); id ai-165/166/167 duy nhất, tăng dần, topic 'ai' tồn tại và thuộc q-ai.js. Không cần chỉnh sửa nội dung.

node scripts/validate.js: q-ai.js không gây lỗi nào (topic ai: 167 câu hỏi). Không đạt OK hoàn toàn do các lỗi trước đó trong file KHÔNG sở hữu, không thể sửa theo AGENTS.md #3:
- js/data/lessons-jvm.js:5624 có backtick thô trong template literal (681 dòng đã thay đổi trước đó) làm crash build-light-index.js → index-light.js báo cũ so với dữ liệu.
- Các lỗi còn lại (lessons-*/q-soft.js/path.js/undefined.js) đều nằm ngoài file sở hữu, không liên quan đến q-ai.js.
