# T3474R — Fact-check nội dung mới của T3474

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3474 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- qz-devops-204: sửa bullet anonymous=true + Webhook (bản cũ viết ngược/garbled) — request ẩn danh vẫn vào kubelet với user `system:anonymous`, chỉ bị chặn khi SubjectAccessReview/RBAC deny; CIS vẫn yêu cầu tắt hẳn.
- qz-devops-206: sửa câu hỏi cho khớp options (trước đây trùng nguyên văn câu của 207 nhưng options là label PSS); sửa bullet audit — audit mode chỉ ghi annotation vào audit log, không "cảnh báo" (mode warn mới cảnh báo người dùng).
- qz-devops-208: sửa mốc AppArmor — field `appArmorProfile` xuất hiện từ K8s 1.30 và stable từ 1.31 (bản cũ nói GA ở 1.30+); đổi q/option/explain tương ứng.
- qz-devops-209: sửa lý do loại "Giảm memory footprint" — gVisor tốn thêm memory cho Sentry, không giảm.
- qz-devops-210: sửa câu hỏi "ghi cả request body và response body" → "ghi request body" (chỉ RequestResponse ghi cả hai; Request chỉ ghi request body, nhưng cả hai đều thỏa "ghi request body" nên đáp án [1,2] giữ nguyên).
- qz-devops-211: câu hỏi bị lệch hẳn options/explain (hỏi Falco nhưng options là API group, explain nói về events.k8s.io) — đổi q thành "API group nào trong audit policy thường đặt level: None (omit) để giảm noise?", đáp án events.k8s.io giữ nguyên.
- qz-devops-212: sửa Senior tip — Falco cần driver (modern eBPF probe mặc định hoặc kernel module), không độc quyền eBPF.
- qz-devops-205, 207, 213, 214, 215: đã đối chiếu docs chính thức (pod-security.kubernetes.io levels/PSA GA 1.25, runAsNonRoot, NetworkPolicy podSelector rỗng + policyTypes, automountServiceAccountToken, kubeadm skew 1 minor/control-plane-first) — không có lỗi kiến thức, giữ nguyên.
- Kiểm tra: `node --check js/data/quiz-ops.js` OK; scoped schema check 12 câu qz-devops-204..215 đạt (multi/answer/options); `node scripts/validate.js` không báo lỗi nào thuộc quiz-ops.js.
- Lưu ý cho integrator: validate toàn cục hiện FAILED do file của agent khác trong worktree dùng chung (q-java.js lỗi cú pháp ở dòng ~18012 làm cả nhóm core biến mất kéo theo hàng loạt lỗi related/path/lessons; q-soft.js testing-097 nhãn flow >40 ký tự; lessons-jvm.js 040/045/046 thiếu reference/body ngắn). Đã kiểm chứng bản HEAD của q-java.js qua `git show HEAD:...` + `node --check` là bình thường, tức lỗi nằm ở worktree của agent khác, không thuộc task này. Vì q-java.js hỏng nên `node scripts/build-light-index.js` cũng crash khi load, chưa sinh lại được index-light.js — cần chạy lại sau khi q-java.js được sửa.
