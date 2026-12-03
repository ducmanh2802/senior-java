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
    q: 'Service Java của bạn gọi HTTP ra ngoài không bật keep-alive, lúc cao điểm báo "Cannot assign requested address". Hãy giải thích TIME_WAIT là gì, ai giữ nó, vì sao cạn ephemeral port, và {{tcp_tw_reuse}} khác {{tcp_tw_recycle}} ở điểm nào (vì sao recycle đã bị xoá)?',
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
- **Kiểm tra kết nối**: Apache HttpClient {{setValidateAfterInactivity}}; HikariCP có {{keepaliveTime}} (Boo 3.2+ / HikariCP 5) để ping kết nối nhàn rỗi; tránh rely hoàn toàn vào TCP keepalive (mặc định 2 giờ).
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
);
