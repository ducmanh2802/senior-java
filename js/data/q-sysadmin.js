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
{
  id: 'sysadmin-009',
  topic: 'sysadmin',
  level: 'mid',
  q: 'Người dùng báo "không vào được mạng/website". Bạn loại trừ từng tầng (link, IP/DHCP, gateway, DNS, firewall, proxy) thế nào với lệnh ip a, ip r, ping, traceroute/tracert, nslookup/dig, curl -v, và cái gì nên hỏi người dùng trước?',
  a: `**Tóm tắt:** Khi người dùng nói "không vào được mạng", đừng đoán ngay. Hỏi trước: có mọi người hay chỉ mình họ, website nào, từ lúc nào, có đổi gì (cáp, VPN, proxy, DNS), có vào được website khác không, có thông báo lỗi gì. Sau đó loại trừ từ gần máy tới xa: link layer (ip a, ip link, ethtool), IP/DHCP (ip a, ip r, DHCP lease), gateway (ping gateway), routing (ip r, traceroute), DNS (nslookup/dig), firewall (iptables/nftables, security group), proxy (env proxy, curl -v). Mỗi bước có lệnh cụ thể và cách đọc kết quả.

### Hiểu nhanh
Hãy tưởng tượng bạn đi từ nhà đến công ty: đầu tiên kiểm tra xe có nổ máy (link), rồi có địa chỉ nhà (IP), có bản đồ đường (gateway/route), có biết tên công ty (DNS), có bị cổng bảo vệ chặn (firewall), có phải đi qua trạm trung chuyển (proxy). Nếu xe không nổ, không cần kiểm tra bản đồ.

### Thuật ngữ (giải thích từ gốc)
- **Link layer**: lớp vật lý/data-link; cáp, switch port, Wi-Fi association. ip link show và ethtool cho biết link up/down, speed/duplex.
- **DHCP**: máy xin IP/gateway/DNS từ server; lease có thời hạn. Nếu không có IP, DHCP có thể fail (không reach server, VLAN sai, scope hết).
- **Gateway**: router đầu tiên máy gửi traffic ra ngoài subnet. Nếu ping gateway fail, vấn đề ở link/IP/gateway.
- **DNS**: phân giải tên miền thành IP. Nếu ping IP được nhưng tên miền không, DNS fail.
- **Firewall**: lọc packet theo rule. Có thể chặn theo port/protocol/IP.
- **Proxy**: máy trung gian HTTP/HTTPS; nếu env HTTP_PROXY set sai, curl fail nhưng ping OK.
- **traceroute/tracert**: hiện từng hop từ máy đến đích; giúp xác định đâu bị drop.
- **curl -v**: hiển thị chi tiết TLS/DNS/HTTP, hữu ích xác định proxy/TLS.

### Những gì hỏi người dùng trước
1. Có bao nhiêu người bị? (1 người vs nhiều người → client vs network)
2. Website nào? (một site vs mọi site)
3. Từ lúc nào? (sau thay đổi nào)
4. Có đổi gì? (cáp, VPN, proxy, DNS, captive portal)
5. Có vào được website khác/IP khác không?
6. Thông báo lỗi: "DNS_PROBE_FINISHED_NXDOMAIN", timeout, 403, certificate error.
7. Có dùng VPN/proxy doanh nghiệp không?

### Bước 1: link layer
~~~bash
ip link show
ip a
ethtool eth0 | grep -i "link detected\|speed\|duplex"
~~~
- ip link: state UP/DOWN, LOWER_UP (có carrier). Nếu DOWN → kiểm tra cáp/switch port/Wi-Fi.
- ip a: có IP không? Nếu không có IP → DHCP fail (bước 2).
- ethtool: speed/duplex; mismatch duplex có thể gây chậm/loss.

### Bước 2: IP/DHCP
~~~bash
ip a show eth0
cat /var/lib/dhcp/dhclient.leases 2>/dev/null | tail -20
journalctl -u NetworkManager -n 50 --no-pager
~~~
- Nếu IP 169.254.x.x (APIPA) → DHCP fail, máy tự gán link-local. Kiểm tra DHCP server, VLAN, scope.
- Nếu IP tĩnh sai subnet → sửa cấu hình.
- DHCP lease: xem thời hạn, server cấp. Nếu hết hạn và không renew → DHCP server unreachable.

### Bước 3: gateway
~~~bash
ip r
ping -c 4 <gateway_ip>
~~~
- ip r: default via <gateway>. Nếu không có default route → DHCP không cấp gateway hoặc config sai.
- ping gateway: nếu fail → link/switch/VLAN/gateway down. Nếu OK → tiếp.

### Bước 4: DNS
~~~bash
nslookup example.com
dig +short example.com
dig @8.8.8.8 example.com
cat /etc/resolv.conf
~~~
- nslookup: nếu NXDOMAIN → tên không tồn tại hoặc DNS server sai.
- dig @8.8.8.8: bypass local DNS; nếu OK thì DNS local sai.
- resolv.conf: nameserver có đúng không? (DHCP cấp hay tĩnh)

### Bước 5: firewall
~~~bash
sudo nft list ruleset 2>/dev/null || sudo iptables -L -n -v
sudo ss -tlnp | grep -E ":80|:443"
~~~
- Kiểm tra OUTPUT/FORWARD chain có DROP không.
- Nếu ping OK nhưng HTTP fail → firewall có thể chặn port 80/443.

### Bước 6: proxy
~~~bash
env | grep -i proxy
curl -v https://example.com 2>&1 | head -30
~~~
- HTTP_PROXY/HTTPS_PROXY set sai → curl fail. Test với --noproxy '*' để bypass.
- curl -v: xem resolving, connecting, TLS handshake, HTTP response.

### Bước 7: traceroute
~~~bash
traceroute -n example.com
# Windows:
tracert example.com
~~~
- Hop nào timeout? Nếu hop đầu (gateway) timeout → local. Nếu giữa đường → ISP. Nếu cuối → server.

### Bảng quyết định
| Triệu chứng | Nguyên nhân thường | Lệnh đầu |
|---|---|---|
| Không IP / 169.254 | DHCP fail | ip a, journalctl NetworkManager |
| IP OK, ping gateway fail | link/switch/gateway | ip link, ethtool, ping gw |
| Ping IP OK, tên miền fail | DNS | nslookup, dig @8.8.8.8 |
| Ping/ DNS OK, HTTP fail | firewall/proxy/TLS | curl -v, nft list |
| Một hop giữa đường timeout | routing/ISP | traceroute |

### Lỗi hay gặp
1. Chỉ ping google.com rồi kết luận "mạng OK" — ping dùng ICMP, firewall có thể chặn ICMP nhưng HTTP OK, hoặc ngược lại.
2. Quên kiểm tra proxy env — curl fail nhưng browser OK vì browser dùng proxy khác.
3. Không hỏi người dùng — mất thời gian kiểm tra máy khi vấn đề là server.
4. Sửa DNS khi vấn đề là link — không hiệu quả.
5. Không kiểm tra VLAN/port switch — máy cắm sai VLAN.

### Ví dụ đời thực
Triệu chứng: nhân viên HƯ CẤU báo "không vào được intranet" từ sáng. Hỏi: chỉ anh ấy, từ 8h, sau khi cắm lại cáp. Điều tra: ip a thấy IP 169.254.x.x; journalctl NetworkManager báo "DHCPDISCOVER ... no DHCPOFFERS"; ethtool link detected yes. Cáp OK nhưng switch port thuộc VLAN guest (không có DHCP server cho VLAN đó). Xử lý: chuyển port về VLAN employee, renew DHCP (nmcli con down/up), kiểm tra ip a có IP đúng, ping gateway, nslookup intranet, curl -v intranet. Kết quả: truy cập khôi phục trong 8 phút; sau đó thêm labeling port và checklist khi cắm lại cáp.

### Trả lời mẫu khi phỏng vấn
Tôi bắt đầu bằng hỏi người dùng để xác định phạm vi: một người hay nhiều, site nào, từ khi nào, có thay đổi gì. Sau đó loại trừ từ gần đến xa: link (ip link, ethtool), IP/DHCP (ip a, lease, journal), gateway (ip r, ping), DNS (nslookup, dig, resolv.conf), firewall (nft/iptables, ss), proxy (env, curl -v), và traceroute để xác định hop fail. Mỗi bước có lệnh cụ thể; tôi không đoán trước khi có bằng chứng. Tôi cũng kiểm tra VLAN/port switch khi DHCP fail. Với nhiều người bị cùng lúc, tôi tập trung vào hạ tầng (switch, DHCP, DNS) thay vì client.

> Senior tip: "Không vào được mạng" là triệu chứng, không phải nguyên nhân. Hãy có checklist từ L1 đến L7 và hỏi người dùng trước; 5 phút hỏi đúng câu có thể tiết kiệm 1 giờ debug sai hướng.
`,
  follow: [
    'Bạn phân biệt vấn đề client với vấn đề mạng doanh nghiệp như thế nào?',
    'Khi nào dùng traceroute thay vì ping, và limitation của traceroute?',
    'Bạn xử lý thế nào khi DHCP server ở VLAN khác và relay fail?'
  ],
  tags: ['network', 'troubleshooting', 'DHCP', 'DNS', 'firewall', 'proxy']
},
{
  id: 'sysadmin-010',
  topic: 'sysadmin',
  level: 'mid',
  q: 'DHCP: giải thích quá trình DORA, scope, lease time, reservation, DHCP relay (ip helper-address) khi khác VLAN, hết IP trong scope, rogue DHCP và DHCP snooping.',
  a: `**Tóm tắt:** DHCP cấp IP tự động qua 4 bước DORA (Discover, Offer, Request, Acknowledge). Scope là dải IP được cấp; lease time là thời hạn thuê; reservation là IP cố định cho MAC. Khi client và DHCP server khác VLAN, cần DHCP relay (ip helper-address) forward broadcast. Hết IP trong scope → client nhận 169.254 (APIPA) hoặc fail. Rogue DHCP (server giả) cấp IP sai → dùng DHCP snooping để chỉ tin server hợp lệ.

### Hiểu nhanh
Hãy tưởng tượng DHCP là "quầy cấp số thứ tự" trong bệnh viện: bệnh nhân (client) hét "ai cấp số?" (Discover, broadcast), quầy trả lời "tôi cấp số 42" (Offer), bệnh nhân nói "tôi nhận 42" (Request), quầy xác nhận "OK, 42 là của bạn 8 tiếng" (Acknowledge). Nếu quầy ở tầng khác (VLAN khác), cần người chuyển lời (relay). Nếu số hết, bệnh nhân không được phục vụ. Nếu có quầy giả cấp số sai, bệnh nhân bị lạc.

### Thuật ngữ (giải thích từ gốc)
- **DORA**: 4 bước handshake DHCP. Discover (broadcast), Offer (unicast/broadcast), Request (broadcast), Acknowledge (unicast/broadcast).
- **Scope**: dải IP được cấp cho một subnet/VLAN, ví dụ 10.0.10.100-10.0.10.200.
- **Lease time**: thời hạn IP được thuê; client renew ở 50% thời gian (T1), rebinding ở 87.5% (T2). Hết lease → mất IP.
- **Reservation**: IP cố định cho MAC cụ thể, vẫn qua DHCP (khác static IP).
- **DHCP relay / ip helper-address**: router forward DHCP broadcast từ client đến DHCP server (unicast) và trả reply về client.
- **APIPA**: 169.254.0.0/16 tự gán khi DHCP fail (Windows/Linux).
- **Rogue DHCP**: server DHCP không được phép, cấp IP/DNS/gateway sai.
- **DHCP snooping**: switch feature chỉ cho phép DHCP server trên port trusted; drop DHCP Offer từ untrusted port.

### Quá trình DORA (chi tiết)
1. **Discover**: client broadcast (255.255.255.255:67) "tôi cần IP", kèm MAC.
2. **Offer**: DHCP server trả IP đề xuất + subnet mask, gateway, DNS, lease time.
3. **Request**: client broadcast "tôi chọn IP này" (để các server khác biết).
4. **Acknowledge**: server xác nhận, client cấu hình IP.

Sau ACK, client có IP. Renewal ở T1 (50% lease) bằng unicast Request đến server; nếu fail, rebinding broadcast ở T2.

### Scope, lease, reservation
- Scope nên chừa IP cho server tĩnh, gateway, broadcast. Ví dụ /24 (254 IP): scope 100-200 (101 IP), gateway .1, server .10-.50, broadcast .255.
- Lease time: LAN thường 8-24h; Wi-Fi khách ngắn hơn (1-2h) để xoay IP. Quá ngắn → traffic renew nhiều; quá dài → IP bị giữ khi máy rời.
- Reservation: cho máy cần IP ổn định (printer, server) nhưng vẫn quản lý qua DHCP (dễ audit, đổi subnet).

### DHCP relay (khác VLAN)
Client broadcast không qua router. Nếu DHCP server ở VLAN khác, router phải forward:
~~~text
interface Vlan10
 ip helper-address 10.0.0.5
~~~
- helper-address trỏ đến DHCP server. Router nhận DHCP Discover broadcast, forward unicast đến server; server reply unicast về router, router broadcast/unicast về client.
- Cần cả hai chiều: forward request và trả reply. Nếu chỉ forward một chiều, client không nhận ACK.
- Nhiều helper-address: có thể redundancy (2 DHCP server).

### Hết IP trong scope
- Client gửi Discover, server không có IP free → không Offer (hoặc Offer với NAK).
- Client retry rồi tự gán APIPA (169.254.x.x) → "không vào mạng".
- Kiểm tra: DHCP server log, scope utilization, lease expired nhưng chưa release.
- Xử lý: mở rộng scope, giảm lease time, dọn lease cũ, thêm server.

### Rogue DHCP và DHCP snooping
- Rogue: máy lạ chạy dnsmasq/ICS cấp IP sai → client nhận gateway/DNS sai → traffic bị redirect/intercept.
- DHCP snooping: switch chỉ cho phép DHCP server trên port trusted (uplink tới DHCP server). Port untrusted drop DHCP Offer/ACK.
~~~text
ip dhcp snooping
ip dhcp snooping vlan 10,20
interface GigabitEthernet0/1
 ip dhcp snooping trust   ! port tới DHCP server
~~~
- Kết hợp với Dynamic ARP Inspection (DAI) và IP Source Guard để chống ARP spoofing/IP spoofing.

### Lỗi hay gặp
1. Quên helper-address trên router → client khác VLAN không nhận IP.
2. Scope quá nhỏ cho số máy → hết IP giờ cao điểm.
3. Lease time quá dài → IP bị giữ, hết IP sớm.
4. Rogue DHCP từ laptop cắm nhầm → dùng snooping.
5. Reservation sai MAC (typo) → máy nhận IP khác.

### Ví dụ đời thực
Triệu chứng: văn phòng HƯ CẤU, sau khi thêm 50 laptop mới, 30 máy không vào mạng, ip a thấy 169.254.x.x. Điều tra: DHCP server scope 10.0.10.100-150 (51 IP), đã cấp hết (lease 24h). Lease utilization 100%. Xử lý: mở rộng scope 100-200, giảm lease xuống 8h cho Wi-Fi, dọn lease máy cũ; sau 10 phút máy mới nhận IP. Sau đó thêm monitoring scope utilization >80% alert. Rogue: một nhân viên cắm router cá nhân cấp DHCP sai → DHCP snooping phát hiện drop Offer từ port untrusted, log cảnh báo.

### Trả lời mẫu khi phỏng vấn
DHCP cấp IP qua DORA: Discover broadcast, Offer, Request, Acknowledge. Scope là dải IP; lease time thời hạn thuê; reservation IP cố định cho MAC. Khi khác VLAN, router forward broadcast qua ip helper-address (helper-address trỏ DHCP server). Hết IP → client nhận APIPA 169.254, kiểm tra scope utilization và lease. Rogue DHCP cấp IP sai → DHCP snooping chỉ cho phép server trên port trusted. Tôi cũng theo dõi scope utilization, đặt lease phù hợp, và dọn lease cũ.

> Senior tip: DHCP là "điểm vào" của mọi thiết bị; scope utilization và lease time là hai số phải theo dõi. Rogue DHCP khó phát hiện bằng mắt — DHCP snooping + log là cần thiết cho mạng doanh nghiệp.
`,
  follow: [
    'Khác nhau giữa static IP và DHCP reservation là gì?',
    'DHCP snooping cần những điều kiện gì trên switch?',
    'Bạn xử lý thế nào khi DHCP relay có redundancy và một server down?'
  ],
  tags: ['DHCP', 'DORA', 'VLAN', 'relay', 'snooping', 'IP']
},
{
  id: 'sysadmin-011',
  topic: 'sysadmin',
  level: 'senior',
  q: 'VLAN và trunk 802.1Q: tách mạng nhân viên/khách/server/camera, inter-VLAN routing (router-on-a-stick vs L3 switch), native VLAN mismatch, VLAN hopping và cách phòng.',
  a: `**Tóm tắt:** VLAN (Virtual LAN, IEEE 802.1Q) tách broadcast domain bằng tag 4 byte trong frame Ethernet. Trunk mang nhiều VLAN giữa switch/router. Inter-VLAN routing: router-on-a-stick (một router, subinterface per VLAN) hoặc L3 switch (SVI, routing hardware). Native VLAN mismatch gây frame bị drop/tag sai. VLAN hopping (double tagging) khai thác native VLAN; phòng bằng native VLAN không dùng, prune trunk, port security, disable DTP.

### Hiểu nhanh
Hãy tưởng tượng một tòa nhà có nhiều phòng (VLAN): nhân viên, khách, server, camera. VLAN là "tường ảo" chia mạng thành phòng riêng dù dùng chung switch. Trunk là "hành lang" mang nhiều phòng giữa các switch. Inter-VLAN routing là "cửa nối" giữa phòng (router hoặc L3 switch). Native VLAN mismatch là "sai nhãn cửa"; VLAN hopping là "đi lách qua nhãn sai".

### Thuật ngữ (giải thích từ gốc)
- **VLAN (802.1Q)**: thêm tag 4 byte (TPID 0x8100 + PCP/DEI + VID 12 bit) vào Ethernet frame để xác định VLAN (1-4094).
- **Access port**: port thuộc một VLAN, không tag (untagged) — endpoint (PC, camera).
- **Trunk port**: port mang nhiều VLAN, tag frame (trừ native VLAN).
- **Native VLAN**: VLAN không tag trên trunk (mặc định VLAN 1). Frame native đi "trần" (untagged).
- **SVI (Switch Virtual Interface)**: interface L3 trên switch cho mỗi VLAN, dùng để routing inter-VLAN.
- **Router-on-a-stick**: một router với subinterface per VLAN, trunk từ switch.
- **DTP (Dynamic Trunking Protocol)**: Cisco tự thương lượng trunk; có thể bị khai thác.
- **VLAN hopping**: attacker gửi frame double-tagged để bypass VLAN isolation (khai thác native VLAN).

### Tách mạng theo VLAN
- VLAN 10: Nhân viên (access port untagged)
- VLAN 20: Khách (guest, internet only)
- VLAN 30: Server (access port, maybe trunk to hypervisor)
- VLAN 40: Camera (isolated, no internet)
- VLAN 99: Management (switch/router mgmt)
- VLAN 1: không dùng (default, security risk)

### Inter-VLAN routing
**Router-on-a-stick**: switch trunk đến router; router có subinterface per VLAN với IP gateway.
~~~text
interface GigabitEthernet0/0.10
 encapsulation dot1Q 10
 ip address 10.0.10.1 255.255.255.0
~~~
- Phù hợp: ít VLAN, throughput thấp, router có sẵn.
- Hạn chế: bottleneck tại router, latency cao, không scale.

**L3 switch (SVI)**: switch tự route giữa VLAN qua SVI; bật routing ở cấp global trước, rồi tạo SVI cho từng VLAN.
~~~text
ip routing
interface Vlan10
 ip address 10.0.10.1 255.255.255.0
~~~
- Phù hợp: nhiều VLAN, throughput cao, latency thấp.
- Hạn chế: chi phí cao, cần license.

### Native VLAN mismatch
- Switch A native VLAN 1, Switch B native VLAN 99 → frame untagged từ A được coi là VLAN 99 ở B → traffic sai VLAN, có thể drop hoặc leak.
- Triệu chứng: inter-VLAN không hoạt động, traffic đi sai VLAN, CDP/LLDP cảnh báo.
- Cách xử lý: đặt native VLAN giống nhau (khuyến nghị VLAN 99 unused hoặc management), hoặc disable native VLAN (tag all).
- Best practice: dùng native VLAN không dùng cho data (ví dụ VLAN 999), hoặc "vlan dot1q tag native" để tag mọi frame.

### VLAN hopping (double tagging)
- Attacker trên VLAN 10 gửi frame với outer tag VLAN 10 (native) và inner tag VLAN 30 (target). Switch đầu tiên strip outer tag (native), forward frame với inner tag VLAN 30 → attacker reach VLAN 30.
- Điều kiện: attacker ở VLAN = native VLAN của trunk, và trunk cho phép VLAN target.
- Phòng:
  1. Native VLAN không dùng cho user data (VLAN 999 unused).
  2. Prune trunk: chỉ cho phép VLAN cần thiết (allowed VLAN list).
  3. Disable DTP: port mode trunk, no negotiate.
  4. Port security: giới hạn MAC per port.
  5. Private VLAN (PVLAN) cho isolation.
  6. 802.1X cho port access.

### Lỗi hay gặp
1. Dùng VLAN 1 cho data → security risk, VLAN hopping.
2. Native VLAN mismatch → traffic sai VLAN.
3. Trunk allow all VLANs → blast radius lớn.
4. DTP enabled → trunk tự thương lượng, attacker có thể trigger.
5. Quên prune management VLAN khỏi trunk user-facing.

### Ví dụ đời thực
Triệu chứng: HƯ CẤU, sau khi thêm VLAN camera (40) và trunk giữa 2 switch, camera traffic lộ ra ngoài VLAN 40 (xuất hiện ở VLAN 1/native). Điều tra: native VLAN mismatch (Switch A native 1, Switch B native 40) → frame camera (VLAN 40) đi không tag trên trunk giữa hai switch bị hiểu sai thành native: ở A là VLAN 1, ở B là VLAN 40, nên traffic camera rơi vào VLAN 1 ở một phía thay vì giữ trong VLAN 40. Xử lý: đặt native VLAN 999 unused trên cả hai, prune trunk chỉ allow 10,20,30,40,99, disable DTP. Kiểm tra bằng show interfaces trunk. Sau đó camera traffic không còn leak. Thêm monitoring MAC move alert.

### Trả lời mẫu khi phỏng vấn
VLAN tách broadcast domain bằng 802.1Q tag. Trunk mang nhiều VLAN; inter-VLAN routing qua router-on-a-stick (subinterface) hoặc L3 switch (SVI). Native VLAN mismatch gây frame sai VLAN → đặt native giống nhau hoặc tag all. VLAN hopping khai thác native VLAN bằng double tagging → native VLAN không dùng cho data, prune trunk, disable DTP, port security. Tôi thiết kế VLAN theo role, native VLAN unused, trunk allowed list rõ ràng, và monitoring.

> Senior tip: VLAN không phải tường lửa; nó chỉ tách broadcast. Security thực sự cần firewall/ACL giữa VLAN. Native VLAN và DTP là hai cạm bẫy kinh điển — luôn đặt native VLAN không dùng và disable DTP.
`,
  follow: [
    'Khi nào chọn router-on-a-stick vs L3 switch?',
    'Private VLAN (PVLAN) giải quyết vấn đề gì?',
    'Bạn phát hiện VLAN hopping như thế nào?'
  ],
  tags: ['VLAN', '802.1Q', 'trunk', 'routing', 'security', 'network']
},
{
  id: 'sysadmin-012',
  topic: 'sysadmin',
  level: 'senior',
  q: 'DNS nội bộ: zone, bản ghi A/AAAA/CNAME/MX/PTR/SRV, TTL khi migrate server (hạ TTL trước), split-horizon DNS, lỗi sau đổi IP (cache client/resolver), DNS tích hợp AD. Không lặp góc DNS cho app Java.',
  a: `**Tóm tắt:** DNS nội bộ quản lý tên trong domain công ty (zone). Các bản ghi: A (IPv4), AAAA (IPv6), CNAME (alias), MX (mail), PTR (reverse), SRV (service location). Khi migrate server, hạ TTL trước để client nhanh nhận IP mới; sau migrate tăng lại. Split-horizon DNS: cùng tên trả IP khác cho internal vs external. Lỗi sau đổi IP thường do cache (client OS, browser, resolver). DNS tích hợp AD: zone lưu trong AD, secure dynamic update, SRV records cho DC.

### Hiểu nhanh
DNS là "danh bạ điện thoại": tên → số (IP). Zone là "danh bạ của một công ty". Mỗi bản ghi là một dòng trong danh bạ. Khi đổi số điện thoại (IP), phải thông báo trước (hạ TTL) để mọi người cập nhật nhanh. Split-horizon là "danh bạ nội bộ vs công khai": trong công ty trả IP nội bộ, ngoài trả IP public.

### Thuật ngữ (giải thích từ gốc)
- **Zone**: tập bản ghi DNS cho một domain (ví dụ corp.example.com). Có zone file trên DNS server.
- **A record**: tên → IPv4.
- **AAAA record**: tên → IPv6.
- **CNAME**: alias → tên khác (canonical). Không trỏ thẳng IP.
- **MX**: mail exchange, trỏ đến mail server + priority.
- **PTR**: reverse DNS, IP → tên (trong in-addr.arpa zone).
- **SRV**: service location, _service._proto.name → target + port + priority + weight.
- **TTL**: thời gian cache bản ghi (giây). Client/resolver cache trong TTL.
- **Split-horizon (view)**: DNS server trả đáp án khác nhau tùy nguồn query (internal vs external).
- **AD-integrated DNS**: zone lưu trong Active Directory, secure dynamic update, replication theo AD.

### Các bản ghi thường gặp
~~~text
www.corp.example.com.   300  IN  A      10.0.10.20
api.corp.example.com.   300  IN  A      10.0.10.21
mail.corp.example.com.  3600 IN  MX     10 mail.corp.example.com.
db.corp.example.com.    300  IN  CNAME  db-primary.corp.example.com.
20.10.0.10.in-addr.arpa. 3600 IN PTR  www.corp.example.com.
_ldap._tcp.corp.example.com. 600 IN SRV 0 100 389 dc1.corp.example.com.
~~~

### TTL khi migrate server (hạ TTL trước)
- Bình thường TTL cao (3600s) để giảm query.
- Trước migrate (1-2 ngày): hạ TTL xuống 60-300s. Client cache ngắn → nhanh nhận IP mới.
- Migrate: đổi A record sang IP mới.
- Sau migrate (1-2 ngày): tăng TTL lại (3600s).
- Nếu không hạ TTL trước: client cache IP cũ trong TTL → kết nối fail đến IP cũ.
- Lưu ý: một số resolver/client không tôn trọng TTL rất thấp (minimum TTL).

### Split-horizon DNS
- Cùng tên corp.example.com: internal → 10.0.10.5 (server nội bộ), external → 203.0.113.5 (public).
- Cấu hình: DNS server có view internal/external, hoặc hai server khác nhau.
- Dùng cho: intranet, mail, VPN endpoint, không lộ IP nội bộ ra internet.
- Cẩn thận: certificate, monitoring, split-brain nếu view không nhất quán.

### Lỗi sau đổi IP (cache)
- Client OS cache: Windows DNS cache (ipconfig /flushdns), Linux nscd/systemd-resolved (resolvectl flush-caches), macOS (dscacheutil -flushcache).
- Browser cache: Chrome DNS cache (chrome://net-internals/#dns), Firefox.
- Resolver cache: recursive DNS (BIND/Unbound) cache.
- TTL không được tôn trọng: một số app cache DNS riêng (JVM, HttpClient) → cần restart app hoặc set TTL thấp trong app.
- Kiểm tra: dig +short name (resolver), dig @authoritative name (authoritative), so sánh.

### DNS tích hợp AD
- Zone lưu trong AD (application partition), replicate theo AD replication.
- Dynamic update: client/DC tự đăng ký A/PTR khi join domain.
- SRV records: _ldap._tcp, _kerberos._tcp, _gc._tcp cho DC discovery.
- Secure dynamic update: chỉ authenticated client update.
- Nếu DNS không tích hợp AD: cần manage zone thủ công, dễ drift.
- DNS server role thường cài cùng DC; nếu tách, cần replication/forwarder.

### Lỗi hay gặp
1. Hạ TTL sau migrate → client cache IP cũ, downtime kéo dài.
2. CNAME trỏ đến CNAME (chain) → chậm, một số resolver reject.
3. PTR không khớp A → reverse lookup fail, một số service (mail, SSH) reject.
4. Split-horizon không nhất quán → internal user thấy public IP, external thấy internal.
5. AD DNS dynamic update fail → client không resolve tên mới join.
6. Cache ở app layer (JVM) không flush → restart app.

### Ví dụ đời thực
Triệu chứng: HƯ CẤU migrate mail server từ 10.0.10.30 sang 10.0.10.50, sau migrate 30 phút một số user vẫn kết nối IP cũ → mail fail. Điều tra: TTL ban đầu 3600s, không hạ trước; client cache IP cũ. Xử lý: hạ TTL xuống 60s, đợi 1 giờ, đổi A record, theo dõi; tăng TTL sau 24h. Sau đó thêm checklist "hạ TTL 48h trước migrate". AD: sau promote DC mới, SRV records không xuất hiện → client không join domain; nguyên nhân DNS dynamic update không được phép; sửa permission trên zone.

### Trả lời mẫu khi phỏng vấn
DNS nội bộ dùng zone với các bản ghi A/AAAA/CNAME/MX/PTR/SRV. Khi migrate, tôi hạ TTL 1-2 ngày trước, đổi record, theo dõi cache (OS/browser/resolver/app), rồi tăng TTL. Split-horizon trả IP khác cho internal/external. AD-integrated DNS lưu zone trong AD, dynamic update an toàn, SRV cho DC. Lỗi sau đổi IP thường do cache; tôi kiểm tra dig authoritative vs resolver và flush cache. Tôi không lặp góc DNS cho app Java (đó là câu khác).

> Senior tip: TTL là "hợp đồng cache"; hạ TTL trước migrate là nguyên tắc bắt buộc. Đừng quên cache ở app layer (JVM, HttpClient) — đó là nguyên nhân downtime "vô hình" sau migrate.
`,
  follow: [
    'Bạn xử lý thế nào khi TTL đã hạ nhưng client vẫn cache IP cũ?',
    'Split-horizon DNS khác view-based DNS như thế nào?',
    'DNS tích hợp AD cần những điều kiện gì để dynamic update hoạt động?'
  ],
  tags: ['DNS', 'zone', 'TTL', 'split-horizon', 'Active Directory', 'migration']
},
{
  id: 'sysadmin-013',
  topic: 'sysadmin',
  level: 'senior',
  q: 'Firewall và NAT: stateful vs stateless, thứ tự rule first-match, SNAT/DNAT/port forwarding, default deny, rule bị che (shadowed), quy trình review và dọn rule thừa, ghi log rule.',
  a: `**Tóm tắt:** Firewall lọc packet theo rule. Stateful theo dõi connection state (NEW/ESTABLISHED/RELATED), cho phép reply tự động; stateless lọc từng packet độc lập. Rule thường first-match: packet khớp rule đầu tiên thì áp dụng, không xét tiếp. SNAT đổi source IP (outbound), DNAT đổi destination IP (inbound/port forwarding). Default deny: từ chối mọi thứ không cho phép. Rule shadowed: rule sau bị rule trước "che" → không bao giờ khớp. Review/dọn rule thừa: audit định kỳ, xóa rule không dùng, ghi log rule để biết rule nào thực sự khớp.

### Hiểu nhanh
Firewall là "bảo vệ cửa": kiểm tra từng người vào/ra theo danh sách. Stateful là bảo vệ nhớ "người này đã vào rồi, cho ra"; stateless kiểm tra mỗi lần. First-match là "đọc danh sách từ trên xuống, gặp điều kiện phù hợp thì quyết định ngay, không đọc tiếp". NAT là "đổi tên" khi đi qua cửa: SNAT đổi người gửi, DNAT đổi người nhận. Default deny là "không có trong danh sách = từ chối". Rule shadowed là "điều kiện sau bị điều kiện trước che" → không bao giờ áp dụng.

### Thuật ngữ (giải thích từ gốc)
- **Stateful firewall**: theo dõi connection table (state); cho phép reply packet của connection đã established mà không cần rule riêng.
- **Stateless firewall**: mỗi packet độc lập; phải cho phép cả hai chiều.
- **First-match**: rule đầu tiên khớp quyết định; rule sau không được xét.
- **SNAT (Source NAT)**: đổi source IP của packet đi ra (outbound masquerade).
- **DNAT (Destination NAT)**: đổi destination IP/port của packet đi vào (port forwarding).
- **Default deny**: policy mặc định DROP/REJECT cho traffic không khớp rule.
- **Shadowed rule**: rule bị rule trước "che" vì điều kiện bao hàm/bao trùm.
- **Connection tracking (conntrack)**: kernel theo dõi state; table có giới hạn.

### Stateful vs stateless
- Stateful: rule chỉ cần cho NEW; ESTABLISHED/RELATED tự cho phép (qua conntrack). Tiện, ít rule, nhưng conntrack table có thể đầy (DDoS, nhiều connection).
- Stateless: phải viết rule cả hai chiều; không phụ thuộc conntrack, phù hợp high-throughput/low-latency, nhưng phức tạp và dễ sót.
- conntrack table đầy → packet bị drop dù rule cho phép → theo dõi {{conntrack -L | wc -l}} và max.

### Thứ tự rule first-match
- Rule đọc từ trên xuống; packet khớp rule đầu → áp dụng action, dừng.
- Nên đặt rule cụ thể trước, rule chung sau.
- Ví dụ: allow SSH từ admin IP trước, deny SSH từ mọi IP sau; nếu đảo → deny trước che allow.
- Một số firewall (nftables chains) có priority; vẫn first-match trong chain.

### SNAT / DNAT / port forwarding
- **SNAT/Masquerade**: máy nội bộ IP private đi ra internet → firewall đổi source IP thành public IP. Masquerade tự lấy IP interface (cho DHCP IP thay đổi).
~~~text
iptables -t nat -A POSTROUTING -o eth0 -j MASQUERADE
~~~
- **DNAT/Port forwarding**: traffic từ internet đến public IP:port → firewall forward đến server nội bộ IP:port.
~~~text
iptables -t nat -A PREROUTING -p tcp --dport 443 -j DNAT --to-destination 10.0.10.20:443
~~~
- Cần cả DNAT (nat table) và filter rule cho phép forward (filter table FORWARD chain).
- Hairpin NAT: client nội bộ truy cập public IP của chính mình → cần NAT loopback.

### Default deny
- Policy mặc định DROP (hoặc REJECT). Chỉ cho phép những gì cần.
- DROP âm thầm (không reply) → attacker không biết port có tồn tại; REJECT trả ICMP port unreachable → client fail nhanh.
- Default deny cho INPUT, FORWARD, OUTPUT (nếu cần).

### Rule shadowed
- Rule A: allow tcp 80 from 10.0.0.0/8
- Rule B: deny tcp 80 from 10.0.10.5
- Rule B bị shadowed vì A bao hàm B → B không bao giờ khớp.
- Phát hiện: tool firewall analyzer, hoặc manual review; hoặc log rule hit count.
- Cách phòng: đặt deny cụ thể trước allow chung.

### Quy trình review và dọn rule thừa
1. Export rule set (iptables-save, nft list ruleset, firewall-cmd --list-all).
2. Ghi log rule hit (log prefix) trong 30-90 ngày để biết rule nào thực sự khớp.
3. Xóa rule không hit trong 90 ngày (sau xác nhận với owner).
4. Consolidate rule trùng/overlap.
5. Document mỗi rule: purpose, owner, expiry.
6. Review định kỳ (quý) với security team.
7. Test rule change trong staging trước production.

### Ghi log rule
- iptables: {{iptables -t filter -A INPUT -p tcp --dport 443 -j LOG --log-prefix "FW-DROP: " --log-level 4}} rồi {{iptables -t filter -A INPUT -p tcp --dport 443 -j DROP}}.
- nftables: {{log prefix "FW-DROP: " drop}}.
- Log vào journal/syslog; centralize (ELK/SIEM).
- Cẩn thận: log quá nhiều → disk đầy, performance; chỉ log deny hoặc rule quan trọng.

### Lỗi hay gặp
1. Rule order sai → allow bị che bởi deny.
2. Quên filter rule sau DNAT → port forwarding không hoạt động.
3. conntrack table đầy → drop dù rule cho phép.
4. Default allow → security hole.
5. Rule thừa tích lũy → audit fail, performance.
6. Log mọi packet → disk đầy.

### Ví dụ đời thực
Triệu chứng: HƯ CẤU, firewall có 2000 rule, audit phát hiện 40% không hit trong 6 tháng; một rule "allow all from 0.0.0.0/0 to port 22" che các rule deny sau → SSH brute force từ internet. Điều tra: rule order sai, shadowed. Xử lý: sắp xếp lại (deny cụ thể trước allow chung), xóa rule không hit, thêm log prefix, review định kỳ. Sau 3 tháng rule còn 800, SSH brute force giảm 99%, audit pass.

### Trả lời mẫu khi phỏng vấn
Firewall stateful theo dõi connection state, stateless lọc từng packet. Rule first-match: đặt cụ thể trước, chung sau. SNAT đổi source (outbound), DNAT đổi destination (inbound/port forwarding). Default deny. Rule shadowed xảy ra khi rule trước bao trùm rule sau → sắp xếp lại. Tôi review rule định kỳ: log hit count, xóa rule không dùng, document owner/purpose, test staging. Ghi log deny để phát hiện scanning. conntrack table phải theo dõi để tránh drop dù rule cho phép.

> Senior tip: Firewall không phải "set once"; rule tích lũy là nợ kỹ thuật. Log hit count + review định kỳ + default deny là ba trụ cột. Shadowed rule là lỗi phổ biến nhất khi firewall lớn — luôn sắp xếp deny cụ thể trước allow chung.
`,
  follow: [
    'conntrack table đầy thì xử lý thế nào?',
    'Hairpin NAT là gì và khi nào cần?',
    'Bạn kiểm tra rule shadowed bằng tool nào?'
  ],
  tags: ['firewall', 'NAT', 'SNAT', 'DNAT', 'stateful', 'security']
},
{
  id: 'sysadmin-014',
  topic: 'sysadmin',
  level: 'senior',
  q: 'VPN: site-to-site IPsec (IKEv2, phase 1/phase 2, lỗi không khớp proposal/subnet), remote-access (SSL VPN, WireGuard), split tunneling vs full tunnel, MFA, theo dõi tunnel down.',
  a: `**Tóm tắt:** VPN tạo tunnel mã hóa giữa các site hoặc user và mạng. Site-to-site IPsec: IKEv2 thương lượng SA (phase 1: IKE SA, phase 2: IPsec SA), lỗi thường do proposal/subnet mismatch. Remote-access: SSL VPN (TLS) hoặc WireGuard. Split tunneling chỉ gửi traffic công ty qua VPN (tiết kiệm băng thông, rủi ro leak); full tunnel gửi mọi traffic qua VPN (an toàn hơn, chậm hơn). MFA cho remote-access. Theo dõi tunnel down bằng monitoring + alert + auto-reconnect.

### Hiểu nhanh
VPN là "đường hầm bí mật" qua internet công cộng. Site-to-site là hầm giữa hai văn phòng; remote-access là hầm từ laptop cá nhân đến văn phòng. IPsec là giao thức xây hầm với hai giai đoạn thương lượng (phase 1: làm quen, phase 2: thỏa thuận mã hóa). Nếu hai bên không đồng ý proposal (thuật toán) hoặc subnet, hầm không dựng. Split tunneling là "chỉ traffic công ty đi hầm, traffic khác đi đường thường" — nhanh nhưng có rủi ro. Full tunnel là "mọi traffic đi hầm" — an toàn nhưng chậm.

### Thuật ngữ (giải thích từ gốc)
- **IPsec**: bộ giao thức mã hóa packet (ESP/AH) + key management (IKE).
- **IKE (Internet Key Exchange)**: thương lượng key và SA. IKEv2 hiện đại, nhanh, hỗ trợ MOBIKE.
- **Phase 1 (IKE SA)**: xác thực peer (PSK/certificate) và thương lượng encryption/integrity/DH group.
- **Phase 2 (IPsec SA / Child SA)**: thương lượng encryption cho data, xác định subnet (traffic selectors).
- **Proposal**: tập thuật toán (encryption: AES-256, integrity: SHA-256, DH group: 14/19/20, lifetime).
- **Traffic selector**: subnet/IP/port được bảo vệ bởi tunnel.
- **SSL VPN**: VPN qua TLS (OpenVPN, FortiSSL), chạy trên port 443, dễ đi qua firewall.
- **WireGuard**: VPN hiện đại, kernel module, key-based, đơn giản, hiệu năng cao.
- **Split tunneling**: chỉ route subnet công ty qua VPN; internet traffic đi trực tiếp.
- **Full tunnel**: default route qua VPN; mọi traffic đi qua VPN.
- **MFA**: xác thực hai yếu tố cho remote-access.

### Site-to-site IPsec (IKEv2)
1. Phase 1: IKE_SA_INIT (DH exchange, nonce) → IKE_AUTH (xác thực peer, establish IKE SA).
2. Phase 2: CREATE_CHILD_SA (thương lượng IPsec SA, traffic selectors).
3. Data: ESP mã hóa packet giữa subnet.

Lỗi thường:
- **Proposal mismatch**: encryption/integrity/DH group khác nhau → phase 1 fail. Log: "no proposal chosen".
- **Subnet mismatch**: traffic selectors khác nhau → phase 2 fail. Ví dụ site A bảo vệ 10.0.0.0/24, site B bảo vệ 10.0.1.0/24 → phải khai báo đúng cả hai bên (mirror).
- **PSK mismatch / certificate expiry** → auth fail.
- **NAT traversal**: nếu một bên sau NAT, cần NAT-T (UDP 4500).
- **Lifetime mismatch**: SA lifetime khác → rekey fail (thường auto).

Debug: {{ipsec statusall}}, {{journalctl -u strongswan}}, {{tcpdump esp}}, kiểm tra proposal/subnet mirror.

### Remote-access VPN
- **SSL VPN**: client TLS đến gateway, gateway bridge vào mạng. Dễ deploy, port 443, nhưng overhead TLS và client proprietary.
- **WireGuard**: key-based, UDP, kernel-level, đơn giản config, hiệu năng cao. Cần manage key và IP allocation.
- **OpenVPN**: TLS-based, linh hoạt, mature.

### Split tunneling vs full tunnel
- **Split tunneling**: chỉ traffic công ty qua VPN. Ưu: tiết kiệm băng thông, latency thấp cho internet. Nhược: rủi ro leak (DNS leak, malicious site bypass VPN), khó enforce security policy.
- **Full tunnel**: mọi traffic qua VPN. Ưu: security policy đồng nhất, DNS qua VPN. Nhược: băng thông VPN tăng, latency, single point.
- Compromise: split tunneling cho trusted domain, full tunnel cho sensitive.

### MFA cho remote-access
- SSL VPN: tích hợp RADIUS/LDAP + MFA (TOTP/push).
- WireGuard: key-based (không password), MFA khó hơn; dùng short-lived key hoặc portal cấp key sau MFA.
- MFA nên ở gateway, không ở từng app.

### Theo dõi tunnel down
- Monitoring: SNMP/agent check tunnel state, IKE SA count, traffic.
- Alert: tunnel down > X phút → page on-call.
- Auto-reconnect: IKEv2 MOBIKE, DPD (Dead Peer Detection) để phát hiện peer down.
- Backup: secondary tunnel (redundant peer), failover.
- Log: IKE negotiation log, packet drop.

### Lỗi hay gặp
1. Proposal mismatch → phase 1 fail; kiểm tra cả hai bên.
2. Subnet mirror sai → phase 2 fail.
3. NAT-T không bật → tunnel fail qua NAT.
4. Split tunneling DNS leak → user resolve internal name qua public DNS.
5. Key/certificate expiry → tunnel down đột ngột.
6. Không monitoring → tunnel down lâu không biết.

### Ví dụ đời thực
Triệu chứng: HƯ CẤU, site-to-site VPN giữa HQ và branch down sau upgrade firewall. Điều tra: {{ipsec statusall}} cho thấy phase 1 fail; log "no proposal chosen". So sánh config: HQ dùng AES-256/SHA-256/DH14, branch dùng AES-128/SHA-1/DH2 → mismatch. Xử lý: đồng bộ proposal cả hai bên, restart IKE, kiểm tra phase 2 subnet mirror, test ping cross-site. Kết quả: tunnel up trong 5 phút, traffic khôi phục. Sau đó thêm config template để tránh drift, monitoring tunnel state + alert.

### Trả lời mẫu khi phỏng vấn
VPN site-to-site IPsec: IKEv2 phase 1 thương lượng IKE SA (proposal), phase 2 thương lượng IPsec SA (subnet). Lỗi thường proposal mismatch hoặc subnet không mirror. Remote-access dùng SSL VPN hoặc WireGuard. Split tunneling tiết kiệm băng thông nhưng rủi ro leak; full tunnel an toàn hơn nhưng chậm. MFA ở gateway. Theo dõi tunnel bằng monitoring + DPD + alert; auto-reconnect và redundant peer. Tôi debug bằng ipsec statusall, log, tcpdump.

> Senior tip: IPsec tunnel down thường do config drift giữa hai bên; luôn dùng template và kiểm tra proposal/subnet mirror. Monitoring tunnel state là bắt buộc — tunnel down mà không biết thì downtime kéo dài.
`,
  follow: [
    'DPD (Dead Peer Detection) hoạt động thế nào?',
    'WireGuard khác IPsec/OpenVPN thế nào về vận hành?',
    'Bạn xử lý DNS leak trong split tunneling như thế nào?'
  ],
  tags: ['VPN', 'IPsec', 'IKEv2', 'WireGuard', 'SSL VPN', 'tunnel']
},
{
  id: 'sysadmin-015',
  topic: 'sysadmin',
  level: 'lead',
  q: 'Thiết kế mạng cho văn phòng 200 người + phòng server nhỏ: core/access switch, VLAN, Wi-Fi doanh nghiệp WPA2/WPA3-Enterprise 802.1X + RADIUS, 2 ISP failover, firewall, sơ đồ ~~~flow, ngân sách và điểm lỗi đơn.',
  a: `**Tóm tắt:** Thiết kế mạng cho 200 người + phòng server nhỏ: L2 access switch per floor, L3 core switch routing inter-VLAN, VLAN theo role (employee, guest, server, management, voice), Wi-Fi enterprise WPA2/WPA3-Enterprise với 802.1X + RADIUS (AD/NPS), 2 ISP failover qua firewall (active/standby hoặc load-balance), firewall stateful default deny. Sơ đồ flow minh hoạ. Ngân sách: switch L2/L3, firewall, AP, RADIUS (có thể trên AD), ISP. Điểm lỗi đơn: core switch, firewall, ISP, RADIUS → redundancy.

### Hiểu nhanh
Thiết kế mạng văn phòng như thiết kế tòa nhà: access switch là "ổ cắm điện từng phòng" (L2), core switch là "tủ điện trung tâm" (L3 routing), firewall là "bảo vệ cửa chính", ISP là "đường vào thành phố". VLAN là "phòng ban" tách broadcast. Wi-Fi enterprise là "khóa cửa bằng thẻ nhân viên" (802.1X). 2 ISP là "hai đường vào" để không bị cô lập. Điểm lỗi đơn là "nếu một thiết bị chết, toàn bộ ngừng" → cần redundancy.

### Thuật ngữ (giải thích từ gốc)
- **Access switch**: switch L2 kết nối endpoint (PC, phone, AP, camera). Port access VLAN.
- **Core/distribution switch**: switch L3 routing inter-VLAN, aggregation.
- **VLAN**: tách broadcast domain theo role.
- **802.1X**: port-based network access control; client phải authenticate trước khi được vào mạng.
- **RADIUS**: Authentication, Authorization, Accounting server (NPS trên Windows, FreeRADIUS).
- **WPA2/WPA3-Enterprise**: Wi-Fi dùng 802.1X + RADIUS, mỗi user có credential riêng (không PSK chung).
- **Failover**: khi ISP chính down, chuyển sang ISP phụ.
- **Single point of failure (SPOF)**: một thiết bị chết làm toàn bộ ngừng.

### VLAN thiết kế
- VLAN 10: Employee (PC, laptop) — internet + intranet
- VLAN 20: Guest Wi-Fi — internet only, isolated
- VLAN 30: Server (small server room) — intranet, limited internet
- VLAN 40: Voice (IP phone) — QoS priority
- VLAN 50: Management (switch/router/firewall mgmt) — restricted
- VLAN 99: Native/unused — security

### Sơ đồ flow
~~~flow
title: Office Network 200 users
dir: TB
isp1[ISP1 Primary] --> fw[Firewall HA]
isp2[ISP2 Backup] --> fw
fw --> core[Core L3 Switch]
core --> acc1[Access Switch Floor1]
core --> acc2[Access Switch Floor2]
core --> acc3[Access Switch Floor3]
core --> srv[Server Room Switch]
acc1 --> ap1[Wi-Fi AP Floor1]
acc2 --> ap2[Wi-Fi AP Floor2]
ap1 --> radius[RADIUS on AD]
ap2 --> radius
radius --> ad[Active Directory]
~~~

### Core/access switch
- Access: L2 switch 24/48 port PoE (cho AP, phone), port security, 802.1X.
- Core: L3 switch với SVI per VLAN, routing, ACL giữa VLAN (guest → internet only).
- Redundancy: dual core (stack/VRRP) nếu ngân sách cho phép; nếu không, single core + spare.

### Wi-Fi enterprise (802.1X + RADIUS)
- AP broadcast SSID "Corp" với WPA2/WPA3-Enterprise.
- Client join → AP forward EAP to RADIUS (NPS on Windows Server/AD).
- RADIUS authenticate against AD (user/group), trả VLAN assignment (dynamic VLAN) hoặc fixed VLAN.
- Guest SSID riêng: captive portal hoặc PSK, isolated VLAN.
- RADIUS redundancy: 2 NPS server (primary/secondary) hoặc FreeRADIUS cluster.

### 2 ISP failover
- Firewall có 2 WAN interface: primary (ISP1) và backup (ISP2).
- Failover: monitor gateway (ping/HTTP) → nếu fail, switch default route to ISP2.
- Load-balance: per-session hoặc per-destination (cân nhắc stateful).
- DNS: failover DNS hoặc anycast.
- SLA: ISP1 99.9%, ISP2 99.5% (backup).

### Firewall
- Stateful, default deny.
- Zone: WAN, LAN, DMZ (server), Guest.
- Rule: LAN → WAN (allow HTTP/HTTPS), Guest → WAN (allow HTTP/HTTPS, deny LAN), WAN → DMZ (allow specific ports), management → all (restricted).
- NAT: SNAT for outbound, DNAT for inbound services (mail, VPN).

### Ngân sách (ước tính, HƯ CẤU)
- Core L3 switch: $3,000-8,000
- Access switch x3: $1,500-3,000 each
- Firewall HA: $2,000-5,000
- Wi-Fi AP x6-10: $300-600 each
- RADIUS: trên AD (đã có) hoặc FreeRADIUS VM
- ISP: $200-500/tháng x2
- Tổng: ~$15,000-30,000 hardware + recurring.

### Điểm lỗi đơn (SPOF) và redundancy
- Core switch → dual core/stack.
- Firewall → HA pair (active/passive).
- RADIUS → 2 server.
- ISP → 2 ISP failover.
- Power → UPS, dual PSU.
- Nếu ngân sách hạn chế: single core + spare on shelf, manual failover; document runbook.

### Lỗi hay gặp
1. Dùng PSK cho Wi-Fi doanh nghiệp → không revoke được khi nhân viên nghỉ; dùng 802.1X.
2. Guest VLAN không isolated → guest truy cập server.
3. Native VLAN 1 → security risk.
4. Không monitoring ISP → failover không trigger.
5. RADIUS single server → nếu down, Wi-Fi fail.

### Ví dụ đời thực
Triệu chứng: HƯ CẤU văn phòng 200 người, mạng hiện tại flat (một VLAN), Wi-Fi dùng PSK chung, một ISP. Audit yêu cầu tách mạng và bảo mật. Thiết kế: 3 VLAN (employee/guest/server), core L3 switch, firewall HA, Wi-Fi 802.1X + NPS, 2 ISP failover. Triển khai theo phase: VLAN + core trước, sau đó Wi-Fi, cuối cùng ISP failover. Kết quả: guest isolated, nhân viên nghỉ revoke qua AD, ISP failover test pass (30s switchover), audit pass.

### Trả lời mẫu khi phỏng vấn
Tôi thiết kế theo lớp: access switch L2 per floor, core L3 switch routing inter-VLAN, VLAN theo role (employee/guest/server/management/voice), Wi-Fi WPA2/WPA3-Enterprise 802.1X + RADIUS (AD/NPS) để revoke theo user, 2 ISP failover qua firewall stateful default deny. Sơ đồ flow minh hoạ traffic. Ngân sách ước tính $15-30k. SPOF: core, firewall, RADIUS, ISP → redundancy theo ngân sách. Tôi triển khai theo phase và test failover.

> Senior tip: Thiết kế mạng bắt đầu từ VLAN và security zone, không từ thiết bị. Redundancy theo ngân sách: nếu không đủ tiền cho HA, hãy có spare + runbook + monitoring để phát hiện sớm.
`,
  follow: [
    'Dynamic VLAN assignment qua RADIUS hoạt động thế nào?',
    'Bạn test failover ISP như thế nào mà không ảnh hưởng user?',
    'Khi nào cần L3 switch thay vì router-on-a-stick?'
  ],
  tags: ['network design', 'VLAN', '802.1X', 'RADIUS', 'ISP failover', 'firewall']
},
{
  id: 'sysadmin-016',
  topic: 'sysadmin',
  level: 'senior',
  q: 'Cân bằng tải và HA cho dịch vụ nội bộ: L4 vs L7, HAProxy + keepalived (VRRP, virtual IP), health check, sticky session, split-brain và cách tránh.',
  a: `**Tóm tắt:** Load balancing phân phối traffic giữa nhiều backend. L4 (transport) cân bằng theo IP/port, không hiểu HTTP; L7 (application) cân bằng theo HTTP header/path/host. HAProxy làm L7/L4 LB. keepalived dùng VRRP để cung cấp virtual IP (VIP) cho HAProxy active/standby. Health check phát hiện backend down và loại khỏi pool. Sticky session gắn user đến backend cố định (session affinity). Split-brain: hai node đều active → VIP conflict; tránh bằng quorum, STONITH, hoặc keepalived với unicast + priority.

### Hiểu nhanh
Load balancer là "người điều phối": nhận request và phân phối đến nhiều server (backend) để không quá tải. L4 là "điều phối theo địa chỉ" (IP/port), không đọc nội dung; L7 là "điều phối theo nội dung" (URL, header). HAProxy là phần mềm điều phối. keepalived + VRRP là "hai điều phối viên cùng một địa chỉ ảo (VIP)"; một người active, một standby; nếu active chết, standby takeover. Health check là "kiểm tra sức khỏe backend"; backend bệnh → loại ra. Sticky session là "khách quen luôn gặp cùng nhân viên". Split-brain là "hai điều phối viên cùng nghĩ mình là chính" → conflict; tránh bằng cơ chế đồng thuận.

### Thuật ngữ (giải thích từ gốc)
- **L4 load balancing**: cân bằng theo TCP/UDP (IP, port); không parse HTTP. Nhanh, ít overhead, không hiểu application.
- **L7 load balancing**: cân bằng theo HTTP (host, path, header, cookie). Linh hoạt, có thể route /api → backend A, /static → backend B.
- **HAProxy**: phần mềm load balancer open-source, hỗ trợ L4/L7, health check, ACL, stats.
- **keepalived**: daemon cung cấp VRRP (Virtual Router Redundancy Protocol) cho HA.
- **VRRP**: giao thức election: node có priority cao nhất giữ VIP; nếu fail, node khác takeover.
- **VIP (Virtual IP)**: IP ảo được advertise bởi active node; client kết nối VIP.
- **Health check**: probe backend (HTTP GET, TCP connect) để xác định healthy.
- **Sticky session (session affinity)**: gắn client đến backend cố định (cookie, source IP).
- **Split-brain**: hai node đều active cùng VIP → conflict, packet loss.
- **STONITH**: "Shoot The Other Node In The Head" — fencing để kill node không phản hồi.

### L4 vs L7
| Tiêu chí | L4 | L7 |
|---|---|---|
| Hiểu HTTP | Không | Có |
| Route theo path/host | Không | Có |
| Hiệu năng | Cao | Thấp hơn (parse) |
| SSL termination | Có thể | Có (decrypt tại LB) |
| Use case | TCP/UDP generic, DB, game | Web app, API, microservices |

### HAProxy + keepalived (VRRP)
- Hai node HAProxy: node1 (priority 101), node2 (priority 100). VIP 10.0.10.100.
- keepalived advertise VIP trên node active. Client kết nối VIP.
- Nếu node1 fail (health check fail), node2 takeover VIP (gratuitous ARP).
- Failover time: VRRP advertisement interval (default 1s) + skew; thực tế 1-3s.
- Config keepalived:
~~~text
vrrp_instance VI_1 {
    state MASTER
    interface eth0
    virtual_router_id 51
    priority 101
    advert_int 1
    authentication { auth_type PASS; auth_pass secret }
    virtual_ipaddress { 10.0.10.100/24 }
    track_script { chk_haproxy }
}
~~~
- track_script: kiểm tra HAProxy process; nếu chết, priority giảm → failover.

### Health check
- HAProxy backend health check: HTTP GET /health, expect 200. Nếu fail N lần → mark DOWN, loại khỏi pool.
- Active vs passive: active probe định kỳ; passive dựa trên request failure.
- Health check endpoint nên lightweight (không DB heavy) và phản ánh readiness (DB connected, cache warmed).
- Graceful: backend drain (stop new connections, finish existing) trước khi remove.

### Sticky session
- Khi app stateful (session in-memory), cần sticky để user luôn gặp cùng backend.
- HAProxy: cookie-based ({{cookie SERVERID insert indirect nocache}}) hoặc source IP hash.
- Nhược: backend fail → session lost; scale kém (user tied to node).
- Tốt hơn: externalize session (Redis) → không cần sticky, LB round-robin.

### Split-brain và cách tránh
- Split-brain: hai node đều active VIP → client nhận ARP từ cả hai → packet loss, state inconsistent.
- Nguyên nhân: network partition, node không detect peer fail correctly.
- Cách tránh:
  1. Quorum: cần > N/2 node đồng ý (với 2 node khó; dùng 3 node hoặc witness).
  2. STONITH/fencing: node không phản hồi → kill nó (IPMI/iLO) để tránh cùng active.
  3. Unicast VRRP: dùng unicast thay vì multicast (một số cloud không support multicast).
  4. Monitoring: alert khi cả hai node đều MASTER.
  5. Keepalived với {{nopreempt}} (standby không tự takeover khi master recover) — tránh flapping.
- Với 2 node, split-brain risk cao; cân nhắc 3 node hoặc managed LB (cloud).

### Lỗi hay gặp
1. Health check quá nặng → backend overload; dùng lightweight /health.
2. Sticky session với cookie không secure → session hijack.
3. VRRP multicast bị block (cloud) → dùng unicast.
4. Không fencing → split-brain.
5. Failover không test → khi cần thì fail.
6. Graceful drain không implement → request bị drop khi remove backend.

### Ví dụ đời thực
Triệu chứng: HƯ CẤU, dịch vụ internal API behind HAProxy + keepalived; sau network partition, cả hai node đều MASTER → VIP conflict → 50% request fail. Điều tra: multicast VRRP bị block trên một segment, node2 không nhận advert từ node1 → tự promote. Xử lý: chuyển sang unicast VRRP, thêm fencing (IPMI reset node không phản hồi), monitoring alert khi >1 MASTER, test failover quarterly. Sau đó không còn split-brain; failover test pass <3s.

### Trả lời mẫu khi phỏng vấn
L4 cân bằng theo IP/port, L7 theo HTTP. HAProxy làm LB; keepalived + VRRP cung cấp VIP cho HA. Health check lightweight phát hiện backend down. Sticky session khi app stateful, nhưng tốt hơn externalize session. Split-brain tránh bằng quorum/fencing/unicast/monitoring. Tôi test failover định kỳ và document runbook.

> Senior tip: HA không phải "có 2 node"; split-brain là rủi ro lớn nhất với 2 node. Fencing + monitoring + test failover định kỳ là ba thứ phải có; nếu không, redundancy chỉ là ảo.
`,
  follow: [
    'Khi nào dùng L4 thay vì L7 cho database traffic?',
    'Bạn thiết kế health check endpoint thế nào cho readiness vs liveness?',
    'STONITH cần những điều kiện hạ tầng gì?'
  ],
  tags: ['load balancing', 'HAProxy', 'keepalived', 'VRRP', 'HA', 'split-brain']
},
{
  id: 'sysadmin-017',
  topic: 'sysadmin',
  level: 'mid',
  q: 'Công ty HƯ CẤU chạy Active Directory Domain Services (AD DS) với nhiều domain controller (DC). Bạn cần giải thích cho ban lãnh đạo và team vận hành: domain, forest, OU, group (security vs distribution; domain local/global/universal) và 5 vai trò FSMO. Một DC chết thì chuyện gì xảy ra; khi nào transfer và khi nào seize FSMO; cleanup như thế nào?',
  a: `**Tóm tắt:** AD DS là dịch vụ danh mục (directory service) trên Windows Server, lưu user, group, computer và object khác trong database, rồi đồng bộ (replication) giữa nhiều DC. Domain là ranh giới bảo mật/kinh doanh và đơn vị replication chính; forest là hệ thống con gốc chia sẻ schema và cấu hình; OU (Organizational Unit) là container logic trong domain để nhóm object và gắn GPO, không phải ranh giới bảo mật. Group security dùng để cấp quyền; group distribution chỉ để gửi mail. Scope group: domain local (dùng để phân quyền, thành viên có thể lấy từ nhiều domain), global (thành viên cùng domain, thường được nhúng vào domain local/universal), universal (thành viên mọi domain trong forest, bản sang Global Catalog). 5 vai trò FSMO (Flexible Single Master Operation) là 5 vai trò "một máy chủ giữ vai trò nhất định" để tránh xung đột: Schema master, Domain naming master, RID master, PDC emulator và Infrastructure master. Schema master là forest-wide; 4 còn lại theo domain (domain naming master riêng từng domain). DC chết: AD là multi-master, client tìm DC qua DNS SRV và DC locator; nếu còn DC khác trong site/subnet thì đăng nhập thường vẫn chạy, nhưng vai trò FSMO cụ thể có thể làm một số tác vụ chậm/lỗi. Transfer là chuyển vai trò graceful khi DC nguồn còn online và lành; seize là giả định DC đã mất vĩnh viễn và vẫn giữ vai trò, chỉ dùng khi thật sự không thể khôi phục, và chỉ seize vai trò cần thiết.

### Hiểu nhanh
AD giống một "sổ đăng ký khối lập pháp" của công ty: mỗi người (user), máy (computer) và nhóm (group) là một mục (object). Domain giống "tổ chức" có lãnh đạo riêng và database riêng nhưng cùng schema; forest là "liên minh các tổ chức" chia sẻ quy chế chung (schema). OU giống "phòng ban/campus" trong một tổ chức: bạn đặt mục vào đây để quản lý và áp dụng chính sách (GPO), nhưng việc xâm phạm vào OU không tự động xâm phạm tổ chức khác. Group giống "thẻ quyền": security group là thẻ được dùng để mở cửa (quền thể quyền), distribution group là danh sách gửi thư, không mang quyền. FSMO giống "một người ký duy nhất" cho một số việc dễ tranh chấp: nếu hai máy cùng làm, có thể tạo mâu thuẫn, nên chọn một máy chủ làm đầu mối.

### Thuật ngữ (giải thích từ gốc)
- **DC (Domain Controller)**: máy chạy AD DS và phục vụ đăng nhập, truy vấn directory, replication. Một domain có nhiều DC; mỗi DC có database AD riêng (thường file NTDS.dit) và nhánh SYSVOL.
- **Domain**: ranh giới bảo mật và replication cơ bản; có namespace (ví dụ hucau.local), schema, policy và cây OU riêng.
- **Forest**: tập các domain cùng schema, cấu hình và namespace gốc; forest là ranh giới bảo mật cao nhất của AD.
- **Tree**: nhóm domain chia sẻ namespace gốc; forest là một hoặc nhiều tree.
- **OU**: container logic trong domain, không phải security boundary; dùng để tổ chức object và link GPO. Một object thuộc một OU (hoặc container khác), không thuộc nhiều OU.
- **Group security**: group có thể được dùng trong quyền NTFS/share, GPO, ACL; thành viên có thể là user/computer/group. **Group distribution**: chỉ dùng cho mail distribution (Exchange/email), không dùng cho quyền.
- **Domain local group**: thường tạo trong domain chứa resource; thành viên có thể là user/group từ nhiều domain trong forest; quyền gán cho group này. **Global group**: thường tạo trong domain người dùng; thành viên cùng domain (user/group/computer cùng domain); có thể là member của domain local/universal trong domain khác. **Universal group**: thành viên từ mọi domain trong forest; được ghi vào Global Catalog; dùng cho các trường hợp cần xuyên domain, nhưng tăng tải GC và có hạn chế về nesting.
- **GC (Global Catalog)**: DC chứa bản sao phần tử phổ biến của forest (và có thể toàn bộ object tùy cấu hình), giúp tra cứu universal group và cross-domain. GC là dịch vụ/vai trò trên DC, không phải một trong 5 FSMO.
- **FSMO**: 5 vai trò single-master. **Schema master**: sửa schema (định nghĩa object/atribut). **Domain naming master**: thêm/loại domain, một số thao tác đặt tên/chuyển object giữa domain. **RID master**: cấp RID (số phân giới hạn object) cho DC trong domain; hết pool có thể tạo account lỗi. **PDC emulator**: đầu mối thời gian, một số tác vụ mật khẩu/khóa, trust và DC locator theo hành vi lịch sử; nhiều thao tác vẫn chấp nhận trên DC khác nhưng PDC là điểm chuẩn. **Infrastructure master**: cập nhật thông tin object/xuất hiện group cross-domain; trong single-domain mà tất cả DC là GC, vai trò này ít quan trọng và đôi khi không nên đặt trên GC.
- **Transfer**: chuyển vai trò từ DC này sang DC khác khi cả hai khỏe, có handshake, không mất role. **Seize**: assume vai trò khi DC nguồn mất, không có handshake; rủi ro nếu nguồn thực sự còn online. **Metadata cleanup**: xoá metadata của DC không còn (computer object, connection replication, DNS nếu cần) để không còn tham chiếu sai.
- **Replication**: AD dùng multi-master, replication theo tính bền (USN, replication vector), DC khác nhau nhận update; không phải lúc nào cũng tức thời. **USN** là marker update; **repadmin** (Adminpak/RSAT) kiểm tra replication.

### Bước 1: hiểu hiện trạng trước khi nói "DC chết"
Kiểm tra AD và mạng trước khi kết luận:
~~~text
netdom query fsmo
Get-ADForest | Format-List SchemaMaster, DomainNamingMaster
Get-ADDomain | Format-List PDCEmulator, RIDMaster, InfrastructureMaster
Get-ADDomainController -Filter * | Select-Object Name, Site, IsGlobalCatalog
dcdiag /v
repadmin /showrepl
repadmin /replsummary
~~~
{{netdom query fsmo}} (hoặc AD Sites and Services / AD Domains and Trusts) liệt kê DC giữ từng role. {{Get-ADDomainController}} cho thấy DC, site và GC. {{dcdiag /v}} kiểm tra sức khỏe DC (replication, advertising, DNS, services); {{repadmin /showrepl}} cho thấy lỗi replication giữa cặp DC; {{/replsummary}} tóm tắt. Nếu chỉ một DC down nhưng còn DC khác trong site, nhiều chức năng vẫn chạy; nếu DC đó là GC duy nhất hoặc site chỉ có một DC, có thể chậm/lỗi đăng nhập cho nhóm người dùng đó.

### Bước 2: một DC chết thì chuyện gì?
AD là multi-master: update được ghi trên nhiều DC và lan ra. Client dùng DNS SRV (ví dụ _ldap._tcp.dc._msdcs...) và DC locator để chọn DC; nếu DC chọn bị down, client thử DC khác (có thời gian chờ/retry). Vì vậy "một DC chết" không đồng nghĩa "mọi người không đăng nhập". Nhưng:
- Nếu DC đó giữ **PDC emulator** và là DC duy nhất cho một site/domain, các tác vụ phụ thuộc PDC (một số thay đổi policy mật khẩu/khóa, thời gian, một số thao tác trust, hành vi DC locator) có thể chậm hoặc lỗi; đăng nhập thường vẫn dùng DC khác nếu có.
- Nếu DC đó là **GC duy nhất** của forest, tra cứu universal group/cross-domain có thể chậm/lỗi; nếu single-domain và tất cả DC là GC, mất một GC thường không làm sập nếu còn GC khác.
- Nếu **RID master** mất, tạo account mới có thể lỗi khi RID pool cạn (pool thường lớn, tức thời ít nhiều); nếu **domain naming master** mất, thêm/loại domain hoặc một số thao tác đặt tên/chuyển object giữa domain có thể lỗi; nếu **schema master** mất, sửa schema có thể lỗi; nếu **Infrastructure master** mất, một số cập nhật cross-domain có thể chậm.
- Nếu DC đó là máy duy nhất trong site và site không có DC khác, người dùng trong site có thể không đăng nhập được (trừ cache credential trên device, nhưng không phải cơ chế cho mọi trường hợp).
- Nếu DC chết là do ổ/disk lỗi, database có thể hỏng; cần khôi phục từ system state backup hoặc restore; không chạy seize ngay khi chưa biết.

### Bước 3: xử lý: xác định chết tạm hay vĩnh viễn
1. Xác minh: kiểm tra nguồn điện/RAID/network/service ({{Get-Service NTDS}}, {{Get-Service Netlogon}}, event log System/Directory Service), thử ping/port 389/88/445 nếu còn truy cập, {{dcdiag /s:<dc>}}, {{repadmin /showrepl}}. Nếu chỉ service chết hoặc network chập chờn, khắc phục rồi chờ replication ổn định; không seize.
2. Nếu DC tạm thời down: ưu tiên khôi phục DC gốc (nếu có dữ liệu chưa replicate) thay vì chuyển vai trò; sau khi về, kiểm tra replication và FSMO (role có thể vẫn nằm đó).
3. Nếu DC mất vĩnh viễn (hỏng hardware không khôi phục, smoke, quyết định thay): backup system state nếu còn khả năng, sau đó:
   - **Transfer** khi DC nguồn còn online và lành (ví dụ thay DC khỏe sang vị trí, hoặc chuẩn bị demote): dùng công cụ chuyển role có handshake, ví dụ {{Move-ADDirectoryServerOperationMasterRole -Identity DC02 -OperationMasterRole PDCEmulator}} (kiểm tra cú pháp theo module/phiên bản với {{Get-Help}}) hoặc AD DC snap-in. Transfer an toàn hơn vì có giao tiếp; nguồn sẽ không giữ role.
   - **Seize** khi DC nguồn đã mất vĩnh viễn và không thể khôi phục: chỉ seize role cần thiết, không seize cả 5 nếu không cần; ví dụ {{ntdsutil}} hoặc công cụ FSMO để assume. Sau seize: kiểm tra replication, chạy metadata cleanup cho DC cũ (ntdsutil metadata cleanup hoặc {{repadmin /cleanupmetadata}}), xoá computer object nếu DC thật sự không còn (cẩn thận nếu chỉ tạm offline), kiểm tra DNS SRV/records, kiểm tra GPO và dịch vụ. Nếu DC cũ quay lại, không kết nối tự động; xử lý theo quy trình (có thể demote/cleanup hoặc restore), vì hai DC cùng nghĩ mình giữ role gây split-brain.
4. Sau khi xử lý: chạy {{dcdiag /v}}, {{repadmin /replsummary}}, kiểm tra FSMO, kiểm tra đăng nhập/tài khoản, kiểm tra GPO/backup; ghi runbook và thời gian. Với DC mất dữ liệu, cân nhắc restore DC mới từ backup thay vì giữ database lỗi; không copy NTDS.dit giữa các phiên bản AD không tương thích.

### Sơ đồ cây AD
~~~flow
title: Cây Active Directory
dir: TB
forest[Forest chứa schema] -> root[Domain goc hucau.local]
root -> child[Domain con hucau.vn]
root -> ou1[OU Nhan vien]
root -> ou2[OU Khach lieu]
ou1 -> grp1[Group VN-Nhan-vien-All]
~~~

### Lỗi hay gặp
1. Seize khi DC chỉ tạm offline hoặc còn online: tạo hai DC giữ cùng role, split-brain; sau đó replication/GPO gây lỗi khó sửa.
2. Seize cả 5 role khi chỉ 1 role cần: tăng rủi ro và làm mất điểm chuẩn; hãy theo danh sách tác vụ đang chờ.
3. Không cleanup metadata/DNS: DC cũ vẫn xuất hiện, client thử máy chết, replication báo lỗi.
4. Coi OU là ranh giới bảo mật: OU không ngăn admin ở domain khác; cần group/scope/permission đúng.
5. Dùng universal group cho mọi thứ: tải GC và hạn chế nesting; hãy ưu tiên domain local cho phân quyền resource, global cho nhóm người dùng, universal khi thật cần xuyên domain.
6. Không kiểm tra GC/site: mất GC duy nhất hoặc DC duy nhất trong site có thể gây lỗi đăng nhập có chọn lọc.

### Ví dụ đời thực
Triệu chứng: HƯ CẤU có 4 DC ở 2 site; DC tại chi nhánh B mất điện, nhưng người dùng HQ vẫn đăng nhập. Điều tra: {{netdom query fsmo}} cho thấy PDC emulator nằm trên DC B; {{dcdiag}} DC B không trả lời, {{repadmin /showrepl}} giữa A và B có lỗi vì B chết, không phải lỗi replication hai chiều. Nhân viên đã seize PDC trên DC A trước khi xác nhận B mất vĩnh viễn; vài giờ sau B khởi động lại (UPS/RAID còn sống) và hai DC cùng nghĩ mình là PDC, lỗi logon và replication. Xử lý: tạm thời ưu tiên DC A, kiểm tra/đưa B về trạng thái an toàn, sau đó cleanup metadata và chuyển lại role đúng; ghi nhận lỗi quy trình. Kết quả: khôi phục trong nhiều giờ, có lỗi đăng nhập tạm, nhưng không mất user data; sau đó thêm runbook "chỉ seize sau khi xác nhận 2 lần/72h hoặc quyết định chính thức" và kiểm tra UPS/RAID. Bài học: seize là quyết định hạ tầng, không phải thao tác sudo; cần bằng chứng DC mất vĩnh viễn.

### Trả lời mẫu khi phỏng vấn
Tôi sẽ phân biệt domain, forest, OU và group trước: domain là ranh giới bảo mật/replication, forest chia sẻ schema/cấu hình, OU chỉ để tổ chức và gắn GPO, không phải security boundary; group security dùng cho quyền, distribution cho mail. Về scope, tôi dùng domain local để phân quyền resource, global để nhóm người dùng, universal khi cần xuyên domain và hiểu tải GC. Năm FSMO là schema, domain naming, RID, PDC emulator và infrastructure; schema forest-wide, các cái khác theo domain. Nếu một DC chết, tôi kiểm tra còn DC khác trong site/subnet và role nào nằm trên DC đó; đăng nhập thường vẫn chạy nếu có DC khác, nhưng PDC/GC/RID có thể gây lỗi chọn lọc. Nếu DC chỉ tạm offline, tôi khôi phục và không seize; nếu mất vĩnh viễn, tôi transfer khi nguồn còn online, seize chỉ role cần khi chắc chắn mất, rồi cleanup metadata/DNS và kiểm tra replication. Tôi không seize tất cả và không seize khi chưa xác minh.

> Senior tip: FSMO là điểm điều phối, không phải "máy chủ quan trọng nhất" cho mọi đăng nhập. Quy trình seize cần bằng chứng và thời gian chờ; một DC sống lại sau seize là thủ phạm hay nhất của split-brain AD. Ghi runbook với tiêu chí "mất vĩnh viễn" và người có quyền quyết định.
`,
  follow: [
    'Khác nhau thế nào giữa transfer và seize, và làm sao kiểm tra DC đã thật sự mất?',
    'Vì sao Infrastructure master đôi khi không nên đặt trên Global Catalog?',
    'Làm sao sắp xếp group scope trong một domain nhiều site và nhiều miền?'
  ],
  tags: ['Active Directory', 'FSMO', 'domain controller', 'replication', 'OU', 'group scope']
},
{
  id: 'sysadmin-018',
  topic: 'sysadmin',
  level: 'mid',
  q: 'Trong domain AD, nhiều GPO được link vào site/domain/OU nhưng user hoặc computer không nhận policy. Bạn giải thích cơ chế áp dụng GPO theo thứ tự LSDOU, enforced/block inheritance, security filtering, WMI filter và loopback; khi GPO "không ăn" thì điều tra bằng gpresult /r, gpupdate /force và Event Viewer thế nào?',
  a: `**Tóm tắt:** GPO (Group Policy Object) là tập cấu hình cho computer/user, được link vào site, domain hoặc OU. Client xử lý GPO theo thứ tự LSDOU: Local (trên máy), Site, Domain, rồi OU từ cha xuống con; khi hai setting xung đột, cái được xử lý sau thắng (trừ Enforced/Block và ngữ cảnh cụ thể). Enforced trên GPO cao hơn chặn kế thừa từ GPO thấp hơn và không bị block; Block Inheritance trên OU chặn kế thừa từ phía trên (nhưng Enforced vẫn áp). Security filtering quyết định ai được áp (mặc định thường là Authenticated Users, cần quyền Apply group policy); WMI filter quyết định GPO có phù hợp với máy/user không (query WMI); loopback quyết định user policy được lấy từ OU của máy hay OU của user khi user đăng nhập máy không thuộc OU của họ. GPO không ăn thường do link tắt, sai OU, bị filter/block, không có Apply policy, lỗi replication/SYSVOL, hoặc kiểm tra sai scope (computer vs user); dùng gpresult /r /h, gpupdate /force, Event Viewer GroupPolicy và so sánh policy xấp xỉ.

### Hiểu nhanh
Hãy tưởng tượng GPO như "thẻ quy định" dán vào tầng/căn hộ: Site là tòa nhà, Domain là khu, OU là căn hộ. Mỗi tầng có quy định; khi hai tầng quy định khác nhau, tầng thấp hơn (được xử lý sau) thường thắng, trừ khi có "không được cho phép chồng chéo" (Enforced) hoặc "cắt kế thừa" (Block). Security filtering là "ai được xem thẻ"; WMI filter là "thẻ này có đúng với máy này không"; loopback là "khi nhân viên vào văn phòng A, quy định về người ở văn phòng A hay quy định của nhân viên đó áp?". Computer policy thường xử lý khi boot/logon và định kỳ; user policy khi logon/định kỳ. GPO không "ăn" có thể vì thẻ không đúng người, sai tầng, hoặc máy không đọc được nguồn (SYSVOL/replication).

### Thuật ngữ (giải thích từ gốc)
- **GPO**: đối tượng chứa setting, gồm máy và user; mỗi GPO có version và file trong SYSVOL (dịch vụ phân tán để chia sẻ policy).
- **Link**: vị trí (site/domain/OU) mà GPO được gắn; một OU có nhiều GPO, một GPO có nhiều link.
- **LSDOU**: Local, Site, Domain, OU (từ trên xuống/cha đến con); thứ tự xử lý quyết định override cho setting xung đột. Local setting là trong registry của máy, thường yếu/chi tiết hơn; GPO có thể ghi đè.
- **Enforced**: cờ trên link/GPO làm GPO đó có ưu tiên không thể bị block bởi GPO dưới; dùng khi policy bắt buộc (security/regulatory).
- **Block Inheritance**: cờ trên OU chặn các GPO kế thừa từ phía trên; Enforced vẫn áp (vì nó vượt block). Chỉ dùng thận trọng, dễ gây rối.
- **Security filtering**: lọc tài khoản/máy (group hoặc user) được áp; mặc định thường Authenticated Users (và Domain Computers/Computers cho computer policy). Nếu thiếu "Apply group policy" hoặc chỉ lọc sai group, GPO không áp.
- **WMI filter**: query WMI (ví dụ OS, version, model) để GPO chỉ áp khi điều kiện đúng; lỗi query/cấu hình làm GPO không áp.
- **Loopback processing**: khi computer config có loopback, user policy được xử lý theo OU của máy thay vì/ngoài ra OU của user; Merge (gộp, máy ưu tiên khi xung đột) vs Replace (chỉ dùng OU máy). Dùng cho kiosks/RDP/shared desktop.
- **gpresult**: báo cáo policy resultant (policy thực tế áp cho user/computer); {{/r}} tóm tắt, {{/h}} HTML, {{/scope:computer}} hoặc {{/scope:user}}; {{gpupdate /force}} cập nhật ngay (không sửa lỗi cấu hình, chỉ ép xử lý).
- **Event Viewer**: log GroupPolicy/Operational và System/Application cho lỗi apply, mạng, SYSVOL, quyền; cùng Event ID theo phiên bản nên nên đọc message, không chỉ số.

### Bước 1: xác định policy của ai, ở đâu
~~~text
gpresult /r
gpresult /r /scope:computer
gpresult /r /scope:user
gpresult /h C:/Temp/gpo-report.html
~~~
{{/r}} cho thấy GPO đã áp/deny/not applied và có nguồn nào; {{/h}} báo cáo chi tiết (xem tab Details/policy). Nếu máy/user không vào được command line, dùng {{Get-GPResultantSetOfPolicy}} trong PowerShell (tùy module) hoặc AD GPMC "Group Policy Results". Kiểm tra GPO link: GPMC → Site/Domain/OU → Links; xem Enabled, Enforced, Block Inheritance của OU con, và security filtering/WMI filter của từng GPO. Kiểm tra vị trí object: computer/user có đúng OU không (di chuyển OU có thể làm policy đổi, có thời gian chờ).

### Bước 2: theo dõi xử lý và lỗi thường gặp
~~~text
gpupdate /force
gpupdate /computer /force
gpupdate /user /force
~~~
{{/force}} ép refresh; nó không sửa lỗi link/permission. Computer policy refresh khi boot/logon và định kỳ (mặc định khoảng 90 phút ±30 phút, có thể thay đổi); user policy tương tự. Với slow link/offline, policy có thể không cập nhật ngay; kiểm tra link/site/subnet và cấu hình. Sau khi sửa, reboot/logon lại hoặc gpupdate, rồi {{gpresult}} lại để so sánh. Event Viewer: Applications and Services Logs → Microsoft → Windows → GroupPolicy (Operational) và System; tìm lỗi apply, "could not apply", lỗi network/SYSVOL, lỗi ACL/WMI. Đọc message cụ thể; đừng chỉ dựa vào event ID vì ID có thể khác theo phiên bản.

### Bước 3: kiểm tra các lớp lỗi
1. Link/OU: GPO có link đúng OU không? Link bị disable? OU con có Block Inheritance? GPO cao hơn có Enforced? Object có đúng OU không (chứ không ở domain root)?
2. Security filtering: GPO có chỉ lọc group/user/máy đúng không? Nhóm có "Apply group policy" không? Có group "Deny" áp policy? (Deny ACE có thể thắng.) Computer policy cần máy trong group; user policy cần user (hoặc group chứa user) tùy thiết kế.
3. WMI filter: query có đúng không? Máy/user có trả về đúng? WMI service có chạy? Lỗi query có làm GPO không apply.
4. Replication/SYSVOL: GPO mới có phân tán đến DC client dùng không? SYSVOL/DFS-R có lỗi? DC client có thể đang dùng GPO cũ; kiểm tra version/time, {{dfsrmig}} (chỉ khi liên quan), {{repadmin}}/DFS management. Nếu client chọn DC lạ, policy có thể khác.
5. Cấu hình: setting có bị policy khác/registry/local override? "All settings" filter, GPO status (computer/user disabled), loopback, security groups, user/computer configuration khác nhau. Đọc gpresult chi tiết theo setting.
6. Mạng/time: clock lệch có ảnh hưởng Kerberos/GPO? SYSVOL access/firewall, VPN/slow link, DNS SRV.

### Sơ đồ kiểm tra GPO
~~~flow
title: Nơi GPO được áp dụng
dir: TB
gpo[GPO linked] -> link{Link enabled?}
link -> loc{Sai OU/site/domain?}
loc -> sec{Security filter đủ?}
sec -> wmi{WMI filter khớp?}
wmi -> apply[Áp dụng cho object]
~~~

### Lỗi hay gặp
1. Đừng sửa bằng gpupdate /force khi lỗi là link/OU/security; đó chỉ ép xử lý, không tạo policy.
2. Bỏ qua Enforced/Block: tưởng sửa OU con nhưng GPO Enforced vẫn thắng hoặc Block chặn GPO cần.
3. Lọc security theo group người dùng cho computer policy (hoặc ngược lại), dẫn đến không áp.
4. WMI filter query sai/đúng nhưng phiên bản OS khác; GPO không áp trên máy test.
5. Giả định policy áp ngay sau khi sửa; cần logon/refresh và replication, có thể vài phút đến lâu hơn.
6. Dùng Block Inheritance cho "tiện": có thể ngăn policy bảo mật cần thiết; hãy ưu tiên link/filter đúng thay vì block.

### Ví dụ đời thực
Triệu chứng: HƯ CẤU cấu hình GPO để map ổ mạng cho nhân viên trong OU Nhan vien; sau khi tái tổ chức OU, một nhóm nhân viên không thấy ổ. Điều tra: {{gpresult /r}} cho thấy GPO không được apply; GPMC cho thấy GPO link vào OU cũ và security filtering chỉ có group cũ; một máy test nằm ở OU mới nhưng group không thuộc. Xử lý: tạo OU/link hoặc cập nhật security filtering, thêm group đúng, kiểm tra Enforced/Block, {{gpupdate /force}}, {{gpresult}} lại; máy test boot/logon lại. Kết quả: ổ hiện sau khoảng 10 phút, nhóm được cập nhật; sau đó thêm checklist kiểm tra OU/security khi tái tổ chức và báo cáo GPO change. Bài học: "không ăn" thường là dữ liệu phân loại/phân quyền, không phải engine GPO hỏng.

### Trả lời mẫu khi phỏng vấn
Tôi sẽ hỏi rõ policy cho computer hay user, object nằm OU nào, và GPO nào link ở đâu. Tôi giải thích LSDOU: Local, Site, Domain, OU cha đến con, xử lý sau thắng trừ Enforced/Block; security filtering và WMI filter quyết định ai/khi nào áp; loopback cho máy chia sẻ/kiosk. Khi GPO không ăn, tôi dùng gpresult /r và /h để xem policy thực tế, gpupdate /force để ép refresh, rồi Event Viewer GroupPolicy/System cho lỗi apply/mạng/SYSVOL. Tôi kiểm tra link/OU, Enforced/Block, security filtering, WMI filter, replication/SYSVOL, và vị trí object; sau khi sửa tôi so sánh gpresult trước/sau và ghi lại. Tôi không chạy force và coi là xong nếu nguyên nhân là filter/link.

> Senior tip: gpresult là nguồn sự thật cho "policy thực tế", không phải "GPO có tồn tại". Khi tái tổ chức OU, hãy kiểm tra cả computer và user, security filtering và Enforced/Block; GPO đúng nhưng không đúng người/máy thì vẫn là không ăn.
`,
  follow: [
    'Enforced và Block Inheritance khác nhau thế nào, khi nào dùng mỗi cái?',
    'Loopback merge vs replace ảnh hưởng gì tới user policy trên máy RDP/kiosk?',
    'Bạn kiểm tra GPO trên nhiều DC như thế nào để đảm bảo replication/SYSVOL đủ mới?'
  ],
  tags: ['Group Policy', 'GPO', 'LSDOU', 'security filtering', 'WMI filter', 'loopback']
},
{
  id: 'sysadmin-019',
  topic: 'sysadmin',
  level: 'senior',
  q: 'Một user bị khoá tài khoản lặp lại mỗi sáng, không phải do họ nhập sai. Bạn tìm nguồn khóa (event 4740 trên PDC emulator, 4625), xác định thiết bị/credential cũ (điện thoại, ổ mạng map, service, scheduled task), và thiết kế chính sách lockout hợp lý thay vì chỉ unlock?',
  a: `**Tóm tắt:** Lockout xảy ra khi số lần đăng nhập sai vượt ngưỡng trong cửa sổ; tài khoản bị khóa và cần reset/unlock, nhưng nếu không tìm nguồn thì sẽ khóa lại. Event 4740 (account locked out) được ghi trên DC xử lý việc khóa và có caller computer; 4625 (failed logon) ghi trên máy/một nơi và cho thấy workstation/source, logon type, status/substatus. Trước hết xác nhận tài khoản thật sự khóa và unlock, rồi dò nguồn: điện thoại/Outlook/Teams lưu mật khẩu, ổ mạng map có credential lưu, service chạy bằng user account, scheduled task, RDP session cũ, VPN/email agent, backup/monitoring, máy không patch. Chính sách lockout nên cân bằng an toàn/độ trải nghiệm: ngưỡng 5–10 lần, thời gian khóa 15–30 phút hoặc tới khi admin unlock, reset counter theo cấu hình; dùng gMSA cho service, fine-grained policy nếu cần, giám sát/cảnh báo, tránh ngưỡng quá thấp (tấn công có thể cố khoá tài khoản).

### Hiểu nhanh
Tài khoản như chìa khóa: sai quá nhiều lần thì khoá cửa (lockout) để ngừng thử. Unlock là mở cửa, nhưng nếu kẻ tấn công/điện thoại cũ vẫn đang thử, cửa sẽ khoá lại. Vì vậy phải tìm "ai đang bấm sai" (nguồn) trước. 4740 là "cửa bị khoá, ai gọi/khi nào"; 4625 là "lần thử sai, từ máy nào, loại đăng nhập gì". 4625 có nhiều loại logon: 2 interactive (bàn phím), 3 network (share), 4 batch, 5 service, 7 unlock, 10 RDP. Logon type 5/service và 3/network thường cho thấy ứng dụng/ổ map, không phải người gõ bàn phím. Caller computer trong 4740 hữu ích nhưng có thể không phải nguồn duy nhất (IP/NAT, proxy, dịch vụ chạy trên máy khác).

### Thuật ngữ (giải thích từ gốc)
- **Lockout policy**: chính sách trong domain (hoặc fine-grained) đặt ngưỡng (threshold), thời gian khóa (duration) và reset counter; vượt ngưỡng trong cửa sổ thì khóa.
- **4740**: event "A user account was locked out"; thường có account, domain, caller computer. 4740 được ghi trên DC xử lý việc khóa (không phải một nơi "tổng hợp"), nên tra tất cả DC hoặc dùng WEF/SIEM; PDC emulator thường chỉ là chỗ tra nhanh. Vẫn nên xem 4625 ở nguồn để biết máy/nguồn.
- **4625**: "An account failed to log on"; có account, workstation name/source IP, logon type, status/substatus, thời gian. Đây là bằng chứng thử sai; 4740 là bằng chứng khóa.
- **Logon type**: 2 interactive, 3 network, 4 batch, 5 service, 7 unlock, 10 RDP, 11 cached interactive. Loại 5/3 thường ứng dụng/service, không phải người dùng gõ.
- **gMSA (Group Managed Service Account)**: service account mật khẩu do AD quản lý, tự rotate, tránh lưu mật khẩu user/service cũ.
- **Fine-grained password policy (PSO)**: policy riêng theo user/group (mật khẩu, có thể lockout) cho nhóm đặc biệt.
- **Smart lockout**: cơ chế bảo vệ khóa linh hoạt (thường ở Entra/cloud), phân biệt thử sai từ nguồn khác; cấu hình on-prem khác, đừng đồng nhất.
- **Credential manager/cmdkey**: lưu credential cho ổ mạng/RDP/app; {{cmdkey /list}} xem trên máy; lưu trễ/đúng user có thể gửi password cũ.
- **WEF (Windows Event Forwarding)**: thu log 4625/4740 từ nhiều máy về một nơi để dò theo tài khoản/thời gian.

### Bước 1: xác nhận và khóa nguồn (an toàn trước)
~~~text
Get-ADUser <user> -Properties LockedOut, BadLogonCount, LastLogonDate
Unlock-ADAccount -Identity <user>
~~~
Nếu tài khoản bị nghi ngờ bị chiếm/đạo cụ, reset password (không chỉ unlock) và review sessions/tokens; nếu là admin/privileged, xử lý theo quy trình khẩn cấp. Ghi log/time/ticket. Sau đó dò nguồn; đừng chỉ unlock lặp lại. Nếu nhiều tài khoản bị khóa cùng lúc, nghi tấn công/brute force hoặc lỗi dịch vụ, xử lý theo incident và xem xét chặn nguồn.

### Bước 2: dò 4740 và 4625
~~~text
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4740} -MaxEvents 200 |
  Where-Object { $_.Message -match '<user>' } | Format-List TimeCreated, Message
~~~
Trên DC xử lý khóa (thường tra PDC emulator để nhanh) hoặc collector WEF, tìm 4740 theo user/time; xem caller computer. Rồi 4625 theo tài khoản:
~~~text
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4625} -MaxEvents 500 |
  Where-Object { $_.Message -match '<user>' } |
  Select-Object TimeCreated, @{n='Msg';e={$_.Message}}
~~~
Nếu không có log cục bộ đủ, dùng WEF/SIEM hoặc query event log trên máy nghi ngờ. Xem logon type, workstation/source IP, status/substatus, thời gian so với 4740. Nếu 4740 caller là PC A nhưng 4625 source là PC B, có thể PC A chạy dịch vụ/ứng dụng gọi tới B hoặc NAT/proxy; tìm cả hai. Nếu 4625 logon type 5 (service) hoặc 3 (network), nghi service/ổ map/application. Nếu logon type 2/10, nghi người/device.

### Bước 3: kiểm tra nguồn thường gặp
- Điện thoại/email/Teams: app lưu credential (Outlook/Teams/OWA mobile); đổi password trên máy có thể app vẫn dùng token/mật khẩu cũ. Kiểm tra device/MFA, remove account, revoke tokens/sessions, sau đó login lại.
- Ổ mạng map: {{cmdkey /list}} trên máy; credential lưu có thể là user/password cũ; bỏ saved credential, map lại hoặc dùng gMSA/domain credentials đúng.
- Service: tìm service chạy bằng user account với PowerShell (lọc Win32_Service theo StartName, hoặc đọc service configuration), vì mật khẩu thường được lưu trong cấu hình service. Chuyển sang gMSA hoặc service account riêng, không dùng user hàng ngày.
- Scheduled task: lọc ScheduledTask theo Principal.UserId (hoặc xem tác vụ có chạy bằng user/khách), cập nhật credential hoặc dùng gMSA; kiểm tra cả task trên server/máy khác.
- RDP/session: session cũ vẫn đăng nhập, hoặc RDP client lưu credential; logoff/reset, xóa credential.
- VPN/email/backup/monitoring/agent: ứng dụng chạy background với user credentials; kiểm tra service/agent, cổng, schedule.
- Máy cũ/điện thoại chưa patch, app cũ, shared mailbox, kiosk; tài khoản dùng chung.
- Nếu user đổi password ở máy này, máy kia/credential cũ vẫn thử; kiểm tra các thiết bị có saved credential.

### Bước 4: thiết kế chính sách lockout hợp lý
- Cân bằng: ngưỡng quá thấp dễ DoS (kẻ tấn công có thể khoá người dùng thật); quá cao dễ thử mạnh. Thường 5–10 lần trong cửa sổ ngắn, khóa 15–30 phút hoặc admin unlock; reset counter sau duration; tuỳ môi trường.
- Dùng gMSA cho service, không dùng user account cho service; fine-grained policy cho nhóm nguy hiểm/nhân viên văn phòng; tránh áp lockout harsh cho tài khoản dùng chung/quyền hạn chế.
- Giám sát 4740/4625, cảnh báo theo user/source, alert khi nhiều tài khoản/khoá lặp; phân biệt user vs attack; có runbook unlock/reset và escalation.
- Educate: không dùng chung password, MFA, revocable sessions; password change tự động/revoke tokens; nếu hợp pháp, smart lockout/Entra protections nếu có.
- Test trên staging, ghi ngưỡng/duration, rà soát định kỳ; không đặt reset lockout counter ngắn hơn duration một cách mơ hồ; hiểu hành vi domain/PSO.

### Lỗi hay gặp
1. Unlock nhiều lần mà không tìm nguồn → khóa lại, mất niềm tin.
2. Chỉ xem 4740, không xem 4625/logon type → không biết là người gõ hay service/network.
3. Bỏ qua credential lưu trên điện thoại/ổ map → nguồn vẫn hoạt động.
4. Dùng mật khẩu user cho service/scheduled task → rủi ro và dễ khóa.
5. Đặt ngưỡng quá thấp → DoS dễ; quá cao → bảo mật kém.
6. Không revoke tokens/sessions sau password reset → app/device có thể vẫn dùng session/token cũ.

### Ví dụ đời thực
Triệu chứng: HƯ CẤU user bị khóa mỗi 7:30 sáng, nhân viên gọi helpdesk. Điều tra: 4740 trên PDC có caller computer OLD-NB01; 4625 trên OLD-NB01 logon type 3 (network) vào file share, nhiều lần trong vài phút; user nói máy mới không sai. Tìm {{cmdkey /list}} có credential cũ cho share, và Android phone có Outlook lưu mật khẩu cũ; user vừa đổi password. Xử lý: reset/unlock, xóa saved credential trên máy, remove account/revoke tokens trên điện thoại, hướng dẫn login lại; kiểm tra service/task không dùng user này. Kết quả: không còn khóa sau 2 ngày; helpdesk giảm ~30% ticket lockout; thêm cảnh báo 4740 theo caller và checklist credential cũ khi user đổi password. Nếu 4740 caller khác 4625 source, sẽ mở rộng điều tra WEF/SIEM thay vì chỉ máy một.

### Trả lời mẫu khi phỏng vấn
Tôi sẽ xác nhận tài khoản bị khóa, reset/unlock an toàn (reset nếu nghi bị chiếm), rồi dò 4740 trên PDC và 4625 để tìm source/logon type/workstation. Nếu là logon type 3/5, nghi ổ map/service/scheduled task; nếu 2/10, nghi người/device; tôi sẽ xem cmdkey, service, scheduled task, app mobile và session/token. Sau đó tôi sẽ sửa nguồn, revoke tokens, chuyển service sang gMSA, và thiết kế lockout cân bằng (ngưỡng 5–10, khóa 15–30 phút, giám sát/cảnh báo), tránh ngưỡng quá thấp gây DoS. Tôi cũng sẽ tự động hóa/ghi bằng chứng và rà soát định kỳ, không chỉ unlock.

> Senior tip: lockout thường là triệu chứng, không phải bệnh; giá trị thật nằm ở việc tìm credential cũ/đơn vị chạy nền. Khi nhiều tài khoản khóa cùng lúc, hãy chuyển sang mô hình tấn công/DoS và chặn nguồn thay vì unlock từng người.
`,
  follow: [
    '4740 và 4625 khác nhau thế nào, và khi nào 4740 caller computer không phải nguồn thật?',
    'Làm sao dùng gMSA cho service/scheduled task và lợi ích so với mật khẩu user lưu cứng?',
    'Chính sách lockout nào vừa an toàn vừa ít gây DoS, và cách theo dõi/đo lường?'
  ],
  tags: ['Active Directory', 'account lockout', 'event 4740', 'event 4625', 'gMSA', 'security']
},
{
  id: 'sysadmin-020',
  topic: 'sysadmin',
  level: 'senior',
  q: 'Bạn cần giải thích Kerberos vs NTLM trong AD: luồng AS/TGS, ticket, lỗi do lệch giờ > 5 phút, SPN trùng, khi nào hệ thống rơi về NTLM, và lộ trình hạn chế NTLM an toàn (audit trước).',
  a: `**Tóm tắt:** Kerberos là cơ chế xác thực dựa trên ticket, dùng KDC (thường là DC trong AD) và SPN để hai bên xác thực lẫn nhau mà không gửi mật khẩu qua mạng. Client lấy TGT qua AS-REQ/AS-REP, rồi lấy service ticket qua TGS-REQ/TGS-REP cho dịch vụ cụ thể; service kiểm tra ticket và session key. NTLM là challenge-response không dùng ticket, dựa trên hash mật khẩu và không cung cấp mutual auth mặc định, nên dễ bị pass-the-hash/relay. Kerberos rơi về NTLM khi SPN sai/thiếu, lệch giờ vượt ngưỡng mặc định 5 phút, client/app không hỗ trợ Kerberos, hoặc negotiation chọn NTLM; SPN trùng gây lỗi "target principal name is incorrect". Hạn chế NTLM phải audit trước (event 4776/4624/4768/4769/4771, klist), sửa SPN/ giờ, thử giới hạn NTLM theo GPO/registry, pilot, theo dõi, rồi mới siết; không tắt NTLM vội vì app legacy sẽ hỏng.

### Hiểu nhanh
Kerberos giống "vé vào cổng": bạn lấy thẻ thành viên (TGT) tại quầy thông tin (KDC), rồi khi vào cửa cụ thể (file server, web) bạn làm thêm thẻ dịch vụ (service ticket) và đưa cho cửa. Cửa kiểm tra thẻ và phân công nội bộ, không cần bạn kể lại mật khẩu. NTLM giống "xác thực bằng câu hỏi-trả lời": server đưa thử thách, client trả lời bằng cách xử lý mật khẩu/hash, server kiểm tra; không có vé chung và không chứng minh client là chính tuyệt đối theo mô hình Kerberos. Vì vậy Kerberos được ưu tiên khi hỗ trợ; NTLM còn hữu ích cho app/protocol cũ.

### Thuật ngữ (giải thích từ gốc)
- **KDC (Key Distribution Center)**: dịch vụ phát ticket, thường chạy trên DC AD; contains keys for accounts/services.
- **AS-REQ/AS-REP**: Authentication Service request/response; client chứng minh danh tính (mật khẩu, smart card, gì đó khác) và nhận TGT (Ticket Granting Ticket).
- **TGT**: vé cho phép client xin ticket dịch vụ, có thời hạn (mặc định thường ~10 giờ, có thể gia hạn tùy cấu hình).
- **TGS-REQ/TGS-REP**: Ticket Granting Service request/response; client xin service ticket cho một SPN.
- **SPN (Service Principal Name)**: tên định danh dịch vụ, dạng host/service (ví dụ cifs/fileserver, HTTP/web, MSSQLSvc/server). Service đăng ký SPN trên account chạy service; client dùng SPN để xin ticket đúng.
- **Service ticket**: ticket cho một dịch vụ cụ thể, mã hoá bằng key của service account; service giải mã và dùng session key.
- **Mutual authentication**: cả hai bên kiểm tra danh tính; Kerberos thường hỗ trợ tốt hơn NTLM.
- **NTLM**: NTLMv1/v2 challenge-response; server challenge, client response; server kiểm tra bằng hash/secret; không có ticket. NTLMv1 yếu hơn; NTLMv2 phổ biến.
- **Pass-the-hash**: tấn công dùng hash mật khẩu thay mật khẩu để xác thực NTLM; Kerberos giảm rủi ro này nhưng không hết (vì có key service/account).
- **Relay**: người tấn công bắt auth và chuyển sang hệ thống khác; Kerberos/HTTP/transport protection và signing/encryption quan trọng.
- **Clock skew**: lệch giờ giữa client/server/KDC; Kerberos có tolerance mặc định thường 5 phút (MaxClockSkew), vượt quá là lỗi (KRB_AP_ERR_SKEW).
- **Delegation**: cho service gọi service khác với danh tính user; unconstrained/constrained/rconstrained; Kerberos cần cấu hình, NTLM không delegation như Kerberos (và không an toàn).
- **Event 4768/4769**: TGT/service ticket; 4771 pre-auth failed; 4776 NTLM credential validation; 4624 logon với Authentication Package (Kerberos/NTLM).

### Bước 1: hiểu luồng Kerberos
~~~seq
title: Kerberos lấy ticket và truy cập file share
actors: User | KDC | File Server
User -> KDC: AS-REQ: credentials
KDC --> User: TGT
User -> KDC: TGS-REQ: SPN cifs/fileserver
KDC --> User: service ticket
User -> File Server: request + ticket
File Server --> User: access granted
~~~
Giải thích: (1) User logon, Windows gửi credentials tới KDC (DC) qua AS-REQ; KDC kiểm tra và trả TGT. (2) Khi truy cập \\fileserver\share, client xin service ticket cho SPN cifs/fileserver qua TGS-REQ, kèm TGT; KDC trả service ticket. (3) Client gửi request tới file server kèm ticket; file server kiểm tra ticket (mã hoá bằng key của nó) và cho phép. Ticket thường được cache (klist), tái dùng trong thời hạn; không gửi mật khẩu.

### Bước 2: lỗi giờ, SPN và NTLM fallback
- **Lệch giờ**: tất cả máy phải sync NTP/chrony/w32time; kiểm tra {{w32tm /query /status}} trên Windows, {{chronyc tracking}} trên Linux, và so sánh với DC/time source. Nếu lệch > ngưỡng (thường 5 phút), Kerberos fail; client có thể rơi NTLM. Sửa giờ, kiểm tra VM/domain hierarchy, snapshot/offline clock; sau đó test klist/access.
- **SPN trùng/thiếu**: {{setspn -L <account>}} xem SPN của account; {{setspn -X}} tìm duplicate; {{setspn -S <SPN> <account>}} thêm nếu đúng (kiểm tra cú pháp). Dấu hiệu: "target principal name is incorrect", "Kerberos validation failed", không có ticket Kerberos, rơi NTLM. Sai thường: register SPN trên computer account khi service chạy bằng user account (hoặc ngược lại), duplicate SPN, sai host/alias, nhiều name cho một service. Sửa: gỡ duplicate/đăng ký đúng, restart service, test với {{klist}} và {{klist purge}} (xóa ticket cache) để lấy lại.
- **Khi nào rơi NTLM**: thiếu SPN, SPN sai/duplicate, clock skew, client/app/protocol không hỗ trợ Kerberos, service chạy dưới account không đúng, delegation/constraint issue, hoặc policy/negotiation. Xem 4624 Authentication Package = NTLM, 4776, 4768/4769 (nếu không có 4769 cho service đó, nghi không xin ticket Kerberos); dùng {{klist}} để thấy ticket, {{nltest}} / event logs. Đừng kết luận chỉ từ một event; kiểm tra cả máy/dịch vụ/time.

### Bước 3: audit trước khi hạn chế NTLM
Thu thập: 4776 (NTLM validation), 4624 (Authentication Package NTLM), 4768/4769 (Kerberos), 4771 (Kerberos pre-auth failed), app logs, inventory app/protocol (SMB, IIS/HTTP, SQL, older client), service accounts, SPNs. Dùng Event Viewer/PowerShell/SIEM; thống kê theo host/account/app/time. Xác định app nào bắt buộc NTLM và vì sao (không hỗ trợ Kerberos, SPN chưa đúng, protocol cũ). Ưu tiên sửa Kerberos cho app quan trọng; NTLMv1 tắt; sau đó thử giới hạn NTLM:
- GPO/registry "Network security: Restrict NTLM" (outgoing/incoming/server) theo mức, nhưng đọc tài liệu phiên bản và pilot; không nhập giá trị tuỳ tiện.
- Bật auditing/nhật ký NTLM, alert khi tăng bất thường; có danh sách ngoại lệ và owner.
- Pilot trên nhóm nhỏ/ô test, theo dõi app/công việc, rollback plan; sau đó mở rộng.
- Giới hạn NTLM không có nghĩa xóa tất cả; mục tiêu là giảm attack surface (pass-the-hash/relay) và buộc Kerberos/other modern auth nơi có thể.

### Lỗi hay gặp
1. Coi NTLM là "xấu tuyệt đối" và tắt ngay → app legacy hỏng; phải audit/giải thích.
2. Chỉ xem 4624, không xem 4776/4768/4769 → không phân biệt được NTLM vs Kerberos vs pre-auth fail.
3. SPN trùng vì nhiều account/name; không gỡ/duyệt lại → lỗi lặp lại.
4. Lệch giờ do VM/NTP, sửa một máy nhưng DC/client vẫn lệch → Kerberos vẫn fail.
5. Kết luận "Kerberos" từ 4769 nhưng service vẫn dùng NTLM cho một host/alias khác → cần theo SPN/host.
6. Sau khi sửa SPN/giờ, không purge ticket cache/không test lại → vẫn thấy lỗi cũ.

### Ví dụ đời thực
Triệu chứng: HƯ CẤU user báo không mở \\fileserver\share, lỗi "target principal name is incorrect"; một số máy khác OK. Điều tra: {{setspn -X}} tìm duplicate SPN cho cifs/fileserver trên hai account; {{klist}} không có ticket Kerberos; 4624 cho thấy NTLM. Xử lý: gỡ duplicate/đăng ký đúng, restart service, {{klist purge}}, test share; máy hết lỗi. Sau đó phát hiện một VM lệch giờ 12 phút so với DC (hỏng sync), sửa w32tm, kiểm tra lại; Kerberos tăng, NTLM giảm trên host đó. Kết quả: share ổn định, hỗ trợ ticket; thêm check SPN/clock vào change checklist. Nếu không audit trước, tắt NTLM có thể làm hỏng app cũ; vì vậy chỉ giới hạn sau khi biết ai đang dùng.

### Trả lời mẫu khi phỏng vấn
Tôi sẽ giải thích Kerberos: KDC phát TGT qua AS, client xin service ticket qua TGS cho SPN, service kiểm tra ticket; không gửi mật khẩu. NTLM là challenge-response dựa hash, không ticket, mutual auth yếu hơn, dễ pass-the-hash/relay. Lỗi thường do lệch giờ vượt ngưỡng 5 phút, SPN sai/trùng, hoặc app/client không hỗ trợ Kerberos; tôi kiểm tra w32tm/chrony, setspn -X/-L, klist, event 4768/4769/4776/4624. Lộ trình hạn chế NTLM: audit trước, định vị app/protocol, sửa SPN/giờ, tắt NTLMv1, thử giới hạn theo GPO/registry trên pilot, theo dõi và có rollback; không tắt vội. Tôi cũng nhấn mạnh delegation/relay/signing theo ngữ cảnh.

> Senior tip: Kerberos chỉ mạnh khi SPN, giờ và account khớp; "target principal name is incorrect" thường là dữ liệu cấu hình, không phải mật khẩu. Audit NTLM trước 2–4 tuần để có danh sách app/owner, sau đó siết theo đợt và giữ rollback.
`,
  follow: [
    'AS-REQ/AS-REP và TGS-REQ/TGS-REP khác nhau gì, TGT dùng để làm gì?',
    'SPN trùng gây lỗi thế nào, và setspn -X/-S dùng ra sao?',
    'Audit NTLM bằng event 4776/4624/4768/4769/4771 như thế nào và chỉ số nào theo dõi?'
  ],
  tags: ['Kerberos', 'NTLM', 'AD', 'SPN', 'ticket', 'authentication']
},
{
  id: 'sysadmin-021',
  topic: 'sysadmin',
  level: 'senior',
  q: 'Bạn cần thiết kế phân quyền cho một hệ thống nội bộ: least privilege, RBAC, mô hình AGDLP, phân biệt share permission và NTFS permission (quyền hiệu lực), quy trình cấp/thu hồi có phê duyệt và review quyền định kỳ. Làm thế nào?',
  a: `**Tóm tắt:** Phân quyền quyết định danh tính đã xác thực được làm gì; least privilege chỉ cấp tối thiểu cần cho nhiệm vụ. RBAC gom quyền thành role/group, người dùng được gán role; AGDLP (Accounts → Global groups → Domain local groups → Permissions) giảm gán quyền trực tiếp và giữ ACL ổn định. Share permission áp cho truy cập mạng SMB (Read/Change/Full Control), NTFS áp cho object/file/directory; quyền hiệu lực thường là phần giao nhau/giới hạn chặt hơn (share và NTFS; NTFS cũng áp local). Quy trình cấp/thu hồi cần yêu cầu, phê duyệt owner/security, gán nhóm, thời hạn khi cần, thu hồi khi đổi vai trò/nghỉ, review định kỳ và bằng chứng.

### Hiểu nhanh
RBAC giống "chức danh" trong công ty: "Kế toán" có quyền xem/hạch toán, "Giám đốc" có quyền duyệt; bạn không cấp quyền từng người cho từng file, mà gán vào nhóm chức danh. AGDLP là cách xếp lớp: người dùng (Accounts) vào nhóm global theo phòng/chức vụ; nhóm global được nhúng vào nhóm domain local đại diện cho quyền trên tài nguyên; quyền ACL gán vào nhóm domain local. Nhờ vậy ACL ít thay đổi khi nhân viên thay đổi, và audit dễ: "ai thuộc nhóm nào, nhóm đó có quyền gì". Share vs NTFS giống "cổng vào nhà" (share) và "cửa/kho trong nhà" (NTFS); cần cả hai, và quyền thực tế là chặt hơn trong hai lớp.

### Thuật ngữ (giải thích từ gốc)
- **Least privilege**: chỉ quyền tối thiểu để làm việc; tạm thời/khẩn cấp thì giới hạn thời gian.
- **RBAC**: Role-Based Access Control; role là tập quyền, user được gán role/group; có thể ABAC (theo attribute/bối cảnh) bổ sung.
- **AGDLP**: Accounts (user) → Global groups (theo domain/phòng) → Domain local groups (quyền resource) → Permissions. Trong nhiều domain/forest có thể dùng AGUDLP/AGDLP biến thể; mục tiêu giảm ACL trực tiếp.
- **Global group**: nhóm theo domain, thành viên thường cùng domain; dùng để gom người dùng/điện thoại.
- **Domain local group**: nhóm trong domain resource, thường được gán quyền; thành viên có thể gồm global/group từ nhiều domain.
- **Share permission**: Read/Change/Full Control cho SMB qua mạng; không áp local console (chỉ NTFS áp cả hai); chỉ một mức cho share.
- **NTFS permission**: Read/Write/Modify/Full Control và các chi tiết; explicit/inherited, allow/deny; áp cho file/folder và cả local.
- **Effective access**: kết quả share + NTFS, thường là giới hạn chặt hơn; ví dụ share Full Control nhưng NTFS Read → Read; share Read nhưng NTFS Modify → Read. Deny explicit có thể thắng allow theo quy tắc NTFS; đừng dựa vào "chắc chắn" mà hãy dùng Effective Access/access check.
- **ACL/ACE**: Access Control List/Entry; danh sách quyền cho principal; inherit (kế thừa) và explicit (thường mạnh hơn theo quy tắc).
- **Access review**: rà soát định kỳ quyền so với kỳ vọng, gỡ thừa/legacy, có người xác nhận (data owner), ghi bằng chứng.

### Bước 1: thiết kế mô hình
~~~flow
title: Mô hình AGDLP
dir: LR
users[(User)] -> fg[FG-Phong-ban]
fg -> dl[DL-Quyen-Tai-lieu]
dl -> perm[ACL resource]
~~~
Đặt user vào global group theo phòng/chức vụ; global group nhúng vào domain local group cho resource; ACL gán domain local group. Tránh gán quyền trực tiếp cho user/group lẻ, tránh lồng group quá sâu, và dùng nhóm cho từng phạm vi (file share, app, database). Với nhiều domain/resource, xác định domain resource và global groups tương ứng; dùng nhóm domain local trong domain chứa resource. Với app/DB, RBAC trong ứng dụng có thể khác; vẫn tách "xem/modify/admin" và duyệt thay đổi.

### Bước 2: share vs NTFS và quyền hiệu lực
- Share permission: Full Control/Change/Read; cho phép/ hạn chế truy cập mạng SMB; không phân biệt file/folder chi tiết; áp cả user/computer? Share ACL dùng account/group.
- NTFS: Read & Execute, Write, Modify, Full Control; các quyền chi tiết (traverse, list, read data, write data, delete, etc.) tùy cần; explicit/inherited; deny/allow.
- Quyền hiệu lực: thường tính share trước/giữa với NTFS, lấy mức chặt hơn (intersection); share Full Control + NTFS Read = Read; share Read + NTFS Modify = Read. Local logon không qua share có thể chỉ chịu NTFS (và policy khác), nên đừng giả định share áp local.
- Deny: NTFS có quy tắc ưu tiên cụ thể (explicit deny thường thắng allow explicit; inherited deny vs allow theo quy tắc); hãy dùng Effective Access hoặc kiểm tra thực tế, không đoán. Tránh Deny lan rộng vì khó hiểu/audit; ưu tiên allow theo nhóm và gỡ thừa.
- Share + NTFS cần đồng bộ: nếu share cho Change nhưng NTFS Read, người dùng không sửa được; nếu NTFS Full nhưng share Read, họ không đổi qua mạng (nhưng có thể local). Kiểm tra cả hai khi yêu cầu "sửa được".

### Bước 3: quy trình cấp/thu hồi có phê duyệt
- Request: nêu danh tính, resource, quyền cần, thời gian, mục đích, người chịu trách nhiệm; ưu tiên role/group có sẵn thay vì quyền lẻ.
- Phê duyệt: resource/data owner + security/compliance theo mức nhạy cảm; phân công nhiệm vụ (requestor không tự duyệt); ghi ticket/ý duyệt.
- Provision: gán nhóm/domain local, không gán ACL trực tiếp; nếu tạm thời, đặt hạn kết thúc (JIT/workflow) và tự động thu hồi; kiểm tra ít quyền nhất.
- Revoke/mover: khi đổi vai trò, gỡ nhóm/quyền không còn; khi nghỉ, disable account + gỡ nhóm + thu hồi token/session; audit trail với timestamp/actor/ticket; khi khẩn cấp, break-glass và review sau.
- Periodic review: theo nhịp (quý/năm) cho nhạy cảm/quyền đặc biệt; so sánh danh sách kỳ vọng vs thực, gỡ stale/orphan, xác nhận với owner; métricas (số quyền trực tiếp, số group lồng, thời gian thu hồi); báo cáo và hành động.

### Lỗi hay gặp
1. Gán NTFS/share trực tiếp cho từng user → ACL bẩn, khó audit, thay đổi nhân viên gây sai.
2. Chỉ cấu hình share, quên NTFS (hoặc ngược lại) → không sửa được hoặc quá quyền.
3. Dùng Deny cho mọi thứ → khó hiểu, có thể chặn nhầm; prefer allow + nhóm, review deny.
4. Không review → access creep, group lồng sâu, tài khoản cũ vẫn active.
5. Gán quyền admin/quyền hạn chế cho user hàng ngày; không tách admin/daily.
6. Thu hồi chưa gỡ nhóm/token/session → account disabled nhưng app/token vẫn dùng.

### Ví dụ đời thực
Triệu chứng: HƯ CẤU thư mục finance có 40 user gán NTFS trực tiếp, không rõ ai cần gì; audit tìm 12 stale/2 quá quyền. Xử lý: tạo FG-Finance (global), DL-Finance-Share (domain local), gán Modify NTFS cho DL-Finance-Share; share Change; chuyển 40 user sang FG-Finance; gỡ ACL trực tiếp; review với owner gỡ 3 stale và hạ 2 xuống Read. Kết quả: ACL gọn, audit nhanh; sau đó thêm review quý và công thức so sánh danh sách group/expected. Bài học: mô hình group/ACL không chỉ "sạch" mà giúp thu hồi khi nghỉ/đổi vai trò và chứng minh least privilege.

### Trả lời mẫu khi phỏng vấn
Tôi sẽ bắt đầu từ least privilege và RBAC: gom quyền theo role/group, gán người dùng vào nhóm, tránh quyền trực tiếp. AGDLP: user vào global theo phòng, global vào domain local cho resource, ACL gán domain local; với nhiều domain/forest điều chỉnh cho phù hợp. Share permission cho SMB (Read/Change/Full) và NTFS cho object; quyền hiệu lực thường chặt hơn, nên kiểm tra cả hai và dùng Effective Access. Quy trình: request/justification, phê duyệt owner/security, gán nhóm, hạn khi cần, thu hồi khi đổi vai trò/nghỉ, review định kỳ với bằng chứng. Tôi cũng sẽ tách admin/daily và giám sát quyền đặc biệt.

> Senior tip: ACL bẩn thường là hệ quả của "cho nhanh" không có owner; hãy đặt nguyên tắc nhóm + review + thu hồi tự động. Đo lường số quyền trực tiếp và thời gian thu hồi để chứng minh mô hình đang hoạt động, không chỉ vẽ diagram.
`,
  follow: [
    'AGDLP khác AGUDLP/thêm domain thế nào, và khi nào cần nhóm universal?',
    'Quyền hiệu lực share + NTFS được tính ra sao, và vì sao Deny có thể gây bất ngờ?',
    'Thiết kế access review cho quyền đặc biệt/service account như thế nào để có bằng chứng?'
  ],
  tags: ['authorization', 'least privilege', 'RBAC', 'AGDLP', 'NTFS', 'share permissions', 'access review']
},
{
  id: 'sysadmin-022',
  topic: 'sysadmin',
  level: 'senior',
  q: 'Nhân viên nghỉ việc: bạn cần checklist thu hồi quyền (AD, email, VPN, SaaS, MFA, thiết bị, mật khẩu dùng chung) và tự động hoá bằng PowerShell theo dữ liệu HR, có bằng chứng audit. Thiết kế quy trình/script?',
  a: `**Tóm tắt:** Offboarding là vòng đời định danh (joiner-mover-leaver): khi nhân viên nghỉ, phải vô hiệu hóa/ thu hồi quyền theo thứ tự an toàn, giữ dữ liệu theo policy, xoay secrets dùng chung, thu hồi thiết bị/MFA/tokens, và có bằng chứng audit. Quy trình: HR/manager trigger → xác định accounts/apps/devices → disable/revoke AD và SaaS (qua SSO/SCIM nếu có) → reset password/revoke sessions/tokens → gỡ nhóm/license/email/VPN → thu hồi MFA/device → xoay shared secrets/keys → bàn giao dữ liệu theo policy → kiểm tra đăng nhập không thể → ghi log/ticket/before-after. Tự động hoá: HR system of record → feed/API → PowerShell (AD/Exchange/Graph/SaaS APIs) → log/alert/approval; idempotent, dry-run, least-privilege service account, chạy theo lịch/sự kiện, xử lý lỗi và ngoại lệ; không xoá ngay nếu có legal hold.

### Hiểu nhanh
Hãy tưởng tượng nhân viên mang "chìa khóa" nhiều nơi: thẻ cửa (badge), laptop, email, VPN, app SaaS, MFA. Nghỉ việc phải thu hồi mọi chìa khóa và giữ lại dữ liệu cần thiết (như thu hồi thẻ nhưng vẫn lấy tài liệu). Nếu chỉ tắt AD, app SaaS dùng account riêng/token vẫn có thể vào; nếu xoá mailbox ngay, mất dữ liệu/legal. Vì vậy cần checklist theo lớp: identity (AD), communication (email/Teams), remote (VPN), application (SaaS), strong authentication (MFA/tokens), device, shared secrets, physical. Automation giống "công việc lặp lại có quy trình": HR cho biết ai/ngày; script làm theo thứ tự, ghi log, và dừng/alert khi lỗi để không bỏ sót.

### Thuật ngữ (giải thích từ gốc)
- **JML**: Joiner-Mover-Leaver; quy trình life-cycle identity. **Provision/deprovision**: tạo/cho quyền và thu hồi/ vô hiệu hóa.
- **SSO**: Single Sign-On; một lần đăng nhập, app dựa trên token/Entra. **SCIM**: hệ thống tự đồng bộ user/group từ hệ thống nguồn (HR/IdP) sang app; giúp deprovision qua app.
- **Token/refresh token**: credential tạm thời cho app/session; sau password/disable, cần revoke/revoke sessions để token cũ không dùng tiếp (nếu app/IdP hỗ trợ).
- **MFA**: nhiều yếu tố; thu hồi method/device/registered authenticator; revoke sessions.
- **Conditional Access**: policy Entra theo app/device/location/risk; có thể chặn sign-in, yêu cầu compliant device/MFA.
- **Legal hold**: giữ dữ liệu/mailbox theo quy định; không xoá ngay; export/retention theo policy.
- **gMSA**: service account quản lý mật khẩu; dùng cho automation/integration thay vì mật khẩu user lưu cứng.
- **Idempotent**: chạy nhiều lần vẫn cùng kết quả (không tạo lỗi/trùng). **Dry-run**: chạy mô phỏng, in hành động không thực hiện.

### Bước 1: checklist leaver theo lớp (thứ tự an toàn)
1. Trigger/approval: HR/manager xác nhận ngày nghỉ, vai trò, dữ liệu/legal hold; phân công owner; theo dõi SLA (ví dụ ngay khi hiệu lực).
2. Identity AD: disable account (hoặc blocked sign-in), move to disabled OU, reset password (nếu cần), remove from privileged/app groups (giữ nhóm cần cho email/legal?), revoke sessions/tokens, update manager/delegation; không xoá ngay nếu retention.
3. Email/collaboration: disable mailbox sign-in (hoặc block), chuyển/forward theo policy (cẩn thận privacy), remove from Teams/SharePoint/SharePoint site permissions, license/release sau khi giữ data; mailbox giữ cho legal/successor.
4. Remote/VPN: disable VPN account/certificate, revoke certificate/tokens, remove from VPN groups; check remote desktop/SSH keys if any.
5. SaaS: deprovision via SSO/SCIM/API; disable account, revoke sessions/tokens, remove from apps/roles; third-party apps with direct credentials (not SSO) cần riêng.
6. MFA/devices: revoke MFA methods/registered devices, remove authenticator; wipe/return corporate device, revoke device certificates/tokens; disable VPN/email profile on phone.
7. Shared secrets/keys: rotate Wi-Fi/VPN/service accounts/API keys/certificates shared with leaver; rotate passwords for shared accounts they knew; review integrations/apps using their credentials.
8. Data/physical: transfer mailbox/files per policy, export/legal hold, return laptop/phone/badge/keys, disable badge/physical access, wipe device, document.
9. Verify: test sign-in should fail; check AD disabled, login logs, SaaS/SCIM status, token revocation; remove from distribution/roles; confirm no residual access; close ticket with evidence.
10. Documentation/retention: ticket ID, timestamps, actor, before/after, approvals, exceptions; retain per policy; report missed/dead-letter.

### Bước 2: tự động hoá bằng PowerShell theo HR data
Design: HR system of record (CSV/API/HR platform) with employee ID, account/sam, termination date, manager, data owner, legal flag. Daily/rare job: filter accounts whose termination date reached and status still active; for each, run steps in order, log to CSV/SIEM, continue or stop on error depending on policy; idempotent checks (account exists, disabled?); dry-run first; approval/exception workflow; run as least-privilege service account (not Domain Admin), use delegated AD/Exchange/Graph permissions; schedule and alerting; test with dummy accounts; rollback plan (re-enable with approval) and manual override.
~~~text
# Ví dụ khung (điền tham số, không chạy thô trên production):
Import-Csv .\leavers.csv | ForEach-Object {
  $sam = $_.SamAccountName
  $u = Get-ADUser -Identity $sam -ErrorAction SilentlyContinue
  if (-not $u) { continue }
  if ($u.Enabled) {
    Disable-ADAccount -Identity $sam
    Move-ADObject -Identity $u.DistinguishedName -TargetPath 'OU=Disabled,DC=hucau,DC=local'
    # Gỡ nhóm ứng dụng cụ thể, không xóa domain group mặc định nếu chưa xác nhận
    # Revoke sessions/tokens bằng Graph/Exchange theo chính sách
    # Export evidence before/after
  }
}
~~~
Lưu ý: script minh hoạ; trên production cần xử lý lỗi, log, approva, không xóa dữ liệu, và dùng cmdlet/phiên bản đúng (ActiveDirectory/Exchange/Graph). Với SaaS/SSO, dùng API/SCIM/IdP deprovision; PowerShell có thể gọi REST/Graph, nhưng không nhồi mọi thứ vào một script. Nếu HR data không đáng tin, dùng approval/verification; không tự động xoá khi thiếu dữ liệu.

### Bước 3: onboarding (ngược lại) và move
Onboarding: create account/UPN, groups/licenses, MFA, manager/delegation, VPN/SaaS, device; verify. Mover: review access change, remove old, add new, time-bound; không copy quyền toàn bộ. Dùng cùng pipeline/log để so sánh JML. Audit evidence: HR ticket, timestamp, actor, commands/actions, before/after, approval, results, exceptions; lưu theo retention; SIEM/search.

### Lỗi hay gặp
1. Chỉ disable AD, quên SaaS/VPN/MFA/token → vẫn vào bằng app/token.
2. Xoá mailbox/device/data ngay khi chưa legal hold/bàn giao → mất dữ liệu.
3. Không revoke sessions/tokens → token cũ còn hiệu lực.
4. Dùng account admin/người dùng cho script → rủi ro; dùng least privilege/gMSA.
5. Script chạy trùng/ít idempotent → lỗi/trùng log/ghi đè; cần dry-run và check trạng thái.
6. Không có bằng chứng/approval → khó audit/đối chiếu.
7. Chờ hết ngày nghỉ quá lâu hoặc tự động quá sớm (nghỉ chưa hiệu lực) → dùng ngày hiệu lực/HR approval.

### Ví dụ đời thực
Triệu chứng: HƯ CẤU offboarding thủ công 1–2 giờ/người; một SaaS/VPN vẫn còn truy cập sau khi nghỉ, audit phát hiện. Xử lý: dựng feed HR + script AD/Exchange/Graph/SCIM (dry-run), checklist MFA/device/shared secrets, log/ticket; pilot với nhóm nhỏ, sau đó mở rộng. Kết quả: thời gian thu hồi giảm còn ~15 phút/người (trừ ngoại lệ), phát hiện 3 tài khoản orphan/2 token cũ, thêm cảnh báo khi HR/IT lệch; audit có before/after/approval. Bài học: automation phải có kiểm soát (approval, legal hold, dry-run, alert), không chỉ "script xoá".

### Trả lời mẫu khi phỏng vấn
Tôi sẽ dùng JML: HR/manager trigger với ngày hiệu lực, xác định accounts/apps/devices/legal hold, rồi disable AD, reset/revoke tokens, gỡ nhóm/license, email/Teams, VPN, SaaS qua SSO/SCIM, revoke MFA/device, thu hồi thiết bị/badge, xoay shared secrets/keys, bàn giao dữ liệu theo policy, kiểm tra đăng nhập thất bại, và ghi bằng chứng. Tự động hoá: HR feed → PowerShell/API với dry-run, idempotent, least-privilege service account, log/alert/approval, xử lý lỗi/ngoại lệ; không xoá ngay nếu legal hold. Tôi sẽ test với dummy và có rollback/manual override; onboarding/move dùng pipeline tương tự.

> Senior tip: Offboarding hay thất bại ở chỗ "còn access rời rạc" (SaaS trực tiếp, token, key, shared password), không chỉ AD. Hãy đo số tài khoản/token/secrets còn sau leaver và đặt SLA; automation phải có kiểm soát và bằng chứng, không phải chỉ một script xoá.
`,
  follow: [
    'JML và SSO/SCIM giúp deprovision thế nào, giới hạn của SCIM là gì?',
    'Vì sao cần revoke refresh tokens/sessions sau disable/reset, và làm sao kiểm tra?',
    'Làm sao thiết kế audit evidence cho offboarding (before/after, approval, retention) mà không lộ dữ liệu nhạy cảm?'
  ],
  tags: ['offboarding', 'identity lifecycle', 'PowerShell', 'AD', 'SSO', 'SCIM', 'MFA', 'audit']
},
{
  id: 'sysadmin-023',
  topic: 'sysadmin',
  level: 'lead',
  q: 'Bạn cần thiết kế mô hình tài khoản đặc quyền cho doanh nghiệp: tiered admin model (tier 0/1/2), Windows LAPS, break-glass, PAM (JIT, ghi phiên), tách tài khoản admin khỏi tài khoản dùng hằng ngày. Làm thế nào?',
  a: `**Tóm tắt:** Tài khoản đặc quyền là mục tiêu cao nhất vì nó có thể kiểm soát nhiều hệ thống; mô hình tiered admin tách admin theo phạm vi (tier 0: AD/forest/DC/PKI/CA; tier 1: server/app; tier 2: workstation/user) và tách tài khoản admin khỏi tài khoản dùng hằng ngày. Mỗi tier chỉ dùng credential/đăng nhập trong phạm vi phù hợp (tier 0 trên PAW/DC, tier 1 trên tier 1, tier 2 cho người dùng thường), không dùng domain admin ở máy tính cá nhân. LAPS tự quản lý/rotate mật khẩu local admin; break-glass là tài khoản khẩn cấp có kiểm soát/giám sát; PAM cung cấp vault, elevation chỉ định (JIT), phê duyệt, thời hạn, ghi phiên và tách nhiệm vụ. Mục tiêu: compromise một máy/user không dẫn thẳng tới AD/forest.

### Hiểu nhanh
Hãy tưởng tượng một tòa nhà: tier 0 là "tủ điện căn cứ" (AD/DC/PKI), tier 1 là "tầng server/service", tier 2 là "tầng nhân viên". Chìa khóa quản lý tầng 0 không nên cầm ở tầng 2; nếu một nhân viên lừa lấy chìa khóa, họ không mở được tủ điện cấp cao. Admin account là thẻ quản lý, user account là thẻ làm việc thường; dùng chung/thuộc nhau tạo rủi ro. LAPS là "đồng hồ tự đổi mật khẩu cho chìa khóa local"; break-glass là "chìa khóa khẩn cấp trong ca" có camera/ghi log; PAM là "mượn chìa khóa có phê duyệt, hẹn giờ, camera".

### Thuật ngữ (giải thích từ gốc)
- **Privileged access management (PAM)**: hệ thống quản lý secret/tài khoản đặc quyền, vault, checkout, phê duyệt, thời hạn, ghi phiên, rotation.
- **Just-in-time (JIT)**: cấp quyền/admin chỉ khi cần, trong thời gian ngắn, có phê duyệt; giảm standing access (quyền luôn có).
- **PAW (Privileged Access Workstation)**: máy chuyên dụng/cách ly cho việc admin, ít app/người dùng, hardened; dùng để đăng nhập hệ thống đặc quyền.
- **Tiered administration**: chia admin theo tier/scope; hạn chế lan truyền credential từ tier thấp lên cao.
- **LAPS**: Local Administrator Password Solution; tự sinh/rotate mật khẩu local admin, lưu/lấy có kiểm soát. Có LAPS cũ (MSI/GPO) và Windows LAPS tích hợp (tính năng/namings theo phiên bản; kiểm tra tài liệu hiện hành).
- **Break-glass**: tài khoản khẩn cấp để không khóa vào hệ thống khi IdP/AD/PAM lỗi; thường 2 tài khoản, mật khẩu dài/ngẫu nhiên, lưu an toàn, giới hạn đăng nhập, giám sát, test định kỳ.
- **Standing access**: quyền/admin luôn sẵn; JIT là phản biện. **Session recording**: ghi phiên/lệnh để audit; **vault**: chỗ lưu secret đã mã hoá; **separation of duties**: người cấp/quản lý/người dùng tách.
- **Credential Guard/Protected Users**: các cơ chế bảo vệ credential/cấu hình đăng nhập (theo phiên bản/khung); dùng như lớp bổ sung, không thay thế thiết kế tier.

### Bước 1: inventory và phân loại
Liệt kê tài khoản/group/role đặc quyền: domain/enterprise/schema admin, DC admin, server admin, app admin, cloud admin (ví dụ Entra Global Admin, role M365), local admin, service accounts, shared accounts, break-glass. Gắn tier theo hệ thống/scope, dữ liệu, mức ảnh hưởng; xác định owner, số lượng, cách dùng (daily/jit/emergency), credential hiện tại. Ưu tiên giảm số lượng standing admin, tách admin/daily, xóa account/group thừa, dùng group thay vì account cá nhân nếu phù hợp (nhưng admin thường cần account riêng để audit). Lập bảng: account, tier, system, purpose, approval, rotation, monitoring.

### Bước 2: thiết kế tier và tài khoản
- Tier 0: AD forest/domain, DC, CA/PKI, cấp quyền AD; chỉ admin tier 0 trên PAW/DC/console được duyệt; không đăng nhập tier 0 từ workstation tier 2; hạn chế số account; logging/alert mạnh.
- Tier 1: server/app/admin; admin tier 1 trên PAW/tier 1; không dùng account tier 0 để quản lý server (trừ khi chính sách đặc biệt và có giám sát).
- Tier 2: workstation/user; user account hàng ngày, local admin chỉ khi cần (và LAPS), không domain admin; admin tier 2 nếu cần.
- Tách admin account (dedicated, tên rõ, không dùng cho email/office) và user account; không shared admin; nếu buộc dùng shared, có kiểm soát/audit và hạn chế.
- Logon/location restrictions: chỉ cho admin account đăng nhập trên PAW/tier phù hợp; RDP/jump host; firewall; no direct DC RDP from user PC; MFA cho admin (và CA), conditional access.
- Dùng LAPS cho local admin; remove unnecessary local admin; admin account per tier/task; review membership; least privilege; emergency accounts riêng.
- Bảng tier | hệ thống | admin account | nơi đăng nhập | ghi chú.

### Bước 3: LAPS
- Mục tiêu: local admin password khác nhau, ngẫu nhiên, rotate định kỳ, chỉ người có quyền retrieve xem; giảm pass-the-hash/local admin reuse.
- Legacy LAPS: bộ công cụ/GPO, lưu password trong AD/Entra tùy cấu hình; Windows LAPS tích hợp sẵn trên các bản hiện hành (kiểm tra phiên bản/chính sách); cấu hình qua GPO/Intune, scope, rotation schedule, retrieval authorization, audit.
- Triển khai: pilot, xác định local admin account/scope, test retrieve/rotation, monitor failures, integrate with PAM/SIEM nếu cần; không dùng chung password; đảm bảo recovery/escape plan nếu LAPS lỗi; kiểm tra bản Windows/phiên bản và tài liệu.
- Lưu ý: LAPS giải quyết local admin, không thay thế tier 0/PAM/AD protection; local admin trên DC cần cân nhắc đặc biệt (không dùng local admin thay cho domain admin).

### Bước 4: break-glass và PAM
- Break-glass: 2 tài khoản (cloud/on-prem theo hệ thống), mật khẩu dài/ngẫu nhiên, lưu physical safe/secret manager, hạn chế đăng nhập (chỉ PAW/console/trusted network), bật alert/ghi log, test định kỳ, không dùng daily, có quy trình khôi phục nếu lockout; cân nhắc exclusion từ CA/MFA nhưng phải bù bằng kiểm soát mạnh/monitoring (đừng để tài khoản vô danh/tấn công được).
- PAM: vault secrets, checkout yêu cầu/phê duyệt, JIT/time-bound, session recording/isolation, rotation, separation of duties; Entra PIM cho cloud admin role (eligible/active, phê duyệt, MFA, thời hạn) nếu dùng; on-prem PAM cho AD/server; tích hợp AD/Entra, SIEM; không để admin standing; audit/alert.
- PAW/hardening: máy admin ít phần mềm, updated, no internet/email unless allowed, Credential Guard/Protected Users nếu phù hợp, separate management network; kiểm tra theo mô hình tổ chức.

### Lỗi hay gặp
1. Domain/enterprise admin trên workstation/user daily → compromise endpoint lan sang AD.
2. Shared admin account, không audit/tách user → không biết ai làm.
3. LAPS không rotate/retrieval không kiểm soát, hoặc local admin giống nhau → giảm lợi ích.
4. Break-glass không test/được dùng daily, hoặc mật khẩu lưu công khai → rủi ro khóa vào hoặc rò rỉ.
5. PAM standing access/JIT không có thời hạn/ghi phiên → không giảm rủi ro.
6. Không có PAW/segmentation, admin login từ mạng nhiễm mật.
7. Chỉ tập trung AD, bỏ cloud admin/Entra roles → rò rỉ qua cloud.

### Ví dụ đời thực
Triệu chứng: HƯ CẤU có ~300 domain admin/account admin, contractor dùng admin hằng ngày, local admin giống nhau trên nhiều máy; audit/compliance lo ngại. Xử lý: inventory/tiering, giảm standing admin, tách admin/daily, LAPS cho local admin, 2 break-glass có lưu/giám sát/test, PAM JIT + ghi phiên cho admin/server, PAW cho tier 0/1; pilot group, sau đó mở rộng. Kết quả: giảm đáng kể số admin standing, local admin random/rotate, log/alert tăng, thời gian cấp quyền JIT có phê duyệt; có vài ngoại lệ được đánh giá. Bài học: tiering là quá trình dữ liệu/quy trình, không chỉ mua PAM; cần owner, review, đo lường và xử lý legacy.

### Trả lời mẫu khi phỏng vấn
Tôi sẽ inventory tài khoản/role đặc quyền, phân tier: tier 0 AD/forest/DC/PKI/CA, tier 1 server/app, tier 2 workstation/user; tách admin account khỏi daily account, hạn chế standing admin, dùng group/least privilege và logon/location restriction. LAPS tự sinh/rotate local admin, retrieval có kiểm soát; break-glass 2 tài khoản khẩn cấp lưu an toàn, giới hạn đăng nhập, giám sát/test; PAM vault/JIT/phê duyệt/thời hạn/ghi phiên, PIM cho cloud nếu phù hợp, PAW cho admin. Tôi sẽ đo số admin standing, thời gian JIT, alert, và có rollback/ngoại lệ. Tôi cũng nhấn mạnh bảo vệ cloud admin/Entra, không chỉ AD.

> Senior tip: Tiering chỉ có nghĩa nếu credential và logon được "đóng kín" theo tier; nếu admin vẫn login từ máy user, mô hình chỉ là nhãn. Đo số tài khoản admin trên máy sai cấp và số standing admin; đó là chỉ số hành động.
`,
  follow: [
    'Tier 0/1/2 khác nhau thế nào, và admin account nào được đăng nhập ở đâu?',
    'LAPS cũ vs Windows LAPS khác gì, và cần kiểm tra gì trước khi triển khai?',
    'Break-glass và JIT/PAM bổ sung nhau ra sao, rủi ro của exclusion MFA/CA là gì?'
  ],
  tags: ['privileged access', 'tier 0 1 2', 'LAPS', 'break-glass', 'PAM', 'JIT', 'security']
},
{
  id: 'sysadmin-024',
  topic: 'sysadmin',
  level: 'senior',
  q: 'Doanh nghiệp có AD on-prem và Microsoft 365/Entra ID. Bạn giải thích hybrid identity: Entra Connect Sync, PHS vs PTA vs federation, SSO, MFA, Conditional Access, và rủi ro khi sync lỗi. Làm thế nào triển khai và giám sát?',
  a: `**Tóm tắt:** Hybrid identity giữ AD on-prem làm nguồn sự thật cho identity on-prem và đồng bộ sang Microsoft Entra ID (trước là Azure AD) qua Microsoft Entra Connect Sync (hoặc Cloud Sync). Xác thực cloud có thể là PHS (password hash sync), PTA (pass-through authentication bằng agent on-prem) hoặc federation (AD FS/third-party phát token); user đăng nhập một lần dùng SSO cho cloud app, MFA và Conditional Access thêm policy. Sync lỗi có thể làm new/changed object không lên cloud, password/attribute không đồng bộ, duplicate/soft-match, và trên PTA/federation outage thì cloud sign-in có thể lỗi; cần monitor connector/agent/health, staging, alert và kế hoạch rollback. Thường PHS/PTA được ưu tiên hơn federation vì ít thành phần/cert, nhưng lựa chọn tuỳ yêu cầu tuân thủ/legacy.

### Hiểu nhanh
Hãy tưởng tượng AD on-prem là "nhà máy đăng ký" của công ty, Entra Connect là "cầu nối" sang Entra ID (quầy dịch vụ cloud), và Entra ID là "quầy phát thẻ" cho app cloud. PHS: nhà máy gửi một bản hash mật khẩu sang cloud (không plaintext), cloud xác thực trực tiếp; PTA: cloud hỏi agent trên nhà máy để kiểm tra mật khẩu, cloud không lưu hash; federation: có một "ngân hàng phát token" (AD FS/third-party) và cloud tin token đó. SSO: một lần đăng nhập, app nhận token/thông tin, không hỏi lại. MFA/Conditional Access là "cửa kiểm soát" theo yếu tố/người/device/vị trí/risk.

### Thuật ngữ (giải thích từ gốc)
- **Entra ID**: nền tảng identity cloud (Microsoft 365/Entra); **Entra Connect Sync**: công cụ đồng bộ on-prem → cloud; **Cloud Sync**: phương pháp đồng bộ nhẹ, có thể cloud-first, tuỳ yêu cầu.
- **PHS (Password Hash Sync)**: đồng bộ hash mật khẩu (đã hash/bảo vệ, không plaintext) sang cloud; cloud xác thực password. **PTA (Pass-through Authentication)**: agent on-prem nhận credential và xác thực với AD; cloud không lưu hash. **Federation**: AD FS/third-party phát security token; Entra tin token; nhiều thành phần/cert.
- **SSO**: Single Sign-On; **Seamless SSO**: tự đăng nhập cho device/domain-joined trong một số kịch bản (tùy cấu hình), không phải thay CA/MFA.
- **UPN/source anchor/immutable ID**: định danh ổn định để khớp user giữa on-prem/cloud; **soft match/duplicate**: khớp theo UPN/email và xử lý trùng; cần hiểu trước khi sync.
- **Writeback**: ghi đáp án từ cloud về on-prem (ví dụ password writeback cho self-service reset, group/device writeback tuỳ cấu hình); không phải mọi thuộc tính đều writeback.
- **Sync cycle**: khoảng 30 phút mặc định (có thể thay đổi); **staging mode**: server đồng bộ chờ, dùng cho upgrade/test; **connector/agent**: thành phần đồng bộ/xác thực; **Conditional Access**: policy Entra theo app/device/location/risk/yếu tố; **MFA**: nhiều yếu tố.
- **Break-glass**: tài khoản khẩn cấp cloud/on-prem, có kiểm soát/giám sát, tránh bị CA/MFA khóa.

### Bước 1: thiết kế hybrid identity
Xác định nguồn sự thật, UPN/routing, phạm vi sync (OU/filter), thuộc tính, cấp license, MFA/CA, break-glass, pilot. So sánh PHS/PTA/federation (bảng):
| Phương pháp | Cách hoạt động | Ưu | Nhược/rủi ro |
|---|---|---|---|
| PHS | Hash mật khẩu sync, cloud xác thực | Đơn giản, bền, không cần agent cho auth; password change sync | Cloud giữ hash (bảo vệ), phụ thuộc sync; on-prem outage không chặn cloud auth (PHS) |
| PTA | Agent on-prem xác thực, cloud hỏi agent | Không lưu hash cloud, latency thấp | Phụ thuộc agent/outbound; outage agent có thể chặn cloud auth; cần nhiều agent |
| Federation | AD FS/third-party phát token, Entra tin | Kiểm soát on-prem mạnh, tuỳ yêu cầu | Nhiều thành phần/cert, phức tạp; outage có thể chặn cloud auth; bảo trì cert |
Với đa số doanh nghiệp hiện đại, PHS hoặc PTA thường phù hợp hơn federation trừ khi bắt buộc tuân thủ/legacy. Xem xét Cloud Sync nếu phù hợp; không chạy hai connector active cùng lúc; staging mode cho upgrade.

### Bước 2: triển khai và đồng bộ
- Chuẩn bị: tài khoản sync/connector least privilege, service account, network/outbound, thời gian, DNS, TLS, license, thiết kế UPN/source anchor; kiểm tra duplicate/soft match trước; backup/export cấu hình.
- Cài đặt/Connect: chọn auth method, scoping/OU/filter, sync cycle, writeback nếu cần (SSPR password writeback, group/device theo nhu cầu), staging mode nếu upgrade; test với nhóm nhỏ/OU pilot; kiểm tra object count/attribute/errors.
- Đồng bộ: sync cycle, monitor errors, quarantine/soft match, hành vi disabled/deleted, group/license; không sửa trực tiếp cloud nếu AD là source of truth trừ khi có chính sách; tránh duplicate account/UPN conflict.
- SSO/MFA/CA: SSO cho app cloud; on-prem app dùng Kerberos/Windows auth; Seamless SSO tuỳ cấu hình; MFA per user/CA; CA yêu cầu MFA/compliant device/trusted location/app/risk; break-glass exclusion có kiểm soát; báo cáo/cảnh báo.
- Giám sát: connector/agent status, sync errors/delay, Entra Connect Health/SIEM, alert khi sync dừng/lệch, độ trễ, lỗi attribute, quota/quyền; test định kỳ; document/runbook; backup/export; kế hoạch rollback/migration (Cloud Sync).

### Bước 3: rủi ro khi sync lỗi
- Sync dừng: new hires/changes không lên cloud; tài khoản on-prem mới không có license/app; disabled/removed on-prem có thể chưa bị vô hiệu hóa cloud (tuỳ thiết kế/hành vi); password/attribute không đồng bộ.
- PHS: nếu sync dừng, cloud có thể vẫn dùng hash cuối cùng; password change on-prem có thể không lên cloud; existing cloud auth có thể tiếp tục với credential cũ — không đồng nghĩa an toàn.
- PTA/federation: agent/server outage có thể chặn cloud sign-in (không có fallback ngầm cho mọi trường hợp); cần nhiều agent/HA như thể lệ; federation cert/CA lỗi nghiêm trọng.
- Duplicate/soft match/attribute conflict: có thể tạo account trùng, gán quyền nhầm, UPN lỗi; xử lý có quy trình, không xóa vội.
- Giải pháp: monitor/alert, staging, test, runbook, backup, least privilege, review sync errors, định kỳ kiểm tra sample, có kế hoạch khôi phục/migration; đừng để sync lỗi im lặng.

### Lỗi hay gặp
1. Chọn federation không cần thiết → phức tạp/cert/legacy; hoặc chọn PTA mà không có agent/HA.
2. Không xử lý duplicate/soft match/UPN trước khi sync → account lỗi/quyền sai.
3. Sync lỗi không alert → phát hiện muộn, onboarding/offboarding chậm.
4. Sửa trực tiếp cloud/UPN gây conflict; không theo source of truth.
5. Quên break-glass/CA exclusion đúng cách → khóa vào hệ thống khi IdP lỗi.
6. Không staging/upgrade, hoặc chạy hai connector active.
7. Coi SSO là thay thế MFA/CA; cần policy riêng.

### Ví dụ đời thực
Triệu chứng: HƯ CẤU mới tuyển nhưng không vào được M365; một số password change on-prem không phản ánh trên cloud; sync report có lỗi/độ trễ. Điều tra: connector/agent status, sync error (quyền/attribute/duplicate), staging/UPN; phát hiện service account permission/attribute lỗi và một duplicate/soft-match. Xử lý: sửa quyền/attribute, xử lý duplicate theo quy trình, chạy sync/test, kiểm tra license/group; dùng staging cho upgrade và thêm alert sync delay. Kết quả: onboarding trở lại, password sync ổn định, monitor cảnh báo sớm; có tài liệu runbook. Bài học: sync lỗi thường do dữ liệu/quyền, không chỉ mạng; cần đo lường/alert và quy trình duplicate.

### Trả lời mẫu khi phỏng vấn
Tôi sẽ xác định nguồn sự thật, UPN/source anchor, phạm vi sync, rồi chọn PHS/PTA/federation theo yêu cầu; PHS đơn giản/bền, PTA không lưu hash cloud nhưng phụ thuộc agent/HA, federation phức tạp hơn. Entra Connect Sync đồng bộ user/group/attribute; SSO cho app cloud, on-prem app dùng Kerberos/Windows auth; MFA/Conditional Access theo yếu tố/device/location/risk, có break-glass. Triển khai: chuẩn bị/least privilege, scoping, pilot/staging, monitor connector/agent/sync errors/health, alert/rollback. Sync lỗi có thể làm mới/changed object không lên cloud, password/attribute lệch, duplicate; PTA/federation outage có thể chặn cloud sign-in; cần alert/staging/runbook/migration.

> Senior tip: Hybrid identity là hệ thống liên tục, không phải "cài một lần"; sync lỗi im lặng gây onboarding/offboarding sai. Đo độ trễ/lỗi/đếm object, test định kỳ, và giữ break-glass có kiểm soát; lựa chọn auth method theo rủi ro/tuân thủ, không theo trend.
`,
  follow: [
    'PHS, PTA và federation khác nhau thế nào, và khi nào chọn mỗi cái?',
    'Entra Connect Sync staging mode và Cloud Sync dùng khi nào, khác gì?',
    'Sync lỗi gây ra các loại rủi ro nào, và cách monitor/alert/rollback?'
  ],
  tags: ['hybrid identity', 'Entra Connect', 'PHS', 'PTA', 'federation', 'SSO', 'Conditional Access']
},
{
  id: 'sysadmin-025',
  topic: 'sysadmin',
  level: 'mid',
  q: 'Bạn thiết kế chiến lược backup cho một hệ thống quan trọng: giải thích quy tắc 3-2-1 và 3-2-1-1-0, so sánh full/incremental/differential, lịch và retention GFS (con-cha-ông), và tính dung lượng cần cho 1 tháng nếu dữ liệu thay đổi 5% mỗi ngày.',
  a: `**Tóm tắt:** Quy tắc 3-2-1: ít nhất 3 bản sao dữ liệu, trên 2 phương tiện khác nhau, 1 bản off-site. 3-2-1-1-0 thêm 1 bản immutable/air-gapped và 0 lỗi verify (kiểm tra khôi phục). Full backup chụp toàn bộ; incremental chỉ thay đổi từ lần backup gần nhất (nhanh, nhẹ, nhưng restore phải ghép chuỗi); differential từ lần full gần nhất (restore nhanh hơn incremental, dung lượng lớn hơn). GFS (Grandfather-Father-Son) giữ bản theo ngày/tuần/tháng để cân bằng khôi phục và dung lượng. Dung lượng 1 tháng = full ban đầu + (số incremental/differential × tỷ lệ thay đổi × dung lượng gốc), phải cộng overhead và kiểm tra thực tế.

### Thuật ngữ (giải thích từ gốc)
- **RPO (Recovery Point Objective)**: thời gian dữ liệu chấp nhận mất tối đa; quyết định tần suất backup.
- **RTO (Recovery Time Objective)**: thời gian khôi phục tối đa; quyết định công nghệ khôi phục.
- **Full backup**: chụp toàn bộ dữ liệu tại một thời điểm; lớn nhất, restore nhanh nhất (chỉ cần 1 bản).
- **Incremental backup**: chỉ lưu thay đổi từ lần backup gần nhất (full hoặc incremental trước đó); nhỏ và nhanh, nhưng restore cần full + toàn bộ incremental theo chuỗi.
- **Differential backup**: lưu thay đổi từ lần full gần nhất; lớn hơn incremental nhưng restore chỉ cần full + 1 differential.
- **GFS (Grandfather-Father-Son)**: lịch retention theo tầng: Son (bản hằng ngày, giữ ngắn), Father (bản hằng tuần), Grandfather (bản hằng tháng/năm); ví dụ giữ 7 ngày + 4 tuần + 12 tháng.
- **Immutable/air-gapped**: bản không thể sửa/xoá trong khoảng thời gian; hoặc tách biệt mạng (offline) để chống ransomware.
- **Verify/restore test**: kiểm tra bản backup bằng khôi phục thử; "0 lỗi verify" nghĩa là mọi bản đều được kiểm chứng.

### 3-2-1 và 3-2-1-1-0
- 3-2-1: 3 bản sao, 2 phương tiện khác (ví dụ đĩa + băng/ cloud), 1 bản off-site. Mục tiêu: không mất dữ liệu do một thiết bị/hỏa hoạn.
- 3-2-1-1-0: thêm 1 bản immutable/air-gapped (chống ransomware) và 0 lỗi verify (luôn kiểm tra khôi phục). Đây là khuyến nghị hiện đại (Veeam/industry) cho môi trường bị tấn công mã hoá.

### So sánh full/incremental/differential
| Loại | Dung lượng | Thời gian backup | Thời gian restore | Rủi ro |
|---|---|---|---|---|
| Full | Lớn nhất | Lâu nhất | Nhanh nhất (1 bản) | Tốn chỗ, lâu |
| Incremental | Nhỏ | Nhanh | Chậm (chuỗi dài) | Một incremental hỏng làm mất chuỗi |
| Differential | Trung bình | Trung bình | Trung bình (full+1) | Dung lượng tăng theo ngày |

Chọn: full hằng tuần + incremental hằng ngày (cân bằng); hoặc full + differential nếu restore quan trọng hơn dung lượng. Với DB lớn, dùng backup chuyên dụng (dump + WAL) thay vì file-level.

### Lịch và retention GFS (ví dụ)
- Hằng ngày (Son): incremental, giữ 7–14 bản.
- Hằng tuần (Father): full hoặc synthetic full, giữ 4–8 bản.
- Hằng tháng (Grandfather): full, giữ 12 bản.
- Hằng năm: full, giữ 3–7 bản.
Retention phải khớp RPO/RTO và chi phí; đừng giữ vô hạn.

### Tính dung lượng 1 tháng (ví dụ)
Giả sử dữ liệu gốc 1 TB, thay đổi 5%/ngày, full hằng tuần, incremental hằng ngày.
- Tuần 1: full 1 TB + 6 incremental (mỗi ~5% = 50 GB) ≈ 1 TB + 300 GB = 1,3 TB.
- 4 tuần ≈ 4 full (4 TB) + 24 incremental (1,2 TB) = 5,2 TB, chưa tính overhead (metadata, compression, dedup). Nếu dedup tốt, có thể giảm 30–60%. Luôn chừa 20–30% headroom và đo thực tế.

### Lỗi hay gặp
1. Chỉ backup lên cùng ổ/array → mất cùng lúc.
2. Không test restore → bản backup "tồn tại" nhưng không khôi phục được.
3. Retention quá ngắn → không khôi phục được dữ liệu cũ khi phát hiện muộn.
4. Không tính inode/file nhỏ → storage đầy bất ngờ.
5. Backup khi DB đang chạy mà không nhất quán → restore lỗi.

### Ví dụ đời thực
Triệu chứng: công ty HƯ CẤU mất 2 ngày dữ liệu vì ransomware mã hoá backup cùng domain; khôi phục từ bản off-site mất 18 giờ. Điều tra: backup cùng tài khoản domain, không immutable, không test restore 6 tháng. Cách xử lý: thiết kế lại 3-2-1-1-0, tách tài khoản backup, immutable 30 ngày, test restore hằng tháng. Kết quả: RPO 24h, RTO 4h, không còn mất dữ liệu khi diễn tập.

### Trả lời mẫu khi phỏng vấn
Tôi thiết kế theo 3-2-1-1-0: 3 bản sao, 2 phương tiện, 1 off-site, 1 immutable/air-gapped và verify mọi bản. Chọn full hằng tuần + incremental hằng ngày (hoặc differential nếu restore quan trọng), retention GFS 7/4/12. Tính dung lượng từ dữ liệu gốc và tỷ lệ thay đổi, cộng overhead và headroom, rồi đo thực tế. Luôn test restore định kỳ và tách tài khoản backup khỏi domain.

> Senior tip: Backup không có giá trị nếu không restore được. Hãy coi test restore là một phần của backup, không phải tuỳ chọn; và immutable/air-gapped là bắt buộc nếu muốn chống ransomware.
`,
  follow: [
    'Khi nào nên dùng synthetic full thay vì full truyền thống?',
    'Làm sao kiểm tra bản backup mà không ảnh hưởng production?',
    'Dedup và compression ảnh hưởng thế nào đến dung lượng và hiệu năng?'
  ],
  tags: ['backup', '3-2-1', 'GFS', 'retention', 'RPO', 'RTO']
},
{
  id: 'sysadmin-026',
  topic: 'sysadmin',
  level: 'senior',
  q: 'Bạn được hỏi RPO/RTO cho một hệ thống. Bạn hỏi business thế nào, ánh xạ sang công nghệ (backup đêm, log backup, replication đồng bộ/bất đồng bộ), chi phí tăng theo mức RPO/RTO, và phân loại hệ thống theo bảng.',
  a: `**Tóm tắt:** RPO là lượng dữ liệu chấp nhận mất; RTO là thời gian khôi phục. Hỏi business: dữ liệu nào quan trọng, mất bao nhiêu giờ/giờ/phút chấp nhận, downtime bao lâu, chi phí downtime. Ánh xạ: RPO 24h → backup đêm; RPO vài giờ → backup + log shipping; RPO phút → replication bất đồng bộ; RPO gần 0 → replication đồng bộ. RTO lớn → restore từ backup; RTO nhỏ → HA/cluster; RTO gần 0 → active-active. Chi phí tăng phi tuyến theo RPO/RTO. Phân loại hệ thống theo tier.

### Thuật ngữ
- **RPO (Recovery Point Objective)**: thời gian dữ liệu tối đa chấp nhận mất (tính ngược từ sự cố).
- **RTO (Recovery Time Objective)**: thời gian tối đa để khôi phục hệ thống (tính từ sự cố).
- **Log shipping/WAL archiving**: gửi log giao dịch sang máy standby để khôi phục point-in-time.
- **Replication đồng bộ (sync)**: ghi phải xác nhận ở cả primary và standby trước khi trả kết quả → RPO ~0, latency cao hơn.
- **Replication bất đồng bộ (async)**: ghi trả kết quả ngay, standby nhận sau → RPO vài giây/phút, latency thấp hơn.
- **HA (High Availability)**: hệ thống luôn sẵn sàng, thường cluster với failover tự động.
- **Active-active**: nhiều node phục vụ đồng thời, một node chết không downtime.

### Hỏi business (câu hỏi cụ thể)
1. "Nếu hệ thống down 1 giờ/4 giờ/1 ngày, chi phí/ảnh hưởng là gì?" → RTO.
2. "Dữ liệu tạo trong 1 giờ/4 giờ/1 ngày nếu mất có chấp nhận được không?" → RPO.
3. "Có dữ liệu nào quan trọng hơn (giao dịch, audit, log)?" → tier.
4. "Có thời điểm cao điểm (cuối tháng, giờ giao dịch)?" → RPO/RTO khác nhau theo thời gian.
5. "Ngân sách cho HA/DR là bao nhiêu?" → giới hạn công nghệ.
6. "Có yêu cầu pháp lý (lưu trữ X năm, audit)?" → retention/DR site.

### Ánh xạ sang công nghệ
- RPO 24h: backup full hằng đêm + retention; restore mất vài giờ.
- RPO 4–8h: backup hằng ngày + log backup mỗi giờ; restore point-in-time.
- RPO phút: replication bất đồng bộ (async) sang standby; failover thủ công/bán tự động.
- RPO gần 0: replication đồng bộ (sync) hoặc shared storage; chi phí latency và phức tạp.
- RTO ngày: restore từ backup tại site mới.
- RTO giờ: standby warm (khôi phục từ snapshot/backup sẵn).
- RTO phút: cluster HA với failover tự động (Pacemaker, vSphere HA).
- RTO gần 0: active-active multi-site.

### Chi phí tăng theo mức
RPO/RTO càng thấp → chi phí tăng phi tuyến: phần cứng standby, băng thông replication, licensing, vận hành, diễn tập. Thường tier:
- Tier 1 (critical): RPO < 5 phút, RTO < 15 phút → HA + DR sync, chi phí cao.
- Tier 2 (important): RPO < 1h, RTO < 4h → async replication + warm standby.
- Tier 3 (standard): RPO < 24h, RTO < 24h → backup đêm + restore.
- Tier 4 (low): RPO < 7 ngày, RTO < 7 ngày → backup tuần + restore thủ công.

### Bảng phân loại hệ thống (ví dụ)
| Hệ thống | Tier | RPO | RTO | Công nghệ |
|---|---|---|---|---|
| Core banking | 1 | 0–5 phút | <15 phút | Sync replication + cluster |
| CRM/ERP | 2 | <1 giờ | <4 giờ | Async replication + warm standby |
| Báo cáo nội bộ | 3 | <24 giờ | <24 giờ | Backup đêm + restore |
| Dev/test | 4 | <7 ngày | <7 ngày | Backup tuần |

### Lỗi hay gặp
1. Chọn RPO/RTO theo "mong muốn" không theo chi phí → không khả thi.
2. Một RPO cho toàn bộ hệ thống → lãng phí hoặc thiếu.
3. Không đo được RPO/RTO thực tế → DR plan chỉ trên giấy.
4. Quên thời gian cao điểm → RPO/RTO khác nhau theo thời gian.
5. Không diễn tập → không biết RTO thực.

### Ví dụ đời thực
Triệu chứng: công ty HƯ CẤU đặt RPO 0 cho mọi hệ thống, chi phí DR tăng 3x và vẫn không đạt. Điều tra: chỉ core banking cần RPO phút; báo cáo nội bộ chấp nhận 24h. Cách xử lý: phân tier, ánh xạ công nghệ theo tier, diễn tập đo RTO thực. Kết quả: chi phí giảm 40%, core banking RTO đo được 12 phút.

### Trả lời mẫu khi phỏng vấn
Tôi bắt đầu từ business: hỏi chi phí downtime, dữ liệu mất chấp nhận được, thời điểm cao điểm, yêu cầu pháp lý. Từ đó đặt RPO/RTO theo tier, không một mức cho tất cả. Ánh xạ: 24h → backup đêm; vài giờ → backup + log; phút → async replication; gần 0 → sync replication/HA. RTO lớn → restore; nhỏ → warm standby; gần 0 → active-active. Tôi luôn đo RPO/RTO thực qua diễn tập và cân bằng chi phí.

> Senior tip: RPO/RTO là quyết định business, không phải kỹ thuật. Nhiệm vụ của engineer là dịch business requirement thành công nghệ và chứng minh bằng diễn tập, không phải chọn công nghệ "tốt nhất".
`,
  follow: [
    'Làm sao đo RTO thực tế trong diễn tập DR?',
    'Khác nhau giữa failover tự động và thủ công ảnh hưởng RTO thế nào?',
    'Khi nào replication đồng bộ không phù hợp dù RPO gần 0?'
  ],
  tags: ['RPO', 'RTO', 'DR', 'replication', 'HA', 'tier']
},
{
  id: 'sysadmin-027',
  topic: 'sysadmin',
  level: 'senior',
  q: 'Bạn giải thích vì sao snapshot không phải backup: so sánh snapshot VM/storage với backup, khi nào dùng snapshot, rủi ro giữ snapshot lâu (delta disk phình, consolidate chậm), và snapshot trước khi patch.',
  a: `**Tóm tắt:** Snapshot là "ảnh chụp trạng thái" tại một thời điểm, lưu trên cùng storage/VM; backup là bản sao độc lập, thường ở chỗ khác. Snapshot nhanh và tiện để rollback nhanh, nhưng không chống mất storage/ site; giữ lâu làm delta disk phình, consolidate chậm, ảnh hưởng hiệu năng. Dùng snapshot trước thay đổi rủi ro (patch, upgrade), giữ ngắn (giờ-ngày), rồi xoá/consolidate. Backup vẫn bắt buộc cho DR.

### Thuật ngữ
- **Snapshot VM**: ảnh chụp trạng thái VM (disk + metadata) tại một thời điểm; thường lưu trên cùng datastore (VMware) hoặc storage.
- **Snapshot storage (LVM/ZFS/Btrfs)**: ảnh chụp filesystem/block device, copy-on-write.
- **Delta disk/redo log**: phần lưu thay đổi sau snapshot; phình theo thời gian và I/O.
- **Consolidate/commit**: gộp delta vào base disk; có thể chậm và tốn I/O.
- **Backup**: bản sao dữ liệu độc lập, thường ở storage/site khác, có retention và verify.

### So sánh
| Tiêu chí | Snapshot | Backup |
|---|---|---|
| Vị trí | Cùng storage/VM | Thường chỗ khác |
| Tốc độ tạo | Rất nhanh (giây) | Chậm hơn (phút-giờ) |
| Rollback | Nhanh | Chậm (restore) |
| Chống mất storage/site | Không | Có (nếu off-site) |
| Retention dài | Không nên | Có |
| Ảnh hưởng hiệu năng | Có (delta phình) | Ít (sau khi xong) |

### Khi nào dùng snapshot
- Trước patch/upgrade/config change để rollback nhanh.
- Trước thao tác rủi ro (resize, migration).
- Test nhanh trên bản copy.
- Không dùng làm DR duy nhất.

### Rủi ro giữ snapshot lâu
- Delta disk phình: mỗi thay đổi ghi vào delta, snapshot càng lâu delta càng lớn.
- Consolidate chậm: gộp delta vào base có thể mất giờ và tốn I/O, ảnh hưởng production.
- Snapshot chain dài → hiệu năng giảm, nguy cơ hỏng.
- Snapshot trên cùng storage → không chống mất storage/site.
- Một số hypervisor cảnh báo snapshot > 72h/7 ngày.

### Snapshot trước khi patch (best practice)
1. Tạo snapshot với tên rõ (patch-YYYYMMDD).
2. Ghi chú lý do và thời gian.
3. Thực hiện patch.
4. Kiểm tra service/health.
5. Nếu OK: xoá snapshot (consolidate) trong cửa sổ ít traffic.
6. Nếu lỗi: revert snapshot (nhanh), rồi điều tra.
7. Không giữ snapshot quá 24–72 giờ nếu không cần.

### Lỗi hay gặp
1. Giữ snapshot "để đề phòng" nhiều tuần → delta phình, consolidate mất giờ.
2. Coi snapshot là backup → mất storage = mất cả snapshot.
3. Revert snapshot mà quên consolidate → chain dài.
4. Snapshot khi VM đang I/O cao → consolidate chậm.
5. Không đặt tên/thời gian snapshot → khó quản lý.

### Ví dụ đời thực
Triệu chứng: VM database của HƯ CẤU patch kernel, giữ snapshot 2 tuần; hiệu năng giảm, consolidate mất 6 giờ, downtime ngoài ý muốn. Điều tra: delta disk 800 GB, storage gần đầy. Cách xử lý: xoá snapshot trong cửa sổ bảo trì, patch lại với snapshot ngắn hạn. Kết quả: hiệu năng phục hồi, đặt quy tắc snapshot ≤ 72h.

### Trả lời mẫu khi phỏng vấn
Snapshot là ảnh chụp nhanh trên cùng storage, tiện rollback nhưng không phải backup vì không chống mất storage/site và giữ lâu làm delta phình, consolidate chậm. Tôi dùng snapshot trước patch/upgrade, đặt tên và thời gian, giữ ngắn (24–72h), rồi xoá/consolidate; backup vẫn bắt buộc cho DR. Tôi không coi snapshot là backup và không giữ snapshot lâu.

> Senior tip: Snapshot là công cụ "undo" nhanh, không phải DR. Hãy đặt quy tắc thời gian giữ snapshot và theo dõi dung lượng delta; consolidate trong cửa sổ ít traffic.
`,
  follow: [
    'Khi nào nên dùng snapshot storage (ZFS) thay vì VM snapshot?',
    'Làm sao biết snapshot đang ảnh hưởng hiệu năng?',
    'Consolidate snapshot có downtime không?'
  ],
  tags: ['snapshot', 'backup', 'VMware', 'storage', 'DR']
},
{
  id: 'sysadmin-028',
  topic: 'sysadmin',
  level: 'senior',
  q: 'Bạn thiết kế chống ransomware cho hệ thống backup: bản sao immutable/air-gapped, tách tài khoản backup khỏi domain, MFA cho console backup, phát hiện mã hoá bất thường, kịch bản khôi phục và diễn tập.',
  a: `**Tóm tắt:** Chống ransomware cho backup: ít nhất một bản immutable/air-gapped (không sửa/xoá trong thời gian, hoặc offline); tách tài khoản backup khỏi domain (không dùng domain admin); MFA cho console backup; phát hiện mã hoá bất thường (entropy, rate of change, extension mới); kịch bản khôi phục và diễn tập định kỳ. Mục tiêu: khi bị mã hoá, vẫn còn bản sạch để khôi phục.

### Thuật ngữ
- **Ransomware**: mã độc mã hoá dữ liệu và đòi tiền chuộc.
- **Immutable backup**: bản backup không thể sửa/xoá trong retention period (WORM).
- **Air-gapped**: tách biệt mạng/vật lý, không kết nối thường xuyên.
- **Entropy**: độ "ngẫu nhiên" của dữ liệu; file mã hoá có entropy cao.
- **Rate of change**: tốc độ thay đổi dữ liệu; ransomware thay đổi hàng loạt nhanh.
- **Console backup**: giao diện quản lý backup (Veeam, Commvault, Rubrik...).

### Thiết kế
1. **Bản immutable/air-gapped**: ít nhất 1 bản không thể sửa/xoá (immutable storage, object lock) hoặc offline (băng, đĩa rời). Giữ theo retention (ví dụ 30–90 ngày).
2. **Tách tài khoản**: tài khoản backup không thuộc domain admin; dùng service account riêng, MFA, least privilege. Domain admin bị compromise không được quyền xoá backup.
3. **MFA cho console**: bắt buộc MFA (TOTP/passkey) cho mọi truy cập console backup; log và alert.
4. **Phát hiện bất thường**: giám sát entropy, rate of change, extension mới, số file bị đổi; alert khi vượt ngưỡng.
5. **Kịch bản khôi phục**: tài liệu từng bước, người liên hệ, thứ tự khôi phục (core trước), thời gian dự kiến.
6. **Diễn tập**: hằng quý/năm, đo RTO thực, cập nhật kịch bản.

### Phát hiện mã hoá bất thường
- Entropy tăng đột biến ở nhiều file.
- Số file bị sửa/đổi extension trong thời gian ngắn.
- Extension lạ xuất hiện (.locked, .encrypted).
- Rate of change vượt baseline.
- Alert sớm → cô lập mạng, dừng backup để không ghi đè bản sạch.

### Kịch bản khôi phục (khái niệm)
1. Cô lập hệ thống bị nhiễm (ngắt mạng).
2. Xác định điểm khôi phục sạch (trước khi nhiễm).
3. Khôi phục từ bản immutable/air-gapped.
4. Kiểm tra integrity (hash, scan).
5. Khôi phục dịch vụ theo thứ tự ưu tiên.
6. Post-incident: RCA, hardening, diễn tập lại.

### Lỗi hay gặp
1. Backup cùng domain → bị mã hoá cùng lúc.
2. Không immutable → attacker xoá backup.
3. Không MFA → console bị takeover.
4. Không giám sát → phát hiện muộn.
5. Không diễn tập → khôi phục chậm/lỗi.

### Ví dụ đời thực
Triệu chứng: HƯ CẤU bị ransomware, backup cùng domain bị mã hoá, mất 3 ngày. Điều tra: không immutable, không MFA, không alert. Cách xử lý: thiết kế lại theo trên, diễn tập hằng quý. Kết quả: diễn tập khôi phục 4 giờ, không mất dữ liệu.

### Trả lời mẫu khi phỏng vấn
Tôi thiết kế phòng thủ theo lớp: bản immutable/air-gapped không thể sửa/xoá, tài khoản backup tách khỏi domain với MFA, giám sát entropy/rate of change/extension để phát hiện sớm, và kịch bản khôi phục + diễn tập. Mục tiêu là luôn còn bản sạch khi bị mã hoá. Tôi không dựa vào một lớp duy nhất.

> Senior tip: Ransomware không chỉ mã hoá dữ liệu mà còn xoá backup. Immutable + air-gapped + MFA + phát hiện sớm là bộ tối thiểu; diễn tập mới chứng minh RTO thực.
`,
  follow: [
    'Immutable storage khác air-gapped thế nào?',
    'Làm sao phát hiện ransomware trước khi mã hoá toàn bộ?',
    'Kịch bản khôi phục nên ưu tiên hệ thống nào trước?'
  ],
  tags: ['ransomware', 'immutable', 'air-gapped', 'backup', 'security', 'DR']
},
{
  id: 'sysadmin-029',
  topic: 'sysadmin',
  level: 'senior',
  q: 'Bạn backup database đúng cách (SQL Server / PostgreSQL / MySQL): backup nhất quán, transaction log, point-in-time recovery, vì sao copy thư mục data khi DB đang chạy là sai, test restore định kỳ.',
  a: `**Tóm tắt:** Backup DB phải dùng công cụ chuyên dụng (pg_dump/pg_basebackup, mysqldump/xtrabackup, SQL Server backup) để đảm bảo nhất quán; copy thư mục data khi DB chạy là sai vì file đang bị ghi và không nhất quán. Transaction log (WAL/binlog/transaction log) cho phép point-in-time recovery (PITR). Luôn test restore định kỳ và đo RTO.

### Thuật ngữ
- **Nhất quán (consistent)**: backup phản ánh trạng thái hợp lệ của DB tại một thời điểm, không bị nửa chừng.
- **Transaction log**: log ghi mọi thay đổi; dùng để khôi phục và PITR.
- **PITR (Point-in-Time Recovery)**: khôi phục DB đến thời điểm cụ thể bằng base backup + replay log.
- **WAL (Write-Ahead Log)**: PostgreSQL ghi thay đổi vào WAL trước khi dữ liệu.
- **Binlog**: MySQL ghi thay đổi row/statement.
- **Transaction log (SQL Server)**: log giao dịch, dùng cho full/differential/log backup.

### Vì sao copy thư mục data khi DB chạy là sai
- File đang được DB ghi → bản copy không nhất quán (half-written page).
- Cache/buffer chưa flush → thiếu dữ liệu.
- Lock/state không khớp → restore lỗi hoặc corrupt.
- Kết quả: DB không start hoặc dữ liệu sai.

### Backup nhất quán theo hệ
- **PostgreSQL**: pg_dump (logical, nhất quán snapshot) cho DB nhỏ; pg_basebackup (physical) + WAL archiving cho PITR. Dùng pg_dump --format=custom, --jobs; base backup + archive_command để gửi WAL.
- **MySQL**: mysqldump --single-transaction (InnoDB) cho nhất quán; Percona XtraBackup cho physical hot backup + binlog.
- **SQL Server**: BACKUP DATABASE (full/differential) + BACKUP LOG; dùng SQL Server Agent; copy-only backup cho ad-hoc.

### Transaction log và PITR
- Base backup + log liên tục → khôi phục đến thời điểm bất kỳ.
- Cần archive log sang chỗ an toàn (không cùng storage).
- PITR quan trọng cho "xóa nhầm dữ liệu" hoặc corruption.

### Test restore định kỳ
- Restore vào môi trường riêng (không production).
- Chạy integrity check (DBCC CHECKDB, pg_checksums, mysqlcheck).
- Đo thời gian (RTO thực).
- Xác minh dữ liệu (count, checksum).
- Tự động hoá nếu có thể.

### Lỗi hay gặp
1. Copy data dir khi DB chạy.
2. Không archive log → không PITR.
3. Backup trên cùng storage → mất cùng lúc.
4. Không test restore.
5. Quên kiểm tra integrity.

### Ví dụ đời thực
Triệu chứng: HƯ CẤU copy data dir của PostgreSQL đang chạy để "backup nhanh", restore thất bại vì WAL mismatch. Điều tra: file copy không nhất quán. Cách xử lý: chuyển sang pg_basebackup + WAL archiving, test restore hằng tuần. Kết quả: PITR 5 phút, restore thành công.

### Trả lời mẫu khi phỏng vấn
Tôi luôn dùng công cụ chuyên dụng để đảm bảo nhất quán, không copy data dir khi DB chạy. Kết hợp base backup + transaction log để PITR. Archive log sang chỗ an toàn, test restore định kỳ và đo RTO. Với PostgreSQL dùng pg_basebackup + WAL; MySQL dùng XtraBackup + binlog; SQL Server dùng full/diff/log backup.

> Senior tip: Backup DB không phải copy file. Nhất quán và log là chìa khoá; test restore mới chứng minh backup có giá trị.
`,
  follow: [
    'Khi nào dùng logical backup (dump) thay vì physical backup?',
    'Làm sao đảm bảo backup nhất quán với storage snapshot?',
    'PITR có giới hạn thời gian bao lâu?'
  ],
  tags: ['database', 'backup', 'PITR', 'PostgreSQL', 'MySQL', 'SQL Server']
},
{
  id: 'sysadmin-030',
  topic: 'sysadmin',
  level: 'mid',
  q: 'Bạn so sánh RAID 0/1/5/6/10: dung lượng dùng được, số ổ được hỏng, hiệu năng ghi (write penalty), rủi ro rebuild với ổ dung lượng lớn (URE), và vì sao RAID không thay được backup.',
  a: `**Tóm tắt:** RAID tăng hiệu năng/dung lượng/độ bền bằng cách phân tán dữ liệu trên nhiều ổ. RAID 0 không redundancy; RAID 1 mirror; RAID 5 parity (1 ổ hỏng); RAID 6 parity kép (2 ổ hỏng); RAID 10 mirror+stripe. Write penalty: RAID 5/6 cao hơn RAID 1/10. Rebuild với ổ lớn có rủi ro URE (unreadable sector) → RAID 5 không nên dùng cho ổ rất lớn; RAID 6/10 an toàn hơn. RAID không thay backup vì không chống xoá nhầm, corruption, ransomware, site failure.

### Thuật ngữ
- **RAID (Redundant Array of Independent Disks)**: ghép nhiều ổ thành một volume logic.
- **Stripe**: phân dữ liệu thành khối trải trên nhiều ổ.
- **Mirror**: bản sao giống nhau trên 2 ổ.
- **Parity**: thông tin dư để tái tạo dữ liệu khi mất ổ.
- **Write penalty**: số I/O cần cho một write logic (RAID 5 = 4, RAID 6 = 6, RAID 1/10 = 2).
- **URE (Unrecoverable Read Error)**: sector không đọc được; khi rebuild, xác suất gặp URE tăng theo dung lượng.
- **Rebuild**: tái tạo dữ liệu khi thay ổ hỏng.

### Bảng so sánh
| RAID | Dung lượng dùng | Ổ hỏng tối đa | Write penalty | Ghi chú |
|---|---|---|---|---|
| 0 | n×size | 0 | 1 | nhanh, không bền |
| 1 | size (mirror) | n-1 (mirror) | 2 | đơn giản, bền |
| 5 | (n-1)×size | 1 | 4 | dung lượng tốt, rebuild rủi ro với ổ lớn |
| 6 | (n-2)×size | 2 | 6 | an toàn hơn 5, chậm ghi |
| 10 | n/2×size | 1 per mirror (tối đa n/2) | 2 | hiệu năng cao, chi phí cao |

### Rủi ro rebuild với ổ lớn
- Rebuild lâu (giờ-ngày) với ổ lớn.
- Trong rebuild, nếu gặp URE, RAID 5 có thể mất dữ liệu; RAID 6 chịu được 1 URE thêm.
- Khuyến nghị: ổ ≥ 4-8 TB, ưu tiên RAID 6 hoặc RAID 10; RAID 5 chỉ cho ổ nhỏ/ít quan trọng.

### RAID không thay backup
- RAID không chống xoá nhầm, corruption, ransomware, site failure, lỗi controller.
- Backup là bản sao độc lập, có retention và verify.
- Kết hợp: RAID cho availability, backup cho recoverability.

### Lỗi hay gặp
1. Dùng RAID 5 cho ổ rất lớn → rebuild fail.
2. Coi RAID là backup.
3. Không giám sát rebuild → fail không biết.
4. Hot spare không có → rebuild chậm.
5. Mixing ổ khác dung lượng/ tốc độ → hiệu năng giảm.

### Ví dụ đời thực
Triệu chứng: HƯ CẤU dùng RAID 5 với 8 ổ 8TB, một ổ chết, rebuild 48 giờ và gặp URE → mất dữ liệu. Điều tra: RAID 5 không chịu được URE khi rebuild. Cách xử lý: chuyển RAID 6/10, có hot spare, backup off-site. Kết quả: an toàn hơn, rebuild thành công.

### Trả lời mẫu khi phỏng vấn
Tôi so sánh RAID theo dung lượng, số ổ hỏng, write penalty và rủi ro rebuild. Với ổ lớn, RAID 5 rủi ro cao vì URE; ưu tiên RAID 6/10. RAID chỉ tăng availability, không thay backup; vẫn cần backup độc lập với retention và verify.

> Senior tip: RAID là "ổ cứng không chết", backup là "dữ liệu không mất". Đừng nhầm hai khái niệm; với ổ lớn, write penalty và URE quyết định chọn RAID.
`,
  follow: [
    'Khi nào dùng RAID 10 thay vì RAID 6?',
    'Hot spare hoạt động thế nào trong rebuild?',
    'RAID controller battery/BBU ảnh hưởng thế nào?'
  ],
  tags: ['RAID', 'storage', 'URE', 'backup', 'rebuild']
},
{
  id: 'sysadmin-031',
  topic: 'sysadmin',
  level: 'senior',
  q: 'Bạn giải thích storage: DAS/NAS/SAN, iSCSI vs NFS vs SMB, multipath, thin provisioning và rủi ro over-commit, theo dõi datastore đầy.',
  a: `**Tóm tắt:** DAS gắn trực tiếp vào server (nhanh, đơn giản); NAS cung cấp file qua mạng (NFS/SMB); SAN cung cấp block qua mạng (iSCSI/FC). iSCSI = block qua IP; NFS/SMB = file. Multipath tăng availability/băng thông bằng nhiều đường. Thin provisioning cấp phát logic lớn hơn vật lý → rủi ro over-commit nếu không theo dõi. Theo dõi datastore đầy qua alert và capacity planning.

### Thuật ngữ
- **DAS (Direct Attached Storage)**: ổ gắn trực tiếp vào server (SATA/SAS/NVMe).
- **NAS (Network Attached Storage)**: thiết bị lưu trữ file qua mạng, giao thức NFS/SMB.
- **SAN (Storage Area Network)**: mạng lưu trữ block, giao thức iSCSI/Fibre Channel.
- **iSCSI**: SCSI qua IP, cung cấp block device.
- **NFS**: Network File System, chia sẻ file (Linux).
- **SMB/CIFS**: chia sẻ file (Windows).
- **Multipath**: nhiều đường kết nối đến storage để tăng availability và băng thông.
- **Thin provisioning**: cấp phát logic lớn hơn vật lý, phân bổ khi cần.
- **Over-commit**: tổng dung lượng logic vượt vật lý → nguy cơ hết chỗ.
- **Datastore**: nơi lưu VM/dữ liệu (VMware/Proxmox).

### So sánh DAS/NAS/SAN
| Loại | Giao thức | Dạng | Ưu | Nhược |
|---|---|---|---|---|
| DAS | SATA/SAS/NVMe | Block | Nhanh, đơn giản | Không chia sẻ, khó mở rộng |
| NAS | NFS/SMB | File | Chia sẻ, dễ quản lý | Latency mạng, không block |
| SAN | iSCSI/FC | Block | Hiệu năng, chia sẻ | Phức tạp, chi phí |

### iSCSI vs NFS vs SMB
- iSCSI: block, phù hợp DB/VM; cần multipath và tuning.
- NFS: file, phù hợp Linux shared storage; version 4.x tốt hơn.
- SMB: file, phù hợp Windows; SMB 3.0 có multichannel/encryption.

### Multipath
- Nhiều đường (path) đến storage; nếu một đường chết, traffic chuyển sang đường khác.
- Cần cấu hình multipathd (Linux) hoặc MPIO (Windows).
- Lợi: availability + băng thông; cần theo dõi path và latency.

### Thin provisioning và over-commit
- Cấp phát logic lớn, phân bổ vật lý khi ghi.
- Rủi ro: tổng logic > vật lý → khi ghi đầy, lỗi "No space left" dù df thấy dư.
- Theo dõi: alert khi sử dụng thực tế > 80%, capacity planning, reclaim (UNMAP/TRIM).
- Không thin provision cho workload không kiểm soát được.

### Theo dõi datastore đầy
- Alert ở 70/80/90% (cả dung lượng và inode).
- Theo dõi tốc độ tăng, dự báo thời gian hết.
- Reclaim space (TRIM/UNMAP) định kỳ.
- Tách workload (data/log/DB) để tránh một datastore đầy ảnh hưởng toàn bộ.

### Lỗi hay gặp
1. Thin provision không theo dõi → over-commit.
2. Multipath cấu hình sai → mất đường, hiệu năng giảm.
3. Chọn iSCSI cho workload file-heavy → không phù hợp.
4. Không reclaim space → storage đầy giả.
5. Một datastore cho mọi workload → rủi ro cao.

### Ví dụ đời thực
Triệu chứng: HƯ CẤU thin provision datastore 10 TB vật lý cấp 20 TB logic; sau 6 tháng ghi đầy, VM crash. Điều tra: over-commit, không alert. Cách xử lý: theo dõi thực tế, reclaim, tách workload, alert 80%. Kết quả: không crash thêm.

### Trả lời mẫu khi phỏng vấn
Tôi phân biệt DAS/NAS/SAN theo giao thức và dạng dữ liệu. iSCSI cho block, NFS/SMB cho file. Multipath tăng availability/băng thông. Thin provisioning cần theo dõi chặt để tránh over-commit. Theo dõi datastore đầy qua alert và capacity planning, reclaim space định kỳ.

> Senior tip: Thin provisioning là con dao hai lưỡi: tiết kiệm chi phí nhưng dễ over-commit. Monitoring và reclaim là bắt buộc.
`,
  follow: [
    'Khi nào dùng Fibre Channel thay vì iSCSI?',
    'Multipath failover khác load balancing thế nào?',
    'Làm sao reclaim space trong thin provisioning?'
  ],
  tags: ['storage', 'DAS', 'NAS', 'SAN', 'iSCSI', 'NFS', 'SMB', 'multipath', 'thin provisioning']
},
{
  id: 'sysadmin-032',
  topic: 'sysadmin',
  level: 'senior',
  q: 'Bạn so sánh ảo hoá: VMware vSphere HA vs vMotion vs DRS vs Fault Tolerance; Proxmox VE / Hyper-V khi cân nhắc thay thế; overcommit CPU/RAM, chỉ số CPU ready, ballooning.',
  a: `**Tóm tắt:** vSphere HA tự động restart VM trên host khác khi host chết (RTO phút); vMotion di chuyển VM đang chạy giữa host (maintenance, load); DRS tự động cân bằng tải (vMotion tự động); Fault Tolerance (FT) chạy VM song song trên 2 host (RTO ~0, chi phí cao). Proxmox VE/Hyper-V là lựa chọn thay thế tùy nhu cầu/chi phí. Overcommit CPU/RAM tăng mật độ nhưng có thể gây tranh chấp; CPU ready cao = VM chờ CPU; ballooning thu hồi RAM từ VM khi host thiếu.

### Thuật ngữ
- **vSphere HA (High Availability)**: khi host chết, VM được restart trên host khác (RTO vài phút).
- **vMotion**: di chuyển VM đang chạy giữa host mà không downtime (live migration).
- **DRS (Distributed Resource Scheduler)**: tự động cân bằng tải bằng vMotion.
- **Fault Tolerance (FT)**: chạy bản sao VM song song trên host khác; nếu primary chết, secondary tiếp tục (RTO ~0).
- **Proxmox VE**: hypervisor mã nguồn mở (KVM + LXC), cluster, HA, live migration.
- **Hyper-V**: hypervisor của Microsoft, tích hợp Windows Server.
- **Overcommit**: phân bổ nhiều hơn tài nguyên vật lý (CPU/RAM).
- **CPU ready**: thời gian VM chờ CPU (high = tranh chấp).
- **Ballooning**: cơ chế thu hồi RAM từ VM khi host thiếu (qua driver).

### So sánh vSphere features
| Feature | Mục đích | Downtime | Chi phí |
|---|---|---|---|
| HA | Restart VM khi host chết | Phút | Trung bình |
| vMotion | Di chuyển VM đang chạy | Không | Trung bình |
| DRS | Cân bằng tải tự động | Không (dùng vMotion) | Trung bình |
| FT | VM chạy song song | Gần 0 | Cao (2x tài nguyên) |

### Proxmox VE / Hyper-V khi cân nhắc thay thế
- Proxmox: mã nguồn mở, chi phí thấp, phù hợp doanh nghiệp nhỏ/trung, cluster + HA + live migration; cần kỹ năng Linux.
- Hyper-V: tích hợp Windows Server/AD, phù hợp môi trường Microsoft; licensing theo Windows.
- vSphere: enterprise, ecosystem lớn, chi phí cao.
- Chọn theo: ngân sách, kỹ năng, workload (Windows/Linux), yêu cầu support.

### Overcommit CPU/RAM
- CPU overcommit: phân bổ nhiều vCPU hơn physical core → tăng mật độ, nhưng CPU ready cao nếu tranh chấp.
- RAM overcommit: phân bổ nhiều RAM hơn vật lý → ballooning/ swapping khi thiếu → hiệu năng giảm.
- Theo dõi: CPU ready, ballooning, swap; đặt ngưỡng (CPU ready < 5-10%).

### CPU ready và ballooning
- CPU ready cao → VM chờ CPU → tăng latency; giảm vCPU hoặc thêm host.
- Ballooning: host thu hồi RAM từ VM qua balloon driver; VM thấy RAM giảm → có thể swap trong guest → chậm.
- Theo dõi qua vCenter/Proxmox metrics; alert khi vượt ngưỡng.

### Lỗi hay gặp
1. Overcommit quá mức → CPU ready/ballooning cao.
2. FT cho workload không cần → lãng phí.
3. Không theo dõi metrics → tranh chấp không biết.
4. Migration giữa host khác CPU generation → lỗi.
5. Storage không shared → không live migrate.

### Ví dụ đời thực
Triệu chứng: HƯ CẤU overcommit 4:1 CPU trên cluster 8 host; CPU ready 25%, app chậm. Điều tra: tranh chấp. Cách xử lý: giảm overcommit xuống 2:1, thêm host, theo dõi CPU ready. Kết quả: CPU ready < 5%, app ổn định.

### Trả lời mẫu khi phỏng vấn
Tôi phân biệt HA (restart), vMotion (di chuyển), DRS (cân bằng tự động), FT (song song, RTO ~0). Proxmox/Hyper-V phù hợp tùy ngân sách/kỹ năng. Overcommit tăng mật độ nhưng theo dõi CPU ready và ballooning để tránh tranh chấp. Tôi đặt ngưỡng và alert, không overcommit quá mức.

> Senior tip: Ảo hoá không phải "phân bổ vô hạn". CPU ready và ballooning là hai chỉ số phải theo dõi; overcommit chỉ an toàn khi có monitoring và headroom.
`,
  follow: [
    'Khi nào dùng FT thay vì HA?',
    'CPU ready khác CPU utilization thế nào?',
    'Ballooning có thể gây swap trong guest không?'
  ],
  tags: ['virtualization', 'VMware', 'vSphere', 'HA', 'vMotion', 'DRS', 'Proxmox', 'Hyper-V']
}
,
{
  id: 'sysadmin-033',
  topic: 'sysadmin',
  level: 'mid',
  q: 'Công ty HƯ CẤU có 80 server Linux/Windows, 20 switch mạng, 5 host VMware và vài ứng dụng Java. Bạn được giao xây dựng giám sát hạ tầng. Cần giám sát những gì (CPU/RAM/disk/mạng, service, chứng chỉ TLS, job backup, phần cứng)? So sánh Zabbix và Prometheus, giải thích SNMP, agent và agentless, dashboard cho từng đối tượng người xem. Trình bày cách triển khai thực tế.',
  a: `**Tóm tắt:** Giám sát hạ tầng là thu thập số liệu sức khỏe của mọi thành phần (máy chủ, mạng, ảo hoá, dịch vụ, chứng chỉ, backup, phần cứng), lưu thành chuỗi thời gian để vẽ biểu đồ và đặt cảnh báo. Cần đo cả tài nguyên (CPU/RAM/disk/mạng), tình trạng dịch vụ (cổng, health check), thứ dễ bị quên (hạn chứng chỉ, job backup, nhiệt độ/nguồn/RAID), và phần ứng dụng (độ trễ, tỷ lệ lỗi). Zabbix mạnh về agent, SNMP thiết bị mạng, khám phá tự động và Windows; Prometheus mạnh về thu thập dạng pull, PromQL linh hoạt, hệ sinh thái cloud-native. SNMP là giao thức đọc thông số thiết bị mạng; agent là phần mềm cài trên máy đo từ bên trong; agentless là đo từ ngoài qua SSH/WMI/SNMP/API. Dashboard phải tách theo người xem: on-call nhìn 10 chỉ số quyết định, quản trị nhìn xu hướng dung lượng và độ sẵn sàng. Triển khai theo giai đoạn: chọn nền tảng, cài agent/exporter, đặt ngưỡng có thời gian duy trì, rồi mới bật cảnh báo.

### Hiểu nhanh
Hãy tưởng tượng giám sát hạ tầng như lắp camera và đồng hồ đo trong một tòa nhà. Camera ở phòng máy cho biết máy còn chạy không; đồng hồ điện/nước cho biết mức tiêu thụ; cảm biến báo khói cho biết nguy hiểm sắp tới; và một người trực tổng đài chỉ gọi khi có chuyện thật. Nếu lắp 5.000 cảm biến mà ngày nào cũng báo chuông báo động giả, người trực sẽ tắt chuông và bỏ qua cả vụ cháy thật. Vì vậy có ba lớp: thu thập số liệu, hiển thị cho người xem, và cảnh báo có chọn lọc.

### Thuật ngữ (giải thích từ gốc)
- **Metric (chỉ số)**: một con số đo tại một thời điểm, ví dụ {{node_cpu_seconds_total}}, gắn kèm nhãn (host, job, device). Tập hợp các điểm metric theo thời gian gọi là **time series** (chuỗi thời gian), như dãy số đo nhiệt độ mỗi 15 giây.
- **Exporter**: chương trình nhỏ dịch thông số của hệ điều hành/dịch vụ sang định dạng Prometheus đọc được, ví dụ {{node_exporter}} đọc CPU/RAM/disk của Linux và mở trang HTTP nội bộ cổng 9100.
- **Pull và push**: Prometheus chủ động gọi HTTP tới exporter để lấy số liệu (pull); một số hệ thống khác để agent tự gửi lên server (push). Pull giúp biết ngay khi mục tiêu chết vì lần gọi bị lỗi.
- **SNMP (Simple Network Management Protocol)**: giao thức để phần mềm giám sát hỏi thông số của switch/router/firewall/ups/máy in. Mỗi thông số nằm ở một địa chỉ số gọi là **OID**; SNMP còn có **trap** là gói tin thiết bị tự gửi khi có sự kiện (cổng up/down). SNMP v3 có xác thực/mã hoá, còn v1/v2c gửi community string dạng rõ nên không dùng ở mạng nhạy cảm.
- **Agent**: phần mềm cài trên máy chủ (Zabbix agent, Datadog agent…) chạy cùng hệ điều hành, đọc được CPU, RAM, tiến trình, log, ổ đĩa, dịch vụ chi tiết.
- **Agentless**: không cài gì trên máy đích; máy giám sát gọi vào bằng SNMP, SSH, WinRM/WMI, IPMI/Redfish hoặc HTTPS API. Tiện khi không được cài phần mềm hoặc với thiết bị đóng.
- **ICMP check**: chỉ ping xem máy có trả lời không, rất hời hợt — app có thể treo trong khi máy vẫn ping được.
- **Synthetic check**: giả làm người dùng gọi đúng URL/đăng nhập thử để đo trải nghiệm thật từ bên ngoài.

### Giám sát cái gì và vì sao
| Lớp | Chỉ số chính | Lý do và ví dụ ngưỡng |
|---|---|---|
| CPU | mức sử dụng, load average, iowait, steal (VM) | 80% kéo dài 15 phút mới đáng lo; iowait cao báo ổ đĩa chậm; steal cao báo host ảo hoá thiếu CPU |
| RAM | dung lượng trống thật (available), swap in/out, OOM | Linux dùng RAM trống làm cache nên chỉ nhìn "free" là sai; swap tăng liên tục hoặc available < 10% mới cảnh báo |
| Disk | % dùng, inode, IOPS, await, %util, SMART/RAID | Đầy ổ là sự cố kinh điển; inode cạn làm ghi file thất bại dù còn dung lượng; await cao báo đĩa nghẽn |
| Mạng | lưu lượng, lỗi/drop trên interface, độ trễ, mất gói, trạng thái cổng | Cổng switch bị down, CRC error tăng, đường truyền ISP bão hoà |
| Dịch vụ | systemd unit active, cổng đang nghe, health endpoint, tiến trình | Máy còn sống nhưng Tomcat đã chết; kiểm tra cả tầng ứng dụng chứ không chỉ ping |
| Ứng dụng | request/giây, tỷ lệ lỗi 5xx, độ trễ p95/p99, hàng đợi | Biết dịch vụ chậm hay lỗi trước khi người dùng gọi |
| Chứng chỉ TLS | số ngày còn lại, chuỗi tin cậy, tên host khớp | Chứng chỉ hết hạn làm HTTPS đỏ toàn bộ — phải cảnh báo trước 30/14/7 ngày |
| Backup | lần chạy cuối thành công, thời lượng, kích thước bản sao | Không có cảnh báo thì đến lúc cần khôi phục mới biết backup đã hỏng từ 3 tuần |
| Phần cứng | nguồn, quạt, nhiệt độ, pin RAID, IPMI/Redfish, ổ SMART | Ổ đã hỏng nhưng RAID còn chạy; quạt chết dẫn tới quá nhiệt |
| Hạ tầng chung | AD replication, DNS, NTP lệch giờ, HA/VRRP, dung lượng datastore, VMware CPU ready | Lỗi đồng bộ giờ làm hỏng Kerberos; datastore đầy làm VM không ghi được |

### Agent, agentless và SNMP (khi nào dùng cái nào)
- **Agent** cho server Linux/Windows và ứng dụng: lấy được chỉ số sâu (từng ổ, từng dịch vụ, tiến trình, event log), nhưng phải cài, quản lý phiên bản, mở cổng/port, và mất agent thì mất số liệu (nên có cảnh báo "không có dữ liệu").
- **Agentless** cho thiết bị mạng, storage, máy in, UPS và hệ thống không cho cài: dùng SNMP (v3 ưu tiên), WMI/WinRM, SSH, API nhà cung cấp, IPMI/Redfish. Hạn chế: chỉ thấy bề mặt thiết bị hỗ trợ, phụ thuộc tài khoản đọc và mạng thông suốt.
- **SNMP** là lựa chọn gần như bắt buộc để giám sát switch/router: Zabbix có sẵn cơ chế hỏi SNMP và nhận trap; Prometheus dùng {{snmp_exporter}} để chuyển OID sang metric. Luôn đặt SNMP v3 (auth+priv), ACL chỉ cho máy giám sát, đổi community mặc định và tắt SNMP ở thiết bị không dùng.

### Zabbix và Prometheus
| Tiêu chí | Zabbix 7 | Prometheus |
|---|---|---|
| Cách thu thập | Agent (chủ động/bị động), SNMP, IPMI, JMX, web check, trapper (push) | Pull HTTP (exporter) là chính; push qua Pushgateway cho job ngắn; một số agent gửi qua remote write |
| Ngôn ngữ truy vấn | Item, trigger expression, macro, item mới phải cấu hình | PromQL rất mạnh, tính toán linh hoạt trên metric |
| Thiết bị mạng/Windows | Rất mạnh: template, discovery, SNMP trap, WMI/agent Windows | Cần exporter hoặc Windows exporter, cấu hình thủ công hơn |
| Lưu trữ | MySQL/PostgreSQL/TimescaleDB, có sẵn housekeeping | TSDB cục bộ, retention theo thời gian/dung lượng, cần lưu dài hạn thì remote write |
| Cảnh báo | Trigger + action + escalation/notification ngay trong sản phẩm | Rule ghi vào Alertmanager, phân nhóm/dedupe/im lặng ở Alertmanager |
| Phù hợp | Doanh nghiệp nhiều thiết bị mạng, ảo hoá truyền thống, cần một hệ thống trọn gói | Môi trường cloud-native, container, Kubernetes, đội quen PromQL/Grafana |
| Độ phức tạp | Cấu hình nhiều bước nhưng trực quan qua web UI | Cấu hình dạng file/YAML, cần kỹ năng code, tích hợp tốt với IaC |

Thực tế nhiều công ty dùng cả hai: Zabbix cho thiết bị mạng, nhà xưởng, máy in, UPS và server legacy; Prometheus + Grafana cho ứng dụng container/Kubernetes. Điều tối kỵ là không có chủ sở hữu và hai hệ thống cảnh báo trùng nhau. Hãy chọn một hệ thống "nguồn cảnh báo chính" cho từng loại đối tượng.

### Kiến trúc và dashboard theo người xem
~~~flow
title: Luong giam sat ha tang co ban
dir: TB
agent[Zabbix Agent / node_exporter] --> mon[Zabbix / Prometheus]
snmp[Switch, UPS, SAN] --> mon
app[Health endpoint ung dung] --> mon
mon --> store[(TSDB / DB)]
store --> dash[Grafana / Zabbix Dashboard]
mon --> alert[Alerting / Alertmanager]
alert --> oncall[On-call dien thoai]
alert --> ticket[He thong ticket]
~~~

- **Dashboard on-call**: một màn hình duy nhất gồm trạng thái dịch vụ, lỗi 5xx, độ trễ, CPU/RAM/disk các máy chính, cảnh báo đang mở. Mục tiêu là trả lời "cái gì đang hỏng, ảnh hưởng ai" trong 30 giây.
- **Dashboard đội hạ tầng**: sức khỏe từng server/VM, dung lượng và tốc độ tăng của các phân vùng, trạng thái backup, chứng chỉ sắp hết hạn, cảnh báo phần cứng.
- **Dashboard mạng**: port up/down, băng thông theo uplink, lỗi CRC, đường ISP chính/phụ.
- **Dashboard quản trị**: tỷ lệ sẵn sàng theo tháng, số sự cố, xu hướng dung lượng 3–6 tháng, rủi ro sắp tới (chứng chỉ, bảo hành, bản vá). Không đưa quá nhiều chi tiết kỹ thuật vào đây.
- **Dashboard ứng dụng/Dev**: request/giây, tỷ lệ lỗi, p95/p99, JVM heap, pool kết nối, hàng đợi — phối hợp với Prometheus/Micrometer.

### Triển khai thực tế theo giai đoạn
1. Làm kiểm kê trước: danh sách server, VM, switch, ứng dụng, chứng chỉ, job backup, người phụ trách. Không có kiểm kê thì sẽ giám sát thiếu và không ai chịu trách nhiệm.
2. Dựng máy chủ giám sát tách khỏi hệ thống production, có backup cấu hình, thời gian đồng bộ NTP và giám sát chính nó bằng một nguồn ngoài.
3. Cài agent/exporter có Ansible: ví dụ kiểm tra nhanh exporter Linux:
~~~bash
systemctl status node_exporter
curl -s http://localhost:9100/metrics | head -20
~~~
Kiểm tra Zabbix agent từ server giám sát:
~~~bash
zabbix_get -s 10.0.10.21 -k agent.ping
zabbix_get -s 10.0.10.21 -k system.cpu.load[all,avg1]
~~~
Kiểm tra SNMP từ máy giám sát:
~~~bash
snmpwalk -v3 -l authPriv -u monitor -a SHA -A 'auth-pass' -x AES -X 'priv-pass' 10.0.10.2 1.3.6.1.2.1.1
~~~
4. Đặt cảnh báo có thời gian duy trì, phân mức và người nhận ngay từ đầu (xem câu cảnh báo không gây nhiễu). Không bật cảnh báo mức "page" cho mọi thứ.
5. Làm dashboard, ghi runbook cho từng loại cảnh báo, rà soát lại mỗi tháng: cảnh báo nào bị bỏ qua, cảnh báo nào hết cần.

### Ví dụ đời thực
HƯ CẤU có 60 server, 18 switch, 4 host VMware. Ban đầu chỉ ping và xem CPU bằng tay. Một sáng thứ Hai, hệ thống bán hàng treo 2 giờ vì ổ {{/var}} trên máy chủ ghi log đầy 100% từ thứ Sáu; không ai biết cho đến khi khách gọi. Sau sự cố, đội triển khai Zabbix cho server + SNMP v3 cho switch, Prometheus + node_exporter cho cụm ứng dụng Java. Bảng điều khiển on-call hiển thị 12 máy chủ, 4 datastore và trạng thái backup. Trong 3 tháng, hệ thống phát hiện trước: 2 phân vùng disk vượt 85% và điền đầy dự kiến trong 6 ngày, 1 nguồn thứ hai của máy chủ bị lỗi qua IPMI, 1 chứng chỉ hết hạn sau 21 ngày. Kết quả đo: số sự cố do đầy ổ/backup hỏng giảm từ 5 lần/quý xuống 0; thời gian phát hiện trung bình từ 90 phút (khách báo) xuống 2 phút (cảnh báo).

### Lỗi hay gặp
1. **Chỉ giám sát máy, không giám sát dịch vụ**. CPU xanh nhưng app Java đã treo; phải có kiểm tra cổng/health endpoint.
2. **Chỉ ping ICMP với thiết bị mạng và server**: ping không nói lên ổ đĩa đầy, service chết hay chứng chỉ hết hạn.
3. **Quên thứ "không phải tài nguyên"**: chứng chỉ, job backup, hạn bảo hành, replica AD, đồng bộ giờ, dung lượng datastore — đây là các nguyên nhân sự cố phổ biến nhất mà dashboard CPU không bao giờ thấy.
4. **Không giám sát agent/nguồn dữ liệu**: agent chết thì biểu đồ phẳng mà không cảnh báo; phải có luật "không có dữ liệu quá 5 phút" (nodata) và giám sát máy giám sát bằng hệ thống bên ngoài.
5. **Cấu hình SNMP v2c community mặc định {{public}}** hoặc dùng chung tài khoản quản trị để monitor: rủi ro bảo mật.
6. **Thu quá nhiều metric không dùng** làm máy chủ giám sát phình, truy vấn chậm, tốn dung lượng; nên chọn chỉ số theo mục đích.
7. **Dashboard cho "mọi người"**: quá nhiều biểu đồ không ai đọc; hãy làm theo vai trò và mục tiêu hành động.

### Trả lời mẫu khi phỏng vấn
Tôi bắt đầu bằng kiểm kê tài sản và phân lớp giám sát: tài nguyên máy chủ (CPU, RAM, disk, inode, mạng, IO), tình trạng dịch vụ qua health check, các rủi ro vận hành như hạn chứng chỉ, backup, phần cứng IPMI/RAID, và chỉ số ứng dụng. Về công cụ, tôi dùng Zabbix khi có nhiều thiết bị mạng, Windows, server legacy vì nó có agent, SNMP trap, khám phá tự động và quản lý cảnh báo trọn gói; dùng Prometheus + Grafana khi hệ thống cloud-native hoặc container vì pull model, PromQL và scale tốt. Thiết bị mạng thường đi qua SNMP v3, server cài agent, còn máy không được cài thì dùng agentless qua SSH/API. Tôi mô tả luôn cách triển khai: dựng máy giám sát tách biệt, cài agent bằng Ansible, đặt cảnh báo có thời gian duy trì và phân người nhận, rồi làm dashboard riêng cho on-call, đội hạ tầng và ban quản trị. Tôi cũng chuẩn bị runbook và rà soát cảnh báo hàng tháng để tránh cảnh báo nhiễu.

> Senior tip: Đừng bắt đầu bằng việc cài công cụ, hãy bắt đầu bằng danh sách "thứ gì hỏng sẽ khiến tôi mất ngủ". Với hạ tầng, ba thứ bị bỏ quên nhiều nhất là chứng chỉ, backup và nhiệt độ/nguồn phần cứng — chúng không hiện trên dashboard CPU nhưng lại gây phần lớn sự cố ngoài giờ. Và hãy giám sát hệ thống giám sát bằng một nguồn ngoài; nếu Prometheus hoặc Zabbix chết mà không ai biết thì mọi biểu đồ xanh đều vô nghĩa.
`,
  follow: [
    'Nếu không có tiền mua Zabbix/Prometheus thì bạn giám sát tối thiểu bằng cách nào?',
    'Làm sao biết máy chủ giám sát (Prometheus/Zabbix server) đang chết?',
    'Vì sao giám sát disk nên theo dõi cả inode và tốc độ tăng?'
  ],
  tags: ['monitoring', 'Zabbix', 'Prometheus', 'SNMP', 'agent', 'agentless', 'dashboard', 'infrastructure']
},
{
  id: 'sysadmin-034',
  topic: 'sysadmin',
  level: 'senior',
  q: 'Hệ giám sát hạ tầng của bạn gửi 150 cảnh báo mỗi tuần, đa số tự hết, trong khi một backup nightly thất bại 3 đêm không ai hay và disk chỉ còn 4 ngày nữa đầy. Bạn thiết kế lại cảnh báo hạ tầng thế nào: ngưỡng kèm thời gian duy trì, dự báo disk đầy theo tốc độ tăng, cảnh báo job backup thất bại/không chạy, heartbeat (dead man\'s switch), phân mức và người nhận?',
  a: `**Tóm tắt:** Cảnh báo hạ tầng tốt phải trả lời được ba câu: có vấn đề thật không, người nào xử lý, và còn bao lâu trước khi thành sự cố. Thay vì cảnh báo mọi giá trị vượt ngưỡng, dùng ngưỡng kèm thời gian duy trì (ví dụ CPU > 90% trong 15 phút), ngưỡng phục hồi thấp hơn để tránh dao động, dự báo dung lượng (disk còn 4 ngày), kiểm tra kết quả backup theo cả mã lỗi lẫn heartbeat, và dead man's switch (báo khi thiếu tín hiệu thay vì chờ tín hiệu lỗi). Phân mức theo mức ảnh hưởng và thời gian khắc phục: P1 gọi điện ngay, P2 tạo ticket trong giờ làm, P3 chỉ hiện dashboard. Mỗi cảnh báo gắn chủ sở hữu, runbook và kênh nhận; lặng trong maintenance window có kiểm soát.

### Hiểu nhanh
Hãy hình dung bạn trực phòng server. Nếu chuông báo mỗi lần nhiệt độ phòng nhích lên 0,1 độ thì sau ba ngày bạn sẽ rút dây chuông. Nhưng nếu có một cảm biến báo "cửa kho đã mở 10 phút" hoặc "máy bơm không gửi tín hiệu 15 phút nay", bạn mới biết có chuyện thật. Cảnh báo hạ tầng cũng vậy: bớt số lượng, tăng chất lượng. Một cảnh báo phải dựa trên triệu chứng ảnh hưởng người dùng hoặc nguy cơ chắc chắn sắp xảy ra, không phải mọi biến động bình thường.

### Thuật ngữ (giải thích từ gốc)
- **Ngưỡng (threshold)**: mức giá trị coi là bất thường, ví dụ disk > 85%.
- **Thời gian duy trì (for / duration)**: giá trị phải vượt ngưỡng liên tục bao lâu mới báo, ví dụ {{for: 10m}}; lọc spike ngắn như GC, job backup, một lần deploy.
- **Hysteresis (ngưỡng phục hồi)**: ngưỡng báo khác ngưỡng hết báo, ví dụ báo khi > 90%, hết báo khi < 85%, tránh bật/tắt liên tục khi giá trị lưng chừng.
- **Dự báo (prediction/forecast)**: dùng độ dốc của chuỗi thời gian để ước thời điểm chạm ngưỡng, ví dụ "còn 4,2 ngày nữa đầy".
- **Dead man's switch (công tắc người chết)**: cơ chế báo động khi không nhận được tín hiệu "tôi vẫn sống" đúng hạn. Trong giám sát, job/agent gửi heartbeat mỗi X phút, thiếu là báo.
- **Heartbeat**: tín hiệu định kỳ từ job hoặc agent; khác với báo lỗi chủ động.
- **Alertmanager**: thành phần của Prometheus nhận cảnh báo, gộp (group), chống trùng (dedupe), im (silence/inhibit) rồi gửi email/Slack/điện thoại.
- **Inhibition**: luật chặn cảnh báo con khi cảnh báo cha đã bật, ví dụ node mất mạng thì không gửi thêm 50 cảnh báo disk/CPU của node đó.
- **Maintenance window**: khoảng thời gian đã biết trước (bảo trì, vá lỗi) được im cảnh báo có thời hạn, không phải tắt vĩnh viễn.
- **P1/P2/P3 (mức độ)**: P1 gây gián đoạn rộng hoặc nguy cơ sắp mất dữ liệu, gọi điện 24/7; P2 ảnh hưởng hẹp hoặc có thể xử lý trong giờ; P3 theo dõi trên dashboard.
- **Runbook**: tài liệu ngắn ghi cách kiểm tra và xử lý cho từng cảnh báo, gắn link ngay trong nội dung cảnh báo.

### Nguyên tắc thiết kế cảnh báo
1. **Cảnh báo vì triệu chứng, không vì mọi chỉ số**: ưu tiên "dịch vụ lỗi", "disk sắp đầy", "backup không chạy", "chứng chỉ hết hạn"; giảm cảnh báo kiểu "CPU > 70%" chỉ để trên dashboard nếu không kèm ảnh hưởng.
2. **Có thời gian duy trì và phục hồi**: đặt duration đủ dài để bỏ qua nhiễu, đủ ngắn để kịp xử lý. Ví dụ CPU > 90% trong 10 phút; memory available < 5% trong 5 phút; load > số vCPU trong 15 phút.
3. **Có ngưỡng phục hồi**: tránh cảnh báo lật qua lại khi CPU dao động 89–91%.
4. **Một cảnh báo = một hành động**: nếu người trực không biết phải làm gì thì đó chưa phải cảnh báo, chỉ là chỉ số.
5. **Mỗi cảnh báo có chủ sở hữu và người nhận cụ thể**: đội Linux, đội mạng, DBA, nhóm ứng dụng; không gửi tất cả vào một hộp thư chung không ai đọc.

### Dự báo disk đầy thay vì báo khi đã đầy
Báo "disk > 85%" là cần nhưng chưa đủ vì một ổ 10 TB tăng 0,1%/ngày có thể còn 2 tháng, còn ổ 200 GB tăng 2%/đêm chỉ còn 7 ngày. Hãy tính **thời gian còn lại** từ tốc độ tăng trong cửa sổ gần đây (ví dụ 6 giờ hoặc 24 giờ) và cảnh báo theo ngày còn lại. Với Prometheus, dùng {{predict_linear}} trên lượng trống; nếu dự báo âm trong 4 ngày thì báo P2, âm trong 24 giờ thì P1. Với Zabbix 7, dùng hàm dự báo/trend (forecast/timeleft) trên item dung lượng ổ hoặc tính tỷ lệ tăng trong 24h. Quy tắc thực tế:
- Disk > 80%: hiển thị vàng trên dashboard, ticket P3.
- Disk > 90% kéo dài 10 phút: P2 trong giờ làm việc.
- Dự báo đầy trong < 72 giờ hoặc disk > 95%: P1 gọi on-call ngay.
- Cảnh báo riêng cho **inode** (nhiều file log nhỏ có thể làm cạn inode khi dung lượng còn 40%) và **tốc độ tăng đột biến** (log burst do lỗi ứng dụng: tăng 20 GB/giờ).

Ví dụ rule Prometheus (đặt trong file rule YAML, nạp bởi Prometheus):
~~~text
groups:
  - name: infra-disk
    rules:
      - alert: DiskWillFillSoon
        expr: predict_linear(node_filesystem_avail_bytes{fstype!~"tmpfs|overlay"}[6h], 4*3600) < 0
        for: 30m
        labels:
          severity: page
        annotations:
          summary: "Disk {{ $labels.instance }} se day trong 4 gio"
          runbook: "https://wiki.hu-cau.local/runbooks/disk-full"
      - alert: DiskSpaceHigh
        expr: (1 - node_filesystem_avail_bytes / node_filesystem_size_bytes) > 0.90
        for: 10m
        labels:
          severity: ticket
~~~
Lưu ý: cảnh báo dự báo nên có thời gian duy trì ({{for: 30m}}) để một đợt ghi log bất thường ngắn không gây báo giả, và luôn hiển thị tên instance/ổ trong nội dung.

### Job backup: xử lý cả "thất bại" lẫn "không chạy"
Có hai kiểu hỏng khác nhau: job chạy và trả mã lỗi, hoặc job **không chạy luôn** (scheduler chết, cron bị xoá, server backup sập) nên không có cảnh báo nào phát ra. Vì vậy cần cả hai lớp:
- **Kết quả chạy**: wrapper sau khi backup phải ghi trạng thái và gửi metric: mã thoát, thời lượng, dung lượng bản sao, thời điểm thành công cuối. Ví dụ sau khi chạy script, ghi timestamp vào file trạng thái và đẩy metric cho hệ giám sát; bất kỳ lỗi nào (exit khác 0, kích thước bản sao giảm bất thường > 30%, thời lượng gấp đôi bình thường) đều tạo cảnh báo P2.
- **Heartbeat/dead man's switch**: sau khi backup thành công, gửi tín hiệu tới một dịch vụ bên ngoài (healthchecks.io, cơ chế Pushgateway + Alertmanager, hoặc một máy giám sát độc lập). Nếu quá 26 giờ không thấy tín hiệu (backup hằng đêm) → cảnh báo P1. Ưu điểm: kể cả server backup chết, cron bị xoá hay mạng của bạn chết, hệ thống ngoài vẫn biết "đã không có tin tốt".
- **Kiểm tra độ hợp lệ của bản sao**: file/volume có tồn tại, kích thước trong khoảng mong đợi, và định kỳ tuần/tháng test restore thật vào môi trường tạm. Backup không test restore là giả định, không phải sự thật.

Ví dụ luật Prometheus cho backup dùng Pushgateway hoặc textfile collector:
~~~text
- alert: BackupNightlyMissed
  expr: time() - backup_last_success_timestamp_seconds > 26 * 3600
  for: 15m
  labels:
    severity: page
  annotations:
    summary: "Backup dem qua chua chay thanh cong (qua 26h)"
- alert: BackupSizeDrop
  expr: backup_size_bytes < 0.7 * avg_over_time(backup_size_bytes[14d])
  for: 5m
  labels:
    severity: ticket
~~~
Trong Zabbix, có thể dùng item trapper nhận timestamp, cảnh báo {{nodata(26h)}} hoặc so sánh {{now() - last(/host/backup.last.success)}}; luôn đặt cảnh báo "nodata" cho agent và cho job.

### Dead man's switch cho toàn hệ thống giám sát
Chính máy giám sát cũng có thể chết. Hãy đặt một kênh ngoài (dịch vụ SaaS nhỏ hoặc máy ở site khác) nhận tín hiệu "vẫn sống" mỗi 5 phút từ Alertmanager/Zabbix. Nếu 15 phút không có tín hiệu, kênh ngoài gọi điện cho on-call. Không bao giờ để một hệ thống tự báo "tôi chết" từ bên trong. Tương tự, agent trên từng server phải có cảnh báo không có dữ liệu > 10 phút.

### Phân mức và người nhận
| Mức | Tiêu chí ví dụ | Kênh | Thời hạn phản hồi |
|---|---|---|---|
| P1 (page) | Dịch vụ chính down, disk dự báo đầy < 24h, backup heartbeat mất, chứng chỉ hết hạn < 3 ngày | Gọi điện + SMS tới on-call đúng đội, tự động leo thang sau 10 phút nếu chưa nhận | Ngay lập tức, 24/7 |
| P2 (ticket) | Disk > 90%, CPU kéo dài, service phụ lỗi, backup thất bại 1 đêm, cert hết hạn < 14 ngày | Ticket + chat đội phụ trách | Trong giờ làm việc |
| P3 (dashboard) | Disk > 80%, chứng chỉ < 30 ngày, lệch thời gian nhỏ, mức sử dụng tăng chậm | Chỉ hiện trên dashboard/báo cáo tuần | Lập kế hoạch |

Ngoài ra: **grouping** gom cảnh báo cùng nguyên nhân (mất 1 switch → 30 server unreachable thành 1 cảnh báo), **inhibition** chặn cảnh báo con, **silence** có thời hạn và lý do cho maintenance window, **routing** theo nhãn đội phụ trách. Mỗi cảnh báo gắn runbook và chủ sở hữu; chỉnh ngưỡng định kỳ dựa trên dữ liệu tuần trước.

### Ví dụ đời thực
HƯ CẤU có 150 cảnh báo/tuần: 90% là CPU/RAM vượt ngưỡng tức thời tự hết sau 2 phút. On-call quen tay mute kênh chat. Một cuối tuần, job backup PostgreSQL trên server bị treo vì hết chỗ trong thư mục tạm; cron chạy nhưng script thoát lỗi, không ai đọc log; 3 đêm liền không có bản sao. Cùng lúc ổ {{/data}} tăng 12 GB/ngày và sẽ đầy sau 4 ngày. Cuối tuần sau, đội viết lại cảnh báo: CPU/RAM chỉ còn trên dashboard; thêm luật duration 10–15 phút; thêm dự báo disk theo 6h trượt về 4 ngày tới; thêm heartbeat từ server backup gửi một dịch vụ ngoài mỗi đêm và cảnh báo quá 26 giờ; thêm metacảnh báo từ chính hệ giám sát. Kết quả sau 8 tuần: cảnh báo/tuần giảm 150 → 18; tỉ lệ cảnh báo có hành động thật tăng từ 10% lên 85%; lần backup lỗi tiếp theo được phát hiện sau 26 giờ 15 phút thay vì 3 ngày; 2 lần disk đầy được phát hiện trước 3–5 ngày và mở rộng LVM trong giờ làm việc, không mất downtime.

### Lỗi hay gặp
1. **Tắt cảnh báo thay vì sửa ngưỡng**: người trực tạo thói quen bỏ qua kênh; khi có sự cố thật cũng không đọc.
2. **Chỉ cảnh báo theo ngưỡng, không dự báo**: disk 70% tuần này, 71% tuần sau, đến 95% mới báo thì không còn thời gian mở rộng an toàn.
3. **Chỉ dựa vào job tự báo lỗi, không có heartbeat**: khi job không chạy hoặc server backup chết thì im lặng tuyệt đối.
4. **Không có inhibition**: mất một switch làm 40 cảnh báo ồ ạt, người trực không thấy cảnh báo gốc.
5. **Maintenance window bằng cách tắt rule vĩnh viễn** rồi quên bật lại; nên đặt silence có thời hạn và ghi lý do.
6. **Cảnh báo không có chủ/không có runbook**: nhận được email CPU 92% lúc 2 giờ sáng mà không biết việc cần làm.
7. **Chu kỳ đánh giá sai**: disk ghi log tăng đều nhưng một đợt deploy bất thường tạo 40 GB trong 1 giờ; cửa sổ dự báo 7 ngày làm dự báo chậm, hãy kết hợp cả tốc độ ngắn hạn và dài hạn.
8. **Cảnh báo khi giá trị trở lại bình thường không rõ ràng**: luôn gửi thông báo resolved để người trực biết không cần kiểm tra lại.

### Trả lời mẫu khi phỏng vấn
Tôi thiết kế lại theo nguyên tắc "ít mà đúng": trước tiên loại các cảnh báo tức thời không có ảnh hưởng khỏi kênh gọi, giữ chúng trên dashboard; sau đó gắn thời gian duy trì (for) và ngưỡng phục hồi cho từng cảnh báo còn lại để lọc nhiễu. Với disk, tôi không chỉ báo phần trăm mà dùng {{predict_linear}} trên lượng trống để cảnh báo khi còn dưới 72 giờ, kèm ngưỡng tuyệt đối 95% và cảnh báo inode. Với backup, tôi làm hai lớp: job gửi trạng thái, mã thoát, kích thước bản sao; và heartbeat gửi dịch vụ bên ngoài, quá 26 giờ không thấy thì cảnh báo P1 — như vậy kể cả cron không chạy hay server chết cũng lộ ra. Tôi phân P1/P2/P3 theo mức ảnh hưởng và thời gian khắc phục, gắn owner, runbook, dùng group/inhibition/silence có thời hạn cho bảo trì. Cuối cùng tôi đặt dead man's switch cho chính hệ giám sát và rà soát cảnh báo mỗi tháng dựa trên tỷ lệ cảnh báo có hành động thật.

> Senior tip: Chỉ số đáng tin nhất không phải số cảnh báo mỗi tuần mà là tỷ lệ cảnh báo dẫn tới hành động thật; hãy đo nó và xem nó là KPI của đội hạ tầng. Hai thứ nên làm đầu tiên khi tiếp nhận hệ thống cũ là đếm xem có heartbeat cho backup không và kiểm tra ổ nào đang tăng nhanh — phần lớn sự cố "không ai biết" nằm ở hai chỗ này.
`,
  follow: [
    'Vì sao ngưỡng phục hồi (hysteresis) giúp giảm số cảnh báo?',
    'Bạn tính tốc độ tăng disk thế nào để dự báo đáng tin mà không bị nhiễu?',
    'Nếu Alertmanager hoặc Zabbix server chết, ai phát hiện và bằng cách nào?'
  ],
  tags: ['monitoring', 'alerting', 'threshold', 'predict_linear', 'backup', 'heartbeat', 'dead mans switch', 'alert fatigue']
},
{
  id: 'sysadmin-035',
  topic: 'sysadmin',
  level: 'senior',
  q: 'Lúc 9 giờ sáng, 30% giao dịch trên cổng thanh toán nội bộ thất bại và tổng đài nhận cuộc gọi từ đại lý. Là người phụ trách hạ tầng vận hành công ty, bạn xử lý sự cố theo ITIL 4 thế nào? Phân biệt incident, problem, service request; cách tính ưu tiên impact × urgency; giao tiếp với người dùng và lãnh đạo ra sao; postmortem thế nào để không đổ lỗi?',
  a: `**Tóm tắt:** Theo ITIL 4, **incident** là dịch vụ bị gián đoạn hoặc suy giảm cần khôi phục nhanh; **problem** là nguyên nhân gốc chưa rõ gây ra một hoặc nhiều incident, cần điều tra để ngăn tái diễn; **service request** là yêu cầu chuẩn của người dùng như cấp tài khoản, cài phần mềm, mở quyền — không phải sự cố. Ưu tiên = impact (ảnh hưởng rộng đến đâu) × urgency (gấp đến đâu), cho ra P1–P4; P1 cần kích hoạt major incident, người chỉ huy, và giao tiếp đều đặn với người dùng/lãnh đạo. Trong incident: khôi phục hoặc workaround trước, điều tra gốc sau; ghi timeline; sau đó làm problem nếu cần. Postmortem blameless (không đổ lỗi) mô tả chuỗi sự kiện, yếu tố góp phần, đưa hành động khắc phục có người chịu trách nhiệm và hạn chót; coi lỗi con người là triệu chứng của quy trình yếu, không phải nguyên nhân cuối cùng.

### Hiểu nhanh
Hãy tưởng tượng một nhà hàng. **Incident** là bếp bốc cháy hoặc phục vụ chậm bất thường — việc đầu tiên là dập chữa cháy hoặc tạm dùng bếp dự phòng để khách có ăn, chưa phải lúc truy xem ai quên tắt lò. **Problem** là sau khi chữa cháy, quản lý điều tra vì sao dây điện bị chập và sửa hệ thống điện để không tái diễn. **Service request** là khách xin thêm ghế trẻ em hay hoá đơn VAT — thủ tục bình thường, không phải sự cố. Ba khái niệm khác mục đích, khác quy trình và khác cả người xử lý.

### Thuật ngữ (giải thích từ gốc)
- **ITIL 4**: bộ thực hành quản lý dịch vụ IT phổ biến, ITIL 4 gọi các hoạt động là "practice", ví dụ incident management, problem management, service desk, change enablement.
- **Incident**: sự kiện làm dịch vụ gián đoạn hoặc giảm chất lượng chưa lên kế hoạch. Mục tiêu: khôi phục dịch vụ càng nhanh càng tốt, kể cả bằng workaround tạm.
- **Major incident**: incident có ảnh hưởng lớn/kéo dài cần quy trình riêng, nhiều đội tham gia, giao tiếp với lãnh đạo và khách hàng. Có người chỉ huy (incident commander) và người phụ trách giao tiếp.
- **Problem**: nguyên nhân gốc (hoặc nguyên nhân chưa biết) của incident; có thể một problem cho nhiều incident cùng gốc. Đôi khi problem record tồn tại trước incident để phòng ngừa.
- **Workaround**: cách tạm né lỗi để dịch vụ chạy lại, không nhất thiết sửa gốc (chuyển sang máy chủ phụ, tắt tính năng gây lỗi, xoay khoá).
- **Service request**: yêu cầu theo danh mục dịch vụ (catalogue) đã biết trước, thường được phê duyệt và thực hiện theo quy trình chuẩn, không phải báo lỗi hệ thống.
- **Impact**: phạm vi và mức độ ảnh hưởng tới nghiệp vụ/người dùng (số người, doanh thu, độ phủ hệ thống).
- **Urgency**: mức độ gấp gáp/phụ thuộc thời gian, ví dụ nghiệp vụ không thể chờ được.
- **Priority**: thứ tự ưu tiên xử lý, thường tính từ impact × urgency; priority quyết định SLA, người huy động, tần suất cập nhật.
- **Escalation**: chuyển cấp. **Functional escalation** chuyển sang đội có chuyên môn sâu hơn; **hierarchical escalation** báo lên quản lý khi P1 kéo dài hoặc cần quyết định chính sách.
- **Postmortem / PIR (Post-Implementation Review)**: họp rút kinh nghiệm sau sự cố; bản không đổ lỗi (blameless) tập trung vào hệ thống và quy trình.

### Phân biệt incident, problem và service request
| Tiêu chí | Incident | Problem | Service request |
|---|---|---|---|
| Định nghĩa | Dịch vụ gián đoạn/suy giảm chưa lên kế hoạch | Nguyên nhân gốc của incident | Yêu cầu chuẩn của người dùng |
| Ví dụ | Cổng thanh toán lỗi 30% giao dịch lúc 9h | Vì sao chứng chỉ trên máy chủ A bị quên gia hạn lặp lại 3 lần? | Cấp tài khoản cho nhân viên mới, mở port tạm cho đối tác |
| Mục tiêu | Khôi phục dịch vụ nhanh | Tìm gốc và ngăn tái diễn | Thực hiện đúng danh mục, đúng quy trình |
| Ai xử lý | Service desk + đội vận hành + on-call chuyên môn | Đội chuyên môn kỹ thuật, product/ứng dụng | Service desk hoặc đội thực hiện theo quy trình |
| Thước đo | MTTR (thời gian khôi phục), số user ảnh hưởng | Số problem đóng, số incident lặp lại giảm | Thời gian xử lý yêu cầu, mức độ hài lòng |
| Cách đóng | Dịch vụ hồi phục và xác nhận | Gốc được xử lý/giảm thiểu, hành động xong | Yêu cầu được thực hiện và user xác nhận |

Chú ý: một sự kiện có thể tạo cả incident và problem record; đừng lẫn "incident không có gốc rõ" = "problem", vì problem có thể được mở độc lập khi phát hiện rủi ro. Cũng có trường hợp service request hỏng (cấp quyền sai do lỗi tự động hoá) sinh ra incident.

### Ước tính ưu tiên: impact × urgency
Mỗi chiều chia 3 mức: Impact cao/trung bình/thấp, Urgency cao/trung bình/thấp. Ma trận 3x3 cho ra P1–P4:
| Impact \\ Urgency | Cao | Trung bình | Thấp |
|---|---|---|---|
| **Cao** | P1 | P1 | P2 |
| **Trung bình** | P1 | P2 | P3 |
| **Thấp** | P2 | P3 | P4 |

Cách xác định:
- **Impact cao**: toàn bộ hoặc phần lớn người dùng/nghiệp vụ chính bị ảnh hưởng, rủi ro tài chính/pháp lý/lộ dữ liệu, nhiều chi nhánh/đại lý không giao dịch được. Trong ví dụ 30% giao dịch lỗi trên cổng thanh toán nội bộ, impact bị ảnh hưởng nhiều nhưng có thể đang là doanh thu trực tiếp → đánh giá cao hoặc trung bình tuỳ phạm vi.
- **Urgency cao**: ảnh hưởng ngay lập tức, không có cách né, ví dụ đang mất giao dịch tiền, sắp hết thời hạn quy định, sự kiện lớn diễn ra trong giờ.
- Urgency thấp: có workaround, người dùng còn cách khác, hoặc chỉ một bộ phận nhỏ chịu ảnh hưởng.

Điều quan trọng: **priority do tổ chức định nghĩa và ghi rõ trong ma trận**, không để mỗi người tự cảm nhận. Khi thiếu dữ liệu, mặc định nâng cao hơn rồi hạ sau khi rõ, để không bỏ sót sự cố nghiêm trọng. SLA theo P: ví dụ P1 phản hồi 15 phút, khôi phục mục tiêu 2 giờ, cập nhật mỗi 30 phút.

### Quy trình xử lý incident theo từng bước
1. **Phát hiện và ghi nhận**: từ monitoring, tổng đài, người dùng, đối tác. Tạo ticket incident ngay với thời điểm phát hiện, mô tả triệu chứng, người báo, số user ảnh hưởng. Không tranh luận nguyên nhân ở bước này.
2. **Phân loại và ưu tiên**: xác định dịch vụ, impact, urgency → P1/P2/P3/P4. Kiểm tra xem có incident tương tự đang mở không (tránh trùng ticket). Nếu P1, kích hoạt quy trình major incident: chỉ định incident commander, người ghi timeline, người giao tiếp.
3. **Huy động đúng người và kênh**: dựng bridge/call riêng cho đội kỹ thuật, kéo đội sở hữu dịch vụ, mạng, DBA, bảo mật nếu cần. Phân functional escalation theo chuyên môn; hierarchical escalation khi cần quản lý quyết định (cho phép failover sang site phụ hoặc tạm tắt tính năng).
4. **Chẩn đoán và khoanh vùng**: kiểm tra thay đổi gần nhất (deploy, sửa firewall, gia hạn cert, patch, thay đổi DNS), xem dashboard, log, trạng thái kết nối. Ưu tiên nghi ngờ thay đổi gần đây.
5. **Khôi phục trước**: nếu có workaround nhanh (rollback bản vừa deploy, chuyển tải sang node khác, restart dịch vụ treo, xoay khoá, mở dung lượng), làm ngay để giảm thiệt hại, đồng thời ghi lại đã làm gì. Không cố "sửa gốc hoàn hảo" trong lúc khách đang mất giao dịch.
6. **Xác nhận hồi phục**: kiểm tra bằng nghiệp vụ thật (giao dịch thử, đăng nhập thử, số liệu error rate về bình thường), không chỉ nhìn biểu đồ xanh. Thông báo resolved cho người dùng và lãnh đạo.
7. **Đóng incident**: ghi nguyên nhân tạm thời, timeline, workaround, thời gian khôi phục; liên kết problem record nếu gốc chưa rõ hoặc cần hành động để không tái diễn. Đóng khi dịch vụ ổn định và thông tin đầy đủ.

### Giao tiếp trong sự cố
Nguyên tắc: nói khi có tin mới, nói đều đặn kể cả khi chưa có tiến triển, thừa nhận điều chưa biết, không hứa ETA nếu chưa chắc. Với P1, cập nhật lần đầu trong 15–30 phút, sau đó mỗi 30 phút hoặc khi có thay đổi lớn; có thể dùng trang status nội bộ, email, kênh chat chung và tin nhắn cho tổng đài.

Mẫu cập nhật ban đầu:
~~~text
[TINH TRANG SU CO - 09:25]
Dich vu: Cong thanh toan noi bo
Anh huong: khoang 30% giao dich truc tuyen bi loi, tu 09:00
Hien tai: Doi van hanh dang kiem tra thay doi gan nhat tren may chu thanh toan.
Da biet: Loi tra ve tu gateway noi bo; mat khong mat ket noi.
Chua biet: Nguyen nhan goc va thoi diem khoi phuc.
Bien phap tam: Dang chuan bi chuyen sang may chu du phong.
Cap nhat tiep theo: 09:55 hoac som hon neu co thay doi.
~~~
Mẫu cập nhật tiếp theo:
~~~text
[TINH TRANG SU CO - 09:55]
Tinh hinh: Da chuyen tai sang node du phong, ty le loi giam tu 30% xuong duoi 1%.
Anh huong con lai: Mot so giao dich dang xu ly co the cham 5-10 phut.
Buoc tiep theo: Theo doi 30 phut, sau do bat dau phan tich nguyen nhan.
Cap nhat tiep theo: 10:30.
~~~

Với lãnh đạo, cần ngắn gọn theo mô hình: chuyện gì, ảnh hưởng nghiệp vụ/khách hàng/tài chính, đang làm gì, cần quyết định gì, khi nào cập nhật lại. Tránh thuật ngữ kỹ thuật sâu và tránh đổ lỗi cá nhân. Với người dùng/tổng đài, cung cấp hướng dẫn tạm (dùng kênh khác, thử lại sau X phút) và mã incident để tra cứu. Luôn có người phụ trách giao tiếp riêng để đội kỹ thuật tập trung sửa.

### Postmortem không đổ lỗi
Mục tiêu là tìm điều kiện hệ thống/quy trình cho phép lỗi xảy ra và cách làm nó khó xảy ra hơn, không phải tìm người để phạt. Cấu trúc bản postmortem (trong vòng 2–5 ngày làm việc sau P1, tổ chức họp 45–60 phút):
1. **Tóm tắt**: chuyện gì, ảnh hưởng bao nhiêu người/bao lâu, thời điểm bắt đầu/kết thúc.
2. **Timeline**: mốc phát hiện, huy động, workaround, khôi phục, thông báo — lấy từ log, giờ chính xác; chỉ ra thời gian phát hiện (detect) và khôi phục (mitigate/recover) tách riêng.
3. **Nguyên nhân và yếu tố góp phần**: dùng "5 Whys" hoặc phân tích nhân quả nhưng dừng ở điều kiện hệ thống, không dừng ở "nhân viên quên". Ví dụ: "quên gia hạn chứng chỉ" → vì không có kiểm kê tự động → vì chứng chỉ nằm trên thiết bị ngoài CMDB → vì quy trình mua sắm không gắn với vận hành. Các yếu tố thường gặp: quy trình kiểm tra thiếu, công cụ không cảnh báo, quyền quá rộng, tài liệu cũ, căng thẳng ca trực.
4. **Điều làm tốt / điều cần cải thiện**: ghi nhận cả điểm sáng để học và giữ động lực.
5. **Hành động**: mỗi hành động có **mô tả cụ thể, người chịu trách nhiệm, hạn chót, ưu tiên**. Chia loại: ngăn chặn (prevent), phát hiện sớm (detect), giảm ảnh hưởng (mitigate), quy trình/tài liệu (process). Ví dụ: "thêm cảnh báo hạn chứng chỉ 30/14/7 ngày — chủ đội hạ tầng — hạn 10/01", "đưa thiết bị cân bằng tải vào CMDB và chuẩn hoá quy trình mua sắm — chủ quản lý hạ tầng — hạn 31/01".
6. **Theo dõi đến cùng**: đưa hành động vào ticket/backlog có người theo dõi; rà lại ở cuộc họp vận hành tháng. Postmortem không có hành động là buổi kể chuyện.

Lưu ý về problem management: khi nhiều incident có cùng gốc, mở problem record và dùng phương pháp như phân tích xu hướng, RCA, xem xét thay đổi. Đóng problem khi xác định được nguyên nhân và có biện pháp ngăn chặn hoặc chấp nhận rủi ro có văn bản.

### Ví dụ đời thực
HƯ CẤU vận hành cổng thanh toán nội bộ cho 12 đại lý. 09:02 monitoring báo tỷ lệ lỗi 5xx tăng từ 0,2% lên 31%; tổng đài nhận 40 cuộc gọi. 09:05 sự cố được ghi nhận P1 do impact cao (toàn bộ đại lý bị ảnh hưởng) và urgency cao (đang trong giờ giao dịch). Incident commander lập bridge, giao một người ghi timeline, một người cập nhật tổng đài/lãnh đạo. 09:12 đội kỹ thuật thấy thay đổi firewall lúc 08:50 đã chặn dải IP của đối tác thanh toán; 09:15 rollback thay đổi, tỷ lệ lỗi về 0,3%; 09:20 xác nhận nghiệp vụ bằng 10 giao dịch thử; 09:25 gửi thông báo khôi phục. Sau sự cố, postmortem chỉ ra: thiếu quy trình thay đổi ngoài giờ ban ngày, firewall rule không có kiểm tra ảnh hưởng, không có cảnh báo khi rule chặn lưu lượng hợp lệ. Hành động: bắt buộc change ticket có kế hoạch rollback, thêm mục kiểm tra lưu lượng ứng dụng trước khi áp dụng, bổ sung cảnh báo riêng cho kết nối thanh toán. Ba tháng sau: số incident do thay đổi firewall giảm từ 3 xuống 0; MTTR P1 giảm từ 47 phút xuống 22 phút nhờ timeline/runbook và phân vai rõ.

### Lỗi hay gặp
1. **Điều tra nguyên nhân gốc trước khi khôi phục dịch vụ**: khách mất giao dịch thêm 30 phút trong lúc đội đọc log. Hãy khôi phục/workaround trước.
2. **Im lặng cho đến khi xử lý xong**: người dùng và lãnh đạo tự đoán, tổng đài bị dồn cuộc gọi, mất niềm tin; hãy cập nhật đều theo nhịp cam kết.
3. **Hứa ETA khi chưa biết nguyên nhân**: trượt ETA làm mất uy tín; dùng "cập nhật tiếp theo lúc X" thay vì "xong lúc Y".
4. **Dùng ticket incident để làm việc khác**: gom nhiều sự cố/yêu cầu vào một ticket, mất thống kê và không có chủ.
5. **Đóng incident mà không mở problem**: sự cố lặp lại mỗi tháng vì không ai điều tra gốc.
6. **Postmortem đổ lỗi**: "do bạn A quên" → lần sau người ta giấu lỗi và không ai dám nhận ca; hãy hỏi vì sao quy trình không bắt được.
7. **Hành động không có chủ và hạn**: postmortem xong để đó, 6 tháng sau vẫn còn nguyên.
8. **Không phân biệt mức ưu tiên**: P1 hay P4 đều làm giống nhau → nguồn lực bị loãng, sự cố lớn chậm được huy động.

### Trả lời mẫu khi phỏng vấn
Khi nhận sự cố, tôi phân biệt ngay đó là incident, problem hay service request. Với incident, tôi đánh giá impact và urgency theo ma trận của công ty để ra mức ưu tiên; nếu ảnh hưởng nghiệp vụ chính như cổng thanh toán lỗi 30%, đó là P1 và tôi kích hoạt quy trình major incident: chọn người chỉ huy, người ghi timeline, người giao tiếp. Tôi ưu tiên khôi phục hoặc workaround trước, ví dụ rollback thay đổi gần nhất hoặc chuyển sang node dự phòng, rồi xác nhận bằng nghiệp vụ thật. Trong lúc đó, tôi cập nhật người dùng và lãnh đạo theo nhịp cam kết: chuyện gì, ảnh hưởng bao nhiêu, đang làm gì, khi nào cập nhật tiếp. Khi ổn định, tôi đóng incident, mở problem nếu gốc chưa rõ, và tổ chức postmortem không đổ lỗi tập trung vào timeline, yếu tố góp phần và hành động có chủ, hạn chót; tôi theo dõi hành động đến khi xong và báo cáo xu hướng MTTR, số incident lặp lại.

> Senior tip: Thứ quyết định chất lượng xử lý sự cố không phải kỹ thuật giỏi cỡ nào mà là chuẩn bị trước: ma trận ưu tiên, mẫu thông báo, danh sách người gọi, kênh bridge, quyền truy cập không phụ thuộc một người. Và hãy nhớ: trong sự cố, khôi phục nhanh là thắng; còn gốc rễ chỉ giải quyết sau khi dịch vụ đã trở lại bình thường, nếu không bạn sẽ biến một sự cố 30 phút thành 3 giờ.
`,
  follow: [
    'Khi nào một incident nên nâng thành major incident và ai là người quyết định?',
    'Bạn giao tiếp gì với lãnh đạo cấp cao trong 30 phút đầu của P1?',
    'Làm sao đảm bảo hành động từ postmortem không bị quên?'
  ],
  tags: ['ITIL 4', 'incident management', 'problem management', 'service request', 'priority', 'postmortem', 'communication', 'operations']
},
{
  id: 'sysadmin-036',
  topic: 'sysadmin',
  level: 'senior',
  q: 'Một đồng nghiệp sửa file cấu hình firewall lúc 17 giờ thứ Sáu để "chữa nhanh" rồi về, gây sự cố email sáng thứ Bảy. Bạn là trưởng nhóm hạ tầng, hãy giải thích change management theo ITIL 4: standard/normal/emergency change, CAB, kế hoạch rollback, maintenance window, sự cố do thay đổi không kiểm soát; và cách cân bằng giữa an toàn và tốc độ.',
  a: `**Tóm tắt:** Change enablement (ITIL 4 gọi change enablement, nhiều nơi vẫn gọi change management) là quy trình kiểm soát thay đổi để giảm rủi ro làm hỏng dịch vụ mà không biến việc gì cũng phải họp hàng tuần. Có ba loại: **standard change** đã được pre-approve, quy trình lặp lại rủi ro thấp; **normal change** cần đánh giá rủi ro và được người/cơ quan có thẩm quyền phê duyệt (thường qua CAB); **emergency change** thực hiện gấp để khôi phục sự cố, được duyệt nhanh bởi người có thẩm quyền và bổ sung hồ sơ sau. Mọi thay đổi có rủi ro cần: mô tả, kế hoạch triển khai, kế hoạch kiểm thử, **kế hoạch rollback đã thử**, cửa sổ bảo trì và thông báo, kiểm tra sau triển khai, PIR. Cân bằng: tự động hoá và chuẩn hoá việc rủi ro thấp thành standard, CAB chỉ tập trung vào thay đổi rủi ro cao/không rõ, có đường fast-track cho emergency nhưng phải hậu kiểm.

### Hiểu nhanh
Hãy tưởng tượng một bệnh viện. Tiêm thuốc theo phác đồ thường quy đã được duyệt là việc hằng ngày (standard). Ca mổ phức tạp cần hội chẩn, kế hoạch dự phòng, phòng mổ và ê-kíp sẵn sàng (normal). Cấp cứu người bị sốc cần xử lý ngay, báo bác sĩ lãnh đạo, ghi hồ sơ sau (emergency). Không ai bắt bác sĩ họp hội đồng trước khi sốc điện, nhưng cũng không ai để thực tập sinh tự mổ giữa hành lang mà không ghi chép. Đó chính là change management: kiểm soát theo mức rủi ro, không phải chặn mọi thay đổi.

### Thuật ngữ (giải thích từ gốc)
- **Change (thay đổi)**: thêm/sửa/xoá thành phần cấu hình (server, mạng, ứng dụng, quyền, dữ liệu, quy trình) có thể ảnh hưởng dịch vụ.
- **Change enablement**: thực hành giúp thay đổi được thực hiện an toàn, hiệu quả; trong ITIL 4 đổi tên từ "change management" để nhấn mạnh việc tạo điều kiện thay đổi, không chỉ kiểm soát.
- **Standard change**: loại thay đổi đã biết trước, rủi ro thấp, lặp lại, có quy trình chuẩn và được pre-approve (phê duyệt trước một lần). Ví dụ cấp tài khoản theo mẫu, gia hạn chứng chỉ tự động qua ACME đã kiểm thử, thêm user vào nhóm chuẩn theo ticket, vá bảo mật qua pipeline tự động trên nhóm máy test.
- **Normal change**: thay đổi không nằm trong catalogue standard, phải đánh giá rủi ro và được phê duyệt bởi change authority (có thể là CAB hoặc người/đội được uỷ quyền tuỳ mức rủi ro).
- **Emergency change**: thay đổi cần làm ngay để khôi phục dịch vụ, giảm tổn thất bảo mật hoặc sửa sự cố P1; được duyệt nhanh (thường bởi change manager/emergency CAB hoặc người trực có thẩm quyền) và hoàn tất hồ sơ/PIR sau.
- **CAB (Change Advisory Board)**: hội đồng gồm đại diện các đội (vận hành, ứng dụng, mạng, bảo mật, nghiệp vụ) rà soát thay đổi rủi ro cao/trung bình, sắp lịch tránh xung đột, đánh giá tác động và phương án rollback. ITIL 4 nhấn mạnh CAB/change authority nên tập trung vào quyết định giá trị và rủi ro, tránh biến thành "hội đồng đóng dấu".
- **Change calendar (lịch thay đổi)**: bảng các thay đổi đã lên lịch theo hệ thống/thời gian, để tránh nhiều thay đổi chồng nhau và tránh giai đoạn nhạy cảm (cuối năm, cao điểm, sự kiện lớn).
- **Rollback / backout plan**: cách đưa hệ thống về trạng thái trước thay đổi khi có lỗi, gồm lệnh/cấu hình cụ thể, thời gian thực hiện, người thực hiện, điều kiện kích hoạt ("nếu health check lỗi sau 10 phút thì rollback").
- **Maintenance window**: khoảng thời gian đã thoả thuận trước để bảo trì, có thông báo cho người dùng, người trực sẵn sàng, kết nối theo dõi, và tiêu chí dừng/rollback.
- **Freeze period**: giai đoạn tạm khoá thay đổi không khẩn cấp (ví dụ Tết, cuối quý tài chính, sự kiện bán hàng lớn) để bảo vệ nghiệp vụ.
- **PIR (Post-Implementation Review)**: đánh giá sau thay đổi, xác nhận kết quả, ghi nhận lỗi/kinh nghiệm, cập nhật runbook/CMDB.

### Ba loại thay đổi và cách kiểm soát
| Loại | Khi nào | Phê duyệt | Chuẩn bị tối thiểu | Ví dụ |
|---|---|---|---|---|
| Standard | Đã biết trước, rủi ro thấp, lặp lại | Pre-approved, không cần CAB từng lần | Quy trình mẫu, kiểm thử, tự động hoá nếu được | Cấp tài khoản theo mẫu; gia hạn cert tự động; vá bảo mật qua pipeline trên nhóm chuẩn |
| Normal | Rủi ro trung bình/cao, chưa có tiền lệ hoặc ảnh hưởng nhiều hệ thống | Change authority/CAB duyệt theo mức rủi ro | Change record đầy đủ: mục đích, rủi ro, kế hoạch triển khai, test, rollback, cửa sổ, thông báo | Nâng cấp firmware switch lõi; đổi rule firewall production; nâng version DB |
| Emergency | Sự cố P1/P2 đang diễn ra, cần sửa ngay hoặc vá lỗ hổng đang bị khai thác | Duyệt nhanh bởi người có thẩm quyền (change manager/EMC/trực ca) | Ghi nhận ngắn: lý do, phạm vi, người làm, rollback; hoàn tất hồ sơ + PIR trong 1–5 ngày | Mở tạm port để khôi phục kết nối; rollback deploy đang gây lỗi; tắt tính năng bị khai thác |

Lưu ý: "emergency" không phải cửa hậu để làm gấp việc đã biết trước. Mỗi emergency change cần lý do rõ ràng và rà soát lại; nếu một loại thay đổi lặp lại nhiều lần dưới dạng emergency thì nên chuẩn hoá nó thành standard hoặc normal có sẵn quy trình.

### Sơ đồ quy trình
~~~flow
title: Change enablement
dir: TB
req[Nhu cau thay doi] --> risk[Rui ro thap on dinh?]
risk --> std[Standard pre-approved]: Co
risk --> norm[Normal change record]: Khong
norm --> review[Danh gia rui ro, rollback]
review --> cab[CAB / change authority]
cab --> sched[Len lich + cua so bao tri]: Duyet
cab --> back[Tra lai bo sung]: Tu choi
sched --> impl[Trien khai theo ke hoach]
impl --> verify[Kiem tra + PIR]
inc[Su co P1 dang xay ra] --> emer[Emergency change]
emer --> impl
~~~

### Hồ sơ thay đổi (change record) tối thiểu
1. **Mục đích và lợi ích**: vì sao làm, ticket liên quan, ai yêu cầu.
2. **Phạm vi**: hệ thống, máy chủ, thiết bị, ứng dụng, khách hàng bị ảnh hưởng; có điều kiện tiên quyết nào.
3. **Rủi ro và tác động**: nếu lỗi thì ai bị ảnh hưởng, mức độ, thời điểm nhạy cảm cần tránh; phụ thuộc ngoài (đối tác, ISP, nhà cung cấp).
4. **Kế hoạch triển khai chi tiết**: từng bước, lệnh/cấu hình, ai thực hiện, ai kiểm chứng (four-eyes nếu rủi ro cao).
5. **Kế hoạch kiểm thử trước/sau**: đã thử ở môi trường nào, test case nào, bằng cách nào xác nhận thành công (verification checklist).
6. **Kế hoạch rollback đã được thử**: cách quay lại, thời gian ước tính, dữ liệu có bị thay đổi không thể đảo ngược không (ví dụ migration dữ liệu cần kế hoạch rollback dữ liệu riêng), ngưỡng abort.
7. **Cửa sổ và thông báo**: thời gian bắt đầu/kết thúc dự kiến, thông báo cho ai (user, tổng đài, đối tác), kênh liên lạc khi có vấn đề.
8. **Kết quả và PIR**: thực tế mất bao lâu, có sự cố phát sinh không, bài học và cập nhật tài liệu/CMDB.

### Rollback: chuẩn bị trước, không ứng biến giữa đêm
Nguyên tắc: nếu không có rollback khả thi và đã thử thì thay đổi rủi ro cao chưa sẵn sàng. Ví dụ:
- Trước khi sửa firewall: xuất cấu hình hiện tại, lưu bản có timestamp ở nơi an toàn, biết lệnh nạp lại và kiểm tra rule; ghi rõ "nếu sau 10 phút không có kết nối từ đối tác thì rollback".
- Trước khi nâng cấp firmware thiết bị: kiểm tra model dự phòng/đường lui, có console out-of-band (không phụ thuộc chính mạng đang sửa), ghi lại cấu hình.
- Với ứng dụng: dùng image tag cố định, giữ bản cũ, rollback bằng deploy bản trước; với schema DB cần thiết kế tương thích lùi (expand-contract) thay vì "rollback DB" mạo hiểm.
- Rollback không phải lúc nào cũng khả thi: thay đổi dữ liệu đã gửi đi, email đã gửi, chứng từ đã phát hành, hoặc migration đã xoá dữ liệu. Với các thay đổi "point of no return", cần backup/point-in-time trước, giám sát chặt, và quyết định theo từng bước nhỏ (canary) thay vì một lần.

### Maintenance window và thông báo
Chọn khung giờ ít ảnh hưởng (đêm/thấp điểm), nhưng đừng vì thế mà bỏ kiểm tra: đội ứng dụng/DBA/mạng sẵn sàng, có kênh bridge, kết nối dự phòng ngoài đường đang sửa, và người có quyền quyết định rollback. Trước window: thông báo trước 24–72 giờ với nội dung thời gian, hệ thống ảnh hưởng, mức gián đoạn dự kiến, số hotline. Trong window: checklist bắt đầu, theo dõi dashboard, kiểm tra nghiệp vụ, ghi giờ từng bước. Kết thúc: thông báo hoàn tất, xác nhận hệ thống bình thường, cập nhật ticket/CMDB. Nếu vượt thời gian hoặc gặp lỗi ngoài dự kiến: quyết định theo tiêu chí đã đặt (tiếp tục có kiểm soát hay rollback), không tự ý kéo dài im lặng.

### Cân bằng giữa an toàn và tốc độ
Không có change management thì hỗn loạn; change management nặng hình thức thì dev bí mật làm tắt. Cách cân bằng:
- **Phân tầng theo rủi ro**: thay đổi nhỏ, tần suất cao, đã tự động hoá và có rollback nhanh (đổi cấu hình app qua pipeline, gia hạn cert, thêm rule allowlist đã kiểm thử) đi đường standard. CAB chỉ xem thay đổi rủi ro cao/ảnh hưởng nhiều hệ thống.
- **Tự động hoá kiểm tra và triển khai**: pipeline có test, policy check, approval theo môi trường; change record tự sinh từ merge request, đính kèm diff và lịch sử.
- **Cửa sổ thay đổi nhỏ và thường xuyên**: nhiều thay đổi nhỏ có rollback dễ hơn một lần đại tu lớn.
- **Fast-track cho emergency**: rõ ai được duyệt, giới hạn thời gian, bắt buộc PIR sau; theo dõi số emergency change như chỉ số sức khoẻ quy trình.
- **Đo lường**: tỷ lệ thay đổi thành công, số incident do thay đổi, thời gian thực hiện, số emergency change, lead time. Nếu CAB thành nút cổ chai, giảm phạm vi họp hoặc uỷ quyền theo nhóm.
- **Văn hoá**: khuyến khích khai báo thay đổi và học từ lỗi; nếu phạt người khai báo trung thực, mọi người sẽ làm chui và rủi ro còn tăng.

### Ví dụ đời thực
HƯ CẤU có 120 server và một cổng email nội bộ. Tối thứ Sáu 17:10, một kỹ sư sửa rule firewall trên thiết bị biên để "mở tạm cho đối tác test", không tạo change ticket, không lưu cấu hình cũ, không thông báo. Rule mới chặn nhầm dải IP của máy chủ email relay. Sáng thứ Bảy, nhân viên không nhận được email từ bên ngoài; phải đến 09:30 tổng đài mới nhận báo, mất 2,5 giờ tìm ra vì không ai biết có thay đổi gì. Sau sự cố, nhóm hạ tầng triển khai: bắt buộc mọi thay đổi firewall/network phải có change ticket với cấu hình trước/sau và rollback; cửa sổ thay đổi mạng ban ngày phải có người kiểm chứng, ngoài giờ chỉ cho emergency có phê duyệt của trưởng ca; lưu cấu hình tự động trước mỗi thay đổi; thêm cảnh báo kết nối email relay. Họ cũng đưa 6 loại thay đổi lặp lại rủi ro thấp thành standard để giảm tải CAB. Kết quả sau 6 tháng: số incident do thay đổi không kiểm soát giảm từ 4 xuống 0; thời gian CAB trung bình từ 40 phút xuống 15 phút; thay đổi standard chiếm 60% tổng số, thời gian triển khai trung bình giảm 25% nhờ pipeline; số emergency change còn 2/tháng và đều có PIR.

### Lỗi hay gặp
1. **Lạm dụng "emergency"** cho việc đáng lẽ làm theo kế hoạch; theo dõi tỷ lệ và bắt PIR để chặn lạm dụng.
2. **CAB duyệt hình thức không đọc kỹ rollback**: cần checklist và câu hỏi bắt buộc ("nếu 10 phút sau test thất bại thì làm gì, ai quyết?").
3. **Không có rollback hoặc rollback chưa từng thử**: đến lúc lỗi mới phát hiện file backup cấu hình cũng lỗi.
4. **Thay đổi giờ cao điểm/cuối tuần không có người sẵn sàng**: rủi ro tăng khi người sửa đã về.
5. **Không thông báo cho người dùng/tổng đài/đối tác**: sự cố xảy ra nhưng thông tin không tới nơi cần biết.
6. **Làm ngoài quy trình rồi giấu**: cần văn hoá học từ lỗi và công cụ dễ dùng (tạo change ticket mất 2 phút) thay vì chỉ trách phạt.
7. **Quên cập nhật CMDB/tài liệu**: thay đổi xong nhưng tài liệu cũ, người sau lại làm sai.
8. **Gộp nhiều thay đổi rủi ro lớn vào một cửa sổ**: nếu lỗi không biết do thay đổi nào; hãy tách nhỏ và có kiểm tra giữa các bước.
9. **Freeze quá nhiều/quá lâu**: làm đội dev tìm cách lách; hãy freeze có thời hạn và có đường duyệt khẩn cấp.

### Trả lời mẫu khi phỏng vấn
Tôi hiểu change enablement là kiểm soát thay đổi theo rủi ro, không phải chặn mọi thay đổi. Tôi chia ba loại: standard là việc lặp lại, rủi ro thấp, đã được pre-approve và nên tự động hoá; normal cần change record đầy đủ, đánh giá rủi ro, kế hoạch triển khai, test và rollback, rồi được CAB hoặc change authority phê duyệt; emergency chỉ dùng khi sửa sự cố khẩn cấp, được duyệt nhanh nhưng phải hoàn tất hồ sơ và PIR sau. Mỗi thay đổi rủi ro cao phải có cửa sổ bảo trì, thông báo người dùng, người trực và kết nối dự phòng. Rollback phải khả thi, đã thử và có điều kiện kích hoạt rõ ràng; với thay đổi không thể rollback như migration dữ liệu thì phải backup và chia nhỏ có kiểm soát. Tôi cân bằng bằng cách tự động hoá việc rủi ro thấp, chỉ đưa thay đổi rủi ro cao ra CAB, theo dõi chỉ số như tỷ lệ incident do thay đổi và số emergency change, và xây văn hoá khai báo trung thực thay vì phạt người báo lỗi.

> Senior tip: Chỉ số đáng sợ nhất trong vận hành không phải số thay đổi mà là số thay đổi không ai biết. Hãy làm cho việc khai báo thay đổi dễ hơn việc làm chui: form ngắn, tự sinh từ pull request, rollback mẫu có sẵn; và tuyệt đối không để ai một mình sửa hệ thống rủi ro cao vào chiều thứ Sáu không có người đỡ ca.
`,
  follow: [
    'Những thay đổi nào nên đưa vào danh mục standard change?',
    'Khi nào một thay đổi dữ liệu/migration không thể rollback và phải xử lý thế nào?',
    'Làm sao biết CAB đang là nút cổ chai hay làm hình thức?'
  ],
  tags: ['ITIL 4', 'change management', 'change enablement', 'CAB', 'rollback', 'maintenance window', 'change schedule', 'PIR']
},
{
  id: 'sysadmin-037',
  topic: 'sysadmin',
  level: 'senior',
  q: 'Chủ nhật vừa rồi cổng API HTTPS nội bộ ngừng hoạt động 2 giờ vì chứng chỉ TLS hết hạn trên một load balancer ít ai nhớ. Bạn được giao quản lý chứng chỉ và PKI nội bộ: làm sao kiểm kê và giám sát ngày hết hạn, tự động gia hạn bằng ACME, dùng CA nội bộ (AD CS) thế nào, và chọn wildcard hay SAN cho phù hợp?',
  a: `**Tóm tắt:** Chứng chỉ TLS là "chứng minh thư" của máy chủ: trình duyệt/ứng dụng kiểm tra chữ ký của CA tin cậy, tên miền và thời hạn. Chứng chỉ hết hạn là một trong những nguyên nhân downtime phổ biến nhất vì không liên quan CPU/RAM nên giám sát thông thường không thấy. Cách quản lý: **kiểm kê toàn bộ** vị trí chứng chỉ (LB, proxy, ứng dụng, Windows/Linux, thiết bị), **giám sát hạn** từ bên ngoài với cảnh báo 30/14/7 ngày, **tự động gia hạn bằng ACME** (Let's Encrypt/CA nội bộ hỗ trợ ACME) và reload dịch vụ, dùng **AD CS** cho CA nội bộ với auto-enrollment cho máy nội bộ, chọn **SAN** khi cần nhiều tên chính xác và **wildcard** chỉ khi thật cần cho nhiều subdomain một cấp — nhớ wildcard không phủ tên gốc và tên cấp hai. Mục tiêu cuối: không ai phải nhớ gia hạn bằng tay, và có cảnh báo trước nhiều tuần nếu tự động hoá thất bại.

### Hiểu nhanh
Hãy tưởng tượng mỗi máy chủ có một thẻ nhân viên (chứng chỉ) do phòng nhân sự (CA — Certificate Authority) cấp. Khách đến (trình duyệt) chỉ tin thẻ có ảnh đúng người, còn hạn và do phòng nhân sự tin cậy ký. Chứng chỉ hết hạn thì bảo vệ không cho vào, dù máy chủ vẫn sống khỏe. Có hai kiểu phòng nhân sự: công cộng (CA công cộng như Let's Encrypt, DigiCert) cho website bên ngoài, và **CA nội bộ** cho hệ thống nội bộ; máy trong công ty phải được cấu hình tin CA nội bộ, nếu không sẽ báo lỗi tin cậy. Tự gia hạn (ACME) giống đặt lịch tự động làm lại thẻ trước khi hết hạn, thay vì nhớ bằng tay.

### Thuật ngữ (giải thích từ gốc)
- **TLS certificate (chứng chỉ)**: tệp chứa tên miền (Subject/SAN), khoá công khai, thời hạn, số seri, chữ ký của CA. Không chứa khoá riêng; khoá riêng đi kèm và phải giữ bí mật.
- **CA (Certificate Authority)**: đơn vị ký chứng chỉ. **Root CA** là gốc tin cậy nằm trong kho tin cậy của hệ điều hành/trình duyệt; **Intermediate CA** được root ký và ký chứng chỉ lá (leaf) để bảo vệ root. Chuỗi leaf → intermediate → root gọi là **chain**.
- **PKI (Public Key Infrastructure)**: toàn bộ hệ thống quản lý khoá/chứng chỉ: CA, chính sách, quy trình cấp/thu hồi, kho tin cậy, CRL/OCSP.
- **CRL / OCSP**: danh sách/thuộc tính kiểm tra chứng chỉ đã bị thu hồi chưa. CRL là file tải định kỳ; OCSP hỏi trực tuyến. Nếu client không tải được CRL/OCSP có thể từ chối chứng chỉ tuỳ cấu hình.
- **ACME (Automatic Certificate Management Environment)**: giao thức tự động xác minh quyền sở hữu tên miền và cấp/gia hạn chứng chỉ, dùng bởi Let's Encrypt, ZeroSSL, nhiều CA doanh nghiệp và CA nội bộ (ví dụ step-ca).
- **HTTP-01 / DNS-01 / TLS-ALPN-01**: ba cách ACME chứng minh bạn kiểm soát tên miền. HTTP-01 đặt file thử thách dưới đường dẫn HTTP; DNS-01 tạo bản ghi TXT trong DNS (dùng được cho wildcard); TLS-ALPN-01 trả lời trên cổng 443.
- **Wildcard certificate**: chứng chỉ cho {{*.example.com}}, phủ mọi tên con **một cấp** (api.example.com, www.example.com) nhưng không phủ example.com và không phủ a.b.example.com.
- **SAN (Subject Alternative Name)**: trường chứa danh sách tên miền/IP chứng chỉ được phép dùng; ngày nay mọi trình duyệt dùng SAN, không dùng CN cũ nữa. Một chứng chỉ SAN có thể chứa 5, 10, 50 tên.
- **AD CS (Active Directory Certificate Services)**: CA nội bộ của Microsoft Windows Server, tích hợp AD để tự động cấp/gia hạn chứng chỉ cho máy tính/user/thiết bị qua template và GPO auto-enrollment.
- **Certificate template**: mẫu định nghĩa chứng chỉ được cấp (loại, thời hạn, SAN, khoá, ai được enroll, có yêu cầu duyệt không).
- **Auto-enrollment**: cơ chế qua Group Policy/khởi động/định kỳ để máy tự xin và tự gia hạn chứng chỉ trước khi hết hạn.

### Kiểm kê chứng chỉ: bước bị bỏ quên nhất
Sự cố thường xảy ra với chứng chỉ nằm ở chỗ ít người nhớ: load balancer, reverse proxy, thiết bị VPN, máy chủ email, ứng dụng Java đóng gói keystore, VMware/vCenter, thiết bị ngoài, endpoint API của đối tác. Hãy tạo bản kiểm kê gồm:
- Tên miền/SAN, vị trí cụ thể (thiết bị + đường dẫn/file/keystore), chủ sở hữu kỹ thuật và người phê duyệt nghiệp vụ.
- CA cấp, ngày cấp/hết hạn, cách gia hạn (ACME, mua lại, AD CS auto-enroll, thủ công), nơi đặt khoá riêng và quyền truy cập.
- Phụ thuộc: mấy host/URL dùng cert này, có dùng chung file với service nào không, reload service nào sau khi cập nhật.
- Cách phát hiện quên: ngoài file Excel, quét định kỳ các cổng TLS trên toàn bộ dải IP (bằng openssl hoặc công cụ quét) và so với kiểm kê để tìm chứng chỉ "mồ côi".
- Tự động hoá: đưa kiểm kê vào CMDB hoặc IaC để khi tạo mới LB/domain phải khai báo cert.

### Giám sát hạn và kiểm tra từ bên ngoài
Nguyên tắc: **đo từ nơi bên ngoài dịch vụ**, không phụ thuộc chính máy chủ đang dùng chứng chỉ. Nếu chứng chỉ hết hạn làm dịch vụ chết mà monitor chạy chung cụm cũng chết theo thì vô ích. Có ba cách bổ sung nhau:
1. **Synthetic probe**: từ một máy/vị trí ngoài kết nối TLS tới từng tên miền/cổng, đọc ngày hết hạn, kiểm tra tên host khớp và chuỗi tin cậy đủ (không thiếu intermediate). Ví dụ kiểm tra nhanh bằng openssl:
~~~bash
echo | openssl s_client -connect api.hu-cau.local:443 -servername api.hu-cau.local 2>/dev/null | openssl x509 -noout -subject -issuer -dates -ext subjectAltName
~~~
2. **Certificate exporter**: Prometheus {{blackbox_exporter}} (module tcp_connect + probe_tls) hoặc node_exporter textfile/ssl exporter tự đọc cert và xuất số ngày còn lại; Zabbix có item web certificate ({{web.certificate.get}}) hoặc script check chuẩn.
3. **Cảnh báo nhiều mốc**: 30 ngày (ticket/email), 14 ngày (ticket ưu tiên), 7 ngày (page), 3 ngày (page leo thang). Báo cho đúng chủ sở hữu, không chỉ đội hạ tầng. Thêm cảnh báo cho: lỗi chuỗi (thiếu intermediate), tên host không khớp, chứng chỉ gần hết hạn của CA trung gian/root nội bộ, và **renewal thất bại** (job ACME chạy nhưng lỗi).

Ví dụ rule Prometheus cho ngày hết hạn (metric từ blackbox_exporter):
~~~text
- alert: TlsCertExpiringSoon
  expr: (probe_ssl_earliest_cert_expiry - time()) / 86400 < 30
  for: 1h
  labels:
    severity: ticket
  annotations:
    summary: "Chung chi instance het han trong duoi 30 ngay"
- alert: TlsCertExpiringCritical
  expr: (probe_ssl_earliest_cert_expiry - time()) / 86400 < 7
  for: 30m
  labels:
    severity: page
~~~
Và kiểm tra chuỗi riêng (ở tầng nội bộ) để phát hiện intermediate sắp hết hạn hoặc CRL không truy cập được.

### Tự động gia hạn bằng ACME
Cách hoạt động: client ACME (certbot, acme.sh, lego, step) tạo khoá riêng và yêu cầu chứng chỉ; CA gửi thử thách (HTTP-01/DNS-01/TLS-ALPN-01); client hoàn thành thử thách để chứng minh kiểm soát tên miền; CA ký chứng chỉ; client cài đặt và reload dịch vụ. Let's Encrypt cấp cert ~90 ngày và khuyến nghị gia hạn khi còn ~30 ngày, có thể chạy cron/systemd timer 2 lần/ngày. Lưu ý khi triển khai:
- **Chọn thử thách phù hợp**: HTTP-01 cần cổng 80 mở từ Internet tới máy chủ hoặc qua proxy; DNS-01 tạo TXT record qua API DNS (cần token DNS có quyền chỉ định, cẩn thận bảo mật), dùng được cho wildcard và cho domain nội bộ không mở 80. TLS-ALPN-01 cần cổng 443.
- **Reload dịch vụ sau khi renew**: chứng chỉ đã đổi trên đĩa nhưng Nginx/HAProxy/Tomcat vẫn giữ cert cũ trong RAM cho đến khi reload/restart. Dùng deploy-hook của certbot hoặc hook trong acme.sh để {{systemctl reload nginx}} (reload nhẹ, không cắt kết nối) sau khi kiểm tra hợp lệ.
- **Quyền file**: khoá riêng chỉ user dịch vụ/certbot đọc được (ví dụ 600), không để trong thư mục web công khai, không commit git, không email.
- **Kiểm tra trước khi reload**: {{nginx -t}} hoặc kiểm tra cú pháp; nếu lỗi giữ cert cũ và cảnh báo, tránh làm sập dịch vụ.
- **Giới hạn và lỗi thường gặp**: rate limit của CA công cộng (fail nhiều lần sẽ bị chặn tạm), DNS API token hết hạn, firewall đổi, proxy/CDN che thử thách HTTP-01, đồng hồ hệ thống lệch nhiều, tên miền đổi DNS. Vì vậy luôn có **cảnh báo hạn** làm lớp dự phòng: tự động hoá có thể lỗi, còn hạn chót thì không đổi.
- **Môi trường nội bộ (không ra Internet)**: dùng CA nội bộ hỗ trợ ACME (ví dụ step-ca) hoặc AD CS; client vẫn tự động gia hạn nhưng tin CA nội bộ. Đừng dùng chứng chỉ tự ký rải rác không có quản lý.

### CA nội bộ với AD CS
Với công ty dùng Windows/AD, AD CS là lựa chọn phổ biến:
- **Kiến trúc**: Root CA nội bộ (offline hoặc rất hạn chế, bảo vệ chặt, thời hạn dài) → Issuing/Intermediate CA cấp chứng chỉ cho server/user (được cấp phép, có role chuyên biệt). Root CA được phân phối vào Trusted Root Store của máy/thiết bị qua GPO hoặc quản lý cấu hình; Linux có thể dùng {{update-ca-trust}}/update-ca-certificates để tin root nội bộ; Java có truststore riêng (cacerts của JDK hoặc truststore riêng) cần nạp root/intermediate.
- **Template và auto-enrollment**: tạo certificate template cho Web Server/Server Authentication với SAN lấy từ tên DNS của máy (hoặc cấp phát bởi đội hạ tầng), cấu hình thời hạn, ai được enroll (group), auto-enroll qua GPO cho computer/user. Máy tự xin cert lúc join domain/khởi động và tự gia hạn trước khi hết hạn; kiểm tra bằng {{certutil -view}} hoặc lệnh PowerShell:
~~~text
PowerShell (chay tren Windows Server):
Get-ChildItem Cert:\\LocalMachine\\My | Select-Object Subject, NotBefore, NotAfter, Thumbprint
certutil -pulse
~~~
- **Thu hồi và CRL/OCSP**: khi máy hết dùng hoặc khoá lộ, thu hồi cert; cấu hình CDP/AIA trong template trỏ tới URL CRL/OCSP nội bộ mà client với được; kiểm tra CRL còn hiệu lực và không bị chặn. Cert hết hạn bị từ chối tự nhiên; thu hồi cần client kiểm tra được.
- **Bảo vệ**: giới hạn ai có quyền quản trị CA, backup dữ liệu CA và khoá riêng có kiểm soát, không để private key ngoài CA store/HSM; xoay khoá/root hợp lệ cần kế hoạch (không đổi root đột ngột vì thiết bị cũ chưa tin root mới).
- **Giám sát**: hạn của Issuing CA, root, CRL, cert trên từng server; cảnh báo khi máy không nhận auto-enroll (GPO không áp, một số máy bị đổi tên, ngoài domain).

### Wildcard vs SAN
| Tiêu chí | Wildcard {{*.example.com}} | SAN (nhiều tên cụ thể) |
|---|---|---|
| Phủ tên | Mọi tên con một cấp; không phủ example.com, không phủ a.b.example.com | Đúng các tên liệt kê (kể cả tên gốc nếu đưa vào) |
| Tiện lợi | Một cert dùng cho nhiều subdomain, không sửa cert khi thêm subdomain mới một cấp | Thêm tên phải cấp lại/cập nhật cert |
| Rủi ro | Khoá riêng dùng chung nhiều hệ thống; lộ một chỗ là ảnh hưởng tất cả; khó quản lý vòng đời; wildcard không bảo vệ tên cấp hai | Phạm vi hẹp hơn, tách quyền theo dịch vụ; vẫn phải bảo vệ khoá riêng |
| Tự động ACME | Bắt buộc DNS-01 (HTTP-01 không cấp wildcard) | Dùng được HTTP-01 hoặc DNS-01 |
| Khuyến nghị | Khi có nhiều subdomain động một cấp, ví dụ {{*.apps.example.com}} cho nội bộ; hạn chế chia sẻ khoá | Ưu tiên cho danh sách tên cố định, tách cert theo dịch vụ; SAN là chuẩn hiện đại |

Lưu ý kỹ thuật: chứng chỉ wildcard chỉ khớp một nhãn; muốn phủ cả example.com hãy thêm nó vào SAN (ví dụ SAN gồm example.com và *.example.com). Trình duyệt không còn dùng Common Name (CN) để khớp tên mà dùng SAN. Với nhiều môi trường (dev/staging), hãy dùng tên khác nhau và cert riêng, tránh dùng chung wildcard production cho dev.

### Ví dụ đời thực
HƯ CẤU có 14 domain HTTPS: website đối tác, cổng nội bộ, API cho mobile, email gateway, VPN, vCenter. Chứng chỉ API nội bộ hết hạn đêm thứ Bảy vì nó nằm trên một load balancer do nhóm mạng cũ cài từ 2 năm trước, không có trong tài liệu của nhóm ứng dụng. Sáng Chủ nhật, app mobile báo lỗi kết nối; đội mất 2 giờ tìm ra. Sau sự cố, họ quét toàn bộ dải IP và phát hiện 37 chứng chỉ, trong đó 9 chứng chỉ không ai theo dõi, 3 sắp hết hạn trong 20 ngày. Họ làm kiểm kê trên wiki có chủ sở hữu, triển khai blackbox_exporter giám sát từ một VPC khác, cảnh báo 30/14/7 ngày gửi đúng đội, đưa website/API ra Internet sang ACME DNS-01 với certbot + hook reload, các hệ thống nội bộ dùng AD CS với template tự động cấp/gia hạn qua GPO cho 40 server Windows và step-ca ACME cho Linux. Vòng 12 tháng sau: 0 sự cố hết hạn; 31/37 chứng chỉ được gia hạn tự động; 6 chứng chỉ còn lại được đưa vào lịch thủ công có cảnh báo 30 ngày; một lần DNS API token hết hạn làm ACME lỗi nhưng cảnh báo 14 ngày đã phát hiện, xoay token trong ngày, không xảy ra downtime.

### Lỗi hay gặp
1. **Giám sát cert từ chính máy chủ đang dùng cert**: khi cert hết hạn toàn bộ truy cập vào monitor cũng lỗi; hãy probe từ ngoài và tách khỏi cụm dịch vụ.
2. **Chỉ giám sát cert công khai**: quên cert nội bộ, cert trên thiết bị mạng, cert trong keystore Java, cert của CA trung gian và CRL.
3. **Wildcard tưởng phủ tất cả**: không phủ domain gốc và tên cấp hai; nhiều đội dùng chung một wildcard key gây rủi ro lớn.
4. **Renew xong không reload**: cert mới trên đĩa nhưng dịch vụ vẫn trình cert cũ trong bộ nhớ; cấu hình deploy-hook reload.
5. **Tự động hoá không có giám sát**: job renew lỗi âm thầm nhiều tuần; luôn giữ cảnh báo hạn như lưới an toàn và cảnh báo khi job renew thất bại.
6. **Thiếu intermediate trong chuỗi**: cấu hình fullchain đúng thay vì chỉ leaf; một số trình duyệt tự tải intermediate nhưng client nội bộ/Java có thể không.
7. **Java không tin CA nội bộ**: app báo lỗi PKIX path building failed dù máy tin cert; phải nạp root/intermediate vào truststore Java (cacerts) hoặc truststore riêng.
8. **Quên quyền file khoá riêng**: để 644 hoặc nằm trong git; hãy 600, user riêng, audit truy cập.
9. **Đổi root CA nội bộ đột ngột**: thiết bị/app chưa tin root mới sẽ lỗi hàng loạt; có kế hoạch phân phối trước, song song thời gian chuyển đổi.

### Trả lời mẫu khi phỏng vấn
Tôi bắt đầu bằng kiểm kê: liệt kê mọi chứng chỉ, vị trí, chủ sở hữu, CA, ngày hết hạn, cách gia hạn, và quét định kỳ các cổng TLS để tìm cert mồ côi. Sau đó tôi giám sát từ bên ngoài bằng blackbox_exporter hoặc Zabbix web check, cảnh báo ở 30/14/7 ngày, kèm kiểm tra chuỗi và tên host, vì tự động hoá có thể lỗi. Với cert public, tôi dùng ACME qua certbot/acme.sh, ưu tiên DNS-01 cho wildcard hoặc domain không mở cổng 80, có hook kiểm tra rồi reload Nginx/HAProxy; với hệ thống nội bộ, tôi dùng AD CS với root offline, issuing CA, template Web Server và auto-enrollment qua GPO cho Windows, còn Linux thì dùng step-ca ACME hoặc phân phối root nội bộ và tự động gia hạn; nhớ nạp CA vào truststore Java. Về thiết kế, tôi ưu tiên SAN theo tên cụ thể và tách cert theo dịch vụ; wildcard chỉ dùng khi thực sự cần nhiều subdomain một cấp và phải kiểm soát chặt khoá riêng. Cuối cùng tôi có cảnh báo trước và quy trình xử lý khi renew thất bại để không bao giờ có chuyện hết hạn.

> Senior tip: Chứng chỉ hết hạn gần như luôn là lỗi quy trình chứ không phải lỗi kỹ thuật khó: nó nằm ở chỗ không ai biết nó tồn tại. Hãy giám sát từ ngoài với ngưỡng 30 ngày, biến việc gia hạn thành tự động nhưng luôn giữ cảnh báo hạn làm lưới an toàn, và kiểm kê cả những thiết bị "không ai nhớ" như LB, VPN, vCenter — đó là nơi sự cố Chủ nhật hay ẩn náu.
`,
  follow: [
    'Vì sao self-signed certificate không phù hợp cho dịch vụ production nội bộ?',
    'ACME DNS-01 cần quyền gì trên DNS và làm sao hạn chế rủi ro token bị lộ?',
    'Khi nào bạn chọn wildcard thay vì một chứng chỉ SAN cho 10 subdomain?'
  ],
  tags: ['TLS', 'PKI', 'certificate', 'ACME', "Let's Encrypt", 'AD CS', 'wildcard', 'SAN', 'monitoring']
},
{
  id: 'sysadmin-038',
  topic: 'sysadmin',
  level: 'senior',
  q: 'Khách hàng và đối tác nhận được email giả mạo gửi từ domain công ty HƯ CẤU, nhiều mail hợp lệ vào spam. Bạn cần triển khai SPF, DKIM, DMARC như thế nào: giải thích cơ chế, đưa bản ghi DNS mẫu, lộ trình p=none → quarantine → reject, cách đọc báo cáo DMARC và xử lý các lỗi thường gặp?',
  a: `**Tóm tắt:** Email gốc (SMTP) không có cơ chế xác thực người gửi nên kẻ gian dễ giả From thành {{@congty.com}}. Ba lớp bảo vệ: **SPF** liệt kê các máy chủ được phép gửi thay domain (kiểm theo địa chỉ IP trong Envelope From/Return-Path); **DKIM** ký số header/body bằng khoá riêng của domain, máy nhận kiểm bằng khoá công khai trong DNS (selector); **DMARC** nói cho máy nhận biết kết quả SPF/DKIM có **khớp tên miền trong header From** không, và yêu cầu xử lý khi không khớp (p=none/quarantine/reject) kèm địa chỉ nhận báo cáo. Lộ trình an toàn: kiểm kê mọi nguồn gửi, cấu hình SPF + DKIM, bật DMARC p=none có rua để đọc báo cáo 2–4 tuần, sửa nguồn gửi thiếu, rồi nâng quarantine (pct tăng dần) và cuối cùng reject; thêm sp=reject cho subdomain nếu cần.

### Hiểu nhanh
Gửi thư truyền thống giống một phong bì giấy tự viết tên người gửi: bưu tá không có cách nào biết bạn có thật là công ty trong lá thư hay không. SPF là "danh sách bưu tá được công ty uỷ quyền"; DKIM là "con dấu niêm phong có mã, ai sửa thư sẽ bị phát hiện"; DMARC là "thông báo dán cửa: nếu thư ghi tên công ty mà không có danh sách hoặc con dấu hợp lệ thì đừng cho qua, và báo cho phòng an toàn của công ty biết". Cần nhớ: DMARC yêu cầu **khớp với tên miền trong From mà người dùng thấy**, không chỉ máy chủ gửi thực tế.

### Thuật ngữ (giải thích từ gốc)
- **Envelope From / Return-Path (MAIL FROM)**: địa chỉ kỹ thuật dùng trong phiên SMTP và nhận thư trả lại; SPF kiểm cái này. Khác với **Header From** là địa chỉ người dùng thấy trong trình đọc thư.
- **SPF (Sender Policy Framework, RFC 7208)**: bản ghi TXT ở apex domain, ví dụ {{v=spf1 ... -all}}; máy nhận lấy IP kết nối tới tra danh sách để hỏi "IP này có được phép gửi cho domain này không". Có giới hạn **tối đa 10 lần DNS lookup** cho include/redirect/mx/a/ptr và **không** được phép dùng ở subdomain sau khi DMARC bật (domain alignment vẫn cần).
- **DKIM (DomainKeys Identified Mail, RFC 6376)**: thư được ký số bằng khoá riêng; bản ghi DNS {{selector._domainkey.domain}} chứa khoá công khai; máy nhận kiểm chữ ký trên các header được liệt kê và body hash. Ký thành công chứng minh thư không bị sửa và domain có khoá riêng. Có thể xoay selector (selector1, selector2).
- **DMARC (Domain-based Message Authentication, Reporting and Conformance, RFC 7489)**: bản ghi TXT {{_dmarc.domain}} với chính sách p=none/quarantine/reject, xác định **alignment** (khớp domain) giữa SPF/DKIM với From: relaxed (ADKIM=r / ASPF=r, mặc định — cho phép subdomain của domain khoá) hoặc strict (ADKIM=s / ASPF=s), tỷ lệ áp dụng pct, địa chỉ báo cáo tổng hợp rua (aggregate) và báo cáo chi tiết ruf (forensic, ít hỗ trợ).
- **Alignment**: điều kiện "domain trong SPF/Return-Path hoặc domain ký DKIM phải khớp (relaxed) hoặc đúng bằng (strict) domain trong Header From". Ví dụ From {{@example.com}} nhưng Return-Path @sendgrid.net: SPF pass nhưng **không aligned**; nếu DKIM ký với d=example.com thì DKIM aligned pass → DMARC pass. Nhờ vậy DMARC bảo vệ đúng tên người dùng thấy.
- **ARC**: một số dịch vụ chuyển tiếp/mailing list có thể phá SPF/DKIM; ARC ghi lại kết quả xác thực gốc giúp xử lý; nhiều mailing list hiện giữ được DMARC bằng cách ký lại hoặc không đổi phong bì.
- **Báo cáo aggregate (rua)**: file XML được dịch vụ nhận thư tổng hợp theo ngày: IP nguồn, số thư, SPF/DKIM/DMARC pass/fail, alignment, disposition; không có nội dung thư nên tương đối an toàn.
- **Smarthost/relay**: máy chủ trung chuyển thư của công ty hoặc dịch vụ SaaS; mọi ứng dụng nội bộ nên gửi qua relay thay vì tự nói chuyện trực tiếp với MX bên ngoài.

### Ba bản ghi DNS mẫu
Giả sử domain là example.com, nơi gửi thư gồm Microsoft 365 (include spf.protection.outlook.com), một ứng dụng Java gửi qua relay nội bộ IP 203.0.113.10, và dịch vụ marketing dùng SendGrid.
~~~text
; SPF o apex (chi 1 ban ghi TXT v=spf1)
example.com.        IN TXT "v=spf1 ip4:203.0.113.10 include:spf.protection.outlook.com include:sendgrid.net -all"

; DKIM: may chu nhan kiem selector._domainkey.example.com
selector1._domainkey.example.com. IN TXT "v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8A...PUBLIC_KEY_BASE64..."
selector2._domainkey.example.com. IN TXT "v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8A...PUBLIC_KEY_BASE64..."

; DMARC: bat dau o none de thu thap
_dmarc.example.com. IN TXT "v=DMARC1; p=none; rua=mailto:dmarc-reports@example.com; adkim=r; aspf=r; pct=100"

; Sau khi on dinh, nang len reject va ap cho subdomain
_dmarc.example.com. IN TXT "v=DMARC1; p=reject; sp=reject; rua=mailto:dmarc-reports@example.com; adkim=s; aspf=s; pct=100"
~~~
Với Microsoft 365, tên miền thường dùng include {{spf.protection.outlook.com}} trong SPF và hai CNAME DKIM {{selector1._domainkey}}/{{selector2._domainkey}} trỏ tới tenant onmicrosoft; với Google Workspace dùng include {{_spf.google.com}} và khoá DKIM do Google sinh. Không chép máy móc khoá public key của ví dụ này; dùng đúng khoá do nhà cung cấp/dịch vụ sinh ra.

Ví dụ kiểm tra bản ghi bằng dig:
~~~bash
dig +short TXT example.com
dig +short TXT selector1._domainkey.example.com
dig +short TXT _dmarc.example.com
~~~
Kết quả cần chú ý: chỉ **một** bản ghi SPF ở apex (nếu có hai bản v=spf1 sẽ gây permerror), tránh hơn 10 lần lookup DNS (include lồng nhau nhanh chóng vượt giới hạn, gây {{SPF permerror}}), cẩn thận bản ghi TXT khác; bản ghi DMARC phải bắt đầu bằng v=DMARC1.

### Lộ trình triển khai từng bước
1. **Kiểm kê mọi nguồn gửi thư**: đội sales gửi qua SaaS, hệ thống ERP gửi hoá đơn tự động, app Java gửi OTP qua SMTP công ty hay trực tiếp, scanner/máy in gửi mail, alert từ Zabbix/Prometheus, email marketing, đối tác gửi thay. Ghi IP, hostname, nhà cung cấp. Đây là bước quyết định thành công; nếu bỏ sót nguồn gửi, đưa p=reject sớm sẽ làm mất thư hợp lệ.
2. **Cấu hình SPF**: tổng hợp các nguồn hợp lệ vào một bản ghi duy nhất, dùng {{-all}} (hard fail) thay vì {{~all}} (softfail) khi danh sách đã đầy đủ; nếu chưa chắc chắn thời gian đầu có thể dùng {{~all}} nhưng mục tiêu cuối là {{-all}}. Kiểm tra số lookup bằng công cụ SPF (một số nguồn include có thể đếm đến 10); tránh dùng A/MX cho nhiều domain nếu làm tăng lookup.
3. **Cấu hình DKIM**: bật ký trên mail server/relay và SaaS; tạo bản ghi public key; xác nhận thư gửi thật có header {{DKIM-Signature}} với d=example.com và chữ ký verify pass (gửi thử tới Gmail, xem Show original hoặc báo cáo dmarc). Khoá 2048-bit, xoay định kỳ (giữ selector cũ một thời gian trước khi xoá).
4. **DMARC p=none + rua**: đặt {{p=none}} với {{rua=mailto:...}} (có thể thuê dịch vụ phân tích DMARC để dễ đọc). Lưu ý báo cáo gửi về hộp thư đó sẽ tăng dung lượng; dùng alias chuyên dụng. Thêm policy cho các subdomain nếu chúng gửi thư riêng hoặc dùng {{sp=...}} để thừa kế chính sách; nâng dần từ relaxed lên strict khi chắc chắn.
5. **Đọc và xử lý báo cáo 2–4 tuần**: xem nguồn IP nào gửi thư với domain của bạn, kết quả SPF/DKIM/alignment, số thư; tìm nguồn lạ (có thể là đối tác hợp lệ chưa khai báo) và nguồn giả mạo; sửa nguồn hợp lệ chưa aligned (ví dụ app gửi From @example.com nhưng Return-Path @isp: bật DKIM đúng domain hoặc dùng relay).
6. **Nâng quarantine rồi reject**: ví dụ p=quarantine với pct=25 → 50 → 100 trong vài tuần, theo dõi báo cáo và hộp thư bị chặn; khi ổn định chuyển p=reject (nên đặt sp=reject cho subdomain), tiếp tục theo dõi báo cáo để phát hiện nguồn mới bị chặn oan.
7. **Giám sát và bảo trì**: theo dõi báo cáo DMARC định kỳ, kiểm tra SPF lookup, hạn chứng chỉ/dịch vụ gửi, thêm nguồn mới vào SPF/DKIM trước khi bật, bảo vệ DNS (DNSSEC, khoá quyền sửa zone, 2FA cho registrar).

### Đọc báo cáo DMARC
File XML aggregate thường có các phần: bản ghi metadata (domain, địa chỉ nhận rua, thời gian); và danh sách record cho từng IP nguồn: {{source_ip}}, {{count}}, {{disposition}} (none/quarantine/reject), {{dkim}} (domain, result), {{spf}} (domain, scope, result), {{header_from}}. Cách đọc thực tế:
- Lọc theo kết quả của **DMARC pass hay fail** và alignment; xem source_ip nào gửi nhiều thư fail.
- Phân loại nguồn: IP của nhà cung cấp đã biết (Microsoft, Google, SendGrid, IP công ty), hay IP lạ. IP lạ nhiều thư fail From example.com = có người đang giả mạo; p=reject sẽ xử lý.
- Kiểm tra nguồn hợp lệ bị fail: thường do thiếu include SPF, DKIM ký domain khác không aligned, hoặc dịch vụ chuyển tiếp làm hỏng. Sửa bằng cấu hình, không tắt DMARC.
- Theo dõi tỷ lệ pass qua thời gian; báo cáo của chính mình có thể dùng để phát hiện ai đang giả mạo domain (IP nguồn lạ, số lượng lớn) và báo nhà cung cấp/ISP nếu cần.
- Nhiều đơn vị thuê dịch vụ DMARC để tổng hợp biểu đồ, nhưng bạn vẫn cần hiểu XML để đối chiếu.

### Ví dụ đời thực
HƯ CẤU bị đối tác báo nhận email "Cập nhật hoá đơn" gửi từ {{billing@hu-cau.vn}} nhưng link trỏ tới domain lạ. Kiểm tra DNS thấy chưa có SPF, chưa DKIM, chưa DMARC. Đội triển khai phát hiện ngoài Microsoft 365 còn 2 hệ thống gửi thư: app ERP gửi qua IP 203.0.113.10 và dịch vụ marketing gửi qua SendGrid. Thêm SPF gồm 3 nguồn, bật DKIM cho M365 và SendGrid, đặt DMARC p=none rua về dmarc@hu-cau.vn. Sau 2 tuần đọc báo cáo: 85% pass; ngoài các nguồn đã biết còn một IP của nhà cung cấp SMS/email cũ của phòng kế toán gửi hoá đơn 400 thư/ngày nhưng chưa khai báo; và hàng nghìn thư từ IP lạ fail SPF/DKIM ghi From hu-cau.vn. Họ bổ sung nguồn kế toán vào SPF hoặc chuyển sang relay công ty, thêm DKIM; một tuần sau chuyển p=quarantine pct=50 rồi 100, rồi p=reject và sp=reject. Kết quả sau 2 tháng: báo cáo DMARC cho thấy 99,9% thư domain công ty đi qua nguồn hợp lệ được xác thực; nhà cung cấp email đối tác ghi nhận thư giả mạo bị từ chối/quarantine tăng mạnh; số ticket "không nhận được mail" của khách giảm từ 18/tháng xuống 3/tháng.

### Lỗi hay gặp
1. **Bật p=reject khi chưa kiểm kê nguồn gửi**: mất thư hoá đơn, mail ứng dụng, mail scanner; luôn bắt đầu p=none và đọc báo cáo.
2. **SPF vượt 10 lần DNS lookup**: include nhiều dịch vụ hoặc include lồng nhau gây permerror; gộp nguồn, bỏ nguồn không dùng, xem xét đưa về đúng nhà cung cấp.
3. **Có hai bản ghi SPF ở cùng domain**: gây permerror; chỉ một bản duy nhất.
4. **Dùng ~all rồi quên nâng -all**: kẻ giả mạo được gắn nhãn softfail và nhiều máy nhận vẫn cho qua; sau kiểm kê nên dùng -all.
5. **SPF pass nhưng không aligned**: From @example.com, Return-Path @sendgrid.net; DMARC vẫn fail nếu DKIM không ký d=example.com. Phải bật DKIM cho domain hoặc cấu hình gửi đúng.
6. **Bật DMARC mà không có rua**: không có dữ liệu để biết ai gửi thay; luôn thêm rua (và kiểm tra hộp thư nhận báo cáo).
7. **Quên subdomain**: kẻ giả mạo {{@mail.example.com}} nếu subdomain không có SPF/DMARC; đặt sp=reject hoặc bản ghi DMARC cho subdomain.
8. **Quên DKIM khi chuyển nhà cung cấp thư**: mail mới không có chữ ký; mỗi lần đổi nhà cung cấp phải cập nhật SPF/DKIM và theo dõi báo cáo.
9. **Tưởng DMARC chống được mọi email lừa**: nó không chống được display name giả mạo (tên hiển thị "Ngân hàng A" với địa chỉ khác) hay domain trông gần giống; cần kết hợp đào tạo người dùng, lọc spam, và đăng ký bảo vệ tên miền tương tự.
10. **Quên bảo vệ DNS zone**: kẻ tấn công sửa được DNS thì mọi lớp bảo vệ mất tác dụng; dùng MFA, khoá registrar, DNSSEC nếu được, kiểm tra bản ghi định kỳ.

### Trả lời mẫu khi phỏng vấn
Tôi triển khai theo thứ tự SPF, DKIM, rồi DMARC và không nhảy thẳng lên reject. Đầu tiên tôi kiểm kê mọi hệ thống đang gửi thư dưới domain: mail server, Microsoft 365/Google, ERP, marketing, ứng dụng Java gửi OTP, scanner, giám sát, đối tác. Sau đó tôi gộp các nguồn vào một bản ghi SPF với -all, bật ký DKIM và đăng khoá công khai theo selector, kiểm tra thư thật có chữ ký pass. Tiếp theo tôi bật DMARC ở p=none kèm rua để nhận báo cáo tổng hợp trong 2–4 tuần; đọc báo cáo để biết IP nào gửi thay domain, nguồn nào hợp lệ bị fail do chưa aligned, nguồn nào giả mạo. Tôi sửa các nguồn hợp lệ rồi nâng dần p=quarantine pct 25/50/100, sau đó p=reject và sp=reject cho subdomain, vẫn theo dõi báo cáo định kỳ. Tôi cũng nhớ các cạm bẫy: SPF quá 10 lookup hoặc có hai bản ghi, quên DKIM khi đổi nhà cung cấp, DMARC không có rua là mù thông tin, và DMARC không chống được display name giả mạo hay domain giống tên miền.

> Senior tip: Thứ tự đúng là hiểu dữ liệu trước khi siết chính sách: p=none và đọc báo cáo là bước rẻ nhất nhưng nhiều người bỏ qua rồi vội đặt reject làm mất thư hoá đơn. Và hãy nhớ DMARC bảo vệ tên miền của bạn, không bảo vệ khách hàng khỏi display name hoặc tên miền trông giống — luôn kết hợp với lọc spam và truyền thông cho người dùng.
`,
  follow: [
    'Vì sao SPF pass vẫn có thể DMARC fail? Cho ví dụ.',
    'Bạn làm gì khi báo cáo DMARC cho thấy một IP lạ gửi rất nhiều thư với domain của mình?',
    'Vì sao mailing list hoặc chuyển tiếp thư có thể làm hỏng DMARC và ARC giúp gì?'
  ],
  tags: ['email security', 'SPF', 'DKIM', 'DMARC', 'DNS', 'anti-spoofing', 'DMARC reports']
},
{
  id: 'sysadmin-039',
  topic: 'sysadmin',
  level: 'senior',
  q: 'Bạn tiếp nhận hệ thống 120 server Linux và 40 Windows của HƯ CẤU. CISO yêu cầu hardening theo CIS, quét lỗ hổng định kỳ, ưu tiên vá lỗ hổng thế nào (CVSS, CISA KEV), và gom log tập trung/SIEM cơ bản để phát hiện tấn công. Bạn triển khai và vận hành thế nào để không làm sập ứng dụng?',
  a: `**Tóm tắt:** Hardening là giảm bề mặt tấn công và cấu hình an toàn theo chuẩn có kiểm chứng; **CIS Benchmarks** là danh sách khuyến nghị cho từng hệ điều hành/phần mềm, được kiểm bằng công cụ như OpenSCAP/Lynis/CIS-CAT và sửa tự động bằng Ansible sau khi thử ở staging. Quét lỗ hổng (Nessus/OpenVAS) cần **scan có xác thực** (đăng nhập SSH/SMB) để thấy gói thực sự cài, chạy định kỳ và sau khi vá; không chỉ nhìn CVSS mà ưu tiên theo **khả năng bị khai thác thực tế** (CISA KEV, có exploit công khai), mức phơi bày (Internet-facing), tài sản quan trọng và dữ liệu, rồi đặt SLA vá theo mức. Log tập trung (rsyslog/Filebeat/Winlogbeat về SIEM) với NTP thống nhất và vài use case cơ bản (đăng nhập lỗi, tạo quyền admin, xoá log, brute force, lệnh khả nghi) giúp phát hiện tấn công; luôn có người theo dõi, tinh chỉnh để bớt nhiễu và hạn chế quyền truy cập log.

### Hiểu nhanh
Hãy tưởng tượng một ngôi nhà. Hardening là khoá cửa, sửa ổ khoá hỏng, cất đồ nguy hiểm, tắt đèn thừa — làm ngôi nhà khó đột nhập hơn mà vẫn đủ tiện dụng. Quét lỗ hổng là thuê người kiểm tra xem cửa nào còn hở, khoá nào đã cũ; nhưng nếu chỉ sửa mọi thứ trong danh sách mà không xét cái nào nằm ngay mặt tiền đường lớn và đang bị kẻ trộm dùng phổ biến thì có thể làm mệt người mà vẫn bị vào nhà. Log tập trung/SIEM là camera gom về một phòng trực: chỉ có tác dụng nếu có người xem và biết tín hiệu nào đáng báo.

### Thuật ngữ (giải thích từ gốc)
- **Hardening (thắt chặt cấu hình)**: giảm những gì hệ thống cho phép thừa thãi: dịch vụ không dùng, cổng mở, tài khoản/thừa quyền, cấu hình yếu, cập nhật thiếu.
- **CIS Benchmarks**: bộ khuyến nghị cấu hình an toàn của Center for Internet Security cho RHEL/Ubuntu/Windows/Office/DB/cloud, chia Level 1 (cơ bản, ít ảnh hưởng) và Level 2 (chặt hơn); kèm điểm số và justify/exceptions.
- **OpenSCAP / SCAP**: công cụ/khuôn mẫu kiểm tra chuẩn bảo mật; CIS cung cấp nội dung SCAP hoặc dùng công cụ CIS-CAT; **Lynis** kiểm tra Linux theo nhiều chuẩn.
- **Vulnerability (lỗ hổng) / CVE**: một yếu điểm kỹ thuật có mã CVE; **CVSS** là điểm số 0–10 mô tả mức nghiêm trọng chung; **CISA KEV** là danh sách lỗ hổng đã bị khai thác thực tế ngoài đời; **EPSS** là điểm dự đoán xác suất bị khai thác.
- **Authenticated scan và unauthenticated scan**: scan có xác thực đăng nhập vào máy để đọc gói/CVE và cấu hình chính xác; scan không xác thực chỉ thấy bề mặt từ mạng, thiếu nhiều lỗ hổng trong gói.
- **SIEM (Security Information and Event Management)**: hệ thống gom log/event từ nhiều nguồn, chuẩn hoá, tương quan (correlation) theo luật và tạo cảnh báo cho đội bảo mật.
- **WEF/Winlogbeat/Filebeat/Fluent Bit/rsyslog**: các cách chuyển log từ Windows/Linux về kho trung tâm (Windows Event Forwarding, agent, syslog).
- **False positive/false negative**: báo giả (cảnh báo không phải tấn công) và bỏ sót (tấn công không báo); tinh chỉnh để cân bằng.
- **Patch management**: quy trình kiểm kê bản vá, thử nghiệm, triển khai theo nhóm, khởi động lại nếu cần, xác nhận và ngoại lệ có thời hạn.
- **SLSA/SBOM** không thuộc phạm vi câu này nhưng với server thì cần **inventory** gói/phần mềm để biết máy nào có phiên bản nào.

### Hardening theo CIS một cách thực dụng
1. **Lập baseline trước khi sửa**: chụp cấu hình hiện tại (image VM, file cấu hình, danh sách gói, firewall rule, tài khoản), chạy công cụ đánh giá (OpenSCAP/Lynis/CIS-CAT) để có điểm và danh sách fail. Không bao giờ sửa mù.
2. **Chọn mức phù hợp**: áp Level 1 trước cho toàn bộ; Level 2 cho nhóm nhạy cảm (DMZ, DB, jump host) hoặc khi ứng dụng cho phép. Mỗi mục fail phải có quyết định: sửa, hoặc ghi ngoại lệ có lý do, người duyệt, ngày hết hạn.
3. **Thứ tự ưu tiên thực tế**: tắt dịch vụ/gói không dùng (telnet, FTP, rsh, SMBv1, web server nội bộ không cần); tối thiểu tài khoản đặc quyền, khoá tài khoản không dùng, đổi mật khẩu mặc định, SSH key-only tắt root login; bật firewall default deny chỉ mở cổng cần; bật SELinux/AppArmor enforcing (trừ khi có lý do và phải thử); cấu hình logging/auditd, NTP, thời hạn mật khẩu/phiên; vá bảo mật; trên Windows: GPO/LAPS, hạn chế NTLM, SMB signing, Defender, firewall, giải phóng quyền admin cục bộ.
4. **Tự động hoá và kiểm chứng**: viết Ansible role theo baseline, chạy check mode/diff ở staging, áp lên nhóm pilot, đo lại điểm và quan sát ứng dụng (health check, test nghiệp vụ); chỉ sau đó mới mở rộng. Không dùng một script áp tất cả cho 120 máy production trong một đêm.
5. **Rủi ro hay gặp khi hardening quá tay**: tắt dịch vụ mà app phụ thuộc, thay đổi chính sách SSH làm mất truy cập, siết quyền file làm app không ghi được, SELinux chặn cổng/thư mục lạ, password policy làm tài khoản dịch vụ hết hạn, auditd làm đầy đĩa. Luôn có đường lui (console/IPMI, break-glass, snapshot) và monitor tài nguyên log.
6. **Duy trì**: baseline là cấu hình sống, phải kiểm tra lại định kỳ (drift), cập nhật image/container base, và đưa các yêu cầu hardening vào pipeline tạo máy mới thay vì sửa tay từng máy.

### Quét lỗ hổng và ưu tiên vá
- **Công cụ**: Nessus/Tenable (thương mại), OpenVAS/Greenbone (mã nguồn mở), Qualys… Quét từ máy scanner tách biệt; cấu hình credential (SSH user đọc, SMB read-only) để scan xác thực; chỉ cho scanner tới các cổng cần thiết và ghi nhận nguồn quét trong IDS/SIEM để không bị nhầm là tấn công.
- **Lịch và phạm vi**: quét nội bộ hằng tuần cho server, quét bề mặt ngoài Internet hằng tháng hoặc sau thay đổi lớn, quét ngay sau khi có CVE khẩn cấp liên quan (ví dụ web/exchange/vpn), và quét lại để xác nhận đã vá. Luôn có inventory đầy đủ; máy không ai biết (shadow IT) là lỗ hổng lớn nhất.
- **Phân tích kết quả**: xác nhận thật/giả (plugin lỗi thời, gói đã nâng nhưng scan cũ), gộp theo CVE/host, kiểm tra dịch vụ có thực sự lắng nghe/có bị phơi ra Internet không, ứng dụng có dùng thư viện đó không. Không chỉ đếm "200 lỗ hổng".
- **Ưu tiên theo rủi ro thực tế, không chỉ CVSS**: thứ tự gợi ý:
  1. CVE có trong **CISA KEV** hoặc có exploit công khai đang bị dùng, đặc biệt ở dịch vụ hướng Internet → vá khẩn (24–72 giờ).
  2. Critical/High CVSS (≥ 9/7–8.9) trên Internet-facing hoặc dịch vụ trọng yếu (VPN, web, mail, DB) → vá sớm (3–7 ngày cho critical, 2 tuần cho high).
  3. High nội bộ, Medium có thể khai thác → theo lịch (2–4 tuần cho high nội bộ, 30–60 ngày cho medium).
  4. Low hoặc không phơi bày, cần tương tác nhiều/khó khai thác → theo lịch quý hoặc chấp nhận rủi ro có hồ sơ.
  Yếu tố bổ sung: tài sản chứa dữ liệu nhạy cảm/PII/PCI, tầng bảo mật (tier 0/1), có biện pháp bù đắp (WAF, network segment, tắt dịch vụ), EPSS, và quy định tuân thủ. Với chuỗi phụ thuộc, lưu ý bản vá có thể ảnh hưởng ứng dụng — thử ở staging trước.
- **Vòng đời vá**: đánh giá → phê duyệt (có thể theo change standard cho bản vá thường lệ) → triển khai theo nhóm (pilot 5–10%, rồi phần còn lại) → khởi động lại nếu cần → kiểm tra phiên bản/scan lại → ghi nhận ngoại lệ. Với kernel có thể dùng livepatch/kpatch cho thời gian ngắn nhưng vẫn cần cửa sổ reboot. Windows dùng WSUS/Intune hoặc công cụ patch; Linux dùng dnf/unattended-upgrades cho security, kiểm soát phiên bản và kho nội bộ.
- **Ngoại lệ**: nếu ứng dụng không thể vá (vendor chậm, phần mềm legacy), ghi rõ rủi ro, biện pháp bù (cô lập mạng, WAF, tắt tính năng), người duyệt và ngày xem xét lại. Không để ngoại lệ vô thời hạn.

### Log tập trung và SIEM ở mức cơ bản
Mục tiêu tối thiểu: mọi server gửi log/event quan trọng về kho trung tâm, giờ chính xác (NTP), có luật phát hiện vài tình huống tấn công phổ biến, có người nhận và quy trình xử lý.
- **Nguồn và cách gom**: Linux dùng rsyslog/journald đẩy syslog + auditd (execve, sudo) + log ứng dụng; Windows dùng Windows Event Forwarding hoặc agent (Winlogbeat/Filebeat/Splunk agent) cho Security/System/Application, đặc biệt event ID 4625 (logon fail), 4624 (logon success, type 10 remote), 4720/4728 (tạo user/thêm group), 4672 (đặc quyền), 1102 (log bị xoá); thiết bị mạng gửi syslog/flow; ứng dụng web gửi access/error log và audit log. Có thể dùng hệ thống trung gian như Elasticsearch/Loki/Filebeat, hoặc SIEM như Wazuh (miễn phí/mở), Splunk, Microsoft Sentinel, QRadar tuỳ ngân sách.
- **Chuẩn hoá và thời gian**: thống nhất timestamp UTC có múi giờ rõ, đảm bảo NTP; gắn hostname/IP/asset; xử lý log đa dòng (stack trace) đúng cách; che dữ liệu nhạy cảm (không ghi mật khẩu, token). Log phải được bảo vệ: kho log tách quyền, chỉ ghi/đọc hạn chế, không cho admin bị tấn công xoá dễ dàng; retention theo yêu cầu (ví dụ 90 ngày hot + 1 năm archive tuỳ quy định).
- **Vài use case cơ bản nên bật ngay**: brute force SSH/RDP/Web (nhiều login fail từ một IP/user trong thời gian ngắn), đăng nhập thành công từ vị trí/IP bất thường hoặc ngoài giờ (đối với admin), tạo tài khoản đặc quyền/local admin mới, thay đổi/nhóm sudoers hay GPO, xoá/clear log, dịch vụ mới nghe cổng lạ, chạy lệnh khả nghi (PowerShell encoded, wget/curl từ shell của web server), tăng đột biến lưu lượng tới IP lạ, cảnh báo từ antivirus/EDR, thay đổi cấu hình firewall. Với mỗi luật cần ngưỡng, thời gian, loại trừ, mức cảnh báo và playbook (kiểm tra gì, cách ly máy thế nào, liên hệ ai).
- **Vận hành để không thành "đám mây log chết"**: bắt đầu 20–30 use case chất lượng thay vì 500 luật nhiễu; có người/đội trực có chuyên môn bảo mật (SOC hoặc kiêm nhiệm có quy trình) xem alert mỗi ngày; tinh chỉnh false positive mỗi tuần; đặt cảnh báo đủ nghiêm trọng để gọi ngay; lưu bằng chứng và kết nối với incident response. Đo lường: số alert, tỷ lệ true positive, thời gian phát hiện/ứng phó. Nếu chỉ gom log mà không ai đọc thì vừa tốn tiền vừa tạo cảm giác an toàn giả.

### Ví dụ đời thực
HƯ CẤU có 120 Linux, 40 Windows. Ba tháng đầu đội hạ tầng chạy CIS Level 1 trên toàn bộ: điểm trung bình 62/100, nhiều máy còn telnet/SMBv1, SSH cho root login, 30% máy không bật firewall host, 12 máy Windows có local admin dùng chung. Họ sửa theo đợt: nhóm pilot 10 máy, phát hiện 2 ứng dụng nội bộ phụ thuộc SMBv1 và một script dùng telnet → đưa vào ngoại lệ có thời hạn và thay thế; 4 tuần sau điểm CIS trung bình 88/100, không có sự cố do hardening nhờ staging và pilot. Song song, Nessus scan xác thực hằng tuần phát hiện 1 máy web trong DMZ chạy phiên bản Apache có CVE trong CISA KEV; họ vá trong 24 giờ, scan lại xác nhận. Với log, họ gom syslog/auditd Linux và Windows Security event về Wazuh, bật 25 luật; trong tháng đầu có 1 cảnh báo brute force RDP từ Internet vào một máy Windows (chưa có VPN bắt buộc) — họ chặn RDP từ Internet, bật MFA VPN và phát hiện thêm 3 máy cấu hình sai. Sau 6 tháng: CIS trung bình 91%; thời gian vá Critical KEV trung bình 1,5 ngày; 92% cảnh báo SIEM có xử lý/loại trừ, số alert giảm từ 400/ngày xử lý ban đầu xuống 25/ngày sau 6 tuần tinh chỉnh.

### Lỗi hay gặp
1. **Áp CIS ào ạt trên production**: tắt dịch vụ, siết SSH/SELinux làm app chết; luôn pilot, staging, đường lui và ngoại lệ.
2. **Scan không credential**: thấy ít lỗ hổng hơn thực tế; tưởng sạch trong khi gói cũ còn nguyên.
3. **Chỉ nhìn CVSS**: vá điểm 9 không bị khai thác trên máy nội bộ nhưng bỏ qua CVE điểm 7.5 đang bị khai thác hàng loạt ở dịch vụ public.
4. **Không có inventory**: quét không hết máy, thiết bị mới không vào danh sách; shadow IT và VM bị bỏ quên.
5. **Vá xong không kiểm chứng**: gói chưa lên trên tất cả máy hoặc cần restart, scanner vẫn báo CVE nên bị tâm lý "báo giả" — hãy kiểm tra phiên bản và scan lại.
6. **Gom log nhưng không ai đọc**: SIEM không phải giải pháp thay cho con người và quy trình; phải có owner, use case có playbook, rà soát alert.
7. **Không đồng bộ thời gian**: log lệch giờ, không ghép được sự kiện giữa các máy, điều tra sai trình tự.
8. **Ghi log dữ liệu nhạy cảm**: mật khẩu, token, PII vào log; phải lọc/che ngay từ nguồn hoặc pipeline.
9. **Ngoại lệ vô hạn**: "app này không vá được" từ 3 năm trước vẫn còn; đặt ngày hết hạn và buộc rà soát.
10. **Quên hardening phần không phải server**: thiết bị mạng, hypervisor, storage, workstation và tài khoản dịch vụ cũng là bề mặt tấn công.

### Trả lời mẫu khi phỏng vấn
Tôi bắt đầu bằng inventory và baseline: chạy công cụ đánh giá CIS trên cả Linux và Windows để biết điểm và mục nào fail, ưu tiên Level 1 toàn bộ và Level 2 cho tài sản nhạy cảm. Tôi tự động hoá sửa bằng Ansible, thử staging và pilot trước, ghi ngoại lệ có người duyệt và ngày hết hạn; trên Linux tắt dịch vụ thừa, SSH key-only, firewall default deny, SELinux enforcing, auditd; trên Windows dùng GPO, LAPS, hạn chế NTLM/SMBv1, Defender. Với quét lỗ hổng, tôi dùng Nessus/OpenVAS scan xác thực hằng tuần và scan lại sau khi vá; phân loại thật/giả rồi ưu tiên theo CISA KEV và exploit công khai, mức phơi bày Internet, tài sản trọng yếu và dữ liệu; gắn SLA vá theo mức và có quy trình pilot rồi mở rộng. Cuối cùng tôi gom log Linux/Windows về kho trung tâm hoặc SIEM với NTP thống nhất, bật 20–30 use case như brute force, tạo admin, xoá log, PowerShell đáng ngờ, mỗi luật có playbook và có người xem hằng ngày; tôi đo tỷ lệ true positive và tinh chỉnh để không bị ngập cảnh báo.

> Senior tip: Hai câu hỏi luôn hiệu quả khi làm bảo mật vận hành là "máy này có bị với tới từ Internet không?" và "lỗ hổng này đã có người khai thác thật chưa?" — trả lời được hai câu đó sẽ ưu tiên đúng 80% việc vá. Và đừng bán ảo giác an toàn bằng cách mua SIEM rồi không có ai đọc: một handful use case có người trực và playbook còn hơn hàng trăm cảnh báo bị mute.
`,
  follow: [
    'CIS Level 1 và Level 2 khác nhau gì và vì sao không nên áp Level 2 cho mọi máy?',
    'Bạn ưu tiên vá CVE CVSS 9.8 trên máy nội bộ hay CVSS 7.5 đang trong CISA KEV ở server public? Vì sao?',
    'Làm sao chứng minh SIEM hoạt động hiệu quả thay vì chỉ gom log cho có?'
  ],
  tags: ['hardening', 'CIS Benchmark', 'vulnerability', 'Nessus', 'OpenVAS', 'CVSS', 'CISA KEV', 'patch management', 'SIEM', 'logging']
},
{
  id: 'sysadmin-040',
  topic: 'sysadmin',
  level: 'lead',
  q: 'HƯ CẤU là công ty tài chính tầm trung với 12 hệ thống trọng yếu (core, cổng thanh toán, email, file share, ERP, Active Directory...). Ban lãnh đạo yêu cầu lập kế hoạch DR/BCP. Bạn phân loại hệ thống theo mức quan trọng, chọn site dự phòng hot/warm/cold hoặc DR lên cloud, viết runbook, tổ chức diễn tập định kỳ và đo RTO thực tế như thế nào?',
  a: `**Tóm tắt:** **BCP (Business Continuity Plan)** là kế hoạch giúp cả doanh nghiệp tiếp tục hoạt động khi có sự cố (con người, quy trình, nhà cửa, nhà cung cấp, liên lạc); **DR (Disaster Recovery)** là phần kỹ thuật khôi phục hệ thống IT. Làm DR/BCP bắt đầu bằng **BIA (Business Impact Analysis)**: hỏi từng bộ phận quy trình nào quan trọng, chịu được gián đoạn bao lâu (MTPD), từ đó đặt **RTO** (khôi phục trong bao lâu) và **RPO** (mất tối đa bao nhiêu dữ liệu theo thời gian), rồi phân hạng hệ thống (tier 0/1/2/3). Chọn chiến lược theo hạng và ngân sách: backup/restore, pilot light, warm standby, hot standby active-passive, hoặc DR lên cloud; càng RTO/RPO nhỏ càng đắt. Viết **runbook** theo thứ tự phụ thuộc (mạng → định danh/DNS → dữ liệu → ứng dụng → kênh ngoài) với lệnh cụ thể, người quyết định và tiêu chí thành công; diễn tập định kỳ theo mức (tabletop, restore test, failover thành phần, failover toàn bộ), **đo RTO/RPO thực tế** bằng đồng hồ và nghiệp vụ thật, ghi lại khoảng trống và cải tiến. RTO trên giấy không có giá trị nếu chưa từng đo.

### Hiểu nhanh
Hãy tưởng tượng một ngân hàng nhỏ có cửa hàng chính và một kho dự phòng. BCP là toàn bộ kịch bản khi cửa hàng chính cháy: nhân viên làm ở đâu, ai gọi ai, khách được thông báo thế nào, nhà cung cấp thiết bị có giao được không. DR là phần cụ thể hơn: máy chủ, dữ liệu, mạng, sao lưu được dựng lại thế nào, mất bao lâu. Nếu chỉ có bản sao backup đặt cùng tòa nhà thì cháy nhà là mất cả hai; nếu kho dự phòng có đủ máy nhưng không ai biết thứ tự bật và mật khẩu nằm trong máy chủ đã cháy thì kế hoạch cũng vô dụng. Vì vậy DR/BCP là bài toán phụ thuộc, quy trình và diễn tập, không chỉ là mua thêm máy.

### Thuật ngữ (giải thích từ gốc)
- **BCP / DRP**: kế hoạch liên tục kinh doanh / kế hoạch khôi phục sau thảm hoạ. BCP rộng hơn, DR là tập con kỹ thuật.
- **BIA (Business Impact Analysis)**: phỏng vấn nghiệp vụ để xác định quy trình quan trọng, tác động tài chính/pháp lý/uy tín khi gián đoạn theo thời gian (1 giờ, 4 giờ, 1 ngày), phụ thuộc hệ thống/nhà cung cấp.
- **MTPD (Maximum Tolerable Period of Disruption)**: thời gian tối đa nghiệp vụ chịu được trước khi tổn thất không thể chấp nhận; RTO thường phải ngắn hơn MTPD.
- **RTO (Recovery Time Objective)**: mục tiêu thời gian từ khi sự cố xảy ra/tuyên bố DR đến khi dịch vụ hoạt động lại ở mức chấp nhận được.
- **RPO (Recovery Point Objective)**: mục tiêu mất dữ liệu tối đa tính theo thời gian; ví dụ RPO 5 phút nghĩa là bản dữ liệu dự phòng mới nhất không cũ quá 5 phút.
- **MTTR**: thời gian trung bình để khắc phục; trong DR dùng để đo thực tế so với RTO.
- **Hot / warm / cold site**: site dự phòng chạy đầy đủ và sẵn sàng tiếp nhận ngay (hot), có hạ tầng và dữ liệu đồng bộ nhưng ứng dụng chưa chạy hoặc chạy quy mô nhỏ (warm), hoặc chỉ có chỗ đặt/máy để dựng lại từ backup (cold).
- **Pilot light**: dữ liệu được sao chép liên tục sang môi trường dự phòng nhưng chỉ một phần nhỏ hạ tầng/ứng dụng chạy ở mức tối thiểu, khi sự cố thì mở rộng (scale up) lên toàn bộ.
- **Active-passive / active-active**: vùng chính phục vụ, vùng phụ dự phòng (thường ở chế độ standby) hoặc cả hai vùng cùng phục vụ.
- **Failover / failback**: chuyển sang site dự phòng / chuyển ngược lại site chính sau khi đã ổn định và đồng bộ lại.
- **Runbook / playbook**: tài liệu step-by-step ghi lệnh, người thực hiện, thời gian ước tính, tiêu chí kiểm tra thành công và điều kiện dừng; có thể đọc khi hệ thống chính đã chết.
- **DR exercise**: diễn tập DR gồm tabletop (họp bàn trên giấy), restore test, component failover, full failover; phải có biên bản và đo lường.
- **Single point of failure (SPOF)**: thành phần duy nhất mà nếu hỏng thì cả hệ thống dừng: một đường điện, một đường mạng, một DNS, một tài khoản quản trị, một người biết mật khẩu.
- **Immutable/air-gapped backup**: bản sao không sửa/xoá được hoặc cô lập, bảo vệ khỏi ransomware lây lan; DR không thay thế backup vì lỗi logic/dữ liệu hỏng cũng có thể được nhân bản sang DR.

### Phân loại hệ thống theo mức quan trọng
Làm BIA với các bộ phận (tài chính, vận hành, chăm sóc khách hàng, pháp chế) để thống nhất hạng và chỉ tiêu:
| Hạng | Ví dụ hệ thống | Tác động gián đoạn | RTO mục tiêu | RPO mục tiêu | Chiến lược thường dùng |
|---|---|---|---|---|---|
| Tier 0 (sống còn) | Core bank/payment gateway, xác thực/AD-DNS, kênh giao dịch khách hàng | Mất giao dịch ngay, vi phạm quy định, tổn thất tài chính lớn | 15–60 phút | 0–5 phút | Hot standby/active-passive hoặc active-active 2 site; replication đồng bộ/gần đồng bộ; test failover thường xuyên |
| Tier 1 (quan trọng) | Cổng thanh toán/đối soát, email doanh nghiệp, ERP kế toán | Gián đoạn giao dịch, ảnh hưởng trong ngày | 1–4 giờ | 5–30 phút | Warm standby hoặc pilot light, replication bất đồng bộ, tự động hoá dựng lại |
| Tier 2 (hỗ trợ) | File share nội bộ, báo cáo, HR, wiki | Giảm năng suất, có workaround | 8–24 giờ | 1–24 giờ | Backup/restore từ bản sao ở nơi khác, cold site hoặc DR lên cloud cho phần cần thiết |
| Tier 3 (thấp) | Máy test, hệ thống nội bộ ít dùng, lab | Hầu như không ảnh hưởng ngay | 2–5 ngày hoặc bỏ | >24 giờ | Chỉ backup định kỳ, khôi phục khi cần |

Nguyên tắc: mọi hệ thống trong cùng một chuỗi nghiệp vụ phải khớp hạng với nhau. Ví dụ cổng thanh toán Tier 0 nhưng dịch vụ ký số hoặc xác thực OTP là Tier 2 thì cả chuỗi chỉ đạt Tier 2; phải gán lại và đầu tư cho mắt xích yếu. Cũng đừng quên các thành phần dùng chung: Active Directory/DNS, DHCP, NTP, VPN, đường truyền, máy ảo quản lý (vCenter), kho chứng chỉ, hệ thống log và chính đội ngũ. Chúng thường là SPOF nguy hiểm hơn máy chủ ứng dụng.

### Chọn chiến lược: hot/warm/cold hoặc DR lên cloud
| Chiến lược | Cách hoạt động | Chi phí | RTO điển hình | Phù hợp |
|---|---|---|---|---|
| Backup & restore | Sao lưu định kỳ, xa; khi sự cố thì thuê/dựng máy và restore | Thấp nhất | Giờ đến ngày | Tier 2/3 |
| Cold site | Có chỗ đặt máy, điện, mạng nhưng không có server chạy sẵn | Thấp | Ngày | Hệ thống ít quan trọng, số lượng lớn |
| Pilot light | Dữ liệu được replicate liên tục; hạ tầng tối thiểu sẵn sàng, ứng dụng tắt | Trung bình | Giờ | Tier 1, muốn tiết kiệm nhưng dữ liệu đã ở xa |
| Warm standby | Bản sao hạ tầng + ứng dụng chạy quy mô nhỏ, có thể scale lên | Trung bình-cao | 15–60 phút | Tier 1/0 vừa phải |
| Hot standby (active-passive) | Site phụ có đủ hạ tầng + dữ liệu replicate, ứng dụng dừng hoặc chạy chờ; failover bằng thao tác/ tự động | Cao | Phút (5–30) | Tier 0 |
| Active-active | Hai site cùng phục vụ; cần xử lý dữ liệu đồng bộ, split-brain, xung đột | Rất cao, phức tạp | Gần 0 | Tier 0 nếu ngân sách và năng lực cho phép |
| DR lên cloud | Dùng region/cloud khác làm site DR: replica DB/backup/object storage, IaC dựng lại app, DNS chuyển hướng | Biến phí theo mức sẵn sàng | Phút-giờ | Nhiều doanh nghiệp chọn cho Tier 1/2; Tier 0 cần thiết kế kỹ |

Với công ty tầm trung, mô hình thực dụng thường là: Tier 0 và 1 chạy chính ở phòng máy chính (hoặc DC thuê), DR sang một site thứ hai cách xa hoặc lên cloud region khác; Tier 2/3 chỉ backup offsite và dựng lại khi cần. Nếu chọn DR lên cloud, cần: đường kết nối (VPN/Direct Connect), replication dữ liệu (DB, file, image), hạ tầng định nghĩa bằng IaC (Terraform/CloudFormation) để dựng lại nhanh và nhất quán, DNS failover có TTL hợp lý, bản quyền/license, và người biết vận hành cloud. Tránh "cloud DR" chỉ là copy file lên object storage mà không có kế hoạch dựng lại.

Địa điểm DR cũng cần chọn có lý: cách xa về địa lý và khác đường điện/đường mạng, không nằm trong cùng vùng ngập/lũ; nhưng không quá xa nếu cần di chuyển nhân sự hoặc có yêu cầu dữ liệu lưu trong nước (data residency) của ngành tài chính. Kiểm tra ràng buộc pháp lý và hợp đồng với nhà cung cấp.

### Runbook và thứ tự khôi phục
Runbook phải viết sao cho người trực ca đêm có thể làm theo, không phụ thuộc người viết. Mỗi runbook gồm: mục đích, phạm vi, vai trò và người quyết định tuyên bố DR, điều kiện kích hoạt (ví dụ sự cố kéo dài > 1 giờ, mất site, không có dấu hiệu phục hồi theo SLA), các bước đánh số có lệnh cụ thể, thời gian ước tính, điểm kiểm tra thành công, kênh liên lạc, và phần rollback/failback. Thứ tự phụ thuộc thường là:
1. **An toàn con người và đánh giá hiện trường** (nếu sự cố vật lý).
2. **Mạng và kết nối**: đường truyền, router/firewall, VPN, DNS; nếu không có DNS/định tuyến thì không cái gì hoạt động.
3. **Dịch vụ nền**: AD/DNS/DHCP, NTP, chứng chỉ/PKI, xác thực, license server.
4. **Dữ liệu**: khôi phục database từ replica/backup và xác nhận tính nhất quán (kiểm tra số bản ghi, log replay, checksum).
5. **Ứng dụng**: khởi động theo thứ tự phụ thuộc, kiểm tra health check, kết nối DB/queue, cấu hình endpoint.
6. **Kênh ngoài và tích hợp**: cổng thanh toán, SMS/email, đối tác ngân hàng, chứng thư số — nhiều công ty quên bước này vì phải thông báo/đổi IP với đối tác.
7. **Kiểm tra nghiệp vụ thật** (đăng nhập, giao dịch thử, xuất báo cáo) và thông báo cho người dùng/khách hàng/lãnh đạo.
8. **Giám sát ổn định** trước khi kết thúc và ghi biên bản; sau đó lên kế hoạch failback khi site chính được sửa xong.

Ví dụ các bước và lệnh có thể viết dạng tài liệu (placeholder cho tên máy của công ty):
~~~text
RUNBOOK: Khoi phuc Core Payment (Tier 0) - Site DR
1. Tuyen bo DR: DR Coordinator + CTO (theo danh sach goi OFF-LINE)
2. Kiem tra ket noi DR: ping/ping TCP toi DR gateway, xac nhan VPN Site-to-Site UP
3. Bat AD/DNS/DHCP tai site DR (2 DC), kiem tra dns query va Kerberos
4. Promote DB replica tai DR: chay script co san /opt/dr/promote_pg.sh
   - Kiem tra co replica lag truoc khi promote (< 5 phut la dat RPO)
   - Kiem tra role = primary va ket noi ung dung duoc
5. Kiem tra NTP dong bo, chung chi TLS con han, DNS record tro ve DR
6. Khoi dong core payment (systemd/VM) theo thu tu: db-proxy -> api -> worker -> gateway
7. Kiem tra health: curl -s https://core-dr.internal/actuator/health
8. Chay 5 giao dich thu (test account) va doi soat ket qua voi he thong
9. Thong bao den don vi van hanh va ngan hang doi tac neu IP/thong tin thay doi
10. Theo doi 60 phut, ghi lai thoi diem dat RTO thuc te
~~~
Lưu ý: runbook phải lưu ở nơi truy cập được khi site chính đã chết (bản in giấy trong két, wiki đồng bộ offline, USB/điện thoại), kèm danh bạ liên lạc không nằm trong email/AD của site chính (vì AD có thể chết), và danh sách tài khoản break-glass có mật khẩu trong két niêm phong. Đừng để tài liệu DR chỉ nằm trên SharePoint của công ty rồi site chính chết là không ai đọc được.

### Diễn tập DR và đo RTO thực tế
Kế hoạch không diễn tập là giả thuyết. Một chương trình thực tế:
- **Hằng tháng**: test restore backup ngẫu nhiên một hệ thống vào môi trường tách biệt, kiểm tra file/dữ liệu đọc được (không chỉ báo "backup completed").
- **Hằng quý**: tabletop cho đội vận hành + nghiệp vụ (đi qua tình huống giả định, kiểm tra ai gọi ai, quyết định gì), và failover thử một hệ thống Tier 1/2 nhỏ. Ghi lại thời gian và điểm tắc.
- **Hằng năm (hoặc theo yêu cầu ngân hàng/tuân thủ)**: full DR exercise cho Tier 0 với sự tham gia của nghiệp vụ, thông báo trước/kiểm soát, có thể chuyển tạm production sang DR trong cửa sổ rồi failback. Với ngân hàng, diễn tập có thể yêu cầu bởi cơ quan quản lý và lưu biên bản chứng minh.
- **Cách đo**: bắt đầu đồng hồ từ thời điểm quyết định/tuyên bố DR (hoặc từ sự cố mô phỏng), ghi mốc từng bước, kết thúc khi **nghiệp vụ** thực hiện được giao dịch thật (không phải khi máy lên). Đo tách hai phần: phát hiện/quyết định (detect/decide) và khôi phục kỹ thuật (recover); tính RTO = hiệu thời gian. Đo RPO = thời điểm dữ liệu mới nhất bị mất so với sự cố. Dùng log/đồng hồ chung, ghi biên bản có người ký.
- **Hậu diễn tập**: họp trong 48 giờ, ghi khoảng trống (thiếu quyền truy cập, mật khẩu hết hạn, DNS TTL cao, AD/DHCP chưa đồng bộ, chứng chỉ không có ở DR, chưa cập nhật IP đối tác, người không biết gọi ai), phân loại và tạo hành động có chủ + hạn chót; cập nhật runbook và kế hoạch. Lặp lại theo vòng PDCA.
- **Chỉ tiêu đo**: RTO thực tế so với RTO mục tiêu, RPO thực tế, tỷ lệ hệ thống khôi phục đúng thứ tự, số lỗi phát hiện, thời gian ra quyết định; báo cáo ban lãnh đạo định kỳ và dùng để điều chỉnh ngân sách.

### Ví dụ đời thực
HƯ CẤU có site chính 40 km ngoài trung tâm và site DR 30 km ở phía khác, kết nối băng thông nhỏ. RTO trên hợp đồng cho Core Payment là 30 phút, RPO 5 phút, lần đầu chưa từng diễn tập. Tổ chức diễn tập failover: lúc 02:00 tuyên bố DR, phát hiện: (1) DNS internal chưa có bản ghi service ở DR, mất 55 phút để dựng DNS; (2) chứng chỉ TLS trên gateway DR hết hạn và không có trong quy trình renew; (3) AD/DHCP site DR không có backup replication; (4) đối tác thanh toán chỉ chấp nhận đổi IP theo khung 30 phút và cần form gửi trước 2 giờ; (5) runbook nằm trên SharePoint site chính không truy cập được. Tổng RTO đo được 4 giờ 10 phút, RPO đo được 9 phút do replication lag. Sau diễn tập, họ sửa: nhân bản DNS/AD/DC sang DR, đưa chứng chỉ vào quy trình và cảnh báo, sửa replication theo dõi lag/alert & đặt RPO thực hiện, ký quy trình đổi IP với đối tác, lưu runbook bản giấy + offline, huấn luyện và phân vai. 6 tháng sau diễn tập lần 2: RTO 24 phút (đạt mục tiêu 30), RPO 3 phút, không lỗi nghiệp vụ; diễn tập lần 3 có việc tách một thành phần nhỏ hơn để chạy quý. Chi phí đầu tư thêm: nâng cấp đường DR và một DC phụ, nhưng tránh được rủi ro ước tính hàng tỷ đồng/phút gián đoạn giao dịch và đáp ứng yêu cầu kiểm toán.

### Lỗi hay gặp
1. **Chỉ có backup, gọi đó là DR**: chưa có kế hoạch dựng lại hệ thống, thời gian restore chưa đo, dữ liệu backup lỗi không ai biết. DR không thay thế backup và ngược lại.
2. **RTO cam kết trên giấy nhưng chưa đo**: rất nhiều kế hoạch ghi RTO 30 phút nhưng diễn tập mất nhiều giờ vì DNS, AD, chứng chỉ, thứ tự khởi động và quy trình đổi IP đối tác.
3. **Quên phụ thuộc dùng chung**: AD/DNS/NTP/PKI/license/VPN, nhà cung cấp điện, ISP, hoặc chính người nắm mật khẩu là SPOF.
4. **Runbook không truy cập được khi site chính chết** hoặc chứa thông tin nhạy cảm không kiểm soát; cần bản offline, liên lạc ngoài AD/email, break-glass được niêm phong và kiểm kê.
5. **Chỉ IT biết kế hoạch, nghiệp vụ không tham gia**: khi sự cố, không ai quyết định được có nên chuyển DR vì ảnh hưởng tài chính/khách hàng và mức độ chấp nhận rủi ro; cần vai trò nghiệp vụ và người quyết định rõ.
6. **DR bị nhiễm lây từ site chính**: ransomware hoặc lỗi logic nhân bản sang DR; phải có bản backup immutable/offline tách khỏi tài khoản domain và kiểm thử restore độc lập.
7. **Chọn site DR quá gần hoặc cùng hạ tầng/đường điện/ISP**: một sự cố diện rộng ảnh hưởng cả hai; đánh giá rủi ro địa lý và nhà cung cấp.
8. **Failover xong không có kế hoạch failback**: dữ liệu phát sinh ở DR bị mất khi quay lại, hoặc chạy DR mãi với chi phí cao; phải thiết kế đồng bộ ngược, kiểm tra, chuyển đổi có kiểm soát.
9. **Không đo/không cập nhật sau thay đổi**: hệ thống thay đổi (thêm service, đổi công nghệ, đổi nhà cung cấp) nhưng kế hoạch DR cũ; lập lịch rà soát mỗi quý/năm và sau mọi thay đổi lớn.
10. **Bỏ qua yếu tố pháp lý/ngành**: tài chính có yêu cầu lưu trữ dữ liệu, kiểm toán, thông báo sự cố cho cơ quan quản lý; đưa pháp chế và tuân thủ vào kế hoạch và kịch bản giao tiếp.

### Trả lời mẫu khi phỏng vấn
Tôi bắt đầu bằng BIA với các bộ phận nghiệp vụ để xác định quy trình sống còn, thời gian chịu đựng tối đa MTPD, từ đó chốt RTO/RPO và phân hạng hệ thống Tier 0 đến Tier 3, nhớ cả thành phần dùng chung như AD, DNS, NTP, VPN, chứng chỉ và đường truyền. Với Tier 0–1 tôi chọn warm/hot standby hoặc DR lên cloud region khác tuỳ ngân sách, dùng replication theo RPO, hạ tầng định nghĩa bằng IaC để dựng lại nhanh, DNS failover; Tier 2–3 dùng backup offsite và restore. Tôi viết runbook theo thứ tự phụ thuộc mạng, định danh, dữ liệu, ứng dụng, kênh đối tác, có lệnh và tiêu chí kiểm tra, lưu bản offline và danh bạ liên lạc ngoài hệ thống có thể chết. Tôi tổ chức DR exercise theo tầng: test restore hằng tháng, tabletop và failover thành phần hằng quý, full failover Tier 0 hằng năm, đo RTO/RPO thực tế từ lúc tuyên bố DR đến khi giao dịch nghiệp vụ chạy được, ghi khoảng trống và hành động có chủ/hạn; mỗi lần cải tiến runbook và báo cáo lãnh đạo.

> Senior tip: Kế hoạch DR chỉ đáng tin bằng lần diễn tập gần nhất. Hai câu hỏi hay lộ điểm yếu nhất khi diễn tập là "ai có mật khẩu break-glass khi AD chết?" và "đối tác thanh toán mất bao lâu để đổi IP sang site DR?" — giải quyết được hai câu đó thường giảm RTO nhiều giờ. Và đừng quên DR không thay thế backup immutable: ransomware hoặc lỗi xoá dữ liệu sẽ nhân bản sang cả site dự phòng nếu bạn chỉ replicate.
`,
  follow: [
    'Làm sao thuyết phục ban lãnh đạo chi tiền cho DR mà không bị coi là lãng phí?',
    'Vì sao active-active khó hơn nhiều so với active-passive và cần gì ở tầng dữ liệu?',
    'Bạn đo RTO thực tế thế nào để con số đáng tin và phản ánh đúng trải nghiệm nghiệp vụ?'
  ],
  tags: ['DR', 'BCP', 'RTO', 'RPO', 'BIA', 'disaster recovery', 'failover', 'runbook', 'DR exercise', 'business continuity']
},
{
  id: 'sysadmin-041',
  topic: 'sysadmin',
  level: 'mid',
  q: 'Bạn đang phỏng vấn vị trí System Engineer cho một doanh nghiệp nhiều chi nhánh. Interviewer hỏi: "Kể về sự cố nghiêm trọng nhất bạn từng xử lý". Bạn kể theo mô hình STAR như thế nào, làm sao đưa ra số liệu downtime, số người ảnh hưởng và MTTR đáng tin, và thường tránh những lỗi gì khi kể?',
  a: `**Tóm tắt:** Kể sự cố theo **STAR**: Situation (bối cảnh ngắn, hệ thống nào, quy mô), Task (nhiệm vụ của riêng bạn và ràng buộc), Action (các bước bạn làm theo mốc thời gian, có bằng chứng và lý do), Result (kết quả đo bằng số: downtime, số người/chi nhánh bị ảnh hưởng, MTTR, thiệt hại ước tính, hành động phòng ngừa và kết quả sau đó). Chuẩn bị sẵn 2–3 câu chuyện, mỗi câu 2–3 phút, nói "tôi" rõ ràng, dám nêu phần mình làm chưa tốt và kết bằng bài học đã biến thành thay đổi cụ thể. Mọi số liệu phải định nghĩa rõ đo từ lúc nào đến lúc nào; tuyệt đối không bịa số.

### Hiểu nhanh
Interviewer không kiểm tra bạn thuộc định nghĩa STAR mà xem bạn có tư duy vận hành: nhận ra sự cố, giữ bình tĩnh, ưu tiên đúng, giao tiếp với người dùng, tìm nguyên nhân gốc và ngăn lặp lại. Một câu chuyện có số liệu đo được, có hành động phòng ngừa kiểm chứng được thì thuyết phục hơn mười câu kể chung chung "em đã cố gắng sửa".

### Thuật ngữ (giải thích từ gốc)
- **STAR**: Situation – Task – Action – Result, khung kể bốn phần theo thứ tự; phần Result phải có số đo.
- **Downtime (thời gian gián đoạn)**: khoảng thời gian dịch vụ không dùng được với người dùng, đo từ lúc lỗi bắt đầu ảnh hưởng thực tế đến lúc nghiệp vụ dùng lại được (không phải lúc bạn bắt đầu sửa, cũng không phải lúc máy bật lại).
- **MTTD (Mean Time To Detect)**: thời gian trung bình từ khi lỗi xảy ra đến khi hệ thống hoặc con người phát hiện.
- **MTTA (Mean Time To Acknowledge)**: từ lúc có cảnh báo/ticket đến lúc có người nhận xử lý.
- **MTTR (Mean Time To Repair / Recover)**: thời gian trung bình từ lúc phát hiện (hoặc từ lúc lỗi bắt đầu, tuỳ định nghĩa) đến lúc khôi phục. Phải nói rõ mốc đo vì mỗi công ty định nghĩa một kiểu.
- **P1/P2**: mức độ ưu tiên sự cố; P1 là mất dịch vụ diện rộng hoặc ảnh hưởng doanh thu/nhiều chi nhánh, thường có kênh báo cáo riêng và mục tiêu phản hồi ngắn nhất.
- **RCA (Root Cause Analysis)**: phân tích nguyên nhân gốc sau sự cố, gồm timeline, nguyên nhân trực tiếp, nguyên nhân gốc, hành động khắc phục và phòng ngừa có người chịu trách nhiệm và hạn chót.
- **Postmortem (blameless postmortem)**: họp rút kinh nghiệm không đổ lỗi cá nhân, tập trung vào hệ thống và quy trình để mọi người dám báo lỗi thật.

### Cách kể STAR có số liệu trong 2–3 phút
1. **Situation (20–30 giây)**: một câu về quy mô và bối cảnh. Ví dụ: "Công ty HƯ CẤU có 5 chi nhánh, 600 nhân viên dùng ERP qua mạng nội bộ; tôi là System Engineer trực on-call sáng thứ Hai." Đủ để người nghe hiểu độ nghiêm trọng, không kể lịch sử công ty.
2. **Task (15–25 giây)**: vai trò và ràng buộc của bạn: "Tôi là người đầu tiên nhận cảnh báo, phải khôi phục kết nối cho 2 chi nhánh trong giờ cao điểm và thông báo cho ban vận hành mỗi 15 phút."
3. **Action (60–90 giây)**: các bước theo mốc thời gian, nêu công cụ/lệnh và lý do chọn. Nói rõ bạn đã kiểm tra gì để loại trừ, ai phối hợp, bạn quyết định gì. Nếu có bước sai, nói luôn: "Tôi thử khởi động lại dịch vụ trước, sau 5 phút không cải thiện nên chuyển sang kiểm tra tầng mạng."
4. **Result (30–45 giây)**: số đo và thay đổi sau sự cố: "Downtime 72 phút (09:12–10:24), 320 người ở 2 chi nhánh bị ảnh hưởng, MTTD 6 phút, MTTR 72 phút; sau đó thêm kiểm tra VLAN sau mỗi lần thay thiết bị và cảnh báo gateway, 6 tháng sau không lặp lại, thời gian xử lý sự cố cùng loại giảm còn 15 phút."

**Bộ số liệu nên ghi lại ngay sau sự cố** (đừng cố nhớ sau một năm):
| Chỉ số | Cách tính | Ghi chú khi kể |
|---|---|---|
| Downtime | lúc bắt đầu ảnh hưởng đến lúc nghiệp vụ dùng được | Ghi cả giờ bắt đầu/kết thúc để người nghe tự kiểm |
| Số người ảnh hưởng | nhân viên/chi nhánh/giao dịch bị tác động | Dùng số đếm được, không nói "nhiều người" |
| MTTD / MTTA | phát hiện trừ bắt đầu; nhận việc trừ cảnh báo | Cho thấy chất lượng monitoring và on-call |
| MTTR | khôi phục trừ phát hiện (hoặc trừ bắt đầu, nói rõ) | Nêu định nghĩa bạn dùng |
| Thiệt hại | đơn hàng trễ, giờ làm mất, doanh thu ước tính | Chỉ ước tính khi có cơ sở, nói rõ là ước tính |
| Kết quả phòng ngừa | số tháng không lặp, thời gian xử lý mới | Đây là phần interviewer nhớ nhất |

### Ví dụ đời thực (đáp án mẫu hư cấu)
**Situation:** HƯ CẤU Distribution có 5 chi nhánh, 600 nhân viên; sáng thứ Hai 09:12, hai chi nhánh không vào được ERP và file share, trong khi Internet vẫn vào được.
**Task:** Tôi trực on-call, nhận cảnh báo Zabbix gateway mất gói. Tôi phải khôi phục dịch vụ, xác định nguyên nhân và cập nhật cho trưởng vận hành.
**Action:** 09:18 tôi xác nhận P1, mở kênh sự cố. Tôi kiểm tra theo tầng: ping gateway, trạng thái trunk và bảng VLAN; link vật lý UP, Internet OK nhưng VLAN 30 của ERP không đi qua trunk uplink. Đối chiếu cấu hình trên core switch thấy sau khi thay switch access ở chi nhánh A chiều hôm trước, cấu hình khôi phục từ bản backup cũ thiếu VLAN 30 trên cổng trunk. Tôi sao lưu cấu hình hiện tại, thêm VLAN 30 vào trunk, kiểm tra spanning-tree và port-security rồi nhờ chi nhánh thử đăng nhập ERP. Song song, tôi gửi thông báo mỗi 15 phút và cho chi nhánh dùng tạm 4G/VPN để bán hàng. 10:24 ERP hoạt động lại; 11:15 tôi xác nhận hết lỗi, ghi timeline và họp postmortem không đổ lỗi.
**Kết quả:** Downtime 72 phút, 320 nhân viên bị ảnh hưởng, khoảng 140 đơn hàng bị chậm xử lý cùng ngày, MTTD 6 phút, MTTR 72 phút. Hành động phòng ngừa: backup cấu hình switch tự động mỗi ngày, checklist trước/sau thay thiết bị có mục kiểm tra VLAN trunk, cảnh báo mất gói tới gateway của từng chi nhánh. Sự cố không lặp lại trong 6 tháng và lần thay switch sau đó mất 20 phút, không gián đoạn.

### Lỗi hay gặp khi kể
1. **Không có số hoặc số mơ hồ**: "down khoảng một lúc", "khá nhiều người". Luôn nêu khoảng thời gian, số người/chi nhánh và định nghĩa MTTR.
2. **Kể "chúng tôi" suốt câu chuyện**: interviewer không biết bạn làm gì. Nói rõ phần của bạn và phần của đồng đội.
3. **Đổ lỗi**: nói đồng nghiệp cấu hình sai mà không nói hệ thống/kiểm soát nào đã thiếu. Blame làm mất điểm văn hoá vận hành.
4. **Chọn sự cố quá nhỏ hoặc quá xa**: nên chọn sự cố có ảnh hưởng người dùng, có quy trình ra quyết định và bạn trực tiếp xử lý.
5. **Kể lan man 10 phút**: mất các chi tiết quan trọng. Tập trước 2–3 phút và nhớ mốc thời gian.
6. **Bỏ qua phần học được**: không nói thay đổi sau sự cố thì câu chuyện chỉ còn là "em sửa xong".
7. **Bịa số liệu**: interviewer hỏi đào sâu "72 phút tính từ đâu, vì sao MTTD 6 phút" là lộ ngay. Hãy ghi nhật ký thật sau mỗi sự cố.
8. **Không chuẩn bị câu chuyện thứ hai**: nhiều công ty hỏi thêm "một sự cố bạn làm sai" hoặc "một thay đổi gây lỗi". Chuẩn bị cả câu chuyện thất bại có bài học.

### Trả lời mẫu khi phỏng vấn
Sự cố nghiêm trọng nhất tôi từng xử lý là tại công ty phân phối HƯ CẤU, nơi tôi làm System Engineer trực on-call. Sáng thứ Hai, hai trong năm chi nhánh không vào được ERP và file share trong giờ cao điểm, khoảng 320 nhân viên bị ảnh hưởng. Tôi nhận cảnh báo sau 6 phút, xác nhận đây là P1, mở kênh sự cố và thông báo cho vận hành mỗi 15 phút. Tôi kiểm tra theo tầng: link vật lý và Internet vẫn tốt nên nghi tầng VLAN; trên trunk uplink tôi thấy thiếu VLAN 30 của ERP, nguyên nhân là cấu hình backup cũ được khôi phục khi thay switch chi nhánh hôm trước. Tôi sao lưu cấu hình, thêm VLAN 30, kiểm tra spanning-tree và port-security, đồng thời cho chi nhánh dùng tạm 4G/VPN để bán hàng. Dịch vụ trở lại sau 72 phút, tôi xác nhận hoàn tất và viết timeline. Sau postmortem, chúng tôi tự động backup cấu hình switch hằng ngày, thêm checklist VLAN sau thay thiết bị và cảnh báo gateway từng chi nhánh; sáu tháng sau sự cố không lặp lại, lần thay switch kế tiếp mất 20 phút và không gián đoạn. Bài học của tôi là kiểm soát thay đổi và kiểm tra sau thay đổi quan trọng ngang với tốc độ sửa.

> Senior tip: Hãy ghi một dòng nhật ký sự cố sau mỗi ca trực: thời điểm bắt đầu ảnh hưởng, phát hiện, khôi phục, số người bị ảnh hưởng, hành động phòng ngừa. Ba tháng sau, đó chính là kho câu chuyện STAR có số liệu thật của bạn; khi interviewer hỏi đào sâu, bạn trả lời được mọi mốc thời gian vì đã ghi ngay lúc nóng.
`,
  follow: [
    'Nếu sự cố do chính bạn gây ra, bạn kể câu chuyện đó thế nào để vẫn ghi điểm?',
    'Bạn phân biệt MTTD, MTTA và MTTR ra sao, và công ty bạn đo chỉ số nào?',
    'Làm sao bạn thuyết phục quản lý đầu tư vào hành động phòng ngừa sau sự cố?'
  ],
  tags: ['STAR', 'incident', 'MTTR', 'downtime', 'RCA', 'phỏng vấn hành vi']
},
{
  id: 'sysadmin-042',
  topic: 'sysadmin',
  level: 'mid',
  q: 'Đường truyền leased line của một chi nhánh liên tục chập chờn. Bạn làm việc với ISP và nhà cung cấp thiết bị. Làm sao mở ticket hiệu quả (bằng chứng, log, thời điểm, mức ảnh hưởng), theo đúng SLA, escalate đúng lúc và theo dõi đến khi đóng ticket mà vẫn giữ quan hệ tốt?',
  a: `**Tóm tắt:** ISP không ngồi cạnh hệ thống của bạn nên **ticket là kênh làm việc duy nhất**. Một ticket tốt gồm: mã hợp đồng/circuit ID, mô tả lỗi, thời điểm bắt đầu kèm múi giờ, mức ảnh hưởng nghiệp vụ và số người dùng, bằng chứng thu thập từ phía bạn (ping/mtr, log, counter lỗi cổng, kết quả đã loại trừ firewall/thiết bị nội bộ), yêu cầu rõ ràng và mốc cập nhật tiếp theo. Phân loại đúng severity theo SLA, theo dõi mốc phản hồi/khôi phục, escalate theo thứ bậc khi quá SLA hoặc ảnh hưởng tăng, không mở trùng ticket. Đóng ticket chỉ khi đã kiểm tra dịch vụ ổn định, có RFO và biện pháp khắc phục gốc; giữ thái độ lịch sự, dựa trên dữ liệu để vừa đòi đúng quyền lợi vừa giữ quan hệ lâu dài.

### Hiểu nhanh
Hãy hình dung bạn gọi thợ sửa đường nước cho toà nhà. Nếu chỉ nói "nước yếu quá", thợ sẽ hỏi lại từng câu và mất nửa ngày; nếu bạn gửi ảnh đồng hồ, giờ nước yếu, áp suất đo được, đã kiểm tra van nhà mình vẫn mở, thì thợ đến đúng chỗ nhanh hơn. Với ISP còn khó hơn vì họ phục vụ hàng nghìn khách: ticket của bạn phải tự chứng minh lỗi nằm trên tuyến của họ, hoặc ít nhất cho họ đủ dữ liệu để kiểm tra tuyến thay vì bắt bạn thử lại modem nhiều lần.

### Thuật ngữ (giải thích từ gốc)
- **ISP (Internet Service Provider)**: nhà cung cấp dịch vụ Internet/đường truyền.
- **Leased line / kênh thuê riêng**: đường truyền dành riêng giữa hai điểm, thường có cam kết chất lượng, khác với Internet dân dụng chia sẻ.
- **Circuit ID / mã dịch vụ**: mã định danh đường truyền trong hệ thống ISP; thiếu mã này ticket có thể bị chuyển sai bộ phận.
- **SLA (Service Level Agreement)**: hợp đồng cam kết mức dịch vụ, gồm thời gian phản hồi, thời gian khôi phục, độ sẵn sàng (%), bồi thường/credit khi vi phạm.
- **Response time vs restore/resolution time**: thời gian ISP tiếp nhận và bắt đầu xử lý khác với thời gian khôi phục dịch vụ; nhiều người nhầm "đã phản hồi" là "đã xong".
- **Severity (P1–P4)**: mức độ sự cố theo ảnh hưởng; P1 thường là mất toàn bộ đường truyền/ảnh hưởng nghiêm trọng, P3/P4 là chậm nhẹ hoặc câu hỏi.
- **Escalation matrix**: danh sách đầu mối theo cấp: kỹ thuật viên trực → leader ca → duty manager → account manager/giám đốc vùng; biết tên và số liên hệ trước.
- **TAC**: Technical Assistance Center, bộ phận hỗ trợ kỹ thuật của hãng.
- **RFO (Reason For Outage)**: báo cáo nguyên nhân sự cố do ISP/hãng gửi sau khi xử lý xong.
- **Flap**: kết nối chập chờn, lên xuống liên tục; log sẽ ghi interface up/down nhiều lần.
- **MTR / traceroute**: công cụ gửi gói qua từng hop để thấy loss/latency dừng ở đâu; **ping** đo mất gói và độ trễ đầu cuối.
- **CRC/input errors**: bộ đếm lỗi khung trên cổng mạng, tăng liên tục là dấu hiệu lỗi vật lý (cáp, SFP, cổng).
- **Maintenance window**: khung giờ bảo trì đã thông báo trước cho thay đổi có ảnh hưởng.

### Mở ticket hiệu quả: thu thập bằng chứng trước, hỏi sau
Nguyên tắc: **một ticket duy nhất cho một sự cố**, thông tin đủ để kỹ sư tier 1 không phải hỏi lại. Trước khi mở ticket, thu thập trong 5–10 phút:
~~~bash
# Ghi lai thoi diem, do mat goi va duong di den gateway cua ISP
date
ping -c 20 203.0.113.1
mtr -r -c 50 --report 203.0.113.1 > /tmp/mtr-branch-bd.txt
# Counter tren card mang: CRC, drop, error
ip -s link show dev wan0
# Log gan day cua router/switch (neu co)
journalctl -u NetworkManager --since "2 hours ago" | tail -50
~~~
Nếu thiết bị là router Cisco/thiết bị có CLI, lấy thêm {{show interfaces}}, {{show logging}} và thời gian uptime. Luôn ghi **múi giờ** (Việt Nam UTC+7) và thời lượng từng lần lỗi. Đối chiếu nhanh phía bạn: firewall có block không, gateway nội bộ có ping được không, thử cắm laptop trực tiếp vào cổng WAN để loại trừ mạng LAN (nếu được phép), kiểm tra gói tin có đi ra và về không.

Mẫu ticket gửi ISP (text):
~~~text
Tiêu đề: [P2] Circuit HN-BD-02 chap chon, mat goi 30-40%, tu 08:10 05/01
Mã hợp đồng / Circuit ID: HD-2027-1234 / CID 987654
Người liên hệ on-call: Nguyen Van A, so ... (24/7)
Loại sự cố: mat goi tung luc, khong mat hoan toan
Thoi diem bat dau (UTC+7): 05/01 08:10, tai dien 6 lan, moi lan 8-15 phut
Anh huong: chi nhanh Binh Duong, 180 nhan vien; ERP, file share, POS cham/timeout
Bang chung: mtr 35% loss bat dau tu hop 3 (IP ...), ping gateway ISP 30% loss,
  cong WAN CRC +1.240 trong 2 gio, interface flap 6 lan trong log router
Da kiem tra phia khach hang: doi patch cord, thu laptop truc tiep cong WAN,
  firewall khong block, gateway noi bo binh thuong
Yeu cau: kiem tra tuy nang/tuyen truyen, bao ket qua va huong xu ly moi 30 phut;
  xac nhan thoi diem ky thuat vien co mat neu can
~~~
Đừng viết mỗi câu "Internet chậm" rồi chờ. Cũng đừng gửi 5 ticket trùng nhau vì ticket sẽ bị phân tán và không ticket nào có đủ lịch sử.

### SLA, escalation và giữ quan hệ
1. **Đọc hợp đồng trước khi cãi**: biết mốc response/restore, giờ hỗ trợ (24/7 hay giờ hành chính), cam kết uptime, điều kiện credit. Ghi các mốc thực tế: mở ticket 08:35, ISP phản hồi 08:50, có kỹ thuật viên 12:00, sửa xong 14:40 — số liệu này là căn cứ đòi SLA.
2. **Phân loại severity cho đúng**: đừng gọi mọi thứ là P1; ISP có thể hạ ưu tiên nếu bạn lạm dụng. Ngược lại, nếu lỗi chập chờn ảnh hưởng POS/180 người nhiều lần trong giờ giao dịch, hãy nêu rõ tác động nghiệp vụ và đề nghị nâng mức theo hợp đồng.
3. **Escalate theo tầng, bằng dữ liệu**: quá thời gian phản hồi hoặc không có tiến triển, thêm comment vào ticket, gọi hotline, yêu cầu gặp duty manager/account manager. Câu nói hiệu quả: "Ticket CID 987654 mở từ 08:35, SLA phản hồi 30 phút đã qua, hiện đã 3 giờ chưa có chẩn đoán; anh/chị có thể kết nối kỹ sư tier 2 và cho tôi mốc cập nhật kế tiếp không?" — lịch sự, cụ thể, không công kích cá nhân.
4. **Giữ quan hệ**: một đầu mối liên lạc trong công ty, trả lời đúng hẹn, cung cấp quyền truy cập/log khi họ cần, không gọi ngoài giờ không cần thiết, ghi nhận việc họ làm tốt. Khi cần escalate, nói về tác động kinh doanh và SLA chứ không nói "bên em làm ăn kém".
5. **Theo dõi đến khi đóng**: sau khi ISP báo xong, tự kiểm tra 30–60 phút, chạy mtr/ping lặp lại, xác nhận ứng dụng ổn định rồi mới đồng ý đóng. Xin RFO, xác nhận thay đổi tạm hay vĩnh viễn, kiểm tra credit nếu vi phạm SLA, và cập nhật CMDB/tài liệu nếu đổi thiết bị/tuyến.

~~~seq
title: Luồng xử lý sự cố đường truyền với ISP
actors: On-call | ISP TAC | Kỹ thuật ISP | Quản lý ISP
On-call -> ISP TAC: Mở ticket kèm Circuit ID, mtr, log
ISP TAC --> On-call: Xác nhận tiếp nhận, phân loại P2
ISP TAC -> ISP TAC: Kiểm tra tuyến, yêu cầu test phía khách
On-call --> ISP TAC: Gửi kết quả test trực tiếp tại cổng WAN
ISP TAC -> Kỹ thuật ISP: Gửi kỹ thuật viên kiểm tra nút mạng
Kỹ thuật ISP --> On-call: Xác nhận thay SFP lỗi, dịch vụ ổn định
On-call -> ISP TAC: Đề nghị RFO và xác nhận đóng ticket
ISP TAC --> Quản lý ISP: Báo cáo vi phạm mốc khôi phục
~~~

### Ví dụ đời thực
HƯ CẤU có chi nhánh Bình Dương dùng leased line 100 Mbps cho ERP, file share và POS của 180 nhân viên. Từ 08:10 ngày 05/01, đường truyền chập chờn 6 lần, mỗi lần 8–15 phút, tổng khoảng 72 phút mất kết nối trong tuần; POS báo timeout, nhân viên phải ghi đơn giấy. On-call mở ticket P2 lúc 08:35 kèm mtr, counter CRC và giờ lỗi. ISP phản hồi sau 15 phút (đạt SLA response 30 phút) nhưng đề nghị khởi động lại modem 3 lần, không có tiến triển; đến 12:40 đã quá SLA khôi phục 4 giờ nên on-call escalate lên duty manager kèm timeline và bằng chứng. Kỹ thuật viên có mặt 14:00, thay SFP suy hao tại nút truy cập của ISP lúc 15:35; theo dõi đến 17:00 không còn mất gói nên đồng ý đóng ticket sau khi nhận RFO hai ngày sau đó. Kết quả: chi nhánh dùng SIM 4G dự phòng trong lúc chờ nên nghiệp vụ không dừng hẳn; tổng thời gian từ mở ticket đến sửa xong là 7 giờ (vượt SLA 4 giờ), ISP ghi nhận vi phạm và cấn trừ 15% phí tháng theo hợp đồng; lỗi flap không tái diễn 6 tháng sau. Họ bổ sung cảnh báo flap/mất gói, lưu circuit ID và đầu mối escalation vào runbook, và kiểm tra suy hao quang định kỳ.

### Lỗi hay gặp
1. **Ticket thiếu bằng chứng**: "mạng chậm" không có giờ, số lần mất gói, circuit ID → ISP hỏi lại nhiều vòng, mất thời gian vàng.
2. **Không kiểm tra phía mình trước**: firewall rule mới, NAT, DNS, cáp mạng nội bộ, switch cổng lỗi cũng gây triệu chứng giống ISP. Ghi rõ đã loại trừ gì.
3. **Mở nhiều ticket trùng** hoặc nhắn qua nhiều kênh (email, chat, hotline) làm loãng lịch sử; hãy giữ một ticket chính và ghi mọi trao đổi vào đó.
4. **Nhầm response với resolution**: ISP nói "đã tiếp nhận" không có nghĩa đã sửa; theo dõi đúng mốc khôi phục.
5. **Escalate quá sớm hoặc quá muộn**: quá sớm khi chưa đủ dữ liệu/ngoài SLA làm mất thiện chí; quá muộn khiến sự cố kéo dài. Dùng mốc SLA và tác động nghiệp vụ làm căn cứ.
6. **Không xin RFO/biện pháp gốc**: sửa tạm (reset modem, đổi cổng) dễ tái diễn; cần biết nguyên nhân và hành động phòng ngừa.
7. **Đóng ticket vội** hoặc không xác nhận credit khi vi phạm SLA; ngược lại cũng đừng đòi credit cho lỗi do phía mình gây ra.
8. **Quan hệ xấu**: quát tháo, đăng lên mạng xã hội hay dồn hết lỗi cho nhân viên trực; sau này cần họ hỗ trợ khẩn cấp hoặc mở rộng đường truyền sẽ khó hơn.

### Trả lời mẫu khi phỏng vấn
Khi có sự cố đường truyền, việc đầu tiên tôi làm là xác nhận ảnh hưởng nghiệp vụ và thu thập bằng chứng trong vài phút: thời điểm bắt đầu, số lần lỗi, ping/mtr tới gateway ISP, counter CRC trên cổng WAN, log router, và kiểm tra nhanh firewall, cáp, thiết bị nội bộ để loại trừ phía mình. Tôi mở một ticket duy nhất kèm circuit ID, mô tả lỗi, mức ảnh hưởng và yêu cầu mốc cập nhật cụ thể. Tôi đối chiếu hợp đồng để biết SLA phản hồi và khôi phục, ghi lại mọi mốc thời gian. Nếu quá SLA hoặc ảnh hưởng tăng, tôi escalate lên leader rồi duty manager bằng dữ liệu và timeline, giữ giọng lịch sự, tập trung vào tác động kinh doanh chứ không chỉ trích cá nhân. Khi ISP báo xong, tôi tự kiểm tra lại dịch vụ 30–60 phút mới đồng ý đóng ticket, xin RFO và biện pháp khắc phục gốc, đồng thời yêu cầu credit nếu hợp đồng có quy định. Tôi cũng cập nhật runbook, thông tin circuit và đầu mối liên hệ để lần sau nhanh hơn.

> Senior tip: Cái ISP cần để sửa nhanh không phải bạn gọi to mà là **bằng chứng gọn, đúng chỗ, đúng giờ**. Hãy lưu sẵn mẫu ticket, đầu mối escalation và lệnh thu thập bằng chứng trong runbook của từng chi nhánh; đồng thời luôn có phương án dự phòng 4G/5G cho các chi nhánh trọng yếu — chi phí một bộ router 4G rẻ hơn nhiều so với vài giờ POS ngừng bán.
`,
  follow: [
    'Khi ISP phản hồi "đã kiểm tra tuyến bình thường, lỗi do phía khách hàng", bạn làm gì tiếp để chứng minh ngược lại?',
    'Bạn xác định severity và yêu cầu credit SLA thế nào để vừa hợp lý vừa không làm mất quan hệ?',
    'Nếu thiết bị của hãng bị lỗi firmware và cần mở ticket với hãng thứ hai, bạn phối hợp thế nào?'
  ],
  tags: ['ISP', 'vendor', 'SLA', 'ticket', 'escalation', 'leased line', 'RFO']
},
{
  id: 'sysadmin-043',
  topic: 'sysadmin',
  level: 'senior',
  q: 'Bạn tiếp nhận hạ tầng 120 server, 45 thiết bị mạng và 18 ứng dụng từ một quản trị viên lâu năm sắp nghỉ. Tài liệu chỉ có vài file Excel cũ và nhiều mật khẩu nằm trong đầu ông ấy. Bạn xây CMDB/inventory, sơ đồ mạng, runbook và quản lý mật khẩu chung bằng vault như thế nào? Vì sao "chỉ mình tôi biết" là rủi ro cho cả công ty và cho chính bạn?',
  a: `**Tóm tắt:** Tài liệu hạ tầng phải trả lời được bốn câu: **có gì** (inventory/CMDB), **nối với nhau thế nào** (sơ đồ mạng và phụ thuộc ứng dụng), **làm thế nào khi có sự cố** (runbook đã kiểm chứng) và **ai được truy cập gì** (vault có phân quyền, MFA, audit log). CMDB khác inventory: inventory là danh sách tài sản, CMDB còn lưu quan hệ giữa các thành phần (ứng dụng dùng server nào, database nào, switch nào). Ưu tiên theo rủi ro: hệ thống P1 chưa có tài liệu làm trước, viết vừa đủ và cập nhật ngay sau mỗi thay đổi, lưu trong Git/wiki có version và chủ sở hữu, chứ không làm "tài liệu một lần rồi bỏ". "Chỉ mình tôi biết" tạo **single point of knowledge** (bus factor = 1): công ty mất năng lực vận hành khi bạn ốm/nghỉ/ra đi, còn bạn tự nhốt mình vào vận hành, không nghỉ phép được, khó được đề bạt và vẫn phải chịu trách nhiệm nếu mất quyền truy cập.

### Hiểu nhanh
Hãy tưởng tượng toà nhà có 120 căn phòng, 45 hành lang và điện nước chằng chịt. Nếu chỉ một bác bảo vệ biết chìa khoá nào mở cửa nào, bảng điện ở đâu và van nước nào cấp cho khu nào, thì hôm bác ấy nghỉ ốm cả toà nhà gần như tê liệt. CMDB là bản đồ "phòng nào, thiết bị gì, nối với phòng nào"; runbook là hướng dẫn "khi mất điện phòng A thì bật thứ tự ra sao"; vault là chìa khoá được cất trong tủ khoá có ghi sổ ai lấy chìa lúc nào. Tài liệu tốt không làm hết sự cố, nhưng rút thời gian hiểu hệ thống từ nhiều ngày xuống vài chục phút.

### Thuật ngữ (giải thích từ gốc)
- **CMDB (Configuration Management Database)**: cơ sở dữ liệu cấu hình, mỗi đối tượng được quản lý là một **CI (Configuration Item)** như server, switch, database, ứng dụng, kèm thuộc tính và quan hệ phụ thuộc.
- **Inventory / asset management**: danh sách tài sản (mã tài sản, model, serial, ngày mua, hạn bảo hành, vị trí, người dùng); là một phần dữ liệu của CMDB nhưng CMDB rộng hơn nhờ quan hệ và trạng thái vận hành.
- **IPAM / DCIM**: quản lý địa chỉ IP và quản lý hạ tầng trung tâm dữ liệu (rack, nguồn, cáp); các công cụ như NetBox gộp DCIM/IPAM và được dùng nhiều để làm nguồn sự thật cho hạ tầng.
- **Runbook / SOP**: tài liệu từng bước để thực hiện một công việc vận hành (khôi phục dịch vụ, đổi mật khẩu, thêm ổ đĩa); **playbook** thường là kịch bản xử lý sự cố có điều kiện rẽ nhánh.
- **Docs-as-code**: viết tài liệu dạng văn bản (Markdown, sơ đồ text) đặt trong Git, review qua pull request, lịch sử thay đổi rõ ràng và gắn với thay đổi hạ tầng.
- **Vault / password manager dùng chung**: kho mật khẩu mã hoá, có phân quyền theo nhóm, MFA, audit log và xoay vòng mật khẩu; có thể là Bitwarden/Vaultwarden, 1Password, KeePass (kho file) hoặc HashiCorp Vault (mạnh về secret máy tự động).
- **Shared account / break-glass account**: tài khoản dùng chung hoặc tài khoản khẩn cấp; phải đặt trong vault, không chia sẻ qua chat/Excel, và với break-glass cần niêm phong/quy trình kiểm kê.
- **Bus factor**: số người phải "biến mất" trước khi công việc dừng hẳn; bus factor 1 nghĩa là chỉ cần một người nghỉ là tắc.
- **Single point of knowledge**: kiến thức chỉ nằm ở một người, tương tự single point of failure nhưng ở con người.

### CMDB và inventory: làm gì trước, ghi gì
Trong tuần đầu, hãy chạy quét và đối chiếu nhiều nguồn thay vì tin một file Excel: hypervisor (vSphere/Hyper-V/Proxmox) cho danh sách VM, công cụ discovery/SNMP cho switch/router, DNS/DHCP cho IP và tên máy, monitoring (Zabbix/Prometheus) cho danh sách host đang được giám sát, và hợp đồng mua sắm cho bảo hành. Mỗi CI tối thiểu cần:

| Nhóm thông tin | Trường bắt buộc | Vì sao cần |
|---|---|---|
| Định danh | hostname, IP, MAC, serial, asset tag | Tìm đúng máy khi có sự cố, đối chiếu hợp đồng bảo hành |
| Vận hành | OS + phiên bản, EOL/EOS, ứng dụng chạy trên đó | Biết máy nào sắp hết hỗ trợ, patch gì |
| Vị trí | site, phòng, rack, đơn vị sở hữu | Xử lý vật lý, phân quyền, chịu trách nhiệm |
| Phụ thuộc | ứng dụng, database, file share, DNS, AD, firewall liên quan | Đánh giá ảnh hưởng khi bảo trì hoặc sự cố |
| Dịch vụ | backup policy, monitoring, SLA/RTO/RPO | Kiểm tra có được bảo vệ đúng mức không |
| Hợp đồng | nhà cung cấp, hạn bảo hành, số hợp đồng, đầu mối | Gia hạn, mở ticket, chi phí |

Về công cụ, với doanh nghiệp vừa nên chọn một nguồn sự thật thay vì nhiều file rời: NetBox cho mạng/rack/IP, GLPI hoặc iTop cho asset + ticket + CMDB, ServiceNow nếu công ty đã có. Quan trọng hơn công cụ là **quy trình cập nhật**: mỗi thay đổi (thêm VM, đổi IP, thay switch) phải có bước cập nhật CMDB trong checklist change; mỗi quý đối chiếu tự động giữa discovery và CMDB để tìm CI "mồ côi" hoặc sai lệch.

### Sơ đồ mạng và tài liệu phụ thuộc
Vẽ tối thiểu ba lớp: **L1 vật lý** (thiết bị, cổng, cáp, rack, nguồn), **L2 luận lý** (VLAN, trunk, spanning-tree, switch stack), **L3 địa chỉ** (subnet, gateway, route, firewall rule, VPN). Thêm sơ đồ luồng ứng dụng: người dùng → load balancer → app server → database/file share → dịch vụ ngoài. Sơ đồ nên được tạo lại hoặc cập nhật trong cùng pull request với thay đổi cấu hình; đừng để hình vẽ trong file PowerPoint trên máy cá nhân của người nghỉ việc.

~~~flow
title: Sơ đồ chi nhánh sau khi tài liệu hoá
dir: TB
isp((ISP leased line)) -> rtr[Router biên]
rtr -> fw[Firewall HA]
fw -> core[Core switch]
core -> access[Access switch]
access -> erp[(ERP server)]
access -> wifi[WiFi controller]
core -> vpn[VPN hub]
~~~
Mỗi mũi tên trên sơ đồ nên có chú thích subnet/VLAN và chủ sở hữu ở tài liệu đi kèm; sơ đồ không có địa chỉ IP thì chỉ để trang trí.

### Runbook: viết để người trực ca đêm làm được
Một runbook tốt không phải bài luận mà là danh sách hành động kiểm chứng được. Cấu trúc tối thiểu:
- **Mục đích và phạm vi**: dùng khi nào, cho hệ thống nào, ai được kích hoạt.
- **Điều kiện trước**: quyền, công cụ, file cấu hình, cửa sổ bảo trì.
- **Các bước đánh số** kèm lệnh cụ thể, không viết "kiểm tra database" chung chung mà ghi lệnh và kết quả mong đợi.
- **Tiêu chí thành công** (health check, giao dịch thử).
- **Rollback** khi bước nào thất bại.
- **Escalation**: gọi ai, khi nào, số điện thoại/kênh ngoài hệ thống có thể chết.
- **Người sở hữu và ngày kiểm chứng gần nhất** (last tested), đánh dấu tài liệu quá 6 tháng chưa test là "cần rà soát".

Ví dụ khung runbook trong wiki (text):
~~~text
RUNBOOK: Kiem tra va khoi phuc backup PostgreSQL (P1)
Owner: Infra team | Last tested: 2027-01-10 | Review: 3 thang
1. Kiem tra job backup gan nhat: systemctl status pgbackup.timer; journalctl -u pgbackup -n 50
2. Xac nhan file moi nhat < 26h: ls -lt /backup/pg/*.dump | head -3
3. Neu thieu/loi: chay lai job bang lenh ... (ghi ro), theo doi log den khi RESULT OK
4. Kiem tra tinh toan ven: restore thu vao schema test, chay dem so dong bang
5. Neu van loi sau 30 phut: escalate DBA on-call + quan ly ha tang theo danh ba
6. Ghi ket qua vao ticket va cap nhat dashboard backup
~~~
Runbook phải được **thử** khi diễn tập hoặc khi xử lý sự cố thật, sau đó sửa lại chỗ gây vướng; runbook chưa từng chạy thử thì chỉ là giả thuyết.

### Vault: quản lý mật khẩu chung đúng cách
Không lưu mật khẩu trong Excel, tin nhắn chat, sticky note hay trình duyệt cá nhân. Chọn một vault của công ty (Bitwarden/Vaultwarden tự lưu hoặc dịch vụ trả phí, 1Password, KeePass đặt trên file share có kiểm soát với file khoá riêng, HashiCorp Vault cho secret của hệ thống). Nguyên tắc:
1. **Mỗi người một tài khoản cá nhân**, không dùng chung tài khoản vault; đăng nhập bằng MFA, bật cảnh báo đăng nhập lạ.
2. **Phân quyền theo nhóm/thư mục** (collection): nhóm mạng thấy mật khẩu thiết bị mạng, nhóm ứng dụng thấy mật khẩu ứng dụng; không ai thấy hết trừ tài khoản quản trị tối thiểu.
3. **Audit log** bật sẵn: biết ai xem mật khẩu nào, lúc nào; rà soát hàng tháng và khi nhân sự nghỉ việc.
4. **Xoay vòng (rotation)** mật khẩu quản trị và service account định kỳ, đặc biệt sau khi có người nghỉ hoặc nghi lộ. Với dịch vụ hỗ trợ, ưu tiên tài khoản riêng ngắn hạn thay vì mật khẩu dùng chung vĩnh viễn.
5. **Break-glass và khôi phục**: có quy trình khẩn cấp khi vault không truy cập được hoặc người quản trị vault vắng mặt — ví dụ two-person rule với phong bì niêm phong trong két, hoặc tài khoản recovery được kiểm kê; tuyệt đối không để một người vừa giữ toàn bộ khoá vừa không có phương án khôi phục.
6. **Không để secret trong tài liệu/wiki**: runbook chỉ ghi tên mục trong vault hoặc lệnh lấy secret; khi cần mật khẩu, người trực lấy từ vault và hành động được ghi log.

### Vì sao "chỉ mình tôi biết" là rủi ro cho cả hai bên
Với công ty: khi bạn ốm, nghỉ phép, bị tai nạn hay nghỉ việc đột ngột, hệ thống không ai dám sửa, không ai biết mật khẩu, mất nhiều ngày để khôi phục quyền truy cập, sự cố kéo dài và có thể mất dữ liệu; kiểm toán đánh giá rủi ro cao (thiếu tài liệu, không phân tách nhiệm vụ), nhân viên mới mất hàng tuần để hòa nhập. Với chính bạn: bạn trở thành "người tù của hệ thống" — không dám nghỉ phép, không ai thay ca, làm việc quá tải; cấp trên không thể đề bạt bạn lên vai trò khác vì không có người thay; nếu bạn giữ mật khẩu riêng và có sự cố, bạn dễ bị quy trách nhiệm; và khi bạn nghỉ việc, công ty vẫn phải thu hồi quyền, bạn không mang được gì có giá trị ngoài năng lực thật. Giữ kiến thức trong đầu không phải là bảo hiểm việc làm mà là rủi ro cho cả hai phía.

### Ví dụ đời thực
HƯ CẤU có 120 server, 45 thiết bị mạng, 18 ứng dụng; một quản trị viên lớn tuổi nghỉ hưu trong 6 tuần. Trước đó, mật khẩu quản trị nằm trong một file Excel có mật khẩu mở file chia sẻ qua chat, sơ đồ mạng là hình vẽ trên máy cá nhân, và chỉ ông biết một service quan trọng chạy trên máy vật lý nào. Khi ông nghỉ, một service email nội bộ gặp lỗi chứng chỉ, đội mất 4 giờ mới tìm ra máy và tài khoản để sửa vì không ai biết. Họ triển khai trong 6 tuần: dùng discovery từ hypervisor + SNMP đổ vào NetBox, đối chiếu thủ công 100% server và thiết bị mạng (phát hiện 6 máy "mồ côi" không ai quản lý); vẽ lại 18 sơ đồ mạng theo 3 lớp; viết 25 runbook ưu tiên theo hệ thống P1/P2 và test khi khôi phục thử; chuyển toàn bộ mật khẩu vào Vaultwarden có MFA, 4 collection theo nhóm, bật audit log, xoá Excel; đặt lịch xoay 12 mật khẩu quản trị trong 30 ngày và tạo quy trình break-glass niêm phong. Kết quả đo được: 100% CI có chủ sở hữu và vị trí rack; thời gian onboarding nhân viên mới giảm từ 10 ngày xuống 2 ngày; thời gian xử lý sự cố cùng loại giảm khoảng 35%; lần kiểm toán sau không còn phát hiện "shared password in spreadsheet"; một lần server lỗi ngoài giờ, người trực làm theo runbook và khôi phục trong 25 phút thay vì chờ người cũ.

### Lỗi hay gặp
1. **Làm tài liệu một lần rồi để mục**: hệ thống thay đổi, tài liệu thành sai, người đọc mất tin tưởng. Gắn cập nhật tài liệu vào quy trình change và lịch rà soát.
2. **CMDB là bảng Excel không quan hệ, không chủ sở hữu**: chỉ liệt kê tên máy, không biết máy đó phục vụ ứng dụng nào. Cần quan hệ ứng dụng – hạ tầng và người chịu trách nhiệm.
3. **Runbook không có lệnh, không tiêu chí thành công, không rollback**: người không phải chủ hệ thống đọc không làm được, hoặc làm quá tay gây lỗi mới.
4. **Vault không có phân quyền, không audit, không phương án khôi phục**: mọi người thấy mọi thứ, hoặc một người giữ khoá vault duy nhất → lại thành single point of failure mới.
5. **Để mật khẩu trong wiki, ticket, script, file cấu hình commit Git**: audit log vô nghĩa, secret lộ khi repo bị chia sẻ.
6. **Cố ghi chép quá nhiều chi tiết vô ích**: tài liệu dài 50 trang không ai đọc; ưu tiên đúng thứ tự P1, đúng câu hỏi vận hành, ngắn và kiểm chứng được.
7. **Không test tài liệu**: runbook chỉ được đọc khi sự cố, lúc đó mới phát hiện lệnh đã đổi hoặc sai phiên bản; hãy test trong diễn tập DR hoặc sự cố giả lập.
8. **Chuyển giao không có lịch, không có người nhận**: chỉ nói miệng "có gì cứ hỏi" thay vì knowledge transfer session có danh sách câu hỏi, quay màn hình cho phần nhạy cảm và người nhận xác nhận.

### Trả lời mẫu khi phỏng vấn
Tôi xem tài liệu hạ tầng là một phần của vận hành chứ không phải việc hành chính làm cho xong. Khi tiếp nhận, tôi bắt đầu bằng inventory và CMDB: dùng discovery từ hypervisor, SNMP, DNS/DHCP và monitoring để đối chiếu, ghi mỗi CI có định danh, vị trí, phiên bản OS, ứng dụng phụ thuộc, backup, monitoring, hợp đồng và chủ sở hữu; với doanh nghiệp vừa tôi thích NetBox cho mạng/rack/IP và GLPI hoặc iTop cho asset, nhưng quan trọng nhất là quy trình cập nhật trong mỗi thay đổi. Tôi vẽ sơ đồ mạng ba lớp vật lý, VLAN, định tuyến và sơ đồ luồng ứng dụng, lưu trong Git để review. Tôi viết runbook theo thứ tự ưu tiên hệ thống P1/P2, mỗi runbook có lệnh cụ thể, tiêu chí thành công, rollback, escalation và ngày test gần nhất. Mật khẩu chuyển hết vào vault của công ty như Vaultwarden hoặc 1Password: mỗi người tài khoản riêng, MFA, phân quyền theo collection, audit log, xoay vòng và có quy trình break-glass niêm phong. Tôi nói rõ với quản lý rằng "chỉ tôi biết" là bus factor 1: công ty mất năng lực khi tôi vắng mặt, còn tôi bị kẹt vào vận hành, không nghỉ phép và khó phát triển; tài liệu hoá là việc bắt buộc để cả hai cùng an toàn.

> Senior tip: Đừng đo tài liệu bằng số trang mà bằng thời gian khôi phục giảm được. Hãy chọn hai hệ thống P1 rủi ro nhất, viết runbook, rồi **giao cho một đồng nghiệp chưa từng làm hệ thống đó thực hiện trong môi trường test**; chỗ nào họ tắc chính là chỗ tài liệu còn thiếu. Và hãy nhớ: vault có audit log và phương án break-glass còn quan trọng hơn việc vault dùng phần mềm nào.
`,
  follow: [
    'Bạn ưu tiên tài liệu hoá những hệ thống nào trước khi chỉ có 6 tuần bàn giao?',
    'Làm sao giữ CMDB và sơ đồ mạng không bị lỗi thời sau vài tháng?',
    'Vault dùng phần mềm nào phù hợp doanh nghiệp vừa, và bạn xử lý quyền truy cập khi có người nghỉ việc thế nào?'
  ],
  tags: ['CMDB', 'inventory', 'runbook', 'tài liệu', 'vault', 'password manager', 'bus factor', 'NetBox'],
  refs: [
    { type: 'doc', title: 'HashiCorp Vault Documentation', url: 'https://developer.hashicorp.com/vault/docs' },
    { type: 'doc', title: 'NIST SP 800-53 Rev 5 Security and Privacy Controls', url: 'https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final' }
  ]
},
{
  id: 'sysadmin-044',
  topic: 'sysadmin',
  level: 'senior',
  q: 'Một System Administrator có 4 năm kinh nghiệm quản trị server và mạng nội bộ muốn chuyển sang System Engineer hoặc Cloud Engineer trong 12 tháng. Bạn so sánh ba vai trò System Engineer, Cloud Engineer, DevOps/SRE, chọn kỹ năng cần học theo thứ tự ưu tiên, chứng chỉ nào đáng làm (RHCSA, RHCE, CCNA, AWS SAA, AZ-104) và lộ trình 12 tháng đo kết quả thế nào?',
  a: `**Tóm tắt:** System Admin thiên về giữ hệ thống chạy và xử lý sự cố thủ công; **System Engineer** thiết kế, tự động hoá và chuẩn hoá hạ tầng (Linux/Windows, mạng, Ansible, Git); **Cloud Engineer** đưa hạ tầng lên cloud có bảo mật, mạng, chi phí và IaC; **DevOps/SRE** là văn hoá và vai trò rộng hơn: CI/CD, observability, SLO, tự động hoá toàn bộ vòng đời. Lộ trình hợp lý: củng cố Linux + mạng + scripting, lấy một chứng chỉ nền (RHCSA hoặc CCNA), tự động hoá bằng Ansible/Git, học một cloud chính (AWS SAA hoặc AZ-104), làm 2–3 dự án thật đo được (giảm thao tác tay, thời gian patch, thời gian triển khai), sau 12 tháng nhắm vị trí System Engineer có nền cloud hoặc Cloud Engineer junior/mid. Đừng học dàn trải 5 chứng chỉ nửa vời.

### Hiểu nhanh
Hãy hình dung một nhà máy. System Admin là người bảo trì máy chạy, thay dây khi đứt, xử lý khi máy kẹt. System Engineer là người vẽ lại dây chuyền, chọn máy, viết quy trình để máy lắp và cấu hình được lặp lại. Cloud Engineer là người chuyển dây chuyền lên thuê hạ tầng của Amazon/Microsoft nhưng vẫn biết kiểm soát cổng vào, hoá đơn và dữ liệu. DevOps/SRE là cách cả công ty làm phần mềm nhanh mà ít sự cố: tự động kiểm thử, triển khai nhiều lần/ngày, đo độ tin cậy bằng SLO. Bạn không cần nhảy cóc; hãy đi từ chỗ giỏi nhất (hạ tầng) sang tự động hoá rồi cloud.

### Thuật ngữ (giải thích từ gốc)
- **System Engineer**: kỹ sư hệ thống, thiết kế và chuẩn hoá hạ tầng OS/mạng/ảo hoá, viết script/tự động hoá, quản lý thay đổi và tài liệu; ở nhiều công ty làm cả on-call.
- **Cloud Engineer**: kỹ sư triển khai và vận hành hạ tầng trên cloud (AWS/Azure/GCP), gồm mạng ảo, IAM, bảo mật, chi phí, hạ tầng dạng code (IaC) và dịch vụ managed.
- **DevOps**: tập hợp thực hành và văn hoá kết hợp phát triển và vận hành, nhấn mạnh tự động hoá pipeline CI/CD, hạ tầng dạng code, phản hồi nhanh, chia sẻ trách nhiệm.
- **SRE (Site Reliability Engineering)**: cách vận hành hệ thống như kỹ thuật phần mềm: đo độ tin cậy bằng SLO/SLI/error budget, tự động hoá công việc vận hành, giảm toil.
- **IaC (Infrastructure as Code)**: mô tả hạ tầng bằng file cấu hình (Terraform, CloudFormation, Bicep, Ansible) đặt trong Git để tạo, thay đổi, review và rollback được.
- **Configuration management**: quản lý cấu hình mong muốn của máy chủ bằng công cụ như Ansible/Puppet/Chef, chạy lặp lại vẫn ra cùng kết quả (idempotent).
- **CI/CD**: Continuous Integration/Continuous Delivery hoặc Deployment — mỗi thay đổi code được tự động build, test và triển khai.
- **Observability**: khả năng hiểu trạng thái hệ thống qua metric, log, trace; không chỉ "có alert" mà trả lời được vì sao lỗi.
- **SLO/SLI/error budget**: mục tiêu mức dịch vụ, chỉ số đo thực tế và phần "ngân sách" lỗi được phép trước khi phải dừng tính năng để cải thiện độ ổn định.
- **RHCSA / RHCE**: chứng chỉ Red Hat Certified System Administrator (kỳ thi thực hành EX200) và Red Hat Certified Engineer (EX294, thực hành Ansible); làm tốt cho nền Linux doanh nghiệp.
- **CCNA 200-301**: chứng chỉ Cisco Certified Network Associate, nền tảng mạng và thiết bị Cisco; hữu ích cho vai trò có nhiều mạng.
- **AWS SAA-C03 / AZ-104**: AWS Certified Solutions Architect – Associate và Microsoft Certified: Azure Administrator Associate; chứng chỉ thực hành kiến trúc/ quản trị cloud ở mức associate.

### So sánh ba vai trò
| Tiêu chí | System Engineer | Cloud Engineer | DevOps / SRE |
|---|---|---|---|
| Trọng tâm hằng ngày | Thiết kế, chuẩn hoá, xử lý sự cố hạ tầng on-prem/VM, mạng, backup | Dựng và vận hành hạ tầng trên cloud, IAM, mạng ảo, chi phí | Pipeline CI/CD, tự động hoá triển khai, observability, SLO, giảm toil |
| Kỹ năng lõi | Linux/Windows Server, ảo hoá, DNS/AD, switch/router, bash/PowerShell, Ansible | Nền tảng System Engineer + một cloud, Terraform, mạng cloud, bảo mật, cost | Thêm container/Kubernetes, coding (Python/Go/Java), CI/CD, Prometheus/Grafana, thiết kế hệ thống |
| Công cụ tiêu biểu | VMware, Windows/Linux, Ansible, Zabbix, NetBox | AWS/Azure, Terraform, CloudWatch, IAM, VPC | GitLab/Jenkins, ArgoCD, Kubernetes, OpenTelemetry, Terraform |
| Mặt trái | Dễ kẹt ở xử lý sự cố thủ công nếu không tự động hoá | Phức tạp về chi phí và bảo mật mây, nhiều dịch vụ mới liên tục | Yêu cầu nền code và hiểu sản phẩm; on-call, SLO có áp lực |
| Đường chuyển tiếp | Từ SysAdmin, là bước đệm tự nhiên nhất | Từ System Engineer có nền mạng/OS hoặc học cloud trực tiếp | Từ System Engineer/Cloud Engineer có code và tự động hoá tốt |

Nếu bạn thích công việc ổn định, làm chủ hạ tầng vật lý và mạng thì System Engineer on-prem là hướng gần nhất. Nếu muốn làm với cloud và cơ hội lương cao hơn ở nhiều công ty, đi từ System Engineer sang Cloud Engineer là đường thực tế. Nếu bạn thích lập trình, muốn làm gần sản phẩm và sẵn sàng học nhiều thì tiến xa hơn sang DevOps/SRE sau khi đã vững tự động hoá.

### Thứ tự kỹ năng ưu tiên (và vì sao)
1. **Linux/Windows vững vàng**: OS là nền của mọi thứ; biết systemd, quyền, log, storage, network namespace, phân quyền, chứng chỉ TLS. Không vững OS thì Terraform hay cloud chỉ là học thuộc lệnh.
2. **Mạng đủ dùng**: subnet/CIDR, VLAN, DNS, DHCP, routing, firewall, NAT, TCP con trỏ nhanh hơn sự cố. CCNA là cách có hệ thống nhưng với Cloud Engineer còn cần thêm mạng cloud (VPC, subnet, security group, peering, VPN).
3. **Scripting và Git**: bash/PowerShell thành thạo, biết Python đọc/ghi file và gọi API; Git là bắt buộc vì mọi IaC/tài liệu đều nằm trong repo và làm việc nhóm qua pull request.
4. **Configuration management**: Ansible là lựa chọn phổ biến cho người xuất phát từ SysAdmin vì agentless (không cần cài agent trên mỗi máy) và dùng YAML dễ học; biết viết playbook idempotent, template, inventory.
5. **Một cloud và IaC**: chọn AWS hoặc Azure tuỳ thị trường và công ty; học qua chứng chỉ associate, nhưng song song phải dùng Terraform để dựng lại chính hạ tầng đó.
6. **Container và CI/CD căn bản**: Docker, build image, chạy container, đưa code qua pipeline đơn giản; Kubernetes để mức hiểu khái niệm trước, làm sâu nếu nhắm DevOps/SRE.
7. **Observability và bảo mật**: metric/log/alert có chủ ý, phân quyền tối thiểu (least privilege), secret management; đây là điểm phân biệt ứng viên senior với người chỉ biết click cloud.

### Chứng chỉ: chọn đúng, đừng lấy bằng mọi giá
| Chứng chỉ | Ai nên làm | Thời gian học ước tính (kinh nghiệm 4 năm) | Giá trị thực tế |
|---|---|---|---|
| RHCSA (EX200) | Muốn chứng minh nền Linux thực hành, làm on-prem/doanh nghiệp | 2–3 tháng luyện lab | Cao nếu bạn chưa có bằng chứng Linux; thi thực hành, không học tủ |
| RHCE (EX294) | Sau RHCSA, muốn chứng minh Ansible | 1,5–2 tháng | Có giá trị cho System Engineer tự động hoá; nên làm sau khi đã dùng Ansible thật |
| CCNA 200-301 | Làm nhiều mạng/on-prem hoặc cần nền mạng chắc | 2–3 tháng | Tốt cho SysAdmin muốn lên System Engineer; ít giá trị nếu chỉ làm cloud thuần |
| AWS SAA-C03 | Nhắm Cloud Engineer/DevOps, thị trường dùng AWS | 2–3 tháng | Bằng associate phổ biến, giúp vượt CV screening; hiệu lực 3 năm, cần tái chứng nhận |
| AZ-104 | Công ty dùng Microsoft/Azure, AD/Entra | 2–3 tháng | Đúng cho hướng Windows/AD/hybrid; theo cơ chế role-based của Microsoft, hiệu lực 1 năm và có thể gia hạn miễn phí bằng bài đánh giá online |

Nguyên tắc chọn: lấy **tối đa 2 chứng chỉ trong 12 tháng**, ưu tiên chứng chỉ thực hành phù hợp công việc hiện tại và thị trường tuyển dụng nơi bạn sống (đọc 20 tin tuyển dụng để xem họ đòi gì). Học xong chứng chỉ phải có dự án thật để chứng minh; chứng chỉ không thay thế được kinh nghiệm vận hành.

### Lộ trình 12 tháng có kết quả đo được
- **Quý 1 — Nền tảng và tự động hoá đầu tiên**: rà lại Linux/mạng, làm RHCSA hoặc CCNA (chọn một theo hướng); viết 3 script tự động hoá việc đang làm tay, đưa lên Git, viết README. Kết quả đo: một việc lặp (ví dụ kiểm tra dung lượng/backup) giảm từ 10 phút tay xuống lệnh 1 phút; có repo cá nhân đầu tiên.
- **Quý 2 — Ansible và hạ tầng dạng code**: học Ansible qua việc tự động hoá 10–15 server thật (tạo user, cấu hình SSH, cài agent, patch), viết playbook idempotent, chạy thử ở lab/VM trước; nếu chọn hướng Linux có thể thi RHCE cuối quý. Kết quả đo: thêm 1 server mới từ 1 ngày xuống 2 giờ; patch định kỳ giảm 50% thời gian.
- **Quý 3 — Cloud và Terraform**: chọn AWS hoặc Azure, học một dịch vụ mỗi tuần kèm lab, dựng lại hạ tầng mẫu bằng Terraform (VPC, subnet, firewall/security group, VM, IAM, backup); làm AWS SAA hoặc AZ-104 cuối quý. Kết quả đo: dựng lại môi trường dev bằng một lệnh trong 30 phút, xoá sạch khi không dùng để kiểm soát chi phí.
- **Quý 4 — Đóng gói thành hồ sơ và dự án**: chọn 2–3 dự án tiêu biểu, viết theo cấu trúc vấn đề – hành động – kết quả có số (ví dụ patch 40 giờ/tháng xuống 8 giờ, triển khai môi trường test từ 2 ngày xuống 1 giờ, 0 sự cố do thao tác tay trong 3 tháng); cập nhật CV/LinkedIn, luyện kể dự án và câu hỏi hệ thống; xin làm thêm việc có yếu tố thiết kế trong công ty hiện tại (dự án migration, chuẩn hoá backup, tự động hoá onboarding). Kết quả đo: 3 câu chuyện STAR có số, ít nhất 1 dự án có ảnh hưởng nhóm/công ty, sẵn sàng phỏng vấn System Engineer/Cloud Engineer.

### Ví dụ đời thực
Một SysAdmin 4 năm tuổi nghề quản lý 60 server ở doanh nghiệp sản xuất HƯ CẤU. Trước đây mỗi đợt patch hàng tháng mất khoảng 40 giờ công vì SSH từng máy, ghi chép Excel; thêm máy mới mất gần một ngày. Trong 12 tháng, anh chọn hướng System Engineer có nền cloud: quý 1 lấy RHCSA và viết script kiểm tra backup; quý 2 tự động hoá patch 45 server Linux bằng Ansible, chạy dry-run trước, patch giảm từ 40 giờ xuống 8 giờ/tháng; quý 3 học AWS, dựng môi trường dev bằng Terraform và lấy AWS SAA-C03; quý 4 triển khai thêm pipeline GitLab CI đơn giản để chạy kiểm tra cấu hình trước khi áp dụng. Kết quả đo được: patch 40 → 8 giờ/tháng, thêm server 1 ngày → 90 phút, 6 tháng không có sự cố do thao tác tay trên server mới; anh được điều chuyển thành System Engineer, sau đó phụ trách dự án đưa 15 server nội bộ lên cloud. Lưu ý: các con số này là kết quả đo của dự án thật và phải được ghi lại trước/sau khi làm, không phải con số ước lượng khi viết CV.

### Lỗi hay gặp
1. **Học chứng chỉ ly tuyến thực tế**: lấy 3–4 chứng chỉ nhưng chưa từng tự động hoá hay migration gì; phỏng vấn hỏi tình huống là lộ. Một chứng chỉ + một dự án thật tốt hơn bốn chứng chỉ.
2. **Chọn cloud trước khi vững OS/mạng**: học thuộc tên dịch vụ nhưng không hiểu subnet, DNS, quyền, log; khi sự cố không debug được.
3. **Không dùng Git**: playbook, script, Terraform để trên máy cá nhân hoặc chia sẻ qua chat; mất lịch sử, không review được, khó làm nhóm.
4. **Học Kubernetes quá sớm**: Kubernetes giải quyết bài toán của nhiều service container; chưa vững Docker/CI/CD thì học K8s rất tốn công mà ít dùng ngay.
5. **Không đo kết quả**: chỉ kể "em học Ansible", không nói trước/sau thế nào. Hãy ghi baseline (thời gian, tần suất lỗi, số thao tác tay) trước khi cải tiến.
6. **Đổi hướng liên tục**: tháng này AWS, tháng sau Azure, tháng sau Kubernetes; không đủ chiều sâu để làm việc thật hoặc trả lời phỏng vấn senior.
7. **Bỏ qua kỹ năng mềm**: System/Cloud Engineer phải làm việc với dev, bảo mật, mua sắm; viết tài liệu, trình bày phương án, thuyết phục quản lý rất quan trọng.
8. **Không tính chi phí khi học cloud**: để tài nguyên chạy 24/7 trong lab cá nhân gây hoá đơn bất ngờ; dùng free tier, tạo tự động rồi xoá, đặt cảnh báo ngân sách.

### Trả lời mẫu khi phỏng vấn
Tôi phân biệt ba vai trò theo trọng tâm và mức độ tự động hoá: System Engineer thiết kế, chuẩn hoá hạ tầng và tự động hoá vận hành; Cloud Engineer làm việc trên hạ tầng cloud với mạng ảo, IAM, bảo mật, chi phí và IaC; DevOps/SRE rộng hơn, gắn với CI/CD, observability, SLO và văn hoá làm việc giữa dev và vận hành. Từ một SysAdmin 4 năm, tôi sẽ không nhảy thẳng mà đi theo thứ tự: củng cố Linux và mạng, học scripting với Git, tự động hoá bằng Ansible trong công việc hằng ngày, rồi chọn một cloud làm chứng chỉ associate kèm Terraform. Trong 12 tháng tôi giới hạn tối đa hai chứng chỉ thực hành phù hợp thị trường như RHCSA hoặc CCNA trước, sau đó AWS SAA-C03 hoặc AZ-104; song song làm hai đến ba dự án đo được kết quả như patch từ 40 giờ xuống 8 giờ mỗi tháng hay thêm server từ một ngày xuống 90 phút. Tôi luôn ghi baseline trước khi cải tiến để chứng minh hiệu quả, và cuối năm tổng hợp thành ba câu chuyện có số liệu cho CV và phỏng vấn.

> Senior tip: Đừng cố chứng minh mình là Cloud Engineer bằng danh sách chứng chỉ; hãy đưa ra một dự án thật có số đo trước/sau và một quyết định thiết kế bạn phải giải thích. Ví dụ: "Tôi giảm patch từ 40 giờ xuống 8 giờ mỗi tháng bằng Ansible idempotent, có dry-run và rollback, và tôi giữ lại báo cáo trước/sau". Nhà tuyển dụng senior tin vào bằng chứng vận hành, không tin vào chứng chỉ treo tường.
`,
  follow: [
    'Nếu công ty bạn dùng Azure nhưng thị trường tuyển dụng lại chuộng AWS, bạn chọn chứng chỉ nào và vì sao?',
    'Bạn chứng minh kỹ năng gì khi chưa có kinh nghiệm làm cloud production?',
    'Khi nào nên đi sâu Kubernetes và khi nào chưa cần?'
  ],
  tags: ['career', 'System Engineer', 'Cloud Engineer', 'DevOps', 'SRE', 'RHCSA', 'CCNA', 'AWS SAA', 'AZ-104'],
  refs: [
    { type: 'doc', title: 'Red Hat Certified System Administrator', url: 'https://www.redhat.com/en/services/certification/rhcsa' },
    { type: 'doc', title: 'Red Hat Certified Engineer', url: 'https://www.redhat.com/en/services/certification/rhce' },
    { type: 'doc', title: 'AWS Certified Solutions Architect - Associate', url: 'https://aws.amazon.com/certification/certified-solutions-architect-associate/' },
    { type: 'doc', title: 'Microsoft Certified: Azure Administrator Associate', url: 'https://learn.microsoft.com/en-us/credentials/certifications/azure-administrator/' }
  ]
},
{
  id: 'sysadmin-045',
  topic: 'sysadmin',
  level: 'senior',
  q: 'Sau 4–6 năm làm SysAdmin, bạn đứng trước nhiều hướng: Infrastructure/Cloud Engineer, SRE–DevOps, Security (SOC/Blue team), IT Manager. Làm sao so sánh các hướng này theo công việc hằng ngày, kỹ năng, mặt trái và cách thử nghiệm trong 30 ngày để chọn hướng phù hợp mà không chạy theo trào lưu?',
  a: `**Tóm tắt:** Đừng chọn hướng theo tên gọi hay mức lương quảng cáo mà theo **ma trận ba trục**: bạn giỏi gì, bạn chịu được công việc hằng ngày nào, và thị trường nơi bạn sống cần gì. Hãy viết ra công việc điển hình của từng hướng trong một tuần bình thường, so sánh kỹ năng phải học, mặt trái (on-call, làm đêm, trách nhiệm pháp lý, họp hành, báo cáo) và lộ trình lương. Sau đó **thử 30 ngày** cho mỗi hướng ứng viên bằng một dự án nhỏ thật, phỏng vấn thử 3 người đang làm nghề, đọc 20 tin tuyển dụng ở địa phương và ghi nhật ký năng lượng/động lực hằng tuần. Quyết định sau khi có dữ liệu, không phải sau một video "nghề hot" hay lời khuyên của người không làm nghề đó.

### Hiểu nhu cầu trước khi nghĩ đến nghề
Nếu mục tiêu là **lương cao hơn trong 1–2 năm tới**: ưu tiên hướng có cầu tuyển dụng rõ ràng ở nơi bạn sống và kỹ năng chuyển tiếp gần với việc bạn đang làm nhất (System Engineer có nền cloud hoặc Security Blue team nếu bạn có nền mạng/hệ điều hành). Nếu mục tiêu là **cân bằng cuộc sống**: cân nhắc hướng ít on-call đêm hoặc có giờ hành chính rõ ràng, hỏi kỹ văn hoá on-call/quy trình trước khi nhận việc. Nếu mục tiêu là **làm chuyên sâu kỹ thuật**: đi theo track Individual Contributor (chuyên gia hạ tầng, cloud, security, SRE) thay vì sớm chuyển sang quản lý. Nếu mục tiêu là **thu nhập cao và ảnh hưởng quyết định**: IT Manager là bước vào quản lý, nhưng đòi hỏi kỹ năng con người, ngân sách, đàm phán và chịu trách nhiệm; làm chuyên môn giỏi không đủ.

### So sánh các hướng
| Hướng | Việc hằng ngày | Kỹ năng cốt lõi | Mặt trái cần biết | Hợp với ai |
|---|---|---|---|---|
| **Infrastructure / Cloud Engineer** | Thiết kế, tự động hoá hạ tầng on-prem hoặc cloud, migration, backup/DR, IaC, xử lý sự cố hạ tầng | Linux/Windows, mạng, Ansible/Terraform, một cloud, bảo mật cơ bản | On-call khi hạ tầng lỗi; học dịch vụ cloud mới liên tục; dễ bị cuốn vào migration đêm | Người thích hệ thống, ổn định, thích xây dựng và thấy kết quả vật lý/rõ ràng |
| **DevOps / SRE** | Pipeline CI/CD, tự động hoá triển khai, Kubernetes, observability, điều tra sự cố phức tạp, tối ưu độ tin cậy, giảm toil | Code (Python/Go/Java), Git, CI/CD, container/K8s, Terraform, Prometheus/Grafana, hiểu phát triển phần mềm | On-call gắt về độ tin cậy; áp lực SLO; phải làm việc với dev và chịu tiêu chuẩn code/tự động hoá cao | Người thích tự động hoá và lập trình, chịu được môi trường thay đổi nhanh, thích giải câu đố hệ thống |
| **Security (SOC / Blue team)** | Chia ca giám sát cảnh báo SIEM/EDR, phân tích sự cố, điều tra malware/phishing, hardening, vá lỗ hổng, viết playbook ứng cứu | Mạng, OS, log, MITRE ATT&CK, SIEM (Splunk/Sentinel/Elastic), quy trình ứng cứu, bằng chứng pháp lý | Có thể trực ca kể cả đêm/tết; nhiều cảnh báo nhiễu; trách nhiệm nặng khi bị rò rỉ dữ liệu; cần cập nhật luật/thông tư | Người cẩn thận, kiên nhẫn, thích điều tra, chịu được làm ca và yêu cầu tuân thủ |
| **IT Manager** | Lập kế hoạch, ngân sách, tuyển dụng, đánh giá nhân viên, đàm phán nhà cung cấp, báo cáo lãnh đạo, quản lý rủi ro và SLA | Giao tiếp, quản lý dự án, tài chính, đàm phán, hiểu đủ kỹ thuật để ra quyết định | Ít làm kỹ thuật sâu; họp nhiều; trách nhiệm cuối cùng khi đội hoặc hệ thống lỗi; đôi khi bị kẹt giữa lãnh đạo và nhân viên | Người thích tổ chức, giao tiếp, phát triển người khác và chấp nhận buông tay công cụ |

Ngoài bốn hướng trên còn chuyên ngành hẹp như DBA/Data platform, Network Security Engineer, Platform Engineer (nền tảng nội bộ cho dev), FinOps (tối ưu chi phí cloud). Chúng thường là biến thể của các hướng trên; hãy chọn sau khi thử nền tảng chung.

### Thử nghiệm 30 ngày: cách biết mình có hợp không
Mục tiêu của 30 ngày không phải thành thạo nghề mà là **có dữ liệu thật về việc hằng ngày và cảm nhận của bạn**. Với mỗi hướng ứng viên (chọn tối đa 2), làm các việc sau:
1. **Dự án nhỏ có sản phẩm**: Cloud Engineer thì dựng một hệ thống nhỏ bằng Terraform + backup + cảnh báo chi phí; SRE/DevOps thì làm pipeline CI/CD cho một app mẫu, thêm đo lường và một alert có ý nghĩa; Security thì dựng lab SIEM nhỏ thu log, viết 2 playbook ứng cứu (ví dụ phishing) và chạy thử; IT Manager thì viết đề xuất ngân sách cho một hạng mục thật (nâng cấp backup), phỏng vấn nhà cung cấp và trình bày một trang cho lãnh đạo giả định. Mục tiêu: có sản phẩm cụ thể cuối 30 ngày.
2. **Phỏng vấn 3 người đang làm nghề** (không phải người ngoài đang dạy nghề): hỏi ngày bình thường của họ ra sao, on-call thế nào, khó khăn nhất, điều gì khiến họ ở lại hoặc rời đi, 3 năm tới nghề này thay đổi gì. Ghi chú nguyên văn.
3. **Đọc 20 tin tuyển dụng** ở thành phố của bạn cho vai trò đó: đếm yêu cầu kỹ năng xuất hiện nhiều nhất, mức lương, số lượng tin remote/hybrid. Đây là dữ liệu thị trường thật, không phải cảm giác.
4. **Hỏi người trong công ty**: xin thử một phần việc của vai trò mục tiêu (một buổi trực cùng đội security, một việc trong dự án migration, một cuộc họp ngân sách). Cách này rẻ và sát thực tế nhất.
5. **Ghi nhật ký hằng tuần**: năng lượng sau khi làm dự án thử (cao/thấp), phần nào bạn thấy hứng thú, phần nào bạn né tránh. Cuối 30 ngày cho điểm 1–5 theo các tiêu chí: hứng thú, phù hợp kỹ năng hiện có, phúc lợi/giờ làm, phát triển 3–5 năm, rủi ro (on-call, trách nhiệm), cơ hội trong 12 tháng tới. Đừng để một tiêu chí (ví dụ lương) đè hết các tiêu chí khác — hãy tự cho trọng số phản ánh ưu tiên thật của bạn, nhất là khi có gia đình.

### Ví dụ đời thực
Ba SysAdmin 5 năm kinh nghiệm ở HƯ CẤU cân nhắc hướng đi. Người thứ nhất thích lab cloud, sau 30 ngày dựng được môi trường test bằng Terraform và thấy hứng thú với chi phí/bảo mật; chuyển sang Cloud Engineer, sau 18 tháng phụ trách migration và có lương tăng đáng kể. Người thứ hai thấy mình thích viết script và pipeline cho app mẫu hơn là quản trị thiết bị mạng, chọn SRE/DevOps nội bộ; ba tháng đầu khó vì phải học code và K8s, nhưng sau một năm đã chuẩn hoá được triển khai cho 5 team. Người thứ ba thích công việc điều tra và làm ca, tự nguyện thử một tháng trực cùng SOC đối tác: dù thấy cảnh báo đêm mệt, anh hợp với nhịp ca và quy trình, sau 30 ngày chọn Security Blue team. Cả ba đều dùng cùng một bảng điểm trọng số, ghi baseline kỹ năng và lưu sản phẩm 30 ngày làm bằng chứng khi phỏng vấn; không ai chọn theo video xu hướng.

### Lỗi hay gặp
1. **Chạy theo mức lương hoặc trào lưu**: nghe "SRE lương cao" nhưng ghét on-call và code, ba tháng sau kiệt sức. Hãy so sánh việc hằng ngày, không chỉ con số.
2. **Chọn hướng vì trái ngược với hiện tại mà không tận dụng nền**: bỏ hết kinh nghiệm 5 năm để làm lại từ đầu là mất lợi thế. System Engineer/Cloud hoặc Security từ nền SysAdmin là đường ngắn nhất.
3. **Không nói chuyện với người làm nghề**: chỉ đọc blog/quảng cáo khoá học; mặt trái (ca đêm, chứng từ, họp hành) chỉ người trong nghề kể được.
4. **Thử bằng video thay vì bằng việc**: xem khoá học cảm thấy thích nhưng thực tế công việc lặp lại khác hẳn. 30 ngày làm một sản phẩm nhỏ sẽ phân biệt rõ.
5. **Đánh giá thị trường bằng cảm giác**: không đọc tin tuyển dụng ở nơi mình sống, không hỏi mức lương thực tế; hoặc chỉ nhìn công ty lớn ở nước ngoài mà bỏ qua doanh nghiệp trong nước.
6. **Bỏ qua cuộc sống cá nhân**: on-call đêm, làm ca, dự án migration cuối tuần ảnh hưởng gia đình và sức khoẻ; hãy hỏi thẳng về lịch, tần suất, chế độ bù ca.
7. **Không tính quản lý IT là con đường riêng**: nhiều người nghĩ làm giỏi kỹ thuật sẽ tự động làm giỏi quản lý; thực tế cần học kỹ năng quản lý con người, ngân sách, đàm phán.
8. **Để quyết định treo mãi**: kéo dài việc "cân nhắc" nhiều năm mà không thử gì; hãy cam kết một thí nghiệm 30 ngày và đánh giá có kỷ luật.

### Trả lời mẫu khi phỏng vấn
Khi cân nhắc hướng đi sau nhiều năm làm SysAdmin, tôi so sánh ba thứ: công việc hằng ngày của từng hướng, kỹ năng và mặt trái của nó, và nhu cầu thực tế tại thị trường tôi sống. Tôi xem Infrastructure/Cloud Engineer là bước chuyển gần nhất vì tận dụng nền hệ điều hành và mạng của tôi; DevOps/SRE hấp dẫn nếu tôi đầu tư mạnh vào lập trình, CI/CD và observability; Security Blue team phù hợp nếu tôi chịu được làm ca và thích điều tra; IT Manager là hướng quản lý đòi hỏi kỹ năng con người và ngân sách, không tự động đến từ giỏi kỹ thuật. Tôi không chọn theo trào lưu mà chạy thử một dự án nhỏ 30 ngày cho mỗi hướng ứng viên, nói chuyện với ba người đang làm nghề, đọc 20 tin tuyển dụng ở địa phương và ghi nhật ký năng lượng. Sau đó tôi chấm điểm theo trọng số phản ánh ưu tiên của mình về hứng thú, kỹ năng hiện có, giờ làm và cơ hội 12 tháng tới. Cách làm này giúp tôi chọn dựa trên dữ liệu thay vì cảm giác.

> Senior tip: Đừng hỏi "nghề nào lương cao nhất" mà hỏi "công việc thứ Hai sáng tôi sẵn sàng làm trong 3 năm tới là gì". Một nghề lương cao 20% nhưng on-call đêm mỗi tuần sẽ nhanh chóng tiêu hết phần chênh lệch bằng sức khoẻ và thời gian; còn một hướng tận dụng được nền kinh nghiệm của bạn thường cho thu nhập tốt hơn trong 2–3 năm vì bạn tiến nhanh hơn.
`,
  follow: [
    'Nếu bạn thích công việc kỹ thuật nhưng cũng muốn thu nhập cao và ổn định, bạn cân nhắc Platform Engineer hay Security thế nào?',
    'Bạn thử xin một phần việc của vai trò mục tiêu trong công ty hiện tại thế nào để không mất lòng sếp?',
    'Khi gia đình phản đối vì on-call hoặc làm ca, bạn đưa ra cam kết nào và đánh giá lại sau bao lâu?'
  ],
  tags: ['career', 'định hướng', 'cloud', 'SRE', 'security', 'IT manager', '30 ngày']
},
{
  id: 'sysadmin-046',
  topic: 'sysadmin',
  level: 'senior',
  q: 'Bạn là SysAdmin của một công ty 120 người. Mỗi tuần bạn mất khoảng 6 giờ cho ba việc lặp lại: tạo tài khoản cho 5 người mới (Active Directory và vài máy Linux), kiểm tra job backup mỗi sáng, và gửi báo cáo dung lượng đĩa cho quản lý. Bạn nên tự động hoá bằng cách nào — PowerShell, bash hay Ansible — và làm sao đo được thời gian tiết kiệm để trình bày với quản lý mà không chỉ nói "em đã tự động hoá"?',
  a: `**Tóm tắt:** Tự động hoá chỉ nên áp dụng cho việc lặp lại, kiểm tra được và rủi ro thấp. Ghi lại tần suất, thời gian tay và lỗi để có baseline; chọn công cụ theo môi trường: bash cho Linux/cron, PowerShell cho Windows/Active Directory/Task Scheduler, Ansible khi nhiều máy cần cùng cấu hình. Mỗi script phải có log, exit code, dry-run, quyền tối thiểu và cách dừng/backup an toàn. Đo bằng thời gian trước/sau, lỗi và bảo trì; trình bày với quản lý dưới dạng giờ/tuần tiết kiệm, rủi ro giảm và phần việc vẫn cần con người — không chỉ "em đã viết script".

### Hiểu nhanh
Hãy tưởng một nhà hàng có 4 đầu bếp làm cùng một món 20 lần mỗi ngày. Cách tốt nhất không phải là nấu hơn nhiều mà là viết quy trình thành công thức, dùng dụng cụ đúng, chuẩn bị nguyên liệu và có kiểm tra chất lượng. Tự động hoá cũng vậy: là quy trình có kiểm tra, không chỉ là đoạn code. Script chạy tốt trên máy của bạn có thể thất bại trên production nếu đường dẫn, phiên bản, quyền hoặc dữ liệu đầu vào khác.

### Thuật ngữ (giải thích từ gốc)
- **Toil (việc lặp lại)**: công việc lặp lại, thủ công, dễ lỗi, không tạo giá trị mới; đo theo giờ/tháng và số lỗi, không chỉ cảm giác.
- **Idempotent (lặp nhiều lần vẫn ra cùng kết quả)**: chạy 1 lần hay 10 lần với cùng dữ liệu thì không tạo tài khoản trùng hay cấu hình sai; kiểm tra trước, bỏ qua hoặc cập nhật nếu đã có.
- **Dry-run (xem trước)**: script in việc sẽ làm mà không thay đổi gì; AD dùng -WhatIf, Ansible dùng --check, bash in lệnh rồi mới chạy.
- **Exit code và log**: 0 là thành công, khác 0 là lỗi; cron/Task Scheduler/monitoring dựa vào đó. Log ghi thời điểm, ai/dịch vụ chạy, đầu vào, từng bước và kết quả.
- **Least privilege (quyền tối thiểu)**: tài khoản chạy script chỉ có quyền cần, không dùng Domain Admin/root toàn thời gian; chỉ sửa đúng đối tượng.
- **Scheduling (lịch chạy)**: cron, systemd timer, Task Scheduler; tránh cao điểm, retry có giới hạn, cảnh báo khi không chạy hoặc chạy quá lâu.
- **Ansible**: công cụ cấu hình đa máy, agentless, playbook YAML; phù hợp nhiều máy cùng cấu hình, không nhất thiết cho một lệnh một máy. **PowerShell** mạnh với Windows/AD; **Bash** mạnh với Linux/file/cron.

### Chọn công cụ theo việc, không theo sở thích
| Việc | Cách phù hợp | Vì sao |
|---|---|---|
| Tạo tài khoản AD từ CSV | PowerShell (Import-Csv, New-ADUser, -WhatIf, try/catch) hoặc Ansible nếu đa nền | AD là dịch vụ Windows; Ansible hữu ích khi đồng thời cấu hình máy Linux/Windows |
| Tạo user Linux trên 3 máy | bash từng máy hoặc Ansible user module | Vài máy cùng cấu hình: Ansible giảm thao tác; lệnh đơn giản: bash đủ |
| Kiểm tra backup mỗi sáng | bash/cron hoặc PowerShell + Task Scheduler + monitoring | Kiểm tra đúng điều kiện (job, tuổi file, kích thước, log, restore mẫu) quan trọng hơn ngôn ngữ |
| Báo cáo đĩa nhiều máy | bash + cron/email hoặc Ansible gom dữ liệu | Nhiều máy: Ansible/monitoring gom tốt hơn; một máy: script lẽ thường |
| Cấu hình 50 server giống nhau | Ansible playbook/role | Lặp lại, review được, idempotent; tránh SSH tay 50 lần |

Một máy/một việc → script ngắn; nhiều máy/cùng cấu hình → Ansible; Windows/AD → PowerShell; Linux → bash. Việc chỉ xảy ra hai lần một năm có thể nên làm tay có checklist, vì tự động hoá có chi phí bảo trì.

### Ba ví dụ cụ thể
1. **Tạo 5 tài khoản từ CSV mỗi tuần.** CSV có username, fullname, dept, manager, groups. PowerShell đọc CSV, kiểm tra tài khoản đã tồn tại (Get-ADUser), nếu chưa tạo, nếu có rồi bỏ qua và ghi log. Chạy -WhatIf trước, thử một nhóm nhỏ, kiểm tra log/nhóm/quyền rồi mới chạy toàn bộ. Không đặt mật khẩu tĩnh trong script; dùng one-time password và bắt buộc đổi lần đầu. Với Linux, dùng useradd/adduser có kiểm tra id -u trước; nếu đồng bộ AD và Linux, hãy làm rõ nguồn sự thật (AD hay Entra ID/LDAP) để tránh hai nguồn lệch.
2. **Kiểm tra backup mỗi sáng.** Đừng chỉ kiểm tra "file có tồn tại": kiểm tra job exit code 0, file mới nhất trong khoảng hợp lý (ví dụ 26 giờ), kích thước trên ngưỡng, log không lỗi, và định kỳ restore thử một mẫu. Script ghi OK/FAIL kèm lý do và cảnh báo khi FAIL, quá ngưỡng tuổi hoặc không có file mới. Bẫy phổ biến: backup lỗi mà file cũ vẫn tồn tại; "có file" không đồng nghĩa "backup mới và sửa được".
3. **Báo cáo dung lượng đĩa.** Dùng df hoặc đếm theo mount, tính % đã dùng, liệt kê thư mục/ứng dụng chiếm nhiều (du trên thư mục cụ thể), cảnh báo 80% và 90%, gửi báo cáo gọn kèm tên thiết bị/mount. Nhiều server thì gom bằng Ansible/monitoring thay vì SSH từng máy.

~~~bash
#!/usr/bin/env bash
set -euo pipefail
THRESHOLD=90
df -P -x tmpfs -x devtmpfs | awk -v t="$THRESHOLD" 'NR>1 { gsub("%","",$5); if ($5+0 >= t) print "CANH BAO: " $1 " " $3 "/" $2 " (" $5 "%)" }'
~~~
Block cảnh báo phân vùng vượt 90% và thoát mã khác 0 để scheduler/monitoring biết; thêm giới hạn thời gian nếu máy nhiều phân vùng.

~~~text
# Tao tai khoan tu CSV, xem truoc khi chay
Import-Csv ./users.csv | ForEach-Object {
  if (-not (Get-ADUser -Identity $_.username -ErrorAction SilentlyContinue)) {
    New-ADUser -Name $_.fullname -SamAccountName $_.username -Enabled $true
  } else { "DA TON TAI: " + $_.username }
}
~~~
Minh hoạ ý tưởng; thêm -ErrorAction Stop/try/catch, nhóm/quyền theo chính sách và chạy -WhatIf khi cần xem trước.

### Quy trình an toàn và đo hiệu quả
Một quy trình gọn: (1) đo baseline hai tuần — giờ thực tế, số lần chạy, lỗi, thời gian chờ; (2) viết script nhỏ cho một việc, chạy trên test/copy hoặc vài đối tượng thật, có log/dry-run; (3) thêm kiểm tra từng bước, xử lý lỗi không dừng cả lô, exit code, cảnh báo và chạy lại an toàn; (4) chạy lịch bằng hệ thống quản lý, quyền tối thiểu, monitoring cho chính script và một người/runbook; (5) sau một đến hai tháng so baseline, trừ chi phí bảo trì, xem lỗi/tỷ lệ dùng lại, chia sẻ runbook và chỉ dừng việc tay khi script ổn định.

| Chỉ số | Cách đo | Ví dụ |
|---|---|---|
| Giờ tay/tuần | Ghi hai tuần, tính trung bình | 6 giờ/tuần |
| Giờ tự động/tuần | Thời gian script chạy cộng bảo trì/kiểm tra | 40 phút/tuần |
| Lỗi do tay | Số lỗi/sự cố do thao tác trước/sau | 2 lỗi/tháng → 0 |
| Thời gian khôi phục | Nếu script hỏng, mất bao lâu sửa | 30 phút có runbook |

Trình bày: "Trước khoảng 6 giờ/tuần và hai lỗi trùng mỗi tháng. Sau khoảng 40 phút/tuần gồm chạy 10 phút, bảo trì 20 phút, báo cáo 5 phút; backup kiểm tra tự động 5 phút/ngày. Tiết kiệm khoảng 320 phút/tuần (5,3 giờ/tuần, khoảng 250 giờ/năm theo 48 tuần làm). Rồi lợi ích còn lại: không lỗi trùng hai tháng, backup lỗi được phát hiện trong 15 phút thay vì lúc cần khôi phục." Nêu rõ phần còn lại cần con người: phê duyệt tài khoản, ngoại lệ, chính sách. Script không thay đổi trách nhiệm. Nếu tiết kiệm ít hơn dự kiến, nói thật và điều chỉnh; quản lý tin con số đo được hơn lời hứa.

### Ví dụ đời thực
HƯ CẤU có 120 người, khoảng 5 người mới mỗi tuần, ba máy Linux, backup file/DB và vài server file share. Trước đây đội mất khoảng 6 giờ/tuần, có hai lần tạo tài khoản trùng trong một tháng và một job backup lỗi không ai biết vì file cũ còn. Sau sáu tuần: PowerShell cho AD (CSV + -WhatIf + log + chạy lại an toàn), bash/cron cho backup (tuổi file, kích thước, log, cảnh báo, restore mẫu hằng tháng), bash/Ansible cho báo cáo đĩa nhiều máy. Kết quả: 6 giờ/tuần → khoảng 40 phút/tuần kể cả bảo trì; hai lỗi trùng ba tháng trước về không sau hai tháng; backup lỗi được phát hiện trong 15 phút; restore mẫu 45 phút và thành công. Quản lý thấy tiết kiệm khoảng 250 giờ/năm ước tính và rủi ro khôi phục giảm, đồng ý mở rộng hai việc khác. Con số phải lấy từ log thực tế; nếu bảo trì tăng, lợi ích ròng có thể nhỏ hơn.

### Lỗi hay gặp
1. Không có baseline thì không chứng minh được giá trị.
2. Tự động hoá việc một lần/đầu năm: chi phí bảo trì có thể cao hơn lợi ích.
3. Không idempotent: tài khoản trùng, cấu hình chồng lên nhau, chạy lại gây hỏng.
4. Không dry-run/log/exit code: lỗi âm thầm, cron không gửi mail, script chết không ai biết.
5. Chạy bằng admin/root/Domain Admin: một lỗi có thể phá huỷ nhiều hệ thống; dùng quyền tối thiểu.
6. Mật khẩu/secret trong script: lộ khi chia sẻ file/log; dùng vault/quản lý secret.
7. Không kiểm tra dữ liệu đầu vào: CSV thiếu cột/tên trùng/định dạng sai tạo tài khoản sai.
8. Không có rollback/backup trước khi thay đổi và không kiểm tra sau khi chạy.
9. Không monitor chính automation: script chết im lặng; cần cảnh báo "không có báo cáo mới" và heartbeat.
10. Không chia trách nhiệm/runbook: người khác không sửa được; không đo hiệu quả sau hai ba tháng.

### Trả lời mẫu khi phỏng vấn
Tôi bắt đầu bằng việc đo và chia việc lặp lại thành từng bước, ghi tần suất, thời gian tay, lỗi và rủi ro. Rồi chọn công cụ theo môi trường: PowerShell cho Active Directory/Windows, bash cho Linux và cron/systemd timer, Ansible khi nhiều máy cần cùng cấu hình. Mỗi script tôi làm idempotent, có dry-run, log, exit code và quyền tối thiểu; trước khi chạy toàn bộ tôi thử trên một nhóm nhỏ và kiểm tra kết quả. Để đo hiệu quả, tôi so thời gian tay trước/sau trên cùng công việc, tần suất lỗi và thời gian bảo trì; ví dụ sáu giờ/tuần giảm còn khoảng bốn mươi phút/tuần kể cả bảo trì, lỗi tạo trùng từ hai mỗi tháng về không, và backup lỗi được phát hiện trong mười lăm phút. Khi trình bày với quản lý, tôi đưa giờ tiết kiệm, chi phí bảo trì, rủi ro giảm và phần việc vẫn cần con người phê duyệt; tôi không chỉ nói đã tự động hoá mà chứng minh bằng log và kết quả.

> Senior tip: Đừng tự động hoá để người ta tưởng bạn giỏi; hãy tự động hoá để cả hệ thống tin vào số liệu và không ai phải làm lại tay. Mỗi script đáng tin có baseline, log/exit code và một cách dừng an toàn. Nếu không đo được trước/sau, hãy coi như chưa tự động hoá.
`,
  follow: [
    'Bạn sẽ làm gì nếu script chạy ổn nhưng không có ai chịu trách nhiệm khi nó hỏng sau 6 tháng?',
    'Khi nào bạn chọn Ansible thay vì một script bash/PowerShell, và khi nào bạn biết là đã tự động hoá quá tay?',
    'Làm sao trình bày tiết kiệm thời gian khi phần lớn lợi ích là giảm rủi ro chứ không phải giờ?'
  ],
  tags: ['automation', 'PowerShell', 'bash', 'Ansible', 'toil', 'idempotent', 'backup', 'monitoring'],
  refs: [
    { type: 'doc', title: 'Ansible documentation', url: 'https://docs.ansible.com/ansible/latest/index.html' },
    { type: 'doc', title: 'PowerShell documentation', url: 'https://learn.microsoft.com/en-us/powershell/scripting/overview?view=powershell-7.4' }
  ]
},
{
  id: 'sysadmin-047',
  topic: 'sysadmin',
  level: 'lead',
  q: 'HƯ CẤU có 60 server, 20 host VMware, Active Directory, nhiều ứng dụng Windows/Linux, backup và storage, kênh WAN hiện tại. Sau 3 năm cần nâng cấp data center cũ. Ban lãnh đạo muốn "đi cloud" nhưng bạn thấy không nên lift-and-shift toàn bộ. Bạn đánh giá lift-and-shift so với re-platform (và các lựa chọn khác), đánh giá phụ thuộc/ứng dụng, thiết kế kết nối hybrid (VPN, AWS Direct Connect / Azure ExpressRoute), so sánh chi phí vận hành, rủi ro và kế hoạch cắt chuyển thế nào? Bạn trình bày ra sao để ban lãnh đạo chấp nhận?',
  a: `**Tóm tắt:** Di trú là bài toán danh mục ứng dụng và kinh doanh, không phải một lần "copy sang cloud". Hãy phân loại mỗi ứng dụng theo giá trị kinh doanh, mức độ thay đổi được phép, phụ thuộc dữ liệu/mạng/đăng nhập, mã hóa/licence và tuân thủ; rồi chọn rehost (lift-and-shift) khi cần nhanh và giữ nguyên, replatform khi dịch vụ managed hoặc cấu hình hiện đại giảm vận hành, refactor/chỉ tái thiết kế cho ứng dụng chiến lược, còn ứng dụng lỗi thời nên retire/retain. Đánh giá phụ thuộc, thiết kế kết nối hybrid hai kênh (VPN dự phòng, Direct Connect/ExpressRoute cho luồng lớn/độ trễ ổn định), so sánh TCO 3 năm gồm cả egress, licence, nhân sự, di trú và dual-run, nêu rủi ro và kế hoạch cắt chuyển theo đợt với pilot, chạy song song, ngưỡng go/no-go, rollback và tối ưu sau khi đi. Trình bày bằng kịch bản rủi ro/chi phí/kỳ vọng, không bằng từ khóa "cloud".

### Hiểu nhanh
Hãy hình một nhà máy có nhiều dây chuyền. "Lift-and-shift" là chuyển cả dây chuyền sang thuê nhà mới, giữ nguyên máy móc và cách vận hành: nhanh, nhưng vẫn mang theo lỗi thời, chi phí điện/nhân sự và những chỗ không hiệu quả. "Re-platform" là cùng ý tưởng sản phẩm nhưng nâng công nghệ (ví dụ database managed, lưu trữ đối tượng, container/managed service) để giảm vận hành và mở rộng; thường phải sửa code/cấu hình. "Refactor" là thiết kế lại phần lõi cho phù hợp cloud/mô hình mới; giá trị cao nhưng rủi ro và thời gian lớn. Không phải ứng dụng nào cũng cần cách này; có ứng dụng nên nghỉ, có nên giữ ở on-prem vì dữ liệu/độ trễ/licence, và có nên mua dịch vụ khác (repurchase). Mục tiêu là tối ưu toàn bộ danh mục và rủi ro, không phải tối ưu từng máy.

### Thuật ngữ (giải thích từ gốc)
- **Rehost / lift-and-shift**: di chuyển ứng dụng/hạ tầng gần như nguyên vẹn sang cloud (VM, cấu hình, ảo hoá tương tự). Nhanh, ít thay đổi code, nhưng giữ đúng chi phí/nhân sự/điểm yếu hiện tại và đôi khi tốn kém hơn nếu chạy 24/7.
- **Replatform**: thay một lớp công nghệ (database managed, storage, message service, OS/container) mà không viết lại toàn bộ ứng dụng; giảm vận hành/tăng khả năng mở rộng, cần đánh giá tương thích và test.
- **Refactor**: sửa kiến trúc/code để tận dụng cloud (service, tự động hoá, serverless/queue...). Giá trị cao, chi phí/rủi ro cao; chỉ nên cho ứng dụng chiến lược hoặc nơi lợi ích rõ.
- **Repurchase / retire / retain**: mua dịch vụ tương tự từ vendor khác, ngừng dùng ứng dụng, hoặc giữ on-prem vì lý do dữ liệu/độ trễ/licence/chi phí. Bảy khung 7R thường gồm rehost, replatform, repurchase, refactor, retire, retain (và sometimes relocate).
- **TCO 3 năm**: tổng chi phí trên 3 năm gồm phần cứng/năng lượng/lạnh/kho, licence, nhân sự vận hành, bảo trì/DR, di trú, đào tạo, so với compute/lưu trữ/mạng/egress/licence cloud/support, kèm chi phí 2 lần chạy và tối ưu. Không chỉ so giá máy ảo.
- **Egress (dữ liệu ra ngoài)**: chi phí truyền dữ liệu từ cloud ra internet/đối tác/địa bàn khác; thường bị bỏ sót khi ước tính. Ứng dụng trao đổi dữ liệu lớn/lưu trữ nên tính riêng.
- **Direct Connect / ExpressRoute**: kết nối dedicated/privatelink từ data center lên cloud, băng thông/độ trễ ổn định hơn internet, nhưng có lead time, chi phí cố định và cần kênh dự phòng. **Site-to-site VPN** qua internet linh hoạt/rẻ hơn, phù hợp luồng nhỏ/dự phòng, nhưng phụ thuộc internet/độ trễ. **Transit Gateway / VNet peering** là điểm kết nối giữa các VPC/VNet và on-prem; **private endpoint** truy cập dịch vụ managed qua mạng private thay vì public internet.
- **RTO/RPO**: RTO là thời gian khôi phục tối đa, RPO là mức dữ liệu mất tối đa được chấp nhận. Kế hoạch cắt chuyển phải khớp hai con số này, không chỉ "một buổi tối".
- **Cutover / parallel run / rollback**: cắt chuyển là thời điểm chuyển traffic/quyền truy cập sang mới; chạy song song là hai bên cùng hoạt động một thời gian để so sánh; rollback là quay về cũ nếu tiêu chí thất bại. Dual-run tốn chi phí hai lần nhưng giảm rủi ro.
- **Application portfolio / dependency map**: danh sách ứng dụng với chủ sở hữu, người dùng, giao dịch, phụ thuộc app/app, database, file, AD/Entra ID, DNS, chứng chỉ, backup/DR, licence/EOL. Dependency map giúp biết thay một lớp ảnh hưởng ứng dụng nào.

### Lift-and-shift hay re-platform? Phân loại theo ứng dụng
| Tiêu chí | Rehost (lift-and-shift) | Replatform |
|---|---|---|
| Thời gian/rủi ro thay đổi | Nhanh, ít sửa code | Trung bình, cần test tương thích |
| Vận hành sau đi | Giữ mô hình hiện tại, có thể còn kém hiệu quả | Dịch vụ managed giảm vận hành, nhưng cần hiểu hạn chế |
| Chi phí 3 năm | Thường cao nếu chạy 24/7/già; tiết kiệm nếu cần nhanh | Có thể thấp hơn về vận hành/nhân sự, nhưng có phí license/service và sửa đổi |
| Phù hợp | Ứng dụng ưu tiên khẩn, ít thay đổi, dữ liệu/độ trễ ổn định | Ứng dụng có thể nâng một lớp, có đội kỹ thuật, cần giảm vận hành |
| Rủi ro | Mang theo lỗi thời/giấy tờ/chi phí | Tương thích, hiệu năng, licence, thay đổi cấu hình |

Quy tắc thực dụng: ưu tiên rehost cho nhóm khẩn/ít thay đổi để giảm rủi ro và có tiến bộ; replatform cho nhóm có nhiều máy/dịch vụ managed phù hợp và tận dụng được; refactor chỉ khi có lý do kinh doanh rõ (chi phí, năng suất, tính mới); retire/retain cho ứng dụng lỗi thời/đồng bộ ngành. Một dự án nên có nhiều đợt, không một cách duy nhất cho tất cả. Cần hỏi: ứng dụng này kiếm/giữ được bao nhiêu doanh thu, ai chịu trách nhiệm, thay đổi code có được duyệt, dữ liệu có ràng buộc pháp lý/khẩn, licence có cho cloud không, và nếu chạy 3 năm thì bao nhiêu?

### Đánh giá phụ thuộc và ứng dụng
Bước đầu là tạo danh mục ứng dụng và bản đồ phụ thuộc, không tin một file Excel cũ. Dùng discovery/CMDB, công cụ giám sát/APM, lưu lượng mạng, phỏng vấn chủ sở hữu và phân tích log/backup để biết: người dùng/số lượng, giao dịch/đặc điểm, phụ thuộc app-database-file, AD/Entra ID và chứng chỉ, DNS/tên miền, firewall/VPN, job batch, backup/DR, yêu cầu dữ liệu/nhạy cảm, licence/EOL, và ai có quyền thay đổi. Đánh giá theo ma trận: giá trị kinh doanh × mức độ thay đổi được phép × rủi ro kỹ thuật × chi phí/di trú. Ứng dụng P1/chi tiết thanh toán hoặc dữ liệu khách hàng cần thận trọng hơn; ứng dụng nội bộ ít dùng có thể retire/rehost nhanh. Nhớ phụ thuộc "ngầm": job chạy trên server A gọi server B, certificate dùng chung, license theo số máy, storage dành cho backup, DNS nội bộ, và người vận hành đã quen một quy trình. Bản đồ phụ thuộc nên có chủ sở hữu và cập nhật, nếu không cắt chuyển sẽ sót.

### Kết nối hybrid: VPN, Direct Connect/ExpressRoute
Mô hình tối thiểu là **hai kênh**: site-to-site VPN qua internet cho luồng điều phối/dự phòng và một kết nối dedicated/privatelink (Direct Connect/ExpressRoute) cho luồng lớn, database, truyền định kỳ. VPN nhanh triển khai, rẻ hơn, nhưng độ trễ/băng thông phụ thuộc internet và có thể dao động; Direct Connect/ExpressRoute cho băng thông/độ trễ ổn định hơn nhưng cần lead time, chi phí cố định, thiết bị/đường dẫn và thường cần VPN dự phòng. Đừng chỉ một đường duy nhất: thiết kế HA (hai site/đường dẫn, BGP/routing, failover test), tính băng thông theo đỉnh không chỉ trung bình, kích thước database/backups, DNS nội bộ/xuây hiện tên giữa hai miền, routing/firewall/NAT, và chống vòng/partition. Dịch vụ managed nên dùng private endpoint/private link để không đi public internet; nếu cần truy cập dịch vụ ngoài cloud, cân nhắc egress/điểm thoát. Ưu tiên mô hình "cloud private + on-prem connected" cho dữ liệu nhạy cảm, và đo lường độ trễ/tỉ lệ lỗi thực tế sau khi đi, không chỉ đo trên mạng lab.

~~~flow
title: Song song on-prem và cloud khi di trú
dir: TB
onprem[(Data center on-prem)]
vpn[Site-to-Site VPN]
dx[DX / ExpressRoute]
cloud[(VPC / VNet cloud)]
app[Ung dung va database]
backup[Nha mat va DR]
onprem -> vpn: thoi tao va du lieu
vpn -> cloud: ket noi du phong
dx -> cloud: luong lon, do truc
cloud -> app: chay va luu du lieu
onprem -> backup: ban sao trong khoang chuyen
backup -> cloud: khao sat va phuc hoi
~~~
Sơ đồ minh hoạ hai kênh và luồng dữ liệu; trong thực tế cần HA/đường dự phòng, phân vùng firewall và quy trình xử lý khi một kênh mất.

### Chi phí vận hành: so sánh 3 năm, không so giá máy
| Hạng mục | On-prem 3 năm (điểm) | Cloud 3 năm (điểm) | Ghi chú |
|---|---|---|---|
| Nền tảng và licence | 30 | 20 | Licence Windows/SQL/ảo hoá có thể đổi theo mô hình cloud; kiểm tra mobility |
| Tính toán và lưu trữ | 25 | 40 | Cloud tính theo dùng/tháng; cần rightsizing, reserved/savings, storage tiers |
| Nhân sự vận hành | 25 | 15 | Giảm thủ công nhưng cần cloud/automation/đào tạo |
| Mạng, băng thông, egress | 5 | 12 | Egress và kết nối dedicated có thể lớn; tính theo dữ liệu thực |
| Di trú, đào tạo, 2 lần chạy | 8 | 8 | Dual-run/pilot có thể cao hơn dự kiến; chưa gồm đầy đủ |
| Dự phòng/DR | 7 | 5 | DR cloud có thể rẻ hơn hoặc tốn hơn tùy mô hình |
| **Tổng** | **100** | **100** | Ví dụ giả định để minh hoạ cách so sánh, không phải báo giá |

Đây là ví dụ giả định, không phải báo giá: số điểm phải thay bằng báo giá, lịch sử hóa đơn và tuyên bố của nhà cung cấp. Các chi phí dễ bỏ sót: egress, transfer vào/ra, backup/DR ngoài, licence/SQL, hỗ trợ 24/7, nhân sự mới, đào tạo, dual-run, chi phí tối ưu sau đi, và rủi ro tăng giá/đổi gói. Ngược lại on-prem có chi phí tăng phần cứng, năng lượng/lạnh, kho, maintenance và nhân sự kỳ cựu. Hãy tính 3 năm (và cảnh báo 5 năm nếu hợp đồng dài), gắn chi phí theo ứng dụng/môi trường (showback) và đặt ngân sách cho tối ưu sau đi. Nếu cloud đắt hơn ở kịch bản xấu, nêu rõ điều kiện: tần suất dùng, tỷ lệ lưu trữ, egress, chế độ on-call, và cách giảm (reserved/savings, shutdown môi trường test, storage tier, tự động hoá).

### Rủi ro và cách giảm
- **Egress/chi phí phát sinh:** đo lưu lượng thật, đặt ngân sách/cảnh báo, tránh copy dữ liệu lớn qua internet khi không cần, dùng kết nối dedicated cho luồng lớn, review mỗi tháng.
- **Độ trễ/tính sẵn sàng:** đo ứng dụng mấu chốt qua hai kênh, đặt ngưỡng, dùng DNS/load balancing phù hợp, test failover, không giả định internet như đường dedicated.
- **Tuân thủ/dữ liệu:** xác định nơi lưu/số hoá/licence, yêu cầu pháp lý/khẩn, encrypt, phân quyền, log; với dữ liệu nhạy cảm, giữ on-prem hoặc vùng phù hợp và có pháp nhân/dữ liệu lokal theo quy định.
- **Licence/ảo hoá:** kiểm tra điều kiện licence khi chạy cloud/virtual, license mobility, số core/guest, và thuê bao; đừng giả định "cùng giá".
- **Nhân sự/kỹ năng:** đào tạo vận hành cloud/IaC/giám sát, có runbook và đối phó sự cố; không chuyển toàn bộ cho team chưa học.
- **Sự cố nhà cung cấp:** có plan B/DR, không phụ thuộc một vùng/đường dẫn, biết thời gian hỗ trợ và SLA, phối hợp contact.
- **Lock-in:** tránh phụ thuộc duy nhất một dịch vụ riêng nếu có thể; trừ khi lợi ích rõ; ghi chú export/định dạng và chi phí rời đi.
- **Cắt chuyển thất bại:** có pilot, chạy song song, ngưỡng go/no-go, rollback, dữ liệu đối chiếu, truyền thông và hypercare.

### Kế hoạch cắt chuyển theo đợt
1. **Nguyên tắc và phạm vi:** chọn mục tiêu kinh doanh (giảm chi phí, tăng linh hoạt, đáp ứng quy định), tiêu chí thành công, phạm vi/danh sách ứng dụng, và những gì không đi trong đợt này.
2. **Pilot:** một ứng dụng ít rủi ro nhưng representative; đo độ trễ, lỗi, chi phí, vận hành; dùng kết quả để điều chỉnh mô hình/kết nối.
3. **Đợt theo phụ thuộc:** nhóm theo domain/chủ sở hữu/phụ thuộc, từ ít quan trọng đến P1; mỗi đợt có ngày, cửa sổ, owner, tiêu chí go/no-go và rollback. Không big-bang toàn bộ nếu có thể.
4. **Chuẩn bị:** di chuyển dữ liệu (dump/restore, đồng bộ nếu cần), IP/tên/DNS/chứng chỉ, firewall/routing, quyền/AD/Entra, monitoring/backup, chạy test hồi quy và giao dịch thử; hạ TTL DNS trước, kiểm tra cache/giải phóng tên.
5. **Cắt chuyển:** thông báo, bật song song, chuyển traffic theo kiểm soát, theo dõi lỗi/độ trễ/giao dịch, có người trực và quy trình dừng/quay lại; không chốt xong khi chưa đối chiếu dữ liệu và nghiệp vụ.
6. **Sau cắt:** hypercare, xử lý lỗi, tối ưu chi phí/hiệu năng, viết runbook, cập nhật CMDB/tài liệu, chia sẻ bài học. Giữ môi trường cũ đủ lâu để rollback/so sánh, nhưng có kế hoạch dọn/trang bị.

~~~text
CHECKLIST CUTOVER MOI DOT
- Chi muc, owner, thoi gian, nguyen cap va quy che rollback da duyet
- Du lieu: ban sao, kiem tra tinh toan/dong, kiem tra khop voi on-prem
- DNS/IP/chung cai/firewall/routing/da cau hinh va thu nghien
- Auth/AD/Entra, quyen, account service, secret vault
- Monitoring/alert/backup/DR va ngưỡng go/no-go
- Chay song song, giao dich thử, so ket qua, nhan vien truc
- Rollback: dieu kien, ai quyet dinh, thoi gian mong muon
- Post-cutover: hypercare, log, update runbook/CMDB, don môi trường cuu
~~~
Danh sách này là đầu ra cần có trước khi bấm cắt chuyển; thiếu mục nào thì coi là chưa sẵn sàng.

### Ví dụ đời thực
HƯ CẤU có 60 server/20 host VMware, AD, 12 ứng dụng trọng yếu, backup/storage và WAN hiện tại. Ban lãnh đạo muốn đi cloud trong 3 năm. Nhóm lập danh mục 18 ứng dụng: 3 ứng dụng chiến lược cần replatform (database managed, lưu trữ đối tượng, pipeline tự động), 30 server/host cho ứng dụng ít thay đổi rehost, 10 ứng dụng/lần chốt retire hoặc giữ on-prem vì dữ liệu/độ trễ/licence, và 5 ứng dụng cần nghiên cứu thêm. Pilot một ứng dụng nội bộ với VPN + dedicated/ExpressRoute dự phòng, đo độ trễ/lưu lượng/chi phí; sau đó 3 đợt theo phụ thuộc, mỗi đợt có chạy song song và rollback. Đầu năm hai, một đợt gặp lỗi DNS/chứng chỉ nên rollback một phần; đợt sau đã có checklist và chạy ổn. Kết quả: giảm vận hành thủ công, rút ngắn thời gian dựng môi trường mới, TCO 3 năm được tối ưu sau khi rightsizing/reserved; một số chi phí egress/2 lần chạy ban đầu cao hơn dự kiến, nên nhóm tách riêng và báo cáo minh bạch. Kết quả đo phải ghi rõ phạm vi, thời điểm và giả định; không kể "cloud rẻ hơn" nếu chưa có dữ liệu.

### Lỗi hay gặp
1. Lift-and-shift toàn bộ mà không đánh giá: giữ lỗi thời/chi phí cao, không tối ưu.
2. Chỉ tính compute/storage, bỏ egress, licence, dual-run, đào tạo, chi phí tối ưu.
3. Không có bản đồ phụ thuộc, sót job/certificate/licence/backup/DNS.
4. Một kênh duy nhất (chỉ VPN hoặc chỉ dedicated) không có dự phòng/test failover.
5. Big-bang cắt chuyển không có pilot/ngưỡng go/no-go/rollback.
6. Không chạy song song/đối chiếu dữ liệu, cắt traffic khi chưa chắc.
7. Đánh giá bằng lời nhà cung cấp thay báo giá/lịch sử dùng thật.
8. Không chuẩn bị nhân sự/runbook, biến sự cố cloud thành khủng hoảng.
9. Không tối ưu sau đi: giữ cấu hình on-prem, không rightsizing/reserved/storage tier.
10. Không cập nhật tài liệu/CMDB và không đo kết quả so với mục tiêu ban đầu.

### Trả lời mẫu khi phỏng vấn
Tôi không coi đây là một lần di trú mà là danh mục ứng dụng và quyết định theo từng ứng dụng. Tôi sẽ phân loại theo giá trị kinh doanh, mức thay đổi được phép, phụ thuộc dữ liệu/mạng/đăng nhập/licence, rồi chọn rehost cho nhóm khẩn/ít thay đổi, replatform cho nhóm có thể dùng dịch vụ managed, refactor chỉ khi có lý do rõ, và retire/retain cho ứng dụng lỗi thời. Tôi đánh giá phụ thuộc bằng discovery/CMDB/phỏng vấn và lưu lượng mạng, thiết kế hai kênh hybrid: VPN dự phòng và Direct Connect/ExpressRoute cho luồng lớn/độ trễ ổn định, có HA và test failover. Tôi so sánh TCO 3 năm gồm egress, licence, nhân sự, di trú và dual-run bằng báo giá/lịch sử thật, nêu rủi ro và kế hoạch cắt chuyển theo đợt: pilot, chạy song song, ngưỡng go/no-go, rollback, hypercare và tối ưu sau đi. Khi trình bày ban lãnh đạo, tôi dùng kịch bản chi phí/rủi ro/kỳ vọng, không chỉ "cloud tốt hơn", và nêu rõ điều kiện nào cloud tốt/không tốt.

> Senior tip: Đừng bán "cloud" cho ban lãnh đạo; hãy bán một quyết định có điều kiện: ứng dụng nào, vì sao, chi phí 3 năm, rủi ro, rollback và cách đo. Một kế hoạch cắt chuyển tốt có pilot, ngưỡng go/no-go và khả năng quay về, không có gì là tuyệt đối.
`,
  follow: [
    'Nếu ban lãnh đạo chỉ chấp nhận lift-and-shift vì deadline, bạn trình bày đánh đổi nào và cách giảm rủi ro?',
    'Làm sao chọn giữa Direct Connect/ExpressRoute và VPN khi ngân sách hạn chế nhưng ứng dụng P1 rất nhạy độ trễ?',
    'Bạn đo thành công của di trú sau 12 tháng bằng chỉ số nào, không chỉ "đã chuyển"?'
  ],
  tags: ['cloud', 'migration', 'lift-and-shift', 'replatform', 'hybrid', 'Direct Connect', 'ExpressRoute', 'cutover', 'TCO'],
  refs: [
    { type: 'doc', title: 'NIST definition of cloud computing (SP 800-145)', url: 'https://csrc.nist.gov/pubs/sp/800/145/final' }
  ]
},
{
  id: 'sysadmin-048',
  topic: 'sysadmin',
  level: 'lead',
  q: 'HƯ CẤU có 4 nhân viên IT (2 helpdesk, 1 hệ thống/điện thoại, 1 quản lý/trợ lý) và 120 người dùng, 3 hệ thống trọng yếu. Bạn dẫn team 3–5 người: tổ chức ca/on-call, ưu tiên ticket, chỉ số MTTR/SLA/backlog và trình ban giám đốc đề xuất ngân sách hạ tầng bằng số liệu rủi ro/chi phí. Bạn tổ chức thế nào để đội vừa xử lý việc thường ngày vừa cải tiến, tránh burnout và biến dữ liệu thành quyết định?',
  a: `**Tóm tắt:** Với 3–5 người, lợi thế là gần gũi/linh hoạt, nghịch là mỗi người là điểm chết nếu quá tải. Hãy đặt ra dịch vụ rõ ràng (cấp, kênh, thời gian phản hồi/khôi phục), ma trận ưu tiên theo tác động × cấp bách, phân ca/on-call công bằng có bù và ngưỡng báo động, vòng đời ticket rõ từ tiếp nhận đến đóng/ghi kiến thức, và bộ chỉ số đo cả tốc độ, lợi ích, chất lượng và không chỉ một số. Quản lý công việc theo tải và xu hướng (backlog, aging, độ trễ, reopen), không tối ưu một trung bình. Với ban giám đốc, trình bày ngân sách như quản lý rủi ro: chi phí hiện tại, chi phí gián đoạn/rủi ro, các lựa chọn (làm gì/không làm/chương trình theo đợt), 3 năm TCO/ROI, điều kiện phê duyệt và chỉ số đo; kèm kế hoạch giảm tải/đào tạo để đội cải tiến mà không kiệt sức.

### Hiểu nhanh
Hãy tưởng một bếp nhà hàng chỉ có 4 đầu bếp. Menu/dịch vụ phải rõ (món nào nhận trong bao lâu, món nào cấp đặc biệt), đơn phải được sắp theo tác động (khách lớn/đặc biệt hay món đơn), ca trực phải fair và có người chịu trách nhiệm, và đầu bếp cần thời gian nâng cao/rà soát mà không phải làm thêm ngoài giờ mãi. Chỉ số như "bao nhiêu đơn/giờ" không đủ; cần biết đơn nào chậm, đơn nào lỗi lại, ca nào quá tải. Với IT, ticket là đơn, on-call là thủ trực khẩn, ngân sách là đặt hàng thiết bị/mở rộng, và ban giám đốc là "nhà đầu tư" cần bằng chứng rủi ro/chi phí, không cần giải thích thuật ngữ.

### Thuật ngữ (giải thích từ gốc)
- **ITIL 4**: khung thực hành quản trị dịch vụ IT; nhấn mạnh giá trị cho khách hàng, quy trình (sự cố/vấn đề/thay đổi), vai trò và cộng đồng. Không cần học thuộc; dùng tư duy "dịch vụ, người, quy trình, công cụ, đo lường".
- **Sự cố vs vấn đề vs thay đổi**: sự cố là dịch vụ ngừng/chạy kém; vấn đề là nguyên nhân gốc/cấu trúc có thể gây nhiều sự cố; thay đổi là can thiệp có kiểm soát (thêm server, patch, cấu hình). Trộn ba loại làm chậm khôi phục và che nguyên nhân.
- **Mức ưu tiên = tác động × cấp bách**: tác động là bao nhiêu người/hệ thống/doanh thu/tuân thủ bị ảnh hưởng; cấp bách là mức khẩn (đang gây lỗi, có phương án thay thế không). "Người ta gấp" không tự động là P1.
- **SLA/OLA/UC**: SLA cam kết với khách hàng/nội bộ; OLA cam kết giữa các nhóm/người hỗ trợ; UC là hợp đồng nền tảng (underpinning contract) với vendor/third party, quy định thời gian phản hồi/khôi phục của họ. Thiếu OLA/UC thì SLA đẹp trên giấy nhưng không ai chịu trách nhiệm phần chờ.
- **MTTA/MTTR/MTTD**: MTTA là thời gian nhận/ghi nhận sự cố; MTTR là thời gian khôi phục (hoặc sửa, tùy định nghĩa phải rõ); MTTD là thời gian phát hiện. Ba số này trả lời ba câu hỏi khác nhau; chỉ có MTTR dễ che giấu việc phát hiện muộn.
- **Backlog/aging**: backlog là số ticket đang mở; aging là tuổi ticket/đợt tồn. Backlog tăng không tự nguy hiểm nếu ticket P3/P4 hợp lý; ticket P1/P2 cũ hoặc ticket quá tuổi mới là cảnh báo. Đừng chỉ đếm số.
- **On-call/rotation**: ca trực định kỳ để xử lý sự cố ngoài giờ; fairness là chia đều tải/khoảng nghỉ, có bù ca/ngoài giờ và ngưỡng page. "Mọi người đều có ca" có thể bất công nếu người làm ca nhiều hơn/lo lắng nhiều hơn.
- **Escalation matrix**: ai được hỏi ở mức nào, khi nào, qua kênh nào; gồm L1 helpdesk → L2 hệ thống → người chủ hệ thống/vendor → quản lý/người phát ngôn. Không escalation muộn hay escalate cho từng việc nhỏ.
- **Runbook/knowledge base**: hướng dẫn có lệnh/kiểm tra/rollback cho việc lặp lại và KB để tự phục vụ; KB tốt giảm ticket, nhưng phải được cập nhật và dùng thật.
- **Service catalog**: danh sách dịch vụ/khách hàng, mức cam kết, kênh, thời gian phản hồi/khôi phục, phạm vi (điện thoại, tài khoản, máy, mạng, ứng dụng). Không có catalog thì mỗi trưởng/người đều tự quy định.
- **Single point of failure (SPOF)**: một thành viên/thiết bị/quy trình mà nếu hỏng là dừng nhiều thứ; với 4 người, "một người biết cả 3 hệ thống" là SPOF con người. Cần chủ sở hữu, cross-training, break-glass và tài liệu.
- **Risk register/TCO/ROI**: bảng rủi ro với khả năng/tác động/measures; TCO 3 năm gồm chi phí mua/dùng/vận hành/di trú; ROI/avoided loss so sánh chi phí can thiệp với rủi ro/giá trị bị mất. Với ban giám đốc, nêu kịch bản xấu và ngưỡng, không chỉ con số trung bình.

### Tổ chức team 3–5 người
1. **Vai trò và kỹ năng:** 2 helpdesk (L1: tiếp nhận, xác minh, hướng dẫn, leo thang), 1 hệ thống/điện thoại/mạng (L2: server, backup, lưu trữ, kết nối), 1 quản lý/trợ lý (quyết định, vendor, ngân sách, giao tiếp). Với 3 người, gộp có chủ đích; với 5 người, có thể tách chuyên gia. Đặt "chủ sở hữu" cho từng hệ thống trọng yếu và kỹ năng chính, nhưng không để một người là SPOF: cross-training, tài liệu, người dự phòng, quy trình hai người cho việc nhạy cảm nếu cần.
2. **Dịch vụ và kênh:** service catalog rõ: ai gửi ticket ở đâu (email/hotline/chatting/self-service), phạm vi, thời gian phản hồi/khôi phục theo mức ưu tiên, điều kiện ngoài giờ, và việc nào không thuộc phạm vi (ví dụ sửa tay app của vendor). Self-service/KB cho câu hỏi lặp lại; nhưng không dùng self-service để né người dùng phức tạp.
3. **Ca/on-call:** chia đều theo số tuần/số vụ và tải thực tế, có bù ca/ngoài giờ theo quy định; hạn chế page không cần thiết, escalation rõ, runbook và người trực thứ hai cho sự cố lớn; với 4 người, không thể "follow-the-sun" nên chọn khung giờ và ngày nghỉ bù. Theo dõi tải ca, số page, thời gian phản hồi, và dấu hiệu kiệt sức (qua 1-1, dữ liệu, không chỉ cảm giác). Có buổi rà soát ca hàng tháng và điều chỉnh; không dùng on-call để bù công việc thường ngày.
4. **Nhịp làm việc:** daily huddle ngắn (15 phút: ticket đang nào, rủi ro, người vắng), weekly review queue/ưu tiên, monthly metrics/cải tiến; block thời gian cho dự án/giữ ổn định/không chỉ xử lý ticket. Ghi runbook/KB sau mỗi sự cố lớn; post-incident review không quy lỗi, tập trung nguyên nhân/hành động và người chịu trách nhiệm. Handover khi nghỉ/đi công tác có checklist và người xác nhận.
5. **Năng lực và dự án:** với 4 người, dự án lớn phải được giảm ticket/thuê hỗ trợ/hoãn việc khác, không "làm thêm" vô hạn. Ưu tiên 2–3 cải tiến có tác động (backup/restore test, monitoring, tự động hoá, chuẩn hoá) và đo kết quả; đẩy lùi bằng dữ liệu, không bằng cảm giác.

### Ưu tiên ticket: ma trận và vòng đời
Tiếp nhận cần đủ thông tin: ai, hệ thống/ai dùng, thời điểm, lỗi cụ thể, ảnh hưởng (bao nhiêu người, có làm việc được không, dữ liệu/ngân sách/tuân thủ), đã thử gì, bằng chứng (màn hình/log/mã lỗi), kênh/đầu mối. Ghi vào ticket một lần, dùng mã lỗi/step, tránh "máy bị lỗi". Rồi phân loại và ưu tiên:

| Mức | Ví dụ tác động/cấp bách | Mục tiêu phản hồi/khôi phục (ví dụ) |
|---|---|---|
| P1 | Nhiều người/hệ thống trọng yếu ngừng, có ảnh hưởng doanh thu/tuân thủ, không có phương án tốt | Phản hồi ngay, kích hoạt on-call/escalation, giờ |
| P2 | Nhóm/hệ thống quan trọng có lỗi, có phương án tạm hoặc ảnh hưởng lớn | Trong giờ làm việc/on-call theo SLA, giờ |
| P3 | Ít người/hệ thống lỗi không chặn công việc, có workaround | Theo lịch, ngày |
| P4 | Yêu cầu/hỏi thông tin/improvements | Theo backlog, tuần/tháng |

Con số là ví dụ; phải khớp SLA/đồng thuận và năng lực team. Nguyên tắc: P1 do người có quyền/người chủ hệ thống quyết định escalation; P2 có thể leo thang nếu không xử lý trong hạn; P3/P4 không được chiếm ca P1. Lặp lại/lỗi lại cần đánh dấu vấn đề (problem) và hành động gốc, không chỉ sửa lại. Truyền thông cho người dùng theo mốc (đã nhận, đang xử lý, cần gì, ước lượng), không để im lặng. Thay đổi rủi ro cao (patch hệ thống, cấu hình mạng) phải qua quy trình thay đổi/freeze, không "sửa nhanh" cuốn theo ticket.

~~~flow
title: Vòng đời ticket và ưu tiên
dir: TB
intake[Nhận ticket va canh bao]
triage[Phan loai, anh huong, cap bac]
prio[Muc uu tien P1-P4]
assign[Phan cong L1/L2/chu so huu]
resolve[Xu ly, chuyen thong tin]
check[Dat sai / het han?]
close[Dong, xac nhan, ghi KB]
intake -> triage: mo ta, bang chung
triage -> prio: tac dong x cap bac
prio -> assign: theo kich thuat va ca
assign -> resolve: xu ly hoac leo thang
resolve -> check: xac nhan xong
check --> assign: leo thang/xu ly tiep
check -> close: xac nhan va dong
close -> intake: loi lai / suc don moi
~~~
Sơ đồ giúp người mới thấy chỗ nào cần quyết định và leo thang; trong thực tế cần mốc thời gian, người quyết định và log để audit.

### Chỉ số: đo để ra quyết định, không để báo cáo cho đẹp
| Chỉ số | Nói gì | Cạm bẫy |
|---|---|---|
| MTTA (thời gian nhận) | Team có phản hồi sự cố kịp không | Nhận nhanh nhưng chưa xác minh |
| MTTR (thời gian khôi phục/sửa) | Tốc độ phục vụ; định nghĩa rõ gồm thời gian chờ/vendor | Trung bình che giấu ca P1 rất chậm; phân loại theo mức |
| SLA attainment | % hợp đồng/mục tiêu đạt | Chỉ tính ticket được đóng; tính cả quá hạn/mở |
| Backlog & aging | Tồn kho việc; ticket cũ/mức cao | Nhiều ticket P3 không xấu; P1/P2 cũ mới đáng lo |
| Reopen rate | Chất lượng khôi phục/ghi nhận | Sửa tạm có thể giảm MTTR nhưng tăng reopen |
| First contact resolution / CSAT | Giải quyết ngay/niềm tin người dùng | Không phải mọi việc đều giải quyết ngay |
| Số page/on-call tải | Bền vững ca | Nhiều page không đồng nghĩa hiệu quả; phân tích nguyên nhân |
| Project vs run | Năng lực cải tiến | Chỉ đo run sẽ không thấy thiếu thời gian dự án |

Dùng phân vị/đo lẫn theo mức ưu tiên và kênh, xem xu hướng và mẫu (ví dụ 90th percentile, số ticket quá hạn P1/P2), không chỉ trung bình; gắn chỉ số với hành động (nếu aging P2 tăng, giảm WIP/leo thang/đổi ca). Đặt mục tiêu thực tế theo dữ liệu 3–6 tháng, điều chỉnh khi thay đổi quy mô, và tránh thưởng/đánh giá chỉ bằng MTTR vì khuyến khích sửa tạm/đóng vội. Đo cả chất lượng (reopen, CSAT, lỗi do thay đổi) và công bằng phân ca.

### Trình bày ngân sách cho ban giám đốc
Thu thập: chi phí hiện tại (phần cứng, licence, hỗ trợ, điện/nhà máy, nhân sự, backup/DR), chi phí gián đoạn/đội ngũ (doanh thu mất, overtime, SLA credit, mất khách/niềm tin, chi phí khôi phục), rủi ro (SPOF, backup chưa test, hết hỗ trợ/EOL, lỗ hổng vá, đơn máy/giấy phép, phụ thuộc một người/vendor) và cam kết khách hàng/đồng nghiệp. Rồi dựng 2–3 lựa chọn: (A) làm gì/không làm gì với rủi ro cụ thể, (B) tối thiểu (mất duy nhất/backup test/đổi chỗ cho một SPOF), (C) chương trình theo đợt (DR, monitoring, tự động hoá, đào tạo). Mỗi lựa chọn: chi phí 3 năm, rủi ro giảm, thời gian, owner, điều kiện phê duyệt, chỉ số đo. Dùng TCO/avoided loss và kịch bản xấu, nêu rõ giả định; không hứa tiết kiệm không đo được. Đề xuất theo đợt/pilot để giảm rủi ro, có ngân sách dự phòng và cơ chế review. Trình bày bằng ngôn ngữ kinh doanh (rủi ro gián đoạn, chi phí/khách hàng, tuân thủ), không thuật ngữ kỹ thuật thuần; kèm một trang tóm tắt và phụ lục. Nếu ngân sách bị cắt, nêu cái gì giữ trước vì rủi ro P1 và cái gì hoãn có theo dõi.

### Ví dụ đời thực
HƯ CẤU có 4 IT, 120 người dùng, 3 hệ thống trọng yếu. Backlog 180 ticket, MTTR trung bình 9 giờ, SLA 88%, một SPOF (một người quản lý biết cả 3 hệ thống), backup chưa restore test 8 tháng. Nhóm đặt service catalog, ma trận ưu tiên, ca/on-call chia đều có bù, KB cho lỗi lặp, và dashboard nhỏ theo mức/aging. Với ban giám đốc, trình bày: chi phí hiện tại, 3 kịch bản gián đoạn (mất hệ thống 1 ngày/4 giờ/backup lỗi) với ước tính doanh thu/niềm tin, và 2 lựa chọn: tối thiểu (restore test, thêm một người dự phòng/monitoring) và đợt 1 (DR/spare/đào tạo). Kết quả (minh hoạ): SLA 96%, backlog P1/P2 cũ giảm rõ, restore test 45 phút và thành công, tải on-call giảm sau khi cắt page không cần thiết; ngân sách được phê duyệt theo đợt. Con số phải lấy dữ liệu thực tế/giả định rõ; mục tiêu là quyết định, không phải con số đẹp.

### Lỗi hay gặp
1. Đo chỉ MTTR/thời gian xử lý, bỏ qua chất lượng, reopen, CSAT và rủi ro.
2. Ưu tiên theo người to nhất/nhân sự báo mắc, không theo tác động × cấp bách.
3. Không có SLA/OLA/UC hoặc SLA không khớp năng lực, rồi đổ lỗi nhau.
4. On-call không fair, không bù, page quá nhiều, không escalation/runbook; dẫn đến kiệt sức.
5. Một người là SPOF cho hệ thống/quy trình; không cross-training/KB.
6. Backlog nhiều nhưng không phân loại/aging; cứ tiêu các ticket P3 để thấy "giảm".
7. Ngân sách chỉ nêu mua thiết bị, không có chi phí vận hành/di trú/đào tạo và rủi ro.
8. Trình bày bằng thuật ngữ kỹ thuật, không nêu kịch bản xấu/điều kiện/ngưỡng.
9. Không có thời gian/công suất cho dự án; dự án luôn "làm thêm" và ticket tăng.
10. Post-incident không có hành động/owner/hạn; lỗi lặp lại và niềm tin giảm.

### Trả lời mẫu khi phỏng vấn
Với bốn đến năm người, tôi ưu tiên rõ ràng và bền vững hơn là tối đa năng suất. Tôi đặt service catalog và ma trận ưu tiên theo tác động × cấp bách, phân ca/on-call công bằng có bù và ngưỡng page, đồng thời đặt chủ sở hữu cho hệ thống trọng yếu nhưng cross-training để không có SPOF. Ticket có vòng đời rõ từ tiếp nhận, xác minh, ưu tiên, phân công, xử lý, truyền thông đến đóng/ghi KB; tôi đo MTTA, MTTR, SLA, backlog/aging, reopen và tải ca theo mức ưu tiên, dùng phân vị/điểm quá hạn thay chỉ trung bình. Với ban giám đốc, tôi trình bày chi phí hiện tại, kịch bản gián đoạn/rủi ro, các lựa chọn làm gì/không làm/chương trình theo đợt, TCO 3 năm/avoided loss, điều kiện phê duyệt và chỉ số đo; đề xuất pilot/đợt để giảm rủi ro. Tôi cũng chặn thời gian cho cải tiến và đào tạo, vì nếu không thì đội chỉ chạy run và kiệt sức.

> Senior tip: Với team nhỏ, "nhanh" không phải là mọi việc đều P1; đó là cách tụt cân bởi P1 thật. Hãy làm cho ưu tiên, ca và số liệu có chủ sở hữu, và trình ban giám đốc bằng rủi ro/chi phí — điều họ quyết định.
`,
  follow: [
    'Bạn làm sao chia ca/on-call công bằng khi 4 người và một người cần nghỉ dài?',
    'Nếu ban giám đốc chỉ có ngân sách cho một phần, bạn giữ cái gì trước và vì sao?',
    'Làm sao tránh việc đội chỉ tối ưu MTTR mà không tăng chất lượng/burnout?'
  ],
  tags: ['IT management', 'small team', 'on-call', 'ticket', 'SLA', 'MTTR', 'backlog', 'budget', 'ITIL'],
  refs: [
    { type: 'doc', title: 'NIST Cybersecurity Framework', url: 'https://www.nist.gov/cyberframework' }
  ]
},
);
