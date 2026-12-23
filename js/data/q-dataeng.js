/* Topic dataeng — migrate Oracle SQL/PL-SQL sang Python (Polars), Hadoop/HDFS/Hive/Spark trên cloud, Parquet, đối soát dữ liệu, dùng AI khi migrate. Format: AGENTS.md mục 4–6. */
(window.QUESTIONS = window.QUESTIONS || []).push(
  {
    id: 'dataeng-001',
    topic: 'dataeng',
    level: 'senior',
    q: 'Bạn nhận dự án migrate khoảng 300 câu SQL và package PL/SQL của hệ thống chuỗi cung ứng trên Oracle sang Python 3.10 + Polars. Bạn lập kế hoạch thế nào: kiểm kê, phân loại độ khó, thứ tự làm và tiêu chí "xong" của từng đối tượng?',
    a: `**Tóm tắt:** Không bắt đầu bằng việc viết code. Trước hết **kiểm kê tự động** từ data dictionary của Oracle (ALL_SOURCE, ALL_DEPENDENCIES, scheduler job, V$SQL), sau đó **phân loại theo độ khó và giá trị**, sắp thứ tự theo **đồ thị phụ thuộc** và làm pilot với nhóm dễ nhưng có giá trị. Mỗi đối tượng chỉ được coi là xong khi có **Definition of Done đo được**: đối soát khớp dữ liệu nhiều kỳ liên tiếp, đạt SLA thời gian chạy, có test và runbook.

### Bước 1: kiểm kê bằng truy vấn, không bằng Excel tay
Danh sách do con người kê luôn thiếu: job chạy đêm, view gọi function, trigger ẩn. Data dictionary là nguồn sự thật:

~~~sql
-- Số dòng code theo đối tượng PL/SQL
SELECT type, name, COUNT(*) AS loc
FROM   all_source
WHERE  owner = 'SCM_APP'
GROUP  BY type, name
ORDER  BY loc DESC;

-- Ai phụ thuộc vào ai (để sắp thứ tự migrate)
SELECT name, type, referenced_name, referenced_type
FROM   all_dependencies
WHERE  owner = 'SCM_APP' AND referenced_owner = 'SCM_APP';
~~~

Bổ sung thêm: DBA_SCHEDULER_JOBS (job nào gọi gì, lịch chạy), V$SQL/AWR (câu nào chạy nhiều, tốn bao lâu) và danh sách báo cáo thực sự còn người dùng. Thường có 20–30% đối tượng là **code chết**, không cần migrate. Xoá được chúng là thắng nhanh nhất.

### Bước 2: phân loại độ khó
| Nhóm | Đặc điểm | Cách chuyển | Rủi ro |
|---|---|---|---|
| A | SELECT thuần, JOIN, GROUP BY | Polars expression gần 1-1 | Thấp |
| B | Analytic function, CONNECT BY, MERGE, PIVOT | Window, join lặp, logic upsert | Trung bình |
| C | PL/SQL cursor loop, BULK COLLECT, exception theo dòng | Viết lại set-based | Cao |
| D | Side effect: DB link, UTL_FILE, gửi mail, autonomous transaction | Thiết kế lại, có khi giữ trên Oracle | Rất cao |

Chấm thêm **giá trị** (bao nhiêu người dùng, có ảnh hưởng tiền/kho không) để có ma trận 2 chiều.

### Bước 3: thứ tự theo đồ thị phụ thuộc
Đối tượng nền (view, function dùng chung) phải chuyển trước. Thư viện chuẩn có sẵn topological sort, không cần tự viết:

~~~text
import graphlib
import polars as pl

deps = pl.read_csv("all_dependencies.csv")      # xuất từ query ở trên
ts = graphlib.TopologicalSorter()
for name, ref in deps.select("NAME", "REFERENCED_NAME").iter_rows():
    ts.add(name, ref)                           # name cần ref -> ref làm trước
order = list(ts.static_order())                 # CycleError nếu có vòng
print(order[:20])                               # 20 đối tượng nên làm trước
~~~

Gặp vòng phụ thuộc (package A gọi B, B gọi A) thì gom thành một khối và migrate cùng nhau.

### Bước 4: Definition of Done
- Đối soát count, sum và diff từng dòng khớp 100% (hoặc sai lệch đã được nghiệp vụ ký chấp nhận) trong **3 kỳ chạy liên tiếp**.
- Thời gian chạy không vượt SLA cũ, bộ nhớ đỉnh dưới ngưỡng máy chạy.
- Có unit test trên dữ liệu mẫu, code review và runbook (chạy lại, backfill).
- Đã ghi lại quyết định khi hành vi khác Oracle (NULL, làm tròn, sắp xếp).

### Ví dụ đời thực
Công ty hư cấu **Minh Phát Distribution** có 340 đối tượng. Kiểm kê tự động phát hiện 92 đối tượng không chạy trong 180 ngày qua (theo AWR và log job), nên đã loại bỏ. Còn lại 248: 120 nhóm A, 70 nhóm B, 46 nhóm C, 12 nhóm D. Pilot gồm 15 báo cáo nhóm A về tồn kho trong 2 tuần, đo được tốc độ 4 đối tượng/người/tuần với nhóm A và 1 với nhóm C. Từ số liệu đó họ lập kế hoạch 5 người trong 16 tuần thay vì ước lượng cảm tính 6 tháng; dự án xong ở tuần 17.

### Trả lời mẫu khi phỏng vấn
"Việc đầu tiên tôi làm là kiểm kê tự động thay vì tin danh sách viết tay. Tôi query ALL_SOURCE để đếm dòng code, ALL_DEPENDENCIES để biết phụ thuộc, scheduler job để biết lịch chạy, và AWR hoặc V$SQL để biết câu nào còn được dùng. Thường có khoảng một phần tư là code chết, loại được sớm thì đỡ rất nhiều công. Sau đó tôi phân loại thành bốn nhóm: SELECT thuần, SQL có analytic hay CONNECT BY, PL/SQL xử lý theo dòng, và loại có side effect như DB link hay ghi file. Kết hợp với giá trị nghiệp vụ, tôi có ma trận ưu tiên. Thứ tự làm thì theo topological sort trên đồ thị phụ thuộc, view và function dùng chung làm trước. Tôi chạy pilot hai tuần với nhóm dễ để đo năng suất thật, rồi mới chốt timeline. Một đối tượng chỉ được coi là xong khi đối soát khớp ba kỳ liên tiếp, đạt SLA thời gian, có test, runbook, và các khác biệt hành vi so với Oracle đã được ghi lại và nghiệp vụ đồng ý."

> Senior tip: Đưa báo cáo tiến độ theo **số đối tượng đã đối soát khớp**, không theo số đối tượng đã viết code. Viết xong 80% nhưng đối soát mới khớp 30% là tình trạng rất hay gặp, và chỉ con số thứ hai mới có ý nghĩa với quản lý.`,
    follow: [
      'Bạn xử lý thế nào với nhóm D (DB link, UTL_FILE, autonomous transaction): migrate hay giữ lại trên Oracle?',
      'Nếu đồ thị phụ thuộc có vòng giữa hai package lớn, bạn cắt vòng ra sao?',
      'Làm sao chứng minh một đối tượng là code chết trước khi xoá?'
    ],
    tags: ['migration', 'oracle', 'plsql', 'planning', 'dependency-graph']
  },
  {
    id: 'dataeng-002',
    topic: 'dataeng',
    level: 'senior',
    q: 'Một package PL/SQL tính đề xuất đặt hàng bổ sung dùng cursor loop, BULK COLLECT LIMIT, FORALL và EXCEPTION theo từng dòng. Bạn chuyển nó sang Python + Polars theo hướng set-based thế nào? Cho ví dụ trước và sau.',
    a: `**Tóm tắt:** PL/SQL kiểu cursor loop là tư duy **từng dòng** (row-by-row). Dịch máy móc sang vòng for trong Python sẽ chậm hơn cả Oracle. Cách đúng là đọc logic nghiệp vụ, rồi viết lại thành **phép biến đổi trên cả tập**: join, with_columns với pl.when, filter. Lỗi theo dòng chuyển thành **tách DataFrame dòng hỏng** (reject) thay vì bắt exception. Ghi ngược Oracle thì dùng executemany với batcherrors.

### Trước: PL/SQL xử lý từng dòng
~~~sql
CREATE OR REPLACE PACKAGE BODY pkg_reorder AS
  PROCEDURE run IS
    CURSOR c IS SELECT sku_id, wh_id, on_hand, min_qty, max_qty FROM inventory;
    TYPE t_tab IS TABLE OF c%ROWTYPE;
    l_rows t_tab;
  BEGIN
    OPEN c;
    LOOP
      FETCH c BULK COLLECT INTO l_rows LIMIT 1000;
      EXIT WHEN l_rows.COUNT = 0;
      FOR i IN 1 .. l_rows.COUNT LOOP
        BEGIN
          IF l_rows(i).on_hand < l_rows(i).min_qty THEN
            INSERT INTO reorder_suggest
            VALUES (l_rows(i).sku_id, l_rows(i).wh_id,
                    l_rows(i).max_qty - l_rows(i).on_hand);
          END IF;
        EXCEPTION WHEN OTHERS THEN
          log_error(l_rows(i).sku_id, SQLERRM);
        END;
      END LOOP;
      COMMIT;
    END LOOP;
    CLOSE c;
  END;
END;
~~~

### Sau: Polars set-based
~~~text
import polars as pl

def build_reorder(inv: pl.DataFrame) -> tuple[pl.DataFrame, pl.DataFrame]:
    # Dòng hỏng thay cho EXCEPTION WHEN OTHERS: tách riêng, không chặn cả lô
    bad = inv.filter(pl.col("MIN_QTY").is_null() | (pl.col("MAX_QTY") < pl.col("MIN_QTY")))
    good = inv.join(bad.select("SKU_ID", "WH_ID"), on=["SKU_ID", "WH_ID"], how="anti")
    suggest = (
        good.filter(pl.col("ON_HAND") < pl.col("MIN_QTY"))
            .with_columns((pl.col("MAX_QTY") - pl.col("ON_HAND")).alias("ORDER_QTY"))
            .select("SKU_ID", "WH_ID", "ORDER_QTY")
    )
    return suggest, bad.with_columns(pl.lit("min/max không hợp lệ").alias("REASON"))

# Ghi ngược Oracle: một lần executemany, lỗi từng dòng được gom lại
# cur.executemany("insert into reorder_suggest values (:1, :2, :3)",
#                 suggest.rows(), batcherrors=True)
# for err in cur.getbatcherrors(): log(err.offset, err.message)
~~~

### Vì sao set-based nhanh hơn
- Vòng for trong Python tốn khoảng vài trăm nano giây đến micro giây cho mỗi dòng (bytecode, object boxing). Expression Polars chạy bằng Rust trên cột Arrow, vector hoá và đa luồng.
- BULK COLLECT LIMIT tồn tại để giảm context switch giữa SQL engine và PL/SQL engine. Trong Polars không còn ranh giới đó vì toàn bộ tập đã nằm trong bộ nhớ cột (hoặc được scan theo lô ở chế độ lazy).

### Bảng ánh xạ khái niệm
| PL/SQL | Python + Polars |
|---|---|
| Cursor loop, IF theo dòng | filter, pl.when().then().otherwise() |
| BULK COLLECT LIMIT n | cursor.fetchmany(n) hoặc scan lazy |
| FORALL ... SAVE EXCEPTIONS | executemany(..., batcherrors=True) |
| Biến trạng thái trong package | Tham số hàm, dataclass cấu hình (tránh global) |
| COMMIT mỗi lô | Một transaction cho cả lần ghi, hoặc ghi staging rồi swap |
| Lookup SELECT INTO trong loop | join một lần (tránh N+1) |

### Pitfall khi chuyển
- SELECT INTO trong loop thường ném NO_DATA_FOUND và code gán giá trị mặc định. Khi đổi sang join phải dùng how="left" rồi fill_null đúng giá trị mặc định đó, nếu không sẽ âm thầm mất dòng.
- COMMIT giữa chừng trong PL/SQL nghĩa là chạy lỗi giữa chừng vẫn để lại một nửa dữ liệu. Bản Python nên idempotent: xoá theo khoá lô rồi ghi lại.

### Ví dụ đời thực
Ở công ty hư cấu **Hưng Thịnh Retail**, package tính đề xuất mua cho 1,8 triệu cặp SKU-kho chạy 42 phút. Bản dịch đầu tiên là vòng for gọi từng dòng chạy 70 phút. Viết lại set-based: đọc 1,8 triệu dòng bằng fetchmany 50.000 dòng mỗi lần mất 95 giây, transform 4 giây, executemany 120.000 dòng đề xuất mất 20 giây. Tổng khoảng 2 phút. Bảng reject lộ ra 3.400 SKU có min lớn hơn max mà PL/SQL cũ nuốt lỗi suốt hai năm.

### Trả lời mẫu khi phỏng vấn
"Tôi không dịch từng dòng code PL/SQL. Tôi đọc để hiểu quy tắc nghiệp vụ, ví dụ tồn dưới mức min thì đề xuất đặt đến mức max, rồi viết lại thành phép biến đổi trên cả tập. Cursor loop với IF trở thành filter và with_columns dùng pl.when. Các câu SELECT INTO bên trong loop trở thành một lần join, điều này bỏ được kiểu N+1 query. Exception theo dòng thì tôi đổi thành tách một DataFrame reject có cột lý do, để đếm và báo cáo được, thay vì nuốt lỗi. Khi ghi ngược Oracle tôi dùng executemany của python-oracledb với batcherrors bằng True, tương đương FORALL SAVE EXCEPTIONS. Tôi cũng bỏ COMMIT giữa chừng, thiết kế để chạy lại an toàn bằng cách xoá theo khoá lô rồi ghi lại. Cuối cùng tôi đối soát output với bản PL/SQL trên cùng snapshot dữ liệu. Thực tế làm vậy thường nhanh hơn nhiều lần và còn phát hiện những lỗi dữ liệu mà code cũ che đi."

> Senior tip: Trước khi viết lại, chạy bản PL/SQL cũ trên một snapshot cố định và lưu output làm **golden dataset**. Mọi phiên bản Python đều phải khớp golden dataset này, kể cả khi bạn tối ưu lại lần thứ ba.`,
    follow: [
      'Nếu tính toán dòng sau phụ thuộc kết quả dòng trước (phân bổ tồn kho FIFO), bạn viết set-based thế nào?',
      'executemany với batcherrors khác gì so với ghi Parquet rồi để Oracle đọc qua external table?',
      'Biến trạng thái trong package (package state) gây ra bug gì khi chuyển sang Python chạy song song?'
    ],
    tags: ['plsql', 'polars', 'set-based', 'bulk-collect', 'python-oracledb']
  },
  {
    id: 'dataeng-003',
    topic: 'dataeng',
    level: 'senior',
    q: 'Sau khi chuyển báo cáo xuất nhập kho từ Oracle sang Polars, bạn chứng minh hai bên ra cùng kết quả thế nào? Trình bày cách đối soát (count, sum, checksum theo partition, diff từng dòng) và cách xử lý khác biệt NULL, làm tròn số, timezone, collation.',
    a: `**Tóm tắt:** Đối soát theo **tầng từ thô đến mịn**: count và sum theo partition (ngày, kho) để khoanh vùng nhanh, rồi mới diff từng dòng ở những partition lệch. Trước khi so phải **chuẩn hoá** hai phía theo cùng quy tắc: chuỗi rỗng và NULL, số thập phân làm tròn cố định, thời gian đưa về cùng timezone, chuỗi đã trim và cùng cách so sánh hoa thường. Nếu không, bạn sẽ chìm trong hàng nghìn "khác biệt giả".

### Tầng 1: tổng hợp theo partition
Chạy cùng một truy vấn tổng hợp trên Oracle và trên output Polars, nhóm theo ngày và kho:

~~~sql
SELECT TRUNC(movement_date) AS d, warehouse_id,
       COUNT(*) AS n, SUM(qty) AS sum_qty,
       SUM(ROUND(amount, 2)) AS sum_amt
FROM   stock_movements
WHERE  movement_date >= DATE '2026-11-01'
GROUP  BY TRUNC(movement_date), warehouse_id;
~~~

Không dùng ORA_HASH để so với hash bên Python vì hai hàm băm khác nhau. Hãy so **tổng của giá trị đã chuẩn hoá**, hoặc kéo cả hai bên về Python và băm bằng cùng một hàm.

### Tầng 2: diff từng dòng ở partition lệch
~~~text
import polars as pl

KEY = ["MOVE_ID"]
def normalize(df: pl.DataFrame) -> pl.DataFrame:
    return df.with_columns(
        pl.when(pl.col("NOTE").str.strip_chars() == "").then(None)
          .otherwise(pl.col("NOTE").str.strip_chars()).alias("NOTE"),  # Oracle: '' là NULL
        pl.col("AMOUNT").round(2),                                # tránh lệch float
        pl.col("MOVED_AT").dt.convert_time_zone("Asia/Ho_Chi_Minh"),
        pl.col("SKU_CODE").str.to_uppercase(),
    )

def diff(old: pl.DataFrame, new: pl.DataFrame) -> dict:
    o, n = normalize(old), normalize(new)
    only_old = o.join(n, on=KEY, how="anti")                     # mất dòng
    only_new = n.join(o, on=KEY, how="anti")                     # thừa dòng
    both = o.join(n, on=KEY, how="inner", suffix="_new")
    cols = [c for c in o.columns if c not in KEY]
    changed = both.filter(pl.any_horizontal(
        [pl.col(c).ne_missing(pl.col(c + "_new")) for c in cols]))  # NULL = NULL
    return {"only_old": only_old, "only_new": only_new, "changed": changed}
~~~

Điểm quan trọng: dùng ne_missing để NULL so với NULL được coi là bằng nhau; toán tử != thông thường trả về NULL và dòng đó bị filter bỏ qua, làm bạn tưởng là khớp. Cột MOVED_AT trong ví dụ giả định đã là datetime có timezone; nếu là naive thì phải replace_time_zone theo timezone gốc trước.

### Các nguồn khác biệt hay gặp
| Nguồn | Oracle | Python/Polars | Cách xử lý |
|---|---|---|---|
| Chuỗi rỗng | '' chính là NULL | "" khác None | Chuẩn hoá "" thành None |
| Số | NUMBER thập phân chính xác | Float64 nếu không khai báo | Decimal hoặc round cố định trước khi so |
| DATE | Có cả giờ phút giây | date hoặc datetime | TRUNC rõ ràng ở cả hai phía |
| Timezone | Theo session hoặc DB timezone | naive hoặc có tz | Đưa về một timezone, ghi rõ trong spec |
| Collation | NLS_SORT, NLS_COMP | So sánh byte | Không so thứ tự dòng, so theo khoá |
| Làm tròn | ROUND half away from zero | Có thể khác ở số .5 | Kiểm tra riêng các giá trị kết thúc bằng 5 |

### Ví dụ đời thực
Ở công ty hư cấu **Phúc An Logistics**, lần đối soát đầu cho tháng 11 báo 48.211 dòng lệch trên 9,6 triệu dòng. Phân tích nhóm: 41.000 dòng do NOTE rỗng và NULL, 6.900 dòng do AMOUNT lệch 0,01 vì Float64, 300 dòng do giờ lệch 7 tiếng (Oracle lưu giờ địa phương, Python đọc thành UTC). Sau khi chuẩn hoá chỉ còn 11 dòng, và đây là bug thật: join thiếu điều kiện theo kho làm trùng dòng của SKU có ở 2 kho. Sửa xong, 3 kỳ liên tiếp khớp 100%.

### Trả lời mẫu khi phỏng vấn
"Tôi đối soát theo tầng. Đầu tiên so count, sum số lượng và sum tiền theo ngày và kho ở cả hai phía. Bước này rẻ và khoanh vùng được partition lệch. Sau đó chỉ ở những partition lệch tôi mới diff từng dòng: anti join hai chiều để tìm dòng mất và dòng thừa, inner join theo khoá rồi so từng cột để tìm dòng thay đổi. Điểm hay bị bỏ qua là phải chuẩn hoá trước khi so. Oracle coi chuỗi rỗng là NULL, NUMBER là thập phân chính xác còn Python mặc định float, DATE của Oracle có cả giờ, rồi timezone của session. Tôi viết một hàm normalize dùng chung cho cả hai phía. Khi so cột tôi dùng phép so sánh coi NULL bằng NULL, vì so sánh thường trả NULL và dòng lệch bị bỏ sót. Kết quả đối soát tôi lưu thành bảng có phân loại nguyên nhân, để nghiệp vụ duyệt những khác biệt được chấp nhận. Bug thật thường nằm trong vài chục dòng cuối cùng sau khi đã lọc hết khác biệt giả."

> Senior tip: Đối soát phải chạy **trên cùng một snapshot**: dùng flashback query AS OF SCN hoặc chốt dữ liệu vào bảng tạm trước khi chạy cả hai phía. So hai lần đọc cách nhau 10 phút trên bảng đang có giao dịch chỉ sinh ra nhiễu.`,
    follow: [
      'Với bảng 2 tỷ dòng, bạn đối soát từng dòng thế nào mà không kéo hết về một máy?',
      'Bạn chứng minh hai bên dùng cùng snapshot dữ liệu ra sao khi Oracle vẫn đang nhận giao dịch?',
      'Khi nghiệp vụ chấp nhận sai lệch làm tròn, bạn ghi nhận và kiểm soát nó thế nào để không che bug thật?'
    ],
    tags: ['reconciliation', 'data-quality', 'polars', 'oracle', 'null']
  },
  {
    id: 'dataeng-004',
    topic: 'dataeng',
    level: 'mid',
    q: 'Bạn là dev Java chuyển sang làm data. Giải thích Hadoop ở mức đủ dùng: HDFS (block, replication), YARN, Hive (bảng external, partition), file Parquet và ORC. Vì sao pipeline Polars của bạn nên đọc và ghi Parquet?',
    a: `**Tóm tắt:** **HDFS** chia file thành block lớn (mặc định 128 MB), mỗi block nhân bản 3 bản trên các DataNode khác nhau; NameNode giữ metadata trong RAM. **YARN** cấp tài nguyên (container CPU/RAM) cho job. **Hive** là lớp bảng SQL trên file: metastore lưu schema và vị trí, bảng **external** chỉ trỏ tới thư mục, **partition** là các thư mục con như dt=2026-12-01. **Parquet/ORC** là định dạng cột có thống kê theo khối, cho phép chỉ đọc cột và khối cần. Polars đọc Parquet gốc với projection và predicate pushdown nên Parquet là lựa chọn mặc định.

### HDFS: vì sao block lớn và nhân bản 3
- Block 128 MB (cấu hình dfs.blocksize) giúp đọc tuần tự dài và giữ số object ít, vì **NameNode giữ mọi file và block trong RAM**. Kinh nghiệm thường dùng là khoảng 150 byte mỗi object, nên hàng trăm triệu file nhỏ sẽ làm NameNode cạn bộ nhớ (small files problem).
- Replication 3 (dfs.replication): mặc định một bản trên node ghi, hai bản trên một rack khác. Mất một node hay cả một rack vẫn còn dữ liệu.
- File HDFS là **write-once, append**: không sửa giữa file. Vì vậy "update" trong data lake thường là ghi lại cả partition.

### YARN
ResourceManager nhận job, NodeManager trên mỗi máy chạy container. Spark, Hive on Tez hay MapReduce đều xin container từ YARN. Với dev, điều cần biết là job bị kill do vượt memory của container thường không phải lỗi code mà do cấu hình executor memory và overhead.

### Hive: external table và partition
~~~sql
CREATE EXTERNAL TABLE scm.stock_movements (
  move_id BIGINT, sku_id STRING, warehouse_id STRING, qty INT, amount DECIMAL(18,2)
)
PARTITIONED BY (dt STRING)
STORED AS PARQUET
LOCATION '/data/scm/stock_movements';

-- Đăng ký partition mới sau khi pipeline ghi thư mục dt=2026-12-01
ALTER TABLE scm.stock_movements ADD IF NOT EXISTS PARTITION (dt='2026-12-01');
-- Hoặc quét lại toàn bộ thư mục (chậm khi có nhiều partition)
MSCK REPAIR TABLE scm.stock_movements;
~~~
DROP bảng **external** chỉ xoá metadata, file vẫn còn; DROP bảng managed thì xoá cả dữ liệu. Vì vậy dữ liệu do pipeline ngoài Hive ghi ra (như Polars) thường dùng external table. Câu WHERE dt = '2026-12-01' chỉ đọc đúng thư mục đó (partition pruning).

### Parquet vs ORC vs CSV
| Tiêu chí | CSV | Parquet | ORC |
|---|---|---|---|
| Lưu trữ | Theo dòng, text | Theo cột, nhị phân | Theo cột, nhị phân |
| Schema, kiểu dữ liệu | Không | Có | Có |
| Thống kê min/max để bỏ khối | Không | Theo row group | Theo stripe |
| Nén | Ngoài file | Snappy, ZSTD theo cột | ZLIB, ZSTD theo cột |
| Polars hỗ trợ | read/scan_csv | read/scan_parquet gốc | Không có reader gốc, đọc qua pyarrow |

### Vì sao Parquet với Polars
~~~text
import polars as pl

lf = pl.scan_parquet("/data/scm/stock_movements/**/*.parquet", hive_partitioning=True)
out = (
    lf.filter(pl.col("dt") == pl.date(2026, 12, 1)) # dt=... được suy ra kiểu Date
      .filter(pl.col("qty") < 0)                    # predicate pushdown vào row group
      .group_by("warehouse_id")
      .agg(pl.col("qty").sum().alias("xuat"))
      .collect()                                    # chỉ đọc 3 cột cần thiết
)
~~~
Polars thấy toàn bộ kế hoạch nhờ lazy, nên chỉ đọc cột dt, qty, warehouse_id và bỏ qua row group có min(qty) không âm. Nếu là CSV, nó phải đọc và parse toàn bộ file.

### Ví dụ đời thực
Ở công ty hư cấu **Đông Á Supply**, file export lịch sử xuất kho dạng CSV nặng 42 GB/tháng; báo cáo tháng chạy bằng pandas mất 38 phút và cần máy 64 GB RAM. Chuyển sang Parquet ZSTD, dung lượng còn 6,1 GB. Polars scan với filter theo partition và 3 cột chạy 41 giây trên máy 16 GB.

### Trả lời mẫu khi phỏng vấn
"HDFS lưu file theo block lớn, mặc định 128 MB, mỗi block nhân bản ba bản trên các node và rack khác nhau để chịu lỗi. NameNode giữ metadata của mọi file trong RAM, nên quá nhiều file nhỏ là vấn đề kinh điển. File HDFS chỉ ghi một lần, nên muốn sửa dữ liệu ta ghi lại cả partition. YARN là lớp cấp tài nguyên, chia CPU và RAM thành container cho Spark hay Hive. Hive cho ta bảng SQL trên file: metastore lưu schema và đường dẫn, bảng external chỉ trỏ vào thư mục nên xoá bảng không mất file, còn partition là các thư mục con kiểu dt bằng ngày, giúp truy vấn chỉ đọc đúng ngày cần. Về định dạng, Parquet và ORC lưu theo cột, có thống kê min max cho từng khối và nén tốt. Tôi chọn Parquet cho Polars vì Polars đọc Parquet gốc, kết hợp lazy để chỉ đọc cột cần và bỏ qua khối không khớp điều kiện, còn ORC thì Polars phải đi qua pyarrow."

> Senior tip: Khi pipeline ghi partition mới, đừng gọi MSCK REPAIR mỗi ngày trên bảng có hàng nghìn partition; dùng ALTER TABLE ADD PARTITION cho đúng ngày vừa ghi. Bước này từ vài phút xuống còn vài giây.`,
    follow: [
      'Small files problem ảnh hưởng NameNode và tốc độ đọc thế nào? Bạn xử lý ra sao?',
      'Partition theo ngày hay theo kho? Điều gì xảy ra nếu chọn cột có cardinality quá cao?',
      'Row group của Parquet là gì và kích thước row group ảnh hưởng đến predicate pushdown thế nào?'
    ],
    tags: ['hadoop', 'hdfs', 'yarn', 'hive', 'parquet']
  },
  {
    id: 'dataeng-005',
    topic: 'dataeng',
    level: 'senior',
    q: 'Team đang tranh luận: dùng Polars trên một máy hay PySpark trên cluster cho pipeline tồn kho? Bạn so sánh PySpark DataFrame với Polars LazyFrame thế nào, và dựa vào số liệu nào để quyết định khi dữ liệu "vượt một máy"?',
    a: `**Tóm tắt:** Cả hai đều là **lazy DataFrame có query optimizer**, nhưng Polars chạy trong một process trên một máy (đa luồng, Rust, Arrow), còn Spark phân tán trên nhiều executor, trả thêm chi phí scheduler, serialize và **shuffle qua mạng**. Quyết định dựa trên **lượng dữ liệu thực sự phải xử lý sau khi pushdown** so với RAM một máy, loại phép tính (join lớn hai bảng lớn hay chỉ filter và group by), và tổng chi phí vận hành. Phần lớn job vài chục GB chạy nhanh và rẻ hơn trên Polars.

### Hai API trông giống nhau
~~~text
# Polars LazyFrame
import polars as pl
res = (pl.scan_parquet("s3://lake/stock/*.parquet")
         .filter(pl.col("dt") >= "2026-11-01")
         .group_by("warehouse_id", "sku_id")
         .agg(pl.col("qty").sum().alias("on_hand"))
         .collect())

# PySpark DataFrame
from pyspark.sql import SparkSession, functions as F
spark = SparkSession.builder.appName("stock").getOrCreate()
res = (spark.read.parquet("s3a://lake/stock/")
         .filter(F.col("dt") >= "2026-11-01")
         .groupBy("warehouse_id", "sku_id")
         .agg(F.sum("qty").alias("on_hand")))
res.write.mode("overwrite").parquet("s3a://lake/stock_snapshot/")
~~~
Cả hai đều chỉ thực thi khi gặp hành động (collect hoặc write) và đều tối ưu projection, predicate pushdown.

### Khác biệt bên trong
- **Polars**: một process, thread pool dùng hết core. Group by và join là hash trong bộ nhớ. Engine streaming xử lý theo lô cho nhiều phép (scan, filter, group by), giúp chạy được một số job lớn hơn RAM, nhưng không phải phép nào cũng hỗ trợ streaming.
- **Spark**: driver lập plan (Catalyst), chia thành stage và task. Group by và join phải **shuffle**: ghi dữ liệu ra đĩa cục bộ rồi gửi qua mạng theo khoá. Từ Spark 3.2 Adaptive Query Execution bật mặc định, giúp gộp partition nhỏ và xử lý skew join.
- Spark có fault tolerance theo task: một executor chết thì task chạy lại. Polars chết giữa chừng thì chạy lại cả job.

### Bảng quyết định
| Tiêu chí | Polars một máy | Spark cluster |
|---|---|---|
| Dữ liệu sau pushdown | Đến vài chục GB, hoặc lớn hơn nếu streaming được | Hàng trăm GB đến TB |
| Join lớn x lớn | Bị giới hạn RAM | Shuffle phân tán |
| Thời gian khởi động | Gần như 0 | 30 giây đến vài phút xin container |
| Vận hành | Một container/VM | Cluster, tuning executor, shuffle |
| Chi phí | Một máy chạy theo job | Nhiều node, dễ quên tắt |
| Debug | Stack trace Python bình thường | Log phân tán trên executor |

### Số liệu cần đo trước khi chọn
1. Kích thước Parquet nén thực sự cần đọc sau filter partition và chọn cột. Dữ liệu trong RAM thường gấp 2–5 lần kích thước Parquet nén.
2. Phép tốn nhất là gì: join hai bảng lớn hay chỉ aggregate. Aggregate làm dữ liệu co lại rất nhanh.
3. Tăng trưởng 12–24 tháng tới. Nếu dữ liệu sẽ gấp 10 lần thì hãy viết logic thành hàm thuần để dễ chuyển engine.

### Ví dụ đời thực
Ở công ty hư cấu **Thiên Long Supply Chain**, job snapshot tồn kho đọc 380 GB Parquet nhưng sau filter 30 ngày gần nhất và 6 cột chỉ còn 22 GB. Trên Spark 10 node, job mất 9 phút (2 phút xin tài nguyên) và tốn khoảng 1,9 USD mỗi lần chạy. Trên một VM 32 vCPU, 128 GB RAM với Polars, job chạy 3 phút 40 giây, khoảng 0,35 USD. Ngược lại, job join toàn bộ lịch sử đơn hàng 1,4 TB với lịch sử giao hàng vẫn giữ trên Spark vì không vừa một máy.

### Trả lời mẫu khi phỏng vấn
"Tôi không chọn theo cảm tính. Về mặt API hai bên rất giống nhau: đều lazy, đều có optimizer đẩy filter và chọn cột xuống tầng đọc file. Khác biệt nằm ở chỗ Polars chạy trong một process, đa luồng trên Arrow, không có overhead phân tán, còn Spark chia task cho nhiều executor và phải shuffle qua mạng khi group by hay join. Spark đổi lại có khả năng mở rộng ngang và chạy lại từng task khi node chết. Tôi đo lượng dữ liệu thật phải xử lý sau khi lọc partition và chọn cột, nhân hệ số 2 đến 5 lần khi lên RAM, rồi so với máy lớn nhất mình có. Tôi cũng xét phép tốn nhất: aggregate thì Polars rất mạnh, còn join hai bảng cỡ terabyte thì nên Spark. Trong thực tế đa số job vài chục GB chạy nhanh hơn và rẻ hơn nhiều trên Polars. Tôi viết logic biến đổi thành hàm thuần để nếu dữ liệu tăng mười lần thì chuyển engine ít đau nhất."

> Senior tip: Hãy tính **tổng thời gian đến khi có kết quả**, gồm cả thời gian xin cluster, đọc lại dữ liệu và debug. Một job Spark 4 phút cộng 3 phút khởi động thường thua một job Polars 4 phút chạy ngay, và đội nhỏ thường đánh giá thấp chi phí vận hành cluster.`,
    follow: [
      'Polars streaming engine giúp gì khi dữ liệu lớn hơn RAM, và phép nào không chạy được ở chế độ streaming?',
      'Skew join trong Spark là gì và AQE xử lý nó ra sao?',
      'Bạn viết code biến đổi thế nào để có thể đổi giữa Polars và Spark mà ít phải sửa?'
    ],
    tags: ['spark', 'polars', 'lazyframe', 'shuffle', 'cost']
  },
  {
    id: 'dataeng-006',
    topic: 'dataeng',
    level: 'senior',
    q: 'Công ty chuyển data lake từ cụm Hadoop on-premise lên cloud (object storage S3/ADLS/GCS và dịch vụ Spark/Hadoop managed). Bạn đọc và ghi Parquet từ Polars thế nào, partition theo ngày ra sao, và xử lý small files problem thế nào?',
    a: `**Tóm tắt:** Trên cloud, **lưu trữ tách khỏi tính toán**: dữ liệu nằm trên object storage, cluster Spark chỉ bật khi cần, còn Polars đọc trực tiếp qua URL như s3:// với storage_options. Object storage **không phải filesystem**: mỗi request có độ trễ và có tính phí, LIST chậm, rename trên S3 là copy rồi xoá. Vì vậy cần partition theo ngày với file đủ lớn (khoảng 128 MB đến 1 GB), ghi vào thư mục tạm rồi mới công bố, và chạy compaction định kỳ cho small files.

### Object storage khác HDFS ở đâu
| Đặc điểm | HDFS | Object storage (S3/GCS/ADLS) |
|---|---|---|
| Kiến trúc | Lưu trữ gắn với cluster | Dịch vụ riêng, cluster bật tắt tự do |
| Thư mục | Thật | Chỉ là prefix của key (ADLS Gen2 có hierarchical namespace) |
| Rename | Thao tác metadata, nguyên tử | S3/GCS: copy rồi xoá, không nguyên tử |
| Chi phí | Phần cứng cố định | Theo GB lưu trữ và số request |
| Độ trễ mỗi request | Thấp trong mạng nội bộ | Hàng chục ms |
| Nhất quán | Mạnh | S3 có read-after-write mạnh từ 2020; kiểm tra tài liệu từng dịch vụ |

### Đọc Parquet từ Polars
~~~text
import polars as pl

opts = {"aws_region": "ap-southeast-1"}   # credentials lấy từ IAM role/biến môi trường
lf = pl.scan_parquet(
    "s3://scm-lake/curated/stock_movements/**/*.parquet",
    hive_partitioning=True,               # đọc dt=... từ đường dẫn thành cột
    storage_options=opts,
)
daily = (lf.filter(pl.col("dt").is_between(pl.date(2026, 12, 1), pl.date(2026, 12, 7)))
           .group_by("dt", "warehouse_id")
           .agg(pl.col("qty").sum())
           .collect())
~~~
Không ghi key bí mật vào code; dùng IAM role của máy chạy hoặc biến môi trường.

### Ghi partition theo ngày, an toàn
~~~text
def write_day(df: pl.DataFrame, day: str, base: str, run_id: str) -> str:
    # 1. Ghi vào thư mục tạm theo run_id, chưa ai đọc thấy
    tmp = f"{base}/_staging/{run_id}/dt={day}/part-000.parquet"
    df.write_parquet(tmp, compression="zstd", row_group_size=500_000)
    # 2. Sau khi ghi đủ và kiểm tra số dòng mới "công bố":
    #    xoá dt=day cũ, chép file sang base/dt=day, rồi ADD PARTITION trong Hive
    return tmp
~~~
Tên đường dẫn từ s3:// trở đi được Polars ghi trực tiếp lên cloud ở bản 1.x mới; nếu môi trường của bạn chưa hỗ trợ thì ghi ra đĩa cục bộ rồi upload bằng SDK. Phiên bản thư viện cần chốt trong lock file.

### Small files problem
- Nguyên nhân: job chạy mỗi 5 phút, mỗi lần ghi vài file nhỏ; hoặc partition theo cột có cardinality cao (ngày x kho x SKU).
- Hậu quả: đọc một ngày phải mở hàng nghìn file, mỗi file trả độ trễ request và đọc footer riêng; Spark tạo quá nhiều task; trên HDFS thì NameNode quá tải.
- Cách xử lý: chọn partition thô (theo ngày, không theo SKU), gom dữ liệu trong bộ nhớ trước khi ghi, đặt kích thước file mục tiêu, chạy job **compaction** hằng đêm gộp các file nhỏ của ngày hôm qua thành vài file lớn. Các table format như Delta Lake hay Apache Iceberg có sẵn lệnh compaction và commit nguyên tử, đáng cân nhắc khi lake lớn.

### Ví dụ đời thực
Ở công ty hư cấu **Sông Hồng Trading**, pipeline đẩy tồn kho mỗi 10 phút tạo ra 144 file/ngày cho mỗi kho, 60 kho, tức 8.640 file nhỏ khoảng 300 KB/ngày. Query một tháng mất 6 phút, phần lớn thời gian là mở file. Đổi sang partition chỉ theo ngày, job compaction gộp thành 4 file mỗi ngày (khoảng 600 MB mỗi file). Query một tháng còn 25 giây, số request GET giảm khoảng 99%.

### Trả lời mẫu khi phỏng vấn
"Trên cloud tôi coi object storage là nguồn dữ liệu chính, còn compute bật khi cần, có thể là cluster Spark managed hoặc một container chạy Polars. Polars đọc Parquet trực tiếp từ đường dẫn s3 với storage_options, kết hợp hive_partitioning để cột ngày trong đường dẫn thành cột và lọc partition được. Tôi luôn nhớ object storage không phải filesystem: mỗi request có độ trễ và tốn tiền, list chậm, rename trên S3 là copy rồi xoá nên không nguyên tử. Vì thế tôi ghi vào thư mục tạm theo run id, kiểm tra số dòng, rồi mới công bố partition và đăng ký với Hive metastore. Partition tôi chọn theo ngày, không chia quá mịn theo SKU hay kho. Với small files tôi nhắm mỗi file khoảng vài trăm MB, gom dữ liệu trước khi ghi và chạy compaction hằng đêm. Nếu lake lớn và nhiều người ghi đồng thời, tôi đề xuất table format như Iceberg hoặc Delta để có commit nguyên tử và compaction có sẵn."

> Senior tip: Bật **lifecycle policy** cho thư mục _staging để tự xoá file tạm sau vài ngày. Job chết giữa chừng để lại rác là chuyện chắc chắn xảy ra, và hoá đơn lưu trữ rác trên cloud thường chỉ được phát hiện vào cuối quý.`,
    follow: [
      'Vì sao rename không nguyên tử trên S3 gây nguy hiểm cho pipeline ghi đè partition? Table format giải quyết thế nào?',
      'Bạn chọn kích thước file và row group thế nào để cân bằng giữa song song và overhead?',
      'Làm sao để Polars đọc dữ liệu cloud mà không đặt credential trong code?'
    ],
    tags: ['cloud', 'object-storage', 'parquet', 'small-files', 'partitioning']
  },
  {
    id: 'dataeng-007',
    topic: 'dataeng',
    level: 'senior',
    q: 'Thiết kế pipeline batch hằng đêm: lấy dữ liệu xuất nhập kho mới từ Oracle (incremental), biến đổi bằng Polars, nạp vào Hive/Parquet. Làm sao để pipeline idempotent, chạy lại an toàn và lập lịch được (Airflow hoặc cron)?',
    a: `**Tóm tắt:** Extract theo **watermark** (cột thời gian cập nhật có cửa sổ chồng lấn, hoặc SCN), transform bằng **hàm thuần** trên Polars, load bằng cách **ghi đè trọn partition** của khoảng thời gian đang xử lý. Mỗi lần chạy được xác định bởi một khoảng thời gian logic (ví dụ ngày 2026-12-01), nên chạy lại bao nhiêu lần cũng ra cùng kết quả. Lập lịch bằng Airflow để có retry, backfill và theo dõi; cron chỉ hợp cho việc rất đơn giản.

### Kiến trúc
~~~flow
title: Pipeline batch xuất nhập kho
dir: TB
ora[(Oracle 19c)]
ext[Extract theo watermark]
raw[(Raw Parquet theo ngày)]
tr[Transform Polars]
cur[(Curated Parquet)]
hive[Hive metastore]
af((Airflow))
ora -> ext: updated_at, bind variable
ext -> raw
raw -> tr -> cur
cur -> hive: ADD PARTITION
af --> ext: 02:00 hằng ngày
~~~

### Extract incremental
- **Theo cột updated_at**: lấy dòng có updated_at trong khoảng [start, end) của ngày logic, cộng thêm một **cửa sổ chồng lấn** (ví dụ lùi 2 giờ) để bắt giao dịch commit muộn. Giao dịch dài có thể có updated_at cũ hơn lúc commit, nên dòng đó bị lỡ nếu không có cửa sổ chồng lấn.
- **Theo SCN**: chốt SCN hiện tại (SELECT current_scn FROM v$database, cần quyền), rồi đọc AS OF SCN để có snapshot nhất quán. ORA_ROWSCN mặc định chỉ theo block, không theo dòng, trừ khi bảng tạo với ROWDEPENDENCIES.
- **Xoá**: cả hai cách đều không thấy dòng bị DELETE. Cần soft delete, bảng log/trigger, hoặc CDC (GoldenGate, LogMiner, Debezium).

~~~text
import oracledb, polars as pl

SQL = """select move_id, sku_id, warehouse_id, qty, amount, updated_at
         from stock_movements
         where updated_at >= :start_ts and updated_at < :end_ts"""

def extract(pool, start_ts, end_ts) -> pl.DataFrame:
    with pool.acquire() as conn, conn.cursor() as cur:
        cur.arraysize = 50_000                          # giảm số round-trip
        cur.execute(SQL, start_ts=start_ts, end_ts=end_ts)  # bind variable
        cols = [d[0] for d in cur.description]
        chunks = []
        while rows := cur.fetchmany():                  # mặc định lấy arraysize dòng
            chunks.append(pl.DataFrame(rows, schema=cols, orient="row"))
    df = pl.concat(chunks) if chunks else pl.DataFrame(schema=cols)
    return df.unique(subset="MOVE_ID", keep="last")    # cửa sổ chồng lấn sinh trùng
~~~

### Idempotent: ghi đè partition, không append
| Cách load | Chạy lại 2 lần | Đánh giá |
|---|---|---|
| Append vào thư mục | Dữ liệu nhân đôi | Không an toàn |
| Ghi đè cả bảng | Đúng nhưng chậm, mất lịch sử | Chỉ hợp bảng nhỏ |
| Ghi đè partition của ngày logic | Đúng, nhanh | Khuyến nghị |
| MERGE theo khoá (table format) | Đúng | Khi cần update lẻ tẻ |

Quy tắc đi kèm: ngày logic là tham số, không dùng now() trong transform; ghi vào staging rồi mới thay partition; đếm số dòng extract và load để kiểm tra.

### Lập lịch
Airflow cho DAG gồm các task extract, transform, load, validate; mỗi lần chạy có ngày logic (ds) truyền vào task, có retries với retry_delay, backfill các ngày cũ bằng cách chạy lại với ds tương ứng và catchup. Cron không có phụ thuộc giữa task, không có retry, không có giao diện theo dõi.

### Ví dụ đời thực
Ở công ty hư cấu **An Khang Logistics**, pipeline cũ append mỗi đêm; một lần Airflow retry sau khi load xong nhưng task validate lỗi mạng, làm số lượng xuất kho ngày 14/11 gấp đôi (812.000 dòng thay vì 406.000) và báo cáo cho ban giám đốc sai. Đổi sang ghi đè partition theo ngày logic với cửa sổ chồng lấn 2 giờ và unique theo MOVE_ID. Từ đó retry tự do, backfill 90 ngày chạy xong trong 1 giờ 40 phút mà không phải dọn dữ liệu tay.

### Trả lời mẫu khi phỏng vấn
"Tôi thiết kế mỗi lần chạy gắn với một ngày logic. Extract dùng watermark theo updated_at trong khoảng của ngày đó, cộng một cửa sổ chồng lấn vài giờ vì giao dịch dài có thể commit muộn, rồi khử trùng theo khoá chính. Nếu cần snapshot nhất quán tuyệt đối tôi dùng flashback query AS OF SCN. Tôi lưu ý cả hai cách đều không thấy dòng bị xoá, nên nghiệp vụ có delete thì cần soft delete hoặc CDC. Extract dùng python-oracledb với bind variable và arraysize lớn để giảm round trip. Transform là hàm thuần trên Polars, không gọi thời gian hiện tại. Load thì ghi đè toàn bộ partition của ngày logic qua thư mục staging, rồi đăng ký partition với Hive. Nhờ vậy chạy lại một lần hay mười lần đều ra cùng kết quả, và backfill chỉ là chạy lại với ngày khác. Lập lịch tôi dùng Airflow để có retry, phụ thuộc giữa task, backfill và giao diện theo dõi."

> Senior tip: Lưu watermark và số dòng của mỗi lần chạy vào một bảng audit nhỏ (ngày logic, số dòng extract, số dòng load, thời gian). Khi nghiệp vụ hỏi "sao số hôm qua lệch", bảng này trả lời trong 1 phút thay vì 1 buổi chiều đọc log.`,
    follow: [
      'Vì sao watermark theo updated_at có thể bỏ sót dòng? Cửa sổ chồng lấn nên rộng bao nhiêu?',
      'Bạn xử lý dòng bị DELETE trên Oracle thế nào khi pipeline chỉ extract incremental?',
      'Backfill 6 tháng dữ liệu mà không làm quá tải Oracle production thì làm thế nào?'
    ],
    tags: ['pipeline', 'idempotent', 'incremental', 'airflow', 'python-oracledb']
  },
  {
    id: 'dataeng-008',
    topic: 'dataeng',
    level: 'senior',
    q: 'Dự án yêu cầu dùng AI (LLM) để tăng tốc dịch SQL/PL-SQL Oracle sang Python + Polars. Bạn tổ chức thế nào: prompt gồm những gì, sinh test đối soát ra sao, AI hay sai ở đâu, và quy trình kiểm chứng trước khi merge?',
    a: `**Tóm tắt:** Coi LLM như một **dev junior viết nháp rất nhanh** chứ không phải nguồn sự thật. Prompt phải có **schema (DDL), quy ước dự án, ngữ nghĩa Oracle cần giữ và một ví dụ dịch mẫu**. Mỗi bản dịch phải đi qua **cổng kiểm chứng tự động**: chạy trên golden dataset, đối soát với output Oracle, test các ca biên NULL, ngày tháng, trùng khoá. Con người review logic nghiệp vụ, không review cú pháp. AI hay sai ở NULL, kiểu ngày, join nhân bản dòng và API Polars cũ.

### Prompt cần những gì
~~~text
PROMPT = """Bạn dịch SQL Oracle 19c sang Python 3.10 + Polars 1.x.
Quy ước:
- Chỉ dùng API Polars 1.x: group_by, with_columns, pl.col, join(how=...).
- Trả về một hàm thuần: def transform(inputs: dict[str, pl.DataFrame]) -> pl.DataFrame
- Giữ ngữ nghĩa Oracle: '' là NULL; SUM bỏ qua NULL; DATE có giờ phút giây;
  so sánh với NULL là UNKNOWN (dòng bị loại khỏi WHERE).
- Nếu không chắc một hành vi, ghi chú TODO thay vì đoán.
Schema:
{ddl}
Ví dụ dịch đã được duyệt:
{example}
SQL cần dịch:
{sql}"""
# Dữ liệu mẫu gửi kèm phải là dữ liệu giả hoặc đã che (mask), không gửi dữ liệu thật
~~~
Ví dụ mẫu đã duyệt (few-shot) cải thiện nhiều nhất, vì nó truyền đạt phong cách và quy ước tốt hơn mọi mô tả.

### Sinh test đối soát
Nhờ AI liệt kê **ca biên** từ câu SQL (dòng có NULL ở cột join, SKU có ở 2 kho, ngày cuối tháng, số âm), rồi chuyển thành dữ liệu test nhỏ. Kết quả mong đợi **không lấy từ AI**, mà lấy bằng cách chạy chính câu SQL gốc trên Oracle với dữ liệu đó:

~~~text
import polars as pl
from polars.testing import assert_frame_equal

def test_monthly_issue(oracle_result, case_inputs):
    # oracle_result: output của SQL gốc chạy trên cùng dữ liệu, lưu thành Parquet
    got = transform(case_inputs).sort("WAREHOUSE_ID", "SKU_ID")
    exp = oracle_result.sort("WAREHOUSE_ID", "SKU_ID")
    assert_frame_equal(got, exp, check_dtypes=False, abs_tol=0.005)
~~~

### Những lỗi AI hay mắc
| Lỗi | Ví dụ | Cách bắt |
|---|---|---|
| NULL | Dịch NVL(a, 0) + b thành cộng thẳng, hoặc NOT IN với NULL | Ca test có NULL ở mọi cột tham gia |
| Chuỗi rỗng | Coi "" khác NULL | Chuẩn hoá đầu vào, test chuỗi rỗng |
| Ngày tháng | TRUNC(date) bị bỏ, ADD_MONTHS cuối tháng | Test ngày 31 và 29/2 |
| Join nhân bản | Join bảng không duy nhất theo khoá làm tổng bị nhân | Kiểm tra số dòng trước và sau join |
| API cũ | groupby, with_column, how="outer" | Lint, chạy test với đúng phiên bản |
| Bịa hàm | Gọi hàm không tồn tại trong Polars | Test chạy thật, CI fail ngay |
| Thứ tự | Dựa vào thứ tự dòng không có ORDER BY | Sắp xếp trước khi so |

### Quy trình kiểm chứng trước khi merge
1. AI sinh bản dịch và danh sách giả định (TODO).
2. CI chạy test ca biên và đối soát trên golden dataset (snapshot cố định của dữ liệu thật đã mask).
3. Dev review: đọc giả định của AI, đối chiếu với nghiệp vụ, kiểm tra số dòng ở mỗi join.
4. Chạy song song với Oracle ít nhất 3 kỳ trước khi chuyển.
5. Ghi lại các prompt và lỗi tìm được để cải thiện ví dụ few-shot.

### Ví dụ đời thực
Ở công ty hư cấu **Việt Nhật Components**, team 4 người dịch 180 câu SQL. Với AI, bản nháp mất trung bình 25 phút mỗi câu thay vì 2 giờ. Tuy nhiên ở lượt đối soát đầu, 31% bản dịch lệch kết quả: 40% số lỗi do NULL, 25% do join nhân bản, 20% do ngày tháng. Sau khi bổ sung 6 ví dụ few-shot và checklist ca biên vào prompt, tỉ lệ lệch giảm còn 9%. Tổng thời gian dự án giảm khoảng 45% so với ước lượng ban đầu.

### Trả lời mẫu khi phỏng vấn
"Tôi coi AI như người viết nháp nhanh, còn sự thật là output của Oracle. Prompt của tôi gồm DDL các bảng, quy ước code như chỉ dùng API Polars 1.x và trả về hàm thuần, các ngữ nghĩa Oracle phải giữ như chuỗi rỗng là NULL, DATE có giờ, cùng một hai ví dụ dịch đã được duyệt. Tôi yêu cầu AI ghi rõ giả định thay vì đoán. Tôi cũng dùng AI để liệt kê ca biên và sinh dữ liệu test nhỏ, nhưng kết quả mong đợi thì lấy bằng cách chạy chính câu SQL gốc trên Oracle, không bao giờ để AI tự viết kết quả mong đợi. Những lỗi AI hay mắc là xử lý NULL, ngày cuối tháng, join làm nhân bản dòng và dùng API Polars cũ. CI chạy test và đối soát trên golden dataset, sau đó dev review phần nghiệp vụ. Về bảo mật, tôi không gửi dữ liệu thật ra dịch vụ bên ngoài, chỉ gửi schema và dữ liệu giả hoặc đã mask."

> Senior tip: Đo **tỉ lệ bản dịch qua đối soát ngay lần đầu** theo từng loại SQL. Con số này cho biết nên đầu tư vào prompt ở đâu, và giúp bạn trả lời quản lý bằng dữ liệu khi họ hỏi "AI giúp được bao nhiêu".`,
    follow: [
      'Bạn xử lý thế nào khi chính sách công ty không cho gửi mã nguồn ra LLM bên ngoài?',
      'Vì sao không để AI tự sinh kết quả mong đợi cho test? Rủi ro cụ thể là gì?',
      'Với package PL/SQL 3.000 dòng, bạn chia nhỏ thế nào để AI dịch hiệu quả?'
    ],
    tags: ['ai', 'llm', 'migration', 'testing', 'polars']
  },
  {
    id: 'dataeng-009',
    topic: 'dataeng',
    level: 'lead',
    q: 'Bạn là Lead, chịu trách nhiệm chuyển 40 báo cáo tồn kho và mua hàng đang chạy trên Oracle sang pipeline Python mới. Bạn quản lý rủi ro thế nào: chạy song song, so sánh, tiêu chí cut-over và kế hoạch rollback?',
    a: `**Tóm tắt:** Chuyển theo **từng đợt nhỏ**, mỗi báo cáo đi qua các giai đoạn: **shadow** (pipeline mới chạy song song, ghi ra bảng riêng, so tự động với Oracle mỗi kỳ), **cut-over có điều kiện** (khớp N kỳ liên tiếp, nghiệp vụ ký duyệt), rồi **giữ đường lui** (job Oracle vẫn sẵn sàng trong một khoảng thời gian, chuyển lại chỉ bằng một cấu hình). Rollback phải được **diễn tập trước**, không phải lần đầu thử khi đang có sự cố.

### Các giai đoạn
| Giai đoạn | Nguồn người dùng đọc | Pipeline mới | Điều kiện để sang bước sau |
|---|---|---|---|
| Shadow | Oracle | Chạy song song, ghi bảng shadow | Đối soát khớp 5 kỳ liên tiếp |
| Canary | Pipeline mới cho 1 nhóm người dùng | Chính | Không có ticket sai số trong 2 tuần |
| Cut-over | Pipeline mới | Chính | Ký duyệt của chủ báo cáo |
| Hypercare | Pipeline mới, Oracle vẫn chạy nền | Chính | 1 chu kỳ đóng sổ tháng không sự cố |
| Tắt Oracle | Pipeline mới | Chính | Lưu trữ output cũ, tắt job |

### Chạy song song và so sánh tự động
~~~seq
title: Một kỳ chạy song song
actors: Scheduler | Oracle job | Pipeline mới | Đối soát | Dashboard
Scheduler -> Oracle job: chạy báo cáo kỳ 2026-12-01
Scheduler -> Pipeline mới: chạy cùng kỳ, ghi bảng shadow
Scheduler -> Đối soát: so count, sum, diff theo khoá
Đối soát -> Dashboard: khớp / lệch + phân loại
note Đối soát..Dashboard: lệch vượt ngưỡng thì cảnh báo, chặn cut-over
~~~
Điều kiện quan trọng là **cùng snapshot**: cả hai cùng đọc dữ liệu đã chốt, nếu không sẽ có lệch giả do giao dịch mới.

### Cơ chế chuyển đổi và rollback
Người dùng không đọc trực tiếp bảng nguồn mà đọc qua **một lớp trung gian**: view trên Oracle, bảng xuất bản, hoặc cấu hình nguồn của công cụ báo cáo. Cut-over và rollback chỉ là đổi lớp này:

~~~sql
-- Cut-over: view mà công cụ báo cáo đọc trỏ sang dữ liệu pipeline mới đã nạp về
CREATE OR REPLACE VIEW rpt.v_stock_daily AS
  SELECT * FROM rpt.stock_daily_new;

-- Rollback: một câu lệnh, job Oracle cũ vẫn chạy nền trong hypercare nên dữ liệu đầy đủ
CREATE OR REPLACE VIEW rpt.v_stock_daily AS
  SELECT * FROM rpt.stock_daily_legacy;
~~~
Kế hoạch rollback ghi rõ: ai được quyền quyết định, điều kiện kích hoạt (ví dụ lệch tổng tồn kho trên 0,1% hoặc trễ quá 2 giờ), các bước, thời gian mục tiêu (dưới 15 phút) và cách thông báo.

### Rủi ro ngoài kỹ thuật
- Báo cáo có người dùng ẩn: file Excel nối trực tiếp vào bảng Oracle. Kiểm tra bằng audit session hoặc V$SESSION theo chương trình kết nối trước khi tắt.
- Chu kỳ đặc biệt: đóng sổ cuối tháng, kiểm kê cuối năm. Không cut-over sát những thời điểm này.
- Nghiệp vụ không tin số mới: chia sẻ dashboard đối soát công khai suốt giai đoạn shadow để tạo niềm tin dần.

### Ví dụ đời thực
Ở công ty hư cấu **Bình Minh Distribution**, 40 báo cáo được chia 6 đợt trong 14 tuần. Đợt 3 có báo cáo đề xuất mua hàng khớp 5 kỳ shadow nhưng sau cut-over 2 ngày, ngày 30/11 lệch 4,2% vì logic cuối tháng (ADD_MONTHS) chưa từng xuất hiện trong giai đoạn shadow. Rollback bằng đổi view mất 6 phút, không đơn mua nào bị phát hành sai. Sửa xong, team bổ sung quy tắc: giai đoạn shadow phải bao trùm ít nhất một kỳ cuối tháng.

### Trả lời mẫu khi phỏng vấn
"Tôi chuyển theo từng đợt nhỏ chứ không big bang. Mỗi báo cáo trước hết chạy shadow: pipeline mới chạy song song trên cùng snapshot dữ liệu, ghi vào bảng riêng, và một job đối soát tự động so count, sum và diff theo khoá sau mỗi kỳ, kết quả đưa lên dashboard mà nghiệp vụ cũng xem được. Tiêu chí cut-over là khớp liên tiếp số kỳ đã thoả thuận, bao gồm cả kỳ đặc biệt như cuối tháng, và chủ báo cáo ký duyệt. Tôi thiết kế để người dùng đọc qua một lớp trung gian như view hay cấu hình nguồn, nên cut-over và rollback chỉ là đổi lớp đó, mất vài phút. Trong giai đoạn hypercare job Oracle cũ vẫn chạy nền, nên rollback luôn có dữ liệu đầy đủ. Kế hoạch rollback ghi rõ ai quyết định, ngưỡng kích hoạt và các bước, và chúng tôi diễn tập ít nhất một lần. Chỉ sau một chu kỳ đóng sổ tháng ổn định tôi mới tắt hẳn job Oracle và lưu trữ output cũ."

> Senior tip: Đo **thời gian rollback thật** trong buổi diễn tập và ghi vào kế hoạch. Một kế hoạch rollback chưa từng chạy thử thường mất gấp 5 lần thời gian dự kiến, đúng vào lúc áp lực nhất.`,
    follow: [
      'Nếu sau khi tắt Oracle mới phát hiện lỗi từ 3 tuần trước, bạn khôi phục và sửa dữ liệu thế nào?',
      'Bạn thuyết phục nghiệp vụ chấp nhận khác biệt nhỏ (làm tròn) giữa hai hệ thống ra sao?',
      'Làm sao phát hiện người dùng ẩn đang đọc trực tiếp bảng Oracle trước khi tắt?'
    ],
    tags: ['cut-over', 'rollback', 'parallel-run', 'migration', 'risk']
  },
  {
    id: 'dataeng-010',
    topic: 'dataeng',
    level: 'lead',
    q: 'Pipeline dữ liệu chuỗi cung ứng mới thỉnh thoảng nạp dữ liệu sai mà không ai biết cho đến khi nghiệp vụ phàn nàn. Là Lead, bạn xây dựng chất lượng dữ liệu và khả năng quan sát (observability) thế nào: data contract, kiểm tra schema/null/duplicate, log, metric, cảnh báo?',
    a: `**Tóm tắt:** Chuyển từ "nghiệp vụ phát hiện lỗi" sang "pipeline tự phát hiện và chặn". Ba lớp: **data contract** giữa bên sinh dữ liệu và bên dùng (schema, kiểu, nullability, khoá duy nhất, độ tươi, chủ sở hữu); **kiểm tra tự động** ở đầu vào và đầu ra của mỗi bước, lỗi nặng thì **dừng trước khi công bố**; **observability** gồm log có cấu trúc theo run_id, metric (số dòng, tỉ lệ reject, thời gian, độ tươi) và cảnh báo theo ngưỡng hoặc độ lệch so với lịch sử.

### Data contract
Một file khai báo được review như code, sống cùng repo pipeline:

~~~yaml
dataset: curated.stock_daily
owner: team-scm-data
freshness: "có dữ liệu ngày D trước 06:00 ngày D+1"
primary_key: [dt, warehouse_id, sku_id]
columns:
  - {name: dt, type: date, nullable: false}
  - {name: warehouse_id, type: string, nullable: false}
  - {name: sku_id, type: string, nullable: false}
  - {name: on_hand, type: int64, nullable: false, min: 0}
breaking_change: "báo trước 2 tuần, tăng version"
~~~
Contract biến kỳ vọng ngầm thành quy tắc kiểm tra được và biết ai cần được báo khi vỡ.

### Kiểm tra bằng Polars
~~~text
import polars as pl

def check(df: pl.DataFrame, expected: dict[str, pl.DataType], key: list[str]) -> list[str]:
    errors = []
    for col, dtype in expected.items():                     # schema
        if col not in df.columns:
            errors.append(f"thiếu cột {col}")
        elif df.schema[col] != dtype:
            errors.append(f"{col}: {df.schema[col]} khác {dtype}")
    nulls = df.select(pl.col(key).null_count()).row(0)      # null ở khoá
    if any(nulls):
        errors.append(f"null trong khoá: {nulls}")
    dup = df.select(pl.struct(key).is_duplicated().sum()).item()
    if dup:
        errors.append(f"{dup} dòng trùng khoá")
    neg = df.filter(pl.col("on_hand") < 0).height           # quy tắc nghiệp vụ
    if neg:
        errors.append(f"{neg} dòng tồn kho âm")
    return errors        # rỗng: công bố; có lỗi nặng: dừng, không ghi đè partition
~~~
Thư viện như pandera (có hỗ trợ Polars) hay Great Expectations giúp chuẩn hoá phần này, nhưng nguyên tắc quan trọng hơn công cụ: **kiểm tra trước khi công bố**.

### Phân loại kiểm tra
| Loại | Ví dụ | Khi vỡ |
|---|---|---|
| Schema | Thiếu cột, đổi kiểu | Dừng pipeline |
| Toàn vẹn | Null ở khoá, trùng khoá | Dừng pipeline |
| Nghiệp vụ | Tồn kho âm, đơn giá bằng 0 | Reject dòng, cảnh báo nếu vượt ngưỡng |
| Khối lượng | Số dòng lệch trên 30% so với trung bình 7 ngày | Cảnh báo, người xem xét |
| Độ tươi | Chưa có dữ liệu sau 06:00 | Cảnh báo trực |

### Log, metric, cảnh báo
- **Log có cấu trúc** (JSON) với run_id, ngày logic, bước, số dòng vào và ra; tìm lại toàn bộ một lần chạy bằng run_id.
- **Metric** mỗi lần chạy: rows_extracted, rows_rejected, duration_seconds, freshness_lag, bộ nhớ đỉnh. Đẩy vào hệ thống giám sát sẵn có của công ty.
- **Cảnh báo** theo triệu chứng nghiệp vụ nhìn thấy (dữ liệu trễ, sai) thay vì mọi lỗi kỹ thuật lẻ; mỗi cảnh báo có runbook và người nhận rõ ràng, tránh mệt mỏi vì cảnh báo.

### Ví dụ đời thực
Ở công ty hư cấu **Kim Long Supply**, một thay đổi phía hệ thống kho làm cột warehouse_id có thêm khoảng trắng ở cuối. Join với danh mục kho trượt, tồn kho của 7 kho biến mất khỏi báo cáo trong 3 ngày trước khi có người phát hiện. Sau sự cố, team đưa vào data contract, kiểm tra khối lượng theo kho (lệch trên 30% so với 7 ngày thì cảnh báo) và kiểm tra tỉ lệ khớp join. Trong quý sau, 5 sự cố dữ liệu bị chặn trước khi công bố; thời gian phát hiện trung bình giảm từ khoảng 2 ngày xuống 20 phút.

### Trả lời mẫu khi phỏng vấn
"Mục tiêu của tôi là pipeline tự phát hiện lỗi trước nghiệp vụ. Đầu tiên tôi chốt data contract cho các bảng quan trọng: schema, kiểu, cột nào được null, khoá duy nhất, độ tươi và ai là chủ. Contract nằm trong repo và được review như code. Tiếp theo, mỗi bước pipeline có kiểm tra tự động: schema và toàn vẹn khoá vỡ thì dừng, không ghi đè dữ liệu đang được dùng; quy tắc nghiệp vụ như tồn kho âm thì tách dòng reject và cảnh báo khi vượt ngưỡng; thêm kiểm tra khối lượng so với trung bình bảy ngày, vì nhiều lỗi không làm vỡ schema mà làm mất dòng. Về observability, tôi dùng log JSON có run id, metric số dòng vào ra, tỉ lệ reject, thời gian chạy, độ trễ dữ liệu, và cảnh báo theo triệu chứng mà nghiệp vụ nhìn thấy, mỗi cảnh báo có runbook. Tôi đo hiệu quả bằng thời gian phát hiện sự cố và số sự cố được chặn trước khi công bố."

> Senior tip: Theo dõi **tỉ lệ khớp của mỗi join quan trọng** (số dòng bên trái tìm được bên phải). Đây là metric rẻ nhất nhưng bắt được nhiều sự cố nhất: khoảng trắng, đổi hoa thường, mã mới chưa có trong danh mục đều làm nó tụt ngay.`,
    follow: [
      'Khi bên sinh dữ liệu muốn đổi schema, quy trình thay đổi contract của bạn thế nào để không làm vỡ bên dùng?',
      'Cảnh báo theo ngưỡng cố định khác gì cảnh báo theo độ lệch so với lịch sử? Khi nào dùng cái nào?',
      'Bạn xử lý thế nào khi kiểm tra chặn pipeline lúc 5 giờ sáng mà báo cáo phải có trước 8 giờ?'
    ],
    tags: ['data-quality', 'data-contract', 'observability', 'monitoring', 'polars']
  }
);
