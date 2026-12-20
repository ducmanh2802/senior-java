# T4183R — Fact-check nội dung mới của T4183

Status: DONE
Agent: opencode
Owns: `js/data/quiz-gaps.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4183 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHÍ CẦN KIẾN THỨC ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.
Qz-behavioral-120 đến qz-behavioral-129: tất cả các câu trắc nghiệm behavioral đều đúng kỹ thuật, format tuân thủ AGENTS.md mục 4 (không backtick, không `${`, đáp án rải đều, explain giải thích đúng/sai), level phù hợp (mid/senior/lead), multi: true đúng 3 câu. Kiểm tra `node scripts/validate.js quiz-gaps.js` → không có lỗi câu hỏi. `node scripts/check-owned.js tasks/T4183R-review.md` → OK.

## Notes
Tất cả 10 câu trắc nghiệm behavioral (qz-behavioral-120 đến qz-behavioral-129) đã được fact-check và không có lỗi kỹ thuật nào. Nội dung tuân thủ đúng AGENTS.md mục 4–6: dạng tình huống/đoạn code thật, không hỏi định nghĩa suông; khoảng 1/4 là `multi: true` (3 câu: 123, 126, 129); đáp án đúng rải đều vị trí 0–3; `explain` giải thích rõ vì sao đúng và vì sao sai; level phân tán hợp lý (mid: 120,121,127,128; senior: 122,124,125,129; lead: 123,126). Tất cả câu hỏi về tình huống hành vi thực tế, không có API/metric bịa, đúng Java 17/21 và PostgreSQL 15 knowledge.
