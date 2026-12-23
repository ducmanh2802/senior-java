# T4285 — Rà soát chất lượng 10 câu hỏi trong q-devops.js (chủ đề devops)

Status: DONE
Agent: (free)
Owns: `js/data/q-devops.js`
Audit-ids: devops-062 devops-063 devops-064 devops-065 devops-066 devops-067 devops-068 devops-069 devops-070 devops-071

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-devops.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-devops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4285-audit-q-devops-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| devops-062 | Trùng lặp "### Trả lời phỏng vấn" và "### Trả lời mẫu khi phỏng vấn"; câu trả lời mẫu ~90 từ (thiếu 150–220) | Gộp 2 mục, viết lại "Trả lời mẫu khi phỏng vấn" ~180 từ, chi tiết phân biệt OOME vs OOM killer, quy tắc chẩn đoán |
| devops-063 | Trùng lặp "### Trả lời phỏng vấn" và "### Trả lời mẫu khi phỏng vấn"; câu trả lời mẫu ~85 từ (thiếu 150–220) | Gộp 2 mục, viết lại "Trả lời mẫu khi phỏng vấn" ~170 từ, bổ sung quy trình kiểm tra /proc/<PID>/limits, phân loại fd bằng lsof, try-with-resources, alert 0.7 |
| devops-064 | Trùng lặp "### Trả lời phỏng vấn (góc lead)" và "### Trả lời mẫu khi phỏng vấn"; câu trả lời mẫu ~95 từ (thiếu 150–220) | Gộp 2 mục, viết lại "Trả lời mẫu khi phỏng vấn" ~190 từ, bổ sung 6 giai đoạn runbook, checklist bằng chứng Java (thread dump, heap, dmesg), ma trận escalation, blameless postmortem |
| devops-065 | "### Trả lời mẫu khi phỏng vấn" ~120 từ (thiếu 150–220) | Mở rộng thành ~170 từ, bổ sung chi tiết sudoers drop-in, setuid script vs binary, umask 027, xác minh sudo -l -U deploy, getfacl |
| devops-066 | "### Trả lời mẫu khi phỏng vấn" ~130 từ (thiếu 150–220) | Mở rộng thành ~170 từ, bổ sung chi tiết set -euo pipefail từng flag, trap INT/TERM, retry backoff 2s→32s, ln -sfn atomic, exit code phân loại |
| devops-067 | "### Trả lời mẫu khi phỏng vấn" ~140 từ (thiếu 150–220) | Mở rộng thành ~165 từ, bổ sung lưu ý ReplicaSet hiếm tạo trực tiếp, StatefulSet scale down không xóa PVC, DaemonSet resource requests/limits |
| devops-068 | "### Trả lời mẫu khi phỏng vấn" ~140 từ (thiếu 150–220) | Mở rộng thành ~175 từ, bổ sung tách vai trò Gateway API (GatewayClass/Gateway vs HTTPRoute/GRPCRoute), headless clusterIP: None, quy tắc chọn Service/Ingress/Gateway |
| devops-069 | "### Trả lời mẫu khi phỏng vấn" ~135 từ (thiếu 150–220) | Mở rộng thành ~165 từ, bổ sung correlation id (traceId) nối 3 trụ cột, MTTD/MTTR, ví dụ khoanh vùng lỗi checkout 15 phút vs >1 giờ |
| devops-070 | "### Trả lời mẫu khi phỏng vấn" ~135 từ (thiếu 150–220) | Mở rộng thành ~175 từ, bổ sung chi tiết pull vs push, Fluent Bit DaemonSet parse/enrich, cardinality explosion case user_id (120k→9.5M series), alert tsdb_head_series |
| devops-071 | "### Trả lời mẫu khi phỏng vấn" ~135 từ (thiếu 150–220) | Mở rộng thành ~180 từ, bổ sung bottleneck end-to-end, RAM vs JVM chi tiết (heap cố định, GC dao động), HPA custom metric Prometheus Adapter, KEDA scale to zero, công thức an toàn DB connection pool |Reviewed-by: kilo (T4285R)
