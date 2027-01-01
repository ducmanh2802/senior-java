# T4848 — 8 câu sysadmin (ảo hoá, container, vận hành Windows) vào q-sysadmin.js

Status: TODO
Agent: kilo
Owns: `js/data/q-sysadmin.js`

Thuộc **đợt 2 của phần "IT System & Hạ tầng"** (topic `sysadmin`; đợt 1 T4834–T4847 đã xong: 48 câu sysadmin-001..048, 12 bài lesson-sysadmin-001..012, 40 câu trắc nghiệm, 24 step). Đọc danh sách câu/bài đã có trước khi viết: `node scripts/qtool.js list js/data/q-sysadmin.js` và `node scripts/qtool.js list js/data/lessons-sysadmin.js`.

## Việc cần làm
Thêm **sysadmin-049 → sysadmin-056** (topic `sysadmin`, id nối tiếp đúng thứ tự; nếu id đầu đã có thì nối tiếp id cuối thực tế và ghi Notes):
1. (senior) Overcommit CPU/RAM trên hypervisor (vSphere/Proxmox/Hyper-V): tỉ lệ vCPU:pCPU, CPU ready / co-stop, memory ballooning, swap của hypervisor, right-sizing VM quá nhiều vCPU làm chậm hơn; khi nào overcommit chấp nhận được, đo bằng gì. Không lặp sysadmin-032 (HA/vMotion/DRS).
2. (mid) Container vs VM từ góc SysAdmin: namespace/cgroup, kernel dùng chung, Docker restart policy, volume vs bind mount, log container làm đầy disk (log driver, giới hạn kích thước), chạy container bằng root; khi nào chọn VM, khi nào container.
3. (senior) Vận hành Kubernetes on-prem ở góc hạ tầng: cordon/drain node khi bảo trì, PodDisruptionBudget, eviction do DiskPressure/MemoryPressure, backup etcd (etcdctl snapshot), chứng chỉ cluster kubeadm hết hạn sau 1 năm (kubeadm certs check-expiration / renew). Đọc tiêu đề q-devops.js trước để không trùng góc của dev.
4. (senior) Migrate VM từ VMware sang Proxmox VE hoặc Hyper-V: kiểm kê, chuyển disk (VMDK sang qcow2/VHDX), driver VirtIO cho Windows, đổi tên card mạng / IP, thứ tự cutover theo phụ thuộc ứng dụng, kế hoạch rollback; vì sao nhiều công ty cân nhắc sau thay đổi cấp phép VMware năm 2024 (chỉ nói ở mức nguyên lý, không bịa giá).
5. (senior) Capacity planning hạ tầng: thu thập xu hướng CPU/RAM/disk/băng thông, dự báo ngày đầy (tuyến tính, theo mùa), headroom N+1, ngưỡng mua thêm, báo cáo cho quản lý bằng số liệu cụ thể (ví dụ datastore tăng 180 GB/tháng).
6. (mid) Windows Server chậm hoặc treo: Event Viewer (System/Application, lọc theo Event ID), Performance Monitor (counter CPU, Memory\Available MBytes, PhysicalDisk\Avg. Disk sec/Transfer), Resource Monitor, dịch vụ treo, memory dump khi BSOD và phân tích cơ bản (WinDbg !analyze -v ở mức nguyên lý).
7. (senior) Tự động hoá quản trị Windows bằng PowerShell: tạo user hàng loạt từ CSV (New-ADUser), báo cáo tài khoản không đăng nhập 90 ngày (lastLogonTimestamp đồng bộ trễ 9–14 ngày, khác lastLogon), -WhatIf / -Confirm, PowerShell Remoting, execution policy, ghi log; khi nào dùng Ansible cho Windows. Không lặp góc sự nghiệp của sysadmin-046.
8. (lead) Lập phương án mua sắm và sizing hạ tầng on-prem cho công ty 300 người, 2 site: số host + N+1, storage (dung lượng dùng được sau RAID/replica, IOPS), mạng core, backup + bản sao offsite, CAPEX vs OPEX, vòng đời 5 năm; trình bày cho ban giám đốc (số liệu tự nhất quán).

Mỗi câu theo AGENTS.md mục 4–6: `q` kiểu phỏng vấn thật (tình huống, "bạn sẽ… thế nào"), đáp án 3000–5000 ký tự, mở đầu `**Tóm tắt:**`, các mục `###` (cơ chế, VÌ SAO, lệnh/cấu hình minh hoạ có chú thích, bảng so sánh, pitfall production), `### Ví dụ đời thực` (triệu chứng → điều tra → xử lý → kết quả đo được), `### Trả lời mẫu khi phỏng vấn` (150–220 từ), kết `> Senior tip:`; `follow` 2–3 câu; `tags`. Dùng ~~~flow / ~~~seq cho kiến trúc mạng, luồng xác thực nếu hợp (mục 5). `refs` (≤ 5) chỉ link chính thức chắc chắn tồn tại (docs.redhat.com, learn.microsoft.com, ubuntu.com, kernel.org, zabbix.com, prometheus.io, docs.ansible.com, nist.gov, cisecurity.org), kiểm bằng `node scripts/check-links.mjs js/data/q-sysadmin.js` nếu được.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan). Người đọc: người làm **IT System / SysAdmin 1–3 năm** chuẩn bị phỏng vấn lên **System Engineer / Infrastructure / Cloud** (ngân hàng, doanh nghiệp, công ty phần mềm ở Việt Nam), và dev Java muốn hiểu hạ tầng. Giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ.** Thuật ngữ kỹ thuật giữ tiếng Anh.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau.
- Không backtick, không `${` trong nội dung template literal. Lệnh shell đặt trong ~~~bash; PowerShell, cấu hình, output đặt trong ~~~text (validator chưa có lang powershell).
- **Kiến thức phải ĐÚNG và hiện hành**: RHEL 9 / Ubuntu 22.04–24.04, systemd, chrony, LVM, XFS/ext4; Windows Server 2019/2022/2025, Active Directory, Group Policy, **Microsoft Entra ID** (tên mới của Azure AD), Entra Connect; VMware vSphere 8, Proxmox VE 8, Hyper-V; Zabbix 7, Prometheus; Ansible; ITIL 4. Không bịa lệnh, flag, event ID, tên sản phẩm. Không chắc thì viết ở mức nguyên lý.
- Công ty trong ví dụ là **HƯ CẤU**; không gắn `seen`.
- **Không trùng nội dung đã có**: đọc tiêu đề câu hỏi trong `q-devops.js` (Linux troubleshooting, disk đầy, load average, TIME_WAIT, OOM, runbook, quyền Linux, bash), `q-osnet.js` (TCP/IP, DNS cho app, TLS, CIDR), `q-security.js`, `q-aws.js` trước khi viết (`node scripts/qtool.js list js/data/q-devops.js` nếu có). Ý nào đã có thì chọn góc vận hành/hạ tầng gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-sysadmin.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4848-sys2-q-virt-ops.md` → `check-owned: OK`. KHÔNG commit.
Xong: sửa dòng `Status:` thành `Status: DONE`, Notes ghi id đã thêm + góc đã đổi (nếu có).

## Notes
