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
  }
);