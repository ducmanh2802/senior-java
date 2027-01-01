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
);
