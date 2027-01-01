# T4849 — 8 câu sysadmin (cloud, quy trình, tài sản, kiểm toán) vào q-sysadmin.js

Status: TODO
Agent: kilo
Owns: `js/data/q-sysadmin.js`
After: T4848

Thuộc **đợt 2 của phần "IT System & Hạ tầng"** (topic `sysadmin`; đợt 1 T4834–T4847 đã xong: 48 câu sysadmin-001..048, 12 bài lesson-sysadmin-001..012, 40 câu trắc nghiệm, 24 step). Đọc danh sách câu/bài đã có trước khi viết: `node scripts/qtool.js list js/data/q-sysadmin.js` và `node scripts/qtool.js list js/data/lessons-sysadmin.js`.

## Việc cần làm
Thêm **sysadmin-057 → sysadmin-064** (topic `sysadmin`, id nối tiếp đúng thứ tự; nếu id đầu đã có thì nối tiếp id cuối thực tế và ghi Notes):
1. (senior) Đưa hạ tầng on-prem lên cloud (AWS hoặc Azure): đánh giá theo 6R (rehost, replatform…), landing zone, kết nối hybrid (Site-to-Site VPN, AWS Direct Connect / Azure ExpressRoute), chuyển dữ liệu, kế hoạch cutover và rollback, rủi ro chi phí phát sinh (egress, VM chạy 24/7).
2. (mid) Ánh xạ khái niệm on-prem sang cloud cho SysAdmin: VLAN → VPC/VNet + subnet, firewall → Security Group / NSG + NACL, SAN → EBS / Managed Disk, backup → snapshot / AWS Backup / Azure Backup, AD → Entra ID / AWS Managed Microsoft AD; mô hình shared responsibility. Đọc q-aws.js trước để không trùng.
3. (senior) Problem management và RCA: phân biệt incident vs problem vs known error (ITIL 4), 5 Whys / fishbone, theo dõi action item tới khi xong, đo tái diễn; viết post-incident review không đổ lỗi. Không lặp sysadmin-035 (xử lý incident) và sysadmin-036 (change control).
4. (senior) Quản lý tài sản và vòng đời hệ điều hành: CMDB / asset inventory tự động, license phần mềm, hệ điều hành hết hỗ trợ (Windows Server 2012/2012 R2 hết extended support 10/2023, CentOS 7 EOL 30/6/2024, RHEL 7 hết maintenance 30/6/2024), kế hoạch nâng cấp hoặc cô lập, ESU; rủi ro audit.
5. (mid) Wi-Fi doanh nghiệp chập chờn: quy hoạch kênh 2.4/5/6 GHz, nhiễu đồng kênh, công suất phát, roaming (802.11k/v/r), xác thực 802.1X + RADIUS (NPS), WPA3-Enterprise, đo bằng site survey. Góc xử lý sự cố, không lặp thiết kế mạng của sysadmin-015.
6. (senior) Logging tập trung cho hạ tầng: rsyslog/syslog-ng, Windows Event Forwarding, Graylog / ELK / Loki, chuẩn hoá thời gian (NTP), retention theo yêu cầu audit, chống sửa/xoá log (gửi ra ngoài host, WORM), chi phí lưu trữ. Không lặp giám sát metric của sysadmin-033.
7. (senior) Quản lý thiết bị người dùng bằng Microsoft Intune (MDM): Windows Autopilot, compliance policy + Conditional Access, BitLocker và lưu recovery key, BYOD với app protection policy, xoá dữ liệu khi mất máy; so với GPO truyền thống.
8. (lead) Chuẩn bị kiểm toán an toàn hệ thống thông tin cho ngân hàng Việt Nam (Thông tư 09/2020/TT-NHNN): phân loại cấp độ hệ thống, yêu cầu về log, backup, kiểm thử DR, phân quyền, quản lý thay đổi; cách chuẩn bị bằng chứng. Chỉ viết ở mức nguyên lý, KHÔNG bịa số điều khoản hay con số.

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
`node --check js/data/q-sysadmin.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4849-sys2-q-cloud-process.md` → `check-owned: OK`. KHÔNG commit.
Xong: sửa dòng `Status:` thành `Status: DONE`, Notes ghi id đã thêm + góc đã đổi (nếu có).

## Notes
