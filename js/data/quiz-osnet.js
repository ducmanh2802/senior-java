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
);