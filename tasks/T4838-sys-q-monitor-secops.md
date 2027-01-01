# T4838 — 8 câu sysadmin (giám sát, sự cố, bảo mật vận hành) vào q-sysadmin.js

Status: DONE
Agent: kilo
Owns: `js/data/q-sysadmin.js`
After: T4837

Thuộc đợt **"Phần IT System & Hạ tầng"** (người dùng 2027-01-01: "thêm phần system"). Topic mới `sysadmin` — "IT System & Hạ tầng (SysAdmin → System Engineer)" — đã có trong `js/data/topics.js`, các file rỗng `q-sysadmin.js`, `lessons-sysadmin.js`, `quiz-sysadmin.js`, `steps-sysadmin.js` đã khai báo trong manifest.

## Việc cần làm
Thêm **sysadmin-033 → sysadmin-040** (topic `sysadmin`, id nối tiếp đúng thứ tự; nếu id đầu đã có thì nối tiếp id cuối thực tế và ghi Notes):
1. (mid) Giám sát hạ tầng: cần giám sát gì (CPU/RAM/disk/network, service, chứng chỉ, job backup, phần cứng), Zabbix vs Prometheus, SNMP, agent vs agentless, dashboard cho ai.
2. (senior) Cảnh báo hạ tầng không gây nhiễu: ngưỡng + thời gian duy trì, dự báo disk đầy theo tốc độ tăng, cảnh báo job backup thất bại/không chạy, heartbeat (dead man's switch), phân mức và người nhận. Không lặp alert fatigue của q-devops; góc hạ tầng.
3. (senior) Quy trình xử lý sự cố theo ITIL 4: incident vs problem vs service request, ưu tiên = impact × urgency, giao tiếp với người dùng và lãnh đạo trong sự cố, postmortem không đổ lỗi.
4. (senior) Change management: standard/normal/emergency change, CAB, kế hoạch rollback, maintenance window, sự cố do thay đổi không kiểm soát; cân bằng giữa an toàn và tốc độ.
5. (senior) Chứng chỉ TLS và PKI nội bộ: cert hết hạn làm sập dịch vụ — kiểm kê, giám sát ngày hết hạn, tự gia hạn bằng ACME, CA nội bộ (AD CS), wildcard vs SAN. Không lặp góc TLS handshake của q-osnet.
6. (senior) Email doanh nghiệp bị giả mạo/vào spam: SPF, DKIM, DMARC (p=none → quarantine → reject), đọc báo cáo DMARC, cấu hình từng bước với bản ghi DNS mẫu.
7. (senior) Hardening và quét lỗ hổng: CIS Benchmark, tắt dịch vụ thừa, quét định kỳ (Nessus/OpenVAS), ưu tiên vá theo CVSS + khả năng bị khai thác (CISA KEV), log tập trung và SIEM ở mức cơ bản.
8. (lead) Kế hoạch DR/BCP cho công ty: phân loại hệ thống theo mức quan trọng, site dự phòng hot/warm/cold hoặc DR lên cloud, runbook, diễn tập DR định kỳ và đo RTO thực tế.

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
`node --check js/data/q-sysadmin.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4838-sys-q-monitor-secops.md` → `check-owned: OK`. KHÔNG commit.
Xong: sửa dòng `Status:` thành `Status: DONE`, Notes ghi id đã thêm + góc đã đổi (nếu có).

## Notes
- Đã thêm `sysadmin-033` → `sysadmin-040` vào `js/data/q-sysadmin.js` (trước đó có tới `032`), tổng topic `sysadmin` = 40 câu.
- 033 monitoring (Zabbix/Prometheus, SNMP, agent/agentless, dashboard), 034 alerting không nhiễu (ngưỡng+duration, dự báo disk, dead man's switch, phân mức), 035 ITIL 4 incident/problem/request, 036 change management (standard/normal/emergency, CAB, rollback), 037 TLS/PKI (kiểm kê cert, ACME, AD CS, SAN/wildcard), 038 SPF/DKIM/DMARC + DNS mẫu + báo cáo, 039 hardening CIS/vuln scan/CVSS+CISA KEV/SIEM, 040 DR/BCP (BIA, RTO/RPO, hot/warm/cold/cloud, runbook, diễn tập đo RTO). Có ~~~flow ở 033/034/035/036, ~~~text cấu hình/lệnh ở các câu còn lại; không thêm `refs` để tránh link chưa kiểm.
- Góc vận hành hạ tầng, tránh lặp TLS handshake (q-osnet), alert fatigue chung (q-devops) và runbook chung (q-devops).
- Đã chạy `node --check js/data/q-sysadmin.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → `OK — không có lỗi.`, `node scripts/check-owned.js tasks/T4838-sys-q-monitor-secops.md` → `check-owned: OK`.
Reviewed-by: opencode (T4838R)
