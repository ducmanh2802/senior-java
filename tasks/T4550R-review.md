# T4550R — Fact-check nội dung mới của T4550

Status: DONE
Agent: opencode
Owns: `js/data/q-devops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4550 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review toàn bộ nội dung mới của T4550 trong `js/data/q-devops.js` (diff vs HEAD): các câu hỏi devops-252, 254, 255, 256 (thêm "Ví dụ đời thực") và 257–261 (thay câu trả lời mẫu + thêm ví dụ + follow).

Lỗi đã sửa:
- devops-254 (Ví dụ đời thực): "PVC đang Pending vì Local PV gắn chặt với node A, nhưng pod được schedule sang node B" sai cơ chế — nếu PVC Pending thì pod không thể schedule và chạy/restart trên node B. Sửa thành "PVC đã bound vào Local PV chỉ có trên node A" để nhất quán với pod chạy trên node B không mount được volume.
- devops-255 (Ví dụ đời thực): "integtration" → "integration".

Các kiến thức khác đã kiểm chứng đúng (theo docs kubeadm): CA cert 10 năm / leaf cert 1 năm; `kubeadm init phase kubeconfig all` hợp lệ; version skew kubelet ±2 minor, kubectl ±1 minor; token TTL 24 giờ; MetalLB L2/BGP, externalTrafficPolicy Local, NodeLocal DNSCache; PSA restricted/baseline/privileged; cổng CNI UDP 4789 VXLAN, TCP 179 BGP; Flannel không NetworkPolicy / Calico L3L4 / Cilium L7. Không lỗi markup (validate OK), không ký tự Trung/Nhật/Hàn.

Không sửa nội dung đã có ở HEAD, không thêm/xoá mục, không git commit.
