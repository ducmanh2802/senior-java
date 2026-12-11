# T3475R — Fact-check nội dung mới của T3475

Status: DONE
Agent: opencode
Owns: `js/data/labs-incident.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3475 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- **lab-incident-062 — audit log mâu thuẫn RBAC:** request `get secrets/db-password` trong namespace `orders` bị ghi 403 trong khi Role `order-role` cấp `get/list/watch secrets` ngay trong namespace đó (phải là 200). Đã sửa code thành 200, bổ sung `name` vào `objectRef`, và sửa các câu mô tả liên quan (scenario, hint 2, Tóm tắt, dẫn chứng, rubric): list + get trong `orders` thành công, chỉ các request ngoài phạm vi Role (list secrets `kube-system`, create deployment) mới bị 403. Đồng thời bỏ group bịa `service-account:order-sa` khỏi audit log (token ServiceAccount chỉ được cấp `system:serviceaccounts` và `system:serviceaccounts:<ns>`).
- **lab-incident-062 — cách thu hồi token kiểu cũ (trước K8s 1.22):** bản gốc hướng dẫn "xóa Secret token (K8s sẽ sinh token mới)". Từ 1.22 token được mount dạng projected token gắn với pod, từ 1.24 K8s không tự sinh Secret token nữa. Đã sửa bước xử lý ngay: xóa pod làm token hết hiệu lực; chỉ xóa Secret token nếu cụm còn dùng token legacy dạng Secret; bổ sung scale Deployment về 0 trước khi xóa pod để pod lỗi không tự tạo lại từ image cũ.
- **lab-incident-062 — PSS restricted bị nói quá:** bản gốc nói restricted bắt buộc "ổ đĩa chỉ đọc". PSS restricted thực tế bắt buộc runAsNonRoot/cấm runAsUser 0, allowPrivilegeEscalation: false, drop ALL capability, seccomp RuntimeDefault/Localhost — không bắt buộc readOnlyRootFilesystem. Đã sửa bullet khái niệm và mục sửa dài hạn 1, đồng thời bổ sung allowPrivilegeEscalation/capabilities vào snippet securityContext để mẫu thực sự đạt restricted. Tương tự, "chỉ get/list Secret của chính nó" đã sửa thành get một Secret cụ thể bằng resourceNames (list/watch không giới hạn được tới từng Secret).
- **lab-incident-062 — AppArmor:** "có sẵn từ K8s 1.30" gây hiểu nhầm là GA ở 1.30. Đã sửa ở cả hai chỗ thành "trường appArmorProfile có từ K8s 1.30, GA ở 1.31"; đồng thời tách đúng cơ chế seccomp (lọc syscall) khỏi AppArmor (profile MAC) ở Nguyên nhân gốc mục 6.
- **lab-incident-062 — Falco artifact:** rule "Launch sensitive mount process in container" với proc=curl không tồn tại/không khớp ngữ nghĩa (rule thật "Launch Sensitive Mount Container" chỉ kích hoạt khi container khởi động với mount nhạy cảm). Đã đổi dòng thứ ba thành rule thật "Launch Ingress Remote File Copy Tools in Container" khớp tiến trình curl.
- **lab-incident-062 — khái niệm bị nói ngược/sai:** pod "chia sẻ bộ nhớ" (thực tế chia sẻ mạng và volume, RAM tách riêng); container "cách ly với hệ điều hành chủ" (dùng chung kernel, cách ly bằng namespace/cgroup); kube-apiserver "mọi request từ pod đều đi qua nó" (chỉ request tới Kubernetes API/control plane đi qua apiserver, lưu lượng pod↔pod trực tiếp thì không). Đã sửa cả ba.
- **lab-incident-062 — chữ nước ngoài/rác:** "dấu hiệu clásica" (tiếng Tây Ban Nha) → "kinh điển"; cụm vô nghĩa "để dưới tăng thiếc" (xuất hiện 2 lần) → "để ngay dưới thảm chùi chân"; "ServiceAccount tự động gán cho pod" → "được gán cho pod" (SA do Deployment chỉ định qua serviceAccountName).
- **Biến động file trong lúc review:** file `js/data/labs-incident.js` bị revert về HEAD giữa chừng (lab 062 biến mất khỏi worktree dù `index-light.js` vẫn còn entry 062). Đã chèn lại toàn bộ lab-incident-062 trước dòng `);` cuối file với các sửa chữa ở trên; không sửa lab nào khác (đếm trước/sau: incident 62 bài, max id 062). `node --check` OK; nạp riêng file bằng node: 62 lab incident, artifact JSON parse OK, answer 9419 ký tự.
- **Validate:** `node scripts/validate.js` hiện KHÔNG in OK vì lỗi cú pháp trong `js/data/q-java.js` (agent khác đang làm dở, dòng ~18012) kéo theo hàng loạt lỗi related/path lessons, cộng thêm lessons-jvm chưa xong — không có lỗi nào thuộc labs-incident.js/lab-incident-062 (validate đếm incident 62 bài). Không chạy `build-light-index.js` lúc này vì sẽ đóng gói dữ liệu q-java đang lỗi vào index-light.js (file này cũng không thuộc task); index-light.js hiện đã có sẵn entry lab-incident-062 từ lần chạy của T3475. Integrator chạy lại build-light-index + validate sau khi q-java.js được sửa xong.
