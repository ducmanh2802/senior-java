# T4847 — Màn chơi thật cho 12 bài sysadmin vào steps-sysadmin.js

Status: DONE
Agent: kilo
Owns: `js/data/steps-sysadmin.js`
After: T4843

Thuộc đợt **"Phần IT System & Hạ tầng"** (người dùng 2027-01-01: "thêm phần system"). Topic mới `sysadmin` — "IT System & Hạ tầng (SysAdmin → System Engineer)" — đã có trong `js/data/topics.js`, các file rỗng `q-sysadmin.js`, `lessons-sysadmin.js`, `quiz-sysadmin.js`, `steps-sysadmin.js` đã khai báo trong manifest.

## Việc cần làm
Viết step (AGENTS.md mục 19) cho **lesson-sysadmin-001 → 012** (kiểm id thật): mỗi bài 2–5 step cho các mục `###` chưa có câu kiểm tra khớp, đủ 4 type trong cả task; id `step-sysadmin-001` trở đi, tăng dần. `heading` chép **nguyên văn** tiêu đề `###` (bỏ `### `). Với track này `code` có thể là lệnh bash, cấu hình (sshd_config, fstab, zone DNS, rule firewall) hoặc Java — đúng cú pháp thật. predict: đoán output lệnh / kết quả tính (subnet, RAID, quyền từ umask) và tự tính lại; tapline: chỉ ra dòng cấu hình sai (không trỏ vào dòng trống); blank: điền lệnh/tham số; order: các bước quy trình (không có hai dòng giống nhau). Đáp án predict rải đều 4 vị trí.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan). Người đọc: người làm **IT System / SysAdmin 1–3 năm** chuẩn bị phỏng vấn lên **System Engineer / Infrastructure / Cloud** (ngân hàng, doanh nghiệp, công ty phần mềm ở Việt Nam), và dev Java muốn hiểu hạ tầng. Giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ.** Thuật ngữ kỹ thuật giữ tiếng Anh.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau.
- Không backtick, không `${` trong nội dung template literal. Lệnh shell đặt trong ~~~bash; PowerShell, cấu hình, output đặt trong ~~~text (validator chưa có lang powershell).
- **Kiến thức phải ĐÚNG và hiện hành**: RHEL 9 / Ubuntu 22.04–24.04, systemd, chrony, LVM, XFS/ext4; Windows Server 2019/2022/2025, Active Directory, Group Policy, **Microsoft Entra ID** (tên mới của Azure AD), Entra Connect; VMware vSphere 8, Proxmox VE 8, Hyper-V; Zabbix 7, Prometheus; Ansible; ITIL 4. Không bịa lệnh, flag, event ID, tên sản phẩm. Không chắc thì viết ở mức nguyên lý.
- Công ty trong ví dụ là **HƯ CẤU**; không gắn `seen`.
- **Không trùng nội dung đã có**: đọc tiêu đề câu hỏi trong `q-devops.js` (Linux troubleshooting, disk đầy, load average, TIME_WAIT, OOM, runbook, quyền Linux, bash), `q-osnet.js` (TCP/IP, DNS cho app, TLS, CIDR), `q-security.js`, `q-aws.js` trước khi viết (`node scripts/qtool.js list js/data/q-devops.js` nếu có). Ý nào đã có thì chọn góc vận hành/hạ tầng gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/steps-sysadmin.js`; `node scripts/check-steps.js` (0 lỗi, không cảnh báo mồ côi); `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4847-sys-steps.md` → `check-owned: OK`. KHÔNG commit. Xong: `Status: DONE`, Notes ghi số step theo bài/type.

## Notes
Reviewed-by: verify-only (code/UI task)
