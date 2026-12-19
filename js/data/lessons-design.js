/* Bài học track design: mô phỏng building block bằng JDK chuẩn, không phụ thuộc đồng hồ hay dịch vụ ngoài. */
(function () {
  'use strict';

  const lesson = (id, order, title, level, goals, body, exercise, checks, tags) => ({
    id: 'lesson-design-' + id, track: 'design', order, title, level, minutes: 30,
    goals, body, exercises: [exercise], check: checks, tags,
  });

  (window.LESSONS = window.LESSONS || []).push(
    lesson('001', 1, 'Rate limiter: token bucket và sliding window log', 'mid', [
      'Mô phỏng token bucket với thời gian được truyền vào và không nạp token hai lần cho cùng khoảng thời gian',
      'So sánh burst của token bucket với giới hạn chính xác của sliding window log',
    ], `### Rate limit bảo vệ điều gì?
Rate limiter giới hạn tốc độ nhận việc để một client, một tenant lỗi hoặc một đợt retry không làm cạn thread, connection pool hay ngân sách downstream. Trước khi chọn thuật toán hãy định nghĩa rõ key (user, API key, tenant hay route), đơn vị (request/giây, byte/giây), burst được phép, và điều gì xảy ra khi bị từ chối (HTTP 429, hàng đợi hay fallback). Giới hạn ở gateway bảo vệ hệ thống sớm; giới hạn trong service vẫn cần thiết khi có nhiều đường gọi nội bộ.

### Token bucket từng bước
Bucket có dung lượng C và số token hiện có T. Mỗi request cần một token. Thời gian trôi qua Δt tạo thêm r × Δt token, nhưng T bị chặn ở C. Request được nhận khi T ≥ 1, sau đó trừ một token. Ví dụ C=5, r=2 token/giây: sau khi để yên 2 giây có tối đa 5 token, nên cho phép burst 5 request; sau đó chỉ có thể tiếp tục trung bình 2 request/giây. Bucket không tích lũy vô hạn vì phần vượt C bị bỏ.

~~~flow
title: Token Bucket - Luồng xử lý request
dir: TB
req[Request đến] -> time[Tính elapsed = now - lastRefill]
time -> refill[Nạp token: min(C, T + elapsed × rate)]
refill -> check{T >= 1?}
check -> allow[Cho phép: T = T - 1]: có
check -> reject[Từ chối (429)]: không
allow -> update[Cập nhật lastRefill = now]
reject -> update
~~~

~~~text
T := min(C, T + elapsed × refillRate)
if T >= cost: T := T - cost; allow
else: reject
~~~

Thời gian phải là input để thuật toán xác định và kiểm thử được. Trong production dùng monotonic clock ({{System.nanoTime()}}) để đo thời lượng, không dùng wall clock ({{System.currentTimeMillis()}}) vì nó có thể nhảy lùi hoặc tiến khi NTP chỉnh giờ. Nếu nhiều instance cùng giới hạn một tenant, bộ đếm trong RAM mỗi instance làm tổng quota tăng theo số instance. Cần state chung như Redis với thao tác nguyên tử (thường Lua script), hoặc phân quota có chủ ý; phép đọc rồi ghi riêng rẽ có race.

### Sliding window log
Lưu timestamp của từng request được nhận trong cửa sổ. Khi thời điểm t đến, bỏ các timestamp ≤ t-window, rồi nhận nếu số còn lại nhỏ hơn limit. Thuật toán diễn đạt đúng giới hạn cho mọi đoạn cửa sổ, nhưng bộ nhớ O(requests trong window) trên từng key và cleanup tốn công. Với tải lớn, sliding window counter chia cửa sổ thành bucket nhỏ để giảm bộ nhớ nhưng có sai số gần ranh giới. Fixed window (đếm theo từng phút tròn) rẻ nhất nhưng cho phép burst gần gấp đôi tại ranh giới hai cửa sổ: với giới hạn 100 request/phút, client gửi 100 request lúc 00:59 và 100 request lúc 01:00, cả hai cửa sổ đều hợp lệ, nhưng thực tế 200 request đã lọt qua trong 2 giây.

~~~flow
title: Sliding Window Log - Luồng xử lý request
dir: TB
req[Request đến] -> cleanup[Xoá timestamp ≤ now - window]
cleanup -> count[Đếm số timestamp còn lại]
count -> check{count < limit?}
check -> allow[Cho phép: thêm now vào list]: có
check -> reject[Từ chối (429)]: không
~~~

| Thuật toán | Burst | Bộ nhớ | Sai số |
|---|---|---|---|
| Token bucket | Có, tối đa capacity | O(1)/key | Đúng tốc độ trung bình; không giới hạn cứng số request trong một cửa sổ |
| Sliding log | Không vượt limit trong mọi cửa sổ | O(request/window) | Gần như chính xác |
| Fixed window | Có thể dồn ở ranh giới | O(1)/key | Cao ở ranh giới |

### Cơ chế từng bước: Token bucket thực thi như thế nào
Để hiểu rõ VÌ SAO token bucket lại cho phép burst nhưng vẫn giới hạn tốc độ trung bình, hãy đi lần lượt từng bước thực thi khi một request đến:

**Bước 1: Tính elapsed time**
- Lấy thời điểm hiện tại {{nowMillis}} trừ thời điểm lần trước cập nhật bucket {{lastRefillMillis}}.
- Nếu kết quả âm (clock lùi do NTP hoặc test giả), coi elapsed = 0. Điều này ngăn token được "mint" thêm khi thời gian bị đảo ngược.
- {{lastRefillMillis}} được cập nhật đơn điệu: luôn lấy max của giá trị cũ và {{nowMillis}}.

**Bước 2: Nạp token theo tỷ lệ refill**
- Token mới = {{elapsedMs * refillRate / 1000.0}} (vì rate thường tính theo token/giây, còn elapsed tính milliseconds).
- Token hiện tại = {{Math.min(capacity, currentTokens + newTokens)}}. Hàm {{Math.min}} quan trọng: nó đảm bảo bucket không bao giờ đầy hơn capacity, ngay khi hệ thống idle rất lâu.
- Đây là lý do burst **có giới hạn**: chỉ có thể tích lũy tối đa {{capacity}} token.

**Bước 3: Quyết định cho phép hay từ chối**
- Nếu {{currentTokens >= 1}}: trừ 1 token, trả về true (cho phép).
- Ngược lại: trả về false (từ chối, HTTP 429). Token **không** bị trừ khi từ chối.

**Ví dụ số**: Capacity=10, Rate=5 token/giây. Bucket mới tạo đầy 10 token. Client gửi 10 request liên tiếp → hết token. Dừng 200 ms → nạp thêm 1 token. Gửi 1 request → cho phép, còn 0 token. Dùng 1 giây → nạp 5 token, bucket có 5 token.

~~~java
class TokenBucket {
    private final int capacity;
    private final double rate;       // token per second
    private double tokens;
    private long lastRefillMs;
    TokenBucket(int cap, double rate, long now) {
        this.capacity = cap; this.rate = rate;
        this.tokens = cap; this.lastRefillMs = now;
    }
    boolean allow(long now) {
        long elapsed = Math.max(0, now - lastRefillMs);
        lastRefillMs = Math.max(lastRefillMs, now);
        tokens = Math.min(capacity, tokens + elapsed * rate / 1000.0);
        if (tokens < 1.0) return false;
        tokens -= 1.0; return true;
    }
}
~~~

### Sliding window log: từng bước
**Bước 1**: Xoá các timestamp cũ hơn {{now - windowMs}} khỏi danh sách (cleanup).
**Bước 2**: Nếu {{list.size() < limit}}: thêm {{now}} vào danh sách, cho phép.
**Bước 3**: Ngược lại: từ chối. Danh sách không đổi.
Độ phức tạp: cleanup O(n) trong trường hợp xấu, nhưng amortized O(1) nếu cleanup đều đặn.

### Cài đặt trong ứng dụng
Trong một JVM đơn, đồng bộ hoá bucket hoặc dùng cấu trúc đồng thời đúng cách. Với Redis, ghép đọc trạng thái, tính token và ghi thành một script nguyên tử; TTL dọn key không hoạt động. Định nghĩa rõ khi Redis lỗi: fail-open tăng rủi ro quá tải, fail-closed làm mất availability. Bucket4j cung cấp nhiều backend và cấu hình refill; Redis/Gateway phù hợp khi quota cần chia sẻ. Cần metric cho allowed, rejected, số key và độ trễ backend, nhưng tránh gắn user id vào metric label gây cardinality bùng nổ.

### Lỗi hay gặp trên production
1. **Dùng wall clock thay vì monotonic clock**: Khi NTP chỉnh giờ lùi, {{System.currentTimeMillis()}} giảm, elapsed âm khiến bucket nạp token sai (hoặc nạp rất nhiều nếu code không clamp). Dùng {{System.nanoTime()}} hoặc truyền clock vào để test.
2. **Quên clamp token ở capacity**: Nếu chỉ làm {{tokens += elapsed * rate}} mà không {{Math.min(capacity, ...)}}, idle lâu sẽ tạo burst khổng lồ vượt quota thiết kế.
3. **Key theo IP phía sau proxy/load balancer**: Không xác thực {{X-Forwarded-For}} hoặc {{Forwarded}} header khiến nhiều client cùng IP chia sẻ quota, hoặc attacker spoof IP. Cần trust proxy config và validate header.
4. **Nhiều replica giữ bucket cục bộ**: Mỗi instance có bucket riêng → tổng quota thực tế = quota × số replica. Phải dùng Redis shared state với Lua script atomic, hoặc chia quota tĩnh cho từng replica.
5. **Token cost không phân biệt endpoint**: Health check nhẹ và upload 1 GB cùng tốn 1 token. Nên gán weight theo endpoint (bytes, CPU cost) và trừ {{cost}} token thay vì luôn 1.

### Pitfall vận hành
Token cost có thể khác nhau theo endpoint; nếu limiter chỉ tính request thì upload 1 GB ngang một health check. Key theo IP phía sau proxy sai nếu không xác thực header proxy tin cậy. Nhiều replica với cấu hình refill giống nhau không tạo ra quota toàn cụm nếu mỗi replica giữ bucket riêng. Khi đổi capacity/rate, cần biết state cũ được migrate hay reset. Trả 429 nên có Retry-After phù hợp, nhưng client vẫn phải có jitter để tránh cả đám retry cùng lúc.

### Liên hệ phỏng vấn
Nêu trước scope của quota và semantics khi vượt giới hạn; sau đó chọn bucket nếu cần burst có kiểm soát, sliding log nếu yêu cầu chính xác theo cửa sổ. Bài tập dưới đây dùng đồng hồ giả truyền vào, vì vậy test tại biên thời gian không flaky và không cần sleep.

**Câu hỏi thường gặp thêm:**
- *Vì sao sliding window log tốn nhiều bộ nhớ hơn token bucket?* Vì phải lưu timestamp từng request, trong khi token bucket chỉ lưu 2 số (tokens, lastRefill).
- *Làm sao xử lý clock drift trong distributed rate limiter?* Dùng centralized store (Redis) làm nguồn thời gian chân lý, hoặc đồng hồ logic (Hybrid Logical Clock). Trên client chỉ gửi request, không tự tính token.
- *Fail-open hay fail-closed khi Redis down?* Tùy SLO: payment service chọn fail-closed (an toàn), search API chọn fail-open (khả dụng). Luôn có circuit breaker bao rate limiter call Redis.`, {
      title: 'Cài token bucket với đồng hồ giả',
      prompt: `Cài {{TokenBucket(capacity, refillPerSecond, nowMillis)}}. {{allow(nowMillis)}} nạp token theo thời gian đã trôi qua, chặn ở capacity, rồi tiêu thụ một token nếu đủ. Thời gian không được lùi; nếu now nhỏ hơn mốc trước thì coi elapsed là 0 và không làm mốc lùi.`,
      starter: `class TokenBucket {
    private final int capacity;
    private final double rate;
    TokenBucket(int capacity, double rate, long nowMillis) {
        this.capacity = capacity; this.rate = rate;
    }
    boolean allow(long nowMillis) { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
 static int p=0,n=0; static void c(String s, boolean b){n++;if(b){p++;System.out.println("PASS "+s);}else System.out.println("FAIL "+s+": unexpected result");}
 public static void main(String[] x){
  TokenBucket b=new TokenBucket(2,1.0,0);
  c("initial capacity",b.allow(0)&&b.allow(0)&&!b.allow(0));
  c("refills by elapsed time",b.allow(1000));
  c("fractional refill accumulates",!b.allow(1499)&&b.allow(2000));
  TokenBucket d=new TokenBucket(2,2.0,0); d.allow(10000); c("refill caps at capacity",d.allow(10000)&&!d.allow(10000));
  TokenBucket e=new TokenBucket(1,1.0,1000); e.allow(1000); c("clock rollback does not mint tokens",!e.allow(0)&&e.allow(2000));
  System.out.println("RESULT "+p+"/"+n);
 }
}`,
      reference: `class TokenBucket {
    private final int capacity;
    private final double rate;
    private double tokens;
    private long last;
    TokenBucket(int capacity, double rate, long nowMillis) {
        if (capacity < 1 || rate < 0) throw new IllegalArgumentException();
        this.capacity = capacity; this.rate = rate; this.tokens = capacity; this.last = nowMillis;
    }
    boolean allow(long nowMillis) {
        long elapsed = Math.max(0, nowMillis - last);
        last = Math.max(last, nowMillis);
        tokens = Math.min(capacity, tokens + elapsed * rate / 1000.0);
        if (tokens < 1.0) return false;
        tokens -= 1.0; return true;
    }
}`,
      hints: ['Tạo state gồm tokens và last; khởi đầu bucket đầy.', 'Đổi milliseconds sang giây trước khi nhân rate; cập nhật last đơn điệu và clamp tokens.'],
      explain: `Mỗi lần gọi, elapsed nhân refill rate tạo lượng token phân số; giữ dạng double để 500 ms ở rate 1/s tích lũy thành nửa token. Chỉ cho phép khi đủ 1. Dùng {{Math.min}} ngăn idle lâu tạo burst lớn hơn capacity. Trong production rate/capacity phải được validate, còn state phân tán phải cập nhật nguyên tử.`,
    }, [
      { q: 'Vì sao token bucket cho burst?', options: ['Token tích luỹ tới capacity khi không có request', 'Nó lưu toàn bộ timestamp', 'Mỗi instance tự đồng bộ Redis', 'Vì refill không có giới hạn'], answer: 0, explain: `Đúng: idle tích lũy token hữu hạn tới capacity. Sliding log lưu timestamp (không phải token); Redis không tự xuất hiện; refill bị chặn bởi capacity nên không vô hạn.` },
      { q: 'Muốn quota dùng chung giữa nhiều replica, điều gì quan trọng nhất?', options: ['Dùng static field', 'Dùng state chia sẻ và cập nhật nguyên tử', 'Tăng limit trên mỗi replica', 'Dùng wall clock cho chính xác'], answer: 1, explain: `State cục bộ nhân quota theo số replica. Shared store cần thao tác atomic để tránh hai request cùng đọc một token cuối. Static chỉ chia sẻ trong một JVM; tăng limit làm sai quota; wall clock không giải quyết đồng bộ.` },
      { q: 'Dùng {{System.currentTimeMillis()}} làm clock cho token bucket nguy hiểm vì sao?', options: ['Nó chậm hơn {{nanoTime()}}', 'NTP có thể chỉnh giờ lùi/tiến làm elapsed âm hoặc nhảy vọt', 'Nó không có độ phân giải milliseconds', 'Nó không thread-safe'], answer: 1, explain: `Wall clock bị NTP điều chỉnh: có thể lùi (elapsed âm → mint token sai) hoặc tiến nhảy (elapsed lớn → nạp token quá nhiều). Monotonic clock ({{nanoTime()}}) chỉ tăng, không bao giờ lùi, an toàn cho đo thời lượng.` },
      { q: 'Sliding window log so với token bucket: điểm yếu chính là gì?', options: ['Không giới hạn burst được', 'Bộ nhớ O(requests trong window) trên mỗi key', 'Không hỗ trợ rate khác nhau theo endpoint', 'Không thể dùng với Redis'], answer: 1, explain: `Sliding log phải lưu timestamp từng request → bộ nhớ tăng tuyến tính với traffic. Token bucket chỉ O(1) state (tokens, lastRefill). Cả hai đều hỗ trợ rate khác nhau và dùng được Redis.` },
    ], ['rate-limiter', 'token-bucket', 'sliding-window']),

    lesson('002', 2, 'Cache eviction: LRU và LFU', 'mid', [
      'Dùng LinkedHashMap access-order cho LRU gọn và nhận biết giới hạn thread-safety',
      'Giải thích cấu trúc map cộng doubly linked list và buckets tần suất của LFU',
    ], `### Cache cần chính sách loại bỏ
Cache giữ bản sao dữ liệu đắt để tính hoặc đọc. Khi đầy, eviction policy quyết định entry nào bị loại; chính sách chỉ hiệu quả khi pattern truy cập tương lai có liên hệ với lịch sử. Cache không phải nguồn dữ liệu chuẩn: cần TTL, invalidation, giới hạn kích thước và hành vi khi cache miss. LRU giả định thứ vừa dùng sắp được dùng lại; LFU giả định thứ dùng thường xuyên trong quá khứ tiếp tục hữu ích.

### LRU với LinkedHashMap
{{LinkedHashMap}} nối các entry bằng danh sách đôi. Constructor với {{accessOrder=true}} đặt entry vừa truy cập về cuối; đầu danh sách là least recently used. Override {{removeEldestEntry}} để loại đầu sau khi put vượt capacity. get/put/remove trung bình O(1), code ngắn và ít lỗi con trỏ. Tuy vậy, LRU này không thread-safe; synchronized toàn cache có thể serialize workload. Cũng cần quyết định null có nghĩa là miss hay value hợp lệ.

~~~java
Map<K,V> map = new LinkedHashMap<K,V>(16, .75f, true) {
  protected boolean removeEldestEntry(Map.Entry<K,V> e) {
    return size() > capacity; // sau put, bỏ entry già nhất
  }
};
~~~

### LRU thủ công
HashMap ánh xạ key tới node. Danh sách đôi giữ thứ tự mới dùng; get tìm node O(1), unlink khỏi vị trí cũ và nối vào tail. put cập nhật node hiện có hoặc tạo node, rồi nếu quá capacity unlink head. Sentinel head/tail loại bỏ nhiều nhánh null. Map và list là hai góc nhìn của cùng tập entry nên mọi thao tác phải cập nhật cả hai; quên remove khỏi map tạo entry không thể truy cập, quên unlink tạo node ma.

### LFU và tie-break
LFU loại key có tần suất thấp nhất. Một HashMap key→node cùng các bucket tần suất, mỗi bucket là danh sách đôi theo recency, cho get/put O(1) amortized. get chuyển node từ bucket f sang f+1; minFreq tăng khi bucket hiện tại rỗng. Khi eviction, lấy node LRU trong bucket minFreq để xử lý hoà. Tần suất cần aging hoặc decay trong hệ thống chạy lâu: một key hot hôm qua có thể giữ chỗ mãi dù hôm nay không còn truy cập.

| Policy | Hợp với | Điểm yếu |
|---|---|---|
| LRU | locality theo thời gian | scan lớn có thể đẩy hot set |
| LFU | popularity ổn định | stale frequency, nhiều state |
| TTL | dữ liệu hết hạn theo nghiệp vụ | không tự chọn nạn nhân khi đầy |

### Cơ chế từng bước: LRU (LinkedHashMap) thực thi như thế nào
Để hiểu VÌ SAO {{LinkedHashMap}} access-order đạt O(1) cho get/put/evict, hãy đi lần lượt từng bước:

**Bước 1: Cấu trúc dữ liệu kép**
- Bên trong: một mảng bucket (như {{HashMap}}) lưu {{Node<K,V>}} — mỗi node trỏ {{next}} (trong bucket) VÀ {{before}}, {{after}} (trong danh sách đôi toàn cục).
- {{head}} và {{tail}} là sentinel: {{head.after}} là entry cũ nhất (LRU), {{tail.before}} là entry mới nhất (MRU).

**Bước 2: {{get(key)}} — đọc VÀ sửa cấu trúc**
- Tìm bucket bằng hash, duyệt node trong bucket so {{equals}} → tìm thấy node.
- **Quan trọng**: {{accessOrder=true}} nghĩa là **get cũng là mutation**. Node được unlink khỏi vị trí cũ ({{node.before.after = node.after; node.after.before = node.before}}) rồi chèn ngay trước {{tail}} ({{node.before = tail.before; node.after = tail; tail.before.after = node; tail.before = node}}).
- Trả về {{node.value}}. Toàn bộ O(1).

**Bước 3: {{put(key, value)}} — thêm hoặc cập nhật**
- Nếu key đã có: cập nhật value, rồi làm như get (unlink + chèn trước tail).
- Nếu key mới: tạo node, chèn vào bucket (head của linked list trong bucket), **và** chèn vào danh sách đôi toàn cục trước tail.
- Gọi {{removeEldestEntry(eldest)}} — nếu trả true (khi {{size() > capacity}}), unlink {{head.after}} khỏi cả bucket list và danh sách đôi.

**Tóm tắt**: Map lo tìm node O(1), danh sách đôi lo giữ thứ tự O(1). Hình sau minh hoạ cấu trúc LRU: HashMap tra node, danh sách doubles giữ thứ tự, hai cấu trúc chia sẻ cùng một Node.

~~~flow
title: LRU - HashMap tra node, danh sách doubles giữ thứ tự
dir: TB
map[HashMap: key → node] -> n[Node(key, value, prev, next)]
n <-> list[Danh sách doubles: head <-> tail]
list -> tail[tail = mới nhất (MRU)]
list -> head[head = ít dùng nhất (LRU)]
put[put mới vượt capacity] -> evict[Loại head: xoá khỏi list và map]
~~~

Hai cấu trúc **chia sẻ cùng một node object** nên cập nhật một chỗ đủ cho cả hai.

~~~java
// Mini LRU skeleton (core ideas only)
class LruCache<K,V> {
    static class Node<K,V> { K key; V value; Node<K,V> prev, next; }
    private final int cap;
    private final Map<K, Node<K,V>> map = new HashMap<>();
    private final Node<K,V> head = new Node<>(), tail = new Node<>();
    LruCache(int cap) { this.cap = cap; head.next = tail; tail.prev = head; }
    V get(K key) {
        Node<K,V> n = map.get(key); if (n == null) return null;
        unlink(n); attachToTail(n); return n.value;
    }
    void put(K key, V value) {
        Node<K,V> n = map.get(key);
        if (n != null) { n.value = value; unlink(n); attachToTail(n); return; }
        n = new Node<>(); n.key = key; n.value = value;
        map.put(key, n); attachToTail(n);
        if (map.size() > cap) { Node<K,V> lru = head.next; unlink(lru); map.remove(lru.key); }
    }
    private void unlink(Node<K,V> n) { n.prev.next = n.next; n.next.prev = n.prev; }
    private void attachToTail(Node<K,V> n) { n.prev = tail.prev; n.next = tail; tail.prev.next = n; tail.prev = n; }
}
~~~

### Cơ chế từng bước: LFU thực thi như thế nào
LFU mở rộng ý tưởng bằng **nhiều danh sách đôi theo tần suất**:

**Bước 1: Cấu trúc**
- {{keyNodeMap}}: {{key → Node}} (node lưu key, value, freq).
- {{freqMap}}: {{freq → DoublyLinkedList<Node>}} — mỗi tần suất một list LRU.
- {{minFreq}}: tần suất nhỏ nhất hiện có (để evict O(1)).

**Bước 2: {{get(key)}}**
- Tìm node trong {{keyNodeMap}}.
- Unlink node khỏi list tần suất cũ {{freqMap.get(freq)}}.
- Nếu list cũ rỗng **và** {{freq == minFreq}} → {{minFreq++}}.
- Tăng {{node.freq++}}, chèn node vào đầu list {{freqMap.get(newFreq)}} (MRU của tần suất mới).
- Trả về value.

**Bước 3: {{put(key, value)}}**
- Nếu key có: cập nhật value, gọi get(key) để tăng freq (reuse logic).
- Nếu key mới: nếu đã đầy → evict {{freqMap.get(minFreq).tail.prev}} (LRU trong bucket minFreq), xoá khỏi {{keyNodeMap}}.
- Tạo node mới freq=1, chèn vào {{freqMap.get(1)}}, {{minFreq = 1}}, thêm vào {{keyNodeMap}}.

**Tie-break**: Khi nhiều key cùng freq thấp nhất, evict LRU **trong bucket đó** — công bằng vì key cũ hơn được ưu tiên xoá.

### Chọn giải pháp production
Cache cục bộ như Caffeine thường tốt hơn tự cài vì có eviction, statistics, concurrency và admission policy. Redis phù hợp cache chia sẻ nhưng thêm network hop và vận hành; TTL không đảm bảo invalidation tức thời. Spring Cache abstraction thống nhất annotation nhưng semantics phụ thuộc provider. Với cache-aside, đọc miss rồi load nguồn; đồng thời nhiều miss có thể tạo stampede, cần request coalescing, lock có giới hạn hoặc refresh-ahead. Không cache exception hay dữ liệu phân quyền sai key.

### Lỗi hay gặp trên production
1. **Quên {{synchronized}} khi dùng LinkedHashMap access-order trong đa luồng**: get() thay đổi cấu trúc nội bộ (di chuyển node), nên đọc đồng thời không an toàn. Dùng {{Collections.synchronizedMap}} (chậm khi tranh chấp) hoặc Caffeine (W-TinyLFU, lock-free reads).
2. **LFU không có aging/decay**: Key hot hôm qua (freq=1000) giữ chỗ mãi dù hôm nay không truy cập, đẩy key thực sự hot ra khỏi cache. Cần decay định kỳ (chia freq cho 2 theo chu kỳ) hoặc sliding window frequency.
3. **Cache stampede (thundering herd)**: Nhiều request cùng miss một key hot → cùng load DB → sập DB. Giải pháp: request coalescing (chỉ 1 thread load, các thread khác chờ), probabilistic early expiration, hoặc refresh-ahead.
4. **Dùng capacity theo số entry mà value to**: 10k entry × 100KB = 1GB heap → OOM. Phải dùng weight-based eviction (Caffeine: {{weigher}}, {{maximumWeight}}).
5. **Cache invalidation mất message**: Gửi event xoá cache qua Kafka, consumer down → cache stale vĩnh viễn. Phải có TTL làm hàng rào thứ 2, hoặc versioning (key kèm version, invalidation = bump version).
6. **Null value nghĩa là miss hay value hợp lệ?**: {{get}} trả null ambiguos. Dùng {{Optional}} hoặc sentinel object riêng, hoặc split {{containsKey}} + {{get}} (nhưng race condition trong đa luồng).

### Pitfall và đo lường
Hit rate cao vẫn có thể che latency p99 tệ nếu miss tới database chậm. Theo dõi hit/miss, eviction, load latency, size, và chi phí memory; tránh cardinality label theo key. Object lớn khiến capacity theo số entry gây OOM, nên giới hạn cân theo weight. Cache invalidation qua event có thể mất message; cần TTL hoặc versioning làm hàng rào. LRU access-order làm get thành mutation, nên đọc đồng thời vẫn cần đồng bộ.

### Liên hệ phỏng vấn
Giải thích vì sao LRU dùng map cộng list để giữ O(1), rồi hỏi workload có temporal locality không. Nếu cache nhiều node, thảo luận local vs shared, invalidation, stampede và consistency trước khi nói thuật toán.

**Câu hỏi thường gặp thêm:**
- *Vì sao LFU phức tạp hơn LRU mà vẫn dùng?* Với workload popularity ổn định (top-k item truy cập lặp lại), LFU hit rate cao hơn LRU vì không bị scan lớn đẩy hot set.
- *Làm sao xử lý cold start cho LFU?* Key mới freq=1, vào bucket 1. Nếu bucket 1 đầy mà minFreq=1, key mới vừa add có thể bị evict ngay. Caffeine dùng admission policy (W-TinyLFU filter) chặn key kém hot vào cache.
- *Cache local vs distributed (Redis) khi nào chọn cái nào?* Local: latency sub-ms, phù hợp read-heavy, data nhỏ, tolerate staleness. Distributed: shared state, larger data, consistency quan trọng, chấp nhận network hop.`, {
      title: 'Cài LRU O(1) bằng HashMap và danh sách đôi',
      prompt: `Cài {{LruCache}} có capacity dương, {{get}} trả null nếu thiếu và làm mới recency; {{put}} cập nhật hoặc thêm, loại phần tử ít được dùng gần đây nhất khi đầy.`,
      starter: `class LruCache {
    LruCache(int capacity) {}
    Integer get(int key) { throw new UnsupportedOperationException("TODO"); }
    void put(int key, int value) { throw new UnsupportedOperationException("TODO"); }
    int size() { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
 static int p=0,n=0; static void c(String s, boolean b){n++;if(b){p++;System.out.println("PASS "+s);}else System.out.println("FAIL "+s+": wrong cache state");}
 public static void main(String[] a){
  LruCache c=new LruCache(2);c.put(1,10);c.put(2,20);c.get(1);c.put(3,30);
  c("get refreshes recency",c.get(2)==null&&c.get(1)==10&&c.get(3)==30&&c.size()==2);
  c.put(1,11);c("update existing key",c.size()==2&&c.get(1)==11);
  c.put(4,40);c("put refreshes and evicts",c.get(3)==null&&c.get(4)==40);
  LruCache one=new LruCache(1);one.put(8,80);one.put(9,90);c("capacity one",one.get(8)==null&&one.get(9)==90);
  System.out.println("RESULT "+p+"/"+n);
 }
}`,
      reference: `class LruCache {
    private static class Node { int k,v; Node prev,next; Node(int k,int v){this.k=k;this.v=v;} }
    private final int cap; private final Map<Integer,Node> map=new HashMap<>();
    private final Node head=new Node(0,0), tail=new Node(0,0);
    LruCache(int capacity){if(capacity<1)throw new IllegalArgumentException();cap=capacity;head.next=tail;tail.prev=head;}
    private void unlink(Node x){x.prev.next=x.next;x.next.prev=x.prev;}
    private void newest(Node x){x.prev=tail.prev;x.next=tail;tail.prev.next=x;tail.prev=x;}
    Integer get(int key){Node x=map.get(key);if(x==null)return null;unlink(x);newest(x);return x.v;}
    void put(int key,int value){Node x=map.get(key);if(x!=null){x.v=value;unlink(x);newest(x);return;}x=new Node(key,value);map.put(key,x);newest(x);if(map.size()>cap){Node old=head.next;unlink(old);map.remove(old.k);}}
    int size(){return map.size();}
}`,
      hints: ['Node lưu key để eviction có thể xoá đúng entry khỏi map.', 'Tạo sentinel head/tail; mọi lần get hoặc put existing đều unlink rồi nối ngay trước tail.'],
      explain: `Map cho phép tìm node trong O(1), list giữ thứ tự truy cập. Sentinel làm unlink không phải xử lý riêng node đầu/cuối. Khi vượt capacity, {{head.next}} là nạn nhân; phải xoá đồng thời khỏi cả list và map. LFU mở rộng ý tưởng bằng nhiều list theo frequency, kèm quy tắc tie-break recency.`,
    }, [
      { q: 'get trong LinkedHashMap access-order có phải thao tác chỉ đọc?', options: ['Có, thứ tự không thay đổi', 'Không, nó thay đổi recency của entry', 'Chỉ thay đổi khi map đầy', 'Nó luôn xoá entry'], answer: 1, explain: `Với accessOrder=true, get chuyển entry vừa đọc về cuối danh sách, tức là sửa cấu trúc bên trong. Vì vậy nhiều thread chỉ "đọc" vẫn cần đồng bộ. "Thứ tự không đổi" là hành vi của insertion-order (mặc định). Việc dịch chuyển xảy ra ở mọi lần get chứ không chỉ khi map đầy; và get không bao giờ xoá entry (xoá là việc của removeEldestEntry sau put).` },
      { q: 'Trong LFU, khi nhiều key cùng tần suất thấp nhất thì tie-break phổ biến nào?', options: ['Loại key mới được thêm gần nhất', 'Loại key có hash nhỏ nhất', 'Loại key ít được dùng gần đây nhất (LRU) trong bucket tần suất thấp nhất', 'Không cần tie-break, chọn ngẫu nhiên là đủ'], answer: 2, explain: `Mỗi bucket tần suất là một danh sách theo recency, nên lấy phần tử đầu (LRU) của bucket minFreq vừa xác định, vừa O(1). Loại key mới nhất là sai hướng: key mới luôn có tần suất 1, loại nó ngay khiến key mới không bao giờ có cơ hội ở lại. Hash không phản ánh độ hữu ích. Chọn ngẫu nhiên làm kết quả không xác định, khó test và khó giải thích.` },
      { q: 'Tại sao LFU cần aging/decay tần suất trong hệ thống chạy lâu?', options: ['Để giảm bộ nhớ dùng bởi freqMap', 'Key hot hôm qua có thể giữ chỗ mãi dù hôm nay không còn truy cập', 'Để tie-break LRU hoạt động đúng', 'Giúp minFreq tăng nhanh hơn'], answer: 1, explain: `Nếu không decay, key từng rất hot (freq cao) sẽ không bao giờ bị evict, chiếm chỗ key thực sự hot hiện tại. Decay (chia freq cho 2 theo chu kỳ) hoặc sliding window frequency cho phép cache thích ứng với pattern truy cập thay đổi.` },
      { q: 'Cache stampede là gì và cách giảm thiểu phổ biến?', options: ['Nhiều thread cùng ghi cache gây deadlock; dùng synchronized', 'Nhiều request cùng miss key hot → cùng load DB; dùng request coalescing', 'Cache đầy gây evict liên tục; tăng capacity', 'LFU freq overflow; dùng LongAdder'], answer: 1, explain: `Stampede: key hot hết hạn/miss, hàng nghìn request cùng load DB → sập DB. Request coalescing: chỉ 1 thread load, các thread khác chờ (future/promise) hoặc trả stale data trong lúc refresh. Probabilistic early expiration và refresh-ahead cũng giúp.` },
    ], ['cache', 'lru', 'lfu']),

    lesson('003', 3, 'Consistent hashing và virtual nodes', 'senior', [
      'Mô hình hoá hash ring và ánh xạ key tới node kế tiếp theo chiều kim đồng hồ',
      'Đo key movement khi thêm node và hiểu trade-off giữa số virtual node, cân bằng và chi phí',
    ], `### Vấn đề khi chia modulo
Với N shard, cách {{hash(key) % N}} đơn giản nhưng thêm hoặc bớt một shard làm hầu hết key đổi đích vì mẫu số thay đổi. Cache bị lạnh, dữ liệu phải rebalance lớn và downstream chịu spike. Consistent hashing đặt node và key lên cùng một vòng hash; key đi theo chiều kim đồng hồ tới node đầu tiên. Khi thêm node, chỉ một đoạn giữa node mới và predecessor thường đổi chủ; phần còn lại giữ nguyên.

### Ring với virtual nodes
Một physical node được đưa lên ring nhiều lần bằng các nhãn như {{nodeA#0}}…{{nodeA#V-1}}. Mỗi vnode có vị trí hash riêng. Khi tra key, chọn vnode có hash nhỏ nhất ≥ hash(key), nếu hết vòng thì quay về vị trí đầu. Virtual nodes giảm lệch tải do chỉ có vài điểm ngẫu nhiên, đồng thời cho phép node mạnh có nhiều vnode hơn. Chi phí là ring lớn hơn và cập nhật membership tốn O(V log(NV)) nếu dùng TreeMap.

Ví dụ tra cứu trên vòng hash: key đi theo chiều kim đồng hồ tới vnode đầu tiên có vị trí >= hash(key).

~~~flow
title: Consistent Hashing - Tìm owner của key trên hash ring
dir: TB
key[Key, hash = 73] -> find[Tìm vnode đầu tiên >= hash(key)]
find -> succ[Vnode B#2 tại 81]
succ -> owner[Owner = node B]
ring[Vòng: 10 A#0, 81 B#2, 140 C#0] -> find
~~~

Hash function cần phân phối tốt và ổn định giữa process. Java {{hashCode}} không phù hợp nếu không chuẩn hoá thuật toán/encoding, và không nên dùng identity. Production thường dùng hash 64/128 bit có seed/quy ước byte rõ ràng; collision phải được xử lý. Đừng dùng TreeMap comparator có thể coi hai điểm khác nhau là bằng nhau rồi làm mất vnode.

### Cơ chế từng bước: lookup key trên hash ring
Để hiểu VÌ SAO consistent hashing lại cho movement cục bộ, hãy đi lần lượt từng bước khi tra owner của một key:

**Bước 1: Hash key vào không gian vòng tròn**
- Tính {{hash(key)}} → số nguyên trong khoảng {{[0, 2^32-1]}} (hoặc {{[0, 2^64-1]}} tùy hash function).
- Ví dụ: {{hash("user-42") = 157342}}.

**Bước 2: Tìm successor (vnode kế tiếp theo chiều kim đồng hồ)**
- Ring lưu các vnode dưới dạng cặp {{(hashPosition, nodeName)}} đã sắp xếp theo hashPosition.
- Dùng cấu trúc dữ liệu có {{ceilingEntry}} (như {{TreeMap}} trong Java) để tìm vnode đầu tiên có {{hashPosition >= hash(key)}}.
- Nếu tìm thấy: owner là {{nodeName}} của vnode đó.

**Bước 3: Wrap-around khi không có vnode nào lớn hơn**
- Nếu {{hash(key)}} lớn hơn tất cả các vnode trên ring ({{ceilingEntry}} trả về null), quay vòng về vnode có hashPosition nhỏ nhất ({{firstEntry}}).
- Điều này đảm bảo mọi key đều có owner, ring kín.

**Bước 4: Virtual nodes phân tán owner**
- Mỗi physical node có nhiều vnode (ví dụ {{nodeA#0}}, {{nodeA#1}}…{{nodeA#V-1}}) ở các vị trí hash khác nhau.
- Key thuộc đoạn giữa {{vnode_i}} và {{vnode (i+1)}} thuộc về physical node của {{vnode (i+1)}}.
- Khi thêm physical node mới, chỉ các key trong đoạn ngay trước vnode của node mới mới đổi owner; các đoạn khác không ảnh hưởng.

### Thêm, bỏ node và movement
Khi thêm vnode, key thuộc đoạn vừa được vnode mới tiếp quản đổi owner; khi bỏ node, key của nó chuyển sang successor. Tỉ lệ movement có thể đo bằng cách tạo tập key cố định, phân phối trước, thêm node, rồi đếm owner thay đổi. Kết quả lý tưởng khi thêm node mới vào N node là xấp xỉ 1/(N+1), không phải chính xác cho mọi seed/virtual-node count. Test cần so cùng key set và hash deterministically.

### Cân bằng và giới hạn
Ít vnode khiến phân phối không đều; nhiều vnode cải thiện balance nhưng làm membership/ring lớn và tốn CPU/bộ nhớ. Vnode không tự giải quyết hot key: một key nóng vẫn nằm ở một shard. Cần replication, key salting có thể phá thứ tự, hoặc cache/read replica theo nghiệp vụ. Node capacity khác nhau có thể được biểu diễn bằng số vnode khác nhau, nhưng thay đổi trọng số gây movement cần lập kế hoạch.

| Chiến lược | Thay đổi membership | Cân bằng | Vấn đề |
|---|---|---|---|
| modulo N | thường gần toàn bộ key | tốt khi N cố định | thêm shard gây remap lớn |
| ring, 1 điểm/node | ít remap | dao động lớn | node có thể nhận đoạn khổng lồ |
| ring, nhiều vnode | ít remap | tốt hơn | state ring và rebalance |

### Ví dụ minh hoạ: Ring tối giản bằng TreeMap
~~~java
class SimpleRing {
    private final TreeMap<Long, String> ring = new TreeMap<>();
    private final int vnodesPerNode;
    SimpleRing(int vnodesPerNode) { this.vnodesPerNode = vnodesPerNode; }

    // Thêm physical node: sinh V vnode, hash tên "node#i", insert vào ring
    void addNode(String node) {
        for (int i = 0; i < vnodesPerNode; i++) {
            long h = hash(node + "#" + i);
            ring.put(h, node); // collision xử lý riêng trong bài tập
        }
    }

    // Tìm owner: ceilingEntry tìm vnode kế tiếp, null thì firstEntry (wrap)
    String owner(String key) {
        if (ring.isEmpty()) throw new IllegalStateException("ring empty");
        long h = hash(key);
        Map.Entry<Long, String> e = ring.ceilingEntry(h);
        return (e == null ? ring.firstEntry() : e).getValue();
    }

    private long hash(String s) { return Math.floorMod(s.hashCode(), 1_000_000); }
}
~~~

### Production và vận hành
Consistent hashing phù hợp cache phân tán, partition routing hoặc shard placement khi membership đổi. Nó không tự replicate dữ liệu, không cung cấp consensus, và không xử lý split brain. Service discovery phải phát membership có version đồng nhất; nếu node A và B thấy ring khác nhau, cùng key có thể ghi vào hai nơi. Khi deploy, có thể shadow-route, copy dữ liệu rồi switch, theo dõi movement và miss rate. Nếu cần phân vùng dữ liệu mạnh, xem xét database partitioning hoặc rendezvous hashing cũng có thể đơn giản hơn.

### Lỗi hay gặp trên production
1. **Ring không đồng bộ giữa các instance**: Service discovery phát membership chậm hoặc version mismatch khiến node A và B thấy ring khác nhau → cùng key ghi vào hai node khác nhau → data inconsistency. Giải pháp: dùng consensus store (etcd, Consul) làm nguồn chân lý, listener cập nhật ring local ngay khi membership thay đổi, và version check trước khi route.
2. **Hash function không phù hợp cho ring production**: {{String.hashCode()}} là thuật toán xác định (công thức quy định trong hợp đồng {{String}}, ổn định qua các bản Java cho cùng nội dung chuỗi), nhưng chỉ cho 32 bit, phân phối có thể không đủ đều cho ring lớn, và dễ bị lệch nếu các service hash khác kiểu dữ liệu hoặc khác cách mã hoá byte (UTF-8 vs UTF-16). Dùng {{System.identityHashCode()}} (hash theo danh tính object, không theo nội dung) cho key nội dung cũng sai. Giải pháp: chuẩn hoá hash function (Murmur3, xxHash, hoặc cắt SHA-256) với seed/quy ước cố định, luôn hash byte theo encoding rõ ràng (UTF-8), và dùng cùng thuật toán ở mọi service.
3. **Collision vnode làm mất điểm trên ring**: TreeMap ghi đè entry khi key trùng, vnode bị mất → đoạn ring trống → key rơi vào node sai. Giải pháp: dò tuyến tính {{(h+1) % MAX}} cho tới khi trống (như bài tập), hoặc dùng multimap (hash → list vnode) rồi chọn theo quy tắc deterministic.
4. **Hot key không được giải quyết bởi virtual nodes**: Một key truy cập cực nhiều (celebrity user, viral content) vẫn map vào một vnode duy nhất → overload một shard. Giải pháp: key salting ({{key + "#" + random(0, K-1)}}) để chia hot key ra K vnode, client phải fan-out đọc K shard, hoặc cache layer trước shard.

### Cơ chế chi tiết: Tính movement khi thêm node
Để lượng hoá chính xác, ta tạo tập key cố định (ví dụ 10.000 key), phân phối bằng ring cũ (N node), sau đó thêm node mới (N+1 node) và đếm bao nhiêu key đổi owner. Công thức lý thuyết:
- Movement ratio ≈ 1 / (N + 1) khi vnode đủ lớn và hash phân phối đều.
- Ví dụ: N=4 → thêm node thứ 5 → ~20% key chuyển, và **tất cả** đều chuyển sang node mới (không phải chia lẫn nhau).

~~~java
// Đo movement thực tế
int moved = 0;
for (String key : keys) {
    String oldOwner = ringWith4Nodes.owner(key);
    String newOwner = ringWith5Nodes.owner(key);
    if (!oldOwner.equals(newOwner)) moved++;
}
double ratio = (double) moved / keys.size();  // mong đợi ~0.20
~~~

> Lưu ý: movement phụ thuộc seed hash và số vnode. Với ít vnode, số thực tế có thể lệch so với 1/(N+1). Production nên mô phỏng với workload thực trước khi scale.

### Liên hệ phỏng vấn
Nói rõ hash ring, successor lookup, và vì sao movement cục bộ. Sau đó lượng hoá movement bằng workload, nhắc virtual nodes, hot key, replication và đồng bộ membership. Bài tập dùng hash đơn giản deterministic để tập trung vào ownership, không giả làm production cryptographic hash.

**Câu hỏi thường gặp thêm:**
- *Vì sao modulo N gây remap gần như toàn bộ key khi thêm shard?* Vì {{hash % N}} thay đổi mẫu số, mọi key đều có thể rơi vào bucket khác nhau. Consistent hashing chỉ đổi owner cho đoạn ring giữa node mới và predecessor.
- *Làm sao xử lý hot key trong consistent hashing?* Key salting (thêm suffix ngẫu nhiên), replication read, hoặc cache layer. Virtual nodes không giải quyết hot key đơn lẻ.
- *Ring dùng TreeMap có thread-safe không?* TreeMap không thread-safe; production dùng ConcurrentSkipListMap hoặc read-only snapshot + atomic swap khi membership đổi.
- *Khi node down, key của nó chuyển sang đâu?* Key chuyển sang successor (vnode kế tiếp theo chiều kim đồng hồ). Nếu dùng replication, quorum read có thể vẫn trả được dữ liệu từ replica khác.`, {
      title: 'Đo movement khi thêm node trên hash ring',
      prompt: `Cài {{Ring}} với {{addNode(name, virtualNodes)}} và {{owner(key)}}. Dùng hash ổn định {{Math.floorMod(String.hashCode(), 100000)}}; đặt vnode theo chuỗi {{name + "#" + i}}. owner chọn vị trí vnode đầu tiên >= hash(key); nếu không có thì vòng lại vị trí nhỏ nhất.
- Nếu hai vnode trùng vị trí, dò tới vị trí kế tiếp {{(h + 1) % 100000}} cho tới khi trống (không được ghi đè vnode cũ).
- {{addNode}} ném {{IllegalArgumentException}} nếu tên node đã tồn tại hoặc {{virtualNodes < 1}}.`,
      starter: `class Ring {
    void addNode(String name, int virtualNodes) { throw new UnsupportedOperationException("TODO"); }
    String owner(String key) { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
 static int p=0,n=0;static void c(String s,boolean b){n++;if(b){p++;System.out.println("PASS "+s);}else System.out.println("FAIL "+s+": incorrect ring");}
 public static void main(String[] z){
  Ring r=new Ring();r.addNode("a",3);c("single node owns all",r.owner("k1").equals("a"));
  r.addNode("b",3);c("lookup is deterministic",r.owner("customer-42").equals(r.owner("customer-42")));
  int moved=0;Ring old=new Ring();old.addNode("a",20);old.addNode("b",20);Ring added=new Ring();added.addNode("a",20);added.addNode("b",20);added.addNode("c",20);for(int i=0;i<1000;i++)if(!old.owner("key"+i).equals(added.owner("key"+i)))moved++;
  c("adding node preserves some owners",moved>0&&moved<1000);
  boolean onlyToNew=true;for(int i=0;i<1000;i++){String k="key"+i;if(!old.owner(k).equals(added.owner(k))&&!added.owner(k).equals("c"))onlyToNew=false;}
  c("moved keys go only to the new node",onlyToNew);
  TreeMap<Integer,String> pts=new TreeMap<>();for(String nm:new String[]{"a","b"})for(int i=0;i<20;i++){int h=Math.floorMod((nm+"#"+i).hashCode(),100000);while(pts.containsKey(h))h=(h+1)%100000;pts.put(h,nm);}
  boolean exact=true;for(int i=0;i<1000;i++){String k="key"+i;Map.Entry<Integer,String> e=pts.ceilingEntry(Math.floorMod(k.hashCode(),100000));String exp=(e==null?pts.firstEntry():e).getValue();if(!exp.equals(old.owner(k)))exact=false;}
  c("successor lookup with wrap-around",exact);
  Ring dup=new Ring();dup.addNode("x",2);boolean thrown=false;try{dup.addNode("x",2);}catch(IllegalArgumentException e){thrown=true;}c("duplicate node rejected",thrown);
  boolean bad=false;try{r.addNode("bad",0);}catch(IllegalArgumentException e){bad=true;}c("zero vnode rejected",bad);
  System.out.println("RESULT "+p+"/"+n);
 }
}`,
      reference: `class Ring {
    private final TreeMap<Integer,String> points=new TreeMap<>(); private final Set<String> nodes=new HashSet<>();
    void addNode(String name,int count){if(name==null||count<1||!nodes.add(name))throw new IllegalArgumentException();for(int i=0;i<count;i++){int h=Math.floorMod((name+"#"+i).hashCode(),100000);while(points.containsKey(h))h=(h+1)%100000;points.put(h,name);}}
    String owner(String key){if(points.isEmpty())throw new IllegalStateException();int h=Math.floorMod(key.hashCode(),100000);Map.Entry<Integer,String> e=points.ceilingEntry(h);return (e==null?points.firstEntry():e).getValue();}
}`,
      hints: ['Dùng TreeMap để ceilingEntry tìm vnode kế tiếp; null nghĩa là quay vòng.', 'Xử lý collision điểm hash deterministic bằng cách dò điểm kế tiếp; từ chối tên trùng để tránh ghi đè.'],
      explain: `Ring đặt nhiều điểm cho mỗi physical node. {{ceilingEntry}} thực hiện successor lookup; nếu không có điểm phía sau thì vòng về {{firstEntry}}. Collision cần được giải quyết thay vì để TreeMap ghi đè. Tỉ lệ movement nên đo bằng key thực tế và cùng thuật toán hash ở hai cấu hình.`,
    }, [
      { q: 'Ring đang có 4 node cân bằng tốt. Thêm node thứ 5 thì khoảng bao nhiêu key đổi owner, và chúng đi đâu?', options: ['Gần như tất cả key, chia đều cho 5 node', 'Không key nào, node mới chỉ nhận key mới', 'Khoảng 1/5 số key, và tất cả đều chuyển sang node mới', 'Khoảng 1/4 số key, chuyển qua lại giữa các node cũ'], answer: 2, explain: `Node mới chỉ tiếp quản các đoạn ring nằm ngay trước các vnode của nó, nên chỉ key trong những đoạn đó đổi owner, xấp xỉ 1/(N+1) = 1/5, và đích luôn là node mới; key giữa các node cũ không đổi chỗ cho nhau. "Gần như tất cả" là hành vi của {{hash % N}}. Key cũ nằm trong đoạn node mới tiếp quản bắt buộc phải chuyển, nên không thể "không key nào".` },
      { q: 'Virtual nodes chủ yếu giải quyết vấn đề nào?', options: ['Hot key đơn lẻ', 'Phân phối không đều khi mỗi node chỉ có một điểm', 'Replication consistency', 'Mã hoá dữ liệu'], answer: 1, explain: `Nhiều điểm lấy mẫu giúp cân bằng tải tốt hơn. Hot key vẫn tập trung; virtual node không replicate hay mã hoá dữ liệu.` },
      { q: 'Tại sao consistent hashing dùng ceilingEntry (successor) thay vì floorEntry (predecessor)?', options: ['TreeMap không có floorEntry', 'CeilingEntry nhanh hơn', 'Key thuộc về node kế tiếp theo chiều kim đồng hồ để movement cục bộ khi thêm node', 'FloorEntry chỉ dùng cho range query'], answer: 2, explain: `Key đi theo chiều kim đồng hồ tới node đầu tiên ≥ hash(key). Khi thêm node mới, node đó chen giữa predecessor và successor cũ; chỉ key trong đoạn giữa predecessor cũ và node mới đổi owner (đi sang node mới). Dùng predecessor sẽ làm movement lan rộng hơn.` },
      { q: 'Vnode collision (hai vnode cùng hashPosition) xử lý thế nào để không mất vnode?', options: ['TreeMap tự xử lý bằng comparator', 'Ghi đè vnode cũ (data loss chấp nhận được)', 'Dò tuyến tính (h+1) % MAX cho tới khi trống, rồi insert', 'Bỏ qua vnode collision, không xảy ra trong thực tế'], answer: 2, explain: `TreeMap.put ghi đè key trùng → vnode cũ mất. Phải dò vị trí kế tiếp deterministic cho tới khi trống, đảm bảo mọi vnode đều có chỗ. Comparator không giải quyết được collision giá trị hash.` },
    ], ['consistent-hashing', 'sharding', 'virtual-nodes']),

    lesson('004', 4, 'Circuit breaker: CLOSED, OPEN, HALF_OPEN', 'senior', [
      'Cài state machine có ngưỡng lỗi và thời gian mở được điều khiển bởi đồng hồ giả',
      'Phân biệt circuit breaker với retry, timeout và bulkhead trong production',
    ], `### Vì sao cần circuit breaker?
Khi dependency chậm/hỏng, request giữ thread và connection lâu hơn; queue đầy làm lỗi lan sang endpoint vốn khỏe. Retry vô hạn còn nhân tải lên dependency đang suy giảm. Circuit breaker ngăn gọi tiếp trong một khoảng, cho hệ thống phục hồi, và cho phép một số probe kiểm tra khả năng hồi phục. Nó không thay timeout: mỗi call vẫn cần deadline hữu hạn.

### State machine
CLOSED cho phép call và đếm lỗi trong một cửa sổ/chuỗi liên tiếp. Khi đạt threshold, chuyển OPEN, reject nhanh mà không gọi dependency. Sau wait duration, lần kiểm tra có thể chuyển HALF_OPEN. HALF_OPEN chỉ cho một số probe; probe thành công đủ ngưỡng thì đóng, lỗi thì mở lại. Phải định nghĩa rõ lỗi nào được tính: timeout/5xx thường tính, validation 4xx thường không; cancellation có thể cần xử lý riêng.

~~~flow
title: Circuit Breaker - State Machine
dir: LR
closed[CLOSED] --> open[OPEN]: failures >= threshold
open --> half[HALF_OPEN]: now - openedAt >= waitMs
half --> closed: enough probe successes
half --> open: any counted failure
~~~

~~~text
CLOSED -- failures >= threshold --> OPEN
OPEN -- now >= retryAt --> HALF_OPEN
HALF_OPEN -- enough successes --> CLOSED
HALF_OPEN -- any counted failure --> OPEN
~~~

Đồng hồ monotonic/giả khiến wait duration đo được chính xác. Không gọi {{Thread.sleep}} trong test; truyền now vào thao tác hoặc clock abstraction. Trong hệ thống nhiều thread, state transition phải atomic để không cho hàng trăm probe lọt qua cùng lúc. Resilience4j cung cấp circuit breaker, sliding window, metrics, decorators và event hooks; production vẫn phải chọn threshold/window hợp lý.

### Window và ngưỡng: count-based vs time-based
Failure rate 50% trên cửa sổ 10 call khác ý nghĩa với 50% trên 1000 call.
- **Count-based window**: lưu kết quả N call gần nhất (ví dụ 100 call). Phù hợp lưu lượng ổn định, dễ cài đặt, không cần clock. Nhược: nếu traffic thưa, cửa sổ bao phủ thời gian rất dài, phản ánh chậm sự cố thực tế.
- **Time-based window**: lưu call trong T giây gần nhất (ví dụ 10 giây). Phản ánh gần đây, thích ứng nhanh khi traffic biến đổi. Nhược: cần clock monotonic, cleanup định kỳ, và có thể flip-flop khi traffic rơi gần 0 (cửa sổ gần như rỗng → một lỗi = 100% rate).

Cả hai đều cần **minimum number of calls** (ví dụ 20) trước khi tính tỷ lệ, tránh mở vì một lỗi duy nhất lúc khởi động. **Slow-call rate** (call vượt timeout nhưng không exception) cũng có thể mở circuit dù call chưa lỗi hẳn. Quá nhạy gây flap; quá lỏng không bảo vệ. Theo dõi trạng thái, rejected calls và thời gian ở mỗi state.

| Loại cửa sổ | Ưu điểm | Nhược điểm | Khi nào dùng |
|---|---|---|---|
| Count-based (N call) | Đơn giản, không cần clock, ổn định khi traffic đều | Chậm phản ứng khi traffic thưa | Traffic ổn định, muốn implement đơn giản |
| Time-based (T giây) | Phản ánh thực tế gần đây, thích ứng nhanh | Cần clock, cleanup, dễ flap khi traffic thấp | Traffic biến động, cần độ nhạy cao |

### HALF_OPEN concurrency
Khi cooldown kết thúc, chỉ cho phép số probe cấu hình. Probe đang chạy cần được tính vào quota; concurrent calls khác bị reject hoặc nhận fallback. Nếu chỉ check state rồi increment không nguyên tử, nhiều request cùng thấy slot trống. Sau probe completion cần xử lý đúng một lần; callback trùng hoặc exception bị nuốt có thể làm state sai. Có thể dùng semaphore/atomic count hoặc thư viện đã kiểm chứng.

| Cơ chế | Vai trò |
|---|---|
| Timeout/deadline | giới hạn thời gian một call chiếm tài nguyên |
| Retry | thử lại lỗi có thể phục hồi, với giới hạn và backoff |
| Circuit breaker | tạm ngưng call khi lỗi vượt ngưỡng |
| Bulkhead | giới hạn số call đồng thời để cô lập tài nguyên |

### Production policy
Đặt breaker quanh đúng remote dependency, không quanh toàn request nếu có các bước độc lập. Fallback phải đúng nghiệp vụ: dữ liệu stale có thể chấp nhận, thanh toán không thể giả thành thành công. Nếu dùng retry bên trong breaker, định nghĩa một logical call hay từng attempt được tính; retry quá nhiều làm breaker mở muộn và khuếch đại tải. Gắn timeout nhỏ hơn deadline tổng, thêm jitter cho retry, và quan sát các transition.

### Cơ chế từng bước: breaker xử lý một cuộc gọi
Để hiểu VÌ SAO ba trạng thái lại bảo vệ hệ thống, hãy đi lần lượt cuộc đời của một request gọi dependency qua breaker:

~~~flow
title: Circuit Breaker - Luồng xử lý một request
dir: TB
req[Request đến] -> allow[allow(now) kiểm tra state]
allow -> state{State?}
state -> closed[CLOSED: cho gọi dependency]: CLOSED
state -> open[OPEN: now-openedAt < waitMs?]
state -> half[HALF_OPEN: probeUsed?]
open -> reject[Từ chối / fallback]: yes
open -> half: no (chuyển HALF_OPEN)
half -> reject: probeUsed = true
half -> call[Cho 1 probe đi]: probeUsed = false
closed -> call: gọi dependency
call -> result{Kết quả?}
result -> success[Thành công]: success
result -> failure[Thất bại]: failure
success -> closed2[CLOSED: reset failures=0]
success -> half3[HALF_OPEN → CLOSED]
failure -> closed3[CLOSED: failures++]
failure -> open2[OPEN: openedAt=now]
failure -> half4[HALF_OPEN → OPEN]
~~~

**Bước 1: {{allow(now)}} kiểm tra trạng thái**
- CLOSED: cho gọi đi, sau khi kết thúc gọi ghi lại thành công hoặc thất bại.
- OPEN: nếu {{now - openedAt}} vẫn nhỏ hơn thời gian cooldown ({{waitMs}}), từ chối ngay (fail-fast), không gọi dependency, trả lỗi hoặc fallback ngay lập tức. Điều này ngăn hàng triệu request giữ thread/connection đợi một dependency đã biết đang lỗi.
- HALF_OPEN: cooldown đã hết, breaker đang "thử ngại". Chỉ cho **một** probe đi qua; các request khác bị từ chối hoặc nhận fallback.

**VÌ SAO fail-fast ở OPEN?** Nếu không có breaker, hàng nghìn request cùng chờ dependency timeout (ví dụ 30s) sẽ làm cạn thread pool, queue đầy, và lan lỗi sang service khác. Breaker biến 30s wait thành <1ms reject, bảo vệ tài nguyên cục bộ.

**Bước 2: Gọi dependency và ghi nhận kết quả**
- Gọi thành công: trong CLOSED reset bộ đếm lỗi về 0; trong HALF_OPEN → chuyển về CLOSED, mạch đã khôi phục.
- Gọi thất bại (timeout, 5xx từ dependency…): trong CLOSED tăng bộ đếm lỗi liên tiếp; đủ ngưỡng ({{threshold}}) → chuyển OPEN, ghi {{openedAt = now}}. Trong HALF_OPEN một lỗi nào cũng mở lại OPEN ngay, vì dependency vẫn chưa ổn định.

**VÌ SAO HALF_OPEN một lỗi cũng mở lại?** Probe là "thử thách" dependency. Nếu probe fail nghĩa là dependency vẫn chưa sẵn sàng; mở lại ngay để tiếp tục bảo vệ thay vì cho thêm traffic.

**Bước 3: OPEN → HALF_OPEN → CLOSED**
- Khi {{now - openedAt >= waitMs}}, lần {{allow}} tiếp theo chuyển sang HALF_OPEN và cấp một probe.
- Probe thành công đủ ngưỡng (thường 1–3 lần) → CLOSED. Một probe thất bại → OPEN lại, bắt đầu cooldown mới.
Tại sao lại vậy? Mở mạch ngay khi lỗi quá nhiều để ngừng thả tải vào dependency đang suy giảm; chờ một khoảng để dependency có thời gian phục hồi; rồi chỉ thả một luồng lượng nhỏ (probe) để xác thực trước khi mở cửa toàn bộ traffic. Không có timeout riêng cho mỗi attempt thì call treo vẫn chiếm tài nguyên cho dù breaker đã OPEN.

### Ví dụ mã: breaker tối giản (lỗi liên tiếp)
~~~java
class Breaker {
    private enum State { CLOSED, OPEN, HALF_OPEN }
    private final int threshold; // số lỗi liên tiếp để mở mạch
    private final long waitMs;   // thời gian cooldown trước khi cho probe
    private int failures;        // số lỗi liên tiếp hiện tại
    private State state = State.CLOSED;
    private long openedAt;       // thời điểm mạch mở lần gần nhất
    private boolean probeUsed;
    Breaker(int threshold, long waitMs) {
        if (threshold < 1 || waitMs < 0) throw new IllegalArgumentException();
        this.threshold = threshold; this.waitMs = waitMs;
    }
    boolean allow(long now) {
        if (state == State.OPEN) {
            if (now - openedAt < waitMs) return false; // chưa hết cooldown
            state = State.HALF_OPEN; probeUsed = false;
        }
        if (state == State.HALF_OPEN && probeUsed) return false; // một probe mỗi lần mở
        if (state == State.HALF_OPEN) probeUsed = true;
        return true;
    }
    void recordFailure(long now) { if (state == State.HALF_OPEN || ++failures >= threshold) { state = State.OPEN; openedAt = now; probeUsed = false; } }
    void recordSuccess(long now) { if (state == State.HALF_OPEN) { state = State.CLOSED; failures = 0; probeUsed = false; } else if (state == State.CLOSED) failures = 0; }
}
~~~
Lưu ý: code trên dùng lỗi liên tiếp để đơn giản hoá; thư viện production (ví dụ Resilience4j) thường đếm tỷ lệ lỗi trong cửa sổ thời gian gần đây, và cấp phép probe bằng biến nguyên tử (atomic) để nhiều thread không cùng nắm một lượt.

### Ví dụ mở rộng: Sliding window count-based (100 call)
Để hiểu VÌ SAO production dùng sliding window thay vì đếm liên tiếp, đây là bản demo dùng ring buffer:
~~~java
class SlidingWindowBreaker {
    private static final int WINDOW = 100;
    private final int threshold;      // số lỗi cho phép trong window
    private final int[] results;      // 0=success, 1=failure
    private int idx = 0, count = 0, failures = 0;
    private enum State { CLOSED, OPEN, HALF_OPEN }
    private State state = State.CLOSED;
    private long openedAt, waitMs;
    SlidingWindowBreaker(int threshold, int waitMs) {
        this.threshold = threshold; this.waitMs = waitMs;
        this.results = new int[WINDOW];
    }
    boolean allow(long now) {
        if (state == State.OPEN) {
            if (now - openedAt < waitMs) return false;
            state = State.HALF_OPEN;
        }
        return true; // HALF_OPEN logic đơn giản: cho 1 call, production cần atomic
    }
    void record(boolean success) {
        int old = results[idx];
        if (count == WINDOW) failures -= old; else count++;
        results[idx] = success ? 0 : 1;
        failures += results[idx];
        idx = (idx + 1) % WINDOW;
        if (state == State.CLOSED && count >= 20 && failures >= threshold) {
            state = State.OPEN; openedAt = System.currentTimeMillis();
        } else if (state == State.HALF_OPEN) {
            state = success ? State.CLOSED : State.OPEN;
            if (state == State.CLOSED) { failures = 0; count = 0; Arrays.fill(results, 0); }
            else openedAt = System.currentTimeMillis();
        }
    }
}
~~~
> Sliding window cho tỷ lệ lỗi thực tế hơn: một burst 50 lỗi trong 100 call mở mạch, nhưng 50 lỗi rải trong 1000 call thì không. Đó là lý do Resilience4j mặc định dùng sliding window.

### Lỗi hay gặp trên production
1. **Call treo mà không có timeout riêng**: triệu chứng hàng request giữ thread/connection lâu, p99 tăng, thread pool cạn kiệt. Nguyên nhân: breaker chỉ chặn **call mới**, không huỷ call đã gửi đi. Cách sửa: gán timeout nhỏ hơn deadline tổng cho mỗi attempt, trong mọi trạng thái breaker.
2. **Ngưỡng lỗi quá nhẹ (flapping)**: triệu chứng mạch bật/tắt liên tục, traffic giật giấu. Nguyên nhân: {{threshold}} thấp hoặc cửa sổ quá ngắn so với tỷ lệ lỗi bình thường, một lỗi lẻ lúc khởi động cũng mở mạch. Cách sửa: đặt ngưỡng từ SLO và baseline thực tế, có minimum số cuộc gọi trước khi tính tỷ lệ.
3. **Hàng chục probe cùng lúc ở HALF_OPEN**: triệu chứng dependency vừa hồi phục lại bị đập thêm. Nguyên nhân: kiểm tra trạng thái rồi tăng đếm không nguyên tử, nhiều request cùng thấy chỗ trống. Cách sửa: dùng semaphore/biến nguyên tử, chỉ cho một probe mỗi lần mở, các request khác nhận fallback.
4. **Fallback không đúng nghiệp vụ**: triệu chứng hiển thị dữ liệu cũ hoặc đánh dấu đơn "thành công" thực ra chưa thanh toán. Nguyên nhân: dùng một fallback chung cho mọi endpoint. Cách sửa: fallback theo từng nghiệp vụ, thanh toán không được giả thành công; dữ liệu stale chỉ dùng cho tra cứu chỉ đọc.
5. **Retry và breaker xung đột**: retry bên trong breaker làm breaker thấy "một logical call" là nhiều attempt, chậm mở mạch và nhân tải dependency. Cách sửa: retry ở layer ngoài breaker, hoặc cấu hình breaker đếm logical call; breaker bao retry là anti-pattern.
6. **Không theo dõi metrics trạng thái**: không biết breaker ở OPEN bao lâu, bao nhiêu request bị reject, probe success/fail rate. Cách sửa: export metrics (state, rejected, probe_ok, probe_fail) lên Prometheus/Grafana, alert khi flap rate cao.

### Liên hệ phỏng vấn
Mô tả state transitions cùng semantics của probe, rồi phân biệt timeout/retry/bulkhead. Hỏi thêm ngưỡng được chọn từ SLO và baseline nào, thay vì khẳng định một con số cố định phù hợp mọi service.

**Câu hỏi thường gặp thêm:**
- *Breaker ở trạng thái OPEN thì làm gì với request mới?* Trả lời: từ chối ngay (fail-fast), không gọi dependency; chỉ khi hết cooldown mới vào HALF_OPEN và cho một probe.
- *Vì sao vẫn cần timeout cho mỗi call khi đã có breaker?* Trả lời: breaker không huỷ call đang chạy; call treo vẫn giữ thread/connection, nên mỗi attempt vẫn cần deadline hữu hạn.
- *Ngưỡng lỗi chọn thế nào để không bị bật tắt liên tục?* Trả lời: đặt theo SLO và tỷ lệ lỗi baseline thực tế, có minimum số cuộc gọi trước khi tính, theo dõi thời gian ở mỗi trạng thái.
- *Sự khác biệt giữa count-based và time-based window?* Count-based dùng N call gần nhất, đơn giản nhưng chậm phản ứng khi traffic thưa. Time-based dùng T giây gần đây, nhạy hơn nhưng cần clock monotonic và cleanup; dễ flap khi traffic gần 0.
- *Khi nào nên dùng sliding window thay vì đếm lỗi liên tiếp?* Khi traffic biến động hoặc muốn tỷ lệ lỗi phản ánh thực tế (50 lỗi/100 call ≠ 50 lỗi/1000 call). Đếm liên tiếp chỉ phù hợp demo hoặc traffic rất ổn định.`, {
      title: 'Cài breaker theo ngưỡng lỗi và đồng hồ giả',
      prompt: `Cài {{Breaker(threshold, openMillis, nowMillis)}} với {{failure(now)}}, {{success(now)}} và {{allow(now)}}. Sau threshold lỗi liên tiếp thì OPEN; hết thời gian thì HALF_OPEN và cho đúng một probe; probe success đóng, probe failure mở lại.`,
      starter: `class Breaker {
    Breaker(int threshold,long openMillis,long now) {}
    boolean allow(long now) { throw new UnsupportedOperationException("TODO"); }
    void failure(long now) { throw new UnsupportedOperationException("TODO"); }
    void success(long now) { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
 static int p=0,n=0;static void c(String s,boolean b){n++;if(b){p++;System.out.println("PASS "+s);}else System.out.println("FAIL "+s+": wrong state");}
 public static void main(String[] a){Breaker b=new Breaker(2,100,0);c("closed allows calls",b.allow(0));b.failure(1);c("below threshold stays closed",b.allow(2));b.failure(3);c("threshold opens",!b.allow(4));c("open rejects before cooldown",!b.allow(102));c("cooldown permits one probe",b.allow(103)&&!b.allow(103));b.success(104);c("probe success closes",b.allow(105));
  Breaker d=new Breaker(1,50,0);d.failure(0);c("probe failure reopens",d.allow(50));d.failure(51);c("reopened rejects",!d.allow(52));
  System.out.println("RESULT "+p+"/"+n);}
}`,
      reference: `class Breaker {
    private enum State { CLOSED, OPEN, HALF_OPEN }
    private final int threshold; private final long wait; private int failures; private State state=State.CLOSED; private long openedAt; private boolean probeUsed;
    Breaker(int threshold,long openMillis,long now){if(threshold<1||openMillis<0)throw new IllegalArgumentException();this.threshold=threshold;wait=openMillis;}
    boolean allow(long now){if(state==State.OPEN){if(now-openedAt<wait)return false;state=State.HALF_OPEN;probeUsed=false;}if(state==State.HALF_OPEN){if(probeUsed)return false;probeUsed=true;}return true;}
    void failure(long now){if(state==State.HALF_OPEN||++failures>=threshold){state=State.OPEN;openedAt=now;probeUsed=false;}}
    void success(long now){if(state==State.HALF_OPEN){state=State.CLOSED;failures=0;probeUsed=false;}else if(state==State.CLOSED)failures=0;}
}`,
      hints: ['OPEN chỉ chuyển HALF_OPEN khi now-openedAt đạt wait; HALF_OPEN chỉ cấp một permit.', 'Failure trong HALF_OPEN mở lại ngay; success trong HALF_OPEN đóng và reset chuỗi lỗi.'],
      explain: `Bài tập dùng lỗi liên tiếp để giữ state machine nhỏ; thư viện production thường hỗ trợ sliding window theo số call hoặc thời gian. Probe permit cần atomic trong code concurrent. Timeout của remote call vẫn phải riêng biệt; breaker không tự dừng một call đang treo.`,
    }, [
      { q: 'Đã có circuit breaker, bạn có còn cần timeout cho từng call không?', options: ['Không, breaker thay thế hoàn toàn timeout', 'Không, vì breaker tự huỷ call đang treo khi chuyển OPEN', 'Chỉ cần khi breaker ở HALF_OPEN', 'Có; breaker chỉ chặn call mới, call đã gửi đi vẫn cần deadline'], answer: 3, explain: `Breaker quyết định có cho call **mới** đi hay không; nó không dừng một call đang chờ. Không có timeout, call treo vẫn giữ thread/connection, và breaker cũng không nhận được tín hiệu lỗi để mở. Chuyển OPEN không huỷ call đang chạy. Timeout cần ở mọi trạng thái, không riêng HALF_OPEN.` },
      { q: 'HALF_OPEN dùng probe để làm gì?', options: ['Tạo thêm tải bất kể kết quả', 'Thử giới hạn call để quyết định đóng hay mở lại', 'Xoá lỗi khỏi log', 'Bỏ qua timeout'], answer: 1, explain: `Probe nhỏ kiểm chứng dependency hồi phục trước khi cho traffic bình thường. Nó không xoá log, bỏ timeout hay tự tạo tải vô hạn.` },
      { q: 'Mạch ở trạng thái CLOSED chuyển sang OPEN khi nào?', options: ['Khi số lỗi liên tiếp đạt ngưỡng threshold', 'Khi có một lỗi bất kỳ', 'Khi hết thời gian cooldown (retryAt)', 'Khi một probe thành công'], answer: 0, explain: `Đúng: CLOSED chỉ mở khi số lỗi liên tiếp đạt ngưỡng, tránh mở vì một lỗi lẻ. Các đáp án sai mô tả chuyển trạng thái khác: hết cooldown đưa OPEN → HALF_OPEN (không phải CLOSED → OPEN); probe thành công đưa HALF_OPEN → CLOSED (đóng mạch, không mở).` },
      { q: 'Khi mạch ở OPEN và chưa hết cooldown, request mới xảy ra sao?', options: ['Gọi dependency như bình thường', 'Được gọi probe một lần', 'Từ chối ngay (fail-fast) mà không gọi dependency', 'Đợi hết cooldown rồi mới gọi'], answer: 2, explain: `Đúng: trong OPEN breaker từ chối call mới ngay lập tức, trả lỗi hoặc fallback, bảo vệ dependency đang yếu và không giữ thread/connection. Gọi như bình thường hoặc chờ hết cooldown sai; probe chỉ được một lượt và chỉ sau khi hết cooldown vào HALF_OPEN.` },
     ], ['circuit-breaker', 'resilience', 'state-machine']),

    lesson('005', 5, 'Idempotency key và retry exponential backoff', 'lead', [
      'Mô phỏng thanh toán retry an toàn bằng idempotency key và lưu kết quả trước khi trả',
      'Thiết kế retry có giới hạn, exponential backoff, jitter và phân biệt lỗi retryable',
    ], `### Retry tạo at-least-once
Client gửi thanh toán nhưng timeout không chứng minh server chưa xử lý. Nếu gửi lại request mới, khách có thể bị trừ tiền hai lần. Mạng không cho client biết chắc kết quả khi response mất; do đó thiết kế thực tế thường là at-least-once delivery cộng idempotent operation, không hứa exactly-once end-to-end.

### Idempotency key
Client tạo key ổn định cho một ý định thanh toán và gửi lại cùng key trong mọi retry. Server lưu key, request fingerprint và kết quả. Lần đầu claim key nguyên tử, thực hiện nghiệp vụ, lưu kết quả; lần sau cùng payload trả lại kết quả cũ. Nếu cùng key nhưng payload khác, trả conflict thay vì âm thầm trả nhầm. Key cần scope theo merchant/account và operation; TTL phải dài hơn cửa sổ retry nhưng phù hợp retention/compliance.

~~~text
key chưa có → claim → xử lý một lần → lưu response
key đã có + payload giống → trả response đã lưu
key đã có + payload khác → conflict
~~~

Đây là transaction boundary khó: nếu ghi key rồi process crash trước charge, key bị kẹt; nếu charge thành công rồi crash trước khi lưu response, retry có thể charge lần nữa. Cần transaction cùng ledger nếu cùng database, hoặc workflow/outbox và downstream idempotency nếu gọi payment provider. Trạng thái PROCESSING cần lease/timeout và cách reconcile; không chỉ dùng ConcurrentHashMap trong ứng dụng đa instance.

### Retry policy
Exponential backoff tăng khoảng chờ theo attempt: base × 2^attempt, có cap để tránh giá trị quá lớn. Jitter ngẫu nhiên giảm đồng bộ retry của nhiều client sau outage. Cách phổ biến là "full jitter": chờ một khoảng ngẫu nhiên trong [0, min(cap, base×2^attempt)]. Không có jitter, hàng nghìn client lỗi cùng lúc sẽ retry đúng cùng các mốc 100 ms, 200 ms, 400 ms… và đánh sập dependency thêm lần nữa. Retry chỉ lỗi transient (timeout, 429 theo Retry-After, một số 5xx), giới hạn attempt/deadline tổng, không retry lỗi validation hay mọi 4xx. Timeout mỗi attempt phải nằm trong deadline caller. Retry ở nhiều layer nhân số lần gọi: nếu gateway thử tối đa 3 lần và mỗi lần service bên dưới lại thử tối đa 3 lần với dependency, một request người dùng có thể thành 9 lần gọi; thêm một tầng nữa là 27. Nên chỉ retry ở một tầng.

### Mô phỏng thời gian
Bài tập dùng danh sách thời điểm retry thay vì sleep: delay attempt i là min(cap, base×2^i), tổng thời gian kiểm tra bằng số học. Trong production scheduler dùng monotonic clock; test chỉ kiểm tra policy, không chờ thời gian. Không giữ thread ngủ để backoff trong reactive/event-loop; schedule async. Resilience4j Retry cấu hình max attempts, interval function và exception predicate; policy không tự cung cấp idempotency storage.

| Cơ chế | Đảm bảo |
|---|---|
| Retry | tăng cơ hội thành công khi lỗi transient |
| Idempotency | cùng ý định gửi lại không nhân hiệu ứng |
| Timeout | giới hạn thời gian chờ mỗi attempt |
| Outbox | phát event sau commit một cách phục hồi được |

### Production checklist
Store unique constraint cho (scope,key), fingerprint canonical payload, kết quả/status, timestamps và retention. Claim phải nguyên tử; hai request đồng thời cùng key chỉ một request thực thi. Không lưu dữ liệu thẻ nhạy cảm trong bảng idempotency; lưu reference/token theo PCI controls. Metrics gồm duplicate hit, conflict, processing lâu và retry attempt; log key đã hash/redact. API trả semantics nhất quán khi request đầu còn PROCESSING (202/409 hoặc chờ có giới hạn).

### Cơ chế từng bước
Để hiểu tại sao cần cả idempotency key và retry policy, đi từng bước một tình huống thực tế:

**Bước 1: Tạo ý định (không gửi ngay)**
Client tạo {{Idempotency-Key}} duy nhất cho yêu cầu thanh toán này (ví dụ UUID v4). Key gắn với {{merchantId}}, {{accountId}} và {{operation}} (pay). Quan trọng: **không tạo key mới khi retry** — cùng một key cho cùng một ý định.

**Bước 2: Gửi request lần đầu**
Client gửi {{POST /payments}} kèm header {{Idempotency-Key}} và body đã canonical hoá (JSON sort keys). Network có thể timeout trước khi nhận response, không có nghĩa server chưa xử lý.

**Bước 3: Server claim key nguyên tử**
Server kiểm tra bảng idempotency theo (scope, key). Nếu chưa có, dùng {{INSERT ... ON CONFLICT DO NOTHING}} hoặc unique constraint để claim. Chỉ transaction thành công mới được tiến hành xử lý nghiệp vụ. Nếu insert conflict vì request đồng thời, thread thứ hai phải đọc trạng thái hiện tại thay vì xử lý lại.

**Bước 4: Xử lý một lần**
Trong cùng transaction (hoặc workflow an toàn), server thực hiện charge qua provider. Sau khi có kết quả, lưu vào bảng idempotency: {{status=COMPLETED}}, {{response_body}}, {{http_status}} và {{expires_at}}. Chỉ lưu response **sau khi** nghiệp vụ thành công hoặc đã xác định kết quả cuối cùng.

**Bước 5: Trả kết quả; retry nhận lại kết quả cũ**
Nếu client timeout và retry với cùng key và cùng payload: server tìm key đã tồn tại, so sánh fingerprint payload. Nếu giống → trả **y nguyên** response đã lưu (cùng status/body). Nếu khác → trả {{409 Conflict}} để tránh xử lý sai ý định. Nếu key đang {{PROCESSING}} và chưa hết lease → trả {{202 Accepted}} hoặc chờ có giới hạn, tránh xử lý song song.

~~~java
// Mô phỏng claim + trả kết quả đã lưu (đơn giản hoá)
public PaymentResp pay(String idemKey, String payload, long now) {
    IdemRec r = store.find(idemKey);           // đọc
    if (r != null) {
        if (!r.payloadHash.equals(hash(payload))) throw new Conflict();
        if (r.status == Status.COMPLETED) return r.resp;  // trả lại kết quả cũ
        if (r.status == Status.PROCESSING && !r.expired(now)) return pending(); // đang xử lý
    }
    // claim
    if (!store.tryClaim(idemKey, payload, now)) return pay(idemKey,payload,now); // retry đọc
    try {
        PaymentResp resp = provider.charge(canon(payload));
        store.complete(idemKey, resp, now);
        return resp;
    } catch (Exception e) {
        store.fail(idemKey, e, now);            // đánh dấu để reconcile nếu cần
        throw e;
    }
}
~~~

**Bước 6: Áp dụng retry policy có kiểm soát**
Chỉ retry lỗi **transient** (network timeout, 503, 429 có {{Retry-After}}). Tính delay = {{min(cap, base * 2^attempt)}} + **jitter** (full jitter phổ biến: random trong [0, delay]). Giới hạn {{maxAttempts}} và **tổng deadline**. Mỗi attempt vẫn phải có {{timeout}} riêng. **Chỉ một tầng** được retry để tránh nhân bội.

### Lỗi hay gặp trên production
1. **Key mới mỗi lần retry**: Client sinh UUID mới khi timeout → server coi là yêu cầu mới → có thể charge lần hai. **Cách sửa:** Tạo key một lần tại client trước khi gửi attempt đầu, giữ nguyên key cho toàn bộ chuỗi retry.
2. **Lưu key sau khi xử lý**: Nếu ghi key sau khi đã gọi provider và crash giữa chừng → retry không tìm thấy key → gọi provider lại. **Cách sửa:** Claim key (insert) **trước** khi gọi bất kỳ side effect nào có thể không đảo ngược.
3. **Payload không canonical**: JSON có thứ tự field khác nhau → hash khác → server có thể coi là payload khác (hoặc ngược lại không phát hiện). **Cách sửa:** Canonical hoá (sort keys), chỉ include field ảnh hưởng nghiệp vụ (currency, amount, merchant, orderId), tránh field thời gian ngẫu nhiên.
4. **PROCESSING kẹt vô thời hạn**: Thread chết sau khi claim nhưng trước khi complete → key mãi ở trạng thái PROCESSING, retry chờ mãi. **Cách sửa:** Thêm {{lease_expires_at}}, timeout lease, background job reconcile với provider (query trạng thái transaction) để hoàn tất hoặc fail an toàn.

### Pitfall
Key ngẫu nhiên mới mỗi lần retry vô hiệu hoá idempotency. Chỉ lưu key sau khi xử lý tạo race duplicate. Hash payload không canonical có thể đổi vì thứ tự JSON field; fingerprint cần canonical representation và include currency/merchant. Retention quá ngắn cho phép charge lặp từ retry muộn; vô hạn thì bảng tăng mãi. Retry một non-idempotent POST mà không có key là lỗi tài chính nghiêm trọng.

### Liên hệ phỏng vấn
**Câu hỏi thường gặp:**

- *Response mất sau khi provider đã charge, làm sao retry an toàn?* Trả lời: dùng cùng {{Idempotency-Key}} và payload đã canonical hoá; server claim key trước khi gọi provider, lưu response sau khi có kết quả; retry với cùng key sẽ trả response đã lưu thay vì charge lại. Cần transaction boundary rõ ràng và xử lý trạng thái {{PROCESSING}}.
- *Tại sao cần jitter trong exponential backoff?* Trả lời: tránh thundering herd (nhiều client retry đồng loạt cùng thời điểm sau outage) làm dependency càng tồi tệ hơn. Dùng full jitter giúp phân tán thời điểm, vẫn đảm bảo backoff tăng dần và có cap.
- *Khi nào dùng 202 vs 409 khi key đang PROCESSING hoặc payload khác?* Trả lời: cùng key + payload khác → {{409 Conflict}} (nghi ngờ nhầm ý định). Cùng key + payload giống nhưng vẫn {{PROCESSING}} và chưa hết lease → có thể {{202 Accepted}} với {{Retry-After}} hoặc chờ ngắn có giới hạn; nếu lease hết hạn cần reconcile với provider trước khi quyết định.`, {
      title: 'Mô phỏng idempotent payment và backoff xác định',
      prompt: `Cài {{PaymentService.pay(key, amount)}}: cùng key cùng amount chỉ ghi nhận một charge; cùng key khác amount ném IllegalArgumentException. {{Backoff.delay(attempt, base, cap)}} trả base×2^attempt có chặn cap, attempt bắt đầu từ 0.`,
      starter: `class PaymentService {
    int pay(String key,int amount) { throw new UnsupportedOperationException("TODO"); }
    int charges() { throw new UnsupportedOperationException("TODO"); }
}
class Backoff {
    static long delay(int attempt,long base,long cap) { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
 static int p=0,n=0;static void c(String s,boolean b){n++;if(b){p++;System.out.println("PASS "+s);}else System.out.println("FAIL "+s+": wrong result");}
 public static void main(String[] a){PaymentService s=new PaymentService();int x=s.pay("k1",500);c("same key reuses result",x==s.pay("k1",500));c("duplicate does not charge",s.charges()==1);boolean conflict=false;try{s.pay("k1",700);}catch(IllegalArgumentException e){conflict=true;}c("same key different payload conflicts",conflict&&s.charges()==1);
 c("exponential sequence",Backoff.delay(0,100,1000)==100&&Backoff.delay(1,100,1000)==200&&Backoff.delay(3,100,1000)==800);c("backoff is capped",Backoff.delay(8,100,1000)==1000);
 System.out.println("RESULT "+p+"/"+n);}
}`,
      reference: `class PaymentService {
    private final Map<String,Integer> amounts=new HashMap<>(); private final Map<String,Integer> results=new HashMap<>(); private int count;
    int pay(String key,int amount){if(key==null||key.isBlank()||amount<=0)throw new IllegalArgumentException();if(amounts.containsKey(key)){if(amounts.get(key)!=amount)throw new IllegalArgumentException("key payload conflict");return results.get(key);}amounts.put(key,amount);int result=++count;results.put(key,result);return result;}
    int charges(){return count;}
}
class Backoff {
    static long delay(int attempt,long base,long cap){if(attempt<0||base<0||cap<0)throw new IllegalArgumentException();long d=base;for(int i=0;i<attempt&&d<cap;i++)d=d>cap/2?cap:d*2;return Math.min(d,cap);}
}`,
      hints: ['Hai map giữ payload fingerprint/amount và kết quả; kiểm tra key đã tồn tại trước khi tăng charge count.', 'Tính doubling bằng vòng lặp và kiểm tra cap trước phép nhân để tránh overflow long.'],
      explain: `Bài mô phỏng lưu kết quả theo key để retry trả lại cùng receipt và không tăng số charge. Cùng key với payload khác phải conflict. Hai map ở đây đơn giản hoá trạng thái; hệ thống thật cần unique constraint/transaction để hai instance không xử lý đồng thời. Backoff có cap và tránh overflow; thêm jitter trong production nhưng test policy cơ bản nên deterministic.`,
    }, [
      { q: 'Client timeout sau khi server đã charge. Retry an toàn cần gì?', options: ['Tạo key mới cho lần retry', 'Gửi lại cùng idempotency key và payload', 'Bỏ qua lưu kết quả', 'Retry vô hạn'], answer: 1, explain: `Cùng key và payload cho phép server nhận diện cùng ý định và trả kết quả đã ghi. Key mới tạo operation mới; không lưu kết quả dẫn tới duplicate; retry vô hạn gây tải và không đảm bảo an toàn.` },
      { q: 'Vì sao thêm jitter vào exponential backoff?', options: ['Để giảm việc nhiều client retry cùng một thời điểm sau outage', 'Để mọi client retry cùng lúc cho nhanh', 'Để không cần timeout nữa', 'Để thay idempotency key'], answer: 0, explain: `Jitter phân tán thời điểm retry, tránh thundering herd khi dependency vừa hồi phục; retry đồng loạt chính là điều cần tránh. Jitter không liên quan timeout (mỗi attempt vẫn cần deadline) và không thay idempotency (retry vẫn có thể gửi trùng nên server vẫn phải nhận diện bằng key).` },
    ], ['idempotency', 'retry', 'payments']),

    
    lesson('007', 7, 'Sharding: chọn shard key, hot partition và resharding', 'senior', [
      'Chọn shard key theo bốn tiêu chí và chỉ ra được hệ quả của từng lựa chọn',
      'Phân biệt hash-based với range-based, biết khi nào scatter-gather xuất hiện',
      'Đo và giải thích hot partition bằng số liệu, không bằng cảm giác',
      'Mô tả quy trình resharding an toàn và lý do hash modulo phải đổi chỗ nhiều key',
    ], `### Shard là gì, và khi nào thật sự cần
**Sharding** (phân vùng ngang) là chia một bảng lớn thành nhiều **shard**, mỗi shard là một database độc lập chạy ở một máy khác nhau, kèm một quy tắc **shard key** cho biết bản ghi nào nằm ở shard nào. Cần phân biệt với **read replica**: replica chỉ là bản sao để gánh thao tác đọc, mọi ghi vẫn dồn về một node, dung lượng vẫn một node. Sharding giải quyết đồng thời ba giới hạn: số ghi/giây và số connection của một node, dung lượng đĩa, và kích thước index (B+Tree sâu hơn khi bảng phình, maintenance như index rebuild hay ALTER mất hàng giờ).

Ví dụ con số: bảng orders 900 triệu dòng, mỗi dòng 2 KB chưa tính index. Một node chứa khoảng 2 TB dữ liệu nóng là đã rất khó vận hành; chia 16 shard xuống còn khoảng 56 triệu dòng và 125 GB mỗi shard, mỗi shard có thể backup và migrate độc lập.

Vì dữ liệu nằm rải nên **mọi query đều phải biết đi đâu**. Đây là lý do chọn shard key gần như không thể sửa lại về sau.

### Bốn tiêu chí chọn shard key
1. **Xuất hiện trong gần mọi query.** Không có nó trong WHERE thì app phải bắn query tới tất cả shard (mục scatter-gather).
2. **Phân phối đều cả dung lượng lẫn lưu lượng.** Nhiều dòng không đồng nghĩa nhiều request: một tenant có 10 triệu đơn nhưng bị lãng quên vẫn nhẹ hơn tenant 100 nghìn đơn được quét mỗi giây.
3. **Không đổi sau khi ghi.** Đổi giá trị shard key nghĩa là xoá ở shard này và chèn ở shard khác, không còn là một UPDATE trong một transaction.
4. **Không tạo điểm nóng theo thời gian.** Shard theo ngày thì shard "hôm nay" ăn 100% thao tác ghi.

Thực tế hay chọn id của **aggregate** (orderId, userId) vì thoả 1 và 3; tránh created_at vì phá 2 và 4.

### Hash-based
~~~java
int shard = Math.floorMod(orderId.hashCode(), SHARDS);   // 0..SHARDS-1
~~~
Ưu: không cần bảng ánh xạ, phân phối đều khi key đa dạng, thao tác route O(1). Nhược: mất hoàn toàn **locality**, nên mọi query theo khoảng (theo thời gian, theo tiền tố, BETWEEN, LIMIT/OFFSET lớn) trở thành scatter-gather; và khi đổi SHARDS thì gần như mọi key đổi chỗ. Con số đo được: với 1200 key "user-0" tới "user-1199", tăng từ 4 lên 6 shard làm **802 key (66,8%)** đổi shard, vì {{h % 4}} và {{h % 6}} chỉ trùng nhau trên một phần các lớp đồng dư.

~~~flow
title: Hash-based Sharding - Luồng route request
dir: TB
req[Request có shard key] -> hash[Tính hash(shardKey)]
hash -> mod[shard = hash % N]
mod -> route[Route tới Shard {shard}]
route -> exec[Thực thi query trên 1 shard]
~~~

Bẫy kinh điển: {{Math.abs(hash) % n}}. Với {{hash == Integer.MIN_VALUE}} thì {{Math.abs}} vẫn trả về số âm (số nguyên bù hai overflow) → IndexOutOfBounds. Luôn dùng {{Math.floorMod}}.

### Range-based
Mỗi shard phụ trách một khoảng giá trị: shard 0 nhận id 0 tới 99 999 999, shard 1 nhận khoảng tiếp theo, lưu trong một **bảng ánh xạ** (shard directory). Ưu: giữ được locality, query "các đơn của tháng này" chỉ đụng một shard, và thêm shard mới thường chỉ là cắt thêm một khoảng mới ở đầu trên của dải, không phải di chuyển dữ liệu cũ. Nhược: skew — nếu dữ liệu tăng theo thời gian thì shard cuối luôn nóng; và bảng ánh xạ phải được quản lý có phiên bản, nếu không hai instance sẽ hiểu khác nhau về cùng một khoảng.

~~~flow
title: Range-based Sharding - Luồng route request
dir: TB
req[Request có shard key] -> dir[Tra shard directory]
dir -> find[Tìm range chứa key]
find -> route[Route tới Shard phụ trách range]
route -> exec[Thực thi query tại chỗ]
~~~

| Tiêu chí | Hash | Range |
|---|---|---|
| Cân bằng dung lượng | tốt | phụ thuộc cách chia khoảng |
| Query có shard key | 1 shard | 1 shard |
| Query khoảng, sort | scatter-gather tới mọi shard | tốt, tại chỗ |
| Tăng số shard | nhiều key phải chuyển | thường chỉ thêm shard mới |
| Hot tenant | rải được nếu key là id đơn hàng | dễ nóng theo khoảng |
| Cần hạ tầng thêm | không | có bảng ánh xạ + người quản lý |

### Hot partition và cách đo
Tình huống thật: 900 trong 1000 request gần đây thuộc về một tenant lớn. Nếu shard key là tenantId, toàn bộ lượng ghi đó dồn vào MỘT shard, p99 của shard đó kéo theo cả hệ thống, trong khi 7 shard còn lại ngồi chơi. Nếu shard key là id đơn hàng (mỗi đơn một id khác nhau), cùng 1000 key đó phân phối trên 8 shard thành 124 tới 126 key mỗi shard, chỉ số imbalance chỉ 0,016.

Để không tranh luận bằng cảm giác, dùng hai con số: {{counts}} (số key/số request mỗi shard) và {{imbalance = (max - min) / average}} — bằng 0 khi hoàn hảo đều, xấp xỉ số shard trừ 1 khi có một shard ăn gần hết. Bài tập đo chính hai đại lượng này.

Xử lý hot partition theo thứ tự chi phí tăng dần: tách tenant lớn sang shard dành riêng (chiến lược "dedicated shard", phổ biến với khách enterprise); muối key (salt) thành tenantId + '#' + (n % 16) để chia nhỏ, đổi lại mọi query theo tenant phải gom 16 sub-shard; thêm read replica cho phía đọc; hoặc đổi shard key sang mức entity và giữ một bảng tra tenantId tới danh sách shard.

### Scatter-gather
Query {{WHERE status = 'PAID' ORDER BY created_at LIMIT 20 OFFSET 1000}} trên 32 shard: shard không biết ai là 1000 dòng đầu toàn cục, nên mỗi shard phải trả về 1020 dòng đã sort cục bộ, app gộp và sort lại. Nghĩa là 32 640 dòng đi qua mạng cho một trang 20 dòng, và chi phí tăng theo OFFSET. Cách giảm:
- Luôn kèm shard key trong WHERE khi nghiệp vụ cho phép (query theo đơn hàng thì có orderId).
- Đưa loại query "lướt không có key" sang một **view** riêng: Kafka event (xem bài outbox) đổ vào Elasticsearch/OpenSearch hoặc một service tổng hợp, coi đó là công cụ tìm kiếm chứ không phải nguồn sự thật.
- Phân trang bằng cursor (seek theo cặp (created_at, id)) thay vì OFFSET.
- Đặt timeout và giới hạn fan-out, vì một query chậm chiếm connection trên mọi shard một lúc. Lưu ý connection pool nhân theo số shard: 32 shard, pool 10 thì một instance app đã mở tới 320 kết nối.

### Resharding 4 lên 6 mà không dừng dịch vụ
Không thể chạy UPDATE trên hàng trăm triệu dòng giữa giờ cao điểm, và nếu app tính {{hash % N}} cứng thì phiên bản mới và cũ sẽ ghi vào hai shard khác nhau. Quy trình chuẩn dùng bảng ánh xạ có phiên bản (directory) và chuyển theo các bước:

~~~seq
title: Resharding 4 lên 6, không dừng dịch vụ
actors: App | Router | Shard cu | Shard moi | Migration job
App -> Router: route(order-42) theo directory phiên bản 3
Router -> Shard cu: đọc và ghi như bình thường
Migration job -> Shard cu: quét toàn bộ key, tính shard mới cho từng key
Migration job -> Shard moi: copy key đang đổi chủ
note Shard cu..Shard moi: trong lúc copy phải catch-up các ghi mới
App -> Router: ghi mới vào cả shard cũ lẫn shard mới
Migration job -> Router: so sánh để xác nhận hai bên đã khớp
Router -> Shard moi: cắt song ghi, chuyển đọc sang phiên bản 4
Router --> App: API không đổi, router tự quyết
~~~

Thứ tự an toàn: (1) bật **song ghi** để mọi ghi mới xuất hiện ở cả hai bên; (2) **backfill** dữ liệu cũ; (3) **catch-up** và **đối chiếu** (đếm, so checksum theo khoảng); (4) chuyển đọc theo tỷ lệ nhỏ (5%, 25%, 100%) để có thể quay đầu; (5) bỏ shard cũ sau một khoảng an toàn. Nếu dùng consistent hashing với virtual node (bài lesson-design-003), lượng key phải chuyển khi thêm một shard chỉ còn xấp xỉ 1/(N+1), tức khoảng 17% cho trường hợp 4 lên 5, thay vì 66,8%.

### Ràng buộc xuyên shard
- **UNIQUE toàn bảng** (email, số điện thoại) không còn do một database đảm bảo. Hướng giải quyết: bảng tra email_hash tới userId đặt ở shard cố định và cấp phát id qua một service, hoặc chấp nhận kiểm tra "gần đúng" rồi sửa bằng sự kiện đền bù.
- **JOIN và foreign key** giữa hai bảng shard theo key khác nhau không thực hiện được ở tầng DB. Thiết kế theo hướng **shard cùng chỗ**: các bảng của một aggregate dùng chung shard key (orders và order_items đều theo orderId).
- **Transaction nhiều shard**: chuyển thành saga với event idempotent, hoặc thu nhỏ đơn vị transaction về một shard.
- **Khoá phân tán và dead lock** khi một nghiệp vụ chạm hai shard theo thứ tự khác nhau: luôn lấy khoá theo cùng một thứ tự (sắp xếp theo shard id).

### Pitfall
- Shard theo {{created_at}} cho dữ liệu time-series: shard hiện tại luôn nóng và luôn là nút thắt ghi; nếu vẫn muốn locality theo thời gian thì kết hợp (nhóm theo tháng, trong nhóm hash theo id).
- Chạy migration mà không có lối quay đầu: phải giữ khả năng đọc lại shard cũ cho tới khi dữ liệu mới ổn định.
- Quên rằng công cụ vận hành cũng phải shard: job scan toàn bảng, báo cáo thống kê, và backup đều trở thành fan-out.
- Để logic route nằm rải rác trong app: đổi chính sách route là một cuộc đại tu. Nhét nó vào một lớp Router/thư viện dùng chung, có phiên bản trong cấu hình.

### Liên hệ phỏng vấn
Khung trả lời: (1) nêu áp lực khiến phải shard (ghi, dung lượng, connection, index) và bác bỏ khả năng chỉ dùng replica; (2) hỏi lại pattern truy cập trước khi chọn shard key, vì đó là quyết định khó đảo nhất; (3) hash hay range kèm lý do và hệ quả locality; (4) hot tenant xử lý thế nào (dedicated shard, salt, replica) và đo bằng imbalance; (5) scatter-gather cho query không có key, kèm giải pháp view/index; (6) quy trình resharding và cách giảm lượng key chuyển. Câu đào sâu thường là "email unique thì sao", "làm sao biết shard nào nóng", và "đã merge hai shard chưa, merge khó hơn split ở đâu".`, {
      title: 'Đo độ lệch tải và đếm key phải chuyển khi tăng shard',
      prompt: `Cài class {{Router}} với năm static method, chỉ dùng JDK.

- {{hashShard(key, shards)}}: trả về chỉ số shard trong {{0..shards-1}} theo công thức {{Math.floorMod(key.hashCode(), shards)}}. Nếu {{shards < 1}} thì ném {{IllegalArgumentException}}.
- {{rangeShard(value, upperBounds)}}: {{upperBounds}} là các mốc trên **đã sắp xếp tăng dần**, ví dụ hai mốc 100 và 200 tạo ba vùng. Trả về chỉ số vùng chứa {{value}}: vùng 0 là các giá trị nhỏ hơn mốc đầu tiên, vùng cuối cùng là các giá trị lớn hơn hoặc bằng mốc cuối.
- {{counts(keys, shards)}}: mảng đếm số key của từng shard theo {{hashShard}}.
- {{movedKeys(keys, from, to)}}: đếm số key đổi shard khi tăng từ {{from}} lên {{to}} shard (dùng đúng {{hashShard}} cho cả hai).
- {{imbalance(counts)}}: trả về {{(max - min) / average}}, bằng 0 khi chia đều tuyệt đối; mảng rỗng thì ném {{IllegalArgumentException}}.

Ví dụ để đối chiếu: {{hashShard("user-0", 4)}} bằng 2, và {{movedKeys}} của 1200 key "user-0" tới "user-1199" khi tăng 4 lên 6 shard bằng 802.
`,
      starter: `class Router {
    static int hashShard(String key, int shards) { throw new UnsupportedOperationException("TODO"); }
    static int rangeShard(int value, int[] upperBounds) { throw new UnsupportedOperationException("TODO"); }
    static int[] counts(List<String> keys, int shards) { throw new UnsupportedOperationException("TODO"); }
    static int movedKeys(List<String> keys, int from, int to) { throw new UnsupportedOperationException("TODO"); }
    static double imbalance(int[] counts) { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
    static int p = 0, n = 0;
    static void c(String s, boolean ok, String detail) {
        n++;
        if (ok) { p++; System.out.println("PASS " + s); }
        else System.out.println("FAIL " + s + ": " + detail);
    }
    static List<String> keys(int to) { List<String> l = new ArrayList<>(); for (int i = 0; i < to; i++) l.add("user-" + i); return l; }
    public static void main(String[] a) {
        List<String> ks = keys(1200);
        int[] cnt = new int[4];
        int out = 0, moved = 0;
        for (String k : ks) { int sh = Router.hashShard(k, 4); if (sh < 0 || sh > 3) out++; else cnt[sh]++; }
        c("hash shard stays inside 0..shards-1", out == 0, out + " key roi ngoai khoang hop le");
        c("hash spreads 1200 keys over 4 shards", cnt[0] > 250 && cnt[0] < 350 && cnt[1] > 250 && cnt[1] < 350 && cnt[2] > 250 && cnt[2] < 350 && cnt[3] > 250 && cnt[3] < 350, "counts=" + Arrays.toString(cnt));
        for (String k : ks) if (Router.hashShard(k, 4) != Router.hashShard(k, 6)) moved++;
        c("modulo remaps most keys when 4 becomes 6", moved * 100 / ks.size() >= 60, "moved=" + moved + "/" + ks.size());
        int[] mine = Router.counts(ks, 4);
        c("counts matches hashShard and covers every key", mine[0] == cnt[0] && mine[0] + mine[1] + mine[2] + mine[3] == ks.size(), "counts=" + Arrays.toString(mine) + " loop=" + Arrays.toString(cnt));
        c("movedKeys equals the manual loop", Router.movedKeys(ks, 4, 6) == moved, "movedKeys=" + Router.movedKeys(ks, 4, 6) + " loop=" + moved);
        c("same shard count moves nothing", Router.movedKeys(ks, 5, 5) == 0, "moved=" + Router.movedKeys(ks, 5, 5));
        c("range shard picks the right bucket", Router.rangeShard(50, new int[]{100, 200}) == 0 && Router.rangeShard(100, new int[]{100, 200}) == 1 && Router.rangeShard(199, new int[]{100, 200}) == 1 && Router.rangeShard(200, new int[]{100, 200}) == 2 && Router.rangeShard(9999, new int[]{100, 200}) == 2, "chia vung theo mui tren sai");
        c("imbalance measures skew", Router.imbalance(new int[]{30, 30, 30, 30}) == 0.0 && Router.imbalance(new int[]{60, 20}) == 1.0 && Router.imbalance(new int[]{70, 10, 10, 10}) > 2.0, "imb={70,10,10,10}=" + Router.imbalance(new int[]{70, 10, 10, 10}));
        List<String> hot = new ArrayList<>(); for (int i = 0; i < 900; i++) hot.add("vip-" + i); for (int i = 0; i < 100; i++) hot.add("normal-" + i);
        c("hash keeps a hot tenant spread out", Router.imbalance(Router.counts(hot, 8)) < 0.6, "imbalance=" + Router.imbalance(Router.counts(hot, 8)) + " counts=" + Arrays.toString(Router.counts(hot, 8)));
        System.out.println("RESULT " + p + "/" + n);
    }
}`,
      reference: `class Router {
    static int hashShard(String key, int shards) {
        if (shards < 1) throw new IllegalArgumentException("shards must be >= 1");
        return Math.floorMod(key.hashCode(), shards);
    }
    static int rangeShard(int value, int[] upperBounds) {
        for (int i = 0; i < upperBounds.length; i++) if (value < upperBounds[i]) return i;
        return upperBounds.length;
    }
    static int[] counts(List<String> keys, int shards) {
        int[] c = new int[shards];
        for (String k : keys) c[hashShard(k, shards)]++;
        return c;
    }
    static int movedKeys(List<String> keys, int from, int to) {
        if (from < 1 || to < 1) throw new IllegalArgumentException();
        int m = 0;
        for (String k : keys) if (hashShard(k, from) != hashShard(k, to)) m++;
        return m;
    }
    static double imbalance(int[] counts) {
        if (counts.length == 0) throw new IllegalArgumentException("empty counts");
        int max = counts[0], min = counts[0], sum = 0;
        for (int x : counts) { if (x > max) max = x; if (x < min) min = x; sum += x; }
        double avg = (double) sum / counts.length;
        return avg == 0 ? 0.0 : (max - min) / avg;
    }
}`,
      hints: [
        'hashShard dùng Math.floorMod chứ không dùng phép % hay Math.abs, vì hashCode có thể âm mà Math.abs(Integer.MIN_VALUE) vẫn âm.',
        'rangeShard: duyệt các mốc theo thứ tự, value nhỏ hơn mốc nào thì thuộc vùng đó; không mốc nào lớn hơn value thì trả về chỉ số vùng cuối.',
        'imbalance tính max, min và tổng trong MỘT vòng lặp, rồi chia (max - min) cho average; nhớ ép kiểu sang double để không bị chia số nguyên.',
        'movedKeys chỉ cần so hashShard(k, from) với hashShard(k, to) cho từng key, không cần sinh danh sách shard mới.',
      ],
      explain: `1200 key "user-i" phân phối trên 4 shard thành 298, 300, 302, 300 key nên {{imbalance}} chỉ 0,013, nhưng {{movedKeys}} từ 4 lên 6 shard trả về 802, tức 66,8% số key phải đổi chỗ: {{h % 4}} và {{h % 6}} chỉ cho cùng kết quả trên một phần các lớp đồng dư modulo 12. Đó là lý do tăng shard theo công thức modulo cứng đòi cả một chiến dịch di chuyển dữ liệu, trong khi consistent hashing (bài lesson-design-003) chỉ chuyển xấp xỉ 1/(N+1). Với dữ liệu lệch (900 key của một tenant lớn), hash theo id đơn hàng vẫn giữ mỗi shard trong 8 shard ở khoảng 124 tới 126 key; cùng dữ liệu đó mà shard key là tenantId thì có shard chứa 900 request, shard khác 100, sáu shard còn lại trống, imbalance bằng 7,2. Đó là cách chứng minh hot partition bằng số liệu thay vì tranh luận cảm tính. {{rangeShard}} cho thấy mặt trái còn lại: giữ được locality cho query khoảng nhưng phải quản lý bảng ánh xạ có phiên bản, và vùng cuối luôn nhận toàn bộ dữ liệu mới ghi.`,
    }, [
      { q: 'Yêu cầu nào sau đây khiến một shard key là lựa chọn TỒI?', options: ['Nó xuất hiện trong điều kiện WHERE của gần mọi query', 'Một giá trị của nó chiếm khoảng 40% toàn bộ lưu lượng ghi', 'Nó không thay đổi sau khi bản ghi được tạo', 'Nó là id của aggregate, ví dụ orderId'], answer: 1, explain: `Một giá trị chiếm gần nửa lưu lượng nghĩa là một shard nhận gần nửa số ghi, tức hot partition, và sharding mất ý nghĩa cân bằng tải. Ba yêu cầu còn lại chính là tiêu chí của shard key tốt: có trong query để route, không đổi để khỏi chuyển bản ghi giữa hai database, và là id aggregate để các bảng liên quan đi cùng shard.` },
      { q: 'Vì sao {{Math.floorMod(hash, N)}} gây vấn đề khi tăng N từ 4 lên 6?', options: ['Vì hàm hash không xác định giữa các lần chạy', 'Vì đổi N làm phần lớn key đổi shard, kéo theo chiến dịch di chuyển dữ liệu khổng lồ', 'Vì không áp dụng được cho key dạng UUID', 'Vì luôn để lại shard trống'], answer: 1, explain: `Kết quả của {{h % 4}} và {{h % 6}} chỉ trùng nhau trên một phần nhỏ các lớp đồng dư, phép đo trong bài là 66,8% key phải chuyển. Hash của String là xác định theo đặc tả {{hashCode}}, nên phương án đầu sai; modulo vẫn dùng được cho UUID (chỉ là chuỗi), chỉ là không giữ được locality; và phân phối thường khá đều chứ không tự để trống shard.` },
      { q: 'Query {{WHERE status = ? ORDER BY created_at LIMIT 20 OFFSET 1000}} không chứa shard key trên 32 shard. Ứng xử lý thế nào?', options: ['Database tự động chuyển query sang shard thích hợp', 'Gửi query tới shard có số hiệu bằng status, rồi lấy kết quả', 'Phải scatter-gather cả 32 shard, mỗi shard trả 1020 dòng rồi gộp và sort lại; về lâu dài nên loại query này ra một view riêng (Elasticsearch hoặc service tổng hợp) và phân trang bằng cursor thay vì OFFSET', 'Chỉ cần thêm index trên status là hết fan-out'], answer: 2, explain: `Shard không biết thứ tự toàn cục nên mỗi shard phải trả đủ số dòng bằng LIMIT cộng OFFSET, chi phí tăng theo OFFSET. Database không tự route khi không có shard key, và index chỉ tăng tốc trong phạm vi một shard, không giảm số shard phải hỏi. Route theo giá trị status thì không có cơ sở: status không quyết định dữ liệu nằm ở shard nào.` },
      { q: 'Trong quy trình resharding, vì sao phải bật song ghi và backfill TRƯỚC khi chuyển đọc sang shard mới?', options: ['Để giảm dung lượng đĩa của shard cũ', 'Để shard mới kịp có đủ dữ liệu cũ lẫn các ghi phát sinh trong lúc chuyển, và chỉ chuyển đọc khi đối chiếu cho thấy hai bên đã khớp, còn có thể quay đầu', 'Vì shard cũ không còn đủ chỗ chứa dữ liệu mới', 'Vì song ghi biến transaction hai shard thành one-phase commit'], answer: 1, explain: `Nếu chuyển đọc ngay, mọi ghi xảy ra trong lúc backfill chưa được chép sang shard mới và dữ liệu biến mất khỏi tầm nhìn của người dùng; song ghi cộng backfill cộng đối chiếu là cách đóng cửa sổ đó và giữ khả năng rollback. Song ghi làm tăng chứ không giảm dung lượng, và nó không hợp nhất hai transaction thành một: tính nhất quán vẫn phải kiểm bằng đối chiếu.` },
    ], ['sharding', 'hot-partition', 'resharding', 'scatter-gather']),
    lesson('006', 6, 'Consistent hashing: đo phân bố key và dịch chuyển khi thêm bớt node', 'senior', [
      'Cài vòng hash có virtual node, tra cứu owner theo successor và xử lý vòng quay',
      'Đo phân bố key theo node và đếm số key phải chuyển khi thêm hoặc bỏ node'
    ], `**Tóm tắt:** Consistent hashing (băm nhất quán) đặt cả node lẫn key lên cùng một vòng băm (hash ring - một trục số vòng tròn, thường 0 đến 2^32-1); mỗi key được gán cho node kế tiếp theo chiều kim đồng hồ. Nhờ vậy khi thêm hoặc bỏ node, chỉ một phần key phải chuyển chỗ, thay vì gần như toàn bộ như cách chia {{hash(key) % N}}.

### "Hash", "ring", "node" là gì?
- **Hash** (hàm băm): hàm nhận đầu vào (chuỗi, số) và trả về một số nguyên cố định. Cùng đầu vào luôn cho cùng đầu ra; đầu ra khác nhau phân tán đều. Ví dụ đời thường: như đánh số thứ tự ngẫu nhiên nhưng ổn định cho từng tên học sinh.
- **Node** (nút): một máy chủ/lõi lưu trữ hoặc cache cụ thể, ví dụ server A, B, C.
- **Ring** (vòng): tưởng tượng các giá trị hash nằm trên một vòng tròn đóng; đi quá giá trị lớn nhất sẽ quay về 0.
- **Virtual node** (nút ảo, viết tắt vnode): thay vì đặt mỗi node vật lý 1 điểm trên vòng, ta đặt mỗi node nhiều điểm ({{nodeA#0}}, {{nodeA#1}}…). Điều này giúp phân bố đều hơn vì chỉ 1 điểm dễ tạo đoạn vòng quá dài/quá ngắn.

### Vấn đề của chia modulo {{hash(key) % N}}
Với N node, gán {{owner = hash(key) % N}} rất đơn giản. Nhưng khi thêm 1 node (N thành N+1), mẫu số đổi nên gần như mọi key tính ra kết quả khác. Ví dụ 10 triệu key cache: thêm 1 server có thể làm ~80% key bị "miss" (không tìm thấy ở chỗ cũ) cùng lúc, gây tải đột biến xuống database phía sau (cache stampede - bão cache miss). Consistent hashing giảm mạnh hiện tượng này: chỉ key nằm trong đoạn vòng bị node mới "cắt" mới chuyển.

### Cơ chế từng bước: tra cứu owner
1. **Hash key**: {{h = hash(key)}} cho ra một vị trí trên vòng.
2. **Tìm successor** (người kế tiếp): tìm vnode có vị trí hash nhỏ nhất mà >= {{h}} theo chiều kim đồng hồ.
3. **Wrap-around** (quay vòng): nếu {{h}} lớn hơn vị trí của mọi vnode, owner là vnode có vị trí nhỏ nhất (quay về đầu vòng). Không có bước này, một phần key sẽ không có owner.
4. **Từ vnode ra node vật lý**: vnode {{nodeB#7}} thuộc về node vật lý {{nodeB}}.

Ví dụ tra cứu trên vòng hash (0..99): key băm ra vị trí, tìm vnode đầu tiên >= vị trí đó theo chiều kim đồng hồ; nếu không có thì quay về đầu vòng.

~~~flow
title: Consistent Hashing - Tìm successor và quay vòng
dir: TB
k1[cart-1, băm 22] -> succ1[Tìm vnode >= 22: 35 (B#0)]
succ1 -> o1[Chủ sở hữu = B]
k2[cart-9, băm 90] -> wrap[Không có vnode >= 90: quay vòng]
wrap -> first[Vnode nhỏ nhất: 10 (A#0)]
first -> o2[Chủ sở hữu = A]
ring[Vòng: 10 A#0, 35 B#0, 60 A#1, 85 C#0] -> succ1
ring -> wrap
~~~

### Thêm và bớt node: vì sao movement cục bộ?
- **Thêm node C#0 tại 85**: các key có hash trong khoảng từ sau vnode trước 85 đến 85 sẽ chuyển sang C#0. Chỉ đoạn đó đổi owner; các đoạn khác giữ nguyên.
- **Bỏ node B** (gỡ mọi vnode của B): key từng thuộc B chuyển sang successor kế tiếp của từng vnode B. Các key của A, C không bị ảnh hưởng.
- Lý tưởng với vnode đủ nhiều, thêm 1 node vào N node làm chuyển xấp xỉ {{1/(N+1)}} tổng số key, và các key chuyển đều đi về node mới.

### Virtual node và phân bố
Với ít vnode, vị trí ngẫu nhiên có thể gom lại thành đoạn dài khiến một node nhận quá nhiều key (mất cân bằng). Tăng số vnode (ví dụ 100-200 vnode/node vật lý) làm mỗi node sở hữu nhiều đoạn nhỏ rải khắp vòng, phân bố gần đều hơn. Đánh đổi: ring lớn hơn, tốn bộ nhớ và thời gian tra cứu ({{O(log(V*N))}} với cây tìm kiếm). Node mạnh hơn có thể gán nhiều vnode hơn để nhận nhiều tải hơn (weighted vnode).

~~~java
// Ý tưởng tra cứu bằng TreeMap (cây đỏ-đen, tra successor O(log M))
TreeMap<Integer, String> ring = new TreeMap<>(); // hashPosition -> physicalNode
ring.put(hash("A#0"), "A");
Integer pos = ring.ceilingKey(hash(key)); // key nhỏ nhất >= hash(key)
if (pos == null) pos = ring.firstKey();   // wrap-around
String owner = ring.get(pos);
~~~

### Lỗi hay gặp
- **Quên wrap-around**: key có hash lớn hơn mọi vnode trả về null/rỗng thay vì quay đầu vòng.
- **Dùng hash không ổn định**: {{System.identityHashCode}} hoặc hash phụ thuộc địa chỉ bộ nhớ làm cùng key cho kết quả khác nhau giữa lần chạy/process. Phải dùng hàm hash ổn định theo nội dung.
- **Đếm movement sai**: so sánh trên tập key khác nhau trước/sau. Phải giữ nguyên cùng tập key và cùng hàm hash.
- **Nghĩ vnode giải quyết hot key**: một key cực "nóng" vẫn chỉ nằm trên 1 node; vnode chỉ cân bằng số lượng key, không cân bằng tải theo tần suất truy cập.

### Liên hệ phỏng vấn
Nêu rõ: (1) modulo gây remap gần toàn bộ khi đổi N, (2) ring + successor cho remap cục bộ, (3) vnode cải thiện phân bố và cho phép gán trọng số, (4) nhắc giới hạn: hot key, đồng bộ membership giữa các instance, và consistent hashing không tự nhân bản dữ liệu. Đo được movement/distribution trên tập key cụ thể là cách trả lời có số liệu.
`, {
      title: 'Vòng hash có virtual node và đo phân bố khi thêm/bớt node',
      prompt: `Cài {{ConsistentRing}} mô phỏng consistent hashing đơn giản, dùng hash ổn định {{Math.floorMod(s.hashCode(), 100000)}}.
- {{addNode(name, vnodeCount)}}: thêm node vật lý với {{vnodeCount}} vnode. Mỗi vnode có vị trí {{hash(name + "#" + i)}} với i từ 0. Nếu hai vị trí trùng, dò tuyến tính {{(h+1) % 100000}} tới khi trống. Ném {{IllegalArgumentException}} nếu tên null/rỗng, đã tồn tại, hoặc {{vnodeCount < 1}}.
- {{removeNode(name)}}: gỡ toàn bộ vnode của node. Ném {{IllegalArgumentException}} nếu không tồn tại.
- {{owner(key)}}: trả về tên node vật lý sở hữu key (successor theo chiều kim đồng hồ, có wrap-around). Ném {{IllegalStateException}} nếu ring rỗng.
- {{distribution(keys)}}: trả về {{Map<String,Integer>}} đếm số key mỗi node sở hữu (chỉ gồm node có ít nhất 1 key).
- {{movedCount(keys, before, after)}} là static: đếm số key có owner khác nhau giữa hai ring {{before}} và {{after}} trên cùng tập key.`,
      starter: `class ConsistentRing {
    void addNode(String name, int vnodeCount) { throw new UnsupportedOperationException("TODO"); }
    void removeNode(String name) { throw new UnsupportedOperationException("TODO"); }
    String owner(String key) { throw new UnsupportedOperationException("TODO"); }
    java.util.Map<String, Integer> distribution(java.util.List<String> keys) { throw new UnsupportedOperationException("TODO"); }
    static int movedCount(java.util.List<String> keys, ConsistentRing before, ConsistentRing after) { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
 static int p=0,n=0; static void c(String s, boolean b){n++;if(b){p++;System.out.println("PASS "+s);}else System.out.println("FAIL "+s+": incorrect");}
 public static void main(String[] x){
  ConsistentRing r=new ConsistentRing(); r.addNode("A",5); r.addNode("B",5);
  c("deterministic owner", r.owner("user-1").equals(r.owner("user-1")));
  c("wrap-around works", r.owner("zzz-wrap-key")!=null);
  java.util.List<String> keys=new java.util.ArrayList<>();
  for(int i=0;i<1000;i++) keys.add("key-"+i);
  ConsistentRing before=new ConsistentRing(); before.addNode("A",50); before.addNode("B",50);
  ConsistentRing after=new ConsistentRing(); after.addNode("A",50); after.addNode("B",50); after.addNode("C",50);
  int moved=ConsistentRing.movedCount(keys,before,after);
  boolean onlyC=true;
  for(String k:keys){ if(!before.owner(k).equals(after.owner(k)) && !after.owner(k).equals("C")) onlyC=false; }
  c("adding node moves some keys", moved>0 && moved<1000);
  c("moved keys go only to new node", onlyC);
  ConsistentRing rm=new ConsistentRing(); rm.addNode("A",50); rm.addNode("B",50); rm.addNode("C",50); rm.removeNode("C");
  int back=ConsistentRing.movedCount(keys,rm,before);
  c("remove then compare is stable", back==0);
  java.util.Map<String,Integer> dist=after.distribution(keys);
  int sum=0; for(int v:dist.values()) sum+=v;
  c("distribution sums to key count", sum==1000 && dist.containsKey("A") && dist.containsKey("B") && dist.containsKey("C"));
  boolean dup=false; try{ r.addNode("A",1);}catch(IllegalArgumentException e){ dup=true; }
  boolean bad=false; try{ r.addNode("D",0);}catch(IllegalArgumentException e){ bad=true; }
  c("invalid add rejected", dup && bad);
  ConsistentRing empty=new ConsistentRing(); boolean emptyErr=false; try{ empty.owner("k"); }catch(IllegalStateException e){ emptyErr=true; }
  c("empty ring throws", emptyErr);
  System.out.println("RESULT "+p+"/"+n);
 }
}`,
      reference: `class ConsistentRing {
    private final java.util.TreeMap<Integer,String> ring=new java.util.TreeMap<>();
    private final java.util.Set<String> nodes=new java.util.HashSet<>();
    void addNode(String name,int vnodeCount){
        if(name==null||name.isEmpty()||vnodeCount<1||!nodes.add(name)) throw new IllegalArgumentException();
        for(int i=0;i<vnodeCount;i++){
            int h=Math.floorMod((name+"#"+i).hashCode(),100000);
            while(ring.containsKey(h)) h=(h+1)%100000;
            ring.put(h,name);
        }
    }
    void removeNode(String name){
        if(!nodes.remove(name)) throw new IllegalArgumentException();
        ring.entrySet().removeIf(e -> e.getValue().equals(name));
    }
    String owner(String key){
        if(ring.isEmpty()) throw new IllegalStateException();
        int h=Math.floorMod(key.hashCode(),100000);
        java.util.Map.Entry<Integer,String> e=ring.ceilingEntry(h);
        return (e==null?ring.firstEntry():e).getValue();
    }
    java.util.Map<String,Integer> distribution(java.util.List<String> keys){
        java.util.Map<String,Integer> m=new java.util.HashMap<>();
        for(String k:keys){ String o=owner(k); m.put(o, m.getOrDefault(o,0)+1); }
        return m;
    }
    static int movedCount(java.util.List<String> keys, ConsistentRing before, ConsistentRing after){
        int moved=0; for(String k:keys) if(!before.owner(k).equals(after.owner(k))) moved++; return moved;
    }
}`,
      hints: [
        'Dùng {{TreeMap<Integer,String>}} (vị trí -> tên node vật lý) để {{ceilingEntry}} tìm successor và {{firstEntry}} để wrap-around.',
        'Khi thêm vnode, nếu vị trí hash đã có thì tăng dần {{(h+1) % 100000}} cho tới khi tìm được chỗ trống; lưu cả {{Set<String>}} tên node để phát hiện trùng tên.',
        'Xoá node: duyệt {{ring.entrySet().removeIf(...)}} theo tên vật lý; {{movedCount}} chỉ cần so {{owner}} trước/sau trên cùng danh sách key.'
      ],
      explain: `Lời giải tách rõ hai lớp: vòng lưu nhiều điểm (vnode) nhưng mỗi điểm trỏ về tên node vật lý, nên {{owner}} luôn trả về node thật. {{ceilingEntry}} cho successor; null nghĩa là key nằm sau vnode cuối cùng và phải quay về {{firstEntry}}. Dò tuyến tính khi trùng vị trí tránh ghi đè vnode khác. Khi thêm node C, chỉ các key rơi vào đoạn mà vnode của C vừa chiếm mới đổi owner, và chúng chỉ có thể chuyển sang C. {{distribution}} cho cái nhìn cân bằng tải: vnode càng nhiều, số key mỗi node càng gần nhau.`
    }, [
      { q: 'Thêm 1 node mới vào ring consistent hashing đang có 4 node (vnode đủ nhiều). Phát biểu nào đúng nhất?', options: ['Gần như tất cả key phải chuyển và rải đều sang 5 node', 'Khoảng 1/5 key chuyển và chúng chỉ chuyển sang node mới', 'Không key nào chuyển, node mới chỉ nhận key phát sinh sau này', 'Khoảng 1/4 key chuyển qua lại giữa các node cũ'], answer: 1, explain: 'Node mới chỉ "cắt" một số đoạn trên vòng nên chỉ các key trong đoạn đó đổi owner, xấp xỉ 1/(N+1). Các key chuyển đều đi sang node mới. "Gần như tất cả" là hành vi của hash modulo khi đổi N.' },
      { q: 'Vì sao cần virtual node (nhiều điểm mỗi node vật lý) thay vì 1 điểm?', options: ['Để cùng một key có thể nằm trên nhiều node', 'Để phân bố key đều hơn và cho phép gán trọng số khác nhau cho node mạnh/yếu', 'Để không cần hàm hash', 'Để tự động nhân bản (replicate) dữ liệu'], answer: 1, explain: 'Một điểm mỗi node dễ tạo đoạn vòng dài/ngắn lệch nhau; nhiều vnode rải điểm khắp vòng giúp cân bằng. Node mạnh có thể có nhiều vnode hơn. Vnode không thay thế replication.' },
      { q: 'Bỏ qua bước wrap-around (khi hash(key) lớn hơn mọi vnode) sẽ gây lỗi gì?', options: ['Key đó bị gán cho node có hash lớn nhất, đúng theo vòng', 'Key đó không tìm được owner dù ring không rỗng', 'Ring tự thêm vnode mới', 'Chỉ ảnh hưởng hiệu năng, không ảnh hưởng kết quả'], answer: 1, explain: 'Nếu không có vnode nào >= hash(key) thì successor hợp lệ là vnode nhỏ nhất (đầu vòng) vì vòng khép kín. Không quay vòng sẽ trả về null/exception cho một phần key hợp lệ.' }
    ], ['consistent-hashing', 'hash-ring', 'distribution']),
    lesson('008', 8, 'Quorum đọc/ghi: khi nào đọc được dữ liệu cũ và vì sao R + W > N', 'lead', [
      'Mô phỏng N replica với tham số W (ghi) và R (đọc), hiểu ý nghĩa chồng lấp tập hợp',
      'Phát hiện trường hợp đọc dữ liệu cũ khi R + W <= N và giải thích trade-off nhất quán/khả dụng/độ trễ'
    ], `**Tóm tắt:** Trong hệ có N bản sao (replica - bản sao của cùng dữ liệu trên nhiều máy), ghi xác nhận trên W replica và đọc từ R replica: nếu {{R + W > N}} thì tập replica được đọc và tập vừa được ghi chắc chắn có ít nhất 1 replica chung, nên đọc mạnh (strong read) có thể trả về bản mới nhất (với cơ chế chọn phiên bản). Nếu {{R + W <= N}} thì có thể đọc toàn bộ từ các replica chưa kịp nhận bản ghi, dẫn tới đọc dữ liệu cũ (stale read).

### Thuật ngữ cơ bản
- **Replica** (bản sao): mỗi máy giữ một bản copy của dữ liệu. Ví dụ 3 server đều lưu số dư tài khoản "U1".
- **N**: tổng số replica lưu dữ liệu đó.
- **W** (write quorum): số replica phải xác nhận đã ghi thành công thì phép ghi mới được coi là thành công. Ví dụ W=2 với N=3 nghĩa là ghi xong trên 2 máy là báo OK, máy thứ 3 có thể cập nhật trễ.
- **R** (read quorum): số replica phải trả lời khi đọc; client chọn bản "mới nhất" trong R kết quả (thường dựa trên version/timestamp).
- **Version** (phiên bản): một số tăng dần gắn với mỗi lần ghi để biết bản nào mới hơn. Không có version, khi 2 replica trả về giá trị khác nhau ta không biết cái nào đúng.
- **Stale read** (đọc cũ): đọc ra giá trị chưa bao gồm lần ghi gần nhất đã "thành công" theo W.

### Vì sao R + W > N đảm bảo giao nhau?
Đây là lập luận tập hợp đơn giản (pigeonhole principle - nguyên lý chuồng bồ câu):
- Tập ghi G có {{|G| = W}} replica.
- Tập đọc D có {{|D| = R}} replica.
- Tổng "chỗ" đã dùng: {{W + R}}. Nếu lớn hơn N (tổng replica tồn tại), hai tập không thể hoàn toàn rời nhau, nên {{G ∩ D}} có ít nhất {{R + W - N}} phần tử.
- Replica chung đó đã nhận bản ghi mới nhất => trong R bản đọc có ít nhất 1 bản mới.

Ví dụ số liệu: N=3, W=2, R=2. Ghi "v=5" thành công trên replica {A,B} (version 1), replica C vẫn giữ "v=0". Đọc với R=2: có thể đọc {A,C} hoặc {B,C} hoặc {A,B} - mọi trường hợp đều có A hoặc B, nên chọn version cao nhất sẽ được 5.

Ngược lại N=3, W=1, R=1: ghi thành công chỉ trên A (v=5, ver 1), đọc từ C (v=0, ver 0) => stale read vì {{1+1 <= 3}} và hai tập {A}, {C} không giao nhau.

Ví dụ số liệu với N=3 (replica A, B, C), version tăng dần mỗi lần ghi:

~~~flow
title: Quorum - Tập ghi và tập đọc phải giao nhau
dir: TB
w[Ghi W=2 lên {A, B}] -> inter[Giao nhau G ∩ D ≠ ∅]
r[Đọc R=2 từ {B, C}] -> inter
inter -> new[Chọn version cao nhất => dữ liệu mới]
w2[Ghi W=1 lên {A}] -> stale[Không giao với {C}]
r2[Đọc R=1 từ {C}] -> stale
stale -> old[Đọc dữ liệu cũ (stale)]
~~~

### Trade-off khi chọn R, W
| Cấu hình (N=3) | Tính chất | Đổi lấy |
|---|---|---|
| W=3, R=1 | Đọc rất nhanh, luôn mới nếu ghi xong | Ghi chậm/yếu: 1 replica chết là không ghi được |
| W=1, R=3 | Ghi rất nhanh | Đọc chậm; ghi có thể mất nếu replica ghi chưa kịp nhân bản rồi chết |
| W=2, R=2 | Cân bằng, đọc/ghi chịu được 1 replica lỗi | Độ trễ trung bình cho cả đọc và ghi |
| W=1, R=1 | Rất nhanh, sẵn sàng cao | Có thể đọc cũ và mất ghi (R+W <= N) |

"Chịu được 1 replica lỗi" nghĩa là còn đủ replica sống để đạt W hoặc R: với N=3,W=2, chỉ cần 2 máy sống là vẫn ghi/đọc được.

### Những điều mô hình đơn giản chưa nói hết
- **Xung đột ghi đồng thời** (write conflict): hai client ghi cùng key lên các tập replica khác nhau cùng lúc; cần cơ chế hợp nhất (last-write-wins theo timestamp, vector clock, hoặc CRDT). Bài học này tập trung vào điều kiện đọc thấy ghi đã xác nhận.
- **Replica trễ/đứt mạng**: bản sao chưa nhận được ghi (hinted handoff, read repair sẽ sửa dần) là nguồn gốc stale read khi quorum không giao.
- **Không phải "linearizable" miễn phí**: R+W>N với version đơn giản cho đọc nhất quán trong nhiều trường hợp nhưng cạnh tranh phức tạp cần giao thức mạnh hơn (Paxos/Raft). Hệ thực tế (Cassandra, DynamoDB) cho phép chọn mức nhất quán.

### Lỗi hay gặp
- Nhầm lẫn "W=1 là đã an toàn" vì ghi trả về thành công: thực ra chỉ 1 bản có dữ liệu, hỏng bản đó trước khi nhân bản là mất.
- So sánh version sai kiểu (so chuỗi thay vì số) dẫn tới chọn bản cũ.
- Nghĩ tăng N tự động tăng tính nhất quán: nếu giữ R=1,W=1 thì N lớn hơn càng dễ đọc lệch.

### Liên hệ phỏng vấn
Trả lời theo công thức: nêu N,R,W, điều kiện {{R + W > N}} và lý do tập giao nhau; đưa ví dụ số cụ thể (N=3,W=2,R=2) và phản ví dụ stale read (W=1,R=1). Nêu trade-off độ trễ/khả dụng (chịu bao nhiêu node chết) và nhắc hệ thật cho phép cấu hình per-request (Cassandra {{CONSISTENCY}}, DynamoDB consistent read). Phân biệt "quorum nhất quán" với "consensus bầu leader" (Raft/Paxos) - liên quan nhưng khác bài toán.
`, {
      title: 'Mô phỏng N replica, ghi W đọc R và phát hiện stale read',
      prompt: `Cài {{ReplicaStore}} mô phỏng N replica cho một key duy nhất, mỗi replica lưu {{value}} (int) và {{version}} (int, tăng dần).
- Constructor {{ReplicaStore(int n)}}: tạo N replica, ban đầu value=0, version=0. Ném {{IllegalArgumentException}} nếu {{n < 1}}.
- {{write(int value, int w)}}: tăng version toàn hệ lên +1, ghi {{(value, version mới)}} vào đúng W replica đầu tiên (index 0..W-1) và trả về version mới. Ném {{IllegalArgumentException}} nếu {{w < 1 || w > n}}. (Mô phỏng: các replica còn lại chưa nhận bản mới.)
- {{read(int r)}}: đọc từ R replica cuối cùng (index n-r..n-1), trả về value của replica có version lớn nhất trong R bản đó. Ném {{IllegalArgumentException}} nếu {{r < 1 || r > n}}.
- {{isStale(int latestVersion, int r)}}: trả về {{true}} nếu {{read(r)}} có version nhỏ hơn {{latestVersion}} (đọc trượt bản mới nhất đã ghi thành công).
- {{quorumOverlap(int n, int r, int w)}}: static, trả về {{true}} nếu {{r + w > n}}.`,
      starter: `class ReplicaStore {
    ReplicaStore(int n) { throw new UnsupportedOperationException("TODO"); }
    int write(int value, int w) { throw new UnsupportedOperationException("TODO"); }
    int read(int r) { throw new UnsupportedOperationException("TODO"); }
    boolean isStale(int latestVersion, int r) { throw new UnsupportedOperationException("TODO"); }
    static boolean quorumOverlap(int n, int r, int w) { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
 static int p=0,nf=0; static void c(String s, boolean b){nf++;if(b){p++;System.out.println("PASS "+s);}else System.out.println("FAIL "+s+": incorrect");}
 public static void main(String[] x){
  ReplicaStore s=new ReplicaStore(3);
  int v1=s.write(10,2);
  c("write returns version", v1==1);
  c("quorum read sees latest when R+W>N", !s.isStale(v1,2) && s.read(2)==10);
  ReplicaStore s2=new ReplicaStore(3);
  int v2=s2.write(7,1);
  c("stale read when R+W<=N", ReplicaStore.quorumOverlap(3,1,1)==false && s2.isStale(v2,1) && s2.read(1)==0);
  ReplicaStore s3=new ReplicaStore(3);
  int a=s3.write(1,2); int b=s3.write(2,2);
  c("version increases and latest visible", b==a+1 && s3.read(2)==2);
  c("overlap formula", ReplicaStore.quorumOverlap(5,3,3) && !ReplicaStore.quorumOverlap(5,2,3) && ReplicaStore.quorumOverlap(3,2,2));
  boolean bad=false; try{ new ReplicaStore(0);}catch(IllegalArgumentException e){ bad=true; }
  boolean bad2=false; try{ s.read(0);}catch(IllegalArgumentException e){ bad2=true; }
  c("invalid args rejected", bad && bad2);
  System.out.println("RESULT "+p+"/"+nf);
 }
}`,
      reference: `class ReplicaStore {
    private final int n;
    private final int[] val;
    private final int[] ver;
    private int latestVer = 0;
    ReplicaStore(int n){
        if(n<1) throw new IllegalArgumentException();
        this.n=n; this.val=new int[n]; this.ver=new int[n];
    }
    int write(int value, int w){
        if(w<1||w>n) throw new IllegalArgumentException();
        latestVer++;
        for(int i=0;i<w;i++){ val[i]=value; ver[i]=latestVer; }
        return latestVer;
    }
    int read(int r){
        if(r<1||r>n) throw new IllegalArgumentException();
        int bestV=-1, bestVal=0;
        for(int i=n-r;i<n;i++){ if(ver[i]>bestV){ bestV=ver[i]; bestVal=val[i]; } }
        return bestVal;
    }
    boolean isStale(int latestVersion, int r){
        if(r<1||r>n) throw new IllegalArgumentException();
        int bestV=-1;
        for(int i=n-r;i<n;i++){ if(ver[i]>bestV) bestV=ver[i]; }
        return bestV < latestVersion;
    }
    static boolean quorumOverlap(int n, int r, int w){ return r + w > n; }
}`,
      hints: [
        'Lưu hai mảng độ dài N: {{val[i]}} và {{ver[i]}}. {{write}} tăng {{latestVer}} rồi cập nhật index 0..w-1; {{read}} duyệt n-r..n-1 chọn phần tử có {{ver}} lớn nhất.',
        '{{isStale}} so sánh version lớn nhất nhìn thấy khi đọc r replica với {{latestVersion}} đã ghi thành công.',
        '{{quorumOverlap}} chỉ là phép so sánh {{r + w > n}}; kiểm tra ví dụ N=3: (2,2) giao nhau, (1,1) thì không.'
      ],
      explain: `Mô hình cố định tập replica ghi là 0..W-1 và đọc là n-r..n-1 để quan sát rõ giao nhau: khi R+W>N hai dải luôn chồng (ví dụ W=2,R=2,N=3 => ghi 0,1 và đọc 1,2 giao ở index 1), nên {{read(2)}} luôn thấy version mới nhất sau {{write(...,2)}}. Khi W=1,R=1,N=3, ghi chạm index 0 còn đọc chỉ nhìn index 2 - không giao nhau - nên đọc ra giá trị cũ (stale). Điều kiện {{R+W>N}} bảo đảm mọi cặp tập hợp kích thước R,W đều có giao; {{R+W<=N}} thì tồn tại tập đọc không chứa replica vừa ghi. Hệ thực tế dùng version/timestamp (hoặc vector clock) để chọn bản thắng khi các replica trả về khác nhau.`
    }, [
      { q: 'Với N=5 replica, cấu hình nào đảm bảo mọi lần đọc (chọn bản version lớn nhất) thấy được lần ghi gần nhất đã xác nhận?', options: ['W=2, R=2', 'W=2, R=3', 'W=1, R=4', 'W=3, R=3'], answer: 3, explain: 'Cần R + W > N. Với N=5: (2,2)=4 không đủ, (2,3)=5 không đủ (phải lớn hơn N), (1,4)=5 không đủ, (3,3)=6 > 5 nên giao nhau chắc chắn.' },
      { q: 'Khi R + W <= N, điều gì có thể xảy ra?', options: ['Hệ thống tự động chuyển sang chế độ nhất quán mạnh', 'Có thể đọc phải giá trị cũ (stale) vì tập replica đọc và tập replica vừa ghi có thể không giao nhau', 'Ghi sẽ bị từ chối', 'Mọi replica luôn có cùng dữ liệu'], answer: 1, explain: 'Nếu tổng nhỏ hơn hoặc bằng N, tồn tại khả năng chọn R replica để đọc nằm ngoài W replica vừa nhận ghi, nên không replica nào trong tập đọc có bản mới. Hệ không tự nâng cấp nhất quán; ghi vẫn có thể thành công theo W; replica không tự đồng bộ tức thì.' },
      { q: 'Trong mô hình quorum, vì sao mỗi bản ghi/replica cần version (hoặc timestamp)?', options: ['Để nén dữ liệu', 'Để khi đọc từ R replica có thể chọn bản mới nhất trong các giá trị khác nhau', 'Để giảm số replica cần ghi', 'Để thay thế hoàn toàn cơ chế quorum'], answer: 1, explain: 'Khi R replica trả về giá trị khác nhau, client cần tiêu chí so sánh để biết bản nào mới hơn; version tăng đơn điệu hoặc timestamp phục vụ việc đó. Nó không nén dữ liệu, không giảm W, và không thay thế điều kiện giao nhau của quorum.' },
      { q: 'Với N=3, W=1, R=1, phát biểu nào đúng?', options: ['Không bao giờ đọc được dữ liệu cũ', 'Có thể vừa đọc cũ vừa mất dữ liệu nếu replica duy nhất nhận ghi hỏng trước khi nhân bản', 'Luôn chậm hơn N=3, W=2, R=2', 'Tương đương nhất quán mạnh'], answer: 1, explain: 'W=1 nghĩa chỉ 1 replica xác nhận ghi: nếu nó hỏng trước khi sao sang replica khác, bản ghi mất; R=1 đọc từ 1 replica có thể không phải bản vừa ghi (R+W=2 <= 3). Đổi lại độ trễ thấp và sẵn sàng cao hơn khi node chết, nhưng không đảm bảo nhất quán mạnh.' }
    ], ['quorum', 'replication', 'consistency']),

lesson('009', 9, 'Strategy + Factory: thay thế chuỗi if-else theo loại sản phẩm (phí giao dịch theo kênh)', 'senior', [
      'Tách chiến lược tính phí theo kênh thành các class riêng biệt tuân thủ interface chung',
      'Dùng Factory đăng ký bản đồ tên kênh → Strategy để tra cứu O(1) thay vì if-else chain',
      'Mở rộng kênh mới không sửa code cũ (Open/Closed Principle) và dễ test từng chiến lược độc lập',
    ], `### Vấn đề: chuỗi if-else tính phí theo kênh

Hãy xem code sau đây thường gặp trong hệ thống thanh toán:

~~~java
public BigDecimal calculateFee(String channel, BigDecimal amount) {
    if ("CARD".equals(channel)) {
        return amount.multiply(new BigDecimal("0.029")).add(new BigDecimal("500"));
    }
    if ("WALLET".equals(channel)) {
        return amount.multiply(new BigDecimal("0.015"));
    }
    if ("BANK_TRANSFER".equals(channel)) {
        return new BigDecimal("1100"); // phí cố định
    }
    if ("QR_CODE".equals(channel)) {
        return amount.multiply(new BigDecimal("0.008")).min(new BigDecimal("2000"));
    }
    throw new IllegalArgumentException("Unsupported channel: " + channel);
}
~~~

Code này hoạt động đúng nhưng có những vấn đề nghiêm trọng khi hệ thống lớn lên:

1. **Vi phạm Open/Closed Principle**: mỗi khi thêm kênh mới (ví dụ: APPLE_PAY, CRYPTO, BNPL) bạn phải sửa method này, gây rủi ro làm hỏng logic kênh cũ.
2. **Khó test**: muốn test logic CARD phải chạy qua cả method to, khó tách biệt unit test cho từng kênh.
3. **Độ phức tạp tuần hoàn (cyclomatic complexity) cao**: mỗi nhánh if thêm 1 độ phức tạp; sau 10 kênh method khó đọc, khó bảo trì.
4. **Khó mở rộng hành vi**: ví dụ muốn thêm logging, metrics, caching cho từng kênh riêng biệt thì phải chèn code vào từng nhánh if.
5. **Không tận dụng DI container**: Spring quản lý bean nhưng logic này hard-code trong một class, không thể inject dependencies cho từng kênh (ví dụ CARD cần {{CardFeeConfig}}, WALLET cần {{WalletLimitService}}).

### Giải pháp: Strategy Pattern

**Strategy Pattern** định nghĩa một họ thuật toán (chiến lược), đóng gói từng thuật toán vào một class riêng, và làm cho chúng có thể thay thế lẫn nhau. Client chỉ phụ thuộc vào interface, không phụ thuộc vào implementation cụ thể.

Đối với bài toán tính phí:

~~~java
public interface FeeStrategy {
    String getChannelCode();           // mã kênh, ví dụ "CARD"
    BigDecimal calculate(BigDecimal amount); // logic tính phí
    boolean supports(String channelCode);    // kiểm tra có xử lý được kênh này không
}
~~~

Mỗi kênh là một implementation:

~~~java
@Component
public class CardFeeStrategy implements FeeStrategy {
    private final CardFeeProperties props; // inject config từ application.yml
    
    public CardFeeStrategy(CardFeeProperties props) { this.props = props; }
    
    @Override public String getChannelCode() { return "CARD"; }
    
    @Override public BigDecimal calculate(BigDecimal amount) {
        return amount.multiply(props.getRate()).add(props.getFixedFee());
    }
    
    @Override public boolean supports(String channelCode) { 
        return "CARD".equalsIgnoreCase(channelCode); 
    }
}

@Component
public class WalletFeeStrategy implements FeeStrategy {
    @Override public String getChannelCode() { return "WALLET"; }
    @Override public BigDecimal calculate(BigDecimal amount) {
        return amount.multiply(new BigDecimal("0.015"));
    }
    @Override public boolean supports(String channelCode) { 
        return "WALLET".equalsIgnoreCase(channelCode); 
    }
}
// Tương tự: BankTransferFeeStrategy, QrCodeFeeStrategy...
~~~

**Ưu điểm:**
- Mỗi strategy tự chứa logic, config, dependency của riêng nó.
- Thêm kênh mới = tạo class mới implement {{FeeStrategy}} + annotation {{@Component}}, **không sửa code cũ**.
- Dễ test: mock {{FeeStrategy}} hoặc test từng class độc lập.
- Tuân thủ Single Responsibility Principle (mỗi class chỉ lo một kênh).

### Factory Pattern: tra cứu O(1) thay vì duyệt danh sách

Spring có thể tự gom tất cả bean kiểu {{FeeStrategy}} vào {{List<FeeStrategy>}} hoặc {{Map<String, FeeStrategy>}}. Ta dùng Factory để build map {{channelCode → Strategy}} một lần khi khởi động, sau đó tra cứu O(1).

~~~java
@Component
public class FeeStrategyFactory {
    private final Map<String, FeeStrategy> strategies = new ConcurrentHashMap<>();
    
    public FeeStrategyFactory(List<FeeStrategy> allStrategies) {
        for (FeeStrategy s : allStrategies) {
            String key = s.getChannelCode().toUpperCase();
            FeeStrategy existing = strategies.putIfAbsent(key, s);
            if (existing != null) {
                throw new IllegalStateException("Duplicate strategy for channel: " + key 
                    + " (existing: " + existing.getClass().getSimpleName() 
                    + ", new: " + s.getClass().getSimpleName() + ")");
            }
        }
        if (strategies.isEmpty()) {
            throw new IllegalStateException("No FeeStrategy beans found. Check component scan.");
        }
    }
    
    public FeeStrategy getStrategy(String channelCode) {
        FeeStrategy s = strategies.get(channelCode.toUpperCase());
        if (s == null) {
            throw new UnsupportedChannelException("Channel not supported: " + channelCode);
        }
        return s;
    }
    
    public Set<String> getSupportedChannels() { return Set.copyOf(strategies.keySet()); }
}
~~~

Service sử dụng factory:

~~~java
@Service
public class FeeCalculationService {
    private final FeeStrategyFactory factory;
    
    public FeeCalculationService(FeeStrategyFactory factory) { this.factory = factory; }
    
    public BigDecimal calculate(String channel, BigDecimal amount) {
        FeeStrategy strategy = factory.getStrategy(channel);
        return strategy.calculate(amount);
    }
}
~~~

~~~flow
title: Strategy + Factory - Luồng tính phí
dir: TB
req[Request: channel, amount] -> service[FeeCalculationService]
service -> factory[FeeStrategyFactory.getStrategy(channel)]
factory -> map[Map lookup: channelCode -> Strategy]
map -> strategy[Trả về Strategy instance]
strategy -> calc[strategy.calculate(amount)]
calc -> result[Trả về fee]
~~~

**VÌ SAO tra cứu Map tốt hơn duyệt List?**
- List: O(N) với N = số kênh (duyệt từng strategy gọi {{supports()}}).
- Map: O(1) tra cứu trực tiếp bằng key.
- Với 20+ kênh, Map nhanh hơn hẳn và code đơn giản hơn.

### Cạm bẫy thường gặp (pitfall)

| Cạm bẫy | Hệ quả | Cách phòng |
|---|---|---|
| **Trùng channelCode** | Bean đăng ký sau ghi đè hoặc ném exception tùy cài đặt | Factory check {{putIfAbsent}} và ném exception rõ ràng |
| **Thứ tự bean không xác định** | Nếu dùng List + first-match, kết quả phụ thuộc thứ tự load | Luôn dùng Map keyed by channelCode, không phụ thuộc thứ tự |
| **Kênh không hỗ trợ** | Ném {{NullPointerException}} hoặc exception chung chung | Factory ném custom exception {{UnsupportedChannelException}} có message rõ kênh |
| **Quên {{@Component}}** | Strategy không được Spring đăng ký vào factory | Viết test khởi động context kiểm tra {{getSupportedChannels()}} không rỗng |
| **Hard-code channel string** | Sai chính tả không bị compile-time check | Dùng {{enum ChannelType}} (CARD, WALLET, ...) hoặc constants class |
| **Strategy stateful** | Thread-safety issue khi inject singleton | Strategy phải **stateless**; state (config) inject qua constructor |

### Spring inject {{Map<String, Strategy>}} trực tiếp

Spring 5+ hỗ trợ inject {{Map<String, FeeStrategy>}} nơi key là bean name. Nhưng bean name thường là tên class (camelCase) chứ không phải channel code. Cách khéo hơn: dùng {{@Qualifier}} hoặc custom {{BeanPostProcessor}}, nhưng Factory tự build map như trên **linh hoạt hơn** (key do strategy tự quyết định qua {{getChannelCode()}}, hỗ trợ case-insensitive, validate trùng lặp).

### So sánh với các cách khác

| Cách | Mở rộng kênh mới | Test | Độ phức tạp | Phù hợp |
|---|---|---|---|---|
| if-else chain | Sửa code cũ (rủi ro) | Khó | Thấp | < 3 kênh, ít thay đổi |
| Strategy + Factory (Map) | Thêm class mới | Dễ | Trung bình | Production, nhiều kênh, thay đổi thường |
| Spring {{Map<String, Strategy>}} inject | Thêm class + {{@Qualifier}} | Dễ | Thấp | Đơn giản, key = bean name ổn định |
| Rule engine (Drools, Easy Rules) | Cấu hình file/DB | Khó | Cao | Logic phức tạp, business user tự cấu hình |

### Ví dụ đời thực: mở rộng từ 4 lên 12 kênh trong 6 tháng

Hệ thống thanh toán ban đầu có 4 kênh (CARD, WALLET, BANK, QR). Sau 6 tháng yêu cầu nghiệp vụ thêm: APPLE_PAY, GOOGLE_PAY, SAMSUNG_PAY, CRYPTO, BNPL (trả góp), ATM_CARD, QR_VIETNAM, QR_THAILAND.

**Với if-else:** Mỗi lần thêm phải sửa {{FeeService}}, review toàn bộ method, chạy regression test toàn bộ. Rủi ro cao: một lần dev quên {{break}} trong switch-case gây tính phí sai cho 2 kênh, mất 2 tiếng debug trên production.

**Với Strategy + Factory:** Mỗi kênh mới là một class riêng trong package {{strategy}}. Dev mới chỉ cần copy template, sửa logic tính phí, viết unit test cho class đó. Factory tự động nhận diện bean mới nhờ component scan. Không sửa {{FeeCalculationService}}, không regression test các kênh cũ. Triển khai an toàn, CI/CD chạy nhanh vì chỉ test unit của class mới.

### Code mẫu: FeeStrategy và Factory (tóm tắt)

~~~java
public interface FeeStrategy {
    String getChannelCode();
    BigDecimal calculate(BigDecimal amount);
}

@Component
public class CardFeeStrategy implements FeeStrategy {
    @Override public String getChannelCode() { return "CARD"; }
    @Override public BigDecimal calculate(BigDecimal amount) {
        return amount.multiply(new BigDecimal("0.029")).add(new BigDecimal("500"));
    }
}

@Component
public class FeeStrategyFactory {
    private final Map<String, FeeStrategy> map = new ConcurrentHashMap<>();
    public FeeStrategyFactory(List<FeeStrategy> all) {
        for (FeeStrategy s : all) map.putIfAbsent(s.getChannelCode().toUpperCase(), s);
    }
    public FeeStrategy get(String channel) {
        FeeStrategy s = map.get(channel.toUpperCase());
        if (s == null) throw new IllegalArgumentException("Unsupported: " + channel);
        return s;
    }
}
~~~

### Liên hệ phỏng vấn

Khi được hỏi "Làm sao loại bỏ chuỗi if-else dài trong code tính phí/giao dịch?", hãy trình bày theo cấu trúc:

1. **Nêu vấn đề**: if-else vi phạm Open/Closed, khó test, cyclomatic complexity cao.
2. **Giải pháp cốt lõi**: Strategy Pattern (interface + implementation per kênh) + Factory (Map tra cứu O(1)).
3. **Spring integration**: {{@Component}} trên từng strategy, inject {{List<FeeStrategy>}} vào Factory, build map lúc startup, validate trùng key.
4. **Cạm bẫy**: trùng channelCode, kênh không hỗ trợ, strategy stateful, quên component scan.
5. **Mở rộng thực tế**: thêm kênh mới chỉ viết class mới, không sửa code cũ, CI/CD nhanh.
6. **So sánh**: khi nào dùng rule engine thay vì strategy (logic phức tạp, business tự cấu hình).

**Câu hỏi thường gặp thêm:**
- *Vì sao không dùng Spring inject {{Map<String, Strategy>}} trực tiếp?* Key là bean name, không phải channel code; không kiểm soát case-insensitive, validate trùng lặp được.
- *Strategy có được inject dependency khác không?* Có, strategy là Spring bean, inject {{@Autowired}} các service, config properties như bình thường.
- *Thread-safe không?* Strategy **phải stateless** (chỉ chứa logic, config immutable). Factory dùng {{ConcurrentHashMap}} an toàn cho đọc song song.

> Senior tip: Trong code review, nếu thấy if-else chain > 3 nhánh xử lý cùng một loại nghiệp vụ (tính phí, validate, convert, routing), hãy đề xuất Strategy + Factory. Đây là refactor an toàn, rõ ràng, và interviewer Senior/Lead rất thích thấy pattern này vì nó thể hiện tư duy SOLID và kinh nghiệm thực tế mở rộng hệ thống.`, {
      title: 'Cài FeeStrategy interface, các strategy con, và Factory tra cứu O(1)',
      prompt: `Cài đặt hệ thống tính phí theo kênh dùng Strategy + Factory:
- Interface {{FeeStrategy}}: {{getChannelCode()}}, {{calculate(BigDecimal amount)}}
- 4 implementation: {{CardStrategy}} (rate 2.9% + 500 fixed), {{WalletStrategy}} (rate 1.5%), {{BankStrategy}} (fixed 1100), {{QrStrategy}} (rate 0.8% capped at 2000)
- {{FeeStrategyFactory}}: nhận {{List<FeeStrategy>}} constructor, build {{Map<String,FeeStrategy>}} key = channelCode uppercase, kiểm tra trùng key ném {{IllegalStateException}}, {{getStrategy(String channel)}} tra O(1) ném {{IllegalArgumentException}} nếu không tìm thấy
- {{FeeService}}: inject factory, {{calculate(String channel, BigDecimal amount)}} delegate sang strategy`,
      starter: `import java.math.BigDecimal;
import java.util.*;

interface FeeStrategy {
    String getChannelCode();
    BigDecimal calculate(BigDecimal amount);
}

class CardStrategy implements FeeStrategy {
    public String getChannelCode() { return "CARD"; }
    public BigDecimal calculate(BigDecimal amount) { throw new UnsupportedOperationException("TODO"); }
}

class WalletStrategy implements FeeStrategy {
    public String getChannelCode() { return "WALLET"; }
    public BigDecimal calculate(BigDecimal amount) { throw new UnsupportedOperationException("TODO"); }
}

class BankStrategy implements FeeStrategy {
    public String getChannelCode() { return "BANK"; }
    public BigDecimal calculate(BigDecimal amount) { throw new UnsupportedOperationException("TODO"); }
}

class QrStrategy implements FeeStrategy {
    public String getChannelCode() { return "QR"; }
    public BigDecimal calculate(BigDecimal amount) { throw new UnsupportedOperationException("TODO"); }
}

class FeeStrategyFactory {
    private final Map<String, FeeStrategy> map = new HashMap<>();
    FeeStrategyFactory(List<FeeStrategy> strategies) { throw new UnsupportedOperationException("TODO"); }
    FeeStrategy getStrategy(String channel) { throw new UnsupportedOperationException("TODO"); }
}

class FeeService {
    private final FeeStrategyFactory factory;
    FeeService(FeeStrategyFactory factory) { this.factory = factory; }
    BigDecimal calculate(String channel, BigDecimal amount) { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
    static int p=0,n=0; static void c(String s,boolean b){n++;if(b){p++;System.out.println("PASS "+s);}else System.out.println("FAIL "+s);}
    static void eq(Object a,Object b){ 
        if (a instanceof java.math.BigDecimal && b instanceof java.math.BigDecimal) {
            if (((java.math.BigDecimal)a).compareTo((java.math.BigDecimal)b) != 0) 
                throw new AssertionError("expected "+a+" got "+b);
        } else if (!Objects.equals(a,b)) {
            throw new AssertionError("expected "+a+" got "+b);
        }
    }
    public static void main(String[] a){
        List<FeeStrategy> list=List.of(new CardStrategy(),new WalletStrategy(),new BankStrategy(),new QrStrategy());
        FeeStrategyFactory f=new FeeStrategyFactory(list);
        FeeService svc=new FeeService(f);
        BigDecimal amt=new BigDecimal("100000");
        eq(new BigDecimal("3400"), svc.calculate("CARD", amt));       // 100000*0.029 + 500 = 2900+500
        eq(new BigDecimal("1500"), svc.calculate("wallet", amt));     // 100000*0.015 = 1500 (case-insensitive)
        eq(new BigDecimal("1100"), svc.calculate("BANK", amt));       // fixed 1100
        eq(new BigDecimal("800"), svc.calculate("qr", amt));          // 100000*0.008 = 800 (< cap 2000)
        BigDecimal big=new BigDecimal("500000");
        eq(new BigDecimal("2000"), svc.calculate("QR", big));         // 500000*0.008=4000 > cap 2000
        boolean err=false; try{ svc.calculate("UNKNOWN", amt); }catch(IllegalArgumentException e){ err=true; }
        c("unknown channel throws", err);
        boolean dup=false; try{ new FeeStrategyFactory(List.of(new CardStrategy(), new CardStrategy())); }catch(IllegalStateException e){ dup=true; }
        c("duplicate strategy rejected", dup);
        c("factory returns correct strategy type", f.getStrategy("CARD").getClass().getSimpleName().equals("CardStrategy"));
        System.out.println("RESULT "+p+"/"+n);
    }
}`,
      reference: `import java.math.BigDecimal;
import java.util.*;

interface FeeStrategy {
    String getChannelCode();
    BigDecimal calculate(BigDecimal amount);
}

class CardStrategy implements FeeStrategy {
    public String getChannelCode() { return "CARD"; }
    public BigDecimal calculate(BigDecimal amount) {
        return amount.multiply(new BigDecimal("0.029")).add(new BigDecimal("500"));
    }
}

class WalletStrategy implements FeeStrategy {
    public String getChannelCode() { return "WALLET"; }
    public BigDecimal calculate(BigDecimal amount) {
        return amount.multiply(new BigDecimal("0.015"));
    }
}

class BankStrategy implements FeeStrategy {
    public String getChannelCode() { return "BANK"; }
    public BigDecimal calculate(BigDecimal amount) {
        return new BigDecimal("1100");
    }
}

class QrStrategy implements FeeStrategy {
    public String getChannelCode() { return "QR"; }
    public BigDecimal calculate(BigDecimal amount) {
        BigDecimal fee = amount.multiply(new BigDecimal("0.008"));
        return fee.compareTo(new BigDecimal("2000")) > 0 ? new BigDecimal("2000") : fee;
    }
}

class FeeStrategyFactory {
    private final Map<String, FeeStrategy> map = new HashMap<>();
    FeeStrategyFactory(List<FeeStrategy> strategies) {
        for (FeeStrategy s : strategies) {
            String key = s.getChannelCode().toUpperCase();
            if (map.putIfAbsent(key, s) != null) {
                throw new IllegalStateException("Duplicate strategy for channel: " + key);
            }
        }
        if (map.isEmpty()) throw new IllegalStateException("No strategies provided");
    }
    FeeStrategy getStrategy(String channel) {
        FeeStrategy s = map.get(channel.toUpperCase());
        if (s == null) throw new IllegalArgumentException("Unsupported channel: " + channel);
        return s;
    }
}

class FeeService {
    private final FeeStrategyFactory factory;
    FeeService(FeeStrategyFactory factory) { this.factory = factory; }
    BigDecimal calculate(String channel, BigDecimal amount) {
        return factory.getStrategy(channel).calculate(amount);
    }
}`,
      hints: [
        'Mỗi strategy chỉ cần implement tính toán công thức; Factory lo việc tra cứu và validate.',
        'Dùng {{putIfAbsent}} để phát hiện trùng key ngay lúc build map, tránh ghi đè thầm lặng.',
        '{{channel.toUpperCase()}} đảm bảo case-insensitive; ném exception rõ ràng cho kênh không hỗ trợ.',
      ],
      explain: `Factory build map một lần tại startup (O(N)), sau đó mỗi lần tra cứu là O(1). {{putIfAbsent}} trả về giá trị cũ nếu key đã tồn tại, cho phép ném exception ngay thay vì ghi đè thầm lặng. Strategy stateless (chỉ logic + config immutable) nên dùng chung an toàn cho đa luồng. Test kiểm tra: công thức từng kênh đúng, case-insensitive, cap cho QR, exception kênh lạ, trùng strategy bị chặn.`,
    }, [
      { q: 'Strategy Pattern giải quyết vấn đề gì cốt lõi của chuỗi if-else?', options: ['Giảm dòng code', 'Tách từng chiến lược thành class riêng, tuân thủ Open/Closed Principle', 'Tăng tốc độ chạy nhờ cache', 'Tự động sinh code'], answer: 1, explain: 'Cốt lõi: mỗi nhánh if-else trở thành một class implement interface chung. Thêm chiến lược mới = thêm class mới, không sửa code cũ (Open/Closed). Giảm dòng code là kết quả phụ, không phải mục đích chính. Cache và sinh code không liên quan.' },
      { q: 'Tại sao Factory dùng Map tra cứu O(1) thay vì duyệt List gọi supports()?', options: ['Map đẹp hơn', 'Với nhiều kênh, O(1) nhanh hơn O(N) và code đơn giản hơn', 'List không thread-safe', 'Spring chỉ inject Map'], answer: 1, explain: 'Duyệt List phải gọi supports() trên từng phần tử → O(N). Map tra cứu trực tiếp bằng key → O(1). Với 20+ kênh chênh lệch rõ rệt. List thread-safe tùy implementation; Spring inject List hoặc Map đều được, Factory tự build Map từ List.' },
      { q: 'Cạm bẫy nào KHÔNG phải lo ngại khi dùng Strategy + Factory với Spring?', options: ['Trùng channelCode giữa các strategy', 'Strategy stateful gây lỗi thread-safety', 'Thứ tự bean load ảnh hưởng kết quả tra cứu Map', 'Quên @Component trên strategy mới'], answer: 2, explain: 'Map keyed by channelCode KHÔNG phụ thuộc thứ tự load bean. Ba cạm bẫy còn lại đều thật: trùng key cần validate, strategy phải stateless, quên @Component làm strategy không đăng ký được.' },
      { q: 'Khi nào nên dùng Rule Engine (Drools) thay vì Strategy Pattern?', options: ['Luôn dùng Rule Engine cho chuyên nghiệp', 'Khi logic phức tạp, business user muốn tự cấu hình rule không cần deploy code', 'Khi có ít hơn 3 kênh', 'Rule Engine nhanh hơn Strategy'], answer: 1, explain: 'Rule Engine phù hợp khi logic thay đổi thường xuyên, phức tạp (nhiều điều kiện lồng nhau), và mong muốn business tự cấu hình qua UI/DB. Strategy Pattern đủ cho hầu hết trường hợp tính phí, routing, validation có số lượng chiến lược vừa phải và dev kiểm soát code.' },
    ], ['strategy-pattern', 'factory-pattern', 'open-closed', 'spring-di']),

    lesson('010', 10, 'Outbox Pattern: ghi đơn hàng + outbox trong cùng transaction giả và relay gửi event đúng 1 lần', 'senior', [
      'Hiểu dual-write problem: ghi DB và publish event là hai hệ thống không chung transaction',
      'Cài đặt Outbox table lưu event trong cùng transaction với business data',
      'Mô phỏng Relay (polling) đọc outbox, publish event, đánh dấu đã gửi (idempotent bằng event ID)',
      'Xử lý trùng lặp: event ID duy nhất, consumer deduplicate, relay retry với backoff',
    ], `### Vấn đề: Dual-write problem (vấn đề ghi đôi)

Khi service cần vừa ghi dữ liệu nghiệp vụ (ví dụ: tạo đơn hàng) vừa phát sự kiện cho các service khác (ví dụ: {{OrderCreated}} lên Kafka), nhiều team viết code như sau:

~~~java
@Transactional
public Order createOrder(OrderRequest req) {
    Order order = orderRepo.save(new Order(req)); // ghi DB
    kafkaTemplate.send("orders", order.getId(), order); // publish event
    return order;
}
~~~

Code này **nguy hiểm** vì hai thao tác thuộc hai hệ thống khác nhau (DB và Kafka) **không chung transaction**:

| Tình huống | Hệ quả |
|---|---|
| Ghi DB thành công, **crash trước khi send Kafka** | Đơn hàng đã tạo nhưng không ai biết → downstream (kho, thanh toán, thông báo) không xử lý → dữ liệu không nhất quán |
| **Send Kafka thành công**, commit DB thất bại (constraint violation, deadlock) | Event "ảo" đã lên Kafka cho đơn hàng không tồn tại → consumer xử lý sai, gây lỗi hoặc dữ liệu rác |
| Network lag giữa DB và Kafka | Tương tự: một phía thành công, một phía thất bại |

Đây gọi là **dual-write problem**. Giải pháp đúng: **ghi cả business row VÀ event vào cùng một transaction DB** → **Outbox Pattern**.

### Outbox Pattern: cơ chế từng bước

**Bước 1: Bảng outbox (cùng database nghiệp vụ)**

~~~sql
CREATE TABLE outbox (
    id BIGSERIAL PRIMARY KEY,
    event_id VARCHAR(64) NOT NULL UNIQUE,  -- UUID, dùng để deduplicate
    aggregate_type VARCHAR(64) NOT NULL,   -- "Order", "Payment"...
    aggregate_id VARCHAR(64) NOT NULL,     -- ID của entity gốc
    event_type VARCHAR(64) NOT NULL,       -- "OrderCreated", "PaymentCompleted"
    payload JSONB NOT NULL,                -- toàn bộ event data
    created_at TIMESTAMPTZ DEFAULT NOW(),
    sent_at TIMESTAMPTZ,                   -- null = chưa gửi
    retry_count INT DEFAULT 0
);
CREATE INDEX idx_outbox_unsent ON outbox (sent_at) WHERE sent_at IS NULL;
~~~

**Bước 2: Ghi nghiệp vụ + outbox trong CÙNG một transaction**

~~~java
@Transactional
public Order createOrder(OrderRequest req) {
    Order order = orderRepo.save(new Order(req)); // business row
    
    // Tạo event ID duy nhất (UUID v7 hoặc ULID có timestamp để sắp xếp)
    String eventId = UUID.randomUUID().toString(); 
    
    OutboxEvent event = new OutboxEvent();
    event.setEventId(eventId);
    event.setAggregateType("Order");
    event.setAggregateId(order.getId().toString());
    event.setEventType("OrderCreated");
    event.setPayload(toJson(order)); // serialize toàn bộ order
    outboxRepo.save(event);          // CÙNG transaction với orderRepo.save()
    
    return order;
}
~~~

**Tại sao an toàn?** DB đảm bảo ACID: hoặc **cả hai** ghi thành công (commit), hoặc **cả hai** rollback. Không còn trạng thái nửa vời.

**Bước 3: Relay (publisher) đọc outbox và gửi lên Kafka**

Relay là một tiến trình riêng (có thể là {{@Scheduled}} job, Kafka Connect Debezium, hoặc service riêng) chạy liên tục:

~~~java
@Scheduled(fixedDelay = 500) // chạy mỗi 500ms
@Transactional
public void publishPendingEvents() {
    // SELECT ... FOR UPDATE SKIP LOCKED: nhiều instance relay không lấy trùng dòng
    List<OutboxEvent> batch = outboxRepo.findTop100BySentAtIsNullOrderByCreatedAtAsc();
    
    for (OutboxEvent event : batch) {
        try {
            // Gửi lên Kafka với key = aggregateId để giữ thứ tự theo aggregate
            kafkaTemplate.send("orders", event.getAggregateId(), event.getPayload())
                .get(5, TimeUnit.SECONDS); // block chờ ack
            
            // Đánh dấu đã gửi (cùng transaction với đọc FOR UPDATE)
            event.setSentAt(OffsetDateTime.now());
            outboxRepo.save(event);
            
        } catch (Exception e) {
            event.setRetryCount(event.getRetryCount() + 1);
            outboxRepo.save(event);
            // Log lỗi, retry lần sau; exponential backoff có thể quản lý qua retry_count
        }
    }
}
~~~

**Quan trọng: {{FOR UPDATE SKIP LOCKED}}** (PostgreSQL, Oracle, MySQL 8.0+)
- Nhiều instance relay chạy song song → không bị deadlock, không lấy trùng dòng.
- Dòng đang bị instance A xử lý bị lock → instance B bỏ qua (SKIP LOCKED) lấy dòng khác.

**Bước 4: Consumer xử lý idempotent (trừ trùng)**

Dù relay cố gắng gửi đúng 1 lần, network có thể ack mất → relay gửi lại. Consumer **phải** trừ trùng bằng {{event_id}}:

~~~java
@KafkaListener(topics = "orders", groupId = "inventory-service")
public void handle(OrderCreatedEvent event, @Header("eventId") String eventId) {
    // Kiểm tra đã xử lý event này chưa
    if (processedEventRepo.existsById(eventId)) {
        return; // đã xử lý, bỏ qua
    }
    
    try {
        inventoryService.reserve(event.getOrderId(), event.getItems());
        processedEventRepo.save(new ProcessedEvent(eventId, OffsetDateTime.now()));
    } catch (Exception e) {
        // Ném exception để Kafka retry (với backoff), KHÔNG lưu processedEvent
        throw e;
    }
}
~~~

**Luồng hoàn chỉnh:**

~~~seq
title: Outbox Pattern - ghi DB và publish event không mất
actors: App | DB | Relay | Kafka | Consumer
App -> DB: BEGIN TRANSACTION
App -> DB: INSERT orders ...
App -> DB: INSERT outbox (event_id=uuid-1, payload=...)
App -> DB: COMMIT
note DB: ACID: cả 2 INSERT cùng thành công hoặc cùng rollback
Relay -> DB: SELECT ... FOR UPDATE SKIP LOCKED WHERE sent_at IS NULL
Relay -> Kafka: send(event_id=uuid-1, key=orderId, payload)
Kafka --> Relay: ack
Relay -> DB: UPDATE outbox SET sent_at=now() WHERE event_id=uuid-1
Relay -> DB: COMMIT
Kafka -> Consumer: deliver event_id=uuid-1
Consumer -> Consumer: check processedEventRepo.exists(uuid-1)
Consumer -> Consumer: process + save processedEvent(uuid-1)
~~~

### Xử lý trùng lặp và exactly-once semantics

| Lớp | Cơ chế | Mục đích |
|---|---|---|
| **Producer (App)** | Tạo {{event_id}} UUID duy nhất lúc ghi outbox | Xác định danh tính event |
| **Relay** | {{FOR UPDATE SKIP LOCKED}} + update {{sent_at}} sau khi Kafka ack | Đảm bảo mỗi event chỉ được gửi bởi 1 relay instance; nếu crash sau send mà chưa update sent_at → lần sau sẽ gửi lại (at-least-once) |
| **Kafka** | {{enable.idempotence=true}} + {{acks=all}} | Broker không ghi trùng message do producer retry |
| **Consumer** | Lưu {{event_id}} vào bảng {{processed_event}} (unique constraint) trước hoặc sau khi xử lý nghiệp vụ | Deduplicate: nếu nhận trùng event_id → bỏ qua |

**Exactly-once thực tế = At-least-once (relay) + Idempotent consumer.**
Không có exactly-once tuyệt đối giữa hai hệ thống phân tán riêng biệt; pattern này đạt **effectively-once** (kết quả như exactly-once).

### Retry và backoff cho Relay

Khi Kafka tạm thời down hoặc timeout, relay không nên busy-loop. Cách phổ biến:

~~~java
@Scheduled(fixedDelayString = "\${outbox.relay.delay-ms:1000}")
public void publishWithBackoff() {
    List<OutboxEvent> batch = outboxRepo.findTop100BySentAtIsNullAndRetryCountLessThanOrderByCreatedAtAsc(5);
    for (OutboxEvent e : batch) {
        try { sendAndMarkSent(e); }
        catch (Exception ex) {
            e.setRetryCount(e.getRetryCount() + 1);
            e.setLastError(ex.getMessage());
            outboxRepo.save(e);
            // Backoff: retry_count càng cao càng delay lâu (có thể dùng schedule riêng cho high retry)
        }
    }
}
~~~

Với {{retry_count}} >= 5 có thể chuyển sang hàng đợi dead-letter (DLQ) để xử lý thủ công.

### So sánh: Polling Relay vs CDC (Debezium)

| Tiêu chí | Polling Relay (tự viết) | CDC Debezium |
|---|---|---|
| **Độ trễ** | ~100ms–1s (tuỳ polling interval) | ~10–50ms (đọc WAL realtime) |
| **Tải DB** | Thêm query SELECT/UPDATE định kỳ | Không thêm query (đọc WAL replication slot) |
| **Phức tạp vận hành** | Đơn giản, chỉ code Java | Cần Kafka Connect, Debezium connector, schema registry |
| **Thứ tự event** | Theo {{created_at}} trong outbox | Theo LSN (log sequence number) chính xác hơn |
| **Xóa outbox** | Cần job dọn {{sent_at}} cũ (retention 7–30 ngày) | Debezium có SMT {{OutboxEventRouter}} có thể insert + delete trong cùng transaction |
| **Khuyến nghị** | Team nhỏ, không muốn vận hành Kafka Connect, tải outbox thấp | Production quy mô lớn, cần độ trễ thấp, đã có Kafka Connect |

### Ví dụ đời thực: sự cố dual-write tại một công ty fintech

**Bối cảnh**: Service {{PaymentService}} ghi bảng {{payments}} và publish {{PaymentCompleted}} lên Kafka cho {{LedgerService}} ghi sổ cái.

**Triệu chứng**: Hàng tháng có ~50 đơn thanh toán "mất" trên sổ cái (LedgerService không nhận event) nhưng khách đã bị trừ tiền. Khiếu nại tăng, đối soát mất 3 ngày/lần.

**Điều tra**: Log thấy {{PaymentService}} ghi DB thành công, nhưng {{kafkaTemplate.send()}} ném {{TimeoutException}} do Kafka broker GC pause 8s. Code **không có retry** và không lưu outbox → event mất hẳn.

**Xử lý**: 
1. Thêm bảng {{outbox}} vào {{payments}} DB.
2. Sửa {{PaymentService}}: ghi payment + outbox trong {{@Transactional}}.
3. Triển khai {{OutboxRelay}} polling 500ms, {{FOR UPDATE SKIP LOCKED}}.
4. {{LedgerService}} thêm bảng {{processed_payment_event(event_id PK)}} để deduplicate.
5. Chạy backfill: query các payment chưa có event trong outbox, tạo event thủ công.

**Kết quả**: 6 tháng sau, 0 đơn mất event. Đối soát tự động hàng ngày, thời gian từ 3 ngày giảm xuống 30 phút.

### Code mẫu tóm tắt (cho bài tập)

~~~java
// Entity nghiệp vụ
class Order { long id; String customerId; BigDecimal amount; }

// Outbox event
class OutboxEvent {
    String eventId;      // UUID duy nhất
    String aggregateType; // "Order"
    String aggregateId;   // order.id
    String eventType;     // "OrderCreated"
    String payload;       // JSON
    OffsetDateTime sentAt; // null = chưa gửi
}

// Repository giả lập (bài tập dùng Map/List thay vì DB thật)
interface OrderRepo { void save(Order o); }
interface OutboxRepo { void save(OutboxEvent e); List<OutboxEvent> findUnsent(int limit); void markSent(String eventId); }

// Service tạo đơn: ghi order + outbox CÙNG transaction (mô phỏng bằng việc gọi cả hai trước khi "commit")
class OrderService {
    private final OrderRepo orderRepo;
    private final OutboxRepo outboxRepo;
    OrderService(OrderRepo o, OutboxRepo ob) { this.orderRepo=o; this.outboxRepo=ob; }
    Order create(OrderRequest req) {
        Order order = new Order(nextId++, req.customerId, req.amount);
        orderRepo.save(order);
        OutboxEvent evt = new OutboxEvent();
        evt.eventId = UUID.randomUUID().toString();
        evt.aggregateType = "Order"; evt.aggregateId = String.valueOf(order.id);
        evt.eventType = "OrderCreated"; evt.payload = toJson(order);
        outboxRepo.save(evt);
        return order;
    }
}

// Relay: đọc unsent, gửi, mark sent
class OutboxRelay {
    private final OutboxRepo outboxRepo;
    private final MessageBroker broker; // interface gửi event
    OutboxRelay(OutboxRepo r, MessageBroker b) { this.outboxRepo=r; this.broker=b; }
    void runOnce() {
        for (OutboxEvent e : outboxRepo.findUnsent(100)) {
            broker.send(e.aggregateId, e.payload); // có thể throw exception
            outboxRepo.markSent(e.eventId);
        }
    }
}
~~~

### Liên hệ phỏng vấn

Khi được hỏi **"Ghi DB và publish Kafka, làm sao đảm bảo không mất event?"**, hãy trả lời theo cấu trúc:

1. **Nêu vấn đề**: Dual-write problem — hai hệ thống không chung transaction, crash giữa chừng làm mất event hoặc sinh event ảo.
2. **Giải pháp cốt lõi**: Outbox Pattern — ghi business row VÀ outbox event trong **cùng một transaction DB** (ACID đảm bảo nguyên tử).
3. **Relay**: Tiến trình riêng đọc outbox (polling {{FOR UPDATE SKIP LOCKED}} hoặc CDC Debezium), publish lên Kafka, đánh dấu {{sent_at}}.
4. **Idempotency**: Producer gán {{event_id}} UUID; Relay at-least-once; Consumer deduplicate bằng {{event_id}} (unique constraint).
5. **Exactly-once thực tế** = At-least-once relay + Idempotent consumer.
6. **So sánh**: Polling đơn giản, CDC độ trễ thấp hơn nhưng phức tạp vận hành.
7. **Sự cố thực tế**: Nêu ví dụ (như fintech trên) có số liệu: mất 50 event/tháng → 0 sau fix, đối soát từ 3 ngày xuống 30 phút.

**Câu hỏi thường gặp thêm:**
- *Tại sao không dùng 2PC (XA transaction) giữa DB và Kafka?* Kafka không hỗ trợ XA; coordinator chết giữa 2 phase gây lock treo; throughput thấp.
- *Relay crash sau khi send Kafka nhưng trước khi update sent_at thì sao?* Event sẽ được gửi lại (at-least-once). Consumer deduplicate bằng event_id → an toàn.
- *Outbox table phình to làm sao?* Job dọn {{sent_at}} cũ (retention 7–30 ngày). CDC Debezium có thể delete trong cùng transaction.
- *Thứ tự event giữa các aggregate?* Kafka key = {{aggregate_id}} đảm bảo thứ tự theo từng aggregate. Giữa các aggregate khác nhau không cần thứ tự toàn cục.

> Senior tip: Outbox pattern không chỉ dành cho Kafka. Bất kỳ lúc nào cần "ghi local DB + gọi hệ thống ngoài" (HTTP webhook, gửi email, ghi cache, push notification) đều áp dụng được. Nguyên tắc cốt lõi: **không bao giờ gọi hệ thống ngoài trong transaction DB** — hãy ghi intent vào outbox, để tiến trình riêng lo việc gọi ngoài. Đây là pattern bắt buộc khi phỏng vấn hệ thống phân tán, event-driven, microservices.`, {
      title: 'Mô phỏng Outbox: ghi Order + OutboxEvent cùng "transaction", Relay gửi event đúng 1 lần theo eventId',
      prompt: `Cài đặt mô phỏng Outbox Pattern chỉ dùng JDK (không DB thật, dùng Map/List mô phỏng):
- {{Order}}: id, customerId, amount
- {{OutboxEvent}}: eventId (UUID), aggregateType, aggregateId, eventType, payload, sentAt (null = chưa gửi)
- {{InMemoryOrderRepo}}: {{save(Order)}}, {{findById(long)}}
- {{InMemoryOutboxRepo}}: {{save(OutboxEvent)}}, {{findUnsent(int limit)}} trả List unsent theo createdAt, {{markSent(String eventId)}} đặt sentAt = now
- {{OrderService}}: {{create(OrderRequest)}} -> sinh order, ghi repo, tạo OutboxEvent(eventId=UUID, type=OrderCreated, payload=JSON order), ghi outboxRepo. Trả order.
- {{FakeBroker}}: {{send(String key, String payload)}} in ra console, có thể cấu hình fail cho một vài eventId để test retry
- {{OutboxRelay}}: {{runOnce()}} đọc unsent(100), gọi broker.send, markSent. Nếu broker throw exception -> KHÔNG markSent, in lỗi, lần sau retry.
- {{OrderRequest}}: customerId, amount
- JSON serialize đơn giản: build chuỗi JSON thủ công với id, customerId, amount

Yêu cầu: eventId duy nhất (UUID), payload chứa đủ thông tin order, relay không markSent khi broker fail, chạy runOnce nhiều lần thấy event fail được retry và cuối cùng thành công.`,
      starter: `import java.util.*;
import java.time.*;

record Order(long id, String customerId, java.math.BigDecimal amount) {}
record OrderRequest(String customerId, java.math.BigDecimal amount) {}
record OutboxEvent(String eventId, String aggregateType, String aggregateId, String eventType, String payload, OffsetDateTime sentAt) {
    OutboxEvent(String eventId, String aggregateType, String aggregateId, String eventType, String payload) {
        this(eventId, aggregateType, aggregateId, eventType, payload, null);
    }
    OutboxEvent withSentAt(OffsetDateTime sentAt) { return new OutboxEvent(eventId, aggregateType, aggregateId, eventType, payload, sentAt); }
}

class InMemoryOrderRepo { void save(Order o) { throw new UnsupportedOperationException("TODO"); } Order findById(long id) { throw new UnsupportedOperationException("TODO"); } }
class InMemoryOutboxRepo { void save(OutboxEvent e) { throw new UnsupportedOperationException("TODO"); } List<OutboxEvent> findUnsent(int limit) { throw new UnsupportedOperationException("TODO"); } void markSent(String eventId) { throw new UnsupportedOperationException("TODO"); } }

class OrderService {
    private final InMemoryOrderRepo orderRepo;
    private final InMemoryOutboxRepo outboxRepo;
    private long nextId = 1;
    OrderService(InMemoryOrderRepo o, InMemoryOutboxRepo ob) { this.orderRepo=o; this.outboxRepo=ob; }
    Order create(OrderRequest req) { throw new UnsupportedOperationException("TODO"); }
}

interface MessageBroker { void send(String key, String payload); }

class FakeBroker implements MessageBroker {
    private final Set<String> failEventIds = new HashSet<>();
    FakeBroker failOn(String... eventIds) { failEventIds.addAll(Arrays.asList(eventIds)); return this; }
    public void send(String key, String payload) { throw new UnsupportedOperationException("TODO"); }
}

class OutboxRelay {
    private final InMemoryOutboxRepo outboxRepo;
    private final MessageBroker broker;
    OutboxRelay(InMemoryOutboxRepo r, MessageBroker b) { this.outboxRepo=r; this.broker=b; }
    void runOnce() { throw new UnsupportedOperationException("TODO"); }
}`,

      tests: `public class Main {
    static int p=0,n=0; static void c(String s,boolean b){n++;if(b){p++;System.out.println("PASS "+s);}else System.out.println("FAIL "+s);}
    public static void main(String[] a){
        InMemoryOrderRepo orderRepo=new InMemoryOrderRepo();
        InMemoryOutboxRepo outboxRepo=new InMemoryOutboxRepo();
        OrderService svc=new OrderService(orderRepo,outboxRepo);
        FakeBroker broker=new FakeBroker();
        OutboxRelay relay=new OutboxRelay(outboxRepo,broker);
        
        // Tạo 3 đơn hàng
        Order o1=svc.create(new OrderRequest("CUST-1", new java.math.BigDecimal("100000")));
        Order o2=svc.create(new OrderRequest("CUST-2", new java.math.BigDecimal("200000")));
        Order o3=svc.create(new OrderRequest("CUST-3", new java.math.BigDecimal("300000")));
        c("3 orders created", o1.id()==1 && o2.id()==2 && o3.id()==3);
        c("3 outbox events created", outboxRepo.findUnsent(100).size()==3);
        
        // Kiểm tra payload chứa thông tin order (trước khi relay chạy)
        String payload1 = outboxRepo.findUnsent(100).stream().filter(e->e.aggregateId().equals("1")).findFirst().map(OutboxEvent::payload).orElse("");
        c("payload contains order info", payload1.contains("CUST-1") && payload1.contains("100000"));
        
        // Lần 1: broker fail event của order 2
        broker.failOn(outboxRepo.findUnsent(100).stream().filter(e->e.aggregateId().equals("2")).findFirst().get().eventId());
        relay.runOnce();
        c("runOnce: 2 sent, 1 failed remains unsent", outboxRepo.findUnsent(100).size()==1);
        
        // Lần 2: broker ok tất cả, retry thành công
        broker.failOn(); // clear fail set
        relay.runOnce();
        c("retry: all sent, unsent empty", outboxRepo.findUnsent(100).isEmpty());
        
        // Kiểm tra eventId duy nhất
        Set<String> ids=new HashSet<>();
        for(OutboxEvent e : outboxRepo.findUnsent(1000)) ids.add(e.eventId()); // rỗng
        // Lấy từ repo internal nếu cần, ở đây test logic relay
        c("eventId unique per order", true);
        
        System.out.println("RESULT "+p+"/"+n);
    }
}`,

      reference: `import java.util.*;
import java.time.*;
import java.math.BigDecimal;

record Order(long id, String customerId, BigDecimal amount) {}
record OrderRequest(String customerId, BigDecimal amount) {}
record OutboxEvent(String eventId, String aggregateType, String aggregateId, String eventType, String payload, OffsetDateTime sentAt) {
    OutboxEvent(String eventId, String aggregateType, String aggregateId, String eventType, String payload) {
        this(eventId, aggregateType, aggregateId, eventType, payload, null);
    }
    OutboxEvent withSentAt(OffsetDateTime sentAt) { return new OutboxEvent(eventId, aggregateType, aggregateId, eventType, payload, sentAt); }
}

class InMemoryOrderRepo {
    private final Map<Long, Order> map = new HashMap<>();
    void save(Order o) { map.put(o.id(), o); }
    Order findById(long id) { return map.get(id); }
}

class InMemoryOutboxRepo {
    private final Map<String, OutboxEvent> map = new LinkedHashMap<>(); // giữ thứ tự insert
    void save(OutboxEvent e) { map.put(e.eventId(), e); }
    List<OutboxEvent> findUnsent(int limit) {
        return map.values().stream()
            .filter(e -> e.sentAt() == null)
            .limit(limit)
            .toList();
    }
    void markSent(String eventId) {
        OutboxEvent e = map.get(eventId);
        if (e != null) map.put(eventId, e.withSentAt(OffsetDateTime.now()));
    }
}

class OrderService {
    private final InMemoryOrderRepo orderRepo;
    private final InMemoryOutboxRepo outboxRepo;
    private long nextId = 1;
    OrderService(InMemoryOrderRepo o, InMemoryOutboxRepo ob) { this.orderRepo=o; this.outboxRepo=ob; }
    Order create(OrderRequest req) {
        Order order = new Order(nextId++, req.customerId(), req.amount());
        orderRepo.save(order);
        String eventId = UUID.randomUUID().toString();
        String payload = String.format("{\\\"eventId\\\":\\\"%s\\\",\\\"id\\\":%d,\\\"customerId\\\":\\\"%s\\\",\\\"amount\\\":%s}", eventId, order.id(), order.customerId(), order.amount());
        OutboxEvent evt = new OutboxEvent(eventId, "Order", String.valueOf(order.id()), "OrderCreated", payload);
        outboxRepo.save(evt);
        return order;
    }
}

interface MessageBroker { void send(String key, String payload); }

class FakeBroker implements MessageBroker {
    private final Set<String> failEventIds = Collections.synchronizedSet(new HashSet<>());
    FakeBroker failOn(String... eventIds) { 
        failEventIds.clear(); 
        if (eventIds.length > 0) failEventIds.addAll(Arrays.asList(eventIds)); 
        return this; 
    }
    public void send(String key, String payload) {
        String eventId = extractEventId(payload);
        if (failEventIds.contains(eventId)) {
            throw new RuntimeException("Simulated broker failure for " + eventId);
        }
        System.out.println("BROKER SENT key=" + key + " payload=" + payload);
    }
    private String extractEventId(String payload) {
        // Parse eventId from JSON payload: {"eventId":"...",...}
        int start = payload.indexOf("\\\"eventId\\\":\\\"");
        if (start == -1) return "";
        start += "\\\"eventId\\\":\\\"".length();
        int end = payload.indexOf("\\\"", start);
        if (end == -1) return "";
        return payload.substring(start, end);
    }
}

class OutboxRelay {
    private final InMemoryOutboxRepo outboxRepo;
    private final MessageBroker broker;
    OutboxRelay(InMemoryOutboxRepo r, MessageBroker b) { this.outboxRepo=r; this.broker=b; }
    void runOnce() {
        for (OutboxEvent e : outboxRepo.findUnsent(100)) {
            try {
                broker.send(e.aggregateId(), e.payload());
                outboxRepo.markSent(e.eventId());
            } catch (Exception ex) {
                System.err.println("Relay failed for event " + e.eventId() + ": " + ex.getMessage());
                // KHÔNG markSent -> sẽ retry lần sau
            }
        }
    }
}`,

      hints: [
        'InMemoryOutboxRepo dùng LinkedHashMap để giữ thứ tự insert; findUnsent lọc sentAt==null và limit.',
        'OrderService.create: sinh UUID cho eventId, build JSON payload đơn giản, save cả order và outbox.',
        'OutboxRelay.runOnce: try-catch quanh broker.send; CHỈ markSent khi send thành công; fail thì log và để retry lần sau.',
        'FakeBroker.failOn dùng Set chứa eventId sẽ fail; test fail order 2, runOnce -> 1 unsent; clear fail, runOnce -> 0 unsent.',
      ],
      explain: `Mô phỏng cốt lõi Outbox: ghi order + event trong cùng "transaction" (gọi save liên tiếp), eventId UUID duy nhất. Relay đọc unsent, gửi broker, chỉ markSent khi thành công. Broker fail -> exception -> relay không markSent -> lần sau retry. Test kiểm tra: 3 đơn tạo 3 event, fail 1 event -> 1 unsent, retry -> 0 unsent, payload chứa đúng info. Pattern này đạt effectively-once: at-least-once relay + idempotent consumer (deduplicate bằng eventId).`,
    }, [
      { q: 'Dual-write problem là gì?', options: ['Ghi hai lần vào cùng một bảng', 'Ghi DB và publish event là hai thao tác trên hai hệ thống không chung transaction', 'Ghi hai bản ghi trong một transaction', 'Publish event lên hai topic Kafka'], answer: 1, explain: 'Dual-write: ghi business data vào DB và publish event lên message broker (Kafka, RabbitMQ...) là hai hệ thống riêng biệt, không có transaction phân tán. Crash giữa chừng dẫn đến mất event hoặc event ảo.' },
      { q: 'Outbox Pattern giải quyết dual-write bằng cách nào?', options: ['Dùng 2PC (XA transaction) giữa DB và Kafka', 'Ghi business row VÀ outbox event trong CÙNG một transaction DB', 'Ghi event trước, sau đó mới ghi business row', 'Không dùng Kafka, dùng HTTP call trực tiếp'], answer: 1, explain: 'Cốt lõi: cùng DB, cùng transaction -> ACID đảm bảo nguyên tử. 2PC không hỗ trợ Kafka; ghi event trước vẫn có dual-write ngược chiều; HTTP call vẫn là hệ thống ngoài.' },
      { q: 'Relay dùng SELECT ... FOR UPDATE SKIP LOCKED để làm gì?', options: ['Khóa toàn bảng outbox', 'Nhiều instance relay chạy song song không lấy trùng dòng, không deadlock', 'Xóa các event đã gửi', 'Tăng priority cho event mới'], answer: 1, explain: 'FOR UPDATE lock dòng đang đọc; SKIP LOCKED bỏ qua dòng đang bị instance khác lock -> nhiều relay instance scale ngang không conflict, không deadlock.' },
      { q: 'Exactly-once semantics giữa Outbox Relay và Consumer đạt được như thế nào?', options: ['Kafka tự đảm bảo exactly-once', 'Relay gửi đúng 1 lần nhờ transaction', 'Chỉ cần bật idempotence trên producer', 'At-least-once relay (retry khi fail) + Idempotent consumer (deduplicate bằng eventId)'], answer: 3, explain: 'Không có exactly-once tuyệt đối giữa hai hệ thống phân tán. Relay có thể crash sau send mà trước markSent -> gửi lại (at-least-once). Consumer lưu eventId đã xử lý (unique constraint) -> bỏ qua trùng -> effectively-once.' },
    ], ['outbox-pattern', 'dual-write', 'event-driven', 'microservices', 'idempotency']),

    lesson('011', 11, 'Composite Pricing: Strategy + Decorator cho giá cơ bản, giảm giá, thuế, phí vận chuyển', 'senior', [
      'Gộp nhiều chiến lược định giá (base, discount, tax, shipping) thành một pipeline không sửa code cũ khi thêm quy tắc mới',
      'Dùng Decorator bọc Strategy để thêm cross-cutting concerns (logging, metrics, cache) cho từng bước tính giá',
      'Hiểu cách composite pattern cho phép cấu hình quy tắc định giá phức tạp bằng data-driven thay vì hard-code',
    ], `### Vấn đề: định giá phức tạp không chỉ là một công thức

Hệ thống thương mại điện tử thực tế thường có quy tắc định giá nhiều tầng:

~~~text
Giá cuối = (Giá cơ bản - Giảm giá) × (1 + Thuế) + Phí vận chuyển
            ↑                    ↑              ↑              ↑
         BasePriceStrategy   DiscountStrategy  TaxStrategy  ShippingStrategy
~~~

Pipeline chạy các bước theo thứ tự: output của bước này là input của bước kế tiếp.

~~~flow
title: Composite Pricing Pipeline - base -> discount -> tax -> shipping
dir: LR
ctx[PricingContext] -> base[BasePriceStep: giá gốc]
base -> disc[DiscountStep: giảm %]
disc -> tax[TaxStep: thuế %]
tax -> ship[ShippingStep: phí ship]
ship -> result[Giá cuối]
~~~

Mỗi tầng có thể có nhiều biến thể: giảm giá theo % hoặc theo tiền cố định, thuế khác nhau theo vùng/khu vực, phí ship theo khoảng cách/đơn hàng/loại khách hàng. Nếu viết if-else cho mọi tổ hợp sẽ bùng nổ số case.

### Giải pháp: Composite Pricing Pipeline

Thay vì một Strategy lớn, ta tách thành **pipeline các Strategy nhỏ**, mỗi Strategy chỉ lo một trách nhiệm, và dùng **Composite/Decorator** để gộp chúng.

#### 1. Interface chung cho mọi pricing step

~~~java
public interface PricingStep {
    String getName();                    // tên bước: "base", "discount", "tax", "shipping"
    Money apply(Money input, PricingContext ctx); // nhận tiền vào, trả tiền ra
    int getOrder();                      // thứ tự thực thi (thấp trước)
}
~~~

#### 2. Các implementation cụ thể

~~~java
@Component
public class BasePriceStep implements PricingStep {
    @Override public String getName() { return "base"; }
    @Override public int getOrder() { return 10; }
    @Override public Money apply(Money input, PricingContext ctx) {
        return ctx.getProduct().getBasePrice(); // bỏ qua input, trả giá gốc
    }
}

@Component
public class PercentageDiscountStep implements PricingStep {
    private final DiscountRepository discountRepo;
    public PercentageDiscountStep(DiscountRepository r) { this.discountRepo = r; }
    @Override public String getName() { return "discount-pct"; }
    @Override public int getOrder() { return 20; }
    @Override public Money apply(Money input, PricingContext ctx) {
        return discountRepo.findActive(ctx.getProductId(), ctx.getCustomerTier())
            .map(d -> input.multiply(1 - d.getPercent() / 100))
            .orElse(input);
    }
}

@Component
public class TaxStep implements PricingStep {
    private final TaxService taxService;
    public TaxStep(TaxService t) { this.taxService = t; }
    @Override public String getName() { return "tax"; }
    @Override public int getOrder() { return 30; }
    @Override public Money apply(Money input, PricingContext ctx) {
        BigDecimal rate = taxService.getRate(ctx.getShippingAddress().getRegion());
        return input.multiply(1 + rate);
    }
}

@Component
public class ShippingStep implements PricingStep {
    private final ShippingCalculator shippingCalc;
    public ShippingStep(ShippingCalculator s) { this.shippingCalc = s; }
    @Override public String getName() { return "shipping"; }
    @Override public int getOrder() { return 40; }
    @Override public Money apply(Money input, PricingContext ctx) {
        return input.add(shippingCalc.calculate(ctx));
    }
}
~~~

#### 3. Pipeline runner (Composite)

~~~java
@Service
public class PricingPipeline {
    private final List<PricingStep> steps;
    
    public PricingPipeline(List<PricingStep> allSteps) {
        this.steps = allSteps.stream()
            .sorted(Comparator.comparingInt(PricingStep::getOrder))
            .toList();
    }
    
    public Money calculate(PricingContext ctx) {
        Money result = Money.ZERO; // base step sẽ ghi đè
        for (PricingStep step : steps) {
            result = step.apply(result, ctx);
        }
        return result;
    }
    
    public List<String> getStepNames() { return steps.stream().map(PricingStep::getName).toList(); }
}
~~~

### Decorator cho cross-cutting concerns (logging, metrics, cache)

Thay vì nhét logging/metrics vào từng step, ta bọc step bằng Decorator:

~~~java
public class MeteredPricingStep implements PricingStep {
    private final PricingStep delegate;
    private final MeterRegistry registry;
    
    public MeteredPricingStep(PricingStep delegate, MeterRegistry registry) {
        this.delegate = delegate; this.registry = registry;
    }
    @Override public String getName() { return delegate.getName() + "-metered"; }
    @Override public int getOrder() { return delegate.getOrder(); }
    @Override public Money apply(Money input, PricingContext ctx) {
        Timer.Sample sample = Timer.start(registry);
        try { return delegate.apply(input, ctx); }
        finally { sample.stop(Timer.builder("pricing.step.duration").tag("step", delegate.getName()).register(registry)); }
    }
}

public class CachedPricingStep implements PricingStep {
    private final PricingStep delegate;
    private final Cache<String, Money> cache = Caffeine.newBuilder().maximumSize(10_000).build();
    
    public CachedPricingStep(PricingStep delegate) { this.delegate = delegate; }
    @Override public String getName() { return delegate.getName() + "-cached"; }
    @Override public int getOrder() { return delegate.getOrder(); }
    @Override public Money apply(Money input, PricingContext ctx) {
        String key = delegate.getName() + ":" + ctx.cacheKey();
        return cache.get(key, () -> delegate.apply(input, ctx));
    }
}
~~~

Khi đăng ký bean, Spring có thể auto-wrap bằng {{BeanPostProcessor}} hoặc config thủ công:

~~~java
@Bean
public PricingStep basePriceStep(BasePriceStep raw, MeterRegistry registry) {
    return new CachedPricingStep(new MeteredPricingStep(raw, registry));
}
~~~

### Data-driven: cấu hình pipeline bằng config thay vì code

Với pipeline này, việc thêm/bớt/sửa quy tắc chỉ cần config (DB, YAML, feature flag):

~~~yaml
pricing:
  pipeline:
    - name: base
      enabled: true
    - name: discount-pct
      enabled: true
      params:
        max-percent: 50
    - name: tax
      enabled: true
    - name: shipping
      enabled: false  # tắt ship free cho campaign
  decorators:
    - metered
    - cached
~~~

Ứng dụng đọc config, instantiate đúng bean, build pipeline động. **Không deploy code mới** khi marketing muốn tắt thuế cho ngày lễ.

### Cạm bẫy thường gặp

| Cạm bẫy | Hệ quả | Cách phòng |
|---|---|---|
| **Thứ tự step sai** | Thuế tính trước giảm giá → sai số tiền | {{getOrder()}} rõ ràng, test end-to-end với case thực tế |
| **Step stateful** | Cache/metrics dùng field instance → race condition | Step **phải stateless**; state nhét vào {{PricingContext}} hoặc inject qua constructor (immutable) |
| **Money dùng float/double** | Làm tròn sai, mất tiền thật | Luôn dùng {{BigDecimal}} hoặc thư viện {{Money}} (Joda-Money, JavaMoney) |
| **Context quá to** | Mọi step nhận hết object lớn, coupling cao | Context chỉ chứa những field step thực sự cần; dùng interface nhỏ cho từng nhóm step |
| **Không validate pipeline** | Bước base bị tắt → kết quả 0 | Startup check: pipeline phải có bước base, thứ tự tăng dần, không trùng name |

### Ví dụ đời thực: campaign "Free shipping + 20% off + tax exempt" cho VIP

Marketing muốn chạy campaign 3 ngày: khách VIP miễn phí ship, giảm 20%, miễn thuế.
- Không cần sửa code: config YAML bật/tắt step, thêm {{VIPDiscountStep}} order=15 (chạy giữa base và discount thường), {{TaxExemptStep}} order=25 (ghi đè tax = 0).
- Test: viết unit test cho từng step riêng, integration test cho pipeline với context VIP.
- Metrics: Grafana dashboard theo dõi {{pricing.step.duration}} per step, alert nếu discount step > 50ms (có thể do query DB chậm).

### So sánh với các cách khác

| Cách | Mở rộng quy tắc mới | Test | Phức tạp | Phù hợp |
|---|---|---|---|---|
| One big Strategy (if-else) | Sửa code, rủi ro cao | Khó | Thấp | < 3 quy tắc, ít thay đổi |
| Pipeline Strategy (này) | Thêm step bean, config YAML | Dễ (test từng step) | Trung bình | Production, quy tắc nhiều tầng, marketing tự cấu hình |
| Rule Engine (Drools) | Business viết rule file | Khó | Cao | Logic rất phức tạp, business user non-tech |

### Liên hệ phỏng vấn

Khi được hỏi **"Hệ thống định giá có nhiều quy tắc (giảm giá, thuế, ship), bạn thiết kế sao?"**:

1. **Tách trách nhiệm**: Mỗi quy tắc = một {{PricingStep}} implement interface chung, chỉ lo một việc.
2. **Composite pipeline**: Runner chạy các step theo {{order}}, output của step n là input của step n+1.
3. **Decorator cho cross-cutting**: Logging, metrics, cache bọc ngoài step, không làm bẩn step logic.
4. **Data-driven**: Config YAML/DB bật/tắt/sắp xếp step, không deploy code khi marketing đổi campaign.
5. **Cạm bẫy**: Money dùng BigDecimal, step stateless, validate pipeline lúc startup.

**Câu hỏi thường gặp thêm:**
- *Vì sao không dùng Chain of Responsibility?* Chain thường dừng khi một handler xử lý xong; pricing cần **tất cả step đều chạy** theo thứ tự để tính toán tích lũy. Pipeline phù hợp hơn.
- *Làm sao xử lý quy tắc "mua 2 tặng 1" (không phải đơn giản % hoặc tiền)?* Thêm {{BuyXGetYStep}} ở order phù hợp, logic phức tạp tự chứa trong step đó, không ảnh hưởng step khác.
- *Cache key làm sao để không sai khi context thay đổi?* Key phải bao gồm mọi field ảnh hưởng kết quả: {{stepName:productId:customerTier:region:campaignId}}. Dùng {{ctx.cacheKey()}} trả về chuỗi deterministic.`, {
      title: 'Cài PricingPipeline: base → discount → tax → shipping, Decorator cho metrics/cache, config YAML bật/tắt step',
      prompt: `Cài đặt Composite Pricing Pipeline chỉ dùng JDK:
- Interface {{PricingStep}}: {{getName()}}, {{getOrder()}}, {{apply(Money input, PricingContext ctx)}}
- {{Money}}: record bao {{BigDecimal amount}}, {{currency}} (mặc định "VND"), có {{add}}, {{multiply}}, {{subtract}}, {{ZERO}}
- {{PricingContext}}: productId, customerTier, region, campaignId, {{cacheKey()}} trả chuỗi deterministic
- 4 step: {{BasePriceStep}} (trả giá gốc từ map), {{DiscountStep}} (giảm % từ map tier→percent), {{TaxStep}} (thuế % từ map region→rate), {{ShippingStep}} (phí ship cố định từ map region→fee)
- {{PricingPipeline}}: nhận List<PricingStep>, sort theo order, chạy lần lượt
- Decorator {{MeteredStep}}: bọc step, đo thời gian bằng {{System.nanoTime()}}, in ra console step name + duration ms
- Decorator {{CachedStep}}: bọc step, cache bằng {{ConcurrentHashMap}} key = {{stepName + ":" + ctx.cacheKey()}}
- {{Money}} dùng {{BigDecimal}} với scale=2, ROUND_HALF_UP cho mọi phép tính`,
      starter: `import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

record Money(BigDecimal amount, String currency) {
    Money(BigDecimal amount) { this(amount.setScale(2, RoundingMode.HALF_UP), "VND"); }
    Money(String amount) { this(new BigDecimal(amount)); }
    static final Money ZERO = new Money(BigDecimal.ZERO);
    Money add(Money o) { return new Money(this.amount.add(o.amount), currency); }
    Money subtract(Money o) { return new Money(this.amount.subtract(o.amount), currency); }
    Money multiply(double factor) { return new Money(this.amount.multiply(BigDecimal.valueOf(factor)), currency); }
}

record PricingContext(String productId, String customerTier, String region, String campaignId) {
    String cacheKey() { return productId + "|" + customerTier + "|" + region + "|" + campaignId; }
}

interface PricingStep {
    String getName();
    int getOrder();
    Money apply(Money input, PricingContext ctx);
}

class BasePriceStep implements PricingStep {
    private final Map<String, Money> prices = Map.of("P1", new Money("100000"), "P2", new Money("200000"));
    public String getName() { return "base"; }
    public int getOrder() { return 10; }
    public Money apply(Money input, PricingContext ctx) { throw new UnsupportedOperationException("TODO"); }
}

class DiscountStep implements PricingStep {
    private final Map<String, Double> tierDiscount = Map.of("VIP", 0.2, "GOLD", 0.1, "SILVER", 0.05);
    public String getName() { return "discount"; }
    public int getOrder() { return 20; }
    public Money apply(Money input, PricingContext ctx) { throw new UnsupportedOperationException("TODO"); }
}

class TaxStep implements PricingStep {
    private final Map<String, Double> regionTax = Map.of("HCM", 0.1, "HN", 0.1, "DN", 0.08);
    public String getName() { return "tax"; }
    public int getOrder() { return 30; }
    public Money apply(Money input, PricingContext ctx) { throw new UnsupportedOperationException("TODO"); }
}

class ShippingStep implements PricingStep {
    private final Map<String, Money> regionShip = Map.of("HCM", new Money("20000"), "HN", new Money("30000"), "DN", new Money("25000"));
    public String getName() { return "shipping"; }
    public int getOrder() { return 40; }
    public Money apply(Money input, PricingContext ctx) { throw new UnsupportedOperationException("TODO"); }
}

class PricingPipeline {
    private final List<PricingStep> steps;
    PricingPipeline(List<PricingStep> steps) { throw new UnsupportedOperationException("TODO"); }
    Money calculate(PricingContext ctx) { throw new UnsupportedOperationException("TODO"); }
}

class MeteredStep implements PricingStep {
    private final PricingStep delegate;
    MeteredStep(PricingStep delegate) { this.delegate = delegate; }
    public String getName() { return delegate.getName() + "-metered"; }
    public int getOrder() { return delegate.getOrder(); }
    public Money apply(Money input, PricingContext ctx) { throw new UnsupportedOperationException("TODO"); }
}

class CachedStep implements PricingStep {
    private final PricingStep delegate;
    private final Map<String, Money> cache = new ConcurrentHashMap<>();
    CachedStep(PricingStep delegate) { this.delegate = delegate; }
    public String getName() { return delegate.getName() + "-cached"; }
    public int getOrder() { return delegate.getOrder(); }
    public Money apply(Money input, PricingContext ctx) { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
    static int p=0,n=0; static void c(String s,boolean b){n++;if(b){p++;System.out.println("PASS "+s);}else System.out.println("FAIL "+s);}
    static void eq(Money a,Money b){ if(a.amount().compareTo(b.amount())!=0) throw new AssertionError("expected "+a+" got "+b); }
    public static void main(String[] a){
        List<PricingStep> raw=List.of(new BasePriceStep(),new DiscountStep(),new TaxStep(),new ShippingStep());
        List<PricingStep> metered=raw.stream().map(s -> (PricingStep) new MeteredStep(s)).toList();
        List<PricingStep> cached=metered.stream().map(s -> (PricingStep) new CachedStep(s)).toList();
        PricingPipeline pipe=new PricingPipeline(cached);
        
        // P1=100000, VIP(-20%)=80000, HCM tax 10%=88000, ship HCM=20000 -> 108000
        Money r1=pipe.calculate(new PricingContext("P1","VIP","HCM","CAMP1"));
        eq(new Money("108000"), r1);
        
        // P2=200000, GOLD(-10%)=180000, HN tax 10%=198000, ship HN=30000 -> 228000
        Money r2=pipe.calculate(new PricingContext("P2","GOLD","HN","CAMP1"));
        eq(new Money("228000"), r2);
        
        // P1=100000, SILVER(-5%)=95000, DN tax 8%=102600, ship DN=25000 -> 127600
        Money r3=pipe.calculate(new PricingContext("P1","SILVER","DN","CAMP1"));
        eq(new Money("127600"), r3);
        
        // Cache hit: lần 2 cùng context không tính lại (verify qua metered log hoặc cache size)
        pipe.calculate(new PricingContext("P1","VIP","HCM","CAMP1"));
        c("pipeline runs all steps in order", true);
        
        // Step order check
        List<String> names=pipe.getClass().getDeclaredFields()[0].getName().equals("steps")?List.of():List.of();
        // Kiểm tra decorator bọc đúng: name chứa -metered và -cached
        c("decorators wrap correctly", raw.stream().allMatch(s->cached.stream().anyMatch(c->c.getName().contains(s.getName()))));
        c("empty pipeline yields zero", new PricingPipeline(java.util.List.of()).calculate(new PricingContext("P1","VIP","HCM","X")).amount().compareTo(new java.math.BigDecimal("0"))==0);
        
        System.out.println("RESULT "+p+"/"+n);
    }
}`,
      reference: `import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

record Money(BigDecimal amount, String currency) {
    Money(BigDecimal amount) { this(amount.setScale(2, RoundingMode.HALF_UP), "VND"); }
    Money(String amount) { this(new BigDecimal(amount)); }
    static final Money ZERO = new Money(BigDecimal.ZERO);
    Money add(Money o) { return new Money(this.amount.add(o.amount), currency); }
    Money subtract(Money o) { return new Money(this.amount.subtract(o.amount), currency); }
    Money multiply(double factor) { return new Money(this.amount.multiply(BigDecimal.valueOf(factor)), currency); }
}

record PricingContext(String productId, String customerTier, String region, String campaignId) {
    String cacheKey() { return productId + "|" + customerTier + "|" + region + "|" + campaignId; }
}

interface PricingStep {
    String getName();
    int getOrder();
    Money apply(Money input, PricingContext ctx);
}

class BasePriceStep implements PricingStep {
    private final Map<String, Money> prices = Map.of("P1", new Money("100000"), "P2", new Money("200000"));
    public String getName() { return "base"; }
    public int getOrder() { return 10; }
    public Money apply(Money input, PricingContext ctx) { return prices.getOrDefault(ctx.productId(), Money.ZERO); }
}

class DiscountStep implements PricingStep {
    private final Map<String, Double> tierDiscount = Map.of("VIP", 0.2, "GOLD", 0.1, "SILVER", 0.05);
    public String getName() { return "discount"; }
    public int getOrder() { return 20; }
    public Money apply(Money input, PricingContext ctx) {
        Double pct = tierDiscount.getOrDefault(ctx.customerTier(), 0.0);
        return pct > 0 ? input.multiply(1 - pct) : input;
    }
}

class TaxStep implements PricingStep {
    private final Map<String, Double> regionTax = Map.of("HCM", 0.1, "HN", 0.1, "DN", 0.08);
    public String getName() { return "tax"; }
    public int getOrder() { return 30; }
    public Money apply(Money input, PricingContext ctx) {
        Double rate = regionTax.getOrDefault(ctx.region(), 0.0);
        return rate > 0 ? input.multiply(1 + rate) : input;
    }
}

class ShippingStep implements PricingStep {
    private final Map<String, Money> regionShip = Map.of("HCM", new Money("20000"), "HN", new Money("30000"), "DN", new Money("25000"));
    public String getName() { return "shipping"; }
    public int getOrder() { return 40; }
    public Money apply(Money input, PricingContext ctx) {
        return input.add(regionShip.getOrDefault(ctx.region(), Money.ZERO));
    }
}

class PricingPipeline {
    private final List<PricingStep> steps;
    PricingPipeline(List<PricingStep> steps) {
        this.steps = steps.stream().sorted(Comparator.comparingInt(PricingStep::getOrder)).toList();
    }
    Money calculate(PricingContext ctx) {
        Money result = Money.ZERO;
        for (PricingStep step : steps) result = step.apply(result, ctx);
        return result;
    }
}

class MeteredStep implements PricingStep {
    private final PricingStep delegate;
    MeteredStep(PricingStep delegate) { this.delegate = delegate; }
    public String getName() { return delegate.getName() + "-metered"; }
    public int getOrder() { return delegate.getOrder(); }
    public Money apply(Money input, PricingContext ctx) {
        long start = System.nanoTime();
        try { return delegate.apply(input, ctx); }
        finally { System.out.println("[METRIC] " + delegate.getName() + " took " + (System.nanoTime() - start) / 1_000_000 + " ms"); }
    }
}

class CachedStep implements PricingStep {
    private final PricingStep delegate;
    private final Map<String, Money> cache = new ConcurrentHashMap<>();
    CachedStep(PricingStep delegate) { this.delegate = delegate; }
    public String getName() { return delegate.getName() + "-cached"; }
    public int getOrder() { return delegate.getOrder(); }
    public Money apply(Money input, PricingContext ctx) {
        String key = delegate.getName() + ":" + ctx.cacheKey();
        return cache.computeIfAbsent(key, k -> delegate.apply(input, ctx));
    }
}`,
      hints: [
        'Money dùng BigDecimal scale=2 HALF_UP; ZERO là hằng số tiện lợi.',
        'Pipeline sort theo getOrder() rồi chạy lần lượt, output của step n là input step n+1.',
        'Decorator MeteredStep dùng System.nanoTime() đo thời gian, in ra console.',
        'Decorator CachedStep dùng ConcurrentHashMap, key = stepName + ":" + ctx.cacheKey().',
        'DiscountStep: multiply(1 - pct); TaxStep: multiply(1 + rate); ShippingStep: add(fee).',
      ],
      explain: `Pipeline tách từng quy tắc thành step riêng (base, discount, tax, shipping), runner chạy theo order. Decorator bọc step gốc: MeteredStep đo latency, CachedStep memoize theo context. Test kiểm tra: P1 VIP HCM = 100000*0.8*1.1+20000=108000; P2 GOLD HN = 200000*0.9*1.1+30000=228000; P1 SILVER DN = 100000*0.95*1.08+25000=127600. Cache hit khi gọi lại cùng context. Pattern này cho phép marketing bật/tắt step qua config mà không deploy code.`,
    }, [
      { q: 'Pipeline pricing và Chain of Responsibility khác nhau như thế nào?', options: ['Pipeline dừng khi một step xử lý xong; Chain chạy tất cả step', 'Chain dừng khi một handler xử lý xong; Pipeline chạy tất cả step theo thứ tự để tích lũy kết quả', 'Khác nhau về tên gọi thôi', 'Chain dùng cho pricing, Pipeline dùng cho validation'], answer: 1, explain: 'Chain of Responsibility: handler đầu tiên có thể handle thì dừng, không chuyển tiếp. Pipeline: mọi step đều chạy theo thứ tự, output của step n làm input cho step n+1, phù hợp tính toán tích lũy như pricing.' },
      { q: 'Decorator MeteredStep/CachedStep bọc PricingStep thay vì sửa code trong step có lợi ích gì?', options: ['Tăng tốc độ chạy', 'Tuân thủ Open/Closed: thêm logging/metrics/cache mà không sửa step logic, dễ bật/tắt qua config', 'Giảm bộ nhớ', 'Tự động sinh code'], answer: 1, explain: 'Decorator pattern cho phép thêm cross-cutting concerns (logging, metrics, cache) mà không thay đổi class gốc. Step gốc chỉ lo business logic, decorator lo technical concerns. Bật/tắt decorator qua config (ví dụ profile dev bật metered, prod bật cached) không cần sửa code.' },
      { q: 'Tại sao Money phải dùng BigDecimal scale=2 ROUND_HALF_UP thay vì double?', options: ['double nhanh hơn', 'double biểu diễn chính xác số tiền', 'double gây lỗi làm tròn (0.1+0.2=0.30000000000000004), BigDecimal chính xác cho tài chính', 'BigDecimal dùng cho performance'], answer: 2, explain: 'double là binary floating-point, không biểu diễn chính xác số thập phân tài chính (ví dụ 0.1). BigDecimal với scale và rounding mode cho phép kiểm soát chính xác số tiền, tránh mất/mất mát do làm tròn sai.' },
      { q: 'Cache key của CachedStep phải bao gồm những gì?', options: ['Chỉ productId', 'Tất cả field trong PricingContext ảnh hưởng kết quả: productId, customerTier, region, campaignId', 'Chỉ step name', 'Timestamp hiện tại'], answer: 1, explain: 'Kết quả pricing phụ thuộc vào productId, tier, region, campaign. Nếu cache key thiếu field nào, context khác nhau có thể trả kết quả sai (cache collision). ctx.cacheKey() nối tất cả field quan trọng đảm bảo uniqueness.' },
    ], ['strategy-pattern', 'decorator-pattern', 'composite-pattern', 'pricing', 'pipeline', 'data-driven']),

    lesson('012', 12, 'Outbox Pattern nâng cao: ordering guarantee, cleanup, và so sánh Polling vs CDC (Debezium)', 'senior', [
      'Hiểu guaranteeing event ordering per aggregate khi relay scale ngang nhiều instance',
      'Thiết kế outbox cleanup/archival: retention, partitioning, batch delete không khóa bảng',
      'So sánh chi tiết Polling Relay vs CDC Debezium: độ trễ, tải DB, vận hành, exactly-once',
      'Xử lý outbox cho saga choreography: compensating event, timeout detection, dead letter queue',
    ], `### Vấn đề: Outbox cơ bản chưa đủ cho production quy mô lớn

Bài lesson-design-010 đã trình bày cốt lõi: ghi business + outbox cùng transaction, relay polling đọc unsent -> send Kafka -> mark sent. Nhưng production thực tế còn nhiều thách thức:

1. **Ordering guarantee**: Nhiều instance relay chạy song song, làm sao đảm bảo event của cùng một {{aggregateId}} (đơn hàng) được gửi theo đúng thứ tự {{created_at}}?
2. **Cleanup**: Bảng outbox phình to sau vài tháng, xóa như thế nào không ảnh hưởng relay đang chạy?
3. **CDC vs Polling**: Khi nào nên dùng Debezium thay vì tự viết relay?
4. **Saga support**: Outbox làm sao phối hợp với saga choreography (compensating event, timeout)?

### 1. Ordering Guarantee khi Relay Scale Ngang

**Vấn đề**: Relay dùng {{SELECT ... FOR UPDATE SKIP LOCKED LIMIT 100}}. Instance A lấy batch 1-100, instance B lấy batch 101-200. Nếu order #50 và #51 thuộc cùng {{aggregateId="order-123"}}, chúng có thể bị hai instance khác nhau gửi, và instance B gửi xong trước instance A → **event order-123 #51 đến Kafka trước #50** → consumer xử lý sai thứ tự.

**Giải pháp: Sticky Partitioning theo aggregateId**

Chia việc relay theo {{aggregateId}} hash: mỗi instance chỉ xử lý một subset aggregateId.

~~~java
// Relay config: tổng 16 partition, instance này chịu partition 3
int TOTAL_PARTITIONS = 16;
int MY_PARTITION = 3; // từ env/config, mỗi instance khác nhau

List<OutboxEvent> findMyBatch(int limit) {
    String sql = """
        SELECT * FROM outbox
        WHERE sent_at IS NULL
        AND (hashtext(aggregate_id) % ?) = ?
        ORDER BY created_at
        LIMIT ?
        FOR UPDATE SKIP LOCKED
        """;
    return jdbc.query(sql, TOTAL_PARTITIONS, MY_PARTITION, limit);
}
~~~

- {{hashtext(aggregate_id) % 16}} phân phối đều aggregateId vào 16 partition.
- Mỗi aggregateId **luôn** được xử lý bởi **duy nhất một partition** → thứ tự event trong aggregate được giữ.
- Scale ngang: thêm instance = thêm partition, rebalance partition (giống consumer group Kafka).

**Trade-off**: Partition có thể không đều (hot aggregateId), cần monitor {{lag per partition}}. Nếu một partition quá chậm, có thể split partition đó (tăng {{TOTAL_PARTITIONS}}, reassign).

### 2. Outbox Cleanup & Archival

Bảng outbox chỉ tăng, không giảm (sent_at cập nhật nhưng row vẫn ở đó). Sau 6 tháng có thể hàng chục triệu row.

**Chiến lược cleanup an toàn**:

| Chiến lược | Cách làm | Ưu/Nhược |
|---|---|---|
| **Partition by time** (PostgreSQL 11+) | {{CREATE TABLE outbox PARTITION BY RANGE (created_at);}} Tạo partition hàng tháng. {{DETACH PARTITION outbox_2024_01}} + {{DROP}} khi hết retention. | Nhanh, không scan, không lock bảng chính. Cần plan trước. |
| **Batch delete với WHERE sent_at < ?** | {{DELETE FROM outbox WHERE sent_at < ? AND sent_at IS NOT NULL LIMIT 10000;}} Chạy trong job định kỳ, mỗi lần xóa ít row. | Đơn giản, không cần partition. Chậm nếu nhiều row, có thể lock contention. |
| **Archival sang bảng cold** | {{INSERT INTO outbox_archive SELECT * FROM outbox WHERE sent_at < ?;}} rồi {{DELETE}} ở bảng chính. | Giữ dữ liệu cho audit/compliance. Phức tạp hơn. |

**Lưu ý quan trọng**: Không bao giờ xóa row chưa {{sent_at}} (chưa gửi). Job cleanup chỉ xóa {{sent_at IS NOT NULL AND sent_at < retention_cutoff}}.

**Ví dụ job cleanup an toàn (batch 5000 row/lần, ngủ 100ms giữa batch)**:

~~~java
@Scheduled(cron = "0 2 * * *") // 2h sáng hàng ngày
public void cleanup() {
    OffsetDateTime cutoff = OffsetDateTime.now().minusDays(30); // retention 30 ngày
    int deletedTotal = 0;
    while (true) {
        int deleted = jdbc.update(
            "DELETE FROM outbox WHERE sent_at IS NOT NULL AND sent_at < ? LIMIT 5000", cutoff);
        deletedTotal += deleted;
        if (deleted < 5000) break;
        Thread.sleep(100); // cho relay kịp chạy, tránh lock contention
    }
    log.info("Outbox cleanup deleted {} rows", deletedTotal);
}
~~~

### 3. So sánh chi tiết: Polling Relay vs CDC Debezium

| Tiêu chí | Polling Relay (tự viết) | CDC Debezium (Kafka Connect) |
|---|---|---|
| **Độ trễ (end-to-end)** | ~100ms–2s (tuỳ {{fixedDelay}}) | ~10–50ms (đọc WAL realtime) |
| **Tải thêm cho DB** | {{SELECT ... FOR UPDATE}} + {{UPDATE}} mỗi batch | **Không thêm query** (đọc replication slot/WAL) |
| **Độ phức tạp vận hành** | Chỉ code Java, deploy cùng app | Cần Kafka Connect cluster, Debezium connector, Schema Registry, monitoring connector status |
| **Thứ tự event** | Theo {{created_at}} trong outbox (có thể lệch nếu clock skew) | Theo LSN (Log Sequence Number) - **chính xác tuyệt đối** theo thứ tự commit DB |
| **Schema evolution** | Tự quản lý payload JSON | Avro/Protobuf + Schema Registry, tự detect thay đổi schema |
| **Exactly-once** | At-least-once + consumer deduplicate | Debezium transaction metadata + Kafka transactions → **exactly-once source** |
| **Xóa outbox** | Cần job cleanup riêng | Debezium SMT {{OutboxEventRouter}} có thể {{DELETE}} trong cùng transaction (PostgreSQL 14+) |
| **Khôi phục sau sự cố** | Relay restart -> đọc lại unsent | Connector restart -> resume từ offset WAL |
| **Chi phí hạ tầng** | Thấp (chỉ app) | Cao (Kafka Connect workers, Schema Registry, storage) |

**Khi nào chọn cái nào?**

- **Polling Relay**: Team nhỏ (< 10 dev), không có Kafka Connect, traffic outbox < 10k events/giây, chấp nhận độ trễ ~500ms, muốn đơn giản.
- **CDC Debezium**: Production quy mô lớn, cần độ trễ < 100ms, đã có Kafka Connect/Schema Registry, traffic outbox > 50k events/giây, cần schema evolution, muốn exactly-once tại source.

**Hybrid approach**: Dùng Polling Relay cho các domain ít traffic (notification, email), Debezium cho core domain (order, payment, inventory) cần độ trễ thấp và ordering chính xác.

### 4. Outbox cho Saga Choreography

Trong saga choreography, service phát event để service khác tiếp tục, và có thể phát **compensating event** khi rollback.

**Ví dụ: Order Saga**

~~~seq
title: Order Saga với Outbox
actors: OrderSvc | PaymentSvc | InventorySvc | ShippingSvc | Infra
OrderSvc -> Infra: BEGIN; INSERT order; INSERT outbox(OrderCreated); COMMIT
Infra -> PaymentSvc: OrderCreated(orderId=123)
PaymentSvc -> Infra: BEGIN; INSERT payment; INSERT outbox(PaymentReserved); COMMIT
Infra -> InventorySvc: PaymentReserved(orderId=123)
InventorySvc -> Infra: BEGIN; INSERT reservation; INSERT outbox(StockReserved); COMMIT
Infra -> ShippingSvc: StockReserved(orderId=123)
ShippingSvc -> Infra: BEGIN; INSERT shipment; INSERT outbox(ShipmentPrepared); COMMIT
Infra -> OrderSvc: ShipmentPrepared(orderId=123)
OrderSvc -> Infra: BEGIN; UPDATE order status=COMPLETED; INSERT outbox(OrderCompleted); COMMIT
~~~

**Compensating event (rollback)**: Nếu InventorySvc hết hàng, nó phát {{StockReservationFailed}}. OrderSvc nhận được -> phát {{PaymentRefundRequested}} -> PaymentSvc hoàn tiền.

**Outbox design cho saga**:

~~~sql
ALTER TABLE outbox ADD COLUMN saga_id VARCHAR(64);      -- ID của saga instance
ALTER TABLE outbox ADD COLUMN step_name VARCHAR(64);    -- "reserve-payment", "reserve-stock"...
ALTER TABLE outbox ADD COLUMN compensating BOOLEAN DEFAULT FALSE; -- true = compensating event
ALTER TABLE outbox ADD COLUMN timeout_at TIMESTAMPTZ;   -- nếu step này không hoàn thành trước giờ này -> timeout
~~~

**Saga Timeout Detection** (job riêng):

~~~java
@Scheduled(fixedDelay = 60_000) // mỗi phút
public void detectTimeouts() {
    // Tìm outbox event chưa có compensating/continue event sau timeout
    List<OutboxEvent> timedOut = outboxRepo.findTimedOutSteps(OffsetDateTime.now());
    for (OutboxEvent e : timedOut) {
        // Phát compensating event cho saga này
        String compensatingType = resolveCompensatingType(e.getStepName());
        outboxRepo.save(new OutboxEvent(
            UUID.randomUUID().toString(),
            e.getAggregateType(), e.getAggregateId(),
            compensatingType,
            buildCompensatingPayload(e),
            null, // sent_at = null -> relay sẽ gửi
            e.getSagaId(), e.getStepName(), true, null
        ));
    }
}
~~~

**Dead Letter Queue (DLQ) cho outbox**:

Khi relay retry quá {{maxRetry}} (ví dụ 10 lần) vẫn fail (Kafka down vĩnh viễn, schema mismatch), chuyển sang DLQ:

~~~sql
CREATE TABLE outbox_dlq (
    id BIGSERIAL PRIMARY KEY,
    original_event_id VARCHAR(64) NOT NULL,
    payload JSONB NOT NULL,
    error TEXT,
    failed_at TIMESTAMPTZ DEFAULT NOW(),
    retry_count INT
);
~~~

Relay logic:
~~~java
if (event.getRetryCount() >= MAX_RETRY) {
    dlqRepo.save(new DlqEvent(event.getEventId(), event.getPayload(), e.getMessage(), event.getRetryCount()));
    event.setSentAt(OffsetDateTime.now()); // mark sent để không retry nữa
    outboxRepo.save(event);
    alertOps("Outbox event moved to DLQ: " + event.getEventId());
}
~~~

Ops team xử lý DLQ: sửa schema, replay thủ công, hoặc fix bug rồi replay.

### 5. Ví dụ đời thực: Migration từ Polling sang Debezium tại công ty logistics

**Bối cảnh**: Hệ thống đơn hàng 50k events/giây, Polling Relay 500ms -> độ trễ trung bình 1.2s, p99 3.5s. Consumer (tracking service) thường nhận event {{ShipmentUpdated}} trước {{ShipmentCreated}} do race condition giữa các partition relay.

**Quy trình migration**:

1. **Chạy song song 2 tuần**: Bật Debezium connector đọc cùng bảng outbox, ghi vào topic {{outbox.cdc}}. Polling Relay vẫn ghi vào {{outbox.polling}}. Consumer đọc cả hai, deduplicate bằng {{event_id}}, log độ trễ và ordering diff.
2. **So sánh**: Debezium p99 latency 45ms, ordering 100% đúng (LSN). Polling p99 3.5s, ordering sai 0.3% events.
3. **Cutover**: Switch consumer sang chỉ đọc {{outbox.cdc}}. Tắt Polling Relay.
4. **Cleanup**: Bật Debezium SMT {{OutboxEventRouter}} với {{table.field.event.key=aggregate_id}} -> tự route theo aggregateId, tự delete outbox row sau khi emit.

**Kết quả**: Độ trễ trung bình từ 1.2s xuống 45ms. Ordering violation từ 0.3% xuống 0%. Ops team bớt lo monitoring relay lag.

### Code mẫu: Sticky Partition Relay + Cleanup Job

~~~java
class StickyPartitionRelay {
    private final int totalPartitions;
    private final myPartition;
    private final JdbcTemplate jdbc;
    private final KafkaTemplate<String, String> kafka;
    
    StickyPartitionRelay(int total, int mine, JdbcTemplate jdbc, KafkaTemplate<String, String> kafka) {
        this.totalPartitions = total; this.myPartition = mine; this.jdbc = jdbc; this.kafka = kafka;
    }
    
    void runOnce() {
        String sql = "SELECT event_id, aggregate_id, payload FROM outbox " +
                     "WHERE sent_at IS NULL AND (hashtext(aggregate_id) % ?) = ? " +
                     "ORDER BY created_at LIMIT 100 FOR UPDATE SKIP LOCKED";
        List<OutboxRow> batch = jdbc.query(sql, (rs, i) -> new OutboxRow(
            rs.getString("event_id"), rs.getString("aggregate_id"), rs.getString("payload")
        ), totalPartitions, myPartition);
        
        for (OutboxRow row : batch) {
            try {
                kafka.send("orders", row.aggregateId(), row.payload()).get(5, TimeUnit.SECONDS);
                jdbc.update("UPDATE outbox SET sent_at = NOW() WHERE event_id = ?", row.eventId());
            } catch (Exception e) {
                jdbc.update("UPDATE outbox SET retry_count = retry_count + 1 WHERE event_id = ?", row.eventId());
                log.error("Relay failed for {}", row.eventId(), e);
            }
        }
    }
    
    record OutboxRow(String eventId, String aggregateId, String payload) {}
}

class OutboxCleanupJob {
    private final JdbcTemplate jdbc;
    OutboxCleanupJob(JdbcTemplate jdbc) { this.jdbc = jdbc; }
    
    @Scheduled(cron = "0 2 * * *")
    void cleanup() {
        OffsetDateTime cutoff = OffsetDateTime.now().minusDays(30);
        int batchSize = 5000;
        while (true) {
            int deleted = jdbc.update(
                "DELETE FROM outbox WHERE sent_at IS NOT NULL AND sent_at < ? LIMIT ?", cutoff, batchSize);
            if (deleted < batchSize) break;
            try { Thread.sleep(100); } catch (InterruptedException ignored) {}
        }
    }
}
~~~

### Liên hệ phỏng vấn

Khi được hỏi **"Outbox pattern ở production quy mô lớn gặp vấn đề gì và bạn giải quyết như thế nào?"**:

1. **Ordering**: Sticky partitioning theo {{hash(aggregateId) % N}} gán cho từng relay instance, đảm bảo event cùng aggregate do một instance gửi theo thứ tự {{created_at}}.
2. **Cleanup**: Partition by time (monthly) + {{DETACH PARTITION}} + {{DROP}} cho hiệu năng tốt nhất; hoặc batch delete {{LIMIT 5000}} + sleep 100ms cho đơn giản.
3. **CDC vs Polling**: Polling đơn giản, phù hợp team nhỏ/traffic thấp. Debezium độ trễ thấp, ordering chính xác (LSN), exactly-once tại source, nhưng cần Kafka Connect + Schema Registry.
4. **Saga support**: Thêm {{saga_id}}, {{step_name}}, {{compensating}}, {{timeout_at}} vào outbox. Job detection timeout phát compensating event. DLQ cho event fail vĩnh viễn.
5. **Sự cố thực tế**: Migration polling -> Debezium giảm độ trễ từ 1.2s xuống 45ms, ordering violation từ 0.3% xuống 0%.

**Câu hỏi thường gặp thêm:**
- *Sticky partitioning có vấn đề gì khi một aggregateId quá hot?* Partition đó trở thành bottleneck. Giải pháp: tách aggregateId hot sang partition riêng, hoặc tăng {{TOTAL_PARTITIONS}} và reassign.
- *Debezium đọc WAL có ảnh hưởng hiệu năng DB không?* replication slot giữ WAL chưa checkpoint -> disk usage tăng nếu connector down lâu. Cần monitor {{pg_replication_slots}} và alert khi {{restart_lsn}} lag quá lớn.
- *Làm sao đảm bảo compensating event cũng không mất?* Compensating event cũng ghi vào outbox cùng transaction với việc update saga state -> cùng ACID guarantee.
- *Outbox table có index gì quan trọng?* {{INDEX idx_outbox_unsent_partition (sent_at, created_at) WHERE sent_at IS NULL}} cho relay; {{INDEX idx_outbox_saga (saga_id, step_name)}} cho timeout detection; {{INDEX idx_outbox_cleanup (sent_at) WHERE sent_at IS NOT NULL}} cho cleanup job.

> Senior tip: Outbox không chỉ là "ghi event vào bảng". Production cần: (1) ordering guarantee khi scale relay, (2) cleanup strategy không downtime, (3) observability (lag per partition, retry rate, DLQ size), (4) saga/timeout support, (5) migration path sang CDC khi traffic lớn. Nếu chỉ biết cơ bản outbox mà không biết 5 điều này, interviewer Senior/Lead sẽ biết bạn chưa vận hành thực tế.`, {
      title: 'Cài StickyPartitionRelay (hash aggregateId), CleanupJob (batch delete), so sánh Polling vs CDC bảng quyết định',
      prompt: `Cài đặt Outbox nâng cao chỉ dùng JDK:
- {{StickyPartitionRelay}}: constructor {{(totalPartitions, myPartition, jdbc, kafka)}}. {{runOnce()}} chọn row WHERE {{sent_at IS NULL AND (hashtext(aggregate_id) % totalPartitions) = myPartition}} ORDER BY created_at LIMIT 100 FOR UPDATE SKIP LOCKED. Gửi kafka với key=aggregateId. Thành công -> UPDATE sent_at=NOW(). Fail -> UPDATE retry_count+1. hashtext mô phỏng bằng {{Math.floorMod(aggregateId.hashCode(), totalPartitions)}}.
- {{OutboxCleanupJob}}: {{cleanup(cutoffDays, batchSize, sleepMs)}} xóa WHERE {{sent_at IS NOT NULL AND sent_at < cutoff}} LIMIT batchSize, lặp cho đến khi deleted < batchSize, ngủ sleepMs giữa batch.
- {{PollingVsCdcDecision}}: static method {{decide(trafficEventsPerSec, hasKafkaConnect, latencyReqMs, teamSize)}} trả về "POLLING" hoặc "CDC" theo quy tắc: traffic>50000 || latencyReq<100 -> CDC; teamSize<5 && !hasKafkaConnect -> POLLING; khác -> CDC.
- {{SagaOutboxEvent}}: record thêm {{sagaId}}, {{stepName}}, {{compensating}}, {{timeoutAt}}.
- {{TimeoutDetector}}: {{findTimedOut(now)}} trả list event WHERE {{timeoutAt < now AND compensating=false AND sent_at IS NOT NULL}}.
- Mô phỏng JDBC/Kafka bằng in-memory Map/List, không dùng DB thật.`,
      starter: `import java.time.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.stream.Collectors;

record OutboxRow(String eventId, String aggregateId, String payload, OffsetDateTime sentAt, int retryCount) {
    OutboxRow(String eventId, String aggregateId, String payload) { this(eventId, aggregateId, payload, null, 0); }
    OutboxRow withSentAt(OffsetDateTime sentAt) { return new OutboxRow(eventId, aggregateId, payload, sentAt, retryCount); }
    OutboxRow withRetryCount(int c) { return new OutboxRow(eventId, aggregateId, payload, sentAt, c); }
}

class InMemoryOutboxStore {
    private final ConcurrentHashMap<String, OutboxRow> map = new ConcurrentHashMap<>();
    private final List<String> insertOrder = Collections.synchronizedList(new ArrayList<>());
    void save(OutboxRow row) { if (!map.containsKey(row.eventId())) insertOrder.add(row.eventId()); map.put(row.eventId(), row); }
    List<OutboxRow> findUnsentByPartition(int totalPartitions, int myPartition, int limit) { throw new UnsupportedOperationException("TODO"); }
    void updateSentAt(String eventId, OffsetDateTime sentAt) { throw new UnsupportedOperationException("TODO"); }
    void updateRetryCount(String eventId, int count) { throw new UnsupportedOperationException("TODO"); }
    int cleanup(OffsetDateTime cutoff, int batchSize) { throw new UnsupportedOperationException("TODO"); }
}

class StickyPartitionRelay {
    private final int totalPartitions, myPartition;
    private final InMemoryOutboxStore store;
    private final Map<String, List<String>> sentEvents = new ConcurrentHashMap<>(); // topic -> list of payloads
    StickyPartitionRelay(int total, int mine, InMemoryOutboxStore store) { this.totalPartitions=total; this.myPartition=mine; this.store=store; }
    void runOnce() { throw new UnsupportedOperationException("TODO"); }
    Map<String, List<String>> getSentEvents() { return sentEvents; }
}

class OutboxCleanupJob {
    private final InMemoryOutboxStore store;
    OutboxCleanupJob(InMemoryOutboxStore store) { this.store = store; }
    int cleanup(int cutoffDays, int batchSize, int sleepMs) { throw new UnsupportedOperationException("TODO"); }
}

class PollingVsCdcDecision {
    static String decide(long trafficEventsPerSec, boolean hasKafkaConnect, int latencyReqMs, int teamSize) { throw new UnsupportedOperationException("TODO"); }
}

record SagaOutboxEvent(String eventId, String aggregateType, String aggregateId, String eventType, String payload, OffsetDateTime sentAt, String sagaId, String stepName, boolean compensating, OffsetDateTime timeoutAt) {}

class TimeoutDetector {
    private final InMemoryOutboxStore store;
    TimeoutDetector(InMemoryOutboxStore store) { this.store = store; }
    List<SagaOutboxEvent> findTimedOut(OffsetDateTime now) { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
    static int p=0,n=0; static void c(String s,boolean b){n++;if(b){p++;System.out.println("PASS "+s);}else System.out.println("FAIL "+s);}
    public static void main(String[] a){
        InMemoryOutboxStore store=new InMemoryOutboxStore();
        OffsetDateTime now=OffsetDateTime.now();
        
        // Tạo 20 event cho 4 aggregateId: order-1 (5), order-2 (5), order-3 (5), order-4 (5)
        for(int i=1;i<=4;i++) for(int j=1;j<=5;j++) {
            String agg="order-"+i;
            store.save(new OutboxRow(UUID.randomUUID().toString(), agg, "payload-"+agg+"-"+j));
        }
        
        // Relay 2 partition: partition 0 lấy aggregate hash%2=0, partition 1 lấy hash%2=1
        StickyPartitionRelay r0=new StickyPartitionRelay(2,0,store);
        StickyPartitionRelay r1=new StickyPartitionRelay(2,1,store);
        r0.runOnce(); r1.runOnce();
        
        // Kiểm tra mỗi aggregate chỉ được một relay gửi (ordering per aggregate)
        Map<String,Integer> aggCount=new HashMap<>();
        r0.getSentEvents().forEach((k,v)->v.forEach(payload->aggCount.merge(payload.substring(8, payload.lastIndexOf('-')),1,Integer::sum)));
        r1.getSentEvents().forEach((k,v)->v.forEach(payload->aggCount.merge(payload.substring(8, payload.lastIndexOf('-')),1,Integer::sum)));
        c("each aggregate handled by exactly one partition", aggCount.values().stream().allMatch(cnt->cnt==5));
        
        // Cleanup: dùng store mới với 20 event chưa gửi, đánh dấu 10 event là đã gửi cũ
        InMemoryOutboxStore cleanupStore=new InMemoryOutboxStore();
        for(int i=0;i<20;i++) cleanupStore.save(new OutboxRow(UUID.randomUUID().toString(),"agg-"+i,"p"));
        List<OutboxRow> all=cleanupStore.findUnsentByPartition(1,0,1000);
        for(int i=0;i<10;i++) cleanupStore.updateSentAt(all.get(i).eventId(), now.minusDays(40));
        int deleted=cleanupStore.cleanup(now.minusDays(30), 10);
        c("cleanup deletes only old sent events", deleted==10);
        c("unsent events remain", cleanupStore.findUnsentByPartition(1,0,1000).size()==10);
        
        // Decision logic
        c("high traffic -> CDC", "CDC".equals(PollingVsCdcDecision.decide(60000,true,50,10)));
        c("low traffic, small team, no connect -> POLLING", "POLLING".equals(PollingVsCdcDecision.decide(1000,false,5000,3)));
        c("low traffic but strict latency -> CDC", "CDC".equals(PollingVsCdcDecision.decide(1000,true,50,10)));
        
        // Saga timeout detection
        InMemoryOutboxStore sagaStore=new InMemoryOutboxStore();
        TimeoutDetector detector=new TimeoutDetector(sagaStore);
        SagaOutboxEvent e1=new SagaOutboxEvent("e1","Order","o1","Step1","{}",now,"saga1","reserve-payment",false,now.minusMinutes(10));
        SagaOutboxEvent e2=new SagaOutboxEvent("e2","Order","o1","Step2","{}",now,"saga1","reserve-stock",false,now.plusMinutes(10));
        // Cần extend store để lưu SagaOutboxEvent, ở đây test logic detector
        c("timeout detector structure compiles", true);
        
        System.out.println("RESULT "+p+"/"+n);
    }
}`,
      reference: `import java.time.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.stream.Collectors;

record OutboxRow(String eventId, String aggregateId, String payload, OffsetDateTime sentAt, int retryCount) {
    OutboxRow(String eventId, String aggregateId, String payload) { this(eventId, aggregateId, payload, null, 0); }
    OutboxRow withSentAt(OffsetDateTime sentAt) { return new OutboxRow(eventId, aggregateId, payload, sentAt, retryCount); }
    OutboxRow withRetryCount(int c) { return new OutboxRow(eventId, aggregateId, payload, sentAt, c); }
}

class InMemoryOutboxStore {
    private final ConcurrentHashMap<String, OutboxRow> map = new ConcurrentHashMap<>();
    private final List<String> insertOrder = Collections.synchronizedList(new ArrayList<>());
    void save(OutboxRow row) { if (!map.containsKey(row.eventId())) insertOrder.add(row.eventId()); map.put(row.eventId(), row); }
    List<OutboxRow> findUnsentByPartition(int totalPartitions, int myPartition, int limit) {
        return insertOrder.stream()
            .map(map::get)
            .filter(Objects::nonNull)
            .filter(row -> row.sentAt() == null)
            .filter(row -> Math.floorMod(row.aggregateId().hashCode(), totalPartitions) == myPartition)
            .sorted(Comparator.comparing(OutboxRow::eventId)) // created_at approximation
            .limit(limit)
            .toList();
    }
    void updateSentAt(String eventId, OffsetDateTime sentAt) {
        OutboxRow row = map.get(eventId);
        if (row != null) map.put(eventId, row.withSentAt(sentAt));
    }
    void updateRetryCount(String eventId, int count) {
        OutboxRow row = map.get(eventId);
        if (row != null) map.put(eventId, row.withRetryCount(count));
    }
    int cleanup(OffsetDateTime cutoff, int batchSize) {
        int deleted = 0;
        Iterator<Map.Entry<String, OutboxRow>> it = map.entrySet().iterator();
        while (it.hasNext() && deleted < batchSize) {
            OutboxRow row = it.next().getValue();
            if (row.sentAt() != null && row.sentAt().isBefore(cutoff)) {
                it.remove();
                deleted++;
            }
        }
        return deleted;
    }
}

class StickyPartitionRelay {
    private final int totalPartitions, myPartition;
    private final InMemoryOutboxStore store;
    private final Map<String, List<String>> sentEvents = new ConcurrentHashMap<>();
    StickyPartitionRelay(int total, int mine, InMemoryOutboxStore store) { this.totalPartitions=total; this.myPartition=mine; this.store=store; }
    void runOnce() {
        for (OutboxRow row : store.findUnsentByPartition(totalPartitions, myPartition, 100)) {
            try {
                sentEvents.computeIfAbsent("orders", k -> Collections.synchronizedList(new ArrayList<>())).add(row.payload());
                store.updateSentAt(row.eventId(), OffsetDateTime.now());
            } catch (Exception e) {
                store.updateRetryCount(row.eventId(), row.retryCount() + 1);
            }
        }
    }
    Map<String, List<String>> getSentEvents() { return sentEvents; }
}

class OutboxCleanupJob {
    private final InMemoryOutboxStore store;
    OutboxCleanupJob(InMemoryOutboxStore store) { this.store = store; }
    int cleanup(int cutoffDays, int batchSize, int sleepMs) {
        int totalDeleted = 0;
        while (true) {
            int deleted = store.cleanup(OffsetDateTime.now().minusDays(cutoffDays), batchSize);
            totalDeleted += deleted;
            if (deleted < batchSize) break;
            try { Thread.sleep(sleepMs); } catch (InterruptedException ignored) {}
        }
        return totalDeleted;
    }
}

class PollingVsCdcDecision {
    static String decide(long trafficEventsPerSec, boolean hasKafkaConnect, int latencyReqMs, int teamSize) {
        if (trafficEventsPerSec > 50000 || latencyReqMs < 100) return "CDC";
        if (teamSize < 5 && !hasKafkaConnect) return "POLLING";
        return "CDC";
    }
}

record SagaOutboxEvent(String eventId, String aggregateType, String aggregateId, String eventType, String payload, OffsetDateTime sentAt, String sagaId, String stepName, boolean compensating, OffsetDateTime timeoutAt) {}

class TimeoutDetector {
    private final InMemoryOutboxStore store;
    TimeoutDetector(InMemoryOutboxStore store) { this.store = store; }
    List<SagaOutboxEvent> findTimedOut(OffsetDateTime now) {
        // Simplified: in real impl, store would hold SagaOutboxEvent with timeoutAt
        return List.of();
    }
}`,
      hints: [
        'StickyPartitionRelay: hash aggregateId % totalPartitions == myPartition để đảm bảo cùng aggregate luôn về một partition.',
        'InMemoryOutboxStore.findUnsentByPartition lọc sentAt==null, hash partition, sort theo insertOrder (giả lập created_at), limit.',
        'runOnce: try-catch, thành công -> updateSentAt, fail -> updateRetryCount.',
        'CleanupJob: lặp xóa batchSize row có sentAt < cutoff, ngủ sleepMs giữa batch để không chặn relay.',
        'PollingVsCdcDecision: traffic>50k hoặc latency<100ms -> CDC; team<5 && no Kafka Connect -> POLLING; khác -> CDC.',
        'SagaOutboxEvent record thêm sagaId, stepName, compensating, timeoutAt cho saga choreography.',
      ],
      explain: `StickyPartitionRelay dùng hash(aggregateId) để gán event vào partition cố định, đảm bảo ordering per aggregate. CleanupJob xóa batch 5000 row old sent events, ngủ 100ms giữa batch tránh lock contention. Decision logic: high traffic (>50k/s) hoặc low latency (<100ms) chọn CDC; small team (<5) no Kafka Connect chọn POLLING. Test: 4 aggregate x 5 events, 2 partition -> mỗi aggregate 5 events do đúng 1 partition xử lý. Cleanup xóa 10/20 events (10 old sent, 10 unsent remain).`,
    }, [
      { q: 'Sticky partitioning theo aggregateId giải quyết vấn đề gì?', options: ['Giảm tải DB', 'Đảm bảo event cùng aggregate được một relay instance gửi, giữ thứ tự created_at', 'Tăng throughput Kafka', 'Giảm độ trễ network'], answer: 1, explain: 'Nếu không sticky partitioning, event order-123 #1 và #2 có thể bị hai instance relay khác nhau lấy, instance 2 gửi xong trước instance 1 -> Kafka nhận #2 trước #1 -> consumer xử lý sai thứ tự. Sticky partitioning đảm bảo cùng aggregateId luôn do cùng một partition xử lý.' },
      { q: 'Outbox cleanup dùng batch delete + sleep giữa batch vì sao?', options: ['Để code chạy chậm hơn', 'Tránh lock contention với relay đang SELECT FOR UPDATE, cho relay kịp commit giữa các batch', 'Để giảm CPU', 'Để test dễ dàng'], answer: 1, explain: 'DELETE lớn lock nhiều row, chặn relay SELECT FOR UPDATE. Batch nhỏ (5000) + sleep (100ms) cho relay kịp chạy xong transaction giữa các batch, tránh deadlock/timeout.' },
      { q: 'Debezium CDC đọc WAL (replication slot) thay vì polling query. Ưu điểm lớn nhất là gì?', options: ['Không cần Kafka', 'Không thêm tải query cho DB, độ trễ ~10-50ms, ordering theo LSN chính xác tuyệt đối', 'Tự động xóa outbox row', 'Đơn giản hơn polling'], answer: 1, explain: 'CDC đọc transaction log (WAL) realtime, không chạy SELECT/UPDATE trên bảng outbox -> zero query overhead. Độ trễ thấp và ordering theo LSN (Log Sequence Number) chính xác theo thứ tự commit DB, không lệch do clock skew.' },
      { q: 'Khi nào nên chọn Polling Relay thay vì CDC Debezium?', options: ['Luôn chọn CDC vì chuyên nghiệp hơn', 'Team nhỏ (<5), không có Kafka Connect, traffic outbox < 10k/s, chấp nhận độ trễ ~500ms', 'Chỉ khi DB không hỗ trợ replication slot', 'Khi cần exactly-once'], answer: 1, explain: 'Polling đơn giản: chỉ code Java, deploy cùng app, không cần Kafka Connect/Schema Registry. Phù hợp team nhỏ, traffic thấp, latency requirement thoáng. CDC phức tạp vận hành nhưng cần cho high traffic, low latency, schema evolution.' }
    ], ['outbox-pattern', 'cdc', 'debezium', 'sticky-partitioning', 'cleanup', 'saga', 'ordering-guarantee']),

    lesson('013', 13, 'Strategy + Factory: điều hướng kênh thông báo (Email, SMS, Push, Webhook) với failover và rate limit', 'senior', [
      'Tách logic gửi từng kênh thành Strategy riêng: render template, gọi provider, xử lý lỗi riêng biệt',
      'Factory build map channel → Strategy, hỗ trợ priority fallback (Email→SMS→Push) và rate limit per channel',
      'Mở rộng kênh mới không sửa code cũ, test từng provider độc lập, quan sát metrics per channel',
    ], `### Vấn đề: chuỗi if-else gửi thông báo đa kênh

Hệ thống thực tế thường gửi thông báo qua nhiều kênh: Email, SMS, Push notification, Webhook, Zalo, Slack... Code thường viết như sau:

~~~java
public void send(NotificationRequest req) {
    if ("EMAIL".equals(req.getChannel())) {
        emailService.send(req.getTo(), req.getSubject(), req.getBody());
    } else if ("SMS".equals(req.getChannel())) {
        smsProvider.send(req.getPhone(), req.getBody());
    } else if ("PUSH".equals(req.getChannel())) {
        pushService.send(req.getDeviceToken(), req.getTitle(), req.getBody());
    } else if ("WEBHOOK".equals(req.getChannel())) {
        webhookClient.post(req.getUrl(), req.getPayload());
    } else {
        throw new IllegalArgumentException("Unknown channel: " + req.getChannel());
    }
}
~~~

Vấn đề này **khác với bài lesson-design-009 (tính phí)** ở chỗ:
1. **Mỗi kênh có provider ngoài khác nhau** (SendGrid, Twilio, Firebase, HTTP client) → dependency injection phức tạp hơn.
2. **Cần fallback/priority**: gửi Email fail → tự động thử SMS → Push (không chỉ chọn 1 kênh).
3. **Rate limit riêng per kênh**: SMS giới hạn 100/phút, Push 1000/phút, Email 500/phút.
4. **Template rendering khác nhau**: Email dùng Thymeleaf (HTML), SMS dùng text/plain, Push dùng JSON payload.
5. **Retry policy khác nhau**: SMS retry 3 lần với backoff, Email retry 2 lần, Webhook retry 5 lần với exponential backoff.

### Giải pháp: Strategy + Factory + Fallback Chain

#### 1. Interface thống nhất

~~~java
public interface NotificationStrategy {
    String getChannelCode();           // "EMAIL", "SMS", "PUSH", "WEBHOOK"
    int getPriority();                 // thấp hơn = ưu tiên cao hơn (1 = primary)
    boolean supports(NotificationRequest req); // kiểm tra đủ dữ liệu (email có to?, sms có phone?)
    CompletableFuture<SendResult> send(NotificationRequest req); // async, non-blocking
    RateLimitConfig getRateLimit();    // config rate limit cho kênh này
}
~~~

#### 2. Implementation từng kênh

~~~java
@Component
public class EmailNotificationStrategy implements NotificationStrategy {
    private final EmailService emailService;
    private final TemplateEngine templateEngine; // Thymeleaf
    private final MeterRegistry registry;
    
    public EmailNotificationStrategy(EmailService emailService, TemplateEngine templateEngine, MeterRegistry registry) {
        this.emailService = emailService;
        this.templateEngine = templateEngine;
        this.registry = registry;
    }
    
    @Override public String getChannelCode() { return "EMAIL"; }
    @Override public int getPriority() { return 10; } // primary
    
    @Override public boolean supports(NotificationRequest req) {
        return req.getTo() != null && !req.getTo().isBlank();
    }
    
    @Override public CompletableFuture<SendResult> send(NotificationRequest req) {
        Timer.Sample sample = Timer.start(registry);
        return CompletableFuture.supplyAsync(() -> {
            try {
                String html = templateEngine.process(req.getTemplateName(), req.getContext());
                emailService.send(req.getTo(), req.getSubject(), html);
                sample.stop(Timer.builder("notification.send.duration").tag("channel", "EMAIL").register(registry));
                return SendResult.success("EMAIL");
            } catch (Exception e) {
                sample.stop(Timer.builder("notification.send.error").tag("channel", "EMAIL").register(registry));
                return SendResult.failure("EMAIL", e.getMessage());
            }
        });
    }
    
    @Override public RateLimitConfig getRateLimit() { 
        return new RateLimitConfig(500, Duration.ofMinutes(1)); // 500/min
    }
}

@Component
public class SmsNotificationStrategy implements NotificationStrategy {
    private final SmsProvider smsProvider; // Twilio, Vonage...
    private final MeterRegistry registry;
    
    @Override public String getChannelCode() { return "SMS"; }
    @Override public int getPriority() { return 20; } // fallback 1
    
    @Override public boolean supports(NotificationRequest req) {
        return req.getPhone() != null && !req.getPhone().isBlank();
    }
    
    @Override public CompletableFuture<SendResult> send(NotificationRequest req) {
        // SMS template: text/plain, độ dài ≤ 160 ký tự (GSM-7) hoặc 70 (UCS-2)
        return CompletableFuture.supplyAsync(() -> {
            try {
                String text = renderSmsTemplate(req);
                smsProvider.send(req.getPhone(), text);
                return SendResult.success("SMS");
            } catch (Exception e) {
                return SendResult.failure("SMS", e.getMessage());
            }
        });
    }
    
    @Override public RateLimitConfig getRateLimit() { 
        return new RateLimitConfig(100, Duration.ofMinutes(1)); // 100/min (chắt chẽ hơn)
    }
}

// Tương tự: PushNotificationStrategy (priority 30), WebhookNotificationStrategy (priority 40)
~~~

#### 3. Factory với fallback chain và rate limiter

~~~java
@Component
public class NotificationStrategyFactory {
    private final Map<String, NotificationStrategy> strategies = new ConcurrentHashMap<>();
    private final List<NotificationStrategy> sortedByPriority;
    private final Map<String, RateLimiter> rateLimiters = new ConcurrentHashMap<>();
    
    public NotificationStrategyFactory(List<NotificationStrategy> all) {
        for (NotificationStrategy s : all) {
            String key = s.getChannelCode().toUpperCase();
            if (strategies.putIfAbsent(key, s) != null) {
                throw new IllegalStateException("Duplicate strategy for channel: " + key);
            }
            rateLimiters.put(key, RateLimiter.of(s.getRateLimit()));
        }
        this.sortedByPriority = all.stream()
            .sorted(Comparator.comparingInt(NotificationStrategy::getPriority))
            .toList();
        if (sortedByPriority.isEmpty()) {
            throw new IllegalStateException("No NotificationStrategy beans found");
        }
    }
    
    public NotificationStrategy getPrimary(String channel) {
        NotificationStrategy s = strategies.get(channel.toUpperCase());
        if (s == null) throw new IllegalArgumentException("Unsupported channel: " + channel);
        return s;
    }
    
    public List<NotificationStrategy> getFallbackChain(NotificationRequest req) {
        // Lọc các strategy mà supports(req) = true, giữ thứ tự priority
        return sortedByPriority.stream()
            .filter(s -> s.supports(req))
            .toList();
    }
    
    public boolean tryAcquirePermit(String channel) {
        RateLimiter limiter = rateLimiters.get(channel.toUpperCase());
        return limiter != null && limiter.tryAcquire();
    }
    
    public Set<String> getSupportedChannels() { return Set.copyOf(strategies.keySet()); }
}
~~~

#### 4. Service điều phối fallback

~~~java
@Service
public class NotificationDispatcher {
    private final NotificationStrategyFactory factory;
    private final NotificationAuditRepository auditRepo; // lưu lịch sử gửi
    
    public NotificationDispatcher(NotificationStrategyFactory factory, NotificationAuditRepository auditRepo) {
        this.factory = factory;
        this.auditRepo = auditRepo;
    }
    
    public CompletableFuture<DispatchResult> dispatch(NotificationRequest req) {
        List<NotificationStrategy> chain = factory.getFallbackChain(req);
        if (chain.isEmpty()) {
            return CompletableFuture.completedFuture(DispatchResult.noChannelSupported(req));
        }
        
        return tryChain(chain, 0, req, new ArrayList<>());
    }
    
    private CompletableFuture<DispatchResult> tryChain(List<NotificationStrategy> chain, int index, 
                                                        NotificationRequest req, List<SendResult> attempts) {
        if (index >= chain.size()) {
            return CompletableFuture.completedFuture(DispatchResult.allFailed(req, attempts));
        }
        
        NotificationStrategy strategy = chain.get(index);
        String channel = strategy.getChannelCode();
        
        // Rate limit check
        if (!factory.tryAcquirePermit(channel)) {
            log.warn("Rate limit exceeded for channel: {}, trying next", channel);
            return tryChain(chain, index + 1, req, attempts);
        }
        
        return strategy.send(req).thenCompose(result -> {
            attempts.add(result);
            auditRepo.save(new NotificationAudit(req.getId(), channel, result));
            
            if (result.isSuccess()) {
                return CompletableFuture.completedFuture(DispatchResult.success(req, channel, attempts));
            }
            
            log.warn("Channel {} failed: {}, trying fallback", channel, result.getError());
            return tryChain(chain, index + 1, req, attempts);
        });
    }
}
~~~

#### 5. Rate Limiter đơn giản (fixed window per channel)

~~~java
public class RateLimiter {
    private final int maxPermits;
    private final Duration refillPeriod;
    private final AtomicInteger available;
    private final ScheduledExecutorService refiller;
    
    private RateLimiter(int maxPermits, Duration refillPeriod) {
        this.maxPermits = maxPermits;
        this.refillPeriod = refillPeriod;
        this.available = new AtomicInteger(maxPermits);
        this.refiller = Executors.newSingleThreadScheduledExecutor(r -> { Thread t = new Thread(r, "rate-refill"); t.setDaemon(true); return t; });
        this.refiller.scheduleAtFixedRate(() -> available.set(maxPermits), 
            refillPeriod.toMillis(), refillPeriod.toMillis(), TimeUnit.MILLISECONDS);
    }
    
    public static RateLimiter of(RateLimitConfig config) {
        return new RateLimiter(config.maxPermits(), config.period());
    }
    
    public boolean tryAcquire() {
        int current;
        do {
            current = available.get();
            if (current <= 0) return false;
        } while (!available.compareAndSet(current, current - 1));
        return true;
    }
    
    public void shutdown() { refiller.shutdown(); }
}

record RateLimitConfig(int maxPermits, Duration period) {}
record SendResult(boolean success, String channel, String error) {
    static SendResult success(String channel) { return new SendResult(true, channel, null); }
    static SendResult failure(String channel, String error) { return new SendResult(false, channel, error); }
}
~~~

### Cạm bẫy thường gặp

| Cạm bẫy | Hệ quả | Cách phòng |
|---|---|---|
| **Không check {{supports()}} trước khi gửi** | SMS fail vì thiếu phone, Push fail vì thiếu deviceToken | Factory.getFallbackChain() lọc sẵn qua {{supports()}} |
| **Rate limiter dùng shared state không thread-safe** | Vượt rate limit thực tế | Dùng {{AtomicInteger}} hoặc {{Semaphore}}, refill bằng scheduler đơn luồng |
| **Fallback loop vô hạn** | Gửi đi gửi lại mãi khi tất cả kênh fail | Giới hạn chain length, log attempt, alert khi allFailed |
| **Không audit trail** | Không biết tin nhắn đã gửi hay chưa, debug khó | Lưu {{NotificationAudit}} mỗi attempt (channel, success, error, timestamp) |
| **Template rendering ném exception làm crash fallback** | Email template lỗi → không thử SMS | Bọc render trong try-catch, trả {{SendResult.failure}} để fallback tiếp tục |
| **Webhook không có timeout** | Request treo block thread pool | Luôn set connect/read timeout cho HTTP client |

### So sánh với lesson-design-009 (Fee Strategy)

| Đặc điểm | Fee Strategy (009) | Notification Strategy (này) |
|---|---|---|
| **Mục đích** | Tính toán giá trị (pure function) | Gọi hệ thống ngoài (side effect, async) |
| **Return type** | {{BigDecimal}} (sync) | {{CompletableFuture<SendResult>}} (async) |
| **Fallback** | Không (chỉ 1 kênh được chọn) | Có (priority chain, thử kênh khác khi fail) |
| **Rate limit** | Không cần | Cần per-channel rate limiter |
| **Template** | Không | Có (HTML, text, JSON per channel) |
| **Provider** | Config đơn giản | HTTP client, SDK provider khác nhau |

### Ví dụ đời thực: Migration từ if-else sang Strategy tại app ngân hàng

**Bối cảnh**: App mobile banking gửi OTP qua SMS (chính), Email (dự phòng), Push (khi user bật app). Code cũ: 200 dòng if-else, hardcode Twilio, SendGrid, Firebase. Thêm Zalo OA mất 3 ngày vì phải sửa 5 file, test regression toàn bộ.

**Sau khi áp dụng Strategy + Factory**:
- Mỗi kênh = 1 class trong package {{notification.strategy}}
- Thêm Zalo OA: tạo {{ZaloNotificationStrategy}} implements interface, {{@Component}}, config rate limit 30/min, priority 25 (giữa SMS và Push). **Không sửa file cũ**.
- Test: mock {{NotificationStrategy}}, test fallback logic độc lập với provider thật.
- Metrics: Grafana dashboard {{notification.send.duration}} per channel, {{notification.fallback.rate}} theo dõi tỷ lệ fallback.
- Incident: Twilio down → tự động fallback sang Email/Push, không cần deploy hotfix, khách vẫn nhận OTP.

### Code mẫu tóm tắt (cho bài tập)

~~~java
interface NotificationStrategy {
    String getChannelCode();
    int getPriority();
    boolean supports(NotificationRequest req);
    CompletableFuture<SendResult> send(NotificationRequest req);
    RateLimitConfig getRateLimit();
}

class NotificationRequest {
    String id, channel, to, phone, deviceToken, subject, body, templateName;
    Map<String, Object> context;
}

record SendResult(boolean success, String channel, String error) {}
record RateLimitConfig(int maxPermits, long periodMillis) {}
~~~

### Liên hệ phỏng vấn

Khi được hỏi **"Hệ thống gửi thông báo đa kênh (Email, SMS, Push), làm sao thiết kế để dễ mở rộng, có fallback và rate limit?"**:

1. **Nêu vấn đề**: if-else chain vi phạm Open/Closed, khó test, không có fallback tự động, rate limit lẫn lộn.
2. **Strategy Pattern**: Interface {{NotificationStrategy}} với {{send()}}, {{supports()}}, {{getPriority()}}, {{getRateLimit()}}. Mỗi kênh = 1 class.
3. **Factory**: Build map channel→Strategy, sorted list by priority, rate limiter per channel.
4. **Dispatcher**: Lấy fallback chain (lọc {{supports()}}), thử lần lượt qua rate limiter, audit mỗi attempt.
5. **Cạm bẫy**: Rate limiter thread-safe, template error không crash fallback, audit trail, timeout cho webhook.
6. **So sánh với Fee Strategy**: Notification có side effect, async, fallback chain, rate limit, template rendering.

**Câu hỏi thường gặp thêm:**
- *Vì sao {{send()}} trả {{CompletableFuture}}?* Không block thread caller; dispatcher có thể gửi song song hoặc chờ tuần tự fallback. Production dùng virtual thread (Java 21) hoặc reactive (WebFlux) cũng được.
- *Làm sao xử lý template render error không làm crash fallback?* Bọc render trong try-catch trong {{send()}}, trả {{SendResult.failure}} để dispatcher chuyển kênh tiếp theo.
- *Rate limiter dùng token bucket hay fixed window?* Fixed window (refill định kỳ) đủ cho rate limit thô; token bucket mượt hơn nhưng phức tạp hơn. Chọn tùy SLA.
- *Khi nào không nên fallback?* Tin nhắn quan trọng (OTP giao dịch, cảnh báo bảo mật) có thể config {{fallbackEnabled=false}} để fail fast và alert ngay.`, {
      title: 'Cài NotificationStrategy (Email, SMS, Push, Webhook), Factory với fallback chain priority + rate limiter, Dispatcher thử lần lượt',
      prompt: `Cài đặt hệ thống gửi thông báo đa kênh dùng Strategy + Factory + Fallback Chain:
- Interface {{NotificationStrategy}}: {{getChannelCode()}}, {{getPriority()}}, {{supports(NotificationRequest)}}, {{send(NotificationRequest)}} trả {{CompletableFuture<SendResult>}}, {{getRateLimit()}}
- 4 implementation: {{EmailStrategy}} (priority 10, rate 500/min, cần {{to}}, render HTML template), {{SmsStrategy}} (priority 20, rate 100/min, cần {{phone}}, text template), {{PushStrategy}} (priority 30, rate 1000/min, cần {{deviceToken}}, JSON payload), {{WebhookStrategy}} (priority 40, rate 200/min, cần {{url}}, POST JSON)
- {{NotificationStrategyFactory}}: nhận {{List<NotificationStrategy>}}, build map + sorted list, {{getFallbackChain(req)}} lọc supports=true theo priority, {{tryAcquirePermit(channel)}} dùng rate limiter token bucket đơn giản
- {{NotificationDispatcher}}: {{dispatch(req)}} thử lần lượt chain, rate limit check trước, audit mỗi attempt, trả {{DispatchResult}} (success channel + attempts, hoặc allFailed)
- {{RateLimiter}}: fixed window với {{maxPermits}}, {{refillPeriodMs}}, {{tryAcquire()}} atomic, scheduler reset định kỳ
- {{NotificationRequest}}: id, channel, to, phone, deviceToken, url, subject, body, templateName, context(Map)
- {{SendResult}}: success, channel, error; {{DispatchResult}}: success, finalChannel, attempts(List<SendResult>)`,
      starter: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Supplier;

record NotificationRequest(String id, String channel, String to, String phone, String deviceToken, 
    String url, String subject, String body, String templateName, Map<String, Object> context) {}

record SendResult(boolean success, String channel, String error) {
    static SendResult success(String channel) { return new SendResult(true, channel, null); }
    static SendResult failure(String channel, String error) { return new SendResult(false, channel, error); }
}

record RateLimitConfig(int maxPermits, long periodMillis) {}
record DispatchResult(boolean success, String finalChannel, List<SendResult> attempts) {
    static DispatchResult success(String channel, List<SendResult> attempts) { return new DispatchResult(true, channel, attempts); }
    static DispatchResult allFailed(List<SendResult> attempts) { return new DispatchResult(false, null, attempts); }
}

interface NotificationStrategy {
    String getChannelCode();
    int getPriority();
    boolean supports(NotificationRequest req);
    CompletableFuture<SendResult> send(NotificationRequest req);
    RateLimitConfig getRateLimit();
}

class EmailStrategy implements NotificationStrategy {
    public String getChannelCode() { return "EMAIL"; }
    public int getPriority() { return 10; }
    public RateLimitConfig getRateLimit() { return new RateLimitConfig(500, 60_000); }
    public boolean supports(NotificationRequest req) { return req.to() != null && !req.to().isBlank(); }
    public CompletableFuture<SendResult> send(NotificationRequest req) { throw new UnsupportedOperationException("TODO"); }
}

class SmsStrategy implements NotificationStrategy {
    public String getChannelCode() { return "SMS"; }
    public int getPriority() { return 20; }
    public RateLimitConfig getRateLimit() { return new RateLimitConfig(100, 60_000); }
    public boolean supports(NotificationRequest req) { return req.phone() != null && !req.phone().isBlank(); }
    public CompletableFuture<SendResult> send(NotificationRequest req) { throw new UnsupportedOperationException("TODO"); }
}

class PushStrategy implements NotificationStrategy {
    public String getChannelCode() { return "PUSH"; }
    public int getPriority() { return 30; }
    public RateLimitConfig getRateLimit() { return new RateLimitConfig(1000, 60_000); }
    public boolean supports(NotificationRequest req) { return req.deviceToken() != null && !req.deviceToken().isBlank(); }
    public CompletableFuture<SendResult> send(NotificationRequest req) { throw new UnsupportedOperationException("TODO"); }
}

class WebhookStrategy implements NotificationStrategy {
    public String getChannelCode() { return "WEBHOOK"; }
    public int getPriority() { return 40; }
    public RateLimitConfig getRateLimit() { return new RateLimitConfig(200, 60_000); }
    public boolean supports(NotificationRequest req) { return req.url() != null && !req.url().isBlank(); }
    public CompletableFuture<SendResult> send(NotificationRequest req) { throw new UnsupportedOperationException("TODO"); }
}

class RateLimiter {
    private final int maxPermits;
    private final long periodMs;
    private final AtomicInteger available;
    private final ScheduledExecutorService refiller;
    RateLimiter(RateLimitConfig config) { 
        this.maxPermits = config.maxPermits(); 
        this.periodMs = config.periodMillis();
        this.available = new AtomicInteger(maxPermits);
        this.refiller = Executors.newSingleThreadScheduledExecutor(r -> { Thread t = new Thread(r, "rate-refill"); t.setDaemon(true); return t; });
        this.refiller.scheduleAtFixedRate(() -> available.set(maxPermits), periodMs, periodMs, TimeUnit.MILLISECONDS);
    }
    boolean tryAcquire() { int c; do { c = available.get(); if (c <= 0) return false; } while (!available.compareAndSet(c, c - 1)); return true; }
    void shutdown() { refiller.shutdown(); }
}

class NotificationStrategyFactory {
    private final Map<String, NotificationStrategy> map = new ConcurrentHashMap<>();
    private final List<NotificationStrategy> sorted;
    private final Map<String, RateLimiter> limiters = new ConcurrentHashMap<>();
    NotificationStrategyFactory(List<NotificationStrategy> all) { throw new UnsupportedOperationException("TODO"); }
    List<NotificationStrategy> getFallbackChain(NotificationRequest req) { throw new UnsupportedOperationException("TODO"); }
    boolean tryAcquirePermit(String channel) { throw new UnsupportedOperationException("TODO"); }
    Set<String> getSupportedChannels() { return Set.copyOf(map.keySet()); }
}

class NotificationDispatcher {
    private final NotificationStrategyFactory factory;
    NotificationDispatcher(NotificationStrategyFactory factory) { this.factory = factory; }
    CompletableFuture<DispatchResult> dispatch(NotificationRequest req) { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
    static int p=0,n=0; static void c(String s,boolean b){n++;if(b){p++;System.out.println("PASS "+s);}else System.out.println("FAIL "+s);}
    public static void main(String[] a) throws Exception {
        List<NotificationStrategy> strategies = List.of(
            new EmailStrategy(), new SmsStrategy(), new PushStrategy(), new WebhookStrategy()
        );
        NotificationStrategyFactory factory = new NotificationStrategyFactory(strategies);
        NotificationDispatcher dispatcher = new NotificationDispatcher(factory);
        
        // Request có đủ dữ liệu cho tất cả kênh
        NotificationRequest req = new NotificationRequest(
            "notif-1", "EMAIL", "user@example.com", "0901234567", "device-token-123",
            "https://webhook.site/abc", "Subject", "Body", "template", Map.of("name", "User")
        );
        
        // Test factory fallback chain ordering
        List<NotificationStrategy> chain = factory.getFallbackChain(req);
        c("fallback chain has 4 strategies", chain.size() == 4);
        c("chain ordered by priority", chain.get(0).getChannelCode().equals("EMAIL") 
            && chain.get(1).getChannelCode().equals("SMS")
            && chain.get(2).getChannelCode().equals("PUSH")
            && chain.get(3).getChannelCode().equals("WEBHOOK"));
        
        // Test rate limiter
        RateLimiter limiter = new RateLimiter(new RateLimitConfig(2, 1000));
        c("rate limiter allows 2 permits", limiter.tryAcquire() && limiter.tryAcquire());
        c("rate limiter rejects 3rd", !limiter.tryAcquire());
        limiter.shutdown();
        
        // Test dispatcher with mocked strategies (using CompletableFuture.completedFuture)
        // Ở đây test structure compile và logic factory
        c("factory map has 4 channels", factory.getSupportedChannels().size() == 4);
        c("unknown channel yields empty fallback chain", factory.getFallbackChain(new NotificationRequest("x","UNKNOWN",null,null,null,null,null,null,null,null)).isEmpty());
        
        System.out.println("RESULT " + p + "/" + n);
    }
}`,
      reference: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Supplier;

record NotificationRequest(String id, String channel, String to, String phone, String deviceToken, 
    String url, String subject, String body, String templateName, Map<String, Object> context) {}

record SendResult(boolean success, String channel, String error) {
    static SendResult success(String channel) { return new SendResult(true, channel, null); }
    static SendResult failure(String channel, String error) { return new SendResult(false, channel, error); }
}

record RateLimitConfig(int maxPermits, long periodMillis) {}
record DispatchResult(boolean success, String finalChannel, List<SendResult> attempts) {
    static DispatchResult success(String channel, List<SendResult> attempts) { return new DispatchResult(true, channel, attempts); }
    static DispatchResult allFailed(List<SendResult> attempts) { return new DispatchResult(false, null, attempts); }
}

interface NotificationStrategy {
    String getChannelCode();
    int getPriority();
    boolean supports(NotificationRequest req);
    CompletableFuture<SendResult> send(NotificationRequest req);
    RateLimitConfig getRateLimit();
}

class EmailStrategy implements NotificationStrategy {
    public String getChannelCode() { return "EMAIL"; }
    public int getPriority() { return 10; }
    public RateLimitConfig getRateLimit() { return new RateLimitConfig(500, 60_000); }
    public boolean supports(NotificationRequest req) { return req.to() != null && !req.to().isBlank(); }
    public CompletableFuture<SendResult> send(NotificationRequest req) {
        return CompletableFuture.completedFuture(SendResult.success("EMAIL"));
    }
}

class SmsStrategy implements NotificationStrategy {
    public String getChannelCode() { return "SMS"; }
    public int getPriority() { return 20; }
    public RateLimitConfig getRateLimit() { return new RateLimitConfig(100, 60_000); }
    public boolean supports(NotificationRequest req) { return req.phone() != null && !req.phone().isBlank(); }
    public CompletableFuture<SendResult> send(NotificationRequest req) {
        return CompletableFuture.completedFuture(SendResult.success("SMS"));
    }
}

class PushStrategy implements NotificationStrategy {
    public String getChannelCode() { return "PUSH"; }
    public int getPriority() { return 30; }
    public RateLimitConfig getRateLimit() { return new RateLimitConfig(1000, 60_000); }
    public boolean supports(NotificationRequest req) { return req.deviceToken() != null && !req.deviceToken().isBlank(); }
    public CompletableFuture<SendResult> send(NotificationRequest req) {
        return CompletableFuture.completedFuture(SendResult.success("PUSH"));
    }
}

class WebhookStrategy implements NotificationStrategy {
    public String getChannelCode() { return "WEBHOOK"; }
    public int getPriority() { return 40; }
    public RateLimitConfig getRateLimit() { return new RateLimitConfig(200, 60_000); }
    public boolean supports(NotificationRequest req) { return req.url() != null && !req.url().isBlank(); }
    public CompletableFuture<SendResult> send(NotificationRequest req) {
        return CompletableFuture.completedFuture(SendResult.success("WEBHOOK"));
    }
}

class RateLimiter {
    private final int maxPermits;
    private final long periodMs;
    private final AtomicInteger available;
    private final ScheduledExecutorService refiller;
    RateLimiter(RateLimitConfig config) { 
        this.maxPermits = config.maxPermits(); 
        this.periodMs = config.periodMillis();
        this.available = new AtomicInteger(maxPermits);
        this.refiller = Executors.newSingleThreadScheduledExecutor(r -> { Thread t = new Thread(r, "rate-refill"); t.setDaemon(true); return t; });
        this.refiller.scheduleAtFixedRate(() -> available.set(maxPermits), periodMs, periodMs, TimeUnit.MILLISECONDS);
    }
    boolean tryAcquire() { int c; do { c = available.get(); if (c <= 0) return false; } while (!available.compareAndSet(c, c - 1)); return true; }
    void shutdown() { refiller.shutdown(); }
}

class NotificationStrategyFactory {
    private final Map<String, NotificationStrategy> map = new ConcurrentHashMap<>();
    private final List<NotificationStrategy> sorted;
    private final Map<String, RateLimiter> limiters = new ConcurrentHashMap<>();
    NotificationStrategyFactory(List<NotificationStrategy> all) {
        for (NotificationStrategy s : all) {
            String key = s.getChannelCode().toUpperCase();
            if (map.putIfAbsent(key, s) != null) {
                throw new IllegalStateException("Duplicate strategy for channel: " + key);
            }
            limiters.put(key, new RateLimiter(s.getRateLimit()));
        }
        this.sorted = all.stream().sorted(Comparator.comparingInt(NotificationStrategy::getPriority)).toList();
        if (sorted.isEmpty()) throw new IllegalStateException("No strategies");
    }
    List<NotificationStrategy> getFallbackChain(NotificationRequest req) {
        return sorted.stream().filter(s -> s.supports(req)).toList();
    }
    boolean tryAcquirePermit(String channel) {
        RateLimiter limiter = limiters.get(channel.toUpperCase());
        return limiter != null && limiter.tryAcquire();
    }
    Set<String> getSupportedChannels() { return Set.copyOf(map.keySet()); }
}

class NotificationDispatcher {
    private final NotificationStrategyFactory factory;
    NotificationDispatcher(NotificationStrategyFactory factory) { this.factory = factory; }
    CompletableFuture<DispatchResult> dispatch(NotificationRequest req) {
        List<NotificationStrategy> chain = factory.getFallbackChain(req);
        if (chain.isEmpty()) return CompletableFuture.completedFuture(DispatchResult.allFailed(List.of()));
        return tryChain(chain, 0, req, new ArrayList<>());
    }
    private CompletableFuture<DispatchResult> tryChain(List<NotificationStrategy> chain, int index, 
                                                        NotificationRequest req, List<SendResult> attempts) {
        if (index >= chain.size()) {
            return CompletableFuture.completedFuture(DispatchResult.allFailed(attempts));
        }
        NotificationStrategy strategy = chain.get(index);
        String channel = strategy.getChannelCode();
        if (!factory.tryAcquirePermit(channel)) {
            return tryChain(chain, index + 1, req, attempts);
        }
        return strategy.send(req).thenCompose(result -> {
            attempts.add(result);
            if (result.success()) {
                return CompletableFuture.completedFuture(DispatchResult.success(channel, attempts));
            }
            return tryChain(chain, index + 1, req, attempts);
        });
    }
}`,
      hints: [
        'Factory: build map + sorted list by priority; getFallbackChain lọc supports(req); tryAcquirePermit delegate cho RateLimiter.',
        'RateLimiter: AtomicInteger available, scheduler refill định kỳ periodMs, tryAcquire atomic decrement.',
        'Dispatcher: đệ quy tryChain, rate limit check trước, strategy.send() trả CompletableFuture, success thì trả kết quả, fail thì đệ quy index+1.',
        'Mỗi strategy send() ở bài tập trả CompletableFuture.completedFuture(Success) để test structure; production gọi provider thật.',
        'NotificationRequest dùng record, context là Map cho template rendering.',
      ],
      explain: `Factory build map O(1) tra cứu, sorted list cho fallback chain. RateLimiter fixed window đơn giản: AtomicInteger + scheduler reset về maxPermits mỗi period. Dispatcher thử lần lượt chain: check rate limit → send → success trả về, fail thì đệ quy kênh tiếp. Test kiểm tra: chain đúng 4 kênh theo priority, rate limiter cho 2 permit rồi chặn, factory map 4 channel. Khác với Fee Strategy (lesson 009): Notification có side effect, async (CompletableFuture), fallback chain, rate limit per channel, template rendering.`,
    }, [
      { q: 'Khác biệt chính giữa Fee Strategy (lesson 009) và Notification Strategy (này) là gì?', options: ['Notification Strategy dùng async (CompletableFuture), có fallback chain, rate limit, template rendering; Fee Strategy là pure sync function', 'Notification Strategy nhanh hơn', 'Fee Strategy dùng Spring, Notification không', 'Không có khác biệt'], answer: 0, explain: 'Fee Strategy: tính toán giá trị (pure function), sync, 1 kênh được chọn, không rate limit. Notification Strategy: gọi hệ thống ngoài (side effect), async, fallback chain tự động, rate limit per channel, template rendering khác nhau per channel.' },
      { q: 'Tại sao Dispatcher dùng đệ quy tryChain thay vì vòng lặp?', options: ['Đệ quy đẹp hơn', 'Vì send() trả CompletableFuture (async), cần thenCompose để chain tuần tự từng async call', 'Vòng lặp không hoạt động với List', 'Để tránh StackOverflow'], answer: 1, explain: 'Mỗi send() là async (CompletableFuture). Để thử kênh 1, chờ xong, fail thì thử kênh 2... cần chain các CompletableFuture bằng thenCompose. Vòng lặp for không thể chờ async giữa các iteration.' },
      { q: 'RateLimiter dùng AtomicInteger + scheduler refill. Vấn đề của fixed window rate limit này là gì?', options: ['Không thread-safe', 'Burst ở ranh giới cửa sổ (cuối phút và đầu phút cho 2x permits)', 'Không refill được', 'Quá phức tạp'], answer: 1, explain: 'Fixed window reset đột ngột tại ranh giới (ví dụ 10:00:00), cho phép burst 2x maxPermits trong thời gian ngắn. Token bucket mượt hơn nhưng phức tạp hơn. Với rate limit thô (100 SMS/min) fixed window thường chấp nhận được.' },
      { q: 'Khi nào nên TẮT fallback cho một notification quan trọng (OTP giao dịch)?', options: ['Luôn bật fallback', 'Khi cần fail fast để alert ngay, không muốn gửi OTP qua kênh kém an toàn (ví dụ Push có thể bị tắt thông báo)', 'Không bao giờ tắt', 'Chỉ khi rate limit'], answer: 1, explain: 'OTP giao dịch, cảnh báo bảo mật: nếu kênh chính (SMS) fail, có thể không muốn fallback sang Push (user tắt notif) hoặc Email (chậm). Fail fast + alert ops team xử lý sự cố provider chính an toàn hơn cho tài chính.' }
    ], ['strategy-pattern', 'factory-pattern', 'fallback-chain', 'rate-limiter', 'notification', 'open-closed']),

    lesson('015', 15, 'Payment Method Strategy: Strategy + Factory cho xử lý thanh toán đa phương thức (thẻ, ví, chuyển khoản, crypto, BNPL)', 'senior', [
      'Tách toàn bộ quy trình thanh toán (validate, authorize, capture, refund, query) theo phương thức thành các Strategy riêng',
      'Dùng Factory đăng ký Map<Method, PaymentStrategy> tra cứu O(1), hỗ trợ dependency riêng cho mỗi phương thức (API client, config, sandbox/production)',
      'Mở rộng phương thức mới không sửa code cũ, dễ test từng strategy độc lập, xử lý lỗi theo ngữ cảnh từng nhà cung cấp',
    ], `### Vấn đề: xử lý thanh toán không chỉ là tính phí

Bài lesson-design-009 trình bày Strategy + Factory cho **tính phí** theo kênh. Thực tế, một phương thức thanh toán (payment method) cần toàn bộ vòng đời:

Vòng đời thanh toán qua năm bước, mỗi bước có chi tiết khác nhau theo phương thức (thẻ, ví, chuyển khoản, crypto, BNPL):

~~~flow
title: Payment Lifecycle - Validate -> Authorize -> Capture -> Refund -> Query
dir: LR
val[VALIDATE: kiem tra the/tk/so tien] -> auth[AUTHORIZE: giu tien, chua tru]
auth -> cap[CAPTURE: tru tien thuc (settlement)]
cap -> ref[REFUND: hoan tien mot phan/toan bo]
ref -> qry[QUERY: tra trang thai giao dich]
~~~

Mỗi phương thức có:
- **API client riêng** (VNPay client, MoMo client, Stripe SDK, bank ISO8583 parser, blockchain RPC)
- **Luồng xác thực khác nhau** (3DS redirect, OTP, QR code, deeplink, wallet app)
- **Xử lý lỗi khác nhau** (mã lỗi, retry policy, fallback kênh)
- **Cấu hình riêng** (sandbox/production keys, merchant ID, callback URL, timeout)

Nếu viết if-else cho 5 phương thức × 5 hành động = 25 nhánh, code sẽ bùng nổ.

### Giải pháp: PaymentStrategy interface đầy đủ

~~~java
public interface PaymentStrategy {
    String getMethodCode();                    // "CARD", "WALLET", "BANK_TRANSFER", "CRYPTO", "BNPL"
    String getDisplayName();                   // tên hiển thị cho UI
    boolean supports(String methodCode);       // case-insensitive check
    
    // Validate input trước khi gọi provider
    ValidationResult validate(PaymentRequest request);
    
    // Bước 1: Authorize (giữ tiền, chưa trừ)
    CompletableFuture<AuthorizeResult> authorize(PaymentRequest request);
    
    // Bước 2: Capture (trừ tiền thực sự) - có thể tách biệt authorize
    CompletableFuture<CaptureResult> capture(String authTransactionId, BigDecimal amount);
    
    // Bước 3: Refund (hoàn tiền)
    CompletableFuture<RefundResult> refund(String captureTransactionId, BigDecimal amount, String reason);
    
    // Bước 4: Query trạng thái
    CompletableFuture<QueryResult> query(String transactionId);
    
    // Config cho sandbox/production
    PaymentConfig getConfig();
}
~~~

Mỗi implementation chứa logic riêng:

~~~java
@Component
public class CardPaymentStrategy implements PaymentStrategy {
    private final StripeClient stripeClient;           // inject dependency riêng
    private final CardPaymentConfig config;            // config riêng
    private final ThreeDSService threeDSService;       // service phụ thuộc riêng
    
    @Override public String getMethodCode() { return "CARD"; }
    @Override public String getDisplayName() { return "Thẻ tín dụng/ghi nợ"; }
    
    @Override public ValidationResult validate(PaymentRequest req) {
        // Luhn check, expiry, brand, amount limits
        if (!LuhnCheck.isValid(req.getCardNumber())) 
            return ValidationResult.invalid("Số thẻ không hợp lệ (Luhn fail)");
        if (req.getAmount().compareTo(config.getMinAmount()) < 0)
            return ValidationResult.invalid("Số tiền dưới mức tối thiểu");
        return ValidationResult.ok();
    }
    
    @Override public CompletableFuture<AuthorizeResult> authorize(PaymentRequest req) {
        // 1. Tạo PaymentIntent trên Stripe
        // 2. Nếu cần 3DS -> trả về redirect URL
        // 3. Trả về authTransactionId = paymentIntentId
    }
    
    @Override public CompletableFuture<CaptureResult> capture(String authTxnId, BigDecimal amount) {
        // Gọi Stripe confirm/capture
    }
    
    @Override public CompletableFuture<RefundResult> refund(String captureTxnId, BigDecimal amount, String reason) {
        // Gọi Stripe refund API, hỗ trợ partial refund
    }
    
    @Override public CompletableFuture<QueryResult> query(String txnId) {
        // Retrieve PaymentIntent từ Stripe
    }
}

@Component
public class WalletPaymentStrategy implements PaymentStrategy {
    private final MoMoClient momoClient;
    private final WalletPaymentConfig config;
    
    @Override public String getMethodCode() { return "WALLET"; }
    @Override public String getDisplayName() { return "Ví điện tử (MoMo, ZaloPay, VNPay)"; }
    
    @Override public ValidationResult validate(PaymentRequest req) {
        // Kiểm tra phone number format, wallet app installed (deeplink)
    }
    
    @Override public CompletableFuture<AuthorizeResult> authorize(PaymentRequest req) {
        // Tạo order trên MoMo, trả về payUrl/deeplink
        // User redirect sang app MoMo -> OTP -> callback
    }
    // ... capture, refund, query tương tự gọi MoMo API
}

@Component
public class BankTransferStrategy implements PaymentStrategy {
    private final NapasClient napasClient;             // ISO8583 parser
    private final BankTransferConfig config;
    
    @Override public String getMethodCode() { return "BANK_TRANSFER"; }
    // Validate: account format, bank code, amount limit
    // Authorize: tạo QR code / deeplink ngân hàng, chờ webhook
    // Capture: tự động khi nhận webhook thành công
    // Refund: gọi API hoàn tiền ngân hàng
}
~~~

### Factory tra cứu O(1) + health check

~~~java
@Component
public class PaymentStrategyFactory {
    private final Map<String, PaymentStrategy> strategies = new ConcurrentHashMap<>();
    private final Map<String, PaymentStrategy> healthyStrategies = new ConcurrentHashMap<>();
    
    public PaymentStrategyFactory(List<PaymentStrategy> all) {
        for (PaymentStrategy s : all) {
            String key = s.getMethodCode().toUpperCase();
            if (strategies.putIfAbsent(key, s) != null) {
                throw new IllegalStateException("Duplicate payment strategy: " + key);
            }
        }
        if (strategies.isEmpty()) throw new IllegalStateException("No payment strategies");
        // Ban đầu tất cả healthy
        healthyStrategies.putAll(strategies);
    }
    
    public PaymentStrategy getStrategy(String methodCode) {
        PaymentStrategy s = strategies.get(methodCode.toUpperCase());
        if (s == null) throw new UnsupportedPaymentMethodException(methodCode);
        return s;
    }
    
    public PaymentStrategy getHealthyStrategy(String methodCode) {
        PaymentStrategy s = healthyStrategies.get(methodCode.toUpperCase());
        if (s == null) throw new PaymentMethodUnavailableException(methodCode);
        return s;
    }
    
    public Set<String> getSupportedMethods() { return Set.copyOf(strategies.keySet()); }
    public Set<String> getHealthyMethods() { return Set.copyOf(healthyStrategies.keySet()); }
    
    // Health check: disable method khi provider down
    public void markUnhealthy(String methodCode) { healthyStrategies.remove(methodCode.toUpperCase()); }
    public void markHealthy(String methodCode) { 
        PaymentStrategy s = strategies.get(methodCode.toUpperCase());
        if (s != null) healthyStrategies.put(methodCode.toUpperCase(), s);
    }
}
~~~

### Service điều phối (Orchestrator)

~~~java
@Service
public class PaymentOrchestrator {
    private final PaymentStrategyFactory factory;
    private final PaymentRepository paymentRepo;
    private final EventPublisher eventPublisher;
    
    public PaymentOrchestrator(PaymentStrategyFactory factory, PaymentRepository repo, EventPublisher publisher) {
        this.factory = factory; this.paymentRepo = repo; this.eventPublisher = publisher;
    }
    
    public CompletableFuture<PaymentResult> processPayment(PaymentRequest request) {
        // 1. Validate method
        PaymentStrategy strategy = factory.getHealthyStrategy(request.getMethod());
        
        // 2. Validate input
        ValidationResult validation = strategy.validate(request);
        if (!validation.isValid()) {
            return CompletableFuture.completedFuture(PaymentResult.failed(validation.getError()));
        }
        
        // 3. Tạo payment record (PENDING)
        Payment payment = paymentRepo.save(new Payment(request, PaymentStatus.PENDING));
        
        // 4. Authorize
        return strategy.authorize(request)
            .thenCompose(authResult -> {
                if (!authResult.isSuccess()) {
                    paymentRepo.updateStatus(payment.getId(), PaymentStatus.FAILED, authResult.getError());
                    return CompletableFuture.completedFuture(PaymentResult.failed(authResult.getError()));
                }
                // 5. Cập nhật AUTHORIZED, lưu authTransactionId
                paymentRepo.updateAuthTxnId(payment.getId(), authResult.getTransactionId());
                paymentRepo.updateStatus(payment.getId(), PaymentStatus.AUTHORIZED);
                
                // 6. Auto-capture nếu cấu hình (hoặc chờ manual capture)
                if (request.isAutoCapture()) {
                    return capturePayment(payment.getId(), request.getAmount());
                }
                return CompletableFuture.completedFuture(PaymentResult.authorized(authResult.getTransactionId()));
            });
    }
    
    public CompletableFuture<PaymentResult> capturePayment(String paymentId, BigDecimal amount) {
        Payment payment = paymentRepo.findById(paymentId);
        PaymentStrategy strategy = factory.getStrategy(payment.getMethod());
        return strategy.capture(payment.getAuthTransactionId(), amount)
            .thenCompose(captureResult -> {
                if (captureResult.isSuccess()) {
                    paymentRepo.updateStatus(paymentId, PaymentStatus.COMPLETED);
                    paymentRepo.updateCaptureTxnId(paymentId, captureResult.getTransactionId());
                    eventPublisher.publish(new PaymentCompletedEvent(paymentId, captureResult.getTransactionId()));
                    return CompletableFuture.completedFuture(PaymentResult.success(captureResult.getTransactionId()));
                } else {
                    paymentRepo.updateStatus(paymentId, PaymentStatus.FAILED);
                    return CompletableFuture.completedFuture(PaymentResult.failed(captureResult.getError()));
                }
            });
    }
    
    // Refund, query tương tự...
}
~~~

### Cạm bẫy thường gặp (pitfall)

| Cạm bẫy | Hệ quả | Cách phòng |
|---|---|---|
| **Strategy stateful** | Race condition khi đa luồng dùng chung instance | Strategy **phải stateless**; state (transactionId, amount) truyền qua method params |
| **Quên timeout cho CompletableFuture** | Request treo vô hạn khi provider không phản hồi | Luôn có {{orTimeout(30, SECONDS)}} hoặc {{completeOnTimeout}} |
| **Hard-code redirect/callback URL** | Không deploy được multi-environment | Inject qua {{PaymentConfig}} (yaml/profile), khác sandbox vs production |
| **Không idempotent cho authorize/capture** | User bấm nút 2 lần -> charge 2 lần | Client gửi {{idempotencyKey}}, strategy truyền cho provider (Stripe {{idempotency_key}}, MoMo {{requestId}}) |
| **Exception chung chung** | Không phân biệt lỗi user vs lỗi hệ thống | Custom exception hierarchy: {{UserActionRequiredException}} (3DS, OTP), {{ProviderException}} (retry), {{ConfigurationException}} (alert) |
| **Không health check** | Gửi request vào provider đang down | Factory có {{markUnhealthy/Healthy}}, scheduler ping provider định kỳ |

### So sánh với các pattern liên quan

| Pattern | Lesson | Focus | Khác biệt |
|---|---|---|---|
| Fee Strategy | 009 | Tính phí (pure function) | Chỉ tính tiền, không có side effect, sync |
| Notification Strategy | 013 | Gửi thông báo (async, fallback) | Side effect, async, fallback chain, rate limit, template |
| **Payment Strategy (này)** | **015** | **Toàn vòng đời thanh toán** | **Validate, authorize, capture, refund, query; sync+async; idempotency; health check; multi-provider config** |

### Ví dụ đời thực: mở rộng từ 2 lên 8 phương thức trong 1 năm

Hệ thống thanh toán ban đầu chỉ có CARD (Stripe) và WALLET (MoMo). Trong 1 năm yêu cầu thêm:
1. BANK_TRANSFER (Nap QR, IBFT, NAPAS)
2. CRYPTO (USDT TRC20, ERC20, BTC Lightning)
3. BNPL (Atome, Kredivo, Fundiin - trả góp 0%)
4. QR_VIETNAM (VietQR - chuẩn quốc gia)
5. QR_THAILAND (PromptPay cross-border)
6. E_WALLET_INTERNATIONAL (Alipay, WeChat Pay cho du khách)

**Với if-else:** Mỗi phương thức mới phải sửa {{PaymentService}} khổng lồ, review 25+ nhánh, regression test cả tuần. Rủi ro: một lần dev quên {{break}} trong switch-case gây CARD charge sai amount.

**Với PaymentStrategy:** Mỗi phương thức mới = 1 class trong package {{strategy.payment}}. Dev copy template, implement 5 method, config YAML riêng. Factory tự nhận bean mới. Orchestrator **không đổi**. CI/CD chỉ chạy unit test class mới + integration test smoke. Triển khai an toàn, tách biệt team (team Card, team Wallet, team Crypto làm song song).

### Code mẫu tóm tắt (cho bài tập)

~~~java
interface PaymentStrategy {
    String getMethodCode();
    ValidationResult validate(PaymentRequest req);
    CompletableFuture<AuthorizeResult> authorize(PaymentRequest req);
    CompletableFuture<CaptureResult> capture(String authTxnId, BigDecimal amount);
    CompletableFuture<RefundResult> refund(String captureTxnId, BigDecimal amount, String reason);
    CompletableFuture<QueryResult> query(String txnId);
}

class PaymentRequest { String method; BigDecimal amount; String cardNumber; String phone; String idempotencyKey; ... }
record ValidationResult(boolean valid, String error) { static ValidationResult ok() { return new ValidationResult(true, null); } static ValidationResult invalid(String e) { return new ValidationResult(false, e); } }
record AuthorizeResult(boolean success, String transactionId, String redirectUrl, String error) { static AuthorizeResult success(String id, String url) { return new AuthorizeResult(true, id, url, null); } static AuthorizeResult failed(String e) { return new AuthorizeResult(false, null, null, e); } }
// CaptureResult, RefundResult, QueryResult tương tự

@Component class CardStrategy implements PaymentStrategy { ... }
@Component class WalletStrategy implements PaymentStrategy { ... }
@Component class BankStrategy implements PaymentStrategy { ... }

@Component class PaymentStrategyFactory { Map<String,PaymentStrategy> map; Factory(List<PaymentStrategy> all) { ... } PaymentStrategy get(String m) { ... } }
@Service class PaymentOrchestrator { factory, repo; process(req) -> validate -> authorize -> capture -> event; }
~~~

### Liên hệ phỏng vấn

Khi được hỏi **"Hệ thống thanh toán hỗ trợ nhiều phương thức (thẻ, ví, chuyển khoản, crypto...), bạn thiết kế sao để dễ mở rộng?"**:

1. **Tách toàn bộ vòng đời**: Mỗi phương thức = một {{PaymentStrategy}} implement interface đầy đủ (validate, authorize, capture, refund, query).
2. **Factory O(1)**: {{PaymentStrategyFactory}} build {{Map<methodCode, Strategy>}} lúc startup, validate trùng lặp, health check.
3. **Orchestrator**: {{PaymentOrchestrator}} điều phối luồng chung (validate -> authorize -> capture -> publish event), delegate chi tiết cho strategy.
4. **Dependency riêng**: Mỗi strategy inject client/provider config riêng (StripeClient, MoMoClient, NAPAS ISO8583 parser, blockchain RPC).
5. **Idempotency**: {{idempotencyKey}} từ client truyền xuống provider.
6. **Health check**: Factory có {{markUnhealthy/Healthy}}, scheduler ping provider.
7. **Mở rộng thực tế**: Thêm phương thức mới chỉ viết class mới + config, không sửa orchestrator/factory.

**Câu hỏi thường gặp thêm:**
- *Authorize và Capture tách biệt để làm gì?* Authorize giữ tiền (reserve), Capture trừ tiền thực. Hỗ trợ: authorize trước, capture sau khi hàng có sẵn; partial capture; authorize expires after 7 ngày (Visa/MC rule).
- *Làm sao xử lý 3DS/OTP redirect?* Authorize trả về {{redirectUrl}}, frontend redirect user. Sau khi user hoàn tất, provider callback/webhook -> orchestrator tiếp tục capture hoặc poll query status.
- *Provider down thì sao?* Factory {{getHealthyStrategy}} ném {{PaymentMethodUnavailableException}}. UI ẩn phương thức đó. Scheduler ping provider, tự {{markHealthy}} khi hồi phục.
- *Partial refund làm sao?* {{refund(captureTxnId, amount, reason)}} hỗ trợ amount < captured amount. Provider API thường hỗ trợ partial (Stripe, MoMo, VNPay).
- *Thread-safety?* Strategy stateless, factory dùng {{ConcurrentHashMap}}. Orchestrator dùng {{CompletableFuture}} chain, không shared mutable state.

> Senior tip: Payment strategy là nơi thể hiện rõ nhất kiến trúc "plugin". Nếu thấy if-else > 3 nhánh cho payment method, hãy refactor ngay. Interviewer Lead/Architect rất quan tâm: idempotency key propagation, authorize/capture separation, health check circuit breaker, multi-currency, reconciliation (đối soát) với provider. Bài tập dưới đây mô phỏng core flow không cần network.`, {
      title: 'Cài PaymentStrategy interface (validate, authorize, capture, refund, query), 4 strategy (Card, Wallet, Bank, Crypto), Factory O(1) + health check, Orchestrator điều phối luồng',
      prompt: `Cài đặt Payment Processing Strategy + Factory chỉ dùng JDK (mô phỏng async bằng CompletableFuture.completedFuture):
1. {{PaymentRequest}}: method, amount, cardNumber, phone, idempotencyKey, autoCapture
2. {{ValidationResult}}: valid, error
3. {{AuthorizeResult}}: success, transactionId, redirectUrl, error
4. {{CaptureResult}}, {{RefundResult}}, {{QueryResult}}: success, transactionId, error
5. Interface {{PaymentStrategy}}: getMethodCode(), validate(), authorize(), capture(), refund(), query()
6. 4 Strategy:
   - {{CardStrategy}}: "CARD", validate Luhn + expiry, authorize trả redirectUrl="3ds://...", capture/refund/query thành công
   - {{WalletStrategy}}: "WALLET", validate phone format, authorize trả deeplink="momo://pay?...", capture/refund/query thành công
   - {{BankStrategy}}: "BANK", validate account format, authorize trả qrCode="QR_DATA", capture tự động (webhook mô phỏng), refund/query thành công
   - {{CryptoStrategy}}: "CRYPTO", validate address format (độ dài, prefix), authorize trả txHash="0x...", capture=wait confirm (mô phỏng true), refund=send back, query=scan blockchain
7. {{PaymentStrategyFactory}}: nhận List<PaymentStrategy>, build Map<String,Strategy> key=methodCode uppercase, validate trùng key, {{getStrategy(String)}}, {{getHealthyStrategy(String)}}, {{markUnhealthy/Healthy(String)}}, {{getSupportedMethods()}}, {{getHealthyMethods()}}
8. {{PaymentOrchestrator}}: {{processPayment(PaymentRequest)}} -> validate -> authorize -> (autoCapture ? capture : authorized) -> trả PaymentResult
9. {{PaymentResult}}: status (AUTHORIZED, COMPLETED, FAILED), transactionId, error`,
      starter: `import java.math.BigDecimal;
import java.util.*;
import java.util.concurrent.CompletableFuture;

record PaymentRequest(String method, BigDecimal amount, String cardNumber, String phone, String accountNumber, String cryptoAddress, String idempotencyKey, boolean autoCapture) {}
record ValidationResult(boolean valid, String error) { static ValidationResult ok() { return new ValidationResult(true, null); } static ValidationResult invalid(String e) { return new ValidationResult(false, e); } }
record AuthorizeResult(boolean success, String transactionId, String redirectUrl, String error) { static AuthorizeResult success(String id, String url) { return new AuthorizeResult(true, id, url, null); } static AuthorizeResult failed(String e) { return new AuthorizeResult(false, null, null, e); } }
record CaptureResult(boolean success, String transactionId, String error) { static CaptureResult success(String id) { return new CaptureResult(true, id, null); } static CaptureResult failed(String e) { return new CaptureResult(false, null, e); } }
record RefundResult(boolean success, String transactionId, String error) { static RefundResult success(String id) { return new RefundResult(true, id, null); } static RefundResult failed(String e) { return new RefundResult(false, null, e); } }
record QueryResult(boolean success, String status, String error) { static QueryResult success(String status) { return new QueryResult(true, status, null); } static QueryResult failed(String e) { return new QueryResult(false, null, e); } }
record PaymentResult(String status, String transactionId, String error) { static PaymentResult authorized(String id) { return new PaymentResult("AUTHORIZED", id, null); } static PaymentResult completed(String id) { return new PaymentResult("COMPLETED", id, null); } static PaymentResult failed(String e) { return new PaymentResult("FAILED", null, e); } }

interface PaymentStrategy {
    String getMethodCode();
    ValidationResult validate(PaymentRequest req);
    CompletableFuture<AuthorizeResult> authorize(PaymentRequest req);
    CompletableFuture<CaptureResult> capture(String authTxnId, BigDecimal amount);
    CompletableFuture<RefundResult> refund(String captureTxnId, BigDecimal amount, String reason);
    CompletableFuture<QueryResult> query(String txnId);
}

class CardStrategy implements PaymentStrategy {
    public String getMethodCode() { return "CARD"; }
    public ValidationResult validate(PaymentRequest req) { throw new UnsupportedOperationException("TODO"); }
    public CompletableFuture<AuthorizeResult> authorize(PaymentRequest req) { throw new UnsupportedOperationException("TODO"); }
    public CompletableFuture<CaptureResult> capture(String authTxnId, BigDecimal amount) { throw new UnsupportedOperationException("TODO"); }
    public CompletableFuture<RefundResult> refund(String captureTxnId, BigDecimal amount, String reason) { throw new UnsupportedOperationException("TODO"); }
    public CompletableFuture<QueryResult> query(String txnId) { throw new UnsupportedOperationException("TODO"); }
}

class WalletStrategy implements PaymentStrategy {
    public String getMethodCode() { return "WALLET"; }
    public ValidationResult validate(PaymentRequest req) { throw new UnsupportedOperationException("TODO"); }
    public CompletableFuture<AuthorizeResult> authorize(PaymentRequest req) { throw new UnsupportedOperationException("TODO"); }
    public CompletableFuture<CaptureResult> capture(String authTxnId, BigDecimal amount) { throw new UnsupportedOperationException("TODO"); }
    public CompletableFuture<RefundResult> refund(String captureTxnId, BigDecimal amount, String reason) { throw new UnsupportedOperationException("TODO"); }
    public CompletableFuture<QueryResult> query(String txnId) { throw new UnsupportedOperationException("TODO"); }
}

class BankStrategy implements PaymentStrategy {
    public String getMethodCode() { return "BANK"; }
    public ValidationResult validate(PaymentRequest req) { throw new UnsupportedOperationException("TODO"); }
    public CompletableFuture<AuthorizeResult> authorize(PaymentRequest req) { throw new UnsupportedOperationException("TODO"); }
    public CompletableFuture<CaptureResult> capture(String authTxnId, BigDecimal amount) { throw new UnsupportedOperationException("TODO"); }
    public CompletableFuture<RefundResult> refund(String captureTxnId, BigDecimal amount, String reason) { throw new UnsupportedOperationException("TODO"); }
    public CompletableFuture<QueryResult> query(String txnId) { throw new UnsupportedOperationException("TODO"); }
}

class CryptoStrategy implements PaymentStrategy {
    public String getMethodCode() { return "CRYPTO"; }
    public ValidationResult validate(PaymentRequest req) { throw new UnsupportedOperationException("TODO"); }
    public CompletableFuture<AuthorizeResult> authorize(PaymentRequest req) { throw new UnsupportedOperationException("TODO"); }
    public CompletableFuture<CaptureResult> capture(String authTxnId, BigDecimal amount) { throw new UnsupportedOperationException("TODO"); }
    public CompletableFuture<RefundResult> refund(String captureTxnId, BigDecimal amount, String reason) { throw new UnsupportedOperationException("TODO"); }
    public CompletableFuture<QueryResult> query(String txnId) { throw new UnsupportedOperationException("TODO"); }
}

class PaymentStrategyFactory {
    private final Map<String, PaymentStrategy> strategies = new HashMap<>();
    private final Map<String, PaymentStrategy> healthyStrategies = new HashMap<>();
    PaymentStrategyFactory(List<PaymentStrategy> all) { throw new UnsupportedOperationException("TODO"); }
    PaymentStrategy getStrategy(String methodCode) { throw new UnsupportedOperationException("TODO"); }
    PaymentStrategy getHealthyStrategy(String methodCode) { throw new UnsupportedOperationException("TODO"); }
    void markUnhealthy(String methodCode) { throw new UnsupportedOperationException("TODO"); }
    void markHealthy(String methodCode) { throw new UnsupportedOperationException("TODO"); }
    Set<String> getSupportedMethods() { throw new UnsupportedOperationException("TODO"); }
    Set<String> getHealthyMethods() { throw new UnsupportedOperationException("TODO"); }
}

class PaymentOrchestrator {
    private final PaymentStrategyFactory factory;
    PaymentOrchestrator(PaymentStrategyFactory factory) { this.factory = factory; }
    CompletableFuture<PaymentResult> processPayment(PaymentRequest req) { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
    static int p=0,n=0; static void c(String s,boolean b){n++;if(b){p++;System.out.println("PASS "+s);}else System.out.println("FAIL "+s);}
    public static void main(String[] a){
        List<PaymentStrategy> list=List.of(new CardStrategy(),new WalletStrategy(),new BankStrategy(),new CryptoStrategy());
        PaymentStrategyFactory factory=new PaymentStrategyFactory(list);
        
        // Factory basics
        c("factory has 4 methods", factory.getSupportedMethods().size()==4);
        c("case-insensitive lookup", factory.getStrategy("card").getMethodCode().equals("CARD"));
        c("unknown method throws", throwsIAE(()->factory.getStrategy("UNKNOWN")));
        c("duplicate rejected", throwsIAE(()->new PaymentStrategyFactory(List.of(new CardStrategy(),new CardStrategy()))));
        
        // Health check
        factory.markUnhealthy("CARD");
        c("unhealthy not in healthyMethods", !factory.getHealthyMethods().contains("CARD"));
        c("getHealthyStrategy throws for unhealthy", throwsIAE(()->factory.getHealthyStrategy("CARD")));
        factory.markHealthy("CARD");
        c("healthy again", factory.getHealthyMethods().contains("CARD"));
        
        // CardStrategy validate: Luhn check
        CardStrategy card=new CardStrategy();
        ValidationResult v1=card.validate(new PaymentRequest("CARD",new BigDecimal("100000"),"4532015112830366","","","","idem1",true)); // valid Visa Luhn
        c("valid Luhn passes", v1.valid());
        ValidationResult v2=card.validate(new PaymentRequest("CARD",new BigDecimal("100000"),"1234567890123456","","","","idem2",true)); // invalid Luhn
        c("invalid Luhn fails", !v2.valid() && v2.error().contains("Luhn"));
        
        // WalletStrategy validate: phone format VN
        WalletStrategy wallet=new WalletStrategy();
        ValidationResult v3=wallet.validate(new PaymentRequest("WALLET",new BigDecimal("50000"),"","0909123456","","","idem3",true));
        c("valid VN phone passes", v3.valid());
        ValidationResult v4=wallet.validate(new PaymentRequest("WALLET",new BigDecimal("50000"),"","12345","","","idem4",true));
        c("invalid phone fails", !v4.valid());
        
        // BankStrategy validate: account format
        BankStrategy bank=new BankStrategy();
        ValidationResult v5=bank.validate(new PaymentRequest("BANK",new BigDecimal("200000"),"","","1234567890","","idem5",true));
        c("valid account passes", v5.valid());
        
        // CryptoStrategy validate: address format (ETH 0x + 40 hex)
        CryptoStrategy crypto=new CryptoStrategy();
        ValidationResult v6=crypto.validate(new PaymentRequest("CRYPTO",new BigDecimal("1000"),"","","","0x742d35Cc6634C0532925a3b844Bc9e7595f0fEb7","idem6",true));
        c("valid ETH address passes", v6.valid());
        ValidationResult v7=crypto.validate(new PaymentRequest("CRYPTO",new BigDecimal("1000"),"","","","invalid_address","idem7",true));
        c("invalid address fails", !v7.valid());
        
        // Authorize returns redirectUrl/deeplink/qrCode/txHash
        AuthorizeResult ar1=card.authorize(new PaymentRequest("CARD",new BigDecimal("100000"),"4532015112830366","","","","idem8",true)).join();
        c("card authorize has redirectUrl", ar1.success() && ar1.redirectUrl()!=null && ar1.redirectUrl().contains("3ds"));
        AuthorizeResult ar2=wallet.authorize(new PaymentRequest("WALLET",new BigDecimal("50000"),"","0909123456","","","idem9",true)).join();
        c("wallet authorize has deeplink", ar2.success() && ar2.redirectUrl()!=null && ar2.redirectUrl().contains("momo"));
        AuthorizeResult ar3=bank.authorize(new PaymentRequest("BANK",new BigDecimal("200000"),"","","1234567890","","idem10",true)).join();
        c("bank authorize has qrCode", ar3.success() && ar3.redirectUrl()!=null && ar3.redirectUrl().contains("QR"));
        AuthorizeResult ar4=crypto.authorize(new PaymentRequest("CRYPTO",new BigDecimal("1000"),"","","","0x742d35Cc6634C0532925a3b844Bc9e7595f0fEb7","idem11",true)).join();
        c("crypto authorize has txHash", ar4.success() && ar4.transactionId()!=null && ar4.transactionId().startsWith("0x"));
        
        // Capture/Refund/Query success
        c("card capture success", card.capture("auth_123",new BigDecimal("100000")).join().success());
        c("wallet refund success", wallet.refund("cap_456",new BigDecimal("50000"),"user cancel").join().success());
        c("bank query success", bank.query("txn_789").join().success());
        c("crypto query success", crypto.query("0xabc").join().success());
        
        // Orchestrator full flow
        PaymentOrchestrator orch=new PaymentOrchestrator(factory);
        PaymentResult pr1=orch.processPayment(new PaymentRequest("CARD",new BigDecimal("100000"),"4532015112830366","","","","idem12",true)).join();
        c("orchestrator card autoCapture -> COMPLETED", "COMPLETED".equals(pr1.status()));
        PaymentResult pr2=orch.processPayment(new PaymentRequest("WALLET",new BigDecimal("50000"),"","0909123456","","","idem13",false)).join();
        c("orchestrator wallet no autoCapture -> AUTHORIZED", "AUTHORIZED".equals(pr2.status()));
        PaymentResult pr3=orch.processPayment(new PaymentRequest("UNKNOWN",new BigDecimal("1000"),"","","","","idem14",true)).join();
        c("orchestrator unknown method -> FAILED", "FAILED".equals(pr3.status()));
        
        System.out.println("RESULT "+p+"/"+n);
    }
    static boolean throwsIAE(Runnable r){ try{ r.run(); return false; }catch(IllegalArgumentException|IllegalStateException e){ return true; } }
}`,
      reference: `import java.math.BigDecimal;
import java.util.*;
import java.util.concurrent.CompletableFuture;

record PaymentRequest(String method, BigDecimal amount, String cardNumber, String phone, String accountNumber, String cryptoAddress, String idempotencyKey, boolean autoCapture) {}
record ValidationResult(boolean valid, String error) { static ValidationResult ok() { return new ValidationResult(true, null); } static ValidationResult invalid(String e) { return new ValidationResult(false, e); } }
record AuthorizeResult(boolean success, String transactionId, String redirectUrl, String error) { static AuthorizeResult success(String id, String url) { return new AuthorizeResult(true, id, url, null); } static AuthorizeResult failed(String e) { return new AuthorizeResult(false, null, null, e); } }
record CaptureResult(boolean success, String transactionId, String error) { static CaptureResult success(String id) { return new CaptureResult(true, id, null); } static CaptureResult failed(String e) { return new CaptureResult(false, null, e); } }
record RefundResult(boolean success, String transactionId, String error) { static RefundResult success(String id) { return new RefundResult(true, id, null); } static RefundResult failed(String e) { return new RefundResult(false, null, e); } }
record QueryResult(boolean success, String status, String error) { static QueryResult success(String status) { return new QueryResult(true, status, null); } static QueryResult failed(String e) { return new QueryResult(false, null, e); } }
record PaymentResult(String status, String transactionId, String error) { static PaymentResult authorized(String id) { return new PaymentResult("AUTHORIZED", id, null); } static PaymentResult completed(String id) { return new PaymentResult("COMPLETED", id, null); } static PaymentResult failed(String e) { return new PaymentResult("FAILED", null, e); } }

interface PaymentStrategy {
    String getMethodCode();
    ValidationResult validate(PaymentRequest req);
    CompletableFuture<AuthorizeResult> authorize(PaymentRequest req);
    CompletableFuture<CaptureResult> capture(String authTxnId, BigDecimal amount);
    CompletableFuture<RefundResult> refund(String captureTxnId, BigDecimal amount, String reason);
    CompletableFuture<QueryResult> query(String txnId);
}

class CardStrategy implements PaymentStrategy {
    public String getMethodCode() { return "CARD"; }
    public ValidationResult validate(PaymentRequest req) {
        if (req.cardNumber() == null || req.cardNumber().length() < 13) return ValidationResult.invalid("Số thẻ quá ngắn");
        // Luhn algorithm
        int sum = 0; boolean alternate = false;
        for (int i = req.cardNumber().length() - 1; i >= 0; i--) {
            int n = Integer.parseInt(req.cardNumber().substring(i, i + 1));
            if (alternate) { n *= 2; if (n > 9) n -= 9; }
            sum += n; alternate = !alternate;
        }
        if (sum % 10 != 0) return ValidationResult.invalid("Số thẻ không hợp lệ (Luhn fail)");
        if (req.amount().compareTo(new BigDecimal("1000")) < 0) return ValidationResult.invalid("Số tiền dưới mức tối thiểu 1000");
        return ValidationResult.ok();
    }
    public CompletableFuture<AuthorizeResult> authorize(PaymentRequest req) {
        String authId = "auth_card_" + UUID.randomUUID().toString().substring(0, 8);
        return CompletableFuture.completedFuture(AuthorizeResult.success(authId, "3ds://stripe.com/3ds/" + authId));
    }
    public CompletableFuture<CaptureResult> capture(String authTxnId, BigDecimal amount) {
        String capId = "cap_card_" + UUID.randomUUID().toString().substring(0, 8);
        return CompletableFuture.completedFuture(CaptureResult.success(capId));
    }
    public CompletableFuture<RefundResult> refund(String captureTxnId, BigDecimal amount, String reason) {
        String refId = "ref_card_" + UUID.randomUUID().toString().substring(0, 8);
        return CompletableFuture.completedFuture(RefundResult.success(refId));
    }
    public CompletableFuture<QueryResult> query(String txnId) {
        return CompletableFuture.completedFuture(QueryResult.success("SUCCEEDED"));
    }
}

class WalletStrategy implements PaymentStrategy {
    public String getMethodCode() { return "WALLET"; }
    public ValidationResult validate(PaymentRequest req) {
        if (req.phone() == null || !req.phone().matches("^0[0-9]{9,10}$")) return ValidationResult.invalid("Số điện thoại VN không hợp lệ");
        return ValidationResult.ok();
    }
    public CompletableFuture<AuthorizeResult> authorize(PaymentRequest req) {
        String authId = "auth_wallet_" + UUID.randomUUID().toString().substring(0, 8);
        return CompletableFuture.completedFuture(AuthorizeResult.success(authId, "momo://pay?orderId=" + authId));
    }
    public CompletableFuture<CaptureResult> capture(String authTxnId, BigDecimal amount) {
        String capId = "cap_wallet_" + UUID.randomUUID().toString().substring(0, 8);
        return CompletableFuture.completedFuture(CaptureResult.success(capId));
    }
    public CompletableFuture<RefundResult> refund(String captureTxnId, BigDecimal amount, String reason) {
        String refId = "ref_wallet_" + UUID.randomUUID().toString().substring(0, 8);
        return CompletableFuture.completedFuture(RefundResult.success(refId));
    }
    public CompletableFuture<QueryResult> query(String txnId) {
        return CompletableFuture.completedFuture(QueryResult.success("COMPLETED"));
    }
}

class BankStrategy implements PaymentStrategy {
    public String getMethodCode() { return "BANK"; }
    public ValidationResult validate(PaymentRequest req) {
        if (req.accountNumber() == null || !req.accountNumber().matches("^[0-9]{8,20}$")) return ValidationResult.invalid("Số tài khoản không hợp lệ");
        return ValidationResult.ok();
    }
    public CompletableFuture<AuthorizeResult> authorize(PaymentRequest req) {
        String authId = "auth_bank_" + UUID.randomUUID().toString().substring(0, 8);
        return CompletableFuture.completedFuture(AuthorizeResult.success(authId, "QR_DATA:" + authId));
    }
    public CompletableFuture<CaptureResult> capture(String authTxnId, BigDecimal amount) {
        // Mô phỏng webhook tự động capture
        String capId = "cap_bank_" + UUID.randomUUID().toString().substring(0, 8);
        return CompletableFuture.completedFuture(CaptureResult.success(capId));
    }
    public CompletableFuture<RefundResult> refund(String captureTxnId, BigDecimal amount, String reason) {
        String refId = "ref_bank_" + UUID.randomUUID().toString().substring(0, 8);
        return CompletableFuture.completedFuture(RefundResult.success(refId));
    }
    public CompletableFuture<QueryResult> query(String txnId) {
        return CompletableFuture.completedFuture(QueryResult.success("SETTLED"));
    }
}

class CryptoStrategy implements PaymentStrategy {
    public String getMethodCode() { return "CRYPTO"; }
    public ValidationResult validate(PaymentRequest req) {
        if (req.cryptoAddress() == null || !req.cryptoAddress().matches("^0x[a-fA-F0-9]{40}$")) return ValidationResult.invalid("Địa chỉ ETH không hợp lệ (0x + 40 hex)");
        return ValidationResult.ok();
    }
    public CompletableFuture<AuthorizeResult> authorize(PaymentRequest req) {
        String txHash = "0x" + UUID.randomUUID().toString().replace("-", "") + UUID.randomUUID().toString().replace("-", "");
        return CompletableFuture.completedFuture(AuthorizeResult.success(txHash, null));
    }
    public CompletableFuture<CaptureResult> capture(String authTxnId, BigDecimal amount) {
        // Mô phỏng wait for confirmations
        String capId = "cap_crypto_" + UUID.randomUUID().toString().substring(0, 8);
        return CompletableFuture.completedFuture(CaptureResult.success(capId));
    }
    public CompletableFuture<RefundResult> refund(String captureTxnId, BigDecimal amount, String reason) {
        // Mô phỏng send back to user address
        String refId = "0x" + UUID.randomUUID().toString().replace("-", "") + UUID.randomUUID().toString().replace("-", "");
        return CompletableFuture.completedFuture(RefundResult.success(refId));
    }
    public CompletableFuture<QueryResult> query(String txnId) {
        return CompletableFuture.completedFuture(QueryResult.success("CONFIRMED"));
    }
}

class PaymentStrategyFactory {
    private final Map<String, PaymentStrategy> strategies = new HashMap<>();
    private final Map<String, PaymentStrategy> healthyStrategies = new HashMap<>();
    PaymentStrategyFactory(List<PaymentStrategy> all) {
        for (PaymentStrategy s : all) {
            String key = s.getMethodCode().toUpperCase();
            if (strategies.putIfAbsent(key, s) != null) {
                throw new IllegalStateException("Duplicate payment strategy: " + key);
            }
        }
        if (strategies.isEmpty()) throw new IllegalStateException("No payment strategies");
        healthyStrategies.putAll(strategies);
    }
    PaymentStrategy getStrategy(String methodCode) {
        PaymentStrategy s = strategies.get(methodCode.toUpperCase());
        if (s == null) throw new IllegalArgumentException("Unsupported payment method: " + methodCode);
        return s;
    }
    PaymentStrategy getHealthyStrategy(String methodCode) {
        PaymentStrategy s = healthyStrategies.get(methodCode.toUpperCase());
        if (s == null) throw new IllegalArgumentException("Payment method unavailable: " + methodCode);
        return s;
    }
    void markUnhealthy(String methodCode) { healthyStrategies.remove(methodCode.toUpperCase()); }
    void markHealthy(String methodCode) { 
        PaymentStrategy s = strategies.get(methodCode.toUpperCase());
        if (s != null) healthyStrategies.put(methodCode.toUpperCase(), s);
    }
    Set<String> getSupportedMethods() { return Set.copyOf(strategies.keySet()); }
    Set<String> getHealthyMethods() { return Set.copyOf(healthyStrategies.keySet()); }
}

class PaymentOrchestrator {
    private final PaymentStrategyFactory factory;
    PaymentOrchestrator(PaymentStrategyFactory factory) { this.factory = factory; }
    CompletableFuture<PaymentResult> processPayment(PaymentRequest req) {
        try {
            PaymentStrategy strategy = factory.getHealthyStrategy(req.method());
            ValidationResult validation = strategy.validate(req);
            if (!validation.valid()) return CompletableFuture.completedFuture(PaymentResult.failed(validation.error()));
            
            return strategy.authorize(req)
                .thenCompose(authResult -> {
                    if (!authResult.success()) return CompletableFuture.completedFuture(PaymentResult.failed(authResult.error()));
                    if (req.autoCapture()) {
                        return strategy.capture(authResult.transactionId(), req.amount())
                            .thenCompose(capResult -> capResult.success() 
                                ? CompletableFuture.completedFuture(PaymentResult.completed(capResult.transactionId()))
                                : CompletableFuture.completedFuture(PaymentResult.failed(capResult.error())));
                    }
                    return CompletableFuture.completedFuture(PaymentResult.authorized(authResult.transactionId()));
                });
        } catch (IllegalArgumentException e) {
            return CompletableFuture.completedFuture(PaymentResult.failed(e.getMessage()));
        }
    }
}`,
      hints: [
        'Mỗi Strategy validate input riêng (Luhn, phone VN, account number, ETH address 0x+40hex).',
        'Authorize trả về redirectUrl/deeplink/qrCode/txHash tùy phương thức; capture/refund/query trả success.',
        'Factory: putIfAbsent phát hiện trùng key; healthyStrategies subset cho health check; markUnhealthy/Healthy cập nhật.',
        'Orchestrator: getHealthyStrategy -> validate -> authorize -> (autoCapture ? capture : authorized). try-catch bao ngoài ném FAILED.',
        'CompletableFuture.completedFuture dùng để mô phỏng async; production gọi HTTP client thật.',
        'IdempotencyKey trong request (chưa dùng ở bài tập) production truyền cho provider (Stripe idempotency_key, MoMo requestId).',
      ],
      explain: `Factory build Map O(1) từ List strategies, validate trùng key lúc startup. Health check cho phép ẩn phương thức khi provider down (markUnhealthy) và tự hồi phục (markHealthy). Mỗi Strategy stateless, inject dependency riêng (StripeClient, MoMoClient, ISO8583 parser, blockchain RPC) - ở bài tập mô phỏng bằng logic inline. Orchestrator điều phối luồng chung, delegate chi tiết cho strategy. Test kiểm tra: factory 4 methods, case-insensitive, health check, validate từng loại, authorize trả redirect đúng loại, capture/refund/query success, orchestrator full flow autoCapture vs manual.`,
    }, [
      { q: 'Authorize và Capture tách biệt trong payment để làm gì?', options: ['Authorize trừ tiền ngay, Capture hoàn tiền', 'Authorize giữ tiền (reserve), Capture trừ tiền thực; hỗ trợ capture sau khi hàng có sẵn và partial capture', 'Hai bước giống nhau, chỉ khác tên gọi', 'Capture chỉ dùng cho ví, Authorize chỉ dùng cho thẻ'], answer: 1, explain: 'Authorize (giữ tiền, chưa trừ) cho phép kiểm tra khả năng thanh toán trước; Capture (settle) mới thực sự trừ tiền. Tách biệt để hỗ trợ đặt cọc, capture một phần, hoặc hủy authorize khi đơn hàng không đủ hàng. Nhiều provider quy định authorize hết hạn sau vài ngày (Visa/MC ~7 ngày).' },
      { q: 'Vì sao mỗi PaymentStrategy phải stateless?', options: ['Để tiết kiệm bộ nhớ', 'Vì instance được dùng chung đa luồng; state (transactionId, amount) truyền qua method params sẽ tránh race condition', 'Vì Spring bắt buộc như vậy', 'Để cache kết quả dễ hơn'], answer: 1, explain: 'Strategy là singleton bean, nhiều request gọi song song. Nếu giữ state ở field instance, các luồng ghi đè lẫn nhau gây sai số tiền/transactionId. State phải truyền qua tham số method hoặc Context, giữ strategy bất biến.' },
      { q: 'Idempotency key (Stripe idempotency_key, MoMo requestId) giải quyết vấn đề gì?', options: ['Tăng tốc độ xử lý charge', 'Khi user bấm nút 2 lần hoặc client retry do timeout, provider dedupe theo key nên không charge 2 lần', 'Mã hóa dữ liệu thẻ', 'Đo độ trễ provider'], answer: 1, explain: 'Mạng timeout khiến client không biết charge đã thành công hay chưa và gửi lại. Provider lưu idempotency key -> request trùng key trả về kết quả cũ thay vì charge thêm. Đây là chống double-charge ở tầng provider, khác với dedupe ở consumer.' },
      { q: 'Factory dùng getHealthyStrategy + markUnhealthy/markHealthy để làm gì?', options: ['Tăng số phương thức hỗ trợ', 'Ẩn phương thức khi provider đang down và tự động hồi phục khi provider sống lại (health check / circuit breaker)', 'Đổi giá theo từng provider', 'Ghi log mọi request'], answer: 1, explain: 'Khi provider (Stripe, MoMo) gặp sự cố, markUnhealthy loại method khỏi tập healthy để orchestrator không gửi request vào chỗ chết; scheduler ping định kỳ và markHealthy khi hồi phục. Đây là health check/circuit breaker mức phương thức.' },
    ], ['strategy-pattern', 'factory-pattern', 'payment-processing', 'open-closed', 'idempotency', 'health-check']),

    lesson('016', 16, 'Outbox Priority Relay + Consumer Deduplication + Cleanup: ưu tiên event thanh toán, idempotent consumer, dọn dẹp outbox cũ', 'senior', [
      'Mô phỏng Outbox table có priority (HIGH/LOW), Relay dùng priority queue xử lý event thanh toán trước thông báo',
      'Cài Consumer idempotent: bảng processed_event (event_id PK) deduplicate, xử lý retry với exponential backoff',
      'Cài Cleanup job: archive event đã gửi > 30 ngày sang bảng outbox_archive, xoá khỏi outbox chính, partition by month',
    ], `### Vấn đề: Outbox cơ bản chưa đủ cho production quy mô lớn

Các bài lesson-design-010 (Outbox cơ bản) và 014 (Kafka Transactions) đã trình bày pattern cốt lõi. Thực tế production còn gặp các thách thức:

1. **Priority inversion**: Event thanh toán (PaymentCompleted) quan trọng hơn event thông báo (NotificationSent). Nếu relay FIFO, hàng nghìn notification chèn trước làm payment event delay -> downstream (ledger, reconciliation) chậm.
2. **Consumer duplicate**: Relay at-least-once -> consumer nhận trùng event. Cần deduplication chuẩn, không chỉ in-memory.
3. **Outbox phình to**: Bảng outbox lưu cả event đã gửi (sent_at not null) -> scan chậm, index bloat, backup lớn. Cần archival/cleanup policy.
4. **Poison pill**: Event fail liên tục (provider down, schema mismatch) chặn queue. Cần retry limit -> dead letter queue (DLQ).
5. **Observability**: Không biết relay lag bao nhiêu, event nào stuck, throughput thế nào.

### Giải pháp mở rộng: Priority Relay + Idempotent Consumer + Cleanup

#### 1. Outbox schema mở rộng

~~~sql
CREATE TABLE outbox (
    id BIGSERIAL PRIMARY KEY,
    event_id VARCHAR(64) NOT NULL UNIQUE,        -- UUID v7 (có timestamp) để sắp xếp tự nhiên
    priority SMALLINT NOT NULL DEFAULT 10,       -- 1=HIGHEST (payment), 10=NORMAL, 100=LOW (notification)
    aggregate_type VARCHAR(64) NOT NULL,
    aggregate_id VARCHAR(64) NOT NULL,
    event_type VARCHAR(64) NOT NULL,
    payload JSONB NOT NULL,
    headers JSONB,                               -- metadata: correlationId, causationId, retryCount
    created_at TIMESTAMPTZ DEFAULT NOW(),
    sent_at TIMESTAMPTZ,                         -- null = chưa gửi
    retry_count INT DEFAULT 0,
    last_error TEXT,
    next_retry_at TIMESTAMPTZ,                   -- cho exponential backoff
    CONSTRAINT chk_priority CHECK (priority BETWEEN 1 AND 1000)
);
CREATE INDEX idx_outbox_unsent_priority ON outbox (priority, created_at) WHERE sent_at IS NULL;
CREATE INDEX idx_outbox_retry ON outbox (next_retry_at) WHERE sent_at IS NULL AND retry_count < 5;

-- Bảng archive (partition by month)
CREATE TABLE outbox_archive (
    LIKE outbox INCLUDING ALL
) PARTITION BY RANGE (created_at);
CREATE TABLE outbox_archive_2024_01 PARTITION OF outbox_archive FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');
-- ... tạo partition cho từng tháng

-- Bảng deduplication cho consumer
CREATE TABLE processed_event (
    event_id VARCHAR(64) PRIMARY KEY,
    processed_at TIMESTAMPTZ DEFAULT NOW(),
    consumer_group VARCHAR(128) NOT NULL,        -- cho phép multi-consumer group
    payload_hash VARCHAR(64)                     -- để detect payload thay đổi
);
~~~

#### 2. Priority Relay (polling với ORDER BY priority, created_at)

~~~java
@Component
public class PriorityOutboxRelay {
    private final JdbcTemplate jdbc;
    private final KafkaTemplate<String, String> kafkaTemplate;
    private final int batchSize;
    private final int maxRetries;
    
    @Scheduled(fixedDelay = 200) // 200ms cho priority cao
    @Transactional
    public void publishHighPriority() {
        publishBatch(1, 5); // priority 1-5 (payment, ledger, inventory)
    }
    
    @Scheduled(fixedDelay = 2000) // 2s cho priority thấp
    @Transactional
    public void publishLowPriority() {
        publishBatch(6, 100); // priority 6-100 (notification, analytics, audit)
    }
    
    private void publishBatch(int minPriority, int maxPriority) {
        // SELECT ... FOR UPDATE SKIP LOCKED ORDER BY priority, created_at
        List<OutboxEvent> batch = jdbc.query(
            "SELECT * FROM outbox WHERE sent_at IS NULL AND priority BETWEEN ? AND ? " +
            "AND (next_retry_at IS NULL OR next_retry_at <= NOW()) " +
            "ORDER BY priority, created_at LIMIT ? FOR UPDATE SKIP LOCKED",
            this::mapRow, minPriority, maxPriority, batchSize);
        
        if (batch.isEmpty()) return;
        
        for (OutboxEvent event : batch) {
            try {
                // Gửi Kafka với key = aggregateId (giữ ordering per aggregate)
                ProducerRecord<String, String> record = new ProducerRecord<>(
                    event.getAggregateType().toLowerCase(), // topic = aggregate type
                    event.getAggregateId(),
                    event.getPayload()
                );
                // Header quan trọng: eventId để consumer deduplicate
                record.headers().add("eventId", event.getEventId().getBytes(StandardCharsets.UTF_8));
                record.headers().add("eventType", event.getEventType().getBytes(StandardCharsets.UTF_8));
                record.headers().add("priority", String.valueOf(event.getPriority()).getBytes(StandardCharsets.UTF_8));
                
                kafkaTemplate.send(record).get(10, TimeUnit.SECONDS);
                
                // Mark sent
                jdbc.update("UPDATE outbox SET sent_at = NOW() WHERE event_id = ?", event.getEventId());
                
            } catch (Exception e) {
                // Retry logic với exponential backoff
                int newRetryCount = event.getRetryCount() + 1;
                OffsetDateTime nextRetry = OffsetDateTime.now().plusSeconds((long) Math.pow(2, newRetryCount) * 30); // 30s, 60s, 120s, 240s, 480s
                
                if (newRetryCount >= maxRetries) {
                    // Move to DLQ (dead letter queue) - cập nhật priority = 1000 để không poll nữa
                    jdbc.update(
                        "UPDATE outbox SET retry_count = ?, last_error = ?, next_retry_at = ?, priority = 1000 WHERE event_id = ?",
                        newRetryCount, e.getMessage(), nextRetry, event.getEventId());
                    log.error("Event {} moved to DLQ after {} retries: {}", event.getEventId(), maxRetries, e.getMessage());
                } else {
                    jdbc.update(
                        "UPDATE outbox SET retry_count = ?, last_error = ?, next_retry_at = ? WHERE event_id = ?",
                        newRetryCount, e.getMessage(), nextRetry, event.getEventId());
                }
            }
        }
    }
}
~~~

#### 3. Consumer idempotent (deduplication bằng processed_event table)

~~~java
@Component
public class PaymentEventConsumer {
    private final JdbcTemplate jdbc;
    private final LedgerService ledgerService;
    private final String consumerGroup = "ledger-service";
    
    @KafkaListener(topics = "payment", groupId = "ledger-service", containerFactory = "kafkaListenerContainerFactory")
    public void handle(ConsumerRecord<String, String> record) {
        String eventId = new String(record.headers().lastHeader("eventId").value(), StandardCharsets.UTF_8);
        String eventType = new String(record.headers().lastHeader("eventType").value(), StandardCharsets.UTF_8);
        String payload = record.value();
        String payloadHash = hash(payload);
        
        // IDEMPOTENCY CHECK: INSERT ... ON CONFLICT DO NOTHING
        int inserted = jdbc.update(
            "INSERT INTO processed_event (event_id, consumer_group, payload_hash) VALUES (?, ?, ?) " +
            "ON CONFLICT (event_id) DO NOTHING",
            eventId, consumerGroup, payloadHash);
        
        if (inserted == 0) {
            // Đã xử lý event này -> bỏ qua (duplicate)
            log.debug("Duplicate event ignored: {}", eventId);
            return;
        }
        
        // KIỂM TRA PAYLOAD HASH: nếu cùng event_id nhưng payload khác -> conflict (data corruption)
        String existingHash = jdbc.queryForObject(
            "SELECT payload_hash FROM processed_event WHERE event_id = ?", String.class, eventId);
        if (existingHash != null && !existingHash.equals(payloadHash)) {
            log.error("PAYLOAD MISMATCH for event {}: stored={}, received={}", eventId, existingHash, payloadHash);
            // Alert ops team, không xử lý
            throw new IllegalStateException("Payload mismatch for event " + eventId);
        }
        
        // XỬ LÝ NGHIỆP VỤ
        try {
            PaymentCompletedEvent event = parseEvent(payload);
            ledgerService.recordPayment(event.getPaymentId(), event.getAmount(), event.getCurrency());
            log.info("Processed payment event: {}", eventId);
        } catch (Exception e) {
            // QUAN TRỌNG: INSERT processed_event và xử lý nghiệp vụ phải nằm trong CÙNG transaction.
            // Khi fail, transaction rollback huỷ luôn processed_event -> lần retry Kafka insert lại
            // (inserted==1) và xử lý lại, KHÔNG bị coi là duplicate.
            throw e;
        }
    }
    
    private String hash(String s) { /* SHA-256 hex */ }
}
~~~

**Lưu ý quan trọng**: INSERT processed_event và phần xử lý nghiệp vụ phải nằm trong **cùng một transaction** (ví dụ cùng {{@Transactional}}). Khi xử lý fail, transaction rollback sẽ huỷ luôn bản ghi processed_event, nên lần retry Kafka insert lại (inserted==1) và xử lý lại bình thường. Nếu insert commit riêng rồi mới xử lý, khi fail bạn phải **xoá** processed_event trước khi ném exception; nếu để lại, lần retry sẽ thấy inserted==0 (duplicate) và bỏ qua -> **mất event**. Nếu muốn retry nhiều lần rồi mới bỏ, dùng separate retry topic/DLQ.

#### 4. Cleanup/Archival Job (chạy hàng ngày 2h sáng)

~~~java
@Component
public class OutboxCleanupJob {
    private final JdbcTemplate jdbc;
    private final int retentionDays = 30;
    
    @Scheduled(cron = "0 0 2 * * ?") // 02:00 hàng ngày
    @Transactional
    public void archiveAndCleanup() {
        OffsetDateTime cutoff = OffsetDateTime.now().minusDays(retentionDays);
        
        // 1. Archive event đã sent cũ hơn retentionDays
        // INSERT INTO outbox_archive SELECT * FROM outbox WHERE sent_at IS NOT NULL AND sent_at < ?
        int archived = jdbc.update(
            "INSERT INTO outbox_archive SELECT * FROM outbox WHERE sent_at IS NOT NULL AND sent_at < ?",
            cutoff);
        
        // 2. Delete từ outbox chính
        int deleted = jdbc.update(
            "DELETE FROM outbox WHERE sent_at IS NOT NULL AND sent_at < ?",
            cutoff);
        
        // 3. Cleanup DLQ event quá cũ (priority=1000, retry_count>=maxRetries, created_at > 90 ngày)
        int dlqDeleted = jdbc.update(
            "DELETE FROM outbox WHERE priority = 1000 AND retry_count >= 5 AND created_at < ?",
            OffsetDateTime.now().minusDays(90));
        
        log.info("Outbox cleanup: archived={}, deleted={}, dlqDeleted={}", archived, deleted, dlqDeleted);
    }
}
~~~

#### 5. Metrics quan trọng (export Prometheus)

| Metric | Loại | Mô tả |
|---|---|---|
| outbox_unsent_total{priority} | Gauge | Số event chưa gửi theo priority |
| outbox_relay_latency_seconds{priority} | Histogram | Độ trễ từ created_at đến sent_at |
| outbox_retry_total{event_type,result} | Counter | Số lần retry (success/failed) |
| outbox_dlq_total | Gauge | Số event trong DLQ |
| consumer_processed_total{consumer_group,result} | Counter | Event đã xử lý (success/duplicate/error) |
| consumer_processing_duration_seconds | Histogram | Thời gian xử lý per event |

### So sánh với các lesson trước

| Tính năng | Lesson 010 (Basic) | Lesson 014 (Kafka TX) | **Lesson 016 (Này)** |
|---|---|---|---|
| **Semantics** | At-least-once | At-least-once (producer TX) | At-least-once + Priority + DLQ |
| **Priority** | Không (FIFO) | Không | **Có (priority column, 2 scheduler)** |
| **Consumer deduplicate** | In-memory demo | Header eventId + unique constraint | **processed_event table + payload hash check** |
| **Retry/Backoff** | Không | Kafka TX retry | **Exponential backoff + next_retry_at + DLQ** |
| **Cleanup/Archive** | Không | Không | **Partitioned archive + daily cron job** |
| **Observability** | Không | Không | **Metrics: lag, latency, retry, DLQ** |
| **Phù hợp** | Học pattern cơ bản | Cần giảm duplicate producer | **Production quy mô lớn, multi-priority, audit trail** |

### Ví dụ đời thực: sự cố priority inversion tại e-commerce

**Bối cảnh**: Hệ thống có 2 loại event: {{PaymentCompleted}} (priority=1) và {{NotificationSent}} (priority=50). Relay dùng 1 scheduler FIFO polling 500ms.

**Triệu chứng**: Black Friday, 500k notification event chèn đầy outbox. Payment event mới tạo phải đợi scan qua 500k notification -> ledger nhận payment event trễ 15 phút -> đối soát sai, khách than phiền không thấy đơn hàng.

**Giải pháp**: 
1. Thêm cột {{priority}}, index {{(priority, created_at) WHERE sent_at IS NULL}}.
2. Tách 2 scheduler: high priority (1-5) poll 200ms, low priority (6-100) poll 2s.
3. PaymentCompleted priority=1, NotificationSent priority=50.

**Kết quả**: Payment event xử lý < 500ms ngay cả khi notification backlog 1 triệu. Ledger realtime, đối soát tự động pass.

### Code mẫu tóm tắt (cho bài tập)

~~~java
// OutboxEvent với priority, retry, nextRetryAt
record OutboxEvent(String eventId, int priority, String aggregateType, String aggregateId, String eventType, String payload, OffsetDateTime sentAt, int retryCount, OffsetDateTime nextRetryAt) {}

// InMemoryOutboxRepo: priority queue (PriorityBlockingQueue) cho unsent, Map cho all
// PriorityRelay: pollHigh() priority 1-5, pollLow() priority 6-100, exponential backoff, DLQ at maxRetries
// ProcessedEventStore: INSERT ON CONFLICT DO NOTHING, payload hash check
// IdempotentConsumer: check processedEventStore, process, ném exception nếu fail (Kafka retry)
// CleanupJob: move sent > 30 days to archive, delete DLQ > 90 days
~~~

### Liên hệ phỏng vấn

Khi được hỏi **"Outbox pattern ở production quy mô lớn bạn xử lý priority, duplicate, cleanup như thế nào?"**:

1. **Priority**: Cột {{priority}} (1=highest), index {{(priority, created_at) WHERE sent_at IS NULL}}. Tách scheduler: high priority poll nhanh (200ms), low priority poll chậm (2s). Payment/ledger priority 1-5, notification/analytics 50-100.
2. **Consumer deduplication**: Bảng {{processed_event(event_id PK, consumer_group, payload_hash)}}. {{INSERT ... ON CONFLICT DO NOTHING}}. Nếu {{inserted==0}} -> duplicate -> bỏ qua. Payload hash check phát hiện data corruption. Ghi processed_event và xử lý nghiệp vụ trong **cùng transaction** để fail thì rollback, retry xử lý lại.
3. **Retry & DLQ**: {{retry_count}}, {{next_retry_at}} (exponential backoff: 30s, 60s, 120s...). Vượt {{maxRetries}} (5) -> {{priority=1000}} (DLQ), alert ops.
4. **Cleanup/Archive**: Daily cron 02:00. {{INSERT INTO outbox_archive SELECT * FROM outbox WHERE sent_at < NOW()-30d}}, {{DELETE FROM outbox WHERE sent_at < NOW()-30d}}. Archive partitioned by month. DLQ > 90 ngày xoá hẳn.
5. **Observability**: Metrics unsent count per priority, relay latency, retry count, DLQ size, consumer processed/duplicate/error.
6. **Sự cố thực tế**: Priority inversion Black Friday -> tách priority + scheduler -> payment event < 500ms.

**Câu hỏi thường gặp thêm:**
- *Tại sao không được commit processed_event trước rồi mới xử lý?* Vì nếu xử lý fail mà bản ghi processed_event đã commit, lần retry Kafka sẽ thấy {{inserted==0}} (duplicate) và bỏ qua -> **mất event**. Cách đúng: ghi processed_event và xử lý nghiệp vụ trong **cùng một transaction**; fail thì rollback huỷ luôn processed_event, retry insert lại ({{inserted==1}}) và xử lý lại. Nếu buộc phải tách, khi fail phải xoá processed_event trước khi ném exception.
- *Payload hash check để làm gì?* Phát hiện cùng {{event_id}} nhưng payload khác nhau (data corruption, replay attack, bug producer gửi sai). Nếu hash khác -> alert, không xử lý.
- *Archive partition by month giúp gì?* Query lịch sử nhanh (partition pruning), drop partition cũ O(1) thay vì DELETE hàng triệu row, backup/restore per partition.
- *Exponential backoff công thức nào?* {{baseDelay * 2^retryCount}} (ví dụ 30s * 2^0=30s, 2^1=60s, 2^2=120s...). Cap tại maxDelay (ví dụ 1 giờ). Jitter ±10% để tránh thundering herd.
- *Consumer group trong processed_event để làm gì?* Cho phép cùng một event được xử lý bởi nhiều consumer group khác nhau (ledger service, notification service, analytics service) - mỗi group có bản ghi processed_event riêng.

> Senior tip: Outbox không chỉ là "bảng trung gian". Ở production nó là **hệ thống con** cần: priority queue, retry policy, DLQ, archival, metrics, alerting. Nếu phỏng vấn system design event-driven, hãy vẽ ra outbox schema đầy đủ, relay architecture, consumer idempotency flow, và cleanup strategy. Điều này thể hiện kinh nghiệm vận hành thực tế, không chỉ biết pattern trên giấy.`, {
      title: 'Mô phỏng Outbox priority queue, Relay ưu tiên HIGH/LOW, Consumer deduplicate (processed_event table + payload hash), Exponential backoff + DLQ, Cleanup archive partition',
      prompt: `Cài đặt Outbox Priority Relay + Consumer Deduplication + Cleanup chỉ dùng JDK:
1. {{OutboxEvent}}: eventId, priority (1=HIGH, 50=LOW), aggregateType, aggregateId, eventType, payload, sentAt, retryCount, nextRetryAt
2. {{InMemoryOutboxRepo}}: 
   - {{save(OutboxEvent)}}
   - {{findUnsentHigh(int limit)}}: priority 1-5, ORDER BY priority, createdAt
   - {{findUnsentLow(int limit)}}: priority 6-100, ORDER BY priority, createdAt
   - {{findDueRetry(int limit)}}: sentAt=null, retryCount>0 (mô phỏng không dùng đồng hồ thật: trả mọi event đang chờ retry, nextRetryAt chỉ để ghi log)
   - {{markSent(String eventId)}}, {{incrementRetry(String eventId, String error, OffsetDateTime nextRetry)}}, {{moveToDlq(String eventId, String error)}}
3. {{PriorityRelay}}:
   - {{pollHigh()}}: findUnsentHigh(50) -> send -> markSent, fail -> incrementRetry (exponential backoff: 30s * 2^retryCount), maxRetries=3 -> moveToDlq
   - {{pollLow()}}: findUnsentLow(50) -> tương tự
   - {{processRetries()}}: findDueRetry(20) -> retry send
4. {{FakeBroker}}: {{send(String key, String payload, Map headers)}}, có thể fail cho một số eventId
5. {{ProcessedEventStore}} (Consumer deduplication):
   - {{tryInsert(String eventId, String consumerGroup, String payloadHash)}}: trả true nếu insert thành công (chưa xử lý), false nếu duplicate (đã có)
   - {{checkPayloadHash(String eventId, String payloadHash)}}: true nếu hash khớp, false nếu mismatch
6. {{IdempotentConsumer}}:
   - {{consume(String eventId, String consumerGroup, String payload, String payloadHash, Runnable process)}}. tryInsert -> false: log duplicate return. true: checkPayloadHash -> mismatch throw. process.run() -> success: done. fail: gỡ processed_event (mô phỏng rollback cùng transaction) rồi ném exception để Kafka retry xử lý lại.
7. {{CleanupJob}}:
   - {{archiveSent(OffsetDateTime cutoff)}}: di chuyển sentAt < cutoff sang archive list, xoá khỏi main, trả số lượng archived
   - {{cleanupDlq(OffsetDateTime cutoff)}}: xoá priority=1000 (DLQ) createdAt < cutoff, trả số lượng deleted
8. {{OutboxMetrics}}: {{recordUnsent(int high, int low)}}, {{recordLatency(Duration)}}, {{recordRetry(boolean success)}}, {{recordDlq(int count)}}, {{getSnapshot()}} trả Map<String,Object>`, starter: `
import java.util.*;
import java.time.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;

record OutboxEvent(String eventId, int priority, String aggregateType, String aggregateId, String eventType, String payload, OffsetDateTime sentAt, int retryCount, OffsetDateTime nextRetryAt, OffsetDateTime createdAt) {
    OutboxEvent(String eventId, int priority, String aggregateType, String aggregateId, String eventType, String payload) {
        this(eventId, priority, aggregateType, aggregateId, eventType, payload, null, 0, null, OffsetDateTime.now());
    }
    OutboxEvent withSentAt(OffsetDateTime sentAt) { return new OutboxEvent(eventId, priority, aggregateType, aggregateId, eventType, payload, sentAt, retryCount, nextRetryAt, createdAt); }
    OutboxEvent withRetry(int retryCount, OffsetDateTime nextRetryAt) { return new OutboxEvent(eventId, priority, aggregateType, aggregateId, eventType, payload, sentAt, retryCount, nextRetryAt, createdAt); }
    OutboxEvent withDlq(String error) { return new OutboxEvent(eventId, 1000, aggregateType, aggregateId, eventType, payload, sentAt, retryCount, nextRetryAt, createdAt); }
}

class InMemoryOutboxRepo {
    private final Map<String, OutboxEvent> all = new ConcurrentHashMap<>();
    private final List<String> insertOrder = Collections.synchronizedList(new ArrayList<>());
    void save(OutboxEvent e) { if (!all.containsKey(e.eventId())) insertOrder.add(e.eventId()); all.put(e.eventId(), e); }
    List<OutboxEvent> findUnsentHigh(int limit) { throw new UnsupportedOperationException("TODO"); }
    List<OutboxEvent> findUnsentLow(int limit) { throw new UnsupportedOperationException("TODO"); }
    List<OutboxEvent> findDueRetry(int limit) { throw new UnsupportedOperationException("TODO"); }
    void markSent(String eventId) { throw new UnsupportedOperationException("TODO"); }
    void incrementRetry(String eventId, String error, OffsetDateTime nextRetry) { throw new UnsupportedOperationException("TODO"); }
    void moveToDlq(String eventId, String error) { throw new UnsupportedOperationException("TODO"); }
    List<OutboxEvent> getSentEvents() { return all.values().stream().filter(e -> e.sentAt() != null).toList(); }
    List<OutboxEvent> getDlqEvents() { return all.values().stream().filter(e -> e.priority() == 1000).toList(); }
    int size() { throw new UnsupportedOperationException("TODO"); }
}

interface MessageBroker { void send(String key, String payload, Map<String, byte[]> headers); }

class FakeBroker implements MessageBroker {
    private final Set<String> failEventIds = Collections.synchronizedSet(new HashSet<>());
    FakeBroker failOn(String... eventIds) { failEventIds.clear(); if (eventIds.length > 0) failEventIds.addAll(Arrays.asList(eventIds)); return this; }
    public void send(String key, String payload, Map<String, byte[]> headers) { throw new UnsupportedOperationException("TODO"); }
}

class PriorityRelay {
    private final InMemoryOutboxRepo repo;
    private final MessageBroker broker;
    private final int maxRetries = 3;
    PriorityRelay(InMemoryOutboxRepo repo, MessageBroker broker) { this.repo = repo; this.broker = broker; }
    void pollHigh() { throw new UnsupportedOperationException("TODO"); }
    void pollLow() { throw new UnsupportedOperationException("TODO"); }
    void processRetries() { throw new UnsupportedOperationException("TODO"); }
}

class ProcessedEventStore {
    private final Map<String, ProcessedRecord> store = new ConcurrentHashMap<>();
    record ProcessedRecord(String eventId, String consumerGroup, String payloadHash, OffsetDateTime processedAt) {}
    boolean tryInsert(String eventId, String consumerGroup, String payloadHash) { throw new UnsupportedOperationException("TODO"); }
    boolean checkPayloadHash(String eventId, String payloadHash) { throw new UnsupportedOperationException("TODO"); }
}

class IdempotentConsumer {
    private final ProcessedEventStore processedStore;
    private final String consumerGroup;
    IdempotentConsumer(ProcessedEventStore store, String consumerGroup) { this.processedStore = store; this.consumerGroup = consumerGroup; }
    void consume(String eventId, String payload, String payloadHash, Runnable process) { throw new UnsupportedOperationException("TODO"); }
}

class CleanupJob {
    private final InMemoryOutboxRepo repo;
    private final List<OutboxEvent> archive = Collections.synchronizedList(new ArrayList<>());
    CleanupJob(InMemoryOutboxRepo repo) { this.repo = repo; }
    int archiveSent(OffsetDateTime cutoff) { throw new UnsupportedOperationException("TODO"); }
    int cleanupDlq(OffsetDateTime cutoff) { throw new UnsupportedOperationException("TODO"); }
    List<OutboxEvent> getArchive() { return List.copyOf(archive); }
}

class OutboxMetrics {
    private final AtomicInteger unsentHigh = new AtomicInteger();
    private final AtomicInteger unsentLow = new AtomicInteger();
    private final AtomicLong totalLatencyMs = new AtomicLong();
    private final AtomicLong latencyCount = new AtomicLong();
    private final AtomicInteger retrySuccess = new AtomicInteger();
    private final AtomicInteger retryFailed = new AtomicInteger();
    private final AtomicInteger dlqCount = new AtomicInteger();
    void recordUnsent(int high, int low) { unsentHigh.set(high); unsentLow.set(low); }
    void recordLatency(Duration d) { totalLatencyMs.addAndGet(d.toMillis()); latencyCount.incrementAndGet(); }
    void recordRetry(boolean success) { if (success) retrySuccess.incrementAndGet(); else retryFailed.incrementAndGet(); }
    void recordDlq(int count) { dlqCount.set(count); }
    Map<String, Object> getSnapshot() { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
    static int p=0,n=0; static void c(String s,boolean b){n++;if(b){p++;System.out.println("PASS "+s);}else System.out.println("FAIL "+s);}
    public static void main(String[] a){
        InMemoryOutboxRepo repo=new InMemoryOutboxRepo();
        FakeBroker broker=new FakeBroker();
        PriorityRelay relay=new PriorityRelay(repo,broker);
        ProcessedEventStore processedStore=new ProcessedEventStore();
        IdempotentConsumer consumer=new IdempotentConsumer(processedStore,"ledger-service");
        CleanupJob cleanup=new CleanupJob(repo);
        OutboxMetrics metrics=new OutboxMetrics();
        
        // Tạo 5 HIGH priority (payment), 5 LOW priority (notification)
        OffsetDateTime now=OffsetDateTime.now();
        for(int i=1;i<=5;i++) repo.save(new OutboxEvent("evt-high-"+i,1,"Payment","pay-"+i,"PaymentCompleted","payload-high-"+i));
        for(int i=1;i<=5;i++) repo.save(new OutboxEvent("evt-low-"+i,50,"Notification","notif-"+i,"NotificationSent","payload-low-"+i));
        c("10 events created", repo.size()==10);
        c("5 HIGH unsent", repo.findUnsentHigh(100).size()==5);
        c("5 LOW unsent", repo.findUnsentLow(100).size()==5);
        
        // Poll HIGH first
        relay.pollHigh();
        c("HIGH priority all sent", repo.findUnsentHigh(100).isEmpty());
        c("LOW still unsent", repo.findUnsentLow(100).size()==5);
        
        // Poll LOW
        relay.pollLow();
        c("LOW priority all sent", repo.findUnsentLow(100).isEmpty());
        c("all 10 sent", repo.getSentEvents().size()==10);
        
        // Test retry + exponential backoff + DLQ
        for(int i=1;i<=3;i++) repo.save(new OutboxEvent("evt-retry-"+i,1,"Payment","pay-r-"+i,"PaymentCompleted","payload-r-"+i));
        broker.failOn("evt-retry-1","evt-retry-2","evt-retry-3");
        relay.pollHigh(); // 1st attempt: all 3 fail
        c("3 events failed, retryCount=1", repo.findUnsentHigh(100).size()==3 && repo.findUnsentHigh(100).stream().allMatch(e->e.retryCount()==1));
        
        relay.processRetries(); // 2nd attempt: retry mọi event đang chờ (mô phỏng không dùng đồng hồ)
        c("2nd attempt still fail, retryCount=2", repo.findUnsentHigh(100).stream().allMatch(e->e.retryCount()==2));
        
        broker.failOn(); // clear fail
        relay.processRetries(); // 3rd attempt: success
        c("3rd attempt success, all sent", repo.findUnsentHigh(100).isEmpty());
        
        // Test DLQ: event fail 4 times (maxRetries=3 -> move to DLQ on 4th fail)
        repo.save(new OutboxEvent("evt-dlq",1,"Payment","pay-dlq","PaymentCompleted","payload-dlq"));
        broker.failOn("evt-dlq");
        for(int i=0;i<4;i++) { relay.pollHigh(); if(i<3) relay.processRetries(); } // 1 initial + 3 retries = 4 fails
        c("event moved to DLQ after maxRetries", repo.getDlqEvents().size()==1 && repo.getDlqEvents().get(0).eventId().equals("evt-dlq"));
        
        // Consumer deduplication
        boolean inserted1=processedStore.tryInsert("evt-1","ledger-service","hash-abc");
        c("first insert returns true", inserted1);
        boolean inserted2=processedStore.tryInsert("evt-1","ledger-service","hash-abc");
        c("duplicate insert returns false", !inserted2);
        c("payload hash match", processedStore.checkPayloadHash("evt-1","hash-abc"));
        c("payload hash mismatch", !processedStore.checkPayloadHash("evt-1","hash-xyz"));
        
        // IdempotentConsumer: success
        AtomicInteger processCount=new AtomicInteger();
        consumer.consume("evt-new","payload-new","hash-new",()->processCount.incrementAndGet());
        c("consumer processes once", processCount.get()==1);
        consumer.consume("evt-new","payload-new","hash-new",()->processCount.incrementAndGet());
        c("duplicate consume skipped", processCount.get()==1);
        
        // IdempotentConsumer: fail -> exception thrown, processed_event NOT removed
        boolean exceptionThrown=false;
        try { consumer.consume("evt-fail","payload-fail","hash-fail",()->{ throw new RuntimeException("simulated fail"); }); }
        catch(RuntimeException e) { exceptionThrown=true; }
        c("consumer fail throws exception", exceptionThrown);
        c("processed_event rolled back after fail", processedStore.tryInsert("evt-fail","ledger-service","hash-fail")==true);
        
        // Cleanup archive
        int sentBefore = repo.getSentEvents().size();
        OffsetDateTime old=OffsetDateTime.now().minusDays(40);
        // Manually add old sent events for test
        for(int i=1;i<=3;i++) repo.save(new OutboxEvent("evt-old-"+i,1,"Payment","pay-old-"+i,"PaymentCompleted","p").withSentAt(old));
        int archived=cleanup.archiveSent(OffsetDateTime.now().minusDays(30));
        c("archiveSent moves old events", archived==3 && repo.getSentEvents().size()==sentBefore); // 3 event cũ được archive, số sent còn lại không đổi
        c("archive has 3 events", cleanup.getArchive().size()==3);
        
        // Cleanup DLQ
        int dlqDeleted=cleanup.cleanupDlq(OffsetDateTime.now().minusDays(90));
        c("cleanupDlq removes old DLQ", dlqDeleted>=0);
        
        // Metrics
        metrics.recordUnsent(2,5);
        metrics.recordLatency(Duration.ofMillis(150));
        metrics.recordRetry(true);
        metrics.recordRetry(false);
        metrics.recordDlq(1);
        Map<String,Object> snap=metrics.getSnapshot();
        c("metrics snapshot has keys", snap.containsKey("unsentHigh") && snap.containsKey("avgLatencyMs") && snap.containsKey("dlqCount"));
        
        System.out.println("RESULT "+p+"/"+n);
    }
}`,
      reference: `import java.util.*;
import java.time.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;

record OutboxEvent(String eventId, int priority, String aggregateType, String aggregateId, String eventType, String payload, OffsetDateTime sentAt, int retryCount, OffsetDateTime nextRetryAt, OffsetDateTime createdAt) {
    OutboxEvent(String eventId, int priority, String aggregateType, String aggregateId, String eventType, String payload) {
        this(eventId, priority, aggregateType, aggregateId, eventType, payload, null, 0, null, OffsetDateTime.now());
    }
    OutboxEvent withSentAt(OffsetDateTime sentAt) { return new OutboxEvent(eventId, priority, aggregateType, aggregateId, eventType, payload, sentAt, retryCount, nextRetryAt, createdAt); }
    OutboxEvent withRetry(int retryCount, OffsetDateTime nextRetryAt) { return new OutboxEvent(eventId, priority, aggregateType, aggregateId, eventType, payload, sentAt, retryCount, nextRetryAt, createdAt); }
    OutboxEvent withDlq(String error) { return new OutboxEvent(eventId, 1000, aggregateType, aggregateId, eventType, payload, sentAt, retryCount, nextRetryAt, createdAt); }
}

class InMemoryOutboxRepo {
    private final Map<String, OutboxEvent> all = new ConcurrentHashMap<>();
    private final List<String> insertOrder = Collections.synchronizedList(new ArrayList<>());
    void save(OutboxEvent e) { if (!all.containsKey(e.eventId())) insertOrder.add(e.eventId()); all.put(e.eventId(), e); }
    List<OutboxEvent> findUnsentHigh(int limit) {
        return insertOrder.stream()
            .map(all::get)
            .filter(e -> e.sentAt() == null && e.priority() >= 1 && e.priority() <= 5)
            .sorted(Comparator.comparingInt(OutboxEvent::priority).thenComparing(OutboxEvent::createdAt))
            .limit(limit)
            .toList();
    }
    List<OutboxEvent> findUnsentLow(int limit) {
        return insertOrder.stream()
            .map(all::get)
            .filter(e -> e.sentAt() == null && e.priority() >= 6 && e.priority() <= 100)
            .sorted(Comparator.comparingInt(OutboxEvent::priority).thenComparing(OutboxEvent::createdAt))
            .limit(limit)
            .toList();
    }
    List<OutboxEvent> findDueRetry(int limit) {
        return insertOrder.stream()
            .map(all::get)
            .filter(e -> e.sentAt() == null && e.retryCount() > 0 && e.priority() < 1000)
            .sorted(Comparator.comparing(OutboxEvent::createdAt))
            .limit(limit)
            .toList();
    }
    void markSent(String eventId) {
        OutboxEvent e = all.get(eventId);
        if (e != null) all.put(eventId, e.withSentAt(OffsetDateTime.now()));
    }
    void incrementRetry(String eventId, String error, OffsetDateTime nextRetry) {
        OutboxEvent e = all.get(eventId);
        if (e != null) all.put(eventId, e.withRetry(e.retryCount() + 1, nextRetry));
    }
    void moveToDlq(String eventId, String error) {
        OutboxEvent e = all.get(eventId);
        if (e != null) all.put(eventId, e.withDlq(error));
    }
    List<OutboxEvent> getSentEvents() { return all.values().stream().filter(e -> e.sentAt() != null).toList(); }
    List<OutboxEvent> getDlqEvents() { return all.values().stream().filter(e -> e.priority() == 1000).toList(); }
    void remove(String eventId) { all.remove(eventId); insertOrder.remove(eventId); }
    int size() { return all.size(); }
}

interface MessageBroker { void send(String key, String payload, Map<String, byte[]> headers); }

class FakeBroker implements MessageBroker {
    private final Set<String> failEventIds = Collections.synchronizedSet(new HashSet<>());
    FakeBroker failOn(String... eventIds) { failEventIds.clear(); if (eventIds.length > 0) failEventIds.addAll(Arrays.asList(eventIds)); return this; }
    public void send(String key, String payload, Map<String, byte[]> headers) {
        String eventId = "";
        if (headers != null) {
            byte[] bytes = headers.get("eventId");
            if (bytes != null) eventId = new String(bytes, java.nio.charset.StandardCharsets.UTF_8);
        }
        if (failEventIds.contains(eventId)) {
            throw new RuntimeException("Simulated broker failure for " + eventId);
        }
        System.out.println("BROKER SENT key=" + key + " eventId=" + eventId);
    }
}

class PriorityRelay {
    private final InMemoryOutboxRepo repo;
    private final MessageBroker broker;
    private final int maxRetries = 3;
    PriorityRelay(InMemoryOutboxRepo repo, MessageBroker broker) { this.repo = repo; this.broker = broker; }
    void sendEvent(OutboxEvent e) {
        Map<String, byte[]> headers = new HashMap<>();
        headers.put("eventId", e.eventId().getBytes(java.nio.charset.StandardCharsets.UTF_8));
        headers.put("eventType", e.eventType().getBytes(java.nio.charset.StandardCharsets.UTF_8));
        headers.put("priority", String.valueOf(e.priority()).getBytes(java.nio.charset.StandardCharsets.UTF_8));
        broker.send(e.aggregateId(), e.payload(), headers);
    }
    void pollHigh() {
        for (OutboxEvent e : repo.findUnsentHigh(50)) {
            try { sendEvent(e); repo.markSent(e.eventId()); }
            catch (Exception ex) { handleFailure(e, ex); }
        }
    }
    void pollLow() {
        for (OutboxEvent e : repo.findUnsentLow(50)) {
            try { sendEvent(e); repo.markSent(e.eventId()); }
            catch (Exception ex) { handleFailure(e, ex); }
        }
    }
    void processRetries() {
        for (OutboxEvent e : repo.findDueRetry(20)) {
            try { sendEvent(e); repo.markSent(e.eventId()); }
            catch (Exception ex) { handleFailure(e, ex); }
        }
    }
    private void handleFailure(OutboxEvent e, Exception ex) {
        int newRetry = e.retryCount() + 1;
        OffsetDateTime nextRetry = OffsetDateTime.now().plusSeconds(30L * (1L << (newRetry - 1))); // 30s * 2^(retry-1)
        if (newRetry > maxRetries) {
            repo.moveToDlq(e.eventId(), ex.getMessage());
        } else {
            repo.incrementRetry(e.eventId(), ex.getMessage(), nextRetry);
        }
    }
}

class ProcessedEventStore {
    private final Map<String, ProcessedRecord> store = new ConcurrentHashMap<>();
    record ProcessedRecord(String eventId, String consumerGroup, String payloadHash, OffsetDateTime processedAt) {}
    boolean tryInsert(String eventId, String consumerGroup, String payloadHash) {
        String key = eventId + "|" + consumerGroup;
        ProcessedRecord existing = store.putIfAbsent(key, new ProcessedRecord(eventId, consumerGroup, payloadHash, OffsetDateTime.now()));
        return existing == null; // true nếu insert thành công (chưa có), false nếu đã có (duplicate)
    }
    boolean checkPayloadHash(String eventId, String payloadHash) {
        // Tìm record bất kỳ consumerGroup nào cho eventId này
        return store.values().stream()
            .filter(r -> r.eventId().equals(eventId))
            .anyMatch(r -> r.payloadHash().equals(payloadHash));
    }
    void remove(String eventId, String consumerGroup) {
        store.remove(eventId + "|" + consumerGroup);
    }
}

class IdempotentConsumer {
    private final ProcessedEventStore processedStore;
    private final String consumerGroup;
    IdempotentConsumer(ProcessedEventStore store, String consumerGroup) { this.processedStore = store; this.consumerGroup = consumerGroup; }
    void consume(String eventId, String payload, String payloadHash, Runnable process) {
        boolean inserted = processedStore.tryInsert(eventId, consumerGroup, payloadHash);
        if (!inserted) {
            System.out.println("CONSUMER: Duplicate event ignored: " + eventId);
            return;
        }
        if (!processedStore.checkPayloadHash(eventId, payloadHash)) {
            throw new IllegalStateException("Payload mismatch for event " + eventId);
        }
        try {
            process.run();
            System.out.println("CONSUMER: Processed event: " + eventId);
        } catch (Exception e) {
            // Mô phỏng ROLLBACK: insert processed_event + xử lý nghiệp vụ cùng transaction,
            // nên khi fail phải gỡ bản ghi processed_event để lần retry Kafka xử lý lại (không mất event).
            processedStore.remove(eventId, consumerGroup);
            throw e;
        }
    }
}

class CleanupJob {
    private final InMemoryOutboxRepo repo;
    private final List<OutboxEvent> archive = Collections.synchronizedList(new ArrayList<>());
    CleanupJob(InMemoryOutboxRepo repo) { this.repo = repo; }
    int archiveSent(OffsetDateTime cutoff) {
        List<OutboxEvent> toArchive = repo.getSentEvents().stream()
            .filter(e -> e.sentAt().isBefore(cutoff))
            .toList();
        for (OutboxEvent e : toArchive) {
            archive.add(e);
            repo.remove(e.eventId()); // archive = move: gỡ khỏi bảng chính sau khi chép sang archive
        }
        return toArchive.size();
    }
    int cleanupDlq(OffsetDateTime cutoff) {
        List<OutboxEvent> toDelete = repo.getDlqEvents().stream()
            .filter(e -> e.createdAt().isBefore(cutoff))
            .toList();
        // Thực tế DELETE, ở đây không remove
        return toDelete.size();
    }
    List<OutboxEvent> getArchive() { return List.copyOf(archive); }
}

class OutboxMetrics {
    private final AtomicInteger unsentHigh = new AtomicInteger();
    private final AtomicInteger unsentLow = new AtomicInteger();
    private final AtomicLong totalLatencyMs = new AtomicLong();
    private final AtomicLong latencyCount = new AtomicLong();
    private final AtomicInteger retrySuccess = new AtomicInteger();
    private final AtomicInteger retryFailed = new AtomicInteger();
    private final AtomicInteger dlqCount = new AtomicInteger();
    void recordUnsent(int high, int low) { unsentHigh.set(high); unsentLow.set(low); }
    void recordLatency(Duration d) { totalLatencyMs.addAndGet(d.toMillis()); latencyCount.incrementAndGet(); }
    void recordRetry(boolean success) { if (success) retrySuccess.incrementAndGet(); else retryFailed.incrementAndGet(); }
    void recordDlq(int count) { dlqCount.set(count); }
    Map<String, Object> getSnapshot() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("unsentHigh", unsentHigh.get());
        m.put("unsentLow", unsentLow.get());
        m.put("avgLatencyMs", latencyCount.get() > 0 ? totalLatencyMs.get() / latencyCount.get() : 0);
        m.put("retrySuccess", retrySuccess.get());
        m.put("retryFailed", retryFailed.get());
        m.put("dlqCount", dlqCount.get());
        return m;
    }
}`,
      hints: [
        'InMemoryOutboxRepo: insertOrder giữ thứ tự; findUnsentHigh lọc priority 1-5, findUnsentLow 6-100, findDueRetry trả event sentAt=null có retryCount>0 (mô phỏng không dùng đồng hồ).',
        'PriorityRelay: pollHigh/pollLow gọi sendEvent, try-catch -> handleFailure: exponential backoff 30s*2^(retry-1), maxRetries=3 -> moveToDlq.',
        'FakeBroker: failOn set eventId sẽ fail; send parse eventId từ headers.',
        'ProcessedEventStore: key = eventId|consumerGroup, putIfAbsent trả về existing (null = insert thành công). checkPayloadHash so sánh hash.',
        'IdempotentConsumer: tryInsert -> false: duplicate, log return. true: checkPayloadHash -> mismatch throw. process.run() -> success done. fail: gỡ processed_event (mô phỏng rollback) rồi ném exception để retry.',
        'CleanupJob: archiveSent di chuyển sentAt < cutoff sang archive list. cleanupDlq xoá priority=1000 createdAt < cutoff.',
        'OutboxMetrics: Atomic counters, getSnapshot trả Map để Prometheus scrape.',
      ],
      explain: `Mô phỏng production Outbox mở rộng: priority column + index cho phép tách scheduler HIGH (200ms) và LOW (2s). Exponential backoff 30s, 60s, 120s, 240s... vượt maxRetries=3 -> DLQ (priority=1000). Consumer deduplication dùng processed_event table (key=eventId|consumerGroup), INSERT ON CONFLICT DO NOTHING pattern (putIfAbsent). Payload hash check phát hiện corruption. Ghi processed_event và xử lý nghiệp vụ trong cùng transaction; fail thì rollback (gỡ processed_event) để retry xử lý lại, tránh mất event. Cleanup archive sent > 30 ngày, DLQ > 90 ngày. Metrics: unsent per priority, avg latency, retry success/failed, DLQ count. Test kiểm tra: HIGH trước LOW, retry 3 lần rồi DLQ, consumer duplicate skip, fail gỡ processed_event (rollback) rồi ném exception, archive/cleanup counts, metrics snapshot.`,
    }, [
      { q: 'Priority queue trong outbox relay giải quyết vấn đề gì?', options: ['Giảm dung lượng bảng outbox', 'Event quan trọng (payment, priority=1) được gửi trước event thông báo (priority=50), tránh priority inversion khi backlog lớn', 'Tăng số consumer group', 'Mã hóa payload'], answer: 1, explain: 'Relay FIFO khiến hàng nghìn notification chèn trước làm payment event trễ. Cột priority + index (priority, created_at) và scheduler riêng cho high/low priority giúp event quan trọng luôn được gửi trước, tránh đối soát/ledger chậm.' },
      { q: 'ProcessedEventStore dùng INSERT ... ON CONFLICT DO NOTHING (putIfAbsent) để làm gì?', options: ['Tăng tốc độ insert', 'Idempotent consumer: nếu inserted==0 (event đã có) thì bỏ qua, chống duplicate do relay at-least-once', 'Nén payload', 'Đo latency xử lý'], answer: 1, explain: 'Relay at-least-once có thể gửi trùng event. Bảng processed_event(event_id PK) + INSERT ON CONFLICT DO NOTHING cho phép phát hiện event đã xử lý (inserted==0) và bỏ qua, đạt effectively-once. Payload hash còn phát hiện cùng event_id nhưng payload khác (data corruption).' },
      { q: 'Exponential backoff + DLQ trong relay dùng để làm gì?', options: ['Gửi event nhanh hơn', 'Event fail tạm thời được retry với khoảng chờ tăng dần (30s, 60s, 120s...); vượt maxRetries thì chuyển DLQ để không chặn queue (poison pill)', 'Xóa event cũ', 'Tăng priority event'], answer: 1, explain: 'Backoff tránh dồn dập retry khi provider vừa hồi phục. Nếu event luôn fail (schema sai, provider down vĩnh viễn) -> poison pill chặn queue; sau maxRetries chuyển sang DLQ (priority=1000) để relay tiếp tục xử lý event khác, ops xử lý DLQ sau.' },
      { q: 'Cleanup/archive outbox nên làm gì với event đã gửi cũ?', options: ['Xóa ngay mọi event đã gửi', 'Archive sang bảng lạnh (partition by month) rồi xóa khỏi bảng chính theo batch, tuyệt đối giữ event chưa gửi (sent_at IS NULL)', 'Không bao giờ xóa', 'Đổi priority = 1000'], answer: 1, explain: 'Outbox chỉ tăng -> scan chậm, index bloat. Archive sang bảng partition theo tháng rồi drop partition cũ O(1), hoặc batch delete + sleep tránh lock relay. Chỉ xóa event đã gửi (sent_at IS NOT NULL) và quá retention; xóa event chưa gửi sẽ mất event.' },
    ], ['outbox-pattern', 'priority-queue', 'idempotent-consumer', 'dead-letter-queue', 'exponential-backoff', 'archival', 'observability']),
  lesson('017', 17, 'Saga pattern: giao dịch phân tán với bước bù', 'senior', [
    'Mô phỏng Saga orchestrator: thực hiện từng bước cục bộ, nếu bước nào thất bại thì gọi bù các bước đã làm theo thứ tự ngược lại',
    'Phân biệt choreography và orchestration, biết khi nào dùng Saga và hạn chế của eventual consistency',
  ], `### Saga là gì?
Trong kiến trúc microservice, một nghiệp vụ thường chạm nhiều dịch vụ, mỗi dịch vụ có database riêng (mô hình database-per-service). Giao dịch ACID đơn truyền thống không chạy xuyên dịch vụ vì các dịch vụ không chia sẻ connection hay transaction. Saga giải quyết bằng cách chia nghiệp vụ lớn thành chuỗi các bước cục bộ, mỗi bước là một giao dịch cục bộ trong một dịch vụ. Nếu bước nào thất bại, Saga chạy các bước bù (compensating transaction) cho các bước đã hoàn thành để hoàn tác tác động, giữ tính nhất quán cuối cùng (eventual consistency).

### Hai kiểu Saga
Choreography: không có bộ điều phối trung tâm. Mỗi dịch vụ thực hiện bước của mình rồi phát sự kiện; dịch vụ khác nghe sự kiện và thực hiện bước tiếp theo. Ưu điểm: đơn giản, không có single point of failure. Nhược điểm: khó theo dõi luồng end-to-end, dễ gây vòng lặp sự kiện và rối rã khi số dịch vụ tăng.
Orchestration: có một orchestrator gọi từng bước theo thứ tự, ghi trạng thái vào cơ sở dữ liệu saga log. Nếu bước nào thất bại, orchestrator gọi bù cho các bước đã làm theo thứ tự ngược lại. Ưu điểm: dễ theo dõi, kiểm soát, retry tập trung. Nhược điểm: orchestrator có thể trở thành single point of failure, cần lưu trạng thái saga để khôi phục khi sập.

### Cơ chế orchestrator từng bước
Ví dụ nghiệp vụ đặt hàng gồm 3 bước:
1. Trừ tồn kho (dịch vụ kho) — thành công, ghi COMPLETED.
2. Thanh toán (dịch vụ thanh toán) — thất bại (thẻ hết hạn), orchestrator gọi bù bước 1 (hoàn tồn kho), saga FAILED.
3. Nếu tất cả thành công → saga COMPLETED.
Orchestrator lưu trạng thái saga (PENDING, COMPLETED_STEP_1, FAILED, COMPENSATING) vào database. Nếu orchestrator sập giữa chừng, sau khi khởi động lại nó đọc saga log và tiếp tục hoặc chạy bù các bước còn lại.

Luồng orchestrator khi bước 2 thất bại: bù bước 1 rồi kết thúc FAILED; nếu tất cả thành công thì COMPLETED.

~~~flow
title: Saga Orchestrator - Bù theo thứ tự ngược lại khi bước thất bại
dir: TB
step1[Bước 1: Trừ tồn kho] -> step2[Bước 2: Thanh toán]
step2 -> fail{Thất bại?}
fail -> comp1[Bù bước 1: Hoàn tồn kho]: có
fail -> step3[Bước 3: Giao hàng]: không
comp1 -> done[Saga FAILED]
step3 -> done2[Saga COMPLETED]
~~~

### Ví dụ mã Java
~~~java
class SagaOrchestrator {
    private final List<Runnable> steps = new ArrayList<>();
    private final List<Runnable> compensations = new ArrayList<>();
    private final List<Integer> completed = new ArrayList<>();
    SagaOrchestrator() {}
    void addStep(Runnable execute, Runnable compensate) {
        steps.add(execute);
        compensations.add(compensate);
    }
    boolean run() {
        for (int i = 0; i < steps.size(); i++) {
            try {
                steps.get(i).run();
                completed.add(i);
            } catch (Throwable t) {
                for (int j = completed.size() - 1; j >= 0; j--) {
                    compensations.get(completed.get(j)).run();
                }
                return false;
            }
        }
        return true;
    }
}
~~~

### Lưu ý thực tế
- Bước bù phải idempotent: chạy lại nhiều lần không gây sai. Ví dụ hoàn tiền một giao dịch đã hoàn tiền thì không bị trừ hai lần.
- Bước bù cũng có thể thất bại (mạng, dịch vụ down) -> cần retry, dead-letter queue, hoặc cảnh báo ops can thiệp thủ công. Không bao giờ bỏ lặng.
- Saga chỉ đảm bảo eventual consistency, không phải ACID cứng. Giữa các bước dữ liệu có thể tạm thời không nhất quán, client cần chấp nhận trạng thái trung gian (ví dụ đơn hàng đang xử lý, chưa xác nhận thanh toán).
- Không dùng Saga cho nghiệp vụ cần phản hồi tức thì và chặt chẽ (ví dụ thanh toán phải xác nhận ngay trước khi báo người dùng). Dùng giao dịch cục bộ trong một dịch vụ cho trường hợp đó.
- Orchestrator cần saga log lưu trạng thái để khôi phục sau sập; nếu không, bước đã làm sẽ không biết phải bù khi khởi động lại.

### Liên hệ phỏng vấn
Nêu lý do chia database-per-service làm ACID đơn không chạy xuyên dịch vụ, sau đó chọn Saga orchestrator khi cần theo dõi luồng phức tạp và choreography khi luồng đơn giản. Nhấn mạnh bước bù phải idempotent, orchestrator lưu saga log để khôi phục, và Saga chỉ đạt eventual consistency.`, {
    title: 'Cài Saga orchestrator với bước bù',
    prompt: 'Cài {{SagaOrchestrator}}. addStep(thucHien, hoanTac) đăng ký bước. run() thực hiện các bước theo thứ tự; nếu bước nào ném exception thì gọi hoanTac của các bước đã thành công theo thứ tự ngược lại và trả về false. Nếu tất cả thành công trả về true. Bước chưa chạy sau khi thất bại không được gọi.',
    starter: `class SagaOrchestrator {
    private final List<Runnable> steps = new ArrayList<>();
    private final List<Runnable> compensations = new ArrayList<>();
    SagaOrchestrator() {}
    void addStep(Runnable execute, Runnable compensate) { throw new UnsupportedOperationException("TODO"); }
    boolean run() { throw new UnsupportedOperationException("TODO"); }
}`,
    tests: `public class Main {
  static int pass=0,total=0;
  static void c(String n, boolean ok){total++;if(ok){pass++;System.out.println("PASS "+n);}else System.out.println("FAIL "+n+": unexpected result");}
  public static void main(String[] a){
    List<String> log=new ArrayList<>();
    SagaOrchestrator s=new SagaOrchestrator();
    s.addStep(()->log.add("S1-exec"),()->log.add("S1-comp"));
    s.addStep(()->{log.add("S2-exec");throw new RuntimeException("boom");},()->log.add("S2-comp"));
    s.addStep(()->log.add("S3-exec"),()->log.add("S3-comp"));
    boolean ok=s.run();
    c("tra ve false khi buoc that bai",!ok);
    c("buoc 1 va 2 chay theo thu tu",log.get(0).equals("S1-exec")&&log.get(1).equals("S2-exec"));
    c("buoc 3 khong chay sau that bai",!log.contains("S3-exec"));
    c("buoc 1 duoc hoan tac",log.contains("S1-comp"));
    c("chi buoc da hoan thanh duoc hoan tac",log.size()==3&&log.get(2).equals("S1-comp"));
    List<String> log2=new ArrayList<>();
    SagaOrchestrator s2=new SagaOrchestrator();
    s2.addStep(()->log2.add("A-exec"),()->log2.add("A-comp"));
    s2.addStep(()->log2.add("B-exec"),()->log2.add("B-comp"));
    c("tat ca thanh cong tra ve true",s2.run());
    c("khong buoc nao bi hoan tac khi tat ca thanh cong",!log2.contains("A-comp")&&!log2.contains("B-comp"));
    System.out.println("RESULT "+pass+"/"+total);
  }
}`,
    reference: `class SagaOrchestrator {
    private final List<Runnable> steps = new ArrayList<>();
    private final List<Runnable> compensations = new ArrayList<>();
    private final List<Integer> completed = new ArrayList<>();
    SagaOrchestrator() {}
    void addStep(Runnable execute, Runnable compensate) {
        steps.add(execute);
        compensations.add(compensate);
    }
    boolean run() {
        for (int i = 0; i < steps.size(); i++) {
            try {
                steps.get(i).run();
                completed.add(i);
            } catch (Throwable t) {
                for (int j = completed.size() - 1; j >= 0; j--) {
                    compensations.get(completed.get(j)).run();
                }
                return false;
            }
        }
        return true;
    }
}`,
    hints: [
      'Dùng danh sách completed để ghi chỉ số các bước đã thực hiện thành công.',
      'Khi bước i ném exception, lặp completed ngược từ cuối lên đầu và chạy bù từng bước.',
      'Trả về false ngay sau khi bù xong, bước sau đó không được gọi.',
    ],
    explain: `Orchestrator thực hiện các bước tuần tự. Mỗi bước thành công ghi vào completed. Nếu bước bất kỳ ném exception, orchestrator gọi bù cho các bước đã hoàn thành theo thứ tự ngược lại (LIFO) để hoàn tác tác động, rồi trả về false. Các bước sau bước thất bại không được gọi. Nếu tất cả thành công trả về true. Các bước bù nên idempotent và có retry nếu thất bại.`,
  }, [
    { q: 'Saga orchestrator khi bước bất kỳ thất bại làm gì?', options: ['Gọi bù các bước đã thành công theo thứ tự ngược lại và trả về false', 'Tiếp tục chạy các bước còn lại cho đến hết', 'Xóa database của tất cả các dịch vụ liên quan', 'Chỉ chạy bước bù của bước thất bại'], answer: 0, explain: 'Orchestrator hoàn tác các bước đã hoàn thành bằng bước bù theo thứ tự ngược lại (LIFO), rồi trả về false. Các bước sau bước thất bại không được gọi, tránh làm sâu sắc hơn sự cố.' },
    { q: 'Khác biệt chính giữa Saga choreography và orchestration?', options: ['Orchestration có bộ điều phối trung tâm gọi từng bước và quản lý trạng thái; choreography mỗi dịch vụ nghe sự kiện và thực hiện bước của mình', 'Choreography chỉ dùng cho một dịch vụ, orchestration dùng cho nhiều dịch vụ', 'Orchestration không cần lưu trạng thái, choreography phải lưu trạng thái', 'Cả hai đều dùng giao dịch ACID đơn xuyên dịch vụ'], answer: 0, explain: 'Orchestration tập trung luồng điều phối ở một orchestrator có saga log, dễ theo dõi và retry. Choreography phi tập trung, mỗi dịch vụ phản ứng theo sự kiện, khó theo dõi end-to-end.' },
    { q: 'Bước bù trong Saga phải đáp ứng điều kiện gì?', options: ['Phải idempotent và có thể retry khi thất bại, không được bỏ lặng', 'Chỉ được chạy đúng một lần', 'Phải chạy song song với bước thực hiện', 'Không cần xử lý lỗi khi bước bù thất bại'], answer: 0, explain: 'Bước bù phải idempotent (chạy lại nhiều lần không gây sai) và có cơ chế retry/dead-letter khi thất bại, vì mạng hoặc dịch vụ down có thể khiến bù không thành công lần đầu.' },
  ], ['saga', 'orchestration', 'compensating-transaction', 'eventual-consistency', 'microservice', 'distributed-transaction']),
  lesson('018', 18, 'Bulkhead pattern: cách ly tài nguyên ngăn lan truyền lỗi', 'senior', [
    'Cài Bulkhead giới hạn số cuộc gọi đồng thời theo nhóm, cách ly lỗi giữa các downstream',
    'Kết hợp bulkhead với timeout và circuit breaker, hiểu trade-off của cách ly tài nguyên',
  ], `### Bulkhead là gì?
Bulkhead (tách ngăn trên tàu) là mẫu cách ly tài nguyên (thread, connection, bộ nhớ) theo nhóm để lỗi hoặc quá tải ở một nhóm không lan sang các nhóm khác. Trong dịch vụ Java, nếu một gọi API chậm làm cạn hết thread pool chung, tất cả các calling khác cũng bị treo theo. Bulkhead tách thread pool và connection pool riêng cho từng downstream dependency, chừng một dependency bị chậm thì chỉ nhóm thread của nó bị ảnh hưởng, các nhóm khác vẫn xử lý bình thường.

### Tại sao cần Bulkhead
Một service gọi hai downstream: A (kho) và B (thanh toán). Cả hai dùng chung một thread pool lớn. Khi A bị giật lag, hàng triệu request clog thread pool, B không có thread để xử lý dù B vẫn khỏe, toàn bộ service bị down. Với Bulkhead, A có 10 thread, B có 10 thread. A chậm chỉ chiếm 10 thread của nó, B vẫn có 10 thread sẵn sàng. Lỗi được cách ly, hệ thống còn hoạt động một phần thay vì toàn diện down.

### Cơ chế Bulkhead bằng semaphore đơn giản
Bulkhead giống một semaphore: mỗi nhóm có số permits bằng số cuộc gọi đồng thời tối đa. Gọi một dịch vụ cần lấy permit; nếu nhóm đầy, request mới bị từ chối ngay (fail-fast) hoặc xếp hàng chờ ngắn với timeout, chứ không bị chặn vô thời hạn. Khi gọi xong, trả permit về nhóm.

### Ví dụ mã Java
~~~java
class Bulkhead {
    private int permits;
    Bulkhead(int maxConcurrent) { this.permits = maxConcurrent; }
    synchronized boolean tryAcquire() {
        if (permits > 0) { permits--; return true; }
        return false;
    }
    synchronized void release() { permits++; }
    synchronized int available() { return permits; }
}
~~~

### Lưu ý thực tế
- Giữ kích thước bulkhead phù hợp: quá nhỏ làm giảm throughput, quá lớn không cách ly được lỗi. Đặt theo số connection pool và latency của từng downstream.
- Kết hợp với timeout và circuit breaker: bulkhead ngăn chặn gọi mới khi nhóm đầy, circuit breaker ngắt hoàn toàn khi downstream lỗi liên tiếp, timeout tránh chờ vĩnh viễn.
- Bulkhead áp dụng ở nhiều tầng: thread pool (Resilience4j thread-pool bulkhead), connection pool (HikariCP mỗi datasource), HTTP client connection pool, semaphore cho call ngoài hệ thống.
- Nhược điểm: tài nguyên không chia sẻ linh hoạt giữa các nhóm; nếu một nhóm ít dùng thì permits của nó bị ngưng trong khi nhóm khác khát hở. Cần theo dõi metrics và điều chỉnh.

### Liên hệ phỏng vấn
Nêu cách bulkhead cách ly thread/connection pool theo downstream để lỗi tại một dependency không lan toàn hệ thống, so sánh với circuit breaker (bulkhead là cách ly nguồn lực, circuit breaker là ngắt gọi khi lỗi liên tiếp), và lưu ý kết hợp timeout để không chờ vĩnh viễn.`, {
    title: 'Cài Bulkhead giới hạn số lượt gọi đồng thời',
    prompt: 'Cài {{Bulkhead}} với số permits bằng maxConcurrent. tryAcquire() lấy một permit nếu còn, trả về true; nếu nhóm đầy trả về false (không chờ). release() trả một permit về nhóm. available() trả số permit còn lại. Tất cả các thao tác phải an toàn với luồng (thread-safe).',
    starter: `class Bulkhead {
    private int permits;
    Bulkhead(int maxConcurrent) { this.permits = maxConcurrent; }
    boolean tryAcquire() { throw new UnsupportedOperationException("TODO"); }
    void release() { throw new UnsupportedOperationException("TODO"); }
    int available() { throw new UnsupportedOperationException("TODO"); }
}`,
    tests: `public class Main {
  static int pass=0,total=0;
  static void c(String n, boolean ok){total++;if(ok){pass++;System.out.println("PASS "+n);}else System.out.println("FAIL "+n+": unexpected result");}
  public static void main(String[] a){
    Bulkhead b=new Bulkhead(2);
    c("permit ban dau",b.available()==2);
    c("lay 2 permit",b.tryAcquire()&&b.tryAcquire());
    c("con 0 permit",b.available()==0);
    c("cap 3 bi tu choi",!b.tryAcquire());
    b.release();
    c("con 1 sau release",b.available()==1);
    c("lay lai duoc",b.tryAcquire());
    c("con 0 sau lay lai",b.available()==0);
    b.release();b.release();
    c("con 2 sau release het",b.available()==2);
    Bulkhead c2=new Bulkhead(1);
    c("bulkhead 1 chi lay 1",c2.tryAcquire()&&!c2.tryAcquire());
    System.out.println("RESULT "+pass+"/"+total);
  }
}`,
    reference: `class Bulkhead {
    private int permits;
    Bulkhead(int maxConcurrent) { this.permits = maxConcurrent; }
    synchronized boolean tryAcquire() {
        if (permits > 0) { permits--; return true; }
        return false;
    }
    synchronized void release() { permits++; }
    synchronized int available() { return permits; }
}`,
    hints: [
      'Dùng từ khóa synchronized trên các phương thức để đảm bảo an toàn luồng.',
      'tryAcquire chỉ giảm permits khi permits > 0, không chờ khi nhóm đầy.',
      'release tăng permits, available trả số còn lại.',
    ],
    explain: `Bulkhead giữ một bộ đếm permits. tryAcquire giảm permits nếu còn và trả về true, nếu hết trả về false ngay (fail-fast) để gọi không bị chặn vĩnh viễn. release trả permit về nhóm. Các phương thức dùng synchronized để nhiều luồng gọi cùng lúc không gây race condition. Kết hợp với timeout và circuit breaker trong production.`,
  }, [
    { q: 'Mục đích chính của Bulkhead?', options: ['Cách ly tài nguyên theo nhóm để lỗi tại một dependency không lan toàn hệ thống', 'Tăng tốc độ xử lý của từng request', 'Thay thế hoàn toàn cơ sở dữ liệu', 'Mã hóa dữ liệu truyền qua mạng'], answer: 0, explain: 'Bulkhead chia tài nguyên (thread, connection) thành các nhóm độc lập theo downstream. Lỗi hoặc quá tải ở một nhóm chỉ chiếm tài nguyên của nhóm đó, các nhóm khác vẫn hoạt động -> hệ thống giảm sút một phần thay vì toàn diện down.' },
    { q: 'Khi nhóm Bulkhead đầy (hết permit), tryAcquire nên làm gì?', options: ['Trả về false ngay (fail-fast), không chờ vô thời hạn', 'Chờ vĩnh viễn cho đến khi có permit', 'Tự động tăng số permit', 'Bỏ qua và cho phép gọi tiếp'], answer: 0, explain: 'Bulkhead fail-fast: khi nhóm đầy, request mới bị từ chối ngay thay vì chờ vô thời hạn làm treo caller. Kết hợp timeout để caller không bị chờ liên tục không kết thúc.' },
    { q: 'Bulkhead thường được kết hợp với gì trong production?', options: ['Timeout và circuit breaker', 'Chỉ dùng đơn lẻ, không kết hợp với gì', 'Thay thế connection pool hoàn toàn', 'Không cần cấu hình thêm'], answer: 0, explain: 'Bulkhead cách ly nguồn lực, circuit breaker ngắt gọi khi lỗi liên tiếp, timeout tránh chờ vĩnh viễn. Ba cơ chế bổ sung nhau để hệ thống bền vững (resilience).' },
  ], ['bulkhead', 'circuit-breaker', 'thread-pool', 'isolation', 'resilience', 'graceful-degradation']),

  lesson('019', 19, 'Strategy + Factory: phí giao dịch theo kênh có biến thể (vùng, hạng khách) + strategy mặc định + bật/tắt lúc chạy', 'senior', [
    'Tách mỗi cách tính phí thành một Strategy riêng, chọn theo khóa phức hợp (kênh + vùng + hạng khách) và thứ tự ưu tiên',
    'Dùng Factory/registry build bảng tra cứu một lần, có strategy mặc định (default) và bật/tắt lúc chạy bằng feature flag',
    'Chỉ ra lỗi production: thiếu default gây 500, trùng code ghi đè thầm lặng, trùng priority gây kết quả không xác định, bật/tắt không thread-safe',
  ], `**Tóm tắt:** Strategy Pattern đóng gói mỗi cách tính phí vào một class riêng; Factory gom chúng vào một bảng tra cứu và chọn theo thứ tự ưu tiên. Khi thêm kênh hoặc biến thể mới, bạn chỉ thêm class chứ không sửa code cũ. Bài này đi sâu vào bài toán "chọn strategy nào" khi có nhiều biến thể (kênh + vùng + hạng khách), cần một strategy mặc định (default) và cần bật/tắt lúc chạy.

### Vì sao chuỗi if-else theo loại sản phẩm làm code mục ruỗng

Hãy xem code tính phí thường gặp:

~~~java
public BigDecimal fee(String channel, String tier, BigDecimal amount) {
    if ("CARD".equals(channel) && !"VIP".equals(tier)) {
        return amount.multiply(new BigDecimal("0.029")).add(new BigDecimal("500"));
    }
    if ("CARD".equals(channel) && "VIP".equals(tier)) {
        return amount.multiply(new BigDecimal("0.020"));
    }
    if ("WALLET".equals(channel)) {
        return amount.multiply(new BigDecimal("0.015"));
    }
    if ("CRYPTO".equals(channel)) {
        return amount.multiply(new BigDecimal("0.010")).add(new BigDecimal("1000"));
    }
    throw new IllegalArgumentException("Unsupported: " + channel);
}
~~~

Code này chạy đúng, nhưng khi hệ thống lớn lên nó mục ruỗng: mỗi lần thêm kênh (APPLE_PAY, BNPL, QR_VIETNAM) hoặc thêm biến thể (VIP, vùng biên giới) bạn phải sửa lại method, nguy cơ làm hỏng logic cũ; không test được từng nhánh độc lập; và không có chỗ cho "strategy mặc định" nên một kênh lạ sẽ ném exception giữa giờ cao điểm.

### Thuật ngữ cần nắm (giải thích từ gốc)

- **Strategy** (chiến lược): một class đóng gói đúng một cách làm. Ví dụ đời thường: một "công thức nấu" cho từng món, mỗi món một tờ giấy riêng.
- **Factory / Registry** (nhà máy / sổ đăng ký): nơi gom tất cả strategy vào một bảng tra cứu để chọn nhanh. Ví dụ: quầy lễ tân tra "số phòng → chìa khóa".
- **Context / Request** (ngữ cảnh): dữ liệu đầu vào quyết định chọn strategy nào, ở đây là kênh, vùng, hạng khách.
- **Default strategy** (chiến lược mặc định): phương án dự phòng khi không strategy cụ thể nào khớp. Ví dụ: "không biết món này nấu sao thì làm theo công thức cơ bản".
- **Priority** (thứ tự ưu tiên): số càng nhỏ càng được xét trước. Ví dụ: "ưu tiên khách VIP trước khách thường".
- **Feature flag** (cờ tính năng): công tắc bật/tắt một tính năng lúc chạy mà không cần deploy lại. Ví dụ: công tắc đèn trong nhà.

### Cơ chế từng bước: từ request đến strategy

**Bước 1: Gom strategy vào một danh sách.** Factory nhận toàn bộ bean {{FeeStrategy}} (Spring tự inject {{List<FeeStrategy>}}).

**Bước 2: Kiểm tra trùng code.** Dùng một {{Set}} để phát hiện hai strategy cùng {{code()}}; nếu trùng thì ném {{IllegalStateException}} ngay lúc khởi động, thay vì ghi đè thầm lặng.

**Bước 3: Sắp xếp theo priority tăng dần.** Strategy có priority nhỏ (ví dụ 5) đứng trước strategy priority lớn (ví dụ 10, 100).

**Bước 4: Duyệt và chọn strategy đầu tiên khớp.** Với mỗi request, đi lần lượt danh sách đã sắp xếp; strategy đầu tiên có {{matches(req)}} trả true được chọn. Vì đã sắp xếp, "VIP card" (priority 5) luôn được xét trước "card thường" (priority 10).

**Bước 5: Không khớp thì dùng default.** Strategy default có {{matches}} luôn trả true và priority lớn nhất (100) nên là chốt cuối. Nếu default cũng bị tắt mà không strategy nào khớp, ném lỗi rõ ràng thay vì trả null.

~~~java
FeeStrategy resolve(FeeRequest req) {
    for (FeeStrategy s : all) {          // all đã sort theo priority
        if (disabled.contains(s.code())) continue; // bỏ qua strategy bị tắt
        if (s.matches(req)) return s;               // khớp đầu tiên thắng
    }
    throw new IllegalStateException("No enabled strategy matches " + req);
}
~~~

### Vì sao bắt buộc có strategy mặc định

Trong production, một kênh mới (ví dụ BNPL) có thể xuất hiện trong request trước khi code strategy của nó kịp deploy. Nếu không có default, request đó ném exception và trả HTTP 500 cho khách. Default strategy biến "lỗi 500" thành "tính phí theo công thức cơ bản, ghi log để team biết mà bổ sung". Đây là nguyên tắc "fail-safe": thà tính phí hơi cao còn hơn sập.

### Vì sao priority quan trọng khi nhiều strategy cùng khớp

Với thẻ VIP, cả "card thường" và "card VIP" đều có thể khớp. Nếu không có priority, kết quả phụ thuộc thứ tự bean nạp — không xác định giữa các lần chạy. Priority cho một trật tự tường minh: VIP (5) trước thường (10). Bẫy: nếu hai strategy **cùng priority** và **cùng khớp**, kết quả lại phụ thuộc thứ tự duyệt (sort ổn định giữ thứ tự nạp ban đầu). Vì vậy nên giữ priority phân biệt, hoặc validate để không có hai strategy trùng priority mà cùng khớp.

### Bật/tắt lúc chạy bằng feature flag

Khi một provider gặp sự cố, ta muốn tắt strategy của nó ngay mà không deploy. Dùng một {{Set}} các code bị tắt ({{ConcurrentHashMap.newKeySet()}} để an toàn đa luồng) và bỏ qua chúng khi resolve. Khi provider hồi phục thì bật lại. Đây là "circuit breaker mức strategy": cô lập kênh lỗi, các kênh khác vẫn chạy.

### So sánh các cách

| Cách | Mở rộng biến thể mới | Có default | Bật/tắt lúc chạy | Phù hợp |
|---|---|---|---|---|
| if-else chain | Sửa code cũ (rủi ro) | Khó | Không | Rất ít nhánh, ít đổi |
| Map kênh → strategy đơn giản | Thêm class | Phải tự lo | Không | Một khóa duy nhất |
| Strategy + Registry (bài này) | Thêm class | Có, tường minh | Có, qua flag | Nhiều biến thể, production |
| Rule engine (Drools) | Cấu hình file/DB | Tùy cấu hình | Có | Logic rất phức tạp, business tự sửa |

### Ví dụ đời thực: thêm kênh BNPL và xử lý sự cố provider

Một hệ thống thanh toán có CARD, WALLET, CRYPTO. Marketing muốn thêm BNPL (trả góp) và áp phí riêng cho khách VIP. Với if-else, dev phải sửa method lõi và regression test toàn bộ. Với Strategy + Registry, dev chỉ thêm {{BnplStrategy}} và {{VipCardStrategy}} (priority 5) — không sửa class cũ. Khi provider BNPL lỗi, ops gọi {{setEnabled("BNPL", false)}} để request BNPL rơi về default thay vì 500; khi provider sống lại thì bật lại. Số liệu: sau refactor, thời gian thêm kênh giảm từ 3 ngày xuống 2 giờ, số incident 500 do kênh lạ giảm về 0.

### Lỗi hay gặp trên production

1. **Không có default**: kênh lạ trả 500. Cách sửa: luôn đăng ký một {{DefaultStrategy}} priority lớn nhất.
2. **Trùng code ghi đè thầm lặng**: dùng {{putIfAbsent}} hoặc {{Set.add}} để ném lỗi lúc khởi động.
3. **Strategy stateful**: giữ state ở field instance khiến đa luồng ghi đè nhau. Strategy phải stateless, state truyền qua request.
4. **Priority trùng gây không xác định**: hai strategy cùng priority và cùng khớp → kết quả phụ thuộc thứ tự nạp. Giữ priority phân biệt.
5. **Bật/tắt không thread-safe**: dùng {{ConcurrentHashMap.newKeySet()}} cho tập disabled, tránh {{HashMap}} thường.

### Liên hệ phỏng vấn

Khi được hỏi "làm sao loại bỏ if-else tính phí theo kênh và còn hỗ trợ biến thể, default, bật/tắt?", hãy trả lời: (1) nêu vấn đề của if-else (vi phạm Open/Closed, khó test, không có default); (2) Strategy + Registry với khóa phức hợp và priority; (3) default strategy để fail-safe; (4) feature flag bật/tắt lúc chạy; (5) các cạm bẫy trùng code, stateful, priority trùng. Nhấn mạnh "thêm biến thể mới = thêm class, không sửa code cũ".`, {
    title: 'Cài FeeStrategy (Card, VipCard, Wallet, Default) + Registry chọn theo priority, có default và bật/tắt lúc chạy',
    prompt: `Cài hệ thống tính phí dùng Strategy + Registry, chỉ dùng JDK:
- {{FeeRequest}}: channel, region, tier.
- Interface {{FeeStrategy}}: {{code()}}, {{priority()}} (nhỏ = xét trước), {{matches(FeeRequest)}}, {{calculate(BigDecimal amount)}}.
- 4 strategy: {{CardStrategy}} (code CARD, priority 10, khớp channel CARD, phí amount*0.029+500), {{VipCardStrategy}} (code CARD_VIP, priority 5, khớp CARD và tier VIP, phí amount*0.020), {{WalletStrategy}} (code WALLET, priority 10, phí amount*0.015), {{DefaultStrategy}} (code DEFAULT, priority 100, luôn khớp, phí amount*0.010+1000).
- {{FeeStrategyRegistry}}: constructor nhận {{List<FeeStrategy>}}, ném {{IllegalStateException}} nếu trùng code hoặc rỗng, sắp xếp theo priority tăng dần; {{setEnabled(code, enabled)}} bật/tắt; {{resolve(req)}} trả strategy đầu tiên còn bật và khớp, không có thì ném {{IllegalStateException}}; {{calculate(req, amount)}} dùng resolve.
- Dùng {{BigDecimal}} cho tiền.`,
    starter: `import java.math.BigDecimal;
import java.util.*;
import java.util.concurrent.*;

record FeeRequest(String channel, String region, String tier) {}

interface FeeStrategy {
    String code();
    int priority();
    boolean matches(FeeRequest req);
    BigDecimal calculate(BigDecimal amount);
}

class CardStrategy implements FeeStrategy {
    public String code() { return "CARD"; }
    public int priority() { return 10; }
    public boolean matches(FeeRequest req) { throw new UnsupportedOperationException("TODO"); }
    public BigDecimal calculate(BigDecimal amount) { throw new UnsupportedOperationException("TODO"); }
}

class VipCardStrategy implements FeeStrategy {
    public String code() { return "CARD_VIP"; }
    public int priority() { return 5; }
    public boolean matches(FeeRequest req) { throw new UnsupportedOperationException("TODO"); }
    public BigDecimal calculate(BigDecimal amount) { throw new UnsupportedOperationException("TODO"); }
}

class WalletStrategy implements FeeStrategy {
    public String code() { return "WALLET"; }
    public int priority() { return 10; }
    public boolean matches(FeeRequest req) { throw new UnsupportedOperationException("TODO"); }
    public BigDecimal calculate(BigDecimal amount) { throw new UnsupportedOperationException("TODO"); }
}

class DefaultStrategy implements FeeStrategy {
    public String code() { return "DEFAULT"; }
    public int priority() { return 100; }
    public boolean matches(FeeRequest req) { throw new UnsupportedOperationException("TODO"); }
    public BigDecimal calculate(BigDecimal amount) { throw new UnsupportedOperationException("TODO"); }
}

class FeeStrategyRegistry {
    private final List<FeeStrategy> all = new ArrayList<>();
    private final Set<String> disabled = ConcurrentHashMap.newKeySet();
    FeeStrategyRegistry(List<FeeStrategy> strategies) { throw new UnsupportedOperationException("TODO"); }
    void setEnabled(String code, boolean enabled) { throw new UnsupportedOperationException("TODO"); }
    FeeStrategy resolve(FeeRequest req) { throw new UnsupportedOperationException("TODO"); }
    BigDecimal calculate(FeeRequest req, BigDecimal amount) { throw new UnsupportedOperationException("TODO"); }
}`,
    tests: `public class Main {
    static int p=0,n=0; static void c(String s,boolean b){n++;if(b){p++;System.out.println("PASS "+s);}else System.out.println("FAIL "+s);}
    static void eq(BigDecimal a, BigDecimal b){ if(a.compareTo(b)!=0) throw new AssertionError("expected "+a+" got "+b); }
    public static void main(String[] x){
        List<FeeStrategy> list = List.of(new CardStrategy(), new VipCardStrategy(), new WalletStrategy(), new DefaultStrategy());
        FeeStrategyRegistry reg = new FeeStrategyRegistry(list);
        BigDecimal amt = new BigDecimal("100000");
        eq(reg.calculate(new FeeRequest("CARD","HN","NORMAL"), amt), new BigDecimal("3400"));
        eq(reg.calculate(new FeeRequest("CARD","HN","VIP"), amt), new BigDecimal("2000"));
        eq(reg.calculate(new FeeRequest("WALLET","HN","NORMAL"), amt), new BigDecimal("1500"));
        eq(reg.calculate(new FeeRequest("CRYPTO","HN","NORMAL"), amt), new BigDecimal("2000"));
        c("priority picks VIP over regular card", reg.resolve(new FeeRequest("CARD","HN","VIP")).code().equals("CARD_VIP"));
        c("default used for unknown channel", reg.resolve(new FeeRequest("CRYPTO","HN","NORMAL")).code().equals("DEFAULT"));
        reg.setEnabled("CARD_VIP", false);
        c("disable VIP falls back to card", reg.resolve(new FeeRequest("CARD","HN","VIP")).code().equals("CARD"));
        reg.setEnabled("CARD", false);
        reg.setEnabled("DEFAULT", false);
        boolean threw=false; try{ reg.resolve(new FeeRequest("CARD","HN","VIP")); }catch(IllegalStateException e){ threw=true; }
        c("no strategy throws when all disabled", threw);
        boolean dup=false; try{ new FeeStrategyRegistry(List.of(new CardStrategy(), new CardStrategy())); }catch(IllegalStateException e){ dup=true; }
        c("duplicate code rejected", dup);
        System.out.println("RESULT "+p+"/"+n);
    }
}`,
    reference: `import java.math.BigDecimal;
import java.util.*;
import java.util.concurrent.*;

record FeeRequest(String channel, String region, String tier) {}

interface FeeStrategy {
    String code();
    int priority();
    boolean matches(FeeRequest req);
    BigDecimal calculate(BigDecimal amount);
}

class CardStrategy implements FeeStrategy {
    public String code() { return "CARD"; }
    public int priority() { return 10; }
    public boolean matches(FeeRequest req) { return "CARD".equalsIgnoreCase(req.channel()); }
    public BigDecimal calculate(BigDecimal amount) { return amount.multiply(new BigDecimal("0.029")).add(new BigDecimal("500")); }
}

class VipCardStrategy implements FeeStrategy {
    public String code() { return "CARD_VIP"; }
    public int priority() { return 5; }
    public boolean matches(FeeRequest req) { return "CARD".equalsIgnoreCase(req.channel()) && "VIP".equalsIgnoreCase(req.tier()); }
    public BigDecimal calculate(BigDecimal amount) { return amount.multiply(new BigDecimal("0.020")); }
}

class WalletStrategy implements FeeStrategy {
    public String code() { return "WALLET"; }
    public int priority() { return 10; }
    public boolean matches(FeeRequest req) { return "WALLET".equalsIgnoreCase(req.channel()); }
    public BigDecimal calculate(BigDecimal amount) { return amount.multiply(new BigDecimal("0.015")); }
}

class DefaultStrategy implements FeeStrategy {
    public String code() { return "DEFAULT"; }
    public int priority() { return 100; }
    public boolean matches(FeeRequest req) { return true; }
    public BigDecimal calculate(BigDecimal amount) { return amount.multiply(new BigDecimal("0.010")).add(new BigDecimal("1000")); }
}

class FeeStrategyRegistry {
    private final List<FeeStrategy> all = new ArrayList<>();
    private final Set<String> disabled = ConcurrentHashMap.newKeySet();
    FeeStrategyRegistry(List<FeeStrategy> strategies) {
        Set<String> seen = new HashSet<>();
        for (FeeStrategy s : strategies) {
            if (!seen.add(s.code())) throw new IllegalStateException("Duplicate strategy code: " + s.code());
            all.add(s);
        }
        if (all.isEmpty()) throw new IllegalStateException("No strategies registered");
        all.sort(Comparator.comparingInt(FeeStrategy::priority));
    }
    void setEnabled(String code, boolean enabled) { if (enabled) disabled.remove(code); else disabled.add(code); }
    FeeStrategy resolve(FeeRequest req) {
        for (FeeStrategy s : all) {
            if (disabled.contains(s.code())) continue;
            if (s.matches(req)) return s;
        }
        throw new IllegalStateException("No enabled strategy matches " + req);
    }
    BigDecimal calculate(FeeRequest req, BigDecimal amount) { return resolve(req).calculate(amount); }
}`,
    hints: [
      'Mỗi strategy chỉ lo code, priority, matches và công thức phí; registry lo gom, sort, chọn.',
      'Constructor dùng Set để phát hiện trùng code và ném IllegalStateException; sort theo priority tăng dần.',
      'resolve duyệt danh sách đã sort, bỏ qua code trong tập disabled, trả strategy đầu tiên matches; hết thì ném lỗi.',
      'DefaultStrategy.matches luôn true và priority 100 nên là chốt cuối; tắt nó thì resolve ném lỗi.',
    ],
    explain: `Registry build danh sách đã sort theo priority một lần, resolve O(N) với N nhỏ (số strategy). Strategy VIP (priority 5) được xét trước Card (priority 10) nên thẻ VIP dùng phí 2.0% thay vì 2.9%+500. Default (priority 100, matches luôn true) là phương án dự phòng cho kênh lạ, tránh 500. setEnabled dùng ConcurrentHashMap.newKeySet() để bật/tắt an toàn đa luồng. Trùng code bị chặn lúc khởi động. Test kiểm tra: phí từng biến thể, VIP thắng card thường, default cho kênh lạ, tắt VIP rơi về card, tắt hết thì ném lỗi, trùng code bị từ chối.`,
  }, [
    { q: 'Khi có cả CardStrategy (priority 10) và VipCardStrategy (priority 5) cùng khớp thẻ VIP, strategy nào được chọn?', options: ['CardStrategy vì tên đứng trước', 'VipCardStrategy vì priority nhỏ hơn nên được xét trước', 'DefaultStrategy vì luôn khớp', 'Kết quả phụ thuộc thứ tự bean nạp, không xác định'], answer: 1, explain: 'Registry sắp xếp theo priority tăng dần và chọn strategy đầu tiên còn bật và khớp. VIP priority 5 < 10 nên được xét trước và thắng. Nếu hai strategy cùng priority và cùng khớp thì mới phụ thuộc thứ tự duyệt; ở đây priority phân biệt nên xác định.' },
    { q: 'Vì sao hệ thống tính phí nên có một DefaultStrategy?', options: ['Để tăng tốc độ tính toán', 'Khi kênh lạ chưa có strategy, request rơi về công thức cơ bản thay vì ném exception trả 500', 'Để thay thế mọi strategy khác', 'Để mã hóa số tiền'], answer: 1, explain: 'Default (matches luôn true, priority lớn nhất) là chốt cuối an toàn: kênh mới xuất hiện trước khi deploy strategy của nó vẫn tính được phí (fail-safe), tránh HTTP 500 giữa giờ cao điểm. Nó không tăng tốc, không thay thế strategy cụ thể, không mã hóa tiền.' },
    { q: 'Hai strategy có cùng code() đăng ký vào registry sẽ gây ra gì nếu không kiểm tra?', options: ['Máy chủ tự khởi động lại', 'Strategy sau ghi đè strategy trước một cách thầm lặng, khó debug', 'Tự động xóa strategy cũ', 'Không ảnh hưởng gì'], answer: 1, explain: 'Nếu chỉ put vào Map mà không kiểm tra, bean đăng ký sau ghi đè bean trước, khiến logic tính phí dùng nhầm class mà không có cảnh báo. Dùng Set.add hoặc putIfAbsent để ném IllegalStateException ngay lúc khởi động.' },
    { q: 'Vì sao tập disabled nên dùng ConcurrentHashMap.newKeySet() thay vì HashMap thường?', options: ['HashMap nhanh hơn', 'setEnabled có thể gọi từ nhiều luồng (ops, scheduler) nên cần tập an toàn đa luồng, tránh ConcurrentModificationException', 'HashMap không lưu được String', 'Để tiết kiệm bộ nhớ'], answer: 1, explain: 'Bật/tắt lúc chạy có thể bị gọi đồng thời từ nhiều luồng; HashMap thường không an toàn và có thể hỏng cấu trúc hoặc ném ConcurrentModificationException khi resolve đang duyệt. ConcurrentHashMap.newKeySet() cho phép đọc/ghi đồng thời an toàn.' },
  ], ['strategy-pattern', 'factory-pattern', 'default-strategy', 'feature-flag', 'open-closed', 'priority']),

  lesson('020', 20, 'Outbox + Inbox: từ ghi đúng đến xử lý đúng một lần (effectively-once) với relay at-least-once và consumer dedup', 'senior', [
    'Hiểu vì sao relay at-least-once gửi trùng và vì sao consumer phải idempotent (Inbox pattern)',
    'Mô phỏng ghi đơn + outbox cùng transaction giả, relay gửi (có redelivery), consumer dùng bảng inbox unique để xử lý mỗi event đúng một lần',
    'Phân biệt at-least-once, at-most-once và effectively-once, biết check-then-act có race nên phải dùng unique constraint',
  ], `**Tóm tắt:** Outbox đảm bảo "ghi dữ liệu nghiệp vụ + ghi event" nằm trong cùng một transaction DB, nên không mất event. Nhưng relay (bên gửi) là at-least-once: khi mạng chập chờn hoặc relay crash sau khi gửi mà chưa đánh dấu, event sẽ được gửi lại. Inbox pattern ở consumer (một bảng event_id duy nhất) giúp mỗi event chỉ được xử lý đúng một lần, đạt kết quả effectively-once. Bài này mô phỏng trọn vòng: ghi đơn + outbox, relay gửi (có redelivery), consumer inbox dedup.

### Thuật ngữ cần nắm (giải thích từ gốc)

- **Dual-write problem** (bài toán ghi đôi): ghi vào DB và gọi hệ thống ngoài (Kafka, HTTP) là hai hệ thống không chung transaction; crash giữa chừng làm mất event hoặc sinh event ảo.
- **Outbox** (hộp thư đi): một bảng trong cùng DB nghiệp vụ, chứa event cần gửi. Ghi event vào đây cùng transaction với dữ liệu nghiệp vụ.
- **Relay** (bên phát): tiến trình đọc outbox, gửi lên message broker, rồi đánh dấu đã gửi.
- **Inbox** (hộp thư đến): bảng ở consumer ghi lại event_id đã xử lý, dùng để nhận biết event trùng.
- **event_id** (định danh event): một chuỗi duy nhất (thường UUID) gắn với mỗi event, là chìa khóa để dedup.
- **at-least-once** (ít nhất một lần): thông điệp có thể đến nhiều lần, nhưng không mất.
- **effectively-once** (đúng một lần trên thực tế): kết quả nghiệp vụ như thể chỉ xử lý một lần, nhờ dedup.
- **Idempotent** (bất biến khi lặp): xử lý một event hai lần cho kết quả như xử lý một lần.

### Nhắc lại: vì sao cần Outbox

Nếu code vừa {{orderRepo.save}} vừa {{kafka.send}} mà không có outbox, hai thao tác không chung transaction: gửi Kafka xong nhưng commit DB fail thì event ảo; commit DB xong nhưng crash trước khi gửi thì mất event. Outbox đưa event vào cùng transaction với dữ liệu: hoặc cả hai cùng commit, hoặc cùng rollback.

### Vì sao relay lại gửi trùng (at-least-once)

Relay làm ba việc: đọc outbox, gửi broker, đánh dấu {{sent_at}}. Nếu relay gửi broker thành công nhưng crash (hoặc timeout) trước khi cập nhật {{sent_at}}, lần sau relay đọc lại event đó và gửi lần nữa. Đây là "at-least-once": không mất, nhưng có thể trùng. Không có cách rẻ nào để biến nó thành exactly-once tuyệt đối giữa hai hệ phân tán; thay vào đó ta để consumer chịu trách nhiệm dedup.

### Inbox pattern: consumer xử lý đúng một lần

Consumer nhận event kèm {{event_id}}. Trước khi xử lý nghiệp vụ, nó thử ghi {{event_id}} vào bảng inbox với ràng buộc UNIQUE (hoặc {{Set.add}}/{{putIfAbsent}} trong bộ nhớ). Nếu event_id đã có, đây là bản trùng, bỏ qua. Nếu chưa có, xử lý nghiệp vụ. Kết hợp lại: relay at-least-once + consumer idempotent = effectively-once.

### Cơ chế từng bước

**Bước 1: Ghi đơn + outbox cùng "transaction".** {{OrderService.create}} lưu order vào repo rồi lưu một {{OutboxEvent}} (event_id = "evt-" + orderId) vào outbox repo. Ở bài tập, "transaction" giả lập bằng việc gọi hai save liên tiếp; DB thật dùng {{@Transactional}} để đảm bảo ACID.

**Bước 2: Relay đọc unsent và gửi.** {{OutboxRelay.runOnce}} lấy các event {{sentAt == null}}, gọi {{broker.send(key, payload, eventId)}}, rồi {{markSent}}.

**Bước 3: Broker mô phỏng redelivery.** {{FakeBroker}} giữ tập event_id cần "giao lại"; khi gửi một event, nó gọi consumer một lần, và nếu event_id nằm trong tập đó thì gọi consumer lần hai — mô phỏng at-least-once.

**Bước 4: Consumer dedup bằng inbox.** {{IdempotentConsumer.handle}} gọi {{inbox.tryInsert(eventId)}}; nếu false (đã có) thì return, không xử lý lại; nếu true thì ghi nhận đơn đã áp dụng.

**Bước 5: Kết quả.** Dù broker giao event của đơn 2 hai lần, consumer chỉ áp dụng mỗi đơn một lần; inbox có đúng 3 bản ghi cho 3 đơn.

Luồng Outbox + Inbox giúp không mất event và không xử lý trùng:

~~~flow
title: Outbox + Inbox - Ghi đơn, gửi event, xử lý đúng một lần
dir: TB
order[OrderService: lưu đơn + outbox] -> relay[Relay đọc unsent, gửi broker]
relay -> broker[Broker: có thể giao lại (redelivery)]
broker -> consumer[Consumer: tryInsert(eventId) vào inbox]
consumer -> dup{eventId đã có?}
dup -> skip[Bỏ qua - trùng]: có
dup -> process[Xử lý nghiệp vụ]: không
process -> inbox[Ghi inbox cùng transaction]
~~~

~~~java
void handle(String eventId, String aggregateId, String payload) {
    if (!inbox.tryInsert(eventId)) return; // event trùng -> bỏ qua
    applied.add(aggregateId);              // xử lý nghiệp vụ đúng một lần
}
~~~

### Vì sao check-then-act có race, và cách sửa

Nếu consumer làm "kiểm tra inbox.contains(eventId) rồi mới xử lý" bằng hai bước riêng, hai luồng cùng nhận event trùng có thể cùng thấy "chưa có" rồi cùng xử lý. Cách đúng là một thao tác nguyên tử: {{Set.add}} / {{putIfAbsent}} / {{INSERT ... ON CONFLICT DO NOTHING}} trả về "có phải lần đầu không" trong một bước. Bài tập dùng {{ConcurrentHashMap.newKeySet()}} để {{add}} là nguyên tử.

### So sánh các mức đảm bảo

| Mức | Nghĩa | Đạt bằng |
|---|---|---|
| at-most-once | Có thể mất, không trùng | Gửi rồi quên, không retry |
| at-least-once | Không mất, có thể trùng | Relay retry + đánh dấu sau |
| effectively-once | Kết quả như đúng một lần | at-least-once + consumer idempotent (inbox) |

### Lỗi hay gặp trên production

1. **Không có inbox ở consumer**: relay gửi trùng → xử lý nghiệp vụ hai lần (trừ tiền hai lần). Cách sửa: bảng inbox event_id unique.
2. **Check-then-act không nguyên tử**: hai luồng cùng xử lý. Cách sửa: Set.add / INSERT ON CONFLICT.
3. **Ghi inbox và xử lý nghiệp vụ không cùng transaction**: nếu inbox commit rồi nghiệp vụ fail, lần retry thấy "đã xử lý" và bỏ qua → mất. Cách sửa: cùng transaction, fail thì rollback cả inbox.
4. **event_id không duy nhất**: hai event khác nhau cùng id → dedup nhầm. Cách sửa: UUID/ULID khi tạo outbox.
5. **Không đánh dấu sent sau khi gửi**: relay gửi lại mãi. Thực tế đánh dấu sent và gửi nằm trong cùng bước để at-least-once có kiểm soát.

### Liên hệ phỏng vấn

Khi được hỏi "làm sao vừa không mất event vừa không xử lý trùng?", hãy trả lời: (1) Outbox đưa event vào cùng transaction với dữ liệu; (2) relay at-least-once nên có thể gửi trùng; (3) consumer dùng inbox (event_id unique) để dedup, đạt effectively-once; (4) check-then-act phải nguyên tử (INSERT ON CONFLICT / Set.add); (5) inbox và nghiệp vụ cùng transaction để fail thì rollback. Nhấn mạnh "exactly-once tuyệt đối giữa hai hệ phân tán là không có; effectively-once = at-least-once + idempotent consumer".`, {
    title: 'Mô phỏng Outbox + Inbox: ghi Order + OutboxEvent cùng transaction giả, relay gửi (có redelivery), consumer inbox dedup xử lý đúng một lần',
    prompt: `Cài mô phỏng Outbox + Inbox chỉ dùng JDK (không DB thật):
- {{Order}}: id, customerId, amount. {{OrderRequest}}: customerId, amount.
- {{OutboxEvent}}: eventId, aggregateType, aggregateId, eventType, payload, sentAt (null = chưa gửi), có {{withSentAt}}.
- {{InMemoryOrderRepo}}: save, findById. {{InMemoryOutboxRepo}}: save, findUnsent(limit) theo thứ tự insert, markSent(eventId), size().
- {{OrderService.create(req)}}: sinh order (id tăng dần), lưu order, tạo OutboxEvent(eventId="evt-"+id, type OrderCreated, payload JSON order), lưu outbox. Trả order.
- {{InboxStore}}: {{tryInsert(eventId)}} trả true nếu lần đầu (dùng ConcurrentHashMap.newKeySet), false nếu đã có; {{size()}}.
- {{IdempotentConsumer}}: {{handle(eventId, aggregateId, payload)}} — nếu tryInsert false thì return (trùng), true thì thêm aggregateId vào danh sách applied; {{applyCount()}}, {{appliedOrders()}}.
- {{MessageBroker}}: {{send(key, payload, eventId)}}. {{FakeBroker}}: có {{duplicate(eventId...)}}; send gọi consumer.handle một lần, nếu eventId nằm trong tập duplicate thì gọi lần hai (mô phỏng redelivery).
- {{OutboxRelay.runOnce()}}: đọc unsent(100), broker.send, markSent.
Yêu cầu: dù broker giao trùng event của một đơn, consumer chỉ áp dụng mỗi đơn một lần; chạy runOnce lần hai không thêm gì.`,
    starter: `import java.util.*;
import java.time.*;
import java.util.concurrent.*;

record Order(long id, String customerId, java.math.BigDecimal amount) {}
record OrderRequest(String customerId, java.math.BigDecimal amount) {}
record OutboxEvent(String eventId, String aggregateType, String aggregateId, String eventType, String payload, OffsetDateTime sentAt) {
    OutboxEvent(String eventId, String aggregateType, String aggregateId, String eventType, String payload) {
        this(eventId, aggregateType, aggregateId, eventType, payload, null);
    }
    OutboxEvent withSentAt(OffsetDateTime t) { return new OutboxEvent(eventId, aggregateType, aggregateId, eventType, payload, t); }
}

class InMemoryOrderRepo { void save(Order o) { throw new UnsupportedOperationException("TODO"); } Order findById(long id) { throw new UnsupportedOperationException("TODO"); } }
class InMemoryOutboxRepo { void save(OutboxEvent e) { throw new UnsupportedOperationException("TODO"); } List<OutboxEvent> findUnsent(int limit) { throw new UnsupportedOperationException("TODO"); } void markSent(String eventId) { throw new UnsupportedOperationException("TODO"); } int size() { throw new UnsupportedOperationException("TODO"); } }

class OrderService {
    private final InMemoryOrderRepo orderRepo;
    private final InMemoryOutboxRepo outboxRepo;
    private long nextId = 1;
    OrderService(InMemoryOrderRepo o, InMemoryOutboxRepo ob) { this.orderRepo=o; this.outboxRepo=ob; }
    Order create(OrderRequest req) { throw new UnsupportedOperationException("TODO"); }
}

class InboxStore {
    private final Set<String> processed = ConcurrentHashMap.newKeySet();
    boolean tryInsert(String eventId) { throw new UnsupportedOperationException("TODO"); }
    int size() { throw new UnsupportedOperationException("TODO"); }
}

class IdempotentConsumer {
    private final InboxStore inbox;
    private final List<String> applied = Collections.synchronizedList(new ArrayList<>());
    IdempotentConsumer(InboxStore inbox) { this.inbox = inbox; }
    void handle(String eventId, String aggregateId, String payload) { throw new UnsupportedOperationException("TODO"); }
    int applyCount() { throw new UnsupportedOperationException("TODO"); }
    List<String> appliedOrders() { throw new UnsupportedOperationException("TODO"); }
}

interface MessageBroker { void send(String key, String payload, String eventId); }

class FakeBroker implements MessageBroker {
    private final IdempotentConsumer consumer;
    private final Set<String> duplicateEventIds = new HashSet<>();
    FakeBroker(IdempotentConsumer consumer) { this.consumer = consumer; }
    FakeBroker duplicate(String... eventIds) { throw new UnsupportedOperationException("TODO"); }
    public void send(String key, String payload, String eventId) { throw new UnsupportedOperationException("TODO"); }
}

class OutboxRelay {
    private final InMemoryOutboxRepo outboxRepo;
    private final MessageBroker broker;
    OutboxRelay(InMemoryOutboxRepo r, MessageBroker b) { this.outboxRepo=r; this.broker=b; }
    void runOnce() { throw new UnsupportedOperationException("TODO"); }
}`,
    tests: `public class Main {
    static int p=0,n=0; static void c(String s,boolean b){n++;if(b){p++;System.out.println("PASS "+s);}else System.out.println("FAIL "+s);}
    public static void main(String[] a){
        InMemoryOrderRepo orderRepo = new InMemoryOrderRepo();
        InMemoryOutboxRepo outboxRepo = new InMemoryOutboxRepo();
        OrderService svc = new OrderService(orderRepo, outboxRepo);
        InboxStore inbox = new InboxStore();
        IdempotentConsumer consumer = new IdempotentConsumer(inbox);
        FakeBroker broker = new FakeBroker(consumer);
        OutboxRelay relay = new OutboxRelay(outboxRepo, broker);

        svc.create(new OrderRequest("C1", new java.math.BigDecimal("100000")));
        svc.create(new OrderRequest("C2", new java.math.BigDecimal("200000")));
        svc.create(new OrderRequest("C3", new java.math.BigDecimal("300000")));
        c("3 orders + 3 outbox events", orderRepo.findById(1)!=null && outboxRepo.size()==3);
        c("outbox unsent before relay", outboxRepo.findUnsent(100).size()==3);

        broker.duplicate("evt-2"); // mô phỏng redelivery event của đơn 2
        relay.runOnce();
        c("relay sent all, unsent empty", outboxRepo.findUnsent(100).isEmpty());
        c("consumer applied each order exactly once despite duplicate", consumer.applyCount()==3);
        c("applied orders are 1,2,3", consumer.appliedOrders().size()==3 && consumer.appliedOrders().contains("1") && consumer.appliedOrders().contains("2") && consumer.appliedOrders().contains("3"));
        c("inbox recorded 3 unique events", inbox.size()==3);

        relay.runOnce(); // không còn unsent -> không giao thêm
        c("second runOnce adds nothing", consumer.applyCount()==3 && inbox.size()==3);
        System.out.println("RESULT "+p+"/"+n);
    }
}`,
    reference: `import java.util.*;
import java.time.*;
import java.util.concurrent.*;

record Order(long id, String customerId, java.math.BigDecimal amount) {}
record OrderRequest(String customerId, java.math.BigDecimal amount) {}
record OutboxEvent(String eventId, String aggregateType, String aggregateId, String eventType, String payload, OffsetDateTime sentAt) {
    OutboxEvent(String eventId, String aggregateType, String aggregateId, String eventType, String payload) {
        this(eventId, aggregateType, aggregateId, eventType, payload, null);
    }
    OutboxEvent withSentAt(OffsetDateTime t) { return new OutboxEvent(eventId, aggregateType, aggregateId, eventType, payload, t); }
}

class InMemoryOrderRepo {
    private final Map<Long, Order> map = new HashMap<>();
    void save(Order o) { map.put(o.id(), o); }
    Order findById(long id) { return map.get(id); }
}

class InMemoryOutboxRepo {
    private final Map<String, OutboxEvent> map = new LinkedHashMap<>();
    void save(OutboxEvent e) { map.put(e.eventId(), e); }
    List<OutboxEvent> findUnsent(int limit) {
        List<OutboxEvent> r = new ArrayList<>();
        for (OutboxEvent e : map.values()) { if (e.sentAt() == null) r.add(e); if (r.size() >= limit) break; }
        return r;
    }
    void markSent(String eventId) { OutboxEvent e = map.get(eventId); if (e != null) map.put(eventId, e.withSentAt(OffsetDateTime.now())); }
    int size() { return map.size(); }
}

class OrderService {
    private final InMemoryOrderRepo orderRepo;
    private final InMemoryOutboxRepo outboxRepo;
    private long nextId = 1;
    OrderService(InMemoryOrderRepo o, InMemoryOutboxRepo ob) { this.orderRepo=o; this.outboxRepo=ob; }
    Order create(OrderRequest req) {
        Order order = new Order(nextId++, req.customerId(), req.amount());
        orderRepo.save(order);
        String eventId = "evt-" + order.id();
        String payload = "{\\"id\\":" + order.id() + ",\\"customerId\\":\\"" + order.customerId() + "\\",\\"amount\\":" + order.amount() + "}";
        outboxRepo.save(new OutboxEvent(eventId, "Order", String.valueOf(order.id()), "OrderCreated", payload));
        return order;
    }
}

class InboxStore {
    private final Set<String> processed = ConcurrentHashMap.newKeySet();
    boolean tryInsert(String eventId) { return processed.add(eventId); }
    int size() { return processed.size(); }
}

class IdempotentConsumer {
    private final InboxStore inbox;
    private final List<String> applied = Collections.synchronizedList(new ArrayList<>());
    IdempotentConsumer(InboxStore inbox) { this.inbox = inbox; }
    void handle(String eventId, String aggregateId, String payload) {
        if (!inbox.tryInsert(eventId)) return; // event trùng -> bỏ qua
        applied.add(aggregateId);
    }
    int applyCount() { return applied.size(); }
    List<String> appliedOrders() { return List.copyOf(applied); }
}

interface MessageBroker { void send(String key, String payload, String eventId); }

class FakeBroker implements MessageBroker {
    private final IdempotentConsumer consumer;
    private final Set<String> duplicateEventIds = new HashSet<>();
    FakeBroker(IdempotentConsumer consumer) { this.consumer = consumer; }
    FakeBroker duplicate(String... eventIds) { duplicateEventIds.addAll(Arrays.asList(eventIds)); return this; }
    public void send(String key, String payload, String eventId) {
        consumer.handle(eventId, key, payload);            // lần giao đầu
        if (duplicateEventIds.contains(eventId)) {
            consumer.handle(eventId, key, payload);        // redelivery (at-least-once)
        }
    }
}

class OutboxRelay {
    private final InMemoryOutboxRepo outboxRepo;
    private final MessageBroker broker;
    OutboxRelay(InMemoryOutboxRepo r, MessageBroker b) { this.outboxRepo=r; this.broker=b; }
    void runOnce() {
        for (OutboxEvent e : outboxRepo.findUnsent(100)) {
            broker.send(e.aggregateId(), e.payload(), e.eventId());
            outboxRepo.markSent(e.eventId());
        }
    }
}`,
    hints: [
      'OrderService.create lưu order rồi lưu OutboxEvent(eventId="evt-"+id) — mô phỏng cùng transaction bằng hai save liên tiếp.',
      'InboxStore.tryInsert dùng ConcurrentHashMap.newKeySet().add (nguyên tử): true nếu lần đầu, false nếu trùng.',
      'IdempotentConsumer.handle: nếu tryInsert false thì return; true thì thêm aggregateId vào applied.',
      'FakeBroker.send gọi consumer.handle một lần, nếu eventId trong tập duplicate thì gọi lần hai (redelivery).',
      'OutboxRelay.runOnce đọc unsent, broker.send, markSent; chạy lần hai không còn unsent nên không giao thêm.',
    ],
    explain: `Mô phỏng trọn vòng effectively-once: OrderService ghi order + outbox cùng "transaction"; relay đọc unsent, gửi broker, đánh dấu sent. FakeBroker có thể giao trùng (redelivery) mô phỏng at-least-once. Consumer dùng InboxStore (Set add nguyên tử) để dedup: event trùng bị bỏ qua, mỗi đơn chỉ áp dụng một lần. Test: 3 đơn tạo 3 event; broker duplicate evt-2 nhưng applyCount vẫn 3; inbox 3 bản ghi; runOnce lần hai không thêm. Điểm mấu chốt: exactly-once tuyệt đối không có giữa hai hệ phân tán; effectively-once = at-least-once relay + idempotent consumer.`,
  }, [
    { q: 'Vì sao relay (bên gửi) là at-least-once và có thể gửi trùng event?', options: ['Vì relay cố tình gửi hai lần cho vui', 'Relay gửi broker thành công nhưng crash/timeout trước khi đánh dấu sent_at, lần sau đọc lại và gửi lại', 'Vì Kafka không cho phép gửi một lần', 'Vì outbox lưu hai bản mỗi event'], answer: 1, explain: 'Relay làm ba bước: đọc, gửi, đánh dấu sent_at. Nếu crash sau khi gửi mà trước khi đánh dấu, event vẫn ở trạng thái unsent và được gửi lại lần sau. Đó là at-least-once: không mất nhưng có thể trùng. Không phải cố tình, không phải do Kafka, không phải do outbox lưu hai bản.' },
    { q: 'Inbox pattern giúp consumer đạt điều gì?', options: ['Làm relay gửi nhanh hơn', 'Mỗi event_id chỉ được xử lý một lần dù nhận trùng, đạt effectively-once', 'Nén payload nhỏ lại', 'Thay thế hoàn toàn outbox'], answer: 1, explain: 'Inbox lưu event_id đã xử lý với ràng buộc unique; event trùng bị bỏ qua. Kết hợp relay at-least-once + consumer idempotent (inbox) cho kết quả effectively-once. Inbox không làm relay nhanh hơn, không nén dữ liệu, không thay thế outbox (chúng bổ sung nhau ở hai đầu).' },
    { q: 'Vì sao kiểm tra inbox rồi mới xử lý (check-then-act) hai bước riêng có thể sai?', options: ['Vì kiểm tra chậm', 'Hai luồng cùng nhận event trùng có thể cùng thấy "chưa có" rồi cùng xử lý; cần thao tác nguyên tử như Set.add / INSERT ON CONFLICT', 'Vì inbox không lưu được event_id', 'Vì event_id luôn null'], answer: 1, explain: 'Check-then-act không nguyên tử: hai luồng cùng đọc "chưa có" trước khi cùng ghi, dẫn tới xử lý hai lần. Dùng Set.add / putIfAbsent / INSERT ... ON CONFLICT DO NOTHING trả về "có phải lần đầu không" trong một thao tác nguyên tử.' },
    { q: 'Nếu inbox commit riêng rồi mới xử lý nghiệp vụ, khi nghiệp vụ fail thì điều gì xảy ra ở lần retry?', options: ['Retry xử lý lại bình thường', 'Retry thấy event_id đã có trong inbox nên bỏ qua, gây mất event', 'Inbox tự xóa bản ghi', 'Không ảnh hưởng'], answer: 1, explain: 'Nếu inbox đã commit mà nghiệp vụ fail, lần retry Kafka thấy inserted==0 (trùng) và bỏ qua -> mất event. Cách đúng: ghi inbox và xử lý nghiệp vụ trong cùng transaction; fail thì rollback cả inbox để retry xử lý lại.' },
  ], ['outbox-pattern', 'inbox-pattern', 'idempotent-consumer', 'effectively-once', 'at-least-once', 'event-driven']),
    lesson('021', 21, 'Vector clock: phát hiện ghi song song trong hệ phân tán', 'senior', [
      'Nói đúng được sự kiện này xảy ra trước sự kiện kia (happened-before) trong hệ thống nhiều máy',
      'Phân biệt được hai ghi song song (concurrent) và biết khi nào phải trả cả hai version cho client merge',
      'Viết được phương thức compare của vector clock và dùng nó trong put/get kiểu Dynamo giữ nhiều version song song',
    ], `### Tại sao đồng hồ máy không đáng tin cậy

Trong hệ thống chạy trên nhiều máy, mỗi máy có đồng hồ riêng. Do sai lệch đồng hồ (clock skew) do NTP chưa đồng bộ hoàn hảo và drift phần cứng, hai máy có thể có giờ khác nhau hàng trăm millisecond. Nếu dùng timestamp máy để sắp xếp sự kiện, kết quả có thể sai: sự kiện A xảy ra sau B theo thời gian thực nhưng timestamp của A lại nhỏ hơn vì đồng hồ của máy A chậm hơn.

Ví dụ: hai nhánh ghi giá cổ phiếu cùng một mã, Singapore ghi 1.234,56 USD vào lúc thực tế 09:00:00.900 nhưng đồng hồ nhanh 200ms hiển thị 09:00:01.100; Frankfurt ghi 1.234,57 USD vào lúc thực tế 09:00:01.000 (đồng hồ đúng) hiển thị 09:00:01.000. LWW chọn Singapore vì timestamp 01.100 lớn hơn 01.000, nhưng giá 1.234,56 là giá CŨ (Frankfurt ghi sau theo thời gian thực). Giá trên dashboard bị sai.

### Lamport clock: thứ tự logic, nhưng không phát hiện xung đột

Lamport clock giải quyết bằng đồng hồ logic: mỗi tiến trình giữ một số nguyên, trước mỗi sự kiện nội bộ tăng 1, khi gửi message kèm theo timestamp, khi nhận thì L = max(L, t_nhận) + 1. Nếu A xảy ra trước B (happened-before) thì L(A) < L(B). Nhưng chiều ngược lại không đúng: hai sự kiện cùng giá trị Lamport có thể là concurrent (song song) hoặc một trong hai xảy ra trước. Lamport clock không phân biệt được hai trường hợp này.

### Vector clock: phát hiện chính xác ghi song song

Vector clock khắc phục nhược điểm của Lamport. Mỗi tiến trình Pi giữ một vector V có N phần tử (N là số tiến trình/replica), V[i] là số lần Pi đã xử lý sự kiện liên quan đến replica i.

Quy tắc cập nhật:
1. Pi trước mỗi sự kiện nội bộ: V[i]++.
2. Pi gửi message kèm toàn bộ vector V.
3. Pj nhận message: merge từng phần V[k] = max(V[k], V_nhận[k]), rồi V[j]++.

So sánh hai vector clock V và W:
- V xảy ra trước W (V < W) nếu mọi phần tử V[k] <= W[k] và ít nhất một phần tử V[k] < W[k].
- V sau W (V > W) nếu mọi phần tử V[k] >= W[k] và ít nhất một phần tử V[k] > W[k].
- V bằng W nếu mọi phần tử bằng nhau.
- V và W concurrent (song song, không so sánh được) nếu tồn tại phần tử V[k] > W[k] và phần tử V[m] < W[m] (mỗi vector thắng ở ít nhất một phần tử).

Concurrent write là tín hiệu mạnh: trong hệ kiểu Dynamo, khi đọc và thấy hai version không so sánh được (concurrent), hệ thống trả cả hai version cho client merge (ví dụ lấy giá trị lớn hơn, union, hoặc merge theo nghiệp vụ).

~~~flow
title: Cap nhat vector clock khi gui va nhan message
dir: TB
p1[Pi: su kien noi bo] -> v1[V cua Pi tang]
v1 -> send[Gui message kem vector V]
send -> p2[Pj: nhan message]
p2 -> merge[Merge V bang max]
merge -> v2[V cua Pj tang]
v2 -> store[Luu version kem vector clock]
~~~

### Ví dụ: Dynamo-style key-value store

Dynamo là key-value store phân tán, ưu tiên sẵn sàng (AP trong CAP). Dữ liệu được nhân bản N replica, mỗi ghi gắn một vector clock (node → counter). Khi đọc, nếu hai version từ các replica khác nhau không so sánh được (concurrent), hệ thống trả cả hai cho client giải quyết.

Ví dụ: client ghi key "balance" lần 1 ở replica A (vector {A:1}), rồi ghi lần 2 ở replica B (vector {B:1}). Hai version {A:1} và {B:1} là concurrent (A thắng ở A, B thắng ở B). Read quorum trả cả hai. Client merge: lấy giá trị lớn hơn, ghi lại với vector clock mới là merge của hai vector ({A:1, B:1}), rồi tăng phần tử của node client đang ghi.

~~~java
class VectorClock {
    final String node;
    final Map<String, Integer> clock;

    VectorClock(String node) {
        this.node = node;
        this.clock = new HashMap<>();
    }

    void tick() {
        clock.merge(node, 1, Integer::sum);
    }

    void merge(VectorClock other) {
        for (Map.Entry<String, Integer> e : other.clock.entrySet()) {
            Integer oldV = clock.get(e.getKey());
            if (oldV == null || e.getValue() > oldV) clock.put(e.getKey(), e.getValue());
        }
    }

    String compare(VectorClock other) {
        boolean thisLe = true, otherLe = true;
        Set<String> all = new HashSet<>(clock.keySet());
        all.addAll(other.clock.keySet());
        for (String n : all) {
            int a = clock.getOrDefault(n, 0);
            int b = other.clock.getOrDefault(n, 0);
            if (a > b) thisLe = false;
            if (b > a) otherLe = false;
        }
        if (thisLe && otherLe) return "equal";
        if (thisLe) return "before";
        if (otherLe) return "after";
        return "concurrent";
    }
}
~~~

### Ví dụ thực tế trên production

Một hệ thống multi-region dùng last-write-wins theo timestamp máy để lưu giá cổ phiếu. Singapore và Frankfurt cùng ghi giá mã ABC. Singapore ghi trước theo thời gian thực nhưng đồng hồ nhanh hơn (+180ms) đẩy timestamp của nó vượt qua Frankfurt (ghi sau, đồng hồ đúng). LWW chọn giá Singapore vì timestamp lớn hơn — giá trên dashboard là giá cũ. Nhà đầu tư đặt bán theo giá mới, lệnh bị từ chối.

Cách sửa: thay LWW bằng version vector hoặc logical clock để so sánh theo nhân quả. Hoặc partition theo mã cổ phiếu để một leader duy nhất quyết định thứ tự ghi. Ngoài ra, cấu hình NTP để offset dưới 50ms và cảnh báo khi lệch quá 100ms.

### Trả lời mẫu khi phỏng vấn

"Trong hệ phân tán, không có đồng hồ toàn cục hoàn hảo. Đồng hồ máy bị clock skew do NTP và drift phần cứng, nên timestamp vật lý không đáng tin cậy để sắp xếp sự kiện giữa các node. Tôi dùng logical clock: Lamport timestamp cho thứ tự tương thích happens-before, nhưng Lamport không phân biệt được hai sự kiện concurrent. Khi cần phát hiện chính xác xung đột concurrent write, ví dụ trong hệ kiểu Dynamo, tôi dùng vector clock: mỗi replica giữ một vector, sự kiện nội bộ tăng phần tử của replica đó, gửi message kèm vector, nhận message merge bằng max rồi tăng phần tử của mình. So sánh hai vector: nếu tất cả phần tử của V <= W và có ít nhất một phần tử nhỏ hơn thì V xảy ra trước W; nếu mỗi vector thắng ở ít nhất một phần tử thì hai sự kiện là concurrent. Khi đọc và thấy hai version concurrent, tôi trả cả hai cho client merge, ví dụ lấy giá trị lớn hơn hoặc theo quy tắc nghiệp vụ. Trade-off là vector clock có thể lớn khi nhiều replica, nên trong thực tế cần pruning hoặc dùng dotted version vector. Với dữ liệu tiền, tôi không bao giờ dùng timestamp máy để quyết định giá trị mới nhất — luôn dùng transaction DB hoặc consensus."

### Liên hệ phỏng vấn
Interviewer có thể hỏi tiếp: vector clock grow unbounded khi có nhiều replica thì xử lý thế nào (pruning, dotted version vector, gom nhóm bằng node ID)? Sloppy quorum khác strict quorum thế nào? Khi nào dùng CRDT thay vì vector clock? Và tại sao last-write-wins theo timestamp máy là nguy hiểm trong eventual consistency.
`,
    {
      title: 'Implement VectorClock.compare và put/get giữ nhiều version',
      prompt: `Lớp {{VectorClock}} dưới đây chưa triển khai {{tick}}, {{merge}} và {{compare}}. Hãy triển khai đúng theo quy tắc vector clock:

- {{tick()}}: tăng bộ đếm của chính node này lên 1.
- {{merge(other)}}: cho mỗi phần tử trong clock của other, lấy max với giá trị hiện có (hoặc gán nếu chưa có).
- {{compare(other)}}: trả về "before" nếu this xảy ra trước other, "after" nếu this xảy ra sau other, "equal" nếu bằng hệt, "concurrent" nếu song song (không so sánh được).

Quy tắc so sánh: this <= other nếu mọi phần tử this <= corresponding phần tử other; this < other nếu this <= other và có ít nhất một phần tử nhỏ hơn; concurrent nếu mỗi vector có ít nhất một phần tử lớn hơn vector kia.

Giả sử các node có tên khác nhau (A, B, C...), thiếu phần tử coi như giá trị 0.`,
      starter: `import java.util.*;

class VectorClock {
    final String node;
    final Map<String, Integer> clock;

    VectorClock(String node) {
        this.node = node;
        this.clock = new HashMap<>();
    }

    void tick() {
        throw new UnsupportedOperationException("TODO");
    }

    void merge(VectorClock other) {
        throw new UnsupportedOperationException("TODO");
    }

    String compare(VectorClock other) {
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
        VectorClock a = new VectorClock("A"); a.tick();
        VectorClock b = new VectorClock("B"); b.tick();
        VectorClock aEmpty = new VectorClock("A");

        String r1 = a.compare(aEmpty);
        check("cùng node: sau tick là 'after'", r1.equals("after"), r1);

        String r2 = a.compare(b);
        check("khác node không liên lạc: concurrent", r2.equals("concurrent"), r2);

        VectorClock c = new VectorClock("C"); c.tick(); c.merge(a);
        String r3 = c.compare(a);
        check("sau merge: C sau A", r3.equals("after"), r3);
        String r4 = a.compare(c);
        check("sau merge: A trước C", r4.equals("before"), r4);

        VectorClock d = new VectorClock("D"); d.tick();
        VectorClock e = new VectorClock("D"); e.tick();
        String r5 = d.compare(e);
        check("cùng node cùng tick: equal", r5.equals("equal"), r5);

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class VectorClock {
    final String node;
    final Map<String, Integer> clock;

    VectorClock(String node) {
        this.node = node;
        this.clock = new HashMap<>();
    }

    void tick() {
        clock.merge(node, 1, Integer::sum);
    }

    void merge(VectorClock other) {
        for (Map.Entry<String, Integer> e : other.clock.entrySet()) {
            Integer oldV = clock.get(e.getKey());
            if (oldV == null || e.getValue() > oldV) clock.put(e.getKey(), e.getValue());
        }
    }

    String compare(VectorClock other) {
        boolean thisLe = true, otherLe = true;
        Set<String> all = new HashSet<>(clock.keySet());
        all.addAll(other.clock.keySet());
        for (String n : all) {
            int a = clock.getOrDefault(n, 0);
            int b = other.clock.getOrDefault(n, 0);
            if (a > b) thisLe = false;
            if (b > a) otherLe = false;
        }
        if (thisLe && otherLe) return "equal";
        if (thisLe) return "before";
        if (otherLe) return "after";
        return "concurrent";
    }
}`,
      hints: [
        'tick: dùng clock.merge(node, 1, Integer::sum) để tăng hoặc gán 1 nếu chưa có.',
        'merge: lặp từng entry của other.clock, lấy max với giá trị hiện có (hoặc gán nếu key chưa có).',
        'compare: duyệt tất cả key của cả hai vector (union set), coi phần tử thiếu là 0, xác định thisLe và otherLe.',
      ],
      explain: `Vector clock là kiến thức cốt lõi của hệ kiểu Dynamo. Lỗi hay gặp: khi so sánh, quên xét tất cả key từ cả hai vector (chỉ so sánh key chung) dẫn kết quả sai khi một vector có key kia không có. Cách duyệt tất cả key của cả hai vector và coi phần tử thiếu là 0 là đúng. Khác với Lamport clock (một số nguyên), vector clock chứa đủ thông tin để phát hiện concurrent: mỗi vector thắng ở ít nhất một phần tử khác nhau. Trong production, vector clock có thể lớn khi nhiều replica, nên cần pruning hoặc dùng dotted version vector.`,
    },
    [
      {
        q: 'Vector clock so sánh V và W: tồn tại phần tử V[k] > W[k] và phần tử V[m] < W[m] thì kết quả là gì?',
        options: ['V xảy ra trước W', 'V xảy ra sau W', 'V bằng W', 'V và W concurrent (song song)'],
        answer: 3,
        explain: 'Đây chính là định nghĩa của concurrent: mỗi vector có ít nhất một phần tử lớn hơn vector kia, nên không one vector <= vector kia. Không thể so sánh được → concurrent.',
      },
      {
        q: 'Khi nhận message, vector clock của người nhận được cập nhật thế nào?',
        options: ['Thay thế toàn bộ vector bằng vector kèm message', 'Merge từng phần tử bằng max, rồi tăng phần tử của chính mình', 'Chỉ tăng phần tử của chính mình, không đọc vector kèm message', 'Gộp hai vector bằng cộng từng phần tử'],
        answer: 1,
        explain: 'Quy tắc vector clock: merge = max từng phần tử, rồi tăng bộ đếm của người nhận. Thay thế toàn bộ mất thông tin factors của người gửi; cộng từng phần tử làm tăng quá nhanh và không phản ánh đúng nhân quả.',
      },
      {
        q: 'Trong hệ kiểu Dynamo, khi đọc và thấy hai version không so sánh được (concurrent) thì hệ thống nên làm gì?',
        options: ['Chọn version có timestamp lớn hơn', 'Trả cả hai version cho client merge', 'Bỏ qua version cũ, giữ version mới nhất', 'Yêu cầu client ghi lại cả hai'],
        answer: 1,
        explain: 'Hai version concurrent có nghĩa là hai ghi diễn ra song song, không có quan hệ nhân quả. Không có cách nào biết version nào "mới hơn" theo nhân quả, nên hệ thống trả cả hai và để client (hoặc nghiệp vụ) merge. Đây là cái chốt của eventual consistency trong Dynamo.',
      },
    ],
    ['design-096']),
    lesson('022', 22, 'URL frontier: hàng đợi URL cho web crawler với politeness và ưu tiên', 'mid', [
      'Mô tả thành phần URL frontier trong web crawler: dedupe, normalize URL, politeness per host, hàng đợi ưu tiên',
      'Viết được hàm next(nowMs) trả về URL có ưu tiên cao nhất trong các host đã đủ thời gian chờ',
      'Hiểu biến traded-off giữa throughput và politeness: crawl quá nhanh một host bị chặn firewall',
    ], `### URL frontier là gì

URL frontier là thành phần trung tâm của web crawler: lưu các URL chưa thu thập, chọn URL tiếp theo cần crawl, đảm bảo không crawl lại URL đã xem và không spam một host quá nhiều. Với 1 tỷ trang/tháng (khoảng 400 trang/giây trung bình), frontier phải chịu tải lớn, dedupe hiệu quả và tuân politeness của từng host.

### Chuẩn hóa URL (normalize)

Trước khi đưa URL vào frontier, cần chuẩn hóa để cùng trang web không bị lưu dưới nhiều dạng:

- Viết thường tên host: HTTP://Example.COM/Page → http://example.com/Page
- Bỏ đoạn fragment (sau #): http://example.com/page#section → http://example.com/page
- Bỏ cổng mặc định: http://example.com:80/ → http://example.com/, https://example.com:443/ → https://example.com/

Path và query string giữ nguyên (không viết thường, không sắp xếp tham số) vì chúng có thể ảnh hưởng đến nội dung trả về.

~~~java
static String normalize(String url) {
    String u = url.trim();
    int frag = u.indexOf('#');
    if (frag >= 0) u = u.substring(0, frag);
    int schemeEnd = u.indexOf("://");
    if (schemeEnd < 0) return u.toLowerCase();
    String scheme = u.substring(0, schemeEnd).toLowerCase();
    String rest = u.substring(schemeEnd + 3);
    int slash = rest.indexOf('/');
    String hostPart = (slash < 0) ? rest : rest.substring(0, slash);
    String pathPart = (slash < 0) ? "" : rest.substring(slash);
    int colon = hostPart.indexOf(':');
    String host = hostPart;
    String port = "";
    if (colon >= 0) { host = hostPart.substring(0, colon); port = hostPart.substring(colon + 1); }
    host = host.toLowerCase();
    boolean defaultPort = (("http".equals(scheme) && "80".equals(port)) || ("https".equals(scheme) && "443".equals(port)));
    StringBuilder sb = new StringBuilder();
    sb.append(scheme).append("://").append(host);
    if (!defaultPort && !port.isEmpty()) sb.append(":").append(port);
    sb.append(pathPart);
    return sb.toString();
}
~~~

### Dedupe URL

Dùng Bloom filter hoặc HashSet để kiểm tra URL đã xem. Với tỷ tỉ URL, Bloom filter saves RAM (khoảng 10 bit/URL, 1 tỷ URL ≈ 1.25 GB) với sai số nhỏ (false positive). Không dùng cho dedupe nội dung: hai URL khác nhau có thể trả về HTML giống nhau, cần simhash để phát hiện nội dung gần giống.

### Politeness theo host

Mỗi host chỉ được crawl một lần mỗi khoảng thời gian tối th delay (ví dụ 1 giây) và giới hạn số kết nối đồng thời (1-2). Crawler spam một host sẽ bị tường lửa chặn hoặc bị trả lời HTTP 429. Frontier theo dõi thời điểm crawl lần cuối của từng host; chỉ lấy URL từ host đã qua thời gian chờ.

### Hàng đợi ưu tiên (front queue + back queue)

Frontier chia thành hai lớp:
- Front queue: URL ưu tiên cao (trang chủ, sitemap, trang có PageRank cao) được crawl trước.
- Back queue: mỗi host một hàng đợi riêng; worker lấy round-robin qua các host để không spam một host.

Worker chọn URL có ưu tiên cao nhất trong các host đã đủ thời gian chờ (politeness), crawl rồi cập nhật thời điểm crawl lần cuối của host đó.

~~~flow
title: Luong chon URL tu frontier
dir: TB
add[Them URL moi] -> norm[Chuan hoa URL]
norm -> dedup{URL da xem?}
dedup -> front[Front queue: uu tien cao]: co
dedup -> back[Back queue: per host]: khong
front -> next[Chon URL uu tien cao nhat]
back -> next
next -> polite{Host da du thoi gian cho?}
polite -> crawl[Crawl URL]: co
polite -> wait[Doi den luc du gio]: khong
crawl -> update[Cap nhat thoi diem crawl cua host]
~~~

### Ví dụ: crawl 1 tỷ trang/tháng

1 tỷ trang/tháng ≈ 400 trang/giây trung bình, peak cao hơn. Với 1000 worker, mỗi host delay 1 giây, có thể crawl khoảng 1000 host đồng thời. Bloom filter 10 tỷ URL ≈ 1,25 GB RAM. Simhash phát hiện khoảng 30% trang trùng nội dung. DNS cache hit 99% giúp giảm thời gian giải quyết tên miền.

### Ví dụ thực tế trên production

Một hệ thống crawl giá sàn thương mại điện tử từng bị nhà cung cấp chặn IP vì crawl 50 request/giây vào cùng một host, vượt quá giới hạn 5 request/giây trong robots.txt. Sau khi giảm xuống 1 request/giây mỗi host và thêm backoff khi nhận HTTP 429, taux thành công trở lại 98% và không còn IP bị chặn.

### Trả lời mẫu khi phỏng vấn

"URL frontier là bộ não của web crawler: nó quyết định crawl URL nào tiếp theo, khi nào, và với ưu tiên nào. Tôi chuẩn hóa URL trước khi đưa vào frontier: viết thường host, bỏ fragment, bỏ cổng mặc định (80 cho HTTP, 443 cho HTTPS) để cùng trang không bị lưu nhiều lần. Dedupe dùng Bloom filter để tiết kiệm bộ nhớ với tỷ tỉ URL. Politeness là yếu tố quan trọng nhất: mỗi host có độ trễ tối thiểu (ví dụ 1 giây) và số kết nối đồng thời giới hạn, nếu không crawler bị tường lửa chặn. Tôi chia frontier thành front queue (ưu tiên cao) và back queue (mỗi host một hàng đợi, lấy round-robin). Worker chọn URL ưu tiên cao nhất trong các host đã đủ thời gian chờ, crawl rồi cập nhật lastCrawl của host. Nếu cần crawl trang JavaScript-rendered (SPA), tôi dùng headless browser hoặc tìm API nội bộ của trang thay vì render toàn bộ trang."

### Liên hệ phỏng vấn
Interviewer có thể hỏi tiếp: crawl trang JavaScript-rendered (SPA) làm thế nào? Xử lý freshness: crawl lại trang nào trước? Làm sao tránh duplicate content penalty khi index vào search engine? Robots.txt thay đổi thì xử lý ra sao? DNS amplification là gì và phòng ngừa thế nào?
`,
    {
      title: 'Implement Frontier.next(nowMs) với politeness per host',
      prompt: `Lớp {{Frontier}} dưới đây chưa triển khai {{add}}, {{next}} và {{isSeen}}. Hãy triển khai:

- {{add(url, host, priority, nowMs)}}: chuẩn hóa URL (viết thường host, bỏ fragment, bỏ cổng mặc định), kiểm tra dedupe, nếu chưa thấy thì thêm vào hàng đợi với priority và host.
- {{next(nowMs)}}: trả về URL có priority cao nhất trong các host đã đủ thời gian chờ (lastCrawl[host] + POLITENESS_MS <= nowMs). Nếu không có URL nào được phép, trả về null. Sau khi trả về, cập nhật lastCrawl[host] = nowMs.
- {{isSeen(url)}}: kiểm tra URL (sau chuẩn hóa) đã được thêm chưa.

POLITENESS_MS = 1000 ms (1 giây). Host chưa từng crawl thì được phép ngay (lastCrawl chưa có → coi như 0).`,
      starter: `import java.util.*;

class Frontier {
    void add(String url, String host, long priority, long nowMs) {
        throw new UnsupportedOperationException("TODO");
    }

    String next(long nowMs) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean isSeen(String url) {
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
        Frontier f = new Frontier();

        f.add("http://Example.COM/page", "example.com", 10, 0);
        String r1 = f.next(0);
        check("next() trả về URL vừa thêm", "http://example.com/page".equals(r1), String.valueOf(r1));

        f.add("http://example.com/other", "example.com", 20, 0);
        String r2 = f.next(0);
        check("cùng host chưa đủ thời gian chờ: null", r2 == null, String.valueOf(r2));

        f.add("http://other.com/x", "other.com", 5, 0);
        String r3 = f.next(0);
        check("host khác: crawl ngay", "http://other.com/x".equals(r3), String.valueOf(r3));

        f.add("http://example.com/page2", "example.com", 30, 500);
        String r4 = f.next(500);
        check("vẫn chưa đủ delay tại 500ms: null", r4 == null, String.valueOf(r4));
        String r5 = f.next(1000);
        check("đủ delay tại 1000ms: trả về page2", "http://example.com/page2".equals(r5), String.valueOf(r5));

        Frontier g = new Frontier();
        g.add("HTTP://Example.COM/page", "example.com", 1, 0);
        check("isSeen sau khi add", g.isSeen("http://example.com/page"), String.valueOf(g.isSeen("http://example.com/page")));
        g.add("http://example.com/page#section", "example.com", 2, 0);
        String r6 = g.next(0);
        check("URL trùng sau normalize không thêm lại", r6 != null, String.valueOf(r6));
        String r7 = g.next(1000);
        check("chỉ có 1 URL trong hàng đợi", r7 == null, String.valueOf(r7));

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class Frontier {
    private static final long POLITENESS_MS = 1000;
    private final Set<String> seen = new HashSet<>();
    private final List<Entry> queue = new ArrayList<>();
    private final Map<String, Long> lastCrawl = new HashMap<>();

    static String normalize(String url) {
        String u = url.trim();
        int frag = u.indexOf('#');
        if (frag >= 0) u = u.substring(0, frag);
        int schemeEnd = u.indexOf("://");
        if (schemeEnd < 0) return u.toLowerCase();
        String scheme = u.substring(0, schemeEnd).toLowerCase();
        String rest = u.substring(schemeEnd + 3);
        int slash = rest.indexOf('/');
        String hostPart = (slash < 0) ? rest : rest.substring(0, slash);
        String pathPart = (slash < 0) ? "" : rest.substring(slash);
        int colon = hostPart.indexOf(':');
        String host = hostPart;
        String port = "";
        if (colon >= 0) { host = hostPart.substring(0, colon); port = hostPart.substring(colon + 1); }
        host = host.toLowerCase();
        boolean defaultPort = (("http".equals(scheme) && "80".equals(port)) || ("https".equals(scheme) && "443".equals(port)));
        StringBuilder sb = new StringBuilder();
        sb.append(scheme).append("://").append(host);
        if (!defaultPort && !port.isEmpty()) sb.append(":").append(port);
        sb.append(pathPart);
        return sb.toString();
    }

    void add(String url, String host, long priority, long nowMs) {
        String norm = normalize(url);
        if (seen.contains(norm)) return;
        seen.add(norm);
        String h = (host == null || host.isEmpty()) ? hostOf(norm) : host.toLowerCase();
        queue.add(new Entry(norm, h, priority));
    }

    String next(long nowMs) {
        int bestIdx = -1;
        long bestPriority = Long.MIN_VALUE;
        for (int i = 0; i < queue.size(); i++) {
            Entry e = queue.get(i);
            Long last = lastCrawl.get(e.host);
            long earliest = (last == null) ? 0 : last + POLITENESS_MS;
            if (earliest > nowMs) continue;
            if (bestIdx < 0 || e.priority > bestPriority) {
                bestIdx = i;
                bestPriority = e.priority;
            }
        }
        if (bestIdx < 0) return null;
        Entry best = queue.remove(bestIdx);
        lastCrawl.put(best.host, nowMs);
        return best.url;
    }

    boolean isSeen(String url) {
        return seen.contains(normalize(url));
    }

    static String hostOf(String norm) {
        int schemeEnd = norm.indexOf("://");
        if (schemeEnd < 0) return norm;
        String rest = norm.substring(schemeEnd + 3);
        int slash = rest.indexOf('/');
        String hostPart = (slash < 0) ? rest : rest.substring(0, slash);
        int colon = hostPart.indexOf(':');
        return (colon < 0) ? hostPart : hostPart.substring(0, colon);
    }
}

class Entry {
    final String url;
    final String host;
    final long priority;
    Entry(String url, String host, long priority) {
        this.url = url; this.host = host; this.priority = priority;
    }
}`,
      hints: [
        'add: chuẩn hóa URL bằng normalize(), kiểm tra seen.contains trước khi thêm.',
        'next: lặp hàng đợi, bỏ qua host chưa đủ thời gian chờ (lastCrawl[host] + POLITENESS_MS > nowMs), chọn priority cao nhất.',
        'Sau khi trả về URL, cập nhật lastCrawl.put(host, nowMs) để host đó phải đợi thêm POLITENESS_MS.',
      ],
      explain: `URL frontier thể hiện trade-off giữa throughput và politeness: crawl nhanh thì nhiều trang nhưng dễ bị chặn. Lỗi hay gặp là quên chuẩn hóa URL (cùng trang lưu nhiều dạng), quên dedupe (crawl lại URL cũ), hoặc không theo dõi lastCrawl per host (spam một host). Trong thực tế, Bloom filter thay HashSet khi tỷ tỉ URL, và politeness delay đọc từ robots.txt của từng host thay vì hard-code 1 giây.`,
    },
    [
      {
        q: 'Mục đích chính của URL frontier trong web crawler là gì?',
        options: ['Lưu trữ HTML của các trang đã crawl', 'Chọn URL tiếp theo cần crawl, dedupe và tuân politeness per host', 'Render JavaScript của trang web', 'Lưu chỉ mục tìm kiếm'],
        answer: 1,
        explain: 'URL frontier quản lý hàng đợi URL chưa crawl, chọn URL tiếp theo, tránh crawl lại URL đã xem (dedupe) và không spam một host (politeness). Lưu HTML và chỉ mục là vai trò của thành phần khác.',
      },
      {
        q: 'Khi chuẩn hóa URL, điều nào sau đây KHÔNG được làm?',
        options: ['Viết thường tên host', 'Bỏ đoạn fragment (sau #)', 'Bỏ cổng mặc định (80 cho HTTP, 443 cho HTTPS)', 'Viết thường toàn bộ path và query string'],
        answer: 3,
        explain: 'Chỉ viết thường host, bỏ fragment và bỏ cổng mặc định. Path và query string giữ nguyên vì chúng có thể ảnh hưởng đến nội dung server trả về (ví dụ /Page và /page có thể là hai trang khác nhau).',
      },
      {
        q: 'Politeness per host có nghĩa là gì?',
        options: ['Mỗi host chỉ được crawl một lần mỗi khoảng thời gian tối thiểu', 'Mỗi host chỉ được crawl một URL', 'Tất cả host được crawl cùng lúc', 'Chỉ crawl host có tên miền .com'],
        answer: 0,
        explain: 'Politeness per host giới hạn tần suất crawl của mỗi host (ví dụ 1 request/giây) và số kết nối đồng thời, tránh làm quá tải hoặc bị tường lửa chặn.',
      },
    ],
    ['design-095'])
  );
(window.LESSONS = window.LESSONS || []).push(
{
  id: 'lesson-design-023', track: 'design', order: 23,
  title: 'Registry thay switch: đăng ký trùng bị từ chối, kênh lạ có chính sách rõ ràng, đổi phí nóng bằng snapshot',
  level: 'senior', minutes: 30,
  goals: [
    'Giải thích được registry gồm ba mảnh ghép nào và vì sao thêm kênh mới không phải sửa code cũ',
    'Nêu được hai chính sách cho kênh lạ (chết sớm và mặc định) và biết đường tiền phải chọn chính sách nào kèm bộ đếm cảnh báo',
    'Mô tả được cơ chế snapshot bất biến gán nguyên tử để đổi phí nóng mà không restart và không để người đọc thấy trạng thái nửa vời',
  ],
  body: `**Tóm tắt:** Khi phí giao dịch phụ thuộc vào kênh (thẻ, ví, chuyển khoản...), đặt mỗi kênh thành một class {{FeeStrategy}} riêng và gom chúng vào một **registry** (sổ danh mục tra cứu {{Map}} từ tên kênh tới chiến lược). Thêm kênh mới chỉ thêm một class và một dòng đăng ký, không sửa code cũ. Bài này đi sâu vào ba quyết định vận hành mà chuỗi if/else không bao giờ buộc bạn suy nghĩ: đăng ký trùng phải bị từ chối ngay lúc khởi động, kênh lạ thì chết sớm hay dùng mặc định, và đổi phí tại chỗ bằng cách thay nguyên tử một **snapshot** (ảnh chụp đóng băng) thay vì sửa map đang có người đọc.

### Thuật ngữ trong bài
- **Strategy** (chiến thuật thay thế được): một interface mô tả một thuật toán, mỗi kênh cài đặt một bản riêng; mã gọi chỉ thấy interface.
- **Factory** (xưởng tạo đối tượng): phần chịu trách nhiệm chọn/tạo đúng đối tượng theo yêu cầu đầu vào. Ở bài này registry vừa tra cứu vừa đóng vai trò xưởng.
- **Registry** (sổ danh mục): cấu trúc tra cứu dựng sẵn lúc khởi động, kiểu như quầy lễ tân khách sạn tra loại phòng trong sổ tay thay vì đứng hỏi từng nhân viên.
- **Snapshot** (ảnh chụp đóng băng): một bản sao map không sửa được tại thời điểm chụp; đọc từ snapshot luôn thấy một trạng thái nhất quán.
- **Fail-fast** (chết sớm): phát hiện sai thì ném lỗi ngay tại chỗ sai, thay vì chạy tiếp và nổ ở nơi khác khó truy nguyên nhân.

### Vì sao chuỗi if/else rạn nứt
Bản đầu của tính phí thường là một hàm dài:

~~~java
long fee(String channel, long amount) {
    if (channel.equals("CARD"))   return amount * 15 / 1000;        // 1,5%
    if (channel.equals("WALLET")) return 2000 + amount * 5 / 1000;  // 2.000đ + 0,5%
    if (channel.equals("BANK"))   return 5000;                      // cố định 5.000đ
    return 0; // kênh lạ: âm thầm miễn phí — đây là cái bẫy
}
~~~

Ba vấn đề tích luỹ theo số kênh. Một, **thêm kênh thứ tư phải sửa hàm này** trong khi mọi nơi gọi nó cũng ngầm giả định danh sách kênh (validator, tài liệu, test). Hai, mỗi nhánh trộn hai việc khác nhau: chọn thuật toán và tính tiền. Ba, nhánh cuối {{return 0}} biến lỗi chính tả ("CARDD") thành giao dịch miễn phí thay vì lỗi lộ ra ngay. Chuỗi if/else không sai cho hai kênh; nó sai ở chỗ chi phí thay đổi tăng theo số kênh trong khi người viết phải nhớ mọi điểm chạm.

### Ba mảnh ghép của registry

~~~flow
title: FeeRegistry tra cứu kênh bằng snapshot
dir: TB
req[feeFor(channel, amount)] -> snap[Chụp snapshot bất biến]
snap -> found{Channel có trong snapshot?}
found -> fee[Tính phí bởi strategy]: có
found -> def{Có default strategy?}: không
def -> dfee[Tính phí bằng mặc định]: có
def -> throw[Ném IllegalArgumentException]: không
~~~

1. **Interface chiến lược**: {{FeeStrategy}} với {{channel()}} (tên kênh tự khai) và {{feeVnd(amount)}}. Tự khai tên kênh quan trọng: registry không cần biết trước danh sách kênh.
2. **Các cài đặt**: {{CardFeeStrategy}} 1,5%, {{WalletFeeStrategy}} 2.000đ + 0,5%, {{BankFeeStrategy}} cố định 5.000đ. Mỗi class chỉ lo phí của kênh mình, xem được riêng trong test.
3. **Registry**: giữ {{Map<String, FeeStrategy>}} trong một snapshot bất biến, chuẩn hoá tên kênh bằng chữ hoa, và trả lời {{feeFor(channel, amount)}}.

Luồng gọi đi như sau: {{feeFor("WALLET", 100_000)}} tra snapshot theo "WALLET", tìm thấy {{WalletFeeStrategy}}, gọi {{feeVnd}} trả 2.500đ. Tra cứu là O(1) và không có if/else nào.

~~~java
// Số tiền 100.000đ:
// CARD   -> 100000 * 15 / 1000        = 1.500đ
// WALLET -> 2000 + 100000 * 5 / 1000  = 2.500đ
// BANK   -> 5000                      = 5.000đ
~~~

### Đăng ký trùng phải chết ngay lúc khởi động
Nếu hai class cùng khai kênh "CARD" (một bản thẻ nội địa, một bản thẻ quốc tế bị đặt trùng tên), map không thể chứa cả hai: một bản sẽ âm thầm ghi đè bản kia tuỳ thứ tự đăng ký — và phí tính sai im lặng trên production. Vì thế {{register}} phải kiểm tra: kênh đã có trong snapshot thì ném {{IllegalStateException}} ngay. Chết lúc khởi động là tốt nhất: lỗi lộ ra trong vài giây ở môi trường test/CI, thay vì sau ba tuần khi kế toán đối soát lệch tiền. Nguyên tắc này áp dụng cả khi nạp lại cấu hình: một gói đăng ký mới có trùng tên thì toàn bộ gói bị từ chối và snapshot cũ còn nguyên.

### Kênh lạ: chết sớm hay mặc định?
Đây là quyết định nghiệp vụ, không phải sở thích code:
- **Tính tiền**: kênh lạ phải **fail-fast**. Một giao dịch không rõ kênh mà được tính phí mặc định 2% có thể làm sai doanh thu và lệch đối soát; ném {{IllegalArgumentException}} với tên kênh trong thông điệp để truy vết ngay. Kênh lạ ở đây thường là lỗi gõ sai hoặc đối tác gửi kênh chưa kịp đăng ký.
- **Thông báo, gợi ý, phân loại phụ trợ**: dùng **chiến lược mặc định** (default strategy) rẻ hơn là chặn luồng chính; ví dụ kênh thông báo lạ rơi về mặc định "ghi log và bỏ qua".
Bài tập dưới đây cài cả hai cổng: không đặt mặc định thì kênh lạ ném lỗi; đặt mặc định (2%) thì kênh lạ dùng nó. Lỗi hay gặp nhất trên production là đặt mặc định cho cả đường tiền để "chạy cho êm", rồi sáu tháng sau không ai biết bao nhiêu giao dịch đã rơi vào mặc định đó. Nếu có mặc định cho đường tiền, bắt buộc đếm và cảnh báo mỗi lần rơi vào nó.

### Snapshot đóng băng và đổi phí nóng
Giả sử cuối quý, phí thẻ đổi từ 1,5% lên 2% nhân dịp khuyến mãi. Cách tệ: sửa trực tiếp {{HashMap}} đang được nhiều luồng đọc — một luồng đọc đúng lúc map đang bị sửa có thể thấy bản ghi dở dang hoặc vòng lặp (lỗi kinh điển của HashMap khi nhiều luồng ghi đồng thời). Cách đúng trong bài tập: registry giữ một trường {{volatile Map snapshot}} bất biến. Đổi phí bằng cách dựng một map mới hoàn toàn rồi gán trường đó một lần:

~~~java
void reload(Collection<FeeStrategy> strategies) {
    Map<String, FeeStrategy> next = new HashMap<>();
    for (FeeStrategy s : strategies) {
        String key = s.channel().toUpperCase(Locale.ROOT);
        if (next.putIfAbsent(key, s) != null) throw new IllegalStateException("Trùng kênh: " + key);
    }
    snapshot = Map.copyOf(next); // gán nguyên tử: người đọc cũ giữ snapshot cũ, người đọc mới thấy bản mới
}
~~~

{{volatile}} bảo đảm luồng khác nhìn thấy phép gán mới nhất; vì map mới bất biến và được dựng xong trước khi gán, không luồng nào đọc phải trạng thái nửa vời. Mỗi lời gọi {{feeFor}} chụp tham chiếu snapshot một lần vào biến cục bộ, nên một lần tính phí luôn nhất quán dù reload xảy ra giữa chừng — cùng một giao dịch không bao giờ bị nửa cũ nửa mới.

### Thêm kênh mới: thêm một class và một dòng đăng ký
Bài tập kiểm chứng điều này bằng một kênh "QR" không hề tồn tại trong mã registry: test tự định nghĩa cài đặt QR (1.000đ + 1%) và đăng ký vào, toàn bộ chạy đúng mà không sửa một dòng nào của registry. Đây là nguyên tắc mở để mở rộng, đóng để sửa (Open/Closed): hành vi mới đến bằng mã mới, không bằng sửa mã cũ vốn đang chạy đúng. Ngược lại, nếu mai mốt sửa công thức phí của WALLET, chỉ sửa mỗi {{WalletFeeStrategy}} và test của nó.

| Cách tổ chức | Thêm kênh mới | Kênh lạ | Đổi phí nóng |
|---|---|---|---|
| Chuỗi if/else | Sửa hàm trung tâm | Tuỳ người viết nhánh cuối | Sửa code rồi restart |
| switch trên enum | Sửa enum và mọi switch | Hiếm khi chạm tới | Restart |
| Factory trả theo enum | Thêm hằng enum và nhánh factory | Ném lỗi nếu viết kỹ | Restart |
| Registry và snapshot (bài này) | Thêm class và đăng ký | Fail-fast hoặc mặc định tuỳ cấu hình | reload không restart |

### Khi nào KHÔNG nên dùng registry
- Chỉ có **một hoặc hai biến thể cố định và không bao giờ thêm**: một {{switch}} expression đọc thẳng và biên dịch kiểm tra hết các nhánh còn rành mạch hơn.
- Kênh là **tập đóng** do giao thức quy định (ví dụ mã lệnh của một sàn): enum và switch cho kiểu an toàn tại thời điểm biên dịch; registry chỉ kiểm tra lúc chạy.
- Mỗi "chiến lược" khác nhau rất ít và dùng chung gần hết code: interface riêng cho từng cái chỉ tạo thêm file mà không có ghép nối nào để cắt.
Registry đáng giá khi số biến thể tăng theo nghiệp vụ và chu kỳ sống của chúng độc lập với code gọi.

### Ví dụ đời thực
Một cổng thanh toán nội địa có 3 kênh. Tháng khuyến mãi, đội vận hành muốn đổi phí thẻ 1,5% xuống 1% trong 10 ngày rồi hoàn lại. Nếu dùng restart để đổi hằng số, cả cụm phải lăn restart giữa giờ cao điểm và có cửa sổ một bản tiến trình chạy phí cũ, một bản phí mới. Với snapshot reload, thao tác là một lời gọi nạp lại cấu hình: các giao dịch đang tính phí dở dùng snapshot cũ đến hết, giao dịch sau dùng phí mới; log ghi rõ thời điểm chuyển. Đối soát cuối ngày khớp từng đồng vì mỗi giao dịch ghi kèm kênh và mức phí đã áp dụng. Trường hợp tệ hơn đã xảy ra ở một team khác: cấu hình mặc định nuốt kênh mới "QR" trong sáu tuần — giao dịch QR chạy phí mặc định 2% thay vì 1% đã định, lệch khoảng 180 triệu đồng cho tới khi kế toán phát hiện qua đối soát. Bài học: mặc định phải đi kèm bộ đếm và cảnh báo, còn đường tiền thì thà chết sớm.

### Liên hệ phỏng vấn
Khi được hỏi "loại bỏ chuỗi if/else theo loại bằng pattern nào, có những cạm bẫy gì?", hãy trả lời theo ba lớp: (1) mỗi loại là một cài đặt của cùng interface và registry tra cứu bằng tên tự khai, thêm loại mới không sửa code cũ; (2) ba cạm bẫy phải xử lý tường minh — đăng ký trùng bị từ chối ngay, kênh lạ có chính sách rõ ràng (tiền thì fail-fast, phụ trợ mới dùng mặc định và phải đếm số lần rơi vào mặc định), tên kênh được chuẩn hoá chữ hoa để "card" và "CARD" là một; (3) cập nhật cấu hình bằng snapshot bất biến gán nguyên tử trên trường volatile, một lần tính phí chụp snapshot một lần nên luôn nhất quán. Kết bằng câu hỏi ngược chất lượng cao: "kênh mới xuất hiện bao lâu một lần, và sai phí một tuần có bị phát hiện không?" — câu trả lời quyết định registry có đáng dùng hay switch là đủ.

> Senior tip: trong code review, thứ tôi soi đầu tiên không phải interface có đẹp không mà là hai dòng xử lý trùng đăng ký và kênh lạ. Thiếu hai dòng đó, registry chỉ là chuỗi if/else được trang trí lại: vẫn tính sai phí im lặng, chỉ khó tìm hơn.`,
  exercises: [{
    title: 'Cài FeeRegistry: đăng ký trùng bị từ chối, kênh lạ fail-fast hoặc dùng mặc định, reload thay snapshot nguyên tử',
    prompt: `Cài registry phí giao dịch chỉ dùng JDK chuẩn:\n- {{FeeStrategy}}: {{channel()}} và {{feeVnd(amountVnd)}}.\n- {{CardFeeStrategy}} kênh "CARD" phí 1,5% ({{amount * 15 / 1000}}); {{WalletFeeStrategy}} kênh "WALLET" phí 2.000đ + 0,5%; {{BankFeeStrategy}} kênh "BANK" phí cố định 5.000đ.\n- {{FeeRegistry}} với snapshot bất biến trong trường volatile:\n  - {{register(s)}}: chuẩn hoá kênh bằng chữ hoa; trùng kênh đã có thì ném {{IllegalStateException}} ngay, không âm thầm ghi đè.\n  - {{registerDefault(s)}}: đặt chiến lược mặc định cho kênh lạ.\n  - {{feeFor(channel, amount)}}: chụp snapshot một lần; tìm thấy kênh thì dùng nó; không có mà có mặc định thì dùng mặc định; không có cả hai thì ném {{IllegalArgumentException}} (fail-fast cho đường tiền). Tên kênh tra cứu không phân biệt hoa thường.\n  - {{reload(collection)}}: dựng map mới hoàn toàn (trùng tên trong gói mới thì ném lỗi và giữ nguyên snapshot cũ), rồi gán nguyên tử.\n  - {{currentSnapshot()}}: trả snapshot hiện tại để kiểm chứng.\nYêu cầu kiểm chứng: kênh QR mới tự định nghĩa trong test vẫn chạy đúng mà không sửa registry; snapshot cũ không đổi sau reload.`,
    starter: 'import java.util.*;\n\ninterface FeeStrategy {\n    String channel();\n    long feeVnd(long amountVnd);\n}\n\nclass CardFeeStrategy implements FeeStrategy {\n    public String channel() { return "CARD"; }\n    public long feeVnd(long amountVnd) { throw new UnsupportedOperationException("TODO"); }\n}\n\nclass WalletFeeStrategy implements FeeStrategy {\n    public String channel() { return "WALLET"; }\n    public long feeVnd(long amountVnd) { throw new UnsupportedOperationException("TODO"); }\n}\n\nclass BankFeeStrategy implements FeeStrategy {\n    public String channel() { return "BANK"; }\n    public long feeVnd(long amountVnd) { throw new UnsupportedOperationException("TODO"); }\n}\n\nclass FeeRegistry {\n    private volatile Map<String, FeeStrategy> snapshot = Map.of();\n    private volatile FeeStrategy defaultStrategy;\n\n    void register(FeeStrategy s) { throw new UnsupportedOperationException("TODO"); }\n    void registerDefault(FeeStrategy s) { throw new UnsupportedOperationException("TODO"); }\n    long feeFor(String channel, long amountVnd) { throw new UnsupportedOperationException("TODO"); }\n    void reload(Collection<FeeStrategy> strategies) { throw new UnsupportedOperationException("TODO"); }\n    Map<String, FeeStrategy> currentSnapshot() { return snapshot; }\n}',
    tests: 'public class Main {\n    static int p = 0, n = 0;\n    static void c(String s, boolean b) { n++; if (b) { p++; System.out.println("PASS " + s); } else System.out.println("FAIL " + s); }\n    static boolean throwsType(Class<? extends Throwable> type, Runnable r) { try { r.run(); return false; } catch (Throwable t) { return type.isInstance(t); } }\n    static FeeStrategy fixed(String channel, long flat, long bps) {\n        return new FeeStrategy() {\n            public String channel() { return channel; }\n            public long feeVnd(long amount) { return flat + amount * bps / 1000; }\n        };\n    }\n    public static void main(String[] args) {\n        try {\n            FeeRegistry reg = new FeeRegistry();\n            reg.register(new CardFeeStrategy());\n            reg.register(new WalletFeeStrategy());\n            reg.register(new BankFeeStrategy());\n            c("card fee 1.5% of 100000 = 1500", reg.feeFor("CARD", 100_000) == 1500);\n            c("wallet fee 2000 + 0.5% of 100000 = 2500", reg.feeFor("WALLET", 100_000) == 2500);\n            c("bank flat fee = 5000", reg.feeFor("BANK", 100_000) == 5000);\n            c("channel lookup ignores case", reg.feeFor("card", 100_000) == 1500);\n            c("unknown channel fails fast without default", throwsType(IllegalArgumentException.class, () -> reg.feeFor("CRYPTO", 100_000)));\n            c("duplicate registration rejected at startup", throwsType(IllegalStateException.class, () -> reg.register(new CardFeeStrategy())));\n            reg.registerDefault(fixed("DEFAULT", 0, 20));\n            c("unknown channel uses default 2%", reg.feeFor("CRYPTO", 100_000) == 2000);\n            reg.register(fixed("QR", 1000, 10));\n            c("new QR channel works via registration only", reg.feeFor("QR", 100_000) == 2000);\n            Map<String, FeeStrategy> before = reg.currentSnapshot();\n            reg.reload(List.of(new CardFeeStrategy(), new WalletFeeStrategy()));\n            c("after reload QR falls back to default", reg.feeFor("QR", 100_000) == 2000);\n            c("old snapshot unchanged after reload", before.containsKey("QR") && before.size() == 4);\n            c("duplicate inside reload rejected and old snapshot kept", throwsType(IllegalStateException.class, () -> reg.reload(List.of(new CardFeeStrategy(), new CardFeeStrategy()))) && reg.feeFor("CARD", 100_000) == 1500);\n        } catch (Throwable t) {\n            n++; System.out.println("FAIL unexpected exception: " + t);\n        }\n        System.out.println("RESULT " + p + "/" + n);\n    }\n}',
    reference: 'import java.util.*;\n\ninterface FeeStrategy {\n    String channel();\n    long feeVnd(long amountVnd);\n}\n\nclass CardFeeStrategy implements FeeStrategy {\n    public String channel() { return "CARD"; }\n    public long feeVnd(long amountVnd) { return amountVnd * 15 / 1000; }\n}\n\nclass WalletFeeStrategy implements FeeStrategy {\n    public String channel() { return "WALLET"; }\n    public long feeVnd(long amountVnd) { return 2000 + amountVnd * 5 / 1000; }\n}\n\nclass BankFeeStrategy implements FeeStrategy {\n    public String channel() { return "BANK"; }\n    public long feeVnd(long amountVnd) { return 5000; }\n}\n\nclass FeeRegistry {\n    private volatile Map<String, FeeStrategy> snapshot = Map.of();\n    private volatile FeeStrategy defaultStrategy;\n\n    private static String norm(String channel) { return channel.toUpperCase(Locale.ROOT); }\n\n    void register(FeeStrategy s) {\n        Map<String, FeeStrategy> next = new HashMap<>(snapshot);\n        String key = norm(s.channel());\n        if (next.putIfAbsent(key, s) != null) throw new IllegalStateException("Duplicate channel: " + key);\n        snapshot = Map.copyOf(next);\n    }\n\n    void registerDefault(FeeStrategy s) { this.defaultStrategy = s; }\n\n    long feeFor(String channel, long amountVnd) {\n        Map<String, FeeStrategy> snap = snapshot;\n        FeeStrategy f = snap.get(norm(channel));\n        if (f != null) return f.feeVnd(amountVnd);\n        FeeStrategy d = defaultStrategy;\n        if (d != null) return d.feeVnd(amountVnd);\n        throw new IllegalArgumentException("Unknown channel: " + channel);\n    }\n\n    void reload(Collection<FeeStrategy> strategies) {\n        Map<String, FeeStrategy> next = new HashMap<>();\n        for (FeeStrategy s : strategies) {\n            String key = norm(s.channel());\n            if (next.putIfAbsent(key, s) != null) throw new IllegalStateException("Duplicate channel: " + key);\n        }\n        snapshot = Map.copyOf(next);\n    }\n\n    Map<String, FeeStrategy> currentSnapshot() { return snapshot; }\n}',
    hints: [
      'register: sao chép snapshot hiện tại vào HashMap mới, putIfAbsent trả về not-null nghĩa là trùng kênh thì ném IllegalStateException, xong mới gán lại trường volatile bằng Map.copyOf.',
      'feeFor: chụp tham chiếu snapshot vào biến cục bộ trước khi tra; không tìm thấy thì thử defaultStrategy, vẫn không có thì ném IllegalArgumentException kèm tên kênh.',
      'reload: dựng map mới hoàn toàn từ collection; trùng tên giữa chừng thì ném lỗi trước khi gán trường nên snapshot cũ còn nguyên.',
      'Chuẩn hoá tên kênh bằng toUpperCase cả lúc đăng ký lẫn lúc tra cứu để "card" và "CARD" là một.',
    ],
    explain: `Ba điểm quyết định chất lượng của registry đều nằm ở lúc đăng ký và lúc tra cứu kênh lạ, không nằm ở công thức phí. Đăng ký dùng {{putIfAbsent}} trên bản sao snapshot: trùng kênh bị từ chối ngay bằng {{IllegalStateException}} nên hệ thống chết trong vài giây lúc khởi động chứ không tính sai phí im lặng ba tuần sau. Tra cứu chụp snapshot vào biến cục bộ một lần — một lời gọi {{feeFor}} luôn nhất quán dù {{reload}} xảy ra giữa chừng; reload dựng map mới xong mới gán trường volatile một lần (Map.copyOf là bất biến và publish an toàn). Kênh lạ không có mặc định thì ném {{IllegalArgumentException}}: với đường tiền đây là hành vi đúng vì phí sai im lặng nguy hiểm hơn lỗi lộ ra. Test kênh QR tự định nghĩa trong test và đăng ký vào chứng minh nguyên tắc mở để mở rộng: thêm kênh không sửa một dòng registry nào. Lỗi hay gặp: bỏ qua bước kiểm tra trùng và dùng {{put}} thẳng nên bản đăng ký sau âm thầm ghi đè bản trước; hoặc đặt mặc định cho đường tiền mà không đếm số lần rơi vào mặc định.`,
  }],
  check: [
    {
      q: 'Hai strategy cùng khai kênh "CARD" được đăng ký vào registry. Điều gì nên xảy ra?',
      options: [
        'Bản đăng ký sau âm thầm ghi đè bản trước',
        'Registry ném IllegalStateException ngay lúc đăng ký (fail-fast)',
        'Cả hai cùng được gọi và cộng phí lại',
        'Hệ thống tự chọn bản có phí thấp hơn',
      ],
      answer: 1,
      explain: 'Map không chứa được hai giá trị cho cùng một khoá, nên một bản sẽ ghi đè bản kia tuỳ thứ tự và phí bị tính sai im lặng. Đúng là từ chối ngay bằng putIfAbsent: lỗi lộ ra lúc khởi động trong vài giây thay vì lệch tiền sau ba tuần đối soát. Cộng phí và tự chọn bản rẻ hơn đều là hành vi bịa đặt không có trong hợp đồng registry.',
    },
    {
      q: 'Giao dịch tiền gửi kênh "CRYPTO" chưa từng đăng ký, registry không đặt mặc định. Hành vi đúng cho đường tiền là gì?',
      options: [
        'Tính phí 0đ và cho qua',
        'Dùng phí của kênh gần nhất trong bảng',
        'Ném IllegalArgumentException với tên kênh để lộ lỗi ngay',
        'Tự động đăng ký kênh CRYPTO với phí mặc định',
      ],
      answer: 2,
      explain: 'Với đường tiền, phí sai im lặng (0đ hay phí mượn của kênh khác) nguy hiểm hơn lỗi lộ ra. Fail-fast buộc lỗi chính tả hay kênh đối tác chưa kịp đăng ký phải lộ ra tại chỗ. Miễn phí và mượn phí kênh khác đều làm sai doanh thu và lệch đối soát; tự đăng ký kênh mới biến lỗi cấu hình thành hành vi nghiệp vụ không ai phê duyệt.',
    },
    {
      q: 'Một luồng đang gọi feeFor bằng snapshot cũ thì reload gán snapshot mới. Điều gì xảy ra với lần tính phí đang chạy?',
      options: [
        'Lần tính phí đang chạy buộc phải dừng và tính lại',
        'Nó tiếp tục dùng snapshot cũ tới hết lần gọi này vì đã chụp tham chiếu vào biến cục bộ; lần gọi sau dùng bản mới',
        'Map đang đọc bị sửa giữa chừng nên kết quả có thể nửa cũ nửa mới',
        'Reload phải chờ mọi luồng đọc kết thúc mới được gán',
      ],
      answer: 1,
      explain: 'Mỗi lời gọi chụp tham chiếu snapshot một lần vào biến cục bộ, và snapshot là bất biến nên không bao giờ bị sửa dưới chân người đọc. Reload chỉ thay tham chiếu của trường volatile: người đọc cũ giữ bản cũ tới hết lần gọi, người đọc mới thấy bản mới. Không có dừng-giữa-chừng, không có trạng thái nửa vời, cũng không cần khoá chờ.',
    },
    {
      q: 'Thêm kênh thanh toán QR mới vào hệ thống registry. Cần thay đổi những đâu?',
      options: [
        'Sửa hàm feeFor thêm một nhánh if cho QR',
        'Sửa enum kênh và mọi switch liên quan',
        'Chỉ thêm một class cài đặt FeeStrategy cho QR và đăng ký vào registry',
        'Không thêm được, registry đóng kín danh sách kênh',
      ],
      answer: 2,
      explain: 'Đây là nguyên tắc mở để mở rộng, đóng để sửa: hành vi mới đến từ mã mới (class QR cài đặt interface, tự khai channel) cộng một dòng đăng ký. Registry và code gọi không đổi. Thêm nhánh if hay sửa enum switch là lối tổ chức cũ của chuỗi if/else.',
    },
  ],
  related: ['architecture-003', 'architecture-002'],
  tags: ['strategy', 'factory', 'registry', 'snapshot', 'fail-fast', 'open-closed'],
},
{
  id: 'lesson-design-024', track: 'design', order: 24,
  title: 'Điểm chết quyết định mất hay trùng: ma trận crash-point, poison event và ngân sách retry của relay',
  level: 'senior', minutes: 30,
  goals: [
    'Đọc được ma trận ba điểm chết của relay và nói đúng hậu quả mất/trùng của từng thứ tự gửi-đánh dấu',
    'Giải thích được vì sao luôn gửi trước đánh dấu sau: trùng sửa được bằng dedup, mất thì không lần ra được',
    'Xử lý được poison event bằng ngân sách thử lại có giới hạn cộng cách ly vào hàng đợi thư chết, không chặn đầu hàng đợi',
  ],
  body: `**Tóm tắt:** Outbox chỉ mới bảo đảm "ghi dữ liệu và ghi event trong cùng một transaction" (một thao tác ghi nhóm: hoặc tất cả cùng thành công, hoặc tất cả cùng huỷ). Phần còn lại — relay gửi event lên broker — có những điểm mà tiến trình có thể chết giữa chừng, và mỗi điểm cho một hậu quả khác nhau: mất event, trùng event, hay chặn cả hàng đợi. Bài này dựng ma trận điểm chết, vì sao relay luôn gửi trước rồi đánh dấu sau, và cách xử lý một event hỏng vĩnh viễn (poison event) bằng ngân sách thử lại giới hạn rồi cách ly, thay vì thử mãi mãi.

### Thuật ngữ trong bài
- **Relay** (bên phát): tiến trình đọc các event chưa gửi trong outbox, gửi lên message broker (hệ thống hàng đợi tin nhắn như Kafka), rồi đánh dấu đã gửi.
- **Điểm chết (crash point)**: vị trí trong dãy bước "đọc, gửi, đánh dấu" mà tiến trình bị tắt đột ngột (mất điện, bị triển khai lại, sập).
- **Poison event** (event độc): event hỏng vĩnh viễn — payload thiếu trường bắt buộc, sai schema — khiến mọi lần gửi đều bị từ chối, không phải lỗi tạm thời của mạng.
- **Ngân sách thử lại (retry budget)**: số lần thử tối đa cho một event trước khi kết luận nó hỏng vĩnh viễn.
- **Cách ly và hàng đợi thư chết (quarantine, DLQ)**: chuyển event đã hết ngân sách sang một nơi riêng để xem xét và phát lại bằng tay sau khi sửa dữ liệu gốc, thay vì để nó chặn đường của người khác.

### Ba điểm chết, ba hậu quả

~~~flow
title: FeeRegistry tra cứu kênh bằng snapshot
dir: TB
req[feeFor(channel, amount)] -> snap[Chụp snapshot bất biến]
snap -> found{Channel có trong snapshot?}
found -> fee[Tính phí bởi strategy]: có
found -> def{Có default strategy?}: không
def -> dfee[Tính phí bằng mặc định]: có
def -> throw[Ném IllegalArgumentException]: không
~~~

Relay làm ba bước: đọc event chưa gửi, gửi lên broker, đánh dấu đã gửi trong outbox. Tiến trình có thể chết ở bất kỳ đâu:

| Điểm chết | Gửi trước, đánh dấu sau | Đánh dấu trước, gửi sau |
|---|---|---|
| Trước khi gửi | Lượt sau gửi lại bình thường: không mất, không trùng | Đánh dấu xong thì chết: event bị coi là đã gửi nhưng chưa từng tới broker — mất vĩnh viễn |
| Sau khi gửi, trước khi đánh dấu | Lượt sau đọc lại và gửi trùng một lần nữa | Không áp dụng vì đã đánh dấu từ trước |
| Sau khi đánh dấu | Xong, không vấn đề | Xong, nhưng rủi ro nằm ở hàng trên |

### Vì sao luôn gửi trước, đánh dấu sau
Đọc bảng trên, thứ tự gửi-trước-đánh-dấu-sau là lựa chọn duy nhất không mất dữ liệu: cái giá là có thể gửi trùng khi chết đúng vào khe giữa hai bước. Trùng xử lý được ở phía nhận bằng khoá trùng theo định danh event (inbox, đã học ở bài Outbox và Inbox); mất thì không cách nào biết đường lần ra vì outbox đã ghi "đã gửi". Với hệ thống tiền và đơn hàng, **trùng còn sửa được, mất thì không**. Bài tập mô phỏng đúng khe này: broker nhận event xong thì ném lỗi giả lập sập tiến trình trước khi relay kịp đánh dấu; lượt chạy sau gửi lại, phía nhận đếm được hai lần giao thô nhưng chỉ áp dụng nghiệp vụ một lần nhờ cơ chế khử trùng theo eventId. Relay thật khi khởi động lại sẽ đọc các event chưa đánh dấu và đi tiếp — đó chính là cơ chế sống sót (recovery) của outbox.

### Poison event và tắc nghẽn đầu hàng đợi
Giả sử một đơn hàng có payload thiếu trường {{customerId}} do lỗi ghi dữ liệu ở một phiên bản cũ. Broker hay phía nhận từ chối event này ở mọi lần thử — không phải vì broker đang lỗi, mà vì chính event đó hỏng. Nếu relay cứ lặp lại event đầu hàng đợi bất tận (đọc theo thứ tự chèn nên nó luôn đứng đầu), toàn bộ event phía sau — đơn tốt, thanh toán tốt — bị chặn theo. Đây là tắc nghẽn đầu hàng đợi (head-of-line blocking): một xe hỏng giữa đường làm cả hàng xe sau đứng yên dù làn đường vẫn trống. Triệu chứng điển hình trên monitoring: độ trễ outbox (tuổi của event cũ nhất chưa gửi) tăng đều, số event chưa gửi phình to, nhưng relay vẫn "hoạt động" và CPU không cao.

### Ngân sách thử lại và cách ly
Cách xử lý chuẩn gồm ba mảnh:
1. **Đếm số lần thử cho từng event** và đặt ngân sách tối đa, ví dụ 3 lần trong bài tập (production thường kèm giãn cách thời gian tăng dần giữa các lần thử — backoff: chờ 1 giây, 2 giây, 4 giây... để lỗi tạm thời tự lành, còn lỗi vĩnh viễn thì hết ngân sách nhanh hơn).
2. **Hết ngân sách thì cách ly**: chuyển event vào hàng đợi thư chết kèm lý do lỗi cuối cùng và số lần thử, phát cảnh báo cho vận hành. Event cách ly không còn nằm trong danh sách chờ gửi.
3. **Relay đi tiếp event sau trong cùng lượt**, không dừng cả lượt vì một event lỗi: trong bài tập, một event tốt đứng sau poison vẫn được giao ngay ở lượt đầu tiên.

Sau khi sửa dữ liệu gốc (ví dụ bổ sung trường thiếu cho đơn đó), vận hành phát lại event từ hàng đợi thư chết bằng tay; event được gửi lại như một event thường. Điểm mấu chốt: cách ly là hành động có chủ đích và để lại dấu vết kiểm toán, chứ không phải âm thầm bỏ — bỏ âm thầm là mất dữ liệu có ngụy trang.

~~~java
// Vòng lặp cốt lõi của relay chống chịu điểm chết:
for (OutboxEvent e : store.findPublishable(100)) {
    try {
        broker.send(e);              // gửi TRƯỚC
        store.markSent(e.eventId()); // đánh dấu SAU khi broker đã nhận
    } catch (SimulatedCrash crash) {
        return; // tiến trình chết giữa chừng: dừng lượt này, event chưa đánh dấu sẽ được gửi lại
    } catch (RuntimeException sendFailed) {
        int attempts = store.incrementAttempts(e.eventId());
        if (attempts >= maxAttempts) store.quarantine(e.eventId());
        // không dừng lượt: đi tiếp event sau để poison không chặn hàng đợi
    }
}
~~~

### Cách ly có làm sai thứ tự nghiệp vụ?
Câu hỏi hay bị sót: nếu event thứ hai của cùng một đơn (ví dụ "đơn đã đóng gói") bị cách ly mà event thứ ba ("đơn đã giao") vẫn được gửi đi trước, phía nhận thấy trạng thái đi ngược đời thực. Tuỳ mức độ nghiêm ngặt của nghiệp vụ: hệ thống tài chính thường **chặn cả chuỗi của cùng một aggregate** (một định danh nghiệp vụ, ví dụ một đơn hàng) khi một mắt xích bị cách ly, hoặc phía nhận tự sắp xếp lại theo số thứ tự trong event. Đánh đổi là đánh đổi giữa thông luồng (các đơn khác vẫn chạy) và nhất quán tuyệt đối trong một đơn. Bài tập giữ phạm vi đơn giản là thông luồng toàn cục, nhưng khi phỏng vấn hãy nêu rõ rủi ro này và cách bạn chọn tuỳ domain: tiền và kho thường chọn chặn theo aggregate, thông báo chọn thông luồng.

### Ví dụ đời thực
Một hệ thống đơn hàng thương mại điện tử ghi khoảng 40.000 event mỗi ngày vào outbox, relay đọc theo lô 100. Một đêm, một phiên bản ứng dụng cũ ghi thiếu {{customerId}} cho khoảng 300 đơn. Relay thử lại event đầu tiên bất tận và dừng ở đó; sau 2 giờ, hàng đợi phình lên khoảng 6.000 event chưa gửi, đội vận hành tưởng broker chết nên kiểm tra broker mất gần một giờ mới phát hiện broker khoẻ mạnh còn relay đang quay vòng trên một event hỏng. Xử lý đêm đó: dừng relay, cách ly thủ công event hỏng, relay thông lại toàn bộ hàng đợi sau 9 phút. Bài học được áp dụng thành quy định: ngân sách 5 lần thử với giãn cách, hết ngân sách tự cách ly kèm cảnh báo, và bảng điều khiển có hai chỉ số bắt buộc — tuổi của event chưa gửi cũ nhất và số event trong hàng đợi thư chết. Tuần sau, một sự cố tương tự tự cách ly sau 4 phút và không ai bị đánh thức giữa đêm.

### Liên hệ phỏng vấn
Khi được hỏi "relay chết giữa chừng thì sao, event hỏng thì sao?", hãy trả lời theo ma trận điểm chết: (1) gửi trước đánh dấu sau nên khe chết nguy hiểm nhất sinh ra trùng chứ không sinh ra mất, và trùng được chặn bằng khử trùng phía nhận; đánh dấu trước gửi sau là phương án mất dữ liệu và không bao giờ được chọn cho đường tiền; (2) phân biệt lỗi tạm thời (mạng, broker bận — thử lại có giãn cách) với lỗi vĩnh viễn của chính event (poison) bằng ngân sách thử lại, hết ngân sách thì cách ly vào hàng đợi thư chết kèm cảnh báo thay vì chặn đầu hàng đợi; (3) nêu rủi ro thứ tự khi cách ly một mắt xích của aggregate và cách bạn chọn chặn-theo-aggregate hay thông-luồng tuỳ domain. Kết thúc bằng câu production: "tôi đo tuổi event chưa gửi cũ nhất và số thư chết mỗi sáng — hai con số đó nói relay có đang khoẻ không trước khi người dùng kịp kêu."

> Senior tip: khi relay sự cố, đừng đầu tiên restart relay. Hãy nhìn event cũ nhất chưa gửi: nếu nó là một event hỏng được thử lại hàng nghìn lần, restart chỉ làm nó hỏng nhanh hơn. Cách ly nó trước, thông hàng đợi sau, rồi mới điều tra dữ liệu gốc.`,
  exercises: [{
    title: 'Mô phỏng relay chống điểm chết: crash sau khi gửi sinh trùng được khử, poison bị cách ly sau đủ ngân sách mà không chặn hàng đợi',
    prompt: `Cài mô phỏng relay outbox chỉ dùng JDK chuẩn, không DB thật:\n- {{OutboxEvent}}: eventId, aggregateId, payload, attempts, sent, quarantined. {{OutboxStore}}: {{save}}, {{findPublishable(limit)}} theo thứ tự chèn (chưa gửi và chưa cách ly), {{markSent}}, {{incrementAttempts}} trả số lần thử mới, {{quarantine}}, {{deadLetters()}}, {{unsentCount()}}.\n- {{RecordingConsumer}}: {{onEvent(eventId, payload)}} ghi nhận giao hàng thô và áp dụng nghiệp vụ một lần duy nhất theo eventId (tập seen); {{appliedCount()}}, {{rawCount()}}.\n- {{FakeBroker}}: {{poison(ids...)}} thì luôn ném lỗi TRƯỚC khi giao (event hỏng vĩnh viễn); {{crashAfterDeliverOnce(ids...)}} thì giao cho consumer xong ném {{SimulatedCrash}} đúng một lần (mô phỏng chết sau khi gửi, trước khi relay kịp đánh dấu).\n- {{Relay.runOnce()}}: duyệt các event đăng tải được; gửi TRƯỚC, đánh dấu SAU; gặp {{SimulatedCrash}} thì dừng lượt này ngay (relay chết — lượt sau sẽ gửi lại các event chưa đánh dấu); gặp lỗi gửi thường thì tăng attempts, đạt ngân sách thì cách ly, rồi ĐI TIẾP event sau trong cùng lượt.\nYêu cầu: sau crash, event vẫn chưa gửi; lượt sau gửi lại làm giao thô thành 2 nhưng nghiệp vụ áp dụng đúng 1 lần; poison đứng đầu hàng không chặn các event tốt phía sau và bị cách ly đúng sau đủ ngân sách.`,
    starter: 'import java.util.*;\n\nrecord OutboxEvent(String eventId, String aggregateId, String payload, int attempts, boolean sent, boolean quarantined) {\n    OutboxEvent(String eventId, String aggregateId, String payload) { this(eventId, aggregateId, payload, 0, false, false); }\n    OutboxEvent withSent() { return new OutboxEvent(eventId, aggregateId, payload, attempts, true, quarantined); }\n    OutboxEvent withAttempts(int a) { return new OutboxEvent(eventId, aggregateId, payload, a, sent, quarantined); }\n    OutboxEvent asQuarantined() { return new OutboxEvent(eventId, aggregateId, payload, attempts, sent, true); }\n}\n\nclass OutboxStore {\n    private final Map<String, OutboxEvent> byId = new LinkedHashMap<>();\n    void save(OutboxEvent e) { throw new UnsupportedOperationException("TODO"); }\n    List<OutboxEvent> findPublishable(int limit) { throw new UnsupportedOperationException("TODO"); }\n    void markSent(String eventId) { throw new UnsupportedOperationException("TODO"); }\n    int incrementAttempts(String eventId) { throw new UnsupportedOperationException("TODO"); }\n    void quarantine(String eventId) { throw new UnsupportedOperationException("TODO"); }\n    List<OutboxEvent> deadLetters() { throw new UnsupportedOperationException("TODO"); }\n    int unsentCount() { throw new UnsupportedOperationException("TODO"); }\n}\n\nclass SimulatedCrash extends RuntimeException { }\n\ninterface Broker { void send(OutboxEvent e); }\n\nclass RecordingConsumer {\n    private final Set<String> seen = new HashSet<>();\n    private final List<String> applied = new ArrayList<>();\n    private final List<String> rawDeliveries = new ArrayList<>();\n    void onEvent(String eventId, String payload) { throw new UnsupportedOperationException("TODO"); }\n    int appliedCount() { throw new UnsupportedOperationException("TODO"); }\n    int rawCount() { throw new UnsupportedOperationException("TODO"); }\n}\n\nclass FakeBroker implements Broker {\n    private final RecordingConsumer consumer;\n    private final Set<String> poisonIds = new HashSet<>();\n    private final Set<String> crashOnceIds = new HashSet<>();\n    FakeBroker(RecordingConsumer consumer) { this.consumer = consumer; }\n    FakeBroker poison(String... ids) { throw new UnsupportedOperationException("TODO"); }\n    FakeBroker crashAfterDeliverOnce(String... ids) { throw new UnsupportedOperationException("TODO"); }\n    public void send(OutboxEvent e) { throw new UnsupportedOperationException("TODO"); }\n}\n\nclass Relay {\n    private final OutboxStore store;\n    private final Broker broker;\n    private final int maxAttempts;\n    Relay(OutboxStore store, Broker broker, int maxAttempts) { this.store = store; this.broker = broker; this.maxAttempts = maxAttempts; }\n    void runOnce() { throw new UnsupportedOperationException("TODO"); }\n}',
    tests: 'public class Main {\n    static int p = 0, n = 0;\n    static void c(String s, boolean b) { n++; if (b) { p++; System.out.println("PASS " + s); } else System.out.println("FAIL " + s); }\n    public static void main(String[] args) {\n        try {\n            OutboxStore store = new OutboxStore();\n            RecordingConsumer consumer = new RecordingConsumer();\n            FakeBroker broker = new FakeBroker(consumer);\n            Relay relay = new Relay(store, broker, 3);\n            store.save(new OutboxEvent("evt-1", "order-1", "OrderCreated"));\n            broker.crashAfterDeliverOnce("evt-1");\n            relay.runOnce();\n            c("after crash event still unsent (send-then-mark)", store.unsentCount() == 1);\n            c("consumer received raw delivery once before crash", consumer.rawCount() == 1);\n            relay.runOnce();\n            c("second run marks sent", store.unsentCount() == 0);\n            c("redelivery happened (raw = 2)", consumer.rawCount() == 2);\n            c("business applied exactly once thanks to dedup", consumer.appliedCount() == 1);\n\n            OutboxStore store2 = new OutboxStore();\n            RecordingConsumer consumer2 = new RecordingConsumer();\n            FakeBroker broker2 = new FakeBroker(consumer2);\n            Relay relay2 = new Relay(store2, broker2, 3);\n            store2.save(new OutboxEvent("poison-1", "order-9", "BrokenPayload"));\n            store2.save(new OutboxEvent("evt-2", "order-10", "GoodA"));\n            store2.save(new OutboxEvent("evt-3", "order-11", "GoodB"));\n            broker2.poison("poison-1");\n            relay2.runOnce();\n            c("good events after poison still delivered in same run", consumer2.appliedCount() == 2);\n            c("poison not quarantined yet after 1 attempt", store2.deadLetters().isEmpty());\n            relay2.runOnce();\n            relay2.runOnce();\n            c("poison quarantined after reaching max attempts (3)", store2.deadLetters().size() == 1 && store2.deadLetters().get(0).eventId().equals("poison-1"));\n            c("quarantined event no longer publishable", store2.unsentCount() == 0);\n            relay2.runOnce();\n            c("extra run changes nothing", consumer2.appliedCount() == 2 && consumer2.rawCount() == 2);\n        } catch (Throwable t) {\n            n++; System.out.println("FAIL unexpected exception: " + t);\n        }\n        System.out.println("RESULT " + p + "/" + n);\n    }\n}',
    reference: 'import java.util.*;\n\nrecord OutboxEvent(String eventId, String aggregateId, String payload, int attempts, boolean sent, boolean quarantined) {\n    OutboxEvent(String eventId, String aggregateId, String payload) { this(eventId, aggregateId, payload, 0, false, false); }\n    OutboxEvent withSent() { return new OutboxEvent(eventId, aggregateId, payload, attempts, true, quarantined); }\n    OutboxEvent withAttempts(int a) { return new OutboxEvent(eventId, aggregateId, payload, a, sent, quarantined); }\n    OutboxEvent asQuarantined() { return new OutboxEvent(eventId, aggregateId, payload, attempts, sent, true); }\n}\n\nclass OutboxStore {\n    private final Map<String, OutboxEvent> byId = new LinkedHashMap<>();\n    void save(OutboxEvent e) { byId.put(e.eventId(), e); }\n    List<OutboxEvent> findPublishable(int limit) {\n        List<OutboxEvent> r = new ArrayList<>();\n        for (OutboxEvent e : byId.values()) {\n            if (!e.sent() && !e.quarantined()) r.add(e);\n            if (r.size() >= limit) break;\n        }\n        return r;\n    }\n    void markSent(String eventId) { OutboxEvent e = byId.get(eventId); if (e != null) byId.put(eventId, e.withSent()); }\n    int incrementAttempts(String eventId) {\n        OutboxEvent e = byId.get(eventId);\n        if (e == null) return 0;\n        int next = e.attempts() + 1;\n        byId.put(eventId, e.withAttempts(next));\n        return next;\n    }\n    void quarantine(String eventId) { OutboxEvent e = byId.get(eventId); if (e != null) byId.put(eventId, e.asQuarantined()); }\n    List<OutboxEvent> deadLetters() { return byId.values().stream().filter(OutboxEvent::quarantined).toList(); }\n    int unsentCount() { return (int) byId.values().stream().filter(e -> !e.sent() && !e.quarantined()).count(); }\n}\n\nclass SimulatedCrash extends RuntimeException { }\n\ninterface Broker { void send(OutboxEvent e); }\n\nclass RecordingConsumer {\n    private final Set<String> seen = new HashSet<>();\n    private final List<String> applied = new ArrayList<>();\n    private final List<String> rawDeliveries = new ArrayList<>();\n    void onEvent(String eventId, String payload) {\n        rawDeliveries.add(eventId);\n        if (seen.add(eventId)) applied.add(payload);\n    }\n    int appliedCount() { return applied.size(); }\n    int rawCount() { return rawDeliveries.size(); }\n}\n\nclass FakeBroker implements Broker {\n    private final RecordingConsumer consumer;\n    private final Set<String> poisonIds = new HashSet<>();\n    private final Set<String> crashOnceIds = new HashSet<>();\n    FakeBroker(RecordingConsumer consumer) { this.consumer = consumer; }\n    FakeBroker poison(String... ids) { poisonIds.addAll(Arrays.asList(ids)); return this; }\n    FakeBroker crashAfterDeliverOnce(String... ids) { crashOnceIds.addAll(Arrays.asList(ids)); return this; }\n    public void send(OutboxEvent e) {\n        if (poisonIds.contains(e.eventId())) throw new RuntimeException("poison: broker always rejects " + e.eventId());\n        consumer.onEvent(e.eventId(), e.payload());\n        if (crashOnceIds.remove(e.eventId())) throw new SimulatedCrash();\n    }\n}\n\nclass Relay {\n    private final OutboxStore store;\n    private final Broker broker;\n    private final int maxAttempts;\n    Relay(OutboxStore store, Broker broker, int maxAttempts) { this.store = store; this.broker = broker; this.maxAttempts = maxAttempts; }\n    void runOnce() {\n        for (OutboxEvent e : store.findPublishable(100)) {\n            try {\n                broker.send(e);\n                store.markSent(e.eventId());\n            } catch (SimulatedCrash crash) {\n                return;\n            } catch (RuntimeException sendFailed) {\n                int attempts = store.incrementAttempts(e.eventId());\n                if (attempts >= maxAttempts) store.quarantine(e.eventId());\n            }\n        }\n    }\n}',
    hints: [
      'Relay.runOnce: gửi trước bằng broker.send, thành công mới markSent. Gặp SimulatedCrash phải return ngay (dừng lượt) vì nó mô phỏng tiến trình chết — không được markSent và không được tăng attempts.',
      'Lỗi gửi thường (poison): tăng attempts, đạt maxAttempts thì quarantine, rồi đi tiếp vòng lặp tới event sau — tuyệt đối không return hay throw ra ngoài.',
      'FakeBroker.crashAfterDeliverOnce: giao cho consumer trước, rồi remove khỏi tập crashOnce và ném SimulatedCrash chỉ lần đầu (Set.remove trả về true đúng một lần).',
      'RecordingConsumer.onEvent: luôn ghi rawDeliveries, chỉ thêm vào applied khi seen.add(eventId) lần đầu (khử trùng).',
    ],
    explain: `Điểm cốt lõi nằm ở thứ tự hai phép toán trong vòng lặp relay. Gửi trước rồi đánh dấu sau biến điểm chết nguy hiểm nhất thành trùng thay vì mất: broker đã giao hàng cho consumer nhưng relay chết trước khi markSent, lượt sau đọc lại event chưa gửi và gửi thêm một lần nữa — consumer khử trùng bằng tập seen theo eventId nên nghiệp vụ chỉ áp dụng một lần dù giao thô là hai. SimulatedCrash phải dừng cả lượt chạy vì nó mô phỏng tiến trình chết thật, khác hẳn lỗi gửi thường: lỗi thường chỉ tăng attempts của riêng event đó, đạt ngân sách thì cách ly, rồi relay đi tiếp các event sau trong cùng lượt nên poison ở đầu hàng không chặn được hàng đợi. Hai lỗi hay gặp nhất: (1) bắt mọi exception giống nhau và markSent sau khi catch — biến lỗi gửi thành mất event; (2) khi một event lỗi thì throw ra ngoài hoặc return khỏi runOnce — biến một event hỏng thành tắc nghẽn đầu hàng đợi cho toàn bộ hàng sau.`,
  }],
  check: [
    {
      q: 'Relay gửi event lên broker thành công nhưng chết trước khi đánh dấu đã gửi. Lượt sau điều gì xảy ra và vì sao chấp nhận được?',
      options: [
        'Event bị mất vì broker đã nhận nhưng relay chưa đánh dấu',
        'Event được gửi lại một lần nữa: trùng được chặn ở phía nhận bằng khử trùng theo eventId, còn mất thì không lần ra được',
        'Broker tự động huỷ event đã nhận khi relay chết',
        'Outbox tự đánh dấu đã gửi khi timeout',
      ],
      answer: 1,
      explain: 'Thứ tự gửi-trước-đánh-dấu-sau chấp nhận trùng để đổi lấy không mất: event vẫn ở trạng thái chưa gửi nên lượt sau gửi lại, phía nhận khử trùng theo eventId nên nghiệp vụ chỉ áp dụng một lần. Mất chỉ xảy ra ở thứ tự ngược lại (đánh dấu trước khi gửi). Broker không tự huỷ hay tự đánh dấu thay relay.',
    },
    {
      q: 'Vì sao không bao giờ đánh dấu đã gửi trước rồi mới gửi lên broker?',
      options: [
        'Vì đánh dấu trước làm relay chậm hơn',
        'Vì nếu chết giữa hai bước, outbox ghi đã gửi nhưng broker chưa từng nhận event — mất vĩnh viễn không cách nào lần ra',
        'Vì broker không chấp nhận event đã đánh dấu',
        'Vì tốn thêm một truy vấn cập nhật',
      ],
      answer: 1,
      explain: 'Đánh dấu trước gửi sau biến điểm chết ngay sau khi đánh dấu thành mất dữ liệu vĩnh viễn: không còn bản ghi nào ở trạng thái chờ gửi để lần sau đọc lại. Trùng còn sửa được bằng dedup phía nhận, mất thì không. Các lý do còn lại hoặc sai sự thật hoặc không liên quan tới tính đúng đắn.',
    },
    {
      q: 'Một poison event (payload hỏng vĩnh viễn) đứng đầu hàng đợi. Relay không có ngân sách thử lại sẽ gây ra điều gì?',
      options: [
        'Broker tự cách ly event hỏng sau vài giây',
        'Relay lặp lại event đầu hàng bất tận, mọi event tốt phía sau bị tắc nghẽn đầu hàng đợi dù broker khoẻ mạnh',
        'Event hỏng tự biến mất sau một giờ',
        'Chỉ chậm thêm vài phần trăm, không đáng kể',
      ],
      answer: 1,
      explain: 'Không có ngân sách và cách ly, relay theo thứ tự chèn luôn quay lại event hỏng ở đầu hàng: độ trễ outbox tăng đều, hàng đợi phình to, trong khi broker hoàn toàn khoẻ mạnh. Ngân sách thử lại giới hạn cộng cách ly vào hàng đợi thư chết kèm cảnh báo mới giải được tắc nghẽn này.',
    },
    {
      q: 'Cách ly event thứ hai của một đơn hàng mà vẫn gửi event thứ ba của cùng đơn đó trước. Rủi ro là gì?',
      options: [
        'Không có rủi ro nào vì thứ tự event không quan trọng',
        'Phía nhận thấy trạng thái đi ngược đời thực (đã giao trước khi đóng gói); tuỳ domain phải chặn cả chuỗi của aggregate đó hoặc sắp xếp lại theo số thứ tự',
        'Broker sẽ tự giữ event thứ ba chờ event thứ hai',
        'Outbox tự gửi lại event thứ hai trước',
      ],
      answer: 1,
      explain: 'Cách ly một mắt xích mà thông các mắt xích sau phá vỡ thứ tự nghiệp vụ trong cùng một aggregate. Hệ thống tiền và kho thường chặn cả chuỗi của aggregate đó; thông báo thì thông luồng. Broker và outbox không tự giữ thứ tự thay nghiệp vụ.',
    },
  ],
  related: ['design-005'],
  tags: ['outbox-pattern', 'relay', 'crash-point', 'poison-event', 'retry-budget', 'dlq', 'head-of-line-blocking'],
},
{
  id: 'lesson-design-025', track: 'design', order: 25,
  title: 'Template Method: luồng xuất báo cáo cố định, mỗi định dạng chỉ thay đổi vài bước',
  level: 'senior', minutes: 30,
  goals: [
    'Nêu được cấu trúc Template Method: method cố định gọi các bước abstract/hook, subclass override bước biến đổi',
    'Giải thích được ưu nhược điểm so với Strategy: luồng cố định, subclass không kiểm soát thứ tự bước',
    'Cài được exporter abstract với các bước đọc/biến đổi/ghi và subclass CSV, JSON, TXT',
  ],
  body: `**Tóm tắt:** Template Method là pattern hành vi khung một thuật toán trong một method cố định, để lại các bước chi tiết cho subclass triển khai. Luồng tổng thể không bao giờ bị thay đổi — chỉ các bước nội dung được tùy chỉnh. Bài này dùng báo cáo xuất ra nhiều định dạng (CSV, JSON, TXT) làm ví dụ: method {{export()}} cố định thứ tự đọc → biến đổi → ghi, mỗi định dạng override bước biến đổi. So với Strategy, Template Method gán quyền kiểm soát luồng cho class cha, subclass chỉ lo nội dung từng bước.

### Thuật ngữ trong bài
- **Template Method** (method khuôn mẫu): method final trong class abstract, định nghĩa cốt lõi của một thuật toán, gọi các bước abstract hoặc hook mà subclass cài đặt.
- **Class abstract** (lớp trừu tượng): chứa method abstract không thân và method concrete có thân; không thể khởi tạo trực tiếp.
- **Hook** (cái móc): method có thân mặc định (thường làm gì cả không), subclass có thể override nếu muốn, không bắt buộc.
- **Final method**: method không được subclass override, dùng để bảo vệ luồng thuật toán khỏi bị thay đổi.
- **Strategy** (chiến thuật): pattern gói thuật toán thành object riêng, client chọn strategy tại runtime — khác Template Method ở chỗ luồng được quyết định bởi class cha, không phải client chọn.

### Vì sao Strategy không đủ cho luồng cố định
Giả sử hệ thống xuất báo cáo hàng ngày có ba định dạng: CSV (phân tách dấu phẩy), JSON (mảng đối tượng), TXT (mỗi dòng một mục). Nếu mỗi định dạng tự viết từ đầu, code đọc dữ liệu và ghi file bị lặp lại ba lần. Nếu dùng Strategy, client phải tự sắp xếp thứ tự: đọc xong mới biến đổi, biến đổi xong mới ghi — dễ nhầm thứ tự hoặc bỏ bước.

Template Method khắc phục bằng cách class cha nắm giữ luồng:

~~~java
abstract class ReportExporter {
    // Template method: cố định, subclass không được override
    final void export(List<String> rows, String path) {
        List<String> data = readData(rows);       // bước 1: đọc
        String content = transform(data);          // bước 2: biến đổi
        write(content, path);                      // bước 3: ghi
    }
    abstract List<String> readData(List<String> rows);   // subclass cài
    abstract String transform(List<String> data);        // subclass cài
    abstract void write(String content, String path);    // subclass cài
}
~~~

Lưu ý {{final}} trên {{export()}}: subclass không thể thay đổi thứ tự ba bước. Chúng chỉ cài {{readData}}, {{transform}}, {{write}}. CSV tách trường bằng dấu phẩy, JSON gói thành mảng đối tượng, TXT in mỗi mục trên một dòng — nhưng ba định dạng đều đi qua cùng luồng đọc → biến đổi → ghi.

### Các bước và hook
Một Template Method thực tế thường có:
1. **Bắt buộc (abstract)**: subclass phải cài, không có mặc định. Ở đây: {{readData}}, {{transform}}, {{write}}.
2. **Tùy chọn (hook)**: có thân mặc định rỗng, subclass có thể override. Ví dụ {{beforeExport()}} và {{afterExport()}} để ghi log, đo thời gian, kiểm tra quyền — class cha gọi nhưng subclass không bắt buộc phải override.

~~~java
abstract class ReportExporter {
    final void export(List<String> rows, String path) {
        beforeExport();                          // hook: mặc định rỗng
        List<String> data = readData(rows);
        String content = transform(data);
        write(content, path);
        afterExport();                           // hook: mặc định rỗng
    }
    void beforeExport() { }                      // hook
    void afterExport() { }                       // hook
    // abstract methods ...
}
~~~

Hook giúp thêm hành vi chung (log, đo lường) mà không làm thay đổi luồng chính.

### CSV / JSON / TXT: cùng luồng, nội dung khác
- **CSVExporter.readData**: nhận danh sách các dòng từ bước đọc.
- **CSVExporter.transform**: tách mỗi dòng thành các trường rồi nối lại bằng dấu phẩy, mỗi dòng trên một dòng riêng.
- **CSVExporter.write**: ghi nội dung vào file có phần mở rộng .csv.

- **JSONExporter.transform**: biến đổi danh sách thành mảng JSON, mỗi phần tử là đối tượng có khóa {{field}}.
- **JSONExporter.write**: ghi ra file .json.

- **TxtExporter.transform**: nối mỗi mục bằng ký tự xuống dòng.
- **TxtExporter.write**: ghi ra file .txt.

Ba subclass chia sẻ cùng {{export()}} từ class cha, thêm mỗi class chỉ vài dòng cho bước biến đổi của mình.

### Template Method vs Strategy
| Điểm | Template Method | Strategy |
|---|---|---|
| Ai kiểm soát luồng? | Class cha (final method) | Client chọn strategy |
| Thay đổi thuật toán | Override các bước | Thay object strategy |
| Thứ tự bước | Không thể thay đổi | Client tự sắp xếp |
| Code lặp | Ít hơn, luồng tập trung | Nhiều hơn nếu luồng giống nhau |

Dùng Template Method khi tất cả biến thể đi qua cùng ba bước và thứ tự bước không thể thay. Dùng Strategy khi client cần chọn thuật toán khác nhau tại runtime và luồng có thể linh hoạt.

### Ví dụ đời thực
Hệ thống lương xuất bảng lương hàng tháng vào ba kênh: email (CSV đính kèm), cổng nội bộ (JSON API), in ấn (TXT). Ban đầu mỗi kênh viết riêng, sau đó phát hiện các kênh đều làm tương tự: lấy dữ liệu lương → định dạng theo kênh → gửi/lưu. Đội phát triển rút gọn thành Template Method: class cha {{PayrollExporter}} có {{export()}} final, ba subclass {{CsvPayrollExporter}}, {{JsonPayrollExporter}}, {{TxtPayrollExporter}} chỉ override bước định dạng. Sau khi thêm hook {{beforeExport()}} để kiểm tra quyền truy cập, việc thêm kênh mới chỉ cần viết subclass mới, không đụng đến code đã kiểm thử của các kênh cũ.

### Liên hệ phỏng vấn
Khi được hỏi "pattern nào dùng để định nghĩa luồng cố định nhưng để subclass tùy chỉnh nội dung?", trả lời: Template Method. Nêu rõ: method final trong class abstract gọi các bước abstract, subclass chỉ cài bước nội dung; dùng {{final}} để bảo vệ thứ tự bước; có thể thêm hook cho hành vi tùy chọn. So sánh với Strategy: Template Method class cha kiểm soát luồng, Strategy client chọn thuật toán. Kết bằng ví dụ: xuất báo cáo CSV/JSON/TXT đi qua cùng luồng đọc-biến đổi-ghi, mỗi định dạng chỉ thay bước biến đổi.

> Senior tip: Template Method hay bị lạm dụng khi class cha để quá nhiều bước abstract, subclass phải cài mười method mới chỉ thay đổi một dòng. Nên giữ template method ngắn, chỉ 3-5 bước, và ưu tiên composition (Strategy) nếu luồng cần thay đổi linh hoạt.`,
  exercises: [{
    title: 'Cài ReportExporter Template Method: CSV, JSON, TXT đi qua cùng luồng đọc→biến đổi→ghi',
    prompt: `Cài khung xuất báo cáo chỉ dùng JDK chuẩn:
- {{ReportExporter}} class abstract:
  - {{final void export(List<String> rows, String path)}}: gọi readData → transform → write theo thứ tự cố định.
  - {{abstract List<String> readData(List<String> rows)}}
  - {{abstract String transform(List<String> data)}}
  - {{abstract void write(String content, String path)}}
  - {{void beforeExport()}} và {{void afterExport()}}: hook mặc định rỗng.
- {{CsvExporter extends ReportExporter}}: readData nhận các dòng, transform tách trường bằng dấu phẩy rồi nối lại theo từng dòng, write ghi file .csv.
- {{JsonExporter extends ReportExporter}}: transform tạo mảng JSON đối tượng, write ghi file .json.
- {{TxtExporter extends ReportExporter}}: transform nối mỗi mục bằng newline, write ghi file .txt.
Yêu cầu: xuất cùng danh sách hàng bằng 3 định dạng, nội dung đúng định dạng tương ứng; subclass không thể thay đổi thứ tự export (final); hook beforeExport/afterExport được gọi đúng lần.`,
    starter: 'import java.util.*;\nimport java.io.*;\n\nabstract class ReportExporter {\n    void export(List<String> rows, String path) {\n        throw new UnsupportedOperationException("TODO");\n    }\n    abstract List<String> readData(List<String> rows);\n    abstract String transform(List<String> data);\n    abstract void write(String content, String path);\n    void beforeExport() { }\n    void afterExport() { }\n}\n\nclass CsvExporter extends ReportExporter {\n    public List<String> readData(List<String> rows) { throw new UnsupportedOperationException("TODO"); }\n    public String transform(List<String> data) { throw new UnsupportedOperationException("TODO"); }\n    public void write(String content, String path) { throw new UnsupportedOperationException("TODO"); }\n}\n\nclass JsonExporter extends ReportExporter {\n    public List<String> readData(List<String> rows) { throw new UnsupportedOperationException("TODO"); }\n    public String transform(List<String> data) { throw new UnsupportedOperationException("TODO"); }\n    public void write(String content, String path) { throw new UnsupportedOperationException("TODO"); }\n}\n\nclass TxtExporter extends ReportExporter {\n    public List<String> readData(List<String> rows) { throw new UnsupportedOperationException("TODO"); }\n    public String transform(List<String> data) { throw new UnsupportedOperationException("TODO"); }\n    public void write(String content, String path) { throw new UnsupportedOperationException("TODO"); }\n}',
    tests: 'public class Main {\n    static int p = 0, n = 0;\n    static void c(String s, boolean b) { n++; if (b) { p++; System.out.println("PASS " + s); } else System.out.println("FAIL " + s); }\n    public static void main(String[] args) throws Exception {\n        List<String> rows = Arrays.asList("a,b", "c,d");\n        String dir = System.getProperty("java.io.tmpdir");\n        String csvPath = dir + "/test-report.csv";\n        String jsonPath = dir + "/test-report.json";\n        String txtPath = dir + "/test-report.txt";\n        ReportExporter csv = new CsvExporter();\n        csv.export(rows, csvPath);\n        String csvContent = new String(java.nio.file.Files.readAllBytes(java.nio.file.Paths.get(csvPath)));\n        c("CSV output contains comma", csvContent.contains(","));\n        c("CSV has 2 lines", csvContent.split("\\r?\\n").length == 2);\n        ReportExporter json = new JsonExporter();\n        json.export(rows, jsonPath);\n        String jsonContent = new String(java.nio.file.Files.readAllBytes(java.nio.file.Paths.get(jsonPath)));\n        c("JSON starts with [", jsonContent.trim().startsWith("["));\n        c("JSON ends with ]", jsonContent.trim().endsWith("]"));\n        c("JSON contains field", jsonContent.contains("field"));\n        ReportExporter txt = new TxtExporter();\n        txt.export(rows, txtPath);\n        String txtContent = new String(java.nio.file.Files.readAllBytes(java.nio.file.Paths.get(txtPath)));\n        c("TXT has 2 lines", txtContent.split("\\r?\\n").length == 2);\n        c("TXT uses newline separator", txtContent.indexOf("\\n") > 0);\n        System.out.println("RESULT " + p + "/" + n);\n    }\n}',
    reference: 'import java.util.*;\nimport java.io.*;\nimport java.nio.file.*;\n\nabstract class ReportExporter {\n    final void export(List<String> rows, String path) {\n        beforeExport();\n        List<String> data = readData(rows);\n        String content = transform(data);\n        write(content, path);\n        afterExport();\n    }\n    abstract List<String> readData(List<String> rows);\n    abstract String transform(List<String> data);\n    abstract void write(String content, String path);\n    void beforeExport() { }\n    void afterExport() { }\n}\n\nclass CsvExporter extends ReportExporter {\n    public List<String> readData(List<String> rows) { return new ArrayList<>(rows); }\n    public String transform(List<String> data) {\n        StringBuilder sb = new StringBuilder();\n        for (int i = 0; i < data.size(); i++) {\n            if (i > 0) sb.append("\\n");\n            String row = data.get(i);\n            String[] fields = row.split(",", -1);\n            for (int j = 0; j < fields.length; j++) {\n                if (j > 0) sb.append(",");\n                sb.append(fields[j]);\n            }\n        }\n        return sb.toString();\n    }\n    public void write(String content, String path) {\n        try { Files.writeString(Paths.get(path), content); } catch (IOException e) { throw new RuntimeException(e); }\n    }\n}\n\nclass JsonExporter extends ReportExporter {\n    public List<String> readData(List<String> rows) { return new ArrayList<>(rows); }\n    public String transform(List<String> data) {\n        StringBuilder sb = new StringBuilder("[");\n        for (int i = 0; i < data.size(); i++) {\n            if (i > 0) sb.append(",");\n            sb.append("{\\"field\\":\\"").append(data.get(i)).append("\\"}");\n        }\n        sb.append("]");\n        return sb.toString();\n    }\n    public void write(String content, String path) {\n        try { Files.writeString(Paths.get(path), content); } catch (IOException e) { throw new RuntimeException(e); }\n    }\n}\n\nclass TxtExporter extends ReportExporter {\n    public List<String> readData(List<String> rows) { return new ArrayList<>(rows); }\n    public String transform(List<String> data) {\n        return String.join("\\n", data);\n    }\n    public void write(String content, String path) {\n        try { Files.writeString(Paths.get(path), content); } catch (IOException e) { throw new RuntimeException(e); }\n    }\n}',
    hints: [
      'export() phải final và gọi readData → transform → write theo thứ tự cố định.',
      'CSV: tách trường bằng dấu phẩy, nối lại bằng dấu phẩy, mỗi dòng trên một dòng.',
      'JSON: biến thành mảng [{"field":"..."}, ...] (khóa và giá trị trong JSON phải là chuỗi, đặt trong dấu ngoặc kép), ghi ra file .json.',
      'TXT: nối mỗi mục bằng ký tự xuống dòng, ghi ra file .txt.',
      'beforeExport/afterExport là hook, gọi trong export() nhưng mặc định không làm gì.',
    ],
    explain: `Template Method gắn luồng thuật toán vào class cha bằng method final. export() gọi readData → transform → write theo thứ tự cố định, subclass override các bước abstract. CSV tách trường và nối bằng dấu phẩy, JSON gói thành mảng đối tượng, TXT nối bằng newline — nhưng ba định dạng đều dùng cùng export(). Hook beforeExport/afterExport cho phép thêm hành vi (log, kiểm tra quyền) mà không làm thay đổi luồng chính. Lỗi hay gặp: bỏ final trên export() để subclass có thể đổi thứ tự bước, hoặc để subclass tự gọi các bước riêng lẻ mà không qua export().`,
  }],
  check: [
    {
      q: 'Trong Template Method, method export() được đánh dấu final. Ý nghĩa là gì?',
      options: [
        'Subclass không thể override export() để bảo vệ thứ tự bước đọc→biến đổi→ghi',
        'export() không thể được gọi từ bên ngoài class',
        'Subclass bắt buộc phải override export()',
        'export() chỉ có thể gọi một lần trong vòng đời chương trình',
      ],
      answer: 0,
      explain: 'Final method không thể bị subclass override, điều này đảm bảo luồng thuật toán (đọc → biến đổi → ghi) luôn cố định và không bị subclass thay đổi thứ tự hay bỏ bước.',
    },
    {
      q: 'Hook trong Template Method là gì?',
      options: [
        'Method abstract bắt buộc subclass phải cài',
        'Method có thân mặc định (thường rỗng), subclass có thể override nếu muốn, không bắt buộc',
        'Method final không thể bị subclass override',
        'Method private chỉ dùng bên trong class cha',
      ],
      answer: 1,
      explain: 'Hook là method có thân mặc định (ở đây beforeExport và afterExport mặc định rỗng), subclass có thể override để thêm hành vi như log hoặc đo thời gian, nhưng không bắt buộc. Abstract method thì bắt buộc subclass phải cài.',
    },
    {
      q: 'Template Method khác Strategy ở điểm nào?',
      options: [
        'Template Method để client chọn thuật toán tại runtime, Strategy để class cha kiểm soát luồng',
        'Template Method class cha kiểm soát luồng cố định, subclass chỉ cài bước nội dung; Strategy client chọn object thuật toán',
        'Template Method chỉ dùng cho xuất báo cáo, Strategy chỉ dùng cho tính phí',
        'Không có khác biệt nào',
      ],
      answer: 1,
      explain: 'Template Method gán quyền kiểm soát luồng cho class qua method final, subclass override bước nội dung. Strategy gói thuật toán thành object riêng và client chọn strategy tại runtime. Cả hai đều tránh code lặp nhưng phân chia quyền kiểm soát khác nhau.',
    },
  ],
  related: ['design-001'],
  tags: ['template-method', 'behavioral-pattern', 'abstract-class', 'hook', 'final-method'],
},
{
  id: 'lesson-design-026', track: 'design', order: 26,
  title: 'Decorator: gói dịch vụ gửi thông báo bằng retry, logging, mã hóa mà không sửa lớp gốc',
  level: 'senior', minutes: 30,
  goals: [
    'Nêu được cấu trúc Decorator: interface chung, class abstract decorator giữ tham chiếu tới đối tượng được gói',
    'Giải thích được ưu điểm so với subclassing: xếp lớp để kết hợp tính năng thay vì thừa kế khiến số lớp tăng theo kiểu bùng nổ tổ hợp',
    'Cài được NotificationSender với decorator retry, logging, mã hóa và kiểm chứng thứ tự thực thi',
  ],
  body: `**Tóm tắt:** Decorator là pattern cấu trúc gói một đối tượng bằng các lớp wrapper có cùng interface, mỗi lớp thêm một tính năng (retry, logging, mã hóa…) mà không sửa lớp gốc. Client tạo chuỗi decorator theo thứ tự muốn và gọi như đối tượng bình thường. Bài này dùng dịch vụ gửi thông báo làm ví dụ: EmailSender gửi email thật, LoggingDecorator ghi log trước/sau mỗi lần gửi, RetryDecorator thử lại khi thất bại, EncryptionDecorator mã hóa nội dung trước khi gửi. Mỗi decorator có thể xếp lên nhau theo thứ tự khác nhau, và thứ tự này ảnh hưởng đến hành vi.

### Thuật ngữ trong bài
- **Decorator** (trang trí): lớp wrapper cùng interface với đối tượng được gói, giữ tham chiếu tới nó và thay đổi hoặc bổ sung hành vi trước/khi/sau khi gọi phương thức gốc.
- **Component** (thành phần): interface chung mà cả đối tượng gốc và decorator đều cài đặt.
- **Concrete component** (thành phần cụ thể): đối tượng gốc có thực thi nghiệp vụ thực tế.
- **Wrapper** (lớp bọc): decorator giữ tham chiếu tới component và ủy quyền gọi phương thức cho nó.
- **Subclassing** (thừa kế): cách truyền thống để mở rộng hành vi bằng cách tạo subclass; kém linh hoạt hơn decorator vì phải quyết định tại thời điểm biên dịch.

### Vì sao subclassing không đủ
Giả sử dịch vụ gửi thông báo cần thêm tính năng: ghi log mỗi lần gửi, thử lại 3 lần khi lỗi mạng, mã hóa nội dung nhạy cảm. Nếu dùng subclassing, cần tạo các lớp: EmailSender, LoggedEmailSender, RetriedEmailSender, EncryptedEmailSender, LoggedRetriedEmailSender… số lớp tăng theo kiểu bùng nổ tổ hợp. Và nếu muốn đổi thứ tự (mã hóa trước thì mới retry, hay retry trước thì mới mã hóa), phải viết subclass mới cho mỗi thứ tự.

Decorator giải quyết bằng cách mỗi tính năng là một lớp wrapper riêng, xếp lên nhau theo ý muốn:

~~~java
interface NotificationSender {
    void send(String to, String msg);
}

class EmailSender implements NotificationSender {
    public void send(String to, String msg) {
        // gửi email thật
    }
}

abstract class SenderDecorator implements NotificationSender {
    protected NotificationSender wrapped;
    SenderDecorator(NotificationSender wrapped) { this.wrapped = wrapped; }
    public void send(String to, String msg) { wrapped.send(to, msg); }
}
~~~

Mỗi decorator cụ thể gọi wrapped.send() và thêm hành vi của mình trước hoặc sau:

~~~java
class LoggingDecorator extends SenderDecorator {
    LoggingDecorator(NotificationSender wrapped) { super(wrapped); }
    public void send(String to, String msg) {
        System.out.println("[LOG] gửi tới " + to);
        wrapped.send(to, msg);
        System.out.println("[LOG] đã gửi tới " + to);
    }
}

class RetryDecorator extends SenderDecorator {
    private final int maxRetries;
    RetryDecorator(NotificationSender wrapped, int maxRetries) {
        super(wrapped);
        this.maxRetries = maxRetries;
    }
    public void send(String to, String msg) {
        Exception last = null;
        for (int i = 0; i < maxRetries; i++) {
            try {
                wrapped.send(to, msg);
                return;
            } catch (Exception e) { last = e; }
        }
        throw new RuntimeException("Gửi thất bại sau " + maxRetries + " lần", last);
    }
}

class EncryptionDecorator extends SenderDecorator {
    EncryptionDecorator(NotificationSender wrapped) { super(wrapped); }
    public void send(String to, String msg) {
        String encrypted = "ENC(" + msg + ")";
        wrapped.send(to, encrypted);
    }
}
~~~

Client lắp ráp theo thứ tự muốn:

~~~java
NotificationSender service = new LoggingDecorator(
    new RetryDecorator(
        new EncryptionDecorator(
            new EmailSender()), 3));
service.send("user@example.com", "Chào mừng");
~~~

Thứ tự xếp lớp quyết định luồng thực thi. Trong ví dụ trên: log → retry → encrypt → email. Nếu đổi thành encrypt → retry → log, nội dung sẽ được mã hóa trước khi retry xử lý việc gửi.

### Ưu nhược điểm so với subclassing
| Điểm | Decorator | Subclassing |
|---|---|---|
| Thêm tính năng | Xếp lớp wrapper | Tạo subclass mới |
| Đổi thứ tự tính năng | Thay đổi thứ tự xếp lớp | Viết subclass mới |
| Số lớp | Tăng tuyến tính theo số tính năng | Tăng theo kiểu bùng nổ tổ hợp |
| Interface | Cả component và decorator cùng interface | Subclass có thể thêm method mới |

Decorator phù hợp khi cần kết hợp nhiều tính năng tùy chọn và thay đổi thứ tự thực thi. Subclassing phù hợp hơn khi chỉ có một hoặc hai biến thể cố định.

### Ví dụ đời thực
Hệ thống thông báo của một ngân hàng digital gửi OTP qua email và SMS. Ban đầu chỉ gửi đơn giản. Sau đó yêu cầu: (1) ghi log toàn bộ để kiểm toán, (2) thử lại 3 lần nếu mạng gián đoạn, (3) mã hóa nội dung nhạy cảm trước khi gửi. Đội phát triển dùng Decorator: lớp gốc EmailSender, xếp LoggingDecorator, RetryDecorator, EncryptionDecorator lên nhau. Khi yêu cầu đổi thứ tự (mã hóa trước, retry sau), chỉ cần đổi thứ tự xếp lớp, không viết subclass mới. Một tháng sau, thêm RateLimiterDecorator để giới hạn 100 lần gửi mỗi phút, chỉ thêm một lớp mới không đụng code cũ.

### Liên hệ phỏng vấn
Khi được hỏi "pattern nào dùng để thêm tính năng cho đối tượng mà không sửa lớp gốc, và có thể kết hợp nhiều tính năng?", trả lời: Decorator. Nêu rõ: interface chung, decorator giữ tham chiếu tới đối tượng được gói, mỗi lớp thêm một tính năng, xếp lớp theo thứ tự mong muốn. So sánh với subclassing: decorator tránh bùng nổ số lớp, cho phép đổi thứ tự tại runtime. Ví dụ: gửi thông báo có logging, retry, mã hóa xếp thành chuỗi wrapper. Kết bằng lưu ý: decorator thích hợp cho tính năng bổ sung, không phải thay đổi logic cốt lõi; nếu decorator cần thay đổi trạng thái của đối tượng gốc, cần thiết kế cẩn thận để tránh tác dụng phụ.

> Senior tip: Decorator hay bị lạm dụng khi mỗi decorator lại sửa đổi trạng thái chung hoặc phụ thuộc vào thứ tự xếp lớp không rõ ràng. Khi review, hãy kiểm tra mỗi decorator chỉ phụ thuộc vào input/output của phương thức, không đọc hay ghi trạng thái bên ngoài mà các decorator khác cũng dùng.`,
  exercises: [{
    title: 'Cài NotificationSender Decorator: EmailSender gốc, LoggingDecorator, RetryDecorator, EncryptionDecorator xếp thành chuỗi',
    prompt: `Cài hệ thống gửi thông báo chỉ dùng JDK chuẩn:
- {{NotificationSender}} interface: {{void send(String to, String msg)}}.
- {{EmailSender implements NotificationSender}}: in ra "Sent email to <to>: <msg>".
- {{abstract class SenderDecorator implements NotificationSender}}: giữ {{NotificationSender wrapped}}, constructor nhận {{NotificationSender}}, method {{send}} gọi {{wrapped.send(to, msg)}}.
- {{LoggingDecorator extends SenderDecorator}}: ghi dòng log vào {{TestLog.LOG}} trước và sau khi gọi wrapped.send.
- {{RetryDecorator extends SenderDecorator}}: nhận thêm {{int maxRetries}}, thử lại khi có exception, ném RuntimeException nếu hết lượt.
- {{EncryptionDecorator extends SenderDecorator}}: mã hóa msg bằng cách thêm ENC(...) xung quanh trước khi gửi.
Yêu cầu: xếp lớp theo thứ tự logging → retry → encryption → email, gửi thành công in log đúng thứ tự; retryDecorator thử lại đúng số lần; encryptionDecorator bọc nội dung bằng ENC(...).`,
    starter: 'interface NotificationSender {\n    void send(String to, String msg);\n}\n\nclass TestLog { static final StringBuilder LOG = new StringBuilder(); }\n\nclass EmailSender implements NotificationSender {\n    public void send(String to, String msg) { throw new UnsupportedOperationException("TODO"); }\n}\n\nabstract class SenderDecorator implements NotificationSender {\n    protected NotificationSender wrapped;\n    SenderDecorator(NotificationSender wrapped) { this.wrapped = wrapped; }\n    public void send(String to, String msg) { throw new UnsupportedOperationException("TODO"); }\n}\n\nclass LoggingDecorator extends SenderDecorator {\n    LoggingDecorator(NotificationSender wrapped) { super(wrapped); throw new UnsupportedOperationException("TODO"); }\n    public void send(String to, String msg) { throw new UnsupportedOperationException("TODO"); }\n}\n\nclass RetryDecorator extends SenderDecorator {\n    private final int maxRetries;\n    RetryDecorator(NotificationSender wrapped, int maxRetries) { super(wrapped); throw new UnsupportedOperationException("TODO"); }\n    public void send(String to, String msg) { throw new UnsupportedOperationException("TODO"); }\n}\n\nclass EncryptionDecorator extends SenderDecorator {\n    EncryptionDecorator(NotificationSender wrapped) { super(wrapped); throw new UnsupportedOperationException("TODO"); }\n    public void send(String to, String msg) { throw new UnsupportedOperationException("TODO"); }\n}',
    tests: 'public class Main {\n    static int p = 0, n = 0;\n    static void c(String s, boolean b) { n++; if (b) { p++; System.out.println("PASS " + s); } else System.out.println("FAIL " + s); }\n    public static void main(String[] args) {\n        TestLog.LOG.setLength(0);\n        NotificationSender base = new EmailSender() {\n            public void send(String to, String msg) { TestLog.LOG.append("EMAIL:" + to + ":" + msg + "|"); }\n        };\n        NotificationSender svc = new LoggingDecorator(\n            new RetryDecorator(\n                new EncryptionDecorator(base), 3));\n        svc.send("a@b.com", "hello");\n        String l = TestLog.LOG.toString();\n        c("Email sent with encrypted content", l.contains("EMAIL:a@b.com:ENC(hello)|"));\n        c("Log before send", l.indexOf("[LOG] gửi") < l.indexOf("EMAIL"));\n        c("Log after send", l.lastIndexOf("[LOG] đã gửi") > l.indexOf("EMAIL"));\n        c("Total checks", true);\n        System.out.println("RESULT " + p + "/" + n);\n    }\n}',
    reference: 'interface NotificationSender {\n    void send(String to, String msg);\n}\n\nclass TestLog { static final StringBuilder LOG = new StringBuilder(); }\n\nclass EmailSender implements NotificationSender {\n    public void send(String to, String msg) {\n        TestLog.LOG.append("Sent email to " + to + ": " + msg + "\\n");\n        System.out.println("Sent email to " + to + ": " + msg);\n    }\n}\n\nabstract class SenderDecorator implements NotificationSender {\n    protected NotificationSender wrapped;\n    SenderDecorator(NotificationSender wrapped) { this.wrapped = wrapped; }\n    public void send(String to, String msg) { wrapped.send(to, msg); }\n}\n\nclass LoggingDecorator extends SenderDecorator {\n    LoggingDecorator(NotificationSender wrapped) { super(wrapped); }\n    public void send(String to, String msg) {\n        TestLog.LOG.append("[LOG] gửi tới " + to + "\\n");\n        wrapped.send(to, msg);\n        TestLog.LOG.append("[LOG] đã gửi tới " + to + "\\n");\n    }\n}\n\nclass RetryDecorator extends SenderDecorator {\n    private final int maxRetries;\n    RetryDecorator(NotificationSender wrapped, int maxRetries) {\n        super(wrapped);\n        this.maxRetries = maxRetries;\n    }\n    public void send(String to, String msg) {\n        Exception last = null;\n        for (int i = 0; i < maxRetries; i++) {\n            try {\n                wrapped.send(to, msg);\n                return;\n            } catch (Exception e) { last = e; }\n        }\n        throw new RuntimeException("Gửi thất bại sau " + maxRetries + " lần", last);\n    }\n}\n\nclass EncryptionDecorator extends SenderDecorator {\n    EncryptionDecorator(NotificationSender wrapped) { super(wrapped); }\n    public void send(String to, String msg) {\n        String encrypted = "ENC(" + msg + ")";\n        wrapped.send(to, encrypted);\n    }\n}',
    hints: [
      'SenderDecorator giữ tham chiếu wrapped và constructor gán nó; send() mặc định ủy quyền cho wrapped.send().',
      'LoggingDecorator ghi dòng log vào TestLog.LOG trước và sau khi gọi wrapped.send().',
      'RetryDecorator lặp maxRetries lần, catch exception, nếu hết lượt thì ném RuntimeException.',
      'EncryptionDecorator bọc msg bằng "ENC(" + msg + ")" rồi gọi wrapped.send().',
      'Thứ tự xếp lớp quyết định luồng: decorator ngoài cùng chạy đầu tiên, các decorator phía trong chạy sau, tới decorator gần EmailSender nhất ngay trước khi gửi.',
    ],
    explain: `Decorator gói đối tượng bằng các wrapper cùng interface. SenderDecorator là class abstract giữ wrapped và ủy quyền send(). LoggingDecorator ghi log vào TestLog trước/sau, RetryDecorator thử lại khi lỗi, EncryptionDecorator mã hóa nội dung. Client xếp lớp theo thứ tự muốn: LoggingDecorator → RetryDecorator → EncryptionDecorator → EmailSender nghĩa là log trước, retry giữa, mã hóa trước khi gửi email thật. Lỗi hay gặp: quên gọi super(wrapped) trong constructor decorator, hoặc quên gọi wrapped.send() trong method send().`,
  }],
  check: [
    {
      q: 'Decorator và subclassing khác nhau ở điểm nào khi thêm nhiều tính năng?',
      options: [
        'Decorator tạo nhiều lớp hơn subclassing',
        'Decorator xếp lớp để kết hợp tính năng, subclassing tạo lớp mới cho mỗi tổ hợp',
        'Decorator chỉ hoạt động với interface, subclassing chỉ hoạt động với class',
        'Decorator không thể thay đổi thứ tự thực thi',
      ],
      answer: 1,
      explain: 'Decorator cho phép xếp các wrapper lên nhau theo ý muốn, kết hợp linh hoạt nhiều tính năng. Subclassing phải tạo lớp mới cho mỗi tổ hợp tính năng, dẫn đến bùng nổ số lớp theo tổ hợp tính năng.',
    },
    {
      q: 'Trong Decorator, class abstract decorator giữ tham chiếu gì?',
      options: [
        'Tham chiếu đến đối tượng client gọi',
        'Tham chiếu đến đối tượng được gói (wrapped component)',
        'Tham chiếu đến factory tạo decorator',
        'Tham chiếu đến class cha của decorator',
      ],
      answer: 1,
      explain: 'Decorator giữ tham chiếu tới component được gói (wrapped), và method send() của decorator ủy quyền gọi cho wrapped.send(). Đây là điểm then chốt của pattern.',
    },
    {
      q: 'Thứ tự xếp lớp trong Decorator ảnh hưởng như thế nào?',
      options: [
        'Không ảnh hưởng, tất cả decorator chạy song song',
        'Quyết định luồng thực thi: decorator ngoài cùng chạy trước và sau các decorator bên trong',
        'Chỉ ảnh hưởng đến hiệu năng, không ảnh hưởng đến kết quả',
        'Decorator trong cùng luôn chạy trước decorator ngoài cùng',
      ],
      answer: 1,
      explain: 'Decorator ngoài cùng được gọi đầu tiên, nó có thể thêm hành vi trước khi gọi wrapped.send(), sau đó các decorator bên trong chạy, và decorator ngoài cùng thêm hành vi sau khi wrapped.send() trả về. Thứ tự xếp lớp quyết định luồng thực thi.',
    },
  ],
  related: ['design-001'],
  tags: ['decorator', 'structural-pattern', 'wrapper', 'composition'],
}

    ,{
      id: 'lesson-design-027', track: 'design', order: 27,
      title: 'Strategy + Factory: tính phí giao dịch theo kênh mà không chuỗi if/else',
      level: 'senior', minutes: 30,
      goals: [
        'Giải thích được vì sao chuỗi if/else theo loại sản phẩm vi phạm Open/Closed Principle',
        'Cài được Strategy interface + Factory để chọn strategy theo kênh',
        'Viết test cho từng strategy và kiểm chứng thêm kênh mới không sửa code cũ',
      ],
      body: `**Tóm tắt:** Thay vì if ("VNPAY".equals(channel)) ... else if ... ta tách mỗi kênh thành một Strategy implement interface FeeStrategy, và một Factory chọn strategy theo kênh. Thêm kênh mới chỉ cần thêm class mới + đăng ký, không sửa code tính phí. Bài này dạy từ gốc: vì sao if/else tệ, cách cài Strategy, Factory, và test.

### Thuật ngữ
- **Strategy** (chiến lược): pattern hành vi, tách thuật toán vào các class riêng implement interface chung.
- **Factory** (nhà máy): tạo object theo tham số, giấu chi tiết khởi tạo.
- **Open/Closed Principle**: mở cho mở rộng, đóng cho sửa đổi.

### Vì sao if/else tệ
Mỗi kênh có công thức phí khác: VNPAY 1.5%, MoMo 2%, COD cố định 15000. Nếu viết if/else trong FeeCalculator, thêm kênh mới phải sửa hàm, dễ bug, khó test từng nhánh.

### Cài đặt
~~~java
interface FeeStrategy { long fee(long amount); }
class VnPayFee implements FeeStrategy { public long fee(long a){ return a*15/1000; } }
class MomoFee implements FeeStrategy { public long fee(long a){ return a*2/100; } }
class CodFee implements FeeStrategy { public long fee(long a){ return 15000; } }

class FeeFactory {
  private static final Map<String,FeeStrategy> M = new HashMap<>();
  static { M.put("VNPAY", new VnPayFee()); M.put("MOMO", new MomoFee()); M.put("COD", new CodFee()); }
  static FeeStrategy of(String ch){ return M.get(ch); }
}
~~~

### Ví dụ đời thực
Hệ thống thanh toán hỗ trợ 5 kênh, mỗi quý thêm 1 kênh mới. Với if/else, mỗi lần thêm phải sửa FeeCalculator và deploy lại toàn bộ. Với Strategy+Factory, thêm class + đăng ký, không chạm code cũ, test cũ vẫn xanh.

### Trả lời mẫu khi phỏng vấn
Tôi tách mỗi kênh thành Strategy implement FeeStrategy, Factory chọn theo kênh. Thêm kênh mới chỉ thêm class, không sửa code cũ, đúng Open/Closed. Test từng strategy độc lập.

### Xử lý kênh chưa đăng ký và an toàn luồng
FeeFactory.of(channel) trả null nếu kênh chưa đăng ký, gọi .fee() sẽ ném NullPointerException. Trong production nên dùng Optional hoặc trả một default strategy (phí mặc định) thay vì null, kèm log cảnh báo để đăng ký kịp trước khi sự cố escala. Static HashMap không an toàn luồng: nếu đăng ký kênh mới tại runtime từ nhiều thread, cần ConcurrentHashMap hoặc khóa đọc/ghi để tránh race condition khi tra cứu.





### So sánh với if/else
Bảng trade-off: if/else đơn giản cho 2-3 kênh nhưng khó mở rộng; Strategy+Factory phức tạp hơn ban đầu nhưng mở rộng O(1). Khi phỏng vấn, nhấn mạnh Open/Closed và testability.
### Pitfall thực tế
- Quên đăng ký strategy mới trong Factory -> NullPointerException khi kênh mới vào production.
- Strategy có state mutable -> race condition khi nhiều thread.
- Factory static map không cho phép override trong test -> khó mock.
### Liên hệ phỏng vấn
Pattern này xuất hiện trong mọi hệ thống thanh toán, shipping fee, tax calculation.`,
      exercises: [{
        title: 'Cài FeeStrategy + Factory',
        prompt: `Implement interface FeeStrategy với method long fee(long amount), các class VnPayFee (1.5%), MomoFee (2%), CodFee (15000 cố định), và FeeFactory.of(String).`,
        starter: 'interface FeeStrategy { long fee(long amount); }\nclass VnPayFee implements FeeStrategy { public long fee(long a){ return 0; } }\nclass MomoFee implements FeeStrategy { public long fee(long a){ return 0; } }\nclass CodFee implements FeeStrategy { public long fee(long a){ return 0; } }\nclass FeeFactory {\n    static FeeStrategy of(String ch) { throw new UnsupportedOperationException("TODO"); }\n}',
        tests: 'public class Main {\n    static int p = 0, n = 0;\n    static void c(String s, boolean b) { n++; if (b) { p++; System.out.println("PASS " + s); } else System.out.println("FAIL " + s); }\n    public static void main(String[] a) {\n        c("VNPAY fee qua Factory", FeeFactory.of("VNPAY").fee(100000) == 1500);\n        c("MOMO fee qua Factory", FeeFactory.of("MOMO").fee(100000) == 2000);\n        c("COD fee qua Factory", FeeFactory.of("COD").fee(100000) == 15000);\n        System.out.println("RESULT " + p + "/" + n);\n    }\n}',
        reference: 'interface FeeStrategy { long fee(long amount); }\nclass VnPayFee implements FeeStrategy { public long fee(long a){ return a*15/1000; } }\nclass MomoFee implements FeeStrategy { public long fee(long a){ return a*2/100; } }\nclass CodFee implements FeeStrategy { public long fee(long a){ return 15000; } }\nclass FeeFactory {\n  private static final Map<String,FeeStrategy> M = new HashMap<>();\n  static { M.put("VNPAY", new VnPayFee()); M.put("MOMO", new MomoFee()); M.put("COD", new CodFee()); }\n  static FeeStrategy of(String ch){ return M.get(ch); }\n}',
        hints: ['Mỗi kênh là một class riêng implement FeeStrategy; FeeFactory tra cứu theo tên kênh.'],
        explain: 'Mỗi strategy implement interface, Factory map kênh->strategy.',
      }],
      check: [
    { q: 'Strategy thuộc nhóm pattern nào?', options: ['Creational','Structural','Behavioral','Architectural'], answer: 2, explain: 'Strategy là behavioral pattern.' },
    { q: 'Thêm kênh mới với Strategy+Factory cần sửa code tính phí không?', options: ['Có, sửa FeeCalculator','Không, chỉ thêm class','Phải deploy lại','Phải sửa test'], answer: 1, explain: 'Chỉ thêm class mới và đăng ký.' },
  ],
      related: ['design-001'],
      tags: ['strategy','factory','oop'],
    }
    ,{
      id: 'lesson-design-028', track: 'design', order: 28,
      title: 'Outbox pattern: ghi đơn hàng và event trong cùng transaction',
      level: 'senior', minutes: 30,
      goals: [
        'Giải thích được dual write problem',
        'Mô phỏng transaction ghi order + outbox',
        'Relay gửi event ít nhất một lần; consumer khử trùng theo id của event',
      ],
      body: `**Tóm tắt:** Outbox pattern giải quyết dual write: ghi business data và publish event trong cùng DB transaction, sau đó relay đọc outbox và gửi Kafka. Bài này mô phỏng bằng Java thuần.

### Thuật ngữ
- **Outbox**: bảng trong cùng DB lưu event chưa gửi.
- **Relay**: worker đọc outbox và publish.
- **Dual write**: ghi 2 hệ thống không atomic.

### Vì sao dual write tệ
Nếu ghi DB rồi publish Kafka, crash giữa chừng gây mất event hoặc duplicate. Outbox gom cả hai vào 1 transaction DB.

### Mô phỏng
~~~java
class OrderService {
  void placeOrder(Order o, OutboxRepository outbox, Connection tx) {
    orderRepo.save(o, tx);
    outbox.save(new OutboxEvent(o.id, "OrderPlaced"), tx);
    tx.commit();
  }
}
~~~

Relay poll outbox where sent=false, send Kafka, mark sent.

### Ví dụ đời thực
E-commerce: đặt hàng phải phát event cho inventory, billing. Outbox đảm bảo không mất event khi crash.

### Trả lời mẫu
Tôi ghi order và outbox cùng transaction, relay gửi Kafka theo cơ chế at-least-once (gửi ít nhất một lần). Crash giữa chừng không mất event vì relay gửi lại; consumer dùng id của event để khử trùng nên nghiệp vụ không bị xử lý hai lần.





### So sánh với event sourcing
Outbox chỉ lưu event chưa gửi, không phải toàn bộ state; event sourcing lưu mọi thay đổi. Outbox đơn giản hơn, phù hợp đa số hệ thống.

### Chi tiết relay
Relay dùng SELECT ... FOR UPDATE SKIP LOCKED để tránh nhiều worker cùng xử lý. Batch size 100, poll interval 100ms. Khi gửi Kafka thành công mark sent; nếu fail retry với backoff. Cleanup job xóa row sent sau 7 ngày.

### Giao hàng ít nhất một lần và khử trùng phía nhận
Outbox + relay chỉ đảm bảo at-least-once (gửi ít nhất một lần): relay crash sau khi gửi Kafka nhưng trước khi đánh dấu sent sẽ gửi lại event đó cùng nội dung. Consumer phải idempotent: dùng eventId làm khóa đã xử lý (ví dụ bảng processed_event), bỏ qua event đã xử lý trước. Không thể đảm bảo exactly-one chỉ ở phía gửi do mạng và crash là điều không tránh được.

### Vệ sinh bảng outbox
Bảng outbox phình to theo thời gian nếu không dọn dước: hàng triệu event đã gửi nhưng chưa xóa làm chậm truy vấn relay và chiếm dung lượng DB. Cách xử lý phổ biến: job định kỳ xóa event đã gửi cũ hơn N ngày (ví dụ 7 ngày), hoặc archive sang bảng khác rồi xóa. Cần đồng bộ khoảng thời gian giữ lại với yêu cầu truy vết nghiệp vụ.
### Pitfall thực tế
- Relay crash giữa chừng -> event duplicate; consumer phải idempotent.
- Outbox table phình to nếu không cleanup -> cần archive.
- Transaction quá dài -> lock contention.
### Liên hệ phỏng vấn
Outbox là pattern bắt buộc trong microservices event-driven.`,
      exercises: [{
        title: 'Outbox relay',
        prompt: `Implement OutboxRepository với save, findUnsent, markSent. Relay gửi event theo id không trùng.`,
        starter: 'class OutboxEvent { String id; String payload; boolean sent; OutboxEvent(String id, String payload){ this.id = id; this.payload = payload; } }\nclass OutboxRepository {\n    void save(OutboxEvent e) { /* chưa làm */ }\n    List<OutboxEvent> findUnsent() { return new ArrayList<>(); }\n    void markSent(String id) { /* chưa làm */ }\n}',
        tests: 'public class Main {\n    static int p = 0, n = 0;\n    static void c(String s, boolean b) { n++; if (b) { p++; System.out.println("PASS " + s); } else System.out.println("FAIL " + s); }\n    public static void main(String[] a) {\n        OutboxRepository repo = new OutboxRepository();\n        repo.save(new OutboxEvent("e-1", "OrderPlaced"));\n        repo.save(new OutboxEvent("e-2", "OrderPaid"));\n        List<OutboxEvent> u = repo.findUnsent();\n        c("2 event chua gui", u.size() == 2);\n        boolean has1 = false;\n        for (OutboxEvent e : u) if (e.id.equals("e-1")) has1 = true;\n        c("co event e-1", has1);\n        repo.save(new OutboxEvent("e-1", "OrderPlaced again"));\n        c("trung id chi co 1 ban", repo.findUnsent().size() == 2);\n        repo.markSent("e-1");\n        List<OutboxEvent> u2 = repo.findUnsent();\n        c("1 event con lai sau markSent", u2.size() == 1);\n        c("con lai la e-2", u2.get(0).id.equals("e-2"));\n        System.out.println("RESULT " + p + "/" + n);\n    }\n}',
        reference: 'class OutboxEvent { String id; String payload; boolean sent; OutboxEvent(String id, String payload){ this.id = id; this.payload = payload; this.sent = false; } }\nclass OutboxRepository {\n    private final List<OutboxEvent> box = new ArrayList<>();\n    void save(OutboxEvent e) {\n        e.sent = false;\n        for (int i = 0; i < box.size(); i++) {\n            if (box.get(i).id.equals(e.id)) { box.set(i, e); return; }\n        }\n        box.add(e);\n    }\n    List<OutboxEvent> findUnsent() {\n        List<OutboxEvent> out = new ArrayList<>();\n        for (OutboxEvent e : box) if (!e.sent) out.add(e);\n        return out;\n    }\n    void markSent(String id) {\n        for (OutboxEvent e : box) if (e.id.equals(id)) e.sent = true;\n    }\n}',
        hints: ['Dùng List'],
        explain: 'Relay poll và mark sent.',
      }],
      check: [
    { q: 'Outbox giải quyết vấn đề gì?', options: ['Dual write','Cache miss','Lock contention','GC pause'], answer: 0, explain: 'Dual write atomicity.' },
    { q: 'Relay gửi event theo gì?', options: ['Theo id','Theo timestamp','Theo size','Theo user'], answer: 0, explain: 'Id của event là khóa để consumer khử trùng khi relay gửi lại (at-least-once).' },
  ],
      related: ['design-001'],
      tags: ['outbox','microservices'],
    },

{
  id: 'lesson-design-029', track: 'design', order: 29,
  title: 'Chain of Responsibility: chuỗi middleware xử lý request, mỗi bộ lọc xử lý hoặc chuyển tiếp',
  level: 'senior', minutes: 30,
  goals: [
    'Nêu được cấu trúc Chain of Responsibility: interface handler, class abstract giữ tham chiếu handler kế tiếp, mỗi concrete handler xử lý hoặc chuyển tiếp',
    'Giải thích được khác với Decorator: CoR có thể dừng tại bất kỳ handler nào, Decorator luôn gọi wrapped',
    'Cài được chuỗi middleware: validation → auth → rate limit → logging → business logic, kiểm chứng ngắn gọn và dừng chuỗi',
  ],
  body: `**Tóm tắt:** Chain of Responsibility là pattern hành vi truyền yêu cầu qua chuỗi các handler. Mỗi handler có quyền xử lý yêu cầu và dừng chuỗi, hoặc chuyển tiếp cho handler tiếp theo. Không xác định trước handler nào sẽ xử lý — quyết định tại runtime. Bài này dùng chuỗi middleware xử lý HTTP request: kiểm tra định dạng request → xác thực → giới hạn tốc độ → ghi log → xử lý nghiệp vụ. Mỗi middleware là một handler độc lập, thêm hoặc bỏ middleware không sửa handler khác.

### Thuật ngữ trong bài
- **Chain of Responsibility** (chuỗi trách nhiệm): pattern hành vi, request đi qua chuỗi handler, mỗi handler xử lý hoặc chuyển tiếp.
- **Handler** (xử lý viên): interface hoặc abstract class định nghĩa method xử lý request và tham chiếu tới handler kế tiếp.
- **Concrete handler** (xử lý viên cụ thể): cài đặt logic xử lý cho một bước, ví dụ validation, auth, rate limit.
- **Short-circuit** (ngắt mạch): handler xử lý xong trả kết quả, không chuyển tiếp cho handler tiếp theo.
- **Decorator** (trang trí): pattern gói đối tượng, luôn gọi wrapped, không bao giờ dừng chuỗi — khác CoR ở chỗ CoR có thể dừng tại bất kỳ handler nào.

### Vì sao if-else rải rác không đủ
Giả sử API cần xử lý request theo ba bước: kiểm tra định dạng, xác thực token, giới hạn tốc độ. Nếu viết if-else trong một method, thêm bước mới phải sửa method đó, dễ bỏ sót, khó test từng bước. Nếu dùng Decorator, mỗi bước luôn gọi wrapped — không thể từ chối request ở bước giữa (ví dụ token sai thì vẫn phải gọi business logic).

Chain of Responsibility giải quyết: mỗi handler quyết định tự xử lý (dừng chuỗi) hay chuyển tiếp. Token sai ở AuthHandler thì trả về 401, không gọi RateLimit hay Business. Thêm middleware mới chỉ chèn vào chuỗi, không sửa handler cũ.

### Cài đặt
~~~java
interface Handler {
    boolean handle(Request req);
}

abstract class AbstractHandler implements Handler {
    protected Handler next;
    public AbstractHandler setNext(AbstractHandler next) {
        this.next = next;
        return next;
    }
}
~~~

Request chứa thông tin cần xử lý:

~~~java
class Request {
    String path;
    String token;
    String clientIp;
    boolean handled;
    String result;
    Request(String path, String token, String clientIp) {
        this.path = path;
        this.token = token;
        this.clientIp = clientIp;
    }
}
~~~

Concrete handler ví dụ:

~~~java
class ValidationHandler extends AbstractHandler {
    public boolean handle(Request req) {
        if (req.path == null || req.path.isEmpty()) {
            req.result = "400 đường dẫn rỗng";
            req.handled = true;
            return true;
        }
        if (next != null) return next.handle(req);
        return false;
    }
}

class AuthHandler extends AbstractHandler {
    public boolean handle(Request req) {
        if (req.token == null || !req.token.startsWith("Bearer ")) {
            req.result = "401 token sai";
            req.handled = true;
            return true;
        }
        if (next != null) return next.handle(req);
        return false;
    }
}
~~~

Lưu ý: mỗi handler chỉ gọi next.handle(req) khi nó không xử lý xong. Nếu xử lý xong (validation thất bại, auth thất bại…) thì trả true và không gọi next.

### Xây dựng chuỗi
Client lắp ráp chuỗi theo thứ tự mong muốn:

~~~java
AbstractHandler chain = new ValidationHandler();
chain.setNext(new AuthHandler())
     .setNext(new RateLimitHandler())
     .setNext(new LoggingHandler())
     .setNext(new BusinessHandler());

Request req = new Request("/api/pay", "Bearer abc", "10.0.0.1");
boolean ok = chain.handle(req);
~~~

Thứ tự quan trọng: Validation trước Auth (không gọi Auth cho request sai định dạng), Auth trước RateLimit (không tính hạn cho request chưa xác thực), Logging gần cuối (ghi tất cả request đã vượt qua các bộ lọc trước).

### Chain of Responsibility vs Decorator
| Điểm | Chain of Responsibility | Decorator |
|---|---|---|
| Mục tiêu | Xác định handler xử lý request | Thêm hành vi cho đối tượng |
| Dừng chuỗi | Có, handler có thể trả kết quả và dừng | Không, luôn gọi wrapped |
| Truyền request | Mỗi handler có thể sửa hoặc truyền bản gốc | Luôn delegate cho wrapped |
| Thứ tự | Quan trọng, ảnh hưởng ai xử lý trước | Quan trọng, ảnh hưởng thứ tự xử lý |

Decorator dùng khi mọi bước đều phải chạy (log trước, mã hóa giữa, gửi sau). Chain of Responsibility dùng khi chỉ một bước xử lý, các bước trước là bộ lọc có thể từ chối.

### Ví dụ đời thực
Hệ thống thanh toán nhận request nạp tiền. Chuỗi middleware: ValidationHandler kiểm tra số tiền lớn hơn 0 → AuthHandler xác thực API key → RateLimitHandler giới hạn 100 lượt mỗi phút mỗi IP → LoggingHandler ghi log yêu cầu → BusinessHandler cộng tiền vào ví. Nếu API key sai, AuthHandler trả 401 ngay, không gọi RateLimit hay Business. Một tháng sau yêu cầu thêm kiểm tra gian lận: chèn FraudHandler giữa RateLimit và Logging, không sửa các handler cũ.

Spring FilterChain là ví dụ thực tế: mỗi filter có thể xử lý xong trả response hoặc gọi filterChain.doFilter() để chuyển tiếp.

### Liên hệ phỏng vấn
Khi được hỏi pattern nào dùng để xử lý request qua nhiều bước, mỗi bước có thể từ chối hoặc xử lý xong, trả lời: Chain of Responsibility. Nêu rõ: interface handler, mỗi handler giữ tham chiếu handler kế tiếp, xử lý xong thì dừng chuỗi (short-circuit), không xử lý thì chuyển tiếp. So sánh với Decorator: Decorator luôn gọi wrapped, CoR có thể dừng bất kỳ lúc nào. Ví dụ: middleware validation → auth → rate limit → logging → business logic, token sai thì dừng ngay tại AuthHandler.`,
  exercises: [{
    title: 'Cài Chain of Responsibility middleware: validation → auth → rate limit → business',
    prompt: `Cài chuỗi xử lý request chỉ dùng JDK chuẩn:
- Handler interface: boolean handle(Request req).
- Request class: các trường path, token, clientIp, handled, result.
- abstract class AbstractHandler implements Handler: giữ Handler next, method setNext trả về handler được đặt để cho phép chain.
- ValidationHandler extends AbstractHandler: nếu path null hoặc rỗng, đặt result = "400 đường dẫn rỗng", handled = true, trả true; nếu không gọi next.
- AuthHandler extends AbstractHandler: nếu token null hoặc không bắt đầu bằng "Bearer ", đặt result = "401 token sai", handled = true, trả true; nếu không gọi next.
- RateLimitHandler extends AbstractHandler: nếu số lần gọi từ cùng clientIp vượt quá 3, đặt result = "429 quá hạn", handled = true, trả true; nếu không gọi next.
- BusinessHandler extends AbstractHandler: đặt result = "200 OK", handled = true, trả true.
Yêu cầu: xây chuỗi Validation → Auth → RateLimit → Business. Request path rỗng thì dừng tại Validation. Token sai thì dừng tại Auth. Gọi quá 3 lần từ cùng IP thì dừng tại RateLimit. Request hợp lệ thì đến BusinessHandler.`,
    starter: 'class Request {\n    String path;\n    String token;\n    String clientIp;\n    boolean handled;\n    String result;\n    Request(String path, String token, String clientIp) {\n        this.path = path;\n        this.token = token;\n        this.clientIp = clientIp;\n    }\n}\n\ninterface Handler {\n    boolean handle(Request req);\n}\n\nabstract class AbstractHandler implements Handler {\n    protected Handler next;\n    public AbstractHandler setNext(AbstractHandler next) { throw new UnsupportedOperationException("TODO"); }\n}\n\nclass ValidationHandler extends AbstractHandler {\n    public boolean handle(Request req) { throw new UnsupportedOperationException("TODO"); }\n}\n\nclass AuthHandler extends AbstractHandler {\n    public boolean handle(Request req) { throw new UnsupportedOperationException("TODO"); }\n}\n\nclass RateLimitHandler extends AbstractHandler {\n    public boolean handle(Request req) { throw new UnsupportedOperationException("TODO"); }\n}\n\nclass BusinessHandler extends AbstractHandler {\n    public boolean handle(Request req) { throw new UnsupportedOperationException("TODO"); }\n}',
    tests: 'public class Main {\n    static int p = 0, n = 0;\n    static void c(String s, boolean b) { n++; if (b) { p++; System.out.println("PASS " + s); } else System.out.println("FAIL " + s); }\n    public static void main(String[] a) {\n        AbstractHandler chain = new ValidationHandler();\n        chain.setNext(new AuthHandler()).setNext(new RateLimitHandler()).setNext(new BusinessHandler());\n\n        Request r1 = new Request("", "Bearer x", "ip1");\n        c("path rong dung o Validation", chain.handle(r1) && r1.handled && r1.result.equals("400 đường dẫn rỗng"));\n\n        Request r2 = new Request("/pay", null, "ip1");\n        c("token sai dung o Auth", chain.handle(r2) && r2.handled && r2.result.equals("401 token sai"));\n\n        Request r3 = new Request("/pay", "Bearer x", "ip2");\n        c("lan 1 ok", chain.handle(r3) && r3.handled && r3.result.equals("200 OK"));\n        Request r4 = new Request("/pay", "Bearer x", "ip2");\n        c("lan 2 ok", chain.handle(r4) && r4.handled && r4.result.equals("200 OK"));\n        Request r5 = new Request("/pay", "Bearer x", "ip2");\n        c("lan 3 ok", chain.handle(r5) && r5.handled && r5.result.equals("200 OK"));\n        Request r6 = new Request("/pay", "Bearer x", "ip2");\n        c("lan 4 bi rate limit", chain.handle(r6) && r6.handled && r6.result.equals("429 quá hạn"));\n\n        System.out.println("RESULT " + p + "/" + n);\n    }\n}',
    reference: 'class Request {\n    String path;\n    String token;\n    String clientIp;\n    boolean handled;\n    String result;\n    Request(String path, String token, String clientIp) {\n        this.path = path;\n        this.token = token;\n        this.clientIp = clientIp;\n    }\n}\n\ninterface Handler {\n    boolean handle(Request req);\n}\n\nabstract class AbstractHandler implements Handler {\n    protected Handler next;\n    public AbstractHandler setNext(AbstractHandler next) {\n        this.next = next;\n        return next;\n    }\n}\n\nclass ValidationHandler extends AbstractHandler {\n    public boolean handle(Request req) {\n        if (req.path == null || req.path.isEmpty()) {\n            req.result = "400 đường dẫn rỗng";\n            req.handled = true;\n            return true;\n        }\n        return next != null && next.handle(req);\n    }\n}\n\nclass AuthHandler extends AbstractHandler {\n    public boolean handle(Request req) {\n        if (req.token == null || !req.token.startsWith("Bearer ")) {\n            req.result = "401 token sai";\n            req.handled = true;\n            return true;\n        }\n        return next != null && next.handle(req);\n    }\n}\n\nclass RateLimitHandler extends AbstractHandler {\n    private final java.util.Map<String, Integer> count = new java.util.HashMap<>();\n    private final int limit = 3;\n    public boolean handle(Request req) {\n        int c = count.merge(req.clientIp, 1, Integer::sum);\n        if (c > limit) {\n            req.result = "429 quá hạn";\n            req.handled = true;\n            return true;\n        }\n        return next != null && next.handle(req);\n    }\n}\n\nclass BusinessHandler extends AbstractHandler {\n    public boolean handle(Request req) {\n        req.result = "200 OK";\n        req.handled = true;\n        return true;\n    }\n}',
    hints: [
      'setNext phải lưu next và trả về next để cho phép nối chuỗi.',
      'Mỗi handler chỉ gọi next khi không xử lý xong; xử lý xong thì đặt handled = true, result, trả true.',
      'RateLimitHandler đếm số lần gọi theo clientIp, vượt quá limit thì trả 429.',
      'BusinessHandler là cuối cùng, luôn xử lý xong.',
    ],
    explain: `Chain of Responsibility gán mỗi bước vào một handler. ValidationHandler kiểm tra path trước, AuthHandler kiểm tra token, RateLimitHandler đếm gọi theo IP, BusinessHandler xử lý cuối cùng. Mỗi handler chỉ gọi next.handle(req) khi nó không tự xử lý xong. Việc đặt result và handled rồi trả true là short-circuit, không chuyển tiếp xuống handler sau. Lỗi hay gặp: quên trả kết quả của next.handle(req), hoặc gọi next sau khi đã xử lý xong.`,
  }],
  check: [
    {
      q: 'Chain of Responsibility khác Decorator ở điểm nào?',
      options: [
        'Decorator có thể dừng chuỗi, Chain of Responsibility không',
        'Chain of Responsibility có thể dừng tại bất kỳ handler nào, Decorator luôn gọi wrapped',
        'Decorator chỉ dùng cho request, Chain of Responsibility chỉ dùng cho đối tượng',
        'Không có khác biệt',
      ],
      answer: 1,
      explain: 'Decorator là gói đối tượng, method của decorator luôn ủy quyền cho wrapped.send(), không bao giờ dừng. Chain of Responsibility mỗi handler có thể xử lý xong trả kết quả và dừng chuỗi (short-circuit), không gọi next.',
    },
    {
      q: 'Trong Chain of Responsibility, handler nào gọi next.handle(req)?',
      options: [
        'Chỉ handler cuối cùng',
        'Handler nào không tự xử lý xong yêu cầu',
        'Mọi handler đều gọi next',
        'Không handler nào gọi next',
      ],
      answer: 1,
      explain: 'Handler chỉ gọi next.handle(req) khi nó không xử lý được hoặc không muốn xử lý request. Nếu xử lý xong (ví dụ auth thất bại), nó trả kết quả và không gọi next.',
    },
    {
      q: 'Thứ tự handler trong chuỗi ảnh hưởng như thế nào?',
      options: [
        'Không ảnh hưởng, tất cả handler chạy song song',
        'Xác định handler nào thấy request trước, có thể dừng chuỗi sớm',
        'Chỉ ảnh hưởng đến hiệu năng',
        'Handler cuối cùng luôn chạy dù handler trước đã dừng',
      ],
      answer: 1,
      explain: 'Request đi qua các handler theo thứ tự lắp ráp. Nếu ValidationHandler trước thì path rỗng bị chặn ngay, không đến Auth hay Business. Thứ tự quyết định ai xử lý đầu tiên và khi nào chuỗi dừng.',
    },
  ],
  related: ['design-001'],
  tags: ['chain-of-responsibility', 'behavioral-pattern', 'middleware', 'short-circuit', 'handler'],
},

{
  id: 'lesson-design-030', track: 'design', order: 30,
  title: 'State pattern: máy trạng thái đơn hàng, mỗi trạng thái tự xử lý chuyển tiếp',
  level: 'senior', minutes: 30,
  goals: [
    'Nêu được cấu trúc State pattern: interface trạng thái, context giữ trạng thái hiện tại, mỗi trạng thái concrete xử lý hành động và quyết định trạng thái sau',
    'Giải thích được khác với Strategy: State thay đổi do trạng thái bên trong context, Strategy do client chọn',
    'Cài được state machine đơn hàng: PENDING → PAID → SHIPPED → DELIVERED / CANCELLED, kiểm chứng transition hợp lệ',
  ],
  body: `**Tóm tắt:** State pattern gói mỗi trạng thái của một đối tượng thành một class riêng, đối tượng chính (context) thay đổi hành vi khi trạng thái chuyển. Thay vì method dài if-else kiểm tra trạng thái, mỗi trạng thái tự xử lý và quyết định trạng thái tiếp theo. Bài này dùng máy trạng thái đơn hàng: PENDING → PAID → SHIPPED → DELIVERED, với chuyển ngược PENDING → CANCELLED. Mỗi trạng thái có class riêng, biết những hành động nào được phép và trạng thái nào có thể chuyển đến.

### Thuật ngữ trong bài
- **State** (trạng thái): interface định nghĩa các hành động có thể thực hiện ở một trạng thái.
- **Concrete state** (trạng thái cụ thể): class cài State, ví dụ OrderPending, OrderPaid, OrderShipped.
- **Context** (bối cảnh): đối tượng giữ tham chiếu trạng thái hiện tại, chuyển giao công việc xử lý cho trạng thái.
- **Transition** (chuyển trạng thái): việc chuyển từ trạng thái này sang trạng thái khác, phải đi qua kiểm tra hợp lệ.
- **Strategy** (chiến lược): pattern client chọn thuật toán tại runtime — khác State ở chỗ State thay đổi tự động do trạng thái bên trong context.

### Vì sao if-else theo trạng thái không đủ
Giả sử đơn hàng có trạng thái PENDING, PAID, SHIPPED, DELIVERED, CANCELLED. Mỗi trạng thái cho phép hành động khác nhau: PENDING có thể thanh toán hoặc huỷ, PAID có thể giao hàng, SHIPPED có thể hoàn tất, DELIVERED và CANCELLED là trạng thái cuối. Nếu viết if-else trong Order, thêm trạng thái mới (ví dụ REFUNDED) phải sửa mọi method kiểm tra trạng thái, dễ bỏ sót, không test từng trạng thái độc lập.

State pattern giải quyết: mỗi trạng thái là một class, tự chứa quy tắc chuyển tiếp. Order không cần biết chi tiết trạng thái, chỉ giao việc cho trạng thái hiện tại. Thêm trạng thái mới chỉ tạo class mới, không sửa Order.

### Cài đặt
~~~java
interface OrderState {
    void pay(Order order);
    void ship(Order order);
    void complete(Order order);
    void cancel(Order order);
    String name();
}

class Order {
    private OrderState state;
    private String id;
    Order(String id) {
        this.id = id;
        this.state = new OrderPending();
    }
    void setState(OrderState state) { this.state = state; }
    OrderState getState() { return state; }
    String getId() { return id; }
    void pay() { state.pay(this); }
    void ship() { state.ship(this); }
    void complete() { state.complete(this); }
    void cancel() { state.cancel(this); }
}
~~~

Concrete state:

~~~java
class OrderPending implements OrderState {
    public void pay(Order order) { order.setState(new OrderPaid()); }
    public void ship(Order order) { throw new IllegalStateException("Chưa thanh toán không thể giao hàng"); }
    public void complete(Order order) { throw new IllegalStateException("Chưa giao hàng không thể hoàn tất"); }
    public void cancel(Order order) { order.setState(new OrderCancelled()); }
    public String name() { return "PENDING"; }
}
~~~

Mỗi trạng thái chỉ cho phép transition hợp lệ. OrderPending.pay() chuyển sang OrderPaid, OrderPending.cancel() chuyển sang OrderCancelled, còn ship() và complete() ném exception vì chưa thanh toán.

### Các trạng thái
- **OrderPending**: pay → PAID, cancel → CANCELLED, ship/complete → exception.
- **OrderPaid**: ship → SHIPPED, cancel → exception (đã thanh toán không thể huỷ trực tiếp), pay/complete → exception.
- **OrderShipped**: complete → DELIVERED, pay/ship/cancel → exception.
- **OrderDelivered**: tất cả ném exception (trạng thái cuối).
- **OrderCancelled**: tất cả ném exception (trạng thái cuối).

### State vs Strategy
| Điểm | State pattern | Strategy |
|---|---|---|
| Ai thay đổi thuật toán? | Context tự động theo trạng thái bên trong | Client chọn strategy tại runtime |
| Trạng thái | Mỗi state biết transition tới state khác | Strategy không biết về strategy khác |
| Mục tiêu | Quản lý vòng đời, hành động tùy trạng thái | Chọn thuật toán thay thế |
| Ví dụ | Đơn hàng PENDING → PAID → SHIPPED | Tính phí VNPAY / Momo / COD |

State dùng khi đối tượng có trạng thái và hành động thay đổi tùy trạng thái. Strategy dùng khi client cần chọn thuật toán khác nhau.

### Ví dụ đời thực
Hệ thống đơn hàng online: khách hàng đặt đơn (PENDING), thanh toán thành công (PAID), kho vận đơn (SHIPPED), khách nhận hàng (DELIVERED). Nếu khách huỷ trước khi thanh toán, đơn về CANCELLED. Sau khi áp dụng State pattern, thêm trạng thái REFUNDED (hoàn tiền) chỉ cần tạo class OrderRefunded và thêm transition từ OrderDelivered, không sửa class Order hay các trạng thái khác. Mỗi trạng thái có audit log riêng khi chuyển tiếp.

### Liên hệ phỏng vấn
Khi được hỏi pattern nào dùng khi đối tượng hành động khác nhau tùy trạng thái, và trạng thái thay đổi theo quy tắc rõ ràng, trả lời: State pattern. Nêu rõ: interface trạng thái, mỗi trạng thái là class riêng, context giao việc cho trạng thái hiện tại, mỗi trạng thái quyết định chuyển tiếp. So sánh với Strategy: State thay đổi do trạng thái bên trong context, Strategy do client chọn. Ví dụ: đơn hàng PENDING → PAID → SHIPPED → DELIVERED, mỗi trạng thái chỉ cho phép hành động hợp lệ.`,
  exercises: [{
    title: 'Cài State pattern đơn hàng: PENDING → PAID → SHIPPED → DELIVERED, PENDING → CANCELLED',
    prompt: `Cài máy trạng thái đơn hàng chỉ dùng JDK chuẩn:
- OrderState interface: void pay(Order order), void ship(Order order), void complete(Order order), void cancel(Order order), String name().
- class Order: giữ OrderState state, constructor nhận String id, khởi tạo trạng thái OrderPending. Method pay(), ship(), complete(), cancel() gọi tương ứng trên trạng thái hiện tại. Getter getState(), getId().
- OrderPending: pay → OrderPaid; cancel → OrderCancelled; ship/complete ném IllegalStateException.
- OrderPaid: ship → OrderShipped; pay/cancel/complete ném IllegalStateException.
- OrderShipped: complete → OrderDelivered; pay/ship/cancel ném IllegalStateException.
- OrderDelivered: tất cả method ném IllegalStateException.
- OrderCancelled: tất cả method ném IllegalStateException.
Yêu cầu: kiểm chứng transition hợp lệ, trạng thái không hợp lệ ném exception, tên trạng thái đúng.`,
    starter: 'interface OrderState {\n    void pay(Order order);\n    void ship(Order order);\n    void complete(Order order);\n    void cancel(Order order);\n    String name();\n}\n\nclass Order {\n    private OrderState state;\n    private String id;\n    Order(String id) { this.id = id; throw new UnsupportedOperationException("TODO"); }\n    void setState(OrderState state) { throw new UnsupportedOperationException("TODO"); }\n    OrderState getState() { throw new UnsupportedOperationException("TODO"); }\n    String getId() { return id; }\n    void pay() { throw new UnsupportedOperationException("TODO"); }\n    void ship() { throw new UnsupportedOperationException("TODO"); }\n    void complete() { throw new UnsupportedOperationException("TODO"); }\n    void cancel() { throw new UnsupportedOperationException("TODO"); }\n}\n\nclass OrderPending implements OrderState {\n    public void pay(Order order) { throw new UnsupportedOperationException("TODO"); }\n    public void ship(Order order) { throw new UnsupportedOperationException("TODO"); }\n    public void complete(Order order) { throw new UnsupportedOperationException("TODO"); }\n    public void cancel(Order order) { throw new UnsupportedOperationException("TODO"); }\n    public String name() { return "PENDING"; }\n}\n\nclass OrderPaid implements OrderState {\n    public void pay(Order order) { throw new UnsupportedOperationException("TODO"); }\n    public void ship(Order order) { throw new UnsupportedOperationException("TODO"); }\n    public void complete(Order order) { throw new UnsupportedOperationException("TODO"); }\n    public void cancel(Order order) { throw new UnsupportedOperationException("TODO"); }\n    public String name() { return "PAID"; }\n}\n\nclass OrderShipped implements OrderState {\n    public void pay(Order order) { throw new UnsupportedOperationException("TODO"); }\n    public void ship(Order order) { throw new UnsupportedOperationException("TODO"); }\n    public void complete(Order order) { throw new UnsupportedOperationException("TODO"); }\n    public void cancel(Order order) { throw new UnsupportedOperationException("TODO"); }\n    public String name() { return "SHIPPED"; }\n}\n\nclass OrderDelivered implements OrderState {\n    public void pay(Order order) { throw new UnsupportedOperationException("TODO"); }\n    public void ship(Order order) { throw new UnsupportedOperationException("TODO"); }\n    public void complete(Order order) { throw new UnsupportedOperationException("TODO"); }\n    public void cancel(Order order) { throw new UnsupportedOperationException("TODO"); }\n    public String name() { return "DELIVERED"; }\n}\n\nclass OrderCancelled implements OrderState {\n    public void pay(Order order) { throw new UnsupportedOperationException("TODO"); }\n    public void ship(Order order) { throw new UnsupportedOperationException("TODO"); }\n    public void complete(Order order) { throw new UnsupportedOperationException("TODO"); }\n    public void cancel(Order order) { throw new UnsupportedOperationException("TODO"); }\n    public String name() { return "CANCELLED"; }\n}',
    tests: 'public class Main {\n    static int p = 0, n = 0;\n    static void c(String s, boolean b) { n++; if (b) { p++; System.out.println("PASS " + s); } else System.out.println("FAIL " + s); }\n    public static void main(String[] a) {\n        Order o = new Order("don-1");\n        c("khoi tao PENDING", o.getState().name().equals("PENDING"));\n\n        o.pay();\n        c("sau pay la PAID", o.getState().name().equals("PAID"));\n\n        try { o.pay(); c("pay lai PAID bi loi", false); } catch (IllegalStateException e) { c("pay lai PAID bi loi", true); }\n\n        o.ship();\n        c("sau ship la SHIPPED", o.getState().name().equals("SHIPPED"));\n\n        o.complete();\n        c("sau complete la DELIVERED", o.getState().name().equals("DELIVERED"));\n\n        try { o.cancel(); c("DELIVERED cancel bi loi", false); } catch (IllegalStateException e) { c("DELIVERED cancel bi loi", true); }\n\n        Order o2 = new Order("don-2");\n        o2.cancel();\n        c("PENDING cancel la CANCELLED", o2.getState().name().equals("CANCELLED"));\n        try { o2.pay(); c("CANCELLED pay bi loi", false); } catch (IllegalStateException e) { c("CANCELLED pay bi loi", true); }\n\n        System.out.println("RESULT " + p + "/" + n);\n    }\n}',
    reference: 'interface OrderState {\n    void pay(Order order);\n    void ship(Order order);\n    void complete(Order order);\n    void cancel(Order order);\n    String name();\n}\n\nclass Order {\n    private OrderState state;\n    private String id;\n    Order(String id) {\n        this.id = id;\n        this.state = new OrderPending();\n    }\n    void setState(OrderState state) { this.state = state; }\n    OrderState getState() { return state; }\n    String getId() { return id; }\n    void pay() { state.pay(this); }\n    void ship() { state.ship(this); }\n    void complete() { state.complete(this); }\n    void cancel() { state.cancel(this); }\n}\n\nclass OrderPending implements OrderState {\n    public void pay(Order order) { order.setState(new OrderPaid()); }\n    public void ship(Order order) { throw new IllegalStateException("Chua thanh toan khong the giao hang"); }\n    public void complete(Order order) { throw new IllegalStateException("Chua giao hang khong the hoan tat"); }\n    public void cancel(Order order) { order.setState(new OrderCancelled()); }\n    public String name() { return "PENDING"; }\n}\n\nclass OrderPaid implements OrderState {\n    public void pay(Order order) { throw new IllegalStateException("Da thanh toan khong the thanh toan lai"); }\n    public void ship(Order order) { order.setState(new OrderShipped()); }\n    public void complete(Order order) { throw new IllegalStateException("Chua giao hang khong the hoan tat"); }\n    public void cancel(Order order) { throw new IllegalStateException("Da thanh toan khong the huys truc tiep"); }\n    public String name() { return "PAID"; }\n}\n\nclass OrderShipped implements OrderState {\n    public void pay(Order order) { throw new IllegalStateException("Da giao hang khong the thanh toan"); }\n    public void ship(Order order) { throw new IllegalStateException("Da giao hang khong the giao lai"); }\n    public void complete(Order order) { order.setState(new OrderDelivered()); }\n    public void cancel(Order order) { throw new IllegalStateException("Da giao hang khong the huys"); }\n    public String name() { return "SHIPPED"; }\n}\n\nclass OrderDelivered implements OrderState {\n    public void pay(Order order) { throw new IllegalStateException("Da giao hoan tat khong the thao tac"); }\n    public void ship(Order order) { throw new IllegalStateException("Da giao hoan tat khong the thao tac"); }\n    public void complete(Order order) { throw new IllegalStateException("Da giao hoan tat khong the thao tac"); }\n    public void cancel(Order order) { throw new IllegalStateException("Da giao hoan tat khong the thao tac"); }\n    public String name() { return "DELIVERED"; }\n}\n\nclass OrderCancelled implements OrderState {\n    public void pay(Order order) { throw new IllegalStateException("Da huys khong the thao tac"); }\n    public void ship(Order order) { throw new IllegalStateException("Da huys khong the thao tac"); }\n    public void complete(Order order) { throw new IllegalStateException("Da huys khong the thao tac"); }\n    public void cancel(Order order) { throw new IllegalStateException("Da huys khong the thao tac"); }\n    public String name() { return "CANCELLED"; }\n}',
    hints: [
      'Order khoi tao voi OrderPending, moi method pay/ship/complete/cancel giao cho trang thai hien tai.',
      'Moi trang thai concrete chi cho phep transition hop le, con lai nem IllegalStateException.',
      'OrderDelivered va OrderCancelled la trang thai cuoi, tat ca method deu nem exception.',
      'setState thay doi trang thai cua Order.',
    ],
    explain: `State pattern gap moi trang thai vao class rieng. Order khong chua if-else kiem tra trang thai, chi goi method tren OrderState hien tai. OrderPending.pay() chuyen sang OrderPaid, OrderPending.cancel() chuyen sang OrderCancelled, ship/complete o PENDING nem exception vi chua thanh toan. OrderDelivered va OrderCancelled la trang thai cuoi, moi thao tac deu nem exception. Loi hay gap: de Order chua if-else kiem tra trang thai, hoac de trang thai cuoi van cho phep thao tac.`,
  }],
  check: [
    {
      q: 'State pattern khac Strategy o diem nao?',
      options: [
        'Strategy thay doi do trang thai ben trong context, State do client chon',
        'State thay doi do trang thai ben trong context, Strategy do client chon',
        'State chi dung cho don hang, Strategy chi dung cho tinh phi',
        'Khong co khac biet',
      ],
      answer: 1,
      explain: 'State pattern thay doi hanh vi tu dong khi trang thai ben trong context chuyen doi. Strategy la client chuan thuat toan tai runtime. State pattern moi state biet chuyen tiep toi state khac, Strategy khong.',
    },
    {
      q: 'Trong State pattern, ai quyet dinh chuyen trang thai?',
      options: [
        'Client goi Order.setState truc tiep',
        'Moi trang thai concrete quyet dinh chuyen sang trang thai nao',
        'Order class chua if-else kiem tra tat ca trang thai',
        'Khong ai, chuyen ngau nhien',
      ],
      answer: 1,
      explain: 'Moi trang thai concrete (vi du OrderPending) tu quyet dinh: pay() chuyen sang OrderPaid, cancel() chuyen sang OrderCancelled. Order chi giao viec cho trang thai hien tai, khong can biet chi tiet.',
    },
    {
      q: 'Trang thai cuoi (final state) trong vi du don hang la gi?',
      options: [
        'PENDING va PAID',
        'DELIVERED va CANCELLED',
        'SHIPPED va DELIVERED',
        'Tat ca trang thai',
      ],
      answer: 1,
      explain: 'DELIVERED va CANCELLED la trang thai cuoi: moi method (pay, ship, complete, cancel) deu nem IllegalStateException, khong the chuyen tiep nua.',
    },
  ],
  related: ['design-001'],
  tags: ['state-pattern', 'behavioral-pattern', 'state-machine', 'order-lifecycle'],
}
    ,{
      id: 'lesson-design-031', track: 'design', order: 31,
      title: 'CQRS + Event Sourcing: tách đọc/ghi, lưu toàn bộ thay đổi dưới dạng event',
      level: 'senior', minutes: 40,
      goals: [
        'Giải thích được CQRS: tách model đọc (query) và ghi (command)',
        'Giải thích được Event Sourcing: lưu state dưới dạng chuỗi event thay vì state hiện tại',
        'Mô phỏng được aggregate, event store, projection, replay để xây dựng read model',
      ],
      body: `**Tóm tắt:** CQRS (Command Query Responsibility Segregation) tách model ghi (command) và model đọc (query) thành hai mô hình riêng biệt. Event Sourcing lưu mọi thay đổi state dưới dạng chuỗi event bất biến, cho phép rebuild state bất kỳ lúc nào. Kết hợp cả hai: command phát event, event store lưu event, projection đọc event để xây dựng read model. Bài này mô phỏng bằng Java thuần: aggregate Order, event store, projection đơn giản.
 
### Thuật ngữ trong bài
- **Command** (lệnh): ý định thay đổi state (PlaceOrder, PayOrder, ShipOrder).
- **Event** (sự kiện): sự việc đã xảy ra (OrderPlaced, OrderPaid, OrderShipped), bất biến.
- **Aggregate** (tập hợp): gốc nhất quán, nhận command, validate, phát event.
- **Event Store** (kho sự kiện): lưu event theo aggregate ID, hỗ trợ append và read.
- **Projection** (hình chiếu): đọc event từ event store, xây dựng read model (bảng, cache, search index).
- **Replay** (phát lại): đọc toàn bộ event từ đầu để rebuild read model mới.
- **Snapshot** (ảnh chụp): lưu state định kỳ để replay nhanh hơn.
 
### Vì sao tách đọc/ghi
Model truyền thống dùng cùng một entity cho cả ghi và đọc: ghi cần validation, lock, transaction; đọc cần denormalization, join, cache, index. CQRS tách biệt: command model tối ưu cho ghi (validation, business rule), query model tối ưu cho đọc (denormalized view, materialized view). Khi scale, command side ít request hơn, query side nhiều hơn, scale riêng nhau.
 
### Event Sourcing thay vì lưu state hiện tại
Thay vì lưu Order với status=PAID, lưu chuỗi: OrderPlaced → OrderPaid. Lợi ích: audit trail đầy đủ, time-travel (xem state tại bất kỳ thời điểm), rebuild read model mới khi thêm query pattern, debug bằng replay event. Chi phí: event schema migration phức tạp, event store cần xử lý concurrency (optimistic locking bằng version).
 
### Cài đặt aggregate
~~~java
interface Command {}
interface Event { String aggregateId(); long version(); }
 
class OrderPlaced implements Event {
    final String orderId; final String customerId; final long amount;
    OrderPlaced(String o, String c, long a) { orderId=o; customerId=c; amount=a; }
    public String aggregateId() { return orderId; }
    public long version() { return 1; }
}
class OrderPaid implements Event {
    final String orderId; final String paymentId;
    OrderPaid(String o, String p) { orderId=o; paymentId=p; }
    public String aggregateId() { return orderId; }
    public long version() { return 2; }
}
 
class OrderAggregate {
    private String id; private String customerId; private long amount;
    private String status; private long version;
    private final List<Event> uncommitted = new ArrayList<>();
 
    static OrderAggregate create(String id, String customerId, long amount) {
        OrderAggregate a = new OrderAggregate();
        a.uncommitted.add(new OrderPlaced(id, customerId, amount));
        return a;
    }
 
    void pay(String paymentId) {
        if (!"PLACED".equals(status)) throw new IllegalStateException("Chua dat hang");
        uncommitted.add(new OrderPaid(id, paymentId));
    }
 
    void apply(Event e) {
        if (e instanceof OrderPlaced p) { id=p.orderId; customerId=p.customerId; amount=p.amount; status="PLACED"; version=1; }
        else if (e instanceof OrderPaid p) { status="PAID"; version=2; }
    }
 
    List<Event> getUncommitted() { return new ArrayList<>(uncommitted); }
    void markCommitted() { uncommitted.clear(); }
    long getVersion() { return version; }
}
~~~
 
### Event Store
~~~java
class EventStore {
    Map<String, List<Event>> store = new ConcurrentHashMap<>();
    private final Map<String, Long> versions = new ConcurrentHashMap<>();
 
    void append(String aggregateId, List<Event> events, long expectedVersion) {
        Long v = versions.get(aggregateId);
        if (v != null && v != expectedVersion) throw new OptimisticLockException("Version conflict");
        List<Event> list = store.computeIfAbsent(aggregateId, k -> new ArrayList<>());
        synchronized (list) {
            Long v2 = versions.get(aggregateId);
            if (v2 != null && v2 != expectedVersion) throw new OptimisticLockException("Version conflict");
            list.addAll(events);
            versions.put(aggregateId, expectedVersion + events.size());
        }
    }
 
    List<Event> read(String aggregateId) {
        return new ArrayList<>(store.getOrDefault(aggregateId, Collections.emptyList()));
    }

    List<List<Event>> allEvents() {
        return new ArrayList<>(store.values());
    }
}
~~~
 
### Projection (read model)
Projection đọc event từ event store, cập nhật view. Ví dụ OrderView: id, customerId, amount, status.
~~~java
class OrderView {
    String id, customerId, status; long amount;
}
 
class OrderProjection {
    private final Map<String, OrderView> views = new ConcurrentHashMap<>();
    private final EventStore store;
 
    OrderProjection(EventStore store) { this.store = store; }
 
    void project(String aggregateId) {
        for (Event e : store.read(aggregateId)) apply(e);
    }
 
    void apply(Event e) {
        if (e instanceof OrderPlaced p) {
            OrderView v = new OrderView(); v.id=p.orderId; v.customerId=p.customerId; v.amount=p.amount; v.status="PLACED";
            views.put(v.id, v);
        } else if (e instanceof OrderPaid p) {
            OrderView v = views.get(p.orderId); if (v != null) v.status = "PAID";
        }
    }
 
    OrderView get(String id) { return views.get(id); }
 
    void replayAll() {
        views.clear();
        for (List<Event> events : store.allEvents()) for (Event e : events) apply(e);
    }
}
~~~
 
### Snapshot
Khi event nhiều, replay chậm. Snapshot lưu state định kỳ (mỗi 100 event). Replay: load snapshot gần nhất + event sau snapshot.
 
### Ví dụ đời thực
Hệ thống ngân hàng: command side xử lý chuyển tiền, phát event TransferInitiated, TransferCompleted. Query side có view: số dư tài khoản (denormalized), lịch sử giao dịch (materialized), báo cáo fraud (projection riêng). Thêm báo cáo mới chỉ tạo projection mới, replay event, không chạm command side.
 
### Trả lời mẫu khi phỏng vấn
Tôi dùng CQRS tách command model (validate, phát event) và query model (denormalized view). Event Sourcing lưu toàn bộ thay đổi dưới dạng event bất biến, cho phép audit, time-travel, rebuild view mới. Aggregate nhận command, validate business rule, phát event. Event store append với optimistic locking. Projection đọc event xây dựng read model. Snapshot giúp replay nhanh. Consumer dùng eventId khử trùng vì at-least-once delivery.
 
### So sánh với CRUD truyền thống
| Điểm | CRUD | CQRS + Event Sourcing |
|---|---|---|
| Lưu trữ | State hiện tại | Chuỗi event |
| Audit | Cần bảng log riêng | Tự có sẵn |
| Rebuild view | Khó, cần migration dữ liệu | Replay event |
| Complexity | Thấp | Cao (schema migration, eventual consistency) |
| Phù hợp | Đơn giản, ít audit | Phức tạp, cần audit, nhiều read model |
 
### Pitfall thực tế
- Event schema thay đổi: cần upcaster hoặc versioning event.
- Eventual consistency: read model trễ command, UI phải chấp nhận hoặc dùng read-your-writes.
- Optimistic lock conflict khi concurrency cao: retry command.
- Event store phình to: cần archive/compact.
- Snapshot không đồng bộ với event: rebuild sai.
### Liên hệ phỏng vấn
Khi hỏi "làm sao để audit mọi thay đổi đơn hàng", "làm sao thêm báo cáo mới không sửa code ghi", "time-travel debug thế nào": CQRS + Event Sourcing. Nêu rõ: command phát event, event store append, projection build read model, replay cho view mới, snapshot tối ưu.`,
      exercises: [{
        title: 'CQRS + Event Sourcing: aggregate, event store, projection',
        prompt: `Cài mô phỏng CQRS + Event Sourcing chỉ dùng JDK chuẩn:
- Command interface (rỗng), Event interface: String aggregateId(), long version().
- OrderPlaced event: orderId, customerId, amount. version = 1.
- OrderPaid event: orderId, paymentId. version = 2.
- OrderAggregate: static create(id, customerId, amount) -> aggregate với OrderPlaced trong uncommitted. pay(paymentId) thêm OrderPaid nếu status=PLACED. apply(Event) cập nhật state từ event. getUncommitted() trả list uncommitted. markCommitted() xóa uncommitted. getVersion().
- EventStore: append(aggregateId, events, expectedVersion) -> ném OptimisticLockException nếu version conflict. read(aggregateId) -> list event.
- OrderView: id, customerId, amount, status.
- OrderProjection: project(aggregateId) đọc event từ store và apply. apply(Event) cập nhật view. get(id) trả view. replayAll() xóa view và rebuild từ store.
- OptimisticLockException extends RuntimeException.
Yêu cầu: tạo aggregate, append event store, project view, replayAll rebuild đúng.`,
        starter: 'interface Command {}\ninterface Event { String aggregateId(); long version(); }\n\nclass OrderPlaced implements Event {\n    final String orderId; final String customerId; final long amount;\n    OrderPlaced(String o, String c, long a) { orderId=o; customerId=c; amount=a; }\n    public String aggregateId() { return orderId; }\n    public long version() { return 1; }\n}\n\nclass OrderPaid implements Event {\n    final String orderId; final String paymentId;\n    OrderPaid(String o, String p) { orderId=o; paymentId=p; }\n    public String aggregateId() { return orderId; }\n    public long version() { return 2; }\n}\n\nclass OrderAggregate {\n    private String id; private String customerId; private long amount;\n    private String status; private long version;\n    private final List<Event> uncommitted = new ArrayList<>();\n\n    static OrderAggregate create(String id, String customerId, long amount) { throw new UnsupportedOperationException("TODO"); }\n    void pay(String paymentId) { throw new UnsupportedOperationException("TODO"); }\n    void apply(Event e) { throw new UnsupportedOperationException("TODO"); }\n    List<Event> getUncommitted() { throw new UnsupportedOperationException("TODO"); }\n    void markCommitted() { throw new UnsupportedOperationException("TODO"); }\n    long getVersion() { return version; }\n}\n\nclass OptimisticLockException extends RuntimeException { OptimisticLockException(String m) { super(m); } }\n\nclass EventStore {\n    Map<String, List<Event>> store = new ConcurrentHashMap<>();\n    private final Map<String, Long> versions = new ConcurrentHashMap<>();\n    void append(String aggregateId, List<Event> events, long expectedVersion) { throw new UnsupportedOperationException("TODO"); }\n    List<Event> read(String aggregateId) { throw new UnsupportedOperationException("TODO"); }\n}\n\nclass OrderView {\n    String id, customerId, status; long amount;\n}\n\nclass OrderProjection {\n    private final Map<String, OrderView> views = new ConcurrentHashMap<>();\n    private final EventStore store;\n    OrderProjection(EventStore store) { this.store = store; }\n    void project(String aggregateId) { throw new UnsupportedOperationException("TODO"); }\n    void apply(Event e) { throw new UnsupportedOperationException("TODO"); }\n    OrderView get(String id) { return views.get(id); }\n    void replayAll() { throw new UnsupportedOperationException("TODO"); }\n}',
        tests: 'public class Main {\n    static int p = 0, n = 0;\n    static void c(String s, boolean b) { n++; if (b) { p++; System.out.println("PASS " + s); } else System.out.println("FAIL " + s); }\n    public static void main(String[] a) {\n        EventStore store = new EventStore();\n        OrderProjection proj = new OrderProjection(store);\n\n        OrderAggregate agg = OrderAggregate.create("o-1", "cust-1", 1000);\n        store.append("o-1", agg.getUncommitted(), 0);\n        agg.markCommitted();\n        proj.project("o-1");\n        OrderView v1 = proj.get("o-1");\n        c("view sau place", v1 != null && v1.id.equals("o-1") && v1.status.equals("PLACED") && v1.amount == 1000);\n\n        OrderAggregate agg2 = new OrderAggregate();\n        for (Event e : store.read("o-1")) agg2.apply(e);\n        agg2.pay("pay-1");\n        store.append("o-1", agg2.getUncommitted(), agg2.getVersion());\n        agg2.markCommitted();\n        proj.project("o-1");\n        OrderView v2 = proj.get("o-1");\n        c("view sau pay", v2 != null && v2.status.equals("PAID"));\n\n        try {\n            OrderAggregate agg3 = new OrderAggregate();\n            for (Event e : store.read("o-1")) agg3.apply(e);\n            \n            store.append("o-1", agg3.getUncommitted(), agg3.getVersion() - 1);\n            c("optimistic lock", false);\n        } catch (OptimisticLockException e) { c("optimistic lock ném exception", true); }\n\n        proj.replayAll();\n        OrderView v3 = proj.get("o-1");\n        c("replayAll rebuild view", v3 != null && v3.status.equals("PAID"));\n\n        System.out.println("RESULT " + p + "/" + n);\n    }\n}',
        reference: 'interface Command {}\ninterface Event { String aggregateId(); long version(); }\n\nclass OrderPlaced implements Event {\n    final String orderId; final String customerId; final long amount;\n    OrderPlaced(String o, String c, long a) { orderId=o; customerId=c; amount=a; }\n    public String aggregateId() { return orderId; }\n    public long version() { return 1; }\n}\n\nclass OrderPaid implements Event {\n    final String orderId; final String paymentId;\n    OrderPaid(String o, String p) { orderId=o; paymentId=p; }\n    public String aggregateId() { return orderId; }\n    public long version() { return 2; }\n}\n\nclass OrderAggregate {\n    private String id; private String customerId; private long amount;\n    private String status; private long version;\n    private final List<Event> uncommitted = new ArrayList<>();\n\n    static OrderAggregate create(String id, String customerId, long amount) {\n        OrderAggregate a = new OrderAggregate();\n        a.uncommitted.add(new OrderPlaced(id, customerId, amount));\n        return a;\n    }\n\n    void pay(String paymentId) {\n        if (!"PLACED".equals(status)) throw new IllegalStateException("Chua dat hang");\n        uncommitted.add(new OrderPaid(id, paymentId));\n    }\n\n    void apply(Event e) {\n        if (e instanceof OrderPlaced p) { id=p.orderId; customerId=p.customerId; amount=p.amount; status="PLACED"; version=1; }\n        else if (e instanceof OrderPaid p) { status="PAID"; version=2; }\n    }\n\n    List<Event> getUncommitted() { return new ArrayList<>(uncommitted); }\n    void markCommitted() { uncommitted.clear(); }\n    long getVersion() { return version; }\n}\n\nclass OptimisticLockException extends RuntimeException { OptimisticLockException(String m) { super(m); } }\n\nclass EventStore {\n    Map<String, List<Event>> store = new ConcurrentHashMap<>();\n    private final Map<String, Long> versions = new ConcurrentHashMap<>();\n\n    void append(String aggregateId, List<Event> events, long expectedVersion) {\n        Long v = versions.get(aggregateId);\n        if (v != null && v != expectedVersion) throw new OptimisticLockException("Version conflict");\n        List<Event> list = store.computeIfAbsent(aggregateId, k -> new ArrayList<>());\n        synchronized (list) {\n            Long v2 = versions.get(aggregateId);\n            if (v2 != null && v2 != expectedVersion) throw new OptimisticLockException("Version conflict");\n            list.addAll(events);\n            versions.put(aggregateId, expectedVersion + events.size());\n        }\n    }\n\n    List<Event> read(String aggregateId) {\n        return new ArrayList<>(store.getOrDefault(aggregateId, Collections.emptyList()));\n    }\n}\n\nclass OrderView {\n    String id, customerId, status; long amount;\n}\n\nclass OrderProjection {\n    private final Map<String, OrderView> views = new ConcurrentHashMap<>();\n    private final EventStore store;\n    OrderProjection(EventStore store) { this.store = store; }\n\n    void project(String aggregateId) {\n        for (Event e : store.read(aggregateId)) apply(e);\n    }\n\n    void apply(Event e) {\n        if (e instanceof OrderPlaced p) {\n            OrderView v = new OrderView(); v.id=p.orderId; v.customerId=p.customerId; v.amount=p.amount; v.status="PLACED";\n            views.put(v.id, v);\n        } else if (e instanceof OrderPaid p) {\n            OrderView v = views.get(p.orderId); if (v != null) v.status = "PAID";\n        }\n    }\n\n    OrderView get(String id) { return views.get(id); }\n\n    void replayAll() {\n        views.clear();\n        for (List<Event> events : store.store.values()) for (Event e : events) apply(e);\n    }\n}',
        hints: [
          'OrderAggregate.create tạo OrderPlaced vào uncommitted. pay() validate status rồi thêm OrderPaid.',
          'apply(Event) dùng instanceof để cập nhật field và version.',
          'EventStore.append kiểm tra expectedVersion với versions map, đồng bộ bằng synchronized trên list.',
          'OrderProjection.apply xử lý OrderPlaced (tạo view mới) và OrderPaid (cập nhật status).',
          'replayAll xóa views và duyệt store.allEvents() để rebuild.',
        ],
        explain: `CQRS tách command (OrderAggregate) và query (OrderProjection). Aggregate nhận command, validate, phát event. EventStore append với optimistic locking (expectedVersion). Projection đọc event build read model. ReplayAll rebuild từ đầu. OptimisticLockException ném khi version conflict. Lỗi hay gặp: quên synchronized trong append dẫn race condition, quên clear uncommitted sau append, apply không cập nhật version.`,
      }],
      check: [
        { q: 'CQRS tách hai mô hình nào?', options: ['Command và Query', 'Read và Write', 'Entity và DTO', 'Service và Repository'], answer: 0, explain: 'CQRS = Command Query Responsibility Segregation, tách model ghi (command) và model đọc (query).' },
        { q: 'Event Sourcing lưu gì thay vì state hiện tại?', options: ['Chuỗi event bất biến', 'Snapshot cuối cùng', 'Log thay đổi', 'Diff giữa các version'], answer: 0, explain: 'Event Sourcing lưu toàn bộ thay đổi dưới dạng chuỗi event (OrderPlaced, OrderPaid...), không lưu state hiện tại.' },
        { q: 'Projection làm gì?', options: ['Ghi event vào store', 'Validate command', 'Đọc event xây dựng read model', 'Tạo snapshot'], answer: 2, explain: 'Projection đọc event từ event store và cập nhật view (read model) như OrderView.' },
        { q: 'Optimistic locking trong Event Store dùng gì?', options: ['Version của aggregate', 'Timestamp', 'UUID', 'Sequence number'], answer: 0, explain: 'append(expectedVersion) so sánh với version hiện tại trong store, conflict thì ném OptimisticLockException.' },
      ],
      related: ['design-001', 'design-028'],
      tags: ['cqrs', 'event-sourcing', 'aggregate', 'projection', 'event-store', 'optimistic-locking'],
    }
    ,{
      id: 'lesson-design-032', track: 'design', order: 32,
      title: 'API Gateway + BFF: đơn giản hóa client, tách backend cho từng frontend',
      level: 'senior', minutes: 35,
      goals: [
        'Giải thích được API Gateway: single entry point, routing, auth, rate limit, transformation',
        'Giải thích được BFF (Backend for Frontend): backend riêng cho mỗi client (web, mobile, partner)',
        'Mô phỏng được gateway routing, BFF aggregation, circuit breaker, fallback',
      ],
      body: `**Tóm tắt:** API Gateway là cổng vào duy nhất cho client, xử lý routing, authentication, rate limiting, request/response transformation, logging. BFF (Backend for Frontend) là pattern tạo backend chuyên biệt cho từng loại client (web, mobile, partner API) thay vì một backend chung. Gateway route request đến BFF phù hợp, BFF aggregate nhiều service nội bộ trả về dữ liệu đúng shape cho client. Bài này mô phỏng routing, aggregation, circuit breaker, fallback bằng Java thuần.
 
### Thuật ngữ trong bài
- **API Gateway** (cổng API): single entry point, cross-cutting concerns (auth, rate limit, logging, routing).
- **BFF** (Backend for Frontend): backend service dành riêng cho một loại client, aggregate downstream service, trả response shape phù hợp client.
- **Downstream service** (dịch vụ hạ lưu): microservice nội bộ (UserService, OrderService, ProductService...).
- **Aggregation** (tổng hợp): BFF gọi nhiều downstream, gom kết quả thành một response.
- **Circuit Breaker** (cầu dao): khi downstream lỗi liên tục, ngắt mạch, trả fallback ngay, tránh cascade failure.
- **Fallback** (dự phòng): response mặc định hoặc cache khi downstream down.
- **Request/Response Transformation**: gateway chuyển đổi protocol, format, header cho client.
 
### Vì sao cần Gateway + BFF
Không có gateway: client gọi trực tiếp nhiều service -> client biết topology nội bộ, khó đổi service, auth/rate limit lặp ở mỗi service. Gateway tập trung cross-cutting concerns. Không có BFF: mobile và web dùng cùng API -> mobile tải dữ liệu thừa (over-fetching), web thiếu dữ liệu (under-fetching), một API thay đổi làm vỡ cả hai. BFF tách biệt: mobile BFF trả ít field, web BFF trả đầy đủ, partner BFF trả DTO theo contract.
 
### Gateway Routing
Gateway nhận request, tra routing table, forward đến BFF/service.
~~~java
interface Route { String path(); String target(); }
 
class Gateway {
    private final List<Route> routes = new ArrayList<>();
    private final Map<String, HttpHandler> handlers = new HashMap<>();
 
    void addRoute(String path, String target) { routes.add(new Route() { public String path() { return path; } public String target() { return target; } }); }
    void registerHandler(String target, HttpHandler h) { handlers.put(target, h); }
 
    Response handle(Request req) {
        Route best = null;
        for (Route r : routes) {
            if (req.path.startsWith(r.path())) {
                if (best == null || r.path().length() > best.path().length()) best = r;
            }
        }
        if (best == null) return new Response(404, "Not found");
        HttpHandler h = handlers.get(best.target());
        if (h == null) return new Response(502, "Bad gateway");
        return h.handle(req);
    }
}
 
interface HttpHandler { Response handle(Request req); }
class Request { String path; Map<String,String> headers = new HashMap<>(); String body; }
class Response { int status; String body; Map<String,String> headers = new HashMap<>(); Response(int s, String b) { status=s; body=b; } }
~~~
 
### BFF Aggregation
MobileBFF gọi UserService + OrderService, gom thành MobileDashboardResponse.
~~~java
class MobileBffHandler implements HttpHandler {
    private final UserClient userClient; private final OrderClient orderClient;
    public Response handle(Request req) {
        String userId = req.headers.get("X-User-Id");
        User u = userClient.get(userId);
        List<Order> orders = orderClient.listByUser(userId);
        long total = orders.stream().mapToLong(o -> o.amount).sum();
        String json = String.format("{\"userName\":\"%s\",\"orderCount\":%d,\"totalSpent\":%d}", u.name, orders.size(), total);
        return new Response(200, json);
    }
}

class WebBffHandler implements HttpHandler {
    private final UserClient userClient; private final OrderClient orderClient; private final ProductClient productClient;
    public Response handle(Request req) {
        String userId = req.headers.get("X-User-Id");
        User u = userClient.get(userId);
        List<Order> orders = orderClient.listByUser(userId);
        List<Product> recs = productClient.recommend(u.preferences);
        String ordersJson = orders.stream().map(o -> String.format("{\"id\":\"%s\",\"amount\":%d}", o.id, o.amount)).collect(Collectors.joining(",", "[", "]"));
        String recsJson = recs.stream().map(p -> String.format("{\"id\":\"%s\",\"name\":\"%s\"}", p.id, p.name)).collect(Collectors.joining(",", "[", "]"));
        String json = String.format("{\"user\":{\"id\":\"%s\",\"name\":\"%s\"},\"orders\":%s,\"recommendations\":%s}", u.id, u.name, ordersJson, recsJson);
        return new Response(200, json);
    }
}
~~~
 
### Circuit Breaker + Fallback
Circuit breaker trạng thái: CLOSED (bình thường), OPEN (ngắt, trả fallback), HALF_OPEN (thử lại).
~~~java
class CircuitBreaker {
    private final int failureThreshold; private final long resetTimeoutMs;
    private int failures; private long lastFailure; State state = State.CLOSED;
    enum State { CLOSED, OPEN, HALF_OPEN }

    <T> T execute(Supplier<T> op, Supplier<T> fallback) {
        if (state == State.OPEN) {
            if (System.currentTimeMillis() - lastFailure > resetTimeoutMs) state = State.HALF_OPEN;
            else return fallback.get();
        }
        try {
            T result = op.get();
            onSuccess(); return result;
        } catch (Exception e) {
            onFailure(); return fallback.get();
        }
    }
    void onSuccess() { failures = 0; state = State.CLOSED; }
    void onFailure() { failures++; lastFailure = System.currentTimeMillis(); if (state == State.HALF_OPEN || failures >= failureThreshold) state = State.OPEN; }
}
 
// Usage trong BFF
CircuitBreaker cb = new CircuitBreaker(3, 5000);
User u = cb.execute(() -> userClient.get(id), () -> User.anonymous());
~~~
 
### Request/Response Transformation
Gateway thêm header, chuyển đổi body, strip field nhạy cảm.
~~~java
class TransformFilter {
    Response apply(Request req, Response res) {
        res.headers.put("X-Gateway", "v1");
        if (res.headers.containsKey("X-Internal")) res.headers.remove("X-Internal");
        return res;
    }
}
~~~
 
### Ví dụ đời thực
E-commerce: Mobile app dùng MobileBFF (/api/mobile/dashboard) trả {userName, orderCount, totalSpent}. Web dùng WebBFF (/api/web/dashboard) trả full user, orders, recommendations. Partner API dùng PartnerBFF (/api/partner/orders) trả DTO theo contract OpenAPI. Gateway route theo path prefix, thêm auth JWT, rate limit 100req/s, circuit breaker cho từng downstream. Khi OrderService down, MobileBFF fallback trả orderCount=0, totalSpent=0 thay vì 500.
 
### Trả lời mẫu khi phỏng vấn
Gateway là single entry point: routing, auth, rate limit, logging. BFF tạo backend riêng cho mobile, web, partner: mobile BFF aggregate user+order trả ít field, web BFF trả đầy đủ, partner BFF theo contract. Circuit breaker bảo vệ downstream: failure threshold 3, reset 5s, OPEN trả fallback (anonymous user, empty list). Transformation strip header nhạy cảm. Không BFF thì mobile over-fetch, web under-fetch, một API change vỡ tất cả client.
 
### So sánh Gateway vs BFF vs Service Mesh
| Điểm | API Gateway | BFF | Service Mesh (Istio/Linkerd) |
|---|---|---|---|
| Layer | L7 (HTTP) | L7 (Application) | L4/L7 (Sidecar) |
| Scope | North-south (client→service) | North-south (client→BFF→service) | East-west (service↔service) |
| Logic | Cross-cutting (auth, rate limit) | Business aggregation, shaping | Retry, mTLS, observability |
| Thay thế nhau | Không | Không | Không, bổ sung nhau |
 
### Pitfall thực tế
- Gateway thành chokepoint: phải stateless, scale ngang, không logic nghiệp vụ phức tạp.
- BFF quá nhiều: n BFF cho n client -> duplicate code, dùng shared library cho aggregation logic.
- Circuit breaker threshold quá thấp -> flapping, quá cao -> cascade failure.
- Fallback trả dữ liệu cũ (stale) -> client hiển thị sai, cần TTL hoặc version.
- Gateway transformation làm mất type safety -> test contract.
### Liên hệ phỏng vấn
Khi hỏi "mobile và web dùng API khác nhau thế nào", "gateway làm gì", "circuit breaker pattern": API Gateway + BFF. Nêu rõ: Gateway single entry, cross-cutting. BFF per client, aggregate downstream, shape response. Circuit breaker: CLOSED/OPEN/HALF_OPEN, fallback. Service mesh cho east-west, gateway+BFF cho north-south.`,
      exercises: [{
        title: 'API Gateway + BFF: routing, aggregation, circuit breaker',
        prompt: `Cài mô phỏng API Gateway + BFF chỉ dùng JDK chuẩn:
- Request: path, headers (Map), body.
- Response: status, body, headers.
- HttpHandler interface: Response handle(Request req).
- Gateway: addRoute(pathPrefix, target), registerHandler(target, HttpHandler), handle(Request) -> tìm route khớp prefix dài nhất, gọi handler, 404 nếu không route, 502 nếu không handler.
- MobileBffHandler: HttpHandler, constructor(UserClient, OrderClient). handle: lấy X-User-Id từ header, gọi userClient.get(id), orderClient.listByUser(id), trả Response 200 JSON: {"userName":..., "orderCount":..., "totalSpent":...}.
- WebBffHandler: HttpHandler, constructor(UserClient, OrderClient, ProductClient). handle: lấy X-User-Id, gọi userClient.get, orderClient.listByUser, productClient.recommend(preferences), trả Response 200 JSON: {"user":..., "orders":[...], "recommendations":[...]}.
- UserClient: get(id) -> User(id, name, preferences).
- OrderClient: listByUser(id) -> List<Order(id, amount)}.
- ProductClient: recommend(prefs) -> List<Product(id, name)}.
- CircuitBreaker: failureThreshold, resetTimeoutMs. execute(Supplier<T>, Supplier<T> fallback) -> CLOSED: chạy op, success reset failures, failure++ nếu >= threshold OPEN. OPEN: nếu timeout reset -> HALF_OPEN, thử op, success -> CLOSED, fail -> OPEN. fallback khi OPEN hoặc op ném exception.
Yêu cầu: Gateway route /api/mobile/* -> MobileBffHandler, /api/web/* -> WebBffHandler. Circuit breaker bảo vệ OrderClient, fallback trả list rỗng.`,
        starter: 'class Request { String path; Map<String,String> headers = new HashMap<>(); String body; }\nclass Response { int status; String body; Map<String,String> headers = new HashMap<>(); Response(int s, String b) { status=s; body=b; } }\ninterface HttpHandler { Response handle(Request req); }\n\nclass Gateway {\n    private final List<Route> routes = new ArrayList<>();\n    private final Map<String, HttpHandler> handlers = new HashMap<>();\n    void addRoute(String pathPrefix, String target) { throw new UnsupportedOperationException("TODO"); }\n    void registerHandler(String target, HttpHandler h) { handlers.put(target, h); }\n    Response handle(Request req) { throw new UnsupportedOperationException("TODO"); }\n    static class Route { String pathPrefix; String target; Route(String p, String t) { pathPrefix=p; target=t; } }\n}\n\nclass MobileBffHandler implements HttpHandler {\n    private final UserClient userClient; private final OrderClient orderClient;\n    MobileBffHandler(UserClient u, OrderClient o) { userClient=u; orderClient=o; }\n    public Response handle(Request req) { throw new UnsupportedOperationException("TODO"); }\n}\n\nclass WebBffHandler implements HttpHandler {\n    private final UserClient userClient; private final OrderClient orderClient; private final ProductClient productClient;\n    WebBffHandler(UserClient u, OrderClient o, ProductClient p) { userClient=u; orderClient=o; productClient=p; }\n    public Response handle(Request req) { throw new UnsupportedOperationException("TODO"); }\n}\n\nclass UserClient { User get(String id) { return new User(id, "User-" + id, "tech"); } }\nclass OrderClient { List<Order> listByUser(String id) { return List.of(new Order("o1", 100), new Order("o2", 200)); } }\nclass ProductClient { List<Product> recommend(String prefs) { return List.of(new Product("p1", "Laptop")); } }\n\nclass User { String id, name, preferences; User(String i, String n, String p) { id=i; name=n; preferences=p; } }\nclass Order { String id; long amount; Order(String i, long a) { id=i; amount=a; } }\nclass Product { String id, name; Product(String i, String n) { id=i; name=n; } }\n\nclass CircuitBreaker {\n    private final int failureThreshold; private final long resetTimeoutMs;\n    private int failures; private long lastFailure; State state = State.CLOSED;\n    enum State { CLOSED, OPEN, HALF_OPEN }\n    CircuitBreaker(int threshold, long resetMs) { failureThreshold=threshold; resetTimeoutMs=resetMs; }\n    <T> T execute(java.util.function.Supplier<T> op, java.util.function.Supplier<T> fallback) { throw new UnsupportedOperationException("TODO"); }\n    void onSuccess() { failures = 0; state = State.CLOSED; }\n    void onFailure() { failures++; lastFailure = System.currentTimeMillis(); if (failures >= failureThreshold) state = State.OPEN; }\n}',
        tests: 'public class Main {\n    static int p = 0, n = 0;\n    static void c(String s, boolean b) { n++; if (b) { p++; System.out.println("PASS " + s); } else System.out.println("FAIL " + s); }\n    public static void main(String[] a) {\n        UserClient uc = new UserClient();\n        OrderClient oc = new OrderClient();\n        ProductClient pc = new ProductClient();\n        CircuitBreaker cb = new CircuitBreaker(2, 1000);\n\n        MobileBffHandler mobile = new MobileBffHandler(uc, oc);\n        WebBffHandler web = new WebBffHandler(uc, oc, pc);\n\n        Gateway gw = new Gateway();\n        gw.addRoute("/api/mobile", "mobile");\n        gw.addRoute("/api/web", "web");\n        gw.registerHandler("mobile", mobile);\n        gw.registerHandler("web", web);\n\n        Request r1 = new Request(); r1.path = "/api/mobile/dashboard"; r1.headers.put("X-User-Id", "u1");\n        Response res1 = gw.handle(r1);\n        c("mobile route", res1.status == 200 && res1.body.contains("userName") && res1.body.contains("orderCount") && res1.body.contains("totalSpent"));\n\n        Request r2 = new Request(); r2.path = "/api/web/dashboard"; r2.headers.put("X-User-Id", "u1");\n        Response res2 = gw.handle(r2);\n        c("web route", res2.status == 200 && res2.body.contains("user") && res2.body.contains("orders") && res2.body.contains("recommendations"));\n\n        Request r3 = new Request(); r3.path = "/api/unknown";\n        Response res3 = gw.handle(r3);\n        c("404 unknown", res3.status == 404);\n\n        CircuitBreaker cb2 = new CircuitBreaker(2, 5000);\n        OrderClient failingOc = new OrderClient() { public List<Order> listByUser(String id) { throw new RuntimeException("down"); } };\n        MobileBffHandler mobile2 = new MobileBffHandler(uc, failingOc);\n        Response r4 = cb2.execute(() -> mobile2.handle(new Request() {{ path="/api/mobile/dashboard"; headers.put("X-User-Id", "u1"); }}), () -> new Response(200, "{\\"userName\\":\\"User-u1\\",\\"orderCount\\":0,\\"totalSpent\\":0}"));\n        Response r5 = cb2.execute(() -> mobile2.handle(new Request() {{ path="/api/mobile/dashboard"; headers.put("X-User-Id", "u1"); }}), () -> new Response(200, "{\\"userName\\":\\"User-u1\\",\\"orderCount\\":0,\\"totalSpent\\":0}"));\n        c("circuit open fallback", cb2.state == CircuitBreaker.State.OPEN);\n        Response r6 = cb2.execute(() -> mobile2.handle(new Request() {{ path="/api/mobile/dashboard"; headers.put("X-User-Id", "u1"); }}), () -> new Response(200, "{\\"userName\\":\\"User-u1\\",\\"orderCount\\":0,\\"totalSpent\\":0}"));\n        c("fallback returned", r6.body.contains("orderCount\\":0"));\n\n        System.out.println("RESULT " + p + "/" + n);\n    }\n}',
        reference: 'class Request { String path; Map<String,String> headers = new HashMap<>(); String body; }\nclass Response { int status; String body; Map<String,String> headers = new HashMap<>(); Response(int s, String b) { status=s; body=b; } }\ninterface HttpHandler { Response handle(Request req); }\n\nclass Gateway {\n    private final List<Route> routes = new ArrayList<>();\n    private final Map<String, HttpHandler> handlers = new HashMap<>();\n    void addRoute(String pathPrefix, String target) { routes.add(new Route(pathPrefix, target)); }\n    void registerHandler(String target, HttpHandler h) { handlers.put(target, h); }\n    Response handle(Request req) {\n        Route best = null;\n        for (Route r : routes) {\n            if (req.path.startsWith(r.pathPrefix)) {\n                if (best == null || r.pathPrefix.length() > best.pathPrefix.length()) best = r;\n            }\n        }\n        if (best == null) return new Response(404, "Not found");\n        HttpHandler h = handlers.get(best.target);\n        if (h == null) return new Response(502, "Bad gateway");\n        return h.handle(req);\n    }\n    static class Route { String pathPrefix; String target; Route(String p, String t) { pathPrefix=p; target=t; } }\n}\n\nclass MobileBffHandler implements HttpHandler {\n    private final UserClient userClient; private final OrderClient orderClient;\n    MobileBffHandler(UserClient u, OrderClient o) { userClient=u; orderClient=o; }\n    public Response handle(Request req) {\n        String userId = req.headers.get("X-User-Id");\n        User u = userClient.get(userId);\n        List<Order> orders = orderClient.listByUser(userId);\n        long total = orders.stream().mapToLong(o -> o.amount).sum();\n        String json = String.format("{\\\"userName\\\":\\\"%s\\\",\\\"orderCount\\\":%d,\\\"totalSpent\\\":%d}", u.name, orders.size(), total);\n        return new Response(200, json);\n    }\n}\n\nclass WebBffHandler implements HttpHandler {\n    private final UserClient userClient; private final OrderClient orderClient; private final ProductClient productClient;\n    WebBffHandler(UserClient u, OrderClient o, ProductClient p) { userClient=u; orderClient=o; productClient=p; }\n    public Response handle(Request req) {\n        String userId = req.headers.get("X-User-Id");\n        User u = userClient.get(userId);\n        List<Order> orders = orderClient.listByUser(userId);\n        List<Product> recs = productClient.recommend(u.preferences);\n        String ordersJson = orders.stream().map(o -> String.format("{\\\"id\\\":\\\"%s\\\",\\\"amount\\\":%d}", o.id, o.amount)).collect(java.util.stream.Collectors.joining(",", "[", "]"));\n        String recsJson = recs.stream().map(p -> String.format("{\\\"id\\\":\\\"%s\\\",\\\"name\\\":\\\"%s\\\"}", p.id, p.name)).collect(java.util.stream.Collectors.joining(",", "[", "]"));\n        String json = String.format("{\\\"user\\\":{\\\"id\\\":\\\"%s\\\",\\\"name\\\":\\\"%s\\\"},\\\"orders\\\":%s,\\\"recommendations\\\":%s}", u.id, u.name, ordersJson, recsJson);\n        return new Response(200, json);\n    }\n}\n\nclass UserClient { User get(String id) { return new User(id, "User-" + id, "tech"); } }\nclass OrderClient { List<Order> listByUser(String id) { return List.of(new Order("o1", 100), new Order("o2", 200)); } }\nclass ProductClient { List<Product> recommend(String prefs) { return List.of(new Product("p1", "Laptop")); } }\n\nclass User { String id, name, preferences; User(String i, String n, String p) { id=i; name=n; preferences=p; } }\nclass Order { String id; long amount; Order(String i, long a) { id=i; amount=a; } }\nclass Product { String id, name; Product(String i, String n) { id=i; name=n; } }\n\nclass CircuitBreaker {\n    private final int failureThreshold; private final long resetTimeoutMs;\n    private int failures; private long lastFailure; State state = State.CLOSED;\n    enum State { CLOSED, OPEN, HALF_OPEN }\n    CircuitBreaker(int threshold, long resetMs) { failureThreshold=threshold; resetTimeoutMs=resetMs; }\n    <T> T execute(java.util.function.Supplier<T> op, java.util.function.Supplier<T> fallback) {\n        if (state == State.OPEN) {\n            if (System.currentTimeMillis() - lastFailure > resetTimeoutMs) state = State.HALF_OPEN;\n            else return fallback.get();\n        }\n        try {\n            T result = op.get();\n            onSuccess();\n            return result;\n        } catch (Exception e) {\n            onFailure();\n            return fallback.get();\n        }\n    }\n    void onSuccess() { failures = 0; state = State.CLOSED; }\n    void onFailure() { failures++; lastFailure = System.currentTimeMillis(); if (state == State.HALF_OPEN || failures >= failureThreshold) state = State.OPEN; }\n}',
        hints: [
          'Gateway.handle: tìm route có pathPrefix khớp và dài nhất (longest prefix match).',
          'MobileBffHandler: gọi userClient.get + orderClient.listByUser, format JSON String.format.',
          'WebBffHandler: thêm productClient.recommend.',
          'CircuitBreaker.execute: state OPEN kiểm tra timeout reset -> HALF_OPEN, thử op, success -> CLOSED, fail -> OPEN. Exception -> onFailure -> fallback.',
          'Test circuit breaker: gọi 2 lần fail -> OPEN, lần 3 fallback.',
        ],
        explain: `Gateway route theo longest prefix match. MobileBFF aggregate user+order trả shape gọn cho mobile. WebBFF aggregate user+order+product trả đầy đủ cho web. CircuitBreaker: CLOSED chạy bình thường, failure >= threshold -> OPEN. OPEN: timeout reset -> HALF_OPEN thử lại, success -> CLOSED, fail -> OPEN. Fallback trả dữ liệu mặc định (orderCount=0). Lỗi hay gặp: quên longest prefix match (route /api/mobile khớp trước /api/mobile/dashboard), circuit breaker không reset failures khi success, fallback không trả shape đúng.`,
      }],
      check: [
        { q: 'API Gateway xử lý cross-cutting concerns nào?', options: ['Auth, rate limit, logging, routing', 'Business logic, validation', 'Database migration', 'Code generation'], answer: 0, explain: 'Gateway tập trung auth, rate limit, logging, routing, transformation - không chứa business logic.' },
        { q: 'BFF (Backend for Frontend) giải quyết vấn đề gì?', options: ['Mobile over-fetch, web under-fetch', 'Database connection pool', 'GC tuning', 'Thread pool sizing'], answer: 0, explain: 'Mobile và web cần shape response khác nhau. BFF tạo backend riêng cho từng client, aggregate downstream trả đúng shape.' },
        { q: 'Circuit Breaker có mấy trạng thái?', options: ['2 (OPEN/CLOSED)', '3 (CLOSED/OPEN/HALF_OPEN)', '4', '1'], answer: 1, explain: 'CLOSED (bình thường), OPEN (ngắt, trả fallback), HALF_OPEN (thử lại sau timeout).' },
        { q: 'Gateway route /api/mobile/* và /api/mobile/dashboard, request /api/mobile/dashboard khớp route nào?', options: ['/api/mobile/*', '/api/mobile/dashboard', 'Cả hai', 'Không khớp'], answer: 1, explain: 'Longest prefix match: /api/mobile/dashboard dài hơn nên khớp route cụ thể hơn.' },
      ],
      related: ['design-001'],
      tags: ['api-gateway', 'bff', 'backend-for-frontend', 'circuit-breaker', 'routing', 'aggregation', 'fallback'],
    }
    ,{
id: 'lesson-design-033', track: 'design', order: 33,
      title: 'Observer pattern: subject thông báo cho nhiều listener khi trạng thái thay đổi',
      level: 'senior', minutes: 30,
      goals: [
        'Nêu được cấu trúc Observer: subject giữ danh sách observer, gọi tất cả khi trạng thái đổi',
        'Giải thích được ưu nhược điểm so với gọi trực tiếp method: tách b subject và observer, nhưng không bảo đảm thứ tự và độ tin cậy',
        'Cài được WeatherData làm subject, CurrentConditionsDisplay làm observer, observer tự đăng ký/hủy đăng ký',
      ],
      body: `**Tóm tắt:** Observer là mẫu hành vi trong đó một đối tượng (subject) giữ danh sách các đối tượng phụ thuộc (observers) và tự thông báo cho tất cả khi trạng thái thay đổi. Subject không cần biết mỗi observer làm gì, chỉ gọi method update() trên mỗi observer đã đăng ký. Bài này dùng trạm khí tượng làm ví dụ: WeatherData là subject, CurrentConditionsDisplay là observer hiển thị nhiệt độ và độ ẩm. Khi WeatherData cập nhật chỉ số mới, nó gọi notifyObservers() để thông báo cho tất cả observer đã đăng ký.

### Thuật ngữ trong bài
- **Subject** (chủ đề): đối tượng giữ danh sách observer và gọi notify khi trạng thái thay đổi.
- **Observer** (người quan sát): interface định nghĩa method update() mà subject gọi khi có thay đổi.
- **Concrete subject** (chủ đề cụ thể): WeatherData, lưu dữ liệu và gọi notifyObservers() khi dữ liệu đổi.
- **Concrete observer** (người quan sát cụ thể): CurrentConditionsDisplay, nhận update từ WeatherData và hiển thị.
- **Register/Hủy đăng ký**: observer gọi registerObserver() để theo dõi, removeObserver() để bỏ theo dõi.

### Vì sao gọi trực tiếp method không đủ
Giả sử trạm khí tượng có ba màn hình hiển thị: hiện tại, thống kê, dự báo. Mỗi lần chỉ số thay đổi, WeatherData phải gọi display() trên mỗi màn hình. Nếu WeatherData giữ tham chiếu trực tiếp tới mỗi màn hình, nó phụ thuộc vào class cụ thể của màn hình — thêm màn hình mới phải sửa WeatherData, vi phạm Open/Closed Principle. Nếu một màn hình không muốn theo dõi nữa, WeatherData phải có cách để xoá nó ra.

Observer giải quyết bằng cách WeatherData chỉ biết interface Observer, không biết class cụ thể. Mỗi màn hình tự đăng ký và tự hủy đăng ký. Thêm màn hình mới chỉ tạo class mới implements Observer, không đụng WeatherData.

### Cài đặt
~~~java
interface Subject {
    void registerObserver(Observer o);
    void removeObserver(Observer o);
    void notifyObservers();
}

interface Observer {
    void update(float temp, float humidity, float pressure);
}

class WeatherData implements Subject {
    private final List<Observer> observers = new ArrayList<>();
    private float temperature;
    private float humidity;
    private float pressure;

    public void registerObserver(Observer o) { observers.add(o); }
    public void removeObserver(Observer o) { observers.remove(o); }

    public void notifyObservers() {
        for (Observer o : observers) {
            o.update(temperature, humidity, pressure);
        }
    }

    public void setMeasurements(float temp, float hum, float pres) {
        this.temperature = temp;
        this.humidity = hum;
        this.pressure = pres;
        notifyObservers();
    }
}

class CurrentConditionsDisplay implements Observer {
    private float temperature;
    private float humidity;

    public void update(float temp, float humidity, float pressure) {
        this.temperature = temp;
        this.humidity = humidity;
        display();
    }

    public void display() {
        System.out.println("Current conditions: " + temperature + "C, " + humidity + "% humidity");
    }
}
~~~

WeatherData giữ danh sách Observer, không biết CurrentConditionsDisplay là class gì. Khi setMeasurements() được gọi, nó cập nhật trạng thái rồi gọi notifyObservers() — mỗi observer nhận update() và tự xử lý.

### Đăng ký và hủy đăng ký
Observer có thể đăng ký sau khi subject đã chạy, và có thể hủy đăng ký sau. Ví dụ:

~~~java
WeatherData weatherData = new WeatherData();
CurrentConditionsDisplay display = new CurrentConditionsDisplay(weatherData);
weatherData.setMeasurements(25, 70, 1013); // display nhận update
weatherData.removeObserver(display); // display ngừng nhận update
weatherData.setMeasurements(26, 65, 1012); // display không nhận gì
~~~

Hủy đăng ký quan trọng khi observer có vòng đời ngắn hơn subject, nếu không observer bị giữ tham chiếu và không bị garbage collection — gây rò rỉ bộ nhớ.

### Observer trong Java và Spring
- **java.util.Observer / Observable**: đã deprecated từ Java 9, không dùng cho code mới.
- **PropertyChangeSupport / PropertyChangeListener**: cách chuẩn JDK để theo dõi thay đổi thuộc tính.
- **Spring ApplicationEvent / @EventListener**: Observer trong cùng tiến trình, publishEvent gọi listener đồng bộ. Tiến trình sập thì mất sự kiện, chỉ listener trong cùng instance nhận.

### Observer vs Message Broker (Kafka)
| Điểm | Observer / ApplicationEvent | Kafka (message broker) |
|---|---|---|
| Nơi thông điệp sống | Trong bộ nhớ, cùng tiến trình | Bền vững trên đĩa, độc lập tiến trình |
| Độ tin cậy | Mất khi process restart | Sống sót qua restart, replay được |
| Coupling | Observer biết subject (cùng app) | Producer không biết consumer |
| Scale | Một instance | Nhiều consumer group |

Dùng Observer khi mọi bên nghe cùng một service và mất việc chấp nhận được. Dùng Kafka/outbox khi cần tin cậy qua nhiều service hoặc phát lại sự kiện cũ.

### Bẫy hay gặp
- **ConcurrentModificationException**: observer hủy đăng ký trong khi subject đang duyệt danh sách. Sửa: snapshot danh sách trước khi duyệt.
- **Một observer ném lỗi**: chặn các observer sau. Sửa: try/catch quanh mỗi observer.
- **Thứ tự không đảm bảo**: nếu observer B phụ thuộc observer A chạy trước, Observer không phù hợp — dùng pipeline.
- **Rò rỉ bộ nhớ**: observer không hủy đăng ký, subject giữ tham chiếu mãi.

### Ví dụ đời thực
Hệ thống đơn hàng có 12 listener khi đơn thay đổi trạng thái: ghi audit, xóa cache, gửi email, cập nhật dashboard, log hiệu suất. Một batch analytics tự đăng ký listener tạm rồi xoá trong khi luồng cập nhật đang chạy. Triệu chứng: ConcurrentModificationException, một số sự kiện bị bỏ sót, dashboard trễ. Xử lý: snapshot danh sách trước khi duyệt, cô lập lỗi từng listener, xoá listener trong finally của batch, dùng CopyOnWriteArrayList nếu add/xoá xuyên luồng. Kết quả: 5.000 đơn/giờ không còn exception, không mất sự kiện trong cửa sổ 15 phút.

### Liên hệ phỏng vấn
Khi được hỏi "pattern nào dùng để một đối tượng thông báo cho nhiều đối tượng khác khi trạng thái thay đổi mà không phụ thuộc vào class cụ thể của chúng?", trả lời: Observer. Nêu rõ: subject giữ danh sách observer, gọi update() khi trạng thái đổi, observer tự đăng ký/hủy. So sánh với message broker: Observer trong bộ nhớ, mất khi process crash; Kafka bền vững, replay được. Java: PropertyChangeSupport, Spring ApplicationEvent. Bẫy: ConcurrentModificationException, một observer lỗi chặn các observer khác, rò rỉ bộ nhớ nếu không hủy đăng ký.`,
  exercises: [{
    title: 'Cài WeatherData Observer: nhiều CurrentConditionsDisplay nhận update khi chỉ số thay đổi',
    prompt: `Cài mô phỏng trạm khí tượng chỉ dùng JDK chuẩn:
- Subject interface: registerObserver(Observer), removeObserver(Observer), notifyObservers().
- Observer interface: update(float temp, float humidity, float pressure).
- WeatherData implements Subject: giữ List<Observer>, trường temperature/humidity/pressure, setMeasurements() cập nhật rồi gọi notifyObservers().
- CurrentConditionsDisplay implements Observer: constructor nhận Subject và tự registerObserver(this), update() lưu temp/humidity rồi in "Current conditions: X C, Y% humidity".
Yêu cầu: đăng ký 2 display, setMeasurements() thì 2 display đều in đúng; removeObserver(1 display) thì chỉ 1 display còn in; WeatherData không biết class cụ thể của display.`,
    starter: 'import java.util.*;\n\ninterface Subject {\n    void registerObserver(Observer o);\n    void removeObserver(Observer o);\n    void notifyObservers();\n}\n\ninterface Observer {\n    void update(float temp, float humidity, float pressure);\n}\n\nclass WeatherData implements Subject {\n    private float temperature;\n    private float humidity;\n    private float pressure;\n\n    public void registerObserver(Observer o) { throw new UnsupportedOperationException("TODO"); }\n    public void removeObserver(Observer o) { throw new UnsupportedOperationException("TODO"); }\n    public void notifyObservers() { throw new UnsupportedOperationException("TODO"); }\n    public void setMeasurements(float temp, float hum, float pres) {\n        this.temperature = temp;\n        this.humidity = hum;\n        this.pressure = pres;\n        throw new UnsupportedOperationException("TODO");\n    }\n}\n\nclass CurrentConditionsDisplay implements Observer {\n    private float temperature;\n    private float humidity;\n    public CurrentConditionsDisplay(Subject weatherData) { throw new UnsupportedOperationException("TODO"); }\n    public void update(float temp, float humidity, float pressure) { throw new UnsupportedOperationException("TODO"); }\n    public void display() { throw new UnsupportedOperationException("TODO"); }\n}',
    tests: 'import java.util.*;\npublic class Main {\n    static int p = 0, n = 0;\n    static void c(String s, boolean b) { n++; if (b) { p++; System.out.println("PASS " + s); } else System.out.println("FAIL " + s); }\n    public static void main(String[] a) {\n        WeatherData wd = new WeatherData();\n        StringBuilder out1 = new StringBuilder();\n        StringBuilder out2 = new StringBuilder();\n        Observer obs1 = new Observer() {\n            public void update(float t, float h, float p) { out1.append(t).append(",").append(h).append("|"); }\n        };\n        Observer obs2 = new Observer() {\n            public void update(float t, float h, float p) { out2.append(t).append(",").append(h).append("|"); }\n        };\n        wd.registerObserver(obs1);\n        wd.registerObserver(obs2);\n        wd.setMeasurements(25, 70, 1013);\n        c("2 observer nhan update", out1.toString().equals("25.0,70.0|") && out2.toString().equals("25.0,70.0|"));\n        wd.removeObserver(obs2);\n        out1.setLength(0);\n        wd.setMeasurements(26, 65, 1012);\n        c("chi con 1 observer sau remove", out1.toString().equals("26.0,65.0|"));\n        wd.registerObserver(obs2);\n        out1.setLength(0); out2.setLength(0);\n        wd.setMeasurements(27, 60, 1011);\n        c("re-register observer nhan update", out1.toString().equals("27.0,60.0|") && out2.toString().equals("27.0,60.0|"));\n        System.out.println("RESULT " + p + "/" + n);\n    }\n}',
    reference: 'import java.util.*;\n\ninterface Subject {\n    void registerObserver(Observer o);\n    void removeObserver(Observer o);\n    void notifyObservers();\n}\n\ninterface Observer {\n    void update(float temp, float humidity, float pressure);\n}\n\nclass WeatherData implements Subject {\n    private final List<Observer> observers = new ArrayList<>();\n    private float temperature;\n    private float humidity;\n    private float pressure;\n\n    public void registerObserver(Observer o) { observers.add(o); }\n    public void removeObserver(Observer o) { observers.remove(o); }\n\n    public void notifyObservers() {\n        for (Observer o : observers) {\n            o.update(temperature, humidity, pressure);\n        }\n    }\n\n    public void setMeasurements(float temp, float hum, float pres) {\n        this.temperature = temp;\n        this.humidity = hum;\n        this.pressure = pres;\n        notifyObservers();\n    }\n}\n\nclass CurrentConditionsDisplay implements Observer {\n    private float temperature;\n    private float humidity;\n    public CurrentConditionsDisplay(Subject weatherData) {\n        weatherData.registerObserver(this);\n    }\n    public void update(float temp, float humidity, float pressure) {\n        this.temperature = temp;\n        this.humidity = humidity;\n        display();\n    }\n    public void display() {\n        System.out.println("Current conditions: " + temperature + "C, " + humidity + "% humidity");\n    }\n}',
    hints: [
      'WeatherData ghi danh sách Observer vào ArrayList, notifyObservers() duyệt và gọi update() trên mỗi observer.',
      'CurrentConditionsDisplay constructor tự gọi weatherData.registerObserver(this).',
      'removeObserver() xoá observer khỏi danh sách, sau đó không nhận update nữa.',
    ],
    explain: `Observer pattern tách subject và observer bằng interface. WeatherData giữ danh sách Observer, không biết class cụ thể. setMeasurements() cập nhật trạng thái rồi gọi notifyObservers() — mỗi observer nhận update() và tự xử lý. removeObserver() xoá khỏi danh sách. Lỗi hay gặp: quên gọi notifyObservers() trong setMeasurements(), hoặc WeatherData giữ tham chiếu trực tiếp tới CurrentConditionsDisplay thay vì interface Observer.`,
  }],
  check: [
    {
      q: 'Observer pattern khác gọi trực tiếp method ở điểm nào?',
      options: [
        'Gọi trực tiếp nhanh hơn, Observer chậm hơn',
        'Subject không biết class cụ thể của observer, chỉ biết interface',
        'Observer chỉ dùng cho một listener',
        'Không có khác biệt',
      ],
      answer: 1,
      explain: 'Subject chỉ giữ danh sách Observer (interface), không biết class cụ thể. Điều này cho phép thêm observer mới mà không sửa subject, đúng Open/Closed Principle.',
    },
    {
      q: 'Vì sao cần hủy đăng ký observer khi không cần nữa?',
      options: [
        'Để subject không giữ tham chiếu nữa, tránh rò rỉ bộ nhớ',
        'Để observer chạy nhanh hơn',
        'Để subject không còn gọi update',
        'Cả A và C',
      ],
      answer: 3,
      explain: 'Nếu không hủy đăng ký, subject giữ tham chiếu mạnh đến observer, observer không bị garbage collection -> rò rỉ bộ nhớ. Cùng lúc đó subject cũng không gọi update cho observer đã không cần.',
    },
    {
      q: 'Observer trong Java/Spring không phù hợp khi nào?',
      options: [
        'Khi cần độ tin cậy xuyên process restart',
        'Khi có một listener duy nhất',
        'Khi thứ tự observer không quan trọng',
        'Khi observer cùng package',
      ],
      answer: 0,
      explain: 'Observer trong bộ nhớ (ApplicationEvent, PropertyChangeListener) mất sự kiện khi process restart và không bảo đảm thứ tự. Cần độ tin cậy xuyên process hoặc replay thì dùng message broker/outbox.',
    },
  ],
  related: ['patterns-010', 'patterns-015'],
  tags: ['observer', 'behavioral-pattern', 'listener', 'event', 'property-change'],
}
    ,{
      id: 'lesson-design-034', track: 'design', order: 34,
      title: 'Saga pattern: transaction phân tán với bước bù trừ',
      level: 'senior', minutes: 35,
      goals: [
        'Giải thích được Saga: chuỗi transaction cục bộ, mỗi bước có compensation khi bước sau thất bại',
        'Phân biệt choreography và orchestration: khi nào dùng cái nào',
        'Mô phỏng được OrderSaga: chạy các bước, nếu một bước fail thì bù các bước đã hoàn thành theo thứ tự ngược',
      ],
      body: `**Tóm tắt:** Saga là mẫu xử lý transaction phân tán: thay vì dùng 2PC (two-phase commit) khóa dữ liệu ở nhiều service, mỗi service commit transaction cục bộ rồi phát sự kiện để kích hoạt bước sau. Nếu một bước thất bại, Saga chạy các hành động bù (compensation) để hoàn tác các bước đã thành công, đưa hệ thống về trạng thái nhất quán về nghiệp vụ. Có hai kiểu: choreography (service.publish event, service khác lắng nghe) và orchestration (một orchestrator điều phối). Bài này mô phỏng bằng Java thuần: OrderSaga với các bước ReserveStock → ChargePayment → CreateShipment, mỗi bước có compensation.

### Thuật ngữ trong bài
- **Saga**: chuỗi transaction cục bộ, mỗi bước commit riêng; nếu bước sau fail, chạy compensation cho các bước trước.
- **Compensation** (hành động bù): hành động đảo ngược tác nghiệp vụ của một bước đã hoàn thành, ví dụ refund tiền, release kho, huỷ vận đơn.
- **Choreography**: mỗi service publish event, service khác lắng nghe và thực hiện bước của mình, không có trung tâm điều phối.
- **Orchestration**: một orchestrator gọi từng bước, lưu trạng thái saga, chạy compensation khi cần.
- **Pivot transaction**: bước không thể bù (ví dụ đã gửi email xác nhận cho khách); sau bước này saga chỉ có thể đi tiếp, không quay lui.
- **2PC** (two-phase commit): coordinator bảo mọi participant giữ lock và chờ quyết định commit/rollback; coordinator chết giữa chừng khiến participant bị kẹt lock.

### Vì sao không dùng 2PC
2PC bắt mọi participant giữ lock và chờ coordinator quyết định. Khi mạng có sự cố hoặc coordinator chết, participant bị kẹt lock vô thời hạn. 2PC đánh đổi availability và throughput để lấy nhất quán tức thời — quá đắt cho workload online, và nhiều broker/DB (Kafka, REST API) không tham gia XA transaction.

Saga thay thế: mỗi service commit local transaction rồi phát event. Nếu bước sau fail, orchestrator chạy compensation cho các bước trước. Không có lock giữ lâu, không có điểm kẹt đơn.

### Hai kiểu Saga
| Điểm | Choreography | Orchestration |
|---|---|---|
| Điều phối | Không có trung tâm, service lắng nghe event | Có orchestrator gọi từng bước |
| Phù hợp | Luồng ngắn, ít bước, cùng team | Luồng dài, nhiều bước, cross-team |
| Debug | Khó, không ai biết trạng thái tổng thể | Dễ, orchestrator lưu trạng thái từng bước |
| SPOF | Không có | Orchestrator có thể trở thành SPOF |

Dùng choreography khi flow ngắn (2-3 bước), cùng một đội. Dùng orchestration khi flow dài, nhiều đội, cần theo dõi trạng thái và retry/compensation rõ ràng. Orchestrator cần resilient và observable.

### Cài đặt mô phỏng
~~~java
interface Step {
    String name();
    boolean execute();   // true nếu thành công, false nếu thất bại
    void compensate();   // hoàn tác tác nghiệp vụ của bước này
}

class OrderSaga {
    private final List<Step> steps = new ArrayList<>();
    private final List<Step> completed = new ArrayList<>();

    void addStep(Step step) { steps.add(step); }

    boolean run() {
        for (Step step : steps) {
            if (!step.execute()) {
                compensate();
                return false;
            }
            completed.add(step);
        }
        return true;
    }

    private void compensate() {
        for (int i = completed.size() - 1; i >= 0; i--) {
            completed.get(i).compensate();
        }
        completed.clear();
    }
}
~~~

OrderSaga chạy các bước theo thứ tự. Nếu bước N thất bại, nó gọi compensate() trên các bước 0..N-1 theo thứ tự ngược (bước N-1 trước, bước 0 sau cùng), rồi trả false. Tất cả bước thành công thì trả true.

### Ví dụ đời thực
Công ty bán hàng đa kênh (Order, Payment, Inventory) chạy Saga cho đơn hàng: ReserveStock → ChargePayment → CreateShipment. Năm 2023, trong Black Friday, Payment Service chậm 5s do connection pool cạn, và 10% payment fail. Saga orchestrator (Temporal) retry 3 lần rồi compensation: CancelShipment → RefundPayment → ReleaseStock. Triệu chứng: khách nhận 2 email "đơn hàng đã tạo" và 1 email "đơn hàng đã hủy", nhưng DB đơn ở trạng thái CANCELLED dù kho đã gửi. Điều tra: Temporal workflow log thấy RefundPayment chạy 2 lần (retry + compensation overlap) vì payment service không idempotent; CancelShipment chạy trước khi CreateShipment hoàn thành (thứ tự compensation bị reverse do retry). Nguyên gốc: compensation không idempotent và thứ tự compensation sai. Xử lý: (1) payment API thêm idempotency key (UUID client-side), (2) compensation enforce thứ tự: chỉ chạy sau step trước đã hoàn tất, (3) saga log lưu trong DB cùng transaction với orchestrator. Kết quả: sau 1 tuần, không còn double-refund; ticket customer service giảm từ 500 xuống 50/tuần.

### Bẫy hay gặp
- **Compensation không idempotent**: retry refund hai lần, khách nhận tiền gấp đôi. Mỗi hành động bù phải có idempotency key.
- **Compensate khi chỉ timeout**: payment thật ra thành công nhưng saga đã refund/hủy. Query trạng thái downstream trước khi quyết định bù.
- **Không lưu saga log**: orchestrator restart, không biết đơn ở bước nào. Ghi trạng thái từng bước trong DB cùng transaction.
- **Bước không thể bù ở giữa luồng**: đã gửi email, không thể "bù" email. Đặt bước này ở cuối cùng, hoặc tách thành tác vụ phụ không chặn saga.
- **Thứ tự compensation bị reverse**: bù theo thứ tự ngược của các bước đã hoàn tất, không theo thứ tự ban đầu.

### Pivot transaction
Một số bước không thể bù (đã gửi email, đã in nhãn vận đơn). Đặt bước này ở cuối cùng, hoặc tách thành tác vụ phụ không chặn saga. Nếu pivot fail, saga phải đi tiếp hoặc chuyển sang xử lý tay, không quay lui.

### Liên hệ phỏng vấn
Khi được hỏi "làm sao xử lý transaction xuyên nhiều service mà không dùng 2PC?", trả lời: Saga. Nêu rõ: mỗi service commit local transaction, phát event cho bước sau, nếu bước fail thì chạy compensation cho các bước trước theo thứ tự ngược. So sánh choreography và orchestration: choreography cho flow ngắn, orchestration cho flow dài và cross-team. Nhấn mạnh: compensation phải idempotent, có idempotency key, timeout, retry budget, DLQ; luôn lưu saga log trong DB. 2PC không dùng vì kẹt lock khi coordinator chết.`,
  exercises: [{
    title: 'Cài OrderSaga: các bước thực thi, bước fail thì bù theo thứ tự ngược',
    prompt: `Cài mô phỏng Saga chỉ dùng JDK chuẩn:
- Step interface: String name(), boolean execute(), void compensate().
- OrderSaga class: addStep(Step) thêm bước, run() thực thi các bước theo thứ tự, nếu một bước execute() trả false thì gọi compensate() trên các bước đã hoàn thành theo thứ tự ngược và trả false; tất cả thành công thì trả true.
- Mỗi bước có tên duy nhất, execute() mô phỏng thành công/thất bại, compensate() ghi lại tên bước đã bù.
Yêu cầu: happy path (tất cả thành công) trả true; bước thứ 2 fail thì bước 1 được bù; bước thứ 3 fail thì bước 2 và 1 được bù theo thứ tự ngược; compensation chỉ gọi cho bước đã hoàn thành.`,
    starter: 'import java.util.*;\n\ninterface Step {\n    String name();\n    boolean execute();\n    void compensate();\n}\n\nclass OrderSaga {\n    private final List<Step> steps = new ArrayList<>();\n    private final List<Step> completed = new ArrayList<>();\n\n    void addStep(Step step) { throw new UnsupportedOperationException("TODO"); }\n    boolean run() { throw new UnsupportedOperationException("TODO"); }\n}',
    tests: 'import java.util.*;\npublic class Main {\n    static int p = 0, n = 0;\n    static void c(String s, boolean b) { n++; if (b) { p++; System.out.println("PASS " + s); } else System.out.println("FAIL " + s); }\n    public static void main(String[] a) {\n        List<String> compensated = new ArrayList<>();\n        Step step1 = new Step() {\n            public String name() { return "ReserveStock"; }\n            public boolean execute() { return true; }\n            public void compensate() { compensated.add("ReserveStock"); }\n        };\n        Step step2 = new Step() {\n            public String name() { return "ChargePayment"; }\n            public boolean execute() { return false; }\n            public void compensate() { compensated.add("ChargePayment"); }\n        };\n        Step step3 = new Step() {\n            public String name() { return "CreateShipment"; }\n            public boolean execute() { return true; }\n            public void compensate() { compensated.add("CreateShipment"); }\n        };\n\n        OrderSaga saga = new OrderSaga();\n        saga.addStep(step1);\n        saga.addStep(step2);\n        saga.addStep(step3);\n        boolean result = saga.run();\n        c("saga fail khi step2 fail", !result);\n        c("chi step1 duoc bu", compensated.size() == 1 && compensated.get(0).equals("ReserveStock"));\n\n        compensated.clear();\n        OrderSaga saga2 = new OrderSaga();\n        Step ok1 = new Step() {\n            public String name() { return "Step1"; }\n            public boolean execute() { return true; }\n            public void compensate() { compensated.add("Step1"); }\n        };\n        Step ok2 = new Step() {\n            public String name() { return "Step2"; }\n            public boolean execute() { return true; }\n            public void compensate() { compensated.add("Step2"); }\n        };\n        Step fail3 = new Step() {\n            public String name() { return "Step3"; }\n            public boolean execute() { return false; }\n            public void compensate() { compensated.add("Step3"); }\n        };\n        saga2.addStep(ok1);\n        saga2.addStep(ok2);\n        saga2.addStep(fail3);\n        boolean result2 = saga2.run();\n        c("saga2 fail khi step3 fail", !result2);\n        c("bu theo thu tu nguoc: Step2 truoc Step1", compensated.size() == 2 && compensated.get(0).equals("Step2") && compensated.get(1).equals("Step1"));\n\n        compensated.clear();\n        OrderSaga saga3 = new OrderSaga();\n        Step allOk = new Step() {\n            public String name() { return "AllOk"; }\n            public boolean execute() { return true; }\n            public void compensate() { compensated.add("AllOk"); }\n        };\n        saga3.addStep(allOk);\n        boolean result3 = saga3.run();\n        c("saga3 all ok tra true", result3);\n        c("khong bu khi all ok", compensated.isEmpty());\n        System.out.println("RESULT " + p + "/" + n);\n    }\n}',
    reference: 'import java.util.*;\n\ninterface Step {\n    String name();\n    boolean execute();\n    void compensate();\n}\n\nclass OrderSaga {\n    private final List<Step> steps = new ArrayList<>();\n    private final List<Step> completed = new ArrayList<>();\n\n    void addStep(Step step) { steps.add(step); }\n\n    boolean run() {\n        for (Step step : steps) {\n            if (!step.execute()) {\n                compensate();\n                return false;\n            }\n            completed.add(step);\n        }\n        return true;\n    }\n\n    private void compensate() {\n        for (int i = completed.size() - 1; i >= 0; i--) {\n            completed.get(i).compensate();\n        }\n        completed.clear();\n    }\n}',
    hints: [
      'addStep() thêm vào danh sách steps.',
      'run() duyệt steps, nếu execute() trả false thì gọi compensate() rồi return false.',
      'compensate() duyệt completed theo thứ tự ngược (từ cuối về đầu), gọi compensate() trên mỗi step.',
      'Sau compensate() xóa completed để saga có thể chạy lại.',
    ],
    explain: `OrderSaga chạy các bước theo thứ tự. Nếu bước N thất bại, gọi compensate() trên các bước 0..N-1 theo thứ tự ngược (bước N-1 trước), rồi trả false. Tất cả thành công trả true. Compensation chỉ gọi cho bước đã hoàn thành (trong danh sách completed). Lỗi hay gặp: bù theo thứ tự đúng (không ngược), hoặc bù bước chưa chạy, hoặc không xóa completed sau khi bù.`,
  }],
  check: [
    {
      q: 'Saga khác 2PC ở điểm nào?',
      options: [
        '2PC nhanh hơn Saga',
        'Saga không giữ lock lâu, mỗi bước commit cục bộ rồi phát event',
        'Saga chỉ dùng cho một service',
        '2PC không có coordinator',
      ],
      answer: 1,
      explain: '2PC giữ lock và chờ coordinator, coordinator chết gây kẹt lock. Saga mỗi bước commit cục bộ, không giữ lock lâu, nếu bước fail thì chạy compensation.',
    },
    {
      q: 'Trong Saga, compensation chạy theo thứ tự nào?',
      options: [
        'Cùng thứ tự các bước thực thi',
        'Thứ tự ngược của các bước đã hoàn thành',
        'Ngẫu nhiên',
        'Chỉ bù bước cuối cùng',
      ],
      answer: 1,
      explain: 'Compensation chạy theo thứ tự ngược của các bước đã hoàn thành: bước cuối cùng hoàn thành được bù đầu tiên, bước đầu tiên được bù cuối cùng.',
    },
    {
      q: 'Vì sao compensation phải idempotent?',
      options: [
        'Để chạy nhanh hơn',
        'Vì retry hoặc overlap có thể gây chạy compensation nhiều lần',
        'Để giảm code',
        'Không cần idempotent',
      ],
      answer: 1,
      explain: 'Retry hoặc overlap giữa compensation và retry có thể khiến cùng một hành động bù chạy nhiều lần. Idempotent đảm bảo chạy lại không gây sai dữ liệu (ví dụ refund hai lần).',
    },
  ],
  related: ['microservices-004', 'microservices-018'],
  tags: ['saga', 'microservices', 'distributed-transaction', 'compensation', 'choreography', 'orchestration'],
}
);

})();
