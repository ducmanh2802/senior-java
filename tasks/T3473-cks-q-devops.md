# T3473 — 4 câu Senior về bảo mật Kubernetes (CKS) vào q-devops.js

Status: DONE
Agent: kilo
Owns: `js/data/q-devops.js`
After: T3470

## Vì sao
Ngân hàng đã có NetworkPolicy, RBAC, mTLS, SBOM nhưng thiếu hẳn bảo mật lúc runtime và hardening node: **Falco = 0 câu**, gVisor/RuntimeClass, AppArmor gần như không có. Dev Java Senior làm việc trên EKS/K8s hay bị hỏi các phần này.

## Việc cần làm
Thêm **4 câu mới, topic `devops`** (3 `senior`, 1 `lead`), id nối tiếp id devops lớn nhất (`node scripts/qtool.js list js/data/q-devops.js`), không trùng ý câu đã có. Chọn 4 trong các góc:
- Phát hiện bất thường lúc runtime: Falco rule (shell mở trong container, đọc /etc/shadow, ghi vào /bin), khác gì Audit log của kube-apiserver (ai gọi API) — hai nguồn bổ trợ nhau thế nào khi điều tra.
- Hardening kubelet: tắt anonymous auth (`--anonymous-auth=false` / `authentication.anonymous.enabled: false`), `authorization.mode: Webhook`; vì sao xác thực và phân quyền là hai cấu hình riêng; cổng 10250 lộ ra ngoài thì nguy cơ gì.
- Cô lập workload không tin cậy: RuntimeClass + gVisor (runsc) hoặc Kata; trade-off hiệu năng/syscall; khi nào đáng dùng (multi-tenant, chạy code người dùng).
- Thu hẹp quyền Pod: Pod Security Standards (privileged/baseline/restricted) qua label namespace, securityContext (runAsNonRoot, readOnlyRootFilesystem, allowPrivilegeEscalation: false, capabilities drop ALL, seccompProfile RuntimeDefault), `automountServiceAccountToken: false`; mount `/var/run/docker.sock` vào Pod nguy hiểm thế nào.
- Audit Policy: các level (None/Metadata/Request/RequestResponse), vì sao không log RequestResponse cho Secret, `group: ""` cho core API vs `apps` cho deployments, `omitStages`.

Mỗi câu theo AGENTS.md mục 6: **Tóm tắt:**, ### cơ chế từng bước (có ~~~yaml ngắn, ≤ 30 dòng, có comment), ### Ví dụ đời thực (sự cố có số liệu), ### Trả lời mẫu khi phỏng vấn, kết bằng > Senior tip:. 3000–5000 ký tự. Có `follow` 2–3 câu. `refs` chỉ dùng link chắc chắn tồn tại trên kubernetes.io hoặc falco.org (chạy `node scripts/check-links.mjs js/data/q-devops.js`).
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
Added devops-271..274 (4 questions: Falco runtime, kubelet hardening, RuntimeClass gVisor/Kata, Pod Security Standards). node --check OK; build-light-index regenerated.
Reviewed-by: kilo (T3473R)
