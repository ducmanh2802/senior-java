/* Màn chơi thật (AGENTS.md mục 19): steps cho track sysadmin. */
(window.LESSON_STEPS = window.LESSON_STEPS || []).push(
{
  id: 'step-sysadmin-001',
  lesson: 'lesson-sysadmin-001',
  heading: 'IP là gì, và vì sao phải chia subnet',
  type: 'predict',
  prompt: 'Mang 10.0.0.0/8 chia thành /16: mỗi subnet có bao nhiêu host usable?',
  options: ['65536', '65535', '65534', '65533'],
  answer: 2,
  explain: '**Vì sao:** /16 để lại 16 bit host → 2^16 = 65536 địa chỉ, trừ network và broadcast còn 65534 host usable. Phương án 65536 sai vì đếm luôn 2 địa chỉ đặc biệt; 65535 sai vì chỉ trừ broadcast.'
},
{
  id: 'step-sysadmin-002',
  lesson: 'lesson-sysadmin-001',
  heading: 'Subnet mask và CIDR',
  type: 'blank',
  prompt: 'Điền subnet mask tương ứng /24.',
  code: 'CIDR /24  → mask = ___',
  blanks: [['255.255.255.0']],
  explain: '**Vì sao:** /24 nghĩa là 24 bit đầu là phần network, còn 8 bit host; mask là 11111111.11111111.11111111.00000000 = 255.255.255.0.'
},
{
  id: 'step-sysadmin-003',
  lesson: 'lesson-sysadmin-002',
  heading: 'DNS là gì và vì sao cần',
  type: 'order',
  prompt: 'Sắp xếp các bước phân giải tên miền từ client.',
  lines: [
    'Client kiểm tra cache cục bộ (resolver cache)',
    'Gửi query tới stub resolver / recursive resolver',
    'Recursive resolver hỏi root server',
    'Root chỉ TLD server, TLD chỉ authoritative server',
    'Nhận IP và cache theo TTL',
    'Trả IP về application'
  ],
  explain: 'Thứ tự đúng: cache cục bộ → recursive → root → TLD → authoritative → cache TTL → trả về. Nếu cache cục bộ còn hiệu lực thì bỏ qua các bước sau.'
},
{
  id: 'step-sysadmin-004',
  lesson: 'lesson-sysadmin-002',
  heading: 'Record types',
  type: 'predict',
  prompt: 'Bản ghi A trỏ hostname tới IPv4, bản ghi AAAA trỏ tới?',
  options: ['CNAME', 'IPv6', 'MX', 'TXT'],
  answer: 1,
  explain: '**Vì sao:** AAAA là bản ghi IPv6 (4 chữ A = 128 bit). A là IPv4 (32 bit). CNAME là alias, MX là mail, TXT là text.'
},
{
  id: 'step-sysadmin-005',
  lesson: 'lesson-sysadmin-003',
  heading: 'umask: tính quyền mặc định',
  type: 'predict',
  prompt: 'umask 022, file mới tạo có quyền?',
  options: ['755', '644', '666', '777'],
  answer: 1,
  explain: '**Vì sao:** file base 666 trừ umask 022 = 644 (rw-r--r--). Thư mục base 777 trừ 022 = 755. Phương án 755 là quyền thư mục, không phải file.'
},
{
  id: 'step-sysadmin-006',
  lesson: 'lesson-sysadmin-003',
  heading: 'sudo và /etc/sudoers',
  type: 'tapline',
  prompt: 'Tìm dòng cấu hình sudoers nguy hiểm.',
  code: 'root ALL=(ALL) ALL\n%wheel ALL=(ALL) ALL\napp ALL=(ALL) NOPASSWD: ALL\n#includedir /etc/sudoers.d',
  bad: [3],
  explain: '**Dòng 3 là dòng sai:** cho user app chạy mọi lệnh không cần mật khẩu, vi phạm least privilege. Nên giới hạn lệnh cụ thể: app ALL=(ALL) NOPASSWD: /usr/bin/systemctl restart myapp.'
},
{
  id: 'step-sysadmin-007',
  lesson: 'lesson-sysadmin-004',
  heading: 'Ba loại backup và chuỗi khôi phục',
  type: 'order',
  prompt: 'Sắp xếp chuỗi khôi phục từ full + incremental.',
  lines: [
    'Restore full backup gần nhất',
    'Áp dụng incremental theo thứ tự thời gian',
    'Kiểm tra tính toàn vẹn dữ liệu',
    'Khởi động dịch vụ',
    'Xác nhận RPO đạt được'
  ],
  explain: 'Thứ tự đúng: full → incremental theo thứ tự → integrity → start service → verify RPO. Thiếu bước incremental sẽ mất dữ liệu sau full.'
},
{
  id: 'step-sysadmin-008',
  lesson: 'lesson-sysadmin-004',
  heading: 'Retention GFS (Grandfather-Father-Son)',
  type: 'predict',
  prompt: 'GFS giữ daily 7, weekly 4, monthly 12. Tổng số bản backup tối đa?',
  options: ['24', '20', '23', '28'],
  answer: 2,
  explain: '**Vì sao:** 7 + 4 + 12 = 23. Bản weekly/monthly thường là bản daily cùng ngày nên không cộng thêm. Phương án 24 sai vì đếm trùng bản monthly.'
},
{
  id: 'step-sysadmin-009',
  lesson: 'lesson-sysadmin-005',
  heading: 'Các cấp RAID phổ biến',
  type: 'predict',
  prompt: 'RAID 1 với 2 ổ 1TB: dung lượng usable?',
  options: ['2TB', '500GB', '1TB', '0'],
  answer: 2,
  explain: '**Vì sao:** RAID 1 mirror, dung lượng usable bằng một ổ = 1TB, redundancy 1 ổ. RAID 0 sẽ là 2TB nhưng không redundancy.'
},
{
  id: 'step-sysadmin-010',
  lesson: 'lesson-sysadmin-005',
  heading: 'Write penalty: vì sao ghi ngẫu nhiên chậm',
  type: 'blank',
  prompt: 'Điền write penalty RAID 5 cho một write ngẫu nhiên.',
  code: 'RAID5 write penalty = ___ (read old + write old + read parity + write parity)',
  blanks: [['4']],
  explain: '**Vì sao:** RAID 5 read-modify-write cần 4 I/O: đọc dữ liệu cũ, đọc parity cũ, ghi dữ liệu mới, ghi parity mới. Vì vậy write penalty = 4.'
},
{
  id: 'step-sysadmin-011',
  lesson: 'lesson-sysadmin-006',
  heading: 'Cách đo RPO thực tế',
  type: 'predict',
  prompt: 'Backup mỗi 1 giờ, sự cố xảy ra 45 phút sau backup gần nhất. RPO thực tế tối đa?',
  options: ['45 phút', '60 phút', '15 phút', '0'],
  answer: 1,
  explain: '**Vì sao:** RPO là khoảng thời gian dữ liệu có thể mất; với backup mỗi giờ, worst case mất đến 60 phút dữ liệu (vừa backup xong rồi sự cố ngay trước backup tiếp). 45 phút chỉ là trường hợp hiện tại.'
},
{
  id: 'step-sysadmin-012',
  lesson: 'lesson-sysadmin-006',
  heading: 'Kiểm tra lịch có đạt RPO không',
  type: 'order',
  prompt: 'Sắp xếp các bước kiểm tra RPO.',
  lines: [
    'Xác định RPO yêu cầu (ví dụ 1 giờ)',
    'Đọc lịch backup thực tế',
    'Tính khoảng cách lớn nhất giữa hai bản backup',
    'So sánh với RPO',
    'Nếu vượt: điều chỉnh lịch hoặc thêm replication'
  ],
  explain: 'Thứ tự đúng: xác định RPO → đọc lịch → tính gap lớn nhất → so sánh → điều chỉnh. Gap lớn nhất quyết định RPO thực tế.'
},
{
  id: 'step-sysadmin-013',
  lesson: 'lesson-sysadmin-007',
  heading: 'Thứ tự rule và default deny: ví dụ số cụ thể',
  type: 'tapline',
  prompt: 'Tìm dòng rule bị shadowed (không bao giờ khớp).',
  code: '1 ACCEPT tcp -- anywhere anywhere tcp dpt:22\n2 DROP tcp -- anywhere anywhere tcp dpt:22\n3 ACCEPT tcp -- 10.0.0.0/8 anywhere tcp dpt:80',
  bad: [2],
  explain: '**Dòng 2 là dòng sai logic:** rule 1 đã accept port 22 nên rule 2 DROP port 22 không bao giờ khớp. Nên đặt DROP trước ACCEPT hoặc bỏ rule 2.'
},
{
  id: 'step-sysadmin-014',
  lesson: 'lesson-sysadmin-007',
  heading: 'NAT: SNAT, DNAT, masquerade, port forwarding',
  type: 'predict',
  prompt: 'Port forwarding từ internet vào server nội bộ dùng loại NAT nào?',
  options: ['SNAT', 'DNAT', 'MASQUERADE', 'PAT'],
  answer: 1,
  explain: '**Vì sao:** DNAT đổi destination IP/port của gói tin đến, dùng cho port forwarding inbound. SNAT đổi source IP cho outbound. MASQUERADE là SNAT động cho IP thay đổi.'
},
{
  id: 'step-sysadmin-015',
  lesson: 'lesson-sysadmin-008',
  heading: 'Cửa sổ trượt và cách đếm đúng',
  type: 'predict',
  prompt: 'Đếm login fail trong 5 phút, ngưỡng 10. 12 fail trong 5 phút →?',
  options: ['Không chặn', 'Chặn IP', 'Chặn sau 10 phút', 'Chặn vĩnh viễn'],
  answer: 1,
  explain: '**Vì sao:** 12 > 10 trong cửa sổ 5 phút nên kích hoạt chặn IP (fail2ban). Chặn vĩnh viễn không phải mặc định; thời gian chặn thường có hạn.'
},
{
  id: 'step-sysadmin-016',
  lesson: 'lesson-sysadmin-002',
  heading: 'Lệnh kiểm tra DNS',
  type: 'blank',
  prompt: 'Điền lệnh kiểm tra MX record của domain example.com.',
  code: '___ example.com MX',
  blanks: [['dig', 'nslookup']],
  explain: '**Vì sao:** dig example.com MX (hoặc nslookup -type=MX example.com) truy vấn bản ghi MX. dig cho output chi tiết hơn, nslookup có sẵn trên nhiều hệ thống.'
},
{
  id: 'step-sysadmin-017',
  lesson: 'lesson-sysadmin-009',
  heading: 'Metric, ngưỡng và đơn vị: chốt trước khi đặt số',
  type: 'predict',
  prompt: 'CPU usage 95% trong 5 phút liên tục → trạng thái alert?',
  options: ['OK', 'Pending', 'Resolved', 'Firing (nếu for: 5m)'],
  answer: 3,
  explain: '**Vì sao:** nếu rule có for: 5m và điều kiện giữ 5 phút thì sau 5 phút chuyển từ pending sang firing. Nếu for shorter thì firing sớm hơn.'
},
{
  id: 'step-sysadmin-018',
  lesson: 'lesson-sysadmin-009',
  heading: 'Hysteresis: ngưỡng bật/tắt khác nhau và duy trì',
  type: 'order',
  prompt: 'Sắp xếp các bước đặt hysteresis cho alert CPU.',
  lines: [
    'Đặt ngưỡng firing cao (ví dụ 90%)',
    'Đặt ngưỡng resolve thấp hơn (ví dụ 70%)',
    'Giữ alert firing cho đến khi metric xuống dưới ngưỡng resolve',
    'Tránh flapping khi metric dao động quanh một ngưỡng'
  ],
  explain: 'Thứ tự đúng: firing threshold cao → resolve threshold thấp hơn → giữ firing đến khi xuống resolve → tránh flapping. Nếu dùng một ngưỡng duy nhất, alert sẽ bật/tắt liên tục.'
},
{
  id: 'step-sysadmin-019',
  lesson: 'lesson-sysadmin-010',
  heading: 'Group scope trong AD: global, domain local, universal',
  type: 'predict',
  prompt: 'Group scope nào chứa user từ nhiều domain trong forest?',
  options: ['Global', 'Domain local', 'Local', 'Universal'],
  answer: 3,
  explain: '**Vì sao:** Universal group có thể chứa user từ bất kỳ domain nào trong forest. Global chứa user trong cùng domain. Domain local dùng để gán quyền trên resource trong domain đó.'
},
{
  id: 'step-sysadmin-020',
  lesson: 'lesson-sysadmin-010',
  heading: 'Deny thắng Allow — kể cả Deny kế thừa',
  type: 'tapline',
  prompt: 'Tìm dòng gây rủi ro bảo mật (Deny bị ghi đè?).',
  code: 'Allow: Domain Users (inherited)\nDeny: Contractors (explicit)\nAllow: Everyone (explicit)\n# effective: Contractors bị deny',
  bad: [3],
  explain: '**Dòng 3 là dòng sai:** explicit Allow cho Everyone không thắng explicit Deny cho Contractors; Deny luôn thắng. Nhưng việc thêm Everyone Allow là dư thừa và dễ gây nhầm lẫn; nên bỏ dòng này.'
},
{
  id: 'step-sysadmin-021',
  lesson: 'lesson-sysadmin-011',
  heading: 'SAN vs CN và quy tắc wildcard',
  type: 'predict',
  prompt: 'Chứng chỉ wildcard *.example.com có cover api.example.com không?',
  options: ['Không', 'Chỉ cover www', 'Chỉ cover root domain', 'Có'],
  answer: 3,
  explain: '**Vì sao:** wildcard *.example.com khớp một level con: api.example.com khớp. Không khớp example.com (root) hay a.b.example.com (hai level).'
},
{
  id: 'step-sysadmin-022',
  lesson: 'lesson-sysadmin-011',
  heading: 'Loại CA và ACME (Let\'s Encrypt)',
  type: 'blank',
  prompt: 'Điền lệnh certbot lấy cert cho domain example.com.',
  code: 'certbot certonly --standalone -d ___',
  blanks: [['example.com']],
  explain: '**Vì sao:** certbot certonly --standalone -d example.com chạy ACME challenge standalone. Cần mở port 80. Dùng --webroot nếu đã có web server.'
},
{
  id: 'step-sysadmin-023',
  lesson: 'lesson-sysadmin-012',
  heading: 'Năm trường thời gian và quy tắc OR ngày/thứ',
  type: 'predict',
  prompt: 'Cron "0 2 * * 1" chạy lúc?',
  options: ['2:00 sáng mỗi ngày', '2:00 sáng thứ Hai', '2:00 sáng ngày 1 hàng tháng', '0:00 thứ Hai'],
  answer: 1,
  explain: '**Vì sao:** 5 trường: phút 0, giờ 2, ngày tháng *, tháng *, thứ 1 (Thứ Hai). Chạy 2:00 sáng thứ Hai hàng tuần.'
},
{
  id: 'step-sysadmin-024',
  lesson: 'lesson-sysadmin-012',
  heading: 'Job chồng lấn, job treo và job chạy trùng',
  type: 'order',
  prompt: 'Sắp xếp các bước tránh job chồng lấn.',
  lines: [
    'Dùng flock hoặc systemd timer với RandomizedDelaySec',
    'Kiểm tra PID file / lock trước khi chạy',
    'Đặt timeout cho job',
    'Ghi log bắt đầu/kết thúc',
    'Alert nếu job chạy quá thời gian dự kiến'
  ],
  explain: 'Thứ tự đúng: lock check → flock/timer → timeout → log → alert. Lock phải được kiểm tra trước khi chạy job.'
}
);
