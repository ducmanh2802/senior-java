# T4853 — Màn chơi thật cho lesson-sysadmin-013..018 vào steps-sysadmin.js

Status: TODO
Agent: kilo
Owns: `js/data/steps-sysadmin.js`
After: T4851

Thuộc **đợt 2 của phần "IT System & Hạ tầng"** (topic `sysadmin`; đợt 1 T4834–T4847 đã xong: 48 câu sysadmin-001..048, 12 bài lesson-sysadmin-001..012, 40 câu trắc nghiệm, 24 step). Đọc danh sách câu/bài đã có trước khi viết: `node scripts/qtool.js list js/data/q-sysadmin.js` và `node scripts/qtool.js list js/data/lessons-sysadmin.js`.

## Việc cần làm
Viết step (AGENTS.md mục 19) cho **lesson-sysadmin-013 → 018** (kiểm id thật; bài do T4850–T4851 viết): mỗi bài **2–4 step** (tổng ≥ 14) cho các mục `###` chưa có câu kiểm tra khớp, đủ 4 type trong cả task; id nối tiếp id lớn nhất trong `steps-sysadmin.js`, tăng dần. `heading` chép **nguyên văn** tiêu đề `###` (bỏ `### `). `code` có thể là lệnh bash, cấu hình hoặc Java — đúng cú pháp thật. predict: đoán kết quả tính (dự báo ngày đầy, IP DHCP được cấp, backend được chọn, ticket còn hạn) và tự tính lại; tapline: dòng cấu hình/code sai (không trỏ vào dòng trống); blank: điền lệnh/tham số; order: các bước quy trình (không có hai dòng giống nhau). Đáp án predict rải đều 4 vị trí. Chỉ THÊM, không sửa step đã có.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan). Người đọc: người làm **IT System / SysAdmin 1–3 năm** chuẩn bị phỏng vấn lên **System Engineer / Infrastructure / Cloud** (ngân hàng, doanh nghiệp, công ty phần mềm ở Việt Nam), và dev Java muốn hiểu hạ tầng. Giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ.** Thuật ngữ kỹ thuật giữ tiếng Anh.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau.
- Không backtick, không `${` trong nội dung template literal. Lệnh shell đặt trong ~~~bash; PowerShell, cấu hình, output đặt trong ~~~text (validator chưa có lang powershell).
- **Kiến thức phải ĐÚNG và hiện hành**: RHEL 9 / Ubuntu 22.04–24.04, systemd, chrony, LVM, XFS/ext4; Windows Server 2019/2022/2025, Active Directory, Group Policy, **Microsoft Entra ID** (tên mới của Azure AD), Entra Connect; VMware vSphere 8, Proxmox VE 8, Hyper-V; Zabbix 7, Prometheus; Ansible; ITIL 4. Không bịa lệnh, flag, event ID, tên sản phẩm. Không chắc thì viết ở mức nguyên lý.
- Công ty trong ví dụ là **HƯ CẤU**; không gắn `seen`.
- **Không trùng nội dung đã có**: đọc tiêu đề câu hỏi trong `q-devops.js` (Linux troubleshooting, disk đầy, load average, TIME_WAIT, OOM, runbook, quyền Linux, bash), `q-osnet.js` (TCP/IP, DNS cho app, TLS, CIDR), `q-security.js`, `q-aws.js` trước khi viết (`node scripts/qtool.js list js/data/q-devops.js` nếu có). Ý nào đã có thì chọn góc vận hành/hạ tầng gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/steps-sysadmin.js`; `node scripts/check-steps.js` (0 lỗi, không cảnh báo mồ côi); mỗi bài 013–018 có ≥ 2 step (`node -e "global.window={};require('./js/data/steps-sysadmin.js');const c={};for(const s of window.LESSON_STEPS)c[s.lesson]=(c[s.lesson]||0)+1;console.log(c)"`); `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4853-sys2-steps.md` → `check-owned: OK`. KHÔNG commit. Xong: `Status: DONE`, Notes ghi số step theo bài/type.

## Notes
