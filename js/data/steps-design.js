/* Màn chơi thật track design. Format: AGENTS.md mục 19. */
(window.LESSON_STEPS = window.LESSON_STEPS || []).push(
{
  id: 'step-design-001',
  lesson: 'lesson-design-001',
  heading: 'Cơ chế từng bước: Token bucket thực thi như thế nào',
  type: 'predict',
  prompt: 'Bucket capacity = 5, refill rate = 2 token/giây, bucket đang trống 0 token. Client để yên 1 giờ rồi gửi 6 request liên tiếp. Kết quả?',
  code: 'Bucket(5, 2).allow(now + 3600_000) x 6, elapsed đã được nạp theo công thức min(capacity, tokens + elapsed * rate / 1000)',
  options: [
    '6 request đều được cho phép',
    '1 request được, 5 tiếp theo bị từ chối',
    '5 request được, request thứ 6 bị từ chối',
    '2 request được, 4 bị từ chối'
  ],
  answer: 2,
  explain: 'Sau 1 giờ, công thức nạp thêm 2 x 3600 = 7200 token, nhưng Math.min(capacity, ...) chặn ở capacity = 5 nên bucket chỉ có 5 token. 5 request đầu được cho phép và hết token; request thứ 6 thấy tokens = 0 nên bị từ chối và không trừ token. Đáp án 1 sai vì quên chặn capacity; đáp án 3 sai vì 2 token/giây là tốc độ nạp trung bình, không phải số token tối đa. Đây chính là điều làm burst có giới hạn thay vì bị nạp vô hạn khi idle.'
},
{
  id: 'step-design-002',
  lesson: 'lesson-design-001',
  heading: 'Sliding window log',
  type: 'blank',
  prompt: 'Điền toán tử để cửa sổ chỉ nhận request khi số timestamp còn lại chưa đạt limit.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    if (timestamps.size() ___ limit) {\n      timestamps.add(now);\n      System.out.println("allow");\n    } else {\n      System.out.println("reject");\n    }\n  }\n}',
  blanks: [
    ['<', 'less than']
  ],
  explain: 'Đúng là dấu nhỏ hơn: danh sách chỉ được nhận khi còn dung lượng, tức size() < limit. Nếu dùng <= thì khi size() đã bằng limit vẫn nhận thêm, khiến cửa sổ vượt limit. Khi từ chối, danh sách không đổi. Độ phức tạp phụ thuộc việc cleanup timestamp cũ trước khi kiểm tra.'
},
{
  id: 'step-design-003',
  lesson: 'lesson-design-001',
  heading: 'Pitfall vận hành',
  type: 'tapline',
  prompt: 'Dòng nào trong policy chi phí là sai để mọi endpoint cùng tốn 1 token?',
  code: 'class CostPolicy {\n  int cost(String route) {\n    return 1;   // mọi route cùng 1 token\n  }\n}',
  bad: [3],
  explain: 'Dòng 3 trả 1 cho mọi route, nên health check nhẹ và upload 1 GB đều tốn 1 token. Policy đúng phải gán weight theo endpoint (bytes, CPU cost) và trừ cost token thay vì luôn 1. Đây là pitfall vận hành thường gặp: limiter chỉ đếm request nên không phản ánh chi phí thật của downstream.'
},
{
  id: 'step-design-004',
  lesson: 'lesson-design-002',
  heading: 'Cơ chế từng bước: LRU (LinkedHashMap) thực thi như thế nào',
  type: 'predict',
  prompt: 'Trong LRU dùng HashMap + danh sách đôi có sentinel, head.next trỏ vào entry nào?',
  options: [
    'entry ít dùng nhất (LRU)',
    'entry mới nhất (MRU)',
    'entry được thêm sớm nhất và chưa bao giờ đọc',
    'entry rỗng'
  ],
  answer: 0,
  explain: 'head là sentinel đặt trước entry LRU, nên head.next là entry ít dùng nhất; tail.prev là entry mới nhất. Khi vượt capacity, code unlink head.next và xoá khỏi map. Đáp án 1 sai vì MRU nằm ở tail; đáp án 2 sai vì danh sách theo thứ tự vừa dùng, không phải thời điểm thêm đầu tiên.'
},
{
  id: 'step-design-005',
  lesson: 'lesson-design-002',
  heading: 'Cơ chế từng bước: LFU thực thi như thế nào',
  type: 'blank',
  prompt: 'Điền phép tăng minFreq khi bucket tần suất cũ rỗng và đang là tần suất nhỏ nhất.',
  code: 'if (oldList.isEmpty() && freq == minFreq) {\n    minFreq = ___;\n}',
  blanks: [
    ['minFreq + 1', 'minFreq++']
  ],
  explain: 'Khi bucket tần suất cũ rỗng và freq == minFreq thì tần suất nhỏ nhất hiện có phải tăng 1, nên minFreq = minFreq + 1 (hoặc minFreq++). Nếu bucket cũ còn entry hoặc không phải minFreq, minFreq giữ nguyên để eviction vẫn O(1). Đáp án sai nếu gán minFreq = freq hoặc giảm minFreq, vì đó không còn là tần suất nhỏ nhất.'
},
{
  id: 'step-design-006',
  lesson: 'lesson-design-002',
  heading: 'Lỗi hay gặp trên production',
  type: 'tapline',
  prompt: 'Dòng nào cấu hình Caffeine có thể gây OOM khi value là byte[] lớn?',
  code: 'Cache<String, byte[]> cache = Caffeine.newBuilder()\n    .maximumSize(10_000)\n    .build();',
  bad: [2],
  explain: 'maximumSize giới hạn số entry, không giới hạn byte. Với 10_000 entry × 100 KB là khoảng 1 GB heap, có thể OOM. Cách đúng là maximumWeight kèm weigher tính trọng số theo kích thước value (và/hoặc maximumWeight), để giới hạn memory chứ không chỉ số bản ghi.'
},
{
  id: 'step-design-007',
  lesson: 'lesson-design-003',
  heading: 'Ring với virtual nodes',
  type: 'order',
  prompt: 'Sắp xếp đúng thứ tự dựng ring với virtual nodes.',
  lines: [
    'Mỗi physical node nhận V nhãn node#0 .. node#(V-1)',
    'Hash từng nhãn để có vị trí trên vòng',
    'Đặt cặp (vị trí hash, physical node) vào TreeMap',
    'Tra key: ceilingEntry, không có thì wrap về firstEntry'
  ],
  explain: 'Đúng ra phải sinh V nhãn cho mỗi physical node, hash từng nhãn, đưa cặp (vị trí, node) vào cấu trúc sắp xếp, rồi tra key bằng successor và wrap-around. Nếu làm bước 4 trước khi có ring sẽ không có gì để tra; nếu không wrap thì key lớn nhất mọi vnode không có owner.'
},
{
  id: 'step-design-008',
  lesson: 'lesson-design-003',
  heading: 'Ví dụ minh hoạ: Ring tối giản bằng TreeMap',
  type: 'blank',
  prompt: 'Điền modulus mà ví dụ SimpleRing dùng để giữ hash trong khoảng nhỏ.',
  code: 'class SimpleRing {\n    private final TreeMap<Long, String> ring = new TreeMap<>();\n\n    private long hash(String s) {\n        return Math.floorMod(s.hashCode(), ___);\n    }\n}',
  blanks: [
    ['1_000_000', '1000000']
  ],
  explain: 'Ví dụ dùng Math.floorMod(s.hashCode(), 1_000_000), tức modulus 1.000.000, để hash nằm trong [0, 999999] và TreeMap tra được. Modulus này chỉ là ví dụ minh hoạ, không phải hash production; code thật nên dùng hash 64/128 bit với encoding và seed ổn định. Đổi modulus không đổi thuật toán nhưng làm thay đổi vị trí ring.'
},
{
  id: 'step-design-009',
  lesson: 'lesson-design-003',
  heading: 'Cơ chế từng bước: lookup key trên hash ring',
  type: 'predict',
  prompt: 'Ring có 10 A#0, 35 B#0, 60 A#1, 85 C#0. Key có hash 90. Chủ sở hữu là ai?',
  options: [
    'A',
    'B',
    'C',
    'Không có owner'
  ],
  answer: 0,
  explain: 'Không có vnode nào có vị trí >= 90, nên ceilingEntry trả null và phải wrap về vnode nhỏ nhất 10 (A#0), owner là A. Nếu không wrap, key sẽ không có owner. Đáp án B/C sai vì không có vnode ở 90; đáp án cuối sai vì ring kín nhờ wrap-around.'
},
{
  id: 'step-design-010',
  lesson: 'lesson-design-004',
  heading: 'Window và ngưỡng: count-based vs time-based',
  type: 'blank',
  prompt: 'Điền số call tối thiểu trước khi tính tỷ lệ lỗi để mở mạch.',
  code: 'if (count >= ___ && failures >= threshold) {\n    state = State.OPEN;\n}',
  blanks: [
    ['20']
  ],
  explain: 'Cần minimum số call, ví dụ 20, trước khi tính tỷ lệ; nếu không, một lỗi duy nhất lúc khởi động trong cửa sổ rỗng có thể mở mạch. Với count-based window, count là số call trong cửa sổ; với time-based, count là số call trong T giây. Ngưỡng 20 là ví dụ, service phải chọn theo baseline và SLO.'
},
{
  id: 'step-design-011',
  lesson: 'lesson-design-004',
  heading: 'Ví dụ mã: breaker tối giản (lỗi liên tiếp)',
  type: 'predict',
  prompt: 'Breaker đếm lỗi liên tiếp, threshold = 3. Kết quả: success, failure, success, failure, failure. Mạch đã mở chưa?',
  options: [
    'Đã mở, vì có 3 lỗi trong tổng số call',
    'Đã mở, vì có 3 lỗi',
    'Chưa mở, vì không có 3 lỗi liên tiếp',
    'Đã mở, vì 2 lỗi liên tiếp đã đạt threshold'
  ],
  answer: 2,
  explain: 'Trong bản tối giản, success reset failures về 0. Sau success, failure, success, failure, failure thì chuỗi lỗi liên tiếp dài nhất là 2, nên failures = 2 < threshold = 3 và mạch vẫn CLOSED. Khác với sliding window đếm 3 lỗi trong cửa sổ thì có thể đã mở; đó là lý do production thường dùng window thay vì chỉ đếm liên tiếp.'
},
{
  id: 'step-design-012',
  lesson: 'lesson-design-004',
  heading: 'HALF_OPEN concurrency',
  type: 'tapline',
  prompt: 'Dòng nào trong phép thử probe cho nhiều thread cùng lậu một slot?',
  code: 'boolean tryProbe() {\n  if (probeUsed == false) {\n    probeUsed = true;\n    return true;\n  }\n  return false;\n}',
  bad: [3],
  explain: 'Dòng 3 kiểm tra rồi gán nhưng không nguyên tử: nhiều thread có thể cùng thấy probeUsed == false trước khi ai đó gán true, nên nhiều probe cùng đi. Cần atomic compare-and-set, semaphore giới hạn 1 probe, hoặc thư viện đã kiểm chứng; request khác nhận fallback. Probe bị tràn sẽ đập thêm vào dependency vừa hồi phục.'
},
{
  id: 'step-design-013',
  lesson: 'lesson-design-005',
  heading: 'Retry policy',
  type: 'order',
  prompt: 'Sắp xếp đúng thứ tự delay với base = 1 giây, cap = 8 giây, attempt từ 0.',
  lines: [
    'attempt 0: delay = min(8, 1 × 2^0) = 1 giây',
    'attempt 1: delay = min(8, 1 × 2^1) = 2 giây',
    'attempt 2: delay = min(8, 1 × 2^2) = 4 giây',
    'attempt 3: delay = min(8, 1 × 2^3) = 8 giây'
  ],
  explain: 'Exponential backoff là base × 2^attempt, rồi cap bởi 8 giây. Attempt 0..3 cho 1, 2, 4, 8 giây; từ attempt 4 trở đi vẫn 8 giây vì cap. Thêm jitter trong [0, delay] để tránh nhiều client retry đồng loạt; chỉ retry lỗi transient và giới hạn maxAttempts/deadline tổng.'
},
{
  id: 'step-design-014',
  lesson: 'lesson-design-005',
  heading: 'Pitfall',
  type: 'tapline',
  prompt: 'Dòng nào trong code lưu idempotency key sau khi gọi provider là sai?',
  code: 'void pay(String key, String payload) {\n  PaymentResp resp = provider.charge(payload);\n  store.save(key, resp);   // lưu key SAU khi gọi provider\n}',
  bad: [3],
  explain: 'Dòng 3 gọi provider trước khi lưu key. Nếu crash giữa charge và save, key không tồn tại khi client retry, nên server charge lần hai. Cách đúng: claim key bằng insert/unique constraint trước side effect không đảo ngược, rồi hoàn tất trạng thái và lưu response sau khi có kết quả; cần xử lý PROCESSING và lease/reconcile.'
},
{
  id: 'step-design-015',
  lesson: 'lesson-design-005',
  heading: 'Mô phỏng thời gian',
  type: 'blank',
  prompt: 'Điền công thức delay cơ bản trước khi thêm jitter.',
  code: 'long delay = ___;   // cap và base là hằng số của policy',
  blanks: [
    ['min(cap, base × 2^attempt)', 'min(cap, base * 2^attempt)', 'min(cap, base * Math.pow(2, attempt))']
  ],
  explain: 'Đúng là min(cap, base × 2^attempt): backoff tăng theo cấp số nhân nhưng bị chặn bởi cap. Sau đó full jitter chọn ngẫu nhiên trong [0, delay] để tránh thundering herd; bỏ jitter sẽ khiến nhiều client retry đúng các mốc 100 ms, 200 ms, 400 ms…'
},
{
  id: 'step-design-016',
  lesson: 'lesson-design-006',
  heading: 'Cơ chế từng bước: tra cứu owner',
  type: 'blank',
  prompt: 'Điền tên cho vnode đầu tiên có vị trí hash >= h theo chiều kim đồng hồ.',
  code: '// Tìm vnode đầu tiên có vị trí >= h theo chiều kim đồng hồ;\n// vnode đó gọi là ___ của key.\nVnode v = ring.ceilingEntry(h);',
  blanks: [
    ['successor', 'người kế tiếp', 'vnode kế tiếp']
  ],
  explain: 'Vnode đó là successor (người kế tiếp) của key: vị trí hash nhỏ nhất nhưng vẫn >= h. Nếu không có vnode nào >= h thì wrap-around về vnode nhỏ nhất. Dùng ceilingEntry cho successor; dùng floorEntry sẽ lấy vnode trước h và sai owner.'
},
{
  id: 'step-design-017',
  lesson: 'lesson-design-006',
  heading: 'Vấn đề của chia modulo {{hash(key) % N}}',
  type: 'order',
  prompt: 'Sắp xếp đúng chuỗi chuyện khi thêm 1 shard bằng chia modulo.',
  lines: [
    'Với N=4 shard, hash(key) % 4 gán mỗi key vào một trong bốn bucket',
    'Thêm shard thứ 5: mẫu số đổi từ 4 thành 5',
    'Gần như mọi key tính lại ra bucket khác',
    'Cache cũ miss và database phía sau chịu tải đột biến'
  ],
  explain: 'Modulo dùng N làm mẫu số, nên khi N thành N+1 gần như mọi key đổi bucket; đó là remap lớn so với consistent hashing chỉ đổi đoạn ring quanh node mới. Hệ quả là cache miss ồ ạt và tải đột biến xuống database. Cách giảm là consistent hashing/vnode, hoặc migration theo vùng và theo dõi movement.'
},
{
  id: 'step-design-018',
  lesson: 'lesson-design-006',
  heading: 'Lỗi hay gặp',
  type: 'tapline',
  prompt: 'Dòng nào dùng hash không ổn định theo nội dung key?',
  code: 'class Sharder {\n  int shard(Object key) {\n    return Math.abs(System.identityHashCode(key)) % 4;\n  }\n}',
  bad: [3],
  explain: 'Dòng 3 dùng System.identityHashCode, phụ thuộc danh tính/địa chỉ object, không phải nội dung. Cùng key ở object khác hoặc process khác có thể cho shard khác, nên routing không ổn định. Phải dùng hàm hash ổn định theo nội dung với encoding cố định (ví dụ Murmur3/xxHash/SHA-256 cắt xuống), và không dùng identityHashCode cho key nghiệp vụ.'
},
{
  id: 'step-design-019',
  lesson: 'lesson-design-002',
  heading: 'Pitfall và đo lường',
  type: 'predict',
  prompt: 'Cache hit rate 99% nhưng p99 vẫn tệ. Nguyên nhân nào hợp lý nhất?',
  options: [
    'Hit rate cao đảm bảo mọi request đều nhanh',
    'Một tập nhỏ request miss vào database chậm có thể chi phối p99',
    'LRU luôn nhanh hơn LFU nên p99 tốt',
    'TTL bằng 0 sẽ làm hit rate tăng'
  ],
  answer: 1,
  explain: 'Hit rate là trung bình ổn, p99 là phần đuôi. Nếu 1% request miss vào DB chậm (ví dụ 500 ms) trong khi hit mất khoảng 1 ms, p99 có thể nằm ở nhóm miss và rất tệ dù hit rate 99%. Cần theo dõi hit/miss, eviction, load latency, size và memory, đồng thời dùng request coalescing/refresh-ahead để giảm phễu. Đáp án 0 sai vì trung bình không bảo vệ đuôi; 2 sai vì so sánh policy không quyết định latency p99; 3 sai vì TTL 0 làm mọi dữ liệu hết hạn và tăng miss.'
},
{
  id: 'step-design-020',
  lesson: 'lesson-design-005',
  heading: 'Production checklist',
  type: 'predict',
  prompt: 'Hai request cùng (scope, key) đồng thời tới, server dùng unique constraint và claim key trước side effect. Điều gì đúng nhất?',
  options: [
    'Cả hai đều charge vì cùng key',
    'Request sau luôn trả 409 dù payload giống hệt',
    'Hai request đều xử lý nhưng chỉ một ghi DB',
    'Một request claim thành công và xử lý; request khác thấy PROCESSING/COMPLETED (hoặc conflict nếu payload khác) và không charge lại'
  ],
  answer: 3,
  explain: 'Unique constraint và claim trước side effect biến hai request đồng thời thành một thực thi: request sau đọc trạng thái, nếu COMPLETED thì trả lại response cũ, nếu PROCESSING thì trả 202/chờ có giới hạn, nếu payload khác thì 409. Đáp án 0 và 2 sai vì không được charge hai lần; 1 sai vì cùng key cùng payload không nên luôn 409. Đây là lý do unique constraint và canonical fingerprint quan trọng.'
}
,
{
  id: 'step-design-021',
  lesson: 'lesson-design-007',
  heading: 'Hash-based',
  type: 'predict',
  prompt: 'Shard key theo created_at theo ngày. Điều gì xảy ra?',
  options: [
    'Phân phối đều theo ngày',
    'Shard "hôm nay" ăn 100% ghi',
    'Query ranges nhanh hơn',
    'Không ảnh hưởng dung lượng'
  ],
  answer: 1,
  explain: 'Shard theo ngày phá tiêu chí không tạo điểm nóng theo thời gian: shard "hôm nay" ăn 100% thao tác ghi. Đáp án 0 sai vì không đều; 2 sai vì range query có thể tốt nhưng ghi dồn một shard; 3 sai vì dung lượng vẫn lệch.'
},
{
  id: 'step-design-022',
  lesson: 'lesson-design-007',
  heading: 'Hash-based',
  type: 'blank',
  prompt: 'Điền tên hàm tính shard an toàn với số âm.',
  code: 'int shard = ___(orderId.hashCode(), SHARDS);',
  blanks: [['Math.floorMod']],
  explain: 'Math.floorMod xử lý đúng số âm, tránh Integer.MIN_VALUE overflow của Math.abs. Đáp án chấp nhận Math.floorMod.'
},
{
  id: 'step-design-023',
  lesson: 'lesson-design-007',
  heading: 'Hot partition và cách đo',
  type: 'order',
  prompt: 'Sắp xếp thứ tự xử lý hot partition theo chi phí tăng dần.',
  lines: [
    'Tách tenant lớn sang shard dành riêng',
    'Muối key (salt) thành tenantId + n % 16',
    'Thêm read replica cho phía đọc',
    'Đổi shard key sang mức entity và giữ bảng tra'
  ],
  explain: 'Thứ tự chi phí tăng dần: dedicated shard trước, sau đó salt, read replica, rồi đổi shard key. Đây là thứ tự bài nêu.'
},
{
  id: 'step-design-024',
  lesson: 'lesson-design-008',
  heading: 'Thuật ngữ cơ bản',
  type: 'predict',
  prompt: 'Trong quorum, R + W > N đảm bảo điều gì?',
  options: [
    'Không có ghi nào mất',
    'Mọi đọc và ghi giao nhau ít nhất một node',
    'Latency luôn thấp',
    'Không cần repair'
  ],
  answer: 1,
  explain: 'R + W > N đảm bảo mọi đọc và ghi giao nhau ít nhất một node, nên đọc thấy ghi mới nhất. Đáp án 0 sai vì giao nhau không nghĩa không mất ghi; 2 sai vì latency phụ thuộc W; 3 sai vì vẫn cần repair.'
},
{
  id: 'step-design-025',
  lesson: 'lesson-design-008',
  heading: 'Trade-off khi chọn R, W',
  type: 'tapline',
  prompt: 'Tìm dòng sai trong cấu hình quorum.',
  code: 'N = 3\nR = 1\nW = 1\nR + W = 2',
  bad: [4],
  explain: 'Dòng 4 sai: R + W phải > N (2 > 3 sai). Cần tăng R hoặc W để tổng vượt N.'
},
{
  id: 'step-design-026',
  lesson: 'lesson-design-008',
  heading: 'Liên hệ phỏng vấn',
  type: 'blank',
  prompt: 'Điền khái niệm quorum cơ bản.',
  code: 'R + W > ___',
  blanks: [['N']],
  explain: 'Quorum cơ bản: R + W > N. Đáp án chấp nhận N.'
},
{
  id: 'step-design-027',
  lesson: 'lesson-design-009',
  heading: 'Vấn đề: chuỗi if-else tính phí theo kênh',
  type: 'predict',
  prompt: 'Chuỗi if-else tính phí theo kênh có nhược điểm chính là gì?',
  options: [
    'Chậm do if-else',
    'Vi phạm Open/Closed, khó mở rộng',
    'Không dùng được Spring',
    'Không có test'
  ],
  answer: 1,
  explain: 'Chuỗi if-else vi phạm Open/Closed: thêm kênh phải sửa code cũ. Đáp án 0 sai vì hiệu năng không phải vấn đề chính; 2 sai vì Spring vẫn dùng được; 3 sai vì vẫn test được nhưng khó.'
},
{
  id: 'step-design-028',
  lesson: 'lesson-design-009',
  heading: 'Factory Pattern: tra cứu O(1) thay vì duyệt danh sách',
  type: 'blank',
  prompt: 'Điền cấu trúc tra cứu O(1) trong Factory.',
  code: 'Map<String, ___> strategies',
  blanks: [['FeeStrategy','Strategy']],
  explain: 'Factory dùng Map<String, Strategy> để tra cứu O(1). Đáp án chấp nhận FeeStrategy hoặc Strategy.'
},
{
  id: 'step-design-029',
  lesson: 'lesson-design-009',
  heading: 'Spring inject {{Map<String, Strategy>}} trực tiếp',
  type: 'order',
  prompt: 'Sắp xếp các bước Spring inject Map strategies.',
  lines: [
    'Định nghĩa interface Strategy',
    'Implement các strategy',
    'Spring inject Map<String, Strategy>',
    'Gọi strategy theo key'
  ],
  explain: 'Thứ tự: interface → implement → inject Map → gọi theo key. Đây là luồng bài mô tả.'
},
{
  id: 'step-design-030',
  lesson: 'lesson-design-010',
  heading: 'Vấn đề: Dual-write problem (vấn đề ghi đôi)',
  type: 'predict',
  prompt: 'Dual-write problem xảy ra khi nào?',
  options: [
    'Ghi hai DB cùng lúc',
    'Đọc từ cache',
    'Ghi DB và publish event không cùng transaction',
    'Dùng transaction'
  ],
  answer: 2,
  explain: 'Dual-write problem xảy ra khi ghi DB và publish event không cùng transaction, có thể mất event. Đáp án 1 sai vì không phải hai DB; 2 sai vì đọc cache không liên quan; 3 sai vì transaction giúp tránh.'
},
{
  id: 'step-design-031',
  lesson: 'lesson-design-010',
  heading: 'Outbox Pattern: cơ chế từng bước',
  type: 'order',
  prompt: 'Sắp xếp cơ chế Outbox.',
  lines: [
    'Ghi business data và outbox row cùng transaction',
    'Relay đọc outbox',
    'Publish event',
    'Đánh dấu published'
  ],
  explain: 'Outbox: ghi cùng transaction → relay đọc → publish → đánh dấu published. Đây là thứ tự bài nêu.'
},
{
  id: 'step-design-032',
  lesson: 'lesson-design-010',
  heading: 'Xử lý trùng lặp và exactly-once semantics',
  type: 'blank',
  prompt: 'Điền khái niệm xử lý trùng lặp.',
  code: 'Idempotency key / ___',
  blanks: [['dedup','dedupe']],
  explain: 'Xử lý trùng lặp dùng idempotency key hoặc dedup. Đáp án chấp nhận dedup/dedupe.'
},
{
  id: 'step-design-033',
  lesson: 'lesson-design-011',
  heading: 'Vấn đề: định giá phức tạp không chỉ là một công thức',
  type: 'predict',
  prompt: 'Pricing phức tạp không chỉ một công thức vì sao?',
  options: [
    'Cần nhiều bước và rule',
    'Chỉ cần if-else',
    'Không cần test',
    'Luôn dùng fixed price'
  ],
  answer: 0,
  explain: 'Pricing phức tạp cần nhiều bước và rule, nên dùng pipeline. Đáp án 1 sai vì if-else khó mở rộng; 2 sai vì cần test; 3 sai vì fixed price không đủ.'
},
{
  id: 'step-design-034',
  lesson: 'lesson-design-011',
  heading: 'Giải pháp: Composite Pricing Pipeline',
  type: 'order',
  prompt: 'Sắp xếp các bước pricing pipeline.',
  lines: [
    'Áp dụng base price',
    'Áp dụng discount',
    'Áp dụng tax',
    'Trả về final price'
  ],
  explain: 'Pipeline thường: base price → discount → tax → final price. Đây là thứ tự hợp lý theo bài.'
},
{
  id: 'step-design-035',
  lesson: 'lesson-design-011',
  heading: 'Decorator cho cross-cutting concerns (logging, metrics, cache)',
  type: 'tapline',
  prompt: 'Tìm dòng sai trong pipeline decorator.',
  code: 'step1: logging\nstep2: metrics\nstep3: cache\nstep4: pricing',
  bad: [3],
  explain: 'Dòng 3 sai: cache nên trước pricing hoặc theo thứ tự cross-cutting; bài nêu decorator cho logging, metrics, cache. Sửa: đặt cache đúng vị trí.'
},
{
  id: 'step-design-036',
  lesson: 'lesson-design-012',
  heading: '1. Ordering Guarantee khi Relay Scale Ngang',
  type: 'predict',
  prompt: 'Khi relay scale ngang, ordering guarantee gặp vấn đề gì?',
  options: [
    'Event có thể out-of-order',
    'Event mất',
    'Event trùng',
    'Event chậm'
  ],
  answer: 0,
  explain: 'Khi relay scale ngang, event có thể out-of-order nếu không sticky partition. Đáp án 1 sai vì không nhất thiết mất; 2 sai vì không nhất thiết trùng; 3 sai vì chậm không phải vấn đề chính.'
},
{
  id: 'step-design-037',
  lesson: 'lesson-design-012',
  heading: '2. Outbox Cleanup & Archival',
  type: 'blank',
  prompt: 'Điền khái niệm cleanup outbox.',
  code: 'Cleanup ___ old rows',
  blanks: [['delete','archive']],
  explain: 'Cleanup outbox xóa hoặc archive các row cũ. Đáp án chấp nhận delete hoặc archive.'
},
{
  id: 'step-design-038',
  lesson: 'lesson-design-012',
  heading: '3. So sánh chi tiết: Polling Relay vs CDC Debezium',
  type: 'order',
  prompt: 'Sắp xếp migration từ Polling sang Debezium.',
  lines: [
    'Polling relay hiện tại',
    'Debezium CDC đọc WAL',
    'Chuyển traffic',
    'Tắt polling'
  ],
  explain: 'Migration: polling → Debezium CDC → chuyển traffic → tắt polling. Đây là thứ tự hợp lý theo bài.'
}
);
