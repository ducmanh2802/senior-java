/* Trắc nghiệm topic sysadmin — IT System & hạ tầng. Format: AGENTS.md mục 4 (QUIZ). */
(window.QUIZ = window.QUIZ || []).push(
{ id: 'qz-sysadmin-001', topic: 'sysadmin', level: 'mid', q: 'Trên Linux dùng systemd, lệnh nào restart service nginx và tự restart khi khởi động?', options: ['systemctl restart nginx', 'systemctl enable --now nginx', 'service nginx restart', 'nginx -s reload'], answer: 1, explain: `**Đáp án đúng: systemctl enable --now nginx.** enable tạo symlink để unit tự chạy khi boot, --now còn khởi động ngay lập tức.

### Vì sao các phương án còn lại sai
- **systemctl restart nginx**: chỉ restart lúc đó, không đảm bảo tự chạy sau reboot.
- **service nginx restart**: wrapper SysV/init, không tương tác systemd enable.
- **nginx -s reload**: reload config đang chạy, không restart service và không bật autostart.

> Senior tip: kiểm tra trạng thái bằng systemctl is-enabled và systemctl is-active trước khi báo cáo xong việc.` },
{ id: 'qz-sysadmin-002', topic: 'sysadmin', level: 'senior', q: 'LVM cho phép tăng dung lượng filesystem ext4 mà không mất dữ liệu bằng cách nào?', options: ['Format lại partition lớn hơn', 'Mở rộng LV rồi resize2fs', 'Mount thêm disk và symlink', 'Dùng fsck để sửa metadata'], answer: 1, explain: `**Đáp án đúng: mở rộng logical volume rồi resize2fs.** LVM tách physical volume, volume group, logical volume; có thể thêm PV vào VG, mở rộng LV và resize filesystem online.

### Vì sao các phương án còn lại sai
- **Format lại**: phá dữ liệu, không phải mở rộng.
- **Mount thêm disk + symlink**: workaround, không tăng một filesystem và dễ lỗi path.
- **fsck**: kiểm tra/sửa lỗi filesystem, không mở rộng dung lượng.

> Senior tip: với XFS dùng xfs_growfs thay vì resize2fs; luôn backup trước khi thao tác production.` },
{ id: 'qz-sysadmin-003', topic: 'sysadmin', level: 'mid', q: 'Permission mode 0755 trên file thực thi Linux có nghĩa là gì?', options: ['Owner rwx, group rx, others rx', 'Owner rw, group r, others r', 'Owner rwx, group rwx, others rwx', 'Owner rw, group rw, others r'], answer: 0, explain: `**Đáp án đúng: owner rwx, group rx, others rx.** 7 = rwx, 5 = r-x.

### Vì sao các phương án còn lại sai
- **0644**: không có execute, không chạy được.
- **0777**: quá mở, rủi ro bảo mật.
- **0664**: không execute và group write.

> Senior tip: principle of least privilege; service account chỉ cần execute, không write.` },
{ id: 'qz-sysadmin-004', topic: 'sysadmin', level: 'senior', multi: true, q: 'Chọn 2 cách tăng cường bảo mật SSH trên server Linux production (Chọn 2)', options: ['Tắt PermitRootLogin', 'Đổi port mặc định mà không firewall', 'Dùng key-based auth, tắt PasswordAuthentication', 'Cho phép mọi user SSH', 'Giữ password root mạnh'], answer: [0, 2], explain: `**Đáp án đúng: tắt login root và dùng key.** Hai biện pháp giảm brute force và privilege escalation.

### Vì sao các phương án còn lại sai
- **Chỉ đổi port**: obscurity, không đủ.
- **Cho phép mọi user**: tăng bề mặt tấn công.
- **Giữ password root**: dễ bị brute force.

> Senior tip: kết hợp AllowUsers/AllowGroups và Fail2ban hoặc firewall rate-limit.` },
{ id: 'qz-sysadmin-005', topic: 'sysadmin', level: 'mid', q: 'Mạng 192.168.10.0/26 có bao nhiêu host khả dụng?', options: ['62', '64', '63', '30'], answer: 0, explain: `**Đáp án đúng: 62 host.** /26 = 64 địa chỉ, trừ network và broadcast = 62.

### Vì sao các phương án còn lại sai
- **64**: đếm cả network/broadcast.
- **63**: sai công thức.
- **30**: nhầm với /27.

> Senior tip: luôn trừ 2 địa chỉ reserved khi tính host usable.` },
{ id: 'qz-sysadmin-006', topic: 'sysadmin', level: 'senior', q: 'VLAN giải quyết vấn đề gì ở tầng 2?', options: ['Chia broadcast domain và phân đoạn logic trên cùng switch', 'Mã hóa traffic giữa các VLAN', 'Tăng băng thông tự động', 'Thay thế routing tầng 3'], answer: 0, explain: `**Đáp án đúng: chia broadcast domain.** VLAN tách logic broadcast domain trên cùng phần cứng switch; routing giữa VLAN cần router/L3 switch.

### Vì sao các phương án còn lại sai
- **Mã hóa**: VLAN không mã hóa; cần VPN/TLS.
- **Tăng băng thông**: không.
- **Thay thế routing**: vẫn cần L3.

> Senior tip: trunk port mang nhiều VLAN bằng 802.1Q; access port một VLAN.` },
{ id: 'qz-sysadmin-007', topic: 'sysadmin', level: 'mid', q: 'DHCP cấp IP theo quy trình DORA gồm các bước nào?', options: ['Discover, Offer, Request, Acknowledge', 'Discover, Offer, Renew, Acknowledge', 'DHCP, Offer, Request, Ack', 'Detect, Open, Request, Accept'], answer: 0, explain: `**Đáp án đúng: DORA.** Client broadcast Discover, server Offer, client Request, server Acknowledge.

### Vì sao các phương án còn lại sai
- **Renew**: là giai đoạn sau, không phải bước cấp ban đầu.
- **DHCP/Offer**: sai tên.
- **Detect/Open**: không tồn tại.

> Senior tip: DHCP snooping ngăn rogue DHCP server.` },
{ id: 'qz-sysadmin-008', topic: 'sysadmin', level: 'senior', q: 'DNS record nào trỏ domain về IPv6?', options: ['A', 'AAAA', 'CNAME', 'MX'], answer: 1, explain: `**Đáp án đúng: AAAA.** A cho IPv4, AAAA cho IPv6.

### Vì sao các phương án còn lại sai
- **A**: IPv4.
- **CNAME**: alias.
- **MX**: mail server.

> Senior tip: kiểm tra với dig AAAA và theo dõi TTL khi migration.` },
{ id: 'qz-sysadmin-009', topic: 'sysadmin', level: 'senior', q: 'NAT masquerade dùng để làm gì?', options: ['Cho phép nhiều host private dùng chung IP public', 'Mã hóa traffic', 'Cân bằng tải', 'Chặn port'], answer: 0, explain: `**Đáp án đúng: nhiều host private dùng chung IP public.** SNAT masquerade rewrite source IP.

### Vì sao các phương án còn lại sai
- **Mã hóa**: không.
- **Cân bằng tải**: dùng LB.
- **Chặn port**: firewall.

> Senior tip: theo dõi connection tracking table để tránh NAT exhaustion.` },
{ id: 'qz-sysadmin-010', topic: 'sysadmin', level: 'lead', q: 'VPN site-to-site khác remote access VPN ở điểm nào?', options: ['Site-to-site kết nối cả mạng, remote access kết nối một client', 'Site-to-site chỉ dùng PPTP', 'Remote access không mã hóa', 'Site-to-site không cần xác thực'], answer: 0, explain: `**Đáp án đúng: site-to-site kết nối mạng-to-mạng.** Remote access cho user đơn lẻ.

### Vì sao các phương án còn lại sai
- **Chỉ PPTP**: không đúng, dùng IPsec/WireGuard.
- **Không mã hóa**: sai.
- **Không xác thực**: sai.

> Senior tip: chọn WireGuard/IPsec hiện đại, tránh PPTP.` },
{ id: 'qz-sysadmin-011', topic: 'sysadmin', level: 'senior', q: 'FSMO role PDC Emulator trong Active Directory làm gì?', options: ['Xử lý password change và time sync chính', 'Cấp IP DHCP', 'Quản lý DNS zone', 'Backup database'], answer: 0, explain: `**Đáp án đúng: PDC Emulator xử lý password change và time sync.** Là FSMO role quan trọng cho auth.

### Vì sao các phương án còn lại sai
- **DHCP**: service riêng.
- **DNS zone**: DNS server.
- **Backup**: WBAdmin/backup tool.

> Senior tip: monitor replication và FSMO placement để tránh single point.` },
{ id: 'qz-sysadmin-012', topic: 'sysadmin', level: 'mid', q: 'GPO áp dụng theo thứ tự LSDOU nghĩa là gì?', options: ['Local, Site, Domain, OU', 'Local, Server, Domain, OU', 'Login, Session, Domain, User', 'Layer, Security, Domain, OU'], answer: 0, explain: `**Đáp án đúng: Local → Site → Domain → OU.** GPO sau ghi đè GPO trước nếu conflict.

### Vì sao các phương án còn lại sai
- **Server**: không có trong LSDOU.
- **Login/Session**: không.
- **Layer/Security**: không.

> Senior tip: dùng gpresult /r để kiểm tra policy thực tế.` },
{ id: 'qz-sysadmin-013', topic: 'sysadmin', level: 'senior', q: 'Kerberos trong AD dùng để làm gì?', options: ['Xác thực qua ticket không gửi password qua mạng', 'Mã hóa dữ liệu at rest', 'Cấp chứng chỉ TLS', 'Quản lý firewall'], answer: 0, explain: `**Đáp án đúng: xác thực qua ticket.** Kerberos phát hành TGT và service ticket, tránh gửi password.

### Vì sao các phương án còn lại sai
- **At rest encryption**: BitLocker/AD RMS.
- **TLS cert**: CA.
- **Firewall**: không liên quan.

> Senior tip: đồng bộ thời gian (NTP) là điều kiện bắt buộc cho Kerberos.` },
{ id: 'qz-sysadmin-014', topic: 'sysadmin', level: 'mid', q: 'Account lockout policy thường đặt ngưỡng sai mật khẩu bao nhiêu lần?', options: ['5 lần trong 10 phút', '100 lần', '1 lần', 'Vô hạn'], answer: 0, explain: `**Đáp án đúng: 5 lần trong 10 phút (ví dụ phổ biến).** Ngăn brute force nhưng tránh lockout người dùng hợp lệ.

### Vì sao các phương án còn lại sai
- **100 lần**: quá lỏng.
- **1 lần**: gây lockout nhầm.
- **Vô hạn**: không bảo vệ.

> Senior tip: theo dõi Event ID 4740 và có quy trình unlock an toàn.` },
{ id: 'qz-sysadmin-015', topic: 'sysadmin', level: 'senior', q: 'Quy tắc backup 3-2-1 nghĩa là gì?', options: ['3 bản copy, 2 phương tiện khác nhau, 1 bản offsite', '3 server, 2 database, 1 cloud', '3 ngày backup, 2 tuần, 1 tháng', '3 full, 2 incremental, 1 differential'], answer: 0, explain: `**Đáp án đúng: 3 copy, 2 media, 1 offsite.** Giảm rủi ro mất dữ liệu.

### Vì sao các phương án còn lại sai
- **3 server/2 db**: không phải 3-2-1.
- **Retention**: khác khái niệm.
- **Full/incr/diff**: chiến lược backup, không phải 3-2-1.

> Senior tip: thêm immutable/air-gapped để chống ransomware.` },
{ id: 'qz-sysadmin-016', topic: 'sysadmin', level: 'senior', q: 'RPO và RTO khác nhau thế nào?', options: ['RPO là mất dữ liệu tối đa chấp nhận, RTO là thời gian khôi phục tối đa', 'RPO là thời gian khôi phục, RTO là mất dữ liệu', 'Cả hai cùng là thời gian khôi phục', 'Cả hai cùng là mất dữ liệu'], answer: 0, explain: `**Đáp án đúng: RPO = data loss tolerance, RTO = recovery time.** Hai chỉ số DR quan trọng.

### Vì sao các phương án còn lại sai
- **Hoán đổi**: sai định nghĩa.
- **Cùng recovery**: sai.
- **Cùng data loss**: sai.

> Senior tip: thiết kế backup frequency theo RPO, DR drill theo RTO.` },
{ id: 'qz-sysadmin-017', topic: 'sysadmin', level: 'mid', q: 'Snapshot filesystem (LVM/ZFS) có đặc điểm gì?', options: ['Copy-on-write, tạo nhanh và tiết kiệm dung lượng ban đầu', 'Copy toàn bộ dữ liệu ngay lập tức', 'Chỉ dùng cho database', 'Tự động backup offsite'], answer: 0, explain: `**Đáp án đúng: copy-on-write, tạo nhanh.** Snapshot chỉ lưu block thay đổi.

### Vì sao các phương án còn lại sai
- **Copy toàn bộ**: không phải snapshot.
- **Chỉ database**: dùng cho nhiều workload.
- **Offsite tự động**: cần replicate riêng.

> Senior tip: snapshot không thay thế backup; cần test restore.` },
{ id: 'qz-sysadmin-018', topic: 'sysadmin', level: 'senior', q: 'RAID 10 với 4 disk dung lượng mỗi disk 1TB cho dung lượng usable bao nhiêu?', options: ['2TB', '4TB', '1TB', '3TB'], answer: 0, explain: `**Đáp án đúng: 2TB.** RAID 10 mirror+stripe: usable = n/2 = 2TB.

### Vì sao các phương án còn lại sai
- **4TB**: nhầm RAID 0.
- **1TB**: nhầm RAID 1.
- **3TB**: nhầm parity RAID 5-ish.

> Senior tip: RAID không phải backup; vẫn cần backup offsite.` },
{ id: 'qz-sysadmin-019', topic: 'sysadmin', level: 'senior', q: 'Hypervisor type 1 (bare-metal) khác type 2 ở điểm nào?', options: ['Type 1 chạy trực tiếp trên hardware, type 2 chạy trên host OS', 'Type 1 chỉ cho Windows', 'Type 2 nhanh hơn', 'Type 1 không hỗ trợ VM'], answer: 0, explain: `**Đáp án đúng: type 1 bare-metal.** ESXi, Proxmox, Hyper-V là type 1; VMware Workstation là type 2.

### Vì sao các phương án còn lại sai
- **Chỉ Windows**: sai.
- **Type 2 nhanh hơn**: thường type 1 nhanh hơn.
- **Không hỗ trợ VM**: sai.

> Senior tip: production dùng type 1; desktop lab dùng type 2.` },
{ id: 'qz-sysadmin-020', topic: 'sysadmin', level: 'mid', q: 'Zabbix/Prometheus giám sát chủ yếu làm gì?', options: ['Thu thập metric và cảnh báo khi vượt ngưỡng', 'Tăng tốc ứng dụng', 'Backup dữ liệu', 'Cấp chứng chỉ TLS'], answer: 0, explain: `**Đáp án đúng: thu thập metric và alert.** Giám sát giúp phát hiện sớm.

### Vì sao các phương án còn lại sai
- **Tăng tốc**: không.
- **Backup**: tool khác.
- **TLS cert**: CA.

> Senior tip: đặt alert có ý nghĩa, tránh alert fatigue.` },
{ id: 'qz-sysadmin-021', topic: 'sysadmin', level: 'mid', q: 'ITIL 4 service value chain gồm các hoạt động chính nào?', options: ['Plan, Improve, Engage, Design & Transition, Obtain/Build, Deliver & Support', 'Plan, Code, Build, Test, Deploy', 'Initiate, Plan, Execute, Close', 'Discover, Design, Deploy, Operate'], answer: 0, explain: `**Đáp án đúng: các hoạt động ITIL 4 SVC.** Bao phủ vòng đời dịch vụ.

### Vì sao các phương án còn lại sai
- **Plan/Code/Build**: CI/CD.
- **Initiate/Plan/Execute**: PMI.
- **Discover/Design/Deploy**: generic.

> Senior tip: ITIL là framework, không phải quy trình cứng.` },
{ id: 'qz-sysadmin-022', topic: 'sysadmin', level: 'senior', q: 'Chứng chỉ TLS server cần gì để client tin tưởng?', options: ['Chuỗi trust đến CA gốc và hostname khớp SAN', 'Chỉ cần public key', 'Chỉ cần private key', 'Chỉ cần self-signed'], answer: 0, explain: `**Đáp án đúng: trust chain + SAN khớp.** Client verify chain và hostname.

### Vì sao các phương án còn lại sai
- **Chỉ public key**: thiếu trust.
- **Chỉ private key**: không public.
- **Self-signed**: không trust mặc định.

> Senior tip: tự động hóa renew với ACME/Let's Encrypt và monitor expiry.` },
{ id: 'qz-sysadmin-023', topic: 'sysadmin', level: 'senior', q: 'SPF record dùng để làm gì?', options: ['Khai báo IP được phép gửi mail cho domain', 'Mã hóa nội dung email', 'Chặn spam tại client', 'Xác thực người nhận'], answer: 0, explain: `**Đáp án đúng: khai báo sender IP.** SPF giúp receiver verify.

### Vì sao các phương án còn lại sai
- **Mã hóa**: TLS.
- **Chặn client**: filter.
- **Auth người nhận**: không.

> Senior tip: kết hợp DKIM và DMARC để tăng deliverability.` },
{ id: 'qz-sysadmin-024', topic: 'sysadmin', level: 'senior', multi: true, q: 'Chọn 2 cơ chế chống spoofing email (Chọn 2)', options: ['DKIM ký email bằng private key', 'DMARC chính sách xử lý khi SPF/DKIM fail', 'SPF mã hóa body', 'TLS bắt buộc mọi hop', 'Reverse DNS thay thế DKIM'], answer: [0, 1], explain: `**Đáp án đúng: DKIM và DMARC.** DKIM ký nội dung, DMARC quy định xử lý.

### Vì sao các phương án còn lại sai
- **SPF mã hóa body**: SPF không mã hóa.
- **TLS mọi hop**: opportunistic, không chống spoof.
- **rDNS thay thế**: bổ sung, không thay thế.

> Senior tip: bắt đầu DMARC p=none để quan sát trước khi p=reject.` },
{ id: 'qz-sysadmin-025', topic: 'sysadmin', level: 'lead', q: 'Microsoft Entra ID (trước là Azure AD) khác AD on-prem ở điểm nào?', options: ['Entra ID là identity cloud, AD on-prem là directory LDAP/Kerberos trong mạng', 'Entra ID không hỗ trợ SSO', 'AD on-prem là cloud', 'Hai cái giống hệt'], answer: 0, explain: `**Đáp án đúng: Entra ID cloud identity.** AD on-prem là directory truyền thống; Entra Connect đồng bộ.

### Vì sao các phương án còn lại sai
- **Không SSO**: Entra hỗ trợ SSO.
- **AD on-prem cloud**: sai.
- **Giống hệt**: khác kiến trúc.

> Senior tip: hybrid identity phổ biến; hiểu sync và password hash.` },
{ id: 'qz-sysadmin-026', topic: 'sysadmin', level: 'senior', q: 'Entra Connect dùng để làm gì?', options: ['Đồng bộ user/group từ AD on-prem sang Entra ID', 'Thay thế Domain Controller', 'Cấp IP', 'Backup AD'], answer: 0, explain: `**Đáp án đúng: đồng bộ identity.** Entra Connect sync directory.

### Vì sao các phương án còn lại sai
- **Thay thế DC**: không.
- **Cấp IP**: DHCP.
- **Backup**: tool khác.

> Senior tip: lên kế hoạch staging mode khi upgrade.` },
{ id: 'qz-sysadmin-027', topic: 'sysadmin', level: 'mid', q: 'chrony dùng để làm gì trên Linux?', options: ['Đồng bộ thời gian NTP chính xác', 'Quản lý log', 'Mã hóa disk', 'Quản lý user'], answer: 0, explain: `**Đáp án đúng: đồng bộ thời gian.** chrony thay thế ntpd trên nhiều distro.

### Vì sao các phương án còn lại sai
- **Log**: journald/rsyslog.
- **Disk encryption**: LUKS.
- **User**: passwd/PAM.

> Senior tip: thời gian lệch gây lỗi Kerberos/TLS.` },
{ id: 'qz-sysadmin-028', topic: 'sysadmin', level: 'senior', q: 'XFS so với ext4 thường phù hợp workload nào?', options: ['File lớn, filesystem lớn, metadata performance tốt', 'Chỉ USB nhỏ', 'Không hỗ trợ resize', 'Luôn chậm hơn ext4'], answer: 0, explain: `**Đáp án đúng: file lớn/filesystem lớn.** XFS scale tốt.

### Vì sao các phương án còn lại sai
- **Chỉ USB**: sai.
- **Không resize**: XFS hỗ trợ grow.
- **Luôn chậm**: không đúng.

> Senior tip: chọn ext4 cho nhỏ/linh hoạt shrink, XFS cho lớn.` },
{ id: 'qz-sysadmin-029', topic: 'sysadmin', level: 'senior', multi: true, q: 'Chọn 2 điều cần khi harden Windows Server (Chọn 2)', options: ['Bật Windows Firewall và chỉ mở port cần thiết', 'Tắt Windows Defender', 'Cập nhật patch định kỳ', 'Cho phép RDP mọi IP', 'Dùng tài khoản Administrator chung'], answer: [0, 2], explain: `**Đáp án đúng: firewall và patch.** Giảm bề mặt tấn công và lỗ hổng.

### Vì sao các phương án còn lại sai
- **Tắt Defender**: giảm bảo mật.
- **RDP mọi IP**: rủi ro brute force.
- **Account chung**: mất audit trail.

> Senior tip: dùng LAPS/Windows LAPS cho local admin password.` },
{ id: 'qz-sysadmin-030', topic: 'sysadmin', level: 'lead', q: 'Ansible là công cụ gì và hoạt động theo mô hình nào?', options: ['Agentless, push config qua SSH/WinRM', 'Agent-based polling', 'Compile binary', 'Database replication'], answer: 0, explain: `**Đáp án đúng: agentless push.** Ansible dùng SSH/WinRM, không cần agent.

### Vì sao các phương án còn lại sai
- **Agent-based**: Chef/Puppet.
- **Compile binary**: không.
- **DB replication**: không.

> Senior tip: idempotent playbook và inventory động.` },
{ id: 'qz-sysadmin-031', topic: 'sysadmin', level: 'senior', q: 'Proxmox VE là gì?', options: ['Virtualization platform mã nguồn mở dựa KVM/LXC', 'Database engine', 'Firewall', 'CI server'], answer: 0, explain: `**Đáp án đúng: platform ảo hóa mã nguồn mở.** Proxmox dùng KVM cho VM và LXC cho container.

### Vì sao các phương án còn lại sai
- **Database**: không.
- **Firewall**: pfSense.
- **CI**: Jenkins.

> Senior tip: cluster Proxmox cần quorum và storage shared.` },
{ id: 'qz-sysadmin-032', topic: 'sysadmin', level: 'mid', q: 'VMware vSphere 8 thành phần chính gồm?', options: ['ESXi hypervisor và vCenter quản lý', 'Windows Server và AD', 'Docker và Kubernetes', 'Ansible và Terraform'], answer: 0, explain: `**Đáp án đúng: ESXi + vCenter.** ESXi chạy VM, vCenter quản lý tập trung.

### Vì sao các phương án còn lại sai
- **Windows/AD**: khác.
- **Docker/K8s**: container.
- **Ansible/Terraform**: IaC.

> Senior tip: license và hardware compatibility list (HCL).` },
{ id: 'qz-sysadmin-033', topic: 'sysadmin', level: 'senior', q: 'Hyper-V trên Windows Server hỗ trợ tính năng nào?', options: ['Live Migration giữa host', 'Chỉ chạy Linux', 'Không có snapshot', 'Không hỗ trợ VLAN'], answer: 0, explain: `**Đáp án đúng: Live Migration.** Di chuyển VM không downtime.

### Vì sao các phương án còn lại sai
- **Chỉ Linux**: sai, hỗ trợ cả Windows.
- **Không snapshot**: sai, có checkpoint.
- **Không VLAN**: sai, hỗ trợ virtual switch.

> Senior tip: cần shared storage và cluster.` },
{ id: 'qz-sysadmin-034', topic: 'sysadmin', level: 'senior', multi: true, q: 'Chọn 2 lý do dùng monitoring agentless (Chọn 2)', options: ['Giảm overhead cài đặt', 'Dễ quản lý fleet lớn', 'Luôn chi tiết hơn agent', 'Không cần network access', 'Tự động patch OS'], answer: [0, 1], explain: `**Đáp án đúng: giảm overhead và dễ quản lý.** Agentless đơn giản hóa deployment.

### Vì sao các phương án còn lại sai
- **Luôn chi tiết hơn**: agent thường chi tiết hơn.
- **Không cần network**: vẫn cần network.
- **Tự động patch**: không.

> Senior tip: cân bằng agent vs agentless theo nhu cầu metric.` },
{ id: 'qz-sysadmin-035', topic: 'sysadmin', level: 'lead', q: 'ITIL incident vs problem khác nhau thế nào?', options: ['Incident khôi phục service nhanh, problem tìm nguyên nhân gốc', 'Problem khôi phục nhanh, incident tìm root cause', 'Cả hai giống nhau', 'Incident chỉ cho hardware'], answer: 0, explain: `**Đáp án đúng: incident restore, problem root cause.** Incident ưu tiên uptime; problem phòng ngừa tái diễn.

### Vì sao các phương án còn lại sai
- **Hoán đổi**: sai.
- **Giống nhau**: sai.
- **Chỉ hardware**: sai.

> Senior tip: post-incident review và change management.` },
{ id: 'qz-sysadmin-036', topic: 'sysadmin', level: 'senior', q: 'DKIM hoạt động như thế nào?', options: ['Ký email bằng private key, verify bằng DNS public key', 'Mã hóa toàn bộ email', 'Chặn IP spam', 'Xác thực người nhận'], answer: 0, explain: `**Đáp án đúng: ký số email.** DKIM signature verify integrity và origin.

### Vì sao các phương án còn lại sai
- **Mã hóa**: TLS/S/MIME.
- **Chặn IP**: SPF/firewall.
- **Auth người nhận**: không.

> Senior tip: rotate DKIM key định kỳ và monitor selector.` },
{ id: 'qz-sysadmin-037', topic: 'sysadmin', level: 'mid', q: 'DMARC policy p=reject làm gì?', options: ['Yêu cầu receiver từ chối mail fail SPF/DKIM', 'Mã hóa mail', 'Chuyển mail vào spam', 'Xóa mailbox'], answer: 0, explain: `**Đáp án đúng: reject mail fail auth.** DMARC p=reject bảo vệ domain.

### Vì sao các phương án còn lại sai
- **Mã hóa**: không.
- **Spam**: đó là quarantine.
- **Xóa mailbox**: không.

> Senior tip: rollout p=none → quarantine → reject.` },
{ id: 'qz-sysadmin-038', topic: 'sysadmin', level: 'senior', q: 'Reverse DNS (PTR) quan trọng cho mail server vì sao?', options: ['Receiver kiểm tra IP có PTR khớp hostname gửi', 'Mã hóa TLS', 'Tăng tốc gửi', 'Chặn virus'], answer: 0, explain: `**Đáp án đúng: PTR khớp hostname.** Nhiều receiver reject nếu không có PTR.

### Vì sao các phương án còn lại sai
- **TLS**: chứng chỉ.
- **Tốc độ**: không.
- **Virus**: antivirus.

> Senior tip: đặt PTR và forward DNS khớp nhau (FCrDNS).` },
{ id: 'qz-sysadmin-039', topic: 'sysadmin', level: 'lead', multi: true, q: 'Chọn 2 practice tốt cho backup production (Chọn 2)', options: ['Test restore định kỳ', 'Lưu backup cùng server production', 'Mã hóa và offsite backup', 'Chỉ backup database', 'Không version hóa backup'], answer: [0, 2], explain: `**Đáp án đúng: test restore và mã hóa+offsite.** Đảm bảo recoverable và an toàn.

### Vì sao các phương án còn lại sai
- **Cùng server**: mất cùng lúc.
- **Chỉ DB**: thiếu OS/config.
- **Không version**: khó rollback.

> Senior tip: measure RTO thực tế bằng drill.` },
{ id: 'qz-sysadmin-040', topic: 'sysadmin', level: 'senior', q: 'syslog/journald trên Linux dùng để làm gì?', options: ['Thu thập và lưu log hệ thống/ứng dụng', 'Quản lý user', 'Cấp IP', 'Backup'], answer: 0, explain: `**Đáp án đúng: thu thập log.** journald lưu log có cấu trúc; rsyslog chuyển tiếp.

### Vì sao các phương án còn lại sai
- **User**: passwd.
- **IP**: DHCP.
- **Backup**: tool khác.

> Senior tip: centralize log (ELK/Loki) để điều tra sự cố.` }
);
