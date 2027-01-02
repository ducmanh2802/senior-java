// Màn chơi thật (AGENTS.md mục 19): steps cho track sql. Chỉ THÊM object vào push(...); id step-sql-NNN tăng dần.
(window.LESSON_STEPS = window.LESSON_STEPS || []).push(
{
  id: 'step-sql-001',
  lesson: 'lesson-sql-001',
  heading: 'Merge join: hai bên đã sắp xếp thì "kéo khoá" song song',
  type: 'predict',
  prompt: 'Merge join (join hai bảng đã được sắp xếp sẵn theo khoá nối) hoạt động như khi trộn hai danh sách đã sắp xếp: dùng hai con trỏ i và j, khoá bên nào nhỏ hơn thì tiến con trỏ bên đó, bằng nhau thì tiến cả hai. Đoán số lần so sánh khoá (biến steps) mà đoạn code in ra.',
  code: `public class Main {
  public static void main(String[] args) {
    int[] a = {1, 3, 5, 7};
    int[] b = {2, 3, 6, 7};
    int i = 0, j = 0, steps = 0;
    while (i < a.length && j < b.length) {
      steps++;
      if (a[i] == b[j]) { i++; j++; }
      else if (a[i] < b[j]) i++;
      else j++;
    }
    System.out.println(steps);
  }
}`,
  options: ['5', '6', '7', '8'],
  answer: 1,
  explain: `**Vì sao đúng là 6:** mỗi vòng lặp so sánh đúng một cặp khoá {{a[i]}} và {{b[j]}} rồi tiến ít nhất một con trỏ, nên số so sánh bằng số bước đi. Diễn biến: (1 vs 2) → tiến i; (3 vs 2) → tiến j; (3 vs 3) → tiến cả hai; (5 vs 6) → tiến i; (7 vs 6) → tiến j; (7 vs 7) → tiến cả hai và hết mảng nên dừng. Tổng cộng 6 so sánh. Đây chính là lý do merge join có chi phí {{O(n + m)}}: mỗi bước ít nhất một con trỏ tiến lên, không bao giờ quay lại đầu mảng.

**Vì sao các phương án khác sai:**
- "5": thiếu một bước, thường do quên rằng khi hai khoá bằng nhau cả hai con trỏ cùng tiến nhưng vẫn tính là một phép so sánh.
- "7" và "8": sai vì vòng lặp dừng ngay khi một mảng hết; phần còn lại của mảng kia không cần so sánh nữa.

**So sánh để nhớ:** nested loop join không có index cho hai mảng này cần {{4 × 4 = 16}} phép so sánh (mỗi dòng bảng ngoài duyệt toàn bộ bảng trong). Merge join chỉ cần 6 vì cả hai bên đã có thứ tự sẵn (nhờ index hoặc một bước sort trước đó). Nếu phải sort trước thì cộng thêm {{O(n log n)}} cho bước sort. PostgreSQL có merge join; MySQL không có thuật toán này.`
},
{
  id: 'step-sql-002',
  lesson: 'lesson-sql-001',
  heading: 'Nested loop join: đơn giản, rẻ khi outer ít dòng',
  type: 'tapline',
  prompt: 'Đoạn Java mô phỏng nested loop join: với mỗi dòng của bảng ngoài (outer), phải duyệt mọi dòng của bảng trong (inner) để tìm khoá bằng nhau. Chương trình biên dịch và chạy được nhưng bỏ sót kết quả. Tìm dòng sai logic.',
  code: `public class Main {
  public static void main(String[] args) {
    int[] outer = {1, 3, 5};
    int[] inner = {3, 1, 4};
    for (int i = 0; i < outer.length; i++) {
      if (outer[i] == inner[i]) System.out.println(outer[i]);
    }
  }
}`,
  bad: [6],
  explain: `**Dòng 6 là dòng sai:** {{if (outer[i] == inner[i])}} chỉ so dòng thứ i của outer với đúng dòng thứ i của inner. Nó ngầm giả định hai bảng đã thẳng hàng với nhau, đó không phải nested loop mà chỉ là so sánh hai mảng theo cùng vị trí. Với {{outer = {1, 3, 5}}} và {{inner = {3, 1, 4}}}, không có vị trí nào bằng nhau nên chương trình in ra rỗng, trong khi join đúng phải khớp giá trị 3 và 1.

**Cách nested loop hoạt động thật:** với mỗi dòng outer, vòng lặp trong phải duyệt toàn bộ inner, tức thêm vòng {{for (int j = 0; j < inner.length; j++)}} và so {{outer[i] == inner[j]}}. Khi đó số phép so sánh là {{n × m}} (ở đây 3 × 3 = 9) và kết quả in ra 1 rồi 3 (tuỳ thứ tự duyệt).

**Vì sao DB vẫn dùng nested loop:** khi outer chỉ còn rất ít dòng sau bước lọc WHERE và inner có index B-tree (cây tìm kiếm cân bằng cho phép tìm khoá trong khoảng {{log2(m)}} bước) trên cột join, DB thay vòng duyệt toàn bộ inner bằng một lần tra index. Chi phí giảm từ {{n × m}} xuống {{n × log m}}: outer 100 dòng, inner 10 triệu dòng có index chỉ khoảng 100 × 24 = 2.400 bước. Nested loop cũng là thuật toán duy nhất dùng được cho điều kiện join không phải dấu bằng (ví dụ {{a.ts BETWEEN b.start AND b.end}}).`
},
{
  id: 'step-sql-003',
  lesson: 'lesson-sql-001',
  heading: 'Hash join: build rồi probe',
  type: 'order',
  prompt: 'Hash join (join bằng cách đưa khoá join vào bảng băm — hash table, cấu trúc tra cứu trung bình O(1)) chạy hai pha: build (dựng bảng băm) rồi probe (dò từng dòng bảng còn lại). Sắp xếp lại các bước PostgreSQL thực hiện khi bảng customer nhỏ hơn orders.',
  lines: [
    'Planner (bộ tối ưu truy vấn) ước lượng kích thước hai bảng và chọn bảng nhỏ hơn là customer làm bên build',
    'Pha build: đọc từng dòng customer, băm khoá join customer_id thành bảng băm trong bộ nhớ (giới hạn bởi work_mem)',
    'Nếu bảng băm vượt work_mem × hash_mem_multiplier thì chia dữ liệu thành nhiều batch và ghi tạm ra đĩa',
    'Pha probe: đọc từng dòng orders, băm customer_id rồi tra bảng băm; khoá khớp thì xuất cặp dòng tương ứng',
    'Trả kết quả; đọc EXPLAIN ANALYZE thấy Batches: 1 là vừa RAM, Batches > 1 nghĩa là đã tràn đĩa và chậm hơn'
  ],
  explain: `**Thứ tự đúng:** ước lượng và chọn bên build (bên nhỏ hơn) → build bảng băm từ bên nhỏ → nếu tràn bộ nhớ thì chia batch ghi tạm ra đĩa → probe bên lớn dựa vào bảng băm → kiểm tra Batches để biết có tràn đĩa hay không.

**Vì sao làm như vậy:** hash join chỉ dùng cho equi-join (join bằng dấu bằng như {{o.customer_id = c.id}}). Ý tưởng là đổi phép so sánh với mọi dòng thành phép tra cứu O(1): băm khoá của bên nhỏ một lần, rồi mỗi dòng bên lớn chỉ cần băm khoá của nó và tra vào bảng băm. Tổng chi phí khoảng {{O(n + m)}} vì mỗi bên được đọc đúng một lần. Bên build phải là bên nhỏ hơn để bảng băm vừa RAM; nếu chọn nhầm bên lớn thì sẽ tràn đĩa.

**Vì sao không đảo bước:** không thể probe trước khi có bảng băm; cũng không thể bỏ bước chọn bên build vì RAM là giới hạn, không phải băng thông đĩa. Trên PostgreSQL 15, giới hạn bộ nhớ cho hash là {{work_mem × hash_mem_multiplier}} (mặc định hash_mem_multiplier = 2.0). Node Hash trong EXPLAIN hiện {{Batches: 1}} khi mọi thứ vừa RAM; {{Batches: 8}} nghĩa là dữ liệu bị chia làm 8 phần và phải đọc/ghi đĩa nhiều lần. Khi đó tăng {{work_mem}} cho riêng query bằng SET LOCAL thay vì tăng toàn cục.`
},
{
  id: 'step-sql-004',
  lesson: 'lesson-sql-002',
  heading: 'Mô phỏng bằng TreeMap',
  type: 'predict',
  prompt: 'Index B-tree giống một cấu trúc dữ liệu có thứ tự: tìm vị trí một khoá mất O(log n) rồi đọc tiếp các khoá kế tiếp theo thứ tự. Trong Java, TreeMap (cây tìm kiếm cân bằng) có đúng khả năng đó: tailMap(key, false) trả về phần các khoá lớn hơn key. Đoán output của chương trình.',
  code: `import java.util.*;
public class Main {
  public static void main(String[] args) {
    TreeMap<Integer, String> idx = new TreeMap<>();
    for (int i = 1; i <= 5; i++) idx.put(i, "o" + i);
    System.out.println(idx.tailMap(3, false).keySet());
  }
}`,
  options: ['[1, 2]', '[3, 4, 5]', '[4, 5, 6]', '[4, 5]'],
  answer: 3,
  explain: `**Vì sao đúng là [4, 5]:** TreeMap chứa các khoá 1, 2, 3, 4, 5 đã sắp thứ tự. {{tailMap(3, false)}} lấy phần từ khoá 3 trở đi nhưng tham số thứ hai {{false}} nghĩa là không bao gồm chính khoá 3, nên còn các khoá lớn hơn 3 là 4 và 5. TreeMap tìm tới vị trí này trong O(log n) rồi duyệt tiếp tuần tự, đúng như B-tree index khi thực hiện keyset pagination.

**Vì sao các phương án khác sai:**
- "[3, 4, 5]": quên tham số thứ hai; nếu để {{true}} (hoặc gọi {{tailMap(3)}} mặc định) thì khoá 3 mới được tính.
- "[1, 2]": là kết quả của {{headMap(3, false)}} (các khoá nhỏ hơn 3), tức phần dữ liệu ở phía trước — dùng khi cần lùi về trang cũ hơn với thứ tự DESC.
- "[4, 5, 6]": không có khoá 6 trong map nên không thể xuất hiện.

**Liên hệ keyset pagination:** cursor là khoá của dòng cuối trang trước (ví dụ 3). Trang kế tiếp là các khoá đứng sau cursor theo thứ tự sắp xếp. Với TreeMap, {{tailMap}} (hoặc {{headMap}} tuỳ hướng sắp xếp) nhảy thẳng tới mốc rồi đọc 20 phần tử, còn offset phải duyệt từ đầu và đếm bỏ qua hàng trăm nghìn dòng trước đó.`
},
{
  id: 'step-sql-005',
  lesson: 'lesson-sql-002',
  heading: 'Keyset pagination: nhớ vị trí, không đếm lại',
  type: 'tapline',
  prompt: 'API lịch sử đơn hàng dùng keyset pagination (mốc so sánh là khoá của dòng cuối trang trước — gọi là cursor) và sắp xếp mới nhất trước: ORDER BY created_at DESC, id DESC. API muốn lấy 20 dòng cũ hơn cursor, nhưng query dưới đây trả lại các dòng đã xem ở trang trước. Tìm dòng sai logic.',
  code: `SELECT *
FROM orders
WHERE (created_at, id) > ('2024-05-01 10:00:00', 99999)
ORDER BY created_at DESC, id DESC
LIMIT 20;`,
  bad: [3],
  explain: `**Dòng 3 là dòng sai:** đang dùng dấu lớn hơn {{>}} trong khi ORDER BY là DESC. Khi sắp xếp mới nhất trước (created_at DESC), các dòng mới hơn có khoá LỚN HƠN cursor, còn trang tiếp theo phải là các dòng cũ hơn tức khoá NHỎ HƠN cursor. Dùng {{>}} sẽ lấy lại các dòng mới hơn cursor — chính là những dòng người dùng vừa xem ở trang trước (trùng lặp) — và bỏ sót các dòng cũ hơn.

**Sửa đúng:** đổi {{>}} thành {{<}}:
~~~sql
WHERE (created_at, id) < ('2024-05-01 10:00:00', 99999)
~~~
Quy tắc nhớ nhanh: {{ORDER BY ... DESC}} đi với {{<}}, {{ORDER BY ... ASC}} đi với {{>}}.

**Vì sao so cả bộ (created_at, id):** trong SQL, {{(a, b) < (x, y)}} nghĩa là {{a < x OR (a = x AND b < y)}}. Nhiều đơn có cùng created_at, nên nếu chỉ so {{created_at < ?}} thì các dòng trùng thời điểm với dòng cuối trang sẽ bị bỏ sót. Cột id đóng vai trò tie-breaker (cột phụ để phá thế hoà), phải có mặt cả trong ORDER BY lẫn trong điều kiện WHERE. Index B-tree trên {{(created_at, id)}} cho phép DB nhảy thẳng tới cursor trong O(log n) rồi đọc 20 dòng, không phụ thuộc trang sâu hay nông.`
},
{
  id: 'step-sql-006',
  lesson: 'lesson-sql-002',
  heading: 'Offset pagination: dễ viết, chậm dần',
  type: 'order',
  prompt: 'Offset pagination (phân trang bằng cách bỏ qua OFFSET dòng đầu) với câu ORDER BY created_at DESC, id DESC LIMIT 20 OFFSET 100000 và index trên (created_at, id). Sắp xếp các bước DB phải làm để trả trang thứ 5.001.',
  lines: [
    'Đi theo index B-tree (cấu trúc đã sắp thứ tự) từ phần tử đầu theo hướng created_at DESC, id DESC',
    'Với mỗi entry index khớp, đọc thêm heap (phần lưu dữ liệu bảng) để lấy các cột cần thiết',
    'Đếm và bỏ qua 100.000 dòng đầu tiên — vẫn phải đọc rồi vứt đi chứ không nhảy thẳng tới được',
    'Lấy 20 dòng tiếp theo làm kết quả của trang',
    'Chi phí tăng tuyến tính theo OFFSET: trang càng sâu càng phải đọc nhiều dòng'
  ],
  explain: `**Thứ tự đúng:** duyệt index từ đầu theo thứ tự sắp xếp → với mỗi dòng đọc heap để lấy dữ liệu → đếm và bỏ qua 100.000 dòng → trả 20 dòng kế tiếp → tổng chi phí tỉ lệ với offset + limit.

**Vì sao DB không nhảy thẳng được:** SQL không nói "dòng thứ 100.001", nó nói "sau khi sắp xếp thì bỏ qua 100.000 dòng". Nếu không đếm từ đầu, DB không biết dòng nào đứng ở vị trí đó. Vì vậy trang đầu chỉ đọc 20 dòng, còn trang 5.001 phải đọc 100.020 dòng. Nếu không có index phù hợp, DB còn phải đọc toàn bảng rồi sort, tệ hơn nữa.

**Vì sao đọc heap:** index thường chỉ chứa cột khoá (created_at, id) và con trỏ tới vị trí dòng (TID/ctid trong PostgreSQL). Câu {{SELECT *}} cần thêm cột khác nên mỗi dòng phải quay lại heap, và các lần nhảy đó có thể là random I/O (đọc rải rác). Dù vậy, thứ tự các bước vẫn là: duyệt index trước, bỏ qua offset, rồi mới trả limit dòng. Cách sửa gốc là keyset pagination: lấy khoá dòng cuối trang trước làm cursor và dùng index để nhảy thẳng tới đó thay vì đếm bỏ qua.`
},
{
  id: 'step-sql-007',
  lesson: 'lesson-sql-003',
  heading: 'Window function khác GROUP BY ở đâu',
  type: 'order',
  prompt: 'Window function (hàm cửa sổ: tính giá trị trên một tập dòng liên quan nhưng giữ nguyên từng dòng) được tính ở bước nào trong câu SELECT. Sắp xếp các bước theo đúng thứ tự thực thi logic của SQL để thấy vì sao không thể lọc alias của window function ngay trong WHERE.',
  lines: [
    'FROM và JOIN: đọc dữ liệu các bảng và ghép chúng lại',
    'WHERE: lọc bớt từng dòng trước khi tính toán nhóm',
    'GROUP BY và HAVING: gộp nhóm và lọc nhóm (nếu câu có, lúc này các dòng đã bị gộp lại)',
    'Window function trong OVER (...): tính trên các dòng còn lại sau WHERE/GROUP BY, mỗi dòng giữ nguyên và được gắn thêm giá trị mới',
    'SELECT: xuất các cột đã tính xong, kể cả cột window function',
    'ORDER BY và LIMIT: sắp xếp kết quả cuối cùng và cắt lấy N dòng'
  ],
  explain: `**Thứ tự đúng:** FROM/JOIN → WHERE → GROUP BY/HAVING → window function (OVER) → SELECT → ORDER BY → LIMIT.

**Vì sao window function nằm sau WHERE và trước LIMIT:** WHERE lọc dữ liệu đầu vào nên phải chạy trước khi tính bất kỳ giá trị nào trên các dòng. GROUP BY gộp dòng thành nhóm; window function được định nghĩa để chạy trên kết quả sau khi nhóm (nếu không có GROUP BY thì trên từng dòng sau WHERE), sau đó ORDER BY cuối cùng mới sắp xếp kết quả đã có cột mới và LIMIT mới cắt dòng. Chính vì window function chạy SAU WHERE mà câu {{SELECT ..., RANK() OVER (...) AS rk FROM t WHERE rk <= 3}} bị lỗi: lúc WHERE chạy thì cột {{rk}} chưa tồn tại. Muốn lọc theo {{rk}} phải bọc query thành subquery hoặc CTE rồi WHERE ở tầng ngoài.

**Khác GROUP BY ra sao:** GROUP BY "nén" 1.000 giao dịch của 10 khách thành 10 dòng tổng. Window function giữ nguyên 1.000 dòng và thêm cho mỗi dòng một cột như số thứ tự trong lịch sử của khách hay số dư lũy kế tới thời điểm đó. Các bước sau window function (ORDER BY, LIMIT) vẫn thấy đủ các dòng nên thứ tự này quan trọng khi giải thích vì sao phải bọc subquery.`
},
{
  id: 'step-sql-008',
  lesson: 'lesson-sql-003',
  heading: 'DB tính window function thế nào',
  type: 'blank',
  prompt: 'Đoạn Java mô phỏng cách PostgreSQL tính window function: sắp dữ liệu một lần theo (partition, order) rồi duyệt qua từng dòng một lần, giữ trạng thái tổng lũy kế. Các partition (nhóm) A và B đã nằm liền nhau. Điền giá trị phải gán lại cho tổng khi sang nhóm mới để kết quả đúng như SQL PARTITION BY.',
  code: `import java.util.*;
class Tx { String customer; int amount; Tx(String c, int a) { customer = c; amount = a; } }
public class Main {
  public static void main(String[] args) {
    List<Tx> rows = List.of(new Tx("A", 100), new Tx("A", 200), new Tx("B", 50));
    String cur = null; int total = 0;
    for (Tx t : rows) {
      if (!t.customer.equals(cur)) { cur = t.customer; total = ___; }
      total += t.amount;
      System.out.println(t.customer + " " + total);
    }
  }
}`,
  blanks: [['0']],
  explain: `**Vì sao phải điền 0:** khi gặp khách mới (customer khác lần trước), phải bắt đầu lại tổng lũy kế từ 0 rồi mới cộng amount của dòng hiện tại. Với các dòng A 100, A 200, B 50 chương trình in ra {{A 100}}, {{A 300}}, {{B 50}}. Nếu quên reset, total đang là 300 sẽ cộng tiếp 50 thành 350 cho khách B — tổng của khách A rò sang khách B, đúng lỗi hay gặp khi tự viết running total bằng vòng lặp. Đây chính là việc SQL làm tự động bằng {{PARTITION BY customer_id}}: DB reset trạng thái khi sang partition mới.

**Cách DB (PostgreSQL) tính:** plan hiện node {{WindowAgg}} nằm trên một node {{Sort}} theo (PARTITION BY, ORDER BY), hoặc trên {{Index Scan}} nếu đã có index đúng thứ tự (ví dụ {{(customer_id, created_at)}}). WindowAgg sau khi có thứ tự chỉ cần duyệt một lần, giữ vài biến trạng thái (số thứ tự, tổng hiện tại) nên phần này là O(n); chi phí chính là bước sort O(n log n) nếu phải sắp. Cách làm này giống đoạn code trên: tìm nhóm mới thì reset, cùng nhóm thì cộng tiếp.`
},
{
  id: 'step-sql-009',
  lesson: 'lesson-sql-003',
  heading: 'DB tính window function thế nào',
  type: 'tapline',
  prompt: 'Đoạn Java tính running total (tổng lũy kế: tổng của dòng hiện tại cộng mọi dòng trước nó) cho dòng thứ i bằng cách gọi runningTotal(a, i). Chương trình in ra kết quả đúng nhưng có một dòng khiến chi phí thành O(n²) khi n lớn. Tìm dòng đó.',
  code: `public class Main {
  static int runningTotal(int[] a, int i) {
    int sum = 0;
    for (int j = 0; j <= i; j++) sum += a[j];
    return sum;
  }
  public static void main(String[] args) {
    int[] a = {10, 20, 30};
    System.out.println(runningTotal(a, 2));
  }
}`,
  bad: [4],
  explain: `**Dòng 4 là dòng sai về hiệu năng:** với mỗi dòng i, vòng lặp {{for (int j = 0; j <= i; j++)}} cộng lại từ đầu mảng tới i. Tổng số phép cộng cho n dòng là 1 + 2 + ... + n = n(n+1)/2, tức O(n²): n = 500.000 dòng tốn khoảng 125 tỉ phép cộng thay vì nửa triệu. Output hiện tại vẫn là 60 (đúng kết quả) nên bug này khó thấy khi dữ liệu nhỏ, nhưng trên dữ liệu lớn sẽ rất chậm.

**Cách đúng giống DB:** duyệt một lần, giữ biến tổng cộng dồn: {{int sum = 0; for (int i = 0; i < a.length; i++) { sum += a[i]; print(sum); }}} — chỉ O(n). PostgreSQL làm đúng tinh thần đó trong node WindowAgg: sắp xếp theo partition/order một lần (O(n log n) nếu chưa có index) rồi duyệt một lượt, mỗi dòng chỉ cộng thêm amount và giữ tổng trong bộ nhớ, không tính lại từ đầu.

**Vì sao chọn dòng 4 chứ không phải dòng khác:** dòng 3 khởi tạo sum = 0 là đúng; dòng 5 trả về sum là đúng; lỗi nằm ở chỗ vòng lặp bắt đầu lại j = 0 cho mỗi i thay vì tận dụng tổng của dòng trước. Đây cũng là lý do SQL window function nhanh hơn nhiều cách self-join/subquery tương quan kiểu O(n²) trên dữ liệu lớn.`
},
{
  id: 'step-sql-010',
  lesson: 'lesson-sql-004',
  heading: 'LAG: nhìn về dòng trước',
  type: 'predict',
  prompt: 'LAG(amount) trong SQL trả giá trị của dòng đứng trước trong cùng nhóm (partition); ở đây chương trình mô phỏng biến prev với dòng đầu coi giá trị trước là 0, giống LAG(amount, 1, 0) (offset 1, mặc định 0). Chương trình in delta = amount hiện tại trừ amount dòng trước. Đoán chuỗi in ra.',
  code: `public class Main {
  public static void main(String[] args) {
    int[] amount = {100, 60, 160};
    int prev = 0;
    StringBuilder sb = new StringBuilder();
    for (int x : amount) {
      sb.append(x - prev).append(" ");
      prev = x;
    }
    System.out.println(sb.toString().trim());
  }
}`,
  options: ['0 -40 100', '100 160 220', '100 -40 100', '100 40 100'],
  answer: 2,
  explain: `**Vì sao đúng là 100 -40 100:** dòng đầu: prev = 0 nên 100 - 0 = 100 (như default 0 của LAG cho dòng đầu partition). Sau đó prev = 100. Dòng 2: 60 - 100 = -40. prev = 60. Dòng 3: 160 - 60 = 100. Ghép lại thành "100 -40 100".

**Vì sao các phương án khác sai:**
- "0 -40 100": lấy nhầm 0 cho dòng đầu thay vì 100 - 0.
- "100 160 220": đây là running total (tổng lũy kế) chứ không phải hiệu so với dòng trước.
- "100 40 100": dùng dấu cộng (60 + 100? hoặc nhầm giá trị tuyệt đối) thay vì phép trừ; chênh lệch là -40 vì giao dịch sau giảm so với giao dịch trước.

**Liên hệ SQL:** {{amount - LAG(amount, 1, 0) OVER (PARTITION BY customer_id ORDER BY tx_date, tx_id)}} cho kết quả tương tự. Nếu không truyền default 0, dòng đầu partition nhận NULL và {{100 - NULL}} có kết quả NULL, nên nhớ default nếu muốn số. Khi đổi sang khách (partition) khác, LAG cũng bắt đầu lại từ dòng đầu của nhóm mới; {{LEAD}} làm ngược lại, nhìn dòng sau.`
},
{
  id: 'step-sql-011',
  lesson: 'lesson-sql-004',
  heading: 'DB tính thế nào (để hiểu chi phí)',
  type: 'order',
  prompt: 'PostgreSQL tính một query có window function như RANK() và SUM() OVER (PARTITION BY customer_id ORDER BY tx_date) theo các bước nào. Sắp xếp đúng trình tự thực thi để hiểu chi phí chính nằm ở bước sort.',
  lines: [
    'Lấy các dòng đầu vào sau WHERE (và sau GROUP BY/HAVING nếu có)',
    'Sắp xếp các dòng theo (customer_id, tx_date): node Sort, hoặc bỏ qua bước sort nếu có Index Scan khớp đúng thứ tự này',
    'WindowAgg duyệt từng dòng một lần, giữ trạng thái rank và tổng cộng dồn của partition hiện tại',
    'Khi customer_id đổi sang khách mới thì reset trạng thái rank và tổng về ban đầu',
    'Gắn giá trị rank/tổng vừa tính lên từng dòng và trả về đủ số dòng bằng dữ liệu đầu vào'
  ],
  explain: `**Thứ tự đúng:** lấy dữ liệu sau WHERE → sắp theo (partition, order) nếu chưa có thứ tự → WindowAgg duyệt một lần và giữ trạng thái → reset khi sang partition mới → gắn kết quả lên từng dòng.

**Vì sao sort đứng trước WindowAgg:** window function cần biết ai đứng trước ai trong từng partition để tính RANK hay cộng dồn. Nếu dữ liệu chưa có thứ tự đó, DB phải sort trước (O(n log n)). Nếu có index B-tree trên {{(customer_id, tx_date, tx_id)}} thì Index Scan đã trả dữ liệu đúng thứ tự, bỏ được bước sort — đây là tối ưu hay dùng thực tế.

**Vì sao WindowAgg chỉ cần duyệt một lần:** sau khi sắp, mỗi dòng chỉ cần trạng thái nhỏ (số thứ tự, rank hiện tại, tổng, giá trị dòng trước) chứ không phải nhìn lại toàn bộ nhóm, nên phần này O(n). Điểm mấu chốt là reset khi đổi partition: quên reset thì tổng/rank của khách trước rò sang khách sau. Khác với GROUP BY, WindowAgg không gộp dòng: đầu ra vẫn có đúng số dòng đầu vào, mỗi dòng được gắn thêm giá trị tính toán.`
},
{
  id: 'step-sql-012',
  lesson: 'lesson-sql-004',
  heading: 'Window function là gì và vì sao cần',
  type: 'tapline',
  prompt: 'Query muốn lấy top 3 giao dịch lớn nhất mỗi khách: tính RANK (hạng, dòng hoà cùng hạng) theo amount giảm dần trong từng khách rồi lọc rk <= 3. PostgreSQL biên dịch không lỗi nhưng khi chạy báo column "rk" does not exist. Tìm dòng sai.',
  code: `SELECT customer_id, tx_id, amount,
       RANK() OVER (PARTITION BY customer_id ORDER BY amount DESC) AS rk
FROM transaction
WHERE rk <= 3;`,
  bad: [4],
  explain: `**Dòng 4 là dòng sai:** {{WHERE rk <= 3}} dùng alias {{rk}} ở cùng cấp với nơi định nghĩa window function. Theo thứ tự thực thi SQL, WHERE chạy trước khi window function được tính (window function tính sau WHERE, GROUP BY, HAVING và trước ORDER BY cuối), nên lúc WHERE chạy cột {{rk}} chưa tồn tại và PostgreSQL báo column "rk" does not exist.

**Cách sửa:** bọc query vào subquery hoặc CTE rồi lọc ở tầng ngoài:
~~~sql
SELECT * FROM (
  SELECT customer_id, tx_id, amount,
         RANK() OVER (PARTITION BY customer_id ORDER BY amount DESC) AS rk
  FROM transaction
) t WHERE rk <= 3;
~~~

**Vì sao window function cần ở đây:** GROUP BY sẽ gộp mất từng giao dịch, còn window function giữ nguyên từng dòng và thêm cột hạng để lọc. Lưu ý về RANK: nếu 5 giao dịch cùng đồng hạng 1 thì cả 5 đều có rk = 1 <= 3 và đều được trả về ("ba mức cao nhất" theo nghĩa mức, không phải đúng 3 dòng). Nếu nghiệp vụ muốn đúng 3 dòng thì dùng ROW_NUMBER và thêm tie-breaker như {{tx_id}} vào ORDER BY để thứ tự khi hoà là xác định.`
},
{
  id: 'step-sql-013',
  lesson: 'lesson-sql-005',
  heading: 'Vì sao thiếu index làm JOIN chậm',
  type: 'predict',
  prompt: 'Nested loop join không có index trên bên inner (bảng được tra ở vòng trong) duyệt toàn bộ inner cho mỗi dòng outer, nên có n × m phép so sánh khoá (n dòng outer, m dòng inner). Có 50.000 đơn orders và 12.000 khách customer. Đoán số phép so sánh chương trình in ra.',
  code: `public class Main {
  public static void main(String[] args) {
    long orders = 50_000L;
    long customers = 12_000L;
    System.out.println(orders * customers);
  }
}`,
  options: ['600000000', '50000', '62000', '12000'],
  answer: 0,
  explain: `**Vì sao đúng là 600000000:** với mỗi dòng của bảng outer (orders, 50.000 dòng), nested loop quét toàn bộ bảng inner (customer, 12.000 dòng) để tìm khách khớp, nên số phép so sánh là {{50.000 × 12.000 = 600.000.000}} (600 triệu), in ra là 600000000.

**Vì sao các phương án khác sai:**
- "50000": chỉ là số dòng outer đọc một lần, quên rằng mỗi dòng đó duyệt lại toàn bộ inner.
- "12000": số dòng inner đọc một lần.
- "62000": là {{n + m}} — chi phí của hash join hoặc merge join khi đã có thứ tự, chứ không phải nested loop không index.

**Cách giảm chi phí:** thêm index B-tree trên cột join phía inner (hoặc để planner chọn hash join/merge join). Với index, mỗi dòng outer chỉ tra cây khoảng {{log2(12000) ≈ 14}} bước, tổng khoảng 50.000 × 14 ≈ 700.000 bước — nhanh hơn khoảng gần 1.000 lần so với 600 triệu. Hash join còn đọc mỗi bảng một lần {n + m = 62.000} nhưng cần thêm bộ nhớ cho bảng băm và chỉ dùng cho join bằng dấu {{=}}. Dấu hiệu thiếu index trong EXPLAIN ANALYZE là node inner có {{Seq Scan}} với {{loops}} rất lớn (ví dụ loops=50000).`
},
{
  id: 'step-sql-014',
  lesson: 'lesson-sql-005',
  heading: 'Đọc EXPLAIN (PostgreSQL) ở mức nhận ra thuật toán',
  type: 'order',
  prompt: 'EXPLAIN ANALYZE là lệnh PostgreSQL chạy thật câu SQL rồi in kế hoạch thực thi kèm số dòng ước lượng và số dòng thời gian thực. Sắp xếp các bước đọc một plan bắt đầu bằng node Hash Join để nhận ra thuật toán và kiểm tra nó có tốt không.',
  lines: [
    'Nhìn node trên cùng: Hash Join cùng dòng Hash Cond (o.customer_id = c.id) → optimizer chọn hash join cho equi-join',
    'Nhìn nhánh ngoài (hiện trước): Seq Scan on orders, rows thực tế khoảng 50000, loops=1 → đây là bên probe, đọc một lần',
    'Nhìn nhánh trong: node Hash bọc Seq Scan on customer, rows thực tế khoảng 12000, loops=1 → đây là bên build bảng băm',
    'Kiểm tra Batches ở node Hash: Batches = 1 nghĩa là bảng băm vừa bộ nhớ, lớn hơn 1 nghĩa là tràn đĩa',
    'So rows ước lượng với actual rows ở từng node: lệch nhiều lần là dấu hiệu thống kê cũ, cần chạy ANALYZE'
  ],
  explain: `**Thứ tự đúng:** đọc node trên cùng và điều kiện Hash Cond trước để biết thuật toán → đọc nhánh ngoài (probe) → đọc nhánh trong có node Hash (build) → kiểm tra Batches xem bảng băm có vừa RAM không → đối chiếu rows ước lượng với actual rows.

**Vì sao đọc theo thứ tự đó:** tên node cho biết thuật toán (Hash Join, Nested Loop, Merge Join); Hash Cond cho biết đây là equi-join (so bằng dấu =). Trong plan PostgreSQL, nhánh hiện trước của Hash Join thường là bên probe (thường lớn hơn), nhánh sau có node Hash là bên build (bên nhỏ hơn được băm vào bộ nhớ). {{loops=1}} ở cả hai nhánh nghĩa là mỗi bảng chỉ đọc đúng một lần — dấu hiệu tốt, khác với nested loop có inner {{Seq Scan}} và {{loops=50000}} (bảng inner bị quét lặp lại 50.000 lần).

**Kiểm tra chất lượng:** Batches > 1 trên node Hash nghĩa là bảng băm không vừa giới hạn bộ nhớ (work_mem), dữ liệu bị chia batch ghi tạm ra đĩa và chậm hơn. Ngoài ra hãy so {{rows}} ước lượng với actual rows: lệch trên 10 lần cho thấy planner hiểu sai dữ liệu, thường do thống kê cũ sau đợt import lớn → chạy ANALYZE. Nếu plan hiện Nested Loop, hãy kiểm tra inner là Index Scan hay Seq Scan để biết có thiếu index trên khoá join hay không.`
},
{
  id: 'step-sql-015',
  lesson: 'lesson-sql-005',
  heading: 'Hash join',
  type: 'blank',
  prompt: 'EXPLAIN ANALYZE cho node Hash có Batches: 8, nghĩa là bảng băm (hash table dùng để tra khoá join) không đủ chỗ trong bộ nhớ nên PostgreSQL chia thành 8 batch ghi tạm ra đĩa. Điền tham số cấu hình để tăng giới hạn bộ nhớ cho riêng session/query này, không đổi toàn cục: SET LOCAL ___ = 256MB.',
  code: `-- EXPLAIN cho thấy node Hash có Batches: 8: bảng băm đã tràn đĩa
-- Muốn tăng giới hạn bộ nhớ cho RIÊNG query này (SET LOCAL chỉ có tác dụng trong transaction hiện tại):
SET LOCAL ___ = '256MB';`,
  blanks: [['work_mem']],
  explain: `**Vì sao điền work_mem:** PostgreSQL dùng {{work_mem}} làm giới hạn bộ nhớ cho mỗi thao tác sort hoặc hash trong một node. Với hash join, ngân sách thực tế là {{work_mem × hash_mem_multiplier}} (mặc định hash_mem_multiplier = 2.0 từ PostgreSQL 15), nên mặc định 4MB cho phép bảng băm khoảng 8MB trước khi tràn. Khi vượt giới hạn, node Hash chia dữ liệu thành nhiều batch, ghi tạm ra đĩa rồi xử lý từng batch — đó là lý do Batches: 8 chậm hơn nhiều so với Batches: 1.

**Vì sao dùng SET LOCAL:** SET LOCAL chỉ tác dụng trong transaction hiện tại; đặt {{SET LOCAL work_mem = '256MB'}} ngay trước query nặng rồi kết thúc transaction là hết. Không tăng globally (trong postgresql.conf hay ALTER SYSTEM) bừa bãi vì mỗi connection có thể dùng tới mức đó cho mỗi node sort/hash cùng lúc; 200 kết nối × 256MB có thể làm cạn RAM của server.

**Kiểm tra lại:** chạy EXPLAIN ANALYZE sau khi tăng, Batches phải về 1. Nếu bảng băm vẫn tràn vì dữ liệu quá lớn, cân nhắc hash join không phải lựa chọn tốt hoặc lọc bớt dữ liệu trước khi join.`
},
{
  id: 'step-sql-016',
  lesson: 'lesson-sql-006',
  heading: 'Vì sao reader không chặn writer (và cái giá phải trả)',
  type: 'predict',
  prompt: 'MVCC (Multi-Version Concurrency Control) giữ nhiều phiên bản của một dòng: reader (câu SELECT) đọc theo snapshot — ảnh chụp dữ liệu tại thời điểm nó bắt đầu — còn writer (INSERT/UPDATE/DELETE) tạo phiên bản mới. Chương trình mô phỏng reader đã chụp snapshot trước khi writer tạo phiên bản mới và commit. Đoán output.',
  code: `public class Main {
  public static void main(String[] args) {
    int committed = 100;
    int newVersion = 50;
    int snapshot = committed;
    committed = newVersion;
    System.out.println(snapshot + " " + committed);
  }
}`,
  options: ['100 100', '100 50', '50 50', '50 100'],
  answer: 1,
  explain: `**Vì sao đúng là 100 50:** reader chụp {{snapshot = committed}} khi giá trị còn là 100, nên dù writer sau đó ghi phiên bản mới 50 và commit (committed = 50), reader vẫn đọc đúng snapshot của mình là 100. Giá trị hiện tại sau commit là 50. Output thể hiện đúng ý tưởng MVCC: reader đọc bản cũ 100, writer ghi bản mới 50, hai bên không phải chờ nhau.

**Vì sao các phương án khác sai:**
- "100 100": cho rằng commit của writer không có tác dụng hoặc writer chưa ghi — nhưng dòng {{committed = newVersion}} đã chạy xong.
- "50 50": cho rằng reader đọc dữ liệu "sống" mới nhất, tức reader phải chờ writer hoặc thấy phiên bản chưa commit — đó là cơ chế lock-based không phải snapshot MVCC.
- "50 100": thứ tự ngược lại không thể xảy ra vì snapshot được lấy trước khi gán lại committed.

**Cái giá của MVCC:** PostgreSQL không ghi đè phiên bản cũ ngay mà tạo phiên bản mới trong bảng (UPDATE = thêm bản mới, đánh dấu bản cũ chết); phiên bản cũ còn tồn tại chừng nào còn snapshot cần nó. Vì vậy cần VACUUM (autovacuum) dọn các tuple chết; nếu UPDATE nhiều mà autovacuum theo không kịp, bảng phình to (bloat) và hiệu năng giảm.`
},
{
  id: 'step-sql-017',
  lesson: 'lesson-sql-006',
  heading: 'Snapshot và isolation level (PostgreSQL 15)',
  type: 'blank',
  prompt: 'Điền isolation level (mức cô lập — quyết định một transaction thấy dữ liệu đang được transaction khác sửa ở mức nào) để hai câu SELECT dưới đây thấy cùng một snapshot dù transaction khác vừa commit ở giữa; chọn mức ngay trên READ COMMITTED, chưa cần cơ chế phát hiện xung đột như SERIALIZABLE.',
  code: `BEGIN ISOLATION LEVEL ___;
-- Hai SELECT dưới đây phải thấy cùng một snapshot dù transaction khác vừa commit ở giữa
SELECT balance FROM account WHERE id = 1;
SELECT balance FROM account WHERE id = 1;
COMMIT;`,
  blanks: [['REPEATABLE READ']],
  explain: `**Vì sao đúng là REPEATABLE READ:** ở mức này PostgreSQL cố định snapshot từ câu lệnh đầu tiên của transaction; mọi SELECT sau đó nhìn thấy cùng tập phiên bản dữ liệu (trừ thay đổi do chính transaction đó tạo), nên hai lần SELECT trả cùng kết quả và không bị non-repeatable read (đọc lại cùng điều kiện nhưng kết quả khác). PostgreSQL cũng không cho thấy phantom read (dòng mới xuất hiện giữa hai lần đọc) theo nghĩa snapshot.

**Vì sao không phải READ COMMITTED:** mặc định của PostgreSQL lấy snapshot MỚI cho từng câu lệnh SELECT, nên nếu transaction khác commit ở giữa thì câu thứ hai có thể thấy số dư khác câu thứ nhất — đúng hiện tượng non-repeatable read mà yêu cầu muốn tránh.

**Vì sao không cần SERIALIZABLE:** mức chặt nhất này dùng kỹ thuật SSI (Serializable Snapshot Isolation) để đảm bảo kết quả như chạy tuần tự và có thể abort transaction với lỗi {{serialization_failure}} (SQLSTATE 40001), buộc ứng dụng retry. Ở REPEATABLE READ, PostgreSQL vẫn có thể xảy ra write skew (hai transaction cùng đọc trạng thái hợp lệ rồi ghi làm tổng thể sai) nên với logic nhạy cảm cần cân nhắc SERIALIZABLE + retry hoặc SELECT FOR UPDATE.`
},
{
  id: 'step-sql-018',
  lesson: 'lesson-sql-006',
  heading: 'MVCC là gì',
  type: 'tapline',
  prompt: 'Script cấu hình cho bảng transaction bị UPDATE rất nhiều mỗi ngày. Sau vài tuần bảng phình to (bloat), query chậm dần và index-only scan kém hiệu quả. Tìm dòng cấu hình gây ra vấn đề.',
  code: `-- Bảng transaction cập nhật rất nhiều mỗi ngày
ALTER TABLE transaction SET (autovacuum_enabled = false);
-- Sau vài tuần: bảng phình to, index-only scan chậm dần
SELECT count(*) FROM transaction;`,
  bad: [2],
  explain: `**Dòng 2 là dòng sai:** {{autovacuum_enabled = false}} tắt autovacuum cho riêng bảng này. Với MVCC, mỗi lần UPDATE PostgreSQL không ghi đè tại chỗ mà tạo phiên bản mới và để lại phiên bản cũ gọi là dead tuple (tuple chết) chờ được dọn. Chỉ có VACUUM (và autovacuum chạy nền) mới thu hồi không gian của các dead tuple đó và cập nhật visibility map.

**Hậu quả khi tắt:** dead tuple chất đống làm bảng phình to (bloat), phải đọc nhiều page hơn cho cùng lượng dữ liệu, index phình theo; visibility map cũ khiến index-only scan phải quay lại heap kiểm tra từng dòng nên mất lợi thế. Đây là cái giá phải trả của MVCC mà bài học nhắc tới.

**Cách đúng:** giữ autovacuum bật (mặc định), nếu bảng UPDATE rất nhiều thì tuning các tham số như autovacuum_vacuum_scale_factor thấp hơn cho bảng đó để autovacuum chạy thường xuyên hơn, hoặc chạy VACUUM (ANALYZE) thủ công sau các đợt cập nhật lớn. Dòng 4 chỉ là câu SELECT đếm để quan sát, không gây vấn đề.`
},
{
  id: 'step-sql-019',
  lesson: 'lesson-sql-006',
  heading: 'Transaction là gì (và vì sao isolation quan trọng)',
  type: 'order',
  prompt: 'Transaction (giao dịch) là nhóm câu lệnh chạy như một đơn vị: hoặc tất cả thành công và commit, hoặc tất cả thất bại và rollback. Sắp xếp các bước của transaction chuyển 100.000 đồng từ tài khoản A sang B, có xử lý khi gặp deadlock.',
  lines: [
    'Ứng dụng gửi BEGIN để mở transaction',
    'Trừ 100.000 ở tài khoản A: UPDATE account SET balance = balance - 100000 WHERE id = A',
    'Cộng 100.000 vào tài khoản B trong cùng transaction: UPDATE account SET balance = balance + 100000 WHERE id = B',
    'Kiểm tra ràng buộc (ví dụ số dư không âm); nếu hợp lệ thì COMMIT để lưu cả hai thay đổi cùng lúc',
    'Nếu có lỗi hoặc PostgreSQL abort vì deadlock (SQLSTATE 40P01) thì ROLLBACK và ứng dụng retry lại toàn bộ transaction với backoff'
  ],
  explain: `**Thứ tự đúng:** BEGIN → trừ tiền A → cộng tiền B → kiểm tra ràng buộc rồi COMMIT nếu thành công → nếu lỗi/deadlock thì ROLLBACK và retry cả transaction.

**Vì sao đúng thứ tự đó:** hai lệnh UPDATE phải nằm chung một transaction để có tính atomicity (tất cả hoặc không gì): nếu chỉ trừ A mà chưa cộng B thì tiền "mất". COMMIT chỉ gọi sau khi cả hai lệnh và kiểm tra ràng buộc xong. ROLLBACK phải hoàn tác cả hai nếu có lỗi giữa chừng, nên không thể commit từng lệnh rời rạc.

**Liên hệ deadlock và isolation:** deadlock xảy ra khi T1 giữ lock A chờ lock B còn T2 giữ lock B chờ lock A tạo vòng chờ; PostgreSQL phát hiện chu trình, chọn một transaction làm victim và abort với SQLSTATE {{40P01}}. Ứng dụng phải bắt lỗi này rồi retry toàn bộ transaction, không retry mù mọi lỗi SQL (ví dụ lỗi unique constraint 23505 không tự hết khi retry). Để giảm deadlock, luôn cập nhật tài khoản theo thứ tự cố định (ví dụ id nhỏ trước), giữ transaction ngắn. Isolation level (mức cô lập) quyết định transaction thấy dữ liệu người khác đang sửa ra sao; ở mức REPEATABLE READ/SERIALIZABLE có thể gặp lỗi 40001 cũng cần retry.`
},
{
  id: 'step-sql-020',
  lesson: 'lesson-sql-007',
  heading: 'B-tree index là gì',
  type: 'predict',
  prompt: 'Index B-tree (cây tìm kiếm cân bằng, mỗi node chứa nhiều khoá — fanout càng lớn cây càng nông) là loại index mặc định của PostgreSQL. Với 1.000.000 dòng và fanout 200 (mỗi tầng nhân số khoá chứa được lên 200 lần), đoán số tầng cây (biến levels) chương trình tính ra.',
  code: `public class Main {
  public static void main(String[] args) {
    long rows = 1_000_000L;
    int fanout = 200;
    int levels = 0;
    long cap = 1;
    while (cap < rows) { cap *= fanout; levels++; }
    System.out.println(levels);
  }
}`,
  options: ['1', '2', '3', '4'],
  answer: 2,
  explain: `**Vì sao đúng là 3:** bắt đầu cap = 1 khoá. Sau 1 tầng: 1 × 200 = 200. Sau 2 tầng: 200 × 200 = 40.000. Sau 3 tầng: 40.000 × 200 = 8.000.000, đã lớn hơn 1.000.000 nên vòng lặp dừng với levels = 3. Một cây B-tree chứa 1 triệu dòng chỉ cao khoảng 3 tầng.

**Vì sao các phương án khác sai:**
- "1" và "2": quá ít, 2 tầng chỉ chứa khoảng 40.000 khoá như cách tính ở trên.
- "4": thừa một tầng, chỉ cần khi số dòng vượt 8 triệu (hoặc fanout nhỏ hơn nhiều).

**Vì sao DB dùng B-tree:** mỗi lần tìm khoá là mỗi tầng so sánh để chọn nhánh, nên chi phí khoảng O(log n) (ở đây log cơ số 200), thực tế thường 2–4 lần đọc page. Root và các tầng trên nhỏ nên hay nằm sẵn trong bộ nhớ đệm (buffer cache). Vì vậy tìm một dòng theo khoá chính trong bảng hàng triệu dòng rất nhanh; còn Seq Scan (đọc tuần tự cả bảng) phải đọc toàn bộ các page. B-tree phù hợp cho so sánh bằng, khoảng giá trị (range), ORDER BY và nhiều truy vấn phổ biến.`
},
{
  id: 'step-sql-021',
  lesson: 'lesson-sql-007',
  heading: 'Từ index tới dữ liệu thật (vì sao đôi khi vẫn chậm)',
  type: 'order',
  prompt: 'Sắp xếp các bước PostgreSQL thực hiện một truy vấn dùng index scan: tìm dòng theo index B-tree rồi lấy dữ liệu thật từ heap (phần lưu dữ liệu của bảng). Thứ tự này giải thích vì sao SELECT nhiều dòng qua index đôi khi vẫn chậm.',
  lines: [
    'Planner đọc điều kiện WHERE và ước lượng số dòng khớp để quyết định có dùng index hay không',
    'Nếu chọn index scan: đi từ root xuống leaf của B-tree theo khoá cần tìm, mất khoảng O(log n) bước',
    'Leaf trả về TID/ctid (định danh vị trí dòng trong heap) cho từng dòng khớp',
    'DB đọc heap theo từng TID để lấy các cột còn thiếu — nhiều dòng khớp thì đây là đọc rải rác (random I/O)',
    'Nếu số dòng khớp quá lớn, planner có thể chọn Seq Scan vì đọc tuần tự cả bảng còn rẻ hơn'
  ],
  explain: `**Thứ tự đúng:** ước lượng số dòng khớp → tìm leaf trong B-tree O(log n) → nhận TID/ctid → quay lại heap lấy cột cần thiết → nếu quá nhiều dòng khớp thì planner chuyển sang Seq Scan.

**Vì sao phải đọc heap:** index B-tree thường chỉ chứa giá trị cột được đánh index và con trỏ tới dòng thật (TID/ctid — định danh vị trí tuple trong heap). Câu SELECT * hoặc cần cột khác ngoài cột index sẽ phải đọc thêm heap cho từng dòng khớp. Nếu khớp 10.000 dòng, đó là 10.000 lần đọc rải rác ở các vị trí khác nhau (random I/O), có thể chậm hơn đọc tuần tự cả bảng một lần.

**Liên hệ thực tế:** planner dựa trên chi phí ước lượng nên với cột selectvity thấp (ít giá trị khác nhau, ví dụ cột trạng thái chỉ vài giá trị) hoặc bảng nhỏ, nó chọn Seq Scan là hoàn toàn hợp lý. Muốn tránh bước quay lại heap cho query thường chạy, tạo covering index chứa đủ cột cần (ví dụ dùng INCLUDE) để DB trả kết quả chỉ từ index — gọi là index-only scan; nhưng index-only scan vẫn phụ thuộc visibility map được VACUUM cập nhật.`
},
{
  id: 'step-sql-022',
  lesson: 'lesson-sql-007',
  heading: 'B-tree và các loại index khác (PostgreSQL 15)',
  type: 'blank',
  prompt: 'Bảng events 500 triệu dòng, chỉ INSERT liên tục theo thời gian nên giá trị created_at tăng dần khớp thứ tự vật lý trong bảng. Cần loại index rất nhỏ, phù hợp dữ liệu append theo thứ tự như vậy; điền tên loại index vào USING ___ (ví dụ B-tree, hash, GiN, GiST, BRIN).',
  code: `-- Bảng events 500 triệu dòng, chỉ INSERT theo thời gian, created_at tăng theo thứ tự vật lý
-- Cần index rất nhỏ phù hợp loại dữ liệu append theo thứ tự này:
CREATE INDEX idx_events_created ON events USING ___ (created_at);`,
  blanks: [['brin', 'BRIN']],
  explain: `**Vì sao đúng là BRIN:** BRIN (Block Range Index) lưu giá trị nhỏ nhất và lớn nhất của cột trong từng nhóm block (block range) thay vì từng dòng. Với bảng append theo thời gian và created_at tăng dần theo thứ tự vật lý, mỗi block chứa khoảng thời gian hẹp nên BRIN chỉ vài chục KB cho hàng trăm triệu dòng mà vẫn loại được phần lớn block khi lọc theo khoảng created_at. B-tree cho bảng 500 triệu dòng sẽ rất lớn và tốn chi phí ghi.

**Vì sao các loại khác không phù hợp bằng:**
- B-tree: mặc định, tốt cho tìm theo khoá và range nhưng index lớn (phải lưu mọi khoá); vẫn dùng được nhưng không nhỏ như BRIN.
- Hash: chỉ tối ưu cho so sánh bằng {{=}}, không hỗ trợ lọc range theo thời gian như cần ở đây.
- GiN: dùng cho full-text search, jsonb, mảng và toán tử containment.
- GiST: dùng cho dữ liệu hình học (kiểu điểm, đường), range types, tìm gần nhất tuỳ operator class.

**Lưu ý:** BRIN chỉ hiệu quả khi giá trị cột tương quan với thứ tự vật lý của bảng. Nếu created_at bị ghi ngẫu nhiên, mỗi block trộn nhiều khoảng thời gian thì BRIN phải quét nhiều block hơn, lợi ích giảm mạnh.`
},
{
  id: 'step-sql-023',
  lesson: 'lesson-sql-008',
  heading: 'Mô phỏng bằng Java Streams — tư duy SQL trong bộ nhớ',
  type: 'predict',
  prompt: 'Java Streams có groupingBy (gom phần tử theo khoá) và summingInt (cộng giá trị int trong mỗi nhóm), mô phỏng tư duy GROUP BY của SQL. Đoán output khi tính tổng amount theo từng customer.',
  code: `import java.util.*;
import java.util.stream.*;
class Tx { String customer; int amount; Tx(String c, int a) { customer = c; amount = a; } }
public class Main {
  public static void main(String[] args) {
    List<Tx> txs = List.of(new Tx("A", 100), new Tx("B", 50), new Tx("A", 200));
    Map<String, Integer> totals = txs.stream()
        .collect(Collectors.groupingBy(t -> t.customer, Collectors.summingInt(t -> t.amount)));
    System.out.println(totals.get("A") + " " + totals.get("B"));
  }
}`,
  options: ['300 50', '300 200', '250 50', '100 200'],
  answer: 0,
  explain: `**Vì sao đúng là 300 50:** groupingBy chia các giao dịch thành hai nhóm theo customer: nhóm A gồm 100 và 200, nhóm B gồm 50. summingInt cộng amount trong từng nhóm: A = 100 + 200 = 300, B = 50. Print ra "300 50".

**Vì sao các phương án khác sai:**
- "300 200": tổng A đúng nhưng B lấy nhầm giá trị 200 của A thay vì cộng nhóm B.
- "250 50": cộng sai A (100 + 200 không phải 250).
- "100 200": là amount của hai giao dịch cuối/cũ chứ không phải tổng nhóm.

**Tư duy SQL:** đây là dạng tổng hợp như GROUP BY (một dòng kết quả cho mỗi khách, các dòng giao dịch bị gộp). Window function khác ở chỗ giữ nguyên cả 3 dòng giao dịch và thêm cột như tổng lũy kế hay hạng. Khi mô phỏng window function bằng Streams, groupingBy làm bước PARTITION BY (chia nhóm độc lập), sau đó sắp xếp trong từng nhóm rồi duyệt một lần mỗi nhóm để gán hạng/tổng; trạng thái phải được tạo mới cho mỗi nhóm.`
},
{
  id: 'step-sql-024',
  lesson: 'lesson-sql-008',
  heading: 'Mô phỏng bằng Java Streams — tư duy SQL trong bộ nhớ',
  type: 'blank',
  prompt: 'Điền tên collector (hàm gom của Streams) để chia danh sách giao dịch thành Map từng khách → danh sách giao dịch của khách đó, rồi sắp xếp trong từng nhóm theo amount giảm dần.',
  code: `import java.util.*;
import java.util.stream.*;
class Tx { String customer; int amount; Tx(String c, int a) { customer = c; amount = a; } }
public class Main {
  public static void main(String[] args) {
    List<Tx> txs = List.of(new Tx("A", 100), new Tx("B", 50), new Tx("A", 200));
    Map<String, List<Tx>> byCustomer = txs.stream()
        .collect(Collectors.___(t -> t.customer));
    byCustomer.get("A").sort(Comparator.comparingInt((Tx t) -> t.amount).reversed());
    System.out.println(byCustomer.get("A").stream().map(t -> t.amount).collect(Collectors.toList()));
  }
}`,
  blanks: [['groupingBy']],
  explain: `**Vì sao đúng là groupingBy:** {{Collectors.groupingBy(t -> t.customer)}} gom các phần tử theo khoá trả về của hàm lambda, kết quả là {{Map<String, List<Tx>>}} với mỗi khoá là một khách và value là danh sách giao dịch của khách đó. Sau đó danh sách của A được sắp xếp amount giảm dần nên in ra {{[200, 100]}}. Đây là bước tương đương PARTITION BY trong SQL: chia dữ liệu thành các nhóm độc lập trước khi tính hạng hay tổng lũy kế.

**Vì sao không phải collector khác:** {{toMap}} cần hàm gộp khi trùng khoá và không tự tạo List; {{partitioningBy}} chỉ chia hai nhóm true/false theo điều kiện; {{summingInt}} trả về tổng chứ không giữ danh sách để sắp xếp. Muốn tính running total hay RANK trong mỗi nhóm, sau khi groupingBy hãy duyệt từng danh sách riêng (hoặc sort rồi duyệt) và khởi tạo lại biến trạng thái cho mỗi nhóm — giống reset trạng thái khi sang partition mới trong DB.`
},
{
  id: 'step-sql-025',
  lesson: 'lesson-sql-008',
  heading: 'Bài toán: bảng giao dịch cần thêm cột "tính từ các dòng khác"',
  type: 'tapline',
  prompt: 'Đoạn Java cần lấy top 3 giao dịch lớn nhất CỦA MỖI KHÁCH (dữ liệu có hai khách A và B). Chương trình chạy ra A 200, A 100, B 70 — thiếu B 50 dù B cũng có hai giao dịch 50 và 70. Tìm dòng khiến giới hạn 3 bị áp lên toàn bộ danh sách thay vì từng khách.',
  code: `import java.util.*;
import java.util.stream.*;
class Tx { String customer; int amount; Tx(String c, int a) { customer = c; amount = a; } }
public class Main {
  public static void main(String[] args) {
    List<Tx> txs = List.of(new Tx("A", 100), new Tx("B", 50), new Tx("A", 200), new Tx("B", 70));
    List<Tx> top = txs.stream()
        .sorted(Comparator.comparingInt((Tx t) -> t.amount).reversed())
        .limit(3)
        .collect(Collectors.toList());
    top.forEach(t -> System.out.println(t.customer + " " + t.amount));
  }
}`,
  bad: [9],
  explain: `**Dòng 9 là dòng sai:** {{limit(3)}} đặt sau bước sort của toàn bộ stream nên nó lấy 3 dòng lớn nhất trên TOÀN tập dữ liệu: 200 (A), 100 (A), 70 (B), và cắt mất 50 của B. Đó là top 3 toàn cục, không phải top 3 của mỗi khách.

**Cách sửa đúng tinh thần SQL:** trước tiên chia nhóm theo khách (tương đương PARTITION BY customer_id) rồi mới lấy 3 dòng lớn nhất trong từng nhóm:
~~~java
Map<String, List<Tx>> byCustomer = txs.stream()
    .collect(Collectors.groupingBy(t -> t.customer));
byCustomer.values().forEach(g -> g.stream()
    .sorted(Comparator.comparingInt((Tx t) -> t.amount).reversed())
    .limit(3)
    .forEach(t -> System.out.println(t.customer + " " + t.amount)));
~~~
Kết quả sẽ có A 200, A 100, B 70, B 50. Trong SQL cũng vậy: {{RANK() OVER (PARTITION BY customer_id ORDER BY amount DESC)}} rồi lọc ngoài {{WHERE rk <= 3}}; nếu lấy LIMIT 3 khi chưa phân vùng thì chỉ còn top 3 toàn bảng. Đây cũng là cái bẫy hay gặp khi đặt LIMIT vào subquery tính ROW_NUMBER: nó cắt dữ liệu trước khi xếp hạng từng nhóm.`
},
{
  id: 'step-sql-026',
  lesson: 'lesson-sql-009',
  heading: 'Keyset pagination (seek method): nhớ "mốc cuối" thay vì đếm lại',
  type: 'order',
  prompt: 'Keyset pagination (phân trang theo khóa/seek method) với ORDER BY created_at DESC, id DESC và index B-tree trên (created_at, id). Sắp xếp lại các bước lấy trang sau từ cursor là khóa của dòng cuối trang trước.',
  lines: [
    'Client gửi cursor = (created_at, id) của dòng cuối trang trước, hoặc không cursor cho trang đầu',
    'DB đi xuống index B-tree trên (created_at, id) tới vị trí cursor trong O(log n) — logarit, rất nhanh',
    'DB đọc tiếp đúng LIMIT 20 dòng đứng sau cursor theo ORDER BY created_at DESC, id DESC',
    'Trả 20 dòng; nếu fewer than 20 thì hết dữ liệu và client dừng (hoặc dùng hasMore)',
    'Cursor cho trang sau là khóa (created_at, id) của dòng cuối trong kết quả vừa trả'
  ],
  explain: `**Thứ tự đúng:** tạo cursor ở trang đầu/lần đầu → tìm vị trí cursor bằng B-tree → đọc đúng LIMIT dòng sau cursor → trả trang và cập nhật cursor cho lần sau → lặp theo lịch sử hoặc stop khi hết dữ liệu.

**Vì sao phải tìm vị trí trước khi đọc:** OFFSET phải đếm bỏ qua N dòng từ đầu, nên chi phí tăng theo OFFSET. Keyset có một mốc giá trị cụ thể nên DB nhảy thẳng tới mốc trong index B-tree (O(log n)) rồi đọc tuần tự 20 dòng; trang 1 và trang 5.000 tốn gần như nhau.

**Vì sao cursor là (created_at, id) chứ không chỉ created_at:** nhiều đơn có cùng thời điểm; chỉ so created_at sẽ bỏ sót hoặc lặp dòng hòa. ID duy nhất làm cặp khóa xác định một vị trí. Hướng so sánh phải khớp ORDER BY DESC, nên dùng dấu < với tuple. Nếu thiếu id hoặc sai chiều, trang sau sẽ trùng hoặc sót dòng.`
},
{
  id: 'step-sql-027',
  lesson: 'lesson-sql-009',
  heading: 'Mô phỏng trên List đã sắp xếp bằng Java',
  type: 'tapline',
  prompt: 'Java binary search tìm vị trí chèn (index đầu tiên có khoá >= target) trên list đã sắp. Với target lớn hơn mọi khoá chương trình in ra ArrayIndexOutOfBoundsException. Tìm dòng thiếu kiểm tra biên.',
  code: `public class Main {
  public static void main(String[] args) {
    int[] keys = {100, 200, 300, 400, 500};
    int lo = 0, hi = keys.length;
    int target = 600;
    while (lo < hi) {
      int mid = (lo + hi) / 2;
      if (keys[mid] < target) lo = mid + 1;
      else hi = mid;
    }
    System.out.println(keys[lo]);
  }
}`,
  bad: [11],
  explain: `**Dòng 11 là dòng sai:** sau vòng lặp, khi target = 600 lớn hơn mọi khoá, binary search trả lo = keys.length = 5 (vị trí chèn cuối), rồi keys[5] truy cập ngoài mảng và ném ArrayIndexOutOfBoundsException. Thuật toán tìm đúng vị trí chèn, nhưng chưa kiểm tra xem vị trí đó có nằm trong khoảng [0, keys.length] hay không.

**Cách sửa:** sau vòng lặp, kiểm tra trước khi in:
~~~java
if (lo == keys.length) {
  System.out.println("no more rows");
} else {
  System.out.println(keys[lo]);
}
~~~
Trên production, "không có dòng nào đứng sau cursor" chính là dấu hiệu hết trang; client phải dừng thay vì truy cập phần tử cursor tiếp.

**Vì sao dòng khác không sai:** dòng 4 khởi tạo lo = 0, hi = keys.length là quy ước tìm vị trí chèn; dòng 8-9 điều kiện nhị phân đúng (nếu keys[mid] < target thì đáp án sau mid, ngược lại bao gồm mid). Chỉ thiếu lớp kiểm tra kết quả.`
},
{
  id: 'step-sql-028',
  lesson: 'lesson-sql-009',
  heading: 'Ví dụ đời thực',
  type: 'blank',
  prompt: 'Điền cột đầu của index để keyset pagination trên lịch sử giao dịch của một tài khoản lọc theo account_id và sắp created_at DESC, id DESC.',
  code: `-- Truy vấn keyset: lọc theo account_id và lấy trang sau theo created_at DESC, id DESC
SELECT id, created_at, amount
FROM orders
WHERE account_id = 42
  AND (created_at, id) < (:last_created_at, :last_id)
ORDER BY created_at DESC, id DESC
LIMIT 20;

-- Index khớp đúng điều kiện lọc + thứ tự sắp xếp, điền các cột:
CREATE INDEX idx_orders_cursor ON orders (___, created_at DESC, id DESC);`,
  blanks: [['account_id']],
  explain: `**Vì sao điền account_id:** truy vấn có điều kiện equality {{account_id = 42}} trước, rồi range/cursor trên (created_at, id). Index phải bắt đầu bằng cột dùng equality để DB nhảy thẳng vào nhóm của tài khoản 42; nếu index chỉ là (created_at, id), PostgreSQL phải duyệt toàn bộ index và lọc account_id, rất chậm trên bảng lớn. Thứ tự sau account_id là created_at DESC, id DESC để khớp ORDER BY và điều kiện cursor, giúp đọc tiếp 20 dòng sau mốc.

**Vì sao các cột khác không thay thế:** nếu đặt created_at trước, mỗi tài khoản vẫn phải scan index rồi lọc; nếu bỏ id, không có tie-breaker và điều kiện tuple không xác định vị trí khi trùng created_at. Index này cũng phục vụ truy vấn danh sách đơn của một tài khoản theo thời gian, không chỉ keyset.`
},
{
  id: 'step-sql-029',
  lesson: 'lesson-sql-010',
  heading: 'Vì sao thiếu index làm JOIN chậm',
  type: 'predict',
  prompt: 'Nested loop join không có index trên bên inner duyệt toàn bộ inner cho mỗi dòng outer: n × m phép so sánh. Hash join equi-join đọc mỗi bên một lần: n + m. Với outer = 1.000 và inner = 5.000, chương trình in ra hai con số đó theo thứ tự n*m rồi n+m. Đoán output.',
  code: `public class Main {
  public static void main(String[] args) {
    long outer = 1000;
    long inner = 5000;
    System.out.println(outer * inner);
    System.out.println(outer + inner);
  }
}`,
  options: ['5000000 6000000', '6000 5000000', '5000000 6000', '500000000 6000'],
  answer: 2,
  explain: `**Vì sao đúng là 5000000 6000:** outer × inner = 1000 × 5000 = 5.000.000 cho nested loop không index; outer + inner = 1000 + 5000 = 6.000 cho hash join. Chương trình in dòng 1 là 5000000, dòng 2 là 6000.

**Vì sao các phương án khác sai:**
- "5000000 6000000": dòng 2 sai vì cộng thay vì nhân; hash join không nhân hai kích thước.
- "6000 5000000": hai con số bị đảo, không theo thứ tự in của chương trình.
- "500000000 6000": 500 triệu là 1000 × 500.000, không phải 1000 × 5.000; đây là lỗi bậc thang.

**Liên hệ:** với index trên inner, nested loop chỉ tốn khoảng n × log2(m) = 1000 × 12 ≈ 12.000 bước, nhanh hơn 5 triệu nhiều lần; hash join vẫn n + m nhưng cần bảng băm và chỉ dùng cho equi-join. Dấu hiệu thiếu index trong EXPLAIN ANALYZE là inner Seq Scan với loops lớn.`
},
{
  id: 'step-sql-030',
  lesson: 'lesson-sql-010',
  heading: 'Merge Join',
  type: 'order',
  prompt: 'Merge join (join hai bảng đã sắp xếp theo khoá nối) dùng hai con trỏ trộn hai danh sách đã sắp. Sắp xếp lại các bước PostgreSQL thực hiện cho equi-join bằng dấu =.',
  lines: [
    'Cả hai bảng đã được sắp xếp theo cột khoá join (nhờ index B-tree hoặc một bước sort trước đó)',
    'Dùng hai con trỏ, một cho từng bảng, bắt đầu từ dòng đầu của mỗi bảng',
    'So sánh khoá join: khoá nhỏ hơn thì tiến con trỏ của bảng đó',
    'Khi khoá bằng nhau, phát hết các dòng khớp (kể cả nhiều dòng cùng khoá) rồi tiến cả hai con trỏ',
    'Lặp đến khi một bảng hết; dòng còn lại ở bảng kia không khớp được nữa nên dừng',
    'Chi phí O(n + m) nếu đã có thứ tự, cộng O(n log n) nếu phải sort trước; chỉ dùng cho equi-join bằng ='
  ],
  explain: `**Thứ tự đúng:** đảm bảo cả hai bên có thứ tự theo khoá join → đặt hai con trỏ ở đầu → so sánh khoá và tiến bên nhỏ hơn → khi bằng nhau, xuất toàn bộ cặp khớp rồi tiến cả hai → dừng khi một bảng hết → tổng chi phí O(n + m) (nhân với chi phí sort nếu có).

**Vì sao phải có thứ tự trước:** merge join giống merge sort: nó chỉ tiến một chiều trên hai dãy đã sắp, không quay lại. Nếu một bên chưa sắp, DB phải sort (O(n log n)) hoặc dùng thuật toán khác. Vì chỉ so sánh bằng = nên merge join không hỗ trợ điều kiện nối không đẳng thức như BETWEEN hoặc >.

**Vì sao phát hết các dòng cùng khoá:** nếu bảng có nhiều dòng cùng khoá join, mỗi dòng bên này phải khớp với tất cả dòng cùng khoá bên kia; bỏ sót sẽ mất cặp kết quả. Vì vậy khi khoá bằng nhau phải xử lý cả nhóm, không chỉ một cặp.`
},
{
  id: 'step-sql-031',
  lesson: 'lesson-sql-010',
  heading: 'Null key không khớp trong equi-join (ngữ nghĩa SQL)',
  type: 'blank',
  prompt: 'Điền toán tử join để coi NULL = NULL là đúng (NULL-safe join) trong PostgreSQL, trong khi join thường bỏ qua dòng có khoá NULL.',
  code: `-- Join thường: dòng có NULL ở customer_id KHÔNG khớp, vì NULL = NULL là UNKNOWN chứ không phải TRUE
SELECT o.id, c.name
FROM orders o
JOIN customer c ON o.customer_id = c.id;

-- Muốn join NULL-safe trong PostgreSQL (coi NULL = NULL là đúng):
SELECT o.id, c.name
FROM orders o
JOIN customer c ON o.customer_id ___ c.id;`,
  blanks: [['IS NOT DISTINCT FROM']],
  explain: `**Vì sao điền IS NOT DISTINCT FROM:** trong SQL, NULL là "không biết", nên {{NULL = NULL}} trả về UNKNOWN (không phải TRUE). Vì vậy join bằng {{=}} bỏ qua mọi dòng có khoá NULL, kể cả cả hai bên đều NULL. {{IS NOT DISTINCT FROM}} là toán tử so sánh coi hai NULL là giống nhau (NULL-safe equality), nên dòng NULL = NULL sẽ khớp.

**Vì sao không dùng {{=}}:** ngữ nghĩa chuẩn của equi-join là UNKNOWN không được coi là khớp; đây là hành vi bắt buộc, không phải lỗi. Nếu cần giữ dòng NULL, có thể dùng {{IS NOT DISTINCT FROM}} (PostgreSQL và nhiều CSDL theo SQL standard) hoặc chuẩn hoá giá trị (ví dụ COALESCE(khoá, giá trị duy nhất)) nhưng phải chắc giá trị không đụng tới dữ liệu thật.

**Lưu ý:** {{IS DISTINCT FROM}} là bản phủ định. Với {{NOT IN}}, một NULL trong danh sách làm kết quả UNKNOWN, một bẫy hay gặp khác.`
},
{
  id: 'step-sql-032',
  lesson: 'lesson-sql-011',
  heading: 'Mô phỏng bằng Java TreeMap: thấy con số chênh lệch đó',
  type: 'predict',
  prompt: 'Mô hình số liệu: bảng 1.000.000 dòng, mỗi trang 20 dòng, trang 5.001. Code tính số entry phải đọc cho OFFSET (offset + limit) và cho keyset (limit + 20 bước tìm mốc trong B-tree). Đoán output.',
  code: `public class Main {
  public static void main(String[] args) {
    int page = 5001;
    int pageSize = 20;
    int offset = (page - 1) * pageSize;
    int offsetReads = offset + pageSize;
    int logN = 20;
    int keysetReads = pageSize + logN;
    System.out.println(offsetReads + " " + keysetReads);
  }
}`,
  options: ['100000 20', '100020 20', '100040 40', '100020 40'],
  answer: 3,
  explain: `**Vì sao đúng là 100020 40:** offset = (5001 - 1) × 20 = 5000 × 20 = 100.000; OFFSET phải đọc offset dòng rồi thêm limit 20 dòng nên 100.020 entry. Keyset chỉ đọc limit 20 dòng sau khi tìm vị trí cursor, tốn khoảng log2(1.000.000) ≈ 20 bước (ở đây code cố định 20), nên 20 + 20 = 40.

**Vì sao các phương án khác sai:**
- "100000 20": quên cộng limit vào OFFSET; 100.000 chỉ là số dòng phải bỏ qua, chưa tính 20 dòng trả về.
- "100020 20": đúng số entry OFFSET nhưng bỏ qua chi phí tìm mốc O(log n) của keyset; keyset không chỉ là 20 dòng đọc.
- "100040 40": dùng offset = page × pageSize = 5001 × 20 = 100.020 rồi thêm 20 → 100.040, lỗi off-by-one vì trang 1 phải có offset 0, nên trang 5.001 là (5001-1) × 20.

**Liên hệ:** đây là lý do OFFSET tăng tuyến tính theo trang còn keyset gần như không đổi; sai một đơn vị offset cũng có thể làm trang trùng hoặc sót dòng.`
},
{
  id: 'step-sql-033',
  lesson: 'lesson-sql-011',
  heading: 'Offset pagination: quen thuộc nhưng có hai vấn đề',
  type: 'tapline',
  prompt: 'API phân trang dùng số trang tính từ 1 và pageSize = 20. Code in offset của trang 1 nhưng in ra 20, tức là mất 20 dòng đầu. Tìm dòng sai.',
  code: `public class Main {
  public static void main(String[] args) {
    int pageSize = 20;
    int page = 1;
    int totalPages = 500;
    int offset = page * pageSize;
    System.out.println(offset);
    if (page > totalPages) System.out.println("end");
  }
}`,
  bad: [6],
  explain: `**Dòng 6 là dòng sai:** trang API tính từ 1 nên offset của trang 1 phải là 0, công thức đúng là (page - 1) × pageSize. Dùng {{page * pageSize}} cho trang 1 ra 20, làm mất 20 dòng đầu (dòng 1..20) và mọi trang lệch thêm 20 dòng; trang 500 sẽ dùng offset 10.000 thay vì 9.980.

**Cách sửa:** đổi dòng 6 thành {{int offset = (page - 1) * pageSize;}}. Có thể kiểm tra thêm: page 1 → 0, page 2 → 20, page 500 → 9.980, và không cho page < 1.

**Vì sao dòng khác không sai:** pageSize và page là tham số đúng; totalPages chỉ dùng để kiểm tra trang cuối; in ra offset không phải lỗi logic. Lỗi nằm đúng một chỗ là công thức offset khi page bắt đầu từ 1.`
},
{
  id: 'step-sql-034',
  lesson: 'lesson-sql-011',
  heading: 'Ví dụ số liệu minh họa',
  type: 'blank',
  prompt: 'Bảng 1.000.000 dòng, mỗi trang 20 dòng. Điền OFFSET của trang 5.001 (trang tính từ 1) để dùng với LIMIT 20.',
  code: `-- Trang 5.001, mỗi trang 20 dòng, OFFSET đếm từ 0
int page = 5001;
int pageSize = 20;
int offset = ___;`,
  blanks: [['100000', '5000 * 20']],
  explain: `**Vì sao điền 100000:** trang 1 có offset 0, nên trang n có offset (n - 1) × pageSize. Với n = 5001 và pageSize = 20: (5001 - 1) × 20 = 5000 × 20 = 100.000. Truy vấn sẽ đọc 100.000 dòng để bỏ qua rồi trả 20 dòng, tổng 100.020 entry.

**Vì sao chấp nhận cả "5000 * 20":** đó cùng giá trị 100.000, chỉ viết dưới dạng biểu thức; app so sánh sau khi bỏ khoảng trắng và không phân biệt hoa thường, nên cả hai đều đúng. Nếu gõ 5001 * 20 = 100.020 thì sai vì đã cộng nhầm limit vào offset.

**Kiểm tra nhanh:** trang 1 → 0, trang 2 → 20, trang 5.001 → 100.000; OFFSET càng lớn càng tốn, và keyset không cần con số này.`
},
{
  id: 'step-sql-035',
  lesson: 'lesson-sql-012',
  heading: 'Bitmap Index Scan / Bitmap Heap Scan',
  type: 'predict',
  prompt: 'Bitmap scan: index scan tạo bitmap đánh dấu page chứa dòng khớp, rồi bitmap heap scan chỉ đọc những page đó. Code mô phỏng 3 page (100 dòng mỗi page), có 3 dòng khớp ở page 1 và 1 dòng khớp ở page 3, page 2 không khớp. Đoán số page đọc và số row đọc.',
  code: `public class Main {
  public static void main(String[] args) {
    int[] rowsPerPage = {100, 100, 100};
    int[] matches = {3, 0, 1};
    int pages = 0;
    int rowsRead = 0;
    for (int i = 0; i < rowsPerPage.length; i++) {
      if (matches[i] > 0) {
        pages++;
        rowsRead += rowsPerPage[i];
      }
    }
    System.out.println(pages + " " + rowsRead);
  }
}`,
  options: ['2 300', '2 200', '3 200', '1 200'],
  answer: 1,
  explain: `**Vì sao đúng là 2 200:** bitmap đánh dấu page 1 (có 3 dòng khớp) và page 3 (1 dòng khớp), còn page 2 không có dòng khớp nên không nằm trong bitmap. Bitmap heap scan chỉ đọc 2 page, mỗi page 100 dòng, tổng 200 row. Index scan vẫn phải duyệt index để tạo bitmap, nhưng không đọc cả 3 page heap.

**Vì sao các phương án khác sai:**
- "2 300": đọc cả 3 page heap, tức là không dùng bitmap để lọc page; bitmap có ích khi các page khớp rải rác.
- "3 200": đọc đủ 3 page nhưng chỉ cộng row của page khớp, không nhất quán; page 2 không khớp thì không được đọc.
- "1 200": chỉ đếm 1 page, thiếu page 3 có 1 dòng khớp.

**Khi nào bitmap hợp lý:** nhiều điều kiện trên nhiều index, hoặc dòng khớp rải rác trên nhiều page nhưng lượng khớp không quá lớn; bitmap chuyển từ random access theo từng dòng sang đọc page theo thứ tự vật lý. Nếu chỉ khớp rất ít dòng, index scan thường đơn giản hơn; nếu khớp phần lớn bảng, seq scan thường thắng.`
},
{
  id: 'step-sql-036',
  lesson: 'lesson-sql-012',
  heading: 'EXPLAIN ANALYZE cho bạn thấy DB thật sự làm gì',
  type: 'order',
  prompt: 'Quy trình debug một query chậm bằng EXPLAIN ANALYZE. Sắp xếp lại các bước: từ chạy lệnh, đọc kế hoạch, so số dòng ước lượng với thực tế, đến kiểm tra buffer và chọn cách sửa.',
  lines: [
    'Chạy EXPLAIN (ANALYZE, BUFFERS) trên môi trường giống production với dữ liệu đại diện',
    'Xem node trên cùng (root) để biết thuật toán tổng thể: scan, join, aggregate, sort',
    'Đọc node con chạy trước (leaf) để thấy nguồn dữ liệu và loại scan/join thực tế',
    'So rows ước lượng với actual rows và loops với số lần node chạy; lệch nhiều lần là dấu hiệu thống kê sai',
    'Xem Buffers (shared hit/read) và Batches > 1 nếu có hash/sort để biết đọc từ bộ nhớ hay đĩa, tràn bộ nhớ',
    'Chọn gốc rễ để sửa: thêm/sửa index, chạy ANALYZE, viết lại điều kiện, hoặc tăng work_mem cục bộ rồi đo lại'
  ],
  explain: `**Thứ tự đúng:** chạy lệnh có ANALYZE và BUFFERS → xem root để biết thuật toán → đọc leaf để thấy dữ liệu từ đâu → so rows/actual và loops → xem Buffers/Batches → sửa gốc rễ và đo lại.

**Vì sao đọc trước root rồi leaf:** node trên cùng cho biết toàn bộ kế hoạch (ví dụ Hash Join hay Nested Loop), còn node con cho biết từng bảng được quét thế nào. Nếu chỉ nhìn leaf mà không thấy root, có thể bỏ sót việc join bị chọn sai vì ước lượng. Trong plan, node con chạy trước và kết quả truyền lên node cha.

**Vì sao so rows với actual rows:** planner chọn plan theo chi phí ước lượng từ thống kê. Nếu ước lượng sai (thống kê cũ sau import, phân bố lệch), plan có thể rất tệ dù nhìn qua. Lệch trên khoảng 10 lần là manh mối mạnh. Buffers cho biết mức độ đọc từ bộ nhớ đệm vs đĩa; Batches > 1 nghĩa là hash/sort tràn work_mem và ghi tạm ra đĩa.`
},
{
  id: 'step-sql-037',
  lesson: 'lesson-sql-012',
  heading: 'Index Scan và Index Only Scan',
  type: 'tapline',
  prompt: 'Query lọc theo status nhưng bọc cột trong hàm lower(status), nên index trên status không dùng được; query vẫn chạy đúng nhưng chậm. Tìm dòng gây ra.',
  code: `SELECT id, status, amount
FROM orders
WHERE lower(status) = 'paid'
ORDER BY id
LIMIT 20;`,
  bad: [3],
  explain: `**Dòng 3 là dòng sai:** {{lower(status) = 'paid'}} áp dụng hàm lên cột, nên giá trị trong index (lưu status gốc, thường 'PAID') không còn khớp trực tiếp với biểu thức. PostgreSQL không dùng được index trên status cho điều kiện này (trừ khi có expression index trên lower(status)); planner thường phải seq scan hoặc filter sau khi đọc, nên chậm hơn nhiều.

**Cách sửa:** lưu status đã chuẩn hoá (ví dụ lowercase) trong cột và so {{status = 'paid'}}, hoặc tạo expression index {{CREATE INDEX ... ON orders (lower(status))}} nếu không đổi được dữ liệu, hoặc truyền đúng giá trị đã chữ hoa như dữ liệu đang có. Nếu cần index-only scan, mọi cột trong SELECT (id, status, amount) phải nằm trong index, kể cả amount; nếu không, DB vẫn phải fetch heap.

**Vì sao dòng khác không sai:** SELECT và ORDER BY id chỉ là cột/sắp xếp, không làm mất khả năng dùng index trên status; LIMIT 20 không phải nguyên nhân. Vấn đề là biểu thức trên cột trong WHERE.`
},
{
  id: 'step-sql-038',
  lesson: 'lesson-sql-013',
  heading: 'OFFSET pagination: dễ viết nhưng trả giá ở trang sâu',
  type: 'order',
  prompt: 'API lấy trang 500 với LIMIT 20 và OFFSET 9980, index trên (account_id, created_at DESC, id DESC). Sắp xếp lại các bước database phải làm để trả trang này.',
  lines: [
    'Nhận LIMIT 20 và OFFSET 9980 (trang 500, đếm từ trang 1) từ tham số phân trang',
    'Đi theo index B-tree trên (account_id, created_at DESC, id DESC) từ đầu, đúng thứ tự sắp xếp',
    'Với mỗi entry index, đọc heap để lấy id, created_at, amount — vẫn phải duyệt qua 9.980 dòng trước',
    'Bỏ qua 9.980 dòng đầu và trả 20 dòng kế tiếp; chi phí khoảng offset + limit',
    'Kết luận: trang càng sâu càng phải đọc nhiều dòng; keyset sẽ nhảy tới mốc cursor thay vì đếm bỏ qua'
  ],
  explain: `**Thứ tự đúng:** nhận limit/offset → duyệt index theo thứ tự sắp xếp → đọc heap cho từng entry → bỏ qua offset dòng → trả limit dòng → nhận ra chi phí tỉ lệ với offset và so sánh với keyset.

**Vì sao phải duyệt index từ đầu:** OFFSET là "bỏ qua N dòng" theo vị trí, không phải "nhảy tới giá trị". DB không biết dòng thứ 9.981 là dòng nào nếu không đếm/đi qua các dòng trước; index chỉ giúp duyệt nhanh theo thứ tự, không bỏ được bước đếm. Nếu không có index, DB còn phải đọc toàn bảng và sort, tệ hơn.

**Vì sao phải đọc heap:** index thường chỉ chứa cột khoá và con trỏ tới dòng thật (TID/ctid); câu SELECT cần id, created_at, amount nên mỗi dòng phải quay lại heap. Với 9.980 dòng bị bỏ qua, cả chi phí duyệt index lẫn đọc heap đều tăng, nên trang 500 tốn khoảng 10.000 dòng so với 20 dòng của trang 1.`
},
{
  id: 'step-sql-039',
  lesson: 'lesson-sql-013',
  heading: 'Keyset pagination (seek/cursor): neo theo mốc',
  type: 'blank',
  prompt: 'Điền dấu so sánh cho tuple cursor khi ORDER BY created_at DESC, id DESC, để lấy các dòng đứng sau mốc (created_at, id) của dòng cuối trang trước.',
  code: `-- ORDER BY created_at DESC, id DESC; cursor là (last_created_at, last_id) của dòng cuối trang trước
WHERE (created_at, id) ___ (:last_created_at, :last_id)
ORDER BY created_at DESC, id DESC
LIMIT 20;`,
  blanks: [['<']],
  explain: `**Vì sao điền <:** với thứ tự giảm dần, các dòng "đứng sau" mốc có khoá nhỏ hơn: tuple (a,b) < (x,y) nghĩa là a < x hoặc (a = x và b < y). Dùng > sẽ lấy lại các dòng mới hơn cursor (đã xem ở trang trước) và bỏ sót dòng cũ hơn; dùng <= sẽ bao gồm chính cursor và gây lặp dòng.

**Cách viết thay thế:** PostgreSQL hỗ trợ so sánh tuple; DB không hỗ trợ tốt có thể viết tường minh: {{created_at < :last_created_at OR (created_at = :last_created_at AND id < :last_id)}}. Điều kiện này phải khớp cả ORDER BY; nếu sắp ASC thì đổi thành >.

**Vì sao cần cả id:** nhiều đơn cùng created_at; chỉ so created_at sẽ bỏ sót các dòng cùng thời điểm nhưng id nhỏ hơn (đứng sau theo thứ tự desc).`
},
{
  id: 'step-sql-040',
  lesson: 'lesson-sql-013',
  heading: 'Mô phỏng trong Java',
  type: 'tapline',
  prompt: 'Java mô phỏng keyset trên List đã sắp: cursorIndex là chỉ số của dòng cuối trang trước. Code trả về [30, 40] nhưng đúng phải là [40, 50] vì nó trả lại cả dòng cursor. Tìm dòng sai.',
  code: `import java.util.*;
public class Main {
  public static void main(String[] args) {
    List<Integer> rows = List.of(10, 20, 30, 40, 50, 60);
    int cursorIndex = 2;
    int limit = 2;
    List<Integer> page = new ArrayList<>(rows.subList(cursorIndex, cursorIndex + limit));
    System.out.println(page);
  }
}`,
  bad: [7],
  explain: `**Dòng 7 là dòng sai:** cursorIndex = 2 trỏ vào dòng 30, mà 30 đã nằm ở trang trước. Gọi {{subList(cursorIndex, cursorIndex + limit)}} lấy từ 30 nên kết quả [30, 40] lặp lại dòng cursor. Vì cursor là khoá/dòng cuối trang trước, trang tiếp phải bắt đầu từ cursorIndex + 1, tức {{subList(cursorIndex + 1, cursorIndex + 1 + limit)}} → [40, 50].

**Cách sửa:** dùng chỉ số sau cursor, và chặn khi {{cursorIndex + 1 >= rows.size()}} thì trả list rỗng (không có trang tiếp). Nếu dùng khóa (createdAt, id) thay vì chỉ số, phải tìm vị trí đầu tiên "sau" cursor bằng binary search/comparator như bài tập của lesson, không dùng chỉ số cứng.

**Vì sao dòng khác không sai:** rows, cursorIndex, limit là dữ liệu đầu vào đúng; lỗi nằm đúng chỗ chuyển chỉ số cursor sang chỉ số bắt đầu của trang.`
},
{
  id: 'step-sql-041',
  lesson: 'lesson-sql-014',
  heading: 'ROW_NUMBER và RANK: xếp hạng trong từng partition',
  type: 'predict',
  prompt: 'Mô phỏng xếp hạng cho amount = {500, 500, 200}: ROW_NUMBER tăng 1,2,3; RANK cho các dòng bằng nhau cùng hạng và nhảy hạng tiếp theo. Code in "rowNumber rank" từng dòng. Đoán output.',
  code: `public class Main {
  public static void main(String[] args) {
    int[] amount = {500, 500, 200};
    int rowNumber = 0;
    int rank = 1;
    int prev = -1;
    for (int i = 0; i < amount.length; i++) {
      rowNumber++;
      if (i > 0 && amount[i] != prev) rank = i + 1;
      prev = amount[i];
      System.out.println(rowNumber + " " + rank);
    }
  }
}`,
  options: ['1 1 / 2 1 / 3 3', '1 1 / 2 1 / 3 2', '1 1 / 2 2 / 3 3', '1 1 / 2 2 / 3 4'],
  answer: 0,
  explain: `**Vì sao đúng là 1 1 / 2 1 / 3 3:** ROW_NUMBER tăng dần 1, 2, 3 cho mọi dòng. RANK: dòng 1 là hạng 1; dòng 2 bằng 500 nên vẫn hạng 1; dòng 3 là 200, hạng tiếp theo là vị trí 3 (không phải 2) vì hai dòng trước đã chiếm hạng 1. Output đúng là "1 1", "2 1", "3 3".

**Vì sao các phương án khác sai:**
- "1 1 / 2 1 / 3 2": DENSE_RANK (không nhảy hạng), không phải RANK; dense rank của 500,500,200 là 1,1,2.
- "1 1 / 2 2 / 3 3": mỗi dòng đều có hạng riêng, tức ROW_NUMBER mà gọi tên RANK; bỏ qua tie.
- "1 1 / 2 2 / 3 4": vừa tính sai tie vừa nhảy hạng theo cách không chuẩn (sau hạng 1 phải là 3).

**Liên hệ SQL:** {{ROW_NUMBER() OVER (PARTITION BY account_id ORDER BY amount DESC, tx_id)}} cho hạng duy nhất (thêm tx_id để ổn định khi bằng), {{RANK()}} cho cùng hạng khi bằng và nhảy, {{DENSE_RANK()}} không nhảy. Chọn theo nghiệp vụ: đúng 1 dòng → ROW_NUMBER; tất cả dòng ở mức cao nhất → RANK.`
},
{
  id: 'step-sql-042',
  lesson: 'lesson-sql-014',
  heading: 'Window function là gì',
  type: 'order',
  prompt: 'PostgreSQL tính một window function như SUM() OVER (PARTITION BY account_id ORDER BY tx_date). Sắp xếp lại các bước từ dữ liệu nguồn tới dòng đầu ra có thêm cột tính toán.',
  lines: [
    'Đọc dữ liệu nguồn sau FROM/JOIN và các lọc WHERE (nếu có)',
    'Định nghĩa PARTITION BY để chia dữ liệu thành các nhóm độc lập; bỏ qua thì cả bảng là một partition',
    'Định nghĩa ORDER BY trong OVER để xác định thứ tự dòng trong từng partition và frame',
    'DB sắp dữ liệu theo (partition, order) hoặc dùng index khớp, rồi duyệt từng dòng một lần',
    'Tính hàm trên frame của dòng hiện tại (SUM, RANK, LAG...) và gắn kết quả lên đúng dòng, không gộp dòng',
    'Trả về đủ số dòng đầu với thêm cột tính toán; ORDER BY/LIMIT ở tầng ngoài nếu cần sắp/xếp kết quả'
  ],
  explain: `**Thứ tự đúng:** đọc dữ liệu sau FROM/JOIN và WHERE → xác định PARTITION BY và ORDER BY trong OVER → DB sắp theo (partition, order) hoặc dùng index khớp → duyệt một lần và tính trên frame → gắn kết quả lên từng dòng, giữ nguyên số dòng → ORDER BY/LIMIT ở tầng ngoài nếu cần.

**Vì sao phải chia partition trước:** window function không gộp dòng; PARTITION BY làm mỗi tài khoản có "trục" tính toán riêng. Không có PARTITION BY thì cả bảng là một partition, tổng lũy kế sẽ chạy xuyên tài khoản và sai cho sao kê nhiều tài khoản.

**Vì sao ORDER BY và frame quan trọng:** ORDER BY quyết định thứ tự cộng dồn/xếp hạng; frame quy định tính trên những dòng nào so với dòng hiện tại. Nếu chỉ ghi ORDER BY mà không ghi frame, PostgreSQL mặc định dùng RANGE CURRENT ROW và có thể gộp các dòng cùng thời điểm, làm running total nhảy. Với tiền nên ghi rõ ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW và thêm cột tie-breaker như tx_id.`
},
{
  id: 'step-sql-043',
  lesson: 'lesson-sql-014',
  heading: 'Ví dụ đời thực',
  type: 'blank',
  prompt: 'Bảng bank_txn cần index khớp PARTITION BY account_id và ORDER BY tx_date, tx_id để DB không phải sort. Điền cột đầu của index.',
  code: `-- Bảng bank_txn, index khớp PARTITION BY account_id và ORDER BY tx_date, tx_id
CREATE INDEX idx_txn_account_time ON bank_txn (___, tx_date, tx_id);`,
  blanks: [['account_id']],
  explain: `**Vì sao điền account_id:** PARTITION BY account_id chia báo cáo theo từng tài khoản, và ORDER BY tx_date, tx_id định thứ tự trong từng partition. Index phải bắt đầu bằng account_id để DB nhảy thẳng vào từng nhóm rồi đọc theo thứ tự (tx_date, tx_id), tránh bước sort toàn bảng. Nếu index chỉ là (tx_date, tx_id), DB phải sort dữ liệu của mọi tài khoản rồi mới tính window, tốn O(n log n) và có thể tốn bộ nhớ.

**Vì sao cần tx_id cuối:** thêm cột duy nhất làm thứ tự xác định khi nhiều giao dịch cùng tx_date, giúp running balance và ROW_NUMBER/LAG không phụ thuộc thứ tự vật lý. Index (account_id, tx_date, tx_id) cũng hỗ trợ truy vấn lọc theo khoảng thời gian của một tài khoản.

**Kiểm tra:** EXPLAIN ANALYZE nên không còn node Sort lớn trước WindowAgg nếu dữ liệu vừa index; nếu vẫn còn Sort, kiểm tra xem có cột/lọc nào làm index không khớp thứ tự và xem Buffers/actual rows.`
},
{
  id: 'step-sql-044',
  lesson: 'lesson-sql-015',
  heading: 'MVCC: tại sao đọc không bao giờ bị chặn',
  type: 'predict',
  prompt: 'MVCC giữ nhiều phiên bản. Reader có chờ writer không?',
  code: `public class Main { public static void main(String[] args){ System.out.println("no"); } }`,
  options: ['Có', 'Không', 'Tuỳ', 'Không rõ'],
  answer: 1,
  explain: 'MVCC reader đọc snapshot cũ, không chờ writer.'
},
{
  id: 'step-sql-045',
  lesson: 'lesson-sql-015',
  heading: 'Lost update: đọc – tính – ghi mà không khoá',
  type: 'blank',
  prompt: 'Điền từ khoá SQL để khóa dòng ngay khi đọc, ngăn lost update (pessimistic locking).',
  code: 'BEGIN;\nSELECT balance FROM wallet WHERE id = 1 ___;',
  blanks: [['FOR UPDATE']],
  explain: '**Vì sao điền FOR UPDATE:** khóa dòng id=1 ngay khi đọc, giữ đến COMMIT/ROLLBACK. Transaction khác muốn UPDATE/DELETE hoặc SELECT ... FOR UPDATE cùng dòng phải chờ. Ngăn hai transaction cùng đọc giá trị cũ rồi ghi đè nhau (lost update).\n\n**Biến thể:** FOR UPDATE NOWAIT (fail ngay nếu lock không lấy được), FOR UPDATE SKIP LOCKED (bỏ qua dòng đang lock, dùng cho queue worker).'
},
{
  id: 'step-sql-046',
  lesson: 'lesson-sql-015',
  heading: 'Optimistic locking: cột version',
  type: 'order',
  prompt: 'Sắp xếp các bước optimistic locking bằng cột version để ngăn lost update.',
  lines: [
    'Đọc dòng kèm version hiện tại (ví dụ version=5)',
    'Tính toán giá trị mới trong ứng dụng',
    'UPDATE ... SET balance=?, version=version+1 WHERE id=? AND version=5',
    'Kiểm tra số dòng bị ảnh hưởng: 0 nghĩa là có transaction khác đã sửa, retry hoặc báo lỗi',
    'Commit nếu affected rows = 1'
  ],
  explain: '**Thứ tự đúng:** đọc version → tính → UPDATE có điều kiện version cũ → kiểm tra affected rows → commit. Nếu affected rows=0, transaction khác đã tăng version, phải retry hoặc báo conflict. UPDATE có điều kiện là nguyên tử nhờ row lock ngầm của PostgreSQL.'
},
{
  id: 'step-sql-047',
  lesson: 'lesson-sql-016',
  heading: 'CAS retry loop chuẩn',
  type: 'tapline',
  prompt: 'Đoạn Java mô phỏng CAS (Compare-And-Swap) retry loop cho optimistic locking. Tìm dòng sai logic.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    int version = 5;\n    boolean ok = false;\n    for (int i = 0; i < 3 && !ok; i++) {\n      int expected = version;\n      if (expected == version) { version++; ok = true; }\n    }\n    System.out.println(ok);\n  }\n}',
  bad: [6],
  explain: '**Dòng 6 là dòng sai:** điều kiện expected == version luôn true vì expected vừa được gán từ version, nên không mô phỏng CAS thật. CAS phải so sánh giá trị đọc được với giá trị kỳ vọng và chỉ tăng nếu khớp; trong DB tương đương WHERE version = ?. Sai logic này làm retry loop luôn thành công ngay lần đầu, không phát hiện conflict.\n\n**Cách sửa:** đọc version mới từ DB mỗi lần retry, so sánh với version kỳ vọng; nếu khác thì retry với version mới.'
},
{
  id: 'step-sql-048',
  lesson: 'lesson-sql-017',
  heading: 'B+tree index: cây 3 tầng tìm 1 dòng trong 10 triệu',
  type: 'predict',
  prompt: 'B+tree index có 3 tầng, mỗi node chứa ~100 khoá. Ước lượng số dòng tối đa có thể index mà vẫn tìm được trong 3 lần đọc node (root → internal → leaf).',
  code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println((int)Math.pow(100, 3));\n  }\n}',
  options: ['10000', '100000', '1000000', '10000000'],
  answer: 2,
  explain: '**Vì sao đúng là 1.000.000:** mỗi tầng nhân 100 possibilities → 100^3 = 1.000.000 dòng. B+tree giữ cây cân bằng nên tìm kiếm O(log n) theo số node đọc, không theo số dòng.\n\n**Vì sao các phương án khác sai:**\n- 10.000 = 100^2 (chỉ 2 tầng).\n- 100.000 không phải lũy thừa của 100.\n- 10.000.000 = 100^4 (4 tầng).'
},
{
  id: 'step-sql-049',
  lesson: 'lesson-sql-017',
  heading: 'Composite index và leftmost prefix (tiền tố trái nhất)',
  type: 'blank',
  prompt: 'Index composite (a,b,c) hỗ trợ query lọc theo a, hoặc a+b, hoặc a+b+c. Điền cột bị thiếu để query WHERE b = ? KHÔNG dùng được index (leftmost prefix).',
  code: '-- Index: (a, b, c). Query chỉ WHERE b = ? không dùng index vì thiếu ___',
  blanks: [['a']],
  explain: '**Vì sao điền a:** leftmost prefix yêu cầu cột đầu tiên của index phải có trong điều kiện. Query chỉ WHERE b=? bỏ qua a, nên planner không thể đi theo cây từ root theo a; phải scan toàn index hoặc bảng. Để hỗ trợ WHERE b=? cần index riêng bắt đầu bằng b.'
},
{
  id: 'step-sql-050',
  lesson: 'lesson-sql-018',
  heading: 'Cost model: planner không đo mili-giây, nó tính "cost unit"',
  type: 'predict',
  prompt: 'PostgreSQL cost model: seq_page_cost mặc định 1.0, random_page_cost mặc định 4.0. Nếu đọc 10 page tuần tự vs 10 page ngẫu nhiên, tổng cost tỉ lệ nào?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    double seq = 10 * 1.0;\n    double rnd = 10 * 4.0;\n    System.out.println((int)(rnd / seq));\n  }\n}',
  options: ['1', '2', '4', '10'],
  answer: 2,
  explain: '**Vì sao đúng là 4:** random_page_cost/seq_page_cost = 4.0/1.0 = 4. Đọc ngẫu nhiên (index scan không cluster) tốn gấp 4 lần đọc tuần tự. Vì vậy trên SSD có thể hạ random_page_cost xuống ~1.1; trên HDD giữ 4.0.\n\n**Vì sao các phương án khác sai:**\n- 1: bỏ qua sự khác biệt chi phí.\n- 2: không khớp tỉ lệ mặc định.\n- 10: nhầm với số page.'
},
{
  id: 'step-sql-051',
  lesson: 'lesson-sql-018',
  heading: 'Parameterized plan: PREPARE + EXECUTE vs generic plan',
  type: 'order',
  prompt: 'Sắp xếp các bước planner xử lý prepared statement với tham số.',
  lines: [
    'Lần đầu EXECUTE: planner tạo custom plan dựa trên giá trị tham số cụ thể',
    'Sau 5 lần (plan_cache_mode), planner so sánh chi phí custom vs generic plan',
    'Nếu generic plan không tệ hơn đáng kể, chuyển sang generic plan để tái sử dụng',
    'Generic plan không biết giá trị tham số, có thể chọn plan kém cho tham số skew',
    'Dùng SET plan_cache_mode = force_custom_plan khi dữ liệu skew nặng'
  ],
  explain: '**Thứ tự đúng:** custom plan đầu → sau 5 lần so sánh → chuyển generic nếu không tệ hơn → generic không biết tham số → force_custom_plan khi skew. Custom plan tối ưu cho giá trị cụ thể nhưng tốn thời gian plan; generic tái sử dụng nhưng có thể chọn plan kém khi phân bố dữ liệu lệch.'
},
{
  id: 'step-sql-052',
  lesson: 'lesson-sql-020',
  heading: 'Composite index (index nhiều cột) và leftmost prefix',
  type: 'tapline',
  prompt: 'Đoạn Java mô phỏng composite index (a,b): tìm dòng sai logic trong kiểm tra leftmost prefix.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    String[] idx = {"a", "b"};\n    String query = "b";\n    boolean canUse = true;\n    for (String c : idx) {\n      if (c.equals(query)) { canUse = true; break; }\n    }\n    System.out.println(canUse);\n  }\n}',
  bad: [7],
  explain: '**Dòng 5-7 là sai logic:** chỉ cần tìm thấy cột query trong index là đủ; leftmost prefix yêu cầu cột query phải là tiền tố bắt đầu từ cột đầu. Với query WHERE b=? và index (a,b), không thể dùng index vì thiếu a. Code phải kiểm tra query bắt đầu bằng idx[0].\n\n**Cách sửa:** canUse = query.equals(idx[0]) || query.contains("a") && query.contains("b").'
},
{
  id: 'step-sql-053',
  lesson: 'lesson-sql-020',
  heading: 'Ví dụ thực tế: Composite index cho query đơn hàng',
  type: 'blank',
  prompt: 'Điền cột nên đặt đầu tiên trong composite index cho query WHERE customer_id = ? AND status = ? ORDER BY created_at.',
  code: 'CREATE INDEX idx_orders ON orders (___, status, created_at);',
  blanks: [['customer_id']],
  explain: '**Vì sao điền customer_id:** equality filter nên đứng trước range/sort. customer_id và status đều equality; customer_id thường chọn lọc hơn (cardinality cao hơn status). Sau equality columns mới đến cột ORDER BY created_at để tránh sort. Thứ tự equality columns nên theo selectivity giảm dần.'
},
{
  id: 'step-sql-054',
  lesson: 'lesson-sql-021',
  heading: 'Covering index và index-only scan',
  type: 'predict',
  prompt: 'Index-only scan (quét chỉ index, không đọc bảng) khả thi khi tất cả cột SELECT đều có trong index và visibility map đánh dấu page là all-visible. Nếu visibility map chưa all-visible cho một page, PostgreSQL phải làm gì?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("heap fetch required");\n  }\n}',
  options: ['Bỏ qua page đó', 'Heap fetch để kiểm tra visibility', 'Rebuild index', 'Trả lỗi'],
  answer: 1,
  explain: '**Vì sao đúng là Heap fetch để kiểm tra visibility:** index-only scan cần visibility map all-visible để biết mọi tuple trong page đều visible với mọi transaction. Nếu page chưa all-visible, PostgreSQL phải heap fetch để kiểm tra tuple visibility, làm index-only scan thoái hoá thành bitmap/regular scan.\n\n**Vì sao các phương án khác sai:**\n- Bỏ qua page: mất dữ liệu.\n- Rebuild index: không liên quan runtime.\n- Trả lỗi: không; DB tự xử lý.'
},
{
  id: 'step-sql-055',
  lesson: 'lesson-sql-021',
  heading: 'Khi nào dùng covering index',
  type: 'order',
  prompt: 'Sắp xếp các bước quyết định có nên tạo covering index (INCLUDE) hay không.',
  lines: [
    'Xác định query nóng (hot query) chạy thường xuyên với cùng tập cột SELECT',
    'Kiểm tra EXPLAIN: có Heap Fetches > 0 trong Index Only Scan',
    'Thêm INCLUDE (col1, col2) vào index hiện có để bao phủ cột SELECT',
    'Đo lại Heap Fetches và thời gian query',
    'Cân nhắc chi phí ghi: index lớn hơn làm UPDATE/INSERT chậm hơn'
  ],
  explain: '**Thứ tự đúng:** xác định hot query → kiểm tra Heap Fetches → thêm INCLUDE → đo lại → cân nhắc write cost. Covering index đánh đổi write performance và dung lượng để đọc nhanh hơn. INCLUDE chỉ thêm payload vào leaf node, không ảnh hưởng thứ tự cây.'
},
{
  id: 'step-sql-056',
  lesson: 'lesson-sql-016',
  heading: 'Mô hình dữ liệu: WalletState (immutable)',
  type: 'blank',
  prompt: 'Điền từ khoá Java để đảm bảo WalletState không bị sửa sau khi tạo (immutable), hỗ trợ thread-safe cho concurrent test.',
  code: 'public ___ class WalletState {\n  public final int balance;\n  public final int version;\n  public WalletState(int b, int v) { balance = b; version = v; }\n}',
  blanks: [['final']],
  explain: '**Vì sao điền final:** class final ngăn subclass override; field final đảm bảo giá trị không đổi sau construction. Immutable object thread-safe, không cần lock khi đọc, phù hợp mô phỏng MVCC snapshot trong bài tập concurrency.'
},
{
  id: 'step-sql-057',
  lesson: 'lesson-sql-017',
  heading: 'Khi nào index KHÔNG giúp (hoặc ít giúp)',
  type: 'predict',
  prompt: 'Query SELECT * FROM orders WHERE status = shipped trả về 80% bảng. Index trên status có giúp không?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("prefer seq scan");\n  }\n}',
  options: ['Có, luôn dùng index', 'Có nếu index covering', 'Phụ thuộc version PG', 'Không, planner chọn seq scan'],
  answer: 3,
  explain: '**Vì sao đúng là Không, planner chọn seq scan:** khi selectivity thấp (trả về phần lớn bảng), đọc index rồi heap fetch tốn hơn sequential scan. Planner so sánh cost và chọn seq scan.\n\n**Vì sao các phương án khác sai:**\n- Có, luôn dùng index: sai; index không luôn tốt.\n- Có nếu index covering: covering có thể giúp nhưng với 80% rows vẫn thường seq scan.\n- Phụ thuộc version PG: planner cost model ổn định, không phải version.'
},
);
