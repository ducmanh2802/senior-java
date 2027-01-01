# T4846R — Fact-check nội dung mới của T4846

Status: DONE
Agent: opencode
Owns: `js/data/path.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4846 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã review nội dung mới `path-33`/`path-34` của T4846. Chỉ sửa `js/data/path.js`; không sửa mục nào ở HEAD, không thêm/xoá lesson, chỉ sửa lại id question cho khớp chủ đề.

### path-33 — IT System nền tảng: mạng, DNS, quyền, backup
- Video: bỏ 2 video Java Strings/Generics (không liên quan chặng này), thay bằng 3 video đã verify trong `scripts/videos-verified.js`: `AlkDbnbv7dk` (đường đi request DNS→TCP→TLS→HTTP), `CLh2ACdXNbc` (20% lệnh Linux), `01qcYSck1c4` (backup/restore Kubernetes). Note tiếng Việt có dấu, ≤160 ký tự.
- Question: thay `001–006` (boot/GRUB, systemd, LVM, SSH, patch, perf — không khớp lesson 001–006) bằng `009` (network troubleshooting), `012` (DNS), `004` (SSH/access control), `025` (backup), `030` (RAID), `026` (RPO/RTO) — khớp lesson 001–006.

### path-34 — Vận hành hạ tầng: firewall, log, giám sát, AD, chứng chỉ, lịch job
- Video: bỏ 2 video Java, thay bằng `h4Sl21AKiDg` (Prometheus), `jC1icupHlMs` (OpenTelemetry), `De8D-K4tyRI` (Kubernetes CronJobs).
- Question: thay `007–009` + `004–006` (NTP, Ansible, network troubleshooting, SSH, patch, perf) bằng `013` (firewall/NAT), `019` (lockout/4625/4740), `034` (alert fatigue), `021` (AD AGDLP/share-NTFS), `037` (TLS certificate), `002` (systemd timer vs cron) — khớp lesson 007–012.

### Cú pháp
- Sửa `},];` ở cuối `window.PATH` thành `}` + `];` (dấu phẩy thừa; không ảnh hưởng chạy nhưng sai định dạng).

### Kiểm tra
- `node --check js/data/path.js` → OK.
- `node scripts/validate.js` → `OK — không có lỗi.`
- `node scripts/check-owned.js tasks/T4846R-review.md` → `check-owned: OK (js/data/path.js)`.
- `node scripts/test-lessons.js` → `Lesson exercises OK: 895/895`.
- `node scripts/check-path-media.js`: path-33/path-34 không lỗi; còn 13 lỗi pre-existing ở path-05/08/10/13/14/15/19/21/26 (đều ở HEAD, không sửa vì ngoài phạm vi review/không sửa nội dung HEAD).

### Ghi chú
- Giữ nguyên `requires: ['path-32']` của path-33 và weeks `63–64`/`65–66` như T4846 viết; đây là lựa chọn prerequisite/sắp xếp, không phải lỗi kiến thức. Sửa chuỗi order 33–39 liền mạch cần review cả path-25..29, không thuộc task này.
