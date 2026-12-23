/* Topic python — Python 3.10 cho data: core từ cơ bản đến nâng cao, pandas, NumPy, Polars (lazy, expression), python-oracledb, test, CI/CD cơ bản. Format: AGENTS.md mục 4–6. */
(window.QUESTIONS = window.QUESTIONS || []).push(
  {
    id: 'python-001',
    topic: 'python',
    level: 'mid',
    q: 'Bạn đến từ Java. Hãy giải thích mô hình "name binding" của Python: mutable vs immutable, truyền tham số kiểu gì, và vì sao {{def add(item, acc=[])}} là một bug kinh điển? Bạn sửa thế nào?',
    a: `**Tóm tắt:** Trong Python mọi thứ là object, biến chỉ là **tên gắn (bind) vào object**; truyền tham số là "call by sharing" — hàm nhận cùng tham chiếu, giống Java truyền reference by value. Object **immutable** (int, str, tuple, frozenset) không đổi được nên mọi "sửa" tạo object mới; object **mutable** (list, dict, set) bị sửa tại chỗ và mọi tên trỏ tới nó đều thấy. Default argument được **tính một lần lúc chạy lệnh def**, nên {{acc=[]}} là một list dùng chung cho mọi lần gọi — sửa bằng {{acc=None}} rồi tạo list mới trong thân hàm.

### Cơ chế: tên, object và tham chiếu
- Mỗi object có identity ({{id(x)}}), type và value. Lệnh {{a = b}} không copy gì cả, chỉ cho tên {{a}} trỏ vào cùng object với {{b}}.
- {{==}} so sánh giá trị (gọi {{__eq__}}), {{is}} so sánh identity — giống {{equals}} và {{==}} trong Java. CPython cache int nhỏ (-5..256) nên {{a is b}} đôi khi True với số nhỏ: **không bao giờ** dùng {{is}} để so số hay chuỗi, chỉ dùng cho {{None}}.
- Với immutable, {{x += 1}} gắn {{x}} vào object mới. Với list, {{lst += [1]}} gọi {{__iadd__}} và **sửa tại chỗ** — mọi tên khác trỏ vào list đó đều thấy thay đổi.
- Tuple là immutable nhưng **chứa** được list mutable: {{t = ([], 1)}} rồi {{t[0].append(5)}} vẫn chạy. Tuple chứa list thì không hash được, nên không làm key dict được.

### Vì sao default argument mutable là bug
Lệnh {{def}} là câu lệnh chạy lúc import module: Python tạo function object và **đánh giá giá trị default ngay lúc đó**, lưu vào {{func.__defaults__}}. Mọi lần gọi không truyền {{acc}} đều dùng lại đúng list ấy.

~~~text
def add_bad(item, acc=[]):        # [] tạo MỘT lần khi def chạy
    acc.append(item)
    return acc

add_bad("A")   # ['A']
add_bad("B")   # ['A', 'B']  <- dữ liệu rò từ lần gọi trước!

def add_ok(item, acc=None):       # sentinel None (immutable)
    if acc is None:
        acc = []                  # list mới cho mỗi lần gọi
    acc.append(item)
    return acc

import copy
row = {"sku": "A1", "lots": [10, 20]}
shallow = copy.copy(row)          # dict mới, nhưng "lots" vẫn dùng chung
deep = copy.deepcopy(row)         # copy đệ quy, độc lập hoàn toàn
shallow["lots"].append(30)        # row["lots"] cũng thành [10, 20, 30]
~~~

### So sánh nhanh với Java

| Khía cạnh | Java | Python |
|---|---|---|
| Biến | có kiểu tĩnh, primitive hoặc reference | tên không kiểu, luôn trỏ tới object |
| Truyền tham số | value (primitive) / reference by value | call by sharing (luôn là tham chiếu) |
| String | immutable | immutable |
| Default param | không có (dùng overload) | có, tính một lần lúc def |
| So sánh | equals vs == | == vs is |
| Copy | clone / copy constructor | copy.copy / copy.deepcopy / list(x) |

### Pitfall thực tế
- Closure trong vòng lặp bắt **biến**, không bắt giá trị: {{[lambda: i for i in range(3)]}} gọi ra đều là 2 — sửa bằng {{lambda i=i: i}}.
- {{[[0] * 3] * 3}} tạo 3 tham chiếu tới **cùng một** list con; dùng {{[[0] * 3 for _ in range(3)]}}.
- Hàm nhận DataFrame/dict rồi sửa tại chỗ khiến caller bị ảnh hưởng ngầm; quy ước rõ: hoặc trả object mới, hoặc tên hàm nói rõ là sửa tại chỗ.

### Ví dụ đời thực
Công ty hư cấu **Sao Việt Logistics** viết hàm {{build_pick_list(order, lines=[])}} gom dòng hàng cho phiếu xuất kho. Chạy trong worker xử lý 12.000 đơn/ngày, phiếu thứ hai bắt đầu chứa dòng của phiếu đầu; cuối ngày 37 phiếu có hàng của đơn khác, kho xuất sai 1.900 sản phẩm. Điều tra: log cho thấy độ dài {{lines}} tăng dần qua mỗi lần gọi; {{build_pick_list.__defaults__}} chứa list khổng lồ. Sửa thành {{lines=None}}, thêm rule **B006** của ruff (cấm mutable default) vào CI. Sau đó 0 phiếu sai trong 3 tháng và rule bắt thêm 4 chỗ tương tự ở repo khác.

### Trả lời mẫu khi phỏng vấn
"Trong Python biến chỉ là cái tên gắn vào object, không phải hộp chứa giá trị. Khi truyền tham số, hàm nhận cùng object đó, gọi là call by sharing, khá giống Java truyền reference by value. Điểm quan trọng là object mutable hay immutable: int, str, tuple không đổi được nên mọi phép sửa tạo object mới; còn list, dict, set bị sửa tại chỗ và ai giữ tham chiếu cũng thấy thay đổi. Bug default argument mutable xuất phát từ chỗ default được tính đúng một lần khi lệnh def chạy lúc import, lưu trong __defaults__. Nên acc bằng list rỗng thực chất là một list dùng chung cho mọi lần gọi, dữ liệu rò từ lần trước sang lần sau. Cách sửa chuẩn là dùng None làm sentinel rồi tạo list mới trong thân hàm. Tôi cũng bật rule B006 của ruff trong CI để chặn từ lúc review. Ngoài ra tôi phân biệt rõ is với ==, chỉ dùng is cho None, và cẩn thận shallow copy với dict lồng list vì phần con vẫn dùng chung."

> Senior tip: Bật linter (ruff với bộ rule B của flake8-bugbear) ngay từ ngày đầu migrate: nó bắt mutable default, closure trong loop và so sánh bằng is — ba bẫy mà dev Java chuyển sang gần như ai cũng dính ít nhất một lần.`,
    follow: [
      'Vì sao tuple chứa list không làm key của dict được? Hash liên quan thế nào tới immutability?',
      'Khi hàm nhận DataFrame rồi sửa cột, caller có bị ảnh hưởng không? Bạn quy ước code thế nào?',
      'copy.copy và copy.deepcopy khác nhau ra sao với dict lồng list? deepcopy có chi phí gì?'
    ],
    tags: ['python', 'mutable', 'immutable', 'default-argument', 'reference']
  },
  {
    id: 'python-002',
    topic: 'python',
    level: 'mid',
    q: 'Bạn cần đọc một file CSV 20 GB xuất từ Oracle (lịch sử nhập xuất kho) trên máy có 8 GB RAM để lọc và tổng hợp. Comprehension, generator, iterator và {{yield}} giúp gì? Khi nào list comprehension lại là lựa chọn sai?',
    a: `**Tóm tắt:** List comprehension tạo **toàn bộ list trong RAM ngay lập tức**; generator (hàm có {{yield}} hoặc generator expression trong ngoặc tròn) sinh **từng phần tử khi được hỏi**, nên bộ nhớ gần như hằng số bất kể file lớn bao nhiêu. Với file 20 GB, đọc theo dòng bằng chuỗi generator (đọc → parse → lọc → gom) để chỉ giữ kết quả tổng hợp trong RAM; list comprehension chỉ hợp khi dữ liệu vừa RAM và cần duyệt nhiều lần.

### Iterator protocol
- **Iterable** là object có {{__iter__}} trả về iterator (list, dict, file, range).
- **Iterator** có {{__next__}} trả phần tử tiếp theo, hết thì ném {{StopIteration}}. Vòng {{for}} chỉ là cú pháp gọi {{iter()}} rồi lặp {{next()}}.
- File object là iterator theo dòng: {{for line in f}} đọc từng dòng qua buffer, không nạp cả file.

### Generator hoạt động thế nào
Gọi hàm có {{yield}} **không chạy thân hàm**, mà trả về generator object. Mỗi lần {{next()}}, hàm chạy tới {{yield}} kế tiếp, trả giá trị rồi **đóng băng frame** (biến local, vị trí dòng) cho tới lần gọi sau. Vì vậy pipeline nhiều tầng generator chỉ giữ đúng một dòng đang xử lý — giống Java Stream lazy, nhưng là cơ chế ngôn ngữ.

~~~text
import csv
from collections import defaultdict
from itertools import islice

def read_rows(path):
    with open(path, newline="", encoding="utf-8") as f:
        yield from csv.DictReader(f)      # mỗi lần chỉ một dòng

def outbound_only(rows):
    return (r for r in rows if r["move_type"] == "OUT")  # generator expression

def total_by_sku(rows):
    totals = defaultdict(int)             # chỉ giữ kết quả gom
    for r in rows:
        totals[r["sku"]] += int(r["qty"])
    return totals

rows = outbound_only(read_rows("stock_moves.csv"))
print(list(islice(rows, 3)))              # xem thử 3 dòng, không đọc hết file
result = total_by_sku(rows)               # bộ nhớ ~ số SKU, không ~ số dòng

skus = {r["sku"] for r in islice(read_rows("stock_moves.csv"), 1000)}  # set comprehension
~~~

### Bảng so sánh

| Cấu trúc | Khi tạo | Bộ nhớ | Duyệt lại | Dùng khi |
|---|---|---|---|---|
| list comprehension | tính hết ngay | O(n) | được nhiều lần | dữ liệu nhỏ, cần index, sort |
| generator expression | lazy | O(1) | **một lần** | pipeline 1 chiều, dữ liệu lớn |
| hàm yield | lazy, có state | O(1) | một lần | logic phức tạp, cần try/with |
| dict / set comprehension | tính hết ngay | O(số key) | nhiều lần | lookup, khử trùng |

### Pitfall
- **Generator chỉ dùng được một lần**: duyệt lần hai trả về rỗng, không báo lỗi. Bug hay gặp: {{len(list(gen))}} để log rồi xử lý tiếp thì gen đã cạn.
- {{with open}} bên trong generator: file chỉ đóng khi generator chạy hết hoặc bị đóng; nếu dừng giữa chừng, gọi {{gen.close()}} hoặc dùng {{contextlib.closing}}.
- {{sum([x for x in ...])}} tạo list thừa; viết {{sum(x for x in ...)}}.
- Với dữ liệu bảng lớn, generator thuần Python vẫn chậm (~1–2 triệu dòng/giây). Khi cần tốc độ, dùng {{pl.scan_csv}} của Polars: vẫn streaming nhưng chạy native đa luồng.

### Ví dụ đời thực
**MekongMart** (hư cấu) có script đối soát tồn kho: {{rows = [r for r in csv.DictReader(f)]}} trên file 6 GB, 45 triệu dòng. Trên VM 8 GB, process bị OOM killer giết sau 11 phút. Điều tra bằng {{tracemalloc}}: mỗi dòng dạng dict tốn ~600 byte, 45 triệu dòng cần ~27 GB. Viết lại thành chuỗi generator như trên: peak RAM còn 180 MB, chạy 9 phút. Bước tiếp theo chuyển sang {{pl.scan_csv(...).filter(...).group_by("sku").agg(...)}}: còn 40 giây.

### Trả lời mẫu khi phỏng vấn
"List comprehension tính toàn bộ kết quả ngay và giữ hết trong RAM, nên với file 20 GB trên máy 8 GB nó sẽ OOM. Generator thì lazy: hàm có yield khi được gọi chỉ trả về generator object, mỗi lần next nó chạy tới yield tiếp theo rồi đóng băng frame lại. Nhờ vậy tôi dựng pipeline nhiều tầng: một generator đọc từng dòng CSV, một generator expression lọc dòng xuất kho, cuối cùng một vòng for gom tổng theo SKU vào dict. Bộ nhớ chỉ tỉ lệ với số SKU chứ không với số dòng. Cần nhớ generator chỉ duyệt được một lần, nên đừng gọi list trên nó để log rồi xử lý tiếp. Nếu file đóng trong generator thì phải đảm bảo generator chạy hết hoặc được close. List comprehension vẫn là lựa chọn tốt khi dữ liệu nhỏ và cần duyệt nhiều lần hay sort. Còn khi cần cả tiết kiệm RAM lẫn tốc độ, tôi chuyển sang scan_csv của Polars vì nó streaming và chạy native đa luồng, nhanh hơn generator thuần Python hàng chục lần."

> Senior tip: Trước khi tối ưu, đo bằng {{tracemalloc}} hoặc {{/usr/bin/time -v}} để biết peak RAM thật; một dict Python cho mỗi dòng tốn gấp 10–20 lần kích thước dòng trong file, đó thường là thủ phạm chứ không phải bản thân file.`,
    follow: [
      'Làm sao xử lý theo batch 10.000 dòng từ một generator (gợi ý itertools.islice)?',
      'yield from khác gì vòng for ... yield? Generator có nhận giá trị bằng send được không?',
      'Khi nào bạn bỏ generator thuần Python để chuyển sang Polars scan_csv?'
    ],
    tags: ['python', 'generator', 'iterator', 'yield', 'comprehension', 'memory']
  },
  {
    id: 'python-003',
    topic: 'python',
    level: 'senior',
    q: 'Thiết kế decorator {{retry}} cho các hàm gọi Oracle (lỗi mạng tạm thời) và một context manager quản lý connection lấy từ pool. Giải thích closure, {{functools.wraps}}, {{__enter__}}/{{__exit__}} và vì sao không nên retry mọi exception.',
    a: `**Tóm tắt:** Decorator là hàm nhận một hàm và trả về hàm bọc ngoài; nó dựa trên **closure** — hàm con nhớ biến của hàm cha sau khi hàm cha đã return. Context manager (câu lệnh {{with}}) đảm bảo **thu hồi tài nguyên** dù có exception, nhờ {{__exit__}} luôn được gọi. Retry chỉ nên áp cho lỗi **tạm thời và idempotent** (mất kết nối, timeout), với backoff + jitter và giới hạn số lần; retry lỗi logic như vi phạm constraint chỉ làm chậm và có thể ghi trùng.

### Closure và decorator
- Khi hàm con dùng biến của hàm cha, Python lưu biến đó trong **cell** gắn vào {{__closure__}} của hàm con. Hàm cha return xong, cell vẫn sống.
- {{@retry(times=3)}} thực chất là {{f = retry(times=3)(f)}}: lớp ngoài nhận tham số, lớp giữa nhận hàm, lớp trong là wrapper chạy mỗi lần gọi.
- {{functools.wraps}} chép {{__name__}}, {{__doc__}}, {{__wrapped__}} sang wrapper. Thiếu nó, log, profiler và pytest đều thấy tên "wrapper", rất khó debug.
- Muốn gán lại biến của hàm cha trong closure phải khai báo {{nonlocal}}.

~~~text
import functools, random, time, logging
import oracledb
log = logging.getLogger(__name__)

def retry(times=3, base=0.5, retry_on=(oracledb.OperationalError,)):
    def decorator(func):
        @functools.wraps(func)            # giữ tên, docstring
        def wrapper(*args, **kwargs):
            for attempt in range(1, times + 1):
                try:
                    return func(*args, **kwargs)
                except retry_on as e:     # chỉ lỗi tạm thời
                    if attempt == times:
                        raise
                    delay = base * 2 ** (attempt - 1) * random.uniform(0.5, 1.5)
                    log.warning("%s lần %d lỗi %s, chờ %.2fs", func.__name__, attempt, e, delay)
                    time.sleep(delay)     # exponential backoff + jitter
        return wrapper
    return decorator

from contextlib import contextmanager
@contextmanager
def oracle_conn(pool):
    conn = pool.acquire()                 # mượn từ pool
    try:
        yield conn
        conn.commit()                     # thân with chạy xong thì commit
    except Exception:
        conn.rollback()
        raise
    finally:
        pool.release(conn)                # luôn trả về pool
~~~

### Context manager hoạt động thế nào
{{with X as c:}} gọi {{X.__enter__()}}, gán kết quả cho {{c}}, chạy thân, rồi **luôn** gọi {{X.__exit__(exc_type, exc, tb)}}. Nếu {{__exit__}} trả True, exception bị nuốt — hiếm khi muốn vậy. {{@contextmanager}} biến một generator thành context manager: phần trước {{yield}} là enter, phần sau là exit. Với nhiều tài nguyên động, dùng {{contextlib.ExitStack}}. Lưu ý: connection của python-oracledb cũng tự là context manager ({{with pool.acquire() as conn}}), nhưng khi thoát nó đóng/trả connection chứ **không** tự commit — commit phải tường minh.

### Bảng: nên retry hay không

| Lỗi | Retry? | Lý do |
|---|---|---|
| Mất kết nối, timeout mạng | có | tạm thời, lần sau có thể thành công |
| Hết connection trong pool | có, ít lần | tải tạm thời; nhưng cần xem pool size |
| ORA-00001 unique constraint | không | lỗi dữ liệu, retry vẫn lỗi |
| ORA-00060 deadlock | có, sau rollback | Oracle đã chọn một bên làm victim |
| Lỗi SQL, sai quyền | không | lỗi lập trình/cấu hình |

Chỉ retry một **đơn vị idempotent**: nếu INSERT đã commit nhưng mất kết nối trước khi nhận phản hồi, retry sẽ ghi trùng. Cách phòng: dùng MERGE theo khoá nghiệp vụ hoặc bảng đánh dấu batch đã nạp.

### Ví dụ đời thực
**TanPhat Supply** (hư cấu) có job nạp phiếu nhập kho mỗi 15 phút vào Oracle qua VPN. Mỗi tuần 5–6 lần VPN chập chờn 10–20 giây khiến job fail và người trực phải chạy tay. Đội thêm {{@retry(times=4, base=2)}} cho hàm đọc và hàm MERGE (idempotent theo mã phiếu), cùng context manager trả connection về pool. Kết quả: 0 lần chạy tay trong 2 tháng; log cho thấy 31 lần retry thành công ở lần thứ 2 hoặc 3. Một lần ORA-00001 do dữ liệu nguồn trùng thì fail ngay, đúng thiết kế.

### Trả lời mẫu khi phỏng vấn
"Decorator trong Python là hàm nhận hàm và trả về hàm bọc, nó dựa vào closure: hàm wrapper nhớ các biến như số lần retry dù hàm ngoài đã return. Decorator có tham số thì có ba lớp: lớp nhận cấu hình, lớp nhận hàm và wrapper. Tôi luôn dùng functools.wraps để giữ tên và docstring, nếu không log và profiler chỉ thấy chữ wrapper. Với retry cho Oracle, tôi chỉ bắt các lỗi tạm thời như OperationalError, dùng exponential backoff có jitter để tránh nhiều worker cùng đập lại một lúc, và giới hạn số lần. Lỗi như unique constraint thì không retry vì lần sau vẫn lỗi. Quan trọng nhất là thao tác được retry phải idempotent, ví dụ MERGE theo khoá nghiệp vụ, vì có thể commit đã thành công mà client không nhận được phản hồi. Về quản lý connection, tôi viết context manager bằng contextmanager: lấy connection từ pool, yield, commit khi thành công, rollback khi lỗi và luôn release trong finally, nên không bao giờ rò connection."

> Senior tip: Đừng tự viết retry ở mọi tầng — retry trong hàm, trong job và trong scheduler nhân lên thành 4 x 4 x 3 = 48 lần đập vào DB đang quá tải. Chọn đúng một tầng retry và ghi rõ trong tài liệu vận hành.`,
    follow: [
      'Decorator này có dùng được cho hàm async không? Bạn sẽ sửa gì?',
      'Khác biệt giữa class có __enter__/__exit__ và @contextmanager? Khi nào dùng ExitStack?',
      'Làm sao để retry an toàn khi INSERT có thể đã commit nhưng client mất phản hồi?'
    ],
    tags: ['python', 'decorator', 'closure', 'context-manager', 'retry', 'oracledb']
  },
  {
    id: 'python-004',
    topic: 'python',
    level: 'senior',
    q: 'GIL là gì và vì sao Python vẫn có threading? Với pipeline vừa đọc nhiều bảng Oracle (I/O) vừa biến đổi dữ liệu nặng (CPU), bạn chọn threading, multiprocessing hay asyncio cho từng phần?',
    a: `**Tóm tắt:** GIL (Global Interpreter Lock) của CPython cho phép **chỉ một thread chạy bytecode Python tại một thời điểm**, nên threading không tăng tốc code CPU thuần Python. Nhưng thread **nhả GIL khi chờ I/O** (socket, đọc file) và khi gọi vào thư viện native có nhả GIL (NumPy, Polars, driver DB), nên threading vẫn rất hợp cho I/O. CPU nặng viết bằng Python thuần → multiprocessing; rất nhiều I/O đồng thời → asyncio; còn biến đổi dữ liệu thì tốt nhất đẩy xuống Polars/NumPy vốn tự chạy đa luồng native.

### Vì sao có GIL
CPython quản lý bộ nhớ bằng **reference counting**: mỗi object có bộ đếm, tăng/giảm liên tục. Nếu nhiều thread sửa bộ đếm song song mà không khoá, object bị giải phóng sai. Thay vì khoá từng object (chậm), CPython dùng một khoá toàn cục. Đổi lại, code đơn luồng nhanh và extension C dễ viết. Thread đang chạy sẽ nhả GIL định kỳ (mặc định mỗi 5 ms, {{sys.getswitchinterval()}}) hoặc khi gọi I/O blocking. Python 3.13 có bản build **free-threaded** thử nghiệm (PEP 703); dự án dùng 3.10 thì vẫn có GIL.

### Ba mô hình

| Tiêu chí | threading | multiprocessing | asyncio |
|---|---|---|---|
| Song song CPU thật | không (code Python) | có, mỗi process một GIL | không |
| Hợp với | I/O blocking, driver sync | CPU-bound Python thuần | hàng nghìn I/O đồng thời |
| Chi phí | thấp, chung bộ nhớ | cao: fork/spawn, pickle dữ liệu | rất thấp mỗi task |
| Chia sẻ dữ liệu | trực tiếp (cần lock) | qua pickle/shared memory | trong một thread |
| Yêu cầu | không | hàm/dữ liệu pickle được | thư viện phải async |

### Áp dụng cho pipeline Oracle → Polars
- **Đọc 8 bảng Oracle song song**: {{ThreadPoolExecutor}}, mỗi thread một connection từ pool. Driver chờ mạng thì nhả GIL nên 8 query chạy song song thật phía DB. python-oracledb 2.x cũng có API async ({{oracledb.connect_async}}) nếu cả service là asyncio.
- **Biến đổi dữ liệu**: viết bằng biểu thức Polars; engine Rust tự chia việc cho mọi core, không bị GIL. Đừng bọc thêm multiprocessing quanh Polars, sẽ tranh core và tốn pickle.
- **Logic Python thuần nặng CPU** (ví dụ tính toán từng dòng không vector hoá được): {{ProcessPoolExecutor}}, chia theo partition (kho, tháng), truyền đường dẫn file thay vì DataFrame lớn để tránh pickle.

~~~text
from concurrent.futures import ThreadPoolExecutor, ProcessPoolExecutor
import polars as pl

TABLES = ["INV_ONHAND", "PO_LINE", "SO_LINE", "STOCK_MOVE"]

def extract(table):                    # I/O: driver nhả GIL khi chờ mạng
    with pool.acquire() as conn:
        return table, read_table_to_polars(conn, table)

with ThreadPoolExecutor(max_workers=4) as ex:
    frames = dict(ex.map(extract, TABLES))

# CPU: Polars đã đa luồng native, KHÔNG cần process pool
result = frames["STOCK_MOVE"].group_by("sku").agg(pl.col("qty").sum())

def heavy_python(path):                # chỉ khi bắt buộc logic Python thuần
    ...
if __name__ == "__main__":             # cần trên Windows/macOS (spawn)
    with ProcessPoolExecutor() as ex:
        list(ex.map(heavy_python, ["wh01.parquet", "wh02.parquet"]))
~~~

### Pitfall
- Số thread đọc DB không nên vượt {{max}} của pool, nếu không thread chờ connection thay vì chờ DB.
- multiprocessing trên Linux mặc định fork: process con kế thừa connection mở của cha → lỗi khó hiểu. Tạo connection **bên trong** process con.
- Gọi hàm blocking (driver sync, {{time.sleep}}) trong coroutine asyncio sẽ chặn cả event loop; dùng {{asyncio.to_thread}}.

### Ví dụ đời thực
**Hải Đăng Retail** (hư cấu) có job ETL đọc tuần tự 6 bảng Oracle (tổng 38 triệu dòng) rồi xử lý bằng vòng for trên pandas, mất 52 phút. Đội thử multiprocessing cho cả job: còn 41 phút nhưng RAM gấp 4 vì mỗi process giữ bản copy. Phương án cuối: ThreadPool 6 thread cho phần extract (18 phút xuống 4 phút), viết lại transform bằng Polars expression (30 phút xuống 2,5 phút). Tổng còn 8 phút, RAM giảm 60%.

### Trả lời mẫu khi phỏng vấn
"GIL là khoá toàn cục của CPython, nó tồn tại vì CPython quản lý bộ nhớ bằng reference counting và khoá toàn cục đơn giản, nhanh hơn khoá từng object. Hệ quả là chỉ một thread chạy bytecode Python tại một thời điểm, nên threading không tăng tốc code CPU thuần Python. Tuy nhiên thread nhả GIL khi chờ I/O và khi chạy trong thư viện native như NumPy, Polars hay driver Oracle. Vì vậy với phần extract đọc nhiều bảng, tôi dùng ThreadPoolExecutor, mỗi thread một connection từ pool, số thread không vượt kích thước pool. Phần transform tôi viết bằng Polars expression vì engine Rust đã tự song song trên mọi core, không cần thêm process. Chỉ khi có logic Python thuần nặng CPU không vector hoá được tôi mới dùng ProcessPoolExecutor, chia theo partition và truyền đường dẫn file để tránh chi phí pickle. asyncio tôi chọn khi service phải xử lý hàng nghìn kết nối I/O đồng thời và thư viện hỗ trợ async, ví dụ python-oracledb từ bản 2 có API async ở thin mode."

> Senior tip: Trước khi chọn mô hình, xem {{top}} hoặc {{py-spy top}}: nếu process đứng ở 100% một core thì là CPU-bound Python; nếu CPU thấp mà vẫn chậm thì đang chờ I/O — hai bệnh có hai thuốc khác nhau.`,
    follow: [
      'Vì sao bọc multiprocessing quanh code Polars thường làm chậm đi?',
      'Fork vs spawn trong multiprocessing khác nhau thế nào và ảnh hưởng gì tới connection DB?',
      'Bạn gọi một hàm sync blocking trong ứng dụng asyncio thế nào cho đúng?'
    ],
    tags: ['python', 'gil', 'threading', 'multiprocessing', 'asyncio', 'concurrency']
  },
  {
    id: 'python-005',
    topic: 'python',
    level: 'senior',
    q: 'Code data pipeline Python của team đang toàn dict lồng dict và lỗi KeyError chỉ lộ ra lúc chạy đêm. Bạn dùng type hints Python 3.10 (cú pháp {{X | None}}, match-case, dataclass, Protocol) và mypy thế nào để code dễ bảo trì như Java?',
    a: `**Tóm tắt:** Type hints **không được kiểm tra lúc chạy** — chúng là chú thích để công cụ tĩnh (mypy, pyright) và IDE bắt lỗi trước khi chạy. Kết hợp {{@dataclass}} cho bản ghi có cấu trúc thay vì dict, {{Protocol}} cho interface theo kiểu duck typing, cú pháp union {{X | None}} (PEP 604) và {{match}} (PEP 634) cho rẽ nhánh theo cấu trúc, rồi chạy mypy trong CI, ta có độ an toàn gần với Java mà vẫn giữ tính linh hoạt của Python.

### Cơ chế
- Annotation được lưu trong {{__annotations__}}, interpreter bỏ qua khi thực thi. {{def f(x: int)}} vẫn nhận chuỗi nếu bạn truyền chuỗi — chỉ mypy mới báo lỗi.
- Python 3.10 cho phép viết {{int | None}} thay cho {{Optional[int]}} và dùng {{list[str]}}, {{dict[str, int]}} trực tiếp (generic builtins từ 3.9).
- {{dataclass}} sinh {{__init__}}, {{__repr__}}, {{__eq__}} từ annotation. 3.10 thêm {{slots=True}} (tiết kiệm RAM, chặn gán thuộc tính lạ) và {{kw_only=True}}. {{frozen=True}} tạo bản ghi bất biến, giống Java record.
- {{Protocol}} (structural typing): class nào có đúng method là thoả, không cần kế thừa — giống interface nhưng kiểm tra theo hình dạng.
- {{match}} không phải switch: nó so khớp **cấu trúc** (class pattern, mapping pattern, guard {{if}}).

~~~text
from dataclasses import dataclass
from decimal import Decimal
from typing import Protocol
import polars as pl

@dataclass(frozen=True, slots=True)
class StockMove:
    sku: str
    warehouse: str
    qty: int
    move_type: str               # "IN" | "OUT" | "ADJ"
    unit_cost: Decimal | None = None

class MoveSource(Protocol):      # interface theo hình dạng
    def fetch(self, since: str) -> pl.DataFrame: ...

def signed_qty(m: StockMove) -> int:
    match m:
        case StockMove(move_type="IN", qty=q):
            return q
        case StockMove(move_type="OUT", qty=q):
            return -q
        case StockMove(move_type="ADJ", qty=q) if q != 0:
            return q
        case _:
            raise ValueError(f"move_type lạ: {m.move_type}")

def load(src: MoveSource, since: str) -> pl.DataFrame:
    return src.fetch(since)      # mypy kiểm tra src có fetch đúng chữ ký
~~~

### Bảng: chọn cấu trúc dữ liệu

| Cấu trúc | Kiểm tra kiểu | Validate runtime | Hiệu năng | Dùng khi |
|---|---|---|---|---|
| dict | không | không | nhanh | dữ liệu tạm, JSON thô |
| TypedDict | mypy | không | như dict | giữ dạng dict nhưng có schema |
| dataclass | mypy | không | tốt, slots tiết kiệm | bản ghi nội bộ, config |
| pydantic model | mypy | có | chậm hơn | ranh giới hệ thống: API, file config |
| DataFrame + schema | schema cột | có (dtype) | rất tốt với nhiều dòng | dữ liệu bảng hàng triệu dòng |

Nguyên tắc: **validate ở ranh giới** (đọc file, gọi API) rồi bên trong dùng kiểu đã chắc chắn. Với dữ liệu bảng, đừng biến từng dòng thành dataclass — khai báo schema Polars khi đọc (tham số {{schema}} hoặc {{schema_overrides}}, ví dụ sku là {{pl.String}}, qty là {{pl.Int64}}) và kiểm tra cột ở đầu pipeline.

### Cấu hình mypy trong CI
~~~bash
uv add --dev mypy
mypy --strict src/pipeline      # strict cho code mới
# pyproject.toml: [tool.mypy] python_version = "3.10", disallow_untyped_defs = true
~~~
Codebase cũ: bật strict theo từng package, các module cũ dùng {{ignore_errors}} rồi gỡ dần — đừng bật toàn bộ một lần ra 2.000 lỗi rồi bỏ cuộc.

### Ví dụ đời thực
**Hoàng Long Distribution** (hư cấu) có 14 job nạp dữ liệu mua hàng, truyền dict giữa các hàm. Mỗi tháng trung bình 3 lần job đêm fail vì KeyError ({{"po_no"}} đổi thành {{"po_number"}} ở một nhánh). Đội chuyển bản ghi đơn mua sang dataclass frozen, định nghĩa Protocol cho các nguồn, thêm mypy strict cho package mới. Lần chạy mypy đầu tìm ra 41 lỗi tiềm ẩn, trong đó 6 lỗi {{None}} chưa xử lý. Ba tháng sau: 0 lần fail do sai tên/kiểu, thời gian review PR giảm khoảng 30% vì chữ ký hàm tự giải thích.

### Trả lời mẫu khi phỏng vấn
"Điều đầu tiên tôi nói rõ với team là type hints không chạy lúc runtime, chúng phục vụ mypy và IDE. Giá trị thật đến khi mypy chạy trong CI. Với pipeline đang dùng dict lồng nhau, tôi chuyển các bản ghi nghiệp vụ như dòng đơn mua hay phiếu xuất kho sang dataclass, thường là frozen và slots, để có constructor rõ ràng, so sánh đúng và mypy bắt sai tên trường. Với các nguồn dữ liệu, tôi định nghĩa Protocol có method fetch, nên Oracle source hay file source đều thay thế nhau được mà không cần kế thừa, test cũng dễ fake. Python 3.10 cho cú pháp gọn: int hoặc None viết bằng dấu gạch đứng, và match-case để rẽ nhánh theo cấu trúc, kèm nhánh mặc định ném lỗi để không bỏ sót loại giao dịch mới. Với dữ liệu hàng triệu dòng tôi không biến từng dòng thành object mà khai báo schema Polars và validate ở ranh giới. Cuối cùng, bật strict theo từng package mới thay vì cả repo, để team không bị ngợp."

> Senior tip: Một nhánh {{case _: raise}} trong mọi match trên mã nghiệp vụ (loại giao dịch kho, trạng thái đơn) đáng giá hơn mọi annotation — khi nghiệp vụ thêm mã mới, job fail ngay ở test thay vì âm thầm tính sai tồn kho.`,
    follow: [
      'TypedDict, dataclass và pydantic khác nhau thế nào? Khi nào bạn chọn mỗi loại?',
      'Protocol khác abstract base class (ABC) ở điểm nào?',
      'Làm sao áp mypy dần dần cho một codebase cũ không có type hints?'
    ],
    tags: ['python', 'type-hints', 'mypy', 'dataclass', 'protocol', 'match-case']
  },
  {
    id: 'python-006',
    topic: 'python',
    level: 'mid',
    q: 'Bạn cần chuyển một báo cáo SQL (JOIN đơn hàng với tồn kho, GROUP BY theo kho và tháng, pivot theo nhóm hàng) sang pandas. Hãy giải thích DataFrame/index, merge, groupby/agg, pivot_table và các bẫy SettingWithCopy, dtype object.',
    a: `**Tóm tắt:** DataFrame là tập các cột (Series) dùng chung một **index**; mỗi cột có dtype riêng. SQL JOIN tương ứng {{merge}}, GROUP BY tương ứng {{groupby().agg()}} với named aggregation, pivot tương ứng {{pivot_table}}. Hai bẫy lớn: **chained assignment** (sửa trên một view/copy không rõ ràng → SettingWithCopyWarning, dữ liệu không đổi) và cột **dtype object** (chuỗi Python, số bị đọc thành chuỗi) gây chậm và tốn RAM.

### Cơ chế bên trong
- Mỗi cột là một mảng NumPy (hoặc Arrow từ pandas 2.x); phép toán trên cột chạy vectorized. Cột chuỗi mặc định là {{object}}: mảng con trỏ tới object Python riêng lẻ → chậm và tốn RAM.
- **Index** là nhãn dòng, dùng để căn chỉnh (alignment): cộng hai Series sẽ ghép theo nhãn index, không theo vị trí. Đây là nguồn bug khi index không như mình nghĩ.
- {{loc}} chọn theo nhãn, {{iloc}} theo vị trí. Luôn dùng {{df.loc[mask, "col"] = v}} để gán có điều kiện.

### Dịch SQL sang pandas
~~~text
import pandas as pd

orders = pd.read_parquet("so_line.parquet")     # sku, wh, order_date, qty
items  = pd.read_parquet("item.parquet")        # sku, category

df = orders.merge(items, on="sku", how="left",
                  validate="many_to_one",       # báo lỗi nếu item trùng sku
                  indicator=True)               # cột _merge: left_only = thiếu master
missing = df[df["_merge"] == "left_only"]

df["month"] = df["order_date"].dt.to_period("M")
summary = (df.groupby(["wh", "month"], as_index=False)
             .agg(total_qty=("qty", "sum"),     # named aggregation
                  n_orders=("qty", "size")))

pivot = df.pivot_table(index="wh", columns="category",
                       values="qty", aggfunc="sum", fill_value=0)

# SAI: chained assignment, có thể sửa trên bản copy tạm
# df[df["qty"] < 0]["qty"] = 0
df.loc[df["qty"] < 0, "qty"] = 0                # ĐÚNG: một lệnh loc
df["category"] = df["category"].astype("category")  # giảm RAM cột lặp lại
~~~

### Bảng SQL ↔ pandas

| SQL | pandas |
|---|---|
| WHERE | {{df[mask]}} hoặc {{df.query(...)}} |
| JOIN / LEFT JOIN | {{merge(how="inner" / "left")}} |
| GROUP BY + SUM | {{groupby(...).agg(name=("col", "sum"))}} |
| HAVING | lọc trên kết quả groupby |
| PIVOT | {{pivot_table}} |
| ROW_NUMBER OVER | {{groupby(...).cumcount() + 1}} |
| SUM() OVER (PARTITION BY) | {{groupby(...)["col"].transform("sum")}} |
| NULL | NaN / NA, chú ý NaN làm int thành float |

### Bẫy hay gặp
- **SettingWithCopyWarning**: {{sub = df[df.wh == "HN"]}} rồi {{sub["qty"] = 0}} — pandas không chắc {{sub}} là view hay copy. Dùng {{.copy()}} khi tách bảng con hoặc {{loc}} trên bảng gốc. pandas 2.x có Copy-on-Write bật tuỳ chọn ({{pd.options.mode.copy_on_write = True}}), sẽ là mặc định ở pandas 3.0 và loại bỏ hẳn sự mơ hồ này.
- **merge nhân dòng**: bảng master có key trùng làm tổng số lượng tăng gấp đôi âm thầm. Luôn dùng {{validate=}} và so số dòng trước/sau.
- **NaN và int**: cột int có NULL bị đổi sang float64 ({{1001}} thành {{1001.0}}); dùng nullable dtype {{"Int64"}} hoặc dtype Arrow.
- Mã SKU dạng "00123" đọc từ CSV thành số 123: khai báo dtype string cho cột sku khi đọc (tham số {{dtype}} của {{read_csv}}).

### Ví dụ đời thực
Tại **Phúc An Pharma** (hư cấu), báo cáo tồn kho pandas lệch 8% so với SQL gốc trên Oracle. Điều tra: bảng item có 214 SKU bị trùng do lịch sử đổi nhà cung cấp, merge nhân đôi các dòng bán; thêm vào đó 3.100 mã SKU có số 0 đầu bị đọc thành int. Sửa: khử trùng master theo bản ghi hiệu lực mới nhất, thêm {{validate="many_to_one"}}, khai báo dtype string. Chuyển 4 cột chuỗi sang category giảm RAM từ 3,2 GB xuống 900 MB. Báo cáo khớp SQL 100% trên 12 tháng dữ liệu đối soát.

### Trả lời mẫu khi phỏng vấn
"DataFrame trong pandas là tập các cột, mỗi cột là một Series có dtype riêng và dùng chung index. Khi dịch SQL, JOIN thành merge, GROUP BY thành groupby kết hợp agg với named aggregation để đặt tên cột kết quả, còn pivot thì dùng pivot_table với fill_value bằng không. Window function như SUM OVER PARTITION thì dùng groupby transform. Tôi luôn đặt validate trong merge, ví dụ many_to_one, vì master trùng khoá sẽ nhân dòng và làm tổng sai mà không báo lỗi; kèm indicator để tìm dòng không khớp master. Bẫy thứ hai là chained assignment: lọc ra bảng con rồi gán thì có thể chỉ sửa trên bản copy, nên tôi gán bằng một lệnh loc, hoặc copy tường minh; pandas 2 cho bật Copy-on-Write để bỏ hẳn sự mơ hồ này. Bẫy thứ ba là dtype: chuỗi mặc định là object, tốn RAM và chậm, mã SKU có số 0 đầu bị đọc thành số, cột int có null bị thành float. Tôi khai báo dtype khi đọc, dùng category cho cột lặp lại và nullable Int64."

> Senior tip: Khi migrate báo cáo SQL, viết một bài test đối soát tự động: chạy SQL gốc trên Oracle và code mới trên cùng snapshot, so tổng theo từng kho/tháng. Khác lệch dù 0,1% cũng phải giải thích được trước khi tắt bản cũ.`,
    follow: [
      'groupby().agg và groupby().transform khác nhau thế nào? Dùng cái nào để thay SUM() OVER?',
      'Copy-on-Write trong pandas 2.x thay đổi hành vi gì?',
      'Bạn kiểm tra kết quả merge có đúng số dòng như thế nào?'
    ],
    tags: ['python', 'pandas', 'merge', 'groupby', 'pivot', 'dtype']
  },
  {
    id: 'python-007',
    topic: 'python',
    level: 'senior',
    q: 'Vì sao code NumPy vectorized nhanh hơn vòng lặp Python 50–100 lần? Giải thích ndarray, dtype, broadcasting và cho ví dụ tính giá trị tồn kho và cảnh báo dưới mức an toàn mà không dùng vòng for.',
    a: `**Tóm tắt:** {{ndarray}} lưu dữ liệu trong **một khối bộ nhớ liên tục cùng một dtype** (ví dụ int64), nên phép toán chạy trong vòng lặp C đã biên dịch, tận dụng cache CPU và SIMD. Vòng for Python thì mỗi phần tử là một object riêng, mỗi phép cộng phải tra kiểu, cấp phát object mới và qua interpreter — chậm hơn hàng chục đến hàng trăm lần. **Broadcasting** cho phép tính giữa các mảng khác shape mà không copy dữ liệu.

### Vì sao nhanh
- List Python chứa con trỏ tới các object int rải rác trên heap (mỗi int ~28 byte). ndarray int64 chứa 8 byte/phần tử, liền nhau.
- {{a + b}} trên ndarray gọi một **ufunc** viết bằng C: một vòng lặp chặt, không kiểm tra kiểu từng phần tử, không qua bytecode.
- Nhiều ufunc nhả GIL và dùng chỉ thị SIMD (AVX2/AVX-512) xử lý nhiều số một lần.

### Broadcasting
Quy tắc: so shape từ phải sang trái; hai chiều tương thích khi **bằng nhau hoặc một bên là 1**. Chiều bằng 1 được "kéo giãn" ảo (stride 0), không copy.
Ví dụ: tồn kho shape (1000 SKU, 5 kho) nhân với đơn giá shape (1000, 1) → mỗi SKU nhân với giá của nó ở mọi kho.

~~~text
import numpy as np

rng = np.random.default_rng(42)
onhand = rng.integers(0, 500, size=(1000, 5))      # SKU x kho, int64
unit_cost = rng.uniform(1, 100, size=(1000, 1))     # giá theo SKU, cột
safety = np.array([50, 80, 40, 60, 30])             # mức an toàn theo kho, shape (5,)

value = onhand * unit_cost                          # (1000,5) * (1000,1) -> (1000,5)
total_by_wh = value.sum(axis=0)                     # cộng theo cột: giá trị mỗi kho

below = onhand < safety                             # (1000,5) so với (5,) -> mask bool
status = np.where(below, "REORDER", "OK")           # thay cho if/else từng ô
sku_idx, wh_idx = np.nonzero(below)                 # toạ độ các ô cần đặt hàng

# Bẫy dtype: int32 tràn số âm thầm khi cộng giá trị lớn
q = np.array([2_000_000_000, 2_000_000_000], dtype=np.int32)
print(q.sum(dtype=np.int64))                        # chỉ định dtype tích luỹ
~~~

### Bảng so sánh (1 triệu phần tử, số liệu minh hoạ trên laptop)

| Cách làm | Thời gian | Ghi chú |
|---|---|---|
| for + list Python | ~120 ms | mỗi phần tử qua interpreter |
| list comprehension | ~70 ms | đỡ hơn nhưng vẫn là object Python |
| NumPy vectorized | ~1,5 ms | vòng lặp C, bộ nhớ liền |
| np.vectorize(func) | ~60 ms | **chỉ là vòng for trá hình**, không nhanh |

### Khi nào dùng / không dùng
- Dùng: tính toán số trên mảng đồng nhất (giá trị tồn, dự báo, ma trận khoảng cách, mô phỏng).
- Không hợp: dữ liệu bảng nhiều kiểu cột, join, group by theo khoá chuỗi → dùng Polars/pandas (bản thân chúng dùng kỹ thuật cột tương tự).
- Logic có phụ thuộc tuần tự giữa các phần tử (tồn đầu kỳ của ngày sau phụ thuộc ngày trước) đôi khi vẫn vector hoá được bằng {{cumsum}}; nếu không, cân nhắc Numba.

### Pitfall
- **Tràn số âm thầm**: int32 không báo lỗi khi tràn. Giá trị tiền tệ dùng int64 theo đơn vị nhỏ nhất hoặc float64 có kiểm soát làm tròn.
- **Slice là view**: {{sub = a[:100]}} rồi sửa {{sub}} sẽ sửa luôn {{a}}; cần {{.copy()}}.
- Broadcasting nhầm chiều: {{(1000,)}} cộng {{(1000,1)}} ra ma trận (1000,1000) tốn 8 MB thay vì lỗi — kiểm tra {{.shape}} sau mỗi bước.
- {{float}} và NaN: so sánh {{x == np.nan}} luôn False; dùng {{np.isnan}}.

### Ví dụ đời thực
**Thành Đạt Logistics** (hư cấu) tính điểm đặt hàng lại (reorder point) cho 180.000 SKU x 12 kho mỗi đêm bằng hai vòng for lồng nhau trên pandas {{iterrows}}: 47 phút. Viết lại bằng ma trận NumPy và broadcasting cho nhu cầu trung bình, độ lệch chuẩn và lead time: 2,1 giây. Một bug phát hiện khi viết test: cột số lượng nhập kiểu int32 bị tràn ở 6 SKU giá trị lớn; chuyển sang int64.

### Trả lời mẫu khi phỏng vấn
"NumPy nhanh vì ndarray lưu dữ liệu thành một khối bộ nhớ liên tục cùng một dtype, ví dụ int64 thì đúng 8 byte mỗi phần tử. Khi tôi viết a cộng b, NumPy gọi một ufunc viết bằng C, chạy vòng lặp chặt không qua interpreter, không tra kiểu từng phần tử, tận dụng cache và SIMD. Ngược lại vòng for Python thì mỗi số là một object trên heap, mỗi phép cộng phải dispatch kiểu và tạo object mới, nên chậm hơn năm mươi tới một trăm lần. Broadcasting cho phép tính giữa các mảng khác shape: so shape từ phải sang trái, chiều bằng nhau hoặc bằng một thì tương thích, chiều bằng một được kéo giãn ảo không copy. Ví dụ ma trận tồn kho SKU nhân kho nhân với vector giá dạng cột ra giá trị tồn, so với vector mức an toàn theo kho ra mask cần đặt hàng, rồi np.where thay cho if else. Tôi luôn để ý dtype vì int32 tràn số âm thầm, slice là view, và np.vectorize thực chất vẫn là vòng for."

> Senior tip: Sau mỗi phép broadcasting quan trọng, thêm một dòng {{assert result.shape == (n_sku, n_wh)}}. Lỗi broadcasting sai chiều không ném exception mà tạo ra ma trận khổng lồ hoặc con số sai trông rất hợp lý.`,
    follow: [
      'View và copy trong NumPy khác nhau thế nào? Làm sao biết một mảng là view?',
      'np.vectorize có làm code nhanh hơn không? Vì sao?',
      'Khi logic phụ thuộc tuần tự giữa các dòng, bạn còn cách nào ngoài vòng for?'
    ],
    tags: ['python', 'numpy', 'vectorization', 'broadcasting', 'dtype', 'performance']
  },
  {
    id: 'python-008',
    topic: 'python',
    level: 'senior',
    q: 'Dự án migrate SQL Oracle sang Python chọn Polars thay vì pandas. Hãy so sánh kiến trúc hai thư viện (Arrow, lazy vs eager, query optimizer, đa luồng) và cho biết khi nào bạn vẫn chọn pandas.',
    a: `**Tóm tắt:** Polars là engine DataFrame viết bằng Rust trên **định dạng cột Apache Arrow**, có **lazy API với query optimizer** (predicate/projection pushdown, gộp phép tính) và tự chạy **đa luồng** trên mọi core. pandas là eager, chủ yếu đơn luồng, dựa trên NumPy (Arrow là tuỳ chọn ở pandas 2.x). Với ETL hàng chục triệu dòng dịch từ SQL, Polars thường nhanh hơn 5–20 lần và tốn ít RAM hơn. pandas vẫn hợp khi cần hệ sinh thái (thư viện ML, thống kê, notebook phân tích cũ) hoặc dữ liệu nhỏ.

### Kiến trúc Polars
- **Arrow columnar**: mỗi cột là buffer liên tục + bitmap đánh dấu null. Chuỗi lưu liền một buffer, không phải object Python. Null là khái niệm thật cho mọi kiểu (int có null vẫn là int), không lẫn NaN như pandas/NumPy.
- **Expression API**: bạn mô tả **phép biến đổi** ({{pl.col("qty").sum()}}), không thao tác dữ liệu trực tiếp. Expression độc lập với nhau nên engine chạy song song.
- **Lazy**: {{pl.scan_parquet}} hoặc {{df.lazy()}} tạo LazyFrame — chỉ xây **query plan**. Khi gọi {{.collect()}}, optimizer viết lại plan rồi mới chạy, giống optimizer của Oracle.

### Optimizer làm gì
- **Predicate pushdown**: filter được đẩy xuống lúc đọc file; với Parquet, row group không thoả điều kiện (dựa vào thống kê min/max) bị bỏ qua.
- **Projection pushdown**: chỉ đọc các cột thực sự dùng.
- **Common subplan elimination**, gộp các phép with_columns, đơn giản hoá biểu thức.
- Xem plan bằng {{lf.explain()}} — tương tự EXPLAIN PLAN.

~~~text
import polars as pl

lf = (
    pl.scan_parquet("stock_move/*.parquet")        # lazy, chưa đọc gì
      .filter(pl.col("move_date") >= pl.date(2026, 1, 1))
      .filter(pl.col("wh") == "HCM01")
      .group_by("sku")
      .agg(pl.col("qty").sum().alias("net_qty"))
      .sort("net_qty", descending=True)
)
print(lf.explain())     # thấy filter và chọn cột đã được đẩy vào SCAN
top = lf.head(100).collect()   # chỉ lúc này mới chạy, đa luồng

# eager vẫn có, giống pandas: pl.read_parquet(...) trả DataFrame ngay
pdf = top.to_pandas()          # bàn giao cho thư viện chỉ nhận pandas
~~~

### Bảng so sánh

| Tiêu chí | pandas 2.x | Polars 1.x |
|---|---|---|
| Lõi | Python + NumPy (C), Arrow tuỳ chọn | Rust, Arrow |
| Thực thi | eager | eager và lazy |
| Optimizer | không | có: pushdown, gộp plan |
| Đa luồng | hầu như không | mặc định dùng mọi core |
| Null | NaN/None/NA lẫn lộn | null thống nhất mọi kiểu |
| Index | có, căn chỉnh theo nhãn | không có index |
| Dữ liệu > RAM | phải tự chia chunk | streaming engine cho LazyFrame |
| Hệ sinh thái | rất rộng (scikit-learn, statsmodels, plotting) | đang lớn, chuyển đổi qua Arrow gần như miễn phí |
| API | linh hoạt, nhiều cách làm một việc | chặt, nhất quán, gần SQL |

### Khi nào vẫn chọn pandas
- Thư viện đích chỉ nhận pandas (một số thư viện thống kê/forecast, code phân tích cũ).
- Dữ liệu nhỏ, notebook khám phá, team đã thạo — chi phí chuyển đổi lớn hơn lợi ích.
- Cần các tính năng dựa trên index (time series resample theo index phức tạp, MultiIndex).
Thường kết hợp: Polars cho ETL nặng, chuyển {{to_pandas()}} ở bước cuối cho thư viện cần pandas.

### Pitfall khi chuyển từ pandas
- Không có index: mọi phép đều theo cột; quên điều này sẽ cố tìm {{loc}}.
- API khác tên: {{group_by}} (không phải groupby), {{with_columns}} thay cho gán cột. DataFrame Polars bất biến: mỗi phép trả DataFrame mới.
- Gọi {{.collect()}} giữa chừng nhiều lần phá mất tối ưu toàn cục; giữ lazy tới cuối.
- {{map_elements}} (hàm Python từng dòng) làm mất lợi thế đa luồng — chỉ dùng khi không có expression tương đương.

### Ví dụ đời thực
**Đông Á Retail** (hư cấu) có báo cáo nhập-xuất-tồn hằng ngày: pandas đọc 9 file Parquet (65 triệu dòng, 40 cột) mất 14 phút, peak RAM 21 GB trên VM 32 GB. Viết lại bằng Polars lazy: projection pushdown chỉ đọc 7/40 cột, predicate pushdown bỏ 80% row group ngoài kỳ báo cáo. Kết quả 55 giây, peak RAM 2,8 GB; VM hạ cấu hình xuống 16 GB, tiết kiệm khoảng 40% chi phí cloud cho job này.

### Trả lời mẫu khi phỏng vấn
"Khác biệt cốt lõi là kiến trúc. pandas là eager, chủ yếu đơn luồng, dựa trên NumPy, có index và nhiều quy ước lịch sử về null. Polars viết bằng Rust trên định dạng cột Arrow, có expression API và lazy API. Với lazy, scan_parquet chỉ xây query plan; khi collect, optimizer đẩy filter xuống lúc đọc file, chỉ đọc các cột cần, gộp các phép tính rồi chạy song song trên mọi core. Nó rất giống cách Oracle tối ưu một câu SQL, nên khi migrate SQL sang Python, Polars dịch tự nhiên hơn và thường nhanh hơn năm đến hai mươi lần, RAM ít hơn nhiều. Tôi dùng explain để kiểm tra plan như EXPLAIN PLAN. Tôi vẫn chọn pandas khi thư viện đích chỉ nhận pandas, khi dữ liệu nhỏ trong notebook, hoặc cần tính năng dựa trên index. Cách tôi hay làm là Polars cho toàn bộ ETL nặng, rồi to_pandas ở bước cuối. Khi chuyển team sang Polars, tôi nhắc ba điều: không có index, giữ lazy tới cuối và tránh map_elements."

> Senior tip: Khi đánh giá Polars, đo trên dữ liệu thật và đo cả peak RAM ({{/usr/bin/time -v}}), không chỉ thời gian — với ETL trên cloud, RAM quyết định cỡ VM và đó mới là dòng chi phí lớn nhất.`,
    follow: [
      'Predicate pushdown hoạt động thế nào với Parquet? Thống kê row group đóng vai trò gì?',
      'Vì sao gọi collect() nhiều lần giữa pipeline lại làm chậm?',
      'Chuyển dữ liệu giữa Polars và pandas tốn chi phí thế nào?'
    ],
    tags: ['python', 'polars', 'pandas', 'arrow', 'lazy', 'query-optimizer']
  },
  {
    id: 'python-009',
    topic: 'python',
    level: 'senior',
    q: 'Dịch câu SQL Oracle có window function (tồn kho luỹ kế theo SKU, xếp hạng kho theo doanh số, so với ngày trước bằng LAG) sang Polars expression. Giải thích with_columns, group_by().agg, over(), join_asof và chạy streaming cho dữ liệu lớn.',
    a: `**Tóm tắt:** Trong Polars, mọi biến đổi là **expression** đặt trong một **context**: {{select}}/{{with_columns}} (giữ số dòng), {{group_by().agg}} (gộp dòng), {{filter}}. Window function SQL ({{SUM() OVER (PARTITION BY ... ORDER BY ...)}}) dịch thành {{expr.over("partition")}} trên dữ liệu đã sort; LAG thành {{shift(1).over(...)}}; RANK thành {{rank().over(...)}}. {{join_asof}} ghép theo "giá trị gần nhất trước đó" (giá hiệu lực tại ngày giao dịch). Dữ liệu lớn dùng {{scan_parquet}} + lazy và streaming engine khi collect.

### SQL gốc
~~~sql
SELECT sku, wh, move_date, qty,
       SUM(qty) OVER (PARTITION BY sku, wh ORDER BY move_date) AS running_onhand,
       qty - LAG(qty) OVER (PARTITION BY sku, wh ORDER BY move_date) AS diff_prev,
       DENSE_RANK() OVER (PARTITION BY sku ORDER BY qty DESC)    AS rnk
FROM stock_move_daily
WHERE move_date >= DATE '2026-01-01';
~~~

### Bản Polars
~~~text
import polars as pl

lf = (
    pl.scan_parquet("stock_move_daily/*.parquet")
      .filter(pl.col("move_date") >= pl.date(2026, 1, 1))
      .sort("sku", "wh", "move_date")          # ORDER BY của window
      .with_columns(                           # giữ nguyên số dòng
          pl.col("qty").cum_sum().over("sku", "wh").alias("running_onhand"),
          (pl.col("qty") - pl.col("qty").shift(1).over("sku", "wh")).alias("diff_prev"),
          pl.col("qty").rank("dense", descending=True).over("sku").alias("rnk"),
      )
)
daily = lf.collect(engine="streaming")         # Polars cũ hơn: collect(streaming=True)

summary = daily.group_by("wh").agg(           # gộp dòng như GROUP BY
    pl.col("qty").sum().alias("total_qty"),
    pl.col("sku").n_unique().alias("n_sku"),
    (pl.col("qty") < 0).sum().alias("n_negative"),
)
~~~

### Cơ chế over()
{{over}} tính expression **trong từng nhóm** rồi trả kết quả về **đúng vị trí dòng gốc** — giống window function, khác {{group_by().agg}} vốn gộp mỗi nhóm thành một dòng. Polars giữ thứ tự dòng hiện tại trong mỗi nhóm, nên phép phụ thuộc thứ tự (cum_sum, shift) cần sort trước. Các expression trong cùng một {{with_columns}} được tính **song song** và đều nhìn thấy dữ liệu **trước** lệnh đó: muốn dùng cột vừa tạo thì phải gọi {{with_columns}} lần nữa.

### join_asof: giá hiệu lực tại thời điểm
Bài toán: mỗi phiếu xuất kho cần đơn giá có hiệu lực gần nhất **trước hoặc bằng** ngày xuất. SQL thường viết subquery MAX(effective_date) hoặc join theo khoảng; Polars có sẵn:
~~~text
moves = moves.sort("move_date")
prices = prices.sort("effective_date")
priced = moves.join_asof(prices, left_on="move_date", right_on="effective_date",
                         by="sku", strategy="backward")  # gần nhất phía trước
~~~
Cả hai bảng phải được sort theo khoá thời gian; {{by}} khớp chính xác theo SKU trước khi tìm gần nhất.

### Bảng tương ứng SQL ↔ Polars

| SQL | Polars |
|---|---|
| SELECT biểu thức | {{select}} / {{with_columns}} |
| GROUP BY + HAVING | {{group_by().agg()}} rồi {{filter}} |
| SUM() OVER (PARTITION BY) | {{pl.col(c).sum().over(p)}} |
| SUM() OVER (... ORDER BY) | sort rồi {{cum_sum().over(p)}} |
| LAG / LEAD | {{shift(1)}} / {{shift(-1)}} + {{over}} |
| RANK / DENSE_RANK | {{rank("min")}} / {{rank("dense")}} + {{over}} |
| CASE WHEN | {{pl.when().then().otherwise()}} |
| NVL / COALESCE | {{fill_null}} / {{pl.coalesce}} |

### Streaming và pitfall
- Streaming engine xử lý theo lô nên dữ liệu lớn hơn RAM vẫn chạy; không phải mọi phép đều hỗ trợ streaming, phép không hỗ trợ sẽ chạy ở engine thường — kiểm tra bằng dữ liệu thật.
- Quên sort trước cum_sum/shift → kết quả sai mà không lỗi; viết test so với SQL gốc.
- {{rank}} trả kiểu số nguyên không dấu; ép kiểu nếu so sánh với cột khác.
- Oracle so sánh chuỗi rỗng là NULL, Polars thì không: chuẩn hoá {{""}} thành null khi nạp.

### Ví dụ đời thực
**Bình Minh Foods** (hư cấu) có view Oracle 300 dòng PL/SQL tính tồn luỹ kế 2 năm cho 22.000 SKU x 9 kho, chạy 26 phút và hay bị lỗi ORA-01555 (snapshot too old) vì quá lâu. Đội trích dữ liệu ra Parquet theo tháng rồi viết lại bằng Polars lazy như trên: 70 giây trên VM 8 vCPU. Kiểm chứng: so 198 triệu giá trị running_onhand với kết quả Oracle trên snapshot, lệch 0 dòng sau khi sửa một chỗ chuẩn hoá chuỗi rỗng.

### Trả lời mẫu khi phỏng vấn
"Trong Polars tôi nghĩ theo expression và context. with_columns giữ nguyên số dòng, nên window function SQL dịch sang đó; group_by agg gộp mỗi nhóm thành một dòng, tương ứng GROUP BY. Hàm over là chìa khoá: nó tính expression trong từng nhóm rồi đặt kết quả về đúng dòng gốc, giống PARTITION BY. Với các phép phụ thuộc thứ tự như tồn luỹ kế hay LAG, tôi sort theo SKU, kho và ngày trước, rồi dùng cum_sum over và shift một over. DENSE_RANK thành rank dense over. Các expression trong một with_columns chạy song song và chỉ thấy dữ liệu trước đó, nên cột phụ thuộc nhau phải tách thành hai lần with_columns. Cho bài toán giá hiệu lực tại ngày giao dịch, tôi dùng join_asof với strategy backward và by SKU, cả hai bảng phải sort theo thời gian. Dữ liệu lớn thì scan_parquet, giữ lazy, collect bằng streaming engine. Cuối cùng tôi luôn đối soát với kết quả SQL gốc trên cùng snapshot, vì quên sort hay khác biệt null giữa Oracle và Polars cho ra số sai mà không có lỗi."

> Senior tip: Khi dịch window function, ghi lại trong code comment câu SQL gốc ngay trên expression tương ứng. Sáu tháng sau, người bảo trì sẽ đối chiếu được nghiệp vụ mà không phải mở lại hệ thống Oracle cũ.`,
    follow: [
      'Khác nhau giữa over() và group_by().agg() rồi join ngược lại bảng gốc?',
      'join_asof cần điều kiện gì về dữ liệu? Có giới hạn khoảng cách thời gian được không?',
      'Khi nào streaming engine không giúp được? Bạn kiểm tra thế nào?'
    ],
    tags: ['python', 'polars', 'window-function', 'join-asof', 'streaming', 'sql-migration']
  },
  {
    id: 'python-010',
    topic: 'python',
    level: 'senior',
    q: 'Bạn phải đọc 50 triệu dòng từ Oracle 19c vào Polars và ghi kết quả ngược lại. Trình bày cách dùng python-oracledb: thin vs thick mode, connection pool, bind variables, arraysize/prefetchrows, fetchmany theo batch và executemany khi ghi.',
    a: `**Tóm tắt:** python-oracledb (kế thừa cx_Oracle) mặc định chạy **thin mode** — thuần Python, không cần Oracle Client; **thick mode** bật bằng {{oracledb.init_oracle_client()}} khi cần tính năng chỉ có ở client C. Hiệu năng đọc phụ thuộc chính vào **số lần round-trip mạng**: tăng {{cursor.arraysize}} (và {{prefetchrows}}) để mỗi lần lấy hàng nghìn dòng, đọc bằng {{fetchmany}} theo batch rồi dựng DataFrame Polars từng phần. Luôn dùng **bind variables** (an toàn SQL injection, tái dùng execution plan), dùng **pool** cho đa luồng, và ghi bằng {{executemany}} thay vì execute từng dòng.

### Thin vs thick

| Tiêu chí | Thin (mặc định) | Thick |
|---|---|---|
| Cài đặt | chỉ pip install | cần Oracle Instant Client |
| Triển khai container | rất gọn | image nặng hơn, thêm thư viện hệ thống |
| Tính năng | đa số tính năng thường dùng, cả async (từ 2.0) | đầy đủ hơn (một số tính năng nâng cao, DB rất cũ) |
| Khi chọn | mặc định cho ETL mới | chỉ khi thin thiếu đúng tính năng bạn cần |

### Đọc nhanh: arraysize, prefetchrows, fetchmany
- Mỗi lần driver hết dòng trong buffer, nó gửi một round-trip lấy tiếp {{arraysize}} dòng (mặc định 100). 50 triệu dòng với arraysize 100 là 500.000 round-trip; mạng 2 ms/round-trip đã mất ~17 phút chỉ để chờ.
- {{prefetchrows}} là số dòng gửi kèm ngay phản hồi của execute, tiết kiệm thêm một round-trip đầu.
- Tăng arraysize đổi lấy RAM buffer lớn hơn; 5.000–20.000 thường là vùng tốt cho ETL, đo trên mạng thật.

~~~text
import oracledb, polars as pl

pool = oracledb.create_pool(user=USER, password=PWD, dsn="dbhost/ORCLPDB1",
                            min=2, max=8, increment=1)

SQL = """SELECT sku, wh, move_date, qty FROM stock_move
         WHERE move_date >= :since AND wh = :wh"""        # bind variables

def read_batches(since, wh, batch=10_000):
    with pool.acquire() as conn, conn.cursor() as cur:
        cur.arraysize = batch           # số dòng mỗi round-trip
        cur.prefetchrows = batch + 1
        cur.execute(SQL, since=since, wh=wh)
        cols = [d[0].lower() for d in cur.description]
        while rows := cur.fetchmany():  # mỗi lần một batch = arraysize
            yield pl.DataFrame(rows, schema=cols, orient="row")

df = pl.concat(read_batches(since, "HCM01"))   # hoặc ghi từng batch ra Parquet

out = [("A1", "HCM01", 120), ("B2", "HCM01", -5)]
with pool.acquire() as conn, conn.cursor() as cur:
    cur.executemany("INSERT INTO onhand_stage (sku, wh, qty) VALUES (:1, :2, :3)",
                    out, batcherrors=True)   # không dừng cả lô vì một dòng lỗi
    for err in cur.getbatcherrors():
        print(err.offset, err.message)
    conn.commit()
~~~

Polars cũng có {{pl.read_database(query, connection)}} nhận connection DB-API và hỗ trợ đọc theo batch ({{iter_batches=True}} cùng {{batch_size}}); bên dưới vẫn là cùng cơ chế fetch, nên vẫn phải chỉnh arraysize.

### Vì sao bind variables quan trọng
- **An toàn**: giá trị đi riêng, không ghép vào chuỗi SQL → không SQL injection.
- **Hiệu năng Oracle**: câu SQL giống hệt nhau thì Oracle dùng lại cursor trong shared pool (soft parse). Ghép literal ({{WHERE wh = 'HCM01'}}) mỗi giá trị là một câu mới → hard parse, chiếm latch, phình shared pool.

### Pitfall
- **Kiểu NUMBER**: mặc định trả về int hoặc float; cột tiền cần chính xác thì bật {{oracledb.defaults.fetch_decimals = True}} để nhận Decimal.
- **LOB**: đặt {{oracledb.defaults.fetch_lobs = False}} để CLOB/BLOB nhỏ về thẳng str/bytes thay vì đối tượng LOB phải đọc riêng từng cái.
- **Câu truy vấn quá lâu**: lỗi ORA-01555 khi đọc lâu trên bảng đang bị cập nhật; chia theo khoảng ngày/partition thay vì một query 50 triệu dòng.
- **Pool**: số thread không vượt {{max}}; trả connection về pool bằng with.
- **executemany** với vài triệu dòng: chia lô 10.000–50.000 dòng, commit theo lô, ghi vào bảng stage rồi MERGE để idempotent.

### Ví dụ đời thực
**Kim Ngân Logistics** (hư cấu) đọc 50 triệu dòng lịch sử kho qua cross-region link 4 ms. Bản đầu dùng arraysize mặc định và append từng dòng vào list dict: 2 giờ 10 phút, RAM 18 GB. Sửa: arraysize 10.000, fetchmany dựng DataFrame Polars từng batch rồi ghi Parquet theo batch, chia 8 khoảng ngày chạy song song qua pool max 8. Kết quả 9 phút, peak RAM 1,5 GB. Phía ghi, chuyển từ execute từng dòng (1,8 triệu dòng, 52 phút) sang executemany lô 20.000: 70 giây.

### Trả lời mẫu khi phỏng vấn
"Tôi dùng python-oracledb ở thin mode mặc định vì nó thuần Python, không cần Instant Client, container gọn; chỉ bật thick mode bằng init_oracle_client khi cần một tính năng mà thin chưa có. Với việc đọc 50 triệu dòng, nút cổ chai là số round-trip mạng, nên tôi tăng arraysize lên khoảng mười nghìn và đặt prefetchrows, rồi đọc bằng fetchmany trong vòng lặp, mỗi batch dựng thành DataFrame Polars hoặc ghi ngay ra Parquet để RAM luôn ổn định. Lấy tên cột từ cursor.description. Tôi luôn dùng bind variables, vừa chống SQL injection vừa giúp Oracle soft parse thay vì hard parse mỗi giá trị. Khi đọc song song, tôi dùng create_pool, chia dữ liệu theo khoảng ngày hoặc partition, số thread không vượt max của pool, và chia nhỏ để tránh ORA-01555. Phía ghi, tôi dùng executemany theo lô vài chục nghìn dòng với batcherrors để một dòng lỗi không làm hỏng cả lô, ghi vào bảng stage rồi MERGE để chạy lại an toàn. Với cột tiền tôi bật fetch_decimals để không mất chính xác."

> Senior tip: Trước khi tối ưu code Python, hỏi DBA lấy AWR hoặc xem {{V$SQL}} cho câu truy vấn: nếu thời gian nằm ở phía DB (full scan, sort trên TEMP) thì tăng arraysize cũng vô ích — sửa index hoặc partition pruning trước.`,
    follow: [
      'Bạn chọn arraysize thế nào? Đánh đổi giữa RAM và số round-trip?',
      'Vì sao ghép giá trị trực tiếp vào chuỗi SQL làm Oracle chậm đi, kể cả khi không bị injection?',
      'Làm sao để job ghi dữ liệu vào Oracle chạy lại được an toàn khi fail giữa chừng?'
    ],
    tags: ['python', 'oracledb', 'oracle', 'connection-pool', 'bind-variables', 'polars', 'etl']
  },
  {
    id: 'python-011',
    topic: 'python',
    level: 'lead',
    q: 'Pipeline tính tồn kho viết bằng pandas mất 3 giờ và thỉnh thoảng OOM trên cloud. Là Lead, bạn điều tra và tối ưu thế nào: profiling (cProfile, py-spy), bộ nhớ (dtype, categorical, chunk), tránh apply/iterrows? Đưa số liệu trước/sau.',
    a: `**Tóm tắt:** Không đoán — **đo trước**: {{py-spy}} hoặc {{cProfile}} để biết thời gian nằm ở đâu, {{tracemalloc}} và {{memory_usage(deep=True)}} để biết RAM đi đâu. Thường 80% thời gian nằm ở vài chỗ: vòng {{iterrows}}/{{apply}} từng dòng, merge nhân dòng, đọc thừa cột, dtype object. Sửa theo thứ tự lợi ích/chi phí: vector hoá, giảm dữ liệu sớm (chọn cột, lọc sớm), dtype đúng, rồi mới tới đổi engine (Polars lazy) hay song song hoá.

### Bước 1: profiling thời gian
- **cProfile**: profiler deterministic có sẵn, đếm mọi lời gọi hàm; overhead cao nhưng cho số lần gọi chính xác.
- **py-spy**: sampling profiler, gắn vào process đang chạy **không cần sửa code**, overhead thấp, dùng được trên production; xuất flame graph.
- Đọc kết quả theo **cumulative time** để tìm nhánh tốn nhất, theo **ncalls** để thấy hàm bị gọi hàng triệu lần (dấu hiệu xử lý từng dòng).

~~~bash
python -m cProfile -o etl.prof run_etl.py      # rồi mở bằng snakeviz etl.prof
py-spy top --pid 4312                          # xem trực tiếp hàm nóng nhất
py-spy record -o flame.svg --pid 4312 --duration 120
~~~

### Bước 2: profiling bộ nhớ
~~~text
import tracemalloc
tracemalloc.start()
df = load_moves()                                   # bước nghi ngờ
cur, peak = tracemalloc.get_traced_memory()
print(f"peak {peak / 1e9:.2f} GB")
print(df.memory_usage(deep=True).sort_values().tail(5))  # cột tốn RAM nhất

# Sửa: chọn cột + dtype ngay khi đọc
df = pd.read_parquet("moves.parquet", columns=["sku", "wh", "qty", "move_type"])
df["wh"] = df["wh"].astype("category")             # 30 kho lặp lại hàng triệu lần
df["move_type"] = df["move_type"].astype("category")
df["qty"] = pd.to_numeric(df["qty"], downcast="integer")

# Thay apply từng dòng bằng vector hoá
# CHẬM: df["signed"] = df.apply(lambda r: -r.qty if r.move_type == "OUT" else r.qty, axis=1)
df["signed"] = np.where(df["move_type"] == "OUT", -df["qty"], df["qty"])
~~~
Lưu ý: tracemalloc chỉ thấy bộ nhớ cấp qua allocator của Python; buffer native của NumPy/Arrow có thể không được tính đủ — đối chiếu thêm với RSS của process ({{/usr/bin/time -v}} hoặc metric container).

### Bảng: kỹ thuật và mức cải thiện điển hình

| Kỹ thuật | Tác động | Chi phí sửa |
|---|---|---|
| Bỏ iterrows/apply axis=1, dùng vector hoá | 10–100 lần nhanh hơn ở đoạn đó | thấp |
| Chỉ đọc cột cần, lọc sớm | giảm RAM và I/O tỉ lệ thuận | rất thấp |
| category cho chuỗi lặp lại, downcast số | RAM giảm 50–90% ở cột đó | thấp |
| Sửa merge nhân dòng (validate) | sửa cả đúng lẫn nhanh | thấp |
| Đọc theo chunk / partition | chặn OOM | trung bình |
| Chuyển sang Polars lazy | 5–20 lần, đa luồng | trung bình đến cao |
| Song song hoá bằng process | tuyến tính theo core, tốn RAM | cao, dễ lỗi |

### Vì sao apply/iterrows chậm
{{iterrows}} tạo một Series mới cho **mỗi dòng** (cấp phát object, suy luận dtype, mất dtype gốc); {{apply(axis=1)}} cũng gọi hàm Python mỗi dòng. 10 triệu dòng = 10 triệu lần qua interpreter. Vector hoá đẩy vòng lặp xuống C. Nếu bắt buộc lặp, {{itertuples}} nhanh hơn iterrows nhiều lần, nhưng vẫn là giải pháp cuối.

### Cách Lead tổ chức việc tối ưu
1. Đặt **mục tiêu đo được** (ví dụ dưới 20 phút, peak RAM dưới 8 GB) và benchmark cố định trên snapshot dữ liệu thật.
2. Profiling, xếp hạng điểm nóng, sửa từng cái và **đo lại sau mỗi thay đổi**.
3. Test đối soát kết quả trước/sau để tối ưu không làm sai số liệu.
4. Đưa thời gian chạy và peak RAM thành metric theo dõi, cảnh báo khi tăng hơn 30%.

### Ví dụ đời thực
**Trường Sơn Distribution** (hư cấu): pipeline tồn kho 3 giờ 05 phút, OOM 2–3 lần/tháng trên VM 64 GB. py-spy cho thấy 71% thời gian trong một {{apply(axis=1)}} tính số lượng có dấu và 14% trong merge với bảng giá bị trùng khoá (nhân 1,6 lần số dòng). {{memory_usage(deep=True)}}: 4 cột chuỗi object chiếm 38 GB. Sửa theo thứ tự: vector hoá bằng np.where (3 giờ xuống 58 phút), khử trùng bảng giá + validate (còn 41 phút), category và chỉ đọc 9/52 cột (peak RAM 61 GB xuống 11 GB), cuối cùng chuyển phần nặng sang Polars lazy: 6 phút, 4 GB. VM hạ xuống 16 GB, 0 lần OOM trong quý tiếp theo.

### Trả lời mẫu khi phỏng vấn
"Tôi không tối ưu theo cảm giác. Bước đầu tôi đặt mục tiêu cụ thể, ví dụ dưới hai mươi phút và peak RAM dưới tám GB, và một benchmark cố định trên snapshot dữ liệu thật. Sau đó tôi gắn py-spy vào process đang chạy để có flame graph mà không sửa code, hoặc cProfile khi chạy local để xem số lần gọi hàm. Về bộ nhớ tôi dùng memory_usage với deep bằng true để xem cột nào tốn nhất, đối chiếu với RSS vì tracemalloc không thấy hết buffer native. Kinh nghiệm của tôi là thủ phạm thường là apply theo dòng hoặc iterrows, merge nhân dòng do khoá trùng, đọc thừa cột và cột chuỗi dtype object. Tôi sửa theo thứ tự lợi ích trên chi phí: vector hoá, chỉ đọc cột cần và lọc sớm, chuyển chuỗi lặp lại sang category, sửa merge có validate, rồi mới tính chuyển phần nặng sang Polars lazy. Mỗi thay đổi đều đo lại và có test đối soát để chắc kết quả không đổi. Cuối cùng tôi đưa thời gian chạy và peak RAM vào monitoring để phát hiện khi hiệu năng xuống cấp trở lại."

> Senior tip: Ghi số liệu trước/sau của từng bước tối ưu vào mô tả PR. Vừa giúp review, vừa là bằng chứng cụ thể nhất bạn có thể kể trong phỏng vấn — "từ 3 giờ xuống 6 phút, RAM từ 61 GB xuống 4 GB" thuyết phục hơn mọi lý thuyết.`,
    follow: [
      'cProfile và py-spy khác nhau thế nào? Khi nào dùng cái nào trên production?',
      'Khi nào category lại làm tốn RAM hơn hoặc chậm hơn?',
      'Bạn thiết kế benchmark và test đối soát thế nào để tối ưu không làm sai số liệu?'
    ],
    tags: ['python', 'performance', 'profiling', 'py-spy', 'pandas', 'memory']
  },
  {
    id: 'python-012',
    topic: 'python',
    level: 'senior',
    q: 'Team bạn có 20 script Python ETL chạy tay, mỗi máy một phiên bản thư viện. Bạn chuẩn hoá thế nào: môi trường ảo (venv/poetry/uv), pyproject.toml, logging, pytest (fixture, parametrize) và cách test pipeline dữ liệu bằng DataFrame nhỏ trong CI?',
    a: `**Tóm tắt:** Biến các script thành **một package** có {{pyproject.toml}} (khai báo dependency, phiên bản Python, công cụ), quản lý môi trường bằng **uv** hoặc **poetry** với **lock file** để mọi máy và CI cài đúng cùng phiên bản. Thay {{print}} bằng {{logging}} có cấu hình tập trung. Viết **pytest** cho từng hàm biến đổi thuần (DataFrame vào → DataFrame ra) với dữ liệu nhỏ dựng tay, dùng fixture và parametrize, rồi chạy lint + mypy + test trên mọi PR.

### Môi trường và dependency
- **venv**: môi trường ảo có sẵn trong Python, tách thư viện từng dự án — tương tự mỗi dự án Maven có classpath riêng.
- **pip + requirements.txt** không có lock chuẩn cho dependency gián tiếp → "chạy được trên máy tôi".
- **poetry** và **uv** quản lý cả dependency lẫn lock file; uv (viết bằng Rust) cài nhanh hơn rất nhiều, hợp với CI.

| Công cụ | Lock file | Tốc độ | Ghi chú |
|---|---|---|---|
| venv + pip | không (trừ khi pip-tools) | trung bình | đơn giản, dễ lệch phiên bản |
| poetry | poetry.lock | trung bình | phổ biến, build và publish package |
| uv | uv.lock | rất nhanh | quản lý cả phiên bản Python, thay pip/venv |
| conda | environment file | chậm | cần khi có thư viện native ngoài Python |

~~~bash
uv init etl-inventory && cd etl-inventory
uv add polars oracledb pyarrow          # ghi vào pyproject.toml + uv.lock
uv add --dev pytest ruff mypy
uv run pytest -q                        # chạy trong môi trường đã lock
~~~
Trong {{pyproject.toml}}: {{requires-python = ">=3.10,<3.11"}} để chặn chạy nhầm phiên bản; cấu hình ruff, mypy, pytest đều đặt ở đây.

### Cấu trúc code để test được
Tách **I/O** (đọc Oracle, ghi Parquet) khỏi **logic biến đổi**. Hàm biến đổi nhận DataFrame, trả DataFrame, không đụng DB — test chạy trong mili giây, không cần Oracle trong CI.

~~~text
# src/etl_inventory/transform.py
import logging
import polars as pl
log = logging.getLogger(__name__)          # logger theo module, không dùng print

def net_onhand(moves: pl.DataFrame) -> pl.DataFrame:
    signed = pl.when(pl.col("move_type") == "OUT").then(-pl.col("qty")).otherwise(pl.col("qty"))
    out = moves.group_by("sku", "wh").agg(signed.sum().alias("onhand")).sort("sku", "wh")
    log.info("net_onhand: %d dòng vào, %d dòng ra", moves.height, out.height)
    return out

# tests/test_transform.py
import pytest
from polars.testing import assert_frame_equal

@pytest.fixture
def moves():                                # dữ liệu nhỏ, dựng tay, đọc là hiểu
    return pl.DataFrame({"sku": ["A", "A", "B"], "wh": ["HN", "HN", "HN"],
                         "move_type": ["IN", "OUT", "IN"], "qty": [10, 3, 5]})

def test_net_onhand(moves):
    expected = pl.DataFrame({"sku": ["A", "B"], "wh": ["HN", "HN"], "onhand": [7, 5]})
    assert_frame_equal(net_onhand(moves), expected)

@pytest.mark.parametrize("mtype,qty,expected", [("IN", 4, 4), ("OUT", 4, -4), ("ADJ", -2, -2)])
def test_sign(mtype, qty, expected):
    df = pl.DataFrame({"sku": ["X"], "wh": ["HN"], "move_type": [mtype], "qty": [qty]})
    assert net_onhand(df)["onhand"][0] == expected
~~~

### Logging đúng cách
- Mỗi module {{logging.getLogger(__name__)}}; cấu hình (level, format, handler) **chỉ một lần** ở entrypoint.
- Dùng tham số kiểu {{log.info("%d dòng", n)}} thay vì f-string: chuỗi chỉ được format khi level được bật.
- Ghi số dòng vào/ra mỗi bước, thời gian chạy, khoảng ngày xử lý — log là dữ liệu đối soát khi có sự cố. Không log mật khẩu hay connection string.

### Pipeline CI cơ bản
Mỗi PR: {{uv sync --frozen}} (cài đúng lock) → {{ruff check}} → {{mypy}} → {{pytest}}. Test tích hợp với Oracle (container Oracle Free hoặc schema test riêng) chạy theo lịch hoặc trước khi release, không chặn mọi PR.

### Pitfall
- Test bằng dữ liệu production lớn: chậm, khó hiểu khi fail, có thể lộ dữ liệu. Dữ liệu nhỏ dựng tay + vài case biên (null, số âm, SKU trùng) có giá trị hơn.
- So sánh DataFrame bằng {{==}}: dùng {{assert_frame_equal}} (kiểm tra cả dtype và thứ tự; có tuỳ chọn bỏ qua thứ tự dòng).
- Không ghim phiên bản Polars: Polars đổi API khá nhanh giữa các bản; lock file và nâng cấp có chủ đích.

### Ví dụ đời thực
**An Phú Trading** (hư cấu) có 20 script ETL, mỗi tháng 2–3 sự cố "máy anh A chạy được, máy chị B lỗi" do lệch phiên bản pandas/Polars. Đội gộp thành một package dùng uv, lock dependency, viết 140 test đơn vị cho hàm biến đổi (chạy 6 giây trong CI) và thêm GitHub Actions chạy ruff, mypy, pytest. Trong 4 tháng: 0 sự cố lệch môi trường; CI chặn 11 PR làm sai logic tính tồn trước khi merge; thời gian onboard người mới từ 3 ngày xuống nửa ngày.

### Trả lời mẫu khi phỏng vấn
"Việc đầu tiên tôi làm là gộp các script thành một package có pyproject.toml, khai báo rõ phiên bản Python 3.10 và dependency. Tôi dùng uv để quản lý môi trường và lock file, vì nó nhanh và đảm bảo mọi máy, kể cả CI, cài đúng cùng phiên bản; poetry cũng được nhưng chậm hơn. Tiếp theo tôi tách I/O khỏi logic: phần đọc Oracle và ghi Parquet nằm riêng, còn các hàm biến đổi nhận DataFrame và trả DataFrame. Nhờ vậy tôi test bằng DataFrame nhỏ dựng tay trong pytest, dùng fixture cho dữ liệu dùng chung và parametrize cho các trường hợp biên như hàng nhập, hàng xuất, điều chỉnh âm, giá trị null. So sánh bằng assert_frame_equal của Polars. Mọi print được thay bằng logging theo module, cấu hình một lần ở entrypoint, ghi số dòng vào ra từng bước để đối soát. CI chạy trên mỗi PR theo thứ tự cài đúng lock, ruff, mypy, pytest. Test tích hợp với Oracle chạy theo lịch riêng để không làm chậm PR."

> Senior tip: Mỗi khi xảy ra sự cố số liệu trên production, biến chính bộ dữ liệu gây lỗi (rút gọn còn vài dòng, đã ẩn danh) thành một test case mới. Sau một năm, bộ test đó là tài liệu nghiệp vụ chính xác nhất của hệ thống kho.`,
    follow: [
      'Lock file giải quyết vấn đề gì mà requirements.txt không giải quyết được?',
      'Bạn test phần đọc Oracle (I/O) thế nào mà không cần Oracle thật trong mọi PR?',
      'Vì sao nên log bằng tham số %d thay vì f-string?'
    ],
    tags: ['python', 'pytest', 'uv', 'poetry', 'logging', 'ci-cd', 'testing']
  }
);
