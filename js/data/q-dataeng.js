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
  },
  {
    id: 'dataeng-011',
    topic: 'dataeng',
    level: 'mid',
    q: 'Team data đang deploy job Python bằng cách SSH vào máy chủ rồi git pull, mỗi người một kiểu. Bạn dựng CI/CD cơ bản trên GitLab CI (hoặc GitHub Actions) thế nào: các stage lint (ruff), type check (mypy), pytest, build, deploy; quản lý secret của pipeline ra sao; và "deploy" một job dữ liệu thực chất là làm gì?',
    a: `**Tóm tắt:** **CI** chặn lỗi trên mọi merge request (ruff, mypy, pytest trên dữ liệu mẫu); **CD** build **một artifact bất biến** (Docker image gắn tag theo commit) rồi đưa đúng artifact đó qua dev và production, bước production có người duyệt. Với job batch, "deploy" là **cập nhật định nghĩa job** (DAG, CronJob) trỏ sang image mới; secret của pipeline nằm trong biến masked, protected hoặc token OIDC ngắn hạn.

### Luồng tổng thể
~~~flow
title: Từ commit đến job chạy trên production
dir: TB
dev((Dev)) -> mr[Merge request]: push nhánh
mr -> chk[ruff, mypy, pytest]
chk -> ok{Xanh và đã review?}
ok -> fix[Sửa code]: không
fix -> mr
ok -> main[Merge vào main]: có
main -> build[Build image, tag = commit SHA]
build -> reg[(Container registry)]
reg -> ddev[Deploy dev + smoke run]
ddev -> dprod[Deploy prod, bấm duyệt]
dprod -> sched((Airflow chạy job))
~~~

Thứ tự **rẻ trước, đắt sau**: check chạy mọi MR (2–4 phút); build chỉ sau khi merge và chỉ **một lần**; dev chạy thử một ngày dữ liệu để bắt lỗi quyền, đường dẫn, kết nối; prod dùng đúng image đó, chỉ khác cấu hình. Pytest chạy trên **dữ liệu mẫu nhỏ trong repo**, không gọi Oracle thật; test cần Oracle đánh dấu integration, chạy theo lịch riêng.

### File .gitlab-ci.yml tối thiểu
~~~yaml
stages: [check, build, deploy]
variables:
  IMAGE: $CI_REGISTRY_IMAGE/etl-jobs:$CI_COMMIT_SHORT_SHA  # tag bất biến theo commit
check:
  stage: check
  image: python:3.10-slim
  script:
    - pip install -r requirements-dev.lock  # ghim phiên bản ruff, mypy, pytest
    - ruff format --check . && ruff check . && mypy src
    - pytest -q -m "not integration"        # dữ liệu mẫu trong tests/data
build:
  stage: build
  image: docker:27
  services: [docker:27-dind]
  script:
    - echo "$CI_REGISTRY_PASSWORD" | docker login -u "$CI_REGISTRY_USER" --password-stdin "$CI_REGISTRY"
    - docker build -t "$IMAGE" . && docker push "$IMAGE"
  rules: [{ if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH }]
deploy_dev:
  stage: deploy
  environment: dev
  script: ./deploy.sh dev "$IMAGE"  # trỏ job ở dev sang image mới
  rules: [{ if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH }]
deploy_prod:
  stage: deploy
  environment: production
  needs: [deploy_dev]
  script: ./deploy.sh prod "$IMAGE"
  rules: [{ if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH, when: manual }]  # bấm duyệt
~~~

### Quản lý secret
- **Secret của pipeline** (quyền deploy, đăng nhập cloud): biến CI/CD **masked** (che trong log) và **protected** (chỉ pipeline của nhánh hoặc tag được bảo vệ như main mới đọc được), nên MR từ nhánh tính năng không lấy được quyền deploy production.
- Tốt hơn biến tĩnh là **OIDC**: job nhận token ngắn hạn (id_tokens trong GitLab, permissions id-token: write trong GitHub Actions) rồi đổi lấy quyền tạm thời trên cloud, ví dụ AssumeRoleWithWebIdentity của AWS; không còn access key sống lâu để lộ.
- **Secret lúc job chạy** (mật khẩu Oracle) không đi qua CI: job đọc từ secret manager khi chạy.
- Bẫy: masking chỉ che đúng chuỗi gốc, nên giá trị đã biến đổi (base64, URL-encode) vẫn lộ khi set -x; truyền secret qua docker build --build-arg thì nằm lại trong lịch sử image.

### "Deploy" một job dữ liệu
Job batch không có tiến trình chạy thường trực. Deploy là đổi image tag trong định nghĩa job. **Task đang chạy dở vẫn dùng image cũ đến hết**, nhưng các task sau của cùng run có thể nhận bản mới, nên một run dễ bị trộn hai phiên bản. Vì vậy hãy deploy ngoài khung giờ chạy đêm; rollback chỉ là chạy lại job deploy của pipeline trước.

### Ví dụ đời thực
Công ty hư cấu **Gia Khang Supply** có 18 job Python deploy bằng SSH. Trong một quý có 4 sự cố: 2 lần máy chủ thiếu thư viện mới, 1 lần lỗi cú pháp lên production, 1 lần không xác định được phiên bản đang chạy khi điều tra số liệu sai. Sau khi dựng pipeline trên, từ merge đến dev mất khoảng 13 phút, từ merge đến production giảm từ khoảng 2 ngày (chờ người có quyền SSH) xuống 25 phút; quý sau không còn sự cố do deploy, và một lần rollback mất 3 phút.

### Trả lời mẫu khi phỏng vấn
"CI chạy trên mọi merge request theo thứ tự rẻ trước: ruff format và ruff check, mypy, rồi pytest trên dữ liệu mẫu nhỏ để trong repo, không gọi Oracle thật. Đỏ là không merge được. CD chỉ chạy khi code vào main: build Docker image một lần, gắn tag theo commit SHA, đẩy lên registry. Sau đó deploy tự động lên dev và chạy thử một ngày dữ liệu. Production dùng đúng image đó, chỉ khác cấu hình, và cần người bấm duyệt. Với job dữ liệu, deploy nghĩa là cập nhật định nghĩa job trong Airflow hay CronJob trỏ sang tag mới; task đang chạy dở vẫn dùng bản cũ nhưng task sau có thể nhận bản mới, nên tôi deploy ngoài giờ chạy đêm. Rollback là deploy lại tag trước, mất vài phút. Về secret, quyền deploy nằm trong biến masked và protected để nhánh tính năng không đọc được, và tôi ưu tiên OIDC để pipeline nhận quyền tạm thời trên cloud thay vì lưu access key. Mật khẩu Oracle thì job đọc từ secret manager lúc chạy, không đi qua CI."

> Senior tip: Theo dõi **thời gian từ merge đến production** và **thời gian nhánh main bị đỏ**. Main đỏ quá 30 phút là sự cố của cả team; quy tắc "ai làm đỏ main thì sửa hoặc revert ngay" hiệu quả hơn mọi công cụ.`,
    follow: [
      'Vì sao nên build image một lần rồi đưa qua các môi trường thay vì build lại ở mỗi môi trường?',
      'Bạn cấu hình OIDC giữa GitLab CI và AWS thế nào để pipeline không cần access key?',
      'Job đêm đang chạy dở đúng lúc bạn deploy bản mới có đổi schema đầu ra. Chuyện gì xảy ra và bạn tránh thế nào?'
    ],
    tags: ['ci-cd', 'gitlab-ci', 'github-actions', 'docker', 'secret', 'oidc'],
    refs: [
      { type: 'doc', title: 'GitLab Docs: CI/CD YAML syntax reference', url: 'https://docs.gitlab.com/ci/yaml/' },
      { type: 'doc', title: 'GitLab Docs: OpenID Connect (OIDC) Authentication Using ID Tokens', url: 'https://docs.gitlab.com/ci/secrets/id_token_authentication/' }
    ]
  },
  {
    id: 'dataeng-012',
    topic: 'dataeng',
    level: 'senior',
    q: 'Pipeline Python của bạn đọc Oracle, ghi bảng đề xuất mua hàng trên Oracle và ghi Parquet cho báo cáo. Bạn tổ chức test và deploy qua dev, staging, prod thế nào: dữ liệu mẫu cho từng môi trường, migration schema có version (Flyway hoặc Liquibase với Oracle), và rollback khi bản mới ghi sai dữ liệu?',
    a: `**Tóm tắt:** Mỗi môi trường kiểm một thứ: CI và dev dùng **dữ liệu nhỏ dựng tay có ca biên**, staging dùng **bản sao đã che (masked) đủ khối lượng**, prod chỉ nhận artifact đã qua staging. Schema quản lý bằng **migration có version** (Flyway hoặc Liquibase), chạy trước khi deploy code và **tương thích ngược**. Rollback có **ba lớp**: code, schema và **dữ liệu**; lớp cuối hay bị quên nhất.

### Dữ liệu cho từng môi trường
| Môi trường | Dữ liệu | Kiểm cái gì |
|---|---|---|
| CI, máy dev | Vài trăm dòng dựng tay: NULL ở cột join, SKU ở 2 kho, ngày 29/02, đơn huỷ | Logic và ca biên, chạy dưới 1 phút |
| dev | Tập con 1–5% đã che, làm mới hằng tuần | Kết nối, quyền, đường dẫn, cấu hình |
| staging | Bản sao đã che đủ 3 tháng, máy cùng cấu hình prod | Thời gian chạy, bộ nhớ, đối soát với output Oracle |
| prod | Dữ liệu thật | Shadow run trước khi bật, không thử nghiệm ở đây |

Khi tạo dữ liệu staging: **che nhưng giữ quan hệ** (đổi tên nhà cung cấp, nhân đơn giá với một hệ số, nhưng mã SKU, mã kho vẫn khớp giữa các bảng), và **lấy tập con theo khoá nghiệp vụ** (50 kho cùng toàn bộ giao dịch của chúng, không lấy ngẫu nhiên 1% dòng mỗi bảng vì làm đứt quan hệ đơn hàng và dòng đơn).

### Migration schema có version
File migration nằm cùng repo, được review như code; một job CI chạy nó trước bước deploy ở từng môi trường:

~~~sql
-- db/migration/V14__po_suggest_add_eta.sql  (Flyway, Oracle 19c)
-- Expand: cột mới cho phép NULL, code cũ không biết cột này vẫn chạy bình thường
ALTER TABLE po_suggest ADD (eta_date DATE);
~~~

~~~bash
# FLYWAY_URL, FLYWAY_USER, FLYWAY_PASSWORD lấy từ biến môi trường của job CI
# validate mặc định báo lỗi khi có version mới chưa chạy (pending), nên bỏ qua pending
flyway validate -ignoreMigrationPatterns="*:pending"   # checksum file đã chạy không bị sửa
flyway migrate    # áp các version mới theo thứ tự
flyway info       # đọc flyway_schema_history: version nào, trạng thái, khi nào
~~~

Điểm cần nhớ:
- **Oracle tự COMMIT sau mỗi DDL**: migration lỗi giữa chừng để lại schema dở dang và Flyway ghi version đó là failed. Phải dọn tay rồi chạy flyway repair trước khi migrate lại, nên mỗi file chỉ một thay đổi và luôn chạy trên staging trước.
- **Không sửa file đã chạy**: validate sẽ báo lệch checksum ở mọi môi trường đã áp dụng. Muốn đổi thì viết version mới.
- **Tương thích ngược**: thêm cột nullable, bảng mới trước; xoá cột hay đổi kiểu chỉ làm khi không còn code nào đọc. Parquet cũng vậy: thêm cột là an toàn, đổi tên hay đổi kiểu cột làm vỡ người đọc file cũ.
- **Flyway hay Liquibase**: Flyway đơn giản (file SQL đánh số) nhưng undo chỉ có ở bản trả phí, nên thường viết version bù trừ; Liquibase có lệnh rollback, tự sinh cho createTable, addColumn, còn changeset SQL thuần thì phải tự viết phần rollback.

### Rollback ba lớp
1. **Code**: deploy lại image tag trước, mất vài phút.
2. **Schema**: nhờ expand-contract, code cũ chạy được trên schema mới nên thường không cần quay lui. Buộc phải gỡ thì viết migration bù trừ, không xoá tay dòng trong flyway_schema_history.
3. **Dữ liệu**: mỗi dòng ghi ra có **run_id** và ngày nghiệp vụ; sửa bằng cách xoá theo run_id rồi chạy lại đúng các ngày bị ảnh hưởng bằng bản đúng (với Parquet là ghi đè partition). Với bảng Oracle, Flashback Table về một thời điểm là lựa chọn bổ sung nếu bảng đã bật ROW MOVEMENT, undo còn giữ đủ và từ thời điểm đó bảng chưa có DDL đổi cấu trúc (như ADD cột ở V14).

### Ví dụ đời thực
Ở công ty hư cấu **Vạn Xuân Distribution**, bản mới thêm logic làm tròn số lượng đề xuất theo quy cách thùng. Staging chỉ có dữ liệu một tuần, không có SKU bán lẻ từng chiếc, nên lỗi không lộ. Sáng hôm sau trên prod, kiểm tra khối lượng báo tổng số lượng đề xuất tăng 38% so với trung bình 7 ngày: 3.120 dòng bị làm tròn lên 1 thùng thay vì 1 chiếc. Deploy lại image cũ mất 4 phút, xoá theo run_id và chạy lại ngày đó mất 9 phút, xong trước khi phòng mua duyệt đề xuất lúc 9 giờ. Sau sự cố, bộ ca biên có thêm SKU quy cách 1 chiếc và staging giữ đủ 3 tháng dữ liệu.

### Trả lời mẫu khi phỏng vấn
"Tôi coi mỗi môi trường là một tầng kiểm tra khác nhau. Trong CI và dev là dữ liệu nhỏ dựng tay với các ca biên. Staging là bản sao đã che dữ liệu nhạy cảm nhưng giữ đủ khối lượng và quan hệ khoá, để đo thời gian chạy, bộ nhớ và đối soát với output Oracle. Production chỉ nhận đúng image đã qua staging. Schema bảng đích tôi quản lý bằng Flyway hoặc Liquibase trong cùng repo, chạy thành một bước riêng trước khi deploy code. Với Oracle tôi lưu ý DDL tự commit, nên mỗi file migration chỉ một thay đổi, lỗi thì dọn tay rồi repair. Migration phải tương thích ngược: thêm cột nullable trước, xoá cột cũ sau vài release, để khi cần quay lui thì code cũ vẫn chạy. Rollback tôi tách ba lớp: code thì deploy lại tag cũ, schema thường không cần quay lui, còn dữ liệu sai thì xoá theo run_id và chạy lại đúng các ngày bị ảnh hưởng. Muốn làm được lớp cuối, mỗi dòng ghi ra phải có run_id và pipeline phải idempotent."

> Senior tip: Viết **runbook rollback dữ liệu** cho từng bảng đích ngay lúc thiết kế: khoá dùng để xoá, lệnh chạy lại, ai được duyệt, rồi diễn tập trên staging. Rollback code ai cũng nghĩ tới; rollback dữ liệu mới là phần làm mất cả buổi sáng nếu chưa chuẩn bị.`,
    follow: [
      'Bạn che (mask) dữ liệu nhà cung cấp và đơn giá thế nào mà vẫn giữ được phân bố để test hiệu năng có ý nghĩa?',
      'Migration Flyway trên Oracle lỗi ở giữa, flyway_schema_history ghi failed. Bạn xử lý từng bước ra sao?',
      'Cần đổi kiểu một cột trong bảng Parquet đã có 2 năm dữ liệu. Bạn làm thế nào để người đọc cũ không bị vỡ?'
    ],
    tags: ['environments', 'test-data', 'flyway', 'liquibase', 'schema-migration', 'rollback'],
    refs: [
      { type: 'doc', title: 'Oracle Database 19c SQL Language Reference: FLASHBACK TABLE', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/FLASHBACK-TABLE.html' }
    ]
  },
  {
    id: 'dataeng-013',
    topic: 'dataeng',
    level: 'mid',
    q: 'Cụm Hadoop on-premise của bộ phận kho báo NameNode dùng 85% heap và job Hive chậm dần, dù tổng dữ liệu không tăng nhiều. Bạn giải thích cách HDFS ghi và đọc file (block, replication, NameNode, DataNode), YARN chạy job ra sao, vì sao nhiều file nhỏ gây ra đúng hai triệu chứng này và bạn gộp file thế nào?',
    a: `**Tóm tắt:** HDFS chia file thành block (mặc định 128 MB), mỗi block 3 bản trên các DataNode; **NameNode giữ toàn bộ metadata trong RAM**, mỗi file dù chỉ 300 KB vẫn tốn một object file và một object block. Vì vậy hàng chục triệu file nhỏ làm **đầy heap NameNode** và **job chậm vì chi phí mở file, lập lịch task**. Cách xử lý: ngăn từ nguồn và chạy **compaction** trong từng partition.

### Ghi một file vào HDFS
~~~seq
title: Ghi một block với replication 3
actors: Client | NameNode | DN1 | DN2 | DN3
Client -> NameNode: create file, xin block mới
NameNode --> Client: block id + DN1, DN2, DN3
Client -> DN1: packet 64 KB
DN1 -> DN2: chuyển tiếp packet
DN2 -> DN3: chuyển tiếp packet
DN3 --> DN2: ack
DN2 --> DN1: ack
DN1 --> Client: ack
Client -> NameNode: complete file
~~~
Dữ liệu chảy theo **pipeline** giữa các DataNode; NameNode chỉ cấp block và ghi metadata. Bản sao mặc định: bản 1 trên node của người ghi (nếu đó là DataNode), bản 2 ở rack khác, bản 3 trên node khác cùng rack với bản 2, nên mất một node hay cả rack vẫn còn dữ liệu. Khi đọc, client hỏi NameNode vị trí block (đã sắp theo khoảng cách mạng) rồi **đọc thẳng từ DataNode** và kiểm tra checksum.

### NameNode và DataNode giữ liên lạc
- DataNode gửi **heartbeat** mỗi 3 giây và **block report** đầy đủ định kỳ (mặc định 6 giờ, xen giữa là báo cáo tăng dần).
- Mất heartbeat khoảng **10,5 phút** thì DataNode bị coi là chết; NameNode ra lệnh chép lại các block thiếu bản sao.
- **Secondary NameNode không phải bản dự phòng**: nó chỉ gộp edit log vào fsimage (checkpoint). Chịu lỗi thật cần HA: NameNode active và standby, edit log chung qua JournalNode, ZooKeeper để tự chuyển đổi.

### YARN chạy một job
Client gửi ứng dụng (Spark, Hive on Tez, MapReduce) tới **ResourceManager**, nơi cấp container đầu tiên để chạy **ApplicationMaster**. ApplicationMaster xin thêm container (CPU, RAM), ưu tiên node đang giữ block cần đọc (**data locality**); **NodeManager** trên từng máy chạy container và kill container vượt giới hạn bộ nhớ. Scheduler (mặc định của Apache Hadoop là Capacity Scheduler) chia tài nguyên theo queue, ví dụ queue etl và queue adhoc.

### Vì sao file nhỏ gây đúng hai triệu chứng
- **Heap NameNode**: quy tắc kinh nghiệm là khoảng 150 byte cho mỗi object (file, thư mục, block). 10 triệu file, mỗi file một block, là 20 triệu object, khoảng 3 GB heap; cùng lượng dữ liệu đó ở dạng file 1 GB chỉ cần vài chục nghìn object. Heap lớn kéo theo GC pause dài, khởi động lại chậm.
- **Job chậm**: mỗi file phải hỏi NameNode, mở kết nối DataNode, đọc footer Parquet hoặc ORC. MapReduce tạo ít nhất một split cho mỗi file; Spark và Hive có gom file nhỏ vào một task (spark.sql.files.maxPartitionBytes, CombineHiveInputFormat) nhưng chi phí mở từng file vẫn còn.

### Gộp file (compaction)
| Cách | Dùng khi | Lưu ý |
|---|---|---|
| Spark đọc partition, repartition (kích thước / 256 MB), ghi thư mục tạm, đếm dòng rồi đổi tên | Mọi định dạng | Rename thư mục trên HDFS là thao tác metadata, rất nhanh |
| Hive INSERT OVERWRITE chính partition đó, bật hive.merge.* | Bảng Hive | hive.merge.smallfiles.avgsize quyết định khi nào gộp |
| ALTER TABLE ... CONCATENATE | Chỉ ORC và RCFile | Không dùng được cho Parquet |
| Hadoop Archive (HAR) | Dữ liệu lạnh hiếm đọc | Chỉ đọc, đọc chậm |

Quan trọng hơn gộp là **ngăn từ nguồn**: ghi theo lô lớn hơn, partition theo ngày thay vì ngày x kho, nhắm mỗi file từ 128 MB đến 1 GB.

### Ví dụ đời thực
Ở công ty hư cấu **Cẩm Tú Logistics**, job đồng bộ tồn kho chạy 5 phút một lần, ghi một file cho mỗi kho trong 120 kho, partition theo ngày và kho. Sau 2 năm, bảng có khoảng 25 triệu file trung bình 350 KB (cả cụm 31 triệu); NameNode dùng 85% heap 16 GB, full GC làm cụm khựng 20–40 giây mỗi ngày vài lần, báo cáo tồn kho tháng mở hơn 1 triệu file, chạy 41 phút. Team đổi partition chỉ theo ngày, gom dữ liệu ghi theo giờ, compaction hằng đêm cho ngày hôm trước và gộp dữ liệu cũ trong 2 tuần. Bảng còn khoảng 34.000 file, heap NameNode xuống khoảng 38%, báo cáo tháng mở khoảng 1.400 file, chạy 2 phút 30 giây.

### Trả lời mẫu khi phỏng vấn
"HDFS chia file thành block 128 MB, mỗi block ba bản trên các DataNode, thường trải trên hai rack. Khi ghi, NameNode chỉ cấp block và danh sách DataNode, dữ liệu chảy theo pipeline giữa các DataNode; khi đọc, client lấy vị trí block từ NameNode rồi đọc thẳng từ DataNode. Với YARN, ResourceManager cấp container, mỗi ứng dụng có ApplicationMaster xin thêm container gần dữ liệu, NodeManager chạy container. Điểm mấu chốt là NameNode giữ mọi file và block trong RAM, khoảng 150 byte mỗi object, nên hàng chục triệu file nhỏ làm đầy heap và gây GC pause, còn job phải mở từng file và lập lịch rất nhiều task nên chậm dù dữ liệu không tăng. Tôi xử lý hai hướng: ngăn từ nguồn bằng cách ghi theo lô lớn hơn, partition thô hơn, rồi chạy compaction hằng đêm gộp mỗi partition thành các file khoảng 256 MB, kiểm tra số dòng trước khi hoán đổi thư mục."

> Senior tip: Đưa **kích thước file trung bình mỗi partition** vào metric của pipeline, cảnh báo khi xuống dưới khoảng 32 MB. Small files tích tụ âm thầm; phát hiện sớm chỉ cần sửa một job ghi, phát hiện muộn phải gộp lại hàng chục triệu file.`,
    follow: [
      'DataNode chết đúng lúc client đang ghi theo pipeline thì HDFS xử lý thế nào?',
      'Vì sao Secondary NameNode không giúp chịu lỗi? HA của NameNode hoạt động ra sao?',
      'Compaction một partition đang có người đọc có rủi ro gì, và bạn hoán đổi thư mục an toàn thế nào?'
    ],
    tags: ['hadoop', 'hdfs', 'namenode', 'yarn', 'small-files', 'compaction'],
    refs: [
      { type: 'doc', title: 'Apache Hadoop: HDFS Architecture', url: 'https://hadoop.apache.org/docs/stable/hadoop-project-dist/hadoop-hdfs/HdfsDesign.html' },
      { type: 'doc', title: 'Apache Hadoop YARN', url: 'https://hadoop.apache.org/docs/stable/hadoop-yarn/hadoop-yarn-site/YARN.html' }
    ]
  },
  {
    id: 'dataeng-014',
    topic: 'dataeng',
    level: 'senior',
    q: 'Bảng lịch sử dòng đơn hàng 2,4 TB dạng Parquet trên Hive được cả Spark SQL lẫn vài job Polars dùng. Bạn thiết kế partition và bucketing thế nào, metastore đóng vai trò gì, những bẫy nào hay gặp khi ghi đè partition, và khi nào job thật sự cần Spark trên cluster thay vì Polars?',
    a: `**Tóm tắt:** **Partition** chia bảng thành thư mục theo cột hay lọc (ngày) để bỏ qua cả thư mục khi đọc; **bucketing** chia dữ liệu theo hash của khoá join (sku_id) để Spark join hai bảng cùng bucket **không cần shuffle**. **Metastore** là danh bạ chung cho mọi engine SQL; Polars không đọc nó. Bẫy nặng nhất là ghi đè ở chế độ static làm mất cả bảng. Cần Spark trên cluster khi dữ liệu sau lọc vượt một máy hoặc join lớn với lớn; vài chục GB thì Polars thường nhanh và rẻ hơn.

### Ai đọc metastore
~~~flow
title: Engine nào dùng metastore
dir: TB
bi((Analyst, BI)) -> sql[Spark SQL, Hive]
etl[Job Spark ETL] -> hms[(Hive Metastore)]: đăng ký partition
sql -> hms: schema, partition, bucket
sql -> files[(Parquet trên HDFS hoặc S3)]
etl -> files
pl[Job Polars] -> files: đọc thẳng đường dẫn
~~~
Metastore lưu metadata trong một RDBMS (MySQL, PostgreSQL), phục vụ qua Thrift; trên AWS có thể thay bằng Glue Data Catalog. **Polars bỏ qua metastore**: nó suy partition từ đường dẫn dt=... và không biết bucket, nên partition chưa đăng ký thì SQL không thấy nhưng Polars vẫn thấy, hai bên lệch số.

### Partition: chọn cột thế nào
- Cột **hay có trong WHERE**, cardinality thấp đến vừa: order_date. Thêm sku_id hay store_id vào partition bên cạnh ngày sinh hàng trăm nghìn thư mục nhỏ, metastore liệt kê chậm, lại thành small files.
- Mỗi partition nên từ vài trăm MB trở lên: 2,4 TB cho 3 năm là khoảng 2,2 GB mỗi ngày nên partition theo ngày là hợp; nếu chỉ 50 MB mỗi ngày thì theo tháng.
- Spark 3 có **dynamic partition pruning**: join bảng fact theo ngày với bảng lịch đã lọc (chỉ ngày cuối tháng), Spark lọc partition fact ngay lúc chạy.

### Bucketing: khi nào đáng
~~~text
# PySpark: bucket theo khoá join; bucketBy bắt buộc đi với saveAsTable
(order_lines
    .repartition(64, "sku_id")      # mỗi task giữ đúng 1 bucket, tránh 64 file mỗi task
    .write.bucketBy(64, "sku_id").sortBy("sku_id")
    .mode("overwrite")
    .saveAsTable("scm.order_lines_b64"))
# Join với bảng cũng bucket 64 theo sku_id: explain() không còn Exchange (shuffle)
~~~
- Thông tin bucket nằm trong metastore nên phải dùng saveAsTable; gọi bucketBy rồi ghi .parquet(path) thì Spark báo AnalysisException.
- Đáng khi **hai bảng lớn join cùng một khoá lặp lại hằng ngày**; bảng vài chục MB thì broadcast join đơn giản hơn.
- Spark và Hive băm bucket theo cách khác nhau, nên chọn một engine làm chủ bảng.

### Bẫy khi ghi đè partition
~~~text
# Mặc định partitionOverwriteMode = static: overwrite kèm partitionBy
# XOÁ mọi partition cũ dưới đường dẫn, chỉ còn các ngày vừa ghi
spark.conf.set("spark.sql.sources.partitionOverwriteMode", "dynamic")
(daily.write.mode("overwrite").partitionBy("order_date")
      .parquet("hdfs:///lake/scm/order_lines"))   # chỉ thay các ngày có trong daily
~~~
Hai bẫy khác: ghi file xong nhưng **quên đăng ký partition** (SQL thiếu dữ liệu mới, Polars thì có); và **đổi kiểu cột** ở file mới trong khi metastore vẫn khai báo kiểu cũ: truy vấn lỗi khi đọc tới file mới, còn sửa metastore sang kiểu mới thì lại lỗi ở file cũ.

### Khi nào thật sự cần cluster
| Tình huống | Chọn |
|---|---|
| Đọc vài chục GB sau khi lọc partition và cột, chủ yếu aggregate | Polars một máy |
| Join hai bảng hàng trăm GB trở lên, không vừa RAM | Spark: shuffle phân tán, AQE xử lý skew |
| Nhiều analyst, BI cùng truy vấn SQL trên lake | Engine SQL dùng chung qua metastore |
| Job nhiều giờ cần chạy lại từng task khi node chết | Spark |

### Ví dụ đời thực
Ở công ty hư cấu **Thuận Phong Retail**, bảng order_lines ban đầu partition theo ngày và cửa hàng: 1.100 ngày x 340 cửa hàng, khoảng 374.000 partition trung bình 6 MB; riêng bước liệt kê partition mất hơn 1 phút. Một job backfill ghi đè ở chế độ static xoá sạch 3 năm dữ liệu, team mất nửa ngày khôi phục từ HDFS snapshot của đêm trước. Sau đó bảng chỉ partition theo ngày (khoảng 2,2 GB mỗi partition), chế độ dynamic thành mặc định, hai bảng join hằng đêm được bucket 64 theo sku_id: job đối chiếu đơn hàng với tồn kho giảm từ 48 xuống 19 phút. Job tổng hợp doanh số tháng (đọc 9 GB sau khi lọc) chuyển sang Polars, chạy 3 phút trên một máy 64 GB RAM.

### Trả lời mẫu khi phỏng vấn
"Tôi partition theo cột hay lọc, cardinality vừa phải, ở đây là ngày đặt hàng, để mỗi partition vài trăm MB trở lên; partition theo cửa hàng hay SKU chỉ tạo hàng trăm nghìn thư mục nhỏ. Bucketing tôi chỉ dùng khi hai bảng lớn join cùng một khoá hằng ngày: bucket cùng số lượng theo sku_id thì Spark join không cần shuffle. Metastore là danh bạ chung về schema, vị trí và partition cho mọi engine SQL; Polars đọc thẳng đường dẫn, nên partition phải được đăng ký đúng lúc để hai bên thấy cùng dữ liệu. Bẫy tôi luôn kiểm tra là chế độ ghi đè: Spark mặc định static, ghi đè kèm partitionBy có thể xoá cả bảng, nên tôi đặt dynamic. Dữ liệu sau khi lọc vừa một máy và chủ yếu là aggregate thì tôi dùng Polars; join lớn với lớn, nhiều người cùng truy vấn SQL, hay job dài cần chịu lỗi từng task thì dùng Spark trên cluster."

> Senior tip: Bật **HDFS snapshot** (hoặc versioning trên object storage) cho thư mục bảng quan trọng trước khi để job ghi đè chạy tự động. Spark xoá file qua API của Hadoop nên không đi qua thùng rác; snapshot là đường lui rẻ nhất khi ghi đè sai.`,
    follow: [
      'Vì sao bucket của Spark và của Hive không dùng chung được? Bạn chọn engine làm chủ bảng thế nào?',
      'Dynamic partition pruning hoạt động ra sao và khi nào nó không kích hoạt?',
      'Bảng đang có 300.000 partition nhỏ trên production. Bạn chuyển sang partition thô hơn mà không làm gián đoạn người đọc thế nào?'
    ],
    tags: ['hive', 'spark-sql', 'partitioning', 'bucketing', 'metastore', 'polars'],
    refs: [
      { type: 'doc', title: 'Spark SQL: Generic Load/Save Functions (bucketing, sorting, partitioning)', url: 'https://spark.apache.org/docs/latest/sql-data-sources-load-save-functions.html' }
    ]
  },
  {
    id: 'dataeng-015',
    topic: 'dataeng',
    level: 'senior',
    q: 'Công ty muốn đưa cụm Hadoop 40 node on-premise (Hive, Spark, 600 TB dữ liệu trên HDFS) lên cloud. Bạn so sánh các dịch vụ managed như EMR, Dataproc, HDInsight ở mức kiến trúc thế nào, vì sao nên tách compute khỏi storage, autoscaling hoạt động ra sao và bạn tối ưu chi phí bằng cách nào?',
    a: `**Tóm tắt:** EMR, Dataproc và HDInsight đều dựng sẵn Hadoop, Spark, Hive; khác nhau ở lớp lưu trữ, metastore và cách co giãn. Kiến trúc nên chọn: **dữ liệu trên object storage, metastore ở ngoài, cluster chỉ là compute tạm thời**, bật khi có job, co giãn theo tải YARN, xoá khi xong.

### So sánh ở mức kiến trúc
| Khía cạnh | Amazon EMR | Google Dataproc | Azure HDInsight |
|---|---|---|---|
| Lưu trữ chính | S3 qua EMRFS (s3://) | Cloud Storage (gs://) | ADLS Gen2 (abfs://) |
| Metastore ngoài cluster | Glue Data Catalog hoặc Hive metastore trên RDS | Dataproc Metastore | Hive metastore trên Azure SQL Database |
| Node để co giãn | Task node, không lưu HDFS | Secondary worker, không lưu HDFS, mặc định preemptible | Worker node, autoscale theo tải hoặc lịch |
| Không cần cluster Hadoop riêng | EMR Serverless, EMR on EKS | Bản serverless | HDInsight on AKS đã ngừng từ 31/01/2025 |

Google đã đổi tên Dataproc (cả bản serverless) thành Managed Service for Apache Spark, lệnh gcloud dataproc vẫn dùng được. Chọn theo cloud công ty đang dùng (mạng, IAM, hợp đồng), không theo tên dịch vụ.

### Vì sao tách compute khỏi storage
- **On-premise, CPU và đĩa bị trói vào nhau**: 600 TB với replication 3 cần khoảng 1,8 PB đĩa thô, cluster phải chạy 24/7 vì dữ liệu nằm trong nó dù chỉ bận vài giờ đêm.
- **Trên object storage**, độ bền do nhà cung cấp lo, trả theo GB đã lưu; cluster thành **không trạng thái**: xoá sau job, nhiều cluster dùng chung dữ liệu, nâng phiên bản Spark bằng cách tạo cluster mới.
- **Metastore phải ở ngoài** để định nghĩa bảng và partition còn nguyên khi cluster bị xoá.
- **Cái giá phải trả**: mất data locality; mỗi request GET, LIST đều tính tiền nên file nhỏ càng đắt; rename trên S3, GCS là copy rồi xoá, nên commit output kiểu HDFS chậm và không nguyên tử, cần committer cho object storage (ví dụ EMRFS S3-optimized committer) hoặc table format như Apache Iceberg.

~~~flow
af((Airflow)) -> create[Tạo cluster cho job đêm]
create -> spark[Chạy Spark job]
spark -> store[(S3, GCS hoặc ADLS)]: đọc, ghi Parquet
spark -> meta[(Metastore dùng chung)]: thêm partition
spark -> del[Xoá cluster khi xong]
sqlq[Engine SQL cho analyst] -> store
sqlq -> meta
group Cluster tạm thời: create, spark, del
~~~

### Autoscaling hoạt động thế nào
Bộ co giãn đọc chỉ số YARN: còn container chờ (pending memory) thì thêm node, node rảnh đủ lâu thì bớt; Spark dynamic allocation xin thêm executor khi nhiều task chờ. Ba điểm hay bị bỏ qua:
- **Bớt node phải graceful**: YARN chờ container đang chạy xong trong một khoảng timeout; node bị rút làm mất dữ liệu shuffle, Spark phải tính lại stage trước đó.
- **Chỉ co giãn loại node không lưu HDFS** (task node, secondary worker). Rút node có HDFS buộc HDFS chép lại block, rất chậm.
- **Spot, preemptible bị thu hồi bất cứ lúc nào** (AWS báo trước 2 phút): chỉ dùng cho node co giãn, giữ master và core ở on-demand. Autoscaling cũng không chữa được skew.

### Tối ưu chi phí
| Đòn bẩy | Cách làm | Lưu ý |
|---|---|---|
| Cluster tạm thời | Tạo theo luồng job, tự xoá khi rảnh (EMR auto-termination, Dataproc scheduled deletion) | Mất vài phút khởi động |
| Spot cho node co giãn | Nhiều loại máy để không bị thu hồi cùng lúc | AWS nêu mức giảm tới 90% so với on-demand |
| Mạng | S3 gateway endpoint thay vì đi qua NAT gateway | NAT tính phí theo GB xử lý |
| Tag chi phí | Theo team, job; budget và cảnh báo | Không đo thì không giảm được |

### Ví dụ đời thực
Công ty hư cấu **Hải Vân Trading** chạy 40 node 24/7, CPU trung bình 22%, bận chủ yếu 01:00–05:00. Chuyển nguyên trạng (40 máy ảo kèm đĩa HDFS) được ước tính đắt hơn on-premise 30%. Team thiết kế lại: dữ liệu lên S3, bảng trong Glue Data Catalog, cluster đêm gồm 6 core node on-demand và tối đa 30 task node Spot với managed scaling, tự xoá sau job. Chi phí compute giảm 58% so với chuyển nguyên trạng; job đêm chậm hơn 12% vì mất data locality nhưng vẫn xong trước 05:30. Tháng đầu có hai lần Spot bị thu hồi hàng loạt, team chuyển sang instance fleet nhiều loại máy, cho phép dùng on-demand khi không xin được Spot.

### Trả lời mẫu khi phỏng vấn
"Ở mức kiến trúc, EMR, Dataproc và HDInsight đều cho tôi Hadoop, Spark, Hive dựng sẵn; khác nhau ở lớp lưu trữ, metastore và cách co giãn, nên tôi chọn theo cloud công ty đang dùng. Điều cần đổi là mô hình: on-premise, dữ liệu nằm trong HDFS nên cluster phải chạy 24/7. Lên cloud, tôi đưa dữ liệu ra object storage, metastore ra ngoài, để cluster thành compute tạm thời: Airflow tạo cluster, chạy job rồi xoá. Đổi lại là mất data locality và mỗi request đều tốn tiền, nên Parquet, partition và gộp file nhỏ càng quan trọng. Autoscaling dựa trên YARN: còn container chờ thì thêm node, rảnh thì bớt theo kiểu graceful. Node co giãn tôi chọn loại không lưu HDFS và chạy Spot, vì mất node chỉ phải tính lại task. Về chi phí, tôi đo mức dùng YARN thực tế trước, rồi dùng cluster tạm thời, Spot cho phần co giãn, đọc ít byte và gắn tag chi phí theo team."

> Senior tip: Trước khi ước tính chi phí cloud, xuất biểu đồ vCore và memory YARN đã dùng theo giờ trong 30 ngày. Cụm on-premise thường chỉ bận vài giờ mỗi đêm; biểu đồ đó là lập luận mạnh nhất cho cluster tạm thời và giúp tránh ký cam kết dùng dài hạn cho cả 40 node.`,
    follow: [
      'Mất data locality khi đọc từ object storage ảnh hưởng hiệu năng thế nào và bạn bù lại bằng gì?',
      'Làm sao để job Spark chịu được việc Spot instance bị thu hồi giữa chừng?',
      'Khi nào bạn vẫn giữ một cluster chạy lâu dài thay vì cluster tạm thời?'
    ],
    tags: ['cloud', 'emr', 'dataproc', 'hdinsight', 'autoscaling', 'cost-optimization'],
    refs: [
      { type: 'doc', title: 'Amazon EMR: primary, core, and task nodes', url: 'https://docs.aws.amazon.com/emr/latest/ManagementGuide/emr-master-core-task-nodes.html' },
      { type: 'doc', title: 'Amazon EMR: Using managed scaling', url: 'https://docs.aws.amazon.com/emr/latest/ManagementGuide/emr-managed-scaling.html' },
      { type: 'doc', title: 'Google Cloud: Managed Service for Apache Spark (Dataproc) secondary workers', url: 'https://docs.cloud.google.com/managed-spark/docs/concepts/compute/secondary-vms' }
    ]
  },
  {
    id: 'dataeng-016',
    topic: 'dataeng',
    level: 'senior',
    q: 'Bạn thay 25 job cron trên máy chủ Oracle bằng Airflow. Hãy giải thích DAG, task, dependency, retry, logical date, catchup và backfill; vì sao task phải idempotent; và những bẫy nào khiến cùng một ngày dữ liệu bị chạy trùng (cron chồng nhau, chạy tay, retry, job cũ chưa tắt)?',
    a: `**Tóm tắt:** Airflow mô tả pipeline thành **DAG** gồm các **task** nối bằng dependency; scheduler tạo một run cho mỗi mốc lịch, lo retry, catchup và backfill. Vì một ngày dữ liệu có thể chạy nhiều lần, mọi task phải **idempotent**: chạy lại bao nhiêu lần cũng ra một kết quả.

### Các khái niệm cốt lõi
- **DAG** khai báo lịch, start_date, tham số mặc định; **task** là một bước; {{extract >> load}} nghĩa là load chỉ chạy khi extract thành công.
- **Retry** chạy lại **cả task**, nên task đã ghi một nửa phải ghi đè được, không cộng dồn.
- **Logical date**: Airflow 2 với lịch cron (CronDataIntervalTimetable) chạy **sau khi** khoảng dữ liệu kết thúc (run 02:00 ngày 02/12 xử lý khoảng bắt đầu 02:00 ngày 01/12), logical date là đầu khoảng; Airflow 3 mặc định dùng CronTriggerTimetable, logical date là lúc kích hoạt. Vì vậy hãy tính ngày nghiệp vụ tường minh.
- **Catchup**: bật DAG thì scheduler tạo run cho mọi khoảng chưa chạy kể từ start_date; Airflow 2 mặc định bật, Airflow 3 mặc định tắt.
- **Backfill**: chạy lại có chủ đích một khoảng ngày (Airflow 2: airflow dags backfill; Airflow 3: do scheduler quản lý, tạo từ CLI, UI hoặc API), luôn kèm giới hạn song song.

### DAG mẫu (Airflow 3)
~~~text
from datetime import date, timedelta
from zoneinfo import ZoneInfo
import pendulum
from airflow.sdk import dag, task      # Airflow 2: from airflow.decorators
VN = ZoneInfo("Asia/Ho_Chi_Minh")

@dag(schedule="0 2 * * *",             # 02:00 theo timezone của start_date
     start_date=pendulum.datetime(2026, 12, 1, tz="Asia/Ho_Chi_Minh"),
     catchup=False,                    # không chạy bù
     max_active_runs=1,                # không chồng run
     params={"day": ""},               # chạy tay: truyền ngày
     default_args={"retries": 3, "retry_delay": timedelta(minutes=10)})
def stock_daily():
    @task(pool="oracle_pool")          # giới hạn session Oracle
    def extract(params=None, data_interval_end=None) -> str:
        if params["day"]:
            day = date.fromisoformat(params["day"])
        elif data_interval_end is not None:   # 02:00 ngày D+1 xử lý ngày D
            day = (data_interval_end.astimezone(VN) - timedelta(days=1)).date()
        else:
            raise ValueError("Chạy tay phải truyền params day")
        load_raw(day)                  # ghi đè raw/dt=day, không append
        return day.isoformat()
    @task
    def publish(day: str) -> None:
        publish_curated(day)           # ghi tạm rồi thay partition
    publish(extract())

stock_daily()
~~~

### Vì sao phải idempotent: các bẫy chạy trùng
| Bẫy | Điều xảy ra | Cách chặn |
|---|---|---|
| Job chạy lâu hơn chu kỳ | Hai lần chạy chồng nhau | Cron: flock -n; Airflow: max_active_runs=1 |
| Chạy tay khi lịch đang chạy | Hai run cùng xử lý một ngày | Ghi đè theo ngày; khoá (job, ngày) trong bảng audit |
| Retry sau khi đã ghi một nửa | Append lần hai làm nhân đôi | Ghi đè partition, hoặc DELETE rồi INSERT trong một transaction |
| Worker mất heartbeat | Task chạy lại khi tiến trình cũ có thể vẫn ghi | Ghi thư mục tạm theo lần thử, bước cuối mới thay partition |
| Job cũ chưa tắt | Crontab, DBMS_SCHEDULER cũ chạy song song DAG | Disable, ghi vào checklist cut-over |

So với cron (chỉ biết giờ, lỗi lúc 3 giờ sáng không ai biết), Airflow thêm dependency, retry, cảnh báo, lịch sử và backfill, đổi lại phải vận hành scheduler, metadata DB và worker.

### Ví dụ đời thực
Công ty hư cấu **Đại Dương Kho Vận** chuyển 25 job sang Airflow 2.10. Tuần đầu, báo cáo tồn kho cuối ngày bị nhân đôi vì dòng crontab cũ chưa xoá. Tuần sau, một DAG mới đặt start_date đầu năm và để catchup mặc định: scheduler lần lượt tạo hơn 330 run, 16 run chạy song song (mặc định của max_active_runs) mở khoảng 40 session Oracle, hệ thống bán hàng chậm 15 phút. Team sửa: checklist cut-over bắt buộc tắt job cũ, catchup=False và max_active_runs=1 cho mọi DAG, pool oracle_pool 8 slot, load ghi đè theo ngày. Bốn tháng sau không còn sự cố chạy trùng; backfill 90 ngày cho báo cáo mới chạy 2 giờ 10 phút trong đêm.

### Trả lời mẫu khi phỏng vấn
"Tôi coi DAG là bản khai báo pipeline: task nối bằng dependency, scheduler tạo một run cho mỗi mốc lịch, task lỗi thì retry. Chỗ cần cẩn thận là ngày dữ liệu: Airflow 2 chạy sau khi khoảng dữ liệu kết thúc, logical date là đầu khoảng; Airflow 3 mặc định logical date là lúc kích hoạt, nên tôi tính ngày nghiệp vụ tường minh và cho truyền ngày khi chạy tay. Catchup là tự chạy bù từ start_date, Airflow 3 đã tắt mặc định; backfill là chạy lại có chủ đích một khoảng ngày, kèm giới hạn song song. Một ngày có thể chạy nhiều lần do retry, chạy tay hay backfill, nên mọi task phải idempotent: ghi đè partition theo ngày hoặc delete rồi insert trong một transaction, không append. Tôi chặn chạy trùng bằng max_active_runs bằng 1, pool giới hạn session Oracle và checklist cut-over bắt buộc tắt crontab cũ."

> Senior tip: Review DAG mới bằng năm câu: ngày nghiệp vụ lấy từ đâu, chạy lại hai lần có cùng kết quả không, catchup và start_date ra sao, giới hạn song song với nguồn thế nào, job cũ đã tắt chưa. Phần lớn sự cố Airflow nằm ở năm câu này, không ở code biến đổi.`,
    follow: [
      'Logical date và data interval khác nhau thế nào giữa Airflow 2 và Airflow 3? Code của bạn cần sửa gì khi nâng cấp?',
      'depends_on_past và max_active_runs giải quyết hai vấn đề khác nhau nào?',
      'Sensor chờ file từ hệ thống khác nên chạy ở chế độ nào để không giữ worker slot cả đêm?'
    ],
    tags: ['airflow', 'orchestration', 'cron', 'idempotent', 'backfill', 'catchup'],
    refs: [
      { type: 'doc', title: 'Apache Airflow: Dag Runs (catchup, backfill, data interval)', url: 'https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/dag-run.html' },
      { type: 'doc', title: 'Apache Airflow: Timetables', url: 'https://airflow.apache.org/docs/apache-airflow/stable/authoring-and-scheduling/timetable.html' }
    ]
  },
  {
    id: 'dataeng-017',
    topic: 'dataeng',
    level: 'senior',
    q: 'Chương trình migrate có hàng trăm job từ Oracle sang pipeline mới. Bạn xây một khung kiểm tra chất lượng và đối chiếu dùng chung cho mọi job thế nào: các tầng đếm dòng, checksum, tổng theo nhóm, golden dataset và vận hành shadow run hằng ngày để biết job nào đủ điều kiện chuyển?',
    a: `**Tóm tắt:** Không để mỗi dev tự viết notebook đối soát. Xây **một framework chạy theo file cấu hình của từng job**: so nhiều tầng từ rẻ đến đắt, chạy golden dataset trong CI, shadow mỗi đêm, và **điều kiện được chuyển viết thành luật**, không theo cảm nhận.

### Mỗi job khai báo, framework làm phần còn lại
~~~yaml
job: po_suggest
legacy_sql: sql/legacy/po_suggest.sql
new_path: s3://scm-lake/curated/po_suggest/dt={day}/
key: [warehouse_id, sku_id]
group_by: [warehouse_id]
measures:
  - {column: suggest_qty, tolerance: 0}
  - {column: suggest_amount, tolerance: 0.01}
checksum_columns: [sku_id, suggest_qty, suggest_amount]
pass_rule: {consecutive_green_days: 10, must_include: [month_end]}
~~~
Dung sai do nghiệp vụ duyệt qua review, không nằm trong đầu dev.

### Các tầng kiểm tra
| Tầng | So cái gì | Bắt được | Chi phí |
|---|---|---|---|
| Schema và khoá | Kiểu cột, khoá trùng, NULL | Đổi kiểu, join nhân bản dòng | Rất rẻ |
| Đếm dòng theo nhóm | COUNT theo ngày, kho | Mất hoặc thừa dòng | Rẻ |
| Tổng theo nhóm | SUM, MIN, MAX, có dung sai | Sai công thức, làm tròn | Rẻ |
| Checksum theo nhóm | Tổng dấu vân tay từng dòng | Giá trị bị tráo giữa các dòng | Trung bình |
| Diff từng dòng | Chỉ ở nhóm lệch | Đúng dòng, đúng cột sai | Đắt |
| Bất biến nghiệp vụ | Tồn đầu + nhập − xuất ± điều chỉnh = tồn cuối | Lỗi cả hai hệ thống cùng sai | Rẻ |

Vì sao cần checksum: SKU A có qty 10, SKU B có qty 20; pipeline mới join nhầm khoá nên ra A 20, B 10. Đếm dòng và tổng đều khớp, chỉ checksum mới lệch.

### Checksum giống nhau ở hai phía
ORA_HASH là hàm riêng của Oracle, nên dùng **thuật toán chuẩn** (MD5 qua STANDARD_HASH, có từ Oracle 12c) trên **cùng một chuỗi chuẩn hoá** ở hai phía, rồi cộng 8 ký tự hex đầu thành số để không phụ thuộc thứ tự dòng:
~~~sql
SELECT warehouse_id, COUNT(*) AS n,
       SUM(TO_NUMBER(SUBSTR(RAWTOHEX(STANDARD_HASH(
           sku_id || '|' || TO_CHAR(suggest_qty, 'FM999999999990') || '|' ||
           NVL(TO_CHAR(suggest_amount, 'FM999999999990.00'), '~'),
           'MD5')), 1, 8), 'XXXXXXXX')) AS fp
FROM   po_suggest
WHERE  biz_day = DATE '2026-12-01'
GROUP  BY warehouse_id;
~~~
~~~text
import hashlib
import polars as pl

def row_fp(sku: str, qty: int, amt) -> int:
    # Cùng chuỗi như phía Oracle; qty NOT NULL, amt là Decimal(18,2) hoặc None
    s = f"{sku}|{qty}|" + ("~" if amt is None else f"{amt:.2f}")
    return int(hashlib.md5(s.encode("utf-8")).hexdigest()[:8], 16)

df = pl.read_parquet("po_suggest/dt=2026-12-01/*.parquet")
fp: dict[str, int] = {}
for wh, sku, qty, amt in df.select(
        "warehouse_id", "sku_id", "suggest_qty", "suggest_amount").iter_rows():
    fp[wh] = fp.get(wh, 0) + row_fp(sku, qty, amt)   # so với cột fp của Oracle
~~~
Bẫy: chuỗi phải mã hoá giống nhau (database AL32UTF8 và Python UTF-8; cột NVARCHAR2 dùng bộ mã khác); số đọc thành Decimal, không phải float; TO_CHAR thiếu FM sẽ chèn khoảng trắng. Không dùng hash() của Polars: khác thuật toán và không ổn định giữa các phiên bản.

### Golden dataset và shadow run
- Golden dataset: snapshot đã ẩn danh của ngày đặc biệt (cuối tháng, kiểm kê, đổi giá) cộng ca biên dựng tay. Kết quả mong đợi sinh từ **code Oracle cũ**, không do code mới hay AI viết; muốn đổi phải qua PR ghi lý do và chủ nghiệp vụ duyệt. Chạy trong CI trước khi job vào shadow.
- Shadow: job mới chạy song song mỗi đêm vào schema shadow; sáng ra framework ghi bảng recon_result (job, ngày, tầng, số lệch, phân loại). Lệch **chưa giải thích** phải có người nhận trong ngày.
- **Đủ điều kiện chuyển** theo pass_rule: N ngày xanh liên tiếp, có cả kỳ cuối tháng; một ngày đỏ chưa giải thích thì đếm lại từ đầu.

### Ví dụ đời thực
Công ty hư cấu **Ngân Hà Distribution** migrate 180 job. Trước đó mỗi job tốn khoảng 2 ngày viết notebook đối soát; có framework, thêm một job chỉ mất khoảng 30 phút viết YAML, đối soát đêm cho 140 job chạy hết 35 phút. Tầng checksum bắt được 3 job có đếm dòng và tổng khớp nhưng 1.200 dòng bị tráo giá trị do join theo mã vạch thay vì sku_id. Bất biến tồn kho lộ ra một lỗi có sẵn trong code Oracle cũ (không trừ hàng trả nhà cung cấp) mà đối chiếu hai bên không thấy. Tỉ lệ ngày-job có lệch chưa giải thích giảm từ 14% xuống 2% sau 6 tuần.

### Trả lời mẫu khi phỏng vấn
"Với hàng trăm job, tôi không để mỗi người tự viết notebook đối soát. Tôi xây một framework chạy theo file YAML của từng job: khoá, cột nhóm, measure kèm dung sai, cột tính checksum và quy tắc đủ điều kiện chuyển. Framework so theo tầng từ rẻ đến đắt: schema và khoá, đếm dòng, tổng có dung sai, rồi checksum theo nhóm, vì tổng khớp vẫn có thể giấu việc tráo giá trị giữa các dòng. Checksum là MD5 trên cùng một chuỗi chuẩn hoá ở cả Oracle lẫn Python, cộng thành số để không phụ thuộc thứ tự dòng. Bất biến nghiệp vụ như cân bằng tồn kho bắt lỗi mà cả hai hệ thống cùng sai. Golden dataset lấy kết quả từ code Oracle cũ, có version, chạy trong CI. Mỗi đêm job chạy shadow, lệch chưa giải thích phải có người xử lý trong ngày, và job chỉ được chuyển khi đủ số ngày xanh liên tiếp, có cả kỳ cuối tháng."

> Senior tip: Theo dõi hằng tuần tỉ lệ ngày-job có lệch chưa giải thích và thời gian trung bình để giải thích một lệch. Khi thời gian này vượt 2 ngày, đừng đưa thêm job vào shadow: đội đang không theo kịp.`,
    follow: [
      'Vì sao đếm dòng và tổng đều khớp mà dữ liệu vẫn sai? Cho một ví dụ cụ thể.',
      'STANDARD_HASH bên Oracle và md5 bên Python cho kết quả khác nhau ở cột tên hàng tiếng Việt. Bạn điều tra theo thứ tự nào?',
      'Ai được phép thay đổi kết quả mong đợi trong golden dataset, và quy trình ra sao?'
    ],
    tags: ['reconciliation', 'data-quality', 'checksum', 'golden-dataset', 'shadow-run', 'migration'],
    refs: [
      { type: 'doc', title: 'Oracle Database 19c SQL Language Reference: STANDARD_HASH', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/STANDARD_HASH.html' }
    ]
  },
  {
    id: 'dataeng-018',
    topic: 'dataeng',
    level: 'lead',
    q: 'Ban giám đốc yêu cầu bạn, với vai trò Lead, trình bày kế hoạch chuyển 300 job PL/SQL chạy đêm trên Oracle sang Python trong 9 tháng với team 7 người, có dùng AI hỗ trợ. Bạn trình bày lộ trình thế nào: phân loại và ưu tiên, chia đợt, ước lượng năng lực bằng số liệu, chạy song song, cut-over và rollback theo đợt, kiểm soát AI và các chỉ số báo cáo?',
    a: `**Tóm tắt:** Trình bày kế hoạch như một bài toán năng lực có số đo: kiểm kê 3 tuần, **pilot đo tốc độ thật có và không có AI**, tính số dev-tuần cần, chỉ ra khoảng thiếu và đưa **phương án có giá**. Sau đó chuyển theo **đợt theo miền nghiệp vụ** với shadow, cut-over, rollback đã diễn tập, và báo cáo vài chỉ số cố định mỗi tuần.

### Giai đoạn và mốc
| Giai đoạn | Tuần | Đầu ra | Mốc |
|---|---|---|---|
| Kiểm kê, phân loại | 1–3 | 300 job còn 236 sau khi loại 64 job chết hoặc trùng: A 108, B 70, C 44, D 14 | M1: phạm vi được ký |
| Nền tảng và pilot | 4–7 | CI/CD, khung đối soát, Airflow; 12 job pilot | M2: có số đo tốc độ thật |
| Năm đợt chuyển | 8–34 | 222 job nhóm A, B, C qua shadow và cut-over | M3 tuần 18: 88 job; M4 tuần 24: 140; M5 tuần 34: 222 |
| Đóng chương trình | 35–39 | Hypercare đợt cuối, tắt job Oracle, quyết định nhóm D | M6: bàn giao |

### Ước lượng năng lực từ pilot
Tốc độ đo bằng số job đi đến "đối soát khớp" trên mỗi dev-tuần:

| Nhóm | Số job | Không AI | Có AI | Dev-tuần cần (có AI) |
|---|---|---|---|---|
| A: SQL thuần | 108 | 2,5 | 4,0 | 27 |
| B: analytic, MERGE | 70 | 1,4 | 2,0 | 35 |
| C: PL/SQL nhiều logic | 44 | 0,7 | 0,8 | 55 |
| D: side effect | 14 | 0,5 | 0,5 | 28 |

- Nhóm A, B, C cần 117 dev-tuần, cộng 15% dự phòng là khoảng 135. AI tiết kiệm khoảng 39 dev-tuần, chủ yếu ở A (16) và B (15); ở C chỉ khoảng 8.
- Năng lực: 5 dev × 80% thời gian × 27 tuần (tuần 8–34) = 108 dev-tuần. **Thiếu khoảng 27 dev-tuần.**
- Nhóm D (28 dev-tuần, rủi ro cao) không nằm trong 9 tháng: đề xuất giữ trên Oracle hoặc tách thành dự án riêng.

Ba phương án cho ban giám đốc chọn: (1) thêm 1 dev từ tuần 8 (khoảng 22 dev-tuần), lead và QA nhận phần cấu hình đối soát để bù phần còn lại; (2) giữ team, lùi 20 job nhóm C có giá trị thấp nhất; (3) giữ team và phạm vi, chấp nhận trễ khoảng 7 tuần.

### Chia đợt theo miền nghiệp vụ
| Đợt | Miền | Số job | Tuần |
|---|---|---|---|
| 1 | Báo cáo tồn kho (gồm 12 job pilot) | 42 | 8–13 |
| 2 | Nhập kho, mua hàng | 46 | 12–18 |
| 3 | Xuất kho, đơn hàng | 52 | 17–24 |
| 4 | Kế hoạch bổ sung hàng | 44 | 23–30 |
| 5 | Còn lại | 38 | 29–34 |

Đợt rủi ro thấp đi trước để đội quen quy trình; các đợt gối nhau, đợt trước đang shadow thì đợt sau bắt đầu viết code. Mỗi đợt shadow tối thiểu 2 tuần và phải qua một kỳ cuối tháng; cut-over bằng cách đổi nguồn trong bảng cấu hình; job DBMS_SCHEDULER cũ chỉ disable, không drop, trong 2 tuần hypercare; rollback dưới 15 phút, diễn tập trước mỗi đợt. Lịch cut-over tránh ngày đóng sổ cuối tháng, kỳ kiểm kê cuối năm và Tết.

### Kiểm soát AI ở mức chương trình
- Chỉ dùng công cụ đã được duyệt; prompt chứa code và schema, **không chứa dữ liệu thật**.
- Prompt mẫu có version trong repo; PR có nhãn ai-assisted để đo riêng.
- AI không viết kết quả mong đợi của golden dataset và không được merge; PR có AI qua đúng các cổng như PR khác.
- Đo hằng tháng: tốc độ có và không AI theo nhóm, tỉ lệ qua đối soát ngay lần đầu, lỗi lọt sau cut-over.

### Báo cáo hằng tuần
Burn-up số job đã cut-over so với kế hoạch; tốc độ thực tế 4 tuần gần nhất và **ngày hoàn thành dự báo**; tỉ lệ lệch chưa giải thích; số lần rollback và lỗi lọt; giờ CPU Oracle ban đêm đã giảm; danh sách rủi ro, giả định, vấn đề, phụ thuộc (RAID).

### Ví dụ đời thực
Công ty hư cấu **Trúc Xanh Supply** chạy đúng khung này. Tuần 20, burn-up chậm 18% so với kế hoạch vì tốc độ nhóm C thực tế chỉ 0,6 job mỗi dev-tuần: sáu package trên 3.000 dòng chứa phần lớn logic. Lead đưa hai phương án có giá: tách sáu package thành job nhỏ và cho senior làm cặp với dev, hoặc lùi 15 job nhóm C. Ban giám đốc chọn phương án đầu. Kết quả: 216 trên 222 job cut-over xong ở tuần 36, 6 job còn lại xong tuần 38; 5 lần rollback, lần nào cũng dưới 15 phút; giờ CPU Oracle ban đêm giảm 61%. AI tăng tốc 40–60% ở nhóm A, B và chỉ khoảng 15% ở nhóm C, đúng như số đo pilot.

### Trả lời mẫu khi phỏng vấn
"Tôi trình bày kế hoạch như một bài toán năng lực có số đo. Ba tuần đầu kiểm kê và phân loại: 300 job còn 236 sau khi loại job chết, chia theo độ khó A, B, C, D. Bốn tuần tiếp theo dựng nền tảng và chạy pilot 12 job để đo tốc độ thật, có và không có AI. Từ số đo đó, nhóm A, B, C cần khoảng 135 dev-tuần tính cả dự phòng, trong khi 5 dev chỉ có khoảng 108, nên tôi nói rõ thiếu 27 dev-tuần và đưa ba phương án: thêm một người, lùi 20 job ít giá trị, hoặc trễ khoảng 7 tuần. Phần chuyển đổi chia năm đợt theo miền nghiệp vụ, mỗi đợt shadow ít nhất hai tuần qua một kỳ cuối tháng, job Oracle chỉ disable để rollback dưới 15 phút. AI được dùng có kiểm soát: không đưa dữ liệu thật, không viết kết quả mong đợi, PR qua cùng cổng, và đo hiệu quả theo từng nhóm. Mỗi tuần tôi báo cáo burn-up job đã cut-over, ngày hoàn thành dự báo, tỉ lệ lệch chưa giải thích và số lần rollback."

> Senior tip: Sau pilot, đừng hứa ngày theo cảm tính: ngày hoàn thành phải được tính lại mỗi tuần từ tốc độ thực tế. Khi lệch kế hoạch, hãy mang đến ban giám đốc hai hoặc ba phương án có giá (người, phạm vi, thời gian) thay vì chỉ báo trễ; người ra quyết định cần lựa chọn, không cần lời xin lỗi.`,
    follow: [
      'Ban giám đốc muốn rút xuống 6 tháng. Bạn trả lời bằng số liệu thế nào?',
      'Bạn đo hiệu quả thật của AI trong chương trình ra sao để không bị ảo tưởng năng suất?',
      'Với 14 job nhóm D, bạn dựa trên tiêu chí nào để quyết định giữ trên Oracle hay thiết kế lại?'
    ],
    tags: ['migration', 'planning', 'plsql', 'program-management', 'ai', 'cut-over'],
    refs: [
      { type: 'article', title: 'Martin Fowler: Strangler Fig', url: 'https://martinfowler.com/bliki/StranglerFigApplication.html' }
    ]
  },
{
  id: 'dataeng-019',
  topic: 'dataeng',
  level: 'senior',
  q: 'Trong dự án migrate Oracle, bạn cân nhắc dùng DuckDB thay vì hoặc bên cạnh Polars. Khi nào chọn DuckDB, lợi ích với người viết PL/SQL, và cơ chế xử lý khi dữ liệu vượt RAM?',
  a: `**Tóm tắt:** DuckDB là database phân tích nhúng (embedded OLAP), nói tiếng SQL và đọc Parquet trực tiếp; chọn khi nhóm quen SQL/PL/SQL, cần join nhiều bảng, hoặc dữ liệu vượt RAM vì DuckDB tự tràn đĩa. Polars nhanh cho transform Python, nên hai công cụ thường đi cùng nhau qua Arrow.

### Cơ chế bên trong
- DuckDB chạy trong cùng process Python, không daemon, không cần server. Nó là columnar vectorized engine: đọc theo cột, xử lý theo vector (mỗi chunk 2048 hàng theo mặc định) để tận dụng CPU cache.
- Vì là SQL engine, người viết PL/SQL chỉ cần học cú pháp DuckDB; JOIN, GROUP BY, window function quen thuộc.
- Đọc Parquet trực tiếp: {{duckdb.sql("SELECT * FROM 'orders.parquet'")}} không cần load vào RAM trước; nó push-down predicate và projection xuống file Parquet.
- Khi dữ liệu vượt RAM, DuckDB tự spill (tràn) ra đĩa tạm (temp directory) cho sort/hash aggregate; Polars collect() có thể hết RAM nếu phép toán không chạy streaming, cần lazy + streaming cho phép nào hỗ trợ. DuckDB có streaming execution tự động cho một số phép toán.

### So sánh / khi nào dùng
| Tiêu chí | DuckDB | Polars |
|---|---|---|
| Ngôn ngữ | SQL | Python DataFrame API |
| Đọc Parquet | trực tiếp, push-down predicate/projection | lazy scan, đọc theo cột; collect có thể hết RAM với phép lớn |
| Vượt RAM | spill tự động | cần lazy + streaming thủ công |
| Transform phức tạp (UDF) | SQL macro / Python UDF | linh hoạt hơn |
| Tích hợp Python | qua Arrow zero-copy | native |

### Khi nào dùng DuckDB
- Báo cáo có nhiều JOIN, aggregate phức tạp, nhóm quen SQL.
- Cần truy vấn file Parquet trên S3/local mà không ETL vào DB.
- Dữ liệu lớn hơn RAM nhưng vẫn một máy.

### Khi nào dùng cả hai
- Polars làm transform/clean, DuckDB làm analytics/join/report; trao đổi qua Arrow không copy.

### Pitfall production
- DuckDB mặc định một tiến trình ghi; nhiều process ghi cùng file sẽ lỗi. Dùng read-only mode cho reader.
- Temp directory phải đủ dung lượng; nếu đĩa đầy, query fail.
- Không thay database OLTP: DuckDB chỉ cho một tiến trình ghi tại một thời điểm (nhiều reader cùng lúc); không dùng cho transaction online write-heavy.

### Ví dụ đời thực
Pipeline migrate báo cáo tồn kho: file Parquet lớn hơn RAM. Polars collect() load hết vào bộ nhớ có thể OOM; chuyển sang DuckDB đọc trực tiếp và spill tạm ra đĩa. Kết quả đối soát khớp Oracle.

### Trả lời mẫu khi phỏng vấn
DuckDB là database phân tích nhúng, nói tiếng SQL và đọc Parquet trực tiếp. Tôi chọn DuckDB khi nhóm quen SQL, báo cáo nhiều join aggregate, hoặc dữ liệu lớn hơn RAM vì nó tự spill ra đĩa. Polars vẫn tốt cho transform Python. Hai công cụ thường kết hợp qua Arrow zero-copy: Polars transform rồi DuckDB query. Giới hạn quan trọng: DuckDB là OLAP embedded, một writer, không thay OLTP. Tôi luôn đặt temp directory trên đĩa đủ lớn và mở read-only cho các reader.

> Senior tip: benchmark với dữ liệu thật và đo spill; DuckDB nhanh nhưng không phải silver bullet cho mọi workload.
`,
  follow: ['DuckDB spill cơ chế hoạt động thế nào?', 'Khi nào Polars streaming thay DuckDB?', 'DuckDB concurrency model ra sao?']
},
{
  id: 'dataeng-020',
  topic: 'dataeng',
  level: 'senior',
  q: 'Làm sao trao đổi dữ liệu zero-copy giữa DuckDB và Polars qua Arrow? Viết ví dụ duckdb.sql(...).pl() và truy vấn thẳng DataFrame Polars bằng SQL.',
  a: `**Tóm tắt:** DuckDB và Polars chia sẻ Apache Arrow làm lingua franca; {{duckdb.sql(...).pl()}} trả DataFrame Polars mà không copy dữ liệu, và {{duckdb.sql("SELECT * FROM df")}} cho phép query DataFrame Polars bằng SQL. Zero-copy vì cùng memory layout Arrow.

### Cơ chế bên trong
- Apache Arrow là format cột in-memory chuẩn; cả DuckDB và Polars dùng Arrow làm internal representation.
- DuckDB Python API có phương thức {{.pl()}} chuyển kết quả query thành Polars DataFrame bằng cách expose Arrow buffers (không copy).
- Polars đăng ký DataFrame vào DuckDB connection như một view ảo qua Arrow C Data Interface; DuckDB đọc trực tiếp buffer của Polars.
- Vì không copy, chi phí chuyển đổi gần như bằng không (chỉ metadata).

### Ví dụ code
~~~python
import duckdb, polars as pl

# DuckDB -> Polars
df = duckdb.sql("SELECT region, SUM(qty) AS total FROM read_parquet('orders.parquet') GROUP BY region").pl()

# Polars -> DuckDB SQL
df2 = pl.read_parquet('products.parquet')
result = duckdb.sql("SELECT p.name, o.total FROM df2 p JOIN (SELECT region, SUM(qty) total FROM orders GROUP BY region) o ON p.region = o.region").pl()
~~~

### So sánh / khi nào dùng
- Dùng {{.pl()}} khi cần analytics SQL rồi transform tiếp bằng Polars.
- Dùng DuckDB query DataFrame khi cần SQL join trên dữ liệu đã clean trong Polars.
- Tránh copy bằng {{.df()}} (pandas) nếu không cần; pandas path có overhead.

### Pitfall production
- Schema mismatch: Arrow types phải khớp; Decimal/Date có thể khác precision → cast rõ ràng.
- Null handling: DuckDB và Polars xử lý null tương tự Arrow nhưng aggregate semantics có thể khác (COUNT vs SUM).
- Memory lifetime: Polars DataFrame phải còn sống khi DuckDB query; nếu GC thu hồi, query fail.

### Ví dụ đời thực
Pipeline reconciliation: Polars làm sạch đơn hàng, DuckDB join với extract Oracle qua Arrow, kết quả trả về Polars để xuất report; tránh qua pandas giảm bộ nhớ đỉnh đáng kể.

### Trả lời mẫu khi phỏng vấn
DuckDB và Polars dùng Apache Arrow chung, nên trao đổi zero-copy. Tôi gọi duckdb.sql(...).pl() để lấy DataFrame Polars từ query SQL mà không copy. Ngược lại, tôi đăng ký DataFrame Polars vào DuckDB connection và query bằng SQL trực tiếp. Điều này giúp kết hợp SQL analytics với Polars transform hiệu quả. Cần chú ý schema Arrow, null semantics và vòng đời bộ nhớ. Đây là pattern tôi dùng nhiều trong pipeline migrate.

> Senior tip: luôn kiểm tra schema Arrow trước khi join; cast Decimal về cùng precision để tránh mismatch.
`,
  follow: ['Arrow zero-copy có giới hạn gì?', 'Khi nào nên copy thay vì zero-copy?', 'DuckDB Python UDF performance ra sao?']
},
{
  id: 'dataeng-021',
  topic: 'dataeng',
  level: 'lead',
  q: 'Dùng DuckDB làm công cụ đối soát Oracle vs Polars trong dự án migrate. Thiết kế reconciliation pipeline, và giới hạn kiến trúc: một tiến trình ghi, không thay database OLTP.',
  a: `**Tóm tắt:** DuckDB làm reconciliation engine: đọc extract Oracle (CSV/Parquet) và output Polars, chạy SQL diff aggregate/count/checksum, xuất report mismatch. Giới hạn: embedded, single writer, không OLTP; không dùng cho transaction online hay concurrent writes.

### Cơ chế bên trong
- Reconciliation: so sánh source (Oracle) vs target (Polars output) theo aggregate (count, sum, checksum) và row-level diff trên sample.
- DuckDB đọc cả hai nguồn qua Arrow/Parquet, chạy SQL EXCEPT và aggregate.
- Output report mismatch với primary key và cột khác biệt.
- Chạy trong một process batch, không concurrent writes.

### Thiết kế pipeline
1. Extract Oracle → Parquet (partition theo ngày).
2. Polars transform → Parquet target.
3. DuckDB reconciliation: count/sum/checksum per partition; row-level diff top N mismatch.
4. Alert nếu mismatch > threshold; quarantine bad partitions.
5. Idempotent re-run: overwrite partition.

### Giới hạn kiến trúc
- Single writer: DuckDB không hỗ trợ nhiều process ghi cùng DB file; dùng read-only replicas hoặc separate DB per worker.
- Không OLTP: không có row-level locking, transaction isolation như Postgres; không dùng cho write-heavy online.
- Memory/disk: spill cần temp space; plan capacity.
- Concurrency: nhiều reader OK, writer độc quyền.

### So sánh / khi nào dùng
| Nhu cầu | DuckDB | Postgres/Oracle |
|---|---|---|
| OLAP batch | tốt | overkill |
| OLTP online | không | tốt |
| Concurrent writes | không | tốt |
| SQL analytics | tốt | tốt |

### Pitfall production
- Mở DB file read-write từ nhiều job → lock contention/corruption. Dùng read-only mode.
- Temp directory trên NFS → chậm; đặt local SSD.
- Checksum algorithm phải nhất quán (MD5/SHA256) giữa Oracle và DuckDB.

### Ví dụ đời thực
Reconciliation theo từng partition: DuckDB diff count/sum/checksum, phát hiện sai lệch (ví dụ do chuyển múi giờ), sửa Polars rồi chạy lại; không làm gián đoạn OLTP.

### Trả lời mẫu khi phỏng vấn
Tôi dùng DuckDB làm reconciliation engine trong migrate: extract Oracle và Polars output thành Parquet, DuckDB chạy SQL diff aggregate và row-level. Giới hạn quan trọng là embedded single writer và không OLTP, nên tôi không dùng cho transaction online. Tôi thiết kế read-only replicas, temp trên local SSD, và alert mismatch. Đây là pattern production-safe.

> Senior tip: reconciliation phải idempotent và có threshold; không alert từng row nhỏ.
`,
  follow: ['Reconciliation checksum strategy ra sao?', 'DuckDB read-only mode cấu hình thế nào?', 'Khi nào cần Postgres thay DuckDB?']
},
{
  id: 'dataeng-022',
  topic: 'dataeng',
  level: 'senior',
  q: 'Khi migrate bảng dimension sản phẩm/nhà cung cấp/kho từ Oracle sang data lake, bạn chọn SCD type 2. Thiết kế surrogate key, valid_from, valid_to, is_current và phát hiện thay đổi bằng hash các cột business. Giải thích vì sao và từng bước.',
  a: `**Tóm tắt:** SCD type 2 không UPDATE dòng cũ mà INSERT dòng mới với surrogate key mới, đóng dòng cũ bằng valid_to; phát hiện thay đổi bằng hash các cột business để biết khi nào cần tạo version mới.

### Vì sao không UPDATE
Nếu UPDATE, bạn mất lịch sử: báo cáo tồn kho tháng trước sẽ dùng giá/đơn vị mới, sai số. SCD type 2 giữ mọi version để truy vấn "tại thời điểm T sản phẩm có giá nào".

### Thiết kế bảng
| Cột | Ý nghĩa |
| surrogate_key | PK mới cho mỗi version (sequence/UUID) |
| business_key | mã sản phẩm (P-001) dùng join fact |
| attr_hash | SHA-256 của các cột business (name, category, unit, supplier) |
| valid_from | ngày bắt đầu hiệu lực (inclusive) |
| valid_to | ngày kết thúc (exclusive) hoặc 9999-12-31 cho current |
| is_current | cờ 'Y'/'N' tiện lọc (Oracle SQL không có kiểu BOOLEAN) |

### Phát hiện thay đổi bằng hash
1. Tính hash từ các cột business của staging mới.
2. So với hash của version current theo business_key.
3. Khác → đóng current (valid_to = ngày mới - 1, is_current=false) rồi insert version mới (valid_from = ngày mới, is_current=true).
4. Giống → bỏ qua (idempotent).

### Code SQL minh hoạ (Oracle)
~~~sql
MERGE INTO dim_product d
USING staging_product s
ON (d.business_key = s.business_key AND d.is_current = 'Y')
WHEN MATCHED AND d.attr_hash <> s.attr_hash THEN
  UPDATE SET d.valid_to = s.eff_date - 1, d.is_current = 'N'
WHEN NOT MATCHED THEN
  INSERT (surrogate_key, business_key, attr_hash, valid_from, valid_to, is_current)
  VALUES (seq.nextval, s.business_key, s.attr_hash, s.eff_date, DATE '9999-12-31', 'Y');
~~~

### Pitfall production
- Ngày hiệu lực (eff_date) từ nguồn có thể null/trễ → dùng COALESCE và log.
- Hash phải bao gồm đúng các cột business; thêm cột kỹ thuật làm hash đổi vô lý.
- Race condition hai job cùng xử lý → lock theo business_key hoặc partition.

### Ví dụ đời thực
Migration 12k SKU: mỗi đêm staging 300 thay đổi, hash phát hiện 45 version mới, đóng 45 dòng cũ, insert 45 dòng mới; báo cáo tồn kho theo ngày vẫn đúng.

### Trả lời mẫu khi phỏng vấn
Tôi thiết kế dimension với surrogate key và valid_from/valid_to/is_current. Phát hiện thay đổi bằng hash các cột business: nếu hash khác, đóng version cũ và insert version mới; nếu giống bỏ qua nên idempotent. MERGE INTO trên Oracle xử lý incremental; trên data lake tôi ghi lại partition Parquet bằng Polars. Cẩn thận ngày hiệu lực null và race condition. Đây là pattern SCD type 2 production-safe.

> Senior tip: luôn lưu attr_hash và eff_date nguồn để audit; reconciliation count version theo ngày.
`,
  follow: ['SCD type 1 khác gì type 2?', 'Làm sao xử lý late-arriving fact?', 'Surrogate key sinh thế nào khi migrate?']
},
{
  id: 'dataeng-023',
  topic: 'dataeng',
  level: 'senior',
  q: 'So sánh MERGE INTO trên Oracle với việc ghi lại partition Parquet bằng Polars cho SCD type 2. Xử lý bản ghi đến muộn (late-arriving) và backfill chạy lại an toàn (idempotent).',
  a: `**Tóm tắt:** Oracle MERGE xử lý incremental transactional; trên data lake thường ghi lại partition Parquet (overwrite partition) bằng Polars vì không có MERGE native. Late-arriving cần mở lại version đúng thời điểm; idempotent nhờ overwrite partition thay vì append.

### MERGE INTO Oracle
- Transactional, ACID, lock row.
- Phù hợp nguồn OLTP và job nhỏ.
- Khó scale khi partition lớn; cần index business_key+is_current.

### Ghi lại partition Parquet bằng Polars
- Không có UPDATE/DELETE hiệu quả trên Parquet → đọc partition, apply logic SCD, ghi đè partition (overwrite).
- Idempotent: chạy lại cùng input cho cùng output, không append trùng.
- Scale tốt cho batch lớn, rẻ trên object storage.

### Late-arriving (bản ghi đến muộn)
Ví dụ fact bán hàng ngày 10 đến ngày 12. Dimension version ngày 10 đã bị đóng do thay đổi ngày 11. Cần:
1. Tìm version dimension hiệu lực tại ngày 10 (valid_from <= 10 < valid_to).
2. Nếu không có → tạo version với valid_from = ngày đầu hiệu lực nguồn (backfill) hoặc mark unknown.
3. Cập nhật fact join theo surrogate key đúng thời điểm.

### Idempotent backfill
- Ghi đè theo partition (date) thay vì append.
- Dùng staging + checksum; nếu job fail giữa chừng, chạy lại không tạo duplicate.
- Lưu watermark (max eff_date đã xử lý) để incremental.

### Bảng trade-off
| Tiêu chí | Oracle MERGE | Parquet overwrite |
| Transactional | tốt | không |
| Scale batch | trung bình | tốt |
| Cost | cao | thấp |
| Idempotent | cần thiết kế | tự nhiên (overwrite) |

### Pitfall production
- Overwrite partition thiếu atomic → reader thấy partial; dùng temp partition + rename/swap.
- Late-arriving làm dimension version sai → reconciliation count.
- Watermark dùng max(updated_at) bỏ sót update muộn nếu clock skew.

### Ví dụ đời thực
Pipeline đêm: staging 50k SKU, Polars tính hash, overwrite partition date=2025-01-01 của dim_product; job fail giữa chừng → chạy lại, output giống; reconciliation count version khớp Oracle.

### Trả lời mẫu khi phỏng vấn
Trên Oracle tôi dùng MERGE INTO cho SCD type 2 vì transactional. Trên data lake, Parquet không update hiệu quả nên tôi đọc partition, áp dụng logic, overwrite partition bằng Polars; cách này idempotent và scale tốt. Late-arriving fact cần join version dimension đúng thời điểm, đôi khi backfill version. Cẩn thận atomic swap partition và watermark clock skew. Đây là pattern migrate production.

> Senior tip: overwrite partition + checksum là cách đơn giản nhất để đạt idempotent trên data lake.
`,
  follow: ['Làm sao đảm bảo atomic overwrite partition?', 'Watermark nào an toàn cho incremental?', 'Xử lý duplicate business key trong staging thế nào?']
},
{
  id: 'dataeng-024',
  topic: 'dataeng',
  level: 'lead',
  q: 'Bạn là Lead thiết kế pipeline SCD type 2 cho dimension sản phẩm/kho khi rời Oracle: idempotent backfill, late-arriving, reconciliation và vận hành. Trình bày kế hoạch và rủi ro.',
  a: `**Tóm tắt:** Lead phải thiết kế end-to-end: staging hash, SCD type 2 idempotent overwrite partition, xử lý late-arriving, reconciliation count/checksum, và runbook vận hành; rủi ro chính là clock skew, partial write, version sai.

### Kế hoạch
1. **Staging**: extract Oracle incremental theo watermark updated_at; validate null/invalid.
2. **Hash**: tính attr_hash từ cột business; lưu eff_date nguồn.
3. **SCD logic**: per business_key, so hash; đóng current nếu khác; insert version mới.
4. **Write**: overwrite partition theo date hiệu lực (atomic swap).
5. **Late-arriving**: job riêng reconciliation fact theo version đúng thời điểm; backfill dimension version nếu thiếu.
6. **Reconciliation**: count version, checksum hash giữa Oracle và lake; alert mismatch.
7. **Vận hành**: retry idempotent, dead-letter queue, monitoring watermark lag.

### Rủi ro và xử lý
- **Clock skew**: watermark max(updated_at) bỏ sót update muộn → dùng max(updated_at) + buffer window và reprocess N ngày.
- **Partial write**: overwrite partition không atomic → staging partition temp + swap.
- **Version sai do late-arriving**: reconciliation theo ngày; backfill version với valid_from ngày đầu nguồn.
- **Duplicate business key**: dedupe staging theo updated_at mới nhất.
- **Schema drift**: validate schema trước write; fail fast.

### Bảng trách nhiệm
| Thành phần | Mục tiêu |
| Staging | dữ liệu sạch, watermark |
| SCD job | version đúng, idempotent |
| Reconciliation | phát hiện lệch |
| Runbook | retry, backfill, alert |

### Pitfall production
- Không lưu history hash → không audit được vì sao version tạo.
- Backfill chạy append → duplicate version; luôn overwrite.
- Không alert watermark lag → dữ liệu stale không ai biết.

### Ví dụ đời thực
Lead trình bày: 12k SKU, 300 thay đổi/đêm, 45 version mới; job fail giữa chừng chạy lại idempotent; reconciliation count khớp; late-arriving fact 2% được xử lý bằng backfill. SLA dashboard cập nhật trước 6h sáng.

### Trả lời mẫu khi phỏng vấn
Tôi thiết kế pipeline SCD type 2 end-to-end: staging hash, overwrite partition idempotent, xử lý late-arriving bằng version đúng thời điểm và backfill, reconciliation count/checksum, runbook retry/alert watermark lag. Rủi ro chính là clock skew, partial write, version sai; tôi xử lý bằng buffer window, atomic swap partition và backfill. Đây là kế hoạch migrate production-ready.

> Senior tip: idempotent + reconciliation + runbook là ba trụ cột của data pipeline production.
`,
  follow: ['Làm sao đo watermark lag?', 'Backfill partition lớn thế nào an toàn?', 'Cách alert mismatch reconciliation?']
},
{
  id: 'dataeng-025',
  topic: 'dataeng',
  level: 'senior',
  q: 'Bạn phải backfill lại 6 tháng (khoảng 180 ngày) cho một DAG Airflow đang chạy hằng ngày, nguồn Oracle production vẫn phục vụ bán hàng. Bạn tổ chức backfill thế nào để không làm chậm báo cáo hằng ngày, cấu hình retry, cảnh báo SLA/Deadline Alerts và sensor ra sao, và kiểm tra thế nào để biết backfill đã đủ và đúng?',
  a: `**Tóm tắt:** Backfill chạy lại **cùng DAG theo ngày logic** nên task phải idempotent (ghi đè partition). Tách khỏi luồng daily bằng **pool riêng, giới hạn run song song, chia lô ngày** ngoài giờ cao điểm. Retry có timeout; cảnh báo dùng SLA (Airflow 2) hoặc Deadline Alerts (Airflow 3.1+); sensor nhả worker slot. Xong phải đối soát đủ 180 ngày.

### Vì sao backfill dễ làm hỏng run hằng ngày
Scheduler tạo một **DAG run cho mỗi ngày logic** và đẩy task vào executor như run thường, nên 180 ngày là 180 run cạnh tranh cùng pool, cùng Oracle với run đêm nay; không giới hạn thì mở nhiều session, CPU tăng và báo cáo sáng trễ SLA. Run cũ còn dùng **code DAG hiện tại**, nên sửa logic rồi backfill ngay sẽ áp logic mới cho quá khứ; hãy chốt code, test rồi chạy và không deploy giữa chừng. Catchup là tự chạy bù các ngày_logic bỏ lỡ, khác backfill có chủ ý; đặt catchup=False trên DAG backfill.

### Tách backfill khỏi luồng hằng ngày
| Cách | Ưu | Nhược |
|---|---|---|
| Cùng DAG, chạy tay theo ngày | Ít code | Chung pool, run hằng ngày dễ chờ |
| DAG backfill riêng, chung hàm task | Cô lập pool, lịch, cảnh báo | Phải giữ hai DAG đồng bộ |
| Chia lô ngày, chạy lần lượt | Kiểm soát tải tốt | Lâu hơn, cần theo dõi |

Tôi chọn DAG backfill riêng với pool {{oracle_backfill}} 4 slot, còn pool daily 8 slot. Chia 180 ngày thành 6 lô 30 ngày, chạy lô sau khi lô trước xanh; đặt {{max_active_runs=1}} để tránh 30 run mở cùng lúc. Khung DAG tối thiểu:

~~~text
import pendulum
from datetime import timedelta
from airflow.sdk import dag, task     # Airflow 3; Airflow 2 dùng airflow.decorators

@dag(schedule="0 2 * * *",
     start_date=pendulum.datetime(2026, 6, 1, tz="Asia/Ho_Chi_Minh"),
     catchup=False, max_active_runs=1,
     default_args={"pool": "oracle_backfill", "retries": 3,
                   "retry_delay": timedelta(minutes=5),
                   "retry_exponential_backoff": True,
                   "execution_timeout": timedelta(minutes=45)})
def stock_backfill():
    @task
    def run_day(day: str) -> None: ...   # ngày truyền qua params, không dùng now()
~~~

### Retry, timeout và cảnh báo
- {{retries=3}}, {{retry_delay}} vài phút, {{retry_exponential_backoff=True}} để lỗi mạng Oracle tự hồi, khoảng chờ tăng dần mỗi lần. Retry không chữa lỗi logic hay thiếu dữ liệu.
- Luôn đặt {{execution_timeout}}: task treo giữ slot cả đêm; hết timeout thì fail và vào retry.
- **Airflow 2**: gắn {{sla}} (timedelta) và {{sla_miss_callback}} khi run vượt mốc logical date. **Airflow 3.0 đã bỏ SLA**; từ 3.1 có **Deadline Alerts** (experimental, 3.2 thêm callback đồng bộ) với điểm tham chiếu, khoảng thời gian và callback. Cảnh báo gắn mốc nghiệp vụ như "báo cáo xong trước 06:00".
- Tách kênh cảnh báo daily và backfill: lỗi backfill không làm nhiễu production, daily trễ SLA vẫn kêu ngay.

### Sensor
- {{mode="poke"}} mặc định giữ **worker slot** suốt thời gian chờ, rất tốn khi 180 run cùng chờ.
- {{mode="reschedule"}} nhả slot giữa các lần poke; sensor **deferrable** đẩy việc chờ sang triggerer, giải phóng worker hoàn toàn. Đặt {{timeout}} và {{poke_interval}} hợp lý.
File cũ thường đã có nên sensor trả về ngay; nếu file ngày cũ không bao giờ đến, dùng {{soft_fail}} hoặc xử lý riêng để cả lô không bị chặn.

### Kiểm tra đã đủ và đúng
Ghi bảng audit: ngày logic, run_id, số dòng extract, số dòng load, thời gian, trạng thái. Sau mỗi lô, đối soát count, sum theo ngày với nguồn hoặc output Oracle cũ; lệch chưa giải thích thì dừng, không chạy lô tiếp. Khi xong phải kiểm tra **coverage**: mọi ngày trong 180 ngày đều có partition và đều xanh, không chỉ nhìn DAG thành công.

### Ví dụ đời thực
Công ty hư cấu **Tân Bình Logistics** cần backfill 180 ngày tồn kho, DAG có 12 task dùng chung pool 8 slot với báo cáo hằng ngày. Lần đầu chạy backfill với concurrency 16: Oracle CPU lên 95%, báo cáo sáng trễ 40 phút. Team đổi sang DAG backfill riêng dùng pool 4 slot, chia 6 lô 30 ngày, retry 3 lần có exponential backoff, timeout 45 phút, sensor deferrable và cảnh báo riêng. Backfill chạy 6 giờ 20 phút, gặp 2 lỗi mạng Oracle tự retry thành công; báo cáo hằng ngày không trễ. Đối soát count và sum theo ngày khớp 100% sau khi chạy bù 2 ngày thiếu file nguồn.

### Trả lời mẫu khi phỏng vấn
"Backfill với tôi là chạy lại 180 ngày logic bằng chính các hàm task đã idempotent, nhưng phải cô lập tài nguyên. Tôi tạo DAG backfill riêng dùng pool nhỏ, ví dụ 4 slot Oracle, chia lô 30 ngày, max_active_runs bằng 1, chạy ngoài giờ cao điểm để báo cáo hằng ngày vẫn đạt SLA. Task có retries 3 lần, retry delay tăng dần, execution timeout để không giữ slot vô hạn. Ở Airflow 2 tôi dùng SLA và sla_miss_callback; Airflow 3 đã bỏ SLA nên tôi dùng Deadline Alerts từ 3.1 kèm cảnh báo theo giờ nghiệp vụ, tách kênh backfill với production. Sensor tôi cấu hình reschedule hoặc deferrable để không giữ worker khi chờ file. Chạy xong mỗi lô tôi đối soát count, sum theo ngày và kiểm tra đủ coverage; thiếu ngày nào thì chạy bù ngày đó. Tôi cũng chốt code trước khi backfill vì run cũ dùng code DAG hiện tại."

> Senior tip: Trước khi backfill, đo thời gian một lô nhỏ và theo dõi CPU, số session Oracle để chọn pool; đặt theo cảm tính thường làm báo cáo hằng ngày trễ sáng đầu tuần.`,
  follow: [
    'Vì sao backfill 180 ngày có thể làm báo cáo hằng ngày trễ, và bạn cô lập bằng cách nào?',
    'Sensor mode reschedule khác sensor deferrable thế nào, khi nào chọn cái nào?',
    'SLA của Airflow 2 và Deadline Alerts của Airflow 3 khác nhau ra sao?'
  ],
  tags: ['airflow', 'backfill', 'sla', 'deadline-alerts', 'sensor', 'retry', 'orchestration']
},
{
  id: 'dataeng-026',
  topic: 'dataeng',
  level: 'senior',
  q: 'Job Spark 3.5 join bảng đơn hàng 1,2 TB với bảng khách hàng 3 GB. Một vài khách chiếm 35% số dòng nên một task chạy 42 phút trong khi task khác 2 phút. Bạn giải thích shuffle, AQE, skew join và chọn số partition thế nào; khi nào dùng salting hay broadcast và bẫy gì cần tránh?',
  a: `**Tóm tắt:** Join theo khoá phải **shuffle** để dòng cùng khoá về một partition; chi phí ở ghi shuffle file, truyền mạng và sort. **AQE** (mặc định từ Spark 3.2) gộp partition nhỏ (~64 MB), đổi sort-merge sang broadcast khi một bên đủ nhỏ và **tách partition skew** khi lớn hơn 5 lần median và trên 256 MB. Skew cực đoan như khoá chiếm 35% dòng cần salting; không ép broadcast bảng 3 GB.

### Shuffle xảy ra gì
Join hai bảng theo {{customer_id}}: Spark không ghép được hai dòng ở hai executor khác nhau. Stage map băm khoá thành N partition, ghi shuffle data và index xuống đĩa; stage reduce kéo các mảnh qua mạng về đúng task. Số task sau shuffle ban đầu bằng {{spark.sql.shuffle.partitions}} (mặc định **200**). Ít partition thì task lớn, spill và GC; nhiều quá thì overhead lập lịch.
- Chọn số partition ban đầu theo **tổng byte shuffle chia 128 MB** rồi để AQE gom. Ví dụ 320 GB chia 128 MB khoảng 2.500 task; đặt {{spark.sql.shuffle.partitions=4000}}.
- AQE có {{spark.sql.adaptive.advisoryPartitionSizeInBytes}} mặc định **64 MB**; {{spark.sql.adaptive.coalescePartitions.parallelismFirst}} mặc định **true** ưu tiên song song nên không gộp mạnh. Muốn gộp đúng target, cân nhắc {{parallelismFirst=false}}.
- {{repartition(n)}} gây shuffle toàn bộ; {{coalesce(n)}} chỉ giảm partition cục bộ, không cân bằng skew.

~~~text
spark.conf.set("spark.sql.shuffle.partitions", "4000")   # số ban đầu, AQE sẽ gộp
spark.conf.set("spark.sql.adaptive.advisoryPartitionSizeInBytes", "128m")
spark.conf.set("spark.sql.adaptive.coalescePartitions.parallelismFirst", "false")
orders = (spark.read.parquet("s3://lake/scm/orders/")
               .filter("order_date >= '2026-09-01'"))     # lọc partition trước
joined = orders.join(customers, "customer_id")             # 3 GB nên không broadcast
joined.explain("formatted")                                # xem AdaptiveSparkPlan, Exchange
~~~

### Vì sao một task chạy 42 phút
Hàm băm {{hash(customer_id) mod N}} đưa **toàn bộ** dòng của một khách vào cùng partition. Khách nóng chiếm 35% dòng làm một task nhận khối dữ liệu khổng lồ: đọc shuffle lớn, sort và spill, GC liên tục, task khác xong từ lâu phải chờ. Đây là **skew** phía dữ liệu, không phải thiếu executor. AQE tách partition skew trong **sort-merge join**: partition lớn hơn 5 lần median và trên 256 MB ({{skewedPartitionFactor=5}}, {{skewedPartitionThresholdInBytes=256MB}}) được chia nhỏ và nhân bản phần bên kia.

### Salting hay broadcast
| Cách | Khi dùng | Chi phí |
|---|---|---|
| Broadcast bảng nhỏ | Một bên sau lọc dưới ngưỡng broadcast (mặc định 10 MB) | Nhân bảng nhỏ tới mọi executor; 3 GB thì OOM |
| AQE skew join | Skew vừa, join sort-merge | Tách partition và nhân bản bên còn lại; không xử lý skew của groupBy |
| Salting khoá nóng | Vài khoá chiếm tỉ lệ lớn, cần chia đều task | Nhân bản phần khoá nóng phía nhỏ thành S bản, phức tạp code |
| Tách khoá nóng | Tỉ lệ rất lớn, muốn xử lý riêng | Hai nhánh join, phải gộp kết quả |

Với salting: thêm {{salt}} ngẫu nhiên 0..S-1 vào dòng khoá nóng của bảng lớn, nhân bản dòng khách nóng thành S bản cùng salt, join theo (customer_id, salt), rồi aggregate lần hai. Chỉ salt khoá nóng; salt cả bảng lớn sẽ nhân dữ liệu vô ích.

### Pitfall production
- AQE không chữa skew của {{groupBy}} hay window: khoá nóng vẫn dồn một task. Cần salting hoặc aggregate hai pha.
- Đặt {{spark.sql.autoBroadcastJoinThreshold}} lên hàng trăm MB rồi broadcast bảng 3 GB làm executor OOM hoặc driver nghẽn.
- Giữ shuffle partitions cố định quá lớn từ thời Spark 2; hãy đọc SQL tab, so thời gian task p50 với max.

### Ví dụ đời thực
Công ty hư cấu **Nam Việt Retail** join 1,2 TB đơn hàng đã lọc 90 ngày với 3 GB khách hàng. Với 200 partition mặc định, một khách chiếm 35% dòng làm một task chạy 42 phút, các task khác khoảng 2 phút, spill hơn 900 GB. Bật AQE, đặt 4.000 partition ban đầu, target 128 MB và {{parallelismFirst=false}}: stage còn 13 phút nhưng task nóng vẫn 9 phút. Salt riêng khách nóng thành 32 bản: task nóng còn khoảng 4,5 triệu dòng, stage 5 phút 40 giây, spill 70 GB, tổng job từ 56 phút xuống 17 phút.

### Trả lời mẫu khi phỏng vấn
"Tôi bắt đầu từ cơ chế shuffle. Join theo customer_id băm khoá ra các partition, dòng cùng khách phải về cùng task, nên một khách chiếm 35% dòng biến một task thành tất cả. Tôi không vội tăng executor mà xem Spark UI: số task, thời gian p50 so với max, spill. AQE từ Spark 3.2 bật sẵn, gộp partition nhỏ về khoảng 64 MB, đổi sort-merge sang broadcast khi đủ nhỏ và tách partition skew quá 5 lần median và trên 256 MB. Tôi đặt shuffle partitions ban đầu theo tổng byte chia 128 MB, để AQE gom, và cân nhắc tắt parallelismFirst nếu muốn gộp đúng target. Với khách nóng 35%, AQE vẫn để lại task nặng, nên tôi salt riêng khoá đó thành 32 bản, nhân bản dòng khách rồi join và gộp lại. Tôi không broadcast bảng 3 GB và nhớ AQE không xử lý skew của groupBy. Kết quả job giảm từ 56 xuống 17 phút."

> Senior tip: Nhìn **phân bố thời gian task** và spill trên Spark UI, không chỉ tổng thời gian stage. Một task 42 phút giữa các task 2 phút là skew; tăng executor chỉ thêm task rảnh trong khi task nóng vẫn chạy một mình.`,
  follow: [
    'AQE có xử lý skew khi groupBy theo khoá nóng không? Vì sao?',
    'Vì sao không đặt spark.sql.shuffle.partitions thật lớn hoặc quá nhỏ?',
    'Khi nào salting còn tệ hơn để AQE tự tách skew?'
  ],
  tags: ['spark', 'aqe', 'shuffle', 'skew', 'join', 'partitioning']
},
{
  id: 'dataeng-027',
  topic: 'dataeng',
  level: 'senior',
  q: 'Bạn dựng CDC từ PostgreSQL production sang data lake bằng Debezium + Kafka Connect cho bảng đơn hàng. Giải thích vì sao hệ thống chỉ đảm bảo at-least-once, sink phải idempotent ra sao, tombstone dùng để làm gì và điều gì xảy ra nếu bỏ nó, schema evolution xử lý thế nào khi nguồn thêm/đổi/xoá cột, và các bẫy vận hành cần phòng ngừa?',
  a: `**Tóm tắt:** Debezium đọc WAL PostgreSQL qua Kafka Connect thành event có **before**, **after**, **op**, LSN. Connector có thể phát lại nên delivery là **at-least-once**; sink phải **idempotent** (upsert theo khoá, chặn event cũ theo LSN). Xoá dòng sinh **tombstone** (key giữ, value null) để Kafka compact. Schema evolution dùng schema history topic và Schema Registry theo expand-contract.

### Event CDC và thứ tự
Connector đọc logical replication slot (pgoutput), lưu offset trong topic nội bộ và DDL trong schema history topic riêng. Key event nên là khoá chính (order_id) để thay đổi của cùng đơn đi cùng partition, giữ thứ tự. Delete event có {{op="d"}}, {{before}} là dòng cũ, {{after}} null kèm LSN trong {{source}}, rồi connector phát tombstone cùng key, value null (mặc định {{tombstones.on.delete=true}}). Compacted topic chỉ giữ bản mới nhất mỗi key, không phải audit log; muốn lịch sử thì ghi topic thường hoặc lake.

### At-least-once và sink idempotent
Debezium ghi rõ: gần như chính xác, nhưng khi lỗi mạng, worker chết hay rebalance, connector có thể gửi lại event. Event đã vào Kafka nhưng offset chưa flush sẽ được đọc lại từ offset cũ khi khởi động. Sink phải chịu bản trùng:
- **Upsert theo khoá**: {{MERGE}} vào bảng trạng thái, hoặc ghi đè theo key.
- Lưu **source LSN** trên dòng, chỉ áp event nếu LSN lớn hơn hoặc bằng; bản phát lại cũ không đè trạng thái mới.
- Lake chỉ append phải dedupe theo (khoá, LSN) trước khi báo cáo, nếu không doanh thu bị nhân đôi.

~~~sql
MERGE INTO orders_cur t
USING staged_events s ON (t.order_id = s.order_id)
WHEN MATCHED AND s.op = 'd' AND s.source_lsn >= t.source_lsn THEN DELETE
WHEN MATCHED AND s.source_lsn >= t.source_lsn
  THEN UPDATE SET t.status = s.status, t.qty = s.qty, t.source_lsn = s.source_lsn
WHEN NOT MATCHED AND s.op <> 'd'
  THEN INSERT (order_id, status, qty, source_lsn) VALUES (s.order_id, s.status, s.qty, s.source_lsn);
~~~

### Tombstone và cái bẫy mất delete
Kafka chỉ dọn bản ghi cũ khi có tombstone (value null) và topic {{cleanup.policy=compact}}. Bỏ tombstone thì bản delete có value vẫn là giá trị hợp lệ mới nhất, compaction giữ lại và consumer không biết đây là xoá. Nguy hiểm hơn là SMT {{ExtractNewRecordState}}: tùy cấu hình, tombstone/delete event có thể bị drop; consumer chỉ thấy upsert, đích còn dòng "ma". Chọn chế độ rõ ràng (giữ tombstone, hoặc rewrite thành record {{__deleted=true}} cho soft delete) và test bằng bản ghi xoá thật; consumer phải xử lý value null.

### Schema evolution
- Debezium ghi DDL vào **schema history topic** nội bộ; topic dùng chính sách delete (không compact), giữ mọi phiên bản schema, mỗi connector riêng. Mất history có thể buộc snapshot lại.
- Dùng Avro/Protobuf/JSON Schema với Schema Registry, chọn compatibility (BACKWARD, FORWARD hoặc FULL) theo hướng consumer. Thêm cột nullable/default thường an toàn; đổi tên, xoá cột, đổi kiểu là breaking.
- Expand-contract: thêm cột nullable, backfill, consumer đọc cả hai, rồi bỏ cột cũ. Chạy lại event cũ với schema mới trong CI.

### Bẫy vận hành
- **Replication slot giữ WAL**: connector chết lâu, PostgreSQL giữ WAL đến khi đầy đĩa; nếu đặt {{max_slot_wal_keep_size}}, slot có thể bị vô hiệu, phải snapshot lại. Giám sát độ trễ slot và WAL.
- **Snapshot bảng lớn** làm nguồn chậm; trộn {{op=r}} với stream cần incremental snapshot có watermark.
- **Đổi số partition** làm đổi ánh xạ key sang partition, có thể phá thứ tự; chốt số partition từ đầu.
- {{errors.tolerance=all}} có thể âm thầm bỏ event; dùng DLQ. Cấu hình tường minh SMT/connector vì mặc định khác nhau, đặc biệt tombstone.

### Ví dụ đời thực
Công ty hư cấu **Đông Thành Retail** dùng Debezium cho bảng orders 2,1 TB, 15 triệu event/ngày, topic 24 partition. Một lần mạng chập 12 phút làm worker restart, phát lại khoảng 115.000 event; sink MERGE không lỗi nhưng bảng append trong lake bị nhân đôi, doanh thu lệch 0,4%. Team dedupe theo (order_id, source_lsn) trước khi báo cáo. Một đợt SMT bỏ tombstone làm 2.400 khách đã xoá vẫn còn trong đích; sửa bằng rewrite có __deleted và chạy lại delete từ log. Đổi tên phone thành phone_number từng làm consumer hỏng 3 giờ; giờ mọi đổi schema qua contract.

### Trả lời mẫu khi phỏng vấn
"Debezium đọc WAL PostgreSQL và ghi event vào Kafka qua Kafka Connect. Delivery là at-least-once: khi worker restart hay mạng chập, connector có thể phát lại vì offset chưa flush. Sink vì vậy phải idempotent: upsert theo khoá và mang source LSN để bản cũ không đè trạng thái mới; lake chỉ append thì dedupe trước khi báo cáo. Delete cần tombstone value null để topic compacted dọn bản cũ; tôi cấu hình SMT tường minh và test một bản ghi xoá thật vì chế độ drop sẽ để lại dòng ma. Schema evolution tôi dùng Schema Registry với compatibility phù hợp, schema history topic dùng chính sách delete và expand-contract. Vận hành thì giám sát replication slot và WAL vì connector dừng lâu có thể làm đầy đĩa, giữ số partition cố định, dùng DLQ thay vì bỏ qua lỗi. Cuối cùng tôi kiểm thử cả kịch bản phát lại trùng và xoá thật trước khi lên production."

> Senior tip: Viết test end-to-end cho CDC gồm insert, update, delete và bản phát lại trùng, kiểm tra đích sau mỗi bước. Sự cố CDC thật thường nằm ở tombstone bị bỏ và sink không idempotent, không nằm ở connector.`,
  follow: [
    'Vì sao Debezium và Kafka không cho exactly-once end-to-end tới lake?',
    'Upstream xoá hoặc đổi tên cột, bạn xử lý schema evolution thế nào?',
    'Connector dừng 12 giờ trên PostgreSQL gây rủi ro gì cho replication slot?'
  ],
  tags: ['kafka', 'kafka-connect', 'debezium', 'cdc', 'tombstone', 'schema-evolution']
},
{
  id: 'dataeng-028',
  topic: 'dataeng',
  level: 'mid',
  q: 'Bạn nhận file Parquet hằng ngày từ đối tác (bảng giá, tồn kho) để nạp vào lake. Bạn viết data contract thế nào để hai bên đổi schema an toàn, kiểm tra chất lượng nào ở đầu vào, dòng xấu xử lý ra sao, và đối soát file nguồn với bảng đích trước khi phát hành báo cáo?',
  a: `**Tóm tắt:** Data contract là thoả thuận **kiểm được bằng máy**: schema, kiểu, nullability, khoá, miền giá trị, độ tươi, control totals và quy trình đổi có version. Mỗi file qua hai tầng: lỗi **cấp file** (sai schema, rỗng, lệch totals) thì dừng, không ghi đè; lỗi **cấp dòng** vào **quarantine** kèm lý do, đi tiếp khi dưới ngưỡng. Trước khi publish, đối soát nguồn với đích theo count, sum và khoá nhóm.

### Data contract
Contract nằm trong repo, review như code và có version. Đối tác tăng version khi đổi cấu trúc; pipeline từ chối version lớn lạ thay vì đoán. Ví dụ:

~~~yaml
dataset: partner_price_daily
version: 3
schema:
  - {name: sku_id, type: string, nullable: false}
  - {name: warehouse_id, type: string, nullable: false}
  - {name: price, type: decimal(18,2), nullable: false, min: 0}
  - {name: effective_date, type: date, nullable: false}
key: [sku_id, warehouse_id, effective_date]
control_totals: [row_count, sum_price]
reject_policy: "dòng lỗi vào quarantine; dừng file nếu null/trùng khoá hoặc reject > 0,5%"
breaking_change: "version mới, báo trước 2 tuần, test chung"
~~~

Contract cần test CI hai bên với file mẫu: đúng cột, khoá, ngưỡng reject.

### Kiểm tra ở đầu vào
| Tầng | Ví dụ | Hành động |
|---|---|---|
| File | Thiếu cột, sai kiểu, file rỗng, lệch control totals | Dừng, báo đối tác, không ghi đè ngày tốt |
| Dòng | Giá âm, ngày không hợp lệ | Quarantine kèm lý do, đi tiếp nếu dưới ngưỡng |
| Khoá | Null ở khoá, trùng khoá | Dừng file vì không chọn được bản đúng |
| Lô | Thiếu kho, thiếu ngày, số dòng lệch mạnh so với 7 ngày | Cảnh báo hoặc dừng trước publish |

Tách dòng xấu bằng Polars, ghi quarantine có run_id và lý do để replay:

~~~text
import polars as pl

def split_rows(df: pl.DataFrame):
    key_bad = pl.col("sku_id").is_null() | pl.col("warehouse_id").is_null()
    price_bad = pl.col("price").is_null() | (pl.col("price") < 0)
    dup = df.select(pl.struct("sku_id", "warehouse_id", "effective_date")
                      .is_duplicated()).to_series()
    reason = (pl.when(key_bad).then(pl.lit("key_null"))
                .when(dup).then(pl.lit("duplicate_key"))
                .otherwise(pl.lit("bad_price")))
    bad = df.filter(key_bad | price_bad | dup).with_columns(reason.alias("reject_reason"))
    good = df.filter(~(key_bad | price_bad | dup))
    return good, bad
# bad ghi s3://lake/quarantine/partner_price/dt=.../ kèm run_id
# dừng file nếu có key_null, duplicate_key hoặc bad_rate > 0.005
~~~

Quarantine không phải thùng rác: phải có người xem hằng ngày, thống kê theo lý do, đối tác sửa và gửi lại; replay idempotent (ghi đè partition ngày). Không đặt tolerance để âm thầm bỏ dòng vì lỗi hệ thống sẽ trôi qua nhiều tháng.

### Đối soát nguồn và đích
Trước khi publish, so file nguồn với bảng curated cùng ngày:
- **Control totals** đối tác: row_count và sum_price; kèm count theo kho, distinct khoá.
- **Hai chiều**: anti join tìm dòng thiếu ở đích và ngược lại; file lớn thì làm trên mẫu hoặc checksum theo nhóm.
- **Theo nhóm** quan trọng hơn tổng toàn cục: hai kho bị tráo dữ liệu có thể giữ nguyên tổng nhưng lệch từng kho.
- Ghi kết quả vào bảng {{recon_result}} (ngày, nguồn, đích, count, sum, trạng thái). Lệch trong dung sai đã ký thì ghi chú; ngoài dung sai thì chặn publish và cảnh báo.
- File đến muộn: đánh dấu ngày chưa đủ, không publish file rỗng đè lên ngày tốt; khi file đến thì chạy lại đúng ngày đó.

### Ví dụ đời thực
Công ty hư cấu **Đức Long Distribution** nhận file giá 180.000 dòng mỗi sáng từ đối tác. Một ngày file có 1.180 dòng trùng khoá, 14 dòng null sku_id và 220 dòng giá âm do lỗi dấu. Kiểm tra khoá dừng file lúc 04:15, đối tác gửi lại bản sửa lúc 05:05, báo cáo vẫn ra trước 07:00. Một tháng sau, đối tác đổi tên cột unit_price thành price không tăng version; schema check chặn ngay lúc nhận file thay vì để bảng giá trống. Trước đó, đối soát theo kho phát hiện một kho lệch 0,8% do 1.860 dòng có mã kho dư khoảng trắng bị lọc mất, dù tổng toàn cục vẫn khớp; sau khi chuẩn hoá, ba kỳ liên tiếp khớp 100%.

### Trả lời mẫu khi phỏng vấn
"Tôi bắt đầu bằng data contract có version trong repo: cột, kiểu, nullability, khoá, miền giá trị, control totals, SLA giao file và quy trình đổi schema. Contract có test trong CI để hai bên biết trước khi đổi. Ở đầu vào tôi tách hai loại lỗi. Lỗi cấp file như thiếu cột, sai kiểu, file rỗng, lệch control totals hay đổi version lạ thì dừng, không ghi đè ngày cũ và báo đối tác. Lỗi cấp dòng như giá âm, ngày sai thì đưa vào quarantine kèm lý do, theo dõi tỉ lệ reject; null hoặc trùng khoá thì phải dừng file. Quarantine phải được xem và replay. Trước khi publish tôi đối soát nguồn với đích theo count, sum, distinct khoá và từng kho, vì tổng toàn cục có thể khớp dù dữ liệu bị tráo giữa các kho. Lệch ngoài dung sai thì chặn báo cáo. File đến muộn tôi đánh dấu chưa đủ và chạy bù đúng ngày đó."

> Senior tip: Contract chỉ có giá trị khi chạy tự động ở cửa vào và CI của bên gửi. Theo dõi **tỉ lệ reject theo lý do** mỗi tuần: một lý do tăng dần thường báo hiệu thay đổi phía đối tác trước khi thành sự cố.`,
  follow: [
    'Vì sao kiểm tra ở cửa vào quan trọng hơn chỉ kiểm tra bảng cuối?',
    'Khi nào dừng cả file thay vì chỉ quarantine vài dòng xấu?',
    'Đối tác đổi tên cột hoặc giao file trễ, quy trình hai bên nên thế nào?'
  ],
  tags: ['data-quality', 'data-contract', 'reconciliation', 'quarantine', 'validation', 'polars']
},
{
  id: 'dataeng-029',
  topic: 'dataeng',
  level: 'lead',
  q: 'Với vai trò Lead, bạn thiết kế vận hành một bảng lakehouse (Apache Iceberg hoặc Delta Lake trên S3) nhận sự kiện tồn kho mỗi giờ từ 40 pipeline, sau một năm có hàng trăm nghìn file nhỏ. Bạn tổ chức compaction, snapshot expiry/VACUUM, schema evolution và partition evolution thế nào; cân bằng chi phí, time travel và người đọc đang chạy; lịch, giám sát và rollback ra sao?',
  a: `**Tóm tắt:** Bảo trì lakehouse là một phần của pipeline: **compaction** tăng dần trên partition mới, **expire snapshot/VACUUM** đủ retention và tránh reader đang chạy, schema evolution theo field ID/column mapping kèm expand-contract, partition evolution khi cần, tag rollback và metric file/planning time.

### Vì sao cần bảo trì
Iceberg và Delta lưu Parquet bất biến dưới **lớp metadata giao dịch**: Iceberg có metadata file, manifest list, manifest; Delta có transaction log JSON và checkpoint. Commit nguyên tử qua catalog hoặc log, không dựa vào rename trên S3. 40 pipeline ghi mỗi giờ sinh nhiều file nhỏ; sau một năm có hàng trăm nghìn file, planning đọc quá nhiều metadata và tốn request S3 nên query chậm.

~~~flow
title: Bảo trì bảng
ing((Ingest)) -> files[(Parquet)]
comp[Compaction] -> files: gộp file nhỏ
exp[Expire/VACUUM] -> files: xoá file cũ
rd[Reader] -> files: pin snapshot, đọc
~~~

### Compaction
- Chọn file 128 MB–1 GB để cân bằng số task và I/O.
- **Iceberg**: {{rewrite_data_files}} gộp file (bin-pack hoặc sort/z-order) và {{rewrite_manifests}} gộp manifest nhỏ. **Delta**: {{OPTIMIZE}} gộp small files, có thể ZORDER; bật auto compaction nếu hỗ trợ.
- Chạy **tăng dần theo partition mới** (2–7 ngày gần nhất) trong khung 01:00–03:00, không quét lại toàn bảng mỗi đêm. Việc này tốn I/O gấp đôi và sinh snapshot mới; chạy lô nhỏ để không tranh tài nguyên với query.
- Giảm nguồn vẫn quan trọng nhất: gom dữ liệu trước khi commit, giảm tần suất ghi hoặc số partition quá mịn.

### Snapshot expiry, VACUUM và bảo vệ reader
- **Iceberg**: {{expire_snapshots}} xoá snapshot cũ và file chỉ được nó tham chiếu. {{remove_orphan_files}} dọn file tạm do job chết.
- **Delta**: {{VACUUM}} xoá file không còn tham chiếu và cũ hơn retention (mặc định **7 ngày**); checkpoint giúp dựng trạng thái nhanh.
- **Time travel** xoá file quá sớm làm query snapshot cũ, RESTORE/rollback lỗi file not found. Giữ ít nhất thời gian time travel cần cộng query dài nhất.
- **Reader đang chạy**: expire/VACUUM xoá file của snapshot reader đã pin làm job fail giữa chừng. Chạy maintenance ngoài khung batch, kiểm tra không còn job dài; không đặt retention bằng 0 cho production.

### Schema và partition evolution
| Việc | Iceberg | Delta | Quy tắc |
|---|---|---|---|
| Thêm cột nullable | Metadata-only | mergeSchema khi ghi | Consumer cũ bỏ qua cột lạ |
| Đổi tên, xoá cột | Metadata-only nhờ field ID | Cần column mapping và test | Expand-contract |
| Nới kiểu số | int→long, float→double | Theo schema bảng | Không đổi ngược |
| Đổi partition | REPLACE PARTITION FIELD | Viết lại bảng/bảng mới | Backfill có kế hoạch |

Iceberg theo dõi cột bằng **field ID** nên rename/drop không viết lại dữ liệu cũ; Delta theo tên nên phải bật column mapping từ trước. Đổi schema theo hợp đồng consumer: thêm nullable, chuyển consumer, bỏ cột cũ. Partition evolution Iceberg đổi {{hours(ts)}} sang {{days(ts)}} cho dữ liệu mới; dữ liệu cũ được compaction viết lại dần. Chọn partition thô vừa đủ (ngày, có thể bucket theo kho).

### Lịch, giám sát, rollback
- **Lịch**: compaction hằng ngày trên partition mới; expire/VACUUM hằng tuần với retention đủ dài; kiểm tra metadata hằng tháng.
- **Metric**: file và kích thước trung bình mỗi partition, số snapshot, planning time, query p95, chi phí lưu trữ.
- **Rollback**: tạo tag/giữ snapshot trước thay đổi lớn; sự cố dữ liệu rollback snapshot (Iceberg) hoặc RESTORE version (Delta) khi file còn.

### Ví dụ đời thực
Công ty hư cấu **Tây Đô Logistics** có bảng {{stock_events}} từ 40 pipeline, 1.920 file/ngày (trung bình 25 MB), sau một năm khoảng 700.000 file và 17,5 TB; planning báo cáo tháng mất 22 giây. Team bật compaction hằng ngày cho 2 ngày gần nhất, gộp còn 60 file/ngày (800 MB/file); sau 3 tháng còn 65.000 file, planning 2,5 giây, báo cáo nhanh hơn 3,8 lần. Một lần chạy thử VACUUM retention 24 giờ làm query 5 tiếng lỗi file not found; từ đó maintenance chỉ chạy sau 02:00, retention tối thiểu 7 ngày. Khi thêm cột nullable batch_id và đổi partition từ giờ sang ngày trên Iceberg, dữ liệu cũ không phải sửa ngay; compaction chuyển dần sang spec mới.

### Trả lời mẫu khi phỏng vấn
"Tôi coi bảo trì là một phần của pipeline. Với 40 pipeline ghi mỗi giờ, tôi giảm file nhỏ từ nguồn rồi chạy compaction tăng dần trên partition mới mỗi đêm: Iceberg dùng rewrite_data_files và rewrite_manifests, Delta dùng OPTIMIZE. Tôi không quét lại toàn bảng vì đọc ghi cả trăm TB mỗi đêm rất đắt và tranh I/O với query. Về snapshot, tôi giữ retention đủ cho time travel và query dài nhất, tạo tag cuối tháng trước khi expire; expire_snapshots hay VACUUM phải chạy ngoài khung reader batch vì xoá file mà reader đang pin snapshot sẽ làm job fail. Với schema, Iceberg theo field ID nên rename, drop là metadata-only; Delta cần column mapping và test trước. Tôi áp expand-contract và thông báo consumer. Partition evolution tôi làm khi thật cần, chọn partition thô vừa đủ. Cuối cùng tôi theo dõi file mỗi partition, planning time, số snapshot, chi phí và giữ tag để rollback."

> Senior tip: Đưa **số file mỗi partition, kích thước file trung bình và planning time** lên dashboard từ đầu. Bảng 300.000 file cần vài đêm mới gộp xong, còn phát hiện sớm chỉ cần một job.`,
  follow: [
    'Vì sao compaction không nên quét lại toàn bộ bảng mỗi đêm, bạn lịch thế nào?',
    'Schema evolution của Iceberg khác Delta thế nào khi đổi tên hay xoá cột?',
    'Expire snapshot hay VACUUM sớm gây lỗi gì cho reader và time travel?'
  ],
  tags: ['lakehouse', 'iceberg', 'delta-lake', 'compaction', 'snapshot-expiry', 'schema-evolution', 'maintenance']
},
  {
    id: 'dataeng-030',
    topic: 'dataeng',
    level: 'senior',
    q: 'Nhiều team sản xuất dữ liệu và nhiều team tiêu dùng dữ liệu chia sẻ cùng kho dữ liệu. Khi team sản xuất thay đổi schema bảng nguồn (thêm, đổi tên, xoá cột), team tiêu dùng thường bị hỏng báo cáo. Bạn thiết kế data contract và quy trình kiểm soát schema evolution ra sao để cả hai bên hoạt động ổn định?',
    a: `**Tóm tắt:** Data contract là thoả thuận kiểm được bằng máy giữa bên sản xuất dữ liệu (producer) và bên tiêu dùng dữ liệu (consumer), nêu rõ schema, kiểu dữ liệu, cột nào được để trống, khoá chính, phiên bản và quy trình đổi. Schema evolution là cách thay đổi schema theo thời gian; quy trình tốt quy định trước thay đổi nào an toàn (thêm cột cho phép để trống) và thay đổi nào gây vỡ (đổi tên, xoá, đổi kiểu), producer phải báo trước, consumer được thời gian chuyển đổi, và thay đổi gây vỡ thực hiện theo kiểu expand-contract: thêm mới, chạy song song schema cũ và mới, rồi mới bỏ schema cũ.

### Data contract và schema evolution là gì
- **Data contract**: file trong kho mã, review như mã nguồn, có version. Hai bên ký vào, nên khi contract hỏng người ta biết ngay ai thay đổi và khi nào.
- **Schema evolution**: quy tắc thay đổi schema. Thêm cột nullable là an toàn đối với consumer cũ (cũ không đọc cột mới). Đổi tên cột, xoá cột, đổi kiểu dữ liệu, hoặc đổi cột để trống thành bắt buộc là gây vỡ: consumer cũ sẽ đọc sai hoặc pipeline lỗi.
- **Compatibility**: BACKWARD (consumer cũ đọc được dữ liệu mới), FORWARD (consumer mới đọc được dữ liệu cũ), FULL (cả hai phía đều đọc được nhau).

### Quy trình kiểm soát thay đổi schema
1. Producer muốn đổi schema mở PR thay đổi file contract, công cụ kiểm tra compatibility.
2. Nếu thay đổi gây vỡ, producer báo trước (ví dụ hai tuần), consumer có thời gian triển khai bản đọc mới.
3. Thay đổi gây vỡ thực hiện expand-contract: thêm cột mới, backfill dữ liệu cũ sang cột mới, consumer chuyển qua đọc cột mới, sau đó xoá cột cũ.
4. Consumer kiểm tra schema mỗi khi đọc: schema không khớp thì dừng pipeline, không chấp nhận dữ liệu lặng lẽ.

~~~yaml
dataset: curated.stock_daily
version: 2
owner: team-scm-data
columns:
  - {name: sku_id, type: string, nullable: false}
  - {name: warehouse_id, type: string, nullable: false}
  - {name: on_hand, type: int64, nullable: false, min: 0}
breaking_change: "báo trước 14 ngày, tăng version, expand-contract"
compatibility: BACKWARD
~~~

### Bảng trade-off chọn chế độ compatibility
| Chế độ | Ý nghĩa | Dùng khi |
|---|---|---|
| BACKWARD | Consumer cũ đọc được dữ liệu mới | Producer muốn đổi thoải mái, consumer đã sẵn sàng đọc cột mới |
| FORWARD | Consumer mới đọc được dữ liệu cũ | Consumer thay đổi nhanh, producer chưa kịp nâng cấp |
| FULL | Cả hai phía đọc được nhau | Hệ thống khép kín, không chấp nhận bất kỳ gián đoạn nào |

### Lỗi hay gặp trên production
- Producer đổi tên cột không báo, dashboard dùng SELECT * bị hỏng lặng lẽ.
- Thêm cột NOT NULL mà không có giá trị mặc định, câu INSERT của consumer thất bại.
- Giá trị mặc định che đậy giá trị NULL thực sự, sai số doanh thu không bị phát hiện.
- Consumer cứng nhắc hard-code tên cột, không đọc theo contract, upgrade contract thì hỏng.

### Ví dụ đời thực
Công ty hư cấu **Minh Chau Retail** có 6 team sản xuất và 4 team tiêu dùng. Một ngày, producer đổi tên cột {{unit_price}} thành {{selling_price}} không thông báo; dashboard giá bán sai trong 4 ngày trước khi nhận được phàn nàn. Sau khi áp data contract, 6 tháng trôi qua không còn sự cố schema; trung bình 3 đổi schema mỗi tháng, mỗi đổi báo trước 10 ngày và consumer kiểm duyệt PR trước khi áp dụng.

### Trả lời mẫu khi phỏng vấn
"Tôi bắt đầu bằng data contract lưu trong kho mã, review như code và có version, nêu rõ cột, kiểu, cột nào để trống, khoá và quy trình đổi schema. Schema evolution tôi chia thành hai loại: thay đổi an toàn như thêm cột cho phép để trống thì producer áp trực tiếp; thay đổi gây vỡ như đổi tên, xoá hoặc đổi kiểu cột thì báo trước, consumer có thời gian chuyển, và thực hiện theo kiểu expand-contract: thêm cột mới, backfill, consumer chuyển sang đọc cột mới, rồi xoá cột cũ. Mỗi chế độ compatibility có ý nghĩa khác: BACKWARD cho consumer cũ đọc dữ liệu mới, FORWARD cho consumer mới đọc dữ liệu cũ, FULL cho cả hai. Tại mỗi lần đọc, consumer kiểm tra schema, không khớp thì dừng pipeline thay vì chấp nhận dữ liệu sai lặng lẽ. Mục tiêu là khi contract hỏng, người ta biết ngay ai thay đổi và khi nào, thay vì để báo cáo sai trong nhiều ngày."

> Senior tip: Đổi tên cột là thay đổi gây vỡ nhẹ nhất nhưng hay bị quên nhất. Luôn giữ cột cũ dưới dạng tên khác (alias) trong một khoảng thời gian để consumer cũ không hỏng, thay vì xoá ngay lập tức.`,

    follow: [
      'BACKWARD, FORWARD và FULL compatibility khác nhau thế nào, bạn chọn chế độ nào cho trường hợp nào?',
      'Producer phải hotfix schema ngay lập tức, bạn xử lý quy trình báo trước ra sao?',
      'Consumer hard-code tên cột trong mã nguồn, bạn dời họ sang đọc theo data contract ra sao?'
    ],
    tags: ['data-contract', 'schema-evolution', 'compatibility', 'producer-consumer', 'governance']
  },
  {
    id: 'dataeng-031',
    topic: 'dataeng',
    level: 'senior',
    q: 'Khách hàng yêu cầu xoá dữ liệu cá nhân theo quy định GDPR (quyền bị quên), nhưng dữ liệu nằm trên lakehouse dưới dạng file Parquet bất biến. Bạn xử lý xoá và ẩn danh dữ liệu cá nhân ra sao, partition rewrite và delete hoạt động thế nào, và chi phí của mỗi cách như thế nào?',
    a: `**Tóm tắt:** Quyền bị quên (right to erasure) theo GDPR cho phép khách hàng yêu cầu xoá dữ liệu cá nhân về mình. Trên lakehouse, file Parquet là bất biến: không xoá được một dòng giữa file một cách hiệu quả. Cách làm chính là partition rewrite: đọc partition chứa dữ liệu khách hàng, lọc ra hoặc ẩn danh dòng liên quan, ghi partition mới vào thư mục tạm, kiểm tra rồi hoán đổi phân vùng cũ bằng mới. Anonymization là thay thế dữ liệu nhận dạng bằng giá trị không nhận dạng (mã hóa băm, che một phần, tổng quát hóa) để vẫn dùng được cho phân tích mà không xác định được người dùng.

### Xoá và ẩn danh dữ liệu cá nhân là gì
- **Xoá hoàn toàn**: dòng liên quan đến khách hàng bị xóa khỏi bảng đích. Dùng khi khách hàng yêu cầu quyền bị quên và không còn cơ sở pháp lý lưu trữ.
- **Ẩn danh (anonymization)**: giữ hàng nhưng thay thế mã khách hàng, email, địa chỉ bằng giá trị không quay ngược (hash, che phần đầu, tổng quát địa chỉ thành thành phố). Dùng khi vẫn cần dữ liệu cho phân tích nhưng không cần biết ai là ai.
- **Phân biệt**: xoá hoàn toàn mất dữ liệu vĩnh viễn; anonymization giữ cấu trúc dữ liệu nhưng mất khả năng nhận dạng.

### Quy trình partition rewrite từng bước
1. Nhận yêu cầu xoá từ khách hàng (mã khách hàng, email, số điện thoại), xác thực danh tính của người yêu cầu.
2. Tìm mọi partition chứa dữ liệu khách hàng qua chỉ mục hoặc bảng ghi nhật ký (ngày, mã đơn hàng, mã khách hàng).
3. Đọc từng partition bị ảnh hưởng, tạo bản mới: dòng thuộc khách hàng được xoá hoặc ẩn danh, dòng khác giữ nguyên.
4. Ghi partition mới vào thư mục tạm kèm mã chạy và ngày, kiểm tra số dòng và giá trị băm.
5. Hoán đổi phân vùng cũ bằng phân vùng mới theo cách nguyên tử (atomic swap trong catalog lakehouse như Iceberg/Delta, hoặc đổi tên thư mục trên object storage), rồi đánh dấu file cũ để xóa sau thời gian lưu trữ.
6. Lưu yêu cầu vào bảng kiểm tra (ngày, mã khách hàng, hình thức xử lý, người duyệt) để kiểm tra sau này.

~~~text
import polars as pl

def anonymize_partition(df: pl.DataFrame, customer_ids: set[str]) -> pl.DataFrame:
    is_target = pl.col("customer_id").is_in(list(customer_ids))
    return (
        df.with_columns(
            pl.when(is_target)
              .then(pl.lit(None).cast(pl.Utf8))
              .otherwise(pl.col("customer_name"))
              .alias("customer_name"),
            pl.when(is_target)
              .then(pl.lit("***"))
              .otherwise(pl.col("email"))
              .alias("email"),
        )
        .filter(~is_target)   # đổi thành .filter(~is_target) nếu muốn xoá hoàn toàn thay vì ẩn danh
    )
~~~

### Bảng trade-off chọn hình thức xử lý
| Hình thức | Khi dùng | Chi phí |
|---|---|---|
| Xoá hoàn toàn + rewrite partition | Quyền bị quên GDPR, không còn cơ sở lưu trữ | Đọc ghi lại toàn bộ partition, cao với phân vùng lớn |
| Ẩn danh + rewrite partition | Cần dữ liệu phân tích, không xác định người dùng | Tương tự rewrite, nhưng giữ số lượng hàng |
| Xoá logic (soft delete / tombstone) | Cần khôi phục nhanh, không phải yêu cầu luật | Rẻ, nhưng dữ liệu vẫn chiếm dung lượng |
| Không làm gì | Dữ liệu không phải cá nhân hoặc có cơ sở lưu trữ | Không tốn |

### Lỗi hay gặp trên production
- Bản sao lưu (backup) và chấm ảnh (snapshot) vẫn giữ dữ liệu đã xoá, kiểm tra viên có thể khôi phục lại.
- File nhật ký, hàng đợi tin nhắn, bảng tạm chứa mã khách hàng và email, quên dọn thêm chỗ này.
- Phân vùng quá nhỏ sinh ra hàng ngàn file nhỏ sau nhiều lần rewrite; phân vùng quá lớn làm rewrite tốn kém và lâu.
- Không tìm được mọi bảng chứa dữ liệu khách hàng (mã khách hàng thể hiện ở đơn hàng, đánh giá, ticket hỗ trợ…).
- GDPR yêu cầu xử lý yêu cầu trong 30 ngày, quy trình thủ công quá chậm sẽ vi phạm.

### Ví dụ đời thực
Công ty hư cấu **Viet E-com** nhận trung bình 120 yêu cầu xoá mỗi tháng, mỗi yêu cầu ảnh hưởng khoảng 3 phân vùng (đơn hàng, đánh giá, ticket hỗ trợ), mỗi phân vùng 4 gigabyte, rewrite mất khoảng 6 phút. Sau sáu tháng áp quy trình này, công ty không còn nhận khiếu nại GDPR liên quan. Đối với dữ liệu phân tích hai năm (200 terabyte), anonymization mã hóa băm mã khách hàng và chỉ giữ cột cần thiết, dung lượng còn 48 terabyte và không ai xác định được người dùng từ dữ liệu đó.

### Trả lời mẫu khi phỏng vấn
"Trên lakehouse, file Parquet không xoá được dòng hiệu quả, nên tôi dùng partition rewrite: đọc phân vùng chứa dữ liệu khách hàng, tạo phân vùng mới với dòng của khách hàng bị xoá hoặc bị ẩn danh (mã hóa băm họ tên, che email), ghi vào thư mục tạm, kiểm tra số dòng rồi hoán đổi phân vùng cũ bằng mới theo cách nguyên tử, đánh dấu file cũ để xóa sau khi đủ thời gian. Tôi phân biệt xoá hoàn toàn cho quyền bị quên theo GDPR và anonymization cho dữ liệu vẫn dùng được phân tích. Lỗ hổng hay gặp là bản sao lưu, nhật ký và hàng đợi vẫn chứa dữ liệu cá nhân, nên tôi dọn thêm các chỗ đó và lưu yêu cầu vào bảng kiểm tra để thể hiện với nhà quản lý. Mỗi yêu cầu tôi xử lý trong mười ngày để đủ thời hạn ba mươi ngày của GDPR."

> Senior tip: Trước khi viết mã xoá, hãy làm bản đồ mọi nơi chứa dữ liệu cá nhân của một khách hàng (bảng chính, bảng tạm, nhật ký, hàng đợi, sao lưu). Việc bỏ sót một chỗ là vi phạm GDPR ngay cả khi bảng đích đã được xoá đúng.`,

    follow: [
      'Xoá hoàn toàn và anonymization khác nhau thế nào, bạn chọn hình thức nào cho trường hợp nào?',
      'Sao lưu và chấm ảnh vẫn giữ dữ liệu đã xoá, bạn xử lý ra sao để không vi phạm GDPR?',
      'Bạn tìm được mọi bảng chứa dữ liệu cá nhân của một khách hàng trên lake ra sao?'
    ],
    tags: ['gdpr', 'pii', 'anonymization', 'partition-rewrite', 'lakehouse', 'data-erasure']
  },
  {
    id: 'dataeng-032',
    topic: 'dataeng',
    level: 'senior',
    q: 'Pipeline dữ liệu của bạn có nhiều bước và nhiều team dùng chung kết quả. Bạn xây dựng lineage (sơ đồ dòng chảy dữ liệu), observability (khả năng quan sát sức khỏe pipeline), phát hiện lỗi pipeline và dữ liệu trễ, cùng quy trình xử lý sự cố ra sao?',
    a: `**Tóm tắt:** Lineage là sơ đồ vẽ đường dữ liệu đi từ nguồn, qua các bước biến đổi, đến bảng đích và báo cáo, giúp biết khi bảng nguồn hỏng thì ảnh hưởng đến bao nhiêu dashboard (vùng ảnh hưởng). Observability là khả năng quan sát sức khỏe pipeline bằng các chỉ số: freshness (dữ liệu mới nhất đã đến chưa), volume (số dòng có đúng không), schema (cột có bị thay đổi không), quality (giá trị trống, trùng, ngoài ngưỡng). Phát hiện lỗi bằng cảnh báo tự động theo triệu chứng nghiệp vụ, và quy trình sự cố có mức độ khẩn, sổ xử lý, tổng kết sau sự cố.

### Lineage và observability là gì
- **Lineage**: đồ thị từ bảng nguồn → công việc biến đổi → bảng đích, cấp độ bảng và cấp độ cột (cột nào ở bảng đích sinh từ cột nào ở nguồn). Tự sinh từ nhật ký công việc (Spark, Polars) cộng với đăng ký thủ công cho công việc nằm ngoài hệ thống.
- **Observability**: mỗi bước pipeline ghi chỉ số mỗi lần chạy: số dòng vào và ra, thời gian chạy, freshness = thời điểm hiện tại trừ thời điểm của phân vùng mới nhất, tỉ lệ dòng bị từ chối, giá trị trống ở khoá.
- Khi bảng nguồn bị lỗi, đi ngược lineage để biết dashboard và báo cáo nào cần khắc phục trước; đi theo lineage để biết công việc nào tạo ra bảng nguồn hỏng.

### Phát hiện lỗi và dữ liệu trễ
1. Cảnh báo theo ngưỡng cố định: dữ liệu mới nhất chưa đến sau hai giờ, số dòng một ngày ít hơn 70% so với bình thường.
2. Cảnh báo theo độ lệch lịch sử: số dòng ngày hôm nay lệch quá ba mươi phần trăm so với trung bình bảy ngày qua, bắt được lỗi mất dòng mà schema không đổi.
3. Mỗi cảnh báo có sổ xử lý và người nhận rõ ràng, tránh hiện tượng mệt mỏi vì quá nhiều cảnh báo.
4. Phân biệt dữ liệu trễ (dữ liệu đến muộn so với kỳ hạn) và xử lý trễ (pipeline chạy muộn sau khi dữ liệu đã đến), xử lý khác nhau.

~~~flow
title: Luồng xử lý sự cố dữ liệu
detect[Cảnh báo tự động] -> triage[Xác định mức khẩn]
triage -> find[Tìm nguồn qua lineage]
find -> fix[Khắc phục và chạy lại phân vùng]
fix -> publish[Công bố và thông báo]
publish -> review[Tổng kết sau sự cố]
review -> detect
~~~

### Bảng trade-off
| Lựa chọn | Ưu điểm | Nhược điểm |
|---|---|---|
| Lineage cấp độ bảng | Nhanh xây dựng, ít chi phí | Không biết cột nào bị ảnh hưởng |
| Lineage cấp độ cột | Rành ràng biết blast radius | Chi phí xây dựng và duy trì cao |
| Cảnh báo ngưỡng cố định | Đơn giản, dễ hiểu | Báo giả khi khối lượng dữ liệu thay đổi theo mùa |
| Cảnh báo độ lệch lịch sử | Bắt được sự cố nhẹ, mất dòng | Cần dữ liệu lịch sử đủ dài |

### Lỗi hay gặp trên production
- Quá nhiều cảnh báo kỹ thuật, team bỏ qua cảnh báo thực sự quan trọng (alert fatigue).
- Lineage cũ không khớp thực tế vì công việc mới không được đăng ký.
- Lẫn dữ liệu trễ với xử lý trễ, điều tra sai hướng.
- Chỉ cảnh báo về vấn đề kỹ thuật, không báo triệu chứng nghiệp vụ (ví dụ báo cáo doanh số sáng không có dữ liệu).

### Ví dụ đời thực
Công ty hư cấu **Thanh Cong Logistics** pipeline tồn kho bị trễ ba giờ vì công việc trích xuất Oracle bị treo; observability phát hiện freshness quá hai giờ lúc 4 giờ 30 sáng, gửi cảnh báo trực, điều tra thấy thiếu một phân vùng, chạy lại phân vùng đó, báo cáo sáng sáu giờ vẫn kịp. Trung bình tám cảnh báo mỗi tháng, sau khi điều chỉnh ngưỡng còn hai cảnh báo; thời gian phát hiện sự cố giảm từ sáu giờ xuống hai mươi phút.

### Trả lời mẫu khi phỏng vấn
"Tôi xây lineage như sơ đồ đường dữ liệu từ nguồn qua các bước biến đổi đến bảng đích và báo cáo, cấp độ bảng và cấp độ cột, tự sinh từ nhật ký công việc Spark hay Polars cộng với đăng ký thủ công. Observability tôi đo ở mỗi bước: số dòng vào ra, thời gian chạy, freshness là thời điểm hiện tại trừ thời điểm phân vùng mới nhất, tỉ lệ dòng bị từ chối, giá trị trống ở khoá. Cảnh báo theo ngưỡng cố định như dữ liệu chưa đến sau hai giờ, và theo độ lệch lịch sử như số dòng hôm nay lệch ba mươi phần trăm so với trung bình bảy ngày. Mỗi cảnh báo có sổ xử lý và người nhận. Khi sự cố xảy ra, tôi đi ngược lineage để biết dashboard nào bị ảnh hưởng, đi theo lineage để tìm công việc gây hỏng, sửa rồi chạy lại phân vùng. Tôi cũng phân biệt dữ liệu trễ và xử lý trễ để không điều tra sai hướng."

> Senior tip: Cảnh báo nên nhắm vào triệu chứng nghiệp vụ nhìn thấy (báo cáo sáng không có dữ liệu) chứ không chỉ cảnh báo về lỗi kỹ thuật lẻ. Báo cáo kỹ thuật quá nhiều làm team nhiếc và bỏ qua cảnh báo thực sự quan trọng.`,

    follow: [
      'Lineage cấp độ bảng và cấp độ cột khác nhau thế nào, khi nào cần cấp độ cột?',
      'Cảnh báo theo ngưỡng cố định và theo độ lệch lịch sử khác nhau thế nào, chọn cái nào khi nào?',
      'Làm sao phân biệt dữ liệu trễ (dữ liệu đến muộn) và xử lý trễ (pipeline chạy muộn)?'
    ],
    tags: ['lineage', 'observability', 'freshness', 'data-quality', 'incident', 'monitoring']
  },
  {
    id: 'dataeng-033',
    topic: 'dataeng',
    level: 'lead',
    q: 'Nhiều team chia sẻ cùng một cluster dữ liệu (Spark, Hive hoặc kho dữ liệu), chi phí mọc lên không kiểm soát và công việc của một team làm chậm team khác. Bạn thiết lập FinOps (phân bổ chi phí, quota, cách ly công việc) và quy trình backfill, cut-over không đếm trùng dữ liệu ra sao?',
    a: `**Tóm tắt:** FinOps là quản lý tài chính đối với dữ liệu: gán chi phí cloud và phần cứng cho từng team thông qua thẻ nhãn (tag), báo cáo và chi trả lại ngân sách (showback rồi chargeback). Cách ly công việc (workload isolation) cho mỗi team một hàng đợi hoặc nhóm tài nguyên riêng, giới hạn số công việc cùng lúc và ưu tiên, ngăn team này làm chậm team khác. Backfill và cut-over không đếm trùng: mỗi lần ghi có mã chạy (run_id), ghi đè theo phân vùng, kiểm tra bảng kiểm tra trước khi chạy lô tiếp, cut-over bằng cách chuyển lớp trung gian mà người dùng đọc.

### FinOps và cách ly công việc là gì
- **FinOps**: gán thẻ nhãn cho mọi tài nguyên (team, công việc, môi trường), báo cáo chi phí theo team mỗi tháng. Showback là thông báo chi phí để team biết, chargeback là thực sự trừ ngân sách của team đó.
- **Cách ly công việc**: mỗi team có hàng đợi (queue) hoặc nhóm tài nguyên (pool) riêng trong YARN hoặc Fair Scheduler, giới hạn số công việc cùng lúc (maxRunningApp) và quyền ưu tiên (preemption). Công việc nội bộ ưu tiên cao hơn công việc hỏi đáp ad-hoc.
- **Ngân sách (quota)**: CPU, RAM, số slot chạy cùng lúc theo team; cảnh báo khi dùng hết 80%, ngăn một team chiếm hết cluster.

### Quy trình backfill và cut-over không đếm trùng
1. Backfill chạy cùng DAG theo ngày logic nhưng dùng hàng đợi riêng, chia thành lô ngày (ví dụ ba mươi ngày một lô), chạy lô sau khi lô trước hoàn tất. Mỗi công việc idempotent: ghi đè phân vùng theo ngày, không ghi thêm (append).
2. Trước khi chạy lô tiếp, kiểm tra bảng kiểm tra (ngày logic, mã chạy, số dòng trích xuất, số dòng nạp) để đảm bảo lô trước đã đủ và đúng.
3. Cut-over: người dùng đọc qua lớp trung gian (bản xem, bảng xuất bản hoặc cấu hình nguồn). Cut-over và rollback chỉ là thay đổi lớp này. Mỗi lần ghi có run_id, trước khi công bố dữ liệu mới phải loại bỏ trùng theo (ngày nghiệp vụ, run_id).
4. Không cut-over trong ngày đóng sổ tháng hoặc kỳ kiểm kê cuối năm; chạy diễn tập rollback trước mỗi lần cut-over.

~~~sql
-- Bảng kiểm tra chấn định cho backfill và cut-over
CREATE TABLE audit.run_control (
    run_date DATE NOT NULL,
    run_id VARCHAR(64) NOT NULL,
    job_name VARCHAR(128) NOT NULL,
    rows_extracted BIGINT,
    rows_loaded BIGINT,
    status VARCHAR(16),
    finished_at TIMESTAMP,
    PRIMARY KEY (run_date, run_id)
);
-- Trước khi nạp ngày mới: loại bỏ bản ghi cũ cùng run_date và run_id (idempotent)
DELETE FROM audit.run_control WHERE run_date = DATE '2026-12-01' AND run_id = 'backfill-20261201-01';
~~~

### Bảng trade-off
| Lựa chọn | Ưu điểm | Nhược điểm |
|---|---|---|
| Cách ly chặt (hang đợi riêng, quota cứng) | Mỗi team không làm chậm team khác | Dung lượng cluster bị nhàn ở một team trong khi team khác cần |
| Cách ly linh hoạt (chia sẻ dư dung lượng) | Tận dụng phần cứng tốt hơn | Team có nhu cầu lớn có thể làm chậm team khác |
| Showback | Dễ triển khai, không gây cảm giác bị kiểm soát | Không bắt buộc team giảm chi phí |
| Chargeback | Team chủ động giảm chi phí khi phải tự trả | Phức tạp thiết lập và đính giá |

### Lỗi hay gặp trên production
- Tài nguyên không gán thẻ nhãn, cuối tháng không biết ai tiêu tốn bao nhiêu.
- Backfill chạy cùng lúc với công việc hằng ngày, báo cáo sáng bị trễ.
- Cut-over trong ngày đóng sổ tháng, lỗi ảnh hưởng trực tiếp báo cáo cho ban giám đốc.
- Quên mã chạy run_id khi loại bỏ trùng, dữ liệu được nạp thêm nhiều lần (append trùng).
- Không chạy diễn tập rollback, khi sự cố xảy ra rollback mất lâu hơn nhiều so với kế hoạch.

### Ví dụ đời thực
Công ty hư cấu **Pham Huy Supply** có sáu team dùng chung cluster hai mươi nút, hóa đơn cloud bốn trăm năm trăm đô la mỗi tháng. Áp thẻ nhãn và báo cáo chi phí theo team, bốn team giảm ba mươi phần trăm công việc không cần thiết. Tạo hang đợi riêng cho backfill (bốn slot) và công việc hằng ngày (tám slot). Backfill một trăm tám mươi ngày chạy sáu giờ hai mươi phút mà không làm trễ báo cáo hằng ngày. Cut-over bốn mươi báo cáo trong mười bốn tuần, rollback dưới mười lăm phút nhờ chuyển lớp trung gian, không đếm trùng nhờ run_id.

### Trả lời mẫu khi phỏng vấn
"Tôi bắt đầu bằng FinOps: gán thẻ nhãn cho mọi tài nguyên (team, công việc, môi trường), báo cáo chi phí theo team mỗi tháng. Showback thông báo chi phí trước, chargeback thực sự trừ ngân sách sau khi team quen. Cách ly công việc cho mỗi team một hang đợi riêng trong YARN, giới hạn số công việc cùng nhau và quyền ưu tiên, ngăn một team chiếm hết cluster. Backfill tôi chạy cùng DAG theo ngày logic nhưng dùng hang đợi riêng, chia lô ba mươi ngày, mỗi công việc idempotent ghi đè phân vùng theo ngày, không append. Trước khi chạy lô tiếp tôi kiểm tra bảng kiểm tra có mã chạy, số dòng trích xuất và nạp. Cut-over tôi thiết kế để người dùng đọc qua lớp trung gian, cut-over và rollback chỉ là thay đổi lớp đó; mỗi lần ghi có mã chạy, loại bỏ trùng theo ngày nghiệp vụ và mã chạy trước khi công bố. Không cut-over trong ngày đóng sổ tháng, và chạy diễn tập rollback trước mỗi lần."

> Senior tip: Chi phí dữ liệu không giảm nếu chỉ báo cáo; hãy làm cho mỗi team thấy số tiền của chính họ trong bảng điều khiển hàng tuần. Khi một team phải tự trả chi phí, họ tự chủ động tối ưu công việc của mình, hiệu quả hơn mọi lệnh từ trên cao.`,

    follow: [
      'Showback và chargeback khác nhau thế nào, bạn áp dụng cái nào khi nào?',
      'Hai team chạy cùng một công việc Spark, bạn phân bổ chi phí cho từng team ra sao?',
      'Backfill và công việc hằng ngày dùng chung Oracle, bạn ngăn backfill làm trễ báo cáo hằng ngày ra sao?'
    ],
    tags: ['finops', 'cost-allocation', 'workload-isolation', 'quota', 'backfill', 'cut-over', 'idempotent']
  },
);

