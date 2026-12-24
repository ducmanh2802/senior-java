/* Quiz topic osnet — OS & Networking cho backend. Format: AGENTS.md mục 4 (window.QUIZ). */
(window.QUIZ = window.QUIZ || []).push(
  {
    id: 'qz-osnet-001',
    topic: 'osnet',
    level: 'senior',
    q: 'Service Java của bạn gọi HTTP ra ngoài không bật keep-alive. Lúc cao điểm, ứng dụng ném BindException: "Cannot assign requested address". Điều gì đang xảy ra?',
    options: [
      'Server downstream không đủ socket trong accept queue, trả về RST khiến client không mở kết nối mới được',
      'Dải ephemeral port bị cạn do quá nhiều socket TIME_WAIT ở phía client (chủ động đóng kết nối)',
      'Firewall chặn gói SYN từ client nên kết nối không bao giờ thiết lập được',
      'Java heap đầy dẫn đến không cấp phát được buffer cho socket mới'
    ],
    answer: 1,
    explain: `**Đáp án đúng (B):** Khi client (service của bạn) chủ động đóng kết nối TCP sau mỗi request (không keep-alive), mỗi kết nối để lại một socket **TIME_WAIT** ở phía client kéo dài ~60 giây (2×MSL — MSL là thời gian sống tối đa của một gói, Linux ~30s). Mỗi socket TIME_WAIT chiếm một **ephemeral port** (cổng nguồn tạm, mặc định ~28k–32k cổng). 900 RPS × 60s = 54.000 socket > số cổng khả dụng → kernel trả **EADDRNOTAVAIL / Cannot assign requested address**. Giải pháp gốc: dùng một HTTP client singleton có connection pool + keep-alive.

**Tại sao các đáp án sai:**
- **A:** Accept queue đầy ở server khiến client **timeout** (kernel im lặng), không phải BindException.
- **C:** Firewall chặn SYN gây **connection timeout**, không phải cạn port.
- **D:** Heap đầy gây {{OutOfMemoryError}}, không liên quan đến socket/port.`
  },
  {
    id: 'qz-osnet-002',
    topic: 'osnet',
    level: 'senior',
    q: 'Tomcat báo timeout khi burst request, nhưng bạn không thấy lỗi "connection refused" ở client. Backlog (accept queue) đầy là nguyên nhân. Điều nào SAI về cơ chế này?',
    options: [
      'Khi accept queue đầy, kernel bỏ SYN hoặc ACK mới, client chỉ thấy timeout chứ không nhận RST',
      'accept-count trong Tomcat là độ dài accept queue, nhưng kernel kẹp theo net.core.somaxconn',
      'Tăng accept-count mà không tăng somaxconn sẽ giúp accept queue chứa thêm được kết nối',
      'Backlog là hàng chờ các kết nối ĐÃ bắt tay xong (ESTABLISHED) chờ app gọi accept()'
    ],
    answer: 2,
    explain: `**Đáp án đúng (C) — câu SAI:** **net.core.somaxconn** là trần cứng của kernel. Tomcat truyền accept-count khi tạo socket, nhưng kernel lấy **min(accept-count, somaxconn)**. Nếu somaxconn mặc định 128 mà accept-count 1000, accept queue thực tế vẫn chỉ 128. Tăng accept-count mà không tăng somaxconn **không có tác dụng**.

**Tại sao các đáp án khác ĐÚNG:**
- **A:** Queue đầy → kernel im lặng (drop SYN/ACK) → client retry → timeout. Không gửi RST nên không thấy "connection refused".
- **B:** Backlog thực tế = min(Tomcat accept-count, kernel somaxconn).
- **D:** Accept queue chứa kết nối đã 3-way handshake xong (ESTABLISHED) chờ app accept().`
  },
  {
    id: 'qz-osnet-003',
    topic: 'osnet',
    level: 'senior',
    multi: true,
    q: 'Service A (pool keep-alive 120s) gọi Service B qua ALB (idle timeout 60s). Request thỉnh thoảng bị "NoHttpResponseException" hoặc "Connection reset". Chọn 2 nguyên nhân/giải pháp ĐÚNG (Chọn 2):',
    options: [
      'Bật TCP keepalive mặc định 2 giờ ở OS sẽ giải quyết triệt để vấn đề này',
      'Idle timeout của pool (120s) DÀI HƠN ALB (60s) → ALB đóng socket trước, pool vẫn giữ socket "chết"',
      'Đặt pool keep-alive < ALB idle timeout (ví dụ 30–45s) để pool loại socket trước khi ALB đóng',
      'Chỉ retry request idempotent (GET) khi gặp connection reset ở lần gửi đầu tiên'
    ],
    answer: [1, 2],
    explain: `**Đáp án đúng: B, C**

**B (ĐÚNG - nguyên nhân gốc):** Pool idle timeout (120s) > ALB idle timeout (60s). ALB đóng kết nối rảnh sau 60s (gửi FIN/RST). Pool vẫn nghĩ socket sống, lấy ra dùng → gửi request → nhận RST/EOF → {{NoHttpResponseException}} / {{Connection reset}}.

**C (ĐÚNG - sửa gốc):** Nguyên tắc: **pool idle < mọi idle timeout phía sau**. Đặt pool 30–45s, bật {{validateAfterInactivity}} (Apache HttpClient) hoặc {{keepaliveTime}} (HikariCP 5+).

**Tại sao các đáp án sai:**
- **A (SAI):** TCP keepalive mặc định ~2 giờ (7200s) **quá lâu** so với ALB idle 60s. Kết nối đã bị ALB đóng từ lâu trước khi TCP keepalive probe chạy.
- **D (SAI):** Chỉ retry idempotent là đúng, nhưng đây là **hành vi client**, không phải nguyên nhân/sửa gốc. Câu hỏi hỏi nguyên nhân/giải pháp.`
  },
  {
    id: 'qz-osnet-004',
    topic: 'osnet',
    level: 'senior',
    q: 'API Java có p99 nhảy từ 5ms lên 45ms đều đặn ở các request nhỏ. tcpdump cho thấy khoảng cách ~40ms giữa gói request và ACK. Nguyên nhân là gì?',
    options: [
      'Nagle algorithm (bên gửi gộp byte nhỏ chờ ACK) + Delayed ACK (bên nhận hoãn ACK ~40ms) tạo vòng chờ nhau',
      'GC Young Generation pause 40ms do allocation rate cao',
      'Linux kernel scheduler timeslice 40ms khiến thread bị preempt',
      'Database connection pool exhausted, request chờ acquire connection 40ms'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** **Nagle** giữ byte nhỏ chờ ACK gói trước hoặc đủ MSS. **Delayed ACK** (Linux mặc định ~40ms) hoãn ACK để gộp với dữ liệu chiều ngược. Hai cơ chế "chờ nhau" tạo vòng lặp 40ms cho mỗi request nhỏ. Xác nhận bằng {{tcpdump -i any -n 'tcp port 8080' -ttt}} thấy khoảng cách ~0.040s. Giải pháp: bật {{TCP_NODELAY}} (tắt Nagle) trên socket.

**Tại sao các đáp án sai:**
- **B:** GC pause thường không đều đặn 40ms, và không liên quan đến TCP ACK timing.
- **C:** Timeslice Linux thường 1–10ms, không cố định 40ms.
- **D:** Pool exhausted gây chờ acquire, nhưng không tạo pattern 40ms đều đặn trên tcpdump.`
  },
  {
    id: 'qz-osnet-005',
    topic: 'osnet',
    level: 'senior',
    q: 'Service Java ở Singapore gọi DB ở Frankfurt (RTT ~160ms) qua VPN 500Mbps. Throughput một kết nối TCP đơn chỉ ~4Mbps. Vì sao và cách khắc phục?',
    options: [
      'VPN băng thông chỉ 500Mbps lý thuyết, throughput thực tế luôn thấp hơn do overhead',
      'JVM GC pause làm chậm application layer, không phải network',
      'PostgreSQL synchronous_commit = on gây chờ fsync mỗi transaction',
      'TCP window scaling bị tắt, window bị chặn ở 64KB. Throughput ≈ window/RTT = 64KB/0.16s ≈ 3.2Mbps. Cần bật window scaling và tăng tcp_rmem/tcp_wmem'
    ],
    answer: 3,
    explain: `**Đáp án đúng (D):** Throughput một kết nối TCP ≈ **window / RTT**. Mặc định window 64KB (nếu không bật window scaling). Với RTT 160ms: 65536B / 0.16s ≈ 409 KB/s ≈ **3.3 Mbps**. Cần **bật window scaling** (Linux mặc định bật) và **tăng tcp_rmem/tcp_wmem** (min/default/max) để window có thể mở rộng tới BDP (Bandwidth-Delay Product = 500Mbps × 0.16s ≈ 10MB). Kiểm tra bằng {{ss -i}} xem cwnd, rtt.

**Tại sao các đáp án sai:**
- **A:** 500Mbps đường truyền nhưng 1 kết nối TCP đơn bị chặn bởi window, không phải băng thông.
- **B:** GC pause ảnh hưởng latency, không giới hạn throughput network.
- **C:** synchronous_commit ảnh hưởng latency commit, không throughput network đơn thuần.`
  },
  {
    id: 'qz-osnet-006',
    topic: 'osnet',
    level: 'mid',
    q: 'Client qua VPN upload POST ~1500 byte thì treo, GET nhỏ vẫn OK. ping -M do -s 1472 tới server thất bại. Nguyên nhân là gì?',
    options: [
      'Server rate limit request POST lớn',
      'MTU tunnel/VPN nhỏ hơn 1500 byte. Gói lớn vượt MTU, DF=1, ICMP "fragmentation needed" bị firewall chặn → PMTUD hỏng → gói lớn bị drop âm thầm',
      'Java HttpClient không hỗ trợ request body > 1KB',
      'TLS record size limit 16KB bị vượt quá'
    ],
    answer: 1,
    explain: `**Đáp án đúng (B):** VPN/tunnel bọc thêm header (IPsec, WireGuard, GRE) làm **MTU hiệu dụng < 1500**. Gói POST lớn (vượt MTU) có cờ **DF=1** (Don't Fragment). Router tunnel không phân mảnh được → gửi ICMP "Fragmentation Needed". Nếu **firewall chặn ICMP**, client không bao giờ biết → PMTUD (Path MTU Discovery) hỏng → gói lớn bị drop, kết nối treo. {{ping -M do -s 1472}} test MTU (1472 + 28 header = 1500). Sửa: **MSS clamp** ({{iptables -A FORWARD -p tcp --tcp-flags SYN,RST SYN -j TCPMSS --clamp-mss-to-pmtu}}) hoặc hạ MTU interface.

**Tại sao các đáp án sai:**
- **A:** Rate limit trả 429, không treo.
- **C:** HttpClient hỗ trợ body bất kỳ kích thước.
- **D:** TLS record 16KB, POST 1500 byte xa hơn limit.`
  },
  {
    id: 'qz-osnet-007',
    topic: 'osnet',
    level: 'senior',
    multi: true,
    q: 'Service Java gọi DB (HikariCP) và HTTP (Apache HttpClient). Ba loại timeout: connect timeout, read timeout, pool acquire timeout. Chọn 2 khẳng định ĐÚNG (Chọn 2):',
    options: [
      'Read timeout ở client có thể hủy query đang chạy ở DB server',
      'Pool acquire timeout (HikariCP connectionTimeout) chặn ở giai đoạn lấy connection từ pool; thiếu thì request xếp hàng vô hạn khi pool cạn',
      'Connect timeout chặn ở giai đoạn TCP handshake (SYN → SYN-ACK); thiếu thì request treo trước khi gửi byte nào',
      'Read timeout chặn ở giai đoạn chờ response sau khi đã gửi request; thiếu thì thread kẹt vô hạn, pool dần cạn'
    ],
    answer: [2, 3],
    explain: `**Đáp án đúng: C, D**

**C:** Connect timeout giới hạn thời gian thiết lập kết nối TCP (+TLS). Thiếu → treo ở {{Socket.connect()}} nếu downstream chết/IP không route.

**D:** Read timeout (socket timeout) giới hạn thời gian chờ dữ liệu/response sau khi gửi. Thiếu → thread block vô hạn ở {{read()}}, pool/thread cạn dần, latency tăng, cuối cùng service đứng.

**Tại sao các đáp án sai:**
- **A (SAI):** Read timeout ở client **KHÔNG** hủy query ở DB. Query vẫn chạy trên server. Cần {{statement_timeout}} / {{query_timeout}} ở tầng JDBC/DB.
- **B (SAI):** HikariCP {{connectionTimeout}} **MẶC ĐỊNH 30 giây** (không phải "thiếu"). Vấn đề là **mặc định quá dài** cho API đồng bộ, nên request xếp hàng 30s khi pool cạn. Cần đặt 1–3s.`
  },
  {
    id: 'qz-osnet-008',
    topic: 'osnet',
    level: 'senior',
    q: 'Pod Java báo "Too many open files" (EMFILE). {{lsof -p 1}} cho thấy 1024 socket IPv4. Service tạo {{HttpClient.newHttpClient()}} mỗi request. Điều nào SAI?',
    options: [
      'Mỗi socket TCP là một file descriptor (fd). Rò rỉ socket khiến fd tăng tới ulimit nofile (mặc định 1024)',
      'Sửa gốc: dùng singleton HttpClient có connection pool, đóng response body đúng cách (try-with-resources)',
      'Tăng LimitNOFILE lên 65536 trong systemd/Dockerfile là giải pháp gốc triệt để',
      'EMFILE là lỗi quá nhiều fd ở mức process; ENFILE là lỗi ở mức toàn hệ thống (fs.file-max)'
    ],
    answer: 2,
    explain: `**Đáp án đúng (C) — câu SAI:** Tăng {{LimitNOFILE}} chỉ **nới biên** (workaround), **không phải sửa gốc**. Gốc là code tạo {{HttpClient}} mới mỗi request → socket không được reuse → fd rò rỉ. Phải dùng **singleton HttpClient + pool** và **đóng response body**.

**Tại sao các đáp án khác ĐÚNG:**
- **A:** Mỗi socket = 1 fd. {{ulimit -n}} (soft limit) mặc định 1024 → chạm trần → EMFILE.
- **B:** Sửa gốc: singleton client, pool, try-with-resources đóng stream/response.
- **D:** EMFILE = per-process limit. ENFILE = system-wide limit ({{fs.file-max}}). Tăng ulimit không cứu ENFILE.`
  },
  {
    id: 'qz-osnet-009',
    topic: 'osnet',
    level: 'lead',
    q: '6 Pod gRPC Java gọi service khác qua ClusterIP. {{kubectl top pods}} cho thấy 1 Pod CPU 90%, 5 Pod ~10%. Nguyên nhân và giải pháp?',
    options: [
      'L4 load balancer (kube-proxy) cân bằng theo kết nối TCP. gRPC/HTTP/2 dùng 1 kết nối dài đa luồng (multiplexing) → L4 thấy 1 kết nối → dồn toàn bộ request vào 1 Pod (sticky connection). Cần L7 LB (Envoy/Istio) hoặc client-side LB qua headless Service + round_robin',
      'Service không có readiness probe nên traffic dồn vào Pod đầu tiên sẵn sàng',
      'gRPC client mặc định dùng pick_first load balancing policy, chỉ chọn 1 backend',
      'Pod bị CPU limit throttling nên chỉ 1 Pod xử lý được request'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** **L4 LB** (kube-proxy iptables/IPVS, NLB) cân bằng theo **4-tuple (kết nối TCP)**. **gRPC/HTTP/2** giữ **1 kết nối TCP dài** và **multiplexing** nhiều request trên đó. L4 thấy "1 kết nối" → chọn **1 Pod** cho toàn bộ connection → **sticky connection**: 100% request dồn vào 1 Pod.

**Giải pháp:**
1. **L7 LB**: Envoy/Istio/ingress đọc HTTP/2 frame, route theo **từng request/stream**.
2. **Client-side LB**: **Headless Service** ({{clusterIP: None}}) trả danh sách IP Pod → gRPC client dùng {{round_robin}} name resolver tự chọn backend.

**Tại sao các đáp án sai:**
- **B:** Readiness probe ảnh hưởng có/không nhận traffic, không gây mất cân bằng trong các Pod ready.
- **C:** gRPC Java mặc định {{pick_first}} (chọn 1), nhưng vấn đề cốt lõi là **L4 LB** ép buộc 1 kết nối → 1 Pod. Dù client round_robin, L4 vẫn dồn nếu chỉ có 1 kết nối.
- **D:** Throttling làm chậm, không khiến traffic dồn vào 1 Pod.`
  },
  {
    id: 'qz-osnet-010',
    topic: 'osnet',
    level: 'senior',
    q: 'Client Java gọi API qua HTTPS. TLS 1.3 so với TLS 1.2 giảm bao nhiêu RTT cho full handshake?',
    options: [
      'TLS 1.2 cần 3 RTT, TLS 1.3 chỉ 1 RTT (giảm 2 RTT)',
      'TLS 1.2 cần 2 RTT, TLS 1.3 chỉ 1 RTT (giảm 1 RTT)',
      'Cả hai đều 1 RTT, TLS 1.3 chỉ an toàn hơn',
      'TLS 1.2 cần 1 RTT, TLS 1.3 cần 0 RTT (giảm 1 RTT)'
    ],
    answer: 1,
    explain: `**Đáp án đúng (B):** **TLS 1.2 full handshake = 2 RTT**: ClientHello → ServerHello/Cert/ServerHelloDone → ClientKeyEx/ChangeCipherSpec/Fin → Server ChangeCipherSpec/Fin.
**TLS 1.3 full handshake = 1 RTT**: ClientHello ({{key_share}}) → ServerHello/Cert/Fin ({{key_share}}). Key exchange gộp vào Hello, loại bỏ ChangeCipherSpec, chỉ 5 cipher suite AEAD.
**0-RTT** (chỉ TLS 1.3) cho phép gửi data ngay ClientHello dùng PSK, nhưng data có thể bị replay attack → chỉ dùng cho GET idempotent.

**Tại sao các đáp án sai:**
- **A:** TLS 1.2 là 2 RTT chứ không phải 3; giảm 1 RTT chứ không phải 2.
- **C:** TLS 1.2 cần 2 RTT, không phải 1; TLS 1.3 không chỉ "an toàn hơn" mà còn nhanh hơn 1 RTT.
- **D:** TLS 1.2 là 2 RTT (không phải 1); 0-RTT là chế độ tùy chọn dùng PSK, không phải full handshake mặc định.`
  },
  {
    id: 'qz-osnet-011',
    topic: 'osnet',
    level: 'senior',
    q: 'mTLS giữa 2 service Java. Service A ném "PKIX path building failed: unable to find valid certification path to requested target". Nguyên nhân phổ biến nhất?',
    options: [
      'Service A truststore (cacerts) thiếu root CA của Service B',
      'Service B dùng chứng chỉ tự ký (self-signed) mà Service A không import',
      'Service B gửi chứng chỉ leaf mà THIẾU intermediate CA trong handshake, nên JVM không nối được chain leaf → intermediate → root CA trong cacerts',
      'Hostname verification thất bại do CN/SAN không khớp'
    ],
    answer: 2,
    explain: `**Đáp án đúng (C):** **PKIX path building failed** = JVM không xây dựng được chuỗi tin cậy từ leaf cert của peer tới root CA trong {{cacerts}}. Nguyên nhân TOP 1: **peer gửi thiếu intermediate CA** (chỉ gửi leaf cert). JVM cần chain: {{leaf → intermediate(s) → root}}. Nếu handshake thiếu intermediate, JVM không tìm được issuer của leaf.

**Sửa:** Cấu hình server/client gửi **full chain** (leaf + intermediate) — Spring Boot: {{server.ssl.certificate-chain}} hoặc ghép file PEM {{leaf + intermediate}}. Root CA **không cần gửi** (peer đã có trong truststore).

**Tại sao các đáp án sai:**
- **A:** Thiếu root CA gây lỗi khác ("unable to find valid certification path to requested target" nhưng do thiếu root, ít gặp hơn vì cacerts có sẵn root CA công cộng).
- **B:** Self-signed cert cần import vào truststore, nhưng lỗi vẫn là PKIX path building — tuy nhiên thiếu intermediate là phổ biến hơn trong mTLS enterprise.
- **D:** Hostname verification fail ném {{SSLPeerUnverifiedException: hostname in certificate didn't match}}, không phải PKIX path building.`
  },
  {
    id: 'qz-osnet-012',
    topic: 'osnet',
    level: 'mid',
    q: 'Pod Java gọi service khác bằng tên ngắn {{payment}} (thay vì FQDN). Khởi động đôi khi chậm 5 giây. {{/etc/resolv.conf}} có {{ndots:5}} và 3 search domain. Vì sao?',
    options: [
      'Tên ngắn (0 dấu chấm < ndots=5) → resolver thử lần lượt 3 search domain {{payment.namespace.svc.cluster.local}}, {{payment.svc.cluster.local}}, {{payment.cluster.local}} trước khi thử tên gốc. Mỗi query có thể timeout/retry → cộng dồn 5 giây',
      'CoreDNS bị quá tải khi nhiều Pod resolve cùng lúc',
      'Java InetAddress cache DNS quá lâu (networkaddress.cache.ttl=-1)',
      'Service {{payment}} chưa sẵn sàng (endpoint không ready)'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** K8s Pod {{/etc/resolv.conf}} mặc định {{ndots:5}} và search domain: {{namespace.svc.cluster.local}}, {{svc.cluster.local}}, {{cluster.local}}. Quy tắc glibc: **tên có dấu chấm < ndots → thêm từng search domain theo thứ tự**.
Với {{payment}} (0 dấu chấm):
1. {{payment.namespace.svc.cluster.local}} → NXDOMAIN/timeout (1–2s)
2. {{payment.svc.cluster.local}} → NXDOMAIN/timeout (1–2s)
3. {{payment.cluster.local}} → NXDOMAIN/timeout (1–2s)
4. {{payment}} (gốc) → trả IP
Tổng 3–6 giây nếu các bước 1–3 timeout/retry (attempts=3, timeout=5s).

**Giải pháp:** Dùng **FQDN** ({{payment.namespace.svc.cluster.local}}) — có dấu chấm ≥ ndots → resolver thử trực tiếp. Hoặc giảm {{ndots:1}} trong {{dnsConfig}}.

**Tại sao các đáp án sai:**
- **B:** CoreDNS quá tải gây lỗi phân giải chung, không phải pattern "chậm đúng 5 giây khi dùng tên ngắn".
- **C:** Đây là caching phía JVM (xem câu về networkaddress.cache.ttl), không liên quan độ trễ do search domain.
- **D:** Endpoint không ready gây "connection refused", không phải chậm khởi động do phân giải.`
  },
  {
    id: 'qz-osnet-013',
    topic: 'osnet',
    level: 'senior',
    multi: true,
    q: 'HTTP/2 (trên TCP) vẫn bị Head-of-Line (HOL) blocking ở tầng TCP. HTTP/3 (QUIC trên UDP) giải quyết được nhờ gì? (Chọn 2)',
    options: [
      'QUIC chạy trên UDP, mỗi stream có sequence number và ACK riêng biệt. Mất gói stream 1 chỉ chặn stream 1, stream 2/3 tiếp tục xử lý',
      'HTTP/2 priority/weight có thể ưu tiên stream quan trọng, giải quyết triệt để HOL blocking ở TCP',
      'QUIC tích hợp TLS 1.3 handshake vào 1 RTT (hoặc 0-RTT), nhanh hơn HTTP/2+TLS 1.2 (3–4 RTT)',
      'QUIC dùng Connection ID thay vì 4-tuple IP:port, cho phép connection migration (WiFi↔4G) không đứt kết nối'
    ],
    answer: [0, 2],
    explain: `**Đáp án đúng: A, C**

**A:** HTTP/2 multiplexing trên **1 kết nối TCP**. TCP đảm bảo **in-order delivery**: segment mất → kernel giữ các segment sau trong buffer, chờ retransmit → **TẤT CẢ stream bị chặn** (HOL ở TCP). QUIC: mỗi stream có **riêng sequence/ACK**. Mất gói stream 1 → chỉ stream 1 chờ, stream 2/3 vẫn chạy → **không HOL**.

**C:** HTTP/3 handshake = **1 RTT** (QUIC tích hợp TLS 1.3). HTTP/1.1/2 + TLS 1.2 = 3–4 RTT. QUIC 0-RTT cho data ngay ClientHello.

**Tại sao các đáp án sai:**
- **B (SAI):** HTTP/2 priority/weight chỉ **hint** cho server, không thể vượt qua TCP in-order delivery. HOL blocking ở TCP là cơ chế bắt buộc của TCP, không giải quyết được bằng priority.
- **D (ĐÚNG về tính năng nhưng KHÔNG trả lời câu hỏi):** Connection ID/migration là tính năng **khác** của QUIC, không phải lý do giải quyết HOL blocking.`
  },
  {
    id: 'qz-osnet-014',
    topic: 'osnet',
    level: 'senior',
    q: 'Service Java trên K8s có RSS 3GB nhưng {{-Xmx2G}}. {{jcmd VM.native_memory summary}} cho thấy: Heap 2GB, Thread 300MB, Metaspace 150MB, Code Cache 100MB, Internal 400MB. Vùng nào có khả năng rò rỉ (native memory leak)?',
    options: [
      'Internal (Direct Buffers, malloc arena, Netty pooled buffers)',
      'Metaspace (class metadata leak)',
      'Code Cache (JIT compilation leak)',
      'Thread (thread leak)'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** **Internal** trong NMT bao gồm **Direct Buffers** ({{ByteBuffer.allocateDirect}}), **malloc arena** (glibc per-thread arena), **Netty pooled buffers**, **JNI allocations**. 400MB Internal bất thường cao (thường < 100–200MB) → nghi ngờ **rò rỉ Direct Buffer** (quên {{cleaner.clean()}} hoặc Netty pool không release) hoặc **malloc arena bloat** ({{MALLOC_ARENA_MAX}} quá lớn).

**Tại sao các đáp án khác ít khả năng hơn:**
- **B:** Metaspace 150MB hợp lý cho app vừa.
- **C:** Code Cache 100MB bình thường.
- **D:** Thread 300MB = 300 thread × 1MB stack, hợp lý.

**Senior tip:** Trên K8s, đặt {{memory limit}} ≥ {{Xmx / 0.7}} (chừa 30% cho native). Nếu limit=2G, Xmx=2G → chắc chắn OOMKilled do native memory.`
  },
  {
    id: 'qz-osnet-015',
    topic: 'osnet',
    level: 'senior',
    q: 'Kafka đạt throughput cực cao bằng cách tận dụng Page Cache. Điều nào SAI về Page Cache và Kafka?',
    options: [
      'Kafka ghi dữ liệu vào Page Cache (RAM) rồi trả về producer ngay. OS tự flush xuống đĩa ở background (write-back)',
      'Consumer đọc dữ liệu vừa ghi sẽ lấy từ Page Cache (RAM) chứ không đọc đĩa (zero-disk-read)',
      'Kafka tự quản lý cache trong Java Heap để tránh phụ thuộc OS Page Cache',
      'Tắt swap và để OS dùng RAM trống làm Page Cache giúp Kafka nhanh hơn'
    ],
    answer: 2,
    explain: `**Đáp án đúng (C) — câu SAI:** Kafka **KHÔNG** tự quản lý cache trong Java Heap. Kafka **đẩy gánh nặng cache cho OS Page Cache**. Đây là thiết kế cốt lõi: không tốn GC cho cache lớn, throughput hàng triệu msg/s.

**Tại sao các đáp án khác ĐÚNG:**
- **A:** Producer ghi → Page Cache → OK ngay. OS flush background (dirty page write-back).
- **B:** Consumer đọc dữ liệu mới → Kernel lấy từ Page Cache (RAM) → không chạm đĩa.
- **D:** Tắt swap, OS dùng RAM trống làm Page Cache → Kafka đọc/ghi nhanh hơn. Restart app lần 2 nhanh hơn nhờ file đã trong Page Cache.`
  },
  {
    id: 'qz-osnet-016',
    topic: 'osnet',
    level: 'senior',
    q: 'Service Java gọi API đối tác qua hostname (DNS công khai). Đối tác failover đổi IP, bản ghi DNS có TTL 30s, nhưng Pod của bạn vẫn gọi IP cũ hàng phút rồi mới cập nhật. Vì sao?',
    options: [
      'CoreDNS trong cluster cache bản ghi quá lâu, bỏ qua TTL',
      'kube-proxy giữ conntrack cũ nên không đổi đích',
      'ClusterIP của Service Kubernetes giữ nguyên IP nên client không cần phân giải lại',
      'JVM cache địa chỉ đã phân giải (InetAddress): mặc định networkaddress.cache.ttl=-1 khi không có security manager, nên không hỏi lại DNS trong suốt vòng đời process'
    ],
    answer: 3,
    explain: `**Đáp án đúng (D):** Mặc định trong JDK, khi **không** cài security manager, {{networkaddress.cache.ttl=-1}} nghĩa là **cache vĩnh viễn** địa chỉ đã phân giải. {{InetAddress.getByName()}} chỉ hỏi DNS **một lần**, sau đó JVM trả IP cũ từ cache mãi cho tới khi restart → không tôn trọng TTL 30s của DNS. Đây là bẫy kinh điển khi downstream failover.

**Sửa:** đặt {{networkaddress.cache.ttl=30}} (giây) qua {{$JAVA_HOME/conf/security}} hoặc {{java.security}}, hoặc dùng thư viện client tự resolve lại theo TTL; với K8s nên dùng FQDN + service discovery thay vì cache cứng.

**Tại sao các đáp án sai:**
- **A:** CoreDNS tôn trọng TTL; vấn đề nằm ở **client JVM không hỏi lại**, không phải DNS server.
- **B:** conntrack chỉ giữ **các kết nối đang mở**; khi client mở kết nối **mới** tới hostname, nó vẫn dùng IP cũ từ cache JVM.
- **C:** Đúng là ClusterIP ổn định, nhưng tình huống ở đây là **hostname công khai của đối tác**, không phải ClusterIP.`
  },
  {
    id: 'qz-osnet-017',
    topic: 'osnet',
    level: 'senior',
    multi: true,
    q: 'Blocking I/O vs Non-blocking I/O (epoll) và Virtual Thread. (Chọn 2)',
    options: [
      'Virtual Thread trong Java 21 thay thế hoàn toàn Netty cho mọi trường hợp (gateway, proxy, broker)',
      'Blocking I/O (Java IO) dùng mô hình 1 thread/1 connection: thread block cứng khi chờ đọc, giới hạn scale bởi ulimit thread',
      'Virtual Thread dùng NIO/epoll bên dưới: khi VT gọi read(), JVM đăng ký socket với Selector nội bộ, unmount VT, mount lại khi có data',
      'Netty dùng NIO + epoll: 1 Event Loop thread quản lý hàng nghìn connection, chỉ xử lý khi có event (data sẵn sàng)'
    ],
    answer: [1, 3],
    explain: `**Đáp án đúng: B, D**

**B:** Blocking I/O = 1 thread cho 1 kết nối. Thread block ở {{read()}} syscall → kernel thread bị chiếm. Giới hạn vài nghìn thread (ulimit, RAM stack).

**D:** Netty NIO + epoll: **Event Loop** (1 thread/core) quản lý hàng vạn connection qua {{epoll_wait()}}. Chỉ chạy khi có event → ít context switch, scale tốt.

**Tại sao các đáp án sai:**
- **A (SAI):** Virtual Thread **KHÔNG** thay thế Netty cho middleware (gateway, proxy, broker). Netty tối ưu sâu hơn ở **Memory (Direct Buffer pooling)**, giảm thiểu stack switching. VT tốt cho app web thông thường.
- **C (SAI - chi tiết sai):** VT dùng **Selector/epoll nội bộ**, nhưng **không unmount/mount tại mỗi {{read()}}**. JVM dùng **continuation** để park VT khi block I/O, carrier thread rảnh chạy VT khác. Mount/unmount chỉ xảy ra khi VT park/unpark, không phải mỗi syscall.`
  },
  {
    id: 'qz-osnet-018',
    topic: 'osnet',
    level: 'senior',
    q: 'Pod Java bị chết exit code 137, log app KHÔNG có OutOfMemoryError stack trace. {{dmesg}} hiện: "Killed process 1234 (java) total-vm:5G, anon-rss:2G". Điều gì xảy ra?',
    options: [
      'Linux OOM Killer giết process do container vượt memory limit (hoặc RAM host cạn). Exit code 137 = 128 + SIGKILL(9). JVM không kịp ghi log',
      'JVM ném OutOfMemoryError nhưng log bị mất do disk full',
      'Kubernetes liveness probe fail restart pod',
      'Java Heap đầy, GC không dọn được, JVM tự kill process'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** **OOM Killer (Kernel)** ≠ **OutOfMemoryError (JVM)**.
- **OOME**: JVM ném khi Heap đầy → CÓ stack trace, CÓ heap dump ({{-XX:+HeapDumpOnOutOfMemoryError}}).
- **OOM Killer**: Kernel thấy RAM host cạn HOẶC container vượt {{memory limit}} → gửi **SIGKILL (9)** → process chết **ngay lập tức**, không kịp ghi log. Exit code = **128 + 9 = 137**. {{dmesg}} ghi "Killed process ...".

**Triệu chứng:** Log app trống, {{dmesg}} có "oom-killer", exit code 137, {{anon-rss}} (RAM thực: Heap + Native) thường > limit container.

**Sửa:** Đặt {{Xmx}} ≤ 70-75% {{memory limit}} (chừa cho native: Metaspace, Thread, Direct Buffer...).

**Tại sao các đáp án sai:**
- **B:** OOME **luôn** có stack trace; mất log do disk full không khớp với "Killed process" trong dmesg.
- **C:** Liveness probe fail trả exit code khác (thường 143 = SIGTERM), không phải 137, và không có "Killed process" trong dmesg.
- **D:** JVM **không** tự kill process khi Heap đầy; nó ném OOME. Việc kill là của **kernel**.`
  },
  {
    id: 'qz-osnet-019',
    topic: 'osnet',
    level: 'lead',
    q: 'Service Java trên K8s CPU limit=1 core, 10 thread xử lý request. p99 latency tăng vọt +90ms định kỳ, nhưng CPU usage trung bình chỉ 10%. {{cat /sys/fs/cgroup/cpu.stat}} cho thấy {{throttled_time}} tăng nhanh. Nguyên nhân?',
    options: [
      'GC pause 90ms do allocation rate cao',
      'Context switch quá nhiều giữa 10 thread',
      'Network latency spike 90ms',
      'CPU Throttling: 10 thread cùng chạy hết 10 core thật → dùng hết quota 100ms/100ms period trong 10ms → OS pause app 90ms còn lại. p99 cộng thêm 90ms'
    ],
    answer: 3,
    explain: `**Đáp án đúng (D):** **Cgroups CPU quota**: limit=1 core = 100ms quota mỗi 100ms period (mặc định CFS period).
- 10 thread cùng chạy trên 10 core thật của host → 10ms thực = 100ms CPU time → **hết quota sau 10ms**.
- OS **throttling**: pause toàn bộ cgroup 90ms còn lại của period.
- Request tới trong 90ms bị đợi → **p99 +90ms**.
- CPU usage trung bình = 10ms/100ms = **10%** (trông thấp nhưng latency cao).

**Kiểm tra:** {{cat /sys/fs/cgroup/cpu.stat}} → {{throttled_time}} tăng nhanh.

**Sửa:** Tăng CPU limit, hoặc giảm thread pool, hoặc dùng {{-XX:ActiveProcessorCount=1}} để JVM tự hạn chế parallelism. Best practice cho service latency-sensitive: **chỉ đặt CPU request, KHÔNG đặt CPU limit** (cho burst dùng CPU nhàn rỗi).

**Tại sao các đáp án sai:**
- **A:** GC pause không lặp đều 90ms và không làm {{throttled_time}} tăng.
- **B:** Context switch làm tăng CPU usage, không phải CPU usage 10% + throttling.
- **C:** Network spike không liên quan {{cpu.stat}}.`
  },
  {
    id: 'qz-osnet-020',
    topic: 'osnet',
    level: 'senior',
    multi: true,
    q: 'Swap là "nụ hôn tử thần" cho GC Java. (Chọn 2)',
    options: [
      'GC quét toàn bộ heap để tìm object chết. Nếu heap page nằm trên Swap (đĩa), mỗi truy cập gây Page Fault → OS nạp từ đĩa (ms) thay vì RAM (ns) → STW kéo dài từ ms lên giây/phút',
      'vmstat cột si (swap-in) / so (swap-out) > 0 nghĩa là hệ thống đang tráo đổi bộ nhớ. Nếu tăng liên tục khi app chậm → Swap là thủ phạm',
      'Kubernetes yêu cầu bật Swap trên Node để tránh OOMKilled khi RAM đầy',
      'Minor GC (Young Gen) an toàn với Swap vì chỉ quét vùng nhỏ; chỉ Major GC (Old Gen) mới bị ảnh hưởng'
    ],
    answer: [0, 1],
    explain: `**Đáp án đúng: A, B**

**A:** GC (G1, CMS, ZGC, Shenandoah) phải **duyệt qua nhiều vùng nhớ**. Nếu page ở Swap → **Major Page Fault** → CPU đợi OS đọc đĩa (chậm 10⁵–10⁶ lần RAM) → **STW kéo dài cực kỳ** → app đóng băng.

**B:** {{vmstat 1}} cột **si** (swap-in: đĩa→RAM) / **so** (swap-out: RAM→đĩa). > 0 và tăng liên tục = đang tráo đổi. Khi app chậm + si/so cao → Swap là nguyên nhân.

**Tại sao các đáp án sai:**
- **C (SAI):** K8s **BẮT BUỘC TẮT SWAP** trên Node ({{swapoff -a}}). Swap làm GC không xác định, phá vỡ QoS guarantee. K8s 1.22+ từ chối start kubelet nếu swap bật.
- **D (SAI):** **Cả Minor và Major GC** đều bị ảnh hưởng. Young Gen cũng có thể bị swap out nếu OS under memory pressure. Không có GC nào "an toàn" với Swap.`
  },
  {
    id: 'qz-osnet-021',
    topic: 'osnet',
    level: 'senior',
    q: 'Public API bị SYN flood: hàng nghìn SYN/giây từ IP giả, server chấp nhận kết nối nửa chừng (SYN_RECV) cho đến khi backlog đầy, service sập. Kernel Linux có cơ chế gì tự động bật để bảo vệ?',
    options: [
      'SYN cookies: server không cấp bộ nhớ cho SYN_RECV, mã hóa trạng thái vào ISN của SYN-ACK, chỉ phân bổ resource khi nhận ACK hợp lệ',
      'TCP Fast Open: cho phép data trong SYN, giảm 1 RTT nhưng không chống flood',
      'net.ipv4.tcp_max_syn_backlog: tăng hàng chờ SYN_RECV lên 65535 để chứa hết flood',
      'net.ipv4.tcp_synack_retries: giảm số lần retry SYN-ACK để giải phóng slot nhanh hơn'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** **SYN cookies** là cơ chế kernel (bật qua {{net.ipv4.tcp_syncookies=1}}) tự kích hoạt khi hàng chờ SYN_RECV ({{tcp_max_syn_backlog}}) đầy. Thay vì lưu state tốn RAM cho mỗi nửa kết nối, server tính **ISN (Initial Sequence Number)** của SYN-ACK như một **cookie** chứa: timestamp, MSS, window scale, hash của 4-tuple. Chỉ khi client trả ACK đúng (verify cookie) kernel mới tạo socket đầy đủ. Không tốn memory per SYN_RECV -> chống flood hiệu quả.

**Tại sao các đáp án sai:**
- **B:** TCP Fast Open (TFO) mục đích **giảm latency** (data trong SYN), không phải chống flood. TFO thậm chí làm tăng bề mặt tấn công nếu không cẩn thận.
- **C:** Tăng {{tcp_max_syn_backlog}} chỉ dời ngưỡng đầy, attacker vẫn có thể gửi nhiều hơn. Không giải quyết gốc: cấp phát memory cho mỗi SYN_RECV.
- **D:** Giảm {{tcp_synack_retries}} (mặc định 5) chỉ làm timeout nhanh hơn, không ngăn chặn việc flood lấp đầy backlog trong cửa sổ retry.`
  },
  {
    id: 'qz-osnet-022',
    topic: 'osnet',
    level: 'senior',
    q: 'Server Java (Tomcat) chủ động đóng kết nối HTTP keep-alive sau 20s idle (server-side close). Burst traffic khiến server ném "Address already in use" khi restart, dù {{SO_REUSEADDR}} đã bật. Vì sao và giải pháp?',
    options: [
      'Client chủ động đóng trước -> client bị TIME_WAIT, không liên quan server restart',
      'Server chủ động đóng -> **server** rơi vào TIME_WAIT. {{SO_REUSEADDR}} cho phép bind lại port trong TIME_WAIT, NHƯNG chỉ an toàn khi **không** còn kết nối ESTABLISHED cũ. Burst traffic để lại nhiều ESTABLISHED -> bind fail. Cần {{SO_REUSEPORT}} (Linux 3.9+) để nhiều socket chia sẻ port',
      'TIME_WAIT chỉ xảy ra ở phía chủ động đóng. Server dùng {{SO_LINGER}} với l_onoff=1, l_linger=0 để gửi RST thay FIN, bỏ qua TIME_WAIT',
      'Tomcat {{acceptCount}} quá nhỏ khiến backlog đầy, client retry tạo storm kết nối'
    ],
    answer: 1,
    explain: `**Đáp án đúng (B):** Khi **server** chủ động đóng (Tomcat idle timeout), **server** mới rơi vào **TIME_WAIT** (khác với câu 001 nơi client đóng). {{SO_REUSEADDR}} cho phép {{bind()}} port đang TIME_WAIT, **NHƯNG** kernel kiểm tra: chỉ cho phép nếu **không có socket nào ở trạng thái ESTABLISHED** trên port đó. Burst traffic để lại hàng nghìn ESTABLISHED -> {{bind()}} vẫn fail "Address already in use".

**Giải pháp:** {{SO_REUSEPORT}} (Linux 3.9+, {{socket option SO_REUSEPORT}}). Cho phép **nhiều socket listen cùng port**, kernel phân phối connection qua hash 4-tuple. Restart: process mới tạo socket {{SO_REUSEPORT}}, bind OK ngay, kernel chuyển traffic sang process mới dần. Tomcat 9+ hỗ trợ qua {{reusePort}} attribute.

**Tại sao các đáp án sai:**
- **A:** Sai phía bị TIME_WAIT. Server đóng chủ động -> server TIME_WAIT.
- **C:** {{SO_LINGER}} l_linger=0 (hard close/RST) **được khuyên không dùng** cho HTTP: client thấy connection reset, body bị cắt, idempotent retry cũng nguy hiểm. Chỉ dùng cho dữ liệu không quan trọng.
- **D:** acceptCount/backlog liên quan connection refused, không phải bind fail khi restart.`
  },
  {
    id: 'qz-osnet-023',
    topic: 'osnet',
    level: 'senior',
    multi: true,
    q: 'TLS 1.3 0-RTT cho phép gửi data ngay ClientHello (dùng PSK từ session trước). Rủi ro và cách giảm thiểu? (Chọn 2)',
    options: [
      'Replay attack: attacker bắt gói 0-RTT, phát lại -> server xử lý trùng request (ví dụ charge tiền 2 lần). Chỉ dùng 0-RTT cho request **idempotent** (GET, PUT cập nhật toàn bộ)',
      '0-RTT data được mã hóa bằng key derive từ PSK, attacker không giải mã được -> an toàn tuyệt đối',
      'Server có thể từ chối 0-RTT (gửi {{HelloRetryRequest}} hoặc không ack early data) nếu nhận thấy replay hoặc policy cấm',
      'Client phải gửi {{early_data}} extension trong ClientHello; server bật {{SSL_SESSION_CACHE_MODE}} để hỗ trợ'
    ],
    answer: [0, 2],
    explain: `**Đáp án đúng: A, C**

**A:** **Replay attack** là rủi ro lớn nhất 0-RTT. Data 0-RTT **không có forward secrecy** (dùng PSK cũ). Attacker sniff gói 0-RTT -> replay -> server có thể xử lý lại. RFC 8446 §8: **CHỈ dùng 0-RTT cho request idempotent** (GET, HEAD, PUT idempotent). POST, PATCH, DELETE **KHÔNG** được dùng 0-RTT.

**C:** Server có quyền **từ chối 0-RTT** (không ack early data) hoặc yêu cầu full handshake qua {{HelloRetryRequest}}. Spring Boot: {{server.ssl.enabled-protocols=TLSv1.3}} + custom {{SSLParameters}} set {{setUseClientMode(false)}} / {{setWantClientAuth}}; hoặc dùng {{SSLEngine}} kiểm tra {{getHandshakeSession().getPacketBuffer()}}.

**Tại sao các đáp án sai:**
- **B (SAI):** 0-RTT data **CÓ THỂ** bị replay. Mã hóa không ngăn replay; nó chỉ đảm bảo confidentiality/integrity. Forward secrecy **không có** cho 0-RTT.
- **D (SAI chi tiết):** {{early_data}} extension là của **client** (đúng), nhưng {{SSL_SESSION_CACHE_MODE}} là khái niệm OpenSSL/Java JSSE session cache, không phải cấu hình bật 0-RTT. Server bật 0-RTT qua {{SSLParameters.setAllowEarlyData(true)}} (Java 13+) hoặc config TLS 1.3 ticket.`
  },
  {
    id: 'qz-osnet-024',
    topic: 'osnet',
    level: 'senior',
    q: 'Mobile app dùng gRPC (HTTP/2) qua WiFi, chuyển sang 4G mid-call. Kết nối đứt vì IP client đổi. HTTP/3 (QUIC) giải quyết thế nào?',
    options: [
      'QUIC dùng **Connection ID (CID)** 64-bit (hoặc dài hơn) thay vì 4-tuple IP:port. Khi IP/port đổi, client/server dùng CID nhận diện connection, không cần handshake lại',
      'QUIC chạy trên UDP, UDP không có connection state nên IP đổi không ảnh hưởng',
      'HTTP/3 dùng TLS 1.3 session resumption (PSK) handshake 0-RTT ngay khi IP đổi',
      'HTTP/3 multiplexing stream riêng cho từng network interface'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** **Connection ID (CID)** là innovation cốt lõi của QUIC. TCP/HTTP/2 nhận diện connection bằng **4-tuple (srcIP, srcPort, dstIP, dstPort)**. Đổi network -> IP/port đổi -> 4-tuple đổi -> connection đứt.

QUIC: **Connection ID** (do endpoint sinh, thường 8-20 byte) gắn trong **mỗi packet header**. Endpoint dùng CID để lookup connection state. Khi client đổi WiFi->4G, IP/port thay đổi, nhưng **CID giữ nguyên** -> server nhận packet mới, tra CID thấy connection cũ -> tiếp tục xử lý stream, **không handshake lại**. Migration hoàn tất trong 1 RTT (path validation).

**Tại sao các đáp án sai:**
- **B:** UDP không có state **kernel**, nhưng **QUIC user-space** vẫn có connection state. Nếu không có CID, QUIC cũng sẽ đứt khi 4-tuple đổi.
- **C:** 0-RTT resumption nhanh hơn full handshake, nhưng vẫn cần 1 RTT (ClientHello + data) và **chỉ dùng cho data idempotent**. CID migration **không cần handshake**, data in-flight tiếp tục.
- **D:** Multiplexing stream là feature HTTP/2/3 chung, không liên quan network migration.`
  },
  {
    id: 'qz-osnet-025',
    topic: 'osnet',
    level: 'mid',
    q: 'Service Java resolve hostname {{payment.service.consul}} trả NXDOMAIN (service chưa đăng ký). Vài phút sau service lên, nhưng app vẫn ném UnknownHostException. {{networkaddress.cache.ttl=30}} đã đặt. Nguyên nhân?',
    options: [
      'JVM cache **negative DNS** (NXDOMAIN) riêng biệt qua {{networkaddress.cache.negative.ttl}}, mặc định 10s (có SecurityManager) hoặc vĩnh viễn (không SecurityManager). Cần đặt {{networkaddress.cache.negative.ttl=30}}',
      'Consul DNS TTL quá cao, JVM tôn trọng TTL từ server',
      'Java InetAddress cache chỉ áp dụng cho A record, không áp dụng cho SRV record Consul dùng',
      'Pod /etc/resolv.conf {{ndots:5}} khiến resolve chậm, không phải cache'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** JVM có **2 cache DNS riêng biệt**:
- **Positive cache** (IP tìm thấy): {{networkaddress.cache.ttl}} (mặc định -1 vĩnh viễn nếu không SecurityManager).
- **Negative cache** (NXDOMAIN/timeout): {{networkaddress.cache.negative.ttl}} (mặc định **10 giây** nếu có SecurityManager, **vĩnh viễn (-1)** nếu **không** SecurityManager -- giống positive).

Câu hỏi: {{networkaddress.cache.ttl=30}} đã đặt -> positive cache 30s. Nhưng **negative cache** vẫn mặc định (10s hoặc vĩnh viễn). Nếu resolve lúc service down -> NXDOMAIN bị cache -> service lên sau đó app vẫn fail cho đến negative TTL hết.

**Sửa:** Đặt **cả hai**: {{networkaddress.cache.ttl=30}} và {{networkaddress.cache.negative.ttl=30}} (hoặc 0 để tắt negative cache).

**Tại sao các đáp án sai:**
- **B:** JVM **không** tôn trọng TTL từ DNS response cho negative cache (NXDOMAIN thường không có TTL hữu ích). Negative TTL do JVM tự quản.
- **C:** InetAddress cache áp dụng cho **tất cả** lookup (A, AAAA, SRV... qua {{InetAddress.getAllByName}}).
- **D:** {{ndots}} gây chậm lần resolve đầu, không gây cache sai sau khi đã resolve xong.`
  },
  {
    id: 'qz-osnet-026',
    topic: 'osnet',
    level: 'senior',
    multi: true,
    q: 'epoll edge-triggered (ET) vs level-triggered (LT). Thundering herd khi nhiều thread wait trên cùng listen socket. (Chọn 2)',
    options: [
      'LT: kernel báo event **khi buffer CÒN data**. Thread đọc một phần, buffer vẫn có data -> kernel báo lại ngay -> busy loop nếu không đọc hết. ET: chỉ báo **khi trạng thái THAY ĐỔI** (rỗng->có data), phải đọc hết (EAGAIN) mới được báo lần sau',
      'Thundering herd: nhiều worker thread block ở {{epoll_wait}} trên cùng listen socket. Kernel đánh thức **TẤT CẢ** thread khi có connection mới -> context storm. Linux 4.5+ {{EPOLLEXCLUSIVE}} đánh thức **CHỈ 1** thread',
      'ET hiệu quả hơn LT cho mọi trường hợp, nên luôn dùng ET',
      '{{EPOLLONESHOT}} tự động disable event sau khi báo, thread phải {{epoll_ctl(EPOLL_CTL_MOD)}} bật lại. Dùng cho load balancing thủ công, không liên quan thundering herd'
    ],
    answer: [0, 1],
    explain: `**Đáp án đúng: A, B**

**A:** **LT (mặc định)**: "báo khi có data". Nếu đọc không hết -> kernel báo lại ngay lập tức -> có thể busy loop. **ET**: "báo khi chuyển từ rỗng sang có data". Phải đọc trong loop cho đến {{EAGAIN}} ({{read()}} trả -1, errno=EAGAIN) mới chắc chắn buffer rỗng -> kernel mới báo lần sau khi có data mới. ET phức tạp hơn nhưng ít syscall hơn khi traffic cao.

**B:** **Thundering herd** trên listen socket: nhiều thread {{epoll_wait}} -> kernel wake all -> chỉ 1 thread {{accept()}} thành công, các thread còn lại wake lên rồi sleep lại -> lãng phí CPU. **{{EPOLLEXCLUSIVE}}** (Linux 4.5+): flag cho {{epoll_ctl}} add listen socket -> kernel **chỉ wake 1 thread** ngẫu nhiên. Netty/Jetty/Tomcat NIO dùng flag này.

**Tại sao các đáp án sai:**
- **C (SAI):** ET **không** luôn tốt hơn. ET dễ bug (quên đọc hết -> miss event), khó debug. LT an toàn hơn, đủ nhanh cho hầu hết app. Netty mặc định LT.
- **D (SAI phân loại):** {{EPOLLONESHOT}} **LIÊN QUAN** thundering herd: dùng cho **worker socket** (đã accept) để đảm bảo chỉ 1 thread xử lý 1 connection tại một thời điểm. Câu nói "không liên quan" là sai.`
  },
  {
    id: 'qz-osnet-027',
    topic: 'osnet',
    level: 'senior',
    q: 'cgroups v2: {{memory.high}} vs {{memory.max}}. Service Java {{-Xmx4G}} chạy trong container {{memory.max=5G}}. Dưới memory pressure, app bị throttle (CPU drop) nhưng KHÔNG bị OOMKilled. Tại sao?',
    options: [
      '{{memory.max}} là hard limit (OOMKilled), {{memory.high}} là soft limit (throttle/reclaim). Container có set {{memory.high=4.5G}} < {{memory.max}}. Khi usage > high, kernel reclaim page cache/throttle allocation -> app chậm mà không chết',
      'JVM GC tự dọn dẹp khi gần limit, tránh OOM',
      '{{memory.max=5G}} chỉ limit RSS, Java Heap (Xmx=4G) + Metaspace + Thread + Direct Buffer = 4.8G < 5G -> an toàn',
      'Kernel OOM killer tắt trong cgroups v2'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** cgroups v2 có **2 ngưỡng memory**:
- **memory.max** (trước v1: memory.limit_in_bytes): **hard limit**. Vượt -> **OOMKilled** (SIGKILL).
- **memory.high** (mới v2): **soft limit**. Vượt -> kernel **throttle** (chậm allocation, reclaim page cache, swap nếu bật) -> process chạy chậm (CPU drop do page fault/reclaim) nhưng **KHÔNG bị kill**.

Câu hỏi: {{memory.high=4.5G}} < {{memory.max=5G}}. App dùng ~4.8G (Heap 4G + native) -> vượt **high** -> kernel reclaim/throttle -> latency tăng, CPU drop. Chưa chạm **max** -> không OOMKill.

**Best practice:** Set {{memory.high}} = 80-90% {{memory.max}}. Dùng {{memory.high}} làm "cảnh báo sớm", {{memory.max}} làm "an toàn cuối".

**Tại sao các đáp án sai:**
- **B:** GC không biết cgroups limit. JVM 8u191+ có {{-XX:+UseContainerSupport}} đọc cgroups limit set Xmx tự động, nhưng GC **không** chủ động dọn khi gần high.
- **C:** {{memory.max}} limit **tổng memory cgroup** (RSS + page cache + kernel stack...), không chỉ RSS. 4.8G > 4.5G (high) -> throttle.
- **D:** OOM killer **vẫn hoạt động** ở max.`
  },
  {
    id: 'qz-osnet-028',
    topic: 'osnet',
    level: 'senior',
    multi: true,
    q: 'Kafka/Netty dùng zero-copy ({{sendfile}}, {{FileChannel.transferTo}}) để đẩy data từ page cache ra network card. Điều nào ĐÚNG? (Chọn 2)',
    options: [
      '{{sendfile}} (Linux) copy data **page cache -> socket buffer** trong kernel space, **không copy qua user space**. Giảm 2 lần copy (disk->kernel->user->kernel->NIC) còn 1 lần (disk->kernel->NIC). Cần file descriptor hỗ trợ mmap (regular file, không pipe/socket)',
      '{{FileChannel.transferTo}} trong Java luôn dùng sendfile syscall, không fallback',
      'Zero-copy **bỏ qua page cache**, đọc thẳng từ đĩa qua DMA -> NIC',
      'Kafka {{log.flush.interval.messages}} kiểm soát flush page cache xuống đĩa. Đặt lớn (vd 10000) tận dụng page cache làm buffer, throughput cao, nhưng crash mất data chưa flush'
    ],
    answer: [0, 3],
    explain: `**Đáp án đúng: A, D**

**A:** **Zero-copy** = tránh copy qua user space. Traditional: {{read()}} (disk->kernel->user) + {{write()}} (user->kernel->NIC) = **4 copy, 2 context switch**. {{sendfile}}: kernel **page cache -> socket buffer** (DMA) -> NIC = **2 copy (disk->page cache, page cache->NIC), 0 user copy, 1 context switch**. Yêu cầu: **source fd phải là regular file** (hỗ trợ mmap), destination fd là socket. Pipe/socket không dùng được sendfile (dùng {{splice}}).

**D:** Kafka config {{log.flush.interval.messages}} (mặc định 10000) = số message trước khi **fsync** (flush page cache -> disk). Lớn hơn -> tận dụng page cache làm write buffer -> throughput cao, latency thấp. **Trade-off**: crash/power loss -> data trong page cache chưa flush **mất**. Production thường dùng replication factor 3 + {{min.insync.replicas=2}} để bù, chấp nhận flush interval lớn.

**Tại sao các đáp án sai:**
- **B (SAI):** {{FileChannel.transferTo}} **thử** sendfile, nhưng **fallback** sang read/write loop nếu: file không hỗ trợ mmap, offset/size lớn, hoặc OS không hỗ trợ. Không "luôn dùng".
- **C (SAI):** Zero-copy **VẪN DÙNG PAGE CACHE**. Data từ đĩa trước được load vào page cache (read-ahead hoặc đọc trước). sendfile lấy từ page cache. Không "bỏ qua page cache".`
  },
  {
    id: 'qz-osnet-029',
    topic: 'osnet',
    level: 'mid',
    q: 'Container Java {{-Xmx2G}} limit CPU=2 core, memory=4G. Host 32 core. {{top}} trong container thấy load average 15.0, CPU usage 200%. Giải thích?',
    options: [
      'Load average trong container **đọc từ host** (/proc/loadavg), không namespace. Host 32 core, load 15 = bình thường. CPU 200% = 2 core full (container thấy 2 core)',
      'cgroups CPU limit sai, container dùng 15 core thật',
      'Java {{-XX:ActiveProcessorCount}} mặc định đọc host core (32), tạo 32 GC thread -> load 15',
      'Container thấy load average của cgroup (cpu.stat), 15 nghĩa là 15 thread runnable trong cgroup'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** **Load average (/proc/loadavg) không được namespace** trong container (trừ khi dùng {{lxcfs}} hoặc cgroup v2 {{cpu.pressure}}). Container đọc **host load average**. Host 32 core, load 15 = **15 runnable task trung bình** trên 32 core -> **bình thường** (load < core count).

**CPU usage 200%**: Trong container, {{top}}/{{htop}} hiển thị %CPU theo **container CPU quota**. Limit=2 core = 200% max. Container dùng đủ quota -> hiển thị 200%.

**Bẫy:** Dev thấy load 15 trong container 2-core -> hoảng "quá tải". Thực tế load 15 là của **host 32-core**. Container chỉ bị throttle nếu quota hết (xem câu 019).

**Senior tip:** Để monitor đúng trong container: dùng **cgroup v2 PSI (Pressure Stall Information)** {{/proc/pressure/cpu}} (some/full avg10/avg60/avg300) -- nó **namespace-aware**, phản ánh thực tế cgroup bị stall. Hoặc {{cat /sys/fs/cgroup/cpu.stat}} xem {{throttled_time}}.

**Tại sao các đáp án sai:**
- **B:** cgroups quota enforce cứng, container không thể dùng > 2 core.
- **C:** {{-XX:ActiveProcessorCount}} mặc định **đọc cgroups limit** (từ JDK 10, {{UseContainerSupport}}), không đọc host core. Nếu container limit 2 core -> ActiveProcessorCount=2.
- **D:** Load average không phải từ cpu.stat. cpu.stat có {{throttled_time}}, {{nr_periods}}... không có load avg.`
  },
  {
    id: 'qz-osnet-030',
    topic: 'osnet',
    level: 'senior',
    q: 'Service A (Java, HttpClient pool keep-alive 60s) gọi Service B (Nginx proxy_read_timeout 30s). Request thỉnh thoảng fail "Connection reset by peer" hoặc "Broken pipe". Nguyên nhân và sửa?',
    options: [
      'Nginx {{proxy_read_timeout}} chỉ áp dụng cho **upstream response** (đọc từ backend), không đóng client connection. Vấn đề là **Nginx {{keepalive_timeout}} (mặc định 75s) > HttpClient pool (60s)** -> client đóng trước, Nginx vẫn giữ -> request sau client dùng socket "chết"',
      'HttpClient pool keep-alive (60s) > Nginx {{keepalive_timeout}} (mặc định 75s? sai, Nginx default keepalive_timeout 75s). Thực ra: **Nginx {{keepalive_timeout}} mặc định 75s, NHƯNG {{proxy_read_timeout}} 30s đóng connection nếu upstream không trả data trong 30s**. Request lâu > 30s -> Nginx đóng -> client pool còn giữ socket -> fail',
      'TCP keepalive (OS) mặc định 2h không can thiệp. Cần bật {{TCP_NODELAY}}',
      'Service B không hỗ trợ HTTP/1.1 keep-alive, chỉ HTTP/1.0'
    ],
    answer: 1,
    explain: `**Đáp án đúng (B):** **Nginx có 2 timeout dễ nhầm lẫn:**
- **{{keepalive_timeout}} (mặc định 75s)**: giữ connection **rảnh** (idle) giữa client <-> Nginx.
- **{{proxy_read_timeout}} (mặc định 60s, câu hỏi đặt 30s)**: timeout **đọc response từ upstream** (Nginx -> Service B backend). Nếu upstream không gửi byte nào trong 30s -> Nginx **đóng connection client** (gửi FIN/RST).

Câu hỏi: Request xử lý > 30s (slow query, external call) -> Nginx proxy_read_timeout hết -> Nginx đóng connection client. HttpClient pool **vẫn nghĩ socket sống** (pool keep-alive 60s > 30s) -> request sau lấy socket "chết" -> {{Connection reset}} / {{Broken pipe}}.

**Sửa:** Nguyên tắc **pool keep-alive < TẤT CẢ idle timeout phía sau**. Đặt HttpClient pool **< 30s** (vd 20-25s). Hoặc tăng Nginx {{proxy_read_timeout}} >= pool keep-alive (nhưng tăng timeout upstream có rủi ro resource exhaustion).

**Tại sao các đáp án sai:**
- **A (SAI logic):** {{proxy_read_timeout}} **CÓ** đóng client connection khi upstream im lặng. {{keepalive_timeout}} 75s > 60s đúng, nhưng không phải nguyên nhân case "request lâu > 30s".
- **C:** TCP keepalive 2h quá lâu so với mọi application timeout.
- **D:** Nginx hỗ trợ HTTP/1.1 keep-alive mặc định.`
  },
  {
    id: 'qz-osnet-031',
    topic: 'osnet',
    level: 'senior',
    q: 'Service Java giữ HTTP keep-alive pool 60s. Bạn bật TCP keepalive ({{tcp_keepalive_time=30}}, {{tcp_keepalive_intvl=10}}, {{tcp_keepalive_probes=3}}) hy vọng phát hiện socket chết sớm hơn. Vì sao điều này KHÔNG giải quyết vấn đề "connection reset" do middleware (ALB/Nginx) idle timeout 30s?',
    options: [
      'TCP keepalive chạy ở tầng kernel, chỉ kiểm tra **đường truyền còn sống** (cáp, router), không biết middleware đã đóng connection gracefully (FIN/RST) ở tầng ứng dụng',
      'TCP keepalive probe interval 10s quá thô, middleware timeout 30s đã đóng trước khi probe kịp chạy',
      'Java HttpClient không đọc socket option TCP keepalive, cần set {{StandardSocketOptions.TCP_KEEPALIVE}} thủ công',
      'Middleware idle timeout gửi RST chứ không FIN, TCP keepalive chỉ phát hiện FIN'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** **TCP keepalive** và **Application idle timeout** hoạt động ở **2 tầng khác biệt** hoàn toàn:
- **TCP keepalive (kernel)**: Chỉ chạy khi socket đã bật {{SO_KEEPALIVE}}. Sau {{tcp_keepalive_time}} (30s) không có traffic, kernel gửi probe (segment để bên kia ACK lại). Nếu peer ACK -> đường truyền OK. Nếu **không trả lời sau {{tcp_keepalive_probes}} lần** -> kernel coi connection **chết do lỗi mạng** (cáp đứt, router chết, máy peer mất điện không kịp gửi FIN/RST). **TCP keepalive KHÔNG biết** middleware đã chủ động đóng connection gracefully (gửi FIN/RST) vì timeout ứng dụng.
- **Middleware idle timeout (ALB/Nginx)**: Đóng connection ở **tầng ứng dụng** (layer 7) sau 30s không request. Gửi **FIN** (hoặc RST) bình thường. Kernel ở phía client nhận FIN -> socket chuyển **CLOSE_WAIT** -> app đọc trả -1/EOF. **TCP keepalive probe chưa kịp chạy** (vẫn trong 30s đầu) -> không can thiệp.

**Kết luận:** TCP keepalive **không thể** thay thế việc đặt **pool keep-alive < middleware idle timeout**. Nó chỉ bảo vệ trường hợp **peer biến mất mà không gửi FIN/RST** (mất điện, đứt mạng im lặng).

**Tại sao các đáp án sai:**
- **B:** Probe đầu tiên phải chờ đủ {{tcp_keepalive_time}} (30s) không traffic — đã ngang middleware timeout — chưa kể các probe tiếp theo cách nhau {{tcp_keepalive_intvl}}. Nhưng **bản chất** là TCP keepalive không hiểu application-level close: FIN của middleware được kernel xử lý ngay thành EOF, không cần probe.
- **C:** Tên API trong phương án này bịa: không có {{StandardSocketOptions.TCP_KEEPALIVE}}. Bật/tắt keepalive dùng {{StandardSocketOptions.SO_KEEPALIVE}} (hoặc {{Socket.setKeepAlive(true)}}), mà **giá trị khởi tạo của {{SO_KEEPALIVE}} là FALSE** — không phải mặc định bật. Còn 3 thông số thời gian/số lần/interval của từng socket nằm ở {{jdk.net.ExtendedSocketOptions.TCP_KEEPIDLE}} / {{TCP_KEEPINTERVAL}} / {{TCP_KEEPCOUNT}} (Java 11+), và chỉ có tác dụng khi {{SO_KEEPALIVE}} đã bật. {{java.net.http.HttpClient}} không cung cấp trực tiếp các tùy chọn này trong builder.
- **D:** Middleware thường gửi **FIN** (graceful close), không phải RST. TCP keepalive cũng không "phát hiện FIN" — kernel tự xử lý FIN.` 
  },
  {
    id: 'qz-osnet-032',
    topic: 'osnet',
    level: 'senior',
    q: 'TLS 1.3 chỉ giữ 5 cipher suite AEAD: {{TLS_AES_128_GCM_SHA256}}, {{TLS_AES_256_GCM_SHA256}}, {{TLS_CHACHA20_POLY1305_SHA256}}, {{TLS_AES_128_CCM_SHA256}}, {{TLS_AES_128_CCM_8_SHA256}}. Đặc điểm nào SAI về thiết kế này?',
    options: [
      'Loại bỏ hoàn toàn RSA key exchange, chỉ dùng (EC)DHE forward secrecy. Không còn static RSA key transport',
      'Loại bỏ CBC mode (BEAST, Lucky13), RC4, SHA-1, 3DES, export-grade, anonymous DH',
      'Key exchange gộp vào ClientHello/ServerHello ({key_share}), bỏ ChangeCipherSpec, handshake 1 RTT',
      'TLS 1.3 **bắt buộc** dùng {{TLS_AES_256_GCM_SHA256}} làm cipher duy nhất cho compliance; các cipher khác chỉ fallback'
    ],
    answer: 3,
    explain: `**Đáp án đúng (D) — câu SAI:** TLS 1.3 **KHÔNG bắt buộc** {{AES_256_GCM}}. RFC 8446 quy định **5 cipher AEAD** ngang hàng, client/server **thương lượng** (negotiate) theo danh sách ưu tiên. {{CHACHA20_POLY1305}} ưu tiên trên thiết bị không có AES-NI (mobile, IoT). {{AES_128_GCM}} đủ an toàn cho hầu hết mục đích (128-bit security). Chính sách riêng của từng tổ chức có thể chọn AES-256, nhưng **protocol không ép buộc**.

**Tại sao các đáp án khác ĐÚNG:**
- **A:** RSA key exchange **không có forward secrecy** (private key lộ -> giải mã toàn bộ session quá khứ). TLS 1.3 chỉ cho (EC)DHE -> **forward secrecy bắt buộc**.
- **B:** CBC mode dễ bị padding oracle (Lucky13), BEAST. RC4 yếu. SHA-1 collision. 3DES sweet32. Export-grade yếu **có chủ đích**. Anonymous DH không auth. **Tất cả bị loại**.
- **C:** {{key_share}} extension mang public key (EC/DH) ngay Hello. Server Hello cũng mang key_share. **Key exchange hoàn tất trong 1 RTT**. ChangeCipherSpec không còn dùng để đổi cipher state như TLS 1.2 (một số bản cài vẫn gửi CCS giả để tương thích middlebox cũ — RFC 8446 phụ lục D.3 cho phép, nhưng đó không phải đổi cipher giữa handshake).` 
  },
  {
    id: 'qz-osnet-033',
    topic: 'osnet',
    level: 'senior',
    multi: true,
    q: 'HTTP/2 stream prioritization (priority tree: dependency + weight). Chọn 2 khẳng định ĐÚNG (Chọn 2):',
    options: [
      'Priority tree cho phép client biểu diễn dependency (stream A phụ thuộc B) và weight (trọng số chia bandwidth). Server **bắt buộc** tuân thủ để tránh priority inversion',
      'HTTP/2 priority chỉ là **hint** (gợi ý). Server **không bắt buộc** tuân thủ; nhiều implementation (nginx, h2o, Envoy) dùng heuristic riêng hoặc bỏ qua',
      'Exclusive flag ({{exclusive=true}}) cho phép chèn stream mới vào giữa dependency chain, dịch chuyển các con của parent cũ sang stream mới',
      'Weight = 0 được dùng để đánh dấu stream "không quan trọng", server sẽ không cấp resource cho stream đó'
    ],
    answer: [1, 2],
    explain: `**Đáp án đúng: B, C**

**B:** HTTP/2 priority (RFC 7540 §5.3; nay RFC 9113 đã deprecate cơ chế tín hiệu này và khuyến khích cơ chế mở rộng RFC 9218 thay thế) **chỉ là hint**. Server tự do phân bổ resource. Thực tế mỗi triển khai tự quyết: có server thực thi cây dependency đầy đủ (ví dụ qua thư viện nghttp2), có server bỏ qua tín hiệu priority — chính code của Envoy ghi chú "Currently we do not do anything with stream priority".

**C:** **Exclusive flag** cơ chế mạnh: stream mới {{exclusive=true}} + dependency=parent -> stream mới trở thành **con duy nhất** của parent, các con cũ của parent trở thành con của stream mới. Cho phép **chèn ưu tiên** động (ví dụ: user click tab mới -> stream mới exclusive=true dependency=root -> ưu tiên cao nhất, đẩy các stream khác xuống).

**Tại sao các đáp án sai:**
- **A (SAI):** "Server bắt buộc tuân thủ" **sai**. Priority là hint, không mandatory. Priority inversion (stream quan trọng bị chặn bởi stream không quan trọng) là rủi ro thực tế khi server không tuân thủ.
- **D (SAI):** Weight **phạm vi 1–256** (RFC 7540 §5.3). **Không có weight 0**. Weight 1 = ít resource nhất, 256 = nhiều nhất. Stream "không quan trọng" dùng weight nhỏ (vd 1), không phải 0.` 
  },
  {
    id: 'qz-osnet-034',
    topic: 'osnet',
    level: 'senior',
    q: 'Pod Java resolve hostname qua CoreDNS (Cluster DNS). Bạn muốn JVM **bỏ qua /etc/resolv.conf search domain** và **ép buộc dùng FQDN** cho mọi lookup, không phụ thuộc config Pod. Cách nào ĐÚNG và đơn giản nhất?',
    options: [
      'Đặt {{networkaddress.cache.ttl=0}} để tắt cache, JVM sẽ hỏi DNS mỗi lần với tên gốc',
      'Trong code, luôn dùng **FQDN tuyệt đối có dấu chấm cuối** ({{payment.namespace.svc.cluster.local.}}) thay vì tên ngắn. Dấu chấm cuối báo cho resolver cơ chế libc (glibc) rằng tên đã hoàn chỉnh -> **không thêm search domain**, thử trực tiếp',
      'Mount {{/etc/resolv.conf}} custom vào Pod với {{ndots:1}} và search domain rỗng',
      'Dùng {{dnsConfig}} trong Pod spec set {{options: [{name: ndots, value: "1"}]}}'
    ],
    answer: 1,
    explain: `**Đáp án đúng (B):** Cách **đơn giản, không cần config infra, 100% trong tay dev**: Luôn dùng **FQDN tuyệt đối có dấu chấm cuối** ({{payment.namespace.svc.cluster.local.}}) trong code/config client.
- Quy tắc glibc: tên **không** có dấu chấm cuối chỉ được thử nguyên văn trước khi số dấu chấm trong tên **≥ {{ndots}}** (Pod K8s mặc định {{ndots:5}}; tên {{payment.namespace.svc.cluster.local}} không chấm cuối mới có 4 dấu chấm < 5). Dưới ngưỡng này resolver thử lần lượt từng search domain trước, tên nguyên văn bị thử cuối cùng. Riêng tên **có dấu chấm cuối** là tên tuyệt đối: resolver hỏi đúng tên đó, **không qua search domain** bất kể {{ndots}}.
- Vì vậy FQDN viết thường (không chấm cuối) chưa đủ để tránh chuỗi query thừa của tên ngắn (xem câu 012); phải cộng thêm dấu chấm cuối.
- Không phụ thuộc {{ndots}}, {{search}}, {{dnsConfig}}, {{resolv.conf}} mount — chạy đúng mọi môi trường K8s.

**Tại sao các đáp án sai/không tối ưu:**
- **A:** {{networkaddress.cache.ttl}} chỉ kiểm soát **cache sau khi resolve xong**, không ảnh hưởng **cách resolver xây dựng query** (thêm search domain hay không).
- **C:** Mount custom {{resolv.conf}} phức tạp, dễ sai (cần volume, initContainer), và **không portable** (dev/local/staging/prod config khác nhau).
- **D:** {{dnsConfig}} {{ndots:1}} chỉ hạ ngưỡng số dấu chấm: tên có ≥ 1 dấu chấm được thử nguyên văn trước, nhưng tên ngắn 0 dấu chấm vẫn **thử lần lượt từng search domain** (có thể cả 3) trước khi thử nguyên văn — {{ndots}} không giới hạn số search domain còn 1. Cách này hữu ích cho tên có chấm nhưng không dấu chấm cuối, song vẫn phụ thuộc cấu hình Pod và không triệt để bằng dấu chấm cuối.` 
  },
  {
    id: 'qz-osnet-035',
    topic: 'osnet',
    level: 'senior',
    q: 'Container Java chạy cgroups v2. {{memory.max=4G}}, {{memory.high=3G}}, {{memory.swap.max=2G}}. App {{-Xmx3G}}. Dưới load, {{memory.current}} đạt 3.5G (vượt high), {{memory.swap.current}} 500M. App bị **throttle CPU nặng** nhưng **KHÔNG OOMKilled**. Giải thích?',
    options: [
      '{{memory.high}} là soft limit: vượt -> kernel **throttle** (reclaim page cache, swap out, delay allocation). App chậm do page fault/swap. {{memory.max}} (hard limit) chưa chạm -> không OOMKill',
      '{{memory.swap.max=2G}} cho phép swap 2G. App dùng 3.5G RAM + 0.5G swap = 4G = max. Swap hoạt động như RAM ảo -> không OOM',
      'Java {{-XX:+UseContainerSupport}} đọc {{memory.high}} làm heap limit, tự giảm Xmx -> tránh OOM',
      'cgroups v2 **không có OOM killer**, chỉ có throttle. OOMKill chỉ có ở cgroups v1'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** cgroups v2 **2 ngưỡng memory** rõ rệt:
- **memory.high (soft limit)**: Vượt -> kernel **throttle**: reclaim page cache, **swap out** (nếu {{memory.swap.max}} > 0), **delay allocation** (task sleep trong {{try_charge}}). CPU drop do thread block trên page fault/swap. **KHÔNG kill process**.
- **memory.max (hard limit)**: Vượt -> **OOMKill** (SIGKILL, exit 137).

Câu hỏi: {{memory.current=3.5G}} > {{memory.high=3G}} -> **throttle kích hoạt**. Kernel reclaim/swap -> latency cao, CPU thấp. {{memory.current=3.5G}} < {{memory.max=4G}} -> **chưa chạm hard limit** -> không OOMKill. {{memory.swap.current=500M}} < {{memory.swap.max=2G}} -> swap còn chỗ.

**Tại sao các đáp án sai:**
- **B:** Swap **KHÔNG** là "RAM ảo miễn phí". Swap out/in gây **major page fault** (ms) -> thread block -> throughput sụt. Ngoài ra phép cộng trong phương án sai cơ chế cgroup v2: v2 **tách accounting** RAM và swap (khác {{memsw}} gộp của v1) — {{memory.current}} đếm phần đang nằm RAM, {{memory.swap.current}} đếm riêng phần đã swap ra (trang swapcache đang resident được tính cả hai phía), và {{memory.max}} chỉ so với {{memory.current}} chứ không so với tổng RAM + swap.
- **C:** JVM **KHÔNG** đọc {{memory.high}}. {{UseContainerSupport}} chỉ dùng {{memory.max}} của cgroup (hoặc {{memory.limit_in_bytes}} ở v1) làm cơ sở tính giới hạn heap mặc định qua {{MaxRAMPercentage}} khi không đặt tường minh {{-Xmx}}. {{memory.high}} hoàn toàn trong suốt với JVM.
- **D:** cgroups v2 **VẪN CÓ OOM killer** ở {{memory.max}}. Chỉ khác v1: tách rõ soft/hard limit.` 
  },
  {
    id: 'qz-osnet-036',
    topic: 'osnet',
    level: 'senior',
    q: 'Server Java (Netty) dùng epoll edge-triggered (ET). Client biến mất im lặng: mất điện / đứt mạng, **không gói FIN/RST nào đến** server. Server {{epoll_wait}} **KHÔNG** báo event cho socket đó. Tại sao và cách khắc phục?',
    options: [
      'ET chỉ báo khi **trạng thái THAY ĐỔI** (rỗng->có data). Mạng đứt không có data đến -> không có thay đổi -> không báo. Cần đăng ký {{EPOLLRDHUP}} (Linux 2.6.17+) để phát hiện sớm khi peer shutdown phía ghi (FIN) — còn mất mát im lặng hoàn toàn thì phải dùng heartbeat/keepalive phía trên',
      'ET buggy, nên chuyển sang level-triggered (LT) để nhận event đóng kết nối',
      'Netty mặc định dùng LT, không bao giờ dùng ET cho server socket',
      'Cần đăng ký {{EPOLLHUP}} + {{EPOLLERR}} thủ công; {{EPOLLRDHUP}} chỉ dành cho client'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** **epoll ET (edge-triggered)** chỉ báo event khi kernel **nhìn thấy** trạng thái thay đổi (data đến, FIN đến, RST/lỗi xảy ra).
- Cần phân biệt 2 kiểu "ngắt bất ngờ": **kill -9 / tiến trình peer chết trên máy còn sống** -> kernel của peer đóng mọi fd và gửi FIN (hoặc RST nếu còn data chưa đọc) -> socket phía server trở nên readable (EOF: {{recv}} trả 0 sau khi đọc hết data sẵn có) -> epoll **có** báo. Chỉ khi client **mất điện / đứt mạng im lặng** — không gói FIN/RST nào đến — kernel phía server không nhận thấy thay đổi nào (socket vẫn ESTABLISHED, recv buffer rỗng) -> **cả ET lẫn LT đều không báo event**. Socket "treo" mãi trong epoll set.
- **EPOLLRDHUP** (Linux 2.6.17+): "Stream socket peer đóng kết nối **hoặc shutdown phía ghi**" — tức nhận được FIN. Cờ này chỉ được báo khi đã đưa vào interest mask lúc {{epoll_ctl}}; RST/lỗi đi qua {{EPOLLERR}}/{{EPOLLHUP}} (hai cờ này **luôn** được báo dù có đăng ký hay không). FIN đến cũng làm socket readable kể cả ở chế độ ET, nên chương trình ET bắt buộc đọc đến khi EAGAIN và xử lý {{recv}} = 0; {{EPOLLRDHUP}} là cách phát hiện half-close sớm (man page ghi rõ tiện ích này cho ET), không phải cơ chế duy nhất.

**Tuy nhiên:** EPOLLRDHUP **KHÔNG** phát hiện **mạng đứt im lặng** (blackhole). Cần **kết hợp**:
1. **Application-level heartbeat / idle timeout** (Netty {{IdleStateHandler}}) -> tự đóng socket nếu không traffic quá lâu.
2. **TCP keepalive** (kernel) -> probe sau {{tcp_keepalive_time}}, hết số probes mà không có ACK thì kernel đánh dấu socket lỗi và đóng -> **EPOLLERR/EPOLLHUP** báo event.

**Tại sao các đáp án sai:**
- **B:** LT **cũng không** báo event khi không có gói nào đến. Điểm khác của LT chỉ là: khi FIN đã đến, socket readable (EOF) sẽ được báo đi báo lại cho đến khi ứng dụng đóng socket. Mạng đứt im lặng -> buffer rỗng, không FIN -> LT cũng im lặng.
- **C:** Cần nói rõ theo phiên bản: **Netty 4.1** — native epoll transport ({{EpollEventLoopGroup}}, {{EpollServerSocketChannel}}) mặc định dùng ET ({{EpollMode.EDGE_TRIGGERED}}) như câu hỏi giả định. Từ **Netty 4.2**, {{EpollMode}} bị deprecated và Netty **luôn dùng LT**.
- **D:** {{EPOLLHUP}} và {{EPOLLERR}} **không cần đăng ký thủ công** — kernel luôn báo khi xảy ra. {{EPOLLRDHUP}} dùng cho **cả client và server**, nhưng phải có trong interest mask mới được báo. Mask thường gặp: {{EPOLLIN | EPOLLRDHUP}} (các cờ HUP/ERR nếu có sẽ tự xuất hiện).` 
  },
  {
    id: 'qz-osnet-037',
    topic: 'osnet',
    level: 'senior',
    multi: true,
    q: 'TCP BBR (Bottleneck Bandwidth and Round-trip propagation time) congestion control so với CUBIC. Chọn 2 khẳng định ĐÚNG (Chọn 2):',
    options: [
      'BBR **không dựa vào packet loss** làm dấu hiệu congestion. BBR đo **BDP (Bandwidth-Delay Product)** = bottleneck bandwidth × min RTT, pace sending rate ≈ bandwidth, cwnd ≈ BDP',
      'CUBIC dùng loss-based: tăng cwnd cho đến khi mất gói -> multiplicative decrease. BBR model-based: liên tục ước lượng bandwidth & RTT, không cần loss để điều chỉnh',
      'BBR v1 luôn công bằng với CUBIC vì mất gói là tín hiệu chung: cả hai flow đều giảm cwnd theo cùng một hệ số khi mất gói, nên luôn chia đều băng thông trên cùng bottleneck',
      'BBR yêu cầu **ECN (Explicit Congestion Notification)** bật trên router/switch và host mới hoạt động đúng; không có ECN thì BBR fallback về CUBIC'
    ],
    answer: [0, 1],
    explain: `**Đáp án đúng: A, B**

**A:** BBR **model-based**. Liên tục ước lượng:
- **BtlBw** (bottleneck bandwidth): max delivery rate quan sát được.
- **RTprop** (min RTT): RTT nhỏ nhất quan sát được (khi queue rỗng).
Pacing rate dao động quanh BtlBw theo chu kỳ ProbeBW (gain 1.25 rồi 0.75, 1, 1, ... qua từng RTT; Startup dò nhanh hơn, Drain dùng gain thấp để xả queue). cwnd mục tiêu là bội số của BDP = BtlBw × RTprop (thường cwnd_gain = 2, riêng ProbeRTT giảm xuống 0.5×BDP). **Không dùng loss** làm signal ở BBRv1.

**B:** CUBIC **loss-based**: hàm cubic tăng cwnd, mất gói -> cwnd × 0.7 (beta). BBRv1 **không giảm cwnd khi loss** (loss có thể do bit error, reorder, không phải congestion); pacing/cwnd của BBRv1 thay đổi theo ước lượng bandwidth/RTT và chu kỳ dò chứ không theo loss.

**Tại sao các đáp án sai:**
- **C (SAI):** Ngược lại mới đúng: vì BBRv1 loss-insensitive còn CUBIC cứ mất gói là rút cwnd, hai thuật toán **không** chia đều băng thông một cách công bằng — trong nhiều điều kiện (đặc biệt buffer nông/RED) BBRv1 chiếm phần lớn hơn hẳn và CUBIC bị lép vế rõ rệt. Đây là vấn đề coexistence/RTT-fairness đã được ghi nhận rộng rãi của BBRv1; BBRv2/v3 bổ sung phản ứng với loss/ECN để cải thiện phần nào, nhưng mức công bằng vẫn phụ thuộc kích thước buffer.
- **D (SAI):** BBR **KHÔNG yêu cầu ECN**. BBR hoạt động tốt **không cần ECN** (ước lượng bandwidth qua delivery rate, RTT qua ACK timing). ECN giúp AQM (Active Queue Management) signal sớm hơn, BBR tận dụng ECN nếu có (BBR v2/v3), nhưng **không bắt buộc** và **không fallback về CUBIC** nếu thiếu ECN.` 
  },
  {
    id: 'qz-osnet-038',
    topic: 'osnet',
    level: 'lead',
    q: 'Hai process Java (Process A, Process B) cần chia sẻ **file descriptor** (socket đã accept) mà không copy data. Process A accept connection, chuyển fd cho Process B xử lý. Cơ chế Linux cho phép điều này?',
    options: [
      'Unix Domain Socket + **SCM_RIGHTS** (control message) gửi **file descriptor** qua {{sendmsg}}/{{recvmsg}}. Kernel duplicate fd vào process nhận (reference count++)',
      'Shared memory ({{mmap}} {{MAP_SHARED}}) map cùng region, process B đọc socket buffer từ RAM chung',
      '{{pidfd_getfd}} (Linux 5.6+) cho phép process B lấy fd của process A qua PID, không cần cooperation',
      '{{socketpair}} tạo cặp socket connected, process A ghi data, process B đọc — fd tự động chia sẻ'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** **SCM_RIGHTS** (Socket Control Message - Rights Passing) là cơ chế chuẩn POSIX/Linux để **chuyển file descriptor giữa process** qua **Unix Domain Socket (AF_UNIX)**.
- Process A (sender): Tạo UDS socketpair hoặc connect đến UDS server. Gọi {{sendmsg}} với {{cmsghdr}} type={{SCM_RIGHTS}}, payload = array {{int[]}} chứa fd (vd {{accept_fd}}).
- Kernel: **Duplicate fd** vào file descriptor table của process nhận (reference count++). Process nhận nhận fd **mới** (số khác) nhưng trỏ đến **cùng struct file** (cùng socket, cùng offset, cùng state).
- Process B (receiver): {{recvmsg}} lấy fd từ control message. Đã có fd hợp lệ, dùng {{read}}/{{write}}/{{epoll_ctl}} như bình thường.

**Use case:** **Pre-fork / worker pool**: master accept -> phân phát fd cho worker bằng SCM_RIGHTS (mô hình cũng dùng trong systemd socket activation). **Zero-downtime deploy**: master cũ chuyển listener fd cho master mới. **Privilege separation**: Process root bind port 443 -> chuyển fd cho process unprivileged.

**Tại sao các đáp án sai:**
- **B:** {{mmap}} shared memory chia sẻ **data**, không chia sẻ **file descriptor / kernel object**. Socket buffer nằm trong kernel, không map được qua mmap.
- **C:** {{pidfd_getfd}} (Linux 5.6+) đúng là **không cần process A hợp tác** (man page nêu rõ điểm khác này so với SCM_RIGHTS) — nhưng phương án bỏ qua điều kiện bắt buộc: caller cần lấy pidfd của A ({{pidfd_open}}), phải biết **số fd đích** trong A, và phải qua được kiểm tra quyền ptrace **PTRACE_MODE_ATTACH_REALCREDS** đối với A (thường cùng UID và process còn dumpable, hoặc có CAP_SYS_PTRACE trong user namespace liên quan; bị Yama {{ptrace_scope}}/LSM chặn thì EPERM). Với worker pool ngang hàng, nút thắt này khiến nó không phải cơ chế chuyển giao chủ động như SCM_RIGHTS.
- **D:** {{socketpair}} tạo **2 socket connected** (full-duplex pipe). Dùng để **truyền data**, không truyền fd. Mỗi process có **riêng fd** trỏ đến **riêng socket** (khác struct file).` 
  },
  {
    id: 'qz-osnet-039',
    topic: 'osnet',
    level: 'senior',
    q: 'Linux Page Cache writeback: {{/proc/sys/vm/dirty_background_ratio=10}}, {{/proc/sys/vm/dirty_ratio=20}}, {{/proc/sys/vm/dirty_expire_centisecs=3000}} (30s). App ghi liên tục 500MB/s vào file ({{write}} syscall). RAM 64GB. Điều gì xảy ra?',
    options: [
      'Dirty page tích lũy. Vượt **dirty_background_ratio (10% = 6.4GB)** -> **background writeback** (flusher thread) bắt đầu flush ngầm. Vượt **dirty_ratio (20% = 12.8GB)** -> **caller thread (app) bị block** trong {{write}} để flush đồng bộ (throttle). dirty_expire_centisecs chỉ giới hạn page cũ nhất được flush',
      'Dirty page tích lũy tới 20% (12.8GB) mới bắt đầu flush. Dưới ngưỡng này write không bao giờ block. dirty_expire_centisecs = thời gian page được giữ tối đa trước khi buộc flush',
      'App ghi 500MB/s, 30s sau (dirty_expire) page cũ nhất bị buộc flush -> throughput giảm dần. dirty_ratio/dirty_background_ratio không tác dụng vì ghi quá nhanh',
      'Kernel dùng **O_DIRECT** tự động cho write lớn, bỏ qua page cache -> không có dirty page, không bao giờ block'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** Linux **writeback throttling** 2 ngưỡng (tính % **dirtyable memory** — phần RAM trống + reclaimable, xấp xỉ coi như RAM khi máy còn trống):
1. **dirty_background_ratio (mặc định 10%)**: Dirty page > 6.4GB -> **background flusher** ({{kworker}}, {{flush-*}}) **bắt đầu flush ngầm** (async). App {{write}} **không block**.
2. **dirty_ratio (mặc định 20%)**: Dirty page > 12.8GB -> **caller thread (app) bị THROTTLE**: {{write}} syscall **block** cho đến khi dirty page giảm dưới ngưỡng (sync flush). **Latency spike** đột ngột.

**dirty_expire_centisecs (3000 = 30s)**: Page dirty **lâu hơn 30s** -> **bắt buộc flush** ở lần flusher thức dậy kế tiếp (dù chưa chạm background ratio). Vai trò là chặn tuổi dirty tối đa, qua đó giới hạn lượng data có thể mất khi crash/power-loss — không phải "bắt đầu flush sau 30s".

Câu hỏi: giả định đĩa flush **chậm hơn** tốc độ ghi 500MB/s (thiếu dữ kiện này thì không kết luận được) -> dirty tích lũy ròng ~13s chạm **background_ratio** -> flusher chạy ngầm; ~26s chạm **dirty_ratio** -> **app bị throttle trong write** (latency nhảy). Các trang cũ nhất quá 30s tuổi cũng bị buộc flush ở các lượt periodic writeback.

**Tại sao các đáp án sai:**
- **B:** Sai thứ tự: **background_ratio (10%) flush ngầm TRƯỚC**, **dirty_ratio (20%) block app SAU**. Không phải đợi 20% mới flush.
- **C:** {{dirty_expire_centisecs}} là **page age limit**, không phải "bắt đầu flush sau 30s". Background ratio đã kích hoạt flush từ 13s.
- **D:** {{O_DIRECT}} **KHÔNG tự động**. Cần open file với flag {{O_DIRECT}} hoặc {{fcntl}} {{F_SETFL}}. Mặc định write **QUA page cache**.` 
  },
  {
    id: 'qz-osnet-040',
    topic: 'osnet',
    level: 'senior',
    multi: true,
    q: 'SO_REUSEPORT (Linux 3.9+) cho phép nhiều socket bind cùng port. Kernel phân phối connection bằng hash 4-tuple. Chọn 2 khẳng định ĐÚNG (Chọn 2):',
    options: [
      'Mỗi socket listen **riêng biệt** (riêng fd, riêng accept queue). Kernel hash 4-tuple (srcIP, srcPort, dstIP, dstPort) -> chọn socket. **Load balance ở kernel**, không cần user-space dispatcher',
      'SO_REUSEPORT **chỉ dùng cho TCP**. UDP không hỗ trợ vì không có connection state',
      'Kernel hash **không đảm bảo cân bằng hoàn hảo** (hash collision, flow size skew). Long-lived connection (gRPC, WebSocket) dồn vào 1 socket -> socket đó quá tải. Muốn tự quyết việc chọn socket thay vì hash mặc định, gắn chương trình BPF qua {{SO_ATTACH_REUSEPORT_EBPF}} (UDP từ Linux 4.5, TCP từ 4.6)',
      'Khi restart service (rolling update), socket mới bind SO_REUSEPORT -> kernel **chuyển connection đang ESTABLISHED** sang socket mới (migration). Connection không đứt'
    ],
    answer: [0, 2],
    explain: `**Đáp án đúng: A, C**

**A:** **SO_REUSEPORT** = **Kernel-level load balancing**. Mỗi process/thread tạo socket listen riêng, set {{SO_REUSEPORT}}, bind cùng IP:port. Kernel duy trì **mảng socket**. Connection mới (SYN) -> hash 4-tuple -> chọn socket -> đặt vào **accept queue của socket đó**. Process gọi {{accept()}} trên socket của mình. **Zero user-space overhead**.

**C:** Hash 4-tuple **stateless** -> **không biết flow size/duration**. 
- **Hash collision**: 2 flow khác hash trùng -> cùng 1 socket.
- **Flow size skew**: 1 flow lớn (gRPC long-lived, video streaming) dọn toàn bộ capacity của 1 socket, các socket khác rảnh.
- **SO_ATTACH_REUSEPORT_EBPF** (UDP từ Linux 4.5, TCP từ 4.6; dạng cổ điển {{SO_ATTACH_REUSEPORT_CBPF}} có trước): gắn **chương trình BPF** vào reuseport group để tự chọn socket nhận gói. Chương trình phải trả index hợp lệ trong nhóm (loại socket-filter) hoặc dùng helper {{bpf_sk_select_reuseport}} (loại SK_REUSEPORT từ Linux 4.19). Lưu ý: kernel **không** tự động chọn socket ít tải nhất — muốn load-aware phải tự viết chương trình BPF đọc trạng thái socket theo các helper cho phép. (Tên {{SO_REUSEPORT_LB}} là của FreeBSD, không phải Linux.)

**Tại sao các đáp án sai:**
- **B (SAI):** SO_REUSEPORT dùng được cho **cả TCP lẫn UDP ngay từ Linux 3.9** (man socket(7): "can be employed with both TCP and UDP sockets"); các mốc 4.5/4.6 là lúc cơ chế chọn socket bằng BPF ({{SO_ATTACH_REUSEPORT_EBPF}}) hỗ trợ UDP/TCP. Với UDP, "connection" = 4-tuple được hash để chọn socket nhận datagram; dùng cho DNS server, game server UDP scale horizontal.
- **D (SAI):** **SO_REUSEPORT KHÔNG migrate connection đã ESTABLISHED**. Connection mới (SYN) sau khi socket mới bind -> hash đến socket mới. Connection **đã ESTABLISHED** vẫn gắn với socket cũ cho đến khi đóng. Rolling update: process cũ **giữ connection cũ** cho đến khi client disconnect / idle timeout. Process mới chỉ nhận connection **mới**. Không "chuyển connection đang chạy" (khác với TCP repair / socket migration phức tạp).` 
  }

,
  {
    id: 'qz-osnet-041',
    topic: 'osnet',
    level: 'senior',
    q: 'Client Java mở connection TCP tới server, gửi dữ liệu rồi đóng. Quan sát bằng tcpdump thấy sau FIN exchange vẫn còn một socket ở trạng thái TIME_WAIT trong ~60 giây. Điều nào sau đây mô tả ĐÚNG nhất về TIME_WAIT?',
    options: [
      'TIME_WAIT chỉ xảy ra ở phía server vì server là bên đóng connection cuối',
      'TIME_WAIT xảy ra ở phía chủ động đóng connection (active closer), giữ socket ~2*MSL để đảm bảo ACK cuối cùng đến và tránh dữ liệu cũ của connection trước bị nhầm với connection mới cùng 4-tuple',
      'TIME_WAIT có thể tắt hoàn toàn bằng SO_LINGER(0) mà không có rủi ro',
      'Thời gian TIME_WAIT cố định 30 giây trên mọi OS và không thể thay đổi'
    ],
    answer: 1,
    explain: `**Đáp án đúng: B**

**B:** **TIME_WAIT** = trạng thái sau khi bên **chủ động đóng (active closer)** gửi ACK cuối. Giữ socket ~**2*MSL** (Maximum Segment Lifetime, thường 30-60s tuỳ OS). Hai mục đích: (1) đảm bảo ACK cuối cùng cho FIN của peer đến được (nếu mất, peer retransmit FIN, socket vẫn còn để ACK lại); (2) tránh **delayed segment** của connection cũ bị nhầm với connection mới dùng cùng 4-tuple (srcIP, srcPort, dstIP, dstPort).

**Tại sao các đáp án sai:**
- **A (SAI):** TIME_WAIT xảy ra ở **active closer**, không phải server. Client thường là active closer (HTTP client đóng connection). Server có thể là active closer trong một số trường hợp.
- **C (SAI):** SO_LINGER(0) tắt TIME_WAIT nhưng gây **RST** thay vì graceful close, có thể làm mất dữ liệu chưa gửi và gây lỗi ứng dụng. Không khuyến nghị production.
- **D (SAI):** Thời gian TIME_WAIT là **2×MSL** (~60s trên Linux vì MSL=30s), cố định theo kernel — không phải net.ipv4.tcp_fin_timeout (cái đó điều khiển FIN_WAIT_2 khi chờ FIN từ peer). Không cố định 30s.`
  }
,
  {
    id: 'qz-osnet-044',
    topic: 'osnet',
    level: 'mid',
    q: 'TLS 1.3 so với TLS 1.2 có cải tiến nào sau đây?',
    options: ['TLS 1.3 hỗ trợ RSA key exchange', 'TLS 1.3 loại bỏ RSA key exchange và static DH, chỉ dùng (EC)DHE forward secrecy, handshake 1-RTT (0-RTT cho resumption)', 'TLS 1.3 không mã hoá handshake', 'TLS 1.3 bắt buộc client cert'],
    answer: 1,
    explain: `**Đáp án đúng: B**

**B:** TLS 1.3 **loại bỏ** RSA key exchange và static DH (vulnerable), **chỉ dùng (EC)DHE** (forward secrecy). Handshake **1-RTT** (0-RTT cho session resumption). Mã hoá nhiều hơn. Loại bỏ cipher cũ (RC4, 3DES, CBC).

**Tại sao các đáp án sai:**
- **A (SAI):** RSA key exchange bị loại bỏ trong 1.3.
- **C (SAI):** TLS 1.3 mã hoá nhiều hơn, không phải ít hơn.
- **D (SAI):** Client cert là tuỳ chọn, không bắt buộc.`
  },
  {
    id: 'qz-osnet-045',
    topic: 'osnet',
    level: 'senior',
    q: 'Linux load average hiển thị 3 số (1, 5, 15 phút). Load average > số CPU core luôn có nghĩa CPU bị saturate?',
    options: ['Có, load average chỉ đếm runnable processes', 'Không, load average đếm cả processes ở trạng thái D (uninterruptible sleep, thường I/O wait), nên có thể cao do disk I/O mà CPU rảnh', 'Load average là phần trăm CPU', 'Load average chỉ áp dụng cho user space'],
    answer: 1,
    explain: `**Đáp án đúng: B**

**B:** Linux load average đếm **runnable + uninterruptible sleep (D state)**. D state thường là I/O wait (disk, NFS). Vì vậy load average cao có thể do **disk I/O bottleneck** chứ không phải CPU. Cần kết hợp mpstat, iostat, vmstat để phân biệt. CPU utilization (%) khác load average.

**Tại sao các đáp án sai:**
- **A (SAI):** Load average không chỉ runnable, còn D state.
- **C (SAI):** Load average là số process trung bình, không phải %.
- **D (SAI):** Kernel cũng tính.`
  },
  {
    id: 'qz-osnet-046',
    topic: 'osnet',
    level: 'mid',
    q: 'OOM killer của Linux chọn process để kill dựa trên gì?',
    options: ['Process có PID lớn nhất', 'Process có oom_score cao nhất (dựa trên RSS, swap, nice, cgroup limit...); có thể điều chỉnh qua oom_score_adj', 'Process chạy lâu nhất', 'Process dùng CPU ít nhất'],
    answer: 1,
    explain: `**Đáp án đúng: B**

**B:** OOM killer tính **oom_score** cho mỗi process dựa trên memory usage (RSS + swap), điều chỉnh bởi oom_score_adj (-1000 đến 1000; -17 để disable). Process có score cao nhất bị kill. Có thể set oom_score_adj cho process quan trọng (DB) để tránh bị kill. Trong container, cgroup memory limit trigger OOM trong cgroup trước (container OOM), có thể kill container.

**Tại sao các đáp án sai:**
- **A (SAI):** Không dựa PID.
- **C (SAI):** Không dựa thời gian chạy.
- **D (SAI):** Không dựa CPU.`
  },
  {
    id: 'qz-osnet-047',
    topic: 'osnet',
    level: 'senior',
    q: 'cgroups v2 CPU throttling: container có limit 0.5 CPU. Trong 100ms period, process dùng hết 50ms CPU rồi bị throttle. Triệu chứng và cách đo?',
    options: ['Container bị kill ngay lập tức', 'Process bị throttle (chờ period tiếp), latency tăng; đo bằng /sys/fs/cgroup/cpu.stat (nr_throttled, throttled_usec) hoặc Prometheus container_cpu_cfs_throttled_seconds_total', 'CPU usage luôn 100%', 'Không có ảnh hưởng performance'],
    answer: 1,
    explain: `**Đáp án đúng: B**

**B:** Khi container đạt CPU quota (0.5 CPU = 50ms/100ms), process bị **throttle** đến period tiếp theo. Triệu chứng: **latency spike** (p99 tăng), throughput giảm dù CPU average < limit. Đo: /sys/fs/cgroup/cpu.stat (nr_throttled, throttled_usec) hoặc metric container_cpu_cfs_throttled_seconds_total (cAdvisor/Prometheus). Giải pháp: tăng limit, hoặc dùng CPU shares thay vì hard limit, hoặc profile để giảm CPU usage.

**Tại sao các đáp án sai:**
- **A (SAI):** Throttle không kill, chỉ delay.
- **C (SAI):** CPU usage có thể thấp nhưng vẫn throttle do burst.
- **D (SAI):** Có ảnh hưởng lớn.`
  },
  {
    id: 'qz-osnet-048',
    topic: 'osnet',
    level: 'mid',
    q: 'epoll so với select/poll: lợi thế chính là gì?',
    options: ['epoll hỗ trợ UDP only', 'epoll là O(1) readiness notification (kernel trả về chỉ fd đã ready), trong khi select/poll là O(n) scan toàn bộ fd set; epoll hỗ trợ edge/level triggered', 'epoll không cần file descriptor', 'epoll nhanh hơn vì dùng thread pool'],
    answer: 1,
    explain: `**Đáp án đúng: B**

**B:** **epoll** là mechanism readiness notification **O(1)**: kernel chỉ trả về fd đã ready, không scan toàn bộ set. select/poll là **O(n)**. epoll hỗ trợ **edge-triggered (ET)** và **level-triggered (LT)**. Dùng cho high-concurrency server (Nginx, Netty epoll transport). Cần epoll_ctl để đăng ký fd.

**Tại sao các đáp án sai:**
- **A (SAI):** epoll hỗ trợ cả TCP/UDP.
- **C (SAI):** epoll dùng fd.
- **D (SAI):** epoll không dùng thread pool; là kernel mechanism.`
  },
  {
    id: 'qz-osnet-049',
    topic: 'osnet',
    level: 'senior',
    q: 'Nagle algorithm và TCP_NODELAY: trong ứng dụng RPC nhỏ nhiều request, nên cấu hình thế nào?',
    options: ['Bật Nagle (mặc định) để giảm packet nhỏ', 'Tắt Nagle (TCP_NODELAY) để gửi ngay, tránh latency; kết hợp với delayed ACK awareness', 'Tắt cả Nagle và delayed ACK luôn an toàn', 'Nagle chỉ ảnh hưởng UDP'],
    answer: 1,
    explain: `**Đáp án đúng: B**

**B:** **Nagle** gộp các segment nhỏ để giảm packet count, nhưng tăng latency (đợi ACK trước khi gửi tiếp). Với RPC nhỏ nhiều request, **TCP_NODELAY** (tắt Nagle) gửi ngay, giảm latency. Cần awareness về **delayed ACK** (receiver delay ACK ~40ms) có thể tương tác với Nagle gây stall (Nagle-delayed ACK deadlock). Java: socket.setTcpNoDelay(true).

**Tại sao các đáp án sai:**
- **A (SAI):** Nagle tăng latency cho RPC.
- **C (SAI):** Tắt delayed ACK (TCP_QUICKACK) có thể tăng ACK traffic; cần cân nhắc.
- **D (SAI):** Nagle chỉ TCP.`
  },
  {
    id: 'qz-osnet-050',
    topic: 'osnet',
    level: 'lead',
    multi: true,
    q: 'Production backend trên Linux: để giảm TIME_WAIT exhaustion (Chọn 2)',
    options: ['Bật tcp_tw_reuse=1 (cho client/outbound) để reuse TIME_WAIT socket cho connection mới', 'Tăng ephemeral port range (ip_local_port_range)', 'Bật tcp_tw_recycle (đã bị loại bỏ từ Linux 4.12)', 'Dùng connection pooling (HikariCP, HTTP client pool) để giảm số connection mới', 'Tắt keep-alive để đóng connection nhanh'],
    answer: [0, 3],
    explain: `**Đáp án đúng: A, D**

**A:** tcp_tw_reuse=1 cho phép reuse TIME_WAIT socket cho **outbound connection mới** nếu timestamp tăng (RFC 1323). An toàn cho client. Không dùng cho server inbound.

**D:** **Connection pooling** giảm số connection open/close, giảm TIME_WAIT count. HikariCP, HTTP client pool (OkHttp/HttpClient) là chuẩn.

**Tại sao các đáp án sai:**
- **B (không phải đáp án chính):** Tăng ephemeral port range giúp nhưng không giải quyết root cause; có thể dùng kèm.
- **C (SAI):** tcp_tw_recycle **đã bị loại bỏ** từ Linux 4.12 (vấn đề NAT timestamp). Không dùng.
- **E (SAI):** Tắt keep-alive tăng số connection open/close -> nhiều TIME_WAIT hơn, tệ hơn.`
  }
,
  {
    id: 'qz-osnet-051',
    topic: 'osnet',
    level: 'senior',
    q: 'TCP 3-way handshake (SYN, SYN-ACK, ACK) thiết lập kết nối. Khi nào simultaneous open (cả hai bên gửi SYN cùng lúc) xảy ra, và kết quả là gì?',
    options: [
      'Simultaneous open không thể xảy ra do TCP thiết kế tránh race condition; kernel từ chối SYN thứ hai',
      'Simultaneous open xảy ra khi cả hai endpoint chủ động connect() đến IP:port của nhau cùng lúc. Mỗi bên nhận SYN, gửi SYN-ACK, sau đó nhận ACK -> kết quả là **một** kết nối TCP duy nhất (không phải hai)',
      'Simultaneous open tạo ra **hai** kết nối TCP riêng biệt (mỗi chiều một), dẫn đến waste port',
      'Simultaneous open chỉ xảy ra trong TCP Fast Open (TFO) nơi data gửi kèm SYN'
    ],
    answer: 1,
    explain: `**Đáp án đúng (B):** **Simultaneous open** = cả hai endpoint gọi {{connect()}} chủ động (active open) tới IP:port của nhau gần như cùng lúc. Kernel mỗi bên nhận được SYN khi đang ở trạng thái {{SYN_SENT}} (đã gửi SYN, chờ SYN-ACK). Theo RFC 793, khi nhận SYN ở {{SYN_SENT}}, kernel:
- Gửi SYN-ACK (kết hợp ACK cho SYN nhận được + SYN riêng)
- Chuyển sang {{SYN_RECEIVED}}
- Khi nhận ACK cuối -> {{ESTABLISHED}}
Kết quả: **một kết nối TCP duy nhất** (1 connection, 1 4-tuple). Hai luồng dữ liệu cùng chia sẻ connection này.

**Tại sao các đáp án sai:**
- **A:** Simultaneous open **có thể** xảy ra và được hỗ trợ đầy đủ trong TCP spec. Không bị từ chối.
- **C:** Không tạo hai kết nối. Chỉ có một kết nối, cả hai chiều dùng chung.
- **D:** Simultaneous open là tính năng TCP cơ bản (RFC 793), không gắn với TFO. TFO (RFC 7413) cho phép data trong SYN để giảm 1 RTT, hoạt động độc lập.` 
  },
  {
    id: 'qz-osnet-052',
    topic: 'osnet',
    level: 'senior',
    q: 'TCP Retransmission Timeout (RTO) tính thế nào? Sau bao nhiêu lần retransmit kernel bỏ cuộc (mặc định Linux)?',
    options: [
      'RTO cố định 1 giây. Retransmit 5 lần rồi reset connection',
      'RTO tính theo **Jacobson/Karels algorithm**: `SRTT` (smoothed RTT) + `4 * RTTVAR` (deviation). Mặc định Linux retransmit tối đa **15 lần** (`tcp_retries2=15`) trước khi báo `ETIMEDOUT` / reset',
      'RTO = 3 * RTT trung bình. Retransmit 10 lần',
      'RTO do ứng dụng đặt qua `SO_RCVTIMEO`. Kernel không quản lý retransmit'
    ],
    answer: 1,
    explain: `**Đáp án đúng (B):** TCP RTO **không cố định**. Theo RFC 6298 / Jacobson-Karels:
- {{SRTT}} = {{(1 - alpha) * SRTT + alpha * RTT_sample}} (alpha = 1/8)
- {{RTTVAR}} = {{(1 - beta) * RTTVAR + beta * |SRTT - RTT_sample|}} (beta = 1/4)
- {{RTO = SRTT + 4 * RTTVAR}} (clamp 1s..60s)
Mỗi lần retransmit: **RTO nhân 2** (exponential backoff) cho đến ngưỡng 60s.
Linux sysctl: {{tcp_retries2}} (mặc định **15**) = tổng số retransmit **data segment** trước khi kernel từ chối connection (gửi RST / báo {{ETIMEDOUT}} cho ứng dụng). {{tcp_retries1}} (mặc định 3) = số lần trước khi ICMP unreachable được xem xét.

**TCP_USER_TIMEOUT** (socket option / sysctl {{tcp_user_timeout}}): Cho phép ứng dụng đặt **ngưỡng thời gian tối đa** data chưa ACK được phép tồn tại. Vượt ngưỡng -> kernel kill connection ngay, **không chờ** {{tcp_retries2}} lần. Dùng cho ứng dụng latency-sensitive (trading, gaming) muốn fail-fast.

**Tại sao các đáp án sai:**
- **A:** RTO không cố định 1s; backoff nhân 2; retry 15 lần không phải 5.
- **C:** Công thức sai (không có 4*RTTVAR); retry count sai.
- **D:** {{SO_RCVTIMEO}} chỉ giới hạn blocking {{recv()}} ở user-space, **không** ảnh hưởng RTO/retransmit kernel.` 
  },
  {
    id: 'qz-osnet-053',
    topic: 'osnet',
    level: 'senior',
    multi: true,
    q: 'TLS 1.3 PSK (Pre-Shared Key) modes: session resumption 0-RTT, external PSK, và resumption PSK. Chọn 2 khẳng định ĐÚNG (Chọn 2):',
    options: [
      'Resumption PSK (session ticket) derive từ traffic secret của session trước. Client gửi ticket trong `pre_shared_key` extension, server validate và cho 0-RTT nếu ticket hợp lệ và `early_data` được phép',
      'External PSK (như kết quả EAP, ticket từ hệ thống khác) **không** hỗ trợ 0-RTT; chỉ dùng cho authentication, handshake vẫn 1-RTT',
      'Session ticket TLS 1.3 được mã hoá bằng key của server (AES-GCM). Server **không lưu state** session (stateless), ticket chứa toàn bộ secret cần thiết để resume',
      '0-RTT data an toàn tuyệt đối chống replay vì dùng PSK mới derive mỗi session'
    ],
    answer: [0, 2],
    explain: `**Đáp án đúng: A, C**

**A:** **Resumption PSK** = session ticket. Server tạo ticket mã hoá (AES-GCM) chứa {{resumption_master_secret}} + metadata (creation time, age, cipher suite...). Client lưu ticket, lần sau gửi trong {{pre_shared_key}} extension. Server giải mã, verify age < lifetime, kiểm tra {{early_data}} extension -> cho 0-RTT.

**C:** TLS 1.3 session ticket **stateless** ở server. Key mã hoá ticket chỉ server biết (xoay vòng định kỳ). Ticket chứa đủ secret để resume mà không cần server query DB/cache. Khác với TLS 1.2 session ID (server phải lưu state).

**Tại sao các đáp án sai:**
- **B (SAI):** External PSK **HỖ TRỢ 0-RTT** nếu cả hai bên đồng ý dùng PSK đó cho early data (RFC 8446 §2.2). Ví dụ: PSK từ out-of-band distribution (EAP, Kerberos) có thể dùng cho 0-RTT nếu policy cho phép.
- **D (SAI):** 0-RTT **KHÔNG** an toàn tuyệt đối chống replay. Data 0-RTT thiếu forward secrecy (dùng PSK cũ) và **có thể bị replay**. RFC 8446 §8 khuyến cáo **chỉ dùng 0-RTT cho request idempotent** (GET, PUT toàn bộ).` 
  },
  {
    id: 'qz-osnet-054',
    topic: 'osnet',
    level: 'senior',
    q: 'HTTP/2 flow control: receiver quảng cáo {{SETTINGS_INITIAL_WINDOW_SIZE}} (mặc định 65535 byte) và gửi {{WINDOW_UPDATE}} khi đã xử lý data. Điều gì xảy ra khi sender vượt window?',
    options: [
      'Sender bị block ở user-space cho đến khi nhận {{WINDOW_UPDATE}}. Không có penalty ở protocol level',
      'Sender **không được phép** gửi {{DATA}} frame vượt window. Nếu gửi -> receiver coi là **PROTOCOL_ERROR** (stream error), đóng stream bằng {{RST_STREAM}}',
      'Receiver tự động mở rộng window (auto-tuning) nên sender không bao giờ bị chặn',
      'Flow control chỉ áp dụng cho stream data, không áp dụng cho connection-level control frame (SETTINGS, PRIORITY)'
    ],
    answer: 1,
    explain: `**Đáp án đúng (B):** HTTP/2 flow control là **hợp đồng cứng** giữa sender/receiver.
- Mỗi stream có **send window** (mặc định 64KB). Sender **chỉ được gửi DATA frame** khi {{length <= window}}. Gửi DATA -> trừ window.
- Receiver xử lý data -> giải phóng buffer -> gửi {{WINDOW_UPDATE}} (delta) cho stream (hoặc connection-level window) -> sender cộng window.
- Nếu sender vi phạm (gửi DATA vượt window) -> receiver **PHẢI** coi là **PROTOCOL_ERROR** (RFC 9113 §5.2) -> gửi {{RST_STREAM}} cho stream đó (error code {{FLOW_CONTROL_ERROR}}). Connection vẫn sống, các stream khác không ảnh hưởng.
- Connection-level flow control riêng (window cho control frames như SETTINGS) cũng hoạt động tương tự.

**Tại sao các đáp án sai:**
- **A:** Vi phạm flow control là **protocol error**, không chỉ "block user-space". Receiver bắt buộc RST_STREAM.
- **C:** Receiver **không tự mở rộng** window. Window chỉ tăng khi receiver gửi {{WINDOW_UPDATE}} (ứng dụng xử lý xong data). Không có auto-tuning ở protocol level.
- **D:** Flow control áp dụng cho **cả connection-level** (control frames) và **stream-level**. {{SETTINGS}} frame cũng bị giới hạn bởi connection window.` 
  },
  {
    id: 'qz-osnet-055',
    topic: 'osnet',
    level: 'senior',
    q: 'Linux io_uring (kernel 5.1+) so với epoll cho high-performance I/O. Khác biệt cốt lõi nào KHÔNG đúng?',
    options: [
      'io_uring dùng **shared submission/completion queue (SQ/CQ)** giữa user-kernel (mmap). Syscall chỉ cần khi SQ full hoặc CQ empty ({{io_uring_enter}}), giảm context switch mạnh so với epoll',
      'io_uring hỗ trợ **async I/O thực sự** cho file (read/write) và network (send/recv/accept). epoll chỉ hỗ trợ network readiness, file I/O vẫn blocking',
      'io_uring **bắt buộc** dùng {{O_DIRECT}} cho file I/O; không hỗ trợ buffered I/O qua page cache',
      'io_uring có {{IOSQE_FIXED_FILE}} / {{IORING_REGISTER_FILES}} để pre-register fd, tránh tra bảng fd mỗi submit, giảm overhead'
    ],
    answer: 2,
    explain: `**Đáp án đúng (C) — câu KHÔNG đúng:** io_uring **HỖ TRỢ** buffered I/O (thông thường) **và** {{O_DIRECT}}. Pre-register fd ({{IORING_REGISTER_FILES}}) dùng cho cả hai. Không ép buộc {{O_DIRECT}}.

**Tại sao các đáp án khác ĐÚNG:**
- **A:** io_uring dùng **ring buffer mmap** (SQ/CQ). User điền SQE (Submission Queue Entry), kernel xử lý, điền CQE (Completion Queue Entry). Chỉ gọi {{io_uring_enter}} khi cần notify kernel / reap completion. Giảm syscall ~10-100x so với epoll+read/write loop.
- **B:** epoll chỉ báo **readiness** (socket ready). Đọc/ghi file qua epoll **không được** (regular file luôn "ready") -> phải dùng thread pool blocking. io_uring submit {{read}}/{{write}}/{{fsync}}/{{openat}}... cho file **async thực sự** (kernel dùng thread pool nội bộ {{io-wq}}).
- **D:** {{IORING_REGISTER_FILES}} đăng ký mảng fd lên kernel. Submit SQE chỉ cần index vào mảng -> tránh {{fdget}}/{{fdput}} lock contention. Quan trọng cho high-throughput (vd: database, storage engine).` 
  },
  {
    id: 'qz-osnet-056',
    topic: 'osnet',
    level: 'senior',
    multi: true,
    q: 'JVM socket buffer tuning: {{SO_RCVBUF}} / {{SO_SNDBUF}} và Linux {{net.core.rmem_max}} / {{net.core.wmem_max}}. Chọn 2 khẳng định ĐÚNG (Chọn 2):',
    options: [
      'Java {{Socket.setReceiveBufferSize(n)}} / {{setSendBufferSize(n)}} gọi {{setsockopt(SO_RCVBUF/SNDBUF)}}. Kernel **nhân đôi** giá trị này (dành nửa cho metadata). Giá trị thực tế = {{2 * n}}, nhưng bị clamp bởi {{net.core.rmem_max}} / {{wmem_max}}',
      'Để đạt throughput cao trên đường dài (high BDP), cần tăng **cả hai**: JVM buffer size VÀ sysctl {{rmem_max}}/{{wmem_max}} (vd 2.5MB cho 10Gbps cross-region). Chỉ tăng một bên không đủ',
      '{{net.ipv4.tcp_rmem}} / {{tcp_wmem}} (min, default, max) **không** ảnh hưởng socket đã set {{SO_RCVBUF}}/{{SNDBUF}} qua setsockopt; setsockopt ghi đè hoàn toàn',
      'Auto-tuning TCP ({{tcp_moderate_rcvbuf=1}}, mặc định bật) **tự động** điều chỉnh window dựa trên BDP, **bỏ qua** {{SO_RCVBUF}} do ứng dụng đặt. Không cần tune thủ công'
    ],
    answer: [0, 1],
    explain: `**Đáp án đúng: A, B**

**A:** Linux {{setsockopt(SO_RCVBUF, n)}} -> kernel lưu giá trị **{{2 * n}}** (một nửa cho data, một nửa cho metadata/struct sk_buff). {{getsockopt}} trả về giá trị **đã nhân 2**. Giá trị này bị clamp: {{min(2*n, net.core.rmem_max)}}. Tương tự {{SO_SNDBUF}} vs {{wmem_max}}.

**B:** Throughput TCP ≈ {{window / RTT}}. Window tối đa = {{min(SO_RCVBUF_actual, tcp_rmem[2], rwnd từ peer)}}. Trên đường dài (RTT 100ms, 10Gbps) BDP ≈ 125MB. Cần {{rmem_max}}/{{wmem_max}} ≥ BDP **VÀ** JVM set buffer size lớn. Chỉ tăng sysctl mà JVM để mặc định (khoảng 128KB-256KB) -> window vẫn bị chặn ở JVM. Chỉ tăng JVM mà sysctl thấp -> kernel clamp.

**Tại sao các đáp án sai:**
- **C (SAI):** {{tcp_rmem}} / {{tcp_wmem}} **VẪN ÁNH HƯỞNG** socket đã set {{SO_RCVBUF}}. Kernel lấy **min(giá trị setsockopt, tcp_rmem[2])**. {{tcp_rmem[2]}} (max) là trần cứng cho auto-tuning VÀ cho giá trị setsockopt. Muốn buffer lớn phải tăng **cả hai**.
- **D (SAI):** Auto-tuning **tuân thủ** {{SO_RCVBUF}}/{{SO_SNDBUF}} đặt thủ công. Nếu ứng dụng đặt buffer size -> auto-tuning dùng đó làm **tối thiểu** (floor) và có thể mở rộng lên đến {{tcp_rmem[2]}}. Không "bỏ qua". Nếu ứng dụng **không** đặt -> auto-tuning dùng {{tcp_rmem[1]}} (default) làm khởi đầu.` 
  },
  {
    id: 'qz-osnet-057',
    topic: 'osnet',
    level: 'senior',
    q: 'QUIC connection migration: client đổi network (WiFi -> 4G), IP/port đổi. Server nhận packet trên path mới. Quy trình path validation để tránh off-path attack là gì?',
    options: [
      'Server thấy CID khớp connection cũ -> chấp nhận packet ngay, migrate connection, không cần validation vì CID bí mật',
      'Server gửi **PATH_CHALLENGE** frame (random data) trên path mới. Client phải phản hồi **PATH_RESPONSE** với cùng data. Chỉ khi nhận PATH_RESPONSE hợp lệ, server mới migrate traffic sang path mới',
      'Client gửi packet với CID mới (CID rotation) trên path mới. Server tra CID mới -> connection cũ -> migrate tự động',
      'Migration chỉ xảy ra ở client. Server không tham gia; client tự chuyển traffic sang path mới khi thấy path cũ chết'
    ],
    answer: 1,
    explain: `**Đáp án đúng (B):** QUIC **path validation** (RFC 9000 §8.2) bắt buộc để chống **off-path attack** (attacker đoán CID, gán packet giả với source IP spoofed để server migrate traffic đến attacker).
- Server nhận packet trên path mới (IP/port mới) với CID hợp lệ -> **KHÔNG** migrate ngay.
- Server gửi {{PATH_CHALLENGE}} (frame chứa random 8-byte) **trên path mới** (địa chỉ vừa nhận).
- Client nhận challenge, phản hồi {{PATH_RESPONSE}} với **cùng 8-byte** đó.
- Server verify response khớp -> xác nhận client **thực sự** kiểm soát path mới -> **migrate** connection (cập nhật peer address, chuyển congestion controller state).

**CID rotation** (đổi CID định kỳ) là tính năng **privacy** (tránh linkability tracking), không phải cơ chế migration. Migration dùng CID **cũ** để liên kết connection.

**Tại sao các đáp án sai:**
- **A (SAI):** CID không đủ. Off-path attacker có thể brute-force/leak CID. **PHẢI** có path validation (challenge/response) mới migrate.
- **C (SAI):** CID rotation khác migration. Migration dùng CID hiện tại. CID mới được cấp **sau** migration (server gửi {{NEW_CONNECTION_ID}}).
- **D (SAI):** Server **PHẢI** tham gia validation. Client không tự quyết migrate; server mới update peer address.` 
  },
  {
    id: 'qz-osnet-058',
    topic: 'osnet',
    level: 'senior',
    q: 'Linux cgroups v2 Pressure Stall Information (PSI) tại {{/proc/pressure/cpu}}, {{/proc/pressure/memory}}, {{/proc/pressure/io}}. Metric nào phản ánh **container thực sự bị stall** do CPU throttling?',
    options: [
      'cpu {{some}} avg10: % thời gian **ít nhất một task** bị delay do CPU contention',
      'cpu {{full}} avg10: % thời gian **tất cả task** bị delay (system-wide stall). Container single-threaded -> {{some}} = {{full}}',
      'memory {{some}} avg60: % thời gian task bị delay do reclaim/swap. cpu metric không liên quan CPU throttling',
      'io {{full}} avg300: % thời gian tất cả task bị I/O wait'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** PSI **cpu {{some}}** = phần trăm thời gian trong cửa sổ (avg10/avg60/avg300) mà **có ít nhất một task** trong cgroup bị **stalled** (runnable nhưng không được scheduled) do CPU contention (throttling, share tranh giành). Đây là metric tốt nhất để phát hiện container bị **CPU throttle** mà không cần đọc {{cpu.stat}}.

- **cpu {{some}}**: ít nhất 1 task stall -> **phát hiện throttle sớm**, kể cả multi-thread app chỉ 1 thread bị throttle.
- **cpu {{full}}**: **tất cả** task stall (system-wide). Chỉ xảy ra khi CPU cạn kiệt hoàn toàn (vd: single-thread app bị throttle 100%, hoặc multi-thread nhưng tất cả cùng chờ CPU). Thường bằng 0 cho app multi-thread.
- **memory/io {{some/full}}**: liên quan memory reclaim/swap và I/O wait, **không** đo CPU throttling.

**Senior tip:** Alert khi {{cpu.some.avg10 > 10%}} (bị throttle > 10% thời gian). Kết hợp {{cpu.stat}} {{throttled_usec}} để đo lường chính xác. PSI **namespace-aware** (đúng trong container), khác {{load average}} (xem câu 029).` 
  },
  {
    id: 'qz-osnet-059',
    topic: 'osnet',
    level: 'senior',
    multi: true,
    q: 'TCP congestion control BBRv2/v3 (Linux 5.18+) so với BBRv1 và CUBIC. Chọn 2 khẳng định ĐÚNG (Chọn 2):',
    options: [
      'BBRv1 **không phản ứng với loss/ECN** -> chiếm bandwidth không công bằng với CUBIC trên buffer nông. BBRv2/v3 thêm **loss/ECN response**: phát hiện congestion qua ECN marking hoặc loss rate cao -> giảm pacing rate/cwnd',
      'BBRv2/v3 **bắt buộc** ECN trên router/switch mới hoạt động; không có ECN thì fallback về CUBIC',
      'BBRv3 (RFC 96xx draft) cải thiện **startup**: dùng {{pacing_gain}} giảm dần thay vì binary 1.25/0.75, giảm overshoot queue. CUBIC dùng {{HyStart++}} để thoát slow-start sớm hơn',
      'BBR mọi phiên bản **luôn** đặt cwnd = 2 * BDP. CUBIC cwnd tăng theo hàm bậc 3 -> BBR ổn định hơn, không bao giờ overshoot'
    ],
    answer: [0, 2],
    explain: `**Đáp án đúng: A, C**

**A:** BBRv1 **loss-insensitive** (không giảm cwnd khi loss/ECN). Trên buffer nhỏ (shallow buffer) hoặc RED, BBRv1 đẩy pacing rate cao -> fill queue -> loss -> CUBIC rút cwnd, BBRv1 không -> BBR chiếm đa số bandwidth (**RTT unfairness**). **BBRv2/v3** thêm **congestion response**: thấy ECN marking (CE bit) hoặc loss rate vượt ngưỡng -> giảm {{pacing_gain}}/{{cwnd_gain}}, hành xử công bằng hơn.

**C:** BBRv3 (Linux 6.6+, draft RFC) cải tiến **startup phase**: thay vì chu kỳ {{gain = [1.25, 0.75, 1, 1...]}} cố định, BBRv3 dùng {{pacing_gain}} **giảm dần mượt** (exponential decay) khi gần BDP, giảm **overshoot queue** (latency spike lúc startup). CUBIC dùng {{HyStart++}} (delay increase detection) để thoát slow-start sớm tránh bufferbloat.

**Tại sao các đáp án sai:**
- **B (SAI):** BBRv2/v3 **KHÔNG bắt buộc ECN**. Hoạt động tốt **không có ECN** (dùng loss rate làm signal thay thế). ECN giúp signal sớm/nhẹ hơn, nhưng không mandatory. Không fallback về CUBIC.
- **D (SAI):** BBR **KHÔNG** "luôn đặt cwnd = 2*BDP". {{cwnd_gain}} thay đổi theo phase: Startup cao (2~4), Drain thấp (0.5), ProbeBW dao động (1.0, 1.25, 0.75...), ProbeRTT giảm (0.5). **Có overshoot** (đặc biệt BBRv1 startup). CUBIC cubic function cũng overshoot khi buffer lớn.` 
  },
  {
    id: 'qz-osnet-060',
    topic: 'osnet',
    level: 'lead',
    q: 'TLS 1.3 key schedule: từ shared secret (ECDHE) hoặc PSK, qua HKDF-Extract/Expand sinh ra traffic secret. Traffic secret dùng làm gì?',
    options: [
      'Traffic secret **mã hoá trực tiếp** application data (AES-GCM key = traffic secret)',
      'Traffic secret là **input cho HKDF-Expand-Label** để derive **cipher key, IV, header protection key** cho từng epoch (handshake, early, application). Mỗi epoch có secret riêng',
      'Traffic secret dùng để ký certificate verify message, không dùng cho mã hoá data',
      'Traffic secret chỉ có ở server; client dùng pre-master secretderive key'
    ],
    answer: 1,
    explain: `**Đáp án đúng (B):** TLS 1.3 **key schedule** (RFC 8446 §7.1) phân cấp:
1. **Early secret** (từ PSK hoặc 0) -> derive {{client_early_traffic_secret}}, {{server_early_traffic_secret}} (cho 0-RTT).
2. **Handshake secret** (từ ECDHE shared secret + early secret) -> derive {{client_handshake_traffic_secret}}, {{server_handshake_traffic_secret}} (mã hoá handshake message sau ServerHello).
3. **Master secret** (từ handshake secret + finished hash) -> derive {{client_application_traffic_secret}}, {{server_application_traffic_secret}}, {{exporter_master_secret}}, {{resumption_master_secret}}.

Mỗi **traffic secret** (early/handshake/application) **KHÔNG** dùng trực tiếp làm cipher key. Thay vào đó, qua **HKDF-Expand-Label** (RFC 8446 §7.3) derive:
- **key** (16/32 byte cho AES-GCM/ChaCha20)
- **IV** (12 byte nonce base)
- **header protection key** (HP key cho packet number encryption)

**Key update** (RFC 8446 §7.2): Application traffic secret có thể **rotate** (update) bằng {{HKDF-Expand-Label(secret, "traffic key update", "", Hash.length)}} -> traffic secret mới -> key/IV/HP key mới. Cho phép forward secrecy trong session dài.

**Tại sao các đáp án sai:**
- **A (SAI):** Traffic secret **không** dùng trực tiếp làm key. Phải qua HKDF-Expand-Label derive key/IV/HP. Dùng trực tiếp sẽ vi phạm key separation.
- **C (SAI):** Traffic secret dùng cho **mã hoá data** (application epoch). CertificateVerify dùng {{handshake secret}} derive key ký.
- **D (SAI):** Cả client và server **đều có** traffic secret riêng (client_application, server_application). Không chỉ server.` 
  }
  ,
  {
    id: 'qz-osnet-061',
    topic: 'osnet',
    level: 'mid',
    q: 'App Java xử lý 2.000 request đồng thời. Bạn cân nhắc 2.000 platform thread (mỗi request một thread) so với virtual thread (Java 21+) trên một carrier pool nhỏ. Điều nào đúng về bộ nhớ và chi phí?',
    options: [
      'Process có không gian địa chỉ riêng; thread cùng process chia sẻ heap và phần lớn địa chỉ nhưng mỗi thread có stack, register, program counter riêng. 2.000 platform thread tốn khoảng 2.000 x 1MB stack ảo (mặc định -Xss), nhưng RSS chỉ gồm các trang thực sự chạm vào; chi phí tạo/lập lịch và bộ nhớ stack lớn hơn nhiều so với virtual thread được JVM quản lý, chạy trên ít carrier thread.',
      'Thread và process giống nhau, chỉ khác tên; cả hai đều có bộ nhớ riêng và stack riêng.',
      'Virtual thread là thread của OS, mỗi virtual thread chiếm một kernel thread 1:1 nên tốn RAM như platform thread.',
      'Process chia sẻ heap với thread nhưng mỗi thread có không gian địa chỉ riêng, còn process dùng chung bộ nhớ.'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** **Process vs thread.** Process là đơn vị sở hữu bộ nhớ: không gian địa chỉ, bảng file descriptor, các tài nguyên; thread là đơn vị thực thi bên trong process. Các thread cùng process **chia sẻ heap, dữ liệu toàn cục, mã code**, nhưng mỗi thread có **stack riêng** (cho biến cục bộ/đệ quy), register và program counter. Chia sẻ bộ nhớ nhanh hơn IPC nhưng phải đồng bộ (lock, atomic) để tránh race; process có địa chỉ riêng nên cô lập tốt hơn, cần IPC/socket để trao đổi.

**Platform thread vs virtual thread.** Platform thread thường map 1:1 với thread của OS (Java thread -> native thread). Tạo một platform thread tốn tài nguyên kernel và một vùng stack; mặc định JVM x86-64 Linux dùng khoảng 1MB stack ảo cho mỗi thread (có thể đổi bằng -Xss), nhưng **RSS chỉ gồm các trang thực sự được chạm vào**, nên 2.000 thread không nhất thiết dùng 2GB RAM thật. Vẫn có chi phí lập lịch, ngữ cảnh, tài nguyên kernel, và giới hạn theo ulimit/thread pool.

Virtual thread (Java 21+) là thread do **JVM quản lý**, không map 1:1 với OS thread. Nhiều virtual thread chạy trên ít **carrier thread** (ForkJoinPool, mặc định theo số core). Khi virtual thread block ở I/O, JVM có thể unmount nó và dùng carrier cho thread khác, nên chi phí tạo/chiếm dụng thấp hơn nhiều; đủ để có hàng chục nghìn hoặc hơn cho tác vụ blocking I/O. Nhưng virtual thread **không** làm CPU-bound nhanh hơn: vẫn cần CPU/core; và có cảnh báo pin (ví dụ synchronized/native trên một số bản, đã cải thiện ở các JDK mới) khiến virtual thread giữ nguyên carrier, giảm lợi thế.

**Pitfall:** 2.000 platform thread có thể do thread-per-request cấu hình sai; hãy dùng pool phù hợp tải, hoặc virtual thread cho I/O, đo bằng metrics (số thread, RSS, CPU, p99). Virtual thread + ThreadLocal dùng sai cũng tốn RAM; mỗi virtual thread có thể có ThreadLocal riêng.

**Senior tip:** chọn mô hình theo loại tải: I/O chờ nhiều -> virtual thread/NIO; CPU-bound -> pool theo core; đừng dùng 2.000 platform thread chỉ để "cho nhanh" khi chưa đo.

**Tại sao các đáp án sai:**
- **B (SAI):** Thread và process không giống nhau: process có không gian địa chỉ riêng, thread cùng process chia sẻ heap và phần lớn địa chỉ.
- **C (SAI):** Virtual thread không phải OS thread 1:1; JVM quản lý và chạy nhiều virtual thread trên ít carrier thread.
- **D (SAI):** Đảo vai: thread chia sẻ heap, process có địa chỉ riêng; không phải process dùng chung bộ nhớ.`
  }
  ,
  {
    id: 'qz-osnet-062',
    topic: 'osnet',
    level: 'mid',
    q: 'Monitoring app Java: pidstat -w cho cswch/s khoảng 8.000 và nvcswch/s khoảng 2.000, CPU một core chạy 100%, p99 tăng. Giải thích voluntary/involuntary context switch và cách đọc con số này.',
    options: [
      'Context switch là CPU chuyển luồng thực thi. Voluntary: thread tự block/chờ (I/O, lock, sleep) -> thường là cswch - nvcswch. Involuntary: hết time slice hoặc bị scheduler preempt -> nvcswch. Chi phí: save/restore register, kernel stack, cache/TLB bẩn; thread cùng address space tránh đổi page table nhưng không miễn phí cache. 8.000 switch/s không tự động lỗi; cần so với công việc và số thread. nvcswch cao gợi ý thiếu CPU/preempt; cswch tổng cao do nhiều thread block I/O hoặc thread pool quá lớn.',
      'Context switch chỉ xảy ra khi process crash, nên 8.000/s là dấu hiệu crash.',
      'Voluntary là switch do kernel cắt time slice, involuntary là thread tự block; ngược lại.',
      'Context switch miễn phí vì không lưu trạng thái; 8.000/s không ảnh hưởng p99.'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** **Context switch** là việc scheduler chuyển CPU từ một task (thread/process) sang task khác. **Voluntary**: thread tự chủ động block/chờ (I/O, lock, sleep, wait) và scheduler chọn task khác; thường không bị cắt ngang giữa chừng. **Involuntary**: thread hết time slice hoặc bị interrupt/preempt bởi task ưu tiên hơn; hệ thống chọn task khác dù thread chưa block.

{{pidstat -w}} báo {{cswch/s}} = tổng context switch/s, {{nvcswch/s}} = **non-voluntary** (involuntary). Vậy voluntary xấp xỉ {{cswch - nvcswch}}. Con số cao không tự động là lỗi: server có nhiều connection block I/O có thể bật switch; nhưng nếu CPU một core 100% và p99 tăng, hãy xem nhịp switch so với công việc, số thread, lock contention, oversubscription CPU.

**Tại sao tốn kém:** phải save/restore register, program counter, stack/kernel context, cập nhật scheduler; có thể làm CPU cache/TLB bẩn (đặc biệt đổi process/address space). Thread cùng process chia sẻ address space nên tránh một phần đổi page table, nhưng vẫn có cache/TLB và chi phí kernel. Context switch không phải "miễn phí" và không nên ước lượng bằng một con số cố định.

**Đọc số liệu:** nvcswch cao gợi ý bị preempt/thiếu CPU (nhiều runnable hơn core); cswch tổng cao do nhiều thread block I/O hoặc pool quá lớn. So sánh với {{vmstat}} (r, b, wa), {{pidstat -u}}, {{perf sched}}, thread dump. Tăng pool không cứu được khi CPU thiếu; giảm thread/lock hoặc tách I/O thường tốt hơn.

**Senior tip:** context switch là dấu hiệu của **áp lực lập lịch**, không phải bản chất lỗi; hãy phân biệt app tạo quá nhiều thread/không giải phóng I/O vs kernel cắt vì CPU thiếu.

**Tại sao các đáp án sai:**
- **B (SAI):** Context switch xảy ra khi có task runnable/block, không chỉ khi process crash; 8.000/s có thể bình thường hoặc cao tùy tải.
- **C (SAI):** Voluntary/involuntary bị đảo: voluntary là thread tự block, involuntary là hết time slice/preempt.
- **D (SAI):** Context switch có chi phí (save/register, cache/TLB); 8.000/s có thể ảnh hưởng p99 nếu áp lực lập lịch cao.`
  }
  ,
  {
    id: 'qz-osnet-063',
    topic: 'osnet',
    level: 'mid',
    multi: true,
    q: 'Hai thread Java dùng ReentrantLock: T1 giữ A rồi chờ B, T2 giữ B rồi chờ A. Điều nào đúng về bốn điều kiện Coffman và cách ngăn? (Chọn 2)',
    options: [
      'Mutual exclusion, Hold and wait, No preemption, Circular wait là bốn điều kiện cần thiết (Coffman): phải cùng xuất hiện thì deadlock mới có thể xảy ra, nhưng đủ bốn không đảm bảo luôn deadlock.',
      'Giữ mọi lock theo thứ tự toàn cục (vd A < B) phá Circular wait và ngăn được kiểu deadlock này; các cách khác là timeout/retry có kiểm soát, hoặc detect và recovery.',
      'Chỉ cần Circular wait là đủ; ba điều kiện còn lại không cần thiết.',
      'Deadlock không liên quan thứ tự lock; chỉ cần hai thread dùng cùng một ReentrantLock là đủ.'
    ],
    answer: [0, 1],
    explain: `**Đáp án đúng (A, B):** Bốn điều kiện Coffman: (1) **Mutual exclusion**: tài nguyên (lock, bộ nhớ, printer) không chia sẻ được cho nhiều thread cùng lúc. (2) **Hold and wait**: thread giữ một tài nguyên và chờ tài nguyên khác. (3) **No preemption**: tài nguyên không bị thu hồi ép buộc; chỉ chủ động giải phóng. (4) **Circular wait**: tập thread tạo chu trình T1 chờ T2, T2 chờ T3... Tk chờ T1. Đề bài: T1 giữ A chờ B, T2 giữ B chờ A -> circular wait.

Bốn điều kiện là **cần thiết** cho deadlock có thể xảy ra, không phải **đủ** để chắc chắn deadlock; thứ tự phát sinh và thời điểm quyết định. Phá một điều kiện là ngăn được: thứ tự lock toàn cục phá circular wait; timeout/retry có kiểm soát và/hoặc detect/recovery là cách ứng phó; khóa theo thứ tự tránh deadlock ở mức thiết kế. ReentrantLock reentrant theo cùng thread, không làm thay đổi bốn điều kiện giữa các thread.

**Phân biệt:** deadlock (mọi thread chờ vĩnh viễn) vs starvation (thread bị chờ lâu nhưng vẫn tiến) vs livelock (thread thay đổi nhưng không tiến). Trong DB, deadlock thường do thứ tự row/lock; DB có thể detect/rollback; app nên retry idempotent với backoff.

**Tại sao các đáp án sai:**
- **C (SAI):** Circular wait là điều kiện, không phải điều kiện duy nhất; thiếu mutual exclusion/hold and wait/no preemption thì không thể có deadlock kiểu đó.
- **D (SAI):** Thứ tự lock chính là cách phá circular wait; cùng một ReentrantLock không tự động gây deadlock nếu chỉ một thread giữ/ không có chu trình chờ.`
  }
  ,
  {
    id: 'qz-osnet-064',
    topic: 'osnet',
    level: 'senior',
    q: 'Bạn dùng MappedByteBuffer để đọc file 10GB. Lần đầu truy cập mỗi page 4KB gây page fault. Phân biệt minor page fault (trang đã có trong RAM) và major page fault (phải đọc đĩa/swap), và ảnh hưởng latency/GC.',
    options: [
      'Minor: trang chưa trong page table nhưng dữ liệu đã ở RAM (page cache/anon) -> kernel cập nhật PTE, không đĩa, thường micro-giây. Major: trang chưa ở RAM -> đọc đĩa/swap, mất ms; nhiều major fault làm latency bổng, throughput giảm, JVM có thể chậm dù Xmx không đổi. TLB miss -> walk page table; TLB hit nhanh. Page replacement quyết định trang bị đẩy ra; working set > RAM -> thrashing.',
      'Minor luôn đọc đĩa, major chỉ cập nhật PTE.',
      'Page fault là segfault khiến JVM kill process; MappedByteBuffer không dùng page fault.',
      'TLB là bộ cache trong JVM, không liên quan hệ điều hành.'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** **Virtual memory** cho mỗi process không gian địa chỉ ảo; page (thường 4KB) được ánh xạ qua page table đến frame RAM hoặc đĩa. **MMU** dịch địa chỉ ảo -> vật lý; **TLB** cache ánh xạ gần đây. **Page fault** xảy ra khi truy cập trang không hợp lệ/not present. Kernel xử lý: tìm trang trong page cache/RAM; nếu có -> cập nhật PTE (minor fault, không đĩa, thường micro-giây); nếu chưa -> đọc đĩa/swap (major fault, ms), có thể read-ahead, cập nhật PTE, retry lệnh. Nếu không có frame/trống -> page replacement (thay trang, nếu dirty ghi đĩa), có thể trì hoãn.

**Minor vs major:** minor = dữ liệu đã ở RAM nhưng chưa map (file page cache, anon zero page, stack grow); major = phải lấy từ đĩa/swap. Major phổ biến khi working set lớn, file lạnh, swap. Nhiều major fault làm p99/throughput tệ, CPU có thời gian chờ I/O, nhưng không nhất khiến GC chạy; GC là chuyện khác (duyệt heap). MappedByteBuffer map file 10GB không cấp phát 10GB heap; trang được nạp theo nhu cầu, nhưng OS có thể dùng RAM làm page cache và đẩy ra khi cần; phải close/unmap/cleanup để tránh giữ fd/mapped region.

**TLB:** miss -> page table walk (nhiều level), có thể tốn vài chục ns; hit nhanh. TLB flush khi context switch process/ASID; thread cùng process giảm tần suất. **Page replacement** (LRU/CLOCK/phương thức của OS) quyết định trang bị đẩy; working set > RAM -> thrashing (fault liên tục, throughput sụp). **Pitfall:** mmap file lớn không đọc hết vẫn tiết kiệm, nhưng random access nhiều page có thể chậm hơn đọc tuần tự; memory-mapped I/O không thay được fsync/đọc consistency.

**Senior tip:** dùng {{vmstat}}/perf/{{/proc/vmstat}} ({{pgfault}}, {{pgmajfault}}), {{pmap}}/{{smaps}} để nhìn mapping; đo major fault rate, không chỉ RSS. Với Java, native memory/direct buffer có page fault riêng; heap virtual size lớn không đồng nghĩa RSS.

**Tại sao các đáp án sai:**
- **B (SAI):** Minor không đọc đĩa khi trang đã trong page cache/RAM; major mới phải đọc đĩa/swap.
- **C (SAI):** Page fault không phải segfault; MappedByteBuffer dùng page fault để nạp trang, không làm JVM kill process.
- **D (SAI):** TLB là cache ánh xạ của MMU/CPU, không phải bộ cache trong JVM.`
  }
  ,
  {
    id: 'qz-osnet-065',
    topic: 'osnet',
    level: 'mid',
    q: 'Trong Linux, file descriptor (fd) là gì và tại sao socket cũng là fd? Sau accept() một connection, bạn cần làm gì để không rò rỉ fd?',
    options: [
      'FD là số nguyên (0/1/2 là stdin/stdout/stderr) làm index vào bảng fd của process, trỏ tới open file description/struct file trong kernel. Socket là một kernel object giống file, nên accept() trả fd số nguyên. Mỗi fd phải close() (hoặc stream/response được đóng đúng) khi không dùng; fd bị giới hạn theo ulimit -n (RLIMIT_NOFILE), rò rỉ dẫn EMFILE. fork() kế thừa bảng fd; exec() thường giữ fd trừ khi có FD_CLOEXEC.',
      'FD là con trỏ trực tiếp vào bộ nhớ user; socket là fd riêng, không liên quan.',
      'FD chỉ dùng cho file trên đĩa, socket không phải fd nên accept() trả struct.',
      'FD là số quốc tế của socket trong DNS; close() không cần vì OS tự dọn khi process kết thúc.'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** **File descriptor (fd)** là số nguyên không âm (0, 1, 2 thường là stdin, stdout, stderr) làm **index vào bảng fd của process**. Bảng fd trỏ tới **open file description** (struct file) trong kernel, nơi chứa trạng thái file, offset, flags. Vì vậy fd là một "kênh" mở, không phải con trỏ bộ nhớ user. Socket trên Unix là một loại kernel object mở, nên {{accept()}} trả fd số nguyên cho connection mới; {{read}}/{{write}}/{{close}} dùng fd.

**Quản lý:** mỗi process có bảng fd riêng; {{fork()}} copy bảng fd (các entry trỏ cùng open file description, offset/state chia sẻ), {{exec()}} thường giữ fd trừ khi fd có {{FD_CLOEXEC}} (hoặc mở bằng {{O_CLOEXEC}}) -> tự đóng ở exec. {{dup}}/{{dup2}} tạo fd mới trỏ cùng open file description; {{close}} giảm tham chiếu. FD bị giới hạn per process theo {{RLIMIT_NOFILE}} ({{ulimit -n}}), và hệ thống theo {{fs.file-max}}; chạm trần -> **EMFILE** (process), {{ENFILE}} là hệ thống. Rò rỉ fd (không close socket/stream/response) làm fd tăng, cuối cùng không mở được file/socket; dấu hiệu: {{lsof -p}}, {{/proc/<pid>/fd}}, {{ss}}.

**Pitfall:** đóng sai (double close, close fd bị tái sử dụng), không đóng response body/stream, pool trả connection nhưng fd/IO chưa dọn; {{fork}} kế thừa fd có thể lộ socket/secret tới process con. Trong Java, dùng try-with-resources, đóng response/stream, kiểm tra pool; không giả định Java expose fd tùy ý. **Senior tip:** fd là tài nguyên hệ thống, theo dõi như connection/pool; hạn chế mở/đóng trong loop, reuse connection/pool, và đặt timeout/limit.

**Tại sao các đáp án sai:**
- **B (SAI):** FD không phải con trỏ bộ nhớ user; socket là một fd/kernel object, không phải thứ "riêng, không liên quan".
- **C (SAI):** FD dùng cho mọi file/kernel object (socket, pipe, file), không chỉ file đĩa; accept() trả số nguyên.
- **D (SAI):** FD không phải số DNS; OS không tự dọn fd khi process còn sống, nên cần close/tránh rò rỉ.`
  }
  ,
  {
    id: 'qz-osnet-066',
    topic: 'osnet',
    level: 'mid',
    multi: true,
    q: 'Chọn 2 khẳng định ĐÚNG về TCP và UDP (Chọn 2)',
    options: [
      'TCP connection-oriented, đảm bảo thứ tự và giao lại cho dữ liệu; UDP connectionless, không đảm bảo giao/thứ tự, overhead thấp, phù hợp realtime (voice/game) và DNS thường.',
      'UDP đảm bảo thứ tự và giao tin nhắn nhưng không có connection; TCP nhanh hơn UDP vì không cần handshake.',
      'Cả TCP và UDP đều connection-oriented; khác nhau chỉ là TCP có kiểm soát tải.',
      'UDP nhẹ hơn cho request ngắn vì không handshake; HTTP/3 dùng QUIC trên UDP, bổ sung độ tin cậy và multiplexing ở user-space, nên không mâu thuẫn với việc UDP cơ bản không đảm bảo.'
    ],
    answer: [0, 3],
    explain: `**Đáp án đúng (A, D):** **TCP** là transport connection-oriented: handshake 3-way, seq/ack, retransmission khi mất gói, sắp xếp lại theo seq, flow control (window) và congestion control. Đảm bảo byte stream đến đúng thứ tự (trong phạm vi connection), nhưng không đảm bảo "message" nếu app tự gói. **UDP** connectionless: không handshake, không đảm bảo giao/thứ tự, không congestion control (thuật toán cổ điển), overhead nhỏ, phù hợp ứng dụng realtime/voice/game/DNS query nhỏ; ứng dụng tự xử lý mất gói/retransmit nếu cần.

**DNS** thường dùng UDP port 53 cho query nhỏ; phản hồi lớn hoặc zone transfer dùng TCP (bit TC/trường hợp đặc biệt). **HTTP/3** dùng QUIC chạy trên UDP, nhưng QUIC ở user-space bổ sung reliability, ordering theo stream, multiplexing, handshake nhanh (TLS 1.3), nên "UDP không đảm bảo" không có nghĩa HTTP/3 không đáng tin.

**Tại sao các đáp án sai:**
- **B (SAI):** UDP không đảm bảo thứ tự/giao; TCP có handshake nên thường nặng hơn, không "nhanh hơn vì không cần handshake" theo kiểu đó.
- **C (SAI):** UDP không connection-oriented; cả hai khác nhau ở cả kết nối, độ tin cậy, thứ tự, kiểm soát tải.`
  }
  ,
  {
    id: 'qz-osnet-067',
    topic: 'osnet',
    level: 'senior',
    q: 'Client gửi SYN, server trả SYN-ACK, client gửi ACK. Mỗi bước dùng sequence/ack thế nào và vì sao cần ACK cuối?',
    options: [
      'SYN: client chọn ISN=x, gửi seq=x, ACK không set (SYN consumes one seq). Server phản hồi SYN-ACK với seq=y, ack=x+1. Client ACK: seq=x+1, ack=y+1. ACK cuối xác nhận server nhận được ISN/server seq, đồng thời client xác nhận server nhận SYN-ACK; cả hai chuyển ESTABLISHED. Cần ACK cuối để server biết client sẵn sàng và tránh SYN cũ/mất handshake gây kết nối sai; SYN/ACK có seq riêng, không phải gói dữ liệu.',
      'SYN chứa dữ liệu ứng dụng, SYN-ACK là ACK, ACK cuối không cần.',
      'Cả ba gói đều cùng seq, ack không dùng; handshake chỉ để tạo port.',
      'Server gửi ACK cho SYN, client gửi SYN-ACK, thứ tự đảo.'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** TCP sequence/ack: client chọn **ISN=x**, {{SYN}} có seq=x (SYN consumes one sequence number), ACK không set. Server phản hồi **SYN-ACK** với seq=y (ISN server), ack=x+1 (xác nhận x, cộng 1 vì SYN đã consume). Client gửi **ACK** seq=x+1, ack=y+1. Sau đó cả hai chuyển {{ESTABLISHED}}. ACK cuối quan trọng: client đã xác nhận server nhận SYN-ACK/server ISN; server cần biết client sẵn sàng và nhận đúng ISN. Nếu mất ACK cuối, server thường retransmit SYN-ACK; ACK lặp vẫn được hiểu là xác nhận. Ba bước khép vòng xác nhận hai chiều: server cần xác nhận ISN client (qua ack=x+1), client cần xác nhận ISN server (qua ack=y+1).

**Vì sao cần bước thứ ba:** nếu chỉ 2 bước, server chưa chắc client nhận được SYN-ACK/ISN server; có thể tạo kết nối một chiều hoặc nhận dữ liệu cũ. **Simultaneous open** (xem câu 051) khi cả hai gửi SYN cùng lúc; kernel xử lý đặc biệt. **SYN flood** (021) lấp SYN queue; SYN cookies giảm lưu trạng thái. **Pitfall:** ISN nên ngẫu nhiên (tránh đoán/prevent old connection confusion), sequence wrap, retransmit, duplicate ACK. TCP Fast Open có thể gửi data trong SYN nhưng cần cookie/trusted và không mặc định.

**Senior tip:** 3-way là cơ chế, không phải "chờ 3 giây"; RTT handshake ảnh hưởng latency connection mới, nên connection reuse/keep-alive/QUIC 0-RTT quan trọng.

**Tại sao các đáp án sai:**
- **B (SAI):** SYN không chứa dữ liệu ứng dụng (trừ TFO tùy chọn), SYN-ACK không phải ACK, và ACK cuối cần thiết.
- **C (SAI):** Seq/ack khác nhau; SYN consumes một số seq, handshake để thiết lập connection và trao ISN, không chỉ tạo port.
- **D (SAI):** Thứ tự đúng là client SYN -> server SYN-ACK -> client ACK.`
  }
  ,
  {
    id: 'qz-osnet-068',
    topic: 'osnet',
    level: 'senior',
    q: 'Server Java có hàng nghìn connection ở CLOSE_WAIT và một phần ở TIME_WAIT. Giải thích khác nhau và vì sao CLOSE_WAIT tăng liên tục là dấu hiệu app không đóng socket, không phải kernel.',
    options: [
      'CLOSE_WAIT: peer đã gửi FIN (server biết kết thúc nửa nhận), nhưng app chưa gọi close()/đóng stream -> server giữ socket/fd chờ app đóng. TIME_WAIT: server (hoặc client) là active closer, đã gửi FIN và nhận ACK, giữ 2xMSL (thường ~60s Linux) để ACK cuối/tránh gói trễ. CLOSE_WAIT tăng = app/connection pool không đóng; OS không tự đóng vì app còn sở hữu fd. TIME_WAIT là trạng thái bình thường sau đóng chủ động, không phải lỗi; xử lý gốc là đóng đúng, kiểm tra pool/leak, timeout.',
      'CLOSE_WAIT là active closer chờ peer ACK; TIME_WAIT là peer gửi FIN chờ app close.',
      'Cả hai đều là kernel tự xoá sau 60s, app không liên quan.',
      'CLOSE_WAIT là lỗi kernel, TIME_WAIT là lỗi app; đảo lại.'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** State machine TCP: khi peer gửi FIN, phía nhận chuyển **CLOSE_WAIT** (đã nhận FIN, nửa nhận đã đóng, nhưng app chưa gọi close() nên nửa ghi/và fd vẫn mở). Khi app finally gọi close(), server gửi FIN và chuyển {{LAST_ACK}}, sau khi nhận ACK cuối thì xoá. **TIME_WAIT** là của **active closer** - bên gửi FIN trước và nhận ACK cuối - giữ ~2xMSL (Linux thường 60s) để đảm bảo ACK cuối đến được (nếu mất, peer retransmit FIN còn socket này ACK lại) và để gói trễ của connection cũ không nhầm với connection mới cùng 4-tuple.

**Vì sao CLOSE_WAIT tăng:** peer đã đóng, nhưng app/connection pool chưa đóng socket/response; OS không thể tự đóng vì fd thuộc app. Đây là **leak/lifecycle bug** ở app, không lỗi kernel. Nguyên nhân thường gặp: không đóng response body/stream, pool trả connection nhưng chưa close/reset, thread giữ socket, exception chưa finally, timeout không gắn đóng. CLOSE_WAIT tồn tại ngắn khi app đang xử lý response là bình thường; tăng liên tục/quá nhiều là dấu hiệu xấu. Kiểm tra: {{ss -tan state close-wait}}, {{lsof -p}}, thread dump, metrics số connection theo state; sửa lifecycle và pool validation/eviction.

**TIME_WAIT:** trạng thái bình thường của active closer; 2xMSL không phải lỗi. Nhiều TIME_WAIT với connection ngắn có thể cạn ephemeral port (câu 001/022/050); xử lý gốc là keep-alive/pool/giảm mở-đóng, và tùy tình huống {{tcp_tw_reuse}} cho outbound, {{SO_REUSEADDR}}/{{SO_REUSEPORT}} cho bind (022/040). {{tcp_fin_timeout}} điều khiển FIN_WAIT_2, không phải TIME_WAIT. SO_LINGER 0/RST có thể bỏ TIME_WAIT nhưng rủi ro mất dữ liệu/reset, tránh production khi chưa hiểu.

**Senior tip:** phân biệt "app chưa close" (CLOSE_WAIT) với "đóng chủ động chờ 2MSL" (TIME_WAIT); theo dõi số theo state và fix ownership/lifecycle, không chỉ tăng timeout/ulimit.

**Tại sao các đáp án sai:**
- **B (SAI):** Đảo vai: CLOSE_WAIT là passive close chờ app close, TIME_WAIT là active closer chờ 2MSL.
- **C (SAI):** Không phải kernel tự xoá sau 60s; CLOSE_WAIT nằm đợi app close, TIME_WAIT là active closer.
- **D (SAI):** Đảo lại cả hai; cả hai liên quan lifecycle/app, không phải lỗi kernel thuần tuý.`
  }
  ,
  {
    id: 'qz-osnet-069',
    topic: 'osnet',
    level: 'mid',
    q: 'Bạn làm việc với DNS để resolve tên service. Điều nào đúng về bản ghi DNS và TTL?',
    options: [
      'A ánh xạ tên -> IPv4, AAAA -> IPv6, CNAME ánh xạ tên -> tên khác (không đặt cùng bản ghi khác ở cùng tên; apex thường không dùng CNAME), MX chỉ định mail server. TTL là số giây resolver/client có thể cache bản ghi; resolver phân cấp và caching, negative cache riêng cho NXDOMAIN.',
      'CNAME lưu trực tiếp IP; A lưu tên khác; MX dùng cho HTTP.',
      'TTL là thời gian TCP connection; DNS không có TTL.',
      'AAAA là bản ghi mail; MX là IPv6.'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** **A** ánh xạ tên -> IPv4, **AAAA** -> IPv6, **CNAME** ánh xạ tên -> tên khác (không phải IP), **MX** chỉ định mail server, còn NS/TXT/SRV cũng dùng cho các mục đích khác. CNAME không được đặt cùng bản ghi khác tại cùng owner name (trừ các trường hợp đặc biệt), và theo quy ước không dùng cho zone apex; một số provider hỗ trợ ALIAS/ANAME cho apex. **TTL** là số giây mà resolver/client có thể cache bản ghi; resolver phân cấp (root -> TLD -> authoritative) và caching, có negative cache riêng cho NXDOMAIN/timeout.

TTL không phải thời gian TCP connection, cũng không phải "độ bền của service". Bản ghi có thể thay đổi; client/resolver vẫn dùng cache cũ đến hết TTL (hoặc lâu hơn nếu resolver tuỳ ý/minimum TTL). CNAME chain thêm một bước query, có thể tăng latency; A/AAAA trực tiếp ít bước. DNS load balancing có thể dùng nhiều A/AAAA, GeoDNS, health-checked DNS/LB.

**Pitfall:** TTL quá cao làm thay đổi IP/DNS chậm; CNAME sai/áp cho apex; bỏ qua negative cache (025); DNS server lỗi ảnh hưởng mọi resolve. **Senior tip:** chọn TTL theo tần suất thay đổi và tải query; không chỉ tin TTL, hãy dùng health check/LB và monitor resolution latency/error.

**Tại sao các đáp án sai:**
- **B (SAI):** CNAME không lưu IP (là alias tên), A lưu IP, MX không dùng cho HTTP.
- **C (SAI):** TTL là số giây cache DNS, không phải thời gian TCP; DNS có TTL.
- **D (SAI):** AAAA là IPv6, MX là mail server; không phải mail/IPv6 như mô tả.`
  }
  ,
  {
    id: 'qz-osnet-070',
    topic: 'osnet',
    level: 'senior',
    q: 'Một trang 100 tài nguyên (HTML, CSS, JS, ảnh) tải qua HTTP/1.1 keep-alive (trình duyệt mở khoảng 6 connection/host) so với HTTP/2. Điều nào đúng?',
    options: [
      'HTTP/1.1 keep-alive tái sử dụng connection nhưng mỗi connection xử lý request theo thứ tự; pipelining tồn tại nhưng ít được dùng và dễ head-of-line. HTTP/2 dùng framing binary, nhiều stream trên 1 TCP connection, mỗi stream có frame riêng, HPACK nén header, flow control theo stream/connection; vẫn có HOL ở TCP (xem câu 013).',
      'HTTP/1.1 không keep-alive, mỗi request connection mới; HTTP/2 bỏ TCP.',
      'HTTP/2 dùng nhiều connection TCP để tránh HOL, HTTP/1.1 dùng 1 connection.',
      'HTTP/2 nén body bằng gzip, HTTP/1.1 không nén header.'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** **HTTP/1.1 keep-alive** cho phép tái sử dụng một TCP connection cho nhiều request/response, nhưng mặc định mỗi connection xử lý request theo thứ tự. **Pipelining** (gửi request tiếp trước khi nhận response) có mặt trên giấy, nhưng response phải theo thứ tự, nên một response chậm/ mất gói làm block các request sau (HOL); trình duyệt/proxy hầu như không dùng thực tế. Trình duyệt thường mở nhiều connection song song per host (lịch sử ~6) để song song hóa.

**HTTP/2** dùng framing binary, nhiều **stream** trên một TCP connection, frame được xen kẽ; **HPACK** nén header (bảng tĩnh/động, Huffman); **flow control** theo stream và connection; server push từng được thiết kế nhưng đã deprecated/browser không dùng. Multiplexing xóa HOL ở tầng HTTP/2, nhưng TCP vẫn đảm bảo giao theo thứ tự byte -> nếu mất gói, các stream khác có thể chờ (HOL ở TCP, xem câu 013). HTTP/3/QUIC trên UDP giảm HOL TCP bằng stream độc lập.

**Trade-off:** HTTP/2 thường tốt cho nhiều tài nguyên nhỏ/nhưng không tuyệt đối nhanh hơn; có overhead CPU/băng thông, HPACK, TLS, và đôi khi HTTP/1.1 + nhiều connection vẫn tốt trong điều kiện nhất định. Server push phức tạp, khó đo/rollback. **Pitfall:** nghĩ HTTP/2 xóa mọi HOL; proxy/load balancer không hỗ trợ HTTP/2 hoặc chuyển về HTTP/1.1 upstream; giới hạn concurrent streams. **Senior tip:** đo theo resource/connection/loss, dùng HTTP/2 cho nhiều resource, HTTP/3 ở mạng lossy, kết hợp cache/compression và tách resource hợp lý.

**Tại sao các đáp án sai:**
- **B (SAI):** HTTP/1.1 có keep-alive; HTTP/2 vẫn chạy trên TCP (HTTP/3 mới dùng QUIC/UDP).
- **C (SAI):** HTTP/2 dùng một TCP connection nhiều stream, không phải nhiều connection; HTTP/1.1 có thể nhiều connection song song.
- **D (SAI):** HTTP/2 nén header bằng HPACK; HTTP/1.1 cũng có nén body qua Content-Encoding, không phải "không nén header".`
  }
  ,
  {
    id: 'qz-osnet-071',
    topic: 'osnet',
    level: 'mid',
    q: 'Trong TLS handshake, client và server gửi Finished. Mục đích chính của Finished là gì?',
    options: [
      'Finished là MAC/AEAD tính trên toàn bộ transcript handshake bằng traffic secret, chứng minh hai bên thấy cùng dữ liệu và không bị chèn/sửa giữa handshake; nó khép lại phổ thông xác thực/đàm phán trước khi ứng dụng gửi data.',
      'Finished là chứng chỉ số của client, dùng để authenticate server.',
      'Finished là khóa symmetric được gửi đi để mã hoá data.',
      'Finished chỉ dùng TLS 1.2; TLS 1.3 bỏ Finished.'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** **Finished** là {{verify_data}} (MAC trong TLS 1.2, AEAD trong TLS 1.3) tính trên **toàn bộ transcript handshake** bằng **handshake traffic secret**. Nó chứng minh hai bên cùng derive secret và cùng thấy các message handshake (ClientHello/ServerHello, certificate, key exchange, các tham số), nên phát hiện bị chèn/sửa/MITM và xác nhận đàm phán. Nó không phải chứng chỉ, không phải khóa được gửi đi, và TLS 1.3 **vẫn có** Finished (một số message handshake được mã hoá, nhưng Finished vẫn dùng để khép lại).

**Chứng minh danh tính** xảy ra ở bước **xác thực certificate** (client kiểm tra chain, hostname, thời hạn; mTLS thêm client certificate). Finished chỉ "khóa" transcript và key schedule. **Pitfall:** coi Finished là thay thế kiểm tra certificate; tưởng TLS 1.3 không có Finished; nhầm 0-RTT early data với Finished (0-RTT dùng PSK/early secret, có rủi ro replay ở câu 023). **Senior tip:** hiểu tách biệt: handshake/Finished bảo vệ toàn vẹn và negotiation; certificate validation bảo vệ danh tính; key schedule/record layer bảo vệ data.

**Tại sao các đáp án sai:**
- **B (SAI):** Finished không phải chứng chỉ; xác thực certificate là bước riêng.
- **C (SAI):** Finished không phải khóa được gửi đi; khóa derive từ key exchange/PSK qua key schedule.
- **D (SAI):** TLS 1.3 vẫn có Finished (một số message handshake được mã hoá).`
  }
  ,
  {
    id: 'qz-osnet-072',
    topic: 'osnet',
    level: 'mid',
    q: 'Mạng 192.168.1.0/26: network address, range host sử dụng, broadcast, số host sử dụng được là gì?',
    options: [
      '/26 = 26 bit mạng, 6 bit host -> 64 địa chỉ. Network 192.168.1.0, host .1-.62, broadcast .63; 62 host sử dụng được.',
      '/26 = 26 bit host, 6 bit mạng -> 62 host; network .64, broadcast .127.',
      '/26 có 64 host sử dụng được (đếm cả network/broadcast), network .0, broadcast .63.',
      '/26 = 256 địa chỉ, 254 host, network .0, broadcast .255.'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** CIDR /26 nghĩa là 26 bit mạng, còn 32-26=6 bit host. Số địa chỉ mỗi subnet = 2^6 = 64. Với 192.168.1.0/26: network address là 192.168.1.0 (bit host toàn 0), host sử dụng .1-.62, broadcast 192.168.1.63 (bit host toàn 1). Số host sử dụng được = 64 - 2 (network/broadcast) = 62, với mạng thông thường (trừ /31, /32 có ngoại lệ).

Một /24 được chia thành bốn /26: .0-.63, .64-.127, .128-.191, .192-.255. Block size = 2^(8-6)=64 trên octet cuối. **Pitfall:** đếm cả network/broadcast là sai với subnet thông thường; nhầm bit mạng/host; tưởng /26 là 256 địa chỉ (đó là /24). **Senior tip:** dùng công thức block size và bội số của block để tìm network/broadcast; nhớ /31 point-to-point (2 host, RFC 3021) và /32 một host.

**Tại sao các đáp án sai:**
- **B (SAI):** /26 là 26 bit mạng/6 bit host; network .0, broadcast .63, không phải .64/.127.
- **C (SAI):** 62 host sử dụng, không 64 (trừ ngoại lệ /31, /32).
- **D (SAI):** /26 = 64 địa chỉ, không 256 (/24); 254 host là /24.`
  }
  ,
  {
    id: 'qz-osnet-073',
    topic: 'osnet',
    level: 'mid',
    q: 'IP 172.16.2.66/27: network address, range host sử dụng, broadcast là gì?',
    options: [
      '/27 = 27 bit mạng, 5 bit host -> 32 địa chỉ. Network 172.16.2.64, host .65-.94, broadcast .95.',
      '/27 = 32 bit mạng, 1 bit host -> 2 địa chỉ; network .66, broadcast .67.',
      '/27 có 32 host sử dụng được, network .66, broadcast .97.',
      '/27 = 256 địa chỉ, network .0, broadcast .255.'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** /27 có 27 bit mạng, 32-27=5 bit host -> 2^5 = 32 địa chỉ mỗi subnet. Trong 172.16.2.0/24, các /27 có block 32: .0-.31, .32-.63, .64-.95, .96-.127, .128-.159, .160-.191, .192-.223, .224-.255. IP 172.16.2.66 nằm trong block .64-.95: network 172.16.2.64 (host bits toàn 0), host sử dụng .65-.94 (30 host), broadcast 172.16.2.95 (host bits toàn 1). .66 là host bình thường.

**Pitfall:** lấy .66 làm network hoặc .97 làm broadcast; network/broadcast phải aline theo bội số 32 (trong octet cuối với /27). **Senior tip:** kiểm tra bằng phép AND với mask 255.255.255.224; bit host là 5 bit cuối của octet cuối (và các bit trước nếu cần). /27 cho 30 host, phù hợp subnet nhỏ; nhớ VLSM và tránh chồng lấn.

**Tại sao các đáp án sai:**
- **B (SAI):** /27 là 27 bit mạng/5 bit host; network .64, broadcast .95, không phải .66/.67.
- **C (SAI):** 30 host sử dụng, không 32; network .64, broadcast .95.
- **D (SAI):** /27 = 32 địa chỉ, không 256 (/24).`
  }
  ,
  {
    id: 'qz-osnet-074',
    topic: 'osnet',
    level: 'senior',
    q: 'Nhiều máy 192.168.1.10-20 cùng ra Internet qua public IP 203.0.113.5 bằng NAT/PAT. Điều nào đúng?',
    options: [
      'NAT/DNAT/SNAT: router đổi source IP:port (SNAT/PAT) thành public IP:port, lưu mapping trong conntrack; trả về đổi ngược cho máy nội bộ. Nhiều internal IP dùng cùng public IP nhờ khác port. Bị NAT: app thường thấy public IP (mất source IP thật), cần X-Forwarded-For/PROXY protocol; ngoài vào không initiate được nếu không port forwarding/DNAT.',
      'NAT chỉ đổi IP, không đổi port; nhiều máy phải có public IP riêng.',
      'PAT là NAT chỉ cho UDP; TCP không qua PAT.',
      'NAT làm mất gói, không thể dùng nhiều máy cùng public IP.'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** **NAT** chuyển địa chỉ/port. **SNAT** (source NAT, thường masquerade/PAT) đổi source IP:port của packet nội bộ thành public IP:port khi ra ngoài; **DNAT** đổi destination (port forwarding/inbound). **PAT/NAT overload** cho nhiều host nội bộ dùng chung public IP bằng cách phân biệt **port**; router giữ bảng **conntrack** ánh xạ tuple gốc <-> tuple đã dịch (kèm timer) để trả về dịch ngược. Nhiều máy dùng cùng public IP vì source port khác nhau.

**Hệ quả:** app nội bộ thường thấy source là public IP hoặc proxy, mất IP thật; dùng {{X-Forwarded-For}} hoặc {{PROXY protocol}} nếu phía trước hỗ trợ. Giao ngoài vào cần DNAT/port forwarding; không có rule thì không initiate được. **Pitfall:** hết port, conntrack/timeout cắt connection dài/idle, NAT đổi source IP ảnh hưởng logging/IPsec/FTP active, hairpin NAT, NAT traversal cho P2P (STUN/hole punching/ICE), và không phải app nào cũng xử lý. **Senior tip:** thiết kế preserve client IP, keepalive/pool, monitor conntrack; đừng giả định end-to-end IP.

**Tại sao các đáp án sai:**
- **B (SAI):** NAT/PAT đổi cả IP và port; nhiều máy dùng chung public IP nhờ khác port, không cần public IP riêng.
- **C (SAI):** PAT dùng cho cả TCP và UDP, không chỉ UDP.
- **D (SAI):** NAT không làm mất gói; chia sẻ public IP là mục đích của PAT.`
  }
  ,
  {
    id: 'qz-osnet-075',
    topic: 'osnet',
    level: 'senior',
    multi: true,
    q: 'Chọn 2 khẳng định ĐÚNG về load balancer L4 vs L7 (Chọn 2)',
    options: [
      'L4 xem IP/port/protocol và chuyển connection, overhead thấp, có thể giữ client IP, không đọc HTTP/path; phù hợp TCP/UDP non-HTTP, TLS passthrough, nhưng không route theo path/header. L7 đọc HTTP/2/gRPC, route theo path/header/method, có thể terminate TLS, health check/sticky nâng cao, nhưng tốn CPU/buffer và phụ thuộc protocol.',
      'L4 đọc body HTTP để route /api/users; L7 chỉ xem IP.',
      'L7 không thể terminate TLS; L4 là chỗ duy nhất xử lý HTTP.',
      'Với gRPC qua K8s, L4 có thể dồn vào 1 Pod nếu client chỉ mở 1 connection; L7/client-side LB chia theo request/stream.'
    ],
    answer: [0, 3],
    explain: `**Đáp án đúng (A, D):** **L4** (transport) route trên IP/port/protocol và chuyển connection/packet; ví dụ kube-proxy iptables/IPVS, cloud NLB, một số LB L4. Nó không parse HTTP/path/header, overhead thấp, có thể preserve client IP (tùy chế độ), hỗ trợ TLS passthrough; nhưng không route theo URL/header và mỗi TCP connection là một flow -> gRPC/HTTP2 multiplexing dễ dồn (câu 009). **L7** (application) hiểu HTTP/1.1/2, gRPC, route theo path/header/method, có thể terminate TLS, health check/content-based/sticky nâng cao, rewrite request; tốn CPU/buffer và phụ thuộc protocol, có thể đóng connection client và mở connection upstream.

**Với gRPC qua K8s:** L4 có thể thấy một connection dài và dồn vào một Pod; L7 (Envoy/Istio/ingress) hoặc client-side LB (headless + round_robin) chia theo stream/request. **Pitfall:** L7 không magie - phải speak đúng protocol/gRPC/HTTP2; L4 preserve IP cần proxy protocol/DSR; health check sai tầng; TLS termination đổi visibility/log. **Senior tip:** chọn theo yêu cầu (protocol, observability, source IP, latency, cost): L4 cho TCP/UDP non-HTTP hoặc passthrough quy mô cao, L7 cho HTTP API/gRPC routing; kết hợp client-side LB khi cần cân theo request.

**Tại sao các đáp án sai:**
- **B (SAI):** L4 không đọc body HTTP/path; L7 không chỉ xem IP.
- **C (SAI):** L7 thường có thể terminate TLS; HTTP xử lý ở L7, L4 chỉ transport.`
  }
  ,
  {
    id: 'qz-osnet-076',
    topic: 'osnet',
    level: 'senior',
    q: 'TCP Fast Open (TFO) cho phép gửi data ngay trong gói SYN, giảm 1 RTT cho handshake. Production bật TFO (tcp_fastopen=3) nhưng thấy tỷ lệ retransmit SYN tăng và đôi khi client bị "Connection reset". Nguyên nhân phổ biến nhất và cách giảm thiểu?',
    options: [
      'TFO yêu cầu server cache cookie (TCP Fast Open cookie) từ handshake trước. Cookie gắn với secret key của server trong RAM (xem {{tcp_fastopen_key_rotate}}). Server restart, deploy mới, hoặc quay key -> cookie hết hạn/mất -> server từ chối SYN+data, rơi về 1-RTT handshake. Client không xử lý fallback -> reset. Cần client retry không có data khi nhận RST/ACK',
      'TFO chỉ hoạt động trên IPv6, IPv4 không hỗ trợ -> client IPv4 bị reset',
      'Kernel parameter tcp_fastopen=3 bật cả client và server, nhưng client Java không set TCP_FASTOPEN socket option -> kernel không gắn data vào SYN',
      'TFO data bị giới hạn 1460 byte (MSS), request lớn hơn bị fragment -> middlebox drop'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** **TCP Fast Open (TFO)** dùng **cookie** do server cấp sau full handshake thành công. Client lưu cookie, lần sau gửi **SYN + data + cookie** trong 1 gói. Server verify cookie -> chấp nhận data ngay, không chờ handshake xong.
**Vấn đề production:** Cookie gắn với **secret key** của server trong RAM; **server restart**, deploy mới, hoặc **quay key** ({{tcp_fastopen_key_rotate}}) -> cookie mất/hết hạn. Server nhận SYN+data với cookie sai/hết hạn -> **từ chối TFO** (trả SYN-ACK không xác nhận data, hoặc RST từ middlebox). Client không xử lý fallback (retry SYN không data) -> thấy **Connection reset**.
**Giảm thiểu:** Client **luôn** implement fallback: nhận RST/ACK sau SYN+data -> **retry SYN không data** (full handshake). Kernel **tự fallback** khi TFO cookie bị từ chối (không cần tham số bit nào). {{tcp_fastopen=3}} bật TFO client+server ở cấp kernel; Java 11+ {{jdk.net.ExtendedSocketOptions.TCP_FASTOPEN}} bật/tắt per-socket, nhưng không tạo được cookie nếu server chưa có key hợp lệ.
**Tại sao các đáp án sai:**
- **B:** TFO hoạt động **cả IPv4 và IPv6**.
- **C:** {{tcp_fastopen=3}} bật **kernel-level** TFO cho socket passive (server) và active (client). Java 11+ {{jdk.net.ExtendedSocketOptions.TCP_FASTOPEN}} cho phép bật/tắt per-socket, nhưng kernel **tự gắn data** nếu socket option bật và có cookie. Không phải "client không set option".
- **D:** TFO data giới hạn **1 gói SYN** (thường ≤ MSS - option space ~1440 byte). Request lớn hơn **không được gửi qua TFO**, client phải fallback full handshake — không gây fragment/drop.`
  }
  ,
  {
    id: 'qz-osnet-077',
    topic: 'osnet',
    level: 'senior',
    multi: true,
    q: 'HTTP/3 (QUIC) flow control so với HTTP/2. Chọn 2 khẳng định ĐÚNG (Chọn 2):',
    options: [
      'HTTP/2 flow control chạy ở **connection level** (SETTINGS_INITIAL_WINDOW_SIZE) và **stream level** (WINDOW_UPDATE frame). HTTP/3 tách biệt: **connection-level** cho control stream, **stream-level** cho data stream — nhưng cơ chế credit-based giống nhau',
      'HTTP/3 dùng **MAX_DATA** (connection) và **MAX_STREAM_DATA** (stream) frame thay cho WINDOW_UPDATE. Credit tăng thêm khi receiver xử lý xong data, sender không được vượt credit',
      'HTTP/3 ưu tiên stream (priority) dùng **PRIORITY frame** giống HTTP/2, server bắt buộc tuân thủ',
      'QUIC flow control **bỏ qua packet loss**: sender vẫn gửi data mới miễn trong window, không cần chờ ACK của gói mất'
    ],
    answer: [0, 1],
    explain: `**Đáp án đúng: A, B**
**A:** HTTP/2: {{SETTINGS_INITIAL_WINDOW_SIZE}} (mặc định 65535) cho **cả connection và stream**; {{WINDOW_UPDATE}} tăng window cho connection hoặc stream cụ thể. HTTP/3 (QUIC RFC 9000): tách rõ **connection-level flow control** ({{MAX_DATA}} frame, limit tổng byte trên connection) và **stream-level** ({{MAX_STREAM_DATA}} frame, limit byte trên 1 stream). Cơ chế **credit-based** giống nhau: receiver quảng cáo credit, sender không vượt.
**B:** HTTP/3 **không dùng WINDOW_UPDATE**. Dùng **MAX_DATA** (connection) và **MAX_STREAM_DATA** (stream) — language rõ ràng hơn: "tăng credit tối đa cho phép". Sender theo dõi **offset** byte đã gửi, không được vượt credit. Receiver gửi frame này khi buffer rảnh.
**Tại sao các đáp án sai:**
- **C (SAI):** HTTP/3 **không dùng PRIORITY frame** của HTTP/2. HTTP/2 priority (deprecated RFC 9218) phức tạp, implementation ít. HTTP/3 dùng **Extensible Priority (RFC 9218)** — header {{priority}} trong {{HEADERS}} frame + {{PRIORITY_UPDATE}} frame. **Server không bắt buộc tuân thủ** (cùng HTTP/2).
- **D (SAI):** Flow control **chỉ quản lý buffer receiver**, không quản lý retransmission. **Packet loss** vẫn khiến sender **retransmit** (QUIC ACK frame báo nhận). Sender **không gửi data mới vượt credit** — credit chỉ tăng khi receiver xử lý xong (gửi MAX_DATA/MAX_STREAM_DATA). Loss làm RTT tăng, throughput giảm, nhưng không bypass flow control.`
  }
  ,
  {
    id: 'qz-osnet-078',
    topic: 'osnet',
    level: 'senior',
    q: 'Container Java trên Kubernetes (cgroups v2) bị **IO throttle**: latency ghi file nhảy vọt, {{iowait}} tăng, nhưng CPU usage thấp. {{/sys/fs/cgroup/io.stat}} cho thấy {{rbytes}}, {{wbytes}} tăng, {{dbytes}} = 0. Cgroups v2 IO controller dùng metric gì để throttle và cách quan sát?',
    options: [
      'IO controller dùng **weight** ({{io.weight}}, mặc định 100) để chia bandwidth đĩa theo tỷ lệ. Throttle khi cgroup vượt weight share. Quan sát {{io.weight}} trong {{io.stat}}',
      'IO controller dùng **io.max** (bandwidth limit: {{rbps}}, {{wbps}}, {{riops}}, {{wiops}}). Vượt limit -> **throttle** (delay submit bio). Quan sát {{io.stat}} cột **dbytes** (delayed bytes) > 0 nghĩa là đang throttle',
      'IO controller dùng **io.cost_qos** (cost model). Throttle khi cost vượt ngưỡng. Quan sát {{io.cost_qos}}',
      'cgroups v2 **không có IO controller**, IO throttle do kernel CFQ scheduler, không namespace'
    ],
    answer: 1,
    explain: `**Đáp án đúng (B):** cgroups v2 **IO controller** ({{io.max}}) cho phép set **bandwidth limit** trên block device:
- {{rbps}} / {{wbps}}: read/write bytes per second
- {{riops}} / {{wiops}}: read/write IOPS
Format: {{<major>:<minor> rbps wbps riops wiops}} (vd {{8:0 10485760 0 0 0}} = limit write 10MB/s trên disk 8:0).
Khi cgroup vượt limit, kernel **throttle**: delay submit bio (I/O request) trong {{throttle_charge}} -> task sleep, **iowait tăng**, latency spike.
**Quan sát:** {{/sys/fs/cgroup/io.stat}} cột **dbytes** (delayed bytes) — **> 0 = đang throttle**. Cột **dbps** (delayed bytes per second) cho thấy mức độ. Prometheus: {{container_io_throttle_bytes_total}} (cadvisor).
**Giải pháp:** Tăng {{io.max}} limit, hoặc dùng **IO priority class** ({{io.weight}} cho proportional share, không hard limit). Workload write-heavy (Kafka, DB) cần set limit cao hoặc không limit ({{max}}).
**Tại sao các đáp án sai:**
- **A:** {{io.weight}} là **proportional share** (relative weight), không gây hard throttle (dbytes=0 khi chỉ dùng weight). Weight chỉ quyết định phân bổ khi cạnh tranh, không giới hạn tuyệt đối.
- **C:** {{io.cost_qos}} là **cost-based QoS** (kernel 5.14+), model phức tạp hơn, ít dùng trực tiếp. Không phải metric throttle chính.
- **D:** cgroups v2 **CÓ IO controller** ({{io.max}}, {{io.weight}}, {{io.stat}}, {{io.pressure}}). Chỉ v1 dùng {{blkio.throttle.*}}, {{blkio.weight}}.`
  }
  ,
  {
    id: 'qz-osnet-079',
    topic: 'osnet',
    level: 'senior',
    q: 'Server Java (Netty) xử lý 50k connection đồng thời. Dưới burst, **conntrack table** (nf_conntrack) đầy: {{nf_conntrack_count}} chạm {{nf_conntrack_max}}, log "nf_conntrack: table full, dropping packet". Service bị drop connection mới ngẫu nhiên. Nguyên nhân root cause và fix triệt để?',
    options: [
      'Connection tracking (conntrack) stateful firewall theo dõi **mỗi 4-tuple**. Burst tạo quá nhiều connection ngắn hạn (TIME_WAIT, ESTABLISHED) -> chạm max entries. Fix: **tăng nf_conntrack_max** (vd 1M) và **giảm timeout** ({{nf_conntrack_tcp_timeout_time_wait=30}}, {{nf_conntrack_tcp_timeout_established=300}})',
      'conntrack chỉ track connection **inbound**, outbound không tính. Fix: bật {{nf_conntrack_tcp_loose=0}}',
      'Java Netty không tái sử dụng connection (không keep-alive) -> mỗi request tạo conntrack entry mới. Fix: bật HTTP keep-alive pool',
      'conntrack table full do **hash collision** (hashsize quá nhỏ). Fix: tăng {{nf_conntrack_buckets}} (hash table size) bằng {{nf_conntrack_max / 4}}'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** **conntrack** (Netfilter connection tracking) lưu state cho **mỗi connection 4-tuple** (IP/port src/dst, protocol) để NAT, stateful firewall, {{ct}} match hoạt động. Mỗi entry tốn ~300-400 byte RAM.
**Root cause:** Burst traffic tạo **hàng chục ngàn connection ngắn** (short-lived HTTP, health check, TLS handshake). Mỗi connection qua các state: {{SYN_SENT}} -> {{SYN_RECV}} -> {{ESTABLISHED}} -> {{FIN_WAIT}} -> {{TIME_WAIT}} -> {{CLOSE}}. Mặc định timeout: {{ESTABLISHED=5 days}}, {{TIME_WAIT=120s}}. Connection ngắnaccumulate -> chạm {{nf_conntrack_max}} (mặc định 65536 hoặc 262144 tuỳ RAM) -> kernel **drop packet mới** (SYN) -> connection fail ngẫu nhiên.
**Fix triệt để:**
1. **Tăng {{nf_conntrack_max}}**: {{sysctl -w net.netfilter.nf_conntrack_max=1000000}} (1M entries ~300-400MB RAM).
2. **Giảm timeout** cho workload ngắn: {{nf_conntrack_tcp_timeout_time_wait=30}} (TIME_WAIT 30s thay 120s), {{nf_conntrack_tcp_timeout_established=300}} (5 phút thay 5 ngày), {{nf_conntrack_tcp_timeout_close_wait=30}}.
3. **Tăng hash buckets**: {{nf_conntrack_buckets}} = {{nf_conntrack_max / 4}} (mặc định max/4) để giảm collision lookup.
4. **Tắt conntrack cho traffic không cần** (raw table {{NOTRACK}} target) — vd health check internal, metadata server.
**Tại sao các đáp án sai:**
- **B:** conntrack track **cả inbound và outbound** (nếu qua netfilter). {{nf_conntrack_tcp_loose=0}} chỉ bỏ qua picking up connection mid-stream (loose mode), không giảm entry count.
- **C:** Keep-alive **giúp giảm** connection count, nhưng **không phải root cause** ở đây. Dù có keep-alive, burst ngắn vẫn tạo nhiều connection. Cần tune kernel param.
- **D:** Hash collision làm **tra cứu chậm** (O(n) bucket), không gây "table full, dropping packet". Tăng buckets giúp performance, không giải quyết entry limit.`
  }
  ,
  {
    id: 'qz-osnet-080',
    topic: 'osnet',
    level: 'senior',
    q: 'Service Java gọi API đối tác qua Internet (RTT 80ms, băng thông 1Gbps). Throughput một connection TCP chỉ ~50Mbps. {{ss -i}} cho thấy {{cwnd}} nhỏ, {{rtt}} ổn định. Kernel param nào cần tune để tăng throughput single connection?',
    options: [
      'Tăng {{tcp_rmem}} / {{tcp_wmem}} (min, default, max) để **receiver/sender window** mở rộng đủ **BDP = Bandwidth × RTT ≈ 10MB**, cho phép cwnd tăng',
      'Bật {{tcp_slow_start_after_idle=0}} để cwnd không reset sau idle',
      'Giảm {{tcp_retrans_collapse}} để tránh cwnd collapse khi loss',
      'Bật {{tcp_mtu_probing=1}} để tự động tìm PMTU'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** Throughput 1 connection TCP ≈ **min(cwnd, rwnd) / RTT**.
- **BDP (Bandwidth-Delay Product)** = 1Gbps × 80ms = **10 MB** (10,000,000 byte).
- Window scale cho phép window tối đa 1GB (scale factor 14), **NHƯNG** window thực tế bị giới hạn bởi **socket buffer size** ({{tcp_rmem}}, {{tcp_wmem}}).
- Linux **tcp_rmem/tcp_wmem** = 3 giá trị: **min, default, max** (byte). Mặc định thường: min=4KB, default=87KB, max=4-6 MB (tùy distro; tcp_wmem thường 4MB, tcp_rmem thường 6MB). **max < BDP 10MB** -> rwnd bị chặn ở max -> throughput lý thuyết max/0.08s, nhưng cwnd cũng cần buffer để tăng -> thực tế ~50Mbps.
**Fix:** Tăng **max** lên ≥ BDP (có margin): {{net.ipv4.tcp_rmem='4096 87380 16777216'}}, {{net.ipv4.tcp_wmem='4096 65536 16777216'}} (16MB). Hoặc dùng **auto-tuning** (mặc định bật {{tcp_moderate_rcvbuf=1}}) nhưng max vẫn là trần.
**Kiểm tra:** {{ss -i}} xem **rwnd** (receiver window advertised) và **cwnd**. Nếu rwnd < BDP -> tăng tcp_rmem max.
**Tại sao các đáp án sai:**
- **B:** {{tcp_slow_start_after_idle=0}} giúp giữ cwnd sau idle, không giải quyết trần buffer.
- **C:** {{tcp_retrans_collapse}} (đã deprecated, thay bằng {{tcp_retrans_collapse}} logic trong TCP repair) liên quan retransmit, không giới hạn throughput steady-state.
- **D:** {{tcp_mtu_probing}} tìm PMTU (Path MTU), không liên quan window size.`
  }
  ,
  {
    id: 'qz-osnet-081',
    topic: 'osnet',
    level: 'lead',
    multi: true,
    q: 'TLS 1.3 **Key Update** (post-handshake rekeying) và **Post-Handshake Client Authentication**. Chọn 2 khẳng định ĐÚNG (Chọn 2):',
    options: [
      'Key Update: một bên gửi **KeyUpdate** message ({{update_requested=0/1}}). Cả hai bên **derive mới traffic secret** từ secret hiện tại (HKDF-Expand-Label "traffic key update"). **Không cần round-trip** nếu update_requested=0 (unidirectional); =1 thì peer cũng phải gửi KeyUpdate',
      'Post-Handshake Client Auth: server gửi **CertificateRequest** sau handshake xong. Client trả **Certificate + CertificateVerify** (chứng chỉ + chữ ký trên transcript). Cho phép **đề xuất client cert khi cần** (vd upgrade quyền truy cập admin), không ép buộc lúc đầu',
      'Key Update **reset sequence number** về 0 cho record layer mới, tránh IV reuse',
      'Post-Handshake Client Auth **chỉ có trong TLS 1.3**, TLS 1.2 không hỗ trợ renegotiation client cert sau handshake'
    ],
    answer: [0, 1],
    explain: `**Đáp án đúng: A, B**
**A:** **Key Update (RFC 8446 §4.6.3)**: Mỗi bên có thể khởi động rekey bất cứ lúc nào. Gửi **KeyUpdate** message (content type handshake) với {{update_requested}}:
- **0 (unidirectional)**: Chỉ sender derive key mới, receiver **cũng derive key mới** (để decrypt) nhưng **không bắt buộc gửi KeyUpdate ngược lại**. Dùng cho forward secrecy định kỳ (vd mỗi 1GB data hoặc 1 giờ).
- **1 (bidirectional)**: Receiver **phải** gửi KeyUpdate ngược lại. Derive: {{HKDF-Expand-Label(current_secret, "traffic key update", "", Hash.length)}}. **Sequence number KHÔNG reset** (tiếp tục tăng), record layer dùng key mới cho record tiếp theo. IV = sequence number XOR static_iv (key mới).
**B:** **Post-Handshake Client Auth (RFC 8446 §4.6.2)**: Server gửi **CertificateRequest** (có {{certificate_request_context}}, {{extensions}}) sau handshake. Client xác minh context, trả **Certificate** + **CertificateVerify** (chữ ký trên transcript handshake + context). Cho phép **step-up auth**: user login bằng password -> sau đó truy cập admin API -> server yêu cầu client cert (mTLS) -> client gửi cert smartcard/TPM. TLS 1.2 dùng **renegotiation** (RFC 5746) phức tạp, dễ bị attack; TLS 1.3 tách riêng, an toàn hơn.
**Tại sao các đáp án sai:**
- **C (SAI):** Key Update **KHÔNG reset sequence number**. Sequence number **tiếp tục tăng** trọn đời connection (64-bit, không bao giờ wrap). IV = seq_num XOR static_iv (derive từ key mới). Reset seq_num sẽ phá vỡ anti-replay và record layer logic.
- **D (SAI):** TLS 1.2 **HỖ TRỢ renegotiation** (RFC 5746 secure renegotiation) cho phép server yêu cầu client cert sau handshake. TLS 1.3 **thay thế** bằng Post-Handshake Auth đơn giản, an toàn hơn — không phải "chỉ có trong 1.3".`
  }
  ,
  {
    id: 'qz-osnet-082',
    topic: 'osnet',
    level: 'senior',
    q: 'HTTP/2 connection trên network RTT 100ms. Client set {{SETTINGS_INITIAL_WINDOW_SIZE=1MB}} (mặc định 64KB). Server gửi response 5MB. Không có WINDOW_UPDATE từ client. Bao nhiêu data server có thể gửi trước khi bị block?',
    options: [
      '64KB (mặc định), client phải gửi WINDOW_UPDATE mới gửi tiếp',
      '1MB (client advertised window). Server gửi 1MB rồi **block** chờ client gửi WINDOW_UPDATE (client đọc data, giải phóng buffer, gửi WINDOW_UPDATE tăng window)',
      '5MB (toàn bộ response), flow control chỉ áp dụng cho request body, không áp dụng response',
      '0 byte, server phải chờ client gửi WINDOW_UPDATE trước khi gửi byte nào'
    ],
    answer: 1,
    explain: `**Đáp án đúng (B):** HTTP/2 **flow control** là **credit-based, receiver-driven**.
- Mỗi endpoint (client/server) maintain **send window** cho **mỗi stream** và **connection**. Window khởi tạo bằng **SETTINGS_INITIAL_WINDOW_SIZE** của **peer** (người nhận).
- Câu hỏi: **Client** set {{SETTINGS_INITIAL_WINDOW_SIZE=1MB}} -> **Server** (sender) có **credit 1MB** cho stream đó.
- Server gửi response 5MB -> **gửi được 1MB** (window exhausted) -> **block** (không gửi DATA frame thêm).
- Client nhận data, ứng dụng **đọc/process** -> buffer rảnh -> client gửi **WINDOW_UPDATE** (stream hoặc connection) tăng credit -> server tiếp tục gửi.
- **Connection-level window** (mặc định 64KB, có thể set lớn hơn qua SETTINGS) cũng áp dụng song song: tổng data trên tất cả stream không vượt connection window.
**Số liệu:** RTT 100ms. Nếu client xử lý chậm (vd 200ms/block), server gửi 1MB -> chờ 200ms -> gửi 1MB tiếp -> throughput hiệu dụng ≈ 1MB / 300ms ≈ **27 Mbps** (thấp hơn line rate). Tăng INITIAL_WINDOW_SIZE (vd 16MB) + client đọc nhanh (async, không block event loop) -> throughput cao.
**Tại sao các đáp án sai:**
- **A:** Mặc định 64KB chỉ áp dụng khi **client không set SETTINGS**. Câu hỏi client set 1MB.
- **C:** Flow control áp dụng **cả request VÀ response** (bidirectional). Stream data frame đều chịu flow control.
- **D:** Server **có** credit ban đầu (1MB), không cần chờ WINDOW_UPDATE trước khi gửi byte đầu.`
  }
  ,
  {
    id: 'qz-osnet-083',
    topic: 'osnet',
    level: 'mid',
    q: 'Java Netty server dùng native epoll transport (EpollEventLoopGroup). Dưới load cao, CPU usage không đều: 1 thread 100%, các thread khác 10-20%. Tham số nào cần tune để cân bằng load?',
    options: [
      '{{ioRatio}} (mặc định 50): % thời gian event loop dành cho I/O vs task queue. Giảm ioRatio (vd 30) để event loop kiểm tra I/O nhiều hơn, giảm độ trễ, nhưng tăng CPU overhead',
      '{{selectorStrategy}}: chọn SelectorProvider. Đổi sang NIO selector để cân bằng',
      '{{taskQueue}}: dùng MpscQueue thay SingleThreadQueue',
      '{{childOption(ChannelOption.SO_REUSEPORT)}}: bật SO_REUSEPORT cho server socket để kernel phân phối connection'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** Netty **Event Loop** (1 thread mỗi loop) chạy vòng lặp: **I/O (selector.select)** -> **xử lý key đã chọn** -> **chạy task queue**. {{ioRatio}} (mặc định **50**) chia thời gian mỗi vòng giữa I/O và task: budget task ≈ thời gian I/O x ioRatio / (100 - ioRatio). ioRatio=50 -> chia 50/50. 1 thread 100% nghĩa event loop đó bị kiệt (nhiều kết nối sẵn sàng I/O hoặc hàng task đổ vào loop đó). Giảm ioRatio (vd 30) -> chạy ít task mỗi vòng, quay lại select sớm hơn -> kiểm tra I/O nhiều lại, giảm độ trễ, trade-off là wakeup/CPU overhead cao hơn. Tăng ioRatio -> xử lý nhiều task mỗi vòng.
{{ioRatio}} **không** chia connection giữa các thread (mỗi connection gắn với event loop trọn đời sau khi accept). Nếu 1 thread nóng vì 1 channel/chuỗi kết nối quá nóng, ioRatio không đủ: cần tăng số worker thread (vd {{new EpollEventLoopGroup(Runtime.getRuntime().availableProcessors() * 2)}}) hoặc chia shard kết nối. Netty mặc định số thread = availableProcessors x 2 (không phải 1 thread), boss group round-robin connection đã accept đến các worker.
**Tại sao các đáp án sai:**
- **B:** {{selectorStrategy}} chỉ chọn Selector implementation, không ảnh hưởng phân phối connection.
- **C:** Task queue type (Mpsc/SingleThread) ảnh hưởng enqueue/dequeue performance, không cân bằng load giữa thread.
- **D:** {{SO_REUSEPORT}} giúp kernel **chia accept** giữa nhiều socket listen cùng cổng (boss side) — cần boss group nhiều thread và dùng {{option(...)}} trên server socket, không phải {{childOption(...)}} (đặt trên channel đã accept). Worker quản lý socket đã accept trọn đời, nên SO_REUSEPORT không cân bằng carga giữa worker thread.`
  }
  ,
  {
    id: 'qz-osnet-084',
    topic: 'osnet',
    level: 'senior',
    q: 'JVM chạy trong container cgroups v2. App dùng **DNS over HTTPS (DoH)** qua {{java.net.http.HttpClient}} để resolve hostname, bypass system resolver (glibc). Cấu hình JVM nào KHÔNG ảnh hưởng đến DoH resolution?',
    options: [
      '{{networkaddress.cache.ttl}} / {{networkaddress.cache.negative.ttl}}',
      '{{sun.net.spi.nameservice.provider.1}} (custom NameService SPI)',
      '{{jdk.net.useSystemProxies}} / {{https.proxyHost}}',
      '{{/etc/resolv.conf}} (search domain, ndots, nameserver)'
    ],
    answer: 3,
    explain: `**Đáp án đúng (D):** **DNS over HTTPS (DoH)** gửi query DNS qua **HTTPS request** đến DoH server (vd Cloudflare 1.1.1.1, Google 8.8.8.8). Resolution **không qua system resolver (glibc)** -> **không đọc {{/etc/resolv.conf}}**, không dùng {{search}}, {{ndots}}, {{nameserver}}.
**Các cấu hình KHẢNH HƯỞNG DoH:**
- **A:** {{networkaddress.cache.ttl/negative.ttl}} — **JVM cache** InetAddress.getByName() kết quả. DoH client (HttpClient) **trả InetAddress** -> cache JVM **vẫn áp dụng**. Set ttl=0 hoặc thấp để tôn trọng TTL từ DoH response.
- **B:** {{sun.net.spi.nameservice.provider.1}} — **NameService SPI** cho phép plug custom resolver. Nếu provider dùng DoH, thì SPI config quyết định **hành vi**. JVM built-in provider ({{sun.net.spi.nameservice.dns.DNSNameService}}) dùng glibc, **không** dùng DoH. Custom provider có thể dùng DoH.
- **C:** {{jdk.net.useSystemProxies}}, {{https.proxyHost}} — DoH là **HTTPS request**. Nếu container cần proxy để ra Internet -> **proxy config ảnh hưởng** đến DoH request.
**Kết luận:** Chỉ **{{/etc/resolv.conf}}** (system resolver config) **KHÔNG ảnh hưởng** DoH, vì DoH bypass hẳn system resolver.
**Tại sao các đáp án sai:**
- **A, B, C** đều có khả năng ảnh hưởng (cache, SPI provider, proxy cho HTTPS request).`
  }
  ,
  {
    id: 'qz-osnet-085',
    topic: 'osnet',
    level: 'senior',
    multi: true,
    q: 'Certificate Transparency (CT) logs và SCT (Signed Certificate Timestamp). Chọn 2 khẳng định ĐÚNG (Chọn 2):',
    options: [
      'CT log là **append-only public log** (Merkle tree) lưu chứng chỉ TLS đã cấp. CA **bắt buộc** submit chứng chỉ vào ≥ 2 CT log (Chrome/Apple policy). Log server ký **SCT** (timestamp + signature) trả cho CA',
      'SCT được nhúng vào chứng chỉ (extension {{1.3.6.1.4.1.11129.2.4.2}}), hoặc gửi qua **TLS extension (signed_certificate_timestamp)** trong handshake, hoặc **OCSP stapling**. Browser verify SCT signature bằng public key của log',
      'CT log **mã hoá** chứng chỉ để bảo vệ privacy. Chỉ CA và log operator xem được nội dung',
      'SCT **thay thế** OCSP/CRL: browser chỉ check SCT, không cần check revocation'
    ],
    answer: [0, 1],
    explain: `**Đáp án đúng: A, B**
**A:** **Certificate Transparency (RFC 6962, RFC 9162)**: Mục đích **phát hiện mis-issuance** (CA cấp cert sai/độc hại). **CT log** = **append-only**, **public**, **Merkle tree** (tamper-evident). CA submit **precertificate** hoặc certificate -> log trả **SCT** (Signed Certificate Timestamp: timestamp + signature của log). **Chrome/Apple/Firefox policy**: chứng chỉ công khai (public TLS) **bắt buộc** có SCT từ **≥ 2 log** khác nhau (diversity) mới tin cậy. Log operator độc lập (Google, Cloudflare, DigiCert, v.v.).
**B:** SCT **delivery** 3 cách (RFC 6962 §3.3 / RFC 8446):
1. **X.509v3 extension** (OID {{1.3.6.1.4.1.11129.2.4.2}}) nhúng trong cert — CA nhúng SCT khi ký cert.
2. **TLS extension** {{signed_certificate_timestamp}} (RFC 8446 §4.2.10) gửi trong handshake — server gửi SCT cùng cert (OCSP stapling style).
3. **OCSP stapling** — SCT trong OCSP response (ít dùng).
Browser **verify SCT signature** bằng **public key của CT log** (danh sách log tin cậy nhúng trong browser/OS). SCT hợp lệ = log đã thấy cert tại timestamp đó.
**Tại sao các đáp án sai:**
- **C (SAI):** CT log **KHÔNG mã hoá** chứng chỉ. Log **public**, ai cũng có thể query (vd {{curl https://ct.googleapis.com/logs/argon2024/ct/v1/get-entries}}). Transparency = **minh bạch**, không phải privacy.
- **D (SAI):** SCT **KHÔNG thay thế** revocation checking (OCSP/CRL). SCT chỉ chứng minh **cert từng được log** (existential proof). Cert vẫn có thể **bị revoke** sau (private key lộ, domain chuyển chủ). Browser **vẫn check OCSP/CRL** (hoặc CRLite, OCSP stapling) **bên cạnh** SCT.`
  },
  {
    id: 'qz-osnet-086',
    topic: 'osnet',
    level: 'senior',
    q: 'Client tải file 10MB qua TCP, chia thành nhiều segment. Mạng mất gói thứ 3 (gói giữa), các gói thứ 4,5,... vẫn đến an toàn. Điều nào đúng về ACK và Selective ACK (SACK)?',
    options: [
      'SACK thay thế fast retransmit: khi bật SACK, sender đợi RTO (Retransmission Timeout) hết rồi mới truyền lại, không dùng duplicate ACK',
      'ACK là cumulative: ACK n nghĩa là "tất cả byte đến n-1 đã nhận". Mất gói thứ 3 -> receiver gửi lại ACK cùng giá trị (duplicate ACK) cho mỗi gói sau. Đủ 3 duplicate ACK -> fast retransmit: truyền lại gói bị mất ngay, không đợi RTO',
      'SACK không cần thương lượng; sender cứ gửi SACK block là peer hiểu, không cần cả hai bên hỗ trợ',
      'SACK block báo các đoạn còn thiếu và sender phải truyền lại TẤT CẢ segment từ gói bị mất trở đi'
    ],
    answer: 1,
    explain: `**Đáp án đúng (B):** **ACK cumulative**: ACK n có ý nghĩa "tất cả byte đến n-1 đều đã nhận". Gói thứ 3 bị mất -> các gói thứ 4,5,... đến nhưng receiver không thể ACK qua byte của gói 3 -> tiếp tục gửi ACK cùng giá trị cuối cùng liên tiếp (đây là **duplicate ACK**). Đủ 3 duplicate ACK -> sender giả định gói bị mất và thực hiện **fast retransmit**: truyền lại gói bị mất ngay, không đợi RTO hết.

**SACK (Selective ACK, RFC 2018)** cung cấp thông tin chính xác hơn: trong SYN hai bên thương lượng tuỳ chọn **SACK-permitted**. Nếu đồng ý, receiver gửi **SACK block** liệt kê các đoạn đã nhận an toàn (ví dụ: đoạn 4000-5999 đã nhận dù đoạn 3000-3999 còn thiếu). Sender biết chính xác đoạn nào thiếu và chỉ truyền lại đoạn đó (**selective retransmit**), tránh truyền lại các đoạn sau đã đến an toàn. Nếu không có SACK, sau fast retransmit sender không biết các gói sau đã đến hay chưa -> dễ truyền lại thêm nhiều hơn cần thiết.

**Tại sao các đáp án sai:**
- **A (SAI):** SACK **KHÔNG** thay thế fast retransmit. SACK chỉ làm cho việc chọn đoạn truyền lại chính xác hơn; kích hoạt vẫn là 3 duplicate ACK, không phải đợi RTO.
- **C (SAI):** SACK **cần cả hai bên** thương lượng SACK-permitted trong SYN. Nếu peer không hỗ trợ, connection dùng ACK cumulative thuần.
- **D (SAI):** Truyền lại tất cả segment từ gói bị mất là hành vi khi **không** có SACK. SACK block báo các đoạn **đã nhận**, giúp chỉ truyền lại đoạn thực sự thiếu.

> Senior tip: Mất gói lẻ (isolated loss) trên mạng ổn định thì SACK giúp tránh giảm throughput không cần thiết. Nếu mất nhiều gói liên tiếp (burst loss), SACK vẫn hữu ích nhưng recovery phức tạp hơn; hãy dùng tcpdump/Wireshark để phân biệt.`
  },
  {
    id: 'qz-osnet-087',
    topic: 'osnet',
    level: 'senior',
    q: 'tcpdump trên server Java thấy gói outbound có "bad checksum", nhưng server chạy bình thường và CPU thấp. Nguyên nhân là gì?',
    options: [
      'Checksum sai nghĩa là packet hỏng trên dây truyền, phải thay card mạng ngay',
      'GRO/LRO (làm ghép gói nhận) gây checksum sai gói đi; cách duy nhất khắc phục là tắt GRO bằng ethtool -K eth0 gro off',
      'Checksum offload (tx-checksum-*): TCP stack giao gói đi chưa tính checksum, NIC tính toán khi xuất ra dây. tcpdump bắt gói ở kernel stack trước khi NIC xử lý -> thấy "bad checksum". Đây là bình thường, không cần tắt; chỉ tắt bằng ethtool -K eth0 tx off khi cần debug (tốn CPU hơn)',
      'tcpdump tính toán lại checksum sai; dùng Wireshark sẽ thấy checksum đúng'
    ],
    answer: 2,
    explain: `**Đáp án đúng (C):** Card mạng hiện đại **offload** (chuyển giao) một phần công việc xử lý gói từ CPU sang card mạng (NIC): **TSO** (TCP Segmentation Offload: NIC chia buffer lớn thành nhiều segment), **GRO/LRO** (Large Receive/Generic Receive Offload: NIC làm ghép nhiều gói nhận thành ít gói lớn hơn trước khi đưa vào stack), và **checksum offload** (NIC tính/kiểm tra checksum). Với checksum offload, TCP stack gửi gói đi **chưa tính checksum**, NIC tính toán khi xuất ra dây. tcpdump bắt gói ở kernel stack **trước** khi NIC xử lý -> thấy "bad checksum" (tx checksum offload). Gói ra dây thực tế vẫn đúng checksum.

**Tại sao các đáp án sai:**
- **A (SAI):** Bad checksum trong tcpdump do offload không phải packet hỏng; không cần thay card.
- **B (SAI):** GRO/LRO chỉ ảnh hưởng gói **nhập** (rx), không gây checksum sai gói đi; tắt GRO làm CPU tăng nhiều, không phải cách fix checksum.
- **D (SAI):** tcpdump không tính lại checksum; Wireshark cũng có thể hiển thị cảnh báo tương tự khi capture trước khi NIC offload.

> Senior tip: Nếu cần debug gói raw (xem chính xác payload), tắt tso/gro/tx-checksum bằng ethtool -K eth0 tso off gro off tx off; trên production hãy để bật để tiết kiệm CPU, đừng ngạc nhiên khi tcpdump báo bad checksum trên gói đi.`
  },
  {
    id: 'qz-osnet-088',
    topic: 'osnet',
    level: 'mid',
    multi: true,
    q: 'Bạn thêm hostname api.internal vào /etc/hosts trỏ về IP mới, nhưng app Java chạy liền vẫn gọi IP cũ. Chọn 2 khẳng định ĐÚNG (Chọn 2):',
    options: [
      'glibc getaddrinfo theo /etc/nsswitch.conf (hosts: files dns): kiểm tra /etc/hosts TRƯỚC DNS. IP mới có hiệu lực ngay cho lookup mới, không chờ TTL DNS',
      '/etc/hosts chỉ dùng cho localhost; hostname khác phải qua DNS, TTL DNS quyết định',
      'JVM InetAddress cache kết quả getaddrinfo (networkaddress.cache.ttl, mặc định -1/vĩnh viễn nếu không có Security Manager). JVM đang chạy không nắm bắt /etc/hosts mới cho đến khi cache hết TTL hoặc restart',
      'TTL DNS điều khiển thời gian cache /etc/hosts; /etc/hosts không có TTL nên JVM không cần cache'
    ],
    answer: [0, 2],
    explain: `**Đáp án đúng: A, C**

**A (ĐÚNG):** glibc giải quyết hostname theo thứ tự trong /etc/nsswitch.conf (mặc định hosts: files dns): tra **/etc/hosts TRƯỚC** DNS. Thêm/sửa dòng trong /etc/hosts có hiệu lực ngay với các lookup mới, không cần chờ TTL của bản ghi DNS. Đây là cách hotfix DNS nhanh mà không đợi TTL hết.

**C (ĐÚNG):** JVM cache kết quả getaddrinfo trong InetAddress. Thời gian cache do **networkaddress.cache.ttl** (mặc định -1 = vĩnh viễn khi không có Security Manager, tương tự networkaddress.cache.negative.ttl cho NXDOMAIN). JVM đang chạy sẽ vẫn dùng IP cũ từ cache cho đến khi cache hết TTL hoặc restart process. Để tôn trọng thay đổi /etc/hosts nhanh hãy đặt networkaddress.cache.ttl=0 (tắt cache) hoặc giá trị nhỏ, hoặc restart JVM.

**Tại sao các đáp án sai:**
- **B (SAI):** /etc/hosts dùng cho mọi hostname, không chỉ localhost.
- **D (SAI):** TTL DNS điều khiển cache của bản ghi DNS trên resolver, không liên quan đến /etc/hosts (file cục bộ không có TTL), và JVM vẫn cache kết quả getaddrinfo theo networkaddress.cache.ttl.

> Senior tip: /etc/hosts hữu ích cho dev local và service mesh sidecar, nhưng không thay thế service discovery/K8s DNS trong production; hãy monitor networkaddress.cache.ttl để tránh gọi IP lỗi thời.` 
  },
  {
    id: 'qz-osnet-089',
    topic: 'osnet',
    level: 'senior',
    q: 'Server HTTP/2 cần rolling restart mà không làm thất bại request đang chạy. Dùng khung GOAWAY thế nào đúng?',
    options: [
      'GOAWAY ngắt ngay mọi stream kể cả đang chạy -> request thất bại',
      'Chỉ client được gửi GOAWAY; server không được gửi',
      'Sau GOAWAY server đóng connection ngay lập tức, không chờ in-flight',
      'Server gửi GOAWAY với last-stream-id bằng ID stream cuối đã chấp nhận -> ngừng chấp nhận stream mới, stream đang chạy hoàn thành, rồi mới đóng connection. Client nhận GOAWAY -> không mở stream mới trên connection này, mở connection mới cho request mới (kèm connection preface PRI * HTTP/2.0 và SETTINGS khi mở connection mới)'
    ],
    answer: 3,
    explain: `**Đáp án đúng (D):** **GOAWAY** (type 0x7) là cơ chế gracefully shutdown connection HTTP/2. Sender (server) gửi GOAWAY kèm **last-stream-id**: khẳng định không tạo stream mới có id lớn hơn last-stream-id. Receiver **phải** không mở stream mới vượt quá id đó; các stream đang chạy được hoàn thành bình thường; sau khi hết stream, connection được đóng. Đó là cách chuẩn để rolling restart server mà không vỡ request đang xử lý. Client nhận GOAWAY ngừng mở stream mới trên connection cũ và mở connection mới cho request mới. Mở connection HTTP/2 mới bắt đầu bằng **connection preface** (client gửi chuỗi PRI * HTTP/2.0\r\n\r\nSM\r\n\r\n rồi SETTINGS; server trả SETTINGS).

**Tại sao các đáp án sai:**
- **A (SAI):** GOAWAY **KHÔNG** ngắt stream đang chạy; chỉ chặn stream mới.
- **B (SAI):** Cả client lẫn server đều có thể gửi GOAWAY.
- **C (SAI):** Server phải đợi các stream in-flight hoàn thành trước khi đóng, nếu muốn không làm thất bại request.

> Senior tip: Kết hợp GOAWAY với client-side retry idempotent và connection pool healthy check; tránh đóng kết nối đột ngột (abort) vì sẽ gây lỗi request ở phía client.` 
  },
  {
    id: 'qz-osnet-090',
    topic: 'osnet',
    level: 'lead',
    q: 'Hai Pod cùng Node Kubernetes, IP nằm trong subnet khác, gọi nhau không qua mạng vật lý ngoài. Nguyên nhân là gì?',
    options: [
      'Mọi traffic Pod phải qua physical NIC ra ngoài rồi mới về',
      'Mỗi Pod có network namespace riêng (stack, route table, iptables độc lập). veth pair: một đầu eth0 trong Pod, đầu khác trong root namespace gắn Linux bridge (cni0). Bridge chuyển L2 theo MAC; bảng routing của Node có route đến subnet Pod qua cni0 -> cùng Node không ra ngoài mạng vật lý',
      'Pod chia chung network namespace của Node (trừ trường hợp hostNetwork)',
      'Cần External IP/Load Balancer để Pod gọi Pod'
    ],
    answer: 1,
    explain: `**Đáp án đúng (B):** Môi trường container/Kubernetes dùng **network namespace**: mỗi Pod (hoặc container) có stack mạng riêng (giao diện, bảng routing, iptables, conntrack, socket) được cô lập. Trên một Node, một **veth pair** (cặp Ethernet ảo) kết nối namespace Pod với namespace gốc: một đầu là eth0 trong Pod, đầu khác trong root namespace được gắn vào Linux bridge (ví dụ cni0). Bridge chuyển frame L2 theo MAC; bảng routing của Node có route đến subnet Pod qua cni0. Nên hai Pod cùng Node, nếu IP cùng subnet hoặc khác subnet, giao tiếp qua bridge trong Node không cần ra mạng vật lý ngoài. Giao tiếp Pod qua Node khác sử dụng overlay (VXLAN, Geneve) qua CNI (Flannel, Calico, Cilium...).

**Tại sao các đáp án sai:**
- **A (SAI):** Cùng Node traffic không cần ra physical NIC; chỉ cần bridge/routing trong Node.
- **C (SAI):** Mỗi Pod có netns riêng; chỉ chung khi dùng hostNetwork: true.
- **D (SAI):** Pod gọi Pod trung qua ClusterIP (hảo ảo, kube-proxy/IPVS) hoặc IP Pod trực tiếp; không cần External IP/LoadBalancer.

> Senior tip: Xem netns của Pod bằng ip netns exec <ns> ip addr; sử dụng ip route và bridge trong root namespace để debug routing/L2; conntrack và iptables của Node cũng ảnh hưởng traffic Pod.` 
  },
  {
    id: 'qz-osnet-091',
    topic: 'osnet',
    level: 'lead',
    multi: true,
    q: 'TCP Reno trong truyền tải mất gói. Chọn 2 khẳng định ĐÚNG (Chọn 2):',
    options: [
      'Slow start: cwnd tăng xấp xỉ (gấp đôi) mỗi RTT đến ssthresh hoặc mất gói; sau đó congestion avoidance tăng tuyến tính (AIMD, khoảng 1 MSS mỗi RTT)',
      'Mất gói luôn reset cwnd về 1 và bắt đầu lại slow start từ đầu',
      'Nhận 3 duplicate ACK -> fast retransmit: truyền lại gói bị mất ngay, không đợi RTO; fast recovery điều chỉnh cwnd/ssthresh (ssthresh = cwnd/2) thay vì slow start toàn bộ',
      'Mất gói -> ssthresh = cwnd * 2'
    ],
    answer: [0, 2],
    explain: `**Đáp án đúng: A, C**

**A (ĐÚNG):** TCP **congestion control** chia giai đoạn: **slow start** (cwnd tăng xấp xỉ gấp đôi mỗi RTT, mở cửa sổ nhanh) đến ngưỡng **ssthresh**, sau đó **congestion avoidance** tăng tuyến tính (**AIMD**: Additive Increase Multiplicative Decrease, cộng khoảng 1 MSS mỗi RTT; khi mất gói chia cwnd/ssthresh nửa). Mục đích đòi bandwidth mà không làm quá tải mạng.

**C (ĐÚNG):** Nhận **3 duplicate ACK** -> **fast retransmit**: truyền lại gói bị mất ngay, không đợi RTO hết. Sau đó vào **fast recovery**: điều chỉnh cwnd và ssthresh (ssthresh = cwnd/2), tránh bắt đầu lại slow start từ đầu (đó là hành vi của TCP Tahoe cũ).

**Tại sao các đáp án sai:**
- **B (SAI):** Reset cwnd về 1 và slow start từ đầu là TCP Tahoe. TCP Reno/NewReno dùng fast recovery để giảm thiểu tác động mất gói.
- **D (SAI):** Khi mất gói, **ssthresh = cwnd/2** (giảm nửa), không phải nhân 2.

> Senior tip: Loss là tín hiệu báo mạng quá tải. Nếu thấy tỷ lệ loss cao, hãy kiểm tra buffer router (bufferbloat) và xem xét BBR/CUBIC thay vì chỉ tăng cwnd.`
  },
  {
    id: 'qz-osnet-092',
    topic: 'osnet',
    level: 'mid',
    q: 'API Java trả stream sinh động, không biết tổng kích thước trước, dùng keep-alive. Cách nào đúng để client biết response kết thúc và có thể tái dùng connection cho response kế tiếp?',
    options: [
      'Gán Content-Length ước lượng lớn, server cắt hết khi hết',
      'Dùng chunked nhưng bỏ qua chunk size, đọc đến khi server đóng TCP',
      'Transfer-Encoding: chunked: chia body thành các chunk, mỗi chunk có độ dài hex, kết thúc bằng chunk kích thước 0. Client đọc đến chunk 0 biết ranh giới response -> tái dùng connection cho response kế tiếp. Không cùng dùng Content-Length cùng message',
      'Cùng dùng Content-Length và chunked, chunked ưu tiên'
    ],
    answer: 2,
    explain: `**Đáp án đúng (C):** HTTP/1.1 keep-alive tái dùng connection cho nhiều response -> mỗi response cần biết ranh giới. Nếu biết tổng kích thước, dùng **Content-Length: N**. Nếu không biết (stream sinh động), dùng **Transfer-Encoding: chunked**: body chia thành các chunk, mỗi chunk có kiểu: <độ dài hex>\r\n <data>\r\n, kết thúc bằng chunk kích thước 0 (có thể kèm trailer) \r\n\r\n. Client đọc các độ dài cho đến gặp chunk 0 -> biết kết thúc response -> tái dùng connection. Không cùng dùng Content-Length và Transfer-Encoding: chunked cùng một message (xung đột).

**Tại sao các đáp án sai:**
- **A (SAI):** Content-Length sai -> client đọc thiếu hoặc thừa, lỗi phân frames, connection phải đóng.
- **B (SAI):** Bỏ qua chunk size và đọc đến server đóng TCP -> connection đóng sau mỗi response, không được lợi ích keep-alive.
- **D (SAI):** Content-Length và chunked cùng một message là xung đột; server/proxy trả 400 hoặc làm lỡ frames.

> Senior tip: Spring Boot ResponseEntity sinh động (StreamingResponseBody/SseEmitter) mặc định dùng chunked nếu không set Content-Length; hãy lưu ý để client không bị lỗi phân frames.` 
  },
  {
    id: 'qz-osnet-093',
    topic: 'osnet',
    level: 'senior',
    q: 'Client Java giữ connection dài đến server, server mất điện không gửi FIN. Client biết kết nối chết lúc nào?',
    options: [
      'TCP chỉ biết khi có gửi dữ liệu: gửi lại đến hết RTO/retry (tcp_retries2) hoặc TCP_USER_TIMEOUT -> báo lỗi kết nối. Nếu chỉ đọc không gửi và server im lặng vĩnh viễn -> client không biết (half-open connection). SO_KEEPALIVE giúp: sau idle tcp_keepalive_time gửi probe, hết tcp_keepalive_probes probe không có ACK -> kernel báo lỗi socket. Mặc định hệ điều hành khoảng 2 giờ (tcp_keepalive_time = 7200s) -> chậm nên nên dùng heartbeat lớp app (ping định kỳ) để phát hiện nhanh và có ý nghĩa nghiệp vụ',
      'Server mất điện -> TCP tự động gửi FIN ngay -> client biết ngay',
      'Chỉ cần đọc: read trả -1 ngay khi server mất điện',
      'SO_KEEPALIVE mặc định bật trong Java và phát hiện trong giây'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** TCP full-duplex, hai chiều độc lập. Nếu server mất điện (mất điện/mạng đến im lặng) không gửi FIN, client không có cách biết ngay cả khi chỉ đọc: read() sẽ block vì chưa có FIN/RST đến. Chỉ khi client **gửi dữ liệu** (hỏi kiểm tra) mới lỗi phát hiện: kernel gửi lại đến hết RTO/retry (tcp_retries2) hoặc ngạch giới **TCP_USER_TIMEOUT** (nếu đặt) -> báo ETIMEDOUT/ECONNRESET. **SO_KEEPALIVE** (Socket.setKeepAlive(true)) giúp kernel phát hiện: sau idle tcp_keepalive_time gửi probe, hết tcp_keepalive_probes probe không ACK -> kernel đóng socket và báo lỗi. Mặc định hệ điều hành khoảng 2 giờ (tcp_keepalive_time = 7200s) -> chậm. Nên dùng **heartbeat lớp app** (gửi ping định kỳ) để phát hiện nhanh và có ý nghĩa nghiệp vụ (phân biệt chết máy vs đến chậm).

**Tại sao các đáp án sai:**
- **B (SAI):** Mất điện không gửi FIN được (máy đã chết).
- **C (SAI):** Read() không trả -1 nếu không có FIN/RST đến; sẽ block.
- **D (SAI):** SO_KEEPALIVE mặc định **TẤT** trong Java, và thời gian phát hiện mặc định hệ điều hành khoảng 2 giờ, không phải trong giây.

> Senior tip: Phát hiện half-open cần kết hợp: SO_KEEPALIVE (cấp kernel, bảo vệ đường truyền mất đi im lặng) + heartbeat lớp app (nhanh, có ý nghĩa nghiệp vụ) + TCP_USER_TIMEOUT (fail-fast nhất yêu cầu).` 
  },
  {
    id: 'qz-osnet-094',
    topic: 'osnet',
    level: 'senior',
    multi: true,
    q: 'App Java (Netty) gửi file bằng sendfile + header nhỏ. Chọn 2 khẳng định ĐÚNG (Chọn 2):',
    options: [
      'TCP_NODELAY: tắt Nagle -> mỗi write (thứ hoặc ít giữa bytes) gửi ngay -> phù hợp RPC thấp latency. Gửi file lớn sẽ tạo nhiều packet nhỏ, tốn header/CPU',
      'TCP_CORK và NODELAY bật cùng lúc -> NODELAY thắng, gửi ngay, không cần uncork',
      'TCP_CORK là tiêu chuẩn POSIX, dùng được trên mọi hệ điều hành (Windows/Mac/Linux)',
      'TCP_CORK (Linux): kernel giữ các write nhỏ, chỉ gửi khi đầy MSS hoặc khi uncork. Dùng cùng sendfile: gửi header, cork, stream file, sau cùng uncork để flush phần cuối -> ít packet, hiệu quả bulk transfer. Quên uncork -> gói cuối bị giữ trễ'
    ],
    answer: [0, 3],
    explain: `**Đáp án đúng: A, D**

**A (ĐÚNG):** **TCP_NODELAY** tắt **Nagle** (thuật toán gộp các byte nhỏ để gom gói, giảm số lượng packet nhưng tăng latency). Tắt Nagle -> mỗi write gửi ngay -> phù hợp RPC/giao tiếp nhỏ yêu cầu thấp latency. Nhưng gửi file lớn với các write nhỏ sẽ tạo nhiều packet nhỏ, tốn bộ header và CPU.

**D (ĐÚNG):** **TCP_CORK** (Linux-specific) là **TCP cork**: kernel giữ các write nhỏ, chỉ gửi khi đầy MSS hoặc khi gọi **uncork**. Dùng cùng **sendfile**: gửi header, bật cork, stream file dữ liệu, sau cùng gọi **uncork** để flush phần cuối (nếu có). Kết quả: ít packet lớn, hiệu quả cao cho bulk transfer. **Quên uncork** -> gói cuối bị giữ (trễ khoảng 200ms kiểu Nagle-like) cho đến khi uncork hoặc đủ MSS.

**Tại sao các đáp án sai:**
- **B (SAI):** TCP_CORK chỉ điều khiển; khi bật cork, write được giữ, không gửi ngay theo NODELAY. Phải gọi uncork để flush.
- **C (SAI):** TCP_CORK **KHÔNG** là tiêu chuẩn POSIX; chỉ có trên Linux. Windows/Mac không hỗ trợ.

> Senior tip: TCP_CORK + sendfile là cách kinh điển để gửi file/phần header+body với ít packet nhất; nhưng luôn nhớ gọi uncork cuối cùng, và chỉ dùng cork với traffic bulk (file), không dùng cho RPC yêu cầu thấp latency.` 
  },
  {
    id: 'qz-osnet-095',
    topic: 'osnet',
    level: 'mid',
    q: 'Traceroute từ client Java đến server thấy dòng thứ 3 là "3  10.0.0.5  *  *  *" rồi mới có dòng hop sau. Vì sao và ICMP type nào liên quan?',
    options: [
      '* (dấu sao) nghĩa là gói bị mất vĩnh viễn, traceroute dừng lại ngay',
      'Traceroute gửi gói TTL tăng dần (1,2,3...); mỗi router giảm TTL, TTL=0 -> router vứt gói và gửi ICMP Time Exceeded (type 11) về nguồn kèm IP router -> traceroute vẽ từng hop. Dấu * = router đó không gửi ICMP Time Exceeded (firewall chặn ICMP hoặc không hỗ trợ) -> traceroute không biết thời gian hop đó nhưng vẫn thử TTL tiếp theo',
      'Traceroute dùng TCP SYN và port để vẽ route, không dùng ICMP',
      'ICMP Echo Reply (ping, type 0) là type traceroute dùng chính xác mỗi hop'
    ],
    answer: 1,
    explain: `**Đáp án đúng (B):** **ICMP** (Internet Control Message Protocol, protocol số 1 trên IP) dùng để thông báo lỗi/kiểm tra, không mang dữ liệu ứng dụng. **Traceroute** gửi gói với **TTL tăng dần** (1, 2, 3...): mỗi router giảm TTL một đơn vị; khi TTL = 0, router **vứt gói** và gửi tin **ICMP Time Exceeded (type 11)** về nguồn gửi, kèm IP của mình. Traceroute lấy IP từng hop và thời gian khoảng cách từ đó. Dấu * = router đó không gửi ICMP Time Exceeded (firewall chặn ICMP hoặc router không hỗ trợ) -> traceroute không biết thời gian hop nhưng vẫn thử TTL tiếp theo.

**Tại sao các đáp án sai:**
- **A (SAI):** * không nghĩa là mất vĩnh viễn; traceroute thử TTL tiếp đến gặp server hoặc hết giới hạn hop.
- **C (SAI):** Traceroute có nhiều triển khai (UDP có port có thể khoảng, ICMP echo, TCP SYN), không chỉ là TCP SYN và port.
- **D (SAI):** ICMP Echo Reply (type 0) là trả lời ping; traceroute dùng chính xác là ICMP Time Exceeded (type 11) từ từng hop trung gian.

> Senior tip: Nhiều firewall chặn ICMP -> traceroute bị '*'; hãy kết hợp ping, mtr và tcpdump để biết chỗ ở đâu. ICMP không có port (trong mã "port unreachable" trong Destination Unreachable type 3 chỉ cho thông báo lỗi).` 
  },
  {
    id: 'qz-osnet-096',
    topic: 'osnet',
    level: 'mid',
    q: 'Service Java gọi API cross-region (RTT 150ms, link 1Gbps). Throughput 1 kết nối TCP chỉ khoảng 5Mbps. Biết rằng cần TCP window lớn hơn 64KB. Điều kiện bắt buộc để TCP sử dụng window scaling (window > 64KB) là gì?',
    options: [
      'Chỉ server cần bật window scale, client sẽ tự theo theo',
      'Tùy chọn window scale được thiết lập sau khi bắt tay bằng setsockopt, không liên quan SYN',
      'Cả hai bên (client và server) đều phải quảng cáo tùy chọn window scale trong SYN/SYN-ACK khi bắt tay; nếu một bên không có, window bị chặn ở 65535 byte',
      'Java HttpClient tự bật window scale cho mọi kết nối, không cần cấu hình OS'
    ],
    answer: 2,
    explain: `**Đáp án đúng (C):** **TCP window scaling** (RFC 1323) cho phép window lên tới 1GB (scale factor 0–14, dịch bit sang trái), nhưng **chỉ được dùng khi cả hai bên quảng cáo tùy chọn window scale trong gói SYN/SYN-ACK** khi bắt tay. Nếu một bên không hỗ trợ hoặc không gửi tùy chọn này, kết nối bị giới hạn window tối đa 65535 byte (kể cả OS đã bật scaling).

Ví dụ: BDP = 1Gbps × 0.15s ≈ 18.75 MB. Nếu window chỉ 65535 byte, throughput lý thuyết tối đa là 65535/0.15 ≈ 437 KB/s ≈ 3.5 Mbps, khớp triệu chứng khoảng 5Mbps. Cần cả client lẫn server bật {{net.ipv4.tcp_window_scaling=1}} (mặc định bật trên Linux) và socket buffer đủ lớn.

**Tại sao các đáp án sai:**
- **A:** Window scaling là thỏa thuận hai bên trong handshake; một bên không đủ.
- **B:** Tùy chọn window scale chỉ được gửi trong SYN/SYN-ACK, không thiết lập sau khi bắt tay xong.
- **D:** Java không tự điều chỉnh window scale OS; điều này thuộc kernel/sysctl và yêu cầu cả hai bên hỗ trợ.`
  },
  {
    id: 'qz-osnet-097',
    topic: 'osnet',
    level: 'senior',
    q: 'Trình duyệt và server đều hỗ trợ HTTP/2 (h2) và HTTP/1.1. Cơ chế nào trong TLS 1.3 handshake giúp hai bên đồng ý dùng h2, và nếu client chỉ hỗ trợ h3 (HTTP/3) thì kết quả là gì?',
    options: [
      'SNI (Server Name Indication) chọn protocol ứng dụng dựa trên tên miền',
      'ALPN (Application-Layer Protocol Negotiation): client đưa danh sách protocol ưu tiên trong ClientHello, server chọn một và trả trong EncryptedExtensions (mã hoá); nếu giao nhau rỗng (h3 gặp h2) -> TLS handshake thất bại với alert no_application_protocol, kết nối bị đóng (không tự lùi HTTP/1.1)',
      'ALPN chỉ dùng trong TLS 1.2; TLS 1.3 dùng NPN (Next Protocol Negotiation) thay thế',
      'HTTP/2 và HTTP/3 luôn chạy trên cùng một kết nối TCP, client tự chọn sau khi bắt tay'
    ],
    answer: 1,
    explain: `**Đáp án đúng (B):** **ALPN** là extension TLS (RFC 7301): client liệt kê protocol ưu tiên (ví dụ {{["h2", "http/1.1"]}}) trong {{ClientHello}}; server TLS 1.3 chọn một và trả lời trong {{EncryptedExtensions}} (đã mã hoá). Ứng dụng sau đó giao tiếp bằng protocol được chọn. Nếu giao nhau rỗng — client chỉ hỗ trợ {{h3}} qua QUIC, server chỉ hỗ trợ {{h2}} qua TCP — TLS handshake **thất bại** với alert no_application_protocol, kết nối bị đóng (không tự lùi về HTTP/1.1).

**Tại sao các đáp án sai:**
- **A:** SNI chỉ cho biết hostname mà client muốn kết nối, không chọn protocol ứng dụng.
- **C:** NPN là cơ chế cũ của Google, đã lỗi thời; TLS 1.3 **vẫn dùng ALPN** (truyền trong {{EncryptedExtensions}}).
- **D:** HTTP/2 chạy trên TCP, HTTP/3 chạy trên QUIC/UDP — là hai kết nối riêng biệt, không phải cùng một kết nối.`
  },
  {
    id: 'qz-osnet-098',
    topic: 'osnet',
    level: 'mid',
    q: 'Bản ghi DNS có hai bản ghi A cho cùng một hostname (round-robin DNS). App Java gọi {{InetAddress.getAllByName(host)}} để lấy danh sách IP. Hành vi mặc định của JVM là gì?',
    options: [
      'JVM tự xoay vòng (round-robin) giữa các IP mỗi lần gọi, chia đều tải cho các kết nối',
      'getAllByName chỉ trả về một IP duy nhất, phải gọi nhiều lần để đổi IP',
      'JVM cache danh sách IP theo TTL DNS và tự động đổi IP mỗi khi TTL hết',
      'JVM trả toàn bộ danh sách IP, nhưng ứng dụng/JSEE thường dùng **IP đầu tiên** (hoặc thử theo thứ tự) — không xoay vòng tự động; cần client-side load balancing để chia tải thực sự'
    ],
    answer: 3,
    explain: `**Đáp án đúng (D):** {{InetAddress.getAllByName()}} tra DNS và trả **tất cả** địa chỉ A/AAAA. Tuy nhiên JVM/JSSE **không tự động xoay vòng** giữa các IP: mã ứng dụng nhận mảng và thường dùng phần tử đầu tiên, hoặc các implementation mạng thử theo thứ tự cho đến khi kết nối thành công. Nhiều bản ghi A ở DNS chỉ giúp nếu **ứng dụng tự xoay vòng** hoặc dùng client-side load balancing; ngoài ra JVM còn cache kết quả theo {{networkaddress.cache.ttl}} (mặc định -1, tức vĩnh viễn nếu không có Security Manager), nên IP đầu tiên có thể bị kẹt mãi cho đến khi restart.

**Tại sao các đáp án sai:**
- **A:** JVM không xoay vòng tự động; đó là trách nhiệm ứng dụng hoặc client-side load balancer.
- **B:** getAllByName trả **tất cả** IP có trong bản ghi DNS, không chỉ một IP.
- **C:** JVM cache theo {{networkaddress.cache.ttl}}, **không** tự động đổi IP mỗi khi TTL DNS hết; phải xóa cache hoặc restart JVM.`
  },
  {
    id: 'qz-osnet-099',
    topic: 'osnet',
    level: 'senior',
    q: 'Công cụ backup/Java ghi file lớn (vài GB) liên tục, làm page cache bị bão (dirty page cao) và đẩy dữ liệu khác ra swap. Cách đọp/ghi trực tiếp từ đĩa mà không qua page cache là gì, và điều cần lưu ý?',
    options: [
      '{{O_DIRECT}} (direct I/O): dữ liệu truyền thẳng giữa vùng nhớ ứng dụng và thiết bị lưu trữ, **bỏ qua page cache**, không tạo dirty page và không ô nhiễm cache; bộ đệm thường phải căn lề theo settore (512 byte hoặc 4KB) và vẫn cần {{fsync}} nếu yêu cầu dữ liệu bền vững sau mất điện',
      'mmap (MappedByteBuffer) tự động bypass page cache cho file lớn',
      '{{O_DIRECT}} chỉ dùng được với socket, không dùng được với file',
      'Tắt swap là đủ để ngăn page cache bị bão, không cần thay đổi cách ghi file'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** {{O_DIRECT}} (đặt khi mở file trên Linux) thực hiện **direct I/O**: dữ liệu đi thẳng giữa vùng nhớ ứng dụng và đĩa, **không qua page cache** và không tạo dirty page. Lợi ích: không đẩy dữ liệu được dùng nhiều lần (mã, heap) ra khỏi cache; phù hợp backup và database tự quản lý cache. Lưu ý: bộ đệm đọp/ghi thường phải **căn lề** (alignment) theo kích thước settore (512 byte hoặc 4KB), và {{O_DIRECT}} **không thay thế {{fsync}}** — dữ liệu vẫn có thể nằm trong bộ đệm đĩa/controller, cần fsync (hoặc fdatasync) nếu yêu cầu bền vững.

**Tại sao các đáp án sai:**
- **B:** mmap **DÙNG** page cache (trang được nạp khi truy cập), không bypass.
- **C:** {{O_DIRECT}} dùng cho **file** (trên Linux), không phải socket; socket không có page cache theo nghĩa này.
- **D:** Tắt swap chỉ ngăn tráo đổi, không ngăn page cache bị bão do ghi lớn; cần direct I/O hoặc giới hạn tốc độ ghi.`
  },
  {
    id: 'qz-osnet-100',
    topic: 'osnet',
    level: 'mid',
    q: 'HTTP/2 chuyển request HTTP/1.1 thành khung (frame) trên stream. Các trường như method, path, authority, scheme được biểu diễn thế nào, và quy tắc quan trọng về chúng là gì?',
    options: [
      'Dùng header thường {{Method}}, {{Path}} giống HTTP/1.1, chỉ thêm vài pseudo-header cho bổ trợ',
      'Pseudo-header được forward nguyên văn tới origin server như header thông thường',
      'Dùng **pseudo-header** bắt đầu bằng dấu hai chấm: {{:method}}, {{:path}}, {{:authority}}, {{:scheme}}; chúng **không được gửi tới origin server** (proxy/gateway chuyển đổi hoặc xóa) và không được trùng tên với header thường',
      'Chỉ có {{:path}} là bắt buộc, các trường khác tùy chọn'
    ],
    answer: 2,
    explain: `**Đáp án đúng (C):** HTTP/2 ánh xạ request-line HTTP/1.1 thành **pseudo-header fields**, tên bắt đầu bằng {{:}}: {{:method}} (ví dụ {{GET}}), {{:path}}, {{:scheme}} ({{https}}), {{:authority}} (host + port). Chúng **không phải header thông thường**: proxy/gateway không chuyển chúng nguyên văn tới origin server (sẽ chuyển đổi ngược lại request-line HTTP/1.1 hoặc xóa), và ứng dụng không được định nghĩa pseudo-header riêng hay trùng tên với header thường.

**Tại sao các đáp án sai:**
- **A:** HTTP/2 không dùng header tên {{Method}}/{{Path}}; toàn bộ metadata request dùng pseudo-header kết hợp header thường.
- **B:** Pseudo-header **không được forward** tới origin server nguyên văn.
- **D:** {{:method}}, {{:path}}, {{:scheme}}, {{:authority}} đều bắt buộc cho request (trừ trường hợp đặc biệt như CONNECT), không phải chỉ {{:path}}.`
  },
  {
    id: 'qz-osnet-101',
    topic: 'osnet',
    level: 'senior',
    q: 'Server Java dùng NIO Selector (epoll ở Linux) nhưng có module legacy dùng {{select()}}. Giới hạn chính của {{select()}} so với {{poll()}} và {{epoll}} là gì?',
    options: [
      '{{select()}} chỉ làm việc với socket, không làm việc với file',
      '{{select()}} giới hạn số file descriptor theo {{FD_SETSIZE}} (mặc định 1024 trên nhiều hệ thống); vượt ngưỡng này hàm bị giới hạn hoặc lỗi, trong khi {{poll}} và {{epoll}} không giới hạn như vậy',
      '{{select()}} nhanh hơn epoll cho ít kết nối nên không cần thay đổi',
      '{{select()}} tự động scale theo số nhân kernel, không bị giới hạn fd'
    ],
    answer: 1,
    explain: `**Đáp án đúng (B):** {{select()}} sử dụng **mảng bit cố định** kích thước {{FD_SETSIZE}} (mặc định thường là **1024**) để đánh dấu fd quan tâm. Nếu ứng dụng mở fd >= 1024 (server có nhiều kết nối), select() bị giới hạn hoặc hành vi không xác định tuỳ hệ thống. {{poll()}} dùng danh sách fd động và {{epoll()}} dùng bảng fd trong kernel, cả hai xử lý hàng vạn fd tốt hơn; do đó NIO/Netty chọn epoll/kqueue thay vì select trên server tải cao.

**Tại sao các đáp án sai:**
- **A:** select() làm việc với mọi fd (file, socket, pipe…), không chỉ socket.
- **C:** select() là O(n) quét toàn bộ bộ descriptor mỗi lần, chậm hơn epoll khi nhiều fd; không phải luôn nhanh hơn.
- **D:** select() không tự động scale theo nhân kernel; giới hạn FD_SETSIZE là nhược điểm cố định.`
  },
  {
    id: 'qz-osnet-102',
    topic: 'osnet',
    level: 'lead',
    q: 'Container Java chạy cgroups v2 có ba ngưỡng bộ nhớ: {{memory.low}}, {{memory.high}}, {{memory.max}}. Dưới sức chịu lực RAM, ngưỡng nào thay thế nào, và điều gì xảy ra khi dùng vượt {{memory.high}} nhưng chưa tới {{memory.max}}?',
    options: [
      'Ba ngưỡng giống hệt nhau: vượt bất kỳ ngưỡng nào cũng OOMKill ngay',
      '{{memory.low}} là hard limit (kill khi vượt), {{memory.max}} chỉ là cảnh báo',
      '{{memory.high}} không có tác dụng trong cgroups v2, chỉ có {{memory.max}}',
      '{{memory.high}} là soft limit: vượt thì kernel **throttle** (giãn/chậm cấp phát, reclaim page cache, swap nếu bật) -> ứng dụng chạy chậm nhưng **không bị kill**; {{memory.max}} là hard limit: vượt là **OOMKill**; {{memory.low}} là mức bảo vệ: kernel ưu tiên reclaim từ các cgroup khác trước khi chạm đến cgroup đang dưới low'
    ],
    answer: 3,
    explain: `**Đáp án đúng (D):** cgroups v2 phân rõ ba ngưỡng:

- **{{memory.low}}**: **mức bảo vệ** (soft protection). Khi hệ thống thiếu RAM, kernel ưu tiên reclaim từ các cgroup **trên** low; cgroup dưới low được **không reclaim mạnh** → được bảo vệ khỏi bị cướp bộ nhớ.
- **{{memory.high}}**: **soft limit** (throttle). Vượt → kernel **giãn chậm** cấp phát, reclaim page cache, swap (nếu bật) → task bị treo ngắn, latency tăng, CPU drop, nhưng **không kill process**.
- **{{memory.max}}**: **hard limit**. Vượt → **OOMKill** (SIGKILL, exit code 137).

Vì vậy vượt {{memory.high}} nhưng dưới {{memory.max}} -> **bị chậm (throttle), không bị OOMKill**. Best practice: {{memory.low}} < {{memory.high}} (80–90% max) < {{memory.max}} (an toàn cuối cùng).

**Tại sao các đáp án sai:**
- **A:** Ba ngưỡng có ý nghĩa khác nhau; chỉ max gây OOMKill.
- **B:** Đảo vai trò: low là bảo vệ (không kill), max là hard limit.
- **C:** {{memory.high}} có tác dụng rõ ràng trong cgroups v2: throttling khi vượt.`
  },
  {
    id: 'qz-osnet-103',
    topic: 'osnet',
    level: 'senior',
    q: 'TLS 1.3 gửi các extension **giả** (dữ liệu ngẫu nhiên) trong ClientHello. Mục đích và rủi ro nếu middlebox không xử lý đúng là gì?',
    options: [
      'GREASE (Generate Random Extensions And Sustain Extensibility): gửi extension ngẫu nhiên để đảm bảo middlebox không từ chối các extension TLS mới trong tương lai; nếu middlebox **drop kết nối hoặc từ chối** khi gặp extension không biết -> handshake TLS 1.3 mới bị chặn (middlebox intolerance/ossification)',
      'GREASE dùng để mã hoá dữ liệu ứng dụng, thay thế record layer',
      'GREASE chỉ gửi trong TLS 1.2, TLS 1.3 không dùng',
      'GREASE làm chậm handshake vì phải mã hoá/giải mã extension giả mỗi gói'
    ],
    answer: 0,
    explain: `**Đáp án đúng (A):** **GREASE** (RFC 8701, áp dụng trong TLS 1.3) gửi các extension có tên và giá trị ngẫu nhiên, không có ý nghĩa thực, trong ClientHello. Mục đích: chống **ossification** (cứng hóa hệ sinh thái) — ép middleware (firewall, WAN optimizer, DPI) phải **cho phép extension không biết** thay vì từ chối. Nếu middlebox **drop kết nối hoặc từ chối** khi gặp extension không nhận diện, các phiên TLS 1.3 dùng extension mới sẽ bị chặn; GREASE giúp phát hiện sớm vấn đề này trong triển khai thực tế.

**Tại sao các đáp án sai:**
- **B:** GREASE extension **không mang dữ liệu ứng dụng** và không thay thế record layer/mã hoá.
- **C:** GREASE được đưa vào **TLS 1.3** (và các bản TLS 1.2 mới), không phải chỉ TLS 1.2.
- **D:** Middlebox chỉ cần bỏ qua extension không biết (theo RFC) chứ không phải mã hoá/giải mã; GREASE không làm chậm handshake đáng kể.`
  },
  {
    id: 'qz-osnet-104',
    topic: 'osnet',
    level: 'senior',
    multi: true,
    q: 'HTTP/3 nén header bằng **QPACK** thay vì HPACK (HTTP/2). Chọn 2 khẳng định ĐÚNG (Chọn 2):',
    options: [
      'HPACK yêu cầu xử lý header theo **thứ tự** (bảng động đồng bộ) -> trên HTTP/3, mất gói trên một stream sẽ chặn giải nén header các stream khác (HOL mới); QPACK tách **encoder stream** và **decoder stream**, cho các stream hoạt động độc lập hơn',
      'QPACK dùng bảng tĩnh tương tự HPACK nhưng **không dùng bảng động**',
      'QPACK có **insert count** trong header mã hoá: receiver biết bảng động đã xử lý đến insertion nào; nếu header tham chiếu insertion chưa nhận -> **chờ** (qua encoder stream) trước khi giải nén, đảm bảo đồng bộ mà không chặn các stream không liên quan',
      'QPACK nén header tốt hơn HPACK đáng kể nhờ thuật toán mới hoàn toàn'
    ],
    answer: [0, 2],
    explain: `**Đáp án đúng: A, C**

**A:** HPACK (HTTP/2) cập nhật bảng động **theo thứ tự** nhận header. HTTP/3 chạy trên QUIC, các stream độc lập; nếu dùng HPACK, mất gói trên stream A sẽ chặn giải nén header stream B (tạo HOL mới). **QPACK** tách **encoder stream** (gửi lệnh thêm vào bảng động) và **decoder stream** (phản hồi), mỗi stream header tham chiếu trạng thái bảng -> xử lý độc lập hơn.

**C:** Header mã hoá QPACK chứa **insert count** (số lần insertion đã áp dụng). Receiver so sánh với số insertion đã xử lý; nếu header tham chiếu insertion chưa nhận -> **chờ** (qua encoder stream) trước khi giải nén, đảm bảo đồng bộ mà không chặn các stream không liên quan.

**Tại sao các đáp án sai:**
- **B (SAI):** QPACK **vẫn dùng bảng động**, bảng tĩnh tương tự HPACK; không phải "không dùng bảng động".
- **D (SAI):** Tỷ lệ nén QPACK **xấp xỉ HPACK**, không phải tốt hơn đáng kể; mục đích của QPACK là **tránh HOL**, không phải nén hơn.`
  },
  {
    id: 'qz-osnet-105',
    topic: 'osnet',
    level: 'lead',
    multi: true,
    q: 'Tấn công giả mạo DNS (cache poisoning, kiểu Kaminsky): attacker gửi nhiều phản hồi DNS giả mạo với transaction ID và source port khác nhau, hy vọng resolver chấp nhận. Chọn 2 khẳng định ĐÚNG (Chọn 2):',
    options: [
      'Resolver chấp nhận **phản hồi đầu tiên** có transaction ID, source port và query name khớp; attacker cần đoán đúng hai giá trị này trước khi phản hồi chính thức đến',
      'DNSSEC không giúp ích vì attacker cũng có thể giả mạo chữ ký',
      'Random hóa source port + transaction ID làm tăng không gian tìm (ít nhất 32 bit) nhưng không triệt để; **DNSSEC** chữ ký phản hồi là phòng thủ gốc',
      'TTL ngắn làm các bản ghi giả mạo sống vĩnh viễn, vì vậy nên đặt TTL cao nhất có thể'
    ],
    answer: [0, 2],
    explain: `**Đáp án đúng: A, C**

**A:** Resolver gửi query, chờ phản hồi, và **chấp nhận phản hồi đầu tiên** có transaction ID, source port và query name khớp. Attacker gửi hàng ngàn phản hồi giả mạo với ID/port khác nhau; nếu một bản giả đến trước bản thật -> resolver cache IP sai (poisoning). Random hóa ID (16 bit) và source port (16 bit) làm attacker phải đoán đúng khoảng 32-bit không gian trước khi phản hồi thật đến.

**C:** Random hóa chỉ **làm tăng độ khó**, không triệt để (attacker có thể gửi nhiều gói, buộc resolver gửi lại query…). **DNSSEC** là phòng thủ gốc: resolver xác thực chữ ký số trên bản ghi DNS bằng public key của zone; chỉ kẻ sở hữu private key zone mới tạo được chữ ký hợp lệ, nên dữ liệu giả mạo được phát hiện và từ chối.

**Tại sao các đáp án sai:**
- **B (SAI):** DNSSEC **đã giúp**: chữ ký số trên bản ghi DNS được verify bằng public key zone, vì vậy giả mạo bản ghi đã ký sẽ bị phát hiện.
- **D (SAI):** TTL ngắn làm bản ghi giả mạo **hết hạn nhanh** (ít nguy hiểm lâu dài); TTL cao cũng làm bản ghi thật cập nhật chậm khi cần đổi IP.`
  }
);