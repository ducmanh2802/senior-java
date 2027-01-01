# T4844 — 40 câu trắc nghiệm sysadmin vào quiz-sysadmin.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-sysadmin.js`

Thuộc đợt **"Phần IT System & Hạ tầng"** (người dùng 2027-01-01: "thêm phần system"). Topic mới `sysadmin` — "IT System & Hạ tầng (SysAdmin → System Engineer)" — đã có trong `js/data/topics.js`, các file rỗng `q-sysadmin.js`, `lessons-sysadmin.js`, `quiz-sysadmin.js`, `steps-sysadmin.js` đã khai báo trong manifest.

## Việc cần làm
Thêm **qz-sysadmin-001 → qz-sysadmin-040** (topic `sysadmin`) theo AGENTS.md mục 4 (QUIZ): phủ đều Linux server (systemd, LVM, quyền, SSH), mạng (subnet/CIDR, VLAN, DHCP, DNS, firewall/NAT, VPN), Windows/AD (FSMO, GPO, Kerberos, lockout), backup/DR (3-2-1, RPO/RTO, snapshot, RAID), ảo hoá/storage, giám sát/ITIL, chứng chỉ, email SPF/DKIM/DMARC. Khoảng 8 câu `multi: true` "(Chọn 2)". Có `level` (25% mid, 55% senior, 20% lead; gợi ý bằng `node scripts/tag-quiz-level.js --file js/data/quiz-sysadmin.js`). Đáp án đúng rải đều 4 vị trí. `explain` giải thích vì sao đúng **và vì sao từng phương án sai**. Câu tính toán (subnet, RAID, RPO) phải tự tính lại cho khớp.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan). Người đọc: người làm **IT System / SysAdmin 1–3 năm** chuẩn bị phỏng vấn lên **System Engineer / Infrastructure / Cloud** (ngân hàng, doanh nghiệp, công ty phần mềm ở Việt Nam), và dev Java muốn hiểu hạ tầng. Giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ.** Thuật ngữ kỹ thuật giữ tiếng Anh.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau.
- Không backtick, không `${` trong nội dung template literal. Lệnh shell đặt trong ~~~bash; PowerShell, cấu hình, output đặt trong ~~~text (validator chưa có lang powershell).
- **Kiến thức phải ĐÚNG và hiện hành**: RHEL 9 / Ubuntu 22.04–24.04, systemd, chrony, LVM, XFS/ext4; Windows Server 2019/2022/2025, Active Directory, Group Policy, **Microsoft Entra ID** (tên mới của Azure AD), Entra Connect; VMware vSphere 8, Proxmox VE 8, Hyper-V; Zabbix 7, Prometheus; Ansible; ITIL 4. Không bịa lệnh, flag, event ID, tên sản phẩm. Không chắc thì viết ở mức nguyên lý.
- Công ty trong ví dụ là **HƯ CẤU**; không gắn `seen`.
- **Không trùng nội dung đã có**: đọc tiêu đề câu hỏi trong `q-devops.js` (Linux troubleshooting, disk đầy, load average, TIME_WAIT, OOM, runbook, quyền Linux, bash), `q-osnet.js` (TCP/IP, DNS cho app, TLS, CIDR), `q-security.js`, `q-aws.js` trước khi viết (`node scripts/qtool.js list js/data/q-devops.js` nếu có). Ý nào đã có thì chọn góc vận hành/hạ tầng gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-sysadmin.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4844-sys-quiz.md` → `check-owned: OK`. KHÔNG commit. Xong: `Status: DONE`, Notes ghi số câu theo mảng và phân bố đáp án.

## Notes
40 quiz entries qz-sysadmin-001..040; 8 multi (Chọn 2): 004,024,029,034,039. Answer positions spread. Validate OK.
Reviewed-by: opencode (T4844R)
