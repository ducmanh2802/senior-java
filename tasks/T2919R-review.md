# T2919R — Fact-check nội dung mới của T2919

Status: CANCELLED
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2919 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- modern-082 (js/data/q-java.js): sửa lỗi kỹ thuật pitfall "addFirst trên ArrayList: O(n)". Trong Java 21, ArrayList không override addFirst/addLast/removeFirst/removeLast; default của SequencedCollection ném UnsupportedOperationException (không phải O(n)). Đã đổi thành: các method trên ArrayList ném UnsupportedOperationException; cần O(1) dùng ArrayDeque/LinkedList.
- modern-080 (js/data/q-java.js): sửa lỗi markup — xóa ký tự backtick trong "PATCH `/orders/{id}`" (backtick trong template literal làm vỡ file; inline code phải viết {{code}}).
- q-java.js đã node --check OK. Các câu hỏi modern-080/081/082 đã kiểm tra kỹ thuật (Jackson -parameters/@JsonProperty cho record, sealed interface + switch exhaustiveness/guard when, SequencedCollection API) — không có lỗi kiến thức khác.
- Chặn validate.js toàn repo: js/data/q-frontend.js (frontend-043, nội dung T2919, nằm OUTSIDE quyền sở hữu T2919R) chứa backtick và ${} nội suy không thoát trong template literal `a: \`...\` (dòng 3671, 3769, 3780-3781, 3796), gây lỗi cú pháp/chạy khi build-light-index.js nạp dữ liệu (build-light-index.js:70 không try/catch), nên validate.js crash tại validate.js:707, chưa in "OK — không có lỗi.". Theo quy tắc 3 AGENTS.md, file này không thuộc quyền sở hữu T2919R nên KHÔNG được sửa; cần chủ sở hữu q-frontend.js sửa xong rồi chạy node scripts/build-light-index.js + node scripts/validate.js.
- Không git commit / không tạo branch (theo qui tắc).

Status: DONE

- 2026-12-02T22:37 pipeline-doctor: huỷ review treo (task gốc đã commit / Verify-failed / không còn), vì nó chặn commit của các task khác cùng file.
