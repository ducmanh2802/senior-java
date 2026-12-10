# T3475 — Lab sự cố: container bị chiếm quyền trên Kubernetes (Falco + audit log)

Status: TODO
Agent: kilo
Owns: `js/data/labs-incident.js`

## Việc cần làm
Thêm **1 lab `lab-incident-062`** (category `incident`, level `senior`) theo AGENTS.md mục 10, đọc kỹ 1–2 lab incident có sẵn để theo đúng format. Kịch bản: một Spring Boot service trên K8s có lỗ hổng RCE (ví dụ thư viện cũ), kẻ tấn công mở shell trong container, đọc ServiceAccount token tự mount, gọi kube-apiserver liệt kê Secret. Artifact (giống thật, tự nhất quán tên pod/namespace/serviceaccount/timestamp/IP):
1. Falco alert dạng JSON (rule kiểu "Terminal shell in container", "Read sensitive file untrusted") — vài dòng.
2. Audit log kube-apiserver (JSON lines, apiVersion audit.k8s.io/v1) cho thấy user `system:serviceaccount:<ns>:<sa>` gọi list secrets, có cả request bị 403 và 1 request thành công.
3. Pod spec / RBAC hiện tại (yaml) để lộ nguyên nhân: `automountServiceAccountToken` mặc định, Role cho phép `get/list secrets`, container chạy root, không readOnlyRootFilesystem.
`questions`: nguyên nhân gốc và chuỗi tấn công (dẫn chứng dòng cụ thể); ngăn chặn ngay; sửa dài hạn. `answer` có ### Nguyên nhân gốc / ### Dẫn chứng / ### Cách sửa / ### Phòng ngừa (PSS restricted, least-privilege RBAC, tắt automount, NetworkPolicy egress tới apiserver, rotate secret, Falco rule). `rubric` ≥ 4 ý, `hints` ≥ 2, `tags` ['kubernetes','falco','rbac','incident'].
## Luật
- Đọc AGENTS.md trước (mục 4–6, mục 10 với lab).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ.** Thuật ngữ kỹ thuật giữ tiếng Anh.
- **Chỉ THÊM** vào file sở hữu (dùng Edit chèn trước dòng `);` cuối file; KHÔNG Write lại cả file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau.
- Không backtick, không `${` trong template literal; inline code dùng {{code}}. Chạy `node --check <file>` sau mỗi lần ghi.
- **Kiến thức phải ĐÚNG** với Kubernetes 1.30+ (Pod Security Admission thay PodSecurityPolicy đã bị xoá ở 1.25; seccomp/AppArmor qua securityContext; AppArmor field GA ở 1.30). Không bịa flag/field; không chắc thì viết ít lại nhưng đúng.
- Viết bằng lời của bạn, không chép tài liệu/bài viết bên ngoài.
- KHÔNG chạy trình duyệt/smoke (AGENTS.md luật 9).

## Nghiệm thu
- `node scripts/build-light-index.js` rồi `node scripts/validate.js` → `OK — không có lỗi.`
- Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi các id đã thêm.

## Notes
