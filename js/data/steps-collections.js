// Màn chơi thật (AGENTS.md mục 19): steps cho track collections. Chỉ THÊM object vào push(...); id step-collections-NNN tăng dần.
(window.LESSON_STEPS = window.LESSON_STEPS || []).push(
{
  id: 'step-collections-001',
  lesson: 'lesson-collections-001',
  heading: 'HashMap là một mảng các bucket',
  type: 'predict',
  prompt: 'Đoán output.',
  code: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    Map<String, Integer> m = new HashMap<>();\n    m.put("tea", 1);\n    m.put("tea", 2);\n    m.put("coffee", 3);\n    System.out.println(m.size() + " " + m.get("tea"));\n  }\n}',
  options: ['2 2', '3 2', '2 1', '3 1'],
  answer: 0,
  explain: '**Vì sao:** {{put}} với key đã có thì ghi đè value chứ không tạo entry mới, nên size vẫn là 2 và {{get("tea")}} trả về value mới là 2. Phương án "3 2" sai vì size đếm key, không đếm số lần {{put}}; "2 1" và "3 1" sai vì lần {{put}} thứ hai không tạo entry mới.'
},
{
  id: 'step-collections-002',
  lesson: 'lesson-collections-001',
  heading: 'HashMap là một mảng các bucket',
  type: 'order',
  prompt: 'Sắp xếp lại các bước của một lệnh {{put}} khi bucket đã có node.',
  lines: [
    'Tính {{key.hashCode()}} rồi trộn bit cao xuống: {{h ^ (h >>> 16)}}',
    'Tính chỉ số bucket: {{(capacity - 1) & hash}}',
    'Nếu bucket trống: tạo node mới và ghi vào mảng table',
    'Nếu bucket có node: duyệt từ đầu, so {{hash}} trước rồi so {{equals}}',
    'Cùng key thì ghi đè value; chưa có thì thêm node mới vào cuối bucket',
    'Nếu {{size}} vượt threshold thì gấp đôi bảng và dời lại mọi node'
  ],
  explain: 'Thứ tự đúng: hash và trộn bit → chỉ số bucket bằng mask → kiểm tra bucket trống hay có node → duyệt và so {{equals}} → ghi đè hoặc thêm node → kiểm tra threshold và resize. Dòng "bucket trống" chỉ xảy ra khi chưa có node; nếu đã có node thì nhánh duyệt là nhánh chính. Resize là bước cuối vì nó phụ thuộc {{size}} sau khi đã thêm hoặc ghi đè.'
},
{
  id: 'step-collections-003',
  lesson: 'lesson-collections-001',
  heading: 'HashMap là một mảng các bucket',
  type: 'blank',
  prompt: 'Điền biểu thức tính chỉ số bucket.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    int capacity = 16;\n    int hash = 42;\n    int index = ___;\n    System.out.println(index);\n  }\n}',
  blanks: [['(capacity - 1) & hash', '15 & hash', '(16 - 1) & hash']],
  explain: '**Vì sao:** với capacity là lũy thừa của 2, chỉ số bucket là {{hash & (capacity - 1)}}. Với 16 và hash 42: {{15 & 42 = 10}}, nên chương trình in 10. Viết {{hash % 16}} cũng cho cùng kết quả ở đây, nhưng chỉ đúng khi capacity là lũy thừa của 2 và hash không âm; AND với mask nhanh hơn và luôn nhất quán với cách HashMap chọn bucket.'
},
{
  id: 'step-collections-004',
  lesson: 'lesson-collections-002',
  heading: 'ArrayList chỉ là một mảng Object[] cộng một biến size',
  type: 'tapline',
  prompt: 'Tìm dòng gây lỗi logic trong cách grow mảng.',
  code: 'public class Main {\n  static Object[] grow(Object[] a, int size) {\n    Object[] b = new Object[size * 2];\n    System.arraycopy(a, 0, b, 0, size);\n    return a;\n  }\n}',
  bad: [5],
  explain: '**Dòng 5 là dòng sai:** nó trả về mảng cũ {{a}} dù dữ liệu đã được copy sang {{b}}. Trong {{ArrayList.grow}}, hàm phải trả mảng mới và bên ngoài gán lại {{elementData}}; gán {{a = b}} bên trong hàm chỉ đổi tham số cục bộ, nên caller vẫn giữ mảng cũ và phần tử mới bị mất. Nếu sửa thành {{return b;}} thì mảng mới được trả về và caller dùng đúng.'
},
{
  id: 'step-collections-005',
  lesson: 'lesson-collections-002',
  heading: 'ArrayList chỉ là một mảng Object[] cộng một biến size',
  type: 'order',
  prompt: 'Sắp xếp lại các bước khi {{add}} vào cuối mà mảng đã đầy.',
  lines: [
    'Kiểm tra {{size == elementData.length}}: mảng đã đầy?',
    'Nếu đầy: tính capacity mới khoảng 1.5 lần bằng {{old + Math.max(minGrowth, old >> 1)}}',
    'Cấp mảng mới bằng {{Arrays.copyOf}} rồi copy {{size}} phần tử cũ sang',
    'Gán {{elementData = mảng mới}} để dùng mảng mới',
    'Gán {{elementData[size] = phần tử mới}}',
    'Tăng {{size}} lên 1'
  ],
  explain: 'Thứ tự đúng: kiểm tra đầy → tính capacity mới → cấp mảng mới và copy → gán {{elementData}} → ghi phần tử mới → tăng {{size}}. Nếu không đầy thì bỏ qua bốn bước đầu và chỉ làm hai bước cuối. Ghi phần tử trước khi tăng {{size}} là bắt buộc, vì {{size}} chính là chỉ số ô sẽ ghi.'
},
{
  id: 'step-collections-006',
  lesson: 'lesson-collections-002',
  heading: 'Lỗi production hay gặp',
  type: 'predict',
  prompt: 'Đoán output.',
  code: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    List<Integer> big = new ArrayList<>();\n    for (int i = 0; i < 1_000_000; i++) big.add(i);\n    List<Integer> head = big.subList(0, 10);\n    big = null;\n    System.out.println(head.size());\n  }\n}',
  options: ['10 và mảng gốc được giải phóng', '10, nhưng head vẫn giữ mảng gốc nên bộ nhớ không được trả lại', 'Ném ConcurrentModificationException', '0'],
  answer: 1,
  explain: '**Vì sao:** {{subList}} trả về view, không copy phần tử; view còn giữ tham chiếu tới list gốc nên mảng 1 triệu ô vẫn sống dù biến {{big}} đã được gán {{null}}. Chương trình in 10, nhưng bộ nhớ không được trả lại — đây là kiểu memory leak khó thấy trong heap dump. Phương án 1 sai vì {{null}} cho biến không hủy object được khi còn view trỏ tới; CME không xảy ra vì không có iterator nào đang lặp; 0 sai vì view vẫn trả đúng 10 phần tử.'
},
{
  id: 'step-collections-007',
  lesson: 'lesson-collections-003',
  heading: 'Vấn đề: HashMap mất dữ liệu khi nhiều thread cùng ghi',
  type: 'order',
  prompt: 'Sắp xếp lại trật tự xảy ra trong một đợt tranh chấp khi hai thread cùng ghi một bucket trống.',
  lines: [
    'Thread A tính chỉ số bucket và thấy bucket đang trống',
    'Thread B làm cùng việc và ghi node của mình vào bucket',
    'Thread A ghi node của mình lên ô bucket, đè node của B',
    'Entry của B biến mất; size có thể không phản ánh đúng số entry'
  ],
  explain: 'Trật tự đúng: hai thread cùng tính bucket, cả hai thấy ô trống, một người ghi thành công người kia ghi đè. Đây là lý do {{HashMap}} không an toàn khi nhiều thread ghi: không có khoá và không có {{CAS}} để phòng trường hợp cùng đọc "trống". {{ConcurrentHashMap}} Java 8 dùng {{CAS}} cho bin trống để chỉ một thread ghi, các thread khác thử lại.'
},
{
  id: 'step-collections-008',
  lesson: 'lesson-collections-003',
  heading: 'size() chỉ là ước lượng',
  type: 'blank',
  prompt: 'Điền tên method in ra số entry hiện có.',
  code: 'import java.util.*;\nimport java.util.concurrent.ConcurrentHashMap;\npublic class Main {\n  public static void main(String[] args) {\n    ConcurrentHashMap<String, Integer> m = new ConcurrentHashMap<>();\n    m.put("a", 1);\n    int n = m.___();\n    System.out.println(n);\n  }\n}',
  blanks: [['size', 'size()']],
  explain: '**Vì sao:** {{size()}} cộng {{baseCount}} với các {{CounterCell}} và trả 1 trong ví dụ này. Nhưng trong lúc thread khác đang ghi, kết quả có thể đã cũ ngay khi trả về, nên đừng dùng {{size()}} để ra quyết định nghiệp vụ; nếu cần số lớn hơn {{Integer.MAX_VALUE}} dùng {{mappingCount()}}. Iterator của {{ConcurrentHashMap}} là weakly consistent: không ném CME, có thể thấy hoặc không thấy ghi đồng thời.'
},
{
  id: 'step-collections-009',
  lesson: 'lesson-collections-003',
  heading: 'Lỗi production hay gặp',
  type: 'tapline',
  prompt: 'Tìm dòng gây lỗi khi nhiều thread cùng gọi {{add}}.',
  code: 'import java.util.*;\nimport java.util.concurrent.*;\npublic class Main {\n  static final ConcurrentHashMap<String, List<Integer>> BY_USER = new ConcurrentHashMap<>();\n  static void add(String user, int value) {\n    BY_USER.computeIfAbsent(user, k -> new ArrayList<>()).add(value);\n  }\n  public static void main(String[] args) {\n    add("a", 1);\n    System.out.println(BY_USER.get("a"));\n  }\n}',
  bad: [6],
  explain: '**Dòng 6 là dòng sai:** {{computeIfAbsent}} chỉ đảm bảo key có một value, không đảm bảo value đó an toàn khi nhiều thread gọi {{add}}. {{ArrayList}} không đồng bộ, nên hai thread cùng {{add}} có thể làm hỏng nội bộ mảng (lỗi {{ArrayIndexOutOfBoundsException}} hoặc dữ liệu sai). Cách đúng: dùng value đồng bộ như {{ConcurrentHashMap.newKeySet()}} cho set, hoặc tự khóa/nhánh an toàn; tuyệt đối không nhét thao tác chặn (HTTP, DB) vào hàm của {{compute}}.'
},
{
  id: 'step-collections-010',
  lesson: 'lesson-collections-004',
  heading: 'TreeMap là cây nhị phân tìm kiếm tự cân bằng',
  type: 'predict',
  prompt: 'Đoán output.',
  code: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    TreeMap<Integer, String> m = new TreeMap<>();\n    m.put(50, "e");\n    m.put(20, "b");\n    m.put(70, "g");\n    m.put(10, "a");\n    m.put(30, "c");\n    System.out.println(m.firstKey() + " " + m.lastKey() + " " + m.get(30));\n  }\n}',
  options: ['10 70 c', '10 50 c', '50 70 c', '10 70 e'],
  answer: 0,
  explain: '**Vì sao:** {{TreeMap}} sắp key theo thứ tự tự nhiên, nên key nhỏ nhất là 10, lớn nhất là 70 và key 30 maps tới "c". Phương án "10 50 c" sai vì 50 không phải key lớn nhất; "50 70 c" sai vì 50 không phải nhỏ nhất; "10 70 e" sai vì 30 không phải 70. Chiều thứ tự này đến từ cây nhị phân tìm kiếm, không đến từ thứ tự chèn.'
},
{
  id: 'step-collections-011',
  lesson: 'lesson-collections-004',
  heading: 'TreeMap là cây nhị phân tìm kiếm tự cân bằng',
  type: 'order',
  prompt: 'Sắp xếp lại các bước của một lần tìm key trong cây tìm kiếm.',
  lines: [
    'Bắt đầu tại node gốc',
    'So key cần tìm với key của node hiện tại',
    'Nếu khớp thì trả về entry; nếu nhỏ hơn thì sang trái, lớn hơn thì sang phải',
    'Hết node mà không khớp thì trả null',
    'Vì cây đỏ-đen luôn cân bằng, chiều cao chỉ khoảng 2·log2(n), nên mỗi bước loại một nhánh và tổng là O(log n)'
  ],
  explain: 'Thứ tự đúng: bắt đầu ở gốc → so sánh → rẽ trái/phải hoặc khớp → hết node thì null. Vì cây đỏ-đen tự cân bằng, chiều cao không phình theo thứ tự chèn, nên dù dữ liệu đã sắp xếp vẫn chỉ O(log n) bước; cây BST ngây thơ với dữ liệu sắp xếp sẽ thành danh sách và O(n).'
},
{
  id: 'step-collections-012',
  lesson: 'lesson-collections-004',
  heading: 'Lỗi production hay gặp',
  type: 'tapline',
  prompt: 'Tìm dòng put với key null.',
  code: 'import java.util.*;\npublic class Main {\n  static final TreeMap<String, Integer> INDEX = new TreeMap<>();\n  static void put(String k, int v) { INDEX.put(k, v); }\n  public static void main(String[] args) {\n    put("VCB", 1);\n    put(null, 2);\n    System.out.println(INDEX.size());\n  }\n}',
  bad: [7],
  explain: '**Dòng 7 là dòng sai:** với thứ tự tự nhiên, TreeMap so key bằng {{compareTo}} mà null không so sánh được, nên {{put(null, 2)}} ném {{NullPointerException}} và chương trình dừng, dù "VCB" đã nằm trong map. Nếu cần chấp nhận null thì dùng {{new TreeMap<>(Comparator.nullsFirst(Comparator.naturalOrder()))}}; nếu không, chặn null ở tầng nhập và trả lỗi rõ ràng. Đây là lỗi hay gặp khi dữ liệu từ client có null mà code không kiểm tra.'
},
{
  id: 'step-collections-013',
  lesson: 'lesson-collections-005',
  heading: 'Những điều PriorityQueue KHÔNG làm',
  type: 'order',
  prompt: 'Sắp xếp lại các thao tác theo độ phức tạp tăng dần (nhanh đến chậm).',
  lines: [
    '{{peek()}}: đọc {{queue[0]}} — O(1)',
    '{{offer(e)}}: thêm vào cuối mảng rồi sift-up so với cha — O(log n)',
    '{{poll()}}: lấy gốc, đưa phần tử cuối lên gốc rồi sift-down — O(log n)',
    '{{remove(o)}} / {{contains(o)}}: duyệt tuyến tính để tìm — O(n)'
  ],
  explain: 'Thứ tự đúng theo độ phức tạp: {{peek}} O(1), {{offer}}/{{poll}} O(log n), {{remove}}/{{contains}} O(n). {{offer}} thêm cuối rồi sift-up so với cha; {{poll}} lấy gốc, đẩy phần tử cuối lên gốc và sift-down; {{remove}}/{{contains}} phải duyệt cả mảng vì heap không giữ chỉ số theo giá trị. Đây cũng là lý do không có truy cập theo chỉ số.'
},
{
  id: 'step-collections-014',
  lesson: 'lesson-collections-005',
  heading: 'Những điều PriorityQueue KHÔNG làm',
  type: 'predict',
  prompt: 'Đoán output.',
  code: 'import java.util.*;\nclass Job {\n  String name;\n  int priority;\n  Job(String name, int priority) { this.name = name; this.priority = priority; }\n}\npublic class Main {\n  public static void main(String[] args) {\n    PriorityQueue<Job> pq = new PriorityQueue<>(Comparator.comparingInt(j -> j.priority));\n    Job b = new Job("b", 5);\n    pq.offer(new Job("a", 1));\n    pq.offer(b);\n    b.priority = 0;\n    System.out.println(pq.peek().name + " " + pq.size());\n  }\n}',
  options: ['b 2', 'a 1', 'a 2', 'b 1'],
  answer: 2,
  explain: '**Vì sao:** {{PriorityQueue}} không tự sắp lại khi một phần tử trong heap bị sửa. Gốc lúc đầu là "a" (ưu tiên 1), "b" nằm dưới; đổi {{b.priority}} thành 0 không gọi sift-up/sift-down, nên {{peek}} vẫn trả "a" và size vẫn 2. Phương án "b 2" sai như thể heap đã tự sửa; "a 1" và "b 1" sai vì size không đổi. Muốn đúng phải {{remove(b)}} rồi {{offer(b)}} lại.'
},
{
  id: 'step-collections-015',
  lesson: 'lesson-collections-005',
  heading: 'Cửa sổ trượt với deque đơn điệu',
  type: 'tapline',
  prompt: 'Tìm dòng khiến cửa sổ trượt trả kết quả sai.',
  code: 'import java.util.*;\npublic class Main {\n  static int[] maxSlidingWindow(int[] a, int k) {\n    Deque<Integer> dq = new ArrayDeque<>();\n    int[] out = new int[a.length - k + 1];\n    for (int i = 0; i < a.length; i++) {\n      while (!dq.isEmpty() && dq.peekFirst() < i - k) dq.pollFirst();\n      while (!dq.isEmpty() && a[dq.peekLast()] <= a[i]) dq.pollLast();\n      dq.offerLast(i);\n      if (i >= k - 1) out[i - k + 1] = a[dq.peekFirst()];\n    }\n    return out;\n  }\n  public static void main(String[] args) {\n    System.out.println(Arrays.toString(maxSlidingWindow(new int[] {9, 1, 2}, 2)));\n  }\n}',
  bad: [6],
  explain: '**Dòng 6 là dòng sai:** điều kiện bỏ chỉ số ra khỏi cửa sổ phải là {{dq.peekFirst() <= i - k}}, vì chỉ số đúng bằng {{i - k}} đã nằm ngoài cửa sổ mới. Với a = {9, 1, 2} và k = 2, dòng 6 in ra [9, 9]; sửa thành {{<=}} sẽ in [9, 2] vì ở i = 2 chỉ số 0 đã ngoài cửa sổ nhưng còn nằm ở đầu deque và chiếm vị trí max. Sửa rồi chạy lại ví dụ để thấy kết quả đúng.'
},
{
  id: 'step-collections-016',
  lesson: 'lesson-collections-006',
  heading: 'Bốn cách xoá phần tử khi đang lặp',
  type: 'predict',
  prompt: 'Đoán output.',
  code: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    List<Integer> l = new ArrayList<>(List.of(2, 4, 6, 8));\n    for (int i = 0; i < l.size(); i++) {\n      if (l.get(i) % 2 == 0) l.remove(i);\n    }\n    System.out.println(l);\n  }\n}',
  options: ['[2, 4, 6, 8]: không xoá gì', 'Ném ConcurrentModificationException', '[4, 6, 8]', '[4, 8]: 4 bị bỏ qua vì chỉ số dịch'],
  answer: 3,
  explain: '**Vì sao:** vòng lặp bằng chỉ số thuận xuôi bỏ qua phần tử sau khi xoá. Bắt đầu [2,4,6,8]: xoá chỉ số 0 (giá trị 2) → [4,6,8]; i=1 đọc 6 và xoá chỉ số 1 → [4,8]; i=2 nhưng size là 2 nên dừng. Kết quả [4, 8], và 4 vẫn còn dù nó cũng chẵn vì đã bị nhảy qua. Không có CME vì không dùng iterator, nhưng kết quả sai. Cách đúng: {{removeIf}} hoặc đi lùi bằng chỉ số.'
},
{
  id: 'step-collections-017',
  lesson: 'lesson-collections-006',
  heading: 'ListIterator: iterator hai chiều của List',
  type: 'tapline',
  prompt: 'Tìm dòng vi phạm hợp đồng của {{ListIterator}}.',
  code: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    List<String> list = new ArrayList<>(List.of("a", "b", "c"));\n    ListIterator<String> it = list.listIterator();\n    it.next();\n    it.remove();\n    it.remove();\n  }\n}',
  bad: [8],
  explain: '**Dòng 8 là dòng sai:** {{remove()}} chỉ được gọi tối đa một lần sau mỗi {{next()}} thành công. Sau dòng 7 đã xoá phần tử vừa trả về, dòng 8 gọi {{remove}} lần nữa và ném {{IllegalStateException}}. Muốn xoá thêm phải gọi {{next()}} (hoặc {{previous()}}) trước, hoặc dùng {{removeIf}}/vòng lặp riêng.'
},
{
  id: 'step-collections-018',
  lesson: 'lesson-collections-006',
  heading: 'View: sửa qua view là sửa collection nền',
  type: 'blank',
  prompt: 'Điền tên class để tạo bản sao từ view, không còn là view.',
  code: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    List<String> ids = new ArrayList<>(List.of("a", "b", "c", "d"));\n    List<String> tail = ids.subList(1, 3);\n    List<String> copy = new ___(tail);\n    ids.add("e");\n    System.out.println(copy);\n  }\n}',
  blanks: [['ArrayList', 'java.util.ArrayList']],
  explain: '**Vì sao:** {{subList}} là view, nên sau khi {{ids.add("e")}} view có thể bị vô hiệu (CME) hoặc thấy thay đổi. {{new ArrayList(tail)}} copy dữ liệu vào một list mới, nên {{copy}} in [b, c] và không bị ảnh hưởng bởi lần {{add}} sau đó. Trong code thật nên dùng {{List.copyOf(tail)}} nếu cần bất biến, hoặc {{new ArrayList<>(tail)}} nếu cần sửa được bản sao.'
},
{
  id: 'step-collections-019',
  lesson: 'lesson-collections-006',
  heading: 'Tự viết Iterable và Iterator',
  type: 'order',
  prompt: 'Sắp xếp lại các phần của một iterator tự viết đúng hợp đồng.',
  lines: [
    'Trả về một Iterator mới từ {{iterator()}} mỗi lần lặp',
    'Iterator nhớ phần tử kế tiếp (prefetch) và {{hasNext()}} chỉ đọc, không đổi trạng thái',
    '{{next()}} trả phần tử đã prefetch rồi tiến bộ, hoặc ném {{NoSuchElementException}} khi hết',
    'Mỗi lệnh {{iterator()}} cho iterator độc lập, nên lặp nhiều lần được'
  ],
  explain: 'Thứ tự đúng: {{iterator()}} phải tạo iterator mới (đó là lý do {{Iterable}} tách khỏi {{Iterator}}); iterator thật nên prefetch để {{hasNext()}} idempotent; {{next()}} trả phần tử đã nhớ và ném {{NoSuchElementException}} khi hết; mỗi lần gọi {{iterator()}} cho một lượt duyệt độc lập. Iterator viết ẩu kiểu đọc thử trong {{hasNext}} sẽ mất dữ liệu khi gọi hai lần.'
},
{
  id: 'step-collections-020',
  lesson: 'lesson-collections-007',
  heading: 'Hai đường để nói "sắp xếp theo gì"',
  type: 'order',
  prompt: 'Sắp xếp lại các tình huống chọn {{Comparable}} hay {{Comparator}}.',
  lines: [
    'Class chỉ có một thứ tự mặc định cho toàn hệ thống: implement {{Comparable}} và viết {{compareTo}}',
    'Thứ tự phụ thuộc màn hình, báo cáo hoặc người dùng: dùng {{Comparator}}, không sửa class',
    'Cần sort entity của thư viện không sửa được mã nguồn: dùng {{Comparator}}',
    'Cần nhiều tiêu chí: nối {{thenComparing}}; đảo từng tiêu chí bằng {{reversed()}} đúng chỗ'
  ],
  explain: 'Thứ tự đúng: {{Comparable}} khi thứ tự là mặc định và cố hữu của class; {{Comparator}} khi thứ tự thay đổi theo ngữ cảnh hoặc không sửa được class; Comparator dùng cho entity thư viện; nhiều tiêu chí thì nối {{thenComparing}} và đảo bằng {{reversed()}} ở đúng tiêu chí cần đảo ({{comparing(a).reversed().thenComparing(b)}}, không phải nối rồi {{reversed}} cả hai).'
},
{
  id: 'step-collections-021',
  lesson: 'lesson-collections-007',
  heading: 'Số, null, chuỗi và tiếng Việt',
  type: 'predict',
  prompt: 'Đoán output.',
  code: 'import java.util.*;\npublic class Main {\n  static final Comparator<String> NATURAL = Comparator.naturalOrder();\n  static final Comparator<String> NULLS_LAST = Comparator.nullsLast(Comparator.naturalOrder());\n  public static void main(String[] args) {\n    System.out.println(NULLS_LAST.compare(null, "a"));\n  }\n}',
  options: ['-1', '1', '0', 'Ném NullPointerException'],
  answer: 1,
  explain: '**Vì sao:** {{nullsLast}} coi null là lớn nhất, nên {{compare(null, "a")}} trả 1. Nếu dùng {{naturalOrder}} trực tiếp, so null với "a" sẽ ném {{NullPointerException}}. Phương án "-1" sai vì đó là thứ tự nullsFirst; "0" sai vì null và "a" không bằng nhau; "Ném NullPointerException" sai vì bọc {{nullsLast}} đã xử lý null.'
},
{
  id: 'step-collections-022',
  lesson: 'lesson-collections-007',
  heading: 'Sort rồi phân trang: cùng một lỗi, hai tầng',
  type: 'tapline',
  prompt: 'Tìm dòng thiếu khóa duy nhất cho phân trang.',
  code: 'import java.util.*;\npublic class Main {\n  record Txn(String id, long amount) {}\n  static List<Txn> page(List<Txn> all, int size, int page) {\n    List<Txn> sorted = new ArrayList<>(all);\n    sorted.sort(Comparator.comparingLong(Txn::amount).reversed());\n    int from = page * size;\n    return sorted.subList(from, Math.min(from + size, sorted.size()));\n  }\n  public static void main(String[] args) {\n    System.out.println(page(List.of(new Txn("a", 100), new Txn("b", 100), new Txn("c", 50)), 2, 1));\n  }\n}',
  bad: [6],
  explain: '**Dòng 6 là dòng thiếu:** chỉ sắp theo {{amount}} nên thứ tự của các bản ghi bằng {{amount}} không được bảo đảm nếu nguồn dữ liệu không có khóa duy nhất (ví dụ query DB không có {{ORDER BY}}), khiến hai lần phân trang có thể lệch nhau. Phải thêm khóa duy nhất cuối, ví dụ {{Comparator.comparingLong(Txn::amount).reversed().thenComparing(Txn::id)}}, để mỗi trang trả đúng tập và không lặp/thiếu dòng. Trong DB, tương tự là thêm {{id}} vào {{ORDER BY}}.'
},
{
  id: 'step-collections-023',
  lesson: 'lesson-collections-008',
  heading: 'Một lệnh put đi qua những bước nào?',
  type: 'order',
  prompt: 'Sắp xếp lại các bước của một lệnh {{put}} trong OpenJDK 17.',
  lines: [
    'Tính {{key.hashCode()}} rồi trộn bit cao xuống: {{h ^ (h >>> 16)}}',
    'Tính chỉ số bucket: {{(capacity - 1) & hash}}',
    'Nếu bucket trống: tạo node mới và ghi vào bảng',
    'Nếu bucket có node: duyệt, so {{hash}} trước rồi {{equals}}',
    'Cùng key thì ghi đè value; chưa có thì thêm node vào cuối bucket',
    'Nếu {{size}} vượt {{capacity * loadFactor}} thì resize gấp đôi và dời node'
  ],
  explain: 'Thứ tự đúng: hash và trộn bit → mask ra chỉ số bucket → kiểm tra bucket trống hoặc có node → duyệt và so {{equals}} → ghi đè hoặc thêm node → kiểm tra ngưỡng resize. Hash chỉ chọn bucket và thu hẹp ứng viên; {{equals}} mới quyết định ghi đè hay thêm node. Resize sau khi đã thay đổi cấu trúc, và JDK 8+ không tính lại {{hashCode}} khi dời node.'
},
{
  id: 'step-collections-024',
  lesson: 'lesson-collections-008',
  heading: 'Một lệnh put đi qua những bước nào?',
  type: 'blank',
  prompt: 'Điền phép trộn bit trong {{HashMap}} (chèn bit cao vào bit thấp).',
  code: 'public class Main {\n  public static void main(String[] args) {\n    int h = "VCB".hashCode();\n    int spread = h ^ (h ___ 16);\n    int index = (16 - 1) & spread;\n    System.out.println(index);\n  }\n}',
  blanks: [['>>>', '>>>>']],
  explain: '**Vì sao:** Java dùng {{h ^ (h >>> 16)}} để đưa 16 bit cao xuống ba mươi hai bit thấp trước khi mask. Với h của "VCB", spread là 84788 và {{15 & 84788 = 4}}, nên chương trình in 4. Nếu chỉ dùng {{h & 15}} mà không trộn, các key chỉ khác nhau ở bit cao có thể dồn vào cùng bucket và giảm hiệu năng.'
},
{
  id: 'step-collections-025',
  lesson: 'lesson-collections-008',
  heading: 'Ví dụ đời thực',
  type: 'predict',
  prompt: 'Đoán output.',
  code: 'import java.util.*;\npublic class Main {\n  static class Key {\n    String bank;\n    String account;\n    Key(String bank, String account) { this.bank = bank; this.account = account; }\n    @Override public boolean equals(Object o) {\n      if (this == o) return true;\n      if (!(o instanceof Key k)) return false;\n      return account.equals(k.account);\n    }\n    @Override public int hashCode() { return bank.hashCode(); }\n  }\n  public static void main(String[] args) {\n    Map<Key, Long> m = new HashMap<>();\n    m.put(new Key("VCB", "001"), 1L);\n    m.put(new Key("TCB", "001"), 2L);\n    System.out.println(m.get(new Key("BCT", "001")) + " " + m.size());\n  }\n}',
  options: ['1 2', '2 2', 'null 2', 'Ném NullPointerException'],
  answer: 2,
  explain: '**Vì sao:** {{equals}} chỉ so {{account}} nên key ("BCT", "001") được coi là bằng cả hai key đang có, nhưng {{hashCode}} chỉ dùng {{bank}} nên nó rơi vào bucket khác và {{get}} trả {{null}}; {{size}} vẫn 2 vì cả hai entry vẫn nằm trong map. Đây là vi phạm "equals true thì hashCode bằng": hai key bằng nhau phải có hashCode giống nhau. Phương án "1 2" và "2 2" sai vì không tìm thấy entry; "Ném NullPointerException" sai vì không có key/value null.'
},
{
  id: 'step-collections-026',
  lesson: 'lesson-collections-009',
  heading: 'Ví dụ code: cache có trọng lượng',
  type: 'predict',
  prompt: 'Đoán output của chương trình tính tổng trọng lượng cache sau khi cập nhật một key.',
  code: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    LinkedHashMap<String, Integer> weights = new LinkedHashMap<>();\n    long total = 0;\n    weights.put("A", 2); total += 2;\n    weights.put("B", 2); total += 2;\n    weights.put("A", 5); total += 5;\n    System.out.println(weights.size() + " " + total);\n  }\n}',
  options: ['2 7', '2 9', '3 9', '3 7'],
  answer: 1,
  explain: '**Vì sao:** {{LinkedHashMap}} không cho hai entry cùng key, nên lần {{put("A", 5)}} thứ ba ghi đè value cũ của A và {{size()}} vẫn là 2. Biến {{total}} thì cộng thô cả ba lần (2 + 2 + 5 = 9) mà quên trừ trọng lượng cũ 2 của A trước khi cộng 5; tổng đúng phải là 2 + 5 = 7. Chương trình in ra {{2 9}}. Phương án "2 7" đúng về mặt kế toán nhưng không phải output của code đã cho; "3 9" và "3 7" sai vì map không thể có 3 entry khi A bị ghi đè. Trên production, lỗi này làm tổng trọng lượng cache phình dần: mỗi lần cập nhật một key, bộ đếm tưởng cache nặng hơn thực tế nên eviction (loại bỏ entry) đuổi nhầm dữ liệu còn hot hoặc báo vượt budget mãi.'
},
{
  id: 'step-collections-027',
  lesson: 'lesson-collections-009',
  heading: 'Trình tự đúng khi put/update',
  type: 'order',
  prompt: 'Sắp xếp lại trình tự đúng khi put hoặc cập nhật một entry trong cache LRU giới hạn theo trọng lượng.',
  lines: [
    'Kiểm tra key khác null, weight dương và không lớn hơn budget trước khi thay entry cũ',
    'Nếu key đã có: lấy weight cũ trừ khỏi totalWeight',
    'Ghi value và weight mới vào map; cộng weight mới vào totalWeight (key mới thì chỉ cộng weight mới)',
    'Vì access-order bật, put đưa entry vừa thêm hoặc vừa cập nhật về cuối danh sách',
    'Trong khi totalWeight > budget: lấy entry đầu danh sách (eldest), trừ weight của nó rồi gọi iterator.remove() để loại bỏ'
  ],
  explain: 'Thứ tự đúng: validate trước → trừ weight cũ nếu key đã tồn tại → ghi và cộng weight mới → entry được đưa về cuối vì map bật access-order → lặp loại entry đầu cho tới khi tổng không vượt budget. Validate phải làm trước khi sửa map để đầu vào lỗi không làm hỏng cache. Trừ weight cũ trước khi cộng weight mới giữ cho {{totalWeight}} luôn khớp tổng weight thật của các entry đang nằm trong map; nếu quên bước này, cache sẽ eviction quá mức như lỗi ở phần ví dụ code. Vòng lặp eviction phải chạy sau khi đã ghi entry mới và phải dùng chính iterator của map để xóa, vì xóa trực tiếp trong lúc duyệt sẽ ném {{ConcurrentModificationException}}.'
},
{
  id: 'step-collections-028',
  lesson: 'lesson-collections-010',
  heading: 'Ví dụ đời thực',
  type: 'predict',
  prompt: 'Đoán output của LRU cache nhỏ dưới đây (sức chứa 3 entry).',
  code: 'import java.util.*;\npublic class Main {\n  static class LruCache<K, V> extends LinkedHashMap<K, V> {\n    private final int capacity;\n    LruCache(int capacity) { super(16, 0.75f, true); this.capacity = capacity; }\n    @Override protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {\n      return size() > capacity;\n    }\n  }\n  public static void main(String[] args) {\n    LruCache<String, Integer> c = new LruCache<>(3);\n    c.put("A", 1);\n    c.put("B", 2);\n    c.put("C", 3);\n    c.get("A");\n    c.put("D", 4);\n    System.out.println(c.keySet());\n  }\n}',
  options: ['[C, A, D]', '[B, C, D]', '[D, C, A]', '[A, C, D]'],
  answer: 0,
  explain: '**Vì sao:** sau khi put A, B, C thì thứ tự từ cũ đến mới là A, B, C. Gọi {{get("A")}} thành công và vì constructor truyền {{accessOrder = true}} nên A được chuyển về cuối, thứ tự thành B, C, A. Khi {{put("D", 4)}}, map có 4 entry vượt capacity 3 nên {{removeEldestEntry}} trả {{true}} và entry đầu danh sách là B bị xóa, còn lại C, A, D — chương trình in {{[C, A, D]}}. Phương án "[B, C, D]" sai vì quên rằng get(A) đã làm A mới nhất nên B mới là entry bị loại; "[D, C, A]" sai vì eviction xóa phần tử cũ chứ không xóa phần tử vừa thêm và không đảo cả danh sách; "[A, C, D]" sai vì coi A vẫn là entry cũ nhất dù vừa được đọc. Lưu ý {{capacity}} ở đây là giới hạn số entry của cache, không phải tham số capacity nội bộ của HashMap.'
},
{
  id: 'step-collections-029',
  lesson: 'lesson-collections-010',
  heading: 'Lỗi hay gặp',
  type: 'tapline',
  prompt: 'Chương trình dưới đây muốn trả về phần tử lớn thứ k nhưng lại ra 2 thay vì 4. Tìm dòng cấu hình sai heap.',
  code: 'import java.util.*;\npublic class Main {\n  static int kthLargest(int[] a, int k) {\n    PriorityQueue<Integer> minHeap = new PriorityQueue<>(Comparator.reverseOrder());\n    for (int x : a) {\n      minHeap.offer(x);\n      if (minHeap.size() > k) minHeap.poll();\n    }\n    return minHeap.peek();\n  }\n  public static void main(String[] args) {\n    System.out.println(kthLargest(new int[] {3, 1, 5, 2, 4}, 2));\n  }\n}',
  bad: [4],
  explain: '**Dòng 4 là dòng sai:** {{Comparator.reverseOrder()}} biến {{PriorityQueue}} mặc định (vốn là min-heap, đỉnh là số nhỏ nhất) thành max-heap, đỉnh là số lớn nhất. Khi đó mỗi lần heap vượt k, {{poll()}} lại bỏ số lớn nhất, nên heap chỉ giữ k số nhỏ nhất và {{peek()}} trả số lớn nhất trong nhóm nhỏ đó. Với mảng {{3, 1, 5, 2, 4}} và k = 2, code in ra 2 thay vì 4. Sửa bằng {{new PriorityQueue<>()}} để dùng min-heap: heap giữ k số lớn nhất, phần tử đỉnh là số nhỏ nhất trong nhóm top-k (ngưỡng để vào top), còn số lớn thứ k chính là đỉnh heap = 4. Đây là bẫy rất phổ biến khi phỏng vấn: muốn top-K lớn nhất thì dùng min-heap kích thước K, không phải max-heap.'
},
{
  id: 'step-collections-030',
  lesson: 'lesson-collections-011',
  heading: 'Ví dụ đời thực',
  type: 'predict',
  prompt: 'Đoán output khi tra bậc phí bằng floorEntry với số lượng 500.',
  code: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    TreeMap<Integer, Double> tier = new TreeMap<>();\n    tier.put(0, 5.0); tier.put(101, 4.0); tier.put(501, 3.0); tier.put(1001, 2.5);\n    Map.Entry<Integer, Double> e = tier.floorEntry(500);\n    System.out.println(e.getKey() + " " + e.getValue());\n  }\n}',
  options: ['0 5.0', '501 3.0', 'Ném NullPointerException', '101 4.0'],
  answer: 3,
  explain: '**Vì sao:** {{floorEntry(500)}} trả entry có key lớn nhất nhỏ hơn hoặc bằng 500. Các key là 0, 101, 501, 1001; key 501 lớn hơn 500 nên không hợp lệ, key 0 hợp lệ nhưng 101 vẫn lớn hơn và cũng ≤ 500, vì vậy kết quả là bậc 101 với phí 4.0 — chương trình in {{101 4.0}}. Phương án "501 3.0" nhầm floor với {{ceilingEntry}} (tìm key nhỏ nhất ≥ 500); "0 5.0" bỏ qua việc floor phải lấy key lớn nhất trong các key đủ điều kiện; "Ném NullPointerException" sai vì 500 không nhỏ hơn key nhỏ nhất là 0 nên {{floorEntry}} không trả null. Nhớ kiểm tra null khi số lượng có thể nhỏ hơn ngưỡng thấp nhất, ví dụ truyền -1 thì {{floorEntry(-1)}} trả null và gọi {{getKey()}} sẽ ném NPE.'
},
{
  id: 'step-collections-031',
  lesson: 'lesson-collections-011',
  heading: 'Phần 2: tìm khung giờ trống',
  type: 'order',
  prompt: 'Sắp xếp lại các bước tìm khe trống đủ dài bằng TreeMap lịch bận.',
  lines: [
    'Đặt con trỏ cursor = now',
    'Gọi floorEntry(now): nếu now nằm trong một cuộc bận (giờ kết thúc > now) thì nhảy cursor tới giờ kết thúc đó; lặp lại nếu các cuộc bận chồng chéo nhau',
    'Duyệt tailMap(cursor, true) theo thứ tự giờ bắt đầu để xét các cuộc bận từ cursor trở đi',
    'Với cuộc bận kế tiếp có giờ bắt đầu s: nếu s - cursor >= duration thì khe [cursor, s) đủ dài, trả cursor làm giờ bắt đầu cuộc họp mới',
    'Nếu khe chưa đủ dài, dời cursor = max(cursor, giờ kết thúc cuộc bận vừa xét) rồi xét cuộc kế tiếp',
    'Hết danh sách mà chưa tìm thấy thì khe trống bắt đầu tại cursor, miễn là cursor + duration vẫn còn trong ngày'
  ],
  explain: 'Thứ tự đúng: bắt đầu từ now → nhảy qua cuộc bận đang chứa now (và nhảy tiếp nếu chồng chéo) → quét {{tailMap(cursor, true)}} → so khoảng cách từ cursor tới giờ bắt đầu cuộc bận kế tiếp với duration → nếu chưa đủ thì dời cursor tới cuối cuộc bận vừa xét → hết lịch thì xét khoảng cuối ngày. {{tailMap(cursor, true)}} là view nửa mở có bao gồm cursor, nên cuộc bận bắt đầu đúng tại cursor vẫn được xét; nếu dùng {{tailMap(cursor)}} không có true thì có thể bỏ sót cuộc bận bắt đầu đúng lúc cursor. Luôn lấy {{max(cursor, e.getValue())}} khi dời con trỏ vì các cuộc bận có thể chồng chéo: nếu cuộc sau kết thúc sớm hơn cuộc trước thì con trỏ không được lùi lại.'
},
{
  id: 'step-collections-032',
  lesson: 'lesson-collections-011',
  heading: 'Lỗi hay gặp',
  type: 'tapline',
  prompt: 'Tìm dòng khiến kết quả chỉ đếm 2 entry dù lập trình viên muốn lấy cả hai đầu 10 và 30.',
  code: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    TreeMap<Integer, String> m = new TreeMap<>();\n    m.put(10, "a"); m.put(20, "b"); m.put(30, "c");\n    SortedMap<Integer, String> sub = m.subMap(10, 30);\n    System.out.println(sub.size());\n  }\n}',
  bad: [6],
  explain: '**Dòng 6 là dòng sai:** {{subMap(10, 30)}} mặc định là khoảng nửa mở {{[10, 30)}}, tức gồm 10 nhưng không gồm 30, nên chỉ có 10 và 20 và chương trình in 2. Muốn bao gồm cả hai đầu phải dùng {{m.subMap(10, true, 30, true)}} để được 3 entry. Lỗi off-by-one này rất hay gặp khi tính báo cáo theo khoảng giá, khoảng thời gian hoặc phân trang theo key. Ngoài ra subMap trả về view nhìn thẳng vào cây gốc chứ không sao chép: sửa hoặc xóa phần tử trong view sẽ thay đổi map gốc, còn put key nằm ngoài khoảng của view sẽ ném {{IllegalArgumentException}}.'
},
{
  id: 'step-collections-033',
  lesson: 'lesson-collections-012',
  heading: 'Cách xóa đúng',
  type: 'order',
  prompt: 'Sắp xếp lại trình tự xóa phần tử an toàn bằng Iterator khi đang duyệt.',
  lines: [
    'Lấy Iterator từ collection bằng {{iterator()}}',
    'Lặp {{while (it.hasNext())}} rồi gọi {{it.next()}} để lấy phần tử hiện tại',
    'Kiểm tra điều kiện cần xóa trên phần tử vừa lấy',
    'Nếu cần xóa thì gọi {{it.remove()}} ngay sau {{next()}}',
    '{{it.remove()}} xóa phần tử hiện tại và đồng bộ {{expectedModCount}} với {{modCount}}, nên lần {{next()}} sau không ném CME'
  ],
  explain: 'Thứ tự đúng: tạo iterator → kiểm tra {{hasNext()}} → gọi {{next()}} → đánh giá điều kiện → gọi {{it.remove()}} khi cần. {{it.remove()}} hợp lệ chỉ sau một lần {{next()}} thành công và tối đa một lần cho mỗi phần tử; gọi hai lần liên tiếp hoặc gọi trước {{next()}} sẽ ném {{IllegalStateException}}. Khi xóa qua iterator, bản thân iterator cập nhật {{expectedModCount = modCount}} nên vòng lặp tiếp tục an toàn. Nếu chỉ cần lọc theo một điều kiện, cách ngắn hơn và được ưu tiên là {{collection.removeIf(predicate)}}: nó tự dùng iterator bên trong, xóa tại chỗ O(n) thời gian và không cần cấp phát list mới.'
},
{
  id: 'step-collections-034',
  lesson: 'lesson-collections-012',
  heading: 'Lỗi hay gặp',
  type: 'tapline',
  prompt: 'Tìm dòng khiến vòng for-each ném ConcurrentModificationException.',
  code: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    List<String> list = new ArrayList<>(List.of("a", "b", "c", "d"));\n    for (String s : list) {\n      if (s.equals("b")) list.remove(s);\n    }\n    System.out.println(list);\n  }\n}',
  bad: [6],
  explain: '**Dòng 6 là dòng sai:** vòng for-each được compiler dịch thành một {{Iterator}} và gọi {{next()}} mỗi vòng. Gọi {{list.remove(s)}} trực tiếp làm {{modCount}} của list tăng lên nhưng {{expectedModCount}} mà iterator đã lưu lúc tạo vẫn đứng yên. Khi vòng lặp chuyển sang phần tử sau, {{next()}} phát hiện hai số lệch nhau và ném {{ConcurrentModificationException}}; chương trình dừng trước khi in. Nếu phần tử bị xóa lại là phần tử cuối cùng thì có thể không ném ngay nhưng vẫn là code sai vì hành vi phụ thuộc vị trí. Sửa bằng {{list.removeIf(s -> s.equals("b"))}} hoặc dùng {{Iterator}} và gọi {{it.remove()}} đúng sau {{next()}}. Lưu ý đây là lỗi có thể xảy ra trong một thread duy nhất, không cần đa luồng.'
},
{
  id: 'step-collections-035',
  lesson: 'lesson-collections-012',
  heading: 'Ví dụ đời thực',
  type: 'predict',
  prompt: 'Đoán output khi dùng CopyOnWriteArrayList làm danh sách blacklist IP (đọc nhiều, ghi ít) và xóa một IP ngay trong vòng for-each.',
  code: 'import java.util.*;\nimport java.util.concurrent.*;\npublic class Main {\n  public static void main(String[] args) {\n    List<String> list = new CopyOnWriteArrayList<>(List.of("a", "b", "c"));\n    for (String s : list) {\n      if (s.equals("a")) list.remove(s);\n    }\n    System.out.println(list);\n  }\n}',
  options: ['Ném ConcurrentModificationException', '[a, b, c], vì iterator không thấy thay đổi', '[b, c], không ném exception', '[b]'],
  answer: 2,
  explain: '**Vì sao:** {{CopyOnWriteArrayList}} là danh sách fail-safe theo cơ chế copy-on-write (mỗi lần ghi sẽ tạo mảng mới thay vì sửa mảng cũ). Iterator của nó nắm một ảnh chụp mảng tại thời điểm tạo là {{[a, b, c]}}, nên vòng for-each vẫn duyệt đủ a, b, c mà không so {{modCount}}, do đó không ném CME. Khi gặp "a", {{list.remove("a")}} tạo mảng mới {{[b, c]}} cho list gốc; iterator vẫn đi trên ảnh chụp cũ nên b, c không bị xóa. Sau vòng lặp, list thật in ra {{[b, c]}}. Phương án "Ném CME" là hành vi của ArrayList/HashMap fail-fast; "[a, b, c]..." sai vì remove vẫn có tác dụng trên list gốc; "[b]" sai vì không có chỗ nào xóa b. Đổi lại, mỗi lần ghi copy toàn bộ mảng O(n), nên chỉ dùng cho danh sách vừa phải, đọc nhiều ghi ít như blacklist hay listener.'
},
{
  id: 'step-collections-036',
  lesson: 'lesson-collections-013',
  heading: 'Ví dụ đời thực',
  type: 'predict',
  prompt: 'Đoán output của báo cáo cộng số đơn theo khoảng giá bằng subMap.',
  code: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    TreeMap<Integer, Integer> priceCount = new TreeMap<>();\n    priceCount.put(50, 2);\n    priceCount.put(100, 3);\n    priceCount.put(200, 4);\n    priceCount.put(500, 5);\n    SortedMap<Integer, Integer> range = priceCount.subMap(100, 500);\n    int total = 0;\n    for (int c : range.values()) total += c;\n    System.out.println(total + " " + range.size());\n  }\n}',
  options: ['12 3', '7 2', '7 3', '5 2'],
  answer: 1,
  explain: '**Vì sao:** {{subMap(100, 500)}} mặc định là khoảng nửa mở {{[100, 500)}}: lấy key 100 và 200, không lấy 500. Cộng value tương ứng 3 + 4 = 7 và size = 2, chương trình in {{7 2}}. Phương án "12 3" là kết quả nếu dùng khoảng đóng cả hai đầu, tức cộng thêm value 5 của key 500; "7 3" đúng tổng nhưng sai size; "5 2" nhiều khả năng lấy nhầm value của 500 thay vì cộng 100 và 200. Nhớ rằng subMap trả về view chứ không copy dữ liệu, nên duyệt view có chi phí tỷ lệ với số phần tử trong khoảng; nếu cần vừa đóng vừa mở khác nhau thì dùng bốn tham số {{subMap(from, cóFrom, to, cóTo)}}.'
},
{
  id: 'step-collections-037',
  lesson: 'lesson-collections-013',
  heading: 'Comparator tuỳ biến',
  type: 'tapline',
  prompt: 'Tìm dòng khiến hai sản phẩm khác nhau nhưng cùng giá bị coi là một khóa, làm mất dữ liệu im lặng.',
  code: 'import java.util.*;\npublic class Main {\n  record Product(String name, int price) {}\n  public static void main(String[] args) {\n    TreeMap<Product, Integer> byPrice = new TreeMap<>((a, b) -> a.price - b.price);\n    byPrice.put(new Product("A", 100), 1);\n    byPrice.put(new Product("B", 100), 2);\n    System.out.println(byPrice.size());\n  }\n}',
  bad: [5],
  explain: '**Dòng 5 là dòng sai:** Comparator chỉ so {{price}} nên với hai sản phẩm cùng giá 100, compare trả 0. {{TreeMap}} định nghĩa "hai khóa là một" bằng {{compare(a, b) == 0}} chứ không bao giờ gọi {{equals}}, vì vậy nó coi B trùng khóa với A và ghi đè value 1 bằng 2; {{size()}} in ra 1 thay vì 2 và sản phẩm A mất im lặng không có exception. Sửa bằng cách thêm tiêu chí phân biệt duy nhất làm tie-breaker, ví dụ {{Comparator.comparingInt(Product::price).thenComparing(Product::name)}}. Ngoài ra phép trừ {{a.price - b.price}} có thể bị tràn số nếu giá trị lớn hoặc âm, làm dấu so sánh sai; hãy dùng {{Comparator.comparingInt}} hoặc {{Long.compare}} để an toàn.'
},
{
  id: 'step-collections-038',
  lesson: 'lesson-collections-013',
  heading: 'descendingMap và reverseOrder',
  type: 'blank',
  prompt: 'Điền tên phương thức tạo view duyệt ngược của TreeMap.',
  code: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    TreeMap<Integer, String> m = new TreeMap<>();\n    m.put(1, "a");\n    m.put(3, "c");\n    NavigableMap<Integer, String> desc = m.___();\n    System.out.println(desc.firstKey());\n  }\n}',
  blanks: [['descendingMap', 'descendingMap()']],
  explain: '**Vì sao:** {{descendingMap()}} trả về view của cùng map nhưng theo thứ tự khóa giảm dần. Key lớn nhất của map gốc là 3 nên "phần tử đầu tiên" theo thứ tự giảm dần là 3, chương trình in 3. View này không phải bản sao: thêm, sửa hay xóa qua {{desc}} đều thay đổi map gốc {{m}} và ngược lại. Nếu cần sắp xếp ngược khi khởi tạo, có thể truyền {{Comparator.reverseOrder()}} vào constructor của TreeMap hoặc dùng {{m.descendingKeySet()}} / {{m.descendingMap().entrySet()}} khi duyệt; nhớ rằng view vẫn chịu fail-fast nếu map gốc bị sửa trong lúc iterator đang chạy.'
},
{
  id: 'step-collections-039',
  lesson: 'lesson-collections-014',
  heading: 'Cơ chế chi tiết',
  type: 'order',
  prompt: 'Sắp xếp lại các bước của cơ chế kiểm tra fail-fast trong iterator của ArrayList.',
  lines: [
    'Khi tạo iterator, nó lưu {{expectedModCount = list.modCount}}',
    'Mỗi lần gọi {{next()}}, iterator gọi {{checkForComodification()}} để so {{modCount}} hiện tại với {{expectedModCount}}',
    'Nếu hai số bằng nhau thì trả phần tử và tăng con trỏ lên phần tử kế tiếp',
    'Nếu hai số lệch nhau thì ném {{ConcurrentModificationException}} ngay trước khi trả phần tử',
    '{{list.add}}, {{list.remove}}, {{list.clear}} làm {{modCount}} tăng nhưng không đổi {{expectedModCount}}; riêng {{it.remove()}} xóa xong thì gán lại {{expectedModCount = modCount}}'
  ],
  explain: 'Thứ tự đúng: lưu mốc {{expectedModCount}} lúc tạo → mỗi {{next()}} kiểm tra trước khi trả phần tử → bằng nhau thì trả phần tử → lệch thì ném CME → thao tác cấu trúc trực tiếp làm {{modCount}} tăng, còn thao tác qua chính iterator thì đồng bộ lại hai số. Cơ chế này chỉ kiểm tra ở {{next()}} nên không phát hiện ngay lúc sửa; nếu sửa phần tử cuối và vòng lặp kết thúc trước lần {{next()}} kế tiếp thì CME có thể không xảy ra, đó là lý do fail-fast chỉ là phát hiện lỗi sớm chứ không bảo đảm đồng bộ hóa. Với {{HashMap}}, {{modCount}} cũng tăng khi put/remove làm thay đổi cấu trúc bucket, còn sửa value của key đã có thì không tăng.'
},
{
  id: 'step-collections-040',
  lesson: 'lesson-collections-014',
  heading: 'CME trong đa luồng',
  type: 'predict',
  prompt: 'Thread A đang duyệt một ArrayList bằng for-each, đúng lúc đó Thread B gọi list.add(...). Kết luận nào đúng nhất về kết quả?',
  options: [
    'Luôn luôn ném CME ngay lập tức ở mọi lần chạy',
    'Không bao giờ ném CME vì ArrayList tự đồng bộ hóa',
    'Có thể ném CME, hoặc Thread A đọc dữ liệu sai/thiếu mà không báo lỗi; CME chỉ là best-effort',
    'Thread B tự động làm việc trên bản sao nên Thread A luôn an toàn'
  ],
  answer: 2,
  explain: '**Vì sao:** {{ArrayList}} không có khóa đồng bộ và {{modCount}} là trường số nguyên thông thường, nên hai thread đọc/ghi cùng lúc tạo ra race condition (tranh chấp: kết quả phụ thuộc thứ tự thực thi). Nếu Thread A kịp gọi {{next()}} sau khi Thread B tăng {{modCount}} thì có thể ném CME, nhưng nếu thời điểm khác thì Thread A có thể đọc mảng bị dịch chỉ số, thấy phần tử sai/thiếu hoặc bỏ qua phần tử mà không có exception nào. Vì vậy CME chỉ là kiểm tra best-effort, không phải cơ chế đồng bộ. Phương án "luôn luôn ném" sai vì phụ thuộc lịch chạy; "không bao giờ ném" và "làm việc trên bản sao" đúng với collection concurrent như {{ConcurrentHashMap}} hoặc {{CopyOnWriteArrayList}}, không đúng với {{ArrayList}}. Cách sửa: dùng collection thread-safe phù hợp (đọc nhiều ghi ít dùng {{CopyOnWriteArrayList}}, map đa luồng dùng {{ConcurrentHashMap}}) hoặc khóa toàn bộ thao tác đọc/ghi bằng cùng một khóa.'
},
{
  id: 'step-collections-041',
  lesson: 'lesson-collections-014',
  heading: 'Pattern an toàn',
  type: 'blank',
  prompt: 'Điền phương thức Collection dùng để xóa các phần tử thỏa điều kiện mà không gây CME.',
  code: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    List<String> list = new ArrayList<>(List.of("a", "b", "c"));\n    list.___(s -> s.equals("b"));\n    System.out.println(list);\n  }\n}',
  blanks: [['removeIf']],
  explain: '**Vì sao:** {{removeIf}} là phương thức mặc định trên {{Collection}} (từ Java 8): nó duyệt collection một lần, gọi {{iterator.remove()}} cho mọi phần tử khớp predicate (hàm trả về true/false). Vì xóa qua chính iterator nên {{expectedModCount}} và {{modCount}} luôn đồng bộ, không ném CME. Chương trình xóa "b" và in {{[a, c]}}. Chi phí O(n) thời gian, O(1) bộ nhớ thêm vì xóa tại chỗ, thường nhanh và gọn hơn việc tự viết vòng while với Iterator. Các phương án thay thế trong pattern an toàn: dùng {{iterator.remove()}} khi cần kiểm tra logic phức tạp; lặp trên bản sao {{new ArrayList<>(list)}} rồi sửa list gốc khi cần thêm/xóa nhiều thứ; hoặc dùng collection weakly consistent ({{ConcurrentHashMap}}) / copy-on-write ({{CopyOnWriteArrayList}}) khi đa luồng.'
},
{
  id: 'step-collections-042',
  lesson: 'lesson-collections-015',
  heading: 'Tìm khung giờ trống trong lịch',
  type: 'order',
  prompt: 'Sắp xếp lại các bước tìm khung giờ trống sớm nhất sau now với lịch bận lưu trong TreeMap.',
  lines: [
    'Đặt cursor = now',
    'Kiểm tra floorEntry(now) và các khoảng chồng chéo: chừng nào còn cuộc bận phủ lên cursor thì dời cursor tới max giờ kết thúc của các cuộc bận đó',
    'Duyệt tailMap(cursor, true) theo thứ tự giờ bắt đầu để xét lần lượt các cuộc bận từ cursor trở đi',
    'Nếu giờ bắt đầu của cuộc bận kế tiếp trừ cursor lớn hơn hoặc bằng duration thì trả cursor làm giờ bắt đầu khe trống',
    'Nếu chưa đủ dài, dời cursor = max(cursor, giờ kết thúc cuộc bận vừa xét) rồi tiếp tục với cuộc bận kế tiếp',
    'Nếu duyệt hết lịch mà chưa trả, khe trống nằm sau cuộc bận cuối cùng: trả cursor nếu cursor + duration không vượt cuối ngày'
  ],
  explain: 'Thứ tự đúng: bắt đầu tại now → xử lý các cuộc bận đang chứa now, kể cả chồng chéo → quét {{tailMap(cursor, true)}} → so khe giữa cursor và cuộc bận kế tiếp với duration → nếu thiếu thì đẩy cursor qua cuộc bận vừa xét → hết lịch thì xét phần cuối ngày. Bước kiểm tra chồng chéo phải lặp vì có thể cuộc bận sau bắt đầu trước khi cuộc trước kết thúc; chỉ nhảy một lần bằng {{floorEntry}} sẽ dừng giữa một cuộc bận khác. Dùng {{tailMap(cursor, true)}} để bao gồm cuộc bận bắt đầu đúng bằng cursor; ví dụ bận [540, 600], [840, 930], now = 480, duration = 60 thì khe [480, 540] dài đúng 60 phút và trả 480. Độ phức tạp O(log n + k) với k là số cuộc bận phải quét qua.'
},
{
  id: 'step-collections-043',
  lesson: 'lesson-collections-015',
  heading: 'subMap/headMap/tailMap là view, không sao chép',
  type: 'predict',
  prompt: 'Đoán output khi thêm một phần tử vào map thông qua view subMap.',
  code: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    NavigableMap<Integer, String> m = new TreeMap<>();\n    m.put(1, "a"); m.put(3, "c"); m.put(5, "e");\n    NavigableMap<Integer, String> sub = m.subMap(1, true, 5, false);\n    sub.put(2, "b");\n    System.out.println(m.keySet() + " " + sub.size());\n  }\n}',
  options: ['[1, 3, 5] 2', 'Ném UnsupportedOperationException', 'Ném IllegalArgumentException', '[1, 2, 3, 5] 3'],
  answer: 3,
  explain: '**Vì sao:** {{subMap(1, true, 5, false)}} trả về một view nhìn thẳng vào cây của map gốc {{m}}, phạm vi [1, 5). Key 2 nằm trong phạm vi nên {{sub.put(2, "b")}} hợp lệ và ghi thẳng vào map gốc, làm {{m}} có thêm key 2: {{[1, 2, 3, 5]}}. View cũng thấy ngay phần tử mới nên {{sub.size()}} là 3 (1, 2, 3) — chương trình in {{[1, 2, 3, 5] 3}}. Phương án "[1, 3, 5] 2" sai vì coi subMap là bản sao; "Ném UnsupportedOperationException" sai vì view khoảng của TreeMap cho phép put/remove trong phạm vi (chỉ một số view như entry từ floorEntry mới cấm setValue); "Ném IllegalArgumentException" chỉ xảy ra khi put key nằm ngoài khoảng, ví dụ put key 5 hoặc 0 vào sub này.'
},
{
  id: 'step-collections-044',
  lesson: 'lesson-collections-015',
  heading: 'Key mutable và luồng cùng ghi',
  type: 'predict',
  prompt: 'Đoán output sau khi sửa field tham gia so sánh của key đang nằm trong TreeMap.',
  code: 'import java.util.*;\npublic class Main {\n  static class Key implements Comparable<Key> {\n    int id;\n    Key(int id) { this.id = id; }\n    public int compareTo(Key o) { return Integer.compare(id, o.id); }\n  }\n  public static void main(String[] args) {\n    TreeMap<Key, String> m = new TreeMap<>();\n    Key k1 = new Key(1);\n    m.put(k1, "x");\n    m.put(new Key(3), "y");\n    k1.id = 5;\n    System.out.println(m.get(new Key(1)));\n  }\n}',
  options: ['null', 'x', 'y', 'Ném ClassCastException'],
  answer: 0,
  explain: '**Vì sao:** lúc put, key {{k1}} có id 1 nên cây nhỏ có gốc là k1 và nút con phải là key id 3. Sau đó code sửa {{k1.id = 5}} ngay trên key đang nằm trong cây, biến gốc thành 5 trong khi nút phải vẫn là 3 — cây không còn giữ đúng thứ tự nhỏ-trái/lớn-phải. Khi gọi {{get(new Key(1))}}, TreeMap so 1 với key gốc hiện tại là 5, thấy nhỏ hơn nên đi sang trái, không có gì nên trả {{null}}; đây là kết quả chương trình in. Phương án "x" chỉ đúng nếu key không bị đổi; "y" sai vì 1 không khớp nút 3; "ClassCastException" không xảy ra vì Key implement Comparable. Bài học: chỉ dùng key bất biến (String, Integer, record chỉ chứa field bất biến) cho TreeMap/HashMap; nếu buộc phải đổi thì remove key cũ trước khi sửa rồi put lại, và {{TreeMap}} không an toàn khi nhiều thread cùng ghi.'
},
{
  id: 'step-collections-045',
  lesson: 'lesson-collections-016',
  heading: '6. Ví dụ đời thực',
  type: 'predict',
  prompt: 'Đoán output khi lọc danh sách đơn bằng removeIf thay vì xóa trong for-each.',
  code: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    List<Integer> nums = new ArrayList<>(List.of(1, 2, 3, 4, 5));\n    nums.removeIf(n -> n % 2 == 0);\n    System.out.println(nums);\n  }\n}',
  options: ['Ném ConcurrentModificationException', '[1, 3, 5]', '[2, 4]', '[1, 2, 3, 4, 5]'],
  answer: 1,
  explain: '**Vì sao:** {{removeIf}} nhận một predicate (hàm trả về true/false) và xóa mọi phần tử mà predicate trả về true. Ở đây predicate {{n % 2 == 0}} đúng với 2 và 4, nên hai phần tử này bị xóa, các phần tử còn lại giữ nguyên thứ tự: chương trình in {{[1, 3, 5]}}. Bên trong {{removeIf}} dùng chính iterator và gọi {{iterator.remove()}}, nên {{modCount}} và {{expectedModCount}} luôn đồng bộ, không ném CME. Phương án "Ném CME" là lỗi khi tự viết for-each rồi gọi {{list.remove}}; "[2, 4]" hiểu ngược điều kiện (giữ số chẵn thay vì xóa); "[1, 2, 3, 4, 5]" sai vì removeIf không phải hàm kiểm tra mà là thao tác xóa thật. Trên production, thay vòng for-each xóa bằng {{removeIf}} vừa tránh lỗi bỏ sót phần tử vừa tránh CME, vừa không cấp phát list mới.'
},
{
  id: 'step-collections-046',
  lesson: 'lesson-collections-016',
  heading: '7. Lỗi hay gặp',
  type: 'tapline',
  prompt: 'Tìm dòng gọi ListIterator.set() sai thời điểm khiến chương trình ném IllegalStateException.',
  code: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    List<String> tags = new ArrayList<>(List.of(" Java ", "SPRING"));\n    ListIterator<String> it = tags.listIterator();\n    it.set("java");\n    while (it.hasNext()) it.next();\n  }\n}',
  bad: [6],
  explain: '**Dòng 6 là dòng sai:** {{ListIterator.set}} chỉ được gọi sau khi con trỏ vừa đi qua một phần tử bằng {{next()}} hoặc {{previous()}} thành công, và tối đa một lần cho mỗi lần di chuyển. Ở đây iterator vừa được tạo, con trỏ còn đứng trước phần tử đầu nên {{it.set("java")}} ném {{IllegalStateException}} ngay lập tức; code chưa từng đi vào vòng while. Muốn chuẩn hóa các tag, làm đúng như bài học: {{while (it.hasNext()) { String goc = it.next(); String hoa = goc.trim().toLowerCase(Locale.ROOT); if (!hoa.equals(goc)) it.set(hoa); }}}. {{set}} thay giá trị của ô hiện tại chứ không thêm/xóa phần tử nên không làm {{modCount}} thay đổi, vì vậy sửa giá trị trong lúc duyệt như thế này an toàn và không gây CME.'
},
{
  id: 'step-collections-047',
  lesson: 'lesson-collections-016',
  heading: '4. Không muốn lo CME: lặp qua một bản sao',
  type: 'tapline',
  prompt: 'Tìm dòng khiến "bản sao" thực ra vẫn là cùng một danh sách và gây ConcurrentModificationException.',
  code: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    List<String> list = new ArrayList<>(List.of("a", "b", "c", "d"));\n    List<String> copy = list;\n    for (String s : copy) {\n      if (s.equals("b")) list.remove(s);\n    }\n    System.out.println(list);\n  }\n}',
  bad: [5],
  explain: '**Dòng 5 là dòng sai:** {{List<String> copy = list;}} chỉ sao chép tham chiếu (địa chỉ object), không tạo danh sách mới — cả {{copy}} và {{list}} cùng trỏ tới một object ArrayList. Vì vậy vòng for-each trên {{copy}} thực chất đang duyệt chính {{list}}, và {{list.remove("b")}} làm {{modCount}} lệch khỏi {{expectedModCount}} của iterator nên lần {{next()}} sau ném {{ConcurrentModificationException}}. Muốn có bản chụp thật phải tạo object mới: {{List<String> copy = new ArrayList<>(list);}} — tốn O(n) bộ nhớ và copy danh sách phần tử, nhưng thay đổi trên {{list}} sau đó sẽ không ảnh hưởng vòng lặp. Lưu ý {{List.copyOf(list)}} cũng tạo bản sao nhưng là danh sách bất biến, phù hợp khi chỉ đọc; nếu cần sửa bản sao thì dùng {{new ArrayList<>(list)}}.'
}
);