# T4835 — 8 câu sysadmin (mạng) vào q-sysadmin.js

Status: DONE
Agent: kilo
Owns: `js/data/q-sysadmin.js`
After: T4834

Thuộc đợt **"Phần IT System & Hạ tầng"** (người dùng 2027-01-01: "thêm phần system"). Topic mới `sysadmin` — "IT System & Hạ tầng (SysAdmin → System Engineer)" — đã có trong `js/data/topics.js`, các file rỗng `q-sysadmin.js`, `lessons-sysadmin.js`, `quiz-sysadmin.js`, `steps-sysadmin.js` đã khai báo trong manifest.

## Việc cần làm
Thêm **sysadmin-009 → sysadmin-016** (topic `sysadmin`, id nối tiếp đúng thứ tự; nếu id đầu đã có thì nối tiếp id cuối thực tế và ghi Notes):
1. (mid) Người dùng báo "không vào được mạng/website": quy trình loại trừ từng tầng (link, IP/DHCP, gateway, DNS, firewall, proxy) với lệnh ip a/ip r, ping, traceroute/tracert, nslookup/dig, curl -v; cái gì hỏi người dùng trước.
2. (mid) DHCP: quá trình DORA, scope, lease time, reservation, DHCP relay (ip helper-address) khi khác VLAN, hết IP trong scope, rogue DHCP và DHCP snooping.
3. (senior) VLAN và trunk 802.1Q: tách mạng nhân viên/khách/server/camera, inter-VLAN routing (router-on-a-stick vs L3 switch), native VLAN mismatch, VLAN hopping và cách phòng.
4. (senior) DNS nội bộ: zone, bản ghi A/AAAA/CNAME/MX/PTR/SRV, TTL khi migrate server (hạ TTL trước), split-horizon DNS, lỗi sau đổi IP (cache client/resolver), DNS tích hợp AD. Không lặp góc DNS cho app Java của q-osnet/q-devops.
5. (senior) Firewall và NAT: stateful vs stateless, thứ tự rule first-match, SNAT/DNAT/port forwarding, default deny, rule bị che (shadowed), quy trình review và dọn rule thừa, ghi log rule.
6. (senior) VPN: site-to-site IPsec (IKEv2, phase 1/phase 2, lỗi không khớp proposal/subnet), remote-access (SSL VPN, WireGuard), split tunneling vs full tunnel, MFA, theo dõi tunnel down.
7. (lead) Thiết kế mạng cho văn phòng 200 người + phòng server nhỏ: core/access switch, VLAN, Wi-Fi doanh nghiệp WPA2/WPA3-Enterprise 802.1X + RADIUS, 2 ISP failover, firewall, sơ đồ ~~~flow, ngân sách và điểm lỗi đơn.
8. (senior) Cân bằng tải và HA cho dịch vụ nội bộ: L4 vs L7, HAProxy + keepalived (VRRP, virtual IP), health check, sticky session, split-brain và cách tránh.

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
`node --check js/data/q-sysadmin.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4835-sys-q-network.md` → `check-owned: OK`. KHÔNG commit.
Xong: sửa dòng `Status:` thành `Status: DONE`, Notes ghi id đã thêm + góc đã đổi (nếu có).

## Notes
Đã thêm sysadmin-009 → sysadmin-016 (network troubleshooting, DHCP, VLAN, DNS nội bộ, firewall/NAT, VPN, office network design, load balancing/HA). validate OK, check-owned OK.
Reviewed-by: opencode (T4835R)
