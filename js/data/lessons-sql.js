/* Bài học track "sql". Schema & markup: AGENTS.md mục 12. */
(window.LESSONS = window.LESSONS || []).push(
{
  id: 'lesson-sql-001',
  track: 'sql',
  order: 1,
  title: 'Join từ bên trong: nested loop, hash join, merge join và đếm phép so sánh',
  level: 'senior',
  minutes: 30,
  goals: [
    'Mô tả từng bước cách DB thực hiện nested loop join, hash join và merge join',
    'Tính được số phép so sánh của từng thuật toán và giải thích vì sao hash join thắng trên dữ liệu lớn',
    'Đọc được dấu hiệu join chọn sai trong {{EXPLAIN ANALYZE}} (loops lớn, Batches > 1, ước lượng rows sai) và biết cách sửa',
  ],
  body: `### Join không phải phép màu: DB phải chọn một thuật toán
Khi bạn viết {{SELECT ... FROM orders o JOIN customer c ON o.customer_id = c.id}}, SQL chỉ nói **muốn gì**, không nói **làm thế nào**. Bộ tối ưu (planner/optimizer) của DB ước lượng số dòng mỗi bên rồi chọn một trong ba thuật toán join: **nested loop**, **hash join**, **merge join**. Join thường là phần đắt nhất của một query nhiều bảng, và chọn sai thuật toán là lý do phổ biến khiến query từ 10 ms lên 10 giây.

Quy ước gọi tên: bảng được duyệt ở vòng ngoài gọi là **outer**, bảng được tra ở vòng trong gọi là **inner**.

### Nested loop join: đơn giản, rẻ khi outer ít dòng
Cách tự nhiên nhất: lấy từng dòng của outer, rồi tìm các dòng khớp trong inner.

~~~java
// Nested loop KHÔNG có index: mỗi dòng outer duyệt toàn bộ inner
for (Row o : outer) {
    for (Row i : inner) {
        if (o.id == i.id) {          // một phép so sánh khoá
            result.add(pair(o, i));
        }
    }
}
~~~

Với {{n}} dòng outer và {{m}} dòng inner, số phép so sánh là **n × m**. Hai bảng 10.000 dòng là **100 triệu** phép so sánh. Nhưng nếu inner **có index** (B-tree) trên cột join, vòng trong không duyệt hết nữa mà đi xuống cây: khoảng {{log2(m)}} bước mỗi dòng outer, tổng cộng khoảng **n × log m**. Ví dụ outer 100 dòng, inner 10 triệu dòng có index: 100 × 24 ≈ 2.400 bước, nhanh hơn mọi thuật toán khác vì không phải đọc hết 10 triệu dòng.

DB chọn nested loop khi:
- Outer **rất ít dòng** (sau khi lọc WHERE) và inner có index trên khoá join. Đây là trường hợp tốt nhất, rất hay gặp với OLTP ("lấy 20 đơn của khách X kèm tên sản phẩm").
- Điều kiện join **không phải dấu bằng** ({{a.ts BETWEEN b.start AND b.end}}, {{a.x > b.y}}): hash join và merge join không áp dụng được.

### Hash join: build rồi probe
Hash join chạy hai pha:
1. **Build**: đọc bên **nhỏ hơn** (theo ước lượng), đưa từng dòng vào bảng băm trong RAM với khoá là cột join.
2. **Probe**: đọc bên lớn hơn từng dòng, tính hash của khoá rồi tra bảng băm: trung bình **O(1)** mỗi lần tra, không phải so với mọi dòng.

Tổng chi phí khoảng **O(n + m)**: đọc mỗi bên đúng một lần. Điều kiện: join bằng dấu {{=}} (equi-join), và bảng băm nên vừa bộ nhớ. Trên PostgreSQL, giới hạn là {{work_mem}} × {{hash_mem_multiplier}} (mặc định 2.0 từ PG 15). Vượt giới hạn thì PG chia dữ liệu thành nhiều **batch** và ghi tạm ra đĩa; trong {{EXPLAIN ANALYZE}}, node {{Hash}} hiện {{Batches: 1}} là vừa RAM, {{Batches: 8}} nghĩa là đã tràn đĩa và chậm hơn nhiều. MySQL chỉ có hash join từ bản 8.0.18; bản cũ hơn chỉ có nested loop (kèm block nested loop).

### Merge join: hai bên đã sắp xếp thì "kéo khoá" song song
Nếu cả hai bên đều **đã sắp xếp theo khoá join** (nhờ index hoặc nhờ một bước sort), DB dùng hai con trỏ đi song song như khi trộn hai danh sách đã sắp xếp trong merge sort: khoá bên nào nhỏ hơn thì tiến con trỏ bên đó. Chi phí O(n + m) nếu đã có thứ tự sẵn, cộng O(n log n) nếu phải sort. PostgreSQL có merge join; MySQL thì không.

| Thuật toán | Số bước (xấp xỉ) | Bộ nhớ thêm | Hợp khi |
|---|---|---|---|
| Nested loop, inner không index | n × m | gần như không | inner chỉ vài dòng |
| Nested loop, inner có index | n × log m | không đáng kể | outer ít dòng, inner lớn có index |
| Hash join | n + m | bảng băm cỡ bên nhỏ | hai bên đều lớn, join bằng {{=}} |
| Merge join | n + m (+ sort) | ít, nếu đã có thứ tự | hai bên đã sắp xếp sẵn theo khoá |

Sơ đồ dưới đây tóm tắt cách optimizer đi qua các câu hỏi để chọn thuật toán join (đọc từ trên xuống, mỗi nhánh là một câu trả lời):

~~~flow
title: Optimizer chọn thuật toán join
dir: TB
q0((JOIN)) -> q1{Điều kiện là =?}
q1 -> nl1[Nested Loop: điều kiện phi =]
q1 -> q2{Outer ít dòng?}
q2 -> q3{Inner có index?}
q3 -> nl2[Nested Loop + Index: n log m]
q3 -> nl3[Nested Loop quét: n m]
q2 -> q4{Hai bên đều lớn?}
q4 -> q5{Bảng băm vừa RAM?}
q4 -> mj[Merge Join: đã có thứ tự]
q5 -> hj[Hash Join: n + m]
q5 -> hj2[Hash Join tràn đĩa: nhiều batch]
~~~

### Đọc dấu hiệu trong EXPLAIN ANALYZE
PostgreSQL không in "số phép so sánh", nhưng in đủ để bạn suy ra:

~~~text
Nested Loop  (cost=... rows=12 ...) (actual time=0.05..8123.4 rows=48210 loops=1)
  ->  Seq Scan on orders o  (... rows=12 ...) (actual ... rows=48210 loops=1)
        Filter: (status = 'NEW')
  ->  Seq Scan on customer c  (... rows=1 ...) (actual ... rows=1 loops=48210)
        Filter: (id = o.customer_id)
~~~

Đọc từng dòng:
- Planner **ước lượng** outer chỉ có {{rows=12}}, nên nested loop có vẻ rẻ. Thực tế ({{actual rows}}) là 48.210 dòng: ước lượng sai 4.000 lần, thường do thống kê cũ (bảng vừa được nạp nhiều dữ liệu mà chưa {{ANALYZE}}).
- Inner là {{Seq Scan}} với {{loops=48210}}: bảng {{customer}} bị **quét toàn bộ 48.210 lần**. Đó chính là n × m trong bảng trên.
- Cách sửa theo thứ tự: chạy {{ANALYZE orders}} để planner ước lượng đúng (khi đó nó tự chuyển sang hash join); kiểm tra {{customer.id}} có index chưa (khoá chính thì luôn có); nếu cột lọc tương quan nhau mà ước lượng vẫn sai, dùng {{CREATE STATISTICS}} (extended statistics).

> Pitfall thực tế: query chạy 20 ms suốt nhiều tháng, rồi một đêm sau đợt import lớn bỗng mất 8 giây. Code không đổi, index không đổi; thứ đổi là **thống kê**. Planner vẫn tin bảng nhỏ nên chọn nested loop. Autovacuum chạy {{ANALYZE}} theo ngưỡng phần trăm thay đổi, nên với bảng lớn nó có thể chạy trễ; sau batch import lớn, hãy chủ động gọi {{ANALYZE}}.

> Senior tip: khi đọc plan, so **rows ước lượng với actual rows** trước tiên. Lệch hơn 10 lần là nguồn gốc của hầu hết plan tệ. Với hash join, xem {{Batches}}: lớn hơn 1 thì tăng {{work_mem}} **cho riêng session/query đó** ({{SET LOCAL work_mem = '256MB'}} trong transaction), đừng tăng toàn cục vì mỗi node sort/hash của mỗi connection đều được dùng tới mức đó và có thể làm cạn RAM.

### Liên hệ phỏng vấn
Câu hay gặp: "Plan có Nested Loop với loops = 200.000, bạn làm gì?". Câu trả lời yếu là "thêm index". Câu trả lời senior: (1) so rows ước lượng với actual để biết planner có hiểu sai dữ liệu không, (2) xem inner là Seq Scan hay Index Scan, (3) cập nhật thống kê hoặc thêm index trên khoá join, (4) đo lại bằng {{EXPLAIN (ANALYZE, BUFFERS)}} và so số buffer đọc trước/sau. Biết giải thích n × m, n × log m và n + m là điểm cộng lớn vì cho thấy bạn hiểu **vì sao** plan nhanh hay chậm.`,
  exercises: [
    {
      title: 'Tự viết nested loop join và hash join, đếm số bước',
      prompt: `Viết lớp {{JoinEngine}} mô phỏng hai thuật toán join trên khoá {{id}} (equi-join {{left.id = right.id}}).

{{Row}} có sẵn: field {{id}} (int) và {{value}} (String). Mỗi cặp kết quả là mảng hai phần tử {{String[]}} gồm {{left.value}} rồi {{right.value}}, **luôn theo thứ tự trái trước, phải sau**, dù bảng băm được xây từ phía nào. Thứ tự các cặp trong danh sách không quan trọng. Khoá có thể trùng ở cả hai phía (giống join thật: 1 dòng trái khớp 2 dòng phải thì ra 2 cặp).

- {{nestedLoopJoin(left, right)}}: hai vòng lặp lồng nhau. {{getNestedCount()}} trả về **số phép so sánh khoá** đã làm, tức đúng {{left.size() * right.size()}}.
- {{hashJoin(left, right)}}: xây {{HashMap}} từ phía **ít dòng hơn** (bằng nhau thì chọn {{left}}), rồi duyệt phía còn lại và tra map. {{getHashCount()}} trả về **số lần tra bảng băm** ở pha probe, tức số dòng của phía probe (pha build không tính).
- Mỗi lần gọi phải **đặt lại** bộ đếm tương ứng về 0 trước khi đếm.`,
      starter: `class Row {
    final int id;
    final String value;
    Row(int id, String value) { this.id = id; this.value = value; }
}

class JoinEngine {
    private int nestedCount = 0;
    private int hashCount = 0;

    int getNestedCount() { return nestedCount; }
    int getHashCount() { return hashCount; }

    List<String[]> nestedLoopJoin(List<Row> left, List<Row> right) {
        throw new UnsupportedOperationException("TODO");
    }

    List<String[]> hashJoin(List<Row> left, List<Row> right) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    // so sanh nhu multiset: bo qua thu tu cac cap
    static List<String> norm(List<String[]> pairs) {
        List<String> out = new ArrayList<>();
        for (String[] p : pairs) out.add(p[0] + "|" + p[1]);
        Collections.sort(out);
        return out;
    }
    static List<Row> rows(Object... kv) {
        List<Row> out = new ArrayList<>();
        for (int i = 0; i < kv.length; i += 2) out.add(new Row((Integer) kv[i], (String) kv[i + 1]));
        return out;
    }
    public static void main(String[] args) {
        check("nested loop finds matching pair and counts n*m", () -> {
            JoinEngine e = new JoinEngine();
            List<String[]> res = e.nestedLoopJoin(rows(1, "a", 2, "b"), rows(2, "x", 3, "y"));
            eq(List.of("b|x"), norm(res));
            eq(4, e.getNestedCount());
        });
        check("nested loop with no match still compares every pair", () -> {
            JoinEngine e = new JoinEngine();
            List<String[]> res = e.nestedLoopJoin(rows(1, "a", 2, "b"), rows(3, "x", 4, "y", 5, "z"));
            eq(0, res.size());
            eq(6, e.getNestedCount());
        });
        check("hash join handles duplicate keys", () -> {
            JoinEngine e = new JoinEngine();
            List<String[]> res = e.hashJoin(rows(1, "a", 2, "b", 3, "c"), rows(2, "x", 2, "y", 4, "z"));
            eq(List.of("b|x", "b|y"), norm(res));
            eq(3, e.getHashCount());
        });
        check("pairs stay left|right when build side is right", () -> {
            JoinEngine e = new JoinEngine();
            List<String[]> res = e.hashJoin(rows(1, "a", 2, "b", 3, "c", 4, "d"), rows(2, "x", 4, "y"));
            eq(List.of("b|x", "d|y"), norm(res));
            eq(4, e.getHashCount());
        });
        check("both algorithms agree on bigger data; hash does far fewer steps", () -> {
            List<Row> left = new ArrayList<>(), right = new ArrayList<>();
            for (int i = 0; i < 100; i++) left.add(new Row(i, "L" + i));
            for (int i = 0; i < 1000; i++) right.add(new Row(i % 200, "R" + i));
            JoinEngine e = new JoinEngine();
            List<String> nested = norm(e.nestedLoopJoin(left, right));
            List<String> hashed = norm(e.hashJoin(left, right));
            eq(500, nested.size());
            eq(nested, hashed);
            eq(100000, e.getNestedCount());
            eq(1000, e.getHashCount());
        });
        check("counters reset on each call", () -> {
            JoinEngine e = new JoinEngine();
            e.nestedLoopJoin(rows(1, "a", 2, "b"), rows(1, "x", 2, "y"));
            e.nestedLoopJoin(rows(1, "a"), rows(1, "x"));
            eq(1, e.getNestedCount());
            e.hashJoin(rows(1, "a", 2, "b", 3, "c"), rows(1, "x"));
            e.hashJoin(rows(1, "a"), rows(1, "x", 2, "y"));
            eq(2, e.getHashCount());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class Row {
    final int id;
    final String value;
    Row(int id, String value) { this.id = id; this.value = value; }
}

class JoinEngine {
    private int nestedCount = 0;
    private int hashCount = 0;

    int getNestedCount() { return nestedCount; }
    int getHashCount() { return hashCount; }

    List<String[]> nestedLoopJoin(List<Row> left, List<Row> right) {
        nestedCount = 0;
        List<String[]> result = new ArrayList<>();
        for (Row l : left) {
            for (Row r : right) {
                nestedCount++;                       // moi cap (l, r) la mot phep so sanh khoa
                if (l.id == r.id) result.add(new String[]{l.value, r.value});
            }
        }
        return result;
    }

    List<String[]> hashJoin(List<Row> left, List<Row> right) {
        hashCount = 0;
        boolean buildLeft = left.size() <= right.size();   // build tu phia nho hon
        List<Row> build = buildLeft ? left : right;
        List<Row> probe = buildLeft ? right : left;

        // Pha build: khoa -> danh sach dong (khoa co the trung)
        Map<Integer, List<Row>> table = new HashMap<>();
        for (Row b : build) table.computeIfAbsent(b.id, k -> new ArrayList<>()).add(b);

        // Pha probe: mỗi dòng tra bảng băm dùng một lần
        List<String[]> result = new ArrayList<>();
        for (Row p : probe) {
            hashCount++;
            List<Row> matches = table.get(p.id);
            if (matches == null) continue;
            for (Row b : matches) {
                Row l = buildLeft ? b : p;               // giu thu tu trai | phai
                Row r = buildLeft ? p : b;
                result.add(new String[]{l.value, r.value});
            }
        }
        return result;
    }
}`,
      hints: [
        'Nested loop: hai vòng {{for}} lồng nhau, tăng bộ đếm ở **mỗi** cặp, kể cả cặp không khớp.',
        'Hash join: vì khoá có thể trùng, map phải là {{Map<Integer, List<Row>>}}; dùng {{computeIfAbsent(id, k -> new ArrayList<>())}} khi build.',
        'Nhớ lưu một cờ "build là left hay right" để khi ghép cặp vẫn đặt giá trị bên trái trước.',
      ],
      explain: `### Vì sao lời giải đúng
- Nested loop đếm ở **mọi** cặp nên luôn ra đúng n × m: đây là chi phí thật của join không có index, dù không có cặp nào khớp.
- Hash join đọc phía nhỏ một lần để build, phía lớn một lần để probe. Mỗi dòng probe chỉ tra map **một lần** (trung bình O(1)), nên tổng là n + m. Trong test lớn: nested loop cần 100.000 phép so sánh, hash join chỉ 1.000 lần tra map (cộng 100 lần chèn khi build), cùng ra 500 cặp.

### Lỗi hay gặp
- Dùng {{Map<Integer, Row>}} thay vì {{Map<Integer, List<Row>>}}: khoá trùng ghi đè nhau, mất cặp. Join thật luôn phải xử lý khoá trùng (quan hệ một-nhiều).
- Khi build từ phía phải, ghép cặp theo thứ tự (dòng probe, dòng build) nên trái/phải bị đảo. Test "pairs stay left|right" bắt lỗi này.
- Quên reset bộ đếm, nên lần gọi thứ hai cộng dồn số của lần trước.

### Liên hệ DB thật
Đây chính là lý do planner muốn build từ bên **nhỏ** hơn: bảng băm nhỏ thì vừa {{work_mem}}. Nếu ước lượng sai (tưởng bên lớn là bên nhỏ), bảng băm phình ra, tràn đĩa thành nhiều batch, và hash join chậm hẳn.`,
    },
  ],
  check: [
    {
      q: 'Nested loop join **không có index** trên hai bảng 1.000 và 2.000 dòng cần bao nhiêu phép so sánh khoá?',
      options: ['1.000', '2.000', '2.000.000', '3.000'],
      answer: 2,
      explain: `**2.000.000 đúng**: mỗi dòng trong 1.000 dòng outer phải so với cả 2.000 dòng inner, tức 1.000 × 2.000. **1.000** hay **2.000** sai vì chỉ đếm một bên, như thể mỗi dòng chỉ so một lần. **3.000** là n + m, chi phí xấp xỉ của **hash join** (đọc mỗi bên một lần), không phải nested loop.`,
    },
    {
      q: 'Hash join thường là lựa chọn tốt nhất trong tình huống nào?',
      options: ['Outer chỉ vài dòng và inner có index trên khoá join', 'Cả hai bảng chỉ dưới 100 dòng', 'Hai bên đều lớn, join bằng dấu =, bảng băm vừa bộ nhớ', 'Điều kiện join là {{a.id > b.id}}'],
      answer: 2,
      explain: `**Phương án 3 đúng**: hai bên lớn thì n × m hay n × log m đều đắt, còn hash join chỉ đọc mỗi bên một lần (n + m), miễn là join bằng {{=}} và bảng băm không tràn đĩa. **Phương án 1** sai: đó là trường hợp tốt nhất của **nested loop có index** (chỉ vài lần đi xuống B-tree, không cần đọc hết bảng lớn để build). **Phương án 2** sai: dữ liệu quá nhỏ thì thuật toán nào cũng nhanh, chi phí dựng bảng băm không đáng. **Phương án 4** sai: hash chỉ tra được bằng nhau, điều kiện {{>}} buộc DB dùng nested loop.`,
    },
    {
      q: 'Production: một join có {{loops=500000}} trên inner và thời gian tăng đột biến sau đợt import lớn. Bước đầu tiên nên làm gì?',
      options: ['Tăng RAM cho server DB ngay', 'Chạy EXPLAIN ANALYZE, so rows ước lượng với actual rows và xem inner là Seq Scan hay Index Scan', 'Xoá index trên bảng inner', 'Tách query thành hai subquery cho dễ đọc'],
      answer: 1,
      explain: `**Phương án 2 đúng**: phải biết **vì sao** planner chọn nested loop. Thường gặp nhất là thống kê cũ khiến planner tưởng outer chỉ có vài dòng; {{ANALYZE}} lại bảng là sửa được. Inner là Seq Scan với loops lớn thì thiếu index trên khoá join. **Tăng RAM** sai vì nested loop không bị giới hạn bởi bộ nhớ, nó chậm do lặp nhiều lần. **Xoá index** làm tình hình tệ hơn: inner sẽ bị quét toàn bộ ở mỗi vòng. **Tách subquery** chỉ đổi cách viết; planner thường gộp lại thành cùng một plan nên không giải quyết nguyên nhân.`,
    },
  ],
  related: ['sql-015', 'sql-017', 'sql-023', 'db-001'],
  tags: ['join', 'hash join', 'nested loop', 'merge join', 'execution plan'],
},
{
  id: 'lesson-sql-002',
  track: 'sql',
  order: 2,
  title: 'Offset và keyset pagination: vì sao trang càng xa càng chậm',
  level: 'senior',
  minutes: 25,
  goals: [
    'Giải thích được vì sao {{OFFSET}} lớn chậm dần dù chỉ trả về 20 dòng',
    'Viết đúng câu keyset pagination với khoá sắp xếp không duy nhất (thêm {{id}} làm tie-breaker)',
    'Mô phỏng hai cách bằng {{TreeMap}} và đếm số dòng phải đọc của mỗi cách',
  ],
  body: `### Offset pagination: dễ viết, chậm dần
Cách quen thuộc nhất (cũng là cách {{Pageable}} của Spring Data làm mặc định):

~~~sql
SELECT * FROM orders
ORDER BY created_at DESC, id DESC
LIMIT 20 OFFSET 100000;     -- trang 5.001, mỗi trang 20 dòng
~~~

DB **không thể nhảy thẳng** tới dòng thứ 100.000: nó không biết dòng đó là dòng nào nếu không đếm từ đầu. Vì vậy:
- Có index trên {{(created_at, id)}}: DB đi theo index, đọc **100.020** entry (kèm truy cập bảng để lấy {{SELECT *}}), rồi **vứt bỏ 100.000** dòng đầu và trả 20 dòng cuối.
- Không có index: DB phải đọc toàn bảng và sắp xếp (top-N sort giữ 100.020 dòng tốt nhất), còn đắt hơn.

Chi phí tăng **tuyến tính theo offset**: trang 1 đọc 20 dòng, trang 5.001 đọc 100.020 dòng, trang 500.001 đọc 10 triệu dòng. Trên bảng lớn, trang sâu có thể mất hàng giây trong khi trang đầu chỉ vài mili giây.

Offset còn một lỗi **đúng sai** chứ không chỉ chậm: nếu có dòng mới được insert lên đầu trong lúc người dùng đang xem trang 1, khi sang trang 2 mọi dòng bị đẩy xuống một vị trí và người dùng **thấy lại** một dòng đã xem. Xoá dòng thì ngược lại: một dòng bị **bỏ sót**.

> Pitfall thực tế: {{Page<T>}} của Spring Data còn chạy thêm một câu {{SELECT COUNT(*)}} cho mỗi request để tính {{totalPages}}. Trên bảng hàng chục triệu dòng, câu đếm này có khi còn chậm hơn chính câu lấy dữ liệu. Nếu không cần tổng số trang, hãy trả {{Slice<T>}} (không đếm), và bot crawl các trang sâu là thứ hay làm DB quá tải.

### Keyset pagination: nhớ vị trí, không đếm lại
Ý tưởng: thay vì nói "bỏ qua 100.000 dòng", client gửi lại **khoá của dòng cuối trang trước** (gọi là cursor), và DB lấy các dòng **đứng sau** khoá đó:

~~~sql
-- dòng cuối trang trước: created_at = '2024-05-01 10:00:00', id = 99999
SELECT * FROM orders
WHERE (created_at, id) < ('2024-05-01 10:00:00', 99999)
ORDER BY created_at DESC, id DESC
LIMIT 20;
~~~

Với index B-tree trên {{(created_at, id)}}, DB **đi xuống cây** tới đúng vị trí cursor (O(log n), vài trang index), rồi đọc tiếp 20 entry. Trang 1 hay trang 5.001 đều tốn như nhau.

Ba chi tiết quyết định đúng sai:
- **Khoá sắp xếp phải duy nhất.** Nhiều đơn có cùng {{created_at}}; nếu chỉ lọc {{created_at < ?}} thì các dòng trùng thời điểm với dòng cuối trang sẽ bị **bỏ sót**. Luôn thêm {{id}} làm tie-breaker, cả trong {{ORDER BY}} lẫn trong điều kiện.
- **So sánh bộ giá trị** {{(a, b) < (x, y)}} nghĩa là {{a < x OR (a = x AND b < y)}}. PostgreSQL dùng index rất tốt với cú pháp này. MySQL hiểu cú pháp nhưng có phiên bản tối ưu kém; khi đó viết dạng tường minh {{created_at < ? OR (created_at = ? AND id < ?)}} rồi kiểm tra bằng {{EXPLAIN}}.
- **Hướng so sánh phải khớp hướng sắp xếp**: {{ORDER BY ... DESC}} đi với {{<}}, {{ASC}} đi với {{>}}.

Spring Data 3.1+ hỗ trợ sẵn qua {{ScrollPosition.keyset()}} và kiểu trả về {{Window<T>}}.

| | Offset | Keyset |
|---|---|---|
| Số dòng phải đọc cho trang sâu | offset + limit, tăng tuyến tính | log n để tìm vị trí + limit, gần như không đổi |
| Nhảy thẳng tới trang 50 | được | không (chỉ có trang trước/sau) |
| Dữ liệu thay đổi giữa hai trang | trùng hoặc sót dòng | ổn định |
| Độ khó cài đặt | rất dễ | cần index đúng và cursor |

Sơ đồ cho thấy khác biệt về lượng dữ liệu phải đọc: offset đọc rồi bỏ qua N dòng, còn keyset nhảy thẳng tới mốc:

~~~flow
title: Offset đọc-bỏ-nhiều, Keyset nhảy-tới-mốc
dir: LR
client((Client)) -> api[API lịch sử]
api -> idx[(Index created_at, id)]
idx -> off{Kiểu phân trang?}
off -> scan[Offset: đọc offset+limit rồi bỏ offset]: offset
off -> seek[Keyset: nhảy tới cursor đọc limit]: keyset
scan -> db1[(Heap: đọc 100.020 dòng)]
seek -> db2[(Heap: đọc 20 dòng)]
~~~

### Mô phỏng bằng TreeMap
Index B-tree của DB là một cấu trúc **có thứ tự**: tìm vị trí của một khoá mất O(log n), rồi đọc tuần tự các khoá kế tiếp. Trong Java, {{TreeMap}} (cây đỏ-đen) cho đúng hai khả năng đó: {{tailMap(key, false)}} nhảy tới các khoá lớn hơn {{key}} trong O(log n) rồi duyệt tiếp theo thứ tự. Còn mô phỏng offset thì chỉ có một cách: duyệt từ đầu và đếm, đúng như DB phải làm. Bài tập dưới đây cho bạn thấy con số chênh lệch đó.

> Senior tip: đừng để cursor là {{id}} thô trong URL công khai. Hãy mã hoá cả bộ (created_at, id) thành chuỗi Base64 mờ (opaque), để sau này đổi cột sắp xếp mà không phá client, và trả kèm {{hasMore}} thay cho {{totalPages}}. Các API lớn như Stripe ({{starting_after}}) hay GitHub (cursor trong GraphQL) đều làm theo kiểu này.

### Liên hệ phỏng vấn
Câu hay gặp: "Bảng giao dịch 80 triệu dòng, API lịch sử bị chậm ở trang sâu, sửa thế nào?". Trả lời tốt: giải thích offset phải đọc rồi bỏ offset dòng; chuyển sang keyset với index {{(account_id, created_at, id)}} khớp đúng WHERE và ORDER BY; xử lý tie-breaker; nêu trade-off là mất khả năng nhảy trang và cách giảm nhẹ (giới hạn số trang tối đa cho offset ở màn hình admin, hoặc cho lọc theo khoảng ngày để nhảy gần tới vị trí cần xem).`,
  exercises: [
    {
      title: 'Mô phỏng offset và keyset pagination bằng TreeMap, đếm số dòng phải đọc',
      prompt: `Viết lớp {{PaginationSim}} mô phỏng một bảng có index trên {{id}} (sắp xếp **tăng dần**):

- Constructor {{PaginationSim(List<Row> data)}}: đưa dữ liệu vào {{TreeMap<Long, Row>}} với khoá là {{row.id}}. Trùng {{id}} thì dòng sau ghi đè dòng trước (đúng như {{TreeMap.put}}).
- {{getPageWithOffset(int offset, int limit)}}: trả về tối đa {{limit}} dòng, bắt đầu từ vị trí {{offset}} (đếm từ 0) theo thứ tự {{id}} tăng dần. {{getTraversedOffset()}} trả về **số entry đã đi qua** trong lần gọi này, gồm cả những dòng bị bỏ qua, tức bằng {{min(offset + limit, số dòng)}}.
- {{getPageWithKeyset(Long lastId, int limit)}}: {{lastId == null}} nghĩa là trang đầu; ngược lại trả về tối đa {{limit}} dòng có {{id > lastId}} ({{lastId}} có thể không tồn tại trong bảng). {{getTraversedKeyset()}} trả về **số entry đã đọc sau khi nhảy tới vị trí bắt đầu**, tức bằng số dòng trả về (bước nhảy O(log n) của cây không tính).

Không được copy dữ liệu sang {{ArrayList}} rồi dùng {{subList}}: mục đích là thấy chi phí duyệt thật.`,
      starter: `class Row {
    final long id;
    final String value;
    Row(long id, String value) { this.id = id; this.value = value; }
}

class PaginationSim {
    private int traversedOffset = 0;
    private int traversedKeyset = 0;

    int getTraversedOffset() { return traversedOffset; }
    int getTraversedKeyset() { return traversedKeyset; }

    PaginationSim(List<Row> data) {
        // TODO: dua du lieu vao TreeMap
    }

    List<Row> getPageWithOffset(int offset, int limit) {
        throw new UnsupportedOperationException("TODO");
    }

    List<Row> getPageWithKeyset(Long lastId, int limit) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static List<Long> ids(List<Row> page) {
        List<Long> out = new ArrayList<>();
        for (Row r : page) out.add(r.id);
        return out;
    }
    static List<Row> data(long... ids) {
        List<Row> out = new ArrayList<>();
        for (long id : ids) out.add(new Row(id, "v" + id));
        return out;
    }
    static final List<Row> TEN = data(4, 2, 9, 1, 10, 3, 8, 5, 7, 6);

    public static void main(String[] args) {
        check("offset first page", () -> {
            PaginationSim s = new PaginationSim(TEN);
            eq(List.of(1L, 2L, 3L), ids(s.getPageWithOffset(0, 3)));
            eq(3, s.getTraversedOffset());
        });
        check("offset deep page reads and discards earlier rows", () -> {
            PaginationSim s = new PaginationSim(TEN);
            eq(List.of(9L, 10L), ids(s.getPageWithOffset(8, 2)));
            eq(10, s.getTraversedOffset());
        });
        check("offset past the end is empty but still scans everything", () -> {
            PaginationSim s = new PaginationSim(TEN);
            eq(List.of(), ids(s.getPageWithOffset(20, 5)));
            eq(10, s.getTraversedOffset());
        });
        check("keyset first page", () -> {
            PaginationSim s = new PaginationSim(TEN);
            eq(List.of(1L, 2L, 3L), ids(s.getPageWithKeyset(null, 3)));
            eq(3, s.getTraversedKeyset());
        });
        check("keyset deep page reads only the page", () -> {
            PaginationSim s = new PaginationSim(TEN);
            eq(List.of(9L, 10L), ids(s.getPageWithKeyset(8L, 2)));
            eq(2, s.getTraversedKeyset());
        });
        check("keyset works when lastId is not in the table", () -> {
            PaginationSim s = new PaginationSim(data(5, 1, 9, 3, 7));
            eq(List.of(5L, 7L), ids(s.getPageWithKeyset(4L, 2)));
            eq(List.of(), ids(s.getPageWithKeyset(9L, 2)));
            eq(0, s.getTraversedKeyset());
        });
        check("duplicate id: later row wins", () -> {
            List<Row> d = new ArrayList<>(data(1, 2));
            d.add(new Row(2, "new"));
            PaginationSim s = new PaginationSim(d);
            List<Row> page = s.getPageWithOffset(0, 10);
            eq(2, page.size());
            eq("new", page.get(1).value);
        });
        check("walking all pages with keyset visits every row once", () -> {
            List<Row> d = new ArrayList<>();
            for (long i = 1000; i >= 1; i--) d.add(new Row(i * 3, "v"));
            PaginationSim s = new PaginationSim(d);
            List<Long> seen = new ArrayList<>();
            Long cursor = null;
            int reads = 0;
            while (true) {
                List<Row> page = s.getPageWithKeyset(cursor, 50);
                reads += s.getTraversedKeyset();
                if (page.isEmpty()) break;
                seen.addAll(ids(page));
                cursor = page.get(page.size() - 1).id;
            }
            eq(1000, seen.size());
            eq(3L, seen.get(0));
            eq(3000L, seen.get(999));
            eq(1000, reads);
            s.getPageWithOffset(950, 50);
            eq(1000, s.getTraversedOffset());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class Row {
    final long id;
    final String value;
    Row(long id, String value) { this.id = id; this.value = value; }
}

class PaginationSim {
    private final TreeMap<Long, Row> tree = new TreeMap<>();   // "index" sap xep theo id
    private int traversedOffset = 0;
    private int traversedKeyset = 0;

    int getTraversedOffset() { return traversedOffset; }
    int getTraversedKeyset() { return traversedKeyset; }

    PaginationSim(List<Row> data) {
        for (Row r : data) tree.put(r.id, r);                   // trung id: dong sau ghi de
    }

    List<Row> getPageWithOffset(int offset, int limit) {
        traversedOffset = 0;
        List<Row> page = new ArrayList<>();
        int position = 0;
        for (Row r : tree.values()) {                           // offset: buoc phai di tu dau
            if (page.size() >= limit) break;
            traversedOffset++;
            if (position++ < offset) continue;                  // doc roi vut bo
            page.add(r);
        }
        return page;
    }

    List<Row> getPageWithKeyset(Long lastId, int limit) {
        traversedKeyset = 0;
        // keyset: nhay thang toi khoa > lastId (O(log n)), roi doc tiep
        Collection<Row> rest = lastId == null ? tree.values() : tree.tailMap(lastId, false).values();
        List<Row> page = new ArrayList<>();
        for (Row r : rest) {
            if (page.size() >= limit) break;
            traversedKeyset++;
            page.add(r);
        }
        return page;
    }
}`,
      hints: [
        '{{tree.values()}} trả về các value theo thứ tự khoá tăng dần; duyệt nó bằng for-each chính là "đi theo index".',
        'Offset: dùng một biến vị trí, mỗi entry đi qua đều tăng bộ đếm, chỉ thêm vào trang khi vị trí ≥ offset; dừng khi trang đủ {{limit}}.',
        'Keyset: {{tree.tailMap(lastId, false)}} trả về phần map có khoá **lớn hơn hẳn** {{lastId}}, kể cả khi {{lastId}} không có trong map.',
      ],
      explain: `### Con số nói lên tất cả
Trong test cuối, đi hết 1.000 dòng bằng keyset (20 trang × 50 dòng) tổng cộng chỉ đọc **1.000** entry: mỗi dòng đúng một lần. Còn chỉ riêng trang cuối bằng offset ({{offset = 950}}) đã phải đọc **1.000** entry. Nếu đi hết 20 trang bằng offset, tổng số entry phải đọc là 50 + 100 + ... + 1.000 = **10.500**: chi phí bậc hai theo số trang.

### Lỗi hay gặp
- Đếm offset chỉ bằng số dòng trả về: sai, vì chi phí thật nằm ở những dòng **bị bỏ qua**.
- Dùng {{tailMap(lastId)}} (một tham số) thì khoá {{lastId}} được tính vào (inclusive), nên dòng cuối của trang trước bị lặp lại ở trang sau.
- Dùng {{tree.get(lastId)}} để tìm vị trí: hỏng khi dòng đó vừa bị xoá. Keyset đúng phải so sánh "lớn hơn", không cần dòng đó còn tồn tại.

### Khác biệt với DB thật
TreeMap có khoá duy nhất nên không cần tie-breaker; trong SQL, cột như {{created_at}} có thể trùng, nên cursor phải là bộ {{(created_at, id)}}.`,
    },
  ],
  check: [
    {
      q: 'API chạy {{ORDER BY id LIMIT 20 OFFSET 500000}} trên bảng 10 triệu dòng có index trên {{id}}. Chi phí chính là gì?',
      options: ['Chỉ đọc đúng 20 dòng nhờ index', 'Đọc 500.020 dòng theo thứ tự rồi vứt bỏ 500.000 dòng đầu', 'Tính hash cho 500.000 dòng', 'Tạo một bảng tạm chứa 10 triệu dòng'],
      answer: 1,
      explain: `**Phương án 2 đúng**: index cho thứ tự, nhưng không cho biết "dòng thứ 500.000 là dòng nào", nên DB phải đi qua 500.020 entry rồi bỏ 500.000. **Phương án 1** sai: chỉ keyset mới nhảy thẳng được tới vị trí. **Phương án 3** sai: offset không liên quan gì tới hashing. **Phương án 4** sai: có index đúng thứ tự thì DB đọc tuần tự theo index, không cần bảng tạm toàn bộ.`,
    },
    {
      q: 'Vì sao keyset pagination không hỗ trợ tốt việc nhảy thẳng từ trang 1 sang trang 100?',
      options: ['Vì B-tree không hỗ trợ tìm kiếm theo khoảng', 'Vì cần khoá của dòng cuối trang 99, mà muốn biết khoá đó thì phải duyệt từ đầu', 'Vì chi phí mỗi trang keyset tăng theo số trang', 'Vì DB không cho ORDER BY trên nhiều cột'],
      answer: 1,
      explain: `**Phương án 2 đúng**: cursor là khoá của dòng cuối trang trước; chỉ biết số trang thì không suy ra được khoá đó nếu không đếm từ đầu, tức lại quay về chi phí của offset. **Phương án 1** sai: tìm theo khoảng chính là thế mạnh của B-tree và là thứ keyset dựa vào. **Phương án 3** sai: chi phí mỗi trang keyset gần như không đổi. **Phương án 4** sai: ORDER BY nhiều cột hoàn toàn hợp lệ, keyset còn cần nó để có tie-breaker.`,
    },
    {
      q: 'Bảng có index trên {{(created_at, id)}}, nhiều dòng trùng {{created_at}}. Câu nào là keyset pagination **đúng** cho trang tiếp theo (sắp xếp mới nhất trước)?',
      options: [
        'SELECT * FROM t ORDER BY created_at DESC, id DESC LIMIT 20 OFFSET 1000',
        'SELECT * FROM t WHERE created_at < ? ORDER BY created_at DESC, id DESC LIMIT 20',
        'SELECT * FROM t WHERE (created_at, id) < (?, ?) ORDER BY created_at DESC, id DESC LIMIT 20',
        'SELECT * FROM t WHERE (created_at, id) > (?, ?) ORDER BY created_at DESC, id DESC LIMIT 20',
      ],
      answer: 2,
      explain: `**Phương án 3 đúng**: so sánh bộ {{(created_at, id)}} với dòng cuối trang trước, đúng hướng ({{<}} cho DESC), và ORDER BY khớp index. **Phương án 1** là offset, không phải keyset. **Phương án 2** trông gần đúng nhưng **bỏ sót** các dòng có cùng {{created_at}} với dòng cuối trang mà chưa được hiển thị, vì thiếu tie-breaker {{id}}. **Phương án 4** sai hướng: với DESC, {{>}} lấy lại các dòng **mới hơn**, tức dữ liệu của các trang trước.`,
    },
  ],
  related: ['db-005', 'api-017', 'db-001'],
  tags: ['pagination', 'keyset', 'offset', 'cursor', 'TreeMap'],
},
{
  id: 'lesson-sql-003',
  track: 'sql',
  order: 3,
  title: 'Window function: ROW_NUMBER, RANK và running total, tự cài bằng Java',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giải thích ba thành phần của window: {{PARTITION BY}}, {{ORDER BY}}, frame, và frame mặc định là gì',
    'Phân biệt {{ROW_NUMBER}}, {{RANK}}, {{DENSE_RANK}} khi có giá trị bằng nhau',
    'Tự cài {{ROW_NUMBER}} và running total bằng Java (sắp xếp + duyệt một lần) và tránh lỗi rò trạng thái giữa các nhóm',
  ],
  body: `### Window function khác GROUP BY ở đâu
{{GROUP BY}} **gộp** nhiều dòng thành một: 1.000 giao dịch của 10 khách thành 10 dòng tổng. Window function thì **giữ nguyên từng dòng** và gắn thêm một giá trị tính trên "cửa sổ" các dòng liên quan: mỗi giao dịch vẫn còn, kèm số thứ tự của nó trong lịch sử của khách, hoặc số dư lũy kế tới thời điểm đó.

~~~sql
SELECT customer_id, created_at, amount,
       ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY created_at) AS seq,
       SUM(amount)  OVER (PARTITION BY customer_id ORDER BY created_at, id
                          ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_total
FROM transaction;
~~~

Ba thành phần trong {{OVER (...)}}:
- **PARTITION BY**: chia dữ liệu thành các nhóm độc lập (mỗi khách một nhóm). Không có thì cả bảng là một nhóm.
- **ORDER BY**: thứ tự các dòng **bên trong** mỗi nhóm.
- **Frame**: với hàm tổng hợp như {{SUM}}, {{AVG}}, frame cho biết cộng những dòng nào so với dòng hiện tại. Các hàm xếp hạng ({{ROW_NUMBER}}, {{RANK}}) **bỏ qua frame**.

PostgreSQL có window function từ lâu; MySQL có từ 8.0. Window function được tính **sau** WHERE, GROUP BY, HAVING và **trước** ORDER BY cuối cùng và LIMIT. Hệ quả: không thể viết {{WHERE rn <= 3}} ở cùng cấp với nơi định nghĩa {{rn}}, mà phải bọc trong subquery hoặc CTE.

### ROW_NUMBER, RANK, DENSE_RANK: khác nhau khi có hoà
Ví dụ lương trong một phòng (sắp giảm dần): 100, 100, 90, 80.

| salary | ROW_NUMBER | RANK | DENSE_RANK |
|---|---|---|---|
| 100 | 1 | 1 | 1 |
| 100 | 2 | 1 | 1 |
| 90 | 3 | 3 | 2 |
| 80 | 4 | 4 | 3 |

- {{ROW_NUMBER}}: luôn 1, 2, 3, … không trùng. Hai dòng hoà thì dòng nào được số nhỏ là **không xác định** nếu ORDER BY không đủ phân biệt; hãy thêm cột duy nhất ({{id}}) vào ORDER BY nếu cần kết quả ổn định.
- {{RANK}}: dòng hoà cùng hạng, hạng sau **nhảy cóc** (1, 1, 3).
- {{DENSE_RANK}}: dòng hoà cùng hạng, **không nhảy** (1, 1, 2). "Lương cao thứ hai" thường cần DENSE_RANK = 2.

### Frame mặc định: cái bẫy của running total
Khi có ORDER BY mà không ghi frame, chuẩn SQL dùng mặc định {{RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW}}. **RANGE** coi các dòng có cùng giá trị ORDER BY là "đồng hạng" (peer) và cộng **tất cả** chúng vào cùng lúc.

~~~text
date        amount   SUM mặc định (RANGE)   SUM với ROWS
2024-05-01  100      300                    100
2024-05-01  200      300                    300
2024-05-02  50       350                    350
~~~

Hai giao dịch cùng ngày nhận cùng số dư lũy kế 300 theo mặc định, khiến sao kê trông như sai. Muốn cộng **từng dòng một**, ghi rõ {{ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW}} và thêm {{id}} vào ORDER BY để thứ tự xác định. Không có ORDER BY trong OVER thì frame là **cả nhóm**: {{SUM(amount) OVER (PARTITION BY customer_id)}} trả tổng của khách trên mọi dòng.

### DB tính window function thế nào
Trong plan PostgreSQL, bạn sẽ thấy node {{WindowAgg}} nằm trên một node {{Sort}} (sắp theo PARTITION BY rồi ORDER BY), hoặc trên một {{Index Scan}} nếu đã có index đúng thứ tự đó. Sau khi có thứ tự, WindowAgg chỉ cần **duyệt một lần**, giữ một ít trạng thái (số thứ tự hiện tại, tổng hiện tại) và reset khi sang nhóm mới. Chi phí chính là bước sort O(n log n); index {{(customer_id, created_at)}} loại bỏ được bước này.

Sơ đồ dưới đây tóm tắt luồng thực thi window function trong DB: sắp xếp theo phân vùng và thứ tự, rồi WindowAgg duyệt một lần, reset trạng thái khi sang nhóm mới:

~~~flow
title: Cách DB tính window function (WindowAgg)
dir: TB
input[Dữ liệu đầu vào] -> sort[Sort theo (PARTITION BY, ORDER BY)]
sort -> win[WindowAgg: duyệt 1 lần, giữ trạng thái]
win -> part{Sang nhóm mới?}
part -> reset[Reset số thứ tự / tổng về 0]: có
part -> keep[Giữ trạng thái, cộng dồn]: không
keep -> out[Gán giá trị vào dòng đầu vào]
reset -> out
out -> result[1 dòng ra / 1 dòng vào, giữ thứ tự]
~~~

Bài tập bên dưới làm đúng như vậy bằng Java: sắp xếp, rồi duyệt một lần.

> Pitfall thực tế: tự tính running total trong Java bằng cách, với mỗi dòng, duyệt lại từ đầu danh sách và cộng các dòng trước nó. Đó là O(n²): 10.000 dòng mất vài chục mili giây, 500.000 dòng mất vài phút. Cách đúng là sắp xếp một lần rồi cộng dồn: O(n log n) cho sort, O(n) cho phần cộng.

> Senior tip: bài toán "top-N mỗi nhóm" ({{WHERE rn <= 3}} bên ngoài subquery) trước đây buộc PostgreSQL tính ROW_NUMBER cho **mọi** dòng rồi mới lọc. Từ PG 15, planner nhận ra điều kiện {{rn <= 3}} và dừng sớm trong từng nhóm (plan hiện {{Run Condition}}). Với ít nhóm và bảng rất lớn, cách nhanh hơn nữa là {{CROSS JOIN LATERAL (... ORDER BY ... LIMIT 3)}} cho mỗi nhóm, tận dụng index {{(group_id, sort_col)}}. Lưu ý: không được chèn {{LIMIT}} vào subquery chứa ROW_NUMBER để "tối ưu", vì như vậy lấy top-N **toàn bảng** chứ không phải mỗi nhóm.

### Liên hệ phỏng vấn
Câu hay gặp: "Lấy giao dịch lớn thứ hai của mỗi khách", "tính số dư lũy kế cho sao kê", "khác nhau giữa RANK và DENSE_RANK". Trả lời tốt cần nêu: chọn hàm xếp hạng nào khi có hoà, frame mặc định RANGE và vì sao sao kê nên dùng ROWS, thêm tie-breaker để kết quả ổn định, và index nào giúp bỏ bước sort. Nếu được hỏi cách làm khi không có window function (MySQL 5.7), có thể nêu self-join hoặc subquery tương quan nhưng phải nói rõ chúng là O(n²) trên mỗi nhóm.`,
  exercises: [
    {
      title: 'Tự cài ROW_NUMBER và running total',
      prompt: `{{Row}} có sẵn: {{group}} (String) và {{value}} (int). Viết lớp {{WindowEngine}} mô phỏng:

~~~sql
ROW_NUMBER() OVER (PARTITION BY grp ORDER BY value)
SUM(value)   OVER (PARTITION BY grp ORDER BY value ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)
~~~

- {{rowNumber(rows)}} trả về {{List<Integer>}}, {{runningTotal(rows)}} trả về {{List<Long>}}.
- Giống SQL, kết quả gắn với **từng dòng đầu vào**: phần tử thứ {{i}} của kết quả là giá trị của {{rows.get(i)}}. Thứ tự đầu vào có thể lộn xộn và các nhóm có thể xen kẽ.
- Trong một nhóm, sắp theo {{value}} tăng dần. Hai dòng **cùng nhóm, cùng value** thì dòng đứng trước trong danh sách đầu vào được xếp trước (đây là ngữ nghĩa ROWS: cộng từng dòng một).
- **Không được sửa** danh sách đầu vào (nó có thể là danh sách bất biến như {{List.of}}).
- Tổng dùng {{long}} vì có thể vượt {{Integer.MAX_VALUE}}.`,
      starter: `class Row {
    final String group;
    final int value;
    Row(String group, int value) { this.group = group; this.value = value; }
}

class WindowEngine {
    List<Integer> rowNumber(List<Row> rows) {
        throw new UnsupportedOperationException("TODO");
    }

    List<Long> runningTotal(List<Row> rows) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static Row r(String g, int v) { return new Row(g, v); }

    public static void main(String[] args) {
        WindowEngine w = new WindowEngine();
        check("row number per group, aligned with input order", () -> {
            eq(List.of(1, 1, 2), w.rowNumber(List.of(r("A", 10), r("B", 20), r("A", 30))));
        });
        check("row number with ties keeps input order and never repeats", () -> {
            eq(List.of(1, 2, 3), w.rowNumber(List.of(r("G", 10), r("G", 10), r("G", 20))));
        });
        check("row number with interleaved unsorted groups", () -> {
            // A: A1 -> 1, A3 (idx 1) -> 2, A3 (idx 3) -> 3 ; B: B1 -> 1, B5 -> 2
            eq(List.of(2, 2, 1, 3, 1),
               w.rowNumber(List.of(r("B", 5), r("A", 3), r("B", 1), r("A", 3), r("A", 1))));
        });
        check("running total resets per group", () -> {
            eq(List.of(5L, 20L, 7L), w.runningTotal(List.of(r("X", 5), r("X", 15), r("Y", 7))));
        });
        check("running total with interleaved unsorted groups", () -> {
            // X: 5 -> 5, 15 -> 20 ; Y: 3 -> 3, 7 -> 10
            eq(List.of(10L, 20L, 5L, 3L),
               w.runningTotal(List.of(r("Y", 7), r("X", 15), r("X", 5), r("Y", 3))));
        });
        check("running total with ties adds row by row (ROWS frame)", () -> {
            eq(List.of(10L, 20L, 50L), w.runningTotal(List.of(r("G", 10), r("G", 10), r("G", 30))));
        });
        check("input list is not modified", () -> {
            List<Row> input = new ArrayList<>(List.of(r("B", 2), r("A", 1), r("B", 1)));
            List<Row> before = new ArrayList<>(input);
            w.rowNumber(input);
            w.runningTotal(input);
            for (int i = 0; i < input.size(); i++) {
                if (input.get(i) != before.get(i)) throw new AssertionError("input order changed at " + i);
            }
        });
        check("running total uses long (no int overflow)", () -> {
            List<Row> big = new ArrayList<>();
            for (int i = 0; i < 3000; i++) big.add(r("A", 1_000_000));
            List<Long> t = w.runningTotal(big);
            eq(3_000_000_000L, t.get(2999));
            eq(List.of(), w.rowNumber(List.of()));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class Row {
    final String group;
    final int value;
    Row(String group, int value) { this.group = group; this.value = value; }
}

class WindowEngine {
    // Sap xep CHI SO dong theo (group, value). List.sort on dinh (stable),
    // nen hai dong hoa giu nguyen thu tu dau vao. Danh sach goc khong bi dong toi.
    private static List<Integer> windowOrder(List<Row> rows) {
        List<Integer> idx = new ArrayList<>();
        for (int i = 0; i < rows.size(); i++) idx.add(i);
        idx.sort(Comparator.comparing((Integer i) -> rows.get(i).group)
                           .thenComparingInt(i -> rows.get(i).value));
        return idx;
    }

    List<Integer> rowNumber(List<Row> rows) {
        Integer[] out = new Integer[rows.size()];
        String current = null;
        int n = 0;
        for (int i : windowOrder(rows)) {
            Row r = rows.get(i);
            if (!r.group.equals(current)) { current = r.group; n = 0; }   // sang nhom moi: reset
            out[i] = ++n;                                                  // ghi vao vi tri goc
        }
        return Arrays.asList(out);
    }

    List<Long> runningTotal(List<Row> rows) {
        Long[] out = new Long[rows.size()];
        String current = null;
        long sum = 0;
        for (int i : windowOrder(rows)) {
            Row r = rows.get(i);
            if (!r.group.equals(current)) { current = r.group; sum = 0; }
            sum += r.value;
            out[i] = sum;
        }
        return Arrays.asList(out);
    }
}`,
      hints: [
        'Đừng sắp xếp chính danh sách {{rows}}; hãy sắp xếp một danh sách **chỉ số** {{0..n-1}} theo {{(group, value)}}. Như vậy vừa không sửa đầu vào, vừa biết ghi kết quả về đúng vị trí gốc.',
        '{{List.sort}} của Java là sắp xếp ổn định (stable): phần tử bằng nhau giữ nguyên thứ tự ban đầu, đúng yêu cầu khi hoà.',
        'Duyệt theo thứ tự đã sắp; khi {{group}} khác nhóm trước thì reset bộ đếm/tổng về 0, rồi ghi {{out[i]}} với {{i}} là chỉ số gốc.',
      ],
      explain: `### Ý tưởng
Đây chính là cách {{WindowAgg}} làm: **sort theo (PARTITION BY, ORDER BY), rồi duyệt một lần** với trạng thái nhỏ. Mẹo là sắp xếp **chỉ số** thay vì sắp xếp dòng: danh sách đầu vào không bị đụng tới, và khi tính xong giá trị cho dòng ở chỉ số {{i}}, ta ghi thẳng vào {{out[i]}}. Kết quả vì vậy thẳng hàng với đầu vào, giống SQL trả thêm một cột cho từng dòng.

### Lỗi hay gặp
- **Quên reset khi sang nhóm mới**: tổng của nhóm B cộng dồn từ nhóm A. Test có nhóm xen kẽ bắt lỗi này.
- **Trả kết quả theo thứ tự đã sắp** thay vì thứ tự đầu vào: số đúng nhưng gắn nhầm dòng.
- **Gọi {{rows.sort(...)}} trực tiếp**: sửa dữ liệu của người gọi, và ném {{UnsupportedOperationException}} nếu đầu vào là {{List.of(...)}}.
- **Dùng {{int}} cho tổng**: 3.000 × 1.000.000 vượt {{Integer.MAX_VALUE}} (khoảng 2,1 tỉ) và tràn thành số âm mà không báo lỗi.
- **Running total O(n²)**: với mỗi dòng cộng lại tất cả dòng trước. Đúng nhưng chậm thảm hại khi dữ liệu lớn.

### Liên hệ SQL
Hai dòng hoà ({{G 10}}, {{G 10}}) cho ra 10 rồi 20 vì bài này dùng ngữ nghĩa **ROWS**. Nếu viết {{SUM(value) OVER (PARTITION BY grp ORDER BY value)}} mà không ghi frame, SQL dùng **RANGE** và cả hai dòng đều nhận 20. Trong production, nếu dữ liệu đã nằm trong DB thì để DB tính window function (gần dữ liệu, có index); tự cài trong Java chỉ hợp lý khi dữ liệu đến từ nguồn khác như file hay Kafka stream.`,
    },
  ],
  check: [
    {
      q: 'Lương trong một phòng (giảm dần): 100, 100, 90. {{RANK() OVER (ORDER BY salary DESC)}} trả về gì cho dòng 90?',
      options: ['2', '3', '1', 'NULL'],
      answer: 1,
      explain: `**3 đúng**: RANK cho hai dòng 100 cùng hạng 1, rồi **nhảy cóc** qua hạng 2, nên dòng 90 có hạng 3. **2** là kết quả của {{DENSE_RANK}} (không nhảy cóc); {{ROW_NUMBER}} cũng ra 3 nhưng vì nó đánh số liên tục 1, 2, 3. **1** sai vì 90 nhỏ hơn 100 nên không thể cùng hạng. **NULL** sai vì hàm xếp hạng luôn trả số cho mọi dòng.`,
    },
    {
      q: 'Khi tự viết running total bằng vòng lặp trên dữ liệu có nhiều nhóm, lỗi phổ biến nhất là gì?',
      options: ['Quên sắp xếp danh sách bằng stream thay vì vòng lặp', 'Quên đặt lại tổng về 0 khi bắt đầu nhóm mới', 'Dùng ArrayList thay vì LinkedList', 'Không dùng ConcurrentHashMap'],
      answer: 1,
      explain: `**Phương án 2 đúng**: không reset thì tổng của nhóm sau cộng dồn cả nhóm trước, lỗi này khó thấy khi test chỉ có một nhóm. **Phương án 1** sai: sắp xếp bằng stream hay {{List.sort}} đều cho cùng thứ tự; điều quan trọng là **có** sắp xếp. **Phương án 3** sai: loại list không ảnh hưởng tính đúng. **Phương án 4** sai: bài toán chạy trên một thread; ConcurrentHashMap không giúp gì, và running total vốn phụ thuộc thứ tự nên không thể cộng song song tuỳ ý.`,
    },
    {
      q: 'Hai giao dịch cùng ngày 100 và 200. {{SUM(amount) OVER (ORDER BY tx_date)}} (không ghi frame) trả về gì cho hai dòng đó, nếu trước ngày đó tổng là 0?',
      options: ['100 và 300', '300 và 300', '100 và 200', 'Tổng toàn bảng cho mọi dòng'],
      answer: 1,
      explain: `**300 và 300 đúng**: có ORDER BY mà không ghi frame thì mặc định là {{RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW}}; hai dòng cùng {{tx_date}} là peer nên được cộng cùng lúc. **100 và 300** là kết quả của frame {{ROWS}} (cộng từng dòng), muốn vậy phải ghi rõ ROWS. **100 và 200** chỉ là giá trị từng dòng, không phải tổng lũy kế. **Tổng toàn bảng** là hành vi khi **không có** ORDER BY trong OVER (frame là cả nhóm).`,
    },
  ],
  related: ['sql-001', 'sql-005', 'sql-006'],
  tags: ['window function', 'row_number', 'rank', 'running total', 'frame'],
},
{
  id: 'lesson-sql-004',
  track: 'sql',
  order: 4,
  title: 'Window function từ gốc: ROW_NUMBER, RANK, DENSE_RANK, LAG và running total',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giải thích PARTITION BY, ORDER BY trong OVER và phân biệt ROW_NUMBER, RANK, DENSE_RANK khi có giá trị bằng nhau (tie)',
    'Mô phỏng running total (SUM OVER ORDER BY) và LAG bằng Java thuần, hiểu frame mặc định RANGE vs ROWS',
    'Giải quyết bài toán thật: top-3 giao dịch lớn nhất mỗi khách và số dư lũy kế theo ngày, tự cài rank/runningTotal đúng ngữ nghĩa SQL',
  ],
  body: `### Window function là gì và vì sao cần
Window function (hàm cửa sổ) là hàm tính giá trị **trên một tập dòng liên quan** nhưng vẫn **giữ nguyên từng dòng** (không gộp như GROUP BY). GROUP BY gom 1.000 giao dịch của 10 khách thành 10 dòng; window function giữ 1.000 dòng và thêm cột như "thứ hạng giao dịch này trong khách" hay "tổng lũy kế tới thời điểm này".

~~~sql
-- Top-3 giao dịch lớn nhất mỗi khách
SELECT * FROM (
  SELECT customer_id, tx_id, amount,
         RANK() OVER (PARTITION BY customer_id ORDER BY amount DESC) AS rk
  FROM transaction
) t WHERE rk <= 3;

-- Số dư lũy kế theo ngày (sao kê)
SELECT customer_id, tx_date, amount,
       SUM(amount) OVER (PARTITION BY customer_id ORDER BY tx_date, tx_id
                         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS balance
FROM transaction;
~~~

Cú pháp {{OVER(...)}} có ba phần:
- **PARTITION BY**: chia dữ liệu thành các nhóm độc lập (mỗi khách một cửa sổ). Giống GROUP BY về cách chia nhóm, nhưng không gộp dòng. Bỏ qua thì cả bảng là một nhóm.
- **ORDER BY**: thứ tự dòng bên trong mỗi nhóm. Quyết định ai đứng trước, ai đứng sau khi xếp hạng hay cộng dồn.
- **Frame** (khung): với hàm tổng hợp như SUM/AVG, frame nói "cộng những dòng nào so với dòng hiện tại". Hàm xếp hạng (ROW_NUMBER, RANK, DENSE_RANK) và LAG/LEAD bỏ qua frame.

### ROW_NUMBER, RANK, DENSE_RANK: khác nhau khi tie (bằng nhau)
Tie (hòa) là khi hai dòng có cùng giá trị ORDER BY. Ví dụ top giao dịch theo amount giảm dần trong một khách: 500, 500, 300.

| amount | ROW_NUMBER | RANK | DENSE_RANK |
|---|---|---|---|
| 500 | 1 | 1 | 1 |
| 500 | 2 | 1 | 1 |
| 300 | 3 | 3 | 2 |

- {{ROW_NUMBER()}}: luôn 1, 2, 3... không bao giờ trùng, dù tie. Dòng nào nhận 1 hay 2 khi tie là **không xác định** nếu ORDER BY không đủ phân biệt; thêm cột duy nhất ({{tx_id}}) để ổn định.
- {{RANK()}}: dòng tie cùng hạng; hạng sau **nhảy** đúng bằng số dòng tie. Hai người đồng hạng 1 thì người tiếp theo là hạng 3 (bỏ hạng 2). Đây là cách xếp hạng thể thao.
- {{DENSE_RANK()}}: dòng tie cùng hạng; hạng sau **không nhảy**, luôn tăng 1. Đồng hạng 1 thì người tiếp theo là hạng 2. Dùng cho "mức giá cao thứ hai" (lấy DENSE_RANK = 2).

Bài toán "top-3 giao dịch lớn nhất mỗi khách": dùng {{RANK}} hay {{DENSE_RANK}} tùy yêu cầu. Nếu có 5 giao dịch cùng đứng top 1, {{WHERE rk <= 3}} với RANK sẽ trả cả 5 (vì tất cả đều rank 1 <= 3); đây thường là hành vi mong muốn ("ba mức cao nhất" nghĩa là mọi dòng thuộc ba mức đó).

### Running total và frame mặc định (bẫy RANGE)
Running total (tổng lũy kế) cộng dồn từ đầu nhóm tới dòng hiện tại, dùng cho sao kê số dư. Cú pháp an toàn:

~~~sql
SUM(amount) OVER (PARTITION BY customer_id ORDER BY tx_date, tx_id
                  ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)
~~~

**Bẫy**: nếu có ORDER BY mà **không ghi frame**, chuẩn SQL mặc định dùng {{RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW}}. RANGE coi các dòng có **cùng giá trị ORDER BY** là "đồng hạng" (peer) và cộng tất cả chúng vào cùng lúc. Ví dụ hai giao dịch cùng ngày 100 và 200: với RANGE cả hai dòng đều nhận tổng 300; với ROWS thì dòng đầu nhận 100, dòng sau nhận 300 (cộng từng dòng). Sao kê cần ROWS và thêm tie-breaker ({{tx_id}}) để thứ tự xác định.

Không có ORDER BY trong OVER thì frame là **toàn bộ partition**: {{SUM(amount) OVER (PARTITION BY customer_id)}} trả tổng của khách trên mọi dòng của khách đó.

### LAG: nhìn về dòng trước
{{LAG(expr, offset, default) OVER (PARTITION BY ... ORDER BY ...)}} trả giá trị {{expr}} của dòng đứng trước {{offset}} vị trí trong cùng partition (mặc định offset=1). Dòng đầu partition không có dòng trước thì trả {{default}} (mặc định NULL). Dùng để tính chênh lệch so với giao dịch trước: {{amount - LAG(amount) OVER (...)}}. {{LEAD}} là ngược lại, nhìn về dòng sau.

~~~sql
-- Chênh lệch so với giao dịch trước của cùng khách
SELECT customer_id, tx_id, amount,
       amount - LAG(amount, 1, 0) OVER (PARTITION BY customer_id ORDER BY tx_date, tx_id) AS delta
FROM transaction;
~~~

### DB tính thế nào (để hiểu chi phí)

~~~flow
title: WindowAgg sắp một lần rồi duyệt một lần từng nhóm
dir: TB
src[Dòng đầu vào] -> srt[Sắp theo partition và thứ tự OVER]
srt -> scan[WindowAgg duyệt từng dòng]
scan -> same{Cùng partition với dòng trước?}
same -> keep[Cộng tiếp vào rank/tổng đang giữ]: có
same -> reset[Reset rank và tổng cho nhóm mới]: không
keep -> out[Gắn kết quả lên dòng hiện tại]
reset -> init[Khởi tạo trạng thái của dòng đầu]
init -> out
~~~
Mấu chốt là reset khi đổi partition; quên bước này làm tổng của khách sau dính dữ liệu khách trước.

PostgreSQL hiện node {{WindowAgg}} trong EXPLAIN, thường nằm trên một {{Sort}} theo (PARTITION BY, ORDER BY). Sau khi sắp, WindowAgg **duyệt một lần** giữ trạng thái nhỏ (số thứ tự, rank hiện tại, tổng, giá trị dòng trước) và reset khi sang partition mới. Chi phí chính là sort O(n log n); index {{(customer_id, tx_date, tx_id)}} có thể bỏ bước sort. Tự cài trong Java (bài tập) làm đúng như vậy: sort chỉ số rồi duyệt một lần.

| Hàm | Tie (hòa) | Nhảy hạng | Dùng khi |
|---|---|---|---|
| ROW_NUMBER | không trùng, gán tùy ý | không | cần đúng N dòng, phân trang ổn định (thêm tie-breaker) |
| RANK | cùng hạng | có (nhảy) | xếp hạng kiểu thể thao, "top-N mức" |
| DENSE_RANK | cùng hạng | không | "mức cao thứ K", cấp bậc liên tục |

> Pitfall thực tế: dùng {{ROW_NUMBER}} để lấy "top-3 mỗi nhóm" rồi gặp tie — bạn cắt ngẫu nhiên một người đồng hạng và bỏ người kia, gây tranh cãi dữ liệu. Nếu ý nghĩa là "ba mức cao nhất", dùng RANK/DENSE_RANK. Pitfall khác: quên reset trạng thái khi sang partition mới (tổng/rank của khách B dính khách A) — test có partition xen kẽ sẽ bắt lỗi này.

> Senior tip: "Top-N mỗi nhóm" trước PG 15 buộc tính rank cho mọi dòng rồi lọc ngoài. PG 15+ nhận điều kiện {{rk <= N}} và dừng sớm từng nhóm ({{Run Condition}}). Với bảng rất lớn và ít nhóm, {{CROSS JOIN LATERAL (SELECT ... WHERE customer_id = c.id ORDER BY amount DESC LIMIT 3) t}} tận dụng index {{(customer_id, amount DESC)}} thường nhanh hơn. Đừng nhét {{LIMIT}} vào subquery định nghĩa ROW_NUMBER để "tối ưu" — đó là top-N toàn bảng, không phải mỗi nhóm.

### Liên hệ phỏng vấn
Câu hay gặp: "Phân biệt ROW_NUMBER, RANK, DENSE_RANK", "Tính số dư lũy kế / lấy giao dịch lớn thứ hai mỗi khách", "Frame mặc định của SUM OVER ORDER BY là gì". Trả lời tốt: nêu rõ hành vi khi tie (nhảy hay không), nhắc bẫy RANGE vs ROWS cho running total, thêm tie-breaker để ổn định, và nói DB tính bằng sort + duyệt một lần (WindowAgg). Nếu môi trường không có window function (MySQL 5.x cũ), có thể dùng biến người dùng hoặc self-join nhưng phải nói rõ đánh đổi về tính đúng và hiệu năng.`,
  exercises: [
    {
      title: 'Tự cài RANK, DENSE_RANK và running total đúng ngữ nghĩa SQL',
      prompt: `{{Row}} có sẵn: {{group}} (String, khóa partition) và {{amount}} (int, giá trị xếp hạng/cộng dồn). Viết lớp {{Window}} mô phỏng ngữ nghĩa SQL:

~~~sql
RANK()       OVER (PARTITION BY group ORDER BY amount DESC)
DENSE_RANK() OVER (PARTITION BY group ORDER BY amount DESC)
SUM(amount)  OVER (PARTITION BY group ORDER BY amount DESC
                   ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)
~~~

- {{rank(rows, dense)}}: {{dense=false}} trả RANK, {{dense=true}} trả DENSE_RANK. Trả {{List<Integer>}} thẳng hàng với đầu vào: phần tử {{i}} là hạng của {{rows.get(i)}}.
- {{runningTotal(rows)}}: trả {{List<Long>}} thẳng hàng với đầu vào, cộng dồn theo thứ tự {{amount}} giảm dần trong mỗi nhóm (frame ROWS: cộng từng dòng một). Dùng {{long}}.
- Trong một partition, sắp theo {{amount}} **giảm dần**. Tie (cùng group, cùng amount): các dòng tie nhận **cùng hạng**; khi duyệt để cộng dồn (ROWS), dòng đứng trước trong danh sách đầu vào được xử lý trước (sắp xếp ổn định).
- RANK nhảy hạng: sau {{k}} dòng cùng hạng {{r}}, hạng tiếp theo là {{r + k}}. DENSE_RANK không nhảy: {{r + 1}}.
- Đầu vào có thể lộn xộn, partition xen kẽ. **Không được sửa** danh sách đầu vào.`,
      starter: `class Row {
    final String group;
    final int amount;
    Row(String group, int amount) { this.group = group; this.amount = amount; }
}

class Window {
    List<Integer> rank(List<Row> rows, boolean dense) {
        throw new UnsupportedOperationException("TODO");
    }

    List<Long> runningTotal(List<Row> rows) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static Row r(String g, int a) { return new Row(g, a); }

    public static void main(String[] args) {
        Window w = new Window();
        check("RANK with tie skips next rank", () -> {
            // desc by amount: 500,500,300 -> ranks 1,1,3
            eq(List.of(1, 1, 3), w.rank(List.of(r("A", 500), r("A", 500), r("A", 300)), false));
        });
        check("DENSE_RANK with tie does not skip", () -> {
            eq(List.of(1, 1, 2), w.rank(List.of(r("A", 500), r("A", 500), r("A", 300)), true));
        });
        check("rank per partition, interleaved input, aligned to input order", () -> {
            // A sorted desc: 30(idx1)->1, 10(idx3)->2 ; B: 20(idx0)->1, 5(idx2)->2
            eq(List.of(1, 1, 2, 2),
               w.rank(List.of(r("B", 20), r("A", 30), r("B", 5), r("A", 10)), false));
        });
        check("RANK skip accumulates across multiple ties", () -> {
            // 9,9,9,5,5,1 -> 1,1,1,4,4,6
            eq(List.of(1, 1, 1, 4, 4, 6),
               w.rank(List.of(r("G", 9), r("G", 9), r("G", 9), r("G", 5), r("G", 5), r("G", 1)), false));
        });
        check("DENSE_RANK never skips across ties", () -> {
            eq(List.of(1, 1, 1, 2, 2, 3),
               w.rank(List.of(r("G", 9), r("G", 9), r("G", 9), r("G", 5), r("G", 5), r("G", 1)), true));
        });
        check("running total desc per group resets and aligns with input", () -> {
            // X desc: 15(idx1)->15, 5(idx2)->20 ; Y: 7(idx0)->7
            eq(List.of(7L, 15L, 20L),
               w.runningTotal(List.of(r("Y", 7), r("X", 15), r("X", 5))));
        });
        check("running total with ties adds row by row (ROWS) in input order", () -> {
            // sort desc (stable): 30(idx2)->30, 10(idx0)->40, 10(idx1)->50; aligned to input [40,50,30]
            eq(List.of(40L, 50L, 30L),
               w.runningTotal(List.of(r("G", 10), r("G", 10), r("G", 30))));
        });
        check("input list is not modified", () -> {
            List<Row> input = new ArrayList<>(List.of(r("B", 2), r("A", 1), r("B", 1)));
            List<Row> before = new ArrayList<>(input);
            w.rank(input, false);
            w.runningTotal(input);
            for (int i = 0; i < input.size(); i++) {
                if (input.get(i) != before.get(i)) throw new AssertionError("input order changed at " + i);
            }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class Row {
    final String group;
    final int amount;
    Row(String group, int amount) { this.group = group; this.amount = amount; }
}

class Window {
    // Sap chi so theo (group asc, amount desc). List.sort on dinh (stable) -> tie giu thu tu dau vao.
    private static List<Integer> order(List<Row> rows) {
        List<Integer> idx = new ArrayList<>();
        for (int i = 0; i < rows.size(); i++) idx.add(i);
        idx.sort(Comparator.comparing((Integer i) -> rows.get(i).group)
                           .thenComparing((Integer i) -> rows.get(i).amount, Comparator.reverseOrder()));
        return idx;
    }

    List<Integer> rank(List<Row> rows, boolean dense) {
        Integer[] out = new Integer[rows.size()];
        String curGroup = null;
        int prevAmount = 0;
        int curRank = 0;   // rank của dòng vừa xử lý
        int seen = 0;      // số dòng đã thấy trong partition (dùng cho RANK nhảy)
        for (int i : order(rows)) {
            Row r = rows.get(i);
            if (!r.group.equals(curGroup)) {          // sang partition moi: reset
                curGroup = r.group; curRank = 0; seen = 0; prevAmount = 0;
            }
            seen++;
            if (curRank == 0 || r.amount != prevAmount) {
                curRank = dense ? curRank + 1 : seen; // DENSE: +1; RANK: nhay toi vi tri seen
                prevAmount = r.amount;
            }
            // tie (amount == prevAmount, curRank da dat): giu nguyen curRank
            out[i] = curRank;
        }
        return Arrays.asList(out);
    }

    List<Long> runningTotal(List<Row> rows) {
        Long[] out = new Long[rows.size()];
        String curGroup = null;
        long sum = 0;
        for (int i : order(rows)) {
            Row r = rows.get(i);
            if (!r.group.equals(curGroup)) { curGroup = r.group; sum = 0; }
            sum += r.amount;                          // ROWS: cong tung dong mot
            out[i] = sum;
        }
        return Arrays.asList(out);
    }
}`,
      hints: [
        'Sắp xếp một danh sách **chỉ số** theo {{(group, amount giảm dần)}}; dùng {{Comparator.reverseOrder()}} cho amount. {{List.sort}} ổn định nên tie giữ thứ tự đầu vào.',
        'RANK: khi gặp giá trị mới (hoặc đầu partition), đặt {{curRank = seen}} (số dòng đã thấy, tính cả dòng này) — đó là chỗ "nhảy". DENSE_RANK: đặt {{curRank = curRank + 1}}. Khi tie, giữ nguyên {{curRank}}.',
        'Luôn reset (group, rank, seen, sum) khi {{group}} đổi. Ghi kết quả vào {{out[i]}} với {{i}} là chỉ số gốc để thẳng hàng đầu vào.',
      ],
      explain: `### Vì sao RANK dùng {{seen}} còn DENSE_RANK dùng {{+1}}
{{seen}} đếm số dòng đã đi qua trong partition (1,2,3...). Khi một giá trị mới xuất hiện sau một cụm tie, hạng của nó theo RANK chính là vị trí {{seen}} — nên sau 3 dòng hạng 1, {{seen}} của dòng tiếp là 4, hạng nhảy thẳng tới 4. DENSE_RANK thì chỉ quan tâm "đây là mức giá trị khác thứ mấy", nên tăng 1 bất kể cụm tie trước lớn cỡ nào.

### Lỗi hay gặp
- **RANK không nhảy**: gán {{curRank = curRank + 1}} cho cả hai chế độ — ra kết quả DENSE_RANK dù gọi RANK. Test "skip accumulates" bắt lỗi này.
- **Quên reset {{seen}}/sum khi sang partition**: rank/tổng của nhóm B dính nhóm A. Test interleaved bắt.
- **Sửa {{rows}} trực tiếp**: hỏng với {{List.of}} và làm sai dữ liệu người gọi.
- **Trả kết quả theo thứ tự đã sắp** thay vì theo chỉ số gốc: giá trị đúng nhưng gắn nhầm dòng.
- **So sánh String group bằng {{==}}**: phải dùng {{equals}} (hoặc kiểm tra khác null an toàn). Ở đây group đến từ dữ liệu nên dùng {{equals}}.

### LAG thì sao?
Bài này tập trung vào rank/running total. LAG cùng mẫu: trong vòng duyệt đã sắp, giữ {{prevValue}} của dòng trước trong partition (reset khi đổi partition) và ghi {{prevValue}} (hoặc default nếu đầu partition) cho dòng hiện tại. Vì duyệt một lần sau sort nên mọi window function đều O(n log n) do sort + O(n) duyệt.`,
    },
  ],
  check: [
    {
      q: 'Trong một partition, amount giảm dần là 90, 90, 90, 70. {{RANK}} và {{DENSE_RANK}} của dòng 70 lần lượt là?',
      options: ['2 và 2', '3 và 2', '4 và 2', '4 và 4'],
      answer: 2,
      explain: `**4 và 2 đúng**: ba dòng 90 cùng hạng 1. RANK nhảy qua 2, 3 nên dòng 70 là hạng 4. DENSE_RANK không nhảy nên dòng 70 là hạng 2. **2 và 2** sai vì RANK phải nhảy. **3 và 2** sai vì chỉ nhảy 1 bậc (nhầm với "bỏ qua 1 hạng"); RANK nhảy đúng bằng số dòng tie (3 dòng). **4 và 4** sai vì DENSE_RANK không bao giờ nhảy.`,
    },
    {
      q: 'Tại sao {{SUM(amount) OVER (ORDER BY tx_date ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)}} an toàn hơn khi không ghi frame, với sao kê có thể có nhiều giao dịch cùng ngày?',
      options: ['ROWS chạy nhanh hơn RANGE', 'ROWS cộng từng dòng một nên hai giao dịch cùng tx_date không bị gộp thành một tổng như RANGE mặc định', 'RANGE không hỗ trợ SUM', 'ROWS tự động thêm tie-breaker theo id'],
      answer: 1,
      explain: `**Phương án 2 đúng**: mặc định (có ORDER BY, không ghi frame) là RANGE, coi các dòng cùng giá trị ORDER BY là peer và cộng hết chúng vào cùng lúc — hai giao dịch cùng ngày nhận cùng số dư lũy kế, sai cho sao kê. ROWS cộng từng dòng theo thứ tự vật lý trong cửa sổ. **Phương án 1** thường đúng về chi phí nhưng không phải lý do tính đúng. **Phương án 3** sai, RANGE dùng được với SUM. **Phương án 4** sai: ROWS không tự thêm cột; bạn phải tự thêm {{id}} vào ORDER BY để thứ tự tie xác định.`,
    },
    {
      q: 'Lấy "3 giao dịch lớn nhất mỗi khách" và có thể có nhiều giao dịch đồng số tiền lớn nhất. Cách nào hợp nghĩa "ba mức cao nhất" và không cắt ngẫu nhiên?',
      options: ['WHERE ROW_NUMBER() ... <= 3', 'WHERE RANK() ... <= 3 (hoặc DENSE_RANK() <= 3 tùy định nghĩa mức)', 'LIMIT 3 trong subquery định nghĩa window', 'GROUP BY customer_id HAVING COUNT(*) <= 3'],
      answer: 1,
      explain: `**Phương án 2 đúng**: RANK/DENSE_RANK gán cùng hạng cho các dòng tie nên {{rk <= 3}} giữ tất cả dòng thuộc ba mức cao nhất (có thể nhiều hơn 3 dòng), không cắt ngẫu nhiên. **Phương án 1** sai cho yêu cầu này: ROW_NUMBER gán số duy nhất nên cắt bừa một dòng tie. **Phương án 3** sai nghiêm trọng: LIMIT trong subquery window lấy top-3 **toàn bảng** rồi mới partition, không phải mỗi khách. **Phương án 4** hoàn toàn sai nghĩa (đếm số giao dịch, không xếp hạng theo amount).`,
    },
  ],
  related: ['sql-001', 'sql-005', 'sql-006'],
  tags: ['window function', 'row_number', 'rank', 'dense_rank', 'running total', 'lag', 'partition by'],
},
{
  id: 'lesson-sql-005',
  track: 'sql',
  order: 5,
  title: 'Thuật toán JOIN mà database dùng: nested loop, hash join, merge join và đọc EXPLAIN',
  level: 'senior',
  minutes: 30,
  goals: [
    'Mô tả cách nested loop, hash join, merge join hoạt động và khi nào optimizer (bộ tối ưu) chọn từng loại',
    'Giải thích vì sao JOIN thiếu index trở thành nested loop chậm (n × m) và null key không khớp trong equi-join',
    'Đọc EXPLAIN (PostgreSQL) ở mức nhận ra Hash Join / Nested Loop / Merge Join / Seq Scan và biết bước xử lý đầu tiên',
  ],
  body: `### JOIN trong SQL chỉ nói "muốn gì", DB tự chọn "làm thế nào"
Khi bạn viết {{SELECT ... FROM orders o JOIN customer c ON o.customer_id = c.id}}, bạn mô tả kết quả mong muốn. **Optimizer** (bộ tối ưu truy vấn, thành phần của DB quyết định kế hoạch thực thi) ước lượng kích thước dữ liệu và chọn thuật toán join. Ba thuật toán chính: nested loop, hash join, merge join. Hiểu chúng giúp bạn đọc EXPLAIN và biết vì sao một câu JOIN bỗng chậm.

Quy ước: bảng duyệt vòng ngoài là **outer/build/probe** tùy ngữ cảnh, bảng tra vòng trong là **inner**.

### Nested loop join
Đơn giản nhất: với mỗi dòng outer, tìm dòng khớp trong inner.

~~~java
// nested loop co ban (khong index tren inner)
for (Row o : outer) {
    for (Row i : inner) {            // duyet toan bo inner cho MOI dong outer
        if (eq(o.key, i.key)) emit(o, i);
    }
}
~~~

- Không index trên inner: **n × m** phép so sánh (n dòng outer, m dòng inner). Hai bảng 10.000 dòng = 100 triệu so sánh.
- Inner có index (B-tree) trên khóa join: vòng trong tra cây ~{{log2(m)}} bước, tổng **n × log m**. Outer 100 dòng, inner 10 triệu có index: ~2.400 bước.
- DB chọn khi: outer rất nhỏ (sau lọc WHERE) và inner có index; hoặc join **không phải đẳng thức** ({{a.ts BETWEEN b.start AND b.end}}) — hash/merge không dùng được cho điều kiện phi {{=}}.

### Hash join
Chạy hai pha, chỉ dùng cho **equi-join** (so bằng {{=}}):
1. **Build**: đọc bên **nhỏ hơn**, đưa mỗi dòng vào bảng băm (hash table, cấu trúc tra cứu theo khóa trung bình O(1)) theo khóa join.
2. **Probe**: đọc bên lớn, băm khóa rồi tra bảng băm để tìm dòng khớp.

Tổng ~**O(n + m)**: đọc mỗi bên một lần. Bộ nhớ cần cỡ bên build; PostgreSQL giới hạn bởi {{work_mem}}. Tràn bộ nhớ thì chia batch ghi tạm đĩa (chậm). DB chọn hash join khi hai bên đều lớn và join bằng {{=}}.

Sơ đồ dưới đây minh họa hai pha của hash join và điều kiện bảng băm vừa RAM:

~~~flow
title: Hash join: build rồi probe
dir: TB
build[Build: đọc bảng nhỏ, băm theo khoá join]
probe[Probe: đọc bảng lớn, tra bảng băm O(1)]
fit{Bảng băm vừa RAM?}
fit -> ok[O(n + m): đọc mỗi bên một lần]: có
fit -> spill[Chia batch, ghi tạm ra đĩa]: không
ok -> result[Kết quả join: giống nested loop/merge]
spill -> result
~~~

### Merge join
Nếu **cả hai bên đã sắp xếp** theo khóa join (nhờ index hoặc nhờ sort), dùng hai con trỏ đi song song như pha merge của merge sort: khóa bên nào nhỏ hơn thì tiến con trỏ bên đó. ~**O(n + m)** nếu đã có thứ tự, cộng O(n log n) nếu phải sort. Cần join bằng {{=}}. Ít phổ biến hơn hash join trên dữ liệu không có sẵn thứ tự, nhưng rất tốt khi index đã cho thứ tự.

| Thuật toán | Xấp xỉ chi phí | Bộ nhớ | Điều kiện join | Khi optimizer chọn |
|---|---|---|---|---|
| Nested loop (no index) | n × m | rất ít | bất kỳ | inner rất nhỏ, hiếm khi tốt với bảng lớn |
| Nested loop (index) | n × log m | ít | bất kỳ | outer nhỏ, inner lớn có index (OLTP điển hình) |
| Hash join | n + m | bảng băm cỡ bên nhỏ | chỉ {{=}} | hai bên lớn, equi-join, đủ RAM |
| Merge join | n+m (+ sort) | ít nếu đã sort | chỉ {{=}} | hai bên đã sắp theo khóa / sau sort |

### Vì sao thiếu index làm JOIN chậm
Câu chuyện hay gặp: {{orders JOIN customer ON orders.customer_id = customer.id}}. {{customer.id}} là khóa chính nên có index; nhưng nếu lọc {{orders}} ra 50.000 dòng và {{customer}} bị quét theo cách ngược (hoặc planner chọn nested loop với inner là Seq Scan trên bảng lớn) mà **thiếu index trên khóa join phía inner**, vòng trong thành duyệt toàn bảng lặp lại. 50.000 × (quét bảng) = hàng tỷ phép đọc. Thêm index trên cột join (hoặc để planner chọn hash join) đưa về n log m hoặc n+m.

### Null key không khớp trong equi-join (ngữ nghĩa SQL)
Trong SQL, {{NULL = NULL}} cho kết quả **UNKNOWN** (không phải TRUE), nên dòng có khóa join là NULL **không khớp** với dòng nào, kể cả dòng khác cũng NULL. Đây là hành vi bắt buộc của equi-join. Mô phỏng join bằng Java phải giữ đúng ngữ nghĩa này (bài tập kiểm tra).

### Đọc EXPLAIN (PostgreSQL) ở mức nhận ra thuật toán
{{EXPLAIN ANALYZE}} chạy thật câu lệnh và in kế hoạch. Bạn cần nhận ra:

~~~text
Hash Join  (actual time=1.2..45.6 rows=4820 loops=1)
  Hash Cond: (o.customer_id = c.id)
  ->  Seq Scan on orders o  (actual ... rows=50000 loops=1)
  ->  Hash  (actual ... rows=12000 loops=1)
        ->  Seq Scan on customer c  (actual ... rows=12000 loops=1)
~~~

~~~text
Nested Loop  (actual time=0.1..8200.0 rows=4820 loops=1)
  ->  Seq Scan on orders o  (actual ... rows=50000 loops=1)
  ->  Seq Scan on customer c  (actual ... rows=1 loops=50000)
        Filter: (c.id = o.customer_id)
~~~

Nhận biết:
- {{Hash Join}} / {{Hash Cond}}: hash join. {{Seq Scan}} hai bên + node {{Hash}} là bình thường khi bảng vừa/lớn.
- {{Nested Loop}} với inner là {{Seq Scan}} và {{loops}} lớn (50.000): inner bị quét lặp lại 50.000 lần — dấu hiệu kinh điển của thiếu index trên khóa join hoặc ước lượng sai.
- {{Merge Join}} / {{Merge Cond}}: merge join, thường kèm {{Index Scan}} (đã có thứ tự) hoặc {{Sort}}.
- {{Seq Scan}} (quét tuần tự toàn bảng) không xấu tuyệt đối; xấu khi lặp lại nhiều lần ({{loops}} lớn) hoặc trên bảng rất lớn mà chỉ cần ít dòng có index phù hợp.

> Pitfall thực tế: tin planner tuyệt đối. Planner chọn theo **ước lượng**; thống kê cũ (chưa {{ANALYZE}} sau import lớn) khiến nó tưởng outer nhỏ nên chọn nested loop, thực tế outer lớn và query chết đứng. Bước đầu khi join chậm: {{EXPLAIN (ANALYZE, BUFFERS)}} rồi so {{rows}} ước lượng với {{actual rows}} — lệch > 10 lần là manh mối lớn. Sửa bằng {{ANALYZE}}, thêm index đúng, hoặc (cẩn thận) ép kế hoạch chỉ để chẩn đoán.

> Senior tip: trên PostgreSQL, {{enable_nestloop = off}} (đặt tạm cho session) là cách chẩn đoán nhanh: nếu tắt nested loop mà query hết chậm, vấn đề là planner chọn sai nested loop (thường do ước lượng sai hoặc thiếu index) — đừng để cờ này bật lâu dài trong production. Hash join tốn {{work_mem}}; nếu EXPLAIN hiện {{Batches > 1}} trên node Hash thì bảng băm tràn đĩa, cân nhắc tăng {{work_mem}} cho session/query đó (không tăng global bừa bãi).

### Liên hệ phỏng vấn
Câu hay gặp: "DB join hai bảng thế nào?", "Query join chậm, bạn làm gì?", "Khác nhau hash join và nested loop". Trả lời tốt: nêu ba thuật toán + chi phí (n×m, n×log m, n+m) + điều kiện ({{=}} cho hash/merge), nói optimizer chọn theo ước lượng/kích thước/index, và đưa quy trình: EXPLAIN ANALYZE → nhận thuật toán/loops/rows lệch → kiểm tra index khóa join → ANALYZE thống kê. Nhắc null key không khớp là điểm cộng thể hiện hiểu ngữ nghĩa SQL.`,
  exercises: [
    {
      title: 'Nested loop, hash join, merge join: kết quả giống nhau và đếm phép so sánh',
      prompt: `{{Row}} có sẵn: {{key}} ({{Integer}}, có thể {{null}}) và {{val}} (String). Viết lớp {{Joins}} cài ba thuật toán equi-join trên {{key}} ({{left.key = right.key}}). Mỗi cặp kết quả là một mảng 2 phần tử String: {{left.val}} rồi {{right.val}} (trái trước, phải sau). Thứ tự các cặp trong kết quả không quan trọng.

Quy tắc (giống SQL): **key {{null}} không khớp với bất kỳ dòng nào**, kể cả key {{null}} khác. Key trùng: 1 dòng trái khớp 2 dòng phải → 2 cặp.

- {{nestedLoop(left, right)}}: duyệt mọi cặp. Mỗi lần kiểm tra một cặp {{(l, r)}} (kể cả khi key null khiến không thể khớp) tính là **1 phép so sánh**. Trả số so sánh qua {{getComparisons()}} (đặt lại 0 mỗi lần gọi).
- {{hashJoin(left, right)}}: build bảng băm từ bên **nhỏ hơn** (size bằng nhau chọn {{left}}), probe bên còn lại. Mỗi lần tra/kiểm tra khớp cho một dòng probe tính **1 phép so sánh** (đếm số dòng probe được xét tra cứu; bỏ qua dòng probe có key null không tra). {{getComparisons()}} đặt lại 0 mỗi lần gọi.
- {{mergeJoin(left, right)}}: giả sử đầu vào **chưa** sắp; hãy copy và sắp hai bên theo {{key}} tăng dần ({{null}} xếp cuối), rồi merge bằng hai con trỏ. Mỗi lần bạn so sánh hai khóa để quyết định tiến con trỏ (hoặc để phát hiện khớp) tính **1 phép so sánh**. Xử lý đúng key trùng (nhóm nhiều dòng cùng key ở cả hai bên). {{getComparisons()}} đặt lại 0 mỗi lần gọi.

Ba hàm phải trả **cùng tập cặp** (bỏ qua thứ tự) trên cùng dữ liệu.`,
      starter: `class Row {
    final Integer key;   // co the null
    final String val;
    Row(Integer key, String val) { this.key = key; this.val = val; }
}

class Joins {
    private long comparisons = 0;
    long getComparisons() { return comparisons; }

    List<String[]> nestedLoop(List<Row> left, List<Row> right) {
        throw new UnsupportedOperationException("TODO");
    }

    List<String[]> hashJoin(List<Row> left, List<Row> right) {
        throw new UnsupportedOperationException("TODO");
    }

    List<String[]> mergeJoin(List<Row> left, List<Row> right) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static List<String> norm(List<String[]> pairs) {
        List<String> out = new ArrayList<>();
        for (String[] p : pairs) out.add(p[0] + "|" + p[1]);
        Collections.sort(out);
        return out;
    }
    static Row r(Integer k, String v) { return new Row(k, v); }

    public static void main(String[] args) {
        Joins j = new Joins();
        List<Row> L1 = List.of(r(1, "a"), r(2, "b"), r(3, "c"));
        List<Row> R1 = List.of(r(2, "x"), r(3, "y"), r(4, "z"));

        check("nested loop basic and count n*m", () -> {
            eq(List.of("b|x", "c|y"), norm(j.nestedLoop(L1, R1)));
            eq(9L, j.getComparisons());
        });
        check("hash join basic matches nested loop", () -> {
            eq(norm(j.nestedLoop(L1, R1)), norm(j.hashJoin(L1, R1)));
        });
        check("merge join basic matches nested loop", () -> {
            eq(norm(j.nestedLoop(L1, R1)), norm(j.mergeJoin(L1, R1)));
        });
        check("null key never matches (all three)", () -> {
            List<Row> L = List.of(r(null, "n1"), r(1, "a"));
            List<Row> R = List.of(r(null, "n2"), r(1, "b"));
            List<String> expect = List.of("a|b");
            eq(expect, norm(j.nestedLoop(L, R)));
            eq(expect, norm(j.hashJoin(L, R)));
            eq(expect, norm(j.mergeJoin(L, R)));
        });
        check("duplicate keys produce all pairs (all three)", () -> {
            List<Row> L = List.of(r(1, "a1"), r(1, "a2"));
            List<Row> R = List.of(r(1, "b1"), r(1, "b2"), r(2, "c"));
            List<String> expect = List.of("a1|b1", "a1|b2", "a2|b1", "a2|b2");
            eq(expect, norm(j.nestedLoop(L, R)));
            eq(expect, norm(j.hashJoin(L, R)));
            eq(expect, norm(j.mergeJoin(L, R)));
        });
        check("hash join builds from smaller side and probes larger (count)", () -> {
            List<Row> small = List.of(r(1, "s"));
            List<Row> big = new ArrayList<>();
            for (int i = 0; i < 20; i++) big.add(r(i, "b" + i));
            j.hashJoin(small, big); // build small(1), probe big(20)
            eq(20L, j.getComparisons());
            j.hashJoin(big, small); // build small(1), probe big(20) regardless of arg order
            eq(20L, j.getComparisons());
        });
        check("nested loop far more comparisons than hash/merge on larger input", () -> {
            List<Row> left = new ArrayList<>(), right = new ArrayList<>();
            for (int i = 0; i < 30; i++) left.add(r(i, "L" + i));
            for (int i = 0; i < 40; i++) right.add(r(i % 30, "R" + i));
            List<String> nl = norm(j.nestedLoop(left, right)); eq(1200L, j.getComparisons());
            List<String> hj = norm(j.hashJoin(left, right)); long hc = j.getComparisons();
            List<String> mj = norm(j.mergeJoin(left, right)); long mc = j.getComparisons();
            eq(nl, hj); eq(nl, mj);
            if (!(hc < 1200L && mc < 1200L)) throw new AssertionError("expected hash/merge fewer comparisons than 1200, got hash=" + hc + " merge=" + mc);
        });
        check("unsorted input handled by merge join", () -> {
            List<Row> L = List.of(r(3, "c"), r(1, "a"), r(2, "b"));
            List<Row> R = List.of(r(2, "x"), r(4, "z"), r(1, "y"));
            eq(List.of("a|y", "b|x"), norm(j.mergeJoin(L, R)));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class Row {
    final Integer key;   // co the null
    final String val;
    Row(Integer key, String val) { this.key = key; this.val = val; }
}

class Joins {
    private long comparisons = 0;
    long getComparisons() { return comparisons; }

    private static boolean keyEq(Integer a, Integer b) {
        if (a == null || b == null) return false; // SQL: NULL khong khop NULL
        return a.equals(b);
    }

    List<String[]> nestedLoop(List<Row> left, List<Row> right) {
        comparisons = 0;
        List<String[]> out = new ArrayList<>();
        for (Row l : left) {
            for (Row r : right) {
                comparisons++;                 // mỗi cặp được kiểm tra
                if (keyEq(l.key, r.key)) out.add(new String[]{l.val, r.val});
            }
        }
        return out;
    }

    List<String[]> hashJoin(List<Row> left, List<Row> right) {
        comparisons = 0;
        boolean buildLeft = left.size() <= right.size();
        List<Row> build = buildLeft ? left : right;
        List<Row> probe = buildLeft ? right : left;
        // build: bo qua key null (khong the khop), gom theo key
        Map<Integer, List<Row>> table = new HashMap<>();
        for (Row b : build) {
            if (b.key == null) continue;
            table.computeIfAbsent(b.key, k -> new ArrayList<>()).add(b);
        }
        List<String[]> out = new ArrayList<>();
        for (Row p : probe) {
            if (p.key == null) continue;       // null khong tra cuu
            comparisons++;                     // một lần tra/kiểm tra cho dòng probe
            List<Row> matches = table.get(p.key);
            if (matches == null) continue;
            for (Row b : matches) {
                Row l = buildLeft ? b : p;
                Row r = buildLeft ? p : b;
                out.add(new String[]{l.val, r.val});
            }
        }
        return out;
    }

    List<String[]> mergeJoin(List<Row> left, List<Row> right) {
        comparisons = 0;
        Comparator<Row> cmp = (a, b) -> {
            if (a.key == null && b.key == null) return 0;
            if (a.key == null) return 1;       // null cuoi
            if (b.key == null) return -1;
            return Integer.compare(a.key, b.key);
        };
        List<Row> L = new ArrayList<>(left); L.sort(cmp);
        List<Row> R = new ArrayList<>(right); R.sort(cmp);
        // bỏ qua dưới null (null không khớp) bằng cách giới hạn phạm vi không-null
        int lEnd = L.size(); while (lEnd > 0 && L.get(lEnd - 1).key == null) lEnd--;
        int rEnd = R.size(); while (rEnd > 0 && R.get(rEnd - 1).key == null) rEnd--;
        List<String[]> out = new ArrayList<>();
        int i = 0, j = 0;
        while (i < lEnd && j < rEnd) {
            comparisons++;
            int c = Integer.compare(L.get(i).key, R.get(j).key);
            if (c < 0) { i++; }
            else if (c > 0) { j++; }
            else {
                // khớp: xuất tích Descartes của nhóm key bằng nhau ở cả hai bên
                int key = L.get(i).key;
                int jStart = j;
                while (i < lEnd && L.get(i).key.equals(key)) {
                    int jj = jStart;
                    while (jj < rEnd && R.get(jj).key.equals(key)) {
                        out.add(new String[]{L.get(i).val, R.get(jj).val});
                        jj++;
                    }
                    i++;
                }
                j = jStart;
                while (j < rEnd && R.get(j).key.equals(key)) j++;
            }
        }
        return out;
    }
}`,
      hints: [
        'Null key: trong {{keyEq}} trả false nếu bên nào null. Hash join: đừng đưa key null vào bảng băm và đừng probe bằng key null. Merge join: xếp null xuống cuối rồi chỉ duyệt phần không-null.',
        'Hash join build từ bên nhỏ: chọn {{build/probe}} theo size, nhớ cờ để ghép cặp vẫn theo thứ tự {{left.val, right.val}}. Dùng {{Map<Integer, List<Row>>}} vì key có thể trùng.',
        'Merge join với key trùng: khi hai con trỏ gặp khóa bằng nhau, phải phát hết cặp (mọi dòng trái trong nhóm × mọi dòng phải trong nhóm), rồi nhảy cả hai con trỏ qua hết nhóm đó. So sánh khóa để quyết định tiến con trỏ mới tính là comparison.',
      ],
      explain: `### Vì sao ba thuật toán ra cùng kết quả
Chúng cùng thực hiện equi-join {{left.key = right.key}} với cùng ngữ nghĩa (null không khớp, key trùng sinh nhiều cặp). Khác nhau chỉ là **cách tìm** cặp khớp: nested loop thử mọi cặp, hash join tra bảng băm, merge join tận dụng thứ tự. Đó là lý do optimizer coi chúng là các kế hoạch thay thế cho cùng một câu SQL.

### Số phép so sánh phản ánh điều gì
- Nested loop: luôn {{n*m}} (test 30×40 = 1200) — tệ nhất khi hai bên lớn, đúng như Seq Scan lồng nhau với {{loops}} lớn trong EXPLAIN.
- Hash join: ~số dòng probe (sau khi bỏ null) vì mỗi dòng tra băm O(1) — tương ứng đọc mỗi bên một lần.
- Merge join: số lần so sánh để tiến hai con trỏ trên dữ liệu đã sort ~tuyến tính theo n+m (cộng chi phí sort bạn không đếm ở đây). Khi dữ liệu đã có thứ tự sẵn (từ index), merge join rất rẻ.

### Lỗi hay gặp
- **Coi {{null == null}} là khớp**: sai ngữ nghĩa SQL; dùng {{equals}} sau khi loại null, hoặc kiểm tra null trả false.
- **Hash join quên key trùng**: dùng {{Map<Integer, Row>}} ghi đè → mất cặp.
- **Hash join đảo trái/phải** khi build từ bên right: cặp trả về bị ngược thứ tự.
- **Merge join không gom nhóm key trùng**: chỉ ghép một cặp rồi tiến một con trỏ → mất các cặp còn lại trong nhóm.
- **Đếm comparison sai quy ước**: không ảnh hưởng tính đúng kết quả nhưng làm bạn hiểu sai chi phí; bám theo mô tả (nested loop: mỗi cặp; hash: mỗi lần tra probe).

### Liên hệ EXPLAIN
Nested loop 1200 so sánh ở bài tập tương tự {{Nested Loop}} với {{loops}} lớn và inner scan lặp lại. Hash join "đọc mỗi bên một lần" tương tự node {{Hash Join}} ({{Hash}} build một lần, probe scan một lần). Merge join tương tự {{Merge Join}} trên {{Index Scan}} đã có thứ tự. Khi bạn thấy {{Nested Loop}} + {{Seq Scan}} + {{loops}} lớn, câu hỏi đầu tiên: "có index trên khóa join không, thống kê có đúng không?"`,
    },
  ],
  check: [
    {
      q: 'Trong equi-join SQL {{A JOIN B ON A.k = B.k}}, hai dòng có {{A.k = NULL}} và {{B.k = NULL}} có khớp nhau không?',
      options: ['Có, vì cả hai đều NULL', 'Không, vì {{NULL = NULL}} cho kết quả UNKNOWN nên không khớp trong join', 'Có, nếu dùng hash join', 'Chỉ khớp khi dùng {{IS NOT DISTINCT FROM}} ngầm'],
      answer: 1,
      explain: `**Phương án 2 đúng**: trong SQL ba giá trị (TRUE/FALSE/UNKNOWN), {{NULL = NULL}} là UNKNOWN; điều kiện join chỉ nhận TRUE, nên cặp NULL-NULL không được phát ra. **Phương án 1** sai vì nhầm logic hai giá trị. **Phương án 3** sai: thuật toán (hash/nested/merge) không đổi ngữ nghĩa SQL. **Phương án 4** sai: join thông thường dùng {{=}}, không tự dùng {{IS NOT DISTINCT FROM}} (toán tử coi hai NULL là bằng nhau, PostgreSQL hỗ trợ nhưng phải viết rõ).`,
    },
    {
      q: 'EXPLAIN ANALYZE hiện {{Nested Loop}}; node inner là {{Seq Scan on customer}} với {{loops=50000}}. Dấu hiệu này thường nghĩa là gì và xử lý đầu tiên là gì?',
      options: ['Hash join bị tắt; bật lại là hết chậm', 'Inner bị quét toàn bộ 50.000 lần, thường do thiếu index trên khóa join hoặc ước lượng sai; kiểm tra index và {{ANALYZE}}/so rows ước lượng với actual', 'Bảng customer quá nhỏ nên Seq Scan là tối ưu', 'Merge join sẽ tự thay thế ở lần chạy sau'],
      answer: 1,
      explain: `**Phương án 2 đúng**: {{Seq Scan}} + {{loops}} lớn = quét lặp lại toàn bảng (hành vi nested loop không index, chi phí n×m). Kiểm tra index trên cột join của inner, và so {{rows}} ước lượng vs {{actual rows}} vì thống kê sai khiến planner chọn nested loop nhầm. **Phương án 1** sai: tắt/bật không giải quyết nguyên nhân gốc (thiếu index/ước lượng sai). **Phương án 3** mâu thuẫn: nếu nhỏ thì {{loops=50000}} không xuất hiện như vậy cho một bảng nhỏ cố định; và Seq Scan lặp 50.000 lần vẫn đắt. **Phương án 4** sai: planner không "tự học" giữa các lần chạy theo kiểu đó; nó dựa vào thống kê.`,
    },
    {
      q: 'Khi nào optimizer thường chọn hash join thay vì nested loop (có index)?',
      options: ['Khi outer rất nhỏ sau lọc và inner có index tốt', 'Khi join không phải đẳng thức ({{<}}, {{BETWEEN}})', 'Khi hai bên đều lớn, equi-join ({{=}}), và bảng băm vừa bộ nhớ', 'Khi cả hai bên đã có sẵn thứ tự theo khóa join từ index'],
      answer: 2,
      explain: `**Phương án 3 đúng**: hai bên lớn thì n×log m (nested loop index) vẫn đắt nếu n lớn; hash join ~n+m với equi-join, đọc mỗi bên một lần, miễn bảng băm vừa RAM. **Phương án 1** là trường hợp nested loop có index thắng. **Phương án 2** loại hash/merge (chỉ hỗ trợ {{=}}), thường buộc nested loop. **Phương án 4** nghiêng về merge join (tận dụng thứ tự sẵn, không cần build hash table).`,
    },
  ],
  related: ['sql-015', 'sql-017', 'sql-023', 'db-001'],
  tags: ['join', 'nested loop', 'hash join', 'merge join', 'explain', 'optimizer'],
},
{
  id: 'lesson-sql-006',
  track: 'sql',
  order: 6,
  title: 'MVCC và transaction isolation: snapshot, phantom read và deadlock',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giải thích MVCC (Multi-Version Concurrency Control) là gì và vì sao reader không chặn writer',
    'Phân biệt READ COMMITTED và REPEATABLE READ ở PostgreSQL, biết lỗi nào xuất hiện',
    'Nhận ra deadlock và cách DB xử lý (abort một transaction)',
  ],
  body: `### Transaction là gì (và vì sao isolation quan trọng)
**Transaction** (giao dịch) là một nhóm câu lệnh DB chạy như một đơn vị: hoặc tất cả thành công (commit, xác nhận lưu), hoặc tất cả thất bại và quay lại (rollback, hoàn tác). Ví dụ chuyển tiền: trừ tài khoản A và cộng tài khoản B phải cùng thành công; nếu chỉ trừ A mà chưa cộng B thì tiền "mất".

Khi nhiều transaction chạy **đồng thời** (cùng lúc), DB phải quyết định: transaction này có thấy dữ liệu đang được transaction khác sửa chưa? Quyết định đó gọi là **isolation level** (mức cô lập). Mức cô lập càng chặt thì dữ liệu càng "nhất quán" khi đọc, nhưng thường tốn chi phí hơn (hoặc dễ bị abort để retry). PostgreSQL 15 dùng cơ chế MVCC để cân bằng giữa đúng dữ liệu và hiệu năng.

### MVCC là gì
**MVCC** (Multi-Version Concurrency Control, điều khiển đồng thời bằng nhiều phiên bản) là cơ chế DB giữ **nhiều phiên bản** của cùng một dòng dữ liệu. Khi bạn {{UPDATE}}, DB thường **không ghi đè** phiên bản cũ tại chỗ ngay lập tức, mà tạo ra **phiên bản mới** của dòng; phiên bản cũ vẫn còn để các transaction đang đọc theo "ảnh chụp" cũ tiếp tục dùng.

- **Reader** (câu {{SELECT}} đọc dữ liệu): đọc theo **snapshot** (ảnh chụp dữ liệu nhìn thấy tại một thời điểm) của nó.
- **Writer** ({{INSERT/UPDATE/DELETE}}): tạo phiên bản mới hoặc đánh dấu phiên bản cũ không còn nhìn thấy với các snapshot sau.

Vì reader đọc snapshot riêng, reader thường **không chặn writer**, và writer cũng **không chặn reader**. Đây là lợi ích lớn của MVCC so với cách chỉ dùng lock (khóa dòng) cho mọi thao tác.

Analog đời thường: giống lịch sử phiên bản tài liệu — người đang đọc bản lúc 10:00 vẫn xem trọn vẹn bản đó, dù người khác lưu bản mới lúc 10:01. Họ chỉ thấy bản mới khi "tải lại" theo thời điểm mới.

> Lưu ý thuật ngữ: PostgreSQL gắn thông tin nhìn thấy phiên bản bằng các trường nội bộ (thường nói tới {{xmin}}/{{xmax}} trong tuple header). Bạn không cần nhớ chi tiết bit khi đi phỏng vấn junior/mid, nhưng nên hiểu ý: mỗi phiên bản có dấu vết "ai tạo, ai xoá" để quyết định snapshot nào thấy nó.

### Snapshot và isolation level (PostgreSQL 15)
**Isolation level** được đặt cho transaction (ví dụ {{BEGIN ISOLATION LEVEL REPEATABLE READ;}}) hoặc dùng mặc định của DB.

- **READ COMMITTED** (mặc định PostgreSQL): mỗi câu lệnh {{SELECT}} lấy snapshot **mới** tại thời điểm câu đó chạy. Trong cùng một transaction, câu SELECT thứ hai có thể thấy dữ liệu đã commit bởi transaction khác sau câu SELECT thứ nhất. Hiện tượng này gọi là **non-repeatable read** (đọc lại cùng điều kiện nhưng kết quả khác).
- **REPEATABLE READ** (PostgreSQL): snapshot được cố định từ câu lệnh đầu tiên của transaction; mọi {{SELECT}} sau trong transaction đó nhìn thấy **cùng** tập phiên bản (trừ thay đổi do chính transaction đó tạo). Vì vậy không bị non-repeatable read. PostgreSQL còn không cho bạn thấy **phantom read** (dòng mới "xuất hiện" như ma) theo nghĩa snapshot: bạn không thấy dòng mới commit sau snapshot. Tuy nhiên, vẫn có thể xảy ra **serialization anomaly** (ví dụ write skew: hai transaction cùng đọc trạng thái hợp lệ rồi ghi theo cách làm tổng thể không hợp lệ); PostgreSQL sẽ báo lỗi ở mức SERIALIZABLE, còn ở REPEATABLE READ dạng anomaly này có thể không bị chặn như SERIALIZABLE.
- **SERIALIZABLE**: mức chặt nhất. PostgreSQL dùng kỹ thuật phát hiện xung đột (SSI, Serializable Snapshot Isolation) để đảm bảo kết quả như thể các transaction chạy tuần tự. Khi phát hiện nguy cơ anomaly, DB **abort** transaction với lỗi {{serialization_failure}} (SQLSTATE {{40001}}). Ứng dụng bắt buộc phải **retry** (chạy lại transaction).

### Bảng so sánh nhanh (PostgreSQL 15)
| Isolation | Non-repeatable read | Phantom read (theo snapshot PG) | Ghi chú hiệu năng/ứng dụng |
|---|---|---|---|
| READ COMMITTED | có thể | có thể | mặc định, phù hợp nhiều API OLTP (xử lý giao dịch ngắn) |
| REPEATABLE READ | không | không | snapshot cố định; cẩn thận logic ghi đồng thời (write skew) |
| SERIALIZABLE | không | không | an toàn nhất về tính tuần tự; có thể abort {{40001}}, phải retry |

### Vì sao reader không chặn writer (và cái giá phải trả)
Reader đọc theo snapshot nên không cần xin lock đọc trên từng dòng dữ liệu nghiệp vụ như nhiều hệ lock-based truyền thống. Writer tạo phiên bản mới; phiên bản cũ chỉ được dọn khi chắc chắn không transaction/snapshot nào còn cần.

Cái giá:
- **Tốn dung lượng**: nhiều phiên bản tồn tại tạm thời.
- **Cần dọn dẹp**: PostgreSQL dùng {{VACUUM}} (và autovacuum) để thu hồi không gian từ các tuple chết (dead tuples). {{UPDATE/DELETE}} nhiều mà autovacuum theo không kịp có thể gây **bloat** (bảng/phình to, hiệu năng giảm).

### Deadlock là gì và DB xử lý thế nào
**Deadlock** (kẹt chết) xảy ra khi hai (hoặc nhiều) transaction chờ nhau theo vòng: T1 giữ lock trên A và chờ lock trên B; T2 giữ lock trên B và chờ lock trên A. Không ai nhường ai thì hệ đứng.

DB duy trì cấu trúc chờ (thường mô tả như **wait-for graph**) và định kỳ phát hiện **chu trình** (cycle). Khi phát hiện deadlock, DB chọn một transaction làm **victim** (nạn nhân, thường cân nhắc chi phí/tiến độ) và **abort** nó, trả lỗi {{deadlock_detected}} (SQLSTATE {{40P01}} ở PostgreSQL). Transaction còn lại có thể tiếp tục.

Ứng dụng **phải** bắt lỗi {{40P01}} (và thường cả {{40001}} với SERIALIZABLE) rồi **retry** toàn bộ transaction với backoff (chờ ngắn, có thể tăng dần). Không retry mọi lỗi SQL bừa bãi — chỉ retry lỗi tạm thời (transient) phù hợp.

Sơ đồ dưới đây mô tả vòng chờ (wait-for cycle) và cách DB phá vỡ deadlock:

~~~flow
title: Deadlock và cách DB xử lý
dir: TB
t1[T1: đang giữ lock A] -> w1{Chờ lock B?}
t2[T2: đang giữ lock B] -> w2{Chờ lock A?}
w1 --> t2: B đang bị T2 giữ
w2 --> t1: A đang bị T1 giữ
w1 -> cycle[Wait-for graph có chu trình]
w2 -> cycle
cycle -> victim[Chọn 1 victim, abort 40P01]
victim -> retry[App bắt lỗi, retry + backoff]
~~~

~~~java
// Ý tưởng retry (minh hoạ): chỉ retry mã lỗi transient
for (int attempt = 1; attempt <= 3; attempt++) {
    try {
        runBusinessTransaction();
        break; // thành công
    } catch (SQLException e) {
        String sqlState = e.getSQLState();
        boolean transientErr = "40001".equals(sqlState) || "40P01".equals(sqlState);
        if (!transientErr || attempt == 3) throw e;
        Thread.sleep(50L * attempt); // backoff đơn giản
    }
}
~~~

### Liên hệ phỏng vấn
Khi được hỏi "Transaction isolation là gì, bạn chọn level nào?":
1. Giải thích ngắn: isolation kiểm soát mức dữ liệu một transaction thấy khi có transaction khác chạy đồng thời; PostgreSQL dùng MVCC (snapshot).
2. Nêu READ COMMITTED là mặc định, hợp OLTP thông thường.
3. Nêu REPEATABLE READ khi cần đọc nhất quán trong suốt transaction (ví dụ tính báo cáo nhiều bước) và nhắc trade-off/anomaly.
4. Nêu SERIALIZABLE khi cần đúng như tuần tự tuyệt đối, chấp nhận retry {{40001}}.
5. Nhắc deadlock ({{40P01}}) là bình thường trong hệ concurrent; ứng dụng phải retry an toàn.

> Senior tip: isolation level không thay thế thiết kế nghiệp vụ. Với thao tác "đọc rồi ghi" nhạy cảm (trừ tồn kho, giữ chỗ), hãy kết hợp chiến lược phù hợp: {{SELECT ... FOR UPDATE}} (lock có chủ đích), ràng buộc unique/check, optimistic locking (version column), hoặc SERIALIZABLE + retry — tuỳ mức độ tranh chấp và yêu cầu đúng sai.`,
  exercises: [
    {
      title: 'Mô phỏng snapshot đọc dữ liệu và phát hiện deadlock',
      prompt: `Viết lớp {{Mvcc}} mô phỏng **rất đơn giản** (không giống đầy đủ PostgreSQL, chỉ để hiểu ý snapshot):
- Danh sách {{commits}} mô tả các phiên bản đã commit theo thứ tự thời gian: {{commits.get(i)}} là giá trị commit ở mốc {{i}} (0-based). Giá trị {{null}} nghĩa là "chưa có commit nhìn thấy" ở mốc đó. Mốc càng lớn nghĩa là càng muộn.
- {{readCommitted(List<Integer> commits, int statementIndex)}}: mô phỏng **READ COMMITTED** — mỗi câu {{SELECT}} lấy snapshot tại thời điểm câu đó chạy, nên tham số {{statementIndex}} là "mốc của câu lệnh hiện tại". Trả về giá trị commit **gần nhất (muộn nhất)** trong các mốc {{<= statementIndex}} mà không null. Nếu không có thì trả {{null}}. Gọi nhiều lần với {{statementIndex}} khác nhau mô phỏng các câu SELECT khác nhau có thể thấy commit mới.
- {{repeatableRead(List<Integer> commits, int snapshotIndex)}}: mô phỏng **REPEATABLE READ** — snapshot cố định tại {{snapshotIndex}} (thường là mốc câu lệnh đầu tiên của transaction). Trả về giá trị commit gần nhất trong các mốc {{<= snapshotIndex}} mà không null. Gọi lại với cùng {{snapshotIndex}} phải cho cùng kết quả, dù {{commits}} khái niệm bên ngoài có "thêm commit muộn hơn" (ở bài này ta không đổi list, nhưng semantics là snapshot cố định).
- {{detectDeadlock(Map<String,String> waits)}}: {{waits}} ánh xạ {{tx -> tx nó đang chờ}} (ví dụ T1 chờ T2). Trả {{true}} nếu có **chu trình** chờ (deadlock), ngược lại {{false}}.

Starter biên dịch được; điền TODO.`,
      starter: `class Mvcc {
    Integer readCommitted(List<Integer> commits, int statementIndex) { throw new UnsupportedOperationException("TODO"); }
    Integer repeatableRead(List<Integer> commits, int snapshotIndex) { throw new UnsupportedOperationException("TODO"); }
    boolean detectDeadlock(Map<String,String> waits) { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
    static int passed=0,total=0;
    static void check(String n, Runnable r){ total++; try{r.run();passed++;System.out.println("PASS "+n);}catch(Throwable t){System.out.println("FAIL "+n+": "+t);} }
    static void eq(Object e,Object a){ if(!Objects.equals(e,a)) throw new AssertionError("exp "+e+" got "+a); }
    public static void main(String[] args){
        Mvcc m=new Mvcc();
        List<Integer> c=List.of(10,20,30);
        // READ COMMITTED: moi cau lenh co the lay snapshot muon hon
        check("read committed at statement 1", ()->eq(20,m.readCommitted(c,1)));
        check("read committed at statement 2 sees newer commit", ()->eq(30,m.readCommitted(c,2)));
        check("read committed null when none", ()->eq(null,m.readCommitted(c,-1)));
        // REPEATABLE READ: snapshot co dinh
        check("repeatable read fixed snapshot", ()->eq(20,m.repeatableRead(c,1)));
        check("repeatable read same snapshot again", ()->eq(20,m.repeatableRead(c,1)));
        Map<String,String> w1=new HashMap<>(); w1.put("T1","T2"); w1.put("T2","T1");
        check("deadlock cycle", ()->eq(true,m.detectDeadlock(w1)));
        Map<String,String> w2=new HashMap<>(); w2.put("T1","T2"); w2.put("T2","T3");
        check("no deadlock chain", ()->eq(false,m.detectDeadlock(w2)));
        Map<String,String> w3=new HashMap<>(); w3.put("T1","T2"); w3.put("T2","T3"); w3.put("T3","T1");
        check("deadlock 3 nodes", ()->eq(true,m.detectDeadlock(w3)));
        System.out.println("RESULT "+passed+"/"+total);
    }
}`,
      reference: `class Mvcc {
    Integer readCommitted(List<Integer> commits, int statementIndex) {
        if (commits == null || statementIndex < 0) return null;
        int idx = Math.min(statementIndex, commits.size() - 1);
        for (int i = idx; i >= 0; i--) {
            Integer v = commits.get(i);
            if (v != null) return v; // commit gan nhat <= moc cau lenh
        }
        return null;
    }
    Integer repeatableRead(List<Integer> commits, int snapshotIndex) {
        if (commits == null || snapshotIndex < 0) return null;
        int idx = Math.min(snapshotIndex, commits.size() - 1);
        for (int i = idx; i >= 0; i--) {
            Integer v = commits.get(i);
            if (v != null) return v; // snapshot co dinh: chi nhin toi snapshotIndex
        }
        return null;
    }
    boolean detectDeadlock(Map<String,String> waits) {
        if (waits == null || waits.isEmpty()) return false;
        for (String start : waits.keySet()) {
            Set<String> seen = new HashSet<>();
            String cur = start;
            while (cur != null) {
                if (!seen.add(cur)) return true; // gap lai node trong duong di
                cur = waits.get(cur);
                if (start.equals(cur)) return true;
            }
        }
        return false;
    }
}`,
      hints: [
        'Hai hàm đọc đều tìm giá trị **khác null** gần nhất với mốc cho phép, đi ngược từ {{idx}} về 0.',
        'Khác nhau ở semantics: READ COMMITTED truyền mốc câu lệnh (có thể đổi giữa các lần gọi); REPEATABLE READ truyền snapshot cố định. Test thể hiện điều này.',
        'Deadlock: với mỗi node bắt đầu, đi theo {{waits}} và lưu {{seen}}; nếu gặp node đã thấy hoặc quay về {{start}} thì có chu trình.',
      ],
      explain: `### Vì sao mô phỏng này đơn giản hoá
PostgreSQL thật dùng visibility rules (xmin/xmax, snapshot transaction IDs) và nhiều chi tiết khác. Ở đây ta chỉ mô phỏng ý chính: "chỉ thấy commit tới một mốc nhất định", và phân biệt READ COMMITTED (mốc câu lệnh có thể thay đổi) với REPEATABLE READ (mốc snapshot cố định).

### Lỗi hay gặp
- Quên trả {{null}} khi {{statementIndex < 0}} hoặc không có commit nào.
- Deadlock: chỉ kiểm tra cặp A-B mà bỏ sót chu trình 3 node (T1->T2->T3->T1).
- Đi xuôi thay vì đi ngược: cần commit **gần nhất** (mốc lớn nhất) trong phạm vi cho phép.

### Liên hệ phỏng vấn
Bạn không cần viết MVCC, nhưng nên nói được: READ COMMITTED lấy snapshot mỗi câu lệnh; REPEATABLE READ giữ snapshot; deadlock thì DB abort một transaction ({{40P01}} ở PostgreSQL) và ứng dụng phải retry.`,
    },
  ],
  check: [
    { q: 'MVCC cho phép reader và writer làm gì?', options: ['Reader phải chờ writer commit', 'Writer phải chờ reader xong', 'Reader đọc bản cũ theo snapshot, writer tạo bản mới, không chặn nhau', 'Cả hai đều lock dòng'], answer: 2, explain: `**Phương án 3 đúng**: MVCC giữ nhiều phiên bản nên reader đọc snapshot cũ, writer tạo phiên bản mới; không chặn nhau. Các phương án khác mô tả locking pessimistic, không phải MVCC.` },
    { q: 'Deadlock trong DB được xử lý thế nào?', options: ['DB chờ mãi cho đến khi timeout', 'DB phát hiện chu trình chờ và abort một transaction, ứng dụng retry', 'DB tự động serialize tất cả transaction', 'DB bỏ qua lock'], answer: 1, explain: `**Phương án 2 đúng**: DB phát hiện wait-for graph có chu trình và chọn victim abort; ứng dụng phải retry transaction bị abort.` },
    {
      q: 'Transaction T1 cập nhật bảng A rồi B, transaction T2 cập nhật B rồi A cùng lúc. Hai transaction chờ nhau mãi (deadlock). PostgreSQL xử lý thế nào?',
      options: [
        'Phát hiện chu trình chờ, abort một transaction với lỗi {{deadlock_detected}} ({{40P01}}), application bắt lỗi và retry toàn bộ transaction',
        'Chờ mãi đến timeout mặc định rồi hủy cả hai transaction',
        'Tự động chạy tuần tự: hoàn tất T1 rồi mới chạy T2, không bao giờ bị chờ',
        'Cho cả hai ghi song song, kết quả ghi sau ghi đè dữ liệu của cái trước'
      ],
      answer: 0,
      explain: `**Phương án 1 đúng**: PostgreSQL duy trì đồ thị chờ (wait-for graph) và định kỳ quét chu trình. Phát hiện deadlock → chọn một transaction làm nạn nhân (victim), abort nó và trả lỗi {{deadlock_detected}}, SQLSTATE {{40P01}}; transaction còn lại tiếp tục chạy. Application bắt lỗi {{40P01}} rồi **retry** toàn bộ transaction (kèm backoff ngắn). **Phương án 2** sai: PG không để chờ mãi — nó chủ động phát hiện deadlock, không cần đợi lock_timeout hết hạn. **Phương án 3** sai: PG không tự serialize tất cả transaction theo thứ tự cố định; các transaction vẫn chạy đồng thời, PG chỉ kiểm soát dữ liệu nào thấy được và phát hiện xung đột khi cần. **Phương án 4** sai: hai transaction cùng cập nhật cùng một hàng sẽ bị khóa chờ lẫn nhau, không phải "ghi sau ghi đè" im lặng.`
    },
  ],
  related: ['sql-001'],
  tags: ['mvcc', 'isolation', 'deadlock', 'snapshot'],
},
{
  id: 'lesson-sql-007',
  track: 'sql',
  order: 7,
  title: 'Index B-tree và covering index: vì sao index nhanh, khi nào không giúp',
  level: 'senior',
  minutes: 25,
  goals: [
    'Giải thích B-tree index là gì và vì sao tra cứu O(log n)',
    'Hiểu covering index và index-only scan',
    'Biết khi nào index không được dùng (low selectivity, hàm trên cột, kiểu dữ liệu)',
  ],
  body: `### Index là gì
**Index** (chỉ mục) là một cấu trúc dữ liệu phụ mà DB tạo thêm để tìm dòng nhanh hơn. Không có index phù hợp, DB thường phải **Seq Scan** (sequential scan, quét tuần tự) — đọc từng dòng trong bảng để kiểm tra điều kiện {{WHERE}}. Bảng càng lớn, Seq Scan càng tốn thời gian và I/O (đọc đĩa/bộ nhớ).

Analog đời thường: mục lục cuối sách. Muốn tìm chương nói về "deadlock", bạn tra mục lục thay vì đọc từ trang 1.

### B-tree index là gì
Loại index phổ biến nhất trong PostgreSQL 15 là **B-tree** (balanced tree, cây cân bằng). Mỗi node trong cây chứa nhiều khóa (key) đã sắp thứ tự; tìm kiếm đi từ gốc (root) xuống lá (leaf) bằng cách so sánh khóa. Vì cây cân bằng và mỗi node chứa nhiều khóa (**fanout** lớn), cây thường rất "nông": bảng hàng triệu dòng vẫn chỉ cần vài tầng.

Chi phí tra cứu theo khóa thường xấp xỉ **O(log n)** (logarit theo kích thước dữ liệu), vì mỗi tầng loại bỏ phần lớn nhánh không liên quan.

### Từ index tới dữ liệu thật (vì sao đôi khi vẫn chậm)
Với index thông thường, leaf chứa khóa và con trỏ tới vị trí dòng trong bảng (ở PostgreSQL thường nói tới **TID/ctid** — định danh vị trí tuple). Sau khi tìm thấy dòng phù hợp trong index, DB có thể phải đọc thêm **heap** (phần lưu dữ liệu bảng) để lấy các cột khác. Bước này có thể gây **random I/O** (đọc rải rác) nếu nhiều dòng khớp.

Nếu bạn {{SELECT *}} trên tập kết quả lớn, chi phí fetch heap có thể đáng kể. Planner (bộ tối ưu truy vấn) đôi khi chọn Seq Scan thay vì index scan khi ước tính phải fetch quá nhiều dòng.

### Covering index và index-only scan
**Covering index** là index chứa **đủ** mọi cột mà câu query cần (cột trong {{SELECT}}, {{WHERE}}, {{JOIN}}, {{ORDER BY}} tuỳ trường hợp) để DB có thể trả kết quả **chỉ từ index**, không cần đọc heap. PostgreSQL gọi khả năng này là **index-only scan**.

PostgreSQL hỗ trợ {{INCLUDE}} để thêm "cột payload" vào index mà không đưa vào khóa sắp xếp chính — hữu ích để tạo covering index.

~~~sql
-- Ví dụ ý tưởng: query hay chạy
-- SELECT status, total FROM orders WHERE user_id = ? ORDER BY created_at DESC;
-- Index có thể cân nhắc (tuỳ workload): (user_id, created_at DESC) INCLUDE (status, total)
~~~

> Điều kiện thực tế: index-only scan hiệu quả nhất khi **visibility map** cho phép xác nhận tuple "đủ mới" mà không phải kiểm tra heap. {{VACUUM}} cập nhật visibility map; bảng update nhiều có thể làm index-only scan kém lợi hơn.

### Khi index không giúp (hoặc ít giúp)
- **Selectivity thấp** (độ chọn lọc thấp): cột có ít giá trị khác nhau (ví dụ boolean, trạng thái chỉ vài giá trị) — index thường không loại bỏ được nhiều dòng, planner hay chọn Seq Scan. Đây là **quy tắc kinh nghiệm**, không phải hằng số tuyệt đối (phân bố dữ liệu lệch có thể khác).
- **Hàm/biểu thức trên cột**: {{WHERE UPPER(email) = 'A@B.COM'}} thường không dùng index thường trên {{email}}. Cần **expression/functional index** phù hợp, ví dụ {{CREATE INDEX ... ON users (UPPER(email));}} và viết query khớp biểu thức.
- **Kiểu dữ liệu/ép kiểu không khớp**: so sánh khác kiểu có thể gây cast ngầm, làm index khó dùng.
- **Bảng nhỏ**: đọc thẳng vài trang còn rẻ hơn đi index rồi fetch heap.
- **Write-heavy**: mỗi index thêm chi phí cho {{INSERT/UPDATE/DELETE}} (phải cập nhật cấu trúc index). Quá nhiều index làm ghi chậm và tốn dung lượng.

Sơ đồ dưới đây tóm quy trình DB quyết định dùng index scan hay seq scan:

~~~flow
title: Quy trình chọn index scan hay seq scan
dir: TB
query[Câu SQL có WHERE] -> small{Bảng nhỏ?}
small -> seq[Seq Scan: đọc thẳng, rất rẻ]: có
small -> sel{Selectivity cao?}: không
sel -> idx[Index Scan: tìm theo index]: có
sel -> seq2[Seq Scan: tránh đọc ngẫu nhiên nhiều]: không
~~~

### B-tree và các loại index khác (PostgreSQL 15)
- **B-tree**: mặc định, tốt cho {{=}}, {{<}}, {{>}}, range, {{ORDER BY}}, nhiều pattern chung.
- **Hash**: chủ yếu tối ưu cho so sánh bằng {{=}} (không hỗ trợ ordering/range như B-tree). Ít dùng hơn B-tree trong đa số schema OLTP.
- **GiN**: phù hợp full-text search, {{jsonb}}, mảng (array), các toán tử containment.
- **GiST**: phù hợp dữ liệu hình học, range types, một số truy vấn nearest-neighbor tuỳ operator class.
- **BRIN**: rất nhỏ, phù hợp bảng lớn **append theo thứ tự vật lý** tương quan với giá trị (ví dụ time-series theo thời gian insert), không phù hợp dữ liệu ngẫu nhiên.

### Liên hệ phỏng vấn
Câu hay: "Khi nào thêm index, khi nào không?".
Trả lời có cấu trúc:
1. Xuất phát từ **query pattern** thật ({{WHERE/JOIN/ORDER BY}}), không thêm theo cảm tính.
2. Kiểm tra bằng {{EXPLAIN (ANALYZE, BUFFERS)}} trước/sau để xác nhận planner dùng index và thời gian/I-O cải thiện.
3. Cân nhắc **selectivity**, **covering/index-only scan**, chi phí ghi và bảo trì.
4. Nhắc index không phải phép màu: có thể bị bỏ qua vì hàm trên cột, kiểu dữ liệu, hoặc planner ước tính Seq Scan rẻ hơn.

> Senior tip: Đừng chỉ nhìn "có index hay không". Hãy nhìn **cardinality ước lượng vs thực tế** trong {{EXPLAIN ANALYZE}}, số buffer đọc ({{BUFFERS}}), và tác động lên ghi. Một index "đúng" trên staging có thể vô dụng trên production nếu phân bố dữ liệu khác. Xoá index không được dùng (kiểm tra thống kê sử dụng như {{pg_stat_user_indexes}}) để giảm gánh nặng ghi.`,
  exercises: [
    {
      title: 'Mô phỏng độ sâu B-tree, covering index và heuristic selectivity',
      prompt: `Viết lớp {{Idx}} (mô phỏng khái niệm, không phải code PostgreSQL):
- {{btreeSteps(int n)}}: ước lượng số "bước/tầng" tra cứu trong B-tree lý tưởng có **fanout 100** (mỗi node dẫn xuống ~100 nhánh). Dùng công thức: nếu {{n <= 0}} trả {{0}}; ngược lại trả {{floor(log100(n)) + 1}}. (Ví dụ: n=50 -> 1; n=1,000,000 -> 4.)
- {{isCovering(List<String> queryCols, List<String> indexCols)}}: trả {{true}} nếu **mọi** cột trong {{queryCols}} đều có mặt trong {{indexCols}} (index chứa đủ cột query cần, ở mức khái niệm). Ngược lại {{false}}. Nếu {{queryCols}} rỗng, coi như covering (trả {{true}}) cho đơn giản.
- {{shouldUseIndex(int distinct, int total)}}: heuristic đơn giản: trả {{true}} nếu tỉ lệ {{distinct/total > 0.05}} (selectivity > 5%). Nếu {{total <= 0}} trả {{false}}.

Đây chỉ là **quy tắc minh hoạ**; planner thật dùng thống kê và chi phí, không dùng ngưỡng cứng 5%.`,
      starter: `class Idx {
    int btreeSteps(int n) { throw new UnsupportedOperationException("TODO"); }
    boolean isCovering(List<String> queryCols, List<String> indexCols) { throw new UnsupportedOperationException("TODO"); }
    boolean shouldUseIndex(int distinct, int total) { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
    static int passed=0,total=0;
    static void check(String n, Runnable r){ total++; try{r.run();passed++;System.out.println("PASS "+n);}catch(Throwable t){System.out.println("FAIL "+n+": "+t);} }
    static void eq(Object e,Object a){ if(!Objects.equals(e,a)) throw new AssertionError("exp "+e+" got "+a); }
    public static void main(String[] args){
        Idx x=new Idx();
        check("btree steps 1M", ()->eq(4,x.btreeSteps(1000000)));
        check("btree steps small", ()->eq(1,x.btreeSteps(50)));
        check("btree steps zero", ()->eq(0,x.btreeSteps(0)));
        check("covering true", ()->eq(true,x.isCovering(List.of("a","b"),List.of("a","b","c"))));
        check("covering false", ()->eq(false,x.isCovering(List.of("a","d"),List.of("a","b"))));
        check("covering empty query", ()->eq(true,x.isCovering(List.of(),List.of("a"))));
        check("use index high selectivity", ()->eq(true,x.shouldUseIndex(500,1000)));
        check("no index low selectivity", ()->eq(false,x.shouldUseIndex(2,1000)));
        System.out.println("RESULT "+passed+"/"+total);
    }
}`,
      reference: `class Idx {
    int btreeSteps(int n) {
        if (n <= 0) return 0;
        // log100(n) = ln(n)/ln(100)
        return (int) Math.floor(Math.log(n) / Math.log(100.0) + 1e-12) + 1;
    }
    boolean isCovering(List<String> queryCols, List<String> indexCols) {
        if (queryCols == null || queryCols.isEmpty()) return true;
        Set<String> idx = new HashSet<>();
        if (indexCols != null) idx.addAll(indexCols);
        for (String c : queryCols) if (!idx.contains(c)) return false;
        return true;
    }
    boolean shouldUseIndex(int distinct, int total) {
        if (total <= 0) return false;
        return (double) distinct / (double) total > 0.05;
    }
}`,
      hints: [
        '{{btreeSteps}}: dùng {{Math.log(n)/Math.log(100)}}; nhớ trả 0 khi {{n <= 0}}.',
        '{{isCovering}}: đưa {{indexCols}} vào {{HashSet}} rồi kiểm tra từng cột query.',
        'Heuristic 5% chỉ để minh hoạ — ngoài đời planner xem thống kê, chi phí I/O, và có thể bỏ index dù selectivity "đẹp".',
      ],
      explain: `### Lỗi hay gặp
- {{btreeSteps}} trả 0 cho {{n}} nhỏ: test yêu cầu n=50 -> 1.
- {{isCovering}} quên trường hợp {{queryCols}} rỗng hoặc quên kiểm tra **tất cả** cột query.
- Nhầm heuristic 5% là luật tuyệt đối: trong PostgreSQL thật, quyết định dùng index do planner dựa trên {{pg_stats}}, chi phí random page, correlation, v.v.

### Liên hệ phỏng vấn
Khi nói về index, hãy nhấn mạnh: "đo bằng EXPLAIN (ANALYZE, BUFFERS) trên dữ liệu thực tế", vì cùng một query có thể dùng index ở môi trường này nhưng Seq Scan ở môi trường khác.`,
    },
  ],
  check: [
    { q: 'Khi nào DB thường KHÔNG dùng index B-tree?', options: ['Query có WHERE trên cột index với selectivity cao', 'Bảng nhỏ hoặc cột selectivity thấp (ít giá trị distinct)', 'ORDER BY trùng thứ tự index', 'Covering index chứa đủ cột'], answer: 1, explain: `**Phương án 2 đúng**: bảng nhỏ Seq Scan rẻ hơn; selectivity thấp khiến index không chọn lọc. Các phương án khác là trường hợp index được dùng.` },
    { q: 'Covering index giúp gì?', options: ['Tăng tốc INSERT', 'Cho phép index-only scan, không fetch heap', 'Giảm kích thước bảng', 'Thay thế primary key'], answer: 1, explain: `**Phương án 2 đúng**: nếu index chứa đủ cột query, DB trả kết quả chỉ từ index (index-only scan), giảm I/O.` },
    {
      q: 'Câu {{SELECT * FROM users WHERE UPPER(email) = ?}} đã có index trên cột {{email}} nhưng DB vẫn chạy Seq Scan. Nguyên nhân phổ biến nhất là gì?',
      options: [
        'Index B-tree không hỗ trợ tìm theo cột kiểu text',
        'Bảng users quá nhỏ nên planner không dùng index',
        'Index chỉ giúp câu có {{ORDER BY}}',
        'Hàm {{UPPER}} trên cột làm chỉ số thường không dùng được; cần expression index trên {{UPPER(email)}} và viết query khớp biểu thức'
      ],
      answer: 3,
      explain: `**Phương án 4 đúng**: index thường lưu giá trị gốc của {{email}}; câu so sánh {{UPPER(email)}} = ? không khớp biểu thức được lưu trong chỉ số, nên planner thường không dùng index đó (cần expression index {{CREATE INDEX ON users (UPPER(email))}} và query phải viết chính xác {{UPPER(email) = ?}}). **Phương án 1** sai: B-tree hoàn toàn hỗ trợ cột text và so sánh bằng. **Phương án 2** sai: bảng nhỏ chọn Seq Scan là bình thường và rẻ hơn, nhưng đây là trường hợp index **có sẵn** lại bị bỏ qua do hàm trên cột. **Phương án 3** sai: index giúp WHERE và join, không chỉ ORDER BY.`
    },
  ],
  related: ['sql-001'],
  tags: ['index', 'btree', 'covering index', 'selectivity'],
},
{
  "id": "lesson-sql-008",
  "track": "sql",
  "order": 8,
  "title": "Window function với Java Streams: xếp hạng và running total đúng kết quả",
  "level": "senior",
  "minutes": 30,
  "goals": [
    "Mô phỏng ROW_NUMBER, RANK, DENSE_RANK bằng Java Streams và hiểu vì sao tie (giá trị bằng nhau) cho kết quả khác nhau",
    "Tính running total (tổng lũy kế) theo từng partition bằng cách nhóm và cộng dồn có thứ tự",
    "Tránh bẫy thường gặp: quên reset khi sang nhóm mới, xếp hạng sai khi tie, và cộng dồn sai thứ tự"
  ],
  "body": "### Bài toán: bảng giao dịch cần thêm cột \"tính từ các dòng khác\"\nGiả sử bạn có bảng giao dịch ngân hàng: mỗi dòng là một giao dịch của một khách hàng với số tiền. Leader hỏi hai câu:\n- \"Mỗi khách, liệt kê 3 giao dịch lớn nhất (xếp hạng theo số tiền giảm dần).\"\n- \"Mỗi khách, hiển thị số dư lũy kế (running total) theo thời gian để làm sao kê.\"\n\nNếu dùng {{GROUP BY}}, bạn chỉ còn 1 dòng/khách (tổng, max...). Nhưng ở đây cần **giữ nguyên từng dòng** và thêm cột tính dựa trên các dòng \"cùng nhóm\" — đây chính là lúc dùng **window function** (hàm cửa sổ) trong SQL. Window function (hàm cửa sổ) là hàm tính giá trị trên một tập dòng liên quan nhưng không gộp dòng lại.\n\n### Window function nhắc lại nhanh\nCú pháp tổng quát:\n\n~~~sql\nHAM(...) OVER (\n  PARTITION BY cot_nhom      -- chia thành từng nhóm độc lập (mỗi khách 1 nhóm)\n  ORDER BY cot_sap_xep       -- thứ tự bên trong nhóm\n)\n~~~\n\n- **PARTITION BY** (phân vùng): giống chia nhóm, nhưng không làm mất dòng. Mỗi khách là một partition (phân vùng) độc lập. Bỏ qua thì cả bảng là một partition.\n- **ORDER BY** trong {{OVER}}: quyết định ai đứng trước để xếp hạng/cộng dồn. Khác với {{ORDER BY}} cuối câu truy vấn.\n- **Frame** (khung cửa sổ): với hàm tổng hợp như {{SUM}}, frame nói \"cộng những dòng nào\". Mặc định khi có ORDER BY là {{RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW}} — dễ gây sai khi có tie (giá trị bằng nhau); running total đúng nên dùng {{ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW}} (cộng từng dòng vật lý).\n\nBa hàm xếp hạng hay gặp (ví dụ amount giảm dần: 500, 500, 300):\n\n| amount | ROW_NUMBER | RANK | DENSE_RANK |\n|---|---|---|---|\n| 500 | 1 | 1 | 1 |\n| 500 | 2 | 1 | 1 |\n| 300 | 3 | 3 | 2 |\n\n- {{ROW_NUMBER()}}: luôn tăng 1-2-3, **không trùng**. Khi tie, dòng nào nhận số nhỏ hơn là không xác định nếu ORDER BY chưa đủ duy nhất — nên thêm cột định danh (id) làm tie-breaker (cột phụ để phá vỡ thế hòa).\n- {{RANK()}}: tie cùng hạng, hạng sau **nhảy** đúng bằng số dòng tie (hai người hạng 1 thì người tiếp là hạng 3). Giống xếp hạng thể thao.\n- {{DENSE_RANK()}}: tie cùng hạng, hạng sau **không nhảy** (tiếp theo là hạng 2). Hữu ích khi hỏi mức cao thứ N.\n\n### Running total (tổng lũy kế)\nRunning total (tổng lũy kế) cộng dồn từ đầu partition tới dòng hiện tại theo thứ tự. Trong SQL:\n\n~~~sql\nSELECT customer_id, tx_id, amount,\n       SUM(amount) OVER (\n         PARTITION BY customer_id\n         ORDER BY tx_id\n         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW\n       ) AS running_total\nFROM tx;\n~~~\n\nDùng {{ROWS}} (từng dòng) thay vì {{RANGE}} (theo giá trị) để mỗi dòng cộng riêng, kể cả khi giá trị sắp xếp trùng nhau.\n\n### Mô phỏng bằng Java Streams — tư duy SQL trong bộ nhớ\n\n~~~flow\ntitle: Java mô phỏng window: nhóm, sắp, duyệt một lần\ndir: TB\nin[List giao dịch đã tải] -> grp[Nhóm theo customer bằng groupingBy]\ngrp -> srt[Sắp amount giảm dần, id tăng dần]\nsrt -> init[Khởi tạo seen, rank, sum bằng 0]\ninit -> row{Còn dòng trong nhóm?}\nrow -> calc[Tính rank theo tie, cộng sum]: có\ncalc -> out[Gắn rank và running total lên dòng]\nout -> row: dòng kế tiếp\nrow -> nxt{Còn nhóm chưa xử lý?}: hết dòng\nnxt -> init: có, reset trạng thái\nnxt -> end((Trả kết quả đã gắn cho mọi nhóm)): không\n~~~\nInit chạy lại cho mỗi nhóm chính là bước reset; thiếu nó, rank và tổng sẽ rò sang khách kế tiếp.\n\nKhi cần tính toán tương tự trên dữ liệu đã tải về (hoặc để hiểu bản chất), bạn có thể mô phỏng bằng Java thuần:\n1. **Nhóm (partition)**: {{stream.collect(Collectors.groupingBy(...))}} gom các dòng theo khóa nhóm (customer). Mỗi nhóm là một partition độc lập.\n2. **Sắp xếp trong nhóm**: {{Comparator}} (bộ so sánh) theo cột ORDER BY (giảm dần amount, rồi tăng dần id làm tie-breaker).\n3. **Duyệt một lần để gán hạng/cộng dồn**: giữ biến trạng thái (vị trí {{seen}}, hạng hiện tại {{rank}}, tổng lũy kế {{sum}}, giá trị trước). Khi gặp tie, RANK giữ hạng và tăng vị trí; DENSE_RANK giữ hạng; ROW_NUMBER luôn tăng. Running total thì cộng từng dòng theo thứ tự đã sắp.\n\nĐiểm quan trọng: trạng thái (rank, sum) phải **reset khi sang nhóm mới**. Trong SQL, {{PARTITION BY}} đảm bảo điều này; trong code, bạn phải tự làm (mỗi nhóm duyệt riêng).\n\n~~~java\n// Ý tưởng: nhóm theo customer, sắp trong nhóm, rồi duyệt 1 lần\nMap<String, List<Tx>> byCustomer = txs.stream()\n    .collect(Collectors.groupingBy(t -> t.customer));\nfor (List<Tx> group : byCustomer.values()) {\n    group.sort(Comparator.comparingInt((Tx t) -> t.amount).reversed()\n                         .thenComparingInt(t -> t.id));\n    int rank = 0, seen = 0, prev = Integer.MIN_VALUE; boolean first = true;\n    for (Tx t : group) {\n        seen++;\n        if (first || t.amount != prev) { rank = seen; prev = t.amount; first = false; }\n        // tie: giữ nguyên rank -> gán rank cho t\n    }\n}\n~~~\n\n> Lưu ý: Streams rất tiện để **nhóm và biến đổi**, nhưng bước xếp hạng/cộng dồn có trạng thái (phụ thuộc dòng trước) thường viết rõ nhất bằng vòng lặp {{for}} sau khi đã nhóm/sắp bằng stream. Đây là cách thực tế, dễ đọc và đúng.\n\n### Ví dụ đời thực\nHệ thống ngân hàng hiển thị sao kê: mỗi giao dịch kèm \"số dư sau giao dịch\". DB lưu từng giao dịch (amount +/−), số dư tại một thời điểm = tổng lũy kế từ đầu kỳ. Viết bằng window function {{SUM(...) OVER (PARTITION BY account_id ORDER BY created_at, id ROWS ...)}} nhanh và đúng hơn tự cộng ở tầng ứng dụng khi dữ liệu lớn (hàng triệu dòng). Truy vấn top-3 giao dịch lớn nhất/khách: bọc {{RANK()}} trong subquery rồi {{WHERE rk <= 3}}. Nếu dùng {{RANK}} và có nhiều giao dịch đồng hạng 1, có thể trả về hơn 3 dòng — cần xác nhận nghiệp vụ: đúng 3 bản ghi ({{ROW_NUMBER}} + tie-breaker) hay tất cả thuộc top 3 mức ({{RANK/DENSE_RANK}}).\n\nTriệu chứng khi làm sai: báo cáo top 3 khách chi nhiều nhất nhưng khách hạng 1 bị xuất hiện 2 lần và bỏ sót khách hạng 3 thật (do dùng ROW_NUMBER thiếu tie-breaker không ổn định, hoặc dùng RANK nhưng hiểu nhầm nghĩa nhảy hạng). Cách xử lý: vẽ bảng nhỏ 4-5 dòng có tie, chạy thử hàm xếp hạng và so kết quả mong muốn với nghiệp vụ.\n\n### Trả lời mẫu khi phỏng vấn\nWindow function cho phép tính giá trị dựa trên tập dòng liên quan mà không gộp dòng như GROUP BY. Phần quan trọng là {{PARTITION BY}} để chia nhóm độc lập, {{ORDER BY}} trong OVER để xác định thứ tự, và frame cho hàm tổng hợp. Khi xếp hạng cần phân biệt: {{ROW_NUMBER}} luôn duy nhất nhưng tie không xác định nếu thiếu tie-breaker, {{RANK}} nhảy hạng khi tie, {{DENSE_RANK}} không nhảy. Với running total tôi dùng {{ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW}} thay vì để mặc định RANGE để tránh gộp sai các dòng có cùng giá trị sắp xếp. Trên PostgreSQL, DB thực hiện bằng WindowAgg sau bước sort theo partition/order, có thể dùng index để bỏ sort. Nếu cần mô phỏng trong ứng dụng Java, tôi nhóm bằng Streams rồi duyệt một lần mỗi nhóm để gán rank và cộng dồn, luôn reset trạng thái khi sang nhóm mới để tránh rò dữ liệu giữa các partition.\n\n### Liên hệ phỏng vấn\nCâu hay gặp: phân biệt ROW_NUMBER, RANK, DENSE_RANK; tính running total/sao kê; frame mặc định của SUM OVER ORDER BY là gì. Trả lời tốt: nêu rõ hành vi khi tie, nhắc bẫy RANGE vs ROWS, nói trạng thái reset theo partition, và biết DB tính bằng sort + duyệt một lần. Nếu được, vẽ nhanh bảng ví dụ 3 dòng có tie để minh họa khác biệt.",
  "exercises": [
    {
      "title": "Xếp hạng và running total bằng Streams + duyệt nhóm",
      "prompt": "Class {{Tx}} có sẵn: {{String customer}}, {{int id}}, {{int amount}}. Viết class {{Report}} với:\n- {{rankByAmount(List<Tx> txs)}}: trả về {{Map<String, Integer>}} ánh xạ từ khóa {{customer + \":\" + id}} sang hạng theo số tiền **giảm dần** trong từng khách hàng. Dùng **RANK** (tie cùng amount thì cùng hạng, hạng sau nhảy: ví dụ 500,500,300 → 1,1,3). Khi amount bằng nhau, thứ tự duyệt để tính nhảy hạng phải ổn định theo {{id tăng dần}}.\n- {{runningTotal(List<Tx> txs)}}: trả về {{Map<String, Long>}} ánh xạ từ khóa {{customer + \":\" + id}} sang tổng lũy kế {{amount}} của khách đó theo thứ tự {{id tăng dần}} (frame ROWS, cộng từng dòng). Dùng {{long}} cho tổng.\n\nYêu cầu: dùng {{java.util.stream}} ít nhất một lần (ví dụ {{groupingBy}} để chia partition theo customer). Không sửa danh sách đầu vào. Nếu {{txs}} null hoặc rỗng, trả map rỗng.",
      "starter": "class Tx {\n    final String customer;\n    final int id;\n    final int amount;\n    Tx(String customer, int id, int amount) {\n        this.customer = customer; this.id = id; this.amount = amount;\n    }\n}\n\nclass Report {\n    Map<String, Integer> rankByAmount(List<Tx> txs) {\n        throw new UnsupportedOperationException(\"TODO\");\n    }\n\n    Map<String, Long> runningTotal(List<Tx> txs) {\n        throw new UnsupportedOperationException(\"TODO\");\n    }\n}",
      "tests": "public class Main {\n    static int passed = 0, total = 0;\n    static void check(String name, Runnable r) {\n        total++;\n        try { r.run(); passed++; System.out.println(\"PASS \" + name); }\n        catch (Throwable t) { System.out.println(\"FAIL \" + name + \": \" + t); }\n    }\n    static void eq(Object e, Object a) { if (!Objects.equals(e, a)) throw new AssertionError(\"expected \" + e + \" got \" + a); }\n    static Tx tx(String c, int id, int amt) { return new Tx(c, id, amt); }\n    public static void main(String[] args) {\n        Report rep = new Report();\n        check(\"rank basic with tie and skip\", () -> {\n            List<Tx> in = Arrays.asList(tx(\"A\", 1, 500), tx(\"A\", 2, 500), tx(\"A\", 3, 300));\n            Map<String, Integer> r = rep.rankByAmount(in);\n            eq(1, r.get(\"A:1\")); eq(1, r.get(\"A:2\")); eq(3, r.get(\"A:3\")); \n        });\n        check(\"rank per partition interleaved\", () -> {\n            List<Tx> in = Arrays.asList(tx(\"B\", 10, 20), tx(\"A\", 1, 30), tx(\"B\", 11, 5), tx(\"A\", 2, 10));\n            Map<String, Integer> r = rep.rankByAmount(in);\n            eq(1, r.get(\"A:1\")); eq(2, r.get(\"A:2\")); eq(1, r.get(\"B:10\")); eq(2, r.get(\"B:11\")); \n        });\n        check(\"running total by id order per customer\", () -> {\n            List<Tx> in = Arrays.asList(tx(\"A\", 2, 50), tx(\"A\", 1, 100), tx(\"B\", 1, 7));\n            Map<String, Long> rt = rep.runningTotal(in);\n            eq(100L, rt.get(\"A:1\")); eq(150L, rt.get(\"A:2\")); eq(7L, rt.get(\"B:1\")); \n        });\n        check(\"empty or null returns empty map\", () -> {\n            eq(Collections.emptyMap(), rep.rankByAmount(Collections.emptyList()));\n            eq(Collections.emptyMap(), rep.runningTotal(null));\n        });\n        System.out.println(\"RESULT \" + passed + \"/\" + total);\n    }\n}",
      "reference": "class Tx {\n    final String customer;\n    final int id;\n    final int amount;\n    Tx(String customer, int id, int amount) {\n        this.customer = customer; this.id = id; this.amount = amount;\n    }\n}\n\nclass Report {\n    private String key(Tx t) { return t.customer + \":\" + t.id; }\n\n    Map<String, Integer> rankByAmount(List<Tx> txs) {\n        if (txs == null || txs.isEmpty()) return Collections.emptyMap();\n        // partition bang Streams\n        Map<String, List<Tx>> groups = txs.stream()\n            .collect(Collectors.groupingBy(t -> t.customer));\n        Map<String, Integer> out = new HashMap<>();\n        for (List<Tx> g : groups.values()) {\n            // sap xep trong nhom: amount giam dan, id tang dan\n            List<Tx> sorted = g.stream()\n                .sorted(Comparator.comparingInt((Tx t) -> t.amount).reversed()\n                        .thenComparingInt(t -> t.id))\n                .collect(Collectors.toList());\n            int rank = 0;\n            int seen = 0;\n            int prevAmount = Integer.MIN_VALUE;\n            boolean first = true;\n            for (Tx t : sorted) {\n                seen++;\n                if (first || t.amount != prevAmount) {\n                    rank = seen;           // RANK: nhay toi vi tri seen\n                    prevAmount = t.amount;\n                    first = false;\n                }\n                out.put(key(t), rank);\n            }\n        }\n        return out;\n    }\n\n    Map<String, Long> runningTotal(List<Tx> txs) {\n        if (txs == null || txs.isEmpty()) return Collections.emptyMap();\n        Map<String, List<Tx>> groups = txs.stream()\n            .collect(Collectors.groupingBy(t -> t.customer));\n        Map<String, Long> out = new HashMap<>();\n        for (List<Tx> g : groups.values()) {\n            List<Tx> sorted = g.stream()\n                .sorted(Comparator.comparingInt(t -> t.id))\n                .collect(Collectors.toList());\n            long sum = 0L;\n            for (Tx t : sorted) {\n                sum += t.amount;           // ROWS: cong tung dong\n                out.put(key(t), sum);\n            }\n        }\n        return out;\n    }\n}",
      "hints": [
        "Dùng {{Collectors.groupingBy(t -> t.customer)}} để chia partition, rồi xử lý từng nhóm ({{groups.values()}}).",
        "RANK: duyệt theo amount giảm dần; giữ {{seen}} (số dòng đã đi qua) và {{rank}}. Khi amount thay đổi (hoặc dòng đầu), {{rank = seen}}; khi tie, {{rank}} giữ nguyên. Đừng quên reset {{seen/rank}} cho mỗi nhóm.",
        "Running total: sắp nhóm theo {{id}} tăng dần, duyệt một lần cộng dồn vào {{long sum}} (reset sum về 0 cho mỗi nhóm)."
      ],
      "explain": "### Vì sao dùng Streams để nhóm nhưng vòng lặp để tính hạng\n{{groupingBy}} và {{sorted}} là thao tác khai báo, rất hợp để chia partition và sắp thứ tự. Nhưng rank/running total là tính toán **có trạng thái**: giá trị dòng sau phụ thuộc dòng trước. Viết bằng {{for}} sau khi đã có list đã sắp trong nhóm giúp code rõ, dễ reset trạng thái mỗi nhóm.\n\n### Lỗi hay gặp\n- **RANK không nhảy**: gán {{rank++}} cho mọi dòng sẽ ra như ROW_NUMBER khi tie. Đúng là {{rank = seen}} tại điểm giá trị đổi.\n- **Quên reset khi sang nhóm**: rank/sum dùng chung ngoài vòng lặp nhóm làm khách B dính trạng thái khách A.\n- **Cộng dồn sai thứ tự**: phải sắp theo {{id}} tăng dần trước khi cộng.\n- **Không dùng Streams**: đề yêu cầu dùng stream ít nhất một lần (groupingBy).\n\n### Liên hệ SQL\nTương đương {{RANK() OVER (PARTITION BY customer ORDER BY amount DESC, id)}} và {{SUM(amount) OVER (PARTITION BY customer ORDER BY id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)}}. DB thực hiện bằng WindowAgg duyệt một lần sau sort."
    }
  ],
  "check": [
    {
      "q": "Dãy amount giảm dần trong một partition là 100, 100, 80. {{RANK}} và {{DENSE_RANK}} của dòng 80 lần lượt là?",
      "options": [
        "2 và 2",
        "3 và 2",
        "3 và 3",
        "2 và 3"
      ],
      "answer": 1,
      "explain": "**Phương án 2 đúng**: hai dòng 100 cùng hạng 1. RANK nhảy qua 2 nên dòng 80 là hạng 3; DENSE_RANK không nhảy nên dòng 80 là hạng 2. (A) sai vì RANK phải nhảy. (C) sai vì DENSE_RANK không nhảy. (D) đảo ngược."
    },
    {
      "q": "Khi mô phỏng window function có {{PARTITION BY customer}}, điều gì bắt buộc phải làm khi chuyển từ nhóm khách A sang nhóm khách B?",
      "options": [
        "Giữ nguyên biến rank và sum để tiếp tục đếm",
        "Reset toàn bộ trạng thái (rank, seen, sum) về giá trị ban đầu cho nhóm mới",
        "Chỉ reset sum, giữ nguyên rank",
        "Sắp xếp lại toàn bộ dữ liệu gốc"
      ],
      "answer": 1,
      "explain": "**Phương án 2 đúng**: mỗi partition độc lập — hạng và tổng lũy kế của khách B phải bắt đầu lại từ đầu. (A) và (C) làm rò trạng thái giữa các nhóm. (D) không cần và không giải quyết việc reset trạng thái."
    },
    {
      "q": "Vì sao running total nên dùng frame {{ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW}} thay vì để mặc định?",
      "options": [
        "ROWS nhanh hơn RANGE trong mọi trường hợp",
        "Mặc định RANGE gộp các dòng có cùng giá trị ORDER BY thành peers và cộng chung, gây tổng lũy kế giống nhau cho các dòng tie; ROWS cộng từng dòng",
        "ROWS cho phép dùng nhiều cột ORDER BY hơn RANGE",
        "Vì không ghi frame thì SUM không chạy được"
      ],
      "answer": 1,
      "explain": "**Phương án 2 đúng**: mặc định có ORDER BY là RANGE, RANGE gộp peers (cùng giá trị ORDER BY) nên nhiều dòng tie nhận cùng tổng — sai với sao kê cần cộng từng dòng. ROWS cộng từng dòng một. (A) không luôn đúng. (C) sai. (D) sai: SUM vẫn chạy với frame mặc định, chỉ ngữ nghĩa dễ sai."
    }
  ],
  "related": [
    "sql-005",
    "sql-006"
  ],
  "tags": [
    "window function",
    "RANK",
    "running total",
    "Streams",
    "partition"
  ]
},
{
  "id": "lesson-sql-009",
  "track": "sql",
  "order": 9,
  "title": "Keyset pagination trên danh sách đã sắp xếp: cursor, tie-breaker và binary search",
  "level": "senior",
  "minutes": 30,
  "goals": [
    "Giải thích vì sao OFFSET chậm dần ở trang sâu và có thể trùng/sót khi dữ liệu thay đổi",
    "Cài keyset pagination (seek method) trên List đã sắp xếp bằng cursor và tìm điểm bắt đầu đúng",
    "Xử lý tie-breaker (khóa phụ duy nhất) để cursor ổn định khi có giá trị sắp xếp trùng nhau"
  ],
  "body": "### OFFSET pagination: quen thuộc nhưng có hai vấn đề\nKhi hiển thị danh sách dài (lịch sử giao dịch, feed, kết quả tìm kiếm), cách quen thuộc là phân trang bằng OFFSET (bỏ qua N dòng đầu):\n\n~~~sql\nSELECT * FROM orders\nORDER BY created_at DESC, id DESC\nLIMIT 20 OFFSET 100000;   -- trang 5001, mỗi trang 20\n~~~\n\n**Vấn đề 1 — chậm dần ở trang sâu**: DB phải duyệt và bỏ qua 100.000 dòng rồi mới trả 20 dòng. Dù có index (chỉ mục, cấu trúc giúp tìm nhanh theo thứ tự), nó vẫn đi qua các entry đó. Chi phí tăng tuyến tính theo offset: trang 1 rẻ, trang 5000 rất đắt (vài giây trên bảng lớn).\n\n**Vấn đề 2 — trùng/sót khi dữ liệu thay đổi**: nếu có bản ghi mới chèn lên đầu giữa lúc người dùng xem trang 1 và sang trang 2, các dòng bị đẩy xuống — trang 2 có thể lặp lại một dòng đã thấy, hoặc bỏ sót một dòng. Với dữ liệu thay đổi liên tục (timeline, lịch sử giao dịch), offset dễ cho trải nghiệm \"nhảy trang\".\n\nSpring Data JPA mặc định dùng {{Pageable}} với offset; nó còn chạy thêm {{COUNT(*)}} để tính tổng trang — trên bảng chục triệu dòng, câu count này cũng tốn kém. Nếu không cần tổng số trang, cân nhắc {{Slice}} (chỉ biết còn trang sau hay không).\n\n### Keyset pagination (seek method): nhớ \"mốc cuối\" thay vì đếm lại\nKeyset pagination (phân trang theo khóa, còn gọi seek method) dùng **khóa của dòng cuối trang trước** làm cursor (con trỏ vị trí). Thay vì \"bỏ qua 100.000 dòng\", ta nói \"lấy các dòng đứng sau mốc này\":\n\n~~~sql\n-- Trang đầu\nSELECT * FROM orders\nORDER BY created_at DESC, id DESC\nLIMIT 20;\n\n-- Trang sau: dùng (created_at, id) của dòng cuối trang trước làm cursor\nSELECT * FROM orders\nWHERE (created_at, id) < (:last_created_at, :last_id)\nORDER BY created_at DESC, id DESC\nLIMIT 20;\n~~~\n\nVới index B-tree (cây cân bằng, cấu trúc index phổ biến giúp tìm theo thứ tự) trên {{(created_at, id)}}, DB đi xuống cây tới đúng vị trí cursor (O(log n) — logarit, rất nhanh) rồi đọc tiếp 20 dòng. Trang 1 hay trang 5000 tốn gần như nhau. Và vì mốc là giá trị khóa (không phải số thứ tự), bản ghi mới chèn vào không làm \"trôi\" các trang sau.\n\n### Cursor phải có tie-breaker (khóa phụ duy nhất)\n\n~~~flow\ntitle: Keyset dùng cursor dòng cuối để lấy trang tiếp theo\ndir: TB\nfirst[Trang đầu: lấy limit dòng đầu tiên] -> cur[Cursor = (created_at, id) dòng cuối]\ncur -> seek[Tìm vị trí ngay sau cursor]\nseek -> read[Đọc limit dòng tiếp theo]\nread -> upd[Cursor mới = dòng cuối trang vừa đọc]\nupd -> ret[Trả trang mới cho client]\n~~~\nCursor phải gồm id làm tie-breaker; chỉ dùng created_at sẽ sót các dòng trùng thời điểm với mốc.\n\nHai yêu cầu để keyset đúng:\n- **Khóa sắp xếp phải duy nhất**: nếu chỉ dùng {{created_at}} mà nhiều đơn trùng thời điểm, {{WHERE created_at < :last}} sẽ bỏ sót các dòng trùng thời gian với mốc. Luôn thêm {{id}} (duy nhất) làm tie-breaker (cột phá thế hòa): {{ORDER BY created_at DESC, id DESC}} và so sánh theo cả bộ {{(created_at, id)}}.\n- **Điều kiện WHERE phải khớp hướng ORDER BY**: sắp giảm dần thì lấy các dòng \"nhỏ hơn\" mốc ({{<}} với tuple, hoặc viết tường minh {{created_at < :t OR (created_at = :t AND id < :id)}} cho DB không hỗ trợ tuple comparison tốt).\n\nSo sánh nhanh:\n\n| | OFFSET | Keyset (cursor) |\n|---|---|---|\n| Chi phí trang sâu | tăng tuyến tính theo offset | gần như không đổi (log n + limit) |\n| Dữ liệu thay đổi giữa các trang | trùng/sót dòng | ổn định |\n| Nhảy thẳng tới trang 50 | được | không (chỉ đi trước/sau theo cursor) |\n| Yêu cầu | dễ cài | cần ORDER BY có tie-breaker duy nhất và index khớp |\n\n### Mô phỏng trên List đã sắp xếp bằng Java\nTrong ứng dụng, đôi khi bạn đã có một {{List}} đã sắp xếp (từ cache, từ kết quả tính toán, hoặc từ nguồn không hỗ trợ offset tốt) và cần phân trang. Mô phỏng keyset rất tự nhiên:\n1. Đảm bảo list sắp theo khóa (ví dụ {{createdAt desc, id desc}}).\n2. Trang đầu (không có cursor): lấy {{limit}} phần tử đầu.\n3. Trang sau: tìm **vị trí bắt đầu** là phần tử đầu tiên \"đứng sau\" cursor. Vì list đã sắp, có thể dùng **binary search** (tìm nhị phân — thuật toán tìm trên dãy có thứ tự bằng cách chia đôi khoảng tìm, độ phức tạp O(log n)) để tìm ranh giới thay vì quét từ đầu O(n). Sau đó cắt {{limit}} phần tử từ vị trí đó.\n4. Cursor cho trang kế tiếp là khóa của phần tử cuối trang vừa trả.\n\n~~~java\n// ý tưởng: binary search tìm index đầu tiên \"sau\" cursor\n// comparator: createdAt desc, id desc\nint lo = 0, hi = sorted.size();\nwhile (lo < hi) {\n    int mid = (lo + hi) / 2;\n    // phần tử mid đứng trước hoặc bằng cursor -> bỏ qua (đã ở trang trước)\n    if (cmp(sorted.get(mid), cursor) <= 0) lo = mid + 1;\n    else hi = mid;\n}\n// lo là vị trí phần tử đầu tiên sau cursor\n~~~\n\n\"Đứng sau cursor\" theo thứ tự desc nghĩa là {{createdAt < afterCreatedAt}} hoặc {{(createdAt == afterCreatedAt && id < afterId)}}. Viết đúng hàm so sánh là mấu chốt.\n\n### Ví dụ đời thực\nAPI lịch sử giao dịch của ví điện tử: 5 triệu bản ghi/khách hàng. Trang đầu load nhanh, nhưng khi user kéo xuống rất sâu (offset lớn) API bắt đầu timeout 5-10 giây. Chuyển sang keyset: client gửi {{lastCreatedAt}} và {{lastId}} của giao dịch cuối danh sách hiện tại, server truy vấn {{WHERE (created_at, id) < (?, ?) ORDER BY created_at DESC, id DESC LIMIT 50}} với index {{(account_id, created_at DESC, id DESC)}} — mọi trang đều ~5-15ms. Đánh đổi: không nhảy thẳng tới \"trang 1000\" (vì không có cursor), chỉ đi tuần tự tới/lui; UI kiểu infinite scroll (cuộn vô hạn) phù hợp hơn UI đánh số trang.\n\nTriệu chứng khi cài sai: trang sau lặp lại đúng phần tử cursor (off-by-one: quên bỏ phần tử bằng cursor), hoặc bỏ sót các dòng trùng {{createdAt}} với cursor (thiếu tie-breaker). Cách kiểm tra: test với dữ liệu có nhiều dòng trùng createdAt và xác nhận không trùng/sót khi duyệt hết bằng cursor.\n\n### Trả lời mẫu khi phỏng vấn\nOFFSET phân trang phải quét và bỏ qua N dòng nên càng trang sâu càng chậm, và dữ liệu thay đổi giữa các lần gọi có thể gây trùng hoặc sót dòng. Keyset pagination (seek method) dùng khóa của dòng cuối trang trước làm cursor, truy vấn các dòng đứng sau cursor theo cùng thứ tự sắp xếp, nên chi phí ổn định và không bị trôi khi có insert. Điều kiện để đúng là ORDER BY phải có tie-breaker duy nhất (ví dụ created_at, id) và WHERE phải so sánh theo đúng bộ khóa đó. Trên PostgreSQL tôi tạo index khớp (partition_key, sort_col DESC, id DESC). Đánh đổi là không nhảy tới trang bất kỳ, nên thường dùng cho infinite scroll hoặc API cursor-based. Khi cài trong Java trên list đã sắp, tôi dùng binary search để tìm điểm bắt đầu sau cursor trong O(log n) thay vì quét từ đầu.\n\n### Liên hệ phỏng vấn\nCâu hay gặp: OFFSET vs keyset pagination, khi nào dùng cái nào? Tại sao cần tie-breaker? Thiết kế API phân trang cho feed/lịch sử giao dịch. Trả lời tốt: nêu rõ chi phí offset tăng tuyến tính và lỗi trùng/sót khi dữ liệu đổi; giải thích cursor + index; nhấn mạnh khóa sắp xếp phải duy nhất; nói đánh đổi (không nhảy trang tùy ý) và gợi ý UI phù hợp. Bonus: expose cursor dạng chuỗi mờ (opaque, ví dụ base64) như Stripe/GitHub để linh hoạt thay đổi cách sắp xếp nội bộ.",
  "exercises": [
    {
      "title": "Keyset pagination trên List với tie-breaker",
      "prompt": "Class {{Row}} có sẵn: {{int createdAt}} (thời gian dạng số, càng lớn càng mới), {{int id}} (duy nhất). Danh sách được hiểu là sắp theo {{createdAt giảm dần, id giảm dần}} (mới nhất trước). Viết class {{KeysetPager}}:\n- {{List<Row> page(List<Row> rows, Integer afterCreatedAt, Integer afterId, int limit)}}: trả về tối đa {{limit}} dòng của trang tiếp theo.\n  - Nếu {{afterCreatedAt == null || afterId == null}}: trang đầu, trả về tối đa {{limit}} phần tử đầu tiên theo đúng thứ tự.\n  - Ngược lại: trả về tối đa {{limit}} phần tử **đứng sau** cursor {{(afterCreatedAt, afterId)}} theo thứ tự {{createdAt desc, id desc}}. \"Đứng sau\" nghĩa là: {{createdAt < afterCreatedAt}} hoặc {{(createdAt == afterCreatedAt && id < afterId)}}.\n- Không sửa danh sách đầu vào. Nếu {{rows}} null/rỗng hoặc {{limit <= 0}} trả list rỗng.\n- Gợi ý: copy và sort list theo comparator, rồi dùng binary search để tìm điểm bắt đầu sau cursor (hoặc duyệt tuần tự nếu đúng).",
      "starter": "class Row {\n    final int createdAt;\n    final int id;\n    Row(int createdAt, int id) { this.createdAt = createdAt; this.id = id; }\n}\n\nclass KeysetPager {\n    List<Row> page(List<Row> rows, Integer afterCreatedAt, Integer afterId, int limit) {\n        throw new UnsupportedOperationException(\"TODO\");\n    }\n}",
      "tests": "public class Main {\n    static int passed = 0, total = 0;\n    static void check(String name, Runnable r) {\n        total++;\n        try { r.run(); passed++; System.out.println(\"PASS \" + name); }\n        catch (Throwable t) { System.out.println(\"FAIL \" + name + \": \" + t); }\n    }\n    static void eq(Object e, Object a) { if (!Objects.equals(e, a)) throw new AssertionError(\"expected \" + e + \" got \" + a); }\n    static Row r(int c, int id) { return new Row(c, id); }\n    static String ids(List<Row> rs) {\n        StringBuilder sb = new StringBuilder();\n        for (int i = 0; i < rs.size(); i++) { if (i > 0) sb.append(','); sb.append(rs.get(i).id); }\n        return sb.toString();\n    }\n    public static void main(String[] args) {\n        KeysetPager p = new KeysetPager();\n        // intentionally unsorted input\n        List<Row> data = Arrays.asList(r(100, 5), r(200, 2), r(100, 3), r(200, 1), r(150, 4));\n        // sorted desc (createdAt,id): (200,2),(200,1),(150,4),(100,5),(100,3)\n        check(\"first page\", () -> {\n            eq(\"2,1,4\", ids(p.page(data, null, null, 3)));\n        });\n        check(\"next page after cursor (150,4)\", () -> {\n            eq(\"5,3\", ids(p.page(data, 150, 4, 3)));\n        });\n        check(\"tie-breaker: after (200,2) skips (200,1) correctly\", () -> {\n            eq(\"1,4\", ids(p.page(data, 200, 2, 2)));\n        });\n        check(\"empty/null/limit\", () -> {\n            eq(0, p.page(Collections.emptyList(), null, null, 2).size());\n            eq(0, p.page(null, null, null, 2).size());\n            eq(0, p.page(data, null, null, 0).size());\n        });\n        System.out.println(\"RESULT \" + passed + \"/\" + total);\n    }\n}",
      "reference": "class Row {\n    final int createdAt;\n    final int id;\n    Row(int createdAt, int id) { this.createdAt = createdAt; this.id = id; }\n}\n\nclass KeysetPager {\n    // so sanh theo createdAt desc, id desc\n    private int cmp(Row a, Row b) {\n        if (a.createdAt != b.createdAt) return Integer.compare(b.createdAt, a.createdAt);\n        return Integer.compare(b.id, a.id);\n    }\n\n    List<Row> page(List<Row> rows, Integer afterCreatedAt, Integer afterId, int limit) {\n        if (rows == null || rows.isEmpty() || limit <= 0) return Collections.emptyList();\n        List<Row> sorted = new ArrayList<>(rows);\n        sorted.sort((a, b) -> cmp(a, b));\n\n        int start = 0;\n        if (afterCreatedAt != null && afterId != null) {\n            Row cursor = new Row(afterCreatedAt, afterId);\n            // tim vi tri dau tien \"sau\" cursor\n            int lo = 0, hi = sorted.size();\n            while (lo < hi) {\n                int mid = (lo + hi) >>> 1;\n                // sorted[mid] dung truoc hoac bang cursor -> bo qua\n                if (cmp(sorted.get(mid), cursor) <= 0) lo = mid + 1;\n                else hi = mid;\n            }\n            start = lo;\n        }\n        int end = Math.min(start + limit, sorted.size());\n        if (start >= sorted.size()) return Collections.emptyList();\n        return new ArrayList<>(sorted.subList(start, end));\n    }\n}",
      "hints": [
        "Tạo comparator sắp {{createdAt}} giảm dần, nếu bằng thì {{id}} giảm dần. Copy list rồi sort để không sửa input.",
        "Trang đầu (cursor null): start = 0. Trang sau: cần phần tử đứng sau cursor, tức {{createdAt < afterCreatedAt || (createdAt == afterCreatedAt && id < afterId)}} trong nghĩa thứ tự desc.",
        "Binary search: tìm index nhỏ nhất mà phần tử tại đó đứng sau cursor. Với comparator desc, phần tử \"sau\" cursor có {{cmp(elem, cursor) > 0}}; phần tử trước hoặc bằng cursor có {{cmp(elem, cursor) <= 0}} nên bỏ qua."
      ],
      "explain": "### Vì sao phải so sánh cả bộ (createdAt, id)\nNếu chỉ so {{createdAt < afterCreatedAt}}, các dòng có cùng {{createdAt}} với cursor nhưng {{id}} nhỏ hơn (đứng sau theo thứ tự desc,id desc) sẽ bị bỏ sót. Thêm {{id}} làm tie-breaker đảm bảo mỗi dòng có vị trí duy nhất và điều kiện \"đứng sau cursor\" chính xác.\n\n### Binary search trên list đã sắp\nKhi list đã có thứ tự, tìm điểm bắt đầu bằng binary search mất O(log n) thay vì O(n) quét từ đầu. Với phân trang nhiều lần hoặc list lớn, khác biệt đáng kể. Phần tử bằng cursor ({{cmp == 0}}) phải được bỏ qua (đã thuộc trang trước) — tránh lặp dòng.\n\n### Lỗi hay gặp\n- **Thiếu tie-breaker**: chỉ so sánh {{createdAt}} gây sót/trùng dòng khi trùng thời gian.\n- **Sai chiều so sánh**: ORDER BY desc nhưng điều kiện viết như asc.\n- **Sửa list gốc**: đề yêu cầu không sửa input — luôn copy trước khi sort.\n- **Off-by-one**: trả lại cả phần tử cursor trong trang sau → lặp dòng.\n\n### Liên hệ SQL\nTương đương {{WHERE (created_at, id) < (afterCreatedAt, afterId) ORDER BY created_at DESC, id DESC LIMIT ?}}. Index B-tree hỗ trợ tìm điểm bắt đầu và đọc tuần tự, nên cả DB lẫn binary search đều tránh \"đếm bỏ qua\" như OFFSET."
    }
  ],
  "check": [
    {
      "q": "Vì sao OFFSET pagination càng trang sâu càng chậm trên bảng lớn?",
      "options": [
        "Vì DB phải sắp xếp lại toàn bộ bảng mỗi lần",
        "Vì DB vẫn phải duyệt/đếm bỏ qua các dòng trước offset rồi mới trả về limit dòng",
        "Vì OFFSET không dùng được index",
        "Vì LIMIT luôn đọc hết bảng"
      ],
      "answer": 1,
      "explain": "**Phương án 2 đúng**: OFFSET yêu cầu bỏ qua N dòng đầu, nên chi phí tăng theo N dù kết quả chỉ cần vài dòng. (A) sai: có index phù hợp có thể tránh sort toàn bộ, nhưng vẫn phải duyệt qua offset dòng. (C) sai: index vẫn dùng được, nhưng không loại bỏ chi phí bỏ qua. (D) sai: LIMIT giới hạn số dòng trả về."
    },
    {
      "q": "Tại sao keyset pagination cần tie-breaker (ví dụ thêm {{id}}) khi {{created_at}} có thể trùng?",
      "options": [
        "Để query chạy nhanh hơn",
        "Để cursor xác định duy nhất một vị trí, tránh bỏ sót hoặc lặp các dòng có cùng created_at với mốc",
        "Vì SQL không cho ORDER BY một cột",
        "Để giảm kích thước index"
      ],
      "answer": 1,
      "explain": "**Phương án 2 đúng**: nếu chỉ dùng created_at, điều kiện {{created_at < :last}} sẽ bỏ sót các dòng trùng thời gian với cursor nhưng chưa được trả về; thêm id duy nhất làm cặp khóa xác định vị trí chính xác. (A) có thể đúng gián tiếp nếu index khớp, nhưng lý do chính là tính đúng. (C) sai. (D) sai: thêm cột thường làm index lớn hơn."
    },
    {
      "q": "Đánh đổi chính của keyset pagination so với OFFSET là gì?",
      "options": [
        "Keyset luôn chậm hơn OFFSET",
        "Keyset không nhảy thẳng tới trang bất kỳ (phải đi tuần tự qua cursor), và cần khóa sắp xếp duy nhất",
        "Keyset không dùng được với index",
        "Keyset bắt buộc phải đếm tổng số bản ghi"
      ],
      "answer": 1,
      "explain": "**Phương án 2 đúng**: keyset cho hiệu năng ổn định và kết quả ổn định khi dữ liệu đổi, nhưng không hỗ trợ nhảy tới \"trang N\" tùy ý vì không có cursor trung gian; đồng thời cần ORDER BY có tie-breaker duy nhất. (A) sai: keyset thường nhanh hơn nhiều ở trang sâu. (C) sai: keyset tận dụng index rất tốt. (D) sai: keyset thường dùng cho API không cần tổng số trang."
    }
  ],
  "related": [
    "sql-034"
  ],
  "tags": [
    "pagination",
    "keyset",
    "cursor",
    "OFFSET",
    "binary search",
    "performance"
  ]
},
  {
    id: 'lesson-sql-010',
    track: 'sql',
    order: 10,
    title: 'EXPLAIN ANALYZE: seq scan, index scan và quyết định thuật toán JOIN',
    level: 'senior',
    minutes: 30,
    goals: [
      'Giải thích seq scan và khi nào DB chọn index scan',
      'Mô tả nested loop, hash join, merge join và chi phí (n×m, n×log m, n+m)',
      'Đọc EXPLAIN (ANALYZE) ở mức nhận ra thuật toán join và biết bước xử lý đầu tiên',
    ],
    body: `### EXPLAIN ANALYZE là gì và vì sao quan trọng
EXPLAIN (kèm ANALYZE) là câu lệnh cho phép bạn xem bộ tối ưu (optimizer) của PostgreSQL đang kế hoạch thực thi như thế nào. Đây là công cụ quan trọng nhất để debug query chậm: bạn sẽ biết DB chọn thuật toán join nào, quét bảng như thế nào, và có cần index không.

### Seq Scan (Sequential Scan — quét tuần tự)
**Bảng (table)** là nơi chứa dữ liệu thật, gồm nhiều **trang dữ liệu** (data page, mặc định 8 KB trong PostgreSQL). Seq scan đọc lần lượt từng trang theo thứ tự trên đĩa và kiểm tra mỗi dòng với điều kiện WHERE.
- **Chi phí**: O(n) với n là số dòng trong bảng. Phải đọc toàn bộ bảng.
- **Index** (chỉ mục) là cấu trúc phụ giúp tra cứu nhanh; thường là **B-tree** (cây cân bằng giữ dữ liệu có thứ tự, nên tìm theo giá trị hoặc khoảng rất nhanh, khoảng log n bước). **Heap** là tên gọi khác của bảng dữ liệu gốc, nên "fetch heap" nghĩa là dùng index tìm thấy entry rồi còn phải nhảy về bảng lấy các cột còn lại.
- Khi nào DB chọn seq scan:
  - Bảng **rất nhỏ** (dưới 50–100 dòng): đọc thẳng qua nhanh hơn đi xuống index rồi quay lại bảng.
  - **Selectivity thấp**: selectivity (độ chọn lọc) là khả năng điều kiện lọc loại bớt dòng; cột WHERE có ít giá trị khác nhau (ví dụ cột boolean, trạng thái 'active/inactive') thì index không loại bỏ được nhiều dòng nên planner vẫn chọn seq scan.
  - **Không có index phù hợp** trên cột WHERE.
  - Phân bố dữ liệu skew (một giá trị chiếm tỷ lệ lớn) khiến index không hiệu quả.
- Trong EXPLAIN: node {{Seq Scan on table}} (loops=1) nghĩa là DB quét toàn bộ bảng 1 lần.

### Index Scan
Index scan là DB dùng index B-tree để tìm trực tiếp các dòng thỏa mãn điều kiện, tránh đọc toàn bảng.
- **Chi phí**: O(log n) để tìm điểm bắt đầu, rồi duyệt tuần tự các entry phù hợp. Phải thêm chi phí fetch heap (random I/O — đọc ngẫu nhiên, nhảy tới các trang dữ liệu nằm rải rác) để lấy các cột không có trong index.
- Khi nào DB chọn index scan:
  - **Selectivity cao**: cột WHERE có nhiều giá trị khác nhau (ví dụ primary key, email), index có thể loại bỏ hầu hết các dòng.
  - **Equality query**: WHERE col = giá trị nhất định → B-tree có thể đi thẳng tới lá chính xác.
  - **Range query**: WHERE col > giá trị AND col < giá trị → B-tree có thể duyệt từ điểm bắt đầu tới điểm kết thúc.
  - Cột thường xuyên tham gia JOIN hoặc ORDER BY.
- Trong EXPLAIN: node {{Index Scan on table}} (loops=n) kèm {{Index Cond: col = giá trị}}. Nodes {{Bitmap Heap Scan}} cho thấy DB dùng index tạo bitmap (bản đồ bit đánh dấu trang dữ liệu nào chứa dòng khớp) rồi quét theo bitmap.
- **Covering index** (index phủ): nếu SELECT chỉ lấy các cột có trong index, DB có thể dùng index-only scan (không cần fetch heap), chi phí thấp hơn đáng kể.

### Nested Loop Join
Nested loop join là thuật toán join đơn giản nhất: với mỗi dòng outer, tìm các dòng khớp trong inner.

~~~flow
title: Planner chọn thuật toán join
dir: TB
j[Câu JOIN cần thực thi] -> eq{So sánh bằng dấu = ?}
eq -> nl0[Nested Loop cho join không bằng]: không
eq -> sz{Outer nhỏ, inner có index?}: có
sz -> nl[Nested Loop: n × log m]: có
sz -> so{Hai bên đã có sẵn thứ tự?}: không
so -> mj[Merge Join: n + m]: có
so -> hj[Hash Join: n + m, cần RAM]: không
~~~
Đọc từ trên xuống: join không dùng dấu bằng chỉ chạy được bằng Nested Loop; join bằng thì planner chọn theo kích thước hai bên, index và thứ tự sẵn có.

- **Chi phí**: 
  - Inner **không có index** trên khóa join: **n × m** (n = dòng outer, m = dòng inner). Ví dụ: 10.000 × 10.000 = 100 triệu phép so sánh.
  - Inner **có index** (B-tree) trên khóa join: **n × log m**. Ví dụ: 100 × log₂(10.000.000) ≈ 100 × 24 ≈ 2.400 bước.
- DB chọn nested loop khi:
  - Outer **rất ít dòng** sau khi lọc WHERE (ví dụ 10–100 dòng).
  - Inner **có index** trên khóa join (khóa chính hoặc index thứ tự).
  - Join **không phải đẳng thức** (BETWEEN, >, <) — hash join và merge join chỉ hỗ trợ equi-join (so sánh bằng {{=}}).
- Trong EXPLAIN: node {{Nested Loop}} kèm {{loops=m}} (inner được quét m lần) và {{actual rows}} thể hiện sai ước lượng nếu lệch nhiều.

### Hash Join
Hash join chạy hai pha, chỉ dùng cho **equi-join** (so sánh bằng {{=}}).
- **Pha Build**: Đọc bên **nhỏ hơn** (theo ước lượng), đưa từng dòng vào bảng băm (hash table) trong RAM theo khóa join.
- **Pha Probe**: Đọc bên lớn hơn từng dòng, tính hash khóa rồi tra bảng băm: trung bình **O(1)** mỗi lần tra.
- **Chi phí**: **O(n + m)**: đọc mỗi bên đúng một lần.
- Điều kiện: join bằng {{=}}, bảng băm vừa bộ nhớ. PostgreSQL giới hạn bộ nhớ cho node hash bằng {{work_mem}} × {{hash_mem_multiplier}} (mặc định 2.0 từ PG 15). Vượt giới hạn → PG chia dữ liệu thành nhiều **batch** (lô) và ghi tạm ra đĩa (chậm hơn nhiều). Trong EXPLAIN: node {{Hash}} kèm {{Batches: 1}} (vừa RAM) hoặc {{Batches: 8}} (tràn đĩa, phải đọc/ghi file tạm nhiều lần).
- DB chọn hash join khi:
  - Cả hai bên **đều lớn** (nested loop sẽ quá chậm, merge join thiếu index/thứ tự).
  - Join bằng dấu {{=}} (equi-join).
  - Bảng băm có thể vừa vào bộ nhớ theo {{work_mem}} × {{hash_mem_multiplier}}.
- **Pitfall**: nếu optimizer ước lượng sai (tưởng bên lớn là bên nhỏ), bảng băm phình ra, tràn đĩa → nhiều batches → query chậm hơn nested loop. Bước đầu khi query chậm: chạy {{EXPLAIN (ANALYZE, BUFFERS)}} so {{rows}} ước lượng với {{actual rows}}.

### Merge Join
Merge join cần cả hai bên **đã sắp xếp** theo khóa join (theo index hoặc do sort).
- **Cơ chế**: Dùng hai con trỏ đi song song như khi trộn hai danh sách đã sắp xếp trong merge sort: khoá bên nào nhỏ hơn thì tiến con trỏ bên đó. Khi khóa bằng nhau → phát hết cặp khớp.
- **Chi phí**: **O(n + m)** nếu đã có thứ tự sẵn, cộng O(n log n) nếu phải sort.
- DB chọn merge join khi:
  - Cả hai bên **đã sắp xếp theo khóa join** (nhờ index B-tree phù hợp).
  - Join bằng dấu {{=}}.
  - Không muốn tốn bộ nhớ tạo bảng băm (hash join cần work_mem).
- **Pitfall**: nếu cần sort ban đầu, chi phí O(n log n) có thể làm merge join chậm hơn hash join hoặc nested loop có index.

### Bảng so sánh nhanh thuật toán join

| Thuật toán | Chi phí xấp xỉ | Điều kiện | Khi optimizer chọn |
|---|---|---|---|
| Seq Scan | O(n) | Không có index WHERE | Bảng nhỏ, selectivity thấp |
| Index Scan | O(log n) + fetch heap | Có index WHERE | Selectivity cao, equality/range query |
| Nested Loop (no index) | n × m | Bất kỳ | Outer rất nhỏ, inner không index |
| Nested Loop (with index) | n × log m | Inner có index | Outer nhỏ, inner lớn có index (OLTP) |
| Hash Join | n + m | Chỉ equi-join (=), đủ work_mem × hash_mem_multiplier | Hai bên đều lớn, đủ RAM |
| Merge Join | n + m (+ sort) | Cả hai bên đã sắp hoặc equi-join | Đã có index thứ tự, ít RAM |

### Vì sao thiếu index làm JOIN chậm
Câu chuyện hay gặp: {{orders JOIN customer ON orders.customer_id = customer.id}}. {{customer.id}} là khóa chính nên có index; nhưng nếu lọc {{orders}} ra 50.000 dòng và {{customer}} bị quét theo cách ngược (hoặc planner chọn nested loop với inner là Seq Scan trên bảng lớn) mà **thiếu index trên khóa join phía inner**, vòng trong thành duyệt toàn bảng lặp lại. 50.000 × (quét bảng) = hàng tỷ phép đọc. Thêm index trên cột join (hoặc để planner chọn hash join) đưa về n log m hoặc n+m.

### Null key không khớp trong equi-join (ngữ nghĩa SQL)
Trong SQL, {{NULL = NULL}} cho kết quả **UNKNOWN** (không phải TRUE), nên dòng có khóa join là NULL **không khớp** với dòng nào, kể cả dòng khác cũng NULL. Đây là hành vi bắt buộc của equi-join. Mô phỏng join bằng Java phải giữ đúng ngữ nghĩa này (bài tập kiểm tra).

### Đọc EXPLAIN (ANALYZE) ở mức nhận ra thuật toán
{{EXPLAIN ANALYZE}} chạy thật câu lệnh và in kế hoạch. Bạn cần nhận ra:

**Hash Join** / **Hash Cond**: hash join. {{Seq Scan}} hai bên + node {{Hash}} là bình thường khi bảng vừa/lớn.
- *Ví dụ*: Hash Join (actual time=1.2..45.6 rows=4820 loops=1) / Hash Cond: (o.customer_id = c.id) / -> Seq Scan on orders o (actual ... rows=50000 loops=1) / -> Hash (actual ... rows=12000 loops=1) /   -> Seq Scan on customer c (actual ... rows=12000 loops=1)

**Nested Loop** với inner là {{Seq Scan}} và {{loops}} lớn (50.000): inner bị quét lặp lại 50.000 lần — dấu hiệu kinh điển của thiếu index trên khóa join hoặc ước lượng sai.
- *Ví dụ*: Nested Loop (actual time=0.1..8200.0 rows=4820 loops=1) / -> Seq Scan on orders o (actual ... rows=50000 loops=1) / -> Seq Scan on customer c (actual ... rows=1 loops=50000)

**Merge Join** / {{Merge Cond}}: merge join, thường kèm {{Index Scan}} (đã có thứ tự) hoặc {{Sort}}.
- *Ví dụ*: Merge Join (actual time=..) Merge Cond: (o.customer_id = c.id) / -> Index Scan on orders o (index: customer_id) / -> Index Scan on customer c (index: id)

Nhận biết:
- {{Seq Scan}} không xấu tuyệt đối; xấu khi lặp lại nhiều loops hoặc trên bảng rất lớn mà chỉ cần ít dòng có index phù hợp.
- {{Batches > 1}} trên node Hash → tăng {{work_mem}} cho session/query đó (SET LOCAL work_mem = '256MB'), đừng tăng toàn cục; có thể dùng {{hash_mem_multiplier}} nếu chỉ node hash thiếu trước.
- So {{rows}} ước lượng với {{actual rows}}: lệch > 10 lần là manh mối mạnh nhất cho thấy planner hiểu sai dữ liệu.

### Liên hệ phỏng vấn
Câu hay gặp: "DB join hai bảng thế nào?", "Query join chậm, bạn làm gì?", "Khác nhau hash join và nested loop". Trả lời tốt: nêu ba thuật toán + chi phí (n×m, n×log m, n+m) + điều kiện ({{=}} cho hash/merge), nói optimizer chọn theo ước lượng/kích thước/index, và đưa quy trình: EXPLAIN ANALYZE → nhận thuật toán/loops/rows lệch → kiểm tra index khóa join → ANALYZE thống kê. Nhắc null key không khớp là điểm cộng thể hiện hiểu ngữ nghĩa SQL.
`,
    exercises: [
      {
        title: 'Estimating join plan cost: choose the cheapest algorithm',
        prompt: `Viết lớp {{PlanCost}} mô phỏng bộ tối ưu chọn thuật toán join dựa trên chi phí đơn giản:

- {{seqScanCost(int n)}}: ước lượng chi phí quét tuần tự bảng n dòng. Công thức đơn giản: trả về n (mỗi dòng đều kiểm tra 1 lần). Nếu n <= 0 trả 0.
- {{indexScanCost(int n, int indexedRows)}}: ước lượng chi phí scan theo index. Giả lập: chi phí tìm điểm đầu là ~4 bước (O(log n) với fanout lớn), rồi duyệt indexedRows entry. Trả về 4 + indexedRows. Nếu indexedRows <= 0 trả 4.
- {{nestedLoopCost(int leftSize, int rightSize, boolean rightHasIndex)}}: chi phí nested loop. Nếu rightHasIndex là false: trả leftSize * rightSize. Nếu rightHasIndex là true: trả leftSize * số bước đi xuống B-tree, với số bước = floor(log100(rightSize)) + 1 (tức đổi cơ số bằng Math.log(rightSize) / Math.log(100), làm tròn xuống rồi cộng 1; nếu rightSize <= 0 thì coi là 1 bước).
- {{hashJoinCost(int leftSize, int rightSize)}}: chi phí hash join. Trả về leftSize + rightSize (đọc mỗi bên một lần).

Mục tiêu: làm quen với việc ước lượng chi phí và biết thuật toán nào được ưu tiên khi.

Starter biên dịch được; điền TODO.
`,
        starter: `class PlanCost {
    int seqScanCost(int n) { throw new UnsupportedOperationException("TODO"); }
    int indexScanCost(int n, int indexedRows) { throw new UnsupportedOperationException("TODO"); }
    int nestedLoopCost(int leftSize, int rightSize, boolean rightHasIndex) { throw new UnsupportedOperationException("TODO"); }
    int hashJoinCost(int leftSize, int rightSize) { throw new UnsupportedOperationException("TODO"); }
}`,
        tests: `public class Main {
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
        PlanCost pc = new PlanCost();
        check("seq scan cost 0", () -> eq(0, pc.seqScanCost(0)));
        check("seq scan cost 1000", () -> eq(1000, pc.seqScanCost(1000)));
        check("index scan cost with 50 rows indexed", () -> eq(54, pc.indexScanCost(1000000, 50)));
        check("index scan cost no rows indexed", () -> eq(4, pc.indexScanCost(1000000, 0)));
        check("nested loop no index, 100 * 200", () -> eq(20000, pc.nestedLoopCost(100, 200, false)));
        check("nested loop with index, 10 * 10000", () -> eq(30, pc.nestedLoopCost(10, 10000, true)));
        check("hash join cost 1000 + 5000", () -> eq(6000, pc.hashJoinCost(1000, 5000)));
        check("nested loop no index 1 * 1", () -> eq(1, pc.nestedLoopCost(1, 1, false)));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
        reference: `class PlanCost {
    int seqScanCost(int n) {
        if (n <= 0) return 0;
        return n;
    }
    int indexScanCost(int n, int indexedRows) {
        if (indexedRows <= 0) return 4;
        return 4 + indexedRows;
    }
    int nestedLoopCost(int leftSize, int rightSize, boolean rightHasIndex) {
        if (rightHasIndex) {
            // log100(rightSize) + 1 steps to traverse B-tree
            if (rightSize <= 0) return leftSize * 1;
            int steps = (int) Math.floor(Math.log(rightSize) / Math.log(100.0) + 1e-12) + 1;
            if (steps < 1) steps = 1;
            return leftSize * steps;
        } else {
            return leftSize * rightSize;
        }
    }
    int hashJoinCost(int leftSize, int rightSize) {
        return leftSize + rightSize;
    }
}`,
        hints: [
          '{{seqScanCost}}: đơn giản trả n (hoặc 0 nếu n <= 0).',
          '{{indexScanCost}}: 4 bước để đi xuống gốc B-tree (fanout lớn) + số entry phải duyệt.',
          '{{nestedLoopCost}}: nếu rightHasIndex=false → n×m; nếu true → n × (bước đi xuống B-tree). Dùng Math.log(n)/Math.log(base) cho log cơ số 100, làm tròn xuống rồi cộng 1.',
          '{{hashJoinCost}}: luôn left + right vì đọc mỗi bên đúng một lần.',
        ],
        explain: `### Về mô phỏng này
Mục đích là làm quen với các công thức chi phí cơ bản mà optimizer tham chiếu. Trong thực tế planner PostgreSQL dùng thống kê phức tạp ({{pg_stats}}, correlation — độ tương quan giữa các cột, random page cost — chi phí đọc một trang ngẫu nhiên), nhưng các công thức sai số này đủ để hiểu **tư thế**: nested loop thua khi hai bên lớn, hash join khi đủ RAM, index scan khi selectivity cao.

### Lỗi hay gặp
- {{nestedLoopCost}} quên trường hợp rightHasIndex=true và trả n×m luôn → test sẽ fail.
- {{indexScanCost}} quên thêm 4 bước cho gốc cây hoặc quên xử lý indexedRows <= 0.
- {{Math.log}} với cơ số sai: phải dùng Math.log(n)/Math.log(base) để đổi cơ số; làm tròn xuống rồi cộng 1.
- {{hashJoinCost}} trả cost phức tạp hơn left+right khi chưa cần (test bắt lỗi này).

### Liên hệ EXPLAIN
- Chi phí nested loop n×m giống node {{Nested Loop}} với {{loops}} lớn và inner scan lặp lại. Hash join "đọc mỗi bên một lần" giống node {{Hash Join}} ({{Hash}} build một lần, probe scan một lần). Seq scan giống {{Seq Scan}} loops=1.
`,
      },
    ],
    check: [
      {
        q: 'Trong EXPLAIN ANALYZE, node {{Nested Loop}} có {{loops=50000}} cho inner nghĩa là gì?',
        options: [
          'Hash join bị tắt, cần bật lại',
          'Inner bị quét toàn bộ 50.000 lần, thường do thiếu index trên khóa join hoặc optimizer ước lượng sai',
          'Bảng inner quá nhỏ nên Seq Scan là tối ưu',
          'Merge join sẽ tự thay thế ở lần chạy sau'
        ],
        answer: 1,
        explain: '**Phương án 2 đúng**: {{Seq Scan}} + {{loops}} lớn = quét lặp lại toàn bảng (hành vi nested loop không index, chi phí n×m). Kiểm tra index trên cột join của inner, và so {{rows}} ước lượng vs {{actual rows}} vì thống kê sai khiến planner chọn nested loop nhầm. **Phương án 1** sai: tắt/bật không giải quyết nguyên nhân gốc (thiếu index/ước lượng sai). **Phương án 3** mâu thuẫn: nếu nhỏ thì {{loops=50000}} không xuất hiện như vậy cho một bảng nhỏ cố định. **Phương án 4** sai: planner không "tự học" giữa các lần chạy theo kiểu đó.',
      },
      {
        q: 'Khi nào optimizer thường chọn hash join thay vì nested loop (có index)?',
        options: [
          'Khi outer rất nhỏ sau lọc và inner có index tốt',
          'Khi join không phải đẳng thức ({{<}}, {{BETWEEN}})',
          'Khi hai bên đều lớn, equi-join ({{=}}), và bảng băm vừa bộ nhớ',
          'Khi cả hai bên đã có sẵn thứ tự theo khóa join từ index'
        ],
        answer: 2,
        explain: '**Phương án 3 đúng**: hai bên lớn thì n×log m (nested loop index) vẫn đắt nếu n lớn; hash join ~n+m với equi-join, đọc mỗi bên một lần, miễn bảng băm vừa RAM. **Phương án 1** là trường hợp nested loop có index thắng. **Phương án 2** loại hash/merge (chỉ hỗ trợ {{=}}), thường buộc nested loop. **Phương án 4** nghiêng về merge join (tận dụng thứ tự sẵn, không cần build hash table).',
      },
      {
        q: 'SELECT * FROM orders o JOIN customer c ON o.customer_id = c.id. Câu query chạy 20 ms bình thường nhưng sau đợt import dữ liệu bỗng chậm 5 phút. Bước đầu tiên nên làm gì?',
        options: [
          'Tăng RAM cho server DB ngay',
          'Chạy EXPLAIN (ANALYZE, BUFFERS), so rows ước lượng với actual rows và xem inner là Seq Scan hay Index Scan',
          'Xoá index trên bảng customer để giảm gánh ghi',
          'Tách query thành hai subquery cho dễ đọc'
        ],
        answer: 1,
        explain: '**Phương án 2 đúng**: import dữ liệu làm thay đổi phân bố dữ liệu, làm sao kê cũ lỗi optimizer tưởng bảng nhỏ nên chọn nested loop, thực tế bảng lớn và query chết đứng. **Tăng RAM** sai vì nested loop không bị giới hạn bởi bộ nhớ. **Xoá index** làm tình tệ hơn: inner sẽ bị Seq Scan lặp lại mỗi lần. **Tách subquery** chỉ đổi cách viết; planner thường gộp lại plan nên không giải quyết nguyên nhân.',
      },
    ],
    related: ['sql-005', 'sql-015', 'sql-017'],
    tags: ['explain', 'seq scan', 'index scan', 'nested loop', 'hash join', 'merge join', 'optimizer'],
  },
  {
    id: 'lesson-sql-011',
    track: 'sql',
    order: 11,
    title: 'Keyset pagination: cursor-based pagination và so sánh với OFFSET',
    level: 'senior',
    minutes: 30,
    goals: [
      'Giải thích vì sao OFFSET chậm dần ở trang sâu và có thể trùng/sót khi dữ liệu thay đổi',
      'Cài keyset pagination (seek method) trên danh sách đã sắp xếp bằng cursor và tie-breaker',
      'So sánh chi phí từng bước (offset tăng tuyến tính vs keyset tăng logarit) và trade-off giữa hai cách',
    ],
    body: `### Offset pagination: quen thuộc nhưng có hai vấn đề
Khi hiển thị danh sách dài (lịch sử giao dịch, feed, kết quả tìm kiếm), cách quen thuộc là phân trang bằng OFFSET (bỏ qua N dòng đầu):
~~~sql
SELECT * FROM orders
ORDER BY created_at DESC, id DESC
LIMIT 20 OFFSET 100000;   -- trang 5001, mỗi trang 20
~~~

**Vấn đề 1 — chậm dần ở trang sâu**: DB phải duyệt và bỏ qua 100.000 dòng rồi mới trả 20 dòng. Dù có index (cấu trúc giúp tìm nhanh theo thứ tự), nó vẫn đi qua các entry đó. Chi phí tăng **tuyến tính theo offset**: trang 1 rẻ (đọc 20 dòng), trang 5000 rất đắt (đọc 100.020 dòng, vài giây trên bảng lớn), trang 500.001 có thể mất nhiều giây hoặc cả phút.

**Vấn đề 2 — trùng/sót khi dữ liệu thay đổi**: nếu có bản ghi mới chèn lên đầu giữa lúc người dùng đang xem trang 1 và sang trang 2, các dòng bị đẩy xuống — trang 2 có thể **lặp lại** một dòng đã thấy, hoặc **bỏ sót** một dòng. Với dữ liệu thay đổi liên tục (timeline, lịch sử giao dịch), offset dễ cho trải nghiệm "nhảy trang". Spring Data JPA mặc định dùng {{Pageable}} với offset; nó còn chạy thêm {{COUNT(*)}} để tính tổng trang — trên bảng chục triệu dòng, câu count này cũng tốn kém. Nếu không cần tổng số page, cân nhắc {{Slice}} (chỉ biết còn trang sau hay không).

### Keyset pagination (seek method): nhớ "mốc cuối" thay vì đếm lại
Keyset pagination (phân trang theo khóa, còn gọi seek method) dùng **khóa của dòng cuối trang trước** làm cursor (con trỏ vị trí). Thay vì "bỏ qua 100.000 dòng", ta nói "lấy các dòng đứng sau mốc này":

~~~flow
title: Keyset pagination đi tiếp từ mốc cursor
dir: TB
p1[Trang đầu: ORDER BY và LIMIT 20] -> cur[Lưu khóa của dòng cuối]
cur -> qb[Trang sau: WHERE đứng sau mốc]
qb -> bt[(Index B-tree (created_at, id))]: nhảy đúng vị trí
bt -> rd[Đọc tiếp 20 dòng kế tiếp]
rd -> nxt{Còn dòng sau trang này?}
nxt -> qb: có, dùng cursor mới
nxt -> done((Hết dữ liệu)): không
~~~
Mỗi trang chỉ nhảy thẳng tới mốc bằng B-tree rồi đọc tiếp, nên trang sâu không phải duyệt lại từ đầu như OFFSET.

~~~sql
-- Trang đầu
SELECT * FROM orders
ORDER BY created_at DESC, id DESC
LIMIT 20;

-- Trang sau: dùng (created_at, id) của dòng cuối trang trước làm cursor
SELECT * FROM orders
WHERE (created_at, id) < (:last_created_at, :last_id)
ORDER BY created_at DESC, id DESC
LIMIT 20;
~~~

Với index B-tree (cây cân bằng, cấu trúc index phổ biến giúp tìm theo thứ tự) trên {{(created_at, id)}}, DB đi xuống cây tới đúng vị trí cursor (O(log n) — logarit, rất nhanh) rồi đọc tiếp 20 dòng. **Trang 1 hay trang 5000 tốn gần như nhau**. Vì:
- B-tree tìm đúng vị trí cursor tốn O(log n) (vài phép so sánh trên cây, không phụ thuộc n).
- Sau khi tìm vị trí, DB đọc tiếp 20 entry tuần tự (sequential read, rẻ).

**Ba chi tiết quyết định đúng sai**:
1. **Khoá sắp xếp phải duy nhất**. Nhiều đơn có cùng {{created_at}}. Nếu chỉ lọc {{created_at < ?}} thì các dòng trùng thời điểm với dòng cuối trang sẽ bị **bỏ sót**. Luôn thêm {{id}} làm tie-breaker, cả trong {{ORDER BY}} lẫn trong điều kiện.
2. **So sánh bộ giá trị {{(a, b) < (x, y)}}** nghĩa là {{a < x OR (a = x AND b < y)}}. PostgreSQL dùng index rất tốt với cú pháp này. MySQL hiểu cú pháp nhưng có phiên bản tối ưu kém; khi đó viết dạng tường minh {{created_at < ? OR (created_at = ? AND id < ?)}} rồi kiểm tra bằng {{EXPLAIN}}.
3. **Hướng so sánh phải khớp hướng sắp xếp**: {{ORDER BY ... DESC}} đi với {{<}}, {{ASC}} đi với {{>}}. Sai chiều làm cho index không dùng được.

Spring Data 3.1+ hỗ trợ sẵn qua {{ScrollPosition.keyset()}} và kiểu trả về {{Window<T>}}.

| | Offset | Keyset |
|---|---|---|
| Số dòng phải đọc cho trang sâu | offset + limit, tăng tuyến tính | log n để tìm vị trí + limit, gần như không đổi |
| Nhảy thẳng tới trang 50 | được | không (chỉ có trang trước/sau) |
| Dữ liệu thay đổi giữa hai trang | trùng hoặc sót dòng | ổn định |
| Độ khó cài đặt | rất dễ | cần index đúng và cursor |

### Mô phỏng bằng Java TreeMap: thấy con số chênh lệch đó
Index B-tree của DB là cấu trúc có thứ tự: tìm vị trí của một khoá mất O(log n), rồi đọc tuần tự các khoá kế tiếp. Trong Java, {{TreeMap}} (cây đỏ-đen) cho đúng hai khả năng đó: {{tailMap(key, false)}} nhảy tới các khoá lớn hơn {{key}} trong O(log n) rồi duyệt tiếp theo thứ tự. Còn mô phúc offset thì chỉ có một cách: duyệt từ đầu và đếm, đúng như DB phải làm.

Bài tập dưới đây cho bạn thấy con số chênh lệch đó.

> Senior tip: đừng để cursor là {{id}} thô trong URL công khai. Hãy mã hoá cả bộ (created_at, id) thành chuỗi Base64 mờ (opaque), để sau ngày đổi cột sắp xếp mà không phá client, và trả kèm {{hasMore}} thay cho {{totalPages}}. Các API lớn như Stripe ({{starting_after}}) hay GitHub (cursor trong GraphQL) đều làm theo kiểu này.

### Ví dụ số liệu minh họa
Giả sử bảng có 1.000.000 dòng, index trên {{(created_at, id)}}, mỗi trang 20 dòng:

- **Offset**: Trang 1: đọc 20. Trang 100: đọc 100×20 = 2.000. Trang 5.001: đọc 5.001×20 = 100.020. Trang 50.001: đọc 1.000.020 (quá đắt).
- **Keyset**: Trang 1: tìm cursor vị trí O(log n) ≈ 20 bước, đọc 20. Trang 100: tìm cursor O(log n) ≈ 20 bước, đọc 20. Trang 5.001: tìm cursor O(log n) ≈ 20 bước, đọc 20. Trang 50.001: tìm cursor O(log n) ≈ 20 bước, đọc 20.

Con số nói lên tất cả: chỉ riêng trang 5.001 bằng offset ({{offset = 100.000}}) đã phải đọc **100.020** entry, trong khi trang đó bằng keyset chỉ phải đọc **20** entry (cộng ~20 bước tìm mốc trong cây). Đi hết 50 trang (tới entry thứ 1.000) bằng offset thì tổng số entry phải đọc là 20 + 40 + ... + 1.000 = **25.500**: chi phí tăng bậc hai theo số trang. Cũng 50 trang đó bằng keyset chỉ tốn 50 × (20 bước tìm mốc + 20 dòng) = **2.000** entry — chênh lệch hơn 12 lần, và khoảng cách còn giãn ra khi đi sâu hơn.

### Liên hệ phỏng vấn
Câu hay gặp: "Bảng giao dịch 80 triệu dòng, API lịch sử bị chậm ở trang sâu, sửa thế nào?". Trả lời tốt: giải thích offset phải đọc rồi bỏ offset dòng; chuyển sang keyset với index {{(account_id, created_at, id)}} khớp đúng WHERE và ORDER BY; xử lý tie-breaker (id); nêu trade-off là mất khả năng nhảy trang và cách giảm nhẹ (giới hạn số trang tối đa cho offset ở màn hình admin, hoặc cho lọc theo khoảng ngày để nhảy gần tới vị trí cần xem).`,
    exercises: [
      {
        title: 'Keyset pagination trên List với tie-breaker và binary search',
        prompt: `Class {{Row}} có sẵn: {{int createdAt}} (thời gian dạng số, càng lớn càng mới), {{int id}} (duy nhất). Danh sách được hiểu là sắp theo {{createdAt giảm dần, id giảm dần}} (mới nhất trước). Viết class {{KeysetPager}}:

- {{List<Row> page(List<Row> rows, Integer afterCreatedAt, Integer afterId, int limit)}}: trả về tối đa {{limit}} dòng của trang tiếp theo.
  - Nếu {{afterCreatedAt == null || afterId == null}}: trang đầu, trả về tối đa {{limit}} phần tử đầu tiên theo đúng thứ tự.
  - Ngược lại: trả về tối đa {{limit}} phần tử **đứng sau** cursor {{(afterCreatedAt, afterId)}} theo thứ tự {{createdAt desc, id desc}}. "Đứng sau" nghĩa là: {{createdAt < afterCreatedAt}} hoặc {{(createdAt == afterCreatedAt && id < afterId)}}.
  - Không sửa danh sách đầu vào. Nếu {{rows}} null/rỗng hoặc {{limit <= 0}} trả list rỗng.

Gợi ý: copy và sort list theo comparator, rồi dùng binary search để tìm điểm bắt đầu sau cursor (hoặc duyệt tuần tự nếu đúng).
`,
        starter: `class Row {
    final int createdAt;
    final int id;
    Row(int createdAt, int id) { this.createdAt = createdAt; this.id = id; }
}

class KeysetPager {
    List<Row> page(List<Row> rows, Integer afterCreatedAt, Integer afterId, int limit) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
        tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object e, Object a) { if (!Objects.equals(e, a)) throw new AssertionError("exp " + e + " got " + a); }
    static Row r(int c, int id) { return new Row(c, id); }
    static String ids(List<Row> rs) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < rs.size(); i++) { if (i > 0) sb.append(','); sb.append(rs.get(i).id); }
        return sb.toString();
    }

    public static void main(String[] args) {
        KeysetPager p = new KeysetPager();
        // intentionally unsorted input
        List<Row> data = Arrays.asList(r(100, 5), r(200, 2), r(100, 3), r(200, 1), r(150, 4));
        // sorted desc (createdAt,id): (200,2),(200,1),(150,4),(100,5),(100,3)
        check("first page", () -> {
            eq("2,1,4", ids(p.page(data, null, null, 3)));
        });
        check("next page after cursor (150,4)", () -> {
            eq("5,3", ids(p.page(data, 150, 4, 3)));
        });
        check("tie-breaker: after (200,2) skips (200,1) correctly", () -> {
            eq("1,4", ids(p.page(data, 200, 2, 2)));
        });
        check("empty/null/limit", () -> {
            eq(0, p.page(Collections.emptyList(), null, null, 2).size());
            eq(0, p.page(null, null, null, 2).size());
            eq(0, p.page(data, null, null, 0).size());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
        reference: `class Row {
    final int createdAt;
    final int id;
    Row(int createdAt, int id) { this.createdAt = createdAt; this.id = id; }
}

class KeysetPager {
    // so sanh theo createdAt desc, id desc
    private int cmp(Row a, Row b) {
        if (a.createdAt != b.createdAt) return Integer.compare(b.createdAt, a.createdAt);
        return Integer.compare(b.id, a.id);
    }

    List<Row> page(List<Row> rows, Integer afterCreatedAt, Integer afterId, int limit) {
        if (rows == null || rows.isEmpty() || limit <= 0) return Collections.emptyList();
        List<Row> sorted = new ArrayList<>(rows);
        sorted.sort((a, b) -> cmp(a, b));

        int start = 0;
        if (afterCreatedAt != null && afterId != null) {
            Row cursor = new Row(afterCreatedAt, afterId);
            // tim vi tri dau tien "sau" cursor dung binary search
            int lo = 0, hi = sorted.size();
            while (lo < hi) {
                int mid = (lo + hi) >>> 1;
                // sorted[mid] dung truoc hoac bang cursor -> bo qua
                if (cmp(sorted.get(mid), cursor) <= 0) lo = mid + 1;
                else hi = mid;
            }
            start = lo;
        }
        int end = Math.min(start + limit, sorted.size());
        if (start >= sorted.size()) return Collections.emptyList();
        return new ArrayList<>(sorted.subList(start, end));
    }
}`,
        hints: [
          'Tạo comparator sắp {{createdAt}} giảm dần, nếu bằng thì {{id}} giảm dần. Copy list rồi sort để không sửa input.',
          'Trang đầu (cursor null): start = 0. Trang sau: cần phần tử đứng sau cursor, tức {{createdAt < afterCreatedAt || (createdAt == afterCreatedAt && id < afterId)}} trong nghĩa thứ tự desc.',
          'Binary search: tìm index nhỏ nhất mà phần tử tại đó đứng sau cursor. Với comparator desc, phần tử "sau" cursor có {{cmp(elem, cursor) > 0}}; phần tử trước hoặc bằng cursor có {{cmp(elem, cursor) <= 0}} nên bỏ qua.',
          'Sai chiều so sánh: ORDER BY desc nhưng điều kiện viết như asc.',
        ],
        explain: `### Vì sao phải so sánh cả bộ (createdAt, id)
Nếu chỉ so {{createdAt < afterCreatedAt}}, các dòng có cùng {{createdAt}} với cursor nhưng {{id}} nhỏ hơn (đứng sau theo thứ tự desc,id desc) sẽ bị bỏ sót. Thêm {{id}} làm tie-breaker đảm bảo mỗi dòng có vị trí duy nhất và điều kiện "đứng sau cursor" chính xác.

### Binary search trên list đã sắp
Khi list đã có thứ tự, tìm điểm bắt đầu bằng binary search mất O(log n) thay vì O(n) quét từ đầu. Với phân trang nhiều lần hoặc list lớn, khác biệt đáng kể. Phần tử bằng cursor ({{cmp == 0}}) phải được bỏ qua (đã thuộc trang trước) — tránh lặp dòng.

### Lỗi hay gặp
- **Thiếu tie-breaker**: chỉ so sánh {{createdAt}} gây sót/trùng dòng khi trùng thời gian.
- **Sai chiều so sánh**: ORDER BY desc nhưng điều kiện viết như asc.
- **Sửa list gốc**: đề yêu cầu không sửa input — luôn copy trước khi sort.
- **Off-by-one**: trả lại cả phần tử cursor trong trang sau → lặp dòng.

### Liên hệ SQL
Tương đương {{WHERE (created_at, id) < (afterCreatedAt, afterId) ORDER BY created_at DESC, id DESC LIMIT ?}}. Index B-tree hỗ trợ tìm điểm bắt đầu và đọc tuần tự, nên cả DB lẫn binary search đều tránh "đếm bỏ qua" như OFFSET.`
      },
    ],
    check: [
      {
        q: "Vì sao OFFSET pagination càng trang sâu càng chậm trên bảng lớn?",
        options: [
          "Vì DB phải sắp xếp lại toàn bộ bảng mỗi lần",
          "Vì DB vẫn phải duyệt/đếm bỏ qua các dòng trước offset rồi mới trả về limit dòng",
          "Vì OFFSET không dùng được index",
          "Vì LIMIT luôn đọc hết bảng"
        ],
        answer: 1,
        explain: "**Phương án 2 đúng**: OFFSET yêu cầu bỏ qua N dòng đầu, nên chi phí tăng theo N dù kết quả chỉ cần vài dòng. (A) sai: có index phù hợp có thể tránh sort toàn bộ, nhưng vẫn phải duyệt qua offset dòng. (C) sai: index vẫn dùng được, nhưng không loại bỏ chi phí bỏ qua. (D) sai: LIMIT giới hạn số dòng trả về.",
      },
      {
        q: "Tại sao keyset pagination cần tie-breaker (ví dụ thêm {{id}}) khi {{created_at}} có thể trùng?",
        options: [
          "Để query chạy nhanh hơn",
          "Để cursor xác định duy nhất một vị trí, tránh bỏ sót hoặc lặp các dòng có cùng created_at với mốc",
          "Vì SQL không cho ORDER BY một cột",
          "Để giảm kích thước index"
        ],
        answer: 1,
        explain: "**Phương án 2 đúng**: cursor phải xác định duy nhất một vị trí, tránh bỏ sót hoặc lặp các dòng có cùng created_at với mốc. (A) sai: tie-breaker không ảnh hưởng tốc độ query đáng kể. (C) sai: SQL hỗ trợ ORDER BY nhiều cột. (D) sai: tie-breaker không giảm kích thước index.",
      },
      {
        q: "Với bảng 1 triệu dòng, index trên {{(created_at, id)}}, mỗi trang 20 dòng. So sánh chi phí giữa offset và keyset cho trang 5.001:",
        options: [
          "Offset: đọc 100.020 dòng; Keyset: đọc 20 dòng + O(log n) tìm vị trí",
          "Offset: đọc 20 dòng; Keyset: đọc 100.020 dòng + O(log n) tìm vị trí",
          "Cả hai đều đọc giống nhau 100.020 dòng",
          "Offset không cần index, Keyset cần index duy nhất"
        ],
        answer: 0,
        explain: "**Phương án 1 đúng**: Offset phải bỏ qua {{offset}} dòng đầu rồi mới đọc {{limit}} dòng, nên trang 5.001 đọc 100.000 + 20 = 100.020 dòng. Keyset tìm vị trí qua B-tree O(log n) ≈ vài chục bước rồi chỉ đọc limit (20) dòng, không phụ thuộc offset. **Phương án 2** đảo ngược hai trường hợp. **Phương án 3** sai: offset không phải 20 dòng ở trang sâu. **Phương án 4** chưa giải thích được chênh lệch chi phí (cả hai cách đều hưởng lợi từ index).",
      },
    ],
    related: ['sql-002', 'sql-009', 'db-005'],
    tags: ['pagination', 'keyset', 'offset', 'cursor', 'B-tree', 'performance'],
  },
  {
    id: 'lesson-sql-012',
    track: 'sql',
    order: 12,
    title: 'Đọc EXPLAIN ANALYZE: Seq Scan, Index Scan, Bitmap và chọn plan theo chi phí',
    level: 'senior',
    minutes: 30,
    goals: [
      'Đọc được các node quét dữ liệu trong EXPLAIN ANALYZE: Seq Scan, Index Scan, Index Only Scan, Bitmap Heap/Index Scan và phân biệt Index Cond với Filter',
      'Giải thích vì sao bộ tối ưu (planner) đôi khi chọn Seq Scan dù có index: chi phí I/O tuần tự vs ngẫu nhiên và selectivity (độ chọn lọc)',
      'Mô phỏng bằng Java một bộ chọn plan đơn giản dựa trên chi phí ước lượng để quyết định seq scan, index scan hay nested loop/hash join',
    ],
    body: `### EXPLAIN ANALYZE cho bạn thấy DB thật sự làm gì
**EXPLAIN** là lệnh yêu cầu DB (cơ sở dữ liệu) giải thích *kế hoạch* (plan) nó định dùng để chạy một câu SQL. **EXPLAIN ANALYZE** còn chạy câu đó thật rồi in thêm thời gian và số dòng thực tế (actual). Trong PostgreSQL, bạn hay dùng: {{EXPLAIN (ANALYZE, BUFFERS)}} — BUFFERS cho biết đọc bao nhiêu block dữ liệu (shared hit = có sẵn trong bộ nhớ đệm, read = phải đọc từ đĩa).

Khi đọc plan, hãy nhìn theo cây từ **trong ra ngoài** (node con chạy trước, kết quả đưa lên node cha). Mỗi node thường có:
- **cost=...**: chi phí ước lượng (đơn vị tương đối, không phải mili-giây).
- **rows=...**: số dòng planner (bộ tối ưu) *ước lượng*.
- **actual time=... rows=... loops=...**: thời gian thực (ms), dòng thực, và node chạy bao nhiêu lần.

> Quy tắc vàng: so {{rows}} (ước lượng) với {{actual rows}}. Lệch hơn khoảng 10 lần thường là gốc rễ của plan tệ (thống kê cũ hoặc dữ liệu lệch phân bố).

### Seq Scan: quét tuần tự toàn bảng
**Seq Scan** (Sequential Scan, quét tuần tự) đọc từng block của bảng theo thứ tự trên đĩa, kiểm tra mỗi dòng với điều kiện WHERE.

~~~text
Seq Scan on orders  (cost=0.00..18334.00 rows=500000 width=48)
                    (actual time=0.020..120.400 rows=498210 loops=1)
  Filter: (status = 'NEW')
  Rows Removed by Filter: 501790
  Buffers: shared hit=120 read=8214
~~~

- **Filter**: điều kiện được kiểm tra *sau khi* đã đọc dòng từ bảng (vì không dùng được index để nhảy thẳng).
- **Rows Removed by Filter**: số dòng bị loại. Lớn nghĩa là đọc nhiều nhưng dùng ít.

Seq Scan đôi khi là lựa chọn nhanh nhất:
- Bảng nhỏ: đi xuống index rồi lại nhảy về bảng (random I/O - đọc ngẫu nhiên) tốn hơn đọc thẳng vài block.
- **Selectivity thấp** (độ chọn lọc thấp): điều kiện khớp rất nhiều dòng (ví dụ 60% bảng). Đọc tuần tự từng block liền kề rẻ hơn nhảy loạn xạ theo index.
- Không có index phù hợp.

### Index Scan và Index Only Scan
**Index Scan** dùng chỉ mục B-tree (cây cân bằng, tra cứu theo thứ tự, thường O(log n)) để tìm entry khớp rồi truy cập heap (bảng thật).

~~~text
Index Scan using orders_status_idx on orders  (cost=0.42..12.44 rows=10 width=48)
  Index Cond: (status = 'PAID')
  Buffers: shared hit=4 read=2
~~~

- **Index Cond**: điều kiện áp dụng *trực tiếp trên index*. Tốt hơn Filter vì không phải đọc dòng không liên quan.
- **Index Only Scan**: nếu mọi cột cần đều nằm trong index, DB trả kết quả chỉ từ index, không chạm heap.

Planner thích Index Scan khi **selectivity cao** (chỉ khớp ít dòng). Nếu khớp quá nhiều dòng, Seq Scan tuần tự lại thắng vì tránh nhảy ngẫu nhiên.

~~~flow
title: Planner chọn cách quét bảng
dir: TB
q[Một câu SELECT trên bảng] -> idx{Có index phù hợp cột lọc?}
idx -> sel{Selectivity cao, khớp ít dòng?}: có
idx -> sq[Seq Scan: đọc tuần tự toàn bảng]: không
sel -> is[Index Scan: tìm index rồi fetch heap]: có
sel -> bm{Khớp lượng dòng ở mức trung bình?}: không
bm -> bs[Bitmap Scan qua các page: trung gian]: có
bm -> sq: không
~~~
Khớp càng ít dòng thì Index Scan càng lợi; khớp phần lớn bảng thì planner quay lại Seq Scan để tránh nhảy ngẫu nhiên.

### Bitmap Index Scan / Bitmap Heap Scan
Khi điều kiện khớp lượng dòng *trung bình* hoặc có nhiều điều kiện trên nhiều index, PostgreSQL dùng bitmap:
1. **Bitmap Index Scan**: quét index, tạo bitmap (bản đồ bit) đánh dấu page chứa dòng khớp.
2. **Bitmap Heap Scan**: đọc các page đó theo thứ tự vật lý, rồi áp Filter.

### Nested Loop và Hash Join nhìn trong plan
- **Nested Loop**: {{loops=N}} trên inner nghĩa là inner chạy N lần. Inner là {{Index Scan}} và outer ít dòng → tốt. Inner là {{Seq Scan}} và {{loops}} lớn → rất tệ (n × m).
- **Hash Join**: có node {{Hash}} (pha build) và probe. {{Batches: 4}} (lớn hơn 1) nghĩa là bảng băm tràn ngân sách bộ nhớ {{work_mem}} × {{hash_mem_multiplier}} (mặc định 2.0 từ PG 15; {{work_mem}} là bộ nhớ làm việc tối đa cho mỗi phép sort/hash) và phải ghi tạm xuống đĩa → chậm.

| Thuật toán | Khi planner hay chọn | Dấu hiệu trong plan |
|---|---|---|
| Nested Loop + Index | outer rất nhỏ, inner có index trên khóa join | {{Nested Loop}}, inner {{Index Scan}}, {{loops}} nhỏ |
| Hash Join | hai bên lớn, join bằng {{=}}, đủ bộ nhớ | {{Hash Join}}, {{Hash Cond}}, {{Batches: 1}} |
| Seq Scan | bảng nhỏ hoặc lấy phần lớn bảng | {{Seq Scan}}, {{Rows Removed by Filter}} lớn nếu lọc nhiều |

> Pitfall thực tế: {{EXPLAIN}} (không ANALYZE) chỉ cho kế hoạch ước lượng; luôn dùng {{EXPLAIN ANALYZE}} để có số thật. Và nhớ {{ANALYZE}} (cập nhật thống kê) sau import/xóa dữ liệu lớn.

> Senior tip: nếu thấy Index Cond chỉ dùng một phần điều kiện (ví dụ index {{(a,b)}} nhưng query lọc {{a=? AND c=?}}), hãy cân nhắc index phù hợp hơn. Nhưng đừng tạo index bừa: mỗi index làm chậm ghi và tốn dung lượng.

### Liên hệ phỏng vấn
Trả lời "query chậm bạn xử lý thế nào?": (1) chạy {{EXPLAIN (ANALYZE, BUFFERS)}}; (2) tìm node tốn nhiều thời gian và so rows ước lượng/actual; (3) đọc loại scan/join (Seq Scan + loops lớn, Hash Batches > 1); (4) sửa gốc rễ: thêm/sửa index, cập nhật thống kê, viết lại điều kiện, hoặc tăng {{work_mem}} cục bộ. Giải thích được vì sao planner chọn Seq Scan (selectivity thấp) cho thấy bạn hiểu bản chất.`,
    exercises: [
      {
        title: 'Bộ chọn plan đơn giản: seq scan vs index scan, nested loop vs hash join',
        prompt: `Viết lớp {{PlanChooser}} mô phỏng cách bộ tối ưu chọn kế hoạch.

**Chi phí quét bảng:**
- {{seqScanCost(totalRows)}}: trả về {{totalRows}}.
- {{indexScanCost(totalRows, matchingRows)}}: trả về {{ceilLog2(totalRows)}} cộng {{matchingRows * 4}}. Nếu {{totalRows <= 0}} phần log là 0. Nếu {{matchingRows < 0}} coi như 0.
- {{chooseScan(totalRows, matchingRows)}}: trả về {{SEQ_SCAN}} nếu {{seqScanCost <= indexScanCost}}, ngược lại {{INDEX_SCAN}}.

**Chi phí join (equi-join):**
- {{nestedLoopJoinCost(outerRows, innerRows)}}: {{outerRows * innerRows}} (kết quả kiểu {{long}} để không tràn {{int}}).
- {{hashJoinCost(outerRows, innerRows)}}: {{outerRows + innerRows}}.
- {{chooseJoin(outerRows, innerRows)}}: trả về {{NESTED_LOOP}} nếu nested loop rẻ hơn hoặc bằng, ngược lại {{HASH_JOIN}}. **Ngoại lệ**: khi {{outerRows <= 2}} (outer chỉ 1–2 dòng) luôn trả {{NESTED_LOOP}}, vì vòng ngoài quá nhỏ nên quét lại inner chỉ 1–2 lần là đủ — đây là mô phỏng cho trường hợp inner có index mà mô hình n×m / n+m chưa tính tới.`,
        starter: `class PlanChooser {

    long seqScanCost(int totalRows) {
        throw new UnsupportedOperationException("TODO");
    }

    long indexScanCost(int totalRows, int matchingRows) {
        throw new UnsupportedOperationException("TODO");
    }

    String chooseScan(int totalRows, int matchingRows) {
        throw new UnsupportedOperationException("TODO");
    }

    long nestedLoopJoinCost(int outerRows, int innerRows) {
        throw new UnsupportedOperationException("TODO");
    }

    long hashJoinCost(int outerRows, int innerRows) {
        throw new UnsupportedOperationException("TODO");
    }

    String chooseJoin(int outerRows, int innerRows) {
        throw new UnsupportedOperationException("TODO");
    }

    static int ceilLog2(int n) {
        if (n <= 1) return 0;
        int r = 0;
        int v = 1;
        while (v < n) { v <<= 1; r++; }
        return r;
    }
}`,
        tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object e, Object a) { if (!Objects.equals(e, a)) throw new AssertionError("expected " + e + " but got " + a); }

    public static void main(String[] args) {
        PlanChooser p = new PlanChooser();
        check("seq scan cost is total rows", () -> eq(100000L, p.seqScanCost(100000)));
        check("index scan high selectivity is cheap", () -> {
            long c = p.indexScanCost(1000000, 10);
            eq((long) PlanChooser.ceilLog2(1000000) + 40, c);
        });
        check("index scan negative matching treated as 0", () -> {
            eq((long) PlanChooser.ceilLog2(1024), p.indexScanCost(1024, -5));
        });
        check("choose index scan when few rows match", () -> eq("INDEX_SCAN", p.chooseScan(1000000, 100)));
        check("choose seq scan when many rows match", () -> eq("SEQ_SCAN", p.chooseScan(10000, 9000)));
        check("nested loop cost is product", () -> eq(20000L, p.nestedLoopJoinCost(100, 200)));
        check("hash join cost is sum", () -> eq(300L, p.hashJoinCost(100, 200)));
        check("choose hash join for large tables", () -> eq("HASH_JOIN", p.chooseJoin(10000, 10000)));
        check("choose nested loop when outer tiny", () -> eq("NESTED_LOOP", p.chooseJoin(2, 5000)));
        check("equal join cost prefers nested loop", () -> eq("NESTED_LOOP", p.chooseJoin(2, 2)));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
        reference: `class PlanChooser {

    long seqScanCost(int totalRows) {
        return Math.max(0, totalRows);
    }

    long indexScanCost(int totalRows, int matchingRows) {
        int log = totalRows <= 0 ? 0 : ceilLog2(totalRows);
        int m = Math.max(0, matchingRows);
        return (long) log + (long) m * 4;
    }

    String chooseScan(int totalRows, int matchingRows) {
        long seq = seqScanCost(totalRows);
        long idx = indexScanCost(totalRows, matchingRows);
        return seq <= idx ? "SEQ_SCAN" : "INDEX_SCAN";
    }

    long nestedLoopJoinCost(int outerRows, int innerRows) {
        return (long) outerRows * (long) innerRows;
    }

    long hashJoinCost(int outerRows, int innerRows) {
        return (long) outerRows + (long) innerRows;
    }

    String chooseJoin(int outerRows, int innerRows) {
        long nl = nestedLoopJoinCost(outerRows, innerRows);
        long hj = hashJoinCost(outerRows, innerRows);
        // outer rất nhỏ: nested loop thường được ưu tiên (đặc biệt khi inner có index trong thực tế)
        if (outerRows <= 2) return "NESTED_LOOP";
        return nl <= hj ? "NESTED_LOOP" : "HASH_JOIN";
    }

    static int ceilLog2(int n) {
        if (n <= 1) return 0;
        int r = 0;
        int v = 1;
        while (v < n) { v <<= 1; r++; }
        return r;
    }
}`,
        hints: [
          'Dùng {{ceilLog2}} có sẵn; khi {{totalRows <= 0}} phần log coi như 0. Nhớ ép kiểu {{long}} khi nhân.',
          '{{chooseScan}}: bằng nhau thì chọn {{SEQ_SCAN}}.',
          'Join: nested loop là tích {{n*m}}, hash join là tổng {{n+m}}. Bảng lớn nghiêng về hash join.',
          '{{chooseJoin}}: nhớ ngoại lệ {{outerRows <= 2}} luôn chọn {{NESTED_LOOP}} (đã nêu ở đề).',
        ],
        explain: `### Ý tưởng
- **Chọn scan**: index tìm nhanh (log n) nhưng mỗi dòng khớp tốn truy cập heap ngẫu nhiên. Khi {{matchingRows}} lớn (selectivity thấp), {{indexScanCost}} vượt {{seqScanCost}} → chọn Seq Scan.
- **Chọn join**: nested loop là n × m (rẻ khi một bên rất nhỏ), hash join là n + m (thắng khi hai bên lớn, equi-join). Với {{outerRows}} rất nhỏ, inner có index nên mỗi dòng outer chỉ tốn log(inner) bước chứ không phải quét hết inner; mô hình đơn giản này xấp xỉ bằng luật "outer ≤ 2 dòng thì chọn nested loop".

### Lỗi hay gặp
- Quên {{ceilLog2}} hoặc quên {{totalRows <= 0}} / {{matchingRows < 0}}.
- Nhân {{int}} tràn; dùng {{long}}.
- So sánh bằng nhau sai hướng.

### Liên hệ phỏng vấn
Planner ước lượng chi phí từ thống kê rồi chọn plan rẻ nhất. Khi ước lượng sai ({{rows}} lệch xa {{actual rows}}) nó chọn sai — vì vậy {{ANALYZE}} quan trọng như thêm index.`,
      },
    ],
    check: [
      {
        q: 'Trong {{EXPLAIN ANALYZE}} bạn thấy {{Seq Scan}} với {{Rows Removed by Filter}} rất lớn. Điều đó nói lên gì?',
        options: [
          'DB đã dùng index rất hiệu quả',
          'DB đọc nhiều dòng từ bảng rồi loại bỏ phần lớn bằng điều kiện Filter sau khi đọc',
          'Bảng bị thiếu dữ liệu',
          'Câu lệnh chắc chắn chạy dưới 1ms',
        ],
        answer: 1,
        explain: '**Phương án 2 đúng**: Seq Scan đọc tuần tự và áp Filter; {{Rows Removed by Filter}} lớn nghĩa là đọc nhiều nhưng giữ lại ít. **1** sai vì đây là Seq Scan. **3** sai: đó là dòng bị loại bởi điều kiện. **4** sai: thời gian thực phải xem {{actual time}}.',
      },
      {
        q: 'Vì sao planner đôi khi chọn Seq Scan dù bảng có index trên cột trong WHERE?',
        options: [
          'Vì PostgreSQL bỏ qua index khi bảng có hơn 1000 dòng',
          'Vì điều kiện khớp phần lớn bảng (selectivity thấp) nên đọc tuần tự rẻ hơn nhảy ngẫu nhiên theo index',
          'Vì Index Scan luôn chậm hơn Seq Scan',
          'Vì EXPLAIN ANALYZE không hiển thị Index Scan',
        ],
        answer: 1,
        explain: '**Phương án 2 đúng**: Index Scan tốn chi phí nhảy ngẫu nhiên về heap; nếu khớp phần lớn bảng, đọc tuần tự rẻ hơn. **1** sai: không có ngưỡng cố định. **3** sai: selectivity cao thì Index Scan thường nhanh hơn. **4** sai: EXPLAIN ANALYZE hiển thị node thực tế.',
      },
      {
        q: '{{EXPLAIN ANALYZE}} cho thấy {{Hash Join}} với {{Batches: 8}}. Bước xử lý hợp lý đầu tiên là gì?',
        options: [
          'Xóa index để planner chọn Seq Scan',
          'Tăng {{work_mem}} cục bộ cho phiên chạy truy vấn đó rồi đo lại',
          'Luôn tăng {{work_mem}} toàn hệ thống lên rất cao',
          'Đổi join thành {{CROSS JOIN}}',
        ],
        answer: 1,
        explain: '**Phương án 2 đúng**: {{Batches > 1}} nghĩa là bảng băm tràn bộ nhớ và ghi tạm ra đĩa; tăng {{work_mem}} cục bộ ({{SET LOCAL work_mem = ...}}) rồi đo lại. **3** sai: {{work_mem}} cấp cho mỗi phép sort/hash mỗi phiên, tăng toàn cục dễ cạn RAM. **1,4** không giải quyết nguyên nhân.',
      },
    ],
    related: ['sql-015', 'sql-017', 'db-001', 'sql-005'],
    tags: ['explain analyze', 'seq scan', 'index scan', 'bitmap scan', 'hash join', 'nested loop', 'cost'],
  },
  {
    id: 'lesson-sql-013',
    track: 'sql',
    order: 13,
    title: 'Keyset pagination: cursor trên danh sách đã sắp xếp, so sánh với OFFSET',
    level: 'senior',
    minutes: 30,
    goals: [
      'Giải thích vì sao OFFSET lớn buộc DB đọc và bỏ qua nhiều dòng, và vì sao dữ liệu thay đổi gây trùng/bỏ sót trang',
      'Cài đặt keyset pagination (seek/cursor) trên danh sách đã sắp xếp theo khoá ghép {{(createdAt DESC, id DESC)}} và xử lý tie-breaker đúng',
      'So sánh chi phí OFFSET và keyset, và nêu trade-off: không nhảy trang tùy ý nhưng trang sâu ổn định',
    ],
    body: `### OFFSET pagination: dễ viết nhưng trả giá ở trang sâu
**Phân trang** (pagination) là chia kết quả lớn thành từng trang nhỏ. Cách quen thuộc:

~~~sql
SELECT id, created_at, amount
FROM orders
WHERE account_id = 42
ORDER BY created_at DESC, id DESC
LIMIT 20 OFFSET 9980;  -- trang 500, mỗi trang 20
~~~

**OFFSET N** nghĩa là "bỏ qua N dòng đầu". DB phải đi qua 9.980 dòng đầu theo đúng thứ tự rồi mới trả 20 dòng. Trang 1 đọc 20 dòng, trang 500 đọc 10.000 dòng. Chi phí tăng **tuyến tính** theo offset.

Còn một vấn đề về **tính đúng đắn** (không chỉ chậm): nếu có đơn mới chèn vào đầu trong lúc chuyển trang, mọi dòng bị đẩy xuống — trang sau có thể lặp lại một đơn đã thấy; nếu xóa dòng thì có thể bỏ sót. OFFSET neo theo *vị trí đếm* ("dòng thứ 9.981"), không neo theo *nội dung*, nên nội dung thay đổi là vị trí lệch.

> Pitfall thực tế: {{Page<T>}} của Spring Data JPA mặc định chạy thêm {{SELECT COUNT(*)}} để tính tổng số trang; trên bảng chục triệu dòng câu đếm này rất đắt. Nếu không cần tổng trang, hãy dùng {{Slice<T>}}.

### Keyset pagination (seek/cursor): neo theo mốc
**Keyset pagination** (seek method, cursor pagination) gửi lại *khóa của dòng cuối trang trước* làm **cursor** (mốc), và truy vấn các dòng "đứng sau" mốc đó:

~~~sql
SELECT id, created_at, amount
FROM orders
WHERE account_id = 42
  AND (created_at, id) < (:last_created_at, :last_id)
ORDER BY created_at DESC, id DESC
LIMIT 20;
~~~

Với index B-tree (cây cân bằng — cấu trúc index mặc định, giữ dữ liệu có thứ tự nên tìm theo khoảng rất nhanh) trên {{(account_id, created_at DESC, id DESC)}}, DB đi xuống cây tới vị trí mốc (O(log n), logarit — tăng rất chậm: 1 triệu dòng chỉ khoảng 20 bước) rồi đọc tiếp 20 dòng. Trang 1 hay trang 5000 đều tốn gần như nhau: **log n + limit**.

So sánh bộ {{(a, b) < (x, y)}} theo thứ tự từ điển: nhỏ hơn khi {{a < x}} hoặc {{a == x và b < y}}.

### Vì sao bắt buộc cần tie-breaker
**Tie-breaker** (khóa phụ phá thế hòa) đảm bảo thứ tự *duy nhất*. Nhiều đơn có thể cùng {{created_at}}. Nếu ORDER BY chỉ có {{created_at}}:
- Thứ tự giữa các dòng hòa không xác định → trang sau có thể lặp/bỏ sót.
- Điều kiện {{created_at < :last_created_at}} sẽ bỏ sót mọi dòng cùng thời điểm với mốc nhưng chưa được trả.

Vì vậy luôn thêm cột duy nhất (thường {{id}}) vào cả ORDER BY và điều kiện cursor: {{ORDER BY created_at DESC, id DESC}} và {{(created_at, id) < (last_created_at, last_id)}}. Hướng so sánh phải khớp hướng sắp xếp (DESC dùng {{<}}).

### Mô phỏng trong Java
Trên danh sách đã sắp xếp: OFFSET tương đương duyệt từ đầu, đếm bỏ qua {{offset}} phần tử rồi lấy {{limit}}. Keyset tương đương tìm vị trí "đứng sau mốc" rồi lấy {{limit}} phần tử tiếp theo.

Sơ đồ dưới đây so sánh hai đường đi trên cùng danh sách [A, B, C, D, E, F, G, H] (mới -> cũ):

~~~flow
title: OFFSET duyệt-bỏ, Keyset nhảy-tới-mốc
dir: LR
list[(Danh sách: A B C D E F G H)] -> off{Offset 3 limit 2}
list -> key{Keyset sau C limit 2}
off -> offread[Đọc A B C bỏ qua rồi lấy D E]
key -> keyread[Tìm sau C rồi lấy D E]
offread -> cost1[Chạm 5 phần tử]
keyread -> cost2[Mốc + 2 phần tử]
~~~

| Tiêu chí | OFFSET | Keyset (cursor) |
|---|---|---|
| Chi phí trang sâu | Tăng tuyến tính theo offset | Gần như không đổi (log n + limit với index) |
| Dữ liệu chèn/xóa giữa chừng | Dễ trùng/bỏ sót trang | Ổn định (neo theo mốc) |
| Nhảy tới trang N bất kỳ | Có | Không trực tiếp (chỉ đi tiếp/lùi từ cursor) |
| Triển khai | Rất đơn giản | Cần cursor, index khớp ORDER BY, tie-breaker |

> Senior tip: trả cursor cho client dưới dạng chuỗi mờ (opaque), ví dụ mã hóa Base64 của {{(createdAt,id)}}, thay vì lộ tham số thô. Đừng dùng offset lớn làm API public cho bảng rất lớn.

### Liên hệ phỏng vấn
Câu hay gặp: "API danh sách giao dịch chậm dần khi user kéo xuống cuối?" Trả lời: OFFSET quét bỏ qua nhiều dòng; đề xuất keyset pagination với index khớp {{WHERE + ORDER BY}}, giải thích cần tie-breaker {{id}}, và nêu trade-off (mất nhảy trang tùy ý, đổi sang "tải thêm"/cursor). Phân biệt {{Page}} (count + offset) và {{Slice}}/{{ScrollPosition}} trong Spring Data.`,
    exercises: [
      {
        title: 'Cài đặt OFFSET và keyset pagination trên danh sách đã sắp xếp',
        prompt: `Cho lớp {{Item}} (đã có): {{id}} (int, duy nhất) và {{createdAt}} (long). Danh sách đầu vào **đã sắp xếp** theo {{createdAt DESC, id DESC}}. Viết lớp {{Paginator}}:

- {{List<Item> offsetPage(List<Item> sorted, int offset, int limit)}}: trả tối đa {{limit}} phần tử bắt đầu sau {{offset}} phần tử đầu.
- {{long offsetVisited(int offset, int limit, int total)}}: số phần tử phải "chạm tới" khi dùng OFFSET: {{offset + limit}} nhưng không vượt {{total}}. Nếu {{offset >= total}} trả {{total}}.
- {{List<Item> keysetPage(List<Item> sorted, Long afterCreatedAt, Integer afterId, int limit)}}: nếu cursor null ({{afterCreatedAt == null || afterId == null}}) trả trang đầu. Ngược lại trả tối đa {{limit}} phần tử **đứng sau** cursor. Phần tử {{x}} đứng sau cursor {{(t,id)}} khi {{x.createdAt < t}} hoặc {{(x.createdAt == t && x.id < id)}}.
- {{int keysetScanCount(List<Item> sorted, Long afterCreatedAt, Integer afterId, int limit)}}: mô phỏng duyệt tuyến tính: đếm số phần tử đã kiểm tra cho tới khi xác định xong trang. Nếu cursor null, trả {{min(limit, size)}}. Nếu có cursor, duyệt từ đầu, tăng đếm mỗi phần tử; phần tử sau cursor được thu vào kết quả tới đủ {{limit}}.

Giả định: {{sorted}} không null, {{offset >= 0}}, {{limit >= 0}}.`,
        starter: `class Item {
    final int id;
    final long createdAt;
    Item(int id, long createdAt) { this.id = id; this.createdAt = createdAt; }
}

class Paginator {

    List<Item> offsetPage(List<Item> sorted, int offset, int limit) {
        throw new UnsupportedOperationException("TODO");
    }

    long offsetVisited(int offset, int limit, int total) {
        if (total <= 0) return 0;
        if (offset >= total) return total;
        long v = (long) offset + (long) limit;
        return Math.min(v, total);
    }

    List<Item> keysetPage(List<Item> sorted, Long afterCreatedAt, Integer afterId, int limit) {
        throw new UnsupportedOperationException("TODO");
    }

    int keysetScanCount(List<Item> sorted, Long afterCreatedAt, Integer afterId, int limit) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
        tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object e, Object a) { if (!Objects.equals(e, a)) throw new AssertionError("expected " + e + " but got " + a); }

    static List<Item> data() {
        return Arrays.asList(
            new Item(5, 1000L),
            new Item(3, 1000L),
            new Item(9, 900L),
            new Item(2, 800L),
            new Item(7, 800L),
            new Item(1, 700L)
        );
    }

    static String ids(List<Item> xs) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < xs.size(); i++) { if (i>0) sb.append(','); sb.append(xs.get(i).id); }
        return sb.toString();
    }

    static List<Item> buildMany() {
        List<Item> a = new ArrayList<>();
        for (int i = 0; i < 200; i++) {
            a.add(new Item(i, 200L - i));
        }
        return a;
    }

    public static void main(String[] args) {
        Paginator p = new Paginator();
        List<Item> d = data();

        check("offset page basic", () -> eq("9,2", ids(p.offsetPage(d, 2, 2))));
        check("offset page beyond end", () -> eq("1", ids(p.offsetPage(d, 5, 5))));
        check("offset visited grows with offset", () -> {
            eq(4L, p.offsetVisited(2, 2, 6));
            eq(6L, p.offsetVisited(5, 5, 6));
        });
        check("keyset first page", () -> eq("5,3", ids(p.keysetPage(d, null, null, 2))));
        check("keyset after cursor respects tie-breaker", () -> eq("9,2", ids(p.keysetPage(d, 1000L, 3, 2))));
        check("keyset after non-tie cursor", () -> eq("1", ids(p.keysetPage(d, 800L, 2, 2))));
        check("keyset scan count first page", () -> eq(2, p.keysetScanCount(d, null, null, 2)));
        check("keyset scan count after deep cursor includes skipped prefix", () -> eq(6, p.keysetScanCount(d, 800L, 2, 2)));
        check("offset visited vs keyset on deep page scenario", () -> {
            eq(100L, p.offsetVisited(80, 20, 200));
            eq(101, p.keysetScanCount(buildMany(), 120L, 0, 20));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
        reference: `class Item {
    final int id;
    final long createdAt;
    Item(int id, long createdAt) { this.id = id; this.createdAt = createdAt; }
}

class Paginator {

    List<Item> offsetPage(List<Item> sorted, int offset, int limit) {
        if (limit <= 0 || offset >= sorted.size()) return Collections.emptyList();
        int from = Math.max(0, offset);
        int to = Math.min(sorted.size(), from + limit);
        if (from >= to) return Collections.emptyList();
        return new ArrayList<>(sorted.subList(from, to));
    }

    long offsetVisited(int offset, int limit, int total) {
        if (total <= 0) return 0;
        if (offset >= total) return total;
        long v = (long) offset + (long) limit;
        return Math.min(v, total);
    }

    private boolean afterCursor(Item x, long t, int id) {
        if (x.createdAt < t) return true;
        if (x.createdAt > t) return false;
        return x.id < id;
    }

    List<Item> keysetPage(List<Item> sorted, Long afterCreatedAt, Integer afterId, int limit) {
        if (limit <= 0) return Collections.emptyList();
        List<Item> out = new ArrayList<>();
        boolean useCursor = afterCreatedAt != null && afterId != null;
        for (Item it : sorted) {
            if (useCursor && !afterCursor(it, afterCreatedAt, afterId)) continue;
            out.add(it);
            if (out.size() == limit) break;
        }
        return out;
    }

    int keysetScanCount(List<Item> sorted, Long afterCreatedAt, Integer afterId, int limit) {
        if (limit <= 0) return 0;
        boolean useCursor = afterCreatedAt != null && afterId != null;
        if (!useCursor) return Math.min(limit, sorted.size());
        int scanned = 0;
        int taken = 0;
        for (Item it : sorted) {
            scanned++;
            if (afterCursor(it, afterCreatedAt, afterId)) {
                taken++;
                if (taken == limit) break;
            }
        }
        return scanned;
    }
}`,
        hints: [
          'OFFSET: dùng {{subList(from, to)}} với {{to = min(size, offset+limit)}}. Xử lý {{offset >= size}} hoặc {{limit <= 0}}.',
          'Keyset: phần tử đứng sau cursor {{(t,id)}} khi {{createdAt < t}} hoặc {{(createdAt == t && id < id)}}. Đừng quên nhánh {{id}} khi thời gian bằng nhau (tie-breaker).',
          '{{keysetScanCount}}: cursor null trả {{min(limit,size)}}. Có cursor thì duyệt từ đầu, đếm mỗi phần tử; nếu sau cursor thì thu vào kết quả tới đủ {{limit}} rồi dừng.',
        ],
        explain: `### Ý tưởng
- **OFFSET** lấy theo chỉ số: {{offsetVisited}} cho thấy trang sâu "chạm" nhiều phần tử (offset + limit).
- **Keyset** lọc theo mốc: {{afterCursor}} phải so sánh cả {{createdAt}} và {{id}}. Chỉ so {{createdAt}} sẽ bỏ sót dòng cùng thời điểm có {{id}} nhỏ hơn mốc.
- {{keysetScanCount}} mô phỏng duyệt tuyến tính; trong DB thật với index B-tree phù hợp, tìm mốc là O(log n) nên lợi ích trang sâu còn lớn hơn.

### Lỗi hay gặp
- Quên tie-breaker {{id}} khi {{createdAt}} bằng nhau.
- So sánh ngược chiều (dùng {{>}} trong khi sắp xếp DESC).
- Không xử lý cursor null (trang đầu) hoặc {{limit <= 0}}.

### Liên hệ phỏng vấn
Keyset cho cuộn/trang tiếp theo nhanh và ổn định nhưng không hỗ trợ nhảy thẳng trang 500; đổi hướng sắp xếp/filter thì cursor và index phải khớp {{(cột lọc, cột sắp xếp, tie-breaker)}}.`,
      },
    ],
    check: [
      {
        q: 'Vì sao {{ORDER BY created_at DESC, id DESC}} với {{id}} duy nhất quan trọng cho keyset pagination?',
        options: [
          'Vì {{id}} giúp DB không cần index',
          'Vì {{id}} là tie-breaker đảm bảo thứ tự duy nhất, tránh bỏ sót/trùng dòng khi nhiều bản ghi cùng {{created_at}}',
          'Vì OFFSET yêu cầu phải có hai cột',
          'Vì {{id}} luôn lớn hơn {{created_at}}',
        ],
        answer: 1,
        explain: '**Phương án 2 đúng**: khi nhiều dòng cùng {{created_at}}, thiếu tie-breaker làm thứ tự không xác định và điều kiện chỉ so {{created_at}} sẽ bỏ sót các dòng hòa. **1** sai: index vẫn quan trọng. **3** sai: OFFSET không bắt buộc hai cột. **4** sai.',
      },
      {
        q: 'So với OFFSET, lợi ích chính của keyset pagination ở trang rất sâu là gì?',
        options: [
          'Luôn trả về tổng số trang chính xác miễn phí',
          'Không cần ORDER BY',
          'Chi phí không tăng tuyến tính theo số trang đã bỏ qua vì truy vấn neo theo mốc (với index phù hợp)',
          'Cho phép nhảy trực tiếp tới trang bất kỳ nhanh hơn',
        ],
        answer: 2,
        explain: '**Phương án 3 đúng**: keyset neo theo mốc nên với index phù hợp DB đi tới vị trí mốc (log n) thay vì đếm bỏ qua offset dòng. **1** sai: không tự có tổng số trang. **2** sai: vẫn bắt buộc ORDER BY ổn định. **4** sai: keyset không hỗ trợ nhảy tùy ý trực tiếp.',
      },
      {
        q: 'Bảng giao dịch rất lớn, người dùng cuộn xem lịch sử liên tục (infinite scroll). Chọn chiến lược hợp lý nhất?',
        options: [
          'OFFSET lớn dần vì dễ cài đặt nhất',
          'Keyset (cursor) pagination với index khớp {{WHERE/ORDER BY}} và tie-breaker',
          'Không phân trang, trả toàn bộ bảng',
          'Sắp xếp ngẫu nhiên mỗi lần để cân bằng tải',
        ],
        answer: 1,
        explain: '**Phương án 2 đúng**: cuộn liên tục truy cập tuần tự trang sau, keyset cho hiệu năng ổn định ở trang sâu và tránh trùng/bỏ sót khi có dữ liệu mới. **1** sai: OFFSET càng sâu càng chậm. **3** sai: trả toàn bộ bảng không thực tế. **4** sai: phá vỡ tính nhất quán.',
      },
    ],
    related: ['db-005', 'api-017', 'sql-002', 'sql-011'],
    tags: ['pagination', 'keyset', 'cursor', 'offset', 'seek', 'index'],
  },
  {
    id: 'lesson-sql-014',
    track: 'sql',
    order: 14,
    title: 'Window function cho báo cáo giao dịch ngân hàng: PARTITION BY, running balance, LAG và so với GROUP BY',
    level: 'senior',
    minutes: 30,
    goals: [
      'Giải thích {{PARTITION BY}}, {{ORDER BY}} và frame trong {{OVER(...)}} và phân biệt {{ROW_NUMBER}} với {{RANK}} khi có giá trị bằng nhau',
      'Viết được truy vấn PostgreSQL tính số dư lũy kế (running balance) bằng {{SUM() OVER}} và phát hiện giao dịch bất thường bằng {{LAG}}',
      'Nêu rõ khác biệt giữa window function và {{GROUP BY}}, và tự mô phỏng running balance, rank theo partition trên {{List<Txn>}} bằng Java thuần',
    ],
    body: `**Tóm tắt:** Window function (hàm cửa sổ) cho phép tính giá trị phân tích trên một "cửa sổ" các dòng liên quan mà vẫn **giữ nguyên từng dòng**; nhờ vậy ta xếp hạng giao dịch, tính số dư lũy kế và so sánh với giao dịch trước trong cùng tài khoản mà không phải gộp mất chi tiết như {{GROUP BY}}.

### Window function là gì
**Window function** là hàm được tính trên một tập dòng liên quan tới dòng hiện tại, nhưng kết quả được gắn thêm vào **mỗi dòng** (một dòng đầu vào vẫn cho ra một dòng đầu ra). Cú pháp tổng quát:

~~~sql
<ham>(...) OVER (
  PARTITION BY <cot_chia_nhom>
  ORDER BY <cot_thu_tu>
  ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
)
~~~

- {{PARTITION BY}}: **chia nhóm** (partition, phân vùng) dữ liệu thành các nhóm độc lập. Window function chỉ "nhìn" các dòng trong cùng partition với dòng hiện tại. Ví dụ {{PARTITION BY account_id}} thì mỗi tài khoản là một nhóm riêng, giao dịch của tài khoản A không ảnh hưởng tới tài khoản B. Bỏ qua {{PARTITION BY}} thì cả bảng là một partition.
- {{ORDER BY}} trong {{OVER}}: xác định **thứ tự dòng bên trong mỗi partition**. Thứ tự này quyết định ai đứng trước/đứng sau khi xếp hạng, và quyết định "lũy kế tới đâu" khi cộng dồn.
- **Frame** (khung cửa sổ): với hàm tổng hợp như {{SUM}}, {{AVG}}, frame quy định "tính trên những dòng nào so với dòng hiện tại". {{ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW}} nghĩa là: từ dòng đầu partition tới đúng dòng hiện tại (cộng từng dòng một). **Lưu ý**: nếu có {{ORDER BY}} mà không ghi frame, PostgreSQL mặc định dùng {{RANGE ... CURRENT ROW}}; {{RANGE}} coi các dòng có cùng giá trị ORDER BY là "đồng hạng" và gộp chúng, nên running balance có thể nhảy bất thường khi trùng thời điểm. Sao kê tiền nên ghi rõ {{ROWS ...}} và thêm cột phụ (ví dụ {{tx_id}}) để thứ tự xác định. Các hàm xếp hạng ({{ROW_NUMBER}}, {{RANK}}) và {{LAG}} bỏ qua frame.

Về thứ tự thực thi trong SQL: window function được tính **sau** {{WHERE}}, {{GROUP BY}}, {{HAVING}} và **trước** {{ORDER BY}} cuối cùng của câu truy vấn. Vì vậy không thể lọc {{WHERE rn <= 3}} ngay ở cùng mức với nơi định nghĩa {{rn}}; phải bọc trong truy vấn con (subquery) hoặc CTE (Common Table Expression, truy vấn tạm đặt tên).

### ROW_NUMBER và RANK: xếp hạng trong từng partition
Giả sử muốn biết giao dịch nào lớn nhất trong mỗi tài khoản. {{ROW_NUMBER()}} gán số thứ tự 1, 2, 3... không trùng trong mỗi partition theo thứ tự đã chỉ định. {{RANK()}} gán cùng hạng cho các dòng **bằng nhau** (tie, hòa) và **nhảy hạng** sau đó (giống xếp hạng thể thao: hai người hạng 1 thì người tiếp theo là hạng 3). {{DENSE_RANK()}} cũng cùng hạng khi hòa nhưng **không nhảy** (người tiếp theo là hạng 2).

~~~sql
SELECT account_id, tx_id, amount,
       ROW_NUMBER() OVER (PARTITION BY account_id ORDER BY amount DESC, tx_id) AS rn,
       RANK()       OVER (PARTITION BY account_id ORDER BY amount DESC)         AS rk
FROM bank_txn;
~~~

Ví dụ một tài khoản có các giao dịch 500, 500, 200 (sắp theo amount giảm dần): {{ROW_NUMBER}} cho 1, 2, 3 (thêm {{tx_id}} để ổn định khi tie); {{RANK}} cho 1, 1, 3. Chọn hàm nào tùy mục đích: "lấy đúng 1 giao dịch lớn nhất" nên dùng {{ROW_NUMBER}}; "tất cả giao dịch thuộc mức cao nhất" nên dùng {{RANK}}.

### Running balance bằng SUM() OVER
**Running balance** (số dư lũy kế, hay running total) là tổng cộng dồn từ đầu tới thời điểm hiện tại, giống cột số dư trên sao kê ngân hàng. Mỗi giao dịch cộng (hoặc trừ, nếu amount âm) vào số dư của các giao dịch trước đó trong **cùng tài khoản**.

~~~sql
SELECT account_id, tx_id, tx_date, amount,
       SUM(amount) OVER (
         PARTITION BY account_id
         ORDER BY tx_date, tx_id
         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
       ) AS running_balance
FROM bank_txn
ORDER BY account_id, tx_date, tx_id;
~~~

Với {{PARTITION BY account_id}}, tổng lũy kế **reset** khi sang tài khoản khác: số dư của tài khoản B bắt đầu lại từ đầu, không dính sang tài khoản A. Đây là điểm mấu chốt khi làm báo cáo nhiều tài khoản.

### LAG: phát hiện giao dịch bất thường bằng cách nhìn về dòng trước
{{LAG(expr, offset, default)}} là hàm trả về giá trị {{expr}} của dòng **đứng trước** {{offset}} vị trí trong cùng partition (mặc định offset = 1, tức dòng ngay trước). Nếu không có dòng trước (dòng đầu partition) thì trả {{default}} (mặc định {{NULL}}). Ngược lại, {{LEAD}} nhìn về dòng sau.

Trong báo cáo giao dịch ngân hàng, {{LAG}} rất hữu ích để phát hiện bất thường:
- So sánh số tiền với giao dịch liền trước: {{amount - LAG(amount, 1, 0) OVER (PARTITION BY account_id ORDER BY tx_date, tx_id)}} cho ra độ chênh lệch (delta). Delta tăng đột biến có thể là dấu hiệu giao dịch bất thường.
- Kiểm tra giao dịch đầu tiên của tài khoản: nếu {{LAG(tx_id) OVER (...) IS NULL}} thì đây là giao dịch đầu tiên trong partition.

~~~sql
SELECT account_id, tx_id, tx_date, amount,
       LAG(amount, 1, 0) OVER (
         PARTITION BY account_id ORDER BY tx_date, tx_id
       ) AS prev_amount,
       amount - LAG(amount, 1, 0) OVER (
         PARTITION BY account_id ORDER BY tx_date, tx_id
       ) AS delta_from_prev,
       CASE
         WHEN amount > 5 * GREATEST(LAG(amount, 1, amount) OVER (
                PARTITION BY account_id ORDER BY tx_date, tx_id), 1)
         THEN 'ANOMALY'
         ELSE 'OK'
       END AS flag
FROM bank_txn
ORDER BY account_id, tx_date, tx_id;
~~~

Ví dụ: tài khoản có các giao dịch 100, 120, 1500, 130 thì delta của giao dịch 1500 so với 120 là 1380 và bị gắn cờ {{ANOMALY}} (gấp nhiều lần giao dịch trước) — đây là tín hiệu cần rà soát.\nSơ đồ dưới đây minh họa luồng tính số dư lũy kế và phát hiện giao dịch bất thường cho mỗi tài khoản:\n~~~flow\ntitle: Báo cáo giao dịch: số dư lũy kế và phát hiện bất thường\ndir: TB\ntxn[Giao dịch bank_txn] -> part[PARTITION BY account_id]\npart -> sort[ORDER BY tx_date, tx_id]\nsort -> bal[SUM(...) OVER ... ROWS: số dư lũy kế]\nbal -> lag[LAG(amount): so với giao dịch trước]\nlag -> flag{Delta quá lớn?}\nflag -> anomaly[Gắn cờ ANOMALY]: có\nflag -> ok[Gắn OK]: không\nanomaly -> out[Mỗi dòng giữ nguyên, thêm cột]\nok -> out\n~~~\n

### So sánh với GROUP BY
{{GROUP BY}} **gộp** nhiều dòng thành một dòng đại diện cho mỗi nhóm. Window function **không gộp**, giữ nguyên từng dòng.

~~~sql
-- GROUP BY: 1 dòng / tài khoản, mất chi tiết từng giao dịch
SELECT account_id,
       COUNT(*) AS tx_count,
       SUM(amount) AS total_amount
FROM bank_txn
GROUP BY account_id;

-- Window function: giữ từng giao dịch, thêm ngữ cảnh của cả nhóm
SELECT account_id, tx_id, tx_date, amount,
       COUNT(*)    OVER (PARTITION BY account_id) AS tx_count_in_account,
       SUM(amount) OVER (PARTITION BY account_id
                         ORDER BY tx_date, tx_id
                         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_balance
FROM bank_txn;
~~~

| Tiêu chí | {{GROUP BY}} | Window function |
|---|---|---|
| Số dòng đầu ra | Giảm: 1 dòng / nhóm | Giữ nguyên: 1 dòng / dòng đầu vào |
| Chi tiết từng dòng | Mất sau khi gộp | Giữ lại, thêm cột tính toán |
| Tính lũy kế, xếp hạng, so với dòng trước | Không làm trực tiếp được | Là mục đích chính ({{SUM OVER}}, {{ROW_NUMBER}}, {{LAG}}) |
| Khi nào dùng | Báo cáo tổng hợp (tổng, đếm, trung bình theo nhóm) | Báo cáo chi tiết cần ngữ cảnh (sao kê, xếp hạng, phát hiện bất thường) |

Hai cách bổ sung cho nhau, không thay thế nhau. Thực tế hay cần cả hai: dùng window function để gắn running balance/rank, rồi có thể {{GROUP BY}} ở tầng khác để tổng hợp.

### Ví dụ đời thực
**Tình huống:** Ngân hàng số có bảng {{bank_txn}} (~8 triệu giao dịch/tháng, 400 nghìn tài khoản). Bộ phận vận hành cần báo cáo sao kê hàng ngày kèm số dư lũy kế và một danh sách giao dịch "đột biến" (lớn gấp ≥ 5 lần giao dịch liền trước của cùng tài khoản) để rà soát thủ công.

**Triệu chứng ban đầu:** Dev viết vòng lặp trong Java: với mỗi tài khoản nạp toàn bộ giao dịch rồi tự cộng dồn và so sánh. Job chạy 45 phút, chiếm 6 GB RAM vì giữ nhiều list trong bộ nhớ, và thỉnh thoảng timeout.

**Điều tra:** Profiling cho thấy phần lớn thời gian là round-trip DB (truy vấn lặp theo từng tài khoản) và xử lý trong ứng dụng. Dữ liệu cần thiết (thứ tự, tổng lũy kế, giá trị trước) đều là phép toán theo thứ tự trong nhóm — đúng bài toán của window function.

**Xử lý:** Chuyển logic xuống DB bằng một truy vấn window function: {{SUM(...) OVER (PARTITION BY account_id ORDER BY tx_date, tx_id ROWS ...)}} cho running balance, {{LAG(amount) OVER (PARTITION BY account_id ORDER BY tx_date, tx_id)}} cho delta. Thêm index {{(account_id, tx_date, tx_id)}} để DB đọc theo đúng thứ tự partition và tránh bước sort tốn kém. Lọc cờ {{ANOMALY}} ở truy vấn ngoài.

**Kết quả đo được:** Job giảm còn ~2 phút 10 giây, RAM ứng dụng giảm xuống dưới 400 MB (chỉ stream kết quả). Truy vấn chạy ổn định nhờ index khớp {{PARTITION BY + ORDER BY}}. Độ chính xác tăng vì frame {{ROWS}} loại bỏ lỗi cộng gộp khi trùng thời điểm.

### Liên hệ phỏng vấn
Khi được hỏi "Làm sao tính số dư lũy kế / xếp hạng giao dịch trong mỗi tài khoản?" hãy trả lời theo cấu trúc: (1) dùng window function với {{PARTITION BY account_id}} để tách từng tài khoản, (2) {{ORDER BY}} theo thời gian (+ id) để có thứ tự xác định, (3) {{SUM(...) OVER (... ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)}} cho running balance và nêu rõ bẫy frame mặc định {{RANGE}}, (4) {{ROW_NUMBER}} vs {{RANK}} khi tie, (5) {{LAG}} để so với dòng trước phục vụ phát hiện bất thường, (6) so sánh với {{GROUP BY}} (GROUP BY mất chi tiết dòng). Nêu thêm index {{(account_id, tx_date, tx_id)}} và việc DB thực thi bằng sort + duyệt một lần ({{WindowAgg}}) là điểm cộng senior.

### Trả lời mẫu khi phỏng vấn
"Với báo cáo giao dịch ngân hàng, em dùng window function để vừa giữ chi tiết từng giao dịch vừa có số liệu theo ngữ cảnh tài khoản. Cụ thể, em {{PARTITION BY account_id}} để mỗi tài khoản là một nhóm riêng, {{ORDER BY tx_date, tx_id}} để xác định thứ tự. Số dư lũy kế tính bằng {{SUM(amount) OVER (PARTITION BY account_id ORDER BY tx_date, tx_id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)}}; em ghi rõ {{ROWS}} thay vì để mặc định {{RANGE}} vì {{RANGE}} gộp các dòng đồng hạng cùng thời điểm và làm số dư nhảy sai. Để xếp hạng giao dịch lớn trong tài khoản em dùng {{ROW_NUMBER}} nếu cần hạng duy nhất, còn {{RANK}} nếu muốn các giao dịch bằng nhau cùng hạng. Để phát hiện bất thường em dùng {{LAG(amount)}} để lấy giá trị giao dịch trước và so sánh delta. Khác với {{GROUP BY}} vốn gộp thành một dòng mỗi tài khoản và mất chi tiết, window function giữ từng dòng nên phù hợp cho sao kê. Về hiệu năng, DB thường sort theo partition/order rồi duyệt một lần, nên index {{(account_id, tx_date, tx_id)}} giúp tránh sort và truy vấn chạy ổn định."

> Senior tip: luôn thêm cột tie-breaker duy nhất ({{tx_id}}) vào {{ORDER BY}} của window khi tính running balance hoặc dùng {{ROW_NUMBER}}, để kết quả **xác định** (deterministic) và không phụ thuộc thứ tự vật lý của bảng. Kiểm tra bằng {{EXPLAIN (ANALYZE, BUFFERS)}}: nếu thấy {{Sort}} tốn kém trước {{WindowAgg}}, cân nhắc index khớp {{(partition_col, order_col)}}; và nhớ frame {{ROWS}} cho tiền để tránh bẫy {{RANGE}} khi trùng timestamp.`,
    exercises: [
      {
        title: 'Mô phỏng running balance và rank theo partition trên giao dịch ngân hàng',
        prompt: `Cho lớp {{Txn}} (đã có): {{account}} (String, mã tài khoản), {{date}} (String dạng {{yyyy-MM-dd}}), {{amount}} (long, số tiền giao dịch, có thể âm). Viết lớp {{BankReport}} mô phỏng window function trên {{List<Txn>}}:

- {{rankByAmountDesc(List<Txn> txns)}}: trả {{List<Integer>}} thẳng hàng với đầu vào. Mỗi phần tử là hạng của giao dịch trong **cùng tài khoản** theo {{amount}} giảm dần, dùng ngữ nghĩa {{ROW_NUMBER}} (hạng 1 là lớn nhất, không trùng). Khi hai giao dịch cùng tài khoản có {{amount}} bằng nhau, giao dịch xuất hiện **trước** trong danh sách đầu vào nhận hạng nhỏ hơn (ổn định).
- {{runningBalance(List<Txn> txns)}}: trả {{List<Long>}} thẳng hàng với đầu vào. Mỗi phần tử là số dư lũy kế của giao dịch đó trong **cùng tài khoản**, cộng dồn theo thứ tự {{date}} tăng dần; nếu cùng {{date}} thì giao dịch xuất hiện trước trong danh sách đầu vào được cộng trước (frame ROWS, từng dòng một).

Yêu cầu: kết quả phải gắn đúng vị trí từng dòng đầu vào (dòng {{i}} ra giá trị {{i}}), đầu vào có thể lộn xộn và các tài khoản xen kẽ, số dư lũy kế **reset** khi sang tài khoản khác, **không được sửa** danh sách đầu vào.`,
        starter: `class Txn {
    final String account;
    final String date;   // yyyy-MM-dd
    final long amount;
    Txn(String account, String date, long amount) {
        this.account = account;
        this.date = date;
        this.amount = amount;
    }
}

class BankReport {

    // ROW_NUMBER() OVER (PARTITION BY account ORDER BY amount DESC, input_order ASC)
    List<Integer> rankByAmountDesc(List<Txn> txns) {
        throw new UnsupportedOperationException("TODO");
    }

    // SUM(amount) OVER (PARTITION BY account ORDER BY date ASC, input_order ASC ROWS ...)
    List<Long> runningBalance(List<Txn> txns) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
        tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static Txn t(String acc, String date, long amount) { return new Txn(acc, date, amount); }

    public static void main(String[] args) {
        BankReport br = new BankReport();
        check("rank by amount desc per account, aligned to input", () -> {
            // A: 200 -> 1, 100 -> 2 ; B: 150 -> 1
            List<Txn> in = List.of(t("A", "2024-01-02", 100), t("B", "2024-01-01", 150), t("A", "2024-01-01", 200));
            eq(List.of(2, 1, 1), br.rankByAmountDesc(in));
        });
        check("rank tie keeps input order (ROW_NUMBER semantics)", () -> {
            // A: all 100 -> ranks 1,2,3 in input order
            List<Txn> in = List.of(t("A", "2024-01-01", 100), t("A", "2024-01-02", 100), t("A", "2024-01-03", 100));
            eq(List.of(1, 2, 3), br.rankByAmountDesc(in));
        });
        check("running balance per account ordered by date", () -> {
            // A: 100 (01-02) -> 100, 50 (01-03) -> 150 ; B: 200 -> 200
            List<Txn> in = List.of(t("A", "2024-01-03", 50), t("B", "2024-01-01", 200), t("A", "2024-01-02", 100));
            eq(List.of(150L, 200L, 100L), br.runningBalance(in));
        });
        check("running balance resets per account and handles tie dates by input order", () -> {
            // A same day: first in input 100 -> 100, second 30 -> 130 ; B: 70 -> 70
            List<Txn> in = List.of(t("A", "2024-01-01", 100), t("B", "2024-01-01", 70), t("A", "2024-01-01", 30));
            eq(List.of(100L, 70L, 130L), br.runningBalance(in));
        });
        check("interleaved accounts with negative amounts and no mutation", () -> {
            List<Txn> base = new ArrayList<>(List.of(
                t("A", "2024-01-01", 500),
                t("B", "2024-01-01", 300),
                t("A", "2024-01-02", -100),
                t("B", "2024-01-02", 50),
                t("A", "2024-01-03", 200)
            ));
            List<Txn> before = new ArrayList<>(base);
            // ranks by amount desc per account: A amounts 500,-100,200 -> ranks 1,3,2 ; B 300,50 -> 1,2
            eq(List.of(1, 1, 3, 2, 2), br.rankByAmountDesc(base));
            // running balance: A 500,400,600 ; B 300,350
            eq(List.of(500L, 300L, 400L, 350L, 600L), br.runningBalance(base));
            for (int i = 0; i < base.size(); i++) {
                if (base.get(i) != before.get(i)) throw new AssertionError("input mutated at " + i);
            }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
        reference: `class Txn {
    final String account;
    final String date;   // yyyy-MM-dd
    final long amount;
    Txn(String account, String date, long amount) {
        this.account = account;
        this.date = date;
        this.amount = amount;
    }
}

class BankReport {

    // Sap xep chi so de khong sua danh sach dau vao, ket qua ghi ve dung vi tri goc.
    private static List<Integer> indices(List<Txn> txns) {
        List<Integer> idx = new ArrayList<>();
        for (int i = 0; i < txns.size(); i++) idx.add(i);
        return idx;
    }

    List<Integer> rankByAmountDesc(List<Txn> txns) {
        Integer[] out = new Integer[txns.size()];
        List<Integer> idx = indices(txns);
        // partition theo account, amount giam dan, hoa thi giu thu tu dau vao (ROW_NUMBER on dinh)
        idx.sort(Comparator.comparing((Integer i) -> txns.get(i).account)
                           .thenComparing((Integer i) -> txns.get(i).amount, Comparator.reverseOrder())
                           .thenComparingInt(i -> i));
        String cur = null;
        int n = 0;
        for (int i : idx) {
            Txn t = txns.get(i);
            if (!t.account.equals(cur)) { cur = t.account; n = 0; } // sang partition moi
            out[i] = ++n;
        }
        return Arrays.asList(out);
    }

    List<Long> runningBalance(List<Txn> txns) {
        Long[] out = new Long[txns.size()];
        List<Integer> idx = indices(txns);
        // partition theo account, date tang dan, hoa thi giu thu tu dau vao (ROWS)
        idx.sort(Comparator.comparing((Integer i) -> txns.get(i).account)
                           .thenComparing(i -> txns.get(i).date)
                           .thenComparingInt(i -> i));
        String cur = null;
        long sum = 0;
        for (int i : idx) {
            Txn t = txns.get(i);
            if (!t.account.equals(cur)) { cur = t.account; sum = 0; } // reset khi sang tai khoan khac
            sum += t.amount;
            out[i] = sum;
        }
        return Arrays.asList(out);
    }
}`,
        hints: [
          'Đừng sắp xếp trực tiếp {{txns}}. Tạo danh sách chỉ số {{0..n-1}} rồi sắp xếp chỉ số theo khóa cần thiết; ghi kết quả vào {{out[i]}} với {{i}} là chỉ số gốc để thẳng hàng với đầu vào.',
          'Xếp hạng: sort theo {{(account, amount giảm dần, chỉ số gốc tăng dần)}}. Duyệt theo thứ tự đó, tăng bộ đếm và reset về 0 khi {{account}} đổi.',
          'Running balance: sort theo {{(account, date tăng dần, chỉ số gốc tăng dần)}}. Duyệt và cộng dồn vào {{sum}} (kiểu {{long}}), reset {{sum}} khi {{account}} đổi.',
        ],
        explain: `### Ý tưởng
Đây là cách DB thực thi window function: **sắp theo (PARTITION BY, ORDER BY)** rồi **duyệt một lần** giữ trạng thái nhỏ (bộ đếm hoặc tổng) và reset khi sang partition mới. Sắp xếp danh sách **chỉ số** thay vì sắp xếp dữ liệu gốc giúp không làm thay đổi đầu vào và vẫn ghi kết quả về đúng dòng ban đầu — giống SQL trả thêm cột cho từng dòng.

### Lỗi hay gặp
- **Quên reset khi đổi partition**: rank hoặc tổng của tài khoản sau bị cộng dồn từ tài khoản trước. Test có tài khoản xen kẽ bắt lỗi này.
- **Sửa danh sách đầu vào**: gọi {{txns.sort(...)}} phá dữ liệu người gọi và có thể ném lỗi nếu đầu vào bất biến ({{List.of}}).
- **Trả kết quả theo thứ tự đã sắp** thay vì thẳng hàng với đầu vào: giá trị đúng nhưng gắn nhầm dòng.
- **Không ổn định khi tie**: nếu không dùng chỉ số gốc làm tiêu chí phụ, hai giao dịch cùng amount/cùng ngày có thể đổi chỗ, khiến rank/running balance khác giữa các lần chạy.

### Liên hệ SQL
{{rankByAmountDesc}} tương ứng {{ROW_NUMBER() OVER (PARTITION BY account ORDER BY amount DESC, tx_id)}}; {{runningBalance}} tương ứng {{SUM(amount) OVER (PARTITION BY account ORDER BY date, tx_id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)}}. Để phát hiện bất thường bằng {{LAG}} trong Java, khi duyệt theo thứ tự cửa sổ ta chỉ cần giữ giá trị {{amount}} của dòng trước trong cùng partition (reset khi đổi partition) và so sánh với dòng hiện tại.`,
      },
    ],
    check: [
      {
        q: 'Khác biệt chính giữa window function và {{GROUP BY}} là gì?',
        options: [
          'Window function luôn nhanh hơn {{GROUP BY}}',
          'Window function giữ nguyên từng dòng và thêm cột tính trên partition, còn {{GROUP BY}} gộp nhiều dòng thành một dòng mỗi nhóm',
          '{{GROUP BY}} không dùng được với {{SUM}}',
          'Window function bắt buộc phải có {{PARTITION BY}}',
        ],
        answer: 1,
        explain: '**Phương án 2 đúng**: {{GROUP BY}} giảm số dòng (một dòng đại diện mỗi nhóm) nên mất chi tiết từng giao dịch; window function giữ từng dòng và gắn thêm giá trị như rank hay running balance. **1** sai: hiệu năng phụ thuộc truy vấn và index. **3** sai: {{SUM}} dùng rất phổ biến với {{GROUP BY}}. **4** sai: bỏ {{PARTITION BY}} thì cả bảng là một partition, vẫn hợp lệ.',
      },
      {
        q: 'Tính số dư lũy kế (running balance) theo thời gian trong mỗi tài khoản, cách viết nào đúng ý nghĩa "cộng dồn từng dòng" trong PostgreSQL?',
        options: [
          '{{SUM(amount) OVER (PARTITION BY account_id)}}',
          '{{SUM(amount) OVER (PARTITION BY account_id ORDER BY tx_date, tx_id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)}}',
          '{{SUM(amount) OVER (ORDER BY tx_date RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)}} mà không có {{PARTITION BY}}',
          '{{SUM(amount) GROUP BY account_id ORDER BY tx_date}}',
        ],
        answer: 1,
        explain: '**Phương án 2 đúng**: {{PARTITION BY account_id}} tách từng tài khoản, {{ORDER BY tx_date, tx_id}} cho thứ tự thời gian xác định, và frame {{ROWS ...}} cộng dồn từng dòng một (an toàn khi trùng thời điểm). **1** sai: không có {{ORDER BY}} nên frame là toàn bộ partition, mỗi dòng nhận tổng của cả tài khoản chứ không phải lũy kế. **3** sai: thiếu {{PARTITION BY}} nên gộp lẫn các tài khoản, và {{RANGE}} có thể gộp các dòng cùng thời điểm. **4** sai cú pháp: {{SUM(...) OVER(...)}} là window function, không trộn với {{GROUP BY}} theo cách này.',
      },
      {
        q: '{{LAG(amount, 1, 0) OVER (PARTITION BY account_id ORDER BY tx_date, tx_id)}} trả về gì cho dòng đầu tiên của mỗi tài khoản?',
        options: [
          'Giá trị {{amount}} của chính dòng đó',
          'Giá trị {{0}} (tham số default), vì không có dòng trước trong partition',
          '{{NULL}} trong mọi trường hợp',
          'Ném lỗi vì offset vượt quá partition',
        ],
        answer: 1,
        explain: '**Phương án 2 đúng**: {{LAG}} lấy dòng đứng trước {{offset}} vị trí trong cùng partition; dòng đầu partition không có dòng trước nên trả về {{default}} là {{0}} như đã chỉ định. **3** sai ở đây vì ta truyền default là 0 (nếu không truyền default thì mới là {{NULL}}). **1** sai: {{LAG}} không trả dòng hiện tại. **4** sai: thiếu dòng trước là trường hợp bình thường, không phải lỗi.',
      },
],
    related: ['sql-001', 'sql-004', 'db-001', 'sql-015'],
    tags: ['window function', 'partition by', 'row_number', 'rank', 'running balance', 'lag', 'group by'],
  },
{
  id: 'lesson-sql-015',
  track: 'sql',
  order: 15,
  title: 'Locking & MVCC thực hành: đọc nhất quán, lost update, SELECT FOR UPDATE, optimistic locking',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích MVCC (Multi-Version Concurrency Control) và vì sao đọc không chặn ghi, ghi không chặn đọc',
    'Phân biệt lost update, dirty read, non-repeatable read, phantom read và biết isolation level nào chặn cái gì',
    'Mô tả SELECT ... FOR UPDATE (pessimistic locking) và cột version (optimistic locking), khi nào dùng cái nào',
    'Viết UPDATE có điều kiện WHERE version = ? và hiểu tại sao nó nguyên tử',
  ],
  body: `### MVCC: tại sao đọc không bao giờ bị chặn
**MVCC** (Multi-Version Concurrency Control, điều khiển đồng thời đa phiên bản) là cơ chế PostgreSQL (và Oracle, MySQL InnoDB, SQL Server) giữ **nhiều phiên bản** của cùng một dòng. Khi bạn {{UPDATE}}, DB **không ghi đè tại chỗ** ngay lập tức; nó tạo một **phiên bản mới** của dòng, đánh dấu phiên bản cũ là "đã bị xoá bởi transaction X". Các transaction khác vẫn thấy phiên bản cũ nếu snapshot của chúng bắt đầu trước transaction X commit.

- **Reader** ({{SELECT}}): nhìn snapshot dữ liệu tại thời điểm bắt đầu câu lệnh ({{READ COMMITTED}}) hoặc bắt đầu transaction ({{REPEATABLE READ}} / {{SERIALIZABLE}}). Reader **không bao giờ chờ writer**.
- **Writer** ({{INSERT}}/{{UPDATE}}/{{DELETE}}): tạo phiên bản mới. Writer chỉ chờ writer khác khi **cùng sửa/xoá một dòng** (row lock).

Analog đời thường: giống Wikipedia — bạn đọc bản lúc 10:00 vẫn xem trọn vẹn nội dung đó, dù người khác sửa lúc 10:01. Bạn chỉ thấy bản mới khi tải lại (snapshot mới).

> Lưu ý: MVCC **không có nghĩa là không khóa**. Hai transaction cùng {{UPDATE}} một dòng vẫn xung đột: transaction thứ hai phải chờ transaction đầu tiên commit/rollback (row lock). MVCC chỉ loại bỏ xung đột **đọc-vs-ghi**; xung đột **ghi-vs-ghi** vẫn cần khóa.

### Lost update: đọc – tính – ghi mà không khoá
Scenario kinh điển: trừ số dư ví.

~~~sql
-- Transaction A                                    -- Transaction B
BEGIN;                                              BEGIN;
SELECT balance FROM wallet WHERE id = 1;  -- 100    SELECT balance FROM wallet WHERE id = 1;  -- 100
-- tính: 100 - 20 = 80                               -- tính: 100 - 30 = 70
UPDATE wallet SET balance = 80 WHERE id = 1;        UPDATE wallet SET balance = 70 WHERE id = 1;
COMMIT;                                             COMMIT;
~~~

Kết quả: balance = 70 (transaction B ghi đè A). **Hai lần trừ 20+30=50 nhưng số dư chỉ giảm 30** — đây là **lost update** (mất cập nhật). Nguyên nhân: cả hai đọc giá trị cũ, tính toán độc lập, rồi ghi đè lẫn nhau. {{READ COMMITTED}} (mặc định PostgreSQL) **không ngăn** lost update vì mỗi câu SELECT thấy snapshot mới nhất tại thời điểm chạy.

### Các mức isolation level trên PostgreSQL
PostgreSQL hỗ trợ ba mức thực tế ({{READ UNCOMMITTED}} bị maps thành {{READ COMMITTED}}):

| Mức | Snapshot lúc nào | Dirty read | Non-repeatable read | Phantom read | Serialization anomaly | Lost update |
|---|---|---|---|---|---|---|
| {{READ COMMITTED}} | Mỗi câu lệnh | Không (MVCC) | **Có** | **Có** | **Có** | **Có** |
| {{REPEATABLE READ}} | Đầu transaction | Không | Không | **Có** (PG dùng snapshot nên ít hơn) | **Có** | **Có** |
| {{SERIALIZABLE}} | Đầu transaction + predicate lock | Không | Không | Không | **Không (SSI)** | **Không** |

- **Dirty read**: đọc dữ liệu chưa commit của transaction khác — PostgreSQL **không bao giờ cho phép** nhờ MVCC.
- **Non-repeatable read**: đọc lại cùng một dòng trong một transaction thấy giá trị khác (transaction khác đã commit UPDATE). {{REPEATABLE READ}} ngăn bằng snapshot cố định.
- **Phantom read**: chạy lại cùng câu {{SELECT ... WHERE ...}} thấy **thêm/bớt dòng** (transaction khác {{INSERT}}/{{DELETE}}). {{REPEATABLE READ}} trên PG dùng snapshot nên cũng ngăn được phần lớn, nhưng chuẩn SQL vẫn coi là có thể xảy ra.
- **Serialization anomaly** (write skew): hai transaction cùng đọc tập dữ liệu, mỗi bên quyết định hành động dựa trên dữ liệu đó, rồi ghi — kết quả vi phạm ràng buộc mà mỗi transaction đơn lẻ đều đúng. Ví dụ: hai bác sĩ cùng de-ca trực, mỗi người kiểm tra "còn ít nhất một bác sĩ khác trực" (đúng), rồi cả hai cùng nghỉ → không ai trực. {{SERIALIZABLE}} (SSI) phát hiện và abort một bên (lỗi {{40001}}).

> Pitfall thực tế: nhiều dev tin {{REPEATABLE READ}} ngăn lost update — **sai**. Cả hai mức đều **không ngăn lost update** do ứng dụng đọc giá trị tuyệt đối rồi ghi đè. Cách ngăn: **pessimistic lock** ({{SELECT ... FOR UPDATE}}) hoặc **optimistic lock** (cột version).

### Pessimistic locking: SELECT ... FOR UPDATE
Khóa dòng **ngay khi đọc**, giữ đến khi transaction kết thúc. Transaction khác muốn {{UPDATE}}/{{DELETE}} hoặc cũng {{SELECT ... FOR UPDATE}} dòng đó phải **chờ**.

~~~sql
BEGIN;
SELECT balance FROM wallet WHERE id = 1 FOR UPDATE;  -- khóa dòng id=1
-- bây giờ không transaction nào sửa dòng này được cho tới khi COMMIT/ROLLBACK
UPDATE wallet SET balance = balance - 20 WHERE id = 1;
COMMIT;
~~~

Biến thể hữu ích:
- {{FOR UPDATE NOWAIT}}: fail ngay (lỗi {{55P03}}) nếu lock không lấy được — dùng cho thao tác "thử khóa, không được thì bỏ".
- {{FOR UPDATE SKIP LOCKED}}: bỏ qua dòng đang bị lock — dùng cho **queue worker** (lấy việc chưa ai làm).
- {{FOR SHARE}}: khóa chia sẻ (shared lock), cho phép nhiều người đọc {{FOR SHARE}} cùng lúc, nhưng chặn {{UPDATE}}/{{DELETE}}/{{FOR UPDATE}}.

Khi nào dùng pessimistic lock:
- Xung đột **thường xuyên** (hot row: số dư tài khoản, tồn kho flash sale).
- Logic kiểm tra phức tạp, không thể gộp thành một câu {{UPDATE}} nguyên tử.
- Transaction **ngắn** (vài ms) — giữ lock lâu làm cạn connection pool.

### Optimistic locking: cột version
Thêm cột {{version}} (int, mặc định 1). Mỗi lần {{UPDATE}} kiểm tra version cũ và tăng version:

~~~sql
UPDATE wallet
SET balance = balance - 20, version = version + 1
WHERE id = 1 AND version = 5;   -- chỉ thành công nếu version vẫn là 5
~~~

Nếu {{UPDATE}} trả **0 rows affected** → version đã đổi (transaction khác đã sửa) → **conflict** → ứng dụng **retry**: đọc lại balance + version mới, tính toán lại, UPDATE lại.

Khi nào dùng optimistic lock:
- Xung đột **hiếm** (profile, cấu hình, metadata).
- Transaction **dài** (có gọi HTTP, chờ user nhập, v.v.) — pessimistic lock giữ connection lâu dễ cạn pool.
- Muốn tránh deadlock (optimistic lock không giữ lock DB nên không deadlock ở tầng DB).

So sánh nhanh:

| | Pessimistic (FOR UPDATE) | Optimistic (version) |
|---|---|---|
| Cơ chế | Khóa dòng khi đọc | Kiểm tra version khi ghi |
| Xung đột nhiều | Tốt (hàng đợi có trật tự) | Kém (nhiều retry, tải DB tăng) |
| Xung đột hiếm | Quá bảo thủ, giữ lock vô ích | Tốt (không lock, throughput cao) |
| Transaction dài | Nguy hiểm (cạn pool, deadlock) | An toàn (không giữ lock) |
| Deadlock DB | Có thể (thứ tự lock sai) | Không (không giữ lock ghi) |
| Code phức tạp | Đơn giản (chỉ thêm FOR UPDATE) | Cần vòng retry + idempotency |

Sơ đồ dưới đây gợi ý cách chọn cơ chế chống lost update (đọc từ trên xuống):

~~~flow
title: Chọn cách chống lost update
dir: TB
start((Cần cập nhật an toàn)) -> atomic{Gộp thành 1 UPDATE được?}
atomic -> useAtomic[UPDATE nguyên tử: balance = balance - 20]: có
atomic -> conflict{Xung đột nhiều?}: không
conflict -> pess[Pessimistic: SELECT FOR UPDATE]: có
conflict -> opt[Optimistic: cột version + retry]: hiếm
pess -> order[Chuẩn hoá thứ tự lock theo id]
opt -> idem[Gắn idempotency key cho retry]
~~~

> Senior tip: **UPDATE nguyên tử** ({{UPDATE ... SET balance = balance - 20 WHERE id = 1 AND balance >= 20}}) thường tốt hơn cả hai cho bài toán trừ số dư đơn giản: không lock đọc, không version, không retry — DB đảm bảo nguyên tử ở cấp độ hàng. Dùng pessimistic/optimistic khi logic **không gộp được** thành một UPDATE (ví dụ: đọc nhiều bảng, gọi service ngoài, quy tắc nghiệp vụ phức tạp).

### UPDATE có điều kiện WHERE version = ? là nguyên tử vì sao
Trong SQL, câu {{UPDATE}} đơn lẻ **luôn nguyên tử** (all-or-nothing) đối với các dòng nó ảnh hưởng. Điều kiện {{WHERE version = 5}} được đánh giá **trong engine lưu trữ** cùng lúc với việc ghi dữ liệu mới. Không có "khoảng trống" giữa lúc kiểm tra version và lúc ghi: hoặc dòng khớp version 5 và được cập nhật (version thành 6), hoặc không khớp và không dòng nào bị sửa. Điều này khác hẳn với mẫu "SELECT version, IF version=5 THEN UPDATE" trong ứng dụng — mẫu đó có race condition.

### Cột version trong JPA/Hibernate
{{@Version}} trên field {{int version}} hoặc {{long version}} (hoặc {{Instant}}/{{Timestamp}}). Hibernate tự thêm {{AND version = ?}} vào {{UPDATE}}/{{DELETE}}. Ném {{OptimisticLockException}} (hoặc {{StaleObjectStateException}}) khi conflict. Cần {{@OptimisticLocking(type = OptimisticLockType.VERSION)}} (mặc định).

~~~java
@Entity
class Wallet {
    @Id Long id;
    Long balance;
    @Version int version;   // Hibernate tự quản lý
}
~~~

### Deadlock và trật tự khóa
Deadlock xảy ra khi hai transaction khóa tài nguyên theo thứ tự ngược nhau:
- T1: lock A, rồi lock B
- T2: lock B, rồi lock A

PostgreSQL có **deadlock detector** (chạy theo {{deadlock_timeout}}, mặc định 1s). Khi phát hiện chu trình chờ, nó abort một transaction (victim) với lỗi {{40P01: deadlock detected}}. Transaction victim **phải rollback toàn bộ**.

Cách phòng tránh:
- **Chuẩn hoá thứ tự lock toàn hệ thống**: luôn lock theo {{id}} tăng dần (hoặc một khóa toàn cục nhất quán).
- Giữ transaction **ngắn nhất có thể**.
- Với pessimistic lock nhiều dòng: {{SELECT ... FOR UPDATE ORDER BY id}} (PG không đảm bảo thứ tự lock với {{IN}}, nên khóa từng dòng theo thứ tự trong code).
- Retry transaction bị abort do deadlock ({{40P01}}) hoặc serialization failure ({{40001}}) — tối đa 3 lần, backoff ngẫu nhiên.

### Liên hệ phỏng vấn
Câu hay gặp: "Hai người cùng trừ tiền một ví, làm sao tránh lost update?", "Phân biệt pessimistic và optimistic locking", "Deadlock DB là gì, xử lý thế nào?". Trả lời senior: (1) chỉ ra lost update do đọc-ghi không nguyên tử, (2) so sánh pessimistic (FOR UPDATE, giữ lock, tốt cho hot row) vs optimistic (version, không lock, tốt cho cold row, cần retry), (3) nêu UPDATE nguyên tử {{WHERE balance >= 20}} là cách đơn giản nhất cho trừ tiền, (4) giải thích deadlock do thứ tự lock ngược, fix bằng chuẩn hoá thứ tự id, (5) nhắc idempotency key cho retry an toàn.`,
  exercises: [
    {
      title: 'Mô phỏng lost update và so sánh cách khắc phục',
      prompt: `Mô phỏng tình huống lost update và ba cách khắc phục bằng Java thuần (không DB). {{Wallet}} có {{balance}} (int) và {{version}} (int). Hai thread cùng trừ tiền từ một ví: thread A trừ 20, thread B trừ 30. Balance ban đầu 100. Kết quả đúng: 50 (giảm 50). Lost update: kết quả 70 hoặc 80.

Viết class {{WalletSim}} với 4 phương thức (mỗi phương thức chạy một kịch bản, trả về balance cuối):
- {{lostUpdate()}}: đọc balance, ngủ 1ms, ghi balance mới (không đồng bộ) — **mong đợi lỗi** (balance != 50).
- {{pessimisticLock()}}: dùng {{synchronized}} trên {{WalletSim}} instance (giả lập SELECT FOR UPDATE) — đọc, ngủ 1ms, ghi — **mong đợi đúng** 50.
- {{atomicUpdate()}}: dùng {{AtomicInteger}} cho balance, {{addAndGet(-amount)}} — **mong đợi đúng** 50.
- {{optimisticLock()}}: dùng {{AtomicReference<WalletState>}} (immutable state: balance + version). CAS: đọc state cũ, tạo state mới (balance - amount, version + 1), {{compareAndSet(old, new)}}; thất bại thì retry vòng lặp — **mong đợi đúng** 50.

{{WalletState}} là record:
~~~java
record WalletState(int balance, int version) {}
~~~

Mỗi kịch bản chạy 2 thread song song (thread A trừ 20, thread B trừ 30), join chờ xong, trả balance cuối.`,
      starter: `import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;

record WalletState(int balance, int version) {}

class WalletSim {
    private int balance = 100;
    private int version = 1;
    private final AtomicInteger atomicBalance = new AtomicInteger(100);
    private final AtomicReference<WalletState> optimisticState = new AtomicReference<>(new WalletState(100, 1));

    // Kịch bản 1: lost update (không đồng bộ)
    int lostUpdate() {
        balance = 100; version = 1;
        // TODO: chạy 2 thread, mỗi thread đọc balance -> Thread.sleep(1) -> ghi balance - amount
        throw new UnsupportedOperationException("TODO");
    }

    // Kịch bản 2: pessimistic lock (synchronized)
    int pessimisticLock() {
        balance = 100; version = 1;
        // TODO: synchronized(this) { đọc balance -> sleep(1) -> ghi balance - amount }
        throw new UnsupportedOperationException("TODO");
    }

    // Kịch bản 3: atomic update (AtomicInteger)
    int atomicUpdate() {
        atomicBalance.set(100);
        // TODO: atomicBalance.addAndGet(-amount) cho 2 thread
        throw new UnsupportedOperationException("TODO");
    }

    // Kịch bản 4: optimistic lock (AtomicReference + CAS + retry)
    int optimisticLock() {
        optimisticState.set(new WalletState(100, 1));
        // TODO: vòng lặp CAS: đọc state -> tính mới -> compareAndSet, thất bại thì retry
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(int expected, int actual, String msg) {
        if (expected != actual) throw new AssertionError(msg + " expected " + expected + " got " + actual);
    }

    public static void main(String[] args) throws Exception {
        WalletSim sim = new WalletSim();

        check("pessimisticLock always produces 50", () -> {
            eq(50, sim.pessimisticLock(), "pessimisticLock");
        });

        check("atomicUpdate always produces 50", () -> {
            eq(50, sim.atomicUpdate(), "atomicUpdate");
        });

        check("optimisticLock always produces 50 with CAS retry", () -> {
            eq(50, sim.optimisticLock(), "optimisticLock");
        });

        // Chạy nhiều lần để tăng độ tin cậy cho lostUpdate (race condition không 100% tái hiện)
        final int[] wrong = {0};
        for (int i = 0; i < 50; i++) {
            if (sim.lostUpdate() != 50) wrong[0]++;
        }
        check("lostUpdate fails in at least some runs over 50 trials", () -> {
            if (wrong[0] == 0) throw new AssertionError("lostUpdate never failed in 50 runs; race may not manifest on this JVM");
        });

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;

record WalletState(int balance, int version) {}

class WalletSim {
    private int balance = 100;
    private int version = 1;
    private final AtomicInteger atomicBalance = new AtomicInteger(100);
    private final AtomicReference<WalletState> optimisticState = new AtomicReference<>(new WalletState(100, 1));

    int lostUpdate() {
        balance = 100; version = 1;
        Thread t1 = new Thread(() -> {
            int b = balance;
            try { Thread.sleep(1); } catch (InterruptedException ignored) {}
            balance = b - 20;
        });
        Thread t2 = new Thread(() -> {
            int b = balance;
            try { Thread.sleep(1); } catch (InterruptedException ignored) {}
            balance = b - 30;
        });
        t1.start(); t2.start();
        try { t1.join(); t2.join(); } catch (InterruptedException ignored) {}
        return balance;
    }

    int pessimisticLock() {
        balance = 100; version = 1;
        Thread t1 = new Thread(() -> {
            synchronized (this) {
                int b = balance;
                try { Thread.sleep(1); } catch (InterruptedException ignored) {}
                balance = b - 20;
            }
        });
        Thread t2 = new Thread(() -> {
            synchronized (this) {
                int b = balance;
                try { Thread.sleep(1); } catch (InterruptedException ignored) {}
                balance = b - 30;
            }
        });
        t1.start(); t2.start();
        try { t1.join(); t2.join(); } catch (InterruptedException ignored) {}
        return balance;
    }

    int atomicUpdate() {
        atomicBalance.set(100);
        Thread t1 = new Thread(() -> atomicBalance.addAndGet(-20));
        Thread t2 = new Thread(() -> atomicBalance.addAndGet(-30));
        t1.start(); t2.start();
        try { t1.join(); t2.join(); } catch (InterruptedException ignored) {}
        return atomicBalance.get();
    }

    int optimisticLock() {
        optimisticState.set(new WalletState(100, 1));
        class Deduct {
            long amount;
            Deduct(long amount) { this.amount = amount; }
            void run() {
                while (true) {
                    WalletState cur = optimisticState.get();
                    WalletState next = new WalletState((int)(cur.balance() - amount), cur.version() + 1);
                    if (optimisticState.compareAndSet(cur, next)) return;
                }
            }
        }
        Deduct d1 = new Deduct(20);
        Deduct d2 = new Deduct(30);
        Thread t1 = new Thread(d1::run);
        Thread t2 = new Thread(d2::run);
        t1.start(); t2.start();
        try { t1.join(); t2.join(); } catch (InterruptedException ignored) {}
        return optimisticState.get().balance();
    }
}`,
      hints: [
        'lostUpdate: hai thread cùng đọc {{balance}} cục bộ, sleep, rồi ghi đè — thread chạy sau ghi đè thread chạy trước.',
        'pessimisticLock: {{synchronized(this)}} tạo critical section; thread thứ hai chờ thread đầu release monitor — tương tự SELECT FOR UPDATE giữ row lock.',
        'atomicUpdate: {{AtomicInteger.addAndGet}} là atomic hardware (CAS) — tương đương UPDATE balance = balance - 20 nguyên tử.',
        'optimisticLock: {{AtomicReference.compareAndSet}} chỉ thành công nếu state hiện tại vẫn bằng state đã đọc (version khớp). Thất bại thì đọc lại state mới và retry — đây chính là optimistic locking với version column.',
      ],
      explain: `### Mapping sang DB
- **lostUpdate** = ứng dụng đọc balance, tính toán, UPDATE balance = giá_tuyệt_đối (không WHERE version). Hai transaction chạy song song → lost update.
- **pessimisticLock** = {{SELECT ... FOR UPDATE}} (row lock). Thread chờ lock = transaction chờ row lock. Giữ lock trong critical section = giữ row lock đến COMMIT.
- **atomicUpdate** = {{UPDATE wallet SET balance = balance - 20 WHERE id = 1}}. Nguyên tử tại engine lưu trữ, không cần lock đọc, không cần version.
- **optimisticLock** = {{UPDATE ... SET balance = balance - 20, version = version + 1 WHERE id = 1 AND version = 5}}. CAS = kiểm tra version khi ghi. Thất bại = 0 rows affected → retry.

### Lỗi hay gặp
- **Quên retry trong optimisticLock**: CAS thất bại một lần thì dừng → balance sai. Phải dùng {{while (true)}} retry cho tới khi thành công.
- **Dùng {{synchronized}} trên method thay vì block**: làm lock cả instance, cặn kẽ hơn cần thiết. Block:
~~~java
synchronized(this) {
    ...
}
~~~
đủ.
- **Không reset trạng thái giữa các kịch bản**: test chạy tuần tự, nếu không set lại balance/version/state thì kết quả dính nhau.
- **Thread.sleep trong synchronized**: giữ lock khi sleep (đúng hành vi FOR UPDATE giữ lock khi xử lý nghiệp vụ), nhưng production nên tránh sleep trong transaction.

### Senior tip
Đừng mặc định dùng pessimistic lock cho mọi thứ. Hãy phân loại: (1) **Logic có gộp thành một UPDATE nguyên tử được không?** → dùng atomic update. (2) **Xung đột nhiều, logic phức tạp?** → pessimistic lock (FOR UPDATE), nhớ chuẩn hoá thứ tự lock. (3) **Xung đột hiếm, transaction dài?** → optimistic lock (version), bắt buộc có retry loop. (4) **Queue/task worker?** → FOR UPDATE SKIP LOCKED. Trong phỏng vấn, nêu được 4 trường hợp này là điểm mạnh.`,
    },
  ],
  check: [
    {
      q: 'Lost update xảy ra trong tình huống nào?',
      options: [
        'Hai transaction cùng UPDATE cùng một dòng, mỗi bên đọc giá trị cũ, tính toán độc lập, rồi ghi đè lẫn nhau',
        'Transaction đọc dữ liệu chưa commit của transaction khác',
        'Transaction đọc lại cùng dòng thấy giá trị khác vì transaction khác đã commit',
        'Transaction chạy lại SELECT thấy thêm/bớt dòng do INSERT/DELETE của transaction khác',
      ],
      answer: 0,
      explain: `**Phương án 1 đúng**: lost update = đọc giá trị tuyệt đối, tính toán, ghi đè — transaction sau ghi đè transaction trước mà không biết dữ liệu đã đổi. **2** là dirty read (PG không bao giờ cho phép nhờ MVCC). **3** là non-repeatable read. **4** là phantom read.`,
    },
    {
      q: 'READ COMMITTED và REPEATABLE READ trên PostgreSQL: mức nào CHẶN lost update?',
      options: [
        'READ COMMITTED',
        'REPEATABLE READ',
        'Cả hai đều chặn',
        'Cả hai đều KHÔNG chặn',
      ],
      answer: 3,
      explain: `**Phương án 4 đúng**: Cả READ COMMITTED lẫn REPEATABLE READ **đều không chặn lost update** vì lost update do ứng dụng đọc giá trị tuyệt đối rồi ghi đè, không phải do snapshot. Cần pessimistic lock (FOR UPDATE), optimistic lock (version), hoặc UPDATE nguyên tử (balance = balance - 20).`,
    },
    {
      q: 'Khi nào nên dùng SELECT ... FOR UPDATE NOWAIT thay vì FOR UPDATE thường?',
      options: [
        'Khi muốn chờ lâu nhất có thể để lấy lock',
        'Khi muốn fail ngay nếu lock không lấy được, thay vì chờ',
        'Khi muốn bỏ qua dòng đang bị lock và lấy dòng khác',
        'Khi muốn khóa chia sẻ để nhiều người đọc cùng lúc',
      ],
      answer: 1,
      explain: `**Phương án 2 đúng**: NOWAIT trả lỗi 55P03 ngay lập tức nếu lock bị giữ — phù hợp cho thao tác "thử khóa, không được thì bỏ/hủy". **3** là SKIP LOCKED (dùng cho queue). **4** là FOR SHARE.`,
    },
    {
      q: 'Optimistic locking với cột version: câu UPDATE nào đúng ngữ nghĩa?',
      options: [
        'UPDATE t SET val = ?, version = version + 1 WHERE id = ?',
        'UPDATE t SET val = ?, version = version + 1 WHERE id = ? AND version = ?',
        'UPDATE t SET val = ?, version = version + 1 WHERE id = ? AND version = version + 1',
        'UPDATE t SET val = ?, version = version + 1 WHERE id = ? AND version > ?',
      ],
      answer: 1,
      explain: `**Phương án 2 đúng**: WHERE version = ? (giá trị version đã đọc) đảm bảo chỉ cập nhật nếu không ai sửa trong lúc đó. 0 rows affected = conflict. **1** thiếu kiểm tra version → lost update. **3** logic sai (version = version + 1 luôn false). **4** version > ? cho phép ghi đè version mới hơn — vi phạm nguyên tắc "chỉ ghi nếu chính xác version cũ".`,
    },
  ],
  related: ['sql-034', 'sql-035', 'sql-049', 'db-001', 'sql-057'],
  tags: ['MVCC', 'lost update', 'pessimistic locking', 'optimistic locking', 'SELECT FOR UPDATE', 'version column', 'deadlock', 'isolation level'],
},
{
  id: 'lesson-sql-016',
  track: 'sql',
  order: 16,
  title: 'Bài tập: Mô phỏng optimistic locking đa luồng với version check và CountDownLatch',
  level: 'senior',
  minutes: 30,
  goals: [
    'Viết mô phỏng optimistic locking thực tế: nhiều thread cùng cập nhật một bản ghi, kiểm tra version bằng CAS',
    'Dùng CountDownLatch để các thread bắt đầu cùng lúc (tăng xác suất race condition) và chờ tất cả hoàn thành',
    'Hiểu tại sao test đa luồng cần deterministic setup: fixed thread count, latch, retry loop, assertion cuối',
  ],
  body: `### Tại sao cần bài tập này
Optimistic locking trong DB: {{UPDATE ... WHERE id = ? AND version = ?}}. Trong Java thuần, tương ứng là **Compare-And-Swap (CAS)** trên {{AtomicReference}} hoặc {{AtomicInteger}}: chỉ ghi nếu giá trị hiện tại khớp giá trị đã đọc. Bài tập này cho bạn:
- Cài đặt vòng **retry CAS** chuẩn (đọc state -> tính mới -> compareAndSet, thất bại thì retry).
- Dùng **CountDownLatch** để ép nhiều thread vào điểm tranh chấp cùng lúc (reproducible race).
- Quan sát: thread nào CAS thành công trước "thắng", thread sau nhận state mới và retry — **không ai bị chờ lock**, throughput cao khi xung đột hiếm.

### CountDownLatch: đồng bộ khởi động
{{CountDownLatch}} cho phép một hoặc nhiều thread **chờ** cho đến khi một bộ đếm về 0.
- {{new CountDownLatch(N)}}: tạo latch đếm từ {{N}}.
- {{countDown()}}: giảm bộ đếm 1 (thường worker gọi khi sẵn sàng).
- {{await()}}: block cho đến khi bộ đếm về 0 (thường controller gọi để chờ tất cả worker sẵn sàng).

Pattern phổ biến: **start latch** (controller đếm số worker, worker {{countDown()}} rồi {{await()}} trên start latch để cùng lúc bùng nổ) + **done latch** (worker {{countDown()}} khi xong, controller {{await()}} để chờ hết).

~~~java
CountDownLatch startLatch = new CountDownLatch(threads);
CountDownLatch doneLatch  = new CountDownLatch(threads);

for (int i = 0; i < threads; i++) {
    new Thread(() -> {
        startLatch.countDown();     // báo đã sẵn sàng
        try { startLatch.await(); } // chờ lệnh đi
        catch (InterruptedException ignored) {}
        // ... làm việc (CAS retry loop) ...
        doneLatch.countDown();      // báo xong
    }).start();
}

doneLatch.await(); // main chờ tất cả worker xong
~~~

### Mô hình dữ liệu: WalletState (immutable)
~~~java
record WalletState(long balance, long version) {}
~~~
— immutable, an toàn cho concurrent access. State mới tạo ra từ state cũ: {{new WalletState(old.balance - amount, old.version + 1)}}.

### CAS retry loop chuẩn
~~~java
while (true) {
    WalletState cur = ref.get();                    // 1. Đọc state hiện tại (snapshot)
    WalletState next = new WalletState(cur.balance - amount, cur.version + 1); // 2. Tính state mới
    if (ref.compareAndSet(cur, next)) return;       // 3. CAS: thành công -> thoát; thất bại -> loop lại
    // 4. Thất bại: thread khác đã cập nhật, cur đã cũ. Loop lại đọc state mới nhất.
}
~~~

Đây chính là bản dịch Java của optimistic locking DB:
- {{ref.get()}} ~ {{SELECT balance, version FROM wallet WHERE id = ?}}
- Tính {{next}} ~ ứng dụng tính balance mới, version + 1
- {{compareAndSet}} ~ {{UPDATE ... SET balance = ?, version = ? WHERE id = ? AND version = ?}}
- Thất bại retry ~ ứng dụng bắt OptimisticLockException, đọc lại, retry\nSơ đồ dưới đây mô tả vòng lặp CAS (compare-and-swap) chuẩn của optimistic locking:\n~~~flow\ntitle: Optimistic locking: vòng lặp CAS\ndir: TB\nstart[Bắt đầu rút tiền] -> get[Đọc state (balance, version)]\nget -> enough{Balance đủ?}\nenough -> fail[Trả false: hết tiền, không retry]: không\nenough -> cas[compareAndSet(cur, next)]\ncas -> ok[Trả true, version tăng]: có\ncas -> retry[Thất bại: đọc lại state mới]: không\nretry -> cas\nok -> end[Kết thúc]\nfail -> end\n~~~\n

### Test deterministic: vì sao cần CountDownLatch
Nếu chỉ {{thread.start()}} rồi {{join()}}, các thread có thể chạy lần lượt (thread 1 xong rồi thread 2 mới bắt đầu) — **không phát hiện race**. {{CountDownLatch}} ép tất cả thread **"cắm đầu" ở rào chắn** rồi cùng một lúc phóng đi, tối đa hoá cơ hội CAS thất bại và retry — test **xác định (deterministic)** phát hiện bug nếu logic sai.

### Liên hệ phỏng vấn
Interviewer hỏi: "Mô phỏng optimistic locking bằng Java", "CountDownLatch dùng làm gì", "Tại sao test concurrent cần latch". Trả lời: (1) CAS loop trên AtomicReference<State>, (2) start latch ép các thread vào critical section cùng lúc để repro race, done latch chờ xong, (3) không có latch thì thread chạy lần lượt, test pass ngẫu nhiên che giấu bug. Nêu được "deterministic concurrency test" là điểm cộng lớn.`,
  exercises: [
    {
      title: 'Optimistic locking đa luồng: CAS retry + CountDownLatch',
      prompt: `Viết class {{OptimisticWallet}} mô phỏng ví dùng optimistic locking (version check) với nhiều thread cùng rút tiền.

Yêu cầu:
- State (record):
~~~java
record WalletState(long balance, long version) {}
~~~
(immutable).
- Field: {{AtomicReference<WalletState> state}}.
- {{OptimisticWallet(long initialBalance)}}: khởi tạo state = {{new WalletState(initialBalance, 1)}}.
- {{boolean withdraw(long amount)}}: một lần rút tiền. Trả {{true}} nếu thành công (balance >= amount), {{false}} nếu **hết tiền** (balance < amount). **Logic**:
  1. Vòng lặp {{while (true)}}:
     - {{cur = state.get()}}
     - Nếu {{cur.balance < amount}} -> trả {{false}} (không retry, vì thiếu tiền là nghiệp vụ, không phải conflict).
     - {{next = new WalletState(cur.balance - amount, cur.version + 1)}}
     - {{if (state.compareAndSet(cur, next)) return true;}}
     - // CAS thất bại: loop lại đọc state mới.
- {{long getBalance()}}, {{long getVersion()}}: đọc state hiện tại.

Viết class {{ConcurrentTester}} chạy test xác định:
- Constructor {{ConcurrentTester(int threadCount, long initialBalance, long withdrawAmount)}}.
- {{void run()}}: tạo {{OptimisticWallet}}, dùng **2 CountDownLatch** (startLatch, doneLatch) để ép {{threadCount}} thread cùng lúc gọi {{withdraw(withdrawAmount)}}. Mỗi thread lưu kết quả {{boolean}} vào mảng {{results[threadIndex]}}. Main {{await()}} doneLatch rồi trả.
- {{int successCount()}}: số thread trả {{true}}.
- {{long finalBalance()}}, {{long finalVersion()}}: trạng thái cuối.

**Điều kiện đúng**: Nếu {{initialBalance >= threadCount * withdrawAmount}} thì tất cả thread thành công (successCount = threadCount, finalBalance = initialBalance - threadCount * withdrawAmount, finalVersion = 1 + threadCount). Nếu {{initialBalance < threadCount * withdrawAmount}} thì chỉ một số thread thành công (số tiền cho phép), các thread sau thấy hết tiền và trả false — **không có lost update** (balance không bao giờ âm).`,
      starter: `import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicReference;

record WalletState(long balance, long version) {}

class OptimisticWallet {
    private final AtomicReference<WalletState> state;

    OptimisticWallet(long initialBalance) {
        this.state = new AtomicReference<>(new WalletState(initialBalance, 1));
    }

    boolean withdraw(long amount) {
        // TODO: vòng lặp CAS retry. Nếu balance < amount -> return false. CAS thành công -> return true. Thất bại -> retry.
        throw new UnsupportedOperationException("TODO");
    }

    long getBalance() {
        return state.get().balance();
    }

    long getVersion() {
        return state.get().version();
    }
}

class ConcurrentTester {
    private final int threadCount;
    private final long initialBalance;
    private final long withdrawAmount;
    private final boolean[] results;
    private OptimisticWallet wallet;

    ConcurrentTester(int threadCount, long initialBalance, long withdrawAmount) {
        this.threadCount = threadCount;
        this.initialBalance = initialBalance;
        this.withdrawAmount = withdrawAmount;
        this.results = new boolean[threadCount];
    }

    void run() {
        wallet = new OptimisticWallet(initialBalance);
        CountDownLatch startLatch = new CountDownLatch(threadCount);
        CountDownLatch doneLatch = new CountDownLatch(threadCount);

        for (int i = 0; i < threadCount; i++) {
            final int idx = i;
            new Thread(() -> {
                startLatch.countDown();
                try { startLatch.await(); }
                catch (InterruptedException ignored) {}
                results[idx] = wallet.withdraw(withdrawAmount);
                doneLatch.countDown();
            }).start();
        }

        try { doneLatch.await(); }
        catch (InterruptedException ignored) {}
    }

    int successCount() {
        int c = 0;
        for (boolean b : results) if (b) c++;
        return c;
    }

    long finalBalance() { return wallet.getBalance(); }
    long finalVersion() { return wallet.getVersion(); }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(long expected, long actual, String msg) {
        if (expected != actual) throw new AssertionError(msg + " expected " + expected + " got " + actual);
    }
    static void eq(int expected, int actual, String msg) {
        if (expected != actual) throw new AssertionError(msg + " expected " + expected + " got " + actual);
    }
    static void eq(boolean expected, boolean actual, String msg) {
        if (expected != actual) throw new AssertionError(msg + " expected " + expected + " got " + actual);
    }

    public static void main(String[] args) throws Exception {
        // Test 1: đủ tiền cho 5 thread rút 10 mỗi thread (balance 50)
        ConcurrentTester t1 = new ConcurrentTester(5, 50, 10);
        t1.run();
        check("5 threads, enough balance: all succeed", () -> eq(5, t1.successCount(), "successCount"));
        check("final balance = 0", () -> eq(0L, t1.finalBalance(), "finalBalance"));
        check("final version = 6 (1 initial + 5 success)", () -> eq(6L, t1.finalVersion(), "finalVersion"));

        // Test 2: không đủ tiền cho 5 thread rút 10 (balance 35) -> 3 thành công, 2 thất bại do hết tiền
        ConcurrentTester t2 = new ConcurrentTester(5, 35, 10);
        t2.run();
        check("5 threads, balance 35: exactly 3 succeed", () -> eq(3, t2.successCount(), "successCount"));
        check("final balance = 5 (35 - 3*10)", () -> eq(5L, t2.finalBalance(), "finalBalance"));
        check("final version = 4 (1 + 3 success)", () -> eq(4L, t2.finalVersion(), "finalVersion"));

        // Test 3: 10 threads, balance 100, withdraw 15 -> 6 succeed (90), 4 fail, balance 10
        ConcurrentTester t3 = new ConcurrentTester(10, 100, 15);
        t3.run();
        check("10 threads, balance 100, withdraw 15: 6 succeed", () -> eq(6, t3.successCount(), "successCount"));
        check("final balance = 10", () -> eq(10L, t3.finalBalance(), "finalBalance"));
        check("final version = 7 (1 + 6)", () -> eq(7L, t3.finalVersion(), "finalVersion"));

        // Test 4: single thread sanity
        OptimisticWallet w = new OptimisticWallet(100);
        check("single thread withdraw success", () -> {
            boolean ok = w.withdraw(30);
            eq(true, ok, "ok");
            eq(70L, w.getBalance(), "balance");
            eq(2L, w.getVersion(), "version");
        });
        check("single thread withdraw fail when insufficient", () -> {
            boolean ok = w.withdraw(80); // balance 70
            eq(false, ok, "ok");
            eq(70L, w.getBalance(), "balance unchanged");
            eq(2L, w.getVersion(), "version unchanged");
        });

        // Test 5: deterministic race - run many times to ensure no lost update (balance never negative)
        for (int trial = 0; trial < 20; trial++) {
            ConcurrentTester t = new ConcurrentTester(8, 80, 15); // 5 succeed (75), 3 fail, balance 5
            t.run();
            check("trial " + trial + ": balance never negative", () -> {
                if (t.finalBalance() < 0) throw new AssertionError("balance negative: " + t.finalBalance());
            });
            check("trial " + trial + ": version = 1 + successCount", () -> {
                eq(1L + t.successCount(), t.finalVersion(), "version mismatch");
            });
        }

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicReference;

record WalletState(long balance, long version) {}

class OptimisticWallet {
    private final AtomicReference<WalletState> state;

    OptimisticWallet(long initialBalance) {
        this.state = new AtomicReference<>(new WalletState(initialBalance, 1));
    }

    boolean withdraw(long amount) {
        while (true) {
            WalletState cur = state.get();
            if (cur.balance() < amount) {
                return false;                 // hết tiền: nghiệp vụ, không retry
            }
            WalletState next = new WalletState(cur.balance() - amount, cur.version() + 1);
            if (state.compareAndSet(cur, next)) {
                return true;                  // CAS thành công
            }
            // CAS thất bại: thread khác đã cập nhật, loop lại đọc state mới
        }
    }

    long getBalance() {
        return state.get().balance();
    }

    long getVersion() {
        return state.get().version();
    }
}

class ConcurrentTester {
    private final int threadCount;
    private final long initialBalance;
    private final long withdrawAmount;
    private final boolean[] results;
    private OptimisticWallet wallet;

    ConcurrentTester(int threadCount, long initialBalance, long withdrawAmount) {
        this.threadCount = threadCount;
        this.initialBalance = initialBalance;
        this.withdrawAmount = withdrawAmount;
        this.results = new boolean[threadCount];
    }

    void run() {
        wallet = new OptimisticWallet(initialBalance);
        CountDownLatch startLatch = new CountDownLatch(threadCount);
        CountDownLatch doneLatch = new CountDownLatch(threadCount);

        for (int i = 0; i < threadCount; i++) {
            final int idx = i;
            new Thread(() -> {
                startLatch.countDown();
                try { startLatch.await(); }
                catch (InterruptedException ignored) {}
                results[idx] = wallet.withdraw(withdrawAmount);
                doneLatch.countDown();
            }).start();
        }

        try { doneLatch.await(); }
        catch (InterruptedException ignored) {}
    }

    int successCount() {
        int c = 0;
        for (boolean b : results) if (b) c++;
        return c;
    }

    long finalBalance() { return wallet.getBalance(); }
    long finalVersion() { return wallet.getVersion(); }
}`,
      hints: [
        'withdraw: {{while (true)}} loop. {{cur = state.get()}}. Kiểm tra {{cur.balance() < amount}} -> return false. {{next = new WalletState(cur.balance() - amount, cur.version() + 1)}}. {{if (state.compareAndSet(cur, next)) return true;}} // else loop lại.',
        'ConcurrentTester: thêm field {{private OptimisticWallet wallet;}} để finalBalance/finalVersion truy cập được. Tạo wallet trong run().',
        'CountDownLatch: {{startLatch = new CountDownLatch(threadCount)}}, {{doneLatch = new CountDownLatch(threadCount)}}. Thread: {{startLatch.countDown()}} -> {{startLatch.await()}} -> làm việc -> {{doneLatch.countDown()}}. Main: {{doneLatch.await()}}.',
        'Không được dùng {{synchronized}} hay {{Lock}} — mục tiêu là CAS lock-free (optimistic).',
      ],
      explain: `### Vì sao CAS loop đúng
{{compareAndSet(cur, next)}} chỉ thành công nếu **state hiện tại trong AtomicReference vẫn chính xác bằng {{cur}}** (so sánh identity, vì WalletState là record immutable). Nếu thread khác đã CAS thành công giữa lúc ta {{get()}} và lúc {{compareAndSet}}, state trong ref đã là state mới (version cao hơn) -> CAS thất bại -> ta loop lại, đọc state mới nhất, tính toán lại, thử lại. Đảm bảo: **mỗi lần rút tiền thành công tương ứng chính xác một lần tăng version**, không lost update.

### Vai trò CountDownLatch
- **startLatch**: controller tạo latch với count = threadCount. Mỗi thread {{countDown()}} khi đã khởi động xong, rồi {{await()}} chờ. Khi count về 0, **tất cả thread được giải phóng cùng một lúc** — đây là lúc race condition xảy ra mạnh nhất (tất cả cùng đọc cùng state, cùng CAS, chỉ một thắng).
- **doneLatch**: thread {{countDown()}} khi xong việc. Main {{await()}} chờ count về 0 -> biết tất cả thread đã kết thúc.

Nếu không có startLatch, thread 1 có thể chạy xong toàn bộ (5 lần withdraw) trước khi thread 2 mới start -> không test được concurrency. Latch biến test thành **deterministic**.

### Lỗi hay gặp
- **Quên check balance < amount trước CAS**: CAS có thể thành công nhưng balance âm (vi phạm nghiệp vụ). Phải check trước, return false ngay.
- **Retry khi hết tiền**: nếu balance < amount mà vẫn loop CAS -> deadlock logic (luôn fail vì balance không tăng). Hết tiền là **nghiệp vụ**, không phải conflict -> return false ngay.
- **Không reset wallet giữa các trial**: test loop 20 lần, nếu wallet không tạo mới mỗi lần thì balance dính từ trial trước.
- **Dùng {{synchronized}} trong withdraw**: phá vỡ mục tiêu optimistic locking (lock-free). CAS trên AtomicReference đã đủ.
- **finalBalance/finalVersion truy cập không được wallet**: cần lưu wallet làm field của ConcurrentTester.

### Senior tip
Trên production DB, optimistic locking thường kèm **retry limit** (tối đa 3-5 lần) và **backoff** (ngủ ngẫu nhiên 10-50ms) tránh thundering herd khi nhiều thread cùng retry. Trong Java thuần, CAS loop thường thành công rất nhanh (microseconds) nên backoff không cần thiết trừ khi contention cực cao. Khi viết retry cho DB, nhớ: **retry toàn bộ transaction** (đọc lại -> tính toán -> ghi), không chỉ câu UPDATE, vì dữ liệu liên quan có thể đã đổi. Và luôn gắn **idempotency key** cho API có side-effect để retry an toàn.`,
    },
  ],
  check: [
    {
      q: 'Trong optimistic locking với CAS, khi {{compareAndSet}} thất bại nghĩa là gì?',
      options: [
        'Thread hiện tại bị block cho đến khi state thay đổi',
        'Thread khác đã cập nhật state thành công; state hiện tại không khớp state đã đọc -> phải đọc lại và retry',
        'State bị hỏng, cần khởi động lại ứng dụng',
        'Version giảm xuống, logic sai',
      ],
      answer: 1,
      explain: `**Phương án 2 đúng**: CAS thất bại = giá trị trong AtomicReference đã khác so với giá trị đã đọc (cur). Thread khác đã CAS thành công. Phải loop lại: đọc state mới, tính toán lại, CAS lại. **1** sai: CAS không block, nó trả false ngay lập tức. **3,4** không liên quan.`,
    },
    {
      q: 'Tại sao test concurrent cần CountDownLatch (start latch) để ép các thread chạy cùng lúc?',
      options: [
        'Để thread chạy lần lượt, dễ debug',
        'Để tối đa hoá cơ hội race condition, làm test deterministic phát hiện bug',
        'Để giảm tải CPU khi test',
        'Để đảm bảo thread main chạy trước các worker',
      ],
      answer: 1,
      explain: `**Phương án 2 đúng**: không có latch, thread có thể chạy lần lượt (thread 1 xong hẳn rồi thread 2 mới bắt đầu) -> race condition không xảy ra -> test pass ngẫu nhiên che giấu bug. Start latch ép tất cả thread "cắm đầu" ở rào chắn rồi cùng một lúc phóng đi, ép race condition xảy ra, test deterministic.`,
    },
    {
      q: 'Khi rút tiền, nếu balance < amount thì withdraw() nên làm gì?',
      options: [
        'Vẫn thử CAS cho đến khi thành công',
        'Trả về false ngay lập tức (không retry), vì đây là lỗi nghiệp vụ "hết tiền", không phải conflict',
        'Ném exception',
        'Chờ (wait) cho đến khi có tiền',
      ],
      answer: 1,
      explain: `**Phương án 2 đúng**: hết tiền là điều kiện nghiệp vụ (business rule), không phải race condition. Balance không tự tăng, nên retry mãi cũng không thành công. Phải return false ngay để caller xử lý (thông báo người dùng, ghi log, v.v.).`,
    },
    {
      q: 'Sau khi 5 thread cùng rút 10 từ balance 50 (optimistic locking CAS), final version mong đợi là bao nhiêu?',
      options: ['5', '6', '1', '10'],
      answer: 1,
      explain: `**6 đúng**: version khởi tạo = 1. Mỗi lần withdraw thành công tăng version 1. 5 lần thành công -> version = 1 + 5 = 6.`,
    },
  ],
  related: ['sql-034', 'sql-035', 'sql-049', 'db-001', 'sql-057', 'concurrency-001'],
  tags: ['optimistic locking', 'CAS', 'CountDownLatch', 'AtomicReference', 'concurrent test', 'version check', 'retry loop'],
},
{
  id: 'lesson-sql-017',
  track: 'sql',
  order: 17,
  title: 'Index B+tree sâu: page 8KB, full scan, composite index, leftmost prefix, covering index',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích dữ liệu nằm trên đĩa theo page 8KB, full scan là gì, B+tree xây thế nào (vẽ cây 3 tầng)',
    'Tìm 1 dòng trong 10 triệu dòng tốn mấy lần đọc page, composite index và leftmost prefix (ví dụ danh bạ sắp theo Họ rồi Tên)',
    'Hiểu covering index và index-only scan, mô phỏng binary search vs sequential scan đếm "page reads"',
  ],
  body: `### Dữ liệu nằm trên đĩa như thế nào: page 8KB
Trước khi nói index, hãy hiểu DB lưu trữ dữ liệu ra sao. PostgreSQL (và hầu hết DB quan hệ) chia không gian đĩa thành các **page** (trang) cỡ cố định **8 KB** (8192 byte). Một page chứa nhiều dòng (tuple) tuỳ theo độ rộng dòng. Ví dụ bảng {{orders}} có cột {{id BIGINT (8 byte)}}, {{user_id INT (4 byte)}}, {{amount INT (4 byte)}}, {{created_at TIMESTAMP (8 byte)}}, {{status SMALLINT (2 byte)}} cộng overhead ~24 byte = ~50 byte/dòng. Một page 8 KB chứa được khoảng {{8192 / 50 ≈ 160}} dòng.

Khi bạn chạy {{SELECT * FROM orders WHERE user_id = 123}}, nếu **không có index** phù hợp, DB phải đọc **toàn bộ các page** của bảng từ đầu đến cuối, kiểm tra từng dòng. Đó là **full scan** (quét toàn bảng, hay còn gọi {{Seq Scan}}). Bảng 10 triệu dòng × 50 byte ≈ 500 MB dữ liệu, chia 8 KB/page ≈ **65.000 page**. Full scan = đọc 65.000 page (I/O đĩa, hoặc nếu đã trong RAM thì vẫn phải duyệt qua 65.000 page trong bộ nhớ).

### B+tree index: cây 3 tầng tìm 1 dòng trong 10 triệu
**B+tree** (B-plus tree) là cấu trúc index phổ biến nhất. Khác với B-tree cổ điển, B+tree chỉ lưu giá trị khóa (key) ở **tầng lá (leaf level)**, các tầng trên (internal nodes) chỉ chứa khóa định tuyến để dẫn đường. Tầng lá được **liên kết đôi (doubly linked list)** nên có thể duyệt tuần tự theo thứ tự khóa rất nhanh (hỗ trợ {{ORDER BY}}, range query).

Ví dụ minh hoạ B+tree 3 tầng cho cột {{user_id}} trên bảng 10 triệu dòng (fanout ~200 khóa/node, thực tế PostgreSQL page 8 KB chứa được nhiều hơn):

~~~flow
title: B+tree 3 tầng cho 10 triệu dòng
dir: TB
root((Root: 1 page)) -> b1[Internal 1..200]
root -> b2[Internal 201..400]
root -> b3[Internal 401..600]
b1 -> l1[(Leaf: user_id, TID)]
b2 -> l2[(Leaf: user_id, TID)]
b3 -> l3[(Leaf: user_id, TID)]
~~~

- **Tầng 1 (Root)**: 1 page, chứa các khóa phân chia khoảng giá trị.
- **Tầng 2 (Internal)**: Khoảng 50 page, mỗi page trỏ đến ~200 node lá.
- **Tầng 3 (Leaf)**: Khoảng 50.000 page, mỗi page chứa ~200 cặp {{(user_id, TID)}} (TID = tuple identifier, con trỏ tới dòng thật trong heap).

Tìm 1 dòng {{user_id = 12345}}:
1. Đọc **Root** (1 page) → biết đi nhánh nào.
2. Đọc **Internal node** phù hợp (1 page) → biết leaf page nào.
3. Đọc **Leaf page** (1 page) → tìm thấy {{(12345, TID)}}.
4. (Tuỳ query) Dùng TID đọc **heap page** chứa dòng thật (1 page) nếu cần cột không có trong index.

**Tổng: 3–4 lần đọc page** thay vì 65.000 page full scan. Đó là lý do index nhanh.

> Số page thực tế: PostgreSQL page 8 KB, fanout internal node ~300-500 khóa, leaf entry ~20-30 byte (key + TID) → 1 leaf page chứa ~300 entry. 10 triệu dòng / 300 ≈ 33.000 leaf page. Internal fanout ~400 → 33.000/400 ≈ 83 internal page. Root 1 page. Cây 3 tầng vẫn chỉ đọc 3 page index (+1 heap nếu cần). Nếu dữ liệu tăng 100 triệu dòng, cây có thể thành 4 tầng, vẫn chỉ 4 lần đọc.

### Composite index và leftmost prefix (tiền tố trái nhất)
**Composite index** (chỉ mục tổ hợp) là index trên **nhiều cột**, ví dụ {{CREATE INDEX idx_user_status ON orders (user_id, status, created_at)}}. Trong B+tree, khóa sắp xếp là **bộ giá trị (user_id, status, created_at)** theo thứ tự từ trái sang phải.

Quy tắc **leftmost prefix** (tiền tố trái nhất): Index chỉ hỗ trợ truy vấn khi điều kiện WHERE bắt đầu từ **cột đầu tiên** của index và có thể mở rộng sang các cột tiếp theo **liên tục** (không bỏ qua cột giữa).

| Điều kiện WHERE | Dùng được index {{(user_id, status, created_at)}}? | Giải thích |
|---|---|---|
| {{WHERE user_id = 1}} | ✅ Có | Khớp cột 1 |
| {{WHERE user_id = 1 AND status = 'NEW'}} | ✅ Có | Khớp cột 1, 2 |
| {{WHERE user_id = 1 AND status = 'NEW' AND created_at > '2024-01-01'}} | ✅ Có | Khớp cột 1, 2, 3 (toàn bộ) |
| {{WHERE status = 'NEW'}} | ❌ Không | **Bỏ qua cột 1 (user_id)** |
| {{WHERE user_id = 1 AND created_at > '2024-01-01'}} | ⚠️ Một phần | Dùng cột 1, cột 3 **không dùng được** vì bỏ cột 2 (status) ở giữa |
| {{WHERE created_at > '2024-01-01'}} | ❌ Không | Bỏ qua cột 1, 2 |

**Ví dụ đời thường - Danh bạ điện thoại**: Danh bạ sắp theo **Họ → Tên → Số điện thoại**. Bạn muốn tìm "Nguyễn Văn An":
- Biết Họ = "Nguyễn" → lật tới mục Họ "Nguyễn" (cột 1 ✅).
- Biết Tên = "Văn An" → trong mục Họ "Nguyễn" tìm theo Tên (cột 2 ✅).
- Chỉ biết Tên = "Văn An" (không biết Họ) → **phải lật toàn bộ danh bạ** vì các "Văn An" rải rác khắp các Họ khác nhau (cột 1 ❌).
- Biết Họ = "Nguyễn" và Số điện thoại (bỏ qua Tên) → trong mục Họ "Nguyễn" bạn vẫn phải duyệt tất cả Tên để tìm Số, không thể nhảy thẳng (cột 2 bị bỏ qua ❌).

### Covering index và index-only scan
**Covering index** (chỉ mục bao phủ) là index chứa **đủ tất cả cột** mà câu query cần (cột trong {{SELECT}}, {{WHERE}}, {{JOIN}}, {{ORDER BY}} tuỳ trường hợp). Khi đó DB có thể trả kết quả **chỉ từ index**, không cần đọc heap (bảng dữ liệu gốc). PostgreSQL gọi khả năng này là **index-only scan**.

~~~sql
-- Ví dụ ý tưởng: query hay chạy
-- SELECT status, total_amount FROM orders WHERE user_id = ? ORDER BY created_at DESC;
-- Index có thể cân nhắc: (user_id, created_at DESC) INCLUDE (status, total_amount)
~~~

- {{(user_id, created_at DESC)}} là **key columns** (cột khóa) — dùng cho WHERE, JOIN, ORDER BY, sắp xếp B+tree.
- {{INCLUDE (status, total_amount)}} là **non-key columns** (cột payload) — chỉ lưu ở leaf page, **không** tham gia sắp xếp, giúp index gọn hơn so với đưa vào khóa.

> Điều kiện thực tế: index-only scan hiệu quả nhất khi **visibility map** cho phép xác nhận tuple "đủ mới" mà không phải kiểm tra heap. {{VACUUM}} cập nhật visibility map; bảng update nhiều có thể làm index-only scan kém lợi hơn.

### Khi nào index KHÔNG giúp (hoặc ít giúp)
- **Selectivity thấp**: cột boolean, status chỉ có vài giá trị (active/inactive/pending) — planner thường chọn Seq Scan vì index không loại bỏ được nhiều dòng.
- **Hàm/biểu thức trên cột**: {{WHERE UPPER(email) = 'A@B.COM'}} thường không dùng index thường trên {{email}}. Cần **expression/functional index** phù hợp, ví dụ {{CREATE INDEX ... ON users (UPPER(email));}} và viết query khớp biểu thức.
- **Kiểu dữ liệu/ép kiểu không khớp**: so sánh khác kiểu có thể gây cast ngầm, làm index khó dùng.
- **Bảng nhỏ**: đọc thẳng vài trang còn rẻ hơn đi index rồi fetch heap.
- **Write-heavy**: mỗi index thêm chi phí cho {{INSERT/UPDATE/DELETE}} (phải cập nhật cấu trúc index). Quá nhiều index làm ghi chậm và tốn dung lượng.

### B-tree và các loại index khác (PostgreSQL 15+)
| Loại | Phù hợp |
|---|---|
| **B-tree** | Mặc định, {{=}}, {{<}}, {{>}}, range, {{ORDER BY}}, đa số OLTP |
| **Hash** | Chỉ {{=}}, không hỗ trợ ordering/range như B-tree. Ít dùng hơn B-tree |
| **GiN** | Full-text search, {{jsonb}}, mảng, containment |
| **GiST** | Hình học, range types, nearest-neighbor |
| **BRIN** | Rất nhỏ, bảng lớn **append theo thứ tự vật lý** (time-series), không phù hợp dữ liệu ngẫu nhiên |

### Liên hệ phỏng vấn
Câu hay: "Khi nào thêm index, khi nào không?".
Trả lời có cấu trúc:
1. Xuất phát từ **query pattern** thật ({{WHERE/JOIN/ORDER BY}}), không thêm theo cảm tính.
2. Kiểm tra bằng {{EXPLAIN (ANALYZE, BUFFERS)}} trước/sau để xác nhận planner dùng index và thời gian/I-O cải thiện.
3. Cân nhắc **selectivity**, **covering/index-only scan**, chi phí ghi và bảo trì.
4. Nhắc composite index tuân thủ **leftmost prefix**, covering index dùng {{INCLUDE}}, index không phải phép màu (có thể bị bỏ qua vì hàm, kiểu, thống kê sai).
5. Xoá index không dùng (kiểm tra {{pg_stat_user_indexes}}) để giảm gánh nặng ghi.

> Senior tip: Đừng chỉ nhìn "có index hay không". Hãy nhìn **cardinality ước lượng vs thực tế** trong {{EXPLAIN ANALYZE}}, số buffer đọc ({{BUFFERS}}), và tác động lên ghi. Một index "đúng" trên staging có thể vô dụng trên production nếu phân bố dữ liệu khác.`,
  exercises: [
    {
      title: 'Binary search vs sequential scan: mô phỏng page reads trên mảng đã sắp',
      prompt: `Giả sử dữ liệu đã được nạp vào RAM dưới dạng mảng các **page** (mỗi page là một mảng {{Row}} đã sắp xếp theo {{id}} tăng dần). Mỗi page chứa tối đa {{PAGE_SIZE = 100}} dòng. Viết lớp {{PageSim}}:
- Constructor: {{PageSim(int totalRows, int pageSize = 100)}} — tạo dữ liệu mô phỏng {{totalRows}} dòng, {{id}} từ 1 đến {{totalRows}}, giá trị {{value = "v" + id}}. Chia thành các page cỡ {{pageSize}} (page cuối có thể ít hơn). Lưu tất cả page vào {{List<Row[]> pages}}.
- {{sequentialScan(int targetId)}}: mô phỏng **full scan** — duyệt từng page, từng dòng trong page cho đến khi tìm thấy {{targetId}}. Trả về {{SearchResult}} chứa {{found (boolean)}}, {{pagesRead (int)}} (số page đã đọc, kể cả page cuối tìm thấy), {{rowsExamined (int)}} (tổng số dòng đã so sánh).
- {{binarySearch(int targetId)}}: mô phỏng **index seek (B+tree)** — thực hiện binary search trên **toàn bộ dữ liệu logic** (giả lập tra cứu B+tree bằng binary search trên mảng phẳng). Để đơn giản, hãy gộp tất cả page thành một mảng lớn {{Row[] all}} (hoặc tính index toàn cục), rồi binary search. Trả về {{SearchResult}} với {{pagesRead}} ước lượng = **số page index lý thuyết (3 cho 10 triệu dòng)** + 1 heap page nếu tìm thấy. Đối với bài tập này, giả sử B+tree 3 tầng → {{pagesRead = 4}} (3 index page + 1 heap), {{rowsExamined = 0}} (index không so sánh từng dòng).
- {{SearchResult}} là record/class có sẵn: {{found}}, {{pagesRead}}, {{rowsExamined}}.

Mục đích: thấy chênh lệch **65.000 page reads (seq scan)** vs **4 page reads (index)** cho 10 triệu dòng.`,
      starter: `class Row {
    final int id;
    final String value;
    Row(int id, String value) { this.id = id; this.value = value; }
}

class SearchResult {
    final boolean found;
    final int pagesRead;
    final int rowsExamined;
    SearchResult(boolean found, int pagesRead, int rowsExamined) {
        this.found = found; this.pagesRead = pagesRead; this.rowsExamined = rowsExamined;
    }
}

class PageSim {
    final int pageSize;
    final List<Row[]> pages;      // các page đã chia
    final Row[] allRows;          // mảng phẳng cho binary search

    PageSim(int totalRows, int pageSize) {
        this.pageSize = pageSize;
        this.pages = new ArrayList<>();
        this.allRows = new Row[totalRows];
        // TODO: tạo dữ liệu, chia page, gán allRows
        throw new UnsupportedOperationException("TODO");
    }

    SearchResult sequentialScan(int targetId) {
        throw new UnsupportedOperationException("TODO");
    }

    SearchResult binarySearch(int targetId) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object e, Object a) { if (!Objects.equals(e, a)) throw new AssertionError("exp " + e + " got " + a); }

    public static void main(String[] args) {
        PageSim sim = new PageSim(1_000_000, 100); // 1 triệu dòng, page 100 => 10.000 page

        check("sequential scan finds and reads many pages", () -> {
            SearchResult r = sim.sequentialScan(500_000);
            eq(true, r.found);
            // target ở giữa ~ page 5.000, seq scan đọc ~5.000 page, xét ~500.000 dòng
            if (r.pagesRead < 4900 || r.pagesRead > 5100) throw new AssertionError("pagesRead ~5000, got " + r.pagesRead);
            if (r.rowsExamined < 490_000 || r.rowsExamined > 510_000) throw new AssertionError("rowsExamined ~500k, got " + r.rowsExamined);
        });

        check("sequential scan not found reads all pages", () -> {
            SearchResult r = sim.sequentialScan(-1);
            eq(false, r.found);
            eq(10_000, r.pagesRead); // đọc hết 10.000 page
            eq(1_000_000, r.rowsExamined);
        });

        check("binary search constant pagesRead (B+tree 3 tầng + heap)", () -> {
            SearchResult r = sim.binarySearch(500_000);
            eq(true, r.found);
            eq(4, r.pagesRead);   // 3 index page + 1 heap page
            eq(0, r.rowsExamined); // index không duyệt từng dòng
        });

        check("binary search not found still constant pages", () -> {
            SearchResult r = sim.binarySearch(-1);
            eq(false, r.found);
            eq(4, r.pagesRead);
            eq(0, r.rowsExamined);
        });

        check("small table still works", () -> {
            PageSim small = new PageSim(50, 100); // 1 page
            SearchResult r1 = small.sequentialScan(25);
            eq(true, r1.found);
            eq(1, r1.pagesRead);
            SearchResult r2 = small.binarySearch(25);
            eq(true, r2.found);
            eq(4, r2.pagesRead); // mô phỏng vẫn 4 page lý thuyết
        });

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class Row {
    final int id;
    final String value;
    Row(int id, String value) { this.id = id; this.value = value; }
}

class SearchResult {
    final boolean found;
    final int pagesRead;
    final int rowsExamined;
    SearchResult(boolean found, int pagesRead, int rowsExamined) {
        this.found = found; this.pagesRead = pagesRead; this.rowsExamined = rowsExamined;
    }
}

class PageSim {
    final int pageSize;
    final List<Row[]> pages;
    final Row[] allRows;

    PageSim(int totalRows, int pageSize) {
        this.pageSize = pageSize;
        this.pages = new ArrayList<>();
        this.allRows = new Row[totalRows];
        for (int i = 1; i <= totalRows; i++) {
            Row row = new Row(i, "v" + i);
            this.allRows[i - 1] = row;
        }
        // chia page
        for (int i = 0; i < totalRows; i += pageSize) {
            int end = Math.min(i + pageSize, totalRows);
            Row[] page = new Row[end - i];
            System.arraycopy(allRows, i, page, 0, end - i);
            pages.add(page);
        }
    }

    SearchResult sequentialScan(int targetId) {
        int pagesRead = 0;
        int rowsExamined = 0;
        for (Row[] page : pages) {
            pagesRead++;
            for (Row row : page) {
                rowsExamined++;
                if (row.id == targetId) {
                    return new SearchResult(true, pagesRead, rowsExamined);
                }
            }
        }
        return new SearchResult(false, pagesRead, rowsExamined);
    }

    SearchResult binarySearch(int targetId) {
        // mô phỏng B+tree 3 tầng: 3 index page + 1 heap page
        int lo = 0, hi = allRows.length - 1;
        while (lo <= hi) {
            int mid = (lo + hi) >>> 1;
            int midVal = allRows[mid].id;
            if (midVal == targetId) {
                return new SearchResult(true, 4, 0);
            } else if (midVal < targetId) {
                lo = mid + 1;
            } else {
                hi = mid - 1;
            }
        }
        return new SearchResult(false, 4, 0);
    }
}`,
      hints: [
        'Constructor: tạo allRows trước, rồi chia thành các page cỡ pageSize (System.arraycopy).',
        'sequentialScan: lồng 2 vòng for (page, row trong page), đếm pagesRead++ mỗi page, rowsExamined++ mỗi dòng. Trả về ngay khi tìm thấy.',
        'binarySearch: binary search thường trên allRows. pagesRead trả hằng số 4 (3 tầng index + 1 heap) theo mô phỏng. rowsExamined = 0 vì index không duyệt từng dòng.',
      ],
      explain: `### Con số nói lên tất cả
Bảng 1 triệu dòng, page 100 dòng = 10.000 page. Tìm dòng giữa (500.000):
- **Seq scan**: đọc ~5.000 page, xét ~500.000 dòng.
- **Binary search (mô phỏng B+tree)**: 4 page reads, 0 dòng so sánh.

Mở rộng ra 10 triệu dòng: seq scan ~50.000 page / 5 triệu dòng; B+tree vẫn **4 page**. Đó là sức mạnh của O(log n) so với O(n).

### Lỗi hay gặp
- Quên đếm page cuối (page chứa dòng tìm thấy) trong pagesRead.
- Binary search không xử lý not found (vẫn phải trả pagesRead = 4).
- Tính rowsExamined nhầm trong binary search (phải là 0 theo mô phỏng này).

### Tự thử trên máy
~~~bash
# Tạo bảng 10 triệu dòng PostgreSQL, so sánh EXPLAIN
docker run -d --name pg -e POSTGRES_PASSWORD=pass postgres:15
docker exec -i pg psql -U postgres -c "
CREATE TABLE orders AS SELECT generate_series(1,10000000) AS id, 'v'||generate_series(1,10000000) AS val;
CREATE INDEX ON orders(id);
ANALYZE orders;
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM orders WHERE id = 5000000;
"
# Kết quả mong đợi: Index Scan, buffers đọc ~4 (3 index + 1 heap), thời gian < 1ms
# So với: EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM orders WHERE id = 5000000; -- KHÔNG index -> Seq Scan, buffers ~65000
~~~

### Tóm lại 3 ý
1. Dữ liệu trên đĩa chia page 8KB; full scan = đọc mọi page (O(n)).
2. B+tree 3 tầng chỉ đọc 3–4 page để tìm 1 dòng trong 10 triệu (O(log n)).
3. Composite index tuân thủ leftmost prefix; covering index (INCLUDE) cho phép index-only scan tránh đọc heap.

### Liên hệ phỏng vấn
Interviewer hỏi: "Tìm 1 user trong 10 triệu dòng mất bao nhiêu I/O?". Trả lời: "Với index B+tree 3 tầng: 3 lần đọc index page + 1 lần đọc heap page = 4 I/O. Không index: full scan ~65.000 page (10M dòng × ~50 byte / 8KB)." Sau đó nêu composite index leftmost prefix, covering index với INCLUDE, và khi nào index không giúp (low selectivity, hàm trên cột, write-heavy).`,
    },
    {
      title: 'Composite index simulation: sort by 2 columns và leftmost prefix query',
      prompt: `Viết lớp {{CompositeIdx}} mô phỏng composite index trên 2 cột {{(lastName, firstName)}} (giống danh bạ sắp theo Họ rồi Tên). Mỗi entry là {{Entry}} gồm {{lastName}}, {{firstName}}, {{phone}}.
- Constructor: {{CompositeIdx(List<Entry> entries)}} — nhận danh sách entry, **sắp xếp** theo {{lastName}} tăng dần, nếu bằng thì {{firstName}} tăng dần. Lưu vào mảng đã sắp.
- {{exactMatch(String lastName, String firstName)}}: tìm entry **khớp chính xác** cả 2 cột (binary search). Trả về {{phone}} hoặc {{null}}.
- {{prefixMatch(String lastName)}}: tìm **tất cả** entry có {{lastName}} cho trước (leftmost prefix: chỉ điều kiện cột 1). Trả về {{List<String>}} các phone theo thứ tự firstName. Dùng binary search tìm phạm vi (lower bound, upper bound).
- {{prefixMatchSkip(String lastName, String firstName)}}: điều kiện {{lastName = ? AND firstName = ?}} — dùng được index đầy đủ (cột 1 và 2).
- {{skipColumn(String firstName)}}: điều kiện **chỉ {{firstName = ?}}** (bỏ cột 1) — **không dùng được index**, phải quét toàn bộ (linear scan). Trả về {{List<String>}}.

Mô phỏng leftmost prefix: cột 1 có thể dùng một mình; cột 1+2 dùng được; chỉ cột 2 không dùng được index.`,
      starter: `class Entry {
    final String lastName;
    final String firstName;
    final String phone;
    Entry(String lastName, String firstName, String phone) {
        this.lastName = lastName; this.firstName = firstName; this.phone = phone;
    }
}

class CompositeIdx {
    private final Entry[] sorted;

    CompositeIdx(List<Entry> entries) {
        throw new UnsupportedOperationException("TODO");
    }

    String exactMatch(String lastName, String firstName) { throw new UnsupportedOperationException("TODO"); }
    List<String> prefixMatch(String lastName) { throw new UnsupportedOperationException("TODO"); }
    String prefixMatchSkip(String lastName, String firstName) { throw new UnsupportedOperationException("TODO"); }
    List<String> skipColumn(String firstName) { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name); } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); } }
    static void eq(Object e, Object a) { if (!Objects.equals(e, a)) throw new AssertionError("exp " + e + " got " + a); }
    static Entry e(String ln, String fn, String ph) { return new Entry(ln, fn, ph); }

    public static void main(String[] args) {
        List<Entry> data = Arrays.asList(
            e("Nguyen", "An", "0901"), e("Nguyen", "Binh", "0902"), e("Nguyen", "Cuong", "0903"),
            e("Tran", "An", "0911"), e("Tran", "Binh", "0912"),
            e("Le", "An", "0921")
        );
        CompositeIdx idx = new CompositeIdx(data);

        check("exact match both columns", () -> {
            eq("0902", idx.exactMatch("Nguyen", "Binh"));
            eq(null, idx.exactMatch("Nguyen", "X"));
        });

        check("prefix match lastName only (leftmost prefix col 1)", () -> {
            eq(Arrays.asList("0901", "0902", "0903"), idx.prefixMatch("Nguyen"));
            eq(Arrays.asList("0911", "0912"), idx.prefixMatch("Tran"));
            eq(Arrays.asList("0921"), idx.prefixMatch("Le"));
            eq(Collections.emptyList(), idx.prefixMatch("Pham"));
        });

        check("prefix match both columns (col 1 + col 2)", () -> {
            eq("0902", idx.prefixMatchSkip("Nguyen", "Binh"));
            eq(null, idx.prefixMatchSkip("Nguyen", "X"));
        });

        check("skip column 1: only firstName (cannot use index, linear scan)", () -> {
            eq(Arrays.asList("0901", "0911", "0921"), idx.skipColumn("An"));
            eq(Arrays.asList("0902", "0912"), idx.skipColumn("Binh"));
            eq(Collections.emptyList(), idx.skipColumn("X"));
        });

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class Entry {
    final String lastName;
    final String firstName;
    final String phone;
    Entry(String lastName, String firstName, String phone) {
        this.lastName = lastName; this.firstName = firstName; this.phone = phone;
    }
}

class CompositeIdx {
    private final Entry[] sorted;
    private final Entry[] original;

    CompositeIdx(List<Entry> entries) {
        this.original = entries.toArray(new Entry[0]);
        this.sorted = entries.toArray(new Entry[0]);
        Arrays.sort(sorted, Comparator
            .comparing((Entry e) -> e.lastName)
            .thenComparing(e -> e.firstName));
    }

    // binary search helper: tim vi tri dau tien >= key (lower bound)
    private int lowerBound(String lastName, String firstName) {
        int lo = 0, hi = sorted.length;
        while (lo < hi) {
            int mid = (lo + hi) >>> 1;
            int c = sorted[mid].lastName.compareTo(lastName);
            if (c == 0) c = sorted[mid].firstName.compareTo(firstName);
            if (c < 0) lo = mid + 1;
            else hi = mid;
        }
        return lo;
    }

    String exactMatch(String lastName, String firstName) {
        int pos = lowerBound(lastName, firstName);
        if (pos < sorted.length && sorted[pos].lastName.equals(lastName) && sorted[pos].firstName.equals(firstName)) {
            return sorted[pos].phone;
        }
        return null;
    }

    List<String> prefixMatch(String lastName) {
        // lower bound cho (lastName, "")
        int start = lowerBound(lastName, "");
        // upper bound: lastName lon hon (dung chuoi ky tu lon nhat de bao dam)
        int end = lowerBound(lastName, "\uFFFF");
        List<String> out = new ArrayList<>();
        for (int i = start; i < end; i++) out.add(sorted[i].phone);
        return out;
    }

    String prefixMatchSkip(String lastName, String firstName) {
        return exactMatch(lastName, firstName); // cung logic
    }

    List<String> skipColumn(String firstName) {
        List<String> out = new ArrayList<>();
        for (Entry e : original) if (e.firstName.equals(firstName)) out.add(e.phone);
        return out;
    }
}`,
      hints: [
        'Constructor: Arrays.sort với Comparator.comparing(lastName).thenComparing(firstName).',
        'Binary search lower bound: so sánh lastName trước, nếu bằng thì so firstName.',
        'prefixMatch: tìm start = lowerBound(lastName, ""), end = lowerBound(lastName, "\\uFFFF") (ký tự Unicode lớn nhất). Duyệt từ start đến end-1.',
        'skipColumn: duyệt tuyến tính toàn bộ mảng (linear scan) vì không dùng được index.',
      ],
      explain: `### Leftmost prefix trong hành động
- {{prefixMatch("Nguyen")}}: chỉ điều kiện cột 1 → **dùng index** (binary search tìm phạm vi). Kết quả: 3 số điện thoại theo thứ tự firstName.
- {{prefixMatchSkip("Nguyen", "Binh")}}: điều kiện cột 1 + cột 2 → **dùng index đầy đủ** (binary search chính xác 1 entry).
- {{skipColumn("An")}}: chỉ điều kiện cột 2 (bỏ cột 1) → **không dùng được index**, phải linear scan. Kết quả: 3 số điện thoại (Nguyen An, Tran An, Le An) — đúng nhưng chậm trên dữ liệu lớn.

Đây chính là nguyên tắc leftmost prefix: index {{(A, B)}} hỗ trợ WHERE A=?, WHERE A=? AND B=?, nhưng **không** hỗ trợ WHERE B=?.

### Lỗi hay gặp
- prefixMatch dùng linear scan thay vì binary search tìm range.
- skipColumn cố dùng binary search (sai vì dữ liệu không sắp theo firstName).
- So sánh String case-sensitive: test dùng chữ cái đầu viết hoa, nhất quán là được.

### Liên hệ phỏng vấn
Khi được hỏi "Composite index (a, b, c) dùng được cho WHERE nào?", trả lời: "WHERE a=?, WHERE a=? AND b=?, WHERE a=? AND b=? AND c=?. Không dùng cho WHERE b=?, WHERE c=?, WHERE a=? AND c=? (bỏ b ở giữa)." Nhắc ví dụ danh bạ Họ-Tên để dễ nhớ.`,
    },
  ],
  check: [
    {
      q: 'Bảng 10 triệu dòng, mỗi dòng ~50 byte, page 8 KB. Ước lượng số page của bảng và số page index B+tree (3 tầng) cần đọc để tìm 1 dòng theo khóa chính.',
      options: ['65.000 page bảng, 3 page index', '65.000 page bảng, 4 page index (3 index + 1 heap)', '10.000 page bảng, 4 page index', '1.000.000 page bảng, 10 page index'],
      answer: 1,
      explain: `**Phương án 2 đúng**: 10M × 50 byte = 500 MB / 8 KB ≈ 65.000 page dữ liệu. B+tree 3 tầng: đọc root (1) + internal (1) + leaf (1) = 3 page index, cộng 1 heap page lấy dòng thật = 4 page reads. Các phương án khác sai số page bảng hoặc số tầng index.`,
    },
    {
      q: 'Composite index {{CREATE INDEX ON users (last_name, first_name, email)}}. Câu WHERE nào KHÔNG dùng được index (theo leftmost prefix)?',
      options: [
        'WHERE last_name = ?',
        'WHERE last_name = ? AND first_name = ?',
        'WHERE first_name = ? AND email = ?',
        'WHERE last_name = ? AND first_name = ? AND email = ?'
      ],
      answer: 2,
      explain: `**Phương án 3 đúng**: bỏ qua cột đầu tiên {{last_name}} (cột 1), chỉ dùng cột 2 và 3 → vi phạm leftmost prefix, index không dùng được. (A) dùng cột 1 ✅. (B) dùng cột 1, 2 ✅. (D) dùng đủ 3 cột ✅.`,
    },
    {
      q: 'Covering index {{CREATE INDEX ON orders (user_id, created_at DESC) INCLUDE (status, total)}}. Câu query nào được index-only scan?',
      options: [
        'SELECT * FROM orders WHERE user_id = ?',
        'SELECT status, total FROM orders WHERE user_id = ? ORDER BY created_at DESC',
        'SELECT user_id, created_at FROM orders WHERE status = ?',
        'SELECT COUNT(*) FROM orders WHERE user_id = ?'
      ],
      answer: 1,
      explain: `**Phương án 2 đúng**: query chỉ cần cột {{user_id, created_at, status, total}} — toàn bộ có trong index (key columns + INCLUDE). Planner có thể dùng index-only scan, không đọc heap. (A) {{SELECT *}} cần cột khác không có trong index. (C) WHERE status không dùng được index (bỏ user_id). (D) COUNT(*) có thể dùng index-only scan nhưng (B) là ví dụ điển hình covering index.`,
    },
  ],
  related: ['sql-001'],
  tags: ['index', 'btree', 'b+tree', 'composite index', 'leftmost prefix', 'covering index', 'page', 'binary search'],
},
{
  id: 'lesson-sql-018',
  track: 'sql',
  order: 18,
  title: 'Query execution plan nâng cao: cost model, statistics, và paraméter hóa plan',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích cách planner tính cost (seq_page_cost, random_page_cost, cpu_tuple_cost) và tại sao cost ước lượng khác thực tế',
    'Hiểu pg_stats (most_common_vals, histogram_bounds, correlation) và ANALYZE cập nhật thống kê như thế nào',
    'Biết dùng {{EXPLAIN (ANALYZE, BUFFERS, SETTINGS)}} để debug plan và khi nào dùng {{PREPARE}} + {{EXECUTE}} để parameter hóa plan',
  ],
  body: `### Cost model: planner không đo mili-giây, nó tính "cost unit"
Khi PostgreSQL so sánh hai kế hoạch (plan), nó không chạy thử để đo thời gian thực. Thay vào đó, nó gán **chi phí (cost)** cho từng thao tác dựa trên mô hình toán học, rồi chọn plan có **total cost** thấp nhất. Cost unit là đơn vị tương đối, **không phải mili-giây** — mặc định 1.0 = chi phí đọc một page tuần tự (seq_page_cost).

Các tham số cost chính (mặc định PostgreSQL 15):
- {{seq_page_cost = 1.0}}: chi phí đọc 1 page tuần tự (Seq Scan, đọc liên tiếp trên đĩa/OS cache).
- {{random_page_cost = 4.0}}: chi phí đọc 1 page ngẫu nhiên (Index Scan, nhảy ngẫu nhiên). Trên SSD giá trị này nên hạ xuống ~1.1–1.5 vì không có độ trễ seek cơ học.
- {{cpu_tuple_cost = 0.01}}: chi phí CPU xử lý 1 tuple (so sánh, projection).
- {{cpu_index_tuple_cost = 0.005}}: chi phí CPU cho entry index.
- {{cpu_operator_cost = 0.0025}}: chi phí CPU cho các phép toán (hàm, biểu thức).

**Ví dụ**: Seq Scan 10.000 page → startup cost 0, total cost ≈ 10.000 × 1.0 + 100.000 tuple × 0.01 = **11.000**. Index Scan đọc 100 page ngẫu nhiên + 1.000 tuple → cost ≈ 100 × 4.0 + 1.000 × 0.01 = **410**. Planner chọn Index Scan vì cost thấp hơn. Nhưng nếu index selectivity thấp (khớp 50% bảng = 50.000 tuple), Index Scan cost ≈ 100 × 4.0 + 50.000 × 0.01 = **900**, vẫn thấp hơn Seq Scan 11.000 → planner vẫn chọn Index Scan. Chỉ khi khớp rất nhiều dòng (selectivity cực thấp) thì Seq Scan thắng.

### Statistics (pg_stats): planner nhìn vào đâu để ước lượng
Planner không đọc toàn bộ dữ liệu mỗi lần; nó dựa vào **statistics** (thống kê) được thu thập bởi lệnh {{ANALYZE}} (hoặc autovacuum) và lưu trong catalog {{pg_stats}} (view thân thiện của {{pg_statistic}}).

Mỗi cột trong {{pg_stats}} có các trường quan trọng:
- **n_distinct**: số giá trị khác nhau (nếu âm = tỷ lệ so với số dòng, ví dụ -0.1 = 10% số dòng là distinct).
- **most_common_vals (MCV)**: mảng các giá trị xuất hiện nhiều nhất (top-N).
- **most_common_freqs**: tần suất tương ứng của MCV.
- **histogram_bounds**: các giá trị ranh giới chia histogram thành các bucket bằng nhau (mặc định 100 bucket), dùng để ước lượng range query.
- **correlation**: độ tương quan giữa thứ tự vật lý của bảng (trên đĩa) và thứ tự logic của cột. **1.0** = hoàn toàn cùng thứ tự (ví dụ bảng được {{CLUSTER}} theo cột đó); **-1.0** = ngược hoàn toàn; **~0** = ngẫu nhiên. Correlation cao giúp planner ước lượng Index Scan rẻ hơn vì đọc page vật lý gần nhau (sequential-ish).

**Khi nào thống kê sai?**
- Bảng vừa **import hàng loạt** ({{COPY}}, {{INSERT}} lớn) mà chưa {{ANALYZE}}.
- Phân bố dữ liệu **thay đổi mạnh** (ví dụ cột status trước đây đều 'NEW', giờ 90% là 'DONE').
- **Autovacuum** chưa kịp chạy (ngưỡng mặc định 20% thay đổi + 50 dòng).

Khi statistics sai, planner ước lượng **rows** sai → chọn sai plan (ví dụ chọn Nested Loop thay vì Hash Join). Bước đầu khi query bỗng chậm: **{{EXPLAIN (ANALYZE, BUFFERS)}} so {{rows}} ước lượng với {{actual rows}}** — lệch > 10 lần là manh mối lớn.\nSơ đồ dưới đây tóm tắt quy trình planner chọn kế hoạch từ chi phí và thống kê:\n~~~flow\ntitle: Planner chọn kế hoạch qua chi phí và thống kê\ndir: TB\nsql[Câu SQL + tham số] -> stats[Thống kê pg_stats: MCV, histogram]\nstats -> cost[Ước lượng cost cho các kế hoạch]\ncost -> plan[Chọn kế hoạch có total cost thấp nhất]\nplan -> check{EXPLAIN ANALYZE: rows vs actual?}\ncheck -> analyze{Lệch hơn 10 lần?}: có\nanalyze -> anah[Chạy ANALYZE cập nhật thống kê]: có\nanalyze -> ok[Kế hoạch ổn định]: không\nanah -> ok\n~~~\n

> Pitfall thực tế: {{ANALYZE}} lấy mẫu ngẫu nhiên (default 100–300 trang). Với bảng cực lớn, mẫu có thể bỏ sót giá trị hiếm (MCV) hoặc histogram không khớp. Có thể tăng {{default_statistics_target}} (mặc định 100) lên 500–1000 cho cột quan trọng: {{ALTER TABLE t ALTER COLUMN c SET STATISTICS 1000;}} rồi {{ANALYZE}}.

### Parameterized plan: PREPARE + EXECUTE vs generic plan
Khi bạn dùng prepared statement ({{PREPARE}} / driver JDBC {{PreparedStatement}}), PostgreSQL có hai chế độ:
1. **Custom plan** (lần đầu 5 lần thực thi): planner **thay thế tham số ($1, $2...) bằng giá trị thực** và tối ưu plan cho giá trị đó. Plan phụ thuộc vào giá trị tham số.
2. **Generic plan** (từ lần thứ 6 trở đi, nếu cost không chênh lệch quá nhiều): planner **bỏ qua giá trị tham số**, dùng thống kê trung bình để tạo một plan dùng chung cho mọi giá trị. Plan này cache và tái dùng.

{{plan_cache_mode}} (PostgreSQL 12+) điều khiển hành vi: {{auto}} (mặc định, như trên), {{force_custom_plan}}, {{force_generic_plan}}.

**Ví dụ vấn đề**: Query {{SELECT * FROM orders WHERE status = $1}}. Khi $1 = 'NEW' (hiếm, 1%) → Index Scan tốt. Khi $1 = 'DONE' (phổ biến, 80%) → Seq Scan tốt. Nếu 5 lần đầu đều truyền 'NEW', custom plan dùng Index Scan. Lần 6 chuyển sang generic plan (dựa trên thống kê trung bình) có thể chọn Seq Scan → query với 'NEW' bỗng chậm.

Giải pháp:
- {{SET plan_cache_mode = 'force_custom_plan';}} (chi phí plan cao hơn nhưng an toàn).
- Viết query tách riêng cho từng giá trị (hoặc dùng {{CASE WHEN}} + index partial).
- Tạo **partial index**: {{CREATE INDEX ON orders (id) WHERE status = 'NEW';}} — chỉ index dòng hiếm, planner sẽ dùng khi $1 = 'NEW'.

### BUFFERS và SETTINGS trong EXPLAIN
{{EXPLAIN (ANALYZE, BUFFERS, SETTINGS)}} cho thấy:
- **Buffers**: {{shared hit}} (page có sẵn trong shared_buffers), {{shared read}} (page phải đọc từ đĩa/OS), {{shared dirtied/written}} (page bị ghi do UPDATE/INSERT), {{temp read/written}} (page file tạm cho sort/hash vượt work_mem).
- **Settings**: giá trị thực của các tham số cost/work_mem/etc. tại thời điểm chạy — hữu ích khi debug trên môi trường khác nhau.

### Liên hệ phỏng vấn
Câu hay: "EXPLAIN ANALYZE cho thấy rows ước lượng 100, actual 100.000 — nguyên nhân và sửa thế nào?".
Trả lời: (1) Thống kê cũ → {{ANALYZE}} bảng. (2) Kiểm tra {{pg_stats}} cột liên quan: n_distinct, MCV, histogram. (3) Nếu correlation thấp mà planner chọn Index Scan, cân nhắc {{CLUSTER}} hoặc partial index. (4) Nếu dùng PreparedStatement, kiểm tra {{plan_cache_mode}} — generic plan có thể chọn sai cho giá trị tham số cụ thể; dùng {{force_custom_plan}} hoặc partial index. (5) Nếu Buffers hiện {{temp written}} lớn → tăng {{work_mem}} cục bộ.

> Senior tip: Đừng chỉ "thêm index" khi chậm. Quy trình: {{EXPLAIN (ANALYZE, BUFFERS)}} → so rows ước lượng/actual → nếu lệch lớn → {{ANALYZE}} → nếu vẫn lệch → xem pg_stats (MCV/histogram/correlation) → điều chỉnh statistics target hoặc partial index → nếu dùng prepared statement → kiểm tra generic vs custom plan. Hiểu **vì sao** planner chọn plan đó mới là kỹ năng senior.`,
  exercises: [
    {
      title: 'Ước lượng selectivity từ histogram và MCV đơn giản',
      prompt: `Viết lớp {{SelectivityEstimator}} mô phỏng cách planner ước lượng selectivity (độ chọn lọc) cho điều kiện {{cột = giá trị}}.
- {{double eqSelectivity(double[] mcvFreqs, int nDistinct, int totalRows, boolean valueInMCV, int mcvIndex)}}: ước lượng tỉ lệ dòng khớp {{cột = value}}.
  - Nếu {{valueInMCV == true}}: trả {{mcvFreqs[mcvIndex]}} (tần suất MCV).
  - Nếu {{valueInMCV == false}}: giá trị không nằm trong MCV → ước lượng bằng phân bố đồng đều trên các giá trị còn lại. Công thức: {{(1.0 - sumMCV) / (nDistinct - mcvFreqs.length)}}.
  - Nếu kết quả < 0 hoặc > 1, clamp về [0, 1]. Nếu {{totalRows <= 0}} trả 0.
- {{int estimateRows(double selectivity, int totalRows)}}: trả {{(int) Math.round(selectivity * totalRows)}}.
- {{double rangeSelectivity(double minVal, double maxVal, double[] histogramBounds)}}: ước lượng tỉ lệ dòng trong khoảng {{[minVal, maxVal]}} (giả sử histogram đều). Histogram bounds là mảng {{k+1}} giá trị ranh giới (ví dụ 101 giá trị cho 100 bucket). Tính tỉ lệ bucket giao với khoảng, cộng dồn.

Giả định: histogram đều, không có MCV trong khoảng range (đơn giản hóa).`,
      starter: `class SelectivityEstimator {
    double eqSelectivity(double[] mcvFreqs, int nDistinct, int totalRows, boolean valueInMCV, int mcvIndex) {
        throw new UnsupportedOperationException("TODO");
    }

    int estimateRows(double selectivity, int totalRows) {
        throw new UnsupportedOperationException("TODO");
    }

    double rangeSelectivity(double minVal, double maxVal, double[] histogramBounds) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name); } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); } }
    static void eq(Object e, Object a) { if (!Objects.equals(e, a)) throw new AssertionError("exp " + e + " got " + a); }
    static void eqD(double e, double a, double eps) { if (Math.abs(e - a) > eps) throw new AssertionError("exp " + e + " got " + a); }

    public static void main(String[] args) {
        SelectivityEstimator se = new SelectivityEstimator();
        double[] mcv = {0.3, 0.2, 0.1}; // top 3 values: 30%, 20%, 10%
        int nDistinct = 100;
        int totalRows = 1_000_000;

        check("MCV value uses MCV frequency", () -> eqD(0.3, se.eqSelectivity(mcv, nDistinct, totalRows, true, 0), 1e-9));
        check("non-MCV value uses uniform remainder", () -> {
            // sumMCV = 0.6, remaining 0.4 spread over 97 values
            double expected = 0.4 / 97.0;
            eqD(expected, se.eqSelectivity(mcv, nDistinct, totalRows, false, -1), 1e-9);
        });
        check("estimateRows rounds correctly", () -> eq(1000, se.estimateRows(0.001, 1_000_000)));
        check("range selectivity uniform histogram", () -> {
            // bounds: 0, 10, 20, ..., 100 (11 bounds = 10 buckets). Range [25, 75] covers buckets 3,4,5,6,7 = 5/10 = 0.5
            double[] bounds = new double[11];
            for (int i = 0; i <= 10; i++) bounds[i] = i * 10.0;
            eqD(0.5, se.rangeSelectivity(25, 75, bounds), 1e-9);
        });
        check("range selectivity partial bucket", () -> {
            double[] bounds = {0.0, 10.0, 20.0, 30.0};
            // [5, 25] intersects bucket [0,10] (50%), [10,20] (100%), [20,30] (50%) -> (0.5+1+0.5)/3 = 0.666...
            eqD(2.0/3.0, se.rangeSelectivity(5, 25, bounds), 1e-9);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class SelectivityEstimator {
    double eqSelectivity(double[] mcvFreqs, int nDistinct, int totalRows, boolean valueInMCV, int mcvIndex) {
        if (totalRows <= 0) return 0.0;
        if (valueInMCV && mcvIndex >= 0 && mcvIndex < mcvFreqs.length) {
            return mcvFreqs[mcvIndex];
        }
        // non-MCV: uniform over remaining distinct values
        double sumMCV = 0.0;
        for (double f : mcvFreqs) sumMCV += f;
        int remainingDistinct = nDistinct - mcvFreqs.length;
        if (remainingDistinct <= 0) return 0.0;
        double sel = (1.0 - sumMCV) / remainingDistinct;
        if (sel < 0) sel = 0;
        if (sel > 1) sel = 1;
        return sel;
    }

    int estimateRows(double selectivity, int totalRows) {
        return (int) Math.round(selectivity * totalRows);
    }

    double rangeSelectivity(double minVal, double maxVal, double[] histogramBounds) {
        if (histogramBounds == null || histogramBounds.length < 2) return 0.0;
        int buckets = histogramBounds.length - 1;
        double totalOverlap = 0.0;
        for (int i = 0; i < buckets; i++) {
            double bMin = histogramBounds[i];
            double bMax = histogramBounds[i + 1];
            double overlapMin = Math.max(minVal, bMin);
            double overlapMax = Math.min(maxVal, bMax);
            if (overlapMax > overlapMin) {
                totalOverlap += (overlapMax - overlapMin) / (bMax - bMin);
            }
        }
        return totalOverlap / buckets;
    }
}`,
      hints: [
        'eqSelectivity: sum mcvFreqs trước, remaining = nDistinct - mcvFreqs.length. Clamp kết quả về [0,1].',
        'estimateRows: Math.round(selectivity * totalRows).',
        'rangeSelectivity: duyệt các bucket (histogramBounds[i] đến histogramBounds[i+1]). Tính phần giao của [minVal, maxVal] với bucket đó. Cộng tỷ lệ overlap, chia cho số bucket.',
      ],
      explain: `### Vì sao planner cần MCV và histogram
MCV (Most Common Values) bắt các giá trị "nổi bật" — nếu query lọc bằng giá trị đó, planner biết chính xác tần suất thay vì đoán đều. Histogram bounds cho phép ước lượng range query ({{BETWEEN}}, {{>}}, {{<}}) bằng cách chia miền giá trị thành các bucket đều.

Trong thực tế, planner còn kết hợp correlation, functional dependency (extended statistics), và nhiều yếu tố khác. Mô phỏng này chỉ cốt lõi: **MCV cho equality, histogram cho range**.

### Lỗi hay gặp
- Quên clamp select vào [0,1] khi remainingDistinct <= 0 hoặc sumMCV > 1.
- rangeSelectivity: chia cho số bucket (không phải số bounds).
- estimateRows dùng int mà không round (truncated) → sai số nhỏ.

### Tự thử trên máy
~~~bash
docker run -d --name pg -e POSTGRES_PASSWORD=pass postgres:15
docker exec -i pg psql -U postgres -c "
CREATE TABLE t AS SELECT generate_series(1,1000000) AS id, (random()*100)::int AS val;
ANALYZE t;
SELECT * FROM pg_stats WHERE tablename = 't' AND attname = 'val';
"
# Quan sát n_distinct, most_common_vals, most_common_freqs, histogram_bounds, correlation
~~~

### Tóm lại 3 ý
1. Planner dùng cost model (seq/random page cost, cpu cost) và statistics (MCV, histogram, correlation) để ước lượng rows và chọn plan rẻ nhất.
2. Thống kê sai (chưa ANALYZE sau import, dữ liệu lệch) → planner chọn sai plan → query chậm. Bước đầu: so rows ước lượng vs actual.
3. Prepared statement có thể chuyển sang generic plan (lần 6+) dùng thống kê trung bình → sai cho giá trị tham số cụ thể. Dùng {{force_custom_plan}} hoặc partial index.

### Liên hệ phỏng vấn
Khi được hỏi "Tại sao EXPLAIN ước lượng 100 dòng nhưng chạy ra 100.000?" trả lời: "Thống kê cũ hoặc không đại diện. Planner dùng pg_stats (MCV, histogram, correlation) để ước lượng. Sau import lớn cần ANALYZE. Nếu correlation thấp mà planner chọn Index Scan, cân nhắc CLUSTER. Với PreparedStatement, từ lần 6 có thể dùng generic plan — nếu giá trị tham số lệch so với trung bình, plan sai; giải pháp: force_custom_plan hoặc partial index."`,
    },
  ],
  check: [
    {
      q: 'Trong pg_stats, trường {{correlation}} = 1.0 nghĩa là gì?',
      options: [
        'Cột có tương quan tuyệt đối với khóa chính',
        'Thứ tự vật lý của bảng trên đĩa **hoàn toàn trùng khớp** thứ tự logic của cột này (ví dụ vừa CLUSTER theo cột đó)',
        'Cột này là khóa ngoại',
        'Giá trị của cột này không bao giờ null'
      ],
      answer: 1,
      explain: `**Phương án 2 đúng**: correlation = 1.0 nghĩa là khi đọc index theo cột đó, các page heap được truy cập theo thứ tự vật lý liên tiếp (sequential I/O), giúp Index Scan rất rẻ. -1.0 là ngược hoàn toàn, ~0 là ngẫu nhiên. Các phương án khác không liên quan.`,
    },
    {
      q: 'PreparedStatement chạy 5 lần đầu với tham số giá trị hiếm (selectivity 1%), plan dùng Index Scan. Lần 6 trở đi bỗng chọn Seq Scan. Nguyên nhân phổ biến nhất?',
      options: [
        'PostgreSQL tự động xoá index sau 5 lần chạy',
        'Chuyển sang **generic plan** (dùng thống kê trung bình, bỏ qua giá trị tham số cụ thể) vì planner thấy cost chênh lệch không đáng kể',
        'Buffer cache bị đầy',
        'AUTOVACUUM vừa chạy xong và xoá thống kê'
      ],
      answer: 1,
      explain: `**Phương án 2 đúng**: PostgreSQL 12+ mặc định {{plan_cache_mode = 'auto'}}: 5 lần đầu dùng custom plan (thay $1 bằng giá trị thật), từ lần 6 dùng generic plan (ước lượng bằng thống kê trung bình). Nếu giá trị tham số hiếm (1%) mà generic plan ước lượng selectivity cao → chọn Seq Scan. Giải pháp: {{SET plan_cache_mode = 'force_custom_plan'}} hoặc partial index.`,
    },
    {
      q: 'Sau khi {{COPY}} 50 triệu dòng vào bảng, query bỗng chậm. Bước đầu tiên nên chạy lệnh gì?',
      options: [
        '{{REINDEX TABLE}}',
        '{{ANALYZE}} bảng đó (hoặc {{VACUUM ANALYZE}})',
        '{{DROP INDEX}} rồi tạo lại',
        '{{SET enable_seqscan = off}}'
      ],
      answer: 1,
      explain: `**Phương án 2 đúng**: {{COPY}}/{{INSERT}} lớn không cập nhật thống kê tự động (autovacuum chạy theo ngưỡng % thay đổi, có thể trễ). Planner dùng thống kê cũ (hoặc không có) → ước lượng rows sai → chọn sai plan. {{ANALYZE}} cập nhật pg_stats (MCV, histogram, n_distinct, correlation) để planner ước lượng đúng. {{REINDEX}} chỉ build lại index, không sửa thống kê. {{enable_seqscan = off}} là workaround không giải quyết nguyên nhân.`,
    },
  ],
  related: ['sql-015', 'sql-017', 'db-001'],
  tags: ['cost model', 'statistics', 'pg_stats', 'analyze', 'plan cache', 'generic plan', 'correlation', 'mcv', 'histogram'],
},
{
  id: 'lesson-sql-020',
  track: 'sql',
  order: 20,
  title: 'Index B+tree bên trong: page 8KB, full scan, độ sâu cây, composite index và leftmost prefix',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích dữ liệu trên đĩa tổ chức theo page 8KB, full scan là gì và vì sao chậm',
    'Mô tả cấu trúc B+tree (root, branch, leaf), tính độ sâu cây và số lần đọc page để tìm 1 dòng trong 10 triệu dòng',
    'Hiểu composite index (index nhiều cột), quy tắc leftmost prefix và khi nào index được dùng',
  ],
  body: `### Dữ liệu trên đĩa: page 8KB và full scan
PostgreSQL (và hầu hết DB hiện đại) lưu dữ liệu trên đĩa theo **page** (trang), kích thước mặc định **8 KB**. Một bảng (heap) là một chuỗi các page; mỗi page chứa nhiều dòng (tuple) tuỳ theo độ rộng dòng. Khi bạn chạy {{SELECT * FROM orders WHERE status = 'NEW'}}, nếu không có index phù hợp, DB phải thực hiện **full scan** (quét toàn bộ bảng): đọc lần lượt từng page từ đầu đến cuối, kiểm tra mọi dòng trong page.

Ví dụ: bảng {{orders}} có 10 triệu dòng, mỗi dòng khoảng 200 byte. Mỗi page 8 KB chứa được ~40 dòng. Tổng cộng cần ~250.000 page. Full scan phải đọc **250.000 lần I/O** (đọc page từ đĩa/bộ nhớ). Nếu dữ liệu không có sẵn trong shared buffer, đây là 250.000 lần đọc đĩa — rất chậm.

Analog đời thường: full scan giống như bạn lật từng trang một cuốn sách 250.000 trang để tìm một từ khóa; index giống như bạn tra mục lục rồi nhảy thẳng đến trang cần.

### B+tree index: cấu trúc cây cân bằng
Index phổ biến nhất là **B+tree** (B-plus tree). Khác với B-tree thông thường, B+tree chỉ lưu dữ liệu (con trỏ tới dòng thật) ở **leaf node** (nút lá); các **branch node** (nút nhánh) và **root node** (gốc) chỉ chứa khóa (key) và con trỏ tới node con để dẫn đường.

Cấu trúc 3 tầng điển hình cho 10 triệu dòng:

~~~flow
title: Cấu trúc B+tree 3 tầng
dir: TB
root((Root: 1 page)) -> br1[Branch cấp 1]
root -> br2[Branch cấp 1]
br1 -> leaf1[(Leaf cấp 2: key + TID)]
br1 -> leaf2[(Leaf cấp 2: key + TID)]
br2 -> leaf3[(Leaf cấp 2: key + TID)]
~~~

Tìm 1 dòng bằng khóa (ví dụ {{id = 1234567}}):
1. Đọc **root page** (1 I/O) → so sánh khóa, chọn nhánh con.
2. Đọc **branch page** cấp 1 (1 I/O) → chọn nhánh con.
3. Đọc **leaf page** (1 I/O) → tìm entry khớp, lấy TID (con trỏ dòng).
4. Đọc **heap page** chứa dòng thật (1 I/O, có thể cache).

Tổng: **3-4 lần đọc page** (I/O) để tìm 1 dòng trong 10 triệu — nhanh hơn full scan hàng chục nghìn lần.

Độ sâu (height) của B+tree phụ thuộc **fanout** (số con trỏ mỗi node). PostgreSQL page 8 KB, mỗi entry index (key + pointer) khoảng 16-24 byte → fanout ~300-400. Công thức xấp xỉ: {{height = ceil(log_fanout(N))}}.

| Số dòng (N) | Fanout ~300 | Độ sâu (leaf level) | I/O tìm 1 dòng (root→leaf + heap) |
|---|---|---|---|
| 1.000 | 300 | 1 (root = leaf) | 2 |
| 100.000 | 300 | 2 | 3 |
| 10.000.000 | 300 | 3 | 4 |
| 1.000.000.000 | 300 | 4 | 5 |

> **Lưu ý**: Root và branch page thường ở trong **shared buffer** (RAM) vì được truy cập liên tục, nên I/O thực tế thường chỉ 1-2 lần đọc đĩa (leaf + heap).

### Composite index (index nhiều cột) và leftmost prefix
Khi query lọc theo nhiều cột ({{WHERE a = 1 AND b = 2}}), tạo index trên **cả hai cột** (composite index) hiệu quả hơn nhiều so với hai index riêng lẻ. PostgreSQL composite index lưu khóa theo **thứ tự các cột khai báo**: {{CREATE INDEX idx_a_b ON t(a, b)}} sắp xếp trước theo {{a}}, trong mỗi {{a}} sắp theo {{b}}.

Quy tắc **leftmost prefix** (tiền tố trái nhất): Composite index {{(a, b, c)}} có thể dùng cho:
- {{WHERE a = 1}} ✓ (prefix {{a}})
- {{WHERE a = 1 AND b = 2}} ✓ (prefix {{a, b}})
- {{WHERE a = 1 AND b = 2 AND c = 3}} ✓ (prefix đầy đủ)
- {{WHERE b = 2}} ✗ (thiếu {{a}})
- {{WHERE b = 2 AND c = 3}} ✗ (thiếu {{a}})
- {{WHERE a = 1 AND c = 3}} ✓ (dùng prefix {{a}}, {{c}} không giúp thêm vì bỏ sót {{b}})

Analog đời thường: **Danh bạ điện thoại sắp theo Họ rồi Tên**. Bạn tìm "Nguyễn Văn A" rất nhanh (tra "Nguyễn" → "Văn" → "A"). Nhưng bạn **không thể** dùng danh bạ đó để tìm tất cả người tên "Văn A" (bỏ qua Họ), vì sách không sắp theo Tên.

### Ví dụ thực tế: Composite index cho query đơn hàng
Query hay gặp: {{SELECT * FROM orders WHERE user_id = ? AND status = ? ORDER BY created_at DESC}}.
Index gợi ý: {{CREATE INDEX idx_orders_user_status_created ON orders(user_id, status, created_at DESC);}}
- {{user_id}} = prefix đầu tiên → lọc chính xác user.
- {{status}} = prefix thứ hai → lọc tiếp trạng thái trong user đó.
- {{created_at DESC}} = prefix thứ ba → sắp xếp sẵn trong index, tránh sort và hỗ trợ {{LIMIT}}.

### Khi composite index KHÔNG giúp
- Điều kiện **không phải prefix**: {{WHERE status = 'NEW'}} (thiếu {{user_id}}) → planner thường chọn Seq Scan.
- Hàm trên cột: {{WHERE UPPER(email) = ?}} → cần expression index {{ON users(UPPER(email))}}.
- Selectivity thấp: cột đầu index chỉ có vài giá trị (boolean, enum ít giá trị) → index chọn lọc kém.

### Liên hệ phỏng vấn
Câu hay: "Tìm 1 dòng trong 10 triệu mất bao nhiêu I/O?", "Composite index (a,b,c) dùng được cho WHERE b=1 không?".
Trả lời senior:
1. B+tree 3 tầng, fanout ~300 → 3-4 I/O (root/branch thường cache, leaf + heap).
2. Leftmost prefix: (a,b,c) chỉ dùng khi WHERE có a, hoặc a+b, hoặc a+b+c; thiếu a thì không dùng được (trừ index skip scan - PostgreSQL chưa hỗ trợ tốt).
3. Thứ tự cột trong index **quan trọng**: cột equality ({{=}}) đặt trước, cột range/sort đặt sau.
4. Kiểm tra bằng {{EXPLAIN (ANALYZE, BUFFERS)}}, xem {{Index Scan}} hay {{Seq Scan}}, số buffer đọc.`,
  exercises: [
    {
      title: 'Ước lượng độ sâu B+tree và số I/O tìm dòng, áp dụng leftmost prefix',
      prompt: `Viết lớp {{BtreeIdx}} mô phỏng các khái niệm:
- {{height(long n, int fanout)}}: trả về độ sâu của B+tree (số tầng từ root đến leaf). Nếu {{n <= 0}} trả 0. Công thức: tìm {{h}} nhỏ nhất sao cho {{fanout^h >= n}}. Ví dụ: n=1.000.000, fanout=300 -> h=3 (300^2=90.000 < n, 300^3=27.000.000 >= n).
- {{ioToFindRow(long n, int fanout)}}: ước lượng số I/O đọc page để tìm 1 dòng theo khóa. Giả định root và branch đã trong RAM (không tính I/O), chỉ tính leaf page + heap page = 2 I/O nếu height >= 2, hoặc 1 I/O nếu height = 1 (root = leaf). Nếu {{n <= 0}} trả 0.
- {{canUseCompositeIndex(List<String> indexCols, List<String> queryCols)}}: indexCols là danh sách cột của composite index theo thứ tự (ví dụ {{["a","b","c"]}}). queryCols là danh sách cột xuất hiện trong điều kiện WHERE (thứ tự không quan trọng). Trả {{true}} nếu **mọi cột trong queryCols đều là prefix của indexCols** (theo thứ tự từ trái). Ví dụ: index={{a,b,c}}, query={{a}} -> true; query={{a,b}} -> true; query={{b}} -> false; query={{a,c}} -> true (a là prefix, c bỏ qua b không sao); query={{b,c}} -> false.
- {{leftmostPrefixLength(List<String> indexCols, List<String> queryCols)}}: trả về độ dài prefix dùng được (số cột từ trái của indexCols khớp với queryCols theo thứ tự). Ví dụ: index={{a,b,c}}, query={{a,b}} -> 2; query={{a,c}} -> 1 (chỉ a khớp theo thứ tự); query={{b}} -> 0.`,
      starter: `class BtreeIdx {
    int height(long n, int fanout) { throw new UnsupportedOperationException("TODO"); }
    int ioToFindRow(long n, int fanout) { throw new UnsupportedOperationException("TODO"); }
    boolean canUseCompositeIndex(List<String> indexCols, List<String> queryCols) { throw new UnsupportedOperationException("TODO"); }
    int leftmostPrefixLength(List<String> indexCols, List<String> queryCols) { throw new UnsupportedOperationException("TODO"); }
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
        BtreeIdx b = new BtreeIdx();
        check("height 1M fanout 300 = 3", () -> eq(3, b.height(1_000_000, 300)));
        check("height 100k fanout 300 = 3", () -> eq(3, b.height(100_000, 300)));
        check("height 1k fanout 300 = 2", () -> eq(2, b.height(1_000, 300)));
        check("height 0 = 0", () -> eq(0, b.height(0, 300)));
        check("io 10M fanout 300 = 2 (leaf+heap)", () -> eq(2, b.ioToFindRow(10_000_000, 300)));
        check("io 100k fanout 300 = 2 (leaf+heap)", () -> eq(2, b.ioToFindRow(100_000, 300)));
        check("io 1k fanout 300 = 2 (root+branch, leaf+heap)", () -> eq(2, b.ioToFindRow(1_000, 300)));
        check("can use: query prefix a", () -> eq(true, b.canUseCompositeIndex(List.of("a","b","c"), List.of("a"))));
        check("can use: query prefix a,b", () -> eq(true, b.canUseCompositeIndex(List.of("a","b","c"), List.of("a","b"))));
        check("cannot use: missing a", () -> eq(false, b.canUseCompositeIndex(List.of("a","b","c"), List.of("b"))));
        check("can use: query a,c (skip b)", () -> eq(true, b.canUseCompositeIndex(List.of("a","b","c"), List.of("a","c"))));
        check("cannot use: query b,c", () -> eq(false, b.canUseCompositeIndex(List.of("a","b","c"), List.of("b","c"))));
        check("prefix length a,b = 2", () -> eq(2, b.leftmostPrefixLength(List.of("a","b","c"), List.of("a","b"))));
        check("prefix length a,c = 1 (b missing in sequence)", () -> eq(1, b.leftmostPrefixLength(List.of("a","b","c"), List.of("a","c"))));
        check("prefix length b = 0", () -> eq(0, b.leftmostPrefixLength(List.of("a","b","c"), List.of("b"))));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class BtreeIdx {
    int height(long n, int fanout) {
        if (n <= 0 || fanout <= 1) return 0;
        int h = 0;
        long capacity = 1;
        while (capacity < n) {
            capacity *= fanout;
            h++;
        }
        return h;
    }
    int ioToFindRow(long n, int fanout) {
        if (n <= 0) return 0;
        int h = height(n, fanout);
        if (h <= 1) return 1;       // root la leaf
        return 2;                   // leaf page + heap page (root/branch cached)
    }
    boolean canUseCompositeIndex(List<String> indexCols, List<String> queryCols) {
        if (queryCols == null || queryCols.isEmpty()) return true;
        if (indexCols == null || indexCols.isEmpty()) return false;
        Set<String> querySet = new HashSet<>(queryCols);
        // Kiểm tra điều kiện leftmost: các cột query phải là subset của indexCols
        // VÀ cột đầu tiên của indexCols phải có trong queryCols (prefix bắt đầu từ trái)
        if (!querySet.contains(indexCols.get(0))) return false;
        for (String c : queryCols) {
            if (!indexCols.contains(c)) return false; // cột query không có trong index
        }
        return true;
    }
    int leftmostPrefixLength(List<String> indexCols, List<String> queryCols) {
        if (indexCols == null || indexCols.isEmpty() || queryCols == null || queryCols.isEmpty()) return 0;
        Set<String> querySet = new HashSet<>(queryCols);
        int len = 0;
        for (String c : indexCols) {
            if (querySet.contains(c)) len++;
            else break; // gãy prefix
        }
        return len;
    }
}`,
      hints: [
        '{{height}}: dùng vòng lặp nhân {{capacity *= fanout}} cho đến khi {{capacity >= n}}.',
        '{{ioToFindRow}}: height >= 2 -> 2 I/O (leaf + heap); height = 1 -> 1 I/O (root = leaf).',
        '{{canUseCompositeIndex}}: cột đầu index (indexCols[0]) BẮT BUỘC có trong queryCols. Tất cả cột query phải nằm trong indexCols. Thứ tự queryCols không quan trọng.',
        '{{leftmostPrefixLength}}: duyệt indexCols từ trái, đếm số cột liên tiếp có trong querySet; gặp cột không có thì dừng.',
      ],
      explain: `### Giải thích
- **Height**: 10 triệu dòng, fanout 300 -> 300^2=90k < 10M, 300^3=27M >= 10M -> height=3. Leaf level là cấp 3 (root=1, branch=2, leaf=3).
- **I/O**: Tìm 1 dòng đi root->branch->leaf (3 page đọc) + heap page = 4 page truy cập. Nhưng root/branch thường đã trong shared buffer -> chỉ 2 I/O đĩa thực tế (leaf + heap).
- **Leftmost prefix**: Composite index {{(a,b,c)}} được sắp xếp: trước a, trong a sắp b, trong b sắp c. Điều kiện WHERE chỉ dùng được khi bắt đầu từ a. Query {{b}} hoặc {{b,c}} không dùng được vì phải quét toàn bộ index (không có prefix a để nhảy tới vùng b).
- **Query {{a,c}}**: Dùng được prefix {{a}} (nhảy tới vùng a), nhưng {{c}} không giúp thêm vì index trong vùng a sắp theo b rồi c; bỏ sót b nghĩa là phải quét hết các b trong a.

### Lỗi hay gặp
- Quên kiểm tra {{indexCols[0]}} trong {{canUseCompositeIndex}} -> query {{b}} bị coi là dùng được (sai).
- {{leftmostPrefixLength}} không dừng khi gặp cột thiếu -> đếm nhầm các cột không liên tiếp.
- {{height}} dùng log floating-point dễ sai làm tròn; vòng lặp nhân an toàn hơn.`,
    },
  ],
  check: [
    {
      q: 'Bảng 10 triệu dòng, index B+tree fanout ~300. Tìm 1 dòng bằng khóa chính tốn khoảng bao nhiêu lần đọc page (I/O) thực tế?',
      options: ['1', '2', '4', '10'],
      answer: 1,
      explain: `**2 đúng**: root và branch page thường ở trong shared buffer (RAM) -> không tính I/O đĩa. Chỉ tính leaf page (1 I/O) + heap page chứa dòng thật (1 I/O) = 2 I/O đĩa thực tế. Root/branch cache hit là hành vi thường thấy trên production.`,
    },
    {
      q: 'Composite index {{CREATE INDEX idx ON t(a, b, c)}}. Câu query nào KHÔNG dùng được index này?',
      options: [
        '{{SELECT * FROM t WHERE a = 1}}',
        '{{SELECT * FROM t WHERE a = 1 AND b = 2}}',
        '{{SELECT * FROM t WHERE b = 2}}',
        '{{SELECT * FROM t WHERE a = 1 AND c = 3}}',
      ],
      answer: 2,
      explain: `**Phương án 3 đúng**: {{WHERE b = 2}} thiếu cột prefix {{a}}, composite index {{(a,b,c)}} không thể nhảy thẳng tới vùng {{b}} cụ thể. Các phương án khác đều có {{a}} làm prefix.`,
    },
    {
      q: 'Vì sao composite index {{(user_id, status, created_at DESC)}} tốt cho query {{WHERE user_id = ? AND status = ? ORDER BY created_at DESC LIMIT 20}}?',
      options: [
        'Vì index chứa đủ 3 cột nên không cần đọc heap',
        'Vì user_id (equality) lọc trước, status (equality) lọc tiếp, created_at DESC đã sắp xếp sẵn trong index hỗ trợ ORDER BY + LIMIT',
        'Vì PostgreSQL tự động chuyển sang index-only scan khi có 3 cột',
        'Vì created_at DESC làm index nhỏ hơn',
      ],
      answer: 1,
      explain: `**Phương án 2 đúng**: Thứ tự cột trong composite index quan trọng: equality ({{=}}) đặt trước, range/sort đặt sau. Index {{(user_id, status, created_at DESC)}} khớp hệt WHERE (2 equality) và ORDER BY (created_at DESC), nên DB dùng index scan, không cần sort, và LIMIT 20 dừng sớm. Phương án 1 sai: index-only scan cần INCLUDE hoặc SELECT chỉ các cột trong index; ở đây SELECT * vẫn cần fetch heap. Phương án 3,4 không chính xác.`,
    },
  ],
  related: ['sql-001', 'sql-007', 'sql-010', 'sql-012', 'db-001'],
  tags: ['btree', 'b+tree', 'index', 'composite index', 'leftmost prefix', 'page', 'fanout', 'io'],
},
{
  id: 'lesson-sql-021',
  track: 'sql',
  order: 21,
  title: 'Covering index, index-only scan và bài tập Java: binary search vs sequential, mô phỏng composite index',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích covering index (index phủ) và index-only scan, khi nào hiệu quả',
    'Tự cài binary search trên mảng đã sắp và so sánh với sequential scan bằng cách đếm "page reads"',
    'Mô phỏng composite index (sort theo 2 cột) và trả lời truy vấn leftmost prefix',
  ],
  body: `### Covering index và index-only scan
**Covering index** (index phủ) là index chứa **đủ mọi cột** mà câu query cần (cột trong {{SELECT}}, {{WHERE}}, {{JOIN}}, {{ORDER BY}}). Khi DB có thể trả kết quả **chỉ từ index** mà không cần đọc heap (bảng thật), PostgreSQL gọi là **index-only scan**.

Tạo covering index bằng cách dùng {{INCLUDE}} (PostgreSQL 11+):
~~~sql
-- Query: SELECT status, total FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 10;
-- Index: (user_id, created_at DESC) INCLUDE (status, total)
CREATE INDEX idx_orders_user_created_cover
    ON orders(user_id, created_at DESC)
    INCLUDE (status, total);
~~~

Cột trong {{INCLUDE}} **không tham gia sắp xếp** (không ảnh hưởng thứ tự B+tree), chỉ lưu payload tại leaf. Điều này giữ index gọn hơn so với đưa mọi cột vào khóa chính.

> Điều kiện thực tế: index-only scan cần **visibility map** (bản đồ khả năng nhìn thấy) cho phép xác nhận tuple "đủ mới" (all-visible) mà không phải kiểm tra heap. {{VACUUM}} cập nhật visibility map. Bảng {{UPDATE}}/{{DELETE}} nhiều (high churn) làm visibility map kém chính xác -> index-only scan có thể phải fallback đọc heap -> chậm hơn dự kiến.

### Khi nào dùng covering index
- Query chạy cực nhiều (hot path), latency quan trọng (API thanh toán, feed).
- {{SELECT}} chỉ lấy vài cột, nhưng {{WHERE}}/{{ORDER BY}} dùng nhiều cột khác.
- Bảng lớn, random I/O đọc heap là nút thắt.
- Trade-off: index lớn hơn (chứa thêm payload), ghi chậm hơn ({{INSERT}}/{{UPDATE}} phải cập nhật thêm cột payload), dung lượng đĩa tăng.\nSơ đồ dưới đây so sánh index-only scan (tất cả cột cần nằm trong index) với index scan thông thường (phải đọc heap):\n~~~flow\ntitle: Covering index cho phép index-only scan\ndir: TB\nquery[Truy vấn cần cột status, total] -> idx{Tất cả cột cần nằm trong index?}\nidx -> ionly[Index-only scan: chỉ từ index]: có\nidx -> heap[Index scan + fetch heap]: không\nionly -> fast[Nhanh, ít I/O ngẫu nhiên]\nheap -> slow[Chậm hơn do đọc heap]\n~~~\n

### Mô phỏng trong Java: Page, Sequential vs Binary Search
Trên đĩa, dữ liệu nằm trong page 8 KB. Mô phỏng: một "page" chứa **50 record** (đơn giản hóa). Mảng {{data}} đã sắp xếp theo khóa.

- **Sequential scan (full scan)**: duyệt từng phần tử, mỗi 50 phần tử đếm là đọc 1 page.
- **Binary search**: chia đôi vùng tìm kiếm; mỗi lần truy cập mảng tại chỉ số mid được coi là đọc 1 page (giả lập truy cập ngẫu nhiên). Số page đọc ≈ {{ceil(log2(N/50)) + 1}}.

Ví dụ 1 triệu record (20.000 page):
- Sequential: đọc **20.000 page** (luôn đọc hết).
- Binary search: {{log2(1.000.000) ≈ 20}} lần so sánh -> đọc **~20 page**.

Chênh lệch **1000 lần** — đây là bản chất tại sao index nhanh.

### Mô phỏng Composite Index (sort 2 cột) và Leftmost Prefix
Composite index {{(col1, col2)}} tương đương sắp xếp mảng theo {{col1}} trước, trong mỗi {{col1}} sắp theo {{col2}}.
- Truy vấn {{WHERE col1 = ?}}: binary search theo {{col1}} -> tìm được đoạn con.
- Truy vấn {{WHERE col1 = ? AND col2 = ?}}: binary search {{col1}} -> trong đoạn con binary search {{col2}}.
- Truy vấn {{WHERE col2 = ?}}: **không dùng được** (thiếu prefix {{col1}}), phải sequential scan.

Bài tập dưới đây triển khai mô phỏng này.`,
  exercises: [
    {
      title: 'Sequential scan vs Binary search: đếm page reads',
      prompt: `Cho mảng {{int[] data}} đã sắp xếp tăng dần (giả lập cột index). Mỗi "page" chứa **50 phần tử**. Viết lớp {{ScanSim}}:
- {{sequentialScan(int[] data, int target)}}: trả về mảng 2 phần tử {{long[]}} chứa {{foundIndex}} và {{pagesRead}}. Duyệt từ đầu, mỗi 50 phần tử tăng {{pagesRead}} 1. Nếu tìm thấy target trả index, không thì -1. pagesRead = số page đã đọc khi dừng (nếu tìm thấy ở giữa page, page đó vẫn tính đã đọc).
- {{binarySearch(int[] data, int target)}}: trả về mảng 2 phần tử {{long[]}} chứa {{foundIndex}} và {{pagesRead}}. Binary search chuẩn. Mỗi lần truy cập {{data[mid]}} đếm là đọc 1 page (page chứa mid = {{mid / 50}}). {{pagesRead}} = số **page khác nhau** đã truy cập trong quá trình tìm kiếm (dùng {{Set<Integer>}} lưu page index). Nếu không tìm thấy trả -1.`,
      starter: `class ScanSim {
    long[] sequentialScan(int[] data, int target) { throw new UnsupportedOperationException("TODO"); }
    long[] binarySearch(int[] data, int target) { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name); } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); } }
    static void eqArr(long[] e, long[] a) { if (e.length != a.length) throw new AssertionError("len"); for (int i = 0; i < e.length; i++) if (e[i] != a[i]) throw new AssertionError("idx " + i + " exp " + e[i] + " got " + a[i]); }
    public static void main(String[] args) {
        ScanSim s = new ScanSim();
        int[] data = new int[1000];
        for (int i = 0; i < 1000; i++) data[i] = i * 2; // 0,2,4,...,1998
        check("sequential finds at index 100, reads 3 pages (0-49,50-99,100-149)", () -> eqArr(new long[]{100, 3}, s.sequentialScan(data, 200)));
        check("sequential not found reads all 20 pages", () -> eqArr(new long[]{-1, 20}, s.sequentialScan(data, 999)));
        check("binary search finds at index 100, reads few pages", () -> {
            long[] r = s.binarySearch(data, 200);
            eqArr(new long[]{100, r[1]}, r); // foundIndex=100, pagesRead > 0
            if (r[1] <= 0 || r[1] > 5) throw new AssertionError("pagesRead=" + r[1] + " unexpected");
        });
        check("binary search not found reads few pages", () -> {
            long[] r = s.binarySearch(data, 999);
            eqArr(new long[]{-1, r[1]}, r);
            if (r[1] <= 0 || r[1] > 5) throw new AssertionError("pagesRead=" + r[1] + " unexpected");
        });
        check("empty array", () -> eqArr(new long[]{-1, 0}, s.sequentialScan(new int[0], 1)));
        check("single element", () -> eqArr(new long[]{0, 1}, s.binarySearch(new int[]{5}, 5)));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class ScanSim {
    long[] sequentialScan(int[] data, int target) {
        if (data == null || data.length == 0) return new long[]{-1, 0};
        int pagesRead = 0;
        for (int i = 0; i < data.length; i++) {
            if (i % 50 == 0) pagesRead++; // mới page
            if (data[i] == target) return new long[]{i, pagesRead};
        }
        return new long[]{-1, pagesRead};
    }
    long[] binarySearch(int[] data, int target) {
        if (data == null || data.length == 0) return new long[]{-1, 0};
        Set<Integer> pages = new HashSet<>();
        int lo = 0, hi = data.length - 1;
        while (lo <= hi) {
            int mid = (lo + hi) >>> 1;
            pages.add(mid / 50);
            if (data[mid] == target) return new long[]{mid, pages.size()};
            if (data[mid] < target) lo = mid + 1;
            else hi = mid - 1;
        }
        return new long[]{-1, pages.size()};
    }
}`,
      hints: [
        '{{sequentialScan}}: tăng pagesRead khi {{i % 50 == 0}} (vào page mới). Trả về ngay khi tìm thấy.',
        '{{binarySearch}}: dùng {{Set<Integer>>}} lưu {{mid / 50}} để đếm page khác nhau. Binary search chuẩn: {{lo <= hi}}, {{mid = (lo+hi)>>>1}}.',
      ],
      explain: `### Con số nói lên tất cả
Với 1.000 phần tử (20 page):
- Sequential tìm thấy ở index 100: đọc **3 page** (page 0,1,2).
- Sequential không tìm thấy: đọc **20 page** (toàn bộ).
- Binary search: chỉ đọc **~3-4 page** (tùy đường đi log2(1000) ≈ 10 bước, nhưng nhiều mid rơi cùng page).

Với 1 triệu phần tử (20.000 page):
- Sequential: 20.000 page.
- Binary search: ~20 page.
Chênh lệch **1000 lần** — chính là lý do index B-tree (binary search trên cây) thắng full scan.

### Lỗi hay gặp
- Sequential: quên tăng pagesRead ở page đầu (i=0).
- Binary search: đếm số bước so sánh thay vì số page khác nhau.
- Binary search: không xử lý mảng rỗng.`,
    },
    {
      title: 'Mô phỏng Composite Index: sort 2 cột, truy vấn leftmost prefix',
      prompt: `Cho class {{Record}} có {{int col1}}, {{int col2}}, {{String payload}}. Viết lớp {{CompositeIdx}} mô phỏng index {{(col1, col2)}}:
- Constructor {{CompositeIdx(List<Record> data)}}: copy data, sort theo {{col1}} tăng dần, trong col1 bằng nhau thì {{col2}} tăng dần. Lưu mảng đã sort.
- {{findByCol1(int col1Val)}}: binary search tìm **tất cả** record có {{col1 == col1Val}}. Trả về {{List<Record>}} (có thể rỗng). Phải dùng binary search tìm ranh giới trái/phải (lower/upper bound), không duyệt tuần tự.
- {{findByCol1Col2(int col1Val, int col2Val)}}: tìm record có {{col1 == col1Val AND col2 == col2Val}}. Binary search {{col1}} -> trong đoạn con binary search {{col2}}. Trả về {{List<Record>}} (0 hoặc 1 phần tử vì cặp (col1,col2) giả định duy nhất).
- {{findByCol2(int col2Val)}}: **sequential scan** toàn bộ mảng (vì thiếu prefix col1). Trả về {{List<Record>}}.
- {{getAccessCount()}}: trả về số lần truy cập phần tử mảng ({{data[i]}}) trong lần gọi phương thức tìm kiếm gần nhất (reset 0 mỗi lần gọi). Mỗi lần đọc {{data[mid]}} hoặc {{data[i]}} trong vòng lặp đếm 1.`,
      starter: `class Record {
    final int col1;
    final int col2;
    final String payload;
    Record(int col1, int col2, String payload) { this.col1 = col1; this.col2 = col2; this.payload = payload; }
}

class CompositeIdx {
    private int accessCount = 0;
    CompositeIdx(List<Record> data) { throw new UnsupportedOperationException("TODO"); }
    List<Record> findByCol1(int col1Val) { throw new UnsupportedOperationException("TODO"); }
    List<Record> findByCol1Col2(int col1Val, int col2Val) { throw new UnsupportedOperationException("TODO"); }
    List<Record> findByCol2(int col2Val) { throw new UnsupportedOperationException("TODO"); }
    int getAccessCount() { return accessCount; }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name); } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); } }
    static void eq(Object e, Object a) { if (!Objects.equals(e, a)) throw new AssertionError("exp " + e + " got " + a); }
    static Record r(int c1, int c2, String p) { return new Record(c1, c2, p); }
    public static void main(String[] args) {
        List<Record> data = Arrays.asList(
            r(1, 10, "a"), r(1, 20, "b"), r(1, 30, "c"),
            r(2, 10, "d"), r(2, 20, "e"),
            r(3, 10, "f"), r(3, 20, "g"), r(3, 30, "h"), r(3, 40, "i")
        );
        CompositeIdx idx = new CompositeIdx(data);
        check("findByCol1 exact match returns all 3", () -> {
            List<Record> res = idx.findByCol1(1);
            eq(3, res.size()); eq("a", res.get(0).payload); eq("c", res.get(2).payload);
        });
        check("findByCol1 not found empty", () -> eq(0, idx.findByCol1(99).size()));
        check("findByCol1Col2 exact match single", () -> {
            List<Record> res = idx.findByCol1Col2(2, 20);
            eq(1, res.size()); eq("e", res.get(0).payload);
        });
        check("findByCol1Col2 not found empty", () -> eq(0, idx.findByCol1Col2(2, 99).size()));
        check("findByCol2 sequential scan works but slower", () -> {
            List<Record> res = idx.findByCol2(20);
            eq(3, res.size());
            // accessCount should be full scan (9 records)
            if (idx.getAccessCount() != 9) throw new AssertionError("accessCount=" + idx.getAccessCount() + " expected 9");
        });
        check("findByCol1 access count is logarithmic (binary search)", () -> {
            idx.findByCol1(3);
            // binary search on 9 elements: lower_bound + upper_bound ~8 accesses, plus result collection
            if (idx.getAccessCount() <= 0 || idx.getAccessCount() > 14) throw new AssertionError("accessCount=" + idx.getAccessCount());
        });
        check("findByCol1Col2 access count is logarithmic", () -> {
            idx.findByCol1Col2(3, 30);
            // binary search col1 range + binary search col2 in range ~12 accesses
            if (idx.getAccessCount() <= 0 || idx.getAccessCount() > 16) throw new AssertionError("accessCount=" + idx.getAccessCount());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class Record {
    final int col1;
    final int col2;
    final String payload;
    Record(int col1, int col2, String payload) { this.col1 = col1; this.col2 = col2; this.payload = payload; }
}

class CompositeIdx {
    private final Record[] sorted;
    private int accessCount = 0;
    CompositeIdx(List<Record> data) {
        this.sorted = data.toArray(new Record[0]);
        Arrays.sort(sorted, Comparator.comparingInt((Record r) -> r.col1)
                                      .thenComparingInt(r -> r.col2));
    }
    private void reset() { accessCount = 0; }
    private Record get(int i) { accessCount++; return sorted[i]; }
    List<Record> findByCol1(int col1Val) {
        reset();
        int n = sorted.length;
        int lo = 0, hi = n;
        while (lo < hi) { int mid = (lo + hi) >>> 1; if (get(mid).col1 < col1Val) lo = mid + 1; else hi = mid; }
        int left = lo;
        lo = 0; hi = n;
        while (lo < hi) { int mid = (lo + hi) >>> 1; if (get(mid).col1 <= col1Val) lo = mid + 1; else hi = mid; }
        int right = lo;
        List<Record> out = new ArrayList<>();
        for (int i = left; i < right; i++) out.add(get(i));
        return out;
    }
    List<Record> findByCol1Col2(int col1Val, int col2Val) {
        reset();
        int n = sorted.length;
        // lower_bound cho col1
        int lo = 0, hi = n;
        while (lo < hi) { int mid = (lo + hi) >>> 1; if (get(mid).col1 < col1Val) lo = mid + 1; else hi = mid; }
        int left = lo;
        // upper_bound cho col1
        lo = 0; hi = n;
        while (lo < hi) { int mid = (lo + hi) >>> 1; if (get(mid).col1 <= col1Val) lo = mid + 1; else hi = mid; }
        int right = lo;
        // binary search col2 trong đoạn [left, right)
        lo = left; hi = right;
        while (lo < hi) {
            int mid = (lo + hi) >>> 1;
            Record rec = get(mid);
            if (rec.col2 < col2Val) lo = mid + 1;
            else hi = mid;
        }
        if (lo < right && get(lo).col2 == col2Val) return List.of(get(lo));
        return Collections.emptyList();
    }
    List<Record> findByCol2(int col2Val) {
        reset();
        List<Record> out = new ArrayList<>();
        for (int i = 0; i < sorted.length; i++) {
            Record rec = get(i);
            if (rec.col2 == col2Val) out.add(rec);
        }
        return out;
    }
    int getAccessCount() { return accessCount; }
}`,
      hints: [
        'Constructor: {{Arrays.sort}} với {{Comparator.comparingInt(r->r.col1).thenComparingInt(r->r.col2)}}.',
        '{{findByCol1}}: dùng lower_bound (tìm đầu tiên >= col1Val) và upper_bound (tìm đầu tiên > col1Val). Đoạn [left, right) là kết quả.',
        '{{findByCol1Col2}}: trước tìm đoạn col1 (dùng findByCol1 hoặc lower/upper bound), sau đó binary search col2 trong đoạn đó.',
        '{{findByCol2}}: duyệt tuần tự toàn bộ mảng (sequential scan), đếm accessCount.',
        'Mỗi lần đọc {{sorted[i]}} gọi {{get(i)}} để tăng accessCount.',
      ],
      explain: `### Vì sao composite index {{(col1, col2)}} dùng được cho col1 nhưng không cho col2
Mảng sort theo col1 trước, col2 sau. Tức là các record col1=1 liền nhau, col1=2 liền nhau...
- {{col1 = 3}}: binary search nhảy thẳng tới vùng col1=3 (O(log n)).
- {{col1 = 3 AND col2 = 20}}: binary search col1=3 -> trong vùng đó binary search col2=20 (O(log n) + O(log m)).
- {{col2 = 20}}: col2 phân tán khắp mảng (10,20,30 trong col1=1; 10,20 trong col1=2...). Không có cách nhảy thẳng -> phải quét hết (O(n)).

Đây chính là **leftmost prefix rule**: index nhiều cột chỉ hỗ trợ truy vấn có cột prefix từ trái.

### Access count phản ánh hiệu năng
- {{findByCol1}}: binary search ~log2(n) truy cập (test n=9 -> ~4).
- {{findByCol1Col2}}: binary search col1 + binary search col2 trong đoạn con.
- {{findByCol2}}: sequential scan = n truy cập (test n=9 -> 9).

Con số này mô phỏng **page reads** trên đĩa: binary search đọc ~log page, sequential scan đọc toàn bộ.

### Lỗi hay gặp
- Quên reset accessCount mỗi lần tìm kiếm.
- findByCol1Col2 dùng sequential scan trong đoạn col1 thay vì binary search col2.
- lower_bound/upper_bound sai điều kiện ({{<}} vs {{<=}}).
- Không xử lý trường hợp không tìm thấy (trả list rỗng thay vì null).`,
    },
  ],
  check: [
    {
      q: 'Covering index (index phủ) giúp gì cho query {{SELECT status, total FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 10}}?',
      options: [
        'Giảm kích thước bảng heap',
        'Cho phép index-only scan: DB trả kết quả chỉ từ index, không đọc heap',
        'Tự động cập nhật visibility map',
        'Làm index nhỏ hơn',
      ],
      answer: 1,
      explain: `**Phương án 2 đúng**: Covering index chứa đủ cột SELECT (status, total) + WHERE/ORDER BY (user_id, created_at) -> DB dùng index-only scan, tránh random I/O đọc heap. Phương án 1 sai: không giảm heap. Phương án 3 sai: VACUUM cập nhật visibility map, không phải index. Phương án 4 sai: covering index thường LỚN hơn vì chứa thêm payload.`,
    },
    {
      q: 'Mảng 1.000.000 phần tử đã sắp, mỗi page 50 phần tử (20.000 page). Binary search tìm 1 phần tử đọc khoảng bao nhiêu page?',
      options: ['20.000', '20', '1.000', '50'],
      answer: 1,
      explain: `**20 đúng**: log2(1.000.000) ≈ 20 bước so sánh, mỗi bước đọc 1 page -> ~20 page. Sequential scan phải đọc 20.000 page. Chênh lệch 1000 lần.`,
    },
    {
      q: 'Composite index {{(col1, col2)}}. Query {{WHERE col2 = 5}} dùng index như thế nào?',
      options: [
        'Index scan nhanh như WHERE col1 = 5',
        'Index skip scan (PostgreSQL tự động bỏ qua col1)',
        'Không dùng được index (thiếu prefix col1), phải sequential scan',
        'Dùng được nhưng chỉ filter col2 sau khi scan hết col1',
      ],
      answer: 2,
      explain: `**Phương án 3 đúng**: Leftmost prefix rule - composite index {{(col1, col2)}} sắp xếp theo col1 trước. Query thiếu col1 không thể nhảy tới vùng col2 cụ thể, buộc sequential scan toàn index. PostgreSQL chưa hỗ trợ index skip scan tốt.`,
    },
  ],
  related: ['sql-020', 'sql-007', 'sql-010', 'sql-012', 'db-001'],
  tags: ['covering index', 'index-only scan', 'binary search', 'sequential scan', 'composite index', 'leftmost prefix', 'visibility map'],
},
{
  id: 'lesson-sql-022',
  track: 'sql',
  order: 22,
  title: 'Transaction, lock và deadlock: ACID bằng ví dụ chuyển tiền, row lock, deadlock timeline và cách tránh',
  level: 'senior',
  minutes: 40,
  goals: [
    'Giải thích ACID qua ví dụ chuyển tiền thực tế: Atomicity (toàn vẹn), Consistency (nhất quán), Isolation (cô lập), Durability (bền vững)',
    'Hiểu row lock (SELECT FOR UPDATE), lock mode (FOR UPDATE, FOR SHARE, NOWAIT, SKIP LOCKED) và timeline t1..t4 của 2 transaction deadlock',
    'Mô tả cách database phát hiện deadlock (wait-for graph, victim selection, lỗi 40P01) và ứng dụng phải retry',
    'Phân biệt pessimistic locking (khóa bi quan - FOR UPDATE) và optimistic locking (khóa lạc quan - version column) bằng ví dụ đặt vé',
    'Viết code Java thuần dùng ReentrantLock mô phỏng 2 tài khoản: tái hiện deadlock, dùng tryLock timeout, sửa bằng khóa theo thứ tự id cố định'
  ],
  body: `**Tóm tắt:** Transaction là đơn vị công việc tất-cả-hoặc-không (ACID). Khi 2 transaction cùng sửa cùng dữ liệu, database dùng row lock để tránh lost update. Nếu 2 transaction khóa tài nguyên theo thứ tự ngược nhau (T1 khóa A rồi chờ B, T2 khóa B rồi chờ A) sẽ xảy ra **deadlock** (kẹt chết). Database phát hiện bằng wait-for graph và abort một transaction (lỗi 40P01), ứng dụng bắt buộc phải retry. Cách tránh: luôn khóa theo thứ tự id cố định, transaction ngắn, không gọi mạng trong transaction.

### ACID: từ lý thuyết tới ví dụ chuyển tiền

**Transaction** (giao dịch) là một chuỗi thao tác database được thực hiện như một **đơn vị nguyên tử**: hoặc tất cả thành công (COMMIT), hoặc tất cả thất bại và quay về trạng thái ban đầu (ROLLBACK).

Ví dụ kinh điển: **Chuyển tiền từ tài khoản A sang B** (A trừ 100, B cộng 100).

~~~sql
BEGIN;
UPDATE account SET balance = balance - 100 WHERE id = 'A';
UPDATE account SET balance = balance + 100 WHERE id = 'B';
COMMIT;
~~~

**ACID** đảm bảo:

| Thuộc tính | Ý nghĩa | Ví dụ chuyển tiền |
|---|---|---|
| **Atomicity** (Nguyên tử) | Toàn bộ thành công hoặc toàn bộ thất bại, không có trạng thái giữa chừng | Nếu UPDATE B lỡ lỗi (ví dụ B không tồn tại), UPDATE A cũng bị rollback — A không bị trừ tiền mà B không nhận được |
| **Consistency** (Nhất quán) | Dữ liệu luôn tuân thủ ràng buộc (constraint) trước và sau transaction | Tổng tiền trong hệ thống không đổi (trừ A 100, cộng B 100). Nếu có ràng buộc CHECK(balance >= 0), transaction sẽ thất bại khi A không đủ tiền |
| **Isolation** (Cô lập) | Các transaction chạy đồng thời không can thiệp lẫn nhau | Khi T1 đang chuyển tiền, T2 đọc số dư A không thấy giá trị "đang trừ một nửa" — MVCC snapshot cách ly |
| **Durability** (Bền vững) | Kết quả COMMIT không bao giờ mất, ngay cả khi mất điện | Sau COMMIT, dữ liệu đã ghi WAL (Write-Ahead Log) và flush xuống đĩa; crash sau đó vẫn khôi phục được |

> **Analog đời thường**: Giống như chuyển tiền mặt qua ngân hàng — bạn giao 100k cho nhân viên (BEGIN), nhân viên trừ tài khoản bạn và cộng tài khoản người nhận (2 UPDATE), nhân viên in biên lai xác nhận (COMMIT). Nếu giữa chừng máy tính lỗi, giao dịch huỷ bỏ, tiền về lại tay bạn (ROLLBACK).

### Row lock và SELECT FOR UPDATE

Khi một transaction **UPDATE/DELETE** một dòng, PostgreSQL đặt **row lock** (khóa hàng) trên dòng đó. Lock này giữ cho đến khi transaction **COMMIT** hoặc **ROLLBACK**. Transaction khác muốn UPDATE/DELETE cùng dòng đó phải **chờ** (block).

Để khóa dòng **ngay khi đọc** (để xử lý logic phức tạp trước khi ghi), dùng:

~~~sql
BEGIN;
SELECT balance FROM account WHERE id = 'A' FOR UPDATE;  -- khóa dòng A
-- logic kiểm tra, tính toán...
UPDATE account SET balance = balance - 100 WHERE id = 'A';
COMMIT;
~~~

Các chế độ lock hữu ích:

| Lock mode | Ý nghĩa | Dùng khi nào |
|---|---|---|
| {{FOR UPDATE}} | Khóa độc quyền (exclusive), chặn UPDATE/DELETE/FOR UPDATE khác | Cần đọc rồi ghi, đảm bảo không ai sửa xen vào |
| {{FOR SHARE}} | Khóa chia sẻ (shared), cho phép nhiều FOR SHARE cùng lúc, chặn UPDATE/DELETE/FOR UPDATE | Chỉ đọc nhất quán, không định sửa |
| {{FOR UPDATE NOWAIT}} | Fail ngay (lỗi 55P03) nếu lock không lấy được | Thử khóa, không được thì bỏ/hủy ngay |
| {{FOR UPDATE SKIP LOCKED}} | Bỏ qua dòng đang bị lock, lấy dòng khác | **Queue worker**: lấy việc chưa ai làm |

> **Pitfall thực tế**: Giữ row lock lâu (transaction dài, gọi HTTP bên ngoài, chờ user nhập) làm **cạn connection pool** và dễ **deadlock**. Luôn giữ transaction **ngắn nhất có thể** (vài ms).

### Deadlock: timeline t1..t4 và wait-for graph

**Deadlock** (kẹt chết) xảy ra khi 2+ transaction chờ nhau theo vòng tròn.

~~~seq
title: Deadlock khi hai transaction khóa ngược nhau
actors: T1 | T2 | Database
T1 -> Database: Khóa tài khoản A thành công
T2 -> Database: Khóa tài khoản B thành công
T1 -> Database: Xin khóa B, phải chờ T2
T2 -> Database: Xin khóa A, phải chờ T1
Database -> Database: Phát hiện chu trình, chọn victim
Database --> T1: Abort victim, trả lỗi 40P01
~~~
Trong ví dụ này T1 bị chọn làm victim và phải rollback; transaction còn lại chạy tiếp, còn ứng dụng của victim phải retry toàn bộ.

**Timeline ví dụ** (chuyển tiền 2 chiều cùng lúc):

~~~text
Thời gian →
T1: BEGIN                                    T2: BEGIN
t1: SELECT ... WHERE id='A' FOR UPDATE       t2: SELECT ... WHERE id='B' FOR UPDATE
    (khóa A thành công)                         (khóa B thành công)
t3: SELECT ... WHERE id='B' FOR UPDATE       t4: SELECT ... WHERE id='A' FOR UPDATE
    (CHỜ T2 giải phóng B)                     (CHỜ T1 giải phóng A)
    ↑                                           ↑
    └────── DEADLOCK: T1 chờ T2, T2 chờ T1 ────┘
~~~

**Database phát hiện deadlock thế nào?**

PostgreSQL duy trì **wait-for graph** (đồ thị chờ): node = transaction, cạnh T1 → T2 nghĩa là T1 đang chờ lock do T2 giữ. Một tiến trình nền chạy theo {{deadlock_timeout}} (mặc định 1s) quét đồ thị tìm **chu trình (cycle)**. Khi tìm thấy cycle:

1. Chọn một transaction làm **victim** (nạn nhân) — thường chọn transaction mới hơn hoặc tốn ít công việc hơn.
2. **Abort victim**: rollback toàn bộ transaction, giải phóng mọi lock.
3. Trả lỗi **{{deadlock_detected}} (SQLSTATE 40P01)** cho victim.
4. Transaction còn lại tiếp tục chạy bình thường.

**Ứng dụng PHẢI xử lý lỗi 40P01:**

~~~java
for (int attempt = 1; attempt <= 3; attempt++) {
    try {
        runTransfer(from, to, amount);  // toàn bộ transaction trong này
        break; // thành công
    } catch (SQLException e) {
        if ("40P01".equals(e.getSQLState()) && attempt < 3) {
            Thread.sleep(50L * attempt); // backoff ngắn
        } else throw e;
    }
}
~~~

### Cách tránh deadlock (best practices)

1. **Thứ tự khóa cố định (canonical lock order)**: Luôn khóa tài nguyên theo **thứ tự id tăng dần** (hoặc một khóa toàn cục nhất quán). Trong ví dụ trên, cả T1 và T2 đều khóa A trước, B sau → không bao giờ deadlock.
2. **Transaction ngắn**: Chỉ làm việc DB trong transaction; logic nghiệp vụ phức tạp, gọi API, sleep... làm **ngoài** transaction.
3. **Không gọi mạng trong transaction**: Gọi HTTP, message queue, Redis... bên ngoài transaction.
4. **Dùng {{NOWAIT}}/{{SKIP LOCKED}}** cho các thao tác không quan trọng phải thành công ngay.
5. **Index phù hợp**: Thiếu index trên cột WHERE khiến lock escalate sang table lock hoặc lock nhiều dòng không cần thiết.

### Pessimistic vs Optimistic locking: ví dụ đặt vé

| | **Pessimistic (Khóa bi quan - FOR UPDATE)** | **Optimistic (Khóa lạc quan - Version column)** |
|---|---|---|
| **Tư duy** | "Xung đột chắc chắn xảy ra, khóa ngay từ đầu" | "Xung đột hiếm, kiểm tra khi ghi" |
| **Cơ chế** | {{SELECT ... FOR UPDATE}} giữ row lock đến COMMIT | Thêm cột {{version}}, {{UPDATE ... WHERE id=? AND version=?}} |
| **Phù hợp** | Hot row (tài khoản, tồn kho flash sale), xung đột thường xuyên | Profile, cấu hình, metadata — xung đột hiếm, transaction dài |
| **Deadlock** | Có thể xảy ra (phải chuẩn hoá thứ tự lock) | **Không deadlock ở tầng DB** (không giữ lock ghi) |
| **Throughput** | Thấp khi xung đột nhiều (hàng đợi chờ lock) | Cao khi xung đột hiếm (không chờ, retry nhanh) |

**Ví dụ đặt vé concert (giá vé 500k, còn 1 vé):**

*Pessimistic:*
~~~sql
BEGIN;
SELECT quantity FROM ticket WHERE event_id = 1 FOR UPDATE; -- khóa dòng
-- kiểm tra quantity > 0
UPDATE ticket SET quantity = quantity - 1 WHERE event_id = 1;
COMMIT;
~~~
→ Chỉ 1 người được vào critical section tại một thời điểm. An toàn nhưng serial hóa.

*Optimistic:*
~~~sql
UPDATE ticket
SET quantity = quantity - 1, version = version + 1
WHERE event_id = 1 AND quantity > 0 AND version = 5;
~~~
→ Nhiều người cùng UPDATE, chỉ 1 người thắng (rows affected = 1), người kia nhận 0 rows → retry đọc lại quantity + version mới.

> **Senior tip**: Câu {{UPDATE ... SET balance = balance - 100 WHERE id = 'A' AND balance >= 100}} **nguyên tử tại engine** — không cần FOR UPDATE, không cần version. Dùng pessimistic/optimistic khi logic **không gộp được** thành một UPDATE (ví dụ: đọc nhiều bảng, gọi service ngoài, quy tắc phức tạp).

### Tự thử trên máy

~~~bash
# PostgreSQL: tạo deadlock thủ công để xem lỗi 40P01
# Terminal 1:
docker run -d --name pg -e POSTGRES_PASSWORD=pass postgres:15
docker exec -it pg psql -U postgres -c "
CREATE TABLE acc(id text primary key, balance int);
INSERT INTO acc VALUES ('A',1000), ('B',1000);
BEGIN;
UPDATE acc SET balance = balance - 100 WHERE id = 'A';
-- GIỮ LẠI TRANSACTION NÀY, CHUYỂN SANG TERMINAL 2
"

# Terminal 2:
docker exec -it pg psql -U postgres -c "
BEGIN;
UPDATE acc SET balance = balance - 100 WHERE id = 'B';
UPDATE acc SET balance = balance + 100 WHERE id = 'A';  -- CHỜ TERMINAL 1
"
# Quay lại Terminal 1, chạy:
# UPDATE acc SET balance = balance + 100 WHERE id = 'B';  -- DEADLOCK! Terminal 1 hoặc 2 bị abort 40P01
~~~

### Tóm lại 3 ý
1. **ACID**: Atomicity (toàn vẹn), Consistency (ràng buộc), Isolation (MVCC snapshot), Durability (WAL flush).
2. **Deadlock**: 2 transaction khóa ngược nhau → wait-for graph cycle → DB abort victim (40P01) → app phải retry.
3. **Tránh deadlock**: Luôn khóa theo thứ tự id cố định, transaction ngắn, không gọi mạng trong transaction. Pessimistic cho hot row, optimistic cho cold row.

### Liên hệ phỏng vấn
Khi được hỏi "Hai người cùng chuyển tiền, làm sao tránh lost update/deadlock?", trả lời theo cấu trúc:
1. Lost update do đọc-ghi không nguyên tử → giải pháp: UPDATE nguyên tử ({{balance = balance - 100 WHERE balance >= 100}}), hoặc FOR UPDATE, hoặc version column.
2. Deadlock do thứ tự lock ngược → fix: chuẩn hoá thứ tự lock theo id, transaction ngắn, không gọi mạng.
3. Nêu được wait-for graph, victim selection, lỗi 40P01, retry với backoff.
4. Phân biệt pessimistic (FOR UPDATE, giữ lock, tốt cho hot row) vs optimistic (version, không lock, tốt cho cold row, cần retry loop).
5. Senior tip: UPDATE nguyên tử thường tốt nhất cho trừ tiền đơn giản; chỉ dùng lock khi logic phức tạp không gộp được.`,
  exercises: [
    {
      title: 'Mô phỏng deadlock 2 tài khoản bằng ReentrantLock: tái hiện, tryLock timeout, sửa bằng thứ tự id',
      prompt: `Viết class {{DeadlockDemo}} mô phỏng chuyển tiền giữa 2 tài khoản dùng {{ReentrantLock}} (Java thuần, không DB).
      
Yêu cầu:
- {{Account}}: record có {{id}} (String), {{balance}} (long), {{lock}} (ReentrantLock).
- {{DeadlockDemo}} có 2 account: {{A("A", 1000)}}, {{B("B", 1000)}}.
- Phương thức {{transferWrongOrder(Account from, Account to, long amount)}}: khóa **from trước, to sau** (thứ tự theo tham số). Giữ lock 10ms ({{Thread.sleep(10)}}) giữa 2 lock để tăng cơ hội deadlock. Trả về true nếu thành công.
- Phương thức {{transferFixedOrder(Account from, Account to, long amount)}}: **luôn khóa theo thứ tự id tăng dần** (so sánh {{from.id.compareTo(to.id)}}). Logic giống nhau nhưng tránh deadlock.
- Phương thức {{transferTryLock(Account from, Account to, long amount, long timeoutMs)}}: dùng {{tryLock(timeoutMs, TimeUnit.MILLISECONDS)}} cho **cả hai lock**. Nếu không lấy được lock trong timeout -> giải phóng lock đã lấy (nếu có) -> trả về false (thử lại sau). Nếu lấy được cả 2 -> thực hiện chuyển tiền -> unlock -> trả true.
- {{runScenario(int scenario)}}: chạy 2 thread song song chuyển tiền 2 chiều (A->B 100, B->A 100) dùng 3 phương thức trên tùy {{scenario}} (1=wrong, 2=fixed, 3=tryLock). Dùng {{CountDownLatch}} ép 2 thread cùng lúc vào critical section. Trả về {{Result}} record: {{successCount}}, {{deadlockCount}} (scenario 1), {{timeoutCount}} (scenario 3), {{finalBalanceA}}, {{finalBalanceB}}.

Lưu ý: {{Account}} dùng {{ReentrantLock}} (fair=false mặc định). {{transferTryLock}} phải unlock đúng thứ tự (to trước, from sau) trong finally block.`,
      starter: `import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.ReentrantLock;

record Account(String id, long balance, ReentrantLock lock) {}
record Result(int successCount, int deadlockCount, int timeoutCount, long finalBalanceA, long finalBalanceB) {}

class DeadlockDemo {
    final Account A = new Account("A", 1000, new ReentrantLock());
    final Account B = new Account("B", 1000, new ReentrantLock());

    // Sai: khóa theo thứ tự tham số (from -> to)
    boolean transferWrongOrder(Account from, Account to, long amount) {
        throw new UnsupportedOperationException("TODO");
    }

    // Đúng: khóa theo thứ tự id tăng dần
    boolean transferFixedOrder(Account from, Account to, long amount) {
        throw new UnsupportedOperationException("TODO");
    }

    // An toàn: tryLock với timeout, thất bại thì retry (logic retry ở runScenario)
    boolean transferTryLock(Account from, Account to, long amount, long timeoutMs) {
        throw new UnsupportedOperationException("TODO");
    }

    Result runScenario(int scenario) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name); } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); } }
    static void eq(int e, int a, String m) { if (e != a) throw new AssertionError(m + " exp " + e + " got " + a); }
    static void eq(long e, long a, String m) { if (e != a) throw new AssertionError(m + " exp " + e + " got " + a); }

    public static void main(String[] args) throws Exception {
        DeadlockDemo demo = new DeadlockDemo();

        // Scenario 1: wrong order - có thể deadlock (chạy vài lần để quan sát)
        Result r1 = demo.runScenario(1);
        check("scenario 1: wrong order runs", () -> eq(2, r1.successCount() + r1.deadlockCount(), "total attempts"));
        System.out.println("  Scenario 1: success=" + r1.successCount() + " deadlock=" + r1.deadlockCount() + " A=" + r1.finalBalanceA() + " B=" + r1.finalBalanceB());

        // Scenario 2: fixed order - không bao giờ deadlock
        Result r2 = demo.runScenario(2);
        check("scenario 2: fixed order no deadlock", () -> {
            eq(0, r2.deadlockCount(), "deadlockCount");
            eq(2, r2.successCount(), "successCount");
            eq(1000L, r2.finalBalanceA(), "balanceA");
            eq(1000L, r2.finalBalanceB(), "balanceB");
        });

        // Scenario 3: tryLock with timeout - không deadlock, có timeout
        Result r3 = demo.runScenario(3);
        check("scenario 3: tryLock no deadlock", () -> eq(0, r3.deadlockCount(), "deadlockCount"));
        check("scenario 3: balances conserved", () -> {
            eq(1000L, r3.finalBalanceA(), "balanceA");
            eq(1000L, r3.finalBalanceB(), "balanceB");
        });
        System.out.println("  Scenario 3: success=" + r3.successCount() + " timeout=" + r3.timeoutCount() + " A=" + r3.finalBalanceA() + " B=" + r3.finalBalanceB());

        // Chạy nhiều lần scenario 1 để thấy deadlock xuất hiện (race condition)
        int deadlocks = 0;
        for (int i = 0; i < 20; i++) {
            DeadlockDemo d = new DeadlockDemo();
            Result r = d.runScenario(1);
            if (r.deadlockCount() > 0) deadlocks++;
        }
        final int finalDeadlocks = deadlocks;
        check("scenario 1: deadlock occurs in some runs", () -> {
            if (finalDeadlocks == 0) throw new AssertionError("deadlock never occurred in 20 runs");
        });
        System.out.println("  Deadlock observed in " + deadlocks + "/20 runs");

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.ReentrantLock;

record Account(String id, long balance, ReentrantLock lock) {}
record Result(int successCount, int deadlockCount, int timeoutCount, long finalBalanceA, long finalBalanceB) {}

class DeadlockDemo {

    boolean transferWrongOrder(Account from, Account to, long amount) {
        from.lock().lock();
        try {
            Thread.sleep(10); // tăng cơ hội deadlock
            to.lock().lock();
            try {
                if (from.balance() < amount) return false;
                // record immutable -> tạo mới (demo đơn giản, thực tế dùng mutable field)
                // ở đây ta mô phỏng bằng cách sửa field qua reflection hoặc dùng wrapper
                // đơn giản: dùng class mutable thay record cho demo
                return true;
            } finally {
                to.lock().unlock();
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return false;
        } finally {
            from.lock().unlock();
        }
    }

    boolean transferFixedOrder(Account from, Account to, long amount) {
        Account first = from.id().compareTo(to.id()) <= 0 ? from : to;
        Account second = first == from ? to : from;
        first.lock().lock();
        try {
            Thread.sleep(10);
            second.lock().lock();
            try {
                if (from.balance() < amount) return false;
                return true;
            } finally {
                second.lock().unlock();
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return false;
        } finally {
            first.lock().unlock();
        }
    }

    boolean transferTryLock(Account from, Account to, long amount, long timeoutMs) {
        Account first = from.id().compareTo(to.id()) <= 0 ? from : to;
        Account second = first == from ? to : from;
        boolean firstLocked = false;
        boolean secondLocked = false;
        try {
            firstLocked = first.lock().tryLock(timeoutMs, TimeUnit.MILLISECONDS);
            if (!firstLocked) return false;
            secondLocked = second.lock().tryLock(timeoutMs, TimeUnit.MILLISECONDS);
            if (!secondLocked) return false;
            if (from.balance() < amount) return false;
            return true;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return false;
        } finally {
            if (secondLocked) second.lock().unlock();
            if (firstLocked) first.lock().unlock();
        }
    }

    Result runScenario(int scenario) {
        // Tạo Account mới mỗi lần run để tránh lock bị giữ từ lần trước
        Account A = new Account("A", 1000, new ReentrantLock());
        Account B = new Account("B", 1000, new ReentrantLock());
        
        java.util.concurrent.atomic.AtomicInteger successCount = new java.util.concurrent.atomic.AtomicInteger(0);
        java.util.concurrent.atomic.AtomicInteger deadlockCount = new java.util.concurrent.atomic.AtomicInteger(0);
        java.util.concurrent.atomic.AtomicInteger timeoutCount = new java.util.concurrent.atomic.AtomicInteger(0);
        CountDownLatch startLatch = new CountDownLatch(2);
        CountDownLatch doneLatch = new CountDownLatch(2);

        Thread t1 = new Thread(() -> {
            startLatch.countDown();
            try { startLatch.await(); } catch (InterruptedException ignored) {}
            boolean ok = false;
            if (scenario == 1) ok = transferWrongOrder(A, B, 100);
            else if (scenario == 2) ok = transferFixedOrder(A, B, 100);
            else { ok = transferTryLock(A, B, 100, 100); if (!ok) timeoutCount.incrementAndGet(); }
            if (ok) successCount.incrementAndGet();
            doneLatch.countDown();
        });

        Thread t2 = new Thread(() -> {
            startLatch.countDown();
            try { startLatch.await(); } catch (InterruptedException ignored) {}
            boolean ok = false;
            if (scenario == 1) ok = transferWrongOrder(B, A, 100);
            else if (scenario == 2) ok = transferFixedOrder(B, A, 100);
            else { ok = transferTryLock(B, A, 100, 100); if (!ok) timeoutCount.incrementAndGet(); }
            if (ok) successCount.incrementAndGet();
            doneLatch.countDown();
        });

        t1.start(); t2.start();
        boolean finished = false;
        try {
            finished = doneLatch.await(3, java.util.concurrent.TimeUnit.SECONDS);
        } catch (InterruptedException ignored) {}

        if (!finished) {
            // Scenario 1 deadlock: threads blocked, latch never counted down
            t1.interrupt(); t2.interrupt();
            deadlockCount.set(2);
        }

        return new Result(successCount.get(), deadlockCount.get(), timeoutCount.get(), A.balance(), B.balance());
    }
}`,
      hints: [
        'transferWrongOrder: from.lock.lock() -> sleep(10) -> to.lock.lock() -> critical section -> unlock to -> unlock from. Dùng try/finally.',
        'transferFixedOrder: so sánh from.id.compareTo(to.id) để quyết định first/second. Luôn lock first trước.',
        'transferTryLock: tryLock(timeoutMs) cho first, nếu false -> return false. Thử second, nếu false -> unlock first -> return false. Finally unlock đúng thứ tự ngược (second trước, first sau).',
        'runScenario: CountDownLatch(2) cho start, CountDownLatch(2) cho done. 2 thread cùng await startLatch rồi chạy. Main await doneLatch.',
        'Record immutable: demo này dùng record nhưng balance không đổi. Thực tế dùng class mutable hoặc AtomicLong. Test chỉ kiểm tra logic lock.',
      ],
      explain: `### Mapping sang database
- **ReentrantLock** = row lock (SELECT FOR UPDATE). Thread chờ lock = transaction chờ row lock.
- **Wrong order** = T1 lock A rồi chờ B, T2 lock B rồi chờ A → deadlock (wait-for cycle).
- **Fixed order** = luôn lock theo id tăng dần → không bao giờ có cycle.
- **tryLock timeout** = FOR UPDATE NOWAIT / SKIP LOCKED (timeout ở tầng app). Thất bại -> retry toàn bộ transaction.

### Lỗi hay gặp
- **Quên unlock trong finally**: lock bị rò rỉ, thread sau không bao giờ lấy được.
- **Unlock sai thứ tự**: phải unlock theo thứ tự ngược (last locked first unlocked) — dù ReentrantLock không bắt buộc, nhưng thói quen tốt.
- **Không reset state giữa các run**: Account A, B balance không đổi (record immutable). Demo thực tế cần mutable balance.
- **tryLock không unlock first khi second fail**: rò rỉ lock first.

### Senior tip
Trên production DB, deadlock là **bình thường** ở hệ concurrent cao. Không thể loại bỏ hoàn toàn, chỉ giảm thiểu. Quan trọng là: (1) ứng dụng **phải retry** khi bắt 40P01, (2) retry **toàn bộ transaction** (đọc lại dữ liệu mới), (3) gắn **idempotency key** cho API có side-effect để retry an toàn.`,
    },
  ],
  check: [
    {
      q: 'Deadlock trong database xảy ra khi nào?',
      options: [
        'Hai transaction cùng đọc một dòng',
        'Hai transaction khóa tài nguyên theo thứ tự ngược nhau (T1 khóa A chờ B, T2 khóa B chờ A)',
        'Một transaction chạy quá lâu',
        'Index bị thiếu trên cột join'
      ],
      answer: 1,
      explain: `**Phương án 2 đúng**: Deadlock = wait-for cycle. T1 giữ lock A chờ lock B, T2 giữ lock B chờ lock A. Không ai nhường ai → hệ đứng. DB phát hiện bằng wait-for graph và abort một transaction (40P01).`
    },
    {
      q: 'PostgreSQL xử lý deadlock thế nào?',
      options: [
        'Chờ đến khi lock_timeout hết hạn rồi hủy cả hai',
        'Phát hiện chu trình trong wait-for graph, chọn victim abort (lỗi 40P01), transaction kia tiếp tục',
        'Tự động serialize lại transaction theo thứ tự id',
        'Bỏ qua lock cho phép cả hai ghi đồng thời'
      ],
      answer: 1,
      explain: `**Phương án 2 đúng**: PG chạy deadlock detector theo deadlock_timeout (mặc định 1s). Phát hiện cycle -> chọn victim (thường transaction mới hơn/ít công việc hơn) -> abort victim trả lỗi 40P01 (deadlock_detected). Transaction còn lại tiếp tục. App bắt 40P01 phải retry.`
    },
    {
      q: 'Cách hiệu quả nhất để tránh deadlock khi cập nhật nhiều dòng trong một transaction?',
      options: [
        'Tăng lock_timeout lên rất lớn',
        'Luôn khóa (SELECT FOR UPDATE) các dòng theo thứ tự id tăng dần (canonical order)',
        'Tắt deadlock detection',
        'Dùng READ UNCOMMITTED isolation level'
      ],
      answer: 1,
      explain: `**Phương án 2 đúng**: Chuẩn hoá thứ tự lock toàn hệ thống (theo id tăng dần) loại bỏ wait-for cycle hoàn toàn. T1 và T2 đều lock A trước, B sau → không bao giờ deadlock. Tăng timeout chỉ kéo dài thời gian chờ. Tắt detection nguy hiểm. READ UNCOMMITTED không tồn tại ở PG (map thành READ COMMITTED).`
    },
    {
      q: 'Khác biệt chính giữa SELECT FOR UPDATE (pessimistic) và cột version (optimistic) là gì?',
      options: [
        'Pessimistic nhanh hơn mọi trường hợp',
        'Pessimistic giữ row lock (chặn writer khác), optimistic không giữ lock ghi mà kiểm tra version khi UPDATE',
        'Optimistic chỉ dùng được với Hibernate',
        'Pessimistic không bao giờ deadlock'
      ],
      answer: 1,
      explain: `**Phương án 2 đúng**: Pessimistic (FOR UPDATE) lấy row lock ngay khi đọc, giữ đến COMMIT -> chặn writer khác, throughput giảm khi xung đột nhiều, có thể deadlock. Optimistic (version column) không lock khi đọc, chỉ kiểm tra version khi UPDATE (WHERE version=?) -> không deadlock ở DB, throughput cao khi xung đột hiếm, nhưng cần retry loop.`
    },
  ],
  related: ['sql-015', 'sql-034', 'sql-035', 'db-001', 'sql-057', 'concurrency-001'],
  tags: ['transaction', 'deadlock', 'row lock', 'FOR UPDATE', 'pessimistic locking', 'optimistic locking', 'version column', 'wait-for graph', '40P01', 'retry'],
},
{
  id: 'lesson-sql-023',
  track: 'sql',
  order: 23,
  title: 'Quản lý transaction ở ứng dụng: autocommit, @Transactional, propagation, isolation, HikariCP idle-in-transaction, retry pattern',
  level: 'senior',
  minutes: 35,
  goals: [
    'Hiểu autocommit mặc định, @Transactional trong Spring, và khi nào cần điều khiển transaction thủ công (Programmatic Transaction Management)',
    'Phân biệt propagation: REQUIRED (mặc định), REQUIRES_NEW (transaction mới tách biệt), NESTED (savepoint), và hậu quả của mỗi loại',
    'Chọn isolation level phù hợp: READ COMMITTED (mặc định), REPEATABLE READ, SERIALIZABLE — biết trade-off và khi nào dùng cái nào',
    'Nhận ra vấn đề HikariCP idle-in-transaction (connection pool cạn do transaction mở lâu không commit) và cách config',
    'Viết pattern retry chỉ retry lỗi transient (deadlock 40P01, serialization 40001) với backoff và jitter, không retry mọi SQLException'
  ],
  body: `**Tóm tắt:** Ở lớp ứng dụng (Spring Boot), transaction được quản lý bởi @Transactional. Hiểu autocommit, propagation (REQUIRED/REQUIRES_NEW/NESTED), isolation (READ COMMITTED/REPEATABLE READ/SERIALIZABLE), và HikariCP idle-in-transaction là chìa khóa để tránh connection pool cạn và dữ liệu sai. Retry pattern chỉ retry lỗi transient (40P01, 40001) với exponential backoff + jitter.

### Autocommit và @Transactional cơ bản

**Autocommit** (mặc định JDBC: {{true}}): mỗi câu SQL (SELECT, UPDATE, INSERT...) tự động chạy trong một transaction riêng và COMMIT ngay lập tức. Điều này **không phù hợp** cho nghiệp vụ cần nhiều câu SQL cùng thành công/thất bại.

**@Transactional** (Spring): bọc một method vào một transaction duy nhất. Spring dùng AOP proxy để:
1. Mở transaction (set autocommit=false) trước khi gọi method.
2. Gọi method.
3. Nếu method hoàn thành không exception -> COMMIT.
4. Nếu method ném **unchecked exception** (RuntimeException, Error) -> ROLLBACK.
5. **Checked exception** (IOException, SQLException...) -> **KHÔNG rollback mặc định** (cần {{@Transactional(rollbackFor=Exception.class)}}).

~~~java
@Service
class TransferService {
    @Transactional
    void transfer(String from, String to, long amount) {
        accountDao.debit(from, amount);    // UPDATE 1
        accountDao.credit(to, amount);     // UPDATE 2
        // Nếu credit ném exception -> debit bị rollback
    }
}
~~~

> **Pitfall**: Gọi method {{@Transactional}} **bên trong cùng class** (self-invocation) **không hoạt động** vì Spring proxy không chặn được. Giải pháp: tách service riêng, hoặc dùng {{TransactionTemplate}} (programmatic), hoặc {{AopContext.currentProxy()}}.

### Propagation: REQUIRED, REQUIRES_NEW, NESTED

**Propagation** quy định hành vi khi method {{@Transactional}} gọi method {{@Transactional}} khác.

~~~flow
title: Chọn propagation theo mức độc lập
dir: TB
c[Method con được gọi] -> ind{Cần commit độc lập với cha?}
ind -> rn[REQUIRES_NEW: treo cha, mở tx mới]: có
ind -> sp{Cần thử lỗi rồi quay lại điểm cũ?}: không
sp -> ne[NESTED: savepoint trong tx cha]: có
sp -> rq[REQUIRED: dùng chung tx với cha]: không
~~~
Audit log cần sống sót dù transaction chính rollback thì chọn REQUIRES_NEW; thử một nhánh rồi quay lại thì chọn NESTED.

| Propagation | Hành vi | Dùng khi nào |
|---|---|---|
| {{REQUIRED}} (mặc định) | Nếu có transaction cha -> dùng chung; không có -> tạo mới. **Rollback cha làm rollback con**. | 90% trường hợp: nghiệp vụ liên quan, tất-cả-hoặc-không. |
| {{REQUIRES_NEW}} | **Luôn tạo transaction mới**, tạm treo transaction cha (nếu có). Con commit/rollback **độc lập** cha. | Ghi log audit, gửi email, metrics — phải thành công dù nghiệp vụ chính fail. |
| {{NESTED}} | Tạo **savepoint** trong transaction cha. Con rollback chỉ về savepoint, cha có thể tiếp tục. Chỉ hỗ trợ JDBC/DataSource transaction manager (không hỗ trợ JTA). | Phân nhánh logic phức tạp: thử option A, fail thì thử option B trong cùng transaction cha. |

**Ví dụ REQUIRES_NEW (audit log):**
~~~java
@Transactional
void transfer(...) {
    accountDao.debit(from, amount);
    accountDao.credit(to, amount);
    auditService.logTransfer(from, to, amount); // REQUIRES_NEW
}
~~~
Nếu {{logTransfer}} fail (ví dụ DB audit đầy), transaction chính **không bị ảnh hưởng** (đã commit riêng). Ngược lại, nếu transaction chính rollback, audit log **vẫn đã commit** (đã ghi thành công).

**Ví dụ NESTED (thử-lỗi trong transaction):**
~~~java
@Transactional
void processOrder(Order order) {
    try {
        pricingEngine.applyDiscount(order); // NESTED
    } catch (DiscountFailed e) {
        pricingEngine.applyStandardPrice(order); // NESTED, rollback về savepoint trước
    }
    orderRepo.save(order);
}
~~~
Nếu {{applyDiscount}} fail, chỉ rollback savepoint của nó, transaction cha tiếp tục với {{applyStandardPrice}}.

### Isolation level ở Spring

Spring map isolation level sang DB:

| Spring constant | PostgreSQL | Dùng khi nào |
|---|---|---|
| {{ISOLATION_READ_COMMITTED}} (mặc định) | READ COMMITTED | OLTP thông thường, hiệu năng tốt, chấp nhận non-repeatable read. |
| {{ISOLATION_REPEATABLE_READ}} | REPEATABLE READ | Cần đọc nhất quán trong transaction (báo cáo, tính toán nhiều bước). Cẩn thận write skew. |
| {{ISOLATION_SERIALIZABLE}} | SERIALIZABLE | Cần đúng như tuần tự tuyệt đối (tài chính, đặt vé cuối). Chấp nhận retry 40001. |

~~~java
@Transactional(isolation = Isolation.REPEATABLE_READ)
void generateMonthlyReport() { ... }
~~~

> **Lưu ý**: Isolation level đặt cho **toàn bộ transaction**. Không thể đổi giữa chừng. Nested transaction (PROPAGATION_NESTED) kế thừa isolation của cha.

### HikariCP và idle-in-transaction

**HikariCP** (connection pool mặc định Spring Boot) quản lý pool connection. Vấn đề phổ biến: **idle-in-transaction** — connection được lấy từ pool, mở transaction, nhưng code **chờ ngoài DB** (gọi HTTP, sleep, chờ user, logic phức tạp) mà không commit/rollback. Connection đó **bị giữ trong transaction** và **không trả về pool**.

Hậu quả:
- Pool cạn ({{HikariPool-1 - Connection is not available, request timed out after 30000ms}}).
- Các request khác bị block chờ connection.
- Transaction dài tăng rủi ro deadlock, lock contention, WAL bloat.

**Cách khắc phục:**

1. **Transaction ngắn**: Chỉ code DB trong {{@Transactional}}. Logic nghiệp vụ, gọi API, sleep... làm **ngoài**.
2. **Cấu hình pool**: {{spring.datasource.hikari.maximum-pool-size}} (mặc định 10), {{idle-timeout}}, {{max-lifetime}}. Không tăng pool size bừa — fix code trước.
3. **Theo dõi**: {{pg_stat_activity}} filter {{state = 'idle in transaction'}}. Có query chạy > 1s trong trạng thái này là vấn đề.
4. **Spring {{@Transactional(readOnly = true)}}**: Cho query chỉ đọc, PG có thể tối ưu (không gán xid, không cần vacuum cleanup).

~~~yaml
# application.yml - ví dụ config HikariCP
spring:
  datasource:
    hikari:
      maximum-pool-size: 20
      connection-timeout: 30000      # chờ connection 30s
      idle-timeout: 600000           # đóng connection idle 10p
      max-lifetime: 1800000          # buộc tái tạo connection 30p
      leak-detection-threshold: 60000 # cảnh báo leak > 1p
~~~

### Retry pattern: chỉ retry lỗi transient

Khi DB phát hiện deadlock (40P01) hoặc serialization failure (40001), nó abort transaction. Ứng dụng **phải retry** toàn bộ transaction. **Không retry mọi SQLException** — chỉ retry lỗi **transient** (tạm thời, có thể thành công khi thử lại).

**Mã lỗi PostgreSQL transient cần retry:**
- {{40P01}} — {{deadlock_detected}}
- {{40001}} — {{serialization_failure}} (SERIALIZABLE isolation)
- {{40003}} — {{statement_completion_unknown}} (hiếm, network glitch)

**Pattern retry chuẩn (exponential backoff + jitter):**

~~~java
@FunctionalInterface
interface TxnCallback<T> { T run() throws SQLException; }

class TransactionRetry {
    static <T> T execute(TxnCallback<T> callback, int maxAttempts) throws SQLException {
        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                return callback.run();
            } catch (SQLException e) {
                String sqlState = e.getSQLState();
                boolean transientErr = "40P01".equals(sqlState)  // deadlock
                                    || "40001".equals(sqlState) // serialization
                                    || "40003".equals(sqlState);
                if (!transientErr || attempt == maxAttempts) throw e;
                // Exponential backoff + jitter: 50ms * 2^(attempt-1) + random(0-50ms)
                long base = 50L << (attempt - 1);
                long jitter = new Random().nextLong(50);
                try { Thread.sleep(base + jitter); } catch (InterruptedException ie) { Thread.currentThread().interrupt(); throw new SQLException("Interrupted", ie); }
            }
        }
        throw new SQLException("Retry exhausted"); // never reached
    }
}

// Dùng:
TransactionRetry.execute(() -> {
    transferService.transfer(from, to, amount);
    return null;
}, 3);
~~~

**Idempotency key** (bắt buộc cho API có side-effect):
~~~java
@PostMapping("/transfer")
ResponseEntity<?> transfer(@RequestHeader("Idempotency-Key") String key, @RequestBody TransferReq req) {
    if (idempotencyStore.exists(key)) return ResponseEntity.ok().build(); // đã xử lý
    try {
        transferService.transfer(req.from(), req.to(), req.amount());
        idempotencyStore.save(key);
        return ResponseEntity.ok().build();
    } catch (SQLException e) {
        if (isTransient(e)) throw e; // để global handler retry
        throw e;
    }
}
~~~

### Tự thử trên máy

~~~bash
# Xem idle-in-transaction trên PostgreSQL
docker exec -it pg psql -U postgres -c "
SELECT pid, state, query_start, now() - query_start AS duration, query
FROM pg_stat_activity
WHERE state = 'idle in transaction'
ORDER BY query_start;
"

# Tạo idle-in-transaction để test HikariCP leak
docker exec -it pg psql -U postgres -c "
BEGIN;
SELECT pg_sleep(10);  -- giả lập code chờ ngoài DB
-- KHÔNG COMMIT, KHÔNG ROLLBACK
"
# Lúc này connection bị giữ, pool size giảm 1. Lặp đủ maximum-pool-size lần -> pool cạn.
~~~

### Tóm lại 3 ý
1. **@Transactional**: REQUIRED (mặc định, chung transaction), REQUIRES_NEW (tách biệt, audit log), NESTED (savepoint, thử-lỗi).
2. **Isolation**: READ COMMITTED (mặc định, nhanh), REPEATABLE READ (đọc nhất quán), SERIALIZABLE (an toàn nhất, retry 40001).
3. **HikariCP idle-in-transaction**: connection pool cạn do transaction mở lâu không commit. Fix: transaction ngắn, không gọi mạng trong transaction, config leak detection.
4. **Retry**: chỉ retry 40P01/40001 với exponential backoff + jitter, gắn idempotency key cho API.

### Liên hệ phỏng vấn
Khi được hỏi "Spring @Transactional propagation nào khi nào?", "Isolation level nào cho báo cáo?", "Connection pool bị cạn, debug thế nào?":
1. Nêu REQUIRED (mặc định), REQUIRES_NEW (audit, email - tách biệt), NESTED (savepoint).
2. READ COMMITTED cho OLTP, REPEATABLE READ cho báo cáo, SERIALIZABLE cho tài chính/đặt vé cuối (retry 40001).
3. {{pg_stat_activity}} state='idle in transaction' -> tìm query mở transaction lâu. Fix: tách logic DB ra khỏi transaction, config HikariCP leak detection.
4. Retry pattern: chỉ 40P01/40001, exponential backoff + jitter, idempotency key. Không retry mọi SQLException.`,
  exercises: [
    {
      title: 'Retry pattern chỉ retry lỗi transient (40P01, 40001) với exponential backoff + jitter',
      prompt: `Viết class {{TransientRetry}} thực hiện pattern retry chuẩn cho transaction database.
      
Yêu cầu:
- Interface {{TxnCallback<T>}} có method {{T run() throws SQLException}}.
- Method static {{<T> T execute(TxnCallback<T> callback, int maxAttempts)}}:
  1. Vòng lặp {{attempt = 1..maxAttempts}}.
  2. Thử {{callback.run()}}. Thành công -> trả kết quả ngay.
  3. Bắt {{SQLException e}}. Lấy {{sqlState = e.getSQLState()}}.
  4. Xác định **transient error**: {{sqlState == "40P01"}} (deadlock) **HOẶC** {{sqlState == "40001"}} (serialization) **HOẶC** {{sqlState == "40003"}} (statement completion unknown).
  5. Nếu **KHÔNG** phải transient error **HOẶC** đã hết attempt -> ném lại exception gốc.
  6. Nếu transient và còn attempt -> tính delay: **exponential backoff** = {{50L << (attempt - 1)}} ms (50, 100, 200, 400...), cộng **jitter** = {{Random.nextLong(50)}} ms (0-49ms).
  7. {{Thread.sleep(delay)}}, loop tiếp.
- Method helper static {{boolean isTransient(SQLException e)}}: trả true nếu sqlState trong 3 mã trên.
- Class phải **thread-safe** (Random dùng {{ThreadLocalRandom}} hoặc {{new Random()}} mỗi lần).

Test sẽ mô phỏng: callback ném SQLException với sqlState 40P01 (deadlock) 2 lần rồi thành công lần 3; callback ném 23505 (unique violation) -> không retry; callback ném 40001 -> retry thành công.`,
      starter: `import java.sql.SQLException;
import java.util.Random;
import java.util.concurrent.ThreadLocalRandom;

@FunctionalInterface
interface TxnCallback<T> { T run() throws SQLException; }

class TransientRetry {
    static <T> T execute(TxnCallback<T> callback, int maxAttempts) throws SQLException {
        throw new UnsupportedOperationException("TODO");
    }
    static boolean isTransient(SQLException e) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name); } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); } }
    static void eq(Object e, Object a) { if (!Objects.equals(e, a)) throw new AssertionError("exp " + e + " got " + a); }

    public static void main(String[] args) throws Exception {
        // Test 1: deadlock (40P01) retry 2 lần thì thành công
        int[] attempts1 = {0};
        String result1 = TransientRetry.execute(() -> {
            attempts1[0]++;
            if (attempts1[0] <= 2) {
                SQLException e = new SQLException("deadlock", "40P01");
                throw e;
            }
            return "OK";
        }, 3);
        check("deadlock retry succeeds on 3rd attempt", () -> {
            eq("OK", result1);
            eq(3, attempts1[0]);
        });

        // Test 2: unique violation (23505) - NOT transient, fail immediately
        int[] attempts2 = {0};
        try {
            TransientRetry.execute(() -> {
                attempts2[0]++;
                throw new SQLException("unique violation", "23505");
            }, 3);
            check("unique violation should throw", () -> { throw new AssertionError("should have thrown"); });
        } catch (SQLException e) {
            check("unique violation not retried", () -> {
                eq("23505", e.getSQLState());
                eq(1, attempts2[0]);
            });
        }

        // Test 3: serialization failure (40001) retry succeeds
        int[] attempts3 = {0};
        String result3 = TransientRetry.execute(() -> {
            attempts3[0]++;
            if (attempts3[0] == 1) throw new SQLException("serialization", "40001");
            return "DONE";
        }, 3);
        check("serialization retry succeeds on 2nd", () -> {
            eq("DONE", result3);
            eq(2, attempts3[0]);
        });

        // Test 4: isTransient helper
        check("isTransient 40P01 true", () -> eq(true, TransientRetry.isTransient(new SQLException("", "40P01"))));
        check("isTransient 40001 true", () -> eq(true, TransientRetry.isTransient(new SQLException("", "40001"))));
        check("isTransient 40003 true", () -> eq(true, TransientRetry.isTransient(new SQLException("", "40003"))));
        check("isTransient 23505 false", () -> eq(false, TransientRetry.isTransient(new SQLException("", "23505"))));
        check("isTransient 08006 false", () -> eq(false, TransientRetry.isTransient(new SQLException("", "08006"))));

        // Test 5: maxAttempts exhausted throws last exception
        try {
            TransientRetry.execute(() -> {
                throw new SQLException("deadlock", "40P01");
            }, 2);
            check("exhausted should throw", () -> { throw new AssertionError("should throw"); });
        } catch (SQLException e) {
            check("exhausted throws 40P01", () -> eq("40P01", e.getSQLState()));
        }

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.sql.SQLException;
import java.util.Random;
import java.util.concurrent.ThreadLocalRandom;

@FunctionalInterface
interface TxnCallback<T> { T run() throws SQLException; }

class TransientRetry {
    static <T> T execute(TxnCallback<T> callback, int maxAttempts) throws SQLException {
        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                return callback.run();
            } catch (SQLException e) {
                String sqlState = e.getSQLState();
                boolean transientErr = isTransient(e);
                if (!transientErr || attempt == maxAttempts) throw e;
                // Exponential backoff: 50ms * 2^(attempt-1) + jitter 0-49ms
                long base = 50L << (attempt - 1);
                long jitter = ThreadLocalRandom.current().nextLong(50);
                try { Thread.sleep(base + jitter); } catch (InterruptedException ie) { Thread.currentThread().interrupt(); throw new SQLException("Interrupted", ie); }
            }
        }
        throw new SQLException("Retry exhausted"); // unreachable
    }
    static boolean isTransient(SQLException e) {
        String sqlState = e.getSQLState();
        return "40P01".equals(sqlState) || "40001".equals(sqlState) || "40003".equals(sqlState);
    }
}`,
      hints: [
        'execute: vòng for attempt=1..maxAttempts. try callback.run() catch SQLException. Kiểm tra isTransient(e). Không transient hoặc attempt==maxAttempts -> throw e. Transient -> sleep(base + jitter).',
        'isTransient: so sánh e.getSQLState() với "40P01", "40001", "40003".',
        'Backoff: 50L << (attempt - 1) dịch bit sang trái = nhân 2^(attempt-1). 50, 100, 200, 400...',
        'Jitter: ThreadLocalRandom.current().nextLong(50) cho 0-49ms ngẫu nhiên tránh thundering herd.',
        'InterruptedException: set interrupt flag lại và wrap thành SQLException.',
      ],
      explain: `### Vì sao chỉ retry 3 mã lỗi này
- **40P01 (deadlock_detected)**: DB abort victim để phá deadlock. Thử lại thường thành công vì lock đã giải phóng.
- **40001 (serialization_failure)**: SERIALIZABLE isolation phát hiện write skew. Retry với snapshot mới thường pass.
- **40003 (statement_completion_unknown)**: Network glitch, không biết statement đã commit hay chưa. Retry an toàn.

**Không retry**: 23505 (unique_violation) - dữ liệu đã tồn tại, retry mãi cũng fail; 23000 (integrity_constraint) - foreign key, check constraint; 08006 (connection_failure) - cần reconnect pool, không phải logic transaction.

### Exponential backoff + jitter
- **Exponential**: 50ms, 100ms, 200ms, 400ms... cho DB thời gian giải phóng lock / hoàn tất conflicting transaction.
- **Jitter** (0-49ms ngẫu nhiên): tránh **thundering herd** — nhiều client cùng retry cùng lúc làm DB quá tải lần 2.

### Idempotency key
Retry có thể làm request chạy 2 lần (client timeout -> retry, nhưng server lần 1 đã commit). **Idempotency key** (header {{Idempotency-Key}}) cho phép server nhận diện request trùng lặp và trả kết quả cũ thay vì thực hiện lại.

### Lỗi hay gặp
- Retry **mọi** SQLException -> loop vô tận trên lỗi dữ liệu (unique violation).
- Không có jitter -> thundering herd khi nhiều client cùng deadlock.
- Backoff quá nhỏ (1ms) -> DB không kịp giải phóng lock.
- Không reset interrupt flag khi Thread.sleep bị ngắt.
- Quên gắn idempotency key cho API POST/PUT/DELETE.`,
    },
  ],
  check: [
    {
      q: '@Transactional(propagation = Propagation.REQUIRES_NEW) dùng cho tình huống nào?',
      options: [
        'Nghiệp vụ chính và audit log phải cùng commit hoặc cùng rollback',
        'Audit log phải ghi thành công DÙ nghiệp vụ chính rollback',
        'Cần savepoint để rollback một phần trong transaction',
        'Muốn đọc dữ liệu chưa commit của transaction khác'
      ],
      answer: 1,
      explain: `**Phương án 2 đúng**: REQUIRES_NEW tạo transaction mới tách biệt, commit/rollback độc lập cha. Dùng cho audit log, gửi email, metrics — phải ghi thành công dù nghiệp vụ chính fail. REQUIRED (mặc định) dùng chung transaction. NESTED dùng savepoint. READ UNCOMMITTED không tồn tại ở PG.`
    },
    {
      q: 'Isolation level nào đảm bảo không có non-repeatable read, phantom read, và serialization anomaly, nhưng có thể ném lỗi 40001 bắt buộc retry?',
      options: ['READ COMMITTED', 'REPEATABLE READ', 'SERIALIZABLE', 'READ UNCOMMITTED'],
      answer: 2,
      explain: `**Phương án 3 đúng**: SERIALIZABLE (SSI - Serializable Snapshot Isolation) đảm bảo tính tuần tự tuyệt đối. Phát hiện anomaly -> abort transaction với lỗi 40001 (serialization_failure). App BẮT BUỘC retry. REPEATABLE READ ngăn non-repeatable read và phantom read (theo snapshot PG) nhưng không ngăn serialization anomaly (write skew).`
    },
    {
      q: 'HikariCP báo "Connection is not available, request timed out after 30000ms". Nguyên nhân phổ biến nhất là gì?',
      options: [
        'Database server quá chậm',
        'Transaction mở quá lâu (idle-in-transaction) do gọi HTTP/sleep trong @Transactional, connection không trả về pool',
        'maximum-pool-size quá nhỏ, cần tăng lên 100',
        'Network latency cao'
      ],
      answer: 1,
      explain: `**Phương án 2 đúng**: Idle-in-transaction = connection bị giữ trong transaction mà không làm việc DB (gọi API, sleep, logic phức tạp). Connection không trả về pool -> pool cạn. Fix: tách logic DB ra khỏi transaction, không gọi mạng trong @Transactional, config leak-detection-threshold. Tăng pool size chỉ che giấu vấn đề.`
    },
    {
      q: 'Retry pattern cho transaction: khi SQLException có sqlState = "23505" (unique_violation), nên làm gì?',
      options: [
        'Retry với exponential backoff cho đến khi thành công',
        'Không retry, ném exception ngay (lỗi nghiệp vụ, retry không giúp gì)',
        'Retry 1 lần rồi ném exception',
        'Chuyển sang READ UNCOMMITTED rồi retry'
      ],
      answer: 1,
      explain: `**Phương án 2 đúng**: 23505 = unique_violation (dữ liệu đã tồn tại). Retry bao nhiêu lần cũng fail vì ràng buộc dữ liệu không đổi. Chỉ retry transient error: 40P01 (deadlock), 40001 (serialization), 40003 (statement_completion_unknown).`
    },
  ],
  related: ['sql-015', 'sql-016', 'sql-034', 'db-001', 'sql-057', 'concurrency-001'],
  tags: ['transaction', '@Transactional', 'propagation', 'isolation', 'REQUIRED', 'REQUIRES_NEW', 'NESTED', 'HikariCP', 'idle-in-transaction', 'retry', 'deadlock', '40P01', '40001', 'idempotency'],
}
,
{
  id: 'lesson-sql-024',
  track: 'sql',
  order: 24,
  title: 'Window function tự cài bằng Java: ROW_NUMBER, RANK, DENSE_RANK và SUM OVER',
  level: 'senior',
  minutes: 30,
  goals: [
    'Tự cài các hàm window trên List các bản ghi bằng Java thuần',
    'Phân biệt ROW_NUMBER, RANK, DENSE_RANK khi có giá trị trùng',
    'Hiểu khung mặc định RANGE vs ROWS và bẫy cum_sum trong Polars',
  ],
  body: `### Window function là gì
Window function tính toán trên một "cửa sổ" các dòng liên quan đến dòng hiện tại, **không gộp nhóm** như GROUP BY. Ví dụ SUM(amount) OVER (PARTITION BY sku ORDER BY ts) = tổng lũy kế theo sku.

### Tự cài ROW_NUMBER
Sắp xếp theo PARTITION rồi gán số thứ tự tăng dần trong mỗi partition.

~~~java
// records: List<Record(sku, ts, amount)>
Map<String, Integer> counter = new HashMap<>();
for (Record r : sorted) {
    int n = counter.merge(r.sku, 1, Integer::sum);
    r.rowNum = n;
}
~~~

### RANK vs DENSE_RANK
Với giá trị trùng: RANK nhảy cóc (1,1,3), DENSE_RANK không nhảy (1,1,2).

### Khung RANGE vs ROWS
Mặc định ORDER BY → khung RANGE UNBOUNDED PRECEDING: cộng cả các dòng hoà (peer). ROWS UNBOUNDED PRECEDING chỉ cộng theo vị trí dòng, không cộng peer. Bẫy khi dịch sang Polars cum_sum: Polars mặc định theo thứ tự dòng, không tự cộng peer → kết quả khác SQL.

### Ví dụ đời thực
APM báo tổng lũy kế lệch 5% so với SQL vì dùng Polars cum_sum trên dữ liệu có timestamp trùng; sửa bằng groupby_rolling hoặc thêm tie-breaker.

### Trả lời mẫu khi phỏng vấn
Window function không collapse rows; partition chia nhóm, order xác định thứ tự; RANK nhảy gaps, DENSE_RANK không; khung mặc định RANGE bao peer.

> Senior tip: luôn thêm tie-breaker vào ORDER BY để kết quả deterministic.
### Liên hệ phỏng vấn
Window function là kiến thức bắt buộc cho data engineering và báo cáo tài chính.

### Bẫy hay gặp
- ORDER BY không có tie-breaker → kết quả nondeterministic giữa các lần chạy.
- Dùng RANK thay vì DENSE_RANK trong top-N per group → bỏ sót nhóm.
- Khung mặc định RANGE cộng peer → tổng lũy kế cao hơn mong đợi.
- Dịch sang Pandas/Polars mà không set partition → tính sai.

### So sánh các hàm
| Hàm | Tie handling | Gap |
|---|---|---|
| ROW_NUMBER | gán duy nhất | không |
| RANK | cùng rank | nhảy cóc |
| DENSE_RANK | cùng rank | không nhảy |

### Ví dụ đời thực thêm
Báo cáo doanh thu theo ngày và khu vực: SUM(amount) OVER (PARTITION BY region ORDER BY day ROWS UNBOUNDED PRECEDING) cho lũy kế đúng từng dòng; nếu dùng RANGE và có nhiều giao dịch cùng ngày, tổng bị cộng dồn peer gây lệch.

### Giải thích từng bước
1. Partition chia tập dữ liệu thành nhóm.
2. Order xác định thứ tự trong nhóm.
3. Frame quyết định dòng nào được đưa vào tính toán.
4. Hàm window trả kết quả cho mỗi dòng mà không gộp.

### Pitfall
- Thiếu frame → mặc định RANGE.
- Dùng aggregate thay vì window → mất chi tiết dòng.

Báo cáo doanh thu theo ngày: SUM(amount) OVER (PARTITION BY region ORDER BY day ROWS UNBOUNDED PRECEDING) cho lũy kế đúng từng dòng; nếu dùng RANGE và có nhiều giao dịch cùng ngày, tổng bị cộng dồn peer gây lệch.

### Trả lời mẫu mở rộng
Khi phỏng vấn, giải thích partition chia nhóm, order xác định thứ tự, khung quyết định phạm vi dòng được cộng. Senior tip: luôn thêm tie-breaker.`,
  exercises: [
{
      title: 'Cài ROW_NUMBER/RANK/DENSE_RANK',
      prompt: `Sắp xếp theo (sku, v) rồi gán rn (ROW_NUMBER, duy nhất mỗi dòng), rk (RANK, nhảy cóc khi v trùng) và drk (DENSE_RANK, không nhảy) cho từng dòng. Giữ nguyên lớp WindowRow và chữ ký WindowFn.compute(List<WindowRow>).`,
      starter: `import java.util.*;

class WindowRow {
    String sku;
    int v;
    int rn, rk, drk;
    WindowRow(String sku, int v) { this.sku = sku; this.v = v; }
}

class WindowFn {
    static void compute(List<WindowRow> rows) {
        // TODO: sắp xếp theo (sku, v) rồi gán rn, rk, drk cho từng dòng
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.util.*;

public class Main {
    static int passed = 0, total = 0;

    static void check(String name, Runnable body) {
        total++;
        try { body.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }

    static void eq(int expected, int actual) {
        if (expected != actual) throw new AssertionError("expected " + expected + " got " + actual);
    }

    static List<WindowRow> rows(WindowRow... rs) { return new ArrayList<>(Arrays.asList(rs)); }

    public static void main(String[] args) {
        check("ROW_NUMBER duy nhất khi có giá trị trùng", () -> {
            List<WindowRow> r = rows(new WindowRow("a", 10), new WindowRow("a", 10), new WindowRow("a", 20));
            WindowFn.compute(r);
            eq(1, r.get(0).rn); eq(2, r.get(1).rn); eq(3, r.get(2).rn);
        });
        check("RANK nhảy cóc theo giá trị", () -> {
            List<WindowRow> r = rows(new WindowRow("a", 10), new WindowRow("a", 10), new WindowRow("a", 20));
            WindowFn.compute(r);
            eq(1, r.get(0).rk); eq(1, r.get(1).rk); eq(3, r.get(2).rk);
        });
        check("DENSE_RANK không nhảy", () -> {
            List<WindowRow> r = rows(new WindowRow("a", 10), new WindowRow("a", 10), new WindowRow("a", 20));
            WindowFn.compute(r);
            eq(1, r.get(0).drk); eq(1, r.get(1).drk); eq(2, r.get(2).drk);
        });
        check("ROW_NUMBER reset theo partition", () -> {
            List<WindowRow> r = rows(new WindowRow("a", 10), new WindowRow("b", 10), new WindowRow("a", 20));
            WindowFn.compute(r);
            eq(1, r.get(0).rn); eq(2, r.get(1).rn); eq(1, r.get(2).rn);
            eq(1, r.get(0).rk); eq(2, r.get(1).rk); eq(1, r.get(2).rk);
            eq(1, r.get(0).drk); eq(2, r.get(1).drk); eq(1, r.get(2).drk);
        });
        check("giá trị trùng qua partition không chia sẻ rank", () -> {
            List<WindowRow> r = rows(new WindowRow("a", 10), new WindowRow("b", 10));
            WindowFn.compute(r);
            eq(1, r.get(0).rn); eq(1, r.get(1).rn);
            eq(1, r.get(0).rk); eq(1, r.get(1).rk);
            eq(1, r.get(0).drk); eq(1, r.get(1).drk);
        });
        check("toàn bộ giá trị bằng nhau: RANK = DENSE_RANK = 1", () -> {
            List<WindowRow> r = rows(new WindowRow("a", 5), new WindowRow("a", 5), new WindowRow("a", 5));
            WindowFn.compute(r);
            for (WindowRow x : r) { eq(1, x.rk); eq(1, x.drk); }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class WindowRow {
    String sku;
    int v;
    int rn, rk, drk;
    WindowRow(String sku, int v) { this.sku = sku; this.v = v; }
}

class WindowFn {
    static void compute(List<WindowRow> rows) {
        rows.sort((x, y) -> x.sku.equals(y.sku) ? Integer.compare(x.v, y.v) : x.sku.compareTo(y.sku));
        String sku = null;
        int v = 0;
        int rn = 0, rk = 0, drk = 0;
        for (WindowRow r : rows) {
            if (!r.sku.equals(sku)) {
                sku = r.sku; v = r.v; rn = 1; rk = 1; drk = 1;
            } else {
                rn++;
                if (r.v != v) { rk = rn; drk++; }
                v = r.v;
            }
            r.rn = rn; r.rk = rk; r.drk = drk;
        }
    }
}`,
      hints: [
        'Sắp xếp theo (sku, v) trước, rồi duyệt một lần theo đúng thứ tự đó',
        'ROW_NUMBER tăng 1 cho mỗi dòng; RANK bằng số dòng đã xét + 1; DENSE_RANK tăng chỉ khi v thay đổi'
      ],
      explain: `Window function không gộp dòng: mỗi dòng nhận một kết quả. Bước 1 là sắp xếp theo khóa partition (sku) rồi theo giá trị (v); nếu không, thứ tự dòng trong partition là không xác định và RANK/DENSE_RANK sẽ khác nhau giữa các lần chạy.

Với mỗi dòng, ROW_NUMBER chỉ cần bộ đếm tăng dần trong partition (đặt lại về 1 mỗi khi sku thay đổi). RANK là vị trí dòng hiện tại (đã tính cả các dòng hoà giá trị trước nó), nên khi có 2 dòng giá trị 10, dòng thứ 3 có RANK 3 chứ không phải 2. DENSE_RANK tăng 1 mỗi khi giá trị thay đổi, nên 10, 10, 20 cho 1, 1, 2.

Pitfall: dùng chung một bộ đếm cho cả ROW_NUMBER và RANK là sai; và quên reset bộ đếm theo partition sẽ làm ROW_NUMBER của sku thứ hai bắt đầu từ số dòng của sku trước.`,
    },
  ],
  check: [
    { q: 'RANK khi có tie?', options: ['không nhảy', 'nhảy cóc', 'lỗi', 'null'], answer: 1, explain: 'RANK nhảy cóc.' },
    { q: 'Khung mặc định với ORDER BY?', options: ['ROWS', 'RANGE', 'UNBOUNDED', 'CURRENT'], answer: 1, explain: 'RANGE.' },
  ],
  related: ['sql-001'],
  tags: ['sql', 'window'],
},
{
  id: 'lesson-sql-025',
  track: 'sql',
  order: 25,
  title: 'LAG/LEAD: tính số ngày giữa hai lần nhập kho của cùng SKU',
  level: 'senior',
  minutes: 25,
  goals: [
    'Dùng LAG/LEAD để so sánh dòng hiện tại với dòng trước/sau',
    'Tính khoảng cách ngày giữa hai lần nhập kho',
    'Đối chiếu với bảng kết quả mong đợi viết tay',
  ],
  body: `### LAG/LEAD là gì
LAG(col, n) lấy giá trị của dòng cách n dòng về trước trong cùng partition; LEAD lấy về sau. Dùng để tính delta giữa các sự kiện.

### Tính số ngày giữa hai lần nhập kho
Với bảng inventory(sku, received_at), tính days_since_prev = received_at - LAG(received_at) OVER (PARTITION BY sku ORDER BY received_at).

### Tự cài bằng Java
Duyệt danh sách đã sort, giữ prev timestamp per sku.

~~~java
Map<String, LocalDate> prev = new HashMap<>();
for (Record r : sorted) {
    LocalDate p = prev.get(r.sku);
    r.daysSince = (p == null) ? null : (int) ChronoUnit.DAYS.between(p, r.date);
    prev.put(r.sku, r.date);
}
~~~

### Đối chiếu với bảng mong đợi viết tay
Viết tay expected result rồi assert equals trong test.

### Ví dụ đời thực
Kho phát hiện SKU có gap > 30 ngày → cảnh báo đứt hàng.

### Trả lời mẫu khi phỏng vấn
LAG lấy dòng trước; partition theo sku; xử lý null cho dòng đầu; date diff bằng ChronoUnit.

> Senior tip: luôn PARTITION BY đúng key và ORDER BY có tie-breaker.
### Liên hệ phỏng vấn
LAG/LEAD là công cụ cơ bản cho time-series analysis.

### Bẫy hay gặp
- Quên PARTITION BY → so sánh chéo giữa các SKU.
- Dòng đầu tiên LAG trả null → NPE nếu không xử lý.
- Date diff dùng DATEDIFF sai đơn vị → lệch ngày.
- ORDER BY không tie-breaker → LAG lấy dòng sai.

### Ví dụ đời thực thêm
Kho theo dõi SKU: tính days_since_prev_receipt để phát hiện gap > 30 ngày cảnh báo đứt hàng. Đối chiếu với bảng expected viết tay để đảm bảo đúng.

### Giải thích từng bước
1. Sort theo sku, date.
2. LAG lấy date trước đó trong cùng sku.
3. Tính ChronoUnit.DAYS.between.
4. Xử lý null cho dòng đầu.

### Pitfall
- Quên partition → cross sku.
- Date diff sai đơn vị.

### So sánh LAG vs LEAD
LAG nhìn về trước, LEAD nhìn về sau. Kết hợp để tính khoảng cách giữa hai sự kiện liên tiếp.

### Trả lời mẫu mở rộng
Giải thích LAG(col,n) default n=1, partition theo key, order theo time, xử lý null. Senior tip: luôn test với dữ liệu có tie và null.

### Tóm tắt thêm
LAG/LEAD giúp phân tích time-series hiệu quả.

### Kết luận
LAG/LEAD là công cụ thiết yếu cho phân tích chuỗi thời gian và phát hiện bất thường.
- Date diff sai đơn vị.

Kho theo dõi SKU: tính days_since_prev_receipt để phát hiện gap > 30 ngày cảnh báo đứt hàng. Đối chiếu với bảng expected viết tay để đảm bảo đúng.

### So sánh LAG vs LEAD
LAG nhìn về trước, LEAD nhìn về sau. Kết hợp để tính khoảng cách giữa hai sự kiện liên tiếp.

### Trả lời mẫu mở rộng
Giải thích LAG(col,n) default n=1, partition theo key, order theo time, xử lý null. Senior tip: luôn test với dữ liệu có tie và null.`,
  exercises: [
{
      title: 'Tính days since prev receipt',
      prompt: `Sắp xếp theo (sku, d, seq) rồi gán days = số ngày từ lần nhập trước của cùng SKU (null nếu là lần đầu). Giữ nguyên lớp InvRow và chữ ký LagFn.compute(List<InvRow>).`,
      starter: `import java.time.LocalDate;
import java.util.List;

class InvRow {
    String sku;
    LocalDate d;
    long seq;
    Integer days;
    InvRow(String sku, LocalDate d, long seq) { this.sku = sku; this.d = d; this.seq = seq; }
}

class LagFn {
    static void compute(List<InvRow> rows) {
        // TODO: sắp xếp theo (sku, d, seq) rồi gán days cho từng dòng
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.time.LocalDate;
import java.util.*;

public class Main {
    static int passed = 0, total = 0;

    static void check(String name, Runnable body) {
        total++;
        try { body.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }

    static void eq(Integer expected, Integer actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }

    static InvRow find(List<InvRow> r, String sku, long seq) {
        for (InvRow x : r) if (x.sku.equals(sku) && x.seq == seq) return x;
        throw new AssertionError("không tìm thấy " + sku + "#" + seq);
    }

    public static void main(String[] args) {
        check("dòng đầu tiên của SKU là null", () -> {
            List<InvRow> r = new ArrayList<>(List.of(new InvRow("a", LocalDate.of(2024, 1, 1), 1)));
            LagFn.compute(r);
            eq(null, find(r, "a", 1).days);
        });
        check("tính số ngày tới lần nhập trước", () -> {
            List<InvRow> r = new ArrayList<>(List.of(
                new InvRow("a", LocalDate.of(2024, 1, 1), 1),
                new InvRow("a", LocalDate.of(2024, 1, 5), 2),
                new InvRow("a", LocalDate.of(2024, 1, 8), 3)));
            LagFn.compute(r);
            eq(null, find(r, "a", 1).days);
            eq(4, find(r, "a", 2).days);
            eq(3, find(r, "a", 3).days);
        });
        check("mỗi SKU có prev riêng", () -> {
            List<InvRow> r = new ArrayList<>(List.of(
                new InvRow("a", LocalDate.of(2024, 1, 1), 1),
                new InvRow("b", LocalDate.of(2024, 1, 2), 2),
                new InvRow("a", LocalDate.of(2024, 1, 10), 3),
                new InvRow("b", LocalDate.of(2024, 1, 12), 4)));
            LagFn.compute(r);
            eq(null, find(r, "a", 1).days);
            eq(9, find(r, "a", 3).days);
            eq(null, find(r, "b", 2).days);
            eq(10, find(r, "b", 4).days);
        });
        check("cùng SKU cùng ngày vẫn dùng seq để xếp thứ tự", () -> {
            List<InvRow> r = new ArrayList<>(List.of(
                new InvRow("a", LocalDate.of(2024, 3, 1), 2),
                new InvRow("a", LocalDate.of(2024, 3, 1), 1),
                new InvRow("a", LocalDate.of(2024, 3, 5), 3)));
            LagFn.compute(r);
            eq(null, find(r, "a", 1).days);
            eq(0, find(r, "a", 2).days);
            eq(4, find(r, "a", 3).days);
        });
        check("SKU xen kẽ không lấy prev của SKU khác", () -> {
            List<InvRow> r = new ArrayList<>(List.of(
                new InvRow("a", LocalDate.of(2024, 1, 1), 1),
                new InvRow("b", LocalDate.of(2024, 1, 1), 2),
                new InvRow("a", LocalDate.of(2024, 1, 2), 3),
                new InvRow("b", LocalDate.of(2024, 1, 2), 4)));
            LagFn.compute(r);
            eq(null, find(r, "a", 1).days);
            eq(null, find(r, "b", 2).days);
            eq(1, find(r, "a", 3).days);
            eq(1, find(r, "b", 4).days);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;

class InvRow {
    String sku;
    LocalDate d;
    long seq;
    Integer days;
    InvRow(String sku, LocalDate d, long seq) { this.sku = sku; this.d = d; this.seq = seq; }
}

class LagFn {
    static void compute(List<InvRow> rows) {
        rows.sort((x, y) -> x.sku.equals(y.sku)
                ? (x.d.equals(y.d) ? Long.compare(x.seq, y.seq) : x.d.compareTo(y.d))
                : x.sku.compareTo(y.sku));
        Map<String, LocalDate> prev = new HashMap<>();
        for (InvRow r : rows) {
            LocalDate p = prev.get(r.sku);
            r.days = (p == null) ? null : (int) ChronoUnit.DAYS.between(p, r.d);
            prev.put(r.sku, r.d);
        }
    }
}`,
      hints: [
        'Sắp xếp theo (sku, d, seq) trước; chỉ sau đó mới duyệt để giữ prev per sku',
        'Dòng đầu của mỗi SKU phải là null, không tính 0 ngày'
      ],
      explain: `LAG(col) trong SQL lấy giá trị của dòng trước nó trong cùng partition, sau khi ORDER BY. Bản Java tương đương: sắp xếp theo (sku, ngày, seq) để thứ tự xác định, rồi duyệt một lần với một Map prev theo sku. Trước khi cập nhật prev cho dòng hiện tại, đọc prev để tính khoảng cách; dòng đầu của sku có prev == null nên days = null (không phải 0).

Vì sao cần seq: khi hai dòng cùng sku và cùng ngày, ORDER BY chỉ có ngày là không xác định; thêm seq (hoặc một tie-breaker ổn định) làm kết quả deterministic. ChronoUnit.DAYS.between trả về số ngày nguyên, không tính giờ; nếu dữ liệu có giờ thì cần quyết định lấy ngày hay timestamp.

Pitfall: quên reset per sku (dùng biến prev duy nhất) sẽ lấy prev của sku khác; và gán days = 0 cho dòng đầu làm sai lệch tổng/đếm so với LAG trả null.`,
    },
  ],
  check: [
    { q: 'LAG(col,1) trên dòng đầu?', options: ['0', 'null', 'lỗi', 'prev partition'], answer: 1, explain: 'null.' },
    { q: 'PARTITION BY trong LAG?', options: ['bắt buộc', 'tuỳ chọn', 'không dùng', 'group by'], answer: 1, explain: 'Tuỳ chọn: nếu bỏ qua, toàn bộ kết quả là một partition.' },
  ],
  related: ['sql-002'],
  tags: ['sql', 'window', 'lag'],
},

);
