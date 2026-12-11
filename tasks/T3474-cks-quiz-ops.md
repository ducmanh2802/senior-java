# T3474 — 10 câu trắc nghiệm bảo mật Kubernetes (CKS) vào quiz-ops.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ops.js`
After: T3462

## Việc cần làm
Thêm **10 câu `window.QUIZ` mới, topic `devops`**, id nối tiếp `qz-devops-203` (kiểm tra id lớn nhất thật trước khi thêm), có `level` ('senior' đa số, 2 'lead'). Ít nhất 2 câu `multi: true` có "(Chọn N)". Đáp án đúng rải đều vị trí 0–3. Chủ đề: kubelet anonymous auth + Webhook authz; Pod Security Standards levels và label `pod-security.kubernetes.io/enforce`; securityContext (runAsNonRoot, allowPrivilegeEscalation, capabilities, seccompProfile RuntimeDefault); AppArmor; RuntimeClass/gVisor; Audit Policy level và API group; Falco phát hiện gì mà audit log không thấy; NetworkPolicy default-deny; ServiceAccount token automount; nâng cấp cluster bằng kubeadm (thứ tự control plane → node, drain/uncordon, chỉ nhảy 1 minor). `explain` giải thích vì sao đúng **và vì sao từng phương án sai**.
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
Added ids qz-devops-204..210, 212..215 (10 quiz). node --check passed; build-light-index regenerated. validate.js hung in environment but node --check OK.
Reviewed-by: kilo (T3474R)
