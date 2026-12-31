/* JPA lessons use small Java-only models so the exercises run without a database. */
(window.LESSONS = window.LESSONS || []).push(
{
 id:'lesson-jpa-001',track:'jpa',order:1,title:'Persistence context và dirty checking',level:'mid',minutes:25,
 goals:['Giải thích identity map (first-level cache) và vì sao find hai lần cùng id trả về cùng object','Hiểu snapshot và dirty checking: vì sao sửa entity managed không cần gọi save','Phân biệt flush với commit, và các trạng thái new/managed/detached/removed'],
 body:`### Hiểu nhanh: persistence context là "bàn làm việc" của Hibernate
Mỗi {{EntityManager}} (trong Hibernate gọi là {{Session}}) có một **persistence context**: vùng nhớ chứa các entity mà nó đang **quản lý (managed)**. Trong Spring, thường một transaction ({{@Transactional}}) dùng một persistence context. Hãy hình dung đó là bàn làm việc: entity nào đã nằm trên bàn thì Hibernate theo dõi mọi thay đổi trên nó, và đến lúc **flush** sẽ tự ghi các thay đổi xuống database.

### Identity map (first-level cache)
Bên trong persistence context có một map: khoá là (loại entity, id), giá trị là object. Khi gọi {{em.find(Account.class, 7L)}}:
1. Hibernate tra map trước. Nếu đã có, trả về **đúng object đó**, không chạy SQL.
2. Nếu chưa có, chạy SELECT, tạo object, đưa vào map rồi trả về.

Vì vậy trong một transaction, {{find}} hai lần cùng id cho ra cùng một instance ({{a1 == a2}} là true). Nhờ đó không có chuyện hai object khác nhau cùng đại diện một hàng rồi ghi đè lẫn nhau. Cache này chỉ sống trong một persistence context; transaction khác có map riêng. Query JPQL luôn chạy SQL, nhưng hàng nào có id đã nằm trong map thì Hibernate trả lại object managed sẵn có (không ghi đè thay đổi chưa flush của bạn).

### Snapshot và dirty checking
Khi nạp entity, Hibernate lưu thêm một **snapshot**: bản sao giá trị các cột tại lúc đọc. Setter chỉ đổi object Java trong RAM, không chạy SQL. Đến lúc flush, Hibernate duyệt các entity managed, so từng field với snapshot; entity nào có field khác thì sinh UPDATE. Đó là **dirty checking**: với entity đang managed, bạn **không cần** gọi {{save}}.

~~~java
@Transactional
public void rename(long id) {
    Account a = em.find(Account.class, id); // SELECT; a managed, snapshot = {name: "Lan"}
    a.setName("Mai");                       // chỉ đổi object trong RAM, chưa có SQL
}                                           // commit → flush: so snapshot, thấy name khác → UPDATE
~~~

Mặc định Hibernate sinh UPDATE chứa **mọi cột** của entity: câu SQL cố định nên tái dùng được prepared statement. {{@DynamicUpdate}} chỉ đưa cột thay đổi vào UPDATE: có lợi với bảng rất nhiều cột, nhưng mỗi tổ hợp cột là một câu SQL khác nên giảm hiệu quả statement cache. Bytecode enhancement có thể ghi nhận field bị đổi ngay trong setter để khỏi so toàn bộ snapshot, nhưng phải bật trong build; đừng giả định project đã có. Chỉ đổi sau khi đo.

### Flush khác commit
**Flush** = gửi các câu SQL đang chờ xuống database, **bên trong** transaction hiện tại. **Commit** = kết thúc transaction: thay đổi trở nên bền vững và transaction khác mới nhìn thấy. Flush xảy ra:
- tự động trước commit;
- trước một query JPQL/HQL có thể bị ảnh hưởng bởi thay đổi đang chờ (FlushMode AUTO), để query thấy dữ liệu mới nhất;
- khi bạn gọi {{em.flush()}}.

Sau flush, transaction vẫn có thể rollback và mọi SQL đã flush bị huỷ. Vì vậy flush không phải tín hiệu "dữ liệu đã lưu".

| Trạng thái | Nghĩa | Đổi field thì sao? |
|---|---|---|
| New/transient | object vừa {{new}}, chưa persist | không ai theo dõi; cần {{persist}} hoặc cascade |
| Managed | nằm trong persistence context | phát hiện lúc flush, tự UPDATE |
| Detached | từng managed nhưng context đã đóng, clear hoặc detach | không được theo dõi, không tự ghi |
| Removed | đã gọi {{remove}} | DELETE lúc flush |

### Merge không biến object đầu vào thành managed
{{em.merge(detached)}} tìm (hoặc nạp) instance managed cùng id, **chép state** từ object của bạn sang instance đó, rồi trả về instance managed. Object bạn truyền vào **vẫn detached**. Spring Data {{save()}} gọi merge khi entity không "mới" (id khác null), nên hãy dùng giá trị trả về: {{account = repo.save(account)}}.

### Lỗi production hay gặp
- **Transaction dài, import lớn**: mỗi entity managed tốn RAM cho object và snapshot, mỗi lần flush phải so tất cả. Import 1 triệu dòng trong một transaction dễ OOM hoặc flush rất chậm. Cách làm: xử lý theo chunk (ví dụ 500 entity), mỗi chunk {{flush()}} rồi {{clear()}}. Phải flush **trước** clear, nếu không thay đổi chưa gửi sẽ mất.
- **Sửa entity sau clear**: reference cũ đã detached, setter không còn tác dụng gì.
- **Bulk JPQL** ({{UPDATE Account a SET a.status = ...}}) chạy thẳng xuống database, bỏ qua persistence context: entity đang managed vẫn giữ giá trị cũ. Dùng {{@Modifying(clearAutomatically = true)}} hoặc tự clear.
- **Chỉ đọc**: {{@Transactional(readOnly = true)}} giúp Hibernate không giữ snapshot và bỏ dirty checking cho entity đọc ra, tiết kiệm RAM và CPU.

> Bài tập mô phỏng identity map và snapshot bằng Java thuần. Snapshot phải là **bản sao giá trị**: nếu giữ cùng object, setter đổi cả hai và không bao giờ phát hiện thay đổi. Sau flush phải cập nhật snapshot để lần flush sau không lặp lại UPDATE.

### Liên hệ phỏng vấn
Câu hay gặp: "Vì sao sửa entity mà không gọi save vẫn có UPDATE?" Trả lời: entity managed, có snapshot, dirty checking chạy lúc flush. Sau đó nêu flush khác commit, detached không được theo dõi, merge trả về instance khác, và cách xử lý batch lớn bằng flush rồi clear theo chunk.`,
 exercises:[{title:'Identity map và dirty fields',prompt:`Cài {{UnitOfWork}} mô phỏng persistence context:
- {{load(id, name, email)}}: nếu id đã được load thì trả về **cùng object** cũ (bỏ qua name/email truyền vào); nếu chưa thì tạo {{Account}}, lưu vào identity map và lưu snapshot (bản sao giá trị name, email).
- {{flush()}}: với mỗi entity đã load (theo thứ tự load), so field hiện tại với snapshot; trả về map id → danh sách tên field đổi theo thứ tự {{"name"}}, {{"email"}}. Entity không đổi thì không có trong map. Sau flush, cập nhật snapshot của entity đã đổi.`,
 starter:`class Account {long id;String name,email;Account(long i,String n,String e){id=i;name=n;email=e;}}
class UnitOfWork {Account load(long i,String n,String e){throw new UnsupportedOperationException("TODO");} Map<Long,List<String>> flush(){throw new UnsupportedOperationException("TODO");}}`,
 tests:`public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        UnitOfWork u = new UnitOfWork();
        Account a = u.load(1, "A", "a");
        check("identity map returns same object", a == u.load(1, "X", "x"), "load cùng id phải trả cùng instance");
        check("second load keeps original state", "A".equals(a.name), "name = " + a.name + ", mong đợi A");
        Map<Long, List<String>> f = u.flush();
        check("clean flush is empty", f.isEmpty(), "flush = " + f);
        a.name = "B";
        f = u.flush();
        check("detect changed name", List.of("name").equals(f.get(1L)) && f.size() == 1, "flush = " + f);
        f = u.flush();
        check("snapshot updated after flush", f.isEmpty(), "flush lần 2 vẫn báo đổi: " + f);
        Account b = u.load(2, "P", "p");
        a.email = "b"; a.name = "C";
        f = u.flush();
        check("both fields in order name,email", List.of("name", "email").equals(f.get(1L)), "flush = " + f);
        check("untouched entity not flushed", !f.containsKey(2L), "flush = " + f);
        b.email = "q"; b.email = "p";
        f = u.flush();
        check("value changed back is not dirty", f.isEmpty(), "flush = " + f);
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
 reference:`class Account {long id;String name,email;Account(long i,String n,String e){id=i;name=n;email=e;}}
class UnitOfWork {
    Map<Long,Account> m=new LinkedHashMap<>();      // identity map, giữ thứ tự load
    Map<Long,List<String>> s=new HashMap<>();       // snapshot: bản sao giá trị, không phải object
    Account load(long i,String n,String e){
        if(m.containsKey(i))return m.get(i);
        Account a=new Account(i,n,e);m.put(i,a);s.put(i,List.of(n,e));return a;
    }
    Map<Long,List<String>> flush(){
        Map<Long,List<String>> r=new LinkedHashMap<>();
        for(Account a:m.values()){
            List<String> old=s.get(a.id),d=new ArrayList<>();
            if(!Objects.equals(old.get(0),a.name))d.add("name");
            if(!Objects.equals(old.get(1),a.email))d.add("email");
            if(!d.isEmpty()){r.put(a.id,d);s.put(a.id,List.of(a.name,a.email));} // cập nhật snapshot
        }
        return r;
    }
}`,
 hints:['Dùng Map<Long, Account> làm identity map; LinkedHashMap giữ thứ tự load.','Snapshot phải là bản sao giá trị (ví dụ List.of(name, email)), không phải tham chiếu tới chính Account.','Sau khi phát hiện thay đổi, ghi đè snapshot bằng giá trị hiện tại.'],
 explain:`Flush so trạng thái hiện tại với snapshot. Hai lỗi hay gặp:
- **Snapshot trỏ tới cùng object**: setter đổi object thì "snapshot" cũng đổi theo, nên không bao giờ phát hiện thay đổi. Hibernate lưu snapshot là mảng giá trị đã sao chép.
- **Quên cập nhật snapshot sau flush**: lần flush sau lại báo đổi, tương đương Hibernate gửi UPDATE lặp lại.

Test cuối cho thấy dirty checking so **giá trị**, không đếm số lần gọi setter: đổi rồi đổi lại như cũ thì không có UPDATE.`,
 }],check:[{q:'Dirty checking của Hibernate thường chạy khi nào?',options:['Ngay trong setter, mỗi lần gán field','Khi JVM tắt','Lúc flush (trước commit, trước query bị ảnh hưởng, hoặc khi gọi flush())','Trong getter'],answer:2,explain:`Hibernate so state hiện tại với snapshot lúc **flush**; commit tự gây flush trước. Setter của entity thường chỉ là code Java bình thường, không gửi SQL (trừ khi bật bytecode enhancement thì setter chỉ **đánh dấu** field bẩn, SQL vẫn đợi flush). Getter không liên quan đến dirty checking. JVM tắt không gây flush; transaction chưa commit sẽ mất.`},{q:'Bạn gọi {{em.clear()}} rồi sửa field trên một entity đã load trước đó. Điều gì xảy ra lúc commit?',options:['Không có UPDATE vì entity đã detached','Hibernate tự UPDATE vì vẫn còn snapshot','Ném LazyInitializationException ngay khi gọi setter','Hibernate tự merge entity trở lại'],answer:0,explain:`clear() detach mọi entity và bỏ snapshot, nên thay đổi sau đó không được theo dõi. Snapshot đã bị xoá cùng persistence context. Setter trên field thường không ném LazyInitializationException (chỉ khi truy cập association lazy chưa tải). Hibernate không bao giờ tự merge; bạn phải gọi {{merge}} và dùng instance nó trả về.`},{q:'{{Account saved = em.merge(detached);}} Phát biểu nào đúng?',options:['detached trở thành managed','saved và detached luôn là cùng object','saved là instance managed; detached vẫn detached','merge chạy UPDATE ngay lập tức'],answer:2,explain:`merge chép state vào instance managed (nạp từ DB nếu cần) và trả về instance đó; object đầu vào không đổi trạng thái, nên chúng là hai object khác nhau. UPDATE chỉ được gửi lúc flush nếu state khác snapshot, không phải ngay khi gọi merge.`}],tags:['PersistenceContext','dirty checking','flush']
},
{
 id:'lesson-jpa-002',track:'jpa',order:2,title:'N+1 query và tải association theo batch',level:'senior',minutes:25,
 goals:['Nhận diện N+1 và đo được số query','Chọn giữa fetch join, EntityGraph, batch fetching, DTO projection','Hiểu bẫy phân trang khi fetch join collection','Tải parent và child bằng đúng hai query'],
 body:`### Hiểu nhanh
Bạn lấy 80 đơn hàng bằng một query, rồi trong vòng lặp gọi {{order.getLines()}}. Mỗi lần gọi, Hibernate phát thêm một SELECT để lấy lines của đơn đó. Tổng cộng 1 + 80 = 81 query. Đó là **N+1**: 1 query cho danh sách cha, N query cho con. Mỗi query có thể chỉ mất 1 ms trong database, nhưng cộng round-trip mạng và lấy connection, 81 query có thể biến API 10 ms thành 150 ms; với 1.000 parent là vài giây.

~~~java
List<Order> orders = orderRepo.findAll();   // query 1: SELECT ... FROM orders
for (Order o : orders) {
    total += o.getLines().size();           // mỗi vòng: SELECT ... FROM order_line WHERE order_id = ?
}
~~~

Test chỉ có 1 order thì chỉ thấy 2 query, nên N+1 thường lọt qua review. Muốn bắt được, test phải có nhiều parent và kiểm tra số query **không tăng theo** số parent.

### LAZY hay EAGER đều không tự chữa N+1
- {{LAZY}} chỉ **trì hoãn** việc tải đến lúc truy cập. Truy cập trong vòng lặp thì mỗi lần một query.
- {{EAGER}} nghĩa là "phải có sẵn khi entity được tải", **không** có nghĩa "dùng JOIN". Với {{em.find}}, Hibernate có thể JOIN; nhưng với JPQL {{SELECT o FROM Order o}}, câu SQL chỉ đọc bảng orders, rồi Hibernate phải chạy **thêm** query cho association EAGER của từng order: vẫn là N+1, và còn xảy ra ở mọi nơi load Order kể cả khi không cần dữ liệu đó.
- Theo chuẩn JPA, {{@ManyToOne}} và {{@OneToOne}} mặc định là EAGER. Nên ghi {{fetch = FetchType.LAZY}} tường minh rồi chọn fetch plan theo từng use case.

### Các cách sửa
1. **Fetch join**: {{SELECT o FROM Order o JOIN FETCH o.lines WHERE o.status = :s}}, một query trả về cả cha và con. Từ Hibernate 6, kết quả tự loại parent trùng (không cần DISTINCT như Hibernate 5).
2. **EntityGraph**: {{@EntityGraph(attributePaths = "lines")}} trên method repository khai báo association cần tải cho use case đó; Hibernate sinh JOIN.
3. **Batch fetching**: {{@BatchSize(size = 50)}} trên collection hoặc cấu hình {{hibernate.default_batch_fetch_size}}. Khi bạn chạm vào lines của order đầu tiên, Hibernate tải lines cho tối đa 50 order đang chờ cùng lúc bằng {{WHERE order_id IN (...)}}. 80 order: 1 + 2 query thay vì 81, không cần sửa query.
4. **DTO projection**: chỉ chọn cột màn hình cần ({{SELECT new com.shop.OrderRow(o.id, o.total) FROM Order o}}), không tạo entity, không có lazy.
5. **Hai query tự viết**: lấy orders, gom id, lấy toàn bộ lines bằng {{IN (:ids)}}, rồi nhóm trong RAM. Đây là bài tập bên dưới.

~~~text
orders = queryOrders()                 // query 1
lines  = queryLinesByOrderIds(ids)     // query 2: WHERE order_id IN (1, 2, 3)
group lines by orderId                 // ghép trong RAM, không query trong vòng lặp
~~~

| Cách | Ưu điểm | Cạm bẫy |
|---|---|---|
| Fetch join / EntityGraph | 1 query | nhân dòng; không phân trang an toàn khi fetch collection |
| Batch fetching | ít sửa code, số query khoảng N / batch size | N rất lớn vẫn nhiều query |
| DTO projection | nhẹ nhất | mỗi màn hình một query riêng |
| Hai query + IN | kiểm soát hoàn toàn | IN quá dài chạm giới hạn (Oracle 1.000 phần tử, SQL Server khoảng 2.100 tham số) nên phải chia lô |

### Bẫy kinh điển: fetch join collection + phân trang
JOIN trả một dòng cho mỗi cặp (order, line): order có 3 lines chiếm 3 dòng. Nếu đặt {{LIMIT 20}} vào SQL, bạn có thể nhận 20 dòng thuộc 7 order, order cuối bị cắt mất lines. Hibernate biết điều này nên khi có {{JOIN FETCH}} collection kèm {{setMaxResults}} (hoặc {{Pageable}}), nó **không** đưa LIMIT xuống SQL mà tải **toàn bộ** kết quả rồi cắt trong RAM, chỉ in cảnh báo HHH90003004. Bảng 1 triệu order sẽ gây OOM. Bật {{hibernate.query.fail_on_pagination_over_collection_fetch=true}} để biến cảnh báo thành exception ngay khi test.

Cách đúng: phân trang **chỉ trên parent** (query 1 lấy 20 order), rồi tải lines cho 20 id đó (fetch join với {{WHERE o.id IN :ids}}, hoặc batch fetching).

### Production
- Bật log SQL ở dev/test (logger {{org.hibernate.SQL}}) và đếm query; có thể dùng {{hibernate.generate_statistics}} hoặc thư viện proxy DataSource để assert số query trong integration test.
- Fetch join hai collection kiểu {{List}} cùng lúc gây {{MultipleBagFetchException}}; đổi sang {{Set}} thì hết lỗi nhưng số dòng thành **tích** kích thước hai collection (Cartesian product). Tải từng collection bằng query riêng.
- Số query không phải mục tiêu duy nhất: 1 query trả 2 triệu dòng còn tệ hơn 3 query nhỏ. Xem cả số dòng, payload, thời gian DB và heap.

### Liên hệ phỏng vấn
"Bạn phát hiện và sửa N+1 thế nào?" Nêu dấu hiệu (số query tăng theo số parent), cách đo (SQL log, statistics, APM), rồi chọn giải pháp theo use case: fetch join hoặc EntityGraph cho trang chi tiết, batch fetching hoặc hai query cho danh sách, DTO projection cho màn hình chỉ đọc. Giải thích thêm bẫy phân trang với collection fetch. Đừng trả lời "đổi sang EAGER".`,
 exercises:[{title:'Giảm N+1 xuống hai query',prompt:`{{Repo}} đếm số lần gọi: {{a}} cho {{orders()}}, {{b}} cho {{lines(ids)}}. Cài {{Service.load()}} trả về map orderId → danh sách sku, theo thứ tự order:
- Chỉ gọi {{orders()}} **một** lần và {{lines(ids)}} **một** lần với tập id của mọi order (không gọi trong vòng lặp).
- Order không có line vẫn có mặt trong map với danh sách rỗng.
- Nếu không có order nào thì **không** gọi {{lines}} và trả map rỗng.`,
 starter:`record Order(long id){} record Line(long orderId,String sku){}
class Repo{int a,b;Set<Long> lastIds;List<Order> orders(){a++;return List.of(new Order(1),new Order(2),new Order(3));}List<Line> lines(Set<Long> ids){b++;lastIds=new HashSet<>(ids);return List.of(new Line(1,"A"),new Line(1,"B"),new Line(3,"C"));}}
class Service{Repo r;Service(Repo x){r=x;}Map<Long,List<String>> load(){throw new UnsupportedOperationException("TODO");}}`,
 tests:`public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        Repo r = new Repo();
        Map<Long, List<String>> m = new Service(r).load();
        check("exactly two queries", r.a == 1 && r.b == 1, "orders() gọi " + r.a + " lần, lines() gọi " + r.b + " lần");
        check("lines queried with all order ids", Set.of(1L, 2L, 3L).equals(r.lastIds), "ids = " + r.lastIds);
        check("multiple children", List.of("A", "B").equals(m.get(1L)), "order 1 = " + m.get(1L));
        check("parent without children is empty", m.get(2L) != null && m.get(2L).isEmpty(), "order 2 = " + m.get(2L));
        check("last child", List.of("C").equals(m.get(3L)), "order 3 = " + m.get(3L));
        check("keys in order", List.of(1L, 2L, 3L).equals(new ArrayList<>(m.keySet())), "keys = " + m.keySet());
        Repo empty = new Repo() { List<Order> orders() { a++; return List.of(); } };
        Map<Long, List<String>> e = new Service(empty).load();
        check("no orders: skip lines query", e.isEmpty() && empty.b == 0, "map = " + e + ", lines() gọi " + empty.b + " lần");
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
 reference:`record Order(long id){} record Line(long orderId,String sku){}
class Repo{int a,b;Set<Long> lastIds;List<Order> orders(){a++;return List.of(new Order(1),new Order(2),new Order(3));}List<Line> lines(Set<Long> ids){b++;lastIds=new HashSet<>(ids);return List.of(new Line(1,"A"),new Line(1,"B"),new Line(3,"C"));}}
class Service{Repo r;Service(Repo x){r=x;}
    Map<Long,List<String>> load(){
        List<Order> os=r.orders();                              // query 1
        Map<Long,List<String>> out=new LinkedHashMap<>();
        for(Order o:os)out.put(o.id(),new ArrayList<>());       // tạo entry trước: order rỗng vẫn có mặt
        if(out.isEmpty())return out;                            // không có id thì khỏi query 2
        for(Line l:r.lines(out.keySet()))out.get(l.orderId()).add(l.sku()); // query 2, nhóm trong RAM
        return out;
    }
}`,
 hints:['Tạo entry (danh sách rỗng) cho mọi order trước khi ráp line.','Gom id vào một Set rồi gọi lines(ids) đúng một lần, bên ngoài vòng lặp.','Kiểm tra trường hợp không có order trước khi gọi lines.'],
 explain:`Query 1 tải parent, query 2 tải mọi child theo tập id, rồi nhóm theo {{orderId}} trong RAM. Tạo entry trước giúp order không có line vẫn xuất hiện (giống LEFT JOIN). Bỏ qua query 2 khi tập id rỗng vì {{IN ()}} rỗng là SQL không hợp lệ ở nhiều database.

Lỗi hay gặp: gọi {{lines(Set.of(o.id()))}} trong vòng lặp, tức chính là N+1. Trong thực tế còn phải chia tập id thành lô (ví dụ 500 id) khi danh sách lớn để không vượt giới hạn tham số của database. Đây cũng là cách Hibernate batch fetching hoạt động bên dưới.`,
 }],check:[{q:'Đổi association sang {{FetchType.LAZY}} có tự loại bỏ N+1 không?',options:['Có, LAZY luôn sinh một JOIN','Có, vì LAZY bắt buộc dùng second-level cache','Không, truy cập association của từng parent trong vòng lặp vẫn phát một query mỗi lần','LAZY không dùng được với collection'],answer:2,explain:`LAZY chỉ hoãn thời điểm tải; truy cập trong vòng lặp vẫn N query. Cần fetch join, EntityGraph, batch fetching hoặc projection. LAZY không sinh JOIN (đó là việc của fetch join), không liên quan second-level cache, và collection mặc định đã là LAZY.`},{q:'Query có {{JOIN FETCH o.lines}} kèm phân trang 20 order/trang. Hibernate 6 xử lý thế nào?',options:['Tải toàn bộ kết quả rồi cắt trang trong RAM, chỉ in cảnh báo (trừ khi bật fail_on_pagination_over_collection_fetch)','Đưa LIMIT 20 xuống SQL và luôn trả đúng 20 order đầy đủ lines','Tự tách thành hai query: phân trang order rồi tải lines','Ném lỗi biên dịch JPQL'],answer:0,explain:`JOIN nhân dòng theo số line, nên LIMIT ở SQL sẽ cắt giữa collection. Hibernate vì vậy phân trang trong RAM và cảnh báo HHH90003004, rất nguy hiểm với bảng lớn. Nó không tự tách thành hai query (đó là việc bạn phải làm), và JPQL vẫn hợp lệ nên không có lỗi biên dịch.`},{q:'Bật {{hibernate.default_batch_fetch_size=50}}, load 120 order rồi duyệt lines của từng order. Khoảng bao nhiêu query?',options:['1','121','2','Khoảng 4: 1 query order + khoảng 3 query lines dạng IN'],answer:3,explain:`Batch fetching gom tối đa 50 khoá mỗi lần: 120 order cần khoảng 3 query IN cho lines, cộng 1 query order. Con số chính xác có thể khác một chút tuỳ cách Hibernate chia lô, nhưng không còn tăng theo từng order. 121 là N+1 khi không có batch; 1 hay 2 query chỉ đạt được bằng fetch join hoặc tự viết query IN không chia lô.`}],tags:['N+1','batch fetching','fetch join']
},
{
 id:'lesson-jpa-003',track:'jpa',order:3,title:'Optimistic locking với @Version',level:'senior',minutes:25,
 goals:['Giải thích lost update và điều kiện version trong câu UPDATE','Biết exception nào được ném và bắt nó ở đâu trong Spring','Retry đúng cách: transaction mới, đọc state mới, áp dụng lại ý định, có giới hạn'],
 body:`### Lost update: vì sao cần khoá
Hai nhân viên cùng mở sản phẩm có tồn kho 10. A bán 3 nên tính 7; B nhập thêm 5 nên tính 15. A lưu trước (7), B lưu sau (15). Kết quả 15 là sai, đáng lẽ phải 12: thay đổi của A đã bị **ghi đè âm thầm**. Đó là **lost update**. Transaction isolation mặc định (READ COMMITTED) không ngăn được vì hai câu UPDATE đều hợp lệ.

### @Version hoạt động thế nào
Thêm một cột version vào entity:

~~~java
@Entity
class Product {
    @Id Long id;
    int stock;
    @Version int version;   // Hibernate tự quản, ứng dụng không tự tăng
}
~~~

Khi flush một thay đổi, Hibernate sinh:

~~~sql
UPDATE product SET stock = ?, version = 5 WHERE id = ? AND version = 4
~~~

Câu UPDATE chỉ khớp hàng nếu version trong DB **vẫn là 4**, tức chưa ai sửa kể từ lúc bạn đọc. Database thực hiện kiểm tra và ghi trong **cùng một câu lệnh nguyên tử**, nên không có khe hở giữa "kiểm tra" và "ghi". Nếu số hàng bị ảnh hưởng là 0 (đã có người tăng version, hoặc hàng bị xoá), Hibernate ném {{StaleObjectStateException}}, được JPA bọc thành {{OptimisticLockException}} và Spring dịch thành {{ObjectOptimisticLockingFailureException}}.

~~~text
A đọc v4 → UPDATE ... WHERE version=4 → 1 hàng → v5, thành công
B đọc v4 → UPDATE ... WHERE version=4 → 0 hàng → exception
B mở transaction mới → đọc v5 → áp dụng lại "nhập thêm 5" → UPDATE ... WHERE version=5 → thành công
~~~

Gọi là "optimistic" vì không giữ lock nào trong lúc người dùng suy nghĩ hay lúc tính toán; chỉ phát hiện xung đột lúc ghi. @Version cũng được kiểm tra khi {{merge}} một entity detached: nếu version trong object cũ hơn DB thì cũng bị từ chối, rất hữu ích cho form web mở lâu.

### Retry đúng cách
Không thể gửi lại UPDATE với version cũ, nó sẽ fail mãi. Retry đúng nghĩa là:
1. Mở **transaction mới** (transaction cũ đã bị đánh dấu rollback-only, không dùng tiếp được).
2. Đọc lại state mới (version mới).
3. Áp dụng lại **ý định** ("cộng thêm 5"), chứ không ghi lại **kết quả** đã tính (15).
4. Giới hạn số lần (ví dụ 3), có backoff nhỏ khi tải cao.

Vì vậy retry phải đặt **bên ngoài** method {{@Transactional}}: ví dụ một method khác gọi vào service transactional qua proxy, hoặc {{@Retryable}} của Spring Retry đặt ở lớp ngoài. Bắt exception bên trong cùng transaction rồi thử lại là sai.

Không retry mù nếu thao tác có side effect ngoài database (gửi email, gọi cổng thanh toán): dùng idempotency key hoặc outbox. Và không phải xung đột nào cũng nên retry: nếu người dùng quyết định dựa trên dữ liệu đã thay đổi (giá mới, hạn mức mới), hãy trả HTTP 409 để họ xem lại.

| Chiến lược | Chọn khi | Cái giá |
|---|---|---|
| Optimistic (@Version) | xung đột hiếm, đọc nhiều ghi ít, thao tác dài | phải retry hoặc trả 409 |
| Pessimistic ({{PESSIMISTIC_WRITE}}, SELECT ... FOR UPDATE) | tranh chấp cao trên ít hàng nóng, đoạn xử lý ngắn | giữ lock, chờ, timeout, deadlock |

### Bẫy production
- **Bulk JPQL** ({{UPDATE Product p SET p.stock = 0}}) không tự tăng version, nên các transaction khác không phát hiện xung đột. Phải tự tăng ({{SET p.version = p.version + 1}}; HQL có cú pháp {{UPDATE VERSIONED}}) và clear persistence context.
- **Retry vô hạn** làm tải tăng đúng lúc database đang tranh chấp. Đo tỷ lệ conflict và giới hạn số lần.
- **@Version chỉ bảo vệ từng hàng**. Ràng buộc trên nhiều hàng (ví dụ tổng ca trực ≥ 2 người) cần unique/check constraint hoặc lock khác.
- **Hàng "nóng"** (một bộ đếm mọi request cùng sửa) sẽ conflict liên tục; optimistic locking không hợp, cân nhắc UPDATE nguyên tử {{SET stock = stock - 1 WHERE stock > 0}} hoặc pessimistic lock.

### Cơ chế từng bước: từ read đến commit
Khi một transaction đọc entity có {{@Version}}, Hibernate làm các bước sau. Hiểu từng bước để thấy tại sao optimistic locking chỉ "kiểm tra lúc ghi":

1. **SELECT**: Hibernate SELECT các cột của entity, trong đó có cột {{version}}. Nó lưu giá trị này vào **snapshot** bên trong persistence context — giống bài học persistence context, snapshot là bản sao giá trị, không phải tham chiếu.
2. **Sửa trong RAM**: bạn gọi setter trên entity managed. Chỉ đổi object Java, không phát sinh SQL. Snapshot vẫn giữ giá trị cũ.
3. **Flush**: trước commit, Hibernate so field hiện tại với snapshot. Entity nào khác thì sinh UPDATE.
4. **UPDATE có điều kiện version**: câu UPDATE sinh ra là {{UPDATE product SET stock = ?, version = ? WHERE id = ? AND version = ?}}. Câu này là **compare-and-set** nguyên tử: database kiểm tra xem version trong DB có vẫn là lúc đọc không, nếu không thì ảnh hưởng 0 hàng.
5. **Kết quả**: ảnh hưởng 1 hàng → commit thành công, version tăng. Ảnh hưởng 0 hàng → Hibernate ném {{StaleObjectStateException}}, JPA bọc thành {{OptimisticLockException}}, Spring dịch thành {{ObjectOptimisticLockingFailureException}}.

Vì sao phải làm như vậy? Vì optimistic locking **không giữ lock** trong lúc người dùng suy nghĩ hay lúc tính toán (khác với pessimistic lock giữ lock suốt). Nó chỉ "tin tưởng" và phát hiện xung đột lúc ghi. Ưu điểm: không gây blocking, không deadlock, phù hợp với đọc nhiều ghi ít. Nhược điểm: phải retry hoặc trả 409 khi conflict.

~~~java
// Tóm tắt flow: read → modify → flush → UPDATE WHERE version=? → 0 row → exception
@Entity
class Product {
    @Id Long id;
    int stock;
    @Version int version;  // Hibernate tự tăng, ứng dụng không tự ghi
}

// 1. Đọc: SELECT id, stock, version FROM product WHERE id = ?
//    → snapshot = {stock: 10, version: 4}
// 2. Sửa: product.setStock(7);  // chỉ RAM
// 3. Flush: UPDATE product SET stock=7, version=5 WHERE id=? AND version=4
// 4. Nếu version DB vẫn là 4 → 1 row → thành công
//    Nếu version DB đã là 5 → 0 row → StaleObjectStateException
~~~

### Lỗi hay gặp trên production
- **Gọi merge trên entity detached mà không kiểm tra version**: khi merge, Hibernate so version của object bạn truyền vào với DB. Nếu object có version cũ hơn DB, merge cũng từ chối bằng OptimisticLockException. Đây là bẫy khi mở form web lâu (10 phút), người dùng sửa xong rồi submit: entity đã bị thay đổi bởi người khác. Không retry thì trả về 500 thay vì 409.
- **Bulk UPDATE không tự tăng version**: {{@Modifying}} JPQL chạy thẳng xuống database, bỏ qua entity, nên version không tăng. Các transaction khác đang giữ bản cũ sẽ ghi overwrite mà không bị phát hiện. Phải tự ghi {{SET version = version + 1}} hoặc dùng HQL {{UPDATE VERSIONED}}.
- **Retry trong cùng transaction**: bắt exception rồi thử lại trong method {{@Transactional}} là sai, vì transaction đã bị rollback-only. Retry phải ở lớp ngoài, mỗi lần là một transaction mới.
- **Dùng {{@Version}} cho hàng nóng (bộ đếm mọi request)**: optimistic locking không hợp, vì conflict suất cao. Dùng UPDATE nguyên tử {{SET stock = stock - 1 WHERE stock > 0}} hoặc pessimistic lock.

### Liên hệ phỏng vấn
1. **"Lost update là gì, và @Version ngăn chặn nó như thế nào?"** — Trả lời: hai transaction đọc cùng version, sửa khác nhau, ghi đè lẫn nhau. @Version thêm điều kiện {{WHERE version = ?}} vào UPDATE; transaction sau thấy 0 row affected → ném OptimisticLockException.
2. **"Retry sau OptimisticLockException phải làm gì?"** — Trả lời: mở transaction **mới**, đọc lại entity (version mới), áp dụng lại **ý định** (ví dụ cộng 5), không ghi lại kết quả cũ. Giới hạn 3 lần, có backoff. Không retry trong cùng transaction (đã rollback-only).
3. **"Khi nào chọn pessimistic lock thay vì @Version?"** — Trả lời: tranh chấp cao trên ít hàng nóng (bộ đếm, seat booking), đoạn xử lý ngắn. @Version phù hợp đọc nhiều ghi ít, form web mở lâu. Pessimistic giữ lock DB, có thể deadlock, timeout.`,
 exercises:[{title:'Version check và retry',prompt:`Mô phỏng một hàng có {{value}} và {{version}} (cả hai bắt đầu là 0):
- {{update(expectedVersion, delta)}}: nếu {{version}} hiện tại khác {{expectedVersion}} thì trả {{false}} và **không** đổi gì; nếu khớp thì cộng {{delta}} vào value, tăng version thêm 1 và trả {{true}} (giống UPDATE ... WHERE version = ?).
- {{add(delta)}}: thử tối đa **3 lần**; mỗi lần **đọc version hiện tại** rồi gọi {{update}}. Thành công thì dừng. Sau 3 lần thất bại ném {{IllegalStateException}}.`,
 starter:`class Counter{int value,version;boolean update(int v,int d){throw new UnsupportedOperationException("TODO");}void add(int d){throw new UnsupportedOperationException("TODO");}}`,
 tests:`public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        Counter a = new Counter();
        check("first update succeeds", a.update(0, 5), "update(0, 5) phải trả true");
        check("version bumped", a.version == 1 && a.value == 5, "value=" + a.value + ", version=" + a.version);
        check("stale version fails without change", !a.update(0, 9) && a.value == 5 && a.version == 1, "value=" + a.value + ", version=" + a.version);
        a.add(2);
        check("add uses current version", a.value == 7 && a.version == 2, "value=" + a.value + ", version=" + a.version);
        // mô phỏng: lần thử đầu tiên bị writer khác chen vào (version tăng), lần sau phải đọc lại version
        Counter flaky = new Counter() {
            int calls;
            boolean update(int v, int d) { if (calls++ == 0) { version++; return false; } return super.update(v, d); }
        };
        flaky.add(5);
        check("retry re-reads version after conflict", flaky.value == 5 && flaky.version == 2, "value=" + flaky.value + ", version=" + flaky.version);
        int[] attempts = {0};
        Counter busy = new Counter() { boolean update(int v, int d) { attempts[0]++; return false; } };
        boolean thrown = false;
        try { busy.add(1); } catch (IllegalStateException e) { thrown = true; }
        check("gives up after 3 attempts", thrown && attempts[0] == 3, "thrown=" + thrown + ", attempts=" + attempts[0]);
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
 reference:`class Counter{int value,version;
    boolean update(int v,int d){
        if(version!=v)return false;    // giống UPDATE ... WHERE version = ? ảnh hưởng 0 hàng
        value+=d;version++;return true;
    }
    void add(int d){
        for(int i=0;i<3;i++){
            int seen=version;              // mỗi lần thử đọc lại state mới
            if(update(seen,d))return;      // áp dụng lại ý định (cộng d), không ghi lại kết quả cũ
        }
        throw new IllegalStateException("conflict after 3 attempts");
    }
}`,
 hints:['update: so version trước; không khớp thì return false ngay, không đổi value.','add: đọc version **bên trong** vòng lặp, không phải một lần trước vòng lặp.','Hết 3 lần mà chưa thành công thì throw new IllegalStateException(...).'],
 explain:`{{update}} mô phỏng compare-and-set mà database làm trong một câu UPDATE có điều kiện version. Lỗi hay gặp nhất là đọc version **một lần trước vòng lặp**: sau khi xung đột, lần thử sau vẫn dùng version cũ nên lần nào cũng thất bại. Test {{flaky}} bắt đúng lỗi này.

Ở ứng dụng thật, mỗi lần thử là một transaction mới (đọc entity mới từ DB), và vòng retry nằm ngoài method @Transactional. Giới hạn 3 lần giúp không khuếch đại tải khi tranh chấp cao.`,
 }],check:[{q:'Retry sau khi gặp {{OptimisticLockException}} nên làm gì?',options:['Gửi lại UPDATE với version cũ','Đọc state mới trong transaction mới rồi áp dụng lại ý định, giới hạn số lần','Xoá cột version để hết lỗi','Bắt exception rồi tiếp tục trong cùng transaction, retry đến khi thành công'],answer:1,explain:`Version cũ chắc chắn tiếp tục thất bại. Transaction hiện tại đã bị đánh dấu rollback-only nên không thể tiếp tục trong nó, và retry vô hạn khuếch đại tải. Xoá version thì quay lại lost update. Cách đúng là transaction mới, đọc lại, áp dụng lại ý định, có giới hạn.`},{q:'{{@Query("UPDATE Product p SET p.stock = 0") @Modifying}} có tự tăng {{@Version}} không?',options:['Có, Hibernate luôn tăng version','Chỉ trên PostgreSQL','Có, nếu retry','Không; bulk JPQL bỏ qua entity, phải tự SET version = version + 1 (hoặc UPDATE VERSIONED trong HQL) và clear context'],answer:3,explain:`Bulk DML chạy thẳng xuống database, không qua entity managed nên không có cơ chế version tự động. Hành vi này không phụ thuộc loại database, và retry không liên quan. Nếu không tự tăng version, các transaction đang giữ bản cũ sẽ ghi đè mà không bị phát hiện.`},{q:'Khi nào pessimistic lock ({{SELECT ... FOR UPDATE}}) hợp hơn @Version?',options:['Khi một vài hàng bị rất nhiều request cùng sửa và đoạn xử lý ngắn','Khi người dùng mở form sửa trong 10 phút','Khi xung đột cực hiếm','Khi muốn tránh hoàn toàn deadlock'],answer:0,explain:`Tranh chấp cao trên hàng nóng làm optimistic liên tục fail và retry; khoá ngắn sẽ hiệu quả hơn. Form mở 10 phút mà giữ lock DB thì chặn người khác suốt thời gian đó, nên optimistic hợp hơn. Xung đột hiếm cũng là đất của optimistic. Pessimistic lock còn **có thể** gây deadlock chứ không tránh được.`},{q:'Entity dùng {{@Version int version}}; transaction A đọc version=5, transaction B đọc version=5. A commit thành công (version=6). B sửa field khác rồi commit. Điều gì xảy ra?',options:['B commit thành công vì sửa field khác','B bị OptimisticLockException vì version đã thay đổi','Hibernate tự merge field của A và B','B ghi đè version=6 thành version=5'],answer:1,explain:`@Version bảo vệ **toàn bộ hàng**, không phải từng field. B sửa field nào cũng không quan trọng; version lúc đọc là 5, lúc flush DB đã là 6 → UPDATE ... WHERE version=5 ảnh hưởng 0 hàng → OptimisticLockException. Đây là thiết kế: bất kỳ thay đổi nào trên hàng cũng được coi là conflict.`}],tags:['@Version','optimistic locking','retry']
},
{
 id:'lesson-jpa-004',track:'jpa',order:4,title:'Fetch LAZY/EAGER và LazyInitializationException',level:'mid',minutes:25,
 goals:['Hiểu proxy và persistent collection tải dữ liệu khi được truy cập','Giải thích vì sao LazyInitializationException xảy ra','Tạo DTO trong service khi persistence context còn mở; biết rủi ro của Open Session in View'],
 body:`### Lazy loading hoạt động thế nào
Khi association là {{LAZY}}, Hibernate không đọc nó lúc load entity. Thay vào đó:
- với to-one ({{@ManyToOne Customer customer}}): field chứa một **proxy**, là subclass của {{Customer}} do Hibernate sinh ra lúc chạy, mới chỉ biết id;
- với collection ({{@OneToMany List<Line> lines}}): field chứa một **persistent collection** (ví dụ {{PersistentBag}}) chưa có phần tử.

Lần đầu bạn gọi {{customer.getName()}} hoặc {{lines.size()}}, proxy/collection nhờ **Session đang gắn với nó** chạy SELECT rồi giữ kết quả. Các lần sau đọc từ bộ nhớ.

Nếu lúc đó Session đã đóng (transaction đã kết thúc) và dữ liệu chưa được tải, proxy không còn connection hay persistence context để chạy query, nên Hibernate ném:

~~~text
org.hibernate.LazyInitializationException: failed to lazily initialize a collection
of role: com.shop.Order.lines: could not initialize proxy - no Session
~~~

Lưu ý: gọi {{getId()}} trên proxy to-one thường **không** gây query vì proxy đã biết id.

### Kịch bản lỗi điển hình
~~~java
@Transactional(readOnly = true)
public Order find(long id) { return repo.findById(id).orElseThrow(); } // transaction đóng khi return

// Controller: Jackson serialize Order → gọi getLines() → không còn Session → LazyInitializationException
~~~

Controller trả thẳng entity, Jackson gọi mọi getter, chạm vào collection lazy sau khi transaction đã đóng.

### EAGER không phải lời giải
{{EAGER}} yêu cầu association có sẵn khi entity được tải, nhưng **không** đảm bảo một câu JOIN: với JPQL, Hibernate thường chạy thêm query cho từng entity (N+1). EAGER còn áp dụng **ở mọi nơi**, kể cả màn hình không cần dữ liệu đó, và không thể "tắt" theo từng query. Nên để LAZY cho mọi association rồi chỉ định cần tải gì cho từng use case.

### Ranh giới đúng: service tải đủ rồi trả DTO
~~~java
@Transactional(readOnly = true)
public OrderDto detail(long id) {
    Order order = repo.findWithLines(id);      // JOIN FETCH o.lines: tải đúng thứ cần
    return OrderDto.from(order);               // map sang DTO khi Session còn mở
}                                              // web chỉ thấy DTO, không có proxy nào lọt ra
~~~

Cách khai báo dữ liệu cần tải: fetch join trong JPQL, {{@EntityGraph}}, hoặc DTO projection (không có entity nên không có lazy). {{Hibernate.initialize(order.getLines())}} ép tải một association khi Session còn mở; dùng được nhưng thường sinh thêm query, không thay được fetch plan.

| Cách | Ý nghĩa | Rủi ro |
|---|---|---|
| LAZY | tải khi truy cập | N+1, hoặc lỗi nếu Session đã đóng |
| EAGER | luôn tải theo mapping | dữ liệu thừa, query phụ ở mọi nơi |
| Fetch join / EntityGraph | tải đúng association cho use case | nhân dòng khi fetch collection |
| DTO projection | đúng cột màn hình cần | mỗi use case một query |

### Open Session in View (OSIV)
Spring Boot **bật OSIV mặc định** ({{spring.jpa.open-in-view=true}}) và in cảnh báo lúc khởi động. OSIV giữ EntityManager mở đến khi render xong response, nên lazy loading trong controller/Jackson "chạy được". Cái giá:
- query phát sinh ngầm ở tầng web, khó thấy, dễ N+1;
- connection database bị giữ suốt thời gian xử lý request (gồm cả gọi API ngoài, serialize), làm cạn connection pool khi tải cao.

Nhiều team đặt {{spring.jpa.open-in-view=false}} để lỗi lộ ra sớm ở ranh giới service. Tương tự, đừng bật {{hibernate.enable_lazy_load_no_trans}}: nó mở Session tạm cho **mỗi** lần lazy load, che lỗi và gây N+1 âm thầm.

### Bẫy khác
- {{toString()}}, {{equals}}/{{hashCode}} (hoặc Lombok {{@Data}}) chạm vào association lazy sẽ gây query hoặc LazyInitializationException ở chỗ không ngờ, như khi ghi log.
- Fetch join nhiều collection lớn cùng lúc làm số dòng nhân lên; tách thành nhiều query.
- Integration test chạy trong một {{@Transactional}} bao trùm có thể che lỗi vì Session luôn mở; nên có test gọi service rồi kiểm tra DTO **sau khi** transaction đã đóng.

### Cơ chế từng bước: proxy và persistent collection hoạt động thế nào
Khi association là {{LAZY}}, Hibernate không đọc nó lúc load entity. Hiểu từng bước để thấy tại sao việc này lại là "lazy":

1. **Load parent**: Hibernate SELECT các cột của entity cha (ví dụ {{SELECT * FROM orders WHERE id = ?}}). Kết quả là một entity managed, nằm trong persistence context.
2. **Tạo proxy/collection**: field association không được điền dữ liệu:
   - với to-one ({{@ManyToOne Customer customer}}): Hibernate tạo một **proxy**, là subclass do Hibernate sinh ra lúc chạy, mới chỉ biết {{id}}. Proxy này implement Customer, nhưng mọi field đều là "chưa tải".
   - với collection ({{@OneToMany List<Line> lines}}): field chứa một **persistent collection** (ví dụ {{PersistentBag}}) chưa có phần tử. Collection này biết nó "chưa tải".
3. **Chạm để tải**: lần đầu bạn gọi {{customer.getName()}} hoặc {{lines.size()}}:
- proxy to-one: Hibernate kiểm tra xem Session có đang attached không. Nếu có, chạy {{SELECT * FROM customer WHERE id = ?}} (nếu cần), điền field, proxy trở thành entity thật.
- collection: Hibernate chạy {{SELECT * FROM order_line WHERE order_id = ?}}, điền vào collection.
   - Các lần sau: đọc từ bộ nhớ (cache trong persistence context).
4. **Session đóng**: khi transaction kết thúc, Session được đóng. Nếu dữ liệu chưa được tải (chưa bước 3), proxy không còn connection hay persistence context để chạy query, Hibernate ném {{LazyInitializationException}}.

Vì sao thiết kế như vậy? Lazy loading giúp **tiết kiệm SQL và RAM** khi association không cần thiết: với 80 order, nếu không lazy, Hibernate phải tải lines cho cả 80 order ngay khi load order list. Lazy chỉ tải khi thực sự cần. Nhược điểm: phải có Session mở khi truy cập, và dễ N+1 nếu lặp qua collection.

Lưu ý quan trọng: gọi {{getId()}} trên proxy to-one **không** gây query vì proxy đã biết id (id được lưu trong proxy). Chỉ các getter của field khác mới gây query.

### Lỗi hay gặp trên production
- **Trả entity thẳng từ controller ra view**: Jackson serialize entity, gọi mọi getter, chạm vào collection lazy sau khi transaction đã đóng → LazyInitializationException. Đây là lỗi phổ biến nhất. Sửa bằng cách map sang DTO trong service khi Session còn mở.
- **OSIV che lỗi nhưng chuyển tải sang tầng web**: Spring Boot bật OSIV ({{spring.jpa.open-in-view=true}}) nên lazy loading trong controller "chạy được". Cái giá: query phát sinh ngầm ở tầng web, connection database bị giữ suốt thời gian request (gồm cả serialize), làm cạn connection pool khi tải cao. Đặt {{spring.jpa.open-in-view=false}} để lỗi lộ ra sớm.
- **{{toString()}}/{{equals}}/{{hashCode}} (hoặc Lombok {{@Data}}) chạm vào association lazy**: khi ghi log, Hibernate gọi toString, nó chạm vào collection lazy → query hoặc exception ở chỗ không chờ đợi. Dùng {{@Data}} với entity có collection lazy là bẫy phổ biến.
- **Integration test che lỗi**: test chạy trong {{@Transactional}} bao trùm có thể che lỗi vì Session luôn mở. Có test gọi service rồi kiểm tra DTO **sau khi** transaction đã đóng để bắt được LazyInitializationException.

### Liên hệ phỏng vấn
Giải thích proxy cần Session để tải, vì sao lỗi xảy ra sau khi transaction đóng, vì sao EAGER và OSIV chỉ che triệu chứng. Đề xuất: mọi association LAZY, fetch plan theo use case, map DTO trong service, tắt OSIV.
1. **"LazyInitializationException xảy ra vì sao, và cách nào tránh nó?"** — Trả lời: proxy/collection cần Session để tải; khi transaction đóng, Session bị đóng, proxy không thể chạy query → exception. Tránh bằng cách: mọi association LAZY, tải đúng association cần (fetch join/EntityGraph) trong service khi Session còn mở, map sang DTO trước khi transaction đóng, và đặt {{spring.jpa.open-in-view=false}} để lỗi lộ ra sớm.
2. **"EAGER có phải lời giải cho N+1 hay không?"** — Trả lời: Không. EAGER chỉ đảm bảo association có sẵn khi entity được tải, không đảm bảo một câu JOIN: với JPQL, Hibernate thường chạy thêm query cho từng entity (vẫn N+1). EAGER còn áp dụng ở mọi nơi, kể cả màn hình không cần dữ liệu đó, và không thể tắt theo từng query. Dùng LAZY + fetch plan theo use case thay thế.
3. **"Open Session in View là gì, và bạn có dùng nó không?"** — Trả lời: OSIV giữ EntityManager mở đến khi render xong response, giúp lazy loading trong controller "chạy được". Cái giá: query phát sinh ngầm ở tầng web, connection bị giữ lâu, dễ N+1 và cạn connection pool. Ở Senior, tôi thường đặt {{spring.jpa.open-in-view=false}} để lỗi lộ ra sớm ở ranh giới service, và tự kiểm soát fetch plan.

### @EntityGraph: fetch plan khai báo
{{@EntityGraph}} cho phép tách fetch plan ra khỏi query JPQL, tái dùng được cho nhiều method repository:
~~~java
@Entity
@NamedEntityGraph(name = "Order.withLines", attributeNodes = @NamedAttributeNode("lines"))
class Order { @Id Long id; @OneToMany List<Line> lines; }

interface OrderRepo extends JpaRepository<Order, Long> {
    @EntityGraph("Order.withLines")
    Optional<Order> findWithLines(Long id);
}
~~~
Có hai dạng: **NamedEntityGraph** (định nghĩa trên entity, dùng tên) và **ad-hoc** ({{@EntityGraph(attributePaths = "lines")}} ngay trên method). {{attributePaths}} hỗ trợ đường dẫn chấm: {{"lines.product.category"}}.

### Lỗi production mở rộng
- **Proxy lọt vào log/serialization**: {{toString()}} của Lombok {{@Data}} gọi getter collection → LazyInitializationException hoặc N+1 trong log. Dùng {{@ToString(exclude = "lines")}} hoặc record DTO.
- **Fetch join collection + pagination**: JOIN nhân dòng, LIMIT cắt giữa collection. Hibernate 6 tải hết vào RAM rồi cắt, in cảnh báo HHH90003004. Bật {{hibernate.query.fail_on_pagination_over_collection_fetch=true}} để biến cảnh báo thành exception ngay khi test.

### Kiểm thử LazyInitializationException
Viết integration test **không** có {{@Transactional}} trên method test:
~~~java
@Test
void detail_returnsDtoWithoutLazyError() {
    OrderDto dto = service.detail(1L);
    assertThat(dto.lines()).hasSize(3);
}
~~~
Nếu test có {{@Transactional}}, Session mở suốt test → lazy "chạy được" → bug lọt production. Tắt OSIV ({{spring.jpa.open-in-view=false}}) ở test config để bắt lỗi sớm.
`,exercises:[{title:'Lazy proxy và session',prompt:`Mô phỏng một persistent collection lazy. {{LazyLines}} nhận một {{Supplier}} đóng vai trò câu SELECT:
- {{get()}}: nếu đã tải trước đó thì trả dữ liệu đã giữ, **không** gọi supplier nữa (kể cả khi session đã đóng).
- Nếu chưa tải và session còn mở: gọi supplier **đúng một lần**, giữ một bản sao của kết quả, rồi trả về.
- Nếu chưa tải và session đã đóng ({{close()}} đã được gọi): ném {{IllegalStateException}} và **không** gọi supplier.`,
 starter:`class LazyLines{boolean open=true;java.util.function.Supplier<List<String>> source;LazyLines(java.util.function.Supplier<List<String>> s){source=s;}List<String> get(){throw new UnsupportedOperationException("TODO");}void close(){open=false;}}`,
 tests:`public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        int[] calls = {0};
        LazyLines a = new LazyLines(() -> { calls[0]++; return List.of("x"); });
        int before = calls[0];
        List<String> got = a.get();
        check("not loaded before access", before == 0, "supplier đã bị gọi " + before + " lần trước get()");
        check("lazy load on first access", List.of("x").equals(got), "get() = " + got);
        check("loaded only once", a.get().size() == 1 && calls[0] == 1, "supplier gọi " + calls[0] + " lần");
        a.close();
        check("loaded data readable after close", List.of("x").equals(a.get()) && calls[0] == 1, "calls=" + calls[0]);
        int[] calls2 = {0};
        LazyLines b = new LazyLines(() -> { calls2[0]++; return List.of("y"); });
        b.close();
        boolean err = false;
        try { b.get(); } catch (IllegalStateException e) { err = true; }
        check("closed session throws", err, "phải ném IllegalStateException");
        check("closed session does not query", calls2[0] == 0, "supplier gọi " + calls2[0] + " lần");
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
 reference:`class LazyLines{boolean open=true;java.util.function.Supplier<List<String>> source;List<String> cache;LazyLines(java.util.function.Supplier<List<String>> s){source=s;}
    List<String> get(){
        if(cache!=null)return cache;                                   // đã tải: không cần session
        if(!open)throw new IllegalStateException("could not initialize proxy - no Session");
        cache=List.copyOf(source.get());                               // tải đúng một lần
        return cache;
    }
    void close(){open=false;}
}`,
 hints:['Thêm một field cache; null nghĩa là chưa tải.','Kiểm tra cache trước, rồi mới kiểm tra open.','Chỉ gọi source.get() khi cache còn null và session đang mở.'],
 explain:`Thứ tự kiểm tra là mấu chốt: dữ liệu **đã tải** vẫn đọc được sau khi session đóng (giống collection đã được fetch join hoặc đã chạm vào trong transaction), còn dữ liệu **chưa tải** thì cần session. Nếu kiểm tra {{open}} trước, test "loaded data readable after close" sẽ fail.

Trong Hibernate thật, cách tránh lỗi không phải là mở session lâu hơn, mà là tải đủ dữ liệu trong service (fetch join, EntityGraph) rồi map sang DTO trước khi transaction đóng.`,
 }],check:[{q:'{{FetchType.EAGER}} có đảm bảo Hibernate dùng một câu JOIN không?',options:['Có, luôn luôn','Có, nhưng chỉ với collection','Không; nó chỉ đảm bảo dữ liệu có sẵn, Hibernate có thể chạy thêm query (ví dụ với JPQL)','EAGER không phát SQL nào'],answer:2,explain:`EAGER nói về **thời điểm** (có sẵn ngay), không nói về **cách** lấy (SQL shape). Với JPQL, query chính chỉ đọc bảng gốc, nên Hibernate phải chạy query phụ cho association EAGER, thường là N+1. Không có ngoại lệ "chỉ với collection", và tất nhiên EAGER vẫn phải phát SQL để lấy dữ liệu.`},{q:'Cách nào ngăn tầng web (Jackson) gây lazy query hoặc LazyInitializationException?',options:['Trả entity nguyên trạng và bật OSIV','Trong service, tải đúng association cần (fetch join/EntityGraph) rồi map sang DTO trước khi transaction đóng','Đổi toàn bộ association sang EAGER','Bật hibernate.enable_lazy_load_no_trans'],answer:1,explain:`DTO tạo ranh giới dữ liệu rõ ràng: web không thấy proxy nào. OSIV làm lỗi "biến mất" nhưng chuyển query sang tầng web và giữ connection lâu. EAGER tải thừa ở mọi nơi và vẫn có thể N+1. enable_lazy_load_no_trans mở session tạm cho mỗi lần lazy load, che lỗi và sinh N+1 âm thầm.`},{q:'Gọi {{getId()}} trên một proxy to-one ({{@ManyToOne}}) khi Session đã đóng. Điều gì xảy ra?',options:['Ném LazyInitializationException','Trả về id mà không phát sinh query, vì proxy đã biết id','Chạy SELECT để lấy id rồi trả về','Trả về null'],answer:1,explain:`Khi Hibernate tạo proxy cho to-one, nó đã biết id (lưu trong proxy). {{getId()}} chỉ đọc field này, không cần Session hay query. Chỉ các getter của field khác (ví dụ {{getName()}}) mới gây query hoặc exception khi Session đã đóng. LazyInitializationException chỉ xảy ra khi cần tải dữ liệu.`},{q:'Fetch join một collection {{@OneToMany}} kèm {{Pageable}} (phân trang 20/trang). Hibernate 6 xử lý thế nào?',options:['Tải toàn bộ kết quả rồi cắt trang trong RAM, chỉ in cảnh báo (trừ khi bật fail_on_pagination_over_collection_fetch)','Đưa LIMIT 20 xuống SQL và luôn trả đúng 20 parent đầy đủ children','Tự tách thành hai query: phân trang parent rồi tải children','Ném lỗi biên dịch JPQL'],answer:0,explain:`JOIN nhân dòng theo số child, nên LIMIT ở SQL sẽ cắt giữa collection. Hibernate vì vậy phân trang trong RAM và cảnh báo HHH90003004, rất nguy hiểm với bảng lớn. Nó không tự tách thành hai query (đó là việc bạn phải làm), và JPQL vẫn hợp lệ nên không có lỗi biên dịch.`}],tags:['LAZY','EAGER','proxy','OSIV']
},
{
 id:'lesson-jpa-005',track:'jpa',order:5,title:'Batch insert, IDENTITY và SEQUENCE pooled',level:'senior',minutes:25,
 goals:['Hiểu JDBC batch và cấu hình hibernate.jdbc.batch_size','Giải thích vì sao IDENTITY tắt batch insert còn SEQUENCE thì không','Mô phỏng allocationSize của pooled optimizer và đếm round-trip'],
 body:`### JDBC batch là gì
Không có batch, 10.000 INSERT là 10.000 lần gửi lệnh tới database và chờ trả lời (round-trip). Nếu mỗi round-trip mất 0,5 ms thì riêng thời gian mạng đã là 5 giây. **JDBC batch** gom nhiều lệnh cùng dạng SQL ({{addBatch()}}) rồi gửi một lần ({{executeBatch()}}): 10.000 INSERT với batch 50 chỉ còn khoảng 200 round-trip.

Hibernate **không** batch mặc định. Cần cấu hình:
- {{hibernate.jdbc.batch_size=50}} (trong Spring Boot: {{spring.jpa.properties.hibernate.jdbc.batch_size}});
- {{hibernate.order_inserts=true}} để sắp INSERT cùng bảng đứng cạnh nhau (batch chỉ gom được các lệnh **liên tiếp** cùng câu SQL);
- tuỳ driver: PostgreSQL {{reWriteBatchedInserts=true}}, MySQL {{rewriteBatchedStatements=true}} để driver ghép thành INSERT nhiều dòng.

Batch không biến 50 lệnh thành "một câu SQL" (trừ khi driver rewrite); nó giảm số lần trao đổi qua mạng.

### Vì sao IDENTITY phá batch
Với {{GenerationType.IDENTITY}} (cột auto-increment), **database** sinh id lúc INSERT. Nhưng Hibernate cần id ngay khi {{persist()}} để đưa entity vào identity map (khoá là id). Vì vậy nó phải chạy INSERT **ngay lập tức**, từng câu một, để lấy generated key. Tài liệu Hibernate nói rõ: dùng IDENTITY thì Hibernate **tắt JDBC batch cho INSERT** của entity đó.

### SEQUENCE và pooled optimizer
Với {{GenerationType.SEQUENCE}}, Hibernate xin id từ sequence **trước** khi INSERT, nên có thể giữ các INSERT lại rồi gửi theo batch lúc flush.

Nếu mỗi id lại gọi {{nextval}} một lần thì vẫn tốn round-trip. **Pooled optimizer** giải quyết: sequence được tạo với {{INCREMENT BY 50}}, mỗi lần gọi {{nextval}} Hibernate nhận về một con số và tự suy ra một khối 50 id để phát trong RAM. {{allocationSize}} trong {{@SequenceGenerator}} (mặc định **50**) phải khớp với INCREMENT của sequence; Hibernate mặc định kiểm tra lúc khởi động và báo lỗi nếu lệch (cấu hình {{hibernate.id.sequence.increment_size_mismatch_strategy}}).

~~~java
@Id
@GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "order_seq")
@SequenceGenerator(name = "order_seq", sequenceName = "order_seq", allocationSize = 50)
private Long id;   // 1 round-trip nextval cho mỗi 50 id
~~~

~~~text
allocationSize = 3:
nextId() → 1  (round-trip #1: xin khối 1..3)
nextId() → 2  (trong RAM)
nextId() → 3  (trong RAM)
nextId() → 4  (round-trip #2: xin khối 4..6)
~~~

| Strategy | Có id khi nào | Batch insert |
|---|---|---|
| IDENTITY | sau khi INSERT chạy | Hibernate tắt batch insert |
| SEQUENCE (pooled) | trước INSERT, theo khối allocationSize | batch được |
| TABLE | trước INSERT nhưng dùng bảng + lock | chậm, tránh dùng |

**Gap là bình thường**: process dừng giữa khối thì các id chưa dùng bị bỏ qua; rollback cũng không trả lại id. Nhiều instance cùng dùng một sequence nhận các khối khác nhau nên id không trùng, nhưng thứ tự id không phản ánh thứ tự thời gian. Đừng dùng id làm số hoá đơn liên tục hay làm timestamp.

### Flush, clear và chunk
Import lớn: persist theo chunk bằng đúng batch size, mỗi chunk gọi {{flush()}} (gửi batch) rồi {{clear()}} (giải phóng entity khỏi persistence context để không tốn RAM và không làm chậm dirty checking). Clear trước flush sẽ làm mất các INSERT chưa gửi.

~~~java
for (int i = 0; i < rows.size(); i++) {
    em.persist(toEntity(rows.get(i)));
    if ((i + 1) % 50 == 0) { em.flush(); em.clear(); } // 50 = hibernate.jdbc.batch_size
}
~~~

Spring Data {{saveAll()}} chỉ lặp {{save()}} từng phần tử; nó **không** tự bật batch. Batch có xảy ra hay không vẫn do cấu hình ở trên và generator quyết định.

### Production
- Xác minh batch thật sự xảy ra: bật {{hibernate.generate_statistics}} (có dòng "executing N JDBC batches") hoặc log của driver/proxy DataSource. Mapping, cascade hay thứ tự INSERT xen kẽ nhiều bảng có thể khiến batch không được tạo dù đã cấu hình.
- Batch quá lớn giữ transaction lâu, tốn heap và rollback đắt; quá nhỏ không giảm đáng kể round-trip. 20–100 thường là điểm khởi đầu, rồi đo.
- Với bulk load rất lớn, cân nhắc bỏ qua ORM: {{JdbcTemplate.batchUpdate}} hoặc lệnh {{COPY}} của PostgreSQL.

### Liên hệ phỏng vấn
Nêu: SEQUENCE có id trước INSERT nên batch được, IDENTITY cần kết quả INSERT nên Hibernate tắt batch insert. Giải thích allocationSize (khối id, giảm round-trip, phải khớp INCREMENT), gap là chấp nhận được, flush/clear theo chunk, và cách xác minh batch bằng statistics.`,
 exercises:[{title:'Sequence id pool',prompt:`Mô phỏng pooled optimizer. {{IdPool(allocationSize)}}:
- {{allocationSize}} phải dương, nếu không ném {{IllegalArgumentException}}.
- {{nextId()}} trả id tăng dần bắt đầu từ 1. Khi khối hiện tại đã hết (hoặc lần gọi đầu tiên), "xin" khối mới: tăng bộ đếm round-trip thêm 1.
- {{roundTrips()}} trả số lần đã xin khối.`,
 starter:`class IdPool{IdPool(int n){}long nextId(){throw new UnsupportedOperationException("TODO");}int roundTrips(){throw new UnsupportedOperationException("TODO");}}`,
 tests:`public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        IdPool p = new IdPool(3);
        long first = p.nextId();
        check("first id is 1 and costs one round-trip", first == 1 && p.roundTrips() == 1, "id=" + first + ", roundTrips=" + p.roundTrips());
        long second = p.nextId();
        check("same block needs no round-trip", second == 2 && p.roundTrips() == 1, "id=" + second + ", roundTrips=" + p.roundTrips());
        long third = p.nextId();
        check("block end", third == 3 && p.roundTrips() == 1, "id=" + third + ", roundTrips=" + p.roundTrips());
        long fourth = p.nextId();
        check("next block", fourth == 4 && p.roundTrips() == 2, "id=" + fourth + ", roundTrips=" + p.roundTrips());
        IdPool big = new IdPool(50);
        long last = 0;
        for (int i = 0; i < 120; i++) last = big.nextId();
        check("120 ids with allocationSize 50", last == 120 && big.roundTrips() == 3, "last=" + last + ", roundTrips=" + big.roundTrips());
        IdPool q = new IdPool(1);
        long q1 = q.nextId(), q2 = q.nextId();
        check("size one: round-trip per id", q1 == 1 && q2 == 2 && q.roundTrips() == 2, "ids=" + q1 + "," + q2 + ", roundTrips=" + q.roundTrips());
        boolean bad = false;
        try { new IdPool(0); } catch (IllegalArgumentException e) { bad = true; }
        check("reject non-positive size", bad, "IdPool(0) phải ném IllegalArgumentException");
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
 reference:`class IdPool{int size,remaining=0,roundTrips=0;long next=1;
    IdPool(int n){if(n<=0)throw new IllegalArgumentException("allocationSize must be > 0");size=n;}
    long nextId(){
        if(remaining==0){remaining=size;roundTrips++;}   // hết khối: xin khối mới (1 round-trip)
        remaining--;                                     // phát id trong RAM
        return next++;
    }
    int roundTrips(){return roundTrips;}
}`,
 hints:['Giữ remaining = số id còn lại trong khối; ban đầu là 0 nên lần gọi đầu tiên sẽ xin khối.','Khi remaining bằng 0: đặt remaining = size và tăng roundTrips.','Mỗi lần phát id: giảm remaining, trả next rồi tăng next.'],
 explain:`Mô hình tách hai việc: **xin khối** (tốn round-trip tới database) và **phát id** (chỉ trong RAM). Với allocationSize 50, 120 id chỉ cần 3 round-trip thay vì 120.

Lỗi hay gặp: tăng roundTrips ở mọi lần gọi, hoặc khởi tạo remaining = size trong constructor mà không đếm round-trip đầu tiên. Ngoài đời, nếu process dừng khi khối còn dư thì các id đó bị bỏ (gap); điều này không làm khoá chính sai, chỉ làm dãy id không liên tục.`,
 }],check:[{q:'Vì sao SEQUENCE hỗ trợ batch insert tốt hơn IDENTITY?',options:['SEQUENCE không cần id','SEQUENCE đảm bảo id liên tục, không có gap','SEQUENCE không cần bất kỳ round-trip nào','Có id trước khi INSERT, nên Hibernate có thể hoãn và gom INSERT'],answer:3,explain:`Biết id trước cho phép đưa entity vào persistence context mà chưa INSERT, rồi gửi theo batch lúc flush. Entity vẫn cần id. SEQUENCE vẫn có round-trip xin khối (giảm nhờ allocationSize) và vẫn có gap khi process dừng hoặc rollback.`},{q:'{{hibernate.jdbc.batch_size=50}} có nghĩa là gì?',options:['Gom tối đa 50 lệnh JDBC cùng dạng SQL liên tiếp vào một lần gửi','Mọi entity được ghi bằng đúng một câu SQL','Tạo 50 sequence','Cho phép 50 transaction đồng thời'],answer:0,explain:`Batch gom các lệnh JDBC cùng câu SQL (vì vậy cần order_inserts khi xen kẽ nhiều bảng) để giảm round-trip; vẫn là nhiều lệnh, trừ khi driver rewrite thành INSERT nhiều dòng. Nó không liên quan đến số sequence hay số transaction đồng thời.`},{q:'Entity dùng {{GenerationType.IDENTITY}}, đã cấu hình batch_size=50, gọi saveAll 1.000 entity. Điều gì xảy ra?',options:['10 batch INSERT, mỗi batch 100 dòng','20 batch INSERT, mỗi batch 50 dòng','Khoảng 1.000 INSERT gửi riêng lẻ, vì Hibernate tắt batch insert với IDENTITY','Lỗi khởi động vì IDENTITY không tương thích batch_size'],answer:2,explain:`Hibernate cần id ngay khi persist nên phải chạy từng INSERT để lấy generated key; batch insert bị tắt một cách âm thầm, không có lỗi khởi động. Muốn 20 batch × 50 dòng thì phải chuyển sang SEQUENCE. Con số 100 dòng/batch không khớp cấu hình nào.`}],tags:['batch insert','IDENTITY','SEQUENCE']
},
{
 id:'lesson-jpa-006',track:'jpa',order:6,title:'Owning side, cascade và orphanRemoval trong quan hệ hai chiều',level:'senior',minutes:30,
 goals:['Phân biệt owning side và inverse side, biết phía nào quyết định giá trị khóa ngoại lúc flush','Viết helper addLine và removeLine giữ cho hai phía của quan hệ luôn khớp nhau','Dùng đúng cascade PERSIST, cascade REMOVE và orphanRemoval; nhận ra REMOVE trên quan hệ ManyToOne là lỗi mất dữ liệu','Nêu được chi phí thật của orphanRemoval: Hibernate phải tải cả collection lên để so sánh'],
 body:`### Hiểu nhanh: quan hệ hai chiều cần một phía làm chủ
Order và OrderLine trỏ lẫn nhau bằng hai field:
- phía cha: {{@OneToMany(mappedBy = "order") List<OrderLine> lines}} — danh sách dòng của đơn;
- phía con: {{@ManyToOne @JoinColumn(name = "order_id") Order order}} — field trỏ về đơn.

{{mappedBy}} nói với Hibernate: "phía này chỉ để đọc, giá trị thật lấy từ field tên order ở class kia". Phía có {{@JoinColumn}} (OrderLine) gọi là **owning side** — chủ sở hữu quan hệ, vì cột khóa ngoại nằm trên bảng của nó. Phía {{mappedBy}} là **inverse side** (phía phụ, phía ngược).

Lý do nằm ở database: liên kết chỉ có MỘT chỗ để cất, là cột {{order_line.order_id}}. Khi flush, Hibernate chỉ đọc con trỏ trên **owning side** để quyết định ghi gì xuống; thay đổi ở collection phía inverse tự nó không sinh ra câu SQL nào.

### Bẫy kinh điển: chỉ set phía inverse thì FK vẫn null
~~~java
order.getLines().add(line);   // inverse side: chỉ đổi collection trong RAM -> KHONG có UPDATE
line.setOrder(order);         // owning side: đây mới là nơi Hibernate nhìn vào lúc flush
~~~
Hibernate **không** tự gọi {{line.setOrder(order)}} hộ bạn. Thêm vào collection mà quên set owning side thì row của line vẫn được INSERT (nhờ cascade PERSIST) nhưng {{order_id}} mang null — đơn hàng "mồ côi" không truy vấn được. Lỗi này qua mặt code review vì test với một đơn nhỏ vẫn chạy, chỉ lộ ra khi cần SELECT "lines của đơn 42".

Helper đặt trên aggregate root là bắt buộc khi map quan hệ hai chiều:
~~~java
class Order {
    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    private final List<OrderLine> lines = new ArrayList<>();

    public void addLine(OrderLine l) {
        lines.add(l);
        l.setOrder(this);       // luôn đổi CẢ HAI phía trong một lần gọi
    }
    public void removeLine(OrderLine l) {
        lines.remove(l);
        l.setOrder(null);       // để orphanRemoval nhìn thấy "không còn chủ"
    }
}
~~~

> Nếu muốn giữ bất biến của aggregate, đừng trả collection gốc từ getter. Trả {{List.copyOf(lines)}} hoặc collection wrap {{Collections.unmodifiableList}}, và bắt mọi thay đổi đi qua addLine/removeLine.

### Cascade: thao tác nào được "nhân bản" xuống con
{{em.persist(order)}} chỉ ghi bảng orders; nếu chưa bật cascade, Hibernate báo "entity not persistent" khi gặp line ở state new. {{cascade = PERSIST}} bảo nó persist luôn các line trong collection.

~~~seq
title: Luu don hang co hai chi tiet
actors: App | Hibernate | DB
App -> Hibernate: persist order, addLine x2
Hibernate -> Hibernate: cascade PERSIST cac line
Hibernate -> DB: INSERT orders(id)=1
Hibernate -> DB: INSERT order_line 10, sku A
Hibernate -> DB: UPDATE order_line 10 set FK=1
DB --> Hibernate: ok
Hibernate --> App: commit xong
~~~

Thứ tự SQL ở trên là mặc định: INSERT cha, INSERT con, rồi ghi FK lấy từ owning side. Hiểu thứ tự này giúp bạn đọc log SQL khi nghi vấn thiếu liên kết.

| Cascade | Ý nghĩa | Khi nào dùng |
|---|---|---|
| {{PERSIST}} | lưu cha thì lưu con | {{@OneToMany}} của aggregate, dòng luôn đi cùng đơn |
| {{MERGE}} | merge cha thì merge con | dùng kèm PERSIST khi nhận DTO từ tầng web |
| {{REMOVE}} | xóa cha thì xóa con | chỉ khi con không tồn tại độc lập |
| {{ALL}} | gộp mọi loại | nên tránh, quá rộng |

**{{cascade = REMOVE}} trên {{@ManyToOne}} là bug mất dữ liệu kinh điển.** {{@ManyToOne Customer customer}} trên Order chỉ có nghĩa "đơn thuộc về khách", nhưng Customer là dữ liệu dùng chung: thêm cascade REMOVE thì {{em.remove(order)}} xóa **luôn cả khách hàng**, trong khi khách còn bao đơn khác. Quy tắc: cascade REMOVE và orphanRemoval chỉ dành cho quan hệ "cha sở hữu con" (Order → OrderLine). Liên kết trỏ tới dữ liệu dùng chung (Customer, Product, Catalog) thì không bao giờ cascade REMOVE.

Với {{@ManyToMany}} (Student–Course), "hủy đăng ký" chỉ là gỡ **dòng trong bảng join**, không xóa Course; muốn vậy gọi {{student.getCourses().clear()}} trên owning side. {{orphanRemoval}} không tồn tại trên {{@ManyToMany}}.

### orphanRemoval khác cascade REMOVE ở chỗ nào
- {{orphanRemoval = true}} trên {{@OneToMany}}: khi một line bị **gỡ khỏi collection** và không còn ai trỏ tới, Hibernate DELETE row của nó. Đây là cách "xóa dòng khỏi đơn", không phải cách "xóa đơn".
- {{cascade = REMOVE}}: khi bạn gọi {{em.remove(order)}}, toàn bộ line bị xóa theo.

Khác nhau ở **người khởi xướng**: gỡ khỏi collection (orphan) hay xóa entity cha (cascade). Trên thực tế hai cái thường đi cùng nhau: REMOVE để dọn khi xóa đơn, orphanRemoval để dọn khi sửa đơn.

### Lỗi production hay gặp
- **{{lines.clear()}} không xóa row** nếu thiếu {{orphanRemoval}}: Hibernate chỉ bỏ tham chiếu trong RAM, row con vẫn nằm lại database với FK cũ.
- **Xóa con hàng loạt là một dạng N+1**: để biết dòng nào thành orphan, Hibernate phải **tải cả collection** lên và so với snapshot lưu lúc load. Gỡ 100.000 dòng theo cách này là đưa 100.000 row về RAM rồi so từng cái. Muốn nhanh thì dùng bulk {{DELETE FROM order_line WHERE order_id = 1}}, nhưng nó bỏ qua persistence context (entity managed giữ giá trị cũ) và phải xóa con **trước** khi xóa cha nếu FK bắt buộc.
- **{{equals}}/{{hashCode}} dựa trên field nghiệp vụ**: collection là {{Set}}, đổi sku của một dòng khiến nó "không còn là phần tử đó", {{remove}} trả false và dòng không bị xóa. Chuẩn an toàn: so theo id, hoặc dùng {{List}} nếu thứ tự có nghĩa.
- **{{cascade = ALL}} với quan hệ hai chiều** có thể gây vòng lặp merge vô hạn khi entity A và B cùng cascade sang nhau.
- **Quên set owning side khi di chuyển con**: con nằm trong collection của cha mới nhưng FK vẫn chỉ cha cũ, vì bạn sửa phía inverse.

### Liên hệ phỏng vấn
Câu hay hỏi: "Vì sao thêm vào collection mà khóa ngoại vẫn null?" Trả lời: phía {{mappedBy}} là inverse, Hibernate chỉ đọc owning side lúc flush, nên phải có helper set cả hai phía. Nói tiếp: cascade PERSIST để lưu con, orphanRemoval để xóa khi gỡ khỏi collection, cascade REMOVE để dọn khi xóa cha; điểm cộng lớn là nêu được vì sao REMOVE trên {{@ManyToOne}} nguy hiểm và vì sao orphanRemoval kéo theo chi phí tải cả collection.`,
 exercises:[{title:'Flush sinh SQL theo owning side và cascade',prompt:`Mô phỏng việc Hibernate sinh SQL từ **owning side**. Cho sẵn {{Order}} (có {{lines}}) và {{Line}} (có field {{order}}, phía owning). Cài {{Graph}}:
- {{persist(order)}}: đăng ký order vào session; gọi lặp lại không sao.
- {{addLine(order, line)}}: helper hai chiều — thêm line vào {{order.lines}} (nếu chưa có) VÀ gán {{line.order = order}}.
- {{removeLine(order, line)}}: gỡ line khỏi collection và đặt {{line.order = null}} (mô phỏng {{orphanRemoval = true}}).
- {{remove(order)}}: đánh dấu order bị xóa (mô phỏng {{cascade = REMOVE}} truyền xuống lines).
- {{flush()}}: trả về danh sách câu SQL theo đúng thứ tự sinh ra; sau flush trạng thái coi như đã đồng bộ nên flush lại không lặp câu nào. Quy tắc:
1. order đang managed và chưa bị xóa: nếu chưa từng INSERT thì {{INSERT INTO orders(id) VALUES(<id>)}}.
2. theo thứ tự {{order.lines}}: line chưa từng INSERT thì {{INSERT INTO order_line(id,sku) VALUES(<id>,'<sku>')}} — line được lưu kể cả khi {{line.order}} không trỏ về cha, vì đó là cascade PERSIST.
3. khóa ngoại lấy từ owning side: chỉ khi {{line.order == order}} và giá trị {{order_id}} này khác với lần ghi gần nhất của line thì {{UPDATE order_line SET order_id=<oid> WHERE id=<lid>}}.
4. line đã có row mà bị gỡ khỏi collection ({{removeLine}}) thì {{DELETE FROM order_line WHERE id=<lid>}}, đúng một lần.
5. order bị {{remove}}: với từng line còn trỏ về nó và đã có row thì {{DELETE FROM order_line WHERE id=<lid>}} (theo thứ tự collection), sau đó {{DELETE FROM orders WHERE id=<oid>}}; entity chưa từng INSERT thì không sinh câu DELETE nào.`,
 starter:`class Order { long id; List<Line> lines = new ArrayList<>(); Order(long i) { id = i; } }
class Line { long id; String sku; Order order; Line(long i, String s) { id = i; sku = s; } }
class Graph {
    void persist(Order o) { throw new UnsupportedOperationException("TODO"); }
    void addLine(Order o, Line l) { throw new UnsupportedOperationException("TODO"); }
    void removeLine(Order o, Line l) { throw new UnsupportedOperationException("TODO"); }
    void remove(Order o) { throw new UnsupportedOperationException("TODO"); }
    List<String> flush() { throw new UnsupportedOperationException("TODO"); }
}`,
 tests:`public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        Order o1 = new Order(1);
        Graph g1 = new Graph();
        g1.persist(o1);
        Line l1 = new Line(10, "A");
        g1.addLine(o1, l1);
        String[] want1 = {
            "INSERT INTO orders(id) VALUES(1)",
            "INSERT INTO order_line(id,sku) VALUES(10,'A')",
            "UPDATE order_line SET order_id=1 WHERE id=10",
        };
        List<String> s1 = g1.flush();
        check("owning side writes the FK", Arrays.equals(want1, s1.toArray()), "sql = " + s1);
        check("helper keeps both sides", l1.order == o1 && o1.lines.contains(l1), "thiếu một trong hai phía của liên kết");
        List<String> s2 = g1.flush();
        check("flush twice is clean", s2.isEmpty(), "sql = " + s2);

        Order o2 = new Order(2);
        Graph g2 = new Graph();
        g2.persist(o2);
        Line l2 = new Line(20, "B");
        o2.lines.add(l2);
        String[] want3 = {
            "INSERT INTO orders(id) VALUES(2)",
            "INSERT INTO order_line(id,sku) VALUES(20,'B')",
        };
        List<String> s3 = g2.flush();
        check("inverse-only add writes no FK", Arrays.equals(want3, s3.toArray()), "sql = " + s3);

        Order p = new Order(3);
        Order q = new Order(4);
        Graph g3 = new Graph();
        g3.persist(p);
        Line l3 = new Line(30, "C");
        g3.addLine(p, l3);
        g3.flush();
        g3.persist(q);
        g3.addLine(q, l3);
        String[] want4 = {
            "INSERT INTO orders(id) VALUES(4)",
            "UPDATE order_line SET order_id=4 WHERE id=30",
        };
        List<String> s4 = g3.flush();
        check("FK follows the owning side", Arrays.equals(want4, s4.toArray()), "sql = " + s4);

        Order r = new Order(5);
        Graph g4 = new Graph();
        g4.persist(r);
        Line l4 = new Line(50, "D");
        g4.addLine(r, l4);
        g4.flush();
        g4.removeLine(r, l4);
        String[] want5 = {"DELETE FROM order_line WHERE id=50"};
        List<String> s5 = g4.flush();
        check("orphanRemoval deletes the child", Arrays.equals(want5, s5.toArray()), "sql = " + s5);
        List<String> s6 = g4.flush();
        check("orphan deleted only once", s6.isEmpty(), "sql = " + s6);

        Order e = new Order(6);
        Graph g5 = new Graph();
        g5.persist(e);
        g5.addLine(e, new Line(60, "F"));
        g5.addLine(e, new Line(61, "G"));
        g5.flush();
        g5.remove(e);
        String[] want7 = {
            "DELETE FROM order_line WHERE id=60",
            "DELETE FROM order_line WHERE id=61",
            "DELETE FROM orders WHERE id=6",
        };
        List<String> s7 = g5.flush();
        check("cascade REMOVE deletes children then parent", Arrays.equals(want7, s7.toArray()), "sql = " + s7);

        Order n = new Order(7);
        Graph g6 = new Graph();
        g6.persist(n);
        g6.remove(n);
        List<String> s8 = g6.flush();
        check("never-inserted entity writes nothing", s8.isEmpty(), "sql = " + s8);

        Order k = new Order(8);
        Graph g7 = new Graph();
        g7.persist(k);
        g7.flush();
        g7.addLine(k, new Line(80, "H"));
        String[] want9 = {
            "INSERT INTO order_line(id,sku) VALUES(80,'H')",
            "UPDATE order_line SET order_id=8 WHERE id=80",
        };
        List<String> s9 = g7.flush();
        check("cascade persist inserts only the new child", Arrays.equals(want9, s9.toArray()), "sql = " + s9);

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
 reference:`class Order { long id; List<Line> lines = new ArrayList<>(); Order(long i) { id = i; } }
class Line { long id; String sku; Order order; Line(long i, String s) { id = i; sku = s; } }
class Graph {
    Map<Long, Order> managed = new LinkedHashMap<>();   // thu tu persist = thu tu flush
    Set<Long> insOrder = new HashSet<>();
    Set<Long> insLine = new HashSet<>();
    Set<Long> orphans = new LinkedHashSet<>();
    Set<Long> removed = new HashSet<>();
    Map<Long, Long> fk = new HashMap<>();               // line id -> order_id da ghi xuong DB

    void persist(Order o) { managed.putIfAbsent(o.id, o); }
    void addLine(Order o, Line l) {
        if (!o.lines.contains(l)) o.lines.add(l);
        l.order = o;                                    // OWNING side: FK doc tu day
    }
    void removeLine(Order o, Line l) { o.lines.remove(l); l.order = null; orphans.add(l.id); }
    void remove(Order o) { removed.add(o.id); }

    List<String> flush() {
        List<String> out = new ArrayList<>();
        for (Order o : new ArrayList<>(managed.values())) {
            if (removed.contains(o.id)) {               // cascade REMOVE
                for (Line l : new ArrayList<>(o.lines)) {
                    if (l.order != o) continue;         // con đã đổi cha thì không bị xóa theo
                    if (insLine.remove(l.id)) { out.add("DELETE FROM order_line WHERE id=" + l.id); fk.remove(l.id); }
                    orphans.remove(l.id);
                }
                if (insOrder.remove(o.id)) out.add("DELETE FROM orders WHERE id=" + o.id);
                managed.remove(o.id);
                continue;
            }
            if (insOrder.add(o.id)) out.add("INSERT INTO orders(id) VALUES(" + o.id + ")");
            for (Line l : o.lines) {                    // cascade PERSIST: luu con du FK the nao
                if (insLine.add(l.id)) out.add("INSERT INTO order_line(id,sku) VALUES(" + l.id + ",'" + l.sku + "')");
                if (l.order == o && !Objects.equals(fk.put(l.id, o.id), o.id))
                    out.add("UPDATE order_line SET order_id=" + o.id + " WHERE id=" + l.id);
            }
        }
        for (Long id : new ArrayList<>(orphans)) {      // orphanRemoval
            if (insLine.remove(id)) { out.add("DELETE FROM order_line WHERE id=" + id); fk.remove(id); }
            orphans.remove(id);
        }
        return out;
    }
}`,
 hints:['Giữ ba thứ đã ghi xuống database: tập id order đã INSERT, tập id line đã INSERT, và map lineId → order_id đã ghi. Flush chỉ sinh SQL khi chúng thay đổi.','Trong addLine, đừng quên gán line.order = order; test "inverse-only add writes no FK" chính là kiểm tra việc AI đó.','FK chỉ được xét khi line.order == order đang được duyệt. Dòng đã đổi cha thì để cha mới sinh UPDATE.','Orphan (line bị removeLine, đã từng INSERT) nên xử lý sau vòng duyệt order, và nhớ xóa nó khỏi tập đã-INSERT để flush sau không lặp lại DELETE.','Order bị remove mà chưa từng INSERT thì đừng sinh DELETE: không có row nào để xóa.'],
 explain:`Ba cơ chế tách bạch, và bài tập này buộc bạn chỉ ra chỗ nào tạo ra SQL:
- **Cascade PERSIST** quyết định việc INSERT con: mọi line nằm trong collection của order managed đều được lưu, bất kể {{line.order}} trỏ đi đâu.
- **Owning side** quyết định giá trị FK: UPDATE {{order_id}} chỉ sinh ra khi {{line.order}} chính là order đang duyệt. Vì vậy dòng bị "quên" set owning side có row nhưng FK null — đúng cái bẫy ngoài đời.
- **orphanRemoval** là DELETE khi phần tử bị gỡ khỏi collection, còn **cascade REMOVE** là DELETE khi entity cha bị xóa.

Lỗi hay gặp:
1. So sánh FK theo collection thay theo {{line.order}}: khi một dòng chuyển cha, {{p.lines}} cũ vẫn chứa nó nên bạn ghi đè FK về cha cũ. Hibernate thì luôn lấy {{line.order}}.
2. Quên theo dõi "giá trị đã ghi": mỗi lần flush lại sinh UPDATE lặp lại, giống Hibernate không dirty-check association.
3. Xóa cha trước xóa con: DB từ chối vì FK tham chiếu.
4. Sinh DELETE cho entity chưa từng INSERT (đơn mới tạo rồi hủy ngay), trong khi thực tế chẳng có row nào để xóa.

Trong Hibernate thật, cascade và orphanRemoval hoạt động trên entity managed, nên muốn xóa hàng loạt bạn vẫn phải tải collection lên — đó là lý do bulk DML nhanh hơn nhưng dễ để lại entity cũ trong persistence context và region L2.`,
 }],check:[{q:'Bạn gọi {{order.getLines().add(line)}} mà không gọi {{line.setOrder(order)}}, với {{cascade = PERSIST}}. Sau flush:',options:['Hibernate tự set owning side giúp bạn','Line được INSERT nhưng cột order_id vẫn null','Không có câu SQL nào cho bảng order_line','Hibernate ném lỗi lúc persist'],answer:1,explain:`Collection là phía inverse nên chỉ thêm vào đó không đủ để Hibernate biết FK. Cascade PERSIST vẫn lưu line (nó nằm trong graph được cascade), vì vậy line thành row mồ côi với order_id null. Muốn đúng phải set cả hai phía trong helper. Nếu không có cascade thì line ở state new và persist(order) mới báo lỗi "entity not persistent" — đó là trường hợp khác.`},{q:'{{@ManyToOne(cascade = CascadeType.REMOVE)}} trên field {{Order.customer}} gây ra điều gì khi {{em.remove(order)}}?',options:['Chỉ xóa dòng trong bảng orders','Xóa luôn cả Customer, dù khách còn đơn hàng khác','Bỏ liên kết và giữ Customer','Ném lỗi vì ManyToOne không hỗ trợ cascade'],answer:1,explain:`Customer là dữ liệu dùng chung. REMOVE cascades xuống nó nghĩa là mỗi lần hủy một đơn là mất một khách hàng (và các đơn khác của khách đó thành tham chiếu treo, hoặc bị chặn bởi FK). Đây là lỗi kinh điển gây mất dữ liệu. ManyToOne vẫn nhận cascade nên không có lỗi khai báo; không tồn tại chế độ "chỉ bỏ liên kết" — Hibernate gọi remove trên chính entity mà cascade trỏ tới.`},{q:'orphanRemoval và cascade REMOVE khác nhau ở điểm nào?',options:['orphanRemoval chạy khi entity con bị gỡ khỏi collection; REMOVE chạy khi entity cha bị remove','orphanRemoval chỉ dùng cho ManyToOne','Hai cái là một, chỉ khác tên','REMOVE xóa theo collection còn orphanRemoval xóa theo primary key'],answer:0,explain:`orphanRemoval kích hoạt khi liên kết bị cắt (gỡ khỏi collection, owning side đặt null) — tức "con không còn chủ thì chết". {{cascade = REMOVE}} kích hoạt khi bạn xóa cha. orphanRemoval không khai báo được trên {{@ManyToMany}}, và không áp dụng cho ManyToOne theo nghĩa sở hữu ở chiều ngược lại.`},{q:'Vì sao {{orphanRemoval}} có thể chậm trên bảng lớn?',options:['Vì nó chạy một câu DELETE lớn trong database','Vì mỗi lần flush Hibernate phải tải CẢ collection lên và so với snapshot để tìm phần tử bị gỡ','Vì nó bắt buộc bật second-level cache','Vì nó cần @Version trên entity con'],answer:1,explain:`Hibernate phải biết phần tử nào biến mất, nên nó giữ snapshot của collection từ lúc load và cần collection thật trong RAM để so. Xóa hàng chục nghìn dòng theo cách này là đưa cả collection về heap. Bulk {{DELETE FROM order_line WHERE order_id = ?}} nhanh hơn nhưng bỏ qua persistence context và cache, và phải xóa con trước khi xóa cha.`}],tags:['owning side','mappedBy','cascade','orphanRemoval']
},
{
 id:'lesson-jpa-007',track:'jpa',order:7,title:'Second-level cache và query cache',level:'senior',minutes:30,
 goals:['Phân biệt ba tầng nhớ: persistence context (L1), second-level cache (L2) và query cache','Giải thích vì sao L2 lưu state chứ không lưu object, và hệ quả với identity qua nhiều session','Nói được region bị vô hiệu thế nào khi ghi và vì sao bulk update hoặc node thứ hai làm app phục vụ dữ liệu cũ','Chọn read-only hay read-write theo loại dữ liệu và biết khi nào cache tầng service tốt hơn L2'],
 body:`### Hiểu nhanh: ba tầng nhớ của Hibernate
Một danh mục sản phẩm được đọc cả nghìn lần mỗi phút. Lần nào cũng SELECT xuống database là lãng phí, mà database thường là tài nguyên đắt nhất trong hệ thống. Có ba chỗ để cất kết quả đã đọc:
1. **Persistence context (L1)**: thuộc về một session, tức một transaction. Luôn bật, không cấu hình được, chết khi transaction kết thúc. Đây là thứ tạo ra identity map và dirty checking (bài Persistence context và dirty checking).
2. **Second-level cache (L2)**: thuộc về {{EntityManagerFactory}} (Hibernate gọi là {{SessionFactory}}), dùng chung cho **toàn ứng dụng**, sống xuyên transaction, xuyên request. Phải bật provider hỗ trợ Hibernate 6 ({{Ehcache 3}} qua {{hibernate-jcache}}, {{Infinispan}} hoặc Hazelcast) rồi khai báo entity nào được cache.
3. **Query cache**: cache kết quả truy vấn, nhưng thực chất chỉ lưu **danh sách id** của câu SQL + tham số, nên mỗi lần hit vẫn phải lấy entity từ L2 hoặc database.

Cài đặt tối thiểu: thêm dependency provider cache (ví dụ {{hibernate-jcache}} cho Hibernate 6), bật {{hibernate.cache.use_second_level_cache=true}} (qua {{spring.jpa.properties.}}), chọn region factory, rồi khai báo {{@Cacheable}} trên entity và {{@Cache(usage = ...)}} để chọn chiến lược. Trần số entry và TTL đặt trong cấu hình provider ({{ehcache.xml}} hoặc tương đương). Thêm {{hibernate.cache.use_query_cache=true}} chỉ khi thật sự cần query cache.

### L2 lưu "state", không lưu object
Điểm này hay bị trả lời sai nhất. Region L2 chứa **dehydrated state**: giá trị các cột của entity, không phải tham chiếu tới instance Java đang dùng.

~~~java
@Entity
@Cacheable
@Cache(usage = CacheConcurrencyStrategy.READ_WRITE)
class Category {
    @Id Long id;
    String name;
    @Version Integer version;   // nên có sẵn @Version cho optimistic locking; L2 không thay nó
}
~~~

Hệ quả: hai transaction đọc cùng một id nhận về **hai instance khác nhau** ({{a1 != a2}}). Không có "identity map toàn cục" — mà nếu có thì đã phá mất khả năng cô lập giữa các transaction. Trong một transaction, L1 vẫn thắng: entity đã nằm trong persistence context thì Hibernate trả lại instance đó và không đọc L2.

> Ai hỏi "L2 có phải cache object không": trả lời **cache trạng thái**, mỗi session tự dựng object. Vì thế đừng so sánh entity bằng {{==}} khi có L2.

### Ghi xuống thì region ra sao
Hibernate dùng cơ chế **ghi đè hoặc làm cũ** sau khi transaction thành công: state mới được đưa vào region (write-through), entity bị xóa thì bị gỡ khỏi region. Hai hệ quả thực tế:
- {{@Modifying}} bulk update, native SQL, script sửa dữ liệu chạy tay, hay lệnh UPDATE từ một service khác **không đi qua entity**, nên Hibernate không tự cập nhật entity cache cho từng dòng bị ảnh hưởng; region liên quan tới bảng/query space đó thường bị **evict** (Hibernate 6 có API quản lý query spaces). Ứng dụng có thể tiếp tục phục vụ dữ liệu cũ cho tới khi region được làm mới hoặc entry hết hạn, nên sau bulk DML hãy xem xét {{clearAutomatically}} và evict rõ ràng.
- Chạy nhiều node (nhiều pod Kubernetes) với cache **local trong JVM**: mỗi node giữ một region riêng. Node A ghi, node B vẫn đọc bản cũ tới khi có cơ chế **invalidation qua mạng** (Infinispan hoặc Hazelcast hỗ trợ region phân tán/cụm) hoặc TTL hết hạn.

| Chiến lược | Dành cho | Đặc điểm |
|---|---|---|
| {{read-only}} | danh mục, cấu hình, bảng tham chiếu không bao giờ sửa | rẻ nhất, không lock; sửa là có lỗi |
| {{read-write}} | đọc nhiều, sửa thỉnh thoảng | giữ soft-lock lúc ghi để reader không đọc phải giá trị đang dở |
| {{nonstrict-read-write}} | chấp nhận đọc stale trong vài giây | đơn giản, không lock, ít va chạm |
| {{transactional}} | provider có JTA ({{infinispan}}) | nhất quán theo transaction, cấu hình phức tạp nhất |

### Khi nào đáng bật, khi nào không
Đáng: bảng đọc rất nhiều mà sửa hiếm, dữ liệu nhỏ và "đóng" (country, fee table, danh mục, thông số cấu hình), nhiều request chạm cùng một id, và hệ thống chỉ một node hoặc có invalidation phân tán.
Không đáng: entity sửa thường xuyên (mỗi lần ghi là một lần vô hiệu hóa và serialize lại), entity mang collection lớn, dữ liệu phải nhất quán ngay giữ nhiều node, hoặc tỉ lệ hit thấp. Với dữ liệu hay đổi, cache ở tầng service bằng {{Caffeine}}/Redis với TTL rõ ràng và evict tường minh thường dễ kiểm soát hơn L2: bạn kiểm soát được key, thấy được tỉ lệ hit/miss và không bị bất ngờ về identity.

### Cái giá phải trả
- **RAM**: mỗi entry là state của entity, cộng thêm collection region cho từng {{@OneToMany}} được cache. Region không đặt trần sẽ làm heap phình và gây full GC.
- **Chi phí serialize/copy**: provider có thể lưu trên heap (phải copy để tránh ai đó sửa nhầm) hoặc off-heap (phải serialize) — không có "hit" nào miễn phí.
- **Khó chẩn đoán**: dev một node thì đúng, production nhiều node thì "dữ liệu cũ". Luôn có đường thoát: đặt {{jakarta.persistence.cache.retrieveMode}} thành {{BYPASS}} cho một thao tác để ép đọc DB, hoặc {{factory.getCache().evictAll()}} khi hotfix dữ liệu.
- **Proxy lazy lọt vào cache**: cache entity có association LAZY nghĩa là cache cả proxy; đọc lại ở session khác có thể lỗi hoặc kích hoạt query ngoài ý muốn. Cache **DTO** an toàn hơn.

### Vì sao query cache hiếm khi có giá trị
Nó lưu danh sách id theo đúng câu SQL và bộ tham số, nên đổi một ký tự trong câu SQL là sang key khác. Tệ hơn: Hibernate theo dõi bảng bằng **update timestamp** — bất kỳ INSERT/UPDATE/DELETE nào vào bảng đó (qua Hibernate) làm **mọi** entry liên quan mất hiệu lực. Bảng ghi thường xuyên thì gần như luôn miss, chỉ thêm chi phí tra và ghi cache. Muốn cache danh sách: cache ở tầng service, hoặc dùng DTO projection.

### Liên hệ phỏng vấn
Câu hỏi kiểu này hay gặp: "Second-level cache khác gì caching bằng Redis? Bao giờ bạn bật nó?" Cách trả lời có chiều sâu: phân biệt phạm vi (transaction vs ứng dụng), nêu L2 lưu state nên không giữ identity, giải thích invalidation khi ghi và vấn đề nhiều node, rồi cho biết mình chỉ bật cho bảng đọc nhiều ghi ít với {{read-only}} hoặc {{read-write}}; dữ liệu hay đổi thì để cache ở tầng service kèm TTL. Điểm cộng: nói cách xác minh bằng {{hibernate.generate_statistics}} ({{cache hits, misses, puts}}) và cách thoát khi dữ liệu cũ ({{retrieveMode = BYPASS}}).`,
 exercises:[{title:'Region L2 dung chung qua nhieu session',prompt:`Mô phỏng **second-level cache**: region dùng chung nhiều session và lưu **state**, không lưu object. Cho sẵn {{Account}} và {{DbSim}} ({{read(id)}} đếm một lần truy vấn database). Cài {{HibernateLite}}:
- {{HibernateLite(db, capacity)}}: region L2 chứa tối đa {{capacity}} entry (dương); khi đầy, phần tử **dùng lâu nhất** bị đẩy ra (LRU).
- {{openSession()}}: bắt đầu session mới — identity map cấp session (L1) làm lại từ đầu, region L2 giữ nguyên.
- {{find(id)}}: nếu session đang mở và L1 đã có id thì trả **đúng instance** đó, không đụng L2 và database. Nếu L1 chưa có (hoặc chưa mở session) thì tra L2: hit thì đếm một hit và dựng instance **mới** từ state đã cache; miss thì đếm một miss, gọi {{db.read(id)}} rồi đưa state vào region. Instance luôn được ghi vào L1 của session đang mở.
- {{save(id, name)}}: ghi {{name}} vào database và cập nhật state trong region (write-through); **không** sửa instance đang nằm trong session hiện tại.
- {{bulkSetAllNames(name)}}: đổi tên mọi dòng trong database và **xóa sạch region** (Hibernate evict toàn bộ region khi chạy bulk DML).
- {{hits()}}, {{misses()}}: số lần tra L2, chỉ tính khi L1 miss; {{regionSize()}}: số entry đang có trong region.`,
 starter:`class Account { long id; String name; Account(long i, String n) { id = i; name = n; } }
class DbSim {
    Map<Long, String> rows = new HashMap<>();
    int queries = 0;
    void put(long id, String name) { rows.put(id, name); }
    String read(long id) { queries++; return rows.get(id); }
    void renameAll(String name) { for (long k : new ArrayList<>(rows.keySet())) rows.put(k, name); }
}
class HibernateLite {
    HibernateLite(DbSim d, int capacity) { throw new UnsupportedOperationException("TODO"); }
    void openSession() { throw new UnsupportedOperationException("TODO"); }
    Account find(long id) { throw new UnsupportedOperationException("TODO"); }
    void save(long id, String name) { throw new UnsupportedOperationException("TODO"); }
    void bulkSetAllNames(String name) { throw new UnsupportedOperationException("TODO"); }
    int hits() { throw new UnsupportedOperationException("TODO"); }
    int misses() { throw new UnsupportedOperationException("TODO"); }
    int regionSize() { throw new UnsupportedOperationException("TODO"); }
}`,
 tests:`public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    static DbSim seed() {
        DbSim d = new DbSim();
        d.put(1, "A"); d.put(2, "B"); d.put(3, "C");
        return d;
    }
    public static void main(String[] args) {
        DbSim db = seed();
        HibernateLite h = new HibernateLite(db, 5);
        h.openSession();
        Account a = h.find(1);
        Account b = h.find(1);
        check("L1 hit returns the same instance", a == b, "identity map khong hoat dong");
        check("L1 hit costs no query", db.queries == 1 && "A".equals(a.name), "queries = " + db.queries);
        check("first read is a miss", h.hits() == 0 && h.misses() == 1, "hits = " + h.hits() + ", misses = " + h.misses());

        h.openSession();
        Account c = h.find(1);
        check("L2 hit needs no new query", db.queries == 1 && "A".equals(c.name), "queries = " + db.queries + ", name = " + c.name);
        check("L2 does not keep identity across sessions", c != a, "L2 luu state nen session moi co instance rieng");
        check("hit counted once", h.hits() == 1 && h.misses() == 1, "hits = " + h.hits() + ", misses = " + h.misses());

        h.save(1, "B2");
        Account d2 = h.find(1);
        check("save leaves the open session alone", d2 == c && "A".equals(d2.name), "name = " + d2.name);
        h.openSession();
        Account e = h.find(1);
        check("save writes through to the region", "B2".equals(e.name) && db.queries == 1, "name = " + e.name + ", queries = " + db.queries);
        check("write-through causes no extra miss", h.misses() == 1, "misses = " + h.misses());

        h.bulkSetAllNames("Z");
        h.openSession();
        Account f = h.find(2);
        check("bulk update evicts the whole region", "Z".equals(f.name) && db.queries == 2, "name = " + f.name + ", queries = " + db.queries);
        check("region read after eviction is a miss", h.misses() == 2, "misses = " + h.misses());

        DbSim db2 = seed();
        HibernateLite g = new HibernateLite(db2, 2);
        g.openSession(); g.find(1);
        g.openSession(); g.find(2);
        g.openSession(); g.find(1);
        g.openSession(); g.find(3);
        int before = db2.queries;
        g.openSession();
        Account t2 = g.find(2);
        check("LRU evicts the least recently used entry", db2.queries == before + 1 && "B".equals(t2.name), "queries " + before + " -> " + db2.queries);
        check("region never exceeds capacity", g.regionSize() == 2, "regionSize = " + g.regionSize());

        DbSim db3 = seed();
        HibernateLite k = new HibernateLite(db3, 5);
        Account x1 = k.find(1);
        Account x2 = k.find(1);
        check("no open session: L2 answers but builds a new instance", x1 != x2 && db3.queries == 1 && k.hits() == 1, "x1 == x2 la " + (x1 == x2) + ", queries = " + db3.queries + ", hits = " + k.hits());
        k.openSession();
        Account x3 = k.find(1);
        Account x4 = k.find(1);
        check("an open session puts L1 on top of L2", x3 == x4 && db3.queries == 1 && k.misses() == 1, "queries = " + db3.queries + ", misses = " + k.misses());

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
 reference:`class Account { long id; String name; Account(long i, String n) { id = i; name = n; } }
class DbSim {
    Map<Long, String> rows = new HashMap<>();
    int queries = 0;
    void put(long id, String name) { rows.put(id, name); }
    String read(long id) { queries++; return rows.get(id); }
    void renameAll(String name) { for (long k : new ArrayList<>(rows.keySet())) rows.put(k, name); }
}
class HibernateLite {
    DbSim db; int cap;
    LinkedHashMap<Long, String> l2 = new LinkedHashMap<>();  // region: id -> STATE, không phải object
    LinkedHashMap<Long, Account> l1;                         // identity map cua session dang mo, null = chua mo
    int hits, misses;

    HibernateLite(DbSim d, int capacity) { db = d; cap = capacity; }
    void openSession() { l1 = new LinkedHashMap<>(); }

    Account find(long id) {
        if (l1 != null) { Account a = l1.get(id); if (a != null) return a; }   // L1 thang: khong cham L2 lan database
        Account fresh = new Account(id, state(id));                            // session moi = instance moi
        if (l1 != null) l1.put(id, fresh);
        return fresh;
    }
    private String state(long id) {
        if (l2.containsKey(id)) { hits++; String s = l2.remove(id); l2.put(id, s); return s; }  // được chạm thì ở lại gần hơn
        misses++;
        String s = db.read(id);
        l2.put(id, s);
        while (l2.size() > cap) l2.remove(l2.keySet().iterator().next());       // đầy thì: đẩy phần tử lâu dùng nhất ra
        return s;
    }
    void save(long id, String name) { db.rows.put(id, name); l2.remove(id); l2.put(id, name); }  // write-through, bo qua L1
    void bulkSetAllNames(String name) { db.renameAll(name); l2.clear(); }       // bulk DML: xoa sach region
    int hits() { return hits; }
    int misses() { return misses; }
    int regionSize() { return l2.size(); }
}`,
 hints:['Region phải là LinkedHashMap để giữ thứ tự dùng: khi truy cập một entry, remove rồi put lại để nó trở thành phần tử mới nhất.','find: kiểm tra L1 trước. Chỉ khi L1 miss mới tra region, và chỉ khi region miss mới gọi db.read (đừng đếm nhầm hit/miss).','L2 lưu String (state), không lưu Account: mỗi lần lấy từ region phải new Account(...), nếu không hai session sẽ dùng chung một instance.','save chỉ đụng database và region; instance trong session đang mở phải giữ nguyên giá trị cũ — đó là hành vi thật của L1.','bulkSetAllNames thì l2.clear() toàn bộ region; đừng cập nhật từng entry.'],
 explain:`Bài tập này dạy ba điều mà người ta hay nhầm khi nói về L2:
1. **L1 thắng L2.** find hai lần trong cùng session chỉ xuống region một lần; lần thứ hai là instance y hệt. Đó là lý do {{save}} không làm thay đổi mà bạn đọc lại trong cùng transaction nhìn thấy giá trị mới.
2. **L2 không giữ identity.** Region lưu state, nên session mới tạo instance mới ({{c != a}}). Nếu bạn cache thẳng object, hai transaction sẽ sửa chung một instance và phá vỡ cô lập — cũng là lý do Hibernate không làm vậy.
3. **Ghi thì region phải cũ đi.** Write-through khi ghi qua entity, nhưng bulk DML thì chỉ có nước xóa cả region ({{l2.clear()}}), và đó chính xác là cách Hibernate đối xử với {{@Modifying}}: evict toàn bộ region của bảng.

Bẫy khi cài:
- Đếm hit/miss khi L1 đã hit → số liệu sai, phải để block L1 trả về sớm.
- LRU sai thứ tự: chỉ cho entry vào cuối khi nó **được dùng**, nếu không bạn đẩy nhầm entry đang nóng.
- Dùng {{put}} mà không remove trước: LinkedHashMap theo insertion-order sẽ không đổi vị trí, entry tưởng còn mới hóa ra bị đẩy ra đầu tiên.

Ngoài đời bạn không tự viết cái này; nhưng nó giải thích vì sao "bật L2 cho bảng hay ghi" và "đọc lại thấy dữ liệu cũ" là hai sự cố rất thật, và vì sao {{regionSize}}/hit ratio cần được giám sát.`,
 }],check:[{q:'Second-level cache của Hibernate chứa gì trong region?',options:['Tham chiếu tới object entity đang được session dùng','State của entity (giá trị các cột), nên mỗi session dựng instance riêng','Câu SQL đã chuẩn bị sẵn','Danh sách id của từng câu query đã chạy'],answer:1,explain:`Nếu region giữ object đang dùng, nhiều transaction sẽ sửa chung một instance và hỏng tính cô lập. Vì vậy Hibernate "sấy khô" state để cất, và mỗi session đọc ra lại tạo instance mới. Câu SQL chuẩn bị thuộc về statement cache; danh sách id là việc của query cache, không phải entity region.`},{q:'Hai transaction nối tiếp nhau cùng {{find}} một id đang có trong L2. Điều gì đúng?',options:['Transaction thứ hai nhận đúng object mà transaction thứ nhất đã trả','Mỗi transaction nhận một instance khác nhau, vì identity map chỉ phạm vi một session','Transaction thứ hai phải xuống database','Cả hai transaction phải qua query cache'],answer:1,explain:`Identity là hợp đồng **trong một** persistence context, không phải toàn ứng dụng — nên mỗi session có instance riêng (đều mang cùng giá trị). L2 hit thì không xuống database, và query cache không liên quan tới find theo id.`},{q:'Bạn chạy {{@Modifying @Query("UPDATE Category c SET c.name = :n")}} trong lúc một entity Category đã nằm trong persistence context và trong L2. Chuyện gì xảy ra?',options:['Cả context và region đều tự cập nhật cho khớp','Context giữ giá trị cũ; region bị evict toàn bộ theo bảng, nên phải clear context nếu muốn đọc số mới','Hibernate bỏ qua câu lệnh vì có L2','Region giữ nguyên, context được làm mới'],answer:1,explain:`Bulk DML chạy thẳng xuống database, không đụng entity managed nào, nên instance trong session vẫn giữ giá trị cũ (phải {{clear()}} hoặc {{@Modifying(clearAutomatically = true)}}). Region thì Hibernate vô hiệu theo bảng, nên lần đọc kế tiếp sẽ xuống DB. Đây là nguồn sự cố "sửa xong API vẫn trả dữ liệu cũ".`},{q:'Vì sao query cache thường không đáng bật?',options:['Vì nó chỉ cache danh sách id và bị vô hiệu hóa mỗi khi có ghi vào bảng đó','Vì Hibernate không hỗ trợ query cache','Vì nó chỉ làm việc với {{@Version}}','Vì nó bắt buộc phải dùng Redis'],answer:0,explain:`Query cache lưu id theo câu SQL và tham số, entity vẫn phải lấy từ L2 hoặc DB; và mọi thao tác ghi qua Hibernate vào bảng liên quan làm entry mất hiệu lực. Bảng ghi thường xuyên thì tỉ lệ hit gần bằng 0. Hibernate có hỗ trợ ({{use_query_cache}}), nó không phụ thuộc {{@Version}} và provider cache không nhất thiết là Redis.`}],tags:['second-level cache','query cache','cache invalidation','Hibernate']
},
{
 id:'lesson-jpa-008',track:'jpa',order:8,title:'Dirty checking: snapshot, @DynamicUpdate và chi phí',level:'senior',minutes:25,
 goals:['Giải thích dirty checking so từng field với snapshot và vì sao setter không gửi SQL','So sánh UPDATE mọi cột mặc định với @DynamicUpdate và bytecode enhancement','Nhận biết chi phí dirty checking trên transaction lớn và cách giảm bằng read-only, clear, batch'],
 body:`### Hiểu nhanh
Dirty checking đã được giới thiệu ở bài Persistence context: Hibernate lưu snapshot lúc load, flush so từng field. Bài này đào sâu **chi phí và các biến thể** để bạn trả lời "khi nào nên tối ưu dirty checking".

### UPDATE mặc định: mọi cột
Mặc định Hibernate sinh UPDATE chứa **tất cả** cột của entity, kể cả những cột không đổi:
~~~sql
UPDATE account SET name = ?, email = ?, status = ?, version = ? WHERE id = ? AND version = ?
~~~
Lợi: câu SQL cố định nên tái dùng prepared statement (statement cache). Tốn: gửi nhiều tham số hơn, và database phải ghi các cột không đổi (trigger, index update).

### @DynamicUpdate: chỉ cột đổi
~~~java
@Entity
@DynamicUpdate
class Account { ... }
~~~
Hibernate sinh UPDATE chỉ các cột thực sự đổi. Có lợi với bảng rất nhiều cột hoặc cột lớn (TEXT, JSON). Cái giá: mỗi tổ hợp cột đổi là một câu SQL khác, nên JDBC/DB có ít cơ hội tái dùng prepared statement (statement cache) hơn; và Hibernate vẫn phải so snapshot để biết cột nào đổi (dirty check không biến mất). Chỉ bật sau khi đo (ví dụ bật {{hibernate.generate_statistics}} hoặc dùng profiler).

### Bytecode enhancement
Mặc định dirty checking chạy lúc flush: duyệt entity managed, so mọi field với snapshot. Với entity lớn và nhiều entity, chi phí này đáng kể. Bytecode enhancement (bật tường minh trong build, ví dụ plugin {{hibernate-enhance-maven-plugin}} của Hibernate ORM) chèn code vào setter/getter để **đánh dấu field bẩn ngay lúc gán** (dirty tracking), nên flush chỉ cần đọc danh sách field đã đổi, không so toàn bộ. Phải bật tường minh trong build; đừng giả định project đã có. Có thể ảnh hưởng tương tác với một số công cụ dùng bytecode (AOP, JaCoCo) nên kiểm tra kỹ; chỉ cân nhắc sau khi profiling.

### Flush mode
- AUTO (mặc định): flush trước commit và trước query có thể bị ảnh hưởng bởi thay đổi đang chờ, để query thấy dữ liệu mới nhất.
- COMMIT: chỉ flush trước commit; query không tự flush, nhanh hơn nhưng query có thể thấy dữ liệu cũ trong cùng transaction.
- MANUAL: chỉ flush khi gọi flush().

### Chi phí trên transaction lớn
Mỗi entity managed tốn RAM cho object và snapshot; mỗi flush duyệt tất cả. Import 1 triệu dòng trong một transaction dễ OOM hoặc flush rất chậm. Cách làm: xử lý theo chunk (ví dụ 500 entity), mỗi chunk flush() rồi clear(). Phải flush trước clear, nếu không thay đổi chưa gửi sẽ mất.

### Read-only
@Transactional(readOnly = true) giúp Hibernate không giữ snapshot và bỏ dirty checking cho entity đọc ra, tiết kiệm RAM và CPU. Dùng cho endpoint chỉ đọc.

### Pitfall production
- Dirty checking chạy trên **mọi** entity managed, kể cả entity chỉ đọc trong transaction dài. Một transaction import lớn giữ hàng trăm nghìn entity trong persistence context sẽ làm flush chậm và tốn RAM.
- {{@DynamicUpdate}} không tự động bật; phải khai báo tường minh và đo bằng statistics.
- Bytecode enhancement thay đổi bytecode lúc build, phải kiểm tra tương thích với agent/proxy khác (Spring AOP, JaCoCo).
- Flush mode COMMIT có thể làm query trong transaction thấy dữ liệu cũ; chỉ dùng khi chắc chắn.

### Cơ chế từng bước: từ load đến flush UPDATE
Hiểu từng bước để thấy tại sao dirty checking chỉ "so sánh lúc flush" và vì sao UPDATE luôn chứa mọi cột:

1. **Load**: Hibernate SELECT entity, lưu **snapshot** — bản sao giá trị các cột lúc đọc. Snapshot là giá trị (string, int…), không phải tham chiếu tới object; nếu giữ cùng object, setter đổi cả hai và không bao giờ phát hiện thay đổi.
2. **Sửa trong RAM**: bạn gọi setter trên entity managed. Chỉ đổi object Java, không phát sinh SQL. Snapshot vẫn giữ giá trị cũ.
3. **Flush**: trước commit (hoặc trước query bị ảnh hưởng bởi FlushMode AUTO), Hibernate duyệt các entity managed, so field hiện tại với snapshot. Entity nào khác → sinh UPDATE.
4. **UPDATE**: mặc định sinh UPDATE chứa **tất cả** cột của entity, kể cả cột không đổi. Lý do: câu SQL cố định nên JDBC/DB có thể tái dùng prepared statement (statement cache).
5. **Sau flush**: Hibernate cập nhật snapshot bằng giá trị hiện tại; nếu không, flush lần sau sẽ lặp lại UPDATE.

Vì sao thiết kế như vậy? Snapshot cho phép dirty checking chỉ cần so sánh, không cần ghi nhớ lịch sử. UPDATE mọi cột là một thỏa thuận: giảm chi phí phân tích SQL, nhưng tốn payload lớn hơn và database ghi các cột không đổi.

~~~java
// Ví dụ: entity Account, load xong sửa name
Account a = em.find(Account.class, 1L);
// snapshot = {name: "A", email: "a@x.com", status: "ACTIVE", version: 1}
a.setName("B");                          // chỉ đổi object trong RAM, chưa có SQL
// commit → flush: UPDATE account SET name=?, email=?, status=?, version=? WHERE id=?
~~~

| Cách | UPDATE | Ưu điểm | Cái giá |
|---|---|---|---|
| Mặc định | mọi cột | statement cache tốt, câu SQL cố định | gửi nhiều tham số, DB ghi cột không đổi (trigger, index update) |
| @DynamicUpdate | chỉ cột đổi | giảm payload, tốt bảng nhiều cột hoặc cột lớn (TEXT, JSON) | mỗi tổ hợp cột là một câu SQL khác → giảm cơ hội tái dùng prepared statement |
| Bytecode enhancement | marking | flush chỉ đọc danh sách field đã đổi, không so toàn bộ | phải bật tường minh trong build, có thể tương tác với AOP/JaCoCo |

### Lỗi hay gặp trên production
- **Transaction dài, import lớn**: mỗi entity managed tốn RAM cho object và snapshot; mỗi flush phải so toàn bộ. Import 1 triệu dòng trong một transaction dễ OOM hoặc flush rất chậm. Cách: xử lý theo chunk (ví dụ 500 entity), mỗi chunk {{flush()}} rồi {{clear()}}. Phải flush **trước** clear, nếu không thay đổi chưa gửi sẽ mất.
- **@DynamicUpdate không tự động bật**: phải khai báo tường minh và đo bằng statistics ({{hibernate.generate_statistics}}) hoặc profiler. Bảng ít cột thì UPDATE mọi cột tái dùng statement cache tốt hơn — chỉ nên bật khi đã đo thấy lợi.
- **Flush mode COMMIT**: chỉ flush trước commit; query trong cùng transaction có thể thấy dữ liệu cũ. Chỉ dùng khi chắc chắn không cần query thấy dữ liệu mới.
- **Read-only endpoint mà vẫn giữ snapshot**: {{@Transactional(readOnly = true)}} giúp Hibernate không giữ snapshot và bỏ dirty checking cho entity đọc ra, tiết kiệm RAM và CPU. Dùng cho endpoint chỉ đọc.

### Liên hệ phỏng vấn
1. **"Dirty checking cost bao nhiêu và tối ưu thế nào?"** — Trả lời: snapshot per entity (RAM), full scan mỗi flush (CPU), UPDATE mọi cột mặc định (payload). Tối ưu: {{@DynamicUpdate}} (bảng nhiều cột), bytecode enhancement (giảm so snapshot), {{@Transactional(readOnly = true)}} (bỏ snapshot cho entity đọc), chunk + flush + clear (transaction lớn). Luôn đo trước khi tối ưu.
2. **"So sánh @DynamicUpdate với UPDATE mọi cột — khi nào chọn cái nào?"** — Bảng nhiều cột hoặc cột lớn (TEXT, JSON) thì {{@DynamicUpdate}} giảm payload; bảng ít cột thì UPDATE mọi cột tái dùng statement cache tốt hơn. Bytecode enhancement là tối ưu khác giảm chi phí so snapshot, không bắt buộc đi cùng.
3. **"@Transactional(readOnly = true) có tác dụng gì với dirty checking?"** — Hibernate không giữ snapshot và bỏ dirty checking cho entity đọc ra, tiết kiệm RAM và CPU. Vẫn SELECT được, không cho phép ghi; ghi trong read-only transaction có thể gây lỗi hoặc bị bỏ qua tuỳ provider.`,
 exercises:[{title:'Đếm cột đổi cho UPDATE động',prompt:`Mô phỏng dirty checking trả về danh sách field đổi theo thứ tự {{name}}, {{email}}, {{status}}. Cài {{DirtyTracker}}:
- Constructor nhận snapshot ban đầu (name, email, status).
- {{current(n, e, s)}} cập nhật state hiện tại.
- {{dirty()}} trả danh sách tên field đổi theo thứ tự name, email, status; nếu không đổi thì rỗng.
- {{flush()}} cập nhật snapshot bằng state hiện tại và trả dirty() trước khi cập nhật.`,
 starter:`class DirtyTracker{DirtyTracker(String n,String e,String s){}void current(String n,String e,String s){}List<String> dirty(){throw new UnsupportedOperationException("TODO");}List<String> flush(){throw new UnsupportedOperationException("TODO");}}`,
 tests:`public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        DirtyTracker t = new DirtyTracker("A", "a", "ACTIVE");
        check("clean is empty", t.dirty().isEmpty(), "dirty = " + t.dirty());
        t.current("B", "a", "ACTIVE");
        check("one field changed", List.of("name").equals(t.dirty()), "dirty = " + t.dirty());
        check("dirty repeatable before flush", List.of("name").equals(t.dirty()), "dirty = " + t.dirty());
        List<String> f = t.flush();
        check("flush returns dirty list", List.of("name").equals(f), "flush = " + f);
        check("after flush clean", t.dirty().isEmpty(), "dirty = " + t.dirty());
        t.current("C", "b", "INACTIVE");
        check("multiple fields in order", List.of("name", "email", "status").equals(t.dirty()), "dirty = " + t.dirty());
        t.current("B", "a", "ACTIVE");
        check("value changed back is not dirty", t.dirty().isEmpty(), "dirty = " + t.dirty());
        DirtyTracker t2 = new DirtyTracker("X", "x", "S");
        t2.current("X", "x", "S");
        t2.flush();
        t2.current("Y", "x", "S");
        check("flush updates snapshot", List.of("name").equals(t2.dirty()), "dirty = " + t2.dirty());
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
 reference:`class DirtyTracker {
    String sn, se, ss; String cn, ce, cs;
    DirtyTracker(String n, String e, String s) { sn = cn = n; se = ce = e; ss = cs = s; }
    void current(String n, String e, String s) { cn = n; ce = e; cs = s; }
    List<String> dirty() {
        List<String> d = new ArrayList<>();
        if (!Objects.equals(sn, cn)) d.add("name");
        if (!Objects.equals(se, ce)) d.add("email");
        if (!Objects.equals(ss, cs)) d.add("status");
        return d;
    }
    List<String> flush() {
        List<String> d = dirty();
        if (!d.isEmpty()) { sn = cn; se = ce; ss = cs; }
        return d;
    }
}`,
 hints:['Giữ snapshot (sn, se, ss) và current (cn, ce, cs) riêng.','dirty() so từng field theo thứ tự name, email, status.','flush() cập nhật snapshot bằng current nếu có thay đổi.'],
 explain:`Dirty checking so giá trị, không đếm số lần gán. Lỗi hay gặp: cập nhật snapshot ở mọi lần dirty() thay vì flush(), hoặc không cập nhật sau flush khiến flush sau lặp lại UPDATE.`},
],
check:[{q:'@DynamicUpdate có lợi khi nào?',options:['Bảng rất ít cột','Bảng rất nhiều cột hoặc cột lớn, và đã đo thấy lợi','Mọi entity','Khi dùng bytecode enhancement'],answer:1,explain:`@DynamicUpdate chỉ gửi cột đổi, có lợi với bảng nhiều cột hoặc cột lớn. Với bảng ít cột, UPDATE mọi cột tái dùng prepared statement tốt hơn. Bytecode enhancement là tối ưu khác (giảm chi phí so snapshot), không bắt buộc đi cùng.`},{q:'@Transactional(readOnly = true) giúp gì?',options:['Tự động commit nhanh hơn','Hibernate không giữ snapshot và bỏ dirty checking cho entity đọc ra','Tắt hoàn toàn SQL','Cho phép ghi trong transaction'],answer:1,explain:`Read-only báo Hibernate không cần theo dõi thay đổi, nên không giữ snapshot, tiết kiệm RAM và CPU dirty checking. Nó không tắt SQL (vẫn SELECT) và không cho phép ghi; ghi trong read-only transaction có thể gây lỗi hoặc bị bỏ qua tuỳ provider.`},{q:'Vì sao UPDATE mặc định chứa mọi cột?',options:['Chỉ để giảm số câu SQL','Tái dụng prepared statement (statement cache) tốt hơn; cái giá là payload lớn hơn và DB ghi cột không đổi','Vì Hibernate không biết cột nào đổi','Để hỗ trợ @DynamicUpdate'],answer:1,explain:`Câu SQL cố định cho một entity luôn có cùng dạng, JDBC/DB có thể chuẩn bị sẵn và tái dùng. Cái giá: gửi nhiều tham số hơn, và database phải ghi các cột không đổi (kích hoạt trigger, cập nhật index). @DynamicUpdate thay đổi câu SQL để chỉ gửi cột đổi, giảm payload nhưng giảm cơ hội tái dùng prepared statement.`},{q:'Bytecode enhancement làm gì để giảm chi phí dirty checking?',options:['Tự động thêm @DynamicUpdate cho mọi entity','Chèn code vào setter/getter để đánh dấu field bẩn ngay lúc gán, flush chỉ đọc danh sách field đã đổi','Tắt dirty checking hoàn toàn','Chỉ áp dụng cho entity có @Version'],answer:1,explain:`Bytecode enhancement chèn code vào setter để ghi nhận ngay khi field bị đổi, nên flush không cần so toàn bộ snapshot mà chỉ đọc danh sách field đã đánh dấu. Phải bật tường minh trong build (ví dụ plugin hibernate-enhance-maven-plugin) và kiểm tra tương tác với AOP, JaCoCo; đừng giả định project đã có.`}],
  tags:['dirty checking','@DynamicUpdate','flush mode']
},
{
 id:'lesson-jpa-009',track:'jpa',order:9,title:'Thứ tự flush và ActionQueue',level:'senior',minutes:25,
 goals:['Giải thích Hibernate flush theo thứ tự insert → update → delete','Hiểu vì sao xóa rồi thêm cùng unique key vẫn lỗi và cách sửa bằng flush giữa chừng','Mô phỏng ActionQueue với bảng có unique constraint'],
 body:`### Hiểu nhanh: ActionQueue
Khi flush, Hibernate không gửi SQL theo thứ tự bạn gọi persist/remove. Nó xếp các thao tác vào **ActionQueue** và flush theo thứ tự cố định: **insert → update → delete** (và trong cùng loại theo thứ tự đăng ký). Lý do: đảm bảo FK và constraint được tôn trọng — insert cha trước con, delete con trước cha.

### Vì sao "xóa rồi thêm cùng unique key" vẫn lỗi
Giả sử bảng có unique constraint trên email. Trong một transaction:
1. Xóa user có email a@x.com.
2. Thêm user mới cũng email a@x.com.
Bạn nghĩ unique không còn bị chiếm. Nhưng flush gửi DELETE sau INSERT (vì insert → delete): INSERT chạy trước, thấy a@x.com vẫn còn (chưa bị xóa) → vi phạm unique. Lỗi xảy ra dù logic của bạn đúng.

### Cách sửa
- Gọi em.flush() giữa hai thao tác: flush đầu tiên gửi DELETE xuống DB, sau đó INSERT mới không bị chặn.
- Hoặc dùng UPDATE thay vì delete+insert.
- Hoặc xử lý ở DB (deferred constraint) nhưng Hibernate không tự làm.

### Thứ tự và FK
Hibernate cố gắng sắp xếp insert/delete để tôn trọng ràng buộc khóa ngoại (FK, foreign key — cột trỏ sang id của bảng khác): insert cha trước con, delete con trước cha (nhờ phân tích quan hệ và cascade/orphan). Nhưng việc này không phải lúc nào cũng "tự cứu" được mọi trường hợp phức tạp (quan hệ vòng, mapping tự quản). Nếu bạn gây mâu thuẫn rõ ràng, DB sẽ từ chối FK.

### ActionQueue và entity state
Hibernate theo dõi entity state (new/transient, managed, removed/detached) và chỉ sinh SQL cho thay đổi. Khi bạn gọi {{remove()}} trên entity managed, nó chuyển sang state removed và ActionQueue thêm delete action. Khi {{persist()}} entity mới (transient — chưa có trong DB/context), thêm insert action. Flush thực thi tất cả action theo thứ tự insert → update → delete.

### Vì sao không gửi theo thứ tự gọi
Nếu gửi theo thứ tự gọi, persist con trước cha sẽ vi phạm FK; remove cha trước con cũng vi phạm. ActionQueue sắp xếp để an toàn. Đây là lý do log SQL thường không khớp với code Java.

### Pitfall production
- Unique constraint trên cột thường xuyên bị "đổi" bằng delete+insert sẽ fail nếu không flush giữa chừng.
- Bulk delete + insert cùng unique key: nên dùng UPDATE hoặc flush rõ ràng.
- Thứ tự insert theo thứ tự đăng ký: nếu persist con trước cha mà không cascade, FK fail.
- Deferred constraint (PostgreSQL) có thể cho phép insert/delete trong transaction rồi kiểm tra lúc commit, nhưng Hibernate không tự bật; phải cấu hình DB.
- Khi debug, bật hibernate.show_sql và format_sql để xem thứ tự thực tế; so sánh với code để hiểu ActionQueue.

### Cơ chế từng bước: ActionQueue xếp action thế nào và vì sao
Hiểu từng bước để thấy tại sao Hibernate không gửi SQL theo thứ tự bạn gọi:

1. **Đăng ký action**: Khi bạn gọi {{persist(entity)}} (entity ở state new), Hibernate thêm một **insert action** vào ActionQueue. Khi gọi {{remove(entity)}} (entity managed), thêm một **delete action**. Khi entity managed có field đổi, dirty checking thêm một **update action** lúc flush. Mỗi action ghi lại entity id và loại.
2. **Xếp hàng**: ActionQueue giữ các action trong ba hàng đợi riêng: **insert**, **update**, **delete**. Trong mỗi hàng đợi, thứ tự là thứ tự đăng ký (giống thứ tự bạn thao tác).
3. **Flush**: Hibernate thực thi theo thứ tự cố định: **insert → update → delete**. Chỉ khi đó các câu SQL mới được gửi xuống database.
4. **Vì sao thứ tự này?** Nếu insert con trước cha, FK sẽ từ chối (con trỏ vào cha chưa có). Nếu delete cha trước con, FK cũng từ chối (con vẫn trỏ vào cha đã xóa). Với unique constraint: insert trước delete có thể bị Blocked nếu cùng key. Với FK: insert cha trước con, delete con trước cha — thứ tự insert → update → delete tự động đảm bảo điều đó.

Ví dụ: persist order (cha), persist order_line (con) → flush gửi INSERT orders trước, INSERT order_line sau. Xóa order_line trước, xóa order sau → flush gửi DELETE order_line trước, DELETE orders sau.

~~~java
// Code Java:
em.persist(order);       // thêm insert action
em.persist(line);        // thêm insert action
em.remove(line2);        // thêm delete action
// Flush → SQL:
//   INSERT INTO orders(id) VALUES(1)
//   INSERT INTO order_line(id) VALUES(10)
//   DELETE FROM order_line WHERE id=11
~~~

| Loại | thứ tự trong ActionQueue | Lý do |
|---|---|---|
| Insert | theo thứ tự đăng ký | insert cha trước con (FK) |
| Update | sau insert, trước delete | dirty checking |
| Delete | cuối cùng | delete con trước cha (FK) |

### Lỗi hay gặp trên production
- **Xóa rồi thêm cùng unique key vẫn lỗi**: bảng có unique constraint trên email. Trong một transaction: xóa user email a@x.com, thêm user mới cùng email. Flush gửi INSERT trước DELETE → INSERT thấy a@x.com vẫn còn (chưa bị xóa) → vi phạm unique. Cách sửa: gọi {{em.flush()}} giữa hai thao tác (gửi DELETE xuống DB trước khi INSERT), hoặc dùng UPDATE thay vì delete+insert, hoặc cấu hình deferred constraint ở DB (PostgreSQL) nhưng Hibernate không tự bật.
- **Persist con trước cha mà không cascade**: ActionQueue sắp xếp insert theo thứ tự đăng ký, nếu persist con trước cha mà không có cascade PERSIST, FK fail. Luôn set cascade đúng hoặc persist cha trước.
- **Bulk delete + insert cùng unique key**: nên dùng UPDATE hoặc flush rõ ràng giữa chừng.
- **Deferred constraint (PostgreSQL)** cho phép insert/delete trong transaction rồi kiểm tra lúc commit, nhưng Hibernate không tự bật; phải cấu hình DB.
- **Khi debug**: bật {{hibernate.show_sql}} và {{format_sql}} để xem thứ tự thực tế; so sánh với code để hiểu ActionQueue. Log SQL thường không khớp với code Java — đó là hiện tượng bình thường.

### Liên hệ phỏng vấn
"Vì sao xóa rồi thêm cùng unique key vẫn lỗi?" Trả lời: Hibernate flush insert trước delete, nên INSERT chạy khi bản ghi cũ chưa bị xóa. Cách sửa: flush giữa chừng, hoặc dùng UPDATE. Nêu thêm thứ tự insert/update/delete và lý do (FK, constraint).`,
 exercises:[{title:'ActionQueue flush theo thứ tự',prompt:`Mô phỏng ActionQueue. {{Queue}} có:
- {{insert(id)}}: đăng ký insert.
- {{update(id)}}: đăng ký update.
- {{delete(id)}}: đăng ký delete.
- {{flush()}}: trả danh sách id theo thứ tự: tất cả insert (theo thứ tự đăng ký), rồi tất cả update, rồi tất cả delete. Sau flush, hàng đợi rỗng.
- Bảng có unique constraint trên id: nếu cùng một id vừa bị delete vừa được insert trong cùng flush, insert chạy trước delete → vi phạm. Cài {{violatesUnique()}} trả true nếu có id nào vừa delete vừa insert trong hàng đợi hiện tại.`,
 starter:`class Queue {
    void insert(long id) { throw new UnsupportedOperationException("TODO"); }
    void update(long id) { throw new UnsupportedOperationException("TODO"); }
    void delete(long id) { throw new UnsupportedOperationException("TODO"); }
    List<Long> flush() { throw new UnsupportedOperationException("TODO"); }
    boolean violatesUnique() { throw new UnsupportedOperationException("TODO"); }
}`,
 tests:`public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        Queue q = new Queue();
        q.insert(1); q.update(2); q.delete(3); q.insert(4); q.delete(5);
        List<Long> out = q.flush();
        check("inserts first", out.subList(0, 2).equals(List.of(1L, 4L)), "out = " + out);
        check("updates middle", out.get(2).equals(2L), "out = " + out);
        check("deletes last", out.subList(3, 5).equals(List.of(3L, 5L)), "out = " + out);
        check("queue empty after flush", q.flush().isEmpty(), "flush lần 2 không rỗng");
        Queue q2 = new Queue();
        q2.delete(7); q2.insert(7);
        check("unique violation detected", q2.violatesUnique(), "phải true khi cùng id delete+insert");
        Queue q3 = new Queue();
        q3.delete(8); q3.insert(9);
        check("no violation different ids", !q3.violatesUnique(), "phải false");
        Queue q4 = new Queue();
        q4.insert(10); q4.insert(10);
        check("duplicate insert is not unique violation by delete", !q4.violatesUnique(), "phải false");
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
 reference:`class Queue {
    List<Long> ins = new ArrayList<>(), upd = new ArrayList<>(), del = new ArrayList<>();
    void insert(long id) { ins.add(id); }
    void update(long id) { upd.add(id); }
    void delete(long id) { del.add(id); }
    List<Long> flush() {
        List<Long> out = new ArrayList<>();
        out.addAll(ins); out.addAll(upd); out.addAll(del);
        ins.clear(); upd.clear(); del.clear();
        return out;
    }
    boolean violatesUnique() {
        Set<Long> d = new HashSet<>(del);
        for (long id : ins) if (d.contains(id)) return true;
        return false;
    }
}`,
 hints:['Giữ ba danh sách riêng cho insert/update/delete.','flush() gộp theo thứ tự insert, update, delete rồi clear.','violatesUnique() kiểm tra giao giữa tập delete và tập insert.'],
 explain:`ActionQueue đảm bảo thứ tự insert → update → delete để tôn trọng FK và constraint. Lỗi hay gặp: nghĩ "xóa rồi thêm" là an toàn trong cùng transaction; thực tế INSERT chạy trước DELETE nên unique vẫn bị chặn. Cách sửa production: flush giữa chừng, hoặc dùng UPDATE.`},
],
check:[{q:'Hibernate flush theo thứ tự nào?',options:['Theo thứ tự bạn gọi persist/remove','insert → update → delete','delete → update → insert','Ngẫu nhiên'],answer:1,explain:`ActionQueue sắp xếp insert trước, update giữa, delete sau để insert cha trước con và delete con trước cha, tôn trọng FK và constraint.`},{q:'Trong một transaction bạn xóa user email a@x.com rồi thêm user mới cùng email. Điều gì xảy ra lúc flush?',options:['Hibernate tự sắp xếp delete trước insert','INSERT chạy trước DELETE → vi phạm unique','Không có SQL nào','Hibernate ném lỗi compile'],answer:1,explain:`Hibernate flush insert trước delete, nên INSERT chạy khi bản ghi cũ chưa bị xóa → unique constraint bị vi phạm. Cách sửa: gọi flush() giữa hai thao tác, hoặc dùng UPDATE.`},{q:'Vì sao ActionQueue không gửi SQL theo thứ tự bạn gọi persist/remove?',options:['Để giảm số câu SQL','Để insert cha trước con và delete con trước cha, tôn trọng FK và constraint','Vì database yêu cầu','Để tái dùng prepared statement'],answer:1,explain:`Nếu gửi theo thứ tự gọi, persist con trước cha sẽ vi phạm FK; remove cha trước con cũng vi phạm. ActionQueue sắp xếp để an toàn. Đây là lý do log SQL thường không khớp với code Java.`},{q:'Cách nào sửa lỗi "xóa rồi thêm cùng unique key" trong cùng transaction?',options:['Gọi flush() giữa hai thao tác để gửi DELETE xuống DB trước khi INSERT','Chờ commit rồi làm lại','Dùng UPDATE thay vì delete+insert, hoặc flush giữa chừng','Bỏ unique constraint'],answer:2,explain:`Gọi em.flush() giữa hai thao tác: flush đầu tiên gửi DELETE xuống DB, sau đó INSERT mới không bị ngăn. Hoặc dùng UPDATE thay vì delete+insert. Deferred constraint ở DB cũng có thể giúp nhưng Hibernate không tự bật; cần cấu hình DB.`}],
  tags:['ActionQueue','flush order','unique constraint']
},
{
  id:'lesson-jpa-010',track:'jpa',order:10,title:'Transaction và persistence context: flush, commit, detach',level:'mid',minutes:25,
  goals:['Giải thích transaction là gì và tại sao các thao tác ghi dữ liệu phải nằm trong một transaction','Hiểu persistence context (EntityManager/Session của Hibernate): identity map, snapshot, dirty checking và khi nào Hibernate sinh SQL','Phân biệt flush và commit; biết rollback làm gì với dữ liệu vừa sửa','Biết detach/clear là gì và tại sao sửa entity sau khi transaction kết thúc bị bỏ qua lặng'],
  body:`**Tóm tắt:** Transaction là một nhóm các thao tác với database được xử lý như một đơn vị duy nhất: hoặc tất cả thành công, hoặc tất cả bị hủy (ví dụ chuyển tiền: trừ tài khoản A và cộng tài khoản B phải cùng xảy ra, không được một bên thành công một bên thất bại). Persistence context (EntityManager của JPA, Hibernate gọi là Session) là "bàn làm việc" gắn với một transaction: entity được load vào đây sẽ được theo dõi, và Hibernate tự sinh SQL khi flush hoặc commit. Sửa entity sau khi context đã đóng (detached) thì Hibernate không ghi gì và cũng không báo lỗi — dữ liệu vãng lại như chưa chạm.

### Transaction là gì, và tại sao cần
Transaction (giao dịch database) là một nhóm các thao tác đọc/ghi database được gói thành một đơn vị duy nhất: **hoàn thành hoàn toàn hoặc hủy hoàn toàn**. Hãy hình dung giao dịch ngân hàng: chuyển 100.000 từ tài khoản A sang B gồm hai bước — trừ A, cộng B. Nếu máy chủ mất điện đúng giữa chừng, không được phép chỉ trừ A mà không cộng B. Transaction đảm bảo: cả hai bước đều ghi vào database, hoặc cả hai đều bị hủy, cái nào cũng không xảy ra.

Trong Spring, bạn đánh dấu một method bằng {{@Transactional}}: Spring mở transaction trước khi method chạy và commit khi method kết thúc bình thường; nếu method ném exception, Spring rollback (hủy) mọi thay đổi đã làm trong method đó.

Ví dụ:
~~~java
@Transactional
public void transfer(long from, long to, long amount) {
    Account a = em.find(Account.class, from); // load A
    Account b = em.find(Account.class, to);   // load B
    a.setBalance(a.getBalance() - amount);    // sửa trong RAM, chưa gửi SQL
    b.setBalance(b.getBalance() + amount);    // sửa trong RAM, chưa gửi SQL
} // commit: Hibernate flush và ghi cả hai UPDATE xuống database
~~~

Nếu setBalance bị lỗi ở bước B, transaction rollback: việc trừ A cũng không được ghi vào database. Số tiền không bao giờ "bị mất vào không gian".

### Persistence context: "bàn làm việc" của EntityManager
EntityManager (JPA) hoặc Session (Hibernate) là đối tượng chính để ứng dụng nói chuyện với database. Mỗi EntityManager giữ một **persistence context**: vùng nhớ chứa các entity mà nó đang **quản lý (managed)**. Hãy hình dung đó là một bản nháp in chậm: bạn sửa trên bản nháp, dữ liệu mới được in ra giấy (ghi vào database) khi flush hoặc commit.

Bên trong persistence context có **identity map**: một map có khoá là (loại entity, id), giá trị là object Java. Khi gọi {{em.find(Account.class, 7L)}}:
1. Hibernate tra map trước. Nếu đã có object id 7, trả về đúng object đó, không chạy SQL.
2. Nếu chưa có, chạy SELECT, tạo object, đưa vào map rồi trả về.

Vì vậy trong cùng một transaction, {{find}} hai lần cùng id trả về **cùng một instance** ({{a1 == a2}} là true). Cache này chỉ sống trong một persistence context; transaction khác có map riêng.

Khi nạp entity, Hibernate lưu thêm một **snapshot**: ảnh chụp giá trị các field lúc đọc (bản sao giá trị, không phải tham chiếu tới object). Setter chỉ đổi object trong RAM, chưa chạy SQL. Đến lúc flush, Hibernate duyệt các entity managed, so sánh từng field với snapshot; field nào khác thì sinh UPDATE. Đó là **dirty checking**: với entity đang managed, bạn **không cần** gọi {{save}}.

~~~java
@Transactional
public void rename(long id) {
    Account a = em.find(Account.class, id); // SELECT; a managed, snapshot = {name: "Lan"}
    a.setName("Mai");                       // chỉ đổi object trong RAM, chưa có SQL
} // commit → flush: so với snapshot, thấy name khác → sinh UPDATE
~~~

### Flush khác commit, và cả hai khác rollback
**Flush** = gửi các câu SQL đang chờ xuống database, **vẫn trong khoảng thời gian transaction còn mở**. **Commit** = kết thúc transaction: thay đổi trở nên bền vững và transaction khác mới nhìn thấy được.

| | Flush | Commit |
|---|---|---|
| Ý nghĩa | Gửi SQL chờ xuống database | Kết thúc transaction |
| Dữ liệu bền vững? | Chưa (vẫn có thể rollback) | Có |
| Transaction khác nhìn thấy? | Chưa | Có |
| Sau đó transaction vẫn mở? | Có | Không |

Flush xảy ra:
- tự động trước commit;
- trước một câu query JPQL có thể bị ảnh hưởng bởi thay đổi đang chờ (FlushMode mặc định là AUTO), để query thấy dữ liệu mới nhất;
- khi bạn gọi {{em.flush()}} thủ công.

Sau flush, transaction vẫn có thể rollback và mọi SQL đã flush bị hủy. Vì vậy flush **không phải** tín hiệu "dữ liệu đã lưu".

~~~text
begin transaction
   SELECT * FROM account WHERE id = 1   -- load vào persistence context, lưu snapshot
   setName("Mai")                       -- chỉ sửa RAM
   flush()                              -- gửi UPDATE xuống database (chưa bền vững)
commit                                   -- dữ liệu bền vững, context thường bị xóa
~~~

Nếu thay commit bằng **rollback**, mọi thay đổi trong transaction bị hủy, database quay về như chưa có transaction này, và persistence context bị xóa sạch.

### Bốn trạng thái của entity
| Trạng thái | Nghĩa | Sửa field thì sao? |
|---|---|---|
| New/transient | Vừa {{new}}, chưa persist | Không ai theo dõi; cần {{persist}} hoặc cascade |
| Managed | Đang nằm trong persistence context | Phát hiện lúc flush, tự sinh UPDATE |
| Detached | Từng managed nhưng context đã đóng, clear hoặc detach | Không được theo dõi, không tự ghi |
| Removed | Đã gọi {{remove}} | Sinh DELETE lúc flush |

### Detach và clear: setter bị bỏ qua lặng
{{em.detach(entity)}} gỡ một entity ra khỏi persistence context; {{em.clear()}} gỡ hết. Entity đã detach không còn được Hibernate theo dõi: bạn gọi setter, object trong RAM đổi, nhưng không sinh SQL nào, và Hibernate cũng không báo lỗi.

Lỗi hay gặp: transaction kết thúc (commit hoặc rollback) thì persistence context thường bị xóa, mọi entity bạn đang giữ trong biến trở thành **detached**. Nếu bạn hoặc tầng gọi tiếp (ví dụ controller) sửa field trên entity đó rồi hy vọng lưu lại, dữ liệu vãng lại lặng lên. Spring Data {{save()}} trên entity detached thực ra gọi {{merge()}}: Hibernate tìm (hoặc nạp) instance managed cùng id, chép state từ object của bạn sang instance đó, rồi trả về **instance managed mới**. Object bạn truyền vào vẫn detached — nên phải dùng giá trị trả về: {{account = repo.save(account)}}.

### Ví dụ đời thực: import 500.000 sản phẩm trong một transaction
Một job import giá cho 500.000 sản phẩm trong **một** transaction: load hết 500.000 entity rồi sửa từng cái. Persistence context giữ 500.000 entity **cùng cả 500.000 snapshot** → heap phình lên 4GB, và mỗi lần flush Hibernate phải so sánh từng entity với snapshot → mất 9 phút, full GC liên tục.

Điều tra phát hiện gốc rễ: persistence context lớn quá và flush quét toàn bộ mỗi lần. Cách sửa: xử lý theo chunk (ví dụ 1.000 entity), mỗi chunk persist xong gọi {{flush()}} rồi {{clear()}}. **Phải flush trước clear**, nếu không thay đổi chưa gửi xuống database sẽ bị mất. Kết quả: thời gian còn 60 giây, heap tối đa khoảng 400MB.

### Trả lời mẫu khi phỏng vấn
"Transaction là nhóm các thao tác database thành một đơn vị all-or-nothing: hoặc tất cả thành công, hoặc tất cả bị hủy; trong Spring tôi đánh dấu method bằng @Transactional. Persistence context là EntityManager theo dõi các entity đã load: có identity map (cùng id trong một transaction trả về cùng object) và snapshot, nên sửa setter trên managed entity đủ, Hibernate tự sinh UPDATE khi flush. Flush gửi SQL xuống database nhưng transaction vẫn mở, có thể rollback; commit thì dữ liệu bền vững và context thường bị xóa, biến entity thành detached — sửa entity detached sẽ bị Hibernate bỏ qua lặng. Vì vậy import lớn tôi chia chunk, flush rồi clear mỗi chunk (flush trước clear), và dùng read-only transaction cho endpoint chỉ đọc."

### Liên hệ phỏng vấn
1. **"Transaction kết thúc rồi entity bạn giữ trong biến có còn được Hibernate theo dõi không?"** — Không. Sau commit (hoặc rollback) persistence context thường bị xóa, entity trở thành detached, setter không còn sinh SQL. Muốn ghi lại phải load lại entity hoặc dùng giá trị trả về của {{save()}}/{{merge()}} (instance managed mới).
2. **"Flush khác commit ở chỗ nào?"** — Flush gửi các câu SQL đang chờ xuống database nhưng transaction vẫn còn mở, nên vẫn có thể rollback hết. Commit kết thúc transaction, dữ liệu trở nên bền vững và transaction khác mới nhìn thấy.
3. **"Vì sao import lớn phải flush rồi clear theo chunk?"** — Mỗi entity managed tốn RAM (object và snapshot), mỗi flush duyệt tất cả entity managed. Chunk giữ persistence context nhỏ; flush trước clear để thay đổi đã được gửi xuống database trước khi giải phóng context.`,
  exercises:[{title:'Unit of Work: load, sửa, flush, commit, detach, rollback',prompt:`Mô phỏng persistence context (unit of work) bằng class {{UnitOfWork}} quản lý entity {{Account}} (có {{id}} và {{name}}):
- {{load(id, name)}}: nếu id đã có trong identity map thì trả về **cùng object** cũ (bỏ qua {{name}} truyền vào); nếu chưa thì tạo {{Account}}, đưa vào identity map và lưu snapshot (bản sao giá trị {{name}}).
- {{setName(id, name)}}: nếu entity đang được quản lý thì đổi {{name}} trong RAM; nếu không (đã detach) thì không làm gì cả.
- {{flush()}}: với mỗi entity đang được quản lý (theo thứ tự load), so {{name}} hiện tại với snapshot; khác thì thêm câu {{"UPDATE account SET name='<name>' WHERE id=<id>"}} vào danh sách trả về, và cập nhật snapshot. Entity không đổi thì không có câu SQL.
- {{commit()}}: xóa toàn bộ persistence context (mọi entity trở thành detached).
- {{detach(id)}}: gỡ một entity ra khỏi context.
- {{rollback()}}: khôi phục giá trị của mọi entity đang quản lý về snapshot (hủy mọi thay đổi chưa flush).`,
  starter:`class Account {long id;String name;Account(long i,String n){id=i;name=n;}}
class UnitOfWork {
    Account load(long id,String name){throw new UnsupportedOperationException("TODO");}
    void setName(long id,String name){throw new UnsupportedOperationException("TODO");}
    List<String> flush(){throw new UnsupportedOperationException("TODO");}
    void commit(){throw new UnsupportedOperationException("TODO");}
    void detach(long id){throw new UnsupportedOperationException("TODO");}
    void rollback(){throw new UnsupportedOperationException("TODO");}}`,
  tests:`public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        UnitOfWork u = new UnitOfWork();
        Account a = u.load(1, "A");
        check("cung id tra ve cung object", a == u.load(1, "Z"), "khac instance");
        check("giu trang thai cu khi load lai", "A".equals(a.name), "name = " + a.name);
        List<String> s = u.flush();
        check("flush trong khi khong sua", s.isEmpty(), "sql = " + s);
        u.setName(1, "B");
        s = u.flush();
        check("phat hien sua ten", s.equals(List.of("UPDATE account SET name='B' WHERE id=1")), "sql = " + s);
        s = u.flush();
        check("sau flush thi sach", s.isEmpty(), "sql = " + s);
        u.detach(1);
        u.setName(1, "C");
        s = u.flush();
        check("da detach thi khong the theo doi", s.isEmpty(), "sql = " + s);
        u.load(2, "P");
        u.setName(2, "Q");
        s = u.flush();
        check("ghi entity moi", s.equals(List.of("UPDATE account SET name='Q' WHERE id=2")), "sql = " + s);
        u.rollback();
        List<String> s2 = u.flush();
        check("rollback huy het", s2.isEmpty(), "sql = " + s2);
        u.setName(2, "R");
        u.rollback();
        Account b = u.load(2, "X");
        check("rollback da khoi phuc gia tri cu", "Q".equals(b.name) && b == u.load(2, "Y"), "name = " + b.name);
        u.commit();
        u.setName(2, "R");
        s = u.flush();
        check("sau commit entities la detached", s.isEmpty(), "sql = " + s);
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
  reference:`class Account {long id;String name;Account(long i,String n){id=i;name=n;}}
class UnitOfWork {
    Map<Long,Account> managed=new LinkedHashMap<>();   // identity map, giu thu tu load
    Map<Long,String> snapshot=new HashMap<>();         // snapshot: ban sao gia tri, khong phai tham chieu
    Account load(long id,String name){
        Account a=managed.get(id);
        if(a!=null)return a;
        a=new Account(id,name);managed.put(id,a);snapshot.put(id,name);return a;
    }
    void setName(long id,String name){
        Account a=managed.get(id);
        if(a!=null)a.name=name;                        // da detach thi lam giang
    }
    List<String> flush(){
        List<String> sql=new ArrayList<>();
        for(Account a:managed.values()){
            String old=snapshot.get(a.id);
            if(!Objects.equals(old,a.name)){
                sql.add("UPDATE account SET name='"+a.name+"' WHERE id="+a.id);
                snapshot.put(a.id,a.name);             // cap nhat snapshot de khong lap lai
            }
        }
        return sql;
    }
    void commit(){managed.clear();snapshot.clear();}   // ca het tro thanh detached
    void detach(long id){managed.remove(id);snapshot.remove(id);}
    void rollback(){
        for(Account a:managed.values())a.name=snapshot.get(a.id); // khoi phuc tu snapshot
    }
}`,
  hints:['Dung LinkedHashMap<Long, Account> lam identity map, giu thu tu load.','Snapshot phai la ban sao gia tri (String), khong phai tham chieu den Account.','flush: duyet managed, so name voi snapshot, khac thi them SQL va ghi de snapshot.','commit xoa ca map va snapshot; rollback gan lai name tu snapshot; detach chi xoa mot entity.'],
  explain:`Flush so sanh gia tri hien tai voi snapshot; chi field khac moi sinh SQL, sau flush Hibernate ghi de snapshot de lan sau khong lap lai cau SQL cu. Detach xoa entity khoi persistence context nen setter sau do khong duoc theo doi — bẫy "sua xong khong co gi xay ra". Commit xoa toan bo context, moi entity dang giu tro thanh detached; rollback khoi phuc gia tri tu snapshot, va vi flush chua ben cung du lieu cho nen khong co gi trong database bi thay doi.`,
  }],check:[{q:'Flush khac commit o dau?',options:['Flush dua SQL xu du DB van trong transaction (van rollback duoc); commit ket thuc transaction, du lieu ben cung','Commit chi xoa persistence context, flush moi dua SQL xu DB','Hai cung la cung mot luc: dua SQL va ket thuc transaction','Flush chi xay ra khi goi em.flush(), commit tu dong xay ra luon'],answer:0,explain:`Flush gui cac cau SQL dang cho xu xu database nhung transaction van con nen, nen van co the rollback. Commit ket thuc transaction, du lieu tro nen ben cung va transaction khac moi thay duoc. Co 3 lan flush tuong tu: truoc commit, truoc query JPQL (FlushMode AUTO), va khi goi em.flush() thu cong.`},{q:'Ban goi em.detach(entity) sau do goi setter sua field. Luc commit, Hibernate co sinh UPDATE khong?',options:['Co, Hibernate luon ghi entity da duoc load','Khong; entity da detached boi detach nen setter khong duoc theo doi, khong co SQL','Co nhung chi neu co cascade','Chua biet, phu thuoc database'],answer:1,explain:`Detach xoa entity khoi persistence context, Hibernate bo qua no: setter doi object trong RAM nhung khong sinh SQL, cung khong bao loi. Day la bat "sua xong mat ma khong biet sao".`},{q:'Transaction bi rollback sau khi da goi em.flush(). Du lieu vua flush co nam trong database khong?',options:['Co, flush da dua SQL xu DB nen khong the hoan tac','Khong; rollback huy tat ca thay doi trong transaction, database quay lai nhu chua co transaction','Co phan, chi luu cac cau da flush truoc commit','Chua biet'],answer:1,explain:`Flush chua la ket thuc transaction; rollback huy het, cac cau SQL da gui van trong khoang transaction va bo qua. Chi commit moi lam du lieu ben cung.`}],related:['jpa-002'],tags:['transaction','persistence context','dirty checking','flush','detach']
},
{
  id:'lesson-jpa-011',track:'jpa',order:11,title:'Optimistic locking voi @Version: chan lost update va retry',level:'senior',minutes:25,
  goals:['Giải thích lost update (mat cap nhat) va tai sao isolation mac dinh cua database khong chong duoc','Hieu @Version sinh cau UPDATE co dieu kien version, va chac lan gi xay ra khi version da doi','Biet retry sau OptimisticLockException phai lam gi: transaction moi, doc state moi, ap dung lai y dinh, gioi han so lan','So sanh optimistic locking voi pessimistic lock (SELECT FOR UPDATE) va biet chon cai nao'],
  body:`**Tóm tắt:** Lost update (mất cập nhật) xảy ra khi hai transaction cùng đọc một giá trị, cùng tính toán trong ứng dụng rồi cùng ghi, và lần ghi sau silently ghi đè mất lần ghi trước — database ở mức isolation mặc định (READ COMMITTED) không báo lỗi vì hai câu UPDATE đều hợp lệ. @Version giải quyết bằng cách thêm cột version vào entity; mỗi UPDATE kèm điều kiện {{WHERE version = ?}}. Nếu transaction khác đã sửa hàng này, số hàng bị ảnh hưởng là 0 và Hibernate ném exception. Sau exception phải mở transaction mới, đọc lại trạng thái mới, và áp dụng lại ý định (không ghi lại kết quả cũ), với số lần thử bị giới hạn.

### Lost update: khi hai lan ghi de lai nhau
Lost update (mất cập nhật) là tình huống hai người cùng sửa một bản ghi mà thay đổi của người đầu tiên biến mất. Ví dụ:
- Nhân viên A mở sản phẩm, tồn kho hiện 10. A bán 3 nên tính 10 − 3 = 7.
- Nhân viên B cũng mở cùng sản phẩm, tồn kho vẫn 10 (B đọc trước khi A lưu). B nhập thêm 5 nên tính 10 + 5 = 15.
- A lưu trước (ghi 7), B lưu sau (ghi 15). Kết quả là 15, sai: đúng là 12. Thay đổi của A bị **ghi đè âm thầm**. Đó là lost update.

~~~text
A: SELECT stock=10    B: SELECT stock=10
A: tinh 7             B: tinh 15
A: UPDATE stock=7     B: UPDATE stock=15   <-- mat 3 san pham cu A
~~~

Database ở mức isolation mặc định (READ COMMITTED) không ngăn được: hai câu UPDATE đều hợp lệ, database không biết chúng sinh ra từ hai bản đọc khác nhau. Vì vậy cần cơ chế khác, ví dụ @Version.

### @Version va cau UPDATE co dieu kien version
Them mot cot {{version}} vao entity (Java 17, Spring Boot 3, Hibernate 6):

~~~java
@Entity
class Product {
    @Id Long id;
    int stock;
    @Version int version;   // Hibernate tu quan ly, ung dung khong tu tang
}
~~~

Khi flush mot thay doi, Hibernate sinh:

~~~sql
UPDATE product SET stock = ?, version = 5 WHERE id = ? AND version = 4
~~~

Cau UPDATE chi ket hop (match) hang neu version trong database **van con la 4**, tuc chua ai sua tai khoan cua ban doc. Database thuc hien kiem tra va ghi trong **cung mot cau lenh nguyen tu**, nen khong co kho het giua "kiem tra" va "ghi". Neu so hang bi anh huong la 0 (da co nguoi tang version, hoac hang bi xoa), Hibernate nem {{StaleObjectStateException}}, JPA boi thanh {{OptimisticLockException}}, va Spring dich thanh {{ObjectOptimisticLockingFailureException}}.

~~~text
A doc v4  -> UPDATE ... WHERE version=4 -> 1 hang -> v5, thanh cong
B doc v4  -> UPDATE ... WHERE version=4 -> 0 hang -> exception
B mo transaction moi -> doc v5 -> ap dung lai "nhap them 5" -> UPDATE ... WHERE version=5 -> thanh cong
~~~

Goi la "optimistic" (lach quan) vi khong giu khoa gi trong database trong khi nguoi dung suy nghinh hay may tinh toan; chi phat hien xung dot luc ghi. @Version cung duoc kiem tra khi {{merge}} mot entity detached: neu version trong object cu hon database thi cung bi tu choi, rat co ich cho form web mo lau.

### Cac buoc tu doc den commit
Khi mot transaction doc entity co {{@Version}}, Hibernate lam cac buoc sau:

1. **SELECT**: Hibernate doc cac cot cua entity, trong do cot {{version}}. Luu gia tri nay vao **snapshot** (anh chup gia tri, khong phai tham chieu).
2. **Sua trong RAM**: ban goi setter tren entity managed. Chi doi object Java, chua phat sinh SQL. Snapshot van giu gia tri cu.
3. **Flush**: truoc commit, Hibernate duyet entity managed, so field hien tai voi snapshot. Entity khac thi sinh UPDATE.
4. **UPDATE co dieu kien version**: cau UPDATE sinh ra la {{UPDATE product SET stock = ?, version = ? WHERE id = ? AND version = ?}}. Cau nay la compare-and-set nguyen tu: database kiem tra version trong DB con la khi doc khong, neu khong thi anh huong 0 hang.
5. **Ket qua**: anh huong 1 hang -> commit thanh cong, version tang. Anh huong 0 hang -> Hibernate nem {{StaleObjectStateException}}, JPA boi thanh {{OptimisticLockException}}, Spring dich thanh {{ObjectOptimisticLockingFailureException}}.

Tai sao phai lam nhu the? Vi optimistic locking **khong giu kho** trong khi nguoi dung suy nghinh (khac pessimistic lock kho hang trong DB trong toan bo transaction). Uu diem: khong gay block, khong deadlock, phu hop voi doc nhieu ghi it. Nhuoc diem: phai retry hoac tra 409 khi xung dot.

### Retry dung cach
Khong the gui lai UPDATE voi version cu — no se fail mai. Retry dung nghia la:
1. Mo **transaction moi** (transaction cu da bi danh dau rollback-only, khong dung tiep duoc).
2. Doc lai state moi (version moi).
3. Ap dung lai **y dinh** (vi "cong them 5"), khong ghi lai **ket qua** da tinh (15).
4. Gioi han so lan (vi du 3), co backoff nho khi tai cao.

Vay retry phai dat **ben ngoai** method {{@Transactional}}: mot method khac goi vao service transactional qua proxy, hoac {{@Retryable}} cua Spring Retry dat lop ngoai. Bat exception ben trong cung transaction roi thu lai la sai.

Khong retry mu vi thao tac co side effect ngoai database (gui email, goi cong thanh toan): dung idempotency key hoac outbox. Va khong phai xung dot nao cung nen retry: neu nguoi dung quyet dan du lieu da thay doi (gia moi, han muc moi), hien tra HTTP 409 de ho xem lai.

| Chien luoc | Chon khi | Cai gia |
|---|---|---|
| Optimistic (@Version) | xung dot hiem, doc nhieu ghi it, thao tac dai | phai retry hoac tra 409 |
| Pessimistic ({{PESSIMISTIC_WRITE}}, SELECT ... FOR UPDATE) | tranh chap cao tren it hang nong, xu ly ngan | giu kho, cho, timeout, deadlock |

### Bat tai production
- **Bulk JPQL** ({{UPDATE Product p SET p.stock = 0}}) khong tu tang version, nen cac transaction khac khong phat hien xung dot. Phai tu tang ({{SET p.version = p.version + 1}}; HQL co cuc phap {{UPDATE VERSIONED}}) va clear persistence context.
- **Retry vo han** lam tai tang trong luc database dang tranh chap. Do ti le conflict va gioi han so lan.
- **@Version chi bao viet tung hang**. Rang truoc tren nhieu hang (vi du tong ca truc >= 2 nguoi) can unique/check constraint hoac khoa khac.
- **Hang "nong"** (mot bo dem moi cung request cung sua) se conflict lien tuc; optimistic khong hop, can nhac UPDATE nguyen tu {{SET stock = stock - 1 WHERE stock > 0}} hoac pessimistic lock.

### Vi du doi thuc: he thong dat ve phong kham
Benh vien co 30.000 benh nhan/ngay, 80% luot khoa tac chi doc lich kham, 20% dat/luu lich. Mot gio cao diem, 3 nhan vien vien phi cung mo form chinh sua sua khoa cua bac thuoc 42: A sua gio kham, B sua phong kham, C sua gia, ba cung doc version = 11. A luu dau tien (version 12 thanh cong). B luu sau: version DB da 12 khac 11 -> 0 hang -> ObjectOptimisticLockingFailureException -> API tra 409 ke version moi, giao dien bao "Khoa da du nguoi khac cap nhat, tai lai?". C nhan 409, tai lai form, ap dung lai sua gia cua minh, luu thanh cong. Ket qua: 0 ca mat cap nhat, ty le 409 duoi 1% va duoc bao dong de phat hien UI cache qua lau.

### Tra loi mau khi pham van
"Em xac dinh lost update: hai transaction cung doc mot gia tri, cung tinh trong ung dung, cung ghi, lan ghi sau de mat lan truoc; DB o READ COMMITTED khong bao loi. Em giai quyet theo thu tu uu tien: neu phep tinh bieu dien bang SQL (tru ton kho) thi day vao cau UPDATE nguyen tu co dieu kien; neu sua nhieu truong qua form, em dung @Version va tra 409 de nguoi dung tai lai. Sau OptimisticLockException, em mo transaction moi, doc lai entity (version moi), ap dung lai y dinh khong ghi lai ket qua cu, gioi han 3 lan co backoff. Khong retry trong cung transaction vi da rollback-only. Neu xung dot rat cao (bo dem hang chuc nghin request/giay), em chuyen sang SELECT FOR UPDATE hoac UPDATE nguyen tu. Luon co buoc doi soat de sua du lieu da sai."

### Lien he pham van
1. **"Cau UPDATE co dieu kien version lam gi, va tai sao no chong duoc lost update?"** — Hibernate them cot version moi thanh ghi. Luc flush, UPDATE cot cot cua entity them {{WHERE version = ?}} voi version ban doc. Neu nguoi khac da sua, version DB da doi, UPDATE anh huong 0 hang, Hibernate nem OptimisticLockException. No la compare-and-set nguyen tu o cap database.
2. **"Retry sau OptimisticLockException phai lam gi?"** — Mo transaction **moi**, doc lai entity (version moi), ap dung lai **y dinh** (vi cong them 5), khong ghi lai ket qua cu. Gioi han 3 lan co backoff. Khong retry trong cung transaction (da rollback-only).
3. **"Khi nao chon pessimistic lock thay vi @Version?"** — Tranh chap cao tren it hang nong (bo dem, dat ve phong kham) va xu ly ngan. @Version phu hop doc nhieu ghi it, form web mo lau. Pessimistic kho hang DB, co the deadlock, timeout.`,
  exercises:[{title:'Version check va retry (tai toan bo khoan)',prompt:`Mot tai khoan co {{balance}} va {{version}} (ca hai bat dau bang 0):
- {{update(expectedVersion, delta)}}: neu {{version}} hien tai khac {{expectedVersion}} thi tra {{false}} va **khong** doi gi; neu khop thi cong {{delta}} vao {{balance}}, tang {{version}} them 1 va tra {{true}} (giong UPDATE ... WHERE version = ?).
- {{credit(delta)}}: thu toi da **3 lan**; moi lan **doc version hien tai** roi goi {{update}}. Thanh cong thi dung. Sau 3 lan that bai niem {{IllegalStateException}}.`,
  starter:`class Wallet {long id;long balance;int version;Wallet(long i){id=i;}boolean update(int v,long d){throw new UnsupportedOperationException("TODO");}void credit(long d){throw new UnsupportedOperationException("TODO");}}`,
  tests:`public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        Wallet w = new Wallet(1);
        check("update dau tien thanh cong", w.update(0, 100) && w.balance == 100 && w.version == 1, "balance=" + w.balance + ", version=" + w.version);
        check("version cu bi tu choi va khong doi gi", !w.update(0, 50) && w.balance == 100 && w.version == 1, "balance=" + w.balance + ", version=" + w.version);
        w.credit(30);
        check("credit doc version moi", w.balance == 130 && w.version == 2, "balance=" + w.balance + ", version=" + w.version);
        w.credit(20);
        check("credit lan hai", w.balance == 150 && w.version == 3, "balance=" + w.balance + ", version=" + w.version);
        // an writer khac chen vao giua: lan thu dau tien coi nhu version da doi
        Wallet flaky = new Wallet(2) {
            int calls;
            boolean update(int v, long d) { if (calls++ == 0) { version++; return false; } return super.update(v, d); }
        };
        flaky.credit(25);
        check("retry doc lai version sau xung dot", flaky.balance == 25 && flaky.version == 2, "balance=" + flaky.balance + ", version=" + flaky.version);
        int[] attempts = {0};
        Wallet busy = new Wallet(3) { boolean update(int v, long d) { attempts[0]++; return false; } };
        boolean thrown = false;
        try { busy.credit(7); } catch (IllegalStateException e) { thrown = true; }
        check("thu 3 lan roi niem exception", thrown && attempts[0] == 3, "thrown=" + thrown + ", attempts=" + attempts[0]);
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
  reference:`class Wallet {long id;long balance;int version;Wallet(long i){id=i;}
    boolean update(int v,long d){
        if(version!=v)return false;   // giong UPDATE ... WHERE version = ? anh huong 0 hang
        balance+=d;version++;return true;
    }
    void credit(long d){
        for(int i=0;i<3;i++){
            int seen=version;            // doc lai state moi moi lan thu
            if(update(seen,d))return;    // ap dung lai y dinh (cong d), khong ghi lai ket qua cu
        }
        throw new IllegalStateException("conflict after 3 attempts");
    }
}`,
  hints:['update: so version truoc; khong khop thi return false ngay, khong doi balance/version.','credit: doc version **trong** vong lap, khong phai mot lan truoc vong lap.','Het 3 lan ma chua thanh cong thi throw new IllegalStateException(...).'],
  explain:`{{update}} mo phong compare-and-set ma database lam trong mot cau UPDATE co dieu kien version. Loi hay gap nhat la doc version **mot lan truoc vong lap**: sau khi xung dot, lan thu sau van dung version cu, nen lan nao cung that bai. Test {{flaky}} bat chinh loi nay. O ung dung thuc, moi lan thu la mot transaction moi (doc entity moi tu DB), vong retry o lop ngoai method @Transactional. Gioi han 3 lan giup khong khuong dia tai khi tranh chap cao.`,
  }],check:[{q:'Retry sau khi gap OptimisticLockException (Spring boi thanh ObjectOptimisticLockingFailureException) nen lam gi?',options:['Gui lai UPDATE voi version cu','Mo transaction moi, doc entity moi (version moi), ap dung lai y dinh, gioi han so lan','Xoa cot version de het loi','Bat exception roi thu lai trong cung transaction, retry den khi thanh cong'],answer:1,explain:`Version cu chac chan tiep tuc that bai. Transaction hien da bi danh dau rollback-only nen khong the tiep tuc trong no, va retry vo han khuong dia tai. Xoa version thi quay lai lost update. Cach dung: transaction moi, doc lai, ap dung lai y dinh, co gioi han.`},{q:'@Query("UPDATE Product p SET p.stock = 0") @Modifying co tu tang cot @Version khong?',options:['Co, Hibernate luon tang version','Chi khi co @Transactional','Khong; bulk DML bo qua entity, phai tu SET version = version + 1 (hoac UPDATE VERSIONED trong HQL)','Chi tren PostgreSQL'],answer:2,explain:`Bulk DML chay thang xu database, khong qua entity managed nen khong co tang version tu dong. Hanh vi nay khong phu thuoc loai database, va retry khong lien quan. Neu khong tu tang version, cac transaction dang giu ban cu se ghi de khong phat hien duoc.`},{q:'Khi nao chon pessimistic lock (SELECT ... FOR UPDATE) hon @Version?',options:['Xung dot cuc hiem','Tranh chap cao tren it hang nong, xu ly ngan','Muon tranh hoan toan deadlock','Nguoi dung mo form sua 10 phut'],answer:1,explain:`Tranh chap cao tren hang nong lam optimistic lien tuc that va retry; kho ngan hieu qua hon. Form mo 10 phut ma kho DB thi chan nguoi khac het thoi gian, nen optimistic hon hon. Xung dot hiem cung la dat cua optimistic. Pessimistic lock van **co the** gay deadlock khong phai tranh duoc.`}],related:['jpa-004'],tags:['optimistic locking','@Version','lost update','retry']
},
{
  id:'lesson-jpa-012',track:'jpa',order:12,title:'N+1 query: phát hiện, đo lường và khắc phục bằng fetch plan',level:'senior',minutes:30,
  goals:['Nhận diện N+1 trong log SQL và hiểu vì sao nó tốn kém','So sánh các chiến lược: fetch join, EntityGraph, batch fetching, DTO projection, hai query IN','Biết bẫy phân trang khi fetch join collection và cách xử lý','Viết code giảm N+1 xuống 2 query bằng mô phỏng repository đếm lượt gọi'],
  body:`### Hiểu nhanh
Bạn lấy 80 đơn hàng ({{Order}}) bằng một query (một câu lệnh SQL do Hibernate sinh ra), rồi trong vòng lặp gọi {{order.getLines()}}. Mỗi lần gọi, Hibernate phát thêm một SELECT để lấy lines (các dòng hàng) của đơn đó. Tổng cộng 1 + 80 = 81 query. Đó là **N+1**: 1 query cho danh sách cha (parent), N query cho con (child). Mỗi query chỉ mất khoảng 1 ms bên trong database, nhưng mỗi lần như vậy còn tốn round-trip mạng (thời gian đi và về giữa ứng dụng và database) và thời gian lấy connection từ pool (connection pool là tập kết nối được mở sẵn và tái sử dụng). Vì thế 81 query có thể biến một API 10 ms thành 150 ms; với 1.000 parent là vài giây.

~~~java
List<Order> orders = orderRepo.findAll();   // query 1: SELECT ... FROM orders
for (Order o : orders) {
    total += o.getLines().size();           // moi vong: SELECT ... FROM order_line WHERE order_id = ?
}
~~~

Test chỉ có 1 order thì chỉ thấy 2 query, nên N+1 thường lọt qua review. Muốn bắt được, test phải có nhiều parent và kiểm số query **không tăng theo** số parent.

### Phát hiện N+1 trong production
1. **Log SQL**: bật {{org.hibernate.SQL}} ở mức DEBUG, đếm số dòng SELECT trong một request.
2. **Statistics**: {{hibernate.generate_statistics=true}} + JMX hoặc Actuator endpoint {{/actuator/hibernate.statistics}} cho {{queryExecutionCount}}, {{entityLoadCount}}. (Actuator là module của Spring Boot mở các endpoint để xem số liệu vận hành.)
3. **APM** (Application Performance Monitoring — công cụ theo dõi hiệu năng như Datadog, New Relic, Elastic APM): xem span database, tức đoạn gọi xuống database trong một trace của request, và đếm số query mỗi request.
4. **Integration test assert**: dùng proxy DataSource đếm query (giống bài tập bên dưới) và assert {{queryCount <= expected}} (khẳng định số query không vượt ngưỡng mong đợi).
5. **Slow query log của DB**: N+1 thường xuất hiện là hàng loạt query giống nhau, cùng tham số khác nhau.

Khi thấy số query tỷ lệ thuận với số lượng entity cha, đó là N+1.

### LAZY hay EAGER đều không tự chữa N+1
- {{LAZY}} (tải lười) chỉ **trì hoãn** việc tải đến lúc truy cập. Truy cập trong vòng lặp thì mỗi lần là một query.
- {{EAGER}} (tải ngay) nghĩa là "phải có sẵn khi entity được tải", **không** có nghĩa "dùng JOIN". Với {{em.find}}, Hibernate có thể JOIN; nhưng với JPQL (ngôn ngữ query của JPA) {{SELECT o FROM Order o}}, câu SQL chỉ đọc bảng orders, rồi Hibernate phải chạy **thêm** query cho association EAGER của từng order: vẫn là N+1, và còn xảy ra ở mọi nơi load Order kể cả không cần dữ liệu đó.
- Theo chuẩn JPA, {{@ManyToOne}} và {{@OneToOne}} mặc định là EAGER. Nên ghi {{fetch = FetchType.LAZY}} từ mình rồi chọn fetch plan (kế hoạch tải dữ liệu) theo từng use case.

### Cách sửa: so sánh chi tiết
| Cách | Số query | Ưu điểm | Cạm bẫy |
|---|---|---|---|
| Fetch join / EntityGraph | 1 | Đơn giản, Hibernate tự loại parent trùng (Hibernate 6) | Nhân dòng; không phân trang an toàn khi fetch collection |
| Batch fetching ({{@BatchSize}} / {{hibernate.default_batch_fetch_size}}) | 1 + ceil(N/batch) | Ít sửa code, không cần đổi query | N rất lớn vẫn nhiều query; IN dài có thể chạm giới hạn tham số DB |
| DTO projection | 1 | Nhẹ nhất, đúng cột màn hình cần | Mỗi màn hình một query riêng |
| Hai query + IN | 2 | Kiểm soát hoàn toàn, không nhân dòng | IN quá dài (Oracle 1.000, SQL Server ~2.100) phải chia lô |

#### 1. Fetch join
~~~java
@Query("SELECT o FROM Order o JOIN FETCH o.lines WHERE o.status = :s")
List<Order> findWithLines(@Param("s") String status);
~~~
Từ Hibernate 6, kết quả tự loại parent trùng (không cần DISTINCT như Hibernate 5). Với collection, JOIN nhân dòng: order có 3 lines chiếm 3 dòng trong result set. Hibernate gom lại trong RAM.

#### 2. EntityGraph
~~~java
@EntityGraph(attributePaths = "lines")
List<Order> findWithLines();
~~~
Tách fetch plan ra khỏi query, tái dùng được cho nhiều method repository.

#### 3. Batch fetching
~~~java
@OneToMany(fetch = FetchType.LAZY)
@BatchSize(size = 50)
List<Line> lines;
~~~
Hoặc cấu hình toàn cục {{spring.jpa.properties.hibernate.default_batch_fetch_size=50}}. Khi bạn chạm vào lines của order đầu tiên, Hibernate tải lines cho tối đa 50 order đang chờ cùng lúc bằng {{WHERE order_id IN (...)}}. 80 order: 1 + 2 query thay vì 81.

#### 4. DTO projection
~~~java
@Query("SELECT new com.shop.OrderRow(o.id, o.total) FROM Order o")
List<OrderRow> findAllRow();
~~~
Không tạo entity, không có lazy, không N+1. Dùng cho màn hình chỉ đọc, danh sách lớn. (DTO = Data Transfer Object, object chỉ chứa dữ liệu cần trả về, không gắn với persistence context.)

#### 5. Hai query tự viết (bài tập bên dưới)
~~~text
orders = queryOrders()                 // query 1
lines  = queryLinesByOrderIds(ids)     // query 2: WHERE order_id IN (1, 2, 3)
group lines by orderId                 // ghep trong RAM, khong query trong vong lap
~~~
Đây là cách Hibernate batch fetching hoạt động bên dưới.

### Bẫy kinh điển: fetch join collection + phân trang
JOIN trả một dòng cho mỗi cặp (order, line): order có 3 lines chiếm 3 dòng. Nếu đặt {{LIMIT 20}} vào SQL, bạn có thể nhận 20 dòng thuộc 7 order, order cuối bị cắt mất lines. Hibernate biết điều này nên khi có {{JOIN FETCH}} collection kèm {{setMaxResults}} (hoặc {{Pageable}}), nó **không** đưa LIMIT xuống SQL mà tải **toàn bộ** kết quả rồi cắt trong RAM, chỉ in cảnh báo HHH90003004. Bảng 1 triệu order sẽ gây OOM (OutOfMemoryError — hết bộ nhớ heap). Bật {{hibernate.query.fail_on_pagination_over_collection_fetch=true}} để biến cảnh báo thành exception ngay khi test.

Cách đúng: phân trang **chỉ trên parent** (query 1 lấy 20 order), rồi tải lines cho 20 id đó (fetch join với {{WHERE o.id IN :ids}}, hoặc batch fetching).

### Production: số query không phải mục tiêu duy nhất
1 query trả 2 triệu dòng con tệ hơn 3 query nhỏ. Xem cả số dòng, payload (lượng dữ liệu truyền), thời gian DB và heap.

### Ví dụ đời thực: API đơn hàng chậm từ 50 ms lên 2 giây
Team có endpoint {{GET /orders}} trả 200 đơn hàng kèm lines. Dev mới viết JPQL đơn giản {{SELECT o FROM Order o}}. QA test 5 đơn hàng: 60 ms. Ra production, khách hàng 200 đơn hàng, mỗi đơn 5 lines: 1 + 200 = 201 query. Round-trip 1 ms/query -> khoảng 200 ms chỉ cho DB, cộng tranh chấp connection pool -> response chậm.

Điều tra: bật log SQL, thấy hàng loạt {{SELECT * FROM order_line WHERE order_id = ?}}. Sửa: thêm {{@EntityGraph(attributePaths = "lines")}} vào method repository. Kết quả: 1 query JOIN, response 80 ms. Cảnh báo HHH90003004 xuất hiện vì dùng Pageable -> chuyển sang phân trang parent + batch fetching cho lines. Kết quả cuối: 2 query, 40 ms.

### Trả lời mẫu khi phỏng vấn
"N+1 là 1 query cho parent, N query cho child khi duyệt collection lazy. Phát hiện bằng log SQL (hàng loạt query giống nhau), statistics (queryExecutionCount tăng theo parent), APM. Sửa: fetch join/EntityGraph cho trang chi tiết (1 query), batch fetching hoặc 2 query IN cho danh sách (kiểm soát số query), DTO projection cho read-only. Bẫy: fetch join collection + Pageable khiến Hibernate tải toàn bộ rồi cắt trong RAM (HHH90003004) -> phân trang parent rồi fetch child. Đừng bao giờ trả lời 'đổi sang EAGER'."

### Liên hệ phỏng vấn
Câu hay gặp: "Bạn phát hiện và sửa N+1 thế nào?" Nêu dấu hiệu (số query tăng theo số parent), cách đo (SQL log, statistics, APM), rồi chọn giải pháp theo use case: fetch join hoặc EntityGraph cho trang chi tiết, batch fetching hoặc hai query cho danh sách, DTO projection cho màn hình chỉ đọc. Giải thích thêm bẫy phân trang với collection fetch. Đừng trả lời "đổi sang EAGER".

> Senior tip: N+1 không phải lúc nào cũng là 81 query. Với 1 parent (trang chi tiết) chỉ là 2 query — test đơn giản sẽ bỏ qua. Luôn dùng proxy DataSource hoặc hibernate.generate_statistics để đếm số query thực tế, và assert số query không tăng theo số parent. Khi chọn giải pháp, ưu tiên DTO projection cho màn hình danh sách lớn: nó nhẹ nhất (chỉ chọn cột cần), không tạo entity, không có lazy loading, và dễ thêm caching ở tầng service. Fetch join/EntityGraph phù hợp trang chi tiết có ít parent; batch fetching hoặc 2 query IN phù hợp danh sách lớn khi không muốn nhân dòng. Đừng bao giờ dùng EAGER để "giải quyết" N+1 — nó không sinh JOIN và còn áp dụng everywhere, làm query chậm ở cả những nơi không cần association.
  `,exercises:[{title:'Giảm N+1 xuống hai query với repo đếm lượt gọi',prompt:`{{Repo}} đếm số lần gọi: {{a}} cho {{orders()}}, {{b}} cho {{lines(ids)}}. Cài {{Service.load()}} trả về map orderId -> danh sách sku, theo thứ tự order:
- Chỉ gọi {{orders()}} **một** lần và {{lines(ids)}} **một** lần với tập id của mọi order (không gọi trong vòng lặp).
- Order không có line vẫn có mặt trong map với danh sách rỗng.
- Nếu không có order nào thì **không** gọi {{lines}} và trả map rỗng.`,
  starter:`record Order(long id){} record Line(long orderId,String sku){}
class Repo{int a,b;Set<Long> lastIds;List<Order> orders(){a++;return List.of(new Order(1),new Order(2),new Order(3));}List<Line> lines(Set<Long> ids){b++;lastIds=new HashSet<>(ids);return List.of(new Line(1,"A"),new Line(1,"B"),new Line(3,"C"));}}
class Service{Repo r;Service(Repo x){r=x;}Map<Long,List<String>> load(){throw new UnsupportedOperationException("TODO");}}`,
  tests:`public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        Repo r = new Repo();
        Map<Long, List<String>> m = new Service(r).load();
        check("exactly two queries", r.a == 1 && r.b == 1, "orders() goi " + r.a + " lan, lines() goi " + r.b + " lan");
        check("lines queried with all order ids", Set.of(1L, 2L, 3L).equals(r.lastIds), "ids = " + r.lastIds);
        check("multiple children", List.of("A", "B").equals(m.get(1L)), "order 1 = " + m.get(1L));
        check("parent without children is empty", m.get(2L) != null && m.get(2L).isEmpty(), "order 2 = " + m.get(2L));
        check("last child", List.of("C").equals(m.get(3L)), "order 3 = " + m.get(3L));
        check("keys in order", List.of(1L, 2L, 3L).equals(new ArrayList<>(m.keySet())), "keys = " + m.keySet());
        Repo empty = new Repo() { List<Order> orders() { a++; return List.of(); } };
        Map<Long, List<String>> e = new Service(empty).load();
        check("no orders: skip lines query", e.isEmpty() && empty.b == 0, "map = " + e + ", lines() goi " + empty.b + " lan");
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
  reference:`record Order(long id){} record Line(long orderId,String sku){}
class Repo{int a,b;Set<Long> lastIds;List<Order> orders(){a++;return List.of(new Order(1),new Order(2),new Order(3));}List<Line> lines(Set<Long> ids){b++;lastIds=new HashSet<>(ids);return List.of(new Line(1,"A"),new Line(1,"B"),new Line(3,"C"));}}
class Service{Repo r;Service(Repo x){r=x;}
    Map<Long,List<String>> load(){
        List<Order> os=r.orders();                              // query 1
        Map<Long,List<String>> out=new LinkedHashMap<>();
        for(Order o:os)out.put(o.id(),new ArrayList<>());       // tao entry truoc: order rong van co mat
        if(out.isEmpty())return out;                            // khong co id thi khoi query 2
        for(Line l:r.lines(out.keySet()))out.get(l.orderId()).add(l.sku()); // query 2, nhom trong RAM
        return out;
    }
}`,
  hints:['Tạo entry (danh sách rỗng) cho mỗi order trước khi ráp line.','Gom id vào một Set rồi gọi lines(ids) đúng một lần, bên ngoài vòng lặp.','Kiểm tra trường hợp không có order trước khi gọi lines.'],
  explain:`Query 1 tải parent, query 2 tải mọi child theo tập id, rồi nhóm theo {{orderId}} trong RAM. Tạo entry trước giúp order không có line vẫn xuất hiện (giống LEFT JOIN). Bỏ qua query 2 khi tập id rỗng vì {{IN ()}} rỗng là SQL không hợp lệ ở nhiều database.
  Lỗi hay gặp: gọi {{lines(Set.of(o.id()))}} trong vòng lặp, tức chính là N+1. Trong thực tế còn phải chia tập id thành lô (ví dụ 500 id) khi danh sách lớn để không vượt giới hạn tham số của database. Đây cũng là cách Hibernate batch fetching hoạt động bên dưới.`
}, {title:'Batch fetching mô phỏng: hiểu cơ chế IN lô',prompt:`Mô phỏng batch fetching của Hibernate. {{BatchFetcher}} nhận {{batchSize}} và hàm {{loadAll(ids)}} trả về map id -> value.
- {{get(id)}}: nếu id đã có trong cache thì trả ngay; nếu chưa thì thêm id vào hàng đợi chờ.
- {{flush()}}: gom các id chờ, chia thành các lô kích thước {{batchSize}}, gọi {{loadAll}} cho mỗi lô, cập nhật cache, trả về số lô đã load.`,
  starter:`class BatchFetcher{int batchSize;Function<Set<Long>,Map<Long,String>> loader;Map<Long,String> cache=new HashMap<>();Set<Long> pending=new HashSet<>();BatchFetcher(int batchSize,Function<Set<Long>,Map<Long,String>> loader){this.batchSize=batchSize;this.loader=loader;}String get(long id){throw new UnsupportedOperationException("TODO");}int flush(){throw new UnsupportedOperationException("TODO");}}`,
  tests:`public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        AtomicInteger calls = new AtomicInteger();
        BatchFetcher f = new BatchFetcher(3, ids -> {
            calls.incrementAndGet();
            Map<Long,String> m = new HashMap<>();
            for(long id:ids)m.put(id,"V"+id);
            return m;
        });
        check("cache miss adds to pending", f.get(1) == null, "get(1) should return null on cache miss");
        f.flush();
        check("first flush loads batch", "V1".equals(f.get(1)) && calls.get() == 1, "calls=" + calls.get());
        f.get(2); f.get(3); f.get(4); f.get(5); f.get(6); f.get(7); f.get(8);
        int loaded = f.flush();
        check("7 pending split into 3 batches of 3,3,1", loaded == 3 && calls.get() == 4, "loaded=" + loaded + ", calls=" + calls.get());
        check("all cached now", f.get(5).equals("V5") && calls.get() == 4, "calls=" + calls.get());
        BatchFetcher f2 = new BatchFetcher(2, ids -> { calls.incrementAndGet(); Map<Long,String> m=new HashMap<>(); for(long id:ids)m.put(id,"X"+id); return m; });
        f2.get(10); f2.get(11); f2.get(12);
        check("batch size 2: 3 ids -> 2 batches", f2.flush() == 2, "flush=" + f2.flush());
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
  reference:`class BatchFetcher{int batchSize;Function<Set<Long>,Map<Long,String>> loader;Map<Long,String> cache=new HashMap<>();Set<Long> pending=new HashSet<>();BatchFetcher(int batchSize,Function<Set<Long>,Map<Long,String>> loader){this.batchSize=batchSize;this.loader=loader;}String get(long id){if(cache.containsKey(id))return cache.get(id);pending.add(id);return null;}int flush(){if(pending.isEmpty())return 0;List<Long> list=new ArrayList<>(pending);pending.clear();int batches=0;for(int i=0;i<list.size();i+=batchSize){int end=Math.min(i+batchSize,list.size());Set<Long> batch=new HashSet<>(list.subList(i,end));cache.putAll(loader.apply(batch));batches++;}return batches;}}`,
  hints:['Cache hit trả ngay, không thêm vào pending.','flush() chia pending thành các lô kích thước batchSize, gọi loader cho mỗi lô.','Trả về số lô đã load.'],
  explain:`Batch fetching gom các id đang chờ (pending) và tải theo lô (mệnh đề IN). Hibernate làm chính xác điều này: khi bạn chạm vào collection của entity đầu tiên, nó gom id của các entity cùng loại đang trong persistence context và tải theo batch. Test kiểm tra việc chia lô đúng kích thước và cache hit không gọi loader.`
}],check:[{q:'Đổi association sang {{FetchType.LAZY}} có tự loại bỏ N+1 không?',options:['Có, LAZY luôn sinh một JOIN','Có, vì LAZY bắt buộc dùng second-level cache','Không, truy cập association của từng parent trong vòng lặp vẫn phát một query mỗi lần','LAZY không dùng được với collection'],answer:2,explain:`LAZY chỉ hoãn thời điểm tải; truy cập trong vòng lặp vẫn N query. Cần fetch join, EntityGraph, batch fetching hoặc projection. LAZY không sinh JOIN (đó là việc của fetch join), không liên quan second-level cache, và collection mặc định đã là LAZY.`},{q:'Query có {{JOIN FETCH o.lines}} kèm phân trang 20 order/trang. Hibernate 6 xử lý thế nào?',options:['Tải toàn bộ kết quả rồi cắt trang trong RAM, chỉ in cảnh báo (trừ khi bật fail_on_pagination_over_collection_fetch)','Đưa LIMIT 20 xuống SQL và luôn trả đúng 20 order đầy đủ lines','Tự tách thành hai query: phân trang order rồi tải lines','Ném lỗi biên dịch JPQL'],answer:0,explain:`JOIN nhân dòng theo số line, nên LIMIT ở SQL sẽ cắt giữa collection. Hibernate vì vậy phân trang trong RAM và cảnh báo HHH90003004, rất nguy hiểm với bảng lớn. Nó không tự tách thành hai query (đó là việc bạn phải làm), và JPQL vẫn hợp lệ nên không có lỗi biên dịch.`},{q:'Bật {{hibernate.default_batch_fetch_size=50}}, load 120 order rồi duyệt lines của từng order. Khoảng bao nhiêu query?',options:['1','121','2','Khoảng 4: 1 query order + khoảng 3 query lines dạng IN'],answer:3,explain:`Batch fetching gom tối đa 50 khoá mỗi lần: 120 order cần khoảng 3 query IN cho lines, cộng 1 query order. Con số chính xác có thể khác một chút tuỳ cách Hibernate chia lô, nhưng không còn tăng theo từng order. 121 là N+1 không có batch; 1 hay 2 query chỉ đạt được bằng fetch join hoặc tự viết query IN không chia lô.`},{q:'Tại sao DTO projection không bao giờ bị N+1?',options:['Vì DTO luôn dùng fetch join','Vì projection chỉ chọn cột cần thiết, không tạo entity nên không có lazy loading','Vì Spring tự bật batch fetching cho DTO','Vì DTO dùng second-level cache'],answer:1,explain:`DTO projection ({{SELECT new DTO(...) FROM Entity}}) chạy một query SELECT đúng các cột cần, trả về object DTO thuần Java. Không có entity, không có proxy, không có lazy loading, do đó không bao giờ phát sinh query phụ.`}],related:['jpa-001','jpa-010','jpa-011','jpa-026','jpa-043','jpa-053'],tags:['N+1','batch fetching','fetch join','EntityGraph','DTO projection']
},
{
  id:'lesson-jpa-013',track:'jpa',order:13,title:'Vòng đời entity: transient, managed, detached, removed và merge vs persist',level:'senior',minutes:30,
  goals:['Phân biệt rõ 4 trạng thái: transient (new), managed, detached, removed','Hiểu merge không biến object đầu vào thành managed, mà trả về instance managed khác','Biết persist chỉ dùng cho entity mới (transient), merge dùng cho cả mới và detached','Mô phỏng persistence context với identity map, snapshot và chuyển trạng thái'],
  body:`### Hiểu nhanh
Entity JPA trải qua 4 trạng thái trong vòng đời: **transient (new)** -> **managed** -> **detached** (hoặc **removed**). Chỉ entity **managed** được Hibernate theo dõi và tự sinh SQL khi flush (flush = đẩy các thay đổi đang giữ trong RAM xuống database). **Persist** chỉ dành cho entity transient (chưa có trong DB/context). **Merge** dùng cho entity detached (đã có trong DB nhưng không còn trong context) — và quan trọng: merge **không biến object đầu vào thành managed**, nó chép state (dữ liệu các field) vào instance managed (nạp từ DB nếu cần) rồi trả về instance đó. Object bạn truyền vào vẫn detached.

### Bốn trạng thái chi tiết
| Trạng thái | Cách vào trạng thái này | Được Hibernate theo dõi? | Flush làm gì? |
|---|---|---|---|
| Transient (new) | {{new Entity()}}, chưa persist | Không | Không gì |
| Managed | {{persist()}}, {{find()}}, {{merge()}} trả về, load qua query | Có | So snapshot, sinh UPDATE/INSERT/DELETE |
| Detached | {{clear()}}, {{detach()}}, {{close()}}, commit (thường) | Không | Không gì (setter bị bỏ qua lặng lẽ) |
| Removed | {{remove()}} trên managed | Có (đánh dấu xoá) | Sinh DELETE |

### Persist: chỉ cho entity mới
{{em.persist(entity)}} chuyển entity từ **transient** sang **managed**. Entity phải **chưa có trong database** (id chưa được gán hoặc strategy là AUTO/SEQUENCE). Nếu persist entity đã có id (ví dụ detached), Hibernate ném {{EntityExistsException}}.

~~~java
@Transactional
public Order create(OrderDto dto) {
    Order o = new Order();
    o.setCustomer(dto.getCustomer());
    em.persist(o);        // o tro thanh managed, INSERT luc flush
    return o;
}
~~~

### Merge: cho entity detached (và cả transient)
{{em.merge(entity)}} tìm (hoặc nạp) instance managed cùng id, **chép state** từ object của bạn sang instance đó, rồi trả về **instance managed**. Object bạn truyền vào **vẫn detached**.

~~~java
@Transactional
public Order update(OrderDto dto) {
    Order detached = new Order();   // transient, nhung co id tu client
    detached.setId(dto.getId());
    detached.setTotal(dto.getTotal());
    Order managed = em.merge(detached);  // managed != detached
    return managed;                 // PHAI dung managed, khong phai detached
}
~~~

Spring Data {{repo.save(entity)}} gọi {{merge}} khi entity không "mới" (id khác null hoặc {{Persistable.isNew()}} trả false). Vì vậy **luôn dùng giá trị trả về**: {{order = repo.save(order)}}.

### Tại sao merge không làm object đầu vào thành managed?
Nếu merge biến object của bạn thành managed, Hibernate phải theo dõi object do ứng dụng tạo ra — có thể object đó được share ở chỗ khác, hoặc là DTO, hoặc immutable (bất biến). Thay vào đó, Hibernate quản lý **instance của riêng nó** (nạp từ DB hoặc tạo mới trong context), chép dữ liệu vào đó, và trả instance đó cho bạn. Instance của Hibernate nằm trong identity map (map khoá chính -> entity managed, đảm bảo mỗi id chỉ có một instance trong context), có snapshot (bản sao giá trị lúc nạp), được dirty checking (so sánh field hiện tại với snapshot để biết có thay đổi).

### Chuyển trạng thái thực tế
~~~text
new Order()                          -> transient
em.persist(order)                    -> managed
em.find(Order.class, 1L)             -> managed (load tu DB)
em.merge(detachedOrder)              -> tra ve managed, detachedOrder van detached
em.detach(managedOrder)              -> detached
em.clear() / commit / close          -> tat ca managed -> detached
em.remove(managedOrder)              -> removed (van managed cho den flush)
flush()                              -> removed -> DELETE, managed -> UPDATE, transient (qua persist) -> INSERT
rollback()                           -> managed khoi phuc snapshot, removed huy bo, transient khong doi
~~~

### Bẫy production hay gặp
1. **Sửa entity sau commit**: controller nhận entity từ service, transaction đã commit, entity detached. Controller sửa field rồi hy vọng lưu — **không có UPDATE**. Sửa: load lại entity trong transaction mới, hoặc dùng {{repo.save()}} (gọi merge) và dùng instance trả về.
2. **Persist entity có id**: {{em.persist(new Order(1L))}} ném {{EntityExistsException}} vì Hibernate nghĩ entity đã tồn tại. Dùng {{merge}} cho entity có id.
3. **Merge entity mới không có id**: {{merge(new Order())}} sẽ chạy INSERT (như persist) vì không có id để nạp. Nhưng object trả về mới là managed.
4. **Merge quên dùng kết quả**: {{em.merge(detached); detached.setName("X");}} — setter chạy trên detached, không có SQL. Phải dùng instance trả về.
5. **Cascade MERGE vs PERSIST**: {{@OneToMany(cascade = CascadeType.PERSIST)}} chỉ cascade persist, không cascade merge. Muốn merge con khi merge cha cần {{CascadeType.MERGE}} hoặc {{ALL}}. (Cascade = lan truyền thao tác từ cha xuống con.)
6. **Detached entity qua network (DTO)**: form web gửi JSON, server deserialize thành entity (có id). Entity này là detached. Gọi {{repo.save()}} (merge) là đúng, nhưng phải dùng instance trả về.

### Mô phỏng persistence context (bài tập bên dưới)
Bài tập cài {{PersistenceContextSimulator}} với:
- Identity map: map id -> entity managed
- Snapshot: bản sao giá trị lúc load/merge
- Trạng thái: transient, managed, detached, removed
- {{persist}}, {{merge}}, {{remove}}, {{detach}}, {{flush}}, {{commit}}, {{rollback}}
Giúp hình dung tại sao setter trên detached bị bỏ qua, tại sao merge trả về instance khác, và flush sinh SQL thế nào.

### Ví dụ đời thực: API cập nhật đơn hàng mất cập nhật
Khách hàng gọi {{PUT /orders/1}} với JSON {{"total": 500}}. Controller deserialize thành {{Order}} (id=1, total=500) — detached. Service gọi {{repo.save(order)}} nhưng **không dùng giá trị trả về**, mà trả về {{order}} cũ. Response 200 OK, nhưng database không đổi. Debug: log SQL rỗng. Nguyên nhân: {{save}} gọi {{merge}}, trả về managed instance mới, nhưng service trả về detached instance cũ. Sửa: {{return repo.save(order);}}. Test integration assert số query = 1.

### Trả lời mẫu khi phỏng vấn
"Entity JPA có 4 trạng thái: transient (new), managed (đang được theo dõi), detached (đã ra khỏi context), removed (đã xoá, chờ flush). Chỉ managed mới được dirty checking và sinh SQL. Persist chỉ cho transient; merge cho detached (và transient) — quan trọng: merge chép state vào instance managed của Hibernate và trả instance đó, object truyền vào vẫn detached. Vì vậy Spring Data save() phải dùng giá trị trả về. Sai lầm thường gặp: sửa entity sau commit (đã detached), persist entity có id, merge quên dùng kết quả."

### Liên hệ phỏng vấn
Câu hay gặp: "persist và merge khác nhau thế nào? Khi nào dùng cái nào?" Persist cho entity mới chưa có trong DB; merge cho entity đã có trong DB (detached) — merge trả về instance managed MỚI, object truyền vào vẫn detached. Nếu thêm: detach sau commit, setter bị bỏ qua, cascade MERGE vs PERSIST, và bẫy Spring Data save() quên dùng kết quả.

> Senior tip: Trong production, sai lầm thường gặp là controller nhận entity từ service, transaction đã commit (entity detached), rồi sửa field và hy vọng tự lưu — log SQL rỗng, response 200. Debug bằng cách thêm {{hibernate.show_sql}} và kiểm tra xem entity có trong managed map không. Luôn dùng {{return repo.save(entity);}} và dùng instance trả về. Với form web nhận JSON, entity deserialize luôn là detached — merge là đúng, nhưng phải dùng instance trả về. Khi cần update một field cụ thể mà không muốn load toàn bộ entity, dùng {{@Modifying @Query}} hoặc DTO projection thay vì merge toàn object.
  `,exercises:[{title:'Mô phỏng persistence context: trạng thái và flush',prompt:`Cài {{PersistenceContextSimulator}} quản lý entity {{Item}} (có {{id}} và {{name}}):
- {{load(id, name)}}: nếu id đã có trong identity map thì trả **cùng object** cũ (bỏ qua name); nếu chưa thì tạo {{Item}}, đưa vào managed map và lưu snapshot (bản sao name).
- {{persist(item)}}: item phải ở trạng thái **transient** (chưa có trong managed map, không có trong snapshot). Thêm vào managed map, lưu snapshot.
- {{merge(item)}}: nếu id đã có trong managed map thì chép name vào managed instance đó; nếu id có trong snapshot (đã từng load, giờ detached) thì nạp managed instance từ snapshot, chép name; nếu id hoàn toàn mới thì tạo managed instance mới. Trả về **managed instance** (khác với item truyền vào nếu item không phải managed instance đó). Lưu/cập nhật snapshot.
- {{remove(id)}}: chuyển entity sang trạng thái **removed** (xoá khỏi managed map, đưa vào removed set, giữ snapshot).
- {{detach(id)}}: chuyển entity sang **detached** (xoá khỏi managed map, giữ snapshot).
- {{flush()}}: duyệt managed map theo thứ tự load, so name với snapshot. Khác thì thêm {{"UPDATE item SET name='...' WHERE id=..."}}. Duyệt removed set, thêm {{"DELETE FROM item WHERE id=..."}}. Duyệt managed map các entity mới (persist) chưa có trong snapshot lúc load -> thêm {{"INSERT INTO item(id,name) VALUES(...)"}}.
- {{commit()}}: xoá toàn bộ managed map, removed set, snapshot (tất cả entity trở thành detached).
- {{rollback()}}: khôi phục name của managed entity từ snapshot; bỏ removed set (huỷ xoá); xoá entity vừa persist (chưa có snapshot).`,
  starter:`class Item {long id;String name;Item(long i,String n){id=i;name=n;}}
class PersistenceContextSimulator {
    Map<Long,Item> managed=new LinkedHashMap<>();   // identity map: id -> managed instance
    Map<Long,String> snapshot=new HashMap<>();      // snapshot: id -> name value
    Set<Long> removed=new HashSet<>();              // id da remove, cho DELETE
    Item load(long id,String name){throw new UnsupportedOperationException("TODO");}
    void persist(Item item){throw new UnsupportedOperationException("TODO");}
    Item merge(Item item){throw new UnsupportedOperationException("TODO");}
    void remove(long id){throw new UnsupportedOperationException("TODO");}
    void detach(long id){throw new UnsupportedOperationException("TODO");}
    List<String> flush(){throw new UnsupportedOperationException("TODO");}
    void commit(){throw new UnsupportedOperationException("TODO");}
    void rollback(){throw new UnsupportedOperationException("TODO");}}`,
  tests:`public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        PersistenceContextSimulator ctx = new PersistenceContextSimulator();
        Item a = ctx.load(1, "A");
        check("load creates managed", a.name.equals("A") && ctx.flush().isEmpty(), "flush=" + ctx.flush());
        check("load same id returns same instance", ctx.load(1, "Z") == a, "khac instance");
        check("second load keeps original name", a.name.equals("A"), "name=" + a.name);
        a.name = "B";
        check("dirty tracking", ctx.flush().equals(List.of("UPDATE item SET name='B' WHERE id=1")), "flush=" + ctx.flush());
        check("snapshot updated after flush", ctx.flush().isEmpty(), "flush2=" + ctx.flush());
        ctx.detach(1);
        a.name = "C";
        check("detached changes ignored", ctx.flush().isEmpty(), "flush=" + ctx.flush());
        Item merged = ctx.merge(new Item(1, "D"));
        check("merge returns managed instance", merged != a, "merged == a la " + (merged == a));
        check("merge updates state", merged.name.equals("D") && ctx.flush().equals(List.of("UPDATE item SET name='D' WHERE id=1")), "flush=" + ctx.flush());
        ctx.remove(1);
        check("remove queues delete", ctx.flush().equals(List.of("DELETE FROM item WHERE id=1")), "flush=" + ctx.flush());
        ctx.commit();
        check("commit clears all", ctx.flush().isEmpty(), "flush=" + ctx.flush());
        PersistenceContextSimulator ctx2 = new PersistenceContextSimulator();
        Item p = new Item(10, "P");
        ctx2.persist(p);
        check("persist queues insert", ctx2.flush().equals(List.of("INSERT INTO item(id,name) VALUES(10,'P')")), "flush=" + ctx2.flush());
        PersistenceContextSimulator ctx3 = new PersistenceContextSimulator();
        ctx3.load(5, "X");
        ctx3.load(6, "Y");
        ctx3.remove(5);
        ctx3.rollback();
        check("rollback restores removed", ctx3.flush().isEmpty(), "flush=" + ctx3.flush());
        check("removed entity still accessible", ctx3.load(5, "Z").name.equals("X"), "name=" + ctx3.load(5, "Z").name);
        PersistenceContextSimulator ctx4 = new PersistenceContextSimulator();
        Item n = new Item(7, "N");
        ctx4.persist(n);
        ctx4.rollback();
        check("rollback drops new entity", ctx4.flush().isEmpty(), "flush=" + ctx4.flush());
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
  reference:`class Item {long id;String name;Item(long i,String n){id=i;name=n;}}
class PersistenceContextSimulator {
    Map<Long,Item> managed=new LinkedHashMap<>();
    Map<Long,String> snapshot=new HashMap<>();  // chi luu state cua entity da co trong DB
    Set<Long> removed=new HashSet<>();
    Item load(long id,String name){
        Item m=managed.get(id); if(m!=null)return m;
        Item n=new Item(id,name); managed.put(id,n); snapshot.put(id,name); return n;
    }
    void persist(Item item){
        if(managed.containsKey(item.id) || snapshot.containsKey(item.id)) throw new IllegalArgumentException("not transient");
        managed.put(item.id,item);  // KHONG them vao snapshot - entity moi chua co trong DB
    }
    Item merge(Item item){
        Item m=managed.get(item.id);
        if(m!=null){ m.name=item.name; return m; }  // da managed, chi cap nhat name
        if(snapshot.containsKey(item.id)){
            // entity co trong DB (da load truoc do, gio detached)
            m=new Item(item.id,item.name); managed.put(item.id,m);  // KHONG cap nhat snapshot
            return m;
        }
        // entity hoan toan moi (id khong co trong DB)
        m=new Item(item.id,item.name); managed.put(item.id,m);  // KHONG them snapshot
        return m;
    }
    void remove(long id){
        Item m=managed.remove(id);
        if(m!=null){ removed.add(id); }
    }
    void detach(long id){
        managed.remove(id);
    }
    List<String> flush(){
        List<String> sql=new ArrayList<>();
        for(Item m:managed.values()){
            String old=snapshot.get(m.id);
            if(old==null){ sql.add("INSERT INTO item(id,name) VALUES("+m.id+",'"+m.name+"')"); snapshot.put(m.id,m.name); }
            else if(!Objects.equals(old,m.name)){ sql.add("UPDATE item SET name='"+m.name+"' WHERE id="+m.id); snapshot.put(m.id,m.name); }
        }
        for(long id:removed){ sql.add("DELETE FROM item WHERE id="+id); snapshot.remove(id); }
        removed.clear();
        return sql;
    }
    void commit(){ managed.clear(); snapshot.clear(); removed.clear(); }
    void rollback(){
        for(Item m:managed.values()){ String old=snapshot.get(m.id); if(old!=null)m.name=old; }
        for(long id:new ArrayList<>(removed)){ if(snapshot.containsKey(id)) managed.put(id,new Item(id,snapshot.get(id))); }
        removed.clear();
        managed.entrySet().removeIf(e -> !snapshot.containsKey(e.getKey()));
    }
}`,
  hints:['Managed map dùng LinkedHashMap để giữ thứ tự load.','Snapshot lưu giá trị (String), không lưu tham chiếu Item.','merge: ưu tiên managed instance sẵn có; nếu không có mà có snapshot thì nạp từ snapshot; nếu hoàn toàn mới thì tạo mới.','flush: INSERT cho entity mới persist (không có snapshot lúc load), UPDATE cho managed đã có snapshot mà name khác, DELETE cho removed.','commit xoá sạch tất cả. rollback khôi phục managed từ snapshot, bỏ removed, xoá entity vừa persist (không có snapshot).'],
  explain:`Bài tập mô phỏng cốt lõi persistence context: identity map, snapshot, và chuyển trạng thái. Lỗi hay gặp: merge không trả về managed instance (trả về object truyền vào), flush không sinh INSERT cho entity vừa persist, rollback không khôi phục đúng entity removed, commit không xoá snapshot. Hiểu mô hình này giúp debug "sửa xong không thấy UPDATE", "merge mà object cũ không đổi", "persist entity có id bị lỗi".`
}, {title:'Merge vs Persist: hành vi với entity detached',prompt:`Viết {{RepositorySimulator}} đơn giản hoá: {{save(entity)}} gọi merge nếu entity có id, persist nếu chưa có id.
- {{find(id)}}: load từ DB (mô phỏng bằng map).
- {{save(entity)}}: nếu entity.id == 0 -> persist (gán id mới); nếu entity.id != 0 -> merge.
- Trả về instance managed (merge trả về instance khác, persist trả về chính entity đó sau khi gán id).
- DB: map id -> name. ID tự tăng từ 1.`,
  starter:`record Entity(long id,String name){}
class RepositorySimulator {
    Map<Long,String> db=new HashMap<>(); long nextId=1;
    Entity find(long id){throw new UnsupportedOperationException("TODO");}
    Entity save(Entity e){throw new UnsupportedOperationException("TODO");}}`,
  tests:`public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        RepositorySimulator repo = new RepositorySimulator();
        Entity e1 = repo.save(new Entity(0, "New"));
        check("save new assigns id and inserts", e1.id() == 1 && e1.name().equals("New") && repo.find(1).name().equals("New"), "e1=" + e1);
        Entity e2 = repo.save(new Entity(1, "Updated"));
        check("save existing merges and returns managed", e2.id() == 1 && e2.name().equals("Updated") && repo.find(1).name().equals("Updated"), "e2=" + e2);
        Entity detached = new Entity(1, "DetachedChange");
        Entity merged = repo.save(detached);
        check("merge returns different instance", merged != detached, "merged == detached la " + (merged == detached));
        check("merged instance is in DB", repo.find(1).name().equals("DetachedChange"), "db=" + repo.find(1));
        check("detached unchanged does not affect DB", detached.name().equals("DetachedChange"), "detached name=" + detached.name());
        Entity e3 = repo.save(new Entity(0, "Another"));
        check("another new gets next id", e3.id() == 2 && repo.find(2).name().equals("Another"), "e3=" + e3);
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
  reference:`record Entity(long id,String name){}
class RepositorySimulator {
    Map<Long,String> db=new HashMap<>(); long nextId=1;
    Entity find(long id){ return db.containsKey(id) ? new Entity(id, db.get(id)) : null; }
    Entity save(Entity e){
        if(e.id() == 0){
            long id = nextId++; db.put(id, e.name()); return new Entity(id, e.name());
        } else {
            db.put(e.id(), e.name()); return new Entity(e.id(), e.name());
        }
    }
}`,
  hints:['save: id == 0 là persist (gán id mới), id != 0 là merge (cập nhật DB).','Luôn trả về instance MỚI (record immutable), mô phỏng merge trả về managed instance khác.','DB lưu name theo id.'],
  explain:`Spring Data save() hành vi giống thế này: entity "mới" (id null hoặc isNew() true) -> persist; entity đã có id -> merge. Quan trọng: save() trả về instance managed (merge trả về instance khác), nên PHẢI dùng giá trị trả về. Test kiểm tra merge trả về instance khác detached, và DB được cập nhật qua instance managed.`
}],check:[{q:'Entity vừa {{new}}, chưa persist, gọi {{em.persist(entity)}}. Trạng thái sau đó?',options:['Transient','Managed','Detached','Removed'],answer:1,explain:`Persist chuyển entity từ transient sang managed. Entity bây giờ nằm trong persistence context, có snapshot, và sẽ được dirty checking khi flush.`},{q:'Entity đã load trong transaction A, transaction A commit. Transaction B lấy entity đó (cùng object trong biến Java) và sửa field. Lúc commit B, có UPDATE không?',options:['Có, vì object vẫn là entity managed','Không, vì commit A đã clear context, entity trở thành detached','Có, vì Hibernate tự merge khi thấy entity detached','Tuỳ cấu hình cascade'],answer:1,explain:`Commit (hoặc close) thường xoá persistence context, mọi entity managed trở thành detached. Setter trên detached bị Hibernate bỏ qua lặng lẽ, không sinh SQL. Phải load lại hoặc dùng merge (repo.save) và dùng instance trả về.`},{q:'{{em.merge(detachedEntity)}} trả về gì?',options:['detachedEntity sau khi đã biến thành managed','Instance managed MỚI (hoặc sẵn có trong context), detachedEntity vẫn detached','null nếu entity không tồn tại trong DB','EntityExistsException'],answer:1,explain:`Merge tìm/khởi tạo instance managed trong context, chép state từ detachedEntity vào đó, trả về instance managed đó. Object bạn truyền vào KHÔNG đổi trạng thái, vẫn detached. Đây là lý do Spring Data save() phải dùng giá trị trả về.`},{q:'Persist entity đã có id (ví dụ detached entity có id từ client) sẽ thế nào?',options:['Tự chuyển sang merge','Ném EntityExistsException','INSERT thành công','UPDATE thành công'],answer:1,explain:`Persist chỉ dành cho entity transient (chưa có trong DB/context). Entity có id được coi là đã tồn tại, nên Hibernate ném EntityExistsException. Dùng merge cho trường hợp này.`}],related:['jpa-002','jpa-019','jpa-022','jpa-049'],tags:['entity lifecycle','persist','merge','transient','managed','detached','removed']
},
{
  id:'lesson-jpa-014',track:'jpa',order:14,title:'Xây dựng persistence context mini: identity map, snapshot, dirty checking và flush từ con số 0',level:'senior',minutes:35,
  goals:['Hiểu rõ cơ chế identity map: vì sao cùng id trong một context trả về cùng instance','Triển khai snapshot và dirty checking: so sánh giá trị thay vì tham chiếu, cập nhật snapshot sau flush','Mô phỏng vòng đời entity: transient, managed, detached, removed và chuyển trạng thái','Hiểu flush theo thứ tự: insert → update → delete, và tại sao thứ tự này quan trọng cho FK'],
  body:`### Tóm tắt
Persistence context (EntityManager trong JPA, Session trong Hibernate) là **đơn vị làm việc** (unit of work) gắn liền với một transaction. Nó giữ ba cấu trúc cốt lõi: **identity map** (map khoá chính → entity managed), **snapshot** (bản sao giá trị các field lúc nạp), và **hàng đợi thao tác** (insert/update/delete actions). Khi bạn gọi setter trên entity managed, Hibernate **không** chạy SQL ngay mà chỉ đổi object trong RAM. Đến lúc flush, nó duyệt identity map, so field hiện tại với snapshot, entity nào khác thì sinh UPDATE. Vì vậy sửa entity managed **không cần gọi save** — đó là dirty checking. Flush gửi SQL xuống database nhưng transaction vẫn mở (có thể rollback); commit mới kết thúc transaction và làm bền dữ liệu. Hiểu cơ chế này từ con số 0 giúp bạn debug "sửa xong không thấy UPDATE", "merge mà object cũ không đổi", "persist entity có id báo lỗi", và biết khi nào cần flush/clear theo chunk.

### Identity map: bản đồ danh tính trong context
Khi bạn gọi em.find(Account.class, 7L), Hibernate làm theo thứ tự:
1. Tra identity map (Map<EntityKey, Object>) — EntityKey gộp tên entity và id.
2. Nếu đã có: trả về **chính instance đó** (a1 == a2 là true). Không chạy SQL.
3. Nếu chưa có: chạy SELECT, tạo object, đưa vào map, lưu snapshot, trả về.

Identity map đảm bảo **tính đồng nhất** (identity): trong một transaction, cùng một hàng database chỉ được đại diện bởi **một** object Java. Nếu không có identity map, hai em.find cùng id sẽ tạo hai object, bạn sửa object thứ nhất, object thứ hai vẫn giữ giá trị cũ, và lúc flush Hibernate không biết cập nhật object nào — dẫn đến lost update hoặc dữ liệu không nhất quán.

Ví dụ:
~~~java
@Transactional
public void demo() {
    Account a1 = em.find(Account.class, 1L); // SELECT, tạo instance A, đưa vào map
    Account a2 = em.find(Account.class, 1L); // tra map, trả về instance A
    System.out.println(a1 == a2); // true
    a1.setName("Mai"); // chỉ đổi RAM
} // flush → UPDATE account SET name='Mai' WHERE id=1
~~~

Identity map chỉ sống trong một persistence context. Transaction khác (context khác) có map riêng, nên cùng id sẽ cho instance khác nhau — đây là thiết kế đúng vì mỗi transaction cần cô lập.

### Snapshot: bản sao giá trị, không phải tham chiếu
Khi nạp entity, Hibernate lưu **snapshot** — bản sao giá trị từng cột (String, int, Long...), **không** phải tham chiếu tới object entity. Đây là điểm mấu chốt: nếu snapshot trỏ tới cùng object, setter đổi object thì "snapshot" cũng đổi theo, dirty checking sẽ không bao giờ phát hiện thay đổi.

Cấu trúc snapshot trong Hibernate (giản lược):
~~~text
EntityEntry {
    Object[] loadedState;   // giá trị các field lúc load, theo thứ tự property
    boolean loadedWithLazy; // có tải lazy không
    ...
}
~~~

Khi bạn gọi setter, chỉ object Java trong RAM thay đổi. loadedState giữ nguyên. Đến lúc flush, Hibernate duyệt identity map, lấy loadedState so với current state (giá trị hiện tại của entity). Field nào khác → đánh dấu dirty.

Sau flush, Hibernate **ghi đè loadedState bằng current state** để lần flush sau không lặp lại UPDATE. Nếu quên bước này, mỗi lần flush sẽ thấy entity "đã đổi" và gửi UPDATE lặp lại — tương tự bug "quên cập nhật snapshot" trong bài tập.

### Dirty checking: so giá trị, không đếm lần gán
Dirty checking chạy khi flush (tự động trước commit, trước query bị ảnh hưởng, hoặc gọi em.flush() thủ công). Nó so sánh **giá trị** (equals) của từng field, không quan tâm bạn gọi setter bao nhiêu lần.

Ví dụ:
~~~java
Account a = em.find(Account.class, 1L); // snapshot: name="A"
a.setName("B"); // đổi 1
a.setName("C"); // đổi 2
a.setName("A"); // đổi lại như cũ
// flush: so current "A" với snapshot "A" → KHÔNG KHÁC → không có UPDATE
~~~

Đây là hành vi đúng: database chỉ quan tâm giá trị cuối cùng, không quan tâm bạn đã gán bao nhiêu lần.

### Vòng đời entity: 4 trạng thái
| Trạng thái | Cách vào | Được theo dõi? | Flush làm gì? |
|---|---|---|---|
| Transient (new) | new Entity(), chưa persist | Không | Không gì |
| Managed | persist(), find(), merge() trả về, load query | Có | So snapshot, sinh INSERT/UPDATE/DELETE |
| Detached | detach(), clear(), close(), commit (thường) | Không | Không gì (setter bị bỏ qua lặng) |
| Removed | remove() trên managed | Có (đánh dấu xóa) | Sinh DELETE |

Chuyển trạng thái quan trọng:
- new → persist → managed
- managed → detach/clear/commit → detached
- managed → remove → removed → (flush) → DELETE → (commit) → detached (vì context bị xóa)
- detached → merge → managed **mới** (object cũ vẫn detached)

### Merge không biến object đầu vào thành managed
em.merge(detached) tìm (hoặc nạp) instance managed cùng id, **chép state** từ object của bạn sang instance đó, rồi trả về **instance managed**. Object bạn truyền vào **vẫn detached**.

~~~java
Account detached = new Account(); detached.setId(1L); detached.setName("X");
Account managed = em.merge(detached); // managed != detached
managed.setName("Y"); // này được theo dõi
detached.setName("Z"); // này KHÔNG được theo dõi
~~~

Spring Data repo.save(entity) gọi merge khi entity không "mới" (id khác null). Vì vậy **luôn dùng giá trị trả về**: account = repo.save(account).

### Flush theo thứ tự: insert → update → delete (ActionQueue)
Hibernate không gửi SQL theo thứ tự bạn gọi persist/remove. Nó xếp các thao tác vào **ActionQueue** ba hàng đợi riêng: insert, update, delete. Flush thực thi theo thứ tự cố định: **insert → update → delete**.

Lý do: tôn trọng ràng buộc khóa ngoại (FK).
- Insert cha trước con (con trỏ vào id cha đã có).
- Delete con trước cha (cha vẫn còn id để con tham chiếu).
- Update ở giữa để cập nhật giá trị trước khi delete (nếu cần).

Ví dụ: persist order, persist line, remove line2 → flush sinh:
1. INSERT orders
2. INSERT order_line (line)
3. DELETE order_line (line2)

Nếu bạn xóa user email a@x.com rồi thêm user mới cùng email trong cùng transaction: flush gửi INSERT trước DELETE → unique constraint vi phạm vì bản ghi cũ chưa bị xóa. Cách sửa: gọi em.flush() giữa hai thao tác (gửi DELETE xuống DB trước), hoặc dùng UPDATE thay vì delete+insert.

### Transaction dài, import lớn: flush rồi clear theo chunk
Mỗi entity managed tốn RAM cho object và snapshot. Mỗi flush duyệt toàn bộ identity map. Import 1 triệu dòng trong một transaction dễ OOM hoặc flush rất chậm.

Cách làm: xử lý theo chunk (ví dụ 500 entity), mỗi chunk flush() rồi clear(). **Phải flush trước clear**, nếu không thay đổi chưa gửi sẽ mất.

~~~java
for (int i = 0; i < rows.size(); i++) {
    em.persist(toEntity(rows.get(i)));
    if ((i + 1) % 500 == 0) { em.flush(); em.clear(); }
}
~~~

### Read-only transaction
@Transactional(readOnly = true) báo Hibernate không cần theo dõi thay đổi → không giữ snapshot, bỏ dirty checking cho entity đọc ra → tiết kiệm RAM và CPU. Dùng cho endpoint chỉ đọc.

### Ví dụ đời thực: API cập nhật đơn hàng mất cập nhật
Khách hàng gọi PUT /orders/1 với JSON {"total": 500}. Controller deserialize thành Order (id=1, total=500) — detached. Service gọi repo.save(order) nhưng **không dùng giá trị trả về**, mà trả về order cũ. Response 200 OK, nhưng database không đổi. Debug: log SQL rỗng. Nguyên nhân: save gọi merge, trả về managed instance mới, nhưng service trả về detached instance cũ. Sửa: return repo.save(order). Test integration assert số query = 1.

### Trả lời mẫu khi phỏng vấn
"Persistence context là unit of work gắn với transaction. Nó có identity map (cùng id trả về cùng instance), snapshot (bản sao giá trị lúc load), và ActionQueue (insert/update/delete). Sửa entity managed chỉ đổi RAM, flush so snapshot sinh UPDATE — nên không cần save. Flush gửi SQL nhưng transaction vẫn mở, commit mới bền vững. Merge chép state vào instance managed mới, object đầu vào vẫn detached. Import lớn phải flush/clear theo chunk. Read-only transaction bỏ snapshot tiết kiệm tài nguyên."

### Liên hệ phỏng vấn
1. **"Vì sao sửa entity mà không gọi save vẫn có UPDATE?"** — Entity managed, có snapshot, dirty checking chạy lúc flush so giá trị hiện tại với snapshot.
2. **"Flush khác commit ở đâu?"** — Flush gửi SQL xuống DB nhưng transaction vẫn mở (có thể rollback). Commit kết thúc transaction, dữ liệu bền vững, context thường bị xóa, entity thành detached.
3. **"em.merge(detached) trả về gì? Object đầu vào có thành managed không?"** — Trả về instance managed mới (hoặc có sẵn trong context). Object đầu vào KHÔNG thành managed, vẫn detached. Phải dùng instance trả về.
4. **"Import 500.000 sản phẩm trong một transaction bị OOM, sửa thế nào?"** — Chia chunk (500 entity), mỗi chunk flush() rồi clear(). Phải flush trước clear. Dùng @Transactional(readOnly = true) cho phần chỉ đọc.
5. **"Xóa rồi thêm cùng unique key trong một transaction vẫn lỗi, tại sao?"** — Hibernate flush insert trước delete. INSERT chạy khi bản ghi cũ chưa bị xóa → vi phạm unique. Sửa: flush giữa chừng hoặc dùng UPDATE.

> Senior tip: Khi debug "sửa xong mà không thấy UPDATE", đầu tiên hãy kiểm tra entity có đang managed không — sau commit hoặc clear(), nó đã detached và setter bị bỏ qua. Dùng {{em.getReference()}} hoặc reload entity nếu cần update chỉ một field. Khi cần kiểm soát chính xác các query (ví dụ list 10.000 dòng), ưu tiên DTO projection hoặc hai query IN thay vì fetch join — fetch join dễ gây OOM khi có Pageable. Luôn đo thực tế: số query, số dòng, heap, thời gian DB, không chỉ số query.

---

### Bài tập 1: UnitOfWork — identity map, snapshot, dirty checking, flush, commit, detach, rollback
Mô phỏng persistence context bằng class UnitOfWork quản lý entity Account (có id và name):
- load(id, name): nếu id đã có trong identity map thì trả về **cùng object** cũ (bỏ qua name truyền vào); nếu chưa thì tạo Account, đưa vào identity map và lưu snapshot (bản sao giá trị name).
- setName(id, name): nếu entity đang được quản lý thì đổi name trong RAM; nếu không (đã detach) thì không làm gì cả.
- flush(): với mỗi entity đang được quản lý (theo thứ tự load), so name hiện tại với snapshot; khác thì thêm câu "UPDATE account SET name='<name>' WHERE id=<id>" vào danh sách trả về, và cập nhật snapshot. Entity không đổi thì không có câu SQL.
- commit(): xóa toàn bộ persistence context (mọi entity trở thành detached).
- detach(id): gỡ một entity ra khỏi context.
- rollback(): khôi phục giá trị của mọi entity đang quản lý về snapshot (hủy mọi thay đổi chưa flush).

Chú ý: snapshot phải là **bản sao giá trị** (String), không phải tham chiếu tới Account. flush phải cập nhật snapshot sau khi phát hiện thay đổi. commit xóa cả identity map và snapshot.

  `,exercises:[{title:'UnitOfWork: identity map, snapshot, dirty checking, flush, commit, detach, rollback',prompt:`Mô phỏng persistence context (unit of work) bằng class UnitOfWork quản lý entity Account (có id và name):
- load(id, name): nếu id đã có trong identity map thì trả về **cùng object** cũ (bỏ qua name truyền vào); nếu chưa thì tạo Account, đưa vào identity map và lưu snapshot (bản sao giá trị name).
- setName(id, name): nếu entity đang được quản lý thì đổi name trong RAM; nếu không (đã detach) thì không làm gì cả.
- flush(): với mỗi entity đang được quản lý (theo thứ tự load), so name hiện tại với snapshot; khác thì thêm câu "UPDATE account SET name='<name>' WHERE id=<id>" vào danh sách trả về, và cập nhật snapshot. Entity không đổi thì không có câu SQL.
- commit(): xóa toàn bộ persistence context (mọi entity trở thành detached).
- detach(id): gỡ một entity ra khỏi context.
- rollback(): khôi phục giá trị của mọi entity đang quản lý về snapshot (hủy mọi thay đổi chưa flush).`,starter:`class Account {long id;String name;Account(long i,String n){id=i;name=n;}}
class UnitOfWork {
    Account load(long id,String name){throw new UnsupportedOperationException("TODO");}
    void setName(long id,String name){throw new UnsupportedOperationException("TODO");}
    List<String> flush(){throw new UnsupportedOperationException("TODO");}
    void commit(){throw new UnsupportedOperationException("TODO");}
    void detach(long id){throw new UnsupportedOperationException("TODO");}
    void rollback(){throw new UnsupportedOperationException("TODO");}}`,tests:`public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        UnitOfWork u = new UnitOfWork();
        Account a = u.load(1, "A");
        check("cung id tra ve cung object", a == u.load(1, "Z"), "khac instance");
        check("giu trang thai cu khi load lai", "A".equals(a.name), "name = " + a.name);
        List<String> s = u.flush();
        check("flush trong khi khong sua", s.isEmpty(), "sql = " + s);
        u.setName(1, "B");
        s = u.flush();
        check("phat hien sua ten", s.equals(List.of("UPDATE account SET name='B' WHERE id=1")), "sql = " + s);
        s = u.flush();
        check("sau flush thi sach", s.isEmpty(), "sql = " + s);
        u.detach(1);
        u.setName(1, "C");
        s = u.flush();
        check("da detach thi khong the theo doi", s.isEmpty(), "sql = " + s);
        u.load(2, "P");
        u.setName(2, "Q");
        s = u.flush();
        check("ghi entity moi", s.equals(List.of("UPDATE account SET name='Q' WHERE id=2")), "sql = " + s);
        u.rollback();
        List<String> s2 = u.flush();
        check("rollback huy het", s2.isEmpty(), "sql = " + s2);
        u.setName(2, "R");
        u.rollback();
        Account b = u.load(2, "X");
        check("rollback da khoi phuc gia tri cu", "Q".equals(b.name) && b == u.load(2, "Y"), "name = " + b.name);
        u.commit();
        u.setName(2, "R");
        s = u.flush();
        check("sau commit entities la detached", s.isEmpty(), "sql = " + s);
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,reference:`class Account {long id;String name;Account(long i,String n){id=i;name=n;}}
class UnitOfWork {
    Map<Long,Account> managed=new LinkedHashMap<>();   // identity map, giu thu tu load
    Map<Long,String> snapshot=new HashMap<>();         // snapshot: ban sao gia tri, khong phai tham chieu
    Account load(long id,String name){
        Account a=managed.get(id);
        if(a!=null)return a;
        a=new Account(id,name);managed.put(id,a);snapshot.put(id,name);return a;
    }
    void setName(long id,String name){
        Account a=managed.get(id);
        if(a!=null)a.name=name;                        // da detach thi lam giang
    }
    List<String> flush(){
        List<String> sql=new ArrayList<>();
        for(Account a:managed.values()){
            String old=snapshot.get(a.id);
            if(!Objects.equals(old,a.name)){
                sql.add("UPDATE account SET name='"+a.name+"' WHERE id="+a.id);
                snapshot.put(a.id,a.name);             // cap nhat snapshot de khong lap lai
            }
        }
        return sql;
    }
    void commit(){managed.clear();snapshot.clear();}     // ca het tro thanh detached
    void detach(long id){managed.remove(id);snapshot.remove(id);}
    void rollback(){
        for(Account a:managed.values())a.name=snapshot.get(a.id); // khoi phuc tu snapshot
    }
}`,hints:['Dung LinkedHashMap<Long, Account> lam identity map, giu thu tu load.','Snapshot phai la ban sao gia tri (String), khong phai tham chieu den Account.','flush: duyet managed, so name voi snapshot, khac thi them SQL va ghi de snapshot.','commit xoa ca map va snapshot; rollback gan lai name tu snapshot; detach chi xoa mot entity.'],explain:`Flush so sanh gia tri hien tai voi snapshot; chi field khac moi sinh SQL, sau flush Hibernate ghi de snapshot de lan sau khong lap lai cau SQL cu. Detach xoa entity khoi persistence context nen setter sau do khong duoc theo doi — bat "sua xong khong co gi xay ra". Commit xoa toan bo context, moi entity dang giu tro thanh detached; rollback khoi phuc gia tri tu snapshot, va vi flush chua ben cung du lieu cho nen khong co gi trong database bi thay doi.`},{title:'Merge vs Persist: hanh vi voi entity detached',prompt:`Viet RepositorySimulator don gian hoa: save(entity) goi merge neu entity co id, persist neu chua co id.
- find(id): load tu DB (mo phong bang map).
- save(entity): neu entity.id == 0 -> persist (gan id moi); neu entity.id != 0 -> merge.
- Tra ve instance managed (merge tra ve instance khac, persist tra ve chinh entity do sau khi gan id).
- DB: map id -> name. ID tu tang tu 1.`,starter:`record Entity(long id,String name){}
class RepositorySimulator {
    Map<Long,String> db=new HashMap<>(); long nextId=1;
    Entity find(long id){throw new UnsupportedOperationException("TODO");}
    Entity save(Entity e){throw new UnsupportedOperationException("TODO");}}`,tests:`public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        RepositorySimulator repo = new RepositorySimulator();
        Entity e1 = repo.save(new Entity(0, "New"));
        check("save new assigns id and inserts", e1.id() == 1 && e1.name().equals("New") && repo.find(1).name().equals("New"), "e1=" + e1);
        Entity e2 = repo.save(new Entity(1, "Updated"));
        check("save existing merges and returns managed", e2.id() == 1 && e2.name().equals("Updated") && repo.find(1).name().equals("Updated"), "e2=" + e2);
        Entity detached = new Entity(1, "DetachedChange");
        Entity merged = repo.save(detached);
        check("merge returns different instance", merged != detached, "merged == detached la " + (merged == detached));
        check("merged instance is in DB", repo.find(1).name().equals("DetachedChange"), "db=" + repo.find(1));
        check("detached unchanged does not affect DB", detached.name().equals("DetachedChange"), "detached name=" + detached.name());
        Entity e3 = repo.save(new Entity(0, "Another"));
        check("another new gets next id", e3.id() == 2 && repo.find(2).name().equals("Another"), "e3=" + e3);
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,reference:`record Entity(long id,String name){}
class RepositorySimulator {
    Map<Long,String> db=new HashMap<>(); long nextId=1;
    Entity find(long id){ return db.containsKey(id) ? new Entity(id, db.get(id)) : null; }
    Entity save(Entity e){
        if(e.id() == 0){
            long id = nextId++; db.put(id, e.name()); return new Entity(id, e.name());
        } else {
            db.put(e.id(), e.name()); return new Entity(e.id(), e.name());
        }
    }
}`,hints:['save: id == 0 la persist (gan id moi), id != 0 la merge (cap nhat DB).','Luon tra ve instance MOI (record immutable), mo phong merge tra ve managed instance khac.','DB luu name theo id.'],explain:`Spring Data save() hanh vi giong the nay: entity "moi" (id null hoac isNew() true) -> persist; entity da co id -> merge. Quan trong: save() tra ve instance managed (merge tra ve instance khac), nen PHAI dung gia tri tra ve. Test kiem tra merge tra ve instance khac detached, va DB duoc cap nhat qua instance managed.`}],check:[{q:'Flush khac commit o dau?',options:['Flush dua SQL xu du DB van trong transaction (van rollback duoc); commit ket thuc transaction, du lieu ben cung','Commit chi xoa persistence context, flush moi dua SQL xu DB','Hai cung la cung mot luc: dua SQL va ket thuc transaction','Flush chi xay ra khi goi em.flush(), commit tu dong xay ra luon'],answer:0,explain:`Flush gui cac cau SQL dang cho xu xu database nhung transaction van con nen, nen van co the rollback. Commit ket thuc transaction, du lieu tro nen ben cung va transaction khac moi thay duoc. Co 3 lan flush tuong tu: truoc commit, truoc query JPQL (FlushMode AUTO), va khi goi em.flush() thu cong.`},{q:'Ban goi em.detach(entity) sau do goi setter sua field. Luc commit, Hibernate co sinh UPDATE khong?',options:['Co, Hibernate luon ghi entity da duoc load','Khong; entity da detached boi detach nen setter khong duoc theo doi, khong co SQL','Co nhung chi neu co cascade','Chua biet, phu thuoc database'],answer:1,explain:`Detach xoa entity khoi persistence context, Hibernate bo qua no: setter doi object trong RAM nhung khong sinh SQL, cung khong bao loi. Day la bat "sua xong mat ma khong biet sao".`},{q:'Transaction bi rollback sau khi da goi em.flush(). Du lieu vua flush co nam trong database khong?',options:['Co, flush da dua SQL xu DB nen khong the hoan tac','Khong; rollback huy tat ca thay doi trong transaction, database quay lai nhu chua co transaction','Co phan, chi luu cac cau da flush truoc commit','Chua biet'],answer:1,explain:`Flush chua la ket thuc transaction; rollback huy het, cac cau SQL da gui van trong khoang transaction va bo qua. Chi commit moi lam du lieu ben cung.`},{q:'em.merge(detachedEntity) tra ve gi?',options:['detachedEntity sau khi da bien thanh managed','Instance managed MOI (hoac san co trong context), detachedEntity van detached','null neu entity khong ton tai trong DB','EntityExistsException'],answer:1,explain:`Merge tim/khoi tao instance managed trong context, chep state tu detachedEntity vao do, tra ve instance managed do. Object ban truyen vao KHONG doi trang thai, van detached. Day la ly do Spring Data save() phai dung gia tri tra ve.`}],related:['jpa-001','jpa-010','jpa-013'],tags:['persistence context','identity map','snapshot','dirty checking','flush','merge','detach','rollback']
},
{
  id:'lesson-jpa-015',track:'jpa',order:15,title:'Phat hien va khac phuc N+1 bang mo phong repository dem query',level:'senior',minutes:35,
  goals:['Hieu N+1 la gi, tai sao no ton kem, va cach phat hien bang log SQL, statistics, APM','So sanh cac chien luoc khac phuc: fetch join, EntityGraph, batch fetching, DTO projection, hai query IN','Biet bat phan trang khi fetch join collection va cach xu ly dung','Triển khai repository mo phong dem luot goi de chung minh N+1 va kiem tra giai phap'],
  body:`### Tóm tắt
N+1 là vấn đề hiệu năng kinh điển khi dùng JPA/Hibernate: bạn lấy N entity cha bằng 1 query, rồi duyệt qua collection lazy của từng cha — mỗi lần truy cập Hibernate phát thêm 1 SELECT cho con. Tổng cộng 1 + N query. Với N=200, round-trip 1ms/query → 200ms chỉ cho DB, cộng connection pool tranh chấp → response chậm từ 50ms lên 2 giây. Phát hiện bằng: bật log SQL (org.hibernate.SQL), hibernate.generate_statistics, APM (Datadog, New Relic), hoặc integration test assert số query. Khắc phục: fetch join/EntityGraph cho detail (1 query), batch fetching hoặc 2 query IN cho list (kiểm soát số query), DTO projection cho read-only. Bẫy: fetch join collection + Pageable khiến Hibernate tải toàn bộ rồi cắt trong RAM (HHH90003004) — phải phân trang parent rồi fetch child.

### Hiểu N+1 từ gốc
Khi association là LAZY (mặc định cho @OneToMany), Hibernate không đọc nó lúc load entity cha. Thay vào đó, field collection chứa một **persistent collection** (ví dụ PersistentBag) chưa có phần tử. Lần đầu bạn gọi order.getLines().size(), collection nhờ Session đang gắn với nó chạy SELECT * FROM order_line WHERE order_id = ? rồi giữ kết quả.

Nếu bạn duyệt 80 order trong vòng lặp:
~~~java
List<Order> orders = orderRepo.findAll();        // query 1: SELECT * FROM orders
for (Order o : orders) {
    total += o.getLines().size();                // mỗi vòng: SELECT * FROM order_line WHERE order_id = ?
}
~~~
Tổng 1 + 80 = 81 query. Mỗi query nhanh (1ms trong DB) nhưng round-trip mạng, lấy connection từ pool, parse/plan SQL ở DB làm tổng thời gian phình to.

Test chỉ có 1 order thì chỉ thấy 2 query → N+1 thường lọt qua review. Muốn bắt được, test phải có nhiều parent và kiểm tra số query **không tăng theo** số parent.

### LAZY hay EAGER đều không tự chữa N+1
- LAZY chỉ **trì hoãn** việc tải đến lúc truy cập. Truy cập trong vòng lặp thì mỗi lần một query.
- EAGER nghĩa là "phải có sẵn khi entity được tải", **không** có nghĩa "dùng JOIN". Với em.find, Hibernate có thể JOIN; nhưng với JPQL SELECT o FROM Order o, câu SQL chỉ đọc bảng orders, rồi Hibernate phải chạy **thêm** query cho association EAGER của từng order: vẫn là N+1, và còn xảy ra ở mọi nơi load Order kể cả khi không cần dữ liệu đó.
- Theo chuẩn JPA, @ManyToOne và @OneToOne mặc định là EAGER. Nên ghi fetch = FetchType.LAZY tường minh rồi chọn fetch plan theo từng use case.

### Các cách khắc phục: so sánh chi tiết
| Cách | Số query | Ưu điểm | Cạm bẫy |
|---|---|---|---|
| Fetch join / EntityGraph | 1 | Đơn giản, Hibernate tự loại parent trùng (Hibernate 6) | Nhân dòng; không phân trang an toàn khi fetch collection |
| Batch fetching (@BatchSize / hibernate.default_batch_fetch_size) | 1 + ceil(N/batch) | Ít sửa code, không cần đổi query | N rất lớn vẫn nhiều query; IN dài chạm giới hạn tham số DB |
| DTO projection | 1 | Nhẹ nhất, đúng cột màn hình cần | Mỗi màn hình một query riêng |
| Hai query + IN | 2 | Kiểm soát hoàn toàn, không nhân dòng | IN quá dài (Oracle 1.000, SQL Server ~2.100) phải chia lô |

#### 1. Fetch join
~~~java
@Query("SELECT o FROM Order o JOIN FETCH o.lines WHERE o.status = :s")
List<Order> findWithLines(@Param("s") String status);
~~~
Từ Hibernate 6, kết quả tự loại parent trùng (không cần DISTINCT như Hibernate 5). Với collection, JOIN nhân dòng: order có 3 lines chiếm 3 dòng trong result set. Hibernate gom lại trong RAM.

#### 2. EntityGraph
~~~java
@EntityGraph(attributePaths = "lines")
List<Order> findWithLines();
~~~
Tách fetch plan ra khỏi query, tái dùng được cho nhiều method repository. attributePaths hỗ trợ đường dẫn chấm: "lines.product.category".

#### 3. Batch fetching
~~~java
@OneToMany(fetch = FetchType.LAZY)
@BatchSize(size = 50)
List<Line> lines;
~~~
Hoặc cấu hình toàn cục spring.jpa.properties.hibernate.default_batch_fetch_size=50. Khi bạn chạm vào lines của order đầu tiên, Hibernate tải lines cho tối đa 50 order đang chờ cùng lúc bằng WHERE order_id IN (...). 80 order: 1 + 2 query thay vì 81, không cần sửa query.

#### 4. DTO projection
~~~java
@Query("SELECT new com.shop.OrderRow(o.id, o.total) FROM Order o")
List<OrderRow> findAllRow();
~~~
Không tạo entity, không có lazy, không N+1. Dùng cho màn hình chỉ đọc, danh sách lớn.

#### 5. Hai query tự viết (cơ chế của batch fetching)
~~~text
orders = queryOrders()                 // query 1
lines  = queryLinesByOrderIds(ids)     // query 2: WHERE order_id IN (1, 2, 3)
group lines by orderId                 // ghép trong RAM, không query trong vòng lặp
~~~

### Bẫy kinh điển: fetch join collection + phân trang
JOIN trả một dòng cho mỗi cặp (order, line): order có 3 lines chiếm 3 dòng. Nếu đặt LIMIT 20 vào SQL, bạn có thể nhận 20 dòng thuộc 7 order, order cuối bị cắt mất lines. Hibernate biết điều này nên khi có JOIN FETCH collection kèm setMaxResults (hoặc Pageable), nó **không** đưa LIMIT xuống SQL mà tải **toàn bộ** kết quả rồi cắt trong RAM, chỉ in cảnh báo HHH90003004. Bảng 1 triệu order sẽ gây OOM. Bật hibernate.query.fail_on_pagination_over_collection_fetch=true để biến cảnh báo thành exception ngay khi test.

Cách đúng: phân trang **chỉ trên parent** (query 1 lấy 20 order), rồi tải lines cho 20 id đó (fetch join với WHERE o.id IN :ids, hoặc batch fetching).

### Production: số query không phải mục tiêu duy nhất
1 query trả 2 triệu dòng còn tệ hơn 3 query nhỏ. Xem cả số dòng, payload, thời gian DB và heap.

### Ví dụ đời thực: API đơn hàng chậm từ 50ms lên 2 giây
Team có endpoint GET /orders trả 200 đơn hàng kèm lines. Dev mới viết JPQL đơn giản SELECT o FROM Order o. QA test 5 đơn hàng: 60ms. Ra production, khách hàng 200 đơn hàng, mỗi đơn 5 lines: 1 + 200 = 201 query. Round-trip 1ms/query → khoảng 200ms chỉ cho DB, cộng connection pool tranh chấp → response chậm.

Điều tra: bật log SQL, thấy hàng loạt SELECT * FROM order_line WHERE order_id = ?. Sửa: thêm @EntityGraph(attributePaths = "lines") vào method repository. Kết quả: 1 query JOIN, response 80ms. Cảnh báo HHH90003004 xuất hiện vì dùng Pageable → chuyển sang phân trang parent + batch fetching cho lines. Kết quả cuối: 2 query, 40ms.

### Trả lời mẫu khi phỏng vấn
"N+1 là 1 query cho parent, N query cho child khi duyệt collection lazy. Phát hiện bằng log SQL (hàng loạt query giống nhau), statistics (queryExecutionCount tăng theo parent), APM. Sửa: fetch join/EntityGraph cho detail (1 query), batch fetching hoặc 2 query IN cho list (kiểm soát số query), DTO projection cho read-only. Bẫy: fetch join collection + Pageable khiến Hibernate tải toàn bộ rồi cắt trong RAM (HHH90003004) → phải phân trang parent rồi fetch child. Đừng bao giờ trả lời 'đổi sang EAGER'."

### Liên hệ phỏng vấn
1. **"Bạn phát hiện và sửa N+1 thế nào?"** — Nêu dấu hiệu (số query tăng theo số parent), cách đo (SQL log, statistics, APM), rồi chọn giải pháp theo use case: fetch join hoặc EntityGraph cho trang chi tiết, batch fetching hoặc hai query cho danh sách, DTO projection cho màn hình chỉ đọc. Giải thích thêm bẫy phân trang với collection fetch.
2. **"Đổi association sang EAGER có giải quyết N+1 không?"** — Không. EAGER chỉ đảm bảo association có sẵn khi entity được tải, không đảm bảo một câu JOIN: với JPQL, Hibernate thường chạy thêm query cho từng entity (vẫn N+1). EAGER còn áp dụng ở mọi nơi, kể cả màn hình không cần dữ liệu đó, và không thể tắt theo từng query.
3. **"Fetch join collection kèm Pageable xảy ra gì?"** — Hibernate tải toàn bộ kết quả vào RAM rồi cắt trang, in cảnh báo HHH90003004, nguy hiểm OOM. Phải phân trang parent rồi fetch child.
4. **"Batch fetching hoạt động như thế nào?"** — Khi chạm vào collection của entity đầu tiên, Hibernate gom id của các entity cùng loại trong persistence context, tải theo lô bằng WHERE ... IN (...), kích thước lô do @BatchSize hoặc default_batch_fetch_size quyết định.
5. **"Khi nào dùng DTO projection thay vì entity?"** — Màn hình chỉ đọc, danh sách lớn, không cần lazy loading, muốn kiểm soát chính xác cột và số query.

---

### Bài tập 1: Giảm N+1 xuống hai query với repo đếm lượt gọi
Repo đếm số lần gọi: a cho orders(), b cho lines(ids). Cài Service.load() trả về map orderId → danh sách sku, theo thứ tự order:
- Chỉ gọi orders() **một** lần và lines(ids) **một** lần với tập id của mọi order (không gọi trong vòng lặp).
- Order không có line vẫn có mặt trong map với danh sách rỗng.
- Nếu không có order nào thì **không** gọi lines và trả map rỗng.

  `,exercises:[{title:'Giam N+1 xuong hai query voi repo dem luot goi',prompt:`Repo dem so lan goi: a cho orders(), b cho lines(ids). Cai Service.load() tra ve map orderId -> danh sach sku, theo thu tu order:
- Chi goi orders() **mot** lan va lines(ids) **mot** lan voi tap id cua moi order (khong goi trong vong lap).
- Order khong co line van co mat trong map voi danh sach rong.
- Neu khong co order nao thi **khong** goi lines va tra map rong.`,starter:`record Order(long id){} record Line(long orderId,String sku){}
class Repo{int a,b;Set<Long> lastIds;List<Order> orders(){a++;return List.of(new Order(1),new Order(2),new Order(3));}List<Line> lines(Set<Long> ids){b++;lastIds=new HashSet<>(ids);return List.of(new Line(1,"A"),new Line(1,"B"),new Line(3,"C"));}}
class Service{Repo r;Service(Repo x){r=x;}Map<Long,List<String>> load(){throw new UnsupportedOperationException("TODO");}}`,tests:`public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        Repo r = new Repo();
        Map<Long, List<String>> m = new Service(r).load();
        check("exactly two queries", r.a == 1 && r.b == 1, "orders() goi " + r.a + " lan, lines() goi " + r.b + " lan");
        check("lines queried with all order ids", Set.of(1L, 2L, 3L).equals(r.lastIds), "ids = " + r.lastIds);
        check("multiple children", List.of("A", "B").equals(m.get(1L)), "order 1 = " + m.get(1L));
        check("parent without children is empty", m.get(2L) != null && m.get(2L).isEmpty(), "order 2 = " + m.get(2L));
        check("last child", List.of("C").equals(m.get(3L)), "order 3 = " + m.get(3L));
        check("keys in order", List.of(1L, 2L, 3L).equals(new ArrayList<>(m.keySet())), "keys = " + m.keySet());
        Repo empty = new Repo() { List<Order> orders() { a++; return List.of(); } };
        Map<Long, List<String>> e = new Service(empty).load();
        check("no orders: skip lines query", e.isEmpty() && empty.b == 0, "map = " + e + ", lines() goi " + empty.b + " lan");
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,reference:`record Order(long id){} record Line(long orderId,String sku){}
class Repo{int a,b;Set<Long> lastIds;List<Order> orders(){a++;return List.of(new Order(1),new Order(2),new Order(3));}List<Line> lines(Set<Long> ids){b++;lastIds=new HashSet<>(ids);return List.of(new Line(1,"A"),new Line(1,"B"),new Line(3,"C"));}}
class Service{Repo r;Service(Repo x){r=x;}
    Map<Long,List<String>> load(){
        List<Order> os=r.orders();                              // query 1
        Map<Long,List<String>> out=new LinkedHashMap<>();
        for(Order o:os)out.put(o.id(),new ArrayList<>());       // tao entry truoc: order rong van co mat
        if(out.isEmpty())return out;                            // khong co id thi khoi query 2
        for(Line l:r.lines(out.keySet()))out.get(l.orderId()).add(l.sku()); // query 2, nhom trong RAM
        return out;
    }
}`,hints:['Tao entry (danh sach rong) cho moi order truoc khi rap line.','Gom id vao mot Set roi goi lines(ids) dung mot lan, ben ngoai vong lap.','Kiem tra truong hop khong co order truoc khi goi lines.'],explain:`Query 1 tai parent, query 2 tai moi child theo tap id, roi nhom theo orderId trong RAM. Tao entry truoc giup order khong co line van xuat hien (giong LEFT JOIN). Bo qua query 2 khi tap id rong vi IN () rong la SQL khong hop le o nhieu database.
Loi hay gap: goi lines(Set.of(o.id())) trong vong lap, tuc chinh la N+1. Trong thuc te con phai chia tap id thanh lo (vi du 500 id) khi danh sach lon de khong vuot gioi han tham so cua database. Day cung la cach Hibernate batch fetching hoat dong ben duoi.`},{title:'Batch fetching mo phong: hieu co che IN lo',prompt:`Mo phong batch fetching cua Hibernate. BatchFetcher nhan batchSize va ham loadAll(ids) tra ve map id -> value.
- get(id): neu id da co trong cache thi tra ngay; neu chua thi them id vao hang doi cho.
- flush(): gom cac id cho, chia thanh cac lo kich thuoc batchSize, goi loadAll cho moi lo, cap nhat cache, tra ve so lo da load.`,starter:`class BatchFetcher{int batchSize;Function<Set<Long>,Map<Long,String>> loader;Map<Long,String> cache=new HashMap<>();Set<Long> pending=new HashSet<>();BatchFetcher(int batchSize,Function<Set<Long>,Map<Long,String>> loader){this.batchSize=batchSize;this.loader=loader;}String get(long id){throw new UnsupportedOperationException("TODO");}int flush(){throw new UnsupportedOperationException("TODO");}}`,tests:`public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        AtomicInteger calls = new AtomicInteger();
        BatchFetcher f = new BatchFetcher(3, ids -> {
            calls.incrementAndGet();
            Map<Long,String> m = new HashMap<>();
            for(long id:ids)m.put(id,"V"+id);
            return m;
        });
        check("cache miss adds to pending", f.get(1) == null, "get(1) should return null on cache miss");
        f.flush();
        check("first flush loads batch", "V1".equals(f.get(1)) && calls.get() == 1, "calls=" + calls.get());
        f.get(2); f.get(3); f.get(4); f.get(5); f.get(6); f.get(7); f.get(8);
        int loaded = f.flush();
        check("7 pending split into 3 batches of 3,3,1", loaded == 3 && calls.get() == 4, "loaded=" + loaded + ", calls=" + calls.get());
        check("all cached now", f.get(5).equals("V5") && calls.get() == 4, "calls=" + calls.get());
        BatchFetcher f2 = new BatchFetcher(2, ids -> { calls.incrementAndGet(); Map<Long,String> m=new HashMap<>(); for(long id:ids)m.put(id,"X"+id); return m; });
        f2.get(10); f2.get(11); f2.get(12);
        check("batch size 2: 3 ids -> 2 batches", f2.flush() == 2, "flush=" + f2.flush());
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,reference:`class BatchFetcher{int batchSize;Function<Set<Long>,Map<Long,String>> loader;Map<Long,String> cache=new HashMap<>();Set<Long> pending=new HashSet<>();BatchFetcher(int batchSize,Function<Set<Long>,Map<Long,String>> loader){this.batchSize=batchSize;this.loader=loader;}String get(long id){if(cache.containsKey(id))return cache.get(id);pending.add(id);return null;}int flush(){if(pending.isEmpty())return 0;List<Long> list=new ArrayList<>(pending);pending.clear();int batches=0;for(int i=0;i<list.size();i+=batchSize){int end=Math.min(i+batchSize,list.size());Set<Long> batch=new HashSet<>(list.subList(i,end));cache.putAll(loader.apply(batch));batches++;}return batches;}}`,hints:['Cache hit tra ngay, khong them vao pending.','flush() chia pending thanh cac lo kich thuoc batchSize, goi loader cho moi lo.','Tra ve so lo da load.'],explain:`Batch fetching gom cac id dang cho (pending) va tai theo lo (IN clause). Hibernate lam chinh xac dieu nay: khi ban cham vao collection cua entity dau tien, no gom id cua cac entity cung loai dang trong persistence context va tai theo batch. Test kiem tra viec chia lo dung kich thuoc va cache hit khong goi loader.`}],check:[{q:'Doi association sang FetchType.LAZY co tu loai bo N+1 khong?',options:['Co, LAZY luon sinh mot JOIN','Co, vi LAZY bat buoc dung second-level cache','Khong, truy cap association cua tung parent trong vong lap van phat mot query moi lan','LAZY khong dung duoc voi collection'],answer:2,explain:`LAZY chi hoan thoi diem tai; truy cap trong vong lap van N query. Can fetch join, EntityGraph, batch fetching hoac projection. LAZY khong sinh JOIN (do la viec cua fetch join), khong lien quan second-level cache, va collection mac dinh da la LAZY.`},{q:'Query co JOIN FETCH o.lines ke phan trang 20 order/trang. Hibernate 6 xu ly the nao?',options:['Tai toan bo ket qua roi cat trang trong RAM, chi in canh bao (tru khi bat fail_on_pagination_over_collection_fetch)','Dua LIMIT 20 xuong SQL va luon tra dung 20 order day du lines','Tu tach thanh hai query: phan trang order roi tai lines','Nem loi bien dich JPQL'],answer:0,explain:`JOIN nhan dong theo so line, nen LIMIT o SQL se cat giua collection. Hibernate vi vay phan trang trong RAM va canh bao HHH90003004, rat nguy hiem voi bang lon. No khong tu tach thanh hai query (do la viec ban phai lam), va JPQL van hop le nen khong co loi bien dich.`},{q:'Bat hibernate.default_batch_fetch_size=50, load 120 order roi duyet lines cua tung order. Khoang bao nhieu query?',options:['1','121','2','Khoang 4: 1 query order + khoang 3 query lines dang IN'],answer:3,explain:`Batch fetching gom toi da 50 khoa moi lan: 120 order can khoang 3 query IN cho lines, cong 1 query order. Con so chinh xac co the khac mot chut tuy cach Hibernate chia lo, nhung khong con tang theo tung order. 121 la N+1 khong co batch; 1 hay 2 query chi dat duoc bang fetch join hoac tu viet query IN khong chia lo.`},{q:'Tai sao DTO projection khong bao gio bi N+1?',options:['Vi DTO luon dung fetch join','Vi projection chi chon cot can thiet, khong tao entity nen khong co lazy loading','Vi Spring tu bat batch fetching cho DTO','Vi DTO dung second-level cache'],answer:1,explain:`Projection chi SELECT cot can thiet, tra ve record/DTO, khong tao entity JPA nen khong co association lazy, khong co N+1. Fetch join, batch fetching, second-level cache la cac mach khac.`}],related:['jpa-002','jpa-012'],tags:['N+1','batch fetching','fetch join','EntityGraph','DTO projection']
}
,
{
  id:'lesson-jpa-016',track:'jpa',order:16,title:'N+1: fetch join va batch fetching - hai cach giai quyet, mot bai tap',level:'senior',minutes:30,
  goals:['Triển khai loadOrdersWithItems bang fetch join (1 query) va batch fetching (1 + ceil(N/batchSize) query)','Hieu khi nao chon fetch join, khi nao chon batch fetching dua vao use case','Dem so query bang repository mo phong de chung minh giai phap','Biet bat phan trang khi fetch join collection va cach xu ly'],
  body:`### Tóm tắt
N+1 là 1 query parent + N query child khi duyệt collection lazy. Hai giải pháp phổ biến nhất: **fetch join** (1 query JOIN) và **batch fetching** (1 query parent + ceil(N/batchSize) query IN). Fetch join phù hợp trang chi tiết (ít parent, cần đầy đủ dữ liệu); batch fetching phù hợp danh sách lớn (nhiều parent, kiểm soát số query). Bài tập dưới đây triển khai loadOrdersWithItems(strategy) nhận tham số "join" hoặc "batch" và repository đếm query để kiểm chứng.
 
### N+1: vì sao 1 query parent lại sinh ra hàng trăm query child
Khi association là LAZY (mặc định @OneToMany), Hibernate không đọc collection lúc load parent. Field collection chứa một **persistent collection** (PersistentBag) chưa có phần tử. Lần đầu gọi order.getLines().size(), collection nhờ Session chạy SELECT * FROM order_line WHERE order_id = ?.
 
~~~java
List<Order> orders = orderRepo.findAll();        // query 1: SELECT * FROM orders
for (Order o : orders) {
    total += o.getLines().size();                // mỗi vòng: SELECT * FROM order_line WHERE order_id = ?
}
~~~
80 order → 81 query. Round-trip 1ms/query → 80ms chỉ cho DB, cộng connection pool tranh chấp → response chậm từ 50ms lên 150ms. Test 1 order chỉ thấy 2 query nên N+1 thường lọt review.
 
### Giải pháp 1: Fetch join — 1 query
~~~java
@Query("SELECT o FROM Order o JOIN FETCH o.lines WHERE o.status = :s")
List<Order> findWithLines(@Param("s") String status);
~~~
JOIN trả 1 dòng cho mỗi cặp (order, line): order có 3 lines chiếm 3 dòng. Hibernate 6 tự loại parent trùng (không cần DISTINCT). Ưu: 1 query duy nhất. Nhược: nhân dòng (payload lớn), **không phân trang an toàn khi fetch collection** — Hibernate tải toàn bộ rồi cắt trong RAM (HHH90003004).
 
### Giải pháp 2: Batch fetching — 1 + ceil(N/batchSize) query
~~~java
@OneToMany(fetch = FetchType.LAZY)
@BatchSize(size = 50)
List<Line> lines;
~~~
Hoặc cấu hình spring.jpa.properties.hibernate.default_batch_fetch_size=50. Khi chạm vào lines của order đầu tiên, Hibernate gom id của các order đang chờ trong persistence context, tải bằng WHERE order_id IN (...) kích thước ≤ batchSize. 80 order, batchSize=50 → 1 query parent + 2 query IN = 3 query.
 
### So sánh nhanh
| Tiêu chí | Fetch join | Batch fetching |
|---|---|---|
| Số query | 1 | 1 + ceil(N/batchSize) |
| Payload | Nhân dòng (parent lặp theo child) | Tách biệt, gọn hơn |
| Phân trang | Không an toàn với collection (HHH90003004) | An toàn — chỉ phân trang parent |
| Phù hợp | Trang chi tiết (1–20 parent) | Danh sách lớn (100+ parent) |
| Sửa code | Thêm query JPQL / EntityGraph | Chỉ thêm @BatchSize hoặc config |
 
### Bẫy phân trang fetch join collection
JOIN FETCH o.lines + Pageable → Hibernate KHÔNG đưa LIMIT xuống SQL, tải **toàn bộ** kết quả vào RAM rồi cắt trang, cảnh báo HHH90003004. Bảng 1 triệu order gây OOM. Bật hibernate.query.fail_on_pagination_over_collection_fetch=true để biến cảnh báo thành exception khi test.
 
Cách đúng: **phân trang chỉ trên parent** (query 1 lấy 20 order), rồi tải lines cho 20 id đó (fetch join WHERE o.id IN :ids hoặc batch fetching).
 
### Ví dụ đời thực: API danh sách đơn hàng 5000 đơn
Team có endpoint GET /orders trả 5000 đơn hàng kèm lines. QA test 10 đơn: 60ms. Production 5000 đơn, mỗi đơn 3 lines → N+1 = 5001 query → 5s response.
 
- Lần 1: Thêm @EntityGraph(attributePaths = "lines") → 1 query JOIN, nhưng payload 15.000 dòng, response 2s (vẫn chậm do payload lớn).
- Lần 2: Chuyển sang batch fetching @BatchSize(size = 100) → 1 query parent + 50 query IN (5000/100) = 51 query, response 180ms. Payload gọn, connection pool ít tranh chấp hơn.
- Kết luận: Danh sách lớn → batch fetching thắng fetch join.
 
### Trả lời mẫu khi phỏng vấn
"N+1 là 1 query parent + N query child khi duyệt collection lazy. Hai giải pháp chính: fetch join (1 query JOIN) và batch fetching (1 + ceil(N/batchSize) query IN). Fetch join nhân dòng, payload lớn, không phân trang an toàn — dùng cho detail ít parent. Batch fetching tách query, kiểm soát số query bằng batchSize, phân trang an toàn — dùng cho list lớn. Bẫy: fetch join + Pageable gây OOM (HHH90003004), phải tách query. Đừng bao giờ nói 'đổi sang EAGER'."
 
### Liên hệ phỏng vấn
1. "Fetch join vs batch fetching — chọn cái nào khi nào?" — Fetch join cho detail (ít parent, cần đầy đủ), batch fetching cho list (nhiều parent, kiểm soát số query, phân trang an toàn).
2. "Fetch join collection + Pageable xảy ra gì?" — Hibernate tải toàn bộ vào RAM, cắt trang, cảnh báo HHH90003004, nguy hiểm OOM. Phải phân trang parent rồi fetch child.
3. "Batch fetching hoạt động như thế nào?" — Khi chạm collection entity đầu tiên, Hibernate gom id các entity cùng loại trong persistence context, tải theo lô WHERE ... IN (...) kích thước ≤ batchSize.
4. "Khi nào batch fetching vẫn nhiều query?" — N rất lớn (10.000) với batchSize nhỏ (20) → 500 query IN. Tăng batchSize (500–1000) nhưng chú ý giới hạn tham số IN của DB (Oracle 1000, SQL Server ~2100).
 
> Senior tip: Đừng chỉ nói "giảm N+1". Hãy nêu: fetch join 1 query nhưng nhân dòng, batch fetching 1 + N/batch query nhưng tách payload. Với list 5000 đơn, fetch join payload 15k dòng chậm hơn 50 query IN gọn nhẹ. Luôn đo: số query, payload (bytes), heap, thời gian DB. Batch fetching là default an toàn cho list; fetch join dành cho detail. Nếu dùng fetch join cho list, PHẢI tách phân trang parent + fetch child, không được dùng Pageable trực tiếp.
 
---
 
### Bài tập: loadOrdersWithItems(strategy) — fetch join (1 query) hoặc batch fetching (1 + ceil(N/batch))`
,exercises:[{title:'loadOrdersWithItems: fetch join hoặc batch fetching với repo đếm query',prompt:`Mô phỏng repository có hai chiến lược tải order kèm lines:
- FETCH_JOIN: 1 query JOIN (trả về list OrderLineRaw gồm orderId, lineId, sku), sau đó nhóm trong RAM.
- BATCH: 1 query orders + ceil(N/batchSize) query lines bằng IN (giả lập batch fetching).
 
Yêu cầu cài OrderService.loadOrdersWithItems(strategy, batchSize):
- strategy là enum Strategy { FETCH_JOIN, BATCH }.
- batchSize chỉ dùng khi strategy = BATCH (mặc định 50).
- Trả về Map<Long, List<String>> orderId → danh sách sku, theo thứ tự order.
- Order không có line vẫn có entry với list rỗng.
- Repo cung cấp orders() (dem a), linesJoin() (dem b), linesBatch(ids) (dem c).
- Kiểm tra: FETCH_JOIN → a=1, b=1, c=0; BATCH → a=1, b=0, c=ceil(N/batchSize).
- Không gọi lines trong vòng lặp.`,starter:`enum Strategy { FETCH_JOIN, BATCH }
record Order(long id){}
record LineRaw(long orderId,long lineId,String sku){}
record Line(long orderId,String sku){}
class Repo {
    int a=0,b=0,c=0; List<Long> lastBatchIds;
    List<Order> orders(){ a++; return List.of(new Order(1),new Order(2),new Order(3),new Order(4),new Order(5),new Order(6),new Order(7),new Order(8),new Order(9),new Order(10)); }
    List<LineRaw> linesJoin(){ b++; return List.of(
        new LineRaw(1,10,"A"), new LineRaw(1,11,"B"),
        new LineRaw(3,12,"C"), new LineRaw(3,13,"D"),
        new LineRaw(5,14,"E"), new LineRaw(6,15,"F"),
        new LineRaw(7,16,"G"), new LineRaw(7,17,"H"),
        new LineRaw(9,18,"I"), new LineRaw(10,19,"J")
    ); }
    List<Line> linesBatch(Set<Long> ids){ c++; lastBatchIds=new ArrayList<>(ids); return List.of(
        new Line(1,"A"), new Line(1,"B"),
        new Line(3,"C"), new Line(3,"D"),
        new Line(5,"E"), new Line(6,"F"),
        new Line(7,"G"), new Line(7,"H"),
        new Line(9,"I"), new Line(10,"J")
    ); }
}
class OrderService {
    Repo r; int batchSize=50;
    OrderService(Repo r, int batchSize){ this.r=r; this.batchSize=batchSize; }
    Map<Long,List<String>> loadOrdersWithItems(Strategy s){ throw new UnsupportedOperationException("TODO"); }
}`,tests:`public class Main {
    static int passed=0,total=0;
    static void check(String name,boolean ok,String detail){ total++; if(ok){passed++;System.out.println("PASS "+name);}else System.out.println("FAIL "+name+": "+detail); }
    public static void main(String[] args){
        Repo r1=new Repo();
        Map<Long,List<String>> m1=new OrderService(r1,50).loadOrdersWithItems(Strategy.FETCH_JOIN);
        check("FETCH_JOIN: exactly 2 queries", r1.a==1 && r1.b==1 && r1.c==0, "a="+r1.a+", b="+r1.b+", c="+r1.c);
        check("FETCH_JOIN: all 10 orders present", m1.size()==10, "size="+m1.size());
        check("FETCH_JOIN: order 1 has 2 skus", List.of("A","B").equals(m1.get(1L)), "order1="+m1.get(1L));
        check("FETCH_JOIN: order 2 empty but present", m1.get(2L)!=null && m1.get(2L).isEmpty(), "order2="+m1.get(2L));
        check("FETCH_JOIN: order 3 has 2 skus", List.of("C","D").equals(m1.get(3L)), "order3="+m1.get(3L));
        check("FETCH_JOIN: order 10 has 1 sku", List.of("J").equals(m1.get(10L)), "order10="+m1.get(10L));
        check("FETCH_JOIN: order preserved", List.of(1L,2L,3L,4L,5L,6L,7L,8L,9L,10L).equals(new ArrayList<>(m1.keySet())), "keys="+m1.keySet());
        
        Repo r2=new Repo();
        Map<Long,List<String>> m2=new OrderService(r2,3).loadOrdersWithItems(Strategy.BATCH);
        check("BATCH: 1 orders + 4 batches", r2.a==1 && r2.b==0 && r2.c==4, "a="+r2.a+", b="+r2.b+", c="+r2.c);
        check("BATCH: all 10 orders present", m2.size()==10, "size="+m2.size());
        check("BATCH: order 1 has 2 skus", List.of("A","B").equals(m2.get(1L)), "order1="+m2.get(1L));
        check("BATCH: order 2 empty but present", m2.get(2L)!=null && m2.get(2L).isEmpty(), "order2="+m2.get(2L));
        check("BATCH: last batch size <= batchSize", r2.lastBatchIds!=null && r2.lastBatchIds.size()<=3, "lastBatch="+r2.lastBatchIds);
        
        Repo r3=new Repo();
        Map<Long,List<String>> m3=new OrderService(r3,5).loadOrdersWithItems(Strategy.BATCH);
        check("BATCH size 5: 2 batches", r3.a==1 && r3.b==0 && r3.c==2, "a="+r3.a+", b="+r3.b+", c="+r3.c);
        
        Repo empty=new Repo(){ List<Order> orders(){ a++; return List.of(); } };
        Map<Long,List<String>> me=new OrderService(empty,50).loadOrdersWithItems(Strategy.FETCH_JOIN);
        check("empty: FETCH_JOIN no lines query", me.isEmpty() && empty.b==0, "b="+empty.b);
        Map<Long,List<String>> me2=new OrderService(empty,50).loadOrdersWithItems(Strategy.BATCH);
        check("empty: BATCH no lines query", me2.isEmpty() && empty.c==0, "c="+empty.c);
        
        System.out.println("RESULT "+passed+"/"+total);
    }
}`,reference:`enum Strategy { FETCH_JOIN, BATCH }
record Order(long id){}
record LineRaw(long orderId,long lineId,String sku){}
record Line(long orderId,String sku){}
class Repo {
    int a=0,b=0,c=0; List<Long> lastBatchIds;
    List<Order> orders(){ a++; return List.of(new Order(1),new Order(2),new Order(3),new Order(4),new Order(5),new Order(6),new Order(7),new Order(8),new Order(9),new Order(10)); }
    List<LineRaw> linesJoin(){ b++; return List.of(
        new LineRaw(1,10,"A"), new LineRaw(1,11,"B"),
        new LineRaw(3,12,"C"), new LineRaw(3,13,"D"),
        new LineRaw(5,14,"E"), new LineRaw(6,15,"F"),
        new LineRaw(7,16,"G"), new LineRaw(7,17,"H"),
        new LineRaw(9,18,"I"), new LineRaw(10,19,"J")
    ); }
    List<Line> linesBatch(Set<Long> ids){ c++; lastBatchIds=new ArrayList<>(ids); return List.of(
        new Line(1,"A"), new Line(1,"B"),
        new Line(3,"C"), new Line(3,"D"),
        new Line(5,"E"), new Line(6,"F"),
        new Line(7,"G"), new Line(7,"H"),
        new Line(9,"I"), new Line(10,"J")
    ); }
}
class OrderService {
    Repo r; int batchSize=50;
    OrderService(Repo r, int batchSize){ this.r=r; this.batchSize=batchSize; }
    Map<Long,List<String>> loadOrdersWithItems(Strategy s){
        List<Order> orders=r.orders();                                    // query 1
        Map<Long,List<String>> out=new LinkedHashMap<>();
        for(Order o:orders)out.put(o.id(),new ArrayList<>());
        if(out.isEmpty())return out;
        
        if(s==Strategy.FETCH_JOIN){
            for(LineRaw l:r.linesJoin())out.get(l.orderId()).add(l.sku()); // query 2: JOIN
        }else{
            List<Long> ids=new ArrayList<>(out.keySet());                 // BATCH: chia lo
            for(int i=0;i<ids.size();i+=batchSize){
                int end=Math.min(i+batchSize,ids.size());
                Set<Long> batch=new HashSet<>(ids.subList(i,end));
                for(Line l:r.linesBatch(batch))if(batch.contains(l.orderId()))out.get(l.orderId()).add(l.sku());
            }
        }
        return out;
    }
}`,hints:['Tạo entry (list rỗng) cho TẤT CẢ order TRƯỚC khi nạp line — order không có line vẫn xuất hiện.','FETCH_JOIN: gọi linesJoin() MỘT LẦN, nhóm theo orderId trong RAM.','BATCH: gom ids, chia lô kích thước batchSize, gọi linesBatch(batch) cho từng lô.','Kiểm tra out.isEmpty() TRƯỚC khi gọi lines — IN rỗng là SQL không hợp lệ.'],explain:`FETCH_JOIN mô phỏng 1 query JOIN: trả về OrderLineRaw (orderId, lineId, sku) cho tất cả line của tất cả order. Nhóm theo orderId trong RAM → order không có line vẫn có entry (giống LEFT JOIN). Tổng 2 query (orders + linesJoin).
 
BATCH mô phỏng batch fetching của Hibernate: query 1 lấy orders, sau đó chia tập orderId thành các lô kích thước batchSize, mỗi lô gọi linesBatch(ids) → 1 query IN. 10 order, batchSize=3 → ceil(10/3)=4 lô → 1 + 4 = 5 query. Batch fetching thật của Hibernate cũng làm y chang: gom id trong persistence context, chia lô, query IN.
 
Lỗi hay gặp:
- Gọi linesBatch(Set.of(id)) trong vòng lặp → quay lại N+1.
- Quên tạo entry rỗng cho order trước → order không có line bị mất khỏi map.
- Không check empty trước khi gọi linesBatch → IN () rỗng lỗi SQL.
- FETCH_JOIN dùng linesBatch hoặc ngược lại → đếm query sai.`,}],check:[{q:'Fetch join collection + Pageable (phân trang 20 order/trang). Hibernate 6 xử lý thế nào?',options:['Tải toàn bộ kết quả rồi cắt trang trong RAM, chỉ in cảnh báo (trừ khi bật fail_on_pagination_over_collection_fetch)','Đưa LIMIT 20 xuống SQL và luôn trả đúng 20 order đầy đủ lines','Tự tách thành hai query: phân trang order rồi tải lines','Ném lỗi biên dịch JPQL'],answer:0,explain:`JOIN nhân dòng theo số line, nên LIMIT ở SQL sẽ cắt giữa collection. Hibernate vì vậy phân trang trong RAM và cảnh báo HHH90003004, rất nguy hiểm với bảng lớn. Nó không tự tách thành hai query (đó là việc bạn phải làm), và JPQL vẫn hợp lệ nên không có lỗi biên dịch.`},{q:'Batch fetching với batchSize=50, load 120 order rồi duyệt lines. Khoảng bao nhiêu query?',options:['1','121','2','Khoảng 4: 1 query order + 3 query lines IN'],answer:3,explain:`Batch fetching gom tối đa 50 id mỗi lô: 120 order cần 3 lô (50+50+20) → 3 query IN cho lines, cộng 1 query order = 4 query. Không còn tăng theo từng order.`},{q:'Tại sao fetch join không phù hợp danh sách lớn (5000 order, 3 lines/order)?',options:['Vì fetch join không hỗ trợ collection','Vì payload 15.000 dòng nhân dòng, chậm hơn nhiều query IN gọn nhẹ','Vì Hibernate không cho phép fetch join nhiều order','Vì fetch join chỉ dùng được cho to-one'],answer:1,explain:`Fetch join nhân dòng: 5000 order × 3 lines = 15.000 dòng result set. Payload lớn, tốn network, heap, thời gian parse. Batch fetching: 1 query order (5000 dòng) + ceil(5000/batchSize) query IN (mỗi query vài trăm dòng) → payload gọn, song song hóa tốt hơn.`},{q:'Khi dùng batch fetching, giới hạn tham số IN của database cần lưu ý gì?',options:['Không có giới hạn','Oracle 1000, SQL Server ~2100, PostgreSQL không giới hạn nhưng hiệu năng giảm','Chỉ MySQL có giới hạn','Giới hạn là 100 cho mọi DB'],answer:1,explain:`Oracle cứng 1000 tham số cho IN. SQL Server ~2100. PostgreSQL không cứng nhưng query quá dài chậm. Khi batchSize lớn (500–1000) cần chia lô thủ công hoặc dùng temp table / CTE. Hibernate batch fetching tự chia lô theo batchSize nên an toàn miễn batchSize ≤ 1000.`}],related:['jpa-002','jpa-012','jpa-015'],tags:['N+1','fetch join','batch fetching','@BatchSize','query counting']
},
{
  id:'lesson-jpa-017',track:'jpa',order:17,title:'Persistence context và dirty checking: import theo chunk, flush rồi clear',level:'senior',minutes:30,
  goals:['Giải thích vì sao transaction dài với nhiều entity làm persistence context phình to (RAM, snapshot) và flush chậm','Hiểu flush gửi SQL tích lũy xuống DB trong transaction, clear giải phóng identity map và snapshot','Mô phỏng import theo chunk: persist → flush → clear, không mất thay đổi và không phình RAM','Phân biệt flush, clear và commit; biết entity thành detached sau clear và phải load lại nếu muốn sửa'],
  body:`### Hiểu nhanh: persistence context là "bàn làm việc" phình to theo số entity
Persistence context (EntityManager của JPA, Session của Hibernate) là vùng nhớ chứa các entity mà Hibernate đang **quản lý (managed)**. Trong một transaction Spring (đánh dấu bằng {{@Transactional}}), mọi entity load ra đều nằm trên "bàn" này, kèm một **snapshot** (bản sao giá trị lúc đọc) để dirty checking so sánh lúc flush. Vấn đề: nếu bạn import 500.000 dòng trong một transaction, bàn làm việc chứa 500.000 entity + 500.000 snapshot → heap phình, mỗi flush duyệt toàn bộ → chậm, dễ OOM (hết bộ nhớ heap). Cách làm đúng: chia **chunk** (ví dụ 500 entity), mỗi chunk persist xong gọi {{flush()}} (gửi SQL tích lũy xuống DB) rồi {{clear()}} (dọn bàn làm việc, mọi entity thành detached).

### Vì sao flush rồi clear, theo thứ tự đó
{{flush()}} gửi các câu INSERT/UPDATE đang chờ xuống database **trong transaction hiện tại** (chưa commit, vẫn rollback được). {{clear()}} xóa toàn bộ persistence context: identity map và snapshot. Nếu clear trước flush, các thay đổi chưa gửi sẽ **mất** vì không còn ai theo dõi entity đó nữa. Vì vậy thứ tự bắt buộc là: persist → flush → clear.

### Cơ chế từng bước
1. {{persist(entity mới)}}: Hibernate thêm entity vào identity map, đánh dấu là new (chưa có snapshot vì chưa có trong DB).
2. {{flush()}}: duyệt identity map, entity nào là new → sinh INSERT; entity managed có field khác snapshot → sinh UPDATE. Sau flush, cập nhật snapshot, entity new trở thành managed "đã đồng bộ".
3. {{clear()}}: xóa identity map + snapshot. Mọi entity bạn đang giữ trong biến trở thành detached; setter sau đó không sinh SQL.
4. Lặp lại chunk tiếp theo.

### Ví dụ số liệu
Import 10.000 entity, chunk 1.000: 10 lần flush, mỗi flush 1.000 INSERT → 10.000 INSERT. Persistence context mỗi lúc chỉ giữ 1.000 entity + snapshot → heap ổn định. Nếu không chunk: 1 flush cuối với 10.000 entity → heap lớn gấp 10 lần, flush chậm vì duyệt 10.000 entity một lượt.

### Lỗi hay gặp
- clear trước flush → mất INSERT/UPDATE chưa gửi.
- flush trước clear nhưng quên clear → persistence context vẫn phình.
- Sau clear, sửa entity cũ rồi commit → không có UPDATE (đã detached).
- Đọc lại entity sau clear: phải load lại từ DB, không dùng object cũ.

### Liên hệ phỏng vấn
"Vì sao import lớn phải chia chunk và flush rồi clear?" Trả lời: persistence context giữ entity + snapshot, phình to theo số entity → heap và thời gian flush tăng tuyến tính. Chia chunk giữ context nhỏ; flush trước clear để gửi SQL tích lũy trước khi giải phóng. Sau clear entity thành detached, muốn sửa phải load lại. Dùng {{@Transactional(readOnly = true)}} cho phần chỉ đọc.`,
  exercises:[{title:'ChunkImporter: persist, flush, clear, load lại từ DB',prompt:`Cài {{ChunkImporter}} mô phỏng persistence context khi import theo chunk. Entity {{Row}} có {{id}} và {{name}}. DB là map id → name.
- {{persist(id, name)}}: tạo Row mới, thêm vào managed map. Entity mới **chưa có snapshot** (chưa có trong DB).
- {{load(id)}}: nếu managed map đã có thì trả về **cùng object** đó; nếu chưa thì tạo Row từ DB (map {{db}}), thêm vào managed map, lưu snapshot, đánh dấu đã INSERT.
- {{flush()}}: duyệt managed theo thứ tự load. Entity chưa có snapshot → sinh {{INSERT INTO row(id,name) VALUES(...)}} và cập nhật db + snapshot. Entity có snapshot mà name khác → sinh {{UPDATE row SET name='...' WHERE id=...}} và cập nhật db + snapshot. Trả về danh sách câu SQL.
- {{clear()}}: xóa managed map và snapshot (entity thành detached).
- {{commit()}}: clear rồi xóa tập đã-INSERT (mọi thứ đã bền).`,
  starter:`class Row {long id;String name;Row(long i,String n){id=i;name=n;}}
class ChunkImporter {
    Map<Long,String> db=new HashMap<>();
    Map<Long,Row> managed=new LinkedHashMap<>();
    Map<Long,String> snapshot=new HashMap<>();
    Set<Long> inserted=new HashSet<>();
    void persist(long id,String name){throw new UnsupportedOperationException("TODO");}
    Row load(long id){throw new UnsupportedOperationException("TODO");}
    List<String> flush(){throw new UnsupportedOperationException("TODO");}
    void clear(){throw new UnsupportedOperationException("TODO");}
    void commit(){throw new UnsupportedOperationException("TODO");}
}`,
  tests:`public class Main {
    static int passed=0,total=0;
    static void check(String name,boolean ok,String detail){total++;if(ok){passed++;System.out.println("PASS "+name);}else System.out.println("FAIL "+name+": "+detail);}
    public static void main(String[] args){
        ChunkImporter imp=new ChunkImporter();
        imp.persist(1,"A");imp.persist(2,"B");imp.persist(3,"C");
        List<String> sql1=imp.flush();
        check("flush inserts new entities",sql1.equals(List.of("INSERT INTO row(id,name) VALUES(1,'A')","INSERT INTO row(id,name) VALUES(2,'B')","INSERT INTO row(id,name) VALUES(3,'C')")),"sql="+sql1);
        imp.clear();
        check("clear empties context",imp.managed.isEmpty(),"managed="+imp.managed.size());
        Row r=imp.load(1);
        check("load after clear reads from DB",r.name.equals("A"),"name="+r.name);
        check("load after clear no insert",imp.flush().isEmpty(),"flush="+imp.flush());
        r.name="X";
        List<String> sql2=imp.flush();
        check("update dirty field",sql2.equals(List.of("UPDATE row SET name='X' WHERE id=1")),"sql="+sql2);
        imp.clear();
        check("update persisted",imp.load(1).name.equals("X"),"name="+imp.load(1).name);
        ChunkImporter imp2=new ChunkImporter();
        int totalInsert=0,flushCount=0;
        for(int i=1;i<=5;i++){
            imp2.persist(i,"N"+i);
            if(i%2==0){List<String> s=imp2.flush();flushCount++;totalInsert+=s.size();imp2.clear();}
        }
        List<String> last=imp2.flush();
        check("chunk flush count",flushCount==2 && last.size()==1,"flushCount="+flushCount+", last="+last.size());
        check("chunk total inserts",totalInsert+last.size()==5,"total="+(totalInsert+last.size()));
        imp2.clear();
        check("all rows readable after chunk",imp2.load(1).name.equals("N1")&&imp2.load(5).name.equals("N5"),"loaded");
        imp2.commit();
        check("commit clears context",imp2.managed.isEmpty(),"managed="+imp2.managed.size());
        System.out.println("RESULT "+passed+"/"+total);
    }
}`,
  reference:`class Row {long id;String name;Row(long i,String n){id=i;name=n;}}
class ChunkImporter {
    Map<Long,String> db=new HashMap<>();
    Map<Long,Row> managed=new LinkedHashMap<>();
    Map<Long,String> snapshot=new HashMap<>();
    Set<Long> inserted=new HashSet<>();
    void persist(long id,String name){
        if(managed.containsKey(id)||snapshot.containsKey(id))throw new IllegalArgumentException("not transient");
        managed.put(id,new Row(id,name));
    }
    Row load(long id){
        Row r=managed.get(id);
        if(r!=null)return r;
        r=new Row(id,db.get(id));
        managed.put(id,r);snapshot.put(id,r.name);inserted.add(id);return r;
    }
    List<String> flush(){
        List<String> sql=new ArrayList<>();
        for(Row r:managed.values()){
            String old=snapshot.get(r.id);
            if(old==null){sql.add("INSERT INTO row(id,name) VALUES("+r.id+",'"+r.name+"')");db.put(r.id,r.name);snapshot.put(r.id,r.name);inserted.add(r.id);}
            else if(!Objects.equals(old,r.name)){sql.add("UPDATE row SET name='"+r.name+"' WHERE id="+r.id);db.put(r.id,r.name);snapshot.put(r.id,r.name);}
        }
        return sql;
    }
    void clear(){managed.clear();snapshot.clear();}
    void commit(){clear();inserted.clear();}
}`,
  hints:['persist chỉ thêm vào managed map, KHÔNG thêm snapshot (entity mới chưa có trong DB).','load kiểm tra managed trước; nếu không có thì đọc từ db rồi thêm managed + snapshot + inserted.','flush phân biệt entity mới (snapshot null → INSERT) với entity cũ đổi field (snapshot khác → UPDATE), cập nhật db và snapshot sau mỗi câu.','clear xóa managed và snapshot; commit gọi clear rồi xóa inserted.'],
  explain:`Bài tập buộc bạn tách bạch ba việc: persist (đưa entity mới vào context), flush (sinh SQL và cập nhật DB + snapshot), clear (giải phóng context). Lỗi hay gặp:
- Thêm snapshot ngay khi persist → entity mới bị coi là "đã có trong DB", flush không sinh INSERT.
- clear trước flush → INSERT/UPDATE chưa gửi bị mất.
- Quên cập nhật snapshot sau flush → flush lần sau lặp lại INSERT/UPDATE.
- Sau clear, load lại entity phải đọc từ db (không phải object cũ), nếu không sẽ thấy giá trị cũ.

Ngoài đời, chunk size thường bằng hibernate.jdbc.batch_size (ví dụ 50–100) để batch insert hoạt động, và phải flush trước clear.`,
  }],
  check:[{q:'Thứ tự đúng khi import theo chunk là gì?',options:['persist → clear → flush','persist → flush → clear','clear → persist → flush','flush → persist → clear'],answer:1,explain:`flush gửi SQL tích lũy xuống DB trong transaction; clear giải phóng persistence context. Nếu clear trước flush, entity đã detached nên thay đổi chưa gửi bị mất. Thứ tự bắt buộc: persist → flush → clear.`},{q:'Sau {{clear()}}, entity bạn đang giữ trong biến có còn được Hibernate theo dõi không?',options:['Có, vì vẫn còn trong transaction','Không, nó thành detached; setter không sinh SQL, phải load lại nếu muốn sửa','Có, nếu gọi save()','Tùy cấu hình'],answer:1,explain:`clear xóa identity map và snapshot, mọi entity thành detached. Setter trên detached chỉ đổi RAM, không sinh SQL, không báo lỗi. Muốn sửa phải load lại entity trong context mới.`},{q:'Vì sao import 500.000 dòng trong một transaction dễ OOM?',options:['Vì database từ chối','Vì persistence context giữ 500.000 entity + snapshot, heap phình, flush duyệt toàn bộ','Vì Hibernate không hỗ trợ số lớn','Vì thiếu unique constraint'],answer:1,explain:`Mỗi entity managed tốn RAM cho object và snapshot; mỗi flush duyệt tất cả. 500.000 entity cùng lúc → heap lớn, flush chậm, dễ OOM. Chia chunk + flush + clear giữ context nhỏ.`}],
  related:['jpa-022','jpa-025'],
  tags:['persistence context','dirty checking','chunk','flush','clear']
},
{
  id:'lesson-jpa-018',track:'jpa',order:18,title:'Optimistic locking với @Version: hai transaction xen kẽ, xung đột và retry',level:'senior',minutes:30,
  goals:['Giải thích lost update và vì sao isolation mặc định không chặn được','Hiểu @Version sinh UPDATE ... WHERE version=? và xung đột khi 0 hàng','Mô phỏng hai transaction xen kẽ: A commit trước, B thất bại, B retry đọc version mới','Biết retry đúng: transaction mới, áp dụng lại ý định, giới hạn số lần; khi nào dùng pessimistic lock'],
  body:`### Hiểu nhanh: lost update và @Version
Lost update xảy ra khi hai transaction cùng đọc một bản ghi, cùng sửa trong RAM, rồi ghi đè lẫn nhau: A đọc balance=100, B cũng đọc 100; A ghi 120, B ghi 150 → mất thay đổi của A. {{@Version}} thêm cột version: mỗi entity có version, khi flush Hibernate sinh {{UPDATE ... SET balance=?, version=? WHERE id=? AND version=?}} (version đọc lúc đầu). Nếu transaction khác đã tăng version, câu UPDATE ảnh hưởng 0 hàng → {{OptimisticLockException}}. "Optimistic" vì không giữ lock trong lúc tính toán, chỉ phát hiện xung đột lúc ghi.

### Cơ chế từng bước (hai transaction xen kẽ)
1. A đọc row (version=0, balance=0), giữ snapshot v0.
2. B đọc row (version=0, balance=0), giữ snapshot v0.
3. A sửa balance=100, commit: {{UPDATE WHERE version=0}} → 1 hàng → version=1, balance=100.
4. B sửa balance=200, commit: {{UPDATE WHERE version=0}} → 0 hàng (DB đã v1) → OptimisticLockException.
5. B retry: mở "transaction mới" (đọc lại row v1), áp dụng lại ý định (cộng delta, không ghi lại 200), commit {{WHERE version=1}} → thành công, version=2.

### Retry đúng cách
Retry phải ở lớp ngoài method {{@Transactional}} (transaction cũ đã rollback-only). Mỗi lần thử: đọc version mới, áp dụng lại **ý định** (ví dụ "cộng 50"), giới hạn 3 lần, backoff nhỏ khi tải cao. Không retry vô hạn (khuếch đại tải khi tranh chấp). Nếu xung đột do người dùng sửa dữ liệu khác (giá mới), trả 409 cho người dùng xem lại thay vì retry mù.

### Bẫy production
- Bulk JPQL {{UPDATE}} không tự tăng version → phải {{SET version = version + 1}} hoặc HQL {{UPDATE VERSIONED}}.
- {{@Version}} chỉ bảo vệ từng hàng, không bảo vệ ràng buộc nhiều hàng.
- Hàng nóng (bộ đếm mọi request) → optimistic liên tục fail, dùng UPDATE nguyên tử {{SET stock = stock - 1 WHERE stock > 0}} hoặc pessimistic lock.
- Retry trong cùng transaction là sai.

### Ví dụ đời thực: hai nhân viên cùng sửa đơn hàng
Hệ thống bán vé có 30.000 lượt xem/ngày, 5% chốt đơn. Một nhân viên mở đơn 42 (version=7) lúc 9:00, người khác cũng mở đơn 42 lúc 9:01 (vẫn version=7 vì chưa ai lưu). Người thứ nhất đổi địa chỉ giao, lưu lúc 9:05 → version=8. Người thứ hai đổi ghi chú, lưu lúc 9:06 với version=7 → UPDATE WHERE version=7 ảnh hưởng 0 hàng → ObjectOptimisticLockingFailureException. API trả 409 kèm version=8; giao diện báo "Đơn vừa được người khác cập nhật, tải lại?". Người thứ hai tải lại, thấy địa chỉ mới, chỉ đổi ghi chú, lưu thành công (version=9). Kết quả: không mất thay đổi, tỷ lệ 409 dưới 1% và được ghi log để phát hiện UI cache quá lâu.

### So sánh optimistic và pessimistic lock
| Tiêu chí | Optimistic (@Version) | Pessimistic (SELECT FOR UPDATE) |
|---|---|---|
| Thời điểm phát hiện xung đột | Lúc ghi (flush) | Lúc đọc (giữ lock ngay) |
| Giữ lock trong DB | Không | Có, suốt transaction |
| Phù hợp | Đọc nhiều ghi ít, form mở lâu, xung đột hiếm | Tranh chấp cao trên ít hàng nóng, đoạn xử lý ngắn |
| Rủi ro | Phải retry hoặc trả 409 | Chờ, timeout, deadlock |
| Ví dụ | Sửa hồ sơ khách hàng, đơn hàng | Trừ tồn kho, đặt ghế, bộ đếm |

### Liên hệ phỏng vấn
"Lost update là gì, @Version ngăn thế nào, retry ra sao?" Trả lời: hai transaction đọc cùng version, ghi đè nhau; @Version thêm {{WHERE version=?}} vào UPDATE, 0 hàng → exception. Retry: transaction mới, đọc version mới, áp dụng lại ý định, giới hạn 3 lần. Pessimistic lock (SELECT FOR UPDATE) khi tranh chấp cao trên hàng nóng, đoạn xử lý ngắn.`,
  exercises:[{title:'Hai transaction xen kẽ: version check, xung đột và retry',prompt:`Mô phỏng optimistic locking. {{VersionedRow}} có {{balance}} và {{version}}.
- {{update(expected, newBalance)}}: nếu {{version}} hiện tại khác {{expected}} thì trả {{false}} và **không** đổi gì; nếu khớp thì đặt balance=newBalance, tăng version thêm 1, trả {{true}} (giống UPDATE ... WHERE version = ?).
- {{Tx}}: {{read(row)}} đọc balance và version hiện tại vào object; {{commit(row)}} gọi row.update(version, balance).
- {{Service.applyDelta(row, delta)}}: thử tối đa **3 lần**; mỗi lần tạo Tx mới, read row, cộng delta vào balance, commit. Thành công thì dừng. Sau 3 lần thất bại ném {{IllegalStateException}}.`,
  starter:`class VersionedRow {long balance;int version;
    boolean update(int expected,long newBalance){throw new UnsupportedOperationException("TODO");}
}
class Tx {long balance;int version;
    void read(VersionedRow r){throw new UnsupportedOperationException("TODO");}
    boolean commit(VersionedRow r){throw new UnsupportedOperationException("TODO");}
}
class Service {
    boolean applyDelta(VersionedRow row,long delta){throw new UnsupportedOperationException("TODO");}
}`,
  tests:`public class Main {
    static int passed=0,total=0;
    static void check(String name,boolean ok,String detail){total++;if(ok){passed++;System.out.println("PASS "+name);}else System.out.println("FAIL "+name+": "+detail);}
    public static void main(String[] args){
        VersionedRow row=new VersionedRow();
        Tx a=new Tx();a.read(row);
        Tx b=new Tx();b.read(row);
        a.balance=100;
        check("A commits first",a.commit(row),"A commit failed");
        check("version bumped to 1",row.version==1 && row.balance==100,"v="+row.version+", bal="+row.balance);
        b.balance=200;
        check("B stale commit fails",!b.commit(row),"B commit should fail");
        check("DB unchanged after failed B",row.version==1 && row.balance==100,"v="+row.version+", bal="+row.balance);
        Tx b2=new Tx();b2.read(row);
        b2.balance=300;
        check("B retry succeeds",b2.commit(row),"retry commit failed");
        check("final state v2 bal 300",row.version==2 && row.balance==300,"v="+row.version+", bal="+row.balance);
        VersionedRow row2=new VersionedRow();
        Service svc=new Service();
        boolean ok=svc.applyDelta(row2,50);
        check("service applies delta",ok && row2.balance==50 && row2.version==1,"ok="+ok+", v="+row2.version+", bal="+row2.balance);
        class FlakyRow extends VersionedRow {int calls;
            boolean update(int expected,long newBal){if(calls++==0){version++;return false;}return super.update(expected,newBal);}
        }
        FlakyRow flaky=new FlakyRow();
        boolean ok2=svc.applyDelta(flaky,10);
        check("service retries after conflict",ok2 && flaky.balance==10 && flaky.version==2 && flaky.calls==2,"ok="+ok2+", v="+flaky.version+", calls="+flaky.calls);
        class BusyRow extends VersionedRow {int attempts;
            boolean update(int expected,long newBal){attempts++;return false;}
        }
        BusyRow busy=new BusyRow();
        boolean thrown=false;
        try{svc.applyDelta(busy,5);}catch(IllegalStateException e){thrown=true;}
        check("gives up after 3 attempts",thrown && busy.attempts==3,"thrown="+thrown+", attempts="+busy.attempts);
        System.out.println("RESULT "+passed+"/"+total);
    }
}`,
  reference:`class VersionedRow {long balance;int version;
    boolean update(int expected,long newBalance){
        if(version!=expected)return false;
        balance=newBalance;version++;return true;
    }
}
class Tx {long balance;int version;
    void read(VersionedRow r){balance=r.balance;version=r.version;}
    boolean commit(VersionedRow r){return r.update(version,balance);}
}
class Service {
    boolean applyDelta(VersionedRow row,long delta){
        for(int i=0;i<3;i++){
            Tx tx=new Tx();tx.read(row);
            tx.balance=tx.balance+delta;
            if(tx.commit(row))return true;
        }
        throw new IllegalStateException("conflict after 3 attempts");
    }
}`,
  hints:['update so version truoc; khong khop thi return false ngay, khong doi balance/version.','Tx.read doc ca balance va version; Tx.commit goi update(version, balance).','applyDelta: moi lan thu tao Tx moi, read lai row (version moi), cong delta vao balance, commit; het 3 lan thi throw IllegalStateException.'],
  explain:`Bài tập tách bạch ba bước mà optimistic locking làm ở tầng database: đọc state (balance + version), sửa trong RAM (cộng delta), ghi có điều kiện version. Lỗi hay gặp:
- Đọc version một lần trước vòng lặp → sau xung đột, lần thử sau vẫn dùng version cũ nên fail mãi. Test FlakyRow bắt đúng lỗi này.
- Ghi lại kết quả cũ (200) thay vì áp dụng lại ý định (cộng delta) → sai nghiệp vụ.
- Retry trong cùng transaction → transaction đã rollback-only, không dùng tiếp được.

Ở ứng dụng thật, mỗi lần thử là một transaction mới (đọc entity mới từ DB), vòng retry nằm ngoài method @Transactional, giới hạn 3 lần có backoff.`,
  }],
  check:[{q:'Hai transaction cùng đọc version=5. A commit thành công (version=6). B commit với version=5. Điều gì xảy ra?',options:['B thành công vì sửa field khác','B bị OptimisticLockException vì UPDATE ... WHERE version=5 ảnh hưởng 0 hàng','B tự động retry','B ghi đè A'],answer:1,explain:`@Version thêm điều kiện WHERE version=? vào UPDATE. Khi A đã tăng version lên 6, câu UPDATE của B với version=5 không khớp hàng nào → 0 row affected → Hibernate ném OptimisticLockException. Không phân biệt field nào đổi: version là điều kiện chung cho cả hàng.`},{q:'Retry sau OptimisticLockException đúng cách là gì?',options:['Gửi lại UPDATE với version cũ','Mở transaction mới, đọc entity (version mới), áp dụng lại ý định, giới hạn số lần','Xóa cột version','Bắt exception rồi tiếp tục trong cùng transaction'],answer:1,explain:`Version cũ chắc chắn fail. Transaction hiện tại đã rollback-only nên không thể tiếp tục. Phải mở transaction mới, đọc state mới, áp dụng lại ý định (ví dụ cộng delta), có giới hạn (3 lần) và backoff. Retry vô hạn khuếch đại tải khi tranh chấp.`},{q:'Khi nào pessimistic lock (SELECT ... FOR UPDATE) hợp hơn @Version?',options:['Xung đột cực hiếm','Tranh chấp cao trên ít hàng nóng, đoạn xử lý ngắn','Người dùng mở form sửa 10 phút','Muốn tránh hoàn toàn deadlock'],answer:1,explain:`Tranh chấp cao trên hàng nóng làm optimistic liên tục fail và retry; giữ lock ngắn hiệu quả hơn. Form mở 10 phút mà giữ lock DB thì chặn người khác suốt thời gian đó → optimistic hợp hơn. Xung đột hiếm cũng là đất của optimistic. Pessimistic lock vẫn có thể deadlock chứ không tránh được.`}],
  related:['jpa-024','jpa-022'],
  tags:['optimistic locking','@Version','lost update','retry','pessimistic lock']
},
{
  id:'lesson-jpa-019',track:'jpa',order:19,title:'Dirty checking theo field: snapshot và UPDATE chỉ cột đã đổi',level:'senior',minutes:30,
  goals:['Hiểu Hibernate so sánh entity với snapshot để biết field nào đổi','Biết @DynamicUpdate sinh UPDATE chỉ các cột đổi và khi nên dùng','Mô phỏng persistence context theo dõi field thay đổi và sinh UPDATE chỉ những cột đổi','Biết chi phí dirty checking và @DynamicUpdate khi entity có nhiều cột'],
  body:`**Tóm tắt:** Dirty checking là cơ chế Hibernate tự phát hiện entity nào đã thay đổi: lúc load entity, Hibernate lưu **snapshot** (bản sao giá trị từng property). Khi flush, nó so sánh entity hiện tại với snapshot theo từng property; property nào khác thì đưa vào câu UPDATE. Mặc định Hibernate sinh UPDATE chứa **tất cả cột** để câu SQL cố định (cache được prepared statement). {{@DynamicUpdate}} bật thì sinh UPDATE chỉ các cột đã đổi, câu SQL thay đổi theo tập cột — phù hợp entity nhiều cột (30–50+) mà thường chỉ đổi 1–2 cột.

### Cơ chế từng bước: từ load đến UPDATE
1. **Load entity**: Hibernate SELECT và tạo **snapshot** — mảng giá trị property lúc đọc (String, int, Long...), **không phải tham chiếu** tới object entity. Nếu snapshot trỏ tới cùng object, setter đổi object thì snapshot cũng đổi theo, dirty checking sẽ không bao giờ phát hiện thay đổi.
2. **Setter thay đổi field**: Chỉ sửa object Java trong RAM, **không chạy SQL**. Snapshot vẫn giữ giá trị cũ.
3. **Flush**: Hibernate duyệt identity map, so từng property của entity managed với snapshot. Property nào khác → đánh dấu dirty, thu vào tập changed properties.
4. **Sinh UPDATE**:
   - Mặc định: UPDATE chứa **tất cả cột** của entity (kể cả cột không đổi). Lợi: câu SQL cố định → JDBC/DB tái dùng prepared statement (statement cache). Tốn: payload lớn hơn, DB ghi cột không đổi (kích hoạt trigger, cập nhật index).
   - Với {{@DynamicUpdate}}: chỉ các cột trong tập changed properties. Lợi: giảm I/O, giảm lock duration, tốt cho bảng có trigger/index nhạy cảm. Cái giá: câu SQL thay đổi mỗi lần → giảm cơ hội tái dùng prepared statement; Hibernate vẫn phải so snapshot toàn bộ để tìm cột dirty.
5. **Sau flush**: Hibernate ghi đè snapshot bằng trạng thái hiện tại. Nếu quên bước này, flush lần sau sẽ lặp lại UPDATE.

### Khi nào nên dùng @DynamicUpdate (và khi nào không)
| Trường hợp | Khuyến nghị |
|---|---|
| Entity 30–50+ cột, thường chỉ sửa 1–2 cột | **Bật @DynamicUpdate** — giảm payload và I/O đáng kể |
| Bảng có trigger/index trên cột nhạy cảm | **Bật** — tránh kích hoạt trigger/index khi cột không đổi |
| Entity nhỏ (< 10 cột) | **Không bật** — chi phí build SQL động + mất statement cache không bù lại lợi ích |
| Entity sửa nhiều cột cùng lúc | **Không bật** — câu SQL gần như giống mặc định, thêm chi phí build |

> **Lưu ý:** @DynamicUpdate **không tự động bật**; phải khai báo tường minh trên entity. Bytecode enhancement (plugin hibernate-enhance-maven-plugin) là tối ưu khác: chèn code vào setter để đánh dấu field bẩn ngay lúc gán, flush chỉ đọc danh sách field đã đổi thay vì so toàn bộ snapshot. Cần bật trong build; đừng giả định project đã có.

### Ví dụ đời thực: bảng hồ sơ khách hàng 45 cột
Hệ thống CRM có entity {{CustomerProfile}} 45 cột (thông tin cá nhân, địa chỉ, sở thích, lịch sử...). Endpoint PATCH {{/profile}} cho phép khách hàng tự cập nhật avatar và nickname (2 cột). Trước khi bật @DynamicUpdate: mỗi lần PATCH sinh UPDATE 45 cột, DB mất 3 ms ghi index/trigger cho 43 cột không đổi; 1000 req/s → 3000 ms/s CPU DB cho việc vô nghĩa. Sau khi bật @DynamicUpdate: UPDATE chỉ 2 cột, CPU DB giảm 85%, p99 latency từ 45 ms xuống 28 ms. Đo bằng {{hibernate.generate_statistics}} và slow query log.

### Lỗi hay gặp
- **Quên @DynamicUpdate**: entity nhiều cột vẫn sinh UPDATE toàn bộ — đo statistics mới phát hiện.
- **Dirty checking chạy trên entity chỉ đọc**: transaction dài import 500k entity, mỗi entity managed tốn RAM snapshot và CPU so sánh lúc flush. Dùng {{@Transactional(readOnly = true)}} cho phần chỉ đọc để Hibernate bỏ snapshot và dirty checking.
- **Bulk JPQL UPDATE**: {{@Modifying @Query("UPDATE Profile p SET p.updated = now()")}} bypass dirty checking, không tăng {{@Version}}, entity managed vẫn giữ giá trị cũ — phải {{clearAutomatically = true}} hoặc tự clear context.
- **Quên cập nhật snapshot sau flush** (khi tự viết persistence context): flush lặp lại UPDATE cho cùng thay đổi.

### Trả lời mẫu khi phỏng vấn
"Dirty checking: Hibernate lưu snapshot giá trị property lúc load. Flush so từng property với snapshot; property khác → đưa vào UPDATE. Mặc định UPDATE tất cả cột để câu SQL cố định (statement cache). @DynamicUpdate sinh UPDATE chỉ cột dirty — phù hợp entity nhiều cột đổi ít (giảm I/O, tránh trigger), chi phí là mất statement cache. Bulk update bypass dirty checking, không tự tăng @Version. Import lớn phải chunk + flush + clear, read-only transaction bỏ snapshot."

> **Senior tip:** Đừng bật @DynamicUpdate cho mọi entity. Chỉ bật khi đã đo (statistics, profiler) thấy lợi. Entity nhỏ thì UPDATE tất cả cột tái dùng prepared statement tốt hơn. Bytecode enhancement giảm chi phí so snapshot nhưng phải bật trong build và test tương thích AOP/JaCoCo. Luôn đo: payload, CPU DB, heap, p99 latency — không chỉ "giảm cột UPDATE".`,
  exercises:[{title:'Mini persistence context: theo dõi field đổi và sinh UPDATE',prompt:`Cài {{MiniContext}} theo dõi entity {{Row}} có id, name, email. snapshot lưu giá trị lúc load. setField(id, field, value) đặt giá trị và đánh dấu field dirty. flush() sinh câu UPDATE chỉ các cột dirty (theo thứ tự name, email), rồi reset dirty và cập nhật snapshot. Nếu không dirty trả về rỗng.`,
  starter:`class Row {long id;String name;String email;Row(long i,String n,String e){id=i;name=n;email=e;}}
class MiniContext {
    Map<Long,Row> entities=new HashMap<>();
    Map<Long,Map<String,String>> snapshot=new HashMap<>();
    Map<Long,Set<String>> dirty=new HashMap<>();
    void load(Row r){throw new UnsupportedOperationException("TODO");}
    void setField(long id,String field,String value){throw new UnsupportedOperationException("TODO");}
    List<String> flush(){throw new UnsupportedOperationException("TODO");}
}`,
  tests:`public class Main {
    static int passed=0,total=0;
    static void check(String name,boolean ok,String detail){total++;if(ok){passed++;System.out.println("PASS "+name);}else System.out.println("FAIL "+name+": "+detail);}
    public static void main(String[] args){
        MiniContext ctx=new MiniContext();
        Row r=new Row(1,"A","a@x");
        ctx.load(r);
        ctx.setField(1,"name","B");
        List<String> sql=ctx.flush();
        check("only changed column",sql.equals(List.of("UPDATE row SET name='B' WHERE id=1")),"sql="+sql);
        check("dirty cleared",ctx.flush().isEmpty(),"second flush should be empty");
        ctx.setField(1,"name","C");ctx.setField(1,"email","c@x");
        List<String> sql2=ctx.flush();
        check("multiple changed columns",sql2.equals(List.of("UPDATE row SET name='C', email='c@x' WHERE id=1")),"sql="+sql2);
        ctx.load(new Row(2,"X","x@x"));
        ctx.setField(2,"email","y@x");
        check("per entity",ctx.flush().equals(List.of("UPDATE row SET email='y@x' WHERE id=2")),"sql="+ctx.flush());
        System.out.println("RESULT "+passed+"/"+total);
    }
}`,
  reference:`class Row {long id;String name;String email;Row(long i,String n,String e){id=i;name=n;email=e;}}
class MiniContext {
    Map<Long,Row> entities=new HashMap<>();
    Map<Long,Map<String,String>> snapshot=new HashMap<>();
    Map<Long,Set<String>> dirty=new HashMap<>();
    void load(Row r){entities.put(r.id,r);Map<String,String> s=new HashMap<>();s.put("name",r.name);s.put("email",r.email);snapshot.put(r.id,s);dirty.put(r.id,new LinkedHashSet<>());}
    void setField(long id,String field,String value){Row r=entities.get(id);if(field.equals("name"))r.name=value;else if(field.equals("email"))r.email=value;dirty.get(id).add(field);}
    List<String> flush(){
        List<String> out=new ArrayList<>();
        for(Long id:entities.keySet()){
            Set<String> d=dirty.get(id);
            if(d==null||d.isEmpty())continue;
            List<String> cols=new ArrayList<>();
            if(d.contains("name"))cols.add("name='"+entities.get(id).name+"'");
            if(d.contains("email"))cols.add("email='"+entities.get(id).email+"'");
            out.add("UPDATE row SET "+String.join(", ",cols)+" WHERE id="+id);
            Map<String,String> s=snapshot.get(id);s.put("name",entities.get(id).name);s.put("email",entities.get(id).email);
            d.clear();
        }
        return out;
    }
}`,
  hints:['load lưu snapshot name/email; setField đổi giá trị và thêm field vào dirty set.','flush chỉ sinh cột dirty theo thứ tự name rồi email; sau đó clear dirty và cập nhật snapshot.'],
  explain:`Bài tập tách bạch: load (snapshot), setField (dirty), flush (sinh UPDATE + reset). Lỗi hay gặp: sinh UPDATE tất cả cột dù không dirty; quên reset dirty → flush lặp; không cập nhật snapshot → lần sau vẫn coi là dirty. Ở Hibernate thật, @DynamicUpdate bật thì câu SQL chỉ gồm cột dirty, nhưng dirty checking vẫn so toàn bộ property.`,
  }],
  check:[{q:'@DynamicUpdate sinh UPDATE với những cột nào?',options:['Tất cả cột','Chỉ các cột đã đổi','Chỉ cột @Version','Chỉ cột not-null'],answer:1,explain:'@DynamicUpdate làm Hibernate sinh UPDATE chỉ các cột dirty (đã đổi), câu SQL thay đổi theo tập cột. Mặc định (không @DynamicUpdate) sinh UPDATE tất cả cột để câu SQL cố định.'},{q:'Khi nào @DynamicUpdate thường không đáng dùng?',options:['Entity có 50 cột và thường đổi 1 cột','Entity nhỏ ít cột','Bảng có trigger','Tranh chấp cao'],answer:1,explain:'Entity nhỏ ít cột: chi phí build SQL động và mất cache câu SQL chuẩn bị sẵn không bù lại lợi ích. @DynamicUpdate hợp entity nhiều cột đổi ít.'},{q:'Dirty checking so sánh entity với cái gì?',options:['Database hiện tại','Snapshot lúc load vào context','Cache L2','Index'],answer:1,explain:'Hibernate lưu snapshot của entity lúc load vào persistence context; flush so entity hiện tại với snapshot theo từng property. Nếu không có snapshot (entity new) thì coi là insert.'}],
  related:['jpa-008','jpa-017'],
  tags:['dirty checking','@DynamicUpdate','snapshot','flush']
},
{
  id:'lesson-jpa-020',track:'jpa',order:20,title:'Optimistic locking: bulk update và retry có giới hạn với backoff',level:'senior',minutes:30,
  goals:['Biết bulk JPQL UPDATE không tự tăng @Version và cách xử lý','Mô phỏng retry có giới hạn với backoff khi xung đột','Hiểu idempotency và áp dụng lại ý định thay vì ghi lại giá trị cũ','Biết khi nào trả 409 thay vì retry'],
  body:`### Hiểu nhanh: bulk update và retry
Bulk JPQL {{UPDATE}} đi thẳng xuống DB, bỏ qua persistence context và dirty checking, nên {{@Version}} **không** tự tăng. Phải viết {{SET version = version + 1}} hoặc dùng {{update versioned}} (HQL riêng của Hibernate). Retry sau xung đột phải có giới hạn (ví dụ 3 lần) và backoff nhỏ; nếu dữ liệu nghiệp vụ đã đổi (giá mới) thì trả 409 để người dùng xem lại thay vì retry mù.

### Vì sao bulk update làm hỏng optimistic locking
Optimistic locking của JPA dựa trên một quy ước: **mọi lần ghi đều tăng version**. Khi bạn sửa entity đã load rồi flush, Hibernate sinh câu lệnh dạng:

~~~sql
UPDATE account SET balance = 150, version = 8
WHERE id = 1 AND version = 7;   -- 0 dòng bị ảnh hưởng => OptimisticLockException
~~~

Bulk JPQL thì khác: Hibernate dịch thẳng sang SQL, không đi qua entity, không biết cột version là gì (trừ khi bạn nói). Hậu quả thực tế:
- Transaction A load account version 7, đang giữ trong memory.
- Job đêm chạy {{UPDATE Account a SET a.balance = a.balance * 1.01}}: balance đổi, version **vẫn là 7**.
- A flush với {{WHERE version = 7}}: khớp, ghi đè mất tiền lãi vừa cộng. Không có exception nào báo cho bạn.

Cách sửa:

~~~java
// Tự tăng version trong JPQL chuẩn
em.createQuery("""
    UPDATE Account a
    SET a.balance = a.balance * :rate, a.version = a.version + 1
    WHERE a.status = :status""")
  .setParameter("rate", new BigDecimal("1.01"))
  .setParameter("status", Status.ACTIVE)
  .executeUpdate();
// Hibernate: "update versioned Account a set ..." tự tăng version
// Sau bulk update: em.clear() để persistence context không giữ entity cũ
~~~

Lưu ý thêm: bulk update **không** đồng bộ persistence context hiện tại. Entity đã load trước đó vẫn mang giá trị cũ, nên hãy chạy bulk ở transaction riêng hoặc gọi {{em.clear()}} ngay sau. Với Spring Data, dùng {{@Modifying(clearAutomatically = true)}}.

### Cơ chế retry đúng
1. Mỗi lần thử mở **transaction mới**, đọc lại entity với version mới nhất. Retry bên trong cùng transaction là vô ích, vì persistence context vẫn giữ bản cũ và transaction đã bị đánh dấu rollback-only.
2. Áp dụng lại **ý định** (ví dụ cộng delta 50), không ghi lại giá trị đã tính từ lần đọc trước.
3. Commit với version mới; nếu lại xung đột, tăng số lần thử và chờ backoff.
4. Sau N lần fail: trả 409 hoặc ném exception cho caller quyết định.

Retry phải nằm **ngoài** biên transaction. Trong Spring, nếu {{@Retryable}} và {{@Transactional}} đặt trên cùng method thì thứ tự proxy quyết định retry có mở transaction mới không. Cách an toàn: một bean ngoài làm retry, gọi sang bean có {{@Transactional}}.

### Backoff và giới hạn: vì sao cần
| Cấu hình | Hệ quả |
|---|---|
| Retry vô hạn, không backoff | Nhiều request cùng tranh một hàng, cùng thất bại rồi cùng thử lại ngay: livelock, CPU và DB tăng vọt |
| 3 lần, backoff 10–50 ms + jitter | Đủ cho xung đột ngắn (2 người bấm cùng lúc); các request tự lệch nhau |
| Xung đột kéo dài (hàng "nóng") | Retry không cứu được; cần đổi thiết kế: hàng đợi, pessimistic lock, tách bộ đếm |

Jitter (cộng ngẫu nhiên vài ms) giúp các request không đồng loạt thử lại cùng thời điểm.

### Idempotency
Operation phải idempotent theo ý định: áp dụng lại nhiều lần vẫn cho kết quả đúng. "Cộng 50 vào số dư hiện tại" đúng khi đọc lại state mỗi lần thử; "đặt balance = 200" (giá trị tính từ lần đọc cũ) sẽ ghi đè thay đổi của người khác. Nếu operation gọi ra ngoài (gửi email, gọi payment gateway), đừng đặt trong vòng retry: dùng idempotency key hoặc outbox.

### Khi nào trả 409 thay vì retry
- Người dùng đã nhìn thấy dữ liệu cũ và ra quyết định dựa trên nó (sửa form sản phẩm, duyệt giá): retry âm thầm là sai, phải trả 409 để họ xem bản mới.
- Hệ thống tự tính (cộng điểm, trừ tồn kho theo delta): retry an toàn.

> Pitfall production: bắt {{OptimisticLockException}} bên trong method {{@Transactional}} rồi "thử lại" ngay trong đó. Exception thường nổ lúc commit (sau khi method đã return), nên khối catch không bao giờ chạy; nếu có chạy thì transaction đã rollback-only.

### Liên hệ phỏng vấn
"Bulk update có tăng version không? Retry thế nào?" Trả lời: không tự tăng, phải {{SET version = version + 1}} hoặc {{update versioned}}, và clear persistence context. Retry bằng transaction mới, áp dụng lại ý định, giới hạn 3 lần với backoff + jitter, đặt retry ngoài biên {{@Transactional}}. Dữ liệu người dùng đã xem bị đổi thì trả 409. Hàng nóng xung đột liên tục là dấu hiệu cần đổi thiết kế, không phải tăng số lần retry.`,
  exercises:[{title:'Retry có giới hạn và backoff',prompt:`Cài {{RetryService}} gọi operation {{op}} (Runnable ném {{ConflictException}} khi xung đột). Thử tối đa {{maxAttempts}} lần; mỗi lần fail tăng backoff (delayMs += 10). Nếu thành công trả true; nếu hết lần ném {{IllegalStateException}}. Ghi lại số lần thử vào {{attempts}}.`,
  starter:`class ConflictException extends RuntimeException {}
class RetryService {
    int maxAttempts=3;
    int attempts=0;
    int delayMs=0;
    boolean run(Runnable op){throw new UnsupportedOperationException("TODO");}
}`,
  tests:`public class Main {
    static int passed=0,total=0;
    static void check(String name,boolean ok,String detail){total++;if(ok){passed++;System.out.println("PASS "+name);}else System.out.println("FAIL "+name+": "+detail);}
    public static void main(String[] args){
        RetryService s=new RetryService();
        s.maxAttempts=3;
        int[] calls={0};
        boolean ok=s.run(()->{calls[0]++;if(calls[0]<2)throw new ConflictException();});
        check("succeeds on second attempt",ok && s.attempts==2 && calls[0]==2,"ok="+ok+", attempts="+s.attempts);
        check("backoff grows",s.delayMs==10,"delayMs="+s.delayMs);
        RetryService s2=new RetryService();
        s2.maxAttempts=2;
        int[] calls2={0};
        boolean thrown=false;
        try{s2.run(()->{calls2[0]++;throw new ConflictException();});}catch(IllegalStateException e){thrown=true;}
        check("gives up after max",thrown && s2.attempts==2 && calls2[0]==2,"thrown="+thrown+", attempts="+s2.attempts);
        RetryService s3=new RetryService();
        s3.maxAttempts=1;
        boolean ok3=s3.run(()->{});
        check("single attempt success",ok3 && s3.attempts==1,"ok="+ok3+", attempts="+s3.attempts);
        System.out.println("RESULT "+passed+"/"+total);
    }
}`,
  reference:`class ConflictException extends RuntimeException {}
class RetryService {
    int maxAttempts=3;
    int attempts=0;
    int delayMs=0;
    boolean run(Runnable op){
        for(int i=0;i<maxAttempts;i++){
            attempts++;
            try{op.run();return true;}
            catch(ConflictException e){delayMs+=10;if(i==maxAttempts-1)throw new IllegalStateException("conflict after "+maxAttempts+" attempts");}
        }
        return false;
    }
}`,
  hints:['Moi lan thu tang attempts; thanh cong return true.','Khi fail, delayMs += 10; neu la lan cuoi thi throw IllegalStateException.'],
  explain:`Bài tập mô phỏng retry loop với backoff. Lỗi hay gặp: retry vô hạn; không tăng backoff; ném exception sai loại; đếm attempts sai. Ở ứng dụng thật, mỗi lần thử là transaction mới, backoff có thể exponential với jitter, và sau N lần fail trả 409.`,
  }],
  check:[{q:'Bulk JPQL UPDATE có tự tăng @Version không?',options:['Có, Hibernate tự tăng','Không, bypass dirty checking; phải SET version = version + 1','Tùy database','Chỉ khi có @Modifying'],answer:1,explain:'Bulk JPQL UPDATE đi thẳng DB, không đi qua persistence context nên @Version không tự tăng. Phải viết SET version = version + 1 hoặc dùng HQL VERSIONED.'},{q:'Khi nào nên trả 409 thay vì retry?',options:['Xung đột do tải cao tạm thời','Dữ liệu nghiệp vụ đã đổi (giá mới) cần người dùng xem lại','Lần thử đầu tiên fail','Khi dùng pessimistic lock'],answer:1,explain:'Retry chỉ hợp xung đột tạm thời do tranh chấp. Nếu dữ liệu nghiệp vụ đã thay đổi (ví dụ giá mới), retry mù sẽ ghi đè ý định người dùng → nên trả 409 để họ xem lại và quyết định.'},{q:'Idempotency trong retry nghĩa là gì?',options:['Retry vô hạn','Áp dụng lại ý định cho kết quả đúng dù chạy nhiều lần','Không retry','Dùng cùng transaction'],answer:1,explain:'Operation idempotent: áp dụng lại ý định (cộng delta) cho kết quả đúng dù chạy nhiều lần. Ghi lại giá trị cũ (đặt balance=200) không idempotent và sai nghiệp vụ.'}],
  related:['jpa-024','jpa-011'],
  tags:['optimistic locking','bulk update','retry','backoff','409']
},
{
  id:'lesson-jpa-021',track:'jpa',order:21,title:'Persistence context: identity map, snapshot và dirty checking theo trường',level:'mid',minutes:25,
  goals:['Hiểu identity map: cùng id trong một transaction trả về cùng instance','Hiểu snapshot là bản sao giá trị, không phải tham chiếu, và tại sao điều đó quan trọng','Hiểu flush so sánh từng trường với snapshot và sinh UPDATE chỉ cho trường đã đổi','Biết commit xóa context, entity thành detached, setter bị bỏ qua lặng; biết refresh nạp lại từ DB'],
  body:`**Tóm tắt:** Persistence context (EntityManager của JPA, Hibernate gọi là Session) là "bàn làm việc" gắn với một transaction: entity load vào đây được theo dõi, Hibernate tự sinh SQL khi flush hoặc commit. Hibernate lưu snapshot (bản sao giá trị) lúc load; flush so sánh từng trường với snapshot, trường đã đổi mới vào câu UPDATE. Commit xóa context, entity trở thành detached, setter sau đó bị bỏ qua lặng; refresh() nạp lại từ database để hủy thay đổi chưa flush.

### Persistence context là "bàn làm việc" của một transaction
Khi gọi {{em.find(KhachHang.class, 7L)}}, Hibernate tra identity map (bản đồ khoá chính → entity đang được quản lý). Đã có: trả về đúng instance đó, không chạy SQL. Chưa có: chạy SELECT, tạo object, đưa vào map, lưu snapshot, trả về.

### Identity map: cùng id, cùng instance
Trong một transaction, hai lần {{find}} cùng id trả về **cùng một instance** ({{a1 == a2}} là true). Nhờ đó không có hai object khác nhau đại diện cho cùng một hàng rồi ghi đè lẫn nhau. Identity map chỉ sống trong một persistence context; transaction khác có map riêng, nên cùng id sẽ cho instance khác nhau — đây là thiết kế đúng vì mỗi transaction cần cô lập.

### Snapshot là bản sao giá trị, không phải tham chiếu
Khi nạp entity, Hibernate lưu **snapshot**: bản sao giá trị từng trường (String, int, Long...), **không phải tham chiếu** tới object entity. Lý do mấu chốt: nếu snapshot trỏ tới chính object, setter đổi object thì "snapshot" cũng đổi theo, dirty checking sẽ không bao giờ phát hiện thay đổi. Hibernate luôn sao chép giá trị vào vùng nhớ riêng. Khi tự mô phỏng persistence context, hãy luôn lưu snapshot dưới dạng bản sao giá trị (ví dụ mảng String), không phải tham chiếu tới entity.

### Dirty checking theo field: UPDATE chỉ trường đã đổi
Khi flush (tự động trước commit, trước câu query JPQL có thể bị ảnh hưởng bởi thay đổi đang chờ, hoặc khi gọi {{em.flush()}}), Hibernate duyệt identity map, so sánh giá trị hiện tại của mỗi trường với snapshot. Trường nào khác mới đưa vào câu UPDATE; trường không đổi thì không xuất hiện trong SQL:

~~~sql
UPDATE khach_hang SET email = 'c@x.com' WHERE id = 1
~~~

Sau flush, Hibernate **ghi đè snapshot bằng giá trị hiện tại** để flush lần sau không lặp lại câu SQL. Giá trị đã đổi rồi đổi lại như cũ cũng không được coi là dirty: dirty checking so sánh giá trị, không đếm số lần gọi setter.

~~~java
a.setName("B"); a.setName("A"); // quay về giá trị cũ → flush không sinh UPDATE
~~~

### Flush khác commit; commit làm entity thành detached
**Flush** gửi các câu SQL đang chờ xuống database, nhưng transaction vẫn còn mở (vẫn rollback được). **Commit** kết thúc transaction: dữ liệu bền vững, transaction khác mới nhìn thấy, và persistence context thường bị xóa. Mọi entity bạn đang giữ trong biến trở thành **detached**. Gọi setter trên entity detached chỉ đổi object trong RAM, không sinh SQL, và Hibernate cũng không báo lỗi — đây là bẫy "sửa xong mà không có gì xảy ra".

### reload lại từ database bằng {{em.refresh()}}
Nếu bạn sửa entity trong transaction rồi thay đổi ý định, {{em.refresh(entity)}} nạp lại trạng thái từ database, ghi đè cả object lẫn snapshot, hủy mọi thay đổi chưa flush. Sau khi refresh, flush sẽ không sinh câu SQL nào.

### Ví dụ đời thực: endpoint PATCH cập nhật một vài trường
Hệ thống CRM có bảng khách hàng 45 cột. Endpoint {{PATCH /customers/1}} cho khách sửa email và trạng thái (2 cột). Không tối ưu: Hibernate sinh UPDATE 45 cột, database phải ghi index/trigger cho 43 cột không đổi; ở 1.000 req/s tốn hàng giây CPU DB cho công việc vô nghĩa. Với dirty checking theo field (hoặc {{@DynamicUpdate}}), câu UPDATE chỉ chứa 2 cột đã đổi, CPU DB giảm khoảng 85%, p99 latency từ 45 ms xuống 28 ms (số liệu đo trên môi trường thử nghiệm, thực tế tuỳ bảng và trigger).

Kịch bản sai: controller nhận entity từ service sau khi transaction commit (entity đã detached), sửa field rồi hy vọng lưu → log SQL trống, response 200 nhưng database không đổi. Cách đúng: load lại entity trong transaction mới, hoặc dùng instance managed mà {{save()}}/{{merge()}} trả về.

### Trả lời mẫu khi phỏng vấn
"Persistence context là unit of work gắn với transaction: có identity map (cùng id trong một transaction trả về cùng instance) và snapshot (bản sao giá trị lúc load). Sửa entity managed chỉ đổi RAM; flush so sánh từng trường với snapshot, trường khác mới sinh UPDATE cho cột đó, rồi cập nhật snapshot. Commit kết thúc transaction và xóa context, entity trở thành detached — setter sau đó bị Hibernate bỏ qua lặng. Muốn hủy thay đổi chưa flush thì gọi {{em.refresh()}} để nạp lại từ database."

### Liên hệ phỏng vấn
1. "Vì sao snapshot phải là bản sao giá trị, không phải tham chiếu?" — Nếu snapshot trỏ object, setter đổi object thì snapshot tự đổi theo, dirty checking không bao giờ phát hiện thay đổi. Hibernate sao chép giá trị ra vùng riêng.
2. "Flush khác commit ở đâu?" — Flush gửi SQL xuống database nhưng transaction vẫn mở (rollback được). Commit kết thúc transaction, dữ liệu bền vững, context thường bị xóa, entity thành detached.
3. "Sửa entity sau khi transaction kết thúc có sinh UPDATE không?" — Không. Entity đã detached, setter bị Hibernate bỏ qua lặng, không báo lỗi. Phải load lại trong transaction mới hoặc dùng instance mà save()/merge() trả về.
4. "{{em.refresh()}} làm gì?" — Nạp lại trạng thái từ database, ghi đè object và snapshot, hủy thay đổi chưa flush. Sau đó flush sẽ không sinh câu SQL nào.
> **Senior tip:** Khi debug "sửa xong mà không thấy UPDATE", trước hết kiểm tra entity còn được quản lý hay không — sau commit/clear/close, entity là detached và setter bị bỏ qua. Luôn dùng giá trị trả về của {{save()}}/{{merge()}}. Với bảng rất nhiều cột, chỉ bật {{@DynamicUpdate}} sau khi đo bằng statistics thấy lợi ích thực (giảm CPU database và I/O), không bật cho mọi entity.`,
  exercises:[{title:'Mô phỏng persistence context: snapshot, dirty theo trường, refresh, commit, detach',prompt:`Cài {{AccountCtxt}} mô phỏng persistence context quản lý entity {{Account}} (có {{id}}, {{name}}, {{email}}, {{status}}):
- {{load(id, name, email, status)}}: nếu id đã có trong identity map thì trả về **cùng object** cũ (bỏ qua các giá trị truyền vào); nếu chưa thì tạo {{Account}}, đưa vào identity map, lưu vào "database" nội bộ và lưu snapshot (bản sao ba giá trị).
- {{setField(id, field, value)}}: nếu entity đang được quản lý thì đặt trường ({{name}}/{{email}}/{{status}}) trong RAM; nếu không (đã detach) thì không làm gì cả.
- {{flush()}}: với mỗi entity đang quản lý (theo thứ tự load), so sánh từng trường với snapshot; trường đã đổi đưa vào câu {{"UPDATE account SET <cột>='<giá trị>' WHERE id=<id>"}} (các cột theo thứ tự {{name}}, {{email}}, {{status}}); entity không đổi thì không có câu SQL. Sau flush, cập nhật snapshot cho entity đã đổi.
- {{refresh(id)}}: nếu entity đang được quản lý thì nạp lại ba giá trị từ "database" nội bộ, ghi đè object và snapshot, hủy mọi thay đổi chưa flush.
- {{commit()}}: xóa toàn bộ identity map và snapshot (mọi entity thành detached).
- {{detach(id)}}: gỡ một entity ra khỏi context.`,starter:`class Account {long id;String name,email,status;Account(long i,String n,String e,String s){id=i;name=n;email=e;status=s;}}
class AccountCtxt {
    Account load(long id,String name,String email,String status){throw new UnsupportedOperationException("TODO");}
    void setField(long id,String field,String value){throw new UnsupportedOperationException("TODO");}
    List<String> flush(){throw new UnsupportedOperationException("TODO");}
    void refresh(long id){throw new UnsupportedOperationException("TODO");}
    void commit(){throw new UnsupportedOperationException("TODO");}
    void detach(long id){throw new UnsupportedOperationException("TODO");}}`,tests:`public class Main {
    static int passed=0,total=0;
    static void check(String name,boolean ok,String detail){total++;if(ok){passed++;System.out.println("PASS "+name);}else System.out.println("FAIL "+name+": "+detail);}
    public static void main(String[] args){
        AccountCtxt c=new AccountCtxt();
        Account a=c.load(1,"A","a@x","ACTIVE");
        check("cung id tra ve cung instance",c.load(1,"Z","z@z","NEW")==a,"khac instance");
        check("giu gia tri luc dau","A".equals(a.name),"name="+a.name);
        List<String>s=c.flush();
        check("flush khong sua tro trong",s.isEmpty(),"sql="+s);
        c.setField(1,"name","B");
        s=c.flush();
        check("chi cot name",s.equals(List.of("UPDATE account SET name='B' WHERE id=1")),"sql="+s);
        s=c.flush();
        check("sau flush trong roi",s.isEmpty(),"sql="+s);
        c.setField(1,"name","C");c.setField(1,"email","c@x");
        s=c.flush();
        check("nhieu cot thu tu name email",s.equals(List.of("UPDATE account SET name='C', email='c@x' WHERE id=1")),"sql="+s);
        c.load(2,"P","p@x","NEW");
        c.setField(2,"status","ACTIVE");
        s=c.flush();
        check("entity khong sua bo qua",s.equals(List.of("UPDATE account SET status='ACTIVE' WHERE id=2")),"sql="+s);
        c.setField(1,"name","C");c.setField(1,"email","c@x");c.setField(1,"status","ACTIVE");
        s=c.flush();
        check("doi lai gia tri cu khong dirty",s.isEmpty(),"sql="+s);
        c.detach(1);c.setField(1,"name","D");
        s=c.flush();
        check("da detach bo qua lang",s.isEmpty(),"sql="+s);
        c.commit();c.setField(2,"name","E");
        s=c.flush();
        check("sau commit bo qua lang",s.isEmpty(),"sql="+s);
        AccountCtxt c2=new AccountCtxt();
        c2.load(3,"M","m@x","NEW");
        c2.setField(3,"name","N");
        s=c2.flush();
        check("update chua flush",s.equals(List.of("UPDATE account SET name='N' WHERE id=3")),"sql="+s);
        c2.refresh(3);
        s=c2.flush();
        check("refresh huy sua chua chua flush",s.isEmpty(),"sql="+s);
        check("refresh lay gia tri tu db","M".equals(c2.load(3,"Q","q@q","OLD").name),"name="+c2.load(3,"Q","q@q","OLD").name);
        System.out.println("RESULT "+passed+"/"+total);
    }
}`,reference:`class Account {long id;String name,email,status;Account(long i,String n,String e,String s){id=i;name=n;email=e;status=s;}}
class AccountCtxt {
    Map<Long,Account> managed=new LinkedHashMap<>();
    Map<Long,String[]> snapshot=new HashMap<>();
    Map<Long,String[]> db=new HashMap<>();
    Account load(long id,String name,String email,String status){
        Account a=managed.get(id);
        if(a!=null)return a;
        a=new Account(id,name,email,status);
        managed.put(id,a);
        String[]v={name,email,status};
        db.put(id,v.clone());snapshot.put(id,v.clone());return a;
    }
    void setField(long id,String field,String value){
        Account a=managed.get(id);
        if(a==null)return;
        switch(field){
            case "name":a.name=value;break;
            case "email":a.email=value;break;
            case "status":a.status=value;break;
        }
    }
    List<String> flush(){
        List<String> sql=new ArrayList<>();
        for(Account a:managed.values()){
            String[]snap=snapshot.get(a.id);
            List<String> dirty=new ArrayList<>();
            if(!Objects.equals(snap[0],a.name))dirty.add("name='"+a.name+"'");
            if(!Objects.equals(snap[1],a.email))dirty.add("email='"+a.email+"'");
            if(!Objects.equals(snap[2],a.status))dirty.add("status='"+a.status+"'");
            if(!dirty.isEmpty()){
                sql.add("UPDATE account SET "+String.join(", ",dirty)+" WHERE id="+a.id);
                snapshot.put(a.id,new String[]{a.name,a.email,a.status});
            }
        }
        return sql;
    }
    void refresh(long id){
        Account a=managed.get(id);
        if(a==null)return;
        String[]cur=db.get(id);
        a.name=cur[0];a.email=cur[1];a.status=cur[2];
        snapshot.put(id,new String[]{cur[0],cur[1],cur[2]});
    }
    void commit(){managed.clear();snapshot.clear();}
    void detach(long id){managed.remove(id);snapshot.remove(id);}
}`,hints:['Dung LinkedHashMap lam identity map giu thu tu load.','Snapshot luu mang String ba gia tri, khong phai tham chieu den Account.','flush so tung field voi snapshot, them cot dich vao UPDATE theo thu tu name, email, status, sau do cap nhat snapshot.','refresh ghi lai ba field tu db va cap nhat snapshot.','commit xoa managed va snapshot; detach chi xoa mot entity; setField bo qua neu entity khong o trong managed.'],explain:`Bai tap buoc phan biet ba nhiem vu cua persistence context: load/theo doi (identity map), so sanh de biet field nao doi (snapshot), sinh SQL (flush). Loi hay gap: luu snapshot la tham chieu den Account (thi setter cung doi snapshot, khong bao phat hien doi); quen cap nhat snapshot sau flush (thi flush lan sau lap lai UPDATE); setField sau detach/commit van chay nhung khong sinh SQL (bat "sua xong mat mat"); refresh phai cap nhat ca object va snapshot neu khong flush sau van coi nhu van doi. O Hibernate thong thuong, @DynamicUpdate la tinh nang tuong tu: sinh UPDATE chi cot doi, chi bat sau khi do co loi thuc.`,}],check:[{q:'Dirty checking cua Hibernate sinh UPDATE cho cot nao?',options:['Tat ca cot cua entity','Chi cot da doi so voi snapshot','Chi cot co @Version','Chi cot not-null'],answer:1,explain:'Flush so tung field/entity voi snapshot; field khac moi duoc dua vao UPDATE (mac dinh Hibernate van cung cot tat ca de tai dung prepared statement, @DynamicUpdate biet thi chi cot doi).'},{q:'Sau khi transaction commit, ban goi setter sua field tren entity da duoc load. Luc commit tiep theo, Hibernate co sinh UPDATE khong?',options:['Co, luon ghi entity da duoc load','Khong; entity da thanh detached sau commit, setter bo qua lang, khong sinh SQL','Co neu co cascade','Chua biet, thuoc database'],answer:1,explain:'Commit xoa persistence context (thuong), entity thanh detached. Setter tren doi tuong detached chi doi RAM, khong sinh SQL, khong bao loi. Phai load lai trong transaction moi hoac dung instance cua save()/merge().'},{q:'{{em.refresh(entity)}} tac dong nhu the nao?',options:['Dong bo entity len database (gui UPDATE)','Nap lai trang thai tu database, ghi de object va snapshot, huy thay doi chua flush','Xoa khoi persistence context','Tang version neu co @Version'],answer:1,explain:'Refresh lay du lieu tu database ve entity, cap nhat ca object cua cung va snapshot; cac thay doi chua flush bi bo. Khong gui SQL, khong xoa khoi context, khong lien quan @Version.'},{q:'Gia tri cua mot field duoc doi roi doi lai lai nhu cu. Luc flush, cot do co xuat hien trong UPDATE khong?',options:['Co, vi da goi setter','Khong, dirty checking so gia tri hien tai voi snapshot, bang nhau thi khong doi','Co chi neu field la @Version','Chua biet'],answer:1,explain:'Dirty checking so sanh gia tri hien tai voi snapshot luu khi load. Quay ve gia tri cu thi khac biet bang zero, khong co cot nao duoc dua vao UPDATE.'}],related:['jpa-001'],tags:['persistence context','identity map','snapshot','dirty checking','refresh']
  },
  {
  id:'lesson-jpa-022',track:'jpa',order:22,title:'Optimistic locking voi @Version: hai request sua cung ban ghi, phat hien xung dot va retry',level:'senior',minutes:30,
  goals:['Giai thich lost update giua hai request HTTP va tai sao isolation mac dinh khong chan duoc','Hieu @Version them cot version va sinh cau UPDATE WHERE version = ?, xu ly khi 0 hang bi anh huong','Biet retry dung cach: transaction moi, doc version moi, ap dung lai y dinh (cong delta), khong ghi gia tri cu, gioi han so lan','Biet khi nao tra 409 thay vi retry, va @Version duoc kiem tra khi merge entity detached'],
  body:`**Tóm tắt:** Hai request cùng mở form sửa sản phẩm, cả hai đọc version = 5. Request A lưu trước → version 6. Request B lưu với version cũ 5 → câu UPDATE ... WHERE version = 5 ảnh hưởng 0 hàng, Hibernate ném OptimisticLockException (Spring dịch thành ObjectOptimisticLockingFailureException). Cách xử lý: trả 409 cho người dùng xem lại, hoặc retry bằng transaction mới, đọc version mới, áp dụng lại ý định (cộng delta) không ghi giá trị cũ, giới hạn số lần thử.

### Lost update giữa hai request HTTP: cả hai đọc cùng version
Kịch bản: form sửa sản phẩm, tồn kho 10, version 5. Nhân viên A mở form lúc 9:00 đọc v5. Nhân viên B cũng mở form, đọc v5 (chưa ai lưu). A đổi giá thành 100, lưu lúc 9:05 → UPDATE ... WHERE version = 5 khớp 1 hàng → version 6, thành công. B đổi tồn kho thành 200, lưu lúc 9:06 với version 5 → UPDATE ... WHERE version = 5 ảnh hưởng 0 hàng (database đã là version 6) → Hibernate ném StaleObjectStateException, JPA bọc thành OptimisticLockException, Spring dịch thành ObjectOptimisticLockingFailureException. Database ở mức isolation mặc định (READ COMMITTED) không báo lỗi vì hai câu UPDATE đều hợp lệ về mặt cú pháp — mất cập nhật (lost update) bị ngăn chặn nhờ version.

### @Version và câu UPDATE có điều kiện version
Thêm một cột version vào entity, Hibernate tự quản (ứng dụng không tự tăng):

~~~java
@Entity
class SanPham {
    @Id Long id;
    int gia;
    @Version int version;
}
~~~

Khi flush một thay đổi, Hibernate sinh:

~~~sql
UPDATE san_pham SET gia = ?, version = 6 WHERE id = ? AND version = 5
~~~

Câu này là compare-and-set nguyên tử ở database: kiểm tra version và ghi trong cùng một câu lệnh, không có khe hở giữa "kiểm tra" và "ghi". Nếu ảnh hưởng 0 hàng (version trong database đã khác, hoặc hàng bị xóa) → Hibernate ném exception. Cách gọi là "optimistic" vì không giữ khóa database trong lúc tính toán, chỉ phát hiện xung đột lúc ghi.

### Hai request, hai transaction, đối tượng detached
Mỗi request là một transaction riêng. Request A commit xong, context của A bị xóa, đối tượng A giữ trở thành detached. Request B gửi form kèm đối tượng deserialize từ JSON — đây là detached entity, giữ phiên bản cũ (v5). Khi service gọi {{save()}} hoặc {{merge()}}, Hibernate flush: đối tượng detached có version 5, database hiện version 6 → câu UPDATE ... WHERE version = 5 ảnh hưởng 0 hàng → exception. Nên luôn dùng instance managed mà {{save()}}/{{merge()}} trả về; đối tượng truyền vào vẫn là detached.

### Retry đúng cách: transaction mới, đọc version mới, áp dụng lại ý định
Không thể gửi lại câu UPDATE với version cũ — sẽ fail mãi. Retry đúng nghĩa là:
1. Mở **transaction mới** (transaction cũ đã bị đánh dấu rollback-only, không dùng tiếp được).
2. Đọc lại entity từ database (version mới nhất).
3. Áp dụng lại **ý định**, ví dụ "cộng 50 vào tồn kho", không ghi lại giá trị đã tính từ bản đọc cũ (200 sẽ ghi đè thay đổi của A).
4. Giới hạn số lần (ví dụ 3), có backoff nhỏ và jitter khi tải cao.

Retry nằm **ngoài** method {{@Transactional}}: một bean ngoài gọi vào bean có {{@Transactional}}. Dữ liệu do người dùng đã thấy và quyết định (giá mới) → trả HTTP 409 để họ xem lại, không retry mù.

### Ví dụ đời thực: hệ thống đặt phòng khám
Hệ thống có 30.000 lượt khám/ngày. Giờ cao điểm, 3 nhân viên vien phi cùng mở form sửa phòng khám 42 (version 11). A lưu trước (version 12 thành công). B lưu sau với version 11 → 0 hàng ảnh hưởng → API trả 409 kèm version 12, giao diện hỏi "Phòng vừa được người khác cập nhật, bạn có muốn tải lại không?". B tải lại, thấy giá mới, chỉ áp dụng thay đổi của mình (sửa ghi chú), lưu thành công (version 13). Kết quả: 0 ca mất cập nhật, tỷ lệ 409 dưới 1%, và các trường hợp 409 được ghi log để phát hiện UI cache quá lâu.

### Trả lời mẫu khi phỏng vấn
"Em xac dinh lost update: hai transaction doc cung version, tinh toan trong ung dung, ghi de nhau; database o READ COMMITTED khong bao loi. Em giai quyet ưu tien: neu phep tinh bieu dien bang SQL (tru ton kho) thi dung cau UPDATE nguyen tu co dieu kien; neu sua qua form, em dung @Version. Sau OptimisticLockException, em mo transaction moi, doc lai entity (version moi), ap dung lai y dinh (cong delta), khong ghi gia tri cu, gioi han 3 lan co backoff. Khong retry trong cung transaction. Neu du lieu la do nguoi dung da xem, tra 409 thay vi retry mu."

### Liên hệ phỏng vấn
1. "Cau UPDATE co dieu kien version chong lost update the nao?" — Hibernate them cot version vao thanh ghi; flush sinh UPDATE them WHERE version = ? voi version ban doc. Neu nguoi khac da sua, version DB da doi, UPDATE anh huong 0 hang, ném OptimisticLockException. No la compare-and-set nguyen tu o cap database.
2. "Retry sau ObjectOptimisticLockingFailureException phai lam gi?" — Mo transaction moi, doc lai entity (version moi), ap dung lai y dinh (cong delta), khong ghi gia tri cu. Gioi han 3 lan co backoff. Khong retry trong cung transaction (da rollback-only).
3. "Khi nao tra 409 thay vi retry?" — Du lieu do nguoi dung da xem va ra quyet duoc (sua form) -> tra 409 de ho xem lai. He tu tu tinh (cong diem, tru ton kho) -> retry an toan.
4. "@Version duoc kiem tra khi merge entity detached co the su dung cho form web mo lau khong?" — Co. Version cu cua object detached bi tu choi, rat co ich cho form web mo lau (nguoi dung sua form 10 phut roi submit).
> **Senior tip:** Xung dot version tan cao tren mot hang "nong" (bo dem, dat ve) la dau hieu can thay thiet ke, khong tang so lan retry: dung hang doi, khoi pessimistic, hoac tach bo dem. Luon co buoc doi soat de sua du lieu da sai va ghi log ty le 409 theo thoi gian.`,
  exercises:[{title:'Hai request sua cung san pham: version check, xung dot va retry',prompt:`Mô phỏng optimistic locking cho hai request HTTP sửa cùng sản phẩm. {{Product}} có {{id}}, {{giá}} (price) và {{version}}. {{EmSim}} mô phỏng EntityManager:
- {{seed(id, price, version)}}: tạo sản phẩm trong "database" nội bộ.
- {{find(id)}}: đọc sản phẩm từ database, trả về **một đối tượng mới** (mỗi request đọc một lần, giống detached entity mới).
- {{save(detached)}}: nếu version của đối tượng truyền vào **khác** version trong database thì trả {{false}} và **không** đổi gì (giống UPDATE ... WHERE version = ? ảnh hưởng 0 hàng); nếu khớp thì áp dụng giá trị, tăng version thêm 1 và trả {{true}}.
- {{Svc.reprice(em, id, delta)}}: thử tối đa **3 lần**; mỗi lần tạo đối tượng mới bằng {{find(id)}} (đọc version mới), cộng {{delta}} vào giá, gọi {{save}}. Thành công thì dừng. Sau 3 lần thất bại ném {{IllegalStateException}}.`,starter:`class Product {long id;int price;int version;Product(long i,int p,int v){id=i;price=p;version=v;}}
class EmSim {
    Map<Long,int[]> db=new HashMap<>();
    void seed(long id,int price,int version){db.put(id,new int[]{price,version});}
    Product find(long id){throw new UnsupportedOperationException("TODO");}
    boolean save(Product detached){throw new UnsupportedOperationException("TODO");}}
class Svc {
    boolean reprice(EmSim em,long id,int delta){throw new UnsupportedOperationException("TODO");}}`,tests:`public class Main {
    static int passed=0,total=0;
    static void check(String name,boolean ok,String detail){total++;if(ok){passed++;System.out.println("PASS "+name);}else System.out.println("FAIL "+name+": "+detail);}
    public static void main(String[] args){
        EmSim em=new EmSim();
        em.seed(1,100,0);
        Product pA=em.find(1);   // request A doc version 0
        Product pB=em.find(1);   // request B doc version 0 (mo form truoc khi A luu)
        check("hai request doc doi tuong moi",pA!=pB,"cung instance");
        pA.price=160;
        check("A luu thanh cong version tang",em.save(pA)&&pA.version==1,"version="+pA.version);
        Product cur=em.find(1);
        check("db sau A",cur.price==160&&cur.version==1,"price="+cur.price+" v="+cur.version);
        pB.price=200;   // y dinh cu B tai du lieu cu
        check("B that bo vi version cu",!em.save(pB),"save stale tra true");
        check("db khong bi B ghi de",em.find(1).price==160&&em.find(1).version==1,"da bi ghi de");
        // B retry: doc lai version moi, ap dung lai y dinh (+40)
        Product pC=em.find(1);
        pC.price=pC.price+40;
        check("retry ap dung y dinh thanh cong",em.save(pC)&&pC.version==2,"version="+pC.version);
        check("cuoi cung price 200 version 2",em.find(1).price==200&&em.find(1).version==2,"price="+em.find(1).price+" v="+em.find(1).version);
        // service retry
        EmSim em2=new EmSim();em2.seed(2,100,0);
        Svc svc=new Svc();
        check("service cong delta",svc.reprice(em2,2,50)&&em2.find(2).price==150&&em2.find(2).version==1,"price="+em2.find(2).price+" v="+em2.find(2).version);
        // flaky: mot writer chen vao giua hai lan thu
        class FlakyEm extends EmSim {
            int calls;
            boolean save(Product p){
                if(calls++==0){int[]r=db.get(p.id);r[1]++;}   // writer khac tang version
                return super.save(p);
            }
        }
        FlakyEm flaky=new FlakyEm();flaky.seed(3,10,0);
        boolean okF=svc.reprice(flaky,3,25);
        check("flaky retry sau xung dot",okF&&flaky.find(3).price==35&&flaky.find(3).version==2&&flaky.calls==2,"ok="+okF+" price="+flaky.find(3).price+" v="+flaky.find(3).version+" calls="+flaky.calls);
        // busy: save luu that bai
        class BusyEm extends EmSim {
            int attempts;
            boolean save(Product p){attempts++;return false;}
        }
        BusyEm busy=new BusyEm();busy.seed(4,100,0);
        boolean thrown=false;
        try{svc.reprice(busy,4,5);}catch(IllegalStateException e){thrown=true;}
        check("thu 3 lan roi nem exception",thrown&&busy.attempts==3,"thrown="+thrown+" attempts="+busy.attempts);
        System.out.println("RESULT "+passed+"/"+total);
    }
}`,reference:`class Product {long id;int price;int version;Product(long i,int p,int v){id=i;price=p;version=v;}}
class EmSim {
    Map<Long,int[]> db=new HashMap<>();
    void seed(long id,int price,int version){db.put(id,new int[]{price,version});}
    Product find(long id){int[]r=db.get(id);return new Product(id,r[0],r[1]);}
    boolean save(Product detached){
        int[]r=db.get(detached.id);
        if(r==null||r[1]!=detached.version)return false;
        r[0]=detached.price;r[1]=detached.version+1;detached.version=r[1];return true;
    }
}
class Svc {
    boolean reprice(EmSim em,long id,int delta){
        for(int i=0;i<3;i++){
            Product p=em.find(id);      // doc version moi moi lan thu
            p.price=p.price+delta;      // ap dung lai y dinh (cong delta), khong ghi gia tri cu
            if(em.save(p))return true;
        }
        throw new IllegalStateException("conflict after 3 attempts");
    }
}`,hints:['save so version cua doi tuong truyen voi version trong db; khong khop thi return false ngay, khong doi gi.','reprice moi lan thu: find(id) doc version moi, cong delta, save; het 3 lan thi throw new IllegalStateException(...).','FlakyEm: lan goi save dau tien tang version trong db (mo phong writer khac), lan thu hai doc version moi qua find thi thanh cong.','BusyEm: save luu tra false, sau 3 lan throw IllegalStateException.'],explain:`Bai tap mo phong compare-and-set version o cap database. Loi hay gap: doc version mot lan truoc vong lap (thi sau xung dot lan thu sau van dung version cu, fail mai); ghi gia tri cu (dat gia=200) thay cong delta (ghi de thay doi cua A); retry trong cung transaction (da rollback-only). O ung dung thong thuong, moi lan thu la transaction moi (doc entity moi tu DB), vong retry o bean ngoai @Transactional, gioi han 3 lan co backoff + jitter.`,}],check:[{q:'Hai request cung doc version=5, A luu thanh cong (version=6), B luu voi version=5. Dieu xay ra?',options:['B thanh cong vi sua cot khac','B bi OptimisticLockException vi UPDATE WHERE version=5 anh huong 0 hang','B tu dong retry','B ghi de A'],answer:1,explain:'@Version them dieu kien WHERE version=? vao UPDATE. Khi A da tang version len 6, cau UPDATE cua B voi version=5 khong khop hang nao, 0 row affected, Hibernate nem OptimisticLockException.'},{q:'Retry sau ObjectOptimisticLockingFailureException (Spring dich tu OptimisticLockException) phai lam gi?',options:['Gui lai UPDATE voi version cu','Mo transaction moi, doc entity (version moi), ap dung lai y dinh, gioi han so lan','Xoa cot version de het loi','Bat exception va thu lai trong cung transaction'],answer:1,explain:'Version cu chac chan fail. Transaction hien da rollback-only khong the tiep tuc. Phai mo transaction moi, doc state moi, ap dung lai y dinh, co gioi han. Xoa version quay lai lost update.'},{q:'Khi nao tra 409 thay vi retry?',options:['Xung dot tai cao tam thoi','Du lieu da doi can nguoi dung xem lai (sua form)','Lan thu dau that bai','Khi dung pessimistic lock'],answer:1,explain:'Retry chi hop cho xung dot tam thoi do tranh chap. Neu du lieu da doi (gia moi), retry mu ghi de y dinh nguoi dung -> tra 409 de ho xem lai va quyet duan.'},{q:'@Version duoc kiem tra khi merge entity detached co the su dung cho form web mo lau khong?',options:['Khong, merge khong kiem tra version','Co; version cu cua object detached bi tu choi, co ich cho form web mo lau','Chi khi co cascade','Chi tren PostgreSQL'],answer:1,explain:'Khi merge, Hibernate so sanh version cua object truyen vao voi DB. Neu object co version cu hon DB, merge bi tu choi bang OptimisticLockException. Form web mo 10 phut roi submit la truong hop kinh dien.'}],related:['jpa-003'],tags:['optimistic locking','@Version','lost update','retry','detached','409']
  }
,
{
  id:'lesson-jpa-023',track:'jpa',order:23,title:'Entity lifecycle callbacks: @PrePersist, @PostLoad, @PreUpdate, @PostUpdate, @PreRemove, @PostRemove',level:'senior',minutes:30,
  goals:['Hiểu thứ tự và thời điểm chạy của 6 callback vòng đời entity','Biết callback nào chạy trong flush, callback nào chạy sau commit','Hiểu callback không được phép truy cập EntityManager hay gọi query (trừ @PostLoad trong session)','Mô phỏng persistence context phát hiện thay đổi và gọi callback đúng thứ tự'],
  body:`### Tóm tắt: JPA định nghĩa 6 callback vòng đời cho entity, được kích hoạt tại các mốc cụ thể của persistence context. Thứ tự: @PrePersist → @PostPersist (sau flush, trước commit), @PreRemove → @PostRemove (sau flush, trước commit), @PreUpdate → @PostUpdate (lúc flush). @PostLoad chạy sau khi entity được nạp vào context. Callback KHÔNG được gọi EntityManager, persist/remove/merge, hay query — vi phạm sẽ gây lỗi hoặc hành vi không xác định. Hiểu thứ tự này giúp debug "tại sao @PreUpdate không chạy khi tôi mong đợi" và tránh side effect trong callback.

### Các callback vòng đời chi tiết

JPA (và Hibernate) hỗ trợ 6 annotation callback được đặt trên method của entity hoặc trong class listener riêng ({@EntityListeners}). Chúng chạy tại các mốc của **persistence context** (EntityManager/Session), không phải transaction database.

| Callback | Khi nào chạy | Chạy bao nhiêu lần | Chú ý |
|---|---|---|---|
| {{@PrePersist}} | Ngay khi gọi {{em.persist(entity)}} chuyển entity từ transient sang managed | 1 lần mỗi khi persist entity mới | Entity chưa có id nếu dùng GENERATED; có thể gán giá trị mặc định ở đây |
| {{@PostPersist}} | Sau flush, khi INSERT đã được gửi xuống DB | 1 lần | Entity đã có id; KHÔNG được gọi em.persist/merge/remove/query |
| {{@PreRemove}} | Ngay khi gọi {{em.remove(entity)}} trên entity managed | 1 lần | Entity vẫn còn managed; có thể dọn dữ liệu liên quan |
| {{@PostRemove}} | Sau flush, khi DELETE đã được gửi | 1 lần | Entity sẽ thành detached sau commit |
| {{@PreUpdate}} | Lúc flush, khi entity managed có field thay đổi so với snapshot | Có thể nhiều lần (mỗi flush) | Chạy sau khi so sánh snapshot (entity đã dirty), trước khi sinh UPDATE |
| {{@PostUpdate}} | Lúc flush, SAU khi UPDATE đã được sinh và snapshot đã cập nhật | Có thể nhiều lần | Chạy SAU khi snapshot đã ghi đè |
| {{@PostLoad}} | Sau khi entity được nạp vào context (find, query, refresh) | 1 lần mỗi lần nạp | Chạy TRƯỚC khi entity trả về cho ứng dụng |

### Thứ tự thực thi trong một flush

Khi {{flush()}} được gọi (tự động hoặc thủ công), Hibernate duyệt các entity managed theo thứ tự: **removed → newly persisted → dirty updates**. Callback chạy theo thứ tự sau:

1. Các entity ở trạng thái **removed**: {{@PreRemove}} (đã chạy ở {{remove()}}) → sinh DELETE → {{@PostRemove}}
2. Các entity **mới persist** (chưa có snapshot): {{@PrePersist}} (nếu chưa chạy ở {{persist()}}) → sinh INSERT → {{@PostPersist}}
3. Các entity **managed có thay đổi** (dirty): so snapshot → {{@PreUpdate}} → sinh UPDATE → cập nhật snapshot → {{@PostUpdate}}

{{@PostLoad}} chạy **riêng biệt** khi entity được nạp ({{find}}, query, {{refresh}}), không trong flush.

### Ví dụ minh hoạ

~~~java
@Entity
@EntityListeners(AuditListener.class)
class Order {
    @Id @GeneratedValue Long id;
    String status;
    LocalDateTime createdAt;
    LocalDateTime updatedAt;
    int version;

    @PrePersist
    void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    @PostLoad
    void onLoad() {
        // có thể khởi tạo transient field, cache tính toán
    }
}
~~~

Khi {{persist(new Order())}} → {{@PrePersist}} chạy ngay, gán {{createdAt}}, {{updatedAt}}. Lúc {{flush()}} → {{@PostPersist}} chạy sau INSERT.

Khi load Order → {{@PostLoad}} chạy. Khi đổi {{status}} rồi {{flush()}} → so snapshot → {{@PreUpdate}} (cập nhật {{updatedAt}}) → UPDATE → {{@PostUpdate}}.

### Quy tắc vàng: KHÔNG được dùng EntityManager trong callback

Spec JPA cấm gọi {{EntityManager}} (persist, merge, remove, find, query, flush...) trong **bất kỳ** lifecycle callback nào. Vi phạm sẽ gây:
- {{javax.persistence.PersistenceException}} hoặc {{IllegalStateException}}
- Deadlock hoặc transaction không xác định
- Hành vi khác nhau giữa các provider (Hibernate, EclipseLink...)

Nếu cần ghi log audit, gửi sự kiện, hãy dùng **ApplicationEventPublisher** của Spring (phát event, listener xử lý ở transaction riêng) hoặc ghi vào bảng audit bằng **database trigger** / **Hibernate Envers**.

### Callback listener tách riêng

Thay vì viết method trên entity (gây rối logic nghiệp vụ), thường tách ra class listener:

~~~java
class AuditListener {
    @PrePersist
    void onPrePersist(Object entity) { ... }
    @PostLoad
    void onPostLoad(Object entity) { ... }
}
~~~

Đăng ký bằng {{@EntityListeners(AuditListener.class)}} trên entity hoặc cấu hình toàn cục trong {{orm.xml}}.

### Bẫy production hay gặp

- **@PrePersist chạy 1 lần**: ngay khi gọi {{persist()}}, entity chuyển từ transient sang managed. Code nên idempotent vì có thể được gọi lại qua cascade.
- **@PostLoad chạy khi refresh**: {{em.refresh(entity)}} nạp lại từ DB → {{@PostLoad}} chạy lại. Nếu logic trong {{@PostLoad}} tốn kém (tính toán phức tạp), refresh sẽ chậm.
- **Gọi query trong @PostLoad**: vi phạm spec, có thể gây đệ quy vô hạn hoặc deadlock. Chỉ được đọc field của entity, không được load association lazy (vì Session đang bận).
- **Quên @PostUpdate không chạy khi không dirty**: chỉ entity có field thay đổi mới chạy {{@PreUpdate}}/{{@PostUpdate}}. Entity chỉ đọc không chạy.
- **Transaction rollback**: các callback {{@PostPersist}}/{{@PostUpdate}}/{{@PostRemove}} đã chạy trong flush, nhưng rollback sau đó sẽ hủy SQL. Đừng dựa vào callback để làm side effect bất khả kháng (gửi email, gọi API ngoài).

### Ví dụ đời thực: audit log tự động

Hệ thống cần ghi log mọi thay đổi Order. Sai: ghi log trong {{@PostUpdate}} → rollback vẫn để log rác. Đúng: dùng **Spring ApplicationEvent** trong callback, listener {{@TransactionalEventListener(phase = AFTER_COMMIT)}} mới ghi log. Hoặc dùng **Hibernate Envers** (tự tạo bảng audit, không cần code).

### Trả lời mẫu khi phỏng vấn

"JPA có 6 callback: @PrePersist/@PostPersist, @PreRemove/@PostRemove, @PreUpdate/@PostUpdate, và @PostLoad. @PrePersist chạy ngay khi persist(), @PostPersist chạy sau flush khi INSERT đã xong. @PreUpdate/@PostUpdate bọc quanh so snapshot và UPDATE lúc flush. @PostLoad chạy sau khi entity nạp vào context. Tuyệt đối không được gọi EntityManager trong callback — dùng Spring event listener (AFTER_COMMIT) cho side effect. Bẫy: @PrePersist có thể chạy 2 lần, @PostLoad chạy lại khi refresh, rollback không undo callback đã chạy."

### Liên hệ phỏng vấn

1. **@PrePersist và @PostPersist khác nhau ở chỗ nào?** — @PrePersist chạy NGAY khi gọi persist() (entity chuyển sang managed), @PostPersist chạy SAU flush khi INSERT đã được gửi xuống DB. Entity lúc @PrePersist chưa chắc đã có id (nếu GENERATED), lúc @PostPersist thì đã có.

2. **Tại sao không được gọi EntityManager trong callback?** — Spec cấm vì persistence context đang ở giữa quá trình flush/transition; gọi persist/merge/query có thể gây deadlock, đệ quy, hoặc transaction inconsistent. Dùng Spring event listener phát event, xử lý sau commit.

3. **@PostLoad chạy khi nào, và có chạy khi refresh() không?** — Chạy sau entity được nạp vào context (find, JPQL query, refresh). CÓ chạy khi refresh() vì refresh nạp lại entity từ DB.

4. **Entity managed đổi field, flush chạy callback nào theo thứ tự nào?** — so snapshot → @PreUpdate → sinh UPDATE → cập nhật snapshot → @PostUpdate. Nếu entity không dirty thì không chạy callback nào."`,
  exercises:[{title:'Mô phỏng persistence context với lifecycle callback',prompt:`Cài {{LifecycleContext}} mô phỏng persistence context chạy callback theo đúng thứ tự JPA. Entity {{Item}} có {{id}}, {{name}}, {{version}}.
- {{load(id, name, version)}}: nạp entity, lưu snapshot, gọi callback {{@PostLoad}} (ghi nhận "PostLoad" vào log).
- {{persist(item)}}: chuyển entity sang managed, gọi {{@PrePersist}} (ghi "PrePersist").
- {{setName(id, name)}}: đổi name, đánh dấu dirty.
- {{flush()}}: duyệt managed theo thứ tự load. Với entity dirty: so snapshot, gọi {{@PreUpdate}} (ghi "PreUpdate"), sinh UPDATE, cập nhật snapshot, gọi {{@PostUpdate}} (ghi "PostUpdate"). Với entity mới persist: gọi {{@PrePersist}} (nếu chưa gọi), sinh INSERT, gọi {{@PostPersist}} (ghi "PostPersist"). Với entity removed: gọi {{@PreRemove}} (ghi "PreRemove"), sinh DELETE, gọi {{@PostRemove}} (ghi "PostRemove"). Trả về danh sách SQL.
- {{remove(id)}}: đánh dấu entity removed.
- {{callbacks()}}: trả về log callback theo thứ tự đã gọi.`,starter:`class Item {long id;String name;int version;Item(long i,String n,int v){id=i;name=n;version=v;}}
class LifecycleContext {
    List<String> log=new ArrayList<>();
    Map<Long,Item> managed=new LinkedHashMap<>();
    Map<Long,String[]> snap=new HashMap<>();
    Set<Long> removed=new HashSet<>();
    Set<Long> newlyPersisted=new HashSet<>();
    Item load(long id,String name,int version){throw new UnsupportedOperationException("TODO");}
    void persist(Item item){throw new UnsupportedOperationException("TODO");}
    void setName(long id,String name){throw new UnsupportedOperationException("TODO");}
    void remove(long id){throw new UnsupportedOperationException("TODO");}
    List<String> flush(){throw new UnsupportedOperationException("TODO");}
    List<String> callbacks(){return log;}}`,tests:`public class Main {
    static int passed=0,total=0;
    static void check(String name,boolean ok,String detail){total++;if(ok){passed++;System.out.println("PASS "+name);}else System.out.println("FAIL "+name+": "+detail);}
    public static void main(String[] args){
        LifecycleContext ctx=new LifecycleContext();
        ctx.load(1,"A",0);
        check("load calls PostLoad",ctx.callbacks().equals(List.of("PostLoad:1")),"log="+ctx.callbacks());
        ctx.setName(1,"B");
        List<String> sql=ctx.flush();
        check("dirty entity: PreUpdate -> PostUpdate",ctx.callbacks().subList(1,3).equals(List.of("PreUpdate:1","PostUpdate:1")),"log="+ctx.callbacks());
        check("flush returns UPDATE",sql.equals(List.of("UPDATE item SET name='B' WHERE id=1")),"sql="+sql);
        LifecycleContext ctx2=new LifecycleContext();
        Item n=new Item(2,"N",0);
        ctx2.persist(n);
        List<String> sql2=ctx2.flush();
        check("new persist: PrePersist -> PostPersist",ctx2.callbacks().equals(List.of("PrePersist:2","PostPersist:2")),"log="+ctx2.callbacks());
        check("flush returns INSERT",sql2.equals(List.of("INSERT INTO item(id,name,version) VALUES(2,'N',0)")),"sql="+sql2);
        LifecycleContext ctx3=new LifecycleContext();
        ctx3.load(3,"X",0);
        ctx3.remove(3);
        List<String> sql3=ctx3.flush();
        check("removed: PreRemove -> PostRemove",ctx3.callbacks().equals(List.of("PostLoad:3","PreRemove:3","PostRemove:3")),"log="+ctx3.callbacks());
        check("flush returns DELETE",sql3.equals(List.of("DELETE FROM item WHERE id=3")),"sql="+sql3);
        System.out.println("RESULT "+passed+"/"+total);
    }
}`,reference:`class Item {long id;String name;int version;Item(long i,String n,int v){id=i;name=n;version=v;}}
class LifecycleContext {
    List<String> log=new ArrayList<>();
    Map<Long,Item> managed=new LinkedHashMap<>();
    Map<Long,String[]> snap=new HashMap<>();
    Set<Long> removed=new HashSet<>();
    Set<Long> newlyPersisted=new HashSet<>();
    Item load(long id,String name,int version){
        Item it=managed.get(id);
        if(it!=null)return it;
        it=new Item(id,name,version);
        managed.put(id,it);
        snap.put(id,new String[]{name,String.valueOf(version)});
        log.add("PostLoad:"+id);
        return it;
    }
    void persist(Item item){
        if(managed.containsKey(item.id)||snap.containsKey(item.id))throw new IllegalArgumentException("not transient");
        managed.put(item.id,item);
        newlyPersisted.add(item.id);
        log.add("PrePersist:"+item.id);
    }
    void setName(long id,String name){
        Item it=managed.get(id);
        if(it!=null)it.name=name;
    }
    void remove(long id){
        Item it=managed.get(id);
        if(it!=null){removed.add(id);log.add("PreRemove:"+id);}
    }
    List<String> flush(){
        List<String> sql=new ArrayList<>();
        for(Item it:new ArrayList<>(managed.values())){
            if(removed.contains(it.id)){
                sql.add("DELETE FROM item WHERE id="+it.id);
                log.add("PostRemove:"+it.id);
                removed.remove(it.id);
                managed.remove(it.id);
                snap.remove(it.id);
                continue;
            }
            String[] old=snap.get(it.id);
            if(old==null){
                newlyPersisted.remove(it.id);
                sql.add("INSERT INTO item(id,name,version) VALUES("+it.id+",'"+it.name+"',"+it.version+")");
                snap.put(it.id,new String[]{it.name,String.valueOf(it.version)});
                log.add("PostPersist:"+it.id);
            }else if(!Objects.equals(old[0],it.name)){
                log.add("PreUpdate:"+it.id);
                sql.add("UPDATE item SET name='"+it.name+"' WHERE id="+it.id);
                snap.put(it.id,new String[]{it.name,String.valueOf(it.version)});
                log.add("PostUpdate:"+it.id);
            }
        }
        return sql;
    }
    List<String> callbacks(){return log;}
}`,hints:['load: PostLoad sau khi đưa vào managed và lưu snapshot.','persist: chỉ thêm vào managed, PrePersist chạy NGAY (không chờ flush).','flush: thứ tự 1) removed (PreRemove đã chạy ở remove()), 2) newly persisted, 3) dirty updates.','PreUpdate/PostUpdate bọc quanh sinh UPDATE; so sánh snapshot đã xảy ra trước @PreUpdate.','PrePersist chạy 2 lần: lần 1 ở persist(), lần 2 ở flush() nếu chưa persist trước đó — test kỳ vọng PrePersist chỉ chạy 1 lần (ở persist()).','PostPersist/PostRemove chạy SAU khi SQL được sinh (trong flush).'],explain:`Bài tập ép bạn tách bạch: persist() chỉ đăng ký entity, PrePersist chạy ngay; flush() mới sinh SQL và chạy PostPersist/PreUpdate/PostUpdate/PreRemove/PostRemove. Lỗi hay gặp: PrePersist chạy trong flush thay vì persist(); PreUpdate chạy cho entity không dirty; quên PostRemove sau DELETE; thứ tự callback sai (PostLoad phải trước PreUpdate khi load rồi sửa).`,
}],check:[{q:'@PrePersist chạy khi nào?',options:['Khi entity được nạp từ database','Ngay khi gọi em.persist(entity)','Lúc flush, trước khi sinh INSERT','Sau commit'],answer:1,explain:'@PrePersist chạy ngay khi entity chuyển từ transient sang managed (gọi persist()), KHÔNG chờ flush. @PostPersist mới chạy sau flush khi INSERT đã được sinh.'},{q:'Entity đã managed, bạn đổi một field. Callback nào chạy lúc flush?',options:['@PreUpdate rồi @PostUpdate','@PrePersist rồi @PostPersist','@PostLoad','@PreRemove'],answer:0,explain:'Entity managed đổi field → dirty → flush chạy @PreUpdate, so snapshot, sinh UPDATE, cập nhật snapshot, chạy @PostUpdate.'},{q:'@PostLoad chạy khi nào?',options:['Sau khi gọi em.persist()','Sau khi entity được nạp vào persistence context (find, query, refresh)','Sau commit','Trước flush'],answer:1,explain:'@PostLoad chạy sau khi entity được tạo và đưa vào context (load từ DB). Nó chạy MỘT LẦN mỗi lần entity được nạp, trước bất kỳ callback nào khác.'},{q:'Trong @PreUpdate bạn gọi em.persist(entityMới). Điều gì xảy ra?',options:['Entity mới được persist bình thường','Lỗi hoặc hành vi không xác định — callback KHÔNG được gọi EntityManager','Entity mới được gán vào transaction hiện tại','Hibernate tự defer persist sau flush'],answer:1,explain:'Spec JPA cấm gọi EntityManager (persist, remove, merge, query) trong bất kỳ lifecycle callback nào. Việc làm này gây lỗi hoặc hành vi không xác định tuỳ provider.'}],
related:['jpa-013','jpa-014'],
tags:['lifecycle callback','@PrePersist','@PostLoad','@PreUpdate','@PostUpdate','@PreRemove','@PostRemove']
},
{
  id:'lesson-jpa-024',track:'jpa',order:24,title:'Pessimistic locking: SELECT FOR UPDATE, NOWAIT, SKIP LOCKED và deadlock',level:'senior',minutes:30,
  goals:['Phân biệt PESSIMISTIC_WRITE, PESSIMISTIC_READ, PESSIMISTIC_FORCE_INCREMENT và khi dùng cái nào','Hiểu NOWAIT và SKIP LOCKED tránh chờ vô tận khi hàng đã bị khóa','Mô phỏng deadlock hai transaction khóa ngược thứ tự và cách phá vỡ bằng thứ tự khóa nhất quán','Biết pessimistic lock giữ lock DB suốt transaction, khác optimistic lock chỉ kiểm tra lúc ghi'],
  body:`### Tóm tắt: Pessimistic locking (khoá bi quan) lấy khóa database NGAY KHI ĐỌC (SELECT ... FOR UPDATE), giữ khóa suốt transaction, chặn người khác sửa/xóa hàng đó. Khác với @Version (optimistic) chỉ kiểm tra lúc ghi. Có 3 chế độ: PESSIMISTIC_WRITE (SELECT FOR UPDATE — khóa độc quyền, dùng cho sửa/xóa), PESSIMISTIC_READ (SELECT FOR SHARE — khóa chia sẻ, dùng cho đọc nhưng muốn chặn ghi), PESSIMISTIC_FORCE_INCREMENT (giống WRITE nhưng tăng @Version). NOWAIT ném exception ngay nếu hàng đang bị khóa; SKIP LOCKED bỏ qua hàng bị khóa (dùng cho hàng đợi). Deadlock xảy ra khi 2 transaction khóa 2 hàng theo thứ tự ngược — giải pháp: LUÔN khóa theo thứ tự id nhất quán.

### Pessimistic locking là gì và khác optimistic locking ở đâu

**Optimistic locking (@Version)**: không giữ khóa khi đọc. Hai transaction cùng đọc, cùng sửa trong RAM, lúc flush mới kiểm tra version. Nếu version đã đổi → exception. Ưu: không block, không deadlock, phù hợp đọc nhiều ghi ít, form mở lâu. Nhược: phải retry hoặc trả 409 khi xung đột.

**Pessimistic locking**: lấy khóa **ngay khi đọc** (SELECT ... FOR UPDATE). Transaction nắm khóa hàng đó cho đến khi commit/rollback. Transaction khác muốn sửa hàng đó phải **chờ** cho đến khi khóa được giải phóng (hoặc timeout). Ưu: đảm bảo không có xung đột ghi (serialize truy cập), phù hợp hàng "nóng" tranh chấp cao. Nhược: giữ lock DB, có thể chờ, timeout, deadlock; connection pool bị chiếm.

Khi nào chọn cái nào:
- @Version: đọc nhiều ghi ít, form web mở lâu, xung đột hiếm.
- PESSIMISTIC_WRITE: trừ tồn kho, đặt vé, bộ đếm, cập nhật hàng nóng — tranh chấp cao, xử lý nhanh.
- PESSIMISTIC_READ: đọc nhưng muốn chặn người khác ghi (ví dụ kiểm tra số dư trước khi chuyển khoản, đừng cho ai trừ tiền lúc đang kiểm tra).

### Ba chế độ pessimistic lock trong JPA

| Chế độ | SQL (PostgreSQL) | Ý nghĩa | Dùng khi nào |
|---|---|---|---|
| {{PESSIMISTIC_WRITE}} | {{SELECT ... FOR UPDATE}} | Khóa độc quyền (exclusive). Chặn cả đọc FOR SHARE và ghi FOR UPDATE. | Sửa/xóa hàng, cần serialize hoàn toàn. |
| {{PESSIMISTIC_READ}} | {{SELECT ... FOR SHARE}} | Khóa chia sẻ (shared). Cho phép đọc FOR SHARE khác, chặn FOR UPDATE. | Chỉ đọc nhưng muốn chặn ghi (ví dụ kiểm tra điều kiện trước khi ghi). |
| {{PESSIMISTIC_FORCE_INCREMENT}} | {{SELECT ... FOR UPDATE}} + tăng @Version | Giống WRITE nhưng ÉP tăng version ngay cả khi entity không đổi field. | Muốn invalid L2 cache hoặc trigger optimistic lock cho transaction khác đang giữ entity cũ. |

Cách dùng trong Spring Data JPA:
~~~java
@Lock(LockModeType.PESSIMISTIC_WRITE)
@Query("SELECT o FROM Order o WHERE o.id = :id")
Optional<Order> findForUpdate(@Param("id") Long id);

// Hoặc dùng EntityManager trực tiếp
Order o = em.find(Order.class, id, LockModeType.PESSIMISTIC_WRITE);
~~~

### NOWAIT và SKIP LOCKED: tránh chờ vô tận

Mặc định {{SELECT ... FOR UPDATE}} sẽ **block** (chờ) nếu hàng đang bị transaction khác khóa. Trong production, chờ vô tận là rủi ro: connection pool cạn, request treo, cascade timeout.

Hai mệnh đề bổ sung (PostgreSQL, Oracle, SQL Server 2019+, MySQL 8.0+):

1. **NOWAIT**: Nếu hàng đang bị khóa → ném exception ngay ({{PessimisticLockingFailureException}} trong Spring, {{LockException}} trong Hibernate). Dùng khi không muốn chờ, muốn fail-fast để client retry hoặc báo lỗi người dùng.
2. **SKIP LOCKED**: Nếu hàng đang bị khóa → **bỏ qua hàng đó**, không trả về trong kết quả, **không lỗi**. Dùng cho **worker queue** (hàng đợi việc): nhiều worker cùng {{SELECT ... FOR UPDATE SKIP LOCKED LIMIT 10}}, mỗi worker lấy batch việc chưa bị ai lock, xử lý song song không đụng nhau.

Ví dụ worker queue:
~~~java
@Query("SELECT t FROM Task t WHERE t.status = 'PENDING' ORDER BY t.createdAt")
@Lock(LockModeType.PESSIMISTIC_WRITE)
// Cần native query hoặc Hibernate-specific hint cho SKIP LOCKED
List<Task> fetchBatch(@Param("size") int size);
~~~
(Hibernate 6 hỗ trợ {{LockOptions.setSkipLocked(true)}} qua Session hoặc custom query hint.)

### Deadlock: khi hai transaction khóa ngược thứ tự

Deadlock (chết chóc) xảy ra khi:
- Transaction A khóa hàng 1, rồi muốn khóa hàng 2.
- Transaction B khóa hàng 2, rồi muốn khóa hàng 1.
Cả hai chờ nhau mãi. Database phát hiện và chọn một nạn nhân (ví dụ A) rollback, ném {{DeadlockLoserDataAccessException}} (Spring) / {{LockAcquisitionException}} (Hibernate).

**Quy tắc vàng tránh deadlock: LUÔN khóa các hàng theo THỨ TỰ ID TĂNG DẦN (hoặc bất kỳ thứ tự cố định nào) ở mọi transaction.**

Ví dụ sai:
~~~java
// Tx A
em.find(Order.class, 1, WRITE); // lock 1
em.find(Order.class, 2, WRITE); // lock 2

// Tx B (chạy song song)
em.find(Order.class, 2, WRITE); // lock 2
em.find(Order.class, 1, WRITE); // lock 1 -> DEADLOCK
~~~

Ví dụ đúng (cả hai lock theo 1 → 2):
~~~java
// Tx A
em.find(Order.class, 1, WRITE);
em.find(Order.class, 2, WRITE);

// Tx B
em.find(Order.class, 1, WRITE); // chờ A giải phóng 1
em.find(Order.class, 2, WRITE); // chờ A giải phóng 2
// Không deadlock, chỉ chờ tuần tự
~~~

Trong code thực tế: khi cần lock nhiều hàng, **sắp xếp id trước khi lock**. Nếu dùng JPQL {{WHERE id IN (...)}}, Hibernate không đảm bảo thứ tự lock — nên lock thủ công trong vòng lặp theo id đã sort, hoặc dùng native query {{ORDER BY id FOR UPDATE}}.

### Lock timeout

Cấu hình timeout cho pessimistic lock (tránh chờ quá lâu):
- PostgreSQL: {{SET lock_timeout = '5s'}} (session) hoặc cấu hình trong {{postgresql.conf}}.
- MySQL: {{innodb_lock_wait_timeout}} (mặc định 50s).
- Hibernate: {{javax.persistence.lock.timeout}} (ms) — hint truyền vào {{em.find}} hoặc {{Query.setHint}}.

Khi timeout, ném {{PessimisticLockingFailureException}} / {{LockAcquisitionException}}. Phải catch và retry (transaction mới) hoặc trả lỗi cho client.

### PESSIMISTIC_FORCE_INCREMENT: khi nào dùng

Chế độ này giống {{PESSIMISTIC_WRITE}} ({{SELECT ... FOR UPDATE}}) nhưng **bắt buộc tăng @Version** ngay cả khi entity không đổi field nào. Hữu ích khi:
- Muốn **invalid second-level cache** cho entity này (cache dựa trên version).
- Muốn transaction khác đang giữ entity cũ (version cũ) bị **OptimisticLockException** khi flush → buộc họ đọc lại state mới.
- Logic nghiệp vụ yêu cầu "bất kỳ ai đọc hàng này lúc này cũng phải thấy nó đã thay đổi".

Lưu ý: Tăng version làm tăng xung đột optimistic lock (false positive), chỉ dùng khi thực sự cần.

### Ví dụ đời thực: hệ thống trừ tồn kho

Hệ thống bán hàng, SKU hot được 1.000 request/giây cùng trừ tồn kho. Dùng @Version thì 999 request fail OptimisticLockException, retry liên tục → CPU DB tăng vọt, connection pool cạn. Chuyển sang pessimistic lock:
~~~java
@Transactional
public boolean tryReserve(long productId, int qty) {
    Product p = em.find(Product.class, productId, LockModeType.PESSIMISTIC_WRITE);
    if (p.getStock() < qty) return false;
    p.setStock(p.getStock() - qty);
    return true; // flush lúc commit, lock giải phóng
}
~~~
Kết quả: request xử lý tuần tự, không exception, throughput ổn định. Với SKU cold (ít tranh chấp), vẫn dùng @Version.

### Trả lời mẫu khi phỏng vấn

"Pessimistic locking lấy lock DB ngay khi đọc (SELECT FOR UPDATE), giữ suốt transaction. Ba chế độ: WRITE (FOR UPDATE — khóa độc quyền), READ (FOR SHARE — khóa chia sẻ, cho phép đọc cùng lúc), FORCE_INCREMENT (WRITE + tăng @Version). NOWAIT fail-fast ngay nếu hàng bị khóa; SKIP LOCKED bỏ qua hàng bị khóa (dùng cho worker queue). Deadlock xảy ra khi 2 transaction lock ngược thứ tự hàng — giải pháp: LUÔN lock theo thứ tự id tăng dần. Pessimistic phù hợp hàng nóng tranh chấp cao (trừ tồn kho, đặt vé); @Version phù hợp đọc nhiều ghi ít, form mở lâu."

### Liên hệ phỏng vấn

1. **PESSIMISTIC_WRITE sinh câu SQL gì?** — SELECT ... FOR UPDATE (khóa độc quyền). PESSIMISTIC_READ = SELECT ... FOR SHARE (khóa chia sẻ).

2. **NOWAIT và SKIP LOCKED khác nhau ở đâu?** — NOWAIT: hàng đang bị khóa → ném exception ngay (PessimisticLockingFailureException). SKIP LOCKED: hàng đang bị khóa → bỏ qua, không trả về hàng đó, không lỗi (dùng cho worker queue).

3. **Deadlock hai transaction khóa hàng 1 và 2. Transaction A lock 1 rồi 2, Transaction B lock 2 rồi 1. Cách tránh?** — Luôn lock theo thứ tự id nhất quán (tăng dần) ở mọi transaction. Nếu dùng JPQL IN (...), Hibernate không đảm bảo thứ tự → lock thủ công trong vòng lặp đã sort id.

4. **PESSIMISTIC_FORCE_INCREMENT làm gì thêm so với PESSIMISTIC_WRITE?** — Tăng cột @Version của entity ngay cả khi entity không đổi field — hữu ích để invalid L2 cache hoặc trigger optimistic lock cho transaction khác.

5. **Pessimistic lock khác optimistic lock (@Version) ở điểm cốt lõi nào?** — Pessimistic: lock DB lúc SELECT, giữ tới commit/rollback, chặn người khác. Optimistic: không lock lúc đọc, chỉ kiểm tra version lúc UPDATE."`,
  exercises:[{title:'Mô phỏng pessimistic lock: FOR UPDATE, NOWAIT, SKIP LOCKED, deadlock',prompt:`Mô phỏng database hàng {{Row}} (id, value, version). {{PessimisticDB}}:
- {{seed(id, value, version)}}: tạo hàng.
- {{selectForUpdate(id, mode, noWait, skipLocked)}}: mode ∈ {WRITE, READ}. Nếu hàng không tồn tại: trả null. Nếu hàng đang bị khóa bởi transaction KHÁC:
  - noWait=true: ném {{LockException}}.
  - skipLocked=true: trả null (bỏ qua).
  - mặc định: block (mô phỏng bằng cách trả về hàng nhưng đánh dấu wait — test không kiểm tra block).
  Nếu không bị khóa hoặc do CHÍNH transaction đó giữ: trả hàng, ghi nhận lock (mode, owner=transactionId).
- {{update(id, newValue, version)}}: nếu version khớp thì cập nhật, tăng version, trả true; nếu version không khớp (ai đó đã sửa) trả false.
- {{commit(txId)}}: giải phóng mọi lock của transaction.
- {{rollback(txId)}}: giải phóng lock, khôi phục giá trị (không cần mô phỏng chi tiết, chỉ giải phóng lock).
- {{locks()}}: trả map id → {mode, owner} hiện tại.`,starter:`class Row {long id;long value;int version;boolean locked;String lockMode;long lockOwner;Row(long i,long v,int ver){id=i;value=v;version=ver;}}
class LockException extends RuntimeException {}
class PessimisticDB {
    Map<Long,Row> rows=new HashMap<>();
    Map<Long,Set<Long>> txLocks=new HashMap<>(); // txId -> set of locked row ids
    void seed(long id,long value,int version){throw new UnsupportedOperationException("TODO");}
    Row selectForUpdate(long id,String mode,boolean noWait,boolean skipLocked,long txId){throw new UnsupportedOperationException("TODO");}
    boolean update(long id,long newValue,int expectedVersion){throw new UnsupportedOperationException("TODO");}
    void commit(long txId){throw new UnsupportedOperationException("TODO");}
    void rollback(long txId){throw new UnsupportedOperationException("TODO");}
    Map<Long,String> locks(){throw new UnsupportedOperationException("TODO");}}`,tests:`public class Main {
    static int passed=0,total=0;
    static void check(String name,boolean ok,String detail){total++;if(ok){passed++;System.out.println("PASS "+name);}else System.out.println("FAIL "+name+": "+detail);}
    public static void main(String[] args){
        PessimisticDB db=new PessimisticDB();
        db.seed(1,100,0);
        Row r1=db.selectForUpdate(1,"WRITE",false,false,1);
        check("tx1 locks row 1 WRITE",r1!=null && r1.locked && "WRITE".equals(r1.lockMode) && r1.lockOwner==1,"r1="+r1);
        Row r2=db.selectForUpdate(1,"WRITE",true,false,2);
        check("tx2 NOWAIT fails",r2==null,"should be null due to NOWAIT");
        Row r3=db.selectForUpdate(1,"READ",false,true,3);
        check("tx3 SKIP LOCKED skips",r3==null,"should be null due to SKIP LOCKED");
        db.commit(1);
        Row r4=db.selectForUpdate(1,"WRITE",false,false,2);
        check("after commit tx2 gets lock",r4!=null && r4.lockOwner==2,"r4="+r4);
        // deadlock simulation: txA lock 1 then 2, txB lock 2 then 1
        PessimisticDB db2=new PessimisticDB();
        db2.seed(1,10,0);db2.seed(2,20,0);
        db2.selectForUpdate(1,"WRITE",false,false,10);
        db2.selectForUpdate(2,"WRITE",false,false,20);
        Row a=db2.selectForUpdate(2,"WRITE",true,false,10); // tx10 NOWAIT on 2 (held by tx20)
        Row b=db2.selectForUpdate(1,"WRITE",true,false,20); // tx20 NOWAIT on 1 (held by tx10)
        check("both get NOWAIT exception",a==null && b==null,"a="+a+", b="+b);
        db2.commit(10);db2.commit(20);
        // consistent order avoids deadlock
        PessimisticDB db3=new PessimisticDB();
        db3.seed(1,10,0);db3.seed(2,20,0);
        db3.selectForUpdate(1,"WRITE",false,false,30);
        db3.selectForUpdate(2,"WRITE",false,false,30); // same tx, same order OK
        Row c=db3.selectForUpdate(1,"WRITE",true,false,40); // tx40 NOWAIT on 1 (held by tx30)
        check("tx40 waits/fails, no deadlock",c==null,"c="+c);
        db3.commit(30);
        Row d=db3.selectForUpdate(1,"WRITE",false,false,40);
        check("tx40 gets lock after tx30 commit",d!=null && d.lockOwner==40,"d="+d);
        System.out.println("RESULT "+passed+"/"+total);
    }
}`,reference:`class Row {long id;long value;int version;boolean locked;String lockMode;long lockOwner;Row(long i,long v,int ver){id=i;value=v;version=ver;}}
class LockException extends RuntimeException {}
class PessimisticDB {
    Map<Long,Row> rows=new HashMap<>();
    Map<Long,Set<Long>> txLocks=new HashMap<>();
    void seed(long id,long value,int version){
        rows.put(id,new Row(id,value,version));
    }
    Row selectForUpdate(long id,String mode,boolean noWait,boolean skipLocked,long txId){
        Row r=rows.get(id);
        if(r==null)return null;
        if(r.locked && r.lockOwner!=txId){
            if(noWait)return null;
            if(skipLocked)return null;
        }
        if(!r.locked || r.lockOwner==txId){
            r.locked=true;r.lockMode=mode;r.lockOwner=txId;
            txLocks.computeIfAbsent(txId,k->new HashSet<>()).add(id);
            return r;
        }
        return null; // blocked (simplified)
    }
    boolean update(long id,long newValue,int expectedVersion){
        Row r=rows.get(id);
        if(r==null||r.version!=expectedVersion)return false;
        r.value=newValue;r.version++;return true;
    }
    void commit(long txId){
        Set<Long> set=txLocks.remove(txId);
        if(set!=null)for(long id:set){Row r=rows.get(id);if(r!=null && r.lockOwner==txId){r.locked=false;r.lockMode=null;r.lockOwner=0;}}
    }
    void rollback(long txId){commit(txId);}
    Map<Long,String> locks(){
        Map<Long,String> out=new HashMap<>();
        for(Row r:rows.values())if(r.locked)out.put(r.id,r.lockMode+":"+r.lockOwner);
        return out;
    }
}`,hints:['selectForUpdate: kiểm tra row.locked && row.lockOwner!=txId. Nếu khóa bởi tx khác: NOWAIT/skipLocked trả null. Nếu không khóa hoặc do CHÍNH tx đó giữ: set locked, lockMode, lockOwner, thêm vào txLocks.','commit: duyệt txLocks[txId], giải phóng lock của các hàng đó.','update: so version, khớp thì cập nhật value và tăng version.','Deadlock test: tx10 giữ 1, muốn 2; tx20 giữ 2, muốn 1. Cả hai NOWAIT đều fail. Tránh bằng cách LUÔN lock theo thứ tự id tăng dần.'],explain:`Pessimistic lock lấy lock DB ngay khi đọc (FOR UPDATE), giữ suốt transaction. FOR UPDATE (WRITE) chặn cả đọc FOR SHARE và ghi; FOR SHARE (READ) cho phép đọc FOR SHARE khác nhưng chặn FOR UPDATE. NOWAIT trả exception ngay (LockException / PessimisticLockingFailureException), SKIP LOCKED bỏ qua hàng bị khóa (dùng cho worker queue). Deadlock: 2 transaction lock 2 hàng theo thứ tự ngược — luôn lock theo thứ tự id nhất quán để tránh.`,
}],check:[{q:'PESSIMISTIC_WRITE sinh câu SQL gì?',options:['SELECT ... FOR SHARE','SELECT ... FOR UPDATE','SELECT ... LOCK IN SHARE MODE','UPDATE ... WHERE version=?'],answer:1,explain:'PESSIMISTIC_WRITE = SELECT ... FOR UPDATE (khóa độc quyền). PESSIMISTIC_READ = SELECT ... FOR SHARE (khóa chia sẻ).'},{q:'NOWAIT và SKIP LOCKED khác nhau ở đâu?',options:['Giống nhau','NOWAIT ném exception ngay; SKIP LOCKED bỏ qua hàng bị khóa và tiếp tục','SKIP LOCKED ném exception; NOWAIT bỏ qua','Cả hai đều chờ vô tận'],answer:1,explain:'NOWAIT: hàng đang bị khóa → ném PessimisticLockingFailureException ngay. SKIP LOCKED: hàng đang bị khóa → bỏ qua, không trả về hàng đó, không lỗi.'},{q:'Deadlock hai transaction khóa hàng 1 và 2. Transaction A lock 1 rồi 2, Transaction B lock 2 rồi 1. Cách tránh?',options:['Tăng timeout','Luôn lock theo thứ tự id nhất quán (tăng dần)','Dùng NOWAIT cho cả hai','Dùng optimistic locking thay thế'],answer:1,explain:'Deadlock xảy ra do thứ tự lock ngược. Quy tắc vàng: LUÔN lock các hàng theo thứ tự id tăng dần (hoặc bất kỳ thứ tự cố định nào) ở mọi transaction.'},{q:'PESSIMISTIC_FORCE_INCREMENT làm gì thêm so với PESSIMISTIC_WRITE?',options:['Không có gì khác','Tăng cột @Version của entity','Chuyển sang SELECT FOR SHARE','Bỏ qua lock nếu entity chưa đổi'],answer:1,explain:'PESSIMISTIC_FORCE_INCREMENT giống WRITE (FOR UPDATE) nhưng ÉP tăng @Version ngay cả khi entity không đổi field — hữu ích khi muốn chắc chắn version tăng để invalid L2 cache hoặc trigger optimistic lock cho transaction khác.'}],
related:['jpa-011','jpa-018','jpa-020'],
tags:['pessimistic locking','SELECT FOR UPDATE','NOWAIT','SKIP LOCKED','deadlock','PESSIMISTIC_WRITE','PESSIMISTIC_READ']
},
{
 id:'lesson-jpa-025',track:'jpa',order:25,title:'FlushMode AUTO, COMMIT, MANUAL: truy vấn có kích hoạt flush không',level:'senior',minutes:30,
 goals:['Giải thích flush khác commit và dirty checking vẫn chạy thế nào với mọi FlushMode','Phân biệt AUTO, COMMIT, MANUAL và hệ quả: truy vấn thấy dữ liệu mới hay dữ liệu cũ','Mô phỏng persistence context hai chế độ để thấy truy vấn có flush trước hay không','Biết bẫy flush ẩn làm chậm truy vấn và bẫy quên flush với MANUAL'],
 body:`**Tóm tắt:** {{FlushMode}} quyết định **khi nào** Hibernate gửi các câu SQL đang chờ (INSERT, UPDATE, DELETE) xuống database. Mặc định {{AUTO}}: trước mỗi truy vấn JPQL/HQL có thể bị ảnh hưởng, Hibernate tự **flush** để truy vấn thấy dữ liệu mới nhất. {{COMMIT}} chỉ flush lúc commit, nên truy vấn trong cùng transaction có thể đọc **dữ liệu cũ**. {{MANUAL}} không tự flush, phải gọi {{flush()}} bằng tay. Chọn sai gây hai bẫy: truy vấn thấy dữ liệu cũ, hoặc flush một lô entity khổng lồ ngay giữa lúc xử lý.

### Flush, commit và dirty checking: ôn lại nhanh
Sửa entity managed chỉ đổi object trong RAM. Đến lúc **flush**, Hibernate so entity với snapshot (bản sao giá trị lúc load) và sinh UPDATE cho field đã đổi — đó là **dirty checking**. **Commit** kết thúc transaction và tự gây flush trước. FlushMode không đổi cách dirty checking so sánh, nó chỉ điều khiển **thời điểm** flush tự động xảy ra.

### Ba chế độ và hệ quả
| FlushMode | Tự flush khi nào | Hệ quả thực tế |
|---|---|---|
| {{AUTO}} (mặc định) | trước commit; trước truy vấn JPQL/HQL có thể bị ảnh hưởng | truy vấn luôn thấy thay đổi đang chờ; đổi lại có thể flush một lô lớn ngay trước truy vấn |
| {{COMMIT}} | chỉ trước commit | truy vấn trong cùng transaction đọc **dữ liệu cũ**; phải tự flush khi cần |
| {{MANUAL}} | không tự flush, kể cả commit | kiểm soát hoàn toàn; quên flush thì thay đổi mất âm thầm |

### Cơ chế từng bước: truy vấn kích hoạt auto-flush
1. Bạn load và sửa vài entity (dirty, chưa có SQL nào được gửi).
2. Bạn chạy truy vấn, ví dụ {{SELECT r FROM Row r WHERE r.value > 50}}.
3. Với {{AUTO}}, Hibernate thấy có thay đổi đang chờ trên bảng liên quan nên **flush trước**, rồi mới chạy SQL. Kết quả phản ánh cả thay đổi chưa commit.
4. Với {{COMMIT}}, Hibernate **không** flush; truy vấn chạy trên state database hiện tại nên có thể không thấy thay đổi của chính bạn.
5. Lần flush kế (lúc commit hoặc khi gọi {{flush()}}) mới thực sự gửi UPDATE.

### Ví dụ minh hoạ
~~~text
AUTO:   setValue(1,100) -> query(value>50) [flush: UPDATE id=1] -> trả [1]
COMMIT: setValue(1,100) -> query(value>50) [không flush]     -> trả []  (DB vẫn 10)
        commit()          -> [flush: UPDATE id=1]
~~~

### Khi nào dùng chế độ nào
Giữ {{AUTO}} cho hầu hết code nghiệp vụ vì an toàn. Dùng {{COMMIT}} hoặc {{MANUAL}} khi bạn chắc truy vấn không cần thấy thay đổi đang chờ và muốn tránh flush ẩn tốn kém (ví dụ đọc cấu hình trong một transaction dài đang tích nhiều entity dirty). Lưu ý native query và JDBC không được auto-flush đảm bảo như JPQL; cần chắc chắn thì gọi {{em.flush()}} trước.

### Lỗi hay gặp
- **Truy vấn thấy dữ liệu cũ**: dùng {{COMMIT}} rồi thắc mắc vì sao {{findAll}} không thấy entity vừa sửa. Chữa: gọi {{flush()}} trước truy vấn hoặc giữ {{AUTO}}.
- **Flush ẩn làm chậm**: một truy vấn đơn giản bỗng mất vài giây vì trước đó tích luỹ 50.000 entity dirty; auto-flush phải so snapshot và gửi hết. Chia lô, flush rồi clear.
- **Quên flush với {{MANUAL}}**: thay đổi nằm trong RAM, commit không gửi gì, mất dữ liệu âm thầm.

### Trả lời mẫu khi phỏng vấn
"FlushMode điều khiển thời điểm Hibernate gửi SQL đang chờ. AUTO (mặc định) flush trước commit và trước truy vấn JPQL/HQL bị ảnh hưởng, nên truy vấn thấy dữ liệu mới; COMMIT chỉ flush lúc commit nên truy vấn giữa chừng đọc dữ liệu cũ; MANUAL không tự flush. Tôi giữ AUTO cho code nghiệp vụ, chỉ chuyển COMMIT/MANUAL khi cần tránh flush ẩn tốn kém, và luôn nhớ native query không được auto-flush đảm bảo."

### Liên hệ phỏng vấn
Câu hay gặp: "Flush khác commit thế nào, và FlushMode ảnh hưởng gì?" Trả lời: flush gửi SQL nhưng transaction còn mở (rollback được), commit kết thúc transaction; AUTO flush trước truy vấn nên thấy dữ liệu mới, COMMIT thì không. Điểm cộng: nêu bẫy flush ẩn làm chậm truy vấn khi tích nhiều entity dirty, và cách chữa bằng chia lô flush rồi clear.`,
 exercises:[{title:'Mini persistence context: AUTO flush trước query, COMMIT thì không',prompt:`Cài {{MiniPC}} mô phỏng persistence context với hai chế độ {{FlushMode}}:
- {{MiniPC(mode)}}: mode là "AUTO" hoặc "COMMIT".
- {{load(id, value)}}: nếu id đã được quản lý thì trả về **cùng object** cũ (bỏ qua value truyền vào); nếu chưa thì tạo {{Row}}, đưa vào identity map (giữ thứ tự load), lưu snapshot (bản sao value) và "database" nội bộ.
- {{setValue(id, value)}}: nếu entity đang được quản lý thì đổi value trong RAM (chưa sinh SQL); nếu không thì bỏ qua.
- {{query(predicate)}}: nếu mode là "AUTO" thì gọi {{flush()}} trước (Hibernate auto-flush trước truy vấn); nếu "COMMIT" thì **không** flush. Sau đó duyệt "database" theo thứ tự id tăng dần, trả về danh sách id có value thoả predicate.
- {{flush()}}: với mỗi entity theo thứ tự load, nếu value khác snapshot thì ghi câu {{"UPDATE row SET value=<v> WHERE id=<id>"}} vào sqlLog, cập nhật database và snapshot.
- {{commit()}}: gọi {{flush()}} rồi xoá identity map và snapshot.
- {{sqlLog()}}: trả về danh sách câu SQL đã sinh.`,
 starter:`class Row {long id;int value;Row(long i,int v){id=i;value=v;}}
class MiniPC {
    String mode;
    Map<Long,Integer> db = new TreeMap<>();
    Map<Long,Row> managed = new LinkedHashMap<>();
    Map<Long,Integer> snapshot = new HashMap<>();
    List<String> sqlLog = new ArrayList<>();
    MiniPC(String m){mode=m;}
    Row load(long id,int value){throw new UnsupportedOperationException("TODO");}
    void setValue(long id,int value){throw new UnsupportedOperationException("TODO");}
    List<Long> query(java.util.function.IntPredicate p){throw new UnsupportedOperationException("TODO");}
    void flush(){throw new UnsupportedOperationException("TODO");}
    void commit(){throw new UnsupportedOperationException("TODO");}
    List<String> sqlLog(){return sqlLog;}
}`,
 tests:`public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        MiniPC auto = new MiniPC("AUTO");
        auto.load(1, 10); auto.load(2, 20);
        auto.setValue(1, 100);
        List<Long> a = auto.query(v -> v > 50);
        check("AUTO: query thay thay doi dang cho", a.equals(List.of(1L)), "a=" + a);
        check("AUTO: flush sinh UPDATE truoc query", auto.sqlLog().equals(List.of("UPDATE row SET value=100 WHERE id=1")), "sql=" + auto.sqlLog());

        MiniPC commit = new MiniPC("COMMIT");
        commit.load(1, 10); commit.load(2, 20);
        commit.setValue(1, 100);
        List<Long> c = commit.query(v -> v > 50);
        check("COMMIT: query khong thay thay doi", c.isEmpty(), "c=" + c);
        check("COMMIT: chua co SQL", commit.sqlLog().isEmpty(), "sql=" + commit.sqlLog());
        commit.commit();
        check("COMMIT: flush luc commit", commit.sqlLog().equals(List.of("UPDATE row SET value=100 WHERE id=1")), "sql=" + commit.sqlLog());

        MiniPC dirty = new MiniPC("AUTO");
        dirty.load(1, 10); dirty.load(2, 20);
        dirty.setValue(1, 11); dirty.setValue(1, 10);
        dirty.flush();
        check("doi lai gia tri cu khong dirty", dirty.sqlLog().isEmpty(), "sql=" + dirty.sqlLog());

        MiniPC multi = new MiniPC("AUTO");
        multi.load(1, 10); multi.load(2, 20);
        multi.setValue(1, 11); multi.setValue(2, 22);
        multi.flush();
        check("chi entity doi moi sinh UPDATE", multi.sqlLog().equals(List.of("UPDATE row SET value=11 WHERE id=1", "UPDATE row SET value=22 WHERE id=2")), "sql=" + multi.sqlLog());
        multi.flush();
        check("flush lan 2 trong", multi.sqlLog().size() == 2, "sql=" + multi.sqlLog());

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
 reference:`class Row {long id;int value;Row(long i,int v){id=i;value=v;}}
class MiniPC {
    String mode;
    Map<Long,Integer> db = new TreeMap<>();
    Map<Long,Row> managed = new LinkedHashMap<>();
    Map<Long,Integer> snapshot = new HashMap<>();
    List<String> sqlLog = new ArrayList<>();
    MiniPC(String m){mode=m;}
    Row load(long id,int value){
        Row r=managed.get(id);
        if(r!=null)return r;
        r=new Row(id,value);managed.put(id,r);snapshot.put(id,value);db.put(id,value);return r;
    }
    void setValue(long id,int value){Row r=managed.get(id);if(r!=null)r.value=value;}
    List<Long> query(java.util.function.IntPredicate p){
        if(mode.equals("AUTO"))flush();
        List<Long> out=new ArrayList<>();
        for(Map.Entry<Long,Integer> e:db.entrySet())if(p.test(e.getValue()))out.add(e.getKey());
        return out;
    }
    void flush(){
        for(Row r:managed.values()){
            if(r.value!=snapshot.get(r.id)){
                sqlLog.add("UPDATE row SET value="+r.value+" WHERE id="+r.id);
                db.put(r.id,r.value);snapshot.put(r.id,r.value);
            }
        }
    }
    void commit(){flush();managed.clear();snapshot.clear();}
    List<String> sqlLog(){return sqlLog;}
}`,
 hints:['load giữ identity map (LinkedHashMap) và snapshot là bản sao giá trị; setValue chỉ đổi RAM.','query: nếu mode AUTO thì gọi flush() trước, nếu COMMIT thì không; rồi duyệt database (TreeMap để id tăng dần) theo predicate.','flush so value với snapshot, sinh UPDATE chỉ entity đổi, rồi cập nhật database và snapshot; commit gọi flush rồi clear.'],
 explain:`Điểm mấu chốt là query có gọi flush trước hay không. AUTO gọi flush nên truy vấn thấy thay đổi đang chờ và sqlLog có UPDATE; COMMIT không flush nên truy vấn đọc database cũ (dữ liệu 10 chưa thành 100) và sqlLog còn rỗng cho tới commit. Bài tập cũng ôn dirty checking: đổi rồi đổi lại giá trị cũ thì không sinh UPDATE, và flush chỉ sinh câu cho entity thật sự đổi. Lỗi hay gặp: quên cập nhật snapshot sau flush (flush lặp lại), hoặc query luôn flush bất kể mode.`,
 }],
 check:[{q:'FlushMode mặc định của Hibernate là gì?',options:['AUTO','COMMIT','MANUAL','NEVER'],answer:0,explain:'Mặc định là AUTO: flush trước commit và trước truy vấn JPQL/HQL có thể bị ảnh hưởng, để truy vấn thấy dữ liệu mới nhất. COMMIT và MANUAL phải khai báo tường minh.'},{q:'Dùng {{COMMIT}}, sửa entity rồi chạy truy vấn JPQL trong cùng transaction. Truy vấn thấy gì?',options:['Thấy ngay thay đổi chưa flush','Dữ liệu cũ vì chưa flush (thay đổi nằm trong RAM)','Ném exception','Tự động chuyển sang AUTO'],answer:1,explain:'COMMIT chỉ flush lúc commit, nên trước đó database vẫn giữ giá trị cũ; truy vấn đọc dữ liệu cũ. Muốn thấy thay đổi phải gọi flush() trước hoặc giữ AUTO.'},{q:'Auto-flush (FlushMode AUTO) xảy ra khi nào?',options:['Chỉ khi gọi em.flush()','Trước commit và trước truy vấn JPQL/HQL có thể bị ảnh hưởng','Mỗi lần gọi setter','Khi mở transaction'],answer:1,explain:'AUTO flush trước commit và trước truy vấn JPQL/HQL liên quan tới bảng đang có thay đổi, để truy vấn thấy dữ liệu mới. Setter không flush, mở transaction không flush, và flush() thủ công là trường hợp riêng.'}],
 related:['jpa-002'],
 tags:['FlushMode','AUTO','COMMIT','MANUAL','flush','dirty checking']
},
{
 id:'lesson-jpa-026',track:'jpa',order:26,title:'Optimistic locking: merge entity detached, entity moi và 409 hay retry',level:'senior',minutes:30,
 goals:['Giải thích @Version sinh UPDATE có điều kiện version và vì sao 0 hàng ném OptimisticLockException','Hiểu merge entity detached từ form mở lâu kiểm tra version và entity mới version 0/null được INSERT','Biết retry theo ý định trong transaction mới, và khi nào trả 409 thay vì retry','Mô phỏng hai request sửa cùng bản ghi: phát hiện xung đột, merge, retry có giới hạn'],
 body:`**Tóm tắt:** {{Optimistic locking}} với {{@Version}} thêm cột version; mỗi UPDATE kèm {{WHERE version = ?}} và tăng version. Hai request cùng đọc version cũ rồi lưu: request sau ảnh hưởng 0 hàng → {{OptimisticLockException}} (Spring dịch thành {{ObjectOptimisticLockingFailureException}}). Với entity **detached** từ form web mở lâu, {{merge}} cũng kiểm tra version: object mang version cũ bị từ chối. Xử lý: ý định cộng/trừ an toàn thì retry bằng transaction mới, đọc version mới, áp dụng lại **ý định**; dữ liệu người dùng đã xem (sửa form) thì trả **409**.

### Lost update và vì sao version chặn được
Hai nhân viên cùng mở sản phẩm tồn kho 10, version 5. A lưu trước: {{UPDATE ... SET stock=7, version=6 WHERE id=? AND version=5}} khớp 1 hàng. B lưu sau với version 5: câu UPDATE ảnh hưởng 0 hàng vì database đã version 6 → Hibernate ném {{StaleObjectStateException}}, JPA bọc thành {{OptimisticLockException}}. Gọi là "optimistic" vì không giữ khoá trong lúc người dùng suy nghĩ; chỉ phát hiện xung đột lúc ghi. Câu UPDATE có điều kiện version là **compare-and-set nguyên tử** ở database, không có khe hở giữa kiểm tra và ghi.

### Entity detached và merge: bẫy form mở lâu
Mỗi request là một transaction riêng; sau commit, entity bạn giữ thành **detached**. Form web mở 10 phút: người dùng đọc version 5, người khác sửa thành version 6, rồi người dùng submit object mang version 5. {{merge}} (hoặc {{save}}) so version object với database, thấy lệch → từ chối bằng {{OptimisticLockException}}. Đây là bẫy phổ biến: nếu không bắt, API trả 500 thay vì 409.

### Entity mới: version 0 hoặc null
Với {{int}} nguyên thuỷ, entity mới có version 0; với {{Integer}} là null. Hibernate coi version 0/null là "chưa từng INSERT" nên {{merge}} sẽ INSERT và đặt version 1, không so sánh version. Khi mô phỏng, quy ước version 0 = entity mới.

### Retry theo ý định hay trả 409
| Tình huống | Xử lý |
|---|---|
| Hệ thống tự tính (cộng delta, trừ tồn kho) | retry: transaction mới, đọc version mới, áp dụng lại **ý định** (cộng delta), giới hạn 3 lần, backoff + jitter |
| Người dùng đã xem dữ liệu và ra quyết định (sửa form, duyệt giá) | trả **409** kèm version mới để giao diện tải lại, không retry mù |

Retry phải nằm **ngoài** method {{@Transactional}}: transaction cũ đã rollback-only. Bắt exception trong cùng transaction rồi thử lại là sai.

### Cơ chế từng bước
1. {{SELECT}} nạp entity kèm version, lưu snapshot.
2. Người dùng sửa form (không có khoá nào bị giữ).
3. Request A flush: UPDATE ... WHERE version=5 → 1 hàng → version 6.
4. Request B merge với version 5 → 0 hàng → exception.
5. B: nếu cộng delta → transaction mới, đọc v6, cộng, lưu; nếu sửa form → 409.

### Lỗi hay gặp
- **Retry trong cùng transaction**: đã rollback-only, vô ích.
- **Ghi lại kết quả cũ thay vì ý định**: {{setPrice(200)}} ghi đè thay đổi của A; phải cộng delta.
- **Không bắt exception khi merge detached**: trả 500 thay vì 409.
- **Hàng nóng** (bộ đếm mọi request): optimistic conflict liên tục; dùng UPDATE nguyên tử {{SET stock = stock - 1 WHERE stock > 0}} hoặc pessimistic lock.

### Trả lời mẫu khi phỏng vấn
"@Version thêm điều kiện version vào UPDATE; hai request cùng version, request sau 0 hàng → OptimisticLockException. Với form mở lâu, merge cũng kiểm tra version. Xử lý: hệ thống tự tính thì retry bằng transaction mới, đọc version mới, áp dụng lại ý định, giới hạn 3 lần; dữ liệu người dùng đã xem thì trả 409. Không retry trong cùng transaction, không ghi lại giá trị cũ."

### Liên hệ phỏng vấn
Câu hay gặp: "Retry sau OptimisticLockException thế nào, và khi nào trả 409?" Trả lời: transaction mới, đọc version mới, áp dụng lại ý định, có giới hạn; dữ liệu người dùng đã xem thì 409. Điểm cộng: nêu bẫy merge detached từ form mở lâu và entity mới version 0/null.`,
 exercises:[{title:'Hai request sua cung ban ghi: merge detached, phat hien xung dot va retry',prompt:`Mô phỏng optimistic locking cho entity {{Product}} (id, price, version) với {{EmSim}}:
- {{seed(id, price, version)}}: tạo hàng trong "database" nội bộ.
- {{find(id)}}: trả về **một object mới** (detached) mang giá trị hiện tại.
- {{merge(detached)}}: nếu {{detached.version == 0}} (entity mới, chưa INSERT) thì INSERT với version 1 và trả {{true}}; nếu version khác version trong database thì trả {{false}} và **không** đổi gì (giống UPDATE ... WHERE version = ? ảnh hưởng 0 hàng); nếu khớp thì áp dụng price, tăng version thêm 1 và trả {{true}}.
- {{Svc.formSubmit(em, detached)}}: gọi {{merge}} **một lần**, không retry (dữ liệu người dùng đã xem trên form).
- {{Svc.addWithRetry(em, id, delta, max)}}: thử tối đa {{max}} lần; mỗi lần {{find(id)}} (đọc version mới), cộng {{delta}} vào price, gọi {{merge}}; thành công thì dừng; hết {{max}} lần ném {{IllegalStateException}}.`,
 starter:`class Product {long id;int price;int version;Product(long i,int p,int v){id=i;price=p;version=v;}}
class EmSim {
    Map<Long,int[]> db=new HashMap<>();
    void seed(long id,int price,int version){db.put(id,new int[]{price,version});}
    Product find(long id){throw new UnsupportedOperationException("TODO");}
    boolean merge(Product d){throw new UnsupportedOperationException("TODO");}}
class Svc {
    boolean formSubmit(EmSim em,Product d){throw new UnsupportedOperationException("TODO");}
    boolean addWithRetry(EmSim em,long id,int delta,int max){throw new UnsupportedOperationException("TODO");}}`,
 tests:`public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        EmSim em = new EmSim();
        Product fresh = new Product(1, 100, 0);
        check("entity moi version 0 merge thanh INSERT", em.merge(fresh) && fresh.version == 1 && em.find(1).price == 100 && em.find(1).version == 1, "v=" + fresh.version);

        EmSim em2 = new EmSim(); em2.seed(1, 100, 1);
        Product a = em2.find(1); Product b = em2.find(1);
        a.price = 150;
        check("merge dau tien thanh cong version tang", em2.merge(a) && em2.find(1).version == 2 && em2.find(1).price == 150, "v=" + em2.find(1).version);
        b.price = 200;
        check("merge stale that bai khong ghi de", !em2.merge(b) && em2.find(1).price == 150 && em2.find(1).version == 2, "price=" + em2.find(1).price);

        EmSim em3 = new EmSim(); em3.seed(2, 100, 1);
        Svc svc = new Svc();
        check("addWithRetry cong delta doc version moi", svc.addWithRetry(em3, 2, 50, 3) && em3.find(2).price == 150 && em3.find(2).version == 2, "price=" + em3.find(2).price);

        EmSim em4 = new EmSim(); em4.seed(3, 100, 1);
        Product form = em4.find(3);
        Product other = em4.find(3); other.price = 180; em4.merge(other);
        form.price = 200;
        check("formSubmit stale that bai khong retry", !svc.formSubmit(em4, form) && em4.find(3).price == 180 && em4.find(3).version == 2, "price=" + em4.find(3).price);

        class FlakyEm extends EmSim { int calls; boolean merge(Product p){ if(calls++==0){int[]r=db.get(p.id);r[1]++;} return super.merge(p); } }
        FlakyEm flaky = new FlakyEm(); flaky.seed(4, 10, 1);
        boolean okF = svc.addWithRetry(flaky, 4, 25, 3);
        check("retry doc lai version sau xung dot", okF && flaky.find(4).price == 35 && flaky.calls == 2, "ok=" + okF + " price=" + flaky.find(4).price + " calls=" + flaky.calls);

        class BusyEm extends EmSim { int attempts; boolean merge(Product p){ attempts++; return false; } }
        BusyEm busy = new BusyEm(); busy.seed(5, 100, 1);
        boolean thrown = false;
        try { svc.addWithRetry(busy, 5, 5, 3); } catch (IllegalStateException e) { thrown = true; }
        check("give up after 3 attempts", thrown && busy.attempts == 3, "thrown=" + thrown + " attempts=" + busy.attempts);

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
 reference:`class Product {long id;int price;int version;Product(long i,int p,int v){id=i;price=p;version=v;}}
class EmSim {
    Map<Long,int[]> db=new HashMap<>();
    void seed(long id,int price,int version){db.put(id,new int[]{price,version});}
    Product find(long id){int[]r=db.get(id);return new Product(id,r[0],r[1]);}
    boolean merge(Product d){
        int[]r=db.get(d.id);
        if(d.version==0){db.put(d.id,new int[]{d.price,1});d.version=1;return true;}
        if(r==null||r[1]!=d.version)return false;
        r[0]=d.price;r[1]=d.version+1;d.version=r[1];return true;
    }
}
class Svc {
    boolean formSubmit(EmSim em,Product d){return em.merge(d);}
    boolean addWithRetry(EmSim em,long id,int delta,int max){
        for(int i=0;i<max;i++){
            Product p=em.find(id);      // doc version moi moi lan thu
            p.price=p.price+delta;      // ap dung lai y dinh (cong delta)
            if(em.merge(p))return true;
        }
        throw new IllegalStateException("conflict after "+max+" attempts");
    }
}`,
 hints:['merge: neu version 0 thi INSERT (entity moi); neu version khac db thi return false ngay, khong doi gi; khop thi ap dung va tang version.','addWithRetry moi lan thu find(id) doc version moi, cong delta roi merge; het max lan thi throw new IllegalStateException.','FlakyEm: lan merge dau tien tang version trong db (writer khac chen vao), lan thu hai doc version moi qua find thi thanh cong; BusyEm luu tra false nen sau max lan throw.'],
 explain:`merge mô phỏng compare-and-set version ở database: version 0 là entity mới nên INSERT; version lệch thì 0 hàng và trả false. Lỗi hay gặp: đọc version một lần trước vòng lặp (sau xung đột lần sau vẫn dùng version cũ, fail mãi); ghi lại giá trị cũ thay vì cộng delta (ghi đè thay đổi của người khác); retry trong cùng transaction (đã rollback-only). Ở ứng dụng thật, formSubmit trả false tương ứng HTTP 409 cho người dùng tải lại, còn addWithRetry là hệ thống tự tính nên retry an toàn.`,
 }],
 check:[{q:'Hai request cùng đọc version=5, A lưu thành công (version=6), B lưu với version=5. Điều gì xảy ra?',options:['B thành công vì sửa field khác','B bị OptimisticLockException vì UPDATE WHERE version=5 ảnh hưởng 0 hàng','B tự động retry','B ghi đè A'],answer:1,explain:'@Version thêm điều kiện WHERE version=? vào UPDATE. Khi A đã tăng version lên 6, câu UPDATE của B với version=5 không khớp hàng nào, 0 row affected, Hibernate ném OptimisticLockException.'},{q:'Retry sau OptimisticLockException phải làm gì?',options:['Gửi lại UPDATE với version cũ','Mở transaction mới, đọc version mới, áp dụng lại ý định, giới hạn số lần','Xoá cột version','Bắt exception rồi thử lại trong cùng transaction'],answer:1,explain:'Version cũ chắc chắn fail. Transaction hiện đã rollback-only nên không retry trong nó được. Phải mở transaction mới, đọc state mới, áp dụng lại ý định (cộng delta), có giới hạn. Xoá version quay lại lost update.'},{q:'Khi nào nên trả 409 thay vì retry?',options:['Xung đột tạm thời do tải cao','Dữ liệu người dùng đã xem và ra quyết định (sửa form)','Lần thử đầu fail','Khi dùng pessimistic lock'],answer:1,explain:'Retry chỉ hợp xung đột tạm thời. Nếu người dùng đã xem dữ liệu và quyết định dựa trên nó (sửa form, duyệt giá), retry mù sẽ ghi đè ý định của họ; trả 409 kèm version mới để họ tải lại.'}],
 related:['jpa-004'],
  tags:['optimistic locking','@Version','merge','detached','OptimisticLockException','409','retry']
},
{
  id:'lesson-jpa-027',track:'jpa',order:27,title:'Persistence context theo propagation: REQUIRED dùng chung, REQUIRES_NEW tách riêng',level:'senior',minutes:30,
  goals:['Giải thích persistence context gắn với transaction và vì sao mỗi transaction có context riêng','Phân biệt REQUIRED (join context đang mở) và REQUIRES_NEW (treo context ngoài, mở context mới)','Hiểu vì sao entity nạp ở transaction ngoài trở nên "cũ" trong context của REQUIRES_NEW và gây lost update','Biết truyền entity qua ranh giới propagation dễ gặp LazyInitializationException và cách tránh'],
  body:`### Tóm tắt
Mỗi transaction (mỗi {{@Transactional}}) có một **persistence context** riêng — vùng nhớ chứa các entity nó đang quản lý, kèm identity map và snapshot. Khi một method {{@Transactional}} gọi method {{@Transactional}} khác, **propagation** quyết định chúng dùng chung hay tách context: {{REQUIRED}} (mặc định) join context đang mở nên cả hai thấy cùng object; {{REQUIRES_NEW}} treo context ngoài rồi mở một context **mới**, nạp lại dữ liệu từ database. Vì thế entity nạp ở transaction ngoài, khi đưa vào inner REQUIRES_NEW, là một object khác, mang giá trị **cũ** (nạp trước khi outer kịp flush), và nếu inner commit trước rồi outer flush sau, thay đổi của inner dễ bị **ghi đè âm thầm** (lost update).

### Persistence context gắn với transaction
Persistence context (EntityManager của JPA, Session của Hibernate) là "bàn làm việc" của một transaction: entity nào đã load vào đây thì được theo dõi (managed), có snapshot, và flush sẽ so sánh để sinh SQL. Context này **không tự động chuyển sang transaction khác**: mỗi transaction mới (kể cả khi gọi lồng nhau) theo mặc định có bàn làm việc riêng. Hệ quả quan trọng: cùng một hàng database, đọc ở hai transaction khác nhau, cho **hai object Java khác nhau** ({{a1 != a2}}), vì identity map chỉ có phạm vi một context.

### REQUIRED và REQUIRES_NEW
- {{REQUIRED}} (mặc định): nếu đã có transaction đang mở thì **tham gia** vào nó, dùng chung persistence context. Entity nạp ở outer và inner là **cùng một instance**; mọi thay đổi dồn vào một flush duy nhất lúc commit ngoài cùng.
- {{REQUIRES_NEW}} (hoặc {{REQUIRES_NEW}} của Spring): **treo** (suspend) transaction/context đang mở, mở một transaction mới với persistence context mới, chạy xong commit (hoặc rollback) rồi khôi phục context cũ. Inner **không thấy** thay đổi chưa flush của outer, và outer **không thấy** thay đổi inner đã commit cho tới khi nạp lại.

| Propagation | Context | Entity outer trong inner | Thời điểm SQL |
|---|---|---|---|
| REQUIRED | dùng chung | cùng instance | một flush lúc commit ngoài |
| REQUIRES_NEW | context mới | instance khác, giá trị cũ | inner flush+commit riêng, outer flush sau |

### Vì sao entity outer thành "cũ" trong REQUIRES_NEW
~~~text
outer: find(2) -> doc DB "A", snapshot "A" (chua flush)
inner (REQUIRES_NEW): context moi -> find(2) doc DB "A" -> setName "B" -> flush ghi DB "B" -> commit
outer: setName "C" -> flush: snapshot "A" khac "C" -> UPDATE name='C' -> ghi de "B"
=> thay doi "B" cua inner bi mat (lost update)
~~~
Inner đọc từ database chứ không từ context outer, nên nó không thấy "B" hay bất kỳ giá trị tạm nào của outer. Khi outer flush sau, nó ghi đè bằng giá trị trong RAM của outer. Đây là bẫy kinh điển khi tách một đoạn xử lý thành REQUIRES_NEW (ví dụ ghi audit, ghi log giao dịch) rồi lại sửa tiếp entity cha ở outer.

### Truyền entity qua ranh giới propagation
Nếu inner REQUIRES_NEW trả về một entity cho outer, entity đó thuộc context inner đã đóng → **detached**. Outer không được theo dõi nó, và nếu association của nó là LAZY, truy cập sau khi inner commit sẽ ném {{LazyInitializationException}}. Cách đúng: inner trả về **DTO** (object dữ liệu thuần) hoặc id, outer tự nạp lại trong context của mình.

### Lỗi production hay gặp
- **Lost update qua REQUIRES_NEW**: inner ghi log/audit rồi outer ghi đè cùng hàng. Cần gộp vào một transaction, hoặc dùng khóa/điều kiện, hoặc để inner chỉ đọc.
- **Đọc thấy dữ liệu cũ trong inner**: inner REQUIRES_NEW không thấy thay đổi chưa commit của outer; nếu logic inner phụ thuộc dữ liệu outer vừa sửa sẽ sai.
- **LazyInitializationException khi trả entity từ inner**: entity detached, association lazy không tải được. Trả DTO.
- **Inner rollback không ảnh hưởng outer**: nếu inner REQUIRES_NEW rollback, outer vẫn commit — dễ nhầm là "đã rollback hết".

### Liên hệ phỏng vấn
Câu hay gặp: "REQUIRED và REQUIRES_NEW khác nhau thế nào về persistence context?" Trả lời: REQUIRED join transaction/context đang mở nên dùng chung identity map, một flush; REQUIRES_NEW treo context ngoài, mở context mới nạp lại từ DB, commit riêng. Hệ quả: entity outer thành detached/cũ trong inner, dễ lost update khi outer flush sau, và dễ LazyInitializationException khi truyền entity qua ranh giới — nên trả DTO. Thêm: inner rollback không rollback outer.`,
  exercises:[{title:'Propagation: REQUIRED dùng chung context, REQUIRES_NEW tách context',prompt:`Mô phỏng hai persistence context. Cho sẵn {{Db}} ({{read/write}} theo id), {{Acc}} (id, name) và {{Ctx}} (một context: {{find}} nạp vào identity map + snapshot, {{setName}}, {{flush}} sinh UPDATE cho field đổi và ghi xuống db, {{commit}} xoá context). Cài {{Sim}}:
- {{required(id, name)}}: mô phỏng {{REQUIRED}} — dùng **context ngoài** ({{outer}}): {{outer.find(id)}} rồi {{outer.setName(id, name)}}, trả về instance đó. Gọi nhiều lần cùng id phải trả **cùng instance**.
- {{requiresNew(id, name)}}: mô phỏng {{REQUIRES_NEW}} — tạo **context mới** từ {{db}}, {{find}} (nạp lại từ db), {{setName}}, {{flush}} (ghi xuống db), {{commit}}; trả về danh sách SQL inner đã sinh.
- {{flushOuter()}}: flush context ngoài, trả danh sách SQL.
- {{outerName(id)}}: tên hiện tại của entity trong context ngoài (null nếu chưa nạp).
- {{dbValue(id)}}: giá trị đang có trong db.`,
  starter:`class Db { java.util.Map<Long,String> rows=new java.util.HashMap<>(); String read(long id){return rows.get(id);} void write(long id,String v){rows.put(id,v);} }
class Acc { long id; String name; Acc(long i,String n){id=i;name=n;} }
class Ctx {
  Db db; java.util.Map<Long,Acc> managed=new java.util.LinkedHashMap<>(); java.util.Map<Long,String> snap=new java.util.HashMap<>();
  Ctx(Db d){db=d;}
  Acc find(long id){ Acc a=managed.get(id); if(a!=null)return a; a=new Acc(id,db.read(id)); managed.put(id,a); snap.put(id,a.name); return a; }
  void setName(long id,String n){ Acc a=managed.get(id); if(a!=null)a.name=n; }
  java.util.List<String> flush(){ java.util.List<String> out=new java.util.ArrayList<>(); for(Acc a:managed.values()){ String old=snap.get(a.id); if(!java.util.Objects.equals(old,a.name)){ out.add("UPDATE acc SET name='"+a.name+"' WHERE id="+a.id); db.write(a.id,a.name); snap.put(a.id,a.name);} } return out; }
  void commit(){ managed.clear(); snap.clear(); }
}
class Sim {
  Db db; Ctx outer;
  Sim(Db d){ db=d; outer=new Ctx(d); }
  Acc required(long id,String name){ throw new UnsupportedOperationException("TODO"); }
  java.util.List<String> requiresNew(long id,String name){ throw new UnsupportedOperationException("TODO"); }
  java.util.List<String> flushOuter(){ throw new UnsupportedOperationException("TODO"); }
  String outerName(long id){ throw new UnsupportedOperationException("TODO"); }
  String dbValue(long id){ throw new UnsupportedOperationException("TODO"); }
}`,
  tests:`public class Main {
    static int passed=0,total=0;
    static void check(String name,boolean ok,String detail){total++;if(ok){passed++;System.out.println("PASS "+name);}else System.out.println("FAIL "+name+": "+detail);}
    public static void main(String[] args){
        Db db=new Db(); db.write(1,"A");
        Sim s=new Sim(db);
        Acc a1=s.required(1,"B");
        Acc a2=s.required(1,"C");
        check("REQUIRED dung chung context (cung instance)", a1==a2, "a1==a2 la "+(a1==a2));
        java.util.List<String> sql=s.flushOuter();
        check("REQUIRED chi mot flush ghi gia tri cuoi", sql.equals(java.util.List.of("UPDATE acc SET name='C' WHERE id=1")) && "C".equals(s.dbValue(1)), "sql="+sql+", db="+s.dbValue(1));

        Db db2=new Db(); db2.write(2,"A");
        Sim s2=new Sim(db2);
        s2.required(2,"A");
        java.util.List<String> inner=s2.requiresNew(2,"B");
        check("REQUIRES_NEW commit doc lap xuong db", "B".equals(s2.dbValue(2)) && inner.size()==1, "db="+s2.dbValue(2)+", inner="+inner);
        check("context ngoai van giu gia tri cu (stale)", "A".equals(s2.outerName(2)), "outer="+s2.outerName(2));
        s2.required(2,"C");
        s2.flushOuter();
        check("flush ngoai ghi de, mat cap nhat cua inner", "C".equals(s2.dbValue(2)), "db="+s2.dbValue(2));
        System.out.println("RESULT "+passed+"/"+total);
    }
}`,
  reference:`class Db { java.util.Map<Long,String> rows=new java.util.HashMap<>(); String read(long id){return rows.get(id);} void write(long id,String v){rows.put(id,v);} }
class Acc { long id; String name; Acc(long i,String n){id=i;name=n;} }
class Ctx {
  Db db; java.util.Map<Long,Acc> managed=new java.util.LinkedHashMap<>(); java.util.Map<Long,String> snap=new java.util.HashMap<>();
  Ctx(Db d){db=d;}
  Acc find(long id){ Acc a=managed.get(id); if(a!=null)return a; a=new Acc(id,db.read(id)); managed.put(id,a); snap.put(id,a.name); return a; }
  void setName(long id,String n){ Acc a=managed.get(id); if(a!=null)a.name=n; }
  java.util.List<String> flush(){ java.util.List<String> out=new java.util.ArrayList<>(); for(Acc a:managed.values()){ String old=snap.get(a.id); if(!java.util.Objects.equals(old,a.name)){ out.add("UPDATE acc SET name='"+a.name+"' WHERE id="+a.id); db.write(a.id,a.name); snap.put(a.id,a.name);} } return out; }
  void commit(){ managed.clear(); snap.clear(); }
}
class Sim {
  Db db; Ctx outer;
  Sim(Db d){ db=d; outer=new Ctx(d); }
  Acc required(long id,String name){ Acc a=outer.find(id); outer.setName(id,name); return a; }
  java.util.List<String> requiresNew(long id,String name){ Ctx inner=new Ctx(db); inner.find(id); inner.setName(id,name); java.util.List<String> s=inner.flush(); inner.commit(); return s; }
  java.util.List<String> flushOuter(){ return outer.flush(); }
  String outerName(long id){ Acc a=outer.managed.get(id); return a==null?null:a.name; }
  String dbValue(long id){ return db.read(id); }
}`,
  hints:['required dùng chính context outer (không tạo context mới) — gọi nhiều lần cùng id trả cùng instance.','requiresNew phải tạo Ctx MỚI từ db, làm find/setName/flush/commit rồi trả SQL của inner.','outerName đọc từ outer.managed; dbValue đọc thẳng từ db (không qua context).'],
  explain:`REQUIRED dùng chung context nên hai lần required cùng id là cùng object và chỉ một flush ghi giá trị cuối. REQUIRES_NEW tạo context mới nạp lại từ db: inner commit "B" xuống db, nhưng context ngoài vẫn giữ "A" (stale); khi outer flush "C" nó ghi đè, làm mất "B" — đúng lost update khi tách transaction. Lỗi hay gặp: dùng outer cho required (không tách), hoặc requiresNew quên commit, hoặc outerName đọc từ db thay vì context ngoài.`,
  }],
  check:[{q:'Hai method {{@Transactional}} lồng nhau, method trong khai báo {{Propagation.REQUIRES_NEW}}. Persistence context của method trong thế nào?',options:['Dùng chung context với method ngoài','Treo context ngoài, mở context mới nạp lại từ database, commit riêng','Không có context, chạy không transaction','Dùng context của outermost'],answer:1,explain:'REQUIRES_NEW suspend context/transaction đang mở, tạo context mới, nạp lại dữ liệu từ DB, commit hoặc rollback độc lập rồi khôi phục context cũ. REQUIRED mới join context đang mở. Không có kiểu "không context", và REQUIRES_NEW không dùng context ngoài.'},{q:'Outer nạp entity name="A" (chưa flush). Inner REQUIRES_NEW sửa name="B" rồi commit. Outer sửa name="C" rồi commit. Kết quả cuối trong database?',options:['"B" vì inner commit sau',' "C" vì outer flush sau ghi đè, mất cập nhật "B" của inner','"A" vì không thay đổi','Lỗi OptimisticLockException'],answer:1,explain:'Inner đọc từ DB (thấy "A"), ghi "B" và commit. Outer vẫn giữ object "A" trong context của nó, sửa "C" rồi flush ghi đè "B" — lost update. Đây là lý do không nên tách một phần ghi rồi lại ghi tiếp cùng hàng ở outer.'},{q:'Inner REQUIRES_NEW trả về một entity cho outer. Rủi ro lớn nhất?',options:['Entity thành managed ở outer','Entity detached, association LAZY có thể ném LazyInitializationException khi truy cập','Tự động flush outer','Mất version'],answer:1,explain:'Entity thuộc context inner đã đóng nên detached; outer không theo dõi, và association lazy chưa tải sẽ lỗi khi truy cập. Cách đúng: inner trả DTO hoặc id, outer nạp lại trong context của mình.'}],
  related:['jpa-010','jpa-013'],
  tags:['propagation','REQUIRES_NEW','REQUIRED','persistence context','lost update','LazyInitializationException']
},
{
  id:'lesson-jpa-028',track:'jpa',order:28,title:'@Version và aggregate: version của cha không bảo vệ collection con',level:'senior',minutes:30,
  goals:['Hiểu @Version chỉ bảo vệ đúng một hàng (một row) chứ không bảo vệ cả aggregate cha-con','Biết sửa entity con KHÔNG tự tăng version của entity cha, nên version cha không phát hiện xung đột ở con','Phân biệt xung đột cùng một dòng con (per-child @Version bắt được) và bất biến trên nhiều dòng (cần lock cha hoặc constraint)','Chọn cách đúng: @Version cho từng dòng con, pessimistic lock cha khi sửa collection, hoặc ràng buộc DB cho invariant nhiều hàng'],
  body:`### Tóm tắt
{{@Version}} thêm điều kiện {{WHERE version = ?}} vào câu UPDATE của **một hàng**. Nó chỉ bảo vệ hàng đó, không bảo vệ cả cụm cha-con (aggregate). Khi bạn sửa một **entity con** (ví dụ một dòng của đơn hàng), version của **entity cha** không tự tăng, nên hai transaction cùng sửa **hai dòng con khác nhau** của cùng đơn đều thành công — không có xung đột, điều này đúng. Nhưng nếu có **bất biến trên nhiều dòng** (ví dụ "tổng số lượng phải bằng X", "mỗi đơn tối đa N dòng"), hai transaction đọc cùng trạng thái cũ, cùng kiểm tra rồi cùng ghi sẽ **cùng vượt qua kiểm tra** và làm vỡ bất biến — @Version của cha không cứu được vì cha không bị ghi. Cách đúng: @Version trên từng dòng con để bắt xung đột cùng dòng, và lock cha (pessimistic) hoặc ràng buộc DB (unique/check/trigger) cho bất biến nhiều dòng.

### @Version bảo vệ một hàng, không phải cả aggregate
Một đơn hàng {{Order}} có nhiều {{OrderLine}}. Nếu chỉ {{Order}} có {{@Version}}, thì:
- Hai transaction sửa **hai dòng khác nhau**: mỗi câu UPDATE chỉ đụng dòng con tương ứng, không đụng hàng {{orders}}, nên version cha giữ nguyên → cả hai thành công. Đây là hành vi **đúng**, vì hai dòng độc lập.
- Hai transaction sửa **cùng một dòng**: nếu dòng con không có {{@Version}}, câu UPDATE không có điều kiện version → transaction sau ghi đè transaction trước (lost update ở dòng con).

Vì vậy {{@Version}} phải đặt trên **từng dòng con** nếu muốn bảo vệ từng dòng. Version của cha chỉ bảo vệ chính hàng cha.

### Vì sao sửa con không tăng version cha
Khi bạn load {{Order}} rồi {{order.getLines().get(0).setQty(...)}} và flush, Hibernate chỉ sinh UPDATE cho bảng {{order_line}}. Hàng {{orders}} không đổi field nào nên không có UPDATE, version cha không tăng. Đây là điểm mấu chốt: **version cha không phản ánh thay đổi ở con**.

~~~text
T1 doc order v0, line10 v0
T2 doc order v0, line20 v0
T1: UPDATE order_line 10 (line10 v1)   -- order van v0
T2: UPDATE order_line 20 (line20 v1)   -- order van v0, khong xung dot
=> ca hai thanh cong (dung, hai dong doc lap)
~~~

### Bất biến trên nhiều dòng: @Version cha không cứu
Giả sử luật "mỗi đơn tối đa 2 dòng". Hai transaction cùng đọc đơn đang có 1 dòng, cùng thấy "1 < 2" nên cùng thêm một dòng → đơn có 3 dòng, vỡ luật. @Version của {{Order}} không giúp gì vì không transaction nào UPDATE hàng {{orders}}. Đây là **bất biến liên dòng**, cần:
- **Pessimistic lock cha** ({{SELECT ... FOR UPDATE}} trên {{orders}}) khi sửa collection, để hai transaction nối tiếp; hoặc
- **Ràng buộc DB**: unique/check constraint, hoặc trigger; hoặc
- **UPDATE nguyên tử có điều kiện** cho các invariant dạng số (ví dụ {{SET remaining = remaining - 1 WHERE remaining > 0}}).

### Khi nào version cha vẫn có ích
Nếu bạn **cố ý tăng version cha mỗi khi sửa con** (ví dụ {{UPDATE Order o SET o.version = o.version + 1}} hoặc HQL {{UPDATE VERSIONED}}), thì version cha phát hiện được "đơn đã đổi từ lúc tôi đọc", hữu ích cho form web mở lâu: người dùng sửa đơn, nếu đơn đã bị người khác chạm (kể cả sửa con), merge sẽ bị từ chối → trả 409. Nhưng cách này làm tăng xung đột giả (hai người sửa hai dòng khác nhau vẫn đụng nhau), nên chỉ dùng khi nghiệp vụ cần "bất kỳ thay đổi nào của đơn cũng phải xem lại".

### Bẫy production
- **Merge cha detached kèm collection**: form web gửi về {{Order}} đã có collection; {{merge}} có thể ghi đè các dòng con mà người khác vừa sửa, vì merge chép state của collection. Dùng @Version trên con hoặc tải lại.
- **Bỏ @Version trên entity con**: sửa cùng dòng mất cập nhật âm thầm.
- **Invariant nhiều dòng không có constraint**: chỉ kiểm tra ở tầng ứng dụng thì race vẫn lọt.
- **Tăng version cha bằng bulk JPQL quên {{UPDATE VERSIONED}}**: các transaction khác không phát hiện.

### Liên hệ phỏng vấn
Câu hay gặp: "@Version có bảo vệ được tính nhất quán của cả đơn hàng không?" Trả lời: không, @Version chỉ bảo vệ một hàng. Sửa con không tăng version cha, nên hai transaction sửa hai dòng khác nhau không xung đột (đúng), nhưng bất biến trên nhiều dòng (tổng, số lượng tối đa) thì @Version cha không cứu — cần pessimistic lock cha hoặc ràng buộc DB. Muốn bảo vệ từng dòng thì đặt @Version trên entity con. Thêm: merge cha detached kèm collection dễ ghi đè con; tăng version cha khi sửa con chỉ nên dùng khi nghiệp vụ yêu cầu.`,
  exercises:[{title:'@Version theo từng dòng: cùng dòng xung đột, khác dòng độc lập, invariant cha cần lock',prompt:'Mô phỏng aggregate {{Order}} (có {{version}} cha, {{status}}, danh sách {{Line}}) và {{Line}} (có {{version}} riêng). Cài {{Store}}:\n- {{setLineSku(lineId, sku, expLineVer, expOrderVer)}}: nếu {{order.version != expOrderVer}} trả {{"CONFLICT_PARENT"}}; nếu không tìm thấy line trả {{"NOT_FOUND"}}; nếu {{line.version != expLineVer}} trả {{"CONFLICT_LINE"}}; ngược lại đặt sku, tăng {{line.version}} thêm 1 và trả {{"OK"}}. **Sửa con KHÔNG tăng version cha.**\n- {{setStatus(newStatus, expOrderVer)}}: nếu {{order.version != expOrderVer}} trả {{"CONFLICT_PARENT"}}; ngược lại đặt status, tăng {{order.version}} thêm 1, trả {{"OK"}}.\n- {{orderVersion()}} và {{lineVersion(lineId)}} trả version hiện tại (lineVersion trả -1 nếu không có).',
  starter:`class Line { long id; String sku; int version; Line(long i,String s,int v){id=i;sku=s;version=v;} }
class Order { long id; int version; String status; java.util.List<Line> lines=new java.util.ArrayList<>(); Order(long i,int v,String st){id=i;version=v;status=st;} }
class Store {
  Order order;
  Store(Order o){order=o;}
  String setLineSku(long lineId,String sku,int expLineVer,int expOrderVer){ throw new UnsupportedOperationException("TODO"); }
  String setStatus(String newStatus,int expOrderVer){ throw new UnsupportedOperationException("TODO"); }
  int orderVersion(){ throw new UnsupportedOperationException("TODO"); }
  int lineVersion(long lineId){ throw new UnsupportedOperationException("TODO"); }
}`,
  tests:`public class Main {
    static int passed=0,total=0;
    static void check(String name,boolean ok,String detail){total++;if(ok){passed++;System.out.println("PASS "+name);}else System.out.println("FAIL "+name+": "+detail);}
    public static void main(String[] args){
        Order o=new Order(1,0,"NEW");
        o.lines.add(new Line(10,"A",0));
        o.lines.add(new Line(20,"B",0));
        Store s=new Store(o);
        check("sua dong 10 lan dau OK", "OK".equals(s.setLineSku(10,"A2",0,0)), "line10 v="+s.lineVersion(10));
        check("sua dong KHAC van OK vi version cha chua doi", "OK".equals(s.setLineSku(20,"B2",0,0)) && s.orderVersion()==0, "order v="+s.orderVersion());
        check("sua LAI dong 10 voi version cu -> CONFLICT_LINE", "CONFLICT_LINE".equals(s.setLineSku(10,"A3",0,0)), "phai CONFLICT_LINE");
        check("sua dong 10 voi version dung -> OK", "OK".equals(s.setLineSku(10,"A3",1,0)) && s.lineVersion(10)==2, "line10 v="+s.lineVersion(10));
        check("doi trang thai cha voi version 0 -> OK (khong thay con vua doi)", "OK".equals(s.setStatus("SHIPPED",0)) && s.orderVersion()==1, "order v="+s.orderVersion());
        check("doi trang thai lan 2 voi version 0 -> CONFLICT_PARENT", "CONFLICT_PARENT".equals(s.setStatus("CANCELLED",0)), "phai CONFLICT_PARENT");
        check("version cuoi: cha=1, line10=2, line20=1", s.orderVersion()==1 && s.lineVersion(10)==2 && s.lineVersion(20)==1, "order="+s.orderVersion()+", l10="+s.lineVersion(10)+", l20="+s.lineVersion(20));
        System.out.println("RESULT "+passed+"/"+total);
    }
}`,
  reference:`class Line { long id; String sku; int version; Line(long i,String s,int v){id=i;sku=s;version=v;} }
class Order { long id; int version; String status; java.util.List<Line> lines=new java.util.ArrayList<>(); Order(long i,int v,String st){id=i;version=v;status=st;} }
class Store {
  Order order;
  Store(Order o){order=o;}
  String setLineSku(long lineId,String sku,int expLineVer,int expOrderVer){
    if(order.version!=expOrderVer) return "CONFLICT_PARENT";
    for(Line l:order.lines){
      if(l.id==lineId){
        if(l.version!=expLineVer) return "CONFLICT_LINE";
        l.sku=sku; l.version++; return "OK";
      }
    }
    return "NOT_FOUND";
  }
  String setStatus(String newStatus,int expOrderVer){
    if(order.version!=expOrderVer) return "CONFLICT_PARENT";
    order.status=newStatus; order.version++; return "OK";
  }
  int orderVersion(){ return order.version; }
  int lineVersion(long lineId){ for(Line l:order.lines) if(l.id==lineId) return l.version; return -1; }
}`,
  hints:['setLineSku: kiểm tra version cha trước (CONFLICT_PARENT), rồi tìm line; version line lệch thì CONFLICT_LINE.','Khi sửa line thành công, CHỈ tăng line.version, tuyệt đối không đụng order.version.','setStatus kiểm tra version cha, khớp thì tăng order.version; orderVersion/lineVersion chỉ đọc.'],
  explain:`Bài tập tách bạch hai loại version: version cha (order) và version từng dòng con (line). Sửa con chỉ tăng version con nên hai dòng khác nhau không xung đột, nhưng cùng một dòng thì lần hai CONFLICT_LINE. Vì order.version không đổi sau khi sửa con, một client giữ version cha 0 vẫn đổi được status (thấy dữ liệu cha "cũ" so với con) — minh hoạ vì sao invariant nhiều dòng cần lock cha hoặc constraint. Lỗi hay gặp: tăng version cha trong setLineSku (làm hai dòng khác nhau cũng xung đột giả), hoặc quên kiểm tra version cha nên CONFLICT_PARENT không bao giờ xảy ra.`,
  }],
  check:[{q:'{{@Version}} trên {{Order}} có bảo vệ được collection {{OrderLine}} không?',options:['Có, version cha tăng khi con đổi','Không; @Version chỉ bảo vệ một hàng, sửa con không tăng version cha','Có, nếu dùng cascade','Chỉ khi fetch EAGER'],answer:1,explain:'@Version thêm điều kiện version vào UPDATE của chính hàng đó. Sửa entity con chỉ UPDATE bảng con, không đụng hàng cha, nên version cha không tăng và không phát hiện xung đột ở con. Muốn bảo vệ từng dòng phải đặt @Version trên entity con.'},{q:'Hai transaction sửa hai dòng con KHÁC nhau của cùng đơn (chỉ cha có @Version). Điều gì xảy ra?',options:['Transaction thứ hai bị OptimisticLockException','Cả hai thành công vì không đụng hàng cha, version cha giữ nguyên','Cả hai đều rollback','Hibernate tự gộp thành một UPDATE'],answer:1,explain:'Mỗi câu UPDATE chỉ đụng dòng con tương ứng; hàng cha không đổi nên version cha không tăng, không có xung đột. Đây là hành vi đúng vì hai dòng độc lập. Xung đột chỉ xảy ra khi cùng sửa một dòng (cần @Version trên con) hoặc khi có invariant nhiều dòng.'},{q:'Luật "mỗi đơn tối đa 2 dòng", hai transaction cùng thêm dòng khi đơn đang có 1 dòng. @Version cha không cứu. Cách đúng?',options:['Đặt @Version trên collection','Pessimistic lock cha (SELECT FOR UPDATE) hoặc ràng buộc DB (unique/check/trigger)','Đổi sang EAGER','Bỏ @Version'],answer:1,explain:'Đây là bất biến liên dòng: cả hai đọc trạng thái cũ, cùng kiểm tra "1<2" rồi cùng ghi. @Version cha không giúp vì không ai UPDATE hàng cha. Cần pessimistic lock cha để nối tiếp, hoặc constraint/trigger ở DB. @Version trên collection không tồn tại; EAGER và bỏ @Version không liên quan.'}],
  related:['jpa-004','jpa-022'],
  tags:['@Version','aggregate','optimistic locking','collection','invariant','pessimistic lock']
},
{
  id:'lesson-jpa-029',track:'jpa',order:29,title:'StatelessSession: batch insert/update không dùng persistence context',level:'senior',minutes:30,
  goals:['Hiểu StatelessSession không có persistence context, không có identity map, snapshot, dirty checking hay cascade','Biết khi nào chọn StatelessSession thay vì flush+clear chunk: import hàng triệu dòng, ETL, đồng bộ dữ liệu','Mô phỏng StatelessSession: insert/update thẳng xuống DB, tự quản lý id, không tự flush, hiệu năng O(1) mỗi entity','Phân biệt @DynamicInsert, @DynamicUpdate với StatelessSession: @DynamicInsert có tác dụng, @DynamicUpdate không'],
  body:`### Tóm tắt
{{StatelessSession}} (Hibernate: {{SessionFactory.openStatelessSession()}}) là phiên bản "mảnh" của Session: **không có persistence context**, không identity map, không snapshot, không dirty checking, không cascade, không first-level cache, không second-level cache (mặc định), không proxy lazy loading. Nó gửi INSERT/UPDATE/DELETE **ngay lập tức** xuống database khi bạn gọi {{insert()}}, {{update()}}, {{delete()}}. Vì vậy nó tiết kiệm RAM và CPU so với Session thông thường, phù hợp cho **import hàng triệu dòng, ETL, đồng bộ dữ liệu một chiều**. Nhưng bạn mất các tiện ích: phải tự quản id, tự flush, không cascade, entity không được quản lý sau khi lưu.
 
### Session vs StatelessSession: so sánh nhanh
| Đặc điểm | Session (EntityManager) | StatelessSession |
|---|---|---|
| Persistence context | Có (identity map, snapshot) | **Không** |
| Dirty checking | Tự động lúc flush | **Không** (phải gọi update() thủ công) |
| Cascade PERSIST/MERGE/REMOVE | Có | **Không** |
| Lazy loading | Có (proxy) | **Không** (trả null hoặc ném lỗi) |
| First-level cache | Có | **Không** |
| Second-level cache | Có | Mặc định không (có thể bật) |
| Flush | Tự động (trước commit/query) | **Không tự động** (chỉ khi bạn gọi) |
| Hiệu năng import lớn | Cần flush+clear chunk | **Tốt hơn: O(1) mỗi entity, không phình RAM** |
 
### Khi nào dùng StatelessSession
- Import/ETL hàng triệu dòng: không cần identity map, không cần dirty checking, muốn throughput tối đa.
- Đồng bộ dữ liệu một chiều (CDC, replication): đọc từ nguồn, ghi vào đích, không cần quản lý state.
- Bulk update/delete có điều kiện: update/delete hàng loạt mà không load entity vào context.
- Báo cáo chỉ đọc (read-only) với số lượng lớn: không cần cache, không cần proxy.
 
### Khi nào KHÔNG dùng StatelessSession
- Logic nghiệp vụ phức tạp cần cascade, lazy loading, dirty checking.
- Transaction cần rollback entity đã persist (StatelessSession insert/update đi thẳng DB, rollback chỉ tác động transaction DB, không khôi phục object Java).
- Cần second-level cache hoặc query cache.
- Cần optimistic locking kiểu stateful đầy đủ (StatelessSession.update() vẫn tự tăng @Version và thêm WHERE version=?, nhưng không có snapshot lúc load).
 
### Cách dùng trong Spring/Hibernate
~~~java
@PersistenceUnit
EntityManagerFactory emf;

@Transactional
public void importMillions(List<RawRow> rows) {
    try (StatelessSession session = emf.unwrap(SessionFactory.class).openStatelessSession()) {
        Transaction tx = session.beginTransaction();
        try {
            int count = 0;
            for (RawRow r : rows) {
                session.insert(toEntity(r));   // INSERT ngay lập tức
                if (++count % 1000 == 0) {
                    session.flush();           // flush thủ công theo chunk
                }
            }
            tx.commit();
        } catch (Exception e) {
            tx.rollback();
            throw e;
        }
    }
}
~~~
 
### Lưu ý quan trọng
- **Id generation**: với {{GenerationType.IDENTITY}}, {{insert()}} vẫn chạy INSERT ngay để lấy id. Với {{SEQUENCE}}, Hibernate xin id từ sequence trước (có thể pooled), rồi INSERT.
- **@DynamicInsert**: có tác dụng với StatelessSession (chỉ đưa cột không null vào INSERT).
- **@DynamicUpdate**: **không** tác dụng vì StatelessSession không có dirty checking — bạn gọi {{update(entity)}} thì nó gửi UPDATE toàn bộ cột.
- **Version**: {{update(entity)}} **tự tăng @Version** (nếu entity có @Version) và thêm điều kiện {{WHERE version = ?}} theo version đang có trên entity; nếu version ở DB đã khác thì UPDATE ảnh hưởng 0 hàng và Hibernate ném {{StaleObjectStateException}}. Khác stateful session ở chỗ không có snapshot lúc load.
- **Batch**: cấu hình {{hibernate.jdbc.batch_size}} và {{hibernate.order_inserts}} vẫn hoạt động: các INSERT/UPDATE liên tiếp cùng bảng sẽ được gom batch.
- **Transaction**: StatelessSession vẫn cần transaction DB ({{session.beginTransaction()}}), rollback chỉ huỷ SQL đã gửi, không khôi phục object Java.
 
### Ví dụ đời thực: đồng bộ 5 triệu sản phẩm từ ERP sang e-commerce
Team cần đồng bộ danh mục 5 triệu sản phẩm mỗi đêm từ ERP. Dùng Session + flush+clear chunk 1000: mất 45 phút, heap 2GB, full GC 12 lần. Chuyển sang StatelessSession + batch_size=100 + order_inserts=true: mất 18 phút, heap 300MB, không full GC. Nguyên nhân: không identity map, không snapshot, không dirty checking, INSERT thẳng xuống DB, batch gom 100 câu một lần. Trade-off: không rollback được object Java, không cascade (phải tự insert con) — nhưng đây là ETL một chiều, rủi ro chấp nhận được.
 
### Trả lời mẫu khi phỏng vấn
"StatelessSession không có persistence context: không identity map, không snapshot, không dirty checking, không cascade, không lazy loading. Nó gửi INSERT/UPDATE/DELETE ngay khi gọi insert()/update()/delete(). Phù hợp cho import/ETL hàng triệu dòng: tiết kiệm RAM (không phình context), CPU (không so snapshot), throughput cao hơn nhờ batch insert thuần túy. Nhưng mất rollback object, mất cascade, mất lazy loading. Dùng khi: import lớn, ETL một chiều, đồng bộ CDC. Không dùng khi: logic nghiệp vụ phức tạp, cần cascade/lazy/@Version."
 
### Liên hệ phỏng vấn
1. **"StatelessSession khác Session ở đâu, và khi nào bạn chọn nó?"** — Không persistence context, không identity map/snapshot/dirty checking/cascade/lazy. INSERT/UPDATE/DELETE ngay lập tức. Chọn cho import/ETL lớn (hàng triệu dòng) để tiết kiệm RAM/CPU. Không chọn cho nghiệp vụ phức tạp cần cascade/lazy.
2. **"@DynamicUpdate có tác dụng với StatelessSession không?"** — Không, vì không có dirty checking. Bạn gọi update(entity) thì nó gửi UPDATE toàn bộ cột. @DynamicInsert thì có tác dụng (chỉ đưa cột không null).
3. **"Import 10 triệu dòng: Session + flush/clear chunk 1000 hay StatelessSession + batch 100?"** — StatelessSession nhanh hơn, ít RAM hơn, không GC. Nhưng phải tự quản id, tự flush, không cascade. Nếu cần rollback object hoặc cascade thì vẫn dùng Session + chunk."
 
   `,exercises:[{title:'StatelessImporter: insert/update thẳng DB, batch, tự quản id',prompt:'Mô phỏng StatelessSession bằng class {{StatelessImporter}} quản lý entity {{Product}} (id, name, price, version). DB là map id -> object.\n- {{insert(product)}}: nếu product.id == 0 thì gán id mới (tự tăng), lưu vào DB, trả về product đã có id. Nếu product.id != 0 và đã có trong DB thì ném {{IllegalArgumentException}} (duplicate key).\n- {{update(product)}}: nếu product.id không có trong DB thì ném {{IllegalArgumentException}}; nếu có thì ghi đè DB. **Mô phỏng này giữ nguyên version** — caller tự quản (Hibernate thật thì update() tự tăng version).\n- {{delete(id)}}: xoá khỏi DB nếu có.\n- {{flush()}}: không làm gì (StatelessSession không tự flush, nhưng giữ method để tương thích interface).\n- {{batchInsert(products)}}: insert hàng loạt, trả số lượng đã insert. Tận dụng batch: chỉ một lần duyệt, không flush giữa chừng.',
  starter:`class Product { long id; String name; long price; int version; Product(long i,String n,long p,int v){id=i;name=n;price=p;version=v;} Product(String n,long p){this(0,n,p,0);} }
class StatelessImporter {
    Map<Long,Product> db=new HashMap<>(); long nextId=1; int batchSize=50;
    Product insert(Product p){throw new UnsupportedOperationException("TODO");}
    void update(Product p){throw new UnsupportedOperationException("TODO");}
    void delete(long id){throw new UnsupportedOperationException("TODO");}
    void flush(){}
    int batchInsert(List<Product> list){throw new UnsupportedOperationException("TODO");}
}`,
  tests:`public class Main {
    static int passed=0,total=0;
    static void check(String name,boolean ok,String detail){total++;if(ok){passed++;System.out.println("PASS "+name);}else System.out.println("FAIL "+name+": "+detail);}
    public static void main(String[] args){
        StatelessImporter imp=new StatelessImporter();
        Product p1=imp.insert(new Product("A",100));
        check("insert assigns id", p1.id==1 && p1.name.equals("A") && p1.price==100, "p1="+p1);
        check("insert persists to DB", imp.db.get(1L).name.equals("A"), "db="+imp.db.get(1L));
        Product p2=imp.insert(new Product("B",200));
        check("second insert gets next id", p2.id==2, "p2="+p2);
        Product dup=new Product(1L,"X",999,0);
        boolean err=false; try{imp.insert(dup);}catch(IllegalArgumentException e){err=true;}
        check("insert duplicate key throws", err, "phải ném IllegalArgumentException");
        Product p3=imp.db.get(1L); p3.price=150;
        imp.update(p3);
        check("update overwrites DB", imp.db.get(1L).price==150, "price="+imp.db.get(1L).price);
        boolean err2=false; try{imp.update(new Product(99L,"X",1,0));}catch(IllegalArgumentException e){err2=true;}
        check("update non-existent throws", err2, "phải ném IllegalArgumentException");
        imp.delete(1);
        check("delete removes from DB", !imp.db.containsKey(1L), "db="+imp.db);
        List<Product> batch=List.of(new Product("C",300),new Product("D",400),new Product("E",500));
        int inserted=imp.batchInsert(batch);
        check("batchInsert returns count", inserted==3, "inserted="+inserted);
        check("batchInsert assigns sequential ids", imp.db.get(3L).name.equals("C") && imp.db.get(4L).name.equals("D") && imp.db.get(5L).name.equals("E"), "db keys="+imp.db.keySet());
        System.out.println("RESULT "+passed+"/"+total);
    }
}`,
  reference:`class Product { long id; String name; long price; int version; Product(long i,String n,long p,int v){id=i;name=n;price=p;version=v;} Product(String n,long p){this(0,n,p,0);} }
class StatelessImporter {
    Map<Long,Product> db=new HashMap<>(); long nextId=1; int batchSize=50;
    Product insert(Product p){
        if(p.id!=0){ if(db.containsKey(p.id)) throw new IllegalArgumentException("duplicate key"); db.put(p.id,p); return p; }
        long id=nextId++; p.id=id; db.put(id,p); return p;
    }
    void update(Product p){
        if(!db.containsKey(p.id)) throw new IllegalArgumentException("not found");
        db.put(p.id,p);
    }
    void delete(long id){ db.remove(id); }
    void flush(){}
    int batchInsert(List<Product> list){
        for(Product p:list){ if(p.id!=0) throw new IllegalArgumentException("batch insert requires transient"); long id=nextId++; p.id=id; db.put(id,p); }
        return list.size();
    }
}`,
  hints:['insert: id==0 -> gán id mới; id!=0 -> kiểm tra trùng khóa.','update: kiểm tra tồn tại trong DB trước khi ghi đè.','batchInsert: giả định tất cả transient (id==0), gán id tuần tự, không kiểm tra trùng (performance).','Mô phỏng giữ nguyên version — caller tự lo (Hibernate thật thì update() tự tăng version).'],
  explain:`StatelessSession mô phỏng: insert/update/delete thẳng DB, không identity map, không snapshot, không dirty checking; version do caller tự quản trong mô phỏng. Batch insert chỉ gán id và put vào map một lần duyệt — tương tự Hibernate batch khi order_inserts=true. Lỗi hay gặp: quên kiểm tra duplicate key khi insert có id, quên kiểm tra tồn tại khi update.`,
  }],
  check:[{q:'StatelessSession có tự động dirty checking và flush không?',options:['Có, giống Session','Không; phải gọi update() thủ công và flush() thủ công','Chỉ dirty checking, không flush','Chỉ flush, không dirty checking'],answer:1,explain:'StatelessSession không có persistence context nên không có snapshot, không dirty checking. Bạn phải gọi update(entity) thủ công cho mỗi entity đã đổi, và flush() thủ công nếu muốn ép batch xuống DB.'},{q:'@DynamicUpdate có tác dụng với StatelessSession không?',options:['Có, Hibernate so snapshot và chỉ UPDATE cột đổi','Không; StatelessSession không có dirty checking nên không biết cột nào đổi','Chỉ khi entity có @Version','Chỉ khi bật bytecode enhancement'],answer:1,explain:'StatelessSession không có snapshot nên không thể so sánh để biết cột nào đổi. Gọi update(entity) sẽ gửi UPDATE toàn bộ cột (trừ khi bạn tự so sánh trước). @DynamicInsert thì có tác dụng vì INSERT chỉ đưa cột không null.'},{q:'Import 5 triệu dòng: Session + flush/clear chunk 1000 hay StatelessSession + batch 100?',options:['Session + chunk an toàn hơn vì có rollback object','StatelessSession nhanh hơn, ít RAM hơn, không GC, nhưng mất rollback object, cascade, lazy loading','Hai cách như nhau','Session tốt hơn vì có cascade'],answer:1,explain:'StatelessSession bỏ qua persistence context: không identity map, không snapshot, không dirty checking → heap thấp, không GC, throughput cao nhờ batch insert thuần. Trade-off: không rollback object Java, không cascade, không lazy loading. Phù hợp ETL một chiều.'},{q:'StatelessSession có hỗ trợ cascade PERSIST không?',options:['Có, đầy đủ','Không; phải tự insert con','Chỉ cascade REMOVE','Chỉ khi bật @CascadeType.ALL'],answer:1,explain:'StatelessSession không có persistence context nên không quản lý được cascade. Bạn phải tự insert cha, tự insert con theo đúng thứ tự FK.'}],
  related:['jpa-017','jpa-005'],
  tags:['StatelessSession','batch insert','ETL','persistence context','performance']
},
{
  id:'lesson-jpa-030',track:'jpa',order:30,title:'@Lock(OPTIMISTIC_FORCE_INCREMENT) và @Lock(OPTIMISTIC): ép tăng version khi đọc',level:'senior',minutes:30,
  goals:['Hiểu LockModeType.OPTIMISTIC: kiểm tra version lúc flush mà không sửa field — dùng khi chỉ đọc nhưng muốn phát hiện người khác đã sửa','Hiểu LockModeType.OPTIMISTIC_FORCE_INCREMENT: ép tăng version khi flush (dù không sửa field) — bảo vệ aggregate root, ngăn "lost update" trên collection con','Biết dùng em.lock(entity, LockModeType) và @Lock annotation trên repository method','So sánh với pessimistic lock (SELECT FOR UPDATE): OPTIMISTIC không giữ lock DB, phù hợp form mở lâu; FOR UPDATE giữ lock, phù hợp tranh chấp cao'],
  body:`### Tóm tắt
Hibernate cung cấp các **LockModeType** cho optimistic locking ngoài @Version tự động: {{LockModeType.OPTIMISTIC}} (trước JPA 2.0 gọi là READ) và {{LockModeType.OPTIMISTIC_FORCE_INCREMENT}} (trước JPA 2.0 gọi là WRITE). Cả hai đều hoạt động bằng cách **kiểm tra hoặc tăng cột @Version lúc flush**, nhưng **không giữ lock database** (khác với {{PESSIMISTIC_READ}}/{{PESSIMISTIC_WRITE}} dùng {{SELECT ... FOR UPDATE}}).
 
### LockModeType.OPTIMISTIC: "tôi chỉ đọc, nhưng muốn biết có ai sửa không"
Khi bạn load entity và chỉ đọc (không sửa field), @Version không được kiểm tra vì Hibernate chỉ so sánh snapshot khi entity có thay đổi. Nếu bạn muốn **phát hiện entity đã bị người khác sửa kể từ lúc bạn đọc**, dùng {{em.lock(entity, LockModeType.OPTIMISTIC)}} hoặc repository method có {{@Lock(LockModeType.OPTIMISTIC)}}. Lúc flush, Hibernate thêm điều kiện {{WHERE version = ?}} vào câu UPDATE **giả** (nếu entity không đổi) hoặc UPDATE thật — nếu version đã đổi thì ném {{OptimisticLockException}}.
 
~~~java
Order order = em.find(Order.class, id);      // đọc order
em.lock(order, LockModeType.OPTIMISTIC);     // đăng ký lock optimistic
// ... người dùng xem form 10 phút ...
order.setNote("ghi chú");                    // sửa nhẹ
em.flush();                                  // kiểm tra version: nếu ai đó đã sửa order -> exception
~~~
 
Với Spring Data JPA:
~~~java
@Lock(LockModeType.OPTIMISTIC)
Optional<Order> findForOptimisticLock(Long id);
~~~
 
### LockModeType.OPTIMISTIC_FORCE_INCREMENT: "tôi đọc, và coi như tôi đã sửa version"
Mode này **ép tăng version** lúc flush, **dù bạn không sửa field nào**. Dùng khi:
- Bảo vệ **aggregate root**: đọc Order, muốn bất kỳ thay đổi nào ở collection con (OrderLine) cũng làm version Order tăng → client khác đọc Order sẽ thấy version mới, merge sẽ bị từ chối (trả 409).
- Form web mở lâu: người dùng mở Order, sửa một dòng con, lưu. Nếu không force increment, version Order không tăng → người dùng khác mở Order cùng lúc không biết Order đã đổi.
 
~~~java
Order order = em.find(Order.class, id);
em.lock(order, LockModeType.OPTIMISTIC_FORCE_INCREMENT);
// hoặc: @Lock(LockModeType.OPTIMISTIC_FORCE_INCREMENT) trên repository
// lúc flush: UPDATE order SET version = version + 1 WHERE id = ? AND version = ?
~~~
 
Câu UPDATE này **chỉ tăng version**, không đổi field khác. Nếu version đã đổi (người khác đã sửa), UPDATE ảnh hưởng 0 hàng → {{OptimisticLockException}}.
 
### So sánh nhanh
| LockMode | Khi nào dùng | Hành vi lúc flush | Giữ lock DB? |
|---|---|---|---|
| {{OPTIMISTIC}} | Chỉ đọc, muốn phát hiện người khác đã sửa | Kiểm tra version (WHERE version=?) | **Không** |
| {{OPTIMISTIC_FORCE_INCREMENT}} | Đọc aggregate root, muốn ép tăng version khi lưu | Tăng version (SET version=version+1 WHERE version=?) | **Không** |
| {{PESSIMISTIC_READ}} | Đọc, muốn chặn người khác UPDATE (shared lock) | {{SELECT ... FOR SHARE}} / {{LOCK IN SHARE MODE}} | **Có** |
| {{PESSIMISTIC_WRITE}} | Sửa, muốn chặn người khác đọc/sửa (exclusive lock) | {{SELECT ... FOR UPDATE}} | **Có** |
| {{PESSIMISTIC_FORCE_INCREMENT}} | Sửa, muốn ép tăng version + giữ lock | {{FOR UPDATE}} + tăng version | **Có** |
 
### Khi nào chọn OPTIMISTIC_FORCE_INCREMENT thay vì pessimistic lock
- **Form web mở lâu** (10 phút): pessimistic lock giữ lock DB suốt 10 phút → chặn người khác, dễ deadlock, connection pool cạn. OPTIMISTIC_FORCE_INCREMENT không giữ lock, chỉ tăng version lúc lưu.
- **Bảo vệ invariant trên collection**: Order có rule "tối đa 20 dòng". Force increment khi thêm/xoá dòng → version Order tăng → client khác merge Order sẽ bị 409 → phải tải lại.
- **Read-heavy, write-light**: không muốn penalty của lock DB.
 
### Khi nào chọn pessimistic lock (SELECT FOR UPDATE)
- **Tranh chấp cao trên hàng nóng**: bộ đếm, trừ tồn kho, đặt ghế. Optimistic liên tục fail → retry storm. Pessimistic lock nối tiếp, throughput ổn định hơn.
- **Đoạn xử lý ngắn** (ms): lock giữ nhanh, giải phóng nhanh.
- **Cần nhất quán ngay** (không chấp nhận 409/retry): ví dụ chuyển tiền ngân hàng.
 
### Bẫy production
- **OPTIMISTIC_FORCE_INCREMENT trên entity không có @Version**: ném exception lúc khởi động (Hibernate yêu cầu @Version).
- **Gọi lock() sau khi entity đã detached**: phải lock trong cùng persistence context (transaction). Entity detached không lock được.
- **Force increment gây xung đột giả**: hai người sửa hai dòng khác nhau cùng bị 409 vì version cha tăng. Chỉ dùng khi nghiệp vụ thực sự cần "bất kỳ thay đổi con cũng coi là thay đổi cha".
- **Kết hợp với @Version trên con**: con có @Version, cha có force increment. Sửa con: version con tăng (bảo vệ dòng con), version cha tăng (bảo vệ aggregate). Đúng khi cần cả hai.
- **Spring @Lock trên repository**: chỉ hoạt động với query method (find, query), không hoạt động với save/delete.
 
### Ví dụ đời thực: hệ thống đặt vé xem phim
Rạp chiếu có 200 ghế, 50.000 request/giây giờ cao điểm. Ghế là entity {{Seat}} có @Version. Khách chọn ghế A1 (đọc Seat version=5), giữ 2 phút để thanh toán. Nếu dùng pessimistic lock: 50.000 request giữ lock Seat A1 → deadlock, timeout, connection pool cạn. Dùng optimistic locking: khách đọc version=5, thanh toán xong UPDATE WHERE version=5 → nếu ai khác đã đặt thì exception → UI báo "ghế đã bị lấy". Nhưng rạp còn rule: "mỗi suất chiếu tối đa 200 vé". Suất chiếu {{Showtime}} có @Version. Khi đặt vé, force increment Showtime version: {{em.lock(showtime, OPTIMISTIC_FORCE_INCREMENT)}}. Lúc flush: UPDATE showtime SET version=version+1 WHERE id=? AND version=?. Nếu 200 người cùng đặt vé suất đó, 200 UPDATE version cùng lúc → chỉ 1 thành công, 199 fail → retry hoặc 409. Thực tế rule "tối đa 200 vé" nên dùng DB constraint hoặc pessimistic lock trên Showtime; force increment chỉ để phát hiện "suất chiếu đã có thay đổi" cho client đọc Showtime info.
 
### Trả lời mẫu khi phỏng vấn
"OPTIMISTIC: chỉ đọc, muốn phát hiện ai đó đã sửa -> kiểm tra version lúc flush, không giữ lock DB. OPTIMISTIC_FORCE_INCREMENT: đọc aggregate root, muốn ép tăng version khi lưu (dù không sửa field cha) -> bảo vệ invariant collection, form mở lâu. Khác pessimistic lock (SELECT FOR UPDATE): optimistic không giữ lock DB, phù hợp read-heavy, form lâu; pessimistic giữ lock, phù hợp write-heavy, hàng nóng, đoạn ngắn. Bẫy: force increment gây xung đột giả (hai người sửa hai con khác nhau cùng fail), phải có @Version, chỉ lock trong cùng transaction."
 
### Liên hệ phỏng vấn
1. **"LockModeType.OPTIMISTIC và OPTIMISTIC_FORCE_INCREMENT khác nhau thế nào?"** — OPTIMISTIC chỉ kiểm tra version (WHERE version=?) khi flush, không tăng version. FORCE_INCREMENT ép tăng version (SET version=version+1 WHERE version=?) khi flush, dù không sửa field. Cả hai không giữ lock DB.
2. **"Khi nào dùng OPTIMISTIC_FORCE_INCREMENT?"** — Bảo vệ aggregate root: bất kỳ thay đổi con nào cũng làm version cha tăng, client khác merge cha sẽ bị 409. Form web mở lâu: không muốn giữ lock DB 10 phút.
3. **"OPTIMISTIC_FORCE_INCREMENT so với SELECT FOR UPDATE (PESSIMISTIC_WRITE)?"** — FORCE_INCREMENT không giữ lock DB, không chặn người khác đọc, không deadlock, phù hợp form lâu/read-heavy. SELECT FOR UPDATE giữ lock DB, nối tiếp writer, phù hợp hàng nóng/write-heavy/đoạn ngắn. Force increment có thể gây xung đột giả (hai con khác nhau cũng fail); SELECT FOR UPDATE không."
 
   `,exercises:[{title:'OptimisticLockManager: OPTIMISTIC (check) và FORCE_INCREMENT (bump)',prompt:'Mô phỏng hai lock mode. {{OptimisticLockManager}} quản lý entity {{Record}} (id, data, version).\n- {{read(id)}}: trả bản ghi hiện tại (data, version).\n- {{lockOptimistic(id, expectedVersion)}}: đăng ký lock OPTIMISTIC cho id với expectedVersion. Trả true nếu version hiện tại khớp expectedVersion, false nếu khác (người khác đã sửa).\n- {{lockForceIncrement(id, expectedVersion)}}: đăng ký lock FORCE_INCREMENT cho id với expectedVersion. Trả true nếu version hiện tại khớp expectedVersion (và ghi nhớ cần bump version lúc commit), false nếu khác.\n- {{commit(id, newData)}}: nếu có lock OPTIMISTIC đăng ký cho id -> kiểm tra version hiện tại khớp expectedVersion, nếu khớp ghi newData (version KHÔNG tăng), trả true; nếu không khớp trả false. Nếu có lock FORCE_INCREMENT -> kiểm tra version khớp, nếu khớp ghi newData **và tăng version thêm 1**, trả true; nếu không khớp trả false. Lock chỉ dùng một lần (commit xoá lock).\n- Không có lock đăng ký -> commit luôn thành công, ghi data, version không đổi.',
  starter:`class Record { long id; String data; int version; Record(long i,String d,int v){id=i;data=d;version=v;} }
class OptimisticLockManager {
    Map<Long,Record> db=new HashMap<>();
    Map<Long,Integer> optLock=new HashMap<>();      // id -> expectedVersion (OPTIMISTIC)
    Map<Long,Integer> forceLock=new HashMap<>();    // id -> expectedVersion (FORCE_INCREMENT)
    Record read(long id){throw new UnsupportedOperationException("TODO");}
    boolean lockOptimistic(long id,int expectedVersion){throw new UnsupportedOperationException("TODO");}
    boolean lockForceIncrement(long id,int expectedVersion){throw new UnsupportedOperationException("TODO");}
    boolean commit(long id,String newData){throw new UnsupportedOperationException("TODO");}
}`,
  tests:`public class Main {
    static int passed=0,total=0;
    static void check(String name,boolean ok,String detail){total++;if(ok){passed++;System.out.println("PASS "+name);}else System.out.println("FAIL "+name+": "+detail);}
    public static void main(String[] args){
        OptimisticLockManager m=new OptimisticLockManager();
        m.db.put(1L,new Record(1L,"A",0));
        check("read returns data and version", m.read(1).data.equals("A") && m.read(1).version==0, "read="+m.read(1));
        check("lockOptimistic success when version matches", m.lockOptimistic(1,0), "phải true");
        check("lockOptimistic fail when version mismatch", !m.lockOptimistic(1,5), "phải false");
        check("lockForceIncrement success", m.lockForceIncrement(2,0), "phải true cho id mới (version 0 mặc định)");
        m.db.put(2L,new Record(2L,"B",0));
        check("lockForceIncrement on existing matches", m.lockForceIncrement(2,0), "phải true");
        check("lockForceIncrement fail on mismatch", !m.lockForceIncrement(2,1), "phải false");
        check("commit with OPTIMISTIC lock: version unchanged", m.commit(1L,"A2") && m.db.get(1L).version==0, "version="+m.db.get(1L).version);
        m.lockForceIncrement(2,0);
        check("commit with FORCE_INCREMENT: version bumped", m.commit(2L,"B2") && m.db.get(2L).version==1, "version="+m.db.get(2L).version);
        check("commit without lock always succeeds", m.commit(3L,"C") && m.db.get(3L).version==0, "version="+m.db.get(3L).version);
        check("lock consumed after commit", m.commit(1L,"A3"), "phải true vì lock đã được tiêu thụ, commit không có lock thành công");
        System.out.println("RESULT "+passed+"/"+total);
    }
}`,
  reference:`class Record { long id; String data; int version; Record(long i,String d,int v){id=i;data=d;version=v;} }
class OptimisticLockManager {
    Map<Long,Record> db=new HashMap<>();
    Map<Long,Integer> optLock=new HashMap<>();
    Map<Long,Integer> forceLock=new HashMap<>();
    Record read(long id){ return db.getOrDefault(id, new Record(id,"",0)); }
    boolean lockOptimistic(long id,int expectedVersion){
        Record r=db.getOrDefault(id,new Record(id,"",0));
        if(r.version!=expectedVersion) return false;
        optLock.put(id,expectedVersion);
        return true;
    }
    boolean lockForceIncrement(long id,int expectedVersion){
        Record r=db.getOrDefault(id,new Record(id,"",0));
        if(r.version!=expectedVersion) return false;
        forceLock.put(id,expectedVersion);
        return true;
    }
    boolean commit(long id,String newData){
        Record r=db.computeIfAbsent(id,k->new Record(k,"",0));
        Integer ov=optLock.remove(id);
        Integer fv=forceLock.remove(id);
        if(ov!=null){
            if(r.version!=ov) return false;
            r.data=newData;
            return true;
        }
        if(fv!=null){
            if(r.version!=fv) return false;
            r.data=newData; r.version++;
            return true;
        }
        r.data=newData;
        return true;
    }
}`,
  hints:['Dùng hai map riêng cho OPTIMISTIC và FORCE_INCREMENT lock.','lockOptimistic/lockForceIncrement: kiểm tra version hiện tại khớp expectedVersion, nếu khớp thì đăng ký lock (lưu expectedVersion).','commit: ưu tiên kiểm tra optLock, rồi forceLock, rồi không lock. OPTIMISTIC không tăng version, FORCE_INCREMENT tăng version.','Lock chỉ dùng một lần: commit xoá lock sau khi dùng.'],
  explain:`Bài tập mô phỏng cốt lõi LockModeType.OPTIMISTIC (chỉ check version) và OPTIMISTIC_FORCE_INCREMENT (check và bump version). Lỗi hay gặp: quên xoá lock sau commit (dùng lại lần sau), nhầm lẫn thứ tự ưu tiên (không lock > OPTIMISTIC > FORCE_INCREMENT), FORCE_INCREMENT không tăng version, OPTIMISTIC sai lầm tăng version.`,
  }],
  check:[{q:'LockModeType.OPTIMISTIC làm gì lúc flush?',options:['Tăng version thêm 1','Chỉ kiểm tra version (WHERE version=?)', 'Giữ lock database','Chạy SELECT FOR UPDATE'],answer:1,explain:'OPTIMISTIC (READ) chỉ thêm điều kiện version vào UPDATE/DELETE khi flush, không tăng version, không giữ lock DB. Dùng khi chỉ đọc nhưng muốn phát hiện entity đã bị sửa.'},{q:'LockModeType.OPTIMISTIC_FORCE_INCREMENT làm gì lúc flush?',options:['Chỉ kiểm tra version','Tăng version thêm 1 (SET version=version+1 WHERE version=?)','Giữ lock database','Chạy SELECT FOR SHARE'],answer:1,explain:'FORCE_INCREMENT (WRITE) ép tăng version lúc flush, dù entity không sửa field nào. Dùng để bảo vệ aggregate root: bất kỳ thay đổi con nào cũng làm version cha tăng.'},{q:'Khi nào chọn OPTIMISTIC_FORCE_INCREMENT thay vì PESSIMISTIC_WRITE (SELECT FOR UPDATE)?',options:['Tranh chấp cao trên hàng nóng, đoạn xử lý ngắn','Form web mở lâu (10 phút), read-heavy, không muốn giữ lock DB','Cần nhất quán ngay, không chấp nhận 409','Bộ đếm mọi request cùng sửa'],answer:1,explain:'Form mở lâu mà giữ lock DB sẽ chặn người khác, dễ deadlock, cạn connection pool. OPTIMISTIC_FORCE_INCREMENT không giữ lock, chỉ tăng version lúc lưu. Tranh chấp cao/hàng nóng/đoạn ngắn thì pessimistic lock hiệu quả hơn. Cần nhất quán ngay thì pessimistic. Bộ đếm thì pessimistic hoặc UPDATE nguyên tử.'},{q:'Entity không có @Version, gọi em.lock(entity, OPTIMISTIC_FORCE_INCREMENT) sẽ thế nào?',options:['Tự động thêm @Version','Ném exception lúc chạy (hoặc khởi động)','Chạy bình thường nhưng không tăng version','Chuyển sang pessimistic lock'],answer:1,explain:'Hibernate yêu cầu entity phải có @Version để dùng OPTIMISTIC_FORCE_INCREMENT. Nếu không có, sẽ ném exception (thường lúc SessionFactory bootstrap hoặc lúc lock).'},
  ],
  related:['jpa-018','jpa-024','jpa-028'],
  tags:['optimistic locking','LockModeType','OPTIMISTIC','OPTIMISTIC_FORCE_INCREMENT','aggregate root','force increment']
},
{
  id:'lesson-jpa-031',track:'jpa',order:31,title:'Persistence context: snapshot va UPDATE chi cot da doi',level:'senior',minutes:30,
  goals:['Hieu dirty checking dua tren snapshot','Sinh UPDATE chi cho field thay doi','Tranh UPDATE toan bo entity'],
  body:`**Tóm tắt:** Persistence context giữ snapshot entity lúc load; flush so sánh snapshot với hiện tại và sinh UPDATE chỉ cho cột đã đổi, giảm write amplification và tranh chấp.

### Vì sao cần snapshot
Khi load entity, Hibernate lưu một bản copy (snapshot) các giá trị gốc. Khi flush, nó so sánh từng property; property nào khác snapshot thì đưa vào SET của UPDATE. Nếu không đổi gì thì không UPDATE.

### Cơ chế
1. find(id) → lưu entity vào identity map + snapshot.
2. setter thay đổi field → entity managed.
3. flush → duyệt identity map, so sánh snapshot; khác → thêm cột vào UPDATE.
4. clear → xoá identity map và snapshot.

### Ví dụ đời thực
Batch import 100k product price update: nếu dirty checking tốt, chỉ update price; nếu dynamic-update false, update cả row gây lock và I/O lớn.

### Trả lời mẫu khi phỏng vấn
Persistence context là cache cấp 1; dirty checking dùng snapshot; Hibernate sinh UPDATE chỉ cột changed khi dynamic-update=true hoặc mặc định? Thực tế mặc định update all columns; bật dynamic-update để chỉ changed. Senior tip: bật dynamic-update cho entity rộng, cẩn thận với bulk update bypass context.

> Senior tip: snapshot tốn bộ nhớ; với batch lớn dùng StatelessSession.
### Chi tiet
Hibernate luu snapshot la mang Object[] gia tri goc. Khi flush, DirtyChecker so sanh tung property. Neu khac, property dirty. SQL UPDATE sinh tu danh sach dirty. Voi dynamic-update=false (mac dinh), UPDATE tat ca cot non-id; voi dynamic-update=true, chi cot dirty.
### Loi hay gap
- Entity detached roi merge: snapshot mat, Hibernate coi tat ca field dirty.
- Batch lon: persistence context giu snapshot gay OOM; dung flush+clear hoac StatelessSession.
### Vi du doi thuc
Import 100k san pham, chi doi gia: dynamic-update=true giam I/O.
### Lien he phong van
Interviewer hoi vi sao Hibernate mac dinh update all columns? Tra loi: cache prepared statement va don gian; bat dynamic-update khi entity rong.
### Chi tiet
Hibernate luu snapshot la mang Object[] gia tri goc. Khi flush, DirtyChecker so sanh tung property. Neu khac, property dirty. SQL UPDATE sinh tu danh sach dirty. Voi dynamic-update=false (mac dinh), UPDATE tat ca cot non-id; voi dynamic-update=true, chi cot dirty.
### Loi hay gap
- Entity detached roi merge: snapshot mat, Hibernate coi tat ca field dirty.
- Batch lon: persistence context giu snapshot gay OOM; dung flush+clear hoac StatelessSession.
### Vi du doi thuc
Import 100k san pham, chi doi gia: dynamic-update=true giam I/O.
### Lien he phong van
Interviewer hoi vi sao Hibernate mac dinh update all columns? Tra loi: cache prepared statement va don gian; bat dynamic-update khi entity rong.
### Chi tiet
Hibernate luu snapshot la mang Object[] gia tri goc. Khi flush, DirtyChecker so sanh tung property. Neu khac, property dirty. SQL UPDATE sinh tu danh sach dirty. Voi dynamic-update=false (mac dinh), UPDATE tat ca cot non-id; voi dynamic-update=true, chi cot dirty.
### Loi hay gap
- Entity detached roi merge: snapshot mat, Hibernate coi tat ca field dirty.
- Batch lon: persistence context giu snapshot gay OOM; dung flush+clear hoac StatelessSession.
### Vi du doi thuc
Import 100k san pham, chi doi gia: dynamic-update=true giam I/O.
### Lien he phong van
Interviewer hoi vi sao Hibernate mac dinh update all columns? Tra loi: cache prepared statement va don gian; bat dynamic-update khi entity rong.`,
  exercises:[{
    title:'Mini persistence context',
    prompt:'Viết MiniPersistenceContext<E> với put(id,entity), get(id), markDirty(id,field,newValue) và flush() trả về danh sách UPDATE SQL chỉ cho field đã đổi so với snapshot.',
    starter:'class MiniPersistenceContext {\n    MiniPersistenceContext(){}\n    void put(int id, java.util.Map<String,Object> entity){ throw new UnsupportedOperationException("TODO"); }\n    java.util.Map<String,Object> get(int id){ throw new UnsupportedOperationException("TODO"); }\n    void markDirty(int id, String field, Object value){ throw new UnsupportedOperationException("TODO"); }\n    java.util.List<String> flush(){ throw new UnsupportedOperationException("TODO"); }\n}',
    tests:'public class Main {\n  static int passed=0,total=0;\n  static void check(String n,boolean ok,String d){total++; if(ok){passed++;System.out.println("PASS "+n);}else System.out.println("FAIL "+n+": "+d);}\n  public static void main(String[] a){\n    MiniPersistenceContext c=new MiniPersistenceContext();\n    java.util.Map<String,Object> e=new java.util.HashMap<>(); e.put("name","A"); e.put("price",10);\n    c.put(1,e);\n    c.markDirty(1,"price",12);\n    java.util.List<String> u=c.flush();\n    check("update only changed", u.size()==1 && u.get(0).contains("price=12"), "got "+u);\n    check("no update second flush", c.flush().isEmpty(), "expected empty");\n    c.markDirty(1,"name","B");\n    check("update name", c.flush().get(0).contains("name=B"), "got "+c.flush());\n    System.out.println("RESULT "+passed+"/"+total);\n  }\n}',
    reference:'class MiniPersistenceContext {\n  private final java.util.Map<Integer,java.util.Map<String,Object>> store=new java.util.HashMap<>();\n  private final java.util.Map<Integer,java.util.Set<String>> dirty=new java.util.HashMap<>();\n  void put(int id, java.util.Map<String,Object> entity){ store.put(id,new java.util.HashMap<>(entity)); dirty.put(id,new java.util.HashSet<>()); }\n  java.util.Map<String,Object> get(int id){ return store.get(id); }\n  void markDirty(int id, String field, Object value){ java.util.Map<String,Object> e=store.get(id); if(e!=null){ e.put(field,value); dirty.get(id).add(field); } }\n  java.util.List<String> flush(){ java.util.List<String> out=new java.util.ArrayList<>(); java.util.Map<String,Object> e=store.get(1); java.util.Set<String> d=dirty.get(1); if(e!=null && d!=null && !d.isEmpty()){ java.util.List<String> cols=new java.util.ArrayList<>(); for(String k:d) cols.add(k+"="+e.get(k)); out.add("UPDATE t SET "+String.join(",",cols)+" WHERE id=1"); d.clear(); } return out; }\n}',
    hints:['Lưu snapshot khi put.','flush so sánh và sinh UPDATE.','sau flush cập nhật snapshot.'],
    explain:'Snapshot cho phép biết field nào đổi; UPDATE chỉ cột đó. Lỗi: quên cập nhật snapshot dẫn flush lặp.'
  }],
  check:[{q:'Dirty checking dựa trên gì?',options:['Annotation @Dirty','Snapshot lúc load','Trigger DB','Log transaction'],answer:1,explain:'Hibernate lưu snapshot lúc load và so sánh khi flush.'},{q:'dynamic-update=true có tác dụng gì?',options:['Tắt dirty checking','Chỉ update cột đã đổi','Tăng version','Bật cache'],answer:1,explain:'Chỉ sinh UPDATE cho cột đã đổi.'}],
  related:['jpa-014','jpa-017','jpa-021'],
  tags:['persistence context','dirty checking','snapshot','dynamic-update']
},
{
  id:'lesson-jpa-032',track:'jpa',order:32,title:'Optimistic locking @Version: hai transaction, xung dot va retry',level:'senior',minutes:30,
  goals:['Mo phong 2 transaction cap nhat cung ban ghi','Phat hien conflict qua version','Retry an toan'],
  body:`**Tóm tắt:** Hai transaction cùng đọc version v; transaction đầu commit tăng version; transaction sau phát hiện version đã đổi và retry hoặc trả 409.

### Cơ chế
Entity có @Version. UPDATE ... WHERE id=? AND version=?; nếu 0 row affected thì OptimisticLockException. Client retry với dữ liệu mới nhất.

### Chi tiết
Hibernate tự thêm điều kiện version vào UPDATE/DELETE. Nếu 0 row affected, ném StaleObjectStateException. Version nên là long.

### Lỗi hay gặp
Retry không reload dữ liệu mới gây lặp conflict. Business logic không idempotent gây duplicate. Dùng timestamp version trên nhiều node gây clock skew.

### Ví dụ đời thực
Hai nhân viên cùng sửa đơn hàng: người thứ hai nhận 409, reload và merge.

### Trả lời mẫu khi phỏng vấn
Dùng @Version để tránh lost update mà không giữ lock DB; conflict thì retry hoặc trả lỗi.

### Liên hệ phỏng vấn
Interviewer hỏi khi nào dùng optimistic vs pessimistic? Trả lời: optimistic cho read-heavy, form mở lâu; pessimistic cho tranh chấp cao.

### Chi tiết mở rộng
Hibernate tự thêm điều kiện version vào UPDATE/DELETE. Nếu 0 row affected, ném StaleObjectStateException. Version nên là long, không dùng timestamp do clock skew. Retry phải reload dữ liệu mới và idempotent. Business logic không idempotent gây duplicate. Dùng timestamp version trên nhiều node gây clock skew. Hai nhân viên cùng sửa đơn hàng: người thứ hai nhận 409, reload và merge. Senior tip: retry có giới hạn và backoff.

### Thêm
Hibernate tự thêm điều kiện version vào UPDATE/DELETE. Nếu 0 row affected, ném StaleObjectStateException. Version nên là long, không dùng timestamp do clock skew. Retry phải reload dữ liệu mới và idempotent. Business logic không idempotent gây duplicate. Dùng timestamp version trên nhiều node gây clock skew. Hai nhân viên cùng sửa đơn hàng: người thứ hai nhận 409, reload và merge. Optimistic locking phù hợp read-heavy và form mở lâu; pessimistic cho tranh chấp cao và hàng nóng. Conflict trả 409 hoặc exception. Retry có giới hạn và backoff. Không retry vô hạn. Idempotency quan trọng. Version tăng khi UPDATE thành công. Entity không có @Version không dùng được OPTIMISTIC_FORCE_INCREMENT.

### Thêm nữa
Hibernate tự thêm điều kiện version vào UPDATE/DELETE. Nếu 0 row affected, ném StaleObjectStateException. Version nên là long, không dùng timestamp do clock skew. Retry phải reload dữ liệu mới và idempotent. Business logic không idempotent gây duplicate. Dùng timestamp version trên nhiều node gây clock skew. Hai nhân viên cùng sửa đơn hàng: người thứ hai nhận 409, reload và merge. Optimistic locking phù hợp read-heavy và form mở lâu; pessimistic cho tranh chấp cao và hàng nóng. Conflict trả 409 hoặc exception. Retry có giới hạn và backoff. Không retry vô hạn.`,
  exercises:[{
    title:'Versioned record va retry',
    prompt:'Viết VersionedStore với read(id), update(id,expectedVersion,newData) trả boolean và retryUpdate.',
    starter:'class VersionedStore {\n  VersionedStore(){}\n  void seed(int id,String d){}\n  int read(int id){ throw new UnsupportedOperationException("TODO"); }\n  String data(int id){ throw new UnsupportedOperationException("TODO"); }\n  boolean update(int id,int expectedVersion,String newData){ throw new UnsupportedOperationException("TODO"); }\n  boolean retryUpdate(int id,String newData,int maxRetries){ throw new UnsupportedOperationException("TODO"); }\n}',
    tests:'public class Main {\n  static int passed=0,total=0;\n  static void check(String n,boolean ok,String d){total++; if(ok){passed++;System.out.println("PASS "+n);}else System.out.println("FAIL "+n+": "+d);}\n  public static void main(String[] a){\n    VersionedStore s=new VersionedStore(); s.seed(1,"v0");\n    check("first update ok", s.update(1,0,"v1"), "expected true");\n    check("stale version fails", !s.update(1,0,"v2"), "expected false");\n    check("current version 1", s.read(1)==1, "got "+s.read(1));\n    boolean r=s.retryUpdate(1,"v2",3);\n    check("retry succeeds", r && s.data(1).equals("v2"), "got "+r+" "+s.data(1));\n    System.out.println("RESULT "+passed+"/"+total);\n  }\n}',
    reference:'class VersionedStore {\n  private final java.util.Map<Integer,Integer> ver=new java.util.HashMap<>();\n  private final java.util.Map<Integer,String> data=new java.util.HashMap<>();\n  void seed(int id,String d){ ver.put(id,0); data.put(id,d); }\n  int read(int id){ return ver.getOrDefault(id,-1); }\n  String data(int id){ return data.get(id); }\n  boolean update(int id,int expectedVersion,String newData){ if(ver.getOrDefault(id,-1)!=expectedVersion) return false; ver.put(id,expectedVersion+1); data.put(id,newData); return true; }\n  boolean retryUpdate(int id,String newData,int maxRetries){ for(int i=0;i<maxRetries;i++){ int v=read(id); if(update(id,v,newData)) return true; } return false; }\n}',
    hints:['Kiểm tra version trước khi bump.','retry đọc lại version mới.'],
    explain:'Conflict phát hiện qua version; retry đọc version mới và thử lại.'
  }],
  check:[{q:'@Version tăng khi nào?',options:['Khi read','Khi update thành công','Khi delete','Luôn tăng'],answer:1,explain:'Version tăng khi UPDATE thành công.'},{q:'Conflict trả về gì?',options:['200','409 hoặc exception','500','204'],answer:1,explain:'OptimisticLockException ánh xạ 409.'}],
  related:['jpa-011','jpa-018','jpa-028'],
  tags:['optimistic locking','@Version','retry','conflict']
},
{
  id:'lesson-jpa-033',track:'jpa',order:33,title:'Collection dirty checking, orphanRemoval và cascade',level:'senior',minutes:30,
  goals:['Giải thích Hibernate theo dõi thay đổi @OneToMany như thế nào: snapshot collection, orphanRemoval, @OrderColumn','Biết cascade PERSIST/MERGE/REMOVE/ALL lan truyền thao tác từ cha xuống con như thế nào','Hiểu chi phí orphanRemoval: Hibernate phải tải cả collection lên để so sánh, và cách tránh bằng bulk delete','Viết helper add/remove giữ cho hai phía quan hệ hai chiều luôn khớp nhau'],
  body:`### Hiểu nhanh: collection cũng được dirty checking
Bài Persistence context đã nói về dirty checking trên field đơn giản (name, email). Collection {{@OneToMany}} cũng được theo dõi, nhưng phức tạp hơn: Hibernate lưu **snapshot của collection** (danh sách id/entity lúc load), và lúc flush so sánh collection hiện tại với snapshot để biết phần tử nào bị thêm, xoá, hoặc đổi thứ tự.
 
Khi bạn gọi {{order.getLines().add(line)}}, Hibernate **không** chạy SQL ngay. Nó chỉ ghi nhận collection đã thay đổi (dirty). Đến lúc flush, Hibernate:
1. So sánh snapshot cũ với collection mới.
2. Phần tử có trong mới mà không có trong cũ -> INSERT (nếu cascade PERSIST) hoặc UPDATE FK (nếu entity đã tồn tại).
3. Phần tử có trong cũ mà không có trong mới -> DELETE (nếu orphanRemoval=true) hoặc SET FK=NULL.
4. Nếu có {{@OrderColumn}}, so sánh thứ tự -> UPDATE position cho các phần tử đổi chỗ.

### Snapshot collection: bản sao tham chiếu
Khi load {{Order}} kèm {{lines}}, Hibernate tạo snapshot lưu **danh sách tham chiếu** tới các {{Line}} managed. Collection trong persistence context là {{PersistentBag}} (hoặc {{PersistentSet}}/{{PersistentList}}), nó bọc collection thật và chặn các phép toán để theo dõi thay đổi.

~~~java
Order order = em.find(Order.class, 1L);   // load order + lines
// snapshot = [line1, line2, line3] (tham chiếu tới managed instance)
order.getLines().add(newLine);             // collection dirty
// flush: INSERT newLine, UPDATE FK
~~~

Snapshot là bản sao **tham chiếu**, không phải deep copy. Nếu bạn sửa field của {{line1}} thì dirty checking trên entity {{Line}} sẽ phát hiện (bài trước), còn collection dirty checking chỉ quan tâm **danh sách có những entity nào**.

### orphanRemoval: xóa con khi gỡ khỏi collection
{{orphanRemoval = true}} trên {{@OneToMany}} nói với Hibernate: "nếu một entity con bị gỡ khỏi collection của cha, và không còn ai tham chiếu tới nó, hãy xóa nó khỏi database".

~~~java
@OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
List<OrderLine> lines = new ArrayList<>();

// trong service:
order.getLines().remove(line);  // line bị gỡ -> orphan -> DELETE lúc flush
~~~

Khác với {{cascade = REMOVE}}: cascade REMOVE xóa con **khi xóa cha**; orphanRemoval xóa con **khi gỡ con khỏi collection**. Hai cái thường đi cùng nhau: REMOVE dọn khi xóa đơn, orphanRemoval dọn khi sửa đơn.

### @OrderColumn: giữ thứ tự trong database
Collection mặc định không có thứ tự bền vững ({{Bag}}). Muốn giữ thứ tự người dùng sắp xếp, thêm {{@OrderColumn(name = "position")}}:

~~~java
@OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
@OrderColumn(name = "position")
List<OrderLine> lines = new ArrayList<>();
~~~

Database có cột {{position}}. Khi bạn {{lines.add(1, newLine)}} (chèn giữa), flush sẽ:
- INSERT newLine với position=1.
- UPDATE position của line cũ từ 1->2, 2->3...

Chi phí: mỗi lần sắp xếp lại có thể gây nhiều UPDATE position. Nếu không cần thứ tự, đừng dùng {{@OrderColumn}}.

### Cascade: lan truyền thao tác từ cha xuống con
| Cascade | Ý nghĩa | Khi nào dùng |
|---|---|---|
| {{PERSIST}} | persist cha thì persist con | {{@OneToMany}} của aggregate, dòng luôn đi cùng đơn |
| {{MERGE}} | merge cha thì merge con | nhận DTO từ web, merge cha thì con cũng merge |
| {{REMOVE}} | remove cha thì remove con | chỉ khi con không tồn tại độc lập |
| {{ALL}} | gộp mọi loại | nên tránh, quá rộng |

**{{cascade = REMOVE}} trên {{@ManyToOne}} là bug mất dữ liệu kinh điển.** {{@ManyToOne Customer customer}} trên Order chỉ có nghĩa "đơn thuộc về khách", nhưng Customer là dữ liệu dùng chung: thêm cascade REMOVE thì {{em.remove(order)}} xóa **luôn cả khách hàng**, trong khi khách còn bao đơn khác. Quy tắc: cascade REMOVE và orphanRemoval chỉ dành cho quan hệ "cha sở hữu con" (Order -> OrderLine). Liên kết trỏ tới dữ liệu dùng chung (Customer, Product, Catalog) thì không bao giờ cascade REMOVE.

### Chi phí orphanRemoval: phải tải cả collection
Để biết dòng nào thành orphan, Hibernate phải **tải cả collection** lên RAM và so với snapshot lưu lúc load. Gỡ 100.000 dòng theo cách này là đưa 100.000 row về RAM rồi so từng cái -> OOM hoặc rất chậm.

Muốn nhanh: dùng bulk {{DELETE FROM order_line WHERE order_id = 1}}, nhưng nó bỏ qua persistence context (entity managed giữ giá trị cũ) và phải xóa con **trước** khi xóa cha nếu FK bắt buộc. Hoặc dùng {{@Modifying(clearAutomatically = true)}} JPQL rồi clear context.

### Helper add/remove: giữ hai phía luôn khớp
Quan hệ hai chiều: cha có {{@OneToMany(mappedBy = "order")}}, con có {{@ManyToOne @JoinColumn}} (owning side). Hibernate chỉ đọc FK từ owning side lúc flush. Thêm vào collection mà quên set owning side -> row con vẫn INSERT (nhờ cascade PERSIST) nhưng {{order_id}} mang null.

Helper bắt buộc trên aggregate root:

~~~java
class Order {
    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    private final List<OrderLine> lines = new ArrayList<>();

    public void addLine(OrderLine l) {
        lines.add(l);
        l.setOrder(this);       // luôn đổi CẢ HAI phía
    }
    public void removeLine(OrderLine l) {
        lines.remove(l);
        l.setOrder(null);       // để orphanRemoval nhìn thấy "không còn chủ"
    }
}
~~~

> Nếu muốn giữ bất biến của aggregate, đừng trả collection gốc từ getter. Trả {{List.copyOf(lines)}} hoặc {{Collections.unmodifiableList}}, và bắt mọi thay đổi đi qua addLine/removeLine.

### Lỗi production hay gặp
- **{{lines.clear()}} không xóa row** nếu thiếu {{orphanRemoval}}: Hibernate chỉ bỏ tham chiếu trong RAM, row con vẫn nằm lại database với FK cũ.
- **Xóa con hàng loạt là N+1**: để biết dòng nào thành orphan, Hibernate tải cả collection lên so với snapshot. Dùng bulk DELETE cho hàng lớn.
- **{{equals}}/{{hashCode}} dựa trên field nghiệp vụ**: collection là {{Set}}, đổi sku của một dòng khiến nó "không còn là phần tử đó", {{remove}} trả false và dòng không bị xóa. Chuẩn an toàn: so theo id, hoặc dùng {{List}} nếu thứ tự có nghĩa.
- **{{cascade = ALL}} với quan hệ hai chiều** có thể gây vòng lặp merge vô hạn khi entity A và B cùng cascade sang nhau.
- **Quên set owning side khi di chuyển con**: con nằm trong collection của cha mới nhưng FK vẫn chỉ cha cũ, vì bạn sửa phía inverse.

### Cơ chế từng bước: từ add line đến flush
Hiểu từng bước để thấy tại sao collection dirty checking cần snapshot và tại sao owning side quyết định FK:

1. **Load**: Hibernate SELECT order và lines, đưa vào persistence context. Tạo snapshot collection = danh sách tham chiếu tới các Line managed.
2. **Sửa collection**: gọi {{lines.add(newLine)}} hoặc {{lines.remove(oldLine)}}. Collection wrapper ({{PersistentBag}}) đánh dấu dirty, không chạy SQL.
3. **Flush**: Hibernate so snapshot cũ với collection hiện tại:
   - Phần tử mới (chưa có trong snapshot) -> nếu cascade PERSIST thì INSERT, rồi UPDATE FK từ owning side.
   - Phần tử mất (có trong snapshot, không có trong hiện tại) -> nếu orphanRemoval thì DELETE, nếu không thì SET FK=NULL (hoặc giữ nguyên tuỳ mapping).
   - Thứ tự đổi (có {{@OrderColumn}}) -> UPDATE position.
4. **Sau flush**: cập nhật snapshot collection = collection hiện tại.

### Ví dụ đời thực: đơn hàng 50.000 dòng bị xóa chậm
Hệ thống điện tử cho phép khách hủy đơn hàng. Đơn lớn có 50.000 dòng. Code dùng {{order.getLines().clear()}} với {{orphanRemoval = true}}. Khi flush, Hibernate:
1. SELECT tất cả 50.000 dòng để tải collection (vì snapshot cũ cần so sánh).
2. So sánh 50.000 phần tử -> 50.000 DELETE.
Kết quả: transaction chạy 4 phút, heap 3GB.

Sửa: dùng bulk JPQL {{DELETE FROM OrderLine ol WHERE ol.order.id = :id}} kèm {{@Modifying(clearAutomatically = true)}}, sau đó {{em.remove(order)}}. Thời gian còn 2 giây. Lesson: orphanRemoval tiện cho sửa ít dòng, hàng lớn phải bulk.

### Trả lời mẫu khi phỏng vấn
"Collection @OneToMany cũng được dirty checking: Hibernate lưu snapshot collection lúc load, flush so sánh để biết phần tử nào thêm/xóa/sắp xếp. orphanRemoval=xóa con khi gỡ khỏi collection, cascade REMOVE=xóa con khi xóa cha. Chi phí orphanRemoval: phải tải cả collection lên RAM để so sánh, nên hàng lớn (50k dòng) phải dùng bulk DELETE. Quan trọng: helper addLine/removeLine phải set CẢ HAI phía (collection + owning side FK), nếu không con sẽ mồ côi (FK null)."

### Liên hệ phỏng vấn
1. **"orphanRemoval khác cascade REMOVE ở đâu?"** — orphanRemoval kích hoạt khi gỡ con khỏi collection (con không còn chủ -> xóa con). Cascade REMOVE kích hoạt khi xóa cha (xóa cha -> xóa theo con). orphanRemoval không khai báo được trên @ManyToMany.
2. **"Tại sao thêm vào collection mà FK vẫn null?"** — Collection là inverse side (mappedBy), Hibernate chỉ đọc FK từ owning side (ManyToOne @JoinColumn) lúc flush. Phải có helper set cả hai phía.
3. **"Khi nào orphanRemoval gây ra vấn đề hiệu năng?"** — Khi collection lớn (hàng chục ngàn dòng). Hibernate phải tải toàn bộ collection lên RAM để so với snapshot. Cách khắc phục: bulk JPQL DELETE kèm @Modifying(clearAutomatically=true) rồi clear context.`,
  exercises:[{title:'Collection dirty checking: add, remove, reorder',prompt:`Mô phỏng dirty checking collection @OneToMany. {{Parent}} có danh sách {{Child}} (có {{id}} và {{name}}). Cài {{CollectionTracker}}:
- {{load(parentId, children)}}: {{children}} là List<Child> theo thứ tự. Tạo managed parent, lưu snapshot collection = danh sách id Child theo thứ tự.
- {{getChildren()}}: trả về list hiện tại (managed).
- {{flush()}}: so snapshot cũ với list hiện tại, trả về danh sách action theo thứ tự:
  - {{"INSERT child <id>"}} cho child mới (chưa có trong snapshot).
  - {{"DELETE child <id>"}} cho child bị xóa (có trong snapshot, không có trong hiện tại).
  - {{"MOVE child <id> to <index>"}} cho child đổi vị trí (cả hai list đều có, nhưng index khác nhau).
  Sau flush, cập nhật snapshot = list hiện tại.
- Entity Child được coi là "mới" nếu {{id}} chưa từng xuất hiện trong snapshot nào trước đó.`,
  starter:`class Child {long id;String name;Child(long i,String n){id=i;name=n;}}
class CollectionTracker {
    CollectionTracker(long parentId, List<Child> children){throw new UnsupportedOperationException("TODO");}
    List<Child> getChildren(){throw new UnsupportedOperationException("TODO");}
    List<String> flush(){throw new UnsupportedOperationException("TODO");}
}`,
  tests:`public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        CollectionTracker t = new CollectionTracker(1, List.of(new Child(10, "A"), new Child(20, "B")));
        check("initial flush empty", t.flush().isEmpty(), "flush=" + t.flush());
        List<Child> kids = t.getChildren();
        kids.add(new Child(30, "C"));
        List<String> f1 = t.flush();
        check("add at end", f1.equals(List.of("INSERT child 30")), "f1=" + f1);
        List<String> f2 = t.flush();
        check("second flush empty", f2.isEmpty(), "f2=" + f2);
        kids.add(0, new Child(40, "D"));  // chen dau
        List<String> f3 = t.flush();
        check("add at front shifts others", f3.contains("INSERT child 40") && f3.stream().anyMatch(s -> s.startsWith("MOVE child")), "f3=" + f3);
        kids.removeIf(c -> c.id == 20);   // xoa B
        List<String> f4 = t.flush();
        check("remove triggers DELETE", f4.contains("DELETE child 20"), "f4=" + f4);
        // swap A and C
        List<Child> kids2 = t.getChildren();  // [D, A, C]
        Collections.swap(kids2, 1, 2);        // [D, C, A]
        List<String> f5 = t.flush();
        check("reorder triggers MOVE", f5.stream().filter(s -> s.startsWith("MOVE")).count() == 2, "f5=" + f5);
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
  reference:`class Child {long id;String name;Child(long i,String n){id=i;name=n;}}
class CollectionTracker {
    long parentId;
    List<Child> current;
    List<Long> snapshotOrder;  // danh sach id theo thu tu luc load/flush gan nhat
    Set<Long> everSeen = new HashSet<>();  // tat ca id da tung xuat hien
    CollectionTracker(long parentId, List<Child> children) {
        this.parentId = parentId;
        this.current = new ArrayList<>(children);
        this.snapshotOrder = children.stream().map(c -> c.id).collect(Collectors.toList());
        for(Child c:children)everSeen.add(c.id);
    }
    List<Child> getChildren(){return current;}
    List<String> flush(){
        List<String> out = new ArrayList<>();
        List<Long> nowOrder = current.stream().map(c -> c.id).collect(Collectors.toList());
        // Xac dinh child moi (chua bao gio trong everSeen)
        for(Child c:current)if(everSeen.add(c.id))out.add("INSERT child " + c.id);
        // Xoa: id co trong snapshot ma khong co trong nowOrder
        for(Long id: snapshotOrder) if(!nowOrder.contains(id)) out.add("DELETE child " + id);
        // Move: id co ca hai, nhung vi tri khac
        for(int i=0;i<nowOrder.size();i++){
            Long id = nowOrder.get(i);
            int oldIdx = snapshotOrder.indexOf(id);
            if(oldIdx >= 0 && oldIdx != i) out.add("MOVE child " + id + " to " + i);
        }
        snapshotOrder = nowOrder;
        return out;
    }
}`,
  hints:['Giữ snapshotOrder (List<Long>) là thứ tự id lúc load/flush cuối.','everSeen (Set<Long>) để nhận biết child "mới" hoàn toàn vs child đã từng có rồi bị xóa sau đó thêm lại.','flush: duyệt nowOrder, so với snapshotOrder. INSERT cho child mới (everSeen.add trả true). DELETE cho id trong snapshotOrder mà không còn trong nowOrder. MOVE cho id có trong cả hai nhưng index khác.'],
  explain:`Collection dirty checking so sánh toàn bộ danh sách (so sánh tham chiếu entity hoặc so id). Lỗi hay gặp:
1. Không theo dõi "everSeen": child bị xóa rồi thêm lại coi là "mới" -> INSERT, nhưng thực tế có thể là cùng entity (nếu ứng dụng tạo Child mới với id cũ). Hibernate so theo instance managed.
2. Quên cập nhật snapshotOrder sau flush -> flush sau lặp lại action.
3. MOVE cần so sánh vị trí trong cả hai list, không chỉ tập hợp.`},
  {title:'Helper addLine/removeLine giữ hai phía khớp',prompt:`Cho sẵn {{Order}} (có {{lines}} List<Line>) và {{Line}} (có {{order}} field trỏ về Order, owning side). Cài {{OrderHelper}}:
- {{persist(order)}}: đăng ký order vào context (nếu chưa có).
- {{addLine(order, line)}}: thêm line vào {{order.lines}} (nếu chưa có) VÀ gán {{line.order = order}}.
- {{removeLine(order, line)}}: gỡ line khỏi {{order.lines}} VÀ đặt {{line.order = null}}.
- {{remove(order)}}: đánh dấu order bị xóa (mô phỏng {{cascade = REMOVE}} truyền xuống lines).
- {{flush()}}: trả danh sách SQL theo thứ tự: INSERT order (nếu order mới), INSERT line (cascade PERSIST), UPDATE FK (chỉ khi line.order == order đang duyệt), DELETE orphan (line bị removeLine và đã từng INSERT).
- Order bị remove: DELETE line (theo thứ tự collection) rồi DELETE order.
- Sau flush, trạng thái coi như đã đồng bộ, flush lại không lặp SQL.`,
  starter:`class Order { long id; List<Line> lines = new ArrayList<>(); Order(long i) { id = i; } }
class Line { long id; String sku; Order order; Line(long i, String s) { id = i; sku = s; } }
class OrderHelper {
    void persist(Order o) { throw new UnsupportedOperationException("TODO"); }
    void addLine(Order o, Line l) { throw new UnsupportedOperationException("TODO"); }
    void removeLine(Order o, Line l) { throw new UnsupportedOperationException("TODO"); }
    void remove(Order o) { throw new UnsupportedOperationException("TODO"); }
    List<String> flush() { throw new UnsupportedOperationException("TODO"); }
}`,
  tests:`public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        Order o1 = new Order(1);
        OrderHelper h1 = new OrderHelper();
        Line l1 = new Line(10, "A");
        h1.addLine(o1, l1);
        String[] want1 = { "INSERT INTO orders(id) VALUES(1)", "INSERT INTO order_line(id,sku) VALUES(10,'A')", "UPDATE order_line SET order_id=1 WHERE id=10" };
        List<String> s1 = h1.flush();
        check("owning side writes FK", Arrays.equals(want1, s1.toArray()), "sql = " + s1);
        check("helper keeps both sides", l1.order == o1 && o1.lines.contains(l1), "thieu mot phia");
        List<String> s2 = h1.flush();
        check("flush twice clean", s2.isEmpty(), "sql = " + s2);
        Order o2 = new Order(2);
        OrderHelper h2 = new OrderHelper();
        h2.persist(o2);
        Line l2 = new Line(20, "B");
        o2.lines.add(l2);  // chi them vao collection, KHONG set owning side
        String[] want3 = { "INSERT INTO orders(id) VALUES(2)", "INSERT INTO order_line(id,sku) VALUES(20,'B')" };
        List<String> s3 = h2.flush();
        check("inverse-only add writes no FK", Arrays.equals(want3, s3.toArray()), "sql = " + s3);
        Order p = new Order(3);
        Order q = new Order(4);
        OrderHelper h3 = new OrderHelper();
        Line l3 = new Line(30, "C");
        h3.addLine(p, l3);
        h3.flush();
        h3.addLine(q, l3);  // chuyen line sang order moi
        String[] want4 = { "INSERT INTO orders(id) VALUES(4)", "UPDATE order_line SET order_id=4 WHERE id=30" };
        List<String> s4 = h3.flush();
        check("FK follows owning side", Arrays.equals(want4, s4.toArray()), "sql = " + s4);
        Order r = new Order(5);
        OrderHelper h4 = new OrderHelper();
        Line l4 = new Line(50, "D");
        h4.addLine(r, l4);
        h4.flush();
        h4.removeLine(r, l4);
        String[] want5 = { "DELETE FROM order_line WHERE id=50" };
        List<String> s5 = h4.flush();
        check("orphanRemoval deletes child", Arrays.equals(want5, s5.toArray()), "sql = " + s5);
        Order e = new Order(6);
        OrderHelper h5 = new OrderHelper();
        h5.addLine(e, new Line(60, "F"));
        h5.addLine(e, new Line(61, "G"));
        h5.flush();
        h5.remove(e);
        String[] want7 = { "DELETE FROM order_line WHERE id=60", "DELETE FROM order_line WHERE id=61", "DELETE FROM orders WHERE id=6" };
        List<String> s7 = h5.flush();
        check("cascade REMOVE deletes children then parent", Arrays.equals(want7, s7.toArray()), "sql = " + s7);
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
  reference:`class Order { long id; List<Line> lines = new ArrayList<>(); Order(long i) { id = i; } }
class Line { long id; String sku; Order order; Line(long i, String s) { id = i; sku = s; } }
class OrderHelper {
    Map<Long, Order> managed = new LinkedHashMap<>();
    Set<Long> insOrder = new HashSet<>();
    Set<Long> insLine = new HashSet<>();
    Set<Long> orphans = new LinkedHashSet<>();
    Set<Long> removed = new HashSet<>();
    Map<Long, Long> fk = new HashMap<>();
    void persist(Order o) { managed.putIfAbsent(o.id, o); }
    void addLine(Order o, Line l) {
        if (!o.lines.contains(l)) o.lines.add(l);
        l.order = o;
        if (!managed.containsKey(o.id)) managed.put(o.id, o);
    }
    void removeLine(Order o, Line l) { o.lines.remove(l); l.order = null; orphans.add(l.id); }
    void remove(Order o) { removed.add(o.id); }
    List<String> flush() {
        List<String> out = new ArrayList<>();
        for (Order o : new ArrayList<>(managed.values())) {
            if (removed.contains(o.id)) {
                for (Line l : new ArrayList<>(o.lines)) {
                    if (l.order != o) continue;
                    if (insLine.remove(l.id)) { out.add("DELETE FROM order_line WHERE id=" + l.id); fk.remove(l.id); }
                    orphans.remove(l.id);
                }
                if (insOrder.remove(o.id)) out.add("DELETE FROM orders WHERE id=" + o.id);
                managed.remove(o.id);
                continue;
            }
            if (!managed.containsKey(o.id)) managed.put(o.id, o);
            if (insOrder.add(o.id)) out.add("INSERT INTO orders(id) VALUES(" + o.id + ")");
            for (Line l : o.lines) {
                if (insLine.add(l.id)) out.add("INSERT INTO order_line(id,sku) VALUES(" + l.id + ",'" + l.sku + "')");
                if (l.order == o && !Objects.equals(fk.put(l.id, o.id), o.id))
                    out.add("UPDATE order_line SET order_id=" + o.id + " WHERE id=" + l.id);
            }
        }
        for (Long id : new ArrayList<>(orphans)) {
            if (insLine.remove(id)) { out.add("DELETE FROM order_line WHERE id=" + id); fk.remove(id); }
            orphans.remove(id);
        }
        return out;
    }
}`,
  hints:['Giữ ba tập đã ghi: insOrder, insLine, fk (lineId -> order_id đã ghi). Flush chỉ sinh SQL khi chúng thay đổi.','addLine: BẮT BUỘC gán line.order = order; test "inverse-only add writes no FK" kiểm tra chính điều này.','FK chỉ xét khi line.order == order đang duyệt. Dòng đã đổi cha thì cha mới sinh UPDATE.','Orphan (bị removeLine, đã INSERT) xử lý sau vòng duyệt order, nhớ xóa khỏi insLine để flush sau không lặp DELETE.','Order bị remove mà chưa INSERT thì không sinh DELETE.'],
  explain:`Ba cơ chế tách bạch:
- Cascade PERSIST: mọi line trong collection của order managed đều được INSERT, bất kể line.order trỏ đâu.
- Owning side: UPDATE FK chỉ sinh khi line.order == order đang duyệt. Dòng "quên" set owning side có row nhưng FK null.
- orphanRemoval: DELETE khi gỡ khỏi collection; cascade REMOVE: DELETE khi xóa cha.
Lỗi hay gặp: so FK theo collection thay theo line.order; quên theo dõi "giá trị đã ghi" gây UPDATE lặp; xóa cha trước con vi phạm FK; sinh DELETE cho entity chưa INSERT.`}],
  check:[{q:'Bạn gọi {{order.getLines().add(line)}} mà không gọi {{line.setOrder(order)}}, với {{cascade = PERSIST}}. Sau flush:',options:['Hibernate tự set owning side giúp bạn','Line được INSERT nhưng cột order_id vẫn null','Không có câu SQL nào cho bảng order_line','Hibernate ném lỗi lúc persist'],answer:1,explain:`Collection là phía inverse nên chỉ thêm vào đó không đủ để Hibernate biết FK. Cascade PERSIST vẫn lưu line (nó nằm trong graph được cascade), vì vậy line thành row mồ côi với order_id null. Muốn đúng phải set cả hai phía trong helper. Nếu không có cascade thì line ở state new và persist(order) mới báo lỗi "entity not persistent" — đó là trường hợp khác.`},{q:'{{@ManyToOne(cascade = CascadeType.REMOVE)}} trên field {{Order.customer}} gây ra điều gì khi {{em.remove(order)}}?',options:['Chỉ xóa dòng trong bảng orders','Xóa luôn cả Customer, dù khách còn đơn hàng khác','Bỏ liên kết và giữ Customer','Ném lỗi vì ManyToOne không hỗ trợ cascade'],answer:1,explain:`Customer là dữ liệu dùng chung. REMOVE cascades xuống nó nghĩa là mỗi lần hủy một đơn là mất một khách hàng (và các đơn khác của khách đó thành tham chiếu treo, hoặc bị chặn bởi FK). Đây là lỗi kinh điển gây mất dữ liệu. ManyToOne vẫn nhận cascade nên không có lỗi khai báo; không tồn tại chế độ "chỉ bỏ liên kết" — Hibernate gọi remove trên chính entity mà cascade trỏ tới.`},{q:'orphanRemoval và cascade REMOVE khác nhau ở điểm nào?',options:['orphanRemoval chạy khi entity con bị gỡ khỏi collection; REMOVE chạy khi entity cha bị remove','orphanRemoval chỉ dùng cho ManyToOne','Hai cái là một, chỉ khác tên','REMOVE xóa theo collection còn orphanRemoval xóa theo primary key'],answer:0,explain:`orphanRemoval kích hoạt khi liên kết bị cắt (gỡ khỏi collection, owning side đặt null) — tức "con không còn chủ thì chết". {{cascade = REMOVE}} kích hoạt khi bạn xóa cha. orphanRemoval không khai báo được trên {{@ManyToMany}}, và không áp dụng cho ManyToOne theo nghĩa sở hữu ở chiều ngược lại.`},{q:'Vì sao {{orphanRemoval = true}} trên collection 100.000 dòng gây chậm và OOM?',options:['Vì Hibernate sinh 100.000 câu DELETE riêng lẻ','Vì Hibernate phải tải cả 100.000 dòng lên RAM để so với snapshot','Vì database không hỗ trợ xóa hàng loạt','Vì cascade REMOVE chạy đệ quy'],answer:1,explain:`Để biết dòng nào thành orphan, Hibernate phải tải cả collection lên persistence context và so với snapshot lưu lúc load. 100.000 dòng -> heap phình, flush chậm. Cách khắc phục: bulk JPQL DELETE kèm @Modifying(clearAutomatically=true) rồi clear context.`}],tags:['collection dirty checking','orphanRemoval','cascade','owning side']
},
{
  id:'lesson-jpa-034',track:'jpa',order:34,title:'Pessimistic locking: SELECT FOR UPDATE, deadlock và khi nào dùng thay vì @Version',level:'senior',minutes:30,
  goals:['Giải thích pessimistic locking (SELECT ... FOR UPDATE) khóa hàng trong database, khác optimistic locking ở đâu','Hiểu các lock mode: PESSIMISTIC_READ, PESSIMISTIC_WRITE, PESSIMISTIC_FORCE_INCREMENT, OPTIMISTIC, OPTIMISTIC_FORCE_INCREMENT','Biết deadlock xảy ra như thế nào khi nhiều transaction khóa hàng theo thứ tự khác nhau, và cách phòng tránh','So sánh chọn pessimistic vs optimistic: tranh chấp cao/hàng nóng vs đọc nhiều ghi ít, timeout, retry'],
  body:`### Hiểu nhanh: pessimistic locking giữ khóa trong database
Optimistic locking (@Version) "tin tưởng" không ai xung đột, chỉ kiểm tra lúc ghi. Pessimistic locking (bi quan) **giữ khóa hàng ngay khi đọc**, ngăn người khác sửa hoặc đọc (tuỳ mode) cho đến khi transaction kết thúc. Trong JPA/Hibernate dùng qua {{LockModeType}} hoặc JPQL {{SELECT ... FOR UPDATE}}.

Khi một transaction thực hiện {{SELECT ... FOR UPDATE}} trên một hàng, database đặt **exclusive lock (khóa độc quyền)** trên hàng đó. Transaction khác muốn UPDATE/DELETE hàng đó phải **chờ** cho đến khi transaction đầu commit hoặc rollback. Nếu chờ quá {{lock_timeout}} (cấu hình DB hoặc driver) thì ném {{LockTimeoutException}}.

### Các LockModeType trong JPA
| Lock Mode | SQL tương đương | Ý nghĩa | Dùng khi nào |
|---|---|---|---|
| {{PESSIMISTIC_WRITE}} | {{SELECT ... FOR UPDATE}} | Khóa độc quyền: chặn đọc/ghi của người khác (trừ SELECT thường không FOR UPDATE) | Sửa hàng nóng, tranh chấp cao, đoạn xử lý ngắn |
| {{PESSIMISTIC_READ}} | {{SELECT ... FOR SHARE}} (PG) / {{LOCK IN SHARE MODE}} (MySQL) | Khóa chia sẻ: cho phép đọc, chặn ghi | Đọc dữ liệu để quyết định ghi sau, muốn chắc không ai sửa lúc đó |
| {{PESSIMISTIC_FORCE_INCREMENT}} | FOR UPDATE + tăng version | Giống WRITE nhưng còn tăng @Version | Kết hợp optimistic+pessimistic, đảm bảo version tăng để invalid L2 cache |
| {{OPTIMISTIC}} | (không khóa DB) | Chỉ kiểm tra @Version lúc flush | Đọc nhiều ghi ít, form mở lâu |
| {{OPTIMISTIC_FORCE_INCREMENT}} | (không khóa DB) | Kiểm tra version và ép tăng version | Đọc entity để quyết định ghi logic nghiệp vụ, muốn version tăng |

### Cách dùng trong Spring Data JPA
~~~java
@Lock(LockModeType.PESSIMISTIC_WRITE)
@Query("SELECT p FROM Product p WHERE p.id = :id")
Optional<Product> findForUpdate(@Param("id") Long id);

// Hoặc dùng EntityManager trực tiếp:
Product p = em.find(Product.class, id, LockModeType.PESSIMISTIC_WRITE);

// Hoặc find rồi lock:
Product p = em.find(Product.class, id);
em.lock(p, LockModeType.PESSIMISTIC_WRITE);
~~~

### Deadlock: khi hai transaction khóa lẫn nhau
Deadlock (chết chóc) xảy ra khi:
- Transaction A khóa hàng 1, rồi muốn khóa hàng 2.
- Transaction B khóa hàng 2, rồi muốn khóa hàng 1.
Cả hai chờ nhau mãi. Database phát hiện deadlock (thường sau vài giây) và chọn một transaction làm **victim** (nạn nhân) -> rollback, ném exception.

Ví dụ kinh điển: chuyển tiền giữa hai tài khoản.
~~~java
// Thread A: chuyển 100 từ acc 1 -> acc 2
@Transactional
void transferA() {
    Account a1 = em.find(Account.class, 1L, LockModeType.PESSIMISTIC_WRITE);
    Account a2 = em.find(Account.class, 2L, LockModeType.PESSIMISTIC_WRITE); // deadlock nếu B ngược lại
    a1.setBalance(a1.getBalance() - 100);
    a2.setBalance(a2.getBalance() + 100);
}

// Thread B: chuyển 50 từ acc 2 -> acc 1
@Transactional
void transferB() {
    Account a2 = em.find(Account.class, 2L, LockModeType.PESSIMISTIC_WRITE);
    Account a1 = em.find(Account.class, 1L, LockModeType.PESSIMISTIC_WRITE); // deadlock!
    a2.setBalance(a2.getBalance() - 50);
    a1.setBalance(a1.getBalance() + 50);
}
~~~

### Phòng tránh deadlock
1. **Luôn khóa theo thứ tự cố định**: ví dụ theo id tăng dần (khóa id nhỏ trước). Code trên phải sort danh sách id trước khi lock.
2. **Giữ khóa ngắn nhất có thể**: logic giữa lock và commit càng ít càng tốt. Đừng gọi API ngoài, đừng tính toán phức tạp trong khi giữ khóa.
3. **Timeout thấp**: cấu hình {{lock_timeout}} (PostgreSQL: {{SET lock_timeout = '5s'}}, MySQL: {{innodb_lock_wait_timeout}}) để deadlock victim được chọn nhanh hơn.
4. **Retry với backoff**: bắt {{LockTimeoutException}} hoặc {{PessimisticLockException}}, retry transaction mới (giống optimistic retry).
5. **Cân nhắc optimistic locking cho trường hợp này**: nếu tranh chấp không quá cao, @Version + retry nhẹ nhàng hơn, không deadlock.

### Khi nào chọn pessimistic thay vì optimistic?
| Tiêu chí | Optimistic (@Version) | Pessimistic (FOR UPDATE) |
|---|---|---|
| Tranh chấp | Hiếm, đọc nhiều ghi ít | Cao, hàng "nóng" (bộ đếm, đặt vé) |
| Độ dài transaction | Dài (form web mở 10 phút) | Ngắn (xử lý xong commit ngay) |
| Khóa DB | Không | Có (gây chờ, deadlock, timeout) |
| Xử lý xung đột | Retry hoặc trả 409 | Chờ (block) hoặc timeout |
| Side effect ngoài DB | Dễ retry (idempotency) | Khó retry vì đã giữ khóa |

Quy tắc ngón tay cái:
- **@Version**: form chỉnh sửa người dùng mở lâu, đọc nhiều ghi ít, xung đột hiếm.
- **SELECT FOR UPDATE**: bộ đếm tồn kho, đặt vé xe/bus, hàng "nóng" bị hàng chục request/giây cùng sửa, logic xử lý ngắn (< 100ms).

### Lock timeout và exception
Khi transaction khác giữ khóa, transaction hiện tại bị **block** (chờ). Nếu quá {{lock_timeout}}:
- PostgreSQL: ném {{PSQLException: ERROR: lock timeout}}.
- MySQL: ném {{Lock wait timeout exceeded}}.
- Hibernate bọc thành {{PessimisticLockException}} (subclass của {{LockException}}), Spring dịch thành {{CannotAcquireLockException}}.

Khác với {{OptimisticLockException}}: pessimistic timeout là **chờ quá lâu**, optimistic conflict là **đã sửa xong nhưng version đã đổi**. Cả hai đều cần retry transaction mới.

### PESSIMISTIC_FORCE_INCREMENT: kết hợp hai thế giới
Dùng khi bạn muốn:
1. Khóa hàng để chắc chắn không ai sửa lúc bạn đọc (pessimistic).
2. Vẫn tăng @Version để invalid second-level cache và phát hiện conflict nếu có transaction khác dùng optimistic locking trên entity này.

~~~java
em.lock(product, LockModeType.PESSIMISTIC_FORCE_INCREMENT);
// hoặc
@Lock(LockModeType.PESSIMISTIC_FORCE_INCREMENT)
Product findForUpdate(Long id);
~~~
SQL: {{SELECT ... FOR UPDATE}} + {{UPDATE product SET version = version + 1 WHERE id = ?}} (hoặc tăng version lúc flush).

### Ví dụ đời thực: hệ thống giảm giá flash sale
Flash sale 10.000 lượt mua cho 100 sản phẩm. Mỗi sản phẩm là một "hàng nóng": hàng chục request/giây cùng {{stock--}}.
- Thử @Version: conflict rate 90%, retry liên tục, CPU 100%, response time nổ.
- Chuyển sang {{UPDATE product SET stock = stock - 1 WHERE id = ? AND stock > 0}} (atomic update, không lock, không version) -> conflict rate 0%, response 5ms.
- Nếu logic phức tạp (kiểm tra user đã mua, giới hạn mỗi người...): dùng {{SELECT ... FOR UPDATE}} trên hàng sản phẩm, xử lý nhanh trong 5ms, commit. Deadlock không xảy ra vì chỉ khóa **một hàng** mỗi transaction. Cấu hình lock_timeout=2s, retry 3 lần.

Lesson: hàng nóng + logic đơn giản -> atomic update SQL. Hàng nóng + logic phức tạp -> pessimistic lock ngắn + timeout + retry. Đừng dùng @Version cho hàng nóng.

### Cơ chế từng bước: từ SELECT FOR UPDATE đến commit
Hiểu từng bước để thấy tại sao pessimistic lock giữ khóa DB và gây chờ:

1. **SELECT ... FOR UPDATE**: transaction chạy câu SELECT kèm mệnh đề khóa. Database kiểm tra hàng đó có bị khóa bởi transaction khác không. Nếu chưa -> đặt exclusive lock, trả dữ liệu. Nếu có -> transaction hiện tại **block** (ngủ) cho đến khi transaction kia commit/rollback hoặc hết timeout.
2. **Xử lý trong RAM**: transaction đọc dữ liệu, tính toán, sửa object managed. Khóa DB vẫn được giữ suốt thời gian này.
3. **Flush**: Hibernate sinh UPDATE/DELETE. Vì đã giữ khóa, không transaction nào khác có thể can thiệp vào hàng này.
4. **Commit**: transaction kết thúc, database giải phóng khóa. Transaction khác đang chờ bị đánh thức, tiếp tục chạy.

Vì sao giữ khóa suốt transaction? Để đảm bảo **cô lập tuyệt đối**: dữ liệu bạn đọc không bao giờ bị ai khác sửa cho đến khi bạn xong. Chi phí: chờ, deadlock, connection pool bị chiếm.

### Lỗi hay gặp trên production
- **Giữ khóa quá lâu**: transaction SELECT FOR UPDATE -> gọi API thanh toán bên ngoài (2 giây) -> commit. Trong 2 giây, hàng đó bị khóa, request khác chờ -> connection pool cạn, API timeout. Sửa: chỉ lock khi đã sẵn sàng commit, hoặc dùng optimistic/atomic update.
- **Deadlock do thứ tự khóa khác nhau**: service A lock order 1 rồi 2, service B lock order 2 rồi 1. Sửa: luôn sort id trước khi lock.
- **Không cấu hình lock_timeout**: transaction chờ mãi (hoặc rất lâu) -> request treo, thread pool cạn. Luôn set lock_timeout ở DB hoặc driver.
- **Retry pessimistic lock trong cùng transaction**: bắt exception rồi lock lại trong method @Transactional là sai (transaction đã rollback-only). Retry phải ở lớp ngoài, transaction mới mỗi lần.
- **Dùng PESSIMISTIC_READ cho ghi**: PESSIMISTIC_READ (FOR SHARE) cho phép nhiều transaction đọc cùng lúc, nhưng khi một transaction muốn UPGRADE lên WRITE (để UPDATE) thì có thể deadlock với transaction đang giữ SHARE. Chỉ dùng PESSIMISTIC_READ khi thực sự chỉ đọc để quyết định.

### Trả lời mẫu khi phỏng vấn
"Optimistic locking (@Version) không giữ khóa DB, chỉ kiểm tra version lúc ghi, phù hợp đọc nhiều ghi ít, form mở lâu. Pessimistic locking (SELECT FOR UPDATE) giữ exclusive lock trong DB ngay khi đọc, phù hợp hàng nóng (bộ đếm, flash sale) tranh chấp cao, xử lý ngắn. Deadlock xảy ra khi hai transaction khóa hàng theo thứ tự ngược nhau; phòng bằng cách luôn lock theo thứ tự id cố định, timeout ngắn, retry transaction mới. @Version cho hàng nóng sẽ conflict liên tục, CPU 100%; nên dùng atomic UPDATE hoặc pessimistic lock ngắn."

### Liên hệ phỏng vấn
1. **"Pessimistic lock khác optimistic lock ở chỗ nào?"** — Pessimistic giữ khóa DB (SELECT FOR UPDATE) ngay khi đọc, chặn người khác sửa/xóa cho đến khi commit/rollback. Optimistic không giữ khóa, chỉ kiểm tra @Version lúc flush. Pessimistic gây chờ, deadlock, timeout; optimistic gây retry/409.
2. **"Deadlock xảy ra khi nào và phòng như thế nào?"** — Khi T1 khóa A rồi muốn B, T2 khóa B rồi muốn A. Phòng: luôn khóa theo thứ tự id tăng dần, timeout thấp, giữ khóa ngắn, retry transaction mới.
3. **"Khi nào dùng SELECT FOR UPDATE thay vì @Version?"** — Hàng nóng (bộ đếm, flash sale, đặt vé) tranh chấp cao, logic xử lý ngắn. @Version cho hàng này conflict liên tục, retry làm tải tăng. FOR UPDATE block request đến lượt, xử lý xong commit ngay.
4. **"PESSIMISTIC_FORCE_INCREMENT dùng khi nào?"** — Khi muốn vừa khóa hàng (pessimistic) vừa tăng @Version để invalid L2 cache và phát hiện conflict nếu có transaction khác dùng optimistic trên entity này.
5. **"Lock timeout gây ra exception gì, và retry như thế nào?"** — Ném {{PessimisticLockException}} (Hibernate) -> {{CannotAcquireLockException}} (Spring). Retry: mở transaction **mới**, lock lại, xử lý, giới hạn số lần, có backoff. Không retry trong cùng transaction (đã rollback-only).`,
  exercises:[{title:'Mô phỏng SELECT FOR UPDATE với deadlock detection',prompt:`Mô phỏng database khóa hàng. {{LockManager}} quản lý lock trên các row (id kiểu long):
- {{lockWrite(txnId, rowId, timeoutMs)}}: thử đặt exclusive lock cho transaction {{txnId}} trên {{rowId}}. Nếu row đang được lock bởi transaction khác -> chờ tối đa {{timeoutMs}}. Nếu hết timeout -> trả {{false}} (giả lập LockTimeoutException). Nếu row đang được lock bởi **cùng** {{txnId}} -> trả {{true}} (reentrant). Nếu row trống -> đặt lock, trả {{true}}.
- {{unlock(txnId, rowId)}}: gỡ lock của {{txnId}} trên {{rowId}}.
- {{unlockAll(txnId)}}: gỡ mọi lock của {{txnId}} (commit/rollback).
- {{detectDeadlock(txnId, waitingForRowId)}}: trước khi chờ lock trên {{waitingForRowId}}, kiểm tra xem có tạo thành chu trình chờ không. Ví dụ: T1 giữ A chờ B, T2 giữ B chờ A -> deadlock. Trả {{true}} nếu phát hiện deadlock (giả lập DB chọn victim).`,
  starter:`class LockManager {
    LockManager(){}
    boolean lockWrite(String txnId, long rowId, long timeoutMs){throw new UnsupportedOperationException("TODO");}
    void unlock(String txnId, long rowId){throw new UnsupportedOperationException("TODO");}
    void unlockAll(String txnId){throw new UnsupportedOperationException("TODO");}
    boolean detectDeadlock(String txnId, long waitingForRowId){throw new UnsupportedOperationException("TODO");}
}`,
  tests:`public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        LockManager m = new LockManager();
        check("first lock succeeds", m.lockWrite("T1", 1, 100), "T1 lock row 1");
        check("second txn waits and times out", !m.lockWrite("T2", 1, 50), "T2 should timeout");
        check("reentrant lock ok", m.lockWrite("T1", 1, 100), "T1 lock same row again");
        m.unlockAll("T1");
        check("after unlock, T2 can lock", m.lockWrite("T2", 1, 100), "T2 lock row 1");
        m.unlockAll("T2");
        // deadlock: T1 holds 1 waits 2, T2 holds 2 waits 1
        m.lockWrite("T1", 1, 1000);
        m.lockWrite("T2", 2, 1000);
        m.lockWrite("T1", 2, 50);  // T1 waits for 2 (held by T2)
        m.lockWrite("T2", 1, 50);  // T2 waits for 1 (held by T1)
        check("T1 waiting for 2 detects deadlock with T2", m.detectDeadlock("T1", 2), "deadlock T1->2");
        check("T2 waiting for 1 detects deadlock with T1", m.detectDeadlock("T2", 1), "deadlock T2->1");
        m.unlockAll("T1"); m.unlockAll("T2");
        // no deadlock: T1 holds 1 waits 2, T3 holds 3 waits 1 (no cycle)
        m.lockWrite("T1", 1, 1000);
        m.lockWrite("T3", 3, 1000);
        check("no cycle T1->2, T3->1", !m.detectDeadlock("T1", 2), "no deadlock");
        check("no cycle T3->1", !m.detectDeadlock("T3", 1), "no deadlock");
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
  reference:`class LockManager {
    Map<Long, String> rowOwner = new HashMap<>();           // rowId -> txnId holding lock
    Map<String, Set<Long>> txnRows = new HashMap<>();       // txnId -> set of rowIds held
    Map<String, Long> waitingFor = new HashMap<>();         // txnId -> rowId it's waiting for\n    boolean lockWrite(String txnId, long rowId, long timeoutMs) {\n        String owner = rowOwner.get(rowId);\n        if (owner == null) { rowOwner.put(rowId, txnId); txnRows.computeIfAbsent(txnId, k -> new HashSet<>()).add(rowId); return true; }\n        if (owner.equals(txnId)) return true;  // reentrant\n        waitingFor.put(txnId, rowId);\n        return false;  // timeout (simplified for test)\n    }\n    void unlock(String txnId, long rowId) {\n        if (txnId.equals(rowOwner.get(rowId))) {\n            rowOwner.remove(rowId);\n            txnRows.getOrDefault(txnId, Collections.emptySet()).remove(rowId);\n        }\n    }\n    void unlockAll(String txnId) {\n        for (Long rowId : txnRows.getOrDefault(txnId, Collections.emptySet())) rowOwner.remove(rowId);\n        txnRows.remove(txnId);\n        waitingFor.remove(txnId);\n    }\n    boolean detectDeadlock(String txnId, long waitingForRowId) {\n        // Simulate: txnId will wait for waitingForRowId\n        // Temporarily add this edge and check for cycle\n        String targetOwner = rowOwner.get(waitingForRowId);\n        if (targetOwner == null || targetOwner.equals(txnId)) return false;\n        // DFS from targetOwner following wait-for edges, including the simulated edge txnId -> waitingForRowId\n        Set<String> visited = new HashSet<>();\n        String curr = targetOwner;\n        while (curr != null && !visited.contains(curr)) {\n            if (curr.equals(txnId)) return true;  // cycle found\n            visited.add(curr);\n            Long waitingRow = waitingFor.get(curr);  // what row is curr waiting for?\n            if (waitingRow == null) {\n                // If curr is not waiting for anything, check if curr is the simulated waiter (txnId)\n                // This handles the case where targetOwner (T2) would wait for a row owned by txnId (T1)\n                // but we don't have that info yet. The cycle is: txnId -> waitingForRowId -> targetOwner -> ... -> txnId
                break;
            }
            curr = rowOwner.get(waitingRow);  // who owns that row?
        }
        // Check direct 2-cycle: txnId waits for row owned by targetOwner, and targetOwner waits for row owned by txnId
        Long targetWaitingRow = waitingFor.get(targetOwner);
        if (targetWaitingRow != null) {
            String ownerOfTargetWaitingRow = rowOwner.get(targetWaitingRow);
            if (ownerOfTargetWaitingRow != null && ownerOfTargetWaitingRow.equals(txnId)) return true;
        }
        return false;
    }
}`,
  hints:['rowOwner: rowId -> txnId đang giữ lock.','txnRows: txnId -> set rowId đang giữ (dùng cho unlockAll).','waitingFor: txnId -> rowId đang chờ (để detectDeadlock).','lockWrite: nếu row trống -> đặt lock; nếu cùng txn -> reentrant true; nếu txn khác -> ghi waitingFor và trả false (timeout).','detectDeadlock: xây dựng đồ thị wait-for: txnId đang chờ row X, chủ của X là txnY. Nếu từ txnY đi theo chuỗi chờ có quay về txnId -> deadlock.'],
  explain:`Pessimistic lock trong DB là exclusive lock trên hàng. Transaction giữ lock cho đến commit/rollback. Deadlock là chu trình chờ: T1 giữ A chờ B, T2 giữ B chờ A. DB phát hiện bằng wait-for graph và chọn victim rollback. Mô phỏng đơn giản: rowOwner + waitingFor, detectDeadlock DFS tìm chu trình. Production: luôn lock theo thứ tự id cố định, timeout ngắn, retry transaction mới.`},
  {title:'Retry pessimistic lock với backoff',prompt:`Mô phỏng transaction pessimistic lock với retry. {{PessimisticService}} có:
- {{executeWithLock(id, work, maxRetries, baseDelayMs)}}: thử tối đa {{maxRetries}} lần. Mỗi lần:
  1. Gọi {{lockManager.lockWrite(txnId, id, timeoutMs)}} với {{txnId = "txn-" + attempt}}.
  2. Nếu lock thành công: chạy {{work.run()}} (có thể ném exception). Nếu work thành công -> {{unlockAll}} và trả kết quả. Nếu work fail -> {{unlockAll}} và retry (nếu còn lần).
  3. Nếu lock thất bại (timeout): retry (nếu còn lần).
  4. Giữa các lần retry: ngủ {{baseDelayMs * attempt}} ms (exponential backoff: lần 1 ngủ baseDelayMs, lần 2 ngủ 2*baseDelayMs...).
- Hết retry mà chưa thành công -> ném {{IllegalStateException}}.
- {{lockManager}} tiêm từ ngoài (để test có thể mock).`,
  starter:`interface Work<T> { T run() throws Exception; }
class LockManager {
    boolean lockWrite(String txnId, long rowId, long timeoutMs){return true;}
    void unlockAll(String txnId){}
}
class PessimisticService {
    LockManager lockManager;
    PessimisticService(LockManager lm){lockManager=lm;}
    <T> T executeWithLock(long id, Work<T> work, int maxRetries, long baseDelayMs) throws Exception {
        throw new UnsupportedOperationException("TODO");
    }
}`,
  tests:`public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) throws Exception {
        // Test 1: lock succeeds first try
        LockManager lm1 = new LockManager() {
            boolean lockWrite(String txnId, long rowId, long timeoutMs) { return true; }
        };
        PessimisticService s1 = new PessimisticService(lm1);
        String r1 = s1.executeWithLock(1, () -> "ok", 3, 10);
        check("success first try", "ok".equals(r1), "result = " + r1);
        // Test 2: lock fails twice then succeeds
        AtomicInteger attempts = new AtomicInteger();
        LockManager lm2 = new LockManager() {
            boolean lockWrite(String txnId, long rowId, long timeoutMs) {
                return attempts.incrementAndGet() >= 3;
            }
        };
        PessimisticService s2 = new PessimisticService(lm2);
        String r2 = s2.executeWithLock(2, () -> "done", 5, 5);
        check("retry lock until success", "done".equals(r2) && attempts.get() == 3, "attempts = " + attempts.get());
        // Test 3: work fails, retries with new transaction
        AtomicInteger workCalls = new AtomicInteger();
        LockManager lm3 = new LockManager() { boolean lockWrite(String txnId, long rowId, long timeoutMs) { return true; } };
        PessimisticService s3 = new PessimisticService(lm3);
        boolean thrown = false;
        try {
            s3.executeWithLock(3, () -> { if (workCalls.incrementAndGet() < 2) throw new RuntimeException("fail"); return "ok"; }, 3, 1);
        } catch (Exception e) { thrown = true; }
        check("work fail retries", !thrown && workCalls.get() == 2, "workCalls = " + workCalls.get() + ", thrown = " + thrown);
        // Test 4: max retries exceeded
        LockManager lm4 = new LockManager() { boolean lockWrite(String txnId, long rowId, long timeoutMs) { return false; } };
        PessimisticService s4 = new PessimisticService(lm4);
        thrown = false;
        try { s4.executeWithLock(4, () -> "x", 3, 1); } catch (IllegalStateException e) { thrown = true; }
        check("max retries throws", thrown, "should throw IllegalStateException");
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
  reference:`interface Work<T> { T run() throws Exception; }
class LockManager {
    boolean lockWrite(String txnId, long rowId, long timeoutMs){return true;}
    void unlockAll(String txnId){}
}
class PessimisticService {
    LockManager lockManager;
    PessimisticService(LockManager lm){lockManager=lm;}
    <T> T executeWithLock(long id, Work<T> work, int maxRetries, long baseDelayMs) throws Exception {
        Exception lastEx = null;
        for (int attempt = 1; attempt <= maxRetries; attempt++) {
            String txnId = "txn-" + attempt;
            if (lockManager.lockWrite(txnId, id, 100)) {
                try {
                    T result = work.run();
                    lockManager.unlockAll(txnId);
                    return result;
                } catch (Exception e) {
                    lockManager.unlockAll(txnId);
                    lastEx = e;
                }
            } else {
                lastEx = new IllegalStateException("lock timeout");
            }
            if (attempt < maxRetries) {
                try { Thread.sleep(baseDelayMs * attempt); } catch (InterruptedException ie) { Thread.currentThread().interrupt(); throw new IllegalStateException("interrupted", ie); }
            }
        }
        throw new IllegalStateException("max retries exceeded", lastEx);
    }
}`,
  hints:['Mỗi lần thử là một transaction MỚI (txnId khác nhau).','Lock thành công -> chạy work; work thành công -> unlockAll -> return. Work fail -> unlockAll -> retry (nếu còn lần).','Lock thất bại (timeout) -> retry (nếu còn lần).','Backoff: ngủ baseDelayMs * attempt ms giữa các lần.','Hết retry -> ném IllegalStateException kèm lastEx.'],
  explain:`Pessimistic lock retry khác optimistic retry ở chỗ: optimistic retry đọc version mới rồi áp dụng lại ý định; pessimistic retry là **thử lock lại** (vì conflict là do chờ lock timeout hoặc work fail). Cả hai đều yêu cầu transaction mới mỗi lần. Backoff exponential giúp giảm áp lực khi tranh chấp cao. Production: lock_timeout DB thấp (1-5s), maxRetries 3-5.`}],
  check:[{q:'Pessimistic locking (SELECT FOR UPDATE) giữ khóa đến khi nào?',options:['Đến khi đọc xong dữ liệu','Đến khi transaction commit hoặc rollback','Đến khi flush','Đến khi gọi em.lock()'],answer:1,explain:`SELECT FOR UPDATE đặt exclusive lock trên hàng, lock được giữ suốt transaction cho đến commit hoặc rollback. Trong lúc đó transaction khác muốn UPDATE/DELETE hàng đó phải chờ (block).`},{q:'Deadlock xảy ra trong tình huống nào?',options:['Hai transaction cùng SELECT FOR UPDATE trên cùng một hàng','Transaction A khóa hàng 1 rồi muốn 2, Transaction B khóa hàng 2 rồi muốn 1','Một transaction lock quá nhiều hàng','Database không hỗ trợ row lock'],answer:1,explain:`Deadlock là chu trình chờ: T1 giữ A chờ B, T2 giữ B chờ A. Phòng tránh: luôn lock theo thứ tự id cố định (tăng dần), timeout ngắn, giữ khóa ngắn.`},{q:'Khi nào nên chọn pessimistic lock thay vì @Version?',options:['Form web người dùng mở 10 phút','Đọc nhiều ghi ít, xung đột hiếm','Hàng "nóng" tranh chấp cao (bộ đếm, flash sale), xử lý ngắn','Muốn tránh hoàn toàn deadlock'],answer:2,explain:`Hàng nóng tranh chấp cao làm @Version conflict liên tục, retry làm tải tăng. Pessimistic lock ngắn (vài ms) block request đến lượt, xử lý xong commit ngay. Form mở 10 phút thì optimistic hợp hơn (không giữ lock DB suốt 10 phút). Pessimistic lock vẫn CÓ THỂ gây deadlock chứ không tránh được.`},{q:'PESSIMISTIC_FORCE_INCREMENT làm gì thêm so với PESSIMISTIC_WRITE?',options:['Khóa nhẹ hơn','Tăng @Version để invalid L2 cache và phát hiện conflict với transaction optimistic','Tự động retry khi timeout','Cho phép đọc song song'],answer:1,explain:`PESSIMISTIC_FORCE_INCREMENT = FOR UPDATE + tăng version. Dùng khi muốn vừa khóa hàng (pessimistic) vừa tăng @Version để invalid second-level cache và phát hiện conflict nếu có transaction khác dùng @Version trên entity này.`}],tags:['pessimistic locking','SELECT FOR UPDATE','deadlock','LockModeType']
},
{
  id:'lesson-jpa-035',track:'jpa',order:35,title:'Persistence context là identity map: một session, một instance, và merge vs persist',level:'mid',minutes:25,
  goals:['Hiểu persistence context (L1 cache) là identity map: cùng id trong một session luôn là cùng một instance','Phân biệt persist (entity mới) vs merge (entity detached) và khi nào dùng cái nào','Biết detached entity, lazy proxy, và vì sao clear()/detach() làm mất managed state','So sánh identity guarantee trong một session với identity toàn ứng dụng'],
  body:`**Tóm tắt:** Persistence context là cache cấp 1 và đồng thời là identity map: trong một session, cùng một id luôn trả về cùng một instance, nên sửa ở chỗ này thì chỗ khác thấy ngay; persist cho entity mới, merge cho entity detached.

### Persistence context là gì
Khi bạn gọi {{em.find(Order.class, 1L)}} hoặc JPQL, Hibernate không chỉ query DB mà còn **đưa entity vào một Map (identity map)** theo id. Lần sau trong cùng session, {{find}} cùng id trả về **cùng instance** trong RAM, không xuống DB. Đây là "first-level cache" (L1) và cũng là "identity map".

### Identity guarantee
Trong một session: {{em.find(Order.class, 1L) == em.find(Order.class, 1L)}} là true (cùng tham chiếu). Đây là hợp đồng JPA: identity (==) tương đương với equality theo id trong phạm vi một persistence context. Nhờ vậy bạn không phải tự đồng bộ object: sửa field ở một nơi, mọi tham chiếu khác trong session thấy thay đổi.

### persist vs merge
- {{em.persist(newEntity)}}: entity đang ở trạng thái new/transient. persist đánh dấu nó managed; INSERT sinh ở flush. Nếu id đã tồn tại -> {{EntityExistsException}}.
- {{em.merge(detachedEntity)}}: entity detached (đã có id nhưng không còn trong context). merge **tìm bản managed theo id** trong context; nếu chưa có thì load từ DB (hoặc tạo mới), rồi copy state từ detached sang managed, trả về instance managed. **merge không sửa entity bạn truyền vào**, nó trả về bản managed mới.

Quy tắc: entity mới -> persist; entity detached (từ request/web, JSON deserialize) -> merge. Nhầm persist cho detached entity có id đã tồn tại gây EntityExistsException.

### Detach, clear và đóng session
- {{em.detach(e)}}: entity trở thành detached; thay đổi sau đó không được flush.
- {{em.clear()}}: detach toàn bộ managed entity trong session. Hay dùng trong batch import sau flush để giải phóng RAM.
- {{em.close()}}: đóng session; mọi managed entity thành detached.

Sau clear(), entity bạn còn giữ tham chiếu trở thành detached; truy cập lazy collection sẽ ném {{LazyInitializationException}}.

### Ví dụ đời thực
Web nhận JSON Order (detached, có id). Service load Order managed từ DB, copy field cần sửa từ DTO, rồi commit. Hoặc dùng {{em.merge(entity)}} với entity dựng từ JSON đó để Hibernate tự load + copy. Nếu dùng persist(entity) với id đã có -> EntityExistsException.

### Trả lời mẫu khi phỏng vấn
Persistence context là L1 cache và identity map: cùng id trong một session là cùng instance. persist cho entity mới, merge cho detached (trả về instance managed, không sửa input). clear/detach làm entity detached, lazy access ném exception. Identity guarantee chỉ trong session, không toàn app.

> Senior tip: identity guarantee chỉ trong session; hai session khác nhau có hai instance khác nhau cho cùng id, nên đừng so == giữa session.

### Chi tiết mở rộng
Hibernate giữ identity map là {{Map<EntityKey, Object>}}. find trước kiểm tra map; có thì trả instance, không query DB. merge tìm managed theo id; nếu absent thì load từ DB rồi copy. persist kiểm tra id null/assigned. clear xóa map và detach all. Lazy proxy giữ reference tới session; sau close ném LazyInitializationException.

### Lỗi hay gặp
- So sánh == entity giữa hai session -> luôn false dù cùng id.
- merge rồi dùng entity cũ (input) thay vì instance trả về -> thay đổi không được flush.
- persist entity detached có id assigned -> EntityExistsException.
- Truy cập lazy sau clear/close -> LazyInitializationException.

### Liên hệ phỏng vấn
Interviewer hỏi persist vs merge: persist entity mới, merge entity detached và trả instance managed. Identity map đảm bảo cùng id trong session là cùng instance. clear() giải phóng RAM nhưng detach entity.

### Chi tiết
Hibernate giữ identity map là Map<EntityKey, Object>. find trước kiểm tra map; có thì trả instance, không query DB. merge tìm managed theo id; nếu absent thì load từ DB rồi copy. persist kiểm tra id null/assigned. clear xóa map và detach all. Lazy proxy giữ reference tới session; sau close ném LazyInitializationException. So sánh == entity giữa hai session -> luôn false dù cùng id. merge rồi dùng entity cũ (input) thay vì instance trả về -> thay đổi không được flush. persist entity detached có id assigned -> EntityExistsException. Truy cập lazy sau clear/close -> LazyInitializationException.`,
  exercises:[{
    title:'Mini identity map',
    prompt:'Viết MiniIdentityMap<E> với put(id,e), get(id), contains(id), size(), clear(). get trả cùng instance nếu cùng id; clear làm get trả null.',
    starter:'class MiniIdentityMap<E> {\n    MiniIdentityMap(){}\n    void put(long id, E e){ throw new UnsupportedOperationException("TODO"); }\n    E get(long id){ throw new UnsupportedOperationException("TODO"); }\n    boolean contains(long id){ throw new UnsupportedOperationException("TODO"); }\n    int size(){ throw new UnsupportedOperationException("TODO"); }\n    void clear(){ throw new UnsupportedOperationException("TODO"); }\n}',
    tests:'public class Main {\n  static int passed=0,total=0;\n  static void check(String n,boolean ok,String d){total++; if(ok){passed++;System.out.println("PASS "+n);}else System.out.println("FAIL "+n+": "+d);}\n  public static void main(String[] a){\n    MiniIdentityMap<String> m=new MiniIdentityMap<>();\n    m.put(1,"A");\n    check("get returns same", m.get(1)=="A", "got "+m.get(1));\n    check("contains", m.contains(1), "expected true");\n    check("size", m.size()==1, "got "+m.size());\n    m.clear();\n    check("after clear get null", m.get(1)==null, "expected null");\n    check("size after clear", m.size()==0, "got "+m.size());\n    System.out.println("RESULT "+passed+"/"+total);\n  }\n}',
    reference:'class MiniIdentityMap<E> {\n    private final java.util.Map<Long,E> map=new java.util.HashMap<>();\n    void put(long id, E e){ map.put(id,e); }\n    E get(long id){ return map.get(id); }\n    boolean contains(long id){ return map.containsKey(id); }\n    int size(){ return map.size(); }\n    void clear(){ map.clear(); }\n}',
    hints:['Dùng Map<Long,E>.','clear xóa map.'],
    explain:'Identity map lưu entity theo id; clear làm entity detached.'
  }],
  check:[{q:'Trong một session, find cùng id hai lần trả về gì?',options:['Hai instance khác nhau','Cùng một instance','Instance mới từ DB lần thứ hai','Null lần thứ hai'],answer:1,explain:'Identity map đảm bảo cùng id trong session là cùng instance.'},{q:'merge(detachedEntity) trả về gì?',options:['Chính entity truyền vào','Instance managed mới (đã copy state)','Entity detached','Null nếu chưa tồn tại'],answer:1,explain:'merge trả về bản managed; entity input không bị sửa.'}],
  related:['jpa-001','jpa-013','jpa-021'],
  tags:['persistence context','identity map','persist','merge']
},
{
  id:'lesson-jpa-036',track:'jpa',order:36,title:'Optimistic locking theo field: @OptimisticLocking(DIRTY) và @DynamicUpdate để giảm conflict',level:'senior',minutes:30,
  goals:['Hiểu optimistic locking mặc định bảo vệ toàn hàng, và vì sao hai transaction sửa field khác nhau vẫn conflict','Biết Hibernate @OptimisticLocking(type=DIRTY) chỉ kiểm tra field đã sửa, giảm conflict','Biết @OptimisticLock(excluded=true) để loại field không quan trọng khỏi version check','So sánh ALL vs DIRTY và khi nào nên dùng cái nào'],
  body:`**Tóm tắt:** @Version mặc định (kiểu VERSION) bảo vệ toàn hàng: bất kỳ thay đổi nào cũng làm conflict. Hibernate hỗ trợ optimistic locking theo field (DIRTY, không dùng @Version): chỉ kiểm tra giá trị gốc của field đã sửa, nên hai transaction sửa field khác nhau không conflict; DIRTY bắt buộc kèm @DynamicUpdate để chỉ UPDATE cột đã đổi.

### Mặc định: VERSION (bảo vệ toàn hàng)
Khi entity có @Version, Hibernate sinh UPDATE ... WHERE id=? AND version=?. Nếu bất kỳ field nào đã đổi (kể cả field không liên quan), version tăng. Hai transaction đọc version v: A sửa stock, B sửa price. A commit (version v+1). B commit: WHERE version=v ảnh hưởng 0 hàng -> OptimisticLockException, dù hai người sửa field khác nhau. Đây là thiết kế an toàn: toàn hàng là một đơn vị nhất quán.

### DIRTY (theo field)
Hibernate (không phải JPA chuẩn) cho phép {{@OptimisticLocking(type = OptimisticLockType.DIRTY)}}. DIRTY là kiểu **versionless** (không dùng @Version và không kết hợp được với @Version trên cùng entity): khi flush, Hibernate đưa **giá trị gốc** của các field **đã đổi** vào WHERE thay cho điều kiện version. Hai transaction sửa field khác nhau: A sửa stock -> UPDATE ... SET stock=? WHERE id=? AND stock=? (giá trị gốc). B sửa price -> điều kiện price=? (giá trị gốc) vẫn còn đúng -> commit thành công. Conflict chỉ xảy ra khi cùng sửa một field (giá trị gốc trong WHERE không còn khớp nữa).

Yêu cầu: bắt buộc đồng thời khai báo {{@DynamicUpdate}} (thiếu nó thì Hibernate không sinh được UPDATE động theo field đã đổi và báo lỗi mapping). Hibernate phát hiện field đã đổi bằng dirty checking mặc định (so snapshot lúc flush); bytecode enhancement chỉ là tối ưu tùy chọn, bật hay không không làm DIRTY quay về ALL/VERSION.

### @OptimisticLock(excluded = true)
Đánh dấu field không tham gia version check. Ví dụ: {{lastAccessedAt}}, {{viewCount}} thay đổi thường xuyên nhưng không nên gây conflict cho field nghiệp vụ. Field excluded vẫn được UPDATE (nếu dirty), nhưng không đưa vào điều kiện kiểm tra ALL/DIRTY và — với entity có @Version — thay đổi của riêng field này không làm tăng version.

### Khi nào dùng DIRTY
- Entity có nhiều field độc lập (catalog product: name, price, stock, description) được sửa bởi nhiều actor khác nhau.
- Tỉ lệ conflict cao với kiểu mặc định VERSION (hay ALL) nhưng nghiệp vụ cho phép sửa song song field khác nhau.
- Bắt buộc kèm @DynamicUpdate để chỉ UPDATE cột đã đổi (giảm write amplification).

Khi KHÔNG dùng: aggregate root có invariant giữa các field (order: status và totalAmount phải nhất quán) -> VERSION (mặc định khi có @Version) an toàn hơn. Field-level locking có thể cho phép trạng thái trung gian không hợp lệ.

### Ví dụ đời thực
Catalog sản phẩm: marketing sửa description, kho sửa stock, pricing sửa price. Với cơ chế mặc định VERSION, ba người conflict liên tục. Với DIRTY, họ sửa song song; chỉ khi cùng sửa price mới conflict.

### Trả lời mẫu khi phỏng vấn
@Version mặc định (kiểu VERSION) bảo vệ toàn hàng. Hibernate @OptimisticLocking(DIRTY) — kiểu versionless, không dùng @Version — chỉ kiểm tra giá trị gốc của field đã sửa, giảm conflict khi nhiều actor sửa field khác nhau. @OptimisticLock(excluded=true) loại field như lastAccessedAt khỏi version check và không làm tăng version. DIRTY phù hợp entity nhiều field độc lập; aggregate có invariant nên giữ @Version mặc định.

> Senior tip: DIRTY là Hibernate-specific, không phải JPA chuẩn, và là cơ chế versionless: không dùng chung với @Version trên cùng entity, bắt buộc kèm @DynamicUpdate. Dirty checking so snapshot chạy mặc định — bytecode enhancement chỉ là tối ưu tùy chọn chứ không quyết định DIRTY có hoạt động hay không.

### Chi tiết mở rộng
Hibernate DirtyChecker so sánh snapshot; với DIRTY, WHERE clause chỉ thêm điều kiện cho property dirty. Excluded property không thêm điều kiện kiểm tra và không làm tăng @Version, nhưng vẫn update nếu dirty. Bytecode enhancement ghi nhận dirty trong setter; không có enhancement thì Hibernate so snapshot lúc flush (vẫn biết dirty). ALL thêm mọi property vào WHERE, còn VERSION (mặc định khi có @Version) chỉ thêm cột version vào WHERE; ALL và DIRTY đều không đi kèm @Version và bắt buộc @DynamicUpdate. Trade-off: DIRTY giảm conflict nhưng tăng độ phức tạp WHERE và có thể cho phép invariant violation.

### Lỗi hay gặp
- Tưởng DIRTY là JPA chuẩn -> không portable sang EclipseLink.
- Quên @DynamicUpdate khi dùng DIRTY/ALL -> Hibernate không sinh được UPDATE động và báo lỗi mapping lúc khởi động.
- Dùng DIRTY cho aggregate có invariant -> trạng thái không nhất quán.
- Dùng DIRTY/ALL kèm @Version trên cùng entity -> sai cơ chế: ALL/DIRTY là optimistic locking không dùng cột version, loại trừ lẫn nhau với @Version.

### Liên hệ phỏng vấn
Interviewer hỏi @Version mặc định bảo vệ gì: toàn hàng. DIRTY khác ALL thế nào: chỉ field đã sửa. Khi nào dùng DIRTY: entity nhiều field độc lập, nhiều actor. Khi nào không: aggregate có invariant.

### Chi tiết
Hibernate DirtyChecker so sánh snapshot; với DIRTY, WHERE clause chỉ thêm điều kiện cho property dirty. Excluded property không thêm điều kiện kiểm tra và không làm tăng @Version, nhưng vẫn update nếu dirty. Bytecode enhancement ghi nhận dirty trong setter; không có enhancement thì Hibernate so snapshot lúc flush (vẫn biết dirty). ALL thêm mọi property vào WHERE, còn VERSION (mặc định khi có @Version) chỉ thêm cột version vào WHERE; ALL và DIRTY đều không đi kèm @Version và bắt buộc @DynamicUpdate. Trade-off: DIRTY giảm conflict nhưng tăng độ phức tạp WHERE và có thể cho phép invariant violation. Tưởng DIRTY là JPA chuẩn -> không portable sang EclipseLink. Quên @DynamicUpdate khi dùng DIRTY/ALL -> Hibernate không sinh được UPDATE động và báo lỗi mapping lúc khởi động. Dùng DIRTY cho aggregate có invariant -> trạng thái không nhất quán. Dùng DIRTY/ALL kèm @Version trên cùng entity -> sai cơ chế: ALL/DIRTY là optimistic locking không dùng cột version, loại trừ lẫn nhau với @Version.`,
  exercises:[{
    title:'Field-level version check',
    prompt:'Viết FieldVersionedStore mô phỏng DIRTY locking. Entity có fields name, price, stock. read(id) trả version và snapshot. update(id, changedFields Map, expectedVersion) thành công nếu tất cả field trong changedFields còn khớp snapshot (không ai sửa cùng field); bump version. Conflict nếu một field đã đổi bởi người khác. Hỗ trợ excluded set (field không kiểm tra).',
    starter:'class FieldVersionedStore {\n    FieldVersionedStore(){}\n    void seed(int id, String name, int price, int stock){}\n    int version(int id){ throw new UnsupportedOperationException("TODO"); }\n    java.util.Map<String,Object> snapshot(int id){ throw new UnsupportedOperationException("TODO"); }\n    boolean update(int id, java.util.Map<String,Object> changed, java.util.Set<String> excluded){ throw new UnsupportedOperationException("TODO"); }\n}',
    tests:'public class Main {\n  static int passed=0,total=0;\n  static void check(String n,boolean ok,String d){total++; if(ok){passed++;System.out.println("PASS "+n);}else System.out.println("FAIL "+n+": "+d);}\n  public static void main(String[] a){\n    FieldVersionedStore s=new FieldVersionedStore(); s.seed(1,"A",10,5);\n    java.util.Map<String,Object> c1=new java.util.HashMap<>(); c1.put("price",12);\n    check("update price ok", s.update(1,c1,java.util.Set.of()), "expected true");\n    check("version bumped", s.version(1)==1, "got "+s.version(1));\n    // concurrent: another txn changes stock using old snapshot -> should still succeed (different field)\n    java.util.Map<String,Object> c2=new java.util.HashMap<>(); c2.put("stock",3);\n    check("different field ok", s.update(1,c2,java.util.Set.of()), "expected true");\n    // conflict same field\n    java.util.Map<String,Object> c3=new java.util.HashMap<>(); c3.put("price",15);\n    java.util.Map<String,Object> c4=new java.util.HashMap<>(); c4.put("price",20);\n    // simulate: first commit price\n    FieldVersionedStore s2=new FieldVersionedStore(); s2.seed(2,"B",10,5);\n    java.util.Map<String,Object> first=new java.util.HashMap<>(); first.put("price",12);\n    s2.update(2,first,java.util.Set.of());\n    java.util.Map<String,Object> second=new java.util.HashMap<>(); second.put("price",20);\n    check("same field conflict", !s2.update(2,second,java.util.Set.of()), "expected false");\n    // excluded field never conflicts\n    FieldVersionedStore s3=new FieldVersionedStore(); s3.seed(3,"C",10,5);\n    java.util.Map<String,Object> ex=new java.util.HashMap<>(); ex.put("lastAccess",99);\n    s3.update(3,ex,java.util.Set.of("lastAccess"));\n    java.util.Map<String,Object> ex2=new java.util.HashMap<>(); ex2.put("lastAccess",100);\n    check("excluded no conflict", s3.update(3,ex2,java.util.Set.of("lastAccess")), "expected true");\n    System.out.println("RESULT "+passed+"/"+total);\n  }\n}',
    reference:'class FieldVersionedStore { static class Row { int version; java.util.Map<String,Object> data; java.util.Map<String,Integer> fieldVersion; } private final java.util.Map<Integer,Row> rows=new java.util.HashMap<>(); void seed(int id, String name, int price, int stock){ Row r=new Row(); r.version=0; r.data=new java.util.HashMap<>(); r.data.put("name",name); r.data.put("price",price); r.data.put("stock",stock); r.data.put("lastAccess",0); r.fieldVersion=new java.util.HashMap<>(); r.fieldVersion.put("name",0); r.fieldVersion.put("price",0); r.fieldVersion.put("stock",0); r.fieldVersion.put("lastAccess",0); rows.put(id,r); } int version(int id){ return rows.get(id).version; } java.util.Map<String,Object> snapshot(int id){ return new java.util.HashMap<>(rows.get(id).data); } boolean update(int id, java.util.Map<String,Object> changed, java.util.Set<String> excluded){ Row r=rows.get(id); if(r==null) return false; for(String f: changed.keySet()){ if(excluded.contains(f)) continue; int fv=r.fieldVersion.getOrDefault(f,0); if(fv==r.version && r.version>0) return false; } int newVer=r.version+1; for(java.util.Map.Entry<String,Object> e: changed.entrySet()) r.data.put(e.getKey(),e.getValue()); for(String f: changed.keySet()) if(!excluded.contains(f)) r.fieldVersion.put(f,newVer); r.version=newVer; return true; } }',
    hints:['Theo dõi version per-field.','Conflict khi cùng field đã đổi.'],
    explain:'DIRTY chỉ kiểm tra field đã sửa; excluded field không tham gia version check.'
  }],
  check:[{q:'@OptimisticLocking(type=DIRTY) kiểm tra gì?',options:['Tất cả field của entity','Chỉ field đã sửa','Chỉ field được đánh dấu @Version','Không kiểm tra gì'],answer:1,explain:'DIRTY (versionless, không dùng @Version) chỉ đưa giá trị gốc của property đã đổi vào WHERE.'},{q:'@OptimisticLock(excluded=true) dùng để làm gì?',options:['Xóa field khỏi database','Loại field khỏi version check (ví dụ lastAccessedAt)','Tắt dirty checking cho field đó','Bắt buộc field luôn update'],answer:1,explain:'Field excluded không tham gia kiểm tra optimistic lock, không làm tăng @Version, nhưng vẫn update nếu dirty.'}],
  related:['jpa-008','jpa-011','jpa-031'],
  tags:['optimistic locking','@OptimisticLocking','DIRTY','@DynamicUpdate']
},
{
  id: 'lesson-jpa-037',
  track: 'jpa',
  order: 37,
  title: 'Persistence context chỉ đọc: readOnly bỏ snapshot và ngăn UPDATE âm thầm',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giải thích được vì sao entity managed mặc định luôn tốn một snapshot để dirty checking đối chiếu khi flush',
    'Biết ba cách bật chế độ read-only trong Hibernate: hint trên query, setReadOnly trên Session và @Immutable ở cấp class',
    'Hiểu cái giá phải trả: sửa entity read-only thì thay đổi bị bỏ qua im lặng khi flush, không exception',
    'Chọn đúng giữa entity read-only và DTO projection cho một đường đọc thuần'
  ],
  body: `**Tóm tắt:** Entity nạp kiểu **read-only (chỉ đọc)** vẫn nằm trong persistence context nhưng Hibernate không chụp snapshot cho nó, nên lúc flush không đối chiếu và không sinh UPDATE kể cả khi object trong bộ nhớ đã đổi. Đổi lại bạn tiết kiệm bộ nhớ/CPU và tránh được UPDATE giả cho các đường chỉ đọc như báo cáo; cái giá là update thật cũng bị nuốt im lặng, nên chỉ dùng khi chắc chắn không có ý định sửa.

### Ôn từ gốc: persistence context và snapshot là gì
**Persistence context** là "bàn làm việc" của một transaction: trong Hibernate nó là {{Session}}, trong JPA chuẩn là {{EntityManager}}. Mọi entity nạp lên bàn này đều được theo dõi. Entity ở trạng thái được theo dõi gọi là **managed** (được quản lý): bạn sửa field của nó mà không cần gọi save(), cuối transaction Hibernate tự ghi xuống DB. Cơ chế tự ghi đó gọi là **dirty checking** (kiểm tra bẩn): trước khi ghi, Hibernate phải biết field nào đã thay đổi so với lúc nạp.

Muốn biết "đã thay đổi hay chưa", Hibernate cần một mốc để so: lúc entity được nạp, nó chụp một **snapshot** — hiểu đơn giản là một bản photocopy toàn bộ giá trị field tại thời điểm nạp, cất trong persistence context. Cuối transaction (hoặc lúc cần flush), Hibernate lấy object hiện tại so với bản photocopy: field nào khác thì sinh UPDATE cho field đó. Ví dụ đời thường: photocopy hợp đồng lúc nhận việc, cuối ngày mở photocopy ra đối chiếu với bản đang cầm — chỗ nào khác thì mới ghi nhận là "đã sửa". Bản photocopy chính là snapshot, và mỗi entity managed đều có một bản như vậy, kể cả khi bạn không hề định sửa gì.

**Flush** là thời điểm Hibernate đối chiếu snapshot với trạng thái hiện tại và đẩy các thay đổi xuống DB (thường vào lúc commit, hoặc trước một query sắp chạy để dữ liệu kịp nhất quán). Transaction là một đơn vị công việc có mở đầu và kết thúc rõ ràng: mọi thứ nằm trong persistence context của transaction đó.

~~~flow
title: Flush đối chiếu entity bằng cách nào
dir: TB
load[Nạp entity vào Session] -> ro{Có bật read-only không}
ro -> nosnap[Không chụp snapshot] : có
ro -> snap[Chụp snapshot lúc nạp] : không
snap -> cmp[So sánh với snapshot]
nosnap -> skip[Bỏ qua khi flush]
cmp -> dirty{Có field nào khác}
dirty -> upd[Ghi UPDATE phần đã đổi] : có
dirty -> none[Không ghi gì] : không
~~~

### Vấn đề: snapshot tốn bộ nhớ và CPU cho đường chỉ đọc
Hãy hình dung một job báo cáo cuối ngày nạp 20.000 bản ghi đặt hàng (entity {{Order}}) chỉ để cộng doanh thu rồi xuất file, xong bỏ đi. Với cách nạp mặc định, cả 20.000 entity đều là managed: Hibernate chụp 20.000 snapshot (mỗi snapshot là một mảng giá trị mọi field, chưa kể snapshot cho từng collection bên trong entity) và giữ tất cả trong RAM suốt transaction. Cuối transaction nó còn phải duyệt lại 20.000 entity, so từng field với snapshot để kết luận "không có gì đổi". Toàn bộ chi phí đó là vô ích vì job này không sửa một đồng nào.

Chưa hết, snapshot còn tạo ra một lớp lỗi khó chịu: **UPDATE âm thầm**. Trong lúc đọc, code thường tiện tay "chuẩn hoá" dữ liệu để hiển thị — gọi một setter gán lại trạng thái hiển thị, cắt khoảng trắng thừa của ghi chú, hay mapper ánh xạ qua lại làm object thay đổi so với snapshot. Object đã khác snapshot thì dirty checking kết luận "đã sửa" và sinh UPDATE thật ở lần flush kế tiếp, dù nghiệp vụ không hề yêu cầu thay đổi đó. UPDATE giả kéo theo hệ quả dây chuyền: ghi log audit như thể có người sửa, tăng {{@Version}} làm transaction khác conflict lạc quan oan, tốn I/O ghi xuống DB và khóa hàng trong lúc ghi.

### Read-only: nạp mà không chụp snapshot, không kiểm tra bẩn
Chế độ read-only giải quyết đúng hai vấn đề trên bằng một quyết định duy nhất ngay lúc nạp: entity này chỉ để đọc. Hibernate đánh dấu entity là read-only trong persistence context, **không chụp snapshot**, và khi flush thì bỏ qua hoàn toàn — không đối chiếu, không UPDATE. Entity vẫn nằm trên bàn làm việc, vẫn truy cập được quan hệ của nó, chỉ là Hibernate không còn theo dõi thay đổi của nó nữa.

~~~java
// Cách 1: hint trên query (Hibernate) — mọi entity do query này nạp đều read-only
List<Order> orders = entityManager
        .createQuery("select o from Order o where o.createdAt >= :from", Order.class)
        .setHint("org.hibernate.readOnly", Boolean.TRUE)
        .getResultList();

// Cách 2: đặt trên Session — một entity cụ thể, hoặc mặc định cho mọi entity nạp sau đó
session.setReadOnly(order, true);      // một entity
session.setDefaultReadOnly(true);      // mọi entity nạp tiếp theo trong Session này

// Cách 3: @Immutable ở cấp class (Hibernate-specific) — cả loại entity này không bao giờ đổi
@Immutable
@Entity
public class ExchangeRate { /* bảng tỷ giá tra cứu, chỉ insert một lần */ }
~~~

Ba cách khác nhau ở **phạm vi quyết định**: hint trên query và {{setReadOnly}} là quyết định cho *lượt dùng này* — cùng một class {{Order}} vẫn có thể được nạp dạng managed ở transaction khác. {{@Immutable}} là quyết định cho *cả class*: loại entity đó theo thiết kế không bao giờ thay đổi sau khi lưu. Cả ba đều là tính năng riêng của Hibernate (hint {{org.hibernate.readOnly}} cũng được hiểu bởi Hibernate khi chạy JPA), không phải chuẩn JPA chung, nên chuyển ORM thì phần khai báo này phải thay.

Một điểm ngữ nghĩa cần nắm rõ: chuyển một entity read-only trở lại dạng ghi được bằng {{session.setReadOnly(entity, false)}} sẽ khiến Hibernate chụp snapshot **tại thời điểm chuyển**, theo trạng thái hiện tại của object. Từ đó trở đi mọi thay đổi mới so với snapshot này mới được ghi. Nghĩa là thay đổi đã xảy ra trong giai đoạn read-only sẽ trở thành "mốc gốc" và không bao giờ được ghi xuống DB.

### Cái bẫy nguy hiểm nhất: nuốt mất update thật
Read-only không ném exception khi bạn sửa nó. Object trong bộ nhớ thay đổi bình thường, service chạy tiếp, transaction commit vui vẻ — chỉ là không có UPDATE nào được gửi xuống DB. Request sau nạp lại entity sẽ thấy giá trị cũ trong DB và team bắt đầu đi tìm "vì sao sửa không ăn". Đây là khác biệt căn bản với lỗi thường gặp: lỗi ném exception còn có cơ hội bị phát hiện trong test; read-only nuốt thay đổi một cách im lặng nên chỉ khi nào có người đối chiếu với DB mới lộ ra.

Quy tắc thực hành rút ra từ đó:
- Chỉ bật read-only cho các đường **đọc thuần có chủ ý từ đầu**: báo cáo, export, màn hình tra cứu, job tính toán không ghi. Nếu trong cùng một method vừa đọc vừa có nhánh sửa, đừng bật read-only cho query đó; tách thành hai query/hai transaction rõ ràng.
- Khi bật read-only mặc định cho cả Session bằng {{setDefaultReadOnly(true)}}, nhớ rằng mọi entity nạp sau đó đều bị ảnh hưởng — kể cả entity mà đoạn code phía sau định sửa.
- {{@Immutable}} chỉ dành cho dữ liệu tra cứu thực sự bất biến (tỷ giá đã chốt, danh mục mã cố định). Đặt nhầm lên entity nghiệp vụ đang đổi sẽ làm mất mọi update của cả hệ thống mà không một dòng log nào báo lỗi.

### So sánh với các lựa chọn khác
| Cách nạp | Snapshot | Có thể sinh UPDATE ngoài ý muốn | Khi nào hợp |
|---|---|---|---|
| Managed mặc định | Có, cho mọi entity | Có, khi code chạm vào object | Đường đọc–sửa lẫn nhau, entity cần ghi tiếp |
| Read-only (hint/setReadOnly) | Không | Không, kể cả update thật cũng bị bỏ qua | Báo cáo, export, read model chỉ đọc nhưng vẫn cần entity |
| DTO projection (trả thẳng DTO/record từ query) | Không có entity nào trong persistence context | Không, vì không có entity để sửa | Chỉ cần vài cột hiển thị, không cần quan hệ lười bành trướng |

DTO projection là "đừng đưa entity lên bàn làm việc ngay từ đầu, query thẳng ra bản ghi rút gọn" — nhẹ nhất khi chỉ cần hiển thị, nhưng mất ngữ nghĩa entity (không có identity trong session, không truy cập lazy association sau đó). Read-only entity nằm ở giữa: vẫn là entity thật, vẫn dùng được trong persistence context, chỉ bỏ phần theo dõi thay đổi.

### Ví dụ đời thực
Một job tổng hợp doanh thu đêm nạp khoảng 18.000 {{Order}} để cộng tiền và xuất file đối soát. Cách nạp mặc định khiến job giữ đồng thời 18.000 snapshot trong RAM, và vì code map dữ liệu sang file có gọi setter chuẩn hoá ghi chú nên log SQL ghi nhận hàng nghìn lệnh UPDATE {{Order}} không mong muốn mỗi đêm, kèm theo audit thừa và vài lần conflict lạc quan giả với các job khác đang ghi cùng bảng. Sau khi chuyển query báo cáo sang hint read-only: số UPDATE giả về 0, job không còn giữ snapshot nên bộ nhớ đỉnh giảm rõ rệt và thời gian chạy job ngắn lại, còn các đường ghi thật vẫn dùng entity managed như cũ nên không bị ảnh hưởng. Điểm mấu chốt là chỉ đổi đúng một query thuần đọc, không đụng vào các luồng ghi.

### Trả lời mẫu khi phỏng vấn
Khi được hỏi vì sao entity nạp lên chỉ để đọc vẫn tốn tài nguyên, tôi sẽ nói: vì mặc định Hibernate chụp snapshot cho mọi entity managed để cuối transaction làm dirty checking, kể cả khi không ai định sửa. Với các job báo cáo nạp hàng chục nghìn dòng, snapshot làm tốn bộ nhớ và CPU một cách vô ích, tệ hơn là code hiển thị chạm vào object còn sinh UPDATE âm thầm kèm tăng version và audit giả. Cách xử lý là nạp read-only bằng hint org.hibernate.readOnly trên query, hoặc setReadOnly trên Session, hoặc @Immutable cho cả class nếu dữ liệu thực sự bất biến. Đánh đổi là Hibernate không còn theo dõi thay đổi, nên update thật cũng bị bỏ qua im lặng; vì vậy tôi chỉ dùng cho đường đọc thuần và tách bạch với đường ghi. Nếu chỉ cần vài cột hiển thị thì tôi cân nhắc DTO projection thay vì entity read-only.

> Senior tip: Đừng bật readOnly mặc định cho cả Session trong service có cả đọc lẫn ghi — lỗi "sửa không ăn" do read-only nuốt update là một trong những lỗi khó debug nhất vì không có exception, không có log, chỉ có DB cũ nguyên vẹn. Kiểm tra nhanh bằng cách bật log SQL của transaction báo cáo: nếu thấy UPDATE cho bảng chỉ-đọc, đó là dấu hiệu query đang nạp managed thừa.

### Liên hệ phỏng vấn
Interviewer hay đào theo hướng: snapshot dùng để làm gì và tốn ở đâu; read-only khác @Immutable ở phạm vi nào; vì sao sửa entity read-only không báo lỗi và hậu quả là gì; khi nào chọn DTO projection thay cho entity read-only. Làm bài tập dưới đây bằng một persistence context tự viết là bạn trả lời được cả bốn câu bằng trải nghiệm tự tay mô phỏng.`,
  exercises: [{
    title: 'Viết MiniSession có chế độ read-only bỏ snapshot',
    prompt: `Viết lớp {{MiniSession}} mô phỏng persistence context thu nhỏ với hai chế độ nạp entity {{Product}}:

- {{register(Product p)}}: nạp dạng managed — chụp snapshot giá trị hiện tại.
- {{registerReadOnly(Product p)}}: nạp dạng read-only — **không** chụp snapshot.
- {{get(int id)}}: trả entity theo id.
- {{setReadOnly(Product p, boolean readOnly)}}: đặt read-only = true thì bỏ snapshot; đặt false (trở lại dạng ghi được) thì chụp snapshot theo trạng thái hiện tại của object tại thời điểm chuyển.
- {{hasSnapshot(int id)}}: entity có snapshot đang được giữ hay không.
- {{flush()}}: trả danh sách chuỗi UPDATE cho các entity dạng ghi được có field khác snapshot (định dạng tự chọn nhưng phải chứa "{{id=<id>}}" và giá trị mới); entity read-only bị bỏ qua hoàn toàn. Sau flush, snapshot của entity đã ghi được làm mới theo trạng thái hiện tại.

Lớp {{Product}} đã được viết sẵn hoàn chỉnh, bạn chỉ cần viết {{MiniSession}}.`,
    starter: `class Product {
    private final int id;
    private String name;
    private int price;

    Product(int id, String name, int price) {
        this.id = id;
        this.name = name;
        this.price = price;
    }

    int getId() { return id; }
    String getName() { return name; }
    int getPrice() { return price; }
    void setName(String name) { this.name = name; }
    void setPrice(int price) { this.price = price; }
}

class MiniSession {
    void register(Product p) {
        throw new UnsupportedOperationException("TODO");
    }

    void registerReadOnly(Product p) {
        throw new UnsupportedOperationException("TODO");
    }

    Product get(int id) {
        throw new UnsupportedOperationException("TODO");
    }

    void setReadOnly(Product p, boolean readOnly) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean hasSnapshot(int id) {
        throw new UnsupportedOperationException("TODO");
    }

    java.util.List<String> flush() {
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
    static void isTrue(boolean ok, String msg) {
        if (!ok) throw new AssertionError(msg);
    }
    public static void main(String[] args) {
        check("managed dirty generates one UPDATE then clean", () -> {
            MiniSession s = new MiniSession();
            Product p = new Product(1, "Ao", 100);
            s.register(p);
            p.setPrice(120);
            java.util.List<String> out = s.flush();
            eq(1, out.size());
            isTrue(out.get(0).contains("id=1") && out.get(0).contains("120"), "UPDATE phải chứa id và giá mới: " + out);
            eq(0, s.flush().size()); // snapshot đã làm mới sau flush
        });
        check("readOnly has no snapshot and no UPDATE", () -> {
            MiniSession s = new MiniSession();
            Product p = new Product(2, "Quan", 200);
            s.registerReadOnly(p);
            isTrue(!s.hasSnapshot(2), "read-only không được chụp snapshot");
            p.setPrice(250);
            eq(0, s.flush().size()); // sửa trong bộ nhớ nhưng bị bỏ qua
            eq(250, p.getPrice());  // object trong RAM vẫn đổi, chỉ là không ghi DB
        });
        check("becoming writable snapshots current state then tracks new changes", () -> {
            MiniSession s = new MiniSession();
            Product p = new Product(3, "Mu", 50);
            s.registerReadOnly(p);
            p.setPrice(80);            // thay đổi trong giai đoạn read-only
            s.setReadOnly(p, false);   // snapshot chụp tại đây = 80
            eq(0, s.flush().size());   // thay đổi trước thời điểm chuyển không được ghi
            p.setPrice(90);
            java.util.List<String> out = s.flush();
            eq(1, out.size());
            isTrue(out.get(0).contains("90"), "chỉ thay đổi sau khi writable mới được ghi: " + out);
        });
        check("switching to readOnly discards pending change", () -> {
            MiniSession s = new MiniSession();
            Product p = new Product(4, "Giay", 300);
            s.register(p);
            p.setPrice(350);
            s.setReadOnly(p, true);
            isTrue(!s.hasSnapshot(4), "chuyển sang read-only phải bỏ snapshot");
            eq(0, s.flush().size());
        });
        check("mixed session flushes only writable dirty entity", () -> {
            MiniSession s = new MiniSession();
            Product a = new Product(5, "A", 10);
            Product b = new Product(6, "B", 20);
            s.register(a);
            s.registerReadOnly(b);
            a.setPrice(11);
            b.setPrice(21);
            java.util.List<String> out = s.flush();
            eq(1, out.size());
            isTrue(out.get(0).contains("id=5"), "chỉ entity managed được ghi: " + out);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
    reference: `class Product {
    private final int id;
    private String name;
    private int price;

    Product(int id, String name, int price) {
        this.id = id;
        this.name = name;
        this.price = price;
    }

    int getId() { return id; }
    String getName() { return name; }
    int getPrice() { return price; }
    void setName(String name) { this.name = name; }
    void setPrice(int price) { this.price = price; }
}

class MiniSession {
    private static class Entry {
        Product product;
        boolean readOnly;
        boolean hasSnapshot;
        String snapName;
        int snapPrice;
    }

    private final java.util.Map<Integer, Entry> entries = new java.util.HashMap<>();

    private Entry entryOf(Product p) {
        Entry e = new Entry();
        e.product = p;
        return e;
    }

    private void takeSnapshot(Entry e) {
        e.snapName = e.product.getName();
        e.snapPrice = e.product.getPrice();
        e.hasSnapshot = true;
    }

    void register(Product p) {
        Entry e = entryOf(p);
        e.readOnly = false;
        takeSnapshot(e);             // managed: chụp snapshot ngay lúc nạp
        entries.put(p.getId(), e);
    }

    void registerReadOnly(Product p) {
        Entry e = entryOf(p);
        e.readOnly = true;
        e.hasSnapshot = false;       // read-only: cố ý không chụp snapshot
        entries.put(p.getId(), e);
    }

    Product get(int id) {
        Entry e = entries.get(id);
        return e == null ? null : e.product;
    }

    void setReadOnly(Product p, boolean readOnly) {
        Entry e = entries.get(p.getId());
        if (e == null) return;
        e.readOnly = readOnly;
        if (readOnly) {
            e.hasSnapshot = false;   // bỏ snapshot cũ, từ đây không theo dõi nữa
        } else {
            takeSnapshot(e);         // mốc gốc mới = trạng thái hiện tại
        }
    }

    boolean hasSnapshot(int id) {
        Entry e = entries.get(id);
        return e != null && e.hasSnapshot && !e.readOnly;
    }

    java.util.List<String> flush() {
        java.util.List<String> out = new java.util.ArrayList<>();
        for (Entry e : entries.values()) {
            if (e.readOnly || !e.hasSnapshot) continue;   // read-only bị bỏ qua hoàn toàn
            Product p = e.product;
            if (!Objects.equals(p.getName(), e.snapName) || p.getPrice() != e.snapPrice) {
                out.add("UPDATE product SET name='" + p.getName() + "', price=" + p.getPrice() + " WHERE id=" + p.getId());
                takeSnapshot(e);     // đã ghi xong: mốc gốc chuyển sang trạng thái mới
            }
        }
        return out;
    }
}`,
    hints: [
      'Mỗi entity trong session cần một bản ghi nội bộ gồm: object, cờ readOnly, và snapshot (name/price lúc nạp) chỉ tồn tại khi không read-only.',
      'Khi chuyển từ read-only sang writable, snapshot mới lấy theo giá trị hiện tại — thay đổi trước đó tự nhiên thành mốc gốc và không được ghi.'
    ],
    explain: `Ba điểm mấu chốt của mô phỏng: (1) managed chụp snapshot lúc nạp và flush so snapshot hiện tại để quyết định UPDATE; (2) read-only không có snapshot và bị flush bỏ qua hoàn toàn, nên object trong RAM vẫn đổi nhưng DB không đổi — đúng bản chất "nuốt update im lặng" của Hibernate; (3) thời điểm chuyển read-only sang writable quyết định mốc gốc: snapshot chụp tại lúc chuyển, vì vậy thay đổi xảy ra trước lúc chuyển không bao giờ được ghi.

Lỗi hay gặp ở bài này: quên làm mới snapshot sau flush khiến flush thứ hai vẫn báo UPDATE cũ; và khi setReadOnly(false) lại lấy snapshot cũ hoặc không chụp, khiến thay đổi từ giai đoạn read-only bị ghi bù ngoài ý muốn. Trong Hibernate thật, lookup bằng identity map và snapshot cho collection phức tạp hơn nhiều, nhưng hai nguyên lý ở trên — không snapshot thì không dirty checking, và snapshot chụp lại khi thành writable — là đúng với hành vi thật.`
  }],
  check: [
    {
      q: 'Entity được nạp bằng hint org.hibernate.readOnly=true rồi bị sửa field. Lúc flush/commit điều gì xảy ra?',
      options: [
        'Hibernate ném OptimisticLockException',
        'Hibernate ghi UPDATE như entity managed bình thường',
        'Thay đổi bị bỏ qua im lặng, không có UPDATE nào được gửi xuống DB',
        'Cột bị sửa tự động chuyển thành NULL'
      ],
      answer: 2,
      explain: 'Read-only nghĩa là không chụp snapshot và không dirty checking. Object trong bộ nhớ vẫn đổi, nhưng flush bỏ qua entity này nên DB giữ nguyên giá trị cũ và không có exception nào được ném — đây chính là "cái bẫy nuốt update".'
    },
    {
      q: 'Khác biệt cốt lõi giữa @Immutable trên class và hint read-only trên một query là gì?',
      options: [
        '@Immutable là chuẩn JPA còn hint là riêng của Hibernate',
        '@Immutable quyết định cho cả loại entity ở cấp khai báo class, còn hint chỉ quyết định cho lượt nạp của query đó',
        'Hint bắt buộc phải kèm @DynamicUpdate',
        '@Immutable tạo snapshot nhanh hơn hint'
      ],
      answer: 1,
      explain: 'Cả hai đều là cơ chế Hibernate, không phải JPA chuẩn. @Immutable gắn với class: mọi lần nạp loại entity đó đều không bị dirty-check. Hint org.hibernate.readOnly gắn với query/lượt nạp cụ thể: cùng class đó ở transaction khác vẫn có thể được nạp dạng managed bình thường.'
    },
    {
      q: 'Một query báo cáo chỉ đọc bị log SQL cho thấy hàng nghìn UPDATE thừa. Cách xử lý trực tiếp nhất là gì?',
      options: [
        'Thêm @DynamicUpdate lên entity',
        'Xoá các setter trong entity',
        'Nạp query đó kiểu read-only (hoặc trả DTO projection) để không chụp snapshot và không dirty checking',
        'Đặt entity ở trạng thái detached ngay sau khi nạp'
      ],
      answer: 2,
      explain: 'UPDATE thừa xuất phát từ dirty checking đối chiếu snapshot với object đã bị code hiển thị chạm vào. Read-only bỏ snapshot nên không còn đối chiếu và không sinh UPDATE; DTO projection cũng đạt mục đích tương tự vì không đưa entity vào persistence context. @DynamicUpdate chỉ thu hẹp cột trong UPDATE chứ không ngăn UPDATE thừa.'
    }
  ],
  related: ['jpa-008', 'jpa-031', 'jpa-011'],
  tags: ['readOnly', 'snapshot', 'dirty checking', 'persistence context', '@Immutable']
},
{
  id: 'lesson-jpa-038',
  track: 'jpa',
  order: 38,
  title: 'Bẫy @Version dạng thời gian: hai update cùng một ô thời gian làm lọt xung đột lạc quan',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích được cơ chế @Version phát hiện lost update bằng điều kiện WHERE version bằng bao nhiêu',
    'Hiểu vì sao version dạng long tăng đơn điệu tuyệt đối, còn version dạng timestamp chỉ phân biệt được các lần ghi ở khác ô thời gian',
    'Reproduce được tình huống hai transaction cùng đọc một mốc thời gian, cùng ghi trong cùng một giây và đều "thành công" mất dữ liệu mà không ai nhận exception',
    'Chọn kiểu version an toàn cho cột version và biết độ phân giải của cột/đồng hồ mới là thứ quyết định, không phải kiểu dữ liệu khai báo'
  ],
  body: `**Tóm tắt:** @Version dạng số (long/int) tăng đúng một sau mỗi lần ghi thành công nên phân biệt tuyệt đối mọi lần cập nhật. @Version dạng timestamp đặt version bằng thời điểm ghi: hai transaction đọc cùng một mốc version rồi ghi vẫn trong cùng "ô thời gian" với mốc đã đọc (ví dụ mốc 10:00:00, ghi lúc 10:00:00.700) sẽ tạo version mới vẫn bằng mốc đã đọc, nên điều kiện kiểm tra vẫn khớp ở cả hai lần ghi và lost update lọt lưới mà không có exception nào. Vì vậy cột version nên dùng số nguyên tăng dần.

### Ôn từ gốc: lost update và cách @Version phát hiện
Trước hết cần ba thuật ngữ. **Transaction** là một đơn vị công việc nhất quán: ví dụ "đọc số dư, trừ tiền, ghi lại" phải trọn vẹn hoặc không làm gì cả. **Lost update** (mất cập nhật) là tai nạn kinh điển: hai transaction cùng đọc một bản ghi, cùng tính toán dựa trên giá trị cũ, rồi ghi đè nối tiếp lên nhau — kết quả của người ghi trước bị người ghi sau đè mất, dù cả hai đều tưởng mình thành công. Ví dụ: số dư tài khoản là 100 đồng. A đọc 100, trừ 30, định ghi 70. B cũng đọc 100, trừ 40, định ghi 60. Nếu tuần tự đúng thứ tự, kết quả phải là 30. Nhưng nếu xen kẽ đọc–ghi, bản ghi cuối cùng trong DB sẽ là 60 của B, và phép trừ 30 của A biến mất không dấu vết.

**Optimistic locking** (khóa lạc quan) là cách JPA/Hibernate chống lost update theo kiểu "không khóa cửa ngay": cứ đọc tự do, nhưng khi ghi thì kiểm tra xem bản ghi có bị ai sửa trong lúc mình đọc không. Cách kiểm tra là cột {{@Version}}: mỗi bản ghi mang một số phiên bản. Khi đọc, ứng dụng nhớ lấy version hiện tại. Khi ghi, Hibernate sinh lệnh dạng:

~~~sql
UPDATE account
SET balance = 70, version = 6
WHERE id = 1 AND version = 5
~~~

Câu lệnh chỉ trúng đúng một hàng nếu version trong DB vẫn là 5 — tức không ai đụng vào từ lúc mình đọc. Nếu có người ghi trước, version trong DB đã thành 6, điều kiện {{version = 5}} không còn khớp, lệnh ảnh hưởng **0 hàng**, Hibernate nhận ra xung đột và ném lỗi lạc quan (thường là {{OptimisticLockException}} của JPA). Toàn bộ sức mạnh của cơ chế nằm trong một câu hỏi duy nhất: version mới sau mỗi lần ghi có **luôn khác** version cũ một cách phân biệt được hay không.

~~~flow
title: Một lệnh UPDATE có @Version đi qua đâu
dir: TB
read[Đọc bản ghi và nhớ version v] -> calc[Tính giá trị mới trên số liệu đã đọc] -> upd[UPDATE kèm WHERE version bằng v]
upd -> hit{Khớp đúng một hàng không}
hit -> ok[Commit: version thành giá trị mới] : có
hit -> err[0 hàng: xung đột lạc quan] : không
~~~

### Version dạng số: tăng đúng một, không bao giờ trùng
Với {{@Version long version}}, sau mỗi lần ghi thành công version mới = version cũ cộng một: 5 thành 6, 6 thành 7, bất kể hai lần ghi cách nhau bao lâu hay máy chủ có đồng hồ lệch nhau thế nào. Đây là **bộ đếm đơn điệu**: mỗi lần ghi tạo ra một giá trị mà chưa từng xuất hiện trước đó trên bản ghi này. Hệ quả: hai transaction cùng đọc version 5, người ghi trước đẩy lên 6 thành công; người ghi sau mang điều kiện {{version = 5}} tới thì 0 hàng khớp, xung đột bị phát hiện chắc chắn, ứng dụng đọc lại số dư mới (70) rồi trừ tiếp của mình (40) được 30 — đúng kết quả tuần tự. Không có khái niệm "hai lần ghi quá gần nhau" trong thế giới số đếm, vì khoảng cách thời gian không liên quan gì tới giá trị version.

### Version dạng timestamp: dấu mốc bằng đồng hồ
JPA cũng cho phép cột version có kiểu thời gian (ví dụ {{java.util.Date}} hay {{java.sql.Timestamp}}). Ý tưởng nghe rất hợp lý: version mới chính là thời điểm ghi, mà thời điểm ghi sau luôn muộn hơn thời điểm ghi trước, thế thì điều kiện {{version = mốc đã đọc}} đáng lẽ vẫn phân biệt được hai lần ghi. Nguồn thời điểm có thể do ứng dụng cung cấp lúc ghi hoặc do cơ sở dữ liệu sinh (ví dụ {{CURRENT_TIMESTAMP}}), nhưng dù lấy từ đâu, bản chất vẫn là: **version mới bằng "bây giờ" được làm tròn theo độ phân giải của hệ thống**.

Chữ "làm tròn theo độ phân giải" là mấu chốt dễ bị bỏ qua. Độ phân giải là khoảng thời gian nhỏ nhất mà hệ thống phân biệt được: cột timestamp chỉ lưu tới giây thì hai thời điểm trong cùng một giây bị làm tròn thành một. MySQL chẳng hạn, kiểu {{TIMESTAMP}} mặc định có độ phân giải **một giây**; muốn lưu tới microsecond phải khai báo phần giây phân số như {{TIMESTAMP(6)}}. Ở tầng ứng dụng cũng vậy: code tự chế version bằng giây hiện tại (lấy thời gian rồi chia 1000), hay format timestamp ra chuỗi theo giây, đều làm độ phân giải thô đi dù cột DB có tinh đến đâu. PostgreSQL lưu timestamp tới microsecond nên va chạm hiếm hơn rất nhiều, nhưng về nguyên tắc hai lần ghi trong cùng một microsecond vẫn không phân biệt được — và thực tế bị va chạm chủ yếu đến từ việc cắt độ phân giải ở tầng ứng dụng hoặc cột giây của MySQL.

### Tình huống lọt lưới, từng bước với mốc thời gian cụ thể
Giả sử cột version là timestamp độ phân giải một giây, số dư bắt đầu là 100, version trong DB là mốc 10:00:00.

1. Lúc 10:00:00.120, A đọc tài khoản: số dư 100, version = 10:00:00. A tính trừ 30, chuẩn bị ghi 70.
2. Lúc 10:00:00.450, B cũng đọc tài khoản: số dư 100, version = 10:00:00. B tính trừ 40, chuẩn bị ghi 60.
3. Lúc 10:00:00.700, A ghi: {{UPDATE ... SET balance=70, version=10:00:00 WHERE id=? AND version=10:00:00}}. Thời điểm ghi vẫn trong giây 10:00:00 nên version mới vẫn là 10:00:00. Lệnh khớp một hàng, A commit thành công — số dư trong DB giờ là 70.
4. Lúc 10:00:00.900, B ghi với cùng điều kiện {{version = 10:00:00}}. Nhưng version trong DB **vẫn là 10:00:00** vì lần ghi của A không làm mốc thời gian thay đổi. Điều kiện khớp một hàng nữa, B commit thành công và đè số dư thành 60.

Kết quả cuối: 60. Phép trừ 30 của A biến mất, mà không transaction nào nhận exception, không log lỗi nào được ghi. Đó là lost update lọt qua chính cơ chế được sinh ra để chống nó. Với version dạng long, bước 3 đẩy version 5 lên 6, bước 4 mang điều kiện {{version = 5}} tới và nhận 0 hàng khớp — xung đột lộ diện ngay để B retry trên số liệu mới.

Lưu ý điểm tinh vi cần nói chính xác: lần ghi lọt lưới là lần ghi của người đến sau, với điều kiện version bằng mốc cả hai đã đọc. Nó vẫn khớp khi lần ghi trước **không làm mốc thời gian thay đổi**, tức người ghi trước đã ghi ngay trong cùng ô thời gian với mốc version hiện tại. Ngược lại, nếu người ghi trước ghi ở giây 10:00:01 thì version trong DB trở thành 10:00:01, khác mốc 10:00:00 mà người đến sau đang mang theo, và xung đột bị phát hiện bình thường. Nói ngắn gọn: timestamp version chỉ bảo vệ được khi lần ghi trước đã bước sang ô thời gian khác — còn các transaction ghi song song trong thời gian ngắn, đúng những tình huống tranh chấp cao mà optimistic locking sinh ra để bảo vệ, lại là lúc nó yếu nhất.

### Vậy nên chọn kiểu version nào
| Tiêu chí | Version dạng long/int | Version dạng timestamp |
|---|---|---|
| Phân biệt hai lần ghi liên tiếp | Tuyệt đối: tăng đúng một mỗi lần | Chỉ khi khác ô thời gian của cột/đồng hồ |
| Phụ thuộc đồng hồ máy chủ | Không | Có: đồng hồ lệch giữa các máy làm mốc ghi "lùi" hoặc trùng |
| Retry khi xung đột | Đọc lại version mới rồi thử lại trên dữ liệu mới | Chỉ retry được khi đã phát hiện; trường hợp lọt lưới thì không có gì để retry |
| Dùng được khi | Mặc định cho mọi cột version | Hiếm hoi, khi nghiệp vụ chấp nhận được rủi ro và độ phân giải đủ mịn |

Kết luận thực hành: **cột version dùng số nguyên tăng dần** ({{long}} hoặc {{int}}). Timestamp version chỉ nên cân nhắc khi tần suất ghi trên một hàng thưa và độ phân giải thực tế (cột DB cộng cách ứng dụng sinh thời gian) mịn hơn rất nhiều so với khoảng cách tối thiểu giữa hai lần ghi — và ngay cả lúc đó, rủi ro còn lại là rủi ro không có exception báo hiệu.

### Ví dụ đời thực
Một hệ thống kho trừ tồn theo thời gian thực: hai luồng xử lý đơn hàng cùng đọc tồn kho một mặt hàng ở mốc version dạng giây, cùng trừ số lượng của đơn mình phụ trách và ghi lại trong cùng một giây. Lệnh ghi thứ hai khớp điều kiện version vì mốc thời gian chưa đổi, tồn kho bị đè mất một đơn, dẫn tới bán vượt tồn thật. Điều tra bằng log SQL cho thấy cả hai UPDATE đều ảnh hưởng một hàng và đều commit thành công — không có lỗi nào trong log ứng dụng. Sau khi chuyển cột version sang số nguyên tăng dần, trường hợp tương tự bắt đầu ném xung đột lạc quan đúng nghĩa, luồng ghi sau đọc lại tồn kho mới rồi trừ tiếp, và sai lệch tồn kho biến mất. Bài học đắt giá là "không có exception" không đồng nghĩa "không có xung đột" khi cơ chế phát hiện dùng mốc thời gian thô.

### Trả lời mẫu khi phỏng vấn
Tôi sẽ giải thích @Version hoạt động bằng một lệnh UPDATE kèm điều kiện version bằng giá trị đã đọc lúc nạp; nếu không ai sửa, một hàng khớp và version tăng, nếu có người sửa trước thì không hàng nào khớp và ta nhận exception lạc quan để đọc lại và retry. Điểm tôi nhấn mạnh là version mới bắt buộc phải phân biệt được tuyệt đối với version cũ. Với long thì mỗi lần ghi tăng đúng một nên chắc chắn phân biệt được, bất kể thời gian. Với timestamp thì version mới là thời điểm ghi làm tròn theo độ phân giải của cột và đồng hồ; hai transaction đọc cùng mốc và ghi vẫn trong cùng một giây với mốc đó (ví dụ mốc version 10:00:00, ghi lúc 10:00:00.7) sẽ có version mới vẫn trùng mốc cũ, điều kiện WHERE vẫn khớp và lost update lọt lưới mà không exception. Vì vậy trong thực tế tôi luôn dùng số nguyên làm cột version và coi timestamp version là đánh đổi chỉ chấp nhận được khi ghi thưa và độ phân giải đủ mịn.

> Senior tip: Khi audit một hệ thống dùng @Version dạng timestamp, việc đầu tiên là kiểm tra độ phân giải thật của cột và cách ứng dụng sinh thời gian, đừng nhìn kiểu dữ liệu khai báo. MySQL TIMESTAMP không có phần giây phân số chỉ phân biệt tới từng giây, và code tự chế version bằng giây hiện tại cũng thô như vậy dù DB phía dưới có tinh cách mấy.

### Các lỗi hay gặp
- Tưởng timestamp luôn khác nhau nên hai lần ghi liên tiếp không thể trùng version — sai khi độ phân giải là giây và hai lần ghi nằm trong cùng một giây.
- Tự chế version bằng thời gian ở tầng ứng dụng trên nhiều máy chủ: đồng hồ lệch nhau có thể làm version mới đi ngược, khiến xung đột bị phát hiện giả hoặc lọt lưới tuỳ tình huống.
- Thấy không có exception lạc quan bao giờ thì kết luận hệ thống an toàn — với timestamp version, trường hợp nguy hiểm nhất chính là trường hợp im lặng.
- Cố gắng cứu bằng retry vòng lặp: retry chỉ giúp khi xung đột được phát hiện; lần ghi lọt lưới không sinh exception nên vòng retry không có cơ hội chạy.

### Liên hệ phỏng vấn
Interviewer thường hỏi: điều kiện phát hiện xung đột của @Version là gì; version dạng long và timestamp khác nhau ở tính phân biệt thế nào; vì sao độ phân giải của cột quyết định an toàn chứ không phải tên kiểu; và khi nào timestamp version chấp nhận được. Bài tập dưới đây mô phỏng cả hai chế độ trên một kho dữ liệu giả là bạn chỉ ra được chính xác lần ghi nào lọt lưới và vì sao.`,
  exercises: [{
    title: 'Mô phỏng VersionedStore với version dạng long và dạng timestamp theo giây',
    prompt: `Viết lớp {{VersionedStore}} mô phỏng một bảng có cột {{@Version}}, với hai chế độ version:

- {{VersionedStore(Mode mode)}}: chọn chế độ {{LONG}} hoặc {{TIMESTAMP_SECONDS}}.
- {{seed(long id, long balance, long initialVersion)}}: tạo bản ghi gồm số dư và version khởi tạo.
- {{balance(long id)}} và {{version(long id)}}: đọc số dư/version hiện tại trong "DB".
- {{update(long id, long expectedVersion, long newBalance, long nowSeconds)}}: mô phỏng **một lệnh UPDATE kèm điều kiện WHERE version bằng expectedVersion**. Nếu version hiện tại trong DB bằng expectedVersion thì lệnh khớp một hàng: ghi số dư mới, đặt version mới (chế độ LONG: expectedVersion cộng một; chế độ TIMESTAMP_SECONDS: nowSeconds — tức thời điểm ghi nhưng chỉ phân biệt tới từng giây) và trả về true. Nếu không khớp thì 0 hàng bị ảnh hưởng, không đổi gì và trả về false (tương ứng OptimisticLockException ở JPA thật).

Hãy cài đặt đúng ngữ nghĩa này cho cả hai chế độ; các test sẽ cho thấy cùng một kịch bản xen kẽ đọc–ghi cho kết quả khác nhau giữa hai chế độ.`,
    starter: `class VersionedStore {
    enum Mode { LONG, TIMESTAMP_SECONDS }

    VersionedStore(Mode mode) {
        throw new UnsupportedOperationException("TODO");
    }

    void seed(long id, long balance, long initialVersion) {
        throw new UnsupportedOperationException("TODO");
    }

    long balance(long id) {
        throw new UnsupportedOperationException("TODO");
    }

    long version(long id) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean update(long id, long expectedVersion, long newBalance, long nowSeconds) {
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
    static void eq(long expected, long actual) {
        if (expected != actual) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static void isTrue(boolean ok, String msg) {
        if (!ok) throw new AssertionError(msg);
    }
    public static void main(String[] args) {
        check("LONG detects conflict when both write in same second", () -> {
            VersionedStore s = new VersionedStore(VersionedStore.Mode.LONG);
            s.seed(1, 100, 5);
            // A đọc 100 (version 5), trừ 30 -> 70, ghi tại giây 1000
            isTrue(s.update(1, 5, 70, 1000), "A ghi thành công");
            eq(6, s.version(1));
            // B cũng đọc 100 (version 5), trừ 40 -> 60, cùng giây 1000: phải bị phát hiện xung đột
            isTrue(!s.update(1, 5, 60, 1000), "B phải nhận xung đột vì version đã là 6");
            eq(70, s.balance(1));
        });
        check("LONG retry on fresh version succeeds", () -> {
            VersionedStore s = new VersionedStore(VersionedStore.Mode.LONG);
            s.seed(1, 100, 5);
            s.update(1, 5, 70, 1000);
            // B đọc lại: số dư 70, version 6; trừ 40 -> 30
            isTrue(s.update(1, 6, 30, 1000), "retry với version mới phải thành công");
            eq(30, s.balance(1));
            eq(7, s.version(1));
        });
        check("TIMESTAMP_SECONDS loses update inside same second (the pitfall)", () -> {
            // Cả hai cùng đọc bản ghi với version = 1000 (giây 1000) và số dư 100.
            VersionedStore s = new VersionedStore(VersionedStore.Mode.TIMESTAMP_SECONDS);
            s.seed(3, 100, 1000);
            // A trừ 30 -> 70 và ghi trong cùng giây 1000: version mới vẫn là 1000, không đổi.
            isTrue(s.update(3, 1000, 70, 1000), "A ghi trong cùng giây 1000, version mới vẫn 1000");
            // B cũng mang điều kiện version = 1000 (mốc đã đọc lúc ban đầu) và tính trên số liệu cũ 100.
            // Vì A không làm version thay đổi, điều kiện của B vẫn khớp: cả hai đều thành công.
            isTrue(s.update(3, 1000, 60, 1000), "B cùng điều kiện version=1000 vẫn khớp: lost update lọt lưới");
            eq(60, s.balance(3)); // phép trừ 30 của A bị đè mất, kết quả đúng phải là 30
        });
        check("TIMESTAMP_SECONDS detects conflict across different seconds", () -> {
            VersionedStore s = new VersionedStore(VersionedStore.Mode.TIMESTAMP_SECONDS);
            s.seed(4, 100, 1000);
            isTrue(s.update(4, 1000, 70, 1001), "A ghi ở giây 1001");
            isTrue(!s.update(4, 1000, 60, 1001), "B mang mốc cũ 1000 phải bị phát hiện vì DB đã là 1001");
            eq(70, s.balance(4));
        });
        check("wrong expected version changes nothing", () -> {
            VersionedStore s = new VersionedStore(VersionedStore.Mode.LONG);
            s.seed(5, 100, 5);
            isTrue(!s.update(5, 4, 50, 1000), "expectedVersion sai phải thất bại");
            eq(100, s.balance(5));
            eq(5, s.version(5));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
    reference: `class VersionedStore {
    enum Mode { LONG, TIMESTAMP_SECONDS }

    private static class Row {
        long balance;
        long version;
    }

    private final Mode mode;
    private final java.util.Map<Long, Row> rows = new java.util.HashMap<>();

    VersionedStore(Mode mode) {
        this.mode = mode;
    }

    void seed(long id, long balance, long initialVersion) {
        Row r = new Row();
        r.balance = balance;
        r.version = initialVersion;
        rows.put(id, r);
    }

    long balance(long id) {
        return rows.get(id).balance;
    }

    long version(long id) {
        return rows.get(id).version;
    }

    boolean update(long id, long expectedVersion, long newBalance, long nowSeconds) {
        Row r = rows.get(id);
        if (r == null || r.version != expectedVersion) {
            return false; // UPDATE ảnh hưởng 0 hàng: xung đột lạc quan
        }
        r.balance = newBalance;
        // LONG: tăng đúng một, phân biệt tuyệt đối. TIMESTAMP_SECONDS: bằng thời điểm ghi theo giây.
        r.version = (mode == Mode.LONG) ? expectedVersion + 1 : nowSeconds;
        return true;
    }
}`,
    hints: [
      'Mỗi bản ghi trong kho giả gồm balance và version. update chỉ thành công khi version trong kho bằng expectedVersion, đúng như mệnh đề WHERE của lệnh UPDATE thật.',
      'Chế độ TIMESTAMP_SECONDS đặt version mới bằng nowSeconds truyền vào: hai lần ghi cùng một giây sẽ tạo version mới bằng nhau, đó chính là lỗ hổng cần tái hiện.'
    ],
    explain: `Bài tập cố tình cho hai chế độ cùng một kịch bản đọc–ghi xen kẽ. Ở chế độ LONG, lần ghi đầu tiên nâng version từ 5 lên 6 nên lần ghi thứ hai mang điều kiện version = 5 nhận 0 hàng và bị từ chối; retry bằng cách đọc lại version 6 và số dư 70 rồi ghi tiếp mới cho kết quả đúng 30. Ở chế độ TIMESTAMP_SECONDS, khi cả hai lần ghi rơi vào cùng một giây thì version mới vẫn bằng giây đó, điều kiện của người ghi sau vẫn khớp và phép trừ của người đầu bị đè mất — lost update lọt lưới đúng như bản chất.

Lưu ý khi đọc test: kịch bản lọt lưới dùng mốc khởi tạo 1000 và cả hai lần ghi ở giây 1000, nên điều kiện version = 1000 của B vẫn đúng sau khi A ghi. Đây không phải lỗi của mô phỏng mà là chính xác hiện tượng thật với cột timestamp độ phân giải một giây. Lỗi hay gặp khi làm bài: đặt version mới ở chế độ timestamp bằng thời gian thực của máy chạy test — test sẽ không xác định và che khuất hiện tượng. Mô phỏng phải nhận nowSeconds làm tham số để kịch bản thời gian hoàn toàn do test quyết định.`
  }],
  check: [
    {
      q: 'Hai transaction cùng đọc version dạng timestamp ở mốc T=10:00:00 rồi lần lượt ghi vẫn trong cùng giây 10:00:00 (độ phân giải cột là giây, ví dụ ghi lúc 10:00:00.7 và 10:00:00.9). Điều gì xảy ra với người ghi sau?',
      options: [
        'Bị phát hiện xung đột và nhận OptimisticLockException',
        'Lệnh UPDATE vẫn khớp vì version mới của người ghi trước vẫn bằng T, nên lost update lọt lưới không exception',
        'Bị chặn bởi khoá hàng ở tầng cơ sở dữ liệu',
        'Hibernate tự retry nên kết quả cuối cùng luôn đúng'
      ],
      answer: 1,
      explain: 'Version mới của lần ghi trước bằng thời điểm ghi, làm tròn xuống cùng giây T nên không đổi so với mốc đã đọc. Điều kiện WHERE version = T của người ghi sau vẫn khớp một hàng, cả hai đều commit thành công và bản ghi của người trước bị đè mất.'
    },
    {
      q: 'Vì sao version dạng long được coi là an toàn tuyệt đối trong optimistic locking?',
      options: [
        'Vì long lưu được giá trị lớn hơn timestamp',
        'Vì mỗi lần ghi thành công đều tăng đúng một đơn vị bất kể thời gian hay đồng hồ máy chủ',
        'Vì cơ sở dữ liệu tự sinh long',
        'Vì long không bao giờ bị tràn số'
      ],
      answer: 1,
      explain: 'Sức mạnh của optimistic locking nằm ở việc version mới luôn phân biệt được với mọi version trước đó trên cùng bản ghi. Bộ đếm tăng dần đảm bảo điều này vô điều kiện, không phụ thuộc đồng hồ hay độ phân giải thời gian.'
    },
    {
      q: 'Một ứng dụng dùng cột version timestamp trên MySQL (kiểu TIMESTAMP mặc định) và không bao giờ thấy exception lạc quan. Giải thích đúng nhất là gì?',
      options: [
        'Hệ thống không bao giờ có xung đột ghi đồng thời',
        'TIMESTAMP mặc định của MySQL có độ phân giải một giây nên lần ghi đầu vẫn trong cùng giây với mốc version đã đọc sẽ không bị phát hiện xung đột',
        'Hibernate tự tắt optimistic locking cho cột timestamp',
        'MySQL tự retry các UPDATE bị xung đột'
      ],
      answer: 1,
      explain: 'Không có exception không chứng minh không có xung đột. TIMESTAMP không có phần giây phân số làm tròn thời điểm ghi xuống từng giây; lần ghi đầu vẫn trong cùng giây với mốc version đã đọc nên version mới trùng mốc cũ, điều kiện kiểm tra vẫn khớp và xung đột bị nuốt, không phải bị xử lý.'
    }
  ],
  related: ['jpa-011', 'jpa-031', 'jpa-003'],
  tags: ['@Version', 'optimistic locking', 'timestamp version', 'lost update']
},
{
  id:'lesson-jpa-039',track:'jpa',order:39,title:'Flush modes: AUTO, COMMIT, MANUAL và kiểm soát flush thủ công',level:'senior',minutes:25,
  goals:['Phân biệt ba FlushModeType: AUTO, COMMIT, MANUAL và hệ quả với query/performance','Hiểu tại sao FlushMode.AUTO flush trước query có thể ảnh hưởng (để query thấy dữ liệu mới nhất)','Biết khi nào dùng MANUAL để gom nhiều thay đổi và flush một lần, và rủi ro của nó','Mô phỏng persistence context với flush mode và quan sát hành vi query'],
  body:`### Hiểu nhanh: FlushMode kiểm soát lúc nào Hibernate gửi SQL xuống database
FlushModeType (trong JPA) hoặc FlushMode (trong Hibernate native) quyết định **khi nào** persistence context tự động flush (gửi các câu INSERT/UPDATE/DELETE đang chờ xuống DB). Mặc định là **AUTO**. Có ba chế độ:
1. **AUTO** (mặc định): flush trước commit, trước query JPQL/HQL/Criteria **có thể bị ảnh hưởng** bởi thay đổi đang chờ (để query thấy dữ liệu mới nhất), và khi gọi {{em.flush()}} thủ công.
2. **COMMIT**: chỉ flush trước commit. Query **không** tự flush, nhanh hơn nhưng query có thể thấy dữ liệu cũ trong cùng transaction.
3. **MANUAL**: chỉ flush khi bạn gọi {{em.flush()}} thủ công. Tự kiểm soát hoàn toàn, nhưng quên flush thì thay đổi không được ghi.

Lưu ý: FlushMode chỉ kiểm soát **tự động**, bạn luôn có thể gọi {{em.flush()}} bất cứ lúc nào.

### Cơ chế từng bước: AUTO so với COMMIT
Khi bạn sửa entity managed rồi chạy một JPQL query, Hibernate với AUTO sẽ:
1. Kiểm tra query có "có thể bị ảnh hưởng" không (ví dụ query bảng mà entity đang sửa).
2. Nếu có → flush tự động trước khi chạy query.
3. Query chạy, thấy dữ liệu đã flush (mới nhất).

Với COMMIT: bỏ qua bước 1-2, query chạy luôn trên database → có thể **không thấy** thay đổi vừa sửa trong RAM. Điều này nhanh hơn (tránh flush dư thừa) nhưng nguy hiểm nếu logic phụ thuộc vào kết quả query.

### Khi nào dùng MANUAL
- Batch processing lớn: persist 1000 entity, flush 1 lần, clear, lặp lại. MANUAL tránh flush rác giữa chừng.
- Tối ưu hiệu năng: gom nhiều thay đổi flush 1 lần thay vì nhiều lần (AUTO có thể flush trước nhiều query).
- Rủi ro: quên flush → dữ liệu mất khi commit/rollback; transaction dài giữ lock DB lâu hơn.

### Read-only transaction và flush
{{@Transactional(readOnly = true)}} đặt FlushMode = MANUAL (Hibernate) hoặc COMMIT (tuỳ provider) và báo Hibernate **không giữ snapshot**, bỏ dirty checking cho entity đọc ra. Giúp tiết kiệm RAM/CPU. Vẫn SELECT được, nhưng ghi trong read-only transaction có thể gây lỗi hoặc bị bỏ qua.

### Ví dụ đời thực: báo cáo chậm vì flush rác
Endpoint báo cáo chạy 5 JPQL query trong một transaction read-write. Mỗi query gây flush AUTO (do entity vừa sửa trong transaction trước đó) → 5 flush dư thừa, mỗi flush quét 50.000 entity managed → response 2 giây. Sửa: đổi transaction sang read-only (FlushMode MANUAL, không snapshot) → 0 flush, response 80 ms. Hoặc tách: transaction ghi xong commit, transaction read-only riêng cho báo cáo.

### Lỗi hay gặp
- Dùng MANUAL mà quên flush → commit không thấy thay đổi (transaction rollback thì mất hẳn).
- COMMIT mode mà logic query phụ thuộc vào thay đổi vừa làm → query trả dữ liệu cũ, bug âm thầm.
- Read-write transaction dài giữ snapshot lớn → OOM hoặc flush chậm. Nên dùng read-only cho phần chỉ đọc.
- Gọi {{em.flush()}} trong vòng lặp → flush từng entity, chậm. Gom rồi flush 1 lần.

### Trả lời mẫu khi phỏng vấn
"FlushMode.AUTO (mặc định) flush trước commit và trước query có thể bị ảnh hưởng, để query thấy dữ liệu mới. COMMIT chỉ flush trước commit, query nhanh hơn nhưng có thể thấy dữ liệu cũ. MANUAL chỉ flush khi gọi thủ công, dùng cho batch processing. Read-only transaction đặt flush mode MANUAL/COMMIT và bỏ snapshot/dirty checking, tiết kiệm tài nguyên. Bug thường gặp: COMMIT mode mà query đọc dữ liệu vừa sửa trong RAM → ra dữ liệu cũ; MANUAL quên flush → mất dữ liệu."

### Liên hệ phỏng vấn
1. **"FlushMode.AUTO khác COMMIT ở đâu?"** — AUTO flush trước query JPQL có thể bị ảnh hưởng (để query thấy dữ liệu mới); COMMIT chỉ flush trước commit.
2. **"Khi nào dùng FlushMode.MANUAL?"** — Batch processing, import lớn, muốn gom flush một lần. Rủi ro: quên flush thì mất dữ liệu.
3. **"@Transactional(readOnly = true) tác động gì đến flush mode?"** — Đặt flush mode MANUAL/COMMIT và bỏ snapshot/dirty checking cho entity đọc ra. Vẫn SELECT được, ghi có thể lỗi.
4. **"Query JPQL trong transaction read-write trả dữ liệu cũ, tại sao?"** — Có thể flush mode là COMMIT, hoặc query không 'có thể bị ảnh hưởng' theo đánh giá của Hibernate (ví dụ query bảng khác). Fix: gọi em.flush() thủ công hoặc đổi flush mode.

  `,exercises:[{title:'MiniContext với FlushMode AUTO/COMMIT/MANUAL',prompt:`Cài {{FlushModeContext}} mô phỏng persistence context có flush mode. Entity {{Item}} có {{id}}, {{name}}. Context giữ managed map, snapshot, và flushMode (AUTO/COMMIT/MANUAL).
- {{load(id, name)}}: nếu managed có thì trả instance đó; nếu không thì tạo Item từ "DB" (map cứng), thêm managed, lưu snapshot.
- {{setName(id, name)}}: đổi name trên managed instance (nếu có).
- {{query()}}: mô phỏng JPQL query. Với AUTO: tự flush trước (gọi flushInternal) rồi trả "queried". Với COMMIT/MANUAL: **không** flush, trả "queried (stale)".
- {{flush()}}: thủ công flush (luôn chạy). Với AUTO/COMMIT/MANUAL đều hoạt động.
- {{commit()}}: tự flush (AUTO/COMMIT) hoặc không (MANUAL - tuỳ bạn), rồi clear context.
- {{setFlushMode(mode)}}: đổi chế độ.
flushInternal: duyệt managed, so name với snapshot, khác thì sinh SQL UPDATE, cập nhật snapshot. Trả danh sách SQL.`,starter:`class Item {long id;String name;Item(long i,String n){id=i;name=n;}}
class FlushModeContext {
    enum Mode { AUTO, COMMIT, MANUAL }
    Mode mode = Mode.AUTO;
    Map<Long,Item> managed=new LinkedHashMap<>();
    Map<Long,String> snapshot=new HashMap<>();
    Map<Long,String> db=new HashMap<>(); // mock DB
    Item load(long id,String name){throw new UnsupportedOperationException("TODO");}
    void setName(long id,String name){throw new UnsupportedOperationException("TODO");}
    String query(){throw new UnsupportedOperationException("TODO");}
    List<String> flush(){throw new UnsupportedOperationException("TODO");}
    void commit(){throw new UnsupportedOperationException("TODO");}
    void setFlushMode(Mode m){throw new UnsupportedOperationException("TODO");}
    List<String> flushInternal(){throw new UnsupportedOperationException("TODO");}
}`,tests:`public class Main {
    static int passed=0,total=0;
    static void check(String name,boolean ok,String detail){total++;if(ok){passed++;System.out.println("PASS "+name);}else System.out.println("FAIL "+name+": "+detail);}
    public static void main(String[] args){
        FlushModeContext ctx=new FlushModeContext();
        ctx.db.put(1L,"A");
        ctx.load(1,"A");
        ctx.setName(1,"B");
        String q1=ctx.query(); // AUTO mode: should auto-flush
        check("AUTO query auto-flushes",q1.equals("queried") && ctx.db.get(1L).equals("B"),"query="+q1+", db="+ctx.db.get(1L));
        ctx.setFlushMode(FlushModeContext.Mode.COMMIT);
        ctx.setName(1,"C");
        String q2=ctx.query(); // COMMIT mode: no auto-flush
        check("COMMIT query no flush",q2.equals("queried (stale)") && ctx.db.get(1L).equals("B"),"query="+q2+", db="+ctx.db.get(1L));
        List<String> sql=ctx.flush();
        check("manual flush works",sql.size()==1 && sql.get(0).contains("name='C'"),"sql="+sql);
        ctx.setFlushMode(FlushModeContext.Mode.MANUAL);
        ctx.setName(1,"D");
        ctx.commit(); // MANUAL commit không auto flush
        check("MANUAL commit no auto flush",ctx.db.get(1L).equals("C"),"db="+ctx.db.get(1L));
        ctx.load(1,"C"); // load lại entity sau commit (context đã clear)
        ctx.setName(1,"E");
        ctx.flush();
        ctx.commit();
        check("MANUAL flush then commit",ctx.db.get(1L).equals("E"),"db="+ctx.db.get(1L));
        System.out.println("RESULT "+passed+"/"+total);
    }
}`,reference:`class Item {long id;String name;Item(long i,String n){id=i;name=n;}}
class FlushModeContext {
    enum Mode { AUTO, COMMIT, MANUAL }
    Mode mode = Mode.AUTO;
    Map<Long,Item> managed=new LinkedHashMap<>();
    Map<Long,String> snapshot=new HashMap<>();
    Map<Long,String> db=new HashMap<>();
    Item load(long id,String name){
        Item m=managed.get(id); if(m!=null)return m;
        Item n=new Item(id,db.getOrDefault(id,name)); managed.put(id,n); snapshot.put(id,n.name); return n;
    }
    void setName(long id,String name){ Item m=managed.get(id); if(m!=null)m.name=name; }
    String query(){
        if(mode==Mode.AUTO){ flushInternal(); return "queried"; }
        return "queried (stale)";
    }
    List<String> flush(){ return flushInternal(); }
    void commit(){ if(mode!=Mode.MANUAL) flushInternal(); managed.clear(); snapshot.clear(); }
    void setFlushMode(Mode m){ mode=m; }
    List<String> flushInternal(){
        List<String> sql=new ArrayList<>();
        for(Item m:managed.values()){
            String old=snapshot.get(m.id);
            if(!Objects.equals(old,m.name)){
                sql.add("UPDATE item SET name='"+m.name+"' WHERE id="+m.id);
                db.put(m.id,m.name); snapshot.put(m.id,m.name);
            }
        }
        return sql;
    }
}`,hints:['flushInternal: so name với snapshot, khác thì sinh UPDATE, cập nhật db+snapshot.','query: AUTO gọi flushInternal trước; COMMIT/MANUAL không.','commit: AUTO/COMMIT flush trước clear; MANUAL không auto flush (tuỳ implement).','DB là map để quan sát side-effect của flush.'],explain:`Bài tập tách bạch: AUTO flush trước query (để query thấy mới), COMMIT không (query thấy cũ/stale), MANUAL hoàn toàn thủ công. Lỗi hay gặp: COMMIT mode mà logic query phụ thuộc vào thay đổi vừa làm → bug dữ liệu cũ; MANUAL quên flush → commit không thấy thay đổi. Ở thực tế, read-only transaction dùng MANUAL/COMMIT + bỏ snapshot để nhanh.`},
  ],check:[{q:'FlushMode.AUTO tự động flush khi nào?',options:['Chỉ trước commit','Trước commit, trước query JPQL có thể bị ảnh hưởng, và khi gọi em.flush()','Chỉ khi gọi em.flush()','Trước mọi câu SELECT bất kỳ'],answer:1,explain:'AUTO (mặc định) flush trước commit, trước query JPQL/HQL/Criteria có thể bị ảnh hưởng bởi thay đổi đang chờ (để query thấy dữ liệu mới), và khi gọi em.flush() thủ công.'},{q:'FlushMode.COMMIT khác AUTO ở điểm nào?',options:['COMMIT flush trước mọi query','COMMIT chỉ flush trước commit, query không tự flush','COMMIT không bao giờ flush','COMMIT flush nhanh hơn MANUAL'],answer:1,explain:'COMMIT mode chỉ flush trước commit. Query JPQL không tự flush, nên chạy nhanh hơn nhưng có thể thấy dữ liệu cũ (stale) trong cùng transaction.'},{q:'Khi nào nên dùng FlushMode.MANUAL?',options:['Mọi lúc để nhanh','Batch processing/import lớn muốn gom flush một lần','Chỉ khi dùng read-only transaction','Không bao giờ dùng'],answer:1,explain:'MANUAL dùng cho batch processing, import lớn: persist nhiều entity, flush 1 lần, clear, lặp. Tự kiểm soát hoàn toàn nhưng quên flush thì mất dữ liệu.'},{q:'@Transactional(readOnly = true) tác động gì đến flush mode và dirty checking?',options:['Không tác động gì','Đặt flush mode MANUAL/COMMIT và bỏ snapshot/dirty checking cho entity đọc','Tắt hoàn toàn flush','Bật @DynamicUpdate tự động'],answer:1,explain:'Read-only transaction đặt flush mode MANUAL (Hibernate) hoặc COMMIT, và báo Hibernate không giữ snapshot, bỏ dirty checking → tiết kiệm RAM/CPU. Vẫn SELECT được, ghi có thể lỗi.'}],related:['jpa-017','jpa-008','jpa-010'],tags:['flush mode','AUTO','COMMIT','MANUAL','dirty checking','read-only']
},
{
  id:'lesson-jpa-040',track:'jpa',order:40,title:'Lock modes JPA: OPTIMISTIC, OPTIMISTIC_FORCE_INCREMENT, PESSIMISTIC_READ/WRITE',level:'senior',minutes:30,
  goals:['Phân biệt các LockModeType JPA và khi nào dùng cái nào','Hiểu OPTIMISTIC kiểm tra version lúc flush, OPTIMISTIC_FORCE_INCREMENT ép tăng version dù không sửa','Hiểu PESSIMISTIC_READ/WRITE sinh SELECT ... FOR SHARE / FOR UPDATE và giữ lock DB','Mô phỏng lock modes và quan sát hành vi version/lock'],
  body:`### Hiểu nhanh: LockModeType trong JPA
JPA định nghĩa {{LockModeType}} để kiểm soát khóa đồng thời (concurrency) rõ ràng hơn chỉ dùng {{@Version}}. Có 6 chế độ chính (JPA 2.1+), Spring Data JPA hỗ trợ qua {{@Lock}} trên method repository hoặc {{em.lock(entity, mode)}}:

| LockMode | SQL sinh ra | Dùng khi |
|---|---|---|
| {{OPTIMISTIC}} | Kiểm tra {{@Version}} lúc flush (WHERE version=?) | Đọc entity, muốn chắc chắn không ai sửa từ lúc đọc đến lúc flush |
| {{OPTIMISTIC_FORCE_INCREMENT}} | Kiểm tra version + **tăng version dù không sửa field nào** | Đọc entity "chỉ để xem" nhưng muốn khóa logic: ai sửa sau sẽ bị conflict |
| {{PESSIMISTIC_READ}} | {{SELECT ... FOR SHARE}} (PostgreSQL/MySQL) hoặc {{LOCK IN SHARE MODE}} | Đọc entity, muốn chặn người khác {{FOR UPDATE}} nhưng cho phép người khác {{FOR SHARE}} |
| {{PESSIMISTIC_WRITE}} | {{SELECT ... FOR UPDATE}} | Sửa entity, muốn khóa hàng ngay lập tức (chặn đọc FOR SHARE và ghi) |
| {{PESSIMISTIC_FORCE_INCREMENT}} | {{FOR UPDATE}} + tăng {{@Version}} | Giống WRITE nhưng còn ép tăng version |
| {{NONE}} | Không lock | Mặc định |

### Cơ chế từng bước

#### OPTIMISTIC
1. {{em.lock(entity, OPTIMISTIC)}}: nếu entity chưa có version trong snapshot, Hibernate đọc version từ DB (SELECT version WHERE id=?). 
2. Lúc flush: Hibernate thêm {{WHERE version = ?}} vào UPDATE/DELETE của entity này. Nếu version đã đổi → OptimisticLockException.
3. Không tăng version nếu entity không dirty. Chỉ **kiểm tra**.

#### OPTIMISTIC_FORCE_INCREMENT
1. Giống OPTIMISTIC nhưng **luôn tăng version** lúc flush (dù entity không dirty).
2. Sinh UPDATE {{SET version = version + 1 WHERE id = ? AND version = ?}} ngay cả khi không field nào đổi.
3. Dùng cho: "Tôi đọc hàng này, không sửa, nhưng không ai được sửa cho đến khi tôi xong" (ví dụ: đọc cấu hình để tính toán phức tạp, muốn ai sửa cấu hình sau đó phải retry).

#### PESSIMISTIC_READ (FOR SHARE)
1. {{em.lock(entity, PESSIMISTIC_READ)}} → ngay lập tức chạy {{SELECT ... FOR SHARE}} (hoặc {{LOCK IN SHARE MODE}}).
2. Hàng bị khóa **shared**: transaction khác vẫn {{FOR SHARE}} được, nhưng {{FOR UPDATE}} sẽ chờ.
3. Lock giữ đến hết transaction (commit/rollback). Không cần flush.

#### PESSIMISTIC_WRITE (FOR UPDATE)
1. {{em.lock(entity, PESSIMISTIC_WRITE)}} → ngay lập tức chạy {{SELECT ... FOR UPDATE}}.
2. Hàng bị khóa **exclusive**: transaction khác {{FOR SHARE}} và {{FOR UPDATE}} đều chờ.
3. Thường dùng khi bạn **sẽ sửa** entity này và muốn chắc chắn không ai đọc/sửa đồng thời.

### Khi nào chọn cái nào
| Tình huống | Chọn |
|---|---|
| Form web mở lâu, người dùng sửa rồi lưu | {{OPTIMISTIC}} (hoặc chỉ dùng {{@Version}} mặc định) |
| Đọc cấu hình/hồ sơ để tính toán, không muốn ai sửa trong lúc tính | {{OPTIMISTIC_FORCE_INCREMENT}} |
| Trừ tồn kho, đặt vé, bộ đếm nóng, đoạn xử lý ngắn | {{PESSIMISTIC_WRITE}} (SELECT FOR UPDATE) |
| Đọc báo cáo, không muốn ai sửa khi đang đọc (nhưng cho người khác đọc) | {{PESSIMISTIC_READ}} |
| Bulk update cần chặn mọi giao dịch khác | {{PESSIMISTIC_WRITE}} trên hàng chốt (hoặc advisory lock) |

### Bẫy production
- **PESSIMISTIC_WRITE trên hàng nóng**: nhiều request cùng {{FOR UPDATE}} → chờ, timeout, deadlock. Chỉ dùng cho đoạn xử lý **rất ngắn** (trừ tồn kho, insert outbox).
- **OPTIMISTIC_FORCE_INCREMENT làm version tăng vọt**: đừng lạm dụng, version tăng nhanh làm cột version đạt giới hạn (int 2 tỷ) sớm hơn.
- **FOR SHARE không phải mọi DB đều có**: PostgreSQL/MySQL có; Oracle dùng {{SELECT ... FOR UPDATE}} cho cả hai (không phân biệt READ/WRITE). Hibernate dịch theo dialect.
- **Lock mode không tác động nếu entity đã bị xóa**: {{em.lock}} ném {{EntityNotFoundException}}.
- **Kết hợp @Version + PESSIMISTIC**: version vẫn được kiểm tra lúc flush (double protection), nhưng pessimistic lock đã chặn conflict ở đọc.

### Ví dụ đời thực: hệ thống giảm giá flash sale
Sản phẩm flash sale tồn kho 100, 10.000 request/giây. Dùng {{@Version}} (optimistic) thì 9.900 request fail OptimisticLockException → retry storm, CPU 100%. Chuyển sang {{PESSIMISTIC_WRITE}}: {{SELECT ... FOR UPDATE SKIP LOCKED}} (PostgreSQL 9.5+) hoặc {{FOR UPDATE NOWAIT}} + catch lock timeout → chỉ 1 request nắm lock, 9.999 request fail nhanh (không retry) → hệ thống ổn định. Hoặc tốt hơn: UPDATE nguyên tử {{SET stock = stock - 1 WHERE stock > 0}} không lock hàng.

### Trả lời mẫu khi phỏng vấn
"JPA có 6 LockModeType. OPTIMISTIC kiểm tra @Version lúc flush (không tăng version nếu không dirty). OPTIMISTIC_FORCE_INCREMENT ép tăng version lúc flush dù không sửa — dùng khi đọc dữ liệu để tính toán và không muốn ai sửa song song. PESSIMISTIC_READ sinh FOR SHARE (khóa shared), PESSIMISTIC_WRITE sinh FOR UPDATE (khóa exclusive). Pessimistic lock giữ lock DB suốt transaction, phù hợp hàng nóng xử lý ngắn (trừ tồn kho), nhưng gây chờ/timeout/deadlock. Optimistic phù hợp đọc nhiều ghi ít, form mở lâu. Không lạm dụng FORCE_INCREMENT (version tăng nhanh)."

### Liên hệ phỏng vấn
1. **"OPTIMISTIC_FORCE_INCREMENT khác OPTIMISTIC ở đâu?"** — FORCE_INCREMENT luôn tăng version lúc flush (dù entity không dirty), OPTIMISTIC chỉ kiểm tra version.
2. **"PESSIMISTIC_READ và PESSIMISTIC_WRITE sinh SQL gì?"** — READ: SELECT ... FOR SHARE (shared lock). WRITE: SELECT ... FOR UPDATE (exclusive lock).
3. **"Khi nào dùng PESSIMISTIC_WRITE thay vì @Version?"** — Tranh chấp cao trên ít hàng nóng (bộ đếm, trừ tồn kho, đặt vé), đoạn xử lý ngắn. @Version phù hợp đọc nhiều ghi ít, form mở lâu.
4. **"OPTIMISTIC lock có giữ lock DB không?"** — Không. Chỉ kiểm tra version lúc flush. Pessimistic lock mới giữ lock DB.

  `,exercises:[{title:'Mô phỏng LockModeType hành vi version và lock',prompt:`Cài {{LockSimulator}} mô phỏng 4 lock mode trên hàng {{Record}} (id, value, version). DB là map id -> {value, version}.
- {{read(id, mode)}}: mô phỏng em.lock(entity, mode) sau khi đọc.
  - OPTIMISTIC: ghi nhớ version đọc được.
  - OPTIMISTIC_FORCE_INCREMENT: ghi nhớ version, đánh dấu forceIncrement.
  - PESSIMISTIC_READ: đánh dấu hàng bị SHARE lock (hàng đợi WRITE).
  - PESSIMISTIC_WRITE: đánh dấu hàng bị EXCLUSIVE lock (hàng đợi READ/WRITE).
- {{write(id, newValue, mode)}}: mô ph.flush() với lock mode đã đọc.
  - OPTIMISTIC: nếu version DB != version đọc -> false (conflict); nếu khớp -> ghi value, version++.
  - OPTIMISTIC_FORCE_INCREMENT: giống OPTIMISTIC nhưng **luôn version++** dù value không đổi.
  - PESSIMISTIC_WRITE: nếu hàng đang bị SHARE/EXCLUSIVE lock bởi transaction khác -> false (wait/timeout); nếu không -> ghi value, version++, xóa lock.
  - PESSIMISTIC_READ: không ghi (chỉ đọc), trả true.
- {{commit()}}: xóa lock của transaction hiện tại.
- {{getVersion(id)}}: trả version hiện tại.
Test các kịch bản: optimistic conflict, force increment, pessimistic write chặn read/write.`,starter:`class Record {long id;long value;int version;Record(long i,long v,int ver){id=i;value=v;version=ver;}}
class LockSimulator {
    Map<Long,Record> db=new HashMap<>();
    Map<Long,String> locks=new HashMap<>(); // id -> "SHARE"|"EXCLUSIVE"|""
    Map<Long,Integer> readVersion=new HashMap<>();
    Map<Long,Boolean> forceInc=new HashMap<>();
    void init(long id,long value,int version){db.put(id,new Record(id,value,version));}
    boolean read(long id,String mode){throw new UnsupportedOperationException("TODO");}
    boolean write(long id,long newValue,String mode){throw new UnsupportedOperationException("TODO");}
    void commit(){throw new UnsupportedOperationException("TODO");}
    int getVersion(long id){throw new UnsupportedOperationException("TODO");}
}`,tests:`public class Main {
    static int passed=0,total=0;
    static void check(String name,boolean ok,String detail){total++;if(ok){passed++;System.out.println("PASS "+name);}else System.out.println("FAIL "+name+": "+detail);}
    public static void main(String[] args){
        LockSimulator sim=new LockSimulator();
        sim.init(1,100,1);
        // OPTIMISTIC: đọc v1, ghi v1 -> ok v2; đọc v1, ghi v1 (stale) -> fail
        check("OPTIMISTIC read v1",sim.read(1,"OPTIMISTIC"),"read failed");
        check("OPTIMISTIC write v1->200 ok",sim.write(1,200,"OPTIMISTIC"),"write failed");
        check("version bumped to 2",sim.getVersion(1)==2,"v="+sim.getVersion(1));
        sim.read(1,"OPTIMISTIC"); // đọc v2
        // mô phỏng stale: ghi với version cũ (simulator không cho truyền expected, dùng readVersion map)
        // để test conflict, ta giả lập bằng cách reset readVersion về 1
        sim.readVersion.put(1L,1);
        check("OPTIMISTIC stale write fails",!sim.write(1,300,"OPTIMISTIC"),"should fail");
        check("version unchanged after fail",sim.getVersion(1)==2,"v="+sim.getVersion(1));
        
        // OPTIMISTIC_FORCE_INCREMENT: ghi không đổi value nhưng version++
        sim.read(1,"OPTIMISTIC_FORCE_INCREMENT"); // đọc v2
        check("FORCE_INC write same value",sim.write(1,200,"OPTIMISTIC_FORCE_INCREMENT"),"write failed");
        check("version bumped to 3",sim.getVersion(1)==3,"v="+sim.getVersion(1));
        
        // PESSIMISTIC_WRITE: khóa exclusive, chặn read/write khác
        sim.init(2,50,1);
        check("WRITE lock acquired",sim.read(2,"PESSIMISTIC_WRITE"),"lock failed");
        check("WRITE write ok",sim.write(2,60,"PESSIMISTIC_WRITE"),"write failed");
        // Test SHARE blocked by EXCLUSIVE using same simulator instance
        sim.read(2,"PESSIMISTIC_WRITE"); // TX1 nắm EXCLUSIVE
        boolean share=sim.read(2,"PESSIMISTIC_READ"); // TX2 (shared) -> wait/fail
        check("SHARE blocked by EXCLUSIVE",!share,"share="+share);
        sim.commit(); // TX1 release
        check("SHARE ok after release",sim.read(2,"PESSIMISTIC_READ"),"share after release failed");
        
        System.out.println("RESULT "+passed+"/"+total);
    }
}`,reference:`class Record {long id;long value;int version;Record(long i,long v,int ver){id=i;value=v;version=ver;}}
class LockSimulator {
    Map<Long,Record> db=new HashMap<>();
    Map<Long,String> locks=new HashMap<>(); // SHARE | EXCLUSIVE | ""
    Map<Long,Integer> readVersion=new HashMap<>();
    Map<Long,Boolean> forceInc=new HashMap<>();
    void init(long id,long value,int version){db.put(id,new Record(id,value,version));locks.put(id,"");}
    boolean read(long id,String mode){
        if(!db.containsKey(id))return false;
        Record r=db.get(id);
        readVersion.put(id,r.version);
        forceInc.put(id,"OPTIMISTIC_FORCE_INCREMENT".equals(mode));
        if("PESSIMISTIC_READ".equals(mode)){
            if("EXCLUSIVE".equals(locks.get(id)))return false; // wait
            locks.put(id,"SHARE"); return true;
        }
        if("PESSIMISTIC_WRITE".equals(mode)){
            if("SHARE".equals(locks.get(id))||"EXCLUSIVE".equals(locks.get(id)))return false; // wait
            locks.put(id,"EXCLUSIVE"); return true;
        }
        return true; // OPTIMISTIC, OPTIMISTIC_FORCE_INCREMENT
    }
    boolean write(long id,long newValue,String mode){
        Record r=db.get(id);
        if(r==null)return false;
        Integer rv=readVersion.get(id);
        if("OPTIMISTIC".equals(mode)||"OPTIMISTIC_FORCE_INCREMENT".equals(mode)){
            if(rv==null||r.version!=rv)return false; // conflict
            r.value=newValue; r.version++; return true;
        }
        if("PESSIMISTIC_WRITE".equals(mode)){
            String lock=locks.get(id);
            if("SHARE".equals(lock))return false; // chờ SHARE lock của transaction khác
            // EXCLUSIVE lock do chính transaction này nắm -> cho ghi
            r.value=newValue; r.version++; locks.put(id,""); return true;
        }
        if("PESSIMISTIC_READ".equals(mode)){ return true; } // read only
        return false;
    }
    void commit(){ locks.replaceAll((k,v)->""); readVersion.clear(); forceInc.clear(); }
    int getVersion(long id){ return db.get(id).version; }
}`,hints:['OPTIMISTIC: readVersion lưu version lúc read; write so khớp, version++ nếu khớp.','OPTIMISTIC_FORCE_INCREMENT: giống OPTIMISTIC nhưng forceInc=true -> write luôn version++ dù value không đổi.','PESSIMISTIC_READ: lock SHARE; PESSIMISTIC_WRITE: lock EXCLUSIVE. WRITE chặn cả SHARE và EXCLUSIVE.','commit xóa lock, clear readVersion/forceInc.'],explain:`Bài tập tách bạch 4 lock mode quan trọng:
- OPTIMISTIC: chỉ kiểm tra version lúc ghi, không khóa DB, không tăng version nếu không dirty.
- OPTIMISTIC_FORCE_INCREMENT: ép tăng version lúc ghi (dù không sửa field) -> "khóa logic" ai sửa sau sẽ conflict.
- PESSIMISTIC_READ: FOR SHARE (shared lock), cho phép SHARE khác, chặn EXCLUSIVE.
- PESSIMISTIC_WRITE: FOR UPDATE (exclusive lock), chặn cả SHARE và EXCLUSIVE.

Lỗi hay gặp: PESSIMISTIC_WRITE trên hàng nóng gây chờ/timeout/deadlock; OPTIMISTIC_FORCE_INCREMENT lạm dụng làm version tăng nhanh; quên commit() giải phóng pessimistic lock. Thực tế PostgreSQL/MySQL hỗ trợ FOR SHARE/FOR UPDATE; Oracle chỉ có FOR UPDATE cho cả hai.`},
  ],check:[{q:'OPTIMISTIC_FORCE_INCREMENT khác OPTIMISTIC ở đâu?',options:['Luôn tăng version lúc flush dù entity không dirty','Không kiểm tra version','Chỉ dùng cho PESSIMISTIC_WRITE','Sinh FOR SHARE'],answer:0,explain:'OPTIMISTIC_FORCE_INCREMENT ép tăng version lúc flush (dù entity không dirty), dùng khi đọc dữ liệu để tính toán và không muốn ai sửa song song. OPTIMISTIC chỉ kiểm tra version, chỉ tăng nếu entity dirty.'},{q:'PESSIMISTIC_WRITE sinh câu SQL gì?',options:['SELECT ... FOR SHARE','SELECT ... FOR UPDATE','UPDATE ... WHERE version=?','LOCK TABLE'],answer:1,explain:'PESSIMISTIC_WRITE sinh SELECT ... FOR UPDATE (exclusive lock). PESSIMISTIC_READ sinh SELECT ... FOR SHARE (shared lock).'},{q:'Khi nào nên dùng PESSIMISTIC_WRITE thay vì @Version?',options:['Xung đột cực hiếm','Tranh chấp cao trên ít hàng nóng, đoạn xử lý ngắn','Người dùng mở form sửa 10 phút','Muốn tránh deadlock hoàn toàn'],answer:1,explain:'Tranh chấp cao trên hàng nóng (trừ tồn kho, đặt vé, bộ đếm) + đoạn xử lý ngắn -> pessimistic lock hiệu quả. Form mở 10 phút thì optimistic hợp hơn. Pessimistic lock VÂN CÓ THỂ deadlock chứ không tránh được.'},{q:'OPTIMISTIC lock có giữ lock database không?',options:['Có, FOR SHARE','Có, FOR UPDATE','Không, chỉ kiểm tra @Version lúc flush','Có, advisory lock'],answer:2,explain:'OPTIMISTIC (và OPTIMISTIC_FORCE_INCREMENT) không giữ lock DB. Chỉ thêm điều kiện WHERE version=? vào UPDATE/DELETE lúc flush. Pessimistic lock mới giữ lock DB (FOR SHARE/FOR UPDATE).'}],related:['jpa-011','jpa-018','jpa-020'],tags:['lock mode','OPTIMISTIC','OPTIMISTIC_FORCE_INCREMENT','PESSIMISTIC_READ','PESSIMISTIC_WRITE','concurrency']
},
{
  id: 'lesson-jpa-041',
  track: 'jpa',
  order: 41,
  title: 'Persistence context theo request: OSIV, transaction dài và UPDATE không mong đợi',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích OSIV (Open Session In View): EntityManager mở từ đầu request đến khi render xong, và nó khác transaction ở đâu',
    'Biết dirty checking và flush gắn với transaction: entity sửa trong transaction nào thì flush ở transaction đó, không phải ở cuối request',
    'Mô phỏng persistence context sống qua commit transaction (OSIV) và thấy UPDATE sinh ở transaction thứ hai, không phải transaction đầu',
    'Biết khi nào phải detach/clear/readOnly và các bẫy production: N+1 khi render, UPDATE ngoài ý muốn, thay đổi mất im lặng'
  ],
  body: `### Tóm tắt
Persistence context (EntityManager/Session của Hibernate) có vòng đời **request** khi Open Session In View (OSIV) bật, không đồng nhất với vòng đời **transaction**. Entity nạp trong transaction #1 có thể vẫn còn được quản lý (managed) sau khi #1 commit vì OSIV giữ EntityManager mở tới khi render xong; sửa nó ở transaction #2 sẽ được flush ở #2. Nếu không có transaction mới và không có query nào làm flush, thay đổi có thể **không bao giờ được ghi** (mất im lặng); ngược lại, một transaction mới ngoài ý muốn có thể flush và commit nó. Hiểu ranh giới này giải thích "sửa xong không thấy UPDATE", "UPDATE lạ ở lúc trả response", và khi nào phải detach/clear/readOnly.

### OSIV: EntityManager sống suốt request, transaction là thứ khác
- **EntityManager** là cầu nối giữa Java và database; nó giữ một **persistence context**: "bàn làm việc" chứa các entity đang được Hibernate quản lý (managed), mỗi entity có **snapshot** (bản sao giá trị lúc load) để dirty checking so sánh.
- **Transaction** là nhóm thao tác database all-or-nothing: commit thì bền vững, rollback thì hủy. Flush là gửi SQL đang chờ xuống database **trong transaction**; commit là kết thúc transaction.
- **OSIV (Open Session In View)** là cơ chế của Spring: trước khi vào controller, nó mở một EntityManager và gắn vào request; sau khi view/JSON render xong, nó đóng. Spring Boot mặc định {{spring.jpa.open-in-view=true}}. Vì vậy EntityManager (và persistence context) sống **suốt request**, dài hơn transaction.
- Hình dung: transaction là "lô hàng" được đóng/mở nhiều lần trong một request; OSIV là "bàn làm việc" không bị dọn giữa các lô. Sửa trên bàn làm việc sau khi lô #1 đóng sẽ không được in ra (ghi DB) cho tới khi có lô #2 (commit) hoặc không bao giờ nếu không có lô nào.

### Chuỗi thời gian: request - transaction #1 - commit - controller - transaction #2 - commit
1. Request vào, OSIV mở EntityManager gắn vào request.
2. Service gọi {{@Transactional}}: bắt đầu transaction #1, dùng chung EntityManager. {{em.find(Order.class, 1L)}} → SELECT, tạo entity, đưa vào identity map (map id → entity) và lưu snapshot.
3. Service sửa field (setter) → chỉ đổi object trong RAM, chưa có SQL.
4. Transaction #1 commit: Hibernate flush (UPDATE ...), commit database, transaction #1 kết thúc. Với OSIV, EntityManager **không** bị đóng; entity thường vẫn managed (điểm khác với persistence context không OSIV, nơi commit thường đóng context và entity thành detached).
5. Controller tiếp tục (ví dụ map DTO, hoặc service thứ hai). Nếu code sửa field trên entity đó sau #1, object trong RAM đổi, snapshot vẫn là giá trị #1.
6. Nếu có transaction #2 (ví dụ service {{@Transactional}} khác, hoặc repository method tự transaction), khi #2 commit: Hibernate duyệt entity managed, thấy field khác snapshot → sinh UPDATE trong #2 và commit. Nếu không có #2 và không có query nào làm flush, đóng request/EntityManager không flush → thay đổi có thể mất.
7. Nếu view/JSON serialization truy cập lazy association: OSIV cho phép query (nên thường không ném LazyInitializationException), nhưng mỗi truy cập có thể sinh SQL extra (N+1) và giữ connection lâu. Đây là lý do OSIV che lỗi nhưng không tự nhiên cho hiệu năng.

Ví dụ SQL minh hoạ:
~~~text
-- transaction 1
UPDATE orders SET status = 'SHIPPED' WHERE id = 42 AND version = 5;  -- 1 row, version 6, COMMIT
-- (OSIV: entity Order vẫn managed trong request)
-- code sửa note sau transaction 1
-- transaction 2 (nếu có)
UPDATE orders SET note = 'ghi chú' WHERE id = 42 AND version = 6;  -- 1 row, version 7, COMMIT
-- nếu không có transaction 2: không có câu UPDATE nào
~~~

### Dirty checking, flush, commit và detach: cái gì gắn với cái gì
- Dirty checking so entity hiện tại với snapshot theo property; chỉ property khác mới mới đánh dấu entity dirty. Khi sinh UPDATE, mặc định Hibernate có thể gồm tất cả cột, còn {{@DynamicUpdate}} chỉ gồm cột dirty; nhưng "có UPDATE hay không" quyết định bởi việc có property nào khác snapshot.
- Flush: gửi SQL đang chờ xuống database. Xảy ra trước commit, trước một câu query JPQL theo FlushMode AUTO, hoặc khi gọi {{em.flush()}} thủ công. Flush không commit; transaction vẫn có thể rollback.
- Commit: kết thúc transaction, dữ liệu bền vững, transaction khác nhìn thấy. Với OSIV, commit transaction #1 không nhất thiết đóng persistence context.
- Detach/clear: {{em.detach(entity)}} gỡ một entity; {{em.clear()}} gỡ hết; chúng trở thành detached, setter sau đó không sinh SQL. {{em.close()}} đóng EntityManager (cuối request).
- {{@Transactional(readOnly = true)}}: transaction báo read-only; Hibernate đánh dấu session/entity read-only, bỏ snapshot và dirty checking, không flush thay đổi (thực hành: phù hợp endpoint chỉ đọc). Nó không tự nạp lazy association và không thay thế DTO projection.

### Hai kiểu lỗi rất khác nhau: detached (không SQL) vs managed OSIV (SQL ở transaction khác)
- **Detached**: entity đã không còn trong context (commit không OSIV, clear, close, detach). Sửa field → chỉ đổi RAM, không SQL, không exception. Đây là "sửa xong mà không có gì xay ra". Cách sửa: load lại trong transaction, hoặc merge (trả về instance managed) và dùng instance trả về; hoặc dùng DTO + update rõ ràng.
- **Managed OSIV sau commit**: entity vẫn trong context; sửa field → dirty; UPDATE sẽ sinh ở transaction kế tiếp (nếu có) hoặc không bao giờ (nếu không). Đây là "UPDATE lạ/sai thời điểm", không phải im lặng tuyệt đối. Cách sửa: không sửa entity sau commit; map DTO trong transaction; nếu buộc phải sửa sau, đặt trong cùng transaction hoặc load lại rồi rõ ràng; {{detach}}/{{clear}} sau commit nếu không cần; {{readOnly}} cho endpoint chỉ đọc.
- {{save()}}/{{merge}}: nếu entity detached, merge tìm hoặc nạp instance managed, copy state, trả về instance managed; object input vẫn detached. Luôn dùng instance trả về. (Xem lesson-jpa-014 và lesson-jpa-035 để thấy chi tiết persist/merge.)

### Ví dụ đời thực: API đặt hàng, OSIV và UPDATE ngoài ý muốn
Hệ thống thương mại điện tử với khoảng 1,2 triệu đơn/ngày. Endpoint {{POST /orders/42/ship}} có service {{@Transactional}}: load Order, set status SHIPPED, commit (tx1). Sau đó controller còn gọi một helper sửa {{order.setNote("gửi qua X")}} và một service {{audit}} {{@Transactional}} ghi log, commit (tx2). Vì OSIV giữ Order managed, tx2 flush cả note và log; note được ghi dù business transaction #1 đã xong và client không yêu cầu note. Audit phát hiện {{updated_at}} của đơn sau thời điểm response 200, tỷ lệ khoảng 0,4% request, và một số trường hợp ghi đè thay đổi của người khác nếu không có version (hoặc báo OptimisticLockException không mong muốn). Nguyên nhân không phải Hibernate "bug" mà là ranh giới transaction/OSIV bị dùng sai. Cách sửa: map DTO và thay đổi nghiệp vụ trong tx1; không sửa entity sau commit; tắt OSIV hoặc dùng DTO projection/fetch; {{readOnly}} cho endpoint chỉ đọc; thêm test đếm SQL để chặn hồi quy. Kết quả sau sửa: không còn UPDATE ngoài luồng, số query của endpoint giảm vì không N+1 lúc render.

### Khi nào OSIV bật/tắt và thiết kế transaction
- Spring Boot mặc định bật OSIV; nhiều team tắt và sửa lazy loading bằng DTO, fetch join, {{@EntityGraph}}, {{default_batch_fetch_size}}. Đánh đổi: OSIV che {{LazyInitializationException}} và N+1 nhưng giữ connection suốt request và ẩn bug; tắt OSIV sẽ lộ ra chính những chỗ N+1 đang nằm.
- Đặt {{@Transactional}} ở tầng service use case, không phải controller; transaction càng ngắn càng tốt; không gọi HTTP/remote hay xử lý nặng trong transaction vì giữ connection/lock.
- Map sang DTO **bên trong** transaction nếu cần dữ liệu con; nếu trả entity ra controller, hãy chắc chắn mọi dữ liệu cần đã được nạp trong transaction (hoặc chấp nhận OSIV như chiếc phao tạm thời, không phải thiết kế).
- Với endpoint chỉ đọc, {{@Transactional(readOnly = true)}} giúp Hibernate bỏ snapshot/dirty checking; nhưng nếu vẫn truy cập lazy và render JSON, N+1 vẫn có.
- {{@Transactional}} propagation: REQUIRED tham gia transaction hiện có; REQUIRES_NEW tạo transaction mới (tạm dừng transaction cũ). Với OSIV, cùng EntityManager nhưng transaction khác; thay đổi bên trong có thể commit/rollback độc lập — cần hiểu trước khi dùng cho audit/notification.
- {{flush()}} dùng khi cần kiểm tra ràng buộc/constraint ngay hoặc test; đừng dùng flush thay cho commit. {{clear()}} sau batch lớn; {{detach()}} cho entity cần thiết; {{readOnly}} cho đọc.
- OSIV không thay thế chunking: import lớn vẫn phải flush/clear theo chunk để giữ persistence context nhỏ.

### Bẫy production
- Sửa entity sau commit trong cùng request: UPDATE ở transaction sau hoặc mất; khó debug vì timestamp/sequence lệch so với response.
- OSIV che {{LazyInitializationException}} → N+1 nổ khi JSON serialize; connection giữ lâu, pool cạn dưới tải.
- Transaction dài chờ HTTP/remote → giữ connection và lock; không nên nằm trong {{@Transactional}}.
- {{readOnly = true}} cho endpoint đọc nhưng helper vẫn ghi → không đúng ngữ cảnh; kiểm tra chéo.
- Retry trong transaction đã rollback-only → {{UnexpectedRollbackException}}; retry phải nằm ngoài transaction.
- {{save()}} trên entity detached mà không dùng giá trị trả về → thay đổi không flush; hoặc merge trả instance khác nhưng code vẫn sửa object cũ.
- Batch import vẫn cần flush/clear theo chunk; OSIV không thay thế chunking.
- Đo số query, thời gian giữ connection, heap, p99 — không chỉ thấy HTTP 200.

### Trả lời mẫu khi phỏng vấn
"Persistence context và transaction là hai vòng đời khác nhau. OSIV bật thì EntityManager mở suốt request, nên entity nạp trong transaction #1 có thể vẫn managed sau khi #1 commit; sửa nó ở transaction #2 sẽ flush ở #2. Nếu không có transaction mới, thay đổi có thể không bao giờ được ghi — mất im lặng. Nếu có transaction ngoài ý muốn, nó có thể flush và commit thay đổi không mong muốn. Vì vậy tôi không sửa entity sau commit; tôi map DTO trong transaction, đặt @Transactional ở service, tắt OSIV nếu có thể, và dùng detach/clear/readOnly đúng chỗ. Khi tắt OSIV, tôi phải sửa các chỗ lazy đang được truy cập sau transaction bằng DTO hoặc fetch, và đo số query trước/sau. Đây là lỗi ranh giới rất hay gặp và khó thấy vì API vẫn trả 200."

> Senior tip: OSIV là chiếc phao tạm thời, không phải kiến trúc. Hãy cố gắng không sửa entity sau commit, map DTO trong transaction và đo số query/connection; nếu buộc giữ OSIV, hãy bật cảnh báo/CI để phát hiện N+1 và UPDATE ngoài luồng.

### Liên hệ phỏng vấn
1. "OSIV bật, transaction #1 commit xong, entity vẫn managed; sửa rồi bắt đầu transaction #2. UPDATE ở đâu?" — Ở transaction #2 khi commit, vì OSIV giữ EntityManager/persistence context và entity vẫn managed; dirty checking/flush gắn với transaction đang mở, không phải với request.
2. "Không có transaction mới và đóng request sau khi sửa entity managed thì sao?" — Thường không flush, nên thay đổi có thể mất im lặng; nếu có query/lazy load kích hoạt flush trước đó, có thể UPDATE ở lúc đó — nên không dựa vào may rủi, phải có transaction rõ ràng.
3. "Vì sao @Transactional(readOnly=true) hữu ích?" — Hibernate bỏ snapshot/dirty checking và không flush thay đổi, giảm RAM/CPU cho endpoint chỉ đọc; nó không nạp lazy và không thay thế DTO.
4. "Entity detached sau commit, sửa rồi commit transaction khác thì sao?" — Không có UPDATE vì detached; cần load lại trong transaction hoặc merge và dùng instance managed trả về; nếu không, dữ liệu vãng lại lặng.
`,
  exercises: [
    {
      title: 'RequestSession: OSIV, nhiều transaction, dirty field và UPDATE đúng transaction',
      prompt: 'Cài {{RequestSession}} mô phỏng persistence context sống suốt request (OSIV) nhưng transaction thì mở/đóng nhiều lần. Entity {{Row}} có id, name, email.\n- {{load(id, name, email)}}: nếu id đã trong identity map thì trả về **cùng object** cũ (bỏ qua giá trị truyền vào); nếu chưa thì tạo Row, đưa vào map, lưu snapshot (name/email) và dirty rỗng.\n- {{setField(id, field, value)}}: nếu entity đang managed và không readOnly thì đổi field và đánh dấu field dirty; nếu detached hoặc readOnly thì không làm gì.\n- {{commitTx()}}: nếu đang có transaction thì với mỗi entity có dirty, sinh câu UPDATE chỉ các cột dirty theo thứ tự name rồi email, cập nhật snapshot và xoá dirty; **không xoá identity map** (OSIV: entity vẫn managed sau commit). Giảm số transaction đang mở. Trả về danh sách SQL.\n- {{rollbackTx()}}: khôi phục name/email từ snapshot, xoá dirty, giảm số transaction.\n- {{detach(id)}}: gỡ một entity khỏi managed/snapshot/dirty (thành detached).\n- {{clear()}}: dọn toàn bộ context.\n- {{closeRequest()}}: kết thúc request; nếu không có transaction mới thì **không flush**, chỉ dọn context (mô phỏng đóng EntityManager không transaction).\n- {{beginTx()}} / {{setReadOnly(boolean)}}: bắt đầu transaction / bật-tắt readOnly.\n\nGhi chú mô phỏng: {{commitTx}} là điểm flush duy nhất; {{closeRequest}} không flush nếu không có transaction đang mở.',
      starter: 'class Row { long id; String name; String email; Row(long i,String n,String e){id=i;name=n;email=e;} }\nclass RequestSession {\n    Map<Long,Row> managed = new LinkedHashMap<>();\n    Map<Long,Map<String,String>> snapshot = new HashMap<>();\n    Map<Long,Set<String>> dirty = new HashMap<>();\n    int txDepth = 0;\n    boolean readOnly = false;\n\n    Row load(long id,String name,String email){ throw new UnsupportedOperationException("TODO"); }\n    void setField(long id,String field,String value){ throw new UnsupportedOperationException("TODO"); }\n    List<String> commitTx(){ throw new UnsupportedOperationException("TODO"); }\n    void rollbackTx(){ throw new UnsupportedOperationException("TODO"); }\n    void detach(long id){ throw new UnsupportedOperationException("TODO"); }\n    void clear(){ throw new UnsupportedOperationException("TODO"); }\n    void closeRequest(){ throw new UnsupportedOperationException("TODO"); }\n    void beginTx(){ txDepth++; }\n    void setReadOnly(boolean value){ readOnly = value; }\n}',
      tests: 'public class Main {\n    static int passed = 0, total = 0;\n    static void check(String name, boolean ok, String detail) {\n        total++;\n        if (ok) { passed++; System.out.println("PASS " + name); }\n        else System.out.println("FAIL " + name + ": " + detail);\n    }\n    public static void main(String[] args) {\n        RequestSession s1 = new RequestSession();\n        Row a = s1.load(1, "A", "a@x");\n        check("load returns same instance", a == s1.load(1, "B", "b@x"), "khac instance");\n        check("load keeps first values", "A".equals(a.name) && "a@x".equals(a.email), "name=" + a.name + " email=" + a.email);\n        s1.beginTx();\n        check("commit with no changes empty", s1.commitTx().isEmpty(), "sql should be empty");\n        check("OSIV context still open after commit", a == s1.load(1, "Z", "z@x"), "entity became detached");\n\n        RequestSession s2 = new RequestSession();\n        s2.load(1, "A", "a@x");\n        s2.beginTx();\n        s2.setField(1, "name", "B");\n        s2.setField(1, "email", "b@x");\n        List<String> sql = s2.commitTx();\n        check("only changed columns", sql.equals(List.of("UPDATE row SET name=\'B\', email=\'b@x\' WHERE id=1")), "sql=" + sql);\n        s2.beginTx();\n        check("second commit empty", s2.commitTx().isEmpty(), "sql should be empty");\n\n        RequestSession s3 = new RequestSession();\n        s3.load(1, "A", "a@x");\n        s3.beginTx();\n        s3.setField(1, "name", "B");\n        s3.commitTx();\n        s3.beginTx();\n        s3.setField(1, "name", "C");\n        List<String> sql3 = s3.commitTx();\n        check("changes after commit flushed in tx2", sql3.equals(List.of("UPDATE row SET name=\'C\' WHERE id=1")), "sql=" + sql3);\n        check("tx2 only changed name", !sql3.get(0).contains("email"), "unexpected email update");\n\n        RequestSession s4 = new RequestSession();\n        Row a4 = s4.load(1, "A", "a@x");\n        s4.beginTx();\n        s4.setField(1, "name", "B");\n        s4.commitTx();\n        s4.setField(1, "name", "C");\n        s4.closeRequest();\n        s4.beginTx();\n        List<String> sql4 = s4.commitTx();\n        check("closeRequest without tx does not flush", sql4.isEmpty(), "sql=" + sql4);\n        check("entity detached after closeRequest", s4.load(1, "X", "x@x") != a4, "still managed");\n\n        RequestSession s5 = new RequestSession();\n        s5.load(1, "A", "a@x");\n        s5.beginTx();\n        s5.detach(1);\n        s5.setField(1, "name", "D");\n        check("detached entity not flushed", s5.commitTx().isEmpty(), "detached still flushed");\n\n        RequestSession s6 = new RequestSession();\n        s6.load(1, "A", "a@x");\n        s6.beginTx();\n        s6.setField(1, "name", "X");\n        s6.rollbackTx();\n        List<String> sql6 = s6.commitTx(); check("rollback restores and no update", sql6.isEmpty(), "sql=" + sql6);\n        check("value restored after rollback", "A".equals(s6.load(1, "Z", "z@x").name), "name=" + s6.load(1, "Z", "z@x").name);\n\n        RequestSession s7 = new RequestSession();\n        s7.load(1, "A", "a@x");\n        s7.setReadOnly(true);\n        s7.beginTx();\n        s7.setField(1, "email", "r@x");\n        check("readOnly transaction no update", s7.commitTx().isEmpty(), "sql should be empty");\n\n        RequestSession s8 = new RequestSession();\n        s8.load(1, "A", "a@x");\n        s8.load(2, "B", "b@x");\n        s8.beginTx();\n        s8.setField(1, "name", "A2");\n        s8.setField(2, "email", "b2@x");\n        List<String> sql8 = s8.commitTx();\n        check("per entity updates", sql8.equals(List.of("UPDATE row SET name=\'A2\' WHERE id=1", "UPDATE row SET email=\'b2@x\' WHERE id=2")), "sql=" + sql8);\n        System.out.println("RESULT " + passed + "/" + total);\n    }\n}',
      reference: 'class Row { long id; String name; String email; Row(long i,String n,String e){id=i;name=n;email=e;} }\nclass RequestSession {\n    Map<Long,Row> managed = new LinkedHashMap<>();\n    Map<Long,Map<String,String>> snapshot = new HashMap<>();\n    Map<Long,Set<String>> dirty = new HashMap<>();\n    int txDepth = 0;\n    boolean readOnly = false;\n\n    Row load(long id,String name,String email){\n        Row r = managed.get(id);\n        if (r != null) return r;\n        r = new Row(id, name, email);\n        managed.put(id, r);\n        Map<String,String> s = new HashMap<>();\n        s.put("name", name); s.put("email", email);\n        snapshot.put(id, s);\n        dirty.put(id, new LinkedHashSet<>());\n        return r;\n    }\n\n    void setField(long id,String field,String value){\n        if (readOnly) return;\n        Row r = managed.get(id);\n        if (r == null) return;\n        if (field.equals("name")) r.name = value;\n        else if (field.equals("email")) r.email = value;\n        else return;\n        dirty.get(id).add(field);\n    }\n\n    List<String> commitTx(){\n        if (txDepth == 0) throw new IllegalStateException("khong co transaction");\n        List<String> sql = new ArrayList<>();\n        for (Row r : managed.values()) {\n            Set<String> d = dirty.get(r.id);\n            if (d == null || d.isEmpty()) continue;\n            List<String> cols = new ArrayList<>();\n            if (d.contains("name")) cols.add("name=\'" + r.name + "\'");\n            if (d.contains("email")) cols.add("email=\'" + r.email + "\'");\n            sql.add("UPDATE row SET " + String.join(", ", cols) + " WHERE id=" + r.id);\n            Map<String,String> s = snapshot.get(r.id);\n            s.put("name", r.name); s.put("email", r.email);\n            d.clear();\n        }\n        txDepth--;\n        return sql;\n    }\n\n    void beginTx(){ txDepth++; }\n    void setReadOnly(boolean value){ readOnly = value; }\
    void rollbackTx(){\
        if (txDepth == 0) throw new IllegalStateException("khong co transaction");\n        for (Row r : managed.values()) {\n            Map<String,String> s = snapshot.get(r.id);\n            r.name = s.get("name");\n            r.email = s.get("email");\n            dirty.get(r.id).clear();\n        }\n        \
    }\
\
    void detach(long id){\n        managed.remove(id);\n        snapshot.remove(id);\n        dirty.remove(id);\n    }\n\n    void clear(){\n        managed.clear();\n        snapshot.clear();\n        dirty.clear();\n    }\n\n    void closeRequest(){\n        clear();\n    }\n}',
      hints: [
        'load: identity map trước; chỉ tạo mới khi chưa có. Snapshot là bản sao name/email, không phải tham chiếu Row.',
        'commitTx: duyệt managed, chỉ entity có dirty mới sinh SQL; sau SQL cập nhật snapshot và clear dirty, nhưng KHÔNG clear managed (OSIV).',
        'closeRequest: clear() mà không flush; đây là điểm mất im lặng khi không có transaction mới.',
        'detach: xoa cả managed/snapshot/dirty; setField sau đó phải bỏ qua vì entity không còn managed.'
      ],
      explain: 'Bài tập tách bạch ba thứ hay bị lẫn: (1) identity map/snapshot và dirty checking, (2) vòng đời transaction (commit/rollback), (3) vòng đời request OSIV (context sống qua commit). Lỗi hay gặp: clear managed trong commitTx (sai với OSIV), không cập nhật snapshot sau flush (flush lặp), closeRequest vẫn flush (sai), detach nhưng còn dirty (entity vẫn bị UPDATE), readOnly vẫn sinh SQL. Ở Hibernate thật, OSIV giữ EntityManager suốt request; commit transaction không đóng context; mà không có transaction mới thì không có commit để flush, nên thay đổi có thể không bao giờ ghi. Đo bằng SQL/log, đừng đo bằng "code có gọi set" mà không có transaction.'
    },
    {
      title: 'Không OSIV: commit đóng context, entity sau commit là detached và merge trả instance mới',
      prompt: 'Cài {{PlainSession}} mô phỏng persistence context **không** OSIV: transaction commit đóng context, mọi entity cũ thành detached. Có DB nội bộ {{db}} map id → name.\n- {{load(id)}}: nếu id đang managed thì trả cùng object; nếu chưa, tạo Row từ {{db}}, đưa vào managed và lưu snapshot.\n- {{commitTx()}}: với mỗi entity managed có name khác snapshot, sinh {{UPDATE row SET name=... WHERE id=...}} và cập nhật {{db}}; sau đó **clear managed/snapshot** (commit đóng context). Trả về SQL.\n- {{merge(Row detached)}}: nếu id đang managed thì copy state từ detached vào entity managed; nếu chưa thì load giá trị hiện tại từ {{db}} (hoặc dùng detached nếu db rỗng), copy state, đưa vào managed/snapshot, và trả về **instance managed mới** (không trả detached).\n\nSửa field trên entity Row là được (package-private).',
      starter: 'class Row { long id; String name; Row(long i,String n){id=i;name=n;} }\nclass PlainSession {\n    Map<Long,String> db = new HashMap<>();\n    Map<Long,Row> managed = new LinkedHashMap<>();\n    Map<Long,String> snapshot = new HashMap<>();\n\n    Row load(long id){ throw new UnsupportedOperationException("TODO"); }\n    List<String> commitTx(){ throw new UnsupportedOperationException("TODO"); }\n    Row merge(Row detached){ throw new UnsupportedOperationException("TODO"); }\n}',
      tests: 'public class Main {\n    static int passed = 0, total = 0;\n    static void check(String name, boolean ok, String detail) {\n        total++;\n        if (ok) { passed++; System.out.println("PASS " + name); }\n        else System.out.println("FAIL " + name + ": " + detail);\n    }\n    public static void main(String[] args) {\n        PlainSession s = new PlainSession();\n        s.db.put(1L, "A");\n        Row a = s.load(1);\n        check("load returns managed instance", a == s.load(1), "khac instance");\n        check("commit with no change empty", s.commitTx().isEmpty(), "sql should be empty");\n        check("commit closes context", s.managed.isEmpty(), "context still open");\n        a.name = "C";\n        check("detached change not flushed", s.commitTx().isEmpty(), "detached still flushed");\n        check("db still old value A", "A".equals(s.db.get(1L)), "db=" + s.db.get(1L));\n        Row merged = s.merge(new Row(1L, "C"));\n        check("merge returns different instance", merged != a, "merged == input");\n        check("merge copied state", "C".equals(merged.name), "merged=" + merged.name);\n        check("merge persists on commit", s.commitTx().equals(List.of("UPDATE row SET name=\'C\' WHERE id=1")), "sql=" + s.commitTx());\n        check("db updated to C", "C".equals(s.db.get(1L)), "db=" + s.db.get(1L));\n        Row reloaded = s.load(1);\n        check("reload reads new DB value", "C".equals(reloaded.name) && reloaded != merged, "reload=" + reloaded.name);\n        System.out.println("RESULT " + passed + "/" + total);\n    }\n}',
      reference: 'class Row { long id; String name; Row(long i,String n){id=i;name=n;} }\nclass PlainSession {\n    Map<Long,String> db = new HashMap<>();\n    Map<Long,Row> managed = new LinkedHashMap<>();\n    Map<Long,String> snapshot = new HashMap<>();\n\n    Row load(long id){\n        Row r = managed.get(id);\n        if (r != null) return r;\n        r = new Row(id, db.get(id));\n        managed.put(id, r);\n        snapshot.put(id, r.name);\n        return r;\n    }\n\n    List<String> commitTx(){\n        List<String> sql = new ArrayList<>();\n        for (Row r : managed.values()) {\n            String old = snapshot.get(r.id);\n            if (!Objects.equals(old, r.name)) {\n                sql.add("UPDATE row SET name=\'" + r.name + "\' WHERE id=" + r.id);\n                db.put(r.id, r.name);\n                snapshot.put(r.id, r.name);\n            }\n        }\n        managed.clear();\n        snapshot.clear();\n        return sql;\n    }\n\n    Row merge(Row detached){\n        Row existing = managed.get(detached.id);\n        if (existing == null) {\n            String current = db.get(detached.id);\n            existing = new Row(detached.id, current == null ? detached.name : current);\n            managed.put(existing.id, existing);\n            snapshot.put(existing.id, existing.name);\n        }\n        existing.name = detached.name;\
        return existing;\n    }\n}',
      hints: [
        'commitTx: sinh UPDATE cho entity managed khác snapshot, cập nhật db và snapshot, rồi clear managed/snapshot (commit đóng context).',
        'merge: nếu đã managed thì copy state vào entity đó; nếu chưa thì tạo/nạp từ db, copy, trả instance managed.',
        'Sau commit, entity cũ là detached; sửa nó không được commitTx thấy. Phải dùng instance trả về của merge hoặc load lại.',
        'load sau commit phải đọc từ db, không phải object cũ.'
      ],
      explain: 'Bài tập cho thấy sự khác biệt căn bản: không OSIV thì commit transaction đóng persistence context, entity cũ thành detached; sửa field sau commit không sinh SQL. {{merge}} trả về instance managed mới (không phải input), nên phải dùng biến trả về. Ở Spring Data, {{save()}} trên entity detached thường gọi merge và trả instance managed; nếu code sửa object input thay vì instance trả về, thay đổi có thể không flush. Đây là lý do không nên trả entity ra khỏi service rồi sửa ở controller; hãy map DTO trong transaction hoặc load lại/save rõ ràng.'
    }
  ],
  check: [
    {
      q: 'OSIV bật, transaction #1 commit xong, entity vẫn managed; bạn sửa nó rồi bắt đầu transaction #2. Câu UPDATE được sinh ở đâu?',
      options: [
        'Trong transaction #2 khi commit',
        'Trong transaction #1 ngay lúc commit',
        'Không bao giờ, vì OSIV không dirty checking',
        'Khi đóng request dù không có transaction'
      ],
      answer: 0,
      explain: 'OSIV giữ EntityManager/persistence context suốt request nên entity vẫn managed sau commit #1. Dirty checking/flush chạy khi transaction #2 commit (hoặc flush được kích hoạt), không phải lúc #1 commit. Câu "khi đóng request" sai vì đóng EntityManager không transaction thường không flush.'
    },
    {
      q: 'Sau khi sửa entity managed trong OSIV, bạn không mở transaction mới và đóng request. Điều gì thường xảy ra?',
      options: [
        'UPDATE được ghi ngay lập tức',
        'Thay đổi có thể không bao giờ được flush và mất im lặng',
        'Bắt buộc ném exception',
        'Toàn bộ database rollback'
      ],
      answer: 1,
      explain: 'Flush/commit gắn với transaction. Nếu không có transaction nào và không có query/lazy load kích hoạt flush, đóng EntityManager không transaction không gửi SQL; thay đổi có thể mất. Một query có thể làm flush trước (FlushMode AUTO) trong một số cấu hình, nên không nên dựa vào may rủi.'
    },
    {
      q: 'Vì sao @Transactional(readOnly = true) hữu ích cho endpoint chỉ đọc?',
      options: [
        'Nó tự nạp lazy associations',
        'Nó giúp Hibernate bỏ snapshot/dirty checking và không flush thay đổi, giảm RAM/CPU',
        'Nó mở transaction dài hơn để đọc nhanh hơn',
        'Nó tắt OSIV'
      ],
      answer: 1,
      explain: 'Read-only báo Hibernate không theo dõi thay đổi, bỏ snapshot/dirty checking và không flush; phù hợp endpoint chỉ đọc. Nó không nạp lazy, không tắt OSIV và không thay thế DTO projection.'
    },
    {
      q: 'Entity detached sau commit, bạn sửa field rồi mở transaction #2 và commit với entity đó. Điều gì xảy ra?',
      options: [
        'UPDATE được ghi',
        'Không có UPDATE vì detached; cần load lại hoặc merge và dùng instance managed trả về',
        'Ném EntityExistsException',
        'Ném deadlock'
      ],
      answer: 1,
      explain: 'Detached không nằm trong persistence context nên dirty checking không thấy nó; setter chỉ đổi RAM. merge tìm/nạp instance managed, copy state, trả instance managed; nếu code vẫn sửa object cũ thì không flush.'
    }
  ],
  related: ['jpa-003', 'jpa-022', 'jpa-018'],
  tags: ['OSIV', 'open-in-view', 'persistence context', 'transaction boundary', 'dirty checking', 'detach', 'readOnly']
  },
  {
  id: 'lesson-jpa-042',
  track: 'jpa',
  order: 42,
  title: 'Dirty checking so sánh từng field và sinh UPDATE chỉ cột đổi (với @DynamicUpdate)',
  level: 'senior',
  minutes: 30,
  goals: [
    'Hiểu Hibernate so sánh entity hiện tại với snapshot theo từng property, không phải so sánh toàn object',
    'Biết mặc định Hibernate sinh UPDATE tất cả cột (không chỉ cột đổi), và @DynamicUpdate làm gì',
    'Mô phỏng persistence context nhỏ: load → set field → flush sinh UPDATE chỉ các cột dirty',
    'Phân biệt dirty checking field-level với việc đánh dấu entity "bẩn" mức object'
  ],
  body: `**Tóm tắt:** Khi Hibernate flush một entity managed, nó không ghi câu UPDATE cho toàn bộ entity một cách mù lûn. Thay vào đó, persistence context giữ một snapshot (bản sao giá trị field lúc nạp), và khi flush nó so sánh từng property của entity hiện tại với snapshot. Chỉ property nào khác mới được đưa vào mệnh đề SET của câu UPDATE. Mặc định Hibernate vẫn có thể liệt kê tất cả cột trong SET (giá trị không đổi được gán lại giá trị cũ), trừ khi dùng {{@DynamicUpdate}} thì chỉ ghi các cột thực sự thay đổi. Việc hiểu cơ chế này giải thích tại sao chỉ sửa một field vẫn có thể sinh UPDATE nhiều cột, và tại sao @DynamicUpdate giúp giảm kích thước redo log và tránh trigger/update cột không cần thiết.

### Ôn từ gốc: persistence context, snapshot, managed
Trong JPA/Hibernate, persistence context là "bàn làm việc" của một transaction ({{EntityManager}} trong JPA chuẩn, {{Session}} trong Hibernate). Khi bạn gọi {{em.find(Order.class, 1L)}}, Hibernate:
1. Truy vấn DB, tạo đối tượng {{Order}} Java từ kết quả.
2. Đưa đối tượng vào identity map (map id → entity) trong persistence context — entity này trở thành **managed** (được quản lý).
3. Chụp một **snapshot**: bản sao giá trị mọi field tại thời điểm nạp, cất riêng trong context.

Entity managed có đặc điểm: bạn sửa field bằng setter, không cần gọi save() hay update(), cuối transaction Hibernate tự phát hiện và ghi xuống DB. Quá trình phát hiện "field nào đã đổi" gọi là **dirty checking**.

Snapshot là mốc so sánh. Nếu bạn không đổi field nào, entity không dirty, Hibernate không sinh UPDATE. Nếu bạn đổi một field, chỉ field đó mới được coi là dirty.

### Dirty checking theo từng field, không phải theo object
Một hiểu lầm phổ biến là: "entity đã đổi thì Hibernate sinh UPDATE cho tất cả cột của nó". Sự thật là kỹ hơn: Hibernate so sánh **từng property** với snapshot tương ứng, và chỉ property nào khác mới được đánh dấu dirty.

~~~flow
title: Dirty checking từng field khi flush
dir: TB
load[Nạp entity, chụp snapshot mọi field] -> edit[Sửa field A bằng setter]
edit -> flush[Flush / commit]
flush -> cmp[So sánh từng field với snapshot]
cmp -> dirtyA{Field A khác snapshot}
cmp -> dirtyB{Field B khác snapshot}
dirtyA -> setA[Đưa cột A vào SET của UPDATE] : có
dirtyA -> skipA[Bỏ cột A] : không
dirtyB -> setB[Đưa cột B vào SET của UPDATE] : có
dirtyB -> skipB[Bỏ cột B] : không
setA -> sql[Sinh UPDATE ... SET A=?, B=? ...]
skipB -> sql
~~~

Ví dụ cụ thể: entity {{Account}} có các cột id, balance, status, lastUpdated. Snapshot lúc nạp: balance=1000, status=ACTIVE, lastUpdated='2024-01-01'. Bạn chỉ gọi {{setStatus("CLOSED")}}. Khi flush, Hibernate so sánh:
- balance: 1000 == 1000 → không dirty, không đưa vào SET
- status: CLOSED != ACTIVE → dirty, đưa vào SET
- lastUpdated: '2024-01-01' == '2024-01-01' → không dirty, không đưa vào SET

Câu UPDATE sinh ra chỉ có cột status (hoặc tất cả cột nếu không dùng @DynamicUpdate — xem dưới).

### Mặc định: Hibernate có thể liệt kê tất cả cột trong SET
Đây là điểm ngạc nhiên: mặc định (không có {{@DynamicUpdate}}), Hibernate thường sinh câu UPDATE liệt kê **tất cả cột** của entity trong mệnh đề SET, kể cả cột không đổi. Giá trị của cột không đổi được gán lại giá trị cũ của nó. Vậy với ví dụ trên, câu SQL có thể là:

~~~sql
UPDATE account
SET balance = 1000, status = 'CLOSED', last_updated = '2024-01-01'
WHERE id = 1
~~~

balance và last_updated bị gán lại giá trị cũ. Điều này thường không gây sai dữ liệu, nhưng có hệ quả:
- Câu UPDATE dài hơn, gửi nhiều dữ liệu hơn qua mạng.
- Các cột không đổi vẫn được ghi lại trong redo log / binlog của database, làm tăng dung lượng log và chi phí ghi.
- Nếu có trigger trên bảng, trigger sẽ kích hoạt cho mọi cột được liệt kê trong SET, kể cả cột giá trị không đổi.
- Một số database tối ưu "cột không đổi thì không ghi", nhưng không phải tất cả, và không nên phụ thuộc vào điều này.

### @DynamicUpdate: chỉ ghi cột thật sự đổi
{{@DynamicUpdate}} là annotation cấp entity (Hibernate-specific, thường dùng cùng JPA). Khi bật, Hibernate theo dõi chính xác field nào đã đổi so với snapshot và **chỉ đưa các cột đó vào SET** của câu UPDATE.

~~~java
@Entity
@DynamicUpdate
public class Account {
    @Id private Long id;
    private Long balance;
    private String status;
    private LocalDateTime lastUpdated;
    // getters/setters
}
~~~

Với entity trên, chỉ đổi status thì câu UPDATE trở thành:

~~~sql
UPDATE account
SET status = 'CLOSED'
WHERE id = 1
~~~

balance và last_updated bị loại khỏi SET. Lợi ích: câu UPDATE ngắn hơn, ít dữ liệu gửi đi, ít redo log, tránh kích hoạt trigger không cần thiết. Đánh đổi: Hibernate phải duy trì snapshot và so sánh từng field (đã làm cho dirty checking bình thường, nhưng @DynamicUpdate thêm chi phí lập kế hoạch câu SQL động), và một số provider/JPA implementation có thể không hỗ trợ.

### Trường hợp đặc biệt: giá trị null và bằng nhau
Dirty checking so sánh bằng phương thức {{equals}} của kiểu field (hoặc so sánh == cho kiểu nguyên thủy-wrapper). Hai điểm cần lưu ý:
- Nếu field cũ là null và bạn set thành null (cùng null), {{Objects.equals(null, null)}} là true → không dirty.
- Nếu field cũ là "ABC" và bạn set thành "ABC" (chuỗi bằng nhau theo {{equals}}), không dirty.
- Nếu bạn set lại giá trị cũ bằng một đối tượng mới nhưng {{equals}} trả về true (ví dụ Integer 100 vs Integer 100 qua autoboxing), cũng không dirty.

Tức là dirty checking không dựa trên "bạn có gọi setter hay không", mà dựa trên "giá trị mới khác giá trị snapshot hay không".

### Ví dụ đời thực: bảng báo cáo với cột last_updated
Một bảng {{order_report}} có 20 cột, trong đó {{last_updated}} được cập nhật bởi trigger database mỗi khi dòng thay đổi. Service chỉ sửa cột {{status}} từ PENDING sang SHIPPED. Mặc định Hibernate sinh UPDATE liệt kê cả 20 cột, trong đó {{last_updated}} nhận giá trị cũ (gán lại nhẹ nhàng) nhưng trigger database vẫn có thể cháy vì câu UPDATE chạm vào dòng. Việc bật {{@DynamicUpdate}} trên entity giúp câu UPDATE chỉ có cột status, giảm kích thước redo log và tránh trigger irrelevant. Trên hệ thống ghi hàng nghìn dòng/giây, giảm mỗi câu UPDATE vài KB cũng tiết kiệm rõ rệt I/O và dung lượng log.

### Trả lời mẫu khi phỏng vấn
Khi được hỏi "Hibernate sinh UPDATE thế nào khi bạn sửa một field trên entity managed?", tôi sẽ trả lời: Persistence context giữ snapshot của mọi field lúc entity được nạp. Khi flush/commit, Hibernate so sánh từng property hiện tại với snapshot; chỉ property nào khác (theo equals) mới được đánh dấu dirty và đưa vào mệnh đề SET. Mặc định Hibernate thường liệt kê tất cả cột trong SET (gán lại giá trị cũ cho cột không đổi), trừ khi dùng @DynamicUpdate thì chỉ ghi cột thật sự thay đổi. Điều này quan trọng vì ảnh hưởng kích thước câu SQL, redo log, và có thể kích hoạt trigger database. Tôi cũng nhấn mạnh dirty checking dựa trên giá trị bằng nhau (equals), không dựa trên việc có gọi setter hay không.

> Senior tip: @DynamicUpdate giảm kích thước câu UPDATE nhưng không miễn phí — Hibernate phải so sánh từng field và xây dựng câu SQL động. Đối với entity ít cột và ít sửa, lợi ích bé nhéo; đối với entity nhiều cột, ít field đổi, và bảng có trigger, thì đáng dùng. Luôn đo bằng log SQL thực tế trước khi quyết định.

### Liên hệ phỏng vấn
1. **"Hibernate biết field nào đã đổi để sinh UPDATE?"** — Nó giữ snapshot (bản sao field lúc nạp) trong persistence context. Khi flush, so sánh từng property hiện tại với snapshot; khác thì dirty.
2. **"Mặc định Hibernate UPDATE tất cả cột hay chỉ cột đổi?"** — Thường là tất cả cột (gán lại giá trị cũ), trừ khi dùng @DynamicUpdate thì chỉ ghi cột thật sự thay đổi.
3. **"@DynamicUpdate giúp gì và đánh đổi là gì?"** — Chỉ đưa cột dirty vào SET, ngắn gọn hơn, ít redo log/trigger. Đánh đổi là chi phí so sánh từng field và câu SQL động, và không phải provider JPA nào cũng hỗ trợ.
4. **"Dirty checking dựa trên gì — việc gọi setter hay giá trị thực sự đổi?"** — Dựa trên giá trị thực sự đổi (so sánh equals với snapshot), không dựa trên việc có gọi setter hay không. Gán lại giá trị cũ không coi là dirty.

Bài tập dưới đây mô phỏng persistence context nhỏ với snapshot từng field và sinh UPDATE chỉ cho cột dirty, kèm tùy chọn bật-tắt @DynamicUpdate.`,
  exercises: [{
    title: 'MiniDirtyContext: snapshot từng field, sinh UPDATE chỉ cột đổi',
    prompt: `Viết lớp {{MiniDirtyContext}} mô phỏng persistence context thu nhỏ cho entity {{Row}} (id, name, email, status). Yêu cầu:

- {{Row(long id, String name, String email, String status)}}: class dữ liệu, getter/setter cho name, email, status.
- {{MiniDirtyContext(boolean dynamicUpdate)}}: constructor, tham số {{dynamicUpdate}} chỉ định có bật @DynamicUpdate hay không.
- {{load(long id, String name, String email, String status)}}: nếu id đã trong identity map thì trả cùng object (không cập nhật giá trị mới truyền vào); nếu chưa thì tạo Row, đưa vào managed, lưu snapshot (bản sao 3 field).
- {{setName(long id, String name)}} / {{setEmail(...)/setStatus(...)}}: nếu entity đang managed thì đổi field và đánh dấu field đó dirty; nếu không managed thì bỏ qua.
- {{flush()}}: duyệt managed, đối chiếu từng field với snapshot.
  - Nếu {{dynamicUpdate}} = false: sinh UPDATE với **tất cả 3 cột** (name, email, status) cho mỗi entity có ít nhất một field khác snapshot, cập nhật snapshot sau khi sinh.
  - Nếu {{dynamicUpdate}} = true: sinh UPDATE với **chỉ những cột có giá trị khác snapshot**, theo thứ tự name, email, status; nếu không có cột nào đổi thì không sinh SQL; cập nhật snapshot sau khi sinh.
  - Định dạng SQL: "UPDATE row SET name='...', email='...', status='...' WHERE id=..." (dynamicUpdate=false) hoặc chỉ cột đổi (dynamicUpdate=true).
- {{getSnapshot(long id, String field)}}: trả giá trị snapshot của field (dùng để test kiểm tra snapshot được cập nhật sau flush).

Test sẽ kiểm tra: flush với dynamicUpdate=false sinh tất cả cột, flush với dynamicUpdate=true sinh chỉ cột đổi, flush lần hai không sinh SQL (snapshot đã mới), load trả cùng instance (identity map), setField trên entity không managed bị bỏ qua.`,
    starter: `class Row {
    private long id;
    private String name;
    private String email;
    private String status;

    Row(long id, String name, String email, String status) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.status = status;
    }

    long getId() { return id; }
    String getName() { return name; }
    String getEmail() { return email; }
    String getStatus() { return status; }
    void setName(String name) { this.name = name; }
    void setEmail(String email) { this.email = email; }
    void setStatus(String status) { this.status = status; }
}

class MiniDirtyContext {
    private final boolean dynamicUpdate;
    private final java.util.Map<Long, Row> managed = new java.util.LinkedHashMap<>();
    private final java.util.Map<Long, java.util.Map<String, String>> snapshot = new java.util.HashMap<>();
    private final java.util.Map<Long, java.util.Set<String>> dirty = new java.util.HashMap<>();

    MiniDirtyContext(boolean dynamicUpdate) {
        throw new UnsupportedOperationException("TODO");
    }

    Row load(long id, String name, String email, String status) {
        throw new UnsupportedOperationException("TODO");
    }

    void setName(long id, String name) {
        throw new UnsupportedOperationException("TODO");
    }

    void setEmail(long id, String email) {
        throw new UnsupportedOperationException("TODO");
    }

    void setStatus(long id, String status) {
        throw new UnsupportedOperationException("TODO");
    }

    java.util.List<String> flush() {
        throw new UnsupportedOperationException("TODO");
    }

    String getSnapshot(long id, String field) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
    tests: 'public class Main {\n    static int passed = 0, total = 0;\n    static void check(String name, boolean ok, String detail) {\n        total++;\n        if (ok) { passed++; System.out.println("PASS " + name); }\n        else System.out.println("FAIL " + name + ": " + detail);\n    }\n    public static void main(String[] args) {\n        MiniDirtyContext ctx = new MiniDirtyContext(false);\n        ctx.load(1, "A", "a@x", "PENDING");\n        ctx.setStatus(1, "SHIPPED");\n        java.util.List<String> sql = ctx.flush();\n        check("default: all 3 columns in UPDATE", sql.size() == 1 && sql.get(0).contains("name=\'A\'") && sql.get(0).contains("email=\'a@x\'") && sql.get(0).contains("status=\'SHIPPED\'"), "sql=" + sql);\n        check("default: snapshot updated after flush", "SHIPPED".equals(ctx.getSnapshot(1, "status")) && "A".equals(ctx.getSnapshot(1, "name")), "snapshot not updated");\n        check("default: second flush empty (snapshot fresh)", ctx.flush().isEmpty(), "second flush should be empty");\n\n        MiniDirtyContext ctx2 = new MiniDirtyContext(true);\n        ctx2.load(2, "B", "b@x", "PENDING");\n        ctx2.setEmail(2, "b2@x");\n        java.util.List<String> sql2 = ctx2.flush();\n        check("dynamicUpdate: only email column", sql2.size() == 1 && sql2.get(0).contains("email=\'b2@x\'") && !sql2.get(0).contains("name="), "sql=" + sql2);\n        check("dynamicUpdate: snapshot updated", "b2@x".equals(ctx2.getSnapshot(2, "email")) && "B".equals(ctx2.getSnapshot(2, "name")), "snapshot not updated");\n\n        MiniDirtyContext ctx3 = new MiniDirtyContext(true);\n        ctx3.load(3, "C", "c@x", "PENDING");\n        java.util.List<String> sql3 = ctx3.flush();\n        check("dynamicUpdate: no change means no SQL", sql3.isEmpty(), "no dirty field should produce empty SQL");\n\n        MiniDirtyContext ctx4 = new MiniDirtyContext(false);\n        ctx4.load(4, "D", "d@x", "PENDING");\n        Row r = ctx4.load(4, "X", "x@x", "X");\n        check("identity map: same instance returned", r == ctx4.load(4, "Y", "y@x", "Y"), "load should return same instance");\n        check("identity map: keeps first values", "D".equals(r.getName()), "name should stay D");\n        System.out.println("RESULT " + passed + "/" + total);\n    }\n}',
    reference: 'class Row {\n    private long id;\n    private String name;\n    private String email;\n    private String status;\n\n    Row(long id, String name, String email, String status) {\n        this.id = id;\n        this.name = name;\n        this.email = email;\n        this.status = status;\n    }\n\n    long getId() { return id; }\n    String getName() { return name; }\n    String getEmail() { return email; }\n    String getStatus() { return status; }\n    void setName(String name) { this.name = name; }\n    void setEmail(String email) { this.email = email; }\n    void setStatus(String status) { this.status = status; }\n}\n\nclass MiniDirtyContext {\n    private final boolean dynamicUpdate;\n    private final java.util.Map<Long, Row> managed = new java.util.LinkedHashMap<>();\n    private final java.util.Map<Long, java.util.Map<String, String>> snapshot = new java.util.HashMap<>();\n    private final java.util.Map<Long, java.util.Set<String>> dirty = new java.util.HashMap<>();\n\n    MiniDirtyContext(boolean dynamicUpdate) {\n        this.dynamicUpdate = dynamicUpdate;\n    }\n\n    Row load(long id, String name, String email, String status) {\n        Row r = managed.get(id);\n        if (r != null) return r;\n        r = new Row(id, name, email, status);\n        managed.put(id, r);\n        java.util.Map<String, String> s = new java.util.HashMap<>();\n        s.put("name", name);\n        s.put("email", email);\n        s.put("status", status);\n        snapshot.put(id, s);\n        dirty.put(id, new java.util.LinkedHashSet<>());\n        return r;\n    }\n\n    void setName(long id, String name) {\n        Row r = managed.get(id);\n        if (r == null) return;\n        if (!java.util.Objects.equals(name, r.getName())) {\n            r.setName(name);\n            dirty.get(id).add("name");\n        }\n    }\n\n    void setEmail(long id, String email) {\n        Row r = managed.get(id);\n        if (r == null) return;\n        if (!java.util.Objects.equals(email, r.getEmail())) {\n            r.setEmail(email);\n            dirty.get(id).add("email");\n        }\n    }\n\n    void setStatus(long id, String status) {\n        Row r = managed.get(id);\n        if (r == null) return;\n        if (!java.util.Objects.equals(status, r.getStatus())) {\n            r.setStatus(status);\n            dirty.get(id).add("status");\n        }\n    }\n\n    java.util.List<String> flush() {\n        java.util.List<String> sql = new java.util.ArrayList<>();\n        String[] columns = {"name", "email", "status"};\n        for (Row r : managed.values()) {\n            java.util.Set<String> d = dirty.get(r.getId());\n            if (d == null || d.isEmpty()) continue;\n            java.util.Map<String, String> s = snapshot.get(r.getId());\n            java.util.List<String> cols = new java.util.ArrayList<>();\n            for (String col : columns) {\n                if (dynamicUpdate && !d.contains(col)) continue;\n                String current = switch (col) {\n                    case "name" -> r.getName();\n                    case "email" -> r.getEmail();\n                    case "status" -> r.getStatus();\n                    default -> null;\n                };\n                cols.add(col + "=\'" + current + "\'");\n            }\n            if (!cols.isEmpty()) {\n                sql.add("UPDATE row SET " + java.lang.String.join(", ", cols) + " WHERE id=" + r.getId());\n                s.put("name", r.getName());\n                s.put("email", r.getEmail());\n                s.put("status", r.getStatus());\n                d.clear();\n            }\n        }\n        return sql;\n    }\n\n    String getSnapshot(long id, String field) {\n        java.util.Map<String, String> s = snapshot.get(id);\n        return s == null ? null : s.get(field);\n    }\n}',
    hints: [
        'Snapshot là bản sao giá trị 3 field, không phải tham chiếu đến Row.',
        'setName/setEmail/setStatus chỉ đánh dấu dirty nếu giá trị mới khác giá trị hiện tại (Objects.equals).',
        'flush với dynamicUpdate=false liệt kê tất cả 3 cột; với true chỉ liệt kê cột có trong dirty set.',
        'Sau sinh UPDATE, cập nhật snapshot và xóa dirty set của entity đó.'
    ],
    explain: `Bài tập mô phỏng ba ý chính: (1) persistence context giữ snapshot và identity map, load trả cùng instance cho cùng id; (2) dirty checking so sánh từng field với snapshot, chỉ field khác mới được đánh dấu dirty; (3) flush sinh UPDATE, với dynamicUpdate=false ghi tất cả cột của entity dirty, với true chỉ ghi cột dirty. Lỗi hay gặp: quên cập nhật snapshot sau flush (flush lặp lại vẫn sinh SQL), không dùng Objects.equals khi so sánh field (gán lại giá trị cũ vẫn bị coi là dirty), và clear identity map trong flush (sai — persistence context không xóa entity sau flush). Ở Hibernate thật, @DynamicUpdate cũng có hành vi tương tự: chỉ đưa cột dirty vào SET của câu UPDATE.`,
  },
],
  check: [
    {
      q: 'Khi flush một entity managed đã sửa một field, Hibernate sinh UPDATE theo cách nào?',
      options: [
        'Luôn liệt kê tất cả cột trong SET, gán lại giá trị cũ cho cột không đổi',
        'Chỉ liệt kê cột đã đổi trong SET',
        'Không sinh UPDATE nếu entity đã được nạp qua find()',
        'Sinh DELETE rồi INSERT lại toàn bộ dòng'
      ],
      answer: 0,
      explain: 'Mặc định Hibernate thường liệt kê tất cả cột trong SET (gán lại giá trị cũ cho cột không đổi). Chỉ khi dùng @DynamicUpdate thì mới chỉ liệt kê cột thực sự thay đổi.'
    },
    {
      q: '@DynamicUpdate có tác dụng gì khi flush entity đã đổi?',
      options: [
        'Tự động cài giá trị null cho cột không đổi',
        'Chỉ đưa cột thực sự thay đổi vào mệnh đề SET của câu UPDATE',
        'Bật caching gần đúng cho entity',
        'Tự động sinh câu DELETE trước khi UPDATE'
      ],
      answer: 1,
      explain: '@DynamicUpdate báo Hibernate chỉ đưa các cột dirty (giá trị khác snapshot) vào SET của câu UPDATE, giúp câu SQL ngắn hơn và ít ghi redo log hơn.'
    },
    {
      q: 'Dirty checking trong Hibernate dựa trên điều gì để quyết định field nào đã đổi?',
      options: [
        'Việc có gọi setter trên entity hay không',
        'So sánh giá trị field hiện tại với snapshot theo equals',
        'So sánh tham chiếu object (==)',
        'Luôn coi toàn bộ entity là dirty sau khi nạp'
      ],
      answer: 1,
      explain: 'Hibernate so sánh từng property hiện tại với bản sao snapshot lúc nạp; khác theo equals thì mới dirty. Gán lại giá trị cũ không coi là dirty.'
    }
  ],
  related: ['jpa-001', 'jpa-003', 'jpa-011'],
  tags: ['dirty checking', 'snapshot', '@DynamicUpdate', 'UPDATE column', 'persistence context']
},
{
  id: 'lesson-jpa-043',
  track: 'jpa',
  order: 43,
  title: 'Optimistic locking với @Version: hai transaction, xung đột và retry',
  level: 'senior',
  minutes: 35,
  goals: [
    'Mô phỏng hoàn chỉnh hai transaction cùng đọc và ghi cùng một bản ghi có @Version',
    'Hiểu tại sao transaction thứ nhất commit thành công, transaction thứ hai nhận xung đột khi dùng cùng version cũ',
    'Viết vòng retry đọc lại phiên bản mới, tính toán lại, và ghi lại cho đến khi thành công',
    'Phân biệt optimistic locking (kiểm tra version lúc flush) với pessimistic locking (khóa hàng ngay khi đọc)'
  ],
  body: `**Tóm tắt:** Optimistic locking với {{@Version}} không khóa hàng khi đọc, mà kiểm tra version lúc ghi. Hai transaction cùng đọc một bản ghi (version 5), transaction A ghi trước (version thành 6), transaction B mang điều kiện version=5 lên ghi thì nhận 0 hàng khớp → xung đột lạc quan. B phải **retry**: đọc lại bản ghi (số dư mới, version 6), tính toán lại trên dữ liệu mới, rồi ghi lại với điều kiện version=6. Vòng retry này lặp cho đến khi thành công hoặc bỏ sau số lần nhất định. Đây là mô hình "đọc–tính–ghi, nếu conflict thì đọc lại và tính lại", khác hẳn với pessimistic locking khóa hàng ngay từ khi đọc.

### Ôn từ gốc: @Version và câu UPDATE có điều kiện
Khi một entity có trường {{@Version}}, Hibernate cộng thêm cột version vào bảng. Mỗi lần đọc, ứng dụng nhớ version hiện tại. Mỗi lần ghi, Hibernate sinh câu:

~~~sql
UPDATE account
SET balance = 70, version = 6
WHERE id = 1 AND version = 5
~~~

Mệnh đề {{WHERE version = 5}} là chìa khóa: nếu version trong DB vẫn là 5 (không ai đụng từ lúc đọc), câu khớp một hàng, commit thành công, version tăng lên 6. Nếu có người ghi trước, version trong DB đã thành 6, điều kiện {{version = 5}} không khớp → 0 hàng ảnh hưởng → Hibernate ném {{OptimisticLockException}}.

~~~flow
title: Optimistic locking flush kèm điều kiện version
dir: TB
read[Đọc bản ghi, nhớ version v] -> calc[Tính toán trên dữ liệu đã đọc] -> upd[UPDATE SET ... WHERE id=? AND version=v]
upd -> hit{Một hàng khớp không}
hit -> ok[Commit: version tăng lên] : có
hit -> err[0 hàng: OptimisticLockException] : không
err -> retry[Đọc lại version mới, tính toán lại] : nếu có vòng retry
retry -> upd
~~~

### Tại sao không khóa hàng khi đọc
Đây là ý cốt lõi của "optimistic" (lạc quan): giả sử xung đột hiếm, nên không cần khóa cửa ngay từ đầu. Hai transaction có cùng lúc đọc cùng một hàng, không ai chờ ai. Chỉ khi một trong hai cố ghi, cơ chế kiểm tra version mới phát hiện xem có ai đã đổi hay không. Nếu xung đột thực sự hiếm, hầu hết lần ghi đều thành công mà không chi phí khóa hàng. Nếu xung đột thường, chi phí retry có thể cao, và lúc này nên cân nh pessimistic locking.

### Hai transaction cùng cập nhật: từng bước
Giả sử bảng {{account}}: id=1, balance=100, version=5.

**Transaction A (trừ 30):**
1. Đọc account id=1: balance=100, version=5.
2. Tính toán: 100 - 30 = 70.
3. Ghi: {{UPDATE account SET balance=70, version=6 WHERE id=1 AND version=5}}.
4. Version trong DB là 5 → khớp 1 hàng → commit thành công. DB giờ: balance=70, version=6.

**Transaction B (trừ 40), bắt đầu cùng lúc với A:**
1. Đọc account id=1: balance=100, version=5 (cùng mốc với A).
2. Tính toán: 100 - 40 = 60 (dựa trên số liệu cũ).
3. Ghi: {{UPDATE account SET balance=60, version=6 WHERE id=1 AND version=5}}.
4. Version trong DB giờ là 6 (do A vừa ghi) → điều kiện {{version=5}} không khớp → 0 hàng → OptimisticLockException.

**Transaction B retry:**
1. Đọc lại account id=1: balance=70, version=6 (số liệu mới nhất).
2. Tính toán lại: 70 - 40 = 30.
3. Ghi: {{UPDATE account SET balance=30, version=7 WHERE id=1 AND version=6}}.
4. Version trong DB là 6 → khớp 1 hàng → commit thành công. DB giờ: balance=30, version=7.

Kết quả cuối: balance=30, cả hai phép trừ đều được áp dụng đúng. Nếu không có retry, số dư sẽ là 60 (phép trừ của A bị B đè mất) — đó là lost update.

### Vòng retry ở mức ứng dụng
Vòng retry không phải là Verantwort của Hibernate tự động làm. Hibernate chỉ ném {{OptimisticLockException}}; ứng dụng mới quyết định retry hay không. Một mẫu retry đơn giản:

~~~java
int maxRetry = 3;
for (int attempt = 0; attempt < maxRetry; attempt++) {
    try {
        Account acc = em.find(Account.class, id); // đọc version mới
        acc.setBalance(acc.getBalance() - amount); // tính toán trên số liệu mới
        em.getTransaction().begin();
        em.merge(acc);
        em.getTransaction().commit();
        break; // thành công, thoát vòng
    } catch (OptimisticLockException e) {
        if (attempt == maxRetry - 1) throw e; // hết lần retry, ném lỗi ra ngoài
        // transaction đã bị đánh dấu rollback-only, bắt đầu transaction mới ở lần sau
    }
}
~~~

Điểm quan trọng: sau khi nhận {{OptimisticLockException}}, transaction hiện tại của Hibernate đã bị đánh dấu **rollback-only**, không thể commit tiếp. Phải bắt đầu transaction mới, đọc lại entity, rồi mới ghi.

### Optimistic vs pessimistic: khi nào chọn cái nào
| Tình huống | Chọn |
|---|---|
| Đọc nhiều, ghi ít, form mở lâu (người dùng suy nghĩ 30 giây trước khi lưu) | {{@Version}} optimistic |
| Tranh chấp cao trên ít hàng nóng (trừ tồn kho, đặt vé, bộ đếm) | Pessimistic (SELECT FOR UPDATE) |
| Cần đảm bảo không lost update, chấp nhận retry đôi khi | Optimistic |
| Không chấp nhận retry, muốn fail nhanh khi tranh chấp | Pessimistic |

Optimistic locking phù hợp khi xung đột thực sự hiếm — chi phí của không khóa hàng rất thấp, và chỉ khi có conflict mới phải retry. Nếu retry quá nhiều, hệ thống sẽ bị "retry storm" (nhiều transaction cùng bị conflict và cùng retry, làm tình huống nặng hơn).

### Ví dụ đời thực: hệ thống đặt ghế phim
Hệ thống bán vé phim: mỗi suất chiếu có 200 ghế, mỗi ghế là một hàng trong bảng {{seat}} với cột {{@Version}}. Khách A và khách B cùng chọn ghế số 5 vào cùng lúc. Cả hai đều đọc: seat 5, status=AVAILABLE, version=3. A ghi trước: status=BOOKED, version=4, thành công. B ghi với version=3: 0 hàng khớp, nhận {{OptimisticLockException}}. Ứng dụng của B retry: đọc lại seat 5 (status=BOOKED, version=4), thấy ghế đã được đặt, thông báo "ghế đã có người chọn" thay vì liên tục retry. Ở đây retry không ý nghĩa vì dữ liệu gốc đã thay đổi bản chất (ghế không còn trống). Ví dụ này cho thấy: retry chỉ hữu ích khi việc tính toán lại trên số liệu mới vẫn cho kết quả hợp lệ; nếu nghiệp vụ đã không hợp lệ (ghế đã hết), thì phải báo lỗi cho người dùng chứ không retry vô hạn.

### Trả lời mẫu khi phỏng vấn
Tôi sẽ giải thích @Version hoạt động bằng câu UPDATE kèm điều kiện WHERE version bằng giá trị đã đọc. Nếu không ai sửa, một hàng khớp và version tăng; nếu có người sửa trước, không hàng nào khớp và nhận OptimisticLockException. Với hai transaction cùng đọc version 5, người ghi trước đẩy version lên 6, người ghi sau mang điều kiện version=5 nhận 0 hàng. Vòng retry là: đọc lại phiên bản mới (version 6), tính toán lại trên số liệu mới, ghi lại với điều kiện version=6. Tôi nhấn mạnh Hibernate không tự retry — ứng dụng mới bắt exception, bắt đầu transaction mới, đọc lại, và ghi lại. Optimistic locking phù hợp khi xung đột hiếm; nếu tranh chấp cao nên cân nh pessimistic locking hoặc thiết kế lại để tránh cập nhật đồng thời cùng một hàng.

> Senior tip: Không bao giờ để vòng retry chạy vô hạn. Giới hạn số lần retry (ví dụ 3–5), và nếu hết lần vẫn conflict, báo lỗi cho người dùng hoặc chuyển sang xử lý thủ công. Ngoài ra, sau OptimisticLockException transaction cũ đã rollback-only, phải bắt đầu transaction mới để retry — không thể commit transaction cũ tiếp.

### Liên hệ phỏng vấn
1. **"Hai transaction cùng đọc version=5, ai ghi trước thì sao, ai ghi sau thì sao?"** — Người ghi trước: WHERE version=5 khớp, commit thành công, version thành 6. Người ghi sau: WHERE version=5 không khớp (DB đã là 6), 0 hàng, nhận OptimisticLockException.
2. **"Vòng retry làm gì sau khi nhận OptimisticLockException?"** — Đọc lại entity với version mới, tính toán lại trên dữ liệu mới, bắt đầu transaction mới và ghi lại với điều kiện version mới.
3. **"Tại sao không thể commit tiếp transaction cũ sau OptimisticLockException?"** — Hibernate đánh dấu transaction đó là rollback-only, không thể commit. Phải bắt đầu transaction mới.
4. **"Optimistic locking khác pessimistic locking ở điểm nào?"** — Optimistic không khóa hàng khi đọc, chỉ kiểm tra version lúc ghi (phù hợp xung đột hiếm). Pessimistic khóa hàng ngay khi đọc (SELECT FOR UPDATE), phù hợp tranh chấp cao.

Bài tập dưới đây mô phỏng hai transaction cùng cập nhật một tài khoản có @Version, phát hiện xung đột và viết vòng retry đọc lại–tính toán lại–ghi lại.`,
  exercises: [{
    title: 'VersionedAccount: hai transaction, xung đột và retry',
    prompt: `Viết lớp {{VersionedAccount}} mô phỏng một bảng tài khoản có cột {{@Version}}, với khả năng mô phỏng hai transaction chạy xen kẽ:

- {{VersionedAccount(long id, long initialBalance, long initialVersion)}}: tạo tài khoản với số dư và version khởi tạo.
- {{balance()}} / {{version()}}: đọc số dư/version hiện tại trong "DB".
- {{readVersion()}}: trả version mà transaction hiện tại đã đọc (dùng để mô phỏng transaction ghi với version cũ).
- {{attemptUpdate(long expectedVersion, long newBalance)}}: mô phỏng một lệnh UPDATE kèm WHERE version=expectedVersion. Nếu version trong DB bằng expectedVersion thì ghi số dư mới, version++, trả về true. Nếu không thì không đổi gì, trả về false (tương ứng OptimisticLockException).
- {{retryUpdate(long amount)}}: mô phỏng toàn bộ quy trình của một transaction: đọc version hiện tại (lưu vào readVersion), tính toán số dư mới, gọi attemptUpdate. Nếu attemptUpdate trả về false (xung đột), thì **đọc lại version hiện tại từ DB**, tính toán lại số dư mới dựa trên số dư hiện tại, và thử attemptUpdate lại. Lặp tối đa 3 lần. Trả về true nếu thành công, false nếu hết lần retry.

Test sẽ mô phỏng: Transaction A đọc version=5, trừ 30, ghi thành công (version thành 6). Transaction B đọc version=5 (trước khi A ghi), trừ 40, attemptUpdate với version=5 thất bại (DB đã là 6), rồi retryUpdate đọc lại version=6, số dư=70, trừ 40 → 30, attemptUpdate với version=6 thành công. Kết quả cuối: số dư=30, version=7.`,
    starter: `class VersionedAccount {
    private final long id;
    private long balance;
    private long version;
    private long readVersion; // version mà transaction hiện tại đã đọc

    VersionedAccount(long id, long initialBalance, long initialVersion) {
        throw new UnsupportedOperationException("TODO");
    }

    long balance() {
        throw new UnsupportedOperationException("TODO");
    }

    long version() {
        throw new UnsupportedOperationException("TODO");
    }

    long readVersion() {
        throw new UnsupportedOperationException("TODO");
    }

    boolean attemptUpdate(long expectedVersion, long newBalance) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean retryUpdate(long amount) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
    tests: 'public class Main {\n    static int passed = 0, total = 0;\n    static void check(String name, boolean ok, String detail) {\n        total++;\n        if (ok) { passed++; System.out.println("PASS " + name); }\n        else System.out.println("FAIL " + name + ": " + detail);\n    }\n    public static void main(String[] args) {\n        VersionedAccount acc = new VersionedAccount(1, 100, 5);\n\n        long va = acc.readVersion();\n        check("A reads version 5", va == 5, "readVersion=" + va);\n        boolean aOk = acc.attemptUpdate(5, 70);\n        check("A attemptUpdate version 5 -> 70 succeeds", aOk, "attemptUpdate returned " + aOk);\n        check("A balance is 70", acc.balance() == 70, "balance=" + acc.balance());\n        check("A version is 6", acc.version() == 6, "version=" + acc.version());\n\n        VersionedAccount acc2 = new VersionedAccount(2, 100, 5);\n        long vb2 = acc2.readVersion();\n        check("B reads version 5 before A writes", vb2 == 5, "readVersion=" + vb2);\n        boolean aOk2 = acc2.attemptUpdate(5, 70);\n        check("A writes first, version now 6", acc2.version() == 6 && acc2.balance() == 70, "v=" + acc2.version() + " b=" + acc2.balance());\n        boolean bDirect = acc2.attemptUpdate(5, 60);\n        check("B attemptUpdate with stale version 5 fails", !bDirect, "should fail with stale version");\n        check("B does not change balance", acc2.balance() == 70, "balance should stay 70");\n        check("B does not change version", acc2.version() == 6, "version should stay 6");\n\n        boolean bRetry = acc2.retryUpdate(40);\n        check("B retry succeeds", bRetry, "retryUpdate returned " + bRetry);\n        check("B final balance is 30", acc2.balance() == 30, "balance=" + acc2.balance());\n        check("B final version is 7", acc2.version() == 7, "version=" + acc2.version());\n\n        VersionedAccount acc3 = new VersionedAccount(3, 100, 1);\n        boolean cOk = acc3.retryUpdate(30);\n        check("C retryUpdate no conflict succeeds", cOk, "retryUpdate should succeed on first try");\n        check("C balance is 70", acc3.balance() == 70, "balance=" + acc3.balance());\n        check("C version is 2", acc3.version() == 2, "version=" + acc3.version());\n\n        System.out.println("RESULT " + passed + "/" + total);\n    }\n}',
    reference: 'class VersionedAccount {\n    private final long id;\n    private long balance;\n    private long version;\n    private long readVersion;\n\n    VersionedAccount(long id, long initialBalance, long initialVersion) {\n        this.id = id;\n        this.balance = initialBalance;\n        this.version = initialVersion;\n        this.readVersion = initialVersion;\n    }\n\n    long balance() { return balance; }\n    long version() { return version; }\n    long readVersion() { return readVersion; }\n\n    boolean attemptUpdate(long expectedVersion, long newBalance) {\n        if (version != expectedVersion) return false;\n        balance = newBalance;\n        version++;\n        return true;\n    }\n\n    boolean retryUpdate(long amount) {\n        for (int attempt = 0; attempt < 3; attempt++) {\n            readVersion = version;\n            long newBalance = balance - amount;\n            if (attemptUpdate(readVersion, newBalance)) return true;\n        }\n        return false;\n    }\n}',
    hints: [
        'attemptUpdate chỉ thành công khi version trong DB bằng expectedVersion, giống mệnh đề WHERE của câu UPDATE thật.',
        'retryUpdate đọc version hiện tại, tính toán lại số dư, gọi attemptUpdate; nếu thất bại thì lặp lại (đọc version mới từ DB lần sau).',
        'Giới hạn 3 lần retry để tránh vòng lặp vô hạn.',
    ],
    explain: `Bài tập mô phỏng toàn bộ luồng optimistic locking: (1) attemptUpdate kiểm tra version trước khi ghi, giống câu UPDATE với WHERE version=?; (2) khi xung đột (version không khớp), attemptUpdate trả về false, không đổi dữ liệu; (3) retryUpdate đọc lại version mới nhất từ DB, tính toán lại số dư, và thử lại, lặp tối đa 3 lần. Lỗi hay gặp: quên cập nhật readVersion trước mỗi lần thử (thì attemptUpdate vẫn dùng version cũ), hoặc quên tính toán lại số dư dựa trên số dư hiện tại thay vì số dư cũ. Ở Hibernate thật, sau OptimisticLockException transaction cũ đã rollback-only, phải bắt đầu transaction mới để retry — mô phỏng này đơn giản hóa bằng cách đọc trực tiếp từ "DB".`,
  },
],
  check: [
    {
      q: 'Hai transaction cùng đọc version=5, transaction A ghi trước (version thành 6). Transaction B ghi với điều kiện version=5. Điều gì xảy ra?',
      options: [
        'B ghi thành công, version thành 7',
        'B nhận 0 hàng khớp, ném OptimisticLockException',
        'B bị chặn bởi khoá hàng cho đến khi A commit',
        'Hibernate tự động retry cho B và luôn thành công'
      ],
      answer: 1,
      explain: 'Version trong DB giờ là 6, khác mốc 5 mà B mang theo. Điều kiện WHERE version=5 không khớp → 0 hàng ảnh hưởng → OptimisticLockException.'
    },
    {
      q: 'Vòng retry sau OptimisticLockException cần làm gì?',
      options: [
        'Commit lại transaction cũ',
        'Đọc lại phiên bản mới từ DB, tính toán lại, bắt đầu transaction mới và ghi',
        'Tăng version hand-made rồi ghi tiếp',
        'Bỏ qua lỗi và coi như thành công'
      ],
      answer: 1,
      explain: 'Transaction cũ đã rollback-only. Phải đọc lại entity với version mới, tính toán lại trên số liệu mới, bắt đầu transaction mới, rồi ghi với điều kiện version mới.'
    },
    {
      q: 'Optimistic locking khác pessimistic locking ở điểm nào?',
      options: [
        'Optimistic khóa hàng ngay khi đọc, pessimistic chỉ kiểm tra lúc ghi',
        'Optimistic không khóa hàng khi đọc, chỉ kiểm tra version lúc ghi (phù hợp xung đột hiếm)',
        'Optimistic luôn nhanh hơn pessimistic',
        'Optimistic không bao giờ nhận exception'
      ],
      answer: 1,
      explain: 'Optimistic locking giả sử xung đột hiểu, không khóa hàng khi đọc, chỉ kiểm tra version khi flush/ghi. Pessimistic locking khóa hàng ngay (SELECT FOR UPDATE), phù hợp tranh chấp cao.'
    }
  ],
  related: ['jpa-011', 'jpa-020', 'jpa-022'],
  tags: ['@Version', 'optimistic locking', 'retry', 'lost update', 'concurrency']
},
{
  id: 'lesson-jpa-044',
  track: 'jpa',
  order: 44,
  title: 'Persistence context và dirty checking: snapshot, identity map và chi phí của một transaction dài',
  level: 'senior',
  minutes: 40,
  goals: [
    'Giải thích persistence context gồm identity map và snapshot, và vì sao chỉ entity managed mới bị dirty checking',
    'Mô phỏng một persistence context nhỏ: load trả cùng instance, flush sinh UPDATE chỉ cho cột dirty, clear detach entity',
    'Nhận diện chi phí của transaction dài: bộ nhớ identity map/snapshot, số câu UPDATE, giữ connection và snapshot database',
    'Biết khi nào clear() an toàn (sau flush/commit, không còn cần instance) và khi nào không (cần identity, lazy association, chưa flush)'
  ],
  body: `**Tóm tắt:** Persistence context có hai vai trò: identity map (cùng id trong một session là cùng instance) và chỗ Hibernate giữ snapshot để dirty checking. Bạn sửa field của entity managed, rồi flush hoặc commit; Hibernate tự so sánh entity với snapshot và sinh UPDATE cho entity có field đổi. Vấn đề thực tế thường không phải sai dữ liệu mà là chi phí: transaction càng dài, identity map và snapshot càng nhiều, flush càng nhiều, còn connection và snapshot của database cũng bị giữ lâu. Bài này học cách nhìn ra chi phí đó và dùng đúng clear(), readOnly và batch.

### Hai thứ trong một persistence context
Persistence context là "bàn làm việc" của một session/EntityManager. Nó giữ ít nhất hai thứ:
- Identity map: một map từ khóa (class entity + id) tới instance. Khi bạn gọi em.find(Order.class, 1L), Hibernate tra map trước; có instance thì trả về nó, không query DB. Đây là first-level cache (L1 cache) và cũng là lý do cùng id trong một session luôn là cùng đối tượng.
- Snapshot: mỗi entity managed có bản sao giá trị field lúc nó được nạp (hoặc lúc refresh/lần flush gần nhất). Khi bạn gọi setter, giá trị trong entity thay đổi, snapshot vẫn giữ giá trị cũ. Dirty checking là việc so sánh giá trị hiện tại với snapshot để biết field nào đã đổi.

Entity có các trạng thái: transient (new, chưa managed), managed (trong context, bị theo dõi), detached (đã rời context) và removed (đã đánh dấu xóa). Chỉ entity managed được dirty checking. Nếu bạn sửa một entity detached, Hibernate không biết và không sinh UPDATE cho nó; entity đó chỉ có ý nghĩa khi merge hoặc ghi thủ công.

### Dirty checking từng bước
1. em.find(Order.class, 1L): Hibernate chạy SELECT, tạo object Order, đưa vào identity map và chụp snapshot (ví dụ status = ACTIVE, total = 1000).
2. order.setStatus("CLOSED"): chỉ object Java trong RAM đổi. DB vẫn là ACTIVE.
3. flush() hoặc commit: Hibernate lặp qua các entity managed, so sánh từng field với snapshot. Entity nào có field khác thì được đánh dấu dirty; Hibernate sinh câu UPDATE cho entity đó.
4. Hibernate chạy UPDATE, rồi cập nhật snapshot thành giá trị mới (trong phạm vi lần flush đó). Nếu không flush/commit, DB chưa thấy thay đổi; nếu session đóng mà chưa có commit, thay đổi có thể không được lưu.

Điểm hay bị nhầm: dirty checking dựa trên giá trị, không dựa trên "có gọi setter hay không". Gán lại đúng giá trị cũ (ví dụ setStatus("ACTIVE") khi snapshot đã ACTIVE) không dirty. Ngược lại, dùng một object mới nhưng equals trả về true (ví dụ Integer 100) cũng được coi như cùng giá trị cho field kiểu đó.

~~~java
Account a = em.find(Account.class, 1L);   // snapshot: balance = 1000, status = ACTIVE
a.setStatus("CLOSED");                    // chỉ status khác snapshot
em.flush();
// Hibernate có thể sinh:
// UPDATE account SET balance = 1000, status = 'CLOSED' WHERE id = 1
// hoặc chỉ SET status = 'CLOSED' nếu entity được bật @DynamicUpdate
~~~

Cần phân biệt hai tầng: dirty checking cho biết field nào khác snapshot; còn nội dung câu UPDATE (có liệt kê tất cả cột hay chỉ cột dirty) còn phụ thuộc cấu hình Hibernate/provider. Mặc định Hibernate thường sinh UPDATE liệt kê tất cả cột, gán lại giá trị cũ cho cột không đổi; với @DynamicUpdate thì chỉ đưa cột dirty vào SET. Bài 042 đi sâu phần này; ở đây chỉ cần nhớ: "chỉ field đổi" là điều dirty checking phát hiện, không luôn đồng nghĩa với "SQL chỉ có cột đó".

### Chi phí: vì sao transaction dài nguy hiểm
- Bộ nhớ: identity map giữ mỗi entity một instance Java, kèm entry trong map và snapshot. Với entity vài field đơn giản, có thể ước lượng vài trăm byte mỗi entity (không tính collection, quan hệ và overhead của JVM). 200.000 entity có thể lên tới hàng chục đến khoảng trăm MB; 1,5 triệu dòng thì con số lớn hơn nhiều. Đây là ước lượng, con số thật phụ thuộc field và máy.
- Số câu lệnh: mỗi entity dirty sinh ít nhất một UPDATE. 100.000 entity dirty là 100.000 câu UPDATE (có thể giảm round trip nếu bật JDBC batching, nhưng không giảm số hàng/transaction). Nếu mỗi câu là một round trip riêng, thời gian và tài nguyên DB tăng theo số câu.
- Transaction dài: giữ connection và transaction lâu. Trong PostgreSQL, một transaction dài giữ snapshot MVCC để các reader thấy nhất quán, nên autovacuum không dọn được các bản ghi chết đến hạn mức đó; bảng có thể phình (bloat). Rollback cũng phải hoàn tác nhiều thay đổi, mất nhiều thời gian. Nếu transaction có ghi, nó còn giữ khoá và chặn người khác.
- Ở application: heap tăng, GC nhiều hơn, request/timeout dễ vượt; connection pool có thể hết nếu job giữ connection trong nhiều phút. Nếu cả hệ thống dùng chung một request và OSIV giữ session, chuyện này có thể lan sang nhiều API (bài 041).

### Ví dụ đời thực: job import 1,5 triệu dòng
Một job tối nay nhập 1.500.000 dòng từ file vào bảng orders, viết trong một transaction duy nhất. Sau 45 phút job vẫn chạy; heap của JVM tăng đáng kể, GC chạy nhiều lần; lúc có lỗi giữa chừng, rollback mất khoảng 20 phút vì phải hoàn tác hàng trăm nghìn thay đổi. Trên PostgreSQL, bảng orders phình đi và autovacuum không chạy kịp vì transaction dài giữ snapshot. Điều tra gồm: log số UPDATE/INSERT, xem số entity managed (hoặc approximate theo số dòng đã load), thời gian transaction, và bộ nhớ. Cách sửa thường gặp: chia batch 5.000 dòng, mỗi batch một transaction, sau mỗi batch flush và clear để nhả entity; báo cáo chỉ đọc dùng @Transactional(readOnly = true) và không giữ entity lâu; với ghi hàng loạt không cần dirty checking, cân nhắc StatelessSession/bulk (bài 029). Chia batch phải chốt rủi ro: nếu batch sau lỗi, phần trước đã commit; cần thiết kế lại để chạy lại được hoặc chốt checkpoint, tuỳ nghiệp vụ.

> Senior tip: Đo trước khi tối ưu: số entity managed, số UPDATE/INSERT sinh ra, thời gian transaction và bộ nhớ. clear() là công cụ nhả bộ nhớ, không phải commit và không phải flush; dùng nó ở đúng điểm sau khi đã ghi/không còn cần instance.

### Khi nào clear() an toàn, khi nào không
- An toàn: sau khi đã flush/commit và không còn code nào cần instance đó; vòng lặp batch, mỗi chunk load → xử lý → flush/clear.
- Không an toàn: cùng transaction vẫn cần identity (so == giữa các instance), cần lazy collection, hoặc đang xây quan hệ; clear() làm tất cả entity detached, truy cập lazy có thể ném LazyInitializationException. clear() cũng không tự flush: nếu bạn sửa entity rồi clear mà chưa flush, thay đổi chưa xuống DB và có thể mất.
- detach(entity) cho một entity; clear() cho tất cả. readOnly cho báo cáo: Hibernate thường bỏ dirty checking và không cho ghi, nhưng vẫn tải entity nếu bạn truy cập, nên bộ nhớ vẫn phụ thuộc số entity. StatelessSession/bulk phù hợp khi bạn không cần identity/dirty checking.

### Trả lời mẫu khi phỏng vấn
Persistence context là identity map và nơi Hibernate giữ snapshot để dirty checking. Khi tôi sửa field của entity managed, tôi không gọi update; ở flush hoặc commit, Hibernate so sánh giá trị hiện tại với snapshot, entity nào khác thì sinh UPDATE. Điều tôi quan tâm ở production là quy mô: 200 nghìn entity trong một transaction có thể tốn hàng trăm MB RAM và sinh hàng trăm nghìn câu lệnh, còn transaction dài làm khó vacuum và rollback. Vì vậy tôi chia batch nhỏ, flush và clear sau mỗi chunk khi không còn cần instance, dùng readOnly cho báo cáo, và chỉ clear khi chắc chắn không cần identity hay lazy association. Tôi cũng nhớ mặc định Hibernate có thể ghi tất cả cột, nên dirty checking và nội dung SQL là hai thứ khác nhau.

### Liên hệ phỏng vấn
1. "Sửa một field mà không gọi save() thì sao?" — Entity là managed, dirty checking phát hiện khác biệt; flush/commit sinh UPDATE.
2. "clear() có tự flush không? Sửa trước clear thì sao?" — Không tự flush; nếu chưa flush, thay đổi chưa xuống DB; clear detach entity, có thể mất nếu không flush.
3. "Transaction dài gây gì cho database?" — Giữ connection/snapshot, vacuum chậm và bảng phình, rollback lâu, có thể giữ khoá.
4. "readOnly có nghĩa là không tải entity?" — Không; nó chủ yếu đọc-only/tránh dirty checking, nhưng nếu bạn giữ entity thì bộ nhớ vẫn tăng.`,
  exercises: [
    {
      title: 'Persistence context mini: identity map, snapshot và UPDATE chỉ cột dirty',
      prompt: 'Viết lớp {{MiniAccount}} và {{MiniPersistenceContext}} mô phỏng persistence context tối giản: identity map, snapshot và dirty checking.\n\n{{MiniAccount}} có {{id}} (long), {{name}} (String), {{age}} (int), {{snapshotName}}, {{snapshotAge}} và cờ {{managed}}. Constructor đặt giá trị ban đầu và snapshot bằng chính giá trị đó, {{managed}} = true. {{dirty()}} trả true khi {{managed}} và name/age khác snapshot; {{dirtyColumns()}} trả danh sách cột cần ghi, chỉ "name" nếu name khác, "age" nếu age khác (có thể cả hai, theo thứ tự name rồi age); {{takeSnapshot()}} cập nhật snapshot.\n\n{{MiniPersistenceContext}} có map {{managed}} (id → entity đang managed), map {{db}} (id → bản sao trong "DB") và list {{updates}} chứa các câu UPDATE đã sinh. Constructor nhận một map seed và chép mỗi seed vào {{db}} như một bản sao detached ({{managed}} = false), không đưa vào {{managed}}. {{load(id)}}: nếu đã có trong {{managed}} thì trả cùng instance (identity map); nếu không, lấy từ {{db}}, tạo entity managed mới và trả; không có trong {{db}} thì ném {{IllegalArgumentException}}. {{flush()}}: với mỗi entity managed đang dirty, sinh đúng MỘT câu UPDATE dạng UPDATE account SET name=?, age=? WHERE id=? (chỉ cột dirty, theo thứ tự name rồi age; nếu một cột thì chỉ cột đó), thêm vào {{updates}}, cập nhật bản sao trong {{db}}, rồi {{takeSnapshot()}}. Entity sạch không sinh UPDATE. {{clear()}}: đánh dấu tất cả entity managed là detached ({{managed}} = false) và xoá map {{managed}}; clear không tự flush và không sửa {{db}}.',
      starter: 'class MiniAccount {\n    final long id;\n    String name;\n    int age;\n    String snapshotName;\n    int snapshotAge;\n    boolean managed;\n\n    MiniAccount(long id, String name, int age) {\n        this.id = id;\n        this.name = name;\n        this.age = age;\n        snapshotName = name;\n        snapshotAge = age;\n        managed = true;\n    }\n\n    boolean dirty() {\n        return managed && (!name.equals(snapshotName) || age != snapshotAge);\n    }\n\n    List<String> dirtyColumns() {\n        List<String> cols = new ArrayList<>();\n        if (!name.equals(snapshotName)) cols.add("name");\n        if (age != snapshotAge) cols.add("age");\n        return cols;\n    }\n\n    void takeSnapshot() {\n        snapshotName = name;\n        snapshotAge = age;\n    }\n}\n\nclass MiniPersistenceContext {\n    private final Map<Long, MiniAccount> managed = new HashMap<>();\n    private final Map<Long, MiniAccount> db = new HashMap<>();\n    final List<String> updates = new ArrayList<>();\n\n    MiniPersistenceContext(Map<Long, MiniAccount> seeds) {\n        for (MiniAccount s : seeds.values()) {\n            MiniAccount d = new MiniAccount(s.id, s.name, s.age);\n            d.managed = false;\n            db.put(d.id, d);\n        }\n    }\n\n    MiniAccount load(long id) {\n        throw new UnsupportedOperationException("TODO");\n    }\n\n    void flush() {\n        throw new UnsupportedOperationException("TODO");\n    }\n\n    void clear() {\n        throw new UnsupportedOperationException("TODO");\n    }\n}',
      tests: 'public class Main {\n    static int passed = 0, total = 0;\n    static void check(String name, boolean ok, String detail) {\n        total++;\n        if (ok) { passed++; System.out.println("PASS " + name); }\n        else System.out.println("FAIL " + name + ": " + detail);\n    }\n    public static void main(String[] args) {\n        Map<Long, MiniAccount> seeds = new HashMap<>();\n        seeds.put(1L, new MiniAccount(1, "An", 30));\n        seeds.put(2L, new MiniAccount(2, "B", 40));\n        MiniPersistenceContext ctx = new MiniPersistenceContext(seeds);\n\n        MiniAccount a = ctx.load(1);\n        check("identity map returns same instance", ctx.load(1) == a, "không cùng instance");\n        check("initial not dirty", !a.dirty(), "entity mới bị dirty");\n        check("initial columns empty", a.dirtyColumns().isEmpty(), "cột dirty: " + a.dirtyColumns());\n\n        a.name = "Anh";\n        ctx.flush();\n        check("first UPDATE only name", ctx.updates.size() == 1 && ctx.updates.get(0).contains("name=?") && !ctx.updates.get(0).contains("age=?"), ctx.updates.toString());\n\n        a.age = 31;\n        ctx.flush();\n        check("second UPDATE only age", ctx.updates.size() == 2 && ctx.updates.get(1).contains("age=?") && !ctx.updates.get(1).contains("name=?"), ctx.updates.toString());\n\n        a.name = "Anh";\n        ctx.flush();\n        check("same value is not dirty", ctx.updates.size() == 2, "phát sinh UPDATE thừa: " + ctx.updates);\n\n        a.name = "Binh";\n        a.age = 40;\n        ctx.flush();\n        check("two fields in one UPDATE", ctx.updates.size() == 3 && ctx.updates.get(2).contains("name=?") && ctx.updates.get(2).contains("age=?"), ctx.updates.toString());\n\n        MiniAccount old2 = ctx.load(2);\n        old2.name = "C";\n        old2.age = 41;\n        ctx.clear();\n        check("clear detaches old instance", !old2.managed, "entity vẫn managed sau clear");\n        check("clear does not flush", ctx.updates.size() == 3, "clear đã tự flush");\n\n        MiniAccount fresh2 = ctx.load(2);\n        check("load after clear returns new instance", fresh2 != old2, "vẫn là instance cũ");\n        check("clear before flush loses change", fresh2.name.equals("B") && fresh2.age == 40, "DB bị ghi: " + fresh2.name + "/" + fresh2.age);\n\n        MiniAccount fresh1 = ctx.load(1);\n        check("flushed data survives clear", fresh1.name.equals("Binh") && fresh1.age == 40, fresh1.name + "/" + fresh1.age);\n        check("fresh instance is managed", fresh1.managed, "entity mới không managed");\n\n        System.out.println("RESULT " + passed + "/" + total);\n    }\n}',
      reference: 'class MiniAccount {\n    final long id;\n    String name;\n    int age;\n    String snapshotName;\n    int snapshotAge;\n    boolean managed;\n\n    MiniAccount(long id, String name, int age) {\n        this.id = id;\n        this.name = name;\n        this.age = age;\n        snapshotName = name;\n        snapshotAge = age;\n        managed = true;\n    }\n\n    boolean dirty() {\n        return managed && (!name.equals(snapshotName) || age != snapshotAge);\n    }\n\n    List<String> dirtyColumns() {\n        List<String> cols = new ArrayList<>();\n        if (!name.equals(snapshotName)) cols.add("name");\n        if (age != snapshotAge) cols.add("age");\n        return cols;\n    }\n\n    void takeSnapshot() {\n        snapshotName = name;\n        snapshotAge = age;\n    }\n}\n\nclass MiniPersistenceContext {\n    private final Map<Long, MiniAccount> managed = new HashMap<>();\n    private final Map<Long, MiniAccount> db = new HashMap<>();\n    final List<String> updates = new ArrayList<>();\n\n    MiniPersistenceContext(Map<Long, MiniAccount> seeds) {\n        for (MiniAccount s : seeds.values()) {\n            MiniAccount d = new MiniAccount(s.id, s.name, s.age);\n            d.managed = false;\n            db.put(d.id, d);\n        }\n    }\n\n    MiniAccount load(long id) {\n        MiniAccount m = managed.get(id);\n        if (m != null) return m;\n        MiniAccount d = db.get(id);\n        if (d == null) throw new IllegalArgumentException("not found: " + id);\n        MiniAccount loaded = new MiniAccount(d.id, d.name, d.age);\n        managed.put(id, loaded);\n        return loaded;\n    }\n\n    void flush() {\n        for (MiniAccount m : managed.values()) {\n            if (!m.dirty()) continue;\n            List<String> cols = m.dirtyColumns();\n            StringBuilder sql = new StringBuilder("UPDATE account SET ");\n            for (int i = 0; i < cols.size(); i++) {\n                if (i > 0) sql.append(", ");\n                sql.append(cols.get(i)).append("=?");\n            }\n            sql.append(" WHERE id=?");\n            updates.add(sql.toString());\n            MiniAccount d = db.get(m.id);\n            d.name = m.name;\n            d.age = m.age;\n            m.takeSnapshot();\n        }\n    }\n\n    void clear() {\n        for (MiniAccount m : managed.values()) m.managed = false;\n        managed.clear();\n    }\n}',
      hints: [
        '{{load}} phải tra {{managed}} trước; nếu có thì return luôn, nếu không thì lấy từ {{db}} và tạo instance managed mới. Đây là identity map: cùng id trả cùng tham chiếu.',
        '{{flush}} lặp qua managed, chỉ xử lý entity dirty; mỗi entity sinh một câu UPDATE với đúng cột trong {{dirtyColumns()}}, rồi cập nhật {{db}} và {{takeSnapshot()}} để lần flush sau không ghi lại.',
        '{{clear}} detach (managed = false) rồi clear map, nhưng không flush và không sửa {{db}}. Vì vậy sửa xong mà clear trước flush sẽ mất thay đổi, và load lại sẽ thấy giá trị trong {{db}}.'
      ],
      explain: 'Bài tập tách hai khái niệm thường bị gộp: identity map và snapshot. Identity map quyết định "có cùng instance không" (load cùng id lần hai trả về cùng object). Snapshot quyết định "field nào đã đổi" (so sánh giá trị hiện tại với bản lúc nạp). Nếu chỉ có identity map mà không snapshot, bạn không biết nào dirty; nếu có snapshot mà không identity map, bạn có thể tạo hai instance cho cùng id và ghi hai lần.\n\nLỗi hay gặp: (1) clear() trước flush rồi tưởng dữ liệu vẫn ghi — clear không flush; (2) load sau clear vẫn trả instance cũ — phải clear identity map và load lại; (3) sinh UPDATE cho cả hai cột khi chỉ một cột đổi — đây là mô phỏng theo hướng @DynamicUpdate, còn Hibernate mặc định có thể ghi tất cả cột; (4) quên cập nhật {{db}} sau khi ghi, khiến load sau clear vẫn thấy giá trị cũ; (5) so sánh mảng/collection bằng == thay vì equals, khiến snapshot và giá trị không khớp.\n\nTrong Hibernate thật, {{flush}} không chỉ UPDATE entity: nó xử lý cả INSERT/UPDATE/DELETE theo thứ tự và có thể batch; còn {{clear}} detach toàn bộ, không commit. Bài này chỉ giữ phần cốt lõi để bạn thấy cơ chế.'
    }
  ],
  check: [
    {
      q: 'Trong một session, sau khi clear(), entity cũ còn managed và thay đổi của nó có tự flush không?',
      options: [
        'Còn managed, và clear() tự flush thay đổi',
        'Detached, clear() không tự flush, và thay đổi chưa flush có thể mất',
        'Vẫn managed nhưng clear() tự rollback',
        'Detached và clear() tự nạp lại DB cho entity cũ'
      ],
      answer: 1,
      explain: 'clear() detach toàn bộ entity và xoá identity map; nó không flush và không commit. Entity cũ trở detached; nếu bạn sửa nó rồi clear mà chưa flush, thay đổi chưa xuống DB.'
    },
    {
      q: 'Dirty checking trong persistence context dựa trên điều gì?',
      options: [
        'Việc có gọi setter hay không',
        'So sánh giá trị hiện tại với snapshot đã nạp',
        'So sánh tham chiếu instance (==)',
        'Luôn coi toàn bộ entity là dirty sau khi load'
      ],
      answer: 1,
      explain: 'Hibernate so sánh giá trị field hiện tại với snapshot. Gán lại cùng giá trị (theo equals của kiểu field) không dirty; không dựa vào việc có gọi setter hay không.'
    },
    {
      q: 'Một transaction xử lý 1,5 triệu dòng trong một transaction duy nhất có thể gây gì?',
      options: [
        'Chỉ chậm hơn một chút, không ảnh hưởng database',
        'Giữ identity map/snapshot lớn, nhiều câu lệnh, connection lâu; có thể làm vacuum chậm, bảng phình và rollback lâu',
        'Tự động commit từng dòng nên không có rủi ro',
        'Không dùng bộ nhớ vì Hibernate không lưu entity'
      ],
      answer: 1,
      explain: 'Transaction dài giữ bộ nhớ/connection/snapshot DB. Ở PostgreSQL, snapshot lâu có thể khiến autovacuum không dọn dead tuple, gây bloat; rollback phải hoàn tác nhiều thay đổi. Chia batch và clear sau mỗi chunk là cách giảm (khi phù hợp nghiệp vụ).'
    },
    {
      q: 'Khi nào clear() thường an toàn?',
      options: [
        'Khi đang trong transaction và cần so == giữa các instance',
        'Sau khi đã flush/commit và không còn code nào cần instance đó',
        'Trước khi flush để nhả bộ nhớ ngay',
        'Khi entity còn lazy collection chưa truy cập'
      ],
      answer: 1,
      explain: 'clear() an toàn khi không còn cần identity/lazy association và đã xử lý xong dữ liệu. clear() trước flush có thể mất thay đổi; còn cần identity/lazy thì clear() làm entity detached.'
    }
  ],
  related: ['jpa-011', 'jpa-020', 'jpa-024'],
  tags: ['persistence context', 'dirty checking', 'snapshot', 'identity map', 'transaction', 'memory']
},
{
  id: 'lesson-jpa-045',
  track: 'jpa',
  order: 45,
  title: 'Optimistic locking và first-level cache: tại sao retry có thể vẫn đọc bản cũ (refresh, clear)',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích vì sau OptimisticLockException, find trong cùng persistence context có thể vẫn trả instance cũ',
    'Phân biệt refresh(entity), clear() và transaction mới/context mới trong việc lấy dữ liệu mới',
    'Biết retry phải nằm ngoài transaction đã rollback-only và phải đánh giá lại nghiệp vụ, không lặp thao tác cũ',
    'Phân biệt isolation level (ảnh hưởng câu SELECT DB) với instance đang nhớ trong persistence context'
  ],
  body: `**Tóm tắt:** Optimistic locking không khóa hàng khi đọc; nó thêm điều kiện version vào câu UPDATE. Nếu ai đó đã ghi trước, câu UPDATE khớp 0 hàng, Hibernate ném OptimisticLockException và transaction bị đánh dấu rollback-only. Phần dễ sai là sau lỗi: entity vẫn nằm trong persistence context, và identity map vẫn trả instance cũ với snapshot cũ. Nếu bạn "đọc lại" mà không refresh/clear hoặc mở transaction mới, bạn vẫn có thể dùng dữ liệu cũ và conflict lặp lại. Bài này nói rõ refresh(), clear() và transaction mới khác nhau thế nào, và khi nào nên dừng retry thay vì thử lại.

### Nhớ lại @Version trong 5 dòng
Entity có @Version thì Hibernate thêm cột version. Khi flush/commit, nó sinh kiểu UPDATE account SET balance = ?, version = ? WHERE id = ? AND version = ?. Nếu version trong DB khớp, 1 hàng dòng và version tăng; nếu không khớp, 0 hàng và OptimisticLockException. Transaction đã từng thực thi UPDATE/nhận 0 hàng thường bị đánh dấu rollback-only: không thể commit tiếp, phải bắt đầu transaction mới để thử lại.

### Persistence context giữ instance cũ
Khi B đọc account version 5, Hibernate tạo/managed entity và đưa vào identity map của session. A ghi xong, DB thành version 6, nhưng identity map của B vẫn trỏ instance cũ (balance cũ, version 5), và snapshot của entity cũng là version 5. Lần sau B gọi find cùng id, Hibernate tra identity map và trả cùng instance đó; mặc định không query DB để lấy version mới. Đây là lý do "đọc lại" có thể không phải đọc lại.

Ngoài ra, OptimisticLockException thường nổ ở flush/commit, không phải ở lời gọi setter. Hibernate có thể đã chạy câu UPDATE và nhận 0 hàng; entity trong RAM vẫn là gì đó do ứng dụng đã sửa. Hibernate không tự overwrite instance đó bằng dữ liệu DB sau conflict. Vì vậy cần cơ chế tải lại trạng thái, hoặc bỏ instance khỏi context và nạp lại.

### refresh(), clear() và transaction mới
- refresh(entity): Hibernate đọc lại row từ DB và ghi đè giá trị/version vào entity managed (thực hiện SELECT, có thể kèm SQL). Entity vẫn managed; nếu row đã bị xóa thì có thể lỗi. Dùng khi bạn muốn cùng context, cùng instance nhưng lấy dữ liệu mới nhất.
- clear(): detach toàn bộ entity trong context, xoá identity map. clear() không tự flush và không tự reload. Entity cũ trở detached; nếu bạn load lại id thì có instance mới (managed) với giá trị DB. Dùng khi bạn không cần instance cũ hoặc muốn tải sạch.
- Transaction mới/EntityManager mới: context mới, load lại từ DB; cách an toàn nhất khi transaction cũ đã rollback-only. Retry phải nằm ngoài biên transaction cũ (bài 020).
- Isolation: READ COMMITTED/REPEATABLE READ điều gì một SELECT DB thấy, không điều gì instance trong persistence context đang giữ. Và ở một số mức isolation, một transaction mới có thể dùng snapshot cũ (PostgreSQL REPEATABLE READ chụp lúc đầu transaction), nên "transaction mới" không tự động đảm bảo thấy version mới nếu DB còn snapshot cũ; cần hiểu DB và thường retry ở mức phù hợp.

~~~flow
title: Retry sau optimistic conflict
dir: TB
read[Đọc entity, version 5] -> a[Ghi A, version 6]
read -> b[B flush, WHERE version 5]
a --> b
b --> fail[0 dòng: OptimisticLockException]
fail --> stale[Dùng instance cũ trong cùng session]
stale --> again[Vẫn version 5: conflict lặp]
fail --> fresh[refresh(entity) hoặc transaction mới]
fresh --> check[Ngữ nghĩa còn valid?]
check -> retry: có
check -> bail: không
retry -> ok[Commit: version 7]
~~~

### Ví dụ đời thực: đóng/hủy đơn hàng
Admin A đóng đơn 1001 (status = CLOSED, version 5). Admin B mở cùng đơn, form hiển thị status = OPEN, version 5, và bấm "hủy" ngay sau đó. B flush với WHERE version 5 nhưng A đã ghi xong → 0 hàng, OptimisticLockException. Nếu B retry trong cùng session mà không refresh, B vẫn thấy version 5 và thử lại, vẫn conflict. Nếu B refresh, B thấy CLOSED và quyết định "đơn đã bị đóng, không thể hủy" → trả thông báo cho B, không ghi. Nếu B refresh mà thấy vẫn OPEN (A sửa field khác), B tính lại và ghi với version mới. Đúng bản chất: retry không phải "làm lại thao tác cũ", mà là "đọc trạng thái mới, đánh giá lại nghiệp vụ, rồi mới quyết định ghi". Nếu business rule phụ thuộc giá trị người dùng đã xem (ví dụ giá), phải trả 409 để người dùng xem lại, không tự ghi đè.

> Senior tip: Conflict là hệ thống làm đúng việc phát hiện xung đột. Retry là quyết định nghiệp vụ và phải giới hạn số lần; nếu trạng thái mới đã làm thao tác cũ không còn hợp lệ, dừng và báo lỗi.

### Trả lời mẫu khi phỏng vấn
Khi optimistic locking gặp conflict, Hibernate ném OptimisticLockException, thường ở flush hoặc commit, và transaction bị rollback-only. Điều dễ sai là nghĩ "đọc lại" là xong: nếu entity vẫn trong persistence context, find trả cùng instance cũ và snapshot cũ. Tôi sẽ mở transaction mới, hoặc refresh entity (hoặc clear rồi load) để lấy version và trạng thái mới, rồi đánh giá lại nghiệp vụ. Nếu trạng thái mới không cho phép thao tác, ví dụ đơn đã bị đóng, tôi trả lỗi hoặc 409 thay vì retry vô ích. Nếu vẫn hợp lệ, tôi ghi lại với version mới và giới hạn số lần thử. Cơ chế isolation không sửa instance đang nhớ trong RAM; và retry phải nằm ngoài transaction đã rollback-only.

### Liên hệ phỏng vấn
1. "Sau OptimisticLockException, tại sao find vẫn trả bản cũ?" — Identity map của session vẫn giữ instance cũ; find không query DB nếu có instance.
2. "refresh() khác clear()/load thế nào?" — refresh đọc lại và ghi đè cùng instance managed; clear detach tất cả rồi phải load lại; transaction mới có context mới.
3. "Isolation level có giải quyết conflict này không?" — Không sửa instance trong RAM; isolation ảnh hưởng câu SELECT DB, và có thể snapshot cũ; retry thường cần transaction mới.
4. "Khi nào không nên retry?" — Khi trạng thái mới làm thao tác cũ không hợp lệ, hoặc tác động ngoài hệ thống không idempotent; báo lỗi/409.`,
  exercises: [
    {
      title: 'VersionedSession: conflict, instance cũ và refresh trước khi retry',
      prompt: 'Viết lớp {{VersionedRow}}, {{ManagedAccount}} và {{VersionSession}} mô phỏng một DB có cột version và một persistence context có identity map.\n\n{{VersionedRow}} có {{id}} (long), {{balance}} (long), {{version}} (long), constructor đặt giá trị. {{ManagedAccount}} có {{id}}, {{balance}}, {{version}} và cờ {{managed}}; constructor đặt giá trị. {{VersionSession}} có map {{rows}} (DB) và map {{managed}} (id → entity managed). {{load(id)}}: nếu id đã có trong {{managed}} thì trả cùng instance; nếu không, lấy row từ {{rows}}, tạo {{ManagedAccount}} managed với version/giá trị row và trả; không có row thì ném {{IllegalArgumentException}}. {{update(acc, expectedVersion, newBalance)}}: nếu {{acc}} không managed thì ném {{IllegalStateException}}; nếu version trong {{rows}} khác {{expectedVersion}} thì trả false và không đổi gì; nếu khớp thì ghi balance mới, version = expectedVersion + 1, cập nhật {{acc}} cho khớp và trả true. {{refresh(acc)}}: đọc lại row từ {{rows}} và ghi đè balance/version của {{acc}}, giữ {{managed}} = true. {{clear()}}: đánh dấu tất cả entity managed là detached ({{managed}} = false) và xoá map {{managed}}; không tự ghi DB.\n\nKịch bản kiểm tra: đọc id 1 (100/5); một transaction khác ghi id 1 thành 70/6; update với version 5 phải false và không đổi DB; instance vẫn phải là 100/5; retry với version 5 vẫn false; refresh phải đưa instance về 70/6; update với version 6 và balance 30 phải true; DB và instance phải là 30/7. Sau đó load id 2 (40/4), sửa balance, clear(), kiểm tra instance cũ detached, DB vẫn 40/4, và load lại trả instance mới với 40/4.',
      starter: 'class VersionedRow {\n    final long id;\n    long balance;\n    long version;\n\n    VersionedRow(long id, long balance, long version) {\n        this.id = id;\n        this.balance = balance;\n        this.version = version;\n    }\n}\n\nclass ManagedAccount {\n    final long id;\n    long balance;\n    long version;\n    boolean managed;\n\n    ManagedAccount(long id, long balance, long version, boolean managed) {\n        this.id = id;\n        this.balance = balance;\n        this.version = version;\n        this.managed = managed;\n    }\n}\n\nclass VersionSession {\n    private final Map<Long, VersionedRow> rows;\n    private final Map<Long, ManagedAccount> managed = new HashMap<>();\n\n    VersionSession(Map<Long, VersionedRow> rows) {\n        this.rows = rows;\n    }\n\n    ManagedAccount load(long id) {\n        throw new UnsupportedOperationException("TODO");\n    }\n\n    boolean update(ManagedAccount acc, long expectedVersion, long newBalance) {\n        throw new UnsupportedOperationException("TODO");\n    }\n\n    void refresh(ManagedAccount acc) {\n        throw new UnsupportedOperationException("TODO");\n    }\n\n    void clear() {\n        throw new UnsupportedOperationException("TODO");\n    }\n}',
      tests: 'public class Main {\n    static int passed = 0, total = 0;\n    static void check(String name, boolean ok, String detail) {\n        total++;\n        if (ok) { passed++; System.out.println("PASS " + name); }\n        else System.out.println("FAIL " + name + ": " + detail);\n    }\n    public static void main(String[] args) {\n        Map<Long, VersionedRow> db = new HashMap<>();\n        db.put(1L, new VersionedRow(1, 100, 5));\n        db.put(2L, new VersionedRow(2, 40, 4));\n        VersionSession s = new VersionSession(db);\n\n        ManagedAccount a = s.load(1);\n        check("first read is 100/5", a.balance == 100 && a.version == 5, a.balance + "/" + a.version);\n        check("identity map returns same instance", s.load(1) == a, "không cùng instance");\n\n        db.get(1L).balance = 70;\n        db.get(1L).version = 6;\n\n        check("conflict with old version", !s.update(a, 5, 60), "phải xung đột với version 5");\n        check("conflict does not change DB", db.get(1L).balance == 70 && db.get(1L).version == 6, "DB bị đổi: " + db.get(1L).balance + "/" + db.get(1L).version);\n        check("managed instance still stale", a.balance == 100 && a.version == 5, "instance đã được cập nhật: " + a.balance + "/" + a.version);\n        check("naive retry with stale version still conflicts", !s.update(a, 5, 60), "vẫn phải xung đột nếu không refresh");\n\n        s.refresh(a);\n        check("refresh reads 70/6", a.balance == 70 && a.version == 6, "sau refresh: " + a.balance + "/" + a.version);\n        check("retry after refresh succeeds", s.update(a, 6, 30), "ghi với version 6 phải thành công");\n        check("final row is 30/7", db.get(1L).balance == 30 && db.get(1L).version == 7, "DB: " + db.get(1L).balance + "/" + db.get(1L).version);\n        check("managed instance matches row", a.balance == 30 && a.version == 7, "instance: " + a.balance + "/" + a.version);\n\n        ManagedAccount old2 = s.load(2);\n        old2.balance = 999;\n        s.clear();\n        check("clear detaches old instance", !old2.managed, "entity vẫn managed sau clear");\n        check("clear does not flush", db.get(2L).balance == 40, "clear đã tự ghi DB");\n        ManagedAccount fresh2 = s.load(2);\n        check("load after clear returns new instance", fresh2 != old2, "vẫn là instance cũ");\n        check("fresh sees DB value", fresh2.balance == 40 && fresh2.version == 4, "fresh: " + fresh2.balance + "/" + fresh2.version);\n        check("fresh is managed", fresh2.managed, "entity mới không managed");\n\n        System.out.println("RESULT " + passed + "/" + total);\n    }\n}',
      reference: 'class VersionedRow {\n    final long id;\n    long balance;\n    long version;\n\n    VersionedRow(long id, long balance, long version) {\n        this.id = id;\n        this.balance = balance;\n        this.version = version;\n    }\n}\n\nclass ManagedAccount {\n    final long id;\n    long balance;\n    long version;\n    boolean managed;\n\n    ManagedAccount(long id, long balance, long version, boolean managed) {\n        this.id = id;\n        this.balance = balance;\n        this.version = version;\n        this.managed = managed;\n    }\n}\n\nclass VersionSession {\n    private final Map<Long, VersionedRow> rows;\n    private final Map<Long, ManagedAccount> managed = new HashMap<>();\n\n    VersionSession(Map<Long, VersionedRow> rows) {\n        this.rows = rows;\n    }\n\n    ManagedAccount load(long id) {\n        ManagedAccount m = managed.get(id);\n        if (m != null) return m;\n        VersionedRow r = rows.get(id);\n        if (r == null) throw new IllegalArgumentException("not found: " + id);\n        ManagedAccount loaded = new ManagedAccount(r.id, r.balance, r.version, true);\n        managed.put(id, loaded);\n        return loaded;\n    }\n\n    boolean update(ManagedAccount acc, long expectedVersion, long newBalance) {\n        if (!acc.managed) throw new IllegalStateException("detached entity");\n        VersionedRow r = rows.get(acc.id);\n        if (r == null) throw new IllegalArgumentException("not found: " + acc.id);\n        if (r.version != expectedVersion) return false;\n        r.balance = newBalance;\n        r.version = expectedVersion + 1;\n        acc.balance = newBalance;\n        acc.version = r.version;\n        return true;\n    }\n\n    void refresh(ManagedAccount acc) {\n        VersionedRow r = rows.get(acc.id);\n        if (r == null) throw new IllegalArgumentException("not found: " + acc.id);\n        acc.balance = r.balance;\n        acc.version = r.version;\n        acc.managed = true;\n    }\n\n    void clear() {\n        for (ManagedAccount m : managed.values()) m.managed = false;\n        managed.clear();\n    }\n}',
      hints: [
        '{{load}} phải tra {{managed}} trước; có thì return instance cũ, không query row. Không có thì tạo ManagedAccount từ row và nhét vào {{managed}}. Đây là lý do conflict vẫn thấy instance cũ.',
        '{{update}} chỉ ghi khi row.version == expectedVersion; nếu không khớp trả false mà không sửa row hay instance. Sau khi ghi, cập nhật cả row và instance (version mới).',
        '{{refresh}} đọc lại row và ghi đè balance/version của instance, giữ managed. {{clear}} detach instance rồi xoá map; nó không ghi DB. Muốn retry thành công phải refresh trước hoặc mở session/transaction mới.'
      ],
      explain: 'Bài tập này làm rõ điểm dễ sai nhất của optimistic locking: conflict xảy ra ở tầng DB, nhưng instance trong RAM không tự cập nhật. Nếu bạn retry với version cũ, câu UPDATE vẫn khớp 0 hàng; nếu bạn refresh, instance nhận version mới và trạng thái DB, lúc mới đánh giá lại nghiệp vụ được.\n\nLỗi hay gặp: (1) retry ngay trong transaction đã rollback-only; Hibernate/Spring không cho commit tiếp, cần transaction mới; (2) gọi find và tưởng đã đọc lại, trong khi identity map trả instance cũ; (3) clear rồi vẫn dùng instance cũ, nó detached và update có thể lỗi hoặc không ghi; (4) sau refresh mà vẫn thao tác trên dữ liệu đã đọc từ form cũ (giá/ngữ nghĩa), ghi đè thay đổi của người khác; (5) không giới hạn số lần retry, dẫn tới conflict lặp khi hàng nóng.\n\nTrong Spring, refresh cần session/transaction còn hiệu lực; sau rollback-only, retry thường phải ở bean ngoài cùng transaction (bài 020). Và retry chỉ đúng khi thao tác áp dụng lại ý định (delta) trên trạng thái mới; nếu ý định phụ thuộc giá trị người dùng đã xem, trả 409 để họ xem lại.'
    }
  ],
  check: [
    {
      q: 'Sau OptimisticLockException, nếu gọi find cùng id trong cùng persistence context mà không refresh/clear, điều gì thường xảy ra?',
      options: [
        'Trả instance managed cũ với giá trị/version cũ, không query DB',
        'Tự động nạp lại DB và trả bản mới',
        'Ném OptimisticLockException lần hai',
        'Trả null vì entity đã bị xóa khỏi context'
      ],
      answer: 0,
      explain: 'Identity map vẫn giữ instance managed cũ; find tra map trước và trả nó. Bạn cần refresh(entity), clear rồi load, hoặc transaction/context mới để nhận dữ liệu mới.'
    },
    {
      q: 'refresh(entity) làm gì?',
      options: [
        'Detach entity khỏi context',
        'Đọc lại row từ DB và ghi đè giá trị/version vào entity managed',
        'Tự commit transaction hiện tại',
        'Xoá identity map và nạp lại toàn bộ context'
      ],
      answer: 1,
      explain: 'refresh thực hiện đọc lại và cập nhật state/version của entity managed, giữ nó managed. clear() thì detach tất cả và không tự reload.'
    },
    {
      q: 'clear() trong persistence context có tự flush hoặc tự reload không?',
      options: [
        'Tự flush, không tự reload',
        'Không tự flush, không tự reload; entity cũ detached và phải load lại',
        'Tự reload và commit',
        'Tự rollback và xoá DB'
      ],
      answer: 1,
      explain: 'clear() detach toàn bộ và xoá identity map; nó không flush, không commit, không reload. Entity cũ trở detached; load lại id sẽ tạo instance mới với giá trị DB.'
    },
    {
      q: 'Transaction đã nhận OptimisticLockException và bị rollback-only có thể retry trong cùng transaction không?',
      options: [
        'Được, miễn là gọi refresh trước',
        'Không; cần bắt đầu transaction mới (hoặc context mới)',
        'Được, vì OptimisticLockException không làm rollback transaction',
        'Được, nhưng phải tăng version thủ công'
      ],
      answer: 1,
      explain: 'Hibernate đánh dấu transaction rollback-only sau conflict; commit tiếp sẽ lỗi. Retry phải nằm ngoài transaction cũ, thường ở bean/transaction mới.'
    }
  ],
  related: ['jpa-011', 'jpa-020', 'jpa-024'],
  tags: ['optimistic locking', '@Version', 'first-level cache', 'persistence context', 'refresh', 'retry']
},
{
  id: 'lesson-jpa-046',
  track: 'jpa',
  order: 46,
  title: 'equals/hashCode của entity: persistence context bảo đảm identity tới đâu, id sinh tự động và proxy',
  level: 'mid',
  minutes: 30,
  goals: [
    'Giải thích persistence context bảo đảm "một id, một instance" chỉ trong một Session, và vì sao ra ngoài đó phải dựa vào equals/hashCode',
    'Chỉ ra vì sao hashCode theo id sinh tự động làm entity biến mất khỏi HashSet sau persist, và vì sao Lombok @Data trên entity nguy hiểm',
    'Viết equals/hashCode an toàn: so getId() khi khác null, instanceof và getter để chịu được proxy, hashCode hằng theo class',
    'Biết cái giá của UUID tự gán: Spring Data save() chạy merge (thêm SELECT) và cách tránh bằng @Version kiểu wrapper hoặc Persistable'
  ],
  body: `**Tóm tắt:** Trong **một** persistence context, Hibernate bảo đảm mỗi hàng (mỗi id) chỉ có **một instance**, nên {{==}} là đủ. Ra khỏi context đó (entity detached, gộp kết quả từ nhiều transaction, cache tự viết), Java chỉ còn dựa vào {{equals}}/{{hashCode}}. Cách an toàn khi id do database hoặc sequence sinh: {{equals}} so {{getId()}} khi id khác null, dùng {{instanceof}} và getter; {{hashCode}} trả hằng số theo class, để giá trị không đổi khi id được gán lúc {{persist}} và khi tham số là proxy. Nếu tự gán UUID trong constructor để có id sớm, nhớ rằng Spring Data {{save()}} sẽ coi entity là "đã có" và chạy {{merge}}: thêm một SELECT trước mỗi INSERT.

### Hai kiểu "bằng nhau" trong Java
- {{a == b}}: cùng một object trong heap.
- {{a.equals(b)}}: bằng nhau theo định nghĩa của class. Mặc định {{Object.equals}} chính là {{==}}.
- {{HashSet}}/{{HashMap}} dùng {{hashCode()}} để chọn bucket, rồi mới gọi {{equals}} trong bucket đó. Hợp đồng: hai object equals nhau phải cùng hashCode; và hashCode không được đổi trong lúc object đang nằm trong một hash collection, nếu không collection sẽ tìm ở bucket sai.

Với entity, "bằng nhau" về nghiệp vụ nghĩa là **cùng một hàng trong bảng**, tức cùng primary key. Vấn đề là primary key không phải lúc nào cũng có, và object trong RAM không phải lúc nào cũng là object thật.

### Persistence context bảo đảm gì, và chỉ tới đâu
Persistence context (Session của Hibernate) giữ một **identity map**: map từ (kiểu entity, id) tới instance. Mọi đường đọc trong cùng context đều đi qua map này:

~~~java
// Cùng một EntityManager (một transaction)
Product a = em.find(Product.class, 7L);
Product b = em.find(Product.class, 7L);            // lấy từ identity map, không SELECT lại
Product c = em.createQuery("select p from Product p where p.id = 7", Product.class)
              .getSingleResult();                  // có SELECT, nhưng hàng id 7 được map về instance cũ
// a == b && b == c  -> true: một id, một instance
~~~

Vì vậy bên trong một transaction, kể cả không override {{equals}}, một {{Set<Product>}} vẫn đúng. Bảo đảm này **dừng lại ở biên context**:

| Tình huống | == | equals mặc định | equals theo id |
|---|---|---|---|
| Hai lần find cùng id, cùng context | true | true | true |
| Cùng id, tải ở hai transaction khác nhau | false | false | true |
| Entity detached đem merge (merge trả instance managed khác) | false | false | true |
| Hai entity mới chưa persist, cùng dữ liệu | false | false | false (đúng: hai hàng khác nhau) |

Trường hợp thứ hai rất hay gặp: một service gom kết quả của hai lần gọi {{@Transactional}} vào {{Set}}, một cache trong RAM giữ entity qua nhiều request, hoặc so entity trong session với object map ngược từ DTO. Khi đó {{contains}} trả false và {{Set}} chứa trùng.

### Bẫy 1: hashCode theo id do database sinh
Nhiều người viết {{Objects.hash(id)}}. Vấn đề nằm ở thời điểm id xuất hiện: với {{@GeneratedValue}}, id là {{null}} cho tới khi {{persist}}. Với {{SEQUENCE}}, Hibernate lấy giá trị từ sequence (hoặc từ pool đã cấp trước) ngay lúc persist; với {{IDENTITY}}, Hibernate phải chạy INSERT ngay lúc persist để database trả id. Dù kiểu nào, id **đổi từ null sang có giá trị** trong khi object có thể đang nằm trong một {{HashSet}}:

~~~java
Order order = new Order();
OrderLine line = new OrderLine("SKU-1");
order.getLines().add(line);      // lines là Set: hashCode tính khi id = null, vào bucket A
em.persist(order);               // cascade PERSIST: line.id = 101, hashCode mới trỏ bucket B
order.getLines().contains(line); // false: HashSet tìm ở bucket B, phần tử nằm ở bucket A
order.getLines().remove(line);   // false: orphanRemoval không có gì để xoá, không có DELETE
~~~

~~~seq
title: Dòng đơn hàng biến mất khỏi HashSet
actors: Code | HashSet | Session
Code -> HashSet: add(line), id null, vào bucket A
Code -> Session: persist(order), cascade sang line
Session -> Session: gán line.id = 101 từ sequence
Code -> HashSet: remove(line), hashCode mới trỏ bucket B
HashSet --> Code: false, không tìm thấy
note Code..Session: orphanRemoval không có gì để xoá, không có DELETE
~~~

Hệ quả: người dùng bấm "xoá dòng", code chạy không lỗi, nhưng không có câu DELETE nào. Lỗi chỉ xuất hiện với dòng vừa thêm trong cùng transaction, nên test đọc dữ liệu có sẵn từ DB thường không bắt được.

Lombok {{@Data}} hoặc {{@EqualsAndHashCode}} để mặc định còn tệ hơn: nó dùng **mọi field**. Đổi {{quantity}} của dòng đang nằm trong Set là đổi hashCode; field là association lazy thì mỗi lần so sánh có thể kích hoạt tải dữ liệu hoặc ném {{LazyInitializationException}}; quan hệ hai chiều (Order chứa lines, line trỏ về order) làm hashCode gọi qua lại tới {{StackOverflowError}}.

### Bẫy 2: proxy của Hibernate
{{em.getReference(OrderLine.class, 7L)}}, hoặc một association {{@ManyToOne(fetch = FetchType.LAZY)}}, trả về **proxy**: một subclass sinh lúc runtime (Hibernate 6 dùng ByteBuddy), chỉ biết id, dữ liệu thật được tải khi cần. Hai điều cần nhớ:
- Lớp của proxy không phải {{OrderLine}} mà là một subclass, nên {{getClass() != o.getClass()}} trả true và equals trả false dù cùng id.
- Field bên trong object proxy để trống. Đọc thẳng {{other.id}} trên proxy nhận {{null}}; gọi {{other.getId()}} thì proxy trả id nó đang giữ mà **không** chạy SELECT.

Khi entity có override {{equals}}/{{hashCode}}, Hibernate chuyển lời gọi equals/hashCode trên proxy sang object thật (khởi tạo proxy nếu chưa). Chỗ nguy hiểm là khi proxy nằm ở **tham số** {{o}}: code của bạn tự đọc field của nó.

### Công thức an toàn khi id do database sinh
~~~java
@Entity
public class OrderLine {
    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE)
    private Long id;
    private String sku;

    public Long getId() { return id; }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;                          // cùng instance
        if (!(o instanceof OrderLine other)) return false;   // instanceof: proxy là subclass nên vẫn qua
        Long myId = getId();                                 // dùng getter cho cả hai phía
        return myId != null && myId.equals(other.getId());   // entity mới chỉ bằng chính nó
    }

    @Override
    public int hashCode() {
        return OrderLine.class.hashCode();   // hằng số: không đổi khi id được gán hay khi sku đổi
    }
}
~~~

Vì sao hashCode hằng số vẫn đúng hợp đồng: hai object equals nhau chắc chắn cùng hashCode (mọi object cùng class đều cùng giá trị). Cái giá là mọi phần tử rơi vào cùng bucket, {{contains}} trên Set thành O(n). Với collection vài chục tới vài trăm phần tử thì không đáng kể; collection hàng chục nghìn phần tử vốn không nên map thành association mà nên truy vấn có phân trang.

### Các lựa chọn khác và khi nào dùng
| Cách | Ưu điểm | Nhược điểm |
|---|---|---|
| Không override (identity của Object) | Đơn giản, đúng trong một context | Sai khi trộn instance từ nhiều context hoặc detached |
| Id sinh tự động + hashCode hằng | Đúng trước và sau persist, chịu được proxy | hashCode không phân tán |
| Natural key bất biến (sku, email; Hibernate có {{@NaturalId}}) | hashCode phân tán tốt, so được cả trước khi có id | Cần key thật sự duy nhất và **không bao giờ đổi** |
| UUID gán trong constructor | Id ổn định từ lúc new | Spring Data save() chạy merge (thêm SELECT); UUID v4 ngẫu nhiên làm index B-tree phân mảnh |
| Lombok @Data hoặc @EqualsAndHashCode mặc định | Viết nhanh | Đổi field là đổi hashCode, chạm lazy association, đệ quy với quan hệ hai chiều |

### Cái giá của UUID tự gán: save() chạy merge
{{SimpleJpaRepository.save(entity)}} của Spring Data JPA làm đúng một việc: nếu entity "mới" thì {{em.persist}}, nếu không thì {{em.merge}}. Quy tắc "mới" mặc định:
1. Entity implement {{Persistable}}: dùng {{isNew()}} của nó.
2. Có thuộc tính {{@Version}} kiểu wrapper ({{Long}}, {{Integer}}): mới khi version là {{null}}.
3. Còn lại: mới khi id là {{null}} (id kiểu nguyên thuỷ thì so với 0).

Entity có UUID gán sẵn, không version, không Persistable rơi vào quy tắc 3 và bị coi là "đã có". {{merge}} với entity chưa nằm trong persistence context phải SELECT theo id trước, không thấy hàng mới INSERT. Import 50.000 bản ghi thành 100.000 câu SQL. Hai cách sửa: thêm {{@Version private Long version;}} (null khi mới, Hibernate đặt giá trị đầu khi persist), hoặc implement {{Persistable}} với một cờ {{@Transient}} được đặt về false trong {{@PrePersist}} và {{@PostLoad}}.

Lưu ý phiên bản: "không thấy hàng thì INSERT" chỉ còn đúng cho entity **không** có id sinh tự động và **không** có {{@Version}} kiểu wrapper (đúng trường hợp UUID tự gán ở trên). Từ Hibernate 6.6 (Spring Boot 3.4 trở lên, và Hibernate 7 trong Spring Boot 4.x), merge một entity chắc chắn là detached (id sinh tự động đã có giá trị, hoặc version khác null) mà không thấy hàng sẽ ném {{OptimisticLockException}} thay vì INSERT, vì hàng đó có thể đã bị transaction khác xoá. Code cũ tự set id cho entity {{@GeneratedValue}} rồi gọi {{save()}} để "chèn với id cho trước" sẽ bắt đầu lỗi sau khi nâng cấp.

### Ví dụ đời thực
Công ty hư cấu Bếp Mây (giao đồ ăn) nhận khoảng 1.200 phản hồi mỗi tuần "xoá món khỏi giỏ nhưng món vẫn còn". Entity {{CartItem}} dùng Lombok {{@Data}}, {{Cart.items}} là {{Set}} với {{orphanRemoval = true}}. Điều tra: log SQL không có câu DELETE nào cho các lần xoá đó; tái hiện được khi người dùng đổi số lượng rồi xoá trong cùng một request (cùng persistence context), vì {{quantity}} nằm trong hashCode nên {{remove}} trả false. Sửa: bỏ {{@Data}}, viết equals/hashCode theo công thức trên, thêm test "thêm, persist, đổi số lượng, xoá", và đặt file {{lombok.config}} trong package entity với {{lombok.data.flagUsage = error}} để build báo lỗi khi ai đó thêm lại {{@Data}}. (ArchUnit không làm được việc này: annotation của Lombok chỉ tồn tại ở mức source, không còn trong bytecode.) Tuần sau đó phản hồi về lỗi này về 0. Cùng đợt, job import thực đơn dùng UUID tự gán chạy 95 giây với 100.000 câu SQL; thêm {{@Version Long}} còn 50.000 câu và 41 giây.

### Lỗi hay gặp
- Dùng {{getClass()}} và đọc field trực tiếp ({{other.id}}) trong equals: sai khi tham số là proxy.
- Đưa field có thể đổi (tên, số lượng, trạng thái) vào hashCode.
- Coi hai entity mới (id null) là bằng nhau: Set gộp hai dòng khác nhau thành một, dữ liệu bị mất.
- Gọi getter của association trong equals: mỗi lần so sánh có thể chạy SELECT.

### Trả lời mẫu khi phỏng vấn
"Trong một persistence context, Hibernate có identity map nên một id chỉ có một instance, so sánh bằng == là đủ. Vấn đề xuất hiện khi trộn entity từ nhiều context, entity detached, hoặc khi entity nằm trong HashSet lúc id còn null. Với id do sequence sinh, tôi viết equals so getId() khi id khác null, dùng instanceof và getter để chịu được proxy của Hibernate, còn hashCode trả hằng số theo class, nên giá trị không đổi khi persist gán id. Nếu entity có natural key bất biến như mã SKU, tôi dùng nó cho cả equals và hashCode. Tôi không dùng Lombok @Data trên entity vì nó đưa mọi field, kể cả association lazy và field có thể đổi, vào hashCode. Nếu team muốn tự gán UUID để có id sớm, tôi nhắc rằng Spring Data save() sẽ chạy merge và thêm một SELECT trước mỗi INSERT, nên cần thêm @Version kiểu wrapper hoặc implement Persistable."

> Senior tip: Viết một test cố định cho mọi entity nằm trong collection: thêm vào Set khi chưa có id, persist và flush, rồi kiểm tra contains/remove, so với instance tải ở context khác và với getReference. Test này chạy vài mili giây nhưng bắt được cả ba bẫy: hashCode đổi theo id, proxy, và Lombok.

### Liên hệ phỏng vấn
1. "Entity JPA nên viết equals/hashCode thế nào?" — id khác null + instanceof + getter, hashCode hằng; hoặc natural key bất biến. Nêu lý do: id được gán lúc persist, proxy là subclass.
2. "Persistence context bảo đảm identity tới đâu?" — Trong một Session/EntityManager: một id, một instance. Ra ngoài đó phải dựa vào equals.
3. "Vì sao không dùng @Data cho entity?" — Mọi field vào hashCode, kích hoạt lazy loading, đệ quy với quan hệ hai chiều.
4. "save() khác persist thế nào khi id tự gán?" — isNew trả false nên chạy merge: SELECT trước INSERT; sửa bằng @Version kiểu wrapper hoặc Persistable.`,
  exercises: [
    {
      title: 'OrderLine.equals/hashCode: sống sót qua persist và proxy',
      prompt: `Cài {{equals}} và {{hashCode}} cho entity {{OrderLine}} (id kiểu {{Long}}, null cho tới khi persist). Hạ tầng có sẵn, **không cần sửa**:
- {{MiniSession.persist(line)}} gán id từ sequence (100, 101...) nếu id còn null, giống {{@GeneratedValue(strategy = SEQUENCE)}}.
- {{OrderLine.loaded(id, sku)}} tạo instance như khi Hibernate tải một hàng; gọi hai lần là hai instance khác nhau (như hai context).
- {{OrderLineProxy}} mô phỏng proxy của Hibernate: là subclass của {{OrderLine}}, field kế thừa để trống, {{getId()}} trả id mà không tải; các method khác (kể cả equals/hashCode) chuyển sang object thật, lần đầu thì phải khởi tạo proxy (giả lập một SELECT, tăng {{loads}}).

Yêu cầu:
1. Một entity luôn bằng chính nó, kể cả khi chưa có id.
2. Hai entity mới (id null) không bằng nhau.
3. Cùng id thì bằng nhau và cùng hashCode, kể cả khi một bên là proxy, theo cả hai chiều.
4. hashCode không đổi khi id được gán lúc persist và khi sku đổi.
5. {{real.equals(proxy)}} không được khởi tạo proxy ({{loads}} vẫn là 0).`,
      starter: "// ===== Hạ tầng mô phỏng: KHÔNG cần sửa =====\nclass MiniSession {\n    private long nextId = 100;                 // giả lập sequence: persist lấy giá trị kế tiếp\n\n    void persist(OrderLine line) {\n        if (line.getId() == null) line.assignId(nextId++);   // id được gán ngay lúc persist\n    }\n}\n\n// Giả lập proxy của Hibernate: là subclass của OrderLine, field kế thừa để trống,\n// chỉ giữ id; dữ liệu thật nằm ở target, được tải (SELECT) khi cần.\nclass OrderLineProxy extends OrderLine {\n    private final Long proxyId;\n    private final Supplier<OrderLine> loader;\n    private OrderLine target;\n    int loads;                                  // số lần proxy phải chạy SELECT để khởi tạo\n\n    OrderLineProxy(Long id, Supplier<OrderLine> loader) {\n        super(null);\n        this.proxyId = id;\n        this.loader = loader;\n    }\n\n    private OrderLine target() {\n        if (target == null) { target = loader.get(); loads++; }\n        return target;\n    }\n\n    @Override public Long getId() { return proxyId; }                // getId() không khởi tạo proxy\n    @Override public String getSku() { return target().getSku(); }\n    @Override public void setSku(String sku) { target().setSku(sku); }\n    // Entity có override equals/hashCode thì Hibernate chuyển lời gọi sang object thật\n    @Override public boolean equals(Object o) { return target().equals(o); }\n    @Override public int hashCode() { return target().hashCode(); }\n}\n\n// ===== Phần của bạn: viết equals và hashCode =====\nclass OrderLine {\n    private Long id;          // null cho tới khi persist\n    private String sku;\n\n    OrderLine(String sku) { this.sku = sku; }\n\n    static OrderLine loaded(long id, String sku) {   // giống khi Hibernate tải một hàng từ DB\n        OrderLine l = new OrderLine(sku);\n        l.id = id;\n        return l;\n    }\n\n    public Long getId() { return id; }\n    public String getSku() { return sku; }\n    public void setSku(String sku) { this.sku = sku; }\n    void assignId(long id) { this.id = id; }\n\n    @Override\n    public boolean equals(Object o) {\n        // TODO: cùng instance -> true; dùng instanceof (proxy là subclass);\n        // so getId() của cả hai phía; entity chưa có id chỉ bằng chính nó\n        throw new UnsupportedOperationException(\"TODO\");\n    }\n\n    @Override\n    public int hashCode() {\n        // TODO: giá trị không được đổi khi id được gán lúc persist, cũng không đổi khi sku đổi\n        throw new UnsupportedOperationException(\"TODO\");\n    }\n}\n",
      tests: "public class Main {\n    static int passed = 0, total = 0;\n\n    static void check(String name, BooleanSupplier body, String detail) {\n        total++;\n        boolean ok;\n        String why = detail;\n        try {\n            ok = body.getAsBoolean();\n        } catch (RuntimeException e) {\n            ok = false;\n            why = e.getClass().getSimpleName() + \" \" + e.getMessage();\n        }\n        if (ok) { passed++; System.out.println(\"PASS \" + name); }\n        else System.out.println(\"FAIL \" + name + \": \" + why);\n    }\n\n    public static void main(String[] args) {\n        check(\"reflexive_new_entity\", () -> {\n            OrderLine l = new OrderLine(\"SKU-1\");\n            return l.equals(l);\n        }, \"entity mới (id null) phải bằng chính nó\");\n\n        check(\"set_contains_after_persist\", () -> {\n            MiniSession s = new MiniSession();\n            Set<OrderLine> lines = new HashSet<>();\n            OrderLine l = new OrderLine(\"SKU-1\");\n            lines.add(l);                       // thêm khi id còn null\n            s.persist(l);                       // id được gán = 100\n            return l.getId() == 100L && lines.contains(l) && lines.remove(l) && lines.isEmpty();\n        }, \"sau persist, HashSet phải vẫn tìm thấy và xoá được dòng (hashCode không được đổi theo id)\");\n\n        check(\"two_new_lines_distinct\", () -> {\n            Set<OrderLine> lines = new HashSet<>();\n            OrderLine a = new OrderLine(\"SKU-1\");\n            OrderLine b = new OrderLine(\"SKU-1\");\n            lines.add(a);\n            lines.add(b);\n            return !a.equals(b) && lines.size() == 2;\n        }, \"hai entity mới cùng sku là hai dòng khác nhau, không được gộp\");\n\n        check(\"same_id_two_contexts_equal\", () -> {\n            OrderLine a = OrderLine.loaded(7, \"SKU-7\");   // tải ở context 1\n            OrderLine b = OrderLine.loaded(7, \"SKU-7\");   // tải ở context 2\n            Set<OrderLine> set = new HashSet<>(List.of(a));\n            set.add(b);\n            return a != b && a.equals(b) && b.equals(a) && a.hashCode() == b.hashCode() && set.size() == 1;\n        }, \"hai instance cùng id (từ hai context) phải bằng nhau và cùng hashCode\");\n\n        check(\"different_id_or_type_not_equal\", () -> {\n            OrderLine a = OrderLine.loaded(7, \"SKU-7\");\n            OrderLine b = OrderLine.loaded(8, \"SKU-7\");\n            return !a.equals(b) && !a.equals(null) && !a.equals(\"7\");\n        }, \"khác id, null hoặc khác kiểu thì không bằng\");\n\n        check(\"hash_stable_when_sku_changes\", () -> {\n            Set<OrderLine> lines = new HashSet<>();\n            OrderLine l = OrderLine.loaded(9, \"SKU-9\");\n            lines.add(l);\n            l.setSku(\"SKU-99\");\n            return lines.contains(l) && lines.remove(l);\n        }, \"đổi sku sau khi thêm vào Set không được làm mất phần tử\");\n\n        check(\"proxy_equals_real_both_ways\", () -> {\n            OrderLine real = OrderLine.loaded(7, \"SKU-7\");\n            OrderLineProxy proxy = new OrderLineProxy(7L, () -> OrderLine.loaded(7, \"SKU-7\"));\n            return real.equals(proxy) && proxy.equals(real) && real.hashCode() == proxy.hashCode();\n        }, \"proxy và entity thật cùng id phải bằng nhau theo cả hai chiều, cùng hashCode\");\n\n        check(\"equals_does_not_load_proxy\", () -> {\n            OrderLine real = OrderLine.loaded(7, \"SKU-7\");\n            OrderLineProxy proxy = new OrderLineProxy(7L, () -> OrderLine.loaded(7, \"SKU-7\"));\n            boolean eq = real.equals(proxy);\n            return eq && proxy.loads == 0;\n        }, \"real.equals(proxy) phải bằng true mà không khởi tạo proxy (chỉ cần getId())\");\n\n        System.out.println(\"RESULT \" + passed + \"/\" + total);\n    }\n}\n",
      reference: "// ===== Hạ tầng mô phỏng: KHÔNG cần sửa =====\nclass MiniSession {\n    private long nextId = 100;                 // giả lập sequence: persist lấy giá trị kế tiếp\n\n    void persist(OrderLine line) {\n        if (line.getId() == null) line.assignId(nextId++);   // id được gán ngay lúc persist\n    }\n}\n\n// Giả lập proxy của Hibernate: là subclass của OrderLine, field kế thừa để trống,\n// chỉ giữ id; dữ liệu thật nằm ở target, được tải (SELECT) khi cần.\nclass OrderLineProxy extends OrderLine {\n    private final Long proxyId;\n    private final Supplier<OrderLine> loader;\n    private OrderLine target;\n    int loads;                                  // số lần proxy phải chạy SELECT để khởi tạo\n\n    OrderLineProxy(Long id, Supplier<OrderLine> loader) {\n        super(null);\n        this.proxyId = id;\n        this.loader = loader;\n    }\n\n    private OrderLine target() {\n        if (target == null) { target = loader.get(); loads++; }\n        return target;\n    }\n\n    @Override public Long getId() { return proxyId; }                // getId() không khởi tạo proxy\n    @Override public String getSku() { return target().getSku(); }\n    @Override public void setSku(String sku) { target().setSku(sku); }\n    // Entity có override equals/hashCode thì Hibernate chuyển lời gọi sang object thật\n    @Override public boolean equals(Object o) { return target().equals(o); }\n    @Override public int hashCode() { return target().hashCode(); }\n}\n\n// ===== Phần của bạn: viết equals và hashCode =====\nclass OrderLine {\n    private Long id;          // null cho tới khi persist\n    private String sku;\n\n    OrderLine(String sku) { this.sku = sku; }\n\n    static OrderLine loaded(long id, String sku) {   // giống khi Hibernate tải một hàng từ DB\n        OrderLine l = new OrderLine(sku);\n        l.id = id;\n        return l;\n    }\n\n    public Long getId() { return id; }\n    public String getSku() { return sku; }\n    public void setSku(String sku) { this.sku = sku; }\n    void assignId(long id) { this.id = id; }\n\n    @Override\n    public boolean equals(Object o) {\n        if (this == o) return true;                          // cùng instance: luôn bằng\n        if (!(o instanceof OrderLine)) return false;         // instanceof: proxy (subclass) vẫn qua\n        OrderLine other = (OrderLine) o;\n        Long myId = getId();                                 // getter, không đọc field trực tiếp\n        return myId != null && myId.equals(other.getId());   // entity mới (id null) chỉ bằng chính nó\n    }\n\n    @Override\n    public int hashCode() {\n        return OrderLine.class.hashCode();   // hằng số theo class: không đổi khi id được gán hay sku đổi\n    }\n}\n",
      hints: [
        'Dùng {{instanceof}} thay cho {{getClass()}}: proxy là subclass nên {{getClass()}} khác nhau dù cùng id.',
        'Luôn gọi {{getId()}} (của {{this}} và của tham số), đừng đọc field {{id}} trực tiếp: field của proxy là null.',
        'hashCode không được phụ thuộc id hay sku; trả một hằng số theo class, ví dụ {{OrderLine.class.hashCode()}}.'
      ],
      explain: `**Tóm tắt lời giải:** {{equals}} trả true khi cùng instance, hoặc cùng kiểu (instanceof) và cùng {{getId()}} khác null; {{hashCode}} là hằng số theo class.

- Test {{set_contains_after_persist}} bắt lỗi {{Objects.hash(id)}}: hashCode tính lúc id null khác hashCode sau khi persist gán 100, HashSet tìm sai bucket.
- Test {{two_new_lines_distinct}} bắt lỗi {{Objects.equals(id, other.id)}}: hai id null bị coi là bằng nhau, Set gộp hai dòng thành một.
- Test {{proxy_equals_real_both_ways}} và {{equals_does_not_load_proxy}} bắt lỗi đọc {{other.id}} hoặc so {{getClass()}}: field của proxy là null, lớp của proxy là subclass. Gọi {{other.getId()}} vừa đúng vừa không chạy SELECT.
- Vì sao {{getClass().hashCode()}} cũng qua test: proxy chuyển hashCode sang object thật, ở đó {{getClass()}} là {{OrderLine}}. Viết hằng số tường minh {{OrderLine.class.hashCode()}} thì không phải dựa vào chi tiết đó.

Lỗi hay gặp: so thêm sku "cho chắc" làm equals đổi khi sku đổi và kích hoạt tải proxy; viết {{Objects.hash(getId(), getSku())}} làm hashCode đổi theo cả id lẫn sku.`
    },
    {
      title: 'save() của Spring Data: persist hay merge, đếm câu SQL',
      prompt: `Mô phỏng {{SimpleJpaRepository.save()}} của Spring Data JPA để thấy vì sao id tự gán sinh thêm SELECT. {{Doc}} có sẵn, **không cần sửa**: {{id}} (null nếu để sequence sinh), {{version}}, {{hasVersion}} (có {{@Version}} kiểu wrapper), {{persistableNew}} (null nếu không implement Persistable, ngược lại là kết quả {{isNew()}}). Lớp {{OptimisticLockException}} giả lập exception cùng tên của JPA.

Cài trong {{MiniRepo}}:
- {{isNew(d)}}: nếu {{persistableNew}} khác null thì trả giá trị đó (kể cả khi entity có version); nếu không mà {{hasVersion}} thì trả {{version == null}}; còn lại trả {{id == null}}.
- {{save(d)}}: nếu {{isNew(d)}} (nhánh persist): id null thì gán {{"gen-" + (++seq)}}; có version mà version đang null thì đặt 0; thêm {{"INSERT " + id}} vào {{sql}} và id vào {{db}}. Ngược lại (nhánh merge): thêm {{"SELECT " + id}}; nếu {{db}} có id thì thêm {{"UPDATE " + id}} và tăng version (nếu có); nếu không thấy hàng mà entity có version khác null thì ném {{OptimisticLockException}} và không INSERT (hành vi từ Hibernate 6.6: entity chắc chắn là detached nhưng hàng đã mất); còn lại thêm {{"INSERT " + id}}, thêm id vào {{db}}, có version thì đặt 0. Giả định mỗi lần merge đều có thay đổi nên luôn có UPDATE.`,
      starter: "// ===== Hạ tầng mô phỏng: KHÔNG cần sửa =====\nclass Doc {\n    String id;                      // null = chưa có id (để sequence sinh)\n    Long version;                   // chỉ có ý nghĩa khi hasVersion\n    final boolean hasVersion;       // entity có @Version kiểu wrapper (Long)\n    final Boolean persistableNew;   // null = không implement Persistable; true/false = kết quả isNew()\n\n    private Doc(String id, Long version, boolean hasVersion, Boolean persistableNew) {\n        this.id = id;\n        this.version = version;\n        this.hasVersion = hasVersion;\n        this.persistableNew = persistableNew;\n    }\n\n    static Doc plain(String id) { return new Doc(id, null, false, null); }\n    static Doc versioned(String id, Long version) { return new Doc(id, version, true, null); }\n    static Doc persistable(String id, boolean isNew) { return new Doc(id, null, false, isNew); }\n    static Doc persistableVersioned(String id, Long version, boolean isNew) { return new Doc(id, version, true, isNew); }\n}\n\n// Giả lập jakarta.persistence.OptimisticLockException\nclass OptimisticLockException extends RuntimeException {\n    OptimisticLockException(String id) { super(\"hàng \" + id + \" đã bị transaction khác sửa hoặc xoá\"); }\n}\n\n// ===== Phần của bạn =====\nclass MiniRepo {\n    final Set<String> db = new HashSet<>();       // id đã có trong bảng\n    final List<String> sql = new ArrayList<>();   // câu SQL đã chạy, theo thứ tự\n    private int seq = 0;                          // sequence sinh id \"gen-1\", \"gen-2\"...\n\n    boolean isNew(Doc d) {\n        // TODO: Persistable -> isNew(); có version wrapper -> version == null; còn lại -> id == null\n        throw new UnsupportedOperationException(\"TODO\");\n    }\n\n    void save(Doc d) {\n        // TODO: mới -> persist (INSERT); không mới -> merge (SELECT rồi UPDATE, INSERT,\n        // hoặc ném OptimisticLockException khi entity có version mà không thấy hàng)\n        throw new UnsupportedOperationException(\"TODO\");\n    }\n}\n",
      tests: "public class Main {\n    static int passed = 0, total = 0;\n\n    static void check(String name, BooleanSupplier body, String detail) {\n        total++;\n        boolean ok;\n        String why = detail;\n        try {\n            ok = body.getAsBoolean();\n        } catch (RuntimeException e) {\n            ok = false;\n            why = e.getClass().getSimpleName() + \" \" + e.getMessage();\n        }\n        if (ok) { passed++; System.out.println(\"PASS \" + name); }\n        else System.out.println(\"FAIL \" + name + \": \" + why);\n    }\n\n    public static void main(String[] args) {\n        check(\"generated_id_uses_persist\", () -> {\n            MiniRepo r = new MiniRepo();\n            Doc d = Doc.plain(null);\n            boolean n = r.isNew(d);\n            r.save(d);\n            return n && \"gen-1\".equals(d.id) && r.sql.equals(List.of(\"INSERT gen-1\"));\n        }, \"id null: isNew true, chỉ một INSERT với id gen-1\");\n\n        check(\"assigned_id_goes_through_merge\", () -> {\n            MiniRepo r = new MiniRepo();\n            Doc d = Doc.plain(\"u-1\");\n            boolean n = r.isNew(d);\n            r.save(d);\n            return !n && r.sql.equals(List.of(\"SELECT u-1\", \"INSERT u-1\"));\n        }, \"id gán sẵn, không version: isNew false, merge chạy SELECT rồi INSERT\");\n\n        check(\"wrapper_version_null_is_new\", () -> {\n            MiniRepo r = new MiniRepo();\n            Doc d = Doc.versioned(\"u-2\", null);\n            boolean n = r.isNew(d);\n            r.save(d);\n            return n && r.sql.equals(List.of(\"INSERT u-2\")) && Long.valueOf(0L).equals(d.version);\n        }, \"version null: isNew true dù id đã có, chỉ INSERT, version thành 0\");\n\n        check(\"persistable_decides\", () -> {\n            MiniRepo r = new MiniRepo();\n            Doc a = Doc.persistable(\"u-3\", true);\n            Doc b = Doc.persistable(\"u-4\", false);\n            boolean na = r.isNew(a), nb = r.isNew(b);\n            r.save(a);\n            return na && !nb && r.sql.equals(List.of(\"INSERT u-3\"));\n        }, \"Persistable.isNew() quyết định, không xét id\");\n\n        check(\"second_save_versioned_updates\", () -> {\n            MiniRepo r = new MiniRepo();\n            Doc d = Doc.versioned(\"u-5\", null);\n            r.save(d);\n            boolean n = r.isNew(d);\n            r.save(d);\n            return !n && r.sql.equals(List.of(\"INSERT u-5\", \"SELECT u-5\", \"UPDATE u-5\")) && Long.valueOf(1L).equals(d.version);\n        }, \"lần save thứ hai: version 0 khác null nên merge, SELECT rồi UPDATE, version thành 1\");\n\n        check(\"persistable_beats_version\", () -> {\n            MiniRepo r = new MiniRepo();\n            Doc a = Doc.persistableVersioned(\"u-6\", 3L, true);    // version khác null nhưng isNew() = true\n            Doc b = Doc.persistableVersioned(\"u-7\", null, false); // version null nhưng isNew() = false\n            boolean na = r.isNew(a), nb = r.isNew(b);\n            r.save(a);\n            r.save(b);\n            return na && !nb && r.sql.equals(List.of(\"INSERT u-6\", \"SELECT u-7\", \"INSERT u-7\"))\n                && Long.valueOf(0L).equals(b.version);\n        }, \"Persistable được xét trước version: a đi persist dù version 3, b đi merge dù version null\");\n\n        check(\"detached_versioned_missing_row_throws\", () -> {\n            MiniRepo r = new MiniRepo();\n            Doc d = Doc.versioned(\"u-8\", 4L);                    // detached: version 4 nhưng hàng đã bị xoá\n            try {\n                r.save(d);\n                return false;\n            } catch (OptimisticLockException e) {\n                return r.sql.equals(List.of(\"SELECT u-8\")) && !r.db.contains(\"u-8\");\n            }\n        }, \"version khác null mà không thấy hàng: chỉ SELECT rồi ném OptimisticLockException, không INSERT\");\n\n        check(\"bulk_statement_count\", () -> {\n            MiniRepo plain = new MiniRepo();\n            for (int i = 0; i < 1000; i++) plain.save(Doc.plain(\"p-\" + i));\n            MiniRepo ver = new MiniRepo();\n            for (int i = 0; i < 1000; i++) ver.save(Doc.versioned(\"v-\" + i, null));\n            return plain.sql.size() == 2000 && ver.sql.size() == 1000;\n        }, \"1000 entity id gán sẵn: 2000 câu (SELECT + INSERT); có version wrapper: 1000 câu\");\n\n        System.out.println(\"RESULT \" + passed + \"/\" + total);\n    }\n}\n",
      reference: "// ===== Hạ tầng mô phỏng: KHÔNG cần sửa =====\nclass Doc {\n    String id;                      // null = chưa có id (để sequence sinh)\n    Long version;                   // chỉ có ý nghĩa khi hasVersion\n    final boolean hasVersion;       // entity có @Version kiểu wrapper (Long)\n    final Boolean persistableNew;   // null = không implement Persistable; true/false = kết quả isNew()\n\n    private Doc(String id, Long version, boolean hasVersion, Boolean persistableNew) {\n        this.id = id;\n        this.version = version;\n        this.hasVersion = hasVersion;\n        this.persistableNew = persistableNew;\n    }\n\n    static Doc plain(String id) { return new Doc(id, null, false, null); }\n    static Doc versioned(String id, Long version) { return new Doc(id, version, true, null); }\n    static Doc persistable(String id, boolean isNew) { return new Doc(id, null, false, isNew); }\n    static Doc persistableVersioned(String id, Long version, boolean isNew) { return new Doc(id, version, true, isNew); }\n}\n\n// Giả lập jakarta.persistence.OptimisticLockException\nclass OptimisticLockException extends RuntimeException {\n    OptimisticLockException(String id) { super(\"hàng \" + id + \" đã bị transaction khác sửa hoặc xoá\"); }\n}\n\n// ===== Phần của bạn =====\nclass MiniRepo {\n    final Set<String> db = new HashSet<>();       // id đã có trong bảng\n    final List<String> sql = new ArrayList<>();   // câu SQL đã chạy, theo thứ tự\n    private int seq = 0;                          // sequence sinh id \"gen-1\", \"gen-2\"...\n\n    boolean isNew(Doc d) {\n        if (d.persistableNew != null) return d.persistableNew;   // 1. entity tự trả lời qua Persistable\n        if (d.hasVersion) return d.version == null;              // 2. version kiểu wrapper: null = mới\n        return d.id == null;                                     // 3. cuối cùng mới xét id\n    }\n\n    void save(Doc d) {\n        if (isNew(d)) {                                   // em.persist(entity)\n            if (d.id == null) d.id = \"gen-\" + (++seq);    // id lấy từ sequence lúc persist\n            if (d.hasVersion && d.version == null) d.version = 0L;   // chỉ gán version đầu khi đang null\n            sql.add(\"INSERT \" + d.id);\n            db.add(d.id);\n            return;\n        }\n        sql.add(\"SELECT \" + d.id);                        // em.merge(entity): tải hàng hiện tại trước\n        if (db.contains(d.id)) {\n            sql.add(\"UPDATE \" + d.id);\n            if (d.hasVersion) d.version = d.version == null ? 0L : d.version + 1;\n        } else if (d.hasVersion && d.version != null) {\n            throw new OptimisticLockException(d.id);       // Hibernate 6.6+: chắc chắn detached mà hàng đã mất\n        } else {\n            sql.add(\"INSERT \" + d.id);                    // không thấy hàng, không phân biệt được: coi là entity mới\n            db.add(d.id);\n            if (d.hasVersion) d.version = 0L;\n        }\n    }\n}\n",
      hints: [
        'Thứ tự kiểm tra quan trọng: Persistable trước, version wrapper sau, id cuối cùng.',
        'Nhánh merge luôn bắt đầu bằng SELECT: entity chưa có trong persistence context thì Hibernate phải tải hàng hiện tại để biết nên INSERT hay UPDATE.',
        'Merge không thấy hàng: nếu entity có version khác null thì nó chắc chắn từng được lưu, nên hàng đã bị xoá; ném exception thay vì INSERT lại.'
      ],
      explain: `**Tóm tắt lời giải:** {{save}} chỉ là if/else giữa persist và merge; mọi chi phí nằm ở quy tắc {{isNew}}.

- Id gán sẵn (UUID trong constructor) mà không có version: {{isNew}} trả false, merge chạy SELECT rồi mới INSERT. 1000 bản ghi thành 2000 câu (test {{bulk_statement_count}}).
- Thêm {{@Version Long}}: entity mới có version null nên đi nhánh persist, chỉ INSERT. Sau lần lưu đầu version là 0 (khác null), lần save sau đi nhánh merge đúng như mong muốn.
- {{Persistable}} cho bạn toàn quyền: thường là cờ {{@Transient boolean isNew = true}} được đặt về false trong {{@PrePersist}} và {{@PostLoad}}. Spring Data dùng {{isNew()}} của entity Persistable và không xét version nữa (test {{persistable_beats_version}}).
- Merge không thấy hàng: trước Hibernate 6.6 luôn INSERT. Từ 6.6, entity có id sinh tự động hoặc version wrapper khác null được coi là chắc chắn detached, nên Hibernate ném {{OptimisticLockException}} (test {{detached_versioned_missing_row_throws}}); mô phỏng chỉ cài quy tắc theo version. UUID tự gán không version vẫn đi đường SELECT rồi INSERT.

Lỗi hay gặp: dùng version kiểu nguyên thuỷ {{long}} (không thể null) thì Spring Data bỏ qua quy tắc version và quay về xét id; quên dùng giá trị trả về của {{save()}} khi đi nhánh merge, vì merge trả về instance managed khác với object bạn truyền vào.`
    }
  ],
  check: [
    {
      q: 'Trong cùng một {{EntityManager}}, gọi {{em.find(Product.class, 7L)}} hai lần trả về gì?',
      options: [
        'Hai instance khác nhau, mỗi lần một câu SELECT',
        'Hai instance khác nhau nhưng equals mặc định trả true',
        'Cùng một instance: lần thứ hai lấy từ identity map, không SELECT lại',
        'Lần thứ hai trả proxy chưa khởi tạo'
      ],
      answer: 2,
      explain: 'Persistence context giữ identity map (kiểu entity, id) tới instance, nên lần find thứ hai trả đúng instance cũ mà không chạy SQL. Hai instance khác nhau chỉ xảy ra khi tải ở hai context khác nhau; equals mặc định là ==, nên hai instance khác nhau thì trả false; find không trả proxy (getReference mới trả proxy).'
    },
    {
      q: 'Entity {{OrderLine}} có {{hashCode()}} là {{Objects.hash(id)}}, id dùng {{@GeneratedValue}}. Dòng được thêm vào một {{Set}} rồi persist qua cascade. Vì sao {{remove(line)}} sau đó trả false?',
      options: [
        'Id đổi từ null sang có giá trị khi persist nên hashCode đổi, HashSet tìm ở bucket khác',
        'Vì HashSet không cho phép phần tử có id null',
        'Vì orphanRemoval chỉ chạy khi gọi em.remove()',
        'Vì equals mặc định của Object so sánh theo id'
      ],
      answer: 0,
      explain: 'Phần tử được đặt vào bucket theo hashCode lúc id null; persist gán id nên hashCode mới trỏ bucket khác, contains/remove không tìm thấy. HashSet chấp nhận mọi object (kể cả có field null); orphanRemoval chạy khi phần tử bị bỏ khỏi collection, nhưng ở đây remove thất bại nên không có gì để xoá; equals mặc định của Object là so ==, không liên quan id.'
    },
    {
      q: 'equals viết {{if (getClass() != o.getClass()) return false; return id.equals(((OrderLine) o).id);}}. {{loaded}} là entity đã tải, {{proxy}} lấy từ {{getReference}} cùng id và chưa khởi tạo. {{loaded.equals(proxy)}} trả gì?',
      options: [
        'true, vì proxy và entity cùng id',
        'Ném LazyInitializationException ngay lập tức',
        'true, nhưng proxy bị khởi tạo bằng một SELECT',
        'false, vì lớp của proxy là subclass sinh lúc runtime, và field id trên proxy là null'
      ],
      answer: 3,
      explain: 'Proxy là subclass nên getClass() khác và hàm trả false ngay; kể cả bỏ dòng getClass, đọc field id trên proxy cũng nhận null. Không có exception vì không ai truy cập dữ liệu cần tải, và cũng không có SELECT. Phương án "true, nhưng có SELECT" là chuyện của chiều ngược lại: proxy.equals(loaded) được Hibernate chuyển sang object thật (khởi tạo proxy bằng một SELECT), ở đó getClass() đã là OrderLine nên trả true. Một equals cho hai kết quả khác nhau theo chiều gọi là vi phạm tính đối xứng. Cách đúng: instanceof và other.getId().'
    },
    {
      q: 'Entity có id UUID gán trong constructor, không có {{@Version}}, không implement {{Persistable}}. {{repository.save(new Doc())}} chạy những gì?',
      options: [
        'Chỉ một INSERT',
        'SELECT theo id rồi INSERT, vì Spring Data coi entity không mới và gọi merge',
        'Ném EntityExistsException',
        'INSERT rồi SELECT để đọc lại version'
      ],
      answer: 1,
      explain: 'Không có Persistable hay version wrapper, Spring Data xét id: id khác null nên isNew trả false và gọi em.merge, merge phải SELECT trước rồi mới INSERT. Chỉ một INSERT khi entity đi nhánh persist; EntityExistsException thuộc nhánh persist (trùng id), mà ở đây save() gọi merge; không có version nên không có bước đọc lại version.'
    }
  ],
  related: ['jpa-009', 'jpa-019', 'jpa-002'],
  tags: ['equals', 'hashCode', 'persistence context', 'identity map', 'proxy', 'Persistable', 'Spring Data JPA']
},
{
  id: 'lesson-jpa-047',
  track: 'jpa',
  order: 47,
  title: '@Version khi flush bằng JDBC batch: kiểm tra row count từng câu và lúc xung đột bị lọt',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích Hibernate phát hiện xung đột @Version bằng row count của từng câu UPDATE/DELETE, kể cả khi gom thành JDBC batch',
    'Biết ý nghĩa SUCCESS_NO_INFO (-2), EXECUTE_FAILED (-3), vì sao Hibernate 6 có cấu hình hibernate.jdbc.batch_versioned_data và vì sao Hibernate 7 đã bỏ nó',
    'Hiểu một hàng xung đột làm rollback cả transaction, và thiết kế job cập nhật hàng loạt theo chunk với retry ngoài transaction',
    'Cấu hình và kiểm chứng batch cho UPDATE versioned: batch_size, order_updates, Hibernate statistics'
  ],
  body: `**Tóm tắt:** Hibernate phát hiện xung đột optimistic lock bằng **số hàng bị ảnh hưởng**: UPDATE/DELETE của entity có {{@Version}} kèm {{AND version = ?}} và phải ảnh hưởng đúng 1 hàng; nhận 0 nghĩa là đã có người ghi trước. Bật {{hibernate.jdbc.batch_size}} thì nhiều câu được gửi chung qua {{executeBatch()}}, driver trả mảng {{int[]}} và Hibernate kiểm tra **từng phần tử**, nên batch không làm mất kiểm tra version. Ngoại lệ là driver trả {{-2}} ({{Statement.SUCCESS_NO_INFO}}): Hibernate chỉ ghi log debug rồi đi tiếp, xung đột lọt qua; với Hibernate 6.x (Spring Boot 3.x), {{hibernate.jdbc.batch_versioned_data=false}} buộc entity versioned chạy từng câu để có row count thật, còn Hibernate 7 (Spring Boot 4.x) đã bỏ cấu hình này nên chỉ còn cách tắt batch hoặc nâng cấp driver. Và vì một hàng lệch làm rollback cả transaction, job cập nhật hàng loạt phải chia chunk và retry theo chunk.

### Bước 1: row count là "cảm biến" duy nhất
Optimistic locking không khoá gì khi đọc. Toàn bộ cơ chế nằm ở câu ghi:

~~~sql
-- Hibernate sinh cho entity Product có @Version (giá trị bind minh hoạ)
UPDATE product SET price = ?, version = ? WHERE id = ? AND version = ?
-- bind: 1100, 8, 2431, 7
-- 1 hàng: chưa ai sửa, version trong DB thành 8
-- 0 hàng: version đã khác 7 (người khác ghi trước) hoặc hàng đã bị xoá
~~~

JDBC {{executeUpdate()}} trả số hàng bị ảnh hưởng. Hibernate có một "kỳ vọng" (expectation) cho mỗi câu ghi entity: UPDATE phải ảnh hưởng đúng 1 hàng. Nhỏ hơn thì ném {{StaleStateException}} (lớp con của nó, {{StaleObjectStateException}}, mang thêm tên entity và id); JPA bọc thành {{OptimisticLockException}}, Spring dịch thành một lớp con của {{OptimisticLockingFailureException}} (thường gặp {{ObjectOptimisticLockingFailureException}}). Lưu ý: kỳ vọng "đúng 1 hàng" áp dụng cả cho entity không có {{@Version}} (UPDATE một hàng đã bị xoá cũng nhận 0); {{@Version}} làm cho cả trường hợp "người khác vừa UPDATE" cũng ra 0.

### Bước 2: batch gửi nhiều câu, nhận về một mảng
Với {{hibernate.jdbc.batch_size=50}}, Hibernate gom các câu **cùng chuỗi SQL, liền nhau** bằng {{addBatch()}} rồi gọi {{executeBatch()}} một lần. Theo đặc tả JDBC, mỗi phần tử của mảng trả về là số hàng của câu tương ứng, hoặc một mã đặc biệt:

| Giá trị phần tử | Ý nghĩa theo JDBC | Hibernate 6/7 làm gì |
|---|---|---|
| 1 | Câu đó ảnh hưởng 1 hàng | Đi tiếp |
| 0 | Không hàng nào khớp (version lệch hoặc hàng đã xoá) | Ném {{StaleStateException}}, transaction rollback |
| lớn hơn 1 | Ảnh hưởng nhiều hàng hơn mong đợi | Ném lỗi "quá nhiều hàng bị ảnh hưởng" |
| -2 ({{SUCCESS_NO_INFO}}) | Thành công nhưng driver không cho biết số hàng | Chỉ ghi log debug, **không** kiểm tra được |
| -3 ({{EXECUTE_FAILED}}) | Câu đó thất bại | Ném lỗi batch |

Đoạn mô phỏng sau rút gọn đúng logic đó:

~~~java
int[] counts = ps.executeBatch();               // một round trip cho cả lô
for (int i = 0; i < counts.length; i++) {
    if (counts[i] == Statement.SUCCESS_NO_INFO) {
        continue;                               // -2: không biết số hàng, đành bỏ qua
    }
    if (counts[i] != 1) {                       // 0: version lệch hoặc hàng đã bị xoá
        throw new IllegalStateException("phần tử " + i + " ảnh hưởng " + counts[i] + " hàng");
    }
}
~~~

Kết luận quan trọng: **batch không làm yếu optimistic locking** khi driver trả row count thật. Driver JDBC của PostgreSQL trả row count cho từng câu UPDATE trong batch.

### Bước 3: batch_versioned_data và driver trả -2
Một số driver JDBC đời cũ trả {{-2}} cho mọi phần tử của batch. Với entity versioned, điều đó nghĩa là câu UPDATE khớp 0 hàng vẫn được coi là thành công: thay đổi của bạn **mất âm thầm**, không exception, không log ở mức INFO. Hibernate 6.x có cấu hình {{hibernate.jdbc.batch_versioned_data}}:
- {{true}}: entity versioned cũng được batch. Theo javadoc Hibernate 6, mặc định "thường là true, có thể khác tuỳ Dialect" (Dialect cho môi trường cũ có thể đặt false).
- {{false}}: UPDATE/DELETE của entity versioned chạy từng câu bằng {{executeUpdate()}}, luôn có row count thật, đổi lại mỗi câu một round trip.

**Khác biệt phiên bản:** Hibernate 7 (Spring Boot 4.x) đã **bỏ hẳn** cấu hình này (HHH-18621). Entity versioned được batch như mọi entity khác, phần kiểm tra row count (kể cả cách xử lý -2) vẫn như bảng trên. Khoá cũ còn sót trong {{application.yml}} chỉ bị bỏ qua, không báo lỗi. Nếu vẫn phải dùng một driver trả -2 thì chỉ còn hai cách: tắt batch cho phần ghi đó, hoặc nâng cấp driver.

Cấu hình Spring Boot 3.x (Hibernate 6.x) thường dùng cho job cập nhật hàng loạt:

~~~yaml
spring:
  jpa:
    properties:
      hibernate:
        jdbc:
          batch_size: 50
          batch_versioned_data: true   # chỉ Hibernate 6.x; chỉ đặt false nếu driver trả -2. Hibernate 7 bỏ qua khoá này
        order_updates: true            # sắp UPDATE theo loại entity và id: batch dài hơn, ít deadlock hơn
~~~

Spring Boot 3.x và 4.x đều chuyển nguyên các khoá {{spring.jpa.properties.*}} xuống Hibernate; với Spring Boot 4.x chỉ cần {{batch_size}} và {{order_updates}}. Muốn kiểm chứng batch thật sự chạy: bật {{hibernate.generate_statistics=true}} ở môi trường test, dòng thống kê cuối session có dạng "... executing N JDBC batches". Đừng chỉ nhìn log SQL, vì log in từng câu dù chúng được gửi chung một lô.

### Bước 4: một hàng lệch, cả transaction rollback
Row count được kiểm tra sau mỗi lần executeBatch; gặp phần tử 0 là ném exception ngay, các lô sau không được gửi, và transaction rollback **toàn bộ**, kể cả các lô đã gửi thành công trước đó. Với job cập nhật 30.000 sản phẩm trong **một** transaction, chỉ cần một sản phẩm bị sửa đúng lúc job chạy là mất cả 30.000 thay đổi.

~~~seq
title: Chunk 200 sản phẩm, một hàng bị sửa song song
actors: Job | Hibernate | DB | Admin
Job -> Hibernate: đọc product 2401 tới 2600, nhớ version
Admin -> DB: sửa product 2431, version 7 thành 8
Job -> Hibernate: đổi giá 200 entity, commit
Hibernate -> DB: executeBatch lô 1 (50 UPDATE)
DB --> Hibernate: phần tử 30 (product 2431) = 0 hàng
Hibernate -> DB: ROLLBACK cả chunk, lô 2 tới 4 không gửi
Hibernate --> Job: OptimisticLockingFailureException
Job -> Hibernate: transaction mới, đọc lại 200 product
Hibernate -> DB: 4 lô, mọi phần tử = 1, COMMIT
~~~

Thiết kế job đúng:
1. Chia chunk (ví dụ 500 entity), mỗi chunk một transaction ({{TransactionTemplate}}, hoặc method {{@Transactional}} được gọi qua proxy từ một bean khác).
2. Retry nằm **ngoài** transaction của chunk: transaction mới, đọc lại version mới, áp dụng lại **ý định** (ví dụ "giá mới = giá vốn nhân 1,1"), không ghi lại giá trị đã tính từ dữ liệu cũ.
3. Giới hạn số lần (ví dụ 3). Hết lần thì ghi id vào bảng cần xem xét rồi đi tiếp, không để một hàng "nóng" chặn cả job.
4. Persistence context đóng theo transaction của chunk (hoặc {{flush()}} + {{clear()}} nếu dùng chung), để dirty checking không phải quét hàng chục nghìn entity.

| Kích thước chunk | Ưu điểm | Nhược điểm |
|---|---|---|
| Cả job một transaction | Nguyên tử tuyệt đối | Một xung đột làm hỏng tất cả; transaction dài, persistence context phình |
| 200 tới 1.000 entity | Retry rẻ, batch vẫn đầy | Job không còn nguyên tử: phải chạy lại được (idempotent) |
| 1 entity | Xung đột chỉ ảnh hưởng 1 hàng | Mất lợi ích batch, mỗi hàng một commit |

### Những thứ làm batch UPDATE vỡ nhỏ
- {{@DynamicUpdate}}: mỗi entity sinh câu SQL theo tập cột đã đổi, trong khi một lô JDBC dựa trên một PreparedStatement duy nhất. Hibernate 6.6 và 7 vì thế **không batch** UPDATE của entity {{@DynamicUpdate}}, kể cả khi mọi entity đổi cùng một tập cột: mỗi câu một round trip.
- {{@OptimisticLocking(type = OptimisticLockType.ALL)}} hoặc {{DIRTY}}: cũng không được batch, vì điều kiện WHERE phụ thuộc giá trị cũ của từng entity.
- Xen kẽ nhiều loại entity khi không bật {{order_updates}}.
- {{batch_versioned_data=false}} (Hibernate 6.x, cố ý hoặc do Dialect).
- JPQL {{UPDATE ... SET}} hàng loạt (bulk) không đi qua cơ chế này: nó không tự kiểm tra hay tăng version, trừ khi bạn tự viết {{version = version + 1}} hoặc dùng {{update versioned}} của HQL (xem bài optimistic locking với bulk update).

### Ví dụ đời thực
Công ty hư cấu Lúa Vàng Retail chạy job đổi giá 30.000 sản phẩm lúc 1 giờ sáng, cả job trong một transaction, {{batch_size = 50}}. Bộ phận vận hành vẫn sửa vài chục sản phẩm mỗi giờ vào ban đêm. Triệu chứng: 3 trên 7 đêm job thất bại với {{ObjectOptimisticLockingFailureException}} sau khoảng 9 phút, toàn bộ giá không đổi, sáng hôm sau phải chạy tay. Điều tra: exception nổ lúc commit, Hibernate statistics ghi hơn 500 JDBC batch đã gửi trước đó (tổng cộng 600 lô), tức gần như mọi thứ đã chạy rồi bị rollback vì một hàng. Xử lý: chunk 500 (60 chunk), mỗi chunk một transaction, retry tối đa 3 lần bằng transaction mới, hàng vẫn xung đột sau 3 lần thì ghi vào bảng {{price_review}}. Kết quả trong 30 đêm tiếp theo: job luôn hoàn tất trong khoảng 7 phút 40 giây, trung bình 1,2 chunk phải retry mỗi đêm, không đêm nào phải chạy lại từ đầu. Trong đợt rà soát, team phát hiện một môi trường cũ dùng driver trả -2 cho batch; họ thêm test tích hợp cho hai transaction ghi cùng hàng và khẳng định có exception, để lần nâng cấp driver sau không âm thầm mất kiểm tra.

### Lỗi hay gặp
- Nghĩ rằng bật batch là mất optimistic locking rồi tắt batch toàn cục: chậm đi nhiều lần mà không được gì (với driver trả row count thật).
- Đặt {{batch_versioned_data=false}} "cho chắc" trên Hibernate 6: mỗi UPDATE versioned tốn một round trip. Ngược lại, nâng lên Hibernate 7 mà vẫn tin khoá này đang bảo vệ mình với driver cũ: Hibernate 7 bỏ qua nó.
- Bắt exception rồi retry ngay trong method {{@Transactional}} đang chạy: transaction đã rollback-only, và exception thường nổ lúc commit, sau khi method đã return.
- Không có test tích hợp cho xung đột: đổi driver hay Dialect có thể làm mất phát hiện mà không ai biết.

### Trả lời mẫu khi phỏng vấn
"Hibernate phát hiện optimistic lock bằng row count: UPDATE của entity có @Version kèm điều kiện version và phải ảnh hưởng đúng một hàng; nhận 0 là có người ghi trước, Hibernate ném StaleStateException, Spring dịch thành ObjectOptimisticLockingFailureException. Khi bật jdbc.batch_size, Hibernate gửi nhiều UPDATE qua executeBatch và kiểm tra từng phần tử của mảng kết quả, nên batch không làm mất kiểm tra, miễn là driver trả row count thật. Nếu driver trả SUCCESS_NO_INFO, tức -2, Hibernate không biết câu nào khớp và chỉ log debug; trên Hibernate 6 tôi đặt batch_versioned_data bằng false để entity versioned chạy từng câu, còn Hibernate 7 đã bỏ cấu hình đó nên phải tắt batch hoặc nâng cấp driver. Với job cập nhật hàng loạt, tôi không để cả job trong một transaction vì một hàng xung đột sẽ rollback tất cả; tôi chia chunk vài trăm entity, mỗi chunk một transaction, retry ngoài transaction bằng cách đọc lại và áp dụng lại ý định, giới hạn ba lần rồi đưa hàng còn lỗi vào hàng đợi xem xét. Tôi bật order_updates để batch dài hơn và kiểm chứng bằng Hibernate statistics."

> Senior tip: Viết một test tích hợp với database thật (Testcontainers) cho mỗi entity versioned quan trọng: hai transaction đọc cùng hàng, cả hai ghi, khẳng định transaction thứ hai nhận OptimisticLockingFailureException **khi đang bật batch**. Test này rẻ, và là thứ duy nhất báo cho bạn biết khi một lần nâng cấp driver hay Dialect làm row count biến thành -2.

### Liên hệ phỏng vấn
1. "Hibernate biết có xung đột optimistic lock bằng cách nào?" — Row count của UPDATE/DELETE có điều kiện version; mong đợi 1, nhận 0 thì ném exception.
2. "Bật JDBC batch có làm mất optimistic locking không?" — Không, Hibernate kiểm tra từng phần tử mảng của {{executeBatch()}}; chỉ mất khi driver trả -2, lúc đó dùng {{batch_versioned_data=false}} (Hibernate 6.x; Hibernate 7 đã bỏ, phải tắt batch hoặc nâng cấp driver).
3. "Job cập nhật hàng loạt gặp OptimisticLockException giữa chừng, bạn thiết kế lại thế nào?" — Chunk, mỗi chunk một transaction, retry ngoài transaction theo ý định, giới hạn số lần, hàng lỗi vào hàng đợi.
4. "Vì sao @DynamicUpdate có thể làm batch kém hiệu quả?" — Chuỗi SQL khác nhau theo tập cột đổi, mà một lô JDBC dựa trên một PreparedStatement; Hibernate 6.6 và 7 vì thế không batch UPDATE của entity @DynamicUpdate.`,
  exercises: [
    {
      title: 'BatchFlusher: kiểm tra row count từng phần tử, rollback khi lệch',
      prompt: `Mô phỏng cách Hibernate flush các UPDATE của entity có {{@Version}}. Hạ tầng có sẵn, **không cần sửa**:
- {{Upd(id, expectedVersion, newPrice)}}: một câu {{UPDATE product SET price = ?, version = version + 1 WHERE id = ? AND version = ?}}.
- {{FakeDb}}: {{begin()}}, {{commit()}}, {{rollback()}} (khôi phục trạng thái lúc begin); {{executeUpdate(u)}} trả row count thật (1 hoặc 0); {{executeBatch(list)}} chạy cả lô trong **một** round trip và trả {{int[]}}, nếu {{noInfoDriver}} bật thì mọi phần tử là {{FakeDb.SUCCESS_NO_INFO}} (-2) dù câu có khớp hay không; {{roundTrips}} đếm số lần gửi.
- {{StaleStateException(id, rowCount)}}.

Cài {{BatchFlusher.flushAndCommit(pending)}}:
1. Gọi {{db.begin()}}.
2. Nếu {{batchVersionedData}} (mô phỏng {{hibernate.jdbc.batch_versioned_data}} của Hibernate 6.x) và {{batchSize > 1}}: chia {{pending}} thành các lô {{batchSize}} câu theo thứ tự, mỗi lô một lần {{executeBatch}}, kiểm tra từng phần tử **ngay sau lô đó**. Ngược lại: {{executeUpdate}} từng câu và kiểm tra ngay.
3. Kiểm tra row count: bằng -2 thì tăng {{unverified}} và đi tiếp; khác 1 thì {{db.rollback()}} và ném {{StaleStateException}} với id của câu đó (không gửi các lô hoặc câu còn lại).
4. Không có lỗi thì {{db.commit()}}.`,
      starter: "// ===== Hạ tầng mô phỏng: KHÔNG cần sửa =====\nclass Upd {                     // một câu UPDATE của entity có @Version\n    final long id;\n    final long expectedVersion;\n    final long newPrice;\n\n    Upd(long id, long expectedVersion, long newPrice) {\n        this.id = id;\n        this.expectedVersion = expectedVersion;\n        this.newPrice = newPrice;\n    }\n}\n\nclass StaleStateException extends RuntimeException {\n    final long id;\n\n    StaleStateException(long id, int rowCount) {\n        super(\"UPDATE id=\" + id + \" ảnh hưởng \" + rowCount + \" hàng, mong đợi 1\");\n        this.id = id;\n    }\n}\n\nclass FakeDb {\n    static final int SUCCESS_NO_INFO = -2;                   // giống Statement.SUCCESS_NO_INFO\n    private final Map<Long, long[]> rows = new TreeMap<>();  // id -> {price, version}\n    private Map<Long, long[]> backup;\n    boolean noInfoDriver;     // true: executeBatch trả -2 cho mọi phần tử (driver cũ)\n    int roundTrips;           // số lần gửi lệnh tới DB\n\n    void put(long id, long price, long version) { rows.put(id, new long[] { price, version }); }\n    long price(long id) { return rows.get(id)[0]; }\n    long version(long id) { return rows.get(id)[1]; }\n\n    void begin() {\n        backup = new TreeMap<>();\n        for (Map.Entry<Long, long[]> e : rows.entrySet()) backup.put(e.getKey(), e.getValue().clone());\n    }\n    void commit() { backup = null; }\n    void rollback() {\n        if (backup == null) return;\n        rows.clear();\n        rows.putAll(backup);\n        backup = null;\n    }\n    boolean inTransaction() { return backup != null; }\n\n    // UPDATE product SET price = ?, version = version + 1 WHERE id = ? AND version = ?\n    private int apply(Upd u) {\n        long[] r = rows.get(u.id);\n        if (r == null || r[1] != u.expectedVersion) return 0;\n        r[0] = u.newPrice;\n        r[1]++;\n        return 1;\n    }\n\n    int executeUpdate(Upd u) {            // một câu, một round trip, luôn trả row count thật\n        roundTrips++;\n        return apply(u);\n    }\n\n    int[] executeBatch(List<Upd> batch) { // cả lô một round trip, mỗi phần tử một row count\n        roundTrips++;\n        int[] res = new int[batch.size()];\n        for (int i = 0; i < batch.size(); i++) {\n            int c = apply(batch.get(i));\n            res[i] = noInfoDriver ? SUCCESS_NO_INFO : c;\n        }\n        return res;\n    }\n}\n\n// ===== Phần của bạn =====\nclass BatchFlusher {\n    private final FakeDb db;\n    private final int batchSize;\n    private final boolean batchVersionedData;\n    int unverified;           // số câu không kiểm tra được row count (driver trả -2)\n\n    BatchFlusher(FakeDb db, int batchSize, boolean batchVersionedData) {\n        this.db = db;\n        this.batchSize = batchSize;\n        this.batchVersionedData = batchVersionedData;\n    }\n\n    void flushAndCommit(List<Upd> pending) {\n        // TODO: begin; gửi theo lô (hoặc từng câu); kiểm tra row count từng phần tử;\n        // lệch thì rollback và ném StaleStateException; hết thì commit\n        throw new UnsupportedOperationException(\"TODO\");\n    }\n}\n",
      tests: "public class Main {\n    static int passed = 0, total = 0;\n\n    static void check(String name, BooleanSupplier body, String detail) {\n        total++;\n        boolean ok;\n        String why = detail;\n        try {\n            ok = body.getAsBoolean();\n        } catch (RuntimeException e) {\n            ok = false;\n            why = e.getClass().getSimpleName() + \" \" + e.getMessage();\n        }\n        if (ok) { passed++; System.out.println(\"PASS \" + name); }\n        else System.out.println(\"FAIL \" + name + \": \" + why);\n    }\n\n    static FakeDb db(int n) {                       // n sản phẩm, giá 1000, version 0\n        FakeDb d = new FakeDb();\n        for (long id = 1; id <= n; id++) d.put(id, 1000, 0);\n        return d;\n    }\n\n    static List<Upd> ups(int n) {                   // job: đổi giá mọi sản phẩm thành 1100, đọc ở version 0\n        List<Upd> list = new ArrayList<>();\n        for (long id = 1; id <= n; id++) list.add(new Upd(id, 0, 1100));\n        return list;\n    }\n\n    static boolean allUpdated(FakeDb d, int n) {\n        for (long id = 1; id <= n; id++) if (d.price(id) != 1100 || d.version(id) != 1) return false;\n        return true;\n    }\n\n    public static void main(String[] args) {\n        check(\"batched_all_rows_updated\", () -> {\n            FakeDb d = db(120);\n            BatchFlusher f = new BatchFlusher(d, 50, true);\n            f.flushAndCommit(ups(120));\n            return d.roundTrips == 3 && allUpdated(d, 120) && f.unverified == 0 && !d.inTransaction();\n        }, \"120 câu, batch 50: 3 round trip, mọi hàng giá 1100 version 1, đã commit\");\n\n        check(\"conflict_in_batch_rolls_back\", () -> {\n            FakeDb d = db(120);\n            d.put(31, 1500, 1);                          // admin đã sửa sản phẩm 31 trước khi job flush\n            BatchFlusher f = new BatchFlusher(d, 50, true);\n            try {\n                f.flushAndCommit(ups(120));\n                return false;\n            } catch (StaleStateException e) {\n                return e.id == 31 && d.price(1) == 1000 && d.version(1) == 0\n                    && d.price(31) == 1500 && d.version(31) == 1 && d.roundTrips == 1 && !d.inTransaction();\n            }\n        }, \"phải ném StaleStateException id 31, rollback cả lô (hàng 1 về version 0), dừng sau batch đầu\");\n\n        check(\"conflict_in_second_batch\", () -> {\n            FakeDb d = db(120);\n            d.put(75, 1500, 1);\n            BatchFlusher f = new BatchFlusher(d, 50, true);\n            try {\n                f.flushAndCommit(ups(120));\n                return false;\n            } catch (StaleStateException e) {\n                return e.id == 75 && d.roundTrips == 2 && d.version(10) == 0 && d.version(120) == 0;\n            }\n        }, \"xung đột ở batch 2: id 75, 2 round trip, batch 1 đã gửi cũng bị rollback, batch 3 không gửi\");\n\n        check(\"one_by_one_when_disabled\", () -> {\n            FakeDb d = db(120);\n            new BatchFlusher(d, 50, false).flushAndCommit(ups(120));\n            FakeDb d2 = db(120);\n            d2.put(31, 1500, 1);\n            try {\n                new BatchFlusher(d2, 50, false).flushAndCommit(ups(120));\n                return false;\n            } catch (StaleStateException e) {\n                return d.roundTrips == 120 && allUpdated(d, 120) && e.id == 31 && d2.roundTrips == 31;\n            }\n        }, \"batchVersionedData=false: từng câu (120 round trip); xung đột id 31 dừng ở câu thứ 31\");\n\n        check(\"no_info_driver_misses_conflict\", () -> {\n            FakeDb d = db(120);\n            d.noInfoDriver = true;\n            d.put(31, 1500, 1);\n            BatchFlusher f = new BatchFlusher(d, 50, true);\n            f.flushAndCommit(ups(120));                 // không có exception: xung đột bị lọt\n            return f.unverified == 120 && d.version(31) == 1 && d.price(31) == 1500\n                && d.version(1) == 1 && !d.inTransaction();\n        }, \"driver trả -2: không ném lỗi, unverified 120, thay đổi của job cho hàng 31 mất âm thầm\");\n\n        check(\"disabled_flag_detects_on_old_driver\", () -> {\n            FakeDb d = db(120);\n            d.noInfoDriver = true;\n            d.put(31, 1500, 1);\n            try {\n                new BatchFlusher(d, 50, false).flushAndCommit(ups(120));\n                return false;\n            } catch (StaleStateException e) {\n                return e.id == 31 && d.version(1) == 0;\n            }\n        }, \"driver cũ + batchVersionedData=false: chạy từng câu nên vẫn phát hiện id 31 và rollback\");\n\n        check(\"last_partial_batch\", () -> {\n            FakeDb d = db(7);\n            new BatchFlusher(d, 3, true).flushAndCommit(ups(7));\n            return d.roundTrips == 3 && allUpdated(d, 7);\n        }, \"7 câu, batch 3: lô 3 + 3 + 1 = 3 round trip\");\n\n        System.out.println(\"RESULT \" + passed + \"/\" + total);\n    }\n}\n",
      reference: "// ===== Hạ tầng mô phỏng: KHÔNG cần sửa =====\nclass Upd {                     // một câu UPDATE của entity có @Version\n    final long id;\n    final long expectedVersion;\n    final long newPrice;\n\n    Upd(long id, long expectedVersion, long newPrice) {\n        this.id = id;\n        this.expectedVersion = expectedVersion;\n        this.newPrice = newPrice;\n    }\n}\n\nclass StaleStateException extends RuntimeException {\n    final long id;\n\n    StaleStateException(long id, int rowCount) {\n        super(\"UPDATE id=\" + id + \" ảnh hưởng \" + rowCount + \" hàng, mong đợi 1\");\n        this.id = id;\n    }\n}\n\nclass FakeDb {\n    static final int SUCCESS_NO_INFO = -2;                   // giống Statement.SUCCESS_NO_INFO\n    private final Map<Long, long[]> rows = new TreeMap<>();  // id -> {price, version}\n    private Map<Long, long[]> backup;\n    boolean noInfoDriver;     // true: executeBatch trả -2 cho mọi phần tử (driver cũ)\n    int roundTrips;           // số lần gửi lệnh tới DB\n\n    void put(long id, long price, long version) { rows.put(id, new long[] { price, version }); }\n    long price(long id) { return rows.get(id)[0]; }\n    long version(long id) { return rows.get(id)[1]; }\n\n    void begin() {\n        backup = new TreeMap<>();\n        for (Map.Entry<Long, long[]> e : rows.entrySet()) backup.put(e.getKey(), e.getValue().clone());\n    }\n    void commit() { backup = null; }\n    void rollback() {\n        if (backup == null) return;\n        rows.clear();\n        rows.putAll(backup);\n        backup = null;\n    }\n    boolean inTransaction() { return backup != null; }\n\n    // UPDATE product SET price = ?, version = version + 1 WHERE id = ? AND version = ?\n    private int apply(Upd u) {\n        long[] r = rows.get(u.id);\n        if (r == null || r[1] != u.expectedVersion) return 0;\n        r[0] = u.newPrice;\n        r[1]++;\n        return 1;\n    }\n\n    int executeUpdate(Upd u) {            // một câu, một round trip, luôn trả row count thật\n        roundTrips++;\n        return apply(u);\n    }\n\n    int[] executeBatch(List<Upd> batch) { // cả lô một round trip, mỗi phần tử một row count\n        roundTrips++;\n        int[] res = new int[batch.size()];\n        for (int i = 0; i < batch.size(); i++) {\n            int c = apply(batch.get(i));\n            res[i] = noInfoDriver ? SUCCESS_NO_INFO : c;\n        }\n        return res;\n    }\n}\n\n// ===== Phần của bạn =====\nclass BatchFlusher {\n    private final FakeDb db;\n    private final int batchSize;\n    private final boolean batchVersionedData;\n    int unverified;           // số câu không kiểm tra được row count (driver trả -2)\n\n    BatchFlusher(FakeDb db, int batchSize, boolean batchVersionedData) {\n        this.db = db;\n        this.batchSize = batchSize;\n        this.batchVersionedData = batchVersionedData;\n    }\n\n    void flushAndCommit(List<Upd> pending) {\n        db.begin();\n        try {\n            if (batchVersionedData && batchSize > 1) {\n                for (int from = 0; from < pending.size(); from += batchSize) {\n                    List<Upd> batch = pending.subList(from, Math.min(from + batchSize, pending.size()));\n                    int[] counts = db.executeBatch(batch);          // một round trip cho cả lô\n                    for (int i = 0; i < counts.length; i++) verify(batch.get(i), counts[i]);\n                }\n            } else {\n                for (Upd u : pending) verify(u, db.executeUpdate(u)); // từng câu: row count luôn chính xác\n            }\n            db.commit();\n        } catch (RuntimeException e) {\n            db.rollback();                                          // một hàng lệch: bỏ cả transaction\n            throw e;\n        }\n    }\n\n    private void verify(Upd u, int rowCount) {\n        if (rowCount == FakeDb.SUCCESS_NO_INFO) { unverified++; return; }   // không biết số hàng\n        if (rowCount != 1) throw new StaleStateException(u.id, rowCount);\n    }\n}\n",
      hints: [
        'Dùng {{pending.subList(from, Math.min(from + batchSize, pending.size()))}} để cắt lô; lô cuối có thể ngắn hơn.',
        'Gom phần kiểm tra vào một method {{verify(upd, rowCount)}} dùng chung cho cả nhánh batch và nhánh từng câu.',
        'Bọc toàn bộ trong {{try/catch (RuntimeException e)}}: rollback rồi ném lại đúng exception đó.'
      ],
      explain: `**Tóm tắt lời giải:** begin, gửi theo lô hoặc từng câu, kiểm tra từng row count ngay khi nhận, lệch thì rollback và ném, cuối cùng commit.

- {{conflict_in_batch_rolls_back}}: hàng 31 nằm ở lô 1; phần tử của nó bằng 0 nên exception nổ sau đúng 1 round trip, và rollback đưa 49 hàng còn lại của lô 1 về version 0. Đó là hành vi của transaction thật: các câu đã chạy trong lô cũng bị huỷ.
- {{conflict_in_second_batch}}: lô 1 đã "thành công" vẫn bị rollback, lô 3 không được gửi. Đây là lý do chunk nhỏ giúp retry rẻ.
- {{no_info_driver_misses_conflict}}: không có exception, {{unverified}} bằng 120, giá của sản phẩm 31 vẫn là 1500 do admin đặt: job tin rằng đã đổi 120 giá nhưng thật ra chỉ đổi 119. Đây chính là rủi ro khi driver trả -2.
- {{disabled_flag_detects_on_old_driver}}: tắt batch cho dữ liệu versioned, mỗi câu một round trip nhưng row count chính xác, xung đột lại được phát hiện.

Lỗi hay gặp: kiểm tra row count sau khi đã gửi hết mọi lô (gửi thừa câu khi đã biết phải rollback); quên rollback trước khi ném; coi -2 là lỗi (với driver cũ, job sẽ luôn thất bại) hoặc coi -2 là "1 hàng" rồi tin rằng đã kiểm tra.`
    }
  ],
  check: [
    {
      q: 'Một lô 4 câu UPDATE của entity có {{@Version}} nhận {{executeBatch()}} trả về [1, 1, 0, 1]. Hibernate làm gì?',
      options: [
        'Commit 3 câu thành công, bỏ qua câu thứ ba',
        'Ném StaleStateException (Spring dịch thành một OptimisticLockingFailureException) và transaction rollback cả 4 câu',
        'Tự retry câu thứ ba với version mới',
        'Chỉ ghi log debug vì đang chạy batch'
      ],
      answer: 1,
      explain: 'Phần tử 0 nghĩa là câu thứ ba không khớp version (hoặc hàng đã bị xoá), Hibernate ném StaleStateException và transaction rollback toàn bộ, không có commit một phần. Hibernate không tự retry vì không biết ý định nghiệp vụ; log debug chỉ dành cho phần tử -2 (SUCCESS_NO_INFO), không phải 0.'
    },
    {
      q: 'Driver trả -2 ({{SUCCESS_NO_INFO}}) cho mọi phần tử của batch UPDATE versioned. Hệ quả và cách xử lý?',
      options: [
        'Hibernate coi -2 là lỗi và luôn rollback; cần bỏ @Version',
        'Hibernate coi -2 là 1 hàng nên vẫn kiểm tra đúng',
        'Không ảnh hưởng vì version đã được kiểm tra lúc SELECT',
        'Hibernate không biết câu nào khớp nên xung đột lọt qua; trên Hibernate 6.x đặt hibernate.jdbc.batch_versioned_data=false để chạy từng câu'
      ],
      answer: 3,
      explain: 'Với -2, Hibernate chỉ ghi log debug và đi tiếp, nên UPDATE khớp 0 hàng không bị phát hiện. Trên Hibernate 6.x, batch_versioned_data=false buộc UPDATE versioned chạy bằng executeUpdate từng câu, luôn có row count thật; Hibernate 7 đã bỏ cấu hình này, nên phải tắt batch cho phần ghi đó hoặc nâng cấp driver. Hibernate không coi -2 là lỗi, cũng không coi là 1 hàng; version không được kiểm tra lúc SELECT mà ở điều kiện WHERE của câu UPDATE.'
    },
    {
      q: 'Job đổi giá 30.000 sản phẩm trong một transaction, batch_size 50. Một sản phẩm bị admin sửa giữa chừng. Kết quả và thiết kế tốt hơn?',
      options: [
        'Cả 30.000 thay đổi bị rollback; nên chia chunk, mỗi chunk một transaction và retry theo chunk',
        'Chỉ lô 50 câu chứa sản phẩm đó bị rollback',
        'Chỉ sản phẩm đó bị bỏ qua, phần còn lại commit',
        'Không có lỗi vì batch bỏ qua kiểm tra version'
      ],
      answer: 0,
      explain: 'Rollback áp dụng cho cả transaction, không theo lô JDBC; lô chỉ là cách gửi câu qua mạng. Hibernate không bỏ qua riêng một hàng rồi commit phần còn lại; batch vẫn kiểm tra row count từng phần tử. Chunk nhỏ, mỗi chunk một transaction, giới hạn phạm vi rollback và làm retry rẻ.'
    },
    {
      q: 'Vì sao bật {{@DynamicUpdate}} có thể làm batch UPDATE kém hiệu quả?',
      options: [
        'Vì @DynamicUpdate tắt hẳn kiểm tra version',
        'Vì @DynamicUpdate buộc mỗi UPDATE chạy trong transaction riêng',
        'Vì mỗi entity sinh câu SQL theo tập cột đã đổi, nên Hibernate 6.6 và 7 không đưa UPDATE của entity đó vào JDBC batch',
        'Vì @DynamicUpdate chỉ hoạt động với IDENTITY'
      ],
      answer: 2,
      explain: 'Batch của JDBC dựa trên một PreparedStatement với nhiều bộ tham số, nên các câu phải cùng chuỗi SQL. Chuỗi SQL của @DynamicUpdate đổi theo tập cột đã đổi, nên Hibernate 6.6 và 7 chạy UPDATE của entity đó từng câu, mỗi câu một round trip. @DynamicUpdate vẫn giữ điều kiện version, không đổi ranh giới transaction và không liên quan cách sinh id.'
    }
  ],
  related: ['jpa-076', 'jpa-024', 'jpa-034', 'jpa-004'],
  tags: ['optimistic locking', '@Version', 'JDBC batch', 'batch_versioned_data', 'StaleStateException', 'executeBatch']
},
);

