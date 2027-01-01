(window.LESSON_STEPS = window.LESSON_STEPS || []).push(
{
  id: 'step-jpa-001',
  lesson: 'lesson-jpa-001',
  heading: 'Identity map (first-level cache)',
  type: 'predict',
  prompt: 'Đoán kết quả in ra.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    String a = "x"; String b = "x";\n    System.out.println(a == b);\n  }\n}',
  options: ['true', 'false', 'lỗi compile', 'null'],
  answer: 0,
  explain: 'Hai literal cùng giá trị nên cùng tham chiếu; in true.'
},
{
  id: 'step-jpa-002',
  lesson: 'lesson-jpa-001',
  heading: 'Snapshot và dirty checking',
  type: 'blank',
  prompt: 'Điền từ khóa.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    ___ (var r = new java.io.ByteArrayInputStream(new byte[0])) {\n      System.out.println("ok");\n    } catch (Exception e) {\n      System.out.println("err");\n    }\n  }\n}',
  blanks: [['try', 'Try']],
  explain: 'try-with-resources tự đóng resource.'
},
{
  id: 'step-jpa-003',
  lesson: 'lesson-jpa-002',
  heading: 'Hiểu nhanh',
  type: 'order',
  prompt: 'Sắp xếp các bước xử lý N+1.',
  lines: ['Tải danh sách Order', 'Duyệt từng Order', 'Truy vấn lines cho từng Order', 'Trả về kết quả'],
  explain: 'N+1 xảy ra vì mỗi Order lại kích hoạt query riêng cho lines.'
},
{
  id: 'step-jpa-004',
  lesson: 'lesson-jpa-003',
  heading: 'Lost update: vì sao cần khoá',
  type: 'tapline',
  prompt: 'Chọn dòng chứa lỗi lost update.',
  code: 'int v1 = read();\nint v2 = read();\nv1 = v1 + 1;\nv2 = v2 + 1;\nwrite(v1);\nwrite(v2);',
  bad: [5],
  explain: 'Hai write ghi đè nhau, mất update của transaction đầu.'
},
{
  id: 'step-jpa-005',
  lesson: 'lesson-jpa-004',
  heading: 'Lazy loading hoạt động thế nào',
  type: 'predict',
  prompt: 'Đoán kết quả in ra.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("Lazy".toLowerCase());\n  }\n}',
  options: ['lazy', 'LAZY', 'Lazy', 'lỗi'],
  answer: 0,
  explain: 'toLowerCase chuyển thành chữ thường.'
},
{
  id: 'step-jpa-006',
  lesson: 'lesson-jpa-005',
  heading: 'JDBC batch là gì',
  type: 'blank',
  prompt: 'Điền tên annotation.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("___");\n  }\n}',
  blanks: [['BatchSize']],
  explain: 'Dùng BatchSize để gom nhiều insert/update.'
},
{
  id: 'step-jpa-007',
  lesson: 'lesson-jpa-006',
  heading: 'Hiểu nhanh: quan hệ hai chiều cần một phía làm chủ',
  type: 'order',
  prompt: 'Sắp xếp các bước cascade.',
  lines: ['Persist parent', 'Cascade xuống child', 'Flush INSERT child', 'Commit transaction'],
  explain: 'Cascade nhân bản thao tác xuống entity con.'
},
{
  id: 'step-jpa-008',
  lesson: 'lesson-jpa-007',
  heading: 'Hiểu nhanh: ba tầng nhớ của Hibernate',
  type: 'tapline',
  prompt: 'Chọn dòng không thuộc L1 cache.',
  code: 'Session s1 = sf.openSession();\nSession s2 = sf.openSession();\ns1.get(Order.class, 1L);\ns2.get(Order.class, 1L);',
  bad: [3],
  explain: 'Session khác nhau nên L1 cache khác nhau.'
},
{
  id: 'step-jpa-009',
  lesson: 'lesson-jpa-008',
  heading: 'Hiểu nhanh',
  type: 'predict',
  prompt: 'Đoán kết quả in ra.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    int x = 5;\n    System.out.println(x == 5 ? "yes" : "no");\n  }\n}',
  options: ['yes', 'no', '5', 'lỗi'],
  answer: 0,
  explain: 'Biểu thức điều kiện trả về yes.'
},
{
  id: 'step-jpa-010',
  lesson: 'lesson-jpa-009',
  heading: 'Cơ chế từng bước: ActionQueue xếp action thế nào và vì sao',
  type: 'predict',
  prompt: `ActionQueue (hàng đợi thao tác của Hibernate) gom các thao tác ghi vào ba danh sách riêng: insert, update và delete. Khi flush (đẩy các thay đổi đang giữ trong RAM xuống database), nó luôn gửi SQL theo thứ tự cố định insert → update → delete; trong cùng một loại thì theo thứ tự đăng ký chứ không theo thứ tự bạn gọi persist/remove. Đoạn Java dưới đây mô phỏng ActionQueue sau khi code đăng ký insert order_line(10), insert order(1), update order(2), delete order_line(11). Đoán chuỗi SQL in ra.`,
  code: `import java.util.*;
public class Main {
  public static void main(String[] args) {
    List<String> insert = new ArrayList<>(List.of("INSERT order_line(10)", "INSERT order(1)"));
    List<String> update = new ArrayList<>(List.of("UPDATE order(2)"));
    List<String> delete = new ArrayList<>(List.of("DELETE order_line(11)"));
    List<String> sql = new ArrayList<>();
    sql.addAll(insert); sql.addAll(update); sql.addAll(delete);
    System.out.println(String.join(" | ", sql));
  }
}`,
  options: [
    'INSERT order(1) | INSERT order_line(10) | UPDATE order(2) | DELETE order_line(11)',
    'DELETE order_line(11) | UPDATE order(2) | INSERT order_line(10) | INSERT order(1)',
    'INSERT order_line(10) | INSERT order(1) | UPDATE order(2) | DELETE order_line(11)',
    'INSERT order_line(10) | UPDATE order(2) | DELETE order_line(11) | INSERT order(1)'
  ],
  answer: 2,
  explain: `**Vì sao đúng:** ActionQueue giữ ba danh sách riêng nên khi flush nó nối toàn bộ insert trước (theo đúng thứ tự đăng ký: order_line(10) rồi order(1)), tiếp đến toàn bộ update (order(2)), cuối cùng là delete (order_line(11)). Vì vậy chuỗi in ra là {{INSERT order_line(10) | INSERT order(1) | UPDATE order(2) | DELETE order_line(11)}}.

**Vì sao các phương án khác sai:**
- Phương án đưa INSERT order(1) lên trước trộn thứ tự theo khoá ngoại (cha trước con) — ActionQueue không sắp xếp lại theo FK trong cùng hàng đợi insert; nó giữ thứ tự đăng ký, đó là lý do bài nhắc persist con trước cha mà không cascade sẽ lỗi FK.
- Phương án delete đứng đầu là thứ tự gọi bị đảo ngược hoàn toàn; ActionQueue luôn đẩy delete xuống cuối.
- Phương án có update/delete xen giữa insert là trộn theo thứ tự bạn gọi (insert, update, delete, insert); ActionQueue không gửi xen kẽ như vậy mà gom theo loại trước.

**Ý nghĩa thực tế:** vì insert luôn chạy trước delete, xoá user email a@x.com rồi thêm user mới cùng email trong cùng transaction sẽ INSERT trước khi DELETE chạy và vi phạm unique constraint. Muốn an toàn phải gọi {{em.flush()}} giữa hai thao tác hoặc dùng UPDATE. Log SQL vì thế thường không khớp thứ tự gọi trong code Java — đó là bình thường, không phải bug của Hibernate.`
},
{
  id: 'step-jpa-011',
  lesson: 'lesson-jpa-009',
  heading: 'ActionQueue và entity state',
  type: 'order',
  prompt: `Sắp xếp các bước Hibernate xử lý entity (đối tượng Java ánh xạ một hàng database) từ lúc gọi persist/remove đến lúc SQL xuống database, theo đúng nội dung bài. Lưu ý ba trạng thái: transient (mới tạo, chưa biết tới database), managed (đang được persistence context theo dõi) và removed (đã đánh dấu xoá).`,
  lines: [
    'Gọi em.persist(entity) trên entity transient: Hibernate đưa entity vào persistence context và thêm một insert action vào hàng đợi insert',
    'Gọi em.remove(entity) trên entity managed: Hibernate đánh dấu removed và thêm một delete action vào hàng đợi delete',
    'Gọi setter trên entity managed: chỉ object trong RAM đổi, dirty checking đánh dấu entity cần update (update action được tạo lúc flush)',
    'Lúc flush, ActionQueue thực thi ba hàng đợi theo thứ tự cố định: toàn bộ insert → toàn bộ update → toàn bộ delete',
    'Trong mỗi hàng đợi, các action chạy theo thứ tự đăng ký (thứ tự bạn thao tác), nên thứ tự SQL tổng thể có thể khác thứ tự gọi'
  ],
  explain: `**Thứ tự đúng:** đăng ký insert/delete/update action theo trạng thái entity → flush thực thi insert trước, update giữa, delete sau → trong mỗi loại giữ thứ tự đăng ký.

**Vì sao cần hiểu cơ chế này:** Hibernate không gửi từng câu SQL ngay khi bạn gọi persist hay remove. Nó chỉ ghi lại ý định vào ActionQueue (hàng đợi action). Khi flush (tự động trước commit, trước query có thể bị ảnh hưởng, hoặc khi gọi {{em.flush()}}), nó mới thật sự gửi SQL. Ba hàng đợi được xếp theo thứ tự insert → update → delete để insert cha trước con và delete con trước cha, tránh vi phạm khoá ngoại (FK, cột trỏ sang id bảng khác) trong phần lớn trường hợp. Tuy vậy cùng một loại vẫn theo thứ tự đăng ký: nếu bạn persist con trước cha mà không khai báo cascade PERSIST, INSERT con chạy trước và FK từ chối.`
},
{
  id: 'step-jpa-012',
  lesson: 'lesson-jpa-009',
  heading: 'Thứ tự và FK',
  type: 'tapline',
  prompt: `Đoạn code tạo Order (cha) và Line (con) trong một transaction. Khi chạy, lúc flush commit database báo lỗi vi phạm khoá ngoại (FK). Chạm vào dòng gọi persist sai thứ tự (dòng gây lỗi).`,
  code: `@Transactional
public void createOrder() {
    Order order = new Order();
    Line line = new Line();
    line.setOrder(order);
    em.persist(line);
    em.persist(order);
}`,
  bad: [6],
  explain: `**Dòng 6 là dòng sai:** {{em.persist(line)}} đăng ký insert action cho Line (con) khi chưa persist Order (cha). ActionQueue xếp insert theo thứ tự đăng ký, nên SQL INSERT line chạy trước INSERT order. Lúc đó order chưa có trong bảng orders nên khoá ngoại {{order_id}} trong bảng order_line không trỏ tới hàng nào, database từ chối.

**Cách sửa:**
- Đảo thứ tự: gọi {{em.persist(order)}} trước rồi {{em.persist(line)}} sau.
- Hoặc khai báo cascade lan truyền thao tác từ cha xuống con: {{@OneToMany(mappedBy = "order", cascade = CascadeType.PERSIST)}} (hoặc ALL) và chỉ cần persist order; cascade PERSIST tự persist line kèm theo.
- Trong quan hệ hai chiều còn phải set cả phía sở hữu {{line.setOrder(order)}} và {{order.getLines().add(line)}} để in-memory đồng bộ.

**Vì sao ActionQueue không tự cứu:** Hibernate cố sắp xếp insert/delete dựa trên mapping và cascade, nhưng chỉ trong giới hạn nó biết được quan hệ. Khi bạn tự persist con trước cha mà không cascade, thứ tự đăng ký được giữ nguyên và lỗi FK nổ lúc flush/commit — đây là lỗi hay gặp khi viết service tạo cả aggregate bằng tay.`
},
{
  id: 'step-jpa-013',
  lesson: 'lesson-jpa-010',
  heading: 'Ví dụ đời thực: import 500.000 sản phẩm trong một transaction',
  type: 'predict',
  prompt: `Persistence context là vùng nhớ EntityManager giữ các entity đang chờ ghi. flush gửi các thay đổi đang chờ xuống database (vẫn trong transaction, có thể rollback), còn clear gỡ hết entity khỏi context để giải phóng RAM. Đoạn Java mô phỏng một job import chia chunk: pending là thay đổi chưa gửi, db là database thật. Dev muốn mỗi chunk ghi xong mới xoá context nhưng gọi clear trước thay vì flush rồi clear. Đoán số dòng in ra.`,
  code: `import java.util.*;
public class Main {
  static class Em {
    List<String> pending = new ArrayList<>();
    List<String> db = new ArrayList<>();
    void persist(String row) { pending.add(row); }
    void flush() { db.addAll(pending); pending.clear(); }
    void clear() { pending.clear(); }
  }
  public static void main(String[] args) {
    Em em = new Em();
    for (int i = 0; i < 3; i++) {
      em.persist("row" + i);
      em.clear();
    }
    em.flush();
    System.out.println(em.db.size());
  }
}`,
  options: ['0', '3', '1', 'Lỗi biên dịch'],
  answer: 0,
  explain: `**Vì sao đúng là 0:** trong vòng lặp, mỗi lần {{em.persist("row" + i)}} thêm một dòng vào pending, rồi {{em.clear()}} xoá sạch pending ngay sau đó vì chưa có {{flush()}}. Sau khi hết vòng lặp, {{em.flush()}} chỉ đẩy phần pending còn lại — đang rỗng — nên db vẫn rỗng và in ra 0. Đây chính là bug quên flush trước clear: dữ liệu mất lặng lẽ, không có exception.

**Vì sao các phương án khác sai:**
- 3: đây là kết quả nếu gọi {{flush()}} TRƯỚC {{clear()}} mỗi chunk (flush gửi 3 dòng, rồi clear giải phóng context). Thứ tự đúng phải là flush rồi clear.
- 1: muốn ra 1 thì phải cho một dòng không bị clear (ví dụ chunk cuối) — code không làm vậy.
- Lỗi biên dịch: chương trình hợp lệ về cú pháp, Java cho phép gọi clear khi pending rỗng.

**Bài học:** với import lớn, xử lý theo chunk (ví dụ 500 entity), mỗi chunk gọi {{em.flush()}} rồi {{em.clear()}}. Phải flush trước clear để SQL được gửi xuống database trước khi thay đổi bị xoá khỏi RAM; nhớ flush cả phần chunk cuối còn sót sau vòng lặp.`
},
{
  id: 'step-jpa-014',
  lesson: 'lesson-jpa-010',
  heading: 'Transaction là gì, và tại sao cần',
  type: 'order',
  prompt: `Transaction (giao dịch database) gom nhiều thao tác thành một đơn vị all-or-nothing: hoặc tất cả thành công, hoặc tất cả bị hủy. Sắp xếp các bước của một lần chuyển 100.000 đồng từ tài khoản A sang B bằng Spring @Transactional khi mọi thứ thành công.`,
  lines: [
    'Spring mở transaction trước khi gọi method transfer(from, to, amount) có @Transactional',
    'em.find(Account.class, from) và em.find(Account.class, to): Hibernate chạy SELECT, nạp hai tài khoản thành entity managed trong persistence context',
    'a.setBalance(a.getBalance() - amount) và b.setBalance(b.getBalance() + amount): chỉ sửa hai object trong RAM, chưa có câu SQL nào được gửi',
    'Method kết thúc bình thường: Spring flush để Hibernate so snapshot và sinh hai câu UPDATE, rồi commit để thay đổi trở nên bền vững',
    'Nếu giữa chừng method ném exception runtime, Spring rollback: mọi thay đổi trong transaction bị hủy, database như chưa có giao dịch này'
  ],
  explain: `**Thứ tự đúng:** mở transaction → đọc dữ liệu vào persistence context → sửa trong RAM → flush + commit khi thành công (hoặc rollback nếu exception).

**Vì sao cần transaction:** nếu chỉ trừ A mà lỗi trước khi cộng B thì tiền biến mất. Transaction đảm bảo hai bước trừ A và cộng B cùng ghi hoặc cùng hủy. Trong Spring, {{@Transactional}} mở transaction trước method và commit khi method kết thúc bình thường; exception runtime mặc định kích hoạt rollback. Flush gửi SQL xuống database nhưng transaction vẫn mở, nên nếu bước sau lỗi thì rollback hủy cả câu UPDATE đã flush. Chỉ commit mới làm dữ liệu bền vững và cho transaction khác nhìn thấy.`
},
{
  id: 'step-jpa-015',
  lesson: 'lesson-jpa-010',
  heading: 'Bốn trạng thái của entity',
  type: 'tapline',
  prompt: `Method cập nhật đơn hàng nhận OrderDto từ client (đã có id) nhưng dựng entity mới rồi gọi persist. Chương trình biên dịch được nhưng lúc chạy ném EntityExistsException. Chạm vào dòng gọi sai API cho entity đã có id.`,
  code: `@Transactional
public void update(OrderDto dto) {
    Order order = new Order();
    order.setId(dto.getId());
    em.persist(order);
    order.setStatus(dto.getStatus());
}`,
  bad: [5],
  explain: `**Dòng 5 là dòng sai:** {{order}} được tạo bằng {{new}} rồi gán id từ client. Bạn đang muốn cập nhật một hàng đã tồn tại trong database, nhưng {{em.persist}} chỉ dùng cho entity mới hoàn toàn (transient). Khi thấy entity có id, Hibernate hiểu là entity đã tồn tại (hoặc detached — từng managed nhưng context đã đóng) và ném {{EntityExistsException}}.

**Cách sửa đúng theo trạng thái:**
- Entity có id từ client là detached: dùng {{Order managed = em.merge(order)}} (hoặc Spring Data {{Order managed = repo.save(order)}}). merge nạp/ghép instance managed cùng id, chép state từ order sang và trả về instance managed; phải dùng giá trị trả về nếu còn sửa tiếp.
- Nếu chỉ cần đổi vài field, có thể set status trước khi merge: đặt {{order.setStatus(dto.getStatus())}} rồi mới gọi merge/save.
- {{em.persist}} chỉ dùng khi tạo mới thật sự: id chưa có hoặc để chiến lược sinh id tự gán.

**Vì sao dòng 6 cũng đáng lưu ý:** setter sau merge phải gọi trên instance managed trả về, không gọi trên object detached bạn tự tạo. Nhớ 4 trạng thái: transient (chưa persist), managed (đang được theo dõi), detached (đã ra khỏi context) và removed (đã đánh dấu xoá chờ flush).`
},
{
  id: 'step-jpa-016',
  lesson: 'lesson-jpa-011',
  heading: 'Lost update: khi hai lan ghi de lai nhau',
  type: 'predict',
  prompt: `Lost update (mất cập nhật) xảy ra khi hai transaction cùng đọc một giá trị, cùng tính trong ứng dụng rồi cùng ghi, và lần ghi sau ghi đè mất lần ghi trước. Ví dụ tồn kho đang 10: nhân viên A bán 3 (tính 10 - 3 = 7), nhân viên B nhập thêm 5 (tính 10 + 5 = 15); cả hai đều đọc được 10 trước khi ai ghi. Đoạn Java mô phỏng hai lần đọc rồi hai lần ghi liên tiếp. Đoán giá trị in ra.`,
  code: `public class Main {
  static int stock = 10;
  public static void main(String[] args) {
    int readA = stock;
    int readB = stock;
    int writeA = readA - 3;
    int writeB = readB + 5;
    stock = writeA;
    stock = writeB;
    System.out.println(stock);
  }
}`,
  options: ['12', '15', '7', '10'],
  answer: 1,
  explain: `**Vì sao đúng là 15:** cả A và B cùng đọc stock = 10. A tính 7 rồi ghi 7; sau đó B ghi 15 và ghi đè lên 7. Kết quả cuối là 15 trong khi đúng phải là 10 - 3 + 5 = 12. Phần thay đổi -3 của A bị mất — đó chính là lost update.

**Vì sao các phương án khác sai:**
- 12 là kết quả ĐÚNG về nghiệp vụ nhưng không phải điều code in ra: code không cộng dồn, mỗi bên tính từ bản đọc 10 rồi ghi đè lẫn nhau.
- 7 là trạng thái sau khi A ghi, trước khi B ghi đè.
- 10 là giá trị ban đầu, chỉ còn nếu không có câu ghi nào chạy.

**Liên hệ database:** ở mức isolation mặc định READ COMMITTED, database chấp nhận cả hai câu UPDATE vì mỗi câu đều hợp lệ — nó không biết hai giá trị được tính từ cùng bản đọc cũ. Cách chống: dùng @Version để câu UPDATE có điều kiện {{WHERE version = ?}} (optimistic locking), hoặc đẩy phép tính vào một câu UPDATE nguyên tử như {{SET stock = stock - 3}}, hoặc khoá hàng bằng SELECT FOR UPDATE (pessimistic locking).`
},
{
  id: 'step-jpa-017',
  lesson: 'lesson-jpa-011',
  heading: 'Cac buoc tu doc den commit',
  type: 'order',
  prompt: `Sắp xếp các bước Hibernate xử lý một entity có @Version từ lúc đọc đến lúc commit thành công (không có xung đột). @Version là cột số do Hibernate tự tăng mỗi lần UPDATE để phát hiện người khác đã sửa hàng trước.`,
  lines: [
    'SELECT: Hibernate đọc entity kèm cột version (ví dụ version = 4) và lưu cả giá trị này vào snapshot (ảnh chụp giá trị lúc nạp)',
    'Bạn sửa field bằng setter trên entity managed: chỉ object trong RAM đổi, snapshot vẫn giữ version = 4',
    'Trước commit, flush so entity hiện tại với snapshot, thấy field khác nên Hibernate chuẩn bị câu UPDATE',
    'SQL sinh ra có dạng UPDATE product SET stock = ?, version = 5 WHERE id = ? AND version = 4 — kiểm tra và ghi trong cùng một câu lệnh nguyên tử (compare-and-set)',
    'Database thấy hàng vẫn mang version = 4 nên cập nhật đúng 1 hàng (version thành 5); Hibernate hoàn tất commit thành công'
  ],
  explain: `**Thứ tự đúng:** đọc entity + version vào snapshot → sửa trong RAM → flush phát hiện thay đổi → gửi UPDATE kèm điều kiện version cũ → database khớp đúng 1 hàng nên commit thành công.

**Vì sao câu UPDATE có điều kiện chống được lost update:** điều kiện {{WHERE version = 4}} biến câu lệnh thành phép so sánh-rồi-ghi nguyên tử ngay trong database, không có khoảng hở giữa lúc kiểm tra và lúc ghi. Nếu transaction khác đã sửa hàng, version trong database thành 5, câu UPDATE của bạn khớp 0 hàng. Hibernate phát hiện số hàng bị ảnh hưởng là 0 và ném {{StaleObjectStateException}}; JPA bọc thành {{OptimisticLockException}}; Spring dịch thành {{ObjectOptimisticLockingFailureException}}. Khi đó phải mở transaction mới, đọc lại entity với version mới rồi áp dụng lại ý định (ví dụ cộng thêm 5), không ghi lại kết quả cũ đã tính.`
},
{
  id: 'step-jpa-018',
  lesson: 'lesson-jpa-011',
  heading: 'Bat tai production',
  type: 'tapline',
  prompt: `Bulk UPDATE viết bằng JPQL (ngôn ngữ query của JPA, gần giống SQL nhưng dùng tên entity và tên field) chạy thẳng xuống database, không đi qua từng entity trong persistence context. Đoạn code dưới đây reset tồn kho nhưng làm các transaction khác không phát hiện xung đột. Chạm vào dòng câu query thiếu việc tăng version.`,
  code: `@Modifying
@Query("UPDATE Product p SET p.stock = 0 WHERE p.id = :id")
void resetStock(@Param("id") Long id);`,
  bad: [2],
  explain: `**Dòng 2 là dòng sai:** câu bulk JPQL chỉ SET stock = 0 mà không tăng cột version. Vì bulk update bỏ qua persistence context (không nạp entity, không chạy dirty checking), @Version không tự được kiểm tra hay cập nhật. Hàng trong database bị đổi nhưng version giữ nguyên, nên một transaction khác đang giữ entity với version cũ vẫn UPDATE thành công và âm thầm ghi đè — mất tác dụng bảo vệ của optimistic locking.

**Cách sửa:**
- Tăng version ngay trong câu lệnh: {{UPDATE Product p SET p.stock = 0, p.version = p.version + 1 WHERE p.id = :id}}. Với Hibernate còn có cú pháp {{UPDATE VERSIONED Product p SET ...}} để nó tự tăng version.
- Thêm {{@Modifying(clearAutomatically = true)}} hoặc gọi {{em.clear()}} sau bulk update để persistence context không giữ entity cũ (stale) với version lỗi thời.
- Nếu chỉ sửa vài entity, cân nhắc nạp entity managed rồi sửa để dirty checking và @Version hoạt động bình thường.

**Bẫy liên quan:** retry vô hạn khi xung đột làm tăng tải lúc database đang tranh chấp; hãy giới hạn số lần (ví dụ 3) kèm backoff và chỉ retry khi thao tác thực sự an toàn. Hàng nóng (một bộ đếm bị mọi request sửa) liên tục xung đột thì nên dùng UPDATE nguyên tử {{SET stock = stock - 1 WHERE stock > 0}} hoặc pessimistic lock thay vì @Version.`
},
{
  id: 'step-jpa-019',
  lesson: 'lesson-jpa-012',
  heading: 'Hiểu nhanh',
  type: 'predict',
  prompt: `N+1 là 1 query lấy danh sách entity cha rồi mỗi cha lại phát thêm 1 query cho collection con khi bị truy cập. Đoạn Java mô phỏng: lấy 80 đơn hàng bằng 1 query, rồi vòng lặp duyệt 80 đơn và chạm lines của từng đơn (mỗi lần chạm thêm 1 query). Đoán tổng số query in ra.`,
  code: `public class Main {
  public static void main(String[] args) {
    int orders = 80;
    int queries = 1;
    for (int i = 0; i < orders; i++) {
      queries++;
    }
    System.out.println(queries);
  }
}`,
  options: ['80', '1', '2', '81'],
  answer: 3,
  explain: `**Vì sao đúng là 81:** 1 query lấy danh sách 80 order, cộng thêm 80 query lấy lines cho từng order (mỗi vòng lặp thêm 1) = 81. Mỗi query chỉ khoảng 1 ms trong database nhưng còn tốn round-trip mạng (đi và về giữa ứng dụng và database) và thời gian lấy connection từ pool (tập kết nối mở sẵn để tái sử dụng), nên 81 query có thể biến API 10 ms thành 150 ms.

**Vì sao các phương án khác sai:**
- 80: chỉ đếm số query con, quên mất query cha ban đầu.
- 1: là số query của fetch join hoặc DTO projection — cách sửa N+1 chứ không phải code đang chạy.
- 2: là số query của hai query IN (một cha, một con) hoặc batch với một lô — code này không gom lô.

**Tại sao test đơn giản bỏ lọt:** test chỉ có 1 order thì chỉ thấy 2 query, trông rất bình thường. Muốn bắt N+1 phải tạo nhiều order và kiểm tra số query không tăng theo số order.`
},
{
  id: 'step-jpa-020',
  lesson: 'lesson-jpa-012',
  heading: 'Phát hiện N+1 trong production',
  type: 'order',
  prompt: `Sắp xếp các bước phát hiện N+1 trong production theo thứ tự hợp lý, từ dấu hiệu ban đầu đến việc chặn tái diễn. APM là công cụ theo dõi hiệu năng (ví dụ Datadog, New Relic) ghi lại trace của request và các span gọi database; statistics là bộ đếm của Hibernate về số query, số entity đã nạp.`,
  lines: [
    'Bật log SQL của Hibernate (logger org.hibernate.SQL ở mức DEBUG) hoặc xem các span database trên APM khi một request bị chậm',
    'Thấy hàng loạt câu SELECT giống hệt nhau, chỉ khác tham số order_id, với số lượng tỷ lệ thuận theo số entity cha',
    'Xác nhận bằng hibernate.generate_statistics (queryExecutionCount, entityLoadCount tăng theo số cha) hoặc đếm số query mỗi request trên APM',
    'Viết integration test với nhiều entity cha (ví dụ 20 đơn, mỗi đơn vài lines) và assert số query không tăng theo số cha',
    'Sửa theo use case: fetch join hoặc EntityGraph cho trang chi tiết, batch fetching hoặc hai query IN cho danh sách, DTO projection cho màn hình chỉ đọc'
  ],
  explain: `**Thứ tự đúng:** quan sát log/APM → nhận ra mẫu query lặp theo số cha → xác nhận bằng statistics/đo đạc → bổ sung test hồi quy → chọn cách sửa phù hợp use case.

**Vì sao làm theo thứ tự này:** log SQL là nơi thấy rõ nhất N+1 (hàng loạt SELECT order_line WHERE order_id = ?). Statistics hoặc APM giúp định lượng thay vì đoán. Test hồi quy với nhiều cha rất quan trọng vì test một vài dòng dữ liệu không làm lộ N+1. Cuối cùng mới chọn giải pháp: trang chi tiết ít cha dùng fetch join/EntityGraph (1 query); danh sách lớn dùng batch fetching hoặc hai query IN (kiểm soát số query, phân trang an toàn); màn hình chỉ đọc dùng DTO projection (object chỉ chứa cột cần, không dính persistence context nên không bao giờ N+1). Đừng chọn EAGER để chữa N+1 vì EAGER không bảo đảm dùng JOIN.`
},
{
  id: 'step-jpa-021',
  lesson: 'lesson-jpa-012',
  heading: 'Ví dụ đời thực: API đơn hàng chậm từ 50 ms lên 2 giây',
  type: 'tapline',
  prompt: `Endpoint GET /orders lấy danh sách đơn hàng trạng thái PAID rồi tính tổng số dòng hàng. Đoạn code chạy đúng nhưng trên production 200 đơn sinh 201 query nên API chậm từ 50 ms lên 2 giây. Chạm vào 2 dòng gây ra N+1: câu JPQL thiếu tải collection và dòng truy cập lines trong vòng lặp.`,
  code: `@Query("SELECT o FROM Order o WHERE o.status = :status")
List<Order> findOrders(@Param("status") String status);

List<Order> orders = repo.findOrders("PAID");
for (Order o : orders) {
    total += o.getLines().size();
}`,
  bad: [1, 6],
  explain: `**Hai dòng gây lỗi:**
- Dòng 1: câu JPQL chỉ SELECT từ bảng orders, không JOIN FETCH o.lines, nên lines vẫn là collection LAZY chưa được tải.
- Dòng 6: {{o.getLines().size()}} chạm vào collection lazy của từng order trong vòng lặp → mỗi order Hibernate chạy thêm một SELECT order_line WHERE order_id = ?. Với 200 đơn: 1 + 200 = 201 query.

**Cách sửa:**
- Trang chi tiết, ít đơn: thêm {{JOIN FETCH o.lines}} vào câu JPQL hoặc gắn {{@EntityGraph(attributePaths = "lines")}} lên method repository → 1 query JOIN (Hibernate 6 tự loại parent trùng).
- Danh sách lớn có phân trang: không fetch join collection trực tiếp với Pageable (Hibernate sẽ tải toàn bộ rồi cắt trong RAM, cảnh báo HHH90003004 và nguy cơ OOM). Thay vào đó phân trang chỉ trên order (query 1), rồi tải lines cho các id đó bằng batch fetching (@BatchSize hoặc default_batch_fetch_size) hoặc query IN (query 2).
- Màn hình chỉ đọc: dùng DTO projection chọn đúng cột cần hiển thị.

**Kết quả thường thấy sau khi sửa:** từ 201 query giảm còn 2 query, response từ khoảng 2 giây xuống khoảng 40–80 ms.`
},
{
  id: 'step-jpa-022',
  lesson: 'lesson-jpa-013',
  heading: 'Tại sao merge không làm object đầu vào thành managed?',
  type: 'predict',
  prompt: `merge(detached) tìm hoặc nạp instance managed (đang được persistence context theo dõi) cùng id, chép state của object bạn đưa vào sang instance đó rồi trả về instance managed. Object bạn truyền vào vẫn là detached nên setter trên nó không được theo dõi. Đoạn Java mô phỏng: managedOrder là instance Hibernate quản lý, merge chép status rồi trả về managedOrder; sau đó code sửa status trên object detached. Đoán kết quả in ra.`,
  code: `public class Main {
  static class Order {
    long id; String status;
    Order(long id, String status) { this.id = id; this.status = status; }
  }
  static Order managedOrder = new Order(1, "NEW");
  static Order merge(Order detached) {
    managedOrder.status = detached.status;
    return managedOrder;
  }
  public static void main(String[] args) {
    Order detached = new Order(1, "PAID");
    Order managed = merge(detached);
    detached.status = "CANCELLED";
    System.out.println(managed.status + " " + (managed == detached));
  }
}`,
  options: ['CANCELLED true', 'CANCELLED false', 'PAID true', 'PAID false'],
  answer: 3,
  explain: `**Vì sao đúng là PAID false:** lúc merge, state PAID của detached được chép sang managedOrder nên managed.status = PAID. Dòng {{detached.status = "CANCELLED"}} chỉ sửa object detached; managedOrder không đổi vì đây là hai object khác nhau ({{managed == detached}} là false). Kết quả: PAID false.

**Vì sao các phương án khác sai:**
- CANCELLED true: hiểu sai rằng merge biến chính object truyền vào thành managed; thực tế merge trả về instance managed của Hibernate, khác object đầu vào.
- CANCELLED false: vẫn tin setter trên detached ảnh hưởng tới managed (nếu ảnh hưởng thì cũng sai về danh tính object).
- PAID true: đúng là status PAID nhưng sai {{managed == detached}} — merge không trả lại cùng tham chiếu.

**Vì sao Hibernate làm vậy:** nó cần mỗi id chỉ có một instance managed trong identity map để dirty checking và snapshot nhất quán. Object do ứng dụng tạo (từ JSON, DTO) có thể đang được chia sẻ ở nơi khác hoặc là object bất biến, nên Hibernate giữ instance riêng của nó và chép dữ liệu vào. Vì thế luôn dùng kết quả trả về: {{order = repo.save(order)}}.`
},
{
  id: 'step-jpa-023',
  lesson: 'lesson-jpa-013',
  heading: 'Chuyển trạng thái thực tế',
  type: 'order',
  prompt: `Sắp xếp các bước của luồng cập nhật một đơn hàng nhận từ JSON bằng merge (entity đã có id, không nằm trong persistence context). Entity ở đây là object Java ánh xạ một hàng database; detached nghĩa là từng managed nhưng context đã đóng, clear hoặc object được dựng mới từ dữ liệu client.`,
  lines: [
    'Controller nhận JSON, deserialize thành Order có id = 1: object mới tạo bằng new, không nằm trong context (transient, được dùng như detached)',
    'Service gọi Order managed = em.merge(order): Hibernate nạp hàng id = 1 (nếu chưa có trong context) thành instance managed rồi chép state từ order sang',
    'Sửa tiếp trên instance managed (ví dụ managed.setTotal(500)): instance này đang được theo dõi nên sẽ được dirty checking lúc flush',
    'Lúc flush, Hibernate so managed với snapshot và sinh UPDATE; commit xong context bị xoá nên cả managed lẫn order đều không còn managed',
    'Trả về giá trị của merge/ repo.save cho tầng gọi (ví dụ return repo.save(order)), không trả object detached ban đầu'
  ],
  explain: `**Thứ tự đúng:** nhận dữ liệu tạo object ngoài context → merge để có instance managed và chép state → nếu còn sửa thì sửa trên instance managed → flush sinh UPDATE, commit xoá context → trả instance managed/giá trị trả về.

**Vì sao quan trọng:** merge trả về một instance managed MỚI (hoặc instance đã có trong context), không phải object bạn truyền vào. Nếu sau merge bạn sửa object cũ (detached), thay đổi đó bị bỏ qua vì context không theo dõi nó. Ngược lại nếu bạn gọi {{repo.save(order)}} mà không gán lại kết quả, bạn đang giữ object detached và mọi setter tiếp theo cũng bị bỏ qua. Quy tắc thực dụng: {{order = repo.save(order)}} rồi dùng biến order đó; hoặc set đủ dữ liệu trước khi gọi save.`
},
{
  id: 'step-jpa-024',
  lesson: 'lesson-jpa-013',
  heading: 'Bẫy production hay gặp',
  type: 'tapline',
  prompt: `Method cập nhật đơn hàng gọi repo.save(detached) nhưng bỏ qua giá trị trả về rồi sửa tiếp trên object cũ. Response vẫn 200 nhưng trạng thái CONFIRMED không được lưu. Chạm vào 2 dòng gây mất cập nhật: dòng bỏ qua kết quả save và dòng setter trên object detached.`,
  code: `@Transactional
public Order update(OrderDto dto) {
    Order detached = mapper.toEntity(dto);
    repo.save(detached);
    detached.setStatus("CONFIRMED");
    return detached;
}`,
  bad: [4, 5],
  explain: `**Hai dòng gây lỗi:**
- Dòng 4: {{repo.save(detached)}} với entity đã có id sẽ gọi merge, Hibernate trả về instance managed mới nhưng bạn bỏ qua nó.
- Dòng 5: {{detached.setStatus("CONFIRMED")}} chạy trên object detached, persistent context không theo dõi nên không có dirty checking và không sinh UPDATE cho thay đổi này. Dữ liệu CONFIRMED mất lặng lẽ, không có exception.

**Cách sửa:**
- {{Order managed = repo.save(detached); managed.setStatus("CONFIRMED"); return managed;}}
- Hoặc set status trước rồi save một lần: {{detached.setStatus("CONFIRMED"); return repo.save(detached);}}
- Nếu chỉ cần cập nhật một field mà không muốn nạp/merge toàn entity, dùng {{@Modifying @Query}} hoặc DTO projection cho câu UPDATE có kiểm soát.

**Các bẫy cùng họ trong bài:** sửa entity sau commit (context đã đóng, entity thành detached, setter bị bỏ qua); merge quên dùng kết quả; cascade MERGE khác cascade PERSIST (muốn merge con khi merge cha phải có CascadeType.MERGE hoặc ALL); persist entity có id gây EntityExistsException.`
},
{
  id: 'step-jpa-025',
  lesson: 'lesson-jpa-014',
  heading: 'Identity map: bản đồ danh tính trong context',
  type: 'predict',
  prompt: `Identity map là map khoá (loại entity, id) tới instance trong persistence context; nhờ nó cùng một id trong một transaction trả về cùng object và lần đọc thứ hai không cần SQL. Đoạn Java mô phỏng find(7) hai lần rồi sửa name qua biến a1. Đoán kết quả in ra.`,
  code: `import java.util.*;
public class Main {
  static Map<Long, Account> identityMap = new HashMap<>();
  static class Account {
    long id; String name;
    Account(long id, String name) { this.id = id; this.name = name; }
  }
  static Account find(long id) {
    if (identityMap.containsKey(id)) return identityMap.get(id);
    Account a = new Account(id, "Lan");
    identityMap.put(id, a);
    return a;
  }
  public static void main(String[] args) {
    Account a1 = find(7);
    Account a2 = find(7);
    a1.name = "Mai";
    System.out.println((a1 == a2) + " " + a2.name);
  }
}`,
  options: ['true Mai', 'false Mai', 'true Lan', 'false Lan'],
  answer: 0,
  explain: `**Vì sao đúng là true Mai:** lần find(7) đầu tiên chưa có trong identityMap nên tạo Account id 7 name Lan, đưa vào map và trả về. Lần thứ hai thấy map đã có id 7 nên trả về đúng object cũ — {{a1 == a2}} là true. Sửa {{a1.name = "Mai"}} chính là sửa object mà a2 trỏ tới nên a2.name cũng là Mai.

**Vì sao các phương án khác sai:**
- false Mai và false Lan: giả sử mỗi lần find tạo object mới (như không có identity map). Nếu vậy sửa a1 không ảnh hưởng a2, và Hibernate cũng không biết cập nhật object nào khi flush.
- true Lan: đúng là cùng object nhưng sai giá trị — nếu cùng object thì sửa a1.name kéo theo a2.name.

**Ý nghĩa:** identity map bảo đảm tính đồng nhất trong một transaction: một hàng database chỉ được đại diện bởi một object Java. Cache này chỉ sống trong một persistence context; transaction khác có map riêng nên trả instance khác. Đây cũng là lý do merge không thể biến object của bạn thành managed: Hibernate giữ instance riêng trong map để snapshot và dirty checking không bị lẫn.`
},
{
  id: 'step-jpa-026',
  lesson: 'lesson-jpa-014',
  heading: 'Dirty checking: so giá trị, không đếm lần gán',
  type: 'predict',
  prompt: `Dirty checking (kiểm tra thay đổi) chạy lúc flush: so giá trị hiện tại của từng field với snapshot (ảnh chụp giá trị lúc nạp hoặc sau flush trước) bằng equals, không quan tâm bạn gọi setter bao nhiêu lần. Đoạn Java đổi current A → B → C → A rồi so với snapshot A. Đoán số câu UPDATE in ra.`,
  code: `import java.util.*;
public class Main {
  public static void main(String[] args) {
    String snapshot = "A";
    String current = "A";
    current = "B";
    current = "C";
    current = "A";
    List<String> sql = new ArrayList<>();
    if (!Objects.equals(snapshot, current)) sql.add("UPDATE");
    System.out.println(sql.size());
  }
}`,
  options: ['Không sinh UPDATE nào', '1 câu UPDATE', '2 câu UPDATE', '3 câu UPDATE'],
  answer: 0,
  explain: `**Vì sao đúng là không sinh UPDATE nào:** sau ba lần gán, giá trị cuối cùng của current là A, bằng snapshot ban đầu A. Dirty checking so giá trị hiện tại với snapshot nên kết luận không đổi và không sinh SQL nào — đúng bằng hành vi Hibernate: database chỉ quan tâm giá trị cuối cùng, không quan tâm số lần gán.

**Vì sao các phương án khác sai:**
- 1, 2, 3 câu UPDATE: đều là đếm số lần gọi setter (đổi B, đổi C, đổi A) — hoặc đếm số lần đổi trung gian. Hibernate không ghi log setter; tới lúc flush nó chỉ có một ảnh snapshot và một state hiện tại để so. Nếu bạn gán A → B thì mới có 1 UPDATE; gán thêm C rồi quay lại A thì UPDATE đó không còn cần thiết.

**Lưu ý với kiểu dữ liệu phức tạp:** dirty checking so bằng equals. Với kiểu mutable như Date, nếu sửa nội bộ object (ví dụ date.setTime) thì snapshot là bản sao giá trị nên vẫn phát hiện được; nhưng với collection, Hibernate có cách theo dõi riêng (collection dirty checking) và có thể tốn kém hơn. Vì vậy ưu tiên kiểu bất biến (LocalDate, Instant, record) cho field entity.`
},
{
  id: 'step-jpa-027',
  lesson: 'lesson-jpa-014',
  heading: 'Snapshot: bản sao giá trị, không phải tham chiếu',
  type: 'order',
  prompt: `Sắp xếp các bước Hibernate ghi nhớ snapshot (ảnh chụp giá trị các field lúc nạp) và dùng nó để dirty checking khi flush. Snapshot là bản sao giá trị, không phải tham chiếu tới cùng object entity.`,
  lines: [
    'Khi nạp entity (find hoặc query), Hibernate tạo object Java và lưu snapshot: bản sao giá trị từng field (String, int, Long…), không phải tham chiếu tới object entity',
    'Bạn gọi setter: chỉ object entity trong RAM đổi; snapshot vẫn giữ giá trị cũ vì nó là bản sao giá trị độc lập',
    'Lúc flush, Hibernate duyệt identity map và so từng field hiện tại với snapshot bằng equals',
    'Field nào khác snapshot thì đánh dấu dirty và Hibernate sinh câu UPDATE cho entity đó',
    'Sau khi gửi SQL thành công, Hibernate ghi đè snapshot bằng giá trị hiện tại để lần flush sau không sinh UPDATE lặp lại'
  ],
  explain: `**Thứ tự đúng:** nạp entity + chụp snapshot giá trị → setter chỉ đổi object trong RAM → flush so current với snapshot → khác thì sinh UPDATE → ghi đè snapshot để chốt trạng thái mới.

**Vì sao snapshot phải là bản sao giá trị, không phải tham chiếu:** nếu snapshot chỉ trỏ tới cùng object entity, khi setter đổi field thì snapshot cũng đổi theo và dirty checking sẽ không bao giờ thấy khác biệt — entity sửa xong không bao giờ có UPDATE. Cấu trúc giản lược trong Hibernate là EntityEntry chứa loadedState (mảng giá trị các field lúc load). Việc ghi đè snapshot sau flush cũng quan trọng: nếu quên, mỗi lần flush sau entity vẫn bị coi là đã đổi và Hibernate lại gửi UPDATE trùng lặp.`
},
{
  id: 'step-jpa-028',
  lesson: 'lesson-jpa-014',
  heading: 'Transaction dài, import lớn: flush rồi clear theo chunk',
  type: 'blank',
  prompt: `Import lớn phải chia chunk (ví dụ 500 entity mỗi lô) để persistence context không phình RAM (mỗi entity managed tốn bộ nhớ cho cả object lẫn snapshot). Điền tên method cần gọi TRƯỚC clear() để thay đổi của chunk được gửi xuống database; nếu không, thay đổi chưa gửi sẽ bị mất khi clear.`,
  code: `for (int i = 0; i < rows.size(); i++) {
    em.persist(toEntity(rows.get(i)));
    if ((i + 1) % 500 == 0) {
        em.___();
        em.clear();
    }
}`,
  blanks: [['flush']],
  explain: `**Đáp án là flush:** {{em.flush()}} gửi các câu INSERT/UPDATE đang chờ xuống database trong transaction hiện tại; sau đó {{em.clear()}} gỡ toàn bộ entity khỏi persistence context, giải phóng object và snapshot để RAM không tăng mãi. Đảo thứ tự (clear trước flush) sẽ xoá các thay đổi trong RAM trước khi chúng được gửi — dữ liệu mất lặng lẽ.

**Chi tiết thực tế:** sau vòng lặp cần flush() lần nữa cho phần chunk cuối còn sót (chunk dưới 500 entity không kích hoạt điều kiện if). Nếu cần tốc độ ghi hơn nữa cho import hàng loạt, có thể dùng JDBC batch (hibernate.jdbc.batch_size) kèm ID strategy phù hợp (SEQUENCE, tránh IDENTITY vì IDENTITY không batch được) hoặc StatelessSession. Với phần chỉ đọc, @Transactional(readOnly = true) báo Hibernate bỏ snapshot và dirty checking để tiết kiệm RAM/CPU.`
},
{
  id: 'step-jpa-029',
  lesson: 'lesson-jpa-015',
  heading: 'Hiểu N+1 từ gốc',
  type: 'predict',
  prompt: `N+1 = 1 query lấy N entity cha cộng thêm N query cho collection con khi duyệt. Đoạn Java mô phỏng: lấy 200 đơn hàng bằng 1 query, rồi vòng lặp chạm lines của từng đơn (mỗi lần thêm 1 query). Đoán tổng số query in ra.`,
  code: `public class Main {
  public static void main(String[] args) {
    int orders = 200;
    int queries = 1;
    for (int i = 0; i < orders; i++) {
      queries += 1;
    }
    System.out.println(queries);
  }
}`,
  options: ['200', '1', '201', '2'],
  answer: 2,
  explain: `**Vì sao đúng là 201:** 1 query cho danh sách 200 order + 200 query cho lines của từng order = 201. Với round-trip khoảng 1 ms mỗi query, riêng database đã tốn khoảng 200 ms, cộng thời gian chờ connection pool (tập kết nối sẵn dùng chung) và parse SQL ở database nên API chậm đi rõ rệt khi dữ liệu production nhiều hơn test.

**Vì sao các phương án khác sai:**
- 200: chỉ đếm N query con, bỏ query cha.
- 1: là số query của fetch join/EntityGraph (tải collection ngay trong query cha).
- 2: là số query của hai query IN hoặc batch nhỏ một lô; code này không gom id để tải theo lô.

**Vì sao N+1 khó thấy khi test:** test chỉ có 1–5 order thì chỉ vài query, nhìn rất nhanh. Dấu hiệu đặc trưng là số query tăng tuyến tính theo số entity cha; muốn phát hiện phải đếm query khi có nhiều cha hoặc xem log SQL/APM.`
},
{
  id: 'step-jpa-030',
  lesson: 'lesson-jpa-015',
  heading: 'Các cách khắc phục: so sánh chi tiết',
  type: 'order',
  prompt: `Sắp xếp các bước của cách sửa N+1 bằng hai query + IN cho một danh sách đơn hàng lớn: không nhân dòng như fetch join nên phân trang an toàn, và kiểm soát hoàn toàn số query. IN là toán tử SQL kiểm tra giá trị thuộc danh sách, ví dụ WHERE order_id IN (1, 2, 3).`,
  lines: [
    'Query 1: lấy danh sách order của trang hiện tại (ví dụ 20 order) bằng repository, chỉ đọc bảng orders',
    'Thu thập id của tất cả order vừa lấy vào một danh sách ids',
    'Query 2: gọi repository một lần với WHERE order_id IN (ids) để lấy toàn bộ lines của các order đó',
    'Gom lines trong RAM theo order_id (ví dụ Map<Long, List<Line>>) rồi ghép vào từng order hoặc DTO',
    'Trả kết quả; không query nào được gọi bên trong vòng lặp nên tổng cộng 2 query bất kể số order'
  ],
  explain: `**Thứ tự đúng:** phân trang/lấy order (query 1) → gom ids → lấy toàn bộ lines bằng một query IN (query 2) → ghép trong RAM → trả kết quả.

**Vì sao chọn cách này cho danh sách lớn:** fetch join collection nhân dòng (order có 3 lines thành 3 dòng) nên khi dùng với phân trang Hibernate phải tải toàn bộ rồi cắt trong RAM (cảnh báo HHH90003004, nguy cơ OOM). Hai query IN tách hẳn thành hai câu nhỏ, phân trang chỉ trên parent nên an toàn. Batch fetching của Hibernate bản chất cũng làm điều tương tự: gom id các entity đang chờ trong persistence context và gửi WHERE order_id IN (...) theo từng lô batchSize.

**Lưu ý khi làm tay:** order không có line vẫn phải có mặt trong map với danh sách rỗng; nếu danh sách order rỗng thì bỏ qua query 2; một số database giới hạn số tham số IN (Oracle khoảng 1000, SQL Server khoảng 2100) nên danh sách quá lớn phải chia lô.`
},
{
  id: 'step-jpa-031',
  lesson: 'lesson-jpa-015',
  heading: 'Bài tập 1: Giảm N+1 xuống hai query với repo đếm lượt gọi',
  type: 'tapline',
  prompt: `Repo đếm số lần gọi orders() và lines(ids). Yêu cầu của bài: chỉ gọi orders() một lần, gọi lines(ids) một lần với tập id của mọi order (không gọi trong vòng lặp). Đoạn code dưới đây chạy đúng kết quả nhưng vi phạm yêu cầu và vẫn là N+1. Chạm vào dòng gọi lines trong vòng lặp.`,
  code: `List<Order> orders = repo.orders();
Map<Long, List<String>> result = new HashMap<>();
for (Order o : orders) {
    List<String> skus = repo.lines(List.of(o.id));
    result.put(o.id, skus);
}`,
  bad: [4],
  explain: `**Dòng 4 là dòng sai:** {{repo.lines(List.of(o.id))}} gọi repository cho từng order bên trong vòng lặp, tạo ra N query con sau 1 query cha — đúng là N+1. Yêu cầu là hai query tổng cộng.

**Cách sửa:**
1. Lấy orders một lần, nếu rỗng thì trả map rỗng và không gọi lines.
2. Thu tất cả id: {{List<Long> ids = orders.stream().map(o -> o.id).toList();}} (Java 16+ có toList()).
3. Gọi một lần: {{List<Line> all = repo.lines(ids);}}
4. Gom theo orderId trong RAM: dùng Map<Long, List<String>>, khởi tạo mỗi order một list rỗng trước (để order không có line vẫn có mặt trong map), sau đó duyệt all và thêm sku vào list của line.orderId.

**Kết quả:** số lần gọi orders = 1, số lần gọi lines = 1 (hoặc 0 nếu không có order nào). Đây cũng chính là cơ chế bên dưới của batch fetching và là lý do kỹ thuật này không sinh N+1.`
},
{
  id: 'step-jpa-032',
  lesson: 'lesson-jpa-016',
  heading: 'Ví dụ đời thực: API danh sách đơn hàng 5000 đơn',
  type: 'predict',
  prompt: `Với batch fetching (tải theo lô) và batchSize = 100: Hibernate gửi 1 query lấy 5000 order, rồi khi chạm lines nó gom id thành từng lô tối đa 100 id và chạy một query IN cho mỗi lô. Tổng query là 1 + ceil(5000 / 100), với ceil là làm tròn lên. Đoán số query in ra.`,
  code: `public class Main {
  public static void main(String[] args) {
    int orders = 5000;
    int batchSize = 100;
    int queries = 1 + (orders + batchSize - 1) / batchSize;
    System.out.println(queries);
  }
}`,
  options: ['50', '51', '5001', '1'],
  answer: 1,
  explain: `**Vì sao đúng là 51:** 5000 order chia lô 100 id thì cần 5000 / 100 = 50 lô lines, mỗi lô một query IN, cộng 1 query lấy order ban đầu = 51 query. Đây là kết quả trong ví dụ đời thực: response khoảng 180 ms thay vì 5 giây với N+1.

**Vì sao các phương án khác sai:**
- 50: chỉ đếm số lô query lines, quên query lấy 5000 order.
- 5001: là số query N+1 nếu không batch (1 + 5000), rất chậm.
- 1: là số query của fetch join JOIN FETCH — nhưng with 5000 order × 3 lines = 15.000 dòng nhân bản, payload lớn nên chậm hơn batch.

**Lưu ý thực tế:** tăng batchSize giảm số query nhưng phải để ý giới hạn tham số IN của database (Oracle 1000, SQL Server khoảng 2100); batch quá lớn cũng làm câu IN dài và tốn bộ nhớ. Với danh sách rất lớn nên kết hợp phân trang parent và batch fetching.`
},
{
  id: 'step-jpa-033',
  lesson: 'lesson-jpa-016',
  heading: 'N+1: vì sao 1 query parent lại sinh ra hàng trăm query child',
  type: 'order',
  prompt: `Sắp xếp các bước giải thích vì sao duyệt collection LAZY của 80 order lại sinh ra 81 query. Persistent collection là đối tượng proxy của Hibernate giữ chỗ cho collection chưa tải; Session là tên Hibernate gọi EntityManager, nơi giữ persistence context.`,
  lines: [
    'orderRepo.findAll() chạy 1 SELECT lấy 80 order; vì @OneToMany mặc định LAZY nên Hibernate chưa đọc lines lúc này',
    'Field lines của mỗi order là persistent collection (ví dụ PersistentBag) đang rỗng, còn giữ liên kết tới Session để tải sau',
    'Vòng lặp gọi o.getLines().size() trên order đầu tiên: collection chưa khởi tạo nên nhờ Session chạy SELECT * FROM order_line WHERE order_id = ?',
    'Lặp lại cho từng order còn lại: mỗi order phát thêm một SELECT nữa vì mỗi câu chỉ lấy lines của đúng một order_id',
    'Kết quả 1 query cha + 80 query con = 81 query; mỗi query tốn round-trip mạng và thời gian lấy connection nên tổng thời gian phình to'
  ],
  explain: `**Thứ tự đúng:** query cha (không tải collection) → collection giữ chỗ chưa khởi tạo → truy cập lần đầu trên một order kích hoạt query cho order đó → lặp cho từng order → tổng 1 + N query.

**Vì sao gọi là N+1 chứ không phải lỗi SQL:** từng câu SQL đều nhanh và đúng; vấn đề là số câu tỷ lệ thuận với số entity cha. Test một vài order không thấy rõ, lên production 80–5000 order mới bộc lộ. LAZY chỉ trì hoãn thời điểm tải chứ không chữa N+1; EAGER cũng không có nghĩa là JOIN nên với JPQL vẫn có thể N+1. Giải pháp: fetch join/EntityGraph (1 query, dùng cho trang chi tiết), batch fetching hoặc hai query IN (danh sách lớn, phân trang an toàn), DTO projection (màn hình chỉ đọc).`
},
{
  id: 'step-jpa-034',
  lesson: 'lesson-jpa-016',
  heading: 'Giải pháp 1: Fetch join — 1 query',
  type: 'blank',
  prompt: `Điền từ khoá JPQL để tải collection lines ngay trong cùng câu SELECT thay vì để lazy (từ khoá này báo Hibernate nạp luôn association trong cùng query).`,
  code: `@Query("SELECT o FROM Order o JOIN ___ o.lines WHERE o.status = :s")
List<Order> findWithLines(@Param("s") String status);`,
  blanks: [['FETCH', 'fetch']],
  explain: `**Đáp án là FETCH:** {{JOIN FETCH o.lines}} nghĩa là vừa join bảng order_line vừa nạp collection lines vào order ngay trong một query, thay vì chạy thêm query khi truy cập. Hibernate 6 tự loại bỏ parent trùng trong kết quả nên không cần DISTINCT như Hibernate 5.

**Cái giá phải trả:** join nhân dòng — order có 3 lines sẽ xuất hiện 3 dòng trong result set, Hibernate gom lại trong RAM. Vì vậy fetch join phù hợp trang chi tiết ít parent (1–20 order). Khi dùng kèm phân trang (Pageable/setMaxResults), Hibernate không đưa LIMIT xuống SQL mà tải toàn bộ rồi cắt trong RAM, in cảnh báo HHH90003004 và có thể OOM với bảng lớn; muốn chặn sớm bật {{hibernate.query.fail_on_pagination_over_collection_fetch=true}}. Với danh sách lớn hãy phân trang parent rồi tải child bằng batch fetching hoặc hai query IN.`
},
{
  id: 'step-jpa-035',
  lesson: 'lesson-jpa-017',
  heading: 'Vì sao flush rồi clear, theo thứ tự đó',
  type: 'predict',
  prompt: 'Đoạn code import theo chunk nào là ĐÚNG?',
  code: 'public class Main {\n  static class Em {\n    java.util.List<String> pending = new java.util.ArrayList<>();\n    java.util.List<String> db = new java.util.ArrayList<>();\n    void persist(String row) { pending.add(row); }\n    void flush() { db.addAll(pending); pending.clear(); }\n    void clear() { pending.clear(); }\n    int countDb() { return db.size(); }\n  }\n  public static void main(String[] args) {\n    Em em = new Em();\n    String[] rows = {"a", "b", "c"};\n    for (String r : rows) em.persist(r);\n    em.flush();\n    System.out.println("after flush: db=" + em.countDb() + " pending=" + em.pending.size());\n    em.clear();\n    System.out.println("after clear: db=" + em.countDb());\n  }\n}',
  options: ['flush trước persist', 'clear trước flush', 'persist → flush → clear', 'clear → persist → flush'],
  answer: 2,
  explain: '**Đúng là persist → flush → clear:** flush gửi SQL tích luỹ xuống DB trong transaction; clear giải phóng persistence context. Nếu clear trước flush, entity detached nên INSERT/UPDATE chưa gửi bị mất. flush trước persist thì chưa có entity nào để gửi.'
},
{
  id: 'step-jpa-036',
  lesson: 'lesson-jpa-017',
  heading: 'Cơ chế từng bước',
  type: 'order',
  prompt: 'Sắp xếp thứ tự đúng của một chunk import.',
  lines: ['persist(entity)', 'flush() gửi SQL xuống DB', 'clear() giải phóng context', 'lặp chunk tiếp theo'],
  explain: '**Thứ tự bắt buộc:** persist thêm entity vào identity map; flush sinh INSERT/UPDATE và gửi xuống DB; clear xóa identity map + snapshot để entity thành detached; sau đó lặp chunk tiếp. clear trước flush sẽ mất thay đổi chưa gửi.'
},
{
  id: 'step-jpa-037',
  lesson: 'lesson-jpa-017',
  heading: 'Lỗi hay gặp',
  type: 'tapline',
  prompt: 'Chọn dòng sai trong đoạn import.',
  code: 'em.persist(e);\nem.clear();\nem.flush();\nem.commit();',
  bad: [2],
  explain: '**Dòng 2 (clear) đặt trước flush là sai:** clear xóa persistence context nên entity detached, flush không còn theo dõi entity → INSERT chưa gửi bị mất. Sửa: persist → flush → clear.'
},
{
  id: 'step-jpa-038',
  lesson: 'lesson-jpa-018',
  heading: 'Hiểu nhanh: lost update và @Version',
  type: 'blank',
  prompt: 'Điền annotation để Hibernate tự kiểm tra version khi UPDATE.',
  code: '@___\nprivate Long version;',
  blanks: [['Version', 'version']],
  explain: '**Đáp án là @Version:** Hibernate thêm điều kiện WHERE id=? AND version=? vào UPDATE; nếu 0 row affected thì ném OptimisticLockException. Field phải là Long/int/Timestamp.'
},
{
  id: 'step-jpa-039',
  lesson: 'lesson-jpa-018',
  heading: 'Retry đúng cách',
  type: 'predict',
  prompt: 'Khi gặp OptimisticLockException, cách retry đúng là gì?',
  options: ['commit lại transaction cũ', 'đọc lại entity version mới và áp dụng lại ý định trong transaction mới', 'tắt @Version', 'sleep rồi commit'],
  answer: 1,
  explain: '**Phải đọc lại entity với version mới và áp dụng lại ý định trong transaction mới:** transaction cũ đã rollback; entity detached giữ dữ liệu cũ. Tắt @Version mất bảo vệ; sleep không giải quyết xung đột.'
},
{
  id: 'step-jpa-040',
  lesson: 'lesson-jpa-019',
  heading: 'Khi nào nên dùng @DynamicUpdate (và khi nào không)',
  type: 'order',
  prompt: 'Sắp xếp cơ chế dirty checking từ load đến UPDATE.',
  lines: ['load entity → Hibernate lưu snapshot', 'setter thay đổi field', 'flush so sánh snapshot', 'sinh UPDATE chỉ cột đã đổi'],
  explain: '**Thứ tự đúng:** load lưu snapshot giá trị ban đầu; setter đổi field trong RAM; flush so sánh snapshot với giá trị hiện tại; Hibernate sinh UPDATE chỉ những cột đã đổi (với @DynamicUpdate) hoặc tất cả cột (mặc định).'
},
{
  id: 'step-jpa-041',
  lesson: 'lesson-jpa-019',
  heading: 'Lỗi hay gặp',
  type: 'tapline',
  prompt: 'Chọn dòng sai trong ví dụ dirty checking.',
  code: 'Order o = em.find(Order.class, 1L);\no.setStatus("PAID");\nem.flush();\n// UPDATE tất cả 45 cột',
  bad: [4],
  explain: '**Dòng 4 comment sai:** mặc định Hibernate sinh UPDATE tất cả cột, không phải chỉ cột đã đổi. Muốn chỉ cột đã đổi cần @DynamicUpdate; nhưng @DynamicUpdate làm mất cache plan và chậm với entity nhiều field.'
},
{
  id: 'step-jpa-042',
  lesson: 'lesson-jpa-020',
  heading: 'Vì sao bulk update làm hỏng optimistic locking',
  type: 'predict',
  prompt: 'Bulk UPDATE (executeUpdate) có tự tăng @Version không?',
  options: ['Có, tự tăng', 'Không, bỏ qua @Version', 'Tùy DB', 'Chỉ khi có WHERE version'],
  answer: 1,
  explain: '**Bulk update bỏ qua @Version:** Hibernate không load entity, không kiểm tra version, không tăng version. Vì vậy hai bulk update xen kẽ không phát hiện xung đột → lost update. Cần tự thêm WHERE version = :v hoặc tránh bulk cho dữ liệu tranh chấp.'
},
{
  id: 'step-jpa-043',
  lesson: 'lesson-jpa-020',
  heading: 'Cơ chế retry đúng',
  type: 'blank',
  prompt: 'Điền exception phải bắt khi retry optimistic lock.',
  code: 'try { ... } catch (___ e) { retry(); }',
  blanks: [['OptimisticLockException', 'org.hibernate.StaleObjectStateException']],
  explain: '**Đáp án là OptimisticLockException (hoặc StaleObjectStateException):** bắt exception này để retry trong transaction mới. Không bắt Exception chung vì che lỗi khác; giới hạn số lần retry + backoff để tránh vòng lặp vô hạn.'
},
{
  id: 'step-jpa-044',
  lesson: 'lesson-jpa-021',
  heading: 'Identity map: cùng id, cùng instance',
  type: 'predict',
  prompt: 'Trong cùng persistence context, find cùng id hai lần trả về gì?',
  options: ['Hai object khác nhau', 'Cùng instance (== true)', 'null lần thứ hai', 'Exception'],
  answer: 1,
  explain: '**Cùng instance:** identity map đảm bảo trong một context, cùng id trả cùng object (==). Đây là lý do dirty checking hoạt động: Hibernate theo dõi chính object đó và so snapshot.'
},
{
  id: 'step-jpa-045',
  lesson: 'lesson-jpa-021',
  heading: 'Snapshot là bản sao giá trị, không phải tham chiếu',
  type: 'order',
  prompt: 'Sắp xếp cơ chế dirty checking theo field.',
  lines: ['load entity, lưu snapshot giá trị', 'setter đổi field', 'flush so sánh snapshot với giá trị hiện tại', 'sinh UPDATE chỉ field đã đổi'],
  explain: '**Thứ tự đúng:** load lưu snapshot (bản sao giá trị, không phải tham chiếu); setter đổi field trong object; flush so sánh snapshot với giá trị hiện tại; Hibernate sinh UPDATE chỉ field đã đổi.'
},
{
  id: 'step-jpa-046',
  lesson: 'lesson-jpa-021',
  heading: 'Flush khác commit; commit làm entity thành detached',
  type: 'tapline',
  prompt: 'Chọn dòng sai trong đoạn code.',
  code: 'em.persist(e);\nem.flush();\nem.commit();\ne.setName("x"); // sinh UPDATE',
  bad: [4],
  explain: '**Dòng 4 sai:** sau commit, entity detached; setter chỉ đổi RAM, không sinh SQL. Muốn UPDATE phải load lại trong context mới hoặc persist lại.'
},
{
  id: 'step-jpa-047',
  lesson: 'lesson-jpa-022',
  heading: 'Lost update giữa hai request HTTP: cả hai đọc cùng version',
  type: 'predict',
  prompt: 'Hai request cùng đọc version 1 rồi cùng UPDATE: điều gì xảy ra nếu KHÔNG có @Version?',
  options: ['DB từ chối', 'Lost update: request sau ghi đè request trước', 'Exception', 'Cả hai commit được nhưng version tăng'],
  answer: 1,
  explain: '**Lost update:** không có @Version, DB nhận UPDATE cuối cùng ghi đè, thay đổi của request trước mất. @Version thêm điều kiện version để phát hiện xung đột.'
},
{
  id: 'step-jpa-048',
  lesson: 'lesson-jpa-022',
  heading: '@Version và câu UPDATE có điều kiện version',
  type: 'blank',
  prompt: 'Điền phần WHERE để UPDATE chỉ thành công nếu version khớp.',
  code: 'UPDATE orders SET status=:s, version=version+1 WHERE id=:id AND version=___',
  blanks: [[':version', ':v', 'version']],
  explain: '**Đáp án là :version (hoặc :v):** Hibernate sinh WHERE id=? AND version=?; nếu 0 row affected thì ném OptimisticLockException. Đây là cơ chế phát hiện xung đột.'
},
{
  id: 'step-jpa-049',
  lesson: 'lesson-jpa-022',
  heading: 'Retry đúng cách: transaction mới, đọc version mới, áp dụng lại ý định',
  type: 'order',
  prompt: 'Sắp xếp các bước retry đúng khi gặp xung đột optimistic.',
  lines: ['bắt OptimisticLockException', 'mở transaction mới', 'đọc lại entity với version mới', 'áp dụng lại ý định và commit'],
  explain: '**Thứ tự đúng:** bắt exception; mở transaction mới (transaction cũ rollback); đọc lại entity với version mới; áp dụng lại ý định (không dùng object cũ) rồi commit. Giới hạn số lần retry + backoff.'
},
{
  id: 'step-jpa-050',
  lesson: 'lesson-jpa-023',
  heading: 'Thứ tự thực thi trong một flush',
  type: 'order',
  prompt: 'Sắp xếp thứ tự callback trong một flush (removed → persisted → dirty).',
  lines: ['@PreRemove → DELETE → @PostRemove', '@PrePersist → INSERT → @PostPersist', 'so snapshot → @PreUpdate → UPDATE → @PostUpdate'],
  explain: '**Thứ tự đúng:** removed trước, newly persisted sau, dirty updates cuối. @PostLoad chạy riêng khi nạp, không trong flush.'
},
{
  id: 'step-jpa-051',
  lesson: 'lesson-jpa-023',
  heading: 'Quy tắc vàng: KHÔNG được dùng EntityManager trong callback',
  type: 'tapline',
  prompt: 'Chọn dòng vi phạm spec (gọi EntityManager trong callback).',
  code: '@PreUpdate\nvoid onUpdate() {\n  em.persist(new AuditLog());\n  updatedAt = LocalDateTime.now();\n}',
  bad: [3],
  explain: 'Gọi em.persist trong callback là cấm; chỉ được đọc field của entity. Audit nên phát Spring event, listener @TransactionalEventListener(AFTER_COMMIT) mới ghi.'
},
{
  id: 'step-jpa-052',
  lesson: 'lesson-jpa-023',
  heading: 'Callback listener tách riêng',
  type: 'predict',
  prompt: 'Đoán kết quả in ra.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    int cb = 6;\n    System.out.println(cb);\n  }\n}',
  options: ['5', '6', '7', '0'],
  answer: 1,
  explain: 'JPA có 6 callback vòng đời: PrePersist, PostPersist, PreRemove, PostRemove, PreUpdate, PostUpdate (chưa kể PostLoad). In 6.'
},
{
  id: 'step-jpa-053',
  lesson: 'lesson-jpa-024',
  heading: 'Ba chế độ pessimistic lock trong JPA',
  type: 'predict',
  prompt: 'Đoán câu SQL sinh ra cho PESSIMISTIC_READ.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    String sql = "SELECT ... FOR SHARE";\n    System.out.println(sql.contains("SHARE"));\n  }\n}',
  options: ['false', 'true', 'lỗi compile', 'null'],
  answer: 1,
  explain: 'PESSIMISTIC_READ sinh SELECT ... FOR SHARE (khóa chia sẻ), cho phép đọc cùng lúc nhưng chặn ghi.'
},
{
  id: 'step-jpa-054',
  lesson: 'lesson-jpa-024',
  heading: 'NOWAIT và SKIP LOCKED: tránh chờ vô tận',
  type: 'blank',
  prompt: 'Điền mệnh đề bỏ qua hàng đang bị khóa (dùng cho worker queue).',
  code: 'SELECT ... FOR UPDATE ___',
  blanks: [['SKIP LOCKED']],
  explain: 'SKIP LOCKED bỏ qua hàng bị khóa, không lỗi; NOWAIT thì ném exception ngay.'
},
{
  id: 'step-jpa-055',
  lesson: 'lesson-jpa-024',
  heading: 'Deadlock: khi hai transaction khóa ngược thứ tự',
  type: 'order',
  prompt: 'Sắp xếp cách tránh deadlock khi lock nhiều hàng.',
  lines: ['sắp xếp id tăng dần', 'lock hàng theo thứ tự id', 'commit hoặc rollback', 'giải phóng khóa'],
  explain: '**Thứ tự đúng:** sort id → lock theo thứ tự cố định → xử lý → commit giải phóng. Tránh hai transaction lock ngược thứ tự.'
},
{
  id: 'step-jpa-056',
  lesson: 'lesson-jpa-025',
  heading: 'Ba chế độ và hệ quả',
  type: 'predict',
  prompt: 'Dùng COMMIT, sửa entity rồi query JPQL. Truy vấn thấy gì?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    boolean flushed = false; // COMMIT chưa flush\n    System.out.println(flushed ? "moi" : "cu");\n  }\n}',
  options: ['cu', 'moi', 'lỗi', 'null'],
  answer: 0,
  explain: 'COMMIT chỉ flush lúc commit, nên truy vấn giữa chừng đọc dữ liệu cũ (thay đổi nằm trong RAM).'
},
{
  id: 'step-jpa-057',
  lesson: 'lesson-jpa-025',
  heading: 'Cơ chế từng bước: truy vấn kích hoạt auto-flush',
  type: 'blank',
  prompt: 'Điền FlushMode mặc định của Hibernate.',
  code: 'FlushMode mode = FlushMode.___;',
  blanks: [['AUTO']],
  explain: 'Mặc định AUTO: flush trước commit và trước truy vấn JPQL/HQL có thể bị ảnh hưởng.'
},
{
  id: 'step-jpa-058',
  lesson: 'lesson-jpa-026',
  heading: 'Lost update và vì sao version chặn được',
  type: 'predict',
  prompt: 'Hai request cùng version=5, A lưu thành công (v6), B lưu với v5. Kết quả B?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    int affected = 0; // UPDATE WHERE version=5 khi DB đã v6\n    System.out.println(affected == 0 ? "exception" : "ok");\n  }\n}',
  options: ['exception', 'ok', 'retry', 'null'],
  answer: 0,
  explain: 'UPDATE WHERE version=5 ảnh hưởng 0 hàng → OptimisticLockException.'
},
{
  id: 'step-jpa-059',
  lesson: 'lesson-jpa-026',
  heading: 'Retry theo ý định hay trả 409',
  type: 'order',
  prompt: 'Sắp xếp retry đúng sau OptimisticLockException.',
  lines: ['bắt exception', 'mở transaction mới', 'đọc version mới', 'áp dụng lại ý định và commit'],
  explain: '**Thứ tự đúng:** bắt exception; transaction mới (cũ đã rollback-only); đọc state mới; áp dụng lại ý định (cộng delta) rồi commit, có giới hạn.'
},
{
  id: 'step-jpa-060',
  lesson: 'lesson-jpa-026',
  heading: 'Entity mới: version 0 hoặc null',
  type: 'tapline',
  prompt: 'Chọn dòng sai: retry trong cùng transaction.',
  code: 'try { save(e); } catch (OptimisticLockException ex) {\n  save(e); // thử lại\n}',
  bad: [2],
  explain: 'Transaction hiện đã rollback-only, retry trong nó vô ích. Phải mở transaction mới.'
},
{
  id: 'step-jpa-061',
  lesson: 'lesson-jpa-027',
  heading: 'REQUIRED và REQUIRES_NEW',
  type: 'predict',
  prompt: 'REQUIRES_NEW persistence context thế nào?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    String ctx = "moi";\n    System.out.println(ctx);\n  }\n}',
  options: ['moi', 'chung', 'khong', 'cu'],
  answer: 0,
  explain: 'REQUIRES_NEW treo context ngoài, mở context mới nạp lại từ DB, commit riêng.'
},
{
  id: 'step-jpa-062',
  lesson: 'lesson-jpa-027',
  heading: 'Vì sao entity outer thành "cũ" trong REQUIRES_NEW',
  type: 'blank',
  prompt: 'Điền propagation join context đang mở (dùng chung).',
  code: 'Propagation.___;',
  blanks: [['REQUIRED']],
  explain: 'REQUIRED (mặc định) tham gia transaction đang mở, dùng chung persistence context.'
},
{
  id: 'step-jpa-063',
  lesson: 'lesson-jpa-028',
  heading: '@Version bảo vệ một hàng, không phải cả aggregate',
  type: 'predict',
  prompt: '@Version trên Order có bảo vệ collection OrderLine không?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    boolean protect = false;\n    System.out.println(protect);\n  }\n}',
  options: ['true', 'false', 'null', 'lỗi'],
  answer: 1,
  explain: '@Version chỉ bảo vệ một hàng; sửa con không tăng version cha. Muốn bảo vệ từng dòng phải đặt @Version trên entity con.'
},
{
  id: 'step-jpa-064',
  lesson: 'lesson-jpa-028',
  heading: 'Bất biến trên nhiều dòng: @Version cha không cứu',
  type: 'order',
  prompt: 'Sắp xếp cách bảo vệ invariant nhiều dòng.',
  lines: ['pessimistic lock cha (SELECT FOR UPDATE)', 'hoặc ràng buộc DB (check/trigger)', 'hoặc UPDATE nguyên tử có điều kiện'],
  explain: '**Cách đúng:** lock cha để nối tiếp, hoặc constraint/trigger ở DB, hoặc atomic conditional update. @Version cha không cứu được.'
},
{
  id: 'step-jpa-065',
  lesson: 'lesson-jpa-028',
  heading: 'Vì sao sửa con không tăng version cha',
  type: 'tapline',
  prompt: 'Chọn dòng sai: cho rằng sửa con làm tăng version cha.',
  code: 'order.getLines().get(0).setQty(5);\nflush();\n// version cha tăng tự động',
  bad: [3],
  explain: 'Flush chỉ sinh UPDATE cho bảng con; hàng cha không đổi nên version cha không tăng.'
}
);