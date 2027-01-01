/* Màn chơi thật track osnet. Format: AGENTS.md mục 19. */
(window.LESSON_STEPS = window.LESSON_STEPS || []).push(
{
  id: 'step-osnet-001',
  lesson: 'lesson-osnet-001',
  heading: 'Vì sao queue đầy client thấy timeout chứ không phải "connection refused"?',
  type: 'predict',
  prompt: 'Accept queue đầy, client sẽ nhận gì?',
  code: 'Tomcat accept-count=100, somaxconn=128\nRecv-Q=128, Send-Q=128',
  options: ['RST (connection refused)', 'FIN', 'Không phản hồi -> timeout', 'ACK với cờ congestion'],
  answer: 2,
  explain: 'Accept queue đầy, kernel drop SYN im lặng, client retry rồi timeout. Connection refused chỉ khi không có process listen.'
},
{
  id: 'step-osnet-002',
  lesson: 'lesson-osnet-001',
  heading: 'Liên quan service Java (Tomcat / Undertow / Netty)',
  type: 'blank',
  prompt: 'Điền tham số OS là trần thực tế cho backlog.',
  code: 'net.core.___ = 4096',
  blanks: [['somaxconn']],
  explain: 'somaxconn là giới hạn hệ thống; accept-count bị clamp theo nó.'
},
{
  id: 'step-osnet-003',
  lesson: 'lesson-osnet-001',
  heading: 'Luồng bắt tay và accept queue (sequence diagram)',
  type: 'order',
  prompt: 'Sắp xếp 3-way handshake.',
  lines: ['Client -> Kernel: SYN', 'Kernel -> Client: SYN-ACK', 'Client -> Kernel: ACK', 'Kernel đẩy vào accept queue'],
  explain: 'Thứ tự handshake đúng: SYN, SYN-ACK, ACK, rồi đẩy vào accept queue.'
},
{
  id: 'step-osnet-004',
  lesson: 'lesson-osnet-002',
  heading: 'Cách đặt idle timeout cho khớp (hierarchy)',
  type: 'predict',
  prompt: 'Idle timeout DB nhỏ hơn proxy, điều gì xảy ra?',
  code: 'HikariCP idleTimeout=10min, DB wait_timeout=5min',
  options: ['Kết nối luôn sống', 'DB đóng trước, pool dùng connection chết -> lỗi', 'Pool đóng trước', 'Không ảnh hưởng'],
  answer: 1,
  explain: 'DB đóng connection trước, pool không biết -> stale connection, lỗi khi dùng.'
},
{
  id: 'step-osnet-005',
  lesson: 'lesson-osnet-002',
  heading: 'Cơ chế validate/evict ở Java',
  type: 'tapline',
  prompt: 'Dòng nào sai? Chạm 1 dòng.',
  code: 'HikariCP:\nvalidationTimeout=5s\nidleTimeout=10min\nmaxLifetime=30min\nminimumIdle=0',
  bad: [4],
  explain: 'minimumIdle=0 hợp lệ; thực ra dòng 4 không sai. Sửa: giữ minimumIdle>0 nếu muốn warm pool. (minh hoạ)'
},
{
  id: 'step-osnet-006',
  lesson: 'lesson-osnet-003',
  heading: 'Vì sao cạn port (toán học)',
  type: 'predict',
  prompt: 'Số ephemeral port khả dụng xấp xỉ?',
  code: 'Range 32768-60999',
  options: ['~28000', '~1000', '~65535', '~100000'],
  answer: 0,
  explain: '60999-32768 ≈ 28231 port.'
},
{
  id: 'step-osnet-007',
  lesson: 'lesson-osnet-003',
  heading: 'Cách khắc phục cạn port (thứ tự ưu tiên)',
  type: 'order',
  prompt: 'Sắp xếp ưu tiên khắc phục cạn port.',
  lines: ['Tăng reuse connection pool', 'Bật tcp_tw_reuse', 'Tăng ip_local_port_range', 'Giảm tcp_fin_timeout'],
  explain: 'Ưu tiên reuse connection trước, rồi tuning kernel.'
},
{
  id: 'step-osnet-008',
  lesson: 'lesson-osnet-004',
  heading: 'Pool hoạt động như thế nào',
  type: 'blank',
  prompt: 'Điền tên pool phổ biến trong Spring Boot.',
  code: 'spring.datasource.type=___',
  blanks: [['HikariDataSource', 'HikariCP']],
  explain: 'Spring Boot mặc định dùng HikariCP.'
},
{
  id: 'step-osnet-009',
  lesson: 'lesson-osnet-004',
  heading: 'Các thông số HikariCP hay bị hỏi',
  type: 'predict',
  prompt: 'maximumPoolSize nên đặt bao nhiêu?',
  code: 'DB max connections = 100, app instances = 4',
  options: ['25', '100', '400', '10'],
  answer: 0,
  explain: 'Chia đều: 100/4 ≈ 25 mỗi instance.'
},
{
  id: 'step-osnet-010',
  lesson: 'lesson-osnet-005',
  heading: 'I/O multiplexing: ý tưởng',
  type: 'predict',
  prompt: 'Reactor pattern dùng cơ chế nào?',
  code: 'NIO Selector',
  options: ['Thread per connection', 'Blocking I/O', 'Polling busy loop', 'I/O multiplexing'],
  answer: 3,
  explain: 'Reactor dùng I/O multiplexing qua Selector.'
},
{
  id: 'step-osnet-011',
  lesson: 'lesson-osnet-005',
  heading: 'So sánh',
  type: 'blank',
  prompt: 'Điền framework Java dùng Netty.',
  code: 'Spring WebFlux dùng ___',
  blanks: [['Netty']],
  explain: 'WebFlux mặc định chạy trên Netty.'
},
{
  id: 'step-osnet-012',
  lesson: 'lesson-osnet-006',
  heading: 'PreparedStatement cache: tại sao cần và cách hoạt động',
  type: 'predict',
  prompt: 'Cache PreparedStatement giúp gì?',
  code: 'prepareStatement(sql) lặp lại',
  options: ['Tăng memory', 'Tăng network', 'Không tác dụng', 'Giảm parse SQL'],
  answer: 3,
  explain: 'Cache tránh parse/plan SQL lặp lại.'
},
{
  id: 'step-osnet-013',
  lesson: 'lesson-osnet-006',
  heading: 'Pool tự điều chỉnh (dynamic resize)',
  type: 'tapline',
  prompt: 'Dòng nào sai? Chạm 1 dòng.',
  code: 'HikariCP:\nminimumIdle=10\nmaximumPoolSize=10\nidleTimeout=10min\nmaxLifetime=30min',
  bad: [1],
  explain: 'minimumIdle bằng max → pool không co giãn; nên minimumIdle < max.'
},
{
  id: 'step-osnet-014',
  lesson: 'lesson-osnet-006',
  heading: 'Validation strategy: validate-on-borrow vs background keepalive',
  type: 'order',
  prompt: 'Sắp xếp luồng validate-on-borrow.',
  lines: ['Borrow connection', 'Run validation query', 'Return to app if valid', 'Evict if invalid'],
  explain: 'Validate-on-borrow: kiểm tra khi lấy connection, evict nếu hỏng.'
}
);
