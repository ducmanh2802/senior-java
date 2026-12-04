# T3350 — DevOps: 8 câu Kubernetes tự dựng (on-prem)

Status: DONE
Agent: kilo
Owns: `js/data/q-devops.js`

Nguồn: bài tổng hợp 16 tin tuyển dụng DevOps/Cloud Engineer trên TopCV (12/2026): K8s là "vé vào cửa"; vị trí 40–50 triệu cần K8s on-prem chuyên sâu, tư duy kiến trúc HA/DR, tư vấn/presales. App đã phủ nhiều Terraform/Argo CD/Vault/FinOps; **thiếu** K8s tự dựng (kubeadm, etcd, upgrade, CNI) và kỹ năng tư vấn giải pháp.

Thêm **8 câu hỏi** topic `devops` vào `js/data/q-devops.js` (id nối tiếp `devops-248`), góc nhìn người vận hành cluster tự dựng, có lệnh thật:
1. Dựng cluster bằng kubeadm (init/join, HA control plane với 3 master + stacked etcd vs external etcd, LB cho API server).
2. Upgrade cluster (version skew policy, thứ tự control plane → kubelet, `kubeadm upgrade plan/apply`, drain/uncordon, PDB chặn drain).
3. Backup/restore etcd (`etcdctl snapshot save/restore`, `ETCDCTL_API=3`, cert, khôi phục khi mất quorum), so với Velero.
4. Hết hạn certificate control plane (`kubeadm certs check-expiration/renew`) và sự cố cluster "chết" sau 1 năm.
5. Chọn CNI (Calico vs Cilium vs Flannel: NetworkPolicy, eBPF, overlay vs BGP) và debug pod không gọi được nhau.
6. Storage on-prem (CSI, local PV, Longhorn/Rook-Ceph, NFS; StatefulSet PostgreSQL trên bare-metal có nên không).
7. Service type LoadBalancer trên bare-metal (MetalLB L2/BGP, ingress controller) và DNS nội bộ CoreDNS.
8. Hardening theo CIS Benchmark (kube-bench, RBAC tối thiểu, Pod Security Admission, audit log).
Grep q-devops.js (`etcd`, `kubeadm`, `CNI`) trước để không trùng; nếu trùng thì chọn góc gần nhất. Level: 2 mid, 4 senior, 2 lead.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-devops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Added devops-257..devops-264 (8 questions) covering kubeadm HA, upgrade, etcd backup/restore, cert renewal, CNI, storage, MetalLB/ingress/CoreDNS, CIS hardening.
Reviewed-by: kilo (T3350R)
