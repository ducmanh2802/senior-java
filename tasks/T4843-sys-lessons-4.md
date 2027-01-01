# T4843 — 3 bài học sysadmin (AD, chứng chỉ, cron) vào lessons-sysadmin.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-sysadmin.js`
After: T4842

Thuộc đợt **"Phần IT System & Hạ tầng"** (người dùng 2027-01-01: "thêm phần system"). Topic mới `sysadmin` — "IT System & Hạ tầng (SysAdmin → System Engineer)" — đã có trong `js/data/topics.js`, các file rỗng `q-sysadmin.js`, `lessons-sysadmin.js`, `quiz-sysadmin.js`, `steps-sysadmin.js` đã khai báo trong manifest.

## Việc cần làm
Thêm **lesson-sysadmin-010 → 012** (nếu id đầu đã có thì nối tiếp id/order cuối thực tế):
1. **Nhóm lồng nhau trong AD và quyền hiệu lực**: AGDLP, quyền cộng dồn, deny thắng allow, NTFS vs share; bài tập tính quyền hiệu lực của user qua nhóm lồng nhau (chống vòng lặp nhóm), deny ghi đè.
2. **Chứng chỉ TLS và giám sát hết hạn**: chuỗi chứng chỉ, SAN, wildcard, ACME, vì sao cert hết hạn là sự cố phổ biến; bài tập từ danh sách cert (host, ngày hết hạn, SAN) tính số ngày còn lại với Clock cố định, phân mức cảnh báo, kiểm tra hostname khớp SAN/wildcard.
3. **Cron và lịch chạy job**: cú pháp 5 trường, múi giờ, job chồng lấn, systemd timer; bài tập tính lần chạy kế tiếp cho tập con cron (số, *, danh sách, khoảng, bước) từ LocalDateTime cố định.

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
`node --check js/data/lessons-sysadmin.js`; `node scripts/build-light-index.js`; `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết); `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4843-sys-lessons-4.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`, Notes ghi id + tên bài + số test.

## Notes
- Đã thêm 3 bài vào `js/data/lessons-sysadmin.js` (chỉ thêm, giữ nguyên 001–009):
  - `lesson-sysadmin-010` — "Nhóm lồng nhau trong Active Directory và quyền hiệu lực: AGDLP, cộng dồn, Deny thắng Allow, NTFS vs share" — 2 bài tập (EffectiveAccess.resolve 7 test, SmbAcl.effective 8 test), 4 check, flow, refs Microsoft Learn, related sysadmin-021/sysadmin-017/devops-065.
  - `lesson-sysadmin-011` — "Chứng chỉ TLS: chuỗi tin cậy, SAN, wildcard, ACME và giám sát hết hạn" — 2 bài tập (CertHostnames.matches 9 test, CertMonitor.audit 9 test dùng Clock cố định), 4 check, flow, refs RFC 5280/8555, Let's Encrypt, blackbox_exporter, openssl s_client; related osnet-011..014.
  - `lesson-sysadmin-012` — "Cron và lịch chạy job: 5 trường, múi giờ, job chồng lấn và systemd timer" — 1 bài tập (CronSchedule.next 9 test), 4 check, flow, refs crontab(5)/cron(8)/systemd.timer/systemd.time; related devops-028/sysadmin-002/devops-080.
- Đã chạy `node --check`, `node scripts/test-lessons.js` cho từng bài 3 lần (reference PASS 100%, starter không pass hết), `node scripts/build-light-index.js`, `node scripts/validate.js` → OK, `node scripts/check-owned.js` → OK.
- Ghi chú góc nội dung: 010 tập trung vận hành AD (group scope, token, Deny kế thừa, Effective access, share vs NTFS); 011 tập trung chuỗi tin cậy/SNI/wildcard/ACME/SC-081 và giám sát hết hạn; 012 tập trung OR dom/dow, múi giờ UTC vs VN, flock/idempotent, systemd timer — tránh trùng các câu hỏi Linux/TLS đã có, chủ yếu đi sâu hạ tầng và bài tập Java.
Reviewed-by: opencode (T4843R)
