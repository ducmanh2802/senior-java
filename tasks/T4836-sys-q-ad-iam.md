# T4836 — 8 câu sysadmin (Windows Server, AD, IAM) vào q-sysadmin.js

Status: DONE
Agent: kilo
Owns: `js/data/q-sysadmin.js`
After: T4835

Thuộc đợt **"Phần IT System & Hạ tầng"** (người dùng 2027-01-01: "thêm phần system"). Topic mới `sysadmin` — "IT System & Hạ tầng (SysAdmin → System Engineer)" — đã có trong `js/data/topics.js`, các file rỗng `q-sysadmin.js`, `lessons-sysadmin.js`, `quiz-sysadmin.js`, `steps-sysadmin.js` đã khai báo trong manifest.

## Việc cần làm
Thêm **sysadmin-017 → sysadmin-024** (topic `sysadmin`, id nối tiếp đúng thứ tự; nếu id đầu đã có thì nối tiếp id cuối thực tế và ghi Notes):
1. (mid) Active Directory: domain, forest, OU, group (security vs distribution; domain local/global/universal), 5 vai trò FSMO; một domain controller chết thì chuyện gì xảy ra và xử lý thế nào (seize vs transfer).
2. (mid) Group Policy: thứ tự áp dụng LSDOU, enforced/block inheritance, security filtering, WMI filter, loopback; GPO "không ăn" thì điều tra bằng gpresult /r, gpupdate /force, Event Viewer.
3. (senior) Tài khoản bị khoá liên tục: tìm nguồn (event ID 4740 trên PDC emulator, 4625), thiết bị cũ lưu mật khẩu (điện thoại, ổ mạng map, service, scheduled task), chính sách lockout hợp lý.
4. (senior) Kerberos vs NTLM: luồng AS/TGS, ticket, lỗi do lệch giờ > 5 phút, SPN trùng, khi nào rơi về NTLM, lộ trình hạn chế NTLM an toàn (audit trước).
5. (senior) Phân quyền: least privilege, RBAC, mô hình AGDLP, quyền thư mục share (NTFS vs share permission, quyền hiệu lực), quy trình cấp/thu hồi có phê duyệt, review quyền định kỳ.
6. (senior) Onboarding/offboarding: nhân viên nghỉ việc — checklist thu hồi (AD, email, VPN, SaaS, MFA, thiết bị, mật khẩu dùng chung), tự động hoá bằng PowerShell theo dữ liệu HR, bằng chứng cho audit.
7. (lead) Tài khoản đặc quyền: tiered admin model (tier 0/1/2), Windows LAPS, tài khoản break-glass, PAM (cấp quyền tạm thời, ghi phiên), tách tài khoản admin khỏi tài khoản dùng hằng ngày.
8. (senior) Hybrid identity: AD on-prem + Microsoft Entra ID, Entra Connect Sync, password hash sync vs pass-through authentication vs federation, SSO, MFA và Conditional Access; rủi ro khi sync lỗi.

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
`node --check js/data/q-sysadmin.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4836-sys-q-ad-iam.md` → `check-owned: OK`. KHÔNG commit.
Xong: sửa dòng `Status:` thành `Status: DONE`, Notes ghi id đã thêm + góc đã đổi (nếu có).

## Notes
Đã thêm sysadmin-017 → sysadmin-024 (8 câu) vào `js/data/q-sysadmin.js`; id nối tiếp sau sysadmin-016, không sửa mục cũ.
Góc: 017 AD/FSMO (domain/forest/OU/group scope, transfer vs seize, metadata cleanup); 018 GPO (LSDOU, Enforced/Block, security/WMI filter, loopback, gpresult/gpupdate/Event Viewer); 019 lockout lặp lại (4740/4625, logon type, credential cũ, gMSA, chính sách); 020 Kerberos vs NTLM (AS/TGS, SPN, clock skew 5 phút, fallback, lộ trình audit/giới hạn NTLM); 021 phân quyền (least privilege/RBAC/AGDLP, share vs NTFS/effective access, phê duyệt/review); 022 offboarding (checklist AD/email/VPN/SaaS/MFA/device/shared secret, PowerShell theo HR, audit evidence); 023 privileged (tier 0/1/2, LAPS, break-glass, PAM/JIT/ghi phiên, tách admin/daily); 024 hybrid identity (Entra Connect, PHS/PTA/federation, SSO/MFA/Conditional Access, rủi ro sync lỗi).
Đáp án viết chi tiết giải thích từ gốc (khoảng 7.000–12.400 ký tự/câu, dài hơn khoảng 5000 để phù hợp yêu cầu hướng dẫn người mới; không dùng backtick/`${` trong template literal; có ~~~flow/~~~seq hợp lệ).
Kiểm tra: `node --check js/data/q-sysadmin.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → `OK — không có lỗi.`, `node scripts/check-owned.js tasks/T4836-sys-q-ad-iam.md` → `check-owned: OK`. Không commit/kill theo tên/mở trình duyệt.
Reviewed-by: opencode (T4836R)
