# T3473R — Fact-check nội dung mới của T3473

Status: DONE
Agent: opencode
Owns: `js/data/q-devops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3473 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check 4 mục mới trong `git diff HEAD -- js/data/q-devops.js` (devops-271..274). Chỉ sửa lỗi kiến thức, không sửa văn phong/độ dài/bố cục, không đụng nội dung ở HEAD:

- `devops-272`: (1) Senior tip nói "bật audit log cho kubelet request" — sửa thành thu thập log truy cập của kubelet và ghi rõ request trực tiếp tới kubelet không ghi vào audit log của kube-apiserver (đúng tài liệu Kubernetes: kubelet API trực tiếp không qua audit logging). (2) Follow về cổng 10255 để ngỏ chuyện cổng này còn mở mặc định — bổ sung "mặc định tắt khi kubelet chạy bằng config file với readOnlyPort 0" (chỉ mở khi chủ động đặt lại).
- `devops-274`: nói restricted "yêu cầu ... read-only rootfs" là sai — Pod Security Standards restricted không bắt buộc `readOnlyRootFilesystem` (theo docs chính thức của Kubernetes, restricted chỉ bắt buộc non-root/runAsUser khác 0, allowPrivilegeEscalation=false, drop ALL capabilities, seccomp RuntimeDefault/Localhost, volume types...). Đã sửa cả Tóm tắt (ghi rõ readOnlyRootFilesystem là hardening khuyến nghị thêm) lẫn câu trả lời mẫu.
- `devops-271`, `devops-273`: không có lỗi kiến thức (đã đối chiếu: Falco rule dùng macro mặc định spawned_process/container/open_read và field proc.*/fd.name đúng cú pháp; kubelet authentication.webhook.cacheTTL 2m và SubjectAccessReview đúng; gVisor io_uring mới hỗ trợ một phần/mặc định tắt nên câu "dùng io_uring có thể fail" đúng).
- Kiểm chứng: `node --check js/data/q-devops.js` OK. `node scripts/validate.js` không báo lỗi nào cho q-devops.js/devops-271..274, nhưng toàn cục chưa OK do lỗi ở file của agent khác đang sửa trong cùng worktree (q-java.js lỗi cú pháp + ký tự lạ dòng 17955, q-spring-data.js db-079 sơ đồ flow, lessons-jvm body ngắn...) — ngoài quyền sở hữu của task này nên không sửa.
