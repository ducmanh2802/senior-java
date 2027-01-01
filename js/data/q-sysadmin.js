/* Topic sysadmin — IT System & hạ tầng (SysAdmin → System Engineer): Linux/Windows Server, mạng, Active Directory/IAM, backup/DR, storage, ảo hoá, giám sát, xử lý sự cố, bảo mật vận hành. Format: AGENTS.md mục 4–6. */
(window.QUESTIONS = window.QUESTIONS || []).push(
{
  id: 'sysadmin-001',
  topic: 'sysadmin',
  level: 'mid',
  q: 'Server RHEL 9 của bạn không boot sau khi vừa sửa {{/etc/fstab}} để thêm ổ dữ liệu và chạy một cập nhật kernel. Bạn vào được console vật lý. Bạn xử lý từng bước thế nào (GRUB, rescue hoặc emergency, mount lại root rw, fsck) và làm sao phòng tránh để không lặp lại?',
  a: `**Tóm tắt:** Server không boot thường do {{/etc/fstab}} trỏ sai UUID hoặc ổ (khi đó systemd dừng ở rescue/emergency vì một mảng không mount được), hoặc do kernel/initramfs mới lỗi. Cách xử lý: vào GRUB chọn kernel cũ để xác nhận nguyên nhân, boot vào rescue/emergency, mount lại {{/}} ở chế độ đọc viết, sửa fstab (UUID lấy từ {{blkid}}), chạy {{mount -a}} và {{findmnt --verify}} rồi reboot; nếu lỗi filesystem thì chạy fsck khi ổ chưa mount (hoặc dùng tham số khởi động {{fsck.mode=force}}). Phòng tránh: dùng UUID/LABEL, gắn {{nofail}} cho ổ dữ liệu, backup/snapshot, giữ kernel cũ, kiểm tra fstab trên staging và có live USB/rescue.

### Hiểu nhanh
Hãy tưởng tượng server là một căn nhà. Kernel (nhà) cần tìm đúng chìa khoá (UUID) của ổ chứa {{/etc/fstab}} (danh sách đồ đạc gắn vào tường). Nếu danh sách ghi sai chỗ, nhà vẫn đứng nhưng vài đồ đạc không gắn được và hệ thống dừng ở cửa "rescue" (chế độ khôi phục, một shell tối giản) thay vì vào nhà bình thường. Nếu kernel mới lỗi, bạn chọn được "phiên bản cũ" trong GRUB (chương trình khởi động trước kernel) để vào nhà và sửa danh sách.

### Thuật ngữ (giải thích từ gốc)
- **Bootloader/GRUB2**: chương trình nhỏ chạy trước kernel, liệt kê các bản kernel và cho bạn chọn. Bản cũ vẫn nằm trong menu nếu chưa bị xoá.
- **Initramfs**: "filesystem khởi động" nằm trong RAM, chứa driver cần thiết để gắn root và chạy early boot. Cập nhật kernel thường phải tạo lại nó ({{dracut -f}} trên RHEL, {{update-initramfs -u}} trên Ubuntu).
- **Rescue/emergency target**: hai trạng thái systemd khôi phục. Rescue bật một số dịch vụ tối thiểu, emergency gần như chỉ có shell root và {{/}} mount ở chế độ chỉ đọc (ro).
- **fstab**: file "table of file systems" liệt kê ổ nào gắn vào thư mục nào, loại filesystem, option và thứ tự fsck. Mỗi dòng có 6 trường: thiết bị, điểm gắn, loại, option, dump, pass.
- **UUID**: thẻ nhận dạng duy nhất của filesystem, ổn định khi đổi tên thiết bị. {{blkid}} in ra UUID, filesystem type, LABEL.
- **fsck**: công cụ kiểm tra/sửa filesystem (ext4 dùng {{e2fsck}}, XFS dùng {{xfs_repair}}). Chỉ chạy an toàn khi filesystem chưa gắn rw.
- **nofail**: option fstab nói "nếu ổ này không mount được, không để hệ thống dừng hẳn". Phù hợp ổ dữ liệu, không nên dùng cho {{/}}.

### Bước 1: xác định server dừng ở đâu, không sửa ngay
Lấy console vật lý/IPMI/serial (kênh điều khiển trực tiếp máy), đừng chỉ dùng SSH vì SSH cũng chết cùng server. Ở menu GRUB (bấm bất kỳ phím nào trong vài giây), chọn **Advanced options** rồi chọn kernel cũ. Nếu boot bình thường với kernel cũ: nguyên nhân gần như chắc chắn là kernel/initramfs mới. Nếu không vào được GRUB hoặc GRUB báo lỗi: cần live USB/rescue và có thể phải sửa GRUB/initramfs từ môi trường khác.

Nếu đã boot được (kể cả emergency), thu thập bằng chứng trước khi sửa:
~~~bash
journalctl -xb --no-pager | tail -120
systemctl --failed
blkid
findmnt --verify
~~~
{{journalctl -xb}} log từ lần boot hiện tại (b = boot), {{systemctl --failed}} liệt kê unit fail, {{blkid}} cho UUID thật của ổ, {{findmnt --verify}} kiểm tra cú pháp và tham chiếu của fstab mà không gắn lại.

### Bước 2: boot kernel cũ và kiểm tra fstab
Trong emergency, {{/}} thường mount ro. Chạy:
~~~bash
mount -o remount,rw /
cp /etc/fstab /etc/fstab.bak.$(date +%F-%H%M)
vi /etc/fstab
~~~
Mỗi dòng fstab sửa theo mẫu: thiết bị dùng UUID lấy từ {{blkid}}, điểm gắn đúng, loại filesystem đúng ({{xfs}} hoặc {{ext4}}), option hợp lệ. Ví dụ (text, không phải lệnh):
~~~text
UUID=1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d  /      xfs   defaults        0 0
UUID=7d8e9f0a-1b2c-3d4e-5f6a-7b8c9d0e1f2a  /data  xfs   defaults,nofail,x-systemd.device-timeout=10s  0 0
~~~
Hai dòng trên là minh hoạ: dòng đầu là root, dòng sau là ổ dữ liệu có {{nofail}} và timeout 10 giây để hệ thống không chờ vô hạn khi ổ hỏng. Sau khi sửa:
~~~bash
findmnt --verify
mount -a
systemctl --failed
reboot
~~~
{{mount -a}} gắn tất cả mục còn thiếu; nếu nó báo lỗi, sửa tiếp trước khi reboot. {{findmnt --verify}} báo lỗi tham chiếu UUID/điểm gắn.

### Bước 3: nếu lỗi filesystem hoặc kernel/initramfs
Nếu root mount được nhưng báo lỗi fsck khi boot: đừng chạy fsck trên {{/}} đang mount rw. Cách chuẩn là boot lại với tham số {{fsck.mode=force}} (systemd mới; bản cũ dùng {{forcefsck}}) để fsck chạy trước khi gắn root, hoặc dùng live USB, gắn ổ vào máy khác/chế độ rescue rồi chạy {{e2fsck -f /dev/sdXN}} (ext4) hoặc {{xfs_repair /dev/sdXN}} (XFS, ổ phải unmounted). XFS không có công cụ "fsck" kiểu ext4; {{xfs_repair}} chỉ chạy khi ổ chưa gắn.

Nếu kernel cũ chạy tốt mà kernel mới lỗi: kiểm tra log lỗi khởi động (thiếu driver, module không tìm thấy, root device không gắn). Cài lại kernel/initramfs: {{dnf reinstall kernel}} hoặc {{apt install --reinstall linux-image-...}}, rồi tạo lại initramfs ({{dracut -f}} / {{update-initramfs -u}}) và cập nhật GRUB ({{grub2-mkconfig -o /boot/grub2/grub.cfg}} / {{update-grub}}). Giữ kernel cũ: RHEL mặc định giới hạn 3 kernel qua {{installonly_limit=3}} trong {{/etc/dnf/dnf.conf}} (kiểm tra cấu hình trên máy); Ubuntu thường giữ kernel cũ cho tới khi {{apt autoremove}} xoá.

### Bảng quyết định
| Triệu chứng | Nguyên nhân thường gặp | Việc làm đầu tiên |
|---|---|---|
| GRUB chọn kernel cũ thì boot, kernel mới không | kernel/initramfs mới lỗi | Boot kernel cũ, xem log, cài lại initramfs |
| Emergency do một ổ dữ liệu không mount | fstab sai UUID/điểm gắn, ổ hỏng | {{blkid}}, sửa fstab, thêm {{nofail}} nếu là ổ data |
| Emergency ngay từ khởi động, root không mount | fstab root sai, UUID đổi, root fs lỗi | Sửa fstab, fsck khi ổ unmounted |
| Báo "Cannot mount /" trong initramfs | driver/thiết bị root không có trong initramfs | Tạo lại initramfs, kiểm tra driver/kernel |
| Lỗi fsck khi reboot | đĩa/ổ đã lỗi hay unclean shutdown | Chụp log SMART, sao lưu, fsck đúng cách |

### Lỗi hay gặp trên production
1. Sửa fstab mà không backup: mất khi nào không biết. Luôn {{cp /etc/fstab /etc/fstab.bak...}} trước khi sửa.
2. Dùng {{/dev/sdb1}} cho ổ data: thêm/thay ổ có thể đổi letter, boot lỗi lại. Dùng UUID/LABEL hoặc đường dẫn LVM ổn định.
3. Quên {{nofail}} cho ổ data: một ổ hỏng có thể đưa cả máy vào emergency, không chỉ mất ổ đó.
4. Chạy fsck khi filesystem đang mount rw: nguy cơ làm hỏng dữ liệu. fsck phải chạy khi ổ chưa gắn.
5. Reboot ngay khi {{mount -a}} còn báo lỗi: hãy gỡ lỗi fstab trước, reboot chỉ sau khi kiểm tra xong.

### Ví dụ đời thực
Triệu chứng: một server RHEL 9 của công ty HƯ CẤU (môi trường production, chạy service nội bộ) sau khi thêm ổ dữ liệu 2 TB và cập nhật kernel không boot; console dừng ở emergency. Nhân viên trực thấy log báo không mount được {{/data}} nhưng root vẫn mount.

Điều tra: vào GRUB, chọn kernel cũ, boot thành công — nên nghi kernel/initramfs mới. Vào emergency, chạy {{blkid}} thấy UUID của ổ data khớp với dòng fstab, nhưng điểm gắn trong fstab là {{/data}} trong khi ổ thực tế được gắn thành {{/data2}} do script cài đặt cũ. Chạy {{findmnt --verify}} báo lỗi điểm gắn. Hạ tầng cũng cho thấy server chỉ có 40 phút cửa sổ bảo trì.

Cách xử lý: sửa dòng fstab sang {{/data}}, thêm {{nofail}} cho ổ data, chạy {{mount -a}} và {{findmnt --verify}}, reboot. Server boot bình thường sau khoảng 12 phút; service bắt đầu chạy lại, p99 không có số liệu vì server đã down, nhưng không mất dữ liệu trên ổ data. Đối phó khẩn cấp mất khoảng 25 phút, trong đó 15 phút là chờ quyền và đăng nhập.

Kết quả: dịch vụ hoạt động lại trong cùng ngày; sau đó đội thêm test tự động fstab trên staging và quy tắc "không gắn {{/dev/sd*}} trong fstab". Sự cố không lặp lại trong 3 tháng. Nếu fstab sai chỗ khác, downtime có thể dài hơn vì phải vào rescue và có thể mất quyền root.

### Trả lời mẫu khi phỏng vấn
Tôi sẽ xác định server dừng ở đâu trước khi sửa: vào GRUB chọn kernel cũ để biết có phải lỗi kernel/initramfs hay không. Nếu vào được emergency, tôi mount lại root ở chế độ đọc viết, backup fstab rồi sửa các dòng sai, lấy UUID bằng blkid và dùng UUID thay cho /dev/sd*. Sau đó chạy findmnt --verify và mount -a để thử trước khi reboot. Nếu là lỗi filesystem, tôi không fsck khi ổ đang mount rw; tôi boot với fsck.mode=force hoặc dùng live media để chạy e2fsck/xfs_repair khi ổ chưa gắn. Tôi cũng kiểm tra initramfs và cập nhật GRUB nếu kernel mới thiếu driver. Phòng tránh: dùng UUID, nofail cho ổ data, snapshot/backup, giữ kernel cũ, test fstab trên staging, luôn có live USB/rescue và quy trình đăng nhập khẩn cấp.

> Senior tip: Hãy coi việc "không boot" là sự cố availability, không chỉ là lỗi cấu hình. Chuẩn bị sẵn live USB/rescue, ghi nhớ cách lấy console vật lý/IPMI, và kiểm tra fstab bằng {{findmnt --verify}} trong CI hay trước mỗi thay đổi trên staging; một dòng fstab sai có thể biến kế hoạch bảo trì 30 phút thành sự cố vài giờ.
`,
  follow: [
    'Bạn làm gì nếu GRUB không hiện menu hoặc máy không có console vật lý?',
    'Khác nhau thế nào giữa rescue target và emergency target trên systemd?',
    'Làm sao biết một cập nhật kernel có cần khởi động lại và làm sao kiểm tra server sau khi boot?'
  ],
  tags: ['Linux', 'boot', 'fstab', 'GRUB', 'systemd', 'rescue']
},
{
  id: 'sysadmin-002',
  topic: 'sysadmin',
  level: 'mid',
  q: 'Bạn cần viết unit file systemd cho một service nội bộ là ứng dụng Java (port 8080, chạy user appuser, cấu hình trong /etc/myapp/env). Bạn đặt cấu hình nào, đọc log bằng journalctl như thế nào, và nếu service restart liên tục thì điều tra theo thứ tự nào? Timer của systemd khác cron thế nào?',
  a: `**Tóm tắt:** Viết unit {{myapp.service}} trong {{/etc/systemd/system/}} với {{User=appuser}}, {{ExecStart}} chạy app ở chế độ foreground, {{EnvironmentFile=/etc/myapp/env}}, {{Restart=on-failure}}, {{RestartSec=5}}, {{LimitNOFILE=65536}}, {{After=network-online.target}} và {{Wants=network-online.target}}; sau khi sửa unit phải chạy {{systemctl daemon-reload}} rồi {{systemctl enable --now}}. Log xem bằng {{journalctl -u myapp.service}} với lọc thời gian, mức quan trọng và boot. Restart liên tục: xem {{systemctl status}} (trạng thái, exit code, số lần restart), {{journalctl}} tìm nguyên nhân (port, env, DB, OOM), sửa nguyên nhân rồi reset/start; không restart lặp vô tội. Timer systemd dùng unit .service + .timer, log vào journal, có {{Persistent=true}} để chạy bù khi máy tắt; cron đơn giản hơn nhưng ít phụ thuộc và log kém hơn.

### Hiểu nhanh
Hãy tưởng tượng systemd là "quản lý cửa hàng": nó biết cửa hàng (service) nào mở trước, ai làm việc (user), quyển sổ công việc (unit file) mô tả việc cần chạy, và nếu cửa hàng tắt thì có tự mở lại hay không. journalctl là sổ nhật ký chung của hệ thống, ghi rõ ai (unit) nói gì và khi nào. Cron là "người bấm giờ" đơn giản theo lịch; timer của systemd là người bấm giờ gắn với systemd, có log và bù lịch tốt hơn.

### Thuật ngữ (giải thích từ gốc)
- **Unit file**: file cấu hình mô tả một dịch vụ, mount point, timer... Các mục [Unit], [Service], [Install]. Systemd đọc khi khởi động và khi bạn chạy {{daemon-reload}}.
- **Target**: nhóm unit, ví dụ {{multi-user.target}} (máy ở trạng thái đa người dùng, bình thường), {{graphical.target}} (có giao diện). {{WantedBy=multi-user.target}} nghĩa là "bật khi vào target đó".
- **daemon-reload**: báo systemd đọc lại unit file mới, không restart service. Quen thuộc nhưng dễ quên: sửa xong unit mà không reload thì systemd vẫn dùng bản cũ.
- **Foreground**: ứng dụng chạy chính trong tiến trình của unit, systemd theo dõi trực tiếp. Nếu app tự background (fork), systemd khó biết kết thúc; nên dùng app foreground hoặc đúng loại unit ({{Type=simple}}, {{Type=exec}}, {{Type=forking}}).
- **Restart=on-failure**: chỉ tự khởi động lại khi kết thúc không thành công (mã thoát khác 0, bị tín hiệu lỗi, timeout). {{Restart=always}} khởi động lại cả khi thoát normal.
- **RestartSec**: chờ bao nhiêu giây trước khi khởi động lại, tránh vòng khởi động quá nhanh làm nghẽn CPU/ổ.
- **LimitNOFILE**: giới hạn số file descriptor (mở file/socket) tối đa mỗi process. App Java mở nhiều kết nối/ file log có thể vượt mặc định và báo "Too many open files".
- **journalctl**: công cụ đọc log journald (log hệ thống được ghi vào /run/log/journal hoặc /var/log/journal). Lọc theo unit, thời gian, mức ưu tiên, boot.
- **OnCalendar**: cú pháp lịch của timer, kiểu mỗi ngày 02:00:00 (ngày-tháng-giờ-phút-giây). {{Persistent=true}} bù lần chạy bị lỡ khi máy tắt.

### Ví dụ unit file
~~~text
[Unit]
Description=My internal Java service
After=network-online.target
Wants=network-online.target
StartLimitIntervalSec=60
StartLimitBurst=5

[Service]
Type=exec
User=appuser
Group=appuser
WorkingDirectory=/opt/myapp
ExecStart=/opt/myapp/bin/run.sh
EnvironmentFile=/etc/myapp/env
Restart=on-failure
RestartSec=5
LimitNOFILE=65536
StandardOutput=journal
StandardError=journal
SyslogIdentifier=myapp

[Install]
WantedBy=multi-user.target
~~~
Giải thích: {{Type=exec}} (systemd mới) cho biết exec thành công là unit active; nếu bản systemd cũ không có, dùng {{Type=simple}}. {{EnvironmentFile}} đọc các dòng KEY=value; không dùng câu lệnh shell, không có {{export}}, biến được truyền vào môi trường của process. {{StartLimitIntervalSec/Burst}} giới hạn số lần restart trong 60 giây (mặc định 5/10 giây) để vòng lặp không làm tốn tài nguyên; khi chạm giới hạn, unit dừng và cần {{systemctl reset-failed myapp}} sau khi sửa rồi mới start. {{After=...}} chỉ sắp xếp thứ tự khởi động, không đảm bảo service khác đã sẵn sàng; {{Wants=...}} là phụ thuộc yếu (có thể bỏ mà không hỏng unit). Nếu cần bắt buộc có dịch vụ kia, dùng {{Requires=}} nhưng hiểu nó có thể mang theo trạng thái.

Quy trình dùng:
~~~bash
sudo systemctl daemon-reload
sudo systemctl enable --now myapp.service
systemctl status myapp.service
journalctl -u myapp.service -b -n 200 --no-pager
~~~
{{enable}} tạo liên kết tự start lúc boot, {{--now}} bật ngay. Đừng dùng {{systemctl restart}} sau mỗi lần sửa app nếu chỉ sửa config: {{reload}} nếu app hỗ trợ, nếu không mới restart.

### Đọc log journalctl
~~~bash
journalctl -u myapp.service -b -n 200 --no-pager
journalctl -u myapp.service -p err --since "2027-01-01 02:00:00" --until "2027-01-01 03:00:00"
journalctl -u myapp.service -f
journalctl -u myapp.service -o short-precise --utc
~~~
- cờ -b chỉ boot hiện tại; bỏ -b để xem tất cả (nếu journald lưu nhiều boot).
- cờ -p err lọc mức lỗi trở lên (err, crit, alert, emerg).
- {{--since/--until}} giới hạn thời gian; dùng giờ UTC khi so sánh nhiều server nếu log đã UTC.
- {{--follow}} follow (live). {{journalctl -o short-precise}} thêm mili-giây, hữu ích khi so timeline.

### Restart liên tục: điều tra theo thứ tự
1. Xem trạng thái và số lần restart: {{systemctl status myapp.service}} và {{systemctl show myapp.service -p ActiveState -p SubState -p ExecMainStatus -p NRestarts}}. "activating (auto-restart)" nghĩa là systemd đã thử lại; {{ExecMainStatus}} là mã thoát lần cuối (1 thường là app lỗi, 127 không tìm thấy lệnh, 134/139 liên quan tín hiệu/segfault).
2. Đọc log cuối: {{journalctl -u myapp.service -n 200 --no-pager}} tìm exception, "Address already in use", lỗi kết nối DB, lỗi cấu hình. Log app (nếu đi vào journal) thường có nguyên nhân trực tiếp.
3. Kiểm tra tài nguyên và cổng: {{ss -ltnp | grep 8080}} (ai đang giữ cổng), {{free -m}}, {{df -h}}, {{dmesg -T | tail -50}} (OOM/killed). Nếu app bị kill bởi OOM, status thường báo signal 9.
4. Kiểm tra user/quyền và env: {{systemctl show myapp.service -p User -p EnvironmentFile -p WorkingDirectory}}, {{ls -l /etc/myapp/env /opt/myapp/bin/run.sh}}, {{sudo -u appuser /opt/myapp/bin/run.sh}} để chạy tay xem lỗi (nhớ tắt service hoặc dùng cổng khác khi test).
5. Kiểm tra cú pháp unit: {{systemd-analyze verify myapp.service}}. Sửa unit rồi {{daemon-reload}}.
6. Sửa nguyên nhân, không chỉ restart: đổi env, sửa config, giải phóng cổng, tăng giới hạn file, chỉnh quyền. Rồi {{systemctl reset-failed myapp.service}} (nếu bị giới hạn restart) và {{systemctl start myapp.service}}. Theo dõi {{NRestarts}} về 0 và log bắt đầu.

Nếu app tự exit 0 sau vài giây nhưng bạn muốn nó luôn chạy, {{Restart=on-failure}} sẽ không restart; dùng {{Restart=always}} hoặc sửa app không exit sớm. Nếu app cần phụ thuộc DB sẵn sàng, thêm {{After=}}/{{Requires=}} đúng dịch vụ hoặc làm app có retry; {{After}} không làm chờ cổng DB sẵn sàng.

### Timer systemd khác cron thế nào
Timer cần hai file: {{myapp-batch.service}} (work, thường {{Type=oneshot}}, {{ExecStart=...}}) và {{myapp-batch.timer}} (lịch). Bật timer, không cần bật service (trừ khi bạn muốn chạy lúc boot). Ví dụ timer:
~~~text
[Unit]
Description=Run inventory batch daily

[Timer]
OnCalendar=*-*-* 02:00:00
Persistent=true
RandomizedDelaySec=300

[Install]
WantedBy=timers.target
~~~
Kiểm tra lịch: {{systemd-analyze calendar "*-*-* 02:00:00"}}; liệt kê: {{systemctl list-timers --all}}. Chạy tay: {{systemctl start myapp-batch.service}}.

Khác chính: cron chạy theo crontab của user và thường gửi kết quả qua mail, không có thứ tự phụ thuộc rõ ràng, log ít; timer chạy như service (có User/Group, giới hạn resource), log vào journal cùng format, có {{Persistent=true}} (bù lần chạy lỡ), {{RandomizedDelaySec}} (tránh tất cả máy chạy cùng lúc), và có thể giới hạn {{AccuracySec}}. Cron phù hợp job cực đơn giản, không cần log hệ thống/phụ thuộc. Timer phù hợp job cần chạy dưới user xác định, cần log, cần bù khi máy tắt, hoặc nằm trong chuỗi phụ thuộc với service khác. Cả hai đều dùng giờ hệ thống, nên đồng bộ thời gian (chrony/NTP) rất quan trọng.

### Lỗi hay gặp
- Sửa unit mà quên {{daemon-reload}}: systemd vẫn dùng bản cũ, bạn tưởng đã đổi nhưng không.
- Dùng {{Restart=always}} cho một job one-shot: nó có thể chạy lặp vô hạn. Chỉ dùng cho service sống lâu.
- Đặt {{RestartSec}} quá ngắn (1 giây) cho app lỗi cố định: vòng restart làm tốn CPU/log; dùng 5–30 giây và giới hạn burst.
- Timer bật cả service và timer: service có thể chạy lúc boot và timer chạy cùng lúc, gây hai instance. Chọn một cơ chế, hoặc dùng khóa (flock) nếu thật sự cần.
- Giả định {{After=mysql.service}} là chờ DB sẵn sàng: nó chỉ sắp xếp khởi động, không chờ cổng/trạng thái. App cần retry hoặc health check.

### Ví dụ đời thực
Triệu chứng: trên 40 server của HƯ CẤU, service {{inventory}} (Java, port 8080) sau khi migration cấu hình báo "activating (auto-restart)" mỗi 5 giây, không có ai xử lý. Điều tra: {{systemctl status}} cho thấy unit ở trạng thái activating (auto-restart) và app thoát mã 1; {{systemctl show -p NRestarts}} tăng liên tục; log journal ghi "Could not find or read /etc/myapp/app.env". Chạy tay với user appuser báo cùng lỗi. Nguyên nhân: image mới đổi tên file env từ {{/etc/myapp/env}} sang {{/etc/myapp/app.env}}, nhưng unit vẫn trỏ đường cũ.

Cách xử lý: sửa {{EnvironmentFile}} trong unit, {{daemon-reload}}, {{reset-failed}}, {{start}}; kiểm tra {{journalctl}} có log khởi động và {{ss -ltnp}} thấy 8080. Trên 12 server bị ảnh hưởng, làm từng nhóm 10 server và theo dõi. Kết quả: service lên active trong khoảng 8 giây sau mỗi lần sửa, NRestarts về 0, không có request bị rơi vì traffic được chuyển từ server chưa healthy.

### Trả lời mẫu khi phỏng vấn
Tôi viết unit với [Unit] mô tả phụ thuộc và giới hạn restart, [Service] chỉ rõ user, thư mục làm việc, lệnh chạy foreground, file môi trường, chính sách restart và giới hạn file descriptor, [Install] chỉ target tự start. Sau khi sửa unit tôi luôn daemon-reload rồi enable --now, và kiểm tra status, NRestarts, ExecMainStatus. Log tôi đọc bằng journalctl theo unit, boot, mức lỗi và khoảng thời gian; nếu restart liên tục tôi tìm nguyên nhân trong log (port, env, database, OOM), kiểm tra cổng và tài nguyên, chạy tay bằng user của service để tái hiện, rồi sửa nguyên nhân và reset-failed trước khi start. Tôi không restart lặp vô tội vì vậy không biết lỗi gốc và có thể làm tốn tài nguyên. Timer systemd tôi dùng khi cần lịch, log journal, bù khi máy tắt hoặc chạy dưới user/giới hạn riêng; cron phù hợp job đơn giản nhưng kém tích hợp và log hơn.

> Senior tip: Hãy coi unit file là mã: kiểm tra bằng {{systemd-analyze verify}}, đặt {{Restart=on-failure}} kèm {{RestartSec}} và StartLimit để giới hạn vòng lặp, và luôn xem {{NRestarts}}/exit code trước khi sửa. Với job định kỳ, timer bật thay vì bật service, và dùng {{Persistent=true}} khi mất phiên là chấp nhận được; nhưng nhớ đồng bộ thời gian vì cron và timer đều dựa vào giờ hệ thống.
`,
  follow: [
    'Khi nào bạn chọn Restart=always thay vì on-failure, và điều gì có thể đi sai?',
    'Bạn đảm bảo timer chạy đúng một lần khi máy bị tắt trong lúc job đến hạn?',
    'Làm sao kiểm tra unit file cú pháp và quyền truy cập mà không cần restart production?'
  ],
  tags: ['Linux', 'systemd', 'unit', 'journalctl', 'timer']
},
{
  id: 'sysadmin-003',
  topic: 'sysadmin',
  level: 'senior',
  q: 'Bạn cần mở rộng dung lượng online cho một LV chạy XFS trên LVM (vm đang chạy, không downtime). Hãy mô tả quy trình pvcreate/vgextend/lvextend, khác biệt xfs_growfs với resize2fs, tình huống inode đầy khi df còn trống, và cách lập kế hoạch dung lượng theo tốc độ tăng. Không lặp lại câu chuyện file đã xoá vẫn giữ dung lượng.',
  a: `**Tóm tắt:** LVM chia đĩa thành các lớp: PV (physical volume, một vùng trên đĩa/partition), VG (volume group, kho các PV) và LV (logical volume, ổ ảo gắn vào hệ thống file). Muốn mở rộng online: tạo PV trên đĩa mới, thêm vào VG bằng {{vgextend}}, mở rộng LV bằng {{lvextend -L +size /dev/vg/lv}}, rồi mở rộng filesystem: XFS dùng {{xfs_growfs /mountpoint}} (ổ phải mounted, chỉ mở rộng được), ext4 dùng {{resize2fs /dev/vg/lv}} (có thể mở rộng khi mounted). XFS không shrink được. Khi {{df -h}} còn trống nhưng {{df -i}} 100%, là hết inode (metadata file), không phải hết dung lượng; cần xử lý theo loại filesystem và kế hoạch định lượng file nhỏ. Lập kế hoạch: theo dõi tốc độ tăng, đặt cảnh báo 70/80/90%, chừa headroom, cân nhắc snapshot và dung lượng cho metadata.

### Hiểu nhanh
Hãy tưởng tượng VG là một kho xăng lớn, PV là các bình xăng nối vào, LV là một bình chứa cụ thể lấy từ kho. Bạn muốn bình chứa lớn hơn: nối thêm bình mới vào kho (vgextend), rút thêm dung lượng từ kho vào bình chứa (lvextend), rồi mới "đổ" thêm vào hệ thống file (growfs/resize2fs). Nếu bình chứa đã đầy nhưng vẫn còn chỗ trong kho, lẽ ra có thể thêm; nếu hết "khe hở" để đặt file mới (inode), thêm bình xăng không giúp được.

### Thuật ngữ (giải thích từ gốc)
- **PV (Physical Volume)**: đơn vị cơ bản ở đĩa, thường là partition hoặc toàn đĩa, được khởi tạo bởi {{pvcreate}}. Nó chứa metadata LVM và không chứa filesystem.
- **VG (Volume Group)**: tập hợp nhiều PV, tạo ra một không gian dung lượng liên tục. {{vgs}} hiện thể tích, {{pvs}} cho biết PV nào nằm ở VG nào.
- **LV (Logical Volume)**: "ổ ảo" được cắt từ VG, gắn với filesystem. Độ dài LV bằng extents (khối nhỏ, thường 4MB). {{lvs}} hiện dung lượng và vị trí.
- **Extent**: khối phân bổ cơ bản trong VG (mặc định thường 4 MiB). {{lvextend -L}} dùng dung lượng, {{lvextend -l}} dùng số extent; dễ hiểu với -L.
- **Online growth**: mở rộng khi filesystem/LV đang gắn và có hoạt động. Nhiều trường hợp được hỗ trợ, nhưng phải hiểu điều kiện của filesystem và LVM.
- **Inode**: metadata của file (quyền, owner, kích thước, con trỏ dữ liệu). Mỗi file/đường dẫn cần inode. Hết inode không tạo được file mới dù còn dung lượng trống.
- **XFS**: filesystem có thể mở rộng online khi mounted, không shrink; inode count được quyết định khi tạo filesystem (không tăng theo lệnh grow). Ext4 có thể grow online và shrink offline (chỉ khi điều kiện an toàn), nhưng shrink phức tạp và không phải mặc định.

### Quy trình mở rộng online (XFS/LVM)
Giả sử LV là {{/dev/vg_data/data}}, gắn {{/data}}, đang XFS, và có đĩa mới {{/dev/nvme1n1}} (chưa dùng).
~~~bash
lsblk
pvs
vgs
lvs -a -o +devices
~~~
Kiểm tra đĩa mới chưa có signature/dữ liệu quan trọng: {{wipefs -n /dev/nvme1n1}} (chỉ xem, không xóa) và backup nếu không chắc. Sau đó:
~~~bash
pvcreate /dev/nvme1n1
vgextend vg_data /dev/nvme1n1
lvextend -L +500G /dev/vg_data/data
xfs_growfs /data
df -h /data
~~~
Giải thích: {{pvcreate}} đánh dấu đĩa là PV; {{vgextend}} thêm PV vào VG (có thể tăng ngay, không cần downtime); {{lvextend -L +500G}} tăng LV thêm 500GiB (dùng {{/dev/vg/lv}} hoặc đường dẫn cổ điển); {{xfs_growfs /data}} mở rộng filesystem XFS theo kích thước LV hiện tại, truyền điểm gắn (không phải thiết bị) và ổ phải mounted. {{lvextend -r}} (LVM mới) có thể tự resize filesystem sau khi mở rộng LV, nhưng tôi vẫn chạy lệnh filesystem rõ ràng để kiểm soát và log. Nếu filesystem là ext4: {{resize2fs /dev/vg_data/data}} (resize2fs nhận kích thước mới như đối số vị trí, không phải cờ -L; để tự theo kích thước LV hiện tại thì chỉ cần thiết bị). Ext4 grow online thường được hỗ trợ; shrink ext4 chỉ offline và cần kiểm tra dữ liệu, không mặc định làm.

Nếu LV nằm trên PV có thể mất phân vùng/đĩa, luôn ghi lại thứ tự: thêm PV → mở rộng VG → mở rộng LV → mở rộng FS → kiểm tra {{df}}, {{lvs}}, {{vgs}}. Nếu app ghi dữ liệu lớn, có thể nên làm trong cửa sổ ít traffic dù không strictly cần downtime; "online" không có nghĩa là không ảnh hưởng hiệu năng.

XFS không shrink: nếu muốn giảm dung lượng, phải tạo filesystem mới/migrate dữ liệu (hoặc dùng nâng cấp khác), không có lệnh shrink XFS tương đương. Ext4 shrink offline cần {{umount}}, {{e2fsck -f}}, {{resize2fs}} giảm, rồi mount; rủi ro và điều kiện phức tạp, nên kế hoạch thường là tăng chứ không giảm.

### Inode đầy khi df còn trống
Ví dụ: {{df -h /data}} 40% nhưng {{df -i /data}} 100%. Nguyên nhân: quá nhiều file nhỏ (index, log, session, file tạm) vượt số inode. Giải thích: inode là metadata riêng, không nằm trong khối dữ liệu file; mở rộng LV chỉ thêm block dữ liệu, không thêm inode (với XFS inode count fixed at mkfs; ext4 inode count cũng do mkfs quyết định, có thể điều chỉnh khi tạo filesystem bằng {{mkfs.ext4 -N}} hoặc -i ratio, nhưng không phải resize thường). Cách xử lý:
1. Xác định loại filesystem và số inode: {{df -i}}, {{xfs_info /data}} (XFS hiện inode count), {{dumpe2fs -h /dev/vg_data/data}} (ext4, chỉ khi unmounted hoặc đọc cẩn thận).
2. Tìm thư mục nhiều file: {{du -xhd1 /data | sort -h | tail}} và đếm file theo thư mục bằng lệnh trong khung bên dưới.
~~~bash
for d in /data/*; do
  printf "%s %s\n" "$d" "$(find "$d" -xdev | wc -l)"
done | sort -k2 -rn | head
~~~
3. Xử lý gốc: xoá/ngoại chuỗi file tạm, nén/định dạng lại, tách nhiều filesystem/LV nhỏ hơn, hoặc tạo filesystem mới với nhiều inode hơn và migrate dữ liệu. Với XFS, nếu inode count không đủ, thường phải tạo volume/filesystem mới với tham số tạo phù hợp (ví dụ {{mkfs.xfs -i size=...}} tuỳ phiên bản) và copy dữ liệu; không kỳ vọng grow thêm inode.
4. Nếu chỉ là file tạm/log, xoá đúng (không phải truncate file đang giữ) và kiểm tra lại; nếu process giữ file đã xoá, đó là vấn đề khác (nhưng câu này tôi không đi sâu vì đã có câu hỏi riêng).

Lưu ý: đừng nhầm "df -i 100%" với "df -h 100%"; chúng là hai nguồn lực khác nhau. Với hệ thống nhiều file nhỏ, kế hoạch dung lượng phải tính cả inode (số file) và block (dung lượng).

### Lập kế hoạch dung lượng
- Đo baseline: dung lượng dùng, số file/inode, tốc độ tăng mỗi ngày/tuần/tháng theo từng LV. Dùng {{df -h}}, {{df -i}}, {{du -sh}} (cẩn thận chi phí), logging/agent (Prometheus node_exporter, Zabbix) để có xu hướng.
- Đặt ngưỡng cảnh báo: 70% xem xét, 80% hành động, 90% khẩn; với inode, 70/80/90 tương tự. Chừa headroom (ví dụ 15-20% free) vì filesystem và snapshot/metadata cần chỗ.
- Tính thời gian hết: nếu đang 500GB/1TB và tăng 50GB/tháng, hết khoảng 10 tháng; nếu tăng 200GB/tháng, hết ~2,5 tháng → lên kế hoạch ngay. Cộng overhead snapshot (LVM snapshot dùng block chưa ghi trong VG, có thể đầy VG) và điều khoản ghi thêm.
- Kiểm tra VG còn trống: {{vgs}} kích thước/free; nếu VG đầy, cần thêm PV trước khi lvextend. Nếu LV đã dùng hết trong VG và không có PV trống, mở rộng VG là bắt buộc.
- Snapshot: LVM snapshot có thể dùng để backup/checkpoint trước thao tác rủi ro, nhưng snapshot cần dung lượng trong VG và có thể ảnh hưởng hiệu năng; snapshot không thay thế backup ngoài máy. Với XFS, snapshot qua LVM thì phải mount ro hoặc dùng quản lý phù hợp; đừng giả định snapshot tức thì không tốn chỗ.
- Cân nhắc thiết kế ban đầu: phân vùng cho từng workload (data, log, DB) để dễ mở rộng và tránh một LV đầy làm ảnh hưởng toàn bộ; dùng LVM thin provisioning một cách có ý thức (pool có thể đầy, cần theo dõi).

### Lỗi hay gặp
1. Chạy {{xfs_growfs}} với thiết bị thay vì điểm gắn, hoặc khi filesystem chưa mounted: lỗi hoặc không mở rộng đúng.
2. Tăng LV nhưng quên grow filesystem: {{df}} không đổi, app vẫn đầy.
3. Thêm PV nhưng VG không có free extents do đã dùng hết, hoặc đĩa mới đã có filesystem/ dữ liệu: {{pvcreate}} có thể phá dữ liệu; kiểm tra trước.
4. Coi {{df -h}} còn trống là còn dư cho mọi mục đích: inode, snapshot, reserved block (ext4 thường 5% dành cho root) có thể gây "No space left" dù df thấy dư.
5. Shrink XFS hoặc shrink ext4 khi chưa hiểu rủi ro: có thể mất dữ liệu; ưu tiên tăng và migrate.

### Ví dụ đời thực
Triệu chứng: server chạy index tìm kiếm trên HƯ CẤU, LV {{/dev/vg_data/data}} 92% (460/500GB), p99 tăng vì ghi/đọc chậm? Thực ra dung lượng gần đầy khiến log/DB chậm và có nguy cơ hết chỗ. Đội thêm đĩa 500GB, làm online: {{pvcreate}}, {{vgextend}}, {{lvextend -L +500G}}, {{xfs_growfs /data}}; sau đó {{df -h}} 500→1000GB, service tiếp tục chạy, không downtime. Thời gian khoảng 5 phút, có một nhịp I/O cao hơn vài phút.

Số phận thứ hai: ba tháng sau, {{df -h}} 45% nhưng {{df -i}} 100% vì index tạo hàng chục triệu file nhỏ. Thêm 500GB không giúp. Đội kiểm tra {{xfs_info}}, tìm thư mục {{/data/index/tmp}} có file tạm, xoá/an toàn, tách một LV/filesystem mới cho index với tham số inode phù hợp và migrate; thời gian nhiều giờ vì phải copy dữ liệu, nhưng chỉ trong cửa sổ chuẩn bị. Kết quả: inode về 60%, dung lượng 50%, không mất dữ liệu.

### Trả lời mẫu khi phỏng vấn
Tôi mô tả ba lớp LVM rồi quy trình: kiểm tra lsblk/pvs/vgs/lvs, pvcreate đĩa mới sau khi xác nhận không dữ liệu, vgextend thêm vào VG, lvextend tăng LV, rồi grow filesystem riêng: xfs_growfs với điểm gắn cho XFS, resize2fs với thiết bị cho ext4. Tôi nhấn XFS chỉ grow, không shrink; ext4 shrink phải offline và thận trọng. Với inode đầy, tôi phân biệt df -h và df -i, tìm thư mục nhiều file, xử lý file tạm hoặc tạo filesystem/migrate với nhiều inode hơn; thêm PV không giải quyết hết inode. Về kế hoạch, tôi theo dõi dung lượng và số file, đặt ngưỡng 70/80/90, chừa headroom, tính thời gian hết và dung lượng snapshot, và ưu tiên thiết kế phân vùng theo workload để mở rộng chủ động. Tôi cũng kiểm tra VG còn free và không giả định online growth không ảnh hưởng hiệu năng.

> Senior tip: Mở rộng LVM online thường nhanh và an toàn nếu đúng thứ tự PV → VG → LV → filesystem, nhưng hãy kiểm tra {{vgs}} free extents và xem snapshot/dữ liệu đang dùng. Với hệ thống file nhỏ, hãy lập kế hoạch inode ngay từ khi tạo filesystem; sau này thêm đĩa không thêm được inode với XFS và thường phải migrate.
`,
  follow: [
    'Khác nhau thế nào giữa lvextend -L và -l, và khi nào nên dùng -r?',
    'LVM snapshot cần gì để chạy an toàn và nó có thay thế backup ngoài máy không?',
    'Bạn làm gì nếu VG đã đầy nhưng không còn đĩa trống để thêm PV?'
  ],
  tags: ['Linux', 'LVM', 'XFS', 'ext4', 'disk', 'capacity']
},
{
  id: 'sysadmin-004',
  topic: 'sysadmin',
  level: 'senior',
  q: 'Bạn phải bảo mật truy cập SSH cho 100+ server Linux: key-only, tắt PermitRootLogin, fail2ban, bastion/jump host (ProxyJump), MFA, và SSH certificate do CA ký thay cho authorized_keys rải rác. Bạn thiết kế thế nào và thu hồi quyền khi nhân viên nghỉ?',
  a: `**Tóm tắt:** Thiết kế mục tiêu: người dùng dùng key/certificate, không mật khẩu; root không login trực tiếp; chỉ group/users được phép; MFA ở bastion hoặc qua PAM; traffic đi qua bastion/ProxyJump để server không mở ra Internet; dùng SSH CA ký certificate ngắn hạn, server chỉ tin CA (TrustedUserCAKeys), nên không cần phân phát authorized_keys cho 100 server. Khi nhân viên nghỉ: tắt tài khoản trong IdP, thu hồi certificate bằng KRL hoặc chờ hết hạn ngắn, gỡ khỏi nhóm/ bastion, kiểm tra session đang mở. fail2ban giảm thử mật khẩu nhưng không thay thế key-only và MFA. Với 100+ server, tự động hoá provisioning/rotation là bắt buộc.

### Hiểu nhanh
Hãy tưởng tượng 100 nhà (server) có mỗi nhà một danh sách khóa (authorized_keys) để ai được vào. Cách cũ: mỗi khi có người mới/nhân viên mới, nhân sự IT phải gắn khóa vào 100 nhà — dễ sót, dễ khóa sai, khó thu hồi. Cách mới: một "cơ quan cấp phép" (CA) ký giấy chứng nhận (certificate) cho từng người, và tất cả nhà chỉ tin cơ quan này; giấy có thời hạn và tên người/ nhóm. Người vào vẫn phải chứng minh khóa cá nhân, nhưng nhà không cần giữ danh sách khóa của từng người. Bastion là "điểm kiểm soát" chung: mọi người qua bastion (có MFA) mới vào các nhà bên trong, thuận lợi cho log và kiểm soát.

### Thuật ngữ (giải thích từ gốc)
- **SSH key**: cặp khóa công khai/private. Khóa công khai nằm trên server (authorized_keys), khóa private giữ trên máy người dùng. Server so khóa khi đăng nhập; không truyền private key qua mạng.
- **PasswordAuthentication**: cho đăng nhập bằng mật khẩu; dễ brute force và dễ lộ. Tắt sau khi đã đảm bảo key/certificate hoạt động.
- **PermitRootLogin**: có thể "yes" (root login), "prohibit-password" (root không mật khẩu, có key), "no" (không root login). Khuyến nghị no + một user quyền hạn rồi dùng sudo.
- **Bastion/jump host**: máy trung gian được cho vào Internet, server nội bộ chỉ mở cho bastion. {{ProxyJump}} (ssh -J) cho client chạy qua bastion một cách minh bạch; bastion không cần lưu shell của từng người nếu dùng ProxyJump, nhưng vẫn cần log.
- **MFA**: hai yếu tố, ví dụ khóa + mã TOTP/ passkey. SSH không có MFA "sẵn" cho mọi cấu hình; thường dùng PAM (TOTP) với {{AuthenticationMethods publickey,keyboard-interactive}} hoặc MFA ở bastion/IdP. Cần test kỹ để không khóa mình ngoài.
- **SSH Certificate Authority (CA)**: khoá chuyên dùng ký certificate cho user/host. Server có {{TrustedUserCAKeys}} (danh sách CA công khai) và chấp nhận certificate có principal/ thời hạn/ option. Certificate có thể gồm principal (tên người/nhóm), {{valid_before}}, critical options (ví dụ force-command, source-address).
- **KRL (Key Revocation List)**: danh sách thu hồi khóa/certificate do CA/bên vận hành tạo, server tải và dùng để từ chối. Thu hồi sớm hữu ích khi nghỉ việc/nghi ngờ lộ, ngay cả khi certificate còn hạn.
- **fail2ban**: đọc log (sshd) và ban IP tạm khi nhiều lỗi thử. Nó chống brute force thô, không chống attacker đã có key, và có thể ban nhầm IP hợp lệ nếu cấu hình sai; dùng whitelist/ignoreip và giới hạn thời gian.

### Cấu hình server an toàn (mẫu)
Đặt cấu hình trong file drop-in để dễ quản lý, ví dụ {{/etc/ssh/sshd_config.d/99-hardening.conf}} (kiểm tra sshd đọc drop-in theo cấu hình bản RHEL/Ubuntu; trên một số bản có {{Include}} ở đầu). Nội dung (text):
~~~text
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin no
PubkeyAuthentication yes
AllowGroups ssh-users
MaxAuthTries 3
LoginGraceTime 20
ClientAliveInterval 300
ClientAliveCountMax 2
X11Forwarding no
~~~
Sau khi sửa, kiểm tra syntax: {{sshd -t}}. Nếu OK, reload service ({{systemctl reload sshd}} trên RHEL, {{systemctl reload ssh}} trên Ubuntu; reload giữ session cũ, restart có thể ngắt). Kiểm tra đăng nhập mới từ terminal khác trước khi đóng session hiện tại. {{AllowGroups ssh-users}} yêu cầu tạo group/user phù hợp; đừng dùng {{AllowUsers}} với danh sách quá dài trên 100 server, dùng group/IdP. Tắt {{PermitRootLogin no}} và dùng user thường + sudo; nếu cần root tự động cho automation, dùng key riêng có giới hạn/force-command, không dùng root mật khẩu.

Với bastion: chỉ mở cổng 22 (hoặc port tùy chọn, nhưng port không phải biện pháp bảo mật chính) từ IP/ range quản lý, bật MFA, log toàn bộ, giới hạn người dùng, và cho server nội bộ chỉ chấp nhận kết nối từ bastion (security group/firewall). Với ProxyJump:
~~~bash
ssh -J user@bastion.example.com user@server101.internal
~~~
hoặc trong {{~/.ssh/config}}:
~~~text
Host server*
    ProxyJump user@bastion.example.com
~~~
Bastion nên chạy daemon có log/audit; nếu cần chứng minh phiên, dùng session recording/ audit. Đừng bật agent forwarding qua bastion nếu không cần (nguy cơ bị lạm dụng); ProxyJump giữ kết nối ở tầng SSH, không cần forward agent.

### SSH certificate thay authorized_keys
Cơ chế: tạo CA user (không phải CA host) trên máy kiểm soát; CA đó ký public key của mỗi người dùng (user certificate); server chỉ cần CA công khai trong {{TrustedUserCAKeys}}. Certificate gồm principal, thời hạn, có thể options. Khi login, sshd kiểm tra chữ ký certificate, principal có được cho phép (Match/ AuthorizedPrincipalsFile hoặc trusted CA + principal), và option. Với 100 server, chỉ cần triển khai CA công khai (một file) và policy principal, không gắn từng khóa người dùng. CA private key phải bảo mật (HSM/ kho bảo mật, hạn chế truy cập), không nằm trong repo.

Bước khái niệm:
1. Tạo CA: {{ssh-keygen -t ed25519 -f ca_user -C "user CA"}}. Công bố {{ca_user.pub}} cho các server (qua Ansible/ config).
2. Ký khóa người dùng: {{ssh-keygen -s ca_user -I "user-1" -n "alice,ssh-users" -V +8h alice.pub}} (thời hạn ngắn; có thể thêm -O source-address, -O force-command nếu cần). Kiểm tra: {{ssh-keygen -Lf alice-cert.pub}}.
3. Server chấp nhận: {{TrustedUserCAKeys /etc/ssh/ca_user.pub}} và (tùy cấu hình) {{AuthorizedPrincipalsFile}} hoặc dùng principal khớp. Cần đảm bảo client trình bày certificate: đặt file {{alice-cert.pub}} cạnh khóa (ssh tự dùng certificate cùng tên khi khóa đó được tải, hoặc chỉ định rõ trong cấu hình SSH); sshd kiểm tra chữ ký, principal và option.
4. Thu hồi: tạo KRL chứa khóa/certificate cần thu hồi, phân phối KRL (hoặc dùng short expiry). Khi nghỉ: disable tài khoản IdP, gỡ khỏi group/bastion, revoke (KRL) hoặc chờ hết hạn ngắn; kiểm tra session và log. Với certificate ngắn hạn (8-24h), chờ hết hạn thường đủ; KRL khi cần ngay.

Lưu ý kỹ thuật: certificate phải được client và server hỗ trợ (OpenSSH); principal có thể là tên người và/hoặc nhóm; nếu dùng {{AuthorizedPrincipalsFile}} phải khớp đúng. Host certificate (CA host) giúp tránh lỗi host key khi thêm server, nhưng cần quản lý trust/ known_hosts; đừng tắt kiểm tra host key toàn cục. Với automation, dùng key/certificate có giới hạn và log, không chia sẻ private key của người dùng.

### fail2ban và MFA
fail2ban cấu hình đọc log sshd, ban IP sau N lỗi trong T thời gian. Với key-only, brute force mật khẩu ít hiệu quả hơn, nhưng vẫn có thử key/scan; fail2ban có thể giảm noise. Cảnh báo: ban cả IP nội bộ/ quản lý nếu log sai; dùng {{ignoreip}}, {{bantime}}, {{findtime}} hợp lý, và theo dõi ban. Nếu server ở cloud, security group/ WAF cũng là lớp bảo vệ; fail2ban không thay thế firewall. MFA: nếu yêu cầu MFA cho tất cả, cấu hình PAM TOTP và {{AuthenticationMethods}}; test từ nhiều mạng, có phương án khôi phục (break-glass) được bảo vệ và log. Bastion có MFA dễ hơn vì một điểm; nếu server trực tiếp cũng MFA thì mỗi lần SSH phải làm bước MFA, có thể gây ma sát và lỗi người dùng. Với 100+ server, mô hình phổ biến: bastion có MFA, server nhận key/certificate từ bastion/ proxy, hoặc IdP/SSM/ Teleport tùy môi trường.

### Lỗi hay gặp
1. Bật {{PasswordAuthentication no}} trước khi kiểm tra key login: tự khóa mình ngoài. Giữ session, dùng console/ IPMI, test từ một user khác.
2. Quên {{sshd -t}} hoặc reload thay vì restart: cấu hình sai có thể chặn login; reload thường an toàn hơn nhưng vẫn test.
3. Dùng {{PermitRootLogin yes}} vì "tiện": root không nên login trực tiếp; dùng user + sudo.
4. Phân phát authorized_keys bằng tay/ script không kiểm soát: khó thu hồi, dễ khóa người đã nghỉ. Dùng CA/ IdP/ configuration management.
5. fail2ban ban IP nhà phát triển/ VPN khi log format hoặc IP thật không đúng: dùng whitelist, giám sát, có cách gỡ ban.
6. Tắt kiểm tra host key trên automation để "cho nhanh": tăng rủi ro MITM; dùng known_hosts/ host certificate và kiểm tra fingerprint.

### Ví dụ đời thực
Triệu chứng: HƯ CẤU có 120 server, mỗi server có authorized_keys do script cũ gắn; nhân viên mới được gắn khóa, nhân viên nghỉ vẫn còn khóa trên vài máy, audit yêu cầu thu hồi trong 24 giờ. Cấu hình hiện cho phép mật khẩu và root login qua bastion không MFA.

Điều tra: đếm khóa, so với danh sách nhân viên, phát hiện 4 khóa cũ; log SSH có nhiều thử thất bại từ một IP. Đội chuẩn bị CA user, triển khai {{TrustedUserCAKeys}} và cấu hình hardening trên 120 server bằng Ansible (serial 10%), bật MFA ở bastion, chuyển luồng qua ProxyJump. Ban đầu họ giữ thời hạn 24h, sau đó 8h cho người thường. Sau khi xác nhận login mới hoạt động trên nhóm canary, họ tắt password/ root trên toàn bộ. Nhân viên nghỉ: tắt tài khoản IdP, gỡ group, tạo KRL cho certificate và phân phối; kiểm tra log không còn phiên. Kết quả: 120 server chỉ tin CA, không cần authorized_keys rải rác; thời gian thu hồi quyền từ "có thể vài ngày" xuống khoảng 1 giờ (trừ phiên đang mở, cần xử lý riêng); số lỗ hổng mật khẩu giảm tới 0 theo scan cấu hình.

### Trả lời mẫu khi phỏng vấn
Tôi thiết kế theo lớp: key/certificate không mật khẩu, root không login trực tiếp, chỉ group được phép, MFA ở bastion hoặc PAM, và traffic qua bastion/ProxyJump để server không mở Internet. Với 100+ server, tôi dùng SSH CA ký certificate ngắn hạn và server chỉ tin CA, thay vì phân phát authorized_keys; khi nghỉ, tắt IdP/ nhóm, thu hồi bằng KRL hoặc chờ hết hạn, và kiểm tra session. fail2ban chỉ giảm brute force, không thay thế MFA/key. Tôi triển khai bằng Ansible theo nhóm, kiểm tra sshd -t và login canary trước khi đổi toàn bộ, giữ console/ IPMI và một session dự phòng. Tôi cũng chú ý log/audit bastion, không dùng agent forwarding cần thiết, và không tắt kiểm tra host key.

> Senior tip: Với nhiều server, giá trị lớn không nằm ở một cấu hình sshd mà ở quy trình: CA ngắn hạn, provisioning tự động, thu hồi nhanh, và bastion có MFA/log. Đừng để "khóa khẩn" (break-glass) là khóa không kiểm soát; hãy bảo vệ, log và kiểm tra mỗi lần dùng.
`,
  follow: [
    'Certificate ngắn hạn và KRL khác nhau thế nào khi thu hồi quyền ngay?',
    'Bạn đảm bảo bastion không trở thành điểm yếu duy nhất và có log đủ cho audit?',
    'Khi nào bạn vẫn cần authorized_keys thay vì SSH certificate?'
  ],
  tags: ['SSH', 'security', 'bastion', 'certificate', 'fail2ban', 'MFA']
},
{
  id: 'sysadmin-005',
  topic: 'sysadmin',
  level: 'senior',
  q: 'Bạn quản lý 200 server Linux (RHEL 9 và Ubuntu) cần patch management: phân nhóm, môi trường thử, lịch bảo trì, kernel live patch (kpatch/Livepatch) và giới hạn, reboot có kiểm soát, rollback, báo cáo tuân thủ cho audit. Bạn thiết kế quy trình thế nào?',
  a: `**Tóm tắt:** Patch management là vòng đời: inventory và ánh xạ tài nguyên → đánh giá CVE/risk → baseline và nhóm → thử trên staging/mô phỏng → canary → áp có kiểm soát theo cửa sổ → xác minh → báo cáo tuân thủ. Kernel live patch (kpatch trên RHEL, Canonical Livepatch trên Ubuntu) vá một số lỗi kernel trong RAM mà không reboot, nhưng không phải mọi CVE/kernel/module và không thay thế reboot khi cần. Reboot phải làm có kế hoạch: lấy node khỏi load balancer, chờ deregistration, reboot, boot, health check, đưa lại; có snapshot/backup và kernel cũ để rollback; audit cần bằng chứng: ai, khi nào, bản vá nào, CVE, ngoại lệ có hạn.

### Hiểu nhanh
Hãy tưởng tượng 200 nhân viên (server) cùng dùng một bộ quy trình (phần mềm hệ thống). Không thể gọi cả 200 cùng lúc để "cập nhật" vì một thay đổi xấu làm hết ngừng việc. Ta thử trên 1–2 người, rồi 10%, rồi 100%, mỗi bước kiểm tra xem có vấn đề gì. Livepatch giống sửa quy trình đang chạy mà không cho nghỉ việc, nhưng không sửa được mọi lỗi và đôi khi phải cho nghỉ (reboot) để nạp bản sửa mới.

### Thuật ngữ (giải thích từ gốc)
- **CVE**: định danh lỗ hổng bảo mật; **CVSS**: điểm mức nghiêm trọng (thang 0–10). Không nên chỉ nhìn CVSS: cũng cần mức độ phơi nhiễm (có Internet/ dữ liệu nhạy cảm) và có exploit thực tế hay không.
- **Patch baseline**: tập bản vá/cấu hình được chấp nhận cho một nhóm; có thể tự động cho critical, có phê duyệt cho mức cao hơn.
- **Maintenance window**: cửa sổ bảo trì đã thông báo; có on-call và kế hoạch hồi sinh. **Canary**: nhóm nhỏ trước để phát hiện lỗi trước khi áp toàn bộ.
- **Live patch/kpatch**: vá lỗi kernel trong bộ nhớ mà không reboot (thay hàm/khung code kernel đang chạy). **Canonical Livepatch** là dịch vụ livepatch của Ubuntu. Giới hạn: chỉ một số CVE/loại lỗi, có thể không patch được module nạp sau, thay đổi cấu trúc/kernel, hoặc lỗi cần reboot; phải kiểm tra trạng thái livepatch và tài liệu của từng kernel.
- **Reboot có kiểm soát**: bỏ node khỏi load balancer/ăng thư, chờ traffic rút (deregistration delay), dừng/giảm tải, reboot, kiểm tra boot và health, đưa lại. Với DB/stateful, không rolling đơn giản; dùng standby/switchover/backup và kế hoạch riêng.
- **Rollback**: quay lại phiên bản/package/config trước; kernel cũ còn trong boot menu, package rollback (ví dụ {{dnf history undo}} trên RHEL, gói cũ trên Ubuntu) có thể không hoàn tác config/DB; snapshot/backup an toàn hơn nhưng cần test. Migration DB phải forward-compatible (expand/contract) để app cũ/mới chạy cùng.
- **Tuân thủ audit**: CIS Benchmark, ISO 27001, PCI DSS… Bằng chứng thường cần: danh sách server, patch level, ngày, CVE, phương pháp (live/reboot), người/quy trình, ngoại lệ có owner/ngày hết hạn/điều kiện bù. Audit không chỉ hỏi "đã patch chưa" mà hỏi "làm sao biết và chứng minh".

### Quy trình đề xuất
1. Inventory và phân nhóm: 200 server theo OS (RHEL 9/Ubuntu 22.04/24.04), role (web/app/db/batch), env (prod/staging), cấp dữ liệu/rủi ro. Dùng Ansible facts, CMDB/asset management; mỗi nhóm có policy patch khác nhau (prod: canary + cửa sổ; staging: nhanh hơn; dev: tự do hơn). Nhóm có kernel/ driver riêng (GPU, giấy, NAS) cần xét riêng.
2. Đánh giá: quét CVE/feed, lọc theo version đang chạy, exposure, CVSS, có exploit; ưu tiên critical/security và lỗi có thể khai thác. Xếp hạng theo risk chứ không chỉ số; ghi lý do ưu tiên/hoãn. Nếu không có scanner, ít nhất dùng danh sách CVE/ bản vá bảo mật của nhà cung cấp và cảnh báo.
3. Test: staging cùng app, driver, kernel, cấu hình; chạy test app, smoke, hiệu năng, test reboot/livepatch; kiểm tra tương thích (glibc, thư viện, module). Không có staging thì dùng canary nhỏ với theo dõi nặng và khả năng rollback nhanh.
4. Cửa sổ và canary: lịch ví dụ Chủ nhật 01:00–04:00, thông báo, on-call; canary 1–5 node (hoặc 5–10%), theo dõi error/latency/resource 30–60 phút; nếu ổn áp đợt tiếp (serial 10% hoặc từng node có LB). Có hạn ngạch giờ/ số node lỗi để dừng.
5. Áp: dùng công tuỳ môi trường (Ansible, Red Hat Satellite, Landscape/Ubuntu Pro, apt/dnf). Ưu tiên idempotency, serial, max_fail_percentage, throttle; log từng node. Với kernel: thử livepatch nếu CVE được hỗ trợ; nếu cần reboot, thực hiện theo quy trình có kiểm soát. Tránh patch toàn bộ một lúc khi chưa hiểu thay đổi.
6. Xác minh: service healthy, app smoke, version patch ({{rpm -q}}/{{dpkg -l}}), kernel ({{uname -r}}), cần reboot không (ví dụ {{needs-restarting -r}} trên RHEL, flag reboot-required trên Ubuntu), log, monitoring. Nếu lỗi: giữ nguyên/ rollback, mở incident, không tiếp tục đợt.
7. Báo cáo: coverage, patch level, CVE còn lại, ngoại lệ, thời gian; gửi audit/ nhà quản lý; lặp định kỳ và theo dõi xu hướng (số server cũ, số CVE critical chưa patch, thời gian patch trung bình).

### Live patch: dùng đúng chỗ
Livepatch hữu ích cho lỗi kernel/memory corruption cần vá ngay mà không downtime. Nhưng: (a) không phải CVE nào cũng được hỗ trợ; (b) có thể không vá được module/driver/ thay đổi kiến trúc, hoặc vẫn cần reboot; (c) phải theo dõi trạng thái livepatch và kernel, vì patch có thể hết hạn/ cần nạp lại; (d) không dùng livepatch như bằng chứng rằng "không bao giờ reboot" nếu quy trình yêu cầu patching theo chu kỳ. Cách thực hành: đánh giá CVE → xem nhà cung cấp có livepatch hỗ trợ → áp livepatch cho nhóm có thể → còn lại theo lịch reboot; ghi rõ node nào live, node nào reboot, vì sao. Với 200 server, tránh tất cả cùng lúc; chia đợt.

### Reboot có kiểm soát và rollback
Với web/app stateless: bỏ khỏi LB → chờ deregistration/traffic rút → (nếu cần) stop app/giảm tải → reboot → boot → kiểm tra service/health → đưa lại LB → theo dõi. Với DB: kế hoạch riêng (standby, switchover, backup, tránh split-brain); không reboot DB khi chưa hiểu replication/quorum. Giữ kernel cũ (ví dụ giới hạn số kernel trên RHEL) để chọn cũ trong GRUB nếu kernel mới lỗi; snapshot/VM image/backup trước khi patch khi rủi ro cao; package/config rollback theo từng bước đã test. Rollback không phải lúc nào cũng xanh: config/DB có thể không quay lại; vì vậy minimize change, test, và có "abort" criteria.

### Lỗi hay gặp
1. Patch tất cả server cùng lúc: một lỗi tương thích làm dừng cả hệ thống; thiếu canary/serial.
2. Coi livepatch là đủ cho mọi CVE: nhiều lỗi cần reboot/ module/ firmware; không kiểm tra hỗ trợ.
3. Không kiểm tra kernel cũ/ initramfs: kernel mới boot lỗi mà không có cách quay lại.
4. Rollback package nhưng không rollback config/DB, hoặc migration không tương thích ngược.
5. Báo cáo "đã patch" nhưng không có bằng chứng/ ngoại lệ; audit không chấp nhận.
6. Không có on-call/ cửa sổ rõ ràng, patch vào giờ cao điểm hoặc khi không ai xử lý sự cố.

### Ví dụ đời thực
Triệu chứng: HƯ CẤU có 200 server (RHEL 9 và Ubuntu); một CVE kernel critical được công bố, security yêu cầu patch trong 7 ngày. Đội chưa có quy trình thống nhất, mỗi server dùng script riêng, có 12 máy chưa nằm trong inventory.

Điều tra: quét lại đưa 12 máy đó vào inventory, tổng 200 máy; 150 trong nhóm web/app stateless, 50 DB/ batch có đặc thù; scanner cho thấy CVE có mức cao, có exploit, nhưng một phần không cần kernel. Đội dựng baseline, test trên staging 10 máy, canary 5 máy web, theo dõi 60 phút; 4 máy không lỗi, tiếp tục theo đợt 10%. 12 máy cần reboot (không được livepatch hỗ trợ), 3 máy cần cài lại initramfs/driver; một máy boot kernel mới lỗi, quay lại kernel cũ rồi sửa initramfs.

Kết quả: trong 7 ngày, 190/200 máy áp patch (10 máy chờ cửa sổ tiếp theo có kế hoạch); 0 request production bị rơi do canary; thời gian mỗi máy trung bình 25–40 phút, tổng cửa sổ 4 giờ; audit nhận báo cáo coverage, CVE, phương pháp, ngoại lệ và log. Sự cố 1 máy rollback trong 15 phút, không ảnh hưởng người dùng vì đã bỏ khỏi LB. Đội chuẩn hóa thành playbook và cảnh báo server cũ.

### Trả lời mẫu khi phỏng vấn
Tôi thiết kế theo vòng đời: inventory/ nhóm theo OS/role/env, đánh giá CVE theo exposure và exploit, baseline, test staging, canary rồi áp serial trong cửa sổ, xác minh version/kernel/ cần reboot, và báo cáo coverage/ CVE/ ngoại lệ cho audit. Với kernel, tôi dùng livepatch (kpatch/ Canonical Livepatch) cho CVE được hỗ trợ để giảm reboot, nhưng nhấn mạnh không phải mọi CVE/ module và vẫn có máy cần reboot; reboot tôi làm bỏ node khỏi LB, chờ traffic rút, reboot, health check, đưa lại, có kernel cũ/ snapshot/ backup để rollback và tiêu chí dừng. Tôi không patch tất cả cùng lúc, không coi rollback package là xóa config/ DB, và luôn có on-call/ bằng chứng. Với DB/ stateful, kế hoạch riêng.

> Senior tip: Patch là quản lý risk, không phải "cài hết". Hãy tách livepatch/ reboot, đặt canary và tiêu chí dừng/ rollback, và lưu bằng chứng theo server. Ngoại lệ cần owner, hạn và điều kiện bù; audit sẽ hỏi "làm sao biết" chứ không chỉ "đã patch chưa".
`,
  follow: [
    'Livepatch và reboot khác nhau ở điểm nào, và khi nào bạn chọn mỗi cách?',
    'Bạn thiết kế kế hoạch reboot cho một server DB/ stateful không downtime như web stateless?',
    'Audit yêu cầu bằng chứng gì cho patch management và bạn cung cấp thế nào?'
  ],
  tags: ['Linux', 'patch management', 'CVE', 'kernel', 'reboot', 'compliance']
},
{
  id: 'sysadmin-006',
  topic: 'sysadmin',
  level: 'mid',
  q: 'Server Linux báo chậm, p99 tăng, CPU/RAM không rõ nguyên nhân. Bạn dùng iostat -x (await, r_await/w_await, aqu-sz, %util), vmstat (wa), iotop, pidstat -d để phân biệt disk chậm với ứng dụng ghi nhiều, và đánh giá khác nhau thế nào giữa SSD/NVMe và HDD?',
  a: `**Tóm tắt:** Đo I/O theo bậc: thiết bị ({{iostat -x}} cho await, r_await/w_await, aqu-sz, %util, IOPS/throughput), hệ thống ({{vmstat 1}} cho wa, r/b, swap), process ({{iotop}} để thấy PID ghi/đọc, {{pidstat -d 1}} để thấy KB đọc/ghi theo process), rồi app (log, DB fsync, flush). Disk chậm thường có await/aqu-sz cao, throughput thấp, có thể %util thấp/cao; app ghi nhiều thường có throughput cao từ một process, await thấp, %util 100 (nhất là NVMe/SSD). Với SSD/NVMe, %util không phải thước đo nghẽn đáng tin; dùng await/queue/IOPS/latency và baseline, vì thiết bị phục vụ nhiều yêu cầu song song. HDD %util gần 100 thường là saturated. Lỗi hay gặp: chỉ nhìn %util, chỉ iostat không biết ai ghi, restart trước khi đo, bỏ qua page cache/ writeback và giới hạn cgroup/ lưu trữ cloud.

### Hiểu nhanh
Hãy tưởng tượng I/O là dòng người ra vào một tòa nhà. Disk là cầu thang/ cửa ra; await là thời gian trung bình một người phải chờ đến lượt; aqu-sz là số người đang xếp hàng; throughput là số người/giây; %util là tỷ lệ thời gian cửa thang có người qua. Nếu cầu thang chậm (await/queue cao, người/giây thấp) → thiết bị/ đường truyền chậm. Nếu quá nhiều người (throughput cao, một nhóm chiếm phần lớn) → ứng dụng/process tạo quá nhiều I/O, cầu thang có thể vẫn "đông" nhưng không phải cầu thang hỏng. Với SSD/NVMe, nhiều thang máy/ luồng song song, nên "cửa thang bận 100%" không nhất thiết nghẽn; phải xem thời gian chờ và hàng đợi.

### Thuật ngữ (giải thích từ gốc)
- **I/O wait (wa)**: phần CPU rảnh vì chờ I/O hoàn tất; không phải chắc chắn đĩa chậm (có thể mạng/NFS/ storage).
- **await**: thời gian trung bình một yêu cầu I/O ở trên thiết bị (chờ hàng đợi + phục vụ), thường tính bằng ms. r_await/w_await là đọc/ghi riêng.
- **aqu-sz**: số yêu cầu trung bình trong hàng đợi của thiết bị; cao = nhiều yêu cầu chờ.
- **%util**: % thời gian thiết bị có ít nhất một yêu cầu hoạt động. HDD gần 100 thường bão hòa; SSD/NVMe có thể 100% mà vẫn còn năng lực/nhịp p99 thấp, nên không dùng một mình.
- **IOPS/throughput**: số yêu cầu/giây và byte/giây; workload mix (đọc/ghi, block size, sequential/random) quan trọng.
- **iotop**: công cụ theo process để thấy process nào đọc/ghi I/O; {{iotop -o}} chỉ hiện đang hoạt động, {{iotop -P}} theo PID.
- **pidstat -d**: thống kê I/O theo process (KB đọc/ghi mỗi giây, tùy phiên bản có thêm cột); hữu ích khi iotop không available hoặc cần số liệu định kỳ.
- **vmstat**: bảng tóm tắt hệ thống; cột wa là I/O wait, r/b là hàng đợi chạy/blocked, si/so là swap in/out.

### Đo theo bậc
~~~bash
iostat -x 1 5
iostat -x -m 1 5
vmstat 1 5
iotop -o -P
pidstat -d 1 5
~~~
Đọc {{iostat -x}}:
- {{await}} cao + {{aqu-sz}} cao + throughput thấp → thiết bị/ hàng đợi nghẽn hoặc latency storage cao.
- Throughput cao, một process tạo phần lớn, {{await}} thấp → application/ process ghi nhiều; kiểm tra app/ DB/ log.
- {{%util}} 100 trên HDD → thường saturated; trên NVMe/SSD, xem await/queue/IOPS và latency, không kết luận vội.
- Có cột {{r_await}}/{{w_await}} tách đọc/ghi; ghi lớn (log, DB WAL) có thể khác đọc.
- Dùng {{/ -m}} để xem MB/s; {{/ -x}} là extended statistics. Nếu có nhiều thiết bị/ partition, nhìn đúng device backing FS ({{df}}/{{lsblk}}).

{{vmstat 1 5}}: {{wa}} cao là man mác I/O wait; kết hợp {{iostat}}/{{iotop}}. {{si/so}} swap đáng lo (swap I/O). {{r/b}} cho hàng đợi chạy/blocked, không thay thế iostat cho disk.

{{iotop -o -P}}: tìm PID/ command ghi/đọc nhiều; nếu là Java app, xem log level/ appender, DB client, backup/ indexing; nếu là backup/ rsync, có thể là job kế hoạch. {{pidstat -d 1 5}} cho số liệu theo process theo giây, giúp biết tải có ổn định hay spike. Kết hợp với app metrics: latency, error, log rate, DB checkpoint/WAL, fsync count.

### Phân biệt disk chậm vs app ghi nhiều
| Dấu hiệu | Nghi ngờ | Cách xác nhận |
|---|---|---|
| await/ aqu-sz cao, throughput thấp | Thiết bị/ storage chậm, lỗi/ hao mòn, controller/ RAID | SMART ({{smartctl -a}}), firmware, topology, test fio/ độ trễ, xem nếu nhiều app cùng tắc |
| Throughput cao, một process, await thấp | App/ job ghi/đọc nhiều (log, backup, index) | {{iotop}}/{{pidstat -d}}, app metrics, giới hạn/ ngừng job thử |
| %util 100 nhưng await thấp trên NVMe | Có thể không nghẽn; %util không đại diện | IOPS/latency/ queue, workload mix, benchmark baseline |
| wa cao nhưng iostat disk thấp | I/O qua mạng/NFS/ storage từ xa, hoặc chờ khác | Kiểm tra mạng/ NFS/ multipath/ cgroup/ cloud limit |
| Swap nhiều (si/so) | Memory pressure/ swap | {{free -m}}, {{vmstat}}, mức dùng RAM/ swap; không chỉ đọc disk |

Nhớ: page cache có thể làm ghi trông "nhanh" lúc đầu rồi writeback muộn; iostat có thể thấy writeback sau đó. Nếu app ghi buffered, I/O có thể dồn; nếu dùng fsync/ O_DIRECT, quan sát trực tiếp hơn. Container/ cgroup có thể có {{io.max}}/ throttling; cloud EBS có giới hạn throughput/ IOPS/ burst credits. Đừng kết luận chỉ từ một khối iostat ở trung bình; dùng nhiều lần/ interval ngắn và so sánh baseline.

### SSD/NVMe và HDD
- **HDD**: thân máy/ đầu đọc/ghi, seek/ rotational latency; throughput theo block size/ sequence; %util 100 thường là nghẽn, await/ queue phản ánh rõ. Nhiều IOPS random nhỏ kém.
- **SSD/NVMe**: flash/ nhiều queue/ parallel, IOPS cao, latency thấp; %util là % thời gian có I/O outstanding, có thể 100% trong khi queue/ latency vẫn chấp nhận, hoặc nghẽn do QoS/ controller/ giao thức (PCIe/ NVMe) chứ không phải "flash đầy". Đo p99/p999 latency, queue depth, IOPS theo workload, nhiệt độ/ độ bền (TBW/ SMART) nếu liên quan.
- Đừng so %util trực tiếp giữa HDD và SSD như cùng một thước; hãy đặt baseline theo workload và thiết bị. Với NVMe, xem cả latency p99 và queue; với HDD, xem seek/ queue/ throughput.

### Lỗi hay gặp
1. Chỉ nhìn {{%util}} và kết luận disk đầy/ chậm; trên SSD/NVMe %util có thể gây hiểu sai.
2. Chỉ chạy iostat một lần/ trung bình dài, bỏ qua spike; dùng interval ngắn và nhiều lần.
3. Không xác định process/ app: sửa disk/ nâng cấp khi thực ra app log/ backup/ DB ghi quá nhiều.
4. Bỏ qua page cache/ writeback, fsync, cgroup/ cloud limit, storage network.
5. Restart/ scale app trước khi thu bằng chứng; mất dấu vết và có thể làm nặng thêm.

### Ví dụ đời thực
Triệu chứng: service Java trên HƯ CẤU báo p99 2 giây, CPU bình thường, RAM đủ, không có lỗi ứng dụng rõ ràng. Điều tra: {{vmstat 1 5}} cho wa ~25%; {{iostat -x 1 5}} cho {{nvme0n1}} await ~40 ms, aqu-sz ~12, %util ~95, throughput đọc/ghi vừa; {{iotop -o -P}} cho thấy process {{java}} ghi ~300 MB/s tới {{/var/log}} (log đồng bộ/ level quá chi tiết), còn DB đọc/ghi không tăng. {{pidstat -d 1 5}} xác nhận java là nguồn chính.

Cách xử lý: giảm/ chuyển log sang asynchronous, giảm level/ chi tiết, rotate/ compress, giới hạn ghi; theo dõi lại. Sau ~10 phút, iostat await giảm xuống ~2 ms, aqu-sz thấp, %util còn cao vì throughput nhưng p99 về ~120 ms; service ổn. Điểm học: %util 95 không hẳn là đĩa hỏng; nguồn là app ghi nhiều.

Số phận thứ hai: một server khác có await cao, throughput thấp, SMART báo lỗi/ sector reallocated; đó là thiết bị/ storage, xử lý bằng kiểm tra/ thay/ migrate, không phải giảm log. Kết quả: phân biệt được hai nguyên nhân cùng triệu chứng "server chậm".

### Trả lời mẫu khi phỏng vấn
Tôi đo theo bậc: iostat -x để xem await, r_await/w_await, aqu-sz, %util, IOPS/throughput; vmstat cho wa/ swap; iotop và pidstat -d để gán tải cho process/ app; rồi xem app/ DB/ log. Nếu await/ queue cao và throughput thấp, nghi thiết bị/ storage; kiểm tra SMART/ driver/ network. Nếu throughput cao từ một process và await thấp, nghi app/ job ghi nhiều; giảm/ đổi cách ghi. Với SSD/NVMe, tôi không chỉ dựa vào %util, vì nó có thể 100% mà nghẽn do latency/ queue/ QoS; tôi dùng p99 latency, IOPS, baseline. HDD %util 100 thường saturated. Tôi thu bằng chứng trước khi restart/ scale và so sánh baseline.

> Senior tip: Hãy dựng baseline cho từng loại workload (log, DB, index) và đọc await/ queue/ latency thay vì chỉ %util. Trên SSD/NVMe, %util là chỉ báo "có I/O", không phải "đầy năng lực"; trên HDD, %util cao thường đáng lo. Luôn tìm đúng process/ nguồn trước khi nâng cấp thiết bị.
`,
  follow: [
    'Tại sao %util không đáng tin trên NVMe/SSD và chỉ số nào nên dùng?',
    'Page cache/ writeback có thể làm I/O hiện ra trễ so với ghi của ứng dụng; bạn giải thích thế nào?',
    'Bạn phát hiện một process ghi rất nhiều nhưng đó là backup kế hoạch; xử lý khác nhau thế nào?'
  ],
  tags: ['Linux', 'I/O', 'iostat', 'vmstat', 'iotop', 'pidstat', 'SSD']
},
{
  id: 'sysadmin-007',
  topic: 'sysadmin',
  level: 'senior',
  q: 'Bạn phải đồng bộ thời gian cho nhiều server Linux bằng chrony/NTP. Nguồn thời gian nội bộ nên chọn thế nào, vì sao lệch vài phút làm hỏng Kerberos, TLS, cron và điều tra log, và bạn kiểm tra bằng {{chronyc tracking}}/{{chronyc sources}} như thế nào?',
  a: `**Tóm tắt:** Dùng chrony (hoặc systemd-timesyncd) để đồng bộ NTP/NTS; chọn nguồn nội bộ đáng tin (một/ hai server NTP nội bộ hoặc hạ tầng có GPS/ PTP, cấp stratum thấp) thay vì chỉ dựa vào một máy public, và phân cấp client → internal server → upstream. Lệch giờ vài phút làm hỏng Kerberos (cửa sổ lệch mặc định 5 phút), chứng chỉ TLS (notBefore/notAfter), cron/ timer (bỏ sót/ chạy trùng) và khiến log của nhiều hệ thống không ghép được timeline. Kiểm tra bằng {{chronyc tracking}} (offset, leap status, stratum), {{chronyc sources -v}} (trạng thái nguồn, reach), {{chronyc activity}}, {{timedatectl}} (synchronized), {{chronyc waitsync}}; nếu nguồn không reachable thì kiểm tra firewall UDP 123/ DNS/ route, sửa rồi xác nhận offset nhỏ.

### Hiểu nhanh
Hãy tưởng tượng nhiều máy tính cùng nói "bây giờ mấy giờ". Nếu mỗi máy có đồng hồ riêng trôi chậm/ nhanh, họ sẽ "cãi" nhau: Kerberos cho rằng token đến quá muộn/ sớm, TLS cho rằng chứng chỉ chưa có hiệu lực/ đã hết hạn, cron chạy sai khung giờ, và log của các máy không khớp thứ tự. NTP/ chrony là cơ chế các máy lấy thời gian từ nguồn có độ tin cậy hơn và điều chỉnh đồng hồ của mình dần (hoặc bước một lần khi lệch lớn), thay vì mỗi máy tự đo.

### Thuật ngữ (giải thích từ gốc)
- **NTP**: Network Time Protocol, giao thức trên UDP cổng 123 để trao đổi thời gian. **NTS** là NTP được bảo mật bằng TLS/ chứng cứ, chống chỉnh sửa/ spy (tùy cấu hình).
- **chrony**: daemon/ thư viện NTP thời gian thực, nhạy và tốt với môi trường máy ảo/ mạng không ổn định; có {{chronyc}} để kiểm tra. **systemd-timesyncd** là phương án nhẹ của systemd; đừng bật hai đồng thời trên cùng máy.
- **Stratum**: cấp độ độ tin cậy (stratum 1 gần nguồn chuẩn, stratum 2 lấy từ stratum 1, v.v.). Cấp càng thấp thường tin cậy hơn, nhưng không phải chỉ số duy nhất.
- **Offset**: chênh lệch giữa đồng hồ máy và ước lượng nguồn; **delay/ dispersion** là độ trễ/ độ bất định. **Leap status** cho biết có cú nhảy phút chéo tháng/ năm (leap second) hay không.
- **Slew/ step**: slew là điều chỉnh chậm dần (hiện tượng "đi đúng"); step là nhảy đồng hồ ngay. chrony thường slew khi lệch nhỏ, step khi lớn nếu cấu hình cho phép ({{makestep}}).
- **RTC**: đồng hồ phần cứng (CMOS/RTC) có pin dự phòng, duy trì thời gian khi tắt máy; sai số/ cần cập nhật. **UTC** là chuẩn thời gian; timezone chỉ là hiển thị, không đổi mốc thời gian.
- **Kerberos**: xác thực bằng ticket; máy client/ server so thời gian để chặn replay/ token cũ/ mới. Cửa sổ lệch mặc định thường 5 phút (kiểm tra cấu hình {{krb5.conf}}/ domain), nếu vượt thì từ chối với lỗi kiểu "Clock skew too great".
- **TLS chứng chỉ**: có {{notBefore}}/ {{notAfter}}; client kiểm chứng theo đồng hồ của mình. Lệch nhiều phút/ giờ có thể gây "certificate is not yet valid"/ "has expired" hoặc lỗi khi CA/ OCSP dùng thời gian.
- **Cron/ timer**: lịch dựa trên giờ hệ thống; nếu đồng hồ nhảy/ lệch, job có thể không chạy/ chạy hai lần/ chạy sai. systemd timer có {{Persistent=true}} để bù lần chạy lỡ (theo thiết kế), cron có cách xử lý riêng.

### Nguồn thời gian nội bộ
Ưu tiên nguồn nội bộ: một vài server NTP nội bộ (tốt nhất là 2–3, khác rack/ đường truyền) cấp stratum thấp, hoặc hạ tầng có nguồn chính xác (GPS/ PTP/ nhà cung cấp thời gian chính thức). Các máy client trỏ vào nguồn nội bộ này; nguồn nội bộ đồng bộ upstream/ nguồn chính thức. Không chỉ dùng một máy public/ một nguồn duy nhất; có thể dùng {{pool}} cho nhiều server, nhưng nên kiểm tra chất lượng/ chính sách. Nếu môi trường offline/ VPC không ra Internet: dùng nguồn nội bộ/ đồng bộ tại hypervisor/ thiết bị network, và chấp nhận hạn chế; firewall chỉ mở UDP 123 (và NTS nếu dùng) cần thiết, không mở rộng tùy tiện. Với VM: host/ hypervisor có thể cung cấp thời gian; tránh hai cơ chế đấu tranh (guest chrony và host time sync) — chọn một nguồn/ tài liệu rõ ràng; container dùng chung clock host, nên đồng bộ host là quan trọng. RTC: đặt UTC, tắt local RTC nếu phù hợp ({{timedatectl set-local-rtc 0}}), và hiểu timezone không sửa epoch.

Cấu hình chrony tối giản (text):
~~~text
pool 2.pool.ntp.org iburst
# hoặc server nội bộ:
# server ntp1.example.com iburst
# server ntp2.example.com iburst
makestep 1.0 3
rtcsync
~~~
Giải thích: {{pool}} lấy nhiều server; {{iburst}} gửi nhiều gói ban đầu để nhanh hội tụ; {{makestep 1.0 3}} cho phép bước đồng hồ khi lệch > 1 giây trong 3 lần đầu (tuỳ nhu cầu/ an toàn; với hệ thống phụ thuộc thời gian chính xác, cần cân nhắc); {{rtcsync}} cập nhật RTC (nếu hỗ trợ). Cấu hình production nên ưu tiên nguồn nội bộ và giới hạn nguồn, không chỉ public pool. Kiểm tra cú pháp/ phục hồi: {{systemctl restart chronyd}}, {{journalctl -u chronyd -n 100 --no-pager}}.

### Vì sao lệch vài phút nguy hiểm
Kerberos: ticket/ TGT có thời gian bắt đầu/ kết thúc và client/server so thời gian; lệch > cửa sổ (mặc định 5 phút) có thể khiến yêu cầu bị từ chối "Clock skew too great", ảnh hưởng login/ service tham chiếu AD/ Kerberos. TLS: chứng chỉ có thời hạn; client dùng đồng hồ mình để kiểm tra, nên máy lệch có thể báo chưa hợp lệ/ đã hết hạn, hoặc bỏ qua/ chấp nhận sai khi cấu hình tệ (đừng tắt kiểm tra). Cron/ timer: lịch theo giờ hệ thống; lệch/ nhảy có thể bỏ job, chạy trùng, hoặc chạy vào khung không mong muốn; log cron/ timer có timestamp lệch. Điều tra log: nếu app/ DB/ thiết bị gửi giờ khác nhau, timeline sự cố sai; audit/ khoá/ thanh toán dùng thời gian cho logic (đơn hàng, hợp đồng, log), nên lệch lâu dài ảnh hưởng dữ liệu, không chỉ hiển thị. Lệch vài phút không phải "chỉ là giờ hiển thị": nó có thể làm hỏng xác thực/ bảo mật/ logic thời gian.

### Kiểm tra và xử lý
~~~bash
chronyc tracking
chronyc sources -v
chronyc activity
timedatectl
date -u
chronyc waitsync
~~~
- {{chronyc tracking}}: hiện Leap status, System time/ offset, Reference ID, Stratum, hệ số drift/ skew, update interval. Offset lớn/ nguồn không tốt cần điều tra.
- {{chronyc sources -v}}: từng nguồn (tên, stratum, poll, reach, lastRx, last sample). Trạng thái như {{+}} (thì ra/ chọn), {{^?}} (không thì ra/ unreachable), {{~}} (bất định/ jitter) — đọc tài liệu chrony cho ký tự chính xác; nếu nguồn {{^?}}/ {{x}} kiểm tra firewall/ DNS/ route/ upstream.
- {{chronyc activity}}: số nguồn hoạt động/ không; nếu 0 nguồn tốt thì chưa đồng bộ.
- {{timedatectl}}: "System clock synchronized: yes/ no", RTC in local TZ/ UTC; {{date -u}} để xem UTC (tránh nhầm timezone).
- {{chronyc waitsync}} chờ đến khi đồng bộ (hoặc dùng tuỳ chọn/ phiên bản phù hợp); hữu ích trong script/ kiểm tra.

Nếu không đồng bộ: kiểm tra DNS (tên nguồn), firewall/ security group cho UDP 123 (và NTS nếu dùng), route/ NAT, upstream/ nội bộ, tài khoản/ quyền (chronyd thường chạy system), log chronyd. Nếu offset lớn và step không làm: cân nhắc {{makestep}}/ khởi động lại chronyd/ đồng bộ một lần có kiểm soát (tránh bước vào giờ quan trọng nếu hệ thống đang chạy), sau đó theo dõi. Nếu dùng systemd-timesyncd: {{timedatectl set-ntp true}}, kiểm tra log; đừng chạy cả chrony và timesyncd. Sau khi sửa: kiểm tra lại nhiều nguồn/ nhiều máy, thử Kerberos/ TLS/ cron, ghi lại thời điểm sửa.

### Lỗi hay gặp
1. Chỉ một nguồn public/ một server: mất đồng bộ khi nguồn đó lỗi/ bị chặn; không có dự phòng.
2. Mở UDP 123 rộng rãi/ không kiểm soát; hoặc chặn nhầm giữa client/ server nội bộ.
3. Chạy chrony và systemd-timesyncd cùng lúc; hoặc bật/ tắt tùy tiện không kiểm tra.
4. Giả định timezone/ RTC là nguyên nhân lệch epoch; timezone không đổi mốc thời gian, UTC là chuẩn.
5. Tăng cửa sổ lệch Kerberos/ tắt kiểm tra TLS để "làm tắt" sự cố; đó là lỗ hổng, không phải sửa gốc.
6. Đo bằng giờ local/ timezone khác nhau giữa các máy khi điều tra log; dùng UTC/ chuẩn hóa.

### Ví dụ đời thực
Triệu chứng: 12 server ứng dụng của HƯ CẤU báo lỗi xác thực Kerberos "Clock skew too great", một số login/ service tham chiếu thất bại; log app/ DB không ghép được timeline. Điều tra: {{chronyc tracking}} trên một máy cho offset ~420 giây, nguồn hiện tại không tốt; {{chronyc sources -v}} cho thấy nguồn unreachable. Nguyên nhân: thay đổi firewall/ network chặn UDP 123 tới upstream, và không có nguồn NTP nội bộ được cấu hình; đồng hồ trôi sau nhiều ngày.

Cách xử lý: dựng cấu hình chrony trỏ 2 server NTP nội bộ (đã đồng bộ upstream), mở UDP 123 theo cần thiết, khởi động/ reload chronyd, kiểm tra {{chronyc tracking}}/ {{sources}}/ {{timedatectl}}; xác nhận offset nhỏ và nguồn tốt trên 12 máy, thử lại login/ service. Kết quả: lỗi xác thực giảm về 0 sau khi ổn định; điều tra lại timeline bằng log UTC; thời gian khắc phục khoảng 30–45 phút, trong đó 15 phút là tìm nguyên nhân network/ firewall. Đội thêm cảnh báo offset/ stratum/ nguồn unreachable và kiểm tra sau thay đổi firewall.

### Trả lời mẫu khi phỏng vấn
Tôi dùng chrony trên server Linux, chọn nguồn nội bộ 2–3 máy (hoặc hạ tầng có nguồn chính xác) thay vì chỉ dựa vào public, và phân cấp client/ internal/ upstream. Kiểm tra bằng chronyc tracking (offset/ leap/ stratum), chronyc sources -v (trạng thái/ reach), chronyc activity, timedatectl và chronyc waitsync; nếu unreachable tôi kiểm tra DNS/ firewall UDP 123/ route/ upstream. Lệch vài phút hỏng Kerberos do cửa sổ lệch mặc định 5 phút, TLS do chứng chỉ có thời hạn, cron/ timer chạy sai, và log không ghép được timeline. Tôi không "sửa" bằng cách nới cửa sổ Kerberos/ tắt kiểm tra TLS; tôi sửa đồng bộ thời gian, dùng UTC trong log, và thêm cảnh báo. Với VM/ container tôi tránh hai cơ chế đồng bộ đấu tranh và dựa vào clock/ nguồn thống nhất.

> Senior tip: Thời gian là hạ tầng, không phải chi tiết cấu hình. Hãy đặt nguồn nội bộ dự phòng, theo dõi offset/ stratum/ reachability, dùng UTC cho log và không nới cửa sổ bảo mật để che lệch giờ. Sau mọi thay đổi mạng/ firewall/ VM/ container, kiểm tra lại đồng bộ thời gian.
`,
  follow: [
    'chrony và systemd-timesyncd khác nhau thế nào, và khi nào dùng từng cách?',
    'Bạn đảm bảo nguồn NTP nội bộ có dự phòng và không thành điểm nghẽn đơn?',
    'Nếu đồng hồ máy ảo/ container lệch, bạn điều tra từ đâu để tránh sửa sai?'
  ],
  tags: ['Linux', 'NTP', 'chrony', 'time', 'Kerberos', 'TLS']
},
{
  id: 'sysadmin-008',
  topic: 'sysadmin',
  level: 'lead',
  q: 'Bạn phải chuẩn hoá cấu hình 200 server Linux bằng Ansible: inventory, role, idempotent, ansible-vault cho secret, check mode/ diff, phát hiện drift. Bạn so sánh với shell script thủ công và golden image, và quy trình triển khai thế nào?',
  a: `**Tóm tắt:** Ansible là công cụ cấu hình/ orchestration không cần agent: control node SSH tới target, playbook YAML mô tả trạng thái mong muốn, inventory nhóm host, role gom task/ handler/ template/ biến, và hầu hết module idempotent (chạy lại khi đã đúng thì không đổi). Dùng {{ansible-vault}} cho secret, {{--check}}/ {{--diff}} để chạy thử/ xem khác biệt, {{--limit}}/ {{--tags}}/ {{--serial}} cho triển khai có kiểm soát; phát hiện drift bằng chạy định kỳ (kể cả check) và so sánh changed/ cấu hình. Shell script thủ công là lệnh tuần tự, linh hoạt nhưng dễ không idempotent/ dễ sót/ khó báo cáo; golden image làm sẵn OS/ baseline (Packer/ VM/ container), boot nhanh/ ít drift, nhưng thay đổi cần bake lại; phổ biến là golden image cho lớp OS/ nền, Ansible cho cấu hình/ app/ patch, hoặc immutable image + orchestration.

### Hiểu nhanh
Hãy tưởng tượng 200 công nhân (server) cần cùng một bộ quy trình (cấu hình). Shell script như một danh sách hướng dẫn ghi tay: làm đúng thứ tự, nhưng nếu đã làm rồi chạy lại có thể trùng/ hỏng, và khó biết ai/ máy nào còn lệch. Ansible như "nội quy + người hướng dẫn": bạn nói trạng thái mong muốn (mỗi server phải có gói/ file/ user/ service nào), Ansible so sánh và sửa chỗ khác, chạy lại thường không thay đổi, và báo cáo máy nào đã đổi. Golden image như làm sẵn một chiếc xe (image) rồi dùng lại: nhanh, đồng nhất, nhưng muốn thay đổi thì phải làm xe mới/ cập nhật image, không sửa chạy trên từng xe.

### Thuật ngữ (giải thích từ gốc)
- **Control node**: máy chạy {{ansible-playbook}}; target/server chỉ cần SSH (không cần agent riêng như một số công cụ khác). **Inventory**: danh sách host/ group và biến (INI/ YAML), nhóm theo env/ role/ site.
- **Playbook**: tập play; **play** chọn host theo pattern/ group và chạy list task; **task** gọi module ({{ansible.builtin.apt/ copy/ template/ service/ user...}}). **Handler** chỉ chạy khi được notify (ví dụ restart sau khi config đổi), thường ở cuối play.
- **Role**: gom theo chuẩn ({{tasks/}}, {{handlers/}}, {{templates/}}, {{files/}}, {{defaults/}}, {{vars/}}, {{meta/}}) để tái sử dụng/ gom theo chức năng (common, app, db). **Idempotency**: chạy lại khi trạng thái đã đúng thì không thay đổi (changed=0); nếu module không idempotent ({{shell/ command}}) cần tự bảo đảm hoặc dùng module đúng.
- **Check mode** ({{--check}}): mô phỏng, nhiều module hỗ trợ nhưng không phải tất cả ({{shell/ command}} thường không chạy/ không phản ánh đầy đủ); **{{--diff}}** in khác biệt file/ template. Giới hạn: cần chạy thật trên staging/ canary; check không thay thế test.
- **ansible-vault**: mã hoá giá trị/ file secret; dùng vault password (prompt/ file/ ID) để decrypt. Không commit secret plaintext; {{no_log: true}} để không in biến nhạy cảm (cẩn thận với debug/ log), và hạn chế quyền người chạy.
- **Drift**: thay đổi ngoài Ansible (admin sửa tay, package tự update, cấu hình khác). Phát hiện bằng chạy playbook định kỳ (hoặc --check) và xem task would change/ changed; so sánh hash/ checksum/ trạng thái service/ package; một số module không support check nên cần kiểm tra riêng/ module thay thế. Drift không phải lúc nào là xấu (patch/ thay đổi có chủ đích), nên cần quy trình chủ động/ ngoại lệ.
- **Golden image**: image sẵn (OS, agent, baseline, cấu hình an toàn) dùng Packer/ VM/ container; **immutable** = thay bằng image mới, không sửa chạy. Ưu: nhanh/ đồng nhất/ rollback bằng image; nhược: bake time, phải rebake/ phân phối, cấu hình động/ per-host tách ra. Shell script: lệnh tuần tự, dễ hiểu/ linh hoạt, nhưng cần tự idempotent/ xử lý lỗi/ thứ tự; tốt cho một-off/ job/ thứ phức tạp, kém phù hợp nếu cần nhiều lần/ nhiều máy/ báo cáo.

### Thiết kế Ansible
Inventory (text, INI):
~~~text
[web]
web01.example.com
web02.example.com
[db]
db01.example.com
[all:vars]
ansible_user=deploy
~~~
Role common (rút gọn): tasks cài gói, timezone/ chrony, SSH hardening, user/ group, sysctl/ limits, journald; handlers restart/ reload khi cần; template cho {{sshd_config}}, {{chrony.conf}}, sysctl; defaults/ vars. Role app: cài/ triển khai app, config theo env, systemd unit, health check. Play:
~~~text
- name: Baseline Linux
  hosts: linux
  become: true
  serial: 10
  tasks:
    - ansible.builtin.import_role:
        name: common
        tags: common
~~~
Giải thích: {{become: true}} dùng privilege escalation (sudo/ root) theo cấu hình; {{serial: 10}} triển khai theo 10 host mỗi đợt (hoặc phần trăm trong play) để có canary/ dừng khi lỗi; Ansible không có cờ --serial trên CLI nên batch size đặt trong play. Role nên không chứa secret; secret qua vault/ vars được vault. Dùng {{ansible.builtin.*}} full namespace cho rõ ràng/ tránh xung đột. Template dùng Jinja2; mô hình/ biến rõ ràng, tránh logic phức tạp quá mức; {{ansible-lint}}/ --syntax-check trong CI.

Chạy:
~~~bash
ansible-inventory --graph
ansible-playbook site.yml --syntax-check
ansible-playbook site.yml --check --diff
ansible-playbook site.yml --limit web01 --tags common
ansible-playbook site.yml --forks 20
~~~
Giải thích: {{--check/--diff}} chạy thử/ xem khác biệt; {{--limit}} chỉ một/ nhóm host; {{--tags}} chọn role/ tag; {{--forks}} kiểm soát số host xử lý đồng thời; batch size do {{serial}} trong play. {{--check}} có giới hạn (shell/ command/ module không support), nên kết hợp staging/ canary và test thật. Vault:
~~~bash
ansible-vault encrypt group_vars/web/vault.yml
ansible-vault edit group_vars/web/vault.yml
~~~
Không commit plaintext; dùng vault password manager/ file ngoài repo/ ID; chú ý log/ {{no_log}}. Nếu secret cần dynamic/ rotation, cân nhắc vault/ external secret/ SSO, tùy yêu cầu.

### Drift và so sánh với shell/ golden image
Drift: chạy playbook định kỳ (nightly/ trước change) với --check/ full run; nếu changed > 0 ngoài kế hoạch, alert/ mở ticket; so sánh config/ hash/ package/ service. Nhớ --check không thấy mọi thứ; dùng module đúng ({{copy}} với {{checksum}}, {{file}}, {{service}}, {{package}}) thay vì shell để tận dụng idempotency/ check; khi buộc shell, làm rõ idempotency (kiểm tra trạng thái trước) và {{changed_when}}/ {{failed_when}} hợp lý. Golden image: dùng cho OS/ baseline/ agent/ cấu hình an toàn; build trong CI, test, phát hành version, deploy theo rolling/ immutable; Ansible cho cấu hình/ app/ patch/ drift, hoặc nếu toàn bộ immutable thì Ansible có thể chỉ dùng cho bootstrap/ app/ migration. Đừng hai công cụ cùng "chiếm" một trạng thái gây xung đột; phân lớp rõ: image → bootstrap (Ansible/ cloud-init) → app/ config → patch. Shell script: dùng cho một-off/ phức tạp/ công cụ không có module; khi dùng, viết idempotent (kiểm tra trước), có set -euo pipefail/ error handling, logging, idempotency test (run twice), và không dùng thay thế toàn bộ config management nếu cần nhiều máy/ báo cáo/ vault.

### Lỗi hay gặp
1. Quên --syntax-check/ ansible-lint/ chạy trên staging; playbook lỗi khi chạy production.
2. Coi --check là hoàn hảo: shell/ command/ module không support có thể không phản ánh đúng.
3. Secret trong playbook/ vars plaintext/ log; vault không đủ nếu file/ log lộ.
4. Không idempotent (shell/ command) nên chạy lại gây đổi/ lỗi; không kiểm tra changed=0.
5. Không có serial/ limit/ canary; 200 server cùng lúc khi lỗi.
6. Trộn golden image và Ansible cho cùng trạng thái, gây xung đột/ drift khó giải thích.
7. Role quá lớn/ logic phức tạp; khó tái sử dụng/ test; tách common/ app/ db/ env.

### Ví dụ đời thực
Triệu chứng: HƯ CẤU có 200 server, cấu hình do nhiều script tay/ sai lệch; lần deploy/ vá mất vài ngày, khó biết máy nào lệch, audit khó. Đội tạo repo Ansible: inventory theo env/ role, role common (timezone/ chrony/ SSH/ user/ sysctl/ journald), role app (triển khai/ unit/ health), vault cho secret, CI có syntax/ lint/ --check trên staging, và nightly --check/ diff cho drift.

Chạy thử trên 10 server, sau 10% (20), rồi toàn bộ; lần chạy đầu changed nhiều (những máy lệch), sau khi converged chạy lại changed 0. Drift phát hiện 4 server có thay đổi sshd/ cấu hình tay; Ansible báo would change, đội sửa/ giải thích/ khóa. Một node lỗi trong đợt serial, Ansible dừng đợt, đội kiểm tra/ khôi phục, không kéo lỗi sang tất cả. Kết quả: một thay đổi cấu hình từ ~2 ngày tay xuống ~2 giờ (gồm test/ báo cáo), 200 server đồng nhất hơn, audit có log/ report; patch/ deploy dùng serial/ canary. Golden image dùng cho OS/ baseline/ agent để giảm thời gian build/ bootstrap; Ansible còn cho cấu hình/ app/ drift.

### Trả lời mẫu khi phỏng vấn
Tôi dùng Ansible với inventory theo env/ role, role common/ app/ db, module idempotent, vault cho secret, và CI syntax/ lint/ check diff; triển khai serial/ limit/ canary, chạy lại để xác nhận changed 0, và định kỳ phát hiện drift bằng check/ full run/ so sánh cấu hình. Shell script linh hoạt nhưng dễ không idempotent/ khó báo cáo; golden image giúp OS/ baseline đồng nhất/ nhanh, nhưng phải rebake/ phân phối và tách cấu hình động; tôi phân lớp rõ (image → bootstrap → app/ config → patch) để hai công cụ không xung đột. Tôi kiểm tra giới hạn của --check (shell/ command/ module), dùng module đúng, no_log/ vault an toàn, và có rollback/ on-call. Với 200 server, ưu tiên chuẩn hoá, tái sử dụng, test staging và báo cáo drift.

> Senior tip: Ansible chỉ mạnh khi trạng thái được mô tả rõ và idempotent; hãy dùng module đúng, check/ diff như một phần CI, và đo drift thay vì chạy một lần. Với nhiều máy, serial/ canary/ báo cáo quan trọng hơn câu "chạy xong". Secret và log là phần dễ làm rò rỉ nhất, nên vault/ no_log/ quyền hạn phải được thiết kế từ đầu.
`,
  follow: [
    'Bạn phân loại gì nên nằm trong golden image và gì để Ansible/ orchestration quản lý?',
    'Làm sao phát hiện drift khi một số module không hỗ trợ check mode?',
    'Bạn bảo vệ ansible-vault/ secret và log như thế nào trong CI/ production?'
  ],
  tags: ['Ansible', 'configuration management', 'idempotency', 'vault', 'drift', 'automation']
},
);
