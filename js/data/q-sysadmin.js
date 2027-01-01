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

**L3 switch (SVI)**: switch tự route giữa VLAN qua SVI.
~~~text
interface Vlan10
 ip address 10.0.10.1 255.255.255.0
 ip routing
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
Triệu chứng: HƯ CẤU, sau khi thêm VLAN camera (40) và trunk giữa 2 switch, camera traffic xuất hiện trong VLAN server (30). Điều tra: native VLAN mismatch (Switch A native 1, Switch B native 40) → frame camera untagged bị coi là VLAN 40 ở A nhưng VLAN 1 ở B? Actually mismatch caused leak. Xử lý: đặt native VLAN 999 unused trên cả hai, prune trunk chỉ allow 10,20,30,40,99, disable DTP. Kiểm tra bằng show interfaces trunk. Sau đó camera traffic không còn leak. Thêm monitoring MAC move alert.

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
- iptables: {{-j LOG --log-prefix "FW-DROP: " --log-level 4}} rồi DROP.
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
  a: `**Tóm tắt:** Lockout xảy ra khi số lần đăng nhập sai vượt ngưỡng trong cửa sổ; tài khoản bị khóa và cần reset/unlock, nhưng nếu không tìm nguồn thì sẽ khóa lại. Event 4740 (account locked out) thường ghi trên PDC emulator (nó tổng hợp sự kiện khóa) và có caller computer; 4625 (failed logon) ghi trên máy/một nơi và cho thấy workstation/source, logon type, status/substatus. Trước hết xác nhận tài khoản thật sự khóa và unlock, rồi dò nguồn: điện thoại/Outlook/Teams lưu mật khẩu, ổ mạng map có credential lưu, service chạy bằng user account, scheduled task, RDP session cũ, VPN/email agent, backup/monitoring, máy không patch. Chính sách lockout nên cân bằng an toàn/độ trải nghiệm: ngưỡng 5–10 lần, thời gian khóa 15–30 phút hoặc tới khi admin unlock, reset counter theo cấu hình; dùng gMSA cho service, fine-grained policy nếu cần, giám sát/cảnh báo, tránh ngưỡng quá thấp (tấn công có thể cố khoá tài khoản).

### Hiểu nhanh
Tài khoản như chìa khóa: sai quá nhiều lần thì khoá cửa (lockout) để ngừng thử. Unlock là mở cửa, nhưng nếu kẻ tấn công/điện thoại cũ vẫn đang thử, cửa sẽ khoá lại. Vì vậy phải tìm "ai đang bấm sai" (nguồn) trước. 4740 là "cửa bị khoá, ai gọi/khi nào"; 4625 là "lần thử sai, từ máy nào, loại đăng nhập gì". 4625 có nhiều loại logon: 2 interactive (bàn phím), 3 network (share), 4 batch, 5 service, 7 unlock, 10 RDP. Logon type 5/service và 3/network thường cho thấy ứng dụng/ổ map, không phải người gõ bàn phím. Caller computer trong 4740 hữu ích nhưng có thể không phải nguồn duy nhất (IP/NAT, proxy, dịch vụ chạy trên máy khác).

### Thuật ngữ (giải thích từ gốc)
- **Lockout policy**: chính sách trong domain (hoặc fine-grained) đặt ngưỡng (threshold), thời gian khóa (duration) và reset counter; vượt ngưỡng trong cửa sổ thì khóa.
- **4740**: event "A user account was locked out"; thường có account, domain, caller computer. PDC emulator là nơi nhiều sự kiện khóa được ghi/tổng hợp theo hành vi AD; vẫn nên xem 4625 ở nguồn để biết máy/nguồn.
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
Trên PDC emulator (hoặc collector WEF), tìm 4740 theo user/time; xem caller computer. Rồi 4625 theo tài khoản:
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
Tôi sẽ giải thích Kerberos: KDC phát TGT qua AS, client xin service ticket qua TGS cho SPN, service kiểm tra ticket; không gửi mật khẩu. NTLM là challenge-response dựa hash, không ticket, mutual auth yếu hơn, dễ pass-the-hash/relay. Lỗi thường do lệch giờ vượt ngưỡng 5 phút, SPN sai/trùng, hoặc app/client không hỗ trợ Kerberos; tôi kiểm tra w32tm/chrony, setspn -X/-L, klist, event 4768/4769/4776/4624. Lộ trình hạn chế NTLM: audit trước, định vị app/protocol, sửa SPN/giờ, tắt NTLMv1, thử giới hạn theo GPO/registry trên pilot, theo dõi và có rollback; không tắt vội. Tôi cũng nhấn mạnh delegation/relay/signging theo ngữ cảnh.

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
);
