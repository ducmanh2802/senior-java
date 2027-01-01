# T4842 — 3 bài học sysadmin (firewall, log, cảnh báo) vào lessons-sysadmin.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-sysadmin.js`
After: T4841

Thuộc đợt **"Phần IT System & Hạ tầng"** (người dùng 2027-01-01: "thêm phần system"). Topic mới `sysadmin` — "IT System & Hạ tầng (SysAdmin → System Engineer)" — đã có trong `js/data/topics.js`, các file rỗng `q-sysadmin.js`, `lessons-sysadmin.js`, `quiz-sysadmin.js`, `steps-sysadmin.js` đã khai báo trong manifest.

## Việc cần làm
Thêm **lesson-sysadmin-007 → 009** (nếu id đầu đã có thì nối tiếp id/order cuối thực tế):
1. **Firewall ACL first-match và NAT**: stateful, thứ tự rule, default deny, SNAT/DNAT; bài tập bộ đánh giá rule (CIDR, dải port, protocol, allow/deny, first-match, default deny) + phát hiện rule bị che hoàn toàn bởi rule trước.
2. **Đọc log và phát hiện brute-force**: auth.log / Event 4625, cửa sổ thời gian, cơ chế fail2ban; bài tập parse dòng log mẫu, đếm đăng nhập thất bại theo IP trong cửa sổ trượt, trả danh sách IP cần chặn.
3. **Cảnh báo giám sát: ngưỡng, thời gian duy trì, hysteresis**: vì sao cảnh báo nhấp nháy, pending/firing/resolved như Prometheus; bài tập máy trạng thái cảnh báo trên chuỗi mẫu đo (ngưỡng bật/tắt khác nhau, "for" N mẫu).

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
`node --check js/data/lessons-sysadmin.js`; `node scripts/build-light-index.js`; `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết); `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4842-sys-lessons-3.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`, Notes ghi id + tên bài + số test.

## Notes

- Thêm 3 bài học vào `js/data/lessons-sysadmin.js` (không sửa mục có sẵn): `lesson-sysadmin-007` Firewall ACL first-match và NAT (2 bài tập: evaluate rule CIDR/port/protocol/first-match/default deny, shadowedIndices phát hiện rule bị che — 10/10 và 9/9); `lesson-sysadmin-008` Đọc log và brute-force (2 bài tập: blockedIps đếm lỗi trong cửa sổ trượt, suspiciousAfterFailures phát hiện success sau nhiều lỗi — 8/8 và 6/6); `lesson-sysadmin-009` Cảnh báo giám sát ngưỡng/hysteresis (2 bài tập: evaluate với "for" N mẫu, evaluate hysteresis bật/tắt + duy trì — 6/6 và 6/6).
- Góc vận hành để không trùng câu có sẵn: sysadmin-013 đã hiểu stateful/first-match/SNAT-DNAT nên 007 tập trung rule evaluation + shadowed/persist/IPv6; security-014/027 đã hiểu brute-force ở tầng auth nên 008 tập trung parse log, sliding window, fail2ban/NAT/IPv6/success-after-failure; devops-038 đã nói alert fatigue nên 009 tập trung state machine pending/firing/resolved, hysteresis, missing data, Zabbix/Prometheus.
- Refs: 15 link, `node scripts/check-links.mjs lessons-sysadmin.js` → 0 hỏng (đã thay 2 URL bản đúng: nftables wiki Main_Page, MS event-4625 threat-protection/auditing).
- Kiểm tra: `node --check` OK; `node scripts/test-lessons.js` → 890/890 (787 bài học); `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4842-sys-lessons-3.md` → `check-owned: OK`. Không commit.
- Lưu ý: `js/data/index-light.js` được regenerate bằng `node scripts/build-light-index.js` theo quy luật (artifact sinh, không sửa tay).
Reviewed-by: opencode (T4842R)
