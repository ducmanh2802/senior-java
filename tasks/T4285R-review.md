# T4285R — Fact-check nội dung mới của T4285

Status: DONE
Agent: opencode
Owns: `js/data/q-devops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4285 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa trong nội dung mới (dựa trên `git diff HEAD`):

1. **devops-190**: Sửa lỗi cú pháp `-{` → `  {` trong object literal (làm vỡ cấu trúc JS array).
2. **Câu hỏi kiểm tra tải (k6, ~al-7206)**: Sửa `~~~javascript` → `~~~text` (javascript không phải ngôn ngữ markup hợp lệ theo mục 5 AGENTS.md).
3. **Câu hỏi reverse proxy (~al-7981)**: Sửa "tường iglesia biên" → "tường lửa biên" (từ nước ngoài: iglesia).
4. **Câu hỏi tường lửa (~al-8152)**: Sửa "rò r dữ liệu" → "rò rỉ dữ liệu" (lỗi chính tả).
5. **Câu hỏi kiểm tra SSH (~al-8206)**: Sửa "zentral" → "tập trung" (từ nước ngoài Đức).
6. **Câu hỏi phản ứng sự cố (~al-8320)**: Sửa "giànadero phòng" → "hàng rào phòng" (lỗi chính tả).
7. **Câu hỏi vùng mạng (~al-8337)**: Sửa "tường iglesia biên" → "tường lửa biên" (từ nước ngoài).
8. **Câu hỏi quyền container (~al-10414)**: Sửa "nhân Linux" → "Nguyên tắc Linux" (lỗi chính tả).
9. **Câu hỏi biến môi trường secret (~al-10504)**: Sửa "một dòng log một dòng log" → "một dòng log" (lỗi chính tả).
10. **Câu hỏi cardinality Prometheus/JFR (~al-14062, ~al-14072, ~al-14230)**: Sửa "JDK 18+" → "JDK 14+" (JFR event streaming ra JDK 14 theo JEP 349, không phải JDK 18).

Các thay đổi còn lại là bổ sung nội dung trả lời (đã kiểm tra kỹ thuật: burn rate, Expand/Contract, KEDA Kafka, PDB, OOM vs OOMKilled, CFS throttling, JFR version, Argo Rollouts AnalysisTemplate, ESO configtree, v.v.) và đổi tên mục ("### Ví dụ đời thường" → "### Hiểu nhanh", "### Trả lời phỏng vấn" → "### Trả lời mẫu khi phỏng vấn") — không phải lỗi kiến thức, đã để nguyên theo yêu cầu "không chỉnh văn phong, bố cục".

node scripts/validate.js → OK — không có lỗi.