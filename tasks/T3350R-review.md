# T3350R — Fact-check nội dung mới của T3350

Status: DONE
Agent: opencode (kilo)
Owns: `js/data/q-devops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3350 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi kiến thức/markup trong nội dung mới devops-249 → devops-264 của T3350 (kubeadm HA, upgrade, etcd backup/restore, cert hết hạn, CNI, Storage, MetalLB/CoreDNS, hardening CIS): đã kiểm tra lại cổng (2379/2380, 4789, 179), flag (--control-plane-endpoint, --upload-certs, kubeadm upgrade node), version skew (kubelet ≤ apiserver −2, không bao giờ mới hơn), quorum etcd, cấp độ PSA, externalTrafficPolicy — đều đúng; không có backtick/`${` sai markup, không có chữ nước ngoài lạ; đáp án đều có **Tóm tắt:** và follow 2–3 câu. validate.js không báo lỗi nào thuộc q-devops.js (`node --check` OK). Ghi chú: có 8 cặp câu chủ đề gần như trùng nhau do T3350 thêm (249/257, 250/258, 251/259, 252/260, 253/261, 254/262, 255/263, 256/264), nhưng theo phạm vụ review (chỉ sửa lỗi kiến thức, không thêm/xoá mục) đã giữ nguyên. Các LỖI còn lại của validate.js nằm ở lessons-devops.js / lessons-testing.js / lessons-autotest.js — file thuộc task khác, không được tôi sửa.
