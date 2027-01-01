# T4840 — 3 bài học sysadmin (mạng, DNS, quyền Linux) vào lessons-sysadmin.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-sysadmin.js`

Thuộc đợt **"Phần IT System & Hạ tầng"** (người dùng 2027-01-01: "thêm phần system"). Topic mới `sysadmin` — "IT System & Hạ tầng (SysAdmin → System Engineer)" — đã có trong `js/data/topics.js`, các file rỗng `q-sysadmin.js`, `lessons-sysadmin.js`, `quiz-sysadmin.js`, `steps-sysadmin.js` đã khai báo trong manifest.

## Việc cần làm
Thêm **lesson-sysadmin-001 → 003** (nếu id đầu đã có thì nối tiếp id/order cuối thực tế):
1. **IP, subnet mask và CIDR từ gốc**: nhị phân, network/broadcast/host, chia subnet, private range, gateway; bài tập `SubnetCalc` (network, broadcast, dải host, số host, `contains(ip)`).
2. **DNS phân giải thế nào và TTL**: recursive vs iterative, cache nhiều tầng, CNAME chain, negative cache, vì sao đổi IP mà người dùng vẫn vào server cũ; bài tập resolver có cache theo TTL (Clock cố định) + đi theo CNAME, phát hiện vòng lặp.
3. **Quyền Linux: rwx, octal, umask, sudo**: user/group/other, quyền thư mục (x nghĩa là gì), setuid/setgid/sticky, umask tính quyền mặc định; bài tập chuyển octal ↔ rwx, tính quyền từ umask, kiểm tra user có quyền đọc/ghi/chạy không.

Mỗi bài theo AGENTS.md mục 12 (**đọc kỹ bài mẫu `lesson-collections-001`**: `node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`): `track: 'sysadmin'`, `order` = số cuối id, goals 2–5, body ≥ 2500 ký tự (lý thuyết từ gốc, lệnh/cấu hình thật có chú thích, bảng, ~~~flow nếu hợp, kết bằng "### Liên hệ phỏng vấn"), 1–2 bài tập **Java thuần** mô phỏng cơ chế hạ tầng (chỉ JDK chuẩn, Java 17, không class public ngoài Main, thời gian dùng `Clock`/`LocalDateTime` cố định, test xác định), tests ≥ 3 case in PASS/FAIL + `RESULT passed/total`, reference pass 100%, starter biên dịch được và không pass hết (phần chưa làm `throw new UnsupportedOperationException("TODO")`); 2–4 câu `check` (đáp án rải đều vị trí); `related` = id câu hỏi có thật trong `q-sysadmin.js` / `q-osnet.js` / `q-devops.js`; `refs` ≤ 5 link chính thức chắc chắn tồn tại. Mỗi mục `###` nên có tiêu đề rõ (task steps sau này neo theo tiêu đề).

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan). Người đọc: người làm **IT System / SysAdmin 1–3 năm** chuẩn bị phỏng vấn lên **System Engineer / Infrastructure / Cloud** (ngân hàng, doanh nghiệp, công ty phần mềm ở Việt Nam), và dev Java muốn hiểu hạ tầng. Giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ.** Thuật ngữ kỹ thuật giữ tiếng Anh.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau.
- Không backtick, không `${` trong nội dung template literal. Lệnh shell đặt trong ~~~bash; PowerShell, cấu hình, output đặt trong ~~~text (validator chưa có lang powershell).
- **Kiến thức phải ĐÚNG và hiện hành**: RHEL 9 / Ubuntu 22.04–24.04, systemd, chrony, LVM, XFS/ext4; Windows Server 2019/2022/2025, Active Directory, Group Policy, **Microsoft Entra ID** (tên mới của Azure AD), Entra Connect; VMware vSphere 8, Proxmox VE 8, Hyper-V; Zabbix 7, Prometheus; Ansible; ITIL 4. Không bịa lệnh, flag, event ID, tên sản phẩm. Không chắc thì viết ở mức nguyên lý.
- Công ty trong ví dụ là **HƯ CẤU**; không gắn `seen`.
- **Không trùng nội dung đã có**: đọc tiêu đề câu hỏi trong `q-devops.js` (Linux troubleshooting, disk đầy, load average, TIME_WAIT, OOM, runbook, quyền Linux, bash), `q-osnet.js` (TCP/IP, DNS cho app, TLS, CIDR), `q-security.js`, `q-aws.js` trước khi viết (`node scripts/qtool.js list js/data/q-devops.js` nếu có). Ý nào đã có thì chọn góc vận hành/hạ tầng gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/lessons-sysadmin.js`; `node scripts/build-light-index.js`; `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết); `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4840-sys-lessons-1.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`, Notes ghi id + tên bài + số test.

## Notes
Đã thêm lesson-sysadmin-001 (IP/subnet/CIDR, SubnetCalc), lesson-sysadmin-002 (DNS/TTL, DnsResolver), lesson-sysadmin-003 (Linux permissions, Perm). test-lessons OK, validate OK.
Reviewed-by: opencode (T4840R)
