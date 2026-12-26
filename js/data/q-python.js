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
  },
  {
    id: 'python-013',
    topic: 'python',
    level: 'mid',
    q: 'Repo Python ETL migrate Oracle của team chưa có CI, PR nào cũng merge thẳng và job đêm hay chết vì lỗi ngớ ngẩn. Bạn dựng pipeline CI cơ bản trên GitHub Actions thế nào (ruff lint + format, mypy, pytest + coverage), sắp xếp các bước ra sao để vừa nhanh vừa chặn được lỗi?',
    a: `**Tóm tắt:** CI là một job tự động chạy trên mọi PR: cài đúng Python 3.10 và dependency đã ghim phiên bản, rồi chạy theo thứ tự **rẻ trước, đắt sau**: {{ruff format --check}} → {{ruff check}} → {{mypy}} → {{pytest}} kèm ngưỡng coverage. Bước nào fail thì PR đỏ và branch protection chặn merge. Mục tiêu: phản hồi dưới 5 phút và môi trường giống hệt máy dev.

### Vì sao cần từng bước
- **ruff format --check**: kiểm tra code đã được format chưa (không sửa). Team hết tranh cãi style trong review. Ruff viết bằng Rust, thay được black + isort + flake8, lint 100 nghìn dòng dưới 1 giây.
- **ruff check**: bắt lỗi thật chứ không chỉ style: import thừa, biến không dùng (F841), bare except (E722), tên chưa định nghĩa (F821) — đúng loại lỗi làm job đêm chết.
- **mypy**: type check tĩnh, vai trò gần giống javac. Python không có bước compile nên lỗi "truyền None vào hàm cần str" chỉ lộ lúc chạy; mypy bắt nó ngay trên PR.
- **pytest + coverage**: chạy unit test; plugin pytest-cov với {{--cov-fail-under=80}} làm CI đỏ khi coverage tụt dưới ngưỡng.

### Thứ tự fail fast
| Bước | Thời gian điển hình | Bắt lỗi gì | Tương đương Java |
|---|---|---|---|
| ruff format --check | ~1 s | style | Spotless check |
| ruff check | 1–2 s | bug phổ biến, import | Checkstyle, SpotBugs nhẹ |
| mypy | 10–60 s | sai kiểu, quên xử lý None | javac |
| pytest | 30 s – vài phút | sai logic | mvn test |
| coverage gate | gần 0 | code không có test | JaCoCo check |

Bước rẻ đứng trước để dev nhận lỗi format sau 20 giây thay vì chờ test 4 phút rồi mới biết.

### Workflow mẫu
~~~yaml
name: ci
on:
  pull_request:
  push:
    branches: [main]
jobs:
  check:
    runs-on: ubuntu-latest
    timeout-minutes: 15                 # job treo không ăn hết phút CI
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.10"        # khớp phiên bản production
          cache: pip                    # cache wheel theo hash file dưới
          cache-dependency-path: requirements-dev.txt
      - run: pip install -r requirements-dev.txt   # ghim ruff, mypy, pytest
      - run: ruff format --check .
      - run: ruff check .
      - run: mypy src
      - run: pytest -q -m "not integration" --cov=src --cov-report=term-missing --cov-fail-under=80
~~~
Với GitLab CI ý tưởng y hệt: image {{python:3.10-slim}}, các stage lint → typecheck → test, cache thư mục pip. Trên máy dev, dùng **pre-commit** chạy ruff trước khi commit để CI ít đỏ hơn.

### Pitfall thường gặp
- **Không ghim phiên bản công cụ**: ruff bản mới thêm rule, CI tự nhiên đỏ dù không ai sửa code. Ghim trong file dev và nâng có chủ đích.
- **Test gọi Oracle thật trong CI**: chậm và flaky. Đánh dấu {{@pytest.mark.integration}}, loại khỏi job PR, chạy riêng theo lịch.
- **Ngưỡng coverage 95% ngay ngày đầu**: team viết test rỗng để đạt số. Bắt đầu bằng mức hiện tại, chỉ cho phép tăng.
- **Bật mypy strict cho toàn bộ code cũ**: hàng trăm lỗi, team tắt luôn. Bật strict cho module mới, nới cho module cũ bằng cấu hình per-module trong pyproject.toml.

### Ví dụ đời thực
Công ty hư cấu "Kho Vận Sao Mai" có 14 job migrate; trong một tháng có 3 lần job đêm fail vì {{NameError}} và {{AttributeError}} trên {{None}} sau khi merge vội. Sau khi dựng CI như trên: lần đầu bật mypy tìm ra 37 chỗ dùng giá trị Optional chưa kiểm tra, ruff tìm 12 bare except nuốt lỗi Oracle. Thời gian CI trung bình 3 phút 40 giây; hai tháng sau số job đêm fail do lỗi code giảm từ 3/tháng xuống 0, coverage tăng từ 41% lên 78%.

### Trả lời mẫu khi phỏng vấn
"Tôi dựng CI theo nguyên tắc fail fast: bước rẻ chạy trước, bước đắt chạy sau. Workflow GitHub Actions chạy trên mọi pull request, dùng actions/setup-python với Python 3.10 cho khớp production và cache pip để cài dependency nhanh. Sau đó chạy ruff format ở chế độ check, ruff check để bắt import thừa, bare except hay tên chưa định nghĩa, rồi mypy trên thư mục src, cuối cùng pytest với pytest-cov và ngưỡng coverage. Test cần Oracle thật tôi đánh dấu integration, không chạy trên PR mà chạy riêng theo lịch để PR luôn nhanh và ổn định. Tôi ghim phiên bản ruff và mypy để CI không đỏ bất ngờ khi công cụ ra bản mới, và bật branch protection để PR đỏ không merge được. Với code cũ tôi không bật strict ngay, mà để mức nới cho module cũ và strict cho module mới, rồi nâng dần. Ở dự án trước, chỉ riêng lần đầu bật mypy đã tìm ra mấy chục chỗ dùng giá trị None chưa kiểm tra, và số lần job đêm fail vì lỗi code về gần không sau hai tháng."

> Senior tip: bắt đầu ruff với bộ rule nhỏ (E, F, I, B) rồi mở rộng dần; bật vài trăm rule ngay ngày đầu chỉ khiến team thêm noqa khắp nơi. Đặt CI dưới 5 phút là KPI thật — khi CI chậm hơn 10 phút, dev bắt đầu gộp PR to và review kém đi.`,
    follow: [
      'Bạn tách unit test và integration test (cần Oracle) trong CI thế nào?',
      'Làm sao tăng dần mức strict của mypy cho codebase cũ mà không chặn cả team?',
      'Coverage cao có đảm bảo kết quả migrate đúng không? Bạn đo chất lượng test bằng gì khác?'
    ],
    tags: ['python', 'ci-cd', 'github-actions', 'ruff', 'mypy', 'pytest', 'coverage']
  },
  {
    id: 'python-014',
    topic: 'python',
    level: 'senior',
    q: 'Job migrate Python (Polars + python-oracledb) cần chạy theo lịch trên cluster cloud. Bạn đóng gói thế nào: Docker multi-stage, image slim, cấu hình qua biến môi trường, quản lý secret (mật khẩu Oracle) và gắn phiên bản để rollback được?',
    a: `**Tóm tắt:** Build image **multi-stage**: stage builder cài dependency vào một venv, stage runtime chỉ copy venv sang base {{python:3.10-slim}}, chạy bằng user không phải root. Cấu hình đi qua **biến môi trường**, còn secret (mật khẩu Oracle, wallet) được **inject lúc chạy** từ secret manager — không bao giờ nằm trong image hay Git. Mỗi image gắn tag bất biến (git SHA + semver) để rollback chỉ là đổi tag.

### Vì sao multi-stage và slim
- Image {{python:3.10}} đầy đủ có compiler, header, công cụ build — cần lúc cài package có phần native, nhưng thừa khi chạy. Multi-stage giữ chúng ở stage builder, image cuối chỉ còn runtime.
- **python-oracledb thin mode** là pure Python, không cần Oracle Instant Client — image nhỏ hơn hàng trăm MB và không phải lo thư viện native.
- Tránh **alpine**: alpine dùng musl, nhiều package khoa học không có wheel phù hợp hoặc phải build từ source — build lâu, dễ lỗi. Bản slim (Debian) dùng được wheel manylinux sẵn có.

### Dockerfile mẫu
~~~bash
# ---- stage 1: cài dependency vào venv ----
FROM python:3.10-slim AS builder
RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"
WORKDIR /src
COPY requirements.lock .
RUN pip install --no-cache-dir -r requirements.lock   # layer này cache khi lock không đổi
COPY pyproject.toml .
COPY src/ src/
RUN pip install --no-cache-dir --no-deps .            # cài code của mình, dep đã có

# ---- stage 2: runtime tối giản ----
FROM python:3.10-slim
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 PATH="/opt/venv/bin:$PATH"
RUN useradd --create-home --uid 10001 etl             # không chạy bằng root
COPY --from=builder /opt/venv /opt/venv
# phiên bản truyền vào lúc build, job log ra mỗi lần chạy
ARG APP_VERSION=dev
ENV APP_VERSION=$APP_VERSION
USER etl
ENTRYPOINT ["python", "-m", "etl_jobs"]
~~~
Thứ tự COPY quan trọng: copy file lock trước rồi mới copy code, để sửa code không làm mất cache layer cài dependency. {{PYTHONUNBUFFERED=1}} để log in ra ngay, không bị buffer khi container bị kill.

### Secret: vì sao không dùng ARG/ENV
Giá trị đặt bằng ARG hoặc ENV lúc build nằm lại trong metadata và layer, ai pull image đều đọc được bằng {{docker history}} hoặc {{docker inspect}}. Cách đúng:

| Cách | Ưu | Nhược |
|---|---|---|
| Hard-code trong code/config Git | không có | lộ vĩnh viễn trong lịch sử Git |
| ENV lúc build | dễ | lộ trong image |
| Biến môi trường lúc chạy | đơn giản | lộ qua process listing, log debug |
| File mount từ secret manager (Vault, cloud secret, K8s Secret) | xoay vòng được, có audit | cần hạ tầng |

~~~text
import os
from pathlib import Path

def oracle_password() -> str:
    path = os.environ.get("ORA_PASSWORD_FILE")      # secret mount dạng file
    if path:
        return Path(path).read_text().strip()
    return os.environ["ORA_PASSWORD"]               # thiếu thì KeyError: fail sớm, rõ ràng
~~~
DSN, user, schema, đường dẫn HDFS là config thường — để ở biến môi trường theo từng môi trường (dev/uat/prod), cùng một image chạy mọi nơi.

### Phiên bản và rollback
- Tag image bằng git SHA ngắn và semver, ví dụ {{etl-jobs:1.4.2}} và {{etl-jobs:a1b2c3d}}; **không deploy tag latest** vì không biết đang chạy code nào.
- Scheduler tham chiếu tag cụ thể (tốt hơn nữa là digest); rollback = trỏ về tag trước.
- Job log {{APP_VERSION}} ở dòng đầu tiên để mọi sự cố đều biết phiên bản.

### Ví dụ đời thực
Ở công ty phân phối hư cấu "Minh Phát Logistics", image cũ build từ {{python:3.10}} đầy đủ kèm Instant Client nặng 1,9 GB; mỗi lần cluster scale node mới mất khoảng 90 giây chỉ để pull. Một lần audit phát hiện mật khẩu Oracle UAT nằm trong ENV của image. Sau khi chuyển sang multi-stage slim + thin mode + mount secret: image còn khoảng 420 MB, pull dưới 20 giây, Trivy báo số CVE mức high giảm từ 60 xuống 4, mật khẩu được xoay vòng 90 ngày mà không phải build lại image.

### Trả lời mẫu khi phỏng vấn
"Tôi đóng gói job bằng Docker multi-stage. Stage builder dùng python 3.10 slim, tạo venv và cài dependency từ lock file; tôi copy lock file trước code để tận dụng cache layer. Stage runtime cũng là slim, chỉ copy venv sang, chạy bằng user không phải root, đặt PYTHONUNBUFFERED để log không bị buffer. Vì python-oracledb ở thin mode là pure Python nên không cần Instant Client, image nhỏ hơn hẳn. Tôi tránh alpine vì nhiều thư viện dữ liệu phải build từ source trên musl. Về secret, tôi không bao giờ dùng ARG hay ENV lúc build vì docker history đọc được; mật khẩu Oracle được mount từ secret manager thành file lúc chạy, code đọc đường dẫn qua biến môi trường và fail sớm nếu thiếu. Config thường như DSN hay đường dẫn HDFS đi qua biến môi trường để một image chạy ở mọi môi trường. Image gắn tag theo git SHA và semver, scheduler trỏ tới tag cụ thể nên rollback chỉ là đổi tag. Ở dự án trước, cách này giảm image từ gần 2 GB xuống khoảng 400 MB."

> Senior tip: thêm bước quét image (Trivy) và quét secret (gitleaks) vào CI trước khi push registry. Lộ mật khẩu một lần thì phải xoay vòng mật khẩu và rà lại lịch sử Git — rẻ hơn nhiều nếu chặn từ PR.`,
    follow: [
      'Khi nào bạn buộc phải dùng thick mode và image sẽ thay đổi thế nào?',
      'Bạn xoay vòng mật khẩu Oracle thế nào mà không phải dừng job đang chạy?',
      'Vì sao tag latest nguy hiểm khi chạy job theo lịch trên cluster?'
    ],
    tags: ['python', 'docker', 'multi-stage', 'secret', 'python-oracledb', 'deployment', 'versioning']
  },
  {
    id: 'python-015',
    topic: 'python',
    level: 'senior',
    q: 'Bạn migrate 40 câu SQL Oracle báo cáo tồn kho sang Polars. Làm sao chứng minh kết quả Python khớp Oracle đến từng dòng? Trình bày chiến lược test: unit test transform, cách dùng assert_frame_equal cho đúng, Oracle giả bằng container, và test hồi quy so kết quả (golden dataset, reconciliation).',
    a: `**Tóm tắt:** Dùng ba tầng. (1) **Unit test** mỗi hàm transform bằng DataFrame nhỏ dựng tay, tập trung vào các ca biên của ngữ nghĩa Oracle (NULL, làm tròn, thứ tự sắp xếp). (2) **Golden test**: chụp một snapshot dữ liệu thật đã ẩn danh cùng kết quả SQL gốc, lưu Parquet trong repo, so bằng {{polars.testing.assert_frame_equal}}. (3) **Reconciliation** trên dữ liệu đầy đủ: chạy song song SQL và Polars, so số dòng, tổng theo khoá, rồi anti-join ra từng dòng lệch. Oracle trong container chỉ dùng cho integration test của tầng I/O.

### Vì sao "chạy thử thấy giống" là không đủ
Bug migrate thường nằm ở chỗ ngữ nghĩa Oracle khác Python, và chỉ lộ với vài dòng đặc biệt:
- Oracle coi chuỗi rỗng là NULL; Polars phân biệt {{""}} và null.
- {{ORDER BY}} tăng dần của Oracle mặc định để NULL cuối; {{sort}} của Polars mặc định để null đầu ({{nulls_last=False}}).
- {{ROUND(2.5)}} của Oracle ra 3 (làm tròn xa số 0), còn {{round(2.5)}} builtin của Python ra 2 (banker's rounding) — phải kiểm tra hàm round bạn dùng.
- {{NUMBER}} về Python có thể thành float, decimal hoặc int tuỳ cách đọc; cộng tiền bằng float lệch vài đồng.
- {{SUM}} trên tập rỗng trả NULL trong Oracle; tổng trong Polars của cột rỗng có thể ra 0.

### assert_frame_equal dùng đúng
Trong Polars 1.x, {{assert_frame_equal(left, right)}} mặc định kiểm tra thứ tự dòng, thứ tự cột và dtype; so float theo sai số tương đối/tuyệt đối ({{rtol}}, {{atol}}) trừ khi {{check_exact=True}}.

| Tham số | Khi nào chỉnh | Lưu ý |
|---|---|---|
| check_row_order=False | SQL không có ORDER BY | tốt hơn: sort cả hai theo khoá rồi so |
| check_dtypes | giữ True | lệch dtype thường là bug thật (Int64 thành Float64 vì null) |
| check_exact / atol | cột tiền, số lượng | tiền nên là số nguyên hoặc decimal, so chính xác |
| check_column_order=False | thứ tự cột không quan trọng | output ghi file nên cố định thứ tự |

~~~text
import polars as pl
from polars.testing import assert_frame_equal
from etl_jobs.inventory import monthly_stock

GOLDEN = "tests/golden/stock_2024_03"

def test_monthly_stock_matches_oracle_golden():
    src = pl.read_parquet(f"{GOLDEN}/moves.parquet")         # snapshot nhỏ đã ẩn danh
    expected = pl.read_parquet(f"{GOLDEN}/oracle_result.parquet")  # output của SQL gốc
    actual = monthly_stock(src)
    keys = ["wh", "sku", "month"]
    assert_frame_equal(actual.sort(keys), expected.sort(keys), check_exact=True)

def diff_rows(ora: pl.DataFrame, py: pl.DataFrame, keys: list[str]) -> pl.DataFrame:
    only_ora = ora.join(py, on=keys, how="anti").with_columns(side=pl.lit("only_oracle"))
    only_py = py.join(ora, on=keys, how="anti").with_columns(side=pl.lit("only_python"))
    return pl.concat([only_ora, only_py])                    # rỗng = khớp khoá
~~~
Golden dataset nên có chủ đích: vài trăm dòng chứa đủ ca biên (SKU không có giao dịch, kho có NULL, giao dịch đúng nửa đêm cuối tháng, số âm do điều chỉnh).

### Oracle giả cho tầng I/O
Logic transform không cần DB. Phần đọc/ghi (bind variable, kiểu dữ liệu trả về, MERGE) cần Oracle thật: chạy container (ví dụ image cộng đồng gvenzl/oracle-free qua testcontainers hoặc docker compose) trong job integration riêng. Lưu ý image Free là bản 23ai, production 19c — tránh dùng cú pháp chỉ có ở bản mới.

### Ví dụ đời thực
Tại công ty bán lẻ hư cấu "Thái Hoà Mart", lần reconciliation đầu tiên cho báo cáo tồn cuối tháng: Oracle 1.284.551 dòng, Polars 1.284.551 dòng, nhưng tổng giá trị tồn lệch 0,03%. Anti-join theo khoá không ra dòng nào thiếu; so từng cột thì có 2.140 dòng lệch giá trị — tất cả là SKU có đơn giá lẻ ba chữ số, do làm tròn kiểu banker so với ROUND của Oracle. Sửa hàm làm tròn, thêm 6 dòng đó vào golden dataset. Sau đó 40 báo cáo được reconcile tự động mỗi đêm trong 3 tuần chạy song song, không lệch dòng nào, rồi mới tắt SQL cũ.

### Trả lời mẫu khi phỏng vấn
"Tôi không tin vào việc chạy thử thấy số giống, nên tôi test ba tầng. Tầng đầu là unit test cho từng hàm transform với DataFrame nhỏ dựng tay, tập trung vào chỗ Oracle khác Python: chuỗi rỗng là NULL, NULL nằm cuối khi sort tăng dần, ROUND làm tròn xa số 0 trong khi round của Python làm tròn banker, SUM tập rỗng ra NULL. Tầng hai là golden test: tôi lấy snapshot dữ liệu đã ẩn danh và output của SQL gốc, lưu Parquet trong repo, rồi so bằng assert_frame_equal sau khi sort theo khoá, giữ check dtype và so chính xác cho cột tiền. Tầng ba là reconciliation trên dữ liệu đầy đủ: chạy song song SQL và Polars, so số dòng, tổng theo khoá, rồi anti-join hai chiều để ra danh sách dòng lệch cụ thể. Oracle container chỉ dùng cho integration test phần I/O. Mỗi lần reconciliation tìm ra lệch, tôi đưa dòng đó vào golden dataset để lỗi không quay lại. Chỉ khi chạy song song vài tuần không lệch tôi mới tắt SQL cũ."

> Senior tip: đưa kết quả reconciliation vào chính PR (số dòng, tổng, số dòng lệch) — reviewer nhìn bảng đó tin hơn đọc 300 dòng Polars. Và luôn giữ một golden test cho bug đã từng xảy ra: sau một năm đó là tài liệu nghiệp vụ chính xác nhất.`,
    follow: [
      'Bạn chọn khoá và cột nào để reconciliation cho bảng 500 triệu dòng mà không kéo hết về một máy?',
      'Nếu SQL gốc có bug mà nghiệp vụ đã quen với kết quả sai, bạn xử lý thế nào khi migrate?',
      'Property-based testing (hypothesis) giúp gì cho test transform?'
    ],
    tags: ['python', 'polars', 'testing', 'assert_frame_equal', 'reconciliation', 'golden-test', 'migration']
  },
  {
    id: 'python-016',
    topic: 'python',
    level: 'senior',
    q: 'Job đêm đọc 30 bảng Oracle và ghi Parquet lên HDFS. Thỉnh thoảng gặp ORA-03113 giữa chừng hoặc HDFS timeout; chạy lại thì dữ liệu bị nhân đôi hoặc thiếu. Bạn thiết kế xử lý lỗi, timeout, retry, idempotency và checkpoint theo batch thế nào?',
    a: `**Tóm tắt:** Chia job thành **batch có khoá xác định** (theo khoảng primary key hoặc partition ngày), mỗi batch: đọc với timeout, retry **chỉ lỗi tạm thời** với backoff có jitter, ghi ra file tạm rồi **rename atomic** sang tên xác định, cuối cùng mới **ghi checkpoint**. Chạy lại bao nhiêu lần cũng ra cùng kết quả (idempotent) và tiếp tục từ batch chưa xong thay vì làm lại từ đầu.

### Vì sao rerun bị nhân đôi
Job kiểu "đọc hết, append vào thư mục" không idempotent: nếu chết sau khi đã ghi 18 bảng, lần chạy lại append thêm 18 bảng đó lần nữa. Nếu chết **giữa lúc ghi một file**, còn lại file dở dang mà Hive/Spark vẫn đọc. Nguyên tắc: mỗi đơn vị công việc phải có **địa chỉ đầu ra xác định** và chỉ "hiện ra" khi đã hoàn chỉnh.

### Phân loại lỗi trước khi retry
| Loại | Ví dụ | Hành động |
|---|---|---|
| Mạng/kết nối tạm thời | ORA-03113, ORA-03135, ORA-12170, DPY-4011 | retry batch với connection mới |
| Tranh chấp | ORA-00060 deadlock | retry sau backoff |
| Snapshot | ORA-01555 snapshot too old | giảm kích thước batch, xem undo retention |
| Lỗi dữ liệu/logic | ORA-00942, ORA-01722 | không retry, fail ngay, báo người |
| HDFS | timeout, NameNode failover | retry với đường dẫn tạm mới |

Retry lỗi logic chỉ làm job chậm thêm 15 phút rồi vẫn fail. Backoff có jitter (ví dụ 2, 4, 8 giây cộng ngẫu nhiên) tránh 30 worker cùng đập vào Oracle vừa khởi động lại.

### Timeout ở mọi tầng
- Kết nối: tham số {{tcp_connect_timeout}} khi connect.
- Mỗi lần gọi DB: {{connection.call_timeout}} (mili giây) trong python-oracledb, để một query bị treo không giữ job cả đêm.
- Cả job: scheduler đặt timeout tổng, vượt thì kill và cảnh báo.

### Batch, ghi atomic, checkpoint
~~~text
def run_table(table: str, ckpt, scn: int) -> None:
    start = ckpt.last_key(table)                         # None = bắt đầu từ đầu
    for lo, hi in key_ranges(table, start=start, size=500_000):
        df = with_retry(lambda: read_range(table, lo, hi, scn),
                        retry_on=TRANSIENT_ORA, attempts=4)  # chỉ lỗi tạm thời
        final = f"/warehouse/{table}/part_{lo}_{hi}.parquet"  # tên xác định
        tmp = f"/warehouse/{table}/_tmp/part_{lo}_{hi}.parquet"
        write_parquet(df, tmp)                            # có thể fail giữa chừng: không sao
        fs.move(tmp, final)                               # rename trên HDFS là atomic
        ckpt.save(table, hi)                              # checkpoint SAU khi file đã chốt
~~~
- **Keyset pagination** ({{WHERE id > :lo AND id <= :hi}}) thay cho OFFSET: mỗi batch tốn như nhau và lặp lại được.
- **Nhất quán giữa các batch**: đọc mọi batch tại cùng một SCN bằng flashback query {{AS OF SCN :scn}}, để dữ liệu đổi trong lúc job chạy không làm tổng lệch. Đổi lại cần undo retention đủ dài, nếu không gặp ORA-01555.
- **Ghi ngược vào Oracle**: dùng MERGE hoặc delete + insert theo khoá batch trong một transaction, commit mỗi batch — rerun không nhân đôi.
- Checkpoint lưu ở chỗ bền (bảng control trong DB hoặc file trên HDFS), kèm run_id và SCN.

### Pitfall
- Lưu checkpoint **trước** khi rename: chết đúng lúc đó thì batch bị bỏ qua vĩnh viễn.
- Retry ở cả tầng hàm, tầng batch và scheduler: 4 x 4 x 3 = 48 lần thử, job "chết chậm" cả đêm.
- Nuốt exception rồi ghi DataFrame rỗng: job xanh nhưng thiếu dữ liệu. Luôn kiểm tra số dòng với COUNT nguồn.

### Ví dụ đời thực
Ở công ty hư cấu "Phúc An Supply", job 30 bảng chạy 2 giờ 40 phút; khoảng 1 lần/tuần gặp ORA-03113 do firewall cắt phiên idle, phải chạy lại từ đầu và hai lần làm nhân đôi doanh số mua hàng trên báo cáo. Sau khi chia batch 500 nghìn dòng, ghi tmp + rename, checkpoint và đọc theo SCN: lỗi mạng chỉ làm chạy lại 1 batch (khoảng 40 giây), thời gian phục hồi trung bình từ 2,5 giờ xuống dưới 2 phút, không còn sự cố nhân đôi trong 6 tháng.

### Trả lời mẫu khi phỏng vấn
"Tôi coi lỗi là chuyện bình thường và thiết kế để chạy lại an toàn. Đầu tiên tôi chia mỗi bảng thành batch theo khoảng khoá chính, dùng keyset pagination chứ không dùng OFFSET, và đọc mọi batch tại cùng một SCN bằng flashback query để dữ liệu nhất quán. Mỗi batch có tên file đầu ra xác định. Tôi ghi vào thư mục tạm rồi rename sang tên cuối, vì rename trên HDFS là atomic nên reader không bao giờ thấy file dở. Chỉ sau khi rename tôi mới ghi checkpoint, nên chạy lại sẽ bỏ qua batch đã xong và ghi đè batch dở. Về retry, tôi phân loại lỗi: lỗi mạng như ORA-03113 hay deadlock thì retry với backoff có jitter và giới hạn số lần, còn lỗi như bảng không tồn tại hay invalid number thì fail ngay. Tôi đặt timeout ở cả kết nối, từng lần gọi bằng call_timeout và cả job. Ở dự án trước, cách này đưa thời gian phục hồi từ hơn hai giờ xuống vài phút và hết hẳn lỗi nhân đôi dữ liệu."

> Senior tip: sau mỗi bảng, so COUNT và SUM của cột tiền giữa nguồn (tại SCN đó) và file đã ghi; lệch thì fail job. Retry giải quyết lỗi tạm thời, nhưng chỉ kiểm tra đối soát mới bắt được lỗi im lặng.`,
    follow: [
      'Vì sao checkpoint phải ghi sau bước rename chứ không phải trước?',
      'Flashback query AS OF SCN có giới hạn gì? Bạn xử lý ORA-01555 thế nào?',
      'Nếu đích là bảng Hive partition theo ngày, bạn làm cho việc ghi lại một partition trở nên idempotent thế nào?'
    ],
    tags: ['python', 'retry', 'idempotency', 'checkpoint', 'python-oracledb', 'hdfs', 'error-handling']
  },
  {
    id: 'python-017',
    topic: 'python',
    level: 'senior',
    q: 'Bảng lịch sử nhập xuất kho 800 triệu dòng (Parquet khoảng 60 GB) cần tổng hợp theo tháng trên worker 32 GB RAM bằng Polars. Bạn giảm bộ nhớ thế nào: LazyFrame + streaming, chọn dtype tối thiểu, Categorical hay Enum, xử lý theo partition — và khi nào phải chuyển sang Spark trên Hadoop?',
    a: `**Tóm tắt:** Không đọc eager cả bảng. Dùng {{scan_parquet}} (lazy) để optimizer đẩy **projection** (chỉ đọc cột cần) và **predicate** (bỏ row group không thoả) xuống tầng đọc file, chạy bằng **streaming engine** và ghi thẳng ra đĩa bằng {{sink_parquet}}. Ép dtype nhỏ nhất đúng nghiệp vụ, cột chuỗi ít giá trị chuyển sang **Enum** (tập cố định) hoặc **Categorical**. Chỉ chuyển sang Spark khi một máy lớn không còn đáp ứng: join/shuffle hai bảng khổng lồ, SLA cần nhiều máy, hoặc dữ liệu vốn nằm trong hệ sinh thái Hive/Spark.

### Cơ chế: vì sao lazy + streaming tiết kiệm RAM
- **Eager** ({{read_parquet}}): giải nén cả 40 cột của 800 triệu dòng vào RAM — 60 GB nén có thể thành vài trăm GB, OOM ngay.
- **Lazy** ({{scan_parquet}}): chỉ xây query plan. Optimizer thấy bạn cần 5 cột nên chỉ đọc 5 cột; thấy filter theo ngày nên dùng thống kê min/max của từng row group trong Parquet để bỏ qua cả khối.
- **Streaming**: xử lý dữ liệu theo từng mẻ nhỏ (morsel) qua toàn bộ pipeline, group_by giữ trạng thái tổng hợp chứ không giữ dữ liệu gốc. Trong Polars 1.x gọi {{collect(engine="streaming")}} (bản cũ dùng {{collect(streaming=True)}}, nay deprecated); {{sink_parquet}} chạy streaming và không giữ kết quả trong RAM. Một số phép chưa hỗ trợ streaming sẽ rơi về engine in-memory — xem plan bằng {{explain()}} và đo thật.

### Dtype: tiết kiệm từ gốc
| Cột | Mặc định | Tối ưu | Lý do |
|---|---|---|---|
| qty | Int64 (8 byte) | Int32 (4 byte) | số lượng một giao dịch không quá 2,1 tỷ |
| unit_price | Float64 | Decimal hoặc Int64 (đơn vị đồng) | tiền không dùng float |
| move_type | String | Enum IN/OUT/ADJ/TRF | 4 giá trị cố định, 1 byte |
| wh | String | Categorical | vài trăm kho, có thể thêm kho mới |

Ước lượng: chuỗi trong Polars 1.x lưu dạng view khoảng 16 byte mỗi giá trị; 800 triệu dòng là khoảng 12,8 GB cho một cột, còn Categorical mã u32 chỉ khoảng 3,2 GB. Kiểm tra thực tế bằng {{df.estimated_size("mb")}}.

**Enum hay Categorical?** Enum khai báo trước tập giá trị: mã hoá ổn định, so sánh và join giữa các DataFrame không lo lệch mã, và gặp giá trị lạ thì báo lỗi — vừa tiết kiệm vừa là kiểm tra dữ liệu. Categorical tự suy tập giá trị từ dữ liệu, hợp với tập mở như mã kho; khi kết hợp Categorical từ hai nguồn khác nhau, đọc kỹ tài liệu bản Polars bạn dùng (các bản 1.x cũ cần {{pl.StringCache()}}, các bản mới đã đổi cơ chế).

~~~text
import polars as pl

MOVE_TYPE = pl.Enum(["IN", "OUT", "ADJ", "TRF"])   # giá trị lạ → lỗi ngay

lf = (
    pl.scan_parquet("/data/moves/**/*.parquet", hive_partitioning=True)
    .filter(pl.col("move_date") >= pl.date(2024, 1, 1))     # predicate pushdown
    .select("wh", "sku", "move_type", "qty", "move_date")   # đọc 5/40 cột
    .with_columns(
        pl.col("move_type").cast(MOVE_TYPE),
        pl.col("wh").cast(pl.Categorical),
    )
    .group_by("wh", "sku", pl.col("move_date").dt.truncate("1mo").alias("month"))
    .agg(pl.col("qty").cast(pl.Int64).sum().alias("qty"))   # cộng bằng Int64, không tràn
)
lf.sink_parquet("/data/out/monthly_moves.parquet")         # streaming ra đĩa
~~~

### Khi streaming vẫn chưa đủ
- **Chia theo partition**: chạy từng tháng một (vòng lặp Python trên danh sách partition), mỗi lần ghi một file; phù hợp khi phép tính không cần nhìn xuyên tháng.
- **Vượt một máy**: join hai bảng hàng tỷ dòng cần shuffle lớn hơn RAM + đĩa local, SLA cần song song nhiều node, hoặc dữ liệu và quyền truy cập đã quản lý trong Hive/Spark → dùng PySpark trên cluster Hadoop. Nhưng thử trước một VM nhiều RAM: thường rẻ và đơn giản hơn vận hành cluster.

### Ví dụ đời thực
Tại công ty hư cấu "Đông Sơn Distribution", job tổng hợp tháng dùng {{read_parquet}} rồi group_by, cần máy 256 GB RAM và vẫn OOM vào cuối quý. Chuyển sang scan_parquet + chỉ chọn 5 cột + Enum/Categorical + sink_parquet: đỉnh bộ nhớ đo được khoảng 9 GB, thời gian chạy từ 47 phút xuống 11 phút, chuyển về worker 32 GB và giảm chi phí compute khoảng 70%. Enum còn bắt được 1.200 dòng move_type bẩn từ hệ thống cũ.

### Trả lời mẫu khi phỏng vấn
"Với 800 triệu dòng trên máy 32 GB, tôi không bao giờ đọc eager. Tôi dùng scan_parquet để có LazyFrame, nhờ đó optimizer chỉ đọc đúng các cột cần và dùng thống kê min max của row group để bỏ qua dữ liệu ngoài khoảng ngày. Sau đó tôi chạy bằng streaming engine và ghi kết quả ra đĩa bằng sink_parquet, nên bộ nhớ chỉ giữ trạng thái tổng hợp chứ không giữ dữ liệu gốc. Tôi ép dtype theo nghiệp vụ: số lượng Int32 nhưng cộng bằng Int64, tiền không dùng float, loại giao dịch là Enum vì tập giá trị cố định và Enum còn bắt được giá trị bẩn, mã kho là Categorical. Một cột chuỗi 800 triệu dòng có thể tốn hơn chục GB, chuyển sang mã số còn khoảng ba GB. Nếu vẫn chưa đủ tôi chia theo partition tháng. Tôi chỉ chuyển sang Spark khi cần shuffle vượt khả năng một máy hoặc SLA cần nhiều node; trước đó tôi thử một máy RAM lớn vì rẻ và dễ vận hành hơn cluster."

> Senior tip: đo trước khi tối ưu — chạy job với công cụ đo bộ nhớ đỉnh (ví dụ {{/usr/bin/time -v}} hoặc metrics container) rồi mới chọn cách. Và đừng chuyển cột tiền sang Float32 để tiết kiệm RAM: lệch vài đồng trên báo cáo tài chính tốn kém hơn nhiều so với tiền RAM.`,
    follow: [
      'Làm sao biết một phép trong plan có chạy được bằng streaming engine hay không?',
      'Bạn chọn row group size và cách partition Parquet thế nào để predicate pushdown hiệu quả?',
      'Khi nào Enum gây phiền và bạn xử lý giá trị mới xuất hiện thế nào?'
    ],
    tags: ['python', 'polars', 'streaming', 'memory', 'dtype', 'enum', 'categorical', 'spark']
  },
  {
    id: 'python-018',
    topic: 'python',
    level: 'senior',
    q: 'Job cần trích 120 bảng Oracle (chủ yếu chờ I/O) rồi biến đổi bằng Polars. Bạn thiết kế song song thế nào: ThreadPoolExecutor bao nhiêu worker, gắn với connection pool ra sao, khi nào dùng ProcessPoolExecutor hoặc asyncio, và làm sao để không làm quá tải Oracle production?',
    a: `**Tóm tắt:** Phần trích Oracle dùng **ThreadPoolExecutor** vì thời gian chủ yếu là chờ mạng và DB — luồng nhả GIL khi chờ socket. Số worker **bằng** {{max}} của connection pool, và pool bị giới hạn bởi quota phiên DBA cho phép cùng khả năng chịu tải của Oracle chứ không phải số bảng. Phần biến đổi để **Polars tự đa luồng** (engine Rust); chỉ dùng ProcessPoolExecutor cho code Python thuần nặng CPU. asyncio (python-oracledb có API async ở thin mode) hợp với hàng nghìn lời gọi nhỏ, còn với ETL thì thread đơn giản hơn.

### Vì sao số worker không phải "càng nhiều càng nhanh"
Mỗi worker giữ một session Oracle. Mỗi session chạy full scan tiêu tốn CPU, I/O và PGA trên DB server. Đi từ 8 lên 32 worker thường **không** nhanh gấp 4 vì đĩa và CPU DB đã bão hoà; ngược lại làm chậm cả hệ thống OLTP dùng chung và có thể chạm giới hạn {{SESSIONS_PER_USER}} trong profile, làm job lỗi khi xin kết nối. Cách đúng: bắt đầu ở 4–8, đo throughput (dòng/giây) và tải DB (AWR, wait event), tăng tới khi throughput không tăng nữa.

### Gắn thread pool với connection pool
~~~text
from concurrent.futures import ThreadPoolExecutor, as_completed
import oracledb
import polars as pl

POOL_MAX = 8
pool = oracledb.create_pool(user=USER, password=PWD, dsn=DSN,
                            min=2, max=POOL_MAX, increment=2)

def extract(table: str) -> int:
    with pool.acquire() as conn:                      # mượn connection, tự trả khi xong
        df = pl.read_database(f"SELECT * FROM {table}", connection=conn)  # table từ whitelist
    df.write_parquet(f"/stage/{table}.parquet")       # ghi xong mới trả kết quả
    return df.height

failed = {}
with ThreadPoolExecutor(max_workers=POOL_MAX) as ex:  # worker = pool max, không hơn
    futures = {ex.submit(extract, t): t for t in TABLES}
    for fut in as_completed(futures):
        try:
            fut.result()                              # exception của worker nổi lên ở đây
        except oracledb.Error as e:
            failed[futures[fut]] = str(e)             # gom lỗi, không nuốt
if failed:
    raise RuntimeError(f"{len(failed)} bảng lỗi: {sorted(failed)}")
~~~
Điểm cần chú ý:
- Worker nhiều hơn pool max thì các thread thừa chỉ đứng chờ {{acquire}} — không nhanh hơn, chỉ khó debug.
- **Exception trong thread không tự hiện ra**: nếu không gọi {{result()}}, lỗi bị nuốt và job báo xanh. Luôn duyệt hết futures.

### CPU: đừng chồng song song lên song song
Polars đã dùng toàn bộ core qua thread pool riêng. Nếu bọc mỗi job Polars trong ProcessPoolExecutor 8 process, mỗi process lại mở số luồng bằng số core → 8 x 16 luồng tranh 16 core (oversubscription), chậm hơn và tốn RAM gấp nhiều lần. Dùng process khi code là Python thuần (parse định dạng lạ, logic từng dòng), khi đó:
- Truyền **đường dẫn file**, không truyền DataFrame lớn (pickle tốn thời gian và RAM).
- Connection không chia sẻ qua process: tạo trong {{initializer}} của từng process.
- Nếu vẫn chạy Polars trong process, đặt {{POLARS_MAX_THREADS}} trước khi import polars.

| Công cụ | Hợp với | Lưu ý |
|---|---|---|
| ThreadPoolExecutor | trích nhiều bảng, ghi file | giới hạn theo pool |
| Polars đa luồng sẵn | biến đổi DataFrame | không bọc thêm |
| ProcessPoolExecutor | Python thuần nặng CPU | pickle, connection riêng |
| asyncio + oracledb async | hàng nghìn lời gọi nhỏ | cả chuỗi phải async |

### Ví dụ đời thực
Ở công ty hư cấu "An Khang Retail", job trích 120 bảng chạy tuần tự mất 3 giờ 10 phút. Bản đầu tiên dùng 40 thread không có pool: DBA báo CPU Oracle 95%, hệ thống bán hàng chậm và 12 bảng lỗi ORA-02391 (vượt SESSIONS_PER_USER). Bản sửa: pool max 8, 8 worker, bảng lớn submit trước, gom lỗi qua future. Thời gian còn 38 phút, CPU Oracle đỉnh 55%, không còn lỗi phiên; tăng lên 12 worker chỉ nhanh thêm 3 phút nên giữ ở 8.

### Trả lời mẫu khi phỏng vấn
"Phần trích Oracle chủ yếu là chờ I/O nên tôi dùng ThreadPoolExecutor; khi chờ socket thread nhả GIL nên song song thật. Tôi tạo connection pool của python-oracledb và đặt số worker bằng đúng max của pool. Con số đó không phải số bảng mà do DBA và Oracle quyết định: quota session của user, CPU và I/O của DB đang phục vụ cả OLTP. Tôi bắt đầu khoảng tám, đo throughput và tải DB rồi mới tăng. Mỗi task mượn connection bằng with để chắc chắn trả lại, tôi duyệt as_completed và gọi result để exception không bị nuốt, gom bảng lỗi lại rồi fail job nếu có. Bảng lớn submit trước để tránh đuôi dài. Phần biến đổi tôi để Polars tự đa luồng, không bọc thêm ProcessPool vì sẽ bị oversubscription. ProcessPool tôi chỉ dùng cho code Python thuần nặng CPU, truyền đường dẫn file chứ không truyền DataFrame. Asyncio tôi để dành cho trường hợp hàng nghìn lời gọi nhỏ. Ở dự án trước, cách này giảm job từ hơn ba giờ xuống khoảng bốn mươi phút mà CPU Oracle vẫn dưới sáu mươi phần trăm."

> Senior tip: hỏi DBA trước khi chọn số worker và xin một service riêng cho ETL (Resource Manager có thể giới hạn CPU cho nhóm phiên đó). Chạy job trích ngoài giờ cao điểm và đo bằng AWR — số liệu từ phía DB thuyết phục hơn mọi lập luận về GIL.`,
    follow: [
      'Vì sao exception trong ThreadPoolExecutor có thể bị nuốt và bạn phát hiện thế nào?',
      'Bạn chọn min, max, increment cho connection pool dựa trên gì?',
      'Khi nào asyncio với python-oracledb async thật sự đáng dùng hơn thread?'
    ],
    tags: ['python', 'concurrency', 'threadpoolexecutor', 'processpoolexecutor', 'asyncio', 'connection-pool', 'python-oracledb']
  },
  {
    id: 'python-019',
    topic: 'python',
    level: 'mid',
    q: 'Team sắp có 30 job migrate (đơn hàng, tồn kho, mua hàng, mỗi job một nhóm bảng). Bạn tổ chức project Python thế nào: cấu trúc thư mục, một CLI chung (argparse hoặc typer), config theo môi trường và logging có run_id để tra lỗi trên cluster?',
    a: `**Tóm tắt:** Một package duy nhất theo **src layout**: phần dùng chung (kết nối DB, đọc/ghi, config, logging) nằm ở {{common}}, mỗi job là một module có hàm {{run}} cùng chữ ký, đăng ký vào một registry. Một **CLI chung** nhận tên job, ngày nghiệp vụ, môi trường; config đọc theo thứ tự ưu tiên CLI > biến môi trường > file theo môi trường > mặc định. Logging cấu hình **một lần** ở entry point, mỗi dòng log có {{run_id}} và tên job; lỗi thì log stack trace và trả exit code khác 0 cho scheduler.

### Cấu trúc thư mục
~~~text
etl-jobs/
  pyproject.toml            # dependency, [project.scripts] etl-jobs = "etl_jobs.cli:main"
  src/etl_jobs/
    cli.py                  # entry point duy nhất
    common/config.py        # dataclass Config, đọc env + file
    common/db.py            # tạo pool python-oracledb
    common/io.py            # đọc/ghi Parquet, HDFS
    jobs/__init__.py        # REGISTRY = {"orders": orders.run, ...}
    jobs/orders.py          # def run(ctx: JobContext) -> None
    jobs/inventory.py
    jobs/purchasing.py
  config/dev.yaml  config/uat.yaml  config/prod.yaml   # không chứa mật khẩu
  tests/
~~~
Vì sao **src layout**: test chạy trên package đã cài chứ không vô tình import từ thư mục hiện tại, nên lỗi thiếu file khi đóng gói lộ ra ngay trong CI.

### CLI chung
~~~text
import argparse, logging, sys, uuid
from etl_jobs.jobs import REGISTRY

def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(prog="etl-jobs")
    p.add_argument("job", choices=sorted(REGISTRY))
    p.add_argument("--date", required=True, help="ngày nghiệp vụ YYYY-MM-DD")
    p.add_argument("--env", default="dev", choices=["dev", "uat", "prod"])
    p.add_argument("--dry-run", action="store_true")    # chạy nhưng không ghi
    args = p.parse_args(argv)                            # argv truyền vào được → dễ test
    run_id = uuid.uuid4().hex[:12]
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s "
                        + "run=" + run_id + " %(name)s %(message)s")
    log = logging.getLogger("etl_jobs")
    try:
        REGISTRY[args.job](date=args.date, env=args.env, dry_run=args.dry_run)
    except Exception:
        log.exception("job %s thất bại", args.job)       # log kèm stack trace
        return 1                                         # exit code khác 0 cho scheduler
    return 0

if __name__ == "__main__":
    sys.exit(main())
~~~

| | argparse | typer | click |
|---|---|---|---|
| Có sẵn trong stdlib | có | không | không |
| Khai báo tham số | gọi add_argument | type hints của hàm | decorator |
| Subcommand, help đẹp | làm tay | tự sinh | tốt |
| Hợp khi | ít phụ thuộc, image nhỏ | nhiều lệnh, team thích type hints | đã quen click |

### Config theo môi trường
- Dùng {{dataclass(frozen=True)}} cho Config để sai tên field là lỗi ngay, không lỗi KeyError lúc 2 giờ sáng.
- **Python 3.10 chưa có tomllib** (có từ 3.11): đọc TOML cần package {{tomli}}, hoặc dùng YAML/biến môi trường.
- Mật khẩu không nằm trong file config; chỉ đọc từ secret manager hoặc biến môi trường lúc chạy.

### Logging cho cluster
- {{logging.getLogger(__name__)}} trong từng module; chỉ entry point mới cấu hình handler.
- Log ra stdout; trên cluster nên dùng định dạng JSON để hệ thống thu thập log tìm theo run_id, job, batch.
- Dùng tham số kiểu {{log.info("đọc %d dòng", n)}} để chuỗi chỉ được dựng khi log thật sự được ghi.

### Ví dụ đời thực
Ở công ty hư cấu "Hưng Thịnh Supply", 30 script rời rạc mỗi cái tự viết kết nối Oracle và print ra log; khi job đêm lỗi, người trực mất trung bình 45 phút để tìm đúng log và biết script chạy với tham số nào. Gom về một package, một CLI, log có run_id: thời gian tìm nguyên nhân còn khoảng 8 phút, code trùng lặp giảm khoảng 3.000 dòng, thêm job mới chỉ là viết một module và một dòng trong registry.

### Trả lời mẫu khi phỏng vấn
"Tôi gom mọi job vào một package theo src layout. Phần dùng chung như tạo pool python-oracledb, đọc ghi Parquet, config và logging nằm trong common; mỗi job là một module có hàm run cùng chữ ký và được đăng ký trong một registry, giống nhiều class cùng implement một interface bên Java. Có một CLI duy nhất, tôi dùng argparse vì có sẵn, nhận tên job, ngày nghiệp vụ, môi trường và cờ dry run; hàm main nhận argv để test được. Config đi theo thứ tự ưu tiên tham số dòng lệnh, biến môi trường, file theo môi trường rồi mới tới mặc định, gói trong dataclass frozen; lưu ý Python 3.10 chưa có tomllib nên cần tomli hoặc YAML. Mật khẩu không bao giờ nằm trong file config. Logging chỉ cấu hình một lần ở entry point, mỗi dòng có run id và tên job, khi lỗi thì log exception kèm stack trace và trả exit code khác không để scheduler biết. Ở dự án trước, cách này rút thời gian tìm lỗi job đêm từ gần một giờ xuống dưới mười phút."

> Senior tip: thêm lệnh {{etl-jobs <job> --dry-run}} chạy đủ bước đọc và transform nhưng không ghi — dùng nó để kiểm tra trên UAT trước mỗi release. Và giữ exit code có ý nghĩa (1 lỗi dữ liệu, 2 lỗi cấu hình) để scheduler quyết định retry hay báo người.`,
    follow: [
      'Vì sao chỉ entry point mới được cấu hình logging handler?',
      'Bạn test hàm main của CLI thế nào mà không cần chạy job thật?',
      'Khi nào bạn tách mỗi nhóm job thành một repo hoặc image riêng?'
    ],
    tags: ['python', 'cli', 'argparse', 'typer', 'logging', 'config', 'project-structure']
  },
  {
    id: 'python-020',
    topic: 'python',
    level: 'lead',
    q: 'Bạn là Lead của team 6 người viết Python migrate từ Oracle, nhiều code do AI (Copilot, LLM) sinh ra. Bạn xây checklist code review thế nào? Nêu các anti-pattern pandas/Polars hay gặp (iterrows, apply, chained assignment…) và quy ước team để review nhanh mà vẫn chặn được lỗi.',
    a: `**Tóm tắt:** Để **máy** lo phần máy làm được (ruff, mypy, test, coverage, quét secret) và để **người** review những thứ máy không thấy: ngữ nghĩa so với SQL gốc, cardinality của join, xử lý NULL, idempotency, tài nguyên và hiệu năng. Code AI sinh được review **chặt hơn**, không lỏng hơn: AI hay dùng API cũ hoặc tự bịa, viết vòng lặp từng dòng và nuốt exception. Quy ước team: PR nhỏ, có kèm SQL gốc và bảng reconciliation, tác giả phải giải thích được từng dòng — kể cả dòng do AI viết.

### Checklist review (theo mức độ rủi ro)
1. **Đúng nghiệp vụ**: so với SQL gốc — NULL, chuỗi rỗng, làm tròn, timezone, thứ tự sort; có golden test hay reconciliation chưa.
2. **Join**: cardinality đúng chưa? Join many-to-many làm nhân dòng và phình tổng tiền. pandas có {{merge(..., validate="many_to_one")}}, Polars 1.x có tham số {{validate}} cho join ("m:1"...) — yêu cầu dùng.
3. **Bảo mật**: SQL ghép bằng f-string với giá trị đầu vào → bắt buộc bind variable; không có mật khẩu, DSN thật trong code hoặc notebook.
4. **Lỗi**: không có {{except Exception: pass}}; retry chỉ cho lỗi tạm thời; ghi idempotent.
5. **Tài nguyên**: connection/cursor đóng bằng with; không đọc cả bảng khi chỉ cần vài cột.
6. **Hiệu năng**: không vòng lặp từng dòng trên DataFrame; không collect giữa chừng trong vòng lặp.
7. **Quan sát**: log có số dòng vào/ra, không log dữ liệu nhạy cảm.

### Anti-pattern pandas/Polars và cách sửa
| Anti-pattern | Vì sao tệ | Sửa |
|---|---|---|
| iterrows | tạo Series cho từng dòng, mất dtype, chậm cỡ 100 lần | biểu thức vectorized |
| apply(axis=1) | vẫn là vòng lặp Python | np.where, phép toán cột |
| chained assignment | có thể ghi vào bản copy, không đổi gì; pandas 3 bật Copy-on-Write nên không bao giờ ghi | một lần .loc[mask, col] |
| inplace=True | không nhanh hơn, khó đọc, sắp bị bỏ dần | gán lại biến |
| Polars map_elements | gọi Python từng phần tử, mất đa luồng | pl.when, biểu thức có sẵn |
| groupby trong Polars, pl.count() | API cũ AI hay sinh | group_by, pl.len() |

~~~text
# Kiểu AI hay sinh: đúng kết quả với dữ liệu nhỏ, chậm và có bug
for i, row in df.iterrows():                     # tạo Series mỗi dòng
    if row["qty"] < row["safety_stock"]:
        df.loc[i, "alert"] = True                 # ghi từng ô
df[df["wh"] == "HN"]["alert"] = False             # chained assignment: có thể không ghi gì

# Sửa: vectorized, mỗi phép gán một lần
df["alert"] = df["qty"] < df["safety_stock"]
df.loc[df["wh"] == "HN", "alert"] = False

# Polars: biểu thức, không UDF
out = stock.with_columns(
    alert=(pl.col("qty") < pl.col("safety_stock")) & (pl.col("wh") != "HN")
)
~~~
Với pandas 2.x, bật {{pd.options.mode.copy_on_write = True}} ngay từ bây giờ để hành vi giống pandas 3 và chained assignment lộ ra sớm.

### Quy ước riêng cho code AI sinh
- AI là **người viết nháp**, tác giả PR chịu trách nhiệm: reviewer có quyền hỏi "dòng này làm gì" và tác giả phải trả lời được.
- Kiểm tra mọi API lạ trong tài liệu chính thức: AI hay bịa tham số hoặc dùng API đã deprecated.
- Yêu cầu test cho mọi hàm AI viết, đặc biệt ca NULL và tập rỗng — chỗ AI hay sai nhưng trông rất hợp lý.

### Quy trình để review nhanh
- PR dưới khoảng 400 dòng; template PR có: SQL gốc, link ticket, bảng reconciliation (số dòng, tổng, số dòng lệch).
- Job chạy production cần 2 approve, trong đó một người hiểu nghiệp vụ kho.

### Ví dụ đời thực
Ở công ty hư cấu "Sao Việt Logistics", sau 2 tháng dùng AI sinh code, team gặp 3 sự cố: báo cáo mua hàng nhân đôi tiền do join many-to-many, một job chạy 4 giờ vì apply(axis=1) trên 30 triệu dòng, và một mật khẩu UAT lọt vào notebook. Sau khi áp checklist + validate join + quét secret + template PR: thời gian review trung bình từ 2 ngày xuống 6 giờ (PR nhỏ hơn, CI lọc trước), 3 tháng tiếp theo không có sự cố cùng loại, job 4 giờ còn 9 phút sau khi bỏ apply.

### Trả lời mẫu khi phỏng vấn
"Tôi chia review thành hai lớp. Lớp máy gồm ruff, mypy, test có coverage và quét secret, chạy trong CI; PR chưa xanh thì chưa review và reviewer không bình luận style. Lớp người tập trung vào thứ máy không thấy: kết quả có khớp SQL gốc không, xử lý NULL, chuỗi rỗng, làm tròn ra sao, join có đúng cardinality không — tôi yêu cầu dùng tham số validate của merge hoặc join để chặn nhân dòng — SQL có dùng bind variable không, ghi dữ liệu có idempotent không. Về anti-pattern, tôi chặn iterrows và apply theo dòng, thay bằng biểu thức vectorized; chặn chained assignment và bật copy on write trên pandas 2 để giống pandas 3; trong Polars thì chặn map_elements và API cũ như groupby. Với code AI sinh, tác giả vẫn chịu trách nhiệm và phải giải thích được từng dòng, mọi API lạ phải đối chiếu tài liệu, và phải có test cho ca NULL và tập rỗng. PR có template kèm SQL gốc và bảng reconciliation. Ở dự án trước, cách này giảm thời gian review từ hai ngày xuống vài giờ và chặn hẳn lỗi nhân đôi tiền."

> Senior tip: biến mỗi lỗi lọt qua review thành một rule tự động (rule ruff, test, hoặc mục trong template PR) thay vì thêm một dòng vào checklist dài. Checklist dài quá 10 mục thì không ai đọc; máy thì đọc hết mọi lần.`,
    follow: [
      'Bạn đo hiệu quả của quy trình code review bằng chỉ số nào?',
      'Làm sao phát hiện join many-to-many trước khi nó làm sai báo cáo tiền?',
      'Bạn đặt chính sách gì cho việc dùng AI sinh code với dữ liệu và schema nội bộ?'
    ],
    tags: ['python', 'code-review', 'pandas', 'polars', 'anti-pattern', 'ai-generated-code', 'lead']
  },
  {
    id: 'python-021',
    topic: 'python',
    level: 'mid',
    q: 'Bạn nhận file export từ Oracle định dạng CSV vài gigabyte, có dấu tiếng Việt, dòng xuống dòng nằm trong dữ liệu, và không rõ encoding là UTF-8 hay cp1252. Bạn đọc và xử lý an toàn thế nào mà không bị lỗi mã hóa hay hết RAM?',
    a: `**Tóm tắt:** Khi đọc file CSV xuất từ Oracle, bạn phải xác định **encoding** (biến byte thành chữ) và xử lý **BOM** (dấu hiệu UTF-8 ở đầu file) và **dấu xuống dòng nằm trong dữ liệu** (trong trường nháy đôi). Để đọc vài gigabyte mà không hết RAM, đừng nạp toàn bộ file vào list; hãy dùng module **csv** của Python đọc theo dòng, hoặc **Polars scan_csv** đọc lazy (chỉ đọc khi cần). Encoding sai làm chữ tiếng Việt hỏng, BOM dính vào tên cột đầu gây KeyError, và tự cắt dòng làm hỏng dữ liệu có xuống dòng trong ô.

### Encoding UTF-8 vs cp1252 vs latin-1
File xuất từ Oracle trên Windows thường có encoding **cp1252** (bản mã Windows Tây Âu), không phải UTF-8. Trong cp1252, byte của chữ tiếng Việt (đ, ă, â…) không khớp UTF-8, nên đọc nhầm encoding chữ hỏng thành kí tự lạ. **latin-1 (ISO-8859-1)** là bản mã đơn byte: mọi byte đều hợp lệ nên đọc không crash, nhưng chữ tiếng Việt sẽ sai nếu file thực chất là UTF-8.

Cách an toàn là thử UTF-8 trước, fallback cp1252 nếu lỗi:

~~~text
import csv

def open_export(path):
    for enc in ("utf-8", "cp1252"):
        try:
            with open(path, encoding=enc, newline="") as f:
                reader = csv.reader(f)
                header = next(reader)
                return enc, header, reader
        except UnicodeDecodeError:
            continue
    raise ValueError(f"Không xác định được encoding của {path}")
~~~

Nếu file bắt đầu bằng **BOM** (3 byte EF BB BF của UTF-8), dùng {{encoding="utf-8-sig"}} tự loại bỏ BOM. Nếu dùng {{utf-8}} thường, BOM sẽ dính vào tên cột đầu thành ký tự BOM + tên cột, gây KeyError khi truy cập cột.

### Dấu xuống dòng nằm trong dữ liệu
CSV cho phép trường có nháy đôi chứa xuống dòng, ví dụ:

~~~text
sku,note
A1,"giao hàng
sáng sớm"
B2,"không ghi chú"
~~~

Nếu đọc bằng {{for line in f}} hay {{splitlines()}}, dòng {{giao hàng}} và {{sáng sớm}} bị tách thành hai dòng riêng, số cột không khớp và dữ liệu hỏng. Module **csv** hiểu quy tắc nháy đôi: một dòng logic có thể kéo dài nhiều dòng vật lý khi trong nháy đôi. Luôn dùng {{csv.reader}} hoặc {{csv.DictReader}}, đừng tự cắt dòng.

### Đọc file vài gigabyte không hết RAM
{{list(csv.reader(f))}} nạp toàn bộ file vào RAM — file 5 GB có thể biến thành 20 GB RAM vì mỗi ô là một chuỗi Python. Cách đúng là **iterator**: mỗi lần chỉ giữ một dòng trong RAM.

~~~text
import csv

def stream_rows(path):
    with open(path, encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            yield row   # mỗi lần trả một dòng, bộ nhớ gần hằng số

for row in stream_rows("export_5gb.csv"):
    if row["move_type"] == "OUT":
        process(row)   # xử lý xong dòng này thì thả, không tích lũy
~~~

Nếu cần tính toán nhanh trên hàng triệu dòng, dùng **Polars scan_csv**: đọc lazy (không nạp hết) và chạy đa luồng native.

~~~text
import polars as pl

lf = pl.scan_csv("export_5gb.csv", encoding="utf8-lossy", try_parse_dates=False)
df = (
    lf.filter(pl.col("move_type") == "OUT")
    .group_by("sku")
    .agg(pl.col("qty").sum())
    .collect()
)
~~~

{{try_parse_dates=False}} tránh Polars cố_parse ngày tự động (tốn thời gian và có thể hỏng định dạng Oracle). {{encoding="utf8-lossy"}} thay thế ký tự không hợp lệ thay vì crash — phù hợp khi encoding không chắc chắn.

### Bảng so sánh cách đọc

| Cách | Bộ nhớ | Tốc độ | Dùng khi |
|---|---|---|---|
| {{list(csv.reader(f))}} | toàn bộ file trong RAM | chậm với file lớn | file nhỏ, truy cập ngẫu nhiên nhiều lần |
| {{csv.reader}} lặp theo dòng | chỉ một dòng | vừa | file lớn, xử lý đơn luồng |
| {{pl.scan_csv}} + collect | streaming, thấp | nhanh, đa luồng | file vài GB trở lên |

### Ví dụ đời thực
Tại **Hải Anh Logistics** (hư cấu), file xuất kho từ Oracle 12 GB, 60 triệu dòng, chữ tiếng Việt và ghi chú chứa xuống dòng. Lập viên ban đầu viết {{rows = list(csv.reader(open(path)))}}: trên VM 16 GB, process bị OOM sau 20 phút. Sau đó chuyển sang {{csv.DictReader}} lặp theo dòng, xử lý và ghi ngay ra Parquet: peak RAM còn 400 MB, chạy 7 phút. Một lần dữ liệu bị hỏng chữ tiếng Việt vì file thực chất là cp1252 nhưng đọc bằng utf-8; sửa bằng hàm thử encoding ở trên, sau đó 0 lỗi mã hóa.

### Trả lời mẫu khi phỏng vấn
"Khi nhận file CSV xuất từ Oracle, tôi không giả định encoding là UTF-8, vì Oracle trên Windows thường xuất cp1252. Tôi thử mở bằng UTF-8, nếu lỗi UnicodeDecodeError thì fallback sang cp1252, và dùng utf-8-sig để tự loại bỏ BOM nếu có, chứ không thì BOM sẽ dính vào tên cột đầu và gây KeyError. Với dấu xuống dòng trong dữ liệu, CSV cho phép trường nháy dài chứa xuống dòng, nên tôi dùng csv.DictReader thay vì tự cắt dòng bằng splitlines, vì cách tự cắt sẽ làm hỏng dữ liệu. Để đọc vài gigabyte mà không hết RAM, tôi lặp theo dòng bằng generator, mỗi lần chỉ giữ một dòng, xử lý xong thì thả; nếu cần tính toán nhanh tôi dùng Polars scan_csv để đọc lazy và chạy đa luồng. Mục tiêu là peak RAM không tỉ lệ với kích thước file."

> Senior tip: Trước khi chạy job trên production, hãy lấy mẫu 1000 dòng đầu bằng editor hex (ví dụ {{head -c 200 file.csv | xxd}}) để nhìn thấy BOM và ký tự lạ, đừng đợi job chạy nửa tiếng mới biết sai encoding.`,
    follow: [
      'csv.DictReader và csv.reader khác nhau thế nào? Khi nào chọn cái nào?',
      'Nếu file có cột số nhưng đọc ra toàn chuỗi, bạn ép kiểu thế nào mà không crash khi có ô trống?',
      'Polars scan_csv và read_csv khác nhau ra sao?'
    ],
    tags: ['python', 'csv', 'encoding', 'bom', 'oracle-export', 'polars', 'memory']
  },
  {
    id: 'python-022',
    topic: 'python',
    level: 'mid',
    q: 'Bạn cần chuyển cột DATE và TIMESTAMP từ Oracle sang Python để tính khoảng thời gian giữa hai đơn hàng. Giải thích naive vs aware datetime, zoneinfo từ Python 3.9, Oracle DATE/TIMESTAMP khi về Python thành gì, và bẫy giờ mùa hè (DST). So sánh ngắn với java.time.',
    a: `**Tóm tắt:** {{datetime}} trong Python có hai loại: **naive** không biết múi giờ (giống {{LocalDateTime}} trong Java) và **aware** biết múi giờ (giống {{ZonedDateTime}} hoặc {{OffsetDateTime}}). Từ Python 3.9, module **zoneinfo** cung cấp múi giờ thực tế (Ho Chi Minh, New York…) kèm quy tắc giờ mùa hè. Oracle DATE là ngày kèm giờ không có múi giờ, TIMESTAMP có độ chính xác đến tỷ phân giây; python-oracledb đọc DATE và TIMESTAMP thường thành {{datetime}} **naive**. Không bao giờ cộng hoặc so sánh naive với aware — Python ném TypeError.

### Naive và aware hoạt động thế nào
{{datetime.now()}} trả về naive: chỉ là năm, tháng, ngày, giờ, phút, giây, không gắn múi giờ. Để gắn múi giờ, dùng {{zoneinfo.ZoneInfo}}:

~~~text
from datetime import datetime
from zoneinfo import ZoneInfo

naive = datetime(2026, 6, 15, 8, 30)             # không biết múi giờ
print(naive)   # 2026-06-15 08:30:00

hcm = ZoneInfo("Asia/Ho_Chi_Minh")
aware = datetime(2026, 6, 15, 8, 30, tzinfo=hcm) # biết múi giờ
print(aware)   # 2026-06-15 08:30:00+07:00

utc = ZoneInfo("UTC")
print(aware.astimezone(utc))   # đổi sang UTC: 2026-06-15 01:30:00+00:00
~~~

{{astimezone}} đổi múi giờ giữ đúng thời điểm thực. {{replace(tzinfo=...)}} chỉ gắn nhãn múi giờ **không đổi giờ**, nên chỉ dùng khi chắc giờ ban đầu đã đúng múi đó — dùng sai sẽ sinh thời điểm không tồn tại.

### Oracle DATE / TIMESTAMP về Python thành gì
Oracle DATE chứa năm–tháng–ngày–giờ–phút–giây, không có múi giờ. python-oracledb ở thin mode đọc DATE thành {{datetime.datetime}} **naive**. TIMESTAMP cũng đọc thành {{datetime}} naive trong trường hợp phổ biến; nếu cột có múi giờ rõ ràng (TIMESTAMP WITH TIME ZONE), giá trị về có thể mang offset tùy phiên và phiên bản driver.

Quan trọng: khi đọc DATE từ Oracle, bạn **không biết** múi giờ của giá trị đó. Thông thường hệ thống Oracle lưu theo giờ server hoặc giờ ứng dụng. Nếu bạn giả định là UTC khi thực tế là giờ Hà Nội, mọi tính toán khoảng thời gian sẽ sai 7 giờ. Luôn xác định với DBA hoặc nhóm phát triển Oracle cột DATE lưu theo múi giờ nào, rồi gắn {{ZoneInfo}} tương ứng bằng {{replace(tzinfo=...)}}.

### Bẫy giờ mùa hè (DST)
Một số múi giờ (Mỹ, Âu) spring forward (bỏ 1 giờ) vào mùa xuân và fall back (thêm 1 giờ) vào mùa thu. Trong ngày fall back, một giờ địa phương xuất hiện **hai lần** (ví dụ 1h30 lần đầu và lần sau). Nếu tạo aware datetime bằng {{replace(tzinfo=ZoneInfo("America/New_York"))}} vào lúc mơ hồ, zoneinfo chọn một lựa chọn mặc định có thể sai. Giải pháp: dùng thuộc tính {{fold}} (0 hoặc 1) để chỉ rõ lần đầu hay lần sau, hoặc chuyển về UTC ngay khi nhập rồi mới tính toán. Việt Nam không áp DST, nên {{Asia/Ho_Chi_Minh}} luôn +07:00, không bị bẫy này — nhưng nếu kết nối với đối tác Mỹ/Au thì phải xử lý.

~~~text
from zoneinfo import ZoneInfo
ny = ZoneInfo("America/New_York")
# 2026-11-01 01:30 xảy ra hai lần tại New York (lùi giờ)
d1 = datetime(2026, 11, 1, 1, 30, fold=0, tzinfo=ny)   # lần đầu EDT (-04:00)
d2 = datetime(2026, 11, 1, 1, 30, fold=1, tzinfo=ny)   # lần sau EST (-05:00)
print(d1.utcoffset())   # -4:00
print(d2.utcoffset())   # -5:00
~~~

### So sánh với java.time

| Java | Python | Ghi chú |
|---|---|---|
| {{LocalDateTime}} | {{datetime}} (naive) | không múi giờ |
| {{ZonedDateTime}} | {{datetime}} + {{ZoneInfo}} (aware) | có múi giờ, quy tắc DST |
| {{OffsetDateTime}} | {{datetime}} + {{timezone}} / {{ZoneInfo}} | có offset cố định |
| {{Instant}} | {{datetime}} UTC (aware) | thời điểm tuyệt đối |
| {{DateTimeFormatter}} | {{strftime}} / {{strptime}} | định dạng chuỗi |

Dự án mới nên dùng {{zoneinfo}} thay vì thư viện cũ {{pytz}} (API khác, dùng {{localize}} thay vì gắn trực tiếp).

### Ví dụ đời thực
Tại **Sông Mã Retail** (hư cấu), hệ thống xuất đơn hàng từ Oracle cột {{ORDER_DATE}} kiểu DATE, quy ước lưu theo giờ Hà Nội (+07). Lập viên đọc sang Python và tính {{now() - order_date}} với {{now()}} naive giờ hệ thống VM (UTC), nên kết quả sai 7 giờ, đơn hàng hẹn giao hôm nay lại hiển thị là giao hôm qua. Sửa: đọc Oracle DATE thành naive, gắn {{ZoneInfo("Asia/Ho_Chi_Minh")}}, rồi đổi sang UTC cho toàn bộ tính toán. Sau đó khoảng thời gian giữa hai đơn đúng xác đến giây. Một lần nhập đơn vào ngày change DST của đối tác Mỹ, đơn vào 1h30 được tính nhầm 1 giờ do thiếu {{fold}}; sau khi dùng {{fold}} và lưu UTC, lỗi hết.

### Trả lời mẫu khi phỏng vấn
"datetime trong Python chia làm hai loại: naive không biết múi giờ, tương đương LocalDateTime của Java, và aware biết múi giờ, tương đương ZonedDateTime. Từ Python 3.9, module zoneinfo cung cấp múi giờ thực tế như Asia/Ho_Chi_Minh kèm quy tắc giờ mùa hè. Oracle DATE là ngày có giờ không múi giờ, python-oracledb đọc thành datetime naive; TIMESTAMP tương tự. Tôi không bao giờ so sánh hay cộng naive với aware vì Python sẽ ném TypeError. Khi đọc DATE từ Oracle, tôi xác định rõ múi giờ của cột đó với DBA, rồi gắn ZoneInfo bằng replace(tzinfo=...), sau đó đổi sang UTC để tính toán, tránh sai lệch múi giờ. Với múi giờ áp giờ mùa hè, giờ rẽ như 1h30 xuất hiện hai lần, tôi dùng thuộc tính fold để phân biệt hoặc lưu UTC ngay từ đầu. So với Java, Python thiếu một số kiểu riêng biệt như Instant, OffsetDateTime, nhưng datetime kèm ZoneInfo có thể làm được hầu hết cùng những việc."

> Senior tip: Lưu tất cả datetime vào database và file theo UTC, chỉ đổi múi giờ ở couche hiển thị cho người dùng. Nếu lưu giờ địa phương mà không lưu múi giờ, sau sáu tháng bạn sẽ không biết giá trị đó là UTC hay giờ địa phương.`,
    follow: [
      'Naive và aware có cộng với nhau được không? Python ra sao nếu cố tình làm?',
      'zoneinfo khác pytz ở điểm nào? Bạn chọn cái nào cho dự án mới?',
      'Khi đổi múi giờ bằng astimezone, giờ biểu diễn đổi nhưng thời điểm thực thì thay đổi không?'
    ],
    tags: ['python', 'datetime', 'timezone', 'zoneinfo', 'oracle', 'dst', 'java-time']
  },
  {
    id: 'python-023',
    topic: 'python',
    level: 'mid',
    q: 'Bạn tính tổng tiền và tồn kho trong Python. Vì sao không nên dùng float cho tiền, và dùng Decimal thế nào: quantize, làm tròn ROUND_HALF_UP vs ROUND_HALF_EVEN, và lấy cột NUMBER từ Oracle dưới dạng Decimal?',
    a: `**Tóm tắt:** {{float}} lưu số theo chuẩn nhị phân IEEE 754, không thể biểu diễn chính xác nhiều số thập phân (0.1 + 0.2 ≠ 0.3), nên không dùng cho tiền hay số lượng tồn kho cần chính xác đến đồng. {{decimal.Decimal}} lưu số thập phân chính xác, cho phép chọn quy tắc làm tròn ({{quantize}}) như {{ROUND_HALF_UP}} (làm tròn theo thường) hoặc {{ROUND_HALF_EVEN}} (làm tròn về số chẵn, giảm thiên vị). Khi đọc cột NUMBER từ Oracle bằng python-oracledb, bật {{oracledb.defaults.fetch_decimals = True}} để nhận {{Decimal}} thay vì {{float}}.

### Vì float sai với tiền
Máy tính lưu số thực dưới dạng nhị phân. Số thập phân 0.1 không có biểu diễn nhị phân hữu hạn, nên Python lưu một giá trị gần 0.1. Khi cộng nhiều lần, sai số lücke:

~~~text
from decimal import Decimal, ROUND_HALF_UP, ROUND_HALF_EVEN

print(0.1 + 0.2)                # 0.30000000000000004, không phải 0.3
print(Decimal("0.1") + Decimal("0.2"))   # 0.3 chính xác

total = 0.0
for _ in range(1000):
    total += 0.07
print(total)                    # 69.99999999999962, sai 0,00000000000038
print(sum([Decimal("0.07")] * 1000))   # 70.00 chính xác
~~~

Sai số 0,00000000000038 đồng có vẻ nhỏ, nhưng khi làm tròn sang int hay so sánh bằng có thể gây sai một đồng, đủ để báo cáo tài chính không khớp và kiểm toán viên hỏi.

### Decimal và quantize
{{Decimal}} cần tạo từ chuỗi (không từ float, nếu không thừa sai số của float):

~~~text
amount = Decimal("10.005") * Decimal("3")   # 30.015

print(amount.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))   # 30.02
print(amount.quantize(Decimal("0.01"), rounding=ROUND_HALF_EVEN)) # 30.02

amount2 = Decimal("10.005")
print(amount2.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))   # 10.01
print(amount2.quantize(Decimal("0.01"), rounding=ROUND_HALF_EVEN)) # 10.00
~~~

{{ROUND_HALF_UP}}: phần thưa chính xác 5 thì làm tròn lên (10.005 → 10.01), đúng cách dân thường hiểu. {{ROUND_HALF_EVEN}} (banker's rounding): phần thưa 5 thì làm tròn về số chẵn (10.005 → 10.00, 10.015 → 10.02), dùng trong kế toán lớn để giảm thiên vị khi làm tròn hàng triệu dòng. Tiền thường dùng {{ROUND_HALF_UP}} theo quy ước giao dịch, thống kê lớn dùng {{ROUND_HALF_EVEN}}.

### Lấy NUMBER từ Oracle dưới dạng Decimal
Theo tài liệu python-oracledb, cột NUMBER mặc định đọc thành {{int}} hoặc {{float}}. Để nhận {{Decimal}}, đặt trước khi kết nối:

~~~text
import oracledb

oracledb.defaults.fetch_decimals = True   # cột NUMBER về Decimal, không bị sai số float

conn = oracledb.connect(user=USER, password=PWD, dsn=DSN)
cur = conn.cursor()
cur.execute("SELECT unit_price, qty FROM order_line")
for price, qty in cur:
    amount = price * qty           # cả hai là Decimal, kết quả chính xác
    total += amount
~~~

{{fetch_decimals = True}} ảnh hưởng tất cả cột NUMBER trong session, bao gồm số lượng tồn kho — việc này mong muốn vì cả tiền lẫn tồn kho cần chính xác. Nếu chỉ một số cột cần Decimal, có thể chuyển sau khi đọc bằng {{Decimal(str(value))}}.

### Bảng so sánh

| Đặc điểm | float | Decimal |
|---|---|---|
| Lưu trữ | nhị phân IEEE 754 | thập phân chính xác |
| 0.1 + 0.2 | 0.30000000000000004 | 0.3 |
| Tạo từ | số literal | chuỗi ({{Decimal("0.1")}}) |
| Làm tròn | {{round()}} (banker's) | {{quantize}} chọn quy tắc |
| Dùng cho | khoa học, đo lường | tiền, tồn kho, giá |

### Ví dụ đời thực
Tại **Mekong Mart** (hư cấu), báo cáo doanh thu hằng đêm tính bằng float: tổng 100.000 đơn hàng lệch 0,004 đồng so với Oracle, đủ để bộ đối soát reject báo cáo. Một đơn hàng đơn giá 49.995 x 2, float cho 99.99000000000001, làm tròn thành 99.99 thay vì 100.00 theo quy ước ROUND_HALF_UP. Đội chuyển sang {{Decimal}} cho đơn giá và thành tiền, bật {{fetch_decimals = True}} khi đọc Oracle, dùng {{quantize(Decimal("0.01"), ROUND_HALF_UP)}}. Sau đó báo cáo khớp Oracle đến đồng, 0 lần reject trong 3 tháng.

### Trả lời mẫu khi phỏng vấn
"Float lưu số nhị phân theo chuẩn IEEE 754, không thể biểu diễn chính xác nhiều số thập phân, nên 0.1 cộng 0.2 không bằng đúng 0.3, và sai số tích lũy khi tính hàng trăm nghìn đơn hàng. Tôi không dùng float cho tiền hay tồn kho, mà dùng decimal.Decimal, tạo từ chuỗi để không thừa sai số ban đầu. Decimal có phương thức quantize để làm tròn đến số chữ số cần thiết, với quy tắc chọn được: ROUND_HALF_UP làm tròn lên khi phần thưa là 5, đúng cách giao dịch hiểu; ROUND_HALF_EVEN làm tròn về số chẵn, dùng trong thống kê lớn để giảm thiên vị. Khi đọc cột NUMBER từ Oracle bằng python-oracledb, tôi bật oracledb.defaults.fetch_decimals bằng True trước khi kết nối, để NUMBER về dưới dạng Decimal thay vì float, cả tiền lẫn tồn kho đều chính xác. Tôi luôn tạo Decimal từ chuỗi, không từ float, và cộng tiền bằng Decimal để không bị sai một đồng."

> Senior tip: So sánh Decimal dùng {{==}} là chính xác (không cần sai số epsilon như float), nhưng nếu một bên là int thì Decimal vẫn so sánh đúng ({{Decimal("10") == 10}} là True). Luận lưu tiền trong database dưới dạng NUMBER (Decimal) và đơn vị nhỏ nhất (đồng) thay vì float, tránh phải đổi quy đổi sau này.`,
    follow: [
      'Tại sao tạo Decimal từ float (Decimal(0.1)) lại vẫn sai số?',
      'ROUND_HALF_UP và ROUND_HALF_EVEN khác nhau thế nào, chọn cái nào cho tiền?',
      'fetch_decimals = True ảnh hưởng tất cả cột NUMBER, bạn chấp nhận hay không và tại sao?'
    ],
    tags: ['python', 'decimal', 'float', 'rounding', 'oracle-number', 'oracledb', 'money']
  },
  {
    id: 'python-024',
    topic: 'python',
    level: 'mid',
    q: 'Bạn đến từ Java và viết script xử lý file xuất Oracle. Giải thích EAFP vs LBYL, try/except/else/finally, raise … from (exception chaining), tạo exception riêng, và vì sao Python không có checked exception như Java.',
    a: `**Tóm tắt:** Python xử lý lỗi bằng **exception** và khuyến khích kiểu **EAFP** (dùng thử rồi bắt lỗi) hơn **LBYL** (kiểm tra trước khi làm). Câu lệnh {{try/except/else/finally}} cho phép bắt lỗi cụ thể, chạy đoạn chỉ khi thành công ({{else}}) và dọn dẹp luôn ({{finally}}). {{raise ... from}} gắn lỗi mới vào lỗi gốc để giữ nguyên chuỗi nguyên nhân. Bạn có thể định nghĩa exception riêng kế thừa {{Exception}}. Python **không có checked exception**: không bắt buộc khai báo hay bắt lỗi, nên nhà phát triển phải tự quy ước và dokument hóa.

### EAFP vs LBYL
**LBYL** (Look Before You Leap): kiểm tra điều kiện trước khi hành động, giống kiểm tra {{file.exists()}} trước khi đọc trong Java.

~~~text
import os

if os.path.exists("export.csv"):
    with open("export.csv", encoding="utf-8") as f:
        data = f.read()
else:
    print("File không tồn tại")
~~~

Vấn đề LBYL là **race condition**: giữa lúc kiểm tra và lúc mở, file có thể bị xóa. **EAFP** (Easier to Ask for Forgiveness than Permission): thử làm, bắt lỗi nếu xảy ra.

~~~text
try:
    with open("export.csv", encoding="utf-8") as f:
        data = f.read()
except FileNotFoundError:
    print("File không tồn tại")
~~~

EAFP là phong cách Python ưa chuộng vì code gọn, tránh race condition, và người Python tin "lỗi là chuyện bình thường". Tuy nhiên LBYL vẫn hữu ích khi kiểm tra rẻ (ví dụ {{if key in dict}}) hoặc khi muốn thông báo lỗi thân thiện hơn trước khi thao tác tốn kém.

### try/except/else/finally
- {{except FileNotFoundError}}: chỉ bắt lỗi cụ thể, đừng dùng {{except:}} trống (bắt cả {{KeyboardInterrupt}}, {{SystemExit}}).
- {{else}}: chạy khi {{try}} **không** lỗi, thích hợp cho đoạn chỉ nên chạy khi thành công.
- {{finally}}: luôn chạy dù có lỗi hay không, dùng để đóng file, trả connection.

~~~text
import oracledb

conn = None
try:
    conn = oracledb.connect(user=USER, password=PWD, dsn=DSN)
    cur = conn.cursor()
    cur.execute("SELECT qty FROM stock_move WHERE sku = :1", ("A1",))
    row = cur.fetchone()
except oracledb.DatabaseError as e:
    log.error("Lỗi Oracle: %s", e)
    raise
else:
    print("Tồn kho:", row[0] if row else 0)
finally:
    if conn:
        conn.close()   # luôn trả connection
~~~

Không bao giờ dùng {{except Exception: pass}} — nuốt lỗi khiến job chạy xanh nhưng thiếu dữ liệu, rất khó debug trên production.

### raise … from (exception chaining)
Khi bắt lỗi rồi ném lỗi mới, hãy dùng {{from}} để giữ nguyên lỗi gốc (giống có {{cause}} trong Java exception):

~~~text
class ExportError(Exception):
    """Lỗi riêng của module xuất file kho."""

def read_export(path):
    try:
        with open(path, encoding="utf-8") as f:
            return f.read()
    except FileNotFoundError as e:
        raise ExportError(f"Không đọc được file xuất kho: {path}") from e
~~~

Nếu không có {{from e}}, lỗi gốc bị mất và nguyên nhân đầu tiên khó tìm. Luôn dùng {{from}} khi dịch lỗi kỹ thuật sang lỗi nghiệp vụ.

### Tạo exception riêng
Kế thừa {{Exception}}, đặt tên kết thúc bằng {{Error}}, thêm docstring:

~~~text
class InvalidMoveError(Exception):
    def __init__(self, sku, qty, message="Số lượng xuất không hợp lệ"):
        self.sku = sku
        self.qty = qty
        super().__init__(f"{message}: SKU={sku}, qty={qty}")
~~~

### Vì sao Python không có checked exception
Java bắt buộc khai báo {{throws}} và bắt checked exception (ví dụ {{IOException}}). Python **không**: bất kỳ exception nào cũng có thể ném mà không khai báo, và không bắt buộc bắt. Lợi thế là code ngắn gọn, không cần khai báo mười loại lỗi ở mỗi chữ ký hàm. Nhược điểm là dễ quên bắt lỗi quan trọng, nên team phải quy ước: ghi các exception có thể ném trong docstring, bắt lỗi cụ thể ở ranh giới, và có test kiểm tra exception.

### Bảng so sánh với Java

| Java | Python |
|---|---|
| checked exception ({{throws}}, bắt buộc bắt) | không có checked exception |
| unchecked exception ({{RuntimeException}}) | mọi exception đều như unchecked |
| {{try/catch/finally}} | {{try/except/else/finally}} |
| ném nguyên nhân qua {{initCause}} | {{raise ... from}} |

### Ví dụ đời thực
Tại **Hải Anh Logistics** (hư cấu), script kiểm tra tồn kho dùng {{except Exception: pass}} để "không làm job chết". Một ngày Oracle đổi mật khẩu, kết nối lỗi, mọi đơn hàng bị bỏ qua mà log trắng, tồn kho báo sai 12.000 sản phẩm trong hai ngày. Đội sửa: bắt {{oracledb.DatabaseError}} cụ thể, ghi log stack trace, {{raise ExportError(...) from e}} để scheduler biết job fail. Sau đó 0 sự cố "job xanh nhưng thiếu dữ liệu".

### Trả lời mẫu khi phỏng vấn
"Python xử lý lỗi bằng exception và khuyến khích kiểu EAFP: thử thao tác rồi bắt lỗi, thay vì kiểm tra trước (LBYL), vì kiểm tra trước có thể bị race condition. Câu try/except/else/finally cho phép bắt lỗi cụ thể, chạy đoạn chỉ khi thành công trong else, và luôn dọn dẹp trong finally, ví dụ đóng connection Oracle. Tôi đừng dùng except trống hay pass, và luôn dùng raise ... from khi ném lỗi mới để giữ nguyên lỗi gốc, giống cause trong Java. Với lỗi nghiệp vụ, tôi định nghĩa exception riêng kế thừa Error. Python không có checked exception như Java, nên không bắt buộc khai báo hay bắt; nhược điểm là dễ quên, nên tôi quy ước ghi các exception có thể ném trong docstring và có test kiểm tra. Ở dự án trước, việc bỏ except trống đã gây mất hai ngày dữ liệu tồn kho, sau khi sửa thì không còn sự cố job xanh thiếu dữ liệu."

> Senior tip: Giữ một danh sách các exception có thể ném ở mỗi hàm (giống Java {{throws}} trong comment), và bắt chúng ở ranh giới hệ thống (vào job, ra API) thay để bắt khắp nơi.`,
    follow: [
      'EAFP và LBYL khác nhau thế nào, và tại sao Python ưa EAFP?',
      'Không dùng except trống thì bắt lỗi như thế nào cho an toàn?',
      'raise … from giúp ích gì khi debug lỗi trên production?'
    ],
    tags: ['python', 'exception', 'eafp', 'try-except', 'exception-chaining', 'custom-exception']
  },
  {
    id: 'python-025',
    topic: 'python',
    level: 'senior',
    q: 'Bạn xây pipeline biến đổi bản ghi xuất kho từ các hàm nhỏ. Giải thích *args/**kwargs, tham số chỉ theo tên (keyword-only), closure, functools.partial/lru_cache/wraps/reduce, và đóng gói thành pipeline gọi tuần tự các hàm biến đổi.',
    a: `**Tóm tắt:** {{*args}} gói các đối số không tên thành tuple, {{**kwargs}} gói các đối số kèm tên thành dict; tham số sau {{*}} chỉ được gọi theo tên (keyword-only) giúp API rõ ràng. **Closure** là hàm nhớ biến của hàm cha. {{functools.partial}} cố định một số tham số, {{lru_cache}} nhớ kết quả, {{wraps}} giữ thông tin hàm gốc khi viết decorator, {{reduce}} gộp danh sách thành một giá trị. Dùng các hàm nhỏ này, bạn dựng pipeline: mỗi hàm nhận bản ghi và trả bản ghi mới, gọi tuần tự.

### *args và **kwargs
~~~text
def log_move(move_type, *skus, warehouse="HCM01", **meta):
    print(move_type, skus, warehouse, meta)

log_move("OUT", "A1", "B2", warehouse="HN", user="tran", ngay="2026-06-15")
# move_type='OUT', skus=('A1', 'B2'), warehouse='HN', meta={'user': 'tran', 'ngay': '2026-06-15'}
~~~

{{*skus}} gom các đối số thêm thành tuple, {{**meta}} gom các đối số kèm tên thành dict. Dùng khi hàm cần nhận số lượng tham số không xác định, giống varargs trong Java nhưng gọn hơn.

### Tham số chỉ theo tên (keyword-only)
Các tham số đặt sau {{*}} phải gọi bằng tên, không thể gọi theo vị trí. Ngăn người dùng nhầm thứ tự:

~~~text
def process(row, *, strict=False, default_wh="HCM01"):
    pass

process(row)                         # OK
process(row, True)                   # LỖI: strict chỉ nhận theo tên
process(row, strict=True)            # OK
~~~

Hữu ích khi tham số có giá trị mặc định và ý nghĩa không rõ nếu gọi theo vị trí.

### Closure
Hàm bên trong nhớ biến của hàm bên ngoài sau khi hàm ngoài đã kết thúc:

~~~text
def make_multiplier(factor):
    def multiply(x):
        return x * factor   # nhớ factor từ hàm cha
    return multiply

double = make_multiplier(2)
triple = make_multiplier(3)
print(double(5))   # 10
print(triple(5))   # 15
~~~

{{multiply}} là closure, giữ {{factor}} trong cell. Dùng để tạo các hàm biến đổi đã gắn sẵn tham số, giống truyền đối tượng strategy trong Java.

### functools
- {{partial}}: cố định một số tham số, trả hàm mới.
- {{lru_cache}}: nhớ kết quả cho các đầu vào, tránh tính lại.
- {{wraps}}: giữ tên, docstring của hàm gốc khi viết decorator.
- {{reduce}}: gộp danh sách bằng hàm nhị phân.

~~~text
from functools import partial, lru_cache, wraps, reduce

read_wh = partial(read_csv, warehouse="HCM01")

@lru_cache(maxsize=128)
def get_price(sku):
    return query_price_from_db(sku)

total = reduce(lambda a, b: a + b, [10, 20, 30], 0)   # 60
~~~

### Pipeline biến đổi bản ghi
Mỗi hàm nhận dict bản ghi và trả dict mới, không sửa bản ghi cũ:

~~~text
def normalize_sku(row):
    row = dict(row)
    row["sku"] = row["sku"].strip().upper()
    return row

def compute_amount(row):
    row = dict(row)
    row["amount"] = Decimal(str(row["unit_price"])) * Decimal(str(row["qty"]))
    return row

def add_warehouse(row, warehouse="HCM01"):
    row = dict(row)
    row["warehouse"] = warehouse
    return row

def pipeline(row, transforms):
    for transform in transforms:
        row = transform(row)
    return row

transforms = [normalize_sku, partial(compute_amount), partial(add_warehouse, warehouse="HN")]
result = pipeline({"sku": " a1 ", "unit_price": "10.5", "qty": "2"}, transforms)
# {'sku': 'A1', 'unit_price': '10.5', 'qty': '2', 'amount': Decimal('21.0'), 'warehouse': 'HN'}
~~~

Mỗi bước rõ ràng, dễ test đơn lẻ, và dễ thay đổi thứ tự hoặc bỏ bước — giống chuỗi Stream trong Java nhưng dùng hàm thuần Python.

### Ví dụ đời thực
Tại **Sông Mã Retail** (hư cấu), pipeline xuất kho ban đầu là một hàm 150 dòng làm hết mọi thứ, khó test và khó sửa khi nghiệp vụ thay đổi. Đội chia thành các hàm nhỏ: chuẩn hóa SKU, tính thành tiền, gán kho, kiểm tra tồn. Mỗi hàm được test riêng với pytest, rồi ghép bằng {{pipeline}}. Khi thêm yêu cầu "mã hóa tên khách hàng", chỉ cần viết thêm một hàm và chèn vào danh sách transforms, không đụng hàm cũ. Ba tháng sau, thêm 5 bước biến đổi mà không sửa hàm nào đã có, và thời gian xử lý 100.000 bản ghi vẫn ổn định khoảng 2 giây.

### Trả lời mẫu khi phỏng vấn
"Tôi chia pipeline thành các hàm nhỏ, mỗi hàm nhận bản ghi và trả bản ghi mới. Dùng *args để nhận số lượng đối số không xác định gom thành tuple, **kwargs gom các đối số kèm tên thành dict. Tham số sau dấu sao chỉ gọi theo tên (keyword-only), ngăn nhầm thứ tự. Closure là hàm nhớ biến của hàm cha, tôi dùng để tạo các hàm biến đổi đã gắn sẵn tham số. Trong functools, partial cố định một số tham số, lru_cache nhớ kết quả, wraps giữ tên hàm khi viết decorator, reduce gộp danh sách thành một giá trị. Pipeline gọi tuần tự các hàm biến đổi, mỗi bước test được riêng lẻ, dễ thay đổi thứ tự. Ở dự án trước, cách này giúp team thêm bước biến đổi mới mà không sửa hàm cũ, và pipeline 100.000 bản ghi chạy ổn định hai giây."

> Senior tip: Giữ mỗi hàm biến đổi thuần (không sửa tham số đầu vào), thì pipeline dễ test, dễ debug và dễ song song hóa sau này nếu cần.`,
    follow: [
      'partial khác lambda ở điểm nào?',
      'lru_cache có nguy hiểm với hàm có side effect không?',
      'Pipeline như trên có thể chạy song song được không?'
    ],
    tags: ['python', 'functions', 'args-kwargs', 'closure', 'functools', 'pipeline', 'reduce']
  },
  {
    id: 'python-026',
    topic: 'python',
    level: 'senior',
    q: 'Bạn đến từ Java và cần mô hình hóa đơn mua (PurchaseOrder) và phiếu xuất kho (StockMovement) trong Python. Giải thích class, dataclass, NamedTuple, TypedDict, @property, __eq__/__hash__/__repr__, ABC vs Protocol, và chọn cái nào cho từng trường hợp.',
    a: `**Tóm tắt:** Python có nhiều cách khai báo cấu trúc dữ liệu. {{class}} thường là nhất cho đối tượng nghiệp vụ có hành vi; {{dataclass}} viết ít code hơn cho bản ghi dữ liệu (giống Java record); {{NamedTuple}} là tuple có tên, bất biến; {{TypedDict}} là dict có kiểu khóa, dùng cho dữ liệu JSON/API. {{@property}} cho phép truy cập thuộc tính như trường nhưng chạy logic; {{__eq__/__hash__/__repr__}} kiểm soát so sánh, băm và in. {{ABC}} là interface theo kiểu kế thừa (ngôn ngữ), {{Protocol}} là interface theo kiểu cấu trúc (duck typing). Chọn dataclass cho bản ghi đơn giản, class cho đối tượng có hành vi phức tạp, Protocol cho tính đa hình không bắt buộc kế thừa.

### Các cách khai báo và khi nào dùng
~~~text
from dataclasses import dataclass
from typing import NamedTuple, TypedDict, Protocol, runtime_checkable
from abc import ABC, abstractmethod

@dataclass
class StockMovement:
    sku: str
    warehouse: str
    qty: int
    move_type: str  # "IN" | "OUT" | "ADJ"

class MoveKey(NamedTuple):
    sku: str
    warehouse: str

class MoveRecord(TypedDict):
    sku: str
    qty: int

class MoveSource(ABC):
    @abstractmethod
    def fetch(self, since: str): ...

@runtime_checkable
class Movable(Protocol):
    def move(self, qty: int) -> None: ...
~~~

| Cách | Giống Java | Mutable | Tự sinh __init__ | Dùng khi |
|---|---|---|---|---|
| class | class | có | không | đối tượng có hành vi phức tạp |
| dataclass | record | có (hoặc frozen) | có | bản ghi dữ liệu nghiệp vụ |
| NamedTuple | không có trực tiếp | không | có | khóa dict, bản ghi nhỏ bất biến |
| TypedDict | không có trực tiếp | có | không | dữ liệu JSON, response API |
| Protocol | interface | - | - | duck typing, không bắt buộc kế thừa |
| ABC | abstract class | - | - | interface bắt buộc triển khai |

### @property
Cho phép định nghĩa method nhưng truy cập như trường, giống getter trong Java:

~~~text
@dataclass
class PurchaseOrder:
    po_no: str
    lines: list[dict]

    @property
    def total_amount(self) -> float:
        return sum(line["amount"] for line in self.lines)
~~~

Người gọi viết {{order.total_amount}}, Python chạy method. Hữu ích khi muốn tính toán khi truy cập hoặc kiểm soát gán giá trị.

### __eq__, __hash__, __repr__
- {{__eq__}}: định nghĩa bằng (giống {{equals}}).
- {{__hash__}}: dùng khi đối tượng làm key dict / phần tử set (giống {{hashCode}}).
- {{__repr__}}: chuỗi mô tả dùng debug (giống {{toString}}).

dataclass tự sinh ba phương thức này từ annotation. Nếu {{frozen=True}}, đối tượng bất biến và có thể làm key dict.

~~~text
@dataclass(frozen=True)
class MoveKey:
    sku: str
    warehouse: str

counts = {MoveKey("A1", "HCM01"): 10}   # dùng làm key dict được
~~~

Lưu ý: nếu định nghĩa {{__eq__}} mà không định nghĩa {{__hash__}}, Python đặt {{__hash__ = None}} (đối tượng không hash được), giống class Java override equals quên override hashCode.

### ABC vs Protocol
{{ABC}} yêu cầu class con kế thừa và triển khai mọi abstract method — kiểm tra khi tạo đối tượng. {{Protocol}} kiểm tra theo **cấu trúc** (có method hay không), không cần kế thừa — giống interface Go hoặc structural typing. Dùng Protocol khi muốn nhiều loại class khác nhau thỏa mãn mà không chung tổ tiên.

### Ví dụ đời thực
Tại **Hải Anh Logistics** (hư cấu), hệ thống xuất kho ban đầu dùng dict lồng dict để lưu đơn mua, dẫn đến KeyError khi trường tên thay đổi. Đội chuyển đơn mua sang {{dataclass}} frozen, phiếu xuất kho sang {{class}} thông thường có method kiểm tra tồn kho, và định nghĩa {{Protocol}} cho các nguồn dữ liệu (Oracle, file CSV) để test có thể giả lập. Một lỗi phát hiện: hai {{PurchaseOrder}} cùng số đơn nhưng đối tượng khác, code cũ dùng {{==}} so sánh tham chiếu nên coi là khác; sau khi thêm {{__eq__}} so sánh theo {{po_no}}, việc khử trùng đơn đúng. Kết quả: 0 lỗi KeyError liên quan tên trường, code dễ đọc hơn Java POJO.

### Trả lời mẫu khi phỏng vấn
"Tôi chọn cấu trúc dữ liệu theo mục đích: dataclass cho bản ghi nghiệp vụ như đơn mua hay phiếu xuất kho, vì nó tự sinh constructor, so sánh và chuỗi in, giống record trong Java; nếu cần bất biến tôi dùng frozen=True để làm key dict được. Class thông thường khi đối tượng có hành vi phức tạp như kiểm tra tồn kho. NamedTuple cho khóa nhỏ bất biến, TypedDict cho dữ liệu JSON từ API. @property cho phép truy cập phương thức như trường, hữu ích khi tính tổng tiền đơn mua. Tôi ghi rõ __eq__ và __hash__ khi đối tượng dùng làm key dict hoặc phần tử set, nhớ rằng override __eq__ mà không ghi __hash__ sẽ làm đối tượng không băm được. Về giao diện, ABC bắt buộc kế thừa và triển khai, còn Protocol kiểm tra theo cấu trúc, không cần chung tổ tiên, thích hợp cho duck typing. Ở dự án trước, chuyển từ dict lồng đơn sang dataclass chặn hẳn lỗi KeyError khi tên trường thay đổi."

> Senior tip: Đối tượng nghiệp vụ dùng nhiều lần làm key dict (ví dụ SKU + kho) hãy dataclass frozen, đồng thời định nghĩa __eq__ theo khóa nghiệp vụ chứ không phải identity, nếu không hai đối tượng cùng dữ liệu sẽ được coi là khác.`,
    follow: [
      'dataclass frozen và NamedTuple khác nhau thế nào, chọn cái nào?',
      'Protocol khác ABC ở điểm nào, và khi nào dùng Protocol?',
      'Vì sao override __eq__ mà không ghi __hash__ lại làm đối tượng không băm được?'
    ],
    tags: ['python', 'oop', 'dataclass', 'namedtuple', 'typeddict', 'protocol', 'abc', 'property']
  },
  {
    id: 'python-027',
    topic: 'python',
    level: 'senior',
    q: 'Bạn xử lý file xuất nhập kho 50 GB theo lô. Giải thích itertools.islice, groupby (bẫy phải sort trước), chain, tee, và tự viết hàm batched cho Python 3.10 (itertools.batched chỉ có từ 3.12).',
    a: `**Tóm tắt:** {{itertools}} cung cấp các công cụ làm việc với iterator mà không nạp hết vào RAM. {{islice}} lấy một đoạn iterator, {{chain}} nối nhiều iterator thành một, {{tee}} tách một iterator thành nhiều bản sao (tốn bộ nhớ nếu không tiêu thụ kịp). {{groupby}} gộp các phần tử **liền kề** có cùng khóa — do đó phải sort trước nếu muốn gộp tất cả cùng khóa, đây là bẫy lớn. Python 3.10 chưa có {{itertools.batched}} (có từ 3.12), nên bạn tự viết hàm chia iterator thành các lô nhỏ để xử lý file lớn theo batch.

### islice: lấy một đoạn iterator
~~~text
from itertools import islice

with open("export_50gb.csv", encoding="utf-8") as f:
    reader = csv.reader(f)
    header = next(reader)
    for row in islice(reader, 1000):   # chỉ lấy 1000 dòng đầu
        process(row)
~~~

{{islice(reader, 1000)}} lấy 1000 phần tử đầu mà không đọc hết file. Giống {{limit}} trong SQL nhưng áp cho iterator.

### chain: nối nhiều iterator
~~~text
from itertools import chain

for row in chain(reader_jan, reader_feb, reader_mar):
    process(row)   # xử lý liên tiếp như một iterator duy nhất
~~~

{{chain}} nối các iterator, không nạp hết vào RAM. Hữu ích khi dữ liệu chia thành nhiều file theo tháng.

### groupby: bẫy phải sort trước
~~~text
from itertools import groupby

# SAI nếu dữ liệu chưa sort theo sku: mỗi nhóm sku rời rạc được đếm riêng
for sku, group in groupby(rows, key=lambda r: r["sku"]):
    print(sku, len(list(group)))

# ĐÚNG: sort trước, rồi groupby
rows.sort(key=lambda r: r["sku"])
for sku, group in groupby(rows, key=lambda r: r["sku"]):
    total = sum(int(r["qty"]) for r in group)
~~~

{{groupby}} chỉ gộp các phần tử **liền kề** có cùng khóa. Nếu dữ liệu chưa sort, cùng một SKU ở nhiều vị trí sẽ được tách thành nhiều nhóm, tổng sai mà không báo lỗi. Luôn sort theo khóa trước khi groupby.

### tee: tách iterator thành nhiều bản sao
~~~text
from itertools import tee

r1, r2 = tee(rows, 2)   # hai iterator đọc cùng dữ liệu
for r in r1: process_a(r)
for r in r2: process_b(r)
~~~

{{tee}} tách một iterator thành hai, nhưng nếu một bản sao đọc xa hơn nhiều, Python phải buffer phần tử chưa dùng của bản khác → tốn RAM. Chỉ dùng khi hai luồng xử lý tiến độ gần nhau.

### Tự viết batched cho Python 3.10
{{itertools.batched}} chỉ có từ Python 3.12. Với 3.10, viết hàm riêng:

~~~text
from itertools import islice

def batched(iterator, n):
    """Chia iterator thành các lô n phần tử, mỗi lô là tuple."""
    iterator = iter(iterator)
    while batch := list(islice(iterator, n)):
        yield batch

# Dùng: xử lý file 50 GB theo lô 10.000 dòng
with open("export_50gb.csv", encoding="utf-8") as f:
    reader = csv.DictReader(f)
    for batch in batched(reader, 10_000):
        df = pl.DataFrame(batch)   # hoặc ghi từng lô ra Parquet
        process(df)
~~~

Mỗi lô tối đa 10.000 dòng, bộ nhớ chỉ giữ một lô, không phụ thuộc kích thước file.

### Ví dụ đời thực
Tại **Đông Sơn Distribution** (hư cấu), file xuất nhập kho 50 GB, 200 triệu dòng. Lập viên ban đầu đọc hết vào list rồi groupby theo SKU: OOM trên máy 32 GB. Sửa: sort file theo SKU, sau đó dùng {{itertools.groupby}} tính tồn theo SKU, xử lý theo lô 10.000 dòng bằng hàm {{batched}} tự viết, ghi ra Parquet. Peak RAM còn dưới 2 GB, chạy 45 phút thay vì bị lỗi ngay.

### Trả lời mẫu khi phỏng vấn
"itertools cung cấp các công cụ làm việc với iterator mà không nạp hết RAM. islice lấy một đoạn iterator, tương đương limit trong SQL; chain nối nhiều iterator thành một, hữu ích khi dữ liệu chia nhiều file theo tháng. groupby chỉ gộp các phần tử liền kề cùng khóa, nên phải sort theo khóa trước, nếu không cùng một SKU sẽ bị tách thành nhiều nhóm và tổng sai mà không báo lỗi. tee tách một iterator thành nhiều bản sao, nhưng nếu hai bản tiến độ chênh lệch nhiều thì tốn RAM buffer. Python 3.10 chưa có itertools.batched (có từ 3.12), nên tôi tự viết hàm chia iterator thành các lô bằng islice, mỗi lô tối đa 10.000 dòng, xử lý file 50 GB theo lô mà peak RAM không phụ thuộc kích thước file. Ở dự án trước, cách này giúp xử lý file 50 GB trên máy 32 GB mà không bị OOM."

> Senior tip: Khi xử lý file lớn theo lô, hãy ghi từng lô ra file tạm rồi rename atomic (giống thiết kế job migrate), để chạy lại không bị xử lý lại lô đã xong.`,
    follow: [
      'Vì sao groupby yêu cầu sort trước, và bài toán gì nếu không sort?',
      'tee có nguy hiểm khi nào, và alternativa là gì?',
      'Bạn xử lý file 50 GB không đủ RAM để sort toàn bộ thế nào?'
    ],
    tags: ['python', 'itertools', 'generator', 'groupby', 'islice', 'chain', 'tee', 'batched', 'memory']
  },
  {
    id: 'python-028',
    topic: 'python',
    level: 'senior',
    q: 'Bạn quản lý cấu hình và bí mật cho job migrate Oracle. Giải thích biến môi trường, file .env, pydantic-settings (nguyên lý), không hard-code mật khẩu, logging có cấu trúc (JSON) bằng logging.config, và so sánh với Spring profile.',
    a: `**Tóm tắt:** Cấu hình (DSN, schema, đường dẫn file) nên đọc từ **biến môi trường** hoặc file {{.env}}, không hard-code trong code. Mật khẩu Oracle **không được lưu trong code hay Git**, chỉ đọc từ secret manager hoặc biến môi trường lúc chạy. {{pydantic-settings}} (thư viện thứ ba) định nghĩa lớp cấu hình kiểm tra kiểu và giá trị mặc định, nguyên lý tương tự {{@ConfigurationProperties}} trong Spring. Logging JSON bằng {{logging.config}} giúp hệ thống thu thập log tìm kiếm theo {{run_id}}.

### Biến môi trường và file .env
Biến môi trường là giá trị đính kèm vào process, đọc bằng {{os.environ.get}}. File {{.env}} chứa cặp {{KEY=GIÁ TRỊ}}, thư viện {{python-dotenv}} nạp vào biến môi trường khi khởi động. Thứ tự ưu tiên: tham số dòng lệnh > biến môi trường > file {{.env}} theo môi trường > giá trị mặc định.

~~~text
# .env (không commit vào Git, thêm vào .gitignore)
ORA_DSN=dbhost/ORCLPDB1
ORA_USER=etl_user
ENV=dev

import os
from dotenv import load_dotenv
load_dotenv()   # nạp .env vào biến môi trường
dsn = os.environ.get("ORA_DSN", "localhost/ORCL")
env = os.environ.get("ENV", "dev")
~~~

Không bao giờ đặt mật khẩu vào {{.env}} commit lên Git; {{.env}} chứa cấu hình không nhạy cảm, mật khẩu đọc từ secret manager.

### pydantic-settings (nguyên lý)
{{pydantic-settings}} cho phép định nghĩa class cấu hình, tự đọc từ biến môi trường và {{.env}}, kiểm tra kiểu và có giá trị mặc định. Nguyên lý giống {{@ConfigurationProperties}} trong Spring Boot: khai báo một class, framework gán giá trị từ nguồn ngoài vào trường.

~~~text
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    ora_dsn: str = "localhost/ORCL"
    ora_user: str
    batch_size: int = 10_000
    env: str = "dev"

    class Config:
        env_file = ".env"

settings = Settings()   # đọc từ .env và biến môi trường
print(settings.ora_dsn)
~~~

Nếu biến bắt buộc ({{ora_user}}) thiếu, {{pydantic-settings}} báo lỗi ngay lúc khởi động, fail sớm thay vì lỗi ngầm sau khi chạy nửa tiếng. Đây là thư viện thứ ba, phải cài qua {{pip}}, không phải stdlib.

### Không hard-code mật khẩu Oracle
Mật khẩu không được xuất hiện trong code, notebook, hoặc file config commit Git. Cách đúng:

| Cách | Đánh giá |
|---|---|
| Hard-code trong code | Lỗi, lộ qua Git |
| Biến môi trường lúc chạy | Được, nhưng lộ qua process listing |
| Secret manager mount thành file | Tốt nhất: xoay vòng, có audit |

~~~text
from pathlib import Path
import os

def oracle_password() -> str:
    path = os.environ.get("ORA_PASSWORD_FILE")   # secret mount thành file
    if path:
        return Path(path).read_text().strip()
    return os.environ["ORA_PASSWORD"]   # thiếu thì KeyError: fail sớm
~~~

Khi Oracle xoay vòng mật khẩu mỗi 90 ngày, chỉ cần đổi file secret, job đọc lại lần tiếp theo, không cần build lại image.

### Logging JSON bằng logging.config
Thay vì {{print}}, dùng {{logging}} và cấu hình một lần ở entry point. Định dạng JSON cho phép hệ thống thu thập log (ELK, CloudWatch) tìm kiếm theo {{run_id}}, {{job}}, {{level}}.

~~~text
import logging.config
import json
from datetime import datetime

class JsonFormatter(logging.Formatter):
    def format(self, record):
        return json.dumps({
            "time": datetime.fromtimestamp(record.created).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
        })

logging.config.dictConfig({
    "version": 1,
    "formatters": {"json": {"()": JsonFormatter}},
    "handlers": {"console": {"class": "logging.StreamHandler", "formatter": "json"}},
    "root": {"level": "INFO", "handlers": ["console"]},
})

log = logging.getLogger("etl_jobs")
log.info("đã đọc %d dòng", n, extra={"run_id": run_id, "job": "inventory"})
~~~

{{extra}} gắn thêm trường vào log, không làm hỏng message. Không log mật khẩu hay dữ liệu nhạy cảm.

### So sánh với Spring profile
Python không có profile built-in đặc biệt, nhưng quy ước biến môi trường {{ENV}} + file config theo môi trường đạt mục đích tương tự Spring profile: {{@Profile("dev")}} và {{application-dev.yml}}. {{@ConfigurationProperties}} tương đương {{pydantic-settings}}, {{logback-spring.xml}} tương đương {{logging.config.dictConfig}}. Secret trong Spring qua Cloud Vault/K8s Secret, Python qua secret manager mount file hoặc biến môi trường.

### Ví dụ đời thực
Tại **Minh Phát Logistics** (hư cấu), một lập viên hard-code mật khẩu Oracle UAT vào script và commit lên Git. Kiểm toán phát hiện, toàn bộ mật khẩu phải xoay vòng và làm sạch lịch sử Git. Đội chuyển cấu hình sang {{pydantic-settings}} đọc {{.env}}, mật khẩu đọc từ secret manager mount thành file, logging JSON có {{run_id}}. Sau đó thêm job mới chỉ là copy file config, không ai hard-code mật khẩu, và tra lỗi trên cluster từ 45 phút xuống 8 phút nhờ {{run_id}}.

### Trả lời mẫu khi phỏng vấn
"Cấu hình như DSN, schema, đường dẫn file tôi đọc từ biến môi trường hoặc file .env theo thứ tự ưu tiên dòng lệnh, biến môi trường, file theo môi trường, rồi mặc định. Mật khẩu Oracle không bao giờ nằm trong code hay Git, tôi đọc từ secret manager mount thành file hoặc biến môi trường lúc chạy, và fail sớm nếu thiếu. Tôi dùng pydantic-settings để định nghĩa class cấu hình, tự đọc từ .env và biến môi trường, kiểm tra kiểu và báo lỗi ngay khi bắt buộc thiếu — nguyên lý tương tự @ConfigurationProperties trong Spring. Logging tôi cấu hình một lần ở entry point, dùng JSON formatter và gắn run_id, job vào mỗi dòng qua extra, giúp hệ thống thu thập log tìm kiếm nhanh. So với Spring, Python không có profile built-in, nhưng biến môi trường ENV plus file config theo môi trường đạt được mục đích tương tự. Ở dự án trước, việc hard-code mật khẩu đã gây Check toán phát hiện và phải xoay vòng toàn bộ, sau khi đổi thì không còn vấn đề."

> Senior tip: Mỗi môi trường (dev/uat/prod) dùng một tập secret riêng, không chia sẻ mật khẩu giữa môi trường. UAT rò rỉ thì không ảnh hưởng production.`,
    follow: [
      'Biến môi trường và file .env khác nhau thế nào, ưu tiên đọc theo thứ tự nào?',
      'pydantic-settings có bắt buộc phải cài thêm không, và thay thế bằng gì nếu không cài?',
      'Tại sao không nên log đối tượng exception trực tiếp với dữ liệu nhạy cảm?'
    ],
    tags: ['python', 'config', 'dotenv', 'pydantic-settings', 'secret', 'logging', 'json', 'spring-profile']
  },
  {
    id: 'python-029',
    topic: 'python',
    level: 'mid',
    q: 'Team có 20 script ETL, mỗi máy một phiên bản thư viện. Giải thích venv, pip, requirements.txt vs pyproject.toml, khoá phiên bản (pip-tools/poetry/uv), wheel, và cài đặt trên server không có internet.',
    a: `**Tóm tắt:** Môi trường ảo ({{venv}}) tách thư viện theo dự án, giống mỗi dự án Java có classpath riêng. {{pip}} cài gói, {{requirements.txt}} liệt kê phiên bản nhưng không khoá chuẩn cho thư viện gián tiếp. {{pyproject.toml}} là file khai báo hiện đại (dependency, phiên bản Python, công cụ), thường đi kèm lock file ({{poetry.lock}}, {{uv.lock}}) để mọi máy và CI cài **chính xác cùng** phiên bản. {{wheel}} là định dạng cài nhanh, không cần compile. Trên server không internet, bạn download wheel và dependency vào thư mục locally rồi cài offline bằng {{pip install --no-index --find-links}}.

### venv và pip
{{venv}} tạo môi trường độc lập, mỗi dự án một {{venv}} nên thư viện khác phiên bản không xung đột. {{pip install}} tải gói từ PyPI.

~~~bash
python -m venv .venv
# Windows: .venv\Scripts\activate
# Linux/Mac: source .venv/bin/activate
pip install polars oracledb
pip freeze > requirements.txt   # liệt kê phiên bản đã cài
~~~

{{pip freeze}} ghi phiên bản gói trực tiếp, nhưng **không khoá** thư viện gián tiếp chặt chẽ như lock file, do đó "chạy được trên máy tôi" vẫn có thể xảy ra.

### requirements.txt vs pyproject.toml
{{requirements.txt}} là danh sách gói đơn giản, dễ dùng nhưng ít metadata. {{pyproject.toml}} là tiêu chuẩn hiện đại, khai báo {{requires-python}}, dependency, và cấu hình công cụ (ruff, mypy, pytest) ở một chỗ.

~~~toml
[project]
name = "etl-inventory"
requires-python = ">=3.10,<3.11"
dependencies = ["polars>=1.0", "oracledb>=1.3"]

[tool.ruff]
select = ["E", "F", "I", "B"]
~~~

### Khoá phiên bản: pip-tools, poetry, uv
Lock file ghi chính xác phiên bản mọi gói (bao gồm gián tiếp) để cài lập tái lập được:

| Công cụ | Lock file | Ghi chú |
|---|---|---|
| pip + pip-tools | requirements.txt (khoá) | pip-tools sinh file khoá từ requirements.in |
| poetry | poetry.lock | phổ biến, build và publish package |
| uv | uv.lock | viết Rust, cài rất nhanh, quản lý cả phiên bản Python |

{{uv}} có thể thay pip và venv, cài nhanh hơn nhiều, hợp với CI.

~~~bash
uv init etl-inventory && cd etl-inventory
uv add polars oracledb        # ghi pyproject.toml + uv.lock
uv add --dev pytest ruff mypy
uv sync --frozen              # cài đúng lock, không thay đổi phiên bản
uv run pytest -q
~~~

{{--frozen}} (poetry) hoặc {{uv sync --frozen}} cài đúng lock, nếu lock thay đổi thì báo lỗi — chặn "máy tôi chạy được, máy bạn lỗi".

### Wheel và cài trên server không internet
{{wheel}} (.whl) là định dạng đã biên dịch sẵn, cài nhanh, không cần trình biên dịch trên máy đích. Trên server không có internet, bạn:

1. Trên máy có internet: {{pip download polars oracledb -d ./deps}} tải wheel về thư mục.
2. Copy thư mục {{deps}} sang server (USB, nội mạng).
3. Trên server: {{pip install --no-index --find-links ./deps polars oracledb}} — cài từ thư mục local, không truy cập PyPI.

Nếu gói cần compile (ít gặp với python-oracledb thin mode là pure Python), máy đích cần trình biên dịch tương thích, do đó wheel pure Python là an toàn nhất cho server không internet.

### Ví dụ đời thực
Tại **An Phú Trading** (hư cấu), 20 script ETL chạy tay, mỗi máy một phiên bản pandas/Polars, hàng tháng 2–3 sự cố "máy anh A chạy được, máy chị B lỗi". Đội gộp thành một package dùng {{uv}}, lock {{uv.lock}}, và CI cài {{uv sync --frozen}}. Trên server sản xuất không internet, đội download wheel vào thư mục nội mạng rồi {{pip install --no-index}}. Trong 4 tháng: 0 sự cố lệch môi trường, thêm job mới chỉ là khai báo dependency trong {{pyproject.toml}}.

### Trả lời mẫu khi phỏng vấn
"Tôi dùng venv để tách thư viện theo dự án, giống mỗi dự án Java có classpath riêng, tránh xung đột phiên bản. pip dùng để cài gói từ PyPI. requirements.txt liệt kê phiên bản nhưng không khoá chặt thư viện gián tiếp, nên tôi dùng pyproject.toml kèm lock file (poetry.lock hoặc uv.lock) để mọi máy và CI cài chính xác cùng phiên bản; uv viết Rust cài nhanh và quản lý cả phiên bản Python. Trên server không có internet, tôi download wheel trên máy có internet, copy sang server, rồi cài bằng pip install --no-index --find-links từ thư mục local. Wheel là định dạng đã biên dịch sẵn, cài nhanh không cần compile trên máy đích. Ở dự án trước, cách này chặn hẳn sự cố 'máy tôi chạy được, máy bạn lỗi'."

> Senior tip: Luôn kiểm tra wheel được tải từ nguồn chính thức (PyPI) và quét mã độc trước khi đưa vào server nội mạng, vì server không internet thường ít được cập nhật bảo mật hơn.`,
    follow: [
      'requirements.txt và lock file khác nhau thế nào?',
      'uv sync --frozen làm gì, và vì sao quan trọng với CI?',
      'Server không internet, bạn cài thư viện có phần native (cần compile) như thế nào?'
    ],
    tags: ['python', 'venv', 'pip', 'requirements', 'pyproject', 'poetry', 'uv', 'wheel', 'offline-install']
  },
  {
    id: 'python-030',
    topic: 'python',
    level: 'senior',
    q: 'Bạn viết test cho code xử lý dữ liệu (Polars/pandas). Giải thích pytest fixture, parametrize, tmp_path, monkeypatch, giả lập DB, so sánh DataFrame (polars.testing.assert_frame_equal, pandas.testing.assert_frame_equal), và dữ liệu biên (rỗng, NULL, trùng khoá).',
    a: `**Tóm tắt:** Dùng pytest để test mỗi hàm biến đổi với DataFrame nhỏ dựng tay. {{fixture}} cung cấp dữ liệu dùng lại, {{parametrize}} chạy cùng test với nhiều đầu vào, {{tmp_path}} tạo thư mục tạm cho test đọc/ghi file, {{monkeypatch}} thay thế hàm gọi DB bằng giả lập. So sánh DataFrame bằng {{assert_frame_equal}} (kiểm tra cả dtype và thứ tự) thay vì {{==}}. Dữ liệu biên (bảng rỗng, NULL, khoá trùng) là chỗ lỗi hay bị bỏ sót, phải có test riêng.

### pytest cơ bản cho transform
Tách I/O (đọc Oracle, ghi Parquet) khỏi logic biến đổi. Hàm biến đổi nhận DataFrame, trả DataFrame, không đụng DB, test chạy trong mili giây.

~~~text
import pytest
import polars as pl
from polars.testing import assert_frame_equal
from etl_jobs.inventory import net_onhand

@pytest.fixture
def moves():
    return pl.DataFrame({
        "sku": ["A", "A", "B"],
        "wh": ["HN", "HN", "HN"],
        "move_type": ["IN", "OUT", "IN"],
        "qty": [10, 3, 5],
    })

def test_net_onhand(moves):
    expected = pl.DataFrame({"sku": ["A", "B"], "wh": ["HN", "HN"], "onhand": [7, 5]})
    assert_frame_equal(net_onhand(moves).sort(["sku", "wh"]), expected.sort(["sku", "wh"]))

@pytest.mark.parametrize("move_type,qty,expected", [
    ("IN", 4, 4),
    ("OUT", 4, -4),
    ("ADJ", -2, -2),
])
def test_sign(move_type, qty, expected):
    df = pl.DataFrame({"sku": ["X"], "wh": ["HN"], "move_type": [move_type], "qty": [qty]})
    assert net_onhand(df)["onhand"][0] == expected
~~~

{{fixture}} tạo dữ liệu dùng lại cho nhiều test; {{parametrize}} sinh nhiều case từ một hàm test, báo rõ case nào fail.

### tmp_path và monkeypatch
{{tmp_path}} là thư mục tạm tự động xóa sau test, dùng khi test đọc/ghi file. {{monkeypatch}} thay thế một hàm trong module bằng giả lập, dùng để không gọi DB thật.

~~~text
def test_read_exports(tmp_path, monkeypatch):
    out_file = tmp_path / "out.parquet"

    def fake_query(sql, params=None):
        return pl.DataFrame({"sku": ["A"], "qty": [10]})
    monkeypatch.setattr("etl_jobs.db.query", fake_query)

    result = export_inventory(out_file)
    assert out_file.exists()
    assert pl.read_parquet(out_file)["sku"][0] == "A"
~~~

{{tmp_path}} là đối tượng {{pathlib.Path}}, viết file như thường. {{monkeypatch.setattr}} thay thế chỉ trong thời gian test, sau đó tự khôi phục.

### Giả lập DB
Không kết nối Oracle thật trong mọi PR (chậm, flaky, cần cài driver). Viết class/hàm giả lập trả DataFrame cố định, dùng {{monkeypatch}} gán vào module DB. Chỉ chạy integration test với Oracle thật (container hoặc schema test) theo lịch riêng.

### So sánh DataFrame
Không dùng {{df1 == df2}} (so sánh phần tử, chưa chắc struttura). Dùng {{assert_frame_equal}}:

~~~text
from polars.testing import assert_frame_equal
from pandas.testing import assert_frame_equal as pd_assert_frame_equal

assert_frame_equal(actual, expected, check_dtypes=True)   # kiểm tra dtype, thứ tự dòng/cột
pd_assert_frame_equal(actual, expected, check_dtype=True, check_like=True)  # check_like bỏ qua thứ tự cột
~~~

{{check_dtypes=True}} bắt buộc kiểu dữ liệu khớp (Int64 thành Float64 vì null là bug thật). Nếu thứ tự dòng không quan trọng, sort cả hai theo khoá trước khi so. Cột tiền nên dùng số nguyên hoặc Decimal, so chính xác ({{check_exact=True}} cho Polars), tránh sai số float.

### Dữ liệu biên (edge data)
Bắt buộc có test cho:
- **Bảng rỗng**: hàm không crash, trả DataFrame rỗng đúng cột.
- **NULL**: cột số có null, nhóm theo khoá chứa null, tổng phải xử lý null.
- **Khoá trùng**: bảng master có khoá trùng, join không được nhân dòng.

~~~text
def test_empty_table():
    empty = pl.DataFrame({"sku": [], "wh": [], "move_type": [], "qty": []}, schema={"sku": pl.String, "qty": pl.Int64})
    result = net_onhand(empty)
    assert result.height == 0

def test_null_qty():
    df = pl.DataFrame({"sku": ["A", "A"], "wh": ["HN", "HN"], "move_type": ["IN", "OUT"], "qty": [10, None]})
    result = net_onhand(df)
    assert result.filter(pl.col("sku") == "A")["onhand"][0] == 10   # null bị bỏ qua khi tổng
~~~

### Ví dụ đời thực
Tại **Thái Hoà Mart** (hư cấu), hàm tính tồn kho chạy đúng với dữ liệu thường nhưng lỗi khi bảng vào rỗng (cần báo hàng đầu tuần) và khi qty là NULL (tổng bị None). Đội thêm test rỗng, NULL, khoá trùng vào pytest; CI bắt 3 lỗi trước khi merge. Sau đó 12 tháng không có sự cố tính sai tồn do dữ liệu biên.

### Trả lời mẫu khi phỏng vấn
"Tôi test code xử lý dữ liệu bằng pytest với DataFrame nhỏ dựng tay, tách I/O khỏi logic biến đổi để test không cần Oracle. Dùng fixture cho dữ liệu dùng lại, parametrize cho nhiều trường hợp như nhập, xuất, điều chỉnh, tmp_path khi test đọc ghi file, và monkeypatch để thay thế hàm gọi Oracle bằng giả lập, không cần DB thật trong PR. So sánh DataFrame bằng assert_frame_equal, kiểm tra cả dtype và thứ tự, vì Int64 thành Float64 do null là bug thật. Tôi bắt buộc test dữ liệu biên: bảng rỗng, NULL trong cột số, và khoá trùng khi join, đây là chỗ lỗi hay bị bỏ sót. Chỉ chạy Oracle thật trong integration test theo lịch riêng. Ở dự án trước, thêm test dữ liệu biên chặn 3 lỗi tính sai tồn trước khi merge, và 12 tháng sau không còn sự cố do dữ liệu biên."

> Senior tip: Mỗi khi xảy ra sự cố số liệu trên production, hãy rút gọn bộ dữ liệu gây lỗi (vài dòng, đã ẩn danh) thành một test case mới. Sau một năm, bộ test đó là tài liệu nghiệp vụ chính xác nhất.`,
    follow: [
      'assert_frame_equal và so sánh df1 == df2 khác nhau ra sao?',
      'monkeypatch thay thế DB thật thế nào mà không ảnh hưởng module khác?',
      'Dữ liệu biên nào quan trọng nhất cho test transform kho?'
    ],
    tags: ['python', 'pytest', 'testing', 'polars', 'pandas', 'assert-frame-equal', 'monkeypatch', 'tmp-path']
  },
  {
    id: 'python-031',
    topic: 'python',
    level: 'senior',
    q: 'asyncio trong Python hoạt động thế nào? Khi nào async có lợi cho truy cập DB, và TaskGroup (3.11+) khác gather ở đâu?',
    a: `**Tóm tắt:** asyncio chạy nhiều coroutine trên một event loop đơn luồng: await nhường quyền cho task khác thay vì block. Có lợi khi I/O-bound (chờ DB/network); không giúp CPU-bound. TaskGroup (3.11+) quản lý lifecycle và huỷ task sibling khi một task lỗi, an toàn hơn gather.

### Event loop và coroutine
Coroutine là hàm async def; gọi nó trả về coroutine object, chưa chạy. await trong coroutine trả quyền cho event loop để chạy task khác. asyncio.run() tạo loop và chạy coroutine gốc.

### gather vs TaskGroup
asyncio.gather chạy song song nhiều coroutine, trả list kết quả theo thứ tự truyền vào; nếu một lỗi, gather huỷ các task còn lại và propagate exception (trừ khi return_exceptions=True). asyncio.TaskGroup (3.11) là context manager: tạo task bằng tg.create_task; nếu một task raise, group tự cancel các task còn lại và propagate exception. TaskGroup an toàn hơn cho fan-out DB query.

### Timeout
asyncio.timeout(5) (3.11) hoặc asyncio.wait_for(coro, timeout=5). Khi timeout, task bị cancel; cần xử lý CancelledError.

### async và DB
python-oracledb hỗ trợ asyncio từ phiên bản 1.0 (2022) qua connect_async, Cursor.execute async. Async có lợi khi một request cần gọi nhiều DB query độc lập (N+1 fan-out) hoặc gọi nhiều service. Không giúp một query nặng (CPU/DB-bound). Với Polars/pandas, transform là CPU-bound, không nên await trong loop transform.

### Ví dụ đời thực
Tại **Thái Hoà Mart** (hư cấu), API tồn kho cần gọi 3 query Oracle độc lập (tồn, đang transit, đặt hàng). Dùng TaskGroup chạy 3 query song song: latency từ 3*80ms = 240ms xuống 90ms. Khi một query timeout, TaskGroup cancel 2 còn lại và trả lỗi rõ. CPU transform sau đó chạy sync trong executor.

### Trả lời mẫu khi phỏng vấn
"asyncio là single-threaded concurrency dựa trên event loop và coroutine: await nhường quyền thay vì block thread. Tôi dùng khi workload I/O-bound như gọi nhiều DB query hoặc HTTP song song; không dùng cho CPU-bound như transform Polars. Fan-out DB query nên dùng TaskGroup (Python 3.11) vì tự cancel sibling khi một task lỗi và quản lý lifecycle, an toàn hơn gather. Timeout dùng asyncio.timeout hoặc wait_for. python-oracledb hỗ trợ async từ 1.x qua connect_async. Cần nhớ: await không làm nhanh một query nặng; transform nặng nên chạy sync hoặc đưa vào executor. Pitfall: gọi sync blocking trong coroutine sẽ block toàn bộ loop."

> Senior tip: Đừng biến mọi hàm thành async. Chỉ async những điểm I/O thực sự; mixing sync CPU work vào coroutine sẽ làm throughput tệ hơn threading.`,
    follow: [
      'asyncio.gather và TaskGroup khác nhau ở error handling thế nào?',
      'Khi nào dùng ProcessPoolExecutor thay vì asyncio?',
      'python-oracledb async API có những hạn chế gì so với sync?'
    ],
    tags: ['python', 'asyncio', 'taskgroup', 'coroutine', 'event-loop', 'io-bound']
  },
  {
    id: 'python-032',
    topic: 'python',
    level: 'senior',
    q: 'multiprocessing và concurrent.futures: ProcessPoolExecutor, chi phí pickle, chia chunk và vì sao Polars thường không cần tự chia process?',
    a: `**Tóm tắt:** ProcessPoolExecutor chạy task trong process riêng, bypass GIL cho CPU-bound. Chi phí truyền dữ liệu qua pickle và fork/spawn. Polars đã đa luồng bên trong (Rust), nên tự chia process thường là thừa và tốn overhead.

### Process vs Thread
GIL (Global Interpreter Lock) cho phép một thread Python chạy bytecode tại một thời điểm. CPU-bound Python thuần nên dùng process. I/O-bound có thể dùng thread (GIL nhường khi chờ I/O).

### ProcessPoolExecutor
from concurrent.futures import ProcessPoolExecutor. submit(fn, *args) trả Future. map(fn, iterable) trả iterator kết quả theo thứ tự. Cần guard if __name__ == "__main__" trên Windows/macOS (spawn).

### Chi phí pickle
Args và return value được pickle để truyền giữa process. DataFrame lớn pickle tốn RAM và thời gian, có thể lớn hơn lợi ích. Dùng shared memory (multiprocessing.shared_memory) cho array lớn, nhưng Polars/Arrow chưa dễ chia sẻ.

### Chia chunk
Chia list thành chunk để giảm số task và overhead IPC. chunksize trong executor.map. Quá nhiều chunk nhỏ → overhead lớn; quá ít → mất cân bằng.

### Vì sao Polars không cần
Polars dùng Rayon (Rust) đa luồng nội bộ: scan, group_by, join đã parallel. Tự chia process Polars DataFrame không chia sẻ được, phải pickle → overhead. Chỉ tự chia process khi transform là Python thuần CPU-heavy (ví dụ parse text phức tạp) hoặc khi cần cách ly memory.

### Ví dụ đời thực
Tại **Thái Hoà Mart** (hư cấu), parse 2 triệu dòng log supplier (Python regex) trước khi load Polars: dùng ProcessPoolExecutor với 8 process, chunk 250k dòng, giảm từ 12 phút xuống 2 phút. Còn bước aggregate tồn kho để Polars làm, không tự chia.

### Trả lời mẫu khi phỏng vấn
"ProcessPoolExecutor bypass GIL cho CPU-bound Python thuần. Tôi dùng khi transform là Python code nặng như parse/regex. Chi phí pickle lớn: DataFrame lớn truyền giữa process tốn RAM và thời gian, cần chunk vừa phải và guard __name__. Polars đã đa luồng bên trong Rust, nên aggregate/join không nên tự chia process—overhead pickle lớn hơn lợi ích. Shared memory giúp array lớn nhưng Polars chưa dễ chia sẻ. Pitfall: trên Windows spawn cần guard __name__; quên sẽ recursive spawn. Và ProcessPool với DataFrame lớn có thể OOM do copy."

> Senior tip: Đo trước khi parallelize. Nhiều khi bottleneck là I/O DB, không phải CPU; thêm process chỉ thêm overhead.`,
    follow: [
      'fork vs spawn vs forkserver khác nhau thế nào?',
      'Khi nào dùng ThreadPoolExecutor cho CPU-bound?',
      'Cách giới hạn số process theo RAM?'
    ],
    tags: ['python', 'multiprocessing', 'processpoolexecutor', 'pickle', 'gIL', 'polars']
  },
  {
    id: 'python-033',
    topic: 'python',
    level: 'lead',
    q: 'Bộ nhớ Python: reference counting, cyclic GC, __slots__, sys.getsizeof; DataFrame 10 triệu dòng tốn bao nhiêu RAM; downcast và Categorical/Enum trong Polars.',
    a: `**Tóm tắt:** Python quản lý bộ nhớ bằng reference counting + cyclic GC. sys.getsizeof chỉ đo object ngoài, không đo nested. __slots__ giảm overhead per-instance. DataFrame 10M dòng: pandas ~1-2GB tuỳ dtype; Polars Arrow columnar thường ít hơn. Downcast dtype và Categorical/Enum giảm RAM đáng kể.

### Reference counting và cyclic GC
Mỗi object có refcount; về 0 thì giải phóng ngay (deterministic). Chu trình tham chiếu (A->B->A) refcount không về 0 → cyclic GC dọn định kỳ (gc.collect). GC có thế hệ 0/1/2; object sống lâu bị promote.

### sys.getsizeof
Trả kích thước shallow của object, không đo list element hay DataFrame buffer. Với DataFrame cần dùng .memory_usage(deep=True) (pandas) hoặc df.estimated_size() (Polars).

### __slots__
Class khai báo __slots__ = ('a','b') bỏ __dict__ per instance, giảm RAM khi có hàng triệu object. Trade-off: không thêm attribute động, không weakref nếu không khai báo.

### DataFrame 10M dòng
pandas int64: 10M * 8 bytes = 80MB/cột; object string: lớn hơn nhiều (Python object per value). Polars Arrow: columnar, string dùng dictionary/offset, thường ít hơn và cache-friendly. Thực tế 10M dòng với 20 cột mixed: pandas 1-3GB, Polars 0.5-1.5GB.

### Downcast
pandas: pd.to_numeric(downcast='integer'/'float'), astype('category'). Polars: cast(pl.Int32/Int16), .cast(pl.Categorical) hoặc pl.Enum cho giá trị hữu hạn (mã SKU, kho). Enum cho phép validation và sort theo thứ tự khai báo.

### Ví dụ đời thực
Tại **Thái Hoà Mart** (hư cấu), pipeline tồn kho 12M dòng OOM trên pod 4GB. Downcast qty từ int64→int32, status sang Enum, sku sang Categorical; RAM từ 3.2GB xuống 1.1GB. Thêm __slots__ cho class Event parse log, giảm 40% RAM.

### Trả lời mẫu khi phỏng vấn
"Bộ nhớ Python dùng reference counting giải phóng ngay khi refcount về 0, cộng cyclic GC cho chu trình. sys.getsizeof chỉ shallow, không đủ cho DataFrame; dùng memory_usage(deep=True) hoặc estimated_size. __slots__ bỏ __dict__ giảm RAM cho hàng triệu object. DataFrame 10M dòng: pandas int64 ~80MB/cột nhưng string object rất tốn; Polars Arrow columnar thường ít hơn. Downcast dtype (int64→int32) và dùng Categorical/Enum cho cột hữu hạn (SKU, kho) giảm RAM lớn. Pitfall: object dtype trong pandas là nguyên nhân OOM phổ biến; nên đọc CSV với dtype rõ ràng hoặc dùng Arrow backend."

> Senior tip: Luôn chỉ định dtype khi đọc dữ liệu lớn; để pandas tự infer thường cho object dtype tốn RAM gấp nhiều lần.`,
    follow: [
      'weakref và __slots__ liên quan thế nào?',
      'Cyclic GC có thể tắt được không và khi nào nên tắt?',
      'Polars Enum khác Categorical ở đâu?'
    ],
    tags: ['python', 'memory', 'gc', 'slots', 'downcast', 'polars', 'pandas']
  },
  {
    id: 'python-034',
    topic: 'python',
    level: 'senior',
    q: 'pandas 2.x sâu: Copy-on-Write, dtype backend Arrow, groupby transform vs agg, merge với validate và indicator; bẫy khoá trùng làm số dòng tăng vọt.',
    a: `**Tóm tắt:** pandas 2.x có Copy-on-Write (CoW) mặc định ở 2.0+ (opt-in rồi mặc định 3.0), tránh SettingWithCopyWarning và copy ngầm. dtype_backend="pyarrow" dùng Arrow cho hiệu năng/RAM. transform giữ shape, agg giảm. merge validate= và indicator= giúp kiểm soát cardinality và phát hiện mismatch.

### Copy-on-Write
Khi slice/assign, pandas không copy ngay; chỉ copy khi ghi. Giảm RAM và tránh SettingWithCopyWarning. Bật: pd.options.mode.copy_on_write = True (2.0). Từ 3.0 mặc định.

### Arrow backend
read_csv(..., dtype_backend="pyarrow") hoặc convert_dtypes. String dùng pyarrow string thay vì object; NA nhất quán. Hiệu năng groupby/merge thường tốt hơn.

### transform vs agg
groupby().transform(func) trả Series cùng index/shape với df gốc (broadcast). agg trả một dòng per group. Dùng transform để điền giá trị group (ví dụ trung bình nhóm) vào từng dòng.

### merge validate và indicator
merge(df1, df2, on="sku", validate="one_to_one"|"one_to_many"|"many_to_one"|"many_to_many") raise nếu cardinality sai. indicator=True thêm cột _merge với left_only/right_only/both. Hữu ích reconciliation.

### Bẫy khoá trùng
Nếu khoá join trùng ở cả hai bên, merge tạo cartesian product: số dòng tăng vọt (M*N). validate="many_to_many" không ngăn; cần dedup trước hoặc kiểm tra duplicated keys. Đây là bug dữ liệu phổ biến.

### Ví dụ đời thực
Tại **Thái Hoà Mart** (hư cấu), merge tồn kho với danh mục SKU: SKU bị trùng trong danh mục (2 bản ghi) làm số dòng tăng từ 1M lên 4M, báo cáo tồn sai. Thêm validate="many_to_one" và kiểm tra duplicated trước merge; indicator phát hiện 12 SKU chỉ có ở tồn (left_only) do danh mục chưa cập nhật.

### Trả lời mẫu khi phỏng vấn
"pandas 2.x Copy-on-Write hoãn copy đến khi ghi, giảm RAM và hết SettingWithCopyWarning. dtype_backend=pyarrow dùng Arrow cho string/NA nhất quán và hiệu năng tốt hơn. transform giữ shape để broadcast giá trị nhóm; agg giảm về một dòng per group. merge với validate kiểm soát cardinality và indicator cho biết match left/right/both, rất hữu ích reconciliation. Bẫy lớn nhất là khoá join trùng tạo cartesian product làm số dòng tăng vọt; validate many_to_many không chặn, phải dedup hoặc kiểm tra duplicated keys trước. Pitfall: CoW thay đổi semantics assignment chained; code cũ df['a'][mask]=x có thể không tác dụng."

> Senior tip: Luôn đặt validate trong merge production; nếu raise thì đó là tín hiệu dữ liệu bẩn cần xử lý, không phải lỗi code.`,
    follow: [
      'Copy-on-Write thay đổi hành vi chained assignment thế nào?',
      'Khi nào dùng polars thay pandas cho join lớn?',
      'indicator giúp reconciliation giữa Oracle và pandas ra sao?'
    ],
    tags: ['python', 'pandas', 'copy-on-write', 'pyarrow', 'merge', 'transform', 'agg']
  },
  {
    id: 'python-035',
    topic: 'python',
    level: 'senior',
    q: 'Polars lazy sâu: đọc plan với explain, predicate/projection pushdown, streaming khi dữ liệu lớn hơn RAM, sink_parquet, when/then/otherwise, cột struct/list.',
    a: `**Tóm tắt:** LazyFrame xây dựng plan và chỉ thực thi khi collect. explain() cho thấy plan với pushdown predicate/projection. streaming=True cho phép xử lý dữ liệu lớn hơn RAM (API thay đổi theo phiên bản Polars 1.x; ghi rõ). sink_parquet ghi streaming. when/then/otherwise là CASE WHEN. Struct/list cho dữ liệu lồng.

### Lazy và plan
df.lazy() trả LazyFrame. Các op (filter, select, group_by) chỉ ghi vào plan. .collect() thực thi. .explain() in plan; .explain(optimized=True) in optimized plan. Pushdown: filter/limit được đẩy xuống scan để đọc ít dữ liệu hơn; projection pushdown chỉ đọc cột cần.

### Streaming
collect(streaming=True) (Polars 0.20+) xử lý theo chunk, cho dữ liệu lớn hơn RAM. API streaming đổi theo phiên bản 1.x; ở 1.x dùng collect(streaming=True) hoặc sink_* streaming. Ghi rõ phiên bản Polars đang dùng. Không phải mọi op hỗ trợ streaming (một số join/group cần full data).

### sink_parquet
lf.sink_parquet("out.parquet") ghi kết quả streaming không load toàn bộ vào RAM. Hữu ích ETL lớn.

### when/then/otherwise
pl.when(cond).then(val).otherwise(val) tương đương CASE WHEN. Chain nhiều when. Dùng trong with_columns.

### Struct và list
pl.Struct cho object lồng (ví dụ address{city,zip}); pl.List cho mảng. Truy cập field: pl.col("addr").struct.field("city"). Explode list thành rows: .explode("items"). Group aggregate list: .agg(pl.col("qty").sum()).

### Ví dụ đời thực
Tại **Thái Hoà Mart** (hư cấu), scan 50GB Parquet tồn kho: LazyFrame filter ngày > cutoff và select 5 cột; explain cho thấy predicate pushdown đọc chỉ 3 row groups. collect(streaming=True) peak RAM 2GB thay vì 50GB. sink_parquet ghi kết quả 2GB.

### Trả lời mẫu khi phỏng vấn
"Polars lazy xây dựng plan và chỉ thực thi khi collect; explain cho thấy predicate/projection pushdown xuống scan, đọc ít dữ liệu và cột hơn. streaming=True xử lý theo chunk cho dữ liệu lớn hơn RAM, nhưng không phải mọi op hỗ trợ streaming—cần kiểm tra theo phiên bản Polars 1.x. sink_parquet ghi streaming không load full. when/then/otherwise là CASE WHEN vectorised. Struct/list xử lý dữ liệu lồng; explode để flatten. Pitfall: collect() không streaming sẽ OOM với dữ liệu lớn; luôn kiểm tra explain và peak memory. Và API streaming thay đổi giữa các bản 1.x, nên pin version."

> Senior tip: Luôn dùng lazy + explain trong code review ETL; plan là bằng chứng pushdown có hoạt động.`,
    follow: [
      'Khi nào streaming không được hỗ trợ?',
      'sink_parquet vs collect rồi write_parquet khác nhau?',
      'Struct field access khác JSON parse thế nào?'
    ],
    tags: ['python', 'polars', 'lazy', 'explain', 'streaming', 'sink-parquet', 'struct', 'list']
  },
  {
    id: 'python-036',
    topic: 'python',
    level: 'senior',
    q: 'Dịch SQL Oracle phức tạp sang Polars: window function, xếp hạng, luỹ kế, pivot/unpivot, MERGE upsert (anti-join + concat), reconciliation Oracle vs Polars.',
    a: `**Tóm tắt:** Oracle SQL window functions dịch sang Polars .over() (partition) và .cum_*; pivot/unpivot qua pivot/melt; MERGE upsert qua anti-join + concat. Reconciliation: so sánh count, sum, checksum và sample rows giữa Oracle và Polars.

### Window function
Oracle: SUM(qty) OVER (PARTITION BY sku ORDER BY dt ROWS UNBOUNDED PRECEDING). Polars: pl.col("qty").cum_sum().over("sku") (đã sort theo dt trước). Rank: pl.col("qty").rank(method="dense").over("sku"). Xếp hạng dense/rank/row_number chọn method.

### Luỹ kế
cum_sum, cum_max, cum_min, cum_count, cum_prod. Cần sort trước; .over() không tự sort. Dùng sort then group.

### Pivot / unpivot
Oracle PIVOT/UNPIVOT. Polars: df.pivot(on="month", index="sku", values="qty", aggregate_function="sum"); unpivot: df.melt(id_vars=["sku"], value_vars=[...], variable_name="month", value_name="qty").

### MERGE upsert
Oracle MERGE INTO target USING source. Polars: rows source có khoá trùng target → update; khoá mới → insert. Cách: anti-join source với target để lấy rows mới, rồi concat target (đã remove rows updated) + source. Hoặc join full outer + coalesce. Idempotent: dedup theo khoá trước.

### Reconciliation
So sánh: row count, sum(qty), sum(amount), distinct keys, và sample 100 rows diff. Dùng assert_frame_equal sau sort. Check dtype và NULL. Nếu khác, truy origin: timezone, decimal, NULL semantics.

### Ví dụ đời thực
Tại **Thái Hoà Mart** (hư cấu), migrate báo cáo tồn theo tháng từ Oracle sang Polars: window luỹ kế, pivot tháng. Reconciliation phát hiện 3 SKU chênh lệch do Oracle treat empty string as NULL còn Polars giữ "". Sửa bằng null handling rõ ràng. Sau đó 6 tháng khớp 100%.

### Trả lời mẫu khi phỏng vấn
"Dịch Oracle window sang Polars: partition bằng .over(), luỹ kế bằng cum_* nhưng phải sort trước vì .over() không tự sort. Pivot/unpivot dùng pivot/melt. MERGE upsert làm bằng anti-join + concat hoặc full outer coalesce, dedup khoá trước để idempotent. Reconciliation so sánh count, sum, distinct keys và sample rows; assert_frame_equal sau sort. Pitfall lớn nhất là semantics NULL và empty string khác nhau giữa Oracle và Polars, timezone, và decimal precision. Luôn có golden dataset nhỏ để test."

> Senior tip: Giữ một bộ golden query Oracle + kết quả; mỗi lần đổi Polars code chạy lại reconciliation tự động trong CI.`,
    follow: [
      'cum_sum().over() có sort tự động không?',
      'Anti-join trong Polars viết thế nào?',
      'Reconciliation nên so sánh những chỉ số nào?'
    ],
    tags: ['python', 'polars', 'sql', 'oracle', 'window', 'pivot', 'merge', 'reconciliation']
  },
  {
    id: 'python-037',
    topic: 'python',
    level: 'senior',
    q: 'NumPy nâng cao: view vs copy, strides, ufunc, np.where/np.select, sai số dấu phẩy động; khi nào không cần NumPy vì Polars đã vector hoá.',
    a: `**Tóm tắt:** NumPy array contiguous; slicing thường là view (chia sẻ bộ nhớ) nên sửa view sửa gốc. strides kiểm soát layout. ufunc vector hoá. np.where/np.select chọn theo điều kiện. Sai số float do IEEE 754. Với DataFrame, Polars đã vector hoá nên thường không cần NumPy thủ công.

### View vs copy
a[1:5] là view, share data; a[[1,2,3]] fancy indexing là copy. .view() đổi dtype không copy (cần contiguous). .copy() buộc copy. Pitfall: sửa view làm hỏng gốc; .reshape có thể trả view hoặc copy tuỳ contiguous.

### Strides
strides là số byte bước giữa phần tử theo mỗi trục. Transpose chỉ đổi strides, không copy. as_strided nguy hiểm (out-of-bounds). Hiểu strides giúp debug memory và hiệu năng.

### ufunc
Universal functions (np.add, np.sqrt) chạy ở C, vectorised, broadcast. out= để ghi vào buffer có sẵn, tránh cấp phát. reduce/accumulate cho cumulative.

### np.where / np.select
np.where(cond, x, y) chọn element-wise. np.select([cond1, cond2], [v1, v2], default) cho nhiều điều kiện (như CASE WHEN). Dùng cho array NumPy.

### Sai số float
IEEE 754 double: 0.1+0.2 != 0.3. So sánh dùng np.isclose, np.allclose. Tổng luỹ kế có sai số; dùng math.fsum hoặc Decimal cho tiền. Khi aggregate tiền, cân nhắc Decimal/integer cents.

### Khi không cần NumPy
Polars expr (pl.when/then/otherwise, .cast, arithmetic) đã vectorised và lazy. Chỉ dùng NumPy khi cần thuật toán số (linear algebra, FFT) hoặc interop với thư viện ML (scikit-learn cần ndarray). Chuyển Polars→NumPy: df.to_numpy() hoặc .to_arrow().

### Ví dụ đời thực
Tại **Thái Hoà Mart** (hư cấu), tính tồn kho theo công thức weighted average: dùng Polars expr thay vì np.where, tránh copy. Chỉ dùng NumPy cho mô hình dự báo nhu cầu (scikit-learn) convert từ Polars. So sánh tiền dùng integer cents để tránh sai số.

### Trả lời mẫu khi phỏng vấn
"NumPy view chia sẻ bộ nhớ: slicing là view, fancy indexing là copy; sửa view sửa gốc là pitfall. strides kiểm soát layout, transpose chỉ đổi strides. ufunc vectorised ở C, dùng out= để tránh cấp phát. np.where/np.select chọn theo điều kiện. Sai số float IEEE 754: dùng isclose/allclose, tiền dùng integer cents hoặc Decimal. Với DataFrame, Polars đã vectorised nên thường không cần NumPy thủ công; chỉ dùng cho linear algebra/ML interop. Pitfall: as_strided nguy hiểm; .reshape có thể copy."

> Senior tip: Tiền tệ không bao giờ dùng float; dùng integer cents hoặc Decimal. Đây là bug kinh điển trong báo cáo tài chính.`,
    follow: [
      'Khi nào slicing trả view, khi nào copy?',
      'np.einsum dùng để làm gì?',
      'Polars to_numpy có copy không?'
    ],
    tags: ['python', 'numpy', 'view', 'copy', 'strides', 'ufunc', 'float', 'polars']
  },
  {
    id: 'python-038',
    topic: 'python',
    level: 'lead',
    q: 'Thiết kế pipeline ETL bằng Python: extract (python-oracledb fetch batch) → transform (Polars) → load (Parquet/HDFS hoặc Oracle executemany); idempotent, checkpoint, retry, logging, metrics.',
    a: `**Tóm tắt:** Pipeline ETL có 3 bước: extract từ Oracle theo batch (fetchmany/array size), transform bằng Polars lazy, load vào Parquet/HDFS hoặc Oracle executemany. Idempotent qua partition theo ngày + overwrite; checkpoint theo watermark; retry với backoff; logging/metrics.

~~~flow
title: Pipeline ETL tồn kho
dir: TB
extract[Extract: Oracle fetchmany] --> transform[Transform: Polars lazy]
transform --> validate[Validate: row count, sum]
validate --> load[Load: Parquet/Oracle]
load --> checkpoint[Checkpoint watermark]
checkpoint --> metrics[Metrics & logs]
~~~

### Extract
python-oracledb: cursor.execute(sql, {"dt": start}); while rows := cursor.fetchmany(10000): append. Hoặc cursor.arraysize = 10000. Stream vào Polars: pl.read_database? (mức nguyên lý: build DataFrame từ rows). Dùng bind variables, không interpolate SQL.

### Transform
Polars lazy: filter, cast, join dimension, aggregate. Validate row count, sum, null rate. Fail fast nếu anomaly.

### Load
Parquet: lf.sink_parquet("s3://bucket/dt=2025-01-01/data.parquet", compression="zstd"). HDFS qua pyarrow fs. Oracle: executemany với batch và commit theo chunk; dùng MERGE upsert cho idempotent.

### Idempotent
Partition theo ngày (dt=YYYY-MM-DD), overwrite partition. Re-run cùng ngày cho cùng kết quả. Không append blindly.

### Checkpoint & retry
Lưu watermark (max dt processed) vào file/DB. Retry với exponential backoff (tenacity) cho lỗi transient (DB timeout, network). Idempotent đảm bảo retry an toàn.

### Logging & metrics
Log structured (JSON) với run_id, rows_extracted/transformed/loaded, duration, error. Metrics: Prometheus counter/gauge. Alert nếu row count lệch > threshold.

### Ví dụ đời thực
Tại **Thái Hoà Mart** (hư cấu), pipeline nightly xử lý 8M dòng: extract 4 phút (arraysize 5000), transform 2 phút, load Parquet 1 phút. Checkpoint watermark; retry 3 lần với backoff. Một lần DB timeout retry thành công, không duplicate do partition overwrite. Metrics dashboard theo dõi row count; alert khi lệch >1%.

### Trả lời mẫu khi phỏng vấn
"Pipeline ETL có extract-transform-load rõ ràng. Extract từ Oracle dùng fetchmany/array size và bind variables. Transform bằng Polars lazy với validate row count/sum/null. Load vào Parquet partition theo ngày (overwrite) hoặc Oracle executemany với MERGE upsert. Idempotent qua partition overwrite; checkpoint watermark; retry exponential backoff cho lỗi transient. Logging structured với run_id và metrics row count/duration. Pitfall: append blindly gây duplicate; không validate gây silent data loss; transform blocking trong async."

> Senior tip: Idempotency là yêu cầu số 1 cho pipeline production: re-run phải cho cùng kết quả, để retry và backfill an toàn.`,
    follow: [
      'arraysize trong python-oracledb ảnh hưởng thế nào đến hiệu năng?',
      'Làm sao đảm bảo idempotent khi load vào Oracle (không partition)?',
      'Tenacity retry nên cấu hình thế nào?'
    ],
    tags: ['python', 'etl', 'pipeline', 'oracle', 'polars', 'parquet', 'idempotent', 'checkpoint']
  },
  {
    id: 'python-039',
    topic: 'python',
    level: 'senior',
    q: 'Parquet và Arrow: lưu trữ theo cột, row group, nén snappy/zstd, partition kiểu hive, schema evolution; đọc từ HDFS/S3 qua pyarrow (mức nguyên lý).',
    a: `**Tóm tắt:** Parquet lưu theo cột, chia row group, nén per-column. Partition kiểu hive (dt=YYYY-MM-DD/) cho pruning. Schema evolution thêm cột. Đọc từ HDFS/S3 qua pyarrow filesystem (mức nguyên lý). Polars scan_parquet hỗ trợ glob và partition pruning.

### Lưu theo cột
Parquet columnar: mỗi cột lưu riêng, đọc chỉ cột cần (projection). Hiệu quả cho analytics (scan ít I/O). Metadata footer chứa schema, stats min/max per row group.

### Row group
File chia thành row groups (mặc định ~1M rows hoặc 128MB). Mỗi row group có stats min/max per column, cho phép skip row group khi filter (predicate pushdown). Quá nhiều row group nhỏ → overhead metadata; quá ít → mất pruning.

### Nén
Per-column codec: snappy (nhanh, tỷ lệ vừa), zstd (tỷ lệ cao, CPU vừa), gzip (chậm, tỷ lệ cao), lz4. Polars default zstd. Chọn theo workload: ETL write nhiều → snappy; storage scarce → zstd.

### Partition hive
Thư mục dt=2025-01-01/data.parquet. Engine pruning partition theo filter dt=... mà không đọc file. Polars scan_parquet("s3://bucket/dt=*/*.parquet") với filter tự prune partition.

### Schema evolution
Thêm cột: reader cũ bỏ qua cột mới (nếu nullable). Xoá cột: reader mới thấy missing → null (tuỳ engine). Đổi type: nguy hiểm, cần cast. Khuyến nghị additive only.

### Đọc HDFS/S3 qua pyarrow
pyarrow.fs.S3FileSystem / HadoopFileSystem; Polars scan_parquet với storage_options={"aws_region":...} hoặc filesystem= . Mức nguyên lý: credential qua IAM role, không hardcode key.

### Ví dụ đời thực
Tại **Thái Hoà Mart** (hư cấu), lưu tồn kho Parquet partition theo ngày, zstd, row group 500k. Query một ngày đọc 1 partition (~200MB) thay vì 50GB. Thêm cột "supplier_code" additive; reader cũ vẫn chạy. S3 access qua IAM role, không key trong code.

### Trả lời mẫu khi phỏng vấn
"Parquet lưu theo cột với row group và stats min/max, cho phép projection và predicate pushdown. Partition hive cho pruning theo ngày. Nén chọn snappy (tốc độ) hoặc zstd (tỷ lệ). Schema evolution nên additive only; đổi type nguy hiểm. Đọc S3/HDFS qua pyarrow filesystem với IAM role. Pitfall: quá nhiều file nhỏ (small files problem) làm metadata overhead; gộp thành file vừa. Và row group size ảnh hưởng pruning."

> Senior tip: Small files problem là kẻ thù của data lake: hàng triệu file nhỏ làm query chậm hơn cả CSV. Gộp file và chọn row group size hợp lý.`,
    follow: [
      'Row group size nên chọn bao nhiêu?',
      'Schema evolution khi đổi type int→bigint xử lý thế nào?',
      'Small files problem giải quyết bằng cách nào?'
    ],
    tags: ['python', 'parquet', 'arrow', 'row-group', 'compression', 'hive-partition', 's3', 'hdfs']
  },
  {
    id: 'python-040',
    topic: 'python',
    level: 'lead',
    q: 'Dùng AI (LLM) để migrate SQL/PL-SQL sang Python an toàn: chia nhỏ, prompt có ngữ cảnh schema, golden dataset, review, rủi ro hallucination; quy trình có số liệu.',
    a: `**Tóm tắt:** Migrate SQL/PL-SQL sang Python bằng LLM phải chia nhỏ từng query, prompt kèm schema và quy tắc, sinh code + test đối chiếu golden dataset, review người, và đo hallucination. Không tin LLM output; luôn verify.

### Chia nhỏ
Một query/proc một lần. Cung cấp: SQL gốc, schema tables/columns/types, business rule, expected output sample. Tránh dump cả package lớn.

### Prompt có ngữ cảnh
Prompt template: role + constraints (Python 3.10, Polars 1.x, không bịa API) + schema + SQL + yêu cầu output format + test. Yêu cầu LLM giải thích mapping và edge cases.

### Golden dataset
Tạo bộ dữ liệu nhỏ (vài trăm dòng) với expected result từ Oracle. Chạy cả SQL Oracle và Python, so sánh (reconciliation). CI chạy tự động.

### Review
Human review: logic, NULL handling, timezone, decimal, performance. LLM có thể bỏ sót edge cases (empty result, duplicate keys).

### Rủi ro hallucination
LLM có thể bịa API Polars, sai tên hàm, sai semantics. Mitigation: pin version, lint/typecheck, test execution, không trust comment. Dùng LLM cho boilerplate, không cho logic nghiệp vụ phức tạp mà không verify.

### Quy trình có số liệu
Tại **Thái Hoà Mart** (hư cấu), migrate 120 queries: chia 3 đợt, mỗi đợt 40 query. LLM sinh draft; 60% pass golden test ngay, 30% cần sửa minor, 10% logic sai (NULL handling). Review người ~2h/query. Tổng 3 tháng, 0 sự cố production sau 6 tháng. Hallucination rate đo được ~10% ở draft đầu.

### Trả lời mẫu khi phỏng vấn
"Migration SQL sang Python bằng LLM phải có quy trình kiểm soát. Chia nhỏ từng query, prompt kèm schema và ràng buộc version. Sinh code kèm test đối chiếu golden dataset từ Oracle. Human review bắt buộc vì LLM hallucinate API và edge cases (NULL, timezone, decimal). Đo hallucination rate và cải thiện prompt. Dùng LLM cho boilerplate, không tin logic nghiệp vụ. Pitfall: copy code LLM không test → bug production; LLM bịa hàm Polars không tồn tại."

> Senior tip: LLM là assistant, không phải author. Mọi code migrate phải đi qua golden test + human review; không có ngoại lệ.`,
    follow: [
      'Golden dataset nên có bao nhiêu dòng và trường hợp biên nào?',
      'Làm sao đo hallucination rate của LLM code?',
      'Khi nào không nên dùng LLM migration?'
    ],
    tags: ['python', 'ai', 'llm', 'migration', 'sql', 'polars', 'golden-dataset', 'review']
  }
,
  {
    id: 'python-041',
    topic: 'python',
    level: 'senior',
    q: 'Polars group_by_dynamic tong hop theo tuan/thang voi every/period/offset, closed/label. Khac SQL Oracle GROUP BY TRUNC(date) the nao?',
    a: `**Tom tat:** Polars group_by_dynamic tong hop theo cua so thoi gian co dinh; every la buoc nhay bucket, period la do dai cua so, offset dich bucket, closed quyet dinh bien nao thuoc bucket, label quyet dinh nhan dai dien. SQL Oracle phai dung TRUNC(date,'IW') hoac TO_CHAR + GROUP BY, kem linh hoat.

### Vi sao can group_by_dynamic

Bao cao doanh so theo tuan/thang la yeu cau hang ngay. Polars xu ly tot vi cot thoi gian la datetime; SQL phai truncate thu cong va de sai khi tuan ISO khac tuan lich. Polars cho phep bucket dong: every='1w', period='1w', closed='left', label='left'.

### Co che tung buoc

1. Sort du lieu theo cot thoi gian tang dan (bat buoc, Polars bao loi neu khong sort).
2. group_by_dynamic('ts', every='1w', period='1w', closed='left', label='left') tao cac bucket thoi gian.
3. Aggregation ben trong: sum('amount'), count().
4. Bucket khong co du lieu khong sinh dong. Can rechunk/join neu muon day du.

### Bang trade-off closed/label

| closed | Y nghia | Dung khi |
|---|---|---|
| left | [start, end) | Tong hop theo ngay/tuan chuan |
| right | (start, end] | Bao cao den het ngay |
| both | [start, end] | Hiem dung, de double count |
| none | (start, end) | Chi du lieu strictly trong |

label='left' nhan la start bucket; label='right' nhan la end bucket.

### Pitfall production

- Du lieu phai sort theo thoi gian; neu khong Polars raise ComputeError.
- Timezone: cot phai la datetime voi timezone nhat quan; tron UTC va local bucket sai.
- NULL trong cot thoi gian bi loai; phai xu ly truoc.
- Bucket rong khong sinh dong: bao cao tuan khong ban se thieu; join voi calendar frame.
- every/period khac nhau: every='1d', period='7d' tao rolling window 7 ngay moi ngay.

### Vi du doi thuc

Tai Kho Tong Mien Bac (hu cau), bao cao doanh so theo tuan ISO. Du lieu 2.4 trieu dong sale_date. Dung group_by_dynamic every='1w' closed='left'. Phat hien tuan ISO 2026-W01 thieu vi khong co giao dich them calendar frame left join de fill 0. Ket qua: bao cao day du 52 tuan, thoi gian chay 0.8s (so voi SQL Oracle 4.2s).

### Tra loi mau khi phong van

"group_by_dynamic tong hop theo cua so thoi gian co dinh. every la buoc nhay bucket, period la do dai cua so, offset dich bucket, closed quyet dinh bien nao thuoc bucket, label quyet dinh nhan dai dien. Du lieu phai sort tang dan theo thoi gian, timezone nhat quan. Khac SQL Oracle GROUP BY TRUNC(date): Polars linh hoat voi every/period/closed/label, bucket rong khong sinh dong nen can join calendar de fill 0. Pitfall: NULL trong cot thoi gian bi loai, tron timezone lam bucket sai, du lieu chua sort raise loi. Dung cho bao cao tuan/thang/quy."

> Senior tip: Luon sort + kiem tra timezone truoc group_by_dynamic; bucket rong la cam bay bao cao thieu ky; join calendar frame de dam bao day du ky.
`,
    follow: [
      'group_by_dynamic khac rolling() the nao va khi nao dung cai nao?',
      'Lam sao fill bucket rong (tuan khong co giao dich)?',
      'closed=\'both\' co the gay double count khong?'
    ],
    tags: ['python', 'polars', 'group_by_dynamic', 'time-series', 'aggregation', 'oracle']
  },
  {
    id: 'python-042',
    topic: 'python',
    level: 'senior',
    q: 'Polars rolling theo cua so thoi gian (period=\'7d\') so voi Oracle RANGE BETWEEN INTERVAL \'7 DAY\' PRECEDING: pitfall sort, NULL, ngay khong co giao dich.',
    a: `**Tom tat:** Polars rolling voi period='7d' tinh toan tren cua so thoi gian vat ly (7 ngay lich), khac rolling theo so dong (window_size=7). SQL Oracle dung RANGE BETWEEN INTERVAL '7 DAY' PRECEDING AND CURRENT ROW. Ca hai yeu cau du lieu sort theo thoi gian. Polars rolling mac dinh closed='right'. Khac biet chinh: Polars rolling khong tu tao dong cho ngay thieu.

### Vi sao can rolling thoi gian

Bao cao trung binh 7 ngay gan nhat trong kho. Neu dung window_size=7 (7 dong), khi co ngay thieu giao dich, cua so thuc te keo dai > 7 ngay lich sai. rolling period='7d' dam bao cua so dung 7 ngay lich bat ke so dong.

### Co che tung buoc

1. Sort DataFrame theo cot thoi gian tang dan (bat buoc).
2. pl.col('amount').rolling_mean_by('ts', window_size='7d') hoac df.rolling('ts', period='7d').agg(pl.mean('amount')).
3. Polars xac dinh cua so [ts - 7d, ts] (closed='right' mac dinh).
4. Voi moi dong, tinh aggregate tren cac dong trong cua so.
5. Dong co ts NULL bi loai; dong dau tien co the NaN neu min_periods chua dat.

### So sanh voi Oracle

~~~sql
SELECT sale_date, amount,
  AVG(amount) OVER (ORDER BY sale_date
    RANGE BETWEEN INTERVAL '7 DAY' PRECEDING AND CURRENT ROW) avg_7d
FROM sales;
~~~

Oracle RANGE yeu cau ORDER BY la kieu date/timestamp; neu co duplicate sale_date, RANGE frame bao gom tat ca dong cung timestamp.

### Pitfall production

- Du lieu phai sort; neu khong Polars raise hoac ket qua sai.
- min_periods: mac dinh period, nen dong dau tra NaN; dat min_periods=1 de co gia tri som.
- NULL trong khoa thoi gian bi loai khoi rolling; phai fill hoac filter truoc.
- Ngay khong co giao dich khong sinh dong: rolling chi tinh tren du lieu hien co; neu can bao cao day du ngay, phai reindex voi calendar.
- Timezone mismatch: rolling theo physical time; tron offset cua so lech.
- Duplicate timestamp: Polars va Oracle xu ly frame khac nhau; kiem tra.

### Vi du doi thuc

Tai Sieu thi Thanh Do (hu cau), tinh trung binh 7 ngay ton kho. Dung rolling period='7d'. Phat hien do du lieu thieu ngay le (khong co giao dich), rolling keo dai 9-10 ngay lich trung binh sai. Sua bang reindex calendar + fill null forward truoc rolling. Ket qua: sai lech ton kho giam tu 12% xuong 2%.

### Tra loi mau khi phong van

"rolling period='7d' tinh aggregate tren cua so 7 ngay lich, khac window_size=7 theo so dong. Yeu cau du lieu sort theo thoi gian; NULL trong khoa bi loai; ngay thieu giao dich khong sinh dong nen can reindex calendar. Oracle RANGE BETWEEN INTERVAL '7 DAY' PRECEDING tuong duong nhung xu ly duplicate timestamp theo frame. Pitfall: min_periods mac dinh period gay NaN dau chuoi, timezone mismatch lam cua so lech, duplicate timestamp xu ly khac. Dung cho bao cao trung binh/luuy ke theo thoi gian; luon sort + reindex calendar + kiem tra timezone."

> Senior tip: Rolling theo thoi gian chi dung khi du lieu sort va day du ngay; thieu ngay la cam bay lon nhat; reindex calendar truoc khi rolling.
`,
    follow: [
      'rolling period=\'7d\' khac rolling window_size=7 the nao?',
      'Lam sao xu ly duplicate timestamp trong rolling?',
      'min_periods nen dat bao nhieu?'
    ],
    tags: ['python', 'polars', 'rolling', 'time-series', 'oracle', 'window']
  },
  {
    id: 'python-043',
    topic: 'python',
    level: 'lead',
    q: 'Polars join_asof lay gia/ty gia hieu luc tai thoi diem giao dich: strategy backward, by sku, tolerance; so voi subquery MAX(effective_date) tren Oracle; bay sort, NULL, ngay khong co giao dich.',
    a: `**Tom tat:** Polars join_asof join bang giao dich voi bang gia/ty gia theo thoi gian: voi moi giao dich, lay ban ghi gia co effective_date lon nhat <= transaction time (strategy backward). Tuong duong Oracle subquery MAX(effective_date) WHERE effective_date <= txn_date nhung vectorised, nhanh hon. Yeu cau ca hai bang sort theo cot thoi gian; by=['sku'] join theo khoa phu; tolerance gioi han khoang cach toi da; NULL trong khoa bi loai; ngay khong co gia NULL.

### Vi sao can join_asof

Trong kho, gia/ty gia thay doi theo thoi gian (SCD type 2). Khi tinh doanh thu, can gia hieu luc tai thoi diem giao dich. SQL Oracle dung correlated subquery MAX(effective_date) cham tren du lieu lon. Polars join_asof la as-of join vectorised, O(n log n).

### Co che tung buoc

1. Sort bang giao dich theo cot thoi gian tang dan (bat buoc).
2. Sort bang gia theo cot thoi gian tang dan (bat buoc).
3. join_asof(left=txn, right=price, on='ts', by='sku', strategy='backward', tolerance='7d').
4. Voi moi txn row, tim price row co ts_price <= ts_txn va cung sku, lon nhat.
5. Neu khong tim thay (hoac vuot tolerance) NULL.
6. Neu nhieu price row cung ts lay row cuoi (hoac theo sort stable).

### So sanh voi Oracle

~~~sql
SELECT t.*, p.price
FROM txn t
LEFT JOIN price p ON p.sku = t.sku
  AND p.effective_date = (SELECT MAX(p2.effective_date)
    FROM price p2 WHERE p2.sku = t.sku AND p2.effective_date <= t.txn_date);
~~~

Oracle phai chay subquery cho moi dong O(n*m). Co the toi uu bang MATCH_RECOGNIZE hoac lateral join nhung phuc tap.

### Pitfall production

- Ca hai bang phai sort tang dan theo cot thoi gian; neu khong raise.
- NULL trong cot thoi gian hoac khoa (sku) bi loai; phai xu ly truoc.
- Ngay khong co gia NULL; phai decide fill forward hoac alert.
- tolerance: neu dat qua chat, giao dich cu khong co gia NULL; neu qua long, dung gia cu sai.
- strategy='backward' la mac dinh; 'forward' lay gia tuong lai (hiem dung); 'nearest' lay gan nhat (can than).
- Duplicate effective_date cung sku: join_asof lay row cuoi theo sort; phai dam bao sort deterministic (them tie-breaker).
- Timezone mismatch giua hai bang join sai.

### Vi du doi thuc

Tai Ngan hang TMCP Dong A (hu cau), tinh doanh thu theo ty gia. Bang txn 8.5 trieu dong, bang fx_rate 120 nghin dong. Oracle subquery MAX took 47 phut. Chuyen sang Polars join_asof strategy=backward by=currency tolerance=1d 2.3 phut. Phat hien 3.2% giao dich co fx_rate NULL (ngay le khong co ty gia) fill forward tu ngay truoc. Sai lech doanh thu giam tu 0.8% xuong 0.

### Tra loi mau khi phong van

"join_asof lay ban ghi gia/ty gia hieu luc tai thoi diem giao dich (strategy backward). Tuong duong Oracle subquery MAX(effective_date) nhung vectorised. Yeu cau ca hai bang sort theo thoi gian; by=['sku'] join theo khoa phu; tolerance gioi han khoang cach. Pitfall: NULL trong khoa bi loai, ngay khong co gia NULL, tolerance qua chat/long, duplicate effective_date can tie-breaker, timezone mismatch. Dung cho SCD type 2, ty gia, gia ban le. Luon sort + kiem tra NULL + fill forward khi can."

> Senior tip: join_asof la cong cu chuan cho as-of join; luon sort ca hai bang, set tolerance hop ly, va xu ly NULL/tie-breaker truoc khi production.
`,
    follow: [
      'join_asof strategy forward/nearest dung khi nao?',
      'Lam sao xu ly duplicate effective_date cung sku?',
      'tolerance nen dat bao nhieu va hau qua neu sai?'
    ],
    tags: ['python', 'polars', 'join_asof', 'scd', 'oracle', 'time-series']
  },
  {
    id: 'python-044',
    topic: 'python',
    level: 'senior',
    q: 'Polars group_by_dynamic nang cao: offset, bucket theo thang/quy, timezone-aware, va fill bucket rong bang calendar frame. Khi nao bucket rong la loi bao cao?',
    a: `**Tom tat:** group_by_dynamic co 4 tham so quan trong: every (buoc nhay bucket), period (do dai bucket), offset (dich toan bo luoi bucket), closed (bien nao thuoc bucket). Bucket rong (khong co dong nao) khong sinh dong, nen bao cao se thieu ky. Cach xu ly: tao calendar frame day du roi left join voi ket qua aggregate. Timezone-aware column bat buoc nhat quan giua du lieu va bucket.

### Vi sao can nang cao

Bao cao doanh so theo thang/quy thuong gap bucket rong (thang khong ban). Neu chi group_by_dynamic, bao cao thieu thang, nguoi dung thay "nhay" so lieu. Can fill 0 cho thang thieu. Offset dung de dich luoi bucket (vi du tuan ISO bat dau thu 2). Timezone anh huong boundary bucket.

### Co che tung buoc

1. Sort DataFrame theo cot thoi gian tang dan (bat buoc).
2. Xac dinh every/period/offset theo nhu cau bao cao.
3. group_by_dynamic('ts', every=..., period=..., offset=..., closed=..., label=...) tao bucket.
4. Aggregate ben trong.
5. Tao calendar frame day du tu min(ts) den max(ts) voi every='1mo'.
6. Left join calendar frame voi ket qua aggregate, fill null bang 0.

### Bang trade-off closed

| closed | Y nghia | Dung khi |
|---|---|---|
| left | [start, end) | Bao cao theo ngay/tuan chuan |
| right | (start, end] | Bao cao den het ngay |
| both | [start, end] | Hiem dung, de double count |
| none | (start, end) | Chi du lieu strictly trong |

### Pitfall production

- Du lieu phai sort; neu khong Polars raise ComputeError.
- Timezone: cot phai la datetime voi timezone nhat quan; tron UTC va local lam boundary bucket sai (lech 1 ngay).
- NULL trong cot thoi gian bi loai; phai xu ly truoc.
- Bucket rong khong sinh dong: bao cao thieu ky; join calendar frame de fill 0.
- offset am/duong: offset='3d' dich luoi 3 ngay; sai offset lam bucket lech toan bo bao cao.
- every/period khac nhau: every='1d', period='7d' tao rolling window 7 ngay moi ngay (khac group_by_dynamic thuan).

### Vi du doi thuc

Tai Kho Tong Mien Bac (hu cau), bao cao doanh so theo thang ISO. Du lieu 2.4 trieu dong sale_date. Dung group_by_dynamic every='1mo' closed='left'. Phat hien thang 2/2026 thieu vi khong co giao dich. Tao calendar frame 12 thang left join fill 0. Ket qua: bao cao day du 12 thang, thoi gian chay 1.1s.

### Tra loi mau khi phong van

"group_by_dynamic tong hop theo cua so thoi gian co dinh. every la buoc nhay bucket, period la do dai cua so, offset dich luoi bucket, closed quyet dinh bien nao thuoc bucket, label quyet dinh nhan dai dien. Bucket rong khong sinh dong nen can join calendar frame de fill 0. Timezone nhat quan la bat buoc. Khac SQL Oracle GROUP BY TRUNC(date): Polars linh hoat voi every/period/closed/label/offset. Pitfall: NULL trong cot thoi gian bi loai, tron timezone lam bucket sai, du lieu chua sort raise loi, offset sai lech toan bo bao cao. Dung cho bao cao tuan/thang/quy."

> Senior tip: Luon sort + kiem tra timezone truoc group_by_dynamic; bucket rong la cam bay bao cao thieu ky; join calendar frame de dam bao day du ky.
`,
    follow: [
      'offset dung de lam gi va khi nao can?',
      'Lam sao tao calendar frame trong Polars?',
      'group_by_dynamic voi timezone-aware column co gi khac?'
    ],
    tags: ['python', 'polars', 'group_by_dynamic', 'time-series', 'calendar', 'timezone']
  },
  {
    id: 'python-045',
    topic: 'python',
    level: 'senior',
    q: 'Polars rolling per-group (theo SKU) voi period 7d, min_periods, center, va xu ly du lieu thieu ngay. Khi nao rolling bi sai do khong group_by?',
    a: `**Tom tat:** rolling per-group (theo SKU) phai dung group_by('sku').rolling('ts', period='7d') hoac expr.rolling over partition. Neu khong group_by, rolling tron cac SKU, ket qua sai. min_periods mac dinh bang period gay NaN dau chuoi; dat min_periods=1 de co gia tri som. center=True dua cua so vao giua (can cho smoothing). Du lieu thieu ngay lam cua so keo dai; can reindex calendar per SKU.

### Vi sao can rolling per-group

Bao cao trung binh 7 ngay ton kho theo tung SKU. Neu rolling toan bo DataFrame, gia tri SKU A bi anh huong boi SKU B (vi sort theo ts khong theo sku). Phai group_by('sku') truoc rolling. Day la cam bay pho bien khi migrate SQL Oracle (PARTITION BY sku) sang Polars.

### Co che tung buoc

1. Sort DataFrame theo (sku, ts) tang dan (bat buoc).
2. group_by('sku').rolling('ts', period='7d', offset='-7d').agg(pl.mean('amount')) hoac expr.rolling.
3. Polars xac dinh cua so [ts - 7d, ts] (closed='right' mac dinh) trong tung group.
4. Voi moi dong, tinh aggregate tren cac dong trong cua so cua cung SKU.
5. Dong dau tien co the NaN neu min_periods chua dat; dat min_periods=1.
6. center=True: cua so [ts - 3.5d, ts + 3.5d] (can cho smoothing, it dung cho bao cao).

### So sanh voi Oracle

~~~sql
SELECT sku, sale_date, amount,
  AVG(amount) OVER (PARTITION BY sku ORDER BY sale_date
    RANGE BETWEEN INTERVAL '7 DAY' PRECEDING AND CURRENT ROW) avg_7d
FROM sales;
~~~

Oracle PARTITION BY sku dam bao rolling trong tung SKU. Polars phai group_by truoc.

### Pitfall production

- Khong group_by: rolling tron SKU, ket qua sai hoan toan.
- Du lieu phai sort theo (sku, ts); neu sort chi theo ts, Polars raise hoac ket qua sai.
- min_periods: mac dinh period, nen dong dau NaN; dat min_periods=1.
- NULL trong khoa thoi gian hoac sku bi loai; phai xu ly truoc.
- Ngay thieu giao dich: rolling chi tinh tren du lieu hien co; cua so keo dai > 7 ngay lich. Can reindex calendar per SKU truoc.
- Timezone mismatch: rolling theo physical time; tron offset cua so lech.
- Duplicate timestamp: Polars va Oracle xu ly frame khac nhau; kiem tra.

### Vi du doi thuc

Tai Sieu thi Thanh Do (hu cau), tinh trung binh 7 ngay ton kho theo SKU. Du lieu 1.2 trieu dong, 450 SKU. Ban dau rolling toan bo DataFrame (khong group_by) cho ket qua sai 18%. Sua bang group_by('sku').rolling('ts', period='7d'). Phat hien do du lieu thieu ngay le, rolling keo dai 9-10 ngay. Reindex calendar per SKU + fill null forward truoc rolling. Ket qua: sai lech giam tu 12% xuong 2%, thoi gian chay 1.4s.

### Tra loi mau khi phong van

"rolling per-group theo SKU phai group_by truoc; neu khong, rolling tron SKU sai. Yeu cau du lieu sort theo (sku, ts); NULL trong khoa bi loai; ngay thieu lam cua so keo dai nen can reindex calendar per SKU. Oracle RANGE ... PARTITION BY sku tuong duong. min_periods mac dinh period gay NaN dau chuoi; dat min_periods=1. Pitfall: khong group_by, timezone mismatch, duplicate timestamp. Dung cho bao cao trung binh/luuy ke theo SKU va thoi gian."

> Senior tip: Rolling per-group chi dung khi group_by + sort dung; thieu ngay la cam bay lon nhat; reindex calendar per SKU truoc khi rolling.
`,
    follow: [
      'group_by().rolling() khac expr.rolling() the nao?',
      'center=True dung khi nao?',
      'Lam sao reindex calendar per SKU trong Polars?'
    ],
    tags: ['python', 'polars', 'rolling', 'group_by', 'time-series', 'sku']
  },
  {
    id: 'python-046',
    topic: 'python',
    level: 'lead',
    q: 'Polars join_asof production: validation as-of correctness, reconciliation voi Oracle, xu ly late-arriving data va backfill. Khi nao join_asof cho ket qua sai am tham?',
    a: `**Tom tat:** join_asof lay ban ghi gia/ty gia hieu luc tai thoi diem giao dich (strategy backward). Sai am tham xay ra khi: tolerance qua long (dung gia cu sai), duplicate effective_date khong tie-breaker, NULL trong khoa bi loai khong canh bao, late-arriving data lam gia cu van dung. Can validation: so sanh voi Oracle subquery tren sample, kiem tra NULL count, kiem tra tolerance coverage, audit trail cho late data.

### Vi sao can validation

join_asof la as-of join vectorised, nhanh hon Oracle subquery MAX(effective_date). Nhung sai am tham (silent wrong) nguy hiem hon loi: bao cao doanh thu sai nhung khong biet. Can validation truoc production: reconciliation, NULL check, tolerance check, late data handling.

### Co che validation

1. Reconciliation: chay join_asof va Oracle subquery tren sample 1% du lieu, so sanh ket qua tung dong. Neu khac > 0.1% dieu tra.
2. NULL count: dem giao dich co gia NULL sau join. Neu > threshold (vi du 2%) alert.
3. Tolerance coverage: dem giao dich nam ngoai tolerance. Neu nhieu, tolerance qua chat hoac du lieu thieu.
4. Duplicate effective_date: kiem tra (sku, effective_date) unique; neu khong, them tie-breaker (version, updated_at).
5. Late-arriving data: gia moi ve sau transaction time. Can backfill: re-run join_asof hoac upsert gia moi vao bang price truoc transaction time.
6. Audit trail: log so dong join, NULL count, tolerance violations, thoi gian chay.

### So sanh voi Oracle

Oracle subquery MAX(effective_date) la nguon su that (source of truth) nhung cham. Polars join_asof la ban nhanh. Reconciliation: chay ca hai tren sample, so sanh. Neu khac, dieu tra sort order, NULL handling, duplicate tie-breaker.

### Pitfall production

- tolerance qua long: dung gia cu sai (vi du gia 30 ngay truoc). Dat tolerance hop ly (1d cho ty gia, 7d cho gia ban).
- duplicate effective_date: join_asof lay row cuoi theo sort; neu sort khong deterministic, ket qua ngau nhien. Them tie-breaker.
- NULL trong khoa: bi loai khong canh bao; phai dem va alert.
- late-arriving data: gia moi ve sau; join_asof cu van dung gia cu. Can backfill.
- Timezone mismatch: join sai am tham; kiem tra timezone nhat quan.
- strategy='backward' vs 'forward'/'nearest': chon sai strategy cho ket qua hoan toan khac.

### Vi du doi thuc

Tai Ngan hang TMCP Dong A (hu cau), reconciliation join_asof vs Oracle subquery tren sample 500k dong. Phat hien 0.3% khac do duplicate effective_date (2 gia cung ngay, sort khong deterministic). Them tie-breaker version. NULL count 3.2% (ngay le khong co ty gia) fill forward. Late-arriving data 0.5% backfill hang tuan. Sai lech doanh thu giam tu 0.8% xuong 0.02%. Thoi gian chay giam tu 47 phut xuong 2.3 phut.

### Tra loi mau khi phong van

"join_asof la cong cu chuan cho as-of join; validation la bat buoc truoc production. Reconciliation voi Oracle subquery tren sample, NULL count, tolerance coverage, duplicate tie-breaker, late data backfill, audit trail. Sai am tham xay ra khi tolerance qua long, duplicate khong tie-breaker, NULL khong canh bao, late data. Dung cho SCD type 2, ty gia, gia ban le. Luon validate + monitor + backfill."

> Senior tip: join_asof nhanh nhung khong tu dong dung; validation + reconciliation + monitoring la bat buoc truoc production.
`,
    follow: [
      'Lam sao reconciliation join_asof voi Oracle subquery?',
      'Late-arriving data xu ly the nao trong join_asof?',
      'Tolerance nen dat bao nhieu cho tung loai du lieu?'
    ],
    tags: ['python', 'polars', 'join_asof', 'validation', 'reconciliation', 'scd']
  },
  {
    id: 'python-047',
    topic: 'python',
    level: 'senior',
    q: 'Oracle KEEP (DENSE_RANK FIRST/LAST ORDER BY ...) lấy giá trị của dòng mới nhất trong nhóm. Polars không có KEEP. Dịch sang Polars thế nào với sort_by().last() trong agg, top_k_by, và xử lý tie-breaker, NULL, tie?',
    a: `**Tóm tắt:** KEEP FIRST/LAST là aggregate lấy giá trị của cột X tại dòng có ngày lớn nhất/nhỏ nhất trong nhóm. Polars dịch bằng sort_by(date).group_by(key).agg(pl.col('x').last()) hoặc top_k_by, với tie-breaker rõ ràng; luôn kiểm tra tie và NULL.

### KEEP là gì

Oracle: MAX(price) KEEP (DENSE_RANK LAST ORDER BY effective_date) WITHIN GROUP trả giá của ngày mới nhất. Đây là pattern "giá trị tại cực trị" (value-at-extremum), không phải extremum của giá trị.

### Vì sao không dùng max(price)

max(price) trả giá lớn nhất, không phải giá mới nhất. Hai khái niệm khác nhau. Cần lấy "giá tại ngày mới nhất", nên sort theo ngày rồi lấy last.

### Dịch sang Polars

sort('eff_date').group_by('sku').agg(pl.col('price').last())

Hoặc top_k_by('eff_date', k=1) rồi group. Cách sort+last đơn giản, deterministic nếu thêm tie-breaker.

### Tie-breaker

Nếu nhiều dòng cùng eff_date, KEEP LAST chọn theo ORDER BY phụ (nếu có) hoặc arbitrary. Polars sort_by(['eff_date','version']) rồi last để deterministic. Luôn thêm tie-breaker (version, id) vào sort.

### NULL handling

Oracle KEEP bỏ qua NULL trong ORDER BY? Mặc định NULLS LAST cho ASC, NULLS FIRST cho DESC. Polars sort nulls_last=True mặc định cho ascending. Phải đặt rõ nulls_last để khớp Oracle. Kiểm tra NULL count.

### Reconciliation

Chạy cả Oracle KEEP và Polars trên sample, so sánh. Sai lệch thường do tie-breaker hoặc NULL position. Thêm test cho tie case và NULL case.

### Production pitfall

- Sort không deterministic → kết quả ngẫu nhiên. Luôn tie-breaker.
- NULL trong eff_date → sort position sai → lấy dòng sai. Đặt nulls_last rõ.
- Performance: sort cả bảng lớn → chậm. Dùng top_k_by hoặc lazy streaming.
- KEEP FIRST (cũ nhất) → sort ascending + first(), dễ nhầm với last.

### Ví dụ đời thực

Pipeline giá bán: 2 triệu dòng price_list, 50k SKU. Oracle KEEP chạy 8 phút. Polars sort+group chạy 12 giây. Reconciliation sample 100k: 0 sai lệch sau khi thêm tie-breaker version và nulls_last=True. NULL eff_date 0.1% alert. Late data backfill hàng tuần.

### Trả lời mẫu khi phỏng vấn

"KEEP FIRST/LAST là value-at-extremum, không phải extremum. Polars dịch bằng sort_by(date, tiebreaker) rồi group_by.agg(last). Tie-breaker và NULL position phải khớp Oracle. top_k_by cho performance. Reconciliation sample trước production. Pitfall: sort không deterministic, NULL position sai, nhầm FIRST/LAST. Dùng cho giá mới nhất, trạng thái mới nhất, SCD."

> Senior tip: KEEP là pattern phổ biến trong Oracle; Polars không có built-in, nhưng sort+group đơn giản và nhanh nếu deterministic.
`,
    follow: [
      'KEEP FIRST vs LAST khác nhau thế nào?',
      'Tie-breaker chọn cột nào để deterministic?',
      'NULL position trong Oracle và Polars khác nhau thế nào?'
    ],
    tags: ['python', 'polars', 'oracle', 'keep', 'dense_rank', 'value_at_extremum']
  },
  {
    id: 'python-048',
    topic: 'python',
    level: 'senior',
    q: 'Oracle LISTAGG ... WITHIN GROUP (ORDER BY ...) nối chuỗi theo thứ tự, giới hạn 4000 byte, ON OVERFLOW TRUNCATE. Dịch sang Polars str.join, xử lý thứ tự, giới hạn byte, overflow, và so sánh kết quả?',
    a: `**Tóm tắt:** LISTAGG nối giá trị trong nhóm theo thứ tự, trả chuỗi. Polars dịch bằng group_by().agg(pl.col('x').str.join(', ')) sau khi sort; giới hạn byte và overflow phải xử lý thủ công; kiểm tra encoding (Oracle dùng byte length, Polars dùng char/byte tuỳ).

### LISTAGG là gì

Oracle: LISTAGG(name, ', ') WITHIN GROUP (ORDER BY name) ON OVERFLOW TRUNCATE '...' WITH COUNT. Nối các name trong nhóm, sắp xếp, trả tối đa 4000 byte (VARCHAR2) hoặc CLOB nếu dùng LISTAGG ... ON OVERFLOW TRUNCATE.

### Polars dịch

sort('name').group_by('dept').agg(pl.col('name').str.join(', ').alias('names'))

Sort trước group để đảm bảo thứ tự. Polars str.join không có ORDER BY nội bộ; phải sort trước.

### Giới hạn byte

Oracle LISTAGG mặc định trả VARCHAR2 (max 4000 byte trong SQL, 32767 trong PL/SQL). Nếu vượt, lỗi ORA-01489 hoặc TRUNCATE nếu khai báo. Polars str.join không giới hạn; phải truncate thủ công:

pl.col('names').str.slice(0, 4000)  # char-based, không phải byte

Với Unicode, Oracle đếm byte, Polars slice đếm char. Cần truncate theo byte: encode UTF-8, slice byte, decode với errors='ignore' hoặc dùng Rust. Cẩn thận cắt giữa ký tự đa byte.

### ON OVERFLOW

Oracle có thể trả '...' + count. Polars phải tự thêm: nếu len(names.encode('utf-8')) > 4000 thì append '... (N more)'. Implement thủ công.

### Reconciliation

So sánh chuỗi Oracle vs Polars trên sample. Sai lệch do: thứ tự sort (NULL position), separator, trailing space, byte vs char truncation, encoding. Kiểm tra từng case.

### Production pitfall

- Sort sau group → thứ tự sai. Phải sort trước agg.
- Truncate char vs byte → Oracle cắt giữa ký tự đa byte khác. Dùng byte-aware truncate.
- Separator có ký tự đặc biệt → regex/escape. Dùng literal separator.
- Nhóm lớn → chuỗi rất dài → memory. Giới hạn sớm hoặc dùng CLOB.
- NULL trong cột → str.join bỏ qua NULL mặc định? Oracle LISTAGG bỏ qua NULL. Polars str.join cũng bỏ qua NULL? Kiểm tra: Polars str.join bỏ qua null theo mặc định? Thường yes, nhưng verify.

### Ví dụ đời thực

Báo cáo tồn kho theo kho: LISTAGG tên SKU. 50k SKU, mỗi kho ~200 SKU, tên dài. Oracle LISTAGG chạy 12 phút, thỉnh thoảng ORA-01489. Polars sort+group chạy 9 giây, truncate byte-aware. Reconciliation sample: 0 sai lệch sau khi khớp sort order và NULL handling. Thêm monitoring length distribution.

### Trả lời mẫu khi phỏng vấn

"LISTAGG là ordered string aggregation. Polars: sort trước, group_by.agg(str.join). Byte limit và overflow xử lý thủ công, chú ý byte vs char với Unicode. NULL handling phải khớp Oracle. Reconciliation sample. Pitfall: sort sau group, truncate char-based, separator, memory. Dùng cho báo cáo, danh sách ID, audit trail."

> Senior tip: str.join đơn giản nhưng byte-aware truncation và NULL handling là chỗ sai thường gặp; test với Unicode và NULL.
`,
    follow: [
      'Oracle LISTAGG ON OVERFLOW TRUNCATE trả gì?',
      'Polars str.join có sort bên trong không?',
      'Byte vs char truncation khác nhau thế nào với tiếng Việt?'
    ],
    tags: ['python', 'polars', 'oracle', 'listagg', 'string_agg', 'overflow']
  },
  {
    id: 'python-049',
    topic: 'python',
    level: 'lead',
    q: 'Oracle CONNECT BY PRIOR / SYS_CONNECT_BY_PATH bung định mức nguyên vật liệu (BOM) nhiều cấp. Polars không có truy vấn đệ quy. Làm sao lặp join tới khi không còn dòng mới, chặn chu trình (NOCYCLE), giới hạn độ sâu, và đối soát với Oracle?',
    a: `**Tóm tắt:** Oracle CONNECT BY là recursive query trên cây (BOM nhiều cấp). Polars không có recursive CTE, phải lặp self-join cho đến khi không còn dòng mới, thêm cycle detection (NOCYCLE) và depth limit. Đối soát từng cấp với Oracle.

### CONNECT BY là gì

Oracle: SELECT ... FROM bom CONNECT BY PRIOR child = parent START WITH parent IS NULL. Duyệt cây từ gốc, trả mỗi node kèm LEVEL và SYS_CONNECT_BY_PATH (đường đi). NOCYCLE chặn chu trình vô hạn.

### Vì sao Polars không có

Polars là DataFrame transformation, không có SQL recursive. Phải tự implement iterative expansion.

### Thuật toán

1. Khởi tạo: level 0 với root items (parent IS NULL).
2. Lặp: join current level với bom trên parent=child, tăng level, append.
3. Dừng khi join không thêm dòng mới (fixpoint) hoặc đạt depth limit.
4. Cycle detection: theo dõi visited path (parent chain); nếu gặp node đã visited → đánh dấu cycle, không mở rộng.

current = bom_df.filter(parent is null)
visited = set()
for level in range(max_depth):
    result.append(current with level)
    next_df = current.join(bom_df, left_on='child', right_on='parent', how='inner')
    next_df = next_df.filter(child not in visited)
    visited.update(current['child'])
    if next_df.is_empty(): break
    current = next_df

### SYS_CONNECT_BY_PATH

Đường đi từ gốc: nối id các node bằng '/'. Tính bằng cumulative: path = parent_path + '/' + child. Polars: khi join, pl.col('path') + '/' + pl.col('child').

### NOCYCLE

Oracle NOCYCLE dừng khi gặp chu trình, trả node một lần với CYCLE marker. Polars: filter visited set; node đã visited bị loại. Ghi log số node bị loại để đối soát.

### Giới hạn độ sâu

CONNECT BY không có limit mặc định → có thể vô hạn nếu cycle. NOCYCLE chặn cycle nhưng depth lớn vẫn tốn. Đặt max_depth (ví dụ 20) và alert nếu đạt limit.

### Đối soát với Oracle

- So sánh số node mỗi level (LEVEL distribution).
- So sánh SYS_CONNECT_BY_PATH (path string) exact.
- So sánh tổng qty nhân hệ số (quantity rollup).
- Cycle count: Oracle NOCYCLE trả marker; Polars log count.
- Depth max: so sánh.

### Production pitfall

- Cycle không phát hiện → infinite loop. Luôn visited set.
- max_depth quá nhỏ → mất node sâu. Đặt đủ (BOM thường ≤ 10 cấp).
- Performance: lặp join O(depth * rows). Với BOM triệu dòng × 10 cấp → chậm. Dùng lazy + streaming, hoặc chuyển sang SQL recursive trên DB.
- Memory: concat tất cả level → lớn. Có thể stream hoặc xử lý theo level.
- Path string rất dài → memory. Giới hạn hoặc hash.
- Duplicate edge → exponential blowup. Dedupe edges trước.

### Ví dụ đời thực

BOM sản xuất: 50k linh kiện, depth tối đa 8. Oracle CONNECT BY chạy 25 phút, thỉnh thoảng ORA-01436 (cycle) nếu data lỗi. Polars iterative: 45 giây, cycle detection phát hiện 12 chu trình (data entry error), alert. Depth distribution: level 0: 5k, level 1: 18k, ..., level 8: 120. Path match 100% Oracle sau khi fix cycle. Quantity rollup sai lệch 0.05% do duplicate edge → dedupe. Thêm monitoring depth max và cycle count.

### Trả lời mẫu khi phỏng vấn

"Polars không có recursive CTE; implement iterative self-join đến fixpoint. Cycle detection bằng visited set (NOCYCLE), depth limit để tránh infinite. Path tính cumulative. Đối soát LEVEL distribution, path exact, quantity rollup, cycle count với Oracle. Pitfall: cycle không detect, depth quá nhỏ, performance, duplicate edge exponential. Với BOM lớn nên cân nhắc SQL recursive trên DB."

> Senior tip: recursive expansion là chỗ Polars yếu nhất; luôn có cycle detection + depth limit + reconciliation; cân nhắc đẩy recursive xuống DB.
`,
    follow: [
      'Oracle NOCYCLE trả marker gì khi gặp cycle?',
      'SYS_CONNECT_BY_PATH tính thế nào trong Polars?',
      'Khi nào nên đẩy recursive query xuống DB thay vì Polars?'
    ],
    tags: ['python', 'polars', 'oracle', 'connect_by', 'bom', 'recursive', 'cycle']
  },
  {
    id: 'python-050',
    topic: 'python',
    level: 'mid',
    q: 'Một API Python viết bằng asyncio (ví dụ FastAPI) đang chạy ổn định 200 request/giây nhưng cứ vài phút p99 lại vọt từ 40 ms lên vài giây rồi tự hết. Bạn nghi event loop bị block. Giải thích GIL và event loop hoạt động thế nào, vì sao một lời gọi đồng bộ làm treo mọi request, cách xác nhận bằng chứng, và khi nào phải đưa việc sang thread hay process?',
    a: `**Tóm tắt:** CPython có **GIL** nên tại một thời điểm chỉ một thread chạy bytecode Python; GIL được nhả khi thread chờ I/O hoặc vào thư viện native có nhả GIL. **asyncio** chỉ có một thread chạy event loop: mỗi coroutine phải {{await}} thứ chưa sẵn sàng để nhường quyền. Một lời gọi đồng bộ (driver DB sync, {{requests}}, {{time.sleep}}) hay vòng lặp CPU nặng trong coroutine sẽ chặn cả loop → mọi request đứng chờ. Xác nhận bằng asyncio debug (slow callback) và py-spy; sửa bằng client async, {{asyncio.to_thread}} cho I/O blocking, hoặc process riêng cho CPU Python thuần.

### GIL và event loop — vì sao block là chuyện lớn
- GIL bảo vệ bộ đếm tham chiếu của CPython; thread nhả GIL định kỳ (mặc định 5 ms, {{sys.getswitchinterval()}}) và khi chờ socket, đọc file hoặc gọi thư viện native như NumPy/Polars.
- Event loop đơn luồng hỏi selector (epoll, kqueue, IOCP) xem fd nào sẵn sàng rồi chạy lần lượt callback/coroutine. Callback chạy 2 giây thì **không task nào khác chạy**, kể cả health check và timer timeout.
- {{time.sleep(1)}} có nhả GIL cho thread khác nhưng vẫn khóa **thread của event loop**, nên trong asyncio độc hại như một query đồng bộ chậm. GIL ảnh hưởng song song giữa các thread; event loop ảnh hưởng mọi coroutine trên cùng thread.

### Xác nhận chứ không đoán
1. Bật debug: {{asyncio.run(main(), debug=True)}} hoặc {{PYTHONASYNCIODEBUG=1}}, hay chạy {{python -X dev}}. Callback chạy lâu hơn {{loop.slow_callback_duration}} (mặc định 0,1 giây) sẽ bị log cảnh báo kèm stack.
2. Khi đang có sự cố, chạy {{py-spy dump --pid PID}}: stack của thread loop nằm trong hàm sync hay vòng for Python chính là thủ phạm; {{py-spy top}} cho biết process chiếm 100% một core (CPU-bound) hay CPU thấp (chờ I/O).

~~~python
import asyncio, time

async def block_loop():                 # BAD: giữ thread loop 2 giây
    time.sleep(2)

def blocking_query(sql):                # driver sync, chờ DB
    time.sleep(0.8)
    return [[1, 2]]

async def main():
    loop = asyncio.get_running_loop()
    loop.slow_callback_duration = 0.05  # chỉ có tác dụng khi debug=True
    a = asyncio.create_task(block_loop())
    b = asyncio.create_task(asyncio.sleep(0.1))
    await asyncio.gather(a, b)          # b chờ a xong mới chạy

    # Sửa: I/O blocking sang thread pool, loop rảnh phục vụ task khác
    rows = await asyncio.to_thread(blocking_query, "select 1")
    print(rows)

asyncio.run(main(), debug=True)
~~~

### Chọn công cụ nào

| Việc cần làm | Công cụ đúng | Lý do |
|---|---|---|
| I/O mạng/DB trong code async | coroutine + thư viện async | chờ bằng {{await}}, không chiếm thread |
| Gọi thư viện sync từ async | {{asyncio.to_thread}}, ThreadPoolExecutor | thread nhả GIL lúc chờ I/O, loop không bị chặn |
| Job ETL sync gọi nhiều DB | ThreadPoolExecutor | đơn giản, GIL nhả khi chờ I/O |
| CPU Python thuần | ProcessPoolExecutor hoặc worker riêng | mỗi process một GIL, song song thật |
| Tính toán NumPy/Polars | để thư viện native tự chạy | phần lớn nằm ngoài GIL |

### Pitfall production
- Hàm {{async def}} **không có {{await}}** vẫn chạy đồng bộ hết trên loop.
- {{to_thread}} không tăng tốc CPU-bound Python vì vẫn chịu GIL; nặng phải sang process hoặc worker.
- Dùng chung default executor gây nghẽn hàng đợi; tạo ThreadPoolExecutor riêng có giới hạn.
- Health check treo do loop block → liveness fail, restart pod; retry bằng {{time.sleep}} biến lỗi nhỏ thành sự cố toàn API.

### Ví dụ đời thực
**An Minh Pay** (hư cấu) chạy API thanh toán FastAPI 4 worker, 250 request/giây, p50 25 ms. Cứ 5 phút p99 vọt lên 6,2 giây, 12–20 request timeout. Chạy {{-X dev}} thấy cảnh báo "Executing ... took 5.804 seconds" tại hàm báo cáo doanh thu gọi driver Oracle sync trong coroutine; {{py-spy dump}} cho thấy thread loop đứng trong {{cursor.execute}}. Sửa: báo cáo chuyển sang {{asyncio.to_thread}} với pool 2 connection riêng; route query sync gắn thread pool riêng có giới hạn. Hai tuần sau: p99 42 ms, 0 slow callback quá 0,1 giây trong 24 giờ, 0 timeout.

### Trả lời mẫu khi phỏng vấn
"GIL là khoá toàn cục của CPython, đảm bảo chỉ một thread chạy bytecode Python tại một thời điểm; nó được nhả khi thread chờ I/O hoặc chạy vào thư viện native có nhả GIL. asyncio lại càng dễ bị block: chỉ một thread chạy event loop, nên nếu coroutine gọi driver DB đồng bộ, requests hay time.sleep thì loop không chạy coroutine khác và mọi request phải chờ. Để xác nhận, tôi bật debug asyncio để log slow callback vượt ngưỡng và dùng py-spy dump lúc p99 tăng để xem thread loop đứng ở hàm sync nào. Cách sửa ưu tiên là dùng client async; nếu thư viện không hỗ trợ thì bọc lời gọi blocking bằng asyncio.to_thread và cô lập bằng thread pool riêng. Với CPU Python thuần, to_thread không giúp vì GIL vẫn cản, tôi đẩy sang process pool hoặc worker riêng; phần tính toán trong NumPy hay Polars thì để thư viện native tự chạy. Tôi luôn đo lại p99 và slow callback sau khi sửa."

> Senior tip: Bật cảnh báo slow callback ({{PYTHONASYNCIODEBUG=1}} ở staging hoặc {{python -X dev}} khi chạy test) và thêm metric độ trễ event loop; đừng chờ người dùng báo p99 tăng mới đi tìm thủ phạm.`,
    follow: [
      'Vì sao time.sleep trong coroutine vừa nhả GIL vừa chặn event loop?',
      'asyncio.to_thread khác loop.run_in_executor ở điểm nào, khi nào cần thread pool riêng?',
      'Làm sao phát hiện sớm event loop bị block trên production mà không bật debug toàn thời gian?'
    ],
    tags: ['python', 'gil', 'asyncio', 'event-loop', 'threading', 'multiprocessing', 'to-thread']
  },
  {
    id: 'python-051',
    topic: 'python',
    level: 'senior',
    q: 'Worker Python chạy 24/7 xử lý job theo lô; RSS tăng đều từ 320 MB lên 1,9 GB sau gần hai ngày rồi bị OOMKilled, dù mỗi job xử lý cùng khối lượng dữ liệu. Hãy giải thích cơ chế quản lý bộ nhớ của CPython (reference counting, cyclic GC), vì sao có dữ liệu không được giải phóng, và quy trình bạn tìm thủ phạm bằng tracemalloc/gc. Kể vài pattern rò rỉ hay gặp, kể cả bẫy mutable default.',
    a: `**Tóm tắt:** CPython giải phóng object ngay khi **reference count** về 0; **cyclic GC** chỉ dọn các vòng tham chiếu mà refcount không bao giờ về 0. Vì vậy "leak" trong Python thường là **còn tham chiếu sống** tới dữ liệu không còn dùng: cache không giới hạn, list gom lỗi giữ exception kèm traceback, callback chưa gỡ, hoặc default argument mutable tích luỹ qua các lần gọi. Điều tra bằng RSS và {{tracemalloc}} chụp snapshot hai thời điểm rồi so sánh theo dòng code; nếu traced đứng yên mà RSS vẫn tăng thì nghi buffer native hoặc fragmentation của allocator.

### Cơ chế: refcount, cyclic GC và allocator
- Mỗi object CPython có trường refcount; gán tên, đưa vào list, truyền tham số đều tăng, xoá thì giảm. Về 0 là object bị giải phóng **ngay** (deterministic), gần RAII hơn là chờ GC như Java.
- Chu trình tham chiếu (A chứa B, B chứa A) làm refcount luôn ≥ 1, nên cyclic GC phải quét định kỳ. GC có 3 thế hệ; ngưỡng mặc định {{gc.get_threshold()}} là (700, 10, 10); object sống sót được thăng lên thế hệ cũ. {{gc.collect()}} ép quét toàn bộ và trả về số object không đến được.
- Bộ nhớ giải phóng không luôn trả lại OS ngay: pymalloc và glibc giữ arena theo thread. RSS tăng có thể do fragmentation hoặc native buffer (Arrow/Polars, NumPy, C extension), không chỉ do logic giữ object.

### Tìm thủ phạm bằng tracemalloc

~~~python
import gc, tracemalloc

tracemalloc.start(25)                 # ghi 25 frame cho mỗi điểm cấp phát
gc.collect()
snap1 = tracemalloc.take_snapshot()

for _ in range(200):                  # chạy đủ nhiều batch để lộ tăng trưởng
    run_batch()

gc.collect()
snap2 = tracemalloc.take_snapshot()
cur, peak = tracemalloc.get_traced_memory()
print("traced MB", cur / 2**20, "peak MB", peak / 2**20)

for stat in snap2.compare_to(snap1, "lineno")[:5]:
    print(stat)                       # file:dòng, size tăng, số allocation tăng
    for frame in stat.traceback.format()[-3:]:
        print(frame)
~~~

Đọc kết quả: dòng nào tăng **đều theo số batch** là nghi phạm. Traced tăng gần bằng RSS thì là object Python; traced phẳng mà RSS vẫn tăng thì kiểm tra buffer native, fragmentation của allocator hoặc dùng {{gc.get_objects()}} đếm loại object đang sống. {{cProfile}}/{{py-spy}} đo CPU, không đo RAM; {{tracemalloc}} có overhead nên chỉ bật trên staging.

### Pattern rò rỉ hay gặp

| Pattern | Vì sao không được giải phóng | Cách sửa |
|---|---|---|
| Dict cache key gần như duy nhất | giữ tham chiếu mạnh mãi mãi | {{lru_cache(maxsize=...)}} hoặc TTL có giới hạn |
| Gom exception vào list | {{e.__traceback__}} giữ frame và biến local | chỉ lưu message hoặc log rồi bỏ object |
| Mutable default {{def handle(x, buf=[])}} | tạo một lần lúc {{def}}, dùng chung mọi lần gọi | {{None}} làm sentinel, tạo list trong hàm |
| Callback đăng ký không gỡ | object được register giữ tham chiếu ngược | {{weakref.ref}}, gỡ handler trong teardown |
| Module-level list append mỗi record | global sống hết đời process | gom theo batch, xoá sau khi ghi xong |

Nguồn khó thấy khác: {{functools.cache}} vốn không giới hạn, logging thêm handler trùng mỗi lần reload module, executor/thread không shutdown khi job lỗi, session ORM sống quá lâu, closure giữ DataFrame lớn chỉ để dùng một cột. Khi RSS tăng do vòng tham chiếu, đừng tắt GC để che — tìm chỗ tạo vòng và gọi {{gc.collect()}} ở ranh giới batch.

### Ví dụ đời thực
**Tân Hưng Data** (hư cấu) có 6 worker xử lý 15.000 hoá đơn/ngày, giới hạn container 2 GB. RSS tăng tuyến tính từ 320 MB lên 1,9 GB sau 38 giờ, OOMKilled 2 lần/tuần. Bật tracemalloc trên staging: sau 6 giờ traced tăng 1,35 GB, top 2 điểm là {{etl/rates.py:41}} (86%, dict {{_fx_cache}} 2,3 triệu entry, key theo số tiền thay vì theo ngày tỷ giá) và {{etl/load.py:88}} (9%, list {{failed_rows}} giữ exception có traceback). Sửa: cache theo cặp {{(currency, rate_date)}} với {{lru_cache(maxsize=4096)}} (dưới 1 MB), lỗi chỉ lưu message. RSS ổn định 390 MB suốt 14 ngày, traced còn khoảng 120 MB, 0 lần OOM.

### Trả lời mẫu khi phỏng vấn
"CPython quản lý bộ nhớ bằng reference counting nên object được giải phóng ngay khi hết tham chiếu; cyclic GC chỉ xử lý các vòng tham chiếu mà refcount không về được 0. Vì vậy rò rỉ trong Python chủ yếu là còn tham chiếu sống: cache dict không giới hạn, list gom exception giữ cả traceback và frame local, callback đăng ký mà không gỡ, hay default argument mutable tích luỹ giữa các lần gọi. Khi worker tăng RSS, tôi không đoán mà bật tracemalloc, chụp snapshot sau gc.collect trước và sau vài trăm batch, rồi so sánh theo dòng code để xem dòng nào tăng đều. Tôi cũng đối chiếu traced memory với RSS: nếu traced phẳng mà RSS vẫn tăng thì nghi buffer native như Polars hay NumPy hoặc fragmentation của allocator. Cách sửa là bọc cache bằng lru_cache có maxsize, chỉ log message thay vì giữ exception, thay default bằng None, và dùng weakref cho callback. Tôi cũng không tắt cyclic GC để che triệu chứng."

> Senior tip: Dù đã sửa leak, xử lý job theo tiến trình ngắn sống (batch rồi thoát) hoặc cảnh báo khi RSS vượt 70% limit vẫn là lưới an toàn cho các thư viện native bạn không kiểm soát được.`,
    follow: [
      'Vì sao một object nằm trong vòng tham chiếu có __del__ vẫn được dọn? PEP 442 xử lý thế nào?',
      'tracemalloc không thấy phần tăng của RSS — bạn kiểm tra native buffer và fragmentation thế nào?',
      'Khác biệt giữa tắt cyclic GC, gọi gc.collect() theo batch và gc.freeze() trước khi fork?'
    ],
    tags: ['python', 'memory', 'reference-counting', 'gc', 'tracemalloc', 'leak', 'mutable-default']
  },
  {
    id: 'python-052',
    topic: 'python',
    level: 'senior',
    q: 'Dự án ETL Python chạy giống hệt nhau trên máy dev nhưng lên CI/production lại lỗi sau một lần cài sạch: thêm một dependency mới kéo theo gói gián tiếp bị nâng major và vỡ. Là senior, bạn trình bày cách tái lập môi trường triệt để: venv, khai báo trong {{pyproject.toml}}, lock file có hash, chọn wheel đúng phiên bản Python/OS, và các bước kiểm chứng trong CI/container. Vì sao "pin phiên bản" bằng requirements.txt đơn thuần vẫn có thể trôi?',
    a: `**Tóm tắt:** Tái lập môi trường là kiểm soát **cả tập gói đã resolve**: ràng buộc ghi trong {{pyproject.toml}}, resolve một lần thành **lock file** chứa phiên bản chính xác của cả gói gián tiếp, hash và marker theo OS/Python; dev, CI và image production đều cài từ đúng lock ở chế độ không tự cập nhật ({{uv sync --frozen}} hoặc {{pip install --require-hashes}}). Ngoài gói Python còn phải ghim phiên bản Python, base image theo digest, wheel đúng ABI/nền tảng và thư viện hệ thống. {{requirements.txt}} chỉ ghi gói trực tiếp, {{pip freeze}} chỉ chụp một máy nên gói gián tiếp vẫn trôi.

### Vì sao requirements.txt đơn thuần bị trôi
- Dòng kiểu {{polars>=1.0}} để pip resolver (bản mới từ 20.3) tự chọn bản mới nhất cho **cả cây phụ thuộc**; hôm nay và 3 tháng sau cho kết quả khác nhau.
- {{pip freeze}} chụp môi trường đang có (gồm gói dev, {{pywin32}} chỉ chạy Windows) nên có thể không cài được trên Linux, lại không có hash để phát hiện gói bị thay thế.
- {{~=1.4.2}} cho phép tới dưới 1.5; {{==}} chỉ ghim một bản nhưng ghim top-level thì gói gián tiếp vẫn trôi.
- Wheel gắn CPython/ABI/OS ({{cp310-cp310-manylinux_2_17_x86_64}}); Alpine (musl) không cài được wheel manylinux (glibc), và lock đúng trên Windows chưa chắc có wheel Linux.

~~~flow
title: Chuỗi tái lập từ khai báo tới production
dir: TB
dev[pyproject.toml + ràng buộc] -> lock[Lock file có hash và marker]
lock -> sync[Cài frozen từ lock]
sync -> ci[CI: lock check, mypy, pytest]
lock -> img[Image pin digest Python]
lock -> off[Wheel bundle cho OS đích]
ci -> prod[Triển khai]
img -> prod
off -> prod
~~~

### Quy trình cụ thể

~~~bash
# uv: sinh lock, cài đúng lock, CI kiểm tra lock khớp pyproject
uv lock
uv sync --frozen
uv lock --check

# Phương án pip-tools, cài kèm hash để chặn gói bị thay thế
pip-compile --generate-hashes requirements.in -o requirements.txt
pip install --require-hashes -r requirements.txt

# Tải wheel cho server Linux không internet
pip download -r requirements.txt --only-binary=:all: --platform manylinux2014_x86_64 --python-version 3.10 --implementation cp -d wheelhouse
~~~

Trong {{pyproject.toml}}: {{requires-python = ">=3.10,<3.11"}}, {{dependencies}} ràng buộc rộng; nhóm dev ở {{[dependency-groups]}}.

- **Dev/CI** cài cùng lệnh từ lock, cùng {{requires-python}}; CI chạy ma trận 3.10/3.11 và cache gói theo hash lock.
- **Docker**: ghim base image theo tag và digest ({{python:3.10.14-slim-bookworm@sha256:...}}), cài từ lock bằng {{--require-hashes}} hoặc {{uv sync --frozen --no-dev}}; libpq và Oracle Instant Client cũng cố định.
- **Thư viện nội bộ** gắn {{py.typed}}, ràng buộc rộng trong {{dependencies}}; **ứng dụng** lock kín toàn bộ cây và chạy {{pip-audit}} trên lock trong CI.

| Mức ghim | Tái lập | Dùng cho |
|---|---|---|
| Range {{>=x,<y}} | cần lock đi kèm | ứng dụng, thư viện |
| Pin exact top-level | gói gián tiếp vẫn trôi | script nhỏ |
| Lock + hash, cài frozen | cao, ổn định | production |

### Pitfall production
- CI chỉ cài frozen/locked và fail nếu lock lệch; đừng chạy {{uv add}} hay {{pip install -U}} trong CI.
- Lock không ghim Python patch hay base image: {{python:3.10-slim}} trôi patch vẫn có thể đổi hành vi.
- Không có lock và hash thì không phát hiện gói bị publish đè; bật {{--require-hashes}} và audit trong CI.

### Ví dụ đời thực
**Phú Long Retail** (hư cấu) có 6 service ETL Python 3.10. Một dev thêm thư viện dự báo vào {{requirements.txt}} với dòng {{numpy>=1.24}}; venv local đã có numpy 1.26.4 nên test xanh, nhưng CI cài sạch kéo numpy 2.0.1 và một gói native build cho numpy 1.x lỗi ngay khi import ("compiled using NumPy 1.x cannot be run in NumPy 2.0.1"). Deploy bị chặn, tốn 3 giờ điều tra. Đội chuyển sang {{pyproject.toml}} + {{uv.lock}} (74 gói, có hash), CI chạy {{uv lock --check}} và {{uv sync --frozen}}, bundle offline Linux tạo bằng {{pip download --only-binary=:all: --platform manylinux2014_x86_64 --python-version 3.10}} để phát hiện sớm gói thiếu wheel. 14 tháng sau: 0 sự cố lệch môi trường, thời gian cài image từ 3 phút 10 giây xuống 45 giây.

### Trả lời mẫu khi phỏng vấn
"Tôi tách hai thứ: ràng buộc và kết quả resolve. Ràng buộc nằm trong pyproject.toml, kết quả resolve nằm trong lock file ghi chính xác phiên bản của mọi gói gián tiếp kèm hash và marker theo OS, Python. Mọi môi trường dev, CI và image production đều cài từ cùng lock ở chế độ không tự cập nhật, như uv sync --frozen hoặc pip install --require-hashes; CI kiểm tra thêm lock có khớp pyproject không. Ngoài gói Python tôi ghim phiên bản Python và base image theo digest, vì lock không khóa được libpq hay Oracle Instant Client hay patch của Python. Wheel phải khớp ABI và nền tảng: manylinux cho glibc, musllinux cho Alpine, nên khi đóng gói offline tôi dùng pip download với platform và python-version của máy đích ngay trong CI để phát hiện thiếu wheel sớm. requirements.txt chỉ ghi top-level hoặc pip freeze một máy thì gói gián tiếp vẫn trôi ở lần cài sạch."

> Senior tip: Hãy cài thử từ lock lên venv hoàn toàn mới trong CI (không dùng cache cũ) ít nhất mỗi ngày; lỗi "chạy trên máy tôi" gần như luôn nằm ở trạng thái cũ mà venv local che mất.`,
    follow: [
      'uv sync --frozen khác uv sync --locked và uv lock --check thế nào?',
      'Vì sao pip freeze từ máy Windows thường không dùng được để dựng image Linux?',
      'Bạn xử lý gói chỉ có source distribution, không có wheel manylinux, thế nào?'
    ],
    tags: ['python', 'reproducibility', 'venv', 'pyproject', 'lockfile', 'pinning', 'wheel', 'supply-chain']
  },
  {
    id: 'python-053',
    topic: 'python',
    level: 'lead',
    q: 'Bạn là tech lead của nhóm 8 dev phụ trách repo Python khoảng 140.000 dòng (ETL Oracle và vài dịch vụ FastAPI): test chạy CI 27 phút, khoảng 10% lần chạy flaky, lỗi kiểu dữ liệu chỉ nổ trên production, ai cũng ngại sửa code cũ. Bạn đặt chiến lược typing và pytest cho cả nhóm thế nào: lộ trình áp mypy, chọn Protocol/TypedDict/generics ra sao, tổ chức fixture/parametrize/monkeypatch để test nhanh và không flaky, và đo hiệu quả bằng chỉ số gì?',
    a: `**Tóm tắt:** Lộ trình là **ratchet**: bật mypy **strict cho code mới**, nâng dần package cũ theo lịch, mỗi ignore kèm mã lỗi và ticket; validate dữ liệu ở biên (API, file, DB) rồi bên trong tin vào type checker. Với pytest, tách unit test chạy mỗi PR khỏi integration test Oracle chạy nightly; fixture mặc định function-scope, session-scope chỉ cho tài nguyên bất biến; parametrize mô tả ma trận case. Đo bằng thời gian CI, tỉ lệ flaky, lỗi type lọt và thời gian review.

### Typing: từ "chú thích" thành hợp đồng
- Annotation Python **không kiểm tra lúc chạy**, chỉ mypy/pyright đọc tĩnh; dữ liệu ngoài (JSON, CSV, dòng Oracle) phải validate runtime (Pydantic v2 hoặc hàm kiểm tra).
- {{Protocol}} cho hợp đồng theo hình dạng, dễ fake; {{ABC}} khi cần kế thừa danh nghĩa; {{TypedDict}} cho dict cố định (không validate runtime); {{dataclass(frozen=True)}} cho bản ghi; {{Literal}}, {{TypeVar}}, {{ParamSpec}}, {{TypeGuard}} cho tập hữu hạn, generic, decorator và hàm kiểm tra kiểu.
- Python 3.10 có {{X | Y}}, {{ParamSpec}}, {{TypeGuard}}; {{Self}}, {{NotRequired}} cần 3.11 nên dùng {{typing_extensions}}. {{from __future__ import annotations}} giúp tham chiếu vòng, nhưng FastAPI/Pydantic resolve lúc chạy nên tên phải import được.
- Lộ trình trong {{pyproject.toml}}: strict cho package mới, override {{ignore_errors}} cho legacy, bật {{warn_unused_ignores}}, cấm {{# type: ignore}} không mã lỗi, gắn {{py.typed}} cho thư viện nội bộ. Đừng bật {{disallow_untyped_defs}} cho cả repo cũ: hàng nghìn lỗi khiến dev bỏ qua cảnh báo.

### Pytest: nhanh, cô lập, ít flaky
- **Fixture**: mặc định {{function}} để mỗi test sạch; {{scope="session"}} chỉ cho hạ tầng đắt, bất biến (schema Oracle, connection factory), không để test sửa dữ liệu dùng chung. Dùng {{yield}} để teardown luôn chạy; fixture factory trả về hàm tạo case, {{tmp_path}} riêng từng test nên {{-n auto}} (pytest-xdist) an toàn.
- **parametrize**: đặt {{ids}} đọc được, dùng {{pytest.param(..., marks=pytest.mark.xfail(reason=...))}} cho case đã biết lỗi; tránh nhân chéo nhiều parametrize thành hàng trăm case.
- **monkeypatch**: tự hoàn nguyên sau mỗi test; patch **nơi tên được dùng** ({{"etl.loader.query"}}), vì {{from ... import query}} giữ tham chiếu cũ; với thời gian nên inject {{clock}} thay vì patch {{datetime.now}}.

~~~python
import pytest

@pytest.fixture
def make_row():
    def _make(**overrides):
        row = {"sku": "A1", "qty": 10}
        row.update(overrides)
        return row
    return _make            # factory cho từng case

@pytest.mark.parametrize("qty,expected", [
    pytest.param(0, 0, id="zero-qty"),
    pytest.param(-3, 0, id="negative-clamped"),
])
def test_net_qty(make_row, qty, expected):
    assert net_qty(make_row(qty=qty)) == expected

def test_loader_uses_fake(monkeypatch):
    calls = []
    monkeypatch.setattr("etl.loader.query", lambda sql: calls.append(sql) or [])
    assert load_pending() == [] and calls and "STOCK_MOVE" in calls[0]
~~~

- **Tách cờ, flaky, coverage**: unit test chạy PR với {{-m "not integration"}}; integration Oracle chạy nightly, mỗi worker một schema hoặc transaction riêng. Không retry che flaky: ghi nhận qua JUnit, gắn chủ sở hữu, quarantine có ticket; hay gặp là state dùng chung, {{sleep}} chờ thật, mạng thật. Coverage dùng {{--cov-branch}}, ưu tiên phần thay đổi thay vì 100% repo.

### Ví dụ đời thực
**Cửu Long Logistics** (hư cấu) có 8 dev, 140.000 dòng Python, 1.150 test, CI 27 phút, 10% lần chạy flaky. Nguyên nhân: 23 fixture module/session chia sẻ DataFrame bị test sửa; 11 test ngủ chờ thread; nhiều test dùng {{unittest.mock.patch}} decorator rò trạng thái khi lỗi. Hai quý sau: mypy strict cho 4 package mới, trả nợ legacy theo 6 đợt (1.200 lỗi về 0), thay mock bằng Protocol và fake, chuyển 120 integration test sang nightly, sửa fixture sang function-scope/factory, bật xdist 4 worker. Kết quả: CI 7 phút 40 giây, flaky 0,6%, lỗi type production còn 2 sự cố/năm, review PR từ 9 giờ xuống 4 giờ.

### Trả lời mẫu khi phỏng vấn
"Tôi tiếp cận theo lộ trình chứ không big bang. Với typing, tôi bật mypy strict cho code mới trước, code cũ nâng dần theo package, mỗi ignore ghi mã lỗi và ticket, thư viện chung gắn py.typed. Tôi chọn Protocol cho hợp đồng theo hình dạng, TypedDict cho payload dạng dict, TypeVar và ParamSpec cho generic và decorator; annotation không kiểm tra lúc chạy nên phải validate ở biên bằng Pydantic hoặc hàm kiểm tra. Với pytest, mặc định fixture function-scope, chỉ session-scope cho hạ tầng bất biến; dùng fixture factory và tmp_path để test độc lập, parametrize có id rõ ràng, monkeypatch phải patch đúng nơi tên được dùng. Tôi tách unit test chạy mỗi PR khỏi integration test Oracle chạy theo lịch, không dùng retry che flaky mà quarantine có chủ sở hữu. Chỉ số theo dõi là thời gian CI, tỉ lệ flaky, lỗi type lọt production và thời gian review."

> Senior tip: Đừng biến coverage hay số test thành KPI thi đua — dev sẽ viết test gọi hàm cho có. Hãy theo dõi **chất lượng tín hiệu**: tỉ lệ flaky, thời gian CI, và số lỗi lọt qua mà lẽ ra test hoặc mypy phải bắt; mỗi lỗi lọt là một test hồi quy mới.`,
    follow: [
      'Vì sao annotation không chặn được lỗi lúc chạy và bạn validate ở biên thế nào?',
      'Fixture scope session và module gây flaky ra sao? Cách cô lập khi bật pytest-xdist?',
      'Làm sao áp mypy strict cho repo legacy mà không làm dev bỏ qua cảnh báo?'
    ],
    tags: ['python', 'typing', 'mypy', 'pytest', 'fixtures', 'parametrize', 'monkeypatch', 'lead']
  }
);
