# T4839 — 8 câu sysadmin (sự nghiệp, hành vi, chuyển hướng) vào q-sysadmin.js

Status: TODO
Agent: kilo
Owns: `js/data/q-sysadmin.js`
After: T4838

Thuộc đợt **"Phần IT System & Hạ tầng"** (người dùng 2027-01-01: "thêm phần system"). Topic mới `sysadmin` — "IT System & Hạ tầng (SysAdmin → System Engineer)" — đã có trong `js/data/topics.js`, các file rỗng `q-sysadmin.js`, `lessons-sysadmin.js`, `quiz-sysadmin.js`, `steps-sysadmin.js` đã khai báo trong manifest.

## Việc cần làm
Thêm **sysadmin-041 → sysadmin-048** (topic `sysadmin`, id nối tiếp đúng thứ tự; nếu id đầu đã có thì nối tiếp id cuối thực tế và ghi Notes):
1. (mid) Phỏng vấn System Engineer: "Kể về sự cố nghiêm trọng nhất bạn từng xử lý" — cách trả lời STAR có số liệu (downtime, số người ảnh hưởng, MTTR), lỗi hay gặp khi kể; đáp án mẫu hư cấu.
2. (mid) Làm việc với nhà cung cấp/ISP/hãng: mở ticket hiệu quả (bằng chứng, log, thời điểm, mức ảnh hưởng), SLA, escalate, theo dõi đến khi đóng; giữ quan hệ tốt mà vẫn đòi đúng SLA.
3. (senior) Tài liệu hoá hạ tầng: CMDB/inventory, sơ đồ mạng, runbook, quản lý mật khẩu dùng chung bằng vault, vì sao "chỉ mình tôi biết" là rủi ro cho công ty và cho chính bạn.
4. (senior) Từ SysAdmin lên System Engineer / Cloud Engineer: khác biệt trách nhiệm, kỹ năng cần thêm (automation, IaC, cloud networking, scripting), lộ trình 12 tháng, chứng chỉ đáng học (RHCSA/RHCE, CCNA, AWS Solutions Architect Associate, AZ-104) và thứ tự.
5. (senior) Chọn hướng đi: Infrastructure, Cloud, SRE/DevOps, Security (SOC/Blue team), IT Manager — mỗi hướng làm gì hằng ngày, kỹ năng lõi, cách thử trước khi chọn (dự án nhỏ, lab, nhận việc lân cận); tránh chọn theo trào lưu.
6. (senior) Tự động hoá việc lặp lại: PowerShell/bash/Ansible — ví dụ tạo user hàng loạt, kiểm tra backup mỗi sáng, báo cáo dung lượng; cách đo thời gian tiết kiệm và trình bày với quản lý.
7. (lead) Đưa hệ thống on-prem lên cloud: lift-and-shift vs re-platform, đánh giá phụ thuộc, kết nối hybrid (VPN, AWS Direct Connect / Azure ExpressRoute), chi phí vận hành, rủi ro và kế hoạch cắt chuyển.
8. (lead) Quản lý đội IT nhỏ 3–5 người: phân ca/on-call, ưu tiên ticket, chỉ số (MTTR, SLA, backlog), đề xuất ngân sách/hạ tầng với ban giám đốc bằng số liệu rủi ro và chi phí.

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
`node --check js/data/q-sysadmin.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4839-sys-q-career.md` → `check-owned: OK`. KHÔNG commit.
Xong: sửa dòng `Status:` thành `Status: DONE`, Notes ghi id đã thêm + góc đã đổi (nếu có).

## Notes
