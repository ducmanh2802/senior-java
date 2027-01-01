# T4841 — 3 bài học sysadmin (backup, RAID, RPO/RTO) vào lessons-sysadmin.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-sysadmin.js`
After: T4840

Thuộc đợt **"Phần IT System & Hạ tầng"** (người dùng 2027-01-01: "thêm phần system"). Topic mới `sysadmin` — "IT System & Hạ tầng (SysAdmin → System Engineer)" — đã có trong `js/data/topics.js`, các file rỗng `q-sysadmin.js`, `lessons-sysadmin.js`, `quiz-sysadmin.js`, `steps-sysadmin.js` đã khai báo trong manifest.

## Việc cần làm
Thêm **lesson-sysadmin-004 → 006** (nếu id đầu đã có thì nối tiếp id/order cuối thực tế):
1. **Backup full/incremental/differential và retention GFS**: chuỗi khôi phục, dung lượng, thời gian restore; bài tập chọn các bản backup cần để khôi phục tới một thời điểm + áp chính sách GFS (giữ 7 ngày, 4 tuần, 12 tháng) trên danh sách ngày.
2. **RAID: dung lượng và khả năng chịu lỗi**: RAID 0/1/5/6/10, write penalty, rebuild; bài tập tính dung lượng dùng được và cho biết mảng còn sống không khi một tập ổ hỏng (RAID 10 phụ thuộc ổ nào hỏng).
3. **RPO/RTO và kiểm tra lịch backup**: định nghĩa, cách đo, ánh xạ sang lịch; bài tập cho lịch backup + thời điểm sự cố → lượng dữ liệu mất tối đa, kiểm tra lịch có đạt RPO không (LocalDateTime cố định).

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
`node --check js/data/lessons-sysadmin.js`; `node scripts/build-light-index.js`; `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết); `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4841-sys-lessons-2.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`, Notes ghi id + tên bài + số test.

## Notes
- Đã hoàn thành 3 bài trong `js/data/lessons-sysadmin.js` (giữ nguyên lesson-sysadmin-001..003; 004..006 bị gián đoạn lần trước, đã sửa lỗi cú pháp và viết lại đầy đủ):
  - `lesson-sysadmin-004` — Backup full/incremental/differential và retention GFS: body 7822 ký tự, 2 bài tập (RestorePlanner 5 test, GfsRetention 5 test), 4 câu check (đáp án 1,2,0,3), 3 refs đã kiểm bằng `check-links.mjs`.
  - `lesson-sysadmin-005` — RAID: dung lượng, khả năng chịu lỗi, write penalty và rebuild: body 8326 ký tự, 2 bài tập (Raid.usableCapacity 12 test, Raid10.status 7 test), 4 câu check (đáp án 1,2,0,3), 2 refs.
  - `lesson-sysadmin-006` — RPO/RTO: định nghĩa, cách đo và kiểm tra lịch backup có đạt RPO: body 8844 ký tự, 2 bài tập (RpoCalc.dataLossMinutes 6 test, RpoCheck 15 test), 4 câu check (đáp án 2,0,3,1), 1 ref.
- Tất cả exercise dùng Java thuần, LocalDate/LocalDateTime cố định, test xác định; reference pass 100%, starter biên dịch được và không pass hết.
- Kiểm tra: `node --check js/data/lessons-sysadmin.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → `OK — không có lỗi.`, `node scripts/test-lessons.js lesson-sysadmin-004/005/006`, `node scripts/check-owned.js tasks/T4841-sys-lessons-2.md` → `check-owned: OK`.
- Không trùng nội dung q-devops/q-osnet/q-sysadmin; related dùng id thật (`devops-131`, `devops-251`, `sysadmin-003`, `sysadmin-006`). Không sửa file khác, không commit.
Reviewed-by: opencode (T4841R)
