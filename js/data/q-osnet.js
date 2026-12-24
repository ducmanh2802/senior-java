/* Topic osnet — OS & Networking cho backend Java (TCP, TLS, DNS, HTTP/2-3, epoll, page cache, virtual memory, syscall, công cụ ss/tcpdump/strace/vmstat). Format: AGENTS.md mục 4–6. */
(window.QUESTIONS = window.QUESTIONS || []).push(
  {
    id: 'osnet-001',
    topic: 'osnet',
    level: 'mid',
    q: 'Một service Java bật Tomcat nhận request. Bạn hãy mô tả chính xác điều gì xảy ra ở tầng TCP khi client mở kết nối (TCP 3-way handshake), accept backlog là gì, và vì sao khi backlog đầy client lại thấy timeout chứ không phải "connection refused"?',
    a: `**Tóm tắt:** Khi client gọi connect(), TCP bắt tay 3 bước: client gửi **SYN**, server trả **SYN-ACK**, client trả **ACK** — sau đó kết nối mới ở trạng thái ESTABLISHED và được đẩy từ **accept queue** sang cho ứng dụng gọi accept(). Backlog (Tomcat {{accept-count}}, OS {{somaxconn}}) là **độ dài hàng chờ các kết nối đã bắt tay xong nhưng app chưa accept**; khi hàng chờ đầy, kernel **bỏ SYN hoặc ACK** (client sẽ **timeout/retry**), chứ không gửi RST, nên không thấy "connection refused".

### Hiểu nhanh
Gọi điện thoại: client gọi số (SYN), server nhấc máy "alo" (SYN-ACK), client "nghe rõ rồi" (ACK) — ba lượt để chắc cả hai chiều đều thông. "Backlog" giống số ghế chờ ở quầy: khách đã bắt tay xong nhưng nhân viên (thread Tomcat) chưa kịp mời vào xử lý thì phải ngồi chờ; hết ghế, khách mới đến bị bỏ ngoài (kernel im lặng, client đợi đến khi timeout).

### Thuật ngữ
- **SYN / SYN-ACK / ACK**: ba gói nhỏ đánh dấu bắt tay; mỗi gói mang một số thứ tự (sequence number) để hai bên đồng bộ.
- **SYN queue (hàng SYN)**: nơi giữ các kết nối đang bắt tay (đã nhận SYN, chưa đủ ACK). Bị giới hạn bởi {{tcp_max_syn_backlog}}.
- **Accept queue (hàng accept)**: nơi giữ kết nối **đã bắt tay xong** chờ app gọi {{accept()}}. Độ dài = min(Tomcat {{accept-count}}, {{net.core.somaxconn}}).
- **Backlog**: thông số độ dài hàng accept; Tomcat truyền {{accept-count}} khi tạo socket, nhưng kernel còn kẹp theo {{somaxconn}}.

### Luồng bắt tay (sequence)
~~~seq
title: TCP 3-way handshake + accept queue
actors: Client | Kernel | Tomcat
Client -> Kernel: SYN (seq=x)
Kernel -> Client: SYN-ACK (seq=y, ack=x+1)
Client -> Kernel: ACK (ack=y+1)
Kernel -> Kernel: đẩy vào accept queue
Tomcat -> Kernel: accept() lấy kết nối
~~~
Nếu Tomcat accept chậm (thread bận), accept queue đầy: kernel **im lặng** với SYN mới (client retry SYN, tăng dần 1s, 2s, 4s…), tới khi client timeout. Vì không có gói trả lời nào, client **không** nhận "connection refused" (là RST) mà chỉ **treo**.

### Liên quan service Java
- Tomcat: {{accept-count}} (mặc định 100) là hàng chờ; {{max-connections}} mới là số kết nối xử lý đồng thời. Đặt accept-count quá nhỏ → burst là rớt/timeout.
- Nâng {{net.core.somaxconn}} (ví dụ 4096) và đặt Tomcat accept-count tương xứng; nhớ {{somaxconn}} mới là trần thật.
- Dấu hiệu: {{ss -lnt}} cột Send-Q của socket LISTEN chính là accept queue hiện tại + backlog; Send-Q đầy = quá tải.

### Trả lời mẫu khi phỏng vấn
"Khi client mở kết nối tới Tomcat, TCP bắt tay ba bước: SYN, SYN-ACK, ACK. Kết nối sau đó nằm trong accept queue chờ thread Tomcat gọi accept. Backlog là độ dài hàng này, ở Tomcat là accept-count nhưng kernel kẹp theo somaxconn. Nếu queue đầy, kernel không trả lời SYN, client chỉ thấy timeout chứ không phải connection refused, vì refused là khi có RST còn đây là im lặng. Tôi hay kiểm tra bằng ss -lnt xem Send-Q của socket listen có chạm backlog không, rồi chỉnh accept-count và somaxconn cho khớp, và luôn nhớ accept-count chỉ là hàng chờ, còn max-connections mới quyết định số kết nối xử lý cùng lúc."

> Senior tip: Đừng chỉ tăng accept-count. Nếu CPU/thread đã bão hòa thì hàng chờ dài chỉ làm request **chờ lâu hơn rồi vẫn timeout** — phải xử lý ở max-connections/thread pool và cả downstream chậm. Đo bằng Send-Q của LISTEN socket theo thời gian, không đoán.`,
    follow: [
      'SYN queue đầy (SYN flood) thì biểu hiện và cách chống (syncookies) ra sao?',
      'Vì sao accept-count chỉ là hàng chờ, còn max-connections mới giới hạn xử lý đồng thời?'
    ],
    tags: ['TCP', 'handshake', 'backlog', 'somaxconn', 'Tomcat', 'accept-count']
  },
  {
    id: 'osnet-002',
    topic: 'osnet',
    level: 'senior',
    q: 'Gọi HTTP không keep-alive, cao điểm báo Cannot assign requested address. TIME_WAIT chiếm ephemeral port đến khi nào, và {{tcp_tw_reuse}} khác {{tcp_tw_recycle}} ở điểm nào (vì sao recycle đã bị xoá)?',
    a: `**Tóm tắt:** **TIME_WAIT** là trạng thái socket ở **phía chủ động đóng** (gọi close trước), kéo dài ~60 giây (2×MSL) trên Linux để các gói trễ không làm hỏng kết nối mới. Khi mỗi request mở/đóng một kết nối mới tới **cùng một IP:port đích**, mỗi vòng để lại một socket TIME_WAIT chiếm một **ephemeral port**; dải cổng tạm (~28–32 nghìn) cạn nhanh → {{BindException: Cannot assign requested address}}. {{tcp_tw_reuse=1}} cho phép **kết nối đi ra** tái dùng socket TIME_WAIT (an toàn tương đối, cần timestamps); {{tcp_tw_recycle}} (đã bị **xoá từ kernel 4.12**) từng làm hỏng client sau NAT vì dựa vào timestamp để loại gói "cũ" theo từng host.

### Hiểu nhanh
TIME_WAIT giống việc bạn cúp máy trước rồi ngồi giữ ống nghe 60 giây để chắc người kia đã nghe hết tiếng "tút", và để nếu có tiếng vọng cũ quay lại thì nó không dính vào cuộc gọi kế tiếp. Nếu bạn gọi hàng nghìn cuộc ngắn liên tục, mỗi cuộc để lại một "ghế" TIME_WAIT chiếm một số máy (ephemeral port); hết số máy thì không gọi được nữa — đó là "Cannot assign requested address".

### Thuật ngữ
- **MSL (Maximum Segment Lifetime)**: thời gian tối đa một gói sống trên mạng (Linux ~30s). TIME_WAIT = 2×MSL ≈ 60s.
- **Ephemeral port**: cổng nguồn tạm do OS cấp khi client mở kết nối; dải {{net.ipv4.ip_local_port_range}} (mặc định ~32768–60999).
- **tcp_tw_reuse**: cho phép socket **chủ động kết nối ra** dùng lại cổng của một socket TIME_WAIT (chỉ phía client, cần TCP timestamps).
- **tcp_tw_recycle**: cơ chế cũ dùng timestamp để "đóng nhanh" TIME_WAIT theo từng IP nguồn; phá client sau NAT → **bị xoá**.

### Vì sao cạn port
~~~text
Mỗi request không keep-alive: mở TCP mới -> gửi -> đóng (client chủ động đóng)
=> 1 socket TIME_WAIT / request, giữ 60s, giữ 1 ephemeral port tới IP:443 đó
900 req/s x 60s = 54.000 socket > ~28.000 cổng  => BindException EADDRNOTAVAIL
~~~
TIME_WAIT nằm ở **phía đóng trước**. Nếu **client** (service của bạn) chủ động đóng thì client giữ TIME_WAIT và cạn port; nếu server đóng trước thì server giữ TIME_WAIT (ít hại vì port server cố định).

### Cách sửa (đúng thứ tự ưu tiên)
1. **Gốc**: dùng một HTTP client dùng chung có **connection pool + keep-alive** ({{HttpClient}} singleton, {{RestClient}}/{{WebClient}} với pool). Không {{newHttpClient()}} mỗi request.
2. **Nới biên** (tạm): mở rộng {{ip_local_port_range}}; đặt {{net.ipv4.tcp_tw_reuse=1}} (an toàn cho kết nối đi ra). **Tuyệt đối không** dùng {{tcp_tw_recycle}}.
3. **Giám sát**: {{ss -tan state time-wait | wc -l}} và phân bố theo đích; alert khi tăng vọt.

### Ví dụ đời thực
Một service gọi cổng đối tác ~900 RPS, mỗi request tạo {{HttpClient}} mới → ~27.000 TIME_WAIT tới {{203.0.113.10:443}}, lỗi {{Cannot assign requested address}}, 5xx tăng lên 6%. Sau khi chuyển sang một client dùng chung có pool (keep-alive 30s), TIME_WAIT còn ~300–500, 5xx về 0,1%, p99 ~140 ms.

### Trả lời mẫu khi phỏng vấn
"TIME_WAIT là trạng thái ở phía chủ động đóng kết nối, kéo dài khoảng 60 giây tức hai lần MSL, để gói trễ không phá kết nối mới. Khi mình gọi HTTP không keep-alive, mỗi request mở rồi đóng một kết nối mới tới cùng đích, để lại một socket TIME_WAIT giữ một ephemeral port; dải cổng tạm cạn nhanh nên báo Cannot assign requested address. Sửa gốc là dùng một HTTP client chung có pool và keep-alive; tạm thời thì mở rộng ip_local_port_range và bật tcp_tw_reuse cho kết nối đi ra. Mình tuyệt đối không dùng tcp_tw_recycle vì nó dựa vào timestamp theo từng IP nguồn nên phá client đứng sau NAT, và đã bị xoá từ kernel 4.12."

> Senior tip: tcp_tw_reuse chỉ vá phần ngọn cho **kết nối chủ động đi ra** và cần TCP timestamps; nó không cứu được server đóng trước. Câu hỏi phỏng vấn hay bẫy: "tắt TIME_WAIT bằng SO_LINGER=0" — làm vậy sẽ **RST thay vì FIN**, mất dữ liệu đang bay và không nên dùng.`,
    follow: [
      'Vì sao TIME_WAIT lại là 2×MSL chứ không phải 1×MSL?',
      'Nếu server (không phải client) chủ động đóng thì ai giữ TIME_WAIT và có sao không?'
    ],
    tags: ['TIME_WAIT', 'ephemeral port', 'tcp_tw_reuse', 'keep-alive', 'EADDRNOTAVAIL']
  },
  {
    id: 'osnet-003',
    topic: 'osnet',
    level: 'senior',
    q: 'Dịch vụ Java thỉnh thoảng ném {{NoHttpResponseException}} hoặc "Connection reset" khi gọi downstream qua một load balancer. Bạn nghi idle timeout lệch nhau giữa LB, server và connection pool. Hãy giải thích cơ chế và cách đặt timeout cho khớp.',
    a: `**Tóm tắt:** Lỗi xảy ra khi **một bên đóng kết nối keep-alive đang rảnh** nhưng **bên còn lại vẫn tưởng còn dùng được** rồi gửi request lên đó. Nếu **idle timeout của LB/server ngắn hơn** idle timeout của connection pool phía client, LB đóng socket trước; client lấy socket "chết" từ pool và gửi → nhận **RST** (Connection reset) hoặc đọc EOF ({{NoHttpResponseException}}). Cách sửa: **idle timeout của pool phải ngắn hơn** timeout của mọi bên phía sau (LB, server), và bật cơ chế kiểm tra/loại kết nối hỏng ({{validateOnBorrow}}, {{keepalive-time}}, retry idempotent).

### Hiểu nhanh
Ba người cùng giữ một chìa khoá phòng: LB, server, và pool của bạn. Ai "đi ngủ" trước mà không báo thì người còn lại mở cửa vào phòng trống. Nếu pool của bạn ngủ **sau cùng**, nó tưởng phòng còn mở, gửi request vào đúng lúc LB đã khoá → "Connection reset". Quy tắc: **ai đứng trước (pool) phải thức dậy sớm hơn** (timeout ngắn hơn) so với ai đứng sau.

### Thuật ngữ
- **Keep-alive**: tái dùng một kết nối TCP cho nhiều request; tiết kiệm bắt tay TCP/TLS.
- **Idle timeout**: khoảng thời gian một kết nối rảnh (không có request) trước khi bị đóng.
- **RST**: gói TCP "reset" đóng kết nối **ngay lập tức**, khác FIN (đóng duyên dáng).
- **NoHttpResponseException**: client Apache nhận EOF khi đang chờ response (server/LB đã đóng).

### Cơ chế lỗi (vì sao "reset" chứ không "refused")
~~~text
LB idle timeout = 60s ; pool idle = 120s (pool "ngủ sau")
t=61s  LB đóng socket rảnh  -> gửi FIN/RST tới client
t=90s  app lấy socket đó từ pool (pool tưởng còn sống) -> gửi request
       socket đã đóng -> kernel trả RST -> Connection reset / NoHttpResponse
~~~

### Cách đặt cho khớp
- **Thứ tự**: {{pool idle (keepalive-time)}} < {{server/LB idle timeout}}. Ví dụ LB 60s → pool đặt 30–45s.
- **Kiểm tra kết nối**: Apache HttpClient {{setValidateAfterInactivity}}; HikariCP có {{keepaliveTime}} (HikariCP 4.0+) để ping kết nối nhàn rỗi; tránh rely hoàn toàn vào TCP keepalive (mặc định 2 giờ).
- **Retry an toàn**: chỉ retry request **idempotent** (GET) khi gặp connection reset trước khi gửi; không retry POST blindly.
- **Đồng bộ với hạ tầng**: đọc tài liệu LB (AWS ALB idle mặc định 60s, NLB 350s) và đặt pool thấp hơn.

### Ví dụ đời thực
Order-service (Apache HttpClient pool, keepalive 120s) gọi payment qua ALB (idle 60s). Mỗi ~60s, một loạt {{NoHttpResponseException}} lúc tải thấp. Điều tra: tcpdump cho thấy ALB gửi FIN cho kết nối rảnh, pool vẫn giữ. Xử lý: đặt {{setKeepAliveStrategy}} trả 30s, {{validateAfterInactivity=5s}}, retry GET idempotent 1 lần. Kết quả: lỗi reset về 0, p99 giảm ~30 ms (bớt bắt tay lại).

### Trả lời mẫu khi phỏng vấn
"Lỗi kiểu NoHttpResponseException hay Connection reset trên keep-alive thường do lệch idle timeout: bên đóng trước là LB hoặc server, nhưng pool của client giữ lâu hơn nên tưởng kết nối còn sống và gửi request lên một socket đã đóng, nhận RST. Nguyên tắc là idle timeout của pool phải ngắn hơn của mọi bên đứng sau, ví dụ LB 60 giây thì pool đặt 30 đến 45 giây. Mình cũng bật validateAfterInactivity hoặc keepaliveTime để loại kết nối chết, và chỉ retry request idempotent. Quan trọng là đọc tài liệu LB để biết idle thật, đừng đoán."

> Senior tip: TCP keepalive mặc định ~2 giờ là **quá dài** so với idle timeout của LB; đừng trông cậy vào nó. Luôn đặt pool idle < LB idle < server timeout, và kiểm chứng bằng tcpdump (thấy FIN/RST từ phía nào đóng trước).`,
    follow: [
      'Vì sao chỉ retry được request idempotent, và làm sao biết request nào idempotent?',
      'AWS ALB và NLB có idle timeout khác nhau ra sao, ảnh hưởng cấu hình pool thế nào?'
    ],
    tags: ['keep-alive', 'idle timeout', 'NoHttpResponseException', 'Connection reset', 'load balancer']
  },
  {
    id: 'osnet-004',
    topic: 'osnet',
    level: 'senior',
    q: 'Phân biệt FIN và RST trong TCP, và giải thích "half-open connection" (kết nối nửa mở). Trong service Java, tình huống nào tạo ra half-open, vì sao pool vẫn "thấy" kết nối sống, và làm sao phát hiện?',
    a: `**Tóm tắt:** **FIN** là đóng kết nối **duyên dáng** (mỗi chiều một FIN/ACK, còn trạng thái TIME_WAIT/CLOSE_WAIT); **RST** là đóng **cắt đứt ngay** (không trao đổi, dùng khi lỗi/hết socket/kết nối tới cổng đóng). **Half-open** là khi **một bên đã đóng sập** (thường do crash, cáp rút, hoặc Bên A gửi RST) nhưng **Bên B chưa biết** và vẫn giữ socket ở ESTABLISHED. Pool của B vẫn trả socket đó ra vì nó chỉ nhìn trạng thái cục bộ; gửi request lên → nhận RST/timeout. Phát hiện bằng TCP keepalive, validate-on-borrow, hoặc lỗi ở lần gửi kế tiếp.

### Hiểu nhanh
FIN giống treo điện thoại đúng cách: nói "mình cúp nhé", chờ "vâng". RST giống giật phích cắm: đường dây tắt ngay, không chào hỏi. Half-open giống bạn gọi cho một người, họ đã tắt máy/đổi số nhưng điện thoại bạn vẫn hiện "đang kết nối" — bạn nói mãi mà không ai nghe, đến khi có tín hiệu lỗi mới biết.

### Thuật ngữ
- **FIN**: gói báo hết dữ liệu gửi; đóng êm, có ACK.
- **RST**: gói reset, đóng tức thì; không đảm bảo dữ liệu đã tới.
- **Half-open**: một đầu đã đóng, đầu kia chưa nhận biết → socket cục bộ vẫn ESTABLISHED.
- **TCP keepalive**: gói dò (probe) định kỳ để phát hiện peer chết; mặc định ~2 giờ.

### Vì sao pool "thấy sống"
~~~text
B (app + pool) vẫn giữ socket ESTABLISHED cục bộ (kernel chưa nhận FIN/RST)
pool.check() chỉ nhìn fd còn mở -> tưởng còn dùng được
B gửi request -> tới A đã đóng -> A (hoặc router) trả RST -> B nhận Connection reset
~~~

### Tình huống Java hay gặp
- **Pod/VM bị kill -9 hoặc mất mạng đột ngột**: không kịp gửi FIN → peer giữ half-open.
- **LB/firewall idle cut**: bảng conntrack hết hạn, gói sau bị drop/RST.
- **Client đóng trước, server chưa đọc**: phía server thành half-open (gần với CLOSE_WAIT nếu app không close).

### Cách phát hiện & xử lý
- **Bật TCP keepalive có kiểm soát** (dưới 2 giờ): Java {{Socket.setKeepAlive(true)}}; điều chỉnh {{tcp_keepalive_time/intvl/probes}} ở OS.
- **Pool validate-on-borrow / keepaliveTime** (HikariCP, Apache HttpClient) để loại socket chết trước khi dùng.
- **Retry idempotent** khi gặp RST ở request đầu (kết nối "mới lấy ra").
- **Giám sát**: số lượng half-open không đếm trực tiếp bằng ss, nhưng ESTABLISHED "treo" + không có dữ liệu là dấu hiệu; dùng tcpdump thấy RST.

### Trả lời mẫu khi phỏng vấn
"FIN là đóng duyên dáng, mỗi chiều một gói, còn RST là cắt đứt ngay, thường khi lỗi hoặc tới cổng đóng. Half-open là khi một bên đã tắt mà bên kia chưa biết, socket cục bộ vẫn ESTABLISHED, nên pool vẫn trả ra và request nhận RST. Trong Java hay gặp khi Pod bị kill -9, mất mạng, hoặc firewall cắt kết nối rảnh. Mình phát hiện bằng cách bật TCP keepalive ngắn hơn mặc định hai giờ, dùng validate-on-borrow hoặc keepaliveTime ở pool, và retry idempotent ở request đầu. tcpdump thấy RST từ phía peer là xác nhận."

> Senior tip: Đừng bật keepalive mà không chỉnh {{tcp_keepalive_time}} — mặc định 7200s (2 giờ) gần như vô dụng để phát hiện half-open. Đặt probe ~30–60s ở OS hoặc dựa vào pool validate; và nhớ half-open ở server lâu ngày chính là nguồn rò rỉ fd.`,
    follow: [
      'CLOSE_WAIT và half-open khác nhau thế nào, cái nào là bug của app?',
      'Vì sao firewall/LB có idle timeout riêng và nó ảnh hưởng half-open ra sao?'
    ],
    tags: ['FIN', 'RST', 'half-open', 'TCP keepalive', 'connection pool']
  },
  {
    id: 'osnet-005',
    topic: 'osnet',
    level: 'senior',
    q: 'Một API Java có p99 nhảy từ 5 ms lên 45 ms đều đặn ở một số endpoint nhỏ. Bạn nghi Nagle + delayed ACK. Hãy giải thích cơ chế gây trễ ~40 ms, cách xác nhận bằng tcpdump, và vì sao {{TCP_NODELAY}} thường là lựa chọn đúng cho API.',
    a: `**Tóm tắt:** **Nagle** gộp các byte nhỏ để bớt gói (chỉ gửi khi đã ACK gói trước hoặc có đủ MSS), còn **delayed ACK** ở peer hoãn ACK ~40 ms để hy vọng gộp ACK với dữ liệu. Hai cơ chế "chờ nhau" tạo vòng lặp: bên gửi chờ ACK, bên nhận chờ dữ liệu → mỗi request nhỏ bị trễ ~40 ms. Xác nhận bằng {{tcpdump}} thấy khoảng cách ~40 ms giữa gói và ACK. Với API request/response nhỏ, đặt {{TCP_NODELAY}} (tắt Nagle) trên socket là đúng; đây cũng là mặc định của nhiều HTTP client hiện đại.

### Hiểu nhanh
Nagle là người bán hàng thích "gom đủ đơn mới gửi" để tiết kiệm chuyến xe; delayed ACK là khách "cứ để lát đã, biết đâu có thêm hàng thì xác nhận một thể". Hai bên cùng chờ nhau → mỗi chuyến trễ đúng một nhịp ~40 ms. Với API cần trả lời nhanh từng request nhỏ, "gom đơn" phản tác dụng: tắt Nagle (TCP_NODELAY) để gửi ngay.

### Thuật ngữ
- **Nagle algorithm**: giảm số gói nhỏ bằng cách giữ byte nhỏ cho tới khi có ACK hoặc đủ một MSS.
- **Delayed ACK**: bên nhận hoãn gửi ACK (thường tới ~40 ms trên Linux) để gộp với dữ liệu chiều ngược.
- **MSS**: kích thước payload tối đa mỗi gói (phụ thuộc MTU).
- **TCP_NODELAY**: socket option tắt Nagle, gửi ngay không gộp.

### Cơ chế 40 ms
~~~text
App viết header nhỏ (vd 8 byte) -> Nagle giữ lại vì còn gói chưa ACK
Peer nhận, delayed ACK chờ ~40ms hoping gộp dữ liệu
=> app không gửi tiếp, peer không ACK  -> cả hai đứng ~40ms
=> mỗi request nhỏ +1 nhịp 40ms  -> p99 5ms -> 45ms
~~~

### Xác nhận bằng tcpdump
~~~bash
# Bắt gói tới cổng app, xem mốc thời gian
tcpdump -i any -n 'tcp port 8080' -ttt
# Thấy cặp: gói dữ liệu ... rồi ~0.040s sau mới có ACK  => dấu hiệu delayed ACK + Nagle
# So sánh: tắt NODELAY rồi đo lại p99
~~~
Ngoài ra dùng {{ss -i}} để xem cờ, và so sánh p99 trước/sau khi đặt {{TCP_NODELAY}}.

### Liên quan Java
- Java: {{Socket.setTcpNoDelay(true)}}; với Reactor Netty/Apache HttpClient thường đã bật; kiểm tra cấu hình nếu tự tạo socket.
- Nagle **không** phải luôn xấu: với luồng truyền file lớn, ghi liên tục, nó giảm số gói. Chỉ tắt cho giao thức request/response nhỏ, độ trễ nhạy.
- Cẩn thận: tắt Nagle làm tăng số gói nhỏ → tăng overhead header; đo bằng số gói và CPU.

### Ví dụ đời thực
Service {{search-api}} gọi Redis/HTTP nội bộ với payload ~200 byte. p99 45 ms đều đặn, CPU thấp. tcpdump thấy mỗi cặp request/response cách ~40 ms. Đặt {{TCP_NODELAY}} trên client socket (hoặc bật trong thư viện) → p99 về ~6 ms, throughput tăng ~15% nhờ bớt chờ.

### Trả lời mẫu khi phỏng vấn
"Triệu chứng p99 tăng đều ~40 ms ở request nhỏ rất giống Nagle gặp delayed ACK: bên gửi Nagle giữ byte nhỏ chờ ACK, bên nhận hoãn ACK khoảng 40 ms chờ dữ liệu, hai bên chờ nhau. Mình xác nhận bằng tcpdump, thấy khoảng cách 40 ms giữa gói và ACK. Với API request/response nhỏ, mình đặt TCP_NODELAY để tắt Nagle, gửi ngay. Nagle vẫn hữu ích cho luồng lớn ghi liên tục, nên mình chỉ tắt cho socket độ trễ nhạy và đo lại p99 cùng số gói để chắc không tăng overhead."

> Senior tip: 40 ms là con số "kinh điển" của delayed ACK trên Linux, nhưng giá trị có thể khác; đừng cố định tư duy 40 ms — hãy **đo bằng tcpdump**. Nhiều HTTP client (gRPC, Netty) mặc định đã TCP_NODELAY; nếu tự dựng socket mà quên, đây là lỗi phổ biến.`,
    follow: [
      'Nagle có khi nào có lợi không, và với loại traffic nào?',
      'Làm sao phân biệt trễ do Nagle với trễ do queue/GC bằng công cụ?'
    ],
    tags: ['Nagle', 'delayed ACK', 'TCP_NODELAY', 'latency', 'tcpdump']
  },
  {
    id: 'osnet-006',
    topic: 'osnet',
    level: 'senior',
    q: 'Khi gọi service ở region khác (xuyên vùng, RTT cao), throughput một kết nối TCP đơn rất thấp dù băng thông khả dụng lớn. Hãy giải thích send/receive buffer, window và bandwidth-delay product, và vì sao phải tăng buffer.',
    a: `**Tóm tắt:** Throughput một kết nối TCP bị chặn bởi **cửa sổ trượt (window)**: không có gói mới nào được gửi khi số byte "đang bay" chưa được ACK vượt window. Giới hạn này ≈ **bandwidth-delay product (BDP) = băng thông × RTT**. Nếu **send/receive buffer** (hoặc window) nhỏ hơn BDP, kết nối không "lấp đầy đường ống" dù băng thông còn. Xuyên region RTT lớn (ví dụ 150 ms) → BDP lớn → phải tăng {{tcp_wmem}}/{{tcp_rmem}} và {{window scaling}} để đạt throughput.

### Hiểu nhanh
Đường truyền giống một đường ống dài: bạn rót nước (gói) vào, phải đợi nước chảy tới cuối (ACK) mới rót tiếp một lượng tương ứng. Ống càng dài (RTT lớn) và càng to (băng thông cao) thì lượng nước "đang nằm trong ống" (BDP) càng nhiều. Nếu bình chứa (buffer) nhỏ hơn lượng cần để lấp ống, ống luôn rỗng một phần → không đạt công suất.

### Thuật ngữ
- **Send/receive buffer**: bộ nhớ kernel giữ dữ liệu chưa gửi / chưa đọc.
- **Window (cửa sổ)**: số byte tối đa được phép "đang bay" chưa ACK.
- **RTT**: thời gian khứ hồi một gói (round-trip time).
- **BDP (bandwidth-delay product)**: băng thông × RTT — lượng dữ liệu tối đa có thể nằm trên đường truyền.
- **Window scaling**: tuỳ chọn TCP cho phép window > 64KB (cần bật, mặc định Linux bật).

### Vì sao throughput thấp
~~~text
Throughput ≈ window / RTT
Ví dụ xuyên region: RTT 150ms, window 64KB
=> 65536 B / 0.15 s ≈ 437 KB/s ≈ 3.5 Mbps  (dù đường truyền 1 Gbps)
=> muốn 1 Gbps với RTT 150ms cần window ≈ 1e9/8 * 0.15 ≈ 18.75 MB (BDP)
~~~

### Liên quan Java & OS
- OS: {{net.ipv4.tcp_rmem}} và {{net.ipv4.tcp_wmem}} (min/default/max); tăng default/max cho đường RTT cao. Kiểm tra {{sysctl net.ipv4.tcp_rmem}}.
- Java: ít khi chỉnh trực tiếp; đặt qua OS. Với NIO/Netty có thể set send/receive buffer trên channel.
- **HTTP/2 multiplexing** giúp nhiều request dùng chung một kết nối → tận dụng BDP tốt hơn nhiều kết nối nhỏ.
- Đo: {{ss -i}} hiển thị cwnd, rtt, c avail; {{iperf3}} đo throughput thực; {{tcpdump}} xem window.

### Ví dụ đời thực
Service ở Singapore gọi DB ở Frankfurt (RTT ~160 ms), một kết nối chỉ đạt ~4 Mbps dù VPN 500 Mbps. {{ss -i}} cho thấy cửa sổ nhỏ. Nâng {{tcp_rmem}}/{{tcp_wmem}} max lên 16 MB và bật window scaling → throughput lên ~300 Mbps, thời gian đồng bộ giảm 70%.

### Trả lời mẫu khi phỏng vấn
"Một kết nối TCP đơn bị chặn bởi cửa sổ: throughput xấp xỉ window chia RTT. Xuyên region RTT lớn nên BDP, tức băng thông nhân RTT, rất cao; nếu buffer hay window nhỏ hơn BDP thì không lấp đầy đường ống, dù băng thông còn. Ví dụ RTT 160 ms mà window 64KB thì chỉ tầm vài Mbps. Mình tăng tcp_rmem và tcp_wmem, đảm bảo window scaling bật, và dùng HTTP/2 để nhiều request chung một kết nối. Đo bằng iperf3 và ss -i để xem cwnd, rtt."

> Senior tip: Đừng tăng buffer một cách mù quáng: buffer quá lớn trên **nhiều** kết nối gây "bufferbloat" và tốn RAM. Tính BDP cho đường thực tế rồi đặt vừa đủ; đo bằng iperf3 + ss -i trước và sau, không đoán theo cảm giác.`,
    follow: [
      'Window scaling là gì và vì sao không bật thì throughput bị chặn ở mức thấp?',
      'HTTP/2 multiplexing giúp gì cho throughput qua đường RTT cao?'
    ],
    tags: ['TCP window', 'bandwidth-delay product', 'buffer', 'RTT', 'throughput']
  },
  {
    id: 'osnet-007',
    topic: 'osnet',
    level: 'lead',
    q: 'Một số client sau khi kết nối qua VPN/tunnel bị treo khi tải POST vừa đủ lớn, trong khi request nhỏ vẫn OK. Bạn nghi MTU/MSS và phân mảnh. Hãy giải thích MTU, MSS, vì sao tunnel làm treo, và cách chẩn đoán (ping DF, tcpdump).',
    a: `**Tóm tắt:** **MTU** là kích thước gói tối đa một đường truyền chở được (Ethernet thường 1500 byte); **MSS = MTU − IP header − TCP header** (thường 1460). **Tunnel/VPN** bọc thêm header (GRE, IPsec, WireGuard) làm MTU hiệu dụng **nhỏ hơn 1500**, nên gói lớn vượt MTU. Nếu **DF (Don't Fragment)** bật và thiếu **PMTUD** (hoặc ICMP bị chặn), gói lớn bị **drop âm thầm** → kết nối **treo** đúng lúc payload lớn; request nhỏ vẫn qua. Chẩn đoán: {{ping -M do -s}} tìm MTU tối đa, {{tcpdump}} thấy gói lớn không tới đích, và đặt {{MSS clamp}} hoặc giảm MTU.

### Hiểu nhanh
Gửi bưu kiện: MTU là kích thước tối đa khe hòm thư; MSS là phần hàng lọt khe sau khi trừ "vỏ hộp" (header). Tunnel giống nhét bưu kiện vào một hộp lớn hơn để đi đường hầm — hộp ngoài chiếm chỗ, khe trong hẹp lại. Nếu gói quá to mà không được "cắt nhỏ" (fragment) và cũng không báo "to quá" (ICMP bị chặn), bưu kiện biến mất; thư nhỏ vẫn tới, thư lớn thì "treo".

### Thuật ngữ
- **MTU**: kích thước frame/packet tối đa (IP layer) một link chở được.
- **MSS**: payload TCP tối đa = MTU − 20 (IP) − 20 (TCP) = 1460 với MTU 1500.
- **DF (Don't Fragment)**: cờ IP yêu cầu không phân mảnh; nếu vượt MTU, router gửi ICMP "fragmentation needed".
- **PMTUD (Path MTU Discovery)**: dò MTU nhỏ nhất trên đường đi dựa vào ICMP đó.
- **MSS clamp**: sửa MSS trong gói SYN để mọi gói sau nhỏ hơn MTU tunnel.

### Vì sao treo
~~~text
VPN/tunnel: MTU hiệu dụng 1400 (vd WireGuard) hay 1438 (IPsec)
Gói 1500 byte, DF=1 -> router tunnel không chở nổi
  - Nếu ICMP "frag needed" bị firewall chặn -> client không biết -> treo
  - Nếu không clamp MSS -> gói cứ 1500 -> rớt -> TCP retransmit mãi
Request nhỏ (< MTU) -> qua bình thường; POST lớn -> treo
~~~

### Chẩn đoán
~~~bash
# Tìm MTU tối đa không phân mảnh (Linux): -M do = DF, -s kích thước payload
ping -M do -s 1472 203.0.113.10     # 1472 + 28 = 1500; nếu fail -> giảm dần
# tcpdump: thấy gói lớn tới tunnel nhưng không tới đích, hoặc ICMP frag needed
tcpdump -i any -n 'icmp[icmptype]==icmp-unreach-type3' -c 10
tcpdump -i any -n 'host 203.0.113.10 and tcp port 8443' -vv
~~~
Nếu MTU tối đa < 1500 → đặt {{MSS clamp}} (iptables TCPMSS --clamp-mss-to-pmtu) hoặc hạ MTU interface.

### Liên quan
- K8s/CNI (Calico, overlay) cũng có MTU riêng; sai MTU gây đúng triệu chứng "nhỏ OK, lớn treo".
- Ứng dụng không sửa được trực tiếp; đây là cấu hình OS/mạng/tunnel.

### Trả lời mẫu khi phỏng vấn
"MTU là kích thước gói tối đa, MSS là payload TCP sau khi trừ header, thường 1460. Tunnel hay VPN bọc thêm header nên MTU hiệu dụng nhỏ hơn 1500; gói lớn vượt MTU mà DF bật và ICMP bị chặn thì bị drop âm thầm, nên request nhỏ vẫn OK còn POST lớn thì treo. Mình chẩn đoán bằng ping -M do -s để tìm MTU tối đa, và tcpdump để xem gói lớn có tới đích không. Cách sửa là MSS clamp hoặc hạ MTU interface; trong Kubernetes cũng phải để ý MTU của CNI."

> Senior tip: Triệu chứng "GET nhỏ OK, POST lớn treo" gần như luôn là MTU/MSS hoặc PMTUD bị chặn ICMP. Đừng tăng timeout ứng dụng để "chữa" — sẽ chỉ treo lâu hơn. Kiểm tra ping DF trước, rồi MSS clamp; đây là lỗi hạ tầng, không phải bug code.`,
    follow: [
      'PMTUD vì sao hỏng khi firewall chặn ICMP, và MSS clamp giải quyết ra sao?',
      'Overlay network trong Kubernetes ảnh hưởng MTU thế nào?'
    ],
    tags: ['MTU', 'MSS', 'PMTUD', 'VPN', 'fragmentation', 'tcpdump']
  },
  {
    id: 'osnet-008',
    topic: 'osnet',
    level: 'senior',
    q: 'Phân biệt connect timeout, read timeout và pool acquire timeout trong một service Java gọi DB và gọi HTTP. Mỗi loại chặn ở giai đoạn nào, nếu thiếu thì triệu chứng gì, và bạn đặt giá trị dựa trên đâu?',
    a: `**Tóm tắt:** **Connect timeout** chặn ở bước **bắt tay TCP** (gói SYN tới SYN-ACK) — thiếu thì request treo trước khi gửi gì. **Read timeout** chặn ở bước **chờ response** sau khi đã gửi — thiếu thì thread kẹt chờ downstream chậm mãi. **Pool acquire timeout** chặn ở bước **lấy một kết nối từ pool** (HikariCP {{connectionTimeout}}) — thiếu thì request xếp hàng vô hạn khi pool cạn. Đặt giá trị theo **ngân sách thời gian (deadline)** của request: connect ngắn (dưới 1s), read theo SLO, pool acquire nhỏ hơn deadline tổng.

### Hiểu nhanh
Ba chốt ở ba đoạn: connect là "gọi có đổ chuông không", read là "đầu dây bên kia có trả lời không", pool acquire là "có ghế trống để ngồi không". Nếu chỉ đặt một chốt mà bỏ hai chốt kia, request vẫn có thể kẹt ở đoạn không canh — ví dụ pool cạn mà không có acquire timeout thì cả trăm thread đứng chờ ghế.

### Thuật ngữ
- **Connect timeout**: thời gian tối đa để thiết lập kết nối TCP (+TLS nếu có).
- **Read timeout (socket timeout)**: thời gian tối đa chờ dữ liệu/response sau khi gửi.
- **Pool acquire timeout**: thời gian tối đa chờ lấy kết nối từ pool (HikariCP: {{connectionTimeout}}, mặc định 30s).
- **Deadline**: tổng thời gian cả request được phép chạy; các timeout phải nằm trong deadline.

### Giai đoạn & triệu chứng khi thiếu
~~~text
connect timeout   : chặn SYN -> SYN-ACK       thiếu => treo ở bắt tay (downstream chết, IP không route)
read timeout      : chặn sau khi gửi -> đọc    thiếu => thread kẹt, pool/thread cạn dần, latency tăng
pool acquire      : chặn trước khi có connection thiếu => request xếp hàng vô hạn, không lỗi rõ ràng
~~~

### Liên quan Java
- HTTP: {{HttpClient.connectTimeout}} + {{request timeout}}; Apache {{RequestConfig.connectTimeout/socketTimeout/connectionRequestTimeout}}; HikariCP {{connectionTimeout}}.
- DB (HikariCP): {{connectionTimeout}} (acquire), {{validationTimeout}}, {{keepaliveTime}}; statement/query timeout ở tầng JDBC.
- Nguyên tắc: connect < read; mọi timeout < deadline; pool acquire < deadline để còn chỗ xử lý.

### Ví dụ đời thực
Order-service gọi payment (read timeout 800 ms) và DB (HikariCP connectionTimeout 30s). Khi pool cạn do một query chậm, request xếp hàng 30s → thread pool 200 cạn → toàn service đứng. Xử lý: giảm HikariCP connectionTimeout còn 2s, thêm statement timeout 3s, read timeout 1s. P99 từ 30s về 400 ms, không còn "đứng toàn cục".

### Trả lời mẫu khi phỏng vấn
"Ba timeout chặn ba giai đoạn khác nhau. Connect timeout chặn ở bắt tay TCP, thiếu thì treo trước khi gửi. Read timeout chặn lúc chờ response, thiếu thì thread kẹt và pool cạn dần. Pool acquire timeout chặn lúc lấy kết nối từ pool, thiếu thì request xếp hàng vô hạn khi pool cạn. Mình đặt theo deadline của request: connect dưới một giây, read theo SLO, và pool acquire nhỏ hơn deadline tổng. Kinh nghiệm là thiếu acquire timeout rất nguy hiểm vì không có lỗi rõ ràng, chỉ thấy cả service đứng."

> Senior tip: HikariCP connectionTimeout mặc định 30 giây là **quá dài** cho API đồng bộ; đặt 1–3 giây để fail nhanh còn hơn dồn ứ. Và luôn có statement/query timeout ở DB — read timeout ở client không hủy được query đang chạy ở server.`,
    follow: [
      'Vì sao read timeout ở client không hủy được query đang chạy ở DB, và cần gì thêm?',
      'Deadline propagation giữa các hop ảnh hưởng cách đặt timeout thế nào?'
    ],
    tags: ['connect timeout', 'read timeout', 'pool acquire timeout', 'HikariCP', 'deadline']
  },
  {
    id: 'osnet-009',
    topic: 'osnet',
    level: 'senior',
    q: 'Một Pod Java báo "Too many open files" (EMFILE). Bạn giải thích file descriptor là gì, vì sao socket cũng tính là fd, giới hạn ở đâu (ulimit, {{/proc/<pid>/limits}}, {{LimitNOFILE}}), và cách chẩn đoán + sửa gốc thay vì chỉ tăng số.',
    a: `**Tóm tắt:** **File descriptor (fd)** là số nguyên không âm mà kernel cấp cho mỗi thứ process mở (file, socket, pipe…); giới hạn số fd do **ulimit {{nofile}}** / {{/proc/<pid>/limits}} quy định, trong container do {{LimitNOFILE}} (systemd) hoặc image đặt. **Mỗi socket TCP cũng là một fd**, nên rò rỉ kết nối/stream không đóng sẽ tiến tới trần fd → {{Too many open files}} (EMFILE). Chẩn đoán: {{ls /proc/PID/fd | wc -l}} so với {{/proc/PID/limits}}, {{lsof}} xem loại fd nào chiếm; sửa gốc ở code (đóng stream/response, dùng pool), tăng limit chỉ là nới biên.

### Hiểu nhanh
fd giống "số vé gửi đồ": mỗi lần bạn gửi túi (mở file, mở kết nối) bạn nhận một số vé; ra phải đưa vé (đóng) để lấy lại. Nếu bạn gửi đồ liên tục mà không lấy lại, hết vé → "Too many open files". Socket cũng là một túi phải gửi, nên mở kết nối mà không đóng sẽ ngốn vé nhanh.

### Thuật ngữ
- **File descriptor**: handle số nguyên cho tài nguyên đã mở; 0/1/2 là stdin/stdout/stderr.
- **EMFILE**: lỗi "quá nhiều file đang mở" ở mức **process**.
- **ENFILE**: lỗi "quá nhiều file đang mở" ở mức **toàn hệ thống** (khác EMFILE).
- **ulimit -n / LimitNOFILE**: giới hạn fd (soft/hard) cho process.

### Vì sao socket tính là fd
~~~text
Mỗi kết nối TCP = 1 socket = 1 fd trong process
Mỗi response/stream không đóng = thêm fd treo
fd tăng đơn điệu -> chạm nofile (vd 1024) -> open() trả EMFILE
~~~

### Chẩn đoán
~~~bash
# Giới hạn hiện tại của process
cat /proc/1/limits | grep 'open files'      # Max open files (soft/hard)
# Số fd đang mở và phân loại
ls /proc/1/fd | wc -l
lsof -nP -p 1 | awk '{print $5}' | sort | uniq -c | sort -rn | head   # file/socket/pipe...
# Trong container: ulimit -n ; K8s -> LimitNOFILE trong Dockerfile/systemd
~~~

### Sửa (đúng thứ tự)
1. **Gốc (code)**: đóng stream/response trong try-with-resources; dùng **một** HTTP client có pool; tránh mở file lặp; đóng {{ResultSet}}/{{Statement}}.
2. **Nới biên**: tăng {{LimitNOFILE}} (systemd) hoặc {{ulimit -n}}/image lên 65536; K8s dùng securityContext/sysctl nếu cần.
3. **Giám sát**: metric {{process_files_open_files}} (Micrometer) + alert ở 80% ngưỡng; theo dõi xu hướng fd theo loại.

### Ví dụ đời thực
Service gọi đối tác tạo {{HttpClient}} mới mỗi request (như osnet-002) → fd socket tăng dần, sau ~2 giờ chạm 1024 → EMFILE, Pod CrashLoop. {{ls /proc/1/fd | wc -l}} ~1024, {{lsof}} phần lớn là IPv4 socket. Dùng client chung + đóng response → fd ổn định ~250; tăng LimitNOFILE lên 65536 để có biên an toàn.

### Trả lời mẫu khi phỏng vấn
"File descriptor là số handle cho mọi thứ process mở, và mỗi socket TCP cũng là một fd, nên rò rỉ kết nối sẽ đội fd lên trần và báo Too many open files, tức EMFILE ở mức process. Mình xem giới hạn trong /proc/PID/limits và đếm fd bằng ls /proc/PID/fd, phân loại bằng lsof để biết là socket hay file. Sửa gốc là đóng stream và response đúng cách, dùng một HTTP client có pool; tăng LimitNOFILE chỉ là nới biên. Mình cũng thêm metric process_files_open_files và alert ở 80%."

> Senior tip: Phân biệt EMFILE (một process) với ENFILE (toàn hệ thống): nếu tăng ulimit mà vẫn lỗi và nhiều process cùng báo, có thể là ENFILE do sysctl {{fs.file-max}}. Và trong container, {{/proc/1/limits}} của PID 1 mới là cái có ý nghĩa — đừng đọc ulimit của shell ngoài.`,
    follow: [
      'EMFILE khác ENFILE thế nào, và vì sao tăng ulimit không cứu được ENFILE?',
      'Vì sao trong container phải xem giới hạn của PID 1 chứ không phải shell?'
    ],
    tags: ['file descriptor', 'Too many open files', 'EMFILE', 'ulimit', 'LimitNOFILE']
  },
  {
    id: 'osnet-010',
    topic: 'osnet',
    level: 'lead',
    q: 'Bạn dùng gRPC/HTTP2 giữa các service trên Kubernetes và thấy tải dồn vào một Pod. Hãy giải thích L4 vs L7 load balancer, vì sao L4 + kết nối dài gây mất cân bằng, và sticky connection ảnh hưởng thế nào; cách khắc phục.',
    a: `**Tóm tắt:** **L4 load balancer** cân bằng theo **kết nối** (chỉ nhìn IP:port, không đọc nội dung), còn **L7** đọc được **từng request** (HTTP header, path) nên chia theo request. **gRPC/HTTP2 giữ một kết nối TCP dài và đa luồng (multiplexing)**, nên L4 chỉ thấy "một kết nối" → dồn toàn bộ request vào **một Pod**; đó là **sticky connection** ở mức L4. Khắc phục: dùng **L7 LB** (Envoy/Istio, ingress đọc HTTP2), hoặc **client-side load balancing** qua headless Service, hoặc gRPC nhìn theo request.

### Hiểu nhanh
L4 giống người gác cổng chỉ nhìn "xe vào cổng" rồi chỉ một làn, không quan tâm trong xe chở gì; một khi xe (kết nối) đã vào làn nào thì mọi chuyến hàng sau (request) đều đi làn đó. L7 giống người soát từng bưu kiện, chia đều theo từng kiện. gRPC gói nhiều request vào một "xe" dài, nên L4 dồn hết vào một làn → một Pod quá tải.

### Thuật ngữ
- **L4 LB**: cân bằng ở tầng giao vận (TCP/UDP), theo IP:port; không đọc payload.
- **L7 LB**: cân bằng ở tầng ứng dụng (HTTP), đọc path/header → chia theo request.
- **Multiplexing (HTTP/2)**: nhiều request dùng chung một kết nối TCP.
- **Sticky connection**: request bám theo kết nối → L4 giữ chúng ở một backend.
- **Headless Service**: Service không có ClusterIP, trả IP các Pod để client tự chọn.

### Vì sao mất cân bằng
~~~text
Client gRPC mở 1 kết nối TCP tới ClusterIP
kube-proxy/L4 LB chọn 1 Pod cho kết nối đó (theo conntrack)
HTTP/2 đẩy mọi request qua cùng kết nối
=> 100% request tới 1 Pod; 9 Pod khác rảnh
~~~

### Cách khắc phục
1. **L7 LB**: Envoy/Istio hoặc ingress (nginx) đọc HTTP2, chia theo request → dùng cho mesh.
2. **Client-side LB**: gRPC client tự chọn endpoint qua **headless Service** + resolver (round_robin).
3. **Đặt lại kết nối**: giảm {{max connection age}}/idle để L4 bớt dồn (giải pháp hên xui, không thật).
4. **Pool nhiều kết nối phía client** thay vì một.

### Liên quan Java
- gRPC Java: {{managedChannel}} với name resolver + round_robin; hoặc qua mesh.
- K8s: headless Service + app tự cân bằng; hoặc cài Istio/Linkerd.

### Ví dụ đời thực
6 Pod {{order-service}} gọi {{inventory}} qua gRPC, ClusterIP. {{kubectl top pods}} cho thấy 1 Pod CPU 90%, 5 Pod ~10%. Nguyên nhân: L4 dồn 1 kết nối HTTP2. Chuyển sang headless Service + round_robin client, hoặc qua Istio → tải chia đều ~15% mỗi Pod, p99 giảm 40%.

### Trả lời mẫu khi phỏng vấn
"L4 LB chỉ nhìn IP và port nên cân bằng theo kết nối; L7 đọc được từng request HTTP nên chia theo request. gRPC dùng HTTP2 giữ một kết nối dài và đa luồng, nên L4 chỉ thấy một kết nối và dồn mọi request vào một Pod, tức sticky connection, các Pod khác rảnh. Mình khắc phục bằng L7 LB như Envoy hay Istio, hoặc client-side load balancing qua headless Service với round_robin. Cách giảm connection age chỉ là chữa cháy. Trong Kubernetes mình hay dùng headless Service hoặc mesh để cân bằng theo request."

> Senior tip: Đây là bẫy kinh điển khi lên Kubernetes với gRPC: "mở thêm Pod mà tải không chia" gần như luôn là L4 + HTTP2. Đừng tăng Pod; hãy đổi sang L7 (mesh/ingress) hoặc client-side LB qua headless Service, và kiểm chứng bằng {{kubectl top pods}} phân bố đều.`,
    follow: [
      'Client-side load balancing với gRPC hoạt động thế nào qua headless Service?',
      'Vì sao giảm max connection age chỉ là giải pháp tạm và có tác dụng phụ gì?'
    ],
    tags: ['L4', 'L7', 'load balancer', 'gRPC', 'HTTP2', 'Kubernetes', 'sticky']
  }
,
  {
    id: 'osnet-011',
    topic: 'osnet',
    level: 'senior',
    q: 'Client Java gọi API qua HTTPS. So sánh TLS 1.2 và TLS 1.3 về số vòng khứ hồi (RTT) khi bắt tay, cơ chế session resumption, và 0-RTT mang lại lợi ích gì cùng rủi ro replay attack là gì.',
    a: `**Tóm tắt:** TLS 1.2 bắt tay đầy đủ cần **2 RTT** (ClientHello→ServerHello/Certificate/ServerHelloDone, ClientKeyExchange/ChangeCipherSpec/Finished, Server ChangeCipherSpec/Finished). TLS 1.3 rút gọn xuống **1 RTT** nhờ gộp key exchange vào ServerHello và loại bỏ ChangeCipherSpec. Session resumption: TLS 1.2 dùng **session ID** (server lưu state) hoặc **session ticket** (client lưu state mã hoá); TLS 1.3 dùng **PSK (Pre-Shared Key)** mode với ticket. **0-RTT** cho client gửi data ngay trong ClientHello dùng PSK, giảm 1 RTT nhưng **data 0-RTT có thể bị replay** (kẻ tấn công bắt gói và gửi lại), nên chỉ dùng cho request idempotent (GET, không dùng cho POST/thanh toán).

### Hiểu nhanh
Hãy hình dung bắt tay như gặp gỡ bạn cũ. TLS 1.2: bạn chào, bạn kia chào lại, xuất trình giấy tờ, bạn xác nhận, bạn kia xác nhận — 2 lượt qua lại. TLS 1.3: bạn chào kèm chìa khóa, bạn kia chào lại kèm chìa khóa — xong 1 lượt. Session resumption giống "bạn đã gặp nhau hôm qua": TLS 1.2 dùng thẻ hội viên (server lưu) hoặc vé giấy (client lưu); TLS 1.3 dùng chìa khóa chia sẻ (PSK) từ vé hôm qua. 0-RTT là bạn đưa luôn quà khi chào, không đợi phản hồi — nhanh nhưng nếu kẻ xấu nghe lén và làm lại lượt chào, bạn nhận quà hai lần.

### Thuật ngữ
- **RTT (Round-Trip Time)**: thời gian một gói tin đi từ client đến server và quay lại.
- **ClientHello / ServerHello**: gói bắt đầu bắt tay, chứa phiên bản TLS, cipher suite, random, extension.
- **Key exchange**: quá trình hai bên đồng thuận khóa đối xứng (AES/ChaCha20) từ khóa công khai.
- **Session ID**: server lưu state phiên (cipher, master secret) và trả ID cho client; lần sau client gửi ID để resume.
- **Session ticket**: server mã hoá state phiên bằng khóa chỉ server biết, gửi cho client; client lưu ticket, lần sau gửi ticket để resume (server không lưu state).
- **PSK (Pre-Shared Key)**: khóa đối xứng được tạo từ phiên trước, dùng để resume mà không cần key exchange công khai.
- **0-RTT (Zero Round-Trip Time)**: client gửi dữ liệu ứng dụng ngay trong ClientHello bằng PSK, không đợi ServerHello.
- **Replay attack**: kẻ tấn công bắt gói 0-RTT hợp lệ và gửi lại (replay) để server xử lý trùng lặp.

### So sánh chi tiết

~~~flow
title: So sánh RTT: TLS 1.2, TLS 1.3 và 0-RTT
dir: TB
start[Client bắt đầu kết nối TLS] -> m12[TLS 1.2 đầy đủ: 2 RTT]
start -> m13[TLS 1.3 đầy đủ: 1 RTT]
start -> m0r[TLS 1.3 0-RTT dùng PSK: 0 RTT cho data]
m12 -> d12[Nhiều gói, ChangeCipherSpec]
m13 -> d13[key_share trong Hello, 5 AEAD]
m0r -> d0[ClientHello PSK kèm Early Data]
d0 -> warn[Chỉ GET idempotent, tránh bị replay]
~~~

### Session resumption
- **TLS 1.2**: Session ID (server stateful, không scale tốt) hoặc Session Ticket (stateless, cần xoay khóa mã hoá ticket định kỳ).
- **TLS 1.3**: Chỉ dùng PSK mode. Server gửi **NewSessionTicket** sau handshake; client lưu ticket (chứa PSK, cipher suite, age). Lần sau client gửi **pre_shared_key extension** trong ClientHello. Có hai chế độ: **PSK-only** (0-RTT) và **PSK-(EC)DHE** (1-RTT, thêm forward secrecy).

### 0-RTT: lợi ích và rủi ro
- Lợi ích: giảm 1 RTT cho request đầu, quan trọng cho latency nhạy (CDN, API gateway).
- Rủi ro: **Early data không có forward secrecy** và **có thể bị replay**. Server không phân biệt được request 0-RTT gốc và bản replay.
- **Bảo vệ**: chỉ cho phép 0-RTT trên endpoint **idempotent** (GET, HEAD). Tắt 0-RTT cho POST/PUT/DELETE/thanh toán. Dùng **anti-replay window** (server lưu hash của ClientHello 0-RTT gần đây), nhưng window có hạn.
- Java: {{SSLEngine}} / {{SSLSocket}} hỗ trợ 0-RTT từ JDK 13 ({{setHandshakeApplicationProtocolSelector}}, {{SSLParameters.setEarlyDataEnabled}}). Spring Boot cấu hình qua {{server.ssl.enabled-protocols}} và custom {{SSLContext}}.

### Ví dụ đời thực
Một API gateway phục vụ 50k RPS, RTT trung bình 30 ms. Bật TLS 1.3 + 0-RTT cho endpoint GET /product/{id} (idempotent). Trước: handshake 2 RTT = 60 ms overhead mỗi kết nối mới. Sau: 0-RTT cho request GET lặp, p99 giảm 25 ms, CPU giảm 15% do bớt key exchange. Endpoint POST /order **không bật 0-RTT** vì rủi ro double-charge. Theo dõi metric {{tls_handshake_duration_seconds}} và {{tls_0rtt_replay_detected_total}}.

### Trả lời mẫu khi phỏng vấn
"TLS 1.2 bắt tay cần 2 RTT, TLS 1.3 chỉ 1 RTT nhờ gộp key exchange vào Hello và chỉ giữ 5 cipher suite AEAD. Session resumption: 1.2 dùng Session ID (server lưu state) hoặc Session Ticket (client lưu state mã hoá); 1.3 dùng PSK mode với ticket. 0-RTT cho client gửi data ngay trong ClientHello dùng PSK, giảm 1 RTT nhưng data 0-RTT có thể bị replay attack — kẻ bắt gói gửi lại, server xử lý trùng. Mình chỉ bật 0-RTT cho GET idempotent, tắt cho POST/thanh toán, và dùng anti-replay window. Java 13+ hỗ trợ qua SSLEngine setEarlyDataEnabled."

 > Senior tip: 0-RTT không có forward secrecy vì dùng PSK cũ; nếu khóa ticket bị lộ, toàn bộ early data quá khứ bị giải mã. Xoay khóa ticket (ticket key rotation) thường xuyên (ví dụ 1 tiếng) và giới hạn lifetime ticket. Đừng bật 0-RTT cho mọi thứ — chi phí bảo vệ replay thường vượt lợi ích latency.`,
    follow: [
      'TLS 1.3 loại bỏ cipher suite nào so với 1.2 và vì sao?',
      'PSK-(EC)DHE mode trong TLS 1.3 khác PSK-only ở điểm nào, khi nào dùng cái nào?'
    ],
    tags: ['TLS 1.2', 'TLS 1.3', '0-RTT', 'session resumption', 'replay attack', 'PSK']
  },
  {
    id: 'osnet-012',
    topic: 'osnet',
    level: 'senior',
    q: 'Hai service Java giao tiếp qua mTLS. Bạn thấy lỗi "PKIX path building failed: unable to find valid certification path to requested target". Hãy giải thích mTLS là gì, certificate chain thiếu intermediate gây lỗi này ra sao, và cách khắc phục.',
    a: `**Tóm tắt:** **mTLS (mutual TLS)** là cả client và server đều xuất trình chứng chỉ và xác thực nhau (khác TLS thường chỉ server xác thực). Lỗi **PKIX path building failed** xảy ra khi Java không xây dựng được chuỗi tin cậy từ chứng chỉ peer về **root CA** mà JVM tin cậy (trong {{cacerts}}). Nguyên nhân thường gặp: server/client gửi chứng chỉ **thiếu intermediate CA** (chỉ gửi leaf cert), nên Java không nối được leaf → intermediate → root. Cách sửa: cấu hình server/client gửi **full chain** (leaf + intermediate), hoặc thêm intermediate CA vào {{cacerts}}/truststore của JVM.

### Hiểu nhanh
mTLS giống hai người gặp nhau, **cả hai** đều xuất trình CCCD để xác thực danh tính. Certificate chain giống dây chuyền giới thiệu: leaf cert (CCCD) được ký bởi intermediate CA (công an cấp huyện), intermediate được ký bởi root CA (bộ công an). Java có sổ tay root CA tin cậy ({{cacerts}}). Nếu bạn chỉ đưa CCCD mà không giấy giới thiệu từ huyện, Java không biết CCCD đó do cơ quan uy tín cấp → "PKIX path building failed".

### Thuật ngữ
- **mTLS (mutual TLS)**: cả client và server đều yêu cầu chứng chỉ, verify lẫn nhau.
- **Leaf certificate (end-entity cert)**: chứng chỉ của service (chứa public key, subject DN, SAN).
- **Intermediate CA**: CA trung gian ký leaf cert; root CA ký intermediate (root thường offline).
- **Root CA**: CA gốc tự ký (self-signed), nằm trong trust store ({{cacerts}}) của JVM.
- **Certificate chain**: chuỗi leaf → intermediate(s) → root. Phải gửi đầy đủ leaf + intermediate(s) khi handshake.
- **Trust store (cacerts)**: file JKS/PKCS12 chứa root CA mà JVM tin cậy; mặc định {{JAVA_HOME/lib/security/cacerts}}.
- **Key store**: file chứa private key + leaf cert + chain của service (dùng cho server hoặc client mTLS).
- **PKIX**: thuật toán xây dựng và xác thực đường dẫn chứng chỉ (RFC 5280).

### Vì sao thiếu intermediate gây lỗi
~~~text
Server gửi khi handshake:
  Sai (thiếu intermediate):  [Leaf Cert]
  Đúng (full chain):         [Leaf Cert] + [Intermediate CA] + [Intermediate CA 2...]

JVM verify:
  1. Lấy leaf cert từ peer
  2. Tìm issuer của leaf trong gói tin handshake HOẶC trong trust store
  3. Nếu không thấy intermediate → không nối được tới root → PKIX path building failed
~~~
Nhiều team chỉ cấu hình leaf cert cho server ({{server.ssl.certificate}}), quên {{server.ssl.certificate-chain}} hoặc ghép file PEM leaf+intermediate. Client Java ({{HttpClient}}, {{WebClient}}, gRPC) cũng cần trust store có root CA, và server phải gửi full chain.

### Cách khắc phục
1. **Gửi full chain từ phía server/client**: ghép file PEM theo thứ tự leaf → intermediate → ... (root KHÔNG cần gửi, peer đã có trong trust store).
    ~~~bash
    cat leaf.pem intermediate.pem > fullchain.pem
    # Spring Boot: server.ssl.certificate=fullchain.pem, server.ssl.certificate-private-key=key.pem
    # Hoặc server.ssl.certificate=leaf.pem, server.ssl.certificate-chain=intermediate.pem
    ~~~
2. **Thêm intermediate vào trust store** (nếu không thể sửa phía peer):
    ~~~bash
    keytool -import -alias my-intermediate -file intermediate.pem -keystore $JAVA_HOME/lib/security/cacerts -storepass changeit
    # Hoặc dùng truststore riêng: -Djavax.net.ssl.trustStore=/path/truststore.jks
    ~~~
3. **Kiểm tra chain**: {{openssl s_client -connect host:443 -showcerts}} để xem server gửi những cert nào.
4. **Xoay vòng chứng chỉ (rotation)**: khi intermediate/root thay đổi, phải cập nhật cả key store và trust store không gián đoạn (rolling update).

### Liên quan Java
- **JSSE (Java Secure Socket Engine)**: dùng {{SSLContext}}, {{TrustManager}}, {{KeyManager}}.
- **Spring Boot**: {{server.ssl.key-store}}, {{server.ssl.trust-store}}, {{server.ssl.certificate}}, {{server.ssl.certificate-chain}}.
- **HttpClient / WebClient**: {{SslContextBuilder.forClient().trustManager(trustStore)}}.
- **gRPC Java**: {{NettyChannelBuilder.sslContext(sslContext)}}.
- Debug: bật {{-Djavax.net.debug=ssl:handshake:verbose}} để xem chain được gửi/nhận và bước verify thất bại.

### Ví dụ đời thực
Service A (Spring Boot) gọi service B (gRPC) qua mTLS. Deploy service B version mới, service A ném {{SSLHandshakeException: PKIX path building failed}}. {{openssl s_client -connect svc-b:8443 -showcerts}} chỉ trả 1 cert (leaf), thiếu intermediate. Nguyên nhân: Helm chart service B mới chỉ mount {{tls.crt}} (leaf) mà không mount {{ca.crt}} (intermediate) vào {{certificate-chain}}. Sửa: mount secret chứa full chain hoặc thêm {{certificate-chain}} vào config. Sau khi rolling restart service B, service A kết nối thành công. Đồng thời cập nhật trust store service A thêm root CA mới cho rotation sắp tới.

### Trả lời mẫu khi phỏng vấn
"mTLS là cả client và server đều verify chứng chỉ nhau. Lỗi PKIX path building failed là Java không nối được chain từ leaf cert của peer tới root CA trong cacerts. Thường do peer gửi thiếu intermediate CA. Mình kiểm tra bằng openssl s_client -showcerts, nếu thiếu intermediate thì cấu hình server/client gửi full chain (leaf + intermediate) hoặc thêm intermediate vào trust store. Lưu ý root CA không cần gửi vì peer đã có. Debug bật -Djavax.net.debug=ssl:handshake để xem chi tiết."

 > Senior tip: Đừng thêm leaf cert của peer vào cacerts — đó là anti-pattern, làm vỡ rotation. Chỉ thêm root CA (và intermediate nếu peer không gửi chain). Khi xoay chứng chỉ, dùng **dual trust store**: thêm root mới, giữ root cũ cho tới khi mọi service đã xoay xong, rồi gỡ root cũ.`,
    follow: [
      'Root CA tự ký (self-signed) có khác intermediate CA không, và Java verify root như thế nào?',
      'Khi xoay intermediate CA, bạn cập nhật trust store trên hàng chục service như thế nào không downtime?'
    ],
    tags: ['mTLS', 'PKIX', 'certificate chain', 'intermediate CA', 'trust store', 'SSLHandshakeException']
  },
  {
    id: 'osnet-013',
    topic: 'osnet',
    level: 'mid',
    q: 'Trên cùng IP:443, server Java nhận cả api.a.com và api.b.com nhưng client gọi api.a.com lại nhận chứng chỉ của api.b.com. SNI là gì, vì sao thiếu SNI trả sai cert, và client Java bật SNI thế nào?',
    a: `**Tóm tắt:** **SNI (Server Name Indication)** là extension trong **ClientHello** cho client báo tên domain (hostname) mình muốn kết nối **trước khi** server chọn chứng chỉ. Nếu client **không gửi SNI**, server không biết domain nào được yêu cầu và thường trả **chứng chỉ mặc định** (thường là domain đầu tiên cấu hình) → client verify hostname thất bại. Java ({{SSLSocket}}, {{SSLEngine}}, {{HttpClient}}, {{WebClient}}) **mặc định bật SNI** (từ JDK 7) khi dùng hostname để tạo socket; nếu dùng IP trực tiếp thì không gửi SNI (RFC 6066 không cho phép IP trong SNI), hoặc custom {{SSLContext}} có thể tắt SNI.

### Hiểu nhanh
Hãy tưởng tượng một tòa nhà chung cư (một IP) có nhiều căn hộ (nhiều domain). Bạn (client) đến cửa chính, bảo vệ (server) hỏi "bạn đến thăm ai?". **SNI** chính là bạn báo tên chủ nhà **"tôi đến thăm anh A"** ngay lúc chào. Nếu bạn không nói (không có SNI), bảo vệ đưa khóa căn hộ đầu tiên (default cert) — sai người thì không vào được. Java (từ JDK 7) tự báo tên (hostname) khi bạn gọi {{new SSLSocketFactory().createSocket("api.a.com", 443)}}.

### Thuật ngữ
- **ClientHello**: gói tin đầu tiên của client trong TLS handshake, chứa version, cipher suite, random, **extensions**.
- **SNI extension**: loại extension mang tên domain (kiểu {{host_name}}, giá trị là FQDN như {{api.a.com}}).
- **Virtual hosting (SSL virtual hosting)**: nhiều domain chia sẻ một IP:port, server dùng SNI để chọn cert.
- **Default certificate**: cert server trả khi không có SNI hoặc SNI không khớp cấu hình nào.
- **Hostname verification**: bước client kiểm tra subjectAltName (SAN) của cert có khớp hostname mình gọi không.

### Vì sao thiếu SNI gây sai cert
~~~text
Server config:
  443: cert cho api.a.com (default)
  443: cert cho api.b.com

Client KHÔNG gửi SNI:
  ClientHello (không có SNI)
  Server -> trả cert mặc định (api.a.com)
  Client gọi api.b.com -> verify hostname FAIL (cert là api.a.com)

Client GỬI SNI: api.b.com
  ClientHello (SNI=api.b.com)
  Server -> chọn cert api.b.com -> verify OK
~~~

### Client Java và SNI
- **Mặc định BẬT**: {{SSLSocketFactory.createSocket(host, port)}}, {{HttpClient}}, {{WebClient}}, {{HttpsURLConnection}} đều gửi SNI bằng hostname bạn truyền vào.
- **Tắt SNI** (hiếm khi cần): custom {{SSLParameters.setServerNames(Collections.emptyList())}} hoặc dùng IP thay vì hostname ({{createSocket("1.2.3.4", 443)}}).
- **Kiểm tra SNI**: bật {{-Djavax.net.debug=ssl:handshake}} → xem ClientHello có dòng {{server_name: api.a.com}} không.
- **Server side**: Tomcat {{<Connector ... sslImplementationName="org.apache.tomcat.util.net.jsse.JSSEImplementation" />}} hỗ trợ SNI qua {{SSLHostConfig}} (mỗi host một cert). Spring Boot {{server.ssl.enabled-protocols}} không liên quan SNI; cấu hình multiple cert qua {{server.ssl.key-store}} không hỗ trợ trực tiếp, thường dùng reverse proxy (nginx, Envoy) terminate TLS.

### Lỗi hay gặp
1. **Gọi bằng IP**: {{HttpClient.get("https://10.0.0.5/")}} → client không gửi SNI (RFC 6066 không cho phép IP), server không biết domain → trả default cert → hostname verify fail. Cách sửa: dùng hostname, hoặc {{HostnameVerifier}} custom (chỉ khi test).
2. **Reverse proxy terminate TLS**: nginx/Envoy terminate TLS, chuyển HTTP plain tới Java. Java không thấy SNI. Nếu Java cần biết domain gốc, proxy phải truyền header {{X-Forwarded-Host}} hoặc {{Forwarded}}.
3. **gRPC Java**: {{ManagedChannelBuilder.forAddress("host", port).useTransportSecurity()}} bật SNI theo host. Nếu dùng IP thì tắt SNI → cần override {{sslContext}} hoặc dùng DNS name.

### Ví dụ đời thực
Team cấu hình 2 domain trên 1 nginx: {{api.a.com}} và {{api.b.com}}, cùng IP 203.0.113.10. Test {{curl -v https://api.b.com}} OK. Nhưng service Java dùng {{HttpClient}} gọi {{https://203.0.113.10}} (dùng IP vì "nhanh hơn không resolve DNS") → lỗi {{SSLPeerUnverifiedException: hostname in certificate didn't match}}. Nguyên nhân: gọi bằng IP nên client không gửi SNI, nginx trả default cert {{api.a.com}}. Sửa: dùng hostname {{api.b.com}} trong HttpClient, hoặc thêm {{HostnameVerifier}} cho phép IP (chỉ môi trường test).

### Trả lời mẫu khi phỏng vấn
"SNI là extension trong ClientHello cho client báo hostname trước khi server chọn cert. Nếu thiếu SNI, server trả default cert → hostname verify fail. Java (từ JDK 7) mặc định bật SNI khi tạo socket bằng hostname. Lỗi thường gặp là gọi bằng IP thay vì hostname, khiến client không gửi SNI và server trả cert mặc định. Mình kiểm tra bằng -Djavax.net.debug=ssl:handshake xem ClientHello có server_name không."

 > Senior tip: SNI được gửi **trong rõ (plaintext)** trong ClientHello — ai bắt gói tin thấy domain bạn truy cập. Đó là lý do TLS 1.3 giới thiệu **Encrypted Client Hello (ECH)** để mã hoá SNI. Nếu cần privacy cao, hãy theo dõi ECH (hiện còn thử nghiệm).`,
    follow: [
      'Encrypted Client Hello (ECH) trong TLS 1.3 giải quyết vấn đề gì của SNI?',
      'Khi dùng reverse proxy terminate TLS, Java backend không thấy SNI — làm sao backend biết domain gốc?'
    ],
    tags: ['SNI', 'Server Name Indication', 'virtual hosting', 'SSLPeerUnverifiedException', 'ClientHello']
  },
  {
    id: 'osnet-014',
    topic: 'osnet',
    level: 'mid',
    q: 'Service Java mở hàng nghìn kết nối TLS/ngày tới cùng một downstream, CPU và latency tăng vọt. Handshake tốn CPU thế nào so với truyền dữ liệu, và connection reuse giảm chi phí ra sao?',
    a: `**Tóm tắt:** TLS handshake tốn **CPU đáng kể** do phép toán khóa công khai (ECDHE, RSA signature verification). 1 handshake TLS 1.3 (ECDHE) ~0,5–2 ms CPU trên CPU hiện đại; 1 handshake TLS 1.2 ~1–3 ms. So với transfer data (AES-GCM ~0,01 ms/KB), handshake **gấp 50–200 lần** chi phí mỗi byte. **Connection reuse** (HTTP keep-alive + TLS session resumption + connection pool) loại bỏ handshake cho request tiếp theo, giảm CPU 80–95% và latency 1 RTT.

### Hiểu nhanh
Handshake TLS giống "làm thủ tục nhập cảnh": kiểm tra hộ chiếu, ký tên, lấy vân tay — tốn công sức lớn (CPU). Sau khi đã trong nước, đi lại (transfer data) nhẹ nhàng (AES-GCM phần cứng tăng tốc). Nếu mỗi request là một lần nhập cảnh mới (mở socket, handshake, đóng), CPU kiệt sức. **Connection reuse** giống visa đa lần: nhập cảnh lần đầu, lấy thẻ visa (session ticket/PSK), các lần sau chỉ quét thẻ qua cửa (resume) hoặc giữ cửa mở (keep-alive).

### Thuật ngữ
- **ECDHE (Elliptic Curve Diffie-Hellman Ephemeral)**: key exchange cung cấp forward secrecy; tốn CPU cho scalar multiplication trên curve (P-256, X25519).
- **RSA signature verification**: server ký ServerKeyExchange (TLS 1.2) hoặc CertificateVerify (TLS 1.3); client verify chữ ký RSA/ECDSA.
- **AES-GCM / ChaCha20-Poly1305**: mã hoá đối xứng AEAD, có instruction set phần cứng (AES-NI) rất nhanh.
- **HTTP keep-alive**: giữ kết nối TCP mở cho nhiều request/response (header {{Connection: keep-alive}}).
- **TLS session resumption**: dùng Session ID/Ticket (1.2) hoặc PSK (1.3) để resume session, bỏ qua key exchange.
- **Connection pool**: client giữ một số kết nối đã handshake sẵn ({{HttpClient}}, {{WebClient}}, HikariCP cho DB).

### Ước lượng chi phí (con số tham khảo, CPU x86 hiện đại, AES-NI bật)
~~~text
TLS 1.3 handshake (ECDHE X25519 + cert verify):
  - Client: ~0,5 ms CPU (key gen + verify)
  - Server: ~1,5 ms CPU (key gen + sign + verify)
  - Tổng RTT: 1 RTT mạng (ví dụ 1 ms LAN, 30 ms cross-AZ)

TLS 1.2 handshake (ECDHE + RSA sign):
  - Server: ~2–3 ms CPU (RSA sign chậm hơn ECDSA)

Data transfer (AES-256-GCM, AES-NI):
  - ~0,01 ms / KB (có thể > 10 GB/s trên core đơn)

=> Handshake tốn ~100–300 KB equivalent data transfer về CPU
~~~

### Connection reuse ba tầng
1. **TCP keep-alive**: giữ socket TCP mở (OS level). Không đóng(socket.close) → không cần TCP 3-way handshake lần sau.
2. **TLS session resumption**: 
    - TLS 1.2: Session Ticket (stateless) — server gửi ticket sau handshake, client lưu, lần sau gửi ticket → resume 1 RTT.
    - TLS 1.3: PSK mode — client gửi PSK trong ClientHello → resume 1 RTT (hoặc 0-RTT).
3. **HTTP/Application connection pool**: client library giữ {{HttpClient}}/{{WebClient}} pool các kết nối đã handshake sẵn. Request mới lấy connection từ pool → **0 RTT handshake, 0 RTT TCP**.

~~~text
Không reuse:     TCP handshake (1 RTT) + TLS handshake (1 RTT) + Request/Response (1 RTT) = 3 RTT
Keep-alive chỉ:  Request/Response (1 RTT)                                           = 1 RTT
Pool + resumption: Request/Response (1 RTT)                                       = 1 RTT (first), 0 RTT handshake sau
~~~

### Cấu hình Java
- **Apache HttpClient**: {{PoolingHttpClientConnectionManager}}, {{setDefaultMaxPerRoute}}, {{setValidateAfterInactivity}}, {{setConnectionTimeToLive}}.
- **Spring WebClient**: {{HttpClient.create().tcpConfiguration(tcp -> tcp.option(ChannelOption.TCP_KEEPALIVE, true))}}, pool mặc định 500 connections.
- **HikariCP (DB)**: {{maximumPoolSize}}, {{keepaliveTime}}, {{maxLifetime}} — pool connection JDBC cũng là TLS reuse cho PostgreSQL/MySQL over SSL.
- **gRPC**: một kênh (channel) duy trì nhiều stream trên một kết nối HTTP/2 → reuse tự nhiên.

### Ví dụ đời thực
Service gọi payment API 500 RPS. Ban đầu dùng {{HttpClient.newHttpClient()}} mỗi request (không pool) → 500 handshake/giây, CPU 40% chỉ cho TLS. Chuyển sang **singleton HttpClient có pool 50 connection**, keep-alive 30s, TLS session resumption bật mặc định. Kết quả: handshake giảm xuống ~10/giây (chỉ khi pool mở rộng), CPU TLS xuống 3%, p99 giảm 15 ms (bỏ 1 RTT handshake).

### Trả lời mẫu khi phỏng vấn
"TLS handshake tốn CPU lớn do ECDHE key exchange và RSA/ECDSA verify — khoảng 1–3 ms mỗi handshake, gấp 100 lần transfer data AES-GCM. Connection reuse gồm 3 tầng: TCP keep-alive giữ socket, TLS session resumption (PSK/Ticket) bỏ key exchange, HTTP connection pool giữ kết nối sẵn sàng. Mình dùng singleton HttpClient/WebClient có pool, đặt keep-alive timeout ngắn hơn LB, bật validateAfterInactivity. Kết quả thực tế: 500 RPS từ 40% CPU TLS xuống 3%, p99 giảm 15 ms."

 > Senior tip: Đừng chỉ pool ở HTTP client — **DB connection pool (HikariCP) cũng là TLS reuse** cho PostgreSQL/MySQL over SSL. Nếu thấy CPU cao do TLS, xem cả pool DB. Và nhớ: pool quá lớn gây áp lực trên downstream (nhiều connection idle), đặt maxPerRoute vừa đủ theo Little's law.`,
    follow: [
      'TLS 1.3 0-RTT giúp gì thêm so với session resumption 1-RTT, và trade-off là gì?',
      'Connection pool ở client và pool ở DB (HikariCP) có mối quan hệ gì, đặt sao cho khớp?'
    ],
    tags: ['TLS handshake', 'connection reuse', 'keep-alive', 'session resumption', 'connection pool', 'CPU']
  },
  {
    id: 'osnet-015',
    topic: 'osnet',
    level: 'senior',
    q: 'Service Java gọi RDS PostgreSQL; khi failover IP thay đổi nhưng app vẫn kết nối tới IP cũ và timeout. DNS trong JVM ({{networkaddress.cache.ttl}}) gây lỗi thế nào, và cấu hình TTL phù hợp ra sao?',
    a: `**Tóm tắt:** JVM cache kết quả DNS lookup (IP address) theo **{{networkaddress.cache.ttl}}** (mặc định: **vĩnh viễn -1** nếu security manager bật, hoặc **30 giây** nếu không). Khi **RDS/ELB failover**, DNS record (CNAME) trỏ sang IP mới, nhưng JVM vẫn giữ IP cũ trong cache → connect tới IP cũ (đã không còn primary) → timeout. Cách sửa: đặt **{{networkaddress.cache.ttl=60}}** (hoặc thấp hơn như 10–30s cho HA quan trọng) và **{{networkaddress.cache.negative.ttl=10}}** (cache thất bại lookup) qua system property hoặc {{java.security}} file.

### Hiểu nhanh
DNS giống danh bạ điện thoại: bạn tra "RDS" → ra số "10.0.1.50". JVM ghi số đó vào sổ cache. Khi RDS failover, số đổi thành "10.0.2.75" nhưng sổ cache của JVM **không tự cập nhật** (vì TTL mặc định rất lớn). App cứ gọi số cũ → không ai nghe máy → timeout. **networkaddress.cache.ttl** là "thời gian giữ số trong sổ trước khi tra lại".

### Thuật ngữ
- **networkaddress.cache.ttl**: TTL (giây) cho DNS lookup **thành công** (positive cache). -1 = cache vĩnh viễn.
- **networkaddress.cache.negative.ttl**: TTL cho DNS lookup **thất bại** (NXDOMAIN, timeout). Mặc định 10 giây (JDK 11+).
- **InetAddress.getByName()**: API Java resolve hostname; dùng cache nội bộ.
- **RDS failover**: AWS tự động promote standby thành primary, đổi IP. CNAME {{xxx.cluster-xxx.rds.amazonaws.com}} trỏ IP mới (TTL thường 5s–60s do AWS quản lý).
- **ELB/ALB/NLB**: DNS name trả nhiều IP, đổi IP khi scale/failover. TTL thường 60s.
- **Security manager**: nếu bật ({{-Djava.security.manager}}), default TTL = -1 (vĩnh viễn).

### Cơ chế cache trong JVM
~~~java
// InetAddress cache nội bộ (sun.net.InetAddressCache)
// Policy: TTL dương -> cache hết hạn thì tra lại; TTL <= 0 -> không cache; TTL = -1 -> cache vĩnh viễn

// Đọc TTL hiện tại
java.security.Security.getProperty("networkaddress.cache.ttl")

// Thay đổi tại runtime (chỉ ảnh hưởng lookup sau này)
java.security.Security.setProperty("networkaddress.cache.ttl", "60")
~~~

Khi lookup, JVM:
1. Kiểm tra cache positive (networkaddress.cache.ttl)
2. Kiểm tra cache negative (networkaddress.cache.negative.ttl)
3. Nếu miss hoặc hết hạn -> gọi OS resolver (getaddrinfo) -> lưu kết quả vào cache

### Vấn đề khi RDS/ELB failover
~~~text
t=0      App resolve rds.xxx.amazonaws.com -> IP 10.0.1.50 (cache 30s / -1)
t=10s    RDS failover -> CNAME trỏ IP 10.0.2.75 (AWS TTL 5s)
t=10..40s App vẫn dùng cache IP 10.0.1.50 -> connect timeout (IP cũ không còn primary)
t=40s    Cache hết hạn (nếu TTL=30) -> resolve lại -> IP mới -> OK
~~~
Nếu TTL = -1 (vĩnh viễn do security manager) -> **app không bao giờ recover** trừ khi restart.

### Cấu hình khuyến nghị
1. **System property** (đặt trước main class):
    ~~~bash
    java -Dnetworkaddress.cache.ttl=30 -Dnetworkaddress.cache.negative.ttl=10 -jar app.jar
    ~~~
2. **File java.security** ({{JAVA_HOME/conf/security/java.security}}):
    ~~~properties
    networkaddress.cache.ttl=30
    networkaddress.cache.negative.ttl=10
    ~~~
3. **Spring Boot**: không có property riêng; dùng system property hoặc {{@PostConstruct}} set {{Security.setProperty}}.
4. **Container/K8s**: truyền qua {{JAVA_TOOL_OPTIONS}} hoặc {{ENV}} trong Dockerfile.

### Giá trị TTL bao nhiêu là đủ?
- **RDS/ELB**: AWS DNS TTL ~5–60s. Đặt JVM TTL **≤ 30s** (khuyến nghị 10–30s) để recover nhanh.
- **Service mesh / internal DNS**: CoreDNS TTL thường 30s. Đặt 30s.
- **Trade-off**: TTL quá thấp -> tăng tải DNS resolver, latency lookup. TTL quá cao -> failover chậm.

### Ví dụ đời thực
Service order-service gọi RDS Aurora PostgreSQL cluster endpoint. Một lần failover (primary down, promote standby), app mất 35 giây mới connect được lại. {{jstack}} thấy thread kẹt ở {{Socket.connect}} tới IP cũ. Kiểm tra {{-Djavax.net.debug=all}} không liên quan. Đọc code: không set networkaddress.cache.ttl, chạy với security manager -> TTL = -1 (vĩnh viễn). Thêm {{-Dnetworkaddress.cache.ttl=10}} -> failover sau đó recover trong ~15 giây (10s cache + 5s DNS TTL).

### Trả lời mẫu khi phỏng vấn
"JVM cache DNS lookup theo networkaddress.cache.ttl, mặc định 30s hoặc vĩnh viễn (-1) nếu có security manager. RDS/ELB failover đổi IP, nhưng JVM còn cache IP cũ nên connect timeout. Mình đặt -Dnetworkaddress.cache.ttl=30 (hoặc 10 cho quan trọng) và negative.ttl=10. Kiểm tra bằng jstack thấy thread kẹt ở Socket.connect tới IP cũ là dấu hiệu. Lưu ý: security manager làm TTL thành -1, cần override rõ ràng."

 > Senior tip: Đừng chỉ set TTL thấp — hãy **test failover thật** trên staging: bắn request liên tục, trigger RDS failover, đo thời gian recover (time-to-reconnect). Cũng nhớ: nếu dùng **HikariCP**, nó cache IP ở tầng connection creation; HikariCP 4+ có {{dataSourceProperties}} để set TTL riêng, nhưng JVM TTL vẫn ảnh hưởng lookup ban đầu.`,
    follow: [
      'HikariCP có cache DNS riêng không, và nó tương tác với JVM TTL như thế nào?',
      'Khi dùng service mesh (Istio/Linkerd), DNS resolve xảy ra ở đâu và TTL nào áp dụng?'
    ],
    tags: ['DNS', 'networkaddress.cache.ttl', 'RDS failover', 'JVM', 'cache', 'InetAddress']
  },
  {
    id: 'osnet-016',
    topic: 'osnet',
    level: 'mid',
    q: 'Pod Java trong K8s gọi service bằng tên ngắn (payment thay vì FQDN), request đôi khi chậm 5 giây lúc khởi động. Bạn giải thích ndots trong /etc/resolv.conf, search domain làm tăng latency ra sao, và khắc phục thế nào?',
    a: `**Tóm tắt:** Trong Kubernetes, {{/etc/resolv.conf}} của Pod có **{{ndots:5}}** (mặc định) và **search domain** ({{namespace.svc.cluster.local}}, {{svc.cluster.local}}, {{cluster.local}}). Khi gọi tên ngắn {{payment}} (có 0 dấu chấm < ndots), resolver **thử lần lượt** {{payment.namespace.svc.cluster.local}}, {{payment.svc.cluster.local}}, {{payment.cluster.local}} trước khi thử {{payment}} gốc. Mỗi lần thử là một DNS query; nếu server không trả lời nhanh (timeout, retry), tổng thời gian cộng dồn lên **5 giây**. Cách sửa: dùng **FQDN** ({{payment.namespace.svc.cluster.local}}) hoặc giảm {{ndots}} ({{ndots:1}}) trong Pod spec {{dnsConfig}}.

### Hiểu nhanh
Hãy tưởng tượng bạn tìm người tên "An" trong một công ty lớn. Danh sách phòng ban (search domain) gồm: Phòng A, Phòng B, Phòng C. Quy tắc (ndots=5): vì "An" không có dấu chấm, bạn **phải hỏi lần lượt** "An ở Phòng A không?", "An ở Phòng B không?", "An ở Phòng C không?" mới hỏi "An là ai?". Mỗi lần hỏi mất 1 giây chờ trả lời → tổng 3–5 giây. Nếu bạn nói thẳng "An ở Phòng A" (FQDN) hoặc đổi quy tắc "chỉ hỏi 1 lần" (ndots=1), xong ngay.

### Thuật ngữ
- **/etc/resolv.conf**: file cấu hình DNS resolver của Linux (cùng dùng trong container).
- **ndots**: ngưỡng số dấu chấm trong tên. Tên có dấu chấm **≥ ndots** được coi là FQDN, **thử trực tiếp** không thêm search domain. Tên có dấu chấm **< ndots** sẽ **thêm từng search domain** theo thứ tự.
- **search domain**: danh sách suffix tự động gắn vào tên ngắn. K8s mặc định: {{namespace.svc.cluster.local}}, {{svc.cluster.local}}, {{cluster.local}}.
- **CoreDNS**: DNS server mặc định của Kubernetes, phục vụ query từ Pod.
- **dnsConfig**: trường trong Pod spec cho phép tùy chỉnh {{nameservers}}, {{searches}}, {{options}} (ndots, timeout, attempts).

### Quy trình resolve tên ngắn {{payment}} (ndots=5, 3 search domain)
~~~text
1. query: payment.namespace.svc.cluster.local  -> NXDOMAIN / timeout (1-2s)
2. query: payment.svc.cluster.local            -> NXDOMAIN / timeout (1-2s)
3. query: payment.cluster.local                -> NXDOMAIN / timeout (1-2s)
4. query: payment (gốc)                        -> trả IP (nếu có trong /etc/hosts hoặc external DNS)
Tổng: 3-6 giây nếu các bước 1-3 timeout/retry
~~~
Mỗi query có thể retry (attempts mặc định 3) và timeout (mặc định 5s) → cộng dồn rất lớn.

### Tại sao chậm lúc khởi động
- Pod mới start, cache DNS rỗng.
- CoreDNS có thể chưa sẵn sàng hoặc bị tải (nhiều Pod start cùng lúc).
- Các query search domain không tồn tại (NXDOMAIN) vẫn phải chờ timeout/retry.
- Java {{InetAddress.getByName}} blocking, thread kẹt ở lookup.

### Cách khắc phục
1. **Dùng FQDN hoàn chỉnh** (khuyên dùng nhất):
    ~~~java
    // Thay vì "payment"
    String url = "http://payment.namespace.svc.cluster.local:8080";
    // Hoặc inject qua env: PAYMENT_URL=http://payment.namespace.svc.cluster.local
    ~~~
    FQDN có dấu chấm ≥ ndots (thường ≥ 2) → resolver thử trực tiếp, **bỏ qua search domain**.

2. **Giảm ndots trong Pod spec** (cần K8s 1.17+):
    ~~~yaml
    spec:
      dnsConfig:
        options:
          - name: ndots
            value: "1"    # tên có 1 dấu chấm trở lên coi như FQDN
    ~~~
    Với ndots=1, {{payment}} (0 dấu chấm) vẫn thêm search, nhưng {{payment.svc}} (1 dấu chấm) coi là FQDN. Trade-off: tên rất ngắn (1 từ) vẫn chậm.

3. **Tùy chỉnh search domain** (bỏ bớt suffix không cần):
    ~~~yaml
    dnsConfig:
      searches:
        - "namespace.svc.cluster.local"   # chỉ giữ 1 domain cần thiết
    ~~~
    Giảm số query từ 3 xuống 1.

4. **Tăng timeout/attempts** (chữa triệu chứng):
    ~~~yaml
    dnsConfig:
      options:
        - name: timeout
          value: "1"
        - name: attempts
          value: "2"
    ~~~

### Java & Spring Boot
  - Spring annotation:
~~~java
@Value("\${PAYMENT_URL}")
~~~
  inject FQDN từ ConfigMap/Secret.
- Spring Cloud Kubernetes DiscoveryClient trả về service URL dạng FQDN.
- Nếu dùng {{RestClient}}/{{WebClient}} với service name ngắn, hãy cấu hình {{dnsConfig.ndots=1}} hoặc dùng FQDN.

### Ví dụ đời thực
Microservice {{order}} gọi {{payment}} bằng tên ngắn. Khi deploy canary 50 Pod order cùng lúc, 20% request khởi động chậm 4–5 giây. {{kubectl exec order-xxx -- cat /etc/resolv.conf}} cho thấy {{ndots:5}} và 3 search domain. {{tcpdump -i any -n port 53}} cho thấy 3 query NXDOMAIN liên tiếp trước khi ra IP. Sửa: đổi ConfigMap {{PAYMENT_URL}} sang FQDN {{payment.order.svc.cluster.local}} -> khởi động ổn định <200ms. Không cần đổi code, chỉ đổi config.

### Trả lời mẫu khi phỏng vấn
"K8s Pod /etc/resolv.conf có ndots=5 và 3 search domain. Gọi tên ngắn (0 dấu chấm) thì resolver thử lần lượt 3 suffix trước khi thử tên gốc, mỗi lần có thể timeout/retry → cộng dồn 5 giây. Mình khuyên dùng FQDN (payment.namespace.svc.cluster.local) vì có dấu chấm ≥ ndots thì resolver thử trực tiếp. Hoặc giảm ndots=1 và custom search domain trong Pod dnsConfig. Thực tế mình luôn inject FQDN qua ConfigMap, không bao giờ dùng tên ngắn trong code."

 > Senior tip: ndots=5 là K8s đặt mặc định trong /etc/resolv.conf của Pod (glibc mặc định là ndots:1). Nếu base image dùng musl (Alpine), resolver khác (musl libc) có thể hành vi khác — test kỹ. Và nhớ: **headless Service** (cho StatefulSet/Kafka) trả nhiều IP, FQDN vẫn resolve được tất cả; tên ngắn cũng vậy nhưng chậm hơn.`,
    follow: [
      'musl libc (Alpine) resolver khác glibc ra sao, ảnh hưởng ndots thế nào?',
      'Service Mesh (Istio) thay đổi DNS resolve như thế nào, có còn vấn đề ndots không?'
    ],
    tags: ['Kubernetes', 'DNS', 'ndots', 'search domain', 'resolv.conf', 'CoreDNS', 'latency']
  },
  {
    id: 'osnet-017',
    topic: 'osnet',
    level: 'senior',
    q: 'So sánh HTTP/1.1, HTTP/2 và HTTP/3 (QUIC) về head-of-line blocking, multiplexing, và handshake latency. Vì sao HTTP/2 vẫn còn HOL blocking ở tầng TCP, và HTTP/3 giải quyết được nhờ QUIC?',
    a: `**Tóm tắt:** **HTTP/1.1**: mỗi request một kết nối TCP (hoặc pipeline hiếm dùng) → **HOL blocking ở tầng ứng dụng** (request sau chờ request trước xong). **HTTP/2**: **multiplexing** nhiều stream trên **một kết nối TCP** → giải quyết HOL ở tầng ứng dụng, nhưng **vẫn bị HOL ở tầng TCP** (mất gói TCP làm treo tất cả stream). **HTTP/3 (QUIC)**: chạy trên **UDP**, mỗi stream độc lập, mất gói chỉ ảnh hưởng stream đó → **không HOL blocking**. Handshake: HTTP/1.1+TLS 1.2 = 2 RTT TCP + 2 RTT TLS = 4 RTT; HTTP/2+TLS 1.2 = 2 RTT TCP + 2 RTT TLS = 4 RTT (dùng chung kết nối); HTTP/3 = 1 RTT (QUIC handshake tích hợp TLS 1.3) — nhanh nhất cho kết nối mới.

### Hiểu nhanh
HTTP/1.1 giống một quầy thu ngân: khách sau phải chờ khách trước xong (HOL blocking). HTTP/2 giống một quầy nhưng có nhiều làn (stream) cùng một lúc — đỡ chờ, nhưng nếu **quầy sập** (mất gói TCP) thì **tất cả làn cùng ngừng**. HTTP/3 (QUIC) giống **nhiều quầy riêng biệt** chạy trên đường bay (UDP): quầy nào sập chỉ ảnh hưởng quầy đó, các quầy khác chạy tiếp; và handshake gộp TLS 1.3 vào 1 RTT.

### Thuật ngữ
- **Head-of-line blocking (HOL blocking)**: request/stream sau bị chờ vì request/stream trước bị kẹt.
- **Multiplexing**: chia sẻ một kết nối cho nhiều request/stream đồng thời.
- **Stream**: luồng logic trong một kết nối (HTTP/2 stream ID, QUIC stream ID).
- **QUIC (Quick UDP Internet Connections)**: giao thức truyền tải trên UDP, tích hợp TLS 1.3, multiple stream, congestion control, connection migration.
- **Connection migration**: QUIC dùng **Connection ID** thay vì 4-tuple IP:port, cho phép chuyển network (WiFi→4G) không đứt kết nối.
- **0-RTT**: QUIC tích hợp TLS 1.3 0-RTT, cho phép gửi data ngay handshake.

### So sánh chi tiết

~~~text
HTTP/1.1 (keep-alive, no pipeline):
  Conn 1: [Req1][Resp1] [Req2][Resp2] [Req3][Resp3]  -> tuần tự, HOL ở ứng dụng
  Conn 2: [Req4][Resp4] ... (mở nhiều kết nối để song song, tốn tài nguyên)

HTTP/2 (một kết nối TCP, nhiều stream):
  TCP Conn:  [Stream1: Req/Resp] [Stream2: Req/Resp] [Stream3: Req/Resp] ...
              ^ đa luồng, không HOL ở HTTP layer
  Nhưng: TCP segment mất -> retransmit -> **toàn bộ stream bị chặn** (TCP in-order delivery)
          => HOL ở tầng TCP (transport layer)

HTTP/3 (QUIC trên UDP, nhiều stream):
  UDP: [Stream1: frame...] [Stream2: frame...] [Stream3: frame...] ...
        Mỗi stream có sequence number riêng, ACK riêng
        Stream1 mất gói -> chỉ Stream1 chờ retransmit
        Stream2, Stream3 tiếp tục -> **không HOL**
~~~

### Handshake latency

| Giao thức | TCP handshake | TLS handshake | Tổng RTT (kết nối mới) |
|---|---|---|---|
| HTTP/1.1 + TLS 1.2 | 1 RTT (SYN/SYN-ACK/ACK) | 2 RTT | **3–4 RTT** |
| HTTP/2 + TLS 1.2 | 1 RTT | 2 RTT | **3–4 RTT** (nhưng reuse cho nhiều request) |
| HTTP/2 + TLS 1.3 | 1 RTT | 1 RTT | **2 RTT** |
| **HTTP/3 (QUIC)** | **0 RTT (UDP)** | **1 RTT (tích hợp)** | **1 RTT** (hoặc 0-RTT) |

QUIC gộp **transport + crypto handshake** trong 1 RTT (ClientHello + QUIC params -> ServerHello + handshake done). TLS 1.3 0-RTT cho phép data ngay ClientHello.

### Vì sao HTTP/2 vẫn bị HOL blocking ở TCP
TCP đảm bảo **in-order delivery**: segment sequence number 100 mất, segment 101, 102 tới -> kernel giữ 101, 102 trong buffer, chờ retransmit 100 -> ứng dụng **không nhận được 101, 102** cho tới khi 100 tới. HTTP/2 stream 1, 2, 3 chung một TCP connection -> mất gói ảnh hưởng **tất cả stream**. Trên mạng lossy (WiFi, di động, cross-region), HOL TCP rõ rệt.

### HTTP/3 (QUIC) giải quyết HOL
- Mỗi QUIC stream có **riêng sequence number và ACK**.
- Mất gói stream 1 -> chỉ stream 1 chờ retransmit; stream 2, 3 nhận frame bình thường.
- QUIC implement **congestion control, pacing, FEC (Forward Error Correction)** ở user space (không cần kernel update).
- **Connection ID** cho phép migration: đổi IP (WiFi->4G) vẫn giữ connection, không cần handshake lại.

### Trade-off & hiện thực
- **HTTP/2**: hỗ trợ rộng rãi, proxy/LB mature, phù hợp hầu hết backend. HOL TCP chỉ rõ trên mạng lossy.
- **HTTP/3**: tốt cho client-mobile, cross-region, lossy network. Server-side: cần kernel/user-space QUIC (nginx QUIC, Envoy QUIC, Cloudflare quiche). Browser hỗ trợ tốt (Chrome, Firefox).
- **Java**: JDK 11+ hỗ trợ HTTP/2 client ({{HttpClient}}). HTTP/3: JDK 26+ có sẵn trong {{HttpClient}} (JEP 517, opt-in bằng {{HttpClient.Version.HTTP_3}}); JDK 21/25 thì dùng thư viện ({{quiche4j}}, {{netty-incubator-transport-quic}}, {{vertx-quic}}). Phía server thường để edge/proxy (Envoy, nginx, CDN) terminate HTTP/3 rồi chuyển HTTP/1.1 hoặc HTTP/2 vào app.

### Ví dụ đời thực
API gateway phục vụ mobile app cross-region (RTT 150ms, packet loss 1%). HTTP/2: p99 450ms do HOL TCP khi loss. Chuyển sang HTTP/3 (Envoy QUIC + mobile SDK QUIC): p99 giảm 280ms, connection migration giúp user đổi WiFi->4G không bị mất session. Trade-off: CPU server tăng ~15% (QUIC user-space), cần tuning congestion control.

### Trả lời mẫu khi phỏng vấn
"HTTP/1.1 HOL ở ứng dụng (request tuần tự). HTTP/2 multiplexing trên 1 TCP connection giải quyết HOL ứng dụng nhưng vẫn bị HOL TCP: mất gói TCP làm treo tất cả stream. HTTP/3 (QUIC) chạy trên UDP, mỗi stream độc lập sequence/ACK, mất gói chỉ ảnh hưởng stream đó → không HOL. Handshake: HTTP/1.1/2+TLS 1.2 = 3-4 RTT; HTTP/2+TLS 1.3 = 2 RTT; HTTP/3 = 1 RTT (tích hợp TLS 1.3). Java HttpClient hỗ trợ HTTP/2, HTTP/3 có từ JDK 26 (JEP 517); bản cũ hơn dùng Netty QUIC hoặc vertx-quic."

 > Senior tip: Đừng vội chuyển HTTP/3 cho backend-to-backend trong cùng DC (loss ≈ 0) — HTTP/2 đủ tốt, mature, ít CPU hơn. HTTP/3 tỏa sáng ở **edge (client-mobile, cross-region, CDN)**. Nếu dùng HTTP/3, nhớ tuning **congestion control (CUBIC/BBR)** và **max_datagram_frame_size** cho MTU path.`,
    follow: [
      'QUIC connection migration hoạt động như thế nào, và tại sao TCP không làm được?',
      'HTTP/2 priority/weight có giải quyết được HOL TCP một phần không?'
    ],
    tags: ['HTTP/1.1', 'HTTP/2', 'HTTP/3', 'QUIC', 'head-of-line blocking', 'multiplexing', 'handshake']
  },
  {
    id: 'osnet-018',
    topic: 'osnet',
    level: 'senior',
    q: 'Service Java dùng gRPC (HTTP/2) trên Kubernetes, đặt ClusterIP Service nhưng tải dồn vào một Pod. Hãy giải thích L4 load balancer + HTTP/2 sticky connection, vì sao cần L7 hoặc client-side load balancing, và cách cấu hình.',
    a: `**Tóm tắt:** **L4 load balancer** (kube-proxy iptables/IPVS, cloud LB) cân bằng theo **kết nối TCP (4-tuple)**, không đọc payload HTTP/2. **gRPC/HTTP/2** dùng **một kết nối TCP dài** và **multiplexing** nhiều request trên đó. L4 thấy "một kết nối" → chọn **một Pod** cho toàn bộ connection → **sticky connection**: 100% request dồn vào 1 Pod, các Pod khác rảnh. Khắc phục: **L7 load balancer** (Envoy, Istio, nginx ingress) đọc HTTP/2 frame, route theo **từng request/stream**; hoặc **client-side load balancing** qua **headless Service** + gRPC name resolver (round_robin).

### Hiểu nhanh
L4 giống người gác cổng chỉ nhìn "xe vào cổng" (kết nối TCP) rồi chỉ làn, không quan tâm trong xe chở bao nhiêu kiện hàng (request). gRPC gói **nhiều request vào một "xe" dài** (HTTP/2 connection). L4 dồn cả "xe" vào một làn (Pod) → tải không chia. L7 giống người soát từng kiện hàng, chia đều. Client-side LB giống tài xế tự chọn làn rảnh nhất dựa trên danh sách địa chỉ (headless Service).

### Thuật ngữ
- **L4 load balancer**: cân bằng ở tầng transport (TCP/UDP), dựa trên 4-tuple (src IP, src port, dst IP, dst port). Ví dụ: kube-proxy (iptables/IPVS), AWS NLB, MetalLB.
- **L7 load balancer**: cân bằng ở tầng application (HTTP), đọc header, path, stream. Ví dụ: Envoy, Istio, nginx ingress, AWS ALB.
- **Sticky connection (connection affinity)**: request gắn liền với kết nối TCP → L4 giữ nguyên backend cho connection đó.
- **HTTP/2 multiplexing**: nhiều stream (request/response) song song trên một kết nối TCP.
- **Headless Service**: Service không có ClusterIP ({{clusterIP: None}}), DNS trả về **danh sách IP Pod** thay vì một IP ảo.
- **gRPC name resolver**: client gRPC dùng resolver (DNS, Kubernetes) để lấy danh sách endpoint, tự chọn backend (round_robin, pick_first).

### Vì sao L4 + HTTP/2 = mất cân bằng
~~~flow
title: L4 + HTTP/2 thường dồn tải vào một Pod
dir: TB
client[Client gRPC] -> cip[ClusterIP 10.96.12.34]
cip -> kube[kube-proxy L4 chọn Pod theo 4-tuple]
kube -> conn[1 kết nối HTTP/2 dài tới Pod A]
conn -> s1[Stream 1: GetOrder]
conn -> s2[Stream 2: CreatePayment]
conn -> s3[Stream 3: UpdateInventory]
s1 -> result[100% request dồn vào Pod A]
s2 -> result
s3 -> result
result -> idle[Pod B, C, D gần như rảnh]
~~~
Conntrack entry timeout (TCP established) thường 5 ngày -> connection rất lâu, sticky gần như vĩnh viễn.

### Khắc phục 1: L7 Load Balancer (Envoy / Istio / Ingress)
- **Istio/Envoy sidecar**: outbound traffic qua Envoy, Envoy đọc HTTP/2 frame, route theo request (round_robin, least_request).
- **Ingress controller (nginx)**: {{nginx.ingress.kubernetes.io/grpc-backend: "true"}} bật gRPC pass-through, nginx route theo request.
- **AWS ALB**: hỗ trợ gRPC routing (Application Load Balancer).
- **Gateway API (HTTPRoute)**: chuẩn mới thay Ingress, hỗ trợ gRPC routing.

~~~yaml
# Istio VirtualService gRPC routing
apiVersion: networking.istio.io/v1beta1
kind: VirtualService
metadata: { name: inventory }
spec:
  hosts: ["inventory"]
  http:
  - match: [{ headers: { content-type: { exact: "application/grpc" } } }]
     route: [{ destination: { host: inventory }, weight: 100 }]
     # Envoy sẽ load balance theo request (mặc định round_robin)
~~~

### Khắc phục 2: Client-side Load Balancing (Headless Service)
- Tạo **headless Service** cho backend ({{clusterIP: None}}).
- DNS của headless Service trả **danh sách IP Pod** (A records).
- gRPC Java client dùng **{{io.grpc:grpc-stub}}** + **{{io.grpc:grpc-services}}** + custom **NameResolver** (hoặc {{io.grpc:grpc-kubernetes}} resolver) để đọc DNS, lấy IP Pod, tự round_robin.

~~~yaml
# Headless Service
apiVersion: v1
kind: Service
metadata: { name: inventory-headless }
spec:
  clusterIP: None
  selector: { app: inventory }
  ports: [{ port: 8080, name: grpc }]
~~~

~~~java
// gRPC Java client với round_robin qua headless Service
ManagedChannel channel = Grpc.newChannelBuilderForAddress("inventory-headless", 8080)
     .defaultLoadBalancingPolicy("round_robin")  // hoặc "pick_first" (mặc định)
     .usePlaintext()  // hoặc useTransportSecurity() cho mTLS
     .build();

// Spring Boot gRPC starter (spring-cloud-gcp, lognet/grpc-spring-boot-starter)
// config: grpc.client.inventory.address=static://inventory-headless:8080
// grpc.client.inventory.negotiationType=PLAINTEXT
// grpc.client.inventory.loadBalancingPolicy=round_robin
~~~

### So sánh
| Cách | Ưu điểm | Nhược điểm |
|---|---|---|
| L7 LB (Istio/Envoy) | Không đổi code client, quan sát tập trung, retry/timeout tập trung | Phức tạp vận hành (sidecar, control plane), thêm hop network |
| Client-side LB (headless) | Đơn giản, không sidecar, client tự kiểm soát | Phải cấu hình resolver, client phải update khi Pod scale (DNS TTL), khó retry tập trung |

### Liên quan Java
- **gRPC Java**: {{ManagedChannelBuilder.defaultLoadBalancingPolicy("round_robin")}}.
- **Spring Cloud LoadBalancer**: tích hợp với gRPC qua {{ReactorLoadBalancerExchangeFilterFunction}}.
- **DNS TTL**: CoreDNS TTL mặc định 30s; client cache DNS -> scale Pod lên client không biết ngay. Giảm TTL hoặc dùng resolver watch (Istio EDS, gRPC xDS).

### Ví dụ đời thực
6 Pod {{order-service}} gọi {{inventory}} qua gRPC, ClusterIP. {{kubectl top pods}} cho thấy 1 Pod CPU 90%, 5 Pod ~10%. Nguyên nhân: L4 dồn 1 kết nối HTTP/2. Chuyển sang **headless Service + round_robin client** (không cài mesh) -> tải chia đều ~15% mỗi Pod, p99 giảm 40%. Sau 6 tháng, cài Istio để có retry/timeout tập trung và observability.

### Trả lời mẫu khi phỏng vấn
"L4 LB (kube-proxy, NLB) cân bằng theo kết nối TCP. gRPC dùng HTTP/2 giữ một kết nối dài đa luồng, nên L4 thấy một kết nối và dồn toàn bộ request vào một Pod — đó là sticky connection. Mình khắc phục bằng L7 LB (Envoy/Istio/ingress) đọc HTTP/2 frame route theo request, hoặc client-side LB qua headless Service + gRPC round_robin resolver. Headless Service trả danh sách IP Pod, client tự chọn. Trade-off: L7 LB dễ vận hành tập trung nhưng phức tạp; client-side LB đơn giản nhưng phải lo DNS TTL và retry."

 > Senior tip: "Mở thêm Pod mà tải không chia" gần như luôn là L4 + HTTP/2. Đừng tăng Pod; hãy đổi sang L7 (mesh/ingress) hoặc client-side LB qua headless Service. Kiểm chứng bằng {{kubectl top pods}} phân bố đều. Nếu dùng client-side LB, nhớ giảm CoreDNS TTL ({{--dns-ttl}}) hoặc dùng gRPC xDS (Istio) để client biết thay đổi endpoint tức thì.`,
    follow: [
      'gRPC xDS (Envoy/Istio) khác client-side DNS LB ở điểm nào?',
      'Khi nào bạn chọn L7 LB thay vì client-side LB, và ngược lại?'
    ],
    tags: ['gRPC', 'HTTP/2', 'L4', 'L7', 'load balancer', 'Kubernetes', 'headless Service', 'sticky connection']
  },
  {
    id: 'osnet-019',
    topic: 'osnet',
    level: 'lead',
    q: 'Service Java trên Kubernetes bị "connection reset" ngẫu nhiên khi traffic tăng. Bạn nghi conntrack table đầy. Hãy giải thích conntrack là gì, tại sao NAT/kube-proxy dùng conntrack, biểu hiện khi đầy, và cách nâng giới hạn / giảm áp lực.',
    a: `**Tóm tắt:** **conntrack (connection tracking)** là bảng trong kernel Linux (Netfilter) ghi nhận trạng thái mọi kết nối (TCP, UDP, ICMP) để NAT, firewall, kube-proxy hoạt động. Mỗi kết nối (dù ngắn) tạo một entry trong bảng. **Kubernetes/kube-proxy (iptables/IPVS)** và **cloud NAT/NodePort** dùng conntrack để DNAT/SNAT traffic Pod↔Service↔External. Khi bảng đầy ({{nf_conntrack_max}}), kernel **drop packet mới** (không tạo entry) → **connection reset / timeout / SYN drop**. Biểu hiện: {{dmesg}} báo {{nf_conntrack: table full, dropping packet}}, {{ss -s}} cho thấy {{TCP: inuse}} tăng vọt, metric {{node_nf_conntrack_entries}} chạm limit. Cách sửa: nâng {{nf_conntrack_max}} (sysctl), giảm {{tcp_fin_timeout}}, {{tcp_tw_reuse}}, dùng **eBPF/Cilium** bypass conntrack, hoặc **hairpin mode** tránh NAT không cần thiết.

### Hiểu nhanh
Conntrack giống **sổ ghi nhớ khách vào ra** của một tòa nhà (kernel). Mỗi khách (gói tin) vào ra phải đăng ký. NAT, firewall, kube-proxy đều đọc sổ này để biết "khách này đi đâu, về đâu". Sổ có số trang giới hạn ({{nf_conntrack_max}}, mặc định ~262k trên node 4GB RAM). Khi traffic tăng, sổ đầy -> khách mới **không được đăng ký** -> bị trả về (drop packet) -> connection reset. Kubernetes dùng conntrack rất nhiều vì mỗi Service access = DNAT, mỗi Pod egress = SNAT.

### Thuật ngữ
- **conntrack (nf_conntrack)**: subsystem kernel theo dõi trạng thái kết nối (NEW, ESTABLISHED, RELATED, INVALID, UNTRACKED).
- **nf_conntrack_max**: kích thước tối đa bảng conntrack (hash bucket * 8). Mặc định tỷ lệ ~1 entry / 16KB RAM.
- **nf_conntrack_count**: số entry hiện tại.
- **ctstate**: match trạng thái connection trong iptables ({{-m conntrack --ctstate ESTABLISHED,RELATED}}).
- **kube-proxy iptables/IPVS**: dùng conntrack để DNAT Service IP -> Pod IP, và SNAT Pod IP -> Node IP (egress).
- **NAT (SNAT/DNAT)**: Source/Destination Network Address Translation.
- **Cilium/eBPF**: dùng eBPF map thay vì conntrack, bypass bảng kernel.
- **Hairpin mode**: kube-proxy chế độ cho phép Pod truy cập Service của chính nó qua loopback, tránh NAT.

### Tại sao Kubernetes áp lực lớn lên conntrack
1. **Mỗi Service request**: kube-proxy DNAT (conntrack entry cho reply).
2. **Pod egress ra Internet**: SNAT (MASQUERADE) -> conntrack entry.
3. **NodePort/LoadBalancer**: thêm DNAT/SNAT layer.
4. **Short-lived connections**: HTTP không keep-alive, gRPC stream ngắn, mỗi request tạo entry mới -> entry tạo/huỷ liên tục.
5. **Default timeout**: TCP established 5 ngày, TCP close 60s, UDP 30s -> entry tồn tại lâu.

### Biểu hiện khi conntrack đầy
~~~bash
# Kernel log
dmesg -T | grep nf_conntrack
# nf_conntrack: table full, dropping packet

# Xem usage
cat /proc/sys/net/netfilter/nf_conntrack_count
cat /proc/sys/net/netfilter/nf_conntrack_max

# ss -s (kernel socket summary)
ss -s | grep TCP:
# TCP:   52345 (estab 1234, closed 4567, orphaned 12, synrecv 0, timewait 3456/0), ports 1234

# Metric Prometheus (node_exporter)
node_nf_conntrack_entries / node_nf_conntrack_entries_limit > 0.8 -> alert
~~~
Triệu chứng ứng dụng: **connection reset ngẫu nhiên**, **SYN không có SYN-ACK** (drop ở NEW), **timeout** khi conntrack không tạo entry cho return path.

### Cách khắc phục

1. **Nâng nf_conntrack_max** (sysctl, cần privileged):
    ~~~bash
    # Tạm thời
    sysctl -w net.netfilter.nf_conntrack_max=1048576
    sysctl -w net.netfilter.nf_conntrack_buckets=262144  # buckets = max / 4 (mặc định), power of 2
    # Vĩnh viễn (qua DaemonSet initContainer hoặc node config)
    echo "net.netfilter.nf_conntrack_max=1048576" >> /etc/sysctl.d/99-conntrack.conf
    echo "net.netfilter.nf_conntrack_buckets=262144" >> /etc/sysctl.d/99-conntrack.conf
    ~~~
    Lưu ý: mỗi entry ~300-400 bytes RAM. 1M entry ~300-400 MB RAM.

2. **Giảm timeout entry** (giúp entry giải phóng nhanh):
    ~~~bash
    sysctl -w net.netfilter.nf_conntrack_tcp_timeout_established=86400   # 1 ngày (mặc định 5 ngày)
    sysctl -w net.netfilter.nf_conntrack_tcp_timeout_close_wait=30       # mặc định 60s
    sysctl -w net.netfilter.nf_conntrack_tcp_timeout_fin_wait=30         # mặc định 120s
    sysctl -w net.netfilter.nf_conntrack_tcp_timeout_time_wait=30        # mặc định 120s
    sysctl -w net.netfilter.nf_conntrack_udp_timeout=15                  # mặc định 30s
    sysctl -w net.netfilter.nf_conntrack_udp_timeout_stream=60           # mặc định 180s
    ~~~

3. **Bật tcp_tw_reuse + giảm tcp_fin_timeout** (giảm TIME_WAIT entry):
    ~~~bash
    sysctl -w net.ipv4.tcp_tw_reuse=1
    sysctl -w net.ipv4.tcp_fin_timeout=15   # mặc định 60s
    ~~~

4. **Bypass conntrack bằng eBPF/Cilium** (giải pháp gốc):
    - Cilium dùng **eBPF map** thay vì conntrack cho DNAT/SNAT.
    - Không bị giới hạn nf_conntrack_max, hiệu năng cao hơn.
    - Cần kernel ≥ 4.19 (tốt nhất 5.10+).

5. **Giảm NAT không cần thiết**:
    - **Hairpin mode** (kube-proxy): Pod truy cập Service của mình -> loopback, không DNAT.
    - **HostNetwork / hostPort** cho ingress controller: tránh NodePort SNAT.
    - **ExternalTrafficPolicy=Local** cho LoadBalancer Service: giữ source IP, tránh SNAT (nhưng cần Pod chạy trên node có LB).

6. **Connection reuse / keep-alive** (giảm entry tạo mới):
    - HTTP keep-alive, gRPC long-lived connection, HikariCP pool.
    - Mỗi connection tái dùng = 1 entry thay vì N entry cho N request.

### Ví dụ đời thực
  Cluster 20 node, mỗi node 8GB RAM, nf_conntrack_max mặc định ~262k. Sự kiện flash sale: traffic tăng 10x, node conntrack_count chạm 250k. {{dmesg}} báo "table full, dropping packet". Service Java báo connection reset ngẫu nhiên, p99 nhảy từ 50ms lên 5s. Ứng xử lý ngay: nâng nf_conntrack_max lên 1M (buckets 256k), giảm tcp_timeout_established xuống 1 ngày, bật tcp_tw_reuse. Kết quả: conntrack_count ổn định ~400k, không còn drop. Dài hạn: lên kế hoạch migrate sang **Cilium eBPF** để bypass conntrack hoàn toàn.

### Trả lời mẫu khi phỏng vấn
 "Conntrack là bảng kernel theo dõi trạng thái kết nối để NAT, firewall, kube-proxy hoạt động. Kubernetes dùng conntrack cho mọi DNAT/SNAT (Service, NodePort, egress). Khi bảng đầy (nf_conntrack_max), kernel drop packet mới -> connection reset, SYN drop. Biểu hiện: {{dmesg}} 'nf_conntrack: table full', metric node_nf_conntrack_entries chạm limit. Cách sửa: nâng nf_conntrack_max và buckets, giảm timeout (established, close_wait, fin_wait), bật tcp_tw_reuse, dùng connection reuse. Giải pháp gốc: chuyển sang Cilium eBPF bypass conntrack."

   > Senior tip: Đừng chỉ nâng nf_conntrack_max — hãy **đo memory usage** (slab: nf_conntrack). 1M entry ≈ 300-400MB RAM. Nếu node 8GB, 1M là an toàn; node 4GB thì 500k là trần. Cảnh báo: **IPVS mode** của kube-proxy cũng dùng conntrack (cho đồng bộ connection state). Nếu dùng IPVS, conntrack áp lực gấp đôi. Kiểm tra bằng {{conntrack -L -o extended | wc -l}} và {{slabtop | grep nf_conntrack}}.`,
    follow: [
      'IPVS mode của kube-proxy ảnh hưởng conntrack thế nào so với iptables mode?',
      'Cilium eBPF bypass conntrack như thế nào, và yêu cầu kernel version gì?'
    ],
    tags: ['conntrack', 'nf_conntrack_max', 'kube-proxy', 'NAT', 'connection reset', 'Kubernetes', 'Cilium', 'eBPF']
  },
  {
    id: 'osnet-020',
    topic: 'osnet',
    level: 'lead',
    q: 'Client Java kết nối tới service dual-stack (IPv4 + IPv6). Đôi khi connection chậm 1-2 giây lúc khởi tạo. Hãy giải thích Happy Eyeballs (RFC 8305), IPv4/IPv6 race, và cách cấu hình Java / hệ điều hành ưu tiên đúng.',
    a: `**Tóm tắt:** **Happy Eyeballs (RFC 8305)** là thuật toán client **song song** kết nối IPv6 và IPv4, **ưu tiên IPv6** nhưng **fallback nhanh sang IPv4** nếu IPv6 chậm (thường sau **150-250 ms**). Mục tiêu: tránh chờ timeout IPv6 (có thể 1-2 giây) khi đường IPv6 hỏng/không có. Java từ JDK 11 ({{InetAddress}}, {{HttpClient}}) và JDK 17 ({{Socket}}) hỗ trợ Happy Eyeballs. Nếu cấu hình sai (uốn IPv6 nhưng đường IPv6 hỏng, hoặc {{java.net.preferIPv4Stack=true}} tắt IPv6), connection bị chậm 1-2 giây do chờ IPv6 timeout hoặc race condition. Cách sửa: bật Happy Eyeballs, đặt {{java.net.preferIPv6Addresses=false}} (ưu tiên IPv4 nếu IPv6 không ổn định), hoặc cấu hình OS {{net.ipv6.bindv6only=0}}.

### Hiểu nhanh
 Bạn gọi cho bạn bè, có 2 số: số IPv6 (mới, nhanh nếu đường tốt) và số IPv4 (cũ, chắc chắn). **Happy Eyeballs** là bạn **chiếu đồng thời 2 số**, nếu số IPv6 nghe máy trước -> xong; nếu sau **150-250 ms** IPv6 vẫn không nghe -> chuyển sang IPv4 ngay, không đợi timeout 75 giây. Nếu bạn **chỉ gọi IPv6** (uốn IPv6) mà đường hỏng -> chờ 1-2 giây mới biết -> chậm. Nếu bạn **tắt IPv6** ({{preferIPv4Stack=true}}) -> mất lợi ích IPv6 khi đường tốt.

### Thuật ngữ
 - **Dual-stack**: host/network chạy cả IPv4 và IPv6 song song.
 - **Happy Eyeballs (RFC 8305 / RFC 6555)**: thuật toán kết nối song song IPv6 + IPv4, fallback nhanh.
 - **Connection attempt delay (150-250 ms)**: thời gian chờ IPv6 trước khi khởi động kết nối IPv4 song song.
 - **IPv6 fallback**: chuyển sang IPv4 khi IPv6 không kết nối được trong thời gian quy định.
 - **java.net.preferIPv4Stack**: system property, {{true}} = chỉ dùng IPv4 (tắt IPv6 hoàn toàn).
 - **java.net.preferIPv6Addresses**: system property, {{true}} = ưu tiên IPv6 address khi resolve.
 - **net.ipv6.bindv6only**: sysctl, {{1}} = IPv6 socket chỉ bind IPv6 (không bind IPv4-mapped), {{0}} = dual-stack socket.
 - **getaddrinfo / getaddrinfo_a**: resolver trả danh sách address (IPv6 trước theo RFC 6724).

### Cơ chế Happy Eyeballs (RFC 8305)
~~~text
1. Resolve hostname -> danh sách address (IPv6 trước, theo RFC 6724 destination address selection)
2. Bắt đầu kết nối IPv6 đầu tiên (SYN)
3. Đợi 150-250 ms (connection attempt delay)
    - Nếu IPv6 connected (SYN-ACK nhận) -> dùng IPv6, huỷ IPv4 pending
    - Nếu IPv6 chưa connected -> bắt đầu kết nối IPv4 (SYN) song song
4. Nào connected trước -> dùng cái đó, huỷ cái kia
5. Cache kết quả (success/fail) cho các connection sau
~~~
Mục tiêu: **không bao giờ chậm hơn IPv4 đơn độc**, và tận dụng IPv6 khi tốt.

### Java & Happy Eyeballs
 - **JDK (kể cả 21/25)**: {{HttpClient}} ({{java.net.http.HttpClient}}) và {{Socket}} **không** cài Happy Eyeballs: chỉ kết nối tới một địa chỉ (địa chỉ đầu tiên resolver trả về), không race IPv6/IPv4 và không tự thử địa chỉ kế tiếp (JDK-8257080; năm 2026 net-dev mới bàn đề xuất bổ sung).
 - Muốn có Happy Eyeballs: dùng thư viện client có hỗ trợ, hoặc tự race kết nối trên danh sách {{InetAddress.getAllByName(host)}} với connect timeout ngắn.
 - **System property**:
    - {{-Djava.net.preferIPv4Stack=true}} -> **tắt IPv6 hoàn toàn**, không Happy Eyeballs.
    - {{-Djava.net.preferIPv6Addresses=true}} -> ưu tiên IPv6 (mặc định false).
    - {{-Dsun.net.inetaddr.ttl=30}} -> cache DNS (khác networkaddress.cache.ttl).
 - **Kiểm tra**: bật {{-Djava.net.debug=all}} hoặc {{-Dsun.net.client.defaultConnectTimeout}} xem log race.

### Vì sao bị chậm 1-2 giây
 1. **IPv6 hỏng/không route**: IPv6 SYN gửi ra, không có SYN-ACK (blackhole). Nếu **không có Happy Eyeballs** (client JDK mặc định, hoặc {{preferIPv4Stack=true}} tắt IPv6, hoặc code tự quản lý socket không race) -> chờ TCP timeout (mặc định ~75s trên Linux, nhưng ứng dụng thường đặt connect timeout 1-2s) -> timeout -> thử IPv4 -> tổng 1-2 giây.
 2. **Race condition code tự viết**: code resolve -> lấy address đầu tiên (IPv6) -> connect -> timeout -> catch -> lấy address thứ 2 (IPv4) -> connect. Sequential fallback chậm.
 3. **OS bindv6only=1**: IPv6 socket không accept IPv4-mapped -> dual-stack server cần 2 socket; client Happy Eyeballs vẫn hoạt động nhưng server phức tạp hơn.

### Cấu hình khuyến nghị
 1. **Java (JDK 11/17+)**: **Không set {{preferIPv4Stack=true}}** (trừ môi trường chỉ IPv4). Để mặc định {{preferIPv6Addresses=false}} (ưu tiên IPv4 khi race, nhưng vẫn race IPv6). Nếu IPv6 ổn định -> set {{preferIPv6Addresses=true}}.
2. **OS (Linux)**:
    ~~~bash
    # Cho phép dual-stack socket (IPv6 socket chấp nhận IPv4-mapped)
    sysctl -w net.ipv6.bindv6only=0
    # Giảm TCP connect timeout (kernel) - ảnh hưởng cả IPv4/IPv6
    sysctl -w net.ipv4.tcp_syn_retries=3    # mặc định 6 (~75s), 3 -> ~9s
    sysctl -w net.ipv6.tcp_syn_retries=3
    ~~~
 3. **Container/K8s**: 
    - Service dual-stack: {{ipFamilyPolicy: PreferDualStack}}, {{ipFamilies: [IPv6, IPv4]}}.
    - CoreDNS trả cả AAAA và A record.
    - Pod cần {{sysctl net.ipv6.bindv6only=0}} (qua initContainer privileged hoặc node config).

### Ví dụ đời thực
 Service Java gọi API đối tác dual-stack. JDK 11, client dùng thư viện HTTP có Happy Eyeballs (JDK HttpClient không có sẵn). Một ngày đối tác IPv6 route hỏng (blackhole). Client race: IPv6 SYN -> chờ 200ms -> IPv4 SYN -> IPv4 connected (50ms) -> dùng IPv4. Tổng overhead 200ms (connection attempt delay) so với chỉ IPv4. Không có Happy Eyeballs (JDK HttpClient/Socket mặc định hoặc {{preferIPv4Stack=true}}): code tự fallback sequential -> connect timeout 1s -> IPv4 -> tổng 1.2s. Bật Happy Eyeballs giảm tail latency 80% khi IPv6 không ổn định.

### Trả lời mẫu khi phỏng vấn
"Happy Eyeballs (RFC 8305) là client race kết nối IPv6 và IPv4 song song, ưu tiên IPv6 nhưng fallback sang IPv4 sau 150-250ms nếu IPv6 chậm. JDK HttpClient và Socket không tự làm Happy Eyeballs, nên với Java tôi dùng thư viện có hỗ trợ hoặc tự race.   Nếu set {{java.net.preferIPv4Stack=true}} thì tắt IPv6, mất lợi ích race. Nếu code tự fallback sequential (connect IPv6 -> timeout -> connect IPv4) thì chậm 1-2s khi IPv6 hỏng. Mình không set preferIPv4Stack, để JDK race; OS đặt net.ipv6.bindv6only=0 cho dual-stack socket; K8s dùng ipFamilyPolicy PreferDualStack. Kết quả: IPv6 tốt thì dùng IPv6, IPv6 hỏng thì fallback 200ms, không bao giờ chậm hơn chỉ IPv4."

 > Senior tip: **Đừng đoán IPv6 tốt/xấu** — hãy bật Happy Eyeballs để client tự quyết định real-time. Và nhớ: **DNS resolver trả AAAA trước A** (RFC 6724), nên race logic phải dùng danh sách address theo thứ tự resolver trả về. Nếu dùng custom resolver (Consul, etcd), hãy giữ thứ tự IPv6 trước.   Test bằng {{curl -v --connect-timeout 2 http://[::1]:8080}} vs IPv4.`,
    follow: [
      'RFC 6724 destination address selection rule 9 (prefer IPv6) ảnh hưởng Happy Eyeballs ra sao?',
      'Khi dùng gRPC/HTTP/2 dual-stack, connection migration (QUIC) thay thế Happy Eyeballs được không?'
    ],
    tags: ['Happy Eyeballs', 'IPv6', 'IPv4', 'dual-stack', 'RFC 8305', 'Java', 'connection fallback']
  },
  {
    id: 'osnet-021',
    topic: 'osnet',
    level: 'senior',
    q: 'Trong Java 21, platform thread và virtual thread khác nhau thế nào dưới góc nhìn của Kernel Linux? Giải thích mối quan hệ 1:1 và M:N, và vì sao virtual thread giúp ứng dụng xử lý hàng triệu request mà không làm sập OS.',
    a: `**Tóm tắt:** **Platform thread** (thread truyền thống) trong Java là một vỏ bọc mỏng quanh **Kernel thread** (mối quan hệ **1:1**): mỗi khi bạn tạo một {{new Thread()}}, OS phải cấp phát một kernel thread tương ứng với stack lớn (~1MB reserved). **Virtual thread** (Project Loom) chạy trên các **carrier thread** (chính là platform thread) theo mối quan hệ **M:N**: hàng triệu virtual thread (M) được ánh xạ lên một số ít platform thread (N). Khi virtual thread thực hiện blocking I/O, nó được "unmount" khỏi carrier thread để nhường chỗ cho virtual thread khác, giúp tiết kiệm tài nguyên OS và tránh giới hạn số lượng thread của hệ điều hành.

### Hiểu nhanh
- **Platform thread** giống như mỗi hành khách đi một chiếc taxi riêng (kernel thread). Xe đắt tiền, tốn xăng (memory stack) và đường phố (OS) chỉ chịu được vài nghìn chiếc là tắc nghẽn.
- **Virtual thread** giống như hành khách đi xe buýt (carrier thread). Mỗi xe buýt chở được hàng chục người. Nếu một người xuống xe mua đồ (blocking I/O), họ không giữ xe buýt đứng chờ mà nhường chỗ cho người khác lên, khi xong việc họ sẽ lên chuyến xe buýt kế tiếp để đi tiếp. OS chỉ thấy vài chiếc xe buýt, không thấy hàng triệu hành khách bên trong.

### Thuật ngữ
- **Kernel Thread**: thread thật sự do hệ điều hành Linux quản lý và lập lịch (schedule).
- **Platform Thread**: thread Java truyền thống, mỗi cái tương ứng 1 kernel thread.
- **Virtual Thread**: thread nhẹ (lightweight) do JVM quản lý, không chiếm kernel thread cố định.
- **Carrier Thread**: platform thread được JVM dùng để "chở" (mount) virtual thread.
- **Mount / Unmount**: hành động JVM gán hoặc gỡ virtual thread vào/ra khỏi carrier thread.
- **Continuation**: cơ chế lưu lại trạng thái (stack, register) của virtual thread khi nó bị suspend.

### So sánh chi tiết
| Đặc điểm | Platform Thread | Virtual Thread |
|---|---|---|
| Mối quan hệ | 1:1 với Kernel Thread | M:N (M virtual : N platform) |
| Chi phí tạo | Rất đắt (syscall, alloc stack) | Rất rẻ (chỉ là object trong heap) |
| Bộ nhớ stack | ~1 MB (reserved) | Tự co giãn (vài trăm byte tới vài KB) |
| Giới hạn số lượng | Vài nghìn (ulimit -u) | Hàng triệu |
| Khi block I/O | Kernel thread bị block (phí) | JVM unmount, carrier thread rảnh |

### Cơ chế unmount khi block I/O
~~~text
1. Virtual Thread (VT1) đang chạy trên Carrier Thread (C1)
2. VT1 gọi lệnh blocking: socket.read()
3. JVM nhận diện lệnh block -> chụp ảnh stack của VT1 (Continuation)
4. VT1 bị "unmount" khỏi C1. C1 rảnh tay.
5. JVM đưa VT2 vào C1 để xử lý request khác.
6. Khi dữ liệu socket sẵn sàng -> JVM tìm 1 carrier thread rảnh (có thể là C2)
7. JVM "mount" VT1 vào C2, phục hồi stack và chạy tiếp.
~~~

### Vì sao không làm sập OS?
Linux có giới hạn cứng về số lượng thread ({{/proc/sys/kernel/threads-max}} và {{ulimit -u}}). Với platform thread, nếu bạn mở 100k thread, OS sẽ từ chối hoặc máy treo do hết RAM stack (100k * 1MB = 100GB). Với virtual thread, OS chỉ thấy số thread bằng số core CPU (default của carrier pool), còn 100k virtual thread chỉ là các object nhỏ nằm trong Heap của Java.

### Trả lời mẫu khi phỏng vấn
"Platform thread trong Java là 1:1 với kernel thread của Linux, tốn stack lớn và làm OS nặng nề nếu mở quá nhiều. Virtual thread trong Java 21 dùng mô hình M:N, ánh xạ hàng triệu thread nhẹ lên một số ít platform thread gọi là carrier thread. Khi virtual thread gọi I/O, JVM unmount nó và nhường carrier thread cho task khác, thay vì block kernel thread. Nhờ đó, mình có thể xử lý hàng triệu kết nối đồng thời với lượng RAM cực nhỏ và không sợ chạm giới hạn thread của OS. Tuy nhiên, virtual thread không giúp ích cho task CPU-bound, chỉ dành cho IO-bound."

 > Senior tip: Virtual thread rất mạnh nhưng có một bẫy gọi là **Pinning**. Nếu bạn dùng {{synchronized}} hoặc gọi Native code (JNI) bên trong virtual thread, JVM không thể unmount nó khỏi carrier thread. Khi đó, nếu carrier pool bị chiếm hết, toàn bộ ứng dụng sẽ bị treo. Nên ưu tiên dùng {{ReentrantLock}} thay cho {{synchronized}} khi chuyển sang Java 21.`,
    follow: [
      'Pinning trong Virtual Thread là gì và làm sao phát hiện qua JFR?',
      'Tại sao Virtual Thread không giúp tăng tốc các tác vụ CPU-bound?'
    ],
    tags: ['Virtual Thread', 'Platform Thread', 'Kernel', 'Java 21', 'M:N']
  },
  {
    id: 'osnet-022',
    topic: 'osnet',
    level: 'senior',
    q: 'Context Switch (chuyển ngữ cảnh) là gì và tại sao nó là "kẻ thù" của hiệu năng cao? Làm sao để đo và phân biệt Voluntary vs Involuntary context switch bằng lệnh {{pidstat -w}}?',
    a: `**Tóm tắt:** **Context Switch (CS)** là quá trình CPU dừng chạy một thread để lưu lại trạng thái (context) và nạp trạng thái của thread khác vào để chạy tiếp. Quá trình này tốn từ **1–10 microseconds**, trông có vẻ nhỏ nhưng nếu xảy ra hàng triệu lần/giây, nó sẽ "ăn" sạch CPU mà không làm được việc thật sự. **Voluntary CS** xảy ra khi thread chủ động nhường CPU (đợi I/O, lock); **Involuntary CS** xảy ra khi OS ép thread dừng vì hết lượt (timeslice) hoặc có task ưu tiên hơn.

### Hiểu nhanh
Hãy tưởng tượng bạn là một thợ sửa xe (CPU). Bạn đang sửa xe A, đột nhiên có khách bắt bạn sửa xe B. Bạn phải cất hết đồ nghề xe A vào hộp, ghi chú lại làm tới đâu, rồi lấy đồ nghề xe B ra. Nếu 5 phút bạn phải đổi xe một lần, cả ngày bạn chỉ đi cất và lấy đồ nghề chứ chẳng sửa xong cái xe nào. Đó chính là Context Switch.

### Thuật ngữ
- **Context**: gồm các giá trị trong register, program counter, stack pointer của thread.
- **Voluntary Context Switch (cswch/s)**: thread tự nhường CPU vì phải chờ (DB, Network, Sleep).
- **Involuntary Context Switch (nvcswch/s)**: thread bị OS "đuổi" khỏi CPU vì dùng quá lâu hoặc có thread khác quan trọng hơn.
- **Timeslice (Quantum)**: khoảng thời gian tối đa OS cho phép một thread chạy liên tục trên CPU.

### Đo bằng lệnh pidstat
Sử dụng công cụ {{sysstat}} để theo dõi theo thời gian thực:
~~~bash
# Theo dõi context switch của process PID 1234, cập nhật mỗi 1 giây
pidstat -w -p 1234 1

# Kết quả mẫu:
# PID      cswch/s   nvcswch/s  Command
# 1234     1500.00    50.00     java
~~~

### Phân tích con số
1. **cswch/s (Voluntary) cao**: Service đang thực hiện nhiều thao tác I/O blocking hoặc tranh chấp lock (lock contention). App đang "đợi" quá nhiều.
2. **nvcswch/s (Involuntary) cao**: Có quá nhiều thread đang tranh giành CPU. Số lượng thread vượt quá số core CPU của máy. App đang bị "quá tải" tính toán.

### Tại sao lại hại hiệu năng?
- **Trực tiếp**: Tốn chu kỳ CPU để lưu/nạp register và stack.
- **Gián tiếp**: Phá hủy **CPU Cache**. Khi thread mới vào, dữ liệu của nó không có trong L1/L2 cache (cache miss), CPU phải đợi lấy dữ liệu từ RAM chậm hơn hàng trăm lần.

### Trả lời mẫu khi phỏng vấn
"Context switch là khi CPU tráo đổi thread đang chạy, tốn chi phí lưu trữ trạng thái và làm hỏng cache CPU. Mình dùng lệnh {{pidstat -w}} để đo. Nếu cswch/s (voluntary) cao, thường do app block I/O nhiều; nếu nvcswch/s (involuntary) cao, nghĩa là số thread quá lớn so với số core, OS phải ép luân phiên. Với Java backend, mình cố gắng sizing thread pool vừa đủ (theo số core cho CPU-bound) để giảm thiểu context switch, giữ CPU làm việc thật sự thay vì đi tráo đổi thread."

 > Senior tip: Một lỗi phổ biến là đặt {{max-threads}} của Tomcat lên 1000–2000 trong khi máy chỉ có 2 core. Khi tải cao, con số {{nvcswch/s}} sẽ tăng vọt, p99 latency sẽ nhảy lên vài giây dù CPU Usage trông có vẻ vẫn chưa tới 100%. Luôn đo CS khi tune thread pool.`,
    follow: [
      'Làm sao để tính toán số lượng thread tối ưu để tránh context switch quá cao?',
      'Tại sao Virtual Thread trong Java 21 lại giúp giảm chi phí Context Switch ở mức kernel?'
    ],
    tags: ['Context Switch', 'CPU', 'pidstat', 'Performance', 'Linux'],
    seen: [{ company: 'Rakuten', year: 2022, round: 'technical', url: 'https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-9#post-23825116' }]
  },
  {
    id: 'osnet-023',
    topic: 'osnet',
    level: 'senior',
    q: 'User Mode và Kernel Mode khác nhau thế nào, và tại sao Java phải gọi Syscall (gọi hệ thống) để ghi file hoặc gửi gói tin mạng? Dùng {{strace}} thế nào để xem JVM yêu cầu OS làm gì?',
    a: `**Tóm tắt:** CPU chạy ở hai chế độ để bảo vệ hệ thống: **User Mode** (chế độ hạn chế, dành cho ứng dụng) và **Kernel Mode** (chế độ đặc quyền, dành cho OS). Ứng dụng Java chạy ở User Mode, không có quyền chạm vào phần cứng (disk, NIC). Khi cần ghi file hay gửi network, JVM phải thực hiện một **Syscall** để yêu cầu Kernel làm hộ. Chuyển đổi giữa hai mode này (mode switch) tốn chi phí và là lý do các thao tác I/O luôn chậm hơn tính toán trên RAM.

### Hiểu nhanh
Hãy tưởng tượng bạn là một người thuê văn phòng (User Mode). Bạn có thể tự dọn bàn ghế của mình, nhưng bạn không có quyền sửa đường điện hay ống nước của tòa nhà. Khi cần sửa ống nước, bạn phải viết một "phiếu yêu cầu" (Syscall) gửi cho ban quản lý tòa nhà (Kernel). Ban quản lý sẽ kiểm tra quyền hạn của bạn và thực hiện việc đó thay bạn. Nếu bạn gửi quá nhiều phiếu yêu cầu vặt vãnh, bạn sẽ mất nhiều thời gian chờ đợi ban quản lý xử lý.

### Thuật ngữ
- **User Mode (Ring 3)**: Chế độ an toàn, code sai không làm sập máy, không được truy cập trực tiếp phần cứng.
- **Kernel Mode (Ring 0)**: Chế độ toàn quyền, code sai làm sập máy (Blue screen/Kernel panic).
- **System Call (Syscall)**: Giao diện lập trình giữa ứng dụng và Kernel (ví dụ: read, write, open, connect, futex).
- **Strace**: Công cụ Linux để bắt và ghi lại các syscall mà một process thực hiện.

### Các Syscall phổ biến của Java
- {{read()}} / {{write()}}: Đọc/ghi file hoặc socket.
- {{futex()}}: Dùng cho locking ({{synchronized}}, {{ReentrantLock}}).
- {{mmap()}}: Cấp phát bộ nhớ hoặc ánh xạ file vào RAM.
- {{epoll_wait()}}: Chờ sự kiện mạng (NIO/Netty).
- {{clone()}}: Tạo thread mới.

### Cách dùng strace "soi" Java
Để debug tại sao một app Java khởi động chậm hoặc treo I/O:
~~~bash
# Theo dõi các syscall về file và mạng của process Java đang chạy
strace -f -e trace=file,network -p <PID>

# Kết quả mẫu:
# [pid 123] openat(AT_FDCWD, "/etc/hosts", O_RDONLY) = 3
# [pid 123] connect(3, {sa_family=AF_INET, sin_port=htons(80), ...}) = -1 EINPROGRESS
~~~
- {{-f}}: Theo dõi cả các thread con (rất quan trọng với Java).
- {{-e trace=...}}: Chỉ lọc các nhóm syscall quan trọng để bớt rối log.
- {{-c}}: Thống kê tổng thời gian và số lần gọi của từng loại syscall.

### Tại sao cần quan tâm?
Nếu bạn thấy {{write()}} gọi hàng triệu lần với dung lượng nhỏ (1-2 byte), nghĩa là bạn đang thiếu buffer ở tầng Java ({{BufferedOutputStream}}). Nếu thấy {{futex()}} chiếm phần lớn thời gian, nghĩa là app đang bị tranh chấp lock cực nặng.

### Trả lời mẫu khi phỏng vấn
"User mode là nơi app chạy để an toàn, Kernel mode là nơi OS giữ quyền đặc quyền. Code Java muốn làm gì liên quan phần cứng đều phải dùng Syscall. Mỗi syscall tốn chi phí chuyển mode và kiểm tra bảo mật. Mình dùng {{strace -f -p <pid>}} để xem JVM đang gọi lệnh gì xuống OS. Ví dụ, nếu thấy quá nhiều syscall {{futex}}, mình biết app đang kẹt lock; nếu thấy {{write}} quá vụn vặt, mình biết code đang thiếu buffering. Hiểu syscall giúp mình debug những lỗi mà log của Java không ghi nhận được."

 > Senior tip: Trong môi trường Cloud/Kubernetes, syscall đôi khi bị chặn hoặc giới hạn bởi **seccomp** (Secure Computing Mode). Nếu app Java ném lỗi "Operation not permitted" mà bạn chắc chắn quyền file đã đúng, hãy check profile seccomp của container.`,
    follow: [
      'Tại sao việc chuyển đổi giữa User Mode và Kernel Mode lại tốn kém CPU?',
      'Seccomp trong Docker/K8s ảnh hưởng thế nào đến các Syscall của JVM?'
    ],
    tags: ['Syscall', 'Kernel Mode', 'User Mode', 'strace', 'Linux']
  },
  {
    id: 'osnet-024',
    topic: 'osnet',
    level: 'senior',
    q: 'Virtual Memory (Bộ nhớ ảo) là gì? Giải thích tại sao một process Java có thể có RSS 3GB trong khi Heap chỉ đặt -Xmx2G, và cách dùng Native Memory Tracking (NMT) để tìm ra 1GB chênh lệch đó.',
    a: `**Tóm tắt:** **Virtual Memory** là một lớp trừu tượng giúp mỗi process tưởng mình có một dải RAM liên tục lớn, nhưng thực tế kernel ánh xạ nó vào các trang RAM vật lý (Physical RAM) không liên tục hoặc thậm chí vào Disk (Swap). **RSS (Resident Set Size)** là lượng RAM vật lý thật sự mà process đang chiếm. Với Java, **RSS = Heap + Metaspace + Code Cache + Thread Stacks + Direct Buffers + GC data + Native C libraries**. Do đó, RSS luôn lớn hơn Xmx; nếu chênh lệch quá lớn (>30%), khả năng cao là rò rỉ bộ nhớ native (native memory leak).

### Hiểu nhanh
Hãy tưởng tượng Process Java là một công ty. **Xmx** là số tiền tối đa được chi cho "lương nhân viên" (Heap). Nhưng công ty còn phải trả tiền thuê văn phòng (Metaspace), tiền điện nước (Thread stacks), tiền kho bãi (Direct Buffers) và thuế cho nhà nước (OS Overhead). Tổng chi phí thực tế (**RSS**) chắc chắn phải lớn hơn quỹ lương. Nếu bạn chỉ chuẩn bị tiền trả lương mà quên các phí khác, công ty sẽ vỡ nợ (bị OOM Killer giết).

### Thuật ngữ
- **RSS (Resident Set Size)**: Phần bộ nhớ đang nằm thực sự trên thanh RAM vật lý.
- **VSS / VSZ (Virtual Set Size)**: Tổng bộ nhớ ảo process đã "xí phần", thường rất lớn nhưng không phản ánh đúng mức dùng RAM thật.
- **Metaspace**: Lưu trữ metadata của class (thay thế PermGen từ Java 8), nằm ở RAM ngoài heap.
- **Direct Buffer**: Bộ nhớ do NIO dùng ({{ByteBuffer.allocateDirect}}), không chịu quản lý của GC heap.
- **Code Cache**: Nơi lưu mã máy đã được JIT compiler tối ưu.
- **NMT (Native Memory Tracking)**: Tính năng của JVM để theo dõi chi tiết các vùng nhớ native.

### Tại sao RSS > Xmx?
Một service Java điển hình với {{-Xmx2G}} có thể chiếm RSS ~2.8G vì:
1. **Heap**: 2GB (đã commit).
2. **Metaspace**: ~150MB (tùy số lượng class).
3. **Thread Stacks**: 300 thread * 1MB/thread = 300MB.
4. **Code Cache**: ~100MB.
5. **Direct Buffers**: (Netty, gRPC hay dùng) có thể lên tới hàng trăm MB.
6. **GC Structures**: Bảng mã của G1GC tốn khoảng 5-10% dung lượng heap.

### Cách điều tra bằng NMT
1. Bật NMT khi khởi động app:
   ~~~bash
   java -XX:NativeMemoryTracking=summary -Xmx2G -jar app.jar
   ~~~
2. Dùng {{jcmd}} để xem báo cáo:
   ~~~bash
   jcmd <PID> VM.native_memory summary
   ~~~
3. Kết quả mẫu:
   ~~~text
   Total: reserved=3456MB, committed=2850MB
   -                 Java Heap (reserved=2048MB, committed=2048MB)
   -                     Class (reserved=256MB, committed=160MB)
   -                    Thread (reserved=310MB, committed=310MB)
   -                 Code Cache (reserved=240MB, committed=95MB)
   -                    Internal (reserved=200MB, committed=200MB)  <-- Direct Buffers ở đây
   ~~~

### Trả lời mẫu khi phỏng vấn
"Bộ nhớ của process Java không chỉ có Heap. RSS (Resident Set Size) bao gồm Heap cộng với các vùng native như Metaspace cho class, Stack cho mỗi thread, Code Cache cho JIT và Direct Buffer cho I/O hiệu năng cao. Nếu RSS vượt Xmx quá nhiều, mình sẽ bật Native Memory Tracking (NMT) bằng flag {{-XX:NativeMemoryTracking=summary}}, sau đó dùng {{jcmd VM.native_memory}} để xem vùng nào đang phình to. Ví dụ, nếu vùng Thread cao bất thường, mình biết là do tạo quá nhiều thread; nếu Internal cao, có thể là rò rỉ Direct Buffer từ Netty."

 > Senior tip: Trên Kubernetes, lỗi OOMKilled thường xảy ra do chúng ta đặt {{memory limit}} quá sát với {{-Xmx}}. Quy tắc an toàn là đặt **Xmx ≈ 70-75%** so với limit của container để chừa chỗ cho phần bộ nhớ native này. Đừng bao giờ đặt Xmx = limit.`,
    follow: [
      'Tại sao việc giảm Xmx đôi khi không giúp cứu vãn lỗi OOMKilled trên K8s?',
      'MALLOC_ARENA_MAX là gì và tại sao nó quan trọng với RSS của Java trên Linux?'
    ],
    tags: ['Virtual Memory', 'RSS', 'NMT', 'Heap', 'Metaspace', 'JVM']
  },
  {
    id: 'osnet-025',
    topic: 'osnet',
    level: 'senior',
    q: 'Page Cache là gì và tại sao nó cực kỳ quan trọng với hiệu năng của Kafka và PostgreSQL? Giải thích vai trò của lệnh {{fsync}} và rủi ro khi OS chưa kịp ghi dữ liệu xuống đĩa thật.',
    a: `**Tóm tắt:** **Page Cache** là phần RAM trống mà Kernel Linux dùng để đệm (cache) dữ liệu của ổ đĩa. Khi ứng dụng ghi file, dữ liệu chỉ được chép vào Page Cache (RAM) và lệnh ghi trả về ngay (rất nhanh). Kernel sẽ tự động gom các trang này để ghi xuống đĩa (flush) sau. **Kafka** tận dụng tối đa điều này để đạt throughput cực cao bằng cách biến mọi thao tác ghi thành ghi tuần tự vào Page Cache. **fsync** là lệnh ép Kernel phải ghi toàn bộ dữ liệu từ Page Cache xuống đĩa vật lý ngay lập tức để đảm bảo an toàn dữ liệu khi mất điện.

### Hiểu nhanh
Hãy tưởng tượng Page Cache là cái "khay nhớ" trên bàn làm việc của bạn. Khi có việc, bạn viết nhanh vào giấy rồi ném vào khay (Page Cache). Vì bàn ngay trước mặt nên bạn làm rất nhanh. Thỉnh thoảng, bạn mới mang xấp giấy trong khay cất vào tủ hồ sơ (Đĩa cứng) ở cuối phòng. Việc cất vào tủ mất thời gian. **fsync** giống như sếp yêu cầu: "Cất ngay tờ đơn này vào tủ đi, không được để ở ngoài khay nhỡ gió bay mất". Nếu mất điện, những gì trong khay (RAM) sẽ mất, chỉ những gì trong tủ (Disk) mới còn.

### Thuật ngữ
- **Page Cache**: Bộ đệm mức trang (thường 4KB) trong RAM cho dữ liệu file.
- **Dirty Page**: Các trang RAM đã bị sửa đổi nhưng chưa được ghi xuống đĩa.
- **Write-back**: Cơ chế kernel tự động ghi dirty pages xuống đĩa ở background.
- **fsync(fd)**: Syscall yêu cầu OS đẩy toàn bộ dữ liệu của file descriptor đó xuống đĩa cứng thật sự.
- **Sequential I/O**: Ghi nối tiếp vào cuối file, tận dụng tốt Page Cache và đĩa HDD/SSD.

### Kafka và Page Cache
Kafka không tự duy trì một cache riêng trong Heap (như nhiều DB khác). Kafka đẩy gánh nặng cache cho OS:
1. **Producer ghi**: Ghi vào cuối log file -> chép vào Page Cache -> Trả về OK ngay.
2. **Consumer đọc**: Nếu consumer đọc dữ liệu vừa ghi, Kernel lấy ngay từ Page Cache (RAM) trả về -> Không chạm vào đĩa (Zero-disk-read).
3. **Lợi ích**: Không tốn tài nguyên GC của Java để quản lý cache lớn, throughput hàng triệu msg/s.

### PostgreSQL và fsync
Khác với Kafka ưu tiên throughput, DB như PostgreSQL ưu tiên **Durability** (tính bền vững):
- Mỗi khi commit transaction, Postgres bắt buộc gọi {{fsync}} cho file WAL (Write Ahead Log).
- Việc này đảm bảo nếu server sập nguồn ngay sau commit, dữ liệu vẫn an toàn.
- Tắt fsync ({{fsync=off}}) làm Postgres chạy cực nhanh nhưng rủi ro hỏng toàn bộ DB khi crash.

### Rủi ro: "Ghi thành công" nhưng vẫn mất dữ liệu
Nếu một ứng dụng Java gọi {{file.write()}} mà không dùng {{fileChannel.force(true)}} (tương đương fsync), dữ liệu có thể vẫn nằm ở Page Cache. Nếu máy chủ bị rút phích cắm đột ngột, dữ liệu đó **biến mất hoàn toàn** dù ứng dụng đã nhận được phản hồi "ghi xong".

### Trả lời mẫu khi phỏng vấn
"Page Cache là bộ đệm file trong RAM do Kernel quản lý. Kafka nhanh vì nó ghi dữ liệu vào Page Cache rồi để OS tự lo việc flush xuống đĩa ở background, nhờ đó tốc độ ghi gần bằng tốc độ RAM. Tuy nhiên, dữ liệu ở Page Cache sẽ mất nếu mất điện. Để đảm bảo an toàn, các hệ quản trị như PostgreSQL phải dùng syscall {{fsync}} để ép OS ghi xuống đĩa cứng thật sự. Trong Java, mình dùng {{FileChannel.force(true)}} khi cần đảm bảo dữ liệu đã nằm an toàn trên đĩa."

 > Senior tip: Để xem Page Cache đang chiếm bao nhiêu RAM, dùng lệnh {{free -m}}, nhìn cột **buff/cache**. Nếu máy chủ có 64GB RAM mà app Java chỉ dùng 8GB, OS sẽ dùng 50GB còn lại làm Page Cache. Đây là lý do tại sao restart app Java lần 2 luôn nhanh hơn lần 1: các file .jar và dữ liệu đã nằm sẵn trong Page Cache.`,
    follow: [
      'Tại sao Kafka lại khuyến khích giảm Heap size để nhường RAM cho Page Cache?',
      'Sự khác biệt giữa {{FileChannel.write()}} và {{FileChannel.force()}} dưới góc nhìn OS?'
    ],
    tags: ['Page Cache', 'Kafka', 'PostgreSQL', 'fsync', 'I/O', 'Linux']
  },
  {
    id: 'osnet-026',
    topic: 'osnet',
    level: 'senior',
    q: 'Zero-copy là gì? Hãy giải thích cách {{FileChannel.transferTo()}} sử dụng syscall {{sendfile}} của Linux để tăng tốc độ truyền file qua mạng gấp nhiều lần.',
    a: `**Tóm tắt:** **Zero-copy** là kỹ thuật truyền dữ liệu mà không cần copy dữ liệu qua lại giữa các vùng nhớ (Buffer) của ứng dụng và kernel. Trong luồng I/O thông thường, dữ liệu phải qua 4 lần copy và 4 lần switch mode. Với **{{sendfile}}** (trong Java là {{transferTo}}), dữ liệu đi thẳng từ **Page Cache** ra **Network Card (NIC)**, không bao giờ đi qua vùng nhớ ứng dụng, giúp giảm tải CPU và tiết kiệm băng thông bộ nhớ.

### Hiểu nhanh
Hãy tưởng tượng bạn (Ứng dụng) muốn gửi một bưu phẩm từ kho (Disk) cho khách (Mạng).
- **Cách thường**: Bạn vào kho lấy bưu phẩm -> Mang về văn phòng mình (User space) -> Kiểm tra -> Mang ra bưu điện (Kernel space) -> Gửi đi. Bạn tốn công mang đi mang lại 2 lần.
- **Zero-copy**: Bạn chỉ cần gọi điện bảo nhân viên kho (Kernel): "Gửi ngay cái hộp ở kệ số 5 cho khách". Nhân viên kho mang thẳng ra bưu điện gửi. Bạn không phải chạm tay vào bưu phẩm, tiết kiệm thời gian và công sức.

### Luồng I/O thông thường (4 lần copy)
~~~text
1. Disk -> Page Cache (Kernel)  [DMA copy]
2. Page Cache -> Application Buffer (User space)  [CPU copy]
3. Application Buffer -> Socket Buffer (Kernel)  [CPU copy]
4. Socket Buffer -> NIC (Network Card)  [DMA copy]
~~~
Tốn 4 lần tráo mode (User <-> Kernel) và 2 lần CPU phải đứng ra copy dữ liệu.

### Luồng Zero-copy với sendfile (2 lần copy)
~~~text
1. Disk -> Page Cache (Kernel)  [DMA copy]
2. Page Cache -> NIC (Network Card)  [DMA/Scatter-Gather copy]
~~~
Dữ liệu không bao giờ vào "văn phòng" của Java. CPU chỉ việc ra lệnh, không phải bốc vác.

### Cách dùng trong Java
Kafka dùng cơ chế này để gửi dữ liệu từ file log cho Consumer cực nhanh:
~~~java
FileChannel fileChannel = FileChannel.open(path);
// Gửi thẳng 1GB dữ liệu từ file ra socket mạng
fileChannel.transferTo(position, count, socketChannel);
~~~

### Khi nào dùng Zero-copy?
- Truyền file tĩnh (Static file server, CDN).
- Message Broker (Kafka, RocketMQ).
- Không cần xử lý/thay đổi dữ liệu (nếu bạn cần mã hóa hay nén dữ liệu ở tầng Java thì KHÔNG dùng zero-copy được).

### Trả lời mẫu khi phỏng vấn
"Zero-copy là kỹ thuật bỏ qua các bước copy dữ liệu trung gian vào bộ nhớ ứng dụng. Luồng I/O thường tốn 4 lần copy và 4 lần switch mode, rất nặng CPU. Với syscall {{sendfile}} hoặc Java {{transferTo}}, dữ liệu đi thẳng từ Page Cache ra Socket, CPU không phải trực tiếp copy. Kafka sử dụng kỹ thuật này để gửi log file cho consumer, giúp nó đạt throughput vượt xa các broker truyền thống phải nạp data vào Heap rồi mới gửi. Lưu ý là chỉ dùng được khi app không cần sửa đổi payload dữ liệu."

 > Senior tip: Zero-copy không chỉ có {{sendfile}}. Còn có kỹ thuật **Memory Mapped File (mmap)**. {{mmap}} ánh xạ file thẳng vào virtual memory của process. Khi bạn đọc/ghi vào vùng nhớ đó, OS tự động ánh xạ xuống Page Cache. Nó giúp tránh copy nhưng vẫn cho phép ứng dụng sửa đổi dữ liệu (khác với sendfile chỉ là read-only).`,
    follow: [
      'So sánh sendfile vs mmap trong Java: Khi nào dùng cái nào?',
      'Tại sao không dùng được Zero-copy nếu muốn bật SSL/TLS ở tầng ứng dụng (Java SSL)?'
    ],
    tags: ['Zero-copy', 'sendfile', 'NIO', 'Kafka', 'Performance', 'Linux']
  },
  {
    id: 'osnet-027',
    topic: 'osnet',
    level: 'senior',
    q: 'So sánh Blocking I/O vs Non-blocking I/O (epoll). Tại sao Netty lại nhanh hơn Java IO truyền thống khi xử lý hàng chục nghìn kết nối? Liên hệ với cơ chế của Virtual Thread.',
    a: `**Tóm tắt:** **Blocking I/O** (Java IO) dùng mô hình "1 thread cho 1 kết nối": thread kẹt cứng khi chờ dữ liệu, gây lãng phí tài nguyên và giới hạn scale. **Non-blocking I/O** (Java NIO / epoll) dùng mô hình **Event-driven**: 1 thread có thể quản lý hàng nghìn kết nối bằng cách đăng ký sự kiện với Kernel qua **Selector (epoll)**. Kernel chỉ báo cho app khi thực sự có dữ liệu (event), giúp thread luôn làm việc thay vì ngồi chờ. **Virtual Thread** trong Java 21 mang lại sự kết hợp: lập trình kiểu Blocking (dễ viết) nhưng bên dưới JVM dùng Non-blocking để không chiếm kernel thread.

### Hiểu nhanh
- **Blocking I/O** giống như một nhà hàng mà mỗi bàn phải có một người phục vụ riêng đứng túc trực từ lúc khách ngồi xuống đến lúc khách về. Nếu khách đang xem thực đơn 30 phút, người phục vụ vẫn phải đứng im đó, không được đi phục vụ bàn khác. Rất tốn nhân viên.
- **Non-blocking (epoll)** giống như nhà hàng có một người đón khách. Khi khách cần gọi món, họ nhấn chuông (Event). Người phục vụ chỉ chạy đến khi nghe tiếng chuông, sau đó lại đi làm việc khác. Một người có thể lo cho cả nhà hàng.
- **Virtual Thread** giống như việc thuê hàng nghìn người phục vụ "ảo" nhưng thực chất họ thay nhau dùng chung một vài bộ đồng phục (platform thread) để làm việc.

### Thuật ngữ
- **Blocking I/O (BIO)**: Lệnh {{read()}} không trả về cho tới khi có dữ liệu.
- **Non-blocking I/O (NIO)**: Lệnh {{read()}} trả về ngay lập tức (kèm mã EWOULDBLOCK nếu chưa có dữ liệu).
- **epoll**: Syscall hiệu năng cao của Linux để theo dõi hàng nghìn socket xem cái nào có sự kiện.
- **Netty**: Framework mạng dùng NIO, xây dựng trên mô hình Event Loop.
- **Event Loop**: Vòng lặp liên tục kiểm tra và xử lý các sự kiện mạng.

### Tại sao Netty nhanh?
1. **Ít Thread hơn**: Chỉ cần số thread bằng số core CPU để xử lý hàng vạn kết nối -> Ít context switch.
2. **Buffer Pooling**: Dùng ByteBuf pooling để bớt tạo object rác, giảm áp lực cho GC.
3. **Zero-copy**: Tận dụng tối đa {{sendfile}} và {{mmap}}.
4. **Tách biệt luồng**: Tách luồng nhận kết nối (Acceptor) và luồng xử lý dữ liệu (Worker).

### Virtual Thread và NIO
Nhiều người nghĩ Virtual Thread sẽ giết chết Netty. Thực tế:
- Virtual Thread dùng chính **NIO (Selector/epoll)** bên dưới lớp vỏ Blocking.
- Khi bạn gọi {{inputStream.read()}} trong Virtual Thread, JVM sẽ đăng ký socket đó với một Selector nội bộ và **unmount** virtual thread đó.
- Khi có dữ liệu, Selector báo về và JVM **mount** virtual thread lại để chạy tiếp.
- Kết quả: Code viết kiểu Blocking (dễ đọc, dễ debug) nhưng hiệu năng scale tương đương NIO.

### Trả lời mẫu khi phỏng vấn
"Blocking IO tốn 1 thread cho 1 connection, không scale được do giới hạn thread của OS. Netty dùng NIO với syscall {{epoll}}, cho phép 1 thread quản lý hàng nghìn socket qua cơ chế Event Loop, nên nó xử lý được traffic lớn với rất ít tài nguyên. Virtual Thread trong Java 21 là bước tiến lớn: nó cho mình viết code blocking đơn giản nhưng bên dưới JVM tự chuyển thành non-blocking bằng Selector để không block kernel thread. Tuy nhiên với các hệ thống cần tune cực sâu về memory hay protocol phức tạp, Netty vẫn là lựa chọn hàng đầu."

 > Senior tip: Mặc dù Virtual Thread rất mạnh cho các ứng dụng web thông thường, nhưng **Netty vẫn nhanh hơn** cho các middleware (như API Gateway, Proxy, Broker). Lý do là Netty tối ưu sâu hơn ở tầng Memory (Direct Buffer pooling) và giảm thiểu các bước tráo đổi stack của JVM. Đừng vội vứt bỏ Netty khi có Java 21.`,
    follow: [
      'Tại sao epoll lại hiệu quả hơn select/poll trong Linux khi số lượng connection lớn?',
      'Khi nào bạn vẫn chọn Blocking I/O thay vì Non-blocking I/O?'
    ],
    tags: ['Blocking I/O', 'NIO', 'epoll', 'Netty', 'Virtual Thread', 'Event Loop']
  },
  {
    id: 'osnet-028',
    topic: 'osnet',
    level: 'senior',
    q: 'Phân biệt Linux OOM Killer và Java {{OutOfMemoryError}}: vì sao service Java chết với exit code 137 mà trong log không có stack trace lỗi bộ nhớ? Bạn chẩn đoán bằng {{dmesg}} thế nào?',
    a: `**Tóm tắt:** **OutOfMemoryError (OOME)** là lỗi do **JVM** ném ra khi nó không thể cấp phát thêm bộ nhớ trong vùng giới hạn (Heap/Metaspace). Bạn sẽ thấy stack trace và có thể lấy Heap Dump. **OOM Killer** là cơ chế của **Kernel Linux** để bảo vệ hệ thống: khi RAM cạn kiệt (hoặc vượt giới hạn cgroup của container), nó sẽ chọn một process để "bắn chết" bằng SIGKILL (signal 9). Process bị giết ngay lập tức nên không kịp ghi log. Kubernetes báo lỗi này là **OOMKilled** với exit code **137**.

### Hiểu nhanh
- **OutOfMemoryError** giống như bạn đang ở trong một căn phòng (JVM) và đồ đạc chất đầy đến trần nhà, bạn không thể nhét thêm được cái ghế nào nữa. Bạn hét lên "Hết chỗ rồi!" (Log stack trace).
- **OOM Killer** giống như bạn đang thuê một gian hàng trong trung tâm thương mại. Ban quản lý (Kernel) thấy bạn bày đồ lấn chiếm lối đi quá mức quy định. Không báo trước, bảo vệ đến ném bạn ra ngoài đường và khóa cửa lại (SIGKILL). Bạn không kịp nói câu nào.

### So sánh chi tiết
| Đặc điểm | Java OutOfMemoryError | Linux OOM Killer |
|---|---|---|
| Ai quyết định | JVM | Kernel Linux |
| Nguyên nhân | Heap đầy, GC không dọn được | Tổng RAM máy cạn hoặc vọt limit container |
| Log | Có stack trace trong stdout/stderr | Không có log trong app; log ở {{dmesg}} |
| Exit Code | Thường là 1 hoặc vẫn chạy | **137** (128 + signal 9) |
| Giải pháp | Tăng -Xmx, tìm leak heap | Tăng limit container, giảm Xmx, đo RSS |

### Cách chẩn đoán bằng dmesg
Khi pod bị chết bất ngờ mà log app trống không, hãy kiểm tra log hệ điều hành:
~~~bash
# Chạy trên máy host hoặc qua kubectl node-shell
dmesg -T | grep -i "oom-killer"

# Kết quả mẫu:
# [Thu Dec  3 10:00:00 2026] java invoked oom-killer: gfp_mask=0x1100dda, order=0, oom_score_adj=900
# [Thu Dec  3 10:00:00 2026] Memory cgroup out of memory: Killed process 1234 (java) total-vm:5G, anon-rss:2G, file-rss:0B, shmem-rss:0B
~~~
- **anon-rss**: Bộ nhớ RAM thật process đang chiếm (Heap + Native).
- **oom_score_adj**: Điểm số ưu tiên bị giết (K8s đặt điểm cao cho các pod lãng phí hoặc vượt limit).

### Tại sao Java hay bị OOM Killer?
Lỗi phổ biến nhất: **Đặt -Xmx quá sát memory limit của container**.
Ví dụ: Container limit 2GB, bạn đặt {{-Xmx2G}}. Khi app chạy, Heap chiếm 2GB, cộng thêm 500MB cho Metaspace, Stack và Netty -> Tổng cộng 2.5GB. Kernel thấy vượt 2GB limit -> OOM Killer "bắn" ngay.

### Trả lời mẫu khi phỏng vấn
"OOME là do JVM ném ra khi đầy Heap, mình xử lý bằng cách phân tích Heap Dump. OOM Killer là do OS thực hiện khi RAM máy hoặc limit của container bị vượt quá, process bị giết bằng SIGKILL nên exit code là 137 và log app thường trống rỗng. Mình chẩn đoán bằng cách check lệnh {{dmesg}} trên host để tìm dòng 'Killed process'. Cách phòng tránh là luôn để một khoảng trống (buffer) khoảng 25-30% giữa Xmx và limit của container cho các thành phần bộ nhớ native."

 > Senior tip: Để app Java có cơ hội ghi log trước khi bị OS giết, hãy dùng flag **{{-XX:+ExitOnOutOfMemoryError}}**. Nó ép JVM thoát ngay khi gặp OOME nội bộ. Ngoài ra, hãy cấu hình **{{-XX:+HeapDumpOnOutOfMemoryError}}** để tự động sinh dump. Nếu process bị chết mà không có dump file -> Chắc chắn 100% là do OOM Killer.`,
    follow: [
      'Tại sao Kubernetes đôi khi giết Pod (OOMKilled) dù Heap Usage vẫn còn thấp?',
      'Exit code 137 khác gì với exit code 143 trong Kubernetes?'
    ],
    tags: ['OOM Killer', 'OOME', 'Linux', 'Memory', 'Kubernetes', 'dmesg']
  },
  {
    id: 'osnet-029',
    topic: 'osnet',
    level: 'lead',
    q: 'Cgroups v2 là gì? Giải thích hiện tượng CPU Throttling khiến p99 latency tăng vọt dù CPU Usage trung bình vẫn thấp, và tầm quan trọng của "Container Awareness" trong các bản JDK mới.',
    a: `**Tóm tắt:** **Cgroups (Control Groups)** là cơ chế của Linux để giới hạn tài nguyên (CPU, RAM) cho process/container. Cgroups v2 là bản cải tiến thống nhất hệ thống file cấu hình. **CPU Throttling** xảy ra khi container dùng hết quota CPU cho phép trong một chu kỳ (thường 100ms) và bị OS "treo" lại cho tới chu kỳ sau. JDK mới (10+, 11.0.16+, 17+) đã có **Container Awareness**, giúp JVM đọc đúng giới hạn CPU/RAM từ cgroup để tự cấu hình số thread pool và heap, thay vì đọc nhầm thông số của máy host.

### Hiểu nhanh
- **Cgroups** giống như một cái lồng cho process. Bạn quy định "con chim" (Java) chỉ được ăn 0.5 hạt (CPU) mỗi giờ.
- **Throttling** giống như việc bạn ăn hết 0.5 hạt chỉ trong 10 phút đầu giờ, sau đó bạn bị bịt mồm không cho ăn gì nữa trong 50 phút còn lại. Trong 50 phút đó, bạn không thể trả lời request của khách (Latency tăng). Mặc dù tính trung bình cả giờ bạn vẫn ăn "đúng hạn mức", nhưng khách hàng thấy bạn lúc cực nhanh lúc cực chậm.
- **Container Awareness** là việc JVM biết mình đang ở trong lồng, nên nó không chuẩn bị đồ đạc quá lớn như khi ở ngoài sân.

### Thuật ngữ
- **CFS (Completely Fair Scheduler)**: Trình lập lịch CPU của Linux.
- **CPU Quota**: Lượng thời gian CPU container được dùng trong 1 chu kỳ (ví dụ 50ms trong mỗi 100ms = 0.5 core).
- **CPU Throttling**: Trạng thái process bị pause do hết quota.
- **Container Awareness**: Khả năng của JVM đọc thông số từ {{/sys/fs/cgroup/}} thay vì {{/proc/meminfo}}.

### Tại sao p99 tăng vọt?
Nếu bạn đặt {{resources.limits.cpu: "1"}} nhưng app Java dùng nhiều thread (ví dụ 10 thread).
1. App nhận 10 request cùng lúc.
2. 10 thread cùng chạy hết tốc lực trên 10 core thật của máy host.
3. Chỉ sau 10ms, app đã dùng hết 10ms * 10 = 100ms quota CPU.
4. OS "treo" toàn bộ app trong 90ms còn lại của chu kỳ.
5. Request thứ 11 tới phải đợi ít nhất 90ms mới được xử lý.
6. **Kết quả**: CPU Usage trung bình chỉ là 10% (10ms/100ms), nhưng latency p99 cộng thêm 90ms cực kỳ khó chịu.

### Kiểm tra Throttling
Trên container, đọc file:
~~~bash
cat /sys/fs/cgroup/cpu.stat
# Nhìn dòng: throttled_time
~~~
Nếu {{throttled_time}} tăng liên tục, app của bạn đang bị "bóp nghẹt" CPU.

### Cờ JVM quan trọng
- **-XshowSettings:system**: Kiểm tra JVM đang thấy bao nhiêu CPU và RAM trong container.
- **-XX:ActiveProcessorCount=N**: Ép JVM dùng đúng số core bạn muốn (hữu ích khi OS báo sai).

### Trả lời mẫu khi phỏng vấn
"Cgroups là cơ chế Linux dùng để giới hạn tài nguyên cho container. CPU Throttling là vấn đề cực kỳ phổ biến: khi app dùng hết quota CPU trong một chu kỳ ngắn, nó bị OS pause lại, dẫn tới latency p99 tăng vọt dù CPU usage trung bình vẫn thấp. Các bản JDK mới đã hỗ trợ Container Awareness để tự điều chỉnh theo limit của cgroup. Để xử lý, mình thường kiểm tra metric {{throttled_time}} trong cgroup stat. Nếu bị throttling nặng, mình sẽ tăng CPU limit hoặc dùng flag {{-XX:ActiveProcessorCount}} để giới hạn số thread của JVM cho phù hợp với hạn mức."

 > Senior tip: Nhiều chuyên gia SRE khuyên **không nên đặt CPU limit** cho các service Java nhạy cảm về độ trễ trên K8s (chỉ đặt CPU request). Việc này cho phép app "mượn" CPU nhàn rỗi của node để xử lý burst request mà không bị throttling, giúp p99 cực kỳ ổn định. Tuy nhiên, cần đảm bảo node không bị quá tải tổng thể.`,
    follow: [
      'Tại sao đặt CPU request = CPU limit lại được coi là best practice cho service tài chính?',
      'JDK 8u212 trở về trước gặp vấn đề gì nghiêm trọng khi chạy trên container có limit CPU?'
    ],
    tags: ['Cgroups v2', 'CPU Throttling', 'Kubernetes', 'Container Awareness', 'Latency']
  },
  {
    id: 'osnet-030',
    topic: 'osnet',
    level: 'senior',
    q: 'Swap là gì và tại sao nó là "nụ hôn tử thần" đối với Garbage Collection (GC) trong Java? Làm sao để phát hiện hệ thống đang bị tráo đổi bộ nhớ qua lệnh {{vmstat}}?',
    a: `**Tóm tắt:** **Swap** là cơ chế của OS dùng một phần ổ đĩa làm "RAM ảo" khi RAM vật lý đã đầy. Đối với Java, Swap là thảm họa vì **Garbage Collection (GC)** cần quét qua rất nhiều vùng nhớ để dọn dẹp. Nếu vùng nhớ đó nằm trên Swap (ổ đĩa), GC sẽ chậm đi hàng nghìn lần (từ vài ms lên vài giây/vài phút), dẫn tới **Stop-The-World (STW)** cực dài làm treo toàn bộ ứng dụng. Trên Linux, nên tắt Swap ({{swapoff}}) hoặc đặt {{swappiness}} về mức thấp nhất (1-10) cho các máy chủ chạy Java.

### Hiểu nhanh
Hãy tưởng tượng RAM là bàn làm việc của bạn, còn Swap là cái kho ở tầng hầm.
- Bình thường, bạn lấy đồ trên bàn rất nhanh.
- Khi bàn đầy, OS lén mang một số tập hồ sơ (Page memory) xuống tầng hầm (Swap).
- GC giống như một nhân viên dọn vệ sinh đến kiểm tra tất cả hồ sơ để bỏ những cái cũ.
- Mỗi khi nhân viên đó chạm vào một tập hồ sơ ở tầng hầm, anh ta phải đi xuống cầu thang, lấy lên bàn, kiểm tra, rồi lại mang xuống. Thay vì dọn xong trong 5 phút, anh ta mất cả ngày. Trong lúc đó, cả công ty phải đứng yên đợi anh ta dọn xong (STW).

### Tại sao GC và Swap lại xung đột?
1. **GC quét toàn bộ**: Các thuật toán GC (G1, CMS, ZGC) định kỳ phải duyệt qua các object để tìm object "chết". Việc này chạm vào rất nhiều trang bộ nhớ.
2. **Page Fault**: Khi GC chạm vào trang nhớ nằm ở Swap, một sự kiện **Page Fault** xảy ra. CPU phải dừng lại để OS nạp trang đó từ đĩa (chậm) vào RAM.
3. **Hiệu ứng domino**: GC càng chậm -> Request dồn ứ -> Càng tốn RAM cho request mới -> Càng đẩy nhiều dữ liệu vào Swap -> App sụp đổ hoàn toàn.

### Phát hiện bằng vmstat
Lệnh {{vmstat}} cho cái nhìn tổng quan về hệ thống:
~~~bash
vmstat 1
# Nhìn cột: si (swap-in) và so (swap-out)
# si/so > 0 nghĩa là hệ thống đang "thở oxy" bằng ổ đĩa.
~~~
- **si**: Lượng bộ nhớ được tráo từ đĩa vào RAM mỗi giây.
- **so**: Lượng bộ nhớ được tráo từ RAM ra đĩa mỗi giây.
Nếu thấy các số này lớn và tăng liên tục trong lúc app chậm, chắc chắn Swap là thủ phạm.

### Cách xử lý
1. **Tắt Swap hoàn toàn**: {{swapoff -a}} (Đây là cấu hình chuẩn của các node Kubernetes).
2. **Chỉnh swappiness**: {{sysctl vm.swappiness=1}} (OS sẽ chỉ dùng swap khi cực kỳ bần cùng).
3. **Giảm Xmx**: Nếu máy có 8GB RAM, đừng đặt Xmx=8G, hãy đặt Xmx=6G để OS có chỗ thở, tránh phải swap.
4. **Mlockall**: Có thể dùng cờ JVM để khóa bộ nhớ Java vào RAM không cho swap (ít dùng hơn).

### Trả lời mẫu khi phỏng vấn
"Swap là dùng ổ đĩa làm RAM dự phòng. Với Java, Swap cực kỳ nguy hiểm vì khi GC chạy, nó quét qua nhiều vùng nhớ; nếu dữ liệu nằm ở Swap, tốc độ truy cập giảm hàng nghìn lần, khiến Stop-The-World kéo dài từ mili giây lên hàng chục giây. App sẽ bị đóng băng hoàn toàn. Mình phát hiện bằng lệnh {{vmstat 1}}, nhìn cột **si/so**. Trên production, mình luôn khuyên tắt swap hoàn toàn hoặc đặt swappiness về mức thấp nhất, đồng thời sizing Xmx hợp lý để process Java luôn nằm trọn trong RAM vật lý."

 > Senior tip: Một triệu chứng "lừa tình" của Swap là **CPU Usage giảm xuống rất thấp** trong khi app vẫn treo. Lý do là CPU đang phải đợi (I/O Wait) để OS nạp dữ liệu từ đĩa vào RAM, nó không làm được việc gì khác nên trông có vẻ đang rảnh rỗi. Đừng thấy CPU thấp mà tưởng app đang ổn!`,
    follow: [
      'Tại sao Kubernetes mặc định yêu cầu tắt Swap trên các Node?',
      'Sự khác biệt giữa Minor GC và Major GC khi xảy ra hiện tượng Swap?'
    ],
    tags: ['Swap', 'Garbage Collection', 'Performance', 'Linux', 'vmstat', 'STW']
  },
  {
    id: 'osnet-031',
    topic: 'osnet',
    level: 'senior',
    q: 'p99 gọi downstream thỉnh thoảng nhảy từ 50ms lên 2-3 giây, CPU/RAM bình thường, mạng mất gói khoảng 1%. TCP phát hiện mất gói và congestion window phản ứng thế nào, bạn chẩn đoán và xử lý ra sao?',
    a: `**Tóm tắt:** TCP phát hiện mất gói bằng **triple duplicate ACK** (3 ACK trùng) → **fast retransmit**, hoặc **RTO** (timeout) khi không còn ACK nào về. Hai cơ chế này tác động khác nhau đến **congestion window (cwnd)**: fast retransmit chỉ **giảm cwnd một nửa** và vào **fast recovery** (tăng tuyến tính); RTO mới **co cwnd về 1 MSS** và vào **slow start** (tăng mũ). Mất gói 1% làm p99 nhảy vọt vì RTO lâu (mặc định ~1s, gấp đôi mỗi lần) và slow start chậm hồi phục throughput.

### Hiểu nhanh
Gửi hàng kho rời bằng nhiều thùng: bên nhận ký nhận mỗi thùng. Nếu thùng 5 bị mất, bên nhận vẫn ký "đã nhận tới 4" cho thùng 6,7,8 → sau 3 ký nhận trùng, bên gửi biết thùng 5 mất và gửi lại ngay (fast retransmit), cwnd chỉ giảm một nửa. Nhưng nếu **cả thùng 5 lẫn ACK của thùng 6,7,8 đều mất** (hoặc cửa sổ nhỏ), bên gửi không nhận ACK nào → đợi RTO (~1s đầu, gấp đôi) → coi như tắc nghẽn nặng, co cwnd về 1 thùng, bắt đầu lại từ từ (slow start) → latency nhảy 2-3 giây.

### Thuật ngữ
- **ACK (Acknowledgment)**: gói tin phản hồi xác nhận đã nhận dữ liệu đến một số thứ tự.
- **Sequence number**: số thứ tự của mỗi gói, giúp bên nhận biết thứ tự và phát hiện gói nào bị thiếu.
- **Duplicate ACK**: ACK xác nhận lại cùng số thứ tự cũ, vì nhận được gói có số thứ tự cao hơn gói đang thiếu.
- **Triple duplicate ACK**: ba duplicate ACK liên tiếp; TCP coi đó là dấu hiệu mất gói đơn lẻ và gửi lại ngay (**fast retransmit**).
- **Fast retransmit**: gửi lại gói bị mất khi nhận 3 dup ACK, **không đợi RTO**. cwnd giảm 1/2, vào **fast recovery**.
- **RTO (Retransmission Timeout)**: thời gian chờ trước khi xác định gói đã mất vì **không có ACK nào về**. cwnd co về 1 MSS, vào **slow start**.
- **Congestion window (cwnd)**: số byte TCP cho phép đang nằm "trên đường" nhưng chưa được ACK.
- **MSS (Maximum Segment Size)**: kích thước dữ liệu lớn nhất trong một gói TCP (~1460 byte Ethernet).
- **Fast recovery**: sau fast retransmit, cwnd = cwnd/2 + 3 MSS, sau đó tăng **tuyến tính** (1 MSS/RTT).
- **Slow start**: sau RTO, cwnd = 1 MSS, tăng **mũ** (x2 mỗi RTT) cho tới ssthresh.

### Cơ chế phát hiện và gửi lại
~~~text
MSS = 1460 byte. Client gửi 4 gói: seq 1000, 2460, 3920, 5380.
Gói seq 2460 bị mất.

Server nhận seq 1000 -> ACK 2460
Server nhận seq 3920 -> ACK 2460 (dup #1)
Server nhận seq 5380 -> ACK 2460 (dup #2)
Client nhận dup ACK #3 -> fast retransmit gói 2460
-> cwnd = cwnd/2, ssthresh = cwnd/2, vào fast recovery

Nếu không có ACK nào về (mất gói + mất ACK, hoặc cwnd nhỏ):
Client đợi RTO (lần đầu ~1 giây, sau đó gấp đôi: 2s, 4s, 8s...)
-> gửi lại, cwnd = 1 MSS, ssthresh = cwnd/2, vào slow start
~~~

### Tại sao 1% mất gói làm p99 nhảy 2-3 giây
RTT 50 ms, cwnd 10 MSS (~14.6 KB). Mất gói đơn lẻ → fast retransmit: 1 RTT trễ (~50 ms), cwnd giảm còn 5 MSS, hồi phục nhanh. Nhưng **mất gói burst hoặc cửa sổ nhỏ** khiến không đủ 3 dup ACK → rơi vào RTO. RTO đầu ~1s, gấp đôi mỗi lần; slow start từ 1 MSS cần ~log2(10) ≈ 4 RTT để về cwnd cũ. Request lớn (nhiều segment) bị treo trong lúc chờ RTO + slow start → p99 nhảy vọt.

### Chẩn đoán
- {{ss -i}} trên server/client: cột **retrans** tăng liên tục = đang mất gói.
- {{tcpdump -n -i any host <ip> and tcp port <port>}}: cùng sequence number xuất hiện 2 lần = retransmission.
- {{netstat -s}} / {{ss -s}}: xem chỉ số retransmitted segments.
- Java không đọc trực tiếp RTO/cwnd; thấy latency nhảy → điều tra mạng.

### Mã Java: chỉ retry thao tác idempotent
~~~java
public class SafeRetry {
    public String callGet(String url, int maxAttempts) {
        int attempt = 0;
        while (true) {
            attempt++;
            try {
                return httpClient.get(url).body(); // GET idempotent, retry an toàn
            } catch (IOException e) {
                if (attempt >= maxAttempts) throw e;
                try { Thread.sleep(200 * attempt); } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                    throw e;
                }
            }
        }
    }
}
~~~
15 dòng. Chỉ retry GET (idempotent); không retry POST/PUT/thanh toán để tránh xử lý trùng.

### Bảng so sánh cách xử lý mất gói
| Cách | Khi nào dùng | Lưu ý |
|---|---|---|
| Sửa đường vật lý (switch, cáp, WiFi, MTU) | Luôn ưu tiên đầu | Mất gói là triệu chứng đường truyền, không phải lỗi app |
| Tăng RTO | Hạn chế, chỉ tạm thời | Chỉ che dấu, latency vẫn cao khi mất gói |
| Retry idempotent ở client | GET và thao tác không thay đổi trạng thái | Không retry POST/PUT/thanh toán |
| Giảm payload, gộp request | API gọi nhiều lần nhỏ | Ít gói đi = ít cơ hội bị mất gói |

### Lỗi hay gặp trong production
- **Lầm luận**: tăng timeout ứng dụng để "chữa" mất gói — chỉ làm request treo lâu, cạn thread pool.
- **Retry không phân biệt**: retry POST thanh toán khi mất gói → trừ tiền hai lần.
- **Đo sai**: CPU/RAM bình thường → kết luận mạng OK; mất gói 1% không làm CPU tăng.

### Ví dụ đời thực
Service gọi API đối tác, p99 50 ms. Cross-AZ bị mất gói 1%: p99 nhảy 2,5s, CPU/RAM bình thường. {{tcpdump}} thấy sequence number lặp; {{ss -i}} cột retrans tăng nhanh. Đổi cáp switch lỗi → mất gói 0, p99 về 50 ms. Thêm retry 1 lần cho GET idempotent → p99 ổn định.

### Trả lời mẫu khi phỏng vấn
"Khi p99 nhảy 2-3s mà CPU/RAM OK, tôi nghi mất gói. TCP phát hiện mất gói bằng 3 dup ACK (fast retransmit, cwnd giảm 1/2, fast recovery) hoặc RTO khi không có ACK (cwnd=1 MSS, slow start). Mất gói 1% khiến nhiều request rơi vào RTO (~1s đầu, gấp đôi), slow start hồi phục chậm → latency nhảy. Tôi chẩn đoán bằng ss -i cột retrans và tcpdump. Sửa gốc là xử lý mạng; app chỉ retry GET idempotent, không retry POST."

> Senior tip: RTO Linux mặc định **1 giây** (TCP_TIMEOUT_INIT), **không phải 200 ms**; min RTO là 200 ms (TCP_RTO_MIN). Exponential backoff: 1s, 2s, 4s, 8s... Lần 3 mất gói chờ 4-8s. SACK (Selective ACK) cho phép ACK từng block không liên tục, giúp fast retransmit nhiều gói trong một cửa sổ.
`,
    follow: [
      'Vì sao TCP gấp đôi RTO mỗi lần gửi lại thất bại (exponential backoff), và điều này ảnh hưởng p99 như thế nào?',
      'SACK (Selective ACK) giúp gì khi nhiều gói bị mất trong cùng một cửa sổ?'
    ],
    tags: ['TCP', 'packet loss', 'retransmission', 'fast retransmit', 'RTO', 'congestion window', 'latency']
  },
  {
    id: 'osnet-032',
    topic: 'osnet',
    level: 'senior',
    q: 'Service Java gọi API đối tác, log ném lần lượt "Connection refused", "Connection timed out" và "No route to host". Ba lỗi này khác nhau thế nào, lỗi nào do firewall chặn, nào do server bị down, và bạn tra cứu theo thứ tự nào?',
    a: `**Tóm tắt:** **Connection refused** (ECONNREFUSED) là TCP nhận gói RST → không có process nào đang nghe ở cổng đích (server tắt, sai port, hoặc máy chỉ lắng nghe trên 127.0.0.1). **Connection timed out** (ETIMEDOUT) là gửi SYN đi không nhận phản hồi nào → host chết, IP sai, hoặc firewall drop tất cả (blackhole). **No route to host** (EHOSTUNREACH) là bảng định tuyến của máy khách không biết đường đi đến mạng đích. Ba lỗi xảy ra ngay khi connect, trước khi gửi request.

### Hiểu nhanh
Gọi điện thoại cho một số: "Connection refused" giống máy trả lời ngay "số này không có ai" hoặc tiếng bận (máy tắt/cổng đóng). "Connection timed out" giống gọi điện mà không bao giờ có tiếng chuông, giữ lâu một lúc rồi từ bỏ. "No route to host" giống bạn không biết đường đến quận của người bạn, thậm chí không ra được khỏi nhà.

### Thuật ngữ
- **ECONNREFUSED**: lỗi hệ điều hành khi peer trả gói RST vì không có socket nào đang LISTEN ở cổng đó.
- **ETIMEDOUT**: lỗi khi không nhận được phản hồi trong khoảng thời gian chờ kết nối (connect timeout).
- **EHOSTUNREACH**: lỗi định tuyến: máy không tìm thấy đường đi đến host đích trong bảng định tuyến.
- **RST**: gói TCP cắt kết nối ngay lập tức (không đóng duyên dáng như FIN).
- **SYN**: gói đầu tiên của TCP 3-way handshake, yêu cầu kết nối.
- **Blackhole**: firewall/router drop gói tin mà không phản hồi gì (không gửi RST, không gửi ICMP unreachable).
- **ConnectException / SocketTimeoutException / NoRouteToHostException**: ánh xạ Java của ba mã lỗi hệ điều hành trên.
- **Bảng định tuyến (routing table)**: danh sách quy định kernel dùng để quyết định gói tin đến IP nào sẽ được gửi qua card mạng nào hoặc gateway nào.

### Bảng phân biệt ba lỗi
| Mã lỗi Java | Mã lỗi OS | Xảy ra sau khi | Nguyên nhân phổ biến | Thực tế |
|---|---|---|---|---|
| ConnectException: Connection refused | ECONNREFUSED | Ngay lập tức (nhận RST) | Không có process nghe cổng; sai port; server chỉ bind localhost; firewall trả RST | nc -vz host port bị từ chối ngay |
| SocketTimeoutException: connect timed out | ETIMEDOUT | Sau connect timeout (mặc định hệ thống) | Host chết; IP sai; firewall drop (blackhole); mạng giữa đứt | nc treo sau vài giây rồi timeout |
| NoRouteToHostException | EHOSTUNREACH | Ngay hoặc rất nhanh | Bảng định tuyến không có đường đến mạng đích; sai subnet; gateway chưa cấu hình | ip route get IP không có đường |

### Mã Java: bắt từng loại lỗi
~~~java
public void call(String host, int port) {
    try (Socket socket = new Socket()) {
        socket.connect(new InetSocketAddress(host, port), 3000); // connect timeout 3 giây
        // ... sử dụng socket ...
    } catch (java.net.ConnectException e) {
        // Connection refused: cổng bị đóng, sai port, hoặc dịch vụ chưa chạy
        log.error("Cổng không nghe: {}", e.getMessage());
    } catch (java.net.SocketTimeoutException e) {
        // Connect timed out: SYN không được trả lời (host chết hoặc firewall drop)
        log.error("Kết nối bị treo: {}", e.getMessage());
    } catch (java.net.NoRouteToHostException e) {
        // No route to host: không có đường đi trong bảng định tuyến
        log.error("Không có đường đi: {}", e.getMessage());
    } catch (IOException e) {
        log.error("Lỗi IO khác: {}", e.getMessage());
    }
}
~~~
25 dòng. Dùng try-with-resources để socket được đóng ngay sau khi dùng.

### Thứ tự tra cứu khi sự cố
1. **Từ client chạy {{nc -vz host port}}** (hoặc {{telnet host port}}): bị từ chối ngay → ECONNREFUSED; treo vài giây rồi timeout → ETIMEDOUT.
2. **Trên máy đích kiểm tra {{ss -lntp | grep <cổng>}}**: xem process nào đang LISTEN ở cổng, và địa chỉ bind là 0.0.0.0 hay chỉ 127.0.0.1 (chỉ kết nối từ localhost).
3. **{{ping host}}**: có trả lời không. Lưu ý ICMP có thể bị firewall chặn, nên không ping cũng không chứng minh máy chết.
4. **{{traceroute host}} / {{mtr host}}**: gói bị chết ở hop nào → thiết bị giữa (firewall, router) đang drop.
5. **Kiểm tra tường lửa**: iptables/nftables trên host, Security Group và NACL trên AWS, Network Policy trên Kubernetes.
6. **Xác nhận cổng và hostname**: dịch vụ thực sự lắng nghe cổng 8080 không phải 8081; DNS giải quyết đúng IP.

### Lỗi hay gặp trong production
- **Đoán sai từ ping**: ping không trả lời không nghĩa là máy chết — nhiều firewall chặn ICMP. Phải connect đúng cổng ứng dụng.
- **Nhầm "timeout" và "refused"**: connection refused có thể do firewall gửi RST thay vì drop; không vội kết luận "máy chết".
- **Quên địa chỉ bind**: Spring Boot/Tomcat có thể bind 0.0.0.0, nhưng image container hoặc cấu hình server.address=127.0.0.1 làm kết nối từ container khác bị refused.
- **Connect timeout mặc định hệ thống rất dài** (khoảng 1-2 phút): API bị treo lâu trước khi failover. Luôn đặt connect timeout rõ ràng (ví dụ 1-3 giây).

### Ví dụ đời thực
Service gọi API đối tác mới tích hợp: 5% cuộc gọi báo {{java.net.ConnectException: Connection refused}}. {{nc -vz api-partner.com 443}} từ client bị từ chối ngay. Kiểm tra đối tác: dịch vụ đang lắng nghe nhưng Virtual Host chỉ cấu hình domain api-partner-v2.com, nhóm gọi sai domain cũ. Sửa domain → lỗi biến mất. Trường hợp khác: p95 gọi tới RDS qua VPN treo 20 giây rồi {{SocketTimeoutException}}: {{traceroute}} cho thấy gói bị drop ở firewall site-to-site vì đối tác chưa thêm CIDR VPC của chúng vào whitelist. Thêm rule → kết nối ngay. Lỗi "No route to host" xảy ra khi lập trình viên nhập sai IP subnet trong môi trường test.

### Trả lời mẫu khi phỏng vấn
"Ba lỗi này chỉ ra kết nối không được thiết lập, nhưng nguyên nhân khác nhau. Connection refused nghĩa là TCP nhận RST, không có process nghe ở cổng đó — sai port, dịch vụ chưa chạy, hoặc chỉ bind localhost. Connection timed out nghĩa là gửi SYN không được trả lời — máy chết, IP sai, hoặc firewall drop silently. No route to host nghĩa là bảng định tuyến không biết đường đến mạng đích. Tôi tra cứu từ client bằng nc/telnet: từ chối ngay là refused, treo rồi timeout là ETIMEDOUT. Sau đó kiểm tra ss -lntp trên máy đích, traceroute giữa hai bên và các quy tắc firewall. Quan trọng: không dùng ping để chứng minh máy chết vì ICMP dễ bị chặn."

> Senior tip: TCP connect timeout mặc định của hệ điều hành có thể lên đến 1-2 phút (dựa trên tcp_syn_retries). Cho API đồng bộ, hãy đặt connect timeout rõ ràng ở client (java.net.Socket.connect có tham số timeout, hoặc cấu hình HttpClient/WebClient) trong khoảng 1-3 giây để fail nhanh và chuyển sang endpoint dự phòng, chứ không để toàn bộ thread pool treo chờ SYN.
`,
    follow: [
      'Tại sao ping không trả lời không chứng minh server chết, và bạn kiểm tra gì thay vì ping?',
      'ECONNREFUSED có thể do firewall chứ không phải server down — bạn phân biệt ra sao?',
      'Khi nào connect timeout mặc định của hệ thống lại gây vấn đề nghiêm trọng cho API?'
    ],
    tags: ['TCP', 'ECONNREFUSED', 'ETIMEDOUT', 'EHOSTUNREACH', 'connect troubleshooting', 'firewall', 'nc', 'traceroute']
  },
  {
    id: 'osnet-033',
    topic: 'osnet',
    level: 'lead',
    q: 'Restart service Java sau deploy báo {{BindException: Address already in use}} dù service cũ đã dừng. Vì sao TIME_WAIT làm cổng bị kẹt vài phút, {{SO_REUSEADDR}} khác {{SO_REUSEPORT}} thế nào, và restart không downtime ra sao?',
    a: `**Tóm tắt:** Khi server chủ động đóng kết nối, socket ở phía server vào trạng thái **TIME_WAIT** (~60 giây trên Linux, hằng số TCP_TIMEWAIT_LEN) để chờ các gói trễ. Các socket này giữ cổng cục bộ (ví dụ 8080), nên instance mới bind lại cùng cổng bị {{java.net.BindException: Address already in use}} trong thời gian đó. **SO_REUSEADDR** cho phép bind lại cổng đang TIME_WAIT (nếu không còn kết nối ESTABLISHED); **SO_REUSEPORT** (Linux 3.9+) cho phép nhiều socket bind cùng cổng/IP và kernel phân phối kết nối. Khởi động không downtime dùng **rolling update** (instance mới sẵn sàng trước, cũ dừng sau) kết hợp readiness probe.

### Hiểu nhanh
Cổng 8080 giống một quầy thu ngân. Service cũ đóng quầy xong đi về, nhưng quầy vẫn "giữ chờ" ~60 giây (TIME_WAIT) để nếu có khách đi muộn (gói trễ) thì vẫn nhận diện được. Service mới đến đặt quầy cùng số 8080 → quầy vẫn đang trong thời gian giữ chờ → không được đặt. SO_REUSEADDR giống phép tên: service mới được đặt quầy ngay cả khi quầy cũ vẫn trong thời gian giữ chờ (nhưng chỉ khi không còn khách nào đang giao dịch). SO_REUSEPORT giống mở nhiều quầy cùng số, nhân viên chia đều khách tới.

### Thuật ngữ
- **TIME_WAIT**: trạng thái socket ở bên chủ động đóng, giữ khoảng **60 giây** trên Linux (hằng số TCP_TIMEWAIT_LEN) sau khi đóng kết nối.
- **MSL (Maximum Segment Lifetime)**: RFC 793 định nghĩa 120 giây; Linux không tuân thủ chặt, dùng 60 giây (TCP_TIMEWAIT_LEN) làm thời gian TIME_WAIT thực tế, khác với {{tcp_fin_timeout}} (điều khiển FIN_WAIT_2).
- **SO_REUSEADDR**: tùy chọn socket cho phép bind lại cổng đang TIME_WAIT (hoặc đã đóng), nếu không còn kết nối ESTABLISHED nào giữ cổng.
- **SO_REUSEPORT**: tùy chọn Linux (kernel 3.9+) cho phép nhiều socket bind cùng một cổng/IP; kernel phân phối các kết nối mới giữa các socket (theo băm 4-tuple).
- **EADDRINUSE / Address already in use**: lỗi bind khi cổng đang bị một socket khác giữ.
- **Rolling update**: triển khai instance/pod mới, kiểm tra sức khỏe, rồi mới dừng instance cũ → không ngừng dịch vụ.
- **Readiness probe**: kiểm tra Kubernetes dùng để biết pod đã sẵn sàng nhận lưu lượng hay chưa.

### Tại sao "Address already in use" sau khi restart
~~~text
Service cũ listen port 8080, có 50 kết nối đã đóng (server chủ động đóng socket của client)
-> 50 socket ở trạng thái TIME_WAIT, giữ cổng cục bộ 8080 trong khoảng 60 giây
Service mới khởi động -> bind("0.0.0.0:8080")
-> Kernel từ chối: cổng 8080 đang có socket ở trạng thái TIME_WAIT
-> java.net.BindException: Address already in use: bind
~~~
Lưu ý: socket TIME_WAIT chỉ chặn bind khi không có SO_REUSEADDR. Nếu còn kết nối ESTABLISHED chưa đóng (ví dụ client stream dài), SO_REUSEADDR cũng không giúp — phải đợi các stream đó đóng.

### SO_REUSEADDR và SO_REUSEPORT
| Tính năng | Ý nghĩa | Hạn chế | Java |
|---|---|---|---|
| SO_REUSEADDR | Bind lại cổng đang TIME_WAIT hoặc đã đóng | Không cho hai socket ESTABLISHED cùng cổng; không chia đều lưu lượng | ServerSocket.setReuseAddress(true) |
| SO_REUSEPORT (Linux) | Nhiều socket cùng cổng, kernel chia kết nối | Chỉ Linux 3.9+; cần CAP_NET_BIND_SERVICE trên một số phân phối | Không có API trực tiếp trong JDK chuẩn |

Trong {{java.net.ServerSocket}} chỉ có SO_REUSEADDR qua {{ServerSocket.setReuseAddress(true)}} (phải gọi **trước** {{bind()}}). Từ Java 9, NIO {{ServerSocketChannel}} hỗ trợ {{StandardSocketOptions.SO_REUSEPORT}}.

### Mã Java: bật SO_REUSEADDR trước khi bind
~~~java
ServerSocket server = new ServerSocket();
server.setReuseAddress(true); // Phải gọi trước bind
server.bind(new InetSocketAddress(8080));
while (true) {
    try (Socket client = server.accept()) {
        // Xử lý kết nối ở đây
    }
}
~~~
15 dòng.

### Cách triển khai khởi động lại không downtime
1. **Rolling update**: instance/pod mới được tạo và pass readiness probe trước.
2. **Readiness probe**: chỉ gửi lưu lượng khi mới đã bind thành công và sẵn sàng (ví dụ Spring Boot Actuator /actuator/health).
3. **Dừng cũ sau**: instance cũ dừng sau khi mới đã nhận lưu lượng (không đặt terminationGracePeriodSeconds quá ngắn).
4. **Kiểm tra lại**: {{kubectl rollout status}} và {{ss -lntp | grep 8080}} trên node xem cổng đã chuyển sang process mới chưa.
5. Nếu không dùng SO_REUSEADDR: chờ khoảng 60 giây (tcp_fin_timeout) sau khi cũ dừng thì cổng tự giải phóng.

### Lỗi hay gặp trong production
- **Lầm tưởng**: cổng bị "kẹt" mãi mãi sau restart — không, TIME_WAIT ~60 giây, sau đó tự giải phóng.
- **Sai thứ tự**: gọi {{setReuseAddress}} sau khi {{bind}} thì không có tác dụng (phải gọi trước bind).
- **Quên kết nối còn ESTABLISHED**: SO_REUSEADDR không cho bind nếu còn kết nối đang truyền dữ liệu ở cổng đó; phải đợi các stream dài đóng.
- **Nhầm SO_REUSEADDR với SO_REUSEPORT**: SO_REUSEADDR không chia đều lưu lượng giữa nhiều instance.

### Ví dụ đời thực
Triển khai Spring Boot trên EC2, cổng 8080. Sau deploy, instance mới báo {{java.net.BindException: Address already in use}} và toàn bộ instance bị down. Kiểm tra {{ss -tan | grep 8080}} thấy 12 socket TIME_WAIT dùng cổng 8080 (service cũ vừa dừng). Nguyên nhân: service không bật SO_REUSEADDR. Sửa: gọi serverSocket.setReuseAddress(true) trước khi bind (hoặc xác nhận cấu hình Tomcat theo phiên bản Spring Boot bạn dùng), redeploy → instance mới bind thành công ngay sau khi cũ dừng. Thời gian ngừng dịch vụ từ 2-3 phút xuống dưới 10 giây nhờ rolling update. Số liệu: 50 deploy/tháng, mỗi deploy lúc trước mất khoảng 150 giây vì chờ cổng giải phóng; sau khi sửa, deploy dưới 20 giây, không còn sự cố "cổng kẹt".

### Trả lời mẫu khi phỏng vấn
"Khi restart service báo Address already in use dù service cũ đã dừng, nguyên nhân thường là socket TIME_WAIT giữ cổng trong khoảng 60 giây (tcp_fin_timeout mặc định) sau khi server đóng kết nối. TIME_WAIT giúp bên chủ động đóng chờ các gói trễ không làm hỏng kết nối mới. Mỗi socket TIME_WAIT giữ cục bộ cổng, nên instance mới bind lại cùng cổng bị từ chối. Sửa: gọi ServerSocket.setReuseAddress(true) trước khi bind để phép bind lại cổng đang TIME_WAIT (không còn kết nối ESTABLISHED). Dùng SO_REUSEPORT (Linux 3.9+) nếu muốn nhiều socket cùng cổng và chia đều lưu lượng. Triển khai không downtime bằng rolling update kèm readiness probe: mới sẵn sàng trước, cũ dừng sau. Nếu không dùng SO_REUSEADDR, chờ khoảng 60 giây sau khi cũ dừng thì cổng tự giải phóng."

> Senior tip: TIME_WAIT chỉ kéo dài trên **bên chủ động đóng kết nối**. Nếu service Java của bạn là bên đóng nhiều kết nối client (ví dụ gọi API khác và tự đóng socket), các socket TIME_WAIT giữ cổng **nguồn** (ephemeral port) chứ không phải cổng 8080 — đó là trường hợp khác (cạn ephemeral port, xem câu hỏi osnet-002). Đừng thấy TIME_WAIT là tự động restart lại được.
`,
    follow: [
      'Tại sao TCP TIME_WAIT dài 60 giây (tcp_fin_timeout) chứ không ít hơn, và 10.000 socket TIME_WAIT tốn bao nhiêu RAM?',
      'SO_REUSEADDR có cho phép hai service khác nhau bind cùng cổng 8080 trên một máy không?',
      'Mỗi socket TIME_WAIT tốn bao nhiêu bộ nhớ, và con số đó quan trọng khi nào?'
    ],
    tags: ['TCP', 'TIME_WAIT', 'BindException', 'SO_REUSEADDR', 'SO_REUSEPORT', 'rolling update', 'Address already in use']
  },
  {
    id: 'osnet-034',
    topic: 'osnet',
    level: 'senior',
    q: 'Sau một đêm không traffic, vài request đầu tới database bị connection reset vì tường lửa đã cắt kết nối rảnh. TCP keepalive hoạt động thế nào (vì sao mặc định 2 giờ của Linux không kịp), và bạn kết hợp nó với heartbeat ứng dụng ra sao?',
    a: `**Tóm tắt:** TCP keepalive là cơ chế kernel gửi gói probe định kỳ trên socket rảnh để xác nhận peer còn sống; nếu không có ACK sau một số probe, kernel đóng kết nối. Mặc định Linux đợi khoảng hai giờ mới bắt probe, quá dài so với idle timeout của tường lửa/load balancer (thường vài phút), nên connection pool vẫn giữ socket "ma" và request đầu tiên bị reset. Cách dùng đúng: bật {{Socket.setKeepAlive(true)}}, hạ tcp_keepalive_time xuống 60–120 giây, và thêm heartbeat ở mức ứng dụng (ví dụ {{SELECT 1}}) để phát hiện peer còn ACK nhưng ứng dụng đã treo.

### TCP keepalive hoạt động như thế nào
Khi socket bật keepalive và không có giao thông trong khoảng {{tcp_keepalive_time}}, kernel gửi gói keepalive probe. Nếu peer trả ACK → kết nối vẫn sống, đếm lại thời gian idle. Nếu không phản hồi, kernel gửi lại probe mỗi {{tcp_keepalive_intvl}}, tối đa {{tcp_keepalive_probes}} lần; hết lượt thì kernel đóng socket và ứng dụng nhận lỗi ở lần read/write kế tiếp.

### Vì sao mặc định là 2 giờ là quá dài
Linux mặc định: tcp_keepalive_time = 7200 giây (2 giờ), intvl = 75 giây, probes = 9. Tổng thời gian phát hiện peer chết có thể hơn 2 giờ. Tường lửa giữa Java và database thường cắt kết nối rảnh sau 5–15 phút. Pool không biết, vẫn cho ứng dụng dùng socket đó → read nhận RST → "connection reset".

### Keepalive TCP vs heartbeat ứng dụng vs keep-alive HTTP
| Cơ chế | Ở tầng nào | Phát hiện gì | Phù hợp khi |
|---|---|---|---|
| TCP keepalive | Kernel (SO_KEEPALIVE) | Peer máy chết hoặc mạng đứt hoàn toàn | Kết nối dài, cần biết peer còn sống |
| Heartbeat ứng dụng | Java (ví dụ SELECT 1, ping/pong) | Ứ dụng đích còn xử lý request hay đã treo | Database, API downstream, cần biết dịch vụ thực sự sống |
| HTTP keep-alive | Ứ dụng (Connection: keep-alive) | Tái dùng kết nối cho nhiều request | Tiết kiệm handshake TCP/TLS, không dùng để phát hiện lỗi |

### Cấu hình
Linux (cần quyền root, giá trị áp dụng cho socket mới):
~~~bash
sysctl -w net.ipv4.tcp_keepalive_time=60
sysctl -w net.ipv4.tcp_keepalive_intvl=15
sysctl -w net.ipv4.tcp_keepalive_probes=3
~~~
Java (gọi ngay khi tạo socket):
~~~java
Socket socket = new Socket("db.example.com", 5432);
socket.setKeepAlive(true);   // SO_KEEPALIVE: kernel gửi probe khi socket rảnh
socket.setSoTimeout(5000);   // timeout đọc ứng dụng, riêng biệt với keepalive

// Heartbeat ứng dụng: kiểm tra liên kết thực sự định kỳ
long now = System.currentTimeMillis();
if (now - lastSuccessfulQuery > 3 * 30_000L) {
    connection.close();      // coi như kết nối đã half-open
}
~~~
13 dòng. setKeepAlive bật cơ chế kernel; setSoTimeout chỉ đếm từ lần đọc gần nhất, không thay thế keepalive.

### Pitfall production
- Keepalive chỉ phát hiện **peer chết hoặc mạng đứt**. Nếu database vẫn ACK nhưng treo xử lý query, keepalive không báo sai → phải dùng heartbeat ứng dụng ({{SELECT 1}}) và query timeout.
- Gói probe keepalive đi về phía peer; nếu tường lửa chặn probe, kernel không thấy ACK và có thể đóng kết nối đang tốt.
- Đặt keepalive_time ngắn hơn idle timeout của tường lửa, nhưng không quá ngắn (dưới 15 giây) với hàng ngàn kết nối để tránh traffic probe đáng kể.

### Ví dụ đời thực
Ứng dụng gọi PostgreSQL qua HikariCP. Đêm hôm trước có bản backup, không có traffic user. Sáng hôm sau, 6% request đầu tiên bị {{java.sql.SQLTransientConnectionException}} connection reset, phục hồi sau 3–5 phút. tcpdump thấy tường lửa gửi RST cho kết nối idle hơn 15 phút. Xử lý: bật setKeepAlive(true), đặt tcp_keepalive_time=120 giây, thêm {{connectionTestQuery="SELECT 1"}} ở HikariCP (HikariCP tự kiểm tra kết nối khi mượn; không có flag {{testOnBorrow}} như DBCP). Kết quả: lỗi reset sáng sáng về 0, p95 request ổn định dưới 100 ms.

### Trả lời mẫu khi phỏng vấn
"TCP keepalive là kernel gửi gói probe định kỳ trên socket rảnh để xác nhận peer còn sống; nếu không có ACK sau một số probe, kernel đóng kết nối. Mặc định Linux đợi khoảng hai giờ mới bắt probe, trong khi tường lửa thường cắt kết nối rảnh sau vài phút, nên pool vẫn giữ socket "ma" và request đầu tiên bị connection reset. Mình bật Socket.setKeepAlive(true), hạ tcp_keepalive_time xuống một đến hai phút, và thêm heartbeat ứng dụng (ví dụ {{SELECT 1}}) vì keepalive chỉ phát hiện peer chết, không phát hiện database vẫn ACK nhưng treo xử lý query. Trên Linux tôi chỉnh {{tcp_keepalive_time=60}} giây, {{tcp_keepalive_intvl=15}} giây và {{tcp_keepalive_probes=3}} để phát hiện trong khoảng hai phút. Nếu đặt quá ngắn trên hàng ngàn kết nối, lượng gói probe có thể làm bận firewall và kernel, nên không quá ngắn. Keepalive_time cũng phải ngắn hơn idle timeout của tường lửa, và không bỏ heartbeat cho database."

> Senior tip: Keepalive không phải bảo bối võ lâm: đặt quá ngắn trên hàng ngàn kết nối tạo lượng gói probe đáng kể nhưng đủ làm bận firewall và kernel. Quy tắc: keepalive_time ngắn hơn idle timeout tường lửa, và không bỏ heartbeat ứng dụng cho database vì keepalive không biết query có đang treo không.`,
    
    follow: [
      'Vì sao keepalive không phát hiện được database vẫn ACK nhưng query treo, và bạn giải quyết như thế nào?',
      'TCP keepalive khác HTTP keep-alive ở điểm nào, và có thể thay thế lẫn nhau không?'
    ],
    tags: ['TCP keepalive', 'half-open', 'connection pool', 'PostgreSQL', 'HikariCP', 'sysctl']
  },
  {
    id: 'osnet-035',
    topic: 'osnet',
    level: 'lead',
    q: 'Server Tomcat bị SYN flood làm chậm hoặc từ chối kết nối mới. SYN queue khác accept queue thế nào, SYN cookies không lưu trạng thái ra sao, và bạn giảm thiểu trên Linux bằng {{tcp_syncookies}} cùng backlog thế nào?',
    a: `**Tóm tắt:** SYN queue lưu các kết nối đang bắt tay (đã nhận SYN, chưa nhận ACK), còn accept queue lưu kết nối đã bắt tay xong chờ ứng dụng gọi accept(). SYN flood làm đầy SYN queue, kernel từ chối SYN mới → client không nhận SYN-ACK và bị timeout (không phải connection refused). SYN cookies cho server trả lời SYN-ACK mà **không lưu trạng thái**: mã cookie trong SYN-ACK băm thông tin kết nối và khóa bí mật; khi client trả ACK, server chỉ cần verify cookie mới tạo kết nối. Giảm thiểu: bật tcp_syncookies, nâng backlog, giới hạn tốc độ SYN mới từ mỗi nguồn bằng iptables/nftables.

### SYN queue và accept queue
Khi client gọi connect(), kernel gửi SYN và đưa kết nối vào SYN queue (trạng thái SYN_RECV), chờ ACK của client. Nhận đủ ACK → kernel đưa vào accept queue (ESTABLISHED) chờ Tomcat gọi accept(). Độ dài accept queue = min(Tomcat accept-count, net.core.somaxconn). SYN queue được giới hạn bởi tcp_max_syn_backlog.

### Tại sao SYN flood làm server đến chết
Tấn công gửi hàng triệu SYN với source IP giả mạo, không bao giờ trả ACK. SYN queue đầy nhanh (mỗi entry giữ vài phút do retransmit SYN-ACK). Kernel không còn chỗ cho SYN của khách hàng thật → từ chối hoặc bỏ SYN mới → client không nhận phản hồi → connect timeout. Server CPU cũng tốn vì gửi SYN-ACK lại nhiều lần.

### SYN cookies nguyên lý (không lưu trạng thái)
~~~seq
title: SYN cookie handshake
actors: Client | Server
Client -> Server: SYN (seq=x)
Server -> Server: tính cookie = hash(src, dst, seq, khóa bí mật)
Server -> Client: SYN-ACK (seq=cookie, ack=x+1), không lưu trạng thái
Client -> Server: ACK (ack=cookie+1)
Server -> Server: verify cookie; hợp lệ mới tạo kết nối
~~~
Server không lưu socket nửa mở trong SYN queue; cookie trong SYN-ACK mã hóa đủ thông tin để tái tạo kết nối khi ACK quay lại. Cookie cũng chứa MSS, window scale, timestamp. Kết quả: SYN flood không làm đầy bảng trạng thái kernel.

### Giảm thiểu trên Linux
- tcp_syncookies=1: bật SYN cookies (mặc định đã bật, kernel tự dùng khi SYN queue đầy).
- net.core.somaxconn và net.ipv4.tcp_max_syn_backlog: nâng lên (ví dụ 4096) để xếp hàng nhiều kết nối hơn.
- iptables/nftables: giới hạn SYN mới từ mỗi địa chỉ nguồn (ví dụ 100 kết nối/giây, burst 200) để chặn flood từ một IP.
- Tomcat: accept-count không quá nhỏ, đồng thời phải xử lý đủ nhanh (max-connections/thread pool) chứ không chỉ kéo dài hàng chờ.

### Mã Java
~~~java
ServerSocket server = new ServerSocket(8080, 200); // backlog gợi ý cho accept queue
server.setReuseAddress(true);
while (true) {
    try (Socket client = server.accept()) {
        // Xử lý kết nối; đừng giữ thread accept chờ I/O lâu
    }
}
~~~
backlog trong Java chỉ là gợi ý cho accept queue; SYN queue thực sự do kernel kiểm soát.

### Pitfall production
- SYN cookies chỉ bật khi cần (kernel tự kích hoạt khi SYN queue đầy); khi bật, một số tính năng TCP (window scale, timestamp) có thể bị hạn chế cho kết nối đó.
- Nâng backlog không cứu nếu thread Tomcat/accept-count quá ít: accept queue đầy thì kernel vẫn không đẩy SYN-ACK mới vào hàng, client vẫn timeout.
- Source IP giả mạo nghĩa iptables chặn theo IP nguồn có hiệu lực hạn chế; kết hợp với giới hạn tổng số kết nối mới trên network edge/load balancer.

### Ví dụ đời thực
Sự kiện flash sale: trafic liên kết mới lúc cao nhất 80.000 kết nối/giây, trong đó giả mạo. netstat -s cho thấy "SYNs to LISTEN sockets dropped" tăng và ứng dụng báo liên kết mới timeout 12%. Điều tra: ss -s SYN_RECV chạm tcp_max_syn_backlog. Xử lý: bật tcp_syncookies=1 (đã có), nâng somaxconn lên 4096, iptables limit 150 SYN/s từ mỗi IP nguồn tại load balancer. Kết quả: liên kết thật timeout từ 12% xuống dưới 0,5%, CPU kernel giảm 30%.

### Trả lời mẫu khi phỏng vấn
"SYN queue chứa kết nối đang bắt tay, còn accept queue chứa kết nối bắt tay xong chờ ứng dụng gọi accept. SYN flood gửi hàng SYN không trả ACK làm đầy SYN queue, kernel từ chối SYN mới và khách hàng thật bị connect timeout chứ không phải connection refused. SYN cookies giải quyết bằng cách server trả SYN-ACK chứa cookie băm từ thông tin kết nối và khóa bí mật, không lưu trạng thái; khi ACK quay lại, server verify cookie mới tạo kết nối. Trên Linux mình bật tcp_syncookies, nâng somaxconn và tcp_max_syn_backlog, và giới hạn tốc độ SYN mới từ mỗi nguồn bằng iptables. Cân nhắc: nâng backlog không giúp nếu thread accept không kịp lấy kết nối khỏi hàng, và SYN cookies có thể làm mất một số tính năng TCP (window scale, timestamp) cho kết nối đó, nên chỉ bật khi cần."

> Senior tip: SYN cookies là biện pháp khẩn cấp khi SYN queue đầy, không phải muốn bật liên tục (một số trường TCP như window scale có thể bị bỏ qua cho kết nối cookie). Tấn công thực tế thường kết hợp SYN flood với nguồn IP thật từ botnet — lúc đó giới hạn SYN mỗi IP không đủ, cần DDoS protection ở edge (scrubbing center, AWS Shield, Cloudflare) chứ không chỉ tuning kernel.`,

    follow: [
      'SYN queue và accept queue khác nhau thế nào, và accept-count của Tomcat ảnh hưởng hang nào?',
      'Khi nào tcp_syncookies tự bật, và trade-off khi bật là gì?',
      'SYN flood với source IP giả mạo vs botnet IP thật cần xử lý khác nhau thế nào?'
    ],
    tags: ['SYN flood', 'SYN cookies', 'SYN queue', 'accept queue', 'somaxconn', 'iptables', 'DDoS']
  },
  {
    id: 'osnet-036',
    topic: 'osnet',
    level: 'senior',
    q: 'API nội bộ cần latency thấp mỗi kết nối mới. Giải thích TCP Fast Open (TFO, RFC 7413) làm gì, cookie trao đổi ra sao, tại sao chỉ an toàn cho request idempotent, và giới hạn triển khai (firewall loại option TFO, Java chưa API chuẩn)?',
    a: `**Tóm tắt:** TCP Fast Open (TFO, RFC 7413) cho phép client gửi dữ liệu ứng dụng ngay trong gói SYN đầu tiên, giảm bớt 1 RTT so với handshake TCP thường (bắt tay 3 bước rồi mới gửi request). Kết nối đầu tiên: server trả TFO cookie (mã bảo mật) trong SYN-ACK; client lưu cookie. Kết nối sau: client gửi SYN kèm cookie và dữ liệu, server có thể xử lý request ngay trước khi handshake hoàn tất. Chỉ dùng cho request idempotent (GET) vì dữ liệu TFO có thể bị retransmit/replay. Java chưa có API chuẩn để bật TFO; cấu hình ở kernel (tcp_fastopen), và một số tường lửa/load balancer loại bỏ option TFO nên client phải fallback về handshake bình thường.

### TCP Fast Open hoạt động như thế nào
~~~flow
title: Không TFO tốn 1 RTT, có TFO gói đầu mang data
dir: TB
start[Kết nối mới tới server] -> a[Không TFO: SYN, SYN-ACK, ACK]
start -> d[Có TFO cookie (kết nối thứ 2)]
a -> b[Sau 1 RTT mới gửi GET /api]
d -> e[SYN kèm cookie và GET /api]
b -> c[Server mới trả response]
e -> f[Server xử lý ngay, tiết kiệm 1 RTT]
~~~

Kết nối đầu tiên vẫn bắt tay thường; server kèm theo TFO cookie trong SYN-ACK. Client lưu cookie (gắn với địa chỉ server). Kết nối sau, client đính cookie vào SYN và kèm dữ liệu; server verify cookie rồi xử lý dữ liệu ngay.

### Vì sao chỉ request idempotent
Dữ liệu trong SYN TFO không có sự bảo vệ hoàn toàn như dữ liệu sau handshake: nếu gói SYN bị mất và client gửi lại, dữ liệu đó có thể được xử lý hai lần (replay). POST thanh toán không thể chấp nhận việc trừ tiền hai lần; GET đọc sản phẩm thì không ảnh hưởng trạng thái. Do đó TFO chỉ bật cho endpoint idempotent.

### Java: chưa có API chuẩn
JDK 17/21 không có API công khai để bật TFO trên Socket/HttpClient. Bật ở kernel:
~~~bash
# Cho phép client và server khởi động TFO (3 = cả hai)
sysctl -w net.ipv4.tcp_fastopen=3
# Xem trạng thái
sysctl net.ipv4.tcp_fastopen
~~~
Sau đó ứng dụng Java kết nối như bình thường; kernel tự quản lý cookie và gửi dữ liệu kèm SYN nếu cả hai phía đều hỗ trợ.

### Mã Java (kết nối thường, TFO do kernel lo)
~~~java
HttpClient client = HttpClient.newBuilder()
    .connectTimeout(Duration.ofSeconds(2))
    .build();
HttpRequest request = HttpRequest.newBuilder()
    .uri(URI.create("https://api.internal.example.com/order"))
    .GET()
    .build();
// TFO không bật qua code Java; nếu kernel hỗ trợ, dữ liệu GET đầu tiên
// có thể được gửi kèm SYN và tiết kiệm 1 RTT
HttpResponse<String> response = client.send(request, BodyHandlers.ofString());
~~~
13 dòng. TFO tự động nếu cả client và server bật tcp_fastopen; nếu một bên không hỗ trợ, kernel fallback về handshake thường, ứng dụng không cần đổi code.

### Giới hạn khi triển khai
- Một số tường lửa, NAT, load balancer cũ không nhận dạng option TFO trong SYN và loại bỏ hoặc chặn gói → client nhận RST hoặc timeout, rồi fallback về handshake thường. Việc fallback này tốn thêm thời gian nên nên đo thực tế trước khi bật toàn cục.
- TFO cookie giữ lại trong thời gian nhất định; nếu địa chỉ IP của client thay đổi (di động chuyển WiFi sang 4G), cookie cũ không dùng được, bắt tay lại từ đầu.
- Không bật TFO cho POST/PUT/DELETE/thanh toán; chỉ cho GET, tra cứu, health check idempotent.

### Pitfall production
Bật TFO cho tất cả API trừ một số endpoint ghi — sau đó dev mới ý ra endpoint "GET /report?xoa=tat-ca" tồn tại và dữ liệu TFO bị replay gây xử lý lặp. Luôn kiểm tra danh sách endpoint idempotent trước khi bật TFO, và coi TFO như tối ưu hóa latency chứ không phải tính năng cốt lõi.

### Ví dụ đời thực
API nội bộ giữa service gọi authentication service, RTT trung bình 8 ms. Đo trước khi bật TFO: p95 latency kết nối mới 25 ms (bao gồm handshake TCP + TLS). Sau khi bật tcp_fastopen=3 ở cả hai phía và chỉ cho endpoint GET /auth/token: p95 xuống 17 ms (tiết kiệm 1 RTT ~8 ms), phần trăm kết nối sử dụng TFO đạt 68%. Endpoint POST /thanh-toan giữ nguyên handshake thường.

### Trả lời mẫu khi phỏng vấn
"TCP Fast Open cho phép gửi dữ liệu ứng dụng trong gói SYN đầu tiên, tiết kiệm một RTT cho mỗi kết nối mới. Cơ chế: kết nối đầu tiên bắt tay thường, server kèm TFO cookie trong SYN-ACK; các kết nối sau client gửi SYN kèm cookie và dữ liệu, server verify cookie và xử lý ngay. Vì dữ liệu trong SYN có thể bị gửi lại và xử lý lặp, TFO chỉ an toàn cho request idempotent như GET. Java chưa có API chuẩn, nên mình bật tcp_fastopen=3 ở kernel; kernel tự quản lý cookie và fallback về handshake thường nếu một bên không hỗ trợ. Lưu ý một số tường lửa cũ loại bỏ option TFO, nên phải đo latency thực tế trước khi bật toàn cục. TFO tỏa sáng ở những nơi tạo liên kết mới nhiều (sidecar, API gateway) chứ không phải connection pool dài hạn (keep-alive đã tiết kiệm handshake). Hãy đo phần trăm kết nối dùng TFO trước khi tuyên bố thắng lợi."

> Senior tip: TFO tỏa sáng ở những nơi tạo liên kết mới nhiều (service mesh sidecar, API gateway, kết nối ngắn hạn) chứ không phải connection pool dài hạn (keep-alive đã tiết kiệm handshake). Hãy đo phần trăm kết nối thực sự dùng TFO (metric TCPFastOpenActive trong /proc/net/netstat hoặc ss -n) trước khi tuyên bố thắng lợi.`,

    follow: [
      'TFO cookie bị mất hay hết hạn xảy ra khi nào, và client xử lý như thế nào?',
      'Tại sao TFO không an toàn cho POST thanh toán, và replay attack diễn ra như thế nào?',
      'TCP Fast Open và TLS 1.3 0-RTT có thể dùng cùng lúc không, và có redundancy không?'
    ],
    tags: ['TCP Fast Open', 'TFO', 'RFC 7413', 'handshake', 'latency', 'idempotent', 'sysctl']
  },
  {
    id: 'osnet-037',
    topic: 'osnet',
    level: 'mid',
    q: 'Bạn gõ https://example.com vào trình duyệt và nhấn Enter. Hãy mô tả từng bước: DNS lấy địa chỉ IP, TCP mở kết nối, TLS mã hóa dữ liệu, rồi HTTP gửi yêu cầu và nhận trả lời. Mỗi bước xảy ra ở đâu và dùng cổng nào?',
    a: `**Tóm tắt:** Nhập URL rồi nhấn Enter, trình duyệt thực hiện 4 bước trên mạng: tra DNS để lấy địa chỉ IP, mở kết nối TCP, bắt tay TLS để mã hóa, rồi gửi yêu cầu HTTP và nhận trả lời. Mỗi bước phải thành công bước trước mới sang bước sau; nếu bước nào hỏng, trang sẽ không hiển thị.

### Hiểu nhanh
Gửi một bưu kiện từ nhà bạn đến nhà bạn bè ở thành phố khác. Đầu tiên bạn tra danh bạ để có địa chỉ (DNS), rồi gửi hàng qua đường sắt để chắc gói đến đúng (TCP), sau đó đóng gói vào hộp khóa để người giữa đường không đọc được (TLS), cuối cùng người bưu điện giao hàng và nhận xác nhận (HTTP). Ý tưởng "DNS giống danh bạ" không còn đúng khi một domain trỏ tới nhiều địa chỉ IP, hoặc IP thay đổi liên tục.

### Cơ chế từng bước
Bước 1 – Tra DNS (Domain Name System, hệ thống danh bạ Internet): trình duyệt hỏi DNS resolver (thường do nhà mạng cung cấp) về địa chỉ IP của example.com. Resolver trả về IP, ví dụ 93.184.216.34. DNS thường dùng UDP, cổng 53.
Bước 2 – Mở kết nối TCP (Transmission Control Protocol): trình duyệt mở socket tới địa chỉ IP vừa nhận, cổng 443 (mặc định của HTTPS), và bắt tay ba bước: SYN, SYN-ACK, ACK. Sau bước này hai bên biết đối phương đang nghe và kết nối đã sẵn sàng.
Bước 3 – Bắt tay TLS (Transport Layer Security): hai bên trao đổi chứng chỉ, xác thực danh tính server và thống nhất khóa mã hóa. Sau này mọi dữ liệu trên kết nối này đều được mã hóa, người nghe lén không đọc được.
Bước 4 – Gửi HTTP (HyperText Transfer Protocol): trình duyệt gửi GET / qua kết nối đã mã hóa, server trả phản hồi, ví dụ 200 OK kèm mã HTML. Trình duyệt hiển thị trang.

~~~seq
title: From URL to page rendered
actors: Browser | DNS | Server
Browser -> DNS: ask IP example.com
DNS --> Browser: return IP 93.184.216.34
Browser -> Server: SYN open connection
Server --> Browser: SYN-ACK
Browser -> Server: ACK connection ready
Browser -> Server: GET / over TLS
Server --> Browser: 200 OK + HTML
~~~

~~~java
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

public class UrlCall {
    public static void main(String[] args) throws Exception {
        // shared client reuses connections across calls
        HttpClient client = HttpClient.newHttpClient();
        HttpRequest req = HttpRequest.newBuilder().uri(URI.create("https://example.com/")).GET().build();
        HttpResponse<String> res = client.send(req, HttpResponse.BodyHandlers.ofString());
        System.out.println(res.statusCode() + " " + res.body().substring(0, Math.min(50, res.body().length())));
    }
}
~~~

### Lỗi người mới hay mắc
1. **Gán cứng IP trong code thay vì dùng domain.** Triệu chứng: sau khi server đổi IP (failover, CDN), ứng dụng vẫn kết nối IP cũ và bị lỗi. Vì sao: IP không vĩnh viễn, chỉ domain ổn định. Sửa: dùng hostname, để DNS resolver tra IP mỗi lần cần (hoặc tuân thủ TTL).
2. **Dùng HTTP thay vì HTTPS (cổng 80 thay 443).** Triệu chứng: trình duyệt hoặc tường lửa chặn, dữ liệu đi dưới dạng văn bản rõ ràng, bất kỳ ai ở giữa đường cũng đọc được. Vì sao: HTTP không mã hóa. Sửa: luôn dùng https:// để bật TLS.
3. **Ngỡ rằng DNS chỉ tra một lần và mãi mãi.** Triệu chứng: server đổi IP nhưng ứng dụng vẫn dùng IP cũ, như câu hỏi osnet-015. Vì sao: JVM cache kết quả DNS theo TTL. Sửa: hiểu TTL của JVM, đặt networkaddress.cache.ttl phù hợp nếu cần failover nhanh.

### Ví dụ đời thực
Một độc giả online nhập URL tin tức. Đo thời gian thực tế trên mạng nội bộ: tra DNS 12 ms, TCP và TLS bắt tay 45 ms (RTT khoảng 20 ms), nhận HTML đầu tiên 150 ms, tổng khoảng 200 ms. Các liên kết sau cùng domain dùng keep-alive (tái dùng kết nối) rơi xuống khoảng 30 ms.

### Trả lời mẫu khi phỏng vấn
"Khi nhập URL và nhấn Enter, trình duyệt làm 4 bước: tra DNS để chuyển tên miền thành địa chỉ IP, mở kết nối TCP qua bắt tay ba bước (SYN, SYN-ACK, ACK) thường là cổng 443 cho HTTPS, bắt tay TLS để trao chứng chỉ và thống nhất khóa mã hóa, rồi gửi yêu cầu HTTP và nhận trả lời như 200 OK. Mỗi bước phải thành công bước trước mới sang bước sau. DNS dùng cổng 53, TCP thường cổng 443, TLS cung cấp mã hóa, HTTP cung cấp nội dung trang. Nếu bước nào hỏng, trang sẽ không hiển thị."

> Senior tip: Để trả lời trọn vẹn hơn mức mid, nhớ thêm: TLS bắt tay tốn CPU đáng kể nên nên tái dùng kết nối (keep-alive, xem câu hỏi osnet-014); nếu URL đúng mà lại báo lỗi chứng chỉ, hãy kiểm tra SNI (câu hỏi osnet-013); và muốn biết TLS 1.2 so với TLS 1.3 bắt tay mấy vòng khứ hồi, xem câu hỏi osnet-011 (mức senior).`,
    follow: [
      'DNS tra cứu dùng giao thức nào, cổng mấy, và TCP mới sau DNS tại sao?',
      'Sau khi có IP, HTTPS dùng cổng mấy và bắt tay TLS làm gì?',
      'Nếu muốn tối ưu hơn, TLS 1.2 và TLS 1.3 bắt tay mấy vòng khứ hồi (RTT)?'
    ],
    tags: ['DNS', 'TCP', 'TLS', 'HTTP', 'URL', 'cổng 443', 'cổng 53'],
    seen: [{ company: 'Got It', year: 2023, round: 'technical', url: 'https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-9#post-23826009' }]
  },
  {
    id: 'osnet-038',
    topic: 'osnet',
    level: 'mid',
    q: 'So sánh TCP và UDP: hai giao thức dùng cổng nào, điều gì xảy ra khi gói tin bị mất, và khi nào backend Java nên chọn TCP thay vì UDP, hay ngược lại?',
    a: `**Tóm tắt:** TCP là giao thức đáng tin cậy: thiết lập kết nối, xác nhận đã nhận (ACK), gửi lại gói mất và đảm bảo thứ tự; UDP chỉ ném gói đi, không kết nối, không xác nhận và không đảm bảo thứ tự. Chọn TCP cho API web, cơ sở dữ liệu, tải file; chọn UDP cho DNS, phát video trực tiếp, trò chơi trực tuyến, VoIP nếu chấp nhận mất ít gói để đổi lấy độ trễ thấp.

### Hiểu nhanh
TCP giống thư bảo đảm có biên nhận: người nhận phải ký xác nhận, nếu thư mất thì bưu điện gửi lại, và thư đến đúng thứ tự. UDP giống thư thường: ném vào hộp thư, hy vọng đến, không ai ký xác nhận. Lời khuyên "luôn chọn UDP vì nhanh hơn" không còn đúng khi mất gói nhiều: lúc đó ứng dụng phải tự viết lại logic xác nhận, gửi lại, xếp thứ tự, đôi khi phức tạp và chậm hơn dùng TCP sẵn có.

### Cơ chế từng bước
- TCP (Transmission Control Protocol): trước khi truyền dữ liệu, hai bên bắt tay ba bước (SYN, SYN-ACK, ACK) để thiết lập kết nối. Mỗi gói có số thứ tự (sequence number); bên nhận gửi ACK xác nhận. Nếu gói mất, bên gửi gửi lại (retransmission). TCP cũng điều khiển luồng để bên chậm không bị tràn dữ liệu. Dùng cho cổng 80 (HTTP), 443 (HTTPS), 3306 (MySQL), 5432 (PostgreSQL).
- UDP (User Datagram Protocol): không bắt tay, không kết nối. Mỗi gói (datagram) độc lập, đi đường riêng, có thể bị mất hoặc đến sai thứ tự mà không ai biết. Ứng dụng tự chịu trách nhiệm kiểm tra. Dùng cho cổng 53 (DNS), 123 (NTP), phát video, VoIP.

~~~seq
title: TCP guarantees delivery, UDP does not
actors: Sender | Network | Receiver
Sender -> Network: send packet 1 (TCP)
Network --> Sender: ACK received
Sender -> Network: send packet 1 (UDP, no ACK)
Network -> Receiver: packet 1 (may be lost)
Sender -> Network: send packet 2 (UDP)
Network -> Receiver: packet 2 (may arrive after packet 1)
~~~

~~~java
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.net.Socket;

public class TcpUdp {
    public static void main(String[] args) throws Exception {
        // TCP: connect before sending, guarantees delivery and order
        Socket tcp = new Socket("example.com", 443);
        tcp.getOutputStream().write("GET / HTTP/1.1".getBytes());
        tcp.close();

        // UDP: send immediately, no connection, no ACK, no order guarantee
        DatagramSocket udp = new DatagramSocket();
        byte[] payload = "DNS query".getBytes();
        DatagramPacket pkt = new DatagramPacket(payload, payload.length, InetAddress.getByName("8.8.8.8"), 53);
        udp.send(pkt);
        udp.close();
    }
}
~~~

### Lỗi người mới hay mắc
1. **Dùng UDP cho việc phải đảm bảo đến đích (ví dụ gửi file cấu hình).** Triệu chứng: gói bị mất, file hỏng, ứng dụng không biết. Vì sao: UDP không xác nhận và không gửi lại. Sửa: dùng TCP, hoặc tự viết xác nhận và gửi lại ở ứng dụng.
2. **Dùng TCP cho phát trực tiếp video, không chịu được chờ đơn lẻ.** Triệu chứng: một gói bị mất làm treo toàn bộ luồng phát (chặn hàng đầu hàng). Vì sao: TCP chờ gói mất gửi lại trước khi chuyển dữ liệu mới. Sửa: dùng UDP hoặc QUIC/HTTP/3 (xem câu hỏi osnet-017).
3. **Sai lầm: cho rằng UDP không cần cổng vì không kết nối.** Triệu chứng: cấu hình tường lửa sai. Vì sao: cả TCP và UDP đều dùng cổng để phân biệt process; DNS dùng UDP cổng 53. Sửa: mở đúng cổng và giao thức trong tường lửa.

### Ví dụ đời thực
Service gọi API nội bộ qua TCP cổng 443: độ trễ trung bình 80 ms, đảm bảo trả lời đúng thứ tự. Phát trực tiếp video dùng UDP: mỗi gói khoảng 18 ms, mất 0,5% gói thì video hơi giật nhưng người dùng vẫn tiếp tục xem. Tra cứu DNS dùng UDP cổng 53: mỗi truy vấn khoảng 20 ms, không cần mở kết nối cho mỗi tên miền.

### Trả lời mẫu khi phỏng vấn
"TCP và UDP đều là giao thức truyền trên Internet nhưng dùng cho mục đích khác. TCP thiết lập kết nối, xác nhận đã nhận bằng ACK, gửi lại gói mất và giữ thứ tự, nên chọn cho API web, cơ sở dữ liệu hoặc tải file. UDP không kết nối, không xác nhận và không giữ thứ tự, nên nhanh hơn và chọn cho DNS, phát video, trò chơi trực tuyến, VoIP nếu chấp nhận mất ít gói để đổi lấy độ trễ thấp. Theo tôi, không có giao thức nào tốt hơn hết, chỉ cần chọn phù hợp với yêu cầu của ứng dụng."

> Senior tip: TCP không phải luôn "an toàn hơn" và UDP không phải luôn "nhanh hơn" – chọn theo đặc điểm workload. Nếu hệ thống cần cả độ tin cậy của TCP và độ trễ thấp của UDP trên mạng mất gói, hãy xem HTTP/3 (QUIC) chạy trên UDP (câu hỏi osnet-017, mức senior)`,
    follow: [
      'TCP và UDP đều dùng cổng, nhưng TCP cần bắt tay ba bước còn UDP không – chi phí khác nhau thế nào?',
      'Khi nào chọn UDP cho backend (DNS, phát video, VoIP) và khi nào phải chọn TCP (API, cơ sở dữ liệu)?',
      'QUIC (HTTP/3) chạy trên UDP mà vẫn đáng tin cậy – nó làm gì khác so với TCP?'
    ],
    tags: ['TCP', 'UDP', 'cổng 53', 'cổng 443', 'ACK', 'datagram', 'head-of-line blocking'],
    seen: [{ company: 'Rakuten', year: 2022, round: 'technical', url: 'https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-9#post-23825116' }]
  },
  {
    id: 'osnet-039',
    topic: 'osnet',
    level: 'mid',
    q: 'Process và thread khác nhau thế nào trên Linux (bộ nhớ riêng/chung, tạo và chuyển đổi)? App Java là một process hay nhiều thread, và vì sao thread cùng process chia sẻ bộ nhớ còn process thì không?',
    a: `**Tóm tắt:** Process là đơn vị chạy độc lập của hệ điều hành, mỗi process có không gian bộ nhớ riêng, tạo và chuyển đổi tốn tài nguyên cao. Thread là đơn vị chạy nhỏ nhất trong một process, các thread cùng process chia sẻ bộ nhớ, tạo và chuyển đổi nhanh. Một ứng dụng Java là một process JVM, bên trong có nhiều thread (luồng chính, luồng dọn rác GC, các luồng xử lý yêu cầu…).

### Hiểu nhanh
Process giống một căn hộ riêng: có tường, bếp, điện năng riêng, người căn hộ này không vào được căn hộ khác. Thread giống những người ở cùng một căn hộ: dùng chung bếp, tủ lạnh, điện năng; nếu một người hỏng bếp thì cả căn hộ chịu ảnh hưởng. Lời khuyên "luôn tạo nhiều thread vì nhẹ" không còn đúng khi quá nhiều thread gây chuyển ngữ cảnh cao (xem câu hỏi osnet-022 về chuyển ngữ cảnh).

### Cơ chế từng bước
- Process: hệ điều hành cấp một PID (mã số process), không gian địa chỉ ảo riêng và danh sách tập tin đang mở riêng. Hai process mặc định không truy cập bộ nhớ của nhau; nếu muốn trao đổi phải dùng cơ chế IPC (socket, pipe, bộ nhớ chung). Tạo process mới bằng fork() khá chậm và tốn RAM.
- Thread: một process có thể chứa nhiều thread. Tất cả thread cùng process chia sẻ heap, mã code, dữ liệu toàn cục; mỗi thread chỉ có stack riêng. Tạo thread nhanh hơn nhiều (trên Linux, thread được kernel quản lý tương đối "nhẹ").
- Java: ứng dụng Java chạy trong một process JVM. Khi bạn viết new Thread hay dùng thread pool (Tomcat, ExecutorService), các thread đó chia sẻ heap của JVM. Có thể xem danh sách thread bằng jstack hoặc Thread.getAllStackTraces().

~~~flow
title: Process vs thread in Linux OS
PA((Process A, PID 100))
TA1[Thread A1]
TA2[Thread A2]
PB((Process B, PID 200))
PA -> TA1
PA -> TA2
TA1 <-> TA2: share heap
PA <-> PB: via socket or pipe
~~~

~~~java
public class ProcessThread {
    public static void main(String[] args) throws Exception {
        // create a new thread sharing the same heap as the main thread
        Thread threadCon = new Thread(() -> {
            System.out.println("Thread con ID: " + Thread.currentThread().getId());
        });
        threadCon.start(); // start the child thread
        threadCon.join(); // wait for the child thread to finish
        System.out.println("Thread chính ID: " + Thread.currentThread().getId());
        System.out.println("Có CPU: " + Runtime.getRuntime().availableProcessors());
    }
}
~~~

### Lỗi người mới hay mắc
1. **Ngỡ rằng mỗi yêu cầu HTTP tạo một process mới.** Triệu chứng: ứng dụng chậm, tốn hàng trăm MB RAM cho mỗi yêu cầu. Vì sao: tạo process tốn tài nguyên nhiều hơn thread. Sửa: dùng thread pool, xử lý nhiều yêu cầu trên cùng một process JVM.
2. **Chia sẻ biến giữa nhiều thread không đồng bộ.** Triệu chứng: kết quả tính toán sai, lỗi khó tái tạo. Vì sao: các thread cùng process chia sẻ heap, có thể ghi đè lên nhau (race condition). Sửa: dùng synchronized hoặc ReentrantLock để bảo vệ dữ liệu chia sẻ.
3. **Ngỡ rằng process và thread là cùng một khái niệm.** Triệu chứng: cấu hình sai giới hạn thread/process trên Linux (ulimit). Vì sao: Linux quản lý PID (process) và TID (thread) khác nhau. Sửa: phân biệt rõ, theo dõi từng mức phù hợp.

### Ví dụ đời thực
Một ứng dụng Spring Boot là một process JVM, có heap 2 GB chia sẻ cho tất cả thread. Thread pool Tomcat với 200 thread xử lý 200 yêu cầu đồng thời, tất cả cùng đọc dữ liệu từ heap. Nếu tạo một process mới cho mỗi yêu cầu, mỗi process tốn riêng bộ nhớ JVM, ứng dụng sẽ chậm và hết RAM rất nhanh.

### Trả lời mẫu khi phỏng vấn
"Process là đơn vị chạy độc lập của hệ điều hành, mỗi process có bộ nhớ riêng và chuyển đổi giữa các process tốn nhiều tài nguyên. Thread là đơn vị nhỏ hơn, sống trong process, các thread cùng process chia sẻ bộ nhớ heap nên tạo và chuyển đổi nhanh hơn. Một ứng dụng Java là một process JVM, bên trong có nhiều thread như luồng chính, luồng dọn rác GC và các luồng xử lý yêu cầu từ thread pool. Thread nhẹ nhưng không miễn phí: quá nhiều thread gây chuyển ngữ cảnh cao, và Java 21 giới thiệu luồng ảo (virtual thread) để xử lý hàng triệu luồng nhẹ trên ít luồng hệ thống (xem câu hỏi osnet-021)."

> Senior tip: Thread chia sẻ bộ nhớ nên tận dụng nhanh, nhưng cũng dễ gây race condition nếu không đồng bộ; và quá nhiều thread kernel làm tăng chuyển ngữ cảnh (câu hỏi osnet-022) và làm giảm p99. Luồng ảo trong Java 21 đưa nhiều luồng ảo lên ít luồng hệ thống (carrier thread), giúp ứng dụng IO-bound (nhiều tác vụ đọc/ghi mạng, đĩa) xử lý hàng triệu kết nối mà không làm quá tải hệ điều hành.`,
    follow: [
      'Process có PID riêng, thread thì được gọi là gì, và Linux lập lịch chúng như thế nào?',
      'Tại sao tạo thread nhanh hơn tạo process nhiều lần?',
      'Một ứng dụng Java là mấy process và mấy thread, bạn đếm và theo dõi chúng bằng công cụ nào?'
    ],
    tags: ['process', 'thread', 'PID', 'heap', 'stack', 'IPC', 'Java 21'],
    seen: [{ company: 'Rakuten', year: 2022, round: 'technical', url: 'https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-9#post-23825116' }]
  },
  {
    id: 'osnet-040',
    topic: 'osnet',
    level: 'mid',
    q: 'Một service Java gọi API khác. Phân biệt connect timeout và read timeout: mỗi loại chặn ở giai đoạn nào, thiếu thì hỏng ra sao, và tại sao service nên đặt cả hai thay vì chỉ một?',
    a: `**Tóm tắt:** Connect timeout là thời gian chờ thiết lập kết nối TCP (đến khi nhận được SYN-ACK); read timeout là thời gian chờ nhận trả lời sau đã gửi yêu cầu. Thiếu connect timeout thì yêu cầu treo trước khi gửi gì đi; thiếu read timeout thì thread kẹt chờ trả lời mãi. Nên đặt cả hai để yêu cầu không bị treo vô hạn ở bất kỳ giai đoạn nào.

### Hiểu nhanh
Gọi điện thoại: connect timeout là đợi chuông và người kia nhấc máy; read timeout là đợi người kia trả lời sau khi bạn đã nói xong. Nếu chỉ đặt một loại, cuộc gọi vẫn có thể treo ở giai đoạn còn lại. Ý tưởng "chỉ cần đặt một timeout cho toàn bộ cuộc gọi" không còn đúng vì kết nối nhanh mà máy chủ xử lý chậm (hoặc ngược lại) cần giới hạn khác nhau.

### Cơ chế từng bước
Bước 1 – Connect timeout: ứng dụng gọi connect(), gửi gói SYN, chờ SYN-ACK từ server. Nếu không nhận được trong khoảng connect timeout (ví dụ 3 giây), Java ném SocketTimeoutException và ngắt kết nối. Điều này bắt được server chết, IP sai hoặc tường lửa từ chối.
Bước 2 – Read timeout: sau khi kết nối và gửi yêu cầu (ví dụ GET /api), ứng dụng đọc phản hồi. Nếu không có dữ liệu đến trong khoảng read timeout (ví dụ 5 giây), Java ném SocketTimeoutException. Điều này bắt được server nhận yêu cầu nhưng xử lý quá chậm hoặc ngừng phản hồi.
Bước 3 – Cấu hình Java: Socket.connect(addr, connectTimeout) cho connect timeout; socket.setSoTimeout(readTimeout) cho read timeout. HttpClient có connectTimeout và timeout riêng biệt.

~~~seq
title: Connect timeout and read timeout
actors: App | Network | API server
App -> Network: SYN open connection
Network --> App: SYN-ACK (within connect timeout)
App -> Network: GET /api
Network --> App: 200 OK (within read timeout)
~~~

~~~java
import java.net.Socket;

public class Timeouts {
    public static void main(String[] args) throws Exception {
        Socket socket = new Socket();
        socket.connect(new java.net.InetSocketAddress("api.example.com", 443), 3000); // connect timeout 3 giây
        socket.setSoTimeout(5000); // read timeout 5 giây khi đọc phản hồi
        // ... gửi yêu cầu và nhận dữ liệu ...
        socket.close(); // đóng kết nối khi xong
    }
}
~~~

### Lỗi người mới hay mắc
1. **Không đặt connect timeout, dùng mặc định của hệ thống.** Triệu chứng: API bị treo 1–2 phút khi mạng yếu, toàn bộ thread pool treo theo. Vì sao: hệ thống mặc định chờ rất lâu cho SYN. Sửa: đặt connect timeout rõ ràng, thường là 1–3 giây cho API đồng bộ.
2. **Chỉ đặt connect timeout, quên read timeout.** Triệu chứng: server nhận yêu cầu nhưng không trả lời, thread kẹt mãi, pool cạn dần. Vì sao: connect timeout chỉ kiểm soát bước bắt tay, không kiểm soát đọc phản hồi. Sửa: luôn đặt setSoTimeout cho việc đọc dữ liệu.
3. **Dùng cùng giá trị cho cả hai timeout.** Triệu chứng: kết nối mạng chậm thì bị cắt ngay, hoặc server xử lý chậm nhưng timeout quá ngắn cắt yêu cầu hợp lệ. Vì sao: kết nối và xử lý phản hồi có tốc độ khác nhau. Sửa: đặt connect timeout ngắn, read timeout dựa trên SLO của API (ví dụ connect 2 giây, read 5 giây).

### Ví dụ đời thực
Service gọi API thanh toán: connect timeout 2 giây, read timeout 5 giây. Lúc mạng yếu, kết nối bị chặn nhanh sau 2 giây thay vì chờ 2 phút; lúc server xử lý chậm, đọc phản hồi dừng sau 5 giây. Tổng thời gian dưới 7 giây thay vì để yêu cầu treo vô hạn.

### Trả lời mẫu khi phỏng vấn
"Connect timeout là thời gian chờ thiết lập kết nối TCP, đến khi nhận SYN-ACK; thiếu nó thì yêu cầu treo trước khi gửi gì. Read timeout là thời gian chờ nhận phản hồi sau đã gửi yêu cầu; thiếu nó thì thread kẹt chờ trả lời mãi. Tôi đặt cả hai: connect timeout ngắn (khoảng 1–3 giây) để fail nhanh khi mạng yếu, và read timeout dựa trên SLO của API (ví dụ 5 giây). Ví dụ gọi API thanh toán, connect timeout 2 giây, read timeout 5 giây, tổng thời gian dưới 7 giây thay vì treo vô hạn."

> Senior tip: Timeout chỉ khống chế kết nối TCP. Nếu dùng connection pool, còn cần pool acquire timeout để yêu cầu không xếp hàng vô hạn khi pool cạn (xem câu hỏi osnet-008, mức senior). Với cơ sở dữ liệu, read timeout ở client không hủy truy vấn đang chạy ở server, nên cần thêm statement/query timeout ở phía JDBC.`,
    follow: [
      'Connect timeout chờ điều gì, read timeout chờ điều gì, hai loại này tính riêng hay chung?',
      'Nếu không đặt connect timeout, hệ thống mặc định chờ bao lâu và điều đó nguy hiểm như thế nào đối với API?',
      'Dùng connection pool (HikariCP) thêm loại timeout thứ ba là gì, và tại sao timeout ở client không hủy truy vấn đang chạy trên cơ sở dữ liệu?'
    ],
    tags: ['connect timeout', 'read timeout', 'Socket', 'HttpClient', 'timeout', 'SYN', 'ACK']
  },
  {
    id: 'osnet-041',
    topic: 'osnet',
    level: 'senior',
    q: 'Gửi dữ liệu lớn qua socket: buffer size (SO_SNDBUF/SO_RCVBUF, tcp window, autotuning), MSS/MTU và phân mảnh, vì sao kích thước buffer ứng dụng (Java byte[] 8KB so với 64KB, BufferedOutputStream) ảnh hưởng throughput, bandwidth-delay product, khi nào UDP với datagram lớn hơn MTU bị phân mảnh hay bị mất, ví dụ đo (iperf, ss -tm, Recv-Q/Send-Q), cách chỉnh trong Java (Socket.setReceiveBufferSize, Netty ChannelOption) và pitfall (chỉnh sai làm tốn RAM theo số kết nối).',
    a: `**Tóm tắt:** Khi gửi dữ liệu lớn qua socket TCP, throughput bị giới hạn bởi cửa sổ trượt (window) ≈ BDP = băng thông × RTT, và buffer của kernel ({{SO_SNDBUF}}/{{SO_RCVBUF}} kèm autotuning) chỉ giúp nếu lớn hơn BDP. MSS/MTU quyết định gói TCP có được phân mảnh; UDP thì không phân mảnh nên datagram lớn hơn MTU bị drop im lặng. Với Java, byte[] 8KB và BufferedOutputStream 64KB chỉ ảnh hưởng throughput khi buffer nhỏ hơn BDP; Socket.setReceiveBufferSize và Netty {{ChannelOption}} điều chỉnh buffer kernel.

### Hiểu nhanh
- **Socket** là cổng kết nối để process nói chuyện với mạng; gọi write/read trên socket để truyền dữ liệu.
- **Buffer** là vùng nhớ tạm để gom dữ liệu trước khi đưa vào socket (kernel) hoặc user code.
- **Window** là chỉ số cho phép gửi; TCP không gửi mới khi số byte đang bay chưa vượt window.
- **Autotuning** là Linux tự tăng {{net.ipv4.tcp_wmem}}/{{net.ipv4.tcp_rmem}} theo tốc độ thực tế của đường truyền.
- **MTU** là kích thước tối đa frame/packet trên một link; **MSS** = MTU − 40 (header IP/TCP), thường 1460 với MTU 1500.
- **Phân mảnh TCP** chia gói lớn thành nhiều gói ≤ MSS; UDP thì không phân mảnh.
- **Datagram** là một gói UDP độc lập; datagram lớn hơn MTU UDP bị drop (DF/PMTUD chặn).

### Thu thuật ngữ
- **SO_SNDBUF / SO_RCVBUF**: giới hạn bộ nhớ kernel cho socket gửi / nhận.
- **BDP**: băng thông × RTT — số byte tối đa có thể nằm trên đường truyền.

### Cơ chế: buffer, window, autotuning
Các bước:
1. write lớn → dữ liệu vào socket → kernel đưa send buffer (giới hạn {{SO_SNDBUF}}).
2. Kernel đẩy gói theo window; chặn khi byte chưa vượt window.
3. Window bị giới hạn bởi min(SO_SNDBUF/SO_RCVBUF, BDP, cwnd).
4. Peer nhận vào receive buffer (giới hạn {{SO_RCVBUF}}) rồi đọc; ACK cho gửi thêm.
5. Autotuning: nếu đường truyền tốt, kernel tăng {{net.ipv4.tcp_wmem}}/{{net.ipv4.tcp_rmem}} đến ~BDP.

Vì sao cần: buffer/window nhỏ hơn BDP thì throughput ≈ window / RTT thấp.

~~~seq
title: Gửi dữ liệu lớn qua TCP socket
actors: Client | Kernel | Peer
Client -> Kernel: write lớn vào socket
Kernel -> Kernel: đẩy vào send buffer
Kernel -> Peer: gửi theo MSS
Peer --> Kernel: ACK cumulated
Kernel -> Kernel: tăng gói theo window
~~~

### MSS/MTU và phân mảnh
MTU 1500, header IP/TCP 40 nên MSS = 1460. Gói lớn hơn MSS bị TCP phân mảnh, cần ACK cumulated. UDP không phân mảnh: datagram lớn hơn MTU bị drop im lặng (DF/PMTUD chặn).

### Kích thước buffer ứng dụng (Java)
- byte[] 8KB: buffer ứng dụng nhỏ, chỉ giữ 8KB trước khi block.
- BufferedOutputStream 64KB: buffer lớn hơn, cho phép user code đẩy nhiều data trước khi block.
- Với đường RTT cao (BDP lớn), buffer ứng dụng 8KB không gây throughput; tăng socket buffer và autotuning.

### Cách chỉnh trong Java
- Socket: gọi {{Socket.setReceiveBufferSize}} và {{Socket.setSendBufferSize}} với kích thước byte; đây là buffer của kernel.
- Netty: đặt qua {{ChannelOption}} (SO_RCVBUF/SO_SNDBUF) trong channel config; thường không cần vì Netty theo TCP autotuning.
- OS: tăng {{net.ipv4.tcp_rmem}}/{{net.ipv4.tcp_wmem}} max; để autotuning tự động thì không chặn max quá thấp.

~~~java
Socket socket = new Socket();
socket.setReceiveBufferSize(1024 * 1024);
socket.setSendBufferSize(512 * 1024);
~~~

### Ví dụ đo
iperf3 giữa hai máy RTT 150 ms, băng thông 1 Gbps: BDP ≈ 18.75 MB; default buffer 128 KB → throughput ≈ 7 Mbps; tăng {{net.ipv4.tcp_rmem}}/{{net.ipv4.tcp_wmem}} max lên 16 MB → throughput ≈ min(0.86 Gbps, 1 Gbps).

### Ví dụ đời thực
Service Singapore → Frankfurt (RTT ~160 ms), băng thông VPN 500 Mbps; một kết nối chỉ đạt ~4 Mbps; sau nâng buffer/window scaling throughput lên ~300 Mbps.

### Lỗi hay gặp / pitfall
- Đặt SO_SNDBUF/SO_RCVBUF quá lớn (16 MB) cho mỗi socket → tốn 16 GB RAM.
- UDP datagram lớn hơn MTU mất im lặng: không thấy exception, chỉ thiếu data.
- byte[] lớn chỉ dư bộ; không thay thế buffer kernel.

| Chọn | Khi nào |
|---|---|
| Autotuning (mặc định) | Đường truyền biến, RTT thấp/variable |
| Chặn buffer bằng sysctl | Nhiều kết nối, muốn kiểm soát RAM |

### Trả lời mẫu khi phỏng vấn
Throughput một kết nối TCP bị giới hạn bởi cửa sổ trượt, vốn gần bằng BDP, tức băng thông nhân RTT. Buffer của kernel qua SO_SNDBUF và SO_RCVBUF kèm autotuning chỉ giúp nếu lớn hơn BDP. MSS/MTU quyết định gói TCP có được phân mảnh; UDP thì không phân mảnh nên datagram lớn hơn MTU bị drop im lặng, không có exception. Trong Java byte[] 8KB và BufferedOutputStream 64KB chỉ là buffer ứng dụng, chúng không thay thế được buffer kernel; Socket.setReceiveBufferSize và Netty ChannelOption mới là cách điều chỉnh buffer kernel. Đặt buffer quá lớn trên nhiều kết nối sẽ tốn RAM, nên phải tính BDP cho đường thực tế rồi đặt vừa đủ. Ví dụ Singapore đến Frankfurt với RTT 160 ms thì BDP rất lớn, buffer 64 KB không đủ để đạt throughput. Tôi kiểm tra bằng iperf3, ss -tm và tcpdump trước khi chỉnh cấu hình.

> Senior tip: Đừng đoán buffer theo cảm giác: hãy đọc BDP = băng thông × RTT, đặt buffer/window vừa đủ, và nhớ buffer quá lớn trên nhiều kết nối tốn RAM dù throughput có vẻ cao.`,
    follow: [
      'Autotuning hoạt động thế nào, và khi nào không nên để autotuning tự điều chỉnh?',
      'UDP datagram lớn hơn MTU bị xử lý thế nào, và làm sao phát hiện mất dữ liệu?',
      'Vì sao byte[] 8KB trong Java lại không đủ để tăng throughput qua đường RTT cao?'
    ],
    tags: ['buffer size', 'SO_SNDBUF', 'SO_RCVBUF', 'autotuning', 'MSS', 'MTU', 'UDP', 'fragmentation', 'Socket.setReceiveBufferSize', 'Netty', 'bandwidth-delay product'],
    seen: [{ company: 'Axon', year: 2025, round: 'technical', url: 'https://viblo.asia/p/4-vong-phong-van-tai-axon-ap-luc-bat-ngo-va-nhung-bai-hoc-khong-sach-vo-nao-day-m2vJPzooVeK' }]
  },
  {
    id: 'osnet-042',
    topic: 'osnet',
    level: 'mid',
    q: 'Mutex, semaphore và spinlock khác nhau thế nào ở tầng hệ điều hành? Khi viết Java, {{synchronized}}, {{ReentrantLock}} và {{Semaphore}} tương ứng với cái nào, và khi nào spin thay vì ngủ lại có lợi?',
    a: `**Tóm tắt:** Mutex là khoá chỉ một thread giữ, thread khác phải ngủ chờ; semaphore là bộ đếm cho phép tối đa N thread cùng vào; spinlock là khoá mà thread chờ bằng cách quay vòng kiểm tra (không ngủ), chỉ có lợi khi vùng găng cực ngắn và có nhiều CPU. Trong Java, {{synchronized}} và {{ReentrantLock}} là mutex (có spin ngắn trước khi park), {{java.util.concurrent.Semaphore}} là semaphore đếm.

### Ba loại khoá ở tầng OS
| | Mutex | Semaphore | Spinlock |
|---|---|---|---|
| Số thread được vào | 1 | N (bộ đếm) | 1 |
| Thread chờ làm gì | ngủ (kernel đưa ra khỏi CPU) | ngủ | quay vòng trên CPU |
| Chủ sở hữu | thread khoá phải là thread mở | không có chủ, ai cũng release được | 1 thread |
| Chi phí chờ | 2 lần context switch (~vài µs) | như mutex | đốt CPU suốt thời gian chờ |
| Dùng khi | vùng găng bất kỳ | giới hạn tài nguyên (pool, rate) | vùng găng rất ngắn, trong kernel, đa lõi |

**Vì sao spinlock tồn tại:** ngủ rồi được đánh thức tốn 2 lần context switch và cache bị nguội. Nếu vùng găng chỉ mất vài trăm nano giây, quay chờ rẻ hơn ngủ. Nhưng trên máy 1 CPU, spin là vô nghĩa: thread giữ khoá không thể chạy để nhả khoá trong lúc thread khác đang chiếm CPU quay vòng.

### Linux làm thế nào: futex
Linux hiện thực mutex bằng **futex** (fast userspace mutex): trường hợp không tranh chấp chỉ là một lệnh atomic compare-and-swap ở user space, **không gọi syscall**. Chỉ khi tranh chấp thật mới gọi {{futex(FUTEX_WAIT)}} để ngủ. Nhờ vậy khoá không tranh chấp gần như miễn phí.

### Ánh xạ sang Java
- {{synchronized}}: monitor của JVM. HotSpot thử CAS, rồi spin thích ứng (adaptive spinning) một lúc, cuối cùng mới park thread (dùng futex trên Linux). Từ JDK 15 biased locking bị tắt mặc định (JEP 374) và bị gỡ ở các bản sau.
- {{ReentrantLock}}: dựa trên AQS, CAS ở user space, tranh chấp thì {{LockSupport.park}}. Có thêm tryLock có timeout, fair mode, nhiều Condition.
- {{Semaphore(n)}}: semaphore đếm, dùng để giới hạn số request đồng thời tới downstream.
- Spin thuần trong Java: vòng {{while (!flag.compareAndSet(false, true)) Thread.onSpinWait();}}; {{onSpinWait()}} (JDK 9) phát lệnh PAUSE trên x86 để giảm tiêu thụ và nhường cho hyper-thread.

~~~java
// Giới hạn tối đa 20 lời gọi đồng thời tới API đối tác
private final Semaphore permits = new Semaphore(20);

public Response call(Request r) throws InterruptedException {
    if (!permits.tryAcquire(200, TimeUnit.MILLISECONDS)) {
        throw new TooBusyException(); // fail nhanh thay vì xếp hàng vô hạn
    }
    try {
        return client.send(r);
    } finally {
        permits.release(); // luôn trả permit, kể cả khi lỗi
    }
}
~~~

### Pitfall hay gặp
- Quên {{release()}} trong finally: permit rò rỉ dần, tới lúc hết permit thì mọi request treo.
- Semaphore không có chủ: thread A acquire, thread B release vẫn hợp lệ, nên lỗi đếm sai không bị phát hiện.
- Tự viết spinlock trong code nghiệp vụ: khi vùng găng có I/O, các thread chờ đốt 100% CPU. Hầu như luôn nên dùng lock chuẩn.
- Virtual thread (Java 21): giữ {{synchronized}} trong lúc chặn I/O sẽ pin carrier thread; JDK 24 (JEP 491) đã bỏ hạn chế này, với Java 21 thì ưu tiên {{ReentrantLock}}.

### Ví dụ đời thực
API đối tác chỉ chịu 30 kết nối đồng thời. Service Java gọi qua pool 200 thread, giờ cao điểm đối tác trả 429 và timeout, p99 lên 8 giây. Điều tra: 200 thread cùng gọi một lúc. Xử lý: bọc lời gọi bằng {{Semaphore(25)}} với tryAcquire 300 ms, request vượt thì trả lỗi tạm thời cho client retry. Kết quả: 429 giảm từ 12% xuống 0,3%, p99 còn 900 ms.

### Trả lời mẫu khi phỏng vấn
"Mutex cho đúng một thread vào vùng găng, thread khác ngủ chờ; semaphore là bộ đếm cho phép N thread, hợp để giới hạn tài nguyên như số kết nối tới một API; spinlock thì thread chờ quay vòng trên CPU thay vì ngủ, chỉ đáng dùng khi vùng găng cực ngắn và máy nhiều lõi, vì ngủ rồi thức dậy tốn hai lần context switch. Trên Linux, mutex được làm bằng futex nên lúc không tranh chấp chỉ là một lệnh CAS ở user space. Trong Java, synchronized và ReentrantLock đều là mutex, JVM spin thích ứng một chút trước khi park thread; Semaphore là semaphore đếm. Ở dự án trước tôi dùng Semaphore 25 permit để không vượt giới hạn 30 kết nối của đối tác, luôn release trong finally và dùng tryAcquire có timeout để fail nhanh thay vì treo thread."

> Senior tip: Khi thấy CPU 100% mà throughput thấp, kiểm tra thread dump xem có vòng spin tự viết hay không; còn khi thấy nhiều thread BLOCKED/WAITING trên cùng một lock, vấn đề là vùng găng quá dài chứ không phải loại khoá.`,
    follow: [
      'Fair lock và non-fair lock khác nhau thế nào, vì sao mặc định là non-fair?',
      'Binary semaphore khác mutex ở điểm nào ngoài số permit?',
      'Vì sao synchronized gây pin carrier thread với virtual thread ở Java 21?'
    ],
    tags: ['mutex', 'semaphore', 'spinlock', 'futex', 'synchronized', 'ReentrantLock', 'onSpinWait']
  },
  {
    id: 'osnet-043',
    topic: 'osnet',
    level: 'mid',
    q: 'Các cơ chế giao tiếp giữa các process (IPC) trên Linux gồm những gì: pipe, signal, shared memory, message queue, socket? Mỗi loại hợp với tình huống nào, và một ứng dụng Java thường dùng loại nào?',
    a: `**Tóm tắt:** Process có không gian bộ nhớ riêng nên muốn trao đổi dữ liệu phải nhờ kernel: pipe (luồng byte một chiều giữa process cha con), signal (thông báo ngắn, không mang dữ liệu), shared memory (nhanh nhất vì không copy, nhưng phải tự đồng bộ), message queue (gửi theo từng message), và socket (Unix domain socket trong cùng máy, TCP/UDP qua mạng). Java backend chủ yếu dùng socket; shared memory xuất hiện qua {{mmap}}/{{MappedByteBuffer}}.

### Vì sao cần IPC
Mỗi process có virtual memory riêng: địa chỉ 0x7f00 của process A không phải ô nhớ đó của process B. Thread trong cùng process dùng chung heap nên trao đổi trực tiếp; process thì phải đi qua kernel hoặc vùng nhớ được map chung.

### So sánh các cơ chế
| Cơ chế | Hướng | Copy dữ liệu | Phạm vi | Ví dụ |
|---|---|---|---|---|
| Pipe / FIFO | 1 chiều, luồng byte | 2 lần (user → kernel → user) | cùng máy | shell nối {{ps aux}} sang {{grep java}} |
| Signal | thông báo, không dữ liệu | không | cùng máy | {{kill -TERM}}, {{kill -3}} lấy thread dump |
| Shared memory | 2 chiều | 0 (cùng trang nhớ) | cùng máy | Chronicle Queue, PostgreSQL shared_buffers |
| Message queue (POSIX) | theo message | 2 lần | cùng máy | ít gặp trong Java |
| Unix domain socket | 2 chiều | 2 lần, không qua TCP stack | cùng máy | Docker daemon {{/var/run/docker.sock}}, PostgreSQL local |
| TCP/UDP socket | 2 chiều | 2 lần + TCP stack | qua mạng | HTTP, gRPC, JDBC |

### Java dùng ra sao
- **Socket TCP**: mọi lời gọi HTTP/JDBC/Kafka. Đây là IPC phổ biến nhất của backend.
- **Unix domain socket**: từ JDK 16 có {{UnixDomainSocketAddress}} (JEP 380) cho {{SocketChannel}}; nhanh hơn TCP loopback vì bỏ qua TCP/IP stack, hợp cho sidecar cùng Pod.
- **Shared memory**: {{FileChannel.map()}} trả về {{MappedByteBuffer}}; hai process map cùng file sẽ thấy cùng trang nhớ. Thư viện log/queue độ trễ thấp dùng cách này.
- **Pipe**: {{ProcessBuilder}} nối stdin/stdout của process con bằng pipe.
- **Signal**: JVM bắt SIGTERM để chạy shutdown hook, SIGQUIT (kill -3) để in thread dump.

~~~java
// Process con: đọc stdout qua pipe
Process p = new ProcessBuilder("ls", "-l").redirectErrorStream(true).start();
try (var r = new BufferedReader(new InputStreamReader(p.getInputStream()))) {
    r.lines().forEach(System.out::println);
}
// Phải đọc hết output: pipe buffer (64 KB trên Linux) đầy thì process con bị chặn
int code = p.waitFor();
~~~

### Pitfall
- Không đọc stdout/stderr của process con: pipe buffer đầy, process con treo, {{waitFor()}} treo theo.
- Shared memory không có đồng bộ: hai process ghi cùng lúc gây hỏng dữ liệu, phải dùng atomic/CAS hoặc khoá.
- Coi socket loopback là miễn phí: vẫn qua toàn bộ TCP stack, mỗi gói vài µs.

### Ví dụ đời thực
Service Java gọi một tool convert PDF qua {{ProcessBuilder}}. File lớn thì request treo vô hạn, thread pool cạn sau 30 phút. Thread dump cho thấy thread kẹt ở {{waitFor()}}. Nguyên nhân: tool ghi log nhiều ra stderr, không ai đọc, pipe đầy 64 KB. Sửa: {{redirectErrorStream(true)}} và đọc output trong thread riêng, thêm {{waitFor(60, SECONDS)}} rồi {{destroyForcibly()}}. Hết treo, có timeout rõ ràng.

### Trả lời mẫu khi phỏng vấn
"Vì mỗi process có vùng nhớ riêng nên muốn trao đổi dữ liệu phải qua kernel. Có pipe là luồng byte một chiều, thường giữa process cha và con; signal chỉ là thông báo như SIGTERM hay kill -3 để lấy thread dump; shared memory nhanh nhất vì hai process map cùng trang nhớ, không phải copy, nhưng phải tự đồng bộ; message queue gửi theo từng message; và socket, gồm Unix domain socket trong cùng máy và TCP qua mạng. Với backend Java, gần như mọi giao tiếp là TCP socket: HTTP, JDBC, Kafka. Trong cùng máy, ví dụ sidecar, Unix domain socket nhanh hơn vì bỏ qua TCP stack, Java 16 đã hỗ trợ. Một lỗi tôi từng gặp là gọi process con mà không đọc stderr, pipe đầy 64 KB làm process con treo và waitFor treo theo."

> Senior tip: Khi gọi process ngoài từ Java, luôn đọc hết stdout/stderr, đặt timeout cho waitFor và giới hạn số process song song; mỗi process con là một fork tốn RAM và fd.`,
    follow: [
      'Unix domain socket nhanh hơn TCP loopback bao nhiêu và vì sao?',
      'Hai process map cùng một file thì đồng bộ ghi thế nào?',
      'Vì sao Docker CLI nói chuyện với daemon qua /var/run/docker.sock và rủi ro bảo mật của nó?'
    ],
    tags: ['IPC', 'pipe', 'signal', 'shared memory', 'Unix domain socket', 'ProcessBuilder', 'MappedByteBuffer'],
    seen: [{ company: 'Rakuten', year: 2022, round: 'technical', url: 'https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-9#post-23825116' }]
  },
  {
    id: 'osnet-044',
    topic: 'osnet',
    level: 'senior',
    q: 'Linux lập lịch thread thế nào (CFS, time slice, nice)? Vì sao {{Thread.setPriority()}} trong Java gần như không có tác dụng trên Linux, và khi service có cả tác vụ nền nặng lẫn API cần latency thấp thì bạn tách ưu tiên bằng cách nào?',
    a: `**Tóm tắt:** Linux dùng bộ lập lịch CFS (từ kernel 6.6 là EEVDF, cùng ý tưởng chia công bằng): mỗi thread là một task, được chia CPU theo trọng số từ giá trị nice. Thread Java là thread kernel 1:1, nhưng HotSpot mặc định bỏ qua {{setPriority}} trên Linux (cờ {{ThreadPriorityPolicy}}), nên đổi priority không đổi gì. Muốn API không bị tác vụ nền cướp CPU, hãy tách bằng giới hạn đồng thời (pool riêng, bulkhead), tách process/Pod, hoặc cgroup CPU, không dựa vào priority.

### CFS hoạt động thế nào
- Mỗi task có **vruntime**: thời gian CPU đã dùng, quy đổi theo trọng số. CFS luôn chọn task có vruntime nhỏ nhất (cây đỏ đen), nên task chạy ít được ưu tiên.
- **nice** từ -20 (ưu tiên cao) đến 19. Mỗi bậc nice chênh khoảng 10% CPU khi tranh chấp; nice 0 so với nice 19 chênh khoảng 68 lần trọng số.
- Không có time slice cố định: chu kỳ lập lịch mục tiêu (vài ms) chia cho số task đang chờ, có giới hạn tối thiểu để tránh switch quá dày.
- Khi CPU rảnh, mọi task đều chạy hết tốc độ: nice chỉ có tác dụng khi tranh chấp.

### Vì sao setPriority vô dụng
HotSpot trên Linux mặc định {{-XX:ThreadPriorityPolicy=0}}: priority Java không được ánh xạ sang nice. Giá trị 1 có thể bật ánh xạ nhưng cần quyền root để hạ nice (tăng ưu tiên), nên thực tế không ai dùng. Với virtual thread (Java 21), priority bị bỏ qua hoàn toàn.

### Tách ưu tiên trên thực tế
| Cách | Cơ chế | Khi nào |
|---|---|---|
| Thread pool riêng có giới hạn | tác vụ nền tối đa N thread | luôn nên làm |
| Bulkhead (Resilience4j) | giới hạn đồng thời theo loại việc | nhiều downstream |
| Tách worker sang Pod/Deployment riêng | cgroup CPU riêng, scale riêng | tác vụ nền nặng, kéo dài |
| {{nice -n 10 java ...}} cho process batch | CFS weight | cùng máy, không container |
| CPU request/limit trong K8s | cgroup cpu.weight / cpu.max | mặc định trên K8s |

~~~java
// Batch tối đa 2 thread; máy 8 lõi luôn còn 6 lõi cho API
ExecutorService batch = new ThreadPoolExecutor(2, 2, 0, TimeUnit.SECONDS,
        new ArrayBlockingQueue<>(100),            // hàng đợi có giới hạn
        new ThreadPoolExecutor.CallerRunsPolicy()); // quá tải thì chậm lại, không OOM
~~~

### Pitfall
- Dùng {{parallelStream()}} cho batch: chiếm ForkJoinPool.commonPool (số lõi - 1 thread), tranh CPU trực tiếp với API.
- Pool batch không giới hạn ({{newCachedThreadPool}}): 500 thread nền chia đều CPU với 50 thread API, CFS chia công bằng theo thread nên API chỉ còn khoảng 10% CPU.
- Trong container, JVM thấy số lõi theo cgroup ({{availableProcessors()}}). Đặt limit 1 CPU thì GC và JIT cũng tranh CPU với app.

### Ví dụ đời thực
Service đơn hàng chạy job tính báo cáo lúc 9h sáng bằng parallelStream trên Pod 4 vCPU. Trong 20 phút chạy job, p99 API từ 120 ms lên 1,8 giây. Điều tra: async-profiler thấy ForkJoinPool chiếm 75% CPU. Xử lý: chuyển job sang Deployment worker riêng (2 vCPU, chạy theo lịch), API Pod không còn tác vụ nền. Kết quả: p99 lúc 9h trở về 130 ms.

### Trả lời mẫu khi phỏng vấn
"Linux dùng CFS, giờ là EEVDF: mỗi thread là một task, scheduler theo dõi thời gian CPU đã dùng đã quy đổi theo trọng số và luôn chọn task dùng ít nhất. Trọng số đến từ nice, nhưng nice chỉ có tác dụng khi CPU tranh chấp. Thread Java là thread kernel một-một, nhưng HotSpot trên Linux mặc định không ánh xạ priority sang nice, nên setPriority gần như vô dụng; virtual thread thì bỏ qua hẳn. Vì vậy để bảo vệ API khỏi tác vụ nền, tôi giới hạn số thread nền bằng pool riêng có hàng đợi giới hạn, tránh parallelStream dùng chung commonPool, và nếu job nặng thì tách sang Pod riêng để có cgroup CPU riêng. Ở dự án trước, tách job báo cáo ra worker riêng đưa p99 giờ cao điểm từ 1,8 giây về 130 ms."

> Senior tip: CFS chia công bằng theo thread chứ không theo loại việc; số thread của mỗi pool chính là cách bạn "đặt ưu tiên" trong Java.`,
    follow: [
      'CPU throttling của cgroup khác với tranh chấp CPU giữa thread thế nào?',
      'Vì sao parallelStream trong web request là một anti-pattern?',
      'EEVDF trong kernel 6.6 thay đổi gì so với CFS?'
    ],
    tags: ['CFS', 'scheduler', 'nice', 'thread priority', 'bulkhead', 'ForkJoinPool', 'cgroup']
  },
  {
    id: 'osnet-045',
    topic: 'osnet',
    level: 'lead',
    q: '{{fork()}} và copy-on-write hoạt động thế nào? Vì sao Redis BGSAVE có thể làm RAM tăng gấp đôi và bị OOM kill, và vì sao gọi {{Runtime.exec}} từ một JVM heap 16 GB từng gây lỗi "Cannot allocate memory"?',
    a: `**Tóm tắt:** {{fork()}} tạo process con bằng cách copy bảng trang (page table) chứ không copy dữ liệu; hai process dùng chung trang nhớ ở chế độ chỉ đọc, chỉ khi một bên ghi thì kernel mới copy riêng trang đó (copy-on-write, COW). Vì vậy fork nhanh, nhưng nếu process cha ghi nhiều trong lúc con còn sống (Redis BGSAVE dưới tải ghi), số trang bị copy tăng dần, RAM có thể gần gấp đôi. Với JVM heap lớn, fork phải copy bảng trang lớn và có thể bị overcommit từ chối; JDK hiện đại dùng {{posix_spawn}}/vfork để tránh.

### Cơ chế từng bước
1. fork: kernel tạo process mới, copy page table, đánh dấu mọi trang của cả hai là read-only và tăng bộ đếm tham chiếu.
2. Một bên ghi vào trang → page fault → kernel cấp trang mới, copy 4 KB, cập nhật page table của bên ghi.
3. Trang không ai ghi thì vẫn dùng chung suốt đời process con.
4. Process con gọi {{exec()}} ngay thì toàn bộ không gian nhớ bị thay, COW gần như không tốn gì.

### Redis BGSAVE
Redis fork process con để ghi snapshot RDB ra đĩa trong khi process cha tiếp tục phục vụ ghi. Process con chỉ đọc. Mỗi key bị cập nhật trong lúc snapshot làm trang chứa nó bị copy.

| Dataset | Tải ghi | Thời gian BGSAVE | RAM phát sinh |
|---|---|---|---|
| 10 GB | thấp | 60 s | vài trăm MB |
| 10 GB | ghi rải đều khắp key | 60 s | có thể tới ~10 GB |

Transparent Huge Pages (THP) làm nặng thêm: một lần ghi 1 byte copy cả trang 2 MB thay vì 4 KB. Redis khuyến cáo tắt THP và để dư RAM (khuyến nghị phổ biến là maxmemory khoảng 50–70% RAM máy nếu dùng RDB/AOF rewrite).

### JVM và Runtime.exec
- Ngày trước JDK dùng fork rồi exec. Process 16 GB heap fork: page table vài chục MB phải copy, và với {{vm.overcommit_memory=2}} kernel tính như cần thêm 16 GB → "error=12, Cannot allocate memory".
- JDK trên Linux mặc định dùng {{posix_spawn}} (qua tiến trình trợ giúp jspawnhelper) từ JDK 13, có thể chọn bằng {{-Djdk.lang.Process.launchMechanism}}. Không còn copy bảng trang lớn.
- Vẫn nên hạn chế gọi process ngoài trong đường xử lý request.

~~~bash
# Xem COW đang tốn bao nhiêu khi Redis BGSAVE
redis-cli INFO persistence | grep -E 'rdb_bgsave_in_progress|rdb_last_cow_size'
cat /sys/kernel/mm/transparent_hugepage/enabled   # nên là [never] hoặc madvise
~~~

### Pitfall
- Đặt maxmemory Redis = 90% RAM máy rồi bật RDB: BGSAVE giờ cao điểm → OOM killer giết Redis.
- Container memory limit sát dataset: COW tính vào cgroup, Pod bị kill exit 137.
- Hiểu nhầm "fork copy toàn bộ RAM": sai, copy theo từng trang khi ghi.

### Ví dụ đời thực
Redis cache phiên đăng nhập 12 GB trên máy 16 GB, BGSAVE mỗi 15 phút. Lúc 20h tải ghi cao, Redis bị OOM kill, 80 nghìn phiên mất, người dùng bị đăng xuất. Điều tra: log kernel "Out of memory: Killed process (redis-server)", {{rdb_last_cow_size}} lần trước 3,9 GB, THP đang [always]. Xử lý: tắt THP, giảm maxmemory xuống 9 GB, chuyển snapshot sang replica thay vì master. Kết quả: COW đo được còn khoảng 600 MB, không tái diễn trong 6 tháng.

### Trả lời mẫu khi phỏng vấn
"fork không copy dữ liệu mà copy bảng trang, rồi đánh dấu mọi trang của cha và con là chỉ đọc. Bên nào ghi vào trang thì kernel mới copy riêng trang đó, gọi là copy-on-write, nên fork rất nhanh và nếu con exec ngay thì gần như không tốn RAM. Nhưng Redis BGSAVE fork ra process con để ghi snapshot trong khi cha vẫn nhận ghi; mỗi trang bị sửa trong lúc đó phải copy, ghi càng nhiều càng gần gấp đôi RAM, cộng thêm transparent huge pages thì mỗi lần copy là 2 MB. Vì vậy tôi luôn để dư RAM cho Redis có persistence, tắt THP và theo dõi rdb_last_cow_size. Với Java, fork từ JVM heap lớn từng gây lỗi Cannot allocate memory do overcommit; JDK mới dùng posix_spawn nên đỡ, nhưng tôi vẫn tránh gọi process ngoài trong luồng request."

> Senior tip: Khi đánh giá RAM cho bất kỳ hệ thống nào dùng fork để snapshot (Redis RDB/AOF rewrite, PostgreSQL không dùng nhưng nhiều tool backup có), hãy cộng thêm phần COW theo tốc độ ghi × thời gian snapshot, đừng chỉ nhìn dataset.`,
    follow: [
      'Vì sao chạy snapshot trên replica an toàn hơn trên master?',
      'vm.overcommit_memory 0, 1, 2 khác nhau thế nào?',
      'Transparent Huge Pages có lợi cho JVM heap không, và khi nào nên tắt?'
    ],
    tags: ['fork', 'copy-on-write', 'Redis', 'BGSAVE', 'THP', 'overcommit', 'posix_spawn', 'Runtime.exec']
  },
  {
    id: 'osnet-046',
    topic: 'osnet',
    level: 'mid',
    q: 'Mô hình OSI 7 tầng và TCP/IP 4 tầng tương ứng thế nào? Khi debug một request Java lỗi, bạn dùng mô hình này để khoanh vùng ra sao, và load balancer L4/L7, firewall, TLS nằm ở tầng nào?',
    a: `**Tóm tắt:** OSI có 7 tầng (Physical, Data Link, Network, Transport, Session, Presentation, Application), TCP/IP gộp lại thành 4 tầng (Link, Internet, Transport, Application). Giá trị thực tế của mô hình là khoanh vùng lỗi từ dưới lên: có đường mạng không (L3, ping/traceroute), mở được cổng không (L4, TCP connect), bắt tay TLS được không, rồi mới tới HTTP/ứng dụng (L7). Firewall truyền thống lọc ở L3/L4, load balancer L4 nhìn IP:port, L7 đọc HTTP; TLS thường được xếp ở giữa L4 và L7.

### Bảng tương ứng
| OSI | TCP/IP | Đơn vị | Ví dụ | Lỗi điển hình trong Java |
|---|---|---|---|---|
| 7 Application, 6 Presentation, 5 Session | Application | message | HTTP, gRPC, DNS, TLS | 4xx/5xx, SSLHandshakeException, UnknownHostException |
| 4 Transport | Transport | segment | TCP, UDP, port | Connection refused, connect timed out, reset |
| 3 Network | Internet | packet | IP, ICMP, routing | No route to host |
| 2 Data Link, 1 Physical | Link | frame/bit | Ethernet, ARP, MAC, cáp | thường không thấy trực tiếp |

### Khoanh vùng lỗi từ dưới lên
1. **DNS** (ứng dụng nhưng cần trước): {{dig api.partner.com}}. Lỗi → UnknownHostException.
2. **L3**: có route tới IP không? {{ping}} (ICMP có thể bị chặn), {{traceroute}}/{{mtr}}.
3. **L4**: cổng có mở không? {{nc -vz host 443}}. Refused = tới được máy nhưng không ai lắng nghe; timeout = gói bị firewall/security group nuốt.
4. **TLS**: {{openssl s_client -connect host:443 -servername host}} xem chứng chỉ, chuỗi CA, SNI.
5. **L7**: {{curl -v}} xem status, header; sau đó mới đọc log ứng dụng.

### Thiết bị nằm tầng nào
| Thiết bị | Tầng | Nhìn thấy gì |
|---|---|---|
| Switch | L2 | MAC |
| Router, Security Group, NACL | L3/L4 | IP, port, giao thức |
| NLB (AWS), kube-proxy | L4 | IP:port, không đọc HTTP |
| ALB, Nginx, API Gateway, Envoy | L7 | URL, header, cookie, có thể terminate TLS |
| WAF | L7 | nội dung request (SQL injection…) |

### Pitfall
- Kết luận "mạng lỗi" khi gặp HTTP 502: thường là L7 (upstream chết, timeout của LB), không phải L3.
- Ping không được nên tưởng máy chết: nhiều nơi chặn ICMP, phải thử TCP vào cổng thật.
- LB L4 với gRPC/HTTP2: một kết nối dài mang nhiều request nên tải dồn một Pod; cần LB L7.

### Ví dụ đời thực
Sau khi chuyển sang VPC mới, service Java gọi đối tác báo "connect timed out" 100%. Đội ứng dụng nghi code. Khoanh vùng: DNS trả đúng IP; {{nc -vz}} tới 443 timeout (không phải refused) → gói bị nuốt ở L3/L4. Kiểm tra: NAT Gateway mới có Elastic IP khác, đối tác chỉ whitelist IP cũ. Gửi IP mới cho đối tác thêm vào whitelist, 30 phút sau hết lỗi. Không dòng code nào phải sửa.

### Trả lời mẫu khi phỏng vấn
"OSI có bảy tầng, TCP/IP thực tế gộp thành bốn: Link, Internet là IP, Transport là TCP/UDP, và Application gồm HTTP, DNS, TLS. Tôi dùng nó chủ yếu để debug từ dưới lên. Trước tiên DNS có phân giải đúng không, rồi có route tới IP không, rồi TCP connect vào cổng được không — refused nghĩa là tới máy nhưng không ai nghe, timeout thường là firewall hay security group nuốt gói. Sau đó kiểm tra TLS bằng openssl s_client, cuối cùng mới xem HTTP status và log ứng dụng. Về thiết bị, security group và NLB làm ở L4 chỉ thấy IP và port, còn ALB, Nginx, API gateway là L7, đọc được URL và header nên routing theo path và cân bằng gRPC được. Lần gần nhất tôi xử lý timeout sau khi đổi VPC, nguyên nhân là IP NAT mới chưa được đối tác whitelist."

> Senior tip: Phân biệt "refused" và "timeout" là kỹ năng tiết kiệm nhiều giờ nhất: refused là có máy nhưng sai cổng/service chết, timeout là gói không tới hoặc không có phản hồi (firewall, route, whitelist).`,
    follow: [
      'Vì sao TLS khó xếp đúng vào một tầng OSI?',
      'NLB giữ nguyên IP nguồn còn ALB thì không; ảnh hưởng gì tới whitelist và log?',
      'Làm sao debug khi chỉ request lớn mới lỗi còn request nhỏ thì không (gợi ý MTU)?'
    ],
    tags: ['OSI', 'TCP/IP', 'L4', 'L7', 'load balancer', 'firewall', 'debug mạng', 'nc', 'traceroute']
  },
  {
    id: 'osnet-047',
    topic: 'osnet',
    level: 'mid',
    q: 'Giải thích địa chỉ IP, subnet mask và ký hiệu CIDR: {{10.0.1.0/24}} có bao nhiêu địa chỉ dùng được? Khi thiết kế VPC hoặc cấu hình Kubernetes, chọn dải IP sai gây ra sự cố gì?',
    a: `**Tóm tắt:** Địa chỉ IPv4 có 32 bit; {{/24}} nghĩa là 24 bit đầu là phần mạng, 8 bit còn lại cho host, tức 2^8 = 256 địa chỉ, trừ địa chỉ mạng và broadcast còn 254 (trên AWS mỗi subnet giữ 5 địa chỉ nên còn 251). Chọn dải IP sai gây chồng lấn (overlap): VPC không peer được, VPN về văn phòng không route được, hoặc Pod CIDR trùng mạng công ty khiến request đi nhầm đường. Dải nhỏ quá thì hết IP khi scale.

### Đọc CIDR
| CIDR | Mask | Số địa chỉ | Host dùng được |
|---|---|---|---|
| /16 | 255.255.0.0 | 65.536 | 65.534 |
| /20 | 255.255.240.0 | 4.096 | 4.094 |
| /24 | 255.255.255.0 | 256 | 254 |
| /28 | 255.255.255.240 | 16 | 14 |
| /32 | 255.255.255.255 | 1 | một host cụ thể (hay dùng trong whitelist) |

Công thức: số địa chỉ = 2^(32 - prefix). {{10.0.1.0/24}} gồm 10.0.1.0 đến 10.0.1.255; 10.0.1.0 là địa chỉ mạng, 10.0.1.255 là broadcast.

**Cách kiểm tra một IP có thuộc dải:** {{10.0.1.77}} thuộc {{10.0.1.0/24}} vì 24 bit đầu (10.0.1) trùng. {{10.0.2.5}} không thuộc.

### Dải private (RFC 1918)
- 10.0.0.0/8
- 172.16.0.0/12 (172.16 đến 172.31)
- 192.168.0.0/16
Docker mặc định dùng 172.17.0.0/16 cho bridge; nhiều mạng công ty cũng dùng 172.16–31 nên dễ đụng nhau.

### Sự cố thường gặp
| Sai lầm | Hậu quả |
|---|---|
| VPC dev và prod cùng 10.0.0.0/16 | không peering/Transit Gateway được, phải dựng lại VPC |
| Subnet /28 cho EKS node | hết IP sau vài chục Pod (AWS VPC CNI cấp IP VPC cho mỗi Pod) |
| Pod CIDR trùng dải VPN văn phòng | Pod gọi DB on-premise nhưng gói route vào trong cluster |
| Docker bridge 172.17 trùng mạng công ty | laptop dev không vào được server nội bộ khi bật Docker |
| Whitelist /24 thay vì /32 | mở cho 254 máy thay vì 1 |

### Ví dụ đời thực
Team dựng EKS với subnet private /24 cho mỗi AZ. Ba tháng sau, lúc scale lên 40 node trong đợt khuyến mãi, Pod mới kẹt Pending với lỗi "failed to assign an IP address to container". Điều tra: mỗi node m5.large giữ sẵn IP dự phòng (warm pool), 3 subnet /24 chỉ có khoảng 750 IP. Xử lý tạm: giảm WARM_IP_TARGET; dài hạn thêm secondary CIDR 100.64.0.0/16 cho Pod (custom networking). Kết quả: dư hơn 60 nghìn IP cho Pod, scale 120 node không lỗi.

### Trả lời mẫu khi phỏng vấn
"IPv4 có 32 bit, CIDR slash 24 nghĩa là 24 bit đầu là mạng, 8 bit còn lại cho host, nên có 256 địa chỉ, trừ địa chỉ mạng và broadcast còn 254; trên AWS mỗi subnet giữ thêm vài địa chỉ nên còn 251. Công thức chung là 2 mũ 32 trừ prefix. Khi thiết kế mạng, tôi chú ý hai điều: không chồng lấn và đủ chỗ để lớn. Chồng lấn giữa các VPC hay với mạng văn phòng làm peering và VPN không route được, sửa rất đắt vì phải dựng lại. Còn dải nhỏ thì Kubernetes trên AWS hết IP rất nhanh vì mỗi Pod lấy một IP của VPC. Tôi từng gặp Pod Pending vì ba subnet /24 hết IP khi scale lên 40 node, phải thêm secondary CIDR cho Pod."

> Senior tip: Lập bảng phân bổ dải IP cho toàn công ty (mỗi môi trường, mỗi region, VPN, Pod CIDR) trước khi tạo VPC đầu tiên; đổi CIDR về sau gần như luôn là dựng lại.`,
    follow: [
      '10.0.0.0/16 chia thành bao nhiêu subnet /20, và vì sao nên chia theo AZ?',
      'Vì sao AWS giữ 5 địa chỉ trong mỗi subnet?',
      'IPv6 giải quyết bài toán hết IP cho Pod như thế nào?'
    ],
    tags: ['IP', 'CIDR', 'subnet', 'RFC 1918', 'VPC', 'Kubernetes', 'Pod CIDR', 'overlap']
  },
  {
    id: 'osnet-048',
    topic: 'osnet',
    level: 'senior',
    q: 'Signal trên Linux là gì? Phân biệt SIGTERM, SIGKILL, SIGINT, SIGQUIT, và giải thích vì sao ứng dụng Java trong container đôi khi không shutdown gracefully (bị kill sau 30 giây) dù đã có shutdown hook.',
    a: `**Tóm tắt:** Signal là thông báo bất đồng bộ kernel gửi tới process. SIGTERM (15) và SIGINT (2) là yêu cầu dừng, process bắt được và dọn dẹp; SIGKILL (9) không bắt được, kernel giết ngay; SIGQUIT (3) với JVM là in thread dump. Java trong container không shutdown gracefully thường vì JVM không phải PID 1 nhận SIGTERM (chạy qua {{sh -c}} không exec), hoặc thời gian dọn dẹp vượt {{terminationGracePeriodSeconds}} (mặc định 30 giây) nên bị SIGKILL, exit code 137.

### Các signal hay gặp
| Signal | Số | Bắt được? | JVM làm gì | Gửi bởi |
|---|---|---|---|---|
| SIGTERM | 15 | có | chạy shutdown hook rồi thoát | {{kill PID}}, Kubernetes, systemd |
| SIGINT | 2 | có | như SIGTERM | Ctrl+C |
| SIGKILL | 9 | không | chết ngay, không hook | {{kill -9}}, OOM killer, K8s sau grace period |
| SIGQUIT | 3 | có | in thread dump ra stdout, KHÔNG thoát | {{kill -3}} |
| SIGHUP | 1 | có | mặc định thoát | đóng terminal |

Exit code khi chết do signal = 128 + số signal: 137 = SIGKILL, 143 = SIGTERM.

### Luồng dừng Pod trên Kubernetes
1. Pod bị đánh dấu Terminating, bị gỡ khỏi Endpoints (song song, có độ trễ).
2. Chạy preStop hook nếu có.
3. Gửi SIGTERM tới **PID 1** của container.
4. Chờ tới hết terminationGracePeriodSeconds (tính cả preStop), rồi SIGKILL.

### Vì sao hook không chạy
- **JVM không phải PID 1**: ENTRYPOINT dạng shell {{ENTRYPOINT java -jar app.jar}} chạy qua {{/bin/sh -c}}; sh là PID 1, không chuyển SIGTERM cho java → chờ 30 giây rồi SIGKILL. Sửa: dạng exec {{ENTRYPOINT ["java","-jar","app.jar"]}} hoặc script dùng {{exec java ...}}.
- **Dọn dẹp quá lâu**: consumer Kafka xử lý dở batch 45 giây, grace period 30 giây.
- **Request còn tới sau SIGTERM**: Endpoints chưa cập nhật kịp; cần preStop sleep vài giây.

~~~yaml
# Spring Boot 3: graceful shutdown + K8s cho đủ thời gian
server:
  shutdown: graceful                 # ngừng nhận request mới, chờ request đang chạy
spring:
  lifecycle:
    timeout-per-shutdown-phase: 20s  # tối đa 20s cho mỗi phase
# Deployment: terminationGracePeriodSeconds: 40
# preStop: exec: command: ["sleep", "5"]  # chờ LB gỡ Pod khỏi Endpoints
~~~

### Pitfall
- Dùng {{kill -9}} theo thói quen khi deploy thủ công: mất message đang xử lý, transaction dở.
- Shutdown hook gọi việc chặn lâu hoặc chờ một thread đang chờ hook: JVM treo khi thoát.
- {{System.exit()}} bên trong shutdown hook: deadlock.
- Nhầm SIGQUIT là lệnh dừng: kill -3 chỉ in thread dump.

### Ví dụ đời thực
Mỗi lần deploy, khoảng 0,5% request thanh toán lỗi 502 và vài message Kafka bị xử lý lại. Pod log không có dòng "Graceful shutdown". {{kubectl describe pod}} cho exit code 137. Dockerfile dùng {{ENTRYPOINT java $JAVA_OPTS -jar app.jar}} dạng shell. Sửa: script entrypoint dùng {{exec java}}, bật server.shutdown=graceful, thêm preStop sleep 5 giây, grace period 40 giây. Kết quả: exit code 143, lỗi lúc deploy về 0, không còn message xử lý lại do tắt đột ngột.

### Trả lời mẫu khi phỏng vấn
"Signal là thông báo bất đồng bộ mà kernel gửi cho process. SIGTERM và SIGINT là yêu cầu dừng lịch sự, JVM bắt được và chạy shutdown hook; SIGKILL thì không bắt được, process chết ngay; còn SIGQUIT với JVM là in thread dump chứ không dừng. Exit code 137 nghĩa là chết do SIGKILL, 143 là SIGTERM. Trên Kubernetes, khi xoá Pod, kubelet gửi SIGTERM cho PID 1, chờ grace period mặc định 30 giây rồi SIGKILL. Lỗi hay gặp là Dockerfile dùng ENTRYPOINT dạng shell, nên PID 1 là sh và java không bao giờ nhận SIGTERM, cứ bị kill sau 30 giây. Tôi sửa bằng dạng exec, bật graceful shutdown của Spring Boot, thêm preStop sleep vài giây để load balancer kịp gỡ Pod, và đặt grace period dài hơn thời gian dọn dẹp."

> Senior tip: Sau mỗi lần sửa shutdown, kiểm chứng bằng {{kubectl delete pod}} khi đang có tải và xem exit code: 143 là đúng, 137 nghĩa là vẫn bị giết cứng.`,
    follow: [
      'Vì sao nên dùng tini hoặc dumb-init làm PID 1 trong một số container?',
      'Graceful shutdown cho Kafka consumer cần làm những bước gì?',
      'Shutdown hook có chạy khi OOM killer giết process không?'
    ],
    tags: ['signal', 'SIGTERM', 'SIGKILL', 'SIGQUIT', 'graceful shutdown', 'PID 1', 'Kubernetes', 'exit code 137']
  },
  {
    id: 'osnet-049',
    topic: 'osnet',
    level: 'mid',
    q: 'Socket là gì và một kết nối TCP được định danh bằng gì (5-tuple)? Vì sao một server Tomcat chỉ lắng nghe cổng 8080 lại phục vụ được hàng chục nghìn kết nối cùng lúc, còn client thì có thể hết cổng?',
    a: `**Tóm tắt:** Socket là đầu mút giao tiếp mà kernel cấp cho process, được process thấy như một file descriptor. Một kết nối TCP được định danh bằng 5-tuple: (giao thức, IP nguồn, cổng nguồn, IP đích, cổng đích). Server có một listening socket trên cổng 8080, mỗi lần accept sinh ra một socket mới cùng cổng 8080 nhưng khác IP/cổng phía client, nên số kết nối không bị giới hạn bởi số cổng server. Client thì mỗi kết nối tới cùng một đích cần một cổng nguồn riêng (ephemeral port, khoảng 28 nghìn cổng), nên có thể cạn.

### Listening socket và connected socket
1. Server gọi {{bind(8080)}} và {{listen()}}: có một listening socket, không gắn với client nào.
2. Client {{connect()}}: kernel client chọn cổng nguồn ngẫu nhiên, ví dụ 52311.
3. Server {{accept()}}: kernel tạo **socket mới** cho kết nối (TCP, 203.0.113.7:52311, 10.0.0.5:8080). Listening socket vẫn ở đó chờ client tiếp theo.
4. Mỗi connected socket là một fd trong process Java.

| 5-tuple | Kết nối |
|---|---|
| TCP, 203.0.113.7:52311 → 10.0.0.5:8080 | client A, kết nối 1 |
| TCP, 203.0.113.7:52312 → 10.0.0.5:8080 | client A, kết nối 2 |
| TCP, 198.51.100.9:40001 → 10.0.0.5:8080 | client B |

### Giới hạn thật nằm ở đâu
- **Server**: số fd ({{ulimit -n}}), RAM cho buffer mỗi socket, số thread (Tomcat mặc định maxThreads 200, maxConnections 8192 với NIO), backlog accept queue.
- **Client**: tới **cùng một** IP:port đích, số kết nối đồng thời tối đa ≈ dải ephemeral port ({{net.ipv4.ip_local_port_range}}, mặc định 32768–60999, khoảng 28 nghìn), cộng thêm kết nối đang ở TIME_WAIT vẫn giữ cổng.

### Trong Java
~~~java
try (ServerSocket server = new ServerSocket(8080, 100)) { // backlog 100
    while (true) {
        Socket s = server.accept();   // socket mới cho mỗi client, cùng cổng 8080
        System.out.println(s.getRemoteSocketAddress() + " -> " + s.getLocalPort());
        pool.submit(() -> handle(s));  // đóng s trong handle để trả fd
    }
}
~~~
Xem socket trên máy: {{ss -tan state established '( sport = :8080 )' | wc -l}} đếm kết nối vào cổng 8080.

### Pitfall
- Tưởng "server chỉ có 65.535 kết nối vì chỉ có 65.535 cổng": sai, cổng server không đổi.
- Client tạo kết nối mới cho mỗi request (không pool): cạn ephemeral port, lỗi "Cannot assign requested address".
- Không đóng socket/response: fd rò rỉ, tới "Too many open files".

### Ví dụ đời thực
Gateway Java gọi một service nội bộ qua một IP VIP duy nhất, mỗi request mở kết nối mới. Lúc 3.000 request/giây, log báo "Cannot assign requested address". {{ss -tan}} thấy 27 nghìn kết nối TIME_WAIT tới cùng VIP:443. Xử lý: dùng connection pool keep-alive (200 kết nối), mở rộng ip_local_port_range thành 10000–65000 làm dự phòng. Kết quả: số kết nối tới VIP còn khoảng 200, hết lỗi, latency giảm 15 ms nhờ bỏ bắt tay TCP/TLS.

### Trả lời mẫu khi phỏng vấn
"Socket là đầu mút giao tiếp do kernel quản lý, process thấy nó như một file descriptor. Một kết nối TCP được định danh bởi 5-tuple: giao thức, IP và cổng nguồn, IP và cổng đích. Server Tomcat có một listening socket trên 8080; mỗi lần accept, kernel tạo một socket mới vẫn dùng cổng 8080 phía server nhưng khác IP hoặc cổng phía client, nên tuple vẫn duy nhất. Vì thế số kết nối của server bị giới hạn bởi file descriptor, RAM và thread chứ không phải số cổng. Ngược lại, client gọi tới cùng một IP và cổng đích thì mỗi kết nối cần một cổng nguồn riêng, chỉ khoảng 28 nghìn cổng, cộng TIME_WAIT giữ cổng thêm một lúc, nên client không dùng pool rất dễ cạn cổng. Tôi từng sửa lỗi này bằng connection pool keep-alive."

> Senior tip: Khi tính capacity, nhớ hai phía khác nhau: server lo fd, thread, RAM; client lo ephemeral port tới cùng đích. Connection pool giải quyết phía client và còn bớt latency bắt tay.`,
    follow: [
      'SO_REUSEPORT cho phép nhiều process cùng lắng nghe một cổng để làm gì?',
      'Tomcat maxConnections, maxThreads và acceptCount khác nhau thế nào?',
      'Vì sao TIME_WAIT nằm ở phía chủ động đóng kết nối?'
    ],
    tags: ['socket', '5-tuple', 'ephemeral port', 'file descriptor', 'Tomcat', 'ServerSocket', 'connection pool']
  },
  {
    id: 'osnet-050',
    topic: 'osnet',
    level: 'senior',
    q: 'Socket Java đóng bằng {{close()}} nhưng peer vẫn nhận RST và mất dữ liệu chưa gửi. SO_LINGER là gì, đóng bằng FIN và RST khác nhau thế nào, và khi nào đóng "ngay lập tức" lại gây hại?',
    a: `**Tóm tắt:** Socket.close() mặc định đóng TCP **duyên dáng**: gửi FIN, dữ liệu còn trong send buffer được kernel cố gắng gửi trong nền, rồi chuyển sang TIME_WAIT; close() thường trả về ngay (không chờ ACK). Nếu bật **SO_LINGER** với thời gian bằng 0, Java gửi **RST** ngay (đóng cắt), hủy dữ liệu còn trong send buffer, và peer nhận **Connection reset** — có thể mất dữ liệu chưa nhận. Chỉ dùng khi thực sự cần thoát ngay, không dùng cho request chưa nhận xong phản hồi.

### Hiểu nhanh
FIN giống cúp điện thoại nói "tôi ngắt nhé" và chờ đối phương xác nhận; RST giống rút ngay dây điện thoại, đường cắt ngay, không cho nói thêm. Mặc định Java close() như cách cúp máy duyên dáng. SO_LINGER=0 làm nó như rút dây: nhanh nhưng có thể mất lời đang nói.

### Thuật ngữ
- **FIN**: gói đóng kết nối duyên dáng, mỗi chiều một gói, dữ liệu đã ghi vẫn được truyền qua.
- **RST**: gói reset, đóng tức thì, không đảm bảo dữ liệu đã đến peer.
- **SO_LINGER**: tùy chọn socket điều khiển close(); lingerOn=true, lingerSeconds=0 → gửi RST ngay (abortive close).
- **Abortive close**: đóng bằng RST, bỏ dữ liệu đệm chưa gửi.
- **Graceful close**: đóng bằng FIN, flush dữ liệu đệm trước khi ngắt kết nối.
- **TIME_WAIT**: trạng thái bên chủ động đóng giữ khoảng 60 giây (xem thêm câu hỏi osnet-002).

### Cách close() hoạt động trong Java
Mặc định (SO_LINGER tắt, lingerSeconds=-1): close() gửi FIN, dữ liệu còn trong send buffer được kernel cố gắng gửi trong nền, close() thường trả về ngay (không chờ ACK); TCP giữ TIME_WAIT (~60 giây) ở phía chủ động đóng. Nếu peer đã đóng bên kia, close() trả về ngay.
Khi {{setSoLinger(true, 0)}}: close() gửi RST ngay lập tức, không chờ gửi dữ liệu đệm, peer nhận RST và liên kết bị hủy ngay.

### Mã Java
~~~java
Socket socket = new Socket("api.example.com", 443);
socket.getOutputStream().write(request.getBytes()); // gửi request
// Mặc định: gửi FIN, dữ liệu đã ghi vẫn tới peer, close thường trả về ngay
socket.close();

// Muốn thoát ngay (kết nối lỗi, giải phóng fd nhanh): gửi RST, BỎ QUA dữ liệu chưa gửi
socket.setSoLinger(true, 0);
socket.close();
~~~
8 dòng. Gọi {{setSoLinger}} **trước** {{close()}}, chỉ ảnh hưởng các close sau đó.

### Vì sao RST gây mất dữ liệu
~~~text
App ghi 5 KB vào send buffer của socket
Kernel đã gửi 2 KB, còn 3 KB đang đợi trong buffer
App gọi close() với SO_LINGER=0
Kernel gửi RST ngay, hủy 3 KB còn trong buffer
Peer nhận RST -> Connection reset, chỉ nhận được 2 KB
~~~

### Khi nào dùng / khi không dùng
- Dùng: kết nối lỗi, cần giải phóng fd ngay, server đóng kết nối độc hại, không quan tâm dữ liệu còn lại.
- Không dùng: request/response HTTP chưa nhận hết phản hồi, ghi file qua socket, transaction chưa commit.
- Thay thế: đọc hết phản hồi rồi close bình thường; hoặc dùng {{shutdown(SHUT_WR)}} để gửi FIN chiều gửi mà vẫn nhận được phản hồi.

### Ví dụ đời thực
Service Java gọi API đối tác, upload file 50 MB. Mạng chậm, lập trình viên đặt setSoLinger(true, 0) để close() không block thread. Kết quả: 12% request đối tác chỉ nhận một phần body, trả 400 Bad Request. Xử lý: bỏ setSoLinger, dùng {{setSoTimeout(5000)}}, đọc phản hồi xong mới close. Lỗi biến mất, thread block tối đa 5 giây thay vì treo mãi.

### Trả lời mẫu khi phỏng vấn
"Socket.close() mặc định đóng TCP theo cách duyên dáng: gửi FIN, chờ dữ liệu đệm được gửi xong, rồi chuyển sang TIME_WAIT, nên close() có thể block vài giây. Nếu bật SO_LINGER với thời gian bằng 0, Java gửi RST ngay, đóng cắt kết nối và hủy dữ liệu còn trong send buffer; peer nhận Connection reset và có thể mất dữ liệu chưa nhận. Tôi chỉ dùng SO_LINGER=0 khi thực sự cần thoát ngay (kết nối lỗi, giải phóng fd nhanh), không dùng khi HTTP request chưa nhận xong phản hồi. Thay vào đó, đặt setSoTimeout, đọc hết phản hồi trước khi close, hoặc dùng shutdown(SHUT_WR) để báo không gửi thêm mà vẫn nhận được phản hồi."

> Senior tip: RST khiến peer không biết dữ liệu bị mất (không có ACK lại), nên không dùng SO_LINGER=0 để "vội đóng" trong luồng xử lý request. Câu bẫy phỏng vấn hay: "tắt TIME_WAIT bằng SO_LINGER=0" — sai, SO_LINGER=0 thay TIME_WAIT bằng RST, không phải giải pháp cho cạn cổng.
    `,
    follow: [
      'Vì sao close() mặc định có thể block, và setSoTimeout có ngăn chặn được không?',
      'shutdown(SHUT_WR) khác close() thế nào, và dùng khi nào?',
      'SO_LINGER lớn hơn 0 (ví dụ 30 giây) có ý nghĩa gì, và rủi ro khi giữ socket lâu?'
    ],
    tags: ['TCP', 'SO_LINGER', 'FIN', 'RST', 'graceful close', 'Socket.close', 'Connection reset']
  },
  {
    id: 'osnet-051',
    topic: 'osnet',
    level: 'senior',
    q: 'Gọi API ngắn hạn (mỗi lần một kết nối mới), phản hồi lần đầu chậm khoảng 200 ms, sau đó nhanh ổn định. TCP cửa sổ khởi đầu (initcwnd) là gì, slow start hoạt động thế nào, và bạn xử lý như thế nào?',
    a: `**Tóm tắt:** TCP không gửi toàn bộ dữ liệu ngay mà bắt đầu với **cửa sổ tắc nghẽn khởi đầu** (**initcwnd**, Linux mặc định **10 MSS** khoảng 14 KB) và tăng gấp đôi mỗi RTT qua **slow start** cho tới ngưỡng. Kết nối ngắn hạn gọi một lần rồi đóng thường kết thúc trước khi cửa sổ phát triển, nên phản hồi lần đầu chậm; các lần sau trên kết nối đã dùng (keep-alive) nhanh hơn. Sửa gốc: tái dùng kết nối qua pool/keep-alive, hoặc nâng initcwnd trên mạng nội bộ.

### Hiểu nhanh
TCP giống xe lái ngày mưa: xuất phát chậm, tăng tốc dần khi thấy đường cạn. initcwnd là "tốc độ đầu tiên" được phép gửi mà không cần chờ ACK. Kết nối ngắn (gọi API rồi đóng) chỉ kịp gửi một vài gói rồi kết thúc, chưa từng đạt tốc độ đường truyền. Kết nối dài giữ cửa sổ lớn nên phản hồi tiếp theo nhanh.

### Thuật ngữ
- **cwnd (congestion window)**: số byte được phép gửi trên đường mà chưa cần ACK.
- **initcwnd**: cửa sổ ban đầu của một kết nối mới (Linux mặc định 10 MSS ≈ 14,48 KB với MSS 1460).
- **slow start**: cwnd gấp đôi mỗi RTT cho tới ssthresh.
- **ssthresh**: ngưỡng chuyển từ slow start (tăng mũ) sang congestion avoidance (tăng tuyến tính).
- **MSS**: kích thước dữ liệu TCP mỗi gói, khoảng 1460 byte trên Ethernet.
- **RTT**: thời gian một gói đi khứ hồi.

### Cơ chế slow start
~~~text
initcwnd = 10 MSS (~14 KB), RTT = 20 ms, response 100 KB
RTT 1: gửi 14 KB, nhận ACK -> cwnd = 20 MSS (~29 KB)
RTT 2: gửi 29 KB -> cwnd = 40 MSS (~58 KB)
RTT 3: gửi 58 KB ... tiếp tục cho tới giới hạn đường
Tổng khoảng 3 RTT để gửi 100 KB
Nếu response chỉ 5 KB: kết thúc ở RTT 1, chưa tận dụng đường
~~~

### Vì sao kết nối ngắn bị ảnh hưởng
Kết nối mới: bắt tay TCP (1 RTT) + TLS (1 RTT) + gửi request + chờ response. Với response nhỏ hơn initcwnd, toàn bộ dữ liệu gửi trong một burst rồi kết nối đóng ngay, cửa sổ bị lãng. Kết nối tái dùng qua keep-alive giữ cwnd lớn -> response tiếp theo nhanh. tcpdump thấy connection mới chỉ gửi ít gói rồi FIN.

### Cách xử lý
1. **Gốc**: dùng connection pool + keep-alive (HttpClient singleton), tái dùng kết nối -> cwnd đã lớn, handshake giảm.
2. **Nâng initcwnd** (chỉ mạng nội bộ điều khiển được): {{ip route change ... initcwnd 16}}, cần quyền root, chỉ ảnh hưởng đường đi ra.
3. **TCP Fast Open** (xem câu hỏi osnet-036): gửi dữ liệu kèm SYN, bỏ 1 RTT, phù hợp kết nối ngắn.
4. **Giảm payload**: gói đầu gửi kín trong initcwnd, tránh chia nhiều burst.

### Mã Java (HttpClient tái dùng kết nối)
~~~java
HttpClient client = HttpClient.newBuilder().build(); // singleton, pool giữ kết nối
HttpRequest req = HttpRequest.newBuilder().GET()
    .uri(URI.create("https://api.internal.com/v1/item")).build();
HttpResponse<String> res = client.send(req, BodyHandlers.ofString());
~~~
9 dòng. HttpClient mặc định keep-alive; kết nối thứ hai không bắt tay TCP/TLS lại và cửa sổ đã lớn.

### Ví dụ đời thực
Service gọi API đối tác, response khoảng 8 KB, mỗi request mở kết nối mới (không pool). Đo p95 lần đầu 210 ms, 5 lần sau trên cùng kết nối rơi xuống 35 ms. tcpdump thấy connection mới chỉ gửi một gói 8 KB rồi FIN, chưa kịp tăng cửa sổ. Chuyển sang singleton HttpClient với pool 50 kết nối: p95 ổn định 38 ms, handshake TCP/TLS giảm từ 100% xuống dưới 5%.

### Trả lời mẫu khi phỏng vấn
"TCP không gửi toàn bộ dữ liệu ngay mà bắt đầu với initcwnd (mặc định Linux 10 MSS, khoảng 14 KB) và tăng gấp đôi mỗi RTT qua slow start. Kết nối ngắn hạn gọi một lần rồi đóng thường kết thúc trước khi cửa sổ phát triển, nên phản hồi lần đầu chậm; các lần sau trên kết nối đã dùng qua keep-alive nhanh hơn vì cửa sổ đã lớn. Tôi xử lý bằng cách tái dùng kết nối qua HttpClient pool/keep-alive, giảm handshake và giữ cửa sổ lớn; nếu kiểm soát được mạng nội bộ, có thể nâng initcwnd, hoặc dùng TCP Fast Open để gửi dữ liệu ngay trong SYN. Đo bằng tcpdump xem connection mới chỉ gửi ít gói rồi kết thúc."

> Senior tip: initcwnd chỉ quan trọng với **kết nối ngắn hạn** (API gateway, sidecar, gọi một lần rồi đóng). Với connection pool dài hạn, cửa sổ đã phát triển lâu nên hiệu ứng mất rõ. Đừng tăng initcwnd vô lý trên internet công cộng: cửa sổ lớn lúc bắt đầu dễ gây tắc nghẽn và mất gói khi đường thực tế không chịu được.
    `,
    follow: [
      'initcwnd khác initrwnd ra sao, và hai bên kết nối cần thiết lập đồng thời không?',
      'TCP Fast Open (câu hỏi osnet-036) giúp gì cho kết nối ngắn, và trade-off là gì?',
      'Vì sao kết nối thứ hai trên cùng socket (keep-alive) thường nhanh hơn lần đầu?'
    ],
    tags: ['TCP', 'initcwnd', 'slow start', 'congestion window', 'keep-alive', 'TCP Fast Open', 'latency']
  },
  {
    id: 'osnet-052',
    topic: 'osnet',
    level: 'lead',
    q: 'Client đọc chậm phản hồi lớn từ server Java, thread xử lý request bị treo tại ghi socket, toàn bộ thread pool Tomcat cạn. TCP backpressure là gì, send buffer đầy ra sao, và bạn xử lý như thế nào?',
    a: `**Tóm tắt:** Kernel giữ mỗi socket một **send buffer** và một **receive buffer**. Khi server gửi response lớn nhưng client đọc chậm, receive buffer phía client đầy, client quét cửa sổ TCP về 0, server không đẩy thêm dữ liệu vào send buffer của mình, {{write()}} block, thread xử lý request treo, pool cạn. Sửa: giới hạn kích thước response, viết stream/chunked, không dựa vào {{setSendBufferSize}}, và coi xét NIO/Netty theo sự kiện thay vì một thread chặn một kết nối.

### Hiểu nhanh
TCP giống ống nước hai chiều: server đổ phản hồi vào ống, client phía kia lấy ra. Nếu client lấy chậm, ống phía client đầy, client báo server "ngừng đổ" (cửa sổ bằng 0). Ống phía server cũng đầy, lệnh ghi của Java văng quay chờ. Thread xử lý request đứng im, không làm được việc khác.

### Thuật ngữ
- **Send buffer (SO_SNDBUF)**: bộ nhớ kernel giữ dữ liệu ứng dụng ghi vào socket nhưng chưa gửi ra mạng.
- **Receive buffer (SO_RCVBUF)**: bộ nhớ kernel giữ dữ liệu nhận được nhưng chưa được ứng dụng đọc.
- **TCP window / zero window**: cửa sổ quét về 0 báo peer tạm ngừng gửi.
- **Backpressure**: áp lực ngược từ phía chậm truyền ngược lại phía nhanh, buộc phía nhanh chậm theo.
- **Persistent timer**: TCP gửi gói probe khi cửa sổ bằng 0 để biết peer đã sẵn sàng chưa.
- **Writable**: socket có thể ghi mà không block (Netty {{Channel.isWritable()}}).

### Cơ chế backpressure
~~~text
Server gửi response 2 MB qua socket
Client đọc chậm (ví dụ lưu disk 1 MB/s)
Receive buffer phía client đầy -> client quét window = 0
Send buffer phía server đầy (SO_SNDBUF)
Server gọi socket.getOutputStream().write() -> block
Thread Tomcat xử lý request đó treo
Nhiều client chậm -> toàn bộ pool Tomcat cạn
~~~

### Vì sao thread block
Java ghi vào socket stream ở chế độ blocking (mặc định) block khi send buffer kernel đầy. Thread Java không biết client chậm; nó chỉ thấy write chưa hoàn tất. Gần hết pool, request mới chờ thread, latency tăng, p99 nhảy.

### Cách xử lý
1. **Giới hạn payload**: response lớn (trên 1 MB) không trả toàn bộ một lần; dùng trang phân trang hoặc stream.
2. **Streaming/chunked**: viết từng phần, flush định kỳ, không giữ toàn bộ response trong heap.
3. **Socket buffer**: {{setSendBufferSize}} không chữa gốc khi client chậm; buffer lớn hơn chỉ trì hoãn block, đồng thời tốn RAM theo số kết nối.
4. **NIO/Netty**: dùng {{Channel.isWritable()}} và {{ChannelOption.WRITE_BUFFER_HIGH_WATER_MARK}}, dừng ghi khi buffer đầy, ghi tiếp khi sự kiện {{channelWritabilityChanged}}; một event loop quản lý hàng nghìn kết nối mà không bị block.
5. **Timeout**: {{setSoTimeout}} hoặc idle timeout ngắt kết nối client quá chậm.

### Mã Java (blocking và Netty nhận biết)
~~~java
// Blocking: thread này treo khi send buffer đầy
outputStream.write(responseBytes); // có thể block vài giây

// Netty: kiểm tra trước khi ghi, dừng khi không writable
if (channel.isWritable()) {
    channel.writeAndFlush(msg);
} else {
    // đợi sự kiện channelWritabilityChanged, không block thread
}
~~~
13 dòng.

### Ví dụ đời thực
API xuất Excel 5 MB, 200 client đồng thời, 20% client mạng di động chậm. Thread xử lý treo tại write() mỗi client 3-8 giây, pool 200 cạn sau 10 giây, request mới bị từ chối. tcpdump thấy window = 0 từ phía client. Xử lý: xuất file lên storage, trả URL tải về (response nhỏ), đồng thời giảm send buffer và thêm read timeout 10 giây. p99 từ 8 giây xuống 400 ms, không còn cạn pool.

### Trả lời mẫu khi phỏng vấn
"Mỗi socket có send buffer và receive buffer trong kernel. Khi server ghi response lớn mà client đọc chậm, receive buffer phía client đầy, cửa sổ TCP quét về 0, send buffer phía server cũng đầy, write() block, thread xử lý request treo. Nhiều client chậm như vậy làm cạn thread pool Tomcat. Tôi xử lý bằng cách không trả response lớn trong một lần (streaming, phân trang, hoặc tải file lên storage trả URL), không dựa vào setSendBufferSize vì chỉ trì hoãn vấn đề, và coi xét dùng NIO/Netty với isWritable để một thread quản lý nhiều kết nối không bị block. Ngắt kết nối client quá chậm bằng idle timeout cũng cần thiết."

> Senior tip: Tăng send buffer chỉ làm vấn đề xuất hiện muộn hơn (buffer lớn hơn mới block), không chữa root cause. Theo dõi bằng {{ss -tm}}: cột send lớn và cwnd bị kẹp là dấu hiệu backpressure; client có recv-q cao là bên chậm.
    `,
    follow: [
      'SO_SNDBUF quá lớn ảnh hưởng RAM như thế nào theo số kết nối?',
      'HTTP response chunked có giải quyết hết backpressure không?',
      'Netty WRITE_BUFFER_HIGH_WATER_MARK và LOW_WATER_MARK hoạt động thế nào?'
    ],
    tags: ['TCP', 'backpressure', 'send buffer', 'zero window', 'socket', 'Tomcat thread pool', 'Netty', 'NIO']
  },
  {
    id: 'osnet-053',
    topic: 'osnet',
    level: 'senior',
    q: 'Server Java ghi response vào socket từng byte nhỏ, phía client đọc từng byte nhỏ, nhưng throughput lại sụt xuống chỉ vài byte trên giây dù đường truyền còn trống. Silly Window Syndrome là gì, tại sao cửa sổ TCP nhỏ lặp lại làm sụt hiệu năng, và cách tránh ở cả phía gửi và phía nhận ra sao?',
    a: `**Tóm tắt:** **Silly Window Syndrome (SWS)** là hiện tượng TCP gửi và nhận liên tiếp các đoạn dữ liệu cực nhỏ (thậm chí một byte), khiến phần tiêu đề gói (40 byte IP + TCP) lớn hơn dữ liệu có ích, throughput sụt xuống hàng trăm lần. Nguyên nhân là phía nhận quét cửa sổ về rất nhỏ khi bộ đệm chỉ trống vài byte, và phía gửi tuân thủ gửi ngay dữ liệu nhỏ có sẵn. Giải pháp của Clark: phía nhận quảng cáo cửa sổ lớn (đợi bộ đệm trống đủ min(MSS, một nửa bộ đệm)), phía gửi chờ đủ dữ liệu (ít nhất MSS) mới gửi.

### Vì sao cửa sổ nhỏ lại "silly"
Khi ứng dụng đọc socket từng byte (ví dụ read() lấy 1 byte), kernel giải phóng 1 byte trong receive buffer -> TCP quét window về 1 và báo cho phía gửi. Phía gửi có dữ liệu, thấy cửa sổ 1 byte -> gui segment 1 byte du lieu kem 20 byte header IP va 20 byte header TCP = 41 byte goi cho 1 byte co ich. Client doc 1 byte, quet window ve 1 byte tiep theo -> lap di lap lai. Duong truyen 1 Gbps nhung thuc te chi truyen vay byte tren giay.

### Thuat ngu
- **MSS**: du lieu lon nhat trong mot segment TCP (khoang 1460 byte tren Ethernet MTU 1500).
- **SWS (Silly Window Syndrome)**: cua so TCP va kich thuoc segment continuos nho, hieu qua truyen giam den tuc cung.
- **Clark's algorithm**: hai quy tac tran thuan SWS, mot phia gui, mot phia nhan.
- **Receiver window**: cua so quang cao boi phia nhan, cho biet con trong bao nhieu bo dem.
- **Sender-side SWS avoidance**: phia gui khong gui segment nho tru khi du MSS hoac het du lieu.

### Co che hai ben (Clark)
Phía nhận: không gửi cập nhật cửa sổ cho đến khi bộ đệm trống đủ min(MSS, một nửa bộ đệm); nếu chưa đạt ngưỡng thì quảng bá window = 0 (không gian trống vẫn rất nhỏ). Như vây phía gửi không nhận được cập nhật window "vô nghĩa".
Phia gui: không gui segment nhỏ hơn MSS trừ khi (a) đó là phần dữ liệu cuối cùng của luồng, hoặc (b) cửa sổ nhận nhỏ hơn MSS (thì gửi tối đa có thể); Nagle triển khai quy tắc này bằng cách gom byte nhỏ cho đến khi đủ MSS hoặc mọi dữ liệu trước đã được ACK.

### Ma Java: ghi byte-by-byte vs buffered
~~~java
// SAI: ghi tung byte, kernel tach thanh nhieu segment nho -> SWS
OutputStream out = socket.getOutputStream();
for (byte b : du lieu) {
    out.write(b); // moi byte mot syscall, co the gui segment 41 byte
}

// DUNG: buffered, ghi theo khoang >= MSS, kernel tin dung MSS
BufferedOutputStream bout = new BufferedOutputStream(socket.getOutputStream(), 8192);
bout.write(du lieu); // gui 8 KB mot lan, dam bao segment lon
bout.flush();
~~~
13 dong. Doc cung nen dung BufferedInputStream/BufferedReader de nhan du lieu theo khoang lon, cua so nhan duoc cap nhat lon.

### Bang so sanh
| Tinh huong | Co SWS | Khong co SWS (Clark) |
|---|---|---|
| Cua so nhan | 1 byte (trong vua du 1 byte) | 0 cho den khi trong >= 730 byte (MSS/2) |
| Kich thuoc segment gui | 1 byte du lieu + 40 byte header | >= 1460 byte du lieu hoac cuoi cung |
| Ty le header/du lieu | 40:1 | ~0:1 (khong gian bo) |
| Throughput du bao | Vao byte/giay | Gan voi duong truyen |

### Pitfall production
- Viet code Java tho bang socket.getOutputStream().write(motByte) trong vong lap la nguyen nhan thuong gap.
- Proxy/load balancer o giua cung the chia response thanh cac khung neu cau hinh sai, lam troi SWS o tung b nhat.
- Netty và NIO chỉ triển khai SWS sẵn ở cấp kernel (Clark receiver, Nagle sender); SWS hiếm gặp giữa hai host hiện đại. Code Java thô ghi từng byte vẫn tạo segment nhỏ và overhead syscall, nên nên dùng BufferedOutputStream/BufferedInputStream.

### Vi du thuc mot
API tra ve file log 2 MB. Client dung FileReader.read() lay tung byte (sai). Duong 1 Gbps nhung thuc te transfer 2 KB/s, p99 1000 giay. tcpdump nhin thay tung goc chi co 1 byte du lieu. Sua: client dung BufferedInputStream(8192), server dung BufferedOutputStream(8192) -> p99 xuong 0.4 giay, CPU kernel giam 90%.

### Tra loi mau pham van
"Silly Window Syndrome la khi TCP tiep tuc gui va nhan cac segment du lieu it hon MSS, vi cua so nhan duoc quet ve nho (vi ung dung doc tung byte) va phia gui tuan thuan gui ngay. Ket qua la header 40 byte cho mot byte du lieu, throughput xuot. Tôi khac phuc hai ben: phia nhan khong quang cao cua so nho (doi bo dem trong den MSS/2), phia gui khong gui segment nho neu chua du MSS. Trong Java, luon dung BufferedInputStream/BufferedOutputStream khi doc/ghi socket, mai doc/ghi tung byte. Neu su dung Netty/NIO thi SWS da duoc xu ly o cap framework."

> Senior tip: SWS khong phai loi cua ben khia, ban khong the sua tu mot ben duy neu ca hai khong phoi hop. Khi gap response lon nhung qua cac goi nho, hay tcpdump xem kich thuoc du lieu moi goi va sua bo dem hai ben. Dong thoi nhro Nagle da thuc hien mot phan quy tac phia gui cua Clark (cho den khi du MSS hoac co ACK), nen tat TCP_NODELAY vo cung co the lam SWS tro lai neu phia nhan van quet cua so nho.`,

    follow: [
      'Vì sao header TCP+IP là 40 byte, và MSS típ điển là 1460 byte trên Ethernet?',
      'TCP_NODELAY có thể làm trầm trọng thêm SWS không, và khi nào nên tắt/bật?',
      'SWS khác bottleneck do bandwidth thấp ở điểm nào?'
    ],
    tags: ['TCP', 'Silly Window Syndrome', 'Clark', 'MSS', 'buffered stream', 'throughput']
  },
  {
    id: 'osnet-054',
    topic: 'osnet',
    level: 'senior',
    q: 'Kết nối TCP đến downstream bị "đen" (mất gói hai chiều), nhưng ứng dụng Java vẫn treo hàng phút trước khi nhận lỗi. Vì sao TCP mặc định mất rất lâu mới phát hiện kết nối chết, TCP_USER_TIMEOUT là gì, và bạn xử lý fail-fast trong Java như thế nào?',
    a: `**Tóm tắt:** Sau khi kết nối TCP đã thiết lập, nếu dữ liệu gửi đi không nhận ACK, TCP truyền lại với khoảng chờ gấp đôi (RTO) và có thể giữ kết nối hàng phút (Linux mặc định tcp_retries2 = 15, tổng khoảng 13–30 phút) trước khi hủy. **TCP_USER_TIMEOUT** (tùy chọn socket Linux) cho phép ứng dụng thiết lập thời gian tối đa dữ liệu chưa ACK được phép "đang bay" trước khi TCP hủy kết nối (ví dụ 5 giây). JDK không có API chuẩn cho tùy chọn này, nên trong Java thường dùng {{socket.setSoTimeout}} để read() ném lỗi sau khoảng chờ, hoặc đóng socket khi không có hoạt động trong hạn mức ứng dụng.

### Vì sao TCP chậm phát hiện kết nối chết
~~~text
Gui du lieu, khong co ACK ve
  -> RTO lan 1: khoang 1 giay
  -> RTO lan 2: 2 giay
  -> RTO lan 3: 4 giay ... giap doi
  -> Sau tcp_retries2 (mac dinh 15) lan gui lai van khong co ACK -> TCP huy ket noi
=> Tong thoi gian co the len 13-30 phut (tren Linux)
~~~
Trong thoi gian do, socket.getOutputStream().write() hay inputStream.read() van block, thread xu ly request bi treo, pool het.

### Thuat ngu
- **RTO (Retransmission Timeout)**: thoi gian cho ACK truoc khi xac dinh goi da mat va gui lai.
- **tcp_retries2**: so lan TCP truyen lai du lieu da ket noi truoc khi huy (mac dinh Linux 15).
- **TCP_USER_TIMEOUT**: tu chon socket (IPPROTO_TCP, ma 18) noi TCP huy ket noi neu du lieu chua ACK vuot qua N mili giay.
- **Blackhole (mang den)**: router/tuong lua mat goi ma khong tra loi gi (khong RST, khong ICMP), TCP khong biet mat ket noi.
- **setSoTimeout**: Java dat thoi gian cho read(); neu khong co du lieu trong khoang thoi gian, nem SocketTimeoutException.

### TCP_USER_TIMEOUT hoat dong
Ung dung dat TCP_USER_TIMEOUT = 5000. Kernel bat dong ho tu khi co du lieu chua ACK. Neu qua 5 giay van khong ACK, kernel huy socket, cac thao tac read/write sau do nhan loi (ETIMEDOUT, trong Java hien thi la SocketException). Giup fail-fast thay doi doi hang phut.

### Java: khong co API chuan, cach lam fail-fast
JDK 17/21 khong co phuong thuc chuan de dat TCP_USER_TIMEOUT (can JNI/JNA goi native Linux). Trong Java thuan, cach thuc hien la hop chap:
1. {{socket.setSoTimeout(5000)}}: read() nem SocketTimeoutException neu khong co du lieu trong 5 giay.
2. Theo doi thoi gian cuoi cung co du lieu (lastActivity); neu vuot han muc (vi du 10 giay khong co du lieu), dong socket va fail-fast.
3. Connect timeout ro rang (socket.connect(addr, 3000)) cho giai dan bat tay.

~~~java
public void callWithDeadline(Socket socket, long idleDeadlineMs) throws IOException {
    socket.setSoTimeout(5000); // read() het han sau 5 giay trong khi im lang
    long lastActivity = System.currentTimeMillis();
    byte[] buf = new byte[8192];
    while (true) {
        int n;
        try {
            n = socket.getInputStream().read(buf);
        } catch (SocketTimeoutException e) { // im lang 5 giay
            if (System.currentTimeMillis() - lastActivity >= idleDeadlineMs) {
                socket.close(); // qua han muc im lang, khong doi TCP huy
                throw new IOException("downstream idle qua " + idleDeadlineMs + " ms");
            }
            continue; // chua vuot han muc, cho them
        }
        if (n < 0) break; // het du lieu
        lastActivity = System.currentTimeMillis();
        // xu ly du lieu...
    }
}
~~~
20 dong. setSoTimeout chi ap dung cho read(), khong thay the TCP_USER_TIMEOUT tren toan bo du lieu dang bay, nhung la cach fail-fast co san trong Java thuan.

### Khi nao nen dung
- Goi API dong bo, yeu cau fail nhanh (vi du 5 giay) thay doi doi thread hang phut.
- Ket noi dai (gRPC stream, WebSocket) can biet peer chet som.
- Khong dat qua ngan (duoi 1-2 giay) vi mang sot cham se bi huy khoac, tai tao reconnect lap lai.

### Pitfall production
- TCP_USER_TIMEOUT chỉ hiệu lực sau khi kết nối đã thiết lập và có dữ liệu đang bay; giai đoạn connect() vẫn dùng tcp_syn_retries (khoảng 127 giây), nên cần đặt connect timeout riêng.
- setSoTimeout lam read() nem loi sau moi khoang im lang, khong phai sau khi ket noi "chet"; can logic ung dung phan biet "chua co du lieu" vs "ket noi mat".
- Khong dung TCP_USER_TIMEOUT thay keepalive (cau hoi osnet-034): keepalive phat hien peer chet khi khong co giao thong, TCP_USER_TIMEOUT phat hien du lieu khong duoc ACK.

### Vi du thuc mot
Service goi API thue toan thanh toan qua WAN. Mot lan duong bi black hole 5 giay, thread Java block o write() vi TCP van gui lai du lieu trong 13 phut, pool 200 thread het sau 30 giay. Sau dat setSoTimeout(5000) va dong socket khi read() bi het han, p95 tu 30 giay xuong 5 giay, het treo pool. Ops sau do dat TCP_USER_TIMEOUT=5000 bang native lib de tat ca socket dung chung quy tac.

### Tra loi mau
"Khi duong den downstream bi den, TCP khong biet ket noi da chet va tiep tuc gui lai du lieu voi RTO gop doi, co the giu ket noi hang phut (tcp_retries2 = 15 tren Linux). TCP_USER_TIMEOUT la tu chon socket Linux cho phep dat thoi gian toi da du lieu chua ACK duoc phep dang bay truoc khi TCP huy ket noi (vi du 5 giay). JDK khong co API chuan cho tu chon nay, nen trong Java thuc tien dat socket.setSoTimeout(5000) de read() nem SocketTimeoutException, theo doi thoi gian hoat dong cuoi cung, va dong socket neu vuot han muc. De fail-fast tuyet doi, can dung them TCP_USER_TIMEOUT o cap he dieu hanh hoac thu vien native."

> Senior tip: TCP_USER_TIMEOUT phai dat ngan hon timeout ung dung tong (deadline), con la ung dung bi loi sau khi TCP da huy. Dat 5-10 giay cho API noi bo, 10-20 giay cho goi xa khu vuc. Khong dat qua ngan (duoi 1 giay) vi mang sot chinh xac lam ket noi bi huy khoac, tai tao reconnect lap lai. Luon kiem tra thuc te bang tcpdump: nhin xem write() bi block bao lau truoc khi loi tra ve.`,

    follow: [
      'TCP_USER_TIMEOUT khac tcp_retries2 va setSoTimeout o diem nao, va ba thu cung duoc dung khong?',
      'Vi sao TCP khong huy ket noi ngay sau mot lan mat ACK, ma phai doi hang phut?',
      'Khi nao fail-fast bang TCP_USER_TIMEOUT lai gay hai (gay reconnect lap lai)?'
    ],
    tags: ['TCP_USER_TIMEOUT', 'RTO', 'blackhole', 'fail-fast', 'setSoTimeout', 'tcp_retries2', 'SocketTimeoutException']
  },
  {
    id: 'osnet-055',
    topic: 'osnet',
    level: 'lead',
    q: 'Server Linux mặc định dùng CUBIC, nhưng mạng nội bộ bạn nghe nói dùng BBR. Hai algoritma kiểm soát tắc nghẽn TCP (CUBIC vs BBR vs Reno) khác nhau thế nào, tại sao BBR vừa đạt throughput cao vừa giữ latency thấp, và bạn chọn algoritma nào cho hệ thống backend Java?',
    a: `**Tóm tắt:** TCP dùng algoritma kiểm soát tắc nghẽn để quyết định gửi bao nhiêu dữ liệu trước khi nhận ACK (cửa sổ cwnd). Reno và CUBIC là "loss-based": chỉ giảm tốc độ sau khi mất gói, nên hàng đợi trung gian lấp đầy, latency tăng (bufferbloat). BBR là "model-based": đo băng thông tối đa và RTT nhỏ nhất, gửi bằng khoảng BDP, không đợi mất gói -> throughput cao, latency thấp, ít làm tắc hàng đợi. Chọn BBR cho WAN/mạng mất gói nhẹ, CUBIC cho LAN mặc định, không nên chọn trong code Java mà ở cấp hệ điều hành node.

### Ba algoritma

| Thuat toan | Co che | Hanh vi khi mat goi | Latency hang doi | Dung khi |
|---|---|---|---|---|
| Reno | Loss-based, tang tuyen tinh, giam mot nua | Giam cwnd nua, slow start | Cao (lap day hang doi truoc khi phat hien) | Mang cu, interop bat buoc |
| CUBIC | Loss-based, ham bac 3 cua thoi gian | Giam cwnd, hoi phuc nhanh hon Reno | Cao tren mang cao BDP | LAN/data center (mac dinh Linux) |
| BBR | Model-based (bw toi da + min RTT) | Khong thay doi theo mat goi, giu toc do | Thap, hang doi gan trong | WAN, cloud, mang mat goi nhe |

### Vi sao BBR thap latency
~~~text
Duong: 100 Mbps, RTT 100 ms, BDP = 12.5 MB/s * 0.1s = 1.25 MB (~850 goi MSS)
CUBIC: gui nhieu hon BDP, hang doi router lap day 100 goi => +100 ms latency, mat goi 1% => giam cwnd nua
BBR: doc bw = 100 Mbps, min RTT = 100 ms, gui BDP (1.25 MB) roi dung, khong doc hang doi
=> latency +10 ms, throughput gan 100 Mbps
~~~
BBR khong cho mat goi de gioi han toc do. No pacing (khoang cach cac goi) duoc dat bang bandwidth estimate, va chi gui dung BDP -> hang doi trung gian khong lap day.

### Giao thuc thiet lap (Linux)
~~~bash
# Xem thuat toan hien tai
sysctl net.ipv4.tcp_congestion_control
# Chuyen sang BBR (can quyen root, kernel ho tro)
sysctl -w net.ipv4.tcp_congestion_control=bbr
# Xem trong proc
cat /proc/sys/net/ipv4/tcp_congestion_control
~~~
Co the dat tren moi socket qua tu chon TCP_CONGESTION, nhung JDK khong ho tro truc tiep; thong thuat ops cai dat tren node, tat ca ket noi tu Java tren node do dung chung.

### Trade-off quan trong
BBR chia van luong khong cong bang voi luong loss-based (Reno/CUBIC): het phu thuoc vao do sau bo dem (buffer depth) cua lo trinh. Bo dem ngan (< 1 BDP): BBR lam tac mot trong gioi han luong it hien thi, nen co the chen het van luong, CUBIC bi cham het. Bo dem sau (> 1 BDP): CUBIC lap day bo dem thang, BBR bi che dung bang muc in-flight ~2xBDP va nhan van luong it hon fair share. Co chuong trinh thuc te va check quay lai: neu toan node dung BBR thi on; neu hop nhop, can kiem tra thuc te.

### Java backend: ung dung tuong tac nhu the nao
Code Java chua chon thuat toan (can JNI). Luc thuc:
- Dat cong nghe o cap node (ops), tat ca Java duoi node duoc loi ich.
- Khong thay doi cong trong code de "sua" tac nghen; sua boi connection pooling, keep-alive, initcwnd, kich thuong payload.
- Co the theo doi qua {{ss -i}} (cwnd, rtt, delivery rate) de biet duong dang o che do nao.

### Vi du thuc mot
API gateway o Singapore goi database o Frankfurt (RTT 160 ms, mat goi 0.5%). CUBIC: p99 420 ms, hang doi trung gian day. Chuyen node sang BBR: p99 210 ms, throughput gan lien bang. 6 thang sau, mot cung cap dich vu giua tien hanh len CUBIC tren cung duong (bo dem sau), BBR cua chung bi che (thua van luong vi CUBIC lap day bo dem), latency tang lai. Quan he: neu chi chung dung BBR, tot; neu duong chia voi nhieu luong loss-based, can test thuc te truoc khi boom toan bo.

### Tra loi mau
"Reno va CUBIC la loss-based: chi giam toc do sau khi mat goi, nen hang doi trung gian lap day, latency tang (bufferbloat). BBR la model-based: do bang thong toi da va RTT nho nhat, gui theo BDP, khong doi mat goi -> throughput cao, latency thap, khong lam tac hang doi. Tren Linux, ops dat net.ipv4.tcp_congestion_control=bbr (hoac mac dinh CUBIC cho LAN); code Java khong chon duoc truc tiep. Nhruoc dat BBR: khi chia duong voi luong loss-based, huong chen het phu thuoc vao bo dem (bo dem ngan BBR cham het loss-based; bo dem sau CUBIC lap day bo dem chen het BBR), nen can kiem tra thuc te neu duong chung. Cho backend Java, quan trong nhat la connection pooling va keep-alive, cong thue chua dieu chinh trong code Java; app chi can khong mo qua nhieu ket noi ngan han va tat ca BDP da duoc node quan ly."

> Senior tip: Khong bo cai dat BBR va quên. Neu node chia cung dich vu loss-based, BBR co the bi cham hon CUBIC. Test bang iperf3 va ss -i (xem cwnd, rtt, delivery rate) truoc khi ap dung toan bo cluster. Cong thue chua dieu chinh trong code Java; app chi can khong mo qua nhieu ket noi ngan han va tat ca BDP da duoc node quan ly.`,

    follow: [
      'BBR lam gi khac voi CUBIC khi mang mat goi 1%, va tai sao BBR co the bi "ep domain" khi chia duong voi CUBIC?',
      'Tai sao Linux mac dinh CUBIC chu khong phai BBR, va dieu kien kernel de dung BBR la gi?',
      'Code Java co the chon thuat toan tac nghen cho moi socket khong, va neu khong thi dieu khien gi thay the?'
    ],
    tags: ['TCP', 'congestion control', 'CUBIC', 'BBR', 'Reno', 'bufferbloat', 'BDP', 'sysctl', 'Linux']
  }
);
