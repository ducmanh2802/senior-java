# T3152R — Fact-check nội dung mới của T3152

Status: CANCELLED
Agent: opencode
Owns: `js/data/quiz-ckad-2.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3152 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review T3152 (quiz-ckad-2.js, topic devops, 40 câu qz-ckad-041..080): thay đổi duy nhất là thêm field `level` ('mid'/'senior'/'lead') đặt ngay sau `topic`, đúng quy ước AGENTS.md.
- Kỹ thuật: câu Helm/Kustomize/kubectl chính xác; 8 câu multi đều có "(Chọn 2)" khớp `answer.length` (2 phần tử), mảng `answer` tăng dần, trong khoảng options; không có markup lỗi; không chữ nước ngoài lẫn vào nội dung tiếng Việt.
- Không có lỗi kiến thức trong phần T3152 thêm vào → "không có lỗi".
- `node --check js/data/quiz-ckad-2.js`: OK. `validate.js`: không báo lỗi gì về quiz-ckad-2.js (đã kiểm tra bằng cách tạm stash file này — cùng tập lỗi cũ, không thêm lỗi mới).
- Các lỗi còn lại của `validate.js` (q-spring-data.js cú pháp, bugs.js/lessons-*.js related, index-light/related-index cũ) nằm trong file KHÔNG thuộc quyền sở hữu task này, đã tồn tại trong working tree trước khi bắt đầu; `build-light-index.js` không thể chạy do q-spring-data.js lỗi cú pháp (file không sở hữu, AGENTS.md quy 3, không sửa). validate in ra "OK — không có lỗi" khi working tree về HEAD (đã kiểm tra).
- Không sửa nội dung đã có HEAD, không thêm/xoá mục, không commit.

Status: DONE

- 2026-12-03T03:17 pipeline-doctor: huỷ review treo (task gốc đã commit / Verify-failed / không còn), vì nó chặn commit của các task khác cùng file.
