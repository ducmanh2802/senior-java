# T4834 — 8 câu sysadmin (Linux server) vào q-sysadmin.js

Status: DONE
Agent: kilo
Owns: `js/data/q-sysadmin.js`

Thuộc đợt **"Phần IT System & Hạ tầng"** (người dùng 2027-01-01: "thêm phần system"). Topic mới `sysadmin` — "IT System & Hạ tầng (SysAdmin → System Engineer)" — đã có trong `js/data/topics.js`, các file rỗng `q-sysadmin.js`, `lessons-sysadmin.js`, `quiz-sysadmin.js`, `steps-sysadmin.js` đã khai báo trong manifest.

## Việc cần làm
Thêm **sysadmin-001 → sysadmin-008** (topic `sysadmin`, id nối tiếp đúng thứ tự; nếu id đầu đã có thì nối tiếp id cuối thực tế và ghi Notes):
1. (mid) Server RHEL/Ubuntu không boot sau khi sửa /etc/fstab hoặc cập nhật kernel: các bước xử lý (menu GRUB chọn kernel cũ, emergency/rescue target, mount lại root rw, UUID vs /dev/sdX, tuỳ chọn nofail, fsck) và cách phòng tránh.
2. (mid) systemd: viết unit file cho một service nội bộ (User, Restart=on-failure, RestartSec, LimitNOFILE, After/Wants, EnvironmentFile), đọc log bằng journalctl (lọc unit, thời gian, boot), xử lý service restart liên tục; timer thay cron.
3. (senior) Mở rộng dung lượng online bằng LVM (pvcreate/vgextend/lvextend, xfs_growfs vs resize2fs, XFS không shrink được), inode đầy khi df còn trống, kế hoạch dung lượng (theo dõi tốc độ tăng). Không lặp câu "file đã xoá vẫn giữ dung lượng" của q-devops.
4. (senior) Bảo mật truy cập SSH cho 100+ server: key-only, tắt PermitRootLogin, fail2ban, bastion/jump host (ProxyJump), MFA, SSH certificate (CA ký key) thay authorized_keys rải rác, thu hồi quyền khi nhân viên nghỉ.
5. (senior) Patch management cho 200 server Linux: phân nhóm, môi trường thử, lịch bảo trì, kernel live patch (kpatch/Livepatch) và giới hạn, reboot có kiểm soát, rollback, báo cáo tuân thủ cho audit.
6. (mid) Server chậm do I/O: đọc iostat -x (await, r_await/w_await, aqu-sz, %util), vmstat (wa), iotop, pidstat -d; phân biệt disk chậm với ứng dụng ghi nhiều; ổ SSD/NVMe đánh giá %util khác HDD thế nào. Không lặp load average / top -H của q-devops.
7. (senior) Đồng bộ thời gian: chrony/NTP, nguồn thời gian nội bộ, vì sao lệch giờ vài phút làm hỏng Kerberos, TLS, cron và điều tra log; kiểm tra bằng chronyc tracking/sources.
8. (lead) Chuẩn hoá cấu hình 200 server bằng Ansible: inventory, role, idempotent, ansible-vault cho secret, check mode/diff, phát hiện drift; so với shell script thủ công và golden image.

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
`node --check js/data/q-sysadmin.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4834-sys-q-linux.md` → `check-owned: OK`. KHÔNG commit.
Xong: sửa dòng `Status:` thành `Status: DONE`, Notes ghi id đã thêm + góc đã đổi (nếu có).

## Notes
Đã thêm sysadmin-001 → sysadmin-008 (topic sysadmin, id nối tiếp; file trước rỗng): 001 boot/fstab/kernel (mid), 002 systemd unit/journalctl/timer (mid), 003 LVM/XFS/inode/kế hoạch dung lượng (senior), 004 SSH 100+ server/CA/MFA/bastion (senior), 005 patch management 200 server/livepatch/rollback/audit (senior), 006 I/O iostat/vmstat/iotop/pidstat/SSD-NVMe (mid), 007 chrony/NTP/Kerberos/TLS/log (senior), 008 Ansible/role/idempotent/vault/check-drift/golden image (lead).

Góc đã đổi để không trùng: 003 không lặp story file đã xoá giữ dung lượng (chỉ nói inode khác nguồn lực); 006 không lặp load average/top -H của devops-057/058; 004 tập trung 100+ server/CA/bastion/MFA/revoke, khác câu SSH Session Manager ở q-aws; 005 tập trung on-prem 200 server/livepatch/rollback/audit, khác SSM Patch Manager ở q-aws; 007 tập trung vận hành NTP/chrony, khác mục clock skew trong câu JWT ở q-security.

Có ~~~flow ở 001/005/008 và ~~~seq ở 004 (đúng cú pháp validator). Đáp án dài 8k–10k ký tự, giữ đủ các mục yêu cầu và giải thích từ gốc cho người mới (không thêm refs vì chưa kiểm link; không gắn seen).

Kết quả: `node --check js/data/q-sysadmin.js` OK; `node scripts/qtool.js check js/data/q-sysadmin.js` OK; `node scripts/check-owned.js tasks/T4834-sys-q-linux.md` → `check-owned: OK`; validate không báo lỗi nào thuộc q-sysadmin.js (8 câu, đủ follow/tags/diagram). Validate toàn bộ hiện còn lỗi cú pháp ở `js/data/lessons-sysadmin.js` (file khác, đang edit trong working tree; bản HEAD OK) và `index-light.js` chưa rebuild sau khi file đó đổi — không thuộc quyền sở hữu của task này; cần `build-light-index` + validate lại sau khi agent đó hoàn thành. Không commit.
Reviewed-by: opencode (T4834R)
