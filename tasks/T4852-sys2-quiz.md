# T4852 — 40 câu trắc nghiệm sysadmin đợt 2 vào quiz-sysadmin.js

Status: TODO
Agent: kilo
Owns: `js/data/quiz-sysadmin.js`

Thuộc **đợt 2 của phần "IT System & Hạ tầng"** (topic `sysadmin`; đợt 1 T4834–T4847 đã xong: 48 câu sysadmin-001..048, 12 bài lesson-sysadmin-001..012, 40 câu trắc nghiệm, 24 step). Đọc danh sách câu/bài đã có trước khi viết: `node scripts/qtool.js list js/data/q-sysadmin.js` và `node scripts/qtool.js list js/data/lessons-sysadmin.js`.

## Việc cần làm
Thêm **qz-sysadmin-041 → qz-sysadmin-080** (nối tiếp id cuối thực tế; topic `sysadmin`) theo AGENTS.md mục 4 (QUIZ). Đọc 40 câu đã có trước (`node scripts/qtool.js list js/data/quiz-sysadmin.js`) để không trùng. Phủ đều: ảo hoá (overcommit, snapshot, HA), container vs VM, Kubernetes vận hành (drain, etcd, cert kubeadm), Windows Server (Event ID, PerfMon, GPO, PowerShell), cloud cho SysAdmin (VPC/subnet, Security Group vs NACL, shared responsibility), ITIL 4 (incident/problem/change), Wi-Fi doanh nghiệp (802.1X, kênh), logging tập trung, Intune/MDM, vòng đời OS (EOL). Khoảng 8 câu `multi: true` "(Chọn 2)". Có `level` (25% mid, 55% senior, 20% lead; gợi ý bằng `node scripts/tag-quiz-level.js --file js/data/quiz-sysadmin.js`). Đáp án đúng rải đều 4 vị trí. `explain` giải thích vì sao đúng **và vì sao từng phương án sai**. Câu tính toán phải tự tính lại cho khớp.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan). Người đọc: người làm **IT System / SysAdmin 1–3 năm** chuẩn bị phỏng vấn lên **System Engineer / Infrastructure / Cloud** (ngân hàng, doanh nghiệp, công ty phần mềm ở Việt Nam), và dev Java muốn hiểu hạ tầng. Giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ.** Thuật ngữ kỹ thuật giữ tiếng Anh.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau.
- Không backtick, không `${` trong nội dung template literal. Lệnh shell đặt trong ~~~bash; PowerShell, cấu hình, output đặt trong ~~~text (validator chưa có lang powershell).
- **Kiến thức phải ĐÚNG và hiện hành**: RHEL 9 / Ubuntu 22.04–24.04, systemd, chrony, LVM, XFS/ext4; Windows Server 2019/2022/2025, Active Directory, Group Policy, **Microsoft Entra ID** (tên mới của Azure AD), Entra Connect; VMware vSphere 8, Proxmox VE 8, Hyper-V; Zabbix 7, Prometheus; Ansible; ITIL 4. Không bịa lệnh, flag, event ID, tên sản phẩm. Không chắc thì viết ở mức nguyên lý.
- Công ty trong ví dụ là **HƯ CẤU**; không gắn `seen`.
- **Không trùng nội dung đã có**: đọc tiêu đề câu hỏi trong `q-devops.js` (Linux troubleshooting, disk đầy, load average, TIME_WAIT, OOM, runbook, quyền Linux, bash), `q-osnet.js` (TCP/IP, DNS cho app, TLS, CIDR), `q-security.js`, `q-aws.js` trước khi viết (`node scripts/qtool.js list js/data/q-devops.js` nếu có). Ý nào đã có thì chọn góc vận hành/hạ tầng gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-sysadmin.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4852-sys2-quiz.md` → `check-owned: OK`. KHÔNG commit. Xong: `Status: DONE`, Notes ghi số câu theo mảng và phân bố đáp án.

## Notes
