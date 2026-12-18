# T4049 — Rà soát chất lượng 10 câu hỏi trong q-aws.js (chủ đề aws)

Status: DONE
Agent: (free)
Owns: `js/data/q-aws.js`
Audit-ids: aws-021 aws-022 aws-023 aws-024 aws-025 aws-026 aws-027 aws-028 aws-029 aws-030

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-aws.js <id>...`. KHÔNG đọc cả file.
2. Với MỖI câu kiểm tra:
   - Đúng kỹ thuật Java 17/21, Spring Boot 3.x/4.x, Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành: không bịa API/flag/giá trị mặc định, đúng cơ chế, số liệu hợp lý, không nói đã lỗi thời.
   - Markup đúng AGENTS.md mục 5 (không backtick, không `${`, ~~~ khối đóng mở đủ, ~~~seq/~~~flow đúng cú pháp).
   - Không lẫn chữ Trung/Nhật/Hàn hay từ nước ngoài lạc vào.
   - Đủ các phần theo mục 6: **Tóm tắt:**, ### Ví dụ đời thực, ### Trả lời mẫu khi phỏng vấn, > Senior tip:, follow.
   - Mỗi id phải có `### Trả lời mẫu khi phỏng vấn` dài **150–220 từ** (đếm thật); thiếu hoặc dưới 100 từ thì **thêm/viết lại** (giọng nói tự nhiên của ứng viên Senior).
   - Không có mục trùng lặp (ví dụ hai heading "Cơ chế" / hai "### Ví dụ đời thực"): gộp lại; không còn từ rác/chữ vô nghĩa, không còn dấu đầu dòng hỏng kiểu `+- ` (đổi thành `- `).
   - Mọi ~~~seq phải khai báo đủ actor ở dòng `actors:` (mọi tên xuất hiện trong mũi tên đều phải có trong danh sách).
3. **Chỉ sửa chỗ SAI/THIẾU.** Không viết lại cho hay hơn, không kéo dài cho đủ chữ, không xoá mục, không đổi id. Không chắc thì viết ở mức nguyên lý, bỏ chi tiết bịa. Số object trước/sau phải bằng nhau.

## Luật
- Đọc AGENTS.md (mục 4–6). Chỉ sửa file Owns, và chỉ các id trong Audit-ids (qtool `apply` với `@@ fix` an toàn nhất).
- Ngoại lệ cho luật "chỉ thêm": task rà soát được sửa nội dung có sẵn.
- Không commit.

## Nghiệm thu
`node --check js/data/q-aws.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4049-audit-q-aws-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| aws-021 | không lỗi | — |
| aws-022 | không lỗi | — |
| aws-023 | `### Trả lời mẫu khi phỏng vấn` dưới 150 từ | Bổ sung nội dung về S3 bucket tên duy nhất toàn cầu, dữ liệu nằm ở region chọn, Cross-Region Replication cho DR, và sai region làm độ trễ tăng rõ rệt |
| aws-024 | `### Trả lời mẫu khi phỏng vấn` dưới 150 từ | Bổ sung nội dung về t4g/t3 burstable và theo dõi CPUCreditBalance để tránh bóp CPU hoặc phí surplus credit |
| aws-025 | `### Trả lời mẫu khi phỏng vấn` dưới 150 từ | Bổ sung nội dung về CI render task definition từ file trong repo và bật tag immutability trên ECR |
| aws-026 | `### Trả lời mẫu khi phỏng vấn` dưới 150 từ | Bổ sung nội dung về giữ bản ghi validation CNAME và đặt alarm EventBridge cho ACM sắp hết hạn |
| aws-027 | `### Trả lời mẫu khi phỏng vấn` dưới 150 từ | Bổ sung nội dung về diễn tập restore mỗi quý để đo RTO thật và cân nhắc AWS Backup cho dữ liệu tài chính |
| aws-028 | `### Trả lời mẫu khi phỏng vấn` dưới 150 từ | Bổ sung nội dung về lỗi vĩnh viễn (email sai định dạng) coi như thành công hoặc đẩy sang queue nghiệp vụ, không để quay 5 vòng vào DLQ |
| aws-029 | `### Trả lời mẫu khi phỏng vấn` dưới 150 từ | Bổ sung nội dung về alarm quan trọng nhất là 'job không chạy' vì lỗi còn log thì không chạy im lặng |
| aws-030 | `### Trả lời mẫu khi phỏng vấn` dưới 150 từ | Bổ sung nội dung về runbook có người chịu trách nhiệm, điểm go/no-go rõ ràng, và người có quyền quyết định rollback |
Reviewed-by: kilo (T4049R)
