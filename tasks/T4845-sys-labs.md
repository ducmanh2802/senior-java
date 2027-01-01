# T4845 — 3 debug lab sự cố hạ tầng (category incident) vào labs-incident.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-incident.js`

Thuộc đợt **"Phần IT System & Hạ tầng"** (người dùng 2027-01-01: "thêm phần system"). Topic mới `sysadmin` — "IT System & Hạ tầng (SysAdmin → System Engineer)" — đã có trong `js/data/topics.js`, các file rỗng `q-sysadmin.js`, `lessons-sysadmin.js`, `quiz-sysadmin.js`, `steps-sysadmin.js` đã khai báo trong manifest.

## Việc cần làm
Thêm **3 lab** `category: 'incident'` (id `lab-incident-NNN` nối tiếp id cuối thực tế) theo AGENTS.md mục 10, artifact giống THẬT và tự nhất quán (hostname, IP, timestamp, event ID khớp nhau và khớp `answer`):
1. (mid) **Sau khi chuyển file server sang máy mới, một nửa nhân viên không mở được \\fs01**: artifact `nslookup`/`ipconfig /displaydns` từ 2 máy, bản ghi DNS zone (A + CNAME, TTL 86400), log đổi IP; nguyên nhân: TTL dài + bản ghi cũ/cache, có máy dùng file hosts. Cách sửa ngắn hạn/dài hạn, quy trình migrate (hạ TTL trước 48 giờ).
2. (senior) **Job backup báo Success 3 tuần nhưng restore thất bại khi cần**: artifact log job (kích thước bản backup giảm đột ngột), cấu hình exclude/selection sau một lần đổi đường dẫn, log restore; nguyên nhân: backup rỗng/thiếu dữ liệu vì đường dẫn đổi mà job không cảnh báo. Phòng ngừa: cảnh báo theo kích thước bất thường, test restore định kỳ, 3-2-1-1-0.
3. (senior) **Sáng thứ Hai hàng loạt tài khoản bị khoá**: artifact event 4740/4625 (Caller Computer Name, nguồn lặp lại mỗi 5 phút), danh sách scheduled task/service dùng tài khoản, chính sách lockout; nguyên nhân: service account đổi mật khẩu cuối tuần nhưng task/ứng dụng cũ vẫn dùng mật khẩu cũ (hoặc tương tự, tự nhất quán). Cách tìm nguồn, sửa, phòng ngừa (gMSA, giám sát).
Đọc các lab incident đã có trong file trước để không trùng. `questions` 2–3, `hints` ≥ 2 tăng dần, `answer` có ### Nguyên nhân gốc / ### Dẫn chứng (trích dòng artifact) / ### Cách sửa / ### Phòng ngừa, `rubric` ≥ 3, `tags`.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan). Người đọc: người làm **IT System / SysAdmin 1–3 năm** chuẩn bị phỏng vấn lên **System Engineer / Infrastructure / Cloud** (ngân hàng, doanh nghiệp, công ty phần mềm ở Việt Nam), và dev Java muốn hiểu hạ tầng. Giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ.** Thuật ngữ kỹ thuật giữ tiếng Anh.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau.
- Không backtick, không `${` trong nội dung template literal. Lệnh shell đặt trong ~~~bash; PowerShell, cấu hình, output đặt trong ~~~text (validator chưa có lang powershell).
- **Kiến thức phải ĐÚNG và hiện hành**: RHEL 9 / Ubuntu 22.04–24.04, systemd, chrony, LVM, XFS/ext4; Windows Server 2019/2022/2025, Active Directory, Group Policy, **Microsoft Entra ID** (tên mới của Azure AD), Entra Connect; VMware vSphere 8, Proxmox VE 8, Hyper-V; Zabbix 7, Prometheus; Ansible; ITIL 4. Không bịa lệnh, flag, event ID, tên sản phẩm. Không chắc thì viết ở mức nguyên lý.
- Công ty trong ví dụ là **HƯ CẤU**; không gắn `seen`.
- **Không trùng nội dung đã có**: đọc tiêu đề câu hỏi trong `q-devops.js` (Linux troubleshooting, disk đầy, load average, TIME_WAIT, OOM, runbook, quyền Linux, bash), `q-osnet.js` (TCP/IP, DNS cho app, TLS, CIDR), `q-security.js`, `q-aws.js` trước khi viết (`node scripts/qtool.js list js/data/q-devops.js` nếu có). Ý nào đã có thì chọn góc vận hành/hạ tầng gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/labs-incident.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4845-sys-labs.md` → `check-owned: OK`. KHÔNG commit. Xong: `Status: DONE`, Notes ghi id lab.

## Notes
Thêm 3 lab: lab-incident-090 (DNS TTL migration), lab-incident-091 (backup success but restore fail), lab-incident-092 (Monday account lockout). validate OK.
Reviewed-by: opencode (T4845R)
