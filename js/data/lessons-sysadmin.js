/* Bài học track sysadmin — IT System & hạ tầng. Format: AGENTS.md mục 12 (bài mẫu lesson-collections-001). */
(window.LESSONS = window.LESSONS || []).push(
{
  id: 'lesson-sysadmin-001',
  track: 'sysadmin',
  order: 1,
  title: 'IP, subnet mask và CIDR từ gốc: nhị phân, network/broadcast/host, chia subnet, gateway',
  level: 'mid',
  minutes: 30,
  goals: [
    'Đọc được một địa chỉ IPv4 và mask, tách ra network, broadcast và dải host',
    'Tính số host trong một subnet /prefix và biết khi nào cần chia subnet',
    'Viết được SubnetCalc tính network, broadcast, contains(ip), số host',
  ],
  body: `### IP là gì, và vì sao phải chia subnet

Một địa chỉ IPv4 (ví dụ {{192.168.1.10}}) gồm **32 bit**, thường viết thành 4 số từ 0-255 (mỗi số 8 bit). IP không phải "tên máy": nó là **địa chỉ logic** để router biết gửi gói tin đi đâu.

Nếu mọi máy trong công ty dùng cùng một mạng phẳng (flat network), ARP broadcast sẽ tràn ngập và router không phân biệt được vùng. Vì thế mạng được **chia subnet** (mạng con): một phần bit đầu tiên là **network** (xác định subnet), phần còn lại là **host** (xác định máy trong subnet).

### Subnet mask và CIDR

**Subnet mask** (mặt nạ) là 32 bit có các bit 1 liên tục ở đầu, bit 0 ở cuối: ví dụ {{255.255.255.0}} = 24 bit 1. Nó cho biết "đâu là network, đâu là host".

**CIDR** (Classless Inter-Domain Routing) viết tắt bằng {{/prefix}}: số bit 1 của mask. {{192.168.1.10/24}} nghĩa là 24 bit network, 8 bit host. Hai cách viết tương đương:
- {{192.168.1.10/24}} (CIDR)
- mask {{255.255.255.0}}

Số host khả dụng trong một subnet = {{2^(32-prefix) - 2}} (trừ network address và broadcast address). Với /24: 2^8 - 2 = 254 host.

### Network, broadcast, host

Với IP {{192.168.1.10/24}}:
- **Network address**: AND giữa IP và mask → {{192.168.1.0}} (bit host = 0). Đây là tên của subnet, không gán cho máy.
- **Broadcast address**: IP với bit host = 1 → {{192.168.1.255}}. Gửi tới đây = gửi tới mọi máy trong subnet.
- **Dải host**: {{192.168.1.1}} → {{192.168.1.254}}.
- **Gateway (router)** thường là host đầu tiên {{.1}} hoặc host cuối {{.254}}.

~flow
title: Từ IP + mask ra network/broadcast
dir: TB
ip[IP 192.168.1.10] -> and[AND với mask /24]
mask[Mask 255.255.255.0] -> and
and -> net[Network 192.168.1.0]
and -> bcast[Broadcast 192.168.1.255]
net -> host[Dải host .1 đến .254]
bcast -> host
~

### Private range (RFC 1918)

Các dải IP không route trên internet, dùng trong mạng nội bộ:
- {{10.0.0.0/8}} (10.x.x.x)
- {{172.16.0.0/12}} (172.16.x.x → 172.31.x.x)
- {{192.168.0.0/16}} (192.168.x.x)

Công ty thường chia: VLAN server {{10.10.0.0/16}}, VLAN user {{10.20.0.0/16}}, DMZ {{10.30.0.0/24}}. NAT (Network Address Translation) chuyển IP private sang IP public khi ra internet.

### Chia subnet (subnetting)

Ví dụ có dải {{192.168.1.0/24}} (254 host), cần 4 subnet cho 4 phòng ban, mỗi phòng ≤ 50 máy. Mượn 2 bit từ host (prefix /24 → /26): 2^2 = 4 subnet, mỗi subnet có 2^(32-26) - 2 = 62 host. Các subnet:
- {{192.168.1.0/26}}: .1 → .62
- {{192.168.1.64/26}}: .65 → .126
- {{192.168.1.128/26}}: .129 → .190
- {{192.168.1.192/26}}: .193 → .254

Quy tắc: subnet phải bắt đầu tại bội số của kích thước block (block size = 2^(32-prefix)).

### Gateway và routing

Máy trong subnet gửi gói tin ra ngoài subnet qua **default gateway** (router). Router giữ bảng định tuyến (routing table): network → next hop. Lệnh kiểm tra:
~~~bash
ip addr show              # xem IP và mask của interface
ip route show             # xem routing table, default gateway
ipcalc 192.168.1.10/24    # tính network/broadcast (gói ipcalc)
~~~

### Ví dụ đời thực

Một máy chủ banking ở subnet {{10.10.5.0/24}} có IP {{10.10.5.20}}, gateway {{10.10.5.1}}. Khi cấu hình firewall chỉ cho phép subnet {{10.10.5.0/24}} truy cập DB, mọi máy trong subnet đều được phép, máy ngoài bị chặn. Nếu ai đó đặt IP {{10.10.6.20}} (subnet khác) thì bị chặn dù cùng công ty — đây là lỗi cấu hình subnet thường gặp.

### Trả lời mẫu khi phỏng vấn

IP IPv4 là 32 bit, chia thành network và host theo subnet mask. CIDR /prefix cho biết số bit network. Network address là IP AND mask, broadcast là IP với bit host = 1, dải host là giữa hai giá trị đó. Số host = 2^(32-prefix) - 2. Private range RFC 1918 dùng trong mạng nội bộ, NAT chuyển ra public. Subnetting mượn bit host để tạo nhiều subnet nhỏ hơn. Gateway là router của subnet, routing table quyết định đường đi gói tin.

### Liên hệ phỏng vấn
Interviewer hay hỏi: /24 có bao nhiêu host, phân biệt network và broadcast, vì sao subnet phải bắt đầu ở bội số block size, và tình huống máy cùng công ty nhưng không ping được nhau do khác subnet. Làm xong bài tập SubnetCalc là bạn trả lời được cả bốn câu.`,
  exercises: [
    {
      title: 'SubnetCalc: tính network, broadcast, dải host, contains',
      prompt: `Hoàn thiện {{SubnetCalc}} cho IPv4 CIDR:
- Constructor nhận {{ip}} (ví dụ "192.168.1.10") và {{prefix}} (0..32).
- {{network()}}: địa chỉ network (bit host = 0).
- {{broadcast()}}: địa chỉ broadcast (bit host = 1).
- {{firstHost()}} / {{lastHost()}}: host đầu/cuối khả dụng. Nếu prefix là /31 hoặc /32 thì host đầu = network (RFC 3021 point-to-point), broadcast = network cho /32.
- {{hostCount()}}: số host khả dụng = max(0, 2^(32-prefix) - 2), với /31 → 2, /32 → 1.
- {{contains(ip)}}: IP có thuộc subnet này không (so sánh network prefix).
- {{toString()}}: "network/prefix".

Mô phỏng cơ chế subnet bằng số nguyên 32 bit (không dùng InetAddress).`,
      starter: `class SubnetCalc {
    private final long ip;       // 32-bit unsigned lưu trong long
    private final int prefix;

    SubnetCalc(String ip, int prefix) {
        this.ip = parse(ip);
        this.prefix = prefix;
    }

    long network() { throw new UnsupportedOperationException("TODO"); }
    long broadcast() { throw new UnsupportedOperationException("TODO"); }
    long firstHost() { throw new UnsupportedOperationException("TODO"); }
    long lastHost() { throw new UnsupportedOperationException("TODO"); }
    long hostCount() { throw new UnsupportedOperationException("TODO"); }
    boolean contains(String ip) { throw new UnsupportedOperationException("TODO"); }
    public String toString() { throw new UnsupportedOperationException("TODO"); }
    String networkStr() { throw new UnsupportedOperationException("TODO"); }
    String broadcastStr() { throw new UnsupportedOperationException("TODO"); }
    String firstHostStr() { throw new UnsupportedOperationException("TODO"); }
    String lastHostStr() { throw new UnsupportedOperationException("TODO"); }

    private static long parse(String ip) { throw new UnsupportedOperationException("TODO"); }
    private static String format(long v) { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object e, Object a) { if (!Objects.equals(e, a)) throw new AssertionError("expected " + e + " got " + a); }
    public static void main(String[] args) {
        check("network string", () -> eq("192.168.1.0", new SubnetCalc("192.168.1.10",24).networkStr()));
        check("network string", () -> eq("192.168.1.0", new SubnetCalc("192.168.1.10",24).networkStr()));
        check("broadcast", () -> eq("192.168.1.255", new SubnetCalc("192.168.1.10",24).broadcastStr()));
        check("first/last host", () -> {
            SubnetCalc s = new SubnetCalc("192.168.1.10", 24);
            eq("192.168.1.1", s.firstHostStr());
            eq("192.168.1.254", s.lastHostStr());
        });
        check("host count", () -> {
            eq(254L, new SubnetCalc("10.0.0.0",24).hostCount());
            eq(62L, new SubnetCalc("10.0.0.0",26).hostCount());
            eq(2L, new SubnetCalc("10.0.0.0",31).hostCount());
            eq(1L, new SubnetCalc("10.0.0.0",32).hostCount());
        });
        check("contains", () -> {
            SubnetCalc s = new SubnetCalc("192.168.1.0", 24);
            eq(true, s.contains("192.168.1.254"));
            eq(false, s.contains("192.168.2.1"));
            eq(true, s.contains("192.168.1.0"));
        });
        check("toString", () -> eq("192.168.1.0/24", new SubnetCalc("192.168.1.10",24).toString()));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class SubnetCalc {
    private final long ip;
    private final int prefix;

    SubnetCalc(String ip, int prefix) {
        this.ip = parse(ip);
        this.prefix = prefix;
    }

    private long mask() { return prefix == 0 ? 0L : (0xFFFFFFFFL << (32 - prefix)) & 0xFFFFFFFFL; }
    long network() { return ip & mask(); }
    long broadcast() { return network() | (~mask() & 0xFFFFFFFFL); }
    long firstHost() { return prefix >= 31 ? network() : network() + 1; }
    long lastHost() { return prefix >= 32 ? network() : (prefix == 31 ? broadcast() : broadcast() - 1); }
    long hostCount() {
        if (prefix == 32) return 1; if (prefix == 31) return 2;
        long n = 1L << (32 - prefix); return n - 2;
    }
    boolean contains(String ip) { return (parse(ip) & mask()) == network(); }
    public String toString() { return format(network()) + "/" + prefix; }

    String networkStr() { return format(network()); }
    String broadcastStr() { return format(broadcast()); }
    String firstHostStr() { return format(firstHost()); }
    String lastHostStr() { return format(lastHost()); }

    private static long parse(String ip) {
        String[] p = ip.split("\\\\.");
        long v = 0;
        for (String s : p) v = (v << 8) | (Long.parseLong(s) & 0xFF);
        return v;
    }
    private static String format(long v) {
        return ((v >>> 24) & 0xFF) + "." + ((v >>> 16) & 0xFF) + "." + ((v >>> 8) & 0xFF) + "." + (v & 0xFF);
    }
}`,
      hints: [
        'Chuyển IP thành số 32 bit: mỗi octet là 8 bit, tổng 32 bit. Dùng long để tránh dấu âm.',
        'Mask với prefix p: (0xFFFFFFFF << (32-p)) & 0xFFFFFFFF. Network = IP & mask. Broadcast = network | (~mask).',
        'contains: (parse(ip) & mask()) == network().',
      ],
      explain: `Ý chính: IP là 32 bit, mask xác định phần network. Network = IP AND mask, broadcast = network OR (NOT mask). Số host = 2^(bit host) - 2 (trừ network và broadcast). /31 và /32 là trường hợp đặc biệt (RFC 3021) cho link point-to-point.

Lỗi hay gặp:
- Tính host count = 2^(32-prefix) mà quên trừ 2 (network và broadcast).
- Dùng int cho IP: bit thứ 31 là dấu âm, so sánh sai. Dùng long và mask 0xFFFFFFFF.
- Split IP bằng "." mà không escape regex: trong Java split(".") tách từng ký tự, phải split("\\\\.").
- contains so sánh cả 32 bit thay vì chỉ prefix: phải mask trước khi so sánh.`,
    },
  ],
  check: [
    {
      q: 'Subnet 10.0.0.0/26 có bao nhiêu host khả dụng?',
      options: ['64', '62', '63', '30'],
      answer: 1,
      explain: '2^(32-26) = 2^6 = 64 địa chỉ, trừ network và broadcast còn 62 host. 64 là tổng số địa chỉ, 63 quên trừ 1, 30 là /27.',
    },
    {
      q: 'IP 192.168.1.10 với mask 255.255.255.0: network address là gì?',
      options: ['192.168.1.10', '192.168.1.1', '192.168.1.0', '192.168.0.0'],
      answer: 2,
      explain: 'Network = IP AND mask = 192.168.1.0. .10 là IP máy, .1 thường là gateway, 192.168.0.0 là network của /16.',
    },
    {
      q: 'Vì sao broadcast address không gán cho máy host?',
      options: ['Vì nó là địa chỉ đặc biệt gửi tới mọi host trong subnet', 'Vì nó bị firewall chặn', 'Vì nó trùng với gateway', 'Vì nó chỉ dùng cho IPv6'],
      answer: 0,
      explain: 'Broadcast có bit host = 1, gửi tới đó = gửi tới mọi máy trong subnet (ARP, DHCP discover). Gán cho một máy sẽ gây xung đột và broadcast storm.',
    },
  ],
  related: ['osnet-047'],
  tags: ['IP', 'subnet', 'CIDR', 'network'],
},
{
  id: 'lesson-sysadmin-002',
  track: 'sysadmin',
  order: 2,
  title: 'DNS phân giải thế nào và TTL: recursive, iterative, cache, CNAME, negative cache',
  level: 'senior',
  minutes: 30,
  goals: [
    'Mô tả được chuỗi phân giải từ stub resolver đến authoritative server',
    'Hiểu cache nhiều tầng và vì sao đổi IP mà người dùng vẫn vào server cũ',
    'Viết được resolver có cache TTL, đi theo CNAME, phát hiện vòng lặp',
  ],
  body: `### DNS là gì và vì sao cần

DNS (Domain Name System) chuyển tên miền ({{api.bank.vn}}) thành IP ({{10.10.5.20}}). Người dùng nhớ tên, máy tính cần IP. DNS là một cơ sở dữ liệu phân tán, phân cấp theo tên miền.

### Phân giải: stub → recursive → authoritative

Khi app Java gọi {{InetAddress.getByName("api.bank.vn")}}, nó gọi **stub resolver** (trong OS). Stub resolver gửi query đến **recursive resolver** (thường là DNS của ISP, hoặc 8.8.8.8, hoặc DNS nội bộ công ty). Recursive resolver làm việc thay client:

1. Hỏi **root server** (.): "ai quản lý .vn?" → trả về NS của .vn.
2. Hỏi **TLD server** (.vn): "ai quản lý bank.vn?" → trả về NS của bank.vn.
3. Hỏi **authoritative server** (bank.vn): "IP của api.bank.vn?" → trả về A record.

Đây là **iterative resolution** từ góc nhìn recursive resolver: nó tự đi từng bước. Từ góc nhìn client, chỉ một query và nhận câu trả lời: **recursive resolution**.

~flow
title: Phân giải DNS recursive
dir: TB
stub[Stub resolver (OS)] -> rec[Recursive resolver]
rec -> root[Root .]
root -> rec: NS của .vn
rec -> tld[TLD .vn]
tld -> rec: NS của bank.vn
rec -> auth[Authoritative bank.vn]
auth -> rec: A record IP
rec -> stub: IP (cache TTL)
stub -> app[App Java]
~

### Record types

- **A**: tên → IPv4. **AAAA**: tên → IPv6.
- **CNAME**: tên → tên khác (alias). Ví dụ {{www.bank.vn CNAME bank.vn}}.
- **NS**: tên → nameserver quản lý zone.
- **MX**: mail server. **TXT**: text (SPF, DKIM, verification).
- **PTR**: IP → tên (reverse DNS).
- **SOA**: thông tin zone (serial, refresh, retry, expire, minimum TTL).

### TTL và cache nhiều tầng

Mỗi record có **TTL** (Time To Live, giây): thời gian được phép cache. Cache tồn tại ở nhiều tầng:
1. **OS cache** (Windows DNS Client, systemd-resolved, nscd).
2. **JVM cache** ({{InetAddress}} cache trong JVM, mặc định cache mãi nếu security manager bật; Spring/HttpClient có cache riêng).
3. **Recursive resolver cache** (DNS server của công ty/ISP).
4. **Application cache** (nếu bạn tự cache).

Khi TTL hết, resolver phải query lại authoritative.

### Vì sao đổi IP mà người dùng vẫn vào server cũ

Scenario: bạn đổi A record {{api.bank.vn}} từ IP cũ sang IP mới, TTL 3600s. Người dùng vẫn vào IP cũ vì:
- Recursive resolver còn cache record cũ (TTL chưa hết).
- OS/JVM cache còn record cũ.
- Một số resolver (ISP) không tôn trọng TTL, cache lâu hơn.
- CDN/proxy cache HTTP response.

Giải pháp: **giảm TTL trước khi đổi** (ví dụ TTL 60s, chờ TTL cũ hết), rồi đổi IP, rồi tăng TTL lại. Đây là quy trình "low TTL before migration".

### CNAME chain và negative cache

CNAME có thể trỏ tới CNAME khác: {{a → b → c → IP}}. Resolver phải đi theo chuỗi (tối đa thường 8-10 bước). Nếu có vòng (a → b → a) → lỗi "CNAME loop".

**Negative cache**: khi query một tên không tồn tại (NXDOMAIN), resolver cache kết quả "không tồn tại" theo TTL trong SOA (minimum field). Vì thế sau khi tạo record mới, có thể phải chờ negative cache hết mới resolve được. Đây là nguyên nhân "tạo DNS xong nhưng chưa resolve được".

### Lệnh kiểm tra DNS

~~~bash
dig api.bank.vn +short          # query A record
dig api.bank.vn CNAME           # query CNAME
dig @8.8.8.8 api.bank.vn        # query trực tiếp DNS server
dig api.bank.vn +trace          # trace từ root
nslookup api.bank.vn            # công cụ cũ
getent hosts api.bank.vn        # qua OS resolver (nsswitch)
resolvectl query api.bank.vn     # systemd-resolved
~~~

### Ví dụ đời thực

Một service thanh toán đổi IP từ 10.10.5.20 sang 10.10.5.30 do migrate server. TTL cũ 3600s. Sau 10 phút, monitoring vẫn thấy request tới IP cũ vì JVM cache 30 phút và recursive resolver còn cache. Giải pháp: trước migration giảm TTL xuống 60s, chờ 1 giờ, rồi đổi IP, rồi tăng TTL. Đồng thời restart service để clear JVM cache.

### Trả lời mẫu khi phỏng vấn

DNS chuyển tên thành IP qua phân cấp: stub resolver → recursive resolver → root → TLD → authoritative. Recursive resolver cache theo TTL. CNAME alias trỏ tới tên khác, phải đi theo chuỗi. Negative cache lưu kết quả "không tồn tại". Đổi IP mà user vẫn vào server cũ vì cache TTL ở nhiều tầng; giải pháp giảm TTL trước migration. Lệnh dig/nslookup/getent kiểm tra.

### Liên hệ phỏng vấn
Interviewer hay hỏi: recursive vs iterative, TTL ảnh hưởng thế nào, vì sao đổi DNS không có hiệu lực ngay, CNAME loop, negative cache. Làm xong bài tập ResolverCache là bạn trả lời được cả bốn câu.`,
  exercises: [
    {
      title: 'Resolver có cache TTL, đi theo CNAME, phát hiện loop',
      prompt: `Hoàn thiện {{DnsResolver}} mô phỏng resolver:
- Constructor nhận {{Clock}} (để test cố định thời gian) và một {{Map<String, List<String>> records}} mapping tên → danh sách record (A record là IP, CNAME là "CNAME:target").
- {{resolve(name)}}: trả về IP (string) sau khi đi theo CNAME chain. Cache theo TTL (giây). Nếu cache còn hiệu lực → trả cache. Nếu tên không tồn tại → ném {{NotFoundException}} và cache negative (TTL negative = 60s).
- Phát hiện CNAME loop (tối đa 10 bước) → ném {{LoopException}}.
- {{invalidate(name)}}: xoá cache của tên.
- Time dùng Clock.fixed để test deterministic.

Cache entry lưu thời điểm hết hạn (epoch millis từ Clock).`,
      starter: `class DnsResolver {
    private final java.time.Clock clock;
    private final Map<String, List<String>> records;
    private final Map<String, CacheEntry> cache = new HashMap<>();
    static class NotFoundException extends RuntimeException { NotFoundException(String n) { super(n); } }
    static class LoopException extends RuntimeException { LoopException(String n) { super(n); } }

    DnsResolver(java.time.Clock clock, Map<String, List<String>> records) {
        this.clock = clock;
        this.records = records;
    }

    String resolve(String name) { throw new UnsupportedOperationException("TODO"); }
    void invalidate(String name) { throw new UnsupportedOperationException("TODO"); }

    private static class CacheEntry {
        final String value;       // IP hoặc "__NXDOMAIN__"
        final long expiresAt;
        CacheEntry(String value, long expiresAt) { this.value = value; this.expiresAt = expiresAt; }
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object e, Object a) { if (!Objects.equals(e, a)) throw new AssertionError("expected " + e + " got " + a); }
    public static void main(String[] args) {
        Map<String, List<String>> rec = new HashMap<>();
        rec.put("api.bank.vn", List.of("CNAME:app.bank.vn"));
        rec.put("app.bank.vn", List.of("CNAME:origin.bank.vn"));
        rec.put("origin.bank.vn", List.of("10.10.5.30"));
        rec.put("db.bank.vn", List.of("10.10.5.40"));
        java.time.Instant t0 = java.time.Instant.parse("2027-01-01T00:00:00Z");
        java.time.Clock clock = java.time.Clock.fixed(t0, java.time.ZoneId.of("UTC"));
        DnsResolver r = new DnsResolver(clock, rec);

        check("resolve CNAME chain", () -> eq("10.10.5.30", r.resolve("api.bank.vn")));
        check("cache hit", () -> {
            // advance clock by making new resolver? Instead test invalidate
            r.invalidate("api.bank.vn");
            eq("10.10.5.30", r.resolve("api.bank.vn"));
        });
        check("direct A", () -> eq("10.10.5.40", r.resolve("db.bank.vn")));
        check("NXDOMAIN throws", () -> {
            try { r.resolve("nope.bank.vn"); } catch (DnsResolver.NotFoundException e) { return; }
            throw new AssertionError("phải ném NotFoundException");
        });
        check("negative cache", () -> {
            // second call within 60s should still throw without re-querying (no exception change)
            try { r.resolve("nope.bank.vn"); } catch (DnsResolver.NotFoundException e) { return; }
            throw new AssertionError("negative cache phải trả NXDOMAIN");
        });
        // loop test
        Map<String, List<String>> loopRec = new HashMap<>();
        loopRec.put("a.x", List.of("CNAME:b.x"));
        loopRec.put("b.x", List.of("CNAME:a.x"));
        DnsResolver rl = new DnsResolver(java.time.Clock.fixed(t0, java.time.ZoneId.of("UTC")), loopRec);
        check("CNAME loop detected", () -> {
            try { rl.resolve("a.x"); } catch (DnsResolver.LoopException e) { return; }
            throw new AssertionError("phải ném LoopException");
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class DnsResolver {
    private final java.time.Clock clock;
    private final Map<String, List<String>> records;
    private final Map<String, CacheEntry> cache = new HashMap<>();
    private static final long TTL = 300_000L;        // 5 min (ms)
    private static final long NEG_TTL = 60_000L;     // negative cache
    private static final int MAX_STEPS = 10;

    DnsResolver(java.time.Clock clock, Map<String, List<String>> records) {
        this.clock = clock;
        this.records = records;
    }

    String resolve(String name) {
        long now = clock.millis();
        CacheEntry ce = cache.get(name);
        if (ce != null && ce.expiresAt > now) {
            if (ce.value.equals("__NXDOMAIN__")) throw new NotFoundException(name);
            return ce.value;
        }
        // resolve chain
        String cur = name;
        Set<String> seen = new HashSet<>();
        int steps = 0;
        while (steps++ < MAX_STEPS) {
            if (!seen.add(cur)) throw new LoopException(cur);
            List<String> recs = records.get(cur);
            if (recs == null || recs.isEmpty()) {
                cache.put(name, new CacheEntry("__NXDOMAIN__", now + NEG_TTL));
                throw new NotFoundException(name);
            }
            String r = recs.get(0);
            if (r.startsWith("CNAME:")) {
                cur = r.substring(6);
            } else {
                // A record IP
                cache.put(name, new CacheEntry(r, now + TTL));
                return r;
            }
        }
        throw new LoopException(name);
    }

    void invalidate(String name) { cache.remove(name); }

    private static class CacheEntry {
        final String value;
        final long expiresAt;
        CacheEntry(String value, long expiresAt) { this.value = value; this.expiresAt = expiresAt; }
    }
    static class NotFoundException extends RuntimeException { NotFoundException(String n) { super(n); } }
    static class LoopException extends RuntimeException { LoopException(String n) { super(n); } }
}`,
      hints: [
        'Cache entry lưu expiresAt = clock.millis() + TTL. Kiểm tra cache trước khi resolve.',
        'Đi theo CNAME: nếu record bắt đầu "CNAME:" thì chuyển sang target; nếu là IP thì trả về. Dùng Set để phát hiện loop.',
        'Negative cache: lưu "__NXDOMAIN__" với TTL 60s, resolve trả NotFoundException.',
      ],
      explain: `Ý chính: resolver cache theo TTL ở clock cố định để test deterministic. Đi theo CNAME chain tối đa 10 bước; dùng Set để phát hiện loop. Negative cache lưu kết quả không tồn tại.

Lỗi hay gặp:
- Dùng System.currentTimeMillis() thay vì Clock: test không deterministic.
- Không cache negative: mỗi lần resolve tên không tồn tại đều query lại authoritative.
- Không giới hạn số bước CNAME: CNAME loop làm resolver treo.
- Cache key theo tên gốc nhưng value là IP cuối: đúng, vì cache kết quả cuối cùng.`,
    },
  ],
  check: [
    {
      q: 'Vì sao sau khi đổi A record, người dùng vẫn vào server cũ?',
      options: ['Vì DNS không hỗ trợ đổi IP', 'Vì cache TTL ở OS, JVM, recursive resolver chưa hết', 'Vì CNAME luôn trỏ IP cũ', 'Vì firewall chặn IP mới'],
      answer: 1,
      explain: 'Cache tồn tại ở nhiều tầng (OS, JVM, recursive resolver) và chỉ hết khi TTL hết. Giải pháp: giảm TTL trước migration.',
    },
    {
      q: 'Negative cache là gì?',
      options: ['Cache lỗi 500', 'Cache kết quả "tên không tồn tại" (NXDOMAIN) theo TTL trong SOA', 'Cache IP private', 'Cache CNAME loop'],
      answer: 1,
      explain: 'Khi query tên không tồn tại, resolver cache NXDOMAIN theo minimum TTL của SOA. Vì thế record mới có thể chưa resolve được ngay.',
    },
    {
      q: 'Lệnh nào kiểm tra DNS qua OS resolver (nsswitch)?',
      options: ['dig', 'nslookup', 'getent hosts', 'ping'],
      answer: 2,
      explain: 'getent hosts dùng nsswitch (có thể qua /etc/hosts, DNS, LDAP). dig/nslookup query trực tiếp DNS server, bỏ qua OS cache.',
    },
  ],
  related: ['osnet-037', 'osnet-016'],
  tags: ['DNS', 'TTL', 'CNAME', 'cache'],
},
{
  id: 'lesson-sysadmin-003',
  track: 'sysadmin',
  order: 3,
  title: 'Quyền Linux: rwx, octal, umask, sudo — user/group/other và quyền thư mục',
  level: 'mid',
  minutes: 30,
  goals: [
    'Đọc và viết quyền file bằng ký hiệu rwx và octal',
    'Hiểu ý nghĩa rwx trên thư mục (x = traverse)',
    'Tính quyền mặc định từ umask và kiểm tra user có quyền không',
  ],
  body: `### Mô hình quyền: user, group, other

Mỗi file/thư mục trong Linux có 3 nhóm quyền:
- **u (user/owner)**: chủ sở hữu.
- **g (group)**: nhóm sở hữu.
- **o (other)**: mọi người khác.

Mỗi nhóm có 3 bit: **r (read=4)**, **w (write=2)**, **x (execute=1)**. Tổng octal = r*4 + w*2 + x*1.

Ví dụ {{-rwxr-xr--}}: owner rwx (7), group r-x (5), other r-- (4) → octal {{755}}.

### Quyền trên file vs thư mục

Trên **file**:
- r: đọc nội dung.
- w: sửa/xoá nội dung.
- x: chạy như chương trình/script.

Trên **thư mục** (directory là file đặc biệt chứa danh sách entry):
- r: liệt kê tên file ({{ls}}).
- w: tạo/xoá/đổi tên file trong thư mục (cần cả x).
- x: **traverse** (đi vào thư mục, truy cập file bên trong). Không có x thì không thể cd vào hay đọc file bên trong dù biết tên.

Đây là điểm hay bị nhầm: thư mục có r nhưng không x → {{ls}} thấy tên file nhưng không stat được; thư mục có x nhưng không r → cd được và truy cập file nếu biết tên, nhưng {{ls}} báo permission denied.

### Special bits: setuid, setgid, sticky

- **setuid (4)**: khi chạy file, process chạy với quyền của owner file (không phải user chạy). Ví dụ {{/usr/bin/passwd}} (owner root, setuid) để user thường đổi mật khẩu root-owned {{/etc/shadow}}.
- **setgid (2)**: trên file → chạy với group của file; trên thư mục → file mới tạo kế thừa group của thư mục (dùng cho shared folder).
- **sticky (1)**: trên thư mục → chỉ owner file (hoặc root) mới xoá/đổi tên file, dù thư mục có w cho group. Ví dụ {{/tmp}} (mode 1777).

Octal 4 chữ số: special bit ở đầu: {{4755}} = setuid + rwxr-xr-x.

### umask: tính quyền mặc định

Khi tạo file/thư mục, OS lấy quyền cơ sở (base) rồi AND với complement của umask:
- File base = 666 (rw-rw-rw-), thư mục base = 777 (rwxrwxrwx).
- Quyền thực = base & ~umask.

Ví dụ umask {{022}}: file = 666 & ~022 = 644 (rw-r--r--), thư mục = 777 & ~022 = 755 (rwxr-xr-x).

umask {{027}}: file = 640, thư mục = 750 (group đọc/traverse, other không có gì). Đây là umask an toàn cho server production.

Lệnh:
~~~bash
umask                # xem umask hiện tại
umask 027            # đặt umask
touch newfile; ls -l # kiểm tra quyền file mới
mkdir newdir; ls -ld # kiểm tra quyền thư mục mới
~~~

### sudo và /etc/sudoers

{{sudo}} chạy lệnh với quyền root (hoặc user khác) theo cấu hình {{/etc/sudoers}} (sửa bằng {{visudo}}). Ví dụ:
~~~text
# user bob chạy được systemctl restart nginx mà không cần password
bob ALL=(ALL) NOPASSWD: /bin/systemctl restart nginx
# group sysadmin chạy được mọi lệnh
%sysadmin ALL=(ALL) ALL
~~~

Best practice: cấp quyền tối thiểu (least privilege), dùng sudo thay vì login root, audit log trong {{/var/log/auth.log}} (Debian/Ubuntu) hoặc {{/var/log/secure}} (RHEL).

### Lệnh quản lý quyền

~~~bash
chmod 755 file            # octal
chmod u+x,g-w,o-r file    # symbolic
chown user:group file     # đổi owner/group
chgrp group file          # đổi group
ls -l /etc/shadow         # kiểm tra setuid/passwd
find / -perm -4000        # tìm file setuid
~~~

### Ví dụ đời thực

Một shared folder {{/data/shared}} cho team dev: tạo group {{dev}}, setgid bit để file mới kế thừa group, sticky để không ai xoá file của người khác:
~~~bash
chgrp dev /data/shared
chmod 2770 /data/shared   # setgid + rwxrws---
chmod +t /data/shared     # sticky → 3770? thực tế 2770 + sticky = 3770
~~~
User tạo file trong folder sẽ có group dev, và chỉ owner mới xoá được file của mình.

### Trả lời mẫu khi phỏng vấn

Quyền Linux có 3 nhóm (user/group/other), mỗi nhóm 3 bit rwx với giá trị 4/2/1. Trên thư mục, x nghĩa là traverse (đi vào), r là list, w là tạo/xoá. Special bits: setuid (chạy với quyền owner), setgid (group kế thừa trên thư mục), sticky (chỉ owner xoá). umask = base AND ~umask: file base 666, thư mục base 777. sudo cấp quyền theo sudoers, least privilege.

### Liên hệ phỏng vấn
Interviewer hay hỏi: ý nghĩa x trên thư mục, vì sao /tmp là 1777, umask 022 cho ra quyền gì, setuid nguy hiểm thế nào. Làm xong bài tập PermCheck là bạn trả lời được cả bốn câu.`,
  exercises: [
    {
      title: 'PermCheck: octal ↔ rwx, umask, kiểm tra quyền',
      prompt: `Hoàn thiện {{Perm}}:
- {{toOctal(rwx)}}: chuyển chuỗi "rwxr-xr--" (9 ký tự) thành octal int (754).
- {{toRwx(octal)}}: chuyển octal int (0..777) thành chuỗi 9 ký tự.
- {{fromUmask(base, umask)}}: base là 666 (file) hoặc 777 (dir), umask 0..777; trả về octal quyền thực = base & ~umask.
- {{can(user, group, other, perm, action)}}: user/group/other là octal của từng nhóm; perm cho biết file thuộc user/group/other của người đang kiểm (0=user,1=group,2=other); action là 'r'/'w'/'x'. Trả về boolean: người đó có quyền action không.
- {{describe(octal)}}: trả về chuỗi "rwxr-xr-- (755)".`,
      starter: `class Perm {
    static int toOctal(String rwx) { throw new UnsupportedOperationException("TODO"); }
    static String toRwx(int octal) { throw new UnsupportedOperationException("TODO"); }
    static int fromUmask(int base, int umask) { throw new UnsupportedOperationException("TODO"); }
    static boolean can(int user, int group, int other, int which, char action) { throw new UnsupportedOperationException("TODO"); }
    static String describe(int octal) { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object e, Object a) { if (!Objects.equals(e, a)) throw new AssertionError("expected " + e + " got " + a); }
    public static void main(String[] args) {
        check("toOctal", () -> {
            eq(755, Perm.toOctal("rwxr-xr-x"));
            eq(644, Perm.toOctal("rw-r--r--"));
            eq(777, Perm.toOctal("rwxrwxrwx"));
            eq(0, Perm.toOctal("---------"));
        });
        check("toRwx", () -> {
            eq("rwxr-xr-x", Perm.toRwx(755));
            eq("rw-r--r--", Perm.toRwx(644));
            eq("rwxrwxrwx", Perm.toRwx(777));
        });
        check("fromUmask file", () -> {
            eq(644, Perm.fromUmask(666, 022));
            eq(640, Perm.fromUmask(666, 027));
            eq(600, Perm.fromUmask(666, 077));
        });
        check("fromUmask dir", () -> {
            eq(755, Perm.fromUmask(777, 022));
            eq(750, Perm.fromUmask(777, 027));
            eq(700, Perm.fromUmask(777, 077));
        });
        check("can read/write/exec", () -> {
            // file 755: user rwx, group r-x, other r-x
            eq(true, Perm.can(7,5,5, 0, 'x'));   // owner exec
            eq(true, Perm.can(7,5,5, 1, 'x'));   // group exec
            eq(false, Perm.can(7,5,5, 1, 'w'));  // group no write
            eq(true, Perm.can(7,5,5, 2, 'r'));   // other read
        });
        check("describe", () -> eq("rwxr-xr-x (755)", Perm.describe(755)));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class Perm {
    static int toOctal(String rwx) {
        int res = 0;
        for (int g = 0; g < 3; g++) {
            int gval = 0;
            String grp = rwx.substring(g*3, g*3+3);
            if (grp.charAt(0) == 'r') gval += 4;
            if (grp.charAt(1) == 'w') gval += 2;
            if (grp.charAt(2) == 'x' || grp.charAt(2) == 's' || grp.charAt(2) == 't') gval += 1;
            res = res * 10 + gval;
        }
        return res;
    }
    static String toRwx(int octal) {
        String s = String.valueOf(octal);
        while (s.length() < 3) s = "0" + s;
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 3; i++) {
            int d = s.charAt(i) - '0';
            sb.append((d & 4) != 0 ? 'r' : '-');
            sb.append((d & 2) != 0 ? 'w' : '-');
            sb.append((d & 1) != 0 ? 'x' : '-');
        }
        return sb.toString();
    }
    static int fromUmask(int base, int umask) {
        int realBase = Integer.parseInt(String.valueOf(base), 8);
        int realRes = realBase & (~umask & 0777);
        return Integer.parseInt(Integer.toOctalString(realRes));
    }
    static boolean can(int user, int group, int other, int which, char action) {
        int val = (which == 0) ? user : (which == 1) ? group : other;
        int bit = (action == 'r') ? 4 : (action == 'w') ? 2 : 1;
        return (val & bit) != 0;
    }
    static String describe(int octal) {
        return toRwx(octal) + " (" + octal + ")";
    }
}

`,
      hints: ['Octal digit = r*4 + w*2 + x*1.'],
      explain: 'Lỗi hay gặp: toOctal trả octal digits, fromUmask dùng Integer.parseInt octal.',
    },
  ],
  check: [
    {
      q: 'Thư mục có quyền r-x (5) nhưng không w. Người dùng có thể làm gì?',
      options: ['cd vào và đọc file nếu biết tên, nhưng không ls được', 'ls được nhưng không cd', 'tạo file mới được', 'không làm được gì'],
      answer: 0,
      explain: 'x = traverse (cd, truy cập file biết tên), r = list (ls). Không w nên không tạo/xoá file. r-x: cd được, ls được, đọc file biết tên được, nhưng không tạo file.',
    },
    {
      q: 'umask 022 với file base 666 cho ra quyền gì?',
      options: ['666', '644', '755', '600'],
      answer: 1,
      explain: '666 & ~022 = 666 & 755 = 644 (rw-r--r--). 755 là thư mục, 600 là umask 077, 666 là không mask.',
    },
    {
      q: 'File /usr/bin/passwd thường có mode gì và vì sao?',
      options: ['644: ai cũng đọc được', '4755: setuid để user thường đổi mật khẩu root', '777: mọi người chạy được', '700: chỉ root'],
      answer: 1,
      explain: 'passwd cần sửa /etc/shadow (chỉ root ghi). setuid bit làm process chạy với quyền root dù user thường gọi. Mode 4755 = setuid + rwxr-xr-x.',
    },
  ],
  related: ['devops-007', 'osnet-028'],
  tags: ['Linux', 'permission', 'umask', 'sudo'],
},
{
  id: 'lesson-sysadmin-004',
  track: 'sysadmin',
  order: 4,
  title: 'Backup full/incremental/differential và retention GFS',
  level: 'mid',
  minutes: 30,
  goals: [
    'Phân biệt full, incremental, differential và biết chuỗi khôi phục của từng loại',
    'Tính dung lượng lưu và thời gian restore theo một bộ số liệu cụ thể',
    'Áp được chính sách retention GFS (7 daily, 4 weekly, 12 monthly) trên danh sách ngày backup',
  ],
  body: `### Backup là gì và vì sao cần chiến lược

**Backup** (sao lưu) là bản sao dữ liệu được cất ở nơi khác để khôi phục khi dữ liệu gốc bị mất, hỏng hoặc bị mã hoá. Một chiến lược backup có bốn phần: **lịch** (backup khi nào), **loại** (full/incremental/differential), **retention** (giữ bản nào, bao lâu) và **kiểm thử restore** (restore thử có chạy được không). Thiếu phần thứ tư thì "backup" chỉ là hy vọng: rất nhiều sự cố đau nhất không phải vì không có bản sao, mà vì bản sao **không restore được** khi cần.

Backup **không thay thế** RAID (RAID chỉ chống hỏng ổ, xem bài RAID) và **không thay thế** replication (replication sao chép ngay cả lệnh xoá nhầm hay mã hoá ransomware sang bản replica). Quy tắc kinh điển **3-2-1**: giữ ít nhất **3 bản** (1 bản gốc + 2 bản backup), trên **2 loại media/kho khác nhau** (ví dụ NAS tại chỗ + object storage) và **1 bản ở ngoài site** hoặc offline/immutable để chống ransomware.

### Ba loại backup và chuỗi khôi phục

- **Full backup** (toàn phần): sao chép **toàn bộ** dữ liệu. Bản full đứng một mình, restore chỉ cần nó. Nhược điểm: tốn dung lượng và thời gian sao chép nhất.
- **Incremental backup** (tăng dần): chỉ sao chép phần **thay đổi kể từ lần backup gần nhất** (dù lần đó là full hay incremental). Bản incremental nhỏ và nhanh, nhưng mỗi bản chỉ là "mảnh vá" nối tiếp bản trước. **Restore chain** (chuỗi khôi phục) = bản full gần nhất + **tất cả** incremental sau nó theo đúng thứ tự thời gian. Thiếu hoặc hỏng một mảnh giữa chuỗi thì không thể khôi phục các trạng thái sau mảnh đó.
- **Differential backup** (khác biệt): chỉ sao chép phần **thay đổi kể từ bản FULL gần nhất**. Bản differential to dần qua các ngày trong tuần, nhưng restore chỉ cần **full gần nhất + differential mới nhất** (2 bước).

~~~flow
title: Chuỗi restore của incremental và differential
dir: TB
full[Bản FULL gần nhất] -> inc1[INC T2]
inc1 -> inc2[INC T3]
inc2 -> inc3[INC T4]
inc3 -> now[Trạng thái thứ Tư]
full -> diff[DIFF mới nhất thứ Tư]
diff -> now
~~~

Ví dụ Chủ nhật full, thứ Hai đến thứ Tư có backup, sự cố tối thứ Tư:
- Incremental: restore full Chủ nhật → inc thứ Hai → inc thứ Ba → inc thứ Tư (4 bước).
- Differential: restore full Chủ nhật → diff thứ Tư (2 bước), bỏ qua diff thứ Hai/thứ Ba vì bản thứ Tư đã chứa mọi thay đổi cộng dồn từ full.

### Dung lượng và thời gian restore: một ví dụ có số

Giả sử dữ liệu **500 GB**, mỗi ngày phát sinh **20 GB** thay đổi, backup lúc 22:00, full vào Chủ nhật. Tốc độ ghi phục hồi giả định **100 MB/s** (500 GB ≈ 512.000 MB → khoảng 85 phút cho một lần copy đầy đủ).

| Chiến lược trong 1 tuần | Dung lượng/tuần | Cần restore gì | Ghi chú |
|---|---|---|---|
| Full hằng ngày | 7 × 500 = 3.500 GB | 1 bản full | Restore đơn giản nhưng backup chậm và tốn kho |
| Full CN + incremental T2–T7 | 500 + 6 × 20 = 620 GB | Full + tối đa 6 inc | Tiết kiệm nhất, nhưng chuỗi dài và dễ đứt |
| Full CN + differential T2–T7 | 500 + (20+40+60+80+100+120) = 920 GB | Full + diff mới nhất | Cân bằng: ít bước restore, kho tốn hơn incremental |

Đọc bảng theo hai câu hỏi: **backup mất bao lâu mỗi đêm** (incremental 20 GB nhanh nhất, differential thứ Bảy phải ghi 120 GB) và **restore mất bao lâu** (incremental phải đọc 7 mảnh, differential chỉ 2 mảnh, full chỉ 1 mảnh nhưng file lớn).

### Retention GFS (Grandfather-Father-Son)

**Retention** là chính sách quyết định giữ bản backup nào và xoá bản nào. Nếu giữ tất cả thì kho đầy; nếu chỉ giữ bản mới nhất thì không thể quay lại tháng trước khi phát hiện dữ liệu bị hỏng âm thầm. **GFS (Grandfather-Father-Son)** giữ ba tầng:

- **Son (daily)**: 7 bản gần nhất — phủ 1 tuần gần đây để xử lý sự cố thường ngày.
- **Father (weekly)**: 4 bản của 4 ngày Chủ nhật gần nhất — phủ khoảng 1 tháng.
- **Grandfather (monthly)**: 12 bản của 12 ngày mùng 1 gần nhất — phủ 1 năm.

Một bản có thể thuộc nhiều tầng: Chủ nhật ngày mùng 1 vừa là weekly vừa là monthly nhưng chỉ lưu **một** bản. Vì vậy tổng số bản giữ ít hơn 7 + 4 + 12 = 23. Ví dụ lịch backup hằng ngày cả tháng 1/2025 (ngày 1/1 là thứ Tư): daily giữ 25–31/1 (7 bản), weekly giữ các Chủ nhật 5, 12, 19, 26/1, monthly giữ 1/1. Hợp lại còn **11 bản** (26/1 vừa daily vừa weekly).

### Pitfall thật khi dùng GFS với incremental

Bản incremental phụ thuộc bản full và các incremental trước nó. Nếu retention xoá bản full Chủ nhật cũ trong khi vẫn giữ vài bản incremental của chuỗi đó thì các bản incremental còn lại **vô dụng** vì mất gốc. Có hai cách xử lý đúng:
- Retention theo **chuỗi** (unit): giữ đủ full + inc liên quan như một gói.
- Dùng công cụ backup **deduplication** kiểu "forever incremental" như restic/borg: mỗi snapshot là một điểm khôi phục hoàn chỉnh về mặt logic, dữ liệu trùng được chia chunk và chỉ lưu một lần; {{restic forget --prune}} xoá snapshot cũ rồi dọn các chunk không còn ai tham chiếu.

~~~bash
# rsync kiểu hardlink: mỗi thư mục ngày là ảnh chụp đầy đủ, file không đổi chỉ là hardlink
rsync -a --delete --link-dest=/backup/2025-01-06 /data/ /backup/2025-01-07/

# restic: lần đầu full, các lần sau chỉ lưu chunk mới (dedup); xem danh sách snapshot
restic backup /data
restic snapshots

# áp retention GFS rồi dọn dữ liệu không còn snapshot nào tham chiếu
restic forget --keep-daily 7 --keep-weekly 4 --keep-monthly 12 --prune

# Windows Server Backup: liệt kê các bản backup đã có trên máy
wbadmin get versions
~~~

Lưu ý với database: copy file đang mở có thể tạo bản backup **không nhất quán** (thiếu giao dịch đang dở). Với PostgreSQL dùng {{pg_basebackup}} kèm lưu trữ WAL để có **PITR** (Point-In-Time Recovery, khôi phục tới một giây bất kỳ); MySQL dùng xtrabackup hoặc dump có nhất quán; SQL Server dùng backup database + backup transaction log.

### Ví dụ đời thực

Công ty ABC (hư cấu) chạy PostgreSQL 500 GB, hằng đêm backup incremental lúc 22:00 và full Chủ nhật. Thứ Năm bị lỗi dữ liệu, họ restore full Chủ nhật + inc thứ Hai + thứ Ba thì phát hiện file inc thứ Ba bị cắt cụt do đĩa backup đầy giữa chừng. Vì chuỗi incremental đứt, họ chỉ khôi phục được tới hết thứ Hai, mất thêm dữ liệu thứ Ba và thứ Tư; tổng thời gian restore 9 giờ vì phải chạy lại nhiều lần. Sau sự cố họ chuyển sang restic snapshot hằng đêm (mỗi snapshot là một điểm restore hoàn chỉnh, có kiểm tra checksum), retention GFS 7/4/12, giám sát dung lượng kho và **restore thử hằng tuần** vào máy riêng: lần đo gần nhất restore 500 GB cả kiểm tra mất 1 giờ 20 phút, nằm trong RTO 2 giờ.

### Trả lời mẫu khi phỏng vấn

Em chọn chiến lược backup dựa trên RPO/RTO của nghiệp vụ. Full sao chép toàn bộ, đứng độc lập, restore nhanh nhưng tốn dung lượng. Incremental chỉ chép thay đổi so với lần gần nhất nên nhỏ nhất, nhưng restore phải đi cả chuỗi full cộng mọi incremental theo thứ tự, và một mảnh hỏng là đứt chuỗi. Differential chép thay đổi so với full gần nhất, lớn dần trong tuần nhưng chỉ cần full cộng bản differential mới nhất để restore. Về retention, em dùng GFS giữ 7 bản daily, 4 weekly và 12 monthly, một bản được tính một lần nếu trùng tầng. Em luôn kiểm tra rằng retention không xoá mất bản gốc của chuỗi incremental, có bản ngoài site hoặc immutable để chống ransomware, và quan trọng nhất là restore thử định kỳ để đo thời gian thực tế so với RTO.

### Liên hệ phỏng vấn

Interviewer hay hỏi tiếp: vì sao incremental restore lâu và rủi ro hơn differential, GFS xử lý ngày trùng tầng thế nào, vì sao không thể xoá bản full của chuỗi incremental, và câu hỏi tình huống "backup chạy thành công mỗi đêm nhưng sự cố vẫn mất dữ liệu — kiểm tra gì trước?". Làm xong 2 bài tập dưới đây (RestorePlanner và GfsRetention) là bạn trả lời được cả bốn.

> Senior tip: Backup chỉ đáng tin khi đã restore thử. Hãy ghi vào runbook thời gian restore đo được cho từng mức dữ liệu, bật cảnh báo khi kho backup đầy hoặc job chạy quá cửa sổ, và giữ ít nhất một bản offline/immutable: ransomware thường tìm và mã hoá cả NAS backup đang mount sẵn.`,
  refs: [
    { type: 'doc', title: 'restic — Removing backup snapshots (retention policies)', url: 'https://restic.readthedocs.io/en/stable/060_forget.html' },
    { type: 'doc', title: 'PostgreSQL — Continuous Archiving and Point-in-Time Recovery', url: 'https://www.postgresql.org/docs/current/continuous-archiving.html' },
    { type: 'doc', title: 'Microsoft Learn — wbadmin command', url: 'https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/wbadmin' },
  ],
  exercises: [
    {
      title: 'RestorePlanner: chọn chuỗi backup cần restore',
      prompt: `Cho danh sách bản backup của một hệ thống, mỗi bản là {{Backup(id, type, date)}} với {{type}} là {{FULL}}, {{INC}} hoặc {{DIFF}}, và thời điểm sự cố {{incident}}. Hãy trả về **danh sách id theo đúng thứ tự cần restore** để khôi phục trạng thái tại thời điểm sự cố.

Quy tắc:
1. Chọn bản FULL có ngày mới nhất **không muộn hơn** {{incident}}. Không có bản FULL nào như vậy thì trả về danh sách rỗng.
2. Bỏ qua mọi bản có ngày sau {{incident}}.
3. Trong các bản sau bản FULL vừa chọn và không muộn hơn {{incident}}: nếu có ít nhất một DIFF thì chỉ cần **DIFF mới nhất**, trả về {{[fullId, diffId]}}. Nếu không có DIFF thì lấy **tất cả** INC, sắp xếp theo ngày tăng dần, trả về {{[fullId, inc1, inc2, ...]}}.

Mỗi test không có hai bản backup trùng ngày.`,
      starter: `import java.time.LocalDate;
import java.util.*;

class Backup {
    String id;
    String type;
    LocalDate date;
    Backup(String id, String type, LocalDate date) {
        this.id = id;
        this.type = type;
        this.date = date;
    }
}

class RestorePlanner {
    static List<String> plan(List<Backup> backups, LocalDate incident) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.time.LocalDate;
import java.util.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    static Backup b(String id, String type, int y, int m, int d) {
        return new Backup(id, type, LocalDate.of(y, m, d));
    }
    public static void main(String[] args) {
        List<Backup> chain = Arrays.asList(
            b("F1", "FULL", 2025, 1, 5),
            b("I1", "INC", 2025, 1, 6),
            b("I2", "INC", 2025, 1, 7),
            b("I3", "INC", 2025, 1, 8)
        );
        List<String> r1 = RestorePlanner.plan(chain, LocalDate.of(2025, 1, 8));
        check("full + all incs in order", r1.equals(Arrays.asList("F1", "I1", "I2", "I3")), "got " + r1);

        List<String> r2 = RestorePlanner.plan(chain, LocalDate.of(2025, 1, 7));
        check("ignore backups after incident", r2.equals(Arrays.asList("F1", "I1", "I2")), "got " + r2);

        List<Backup> withDiff = Arrays.asList(
            b("F2", "FULL", 2025, 2, 2),
            b("D1", "DIFF", 2025, 2, 3),
            b("D2", "DIFF", 2025, 2, 4),
            b("I9", "INC", 2025, 2, 5),
            b("F3", "FULL", 2025, 2, 6)
        );
        List<String> r3 = RestorePlanner.plan(withDiff, LocalDate.of(2025, 2, 5));
        check("latest diff replaces incs", r3.equals(Arrays.asList("F2", "D2")), "got " + r3);

        List<String> r4 = RestorePlanner.plan(withDiff, LocalDate.of(2025, 2, 6));
        check("newest full <= incident is used", r4.equals(Arrays.asList("F3")), "got " + r4);

        List<String> r5 = RestorePlanner.plan(chain, LocalDate.of(2025, 1, 4));
        check("no full before incident returns empty", r5.isEmpty(), "got " + r5);

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.time.LocalDate;
import java.util.*;

class Backup {
    String id;
    String type;
    LocalDate date;
    Backup(String id, String type, LocalDate date) {
        this.id = id;
        this.type = type;
        this.date = date;
    }
}

class RestorePlanner {
    static List<String> plan(List<Backup> backups, LocalDate incident) {
        // 1. Full mới nhất không muộn hơn thời điểm sự cố
        Backup full = null;
        for (Backup x : backups) {
            if (!x.type.equals("FULL") || x.date.isAfter(incident)) continue;
            if (full == null || x.date.isAfter(full.date)) full = x;
        }
        List<String> result = new ArrayList<>();
        if (full == null) return result;
        result.add(full.id);

        // 2. Nếu có DIFF sau full (và trước sự cố) thì chỉ thêm DIFF mới nhất
        Backup latestDiff = null;
        for (Backup x : backups) {
            if (!x.type.equals("DIFF") || !x.date.isAfter(full.date) || x.date.isAfter(incident)) continue;
            if (latestDiff == null || x.date.isAfter(latestDiff.date)) latestDiff = x;
        }
        if (latestDiff != null) {
            result.add(latestDiff.id);
            return result;
        }

        // 3. Không có DIFF: thêm mọi INC sau full theo thứ tự ngày tăng dần
        List<Backup> incs = new ArrayList<>();
        for (Backup x : backups) {
            if (x.type.equals("INC") && x.date.isAfter(full.date) && !x.date.isAfter(incident)) incs.add(x);
        }
        incs.sort(Comparator.comparing(x -> x.date));
        for (Backup x : incs) result.add(x.id);
        return result;
    }
}`,
      hints: [
        'Tìm bản FULL mới nhất thỏa {{!date.isAfter(incident)}} trước; nếu null thì trả về danh sách rỗng.',
        'Chỉ xét các bản có ngày **sau** ngày full và **không sau** ngày sự cố; nếu có DIFF thì lấy DIFF mới nhất và dừng.',
        'Không có DIFF thì lọc INC, sort theo {{date}} tăng dần rồi nối vào sau full.',
      ],
      explain: `Điểm dễ sai nhất là quên lọc theo {{incident}}: bản backup ngày mai không được dùng để khôi phục hôm nay. Lỗi thứ hai là chọn FULL cũ nhất hoặc lấy phần tử cuối danh sách mà không kiểm tra loại/ngày.

Với differential, bản diff ngày thứ Tư **đã chứa** mọi thay đổi từ full tới thứ Tư, nên chỉ cần full + diff mới nhất; cộng thêm diff cũ hay inc xen vào là sai (và trong thực tế trình restore sẽ báo lỗi hoặc ghi đè lẫn nhau). Với incremental thì ngược lại: mọi inc sau full phải có đủ và đúng thứ tự, thiếu một bản là không áp được các bản sau. Đó là lý do code phải sort INC theo ngày thay vì tin vào thứ tự trong danh sách đầu vào.`,
    },
    {
      title: 'GfsRetention: áp chính sách 7 daily / 4 weekly / 12 monthly',
      prompt: `Cho danh sách ngày backup {{dates}} (không trùng ngày, có thể chưa sắp xếp), hãy trả về **danh sách ngày được giữ lại** theo chính sách GFS rút gọn:
- **Daily (son)**: giữ 7 bản của 7 ngày mới nhất trong danh sách.
- **Weekly (father)**: giữ 4 bản rơi vào Chủ nhật gần nhất (duyệt từ ngày mới nhất lùi về, tối đa 4 ngày Chủ nhật).
- **Monthly (grandfather)**: giữ 12 bản rơi vào ngày mùng 1 gần nhất (tối đa 12).

Kết quả là **hợp** của ba nhóm trên, mỗi ngày chỉ xuất hiện một lần, sắp xếp tăng dần. Một ngày Chủ nhật đúng mùng 1 vừa là weekly vừa monthly nhưng chỉ tính một lần.`,
      starter: `import java.time.LocalDate;
import java.util.*;

class GfsRetention {
    static List<LocalDate> kept(List<LocalDate> dates) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.time.LocalDate;
import java.util.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    static List<LocalDate> days(LocalDate start, int count) {
        List<LocalDate> out = new ArrayList<>();
        for (int i = 0; i < count; i++) out.add(start.plusDays(i));
        return out;
    }
    public static void main(String[] args) {
        List<LocalDate> jan = days(LocalDate.of(2025, 1, 1), 31);
        List<LocalDate> expectedJan = Arrays.asList(
            LocalDate.of(2025, 1, 1), LocalDate.of(2025, 1, 5), LocalDate.of(2025, 1, 12),
            LocalDate.of(2025, 1, 19), LocalDate.of(2025, 1, 25), LocalDate.of(2025, 1, 26),
            LocalDate.of(2025, 1, 27), LocalDate.of(2025, 1, 28), LocalDate.of(2025, 1, 29),
            LocalDate.of(2025, 1, 30), LocalDate.of(2025, 1, 31)
        );
        List<LocalDate> k1 = GfsRetention.kept(jan);
        check("January 2025 keeps exact union", k1.equals(expectedJan), "got " + k1);

        List<LocalDate> year = days(LocalDate.of(2024, 1, 1), 366);
        List<LocalDate> k2 = GfsRetention.kept(year);
        check("full year 2024 keeps 22 dates", k2.size() == 22, "size " + k2.size() + " " + k2);

        List<LocalDate> small = days(LocalDate.of(2025, 1, 6), 3);
        List<LocalDate> k3 = GfsRetention.kept(small);
        check("small list keeps all sorted", k3.equals(small), "got " + k3);

        List<LocalDate> unsorted = Arrays.asList(
            LocalDate.of(2025, 1, 31), LocalDate.of(2025, 1, 1), LocalDate.of(2025, 1, 5)
        );
        List<LocalDate> k4 = GfsRetention.kept(unsorted);
        check("unsorted input is handled", k4.equals(Arrays.asList(
            LocalDate.of(2025, 1, 1), LocalDate.of(2025, 1, 5), LocalDate.of(2025, 1, 31)
        )), "got " + k4);

        List<LocalDate> twelve = days(LocalDate.of(2025, 2, 3), 12); // 3/2..14/2, có Chủ nhật 9/2
        List<LocalDate> k5 = GfsRetention.kept(twelve);
        check("daily capped at last 7", k5.equals(days(LocalDate.of(2025, 2, 8), 7)), "got " + k5);

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.*;

class GfsRetention {
    static List<LocalDate> kept(List<LocalDate> dates) {
        List<LocalDate> sorted = new ArrayList<>(dates);
        Collections.sort(sorted);
        Set<LocalDate> keep = new TreeSet<>();
        int n = sorted.size();

        // Daily: 7 ngày mới nhất
        for (int i = Math.max(0, n - 7); i < n; i++) keep.add(sorted.get(i));

        // Weekly: 4 Chủ nhật gần nhất
        int weekly = 0;
        for (int i = n - 1; i >= 0 && weekly < 4; i--) {
            if (sorted.get(i).getDayOfWeek() == DayOfWeek.SUNDAY) {
                keep.add(sorted.get(i));
                weekly++;
            }
        }

        // Monthly: 12 ngày mùng 1 gần nhất
        int monthly = 0;
        for (int i = n - 1; i >= 0 && monthly < 12; i--) {
            if (sorted.get(i).getDayOfMonth() == 1) {
                keep.add(sorted.get(i));
                monthly++;
            }
        }
        return new ArrayList<>(keep);
    }
}`,
      hints: [
        'Sao chép và sort danh sách đầu vào trước; dùng {{TreeSet}} vừa khử trùng vừa giữ thứ tự tăng dần.',
        'Daily lấy 7 phần tử cuối; weekly/monthly duyệt từ cuối lên, đếm đủ 4/12 bản thỏa điều kiện thì dừng.',
        'Chủ nhật là {{DayOfWeek.SUNDAY}}; ngày mùng 1 là {{getDayOfMonth() == 1}}.',
      ],
      explain: `GFS là phép **hợp** ba tập, nên dùng Set để một bản trùng tầng (ví dụ Chủ nhật ngày mùng 1) không bị đếm hai lần. Với tháng 1/2025 (1/1 là thứ Tư), daily giữ 25–31/1, weekly giữ 5, 12, 19, 26/1, monthly giữ 1/1; 26/1 nằm ở cả daily và weekly nên kết quả có 11 bản chứ không phải 12. Với cả năm 2024, daily 7 bản cuối tháng 12, weekly thêm 3 Chủ nhật (8, 15, 22/12 vì 29/12 đã có trong daily), monthly thêm 12 ngày mùng 1 → 22 bản.

Lỗi hay gặp: lấy 7 ngày đầu danh sách thay vì 7 ngày mới nhất, quên sort đầu vào, hoặc đếm trùng nên trả về hơn 23. Trong thực tế retention còn phải tôn trọng ràng buộc chuỗi incremental (bài này giả định mỗi ngày là một điểm backup độc lập như restic snapshot).`,
    },
  ],
  check: [
    {
      q: 'Bản backup incremental muốn restore tới thời điểm sự cố cần những gì?',
      options: [
        'Chỉ bản incremental mới nhất',
        'Bản full gần nhất cộng tất cả incremental sau full theo thứ tự',
        'Bản full cộng bản differential mới nhất',
        'Chỉ bản full gần nhất',
      ],
      answer: 1,
      explain: 'Incremental chỉ chứa thay đổi so với lần trước nên phụ thuộc cả chuỗi từ full. Differential mới chỉ cần full + diff mới nhất (đáp án 2 sai cho incremental).',
    },
    {
      q: 'Khác biệt cốt lõi giữa differential và incremental là gì?',
      options: [
        'Incremental không cần bản full',
        'Differential nén tốt hơn nên lúc nào cũng nhỏ hơn',
        'Differential chỉ chứa thay đổi kể từ bản full gần nhất, nên lớn dần trong tuần nhưng restore chỉ 2 bước',
        'Differential không thể chạy tự động',
      ],
      answer: 2,
      explain: 'Differential luôn đo từ bản FULL gần nhất nên cộng dồn và to dần; restore cần full + diff mới nhất. Incremental đo từ lần backup ngay trước nên nhỏ hơn nhưng chuỗi restore dài.',
    },
    {
      q: 'Chính sách GFS giữ 7 bản daily, 4 weekly (Chủ nhật), 12 monthly (mùng 1). Một bản backup vào Chủ nhật ngày mùng 1 được tính thế nào?',
      options: [
        'Chỉ tính một lần vì ba tập được lấy hợp',
        'Tính ba lần, chiếm ba slot retention',
        'Không được giữ vì trùng tầng',
        'Bị xoá để nhường chỗ cho bản khác',
      ],
      answer: 0,
      explain: 'GFS là hợp các tập ngày cần giữ, mỗi ngày chỉ lưu một bản. Vì vậy tổng bản giữ thường ít hơn 23.',
    },
    {
      q: 'Backup chạy thành công mỗi đêm nhưng khi sự cố vẫn không khôi phục được. Việc nào quan trọng nhất để phòng điều này?',
      options: [
        'Tăng tần suất backup lên mỗi giờ',
        'Mua thêm dung lượng ổ cứng',
        'Đổi từ incremental sang full hằng ngày',
        'Restore thử định kỳ vào môi trường riêng và kiểm tra dữ liệu, thời gian restore',
      ],
      answer: 3,
      explain: 'Backup chỉ có giá trị khi restore được. Restore drill định kỳ phát hiện file hỏng, thiếu bản gốc chuỗi incremental, sai cấu hình hoặc thời gian restore vượt RTO. Các đáp án kia có thể hữu ích nhưng không chứng minh restore được.',
    },
  ],
  related: ['devops-131', 'sysadmin-003'],
  tags: ['backup', 'GFS', 'retention', 'restore', 'restic'],
},
{
  id: 'lesson-sysadmin-005',
  track: 'sysadmin',
  order: 5,
  title: 'RAID: dung lượng, khả năng chịu lỗi, write penalty và rebuild',
  level: 'mid',
  minutes: 30,
  goals: [
    'Tính dung lượng dùng được và số ổ được phép hỏng của RAID 0/1/5/6/10',
    'Giải thích parity, write penalty và vì sao ghi ngẫu nhiên chậm hơn đọc',
    'Xác định mảng RAID 10 còn sống hay không khi biết chính xác các ổ đã hỏng',
  ],
  body: `### RAID là gì

**RAID** (Redundant Array of Independent Disks, có nơi đọc là mảng đĩa dự phòng) gộp nhiều ổ đĩa vật lý thành một **volume logic** để **tăng tốc** (đọc/ghi song song nhiều ổ) và/hoặc **chịu lỗi** (vẫn chạy khi một số ổ hỏng). Với hệ điều hành, mảng RAID trông như một ổ lớn.

Điều phải nhớ trước tiên: **RAID không phải backup**. RAID bảo vệ khỏi **hỏng phần cứng ổ đĩa**, không bảo vệ khỏi xoá nhầm, lệnh {{DROP TABLE}}, ransomware, hỏng controller, mất cả server hay cháy phòng máy — vì mọi thay đổi xấu cũng được ghi (và nhân bản) lên mảng ngay lập tức.

### Các khái niệm nền: striping, mirroring, parity

- **Striping** (chia dải): chia dữ liệu thành từng khối (chunk/stripe) rải đều trên nhiều ổ. Nhiều ổ cùng đọc/ghi → throughput cao hơn một ổ. Nhưng mất một ổ là mất phần dữ liệu on đó → cả mảng chết (nếu không có dự phòng).
- **Mirroring** (nhân bản): ghi cùng dữ liệu xuống 2 ổ (một cặp). Mất một ổ vẫn còn bản kia. Tốn gấp đôi dung lượng và ghi phải ghi 2 nơi.
- **Parity** (chẵn lẻ): thay vì nhân bản toàn bộ, lưu thêm thông tin **parity** để tính lại dữ liệu khi một ổ hỏng. Ví dụ với phép XOR: dữ liệu khối A = {{1010}}, khối B = {{1100}}; parity P = A XOR B = {{0110}}. Nếu mất B, ta tính lại B = A XOR P = {{1010 XOR 0110}} = {{1100}}. Chỉ tốn dung lượng của một khối parity cho cả một dải nhiều khối dữ liệu.

~~~flow
title: Ghi xuống RAID 5 với parity phân tán
dir: TB
app[Ứng dụng ghi 1 khối] -> ctrl[RAID controller]
ctrl -> calc[Tính parity XOR]
calc -> d1[Ổ 1: A]
calc -> d2[Ổ 2: B]
calc -> d3[Ổ 3: parity P]
~~~

### Các cấp RAID phổ biến

| Cấp | Cơ chế | Dung lượng dùng được | Chịu lỗi | Ghi ngẫu nhiên |
|---|---|---|---|---|
| RAID 0 | Stripe, không dự phòng | n × S | 0 ổ | Nhanh (write penalty 1) |
| RAID 1 | Mirror 2 ổ | 1 × S (S là dung lượng 1 ổ) | 1 ổ | Ghi 2 nơi (penalty 2) |
| RAID 5 | Stripe + 1 parity phân tán | (n - 1) × S | 1 ổ | Đọc-sửa-ghi (penalty 4) |
| RAID 6 | Stripe + 2 parity độc lập | (n - 2) × S | 2 ổ | Penalty 6 |
| RAID 10 | Stripe trên các cặp mirror | (n / 2) × S | mất 1 ổ mỗi cặp mirror | Penalty 2 |

Trong đó **n** là số ổ và **S** là dung lượng một ổ. Cấu hình tối thiểu: RAID 0 cần 2 ổ, RAID 1 cần 2 ổ, RAID 5 cần 3 ổ, RAID 6 cần 4 ổ, RAID 10 cần 4 ổ và **số ổ chẵn**. RAID 5 dùng một khối parity cho mỗi dải (stripe) nhưng **phân tán** parity lên các ổ khác nhau để tránh một ổ parity thành điểm nghẽn; RAID 6 dùng hai parity khác nhau (thường gọi P và Q) nên chịu được 2 ổ hỏng cùng lúc.

Với 4 ổ 4 TB: RAID 0 = 16 TB, RAID 1 (2 cặp mirror) = 8 TB, RAID 5 = 12 TB, RAID 6 = 8 TB, RAID 10 = 8 TB.

### Write penalty: vì sao ghi ngẫu nhiên chậm

**Write penalty** là số lần đọc/ghi vật lý cần để hoàn thành một lần ghi logic. Khi ghi ngẫu nhiên một khối nhỏ vào RAID 5 mà chưa biết parity mới, controller phải **đọc** khối cũ (R), **đọc** parity cũ (R), tính parity mới, rồi **ghi** khối mới (W) và **ghi** parity mới (W): 2 đọc + 2 ghi = **4 I/O** (gọi là read-modify-write). RAID 6 phải đọc khối dữ liệu cũ và 2 parity cũ, rồi ghi khối mới và 2 parity mới → **6 I/O**. RAID 10 chỉ cần ghi xuống 2 ổ của cặp mirror → **2 I/O**. RAID 0 là 1.

Ví dụ dung lượng IOPS: 4 ổ HDD 7200 vòng mỗi ổ khoảng 100 IOPS ngẫu nhiên → tổng phía sau (backend) 400 IOPS. Ứng dụng ghi ngẫu nhiên nhiều (OLTP database):
- RAID 5 (4 ổ): 400 / 4 = khoảng **100 IOPS ghi hiệu dụng**.
- RAID 10 (4 ổ): 400 / 2 = khoảng **200 IOPS ghi hiệu dụng** (nhưng chỉ có 2 ổ dung lượng).

Đọc ngẫu nhiên trên RAID 5 khi mảng bình thường chỉ đọc 1 ổ nên nhanh như RAID 0. Sequential write (ghi tuần tự khối lớn như log, sao lưu) gộp được cả dải nên penalty không tính từng khối nhỏ; penalty chủ yếu đánh vào ghi ngẫu nhiên nhỏ.

### Rebuild và rủi ro mất dữ liệu kép

Khi một ổ hỏng, mảng chuyển sang trạng thái **degraded** (giảm cấp): vẫn phục vụ nhờ dữ liệu/parity còn lại nhưng chậm và không còn dự phòng. Thay ổ mới, controller **rebuild** — đọc toàn bộ các ổ còn lại để tính lại dữ liệu cho ổ mới. Với RAID 5 4 ổ 4 TB, phải đọc cả 3 ổ còn lại (12 TB) để dựng lại 1 ổ; nếu mỗi ổ đọc ở 100 MB/s và 3 ổ đọc song song (~300 MB/s) thì đọc 12 TB mất khoảng 11 giờ, trong khi ổ mới nhận 4 TB ở 100 MB/s cũng mất khoảng 11 giờ, nên hai khâu gần bằng nhau. Thực tế có thể 18–30 giờ vì mảng vẫn phục vụ tải và controller kiểm tra.

Rủi ro thứ hai là trong lúc rebuild có thể gặp lỗi đọc trên một ổ cũ khác. Ví dụ nhà sản xuất ghi thông số **URE** (Unrecoverable Read Error) khoảng 1 bit lỗi trên 10^14 bit đọc. Ví dụ với một ổ 3 TB: đọc 3 TB = khoảng 2,4 × 10^13 bit, xác suất gặp lỗi đọc không cứu được xấp xỉ 24% (với ổ spec 10^15 bit thì khoảng 2,4%). Con số này là minh hoạ theo spec, thực tế phụ thuộc ổ và số năm sử dụng — nhưng nó giải thích vì sao **RAID 5 với ổ lớn 8–16 TB bị xem là rủi ro** trong khi rebuild mất vài ngày: nếu hỏng thêm một ổ nữa trong lúc đó, mảng RAID 5 mất toàn bộ dữ liệu. Vì vậy nhiều nơi chọn RAID 6 cho ổ lớn, có **hot spare** (ổ dự phòng nóng lắp sẵn để tự rebuild), hoặc RAID 10 cho database.

### RAID 10: sống hay chết phụ thuộc ổ nào hỏng

RAID 10 (còn viết 1+0) tạo các cặp mirror rồi stripe dữ liệu qua các cặp đó. Với 4 ổ 0, 1, 2, 3: cặp mirror thứ nhất là (0, 1), cặp thứ hai là (2, 3). Có thể chịu tối đa 1 ổ mỗi cặp:

- Hỏng ổ 0 và ổ 2 → mỗi cặp còn một ổ → mảng **degraded nhưng vẫn sống**.
- Hỏng ổ 0 và ổ 1 → cả cặp mirror (0, 1) mất → **mất dữ liệu** dù mới hỏng 2 ổ.
- Với 6 ổ có 3 cặp; nguy cơ mất dữ liệu tăng khi số cặp nhiều vì xác suất 2 ổ hỏng rơi vào cùng một cặp.

Kết luận: RAID 10 đảm bảo chịu được 1 ổ hỏng bất kỳ; khả năng chịu nhiều ổ hỏng phụ thuộc **vị trí** các ổ hỏng. RAID 6 ngược lại: chịu được **bất kỳ** 2 ổ hỏng nào, nhưng write penalty cao hơn.

### RAID mềm và lệnh kiểm tra thực tế

RAID có thể là **hardware RAID** (card RAID controller có pin/ảnh cache bảo vệ dữ liệu khi mất điện — đừng bật write-back cache nếu pin hỏng) hoặc **software RAID** như Linux {{mdadm}} và Windows **Storage Spaces**. Windows Server 2019/2022/2025 dùng Storage Spaces với các kiểu mirror/parity và {{Get-StoragePool}}, {{Get-VirtualDisk}} để xem; Storage Spaces cũng có cơ chế rebuild tương tự.

~~~bash
# Tạo RAID 10 trên Linux từ 4 phân vùng (hoặc 4 ổ)
mdadm --create /dev/md0 --level=10 --raid-devices=4 /dev/sdb1 /dev/sdc1 /dev/sdd1 /dev/sde1

# Xem trạng thái rebuild/degraded
cat /proc/mdstat
mdadm --detail /dev/md0

# Thay ổ hỏng: gỡ ổ cũ, thêm ổ mới để rebuild
mdadm --manage /dev/md0 --remove /dev/sdc1
mdadm --manage /dev/md0 --add /dev/sdf1
~~~

### Ví dụ đời thực

Công ty XYZ (hư cấu) đặt database PostgreSQL 3 TB trên RAID 5 gồm 4 ổ nearline 4 TB. Một ổ hỏng lúc 02:00; rebuild chạy 19 giờ trong khi hệ thống vẫn nhận giao dịch. Chiều hôm sau một ổ khác báo lỗi đọc, controller không dựng nổi mảng → mất database, phải restore từ backup mất 6 giờ dữ liệu. Sau sự cố họ chuyển sang RAID 10 (6 ổ 4 TB → 12 TB dùng được, chịu 1 ổ mỗi cặp) cho database, bật hot spare, giám sát SMART và thời gian rebuild, đồng thời vẫn giữ backup hằng đêm vì RAID không chống được lỗi logic. Thời gian rebuild RAID 10 chỉ cần copy từ ổ mirror còn lại sang ổ mới nên nhanh hơn rebuild parity đáng kể.

### Trả lời mẫu khi phỏng vấn

Em nhớ RAID theo ba câu hỏi: dung lượng dùng được, chịu được mấy ổ hỏng, và ảnh hưởng ghi thế nào. RAID 0 chỉ stripe, nhanh nhưng mất một ổ là chết. RAID 1 mirror, dùng một nửa dung lượng, chịu 1 ổ. RAID 5 tốn 1 khối parity cho mỗi dải nên dung lượng (n-1) nhân S, chịu 1 ổ, nhưng ghi ngẫu nhiên có write penalty 4 vì phải đọc-sửa-ghi. RAID 6 có 2 parity, chịu 2 ổ, dung lượng (n-2) nhân S, penalty 6. RAID 10 stripe trên các cặp mirror, dung lượng n/2 nhân S, chịu 1 ổ mỗi cặp nên hai ổ hỏng cùng cặp là mất dữ liệu. Với database ghi nhiều em ưu tiên RAID 10; với ổ lớn rebuild lâu em cân nhắc RAID 6 và hot spare. Em luôn nói rõ RAID không thay thế backup và cần kiểm tra SMART, pin cache controller, restore drill.

### Liên hệ phỏng vấn

Interviewer hay đào sâu: tính IOPS hiệu dụng khi biết số ổ và cấp RAID, vì sao RAID 5 nguy hiểm với ổ 8–16 TB, RAID 10 hỏng 2 ổ nào thì chết, hot spare hoạt động thế nào, và khác nhau hardware RAID với mdadm/Storage Spaces. Làm 2 bài tập dưới đây là bạn tính được cả dung lượng lẫn tình trạng mảng.

> Senior tip: Đừng chỉ nhìn số ổ chịu lỗi trên brochure. Hãy tính thời gian rebuild theo dung lượng thật và tải thực tế, theo dõi hàng đợi I/O trong lúc rebuild, và luôn giữ backup ngoài mảng. Với HDD nearline dung lượng lớn, RAID 5 là lựa chọn rủi ro cho dữ liệu quan trọng; RAID 6 hoặc RAID 10 kèm giám sát SMART là lựa chọn an toàn hơn.`,
  refs: [
    { type: 'doc', title: 'mdadm manual page (Linux software RAID)', url: 'https://man7.org/linux/man-pages/man8/mdadm.8.html' },
    { type: 'doc', title: 'Microsoft Learn — Storage Spaces overview', url: 'https://learn.microsoft.com/en-us/windows-server/storage/storage-spaces/overview' },
  ],
  exercises: [
    {
      title: 'Raid.usableCapacity: dung lượng dùng được và cấu hình hợp lệ',
      prompt: `Viết hàm {{usableCapacity(raid, n, diskSizeGb)}} trả về dung lượng **dùng được** (GB) của mảng RAID gồm {{n}} ổ, mỗi ổ {{diskSizeGb}} GB:
- {{"0"}}: cần {{n >= 2}} → {{n * diskSizeGb}}
- {{"1"}}: cần {{n >= 2}} (mirror mọi ổ về một bản; nhiều hơn 2 ổ vẫn chỉ dùng 1 ổ dung lượng) → {{diskSizeGb}}
- {{"5"}}: cần {{n >= 3}} → {{(n - 1) * diskSizeGb}}
- {{"6"}}: cần {{n >= 4}} → {{(n - 2) * diskSizeGb}}
- {{"10"}}: cần {{n >= 4}} và {{n}} chẵn → {{(n / 2) * diskSizeGb}}
- Cấu hình không hợp lệ (cấp RAID lạ, số ổ quá nhỏ, RAID 10 số ổ lẻ) → trả về {{-1}}`,
      starter: `class Raid {
    static long usableCapacity(String raid, int n, long diskSizeGb) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        check("raid0 4x1000 = 4000", Raid.usableCapacity("0", 4, 1000) == 4000L, "got " + Raid.usableCapacity("0", 4, 1000));
        check("raid0 too small", Raid.usableCapacity("0", 1, 1000) == -1L, "got " + Raid.usableCapacity("0", 1, 1000));
        check("raid1 2x1000 = 1000", Raid.usableCapacity("1", 2, 1000) == 1000L, "got " + Raid.usableCapacity("1", 2, 1000));
        check("raid1 too small", Raid.usableCapacity("1", 1, 1000) == -1L, "got " + Raid.usableCapacity("1", 1, 1000));
        check("raid5 4x4000 = 12000", Raid.usableCapacity("5", 4, 4000) == 12000L, "got " + Raid.usableCapacity("5", 4, 4000));
        check("raid5 needs 3 disks", Raid.usableCapacity("5", 2, 1000) == -1L, "got " + Raid.usableCapacity("5", 2, 1000));
        check("raid6 4x1000 = 2000", Raid.usableCapacity("6", 4, 1000) == 2000L, "got " + Raid.usableCapacity("6", 4, 1000));
        check("raid6 needs 4 disks", Raid.usableCapacity("6", 3, 1000) == -1L, "got " + Raid.usableCapacity("6", 3, 1000));
        check("raid10 4x1000 = 2000", Raid.usableCapacity("10", 4, 1000) == 2000L, "got " + Raid.usableCapacity("10", 4, 1000));
        check("raid10 6x2000 = 6000", Raid.usableCapacity("10", 6, 2000) == 6000L, "got " + Raid.usableCapacity("10", 6, 2000));
        check("raid10 odd disks invalid", Raid.usableCapacity("10", 5, 1000) == -1L, "got " + Raid.usableCapacity("10", 5, 1000));
        check("unknown raid invalid", Raid.usableCapacity("50", 4, 1000) == -1L, "got " + Raid.usableCapacity("50", 4, 1000));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class Raid {
    static long usableCapacity(String raid, int n, long diskSizeGb) {
        if (raid == null || n < 2) return -1;
        switch (raid) {
            case "0":
                return (long) n * diskSizeGb;
            case "1":
                return diskSizeGb;
            case "5":
                return n >= 3 ? (long) (n - 1) * diskSizeGb : -1;
            case "6":
                return n >= 4 ? (long) (n - 2) * diskSizeGb : -1;
            case "10":
                return (n >= 4 && n % 2 == 0) ? (long) (n / 2) * diskSizeGb : -1;
            default:
                return -1;
        }
    }
}`,
      hints: [
        'Kiểm tra cấu hình tối thiểu từng cấp trước, không hợp lệ thì trả về {{-1}}.',
        'RAID 5 tốn 1 ổ cho parity, RAID 6 tốn 2 ổ; RAID 10 dùng một nửa số ổ và cần số ổ chẵn.',
        'Dùng {{(long)}} trước phép nhân để tránh tràn {{int}} khi số lớn.',
      ],
      explain: `Công thức tổng quát: dung lượng dùng được = (n - số ổ dự phòng) × S. Số ổ dự phòng: RAID 0 = 0, RAID 1 = n - 1 (chỉ đếm 1 bản dữ liệu), RAID 5 = 1, RAID 6 = 2, RAID 10 = n / 2 (mỗi cặp mirror chỉ tính một ổ). Lỗi hay gặp là quên điều kiện tối thiểu (RAID 5 với 2 ổ sẽ ra 1 ổ dung lượng nhưng thực tế không tạo được), quên RAID 10 yêu cầu số ổ chẵn, hoặc nhân {{int}} trước khi ép {{long}} gây tràn số với dung lượng lớn.`,
    },
    {
      title: 'Raid10.status: OK / DEGRADED / FAILED theo ổ hỏng',
      prompt: `Mảng RAID 10 có {{n}} ổ ({{n}} chẵn, {{n >= 4}}), đánh số 0..{{n-1}}. Các cặp mirror là (0,1), (2,3), (4,5), ... (tức cặp thứ i gồm {{2i}} và {{2i+1}}). Cho danh sách index ổ hỏng {{failed}} (không trùng, index hợp lệ), hãy trả về trạng thái mảng:
- {{"FAILED"}}: có ít nhất một cặp mirror hỏng **cả hai** ổ.
- {{"DEGRADED"}}: không cặp nào mất cả hai ổ nhưng có ít nhất một ổ hỏng.
- {{"OK"}}: không có ổ nào hỏng.`,
      starter: `import java.util.*;

class Raid10 {
    static String status(int n, List<Integer> failed) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.util.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        check("no failure is OK", Raid10.status(4, Arrays.asList()).equals("OK"), "4 disks empty");
        check("one disk failed is DEGRADED", Raid10.status(4, Arrays.asList(0)).equals("DEGRADED"), "failed 0");
        check("two disks in different pairs is DEGRADED", Raid10.status(4, Arrays.asList(0, 2)).equals("DEGRADED"), "failed 0,2");
        check("both disks of pair 0 is FAILED", Raid10.status(4, Arrays.asList(0, 1)).equals("FAILED"), "failed 0,1");
        check("both disks of a pair in 6-disk array", Raid10.status(6, Arrays.asList(0, 1, 4)).equals("FAILED"), "failed 0,1,4");
        check("one disk per pair in 6-disk array is DEGRADED", Raid10.status(6, Arrays.asList(1, 3, 5)).equals("DEGRADED"), "failed 1,3,5");
        check("one disk per pair in 8-disk array is DEGRADED", Raid10.status(8, Arrays.asList(0, 3, 4, 7)).equals("DEGRADED"), "failed 0,3,4,7");
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class Raid10 {
    static String status(int n, List<Integer> failed) {
        Set<Integer> f = new HashSet<>(failed);
        if (f.isEmpty()) return "OK";
        for (int i = 0; i < n; i += 2) {
            if (f.contains(i) && f.contains(i + 1)) return "FAILED";
        }
        return "DEGRADED";
    }
}`,
      hints: [
        'Đưa danh sách ổ hỏng vào {{HashSet}} để kiểm tra nhanh.',
        'Duyệt {{i = 0; i < n; i += 2}} và kiểm tra cả {{i}} lẫn {{i + 1}} có trong tập hỏng không.',
        'Không có cặp nào mất cả hai nhưng danh sách hỏng không rỗng thì là DEGRADED.',
      ],
      explain: `Điểm mấu chốt của RAID 10 là khả năng chịu lỗi phụ thuộc **vị trí** ổ hỏng: hỏng 2 ổ khác cặp vẫn sống, hỏng 2 ổ cùng cặp là mất dữ liệu. Nếu code chỉ so {{failed.size() >= 2}} rồi kết luận FAILED sẽ sai với trường hợp (0, 2), còn nếu so theo tỉ lệ sẽ sai với (0, 1). Hãy luôn kiểm tra từng cặp mirror.

Trong thực hành quản trị, đây cũng là lý do phải theo dõi **vị trí ổ** trong controller: khi mảng đã degraded (mất một ổ), thay ổ và chờ rebuild xong trước khi làm việc nặng, vì hỏng thêm đúng ổ bạn đời của ổ đã hỏng là mất cả mảng.`,
    },
  ],
  check: [
    {
      q: 'Mảng RAID 5 gồm 5 ổ, mỗi ổ 4 TB. Dung lượng dùng được là bao nhiêu?',
      options: ['20 TB', '16 TB', '12 TB', '8 TB'],
      answer: 1,
      explain: 'RAID 5 tốn dung lượng tương đương 1 ổ cho parity: (5 - 1) × 4 = 16 TB. 20 TB là RAID 0; 12 TB là RAID 6 (hoặc RAID 5 với 4 ổ); 8 TB là RAID 10 với 4 ổ.',
    },
    {
      q: 'Write penalty của RAID 6 đối với ghi ngẫu nhiên nhỏ là bao nhiêu?',
      options: ['2', '4', '6', '1'],
      answer: 2,
      explain: 'RAID 6 có hai parity: mỗi lần ghi ngẫu nhiên phải đọc 2 khối dữ liệu/parity cũ và ghi 2 khối mới → 6 I/O. RAID 5 là 4, RAID 10/RAID 1 là 2, RAID 0 là 1.',
    },
    {
      q: 'Cấp RAID nào chịu được 2 ổ hỏng bất kỳ mà không mất dữ liệu?',
      options: ['RAID 6', 'RAID 5', 'RAID 1', 'RAID 0'],
      answer: 0,
      explain: 'RAID 6 có 2 parity độc lập nên dựng lại được khi mất bất kỳ 2 ổ. RAID 5 chỉ chịu 1 ổ; RAID 1 (2 ổ) chỉ chịu 1 ổ; RAID 0 không chịu được ổ nào.',
    },
    {
      q: 'Vì sao không thể coi RAID 10 là giải pháp backup?',
      options: [
        'Vì RAID 10 chậm hơn ổ đơn',
        'Vì RAID 10 chỉ dùng được một nửa dung lượng',
        'Vì RAID 10 cần nhiều ổ hơn',
        'Vì RAID 10 sao chép mọi thay đổi tức thời, kể cả xoá nhầm, ransomware và lỗi logic',
      ],
      answer: 3,
      explain: 'RAID chỉ bảo vệ khỏi hỏng đĩa vật lý. Dữ liệu xấu bị ghi sẽ được mirror lên cặp còn lại ngay; lỗi logic, xoá nhầm hay ransomware phá cả mảng. Chậm hơn, ít dung lượng hay nhiều ổ là đặc điểm kỹ thuật, không phải lý do thiếu backup.',
    },
  ],
  related: ['sysadmin-003', 'sysadmin-006'],
  tags: ['RAID', 'storage', 'redundancy', 'parity', 'rebuild'],
},
{
  id: 'lesson-sysadmin-006',
  track: 'sysadmin',
  order: 6,
  title: 'RPO/RTO: định nghĩa, cách đo và kiểm tra lịch backup có đạt RPO',
  level: 'mid',
  minutes: 25,
  goals: [
    'Phát biểu đúng RPO và RTO, phân biệt chúng với nhau và với MTTR',
    'Tính lượng dữ liệu mất tối đa từ lịch backup và thời điểm sự cố',
    'Ánh xạ yêu cầu RPO sang tần suất backup/replication và kiểm tra lịch có đạt RPO không',
  ],
  body: `### RPO và RTO là gì

Hai chỉ số này là **mục tiêu của doanh nghiệp** (business), không phải thông số kỹ thuật của phần mềm. Hiểu sai chúng là thiết kế nhầm hướng.

- **RPO (Recovery Point Objective — mục tiêu điểm khôi phục)**: lượng dữ liệu **tối đa có thể mất**, đo bằng **thời gian** tính lùi từ thời điểm sự cố về bản backup/dữ liệu gần nhất. RPO = 1 giờ nghĩa là "chấp nhận mất nhiều nhất 1 giờ giao dịch". RPO = 0 nghĩa là "không được mất giao dịch nào đã xác nhận".
- **RTO (Recovery Time Objective — mục tiêu thời gian khôi phục)**: thời gian **tối đa hệ thống được ngừng phục vụ**, tính từ lúc sự cố đến lúc hệ thống hoạt động lại và phục vụ được người dùng. RTO = 2 giờ nghĩa là "phải chạy lại trong vòng 2 giờ".

Ví dụ đời thường: bạn đang viết báo cáo, tự động lưu mỗi 10 phút → nếu máy tắt đột ngột bạn mất tối đa 10 phút làm việc, đó là **RPO 10 phút**. Sau khi mở máy lại, bạn cần 5 phút để mở tài liệu và sửa lại phần lưu gần nhất, đó là **RTO 5 phút**.

~~~text
Bản backup gần nhất          Sự cố                    Hệ thống chạy lại
02:00                        14:05                    18:05
 |-----------------------------|                        |
 |<--- dữ liệu có thể mất ---->|                        |
 |           (RPO thực tế)     |<---- RTO thực tế ---->|
 |                           phát hiện + restore + kiểm tra + chuyển traffic
~~~

Chú ý hướng đo: **RPO nhìn về trước** (từ sự cố lùi về bản dữ liệu tốt gần nhất), **RTO nhìn về sau** (từ sự cố tới lúc dịch vụ trở lại). Có thể có RPO rất tốt mà RTO rất tệ: dữ liệu gần như không mất nhưng restore/khởi động lại mất 8 giờ.

### Cách đo RPO thực tế

Với lịch backup S và thời điểm sự cố t: **lượng dữ liệu mất** = t − (thời điểm backup gần nhất không muộn hơn t). Nếu không có bản backup nào trước t thì coi như mất toàn bộ (không xác định/không đạt RPO).

**RPO tệ nhất** của một lịch backup định kỳ = **khoảng cách lớn nhất giữa hai bản backup liên tiếp**. Vì sự cố có thể xảy ra ngay trước lần backup kế tiếp: backup mỗi 4 giờ (00:00, 04:00, 08:00, ...) thì tệ nhất mất gần 4 giờ; backup hằng đêm lúc 02:00 thì tệ nhất mất gần 24 giờ. Vì vậy muốn đạt RPO 1 giờ thì lịch backup tối đa mỗi 1 giờ, chứ không phải "trung bình mỗi giờ" hay "có backup trong ngày".

Đo từ log thực tế: lấy danh sách thời điểm backup đã thành công (không phải thời điểm job dự kiến — job lỗi là không có backup), tính các khoảng cách liên tiếp, lấy max. Nếu có bản thiếu do job fail thì khoảng cách thực tế lớn hơn thiết kế.

### Cách đo RTO thực tế

RTO không đo bằng ước lượng mà bằng **diễn tập restore (drill)**. Các thành phần thời gian thường cộng lại:

| Bước | Ví dụ thời gian |
|---|---|
| Phát hiện sự cố (monitoring báo / người dùng gọi) | 10 phút |
| Ra quyết định khôi phục, huy động người | 10 phút |
| Chuẩn bị hạ tầng/VM, cấu hình mạng, tài khoản | 20 phút |
| Restore dữ liệu 500 GB ở 100 MB/s | khoảng 85 phút |
| Chạy lại log/WAL tới thời điểm gần nhất (PITR) | 15 phút |
| Kiểm tra ứng dụng, đối soát dữ liệu | 20 phút |
| Chuyển traffic/DNS, chờ cache hết hạn | 5 phút |
| **Tổng** | **khoảng 165 phút (2 giờ 45 phút)** |

Nhìn bảng sẽ thấy nhiều thứ ngoài "restore database": phát hiện chậm, chờ DNS TTL, kiểm tra nghiệp vụ đều tính vào RTO. Vì vậy RTO thường dài hơn kỳ vọng; phải drill mới biết thật.

### Ánh xạ RPO sang lịch backup, replication

| RPO yêu cầu | Cơ chế thường dùng | Ghi chú |
|---|---|---|
| 24 giờ | Backup full hằng đêm | Rẻ nhất, mất tối đa gần 1 ngày dữ liệu |
| 4 giờ | Backup incremental mỗi 4 giờ | Hoặc mỗi giờ nếu dữ liệu nhỏ |
| 1 giờ | Incremental mỗi giờ; lưu trữ WAL/log transaction | PostgreSQL archive WAL liên tục, SQL Server backup log mỗi 15–60 phút |
| 5–15 phút | Lưu WAL liên tục (archive_timeout nhỏ) / async replication với lag thấp / CDC | RPO thực tế phụ thuộc lag, cần giám sát lag |
| 0 (không mất giao dịch) | Replication đồng bộ: commit chỉ trả về khi bản copy đã nhận | Latency ghi tăng; mất kết nối giữa hai site có thể phải đánh đổi availability; cần đa site |

Điểm quan trọng: **backup** tạo bản sao rời để khôi phục khi lỗi logic/xoá nhầm; **replication** sao chép liên tục để giảm RPO nhưng cũng nhân bản lỗi xoá nhầm. Hệ thống nghiêm túc thường kết hợp cả hai: replication/HA để giảm downtime và RPO khi hỏng máy, cộng backup/archived log để quay lại trước lỗi logic. Snapshot LVM/ZFS/VM nhanh và tiện nhưng cần tính dung lượng, hiệu năng và vị trí (cùng kho có thể bị ransomware mã hoá chung).

### Kiểm tra lịch có đạt RPO không

Cách kiểm tra đơn giản mà hiệu quả:
1. Với một thời điểm sự cố cụ thể, tính số phút từ bản backup gần nhất trước đó đến sự cố; so với RPO.
2. Để đảm bảo cho **mọi** thời điểm, tính khoảng cách lớn nhất giữa hai backup liên tiếp (max gap) trong lịch; nếu max gap ≤ RPO thì lịch đạt RPO về lý thuyết (giả định mọi job đều chạy).
3. Trong thực tế phải kiểm tra thêm: job có bị fail/skip không (cron server reboot, job chạy quá thời gian, hết đĩa), backup có nằm trong retention không, và restore thử có kịp RTO không.

~~~bash
# Ví dụ cron trên Linux: incremental mỗi giờ, full mỗi đêm
0 * * * * /usr/local/bin/backup-incremental.sh >> /var/log/backup.log 2>&1
15 1 * * * /usr/local/bin/backup-full.sh >> /var/log/backup.log 2>&1

# Kiểm tra timer/cron và log các lần chạy gần nhất
systemctl list-timers --all
journalctl -u backup.service --since today
~~~

Với PostgreSQL, cấu hình lưu WAL liên tục trong {{postgresql.conf}} cho phép PITR tới từng thời điểm: {{archive_mode = on}}, {{archive_command}} trỏ tới kho lưu an toàn, {{archive_timeout = 60s}} ép đóng/đẩy file WAL sau tối đa 60 giây khi giao dịch ít. Nhờ vậy RPO không còn phụ thuộc "mỗi đêm backup một lần" mà chỉ còn lag của việc đẩy WAL, thường tính bằng phút hoặc giây.

### Pitfall thường gặp

- **Nhầm thời điểm dự kiến với thời điểm thực tế**: cron đặt 02:00 nhưng job chạy 02:17 hoặc fail lúc 02:00, dùng log thực tế mới đúng.
- **Backup chạy lâu hơn khoảng cách giữa hai lần**: backup mỗi giờ nhưng mỗi lần chạy 70 phút sẽ chồng lên nhau, thiếu bản hoặc đè file — phải đo thời gian chạy.
- **Múi giờ và giờ mùa hè (DST)**: dùng {{LocalDateTime}} dễ sai khi đổi giờ; trong hệ thống thật nên lưu {{Instant}} (UTC) cho mốc thời gian backup.
- **RPO 0 bằng async replication là không thể**: async có độ trễ, mất kết nối đột ngột là mất các giao dịch chưa được sao chép. Muốn RPO 0 phải sync replication và chấp nhận đánh đổi latency/availability.
- **Chỉ đo lúc bình thường**: RTO lúc sự cố thật có phát hiện chậm, thiếu người, DNS TTL, kiểm tra nghiệp vụ — chỉ drill mới lộ ra.

### Ví dụ đời thực

Công ty FinPay (hư cấu) vận hành hệ thống thanh toán yêu cầu **RPO 15 phút, RTO 2 giờ**. Ban đầu họ backup incremental mỗi 4 giờ lúc 00:00, 04:00, 08:00, ...; khi tính max gap thấy RPO tệ nhất là 4 giờ → không đạt yêu cầu, dù báo cáo backup vẫn "xanh". Họ đổi kiến trúc: bật lưu WAL liên tục với {{archive_timeout = 60s}} đẩy lên kho object storage, thêm streaming replica ở khu vực khác, và viết runbook có thứ tự các bước. Sau đó diễn tập restore thực tế: phát hiện 8 phút, quyết định 7 phút, promote replica và chạy lại WAL 20 phút, kiểm tra đối soát 25 phút, chuyển traffic 5 phút → tổng 65 phút, đạt RTO 2 giờ. Báo cáo ghi rõ RPO thực tế đo được là khoảng 1–2 phút (lag đẩy WAL) và lưu bằng chứng mỗi lần drill.

### Trả lời mẫu khi phỏng vấn

Em phân biệt RPO là lượng dữ liệu tối đa có thể mất, đo lùi từ thời điểm sự cố về bản backup hoặc bản dữ liệu gần nhất; RTO là thời gian tối đa hệ thống ngừng phục vụ, đo từ sự cố tới lúc dịch vụ chạy lại. Cả hai là yêu cầu nghiệp vụ, từ đó em chọn cơ chế: RPO 24 giờ thì backup hằng đêm; RPO 1 giờ thì backup mỗi giờ hoặc lưu WAL/transaction log liên tục; RPO gần 0 thì cần synchronous replication, chấp nhận latency ghi tăng. Để kiểm tra một lịch backup, em tính khoảng cách lớn nhất giữa hai bản backup liên tiếp, vì sự cố có thể xảy ra ngay trước lần backup kế tiếp; nếu max gap lớn hơn RPO là không đạt. RTO thì em không ước lượng mà đo bằng diễn tập restore định kỳ, tính cả thời gian phát hiện, restore, chạy log, kiểm tra dữ liệu và chuyển traffic. Em cũng nhấn mạnh backup để chống lỗi logic còn replication để giảm RPO/downtime khi hỏng máy.

### Liên hệ phỏng vấn

Interviewer hay hỏi tiếp: vì sao RPO 0 cần synchronous replication và đánh đổi gì, vì sao backup mỗi 4 giờ không đạt RPO 1 giờ, RTO gồm những bước nào, làm sao biết lịch backup có đạt RPO, và khác nhau backup với replication/snapshot. Làm 2 bài tập dưới đây là bạn tính được cả data loss lẫn max gap và kết luận lịch đạt RPO hay không.

> Senior tip: Hãy biến RPO/RTO thành cảnh báo tự động: cảnh báo khi tuổi bản backup gần nhất vượt RPO (backup age alert), khi job fail, khi replication lag vượt ngưỡng, và ghi lại thời gian restore của mỗi lần drill. Khi trình bày với lãnh đạo, dùng số liệu đo được ("restore 500 GB mất 1 giờ 20 phút, đạt RTO 2 giờ") thay vì nói "đã có backup".`,
  refs: [
    { type: 'doc', title: 'PostgreSQL — Continuous Archiving and Point-in-Time Recovery', url: 'https://www.postgresql.org/docs/current/continuous-archiving.html' },
  ],
  exercises: [
    {
      title: 'RpoCalc.dataLossMinutes: lượng dữ liệu mất tối đa',
      prompt: `Cho danh sách thời điểm backup thành công {{backups}} ({{LocalDateTime}}) và thời điểm sự cố {{incident}}, hãy trả về **số phút** từ bản backup gần nhất **không muộn hơn** {{incident}} đến {{incident}}. Đó chính là lượng dữ liệu có thể mất (RPO thực tế tại sự cố).

- Backup đúng ngay thời điểm sự cố → trả về {{0}}.
- Không có bản backup nào trước hoặc đúng thời điểm sự cố → trả về {{-1}}.
- Danh sách có thể chưa sắp xếp; hãy tự tìm bản mới nhất thỏa điều kiện.`,
      starter: `import java.time.LocalDateTime;
import java.util.*;

class RpoCalc {
    static long dataLossMinutes(List<LocalDateTime> backups, LocalDateTime incident) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.time.LocalDateTime;
import java.util.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    static LocalDateTime t(int day, int hour, int minute) {
        return LocalDateTime.of(2025, 1, day, hour, minute);
    }
    public static void main(String[] args) {
        List<LocalDateTime> backups = Arrays.asList(t(15, 2, 0), t(15, 8, 0), t(15, 14, 0));

        check("incident 5 minutes after backup", RpoCalc.dataLossMinutes(backups, t(15, 14, 5)) == 5L,
            "got " + RpoCalc.dataLossMinutes(backups, t(15, 14, 5)));
        check("incident just before next backup", RpoCalc.dataLossMinutes(backups, t(15, 13, 59)) == 359L,
            "got " + RpoCalc.dataLossMinutes(backups, t(15, 13, 59)));
        check("incident exactly at backup", RpoCalc.dataLossMinutes(backups, t(15, 2, 0)) == 0L,
            "got " + RpoCalc.dataLossMinutes(backups, t(15, 2, 0)));
        check("no backup before incident", RpoCalc.dataLossMinutes(backups, t(15, 1, 59)) == -1L,
            "got " + RpoCalc.dataLossMinutes(backups, t(15, 1, 59)));
        check("incident next day uses last backup", RpoCalc.dataLossMinutes(backups, t(16, 9, 0)) == 1140L,
            "got " + RpoCalc.dataLossMinutes(backups, t(16, 9, 0)));

        List<LocalDateTime> unsorted = Arrays.asList(t(15, 14, 0), t(15, 2, 0), t(15, 8, 0));
        check("unsorted list still picks latest", RpoCalc.dataLossMinutes(unsorted, t(15, 14, 30)) == 30L,
            "got " + RpoCalc.dataLossMinutes(unsorted, t(15, 14, 30)));

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;

class RpoCalc {
    static long dataLossMinutes(List<LocalDateTime> backups, LocalDateTime incident) {
        LocalDateTime latest = null;
        for (LocalDateTime b : backups) {
            if (b.isAfter(incident)) continue;                 // backup tương lai không dùng được
            if (latest == null || b.isAfter(latest)) latest = b;
        }
        if (latest == null) return -1;
        return Duration.between(latest, incident).toMinutes();
    }
}`,
      hints: [
        'Tìm backup lớn nhất thỏa {{!b.isAfter(incident)}}; không có thì trả về {{-1}}.',
        'Dùng {{Duration.between(latest, incident).toMinutes()}} để ra số phút.',
        'Đừng giả định danh sách đã sort: backup tương lai phải bị bỏ qua.',
      ],
      explain: `Kết quả là thời gian từ điểm khôi phục gần nhất trước sự cố đến sự cố. Lỗi hay gặp: lấy phần tử cuối danh sách mà không kiểm tra nó có sau sự cố không (khi đó ra số âm hoặc 0 sai), hoặc quên trường hợp backup đúng bằng thời điểm sự cố (kết quả phải là 0, không phải -1). Trong code thật hãy lưu mốc thời gian bằng {{Instant}} theo UTC để tránh lệch múi giờ và giờ mùa hè; bài tập dùng {{LocalDateTime}} cố định cho đơn giản.`,
    },
    {
      title: 'RpoCheck: max gap và lịch có đạt RPO không',
      prompt: `Viết hai hàm kiểm tra lịch backup định kỳ:
- {{maxGapMinutes(backups)}}: sắp xếp các thời điểm backup theo thời gian tăng dần, trả về khoảng cách **lớn nhất** (phút) giữa hai bản backup liên tiếp — chính là RPO tệ nhất của lịch. Danh sách có ít hơn 2 bản → trả về {{-1}}.
- {{meetsRpo(backups, rpoMinutes)}}: trả về {{true}} nếu lịch đạt RPO, tức có ít nhất 2 bản backup và **mọi** khoảng cách liên tiếp đều ≤ {{rpoMinutes}} (tương đương max gap ≤ RPO). Ít hơn 2 bản hoặc max gap > RPO → {{false}}.`,
      starter: `import java.time.LocalDateTime;
import java.util.*;

class RpoCheck {
    static long maxGapMinutes(List<LocalDateTime> backups) {
        throw new UnsupportedOperationException("TODO");
    }

    static boolean meetsRpo(List<LocalDateTime> backups, long rpoMinutes) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.time.LocalDateTime;
import java.util.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    static LocalDateTime dt(int day, int hour, int minute) {
        return LocalDateTime.of(2025, 1, day, hour, minute);
    }
    public static void main(String[] args) {
        List<LocalDateTime> hourly = Arrays.asList(
            dt(15, 0, 0), dt(15, 1, 0), dt(15, 2, 0), dt(15, 3, 0), dt(15, 4, 0), dt(15, 5, 0)
        );
        check("hourly maxGap is 60", RpoCheck.maxGapMinutes(hourly) == 60L, "got " + RpoCheck.maxGapMinutes(hourly));
        check("hourly meets RPO 60", RpoCheck.meetsRpo(hourly, 60), "rpo 60");
        check("hourly fails RPO 59", !RpoCheck.meetsRpo(hourly, 59), "rpo 59");

        List<LocalDateTime> daily = Arrays.asList(dt(13, 2, 0), dt(14, 2, 0), dt(15, 2, 0));
        check("daily maxGap is 1440", RpoCheck.maxGapMinutes(daily) == 1440L, "got " + RpoCheck.maxGapMinutes(daily));
        check("daily meets RPO 1440", RpoCheck.meetsRpo(daily, 1440), "rpo 1440");
        check("daily fails RPO 1439", !RpoCheck.meetsRpo(daily, 1439), "rpo 1439");

        List<LocalDateTime> every6h = Arrays.asList(dt(15, 2, 0), dt(15, 8, 0), dt(15, 14, 0));
        check("every 6h maxGap is 360", RpoCheck.maxGapMinutes(every6h) == 360L, "got " + RpoCheck.maxGapMinutes(every6h));
        check("every 6h meets RPO 360", RpoCheck.meetsRpo(every6h, 360), "rpo 360");
        check("every 6h fails RPO 300", !RpoCheck.meetsRpo(every6h, 300), "rpo 300");

        List<LocalDateTime> single = Arrays.asList(dt(15, 2, 0));
        check("single backup maxGap is -1", RpoCheck.maxGapMinutes(single) == -1L, "got " + RpoCheck.maxGapMinutes(single));
        check("single backup cannot prove RPO", !RpoCheck.meetsRpo(single, 99999), "single");

        List<LocalDateTime> unsorted = Arrays.asList(dt(15, 14, 0), dt(15, 2, 0), dt(15, 8, 0));
        check("unsorted input sorted before gap", RpoCheck.maxGapMinutes(unsorted) == 360L, "got " + RpoCheck.maxGapMinutes(unsorted));

        List<LocalDateTime> irregular = Arrays.asList(dt(1, 0, 0), dt(1, 1, 0), dt(1, 10, 0));
        check("irregular maxGap is 540", RpoCheck.maxGapMinutes(irregular) == 540L, "got " + RpoCheck.maxGapMinutes(irregular));
        check("irregular meets RPO 540", RpoCheck.meetsRpo(irregular, 540), "rpo 540");
        check("irregular fails RPO 539", !RpoCheck.meetsRpo(irregular, 539), "rpo 539");

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;

class RpoCheck {
    static long maxGapMinutes(List<LocalDateTime> backups) {
        if (backups.size() < 2) return -1;
        List<LocalDateTime> sorted = new ArrayList<>(backups);
        Collections.sort(sorted);
        long maxGap = 0;
        for (int i = 1; i < sorted.size(); i++) {
            long gap = Duration.between(sorted.get(i - 1), sorted.get(i)).toMinutes();
            if (gap > maxGap) maxGap = gap;
        }
        return maxGap;
    }

    static boolean meetsRpo(List<LocalDateTime> backups, long rpoMinutes) {
        long maxGap = maxGapMinutes(backups);
        return maxGap >= 0 && maxGap <= rpoMinutes;
    }
}`,
      hints: [
        'Sao chép rồi sort danh sách trước khi tính khoảng cách giữa các phần tử liền kề.',
        'Dùng {{Duration.between(a, b).toMinutes()}} cho từng cặp và lấy max.',
        '{{meetsRpo}} chỉ cần gọi {{maxGapMinutes}}: trả về true khi maxGap ≥ 0 và ≤ RPO.',
      ],
      explain: `Vì sự cố có thể xảy ra ngay trước lần backup kế tiếp, khả năng chịu đựng của lịch được quyết định bởi **khoảng cách lớn nhất**, không phải khoảng cách trung bình. Backup mỗi 4 giờ (00:00, 04:00, 08:00...) có max gap 240 phút nên không đạt RPO 60 phút dù mỗi ngày chạy 6 lần. Ranh giới đúng là ≤ RPO: max gap đúng bằng RPO vẫn đạt (kịch bản xấu nhất mất đúng RPO cho phép).

Với danh sách ít hơn 2 bản không thể kết luận lịch định kỳ, nên trả về false. Trong giám sát thật, max gap lý thuyết còn phải đối chiếu các lần job fail hoặc chưa từng chạy bản đầu tiên — khi đó dữ liệu mất không bị chặn bởi bất kỳ khoảng cách nào.`,
    },
  ],
  check: [
    {
      q: 'RPO (Recovery Point Objective) nghĩa là gì?',
      options: [
        'Thời gian tối đa hệ thống được ngừng phục vụ',
        'Số bản backup tối thiểu phải giữ',
        'Lượng dữ liệu tối đa có thể mất, đo bằng thời gian tính lùi từ sự cố về bản dữ liệu gần nhất',
        'Tốc độ ghi của hệ thống lưu trữ',
      ],
      answer: 2,
      explain: 'RPO là mục tiêu về dữ liệu có thể mất (nhìn về trước sự cố). Thời gian tối đa ngừng phục vụ là RTO; số bản backup là retention; tốc độ ghi không phải RPO.',
    },
    {
      q: 'Hệ thống backup mỗi 4 giờ vào 00:00, 04:00, 08:00, 12:00, 16:00, 20:00 và yêu cầu RPO 1 giờ. Kết luận nào đúng?',
      options: [
        'Không đạt, vì sự cố ngay trước lần backup kế tiếp có thể mất tới 4 giờ dữ liệu',
        'Đạt, vì mỗi ngày có tới 6 bản backup',
        'Đạt, vì trung bình mỗi lần chỉ cách 4 giờ nhưng chia đều cho 24 giờ',
        'Không đạt, vì RPO 1 giờ chỉ có thể đạt bằng synchronous replication',
      ],
      answer: 0,
      explain: 'RPO tệ nhất là khoảng cách lớn nhất giữa hai backup liên tiếp = 4 giờ > 1 giờ. Cần backup mỗi giờ hoặc lưu WAL/log liên tục. RPO 1 giờ hoàn toàn có thể đạt bằng incremental mỗi giờ, không bắt buộc synchronous replication.',
    },
    {
      q: 'Cách đo RTO đáng tin cậy nhất là gì?',
      options: [
        'Lấy thời gian restore ghi trong tài liệu nhà sản xuất',
        'Ước lượng theo dung lượng dữ liệu chia cho tốc độ mạng',
        'Hỏi người từng làm sự cố trước đây',
        'Diễn tập restore thực tế định kỳ, bấm giờ từ lúc sự cố đến lúc dịch vụ kiểm tra xong và chuyển traffic',
      ],
      answer: 3,
      explain: 'RTO gồm phát hiện, quyết định, chuẩn bị hạ tầng, restore, chạy log, kiểm tra và chuyển traffic; chỉ drill thực tế mới đo đủ và phát hiện điểm nghẽn. Tài liệu và ước lượng không tính các bước vận hành thực tế.',
    },
    {
      q: 'Muốn RPO gần 0 cho giao dịch ngân hàng thì lựa chọn nào phù hợp và đánh đổi là gì?',
      options: [
        'Backup full hằng đêm, đánh đổi là tốn dung lượng',
        'Replication đồng bộ (commit chờ bản sao nhận), đánh đổi latency ghi tăng và khả năng sẵn sàng khi đường truyền giữa hai site lỗi',
        'Snapshot mỗi 15 phút, không có đánh đổi đáng kể',
        'Async replication, đánh đổi là mất tối đa 1 ngày dữ liệu',
      ],
      answer: 1,
      explain: 'RPO gần 0 cần bản sao nhận dữ liệu trước khi giao dịch được xác nhận (synchronous replication). Đánh đổi là độ trễ ghi tăng theo RTT và nếu mất kết nối tới bản sao thì phải chọn giữa từ chối ghi hoặc chấp nhận rủi ro dữ liệu. Snapshot/async đều có cửa sổ mất dữ liệu; backup đêm thì RPO tới 24 giờ.',
    },
  ],
  related: ['devops-251', 'devops-131', 'sysadmin-003'],
  tags: ['RPO', 'RTO', 'backup', 'replication', 'disaster recovery'],
},
{
  id: 'lesson-sysadmin-007',
  track: 'sysadmin',
  order: 7,
  title: 'Firewall ACL first-match và NAT: stateful, thứ tự rule, default deny, SNAT/DNAT',
  level: 'mid',
  minutes: 30,
  goals: [
    'Giải thích cách một firewall đánh giá packet theo thứ tự rule (first-match) và vì sao default deny là mặc định an toàn',
    'Phân biệt firewall stateful (conntrack) với stateless, và viết/nhận diện rule TCP/UDP theo CIDR, dải port, protocol',
    'Mô tả SNAT/DNAT (masquerade, port forwarding) và vì sao cần rule filter riêng sau DNAT',
    'Phát hiện rule bị che (shadowed) và sắp xếp lại rule cụ thể trước rule chung'
  ],
  body: `### Firewall là gì: kiểm tra từng gói tin qua "cửa"

**Tóm tắt:** Firewall là thành phần lọc **packet** (đơn vị dữ liệu trên mạng) theo danh sách **rule** (quy tắc). Rule thường được đánh giá **từ trên xuống, gặp rule khớp đầu tiên thì dừng** (first-match). Mặc định an toàn là **default deny**: không khớp rule nào thì từ chối. **Stateful** firewall nhớ **connection** (phiên kết nối) qua bảng **conntrack**, nên reply của connection đã được cho phép được qua tự động. **NAT** (Network Address Translation) thay địa chỉ IP/port khi packet đi qua: **SNAT** đổi IP nguồn (ra internet), **DNAT** đổi IP đích (vào nội bộ/port forwarding).

Để hiểu cho dễ: hình dung firewall là lễ tân của một toà nhà. Rule là danh sách "ai vào tầng nào qua cửa nào". Lễ tân đọc danh sách từ đầu; gặp lệnh "chấp nhận" hoặc "từ chối" phù hợp thì quyết định ngay và không đọc tiếp các dòng dưới. Nếu hết danh sách mà không lệnh nào khớp, áp dụng lệnh mặc định (thường là từ chối).

### Cửa, chain và rule: những thuật ngữ từ gốc

- **Packet**: một gói dữ liệu có địa chỉ nguồn (src), địa chỉ đích (dst), protocol (TCP/UDP/ICMP) và port nguồn/đích. Port là số 1–65535 phân biệt các dịch vụ trên cùng một IP (ví dụ 22 SSH, 80 HTTP, 443 HTTPS).
- **Rule**: một điều kiện + một hành động. Điều kiện có thể gồm protocol, IP nguồn/đích (có thể là **CIDR** như 10.0.0.0/8 nghĩa là khoảng 10.0.0.0–10.255.255.255), port nguồn/đích, và trạng thái connection. Hành động thường là **ACCEPT** (cho qua), **DROP** (bỏ qua im lặng) hoặc **REJECT** (từ chối và trả ICMP cho client biết, thường port/host unreachable).
- **Chain**: danh sách rule theo một "đường đi" của packet. Các chain phổ biến: **INPUT** (packet đến máy mình), **OUTPUT** (packet máy mình gửi đi), **FORWARD** (packet đi qua máy này sang máy khác, ví dụ router), và trong bảng NAT: **PREROUTING** (sửa địa chỉ đích trước khi quyết định đường đi), **POSTROUTING** (sửa địa chỉ nguồn trước khi ra ngoài).
- **CIDR**: cách viết mạng/địa chỉ kèm số bit mask. 10.0.0.0/8 có 8 bit mạng → 16.777.216 địa chỉ (16.777.214 host khả dụng); 10.0.10.0/24 có 24 bit mạng → 254 host dùng được (2 địa chỉ đầu/ cuối dành cho network/broadcast trong quy ước lớp C). /32 là một IP đơn lẻ.
- **Default deny**: policy/predefined action khi không rule nào khớp. **Default allow** là nguyên nhân phổ biến của lỗ hổng.

Thứ tự đánh giá trong một chain là **top-down, first-match**: packet được so với rule 1; nếu khớp và action là ACCEPT/DROP/REJECT thì dừng; nếu action là RETURN thì quay lại chain gọi (không gặp thường ở firewall máy cá nhân). Nếu hết chain mà không có action quyết định, dùng **policy** của chain (mặc định thường ACCEPT ở hệ điều hành, nhưng hãy đặt DROP cho INPUT/FORWARD khi làm firewall thật).

> Lưu ý hay bị nhầm: ACCEPT trong **INPUT** chỉ nói "packet đến máy này được cho qua INPUT". Nếu packet đi **qua** máy (FORWARD) nó vẫn phải qua chain FORWARD, và với NAT thì phải qua bảng NAT đúng hook. Một rule ACCEPT không "miễn trừ" các chain khác.

### Stateful vs stateless: vì sao cần nhớ connection

**Stateless** firewall xử lý từng packet độc lập: nó không biết packet này là phần đầu, hay reply của một connection đã được cho phép. Vì vậy muốn cho phép SSH hai chiều, người ta phải viết rule cho cả TCP source port tạm (ephemeral) và destination port 22, hoặc cho phép một khoảng port rất rộng — dễ tệ hơn.

**Stateful** firewall duy trì **connection tracking (conntrack)**: khi thấy gói mới (NEW) được cho phép, kernel ghi nhận cặp (IP/port, protocol) vào bảng; các gói tiếp theo trong cùng connection (ESTABLISHED) và gói liên quan (RELATED, ví dụ FTP data hoặc ICMP error) được cho qua mà không cần rule riêng. Cách này giảm số rule và tránh lỗi sót.

Cơ chế bên dưới (trên Linux) là **netfilter** + module **conntrack**. Bảng conntrack có giới hạn số mục ({{nf_conntrack_max}}, thường vài chục nghìn đến hàng trăm nghìn tùy máy). Khi bảng đầy, packet mới có thể bị DROP **dù rule cho phép**, vì kernel không chèn được trạng thái mới. Đây là lỗi production quen thuộc dưới DDoS hoặc nhiều connection giữ lâu; theo dõi số mục và tăng giới hạn/kiểm tra leak.

Ví dụ minh hoạ (ý tưởng, không phải lệnh hoàn chỉnh): rule đầu cho NEW SSH từ admin, rule sau cho ESTABLISHED,RELATED tất cả, rồi default DROP. Một client SSH ngoài mở connection; các gói ACK/data sau là ESTABLISHED nên qua tự động, không cần rule cho source port tạm. Nếu máy là router cho phép client nội bộ ra internet, bạn cần cho NEW ra ngoài (masquerade) và ESTABLISHED/RELATED về lại.

### Thứ tự rule và default deny: ví dụ số cụ thể

Giả sử chain INPUT với 4 rule:

1. {{allow tcp from 10.0.0.0/24 to port 22}}
2. {{deny tcp from 0.0.0.0/0 to port 22}}
3. {{allow tcp from 0.0.0.0/0 to port 443}}
4. {{deny all}} (default)

Packet SSH từ 10.0.0.5 vào: khớp rule 1 → ALLOW, không xét rule 2. Packet SSH từ 198.51.100.7 vào: không khớp 1 (nguồn ngoài /24), khớp 2 → DENY. Packet HTTPS từ ai: không khớp 1/2 (port 443), khớp 3 → ALLOW. Packet ICMP: không khớp 1–3, tới rule 4/default → DENY.

Điểm quan trọng: **nếu đảo rule 2 lên trước rule 1**, mọi SSH (kể cả 10.0.0.5) đều bị deny. Đây là lỗi "rule cụ thể bị rule chung che". Nguyên tắc thực hành: rule **hẹp/cụ thể trước**, rule **chung sau**; và đặt deny nhạy cảm (SSH, database, admin port) trước allow rộng.

Cũng đừng quên **policy mặc định**: nếu chain INPUT policy là ACCEPT mà bạn tưởng đã deny hết, thì packet không khớp rule nào vẫn đi. Đặt {{-P INPUT DROP}} (iptables) hoặc policy drop trong nftables/firewalld là cách rõ ràng, nhưng phải có cách truy cập khẩn cấp (console/IPMI (out-of-band)) và dùng công cụ áp cấu hình an toàn để không tự khoá mình ngoài.

### NAT: SNAT, DNAT, masquerade, port forwarding

**NAT** đổi một trong hai địa chỉ/port trong header khi packet đi qua firewall/router. Có hai hướng:

- **SNAT (Source NAT)**: đổi **IP nguồn** (và có thể port) khi packet ra khỏi mạng nội bộ ra internet. Lý do: máy nội bộ có IP private (10.x, 172.16–31.x, 192.168.x) không được định danh trên internet; gateway dùng IP public. **Masquerade** là SNAT "động": lấy IP của interface ra ngoài (phù hợp DHCP/IP đổi). **PAT/NAPT** là biến thể NAT nhiều cổng: nhiều máy nội bộ cùng một IP public nhưng khác port, để server trả về đúng máy.
- **DNAT (Destination NAT)**: đổi **IP/port đích** khi packet vào. Dùng cho **port forwarding**: internet gọi public IP:443 của gateway, gateway đích packet tới 10.0.10.20:443 (server nội bộ). Dùng cũng cho load balancer/điều hướng.

Thứ tự xử lý quan trọng: bảng NAT **PREROUTING** chạy **trước** khi quyết định đường đi (routing), nên DNAT đổi đích trước khi packet chọn interface/route tới server; **POSTROUTING** chạy **sau** routing, trước khi ra, nên SNAT đổi nguồn ở đó. Vì DNAT đã đổi đích, rule filter **FORWARD** (và INPUT nếu packet đích là chính máy) phải viết theo **địa chỉ đích sau NAT**, không phải địa chỉ public ban đầu. Đây là lỗi rất hay gặp: rule forward cho 10.0.10.20:443 nhưng người viết lại ghi public IP:443 → packet bị DROP dù DNAT đúng.

Nếu một máy nội bộ gọi public IP/domain của chính nó (hairpin NAT), gateway có thể cần NAT vòng lặp để packet quay lại nội bộ; nếu không, packet đi ra rồi không về đúng máy. Với service nội bộ, tốt hơn là dùng tên nội bộ/IP nội bộ thay vì public IP.

~~~text
Client internet 203.0.113.5
   |  TCP dport 443 tới 198.51.100.1 (public IP gateway)
   v
[PREROUTING] DNAT: 198.51.100.1:443 -> 10.0.10.20:443
   |
   v
[FORWARD] rule cho 10.0.10.20:443 (địa chỉ SAU DNAT)
   |
   v
Server nội bộ 10.0.10.20
   |
   +-- reply: SNAT/masquerade qua gateway nếu cần về public IP
~~~

### Ví dụ cấu hình thực tế (ý tưởng, kiểm tra trên máy của bạn)

Trên Linux, iptables (nhiều máy hiện dùng nftables phía sau, {{iptables-nft}}) và nftables là hai cách viết cùng khái niệm. Ví dụ iptables cho một gateway:

~~~text
# Policy mặc định: chỉ cho gì cần
iptables -P INPUT DROP
iptables -P FORWARD DROP
iptables -P OUTPUT ACCEPT

# Luật loopback và ESTABLISHED/RELATED (stateful)
iptables -A INPUT -i lo -j ACCEPT
iptables -A INPUT -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT

# SSH chỉ từ subnet quản trị
iptables -A INPUT -p tcp -s 10.0.0.0/24 --dport 22 -j ACCEPT

# HTTP/HTTPS ra và về
iptables -A INPUT -p tcp --dport 80 -m conntrack --ctstate NEW,ESTABLISHED -j ACCEPT
iptables -A INPUT -p tcp --dport 443 -m conntrack --ctstate NEW,ESTABLISHED -j ACCEPT

# DNAT port 443 công khai tới server nội bộ
iptables -t nat -A PREROUTING -i eth0 -p tcp --dport 443 -j DNAT --to-destination 10.0.10.20:443
# Filter FORWARD theo địa chỉ ĐÍCH sau DNAT
iptables -A FORWARD -p tcp -d 10.0.10.20 --dport 443 -m conntrack --ctstate NEW,ESTABLISHED -j ACCEPT

# SNAT/masquerade cho nội bộ ra internet
iptables -t nat -A POSTROUTING -o eth0 -j MASQUERADE
~~~

Những lệnh trên là **minh hoạ khái niệm**, không phải cấu hình production hoàn chỉnh: thiếu nhiều thứ (rate limit, logging, IPv6, interface đúng, persist rule). Khi thử trên server thật, hãy có console khẩn cấp và áp trên staging/giới hạn thời gian (ví dụ {{iptables-apply}} hoặc job tự mở lại rule sau N giây) để không tự khoá ngoài. Lệnh kiểm tra hữu ích: {{iptables -S}} / {{iptables -L -n -v --line-numbers}} (xem rule và counter), {{nft list ruleset}} (nftables), {{conntrack -L | wc -l}} (số mục conntrack), {{sysctl net.netfilter.nf_conntrack_max}}.

Với nftables, ý tưởng tương đương: table {{inet}}/{{ip}} với chain input/forward/output và chain nat prerouting/postrouting; {{nft add rule ...}} / file {{.nft}} nạp bằng {{nft -f}}. Firewalld (RHEL) và ufw (Ubuntu) là lớp quản lý rule: hãy hiểu rule nào được sinh ra bằng {{firewall-cmd --list-all}} hoặc {{ufw show raw}} trước khi sửa trực tiếp, vì đổi trực tiếp có thể bị ghi đè khi reload.

### Rule bị che (shadowed): rule sau không bao giờ khớp

Trong first-match, một rule **bị che hoàn toàn** nếu có rule trước khớp **mọi** packet mà rule đó khớp (tập packet của rule trước chứa tập của rule sau). Khi đó rule sau không bao giờ được đánh giá, dù nó viết đúng.

Hai dạng nguy hiểm:

- **Allow trước, deny sau**: rule {{allow tcp from 0.0.0.0/0 to port 22}} đứng trước {{deny tcp from 10.0.0.5/32 to port 22}}. Deny cụ thể không bao giờ khớp → SSH từ 10.0.0.5 vẫn được phép. Đây là lỗ hổng bảo mật, không phải "rule dư".
- **Deny trước, allow sau**: rule {{deny tcp from 0.0.0.0/0 to port 22}} đứng trước {{allow tcp from 10.0.0.0/24 to port 22}}. Allow cụ thể không bao giờ khớp → không cho ai SSH, kể cả admin. Đây là lỗi "feature chết".

Còn dạng vô hại nhưng nên dọn: {{allow tcp from 10.0.0.0/8}} đứng trước {{allow tcp from 10.1.0.0/16}} (cùng action, rule sau dư thừa). Dù không gây lỗi, nó làm rule set khó đọc và che ý định người viết.

Cách phát hiện: (1) review thủ công theo nguyên tắc cụ thể trước, chung sau, ghi rõ mục đích/owner; (2) dùng công cụ phân tích firewall (firewall analyzer, hoặc script tự viết như bài tập dưới) để kiểm tra bao trùm; (3) bật **counter/log** cho rule để biết rule nào thực sự khớp — rule counter=0 sau nhiều tháng là ứng viên dọn, nhưng phải xác nhận với người phụ trách trước khi xoá (có thể rule chỉ khớp lúc raro). Với firewall lớn, log/đếm hit theo rule là cách duy nhất biết "rule trên giấy" có dùng thật.

### Lỗi hay gặp trên production

1. **Đảo rule**: deny chung trước allow cụ thể, hoặc allow rộng trước deny hẹp.
2. **Sai địa chỉ sau DNAT**: viết rule FORWARD theo IP public thay vì IP nội bộ sau NAT.
3. **Quên stateful**: chỉ cho NEW và không cho ESTABLISHED/RELATED → connection không finish dù rule nhìn đúng.
4. **Policy ACCEPT mặc định**: tưởng đã deny mà thực ra hết rule vẫn ACCEPT.
5. **Bỏ quên IPv6**: rule IPv4 không áp cho IPv6; cần ip6tables/nftables riêng, hoặc tắt IPv6 nếu không dùng.
6. **Không persist**: rule chạy trên RAM, reboot mất; và reload công cụ quản lý có thể ghi đè rule sửa tay.
7. **Log quá nhiều**: log mọi packet làm đầy đĩa và chậm; hãy log deny/rule quan trọng, giới hạn rate.
8. **Nhầm ACCEPT/DROP**: DROP im lặng (client timeout) vs REJECT trả lỗi ngay (debug nhanh nhưng lộ sự tồn tại dịch vụ). Chọn theo mục tiêu bảo mật/UX.

### Ví dụ đời thực (HƯ CẤU)

Công ty HƯ CẤU có gateway firewall ~2.000 rule sau nhiều năm. Audit phát hiện: (a) rule allow SSH từ 0.0.0.0/0:22 đứng trên rule deny SSH từ một mạng quản lý cũ; (b) rule DNAT 443 tới 10.0.10.20 nhưng rule FORWARD ghi public IP:443, nên port forwarding hoạt động bất thường/DROP; (c) 40% rule counter 0 sau 6 tháng. Điều tra: bật counter/log, xem thứ tự rule, đối chiếu sơ đồ kiến trúc và người phụ trách từng rule. Xử lý: đảo lại (deny SSH quản lý trước allow rộng), sửa FORWARD theo IP sau DNAT, thêm log prefix cho deny quan trọng, dọn rule không hit sau khi xác nhận, test trên staging. Kết quả: SSH brute force từ internet giảm mạnh, port forwarding ổn định, rule còn ~800 sau dọn, audit pass. Bài học: thứ tự rule và địa chỉ sau NAT là hai nguồn lỗi chiếm phần lớn sự cố "firewall cấu hình đúng nhưng không hành xử đúng".

### Trả lời mẫu khi phỏng vấn

Em mô tả firewall như một danh sách rule đánh giá top-down, first-match, với default deny. Packet được so protocol, IP/port theo CIDR và trạng thái connection; khớp rule đầu thì dừng. Stateful dùng conntrack để cho ESTABLISHED/RELATED tự qua, nhờ vậy không phải viết rule cho mọi port tạm. NAT có hai hướng: SNAT/masquerade đổi nguồn khi ra internet, DNAT đổi đích cho port forwarding; DNAT xảy ra ở PREROUTING trước routing, SNAT ở POSTROUTING sau routing, nên rule filter FORWARD phải viết theo địa chỉ sau DNAT. Rule bị che khi rule trước khớp bao trùm rule sau và cùng lúc làm rule sau không bao giờ đánh giá; nếu action khác thì có thể là lỗ hổng allow-deny hoặc feature allow-deny chết. Em xử lý bằng rule cụ thể trước, default drop, log/counter, review định kỳ và test staging; với firewall lớn, đo counter theo rule để dọn rule dư.

### Liên hệ phỏng vấn

Interviewer hay hỏi tiếp: tại sao rule cụ thể phải đứng trước, khác nhau ACCEPT/DROP/REJECT, stateful có giới hạn gì (conntrack table), SNAT/DNAT khác gì và hook nào, vì sao rule FORWARD dùng địa chỉ sau DNAT, và làm sao phát hiện rule shadowed. Hai bài tập dưới đây là bạn tự viết bộ đánh giá rule (CIDR, port, protocol, first-match, default deny) và phát hiện rule bị che.

> Senior tip: Với firewall sản xuất, hãy coi mỗi rule là một cam kết vận hành: ghi purpose/owner/ngày review, bật counter, và đặt cảnh báo khi rule quan trọng không có traffic hoặc khi policy mặc định không phải drop. Thay vì chỉ "đóng cửa", hãy đo cửa nào thực sự được dùng.
`,
  exercises: [
    {
      title: 'Đánh giá packet theo ordered rules (first-match, default deny)',
      prompt: 'Viết hàm {{evaluate(Packet p, List<Rule> rules)}} trả về "{{allow}}" nếu packet khớp rule {{allow}} đầu tiên, "{{deny}}" nếu khớp rule {{deny}} đầu tiên, và "{{deny}}" nếu không khớp rule nào (default deny).\n\nĐiều kiện rule: {{proto}} (null/trong = mọi protocol), {{srcCidr}}/{{dstCidr}} (null/trong = mọi IP), {{sport}}/{{dport}} dạng số đơn ("22") hoặc dải "8080-8090" (null/trong = mọi port). CIDR chỉ IPv4 dạng A.B.C.D/0–32. So sánh protocol không phân biệt hoa thường.\n\nGợi ý: viết helper {{cidrContains}} (parse IPv4 thành long, mask theo prefix) và {{portContains}}; duyệt rules theo thứ tự, trả action khi khớp.',
      starter: `class FwRule {
    static final class Packet {
        final String proto, srcIp, dstIp;
        final int sport, dport;
        Packet(String proto, String srcIp, String dstIp, int sport, int dport) {
            this.proto = proto;
            this.srcIp = srcIp;
            this.dstIp = dstIp;
            this.sport = sport;
            this.dport = dport;
        }
    }

    static final class Rule {
        final String action, proto, srcCidr, dstCidr, sport, dport;
        Rule(String action, String proto, String srcCidr, String dstCidr, String sport, String dport) {
            this.action = action;
            this.proto = proto;
            this.srcCidr = srcCidr;
            this.dstCidr = dstCidr;
            this.sport = sport;
            this.dport = dport;
        }
    }

    static String evaluate(Packet p, List<Rule> rules) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.util.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(String expected, String actual) {
        if (!expected.equals(actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static FwRule.Packet pkt(String proto, String src, String dst, int sport, int dport) {
        return new FwRule.Packet(proto, src, dst, sport, dport);
    }
    static FwRule.Rule rule(String action, String proto, String src, String dst, String sport, String dport) {
        return new FwRule.Rule(action, proto, src, dst, sport, dport);
    }
    public static void main(String[] args) {
        check("specific allow before general deny", () -> {
            List<FwRule.Rule> rules = List.of(
                rule("allow", "tcp", "10.0.0.0/24", null, null, "22"),
                rule("deny", "tcp", "0.0.0.0/0", null, null, "22"));
            eq("allow", FwRule.evaluate(pkt("tcp", "10.0.0.5", "10.0.0.20", 40000, 22), rules));
        });

        check("general deny beats nothing later", () -> {
            List<FwRule.Rule> rules = List.of(
                rule("deny", "tcp", "0.0.0.0/0", null, null, "22"),
                rule("allow", "tcp", "10.0.0.0/24", null, null, "22"));
            eq("deny", FwRule.evaluate(pkt("tcp", "10.0.0.5", "10.0.0.20", 40000, 22), rules));
        });

        check("default deny when no rule matches", () -> {
            List<FwRule.Rule> rules = List.of(rule("allow", "tcp", "0.0.0.0/0", null, null, "443"));
            eq("deny", FwRule.evaluate(pkt("icmp", "203.0.113.5", "10.0.0.20", 0, 0), rules));
        });

        check("port range allow", () -> {
            List<FwRule.Rule> rules = List.of(rule("allow", "tcp", "0.0.0.0/0", null, null, "8080-8090"));
            eq("allow", FwRule.evaluate(pkt("tcp", "203.0.113.5", "10.0.0.20", 40000, 8085), rules));
        });

        check("port range edge outside denied by default", () -> {
            List<FwRule.Rule> rules = List.of(rule("allow", "tcp", "0.0.0.0/0", null, null, "8080-8090"));
            eq("deny", FwRule.evaluate(pkt("tcp", "203.0.113.5", "10.0.0.20", 40000, 8091), rules));
        });

        check("protocol mismatch does not match", () -> {
            List<FwRule.Rule> rules = List.of(rule("allow", "udp", "0.0.0.0/0", null, null, "53"));
            eq("deny", FwRule.evaluate(pkt("tcp", "203.0.113.5", "10.0.0.20", 40000, 53), rules));
        });

        check("destination CIDR narrows", () -> {
            List<FwRule.Rule> rules = List.of(rule("allow", "tcp", "0.0.0.0/0", "10.0.10.0/24", null, "443"));
            eq("allow", FwRule.evaluate(pkt("tcp", "203.0.113.5", "10.0.10.7", 40000, 443), rules));
            eq("deny", FwRule.evaluate(pkt("tcp", "203.0.113.5", "10.0.11.7", 40000, 443), rules));
        });

        check("specific deny before specific allow same port", () -> {
            List<FwRule.Rule> rules = List.of(
                rule("deny", "tcp", "10.0.0.5/32", null, null, "22"),
                rule("allow", "tcp", "10.0.0.0/24", null, null, "22"));
            eq("deny", FwRule.evaluate(pkt("tcp", "10.0.0.5", "10.0.0.20", 40000, 22), rules));
            eq("allow", FwRule.evaluate(pkt("tcp", "10.0.0.6", "10.0.0.20", 40000, 22), rules));
        });

        check("any protocol and any port rules", () -> {
            List<FwRule.Rule> rules = List.of(rule("allow", null, null, null, null, null));
            eq("allow", FwRule.evaluate(pkt("udp", "203.0.113.5", "10.0.0.20", 1, 65535), rules));
        });

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class FwRule {
    static final class Packet {
        final String proto, srcIp, dstIp;
        final int sport, dport;
        Packet(String proto, String srcIp, String dstIp, int sport, int dport) {
            this.proto = proto;
            this.srcIp = srcIp;
            this.dstIp = dstIp;
            this.sport = sport;
            this.dport = dport;
        }
    }

    static final class Rule {
        final String action, proto, srcCidr, dstCidr, sport, dport;
        Rule(String action, String proto, String srcCidr, String dstCidr, String sport, String dport) {
            this.action = action;
            this.proto = proto;
            this.srcCidr = srcCidr;
            this.dstCidr = dstCidr;
            this.sport = sport;
            this.dport = dport;
        }
    }

    static String evaluate(Packet p, List<Rule> rules) {
        if (rules != null) {
            for (Rule r : rules) {
                if (matches(r, p)) return r.action;
            }
        }
        return "deny";
    }

    static boolean matches(Rule r, Packet p) {
        if (r.proto != null && !r.proto.equalsIgnoreCase(p.proto)) return false;
        if (!cidrContains(r.srcCidr, p.srcIp)) return false;
        if (!cidrContains(r.dstCidr, p.dstIp)) return false;
        if (!portContains(r.sport, p.sport)) return false;
        if (!portContains(r.dport, p.dport)) return false;
        return true;
    }

    static boolean cidrContains(String cidr, String ip) {
        if (cidr == null || cidr.isEmpty()) return true;
        String[] parts = cidr.split("/");
        long ipLong = toLong(ip);
        long mask = parts.length == 1 ? -1L : maskOf(Integer.parseInt(parts[1]));
        return (ipLong & mask) == (toLong(parts[0]) & mask);
    }

    static long toLong(String ip) {
        String[] o = ip.split("[.]");
        if (o.length != 4) throw new IllegalArgumentException("bad ip: " + ip);
        long v = 0;
        for (String s : o) v = (v << 8) | Long.parseLong(s);
        return v;
    }

    static long maskOf(int prefix) {
        if (prefix <= 0) return 0L;
        if (prefix >= 32) return -1L;
        return (-1L << (32 - prefix)) & 0xFFFFFFFFL;
    }

    static boolean portContains(String spec, int port) {
        if (spec == null || spec.isEmpty()) return true;
        String[] parts = spec.split("-");
        int lo = Integer.parseInt(parts[0]);
        int hi = parts.length == 1 ? lo : Integer.parseInt(parts[1]);
        return port >= lo && port <= hi;
    }
}`,
      hints: [
        'Duyệt rules theo đúng thứ tự truyền vào; rule đầu khớp thì trả action, không xét tiếp.',
        'CIDR: chuyển IP thành long 32 bit, mask theo prefix, so (ip & mask) với (network & mask).',
        'Port: null là mọi port; nếu có dấu "-" thì lấy min/max, nếu không là một port.'
      ],
      explain: `Lỗi hay gặp: bỏ qua default deny và trả null khi không khớp; hoặc kiểm tra port sau protocol nên rule UDP sai. CIDR phải so bit mask, không so chuỗi, vì "10.0.0.0/8" chứa 10.255.255.255 còn "10.0.0.0/24" chỉ 10.0.0.0–10.0.0.255. Nếu rule có action lạ (không phải allow/deny), hãy coi là dữ liệu sai hoặc chỉ accept hai giá trị; trong bài này giả định action đúng.

Với firewall thật, thứ tự rule thường do công cụ quản lý sinh ra (firewalld/ufw) nên không luôn dễ đọc; hãy export và đọc danh sách hiệu lực, đừng tin cấu hình file nguồn nếu có thể. Và nhớ IPv6 cần rule riêng nếu không tắt IPv6.
`
    },
    {
      title: 'Phát hiện rule bị che hoàn toàn (shadowed)',
      prompt: 'Viết {{shadowedIndices(List<Rule> rules)}} trả về danh sách **số thứ tự 1-based** (tăng dần) của các rule bị che hoàn toàn bởi **một rule đứng trước nó**. Rule i bị che nếu tồn tại j < i sao cho rule j khớp **mọi** packet mà rule i khớp (tập packet của j chứa tập của i), **bất kể action**. Khi đó i không bao giờ được đánh giá.\n\nDữ liệu rule như bài trước: {{proto}} null = mọi protocol; {{srcCidr}}/{{dstCidr}} null = mọi IP, dạng CIDR IPv4; {{sport}}/{{dport}} null = mọi port, hoặc "22", hoặc "8080-8090".\n\nGợi ý: viết helper kiểm tra CIDR bao trùm (prefix nhỏ hơn hoặc bằng và network chứa) và dải port bao trùm (min ≤ min, max ≥ max); rồi với mỗi i duyệt j < i.',
      starter: `class RuleShadow {
    static final class Rule {
        final String action, proto, srcCidr, dstCidr, sport, dport;
        Rule(String action, String proto, String srcCidr, String dstCidr, String sport, String dport) {
            this.action = action;
            this.proto = proto;
            this.srcCidr = srcCidr;
            this.dstCidr = dstCidr;
            this.sport = sport;
            this.dport = dport;
        }
    }

    static List<Integer> shadowedIndices(List<Rule> rules) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.util.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static RuleShadow.Rule rule(String action, String proto, String src, String dst, String sport, String dport) {
        return new RuleShadow.Rule(action, proto, src, dst, sport, dport);
    }
    public static void main(String[] args) {
        check("allow-all before deny-specific hides deny", () -> {
            List<RuleShadow.Rule> rules = List.of(
                rule("allow", null, null, null, null, null),
                rule("deny", "tcp", "10.0.0.0/8", null, null, "22"));
            eq(List.of(2), RuleShadow.shadowedIndices(rules));
        });

        check("deny-all before allow-specific hides allow", () -> {
            List<RuleShadow.Rule> rules = List.of(
                rule("deny", null, null, null, null, null),
                rule("allow", "tcp", "10.0.0.0/8", null, null, "22"));
            eq(List.of(2), RuleShadow.shadowedIndices(rules));
        });

        check("redundant narrower allow behind allow", () -> {
            List<RuleShadow.Rule> rules = List.of(
                rule("allow", "tcp", "10.0.0.0/8", null, null, null),
                rule("allow", "tcp", "10.1.0.0/16", null, null, null),
                rule("allow", "tcp", "10.0.0.0/8", null, null, "22"));
            eq(List.of(2, 3), RuleShadow.shadowedIndices(rules));
        });

        check("overlapping but not contained is not shadowed", () -> {
            List<RuleShadow.Rule> rules = List.of(
                rule("allow", "tcp", "10.0.0.0/16", null, null, null),
                rule("allow", "tcp", "11.0.0.0/16", null, null, null));
            eq(List.of(), RuleShadow.shadowedIndices(rules));
        });

        check("port range containment", () -> {
            List<RuleShadow.Rule> rules = List.of(
                rule("allow", "tcp", null, null, null, "8000-9000"),
                rule("allow", "tcp", null, null, null, "8080-8090"));
            eq(List.of(2), RuleShadow.shadowedIndices(rules));
        });

        check("port ranges not contained are not shadowed", () -> {
            List<RuleShadow.Rule> rules = List.of(
                rule("allow", "tcp", null, null, null, "8000-8500"),
                rule("allow", "tcp", null, null, null, "8600-9000"));
            eq(List.of(), RuleShadow.shadowedIndices(rules));
        });

        check("protocol containment", () -> {
            List<RuleShadow.Rule> rules = List.of(
                rule("allow", null, null, null, null, null),
                rule("allow", "udp", null, null, null, null));
            eq(List.of(2), RuleShadow.shadowedIndices(rules));
        });

        check("destination CIDR containment", () -> {
            List<RuleShadow.Rule> rules = List.of(
                rule("allow", "tcp", null, "0.0.0.0/0", null, null),
                rule("allow", "tcp", null, "10.0.10.0/24", null, null));
            eq(List.of(2), RuleShadow.shadowedIndices(rules));
        });

        check("specific deny first then allow general is not shadowed", () -> {
            List<RuleShadow.Rule> rules = List.of(
                rule("deny", "tcp", "10.0.0.5/32", null, null, "22"),
                rule("allow", "tcp", "10.0.0.0/24", null, null, "22"));
            eq(List.of(), RuleShadow.shadowedIndices(rules));
        });

        check("any-protocol rule hides icmp and tcp deny", () -> {
            List<RuleShadow.Rule> rules = List.of(
                rule("allow", null, null, null, null, null),
                rule("deny", "icmp", null, null, null, null),
                rule("deny", "tcp", "10.0.0.0/8", null, null, "22"));
            eq(List.of(2, 3), RuleShadow.shadowedIndices(rules));
        });

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class RuleShadow {
    static final class Rule {
        final String action, proto, srcCidr, dstCidr, sport, dport;
        Rule(String action, String proto, String srcCidr, String dstCidr, String sport, String dport) {
            this.action = action;
            this.proto = proto;
            this.srcCidr = srcCidr;
            this.dstCidr = dstCidr;
            this.sport = sport;
            this.dport = dport;
        }
    }

    static List<Integer> shadowedIndices(List<Rule> rules) {
        List<Integer> out = new ArrayList<>();
        for (int i = 0; i < rules.size(); i++) {
            for (int j = 0; j < i; j++) {
                if (covers(rules.get(j), rules.get(i))) {
                    out.add(i + 1);
                    break;
                }
            }
        }
        return out;
    }

    static boolean covers(Rule a, Rule b) {
        if (a.proto != null && b.proto != null && !a.proto.equalsIgnoreCase(b.proto)) return false;
        if (!cidrContains(a.srcCidr, b.srcCidr)) return false;
        if (!cidrContains(a.dstCidr, b.dstCidr)) return false;
        if (!portContains(a.sport, b.sport)) return false;
        if (!portContains(a.dport, b.dport)) return false;
        return true;
    }

    static boolean cidrContains(String a, String b) {
        if (a == null || a.isEmpty()) return true;
        if (b == null || b.isEmpty()) return false;
        String[] pa = a.split("/"), pb = b.split("/");
        int paPrefix = pa.length == 1 ? 32 : Integer.parseInt(pa[1]);
        int pbPrefix = pb.length == 1 ? 0 : Integer.parseInt(pb[1]);
        if (paPrefix > pbPrefix) return false;
        long aNet = toLong(pa[0]) & maskOf(paPrefix);
        long bNet = toLong(pb[0]) & maskOf(pbPrefix);
        return (bNet & maskOf(paPrefix)) == aNet;
    }

    static long toLong(String ip) {
        String[] o = ip.split("[.]");
        if (o.length != 4) throw new IllegalArgumentException("bad ip: " + ip);
        long v = 0;
        for (String s : o) v = (v << 8) | Long.parseLong(s);
        return v;
    }

    static long maskOf(int prefix) {
        if (prefix <= 0) return 0L;
        if (prefix >= 32) return -1L;
        return (-1L << (32 - prefix)) & 0xFFFFFFFFL;
    }

    static boolean portContains(String a, String b) {
        if (a == null || a.isEmpty()) return true;
        long[] ra = range(a), rb = range(b);
        return ra[0] <= rb[0] && ra[1] >= rb[1];
    }

    static long[] range(String spec) {
        if (spec == null || spec.isEmpty()) return new long[]{0, 65535};
        String[] parts = spec.split("-");
        long lo = Long.parseLong(parts[0]);
        long hi = parts.length == 1 ? lo : Long.parseLong(parts[1]);
        return new long[]{lo, hi};
    }
}`,
      hints: [
        'Rule i bị che nếu có j < i với j bao trùm i; action không quan trọng cho định nghĩa "không bao giờ đánh giá".',
        'CIDR bao trùm: prefix(j) <= prefix(i) và network(j) chứa network(i) (so sau khi apply mask của j).',
        'Port: null/điền là any; so min/max của dải, đừng so từng port.'
      ],
      explain: `Điểm dễ sai là nhầm "overlap" với "bao trùm". 10.0.0.0/16 và 11.0.0.0/16 chồng lấn không có (chúng rời nhau), còn 10.0.0.0/24 nằm trong 10.0.0.0/16 thì bị che. Nếu rule sau có action khác và vẫn bị bao trùm, nó vẫn là bug: deny sau allow-all là lỗ hổng, allow sau deny-all là feature chết. Vì vậy định nghĩa bài tập không yêu cầu cùng action.

Trong thực tế, công cụ firewall có thể không báo rule chết nếu nó chỉ kiểm tra action giống nhau, nên hãy xác nhận với team và bật counter/log trước khi xoá. Một rule counter=0 có thể chỉ là rule dùng rất ít, không phải dư thừa.
`
    }
  ],
  check: [
    {
      q: 'Chain INPUT có rule 1: allow tcp từ 10.0.0.0/8 tới port 22, rule 2: deny tcp từ 0.0.0.0/0 tới port 22. SSH từ 10.0.0.5:22 được xử lý thế nào?',
      options: [
        'ALLOW vì khớp rule 1 trước, rule 2 không được xét',
        'DENY vì rule 2 là deny nên mạnh hơn rule 1',
        'DENY vì mọi SSH từ internet đều deny',
        'ALLOW nhưng chỉ khi conntrack có ESTABLISHED'
      ],
      answer: 0,
      explain: 'First-match: packet khớp rule 1 (allow) nên dừng; rule 2 không được xét. Nếu đảo order, 10.0.0.5 sẽ bị deny. ESTABLISHED/RELATED không cần vì đây là packet NEW mới.'
    },
    {
      q: 'Khi nào dùng SNAT (source NAT) và khi nào dùng DNAT (destination NAT)?',
      options: [
        'SNAT đổi IP đích khi ra internet; DNAT đổi IP nguồn khi vào',
        'SNAT đổi IP nguồn (thường ra internet/internal); DNAT đổi IP đích (port forwarding/internal)',
        'Cả hai chỉ đổi port, không đổi IP',
        'SNAT dùng cho inbound, DNAT dùng cho outbound'
      ],
      answer: 1,
      explain: 'SNAT = source NAT, đổi nguồn (masquerade khi ra ngoài). DNAT = destination NAT, đổi đích (port forwarding). Chúng không phải đảo ngược nhau như options 0/3.'
    },
    {
      q: 'Rule "allow tcp from 0.0.0.0/0 to port 22" đứng trước rule "deny tcp from 10.0.0.5/32 to port 22". Điều gì xảy ra?',
      options: [
        'Rule deny chạy trước và chặn 10.0.0.5',
        'Hai rule xung đột và firewall ném lỗi',
        'Rule deny chỉ áp cho IPv6',
        'Rule deny không bao giờ khớp vì allow-all đứng trước; SSH từ 10.0.0.5 vẫn được phép (lỗ hổng)'
      ],
      answer: 3,
      explain: 'First-match: allow-all khớp mọi SSH và dừng, nên deny sau không bao giờ được đánh giá. Đây là ví dụ classic rule bị che gây lỗ hổng; cần đặt deny cụ thể trước allow rộng.'
    }
  ],
  related: ['sysadmin-013', 'sysadmin-009', 'aws-038'],
  tags: ['firewall', 'NAT', 'first-match', 'default-deny', 'stateful'],
  refs: [
    {
      type: 'doc',
      title: 'nftables Wiki — Introduction',
      url: 'https://wiki.nftables.org/wiki-nftables/index.php/Introduction'
    },
    {
      type: 'doc',
      title: 'Netfilter project — nftables documentation',
      url: 'https://wiki.nftables.org/wiki-nftables/index.php/Main_Page'
    },
    {
      type: 'doc',
      title: 'AWS VPC — Security groups for your VPC',
      url: 'https://docs.aws.amazon.com/vpc/latest/userguide/security-groups.html'
    }
  ]
},
{
  id: 'lesson-sysadmin-008',
  track: 'sysadmin',
  order: 8,
  title: 'Đọc log và phát hiện brute-force: auth.log, Event 4625, cửa sổ thời gian và fail2ban',
  level: 'mid',
  minutes: 30,
  goals: [
    'Đọc dòng log SSH/Active Directory/Windows Event 4625 để lấy thời gian, IP, người dùng và kết quả đăng nhập',
    'Giải thích brute-force, credential stuffing và password spraying, và vì sao ngưỡng theo IP/ứng/user khác nhau',
    'Đếm lỗi trong cửa sổ trượt (sliding window) và trả danh sách IP cần chặn, tránh lỗi fixed bucket',
    'Cấu hình và vận hành fail2ban (filter, maxretry, findtime, bantime, ignoreip) trong khi không chặn oan người dùng hợp lệ'
  ],
  body: `### Log là gì và vì sao log là bằng chứng đầu tiên

**Tóm tắt:** Log (nhật ký) là chuỗi sự kiện có thời gian, máy chủ, tiến trình và nội dung. Khi có sự cố hoặc bị tấn công, log giúp trả lời ai/when/from where/what đã xảy ra. Với đăng nhập SSH, log cho thấy **thất bại** hay **thành công**, từ **địa chỉ IP nào**, **port nào**, **tên người dùng nào**. Brute-force là thử nhiều mật khẩu/người dùng để lấy quyền; fail2ban là công cụ đọc log và tự chặn IP sau nhiều lỗi. Nhưng log chỉ hữu ích nếu đọc đúng định dạng, đúng đồng hồ và hiểu giới hạn của việc chặn theo IP.

Hình dung log như nhật ký bảo vệ toà nhà: mỗi người ra vào có giờ, cửa, thẻ, kết quả cho/từ chối. Bạn không chỉ đếm "nhiều lần từ chối" mà cần biết ai, từ đâu, trong khoảng thời gian nào, và sau đó có ai vào thành công.

### auth.log, /var/log/secure và Windows Event 4625

Trên Linux, sshd thường ghi log qua syslog/journald:
- Ubuntu/Debian: {{/var/log/auth.log}} (và {{/var/log/auth.log.1}} sau rotation).
- RHEL/CentOS/Rocky: {{/var/log/secure}}.
- Journald: {{journalctl -u ssh}} (Ubuntu) hoặc {{journalctl -u sshd}} (RHEL), hoặc {{journalctl -t sshd}}. Nếu log không nằm trong file, dùng journald; bật lưu trữ bền ({{/var/log/journal}}) nếu cần xem sau reboot.

Dòng mẫu (định dạng syslog cũ, **không có năm**):

~~~text
Jan 15 10:00:01 web01 sshd[1234]: Failed password for invalid user admin from 203.0.113.10 port 51234 ssh2
Jan 15 10:00:05 web01 sshd[1234]: Accepted password for alice from 198.51.100.7 port 51240 ssh2
Jan 15 10:00:09 web01 sshd[1234]: Invalid user bob from 203.0.113.10 port 51240 ssh2
~~~

Trường quan trọng: timestamp, hostname, {{sshd[pid]}}, loại sự kiện ({{Failed password}}, {{Accepted password}}, {{Invalid user}}), user (có thể là "invalid user"), IP nguồn, port nguồn, và phiên SSH (ssh2). {{Invalid user}} thường là thử tên không tồn tại — vẫn là dấu hiệu thử nghiệm, nên đếm cùng {{Failed password}} nếu filter của bạn khớp.

Windows Server: Security log có **Event 4625** (logon thất bại) và **4624** (logon thành công). Event 4625 có các trường như Target/Account Name, Logon Type, Status/Sub Status, IpAddress, Port, Workstation Name; 4624 có Logon Type và Source Network Address. Logon Type 3 (Network) và 10 (RemoteInteractive/RDP) được dùng cho các loại truy cập khác nhau; đừng gộp mọi loại như một. Xem log bằng Event Viewer hoặc {{wevtutil qe Security /q:"*[System[(EventID=4625)]]" /c:50 /rd:true /f:text}} (cần quyền Administrator; query có thể chậm trên log lớn). Bật Advanced Audit Policy (Logon/Logoff) nếu cần các sự kiện này.

Lưu ý năm và múi giờ: syslog cũ chỉ có "Jan 15 10:00:01", không có năm; khi so sánh log qua nhiều năm hoặc parse bằng code, phải suy ra năm (và cẩn thận ngày 1 tháng 1) hoặc dùng log có timestamp đầy đủ ({{journalctl -o short-iso}} cho ISO, hoặc collector thêm timestamp). Đồng hồ phải đồng bộ (chrony/NTP): nếu server A nhanh 5 phút và server B chậm 5 phút, cửa sổ "10 phút" của bạn sẽ sai khi gộp log từ nhiều máy. Log collect thêm trễ (network/agent) nên dùng timestamp sự kiện nếu có, không chỉ thời gian agent nhận.

### Brute-force, credential stuffing và password spraying

**Brute-force** thử nhiều tổ hợp mật khẩu cho một tài khoản (hoặc nhiều tài khoản) cho đến khi đúng. **Credential stuffing** dùng username/password bị lộ từ vụ việc khác để thử lại trên service khác (có tệp credential lớn, mỗi lần thường chỉ một thử). **Password spraying** dùng một vài mật khẩu phổ biến để thử trên nhiều tài khoản, tránh vượt ngưỡng khóa tài khoản của từng user. Cơ chế phòng chống khác nhau: brute-force theo tài khoản cần limit/lock; spraying theo IP/service cần rate limit tổng và phát hiện mẫu; stuffing cần kiểm tra credential đã lộ và MFA.

**Fail2ban** là công cụ reactive: đọc log (file hoặc journald), chạy filter regex, đếm sự kiện khớp trong **findtime**; nếu đạt **maxretry** thì gọi **action** để chặn IP (thường thêm rule firewall/iptables/nftables/ufw) trong **bantime**. Cấu hình mẫu (ý tưởng, chỉnh theo hệ thống):

~~~text
[sshd]
enabled = true
port = ssh
filter = sshd
logpath = /var/log/auth.log
maxretry = 5
findtime = 10m
bantime = 1h
ignoreip = 127.0.0.1/8 10.0.0.0/8 198.51.100.7
~~~

Với journald, fail2ban có thể dùng {{backend = systemd}} và {{journalmatch = _SYSTEMD_UNIT=ssh.service}} (tên unit có thể khác; kiểm tra {{systemctl status ssh}}/{{sshd}}). {{ignoreip}} nên chứa subnet quản trị/IP static của bạn, nhưng đừng dùng 0.0.0.0/0. Kiểm tra đang chạy: {{fail2ban-client status sshd}}; ban/unban thử: {{fail2ban-client set sshd banip 203.0.113.10}} và {{unbanip}}. Bật logging của fail2ban và theo dõi số IP đang bị ban; ban quá nhiều/cục bộ có thể ảnh hưởng khách hàng (NAT/CGNAT).

Ngưỡng không phải phép màu: 5 lỗi/10 phút có thể là người dùng nhập sai 5 lần, hoặc một script; 5 lỗi/1 phút từ nhiều IP là dấu hiệu phân tán. Vì vậy dùng thêm: rate limit ở app/gateway, MFA, CAPTCHA, cảnh báo theo mẫu (nhiều user khác nhau từ một IP = spraying; nhiều IP cùng user = brute-force tập trung), và không chỉ dựa vào IP.

### Cửa sổ trượt và cách đếm đúng

Nếu bạn đếm theo **cửa sổ cố định** (ví dụ mỗi phút một bucket), attacker có thể làm 4 lỗi trong phút 1 và 4 lỗi trong phút 2, mỗi bucket dưới ngưỡng 5, nhưng tổng 8 lỗi trong 2 phút. **Cửa sổ trượt** xét mọi khoảng liên tiếp dài T (hoặc mọi tập con trong T), nên bắt được trường hợp này. Cài đặt đơn giản: với mỗi IP, giữ danh sách thời điểm lỗi đã sắp xếp; với mỗi mốc thời gian, đếm số lỗi trong khoảng [t-T, t]; nếu >= maxretry thì chặn. Hai con trỏ (two pointers) làm O(n) theo số sự kiện của IP.

Bẫy: dùng {{LocalDateTime}}/giờ địa phương dễ sai khi đổi DST hoặc giữa server/timezone; với log phân tán hãy dùng UTC/Instant. Log cũ thiếu năm có thể parse thành năm hiện tại, làm sai thứ tự thời gian. Log được nén/rotate ({{.gz}}) thì phải đọc đúng file; log mất hoặc agent không ship có thể khiến bạn không thấy lỗi. Log injection: username/field chứa newline có thể bị dùng thêm dòng giả; parser nên tách theo cấu trúc và giới hạn độ dài, không tin nội dung user là dữ liệu an toàn.

### Lỗi hay gặp khi phân tích log và chặn

1. **Không đồng bộ thời gian** → cửa sổ sai, bỏ lỡ hoặc chặn nhầm.
2. **Fixed bucket** thay vì sliding window → né ngưỡng.
3. **Chỉ đếm theo IP** nhưng tấn công phân tán nhiều IP (botnet) → không chặn được; chỉ đếm theo user thì dễ DoS người dùng hợp lệ. Cần nhiều góc nhìn + rate limit/MFA.
4. **NAT/CGNAT/office proxy**: nhiều người dùng chung một IP; chặn IP có thể ảnh hưởng hàng nghìn khách. Dùng {{ignoreip}}/allowlist, cảnh báo thay vì chặn, hoặc giới hạn theo user/device.
5. **IPv6**: attacker đổi địa chỉ trong cùng một /64; chặn từng IPv6 rất yếu, chặn cả /64 có thể ảnh hưởng nhiều khách. Cân nhắc policy theo prefix và giám sát.
6. **Regex filter quá chặt/lỏng**: bỏ sót {{Invalid user}}, keyboard-interactive, hoặc khớp nhầm log khác; test filter trên mẫu log thật (cả thành công và thất bại).
7. **Bỏ qua login thành công sau nhiều lỗi** → có thể tài khoản đã bị chiếm; phải điều tra/reset/revoke session, không chỉ chặn IP.
8. **Log thiếu**: sshd {{LogLevel}} thấp, firewall chặn trước khi tới sshd, hoặc log không persistent; kiểm tra nguồn log trước khi kết luận "không có tấn công".
9. **Chặn rồi quên**: ban dài/trơn, không review, không tự unban, hoặc fail2ban lỗi sau reboot; theo dõi và có cách gỡ tay.

### Ví dụ đời thực (HƯ CẤU)

Công ty HƯ CẤU có 200 server Linux, một pool IP NAT cho văn phòng (CGNAT) và vài server SSH nội bộ. Một ngày, fail2ban bật maxretry 5/findtime 10m; log cho thấy IP 203.0.113.10 có 38 lỗi trong 6 phút và bị ban 1 giờ. Nhưng vài phút sau, nhiều người trong văn phòng không đăng nhập được SSH, vì IP NAT chung bị ban (false positive). Đồng thời, tấn công phân tán từ ~80 IP mỗi IP 2–3 lỗi trong 10 phút không bị chặn. Điều tra: xem {{fail2ban-client status sshd}}, log fail2ban, danh sách IP bị ban, và log ứng dụng để thấy NAT/CGNAT; kiểm tra đồng hồ ({{chronyc tracking}}) và timezone. Xử lý: thêm IP/subnet văn phòng vào ignoreip hoặc dùng allowlist, đổi chiến lược theo user/device cho nhánh nội bộ, thêm rate limit/gateway và MFA cho SSH/RDP, tăng cảnh báo cho nhiều IP cùng user và nhiều user cùng IP, và đặt bantime có review. Kết quả: SSH nội bộ ổn định, tấn công phân tán được giảm nhờ rate limit/MFA (không chỉ chặn IP), và quy trình review ban hàng ngày. Bài học: "chặn IP" chỉ một lớp; hiểu ai đang dùng IP và tấn công đến từ đâu là điều kiện để chặn đúng.

### Trả lời mẫu khi phỏng vấn

Em đọc log SSH theo dòng: lấy timestamp, IP nguồn, user và trạng thái (Failed/Accepted/Invalid user), chuẩn hóa về UTC và đồng bộ thời gian. Brute-force tôi đếm theo cửa sổ trượt cho mỗi IP (và theo user khi cần), dùng maxretry/findtime; fixed bucket dễ bị né nên không dùng. Fail2ban đọc log qua regex, đếm trong findtime, ban trong bantime, với ignoreip cho subnet quản trị/NAT an toàn; tôi kiểm tra status/ban và log fail2ban. Tôi phân biệt brute-force, credential stuffing và password spraying, và dùng thêm rate limit/MFA vì tấn công phân tán hoặc NAT có thể làm chặn IP gây ảnh hưởng khách. Quan trọng: login thành công sau nhiều lỗi là tín hiệu compromize, phải điều tra/reset/revoke, không chỉ chặn IP.

### Liên hệ phỏng vấn

Interviewer hay hỏi tiếp: phân biệt failed/successful/invalid user, sao dùng sliding window, sao NAT/CGNAT làm chặn IP rắc rối, IPv6 /64, làm sao phát hiện credential spraying (nhiều user, ít password) và success-after-failure, fail2ban cấu hình/trả lời khi ban oan, và log có năm/múi giờ thế nào. Hai bài tập dưới đây là bạn tự parse log, đếm trong cửa sổ trượt và phát hiện IP có login thành công sau nhiều lỗi.

> Senior tip: Hãy đặt log vào một ngữ cảnh: log SSH chỉ là một nguồn; kết hợp với netflow/firewall log, EDR endpoint, và cảnh báo ứng dụng (thử sai theo user/IP). Và luôn có "kill switch"/quy trình gỡ ban khi nghi oan, vì IP không phải người dùng.
`,
  exercises: [
    {
      title: 'Đếm lỗi SSH theo IP trong cửa sổ trượt và trả IP cần chặn',
      prompt: 'Viết {{blockedIps(List<String> lines, int windowMinutes, int threshold)}} trả danh sách IP (chuỗi, sắp xếp tăng dần) có **tối thiểu {{threshold}} lần "Failed password"** trong **bất kỳ cửa sổ liền mạch nào dài {{windowMinutes}} phút**. Không có cửa sổ nào đạt thì danh sách rỗng.\n\nMỗi dòng có dạng: {{2025-01-15T10:00:01Z web01 sshd[1234]: Failed password for invalid user admin from 203.0.113.10 port 51234 ssh2}} hoặc {{... Accepted password for alice from 198.51.100.7 port 51240 ssh2}}. Timestamp là ISO-8601 có Z (dùng {{Instant.parse}}). Chỉ đếm dòng chứa "Failed password" (kể cả "Invalid user"); dòng "Accepted password" không tính là thất bại. IP nằm sau " from " và trước " port ". Nếu không có dòng hợp lệ hoặc threshold <= 0 thì trả danh sách rỗng.\n\nGợi ý: nhóm thời điểm lỗi theo IP, sắp xếp, rồi dùng hai con trỏ để kiểm tra mọi cửa sổ trượt.',
      starter: `import java.time.Instant;
import java.util.*;

class BruteForce {
    static List<String> blockedIps(List<String> lines, int windowMinutes, int threshold) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.time.Instant;
import java.util.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static String log(String iso, String msg, String ip) {
        return iso + " web01 sshd[1234]: " + msg + " from " + ip + " port 51234 ssh2";
    }
    public static void main(String[] args) {
        check("five failures in window are blocked", () -> {
            List<String> lines = new ArrayList<>();
            for (int i = 0; i < 5; i++) lines.add(log("2025-01-15T10:0" + i + ":00Z", "Failed password for invalid user admin", "203.0.113.10"));
            eq(List.of("203.0.113.10"), BruteForce.blockedIps(lines, 15, 5));
        });

        check("four failures are not blocked", () -> {
            List<String> lines = new ArrayList<>();
            for (int i = 0; i < 4; i++) lines.add(log("2025-01-15T10:0" + i + ":00Z", "Failed password for admin", "203.0.113.20"));
            eq(List.of(), BruteForce.blockedIps(lines, 15, 5));
        });

        check("sliding window catches split buckets", () -> {
            List<String> lines = new ArrayList<>();
            lines.add(log("2025-01-15T10:00:00Z", "Failed password for admin", "203.0.113.30"));
            lines.add(log("2025-01-15T10:00:30Z", "Failed password for admin", "203.0.113.30"));
            lines.add(log("2025-01-15T10:01:00Z", "Failed password for admin", "203.0.113.30"));
            lines.add(log("2025-01-15T10:01:30Z", "Failed password for admin", "203.0.113.30"));
            lines.add(log("2025-01-15T10:02:00Z", "Failed password for admin", "203.0.113.30"));
            eq(List.of("203.0.113.30"), BruteForce.blockedIps(lines, 5, 5));
        });

        check("events spread beyond window are not blocked", () -> {
            List<String> lines = new ArrayList<>();
            lines.add(log("2025-01-15T10:00:00Z", "Failed password for admin", "203.0.113.40"));
            lines.add(log("2025-01-15T10:20:00Z", "Failed password for admin", "203.0.113.40"));
            lines.add(log("2025-01-15T10:40:00Z", "Failed password for admin", "203.0.113.40"));
            lines.add(log("2025-01-15T11:00:00Z", "Failed password for admin", "203.0.113.40"));
            lines.add(log("2025-01-15T11:20:00Z", "Failed password for admin", "203.0.113.40"));
            eq(List.of(), BruteForce.blockedIps(lines, 15, 5));
        });

        check("successes do not count as failures", () -> {
            List<String> lines = new ArrayList<>();
            for (int i = 0; i < 4; i++) lines.add(log("2025-01-15T10:0" + i + ":00Z", "Failed password for admin", "203.0.113.50"));
            lines.add(log("2025-01-15T10:04:00Z", "Accepted password for alice", "203.0.113.50"));
            eq(List.of(), BruteForce.blockedIps(lines, 15, 5));
        });

        check("multiple IPs sorted, successes ignored", () -> {
            List<String> lines = new ArrayList<>();
            for (int i = 0; i < 5; i++) lines.add(log("2025-01-15T10:0" + i + ":00Z", "Failed password for admin", "198.51.100.9"));
            for (int i = 0; i < 5; i++) lines.add(log("2025-01-15T11:0" + i + ":00Z", "Failed password for root", "192.0.2.77"));
            lines.add(log("2025-01-15T12:00:00Z", "Accepted password for alice", "198.51.100.9"));
            eq(List.of("192.0.2.77", "198.51.100.9"), BruteForce.blockedIps(lines, 60, 5));
        });

        check("ipv6 address is a string key", () -> {
            List<String> lines = new ArrayList<>();
            for (int i = 0; i < 5; i++) lines.add(log("2025-01-15T10:0" + i + ":00Z", "Failed password for admin", "2001:db8::1"));
            eq(List.of("2001:db8::1"), BruteForce.blockedIps(lines, 15, 5));
        });

        check("threshold 1 blocks one failure", () -> {
            List<String> lines = List.of(log("2025-01-15T10:00:00Z", "Failed password for admin", "203.0.113.60"));
            eq(List.of("203.0.113.60"), BruteForce.blockedIps(lines, 15, 1));
        });

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.time.Instant;
import java.util.*;

class BruteForce {
    static List<String> blockedIps(List<String> lines, int windowMinutes, int threshold) {
        if (threshold <= 0 || windowMinutes <= 0) return new ArrayList<>();
        Map<String, List<Instant>> fails = new TreeMap<>();
        for (String line : lines) {
            if (line == null || !line.contains("Failed password")) continue;
            String ip = extractIp(line);
            Instant t = extractTime(line);
            if (ip == null || t == null) continue;
            fails.computeIfAbsent(ip, k -> new ArrayList<>()).add(t);
        }
        List<String> out = new ArrayList<>();
        for (Map.Entry<String, List<Instant>> e : fails.entrySet()) {
            List<Instant> ts = new ArrayList<>(e.getValue());
            Collections.sort(ts);
            if (hasWindow(ts, windowMinutes, threshold)) out.add(e.getKey());
        }
        Collections.sort(out);
        return out;
    }

    static boolean hasWindow(List<Instant> sorted, int windowMinutes, int threshold) {
        if (sorted.size() < threshold) return false;
        long windowMillis = windowMinutes * 60_000L;
        int j = 0;
        for (int i = 0; i < sorted.size(); i++) {
            while (sorted.get(i).toEpochMilli() - sorted.get(j).toEpochMilli() > windowMillis) j++;
            if (i - j + 1 >= threshold) return true;
        }
        return false;
    }

    static String extractIp(String line) {
        int from = line.indexOf(" from ");
        if (from < 0) return null;
        int port = line.indexOf(" port ", from);
        if (port < 0) return null;
        return line.substring(from + 6, port);
    }

    static Instant extractTime(String line) {
        int sp = line.indexOf(' ');
        if (sp <= 0) return null;
        try {
            return Instant.parse(line.substring(0, sp));
        } catch (RuntimeException e) {
            return null;
        }
    }
}`,
      hints: [
        'Nhóm "Failed password" theo IP (TreeMap để dễ sắp xếp), lưu Instant của mỗi dòng.',
        'Với mỗi IP, sắp xếp thời điểm rồi dùng hai con trỏ: đẩy i, dời j khi khoảng > window, kiểm tra i - j + 1 >= threshold.',
        'Trả về danh sách IP tăng dần; threshold <= 0 hoặc window <= 0 có thể trả rỗng.'
      ],
      explain: `Lỗi hay gặp: dùng fixed bucket (mỗi phút một ô) nên 4 lỗi phút 1 + 4 lỗi phút 2 có thể không vượt ngưỡng; hoặc so chuỗi thời gian thay vì so Instant/thời điểm. Đúng bản chất là "có tập con gồm threshold mốc, mọi mốc nằm trong khoảng T" — hai con trỏ trên danh sách đã sắp xếp kiểm tra mọi cửa sổ trượt trong O(n).

Nếu log có timestamp thiếu năm hoặc múi giờ, phải chuẩn hóa trước khi đếm; đếm trên log đã gộp từ nhiều máy cần cùng timezone/UTC. Và đếm theo IP có giới hạn: tấn công phân tán hoặc NAT dùng chung IP có thể làm kết quả sai; đó là lý do cần thêm dữ liệu theo user/device và rate limit.
`
    },
    {
      title: 'Phát hiện login thành công sau nhiều lỗi (tín hiệu compromize)',
      prompt: 'Viết {{suspiciousAfterFailures(List<String> lines, int windowMinutes, int failThreshold)}} trả danh sách IP có **ít nhất {{failThreshold}} lần "Failed password"** trong **{{windowMinutes}} phút trước một lần "Accepted password"** của cùng IP. Trả về chuỗi IP sắp xếp tăng dần; không có thì rỗng.\n\nDùng cùng định dạng log như bài trước (timestamp ISO-8601 có Z, IP sau " from ", trước " port "). Chỉ tính login thành công nếu nó xảy ra **sau** các lần lỗi trong cửa sổ; lỗi sau login không làm IP này "suspicious" vì lý do đó. Nếu failThreshold <= 0 hoặc windowMinutes <= 0 trả rỗng.\n\nGợi ý: nhóm cả lỗi và thành công theo IP, sắp xếp; với mỗi thành công, đếm lỗi trong [t - window, t).',
      starter: `import java.time.Instant;
import java.util.*;

class Compromise {
    static List<String> suspiciousAfterFailures(List<String> lines, int windowMinutes, int failThreshold) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.time.Instant;
import java.util.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static String log(String iso, String msg, String ip) {
        return iso + " web01 sshd[1234]: " + msg + " from " + ip + " port 51234 ssh2";
    }
    public static void main(String[] args) {
        check("success after 5 failures in window is suspicious", () -> {
            List<String> lines = new ArrayList<>();
            for (int i = 0; i < 5; i++) lines.add(log("2025-01-15T10:0" + i + ":00Z", "Failed password for admin", "203.0.113.10"));
            lines.add(log("2025-01-15T10:05:00Z", "Accepted password for admin", "203.0.113.10"));
            eq(List.of("203.0.113.10"), Compromise.suspiciousAfterFailures(lines, 10, 5));
        });

        check("success outside window is not suspicious", () -> {
            List<String> lines = new ArrayList<>();
            for (int i = 0; i < 5; i++) lines.add(log("2025-01-15T10:0" + i + ":00Z", "Failed password for admin", "198.51.100.9"));
            lines.add(log("2025-01-15T11:00:00Z", "Accepted password for admin", "198.51.100.9"));
            eq(List.of(), Compromise.suspiciousAfterFailures(lines, 10, 5));
        });

        check("four failures then success is not suspicious", () -> {
            List<String> lines = new ArrayList<>();
            for (int i = 0; i < 4; i++) lines.add(log("2025-01-15T10:0" + i + ":00Z", "Failed password for admin", "203.0.113.11"));
            lines.add(log("2025-01-15T10:04:00Z", "Accepted password for admin", "203.0.113.11"));
            eq(List.of(), Compromise.suspiciousAfterFailures(lines, 10, 5));
        });

        check("sliding window with failures spread out", () -> {
            List<String> lines = new ArrayList<>();
            for (int i = 0; i < 6; i++) lines.add(log("2025-01-15T10:" + (i * 6) + ":00Z", "Failed password for admin", "203.0.113.12"));
            lines.add(log("2025-01-15T10:31:00Z", "Accepted password for admin", "203.0.113.12"));
            eq(List.of(), Compromise.suspiciousAfterFailures(lines, 10, 5));
        });

        check("failure after success does not make it suspicious", () -> {
            List<String> lines = new ArrayList<>();
            lines.add(log("2025-01-15T10:00:00Z", "Accepted password for admin", "203.0.113.13"));
            for (int i = 0; i < 6; i++) lines.add(log("2025-01-15T10:0" + i + ":00Z", "Failed password for admin", "203.0.113.13"));
            eq(List.of(), Compromise.suspiciousAfterFailures(lines, 10, 5));
        });

        check("multiple IPs sorted and successes ignored", () -> {
            List<String> lines = new ArrayList<>();
            for (int i = 0; i < 5; i++) lines.add(log("2025-01-15T10:0" + i + ":00Z", "Failed password for root", "192.0.2.77"));
            lines.add(log("2025-01-15T10:05:00Z", "Accepted password for root", "192.0.2.77"));
            for (int i = 0; i < 5; i++) lines.add(log("2025-01-15T10:0" + i + ":00Z", "Failed password for admin", "203.0.113.20"));
            lines.add(log("2025-01-15T10:06:00Z", "Accepted password for admin", "203.0.113.20"));
            lines.add(log("2025-01-15T10:07:00Z", "Accepted password for admin", "203.0.113.21"));
            eq(List.of("192.0.2.77", "203.0.113.20"), Compromise.suspiciousAfterFailures(lines, 10, 5));
        });

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.time.Instant;
import java.util.*;

class Compromise {
    static List<String> suspiciousAfterFailures(List<String> lines, int windowMinutes, int failThreshold) {
        if (failThreshold <= 0 || windowMinutes <= 0) return new ArrayList<>();
        Map<String, List<Instant>> fails = new TreeMap<>();
        Map<String, List<Instant>> successes = new TreeMap<>();
        for (String line : lines) {
            if (line == null) continue;
            boolean failed = line.contains("Failed password");
            boolean ok = line.contains("Accepted password");
            if (!failed && !ok) continue;
            String ip = extractIp(line);
            Instant t = extractTime(line);
            if (ip == null || t == null) continue;
            if (failed) fails.computeIfAbsent(ip, k -> new ArrayList<>()).add(t);
            else successes.computeIfAbsent(ip, k -> new ArrayList<>()).add(t);
        }
        List<String> out = new ArrayList<>();
        long windowMillis = windowMinutes * 60_000L;
        for (Map.Entry<String, List<Instant>> e : successes.entrySet()) {
            List<Instant> succ = new ArrayList<>(e.getValue());
            Collections.sort(succ);
            List<Instant> fail = fails.getOrDefault(e.getKey(), new ArrayList<>());
            Collections.sort(fail);
            for (Instant t : succ) {
                int count = 0;
                for (Instant f : fail) {
                    if (f.isBefore(t) && !f.isBefore(t.minusMillis(windowMillis))) count++;
                }
                if (count >= failThreshold) {
                    out.add(e.getKey());
                    break;
                }
            }
        }
        Collections.sort(out);
        return out;
    }

    static String extractIp(String line) {
        int from = line.indexOf(" from ");
        if (from < 0) return null;
        int port = line.indexOf(" port ", from);
        if (port < 0) return null;
        return line.substring(from + 6, port);
    }

    static Instant extractTime(String line) {
        int sp = line.indexOf(' ');
        if (sp <= 0) return null;
        try {
            return Instant.parse(line.substring(0, sp));
        } catch (RuntimeException e) {
            return null;
        }
    }
}`,
      hints: [
        'Nhóm lỗi và thành công riêng theo IP; với mỗi thành công, đếm lỗi có thời gian trong [t - window, t).',
        'Sắp xếp cả hai danh sách; dùng isBefore/minusMillis thay vì so chuỗi.',
        'Trả IP tăng dần; chỉ thêm IP một lần dù nhiều lần thành công.'
      ],
      explain: `Lỗi hay gặp: đếm lỗi sau thành công, hoặc dùng cửa sổ từ mốc lỗi đầu thay vì từ mốc thành công; hoặc cộng lỗi của IP khác. Đúng nghĩa là "trước một lần đăng nhập thành công, trong cửa sổ T, có >= N lần thất bại". Cần xử lý nhiều thành công/lỗi và trả IP duy nhất, sắp xếp.

Trong vận hành, tín hiệu này không tự chứng minh tài khoản bị chiếm (có thể người dùng nhập sai nhiều lần rồi đúng), nên cần kèm dữ liệu: user agent, địa chỉ/IP thay đổi đột ngột, hành vi khác, MFA. Nhưng nó là lý do tốt để mở điều tra, reset credential/revoke session và cảnh báo người dùng.
`
    }
  ],
  check: [
    {
      q: 'Vì sao cửa sổ trượt (sliding window) tốt hơn bucket cố định mỗi phút khi đếm brute-force?',
      options: [
        'Vì cửa sổ trượt xét mọi khoảng liên tiếp, nên 4 lỗi ở phút 1 + 4 lỗi ở phút 2 vẫn bị đếm, trong khi bucket cố định có thể để mỗi phút dưới ngưỡng',
        'Vì bucket cố định luôn chính xác hơn',
        'Vì cửa sổ trượt không cần thời gian',
        'Vì nó tự chặn IP thay vì đếm'
      ],
      answer: 0,
      explain: 'Bucket cố định có thể né ngưỡng khi tấn công xen kẽ hai bucket. Sliding window xét mọi khoảng liên tiếp nên bắt được tổng trong T. Nó không tự chặn và vẫn cần thời gian để so sánh.'
    },
    {
      q: 'Doanh nghiệp dùng NAT/CGNAT khiến nhiều khách chung một IP public. Việc chặn IP sau nhiều lỗi SSH có thể gây ra gì?',
      options: [
        'Không ảnh hưởng vì IP không quan trọng',
        'Chỉ ảnh hưởng attacker',
        'Có thể chặn oan hàng nghìn khách hợp lệ cùng NAT; cần allowlist/ignoreip, giới hạn theo user/device hoặc cảnh báo thay vì chặn ngay',
        'NAT tự xoá log nên không thể đếm'
      ],
      answer: 2,
      explain: 'Một IP public có thể đại diện cho nhiều người dùng (NAT/CGNAT/proxy). Chặn IP là lớp bảo vệ nhưng có thể gây downtime cho khách; cần allowlist và chiến lược theo user/device, đồng thời vẫn rate limit.'
    },
    {
      q: 'Một IP có 5 lần Failed password rồi 1 lần Accepted password trong 6 phút. Điều gì nên xảy ra?',
      options: [
        'Chỉ log, không cần làm gì',
        'Tự động xóa toàn bộ tài khoản',
        'Bỏ qua vì đã có login thành công',
        'Đây là tín hiệu cần điều tra/reset credential/revoke session (có thể tài khoản bị chiếm), không chỉ chặn IP'
      ],
      answer: 3,
      explain: 'Success sau nhiều failures là tín hiệu compromize tiềm năng: có thể user đúng hoặc attacker đã mò được. Cần điều tra hành vi, reset/revoke, cảnh báo; không chỉ chặn IP hay bỏ qua.'
    },
    {
      q: 'Trên Windows, Event ID nào thường dùng cho logon thất bại và Event ID nào cho logon thành công?',
      options: [
        '4624 thất bại, 4625 thành công',
        '4625 thất bại, 4624 thành công',
        '4625 là logon thành công, 4624 là thất bại',
        '4625 chỉ là log của ứng dụng, không liên quan logon'
      ],
      answer: 1,
      explain: 'Security log: 4625 = logon thất bại, 4624 = logon thành công. Cần bật/đảm bảo Advanced Audit Policy và quyền xem Security log; Logon Type và IpAddress/Port giúp phân tích.'
    }
  ],
  related: ['security-014', 'security-027', 'sysadmin-007', 'devops-012'],
  tags: ['log', 'auth.log', 'brute-force', 'fail2ban', 'Event-4625'],
  refs: [
    {
      type: 'doc',
      title: 'journalctl(1) manual page',
      url: 'https://man7.org/linux/man-pages/man1/journalctl.1.html'
    },
    {
      type: 'doc',
      title: 'fail2ban — official site',
      url: 'https://fail2ban.org/'
    },
    {
      type: 'doc',
      title: 'Microsoft — Analyze Windows security event logs (event 4625)',
      url: 'https://learn.microsoft.com/en-us/windows/security/threat-protection/auditing/event-4625'
    }
  ]
},
{
  id: 'lesson-sysadmin-009',
  track: 'sysadmin',
  order: 9,
  title: 'Cảnh báo giám sát: ngưỡng, thời gian duy trì và hysteresis để tránh nhấp nháy',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giải thích vì sao cảnh báo một mẫu vượt ngưỡng dễ nhấp nháy (flapping) và cái giá vận hành của nó',
    'Thiết kế rule với ngưỡng bật/tắt (hysteresis), "for" (sustained) và cách xử lý dữ liệu thiếu/stale',
    'Mô tả trạng thái OK/pending/firing/resolved trong Prometheus và cách Zabbix biểu thức problem/recovery tương tự',
    'Viết máy trạng thái cảnh báo trên chuỗi mẫu đo (ngưỡng bật/tắt khác nhau, N mẫu duy trì) và kiểm thử nó'
  ],
  body: `### Cảnh báo nhấp nháy: vì sao ngưỡng một điểm là bất đủ

**Tóm tắt:** Giám sát (monitoring) biến metric (chỉ số số) thành cảnh báo bằng ngưỡng. Nếu chỉ đặt "CPU > 85% thì cảnh báo" và cảnh báo ngay khi một mẫu vượt, metric dao động quanh 85% sẽ làm cảnh báo bật/tắt liên tục (flapping/nhấp nháy). Hệ quả: người on-call tắt cảnh báo, dashboard chìm trong thông báo, và sự cố thật có thể bị chìm. Giải pháp phổ biến là **thời gian duy trì (for/duration)**: chỉ cảnh báo sau khi điều kiện đúng liên tục N mẫu hoặc N thời gian; và **hysteresis**: ngưỡng bật khác ngưỡng tắt (ví dụ bật > 85%, tắt < 70%), kèm duy trì ở cả hai phía.

Hình đồng hồ báo thức: nếu báo thức bật mỗi giờ bạn dậy, bạn sẽ tắt nó và quên. Nếu chỉ bật khi nhiệt độ phòng vượt ngưỡng và tắt ngay khi vượt xuống một chút, chuông sẽ re ngất. Cần một "dải trầm" (deadband) và thời gian tích lũy: bật khi quá cao đủ lâu, tắt khi quá thấp đủ lâu.

### Metric, ngưỡng và đơn vị: chốt trước khi đặt số

- **Gauge** là chỉ số có giá trị tại thời điểm (CPU %, memory used, disk %, queue depth). **Counter** là tổng tăng dần (số request, số byte); để lấy tốc độ dùng {{rate(...)}} (Prometheus) hoặc tính delta, không so counter trực tiếp với ngưỡng "tổng > X" (nó sẽ luôn đúng sau một thời gian).
- **Scrape/evaluation interval**: mỗi 15–60 giây thu/đánh giá. "for 5m" không đồng nghĩa chính xác với 20 mẫu nếu interval không đều hoặc có dữ liệu thiếu; hãy chọn interval hợp lý và hiểu độ phân giải.
- **Aggregation**: một host CPU 90% hay trung bình 5 host 90%? Dùng {{max}} để bắt host con, {{avg}} để thấy tổng thể, nhưng cảnh báo "một host" thường cần per-host rồi grouping ở routing. p99 latency cần đủ số request để ổn định; sample ít thì p99 nhảy.
- **Ngưỡng tuyệt đối hay tương đối**: "CPU > 90%" đơn giản nhưng có thể luôn đúng trên máy yếu hoặc không bao giờ đúng trên máy mạnh; tốt hơn là baseline/điển hình, SLO/error budget, hoặc ngưỡng theo workload. Với disk, ngưỡng % hợp lý nhưng còn cảnh báo tốc độ đầy (predict growth) — đó là rule khác.
- **Đơn vị và chia**: CPU 0–1 hay 0–100? Percent giây (rate of CPU seconds) khác utilization? Nếu rule của bạn so 0.85 với metric 0–100 thì nunca đúng. Ghi rõ đơn vị trong tên rule/annotation.

Ví dụ ngưỡng (ý tưởng, phải theo service/SLO): CPU p95 host > 85% trong 5m; p99 latency API > 300 ms trong 10m với số request đủ; disk used > 85% trong 30m (disk thay đổi chậm, nhưng vẫn có thể nhanh); error rate > 2% trong 5m. Đừng đặt mọi thứ > 90%: đó là "cảnh báo giả" và làm mất giá trị của cảnh báo quan trọng.

### Trạng thái: OK, pending, firing, resolved và "for"

Mô hình thông dụng (Prometheus/Alertmanager):
1. **OK (inactive)**: điều kiện false.
2. **PENDING**: điều kiện true nhưng chưa đủ {{for}} (hoặc chưa đủ mẫu/thời gian). Thường chưa gửi thông báo.
3. **FIRING**: điều kiện true đủ lâu (hoặc đủ mẫu) → gửi/thuộc nhóm thông báo.
4. **RESOLVED**: điều kiện false (với mô hình đơn giản) → gửi resolved nếu đang firing.

Điểm mấu chốt: {{for}} áp cho **điều kiện bật**, không phải "mỗi mẫu vượt là firing". Nếu điều kiện trở lại false trước khi đủ {{for}}, trạng thái quay OK (hoặc ở một số hệ thống, pending lại) và không gửi firing. Khi đã firing, nhiều hệ thống **resolve ngay** khi điều kiện false (Prometheus mặc định), nên nếu metric dao động quanh ngưỡng, bạn vẫn có thể flapping ở tầng notification; đây là lý do cần hysteresis, hoặc dùng {{keep_firing_for}} trên rule Prometheus / gom nhóm ở Alertmanager.

Alertmanager (nếu dùng) thêm: {{group_wait}} (chờ gom cảnh báo), {{group_interval}}, {{repeat_interval}} (nhắc lại), {{inhibit_rules}} (ví dụ host down làm inhibit cảnh báo dịch vụ), {{silence}} (khóa có hạn trong bảo trì). Prometheus (một bản gần đây) có thêm {{keep_firing_for}} trên rule để giữ alert firing thêm thời gian sau khi biểu thức tạm false — kiểm tra phiên bản trước khi dùng. Những thứ này giảm spam nhưng **không thay thế** hysteresis ở tầng metric/rule nếu bạn cần tránh flapping thật.

Zabbix (nhiều hệ thống on-premise) dùng trigger expression với hàm thời gian, ví dụ {{avg(/host/cpu.utilization,5m)>85}} (cú pháp theo phiên bản; hãy kiểm tra document bản đang dùng). Trigger có thể có biểu thức **problem** và **recovery** (tùy bản/cấu hình), cho phép "xảy ra" và "hết xảy ra" khác nhau; event generation có thể lọc theo mức độ/nội dung. Nguyên tắc giống Prometheus: điều kiện phục hồi nên khác (hoặc yêu cầu duy trì) so với điều kiện khởi động, nếu muốn hysteresis.

### Hysteresis: ngưỡng bật/tắt khác nhau và duy trì

**Hysteresis** (trì hoãn/hysteresis) là dùng hai ngưỡng: **on** (bật) cao hơn **off** (tắt). Ví dụ CPU: bật khi > 85%, tắt khi < 70%. Khoảng 70–85% là **deadband**: metric nằm trong vùng này không đổi trạng thái. Nếu chỉ dùng một ngưỡng 85%, một dao động 84↔86 sẽ làm bật/tắt liên tục; với deadband 15 điểm, cùng dao động không đổi trạng thái.

Cần **duy trì** ở cả hai phía nếu ngưỡng tắt cũng dễ dao động: tắt chỉ khi CPU < 70% liên tục 3 mẫu/5 phút. Nếu tắt ngay khi vượt 70%, một cú giảm ngắn (bộ nhớ GC, backup I/O) có thể resolve rồi bật lại.

Ví dụ số cụ thể, đọc mẫu mỗi 1 phút, on = 85, off = 75, onSamples = 2, offSamples = 2:

~~~text
Mẫu:  86   84   86   86   86
Trạng: OK   OK   OK   FIRING FIRING
Giải thích: 86 (1 mẫu trên on) -> OK; 84 -> OK, reset đếm; 86 (1) -> OK; 86 (2) -> FIRING; 86 vẫn FIRING.
~~~

Nếu không hysteresis (on = off = 85, resolve ngay): 86 FIRING, 84 OK, 86 FIRING, ... → 3 lần bật/tắt trong 5 mẫu. Với on/off + duy trì, chuỗi trên chỉ FIRING từ mẫu 4.

Lưu ý: hysteresis **cần trạng thái** (biết đang OK hay FIRING, và đếm mẫu). Nếu rule chạy lại từ đầu hoặc mất trạng thái (restart, mất cache), có thể bật lại oan hoặc không resolve đúng; hãy chọn hệ thống giữ trạng thái hoặc thiết kế rule tách bạch (rule on với ngưỡng cao, rule resolve/off với ngưỡng thấp) và hiểu hành vi khi mất dữ liệu. Trong bài tập, trạng thái bắt đầu OK và giữ trong bộ nhớ theo chuỗi mẫu.

### Cấu hình thật: Prometheus và Zabbix (ý tưởng)

Prometheus alert rule (YAML, rút gọn; {{expr}} là PromQL, {{for}} là thời gian tối thiểu):

~~~yaml
groups:
  - name: host
    rules:
      - alert: HighCPU
        expr: avg_over_time(cpu.utilization[5m]) > 0.85
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "CPU cao trên host"
          runbook_url: "https://example.internal/runbooks/high-cpu"
~~~

Trong đó {{avg_over_time(...[5m])}} lấy trung bình trong 5 phút (PromQL), {{> 0.85}} giả định CPU scale 0–1; {{for: 5m}} yêu cầu điều kiện đúng liên tục ~5 phút. {{labels}}/{{annotations}} định dạng thông báo và runbook. Alertmanager nhóm/chọn kênh; đừng để mỗi alert gửi một tin riêng nếu có thể gom theo host/severity. Cảnh báo nên có **runbook** (làm gì, kiểm tra gì, khi nào escalate), severity rõ, và một người/đường dây nhận chịu trách nhiệm.

Zabbix: trigger expression dùng hàm và thời gian, ví dụ {{avg(/host/cpu.utilization,5m)>85}}; cấu hình problem/recovery (nếu bản hỗ trợ) và event generation. Điều quan trọng: xác định đơn vị metric (Zabbix có thể là 0–100 hoặc 0–1 tùy item), thời gian trừ ({{5m}}), và cách trigger xử lý không có dữ liệu (nodata/recovery). Kiểm tra bằng test sự kiện trên staging, không chỉ nhìn "trigger looks right".

### Dữ liệu thiếu, stale và "không có dữ liệu là bình thường?"

Nếu metric không tới (agent chết, scrape lỗi, mạng), một rule "value > 85" đơn giản có thể không chạy, hoặc dùng giá trị cũ/stale. Đừng để trạng thái FIRING tồn tại vô hạn chỉ vì không có dữ liệu mới; nhưng cũng đừng coi "không có dữ liệu" là "bình thường". Dùng rule riêng: host down/{{up == 0}}, {{absent(...)}}/missing-data, hoặc trạng thái nodata (tuỳ hệ thống), với severity/runbook khác. Đặt timeout cho scrape/agent và theo dõi số metric thiếu. Với alert resolution, hiểu hệ thống xử lý "false" như thế nào khi dữ liệu missing: có thể resolve (nguy hiểm) hoặc giữ firing (kín đáo) — cần biết trước và có cảnh báo riêng.

### Lỗi hay gặp

1. **Ngưỡng quá thấp/cao**: cảnh báo giả hoặc không bao giờ báo; không có baseline/SLO.
2. **Không dùng {{for}}/hysteresis**: flapping, spam, người ta tắt cảnh báo.
3. **Lẫn counter với gauge**: so tổng counter với ngưỡng tốc độ.
4. **Không kiểm tra đơn vị/scale**: 0–1 vs 0–100, percent vs ratio.
5. **Bỏ qua aggregation**: avg che host lỗi; max che tổng thể; p99 thiếu sample.
6. **Missing data được resolve im lặng** hoặc FIRING vô hạn; không có deadman/nodata alert.
7. **Notification không có runbook/owner/severity**, group/repeat không hợp lý, silence dài quá.
8. **Hysteresis nhưng không duy trì phía tắt**: vẫn flap quanh off threshold.
9. **Test bằng mắt**: không replay chuỗi metric, không kiểm tra chuyển trạng thái; cảnh báo sai do cú pháp/PromQL (ví dụ selector sai, vùng thời gian sai).

### Ví dụ đời thực (HƯ CẤU)

Công ty HƯ CẤU có 300 server, rule "CPU > 80% cảnh báo ngay". Trong giờ cao điểm, CPU dao động 78–88% mỗi 2 phút, cảnh báo bật/tắt ~40 lần/giờ trên một vài host; on-call tắt kênh và không còn thấy cảnh báo lỗi ứng dụng thật (p99 tăng). Điều tra: xem chuỗi metric và timeline cảnh báo, đối chiếu lịch deploy/backup, kiểm tra scrape interval và {{for}}. Xử lý: đổi rule thành "avg 5m > 85% for 10m", thêm hysteresis/off 70% cho rule tự resolve (hoặc dùng hai rule trên hệ thống hỗ trợ), tách cảnh báo host CPU khỏi cảnh báo service/latency, thêm runbook và gom nhóm, bật deadman cho agent/missing data. Kết quả: số cảnh báo giảm mạnh, p99 tăng được báo kịp thời, người on-call tin kênh. Bài học: ngưỡng không phải con số vô hình; nó là thiết kế hành vi với nhiễu, thiếu dữ liệu và người nhận.

### Trả lời mẫu khi phỏng vấn

Em dùng metric gauge/counter đúng bản chất, chọn aggregation theo câu hỏi (max cho host, avg cho tổng thể, p99 với đủ sample) và đơn vị rõ. Để tránh flapping, dùng {{for}} (sustained) và hysteresis: bật > 85%, tắt < 70%, cả hai có thời gian duy trì; deadband chứa nhiễu. Trạng thái đi OK → pending (đủ for) → firing → resolved; tôi hiểu mặc định resolve khi điều kiện false và dùng {{keep_firing_for}} trên rule Prometheus / grouping ở Alertmanager khi cần, đồng thời có rule riêng cho missing data/host down, không để missing resolve im lặng. Zabbix tương tự với expression problem/recovery. Tôi test bằng chuỗi mẫu, có runbook, severity, grouping và review ngưỡng theo baseline/SLO.

### Liên hệ phỏng vấn

Interviewer hay hỏi tiếp: vì sao flapping nguy hiểm, {{for}} vs ngưỡng, hysteresis và deadband, pending/firing/resolved, missing data/stale, cách làm hysteresis khi hệ thống không giữ trạng thái, Zabbix problem/recovery, và cách test rule. Hai bài tập dưới đây là bạn tự chạy máy trạng thái với ngưỡng bật/tắt khác nhau và N mẫu duy trì, kể cả ca flap và ca chỉ dip ngắn.

> Senior tip: Hãy xem cảnh báo như một hợp đồng: ai nhận, khi nào, làm gì, mức độ nào. Đo số cảnh báo/người/ngày và tỷ lệ cảnh báo thật/giả; nếu tăng mà giá trị xử lý không tăng, đó là dấu hiệu ngưỡng/hay nhóm đang sai — sửa rule, đừng chỉ tăng ngưỡng.
`,
  exercises: [
    {
      title: 'Máy trạng thái cảnh báo: "for" N mẫu, resolve ngay khi về dưới ngưỡng bật',
      prompt: 'Viết {{evaluate(List<Double> readings, double onThreshold, int forSamples)}} trả danh sách trạng thái sau **mỗi mẫu**, mỗi phần tử là "{{OK}}" hoặc "{{FIRING}}".\n\nBắt đầu OK. Một mẫu vượt {{onThreshold}} (dùng dấu lớn hơn, không phải lớn hơn hoặc bằng) tăng bộ đếm liên tiếp; khi bộ đếm đạt {{forSamples}} thì chuyển FIRING. Đang FIRING: nếu mẫu <= onThreshold thì ngay lập tức OK (không hysteresis ở bài này); nếu > onThreshold thì giữ FIRING. Nếu OK và mẫu <= onThreshold thì OK, reset bộ đếm. {{forSamples}} <= 0 coi như 1 mẫu.\n\nGợi ý: duyệt readings, giữ boolean firing và int over; thêm trạng thái vào kết quả sau mỗi mẫu.',
      starter: `import java.util.*;

class AlertEngine {
    static List<String> evaluate(List<Double> readings, double onThreshold, int forSamples) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.util.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("three consecutive samples fire", () -> {
            eq(List.of("OK", "OK", "FIRING"), AlertEngine.evaluate(Arrays.asList(80.0, 90.0, 90.0), 85.0, 2));
        });

        check("single spike does not fire", () -> {
            eq(List.of("OK", "OK", "OK"), AlertEngine.evaluate(Arrays.asList(80.0, 90.0, 80.0), 85.0, 2));
        });

        check("flap around threshold does not fire", () -> {
            eq(List.of("OK", "OK", "OK", "OK", "OK", "OK"),
                AlertEngine.evaluate(Arrays.asList(86.0, 84.0, 86.0, 84.0, 86.0, 84.0), 85.0, 2));
        });

        check("fires on third consecutive then resolves immediately", () -> {
            eq(List.of("OK", "OK", "FIRING", "FIRING", "OK"),
                AlertEngine.evaluate(Arrays.asList(80.0, 90.0, 90.0, 90.0, 80.0), 85.0, 2));
        });

        check("forSamples 1 fires immediately", () -> {
            eq(List.of("FIRING", "FIRING", "OK"),
                AlertEngine.evaluate(Arrays.asList(90.0, 90.0, 80.0), 85.0, 1));
        });

        check("equal to threshold is not above", () -> {
            eq(List.of("OK", "OK", "OK"),
                AlertEngine.evaluate(Arrays.asList(85.0, 85.0, 85.0), 85.0, 1));
        });

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class AlertEngine {
    static List<String> evaluate(List<Double> readings, double onThreshold, int forSamples) {
        int need = Math.max(1, forSamples);
        List<String> out = new ArrayList<>();
        boolean firing = false;
        int over = 0;
        for (double v : readings) {
            if (firing) {
                if (v <= onThreshold) {
                    firing = false;
                    over = 0;
                }
            } else {
                if (v > onThreshold) {
                    over++;
                    if (over >= need) {
                        firing = true;
                        over = 0;
                    }
                } else {
                    over = 0;
                }
            }
            out.add(firing ? "FIRING" : "OK");
        }
        return out;
    }
}`,
      hints: [
        'Duyệt theo thứ tự, giữ firing và over; thêm trạng thái sau mỗi mẫu.',
        'Khi OK: v > onThreshold thì over++, đạt need thì firing; ngược lại over=0.',
        'Khi FIRING: v <= onThreshold thì OK ngay; nếu không giữ FIRING.'
      ],
      explain: `Lỗi hay gặp: đếm vượt ngưỡng từ trước khi FIRING mà không reset khi về dưới; hoặc dùng >= nên 85 với ngưỡng 85 vẫn bật (đúng ra không, vì "vượt" là >). Cần rõ trạng thái bắt đầu và cập nhật trước khi thêm trạng thái vào kết quả.

Trong production, "N mẫu" phụ thuộc scrape/evaluation interval và có thể thiếu mẫu; nếu interval 15s, "for 5m" cần khoảng 20 mẫu nhưng không phải công thức chính xác. Vì vậy rule production nên dùng thời gian (Prometheus {{for}}) chứ không chỉ đếm mẫu; bài tập dùng mẫu để mô phỏng máy trạng thái một cách xác định.
`
    },
    {
      title: 'Hysteresis: ngưỡng bật/tắt khác nhau và duy trì cả hai phía',
      prompt: 'Viết {{evaluate(List<Double> readings, double onThreshold, double offThreshold, int onSamples, int offSamples)}} trả danh sách trạng thái sau mỗi mẫu ("OK"/"FIRING").\n\nBắt đầu OK. Đang OK: mẫu > {{onThreshold}} tăng bộ đếm on; khi đạt onSamples thì FIRING. Đang FIRING: mẫu < {{offThreshold}} tăng bộ đếm off; khi đạt offSamples thì OK. Mẫu không tăng bộ đếm tương ứng thì reset bộ đếm kia. Dùng nghiêm ngặt > cho on và < cho off (mẫu bằng ngưỡng không chuyển). Nếu onSamples/offSamples <= 0 coi như 1.\n\nGợi ý: giữ firing, onCount, offCount; cập nhật đúng trạng thái trước khi thêm kết quả.',
      starter: `import java.util.*;

class HysteresisAlert {
    static List<String> evaluate(List<Double> readings, double onThreshold, double offThreshold, int onSamples, int offSamples) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.util.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("flapping in deadband stays OK", () -> {
            eq(List.of("OK", "OK", "OK", "OK", "OK", "OK"),
                HysteresisAlert.evaluate(Arrays.asList(86.0, 84.0, 86.0, 84.0, 86.0, 84.0), 85.0, 75.0, 2, 2));
        });

        check("sustained on fires, sustained off resolves", () -> {
            eq(List.of("OK", "FIRING", "FIRING", "FIRING", "OK", "OK"),
                HysteresisAlert.evaluate(Arrays.asList(90.0, 90.0, 90.0, 70.0, 70.0, 70.0), 85.0, 75.0, 2, 2));
        });

        check("one dip below off does not resolve", () -> {
            eq(List.of("OK", "FIRING", "FIRING", "FIRING", "FIRING", "FIRING"),
                HysteresisAlert.evaluate(Arrays.asList(90.0, 90.0, 70.0, 90.0, 90.0, 90.0), 85.0, 75.0, 2, 3));
        });

        check("sustained off resolves after offSamples", () -> {
            eq(List.of("OK", "FIRING", "FIRING", "FIRING", "OK", "OK"),
                HysteresisAlert.evaluate(Arrays.asList(90.0, 90.0, 70.0, 70.0, 70.0, 70.0), 85.0, 75.0, 2, 3));
        });

        check("onSamples 1 fires immediately", () -> {
            eq(List.of("FIRING", "FIRING", "OK"),
                HysteresisAlert.evaluate(Arrays.asList(86.0, 70.0, 70.0), 85.0, 75.0, 1, 2));
        });

        check("equal to thresholds does not switch", () -> {
            eq(List.of("FIRING", "FIRING", "FIRING", "FIRING", "FIRING"),
                HysteresisAlert.evaluate(Arrays.asList(90.0, 90.0, 75.0, 75.0, 75.0), 85.0, 75.0, 1, 3));
            eq(List.of("OK", "OK"),
                HysteresisAlert.evaluate(Arrays.asList(85.0, 85.0), 85.0, 75.0, 1, 3));
        });

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class HysteresisAlert {
    static List<String> evaluate(List<Double> readings, double onThreshold, double offThreshold, int onSamples, int offSamples) {
        int needOn = Math.max(1, onSamples);
        int needOff = Math.max(1, offSamples);
        List<String> out = new ArrayList<>();
        boolean firing = false;
        int onCount = 0;
        int offCount = 0;
        for (double v : readings) {
            if (firing) {
                if (v < offThreshold) {
                    offCount++;
                    onCount = 0;
                    if (offCount >= needOff) {
                        firing = false;
                        offCount = 0;
                    }
                } else {
                    offCount = 0;
                }
            } else {
                if (v > onThreshold) {
                    onCount++;
                    offCount = 0;
                    if (onCount >= needOn) {
                        firing = true;
                        onCount = 0;
                    }
                } else {
                    onCount = 0;
                }
            }
            out.add(firing ? "FIRING" : "OK");
        }
        return out;
    }
}`,
      hints: [
        'Giữ firing, onCount, offCount; khi FIRING chỉ đếm off khi v < offThreshold, khi OK chỉ đếm on khi v > onThreshold.',
        'Đạt ngưỡng thì đổi trạng thái và reset bộ đếm vừa đổi; mẫu khác vùng reset bộ đếm kia.',
        'Dùng > cho on, < cho off; đừng dùng >= / <=.'
      ],
      explain: `Lỗi hay gặp: dùng cùng một bộ đếm cho cả hai phía, hoặc resolve khi chỉ một mẫu xuống dưới off (như vậy vẫn flap). Hysteresis chỉ có nghĩa khi có deadband (off < on) và cả hai phía đều có điều kiện duy trì; nếu off >= on thì logic có thể không ổn định. Cũng đừng quên trạng thái ban đầu OK và reset bộ đếm đúng lúc.

Trong hệ thống thật, trạng thái phải bền qua restart/retry; nếu không, rule có thể bật lại oan. Có thể dùng hai rule (on/off) hoặc bảng trạng thái, nhưng phải hiểu cách hệ thống xử lý dữ liệu thiếu khi chuyển trạng thái.
`
    }
  ],
  check: [
    {
      q: 'Vì sao dùng "for: 5m" thay vì cảnh báo ngay khi metric vượt ngưỡng?',
      options: [
        'Vì để metric luôn đúng 100%',
        'Vì chỉ cảnh báo sau khi điều kiện đúng liên tục, giảm flapping do nhiễu/đột biến ngắn; đổi lại phát hiện chậm hơn',
        'Vì Prometheus bỏ qua mọi mẫu trước 5m',
        'Vì "for" làm tăng giá trị metric'
      ],
      answer: 1,
      explain: '"for" yêu cầu điều kiện đúng liên tục một thời gian, lọc nhiễu/đột biến ngắn, nhưng làm phát hiện chậm hơn. Nó không đổi giá trị metric.'
    },
    {
      q: 'Hysteresis với on=85%, off=70% nhằm mục đích gì?',
      options: [
        'Làm CPU không bao giờ xuống dưới 70%',
        'Tăng ngưỡng cảnh báo lên 100%',
        'Cho trạng thái FIRING chỉ chuyển OK khi < 70% (và bật khi > 85%), tạo deadband 70–85 để không flap quanh một ngưỡng',
        'Bỏ hoàn toàn cảnh báo CPU'
      ],
      answer: 2,
      explain: 'Hai ngưỡng khác nhau tạo deadband: bật cao hơn, tắt thấp hơn. Nhờ đó dao động trong 70–85 không đổi trạng thái, giảm flap; vẫn cần duy trì đủ lâu ở cả hai phía.'
    },
    {
      q: 'Trong mô hình Prometheus điển hình, khi biểu thức đã đúng đủ "for" thì alert chuyển sang trạng thái nào?',
      options: [
        'FIRING; notification thường được gửi ở transition sang firing (Pending trước đó)',
        'Resolved ngay',
        'Vẫn Pending mãi',
        'Tự xoá alert rule'
      ],
      answer: 0,
      explain: 'Đủ "for" → FIRING; Pending là giai đoạn điều kiện đúng nhưng chưa đủ thời gian. Thông báo/grouped alert thường gắn với FIRING; resolution khi điều kiện false (tùy cấu hình/Alertmanager).'
    },
    {
      q: 'Khi metric không tới (agent chết, scrape lỗi), điều gì nên xảy ra?',
      options: [
        'Coi là OK và tắt cảnh báo',
        'Xóa rule cũ',
        'Tăng ngưỡng cho rule cũ',
        'Có rule riêng cho host down/missing data (ví dụ up == 0, absent/nodata) để không để FIRING vô hạn hay resolve im lặng'
      ],
      answer: 3,
      explain: 'Thiếu dữ liệu không hề bình thường. Cần cảnh báo riêng (deadman/nodata/host down) và hiểu hành vi resolve khi missing; tránh cả FIRING vô hạn và resolve im lặng.'
    }
  ],
  related: ['devops-038', 'devops-022', 'aws-012'],
  tags: ['monitoring', 'alerting', 'hysteresis', 'prometheus', 'zabbix'],
  refs: [
    {
      type: 'doc',
      title: 'Prometheus — Alerting rules',
      url: 'https://prometheus.io/docs/prometheus/latest/configuration/alerting_rules/'
    },
    {
      type: 'doc',
      title: 'Prometheus — Alertmanager',
      url: 'https://prometheus.io/docs/alerting/latest/alertmanager/'
    },
    {
      type: 'doc',
      title: 'Zabbix documentation — Triggers',
      url: 'https://www.zabbix.com/documentation'
    }
  ]
},
{
  id: 'lesson-sysadmin-010',
  track: 'sysadmin',
  order: 10,
  title: 'Nhóm lồng nhau trong Active Directory và quyền hiệu lực: AGDLP, cộng dồn, Deny thắng Allow, NTFS vs share',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích vì sao cấp quyền qua nhóm lồng nhau (AGDLP) thay vì gán trực tiếp cho từng user hoặc từng file',
    'Tính quyền hiệu lực của một user: token chứa SID mọi nhóm, quyền cộng dồn, Deny thắng Allow',
    'Phân biệt NTFS permission và share permission, biết quyền hiệu lực khi truy cập qua mạng là quyền chặt hơn trong hai lớp',
    'Viết thuật toán lan truyền nhóm có chống vòng lặp và tính quyền hiệu lực có Deny'
  ],
  body: `### Vì sao cấp quyền qua nhóm thay vì gán trực tiếp cho từng người

**Tóm tắt:** Trong **Active Directory (AD)** — dịch vụ danh mục (directory service) của Windows Server, hoạt động như một "sổ danh bạ tập trung" lưu user, máy tính, nhóm và quyền trong domain — quyền truy cập tài nguyên không nên gán trực tiếp cho từng user hay từng file. Thay vào đó, user được đưa vào **nhóm bảo mật (security group)**, các nhóm có thể **lồng nhau (group nesting)**, và quyền (ACL) được gán cho nhóm ở tầng cuối theo mô hình **AGDLP**: Accounts → Global groups → Domain Local groups → Permissions. Khi user đăng nhập, Windows tạo **access token** chứa SID của user và SID của **mọi nhóm trực tiếp lẫn gián tiếp**; khi mở file, hệ thống đối chiếu token với các ACE trong ACL: quyền **cộng dồn** từ mọi nhóm, **Deny thắng Allow**, và nếu truy cập qua mạng SMB thì quyền hiệu lực là **chặt hơn** giữa share permission và NTFS permission.

Hình dung một công ty 200 người với 50 thư mục dùng chung. Nếu cấp quyền trực tiếp cho từng người trên từng thư mục, bạn sẽ có hàng nghìn dòng ACE rải rác, không ai biết ai có quyền gì, nhân viên nghỉ việc vẫn còn quyền ở vài chỗ vì quên gỡ. Nếu cấp qua nhóm, mỗi người chỉ cần một vài nhóm, còn quyền trên tài nguyên chỉ gắn với vài nhóm; khi nhân sự đổi vai trò, bạn chỉ sửa thành viên nhóm thay vì đi sửa ACL ở hàng chục thư mục.

### Thuật ngữ phải nắm trước khi nói về quyền hiệu lực

- **Security principal (đối tượng bảo mật)**: user, computer, group, service account — mọi thứ có thể được gán quyền và có định danh riêng.
- **SID (Security Identifier)**: mã định danh duy nhất của principal, ví dụ user alice trong domain có SID dạng {{S-1-5-21-3623811015-3361044348-30300820-1105}}. SID là "số căn cước" thật sự mà Windows dùng; tên {{HU-CAU\\alice}} chỉ là nhãn hiển thị. Đổi tên user hay chuyển sang OU khác vẫn giữ SID; xoá rồi tạo lại user trùng tên sẽ có SID mới nên mất hết quyền cũ phải gán lại.
- **ACL (Access Control List)**: danh sách kiểm soát truy cập gắn trên một object (file, thư mục, share SMB, object trong AD). Trong File Explorer đây là tab **Security** của file/thư mục.
- **ACE (Access Control Entry)**: một dòng trong ACL, gồm principal + quyền + cờ Allow/Deny + cờ kế thừa (inherit từ thư mục cha) + loại object/quyền chi tiết nếu là ACE nâng cao.
- **NTFS (New Technology File System)**: hệ thống file của Windows, có ACL chi tiết trên từng file và thư mục.
- **Share (SMB share)**: thư mục được chia sẻ qua mạng, truy cập bằng đường dẫn {{HU-CAU\\fs01\\Finance}}; share permission chỉ có ba mức thô Read / Change / Full Control.
- **Access token**: "thẻ ra vào" Windows tạo lúc đăng nhập, liệt kê user SID và SID mọi nhóm của user (kèm một số quyền đặc biệt). Mỗi lần mở file, Windows so token với ACE mà không cần hỏi lại domain controller cho từng file, nhờ vậy truy cập nhanh.

### Group scope trong AD: global, domain local, universal

AD có ba loại **scope** (phạm vi) cho security group. Hiểu scope để lồng nhóm đúng và để không gây lỗi replication:

| Scope | Thành viên có thể là | Thường dùng để |
|---|---|---|
| **Global** | User, computer, global group khác **cùng domain** | Gom thành viên theo phòng ban/chức năng (ví dụ GG-Finance-Staff), không gắn quyền tài nguyên trực tiếp |
| **Domain local** | User, global, universal từ **bất kỳ domain nào trong forest**; domain local khác cùng domain | Đại diện cho quyền trên **một tài nguyên** (thư mục, mailbox, OU). ACL chỉ gán cho nhóm loại này |
| **Universal** | User, global, universal từ bất kỳ domain nào trong forest | Dùng chung xuyên nhiều domain (ví dụ nhóm xem báo cáo toàn tập đoàn); thành viên được replicate qua Global Catalog nên thay đổi nhiều có thể tốn replication |

**AGDLP** là quy tắc xếp lớp kinh điển: **A**ccounts (user) vào **G**lobal groups, global groups vào **D**omain **L**ocal groups, rồi **P**ermissions (ACL) gán cho domain local group. Ví dụ với công ty HƯ CẤU:

~~~text
alice (user)
  → GG-Finance-Staff        (Global, domain HU-CAU.LOCAL)
    → DL-FS-Finance-RW      (Domain Local, đặt trên file server fs01)
      → Allow Modify trên \\\\fs01\\Finance

ACL của \\\\fs01\\Finance chỉ có một dòng: DL-FS-Finance-RW : Allow Modify
~~~

Khi alice chuyển sang phòng Kế toán, bạn chỉ gỡ alice khỏi GG-Finance-Staff và thêm vào GG-Accounting-Staff; ACL trên fs01 không đổi. Khi cần cấp quyền thư mục mới cho cả phòng, bạn tạo nhóm domain local mới (hoặc thêm GG-Finance-Staff vào nhóm domain local đã có), thay vì thêm 50 user vào ACL. Kiểm toán cũng dễ: "ai có quyền" trả lời bằng "nhóm nào nằm trong ACL, nhóm đó chứa ai". Khi có nhiều domain, thêm Universal ở giữa thành **AGUDLP** (Accounts → Global → Universal → Domain local → Permissions).

### Group nesting, token và quyền cộng dồn

**Nesting (lồng nhóm)** là đưa một group làm thành viên của group khác. AD cho phép lồng nhiều tầng, nhưng thực tế nên giữ **nông (khoảng 3–5 tầng)** và có quy ước. Lý do: mỗi tầng lồng làm token của user dài thêm; khi token quá lớn (token bloat, liên quan giới hạn MaxTokenSize của Windows), đăng nhập chậm hoặc lỗi, và việc truy vết "quyền này từ đâu ra" rất mệt. Universal group còn làm tăng dữ liệu replication.

Khi alice đăng nhập, Windows/LSA xây token bằng cách lấy SID của alice, rồi **duyệt đệ quy** mọi nhóm mà alice là thành viên (trực tiếp và gián tiếp), thêm SID của tất cả vào token. Ví dụ token có các SID:

~~~text
alice (S-1-5-21-...-1105)
GG-Finance-Staff (S-1-5-21-...-2101)
DL-FS-Finance-RW (S-1-5-21-...-3105)
GG-AllStaff (S-1-5-21-...-2005)
DL-FS-ReadOnly (S-1-5-21-...-3101)
~~~

Khi mở một file trên fs01, Windows lấy token đối chiếu với ACL. Quy tắc:

- **Allow cộng dồn**: mọi ACE Allow khớp với bất kỳ SID nào trong token đều có hiệu lực; quyền là **hợp** của các Allow (ví dụ nhóm này cho Read, nhóm kia cho Write thì user có cả hai, không phải "nhóm mới ghi đè nhóm cũ").
- **Không có Allow nào khớp** thì không có quyền, kể cả khi user là chủ sở hữu file (owner có ngầm quyền đổi quyền Read/Write permissions nhưng không tự động có quyền đọc nội dung nếu không có ACE Allow).
- **Chỉ tính nhóm đã có trong token tại thời điểm đăng nhập**. Thêm alice vào nhóm mới thì phiên đăng nhập cũ chưa thấy quyền mới cho tới khi alice đăng xuất/đăng nhập lại (hoặc lấy vé Kerberos mới). Đây là lý do hay gặp: admin nói "tôi đã thêm nhóm rồi" nhưng user vẫn bị từ chối vì chưa đăng nhập lại.

### Deny thắng Allow — kể cả Deny kế thừa

Quy tắc quyết định của Windows rất đơn giản nhưng hay bị hiểu sai: **nếu có bất kỳ ACE Deny nào khớp với token cho quyền đó thì quyền đó bị từ chối, bất kể có bao nhiêu ACE Allow khớp.** Một Deny **kế thừa** từ thư mục cha cũng thắng một Allow đặt trực tiếp trên file. Không phải "ACE đặt sau thắng" hay "explicit thắng inherited" — thứ tự hiển thị trong tab Security chỉ để dễ đọc, bản thân Windows luôn xử lý Deny trước Allow.

Ví dụ: thư mục HR có ACE kế thừa "Deny Write" cho nhóm GG-Contractors (để nhà thầu không sửa tài liệu), trong khi alice nằm cả trong GG-Employees (được Allow Modify) và GG-Contractors:

| ACE khớp với alice | Kết quả cho Write |
|---|---|
| DL-HR-Employees: Allow Modify | Có Allow |
| GG-Contractors: Deny Write (kế thừa) | **Có Deny → từ chối** |

Kết quả: alice vẫn đọc được (Read không bị Deny) nhưng không ghi được. Cách sửa đúng là **gỡ alice khỏi nhóm bị Deny** (hoặc sửa ACE Deny nếu chính sách sai), không phải thêm alice vào một nhóm Allow khác — thêm bao nhiêu Allow cũng không thắng được Deny.

Vì Deny khó nhìn thấy và khó vận hành, thực hành tốt là **hạn chế dùng Deny ACE**; ưu tiên thiết kế nhóm sao cho chỉ có Allow. Khi bắt buộc dùng Deny (ví dụ chặn toàn bộ nhà thầu truy cập thư mục lương), phải ghi tài liệu, review định kỳ, và tuyệt đối tránh Deny cho **Everyone** vì nó chặn cả quản trị viên cho tới khi họ giành quyền sở hữu (take ownership).

### NTFS permission và share permission: hai lớp cửa

Khi truy cập file qua mạng SMB (ví dụ Explorer mở {{HU-CAU\\fs01\\Finance\\baocao.xlsx}}), quyền phải qua **hai lớp**:

1. **Share permission** trên thư mục được chia sẻ: chỉ gồm **Read**, **Change**, **Full Control** (thô, không phân biệt từng file).
2. **NTFS permission** trên file/thư mục thật: chi tiết hơn nhiều, gồm Full control, Modify, Read & execute, List folder contents, Read, Write và các quyền đặc biệt (Special permissions/Advanced).

Quyền hiệu lực qua mạng là **phần giao = mức chặt hơn** của hai lớp. Ví dụ bảng:

| Share permission | NTFS permission | Quyền hiệu lực qua mạng |
|---|---|---|
| Full Control | Read & execute | **Read** |
| Change | Modify | **Modify** (tương đương mức Change) |
| Read | Full Control | **Read** |
| Full Control | Full Control | **Full Control** |
| Change | Read | **Read** |
| Read | Write | **Read** |

Nếu user ngồi trực tiếp tại fs01 (đăng nhập console/RDP, mở ổ đĩa cục bộ), **share permission không áp dụng**, chỉ còn NTFS. Đây là lý do một user "ở server bấm được nhưng qua mạng không sửa được": NTFS cho Modify nhưng share chỉ cho Read. Ngược lại, nhiều team hiện đại đặt share permission = **Full Control** (hoặc Change) cho một nhóm quản trị và để **NTFS làm lớp kiểm soát chi tiết**; đó là thực hành phổ biến vì dễ quản lý hơn, nhưng ý nghĩa bảo mật vẫn phải bảo đảm cả hai lớp đúng. Tuyệt đối không để share cho Everyone Full Control rồi chỉ trông vào NTFS, vì một lỗi ACL trên NTFS sẽ mở toang cả share.

~~~flow
title: Quyền hiệu lực khi user mở thư mục qua SMB
dir: TB
user[User đăng nhập] -> token[Access token: user SID + SID các nhóm]
token -> smb{Truy cập qua mạng SMB?}
smb -> share[Kiểm tra share permission]: có
smb -> ntfs: không, chỉ xét NTFS
share -> ntfs[Kiểm tra NTFS ACE]
ntfs -> deny{Có ACE Deny khớp?}
deny -> result[Từ chối truy cập]: có
deny -> allow{Có ACE Allow khớp?}: không
allow -> result: không
allow -> ok[Cho phép]: có
~~~

### Kiểm tra thực tế bằng công cụ Windows

~~~text
# Các nhóm thực sự có trong token đăng nhập hiện tại (gồm cả nhóm lồng nhau)
whoami /groups

# Chỉ liệt kê nhóm trực tiếp của user trong AD (không gồm nhóm lồng)
Get-ADUser alice -Properties MemberOf | Select-Object -ExpandProperty MemberOf

# Liệt kê thành viên của một nhóm, đi xuyên các nhóm lồng nhau
Get-ADGroupMember "DL-FS-Finance-RW" -Recursive

# Xem ACL NTFS của thư mục
icacls "D:\Shares\Finance"

# Xem quyền share SMB (khác với NTFS)
Get-SmbShareAccess -Name Finance
~~~

Trong Explorer, **Properties → Security → Advanced → Effective access** cho phép chọn một user/group để xem quyền NTFS hiệu lực sau khi tính mọi nhóm lồng nhau — công cụ đầu tiên nên dùng khi user báo "không có quyền dù đã thêm nhóm". Tab này tính NTFS; share permission phải xem riêng bằng {{Get-SmbShareAccess}} và nhớ hợp nhất theo mức chặt hơn.

### Vòng lặp nhóm và thuật toán duyệt an toàn

Giao diện AD và nhiều API từ chối tạo vòng thành viên trực tiếp, nhưng dữ liệu nhập từ hệ thống cũ, script LDAP, đồng bộ lỗi hoặc cấu trúc qua nhiều domain/SIDHistory vẫn có thể tạo ra đồ thị nhóm có vòng (A là thành viên của B, B là thành viên của A). Vì vậy mọi thuật toán tự duyệt nhóm phải dùng **tập visited** (đánh dấu SID/tên nhóm đã gặp) trước khi thêm vào hàng đợi/đệ quy:

~~~java
// Ý tưởng lan truyền nhóm bằng BFS, an toàn với vòng
Set<String> principals = new HashSet<>();
Deque<String> queue = new ArrayDeque<>();
principals.add(user);
queue.add(user);
while (!queue.isEmpty()) {
    String cur = queue.poll();
    for (String group : membership.getOrDefault(cur, List.of())) {
        if (principals.add(group)) {   // trả về false nếu đã có -> không lặp vô hạn
            queue.add(group);
        }
    }
}
~~~

Không có visited, một vòng A → B → A sẽ làm đệ quy tràn stack hoặc vòng lặp vô hạn. Khi duyệt bằng đệ quy, độ sâu chuỗi nhóm cũng có thể gây stack overflow với dữ liệu lớn; BFS/DFS với hàng đợi và visited an toàn hơn. Token builder của Windows cũng làm tương tự: nó gom SID theo tập hợp, gặp SID đã có thì bỏ qua.

### Ví dụ đời thực (HƯ CẤU)

Công ty HƯ CẤU có domain {{HU-CAU.LOCAL}}, file server fs01 chia sẻ thư mục Finance theo AGDLP: {{GG-Finance-Staff}} (Global) nằm trong {{DL-FS-Finance-RW}} (Domain Local) được Allow Modify trên {{D:\\Shares\\Finance}}. Chính sách bảo mật có một ACE kế thừa "Deny Write" cho nhóm {{GG-Contractors}} trên thư mục Finance để nhà thầu kiểm toán chỉ đọc được hồ sơ.

Một ngày, anh Nam (nhân viên kế toán) báo mở được file Excel nhưng bấm Save bị "Access is denied", dù helpdesk đã thêm anh vào một nhóm Allow Write mới. Điều tra mất khoảng 15 phút: chạy {{whoami /groups}} trên máy Nam thấy token có cả {{GG-Finance-Staff}} và {{GG-Contractors}}; chạy {{icacls "D:\\Shares\\Finance"}} thấy ACE kế thừa {{(DENY)(W)}} cho {{GG-Contractors}}; tab Effective access xác nhận Write bị từ chối. Nguyên nhân gốc: đợt nhập danh sách nhân sự từ file Excel của bộ phận hành chính đã thêm nhầm 4 nhân viên kế toán vào nhóm nhà thầu. Xử lý: gỡ 4 người khỏi {{GG-Contractors}}, yêu cầu họ đăng xuất/đăng nhập lại để token mới có hiệu lực, và thêm script kiểm tra user nào thuộc cả nhóm Allow và nhóm Deny. Kết quả: quyền ghi của 4 người hoạt động lại sau khoảng 20 phút; phát hiện thêm 1 nhóm khác có xung đột tương tự nhờ báo cáo review quyền hằng quý. Bài học: khi "đã thêm nhóm mà vẫn không được", hãy kiểm tra **Deny**, **token cũ chưa refresh** và **share vs NTFS**, chứ đừng thêm tiếp nhóm Allow.

### Lỗi hay gặp

1. **Gán ACE trực tiếp cho user** thay vì nhóm: ACL phình to, nghỉ việc vẫn còn quyền, audit không làm được.
2. **Lồng nhóm quá sâu / quá nhiều nhóm**: token bloat làm chậm hoặc lỗi đăng nhập, khó truy vết; giữ quy ước AGDLP và review.
3. **Dùng Deny ACE bừa bãi**: Deny thắng Allow nên gây sự cố khó hiểu; Deny cho Everyone chặn cả admin; chỉ dùng có tài liệu.
4. **Quên share permission**: NTFS Full Control nhưng share Read thì qua mạng vẫn chỉ đọc; ngược lại user ở local server sửa được.
5. **Tưởng thay đổi nhóm có hiệu lực ngay**: token cũ còn hiệu lực tới khi user đăng nhập lại.
6. **Chỉ xem MemberOf trực tiếp**: bỏ sót nhóm lồng và nhóm qua nhiều tầng; dùng {{whoami /groups}} hoặc duyệt đệ quy có visited.
7. **Cấp quyền cho Domain Users hoặc Everyone**: mọi user trong domain đều thuộc Domain Users, nên quyền này rộng như "toàn công ty".
8. **Không xử lý vòng nhóm trong code tự viết**: script đồng bộ/quyền treo vô hạn.
9. **Xoá và tạo lại account trùng tên**: SID mới, mất nhóm cũ; phải gán lại hoặc giữ account và disable thay vì xoá ngay.

### Trả lời mẫu khi phỏng vấn

Em cấp quyền theo nhóm và AGDLP: user vào global group theo phòng ban, global group vào domain local group đại diện quyền trên tài nguyên, ACL chỉ gán cho domain local group. Khi user đăng nhập, Windows tạo access token gồm SID user và SID mọi nhóm trực tiếp lẫn gián tiếp; quyền là cộng dồn các Allow khớp token, nhưng bất kỳ Deny nào khớp — kể cả Deny kế thừa — sẽ thắng mọi Allow. Vì vậy em hạn chế dùng Deny; nếu user bị từ chối sau khi "đã thêm nhóm", em kiểm tra token đã refresh chưa, có Deny từ nhóm khác không, và share với NTFS có chặt hơn ý muốn không. Với share SMB, quyền hiệu lực qua mạng là mức chặt hơn giữa share permission và NTFS permission; truy cập local chỉ áp NTFS. Em cũng giữ cây nhóm nông, tránh token bloat, và mọi đoạn code duyệt nhóm đều dùng tập visited để chống vòng lặp.

### Liên hệ phỏng vấn

Interviewer hay hỏi tiếp: vì sao AGDLP, khác biệt group scope, token bloat, vì sao thêm nhóm mà user vẫn không có quyền, Deny kế thừa thắng Allow đặt trực tiếp thế nào, share permission áp dụng cho local hay network, và cách kiểm tra Effective access. Hai bài tập dưới đây cho bạn tự viết thuật toán lan truyền nhóm có chống vòng lặp kèm Deny, và mô phỏng phép giao share/NTFS.

> Senior tip: Hãy coi quyền là dữ liệu cần kiểm kê như tài sản. Đặt quy ước nhóm rõ ràng (ví dụ tiền tố GG-, DL-), ghi chú mọi Deny ACE trong tài liệu, review quyền định kỳ bằng báo cáo user thuộc nhiều nhóm xung đột, và khi điều tra sự cố "không có quyền" hãy bắt đầu từ {{whoami /groups}} trên máy user kèm tab Effective access trên file server thay vì đoán.
`,
  exercises: [
    {
      title: 'EffectiveAccess.resolve: lan truyền nhóm lồng nhau có chống vòng lặp và Deny thắng Allow',
      prompt: `Trong AD, một user nhận quyền qua mọi security group mà họ là thành viên trực tiếp hoặc gián tiếp (nhóm lồng nhau). Viết {{EffectiveAccess.resolve(user, membership, aces)}} trả về tập quyền hiệu lực ({{Set<String>}}) của user.

- {{membership}}: {{Map<String, List<String>>}} — key là tên user hoặc group, value là danh sách các nhóm mà key là thành viên **trực tiếp** (quan hệ con → cha). Ví dụ alice nằm trong GG-Finance thì membership có alice → [GG-Finance]. Chuỗi lồng nhau có thể tạo vòng (X → Y, Y → X): phải xử lý để không lặp vô hạn.
- {{aces}}: danh sách {{Ace(principal, permission, allow)}}. Một ACE khớp nếu principal là chính user hoặc là bất kỳ group nào trong tập nhóm hiệu lực (kể cả gián tiếp).
- Quyền hiệu lực: một permission được cấp nếu có **ít nhất một ACE Allow khớp** và **không có ACE Deny nào khớp**. Deny thắng Allow; Allow từ nhiều nhóm cộng dồn.
- Tên user/group so khớp đúng nguyên văn (phân biệt hoa thường trong bài tập này cho đơn giản).
- Trả về {{Set<String>}}; thứ tự không quan trọng.`,
      starter: `import java.util.*;

record Ace(String principal, String permission, boolean allow) {}

class EffectiveAccess {
    static Set<String> resolve(String user, Map<String, List<String>> membership, List<Ace> aces) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.util.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static Ace allow(String principal, String permission) { return new Ace(principal, permission, true); }
    static Ace deny(String principal, String permission) { return new Ace(principal, permission, false); }

    public static void main(String[] args) {
        check("nested groups accumulate allow", () -> {
            Map<String, List<String>> m = Map.of(
                "alice", List.of("GG-Finance"),
                "GG-Finance", List.of("DL-Finance-RW", "GG-AllStaff"),
                "DL-Finance-RW", List.of("DL-Root")
            );
            List<Ace> aces = List.of(
                allow("DL-Root", "READ"),
                allow("DL-Finance-RW", "WRITE"),
                allow("alice", "DELETE")
            );
            eq(Set.of("READ", "WRITE", "DELETE"), EffectiveAccess.resolve("alice", m, aces));
        });

        check("deny from one nested group overrides allow from another", () -> {
            Map<String, List<String>> m = Map.of(
                "alice", List.of("GG-Editor", "GG-Contractor"),
                "GG-Editor", List.of("DL-Finance-RW"),
                "GG-Contractor", List.of("DL-Finance-DenyWrite")
            );
            List<Ace> aces = List.of(
                allow("DL-Finance-RW", "READ"),
                allow("DL-Finance-RW", "WRITE"),
                deny("DL-Finance-DenyWrite", "WRITE")
            );
            eq(Set.of("READ"), EffectiveAccess.resolve("alice", m, aces));
        });

        check("direct deny on the user wins over group allow", () -> {
            Map<String, List<String>> m = Map.of("alice", List.of("GG-Finance"));
            List<Ace> aces = List.of(
                allow("GG-Finance", "READ"),
                allow("GG-Finance", "WRITE"),
                deny("alice", "WRITE")
            );
            eq(Set.of("READ"), EffectiveAccess.resolve("alice", m, aces));
        });

        check("membership cycle terminates and collects outer groups", () -> {
            Map<String, List<String>> m = Map.of(
                "alice", List.of("A"),
                "A", List.of("B"),
                "B", List.of("A", "C"),
                "C", List.of("D"),
                "D", List.of("B")
            );
            List<Ace> aces = List.of(
                allow("A", "WRITE"),
                deny("C", "WRITE"),
                allow("D", "READ")
            );
            eq(Set.of("READ"), EffectiveAccess.resolve("alice", m, aces));
        });

        check("unrelated principal is ignored", () -> {
            Map<String, List<String>> m = Map.of(
                "alice", List.of("GG-Finance"),
                "bob", List.of("GG-Admin")
            );
            List<Ace> aces = List.of(
                allow("GG-Admin", "FULL"),
                allow("GG-Finance", "READ")
            );
            eq(Set.of("READ"), EffectiveAccess.resolve("alice", m, aces));
        });

        check("multiple allows still lose to one deny", () -> {
            Map<String, List<String>> m = Map.of(
                "alice", List.of("G1", "G2", "G3")
            );
            List<Ace> aces = List.of(
                allow("G1", "WRITE"),
                allow("G2", "WRITE"),
                deny("G3", "WRITE")
            );
            eq(Set.of(), EffectiveAccess.resolve("alice", m, aces));
        });

        check("user with no groups still gets direct allow", () -> {
            List<Ace> aces = List.of(allow("alice", "READ"));
            eq(Set.of("READ"), EffectiveAccess.resolve("alice", Map.of(), aces));
        });

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

record Ace(String principal, String permission, boolean allow) {}

class EffectiveAccess {
    static Set<String> resolve(String user, Map<String, List<String>> membership, List<Ace> aces) {
        Set<String> principals = new HashSet<>();
        Deque<String> queue = new ArrayDeque<>();
        principals.add(user);
        queue.add(user);
        while (!queue.isEmpty()) {
            String cur = queue.poll();
            for (String parent : membership.getOrDefault(cur, Collections.emptyList())) {
                if (principals.add(parent)) {
                    queue.add(parent);
                }
            }
        }
        Set<String> allow = new HashSet<>();
        Set<String> deny = new HashSet<>();
        for (Ace a : aces) {
            if (!principals.contains(a.principal())) continue;
            if (a.allow()) allow.add(a.permission());
            else deny.add(a.permission());
        }
        allow.removeAll(deny);
        return allow;
    }
}`,
      hints: [
        'Dùng BFS với hàng đợi và tập visited: bắt đầu từ user, lần lượt thêm mọi nhóm cha từ membership.',
        'Chỉ thêm group vào hàng đợi khi tập visited chưa có nó (Set.add trả về false nếu đã tồn tại).',
        'Sau khi có tập principal hiệu lực, gom permission của các ACE Allow khớp vào một Set, các ACE Deny khớp vào Set khác rồi removeAll.'
      ],
      explain: `Điểm cốt lõi là **bao đóng bắc cầu** (transitive closure) của quan hệ thành viên nhóm: user → nhóm trực tiếp → nhóm của nhóm → ...; tập visited vừa tránh lặp vô hạn khi có vòng, vừa tránh thêm trùng. Duyệt bằng BFS/DFS đều được, nhưng BFS dùng hàng đợi tránh stack overflow nếu chuỗi nhóm dài.

Lỗi hay gặp:
- Duyệt đệ quy không có visited: gặp vòng A ↔ B là treo chương trình hoặc tràn stack.
- Quên user không nằm trong {{membership}}: phải luôn coi user là principal hiệu lực để ACE gán trực tiếp cho user vẫn có tác dụng.
- Cộng quyền sai cách: gộp Allow và Deny vào cùng một Set rồi trả về, hoặc để Deny bị Allow "ghi đè" tùy thứ tự duyệt. Phải luôn loại permission có trong tập Deny.
- Deny của nhóm không khớp token (không liên quan) vẫn bị áp: chỉ xét ACE có principal trong tập hiệu lực.

Trong AD thật, token còn chứa quyền đặc biệt và SIDHistory, ACL có ACE kế thừa và ACE theo loại object; bài tập mô phỏng đúng phần lõi: cộng dồn Allow, Deny thắng Allow, lan truyền nhóm có chống vòng. Sau khi thay đổi nhóm, nhớ rằng user phải đăng nhập lại mới có token mới.`,
    },
    {
      title: 'SmbAcl.effective: quyền hiệu lực qua mạng là phép giao share và NTFS',
      prompt: `Một user truy cập thư mục trên file server Windows qua SMB (ví dụ {{HU-CAU\\fs01\\Finance}}). Quyền hiệu lực phụ thuộc cả share permission và NTFS permission.

Viết {{SmbAcl.effective(boolean viaNetwork, String share, String ntfs)}} trả về một chuỗi mức quyền: {{"NONE"}}, {{"READ"}}, {{"CHANGE"}} hoặc {{"FULL"}}.

Quy đổi mức (số càng lớn càng mạnh):
- share: {{"NONE"}} = 0, {{"READ"}} = 1, {{"CHANGE"}} = 2, {{"FULL"}} = 3.
- ntfs: {{"NONE"}} = 0, {{"READ"}} = 1, {{"MODIFY"}} = 2, {{"FULL"}} = 3.
- Khi truy cập qua mạng (viaNetwork = true): mức hiệu lực = **min** của mức share và mức NTFS — quyền chặt hơn thắng.
- Khi truy cập trực tiếp console/RDP (viaNetwork = false): share permission không áp dụng, chỉ dùng mức NTFS.
- Trả về theo thang chung: 0 → NONE, 1 → READ, 2 → CHANGE, 3 → FULL (NTFS MODIFY ở mức 2 trả về CHANGE).

Chuỗi đầu vào luôn là một trong các giá trị nêu trên.`,
      starter: `import java.util.*;

class SmbAcl {
    static String effective(boolean viaNetwork, String share, String ntfs) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.util.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }

    public static void main(String[] args) {
        check("network: share FULL + ntfs MODIFY -> CHANGE", () ->
            eq("CHANGE", SmbAcl.effective(true, "FULL", "MODIFY")));
        check("network: share READ + ntfs FULL -> READ", () ->
            eq("READ", SmbAcl.effective(true, "READ", "FULL")));
        check("network: share CHANGE + ntfs READ -> READ", () ->
            eq("READ", SmbAcl.effective(true, "CHANGE", "READ")));
        check("network: share FULL + ntfs NONE -> NONE", () ->
            eq("NONE", SmbAcl.effective(true, "FULL", "NONE")));
        check("network: share NONE + ntfs FULL -> NONE", () ->
            eq("NONE", SmbAcl.effective(true, "NONE", "FULL")));
        check("local access ignores share: share NONE + ntfs FULL -> FULL", () ->
            eq("FULL", SmbAcl.effective(false, "NONE", "FULL")));
        check("local access: share READ + ntfs MODIFY -> CHANGE", () ->
            eq("CHANGE", SmbAcl.effective(false, "READ", "MODIFY")));
        check("network: share CHANGE + ntfs FULL -> CHANGE", () ->
            eq("CHANGE", SmbAcl.effective(true, "CHANGE", "FULL")));

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class SmbAcl {
    static String effective(boolean viaNetwork, String share, String ntfs) {
        int ntfsLevel = levelNtfs(ntfs);
        int finalLevel = viaNetwork ? Math.min(levelShare(share), ntfsLevel) : ntfsLevel;
        if (finalLevel <= 0) return "NONE";
        if (finalLevel == 1) return "READ";
        if (finalLevel == 2) return "CHANGE";
        return "FULL";
    }

    private static int levelShare(String s) {
        if ("FULL".equals(s)) return 3;
        if ("CHANGE".equals(s)) return 2;
        if ("READ".equals(s)) return 1;
        return 0;
    }

    private static int levelNtfs(String s) {
        if ("FULL".equals(s)) return 3;
        if ("MODIFY".equals(s)) return 2;
        if ("READ".equals(s)) return 1;
        return 0;
    }
}`,
      hints: [
        'Viết hai hàm riêng quy đổi chuỗi share và NTFS sang số 0..3 trước; đừng so sánh chuỗi trực tiếp.',
        'viaNetwork = true thì lấy Math.min(mức share, mức NTFS); viaNetwork = false thì chỉ lấy mức NTFS.',
        'Một hàm quy đổi số chung về chuỗi NONE/READ/CHANGE/FULL.'
      ],
      explain: `Qua mạng SMB, quyền hiệu lực là **phần giao** của share permission (ba mức thô) và NTFS permission (chi tiết hơn), tức là mức chặt hơn. Truy cập local/RDP không đi qua SMB share nên chỉ kiểm tra NTFS. Vì NTFS có thêm mức Modify tương đương mức 2, ta quy cả hai về thang 0..3 rồi lấy min và đổi ngược về tên chung.

Lỗi hay gặp: so sánh theo chuỗi (CHANGE < READ theo alphabet nhưng mạnh hơn), quên áp share khi truy cập qua mạng, hoặc cộng hai mức lại thay vì lấy min. Trong thực tế NTFS còn có các quyền chi tiết (Write Attributes, Delete subfolders, Take ownership) không biểu diễn đủ bằng bốn mức; khi thiết kế share bạn phải xem cả quyền đặc biệt nếu chúng được dùng. Cách kiểm tra trên Windows: tab Effective access cho NTFS, Get-SmbShareAccess cho share, và luôn thử từ máy client qua UNC để thấy đúng trải nghiệm người dùng.`,
    }
  ],
  check: [
    {
      q: 'User là thành viên của nhiều nhóm lồng nhau, mỗi nhóm có ACE Allow khác nhau và một nhóm có ACE Deny Write. Quyền Write của user thế nào?',
      options: [
        'Được phép vì có nhiều Allow hơn Deny',
        'Được phép nếu Allow là explicit còn Deny là inherited',
        'Bị từ chối vì bất kỳ Deny nào khớp token đều thắng mọi Allow',
        'Tùy thứ tự ACE trong tab Security'
      ],
      answer: 2,
      explain: 'Windows luôn xử lý Deny trước Allow: chỉ cần một ACE Deny khớp token (kể cả Deny kế thừa) là quyền đó bị từ chối, không phụ thuộc số lượng Allow hay thứ tự hiển thị.'
    },
    {
      q: 'Share permission là Read, NTFS permission là Full Control. User mở thư mục qua mạng UNC. Quyền hiệu lực là gì?',
      options: [
        'Full Control vì NTFS chi tiết hơn share',
        'Read vì qua mạng quyền hiệu lực là mức chặt hơn giữa share và NTFS',
        'Read + Full Control cộng lại thành Full Control',
        'Không truy cập được vì hai lớp phải giống nhau'
      ],
      answer: 1,
      explain: 'Qua SMB, quyền hiệu lực là giao (min) của share và NTFS; share Read giới hạn còn Read dù NTFS cho Full Control. Nếu user ngồi trực tiếp trên server thì share không áp dụng và sẽ có Full Control.'
    },
    {
      q: 'Một ACE Deny Write được kế thừa từ thư mục cha, trên file có ACE Allow Write đặt trực tiếp cho nhóm của user. User có ghi được file không?',
      options: [
        'Không, Deny kế thừa vẫn thắng Allow đặt trực tiếp',
        'Có, vì Allow đặt trực tiếp mạnh hơn ACE kế thừa',
        'Có, vì kế thừa chỉ là gợi ý',
        'Chỉ khi user là chủ sở hữu file'
      ],
      answer: 0,
      explain: 'Deny luôn thắng Allow bất kể Allow là explicit hay inherited. Muốn ghi được phải gỡ user khỏi nhóm bị Deny hoặc sửa ACE Deny, thêm Allow khác không giúp.'
    },
    {
      q: 'AGDLP là quy tắc sắp xếp nhóm nào sau đây?',
      options: [
        'Permissions → Domain Local → Global → Accounts',
        'Accounts → Domain Local → Global → Permissions',
        'Global → Accounts → Permissions → Domain Local',
        'Accounts → Global groups → Domain Local groups → Permissions'
      ],
      answer: 3,
      explain: 'AGDLP: Accounts (user) vào Global groups, Global lồng vào Domain Local groups, rồi Permissions (ACL) gán cho Domain Local. Nhờ vậy ACL ổn định khi nhân sự thay đổi và dễ audit.'
    }
  ],
  related: ['sysadmin-021', 'sysadmin-017', 'devops-065'],
  tags: ['Active Directory', 'group nesting', 'AGDLP', 'NTFS', 'share permission', 'Deny', 'ACL'],
  refs: [
    {
      type: 'doc',
      title: 'Microsoft Learn — Active Directory security groups',
      url: 'https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/manage/understand-security-groups'
    },
    {
      type: 'doc',
      title: 'Microsoft Learn — Active Directory security principals',
      url: 'https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/manage/understand-security-principals'
    },
    {
      type: 'doc',
      title: 'Microsoft Learn — Access control lists (Windows)',
      url: 'https://learn.microsoft.com/en-us/windows/win32/secauthz/access-control-lists'
    }
  ]
},
{
  id: 'lesson-sysadmin-011',
  track: 'sysadmin',
  order: 11,
  title: 'Chứng chỉ TLS: chuỗi tin cậy, SAN, wildcard, ACME và giám sát hết hạn',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích chuỗi tin cậy leaf → intermediate → root và vì sao thiếu intermediate gây lỗi',
    'Phân biệt CN và SAN, quy tắc wildcard, vì sao wildcard cần DNS-01',
    'Giải thích ACME (Let\'s Encrypt), loại challenge và quy trình renew tự động',
    'Thiết kế giám sát hết hạn chứng chỉ: probe đúng SNI, nhiều hostname, múi giờ, kênh cảnh báo, dead man\'s switch'
  ],
  body: `### Chứng chỉ TLS là gì và vì sao hết hạn lại thành sự cố

**Tóm tắt:** Một chứng chỉ **TLS** (X.509 certificate) là văn bản số được CA ký, gắn một **tên miền** (hoặc nhiều tên trong SAN) với một **public key**; client dùng chứng chỉ để xác thực server rồi thiết lập kênh mã hoá. Chứng chỉ có **thời hạn (validity)**, khi hết hạn trình duyệt, Java, curl, load balancer... đều từ chối kết nối. Vì vậy vận hành phải hiểu chuỗi tin cậy, cách cấp qua **ACME** (Let\'s Encrypt) và **giám sát hết hạn** đúng cách (đúng SNI, mọi hostname, múi giờ UTC, cảnh báo có người trực, kiểm tra cả job gia hạn).

Khi bạn mở {{https://api.hu-cau.vn}}, trước khi trao đổi dữ liệu, client (trình duyệt, Java HttpClient, curl) nhận chứng chỉ từ server và kiểm tra: chứng chỉ có hợp lệ về thời gian không, có được ký bởi chuỗi CA mà máy mình tin cậy không, tên miền mình đang gọi có nằm trong chứng chỉ không, chứng chỉ có bị thu hồi không (nếu client kiểm tra). Chỉ cần một điều sai là kết nối bị dừng. Hết hạn là sự cố kinh điển vì nó **xảy ra đúng giờ đã biết trước** nhưng vẫn làm sập API, vì thời điểm hết hạn nằm trong file/cấu hình chứ không ai theo dõi, hoặc job gia hạn âm thầm thất bại.

### X.509 certificate gồm những gì

| Trường | Ý nghĩa | Ghi chú vận hành |
|---|---|---|
| **Subject** | Tên chủ thể (thường là CN, tên miền) | Từ vài năm gần đây trình duyệt **không dùng CN** để khớp tên miền nữa, phải dùng SAN |
| **Issuer** | CA đã ký chứng chỉ | Phải khớp CA trong chuỗi tin cậy; sai issuer là do thiếu intermediate hoặc CA lạ |
| **Validity** | notBefore / notAfter | Thời gian **UTC**; đây là mốc gây sự cố hết hạn |
| **Public key** | Khoá công khai của server (RSA/ECDSA) | Kích thước, thuật toán; ECDSA phổ biến hơn vì nhẹ |
| **SAN** (subjectAltName) | Danh sách tên miền và/hoặc IP hợp lệ | Nơi client thực sự đối chiếu hostname; chứng chỉ multi-domain/wildcard thể hiện ở đây |
| **EKU** (extendedKeyUsage) | Mục đích sử dụng: serverAuth, clientAuth... | Thiếu serverAuth có thể bị từ chối dù chuỗi đúng |
| **BasicConstraints** | CA:TRUE/FALSE, pathLenConstraint | Chứng chỉ leaf phải CA:FALSE; intermediate CA chịu giới hạn độ sâu |
| **Serial number** | Số hiệu duy nhất trong CA | Dùng để theo dõi, thu hồi |
| **Chữ ký của CA** | Xác nhận CA đã ký nội dung chứng chỉ | Verify bằng public key của CA cha |

### Chuỗi tin cậy: leaf, intermediate, root và trust store

Chứng chỉ thực tế hầu như không được ký trực tiếp bởi root CA mà qua trung gian:

~~~text
Root CA (tự ký, nằm trong trust store của OS/browser/Java)
  └─ Intermediate CA (CA trung gian, ký bởi root)
       └─ Leaf certificate (chứng chỉ của api.hu-cau.vn)
~~~

- **Leaf** là chứng chỉ server gửi khi bắt tay TLS.
- **Intermediate** phải được server gửi kèm (file **fullchain** gồm leaf + intermediate) để client nối được từ leaf lên root.
- **Root** đã có sẵn trong **trust store** của client: Linux dùng bộ CA của hệ điều hành ({{ca-certificates}}, thường ở {{/etc/ssl/certs}}), trình duyệt có store riêng, Java có {{cacerts}} trong thư mục JDK ({{$JAVA_HOME/lib/security/cacerts}}, mật khẩu mặc định {{changeit}}), Windows có Windows Certificate Store.

Nếu server chỉ gửi leaf mà thiếu intermediate, client có thể nối qua cache hoặc AIA fetching (tải intermediate từ URL trong chứng chỉ) nên lỗi hay xuất hiện lúc test bằng trình duyệt nhưng **Java/curl/openssl báo lỗi**:

~~~text
curl: (60) SSL certificate problem: unable to get local issuer certificate
Java: javax.net.ssl.SSLHandshakeException: PKIX path building failed: sun.security.provider.certpath.SunCertPathBuilderException: unable to find valid certification path to requested target
~~~

Cách sửa phổ biến: cấu hình nginx/HAProxy/LB dùng file **fullchain** (ví dụ {{fullchain.pem}}) chứ không dùng {{cert.pem}} đơn lẻ. Với CA nội bộ (internal CA, ví dụ AD CS của công ty), root/intermediate nội bộ phải được cài vào trust store của các client gọi tới (đặc biệt Java app server và container).

**Thu hồi chứng chỉ (revocation)**: khi lộ private key hoặc chứng chỉ bị cấp sai, CA công bố trong **CRL** (danh sách hàng loạt) hoặc trả lời **OCSP** (truy vấn từng chứng chỉ). Nhiều client coi OCSP không bắt buộc vì làm chậm kết nối; bạn cũng nên dùng **OCSP stapling** để server đính sẵn phản hồi OCSP trong handshake. Thực tế phòng ngừa chính vẫn là giữ private key an toàn và chứng chỉ ngắn hạn.

### SAN vs CN và quy tắc wildcard

Client hiện đại đối chiếu hostname với **SAN**, không còn dùng **CN** (và nhiều CA hiện đại yêu cầu SAN bắt buộc). Ví dụ chứng chỉ cho {{api.hu-cau.vn}} phải có SAN: {{DNS:api.hu-cau.vn}}, có thể thêm {{DNS:hu-cau.vn}} hoặc IP {{IP:203.0.113.10}} nếu gọi theo IP. Gọi bằng IP mà SAN không có IP Address thì lỗi {{hostname mismatch}}.

**Wildcard** có quy tắc chặt hơn nhiều người tưởng. Một wildcard {{*.hu-cau.vn}} khớp:

| Hostname ví dụ | Khớp {{*.hu-cau.vn}}? | Lý do |
|---|---|---|
| {{api.hu-cau.vn}} | Có | Đúng một nhãn thay cho dấu * |
| {{www.hu-cau.vn}} | Có | Đúng một nhãn |
| {{hu-cau.vn}} | Không | Wildcard không khớp apex (nhiều tên miền), phải thêm SAN {{hu-cau.vn}} riêng |
| {{a.b.hu-cau.vn}} | Không | Wildcard chỉ thay **một nhãn**, không khớp nhiều nhãn |
| {{api.hu-cau.vn.evil.com}} | Không | Phải khớp toàn bộ tên miền, không so kiểu "chứa" |
| {{*.vn}} | Không | Không được cấp wildcard cho public suffix |

Một wildcard cũng **không khớp** chính chuỗi {{*.hu-cau.vn}} theo nghĩa literal; client phải chuẩn hoá chữ thường và bỏ dấu chấm cuối (FQDN). Giá trị wildcard tốt cho subdomain mới thêm nhanh, nhưng **một private key dùng chung cho mọi subdomain** nên rủi ro lớn hơn; nhiều tổ chức chỉ dùng wildcard nội bộ hoặc rất hạn chế. Với tên miền lộ lọt như {{*.hu-cau.vn}} bị lộ key, kẻ xấu có thể giả mạo bất kỳ subdomain nào.

### Loại CA và ACME (Let's Encrypt)

- **DV (Domain Validation)**: CA chỉ xác minh bạn kiểm soát tên miền; phổ biến cho web, cấp tự động.
- **OV (Organization Validation)**: CA xác minh pháp nhân tổ chức; danh tiếng cao hơn trong một số ngữ cảnh B2B.
- **EV (Extended Validation)**: kiểm tra chặt hơn; thanh địa chỉ của trình duyệt không còn hiển thị tên công ty như trước nên giá trị chủ yếu là chính sách/quy định.
- **Internal CA**: tự vận hành (AD CS, HashiCorp Vault PKI...), không tin cậy công khai, phải phân phối root vào trust store các client nội bộ.

**ACME** (Automatic Certificate Management Environment, RFC 8555) là giao thức chuẩn để CA công cộng (Let's Encrypt, ZeroSSL, Google Trust Services...) tự động cấp và gia hạn chứng chỉ DV. Client ACME (certbot, acme.sh, lego, cert-manager trên Kubernetes, Caddy built-in) tạo tài khoản, tạo khoá riêng, gửi CSR, chứng minh kiểm soát tên miền qua **challenge**, nhận chứng chỉ và tự renew.

| Challenge | Cách chứng minh | Dùng khi | Hạn chế |
|---|---|---|---|
| **HTTP-01** | Client đặt file tại {{http://domain/.well-known/acme-challenge/...}}, CA gọi HTTP port 80 vào | Web cơ bản, đơn giản | Phải mở port 80 ra Internet (hoặc redirect đúng), không cấp được wildcard |
| **DNS-01** | Client tạo bản ghi TXT {{_acme-challenge.domain}} qua API DNS provider | **Wildcard bắt buộc dùng DNS-01**; cấp được cả khi server nội bộ không mở port | Cần API token/quyền sửa DNS, chờ DNS propagate (TTL) |
| **TLS-ALPN-01** | CA kết nối TLS port 443 với ALPN acme-tls/1 | Khi chỉ có 443, không muốn mở 80 | Ít được dùng hơn, không hỗ trợ wildcard phổ biến |

~~~text
# Gia hạn / cấp mới bằng certbot cho web nginx
certbot --nginx -d api.hu-cau.vn -d www.hu-cau.vn

# Kiểm tra giả lập việc renew (không thay đổi file thật)
certbot renew --dry-run

# Xem trạng thái các chứng chỉ certbot đang quản lý
certbot certificates
~~~

Let's Encrypt cấp chứng chỉ **90 ngày**, client nên tự renew khi còn khoảng 30 ngày và chạy định kỳ (cron/systemd timer 2 lần/ngày để có nhiều cơ hội nếu lỗi tạm thời). Quy định **CA/B Forum SC-081** đang rút ngắn thời hạn tối đa: chứng chỉ công cộng tối đa **398 ngày** trước 15/03/2026, **200 ngày** từ 15/03/2026, **100 ngày** từ 15/03/2027, **47 ngày** từ 15/03/2029 (thời hạn tái sử dụng DCV cũng giảm tương ứng 200/100/10 ngày). Xu hướng là **tự động hoá gia hạn càng ngày càng bắt buộc**: chứng chỉ 47 ngày mà gia hạn bằng tay là bất khả thi.

Sau khi có chứng chỉ mới, **phải reload/restart đúng tất cả điểm kết thúc TLS** đang nạp file cũ: nginx, HAProxy, Load Balancer (đôi khi phải upload lên ACM/ALB), ingress controller, API gateway. Nếu chỉ reload nginx mà quên LB phía trước đang giữ chứng chỉ cũ thì người dùng vẫn gặp cảnh báo; nếu dùng LB kết thúc TLS và backend nội bộ TLS nữa thì phải kiểm cả hai chặng. Với cert trong Kubernetes, **cert-manager** tự cập nhật Secret và controller (ingress) reload theo dõi Secret để nạp lại.

### Giám sát hết hạn chứng chỉ đúng cách

Đừng dựa vào cảm giác "chắc certbot vẫn chạy". Bốn nguyên tắc:

1. **Probe đúng endpoint thật mà user gọi**, kèm **SNI** đúng hostname và kiểm tra **từ bên ngoài** (multi-region nếu có). Ai cũng từng thấy probe {{https://203.0.113.10}} báo ổn vì nhận được cert mặc định của server, trong khi gọi {{api.hu-cau.vn}} lại nhận chứng chỉ hết hạn khác. Công cụ kinh điển là **blackbox_exporter** của Prometheus với module HTTP/S cho phép cấu hình SNI, hoặc probe script gọi {{openssl s_client -servername}} từ nhiều điểm.
2. **Kiểm tra mọi hostname trong SAN/wildcard** và mọi chứng chỉ trên đường đi (LB, ingress, backend) — không chỉ hostname chính.
3. **Cảnh báo trước đủ lâu và có người trực**: ví dụ WARNING ở 30 ngày, CRITICAL ở 14 ngày và 7 ngày, EXPIRED ngay lập tức; cảnh báo gửi vào kênh on-call có người chịu trách nhiệm, không phải một email ít ai đọc.
4. **Giám sát cả job gia hạn (dead man's switch)**: cert còn 29 ngày nhưng job renew đã chết âm thầm thì báo động trước khi hết hạn. Ví dụ Pushgateway/cron monitoring, hoặc probe kiểm tra "lần chạy renew thành công cuối cùng" không quá 24 giờ. Đừng chỉ dựa vào output của cron vì cron không gửi mail nếu bạn quên cấu hình MAILTO/redirect.

Lệnh kiểm tra nhanh bằng OpenSSL (Linux/macOS/WSL):

~~~bash
# Lấy chứng chỉ server đang phục vụ đúng hostname (có SNI) và xem thông tin
echo | openssl s_client -connect api.hu-cau.vn:443 -servername api.hu-cau.vn 2>/dev/null \
  | openssl x509 -noout -subject -issuer -dates -ext subjectAltName

# Kiểm tra còn ít nhất 14 ngày không (exit code khác 0 nếu sắp hết hạn)
openssl x509 -in /etc/letsencrypt/live/api.hu-cau.vn/cert.pem -noout -checkend $((14*86400))
~~~

PromQL gợi ý khi dùng blackbox_exporter:

~~~text
(probe_ssl_earliest_cert_expiry{job="blackbox-https"} - time()) < 14 * 86400
~~~

Lưu ý ngưỡng 14 ngày ở trên áp cho chứng chỉ 90 ngày; khi ngày hết hạn bị đẩy lên 100/47 ngày (SC-081), ngưỡng cảnh báo phải điều chỉnh theo chu kỳ renew thực tế để không báo động quá sớm hoặc quá muộn.

~~~flow
title: Client kiểm tra chứng chỉ api.hu-cau.vn
dir: TB
client[Client gọi https] -> server[TLS server:443]
server -> client: leaf + intermediate
client -> san{SAN khớp hostname?}
san -> fail[Handshake fail]: không
san -> chain{Ký bởi CA trong trust store?}: có
chain -> fail: không
chain -> time{Nằm trong notBefore..notAfter?}: có
time -> fail: không
time -> ok[Trao đổi khoá, kết nối HTTPS]: có
~~~

### Ví dụ đời thực (HƯ CẤU)

HƯ CẤU dùng chứng chỉ wildcard {{*.hu-cau.vn}} cấp qua Let's Encrypt, dùng DNS-01 với token API của nhà cung cấp DNS lưu trong file của user {{certbot}} trên máy bastion, cấu hình nạp vào nginx và sau đó upload tay lên Load Balancer (chưa tự động hoá bước upload).

Ngày 05/01/2027, bộ phận security xoá token DNS cũ và tạo token mới, nhưng quên cập nhật file credential trên bastion. Job certbot renew chạy hằng ngày vẫn có exit code 0 ở một số lần vì cert còn hạn nên certbot **bỏ qua** việc renew khi chưa tới ngưỡng (mặc định renew khi còn 30 ngày); không ai để ý. Đến 10:00 UTC ngày 15/01/2027 (17:00 giờ Việt Nam), chứng chỉ hết hạn. Các API trên {{api.hu-cau.vn}} bắt đầu lỗi kết nối từ Java client ({{PKIX path building failed}}) và trình duyệt người dùng báo "Your connection is not private". Probe giám sát cũ chỉ kiểm tra {{https://203.0.113.10}} **không SNI** nên mỗi ngày nhận chứng chỉ mặc định của server (do SNI mặc định) có hạn đến 28/02/2027 và không hề cảnh báo.

Điều tra: {{openssl s_client -connect api.hu-cau.vn:443 -servername api.hu-cau.vn}} cho thấy cert hết hạn 10:00 UTC; {{certbot renew --dry-run}} báo lỗi xác thực DNS; xem log cron thấy job renew thất bại từ 05/01 nhưng mail báo lỗi gửi vào hộp thư chung không ai đọc. Xử lý: tạo token DNS tạm, cập nhật credential, chạy {{certbot renew --force-renewal}}, reload nginx, upload cert mới lên LB, xác minh lại. Tổng thời gian từ lúc phát hiện đến khi phục vụ ổn định khoảng 22 phút. Hành động khắc phục: (1) đổi probe blackbox sang kiểm tra đúng hostname kèm SNI cho mọi hostname trong SAN, cảnh báo WARNING 30 ngày / CRITICAL 14 ngày / 7 ngày; (2) thêm giám sát "renew thành công gần nhất" và cảnh báo khi job thất bại; (3) chuyển bước upload lên LB vào pipeline tự động và kiểm chứng lại bằng probe SNI sau khi triển khai; (4) ghi credential token vào vault, không lưu file trên bastion.

### Lỗi hay gặp

1. **Dùng cert.pem thay vì fullchain.pem** trên nginx/LB: trình duyệt có thể chấp nhận nhờ cache, nhưng Java/curl/API gateway báo lỗi chuỗi tin cậy.
2. **Probe không SNI hoặc chỉ probe 1 hostname**: nhận nhầm chứng chỉ mặc định hoặc bỏ sót subdomain hết hạn.
3. **Chỉ cảnh báo 1 mốc quá muộn** (ví dụ 3 ngày) hoặc gửi email không ai đọc: không kịp xoay token/credential.
4. **Quên reload mọi điểm TLS sau renew** (nginx xong nhưng quên LB/ingress/backend).
5. **Cho rằng wildcard khớp apex hoặc nhiều nhãn**: {{*.hu-cau.vn}} không khớp {{hu-cau.vn}} hay {{a.b.hu-cau.vn}}; phải thêm SAN.
6. **Không giám sát job renew**: certbot/acme.sh thất bại âm thầm; cron không mail vì quên MAILTO hoặc output rỗng khi lỗi chưa tới ngưỡng renew.
7. **Lưu private key/token DNS quá rộng quyền** trên máy không ai theo dõi; lộ key wildcard ảnh hưởng mọi subdomain.
8. **Quên kiểm tra múi giờ/UTC**: cảnh báo tính ngày theo giờ địa phương hoặc thời điểm hiển thị khác UTC gây hiểu nhầm hạn 1 ngày.
9. **Gia hạn bằng tay vì "còn 3 tháng"**: với SC-081 chu kỳ rút còn 100 rồi 47 ngày, cách làm tay sẽ vỡ.

### Trả lời mẫu khi phỏng vấn

Em hiểu chứng chỉ TLS là chứng chỉ X.509 do CA ký, gồm public key nhưng quan trọng là thời hạn, chuỗi tin cậy và SAN. Server phải gửi leaf kèm intermediate; client nối lên root trong trust store của OS/browser/Java, thiếu intermediate là lỗi PKIX path building failed dù trình duyệt đôi khi che được. Client hiện đại khớp hostname với SAN, không dùng CN; wildcard kiểu *.hu-cau.vn chỉ thay đúng một nhãn nên không khớp apex hay hai nhãn, và muốn cấp wildcard thì ACME phải dùng DNS-01 vì HTTP-01 không cấp wildcard được. Cấp tự động bằng ACME qua certbot, rồi sau khi renew phải reload tất cả điểm TLS như nginx và LB. Giám sát em probe đúng hostname kèm SNI từ bên ngoài, kiểm tra mọi hostname trong SAN, cảnh báo theo ngưỡng 30/14/7 ngày theo UTC, gửi kênh on-call có người trực, và có dead man's switch cho job renew vì thất bại âm thầm là nguyên nhân phổ biến nhất. Gần đây CA/B SC-081 rút hạn tối đa xuống 200, 100 rồi 47 ngày nên tự động hoá là bắt buộc.

### Liên hệ phỏng vấn

Câu hỏi tiếp theo thường là: khác nhau HTTP-01/DNS-01/TLS-ALPN-01, vì sao thiếu intermediate lại lỗi, wildcard khớp được tên nào, cách xử lý cert trong Kubernetes (cert-manager), OCSP stapling, và ca thực tế "probe xanh mà user vẫn lỗi cert" (gợi ý: SNI, probe đúng module, LB giữ cert cũ). Hai bài tập dưới đây mô phỏng đúng hai lỗi hay gặp nhất: khớp hostname theo quy tắc SAN/wildcard và giám sát hạn chứng chỉ cho nhiều hostname.

> Senior tip: Hãy viết một bài test "chứng chỉ còn hạn ít nhất N ngày" chạy từ mỗi vùng mạng thật và thử tay lệnh {{openssl s_client ... -servername}} cho từng hostname sau mỗi lần triển khai. Đừng tin cảnh báo cảm tính; hãy tin phép đo từ client thật.
`,
  exercises: [
    {
      title: 'CertHostnames.matches: khớp hostname với SAN và wildcard một nhãn',
      prompt: `Viết {{CertHostnames.matches(String hostname, String san)}} trả về {{boolean}} cho biết hostname có khớp một giá trị SAN hay không.

Quy tắc:
- Chuẩn hoá cả hai về **chữ thường**, bỏ **một dấu chấm cuối cùng** nếu có (ví dụ {{"API.hu-cau.vn."}} thành {{"api.hu-cau.vn"}}).
- Nếu một trong hai rỗng sau chuẩn hoá thì trả về {{false}}.
- Nếu {{hostname}} bắt đầu bằng {{"*"}} thì trả về {{false}} (hostname gọi thực tế không được là wildcard).
- Nếu {{san}} **không** bắt đầu bằng {{"*."}} thì khớp khi hai chuỗi bằng nhau.
- Nếu {{san}} bắt đầu bằng {{"*."}}: phần hậu tố là {{san.substring(2)}}; hostname khớp khi nó kết thúc bằng {{"." + hậu tố}} và phần trước dấu chấm đó (prefix) **không rỗng** và **không chứa dấu chấm** (wildcard chỉ thay đúng một nhãn). Ví dụ {{*.hu-cau.vn}} khớp {{api.hu-cau.vn}}, không khớp {{hu-cau.vn}} hay {{a.b.hu-cau.vn}}.
- Không được chỉ dùng {{endsWith}} thô: {{api.hu-cau.vn.evil.com}} không khớp {{*.hu-cau.vn}} và {{x.hu-cau.vn}} không khớp {{hu-cau.vn}}.`,
      starter: `import java.util.*;

class CertHostnames {
    static boolean matches(String hostname, String san) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.util.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }

    public static void main(String[] args) {
        check("exact match", () ->
            eq(true, CertHostnames.matches("api.hu-cau.vn", "api.hu-cau.vn")));
        check("wildcard matches one label", () ->
            eq(true, CertHostnames.matches("www.hu-cau.vn", "*.hu-cau.vn")));
        check("wildcard does not match two labels", () ->
            eq(false, CertHostnames.matches("a.b.hu-cau.vn", "*.hu-cau.vn")));
        check("wildcard does not match apex", () ->
            eq(false, CertHostnames.matches("hu-cau.vn", "*.hu-cau.vn")));
        check("case-insensitive and trailing dot", () ->
            eq(true, CertHostnames.matches("API.HU-CAU.VN.", "*.hu-cau.vn")));
        check("literal wildcard hostname is rejected", () ->
            eq(false, CertHostnames.matches("*.hu-cau.vn", "*.hu-cau.vn")));
        check("different hostname does not match", () ->
            eq(false, CertHostnames.matches("api.other.vn", "api.hu-cau.vn")));
        check("suffix trick is rejected", () ->
            eq(false, CertHostnames.matches("api.hu-cau.vn.evil.com", "*.hu-cau.vn")));
        check("empty inputs are false", () -> {
            eq(false, CertHostnames.matches("", "*.hu-cau.vn"));
            eq(false, CertHostnames.matches("api.hu-cau.vn", ""));
        });

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class CertHostnames {
    static boolean matches(String hostname, String san) {
        String h = normalize(hostname);
        String s = normalize(san);
        if (h.isEmpty() || s.isEmpty()) return false;
        if (h.startsWith("*")) return false;
        if (!s.startsWith("*.")) return h.equals(s);
        String suffix = s.substring(2);
        if (suffix.isEmpty()) return false;
        String dotSuffix = "." + suffix;
        if (!h.endsWith(dotSuffix)) return false;
        String prefix = h.substring(0, h.length() - dotSuffix.length());
        return !prefix.isEmpty() && prefix.indexOf('.') < 0;
    }

    private static String normalize(String v) {
        String x = v.toLowerCase(Locale.ROOT);
        if (x.endsWith(".")) x = x.substring(0, x.length() - 1);
        return x;
    }
}`,
      hints: [
        'Viết hàm normalize: toLowerCase(Locale.ROOT), bỏ một dấu chấm cuối, kiểm tra rỗng.',
        'Với SAN wildcard, tách hậu tố sau "*.", rồi kiểm tra hostname kết thúc bằng "." + hậu tố; phần còn lại (prefix) phải không rỗng và không chứa dấu chấm.',
        'Đừng quên trả về false khi hostname bắt đầu bằng dấu hoa thị.'
      ],
      explain: `Đây là phiên bản lõi của quy tắc RFC 6125 cho wildcard một nhãn. Điểm hay sai là dùng {{endsWith}} thô hoặc lấy {{indexOf("*")}}: {{api.hu-cau.vn.evil.com}} không kết thúc bằng {{.hu-cau.vn}} nên {{endsWith}} cho false, nhưng {{x.hu-cau.vn}} kết thúc đúng mà wildcard chỉ được thay một nhãn và phải có ít nhất một nhãn trước hậu tố. Kiểm tra prefix không rỗng cũng loại trường hợp hostname đúng bằng hậu tố (apex).

Các lỗi hay gặp khác: quên chuẩn hoá chữ hoa và dấu chấm cuối (FQDN); so khớp CN thay vì SAN; cho phép hostname bắt đầu bằng {{*}} làm input rác khớp nhầm; wildcard {{*.}} hoặc rỗng sau {{*.}} phải trả false. Trong thực tế còn có wildcard nhiều tầng (không được CA công cộng cấp), IDN/punycode phải chuẩn hoá trước khi so, và IP SAN so theo địa chỉ IP chứ không qua hàm này.`,
    },
    {
      title: 'CertMonitor.audit: trạng thái hết hạn chứng chỉ theo hostname với Clock cố định',
      prompt: `Viết {{CertMonitor.audit(certs, hosts, clock, warnDays, critDays)}} trả về {{Map<String, String>}} ánh xạ từng hostname (đúng thứ tự trong {{hosts}}) sang mức trạng thái: {{"OK"}}, {{"WARNING"}}, {{"CRITICAL"}}, {{"EXPIRED"}}, {{"NO_CERT"}}.

Đầu vào:
- {{certs}}: danh sách {{CertInfo(name, notAfter, sans)}}; {{notAfter}} là {{Instant}}; {{sans}} là danh sách SAN (có thể chứa wildcard {{*.domain}}).
- {{hosts}}: danh sách hostname cần kiểm tra.
- {{clock}}: nguồn thời gian ({{java.time.Clock}}); dùng {{Instant now = clock.instant()}}.
- {{warnDays}}, {{critDays}}: ngưỡng cảnh báo và ngưỡng nghiêm trọng (số ngày).

Quy tắc cho mỗi hostname:
1. Chọn trong {{certs}} những chứng chỉ có ít nhất một SAN khớp hostname theo đúng quy tắc của bài trước (chuẩn hoá chữ thường, bỏ dấu chấm cuối, wildcard một nhãn; hostname bắt đầu bằng {{*}} không khớp).
2. Không có chứng chỉ nào khớp → {{"NO_CERT"}}.
3. Nếu có nhiều chứng chỉ khớp, chọn chứng chỉ có {{notAfter}} **sớm nhất** (hết hạn sớm nhất là rủi ro cao nhất).
4. Với chứng chỉ được chọn:
   - Nếu {{!now.isBefore(notAfter)}} (now >= notAfter) → {{"EXPIRED"}}.
   - Ngược lại tính {{daysLeft = Math.floorDiv(Duration.between(now, notAfter).getSeconds(), 86400L)}} (số ngày trọn vẹn còn lại).
   - Nếu {{daysLeft <= critDays}} → {{"CRITICAL"}}.
   - Nếu {{daysLeft <= warnDays}} → {{"WARNING"}}.
   - Còn lại → {{"OK"}}.

Dùng {{LinkedHashMap}} để giữ thứ tự hostname.`,
      starter: `import java.time.*;
import java.util.*;

record CertInfo(String name, Instant notAfter, List<String> sans) {}

class CertMonitor {
    static Map<String, String> audit(List<CertInfo> certs, List<String> hosts, Clock clock, int warnDays, int critDays) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.time.*;
import java.util.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static Clock at(String iso) { return Clock.fixed(Instant.parse(iso), ZoneOffset.UTC); }
    static CertInfo cert(String name, String expiry, String... sans) {
        return new CertInfo(name, Instant.parse(expiry), List.of(sans));
    }

    public static void main(String[] args) {
        Clock c = at("2027-01-01T00:00:00Z");
        List<CertInfo> certs = List.of(
            cert("cert-wildcard", "2027-01-20T00:00:00Z", "*.hu-cau.vn"),
            cert("cert-pay", "2027-01-10T00:00:00Z", "pay.hu-cau.vn"),
            cert("cert-apex", "2027-03-01T00:00:00Z", "hu-cau.vn"),
            cert("cert-old", "2026-12-31T23:59:59Z", "legacy.hu-cau.vn"),
            cert("cert-other", "2027-01-02T00:00:00Z", "api.other.vn")
        );

        check("full host list keeps order and levels", () -> {
            List<String> hosts = List.of("www.hu-cau.vn", "pay.hu-cau.vn", "hu-cau.vn", "legacy.hu-cau.vn", "a.b.hu-cau.vn", "api.hu-cau.vn");
            Map<String, String> r = CertMonitor.audit(certs, hosts, c, 30, 14);
            eq(List.of("www.hu-cau.vn", "pay.hu-cau.vn", "hu-cau.vn", "legacy.hu-cau.vn", "a.b.hu-cau.vn", "api.hu-cau.vn"), new ArrayList<>(r.keySet()));
            eq("WARNING", r.get("www.hu-cau.vn"));
            eq("CRITICAL", r.get("pay.hu-cau.vn"));
            eq("OK", r.get("hu-cau.vn"));
            eq("EXPIRED", r.get("legacy.hu-cau.vn"));
            eq("NO_CERT", r.get("a.b.hu-cau.vn"));
            eq("WARNING", r.get("api.hu-cau.vn"));
        });

        check("earliest expiring matching cert wins", () -> {
            List<CertInfo> cs = List.of(
                cert("late", "2027-06-01T00:00:00Z", "api.hu-cau.vn"),
                cert("early", "2027-01-05T00:00:00Z", "api.hu-cau.vn")
            );
            Map<String, String> r = CertMonitor.audit(cs, List.of("api.hu-cau.vn"), c, 30, 14);
            eq("CRITICAL", r.get("api.hu-cau.vn"));
        });

        check("boundaries: 30 days WARNING, 31 days OK", () -> {
            List<CertInfo> cs = List.of(
                cert("d30", "2027-01-31T00:00:00Z", "a.hu-cau.vn"),
                cert("d31", "2027-02-01T00:00:00Z", "b.hu-cau.vn")
            );
            Map<String, String> r = CertMonitor.audit(cs, List.of("a.hu-cau.vn", "b.hu-cau.vn"), c, 30, 14);
            eq("WARNING", r.get("a.hu-cau.vn"));
            eq("OK", r.get("b.hu-cau.vn"));
        });

        check("boundaries: 14 days CRITICAL, 15 days WARNING", () -> {
            List<CertInfo> cs = List.of(
                cert("d14", "2027-01-15T00:00:00Z", "a.hu-cau.vn"),
                cert("d15", "2027-01-16T00:00:00Z", "b.hu-cau.vn")
            );
            Map<String, String> r = CertMonitor.audit(cs, List.of("a.hu-cau.vn", "b.hu-cau.vn"), c, 30, 14);
            eq("CRITICAL", r.get("a.hu-cau.vn"));
            eq("WARNING", r.get("b.hu-cau.vn"));
        });

        check("expired one second ago and exactly now", () -> {
            List<CertInfo> cs = List.of(
                cert("a", "2026-12-31T23:59:59Z", "a.hu-cau.vn"),
                cert("b", "2027-01-01T00:00:00Z", "b.hu-cau.vn")
            );
            Map<String, String> r = CertMonitor.audit(cs, List.of("a.hu-cau.vn", "b.hu-cau.vn"), c, 30, 14);
            eq("EXPIRED", r.get("a.hu-cau.vn"));
            eq("EXPIRED", r.get("b.hu-cau.vn"));
        });

        check("less than one day left is CRITICAL", () -> {
            List<CertInfo> cs = List.of(cert("soon", "2027-01-01T23:59:59Z", "a.hu-cau.vn"));
            Map<String, String> r = CertMonitor.audit(cs, List.of("a.hu-cau.vn"), c, 30, 14);
            eq("CRITICAL", r.get("a.hu-cau.vn"));
        });

        check("normalization and Clock with +7 zone", () -> {
            Clock c7 = Clock.fixed(Instant.parse("2027-01-01T00:00:00Z"), ZoneOffset.ofHours(7));
            List<CertInfo> cs = List.of(cert("w", "2027-01-20T00:00:00Z", "*.HU-CAU.VN"));
            Map<String, String> r = CertMonitor.audit(cs, List.of("API.hu-cau.vn."), c7, 30, 14);
            eq("WARNING", r.get("API.hu-cau.vn."));
        });

        check("empty cert list gives NO_CERT", () -> {
            Map<String, String> r = CertMonitor.audit(List.of(), List.of("api.hu-cau.vn"), c, 30, 14);
            eq("NO_CERT", r.get("api.hu-cau.vn"));
        });

        check("host starting with star never matches", () -> {
            List<CertInfo> cs = List.of(cert("w", "2027-01-20T00:00:00Z", "*.hu-cau.vn"));
            Map<String, String> r = CertMonitor.audit(cs, List.of("*.hu-cau.vn"), c, 30, 14);
            eq("NO_CERT", r.get("*.hu-cau.vn"));
        });

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.time.*;
import java.util.*;

record CertInfo(String name, Instant notAfter, List<String> sans) {}

class CertMonitor {
    static Map<String, String> audit(List<CertInfo> certs, List<String> hosts, Clock clock, int warnDays, int critDays) {
        Instant now = clock.instant();
        Map<String, String> out = new LinkedHashMap<>();
        for (String host : hosts) {
            CertInfo best = null;
            for (CertInfo cert : certs) {
                boolean match = false;
                for (String san : cert.sans()) {
                    if (CertHostnames.matches(host, san)) { match = true; break; }
                }
                if (!match) continue;
                if (best == null || cert.notAfter().isBefore(best.notAfter())) {
                    best = cert;
                }
            }
            if (best == null) { out.put(host, "NO_CERT"); continue; }
            if (!now.isBefore(best.notAfter())) { out.put(host, "EXPIRED"); continue; }
            long daysLeft = Math.floorDiv(Duration.between(now, best.notAfter()).getSeconds(), 86400L);
            if (daysLeft <= critDays) out.put(host, "CRITICAL");
            else if (daysLeft <= warnDays) out.put(host, "WARNING");
            else out.put(host, "OK");
        }
        return out;
    }

    static class CertHostnames {
        static boolean matches(String hostname, String san) {
            String h = normalize(hostname);
            String s = normalize(san);
            if (h.isEmpty() || s.isEmpty()) return false;
            if (h.startsWith("*")) return false;
            if (!s.startsWith("*.")) return h.equals(s);
            String suffix = s.substring(2);
            if (suffix.isEmpty()) return false;
            String dotSuffix = "." + suffix;
            if (!h.endsWith(dotSuffix)) return false;
            String prefix = h.substring(0, h.length() - dotSuffix.length());
            return !prefix.isEmpty() && prefix.indexOf('.') < 0;
        }

        private static String normalize(String v) {
            String x = v.toLowerCase(Locale.ROOT);
            if (x.endsWith(".")) x = x.substring(0, x.length() - 1);
            return x;
        }
    }
}`,
      hints: [
        'import java.time.*; để có Clock, Instant, Duration, ZoneOffset — code bài tập không được tự thêm sẵn java.time.',
        'Với mỗi host, duyệt certs, kiểm tra SAN bằng quy tắc khớp wildcard (có thể viết lại hàm matches ngay trong lớp); nếu nhiều cert khớp thì giữ cert có notAfter() sớm nhất.',
        'Dùng Duration.between(now, notAfter).getSeconds() chia lấy phần nguyên 86400L (Math.floorDiv) để ra số ngày trọn vẹn; kiểm tra EXPIRED bằng !now.isBefore(notAfter) trước khi tính ngày.',
        'Dùng LinkedHashMap để giữ thứ tự hosts theo input.'
      ],
      explain: `Bài tập mô phỏng đúng logic của probe hết hạn trong vận hành thật, nhưng đưa {{Clock}} vào để test tất định (không phụ thuộc giờ máy). Thứ tự kiểm tra quan trọng: xét hết hạn trước ({{now >= notAfter}}), sau đó mới tính số ngày còn lại; Nếu tính ngày cho cert đã hết hạn, {{floorDiv}} sẽ cho số âm và vẫn rơi vào CRITICAL thay vì EXPIRED, mất phân biệt giữa "sắp hết hạn" và "đã hết hạn" mà on-call cần biết.

Với nhiều chứng chỉ khớp cùng hostname (ví dụ SAN trùng giữa cert cũ và cert mới trong lúc xoay vòng), phải chọn cert hết hạn sớm nhất vì đó là rủi ro client sẽ gặp. Lỗi hay gặp: dùng {{Duration.toDays()}} (cắt về 0 với phần dương nhỏ hơn 1 ngày) nhưng quên trường hợp còn vài giờ là CRITICAL — {{toDays()}} cho 0 vẫn ra CRITICAL nếu critDays >= 0, nhưng {{Math.floorDiv}} biểu diễn rõ ràng số ngày trọn vẹn; quên phân biệt hoa thường/dấu chấm cuối; quên import {{java.time.*}} (test harness không tự thêm); so sánh ngày theo timezone địa phương thay vì {{Instant}} UTC; và chỉ lưu kết quả theo tên cert mà quên map về hostname thật sự mà user gọi — giống lỗi probe không SNI ngoài đời.`,
    }
  ],
  check: [
    {
      q: 'Chứng chỉ có SAN ghi đúng một giá trị *.hu-cau.vn (không có SAN khác). Hostname nào sau đây khớp hợp lệ khi client kiểm tra TLS?',
      options: [
        'hu-cau.vn (apex)',
        'api.hu-cau.vn',
        'a.b.hu-cau.vn',
        'api.hu-cau.vn.evil.com'
      ],
      answer: 1,
      explain: 'Wildcard chỉ thay đúng một nhãn và không khớp apex hay nhiều nhãn: *.hu-cau.vn khớp api.hu-cau.vn, không khớp hu-cau.vn, a.b.hu-cau.vn hay tên miền kết thúc kiểu khác. Muốn phủ apex phải thêm SAN hu-cau.vn.'
    },
    {
      q: 'Theo CA/B Forum SC-081, thời hạn tối đa của chứng chỉ phổ thông (public cert) trong giai đoạn từ 15/03/2027 đến trước 15/03/2029 là bao lâu?',
      options: [
        '398 ngày',
        '200 ngày',
        '90 ngày',
        '100 ngày'
      ],
      answer: 3,
      explain: "SC-081 giảm dần: 398 ngày trước 15/03/2026, 200 ngày từ 15/03/2026, 100 ngày từ 15/03/2027, 47 ngày từ 15/03/2029. Let's Encrypt vẫn phát hành chứng chỉ 90 ngày theo chính sách riêng của họ."
    },
    {
      q: 'Bạn cần cấp chứng chỉ wildcard *.hu-cau.vn bằng ACME. Loại challenge nào là bắt buộc?',
      options: [
        'DNS-01 vì HTTP-01 không cấp được wildcard',
        'HTTP-01 vì tự động và không cần token DNS',
        'TLS-ALPN-01 vì chạy trên port 443',
        'Không loại nào, wildcard chỉ cấp qua CA nội bộ'
      ],
      answer: 0,
      explain: 'ACME không cho phép HTTP-01 (hay TLS-ALPN-01) chứng minh wildcard vì cần kiểm soát toàn bộ tên miền; DNS-01 tạo bản ghi TXT _acme-challenge qua API DNS provider, nên cần quyền/credential DNS và chờ propagation.'
    },
    {
      q: 'Probe giám sát của bạn kiểm tra https://203.0.113.10 (không gửi SNI) mỗi ngày thấy chứng chỉ còn hạn 40 ngày nên báo xanh, nhưng người dùng gọi https://api.hu-cau.vn lại gặp lỗi chứng chỉ hết hạn. Nguyên nhân hợp lý nhất?',
      options: [
        'Client gửi SNI sai nên server trả nhầm cert',
        'Chứng chỉ đã hết hạn ở mọi hostname nhưng probe không đọc được hạn',
        'Probe không gửi SNI đúng api.hu-cau.vn nên server trả chứng chỉ mặc định cho IP; probe cũng chỉ kiểm tra một hostname nên bỏ sót chứng chỉ của api.hu-cau.vn',
        'Cần cảnh báo 3 ngày mới phát hiện được'
      ],
      answer: 2,
      explain: 'TLS ảo hoá hostname/multi-site dựa vào SNI; không gửi SNI thì server trả chứng chỉ mặc định (có thể là cert khác). Probe phải gửi đúng servername cho từng hostname, kiểm cả SAN và cả chứng chỉ ở mọi điểm TLS, rồi cảnh báo theo ngưỡng đủ sớm.'
    }
  ],
  related: ['osnet-013', 'osnet-012', 'osnet-011', 'osnet-014'],
  tags: ['TLS', 'X.509', 'certificate', 'ACME', "Let's Encrypt", 'DNS-01', 'wildcard', 'openssl', 'Prometheus'],
  refs: [
    {
      type: 'doc',
      title: 'RFC 5280 — Internet X.509 Public Key Infrastructure Certificate and CRL Profile',
      url: 'https://datatracker.ietf.org/doc/html/rfc5280'
    },
    {
      type: 'doc',
      title: 'RFC 8555 — Automatic Certificate Management Environment (ACME)',
      url: 'https://datatracker.ietf.org/doc/html/rfc8555'
    },
    {
      type: 'article',
      title: "Let's Encrypt — Challenge Types",
      url: 'https://letsencrypt.org/docs/challenge-types/'
    },
    {
      type: 'doc',
      title: 'Prometheus blackbox_exporter',
      url: 'https://github.com/prometheus/blackbox_exporter'
    },
    {
      type: 'doc',
      title: 'OpenSSL — openssl-s_client',
      url: 'https://docs.openssl.org/3.0/man1/openssl-s_client/'
    }
  ]
},
{
  id: 'lesson-sysadmin-012',
  track: 'sysadmin',
  order: 12,
  title: 'Cron và lịch chạy job: 5 trường, múi giờ, job chồng lấn và systemd timer',
  level: 'mid',
  minutes: 30,
  goals: [
    'Đọc và viết đúng biểu thức 5 trường của cron, kể cả quy tắc OR giữa ngày trong tháng và thứ trong tuần',
    'Giải thích ảnh hưởng của múi giờ server (UTC vs Asia/Ho_Chi_Minh) và cách tránh lỗi lệch giờ',
    'Xử lý job chạy chồng lấn bằng flock, timeout, idempotent và biết vì sao systemd timer an toàn hơn',
    'Biết khi nào dùng crontab, /etc/cron.d, systemd timer và cách kiểm tra log, lần chạy kế tiếp'
  ],
  body: `### Cron là gì và job nằm ở đâu

**Tóm tắt:** **Cron** là dịch vụ chạy job định kỳ trên Unix/Linux: tiến trình nền **crond** đọc bảng lịch (**crontab**) mỗi phút, nếu thời điểm khớp thì khởi chạy lệnh. Lịch gồm **5 trường** (phút, giờ, ngày trong tháng, tháng, thứ trong tuần), giờ được hiểu theo **múi giờ của tiến trình crond** (thường là UTC trên server), cron **không chống chạy chồng** nếu job trước còn kéo dài, và không chạy bù khi máy tắt. Các vấn đề vận hành kinh điển vì vậy là lệch múi giờ, hai entry trùng lặp chạy cùng lúc, job treo giữ lock, và lỗi âm thầm không ai thấy. Với yêu cầu cao hơn (chạy bù, log tập trung, không chồng lấn, múi giờ theo lịch), **systemd timer** là lựa chọn hiện đại hơn.

Trên RHEL/CentOS/Rocky/AlmaLinux bản mới (cronie) và trên Debian/Ubuntu (gói cron), daemon chạy nền là {{crond}} hoặc {{cron}}. Các nơi đặt lịch:

| Vị trí | Ghi chú |
|---|---|
| {{crontab -e}} của từng user (file thật trong {{/var/spool/cron/}}) | Lịch riêng của user, **không** có cột user; chạy dưới quyền user đó |
| {{/etc/crontab}} | File hệ thống, có **thêm cột user** sau 5 trường thời gian |
| {{/etc/cron.d/}} | Thư mục file rời cho từng app, cũng có cột user; tên file chỉ gồm chữ, số, gạch dưới/gạch nối, **không có dấu chấm**, quyền 644 và **kết thúc bằng newline**; file thiếu newline cuối có thể bị bỏ qua |
| {{/etc/cron.hourly}}, {{/etc/cron.daily}}, {{/etc/cron.weekly}}, {{/etc/cron.monthly}} | Chạy script trong thư mục tương ứng theo lịch của distro (trên Debian/Ubuntu chạy bằng cron + anacron; RHEL dùng {{/etc/anacrontab}}) |

Lệnh quản lý cơ bản: {{crontab -l}} xem lịch của mình, {{crontab -e}} sửa, {{crontab -r}} xoá toàn bộ (cẩn thận, không hỏi lại). Nhớ rằng {{crontab -e}} của user {{deploy}} không nhìn thấy job của {{root}} hay job trong {{/etc/cron.d}}; khi điều tra "job chạy hai lần" phải xem cả ba nơi.

Cron không có terminal, stdin rỗng và **PATH rất ngắn** (kiểu {{/usr/bin:/bin}}). Vì vậy luôn dùng đường dẫn tuyệt đối trong job, đặt {{SHELL=/bin/bash}} và {{PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin}} nếu cần. Output stdout/stderr nếu không redirect sẽ được gửi qua mail cho user (hoặc ghi log của mail), nên thực hành tốt là đặt {{MAILTO=""}} hoặc redirect vào file/log rồi theo dõi exit code. Log của cron: RHEL ghi {{/var/log/cron}}; Debian/Ubuntu ghi vào {{/var/log/syslog}} hoặc dùng {{journalctl -u cron}} để xem lịch sử job đã chạy. Bản thân cron chỉ ghi "CMD (...)" lúc chạy, còn kết quả job là do lệnh của bạn ghi ra.

### Năm trường thời gian và quy tắc OR ngày/thứ

Dạng chuẩn: {{phút giờ ngày-trong-tháng tháng thứ-trong-tuần lệnh}}.

| Trường | Giá trị | Hỗ trợ |
|---|---|---|
| Phút | 0–59 | số, danh sách {{1,15,30}}, khoảng {{10-20}}, bước {{*/5}}, {{10-30/10}} |
| Giờ | 0–23 | tương tự |
| Ngày trong tháng | 1–31 | tương tự; ngày không tồn tại trong tháng sẽ không chạy |
| Tháng | 1–12 | tương tự (tên tháng tắt được hỗ trợ ở một số bản nhưng nên dùng số) |
| Thứ trong tuần | 0–7 (0 và 7 = Chủ nhật, 1 = thứ Hai) | tương tự; cẩn thận vài ngôn ngữ/nguồn tài liệu đếm thứ Hai = 0 |
| Lệnh | phần còn lại của dòng | chứa khoảng trắng, pipe, redirect |

Ví dụ và lần chạy kế tiếp, giả sử bây giờ là **09:30 thứ Hai ngày 03/03/2025**:

| Biểu thức | Ý nghĩa | Lần chạy kế tiếp |
|---|---|---|
| {{*/15 * * * *}} | Mỗi 15 phút | 09:45 cùng ngày |
| {{30 2 * * *}} | 02:30 mỗi ngày | 02:30 ngày 04/03 (giờ server) |
| {{0 8 * * 1-5}} | 08:00 thứ Hai đến thứ Sáu | 08:00 ngày 04/03 |
| {{0 9 * * 1}} | 09:00 mỗi thứ Hai | 09:00 ngày 10/03 (hôm nay đã qua 09:00) |
| {{0 0 1 * *}} | 00:00 ngày đầu mỗi tháng | 00:00 ngày 01/04 |
| {{0 6 * * 0,6}} | 06:00 thứ Bảy và Chủ nhật | 06:00 thứ Bảy 08/03 |
| {{0 0 31 2 *}} | Ngày 31 tháng 2 | Không bao giờ chạy (dữ liệu lịch hợp lệ nhưng không có ngày đó) |
| {{@daily}} | Tương đương {{0 0 * * *}} | 00:00 ngày 04/03 (giờ server) |

Các mốc tắt: {{@reboot}} chạy một lần khi khởi động, {{@hourly}}, {{@daily}}, {{@weekly}}, {{@monthly}}, {{@yearly}}.

**Quy tắc dễ sai nhất**: khi **cả** trường ngày-trong-tháng và thứ-trong-tuần đều khác dấu sao {{*}}, cron hiểu là **OR** (khớp một trong hai, KHÔNG phải AND như nhiều người tưởng). Ví dụ {{0 0 1 * 1}} chạy vào 00:00 của **ngày mùng 1 mỗi tháng HOẶC mọi thứ Hai**, tức là nhiều hơn dự kiến. Muốn chạy đúng "ngày mùng 1 nếu đó là thứ Hai" thì cron biểu diễn khó; hãy kiểm tra ngày trong script. Còn khi một trong hai trường là {{*}} thì chỉ trường kia quyết định (ví dụ {{0 8 * * 1-5}} chỉ thứ Hai–Sáu). Lưu ý {{*/2}} trong trường ngày không được coi là "mọi ngày" mà là bước 2 nên vẫn là ràng buộc làm kích hoạt quy tắc OR.

### Múi giờ: server thường chạy UTC, người dùng nghĩ giờ Việt Nam

Cron dùng **múi giờ của tiến trình crond**, thường lấy từ cấu hình hệ thống lúc daemon khởi động. Server production hiện đại mặc định **UTC**; Việt Nam là **UTC+7** và **không có DST** (giờ mùa hè), nên lệch cố định 7 giờ:

| Ý muốn (giờ Việt Nam) | Cron trên server UTC nếu ghi theo giờ VN | Cron đúng trên server UTC |
|---|---|---|
| 02:30 hằng ngày | {{30 2 * * *}} chạy lúc **09:30 VN** | {{30 19 * * *}} (19:30 UTC hôm trước = 02:30 VN hôm sau) |
| 09:30 hằng ngày | {{30 9 * * *}} chạy lúc **16:30 VN** | {{30 2 * * *}} |
| 23:30 hằng ngày | {{30 23 * * *}} chạy lúc **06:30 VN ngày hôm sau** | {{30 16 * * *}} |
| 00:00 ngày đầu tháng (giờ VN) | {{0 0 1 * *}} chạy 07:00 ngày mùng 1 VN | {{0 17 31 * *}} (17:00 UTC ngày cuối tháng = 00:00 VN mùng 1) |

Cách xử lý nên chọn một trong các hướng sau và ghi rõ vào tài liệu:

- **Ghi cron theo UTC** và comment rõ giờ Việt Nam tương ứng (đơn giản, nhưng phải tính ngày hôm trước cho mốc gần nửa đêm).
- **Đổi múi giờ hệ thống** bằng {{timedatectl set-timezone Asia/Ho_Chi_Minh}} rồi restart cron; đổi cả hệ thống ảnh hưởng log, timestamp mọi thứ nên cân nhắc trước.
- **Dùng {{CRON_TZ=Asia/Ho_Chi_Minh}}** trong crontab: chỉ có **cronie (RHEL/Fedora/CentOS/Rocky)** hỗ trợ; **cron trên Debian/Ubuntu không hỗ trợ** và sẽ bỏ qua/hiểu sai. Đặt {{TZ=Asia/Ho_Chi_Minh}} chỉ đổi múi giờ mà lệnh *nhìn thấy* bên trong, **không** đổi giờ cron kích hoạt.
- **Dùng systemd timer** với {{OnCalendar=*-*-* 23:30:00 Asia/Ho_Chi_Minh}} (systemd 235+ hỗ trợ timezone trong OnCalendar nếu biết tên vùng), hoặc Kubernetes CronJob có trường {{timeZone}} (mặc định là UTC — xem câu devops-028).
- Tránh mốc 00:00–02:00 giờ local nếu hệ thống có DST (có thể chạy 0 lần hoặc 2 lần trong đêm đổi giờ); Việt Nam không bị nhưng user ở múi giờ khác có thể bị.

Máy cũng phải đồng bộ giờ đúng: dùng chrony/systemd-timesyncd (kiểm tra {{chronyc tracking}} hoặc {{timedatectl status}}). Nếu đồng hồ server lệch vài phút hoặc chạy sai giờ, lịch cron sai theo dù cấu hình đúng.

### Job chồng lấn, job treo và job chạy trùng

Cron rất "nhiệt tình": đến giờ là spawn tiến trình mới, **không quan tâm tiến trình lần trước còn chạy hay không**. Một job đáng lẽ 5 phút mất 8 phút vì gọi API chậm hoặc bị treo trên lock DB sẽ có 2 phiên bản chạy cùng lúc, rồi 3, rồi 4 — transactional outbox bị xử lý trùng, email gửi hai lần, file ghi đè nhau.

Các lớp bảo vệ nên kết hợp:

- **flock** để đảm bảo chỉ một tiến trình: {{flock -n /var/lock/job.lock comando}} — {{-n}} là non-blocking: nếu không lấy được lock thì thoát ngay (exit khác 0), phù hợp với cron; {{-w 30}} chờ tối đa 30 giây rồi mới bỏ. Lock file được giữ bởi file descriptor và tự nhả khi tiến trình kết thúc (kể cả bị kill).
- **timeout** để không treo mãi chiếm lock: {{timeout 1h comando}} (hoặc {{timeout -k 60s 1h}} gửi SIGTERM rồi SIGKILL nếu không thoát).
- **Idempotent và không dựa vào "chỉ chạy một lần"**: job nên là {{UPSERT}} hoặc xử lý theo **watermark** (lấy dữ liệu kể từ {{last_processed_id}}), để dù chạy trùng hay chạy lại sau sự cố vẫn an toàn.
- **Chạy trên nhiều node**: cron trong container/VM có trên mọi replica sẽ chạy N lần. Hoặc chỉ chạy trên một node được chỉ định, hoặc dùng **distributed lock** (ví dụ Redis SET NX PX, PostgreSQL advisory lock), hoặc chuyển sang scheduler tập trung (systemd timer trên một máy riêng, Kubernetes CronJob {{concurrencyPolicy: Forbid}}).
- **Bù khi máy tắt**: cron **không chạy bù** job bị lỡ khi server off/reboot. Nếu cần, dùng anacron cho job ngày/tuần, hoặc systemd timer với {{Persistent=true}} (chạy bù một lần khi bật lại nếu đã lỡ).

### Ví dụ crontab và systemd timer

Một file {{/etc/cron.d/nightly-backup}} điển hình (nhớ có cột user):

~~~text
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
MAILTO=""

# 02:30 giờ Việt Nam = 19:30 UTC hôm trước nếu server chạy UTC
30 19 * * * deploy /usr/bin/flock -n /var/lock/nightly-backup.lock /usr/bin/timeout 3600 /opt/backup/run.sh >> /var/log/nightly-backup.log 2>&1
~~~

Systemd timer tương đương, gồm hai unit. File {{/etc/systemd/system/backup.service}}:

~~~text
[Unit]
Description=Nightly backup

[Service]
Type=oneshot
User=deploy
ExecStart=/opt/backup/run.sh
~~~

File {{/etc/systemd/system/backup.timer}}:

~~~text
[Unit]
Description=Run nightly backup every day at 23:30 Vietnam time

[Timer]
OnCalendar=*-*-* 23:30:00 Asia/Ho_Chi_Minh
Persistent=true
RandomizedDelaySec=60

[Install]
WantedBy=timers.target
~~~

Cách kích hoạt và kiểm tra:

~~~bash
sudo systemctl daemon-reload
sudo systemctl enable --now backup.timer

# Xem timer và thời điểm chạy kế tiếp
systemctl list-timers --all

# Kiểm tra biểu thức OnCalendar được hiểu thế nào
systemd-analyze calendar "*-*-* 23:30:00 Asia/Ho_Chi_Minh"

# Xem log các lần chạy service
journalctl -u backup.service --since today
~~~

Lưu ý chỉ {{enable backup.timer}}, **không** enable luôn {{backup.service}} (service là {{Type=oneshot}}, enable nó có thể chạy/service khởi động không chủ ý); không dùng chung tên giữa service và timer nếu cần tránh nhầm. Nếu muốn timer chạy với độ ưu tiên tài nguyên thấp, dùng {{Nice=}}, {{IOSchedulingClass=idle}} trong service.

| Tiêu chí | Cron | Systemd timer |
|---|---|---|
| Cấm chồng lấn | Không tự động, phải tự dùng flock | Không chạy instance mới khi service cùng tên còn active (mặc định) |
| Log | Gửi mail hoặc tự redirect/log | Tự vào journald, xem bằng {{journalctl -u}} |
| Chạy bù khi bỏ lỡ | Không | Có, với {{Persistent=true}} |
| Múi giờ theo lịch | Phụ thuộc crond (UTC hoặc CRON_TZ ở cronie) | Có trong {{OnCalendar}} (bản systemd đủ mới) |
| Trì hoãn ngẫu nhiên | Không có sẵn | {{RandomizedDelaySec=}} |
| Đơn giản, rải rác | Rất nhanh, có ở mọi máy | Cần viết unit, cần systemd |
| Trạng thái/exit lần cuối | Phải tự ghi log/exit file | {{systemctl status}}, {{Result=}} trong journal |

~~~flow
title: Một lần cron trigger job
dir: TB
crond[crond đọc lịch mỗi phút] -> match{Phút, giờ, ngày khớp?}
match -> end[Chờ phút sau]: không
match -> start[Khởi chạy lệnh]: có
start -> lock{flock đang bị giữ?}
lock -> skip[Bỏ qua lần này]: có
lock -> work[Chạy job]: không
work -> log[Ghi log và exit code]
~~~

### Ví dụ đời thực (HƯ CẤU)

HƯ CẤU có job đối soát giao dịch cuối ngày chạy lúc **23:30 giờ Việt Nam**, ban đầu đặt trong crontab của user {{deploy}} trên server có timezone UTC. Lúc chuyển từ server cũ sang server mới, team migration copy file crontab cũ và bộ phận vận hành tạo thêm một file {{/etc/cron.d/reconcile}} trên server mới theo runbook, nên job tồn tại **hai lần**. Ngày đầu tiên sau khi chuyển, báo cáo đối soát có số liệu sai và nhân viên kế toán thấy dữ liệu được xử lý lúc **06:30 sáng** thay vì 23:30 đêm hôm trước. Điều tra: xem log cron thấy cùng lệnh chạy hai lần trong cùng một phút; {{timedatectl status}} cho thấy timezone UTC; giờ chạy 22:30 UTC = 06:30 giờ Việt Nam. Nguyên nhân gốc: entry {{30 23 * * *}} được viết theo giờ Việt Nam nhưng server chạy UTC, cộng thêm hai nguồn lịch trùng nhau; không có lock nên hai tiến trình cùng đọc cùng batch và ghi trùng.

Xử lý: xoá entry trùng, chuyển lịch sang **systemd timer** với {{OnCalendar=*-*-* 23:30:00 Asia/Ho_Chi_Minh}}, thêm {{Persistent=true}} để không mất lần chạy nếu máy bảo trì, trong script bổ sung xử lý theo watermark và UPSERT theo mã giao dịch để chạy trùng vẫn an toàn, thêm check khoá distributed trên Redis để chắc chắn chỉ một node chạy. Sau sự cố, báo cáo đối soát đúng vào 23:30, thời gian chạy job ổn định, và team có thêm cảnh báo khi job không chạy trong 24 giờ gần nhất. Tổng thời gian ngừng ảnh hưởng khoảng một buổi tối.

### Lỗi hay gặp

1. **Lệch múi giờ**: viết lịch theo giờ Việt Nam lên server UTC mà không chú thích, hoặc tưởng {{TZ}} đổi được giờ cron chạy.
2. **Hai nơi cùng lịch**: entry ở {{crontab -e}} của user, {{/etc/cron.d}}, hoặc cron chạy trên mọi node sau migration — job chạy trùng.
3. **Không có lock/timeout**: job quá thời lượng sinh nhiều tiến trình, hoặc treo giữ lock vĩnh viễn.
4. **PATH tối thiểu**: lệnh không tìm thấy (exit 127) vì gọi {{python3}} hay script không đường dẫn tuyệt đối.
5. **Ký tự phần trăm trong lệnh**: cron hiểu dấu % là newline và cắt lệnh; phải đặt dấu gạch chéo ngược ngay trước mỗi dấu %, ví dụ {{date +\\%Y\\%m\\%d}} (hiển thị trong crontab là date + dấu gạch chéo ngược trước mỗi %)
6. **File trong /etc/cron.d sai**: có dấu chấm trong tên, quyền không phải 644, thiếu newline cuối hoặc thiếu cột user — cron bỏ qua âm thầm.
7. **MAILTO ngập hộp thư**: job không redirect output gửi mail mỗi phút, hoặc mail lỗi vào hộp không ai đọc.
8. **Quy tắc OR ngày/thứ**: dùng {{0 0 1 * 1}} tưởng chỉ chạy mùng 1 là thứ Hai.
9. **Không giám sát job**: không biết job thất bại cho tới khi dữ liệu sai; không kiểm tra lần chạy thành công gần nhất.
10. **Enable cả service lẫn timer** hoặc dùng timer với service còn active kéo dài: hiểu nhầm hành vi; với systemd, khi service đang chạy timer chỉ bỏ qua lần kích hoạt mới (mặc định).

### Trả lời mẫu khi phỏng vấn

Cron gồm daemon crond đọc lịch mỗi phút; 5 trường là phút, giờ, ngày trong tháng, tháng, thứ trong tuần; nếu cả ngày và thứ đều khác sao thì cron dùng OR chứ không phải AND. Lịch ở crontab user không có cột user, còn /etc/crontab và /etc/cron.d có cột user; file trong cron.d phải đúng tên/quyền/newline. Cron dùng múi giờ của daemon nên server UTC sẽ chạy lệnh ghi theo giờ Việt Nam lệch 7 tiếng; CRON_TZ chỉ cronie hỗ trợ, TZ không đổi giờ kích hoạt; tôi thường ghi rõ giờ UTC kèm comment giờ VN hoặc dùng systemd timer với OnCalendar có timezone. Cron không chống chồng lấn nên tôi dùng flock non-blocking, timeout, job idempotent theo watermark, hoặc chuyển sang systemd timer — timer mặc định không chạy chồng, có log journald, Persistent=true để chạy bù. Cuối cùng tôi luôn giám sát lần chạy thành công gần nhất và exit code, vì lỗi cron hay âm thầm.

### Liên hệ phỏng vấn

Interviewer hay hỏi tiếp: cách kiểm tra lịch chạy tiếp theo, OR giữa dom/dow, vì sao dùng systemd timer, xử lý cron trong Kubernetes, đảm bảo job chỉ chạy một node, và khi job bị chạy trùng bạn điều tra thế nào. Bài tập dưới đây yêu cầu tự viết bộ tính lần chạy kế tiếp cho biểu thức cron 5 trường để thấy rõ quy tắc OR và bước {{*/n}}.

> Senior tip: Với job có ảnh hưởng tiền hoặc dữ liệu, hãy coi "job chạy được" và "job chạy đúng một lần" là hai yêu cầu riêng. Dùng systemd timer hoặc scheduler có distributed lock, luôn có log kết quả và cảnh báo dead man's switch (không chạy trong X giờ), và ghi rõ múi giờ ngay cạnh biểu thức lịch trong tài liệu vận hành.
`,
  exercises: [
    {
      title: 'CronSchedule.next: tính các lần chạy kế tiếp của biểu thức cron 5 trường',
      prompt: `Viết {{CronSchedule.next(expression, from, count)}} trả về danh sách {{List<LocalDateTime>}} gồm {{count}} thời điểm chạy **kế tiếp** (tính từ {{from}}, KHÔNG tính chính {{from}}) theo thứ tự tăng dần cho một biểu thức cron gồm **5 trường** cách nhau bởi khoảng trắng: {{phút giờ ngày-trong-tháng tháng thứ-trong-tuần}}.

Quy tắc:
- Phút: 0–59; giờ: 0–23; ngày trong tháng: 1–31; tháng: 1–12; thứ trong tuần: 0–7 với **0 và 7 đều là Chủ nhật**, 1 là thứ Hai (dùng {{localDateTime.getDayOfWeek().getValue() % 7}} để đổi sang 0..6).
- Mỗi trường hỗ trợ: {{*}}, số đơn, khoảng {{a-b}}, bước {{*/n}} (bắt đầu từ min, tăng n), khoảng có bước {{a-b/n}}, danh sách phân tách bởi dấu phẩy kết hợp các dạng trên (ví dụ {{1,15-17,*/30}}).
- Một thời điểm khớp khi phút, giờ, tháng và thứ đều khớp, và với trường ngày/thứ: nếu **cả** ngày-trong-tháng **và** thứ-trong-tuần đều khác {{*}} thì khớp khi khớp **một trong hai** (OR); nếu chỉ một trường khác {{*}} thì trường đó phải khớp; nếu cả hai là {{*}} thì luôn khớp. Lưu ý {{*/2}} không phải {{*}} nên vẫn được coi là ràng buộc.
- Lần chạy phải **sau {{from}}** (strictly after), không tính chính {{from}}; ví dụ {{from}} = 09:00:00 và lịch {{0 9 * * *}} thì lần kế tiếp là 09:00 ngày hôm sau.
- {{count <= 0}} trả về danh sách rỗng. Giả sử luôn tìm thấy đủ lần chạy từ {{from}} trong vài năm tới.
- Có thể duyệt từng phút từ {{from.truncatedTo(ChronoUnit.MINUTES).plusMinutes(1)}} và kiểm tra khớp; lưu ý kiểm tra đủ 5 trường và trường hợp không bao giờ khớp như {{0 0 31 2 *}} (bài tập không yêu cầu xử lý trường hợp này, giả sử input hợp lệ có lời giải).`,
      starter: `import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.*;

class CronSchedule {
    static List<LocalDateTime> next(String expression, LocalDateTime from, int count) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.time.*;
import java.util.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }

    public static void main(String[] args) {
        check("step every 15 minutes in hours 9-10", () -> {
            List<LocalDateTime> r = CronSchedule.next("*/15 9-10 * * *", LocalDateTime.of(2025, 3, 3, 9, 30, 0), 4);
            eq(List.of(
                LocalDateTime.of(2025, 3, 3, 9, 45),
                LocalDateTime.of(2025, 3, 3, 10, 0),
                LocalDateTime.of(2025, 3, 3, 10, 15),
                LocalDateTime.of(2025, 3, 3, 10, 30)
            ), r);
        });

        check("list of hours", () -> {
            List<LocalDateTime> r = CronSchedule.next("0 8,20 * * *", LocalDateTime.of(2025, 3, 3, 9, 0, 0), 2);
            eq(List.of(
                LocalDateTime.of(2025, 3, 3, 20, 0),
                LocalDateTime.of(2025, 3, 4, 8, 0)
            ), r);
        });

        check("range with step on minutes", () -> {
            List<LocalDateTime> r = CronSchedule.next("10-30/10 6 * * *", LocalDateTime.of(2025, 3, 3, 6, 5, 0), 4);
            eq(List.of(
                LocalDateTime.of(2025, 3, 3, 6, 10),
                LocalDateTime.of(2025, 3, 3, 6, 20),
                LocalDateTime.of(2025, 3, 3, 6, 30),
                LocalDateTime.of(2025, 3, 4, 6, 10)
            ), r);
        });

        check("weekdays range", () -> {
            List<LocalDateTime> r = CronSchedule.next("0 7 * * 1-5", LocalDateTime.of(2025, 3, 7, 8, 0, 0), 2);
            eq(List.of(
                LocalDateTime.of(2025, 3, 10, 7, 0),
                LocalDateTime.of(2025, 3, 11, 7, 0)
            ), r);
        });

        check("sunday as 7 and as 0", () -> {
            List<LocalDateTime> r7 = CronSchedule.next("0 6 * * 7", LocalDateTime.of(2025, 3, 8, 0, 0, 0), 1);
            List<LocalDateTime> r0 = CronSchedule.next("0 6 * * 0", LocalDateTime.of(2025, 3, 8, 0, 0, 0), 1);
            eq(List.of(LocalDateTime.of(2025, 3, 9, 6, 0)), r7);
            eq(List.of(LocalDateTime.of(2025, 3, 9, 6, 0)), r0);
        });

        check("dom and dow OR when both restricted", () -> {
            List<LocalDateTime> r = CronSchedule.next("0 0 1 * 1", LocalDateTime.of(2025, 3, 25, 0, 0, 0), 2);
            eq(List.of(
                LocalDateTime.of(2025, 3, 31, 0, 0),
                LocalDateTime.of(2025, 4, 1, 0, 0)
            ), r);
        });

        check("yearly january 1st", () -> {
            List<LocalDateTime> r = CronSchedule.next("0 1 1 1 *", LocalDateTime.of(2025, 3, 3, 0, 0, 0), 1);
            eq(List.of(LocalDateTime.of(2026, 1, 1, 1, 0)), r);
        });

        check("strictly after from, not including from", () -> {
            List<LocalDateTime> r = CronSchedule.next("0 9 * * *", LocalDateTime.of(2025, 3, 3, 9, 0, 0), 1);
            eq(List.of(LocalDateTime.of(2025, 3, 4, 9, 0)), r);
        });

        check("count zero returns empty", () -> {
            List<LocalDateTime> r = CronSchedule.next("0 9 * * *", LocalDateTime.of(2025, 3, 3, 9, 0, 0), 0);
            eq(List.of(), r);
        });

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.*;

class CronSchedule {
    static List<LocalDateTime> next(String expression, LocalDateTime from, int count) {
        List<LocalDateTime> result = new ArrayList<>();
        if (count <= 0) return result;
        String[] f = expression.trim().split(" +");
        if (f.length != 5) throw new IllegalArgumentException("need 5 fields");
        Set<Integer> minutes = parseField(f[0], 0, 59);
        Set<Integer> hours = parseField(f[1], 0, 23);
        Set<Integer> doms = parseField(f[2], 1, 31);
        Set<Integer> months = parseField(f[3], 1, 12);
        Set<Integer> dows = parseField(f[4], 0, 7);
        if (dows.contains(7)) { dows.remove(7); dows.add(0); }
        boolean domStar = f[2].equals("*");
        boolean dowStar = f[4].equals("*");

        LocalDateTime t = from.truncatedTo(ChronoUnit.MINUTES).plusMinutes(1);
        LocalDateTime limit = from.plusYears(5);
        while (result.size() < count && !t.isAfter(limit)) {
            if (matches(t, minutes, hours, doms, months, dows, domStar, dowStar)) {
                result.add(t);
            }
            t = t.plusMinutes(1);
        }
        return result;
    }

    private static boolean matches(LocalDateTime t, Set<Integer> minutes, Set<Integer> hours,
            Set<Integer> doms, Set<Integer> months, Set<Integer> dows,
            boolean domStar, boolean dowStar) {
        if (!minutes.contains(t.getMinute())) return false;
        if (!hours.contains(t.getHour())) return false;
        if (!months.contains(t.getMonthValue())) return false;
        int dow = t.getDayOfWeek().getValue() % 7;
        boolean domOk = doms.contains(t.getDayOfMonth());
        boolean dowOk = dows.contains(dow);
        if (domStar && dowStar) return true;
        if (domStar) return dowOk;
        if (dowStar) return domOk;
        return domOk || dowOk;
    }

    private static Set<Integer> parseField(String spec, int min, int max) {
        Set<Integer> values = new HashSet<>();
        for (String part : spec.split(",")) {
            int step = 1;
            String rangePart = part;
            int slash = part.indexOf('/');
            if (slash >= 0) {
                step = Integer.parseInt(part.substring(slash + 1));
                rangePart = part.substring(0, slash);
            }
            int start;
            int end;
            if (rangePart.equals("*")) {
                start = min;
                end = max;
            } else if (rangePart.contains("-")) {
                int dash = rangePart.indexOf('-');
                start = Integer.parseInt(rangePart.substring(0, dash));
                end = Integer.parseInt(rangePart.substring(dash + 1));
            } else {
                start = Integer.parseInt(rangePart);
                end = start;
            }
            for (int v = start; v <= end; v += step) {
                values.add(v);
            }
        }
        return values;
    }
}`,
      hints: [
        'Tách biểu thức theo khoảng trắng bằng expression.trim().split(" +") và viết một hàm parseField(spec, min, max) trả về Set<Integer> cho từng trường (hỗ trợ *, số, a-b, /n, danh sách phẩy).',
        'Đổi thứ 7 thành 0 sau khi parse trường thứ; hàm kiểm tra ngày phải xử lý riêng ngày-tháng và thứ: nếu cả hai trường đều khác "*" thì OR, nếu một trường là "*" thì dùng trường còn lại.',
        'Bắt đầu từ from.truncatedTo(ChronoUnit.MINUTES).plusMinutes(1) để không tính chính from; kiểm tra tháng/phút/giờ trước để thoát sớm; lặp tăng từng phút cho tới khi đủ count.'
      ],
      explain: `Cốt lõi là tách biểu thức thành **tập giá trị** cho mỗi trường rồi kiểm tra từng phút từ mốc sau {{from}}. Duyệt từng phút đơn giản và đúng với mọi biểu thức (kể cả {{0 1 1 1 *}} phải nhảy hơn 9 tháng, tối đa khoảng 5 năm là ~2.6 triệu vòng lặp, chấp nhận được trong bài tập, nhưng trong thực tế có thể nhảy theo ngày/giờ để nhanh hơn).

Các lỗi hay gặp:
- Quên ràng buộc **luôn sau {{from}}**: nếu bắt đầu từ chính {{from}}, {{0 9 * * *}} với {{from}} = 09:00 sẽ trả về 09:00 hôm nay thay vì hôm sau.
- Nhầm quy tắc OR giữa ngày và thứ: nếu dùng AND cho {{0 0 1 * 1}} sẽ không tìm thấy lần chạy nào cho tới khi mùng 1 rơi đúng thứ Hai; đúng phải là mùng 1 HOẶC thứ Hai. Nhưng phải phân biệt {{*}} với {{*/2}}: cả hai đều khác chuỗi "*" nên đều bật quy tắc OR (với {{*/2}}, ngày chẵn hoặc thứ mới khớp theo phần đã cho).
- Quên đưa 7 về 0 cho Chủ nhật.
- Parse bước {{a-b/n}} sai: bắt đầu từ a, tăng n, không vượt b; {{*/n}} bắt đầu từ min của trường.
- Để giây khác 0 khi so khớp: phải chuẩn hoá về phút (truncatedTo(ChronoUnit.MINUTES)) để lần chạy đúng là 09:00:00.
- Dùng đúng regex có backslash trong code bài tập sẽ gây lỗi biên dịch/ghép file nếu escape sai; dùng {{split(" +")}} thay cho {{split("\\\\s+")}} cho gọn.`,
    }
  ],
  check: [
    {
      q: 'Biểu thức cron "*/15 9-10 * * *" chạy vào những thời điểm nào sau mỗi ngày?',
      options: [
        'Mỗi 15 phút suốt cả ngày',
        '09:00, 09:15, 09:45 và 10:00 mỗi ngày',
        '09:00 và 10:00 mỗi ngày',
        '09:00, 09:15, 09:30, 09:45, 10:00, 10:15, 10:30, 10:45 mỗi ngày'
      ],
      answer: 3,
      explain: 'Phút* bước 15 là 0,15,30,45; giờ 9-10 là 9 hoặc 10; do đó 4 mốc mỗi giờ ở hai giờ = 8 lần mỗi ngày. Không phải cả ngày vì giờ bị giới hạn 9-10; và có cả 09:30, 10:15, 10:30, 10:45 nên các phương án khác thiếu.'
    },
    {
      q: 'Server chạy timezone UTC, team muốn job chạy 02:30 giờ Việt Nam (UTC+7, không DST). Entry cron "30 2 * * *" trên server sẽ thực tế chạy khi nào?',
      options: [
        '09:30 giờ Việt Nam vì 02:30 UTC = 09:30 UTC+7',
        '02:30 giờ Việt Nam vì cron tự lấy giờ người dùng',
        '16:30 giờ Việt Nam',
        'Không chạy vì thiếu biến CRON_TZ'
      ],
      answer: 0,
      explain: 'Cron hiểu 5 trường theo múi giờ của crond (UTC), nên 02:30 UTC tương ứng 09:30 giờ Việt Nam. Muốn 02:30 VN phải viết 19:30 UTC hôm trước, đổi timezone hệ thống, dùng CRON_TZ (chỉ cronie) hoặc systemd timer với OnCalendar có timezone.'
    },
    {
      q: 'Job chạy mỗi 5 phút đôi khi mất 8 phút và làm trùng dữ liệu. Cách xử lý nào đúng và đủ nhất ở tầng lịch chạy?',
      options: [
        'Tăng khoảng cách cron lên 10 phút là đủ',
        'Bỏ cron, gọi job bằng tay',
        'Dùng flock non-blocking (-n) để bỏ lần chạy nếu lần trước chưa xong (kèm timeout), và làm job idempotent hoặc chuyển systemd timer không chạy chồng',
        'Thêm nhiều node chạy để chia tải'
      ],
      answer: 2,
      explain: 'Cron không chống chồng lấn; flock -n + timeout ngăn hai tiến trình và tránh treo giữ lock, job idempotent/upsert bảo đảm an toàn khi chạy lại, systemd timer mặc định không chạy instance mới khi service còn active. Tăng khoảng cách chỉ trì hoãn sự cố, thêm node làm chạy trùng nhiều hơn.'
    },
    {
      q: 'Server bị tắt qua đêm nên job nightly 23:30 không chạy. Dùng systemd timer, cấu hình nào giúp chạy bù khi server bật lại?',
      options: [
        'WantedBy=timers.target',
        'Persistent=true trong [Timer]',
        'RandomizedDelaySec=60',
        'Type=oneshot trong [Service]'
      ],
      answer: 1,
      explain: 'Persistent=true ghi nhớ lần kích hoạt gần nhất và chạy bù khi timer được khởi động lại nếu có mốc đã lỡ (tương tự anacron). WantedBy chỉ giúp enable theo target; RandomizedDelaySec thêm độ trễ ngẫu nhiên; Type=oneshot chỉ khai báo kiểu service.'
    }
  ],
  related: ['devops-028', 'sysadmin-002', 'devops-080'],
  tags: ['cron', 'crontab', 'systemd timer', 'flock', 'timezone', 'Linux'],
  refs: [
    {
      type: 'doc',
      title: 'crontab(5) — Linux manual page (man7.org)',
      url: 'https://man7.org/linux/man-pages/man5/crontab.5.html'
    },
    {
      type: 'doc',
      title: 'cron(8) — Linux manual page (man7.org)',
      url: 'https://man7.org/linux/man-pages/man8/cron.8.html'
    },
    {
      type: 'doc',
      title: 'systemd.timer — timer unit configuration',
      url: 'https://www.freedesktop.org/software/systemd/man/latest/systemd.timer.html'
    },
    {
      type: 'doc',
      title: 'systemd.time — calendar event expressions',
      url: 'https://www.freedesktop.org/software/systemd/man/latest/systemd.time.html'
    }
  ]
},
);
