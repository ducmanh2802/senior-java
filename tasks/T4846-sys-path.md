# T4846 — Chặng "IT System & Hạ tầng" trong window.PATH (path.js)

Status: DONE
Agent: kilo
Owns: `js/data/path.js`
After: T4843

Thuộc đợt **"Phần IT System & Hạ tầng"** (người dùng 2027-01-01: "thêm phần system"). Topic mới `sysadmin` — "IT System & Hạ tầng (SysAdmin → System Engineer)" — đã có trong `js/data/topics.js`, các file rỗng `q-sysadmin.js`, `lessons-sysadmin.js`, `quiz-sysadmin.js`, `steps-sysadmin.js` đã khai báo trong manifest.

## Việc cần làm
Sau T4840–T4843, track sysadmin có 12 bài (kiểm id thật trong `js/data/lessons-sysadmin.js`). Đọc phần đầu `js/data/path.js` (schema Stage) và phần `// ---- path` trong `scripts/validate.js`, rồi thêm **2 chặng** mới (id tiếp sau id lớn nhất hiện có): (1) "IT System nền tảng: mạng, DNS, quyền, backup" — lesson-sysadmin-001..006; (2) "Vận hành hạ tầng: firewall, log, giám sát, AD, chứng chỉ, lịch job" — lesson-sysadmin-007..012. Đặt sau các chặng hiện có, `requires` chặng trước hợp lý (chặng 2 requires chặng 1; chặng 1 requires một chặng nền tảng OS/mạng nếu có, đọc file để chọn). Mỗi bài chỉ xuất hiện một lần trong PATH.
- `questions` 4–8 id câu chốt chặng có thật trong `q-sysadmin.js` (bài nào chưa có câu thì dùng câu có thật gần nhất trong q-osnet/q-devops); `quizTopics: ['sysadmin']`.
- `reads` 2–4 mỗi chặng: tài liệu/khoá học thật, link https chắc chắn tồn tại (ví dụ Red Hat docs, Microsoft Learn về AD DS / Windows Server, Ubuntu Server docs, Cisco Networking Academy, Professor Messer Network+ / Linux+ nếu chắc link); kiểm bằng `node scripts/check-path-media.js`.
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
`node --check js/data/path.js`; `node scripts/check-path-media.js` không lỗi; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4846-sys-path.md` → `check-owned: OK`. KHÔNG commit. Xong: `Status: DONE`, Notes ghi bảng chặng → bài.

## Notes
Reviewed-by: opencode (T4846R)
