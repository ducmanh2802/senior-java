# T4854 — Chặng 3 "Hạ tầng nâng cao" của sysadmin trong window.PATH (path.js)

Status: TODO
Agent: kilo
Owns: `js/data/path.js`
After: T4851

Thuộc **đợt 2 của phần "IT System & Hạ tầng"** (topic `sysadmin`; đợt 1 T4834–T4847 đã xong: 48 câu sysadmin-001..048, 12 bài lesson-sysadmin-001..012, 40 câu trắc nghiệm, 24 step). Đọc danh sách câu/bài đã có trước khi viết: `node scripts/qtool.js list js/data/q-sysadmin.js` và `node scripts/qtool.js list js/data/lessons-sysadmin.js`.

## Việc cần làm
T4846 đã thêm 2 chặng sysadmin (lesson-sysadmin-001..012). Sau T4850–T4851, thêm **1 chặng** mới ngay sau 2 chặng đó: "Hạ tầng nâng cao: capacity, switch, DHCP, load balancer, Kerberos, patch ring" — lesson-sysadmin-013..018 (kiểm id thật), `requires` chặng sysadmin thứ 2. Đọc phần đầu `js/data/path.js` (schema Stage) và phần `// ---- path` trong `scripts/validate.js`. Mỗi bài chỉ xuất hiện một lần trong PATH.
- `questions` 4–8 id câu chốt chặng có thật trong `q-sysadmin.js` (ưu tiên sysadmin-049..064 nếu đã có); `quizTopics: ['sysadmin']`.
- `reads` 2–4: tài liệu thật, link https chắc chắn tồn tại (Microsoft Learn về Kerberos/AD DS, Red Hat docs, HAProxy docs, kubernetes.io…); kiểm bằng `node scripts/check-path-media.js`.
- `goal` tiếng Việt có dấu, nói rõ học xong làm được gì.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan). Người đọc: người làm **IT System / SysAdmin 1–3 năm** chuẩn bị phỏng vấn lên **System Engineer / Infrastructure / Cloud** (ngân hàng, doanh nghiệp, công ty phần mềm ở Việt Nam), và dev Java muốn hiểu hạ tầng. Giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ.** Thuật ngữ kỹ thuật giữ tiếng Anh.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau.
- Không backtick, không `${` trong nội dung template literal. Lệnh shell đặt trong ~~~bash; PowerShell, cấu hình, output đặt trong ~~~text (validator chưa có lang powershell).
- **Kiến thức phải ĐÚNG và hiện hành**: RHEL 9 / Ubuntu 22.04–24.04, systemd, chrony, LVM, XFS/ext4; Windows Server 2019/2022/2025, Active Directory, Group Policy, **Microsoft Entra ID** (tên mới của Azure AD), Entra Connect; VMware vSphere 8, Proxmox VE 8, Hyper-V; Zabbix 7, Prometheus; Ansible; ITIL 4. Không bịa lệnh, flag, event ID, tên sản phẩm. Không chắc thì viết ở mức nguyên lý.
- Công ty trong ví dụ là **HƯ CẤU**; không gắn `seen`.
- **Không trùng nội dung đã có**: đọc tiêu đề câu hỏi trong `q-devops.js` (Linux troubleshooting, disk đầy, load average, TIME_WAIT, OOM, runbook, quyền Linux, bash), `q-osnet.js` (TCP/IP, DNS cho app, TLS, CIDR), `q-security.js`, `q-aws.js` trước khi viết (`node scripts/qtool.js list js/data/q-devops.js` nếu có). Ý nào đã có thì chọn góc vận hành/hạ tầng gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/path.js`; `node scripts/check-path-media.js` không lỗi; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4854-sys2-path.md` → `check-owned: OK`. KHÔNG commit. Xong: `Status: DONE`, Notes ghi chặng → bài.

## Notes
