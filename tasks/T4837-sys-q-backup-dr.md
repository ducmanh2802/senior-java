# T4837 — 8 câu sysadmin (backup, DR, storage, ảo hoá) vào q-sysadmin.js

Status: DONE
Agent: kilo
Owns: `js/data/q-sysadmin.js`
After: T4836

Thuộc đợt **"Phần IT System & Hạ tầng"** (người dùng 2027-01-01: "thêm phần system"). Topic mới `sysadmin` — "IT System & Hạ tầng (SysAdmin → System Engineer)" — đã có trong `js/data/topics.js`, các file rỗng `q-sysadmin.js`, `lessons-sysadmin.js`, `quiz-sysadmin.js`, `steps-sysadmin.js` đã khai báo trong manifest.

## Việc cần làm
Thêm **sysadmin-025 → sysadmin-032** (topic `sysadmin`, id nối tiếp đúng thứ tự; nếu id đầu đã có thì nối tiếp id cuối thực tế và ghi Notes):
1. (mid) Chiến lược backup 3-2-1 và 3-2-1-1-0, full/incremental/differential, lịch và retention GFS (con-cha-ông); tính dung lượng cần cho 1 tháng.
2. (senior) RPO/RTO: hỏi business thế nào, ánh xạ sang công nghệ (backup đêm, log backup, replication đồng bộ/bất đồng bộ), chi phí tăng theo mức RPO/RTO, bảng phân loại hệ thống.
3. (senior) Snapshot không phải backup: snapshot VM/storage vs backup, khi nào dùng snapshot, rủi ro giữ snapshot lâu (delta disk phình, consolidate chậm), snapshot trước khi patch.
4. (senior) Chống ransomware cho hệ thống backup: bản sao immutable/air-gapped, tách tài khoản backup khỏi domain, MFA cho console backup, phát hiện mã hoá bất thường, kịch bản khôi phục và diễn tập.
5. (senior) Backup database đúng cách (SQL Server / PostgreSQL / MySQL): backup nhất quán, transaction log, point-in-time recovery, vì sao copy thư mục data khi DB đang chạy là sai, test restore định kỳ.
6. (mid) RAID 0/1/5/6/10: dung lượng dùng được, số ổ được hỏng, hiệu năng ghi (write penalty), rủi ro rebuild với ổ dung lượng lớn (URE), RAID không thay được backup.
7. (senior) Storage: DAS/NAS/SAN, iSCSI vs NFS vs SMB, multipath, thin provisioning và rủi ro over-commit, theo dõi datastore đầy.
8. (senior) Ảo hoá: VMware vSphere HA vs vMotion vs DRS vs Fault Tolerance; Proxmox VE / Hyper-V khi cân nhắc thay thế; overcommit CPU/RAM, chỉ số CPU ready, ballooning.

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
`node --check js/data/q-sysadmin.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4837-sys-q-backup-dr.md` → `check-owned: OK`. KHÔNG commit.
Xong: sửa dòng `Status:` thành `Status: DONE`, Notes ghi id đã thêm + góc đã đổi (nếu có).

## Notes

Đã thêm sysadmin-025 → sysadmin-032 (đúng id cuối thực tế là 024, không cần nối tiếp khác). Góc: không có câu trùng trong q-devops/q-osnet/q-security/q-aws; thuần vận hành/ hạ tầng (backup/DR, snapshot vs backup, ransomware, PITR DB, RAID, storage/ thin, ảo hoá). Chỉ sửa `js/data/q-sysadmin.js`; đã chạy `node scripts/build-light-index.js`, `node scripts/validate.js` (OK — không có lỗi), `node scripts/check-owned.js tasks/T4837-sys-q-backup-dr.md` (OK), `node scripts/check-links.mjs` (0 link, không lỗi). Không commit.
Reviewed-by: opencode (T4837R)
