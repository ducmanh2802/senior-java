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
}
);