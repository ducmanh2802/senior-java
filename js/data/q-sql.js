/* Câu hỏi topic `sql`. Schema & markup: AGENTS.md mục 4–6. */
(window.QUESTIONS = window.QUESTIONS || []).push(
{
  id: 'sql-001',
  topic: 'sql',
  level: 'senior',
  q: 'Bảng employee(id, full_name, dept_id, salary): tìm người lương cao thứ hai mỗi phòng ban (cùng mức thì lấy hết) bằng SQL nào? DENSE_RANK, RANK và ROW_NUMBER khác nhau ra sao?',
  a: `**Tóm tắt:** Dùng window function {{DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC)}} rồi lọc {{rank = 2}} ở **lớp ngoài**. {{DENSE_RANK}} xếp hạng **theo giá trị** nên hai người cùng lương vẫn cùng hạng – đúng nghĩa "mức lương thứ 2". {{RANK}} nhảy số (1, 1, 3) nên nếu có hai người cùng lương cao nhất thì **không tồn tại hạng 2**. {{ROW_NUMBER}} luôn cho 1, 2, 3… không trùng, nên lấy đúng một người mỗi phòng ban.

### Hiểu nhanh
Hãy tưởng tượng mỗi phòng ban là một lớp học, và cô giáo xếp hạng học sinh theo điểm từ cao xuống thấp. Window function giống như việc cô **ghi thêm cột "hạng" vào sổ điểm** mà **không gộp** học sinh lại (khác GROUP BY, vốn gộp cả lớp thành một dòng). {{PARTITION BY dept_id}} nghĩa là "mỗi lớp xếp hạng riêng", {{ORDER BY salary DESC}} là "điểm cao đứng trước". Khi hai bạn cùng 9 điểm, cách xếp "đồng hạng nhất, bạn 8 điểm hạng nhì" chính là DENSE_RANK; cách "đồng hạng nhất, bạn 8 điểm hạng ba" là RANK; còn "bắt buộc mỗi bạn một số khác nhau" là ROW_NUMBER.

### Thuật ngữ
- **Window function**: hàm tính toán trên một "cửa sổ" các dòng liên quan nhưng vẫn giữ nguyên từng dòng trong kết quả.
- **PARTITION BY**: chia dữ liệu thành các nhóm độc lập; hạng được đánh lại từ 1 ở mỗi nhóm.
- **CTE (WITH … AS)**: một "bảng tạm có tên" chỉ sống trong câu query, giúp chia query thành các bước dễ đọc.
- **Tie-break**: cột phụ trong ORDER BY để phân định thứ tự khi giá trị chính bằng nhau.
- **NULLS LAST**: chỉ thị đặt các dòng NULL xuống cuối khi sắp xếp.
- **Index-only scan**: DB trả kết quả chỉ bằng cách đọc index, không phải đọc bảng.

### Vì sao phải lọc ở lớp ngoài
Window function **không** được phép xuất hiện trong {{WHERE}} (PostgreSQL báo "window functions are not allowed in WHERE", MySQL báo lỗi 3593 "You cannot use the window function '<tên hàm>' in this context"). Thứ tự xử lý logic của một câu SELECT là: FROM → WHERE → GROUP BY → HAVING → **window functions** → SELECT → DISTINCT → ORDER BY → LIMIT. Vì window function chạy *sau* WHERE, muốn lọc theo kết quả của nó thì phải bọc trong subquery/CTE rồi lọc ở bên ngoài.

Cơ chế từng bước khi DB chạy câu mẫu bên dưới:
1. **Đọc và lọc dòng (FROM + WHERE)**: lấy các nhân viên có lương khác NULL. Vì sao trước: giảm số dòng phải sắp xếp ở bước sau.
2. **Chia nhóm theo phòng ban (PARTITION BY)**: DB sort (hoặc đọc index) theo {{dept_id, salary DESC}} để các dòng cùng phòng nằm cạnh nhau. Vì sao: hạng chỉ có nghĩa trong từng phòng.
3. **Gán hạng (DENSE_RANK)**: đi dọc từng nhóm, mỗi khi gặp **mức lương mới** thì tăng hạng thêm 1; gặp lương bằng dòng trước thì giữ nguyên hạng. Vì sao DENSE_RANK: hạng tính theo **giá trị**, không theo người.
4. **Lọc hạng 2 ở lớp ngoài**: lúc này cột {{salary_rank}} đã là một cột bình thường của CTE, nên WHERE bên ngoài dùng được.

~~~text
Phòng KT (sau khi sort salary DESC)
salary : 50   50   40   40   30
DENSE  :  1    1    2    2    3   <- lọc = 2 → lấy 2 người lương 40
RANK   :  1    1    3    3    5   <- không có hạng 2!
ROW_NUM:  1    2    3    4    5
~~~

### So sánh 3 hàm xếp hạng
Ví dụ phòng Kế toán (KT) có dữ liệu:
| id | salary | DENSE_RANK | RANK | ROW_NUMBER |
|---|---|---|---|---|
| 1 | 50 | 1 | 1 | 1 |
| 2 | 50 | 1 | 1 | 2 |
| 3 | 40 | 2 | 3 | 3 |
| 4 | 40 | 2 | 3 | 4 |
| 5 | 30 | 3 | 5 | 5 |

- {{DENSE_RANK = 2}} → id 3, 4: đúng "mức lương thứ 2", 2 người cùng hạng.
- {{RANK = 2}} → **không có ai**: hạng 2 bị nhảy mất, đây là bẫy kinh điển.
- {{ROW_NUMBER <= 2}} → id 1, 2: hai người lương cao nhất, **không** phải "lương thứ 2".

Quy tắc chọn: nghiệp vụ nói "**mức** lương/hạng" (đồng hạng, không nhảy số) → DENSE_RANK; cần đúng N **người** → ROW_NUMBER; cần xếp hạng kiểu thi đấu (đồng hạng rồi **nhảy số**: 1, 1, 3) → RANK.

### SQL mẫu
~~~sql
WITH ranked AS (
    SELECT e.id,
           e.full_name,
           e.dept_id,
           e.salary,
           DENSE_RANK() OVER (
               PARTITION BY e.dept_id
               ORDER BY e.salary DESC NULLS LAST
           ) AS salary_rank
    FROM employee e
    WHERE e.salary IS NOT NULL      -- loại người chưa có lương
)
SELECT r.* FROM ranked r WHERE r.salary_rank = 2;
~~~

### NULL và tiền tệ
- PostgreSQL coi NULL là **lớn hơn mọi giá trị khác**, nên {{ORDER BY salary DESC}} sẽ đẩy dòng lương NULL lên **đầu** ⇒ hạng 1 là người không lương. Luôn ghi rõ {{NULLS LAST}} (MySQL mặc định NULL nằm cuối khi DESC, nhưng MySQL **không hỗ trợ** cú pháp {{NULLS LAST}}; ở MySQL dùng {{ORDER BY salary IS NULL, salary DESC}} hoặc lọc {{salary IS NOT NULL}} như câu mẫu).
- Lương phải kiểu {{DECIMAL}}/{{NUMERIC}}, tuyệt đối không dùng {{FLOAT}} – so sánh {{0.1 + 0.2}} với {{0.3}} sẽ sai.

### Hiệu năng
Window function buộc DB **sort theo (dept_id, salary)**. Nên có index {{(dept_id, salary DESC)}} để phần sort không tốn I/O; nếu bảng chỉ cần vài cột thì có thể đạt index-only scan. Với câu lấy dữ liệu ở Java, dùng native query + projection interface để đỡ thao tác map tay.

### Lỗi hay gặp
1. **Chọn nhầm RANK khi nghiệp vụ là "lương thứ 2"**. Triệu chứng: báo cáo **rỗng** ở đúng những phòng có hai người cùng lương cao nhất, không báo lỗi gì nên rất dễ bị bỏ sót. Cách tránh: đọc kỹ nghiệp vụ ("mức" hay "người") và luôn test bằng dữ liệu có trùng lương.
2. **Viết DENSE_RANK() trong WHERE**. Triệu chứng: lỗi "window functions are not allowed in WHERE". Cách tránh: bọc CTE/subquery rồi lọc ở lớp ngoài.
3. **Quên xử lý NULL**. Triệu chứng: trên PostgreSQL người chưa có lương thành "hạng 1", nên "hạng 2" lại là người lương cao nhất. Cách tránh: {{WHERE salary IS NOT NULL}} hoặc {{NULLS LAST}}.
4. **Thiếu tie-break với ROW_NUMBER**. Triệu chứng: kết quả {{ROW_NUMBER}} đổi giữa hai lần chạy cùng dữ liệu. Cách tránh: luôn thêm cột khóa tăng dần, {{ORDER BY salary DESC, id}}.

Ngoài ra, query này quét toàn bộ bảng nhân sự mỗi lần mở báo cáo: nên cache theo ngày hoặc tính sẵn vào bảng tổng hợp.

### Trả lời miệng 1 phút
"Để lấy mức lương cao thứ hai mỗi phòng, tôi dùng window function DENSE_RANK, partition theo dept_id và order theo salary giảm dần. Vì window function được tính sau WHERE, tôi bọc nó trong một CTE rồi lọc hạng bằng 2 ở lớp ngoài. Tôi chọn DENSE_RANK vì nó xếp hạng theo giá trị: hai người cùng lương cao nhất cùng hạng 1, người kế tiếp là hạng 2. RANK sẽ nhảy từ 1 sang 3 nên có thể ra báo cáo rỗng, còn ROW_NUMBER chỉ phù hợp khi cần đúng N người và phải có tie-break. Tôi cũng loại lương NULL và đặt index (dept_id, salary) để tránh sort lớn. Thực tế tôi từng thấy báo cáo rỗng âm thầm vì dùng RANK, nên giờ tôi luôn test với dữ liệu trùng giá trị."

### Ví dụ đời thực
Triệu chứng: hệ thống chấm công - tính lương (PostgreSQL 15, bảng {{employee}} khoảng 12.000 dòng, 38 phòng ban) có trang "Mức lương bậc 2 theo phòng" dùng để gợi ý khung thưởng; sau kỳ điều chỉnh lương tháng 6, 7 phòng ban bỗng hiển thị "không có dữ liệu" dù mỗi phòng vẫn có 5-20 nhân viên. Không có lỗi 500, log ứng dụng bình thường.
Điều tra: chạy lại câu SQL của trang báo cáo và thấy dùng {{RANK()}} với điều kiện {{rank = 2}}. Kiểm tra dữ liệu các phòng bị ảnh hưởng bằng {{SELECT dept_id, salary, RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) FROM employee WHERE dept_id IN (...)}}, phát hiện 2 người cùng mức lương cao nhất (cùng 42.000.000) nên hạng nhảy 1, 1, 3 – không tồn tại hạng 2. {{EXPLAIN (ANALYZE)}} của query gốc cho thấy Sort theo {{(dept_id, salary DESC)}} mất khoảng 18 ms và quét toàn bảng (Seq Scan) mỗi lần mở trang.
Nguyên nhân gốc: chọn nhầm {{RANK}} trong khi nghiệp vụ hỏi "mức lương thứ 2" (theo giá trị), cộng thêm thiếu {{NULLS LAST}} khiến trên môi trường staging có dòng lương NULL bị đẩy lên hạng 1.
Cách xử lý: đổi sang {{DENSE_RANK}}, thêm {{WHERE e.salary IS NOT NULL}} và {{NULLS LAST}}, tạo index {{CREATE INDEX idx_emp_dept_salary ON employee (dept_id, salary DESC)}}. Kết quả: 7 phòng hiển thị đúng 1-3 người ở mức lương bậc 2; thời gian query giảm còn khoảng 2-3 ms nhờ Index Scan, và nhóm QA thêm bộ dữ liệu có trùng lương vào test hồi quy.

### Trả lời mẫu khi phỏng vấn
"Khi phỏng vấn, tôi trả lời trực tiếp: dùng window function DENSE_RANK, partition theo dept_id và sắp xếp lương giảm dần, rồi bọc trong CTE để lọc hạng bằng 2 ở lớp ngoài, vì window function được tính sau WHERE. Tôi chọn DENSE_RANK vì nghiệp vụ hỏi "mức lương thứ 2" theo giá trị, không theo thứ tự người: hai người cùng lương cao nhất cùng hạng 1, người kế tiếp hạng 2. RANK sẽ nhảy từ 1 sang 3, có thể ra báo cáo rỗng; ROW_NUMBER chỉ đúng khi cần đúng N người và phải có tie-break. Tôi cũng loại lương NULL và đặt index (dept_id, salary DESC). Thực tế tôi từng thấy báo cáo rỗng vì dùng nhầm RANK, nên giờ tôi luôn test với dữ liệu trùng giá trị."
> Senior tip: khi phỏng vấn, hãy trả lời theo thứ tự: "Tôi dùng window function, lọc ở lớp ngoài vì WHERE không nhìn thấy kết quả của window function; DENSE_RANK vì nghiệp vụ hỏi theo **mức lương** chứ không phải theo **thứ tự người**". Việc phân biệt được DENSE_RANK với RANK là dấu hiệu bạn thực sự hiểu window function chứ không chỉ biết cú pháp. Trong dự án thật, hãy ưu tiên giải pháp đơn giản hơn: nếu bảng nhân sự chỉ vài nghìn dòng, một correlated subquery cũng đủ và dễ đọc hơn cho đồng nghiệp không rành SQL.`,
  follow: [
    'Vì sao {{RANK}} không bao giờ trả về hạng 2 khi hai người cùng lương cao nhất?',
    'Làm thế nào để lấy "người có lương cao thứ 2" mà vẫn giữ đúng 1 người mỗi phòng ban?'
  ],
  tags: ['window function', 'DENSE_RANK', 'RANK', 'ROW_NUMBER', 'NULL', 'core']
},
{
  id: 'sql-002',
  topic: 'sql',
  level: 'senior',
  q: 'Bảng transaction_import bị import lặp nên có nhiều bản ghi trùng nhau (cùng external_id). Cần tìm và xoá bản ghi trùng, chỉ giữ lại một bản (bản có id nhỏ nhất). Làm thế nào an toàn trên PostgreSQL và Oracle?',
  a: `**Tóm tắt:** Dùng {{ROW_NUMBER() OVER (PARTITION BY external_id ORDER BY id)}} để đánh dấu bản ghi "giữ lại" (rn = 1), rồi xoá các bản ghi có {{rn > 1}}. PostgreSQL dùng {{DELETE FROM t USING (...)}}; Oracle và MySQL 8 dùng {{DELETE FROM t WHERE id IN (SELECT id FROM (…ROW_NUMBER…))}} – MySQL bắt buộc bọc thêm một lớp derived table, nếu không sẽ lỗi **1093** ("You can't specify target table for update in FROM clause").

### Hiểu nhanh
Giống như danh bạ điện thoại bị đồng bộ hai lần nên một người xuất hiện 3 lần. Bạn không xoá bừa: bạn **xếp các bản trùng của từng người thành hàng**, đánh số 1, 2, 3 theo thứ tự tạo (id nhỏ trước), rồi giữ số 1, xoá số 2 và 3. {{ROW_NUMBER}} chính là cái máy đánh số đó, còn {{PARTITION BY external_id}} là "mỗi người một hàng riêng". Sau khi dọn xong, bạn khoá danh bạ bằng quy tắc "mỗi số điện thoại chỉ được một mục" – đó là unique constraint.

### Thuật ngữ
- **external_id / khóa nghiệp vụ**: định danh do hệ thống nguồn cấp (mã giao dịch ngân hàng), khác với {{id}} tự tăng của bảng.
- **Derived table**: subquery đặt trong FROM, được DB coi như một bảng tạm.
- **Dead tuple**: phiên bản dòng cũ mà PostgreSQL giữ lại sau DELETE/UPDATE cho tới khi VACUUM dọn.
- **VACUUM**: tiến trình của PostgreSQL thu hồi chỗ của dead tuple.
- **Undo log / binlog**: nhật ký của MySQL để rollback và để replica sao chép thay đổi; xoá càng nhiều thì log càng phình.
- **ctid / ROWID**: địa chỉ vật lý của một dòng (trang + vị trí) trong PostgreSQL / Oracle.
- **Upsert**: một lệnh "chưa có thì INSERT, có rồi thì UPDATE hoặc bỏ qua".
- **Idempotent**: chạy một thao tác 1 lần hay 10 lần đều cho cùng kết quả.

### Cơ chế từng bước
1. **Đo trước**: đếm số dòng sẽ xoá (câu SELECT bước 1 bên dưới). Vì sao: so với kỳ vọng nghiệp vụ, nếu con số lệch xa thì dừng lại trước khi mất dữ liệu.
2. **Đánh số trong mỗi nhóm trùng**: {{ROW_NUMBER() OVER (PARTITION BY external_id ORDER BY id)}}. Vì sao ORDER BY id: quy ước "giữ bản cũ nhất" phải xác định, chạy lại luôn ra cùng kết quả.
3. **Chọn dòng rn > 1 và xoá theo id**: DB nối kết quả đánh số với bảng gốc bằng {{id}} (khóa chính, có index) nên tìm dòng cần xoá rất nhanh.
4. **Xoá theo lô và commit từng lô**: vì sao: transaction ngắn thì lock ngắn, log nhỏ, replica không bị trễ.
5. **Thêm unique constraint**: vì sao: chỉ ràng buộc ở DB mới chặn được trùng lặp do hai luồng import chạy song song.

~~~text
external_id | id  | rn  | hành động
EXT-1       | 10  | 1   | giữ
EXT-1       | 57  | 2   | xoá
EXT-1       | 91  | 3   | xoá
EXT-2       | 11  | 1   | giữ   (không trùng, không bị đụng)
~~~

### Vì sao không dùng DISTINCT hay GROUP BY
- {{SELECT DISTINCT *}} không giải quyết được: hai bản ghi trùng *logic* thường khác nhau ở cột thời gian hay sequence tự sinh ⇒ DISTINCT giữ cả hai.
- {{GROUP BY external_id HAVING COUNT(*) > 1}} chỉ **phát hiện** nhóm trùng, không chỉ ra **dòng nào** cần xoá ⇒ phải kết hợp thêm window function.
- Chọn {{ROW_NUMBER}} (không phải RANK/DENSE_RANK) vì cần dãy 1, 2, 3… tuyệt đối, không có lỗ hổng ⇒ xoá {{rn > 1}} luôn để lại đúng một bản ghi mỗi khóa.

### SQL mẫu (PostgreSQL)
~~~sql
-- Bước 1: xem trước sẽ xoá bao nhiêu dòng (chạy trên staging trước)
SELECT count(*) AS rows_to_delete FROM (
    SELECT id, ROW_NUMBER() OVER (PARTITION BY external_id ORDER BY id) AS rn
    FROM transaction_import
) t WHERE t.rn > 1;

-- Bước 2: xoá, giữ lại bản ghi có id nhỏ nhất
WITH dup AS (
    SELECT id FROM (
        SELECT id, ROW_NUMBER() OVER (PARTITION BY external_id ORDER BY id) AS rn
        FROM transaction_import
    ) t WHERE t.rn > 1
)
DELETE FROM transaction_import ti
USING dup d
WHERE ti.id = d.id;
~~~

### Oracle và MySQL 8
~~~sql
-- Oracle: bọc thêm lớp inline view
DELETE FROM transaction_import ti
WHERE ti.id IN (
    SELECT id FROM (
        SELECT id, ROW_NUMBER() OVER (PARTITION BY external_id ORDER BY id) AS rn
        FROM transaction_import
    ) t WHERE t.rn > 1   -- MySQL bắt buộc alias cho derived table; Oracle chấp nhận
);
~~~

### Xoá theo lô, đừng xoá hết một lúc
Xoá hàng triệu dòng trong **một** transaction sẽ giữ lock lâu, sinh lượng dead tuple lớn trên PostgreSQL (bảng phình, vacuum nặng, query chậm dần), MySQL phình undo log và binlog. Nên xoá theo lô 1.000–10.000 dòng, mỗi lô một transaction, chia theo khoảng {{id}} ⇒ nhiều job chạy song song mà không đụng nhau.

Với PostgreSQL có thể xoá theo {{ctid}} (địa chỉ vật lý) để không cần index, nhưng {{ctid}} **đổi mỗi lần UPDATE hay VACUUM FULL** ⇒ không dùng làm định danh lâu dài. Oracle có {{ROWID}} tương tự (cũng đổi khi row di chuyển).

### Cách phòng ngừa tái phát (quan trọng hơn việc dọn dẹp)
- Thêm **unique constraint** trên khóa nghiệp vụ là cách duy nhất đảm bảo không có trùng: {{ALTER TABLE transaction_import ADD CONSTRAINT uk_ext_id UNIQUE (external_id);}}
- Nếu dùng xoá mềm (cột {{deleted_at}}), unique index phải là **partial**: {{CREATE UNIQUE INDEX uk_ext_active ON transaction_import (external_id) WHERE deleted_at IS NULL;}} (PostgreSQL) – nếu không, lần import sau vẫn vi phạm. MySQL không có partial index; cách thay thế là unique trên một generated column (ví dụ cột bằng {{external_id}} khi chưa xoá, NULL khi đã xoá, vì unique index cho phép nhiều NULL).
- Cho import **idempotent** bằng upsert ({{INSERT … ON CONFLICT}}) chứ không phải cứ xoá rồi insert lại.
- Nếu bản ghi trùng đã được bảng khác tham chiếu (FK), phải xoá/xoá mềm ở bảng con trước, hoặc chuyển FK sang bản ghi được giữ lại.

### Lỗi hay gặp
1. **DELETE khi cột khóa chưa có index**. Triệu chứng: full scan, giữ row lock trên rất nhiều dòng trong thời gian dài (MySQL InnoDB còn khoá mọi dòng quét qua – gần như khoá cả bảng), API timeout lúc cao điểm. Cách tránh: kiểm tra plan bằng EXPLAIN, xoá theo {{id}} (khóa chính) và chia lô.
2. **Quên điều kiện phạm vi** (ví dụ chỉ xoá bản ghi tạo trong batch import hôm nay). Triệu chứng: xoá nhầm cả dữ liệu hợp lệ. Cách tránh: đếm trước, chạy thử trên **staging copy** có dữ liệu giống production và đối chiếu số dòng xoá trước khi commit; sao lưu các dòng sẽ xoá sang bảng backup.
3. **Một DELETE khổng lồ trên Oracle**. Triệu chứng: {{DELETE}} ghi cả redo/undo, undo không đủ chỗ dẫn tới {{ORA-01555}} ("snapshot too old") ở các query khác. Cách tránh: chia batch và theo dõi {{UNDO}}.
4. **Chỉ dọn mà không chặn gốc**. Triệu chứng: tuần sau lại có trùng. Cách tránh: unique constraint + upsert.

### Trả lời miệng 1 phút
"Tôi xử lý trùng lặp theo hai phần: dọn dữ liệu hiện tại và chặn tái phát. Để dọn, tôi dùng ROW_NUMBER partition theo external_id, order theo id, nên mỗi nhóm trùng có bản rn bằng 1 là bản cũ nhất; tôi xoá các dòng rn lớn hơn 1. Trên PostgreSQL tôi dùng DELETE USING, trên MySQL phải bọc thêm một derived table để tránh lỗi 1093. Tôi luôn đếm trước, chạy trên staging, rồi xoá theo lô vài nghìn dòng mỗi transaction để không giữ lock lâu và không làm phình dead tuple hay undo. Quan trọng nhất, tôi thêm unique constraint trên external_id và đổi luồng import sang upsert, vì nếu không lần import sau sẽ lại trùng."

### Ví dụ đời thực
Triệu chứng: hệ thống thanh toán nhập dữ liệu từ cổng đối tác (PostgreSQL 14, bảng {{transaction_import}} khoảng 6,8 triệu dòng) bị job import retry sau khi mạng chập chờn; ngày hôm sau đội đối soát báo 14.320 giao dịch có {{external_id}} trùng (khoảng 2,1‰), làm báo cáo doanh thu ngày tăng ảo 1,26 tỷ VND và một số hoá đơn bị ghi nhận hai lần.
Điều tra: đếm nhóm trùng bằng {{SELECT external_id, count(*) c FROM transaction_import GROUP BY external_id HAVING count(*) > 1 ORDER BY c DESC LIMIT 20}} (khoảng 420 ms với index {{(external_id)}} tạm tạo để dò). Xem log worker thấy lỗi timeout rồi retry cùng payload nhưng cột {{external_id}} không có ràng buộc duy nhất. Chạy câu "Bước 1" đếm dòng sẽ xoá trên staging copy cho ra đúng 14.320.
Nguyên nhân gốc: luồng import không idempotent và bảng thiếu unique constraint trên khóa nghiệp vụ {{external_id}}.
Cách xử lý: sao lưu các dòng {{rn > 1}} sang bảng {{transaction_import_dup_backup}}, xoá theo lô 5.000 dòng mỗi transaction (mỗi lô khoảng 0,8-1,2 giây, không giữ lock lâu), sau đó chạy {{ALTER TABLE transaction_import ADD CONSTRAINT uk_txn_external_id UNIQUE (external_id)}} và đổi worker sang {{INSERT ... ON CONFLICT (external_id) DO NOTHING}}. Kết quả: còn 0 nhóm trùng, đối soát khớp số liệu đối tác, lần retry tiếp theo không tạo thêm bản ghi; autovacuum dọn dead tuple trong khoảng 15 phút sau đợt xoá.

### Trả lời mẫu khi phỏng vấn
"Tôi xử lý theo hai phần: dọn dữ liệu trùng hiện tại và chặn tái phát. Để dọn, tôi dùng ROW_NUMBER partition theo external_id, order theo id, nên mỗi nhóm trùng có bản rn bằng 1 là bản cũ nhất; tôi xoá các dòng rn lớn hơn 1. Trên PostgreSQL tôi dùng DELETE USING, trên MySQL phải bọc thêm một derived table để tránh lỗi 1093. Tôi luôn đếm trước, chạy trên staging, rồi xoá theo lô vài nghìn dòng mỗi transaction để không giữ lock lâu và không làm phình dead tuple hay undo. Quan trọng nhất, tôi thêm unique constraint trên external_id và đổi luồng import sang upsert, vì nếu không lần import sau sẽ lại trùng."
> Senior tip: câu hỏi "bạn sẽ xoá trùng thế nào?" thường là câu hỏi bẫy – interviewer muốn nghe bạn nói về **unique constraint + idempotent upsert**, chứ không phải về cú pháp DELETE. Câu trả lời mạnh là: "Tôi sẽ xoá bằng ROW_NUMBER để dọn dữ liệu hiện tại, nhưng cách sửa gốc là thêm unique constraint trên external_id và đổi luồng import sang upsert, vì nếu chỉ xoá thì lần import sau sẽ lại trùng". Đó là tư duy của kỹ sư 4–8 năm: xử lý nguyên nhân, không chỉ triệu chứng.`,
  follow: [
    'Vì sao MySQL 8 báo lỗi 1093 khi xoá trên chính bảng đang được đọc trong subquery?',
    'Khi nào nên xoá mềm (soft delete) thay vì xoá thật, và rủi ro của việc đó?'
  ],
  tags: ['DELETE', 'ROW_NUMBER', 'duplicate', 'unique constraint', 'idempotent', 'core']
},
{
  id: 'sql-003',
  topic: 'sql',
  level: 'senior',
  q: 'Cần tìm khách hàng chưa từng có giao dịch. Bạn viết query bằng NOT EXISTS, NOT IN hay LEFT JOIN ... IS NULL? Khi nào cái nào đúng, và bẫy NULL là gì?',
  a: `**Tóm tắt:** Dùng {{NOT EXISTS}} cho anti-join: an toàn với NULL, rõ nghĩa, và optimizer thường biến nó thành anti-join có index. {{NOT IN}} là cái bẫy: nếu tập kết quả của subquery chứa **một** giá trị NULL thì **không dòng nào** được trả về. {{LEFT JOIN … IS NULL}} cho kết quả tương đương NOT EXISTS nhưng dễ sinh "row explosion" khi join nhiều bảng con và khó đọc hơn.

### Hiểu nhanh
Bạn là quản lý quán cà phê, cầm danh sách hội viên và muốn biết ai **chưa từng mua gì**. Cách NOT EXISTS: với từng hội viên, lật sổ bán hàng và hỏi "có tờ hoá đơn nào mang tên người này không?" – thấy một tờ là dừng, chuyển người khác. Cách NOT IN: bạn chép ra một danh sách "tên trên mọi hoá đơn" rồi so; nhưng nếu có một hoá đơn **bị nhoè tên** (NULL), bạn không dám khẳng định ai "chắc chắn không có trong danh sách" nữa, nên SQL trả về không ai cả. Cách LEFT JOIN giống việc ghim mọi hoá đơn vào thẻ hội viên rồi lấy những thẻ không có hoá đơn nào.

### Thuật ngữ
- **Anti-join**: phép nối lấy các dòng bên trái **không có** dòng khớp bên phải.
- **Semi-join**: phép nối lấy các dòng bên trái **có ít nhất một** dòng khớp, mỗi dòng trái chỉ ra một lần ({{EXISTS}}).
- **Three-valued logic**: logic ba giá trị TRUE / FALSE / UNKNOWN của SQL, sinh ra khi so sánh với NULL.
- **Row explosion (nhân dòng)**: join một-nhiều khiến một dòng cha bị lặp nhiều lần.
- **Hashed SubPlan**: kế hoạch PostgreSQL nạp kết quả subquery vào bảng băm trong bộ nhớ để tra.
- **work_mem**: lượng RAM tối đa PostgreSQL cho một thao tác sort/hash trước khi phải dùng đĩa.
- **Nested Loop / Hash Anti Join**: hai thuật toán nối; nested loop tra index cho từng dòng, hash dựng bảng băm một lần.

### Cơ chế từng bước của NOT EXISTS
1. DB đọc lần lượt từng khách trong {{customers}}. Vì sao: đây là tập ta muốn lọc.
2. Với mỗi khách, tra index {{orders(customer_id, created_at)}} tìm **một** đơn khớp. Vì sao chỉ một: EXISTS chỉ cần biết có/không, nên dừng ngay ở dòng đầu.
3. Nếu không tìm thấy, điều kiện NOT EXISTS là TRUE và khách được giữ. Điều kiện EXISTS chỉ trả TRUE/FALSE, **không bao giờ UNKNOWN**, nên NULL không phá được kết quả.
4. Với bảng lớn, optimizer có thể đổi sang Hash Anti Join: băm toàn bộ {{orders.customer_id}} một lần rồi dò. Vì sao: rẻ hơn khi phần lớn khách phải kiểm tra.

~~~flow
title: NOT EXISTS giữ khách chưa có đơn
dir: TB
orders[(orders.customer_id: 1, 2, NULL)] -> chk{Khách id=3 có đơn?}
chk -> keep[NOT EXISTS đúng: id=3 không có đơn]: không có đơn
chk -> drop[id=1, 2 đã có đơn]: có đơn
src[NOT IN: 3<>NULL UNKNOWN] -> wrong[loại id=3 (sai)]
~~~

### Ba cách viết
| Cách | Subquery có NULL | Ghi chú |
|---|---|---|
| {{NOT EXISTS}} | Không ảnh hưởng | Lựa chọn mặc định cho anti-join |
| {{NOT IN}} | Trả về **0 dòng** | Chỉ dùng khi tập giá trị chắc chắn không NULL |
| {{LEFT JOIN … IS NULL}} | Không ảnh hưởng | Tương đương kết quả, nhưng dễ "nhân dòng" |

### Bẫy NULL của NOT IN – giải thích 3-valued logic
SQL dùng **ba giá trị logic**: TRUE, FALSE và **UNKNOWN**. NULL nghĩa là "chưa biết", nên mọi phép so sánh với NULL cho UNKNOWN:
- {{c.id = NULL}} → UNKNOWN (không bao giờ TRUE) ⇒ không dòng nào khớp.
- {{c.id <> NULL}} → UNKNOWN ⇒ mất hết dòng.
- {{c.id NOT IN (1, NULL)}}: với dòng có id = 5, SQL kiểm tra 5 = 1 (FALSE) rồi 5 = NULL (UNKNOWN) ⇒ kết quả UNKNOWN ⇒ **không trả dòng nào**.
- Chỉ cần **một** NULL trong tập kết quả là đủ để làm cả câu rỗng.
- Trong WHERE chỉ dòng có kết quả TRUE mới được giữ ⇒ UNKNOWN bị loại im lặng.

~~~sql
-- Bẫy: nếu orders có một bản ghi customer_id NULL, câu này trả về 0 dòng
SELECT c.id, c.full_name
FROM customers c
WHERE c.id NOT IN (SELECT o.customer_id FROM orders o);
~~~

### Cách viết đúng
~~~sql
-- Khách hàng chưa có giao dịch nào kể từ 01/01/2026 (giờ VN)
SELECT c.id, c.full_name
FROM customers c
WHERE NOT EXISTS (
    SELECT 1
    FROM orders o
    WHERE o.customer_id = c.id
      AND o.created_at >= TIMESTAMPTZ '2026-01-01 00:00:00+07'
);
~~~
{{NOT EXISTS}} là **anti-join** ({{EXISTS}} mới là semi-join): subquery chỉ cần trả lời "có/không", dừng ngay ở dòng khớp đầu tiên ⇒ index {{(customer_id, created_at)}} là đủ, không cần DISTINCT, không cần so sánh NULL.

### LEFT JOIN … IS NULL
~~~sql
SELECT c.id, c.full_name
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.customer_id IS NULL;
~~~
- Cho **cùng kết quả** với NOT EXISTS nếu chỉ join một bảng con và cột khóa join không NULL.
- Nhưng khi join **hai** bảng con cùng lúc (đơn hàng và thẻ), mỗi khách có 3 đơn và 2 thẻ sẽ sinh **6 dòng**; {{COUNT(*)}} ra 6 thay vì 3. Với NOT EXISTS, mỗi điều kiện là một subquery độc lập, không nhân dòng.
- Phải chọn đúng cột khóa để kiểm tra NULL; nếu cột đó vốn đã nullable ở bảng phải thì điều kiện sai.
- Mọi điều kiện lọc thêm **khác** điều kiện join phải nằm ở {{ON}}, không nằm ở {{WHERE}} – nếu đặt ở WHERE thì LEFT JOIN bị biến thành INNER JOIN.

### Hiệu năng
- NOT EXISTS với index trên cột join ⇒ plan "Anti Join" (Nested Loop Anti Join hoặc Hash Anti Join).
- Không có index, subquery có thể bị chạy lại cho từng dòng ngoài ⇒ tốn. Hãy kiểm tra bằng {{EXPLAIN (ANALYZE)}}.
- PostgreSQL trước bản 19 **không** chuyển {{NOT IN (subquery)}} thành anti-join (vì ngữ nghĩa NULL khác) ⇒ plan là "hashed SubPlan"; từ PostgreSQL 19 chỉ chuyển khi chứng minh được cả hai phía đều không chứa NULL, nên với cột nullable như {{orders.customer_id}} ở đây vẫn là hashed SubPlan; nếu tập con không vừa {{work_mem}} thì thành subplan chạy lại cho từng dòng ⇒ cực chậm. Thêm một lý do để dùng NOT EXISTS.

### Lỗi hay gặp
1. **Đặt điều kiện thời gian sai chỗ**. Triệu chứng: với LEFT JOIN, viết {{WHERE o.created_at >= ...}} ở ngoài làm mất đúng những khách hàng ta muốn tìm (dòng NULL bị loại). Cách tránh: điều kiện thời gian phải nằm **bên trong** subquery của NOT EXISTS, hoặc trong {{ON}} của LEFT JOIN.
2. **NOT IN với cột nullable**. Triệu chứng: {{NOT IN}} với danh sách id lấy từ bảng khác có cột nullable (ví dụ bảng blacklist) ⇒ mất sạch kết quả mà **không báo lỗi**, rất khó phát hiện. Cách tránh: dùng NOT EXISTS; khi thấy query trả về 0 dòng bất thường, hãy kiểm tra NULL trước.
3. **NOT IN với danh sách rất lớn**. Triệu chứng: danh sách chặn hàng nghìn id truyền từ Java làm câu SQL dài, plan chậm. Cách tránh: đưa vào bảng tạm rồi anti-join (NOT EXISTS) thay vì {{NOT IN}}.
4. **Tin JPA sinh SQL tốt**. Triệu chứng: query chậm dù đã viết EXISTS trong JPQL. Cách tránh: bật log SQL và xem SQL thực sự được sinh ra cho {{@Query}} có {{EXISTS}}; với logic anti-join phức tạp, native query dễ kiểm soát hơn.

### Trả lời miệng 1 phút
"Để tìm khách chưa có giao dịch, tôi mặc định dùng NOT EXISTS. Đây là anti-join: với mỗi khách, DB chỉ cần biết có hay không một đơn khớp, nên dừng ở dòng đầu và tận dụng index trên customer_id. NOT IN thì nguy hiểm vì logic ba giá trị: chỉ cần subquery trả về một NULL, phép so sánh với NULL ra UNKNOWN và cả câu trả về rỗng, mà không có lỗi nào. Trên PostgreSQL NOT IN còn không được chuyển thành anti-join nên dễ chậm. LEFT JOIN IS NULL cho cùng kết quả nhưng dễ nhân dòng khi join nhiều bảng con, và lọc sai chỗ là biến thành inner join. Tôi từng gặp báo cáo rỗng vì NOT IN trên bảng blacklist có NULL, từ đó tôi review mọi NOT IN với subquery."

### Ví dụ đời thực
Triệu chứng: hệ thống CRM (PostgreSQL 15, bảng {{customers}} 2,1 triệu dòng, {{orders}} 48 triệu dòng) có báo cáo "Khách chưa phát sinh đơn từ đầu năm" phục vụ đội chăm sóc; sau khi deploy bản vá thêm luồng đồng bộ đơn offline, báo cáo trả về **0 dòng** suốt 3 ngày dù đội kinh doanh chắc chắn có hàng trăm nghìn khách chưa mua. Trang vẫn load trong khoảng 1,8 giây, không lỗi.
Điều tra: chạy riêng subquery {{SELECT customer_id FROM orders WHERE created_at >= TIMESTAMPTZ '2026-01-01 00:00:00+07'}} và thấy có 1 dòng {{customer_id NULL}} (đơn offline chưa gán khách). Câu báo cáo dùng {{c.id NOT IN (subquery)}} nên theo logic ba giá trị, so sánh với NULL cho UNKNOWN và toàn bộ kết quả bị loại. {{EXPLAIN (ANALYZE)}} của câu gốc cho thấy plan "Seq Scan on orders (SubPlan 1)" và 0 row output, xác nhận bẫy NULL chứ không phải thiếu dữ liệu.
Nguyên nhân gốc: chọn {{NOT IN}} trên cột nullable {{orders.customer_id}} và thiếu ràng buộc/validate khi nhập đơn offline.
Cách xử lý: đổi query sang {{NOT EXISTS}} với điều kiện thời gian đặt trong subquery, thêm index {{CREATE INDEX idx_orders_cust_created ON orders (customer_id, created_at)}} (bỏ qua dòng NULL ở phần tử dẫn đầu nhờ dùng EXISTS), đồng thời bổ sung kiểm tra {{customer_id IS NOT NULL}} ở luồng nhập đơn offline. Kết quả: báo cáo trả về 384.215 khách đúng kỳ vọng, thời gian chạy khoảng 620 ms với Nested Loop Anti Join dùng index; ca tiếp theo có thêm 2 đơn {{customer_id}} NULL nhưng báo cáo không bị ảnh hưởng.

### Trả lời mẫu khi phỏng vấn
"Để tìm khách chưa có giao dịch, tôi mặc định dùng NOT EXISTS. Đây là anti-join: với mỗi khách, DB chỉ cần biết có hay không một đơn khớp, nên dừng ở dòng đầu và tận dụng index trên customer_id. NOT IN thì nguy hiểm vì logic ba giá trị: chỉ cần subquery trả về một NULL, phép so sánh với NULL ra UNKNOWN và cả câu trả về rỗng, mà không có lỗi nào. Trên PostgreSQL NOT IN còn không được chuyển thành anti-join nên dễ chậm. LEFT JOIN IS NULL cho cùng kết quả nhưng dễ nhân dòng khi join nhiều bảng con, và lọc sai chỗ là biến thành inner join. Tôi từng gặp báo cáo rỗng vì NOT IN trên bảng blacklist có NULL, từ đó tôi review mọi NOT IN với subquery."
> Senior tip: câu "NOT IN hay NOT EXISTS" là câu hỏi *knock-out* cổ điển. Câu trả lời mạnh là: "Tôi dùng NOT EXISTS vì NOT IN không an toàn với NULL – chỉ cần một NULL trong tập kết quả là toàn bộ câu trả về rỗng; ngoài ra NOT EXISTS được optimizer biến thành anti-join nên dừng sớm và dùng index tốt hơn". Nếu interviewer hỏi tiếp "còn LEFT JOIN IS NULL thì sao", hãy trả lời tiếp về khả năng nhân dòng khi join nhiều bảng con – đó mới là chỗ ứng viên trung bình trả lời sai.`,
  follow: [
    'Giải thích chi tiết ba-valued logic và vì sao NULL trong NOT IN làm cả câu trả về rỗng.',
    'Với một câu anti-join, làm thế nào để biết optimizer chọn Nested Loop Anti Join hay Hash Anti Join?'
  ],
  tags: ['JOIN', 'NOT EXISTS', 'NOT IN', 'anti-join', 'NULL', 'LEFT JOIN', 'core']
},
{
  id: 'sql-004',
  topic: 'sql',
  level: 'mid',
  q: 'WHERE và HAVING khác nhau thế nào, thứ tự thực thi logic của một câu SELECT là gì? Những lỗi nào hay gặp khi dùng GROUP BY mà bạn đã phải sửa cho team?',
  a: `**Tóm tắt:** {{WHERE}} lọc **dòng** trước khi gom nhóm; {{HAVING}} lọc **nhóm** sau khi đã tính aggregate. Thứ tự logic: FROM → WHERE → GROUP BY → HAVING → window functions → SELECT → DISTINCT → ORDER BY → LIMIT. Nguyên tắc nhớ: **điều kiện nào trên cột của bảng gốc thì đặt ở WHERE** – đặt ở HAVING vừa dễ sai logic vừa làm DB gom toàn bộ dữ liệu rồi mới loại.

### Hiểu nhanh
Hình dung bạn kiểm kê hoá đơn của cả năm. **WHERE** giống việc bạn bỏ ngay vào thùng rác những hoá đơn không thuộc tháng 3 **trước khi** chia vào các rổ theo khách. **GROUP BY** là bước chia hoá đơn vào từng rổ, mỗi khách một rổ, rồi cộng tiền mỗi rổ. **HAVING** là bước nhìn vào **tổng tiền trên nhãn mỗi rổ** và loại những rổ dưới 1 triệu. Bạn không thể hỏi "rổ này tổng bao nhiêu" khi còn đang lọc từng tờ hoá đơn (vì vậy aggregate không được nằm trong WHERE), và cũng thật phí công nếu chia hết hoá đơn cả năm vào rổ rồi mới vứt những tờ không phải tháng 3.

### Thuật ngữ
- **Aggregate function**: hàm gộp nhiều dòng thành một giá trị ({{SUM}}, {{COUNT}}, {{AVG}}, {{MIN}}, {{MAX}}).
- **Thứ tự logic**: thứ tự mà chuẩn SQL quy định để hiểu ý nghĩa câu lệnh, khác với thứ tự DB thực sự chạy.
- **ONLY_FULL_GROUP_BY**: chế độ của MySQL bắt mọi cột trong SELECT phải nằm trong GROUP BY hoặc được aggregate.
- **HashAggregate**: thuật toán gom nhóm bằng bảng băm trong RAM (PostgreSQL).
- **Semi-join**: phép nối chỉ kiểm tra "có tồn tại dòng khớp" ({{EXISTS}}).
- **Predicate pushdown**: optimizer đẩy điều kiện lọc xuống càng gần nguồn dữ liệu càng tốt.

### Cơ chế từng bước (thứ tự logic)
1. **FROM / JOIN**: dựng tập dòng nguồn. Vì sao đầu tiên: mọi bước sau đều làm việc trên tập này.
2. **WHERE**: lọc từng dòng; lúc này chưa có nhóm nên không dùng được aggregate.
3. **GROUP BY**: chia dòng vào nhóm; từ đây mỗi nhóm chỉ còn một dòng đại diện.
4. **HAVING**: lọc nhóm bằng aggregate. Vì sao sau GROUP BY: tổng chỉ tồn tại khi nhóm đã gom xong.
5. **Window functions**, rồi **SELECT** (tính biểu thức, đặt alias). Vì sao alias không dùng được trong WHERE: alias sinh ra ở bước này, sau WHERE.
6. **DISTINCT → ORDER BY → LIMIT**: định dạng kết quả cuối cùng; ORDER BY chạy sau SELECT nên dùng được alias.

~~~flow
title: Thứ tự logic WHERE trước HAVING
dir: TB
src[1.000.000 dòng orders cả năm] -> where[WHERE tháng 3: còn 85.000 dòng]
where -> group[GROUP BY customer_id: 12.000 nhóm]
group -> having[HAVING SUM > 1 triệu: còn 900 nhóm]
having -> sel[SELECT/ORDER BY: 900 dòng kết quả]
where -> warn[Lọc tháng ở HAVING (sai): gom 1.000.000]
~~~

### Ví dụ kinh điển: doanh thu tháng 3
~~~sql
-- SAI: tính tổng cả năm rồi mới lọc
SELECT customer_id, SUM(amount) AS total
FROM orders
GROUP BY customer_id
HAVING EXTRACT(MONTH FROM created_at) = 3;

-- ĐÚNG: lọc dòng trước khi gom nhóm
SELECT customer_id, SUM(amount) AS total
FROM orders
WHERE created_at >= DATE '2026-03-01'
  AND created_at <  DATE '2026-04-01'
GROUP BY customer_id
HAVING SUM(amount) > 1000000;
~~~
Câu SAI còn bị báo lỗi "column must appear in the GROUP BY clause" (PostgreSQL) hoặc lỗi **ONLY_FULL_GROUP_BY** (MySQL bật mặc định từ 5.7). Nếu "sửa" bằng cách thêm {{created_at}} vào GROUP BY thì mỗi giao dịch thành một nhóm ⇒ HAVING trả về mọi đơn lớn hơn 1 triệu thay vì tổng theo khách.

### Lỗi hay gặp
Những lỗi tôi đã phải sửa cho team; mỗi lỗi dưới đây đi kèm triệu chứng (thông báo lỗi hoặc số liệu sai) và cách sửa:
1. Dùng aggregate trong WHERE: {{WHERE SUM(amount) > 100}} ⇒ lỗi "aggregate functions are not allowed in WHERE". Muốn lọc theo tổng thì phải qua HAVING.
2. Cột không aggregate trong SELECT: PostgreSQL báo lỗi ngay. Sửa: thêm cột vào GROUP BY, gom bằng {{MAX()/MIN()}}, hoặc dùng window function thay cho GROUP BY.
3. Đếm sai với LEFT JOIN: {{COUNT(*)}} đếm **cả** dòng NULL sinh ra do join, còn {{COUNT(o.id)}} mới đếm đơn hàng thật – cùng một câu, hai kết quả khác nhau. Đây là bug "thống kê số 0" kinh điển ở báo cáo tổng hợp.
4. Dùng alias của SELECT trong WHERE: không DB nào cho phép (WHERE chạy trước SELECT). Trong HAVING: MySQL cho phép (mở rộng riêng), PostgreSQL báo "column does not exist" ⇒ viết lại biểu thức hoặc bọc subquery/CTE. (Alias dùng được trong ORDER BY.)
5. {{HAVING status = 'X'}} với status không nằm trong GROUP BY ⇒ lỗi; điều kiện này phải ở WHERE.
6. Nhầm {{HAVING COUNT(*) > 0}} với {{WHERE EXISTS}}: hai câu cho kết quả giống nhau nhưng plan khác nhau (semi-join vs group + filter).

### Vì sao đặt ở WHERE lại nhanh hơn
WHERE giảm số dòng đi vào bước gom nhóm (hash aggregate / sort) ⇒ ít I/O và ít bộ nhớ. HAVING chỉ lọc **sau** khi đã gom xong nên tốn CPU hơn. Nếu {{EXPLAIN (ANALYZE)}} cho thấy HashAggregate nhận hàng triệu dòng, hãy tự hỏi: điều kiện đó có nên nằm ở WHERE không?

### Aggregate với NULL
- {{COUNT(*)}}, {{COUNT(col)}}, {{COUNT(DISTINCT col)}} khác nhau rõ rệt.
- {{SUM}} bỏ qua NULL và trả về NULL (không phải 0) nếu tất cả dòng đều NULL ⇒ bọc {{COALESCE(SUM(x), 0)}}.
- Trong HAVING, so sánh với NULL cho UNKNOWN ⇒ dòng bị loại. Đừng viết {{HAVING SUM(x) = NULL}} để ý "bằng rỗng".

### Thứ tự logic khác thứ tự vật lý
- Thứ tự trên là thứ tự **logic** bạn phải tôn trọng khi viết. Optimizer có quyền đảo (đẩy điều kiện đơn giản xuống gần nguồn dữ liệu, đổi thứ tự join) nên **không** được dựa vào thứ tự vật lý.
- Điểm dễ sai: {{DISTINCT}} được áp **trước** {{ORDER BY}} ⇒ {{SELECT DISTINCT a, b FROM t ORDER BY c}} là lỗi vì c không nằm trong danh sách chọn (PostgreSQL báo "for SELECT DISTINCT, ORDER BY expressions must appear in select list"; MySQL 5.7+ cũng báo lỗi 3065).

### Pitfall production (báo cáo và hiệu năng)
- GROUP BY theo cột có NULL: **mọi** dòng NULL được gom chung vào **một** nhóm (GROUP BY coi các NULL là "không phân biệt", dù {{NULL = NULL}} là UNKNOWN) ⇒ dùng {{COALESCE(col, 'CHƯA PHÂN LOẠI')}} để đặt nhãn dễ đọc cho nhóm đó.
- GROUP BY theo cột có **rất nhiều giá trị** (ví dụ {{transaction_id}}) là vô nghĩa và tốn bộ nhớ ⇒ đó là lúc nên dùng window function.
- Index trên cột GROUP BY giúp DB dùng index scan thay vì sort + hash ⇒ báo cáo tổng hợp theo cột phân loại nên có index.
- Báo cáo chạy định kỳ (cron) nên ghi kết quả vào bảng tổng hợp thay vì tính lại mỗi lần người dùng mở trang.

### Trả lời miệng 1 phút
"WHERE lọc từng dòng trước khi gom nhóm, còn HAVING lọc các nhóm sau khi đã tính aggregate. Thứ tự logic là FROM, WHERE, GROUP BY, HAVING, rồi mới đến window function, SELECT, DISTINCT, ORDER BY và LIMIT; vì vậy WHERE không dùng được SUM hay alias của SELECT. Quy tắc của tôi là điều kiện nào trên cột gốc thì đặt ở WHERE, vì nó giảm số dòng đi vào bước hash aggregate hoặc sort, còn HAVING chỉ dành cho điều kiện trên tổng. Lỗi tôi hay sửa cho team là lọc tháng ở HAVING, đếm COUNT(*) sau LEFT JOIN nên khách không có đơn vẫn ra 1, và SUM trả NULL thay vì 0. Tôi luôn kiểm tra bằng EXPLAIN ANALYZE xem bước aggregate nhận bao nhiêu dòng."

### Ví dụ đời thực
Triệu chứng: trang báo cáo "Top khách mua tháng 3" (MySQL 8.0, bảng {{orders}} khoảng 9,2 triệu dòng) bắt đầu hết timeout sau khi dữ liệu tích lũy; p95 của API báo cáo tăng từ 1,1 giây lên 27 giây, và dashboard giám sát DB ghi nhận CPU trung bình 78% trong khung giờ chạy báo cáo định kỳ.
Điều tra: lấy slow query log (mức {{long_query_time}} 2 giây) và chạy {{EXPLAIN ANALYZE}}. Query gốc viết {{GROUP BY customer_id}} rồi đặt {{HAVING EXTRACT(MONTH FROM created_at) = 3 AND SUM(amount) > 1000000}}. Plan cho thấy bước gom nhóm phải xử lý gần 9,2 triệu dòng, thời gian thực thi khoảng 24,8 giây, vì hàm {{EXTRACT()}} trên cột không cho phép dùng index và điều kiện tháng không được lọc sớm.
Nguyên nhân gốc: đặt điều kiện trên cột gốc {{created_at}} ở HAVING thay vì WHERE, nên DB gom nhóm toàn bộ lịch sử đơn hàng trước khi loại.
Cách xử lý: chuyển điều kiện thời gian sang WHERE dùng khoảng nửa mở {{WHERE created_at >= '2026-03-01' AND created_at < '2026-04-01'}}, giữ {{HAVING SUM(amount) > 1000000}}, thêm index {{(created_at, customer_id, amount)}}. Kết quả: bước gom nhóm chỉ nhận khoảng 780.000 dòng tháng 3, thời gian query giảm còn 1,4 giây, CPU giờ báo cáo giảm về dưới 20%; reviewer chốt quy tắc "điều kiện cột gốc luôn ở WHERE" vào checklist PR.

### Trả lời mẫu khi phỏng vấn
"WHERE lọc từng dòng trước khi gom nhóm, còn HAVING lọc các nhóm sau khi đã tính aggregate. Thứ tự logic là FROM, WHERE, GROUP BY, HAVING, rồi mới đến window function, SELECT, DISTINCT, ORDER BY và LIMIT; vì vậy WHERE không dùng được SUM hay alias của SELECT. Quy tắc của tôi là điều kiện nào trên cột gốc thì đặt ở WHERE, vì nó giảm số dòng đi vào bước hash aggregate hoặc sort, còn HAVING chỉ dành cho điều kiện trên tổng. Lỗi tôi hay sửa cho team là lọc tháng ở HAVING, đếm COUNT(*) sau LEFT JOIN nên khách không có đơn vẫn ra 1, và SUM trả NULL thay vì 0. Tôi luôn kiểm tra bằng EXPLAIN ANALYZE xem bước aggregate nhận bao nhiêu dòng."
> Senior tip: hãy nhớ câu "**WHERE lọc dòng, HAVING lọc nhóm**" và luôn dùng nó để quyết định điều kiện nằm ở đâu. Khi gặp câu hỏi phỏng vấn về SQL performance, câu trả lời ăn điểm là: "điều kiện trên cột gốc luôn đặt ở WHERE để giảm số dòng đi vào bước aggregate; HAVING chỉ dùng cho điều kiện phụ thuộc kết quả tính tổng". Kèm theo một ví dụ thật từ hệ thống bạn đã sửa – đó là thứ khiến câu trả lời đi từ "biết lý thuyết" sang "đã gặp và xử lý".`,
  follow: [
    'Vì sao {{COUNT(*) }} và {{COUNT(o.id)}} cho hai kết quả khác nhau khi dùng LEFT JOIN?',
    'Khi nào GROUP BY là cách sai và phải chuyển sang window function?'
  ],
  tags: ['WHERE', 'HAVING', 'GROUP BY', 'NULL', 'logical order', 'core']
},
{
  id: 'sql-005',
  topic: 'sql',
  level: 'senior',
  q: 'Bảng transaction(id, customer_id, amount, created_at): cần lấy 3 giao dịch có số tiền lớn nhất của **mỗi** khách hàng. Viết query thế nào? Nếu khách chỉ có 2 giao dịch thì trả 2 dòng, không bị lỗi.',
  a: `**Tóm tắt:** Dùng window function {{ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY amount DESC, id)}} rồi lọc {{rn <= 3}} ở lớp ngoài. {{ROW_NUMBER}} đảm bảo mỗi dòng có số thứ tự duy nhất, không bị trùng nên lọc {{rn <= 3}} trả về đúng 3 dòng (hoặc ít hơn nếu khách ít giao dịch hơn). Đừng dùng {{RANK}} hay {{DENSE_RANK}} vì có thể trả về nhiều hơn 3 dòng khi có trùng số tiền.

### Hiểu nhanh
Giống bảng xếp hạng "3 bàn thắng đẹp nhất của mỗi cầu thủ": mỗi cầu thủ có một danh sách riêng (PARTITION BY customer_id), xếp từ đẹp nhất xuống (ORDER BY amount DESC), rồi đánh số 1, 2, 3, 4… và chỉ giữ số 1 đến 3. Cầu thủ nào chỉ ghi 2 bàn thì danh sách chỉ có số 1 và 2 – không có gì sai, không có lỗi. Nếu hai bàn "đẹp ngang nhau", ta vẫn phải quyết ai đứng trước bằng một quy tắc cố định (ví dụ ghi trước thì đứng trước) – đó là tie-break.

### Thuật ngữ
- **Top-N per group**: bài toán lấy N dòng đầu của mỗi nhóm, là dạng câu hỏi SQL phỏng vấn rất phổ biến.
- **ROW_NUMBER**: đánh số liên tục 1, 2, 3… không trùng trong mỗi partition.
- **Tie-break**: cột phụ (thường là khóa chính) để phân định thứ tự khi giá trị chính bằng nhau.
- **Composite index**: index trên nhiều cột theo đúng thứ tự khai báo.
- **Covering index ({{INCLUDE}})**: index chứa thêm cột phụ để DB trả kết quả mà không phải đọc bảng.
- **LATERAL**: cho phép subquery trong FROM tham chiếu tới cột của bảng đứng trước nó, giống vòng for lồng nhau.
- **Materialized view**: kết quả query được lưu sẵn thành bảng, refresh định kỳ.

### Cơ chế từng bước
1. **Chia partition theo khách**: DB sort (hoặc đọc index) theo {{customer_id, amount DESC, id}}. Vì sao: các giao dịch của cùng khách phải đứng liền nhau và đã có thứ tự.
2. **Đánh số**: đi dọc từng partition, dòng đầu là 1, mỗi dòng tiếp theo +1, sang khách mới quay lại 1. Vì sao ROW_NUMBER: không bao giờ trùng số nên {{rn <= 3}} tối đa 3 dòng.
3. **Lọc ở lớp ngoài**: window function chạy sau WHERE nên phải lọc {{rn <= 3}} ở CTE ngoài.
4. **Khách ít giao dịch**: partition chỉ có 2 dòng thì chỉ có rn 1, 2 ⇒ trả 2 dòng, không cần xử lý đặc biệt.

~~~flow
title: Top 3: ROW_NUMBER so với RANK, DENSE_RANK
dir: TB
amt[Khách 7: 500, 300, 300, 200, 100] -> which{Hàm đánh số nào?}
which -> rn[ROW_NUMBER: 1,2,3,4,5 lấy 3 dòng]: đúng
which -> rank[RANK: 1,2,2,4,5 lấy 3 dòng]: may mắn
which -> dense[DENSE_RANK: 1,2,2,3,4 lấy 4 dòng]: sai
amt -> cust9[Khách 9: 80, 50: rn<=3 lấy 2 dòng]: ít giao dịch hơn
~~~

### Vì sao ROW_NUMBER là lựa chọn đúng
- Nghiệp vụ: "3 giao dịch lớn nhất" – tính theo **thứ tự dòng**, không phải "mức số tiền" ⇒ {{ROW_NUMBER}} cho dãy 1, 2, 3… không có lỗ hổng.
- {{DENSE_RANK <= 3}} lấy mọi dòng thuộc **3 mức số tiền** cao nhất, không phải 3 dòng: chỉ cần có trùng là ra nhiều hơn 3 (ví dụ 4 giao dịch cùng số tiền cao nhất ⇒ ít nhất 4 dòng) ⇒ **sai**.
- {{RANK}} cũng vậy khi trùng ở **biên**: số tiền 100, 90, 80, 80 ⇒ rank 1, 2, 3, 3 ⇒ lọc {{<= 3}} ra 4 dòng.

### SQL mẫu
~~~sql
WITH ranked AS (
    SELECT t.*,
           ROW_NUMBER() OVER (
               PARTITION BY t.customer_id
               ORDER BY t.amount DESC NULLS LAST, t.id
           ) AS rn
    FROM transaction t
)
SELECT r.id, r.customer_id, r.amount, r.created_at
FROM ranked r
WHERE r.rn <= 3
ORDER BY r.customer_id, r.rn;
~~~

### Tie-break là bắt buộc
Luôn thêm cột khóa {{id}} (hoặc {{created_at}} nếu duy nhất) vào {{ORDER BY}}: {{ORDER BY amount DESC, id}}. Nếu không, hai dòng cùng số tiền có thể đổi chỗ giữa các lần chạy ⇒ kết quả {{rn = 1, 2, 3}} không ổn định, gây bug báo cáo lật đật.

### Hiệu năng
- Cần index {{(customer_id, amount DESC, id)}} để đọc sẵn đúng thứ tự, tránh sort (index-only scan chỉ đạt được khi mọi cột SELECT đều nằm trong index, nên câu mẫu chọn cột cụ thể thay vì {{t.*}} sẽ có lợi). PostgreSQL 11+ hỗ trợ covering index ⇒ có thể {{INCLUDE (created_at)}} để trả thêm cột không sort.
- Khi chỉ cần top 3 cho một tập khách nhỏ, {{CROSS JOIN LATERAL (SELECT … WHERE t.customer_id = c.id ORDER BY amount DESC, id LIMIT 3)}} đọc đúng 3 entry index cho mỗi khách thay vì sort cả bảng.
- Với bảng lớn (hàng chục triệu giao dịch), query này vẫn quét toàn bộ bảng. Nên:
  - Chỉ chạy cho tập khách hàng cần (thêm {{WHERE customer_id IN (…)}} hoặc join với bảng khách hàng hoạt động).
  - Hoặc tính trước vào bảng tổng hợp theo ngày/khách (materialized view), refresh định kỳ.

### Lỗi hay gặp
1. **Quên NULLS LAST**. Triệu chứng: dòng {{amount NULL}} bị xếp lên đầu (PostgreSQL) hoặc cuối (MySQL) ⇒ top 3 bị lệch. Cách tránh: luôn ghi rõ (MySQL không có cú pháp NULLS LAST, dùng {{ORDER BY amount IS NULL, amount DESC}}).
2. **Dùng RANK hoặc DENSE_RANK cho "top N dòng"**. Triệu chứng: kết quả thừa dòng, sai yên lặng, không báo lỗi. Cách tránh: ROW_NUMBER + test với dữ liệu trùng số tiền.
3. **Thiếu ORDER BY / tie-break trong window function**. Triệu chứng: kết quả không xác định, khác nhau giữa lần chạy. Cách tránh: {{ORDER BY amount DESC, id}}.
4. **Cố viết bằng JPQL**. Triệu chứng: query khó đọc, khó tối ưu. Cách tránh: trong JPA/Hibernate, dùng native query thay vì cố gắng viết JPQL cho window function (Hibernate 6 có hỗ trợ window function trong HQL nhưng native SQL vẫn dễ kiểm soát plan hơn).

### Trả lời miệng 1 phút
"Đây là bài top-N theo nhóm. Tôi dùng ROW_NUMBER partition theo customer_id, order theo amount giảm dần và id để tie-break, rồi lọc rn nhỏ hơn hoặc bằng 3 ở lớp ngoài vì window function chạy sau WHERE. Khách chỉ có 2 giao dịch thì partition chỉ có rn 1 và 2, nên tự nhiên trả 2 dòng. Tôi không dùng RANK hay DENSE_RANK vì khi trùng số tiền chúng trả nhiều hơn 3 dòng. Về hiệu năng, tôi tạo index (customer_id, amount DESC, id) để tránh sort; nếu chỉ cần cho vài khách thì dùng LATERAL với LIMIT 3 để đọc đúng 3 entry index mỗi khách. Với bảng hàng trăm triệu dòng, tôi tính sẵn vào bảng summary thay vì chạy mỗi lần người dùng click."

### Ví dụ đời thực
Triệu chứng: ứng dụng ngân hàng số (PostgreSQL 15, bảng {{transaction}} 120 triệu dòng) có widget "3 giao dịch lớn nhất" trên trang chi tiết khách; trong đợt khuyến mãi hoàn tiền, nhiều khách có các giao dịch cùng số tiền 500.000 VND và widget hiển thị 4-6 dòng, làm vỡ giao diện bảng (UI chỉ có 3 hàng) và đội CS nhận 47 ticket "hiển thị sai số lượng".
Điều tra: chạy truy vấn native của widget và thấy dùng {{DENSE_RANK() <= 3}}. Kiểm tra một khách bị lỗi: các giao dịch 1.200.000 (rank 1), 800.000 (rank 2), 500.000 (rank 3), 500.000 (rank 3) đều lọt qua, nên ra 4 dòng. {{EXPLAIN (ANALYZE)}} trên production cho thấy WindowAgg + Sort mất khoảng 4,6 giây khi query quét toàn bảng vì chưa có index phù hợp và widget gọi mỗi lần mở trang.
Nguyên nhân gốc: dùng {{DENSE_RANK}} cho yêu cầu "đúng 3 dòng" (top-N theo số dòng) và thiếu tie-break ổn định.
Cách xử lý: đổi sang {{ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY amount DESC, id)}}, tạo index {{(customer_id, amount DESC, id)}}, và vì widget chỉ cần cho 1 khách đang xem nên đổi sang {{LATERAL ... ORDER BY amount DESC, id LIMIT 3}}. Kết quả: luôn trả tối đa 3 dòng (khách chỉ có 2 giao dịch trả 2), thời gian truy vấn cho 1 khách giảm còn 3-5 ms; nhóm QA thêm case trùng {{amount}} để chặn tái phát.

### Trả lời mẫu khi phỏng vấn
"Đây là bài top-N theo nhóm. Tôi dùng ROW_NUMBER partition theo customer_id, order theo amount giảm dần và id để tie-break, rồi lọc rn nhỏ hơn hoặc bằng 3 ở lớp ngoài vì window function chạy sau WHERE. Khách chỉ có 2 giao dịch thì partition chỉ có rn 1 và 2, nên tự nhiên trả 2 dòng. Tôi không dùng RANK hay DENSE_RANK vì khi trùng số tiền chúng trả nhiều hơn 3 dòng. Về hiệu năng, tôi tạo index (customer_id, amount DESC, id) để tránh sort; nếu chỉ cần cho vài khách thì dùng LATERAL với LIMIT 3 để đọc đúng 3 entry index mỗi khách. Với bảng hàng trăm triệu dòng, tôi tính sẵn vào bảng summary thay vì chạy mỗi lần người dùng click."
> Senior tip: câu này hay bị hỏi như "làm thế nào để lấy top N theo nhóm". Câu trả lời điểm cao: "ROW_NUMBER + lọc ở lớp ngoài, luôn có tie-break, có index composite đúng thứ tự". Với team thực sự, hãy nói thêm: "Nếu bảng rất lớn, tôi sẽ không chạy query này trực tiếp trên production mỗi khi người dùng click – tôi sẽ pre-aggregate vào bảng summary theo ngày và chỉ query bảng summary đó".
`,
  follow: [
    'Tại sao không dùng DENSE_RANK cho "top N dòng"?',
    'Làm thế nào để tối ưu query này nếu bảng transaction có 100 triệu dòng?'
  ],
  tags: ['window function', 'ROW_NUMBER', 'top N per group', 'tie-break', 'core'],
},
{
  id: 'sql-006',
  topic: 'sql',
  level: 'senior',
  q: 'Viết query sao kê trên transaction(id, account_id, type IN/OUT, amount, created_at): hiển thị số dư đầu kỳ (từ giao dịch trước, đầu tiên là 0), phát sinh nợ/có và số dư cuối kỳ/lũy kế thế nào?',
  a: `**Tóm tắt:** Dùng window function {{SUM() OVER (PARTITION BY account_id ORDER BY created_at, id ROWS UNBOUNDED PRECEDING)}} để tính số dư lũy kế. Số dư cuối kỳ của dòng trước **chính là** số dư đầu kỳ của dòng sau ⇒ lấy {{LAG(running_balance) OVER (...)}} hoặc dùng {{SUM(...) OVER (...) - amount * sign}} tùy cách tổ chức cột.

### Hiểu nhanh
Hãy nghĩ tới cuốn sổ chi tiêu của bạn: mỗi dòng ghi một khoản thu hoặc chi, và cột cuối cùng là "còn lại bao nhiêu" sau khoản đó. Để điền cột "còn lại", bạn lấy số còn lại của dòng **ngay trên** rồi cộng/trừ khoản hiện tại. {{SUM() OVER (... ROWS UNBOUNDED PRECEDING)}} làm đúng việc đó: cộng dồn từ dòng đầu tiên đến dòng hiện tại, theo thứ tự thời gian, riêng cho từng tài khoản. Số dư đầu kỳ của một dòng chính là "còn lại" của dòng phía trên.

### Thuật ngữ
- **Running balance / running total**: tổng cộng dồn từ đầu tới dòng hiện tại.
- **Window frame (khung cửa sổ)**: tập dòng mà hàm aggregate cửa sổ được phép "nhìn thấy" khi tính cho dòng hiện tại.
- **ROWS vs RANGE**: frame tính theo số dòng vật lý hay theo giá trị của cột ORDER BY.
- **Peer rows**: các dòng có cùng giá trị ORDER BY với dòng hiện tại.
- **LAG()**: hàm lấy giá trị của dòng đứng trước trong cùng partition.
- **Streaming aggregate**: tính dần trên luồng dữ liệu đã sắp xếp, không cần giữ toàn bộ trong bộ nhớ.
- **Ledger / available balance**: số dư sổ sách (đã hạch toán) và số dư khả dụng (trừ cả khoản đang chờ).

### Cơ chế từng bước
1. **Đổi dấu (CTE signed)**: IN thành +amount, OUT thành -amount. Vì sao: để mọi giao dịch cộng được bằng một hàm SUM duy nhất.
2. **Sắp xếp trong từng tài khoản**: theo {{created_at, id}}. Vì sao thêm id: hai giao dịch cùng giây vẫn có thứ tự cố định.
3. **Cộng dồn (SUM OVER ROWS UNBOUNDED PRECEDING)**: mỗi dòng lấy tổng của mình và mọi dòng phía trên. Vì sao ROWS: chỉ tính đúng các dòng đứng trước, không kéo theo dòng cùng timestamp.
4. **Suy ra số dư đầu kỳ**: {{closing - delta}} (tương đương {{LAG(closing)}}, dòng đầu tiên ra 0).

~~~text
id | type | amount | delta | opening | closing (running)
1  | IN   | 100    | +100  |   0     | 100
2  | OUT  |  30    |  -30  | 100     |  70
3  | IN   |  50    |  +50  |  70     | 120
4  | OUT  |  20    |  -20  | 120     | 100
opening(n) = closing(n-1) ; closing(n) = opening(n) + delta(n)
~~~

### Khái niệm running balance
Running balance (số dư lũy kế) = tổng cộng dồn của các giao dịch trước đó tính cả giao dịch hiện tại.
- Nếu type = 'IN' (nạp, thu): + amount
- Nếu type = 'OUT' (rút, chi): - amount
Số dư đầu kỳ = running balance của giao dịch trước = {{LAG(running_balance) OVER (PARTITION BY account_id ORDER BY created_at, id)}}.

### SQL mẫu
~~~sql
WITH signed AS (
    SELECT t.*,
           CASE
               WHEN t.type = 'IN'  THEN t.amount
               WHEN t.type = 'OUT' THEN -t.amount
               ELSE 0
           END AS delta
    FROM transaction t
),
running AS (
    SELECT s.*,
           SUM(s.delta) OVER (
               PARTITION BY s.account_id
               ORDER BY s.created_at, s.id
               ROWS UNBOUNDED PRECEDING
           ) AS running_balance
    FROM signed s
)
SELECT r.id,
       r.account_id,
       r.type,
       r.amount,
       r.created_at,
       -- Số dư đầu kỳ = running_balance - delta
       r.running_balance - r.delta AS opening_balance,
       CASE WHEN r.type = 'IN'  THEN r.amount ELSE 0 END AS credit,
       CASE WHEN r.type = 'OUT' THEN r.amount ELSE 0 END AS debit,
       r.running_balance AS closing_balance,
       r.running_balance AS running_balance_final
FROM running r
ORDER BY r.account_id, r.created_at, r.id;
~~~

### ROWS UNBOUNDED PRECEDING vs RANGE
- {{ROWS UNBOUNDED PRECEDING}}: khung cửa sổ là **số dòng vật lý** từ đầu đến dòng hiện tại. Hiệu năng tốt, xác định.
- {{RANGE UNBOUNDED PRECEDING}}: khung cửa sổ tính theo **giá trị** của ORDER BY – mọi dòng **peer** (cùng giá trị ORDER BY) với dòng hiện tại đều được cộng vào. Nếu chỉ {{ORDER BY created_at}} và hai giao dịch cùng timestamp, cả hai dòng hiện **cùng** running balance (đã cộng cả hai) ⇒ sai sao kê.
- **Bẫy mặc định**: có ORDER BY mà không ghi frame thì frame mặc định là {{RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW}}, không phải ROWS.
- Luôn ghi rõ {{ROWS}} và có khóa duy nhất cuối ORDER BY ({{id}}); khi ORDER BY đã duy nhất thì ROWS và RANGE cho cùng kết quả, nhưng ROWS rõ nghĩa và thường rẻ hơn.

### Số dư đầu kỳ = 0 cho giao dịch đầu tiên
{{LAG(running_balance) OVER (PARTITION BY account_id ORDER BY created_at, id)}} trả về NULL cho dòng đầu ⇒ dùng {{COALESCE(..., 0)}}.
Với query trên, {{opening_balance = running_balance - delta}} tự xử lý: giao dịch đầu tiên có running_balance = delta ⇒ opening_balance = 0.

### Hiệu năng & index
Index composite: {{(account_id, created_at, id)}}. Cửa sổ {{ROWS UNBOUNDED PRECEDING}} cho phép DB dùng index scan tuần tự, không sort, tính running sum trên luồng (streaming aggregate) ⇒ rất nhanh.

### Lỗi hay gặp
1. **Không có id trong ORDER BY**. Triệu chứng: giao dịch cùng giây (cùng {{created_at}}) không có thứ tự ổn định ⇒ running balance "nhảy" khi chạy lại; nếu dùng frame RANGE mặc định thì hai dòng cùng giây hiện cùng một số dư. Cách tránh: luôn thêm {{id}} và ghi rõ {{ROWS}}.
2. **Kiểu tiền tệ sai**. Triệu chứng: số dư lệch vài đồng sau hàng nghìn giao dịch. Cách tránh: {{amount}} phải {{DECIMAL}}/{{NUMERIC}}, không bao giờ {{FLOAT}}/{{DOUBLE}}; running sum của float sinh sai số tích lũy. Ở Java dùng {{BigDecimal}}.
3. **Lọc kỳ trước khi cộng dồn**. Triệu chứng: sao kê tháng 3 bắt đầu từ số dư 0. Cách tránh: xem mục "Sao kê theo kỳ" bên dưới.

### Pitfall production khác
- Nếu hệ thống có "điều chỉnh" (adjustment) sửa giao dịch cũ ⇒ running balance từ đó về sau đều sai. Giải pháp: cột {{version}} hoặc {{effective_from}}, tính lại running balance từ giao dịch bị sửa trở đi (hoặc dùng event sourcing).
- Sao kê theo kỳ (ví dụ tháng 3): nếu lọc {{created_at}} ở WHERE **trong** CTE trước window function thì running sum bắt đầu từ 0 ⇒ sai số dư. Phải cộng số dư đầu kỳ (snapshot cuối kỳ trước hoặc tổng giao dịch trước kỳ) rồi mới cộng dồn, hoặc tính window trên toàn lịch sử rồi lọc kỳ ở lớp ngoài.
- Cần phân biệt "số dư khả dụng" (available balance) và "số dư sổ sách" (ledger balance). Số dư khả dụng trừ đi giao dịch chờ duyệt (pending) ⇒ cần cột {{status}}.

### Trả lời miệng 1 phút
"Running balance là tổng cộng dồn các giao dịch tính tới dòng hiện tại. Tôi đổi dấu trước, IN là cộng, OUT là trừ, rồi dùng SUM OVER partition theo account_id, order theo created_at và id, với frame ROWS UNBOUNDED PRECEDING. Số dư cuối kỳ là giá trị cộng dồn đó, số dư đầu kỳ bằng cuối kỳ trừ đi delta, tương đương LAG của dòng trước, dòng đầu tiên ra 0. Tôi ghi rõ ROWS vì mặc định là RANGE: nếu thiếu tie-break id, hai giao dịch cùng timestamp sẽ hiện cùng số dư. Với index (account_id, created_at, id), DB đọc theo thứ tự và cộng dồn kiểu streaming, không cần self-join. Kinh nghiệm của tôi là sao kê theo kỳ phải cộng số dư đầu kỳ, nếu không mọi tháng đều bắt đầu từ 0."

### Ví dụ đời thực
Triệu chứng: module sao kê tài khoản (PostgreSQL 14, bảng {{transaction}} 26 triệu dòng) bị khách hàng khiếu nại: 18 tài khoản có 2 giao dịch phát sinh cùng giây (do job nhận tiền hàng loạt) hiển thị **cùng số dư cuối kỳ**, và khi xuất sao kê tháng 4 thì số dư đầu tháng luôn là 0 dù tài khoản đã có dư từ tháng 3. Bộ phận kế toán phát hiện chênh lệch tổng 96.400.000 VND trên mẫu kiểm tra 500 tài khoản.
Điều tra: đọc câu SQL sinh sao kê và thấy {{SUM(delta) OVER (PARTITION BY account_id ORDER BY created_at)}} không ghi frame và không có {{id}} – frame mặc định là {{RANGE UNBOUNDED PRECEDING}}, nên hai dòng cùng {{created_at}} là peer và cùng nhận tổng gồm cả hai. Với lỗi tháng 4, CTE trung gian lọc {{WHERE created_at >= '2026-04-01' AND created_at < '2026-05-01'}} trước khi tính window, khiến running sum bắt đầu từ 0.
Nguyên nhân gốc: dựa vào frame mặc định (RANGE), thiếu tie-break {{id}}, và tính cộng dồn trên tập đã lọc kỳ thay vì cộng số dư đầu kỳ.
Cách xử lý: thêm {{, t.id}} vào ORDER BY và ghi rõ {{ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW}}; tính opening balance kỳ bằng tổng delta trước đầu kỳ (hoặc snapshot cuối kỳ trước) rồi cộng dồn; tạo index {{(account_id, created_at, id)}}. Kết quả: 18 tài khoản có số dư cuối kỳ khác nhau đúng thứ tự id, số dư đầu tháng 4 khớp snapshot tháng 3, truy vấn sao kê 1 tài khoản/1 tháng chạy khoảng 12 ms; mẫu kiểm tra 500 tài khoản không còn chênh lệch.

### Trả lời mẫu khi phỏng vấn
"Running balance là tổng cộng dồn các giao dịch tính tới dòng hiện tại. Tôi đổi dấu trước, IN là cộng, OUT là trừ, rồi dùng SUM OVER partition theo account_id, order theo created_at và id, với frame ROWS UNBOUNDED PRECEDING. Số dư cuối kỳ là giá trị cộng dồn đó, số dư đầu kỳ bằng cuối kỳ trừ đi delta, tương đương LAG của dòng trước, dòng đầu tiên ra 0. Tôi ghi rõ ROWS vì mặc định là RANGE: nếu thiếu tie-break id, hai giao dịch cùng timestamp sẽ hiện cùng số dư. Với index (account_id, created_at, id), DB đọc theo thứ tự và cộng dồn kiểu streaming, không cần self-join. Kinh nghiệm của tôi là sao kê theo kỳ phải cộng số dư đầu kỳ, nếu không mọi tháng đều bắt đầu từ 0."
> Senior tip: khi phỏng vấn, hãy vẽ minh họa: "Giao dịch 1: nạp 100 → running 100; GD 2: rút 30 → running 70; GD 3: nạp 50 → running 120". Sau đó nói: "Tôi dùng SUM OVER ROWS UNBOUNDED PRECEDING vì nó streaming, không cần self-join, index (account_id, created_at, id) cho plan tối ưu". Interviewer senior sẽ gật gù vì bạn nói được streaming aggregate và tie-break.
`,
  follow: [
    'Tại sao phải dùng ROWS UNBOUNDED PRECEDING thay vì RANGE?',
    'Nếu một giao dịch cũ bị sửa (adjustment), bạn sẽ cập nhật running balance thế nào mà không lock toàn bảng?'
  ],
  tags: ['window function', 'running total', 'running balance', 'SUM OVER', 'ROWS UNBOUNDED PRECEDING', 'core'],
},
{
  id: 'sql-007',
  topic: 'sql',
  level: 'senior',
  q: 'Bảng login_history(user_id, login_date): tìm chuỗi ngày đăng nhập liên tiếp dài nhất của mỗi người dùng (streak). Ví dụ: user A đăng nhập 1/1, 2/1, 3/1, 5/1 → streak dài nhất là 3 ngày (1–3/1). Viết query bằng kỹ thuật Gaps and Islands.',
  a: `**Tóm tắt:** Kỹ thuật **Gaps and Islands**: dùng {{ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY login_date)}} trừ vào {{login_date}} (hoặc date_diff) để tạo **grouping key** – các ngày liên tiếp sẽ cho **cùng một giá trị**, ngày cách nhau cho giá trị khác. Sau đó {{GROUP BY user_id, grouping_key}} đếm {{COUNT(*)}} lấy max.

### Hiểu nhanh
Hình dung một hàng người xếp hàng mua vé, mỗi người cầm vé số ngày đăng nhập (1, 2, 3, 5, 6, 9) và được phát thêm số thứ tự trong hàng (1, 2, 3, 4, 5, 6). Nếu các ngày liền nhau, cả hai con số **cùng tăng 1 mỗi bước**, nên hiệu "ngày trừ số thứ tự" giữ nguyên. Khi có một ngày bị bỏ (gap), số ngày nhảy 2 còn số thứ tự chỉ tăng 1, nên hiệu thay đổi – một "hòn đảo" mới bắt đầu. Gom theo hiệu đó là ra từng chuỗi liên tiếp, đếm số dòng là ra độ dài streak.

### Thuật ngữ
- **Gaps and Islands**: họ bài toán tìm các đoạn liên tiếp (island) và các khoảng trống (gap) trong dữ liệu có thứ tự.
- **Island**: một chuỗi giá trị liên tiếp không đứt (ví dụ 1/1–3/1).
- **Gap**: khoảng bị thiếu giữa hai island (ví dụ ngày 4/1).
- **Grouping key**: giá trị tính ra để các dòng cùng island có chung khóa, dùng cho GROUP BY.
- **Interval**: kiểu dữ liệu khoảng thời gian của PostgreSQL (ví dụ {{INTERVAL '3 days'}}).
- **Streak**: chuỗi ngày hoạt động liên tục của người dùng.

### Cơ chế từng bước
1. **Khử trùng ngày**: mỗi user mỗi ngày chỉ giữ một dòng. Vì sao: hai lần đăng nhập cùng ngày làm row_number tăng mà ngày không tăng ⇒ hỏng key.
2. **Đánh số theo ngày** ({{ROW_NUMBER}} partition theo user). Vì sao: tạo dãy tăng đều 1, 2, 3… làm mốc so sánh.
3. **Tính key = ngày − rn**. Vì sao: trong một island cả hai tăng cùng nhịp nên hiệu là hằng số.
4. **GROUP BY user_id, key**: mỗi nhóm là một streak; {{MIN}} là ngày bắt đầu, {{MAX}} ngày kết thúc, {{COUNT}} độ dài.
5. **Chọn streak dài nhất** bằng ROW_NUMBER theo độ dài giảm dần.

~~~flow
title: Gaps and Islands: ngày trừ rn gom island
dir: TB
days[Ngày: 1, 2, 3, 5, 6, 9] -> rn[Rn: 1, 2, 3, 4, 5, 6]
rn -> key[Key ngày - rn: 0, 0, 0, 1, 1, 3]
key -> islA[Island A: key 0, ngày 1-3, dài 3]
key -> islB[Island B: key 1, ngày 5-6, dài 2]
key -> islC[Island C: key 3, ngày 9, dài 1]
islA -> best[Streak dài nhất: 3 ngày]
~~~

### Nguyên lý: tại sao trừ row_number ra được island
Giả sử login_date là các ngày: 1, 2, 3, 5, 6, 9. Row_number: 1, 2, 3, 4, 5, 6.
Tính {{login_date - row_number}} (PostgreSQL: {{login_date - INTERVAL '1 day' * rn}}, MySQL: {{DATE_SUB(login_date, INTERVAL rn DAY)}}):
| login_date | rn | login_date - rn |
|---|---|---|
| 1/1 | 1 | 31/12 (năm trước) |
| 2/1 | 2 | 31/12 |
| 3/1 | 3 | 31/12 |
| 5/1 | 4 | 1/1 |
| 6/1 | 5 | 1/1 |
| 9/1 | 6 | 3/1 |

Các ngày **liên tiếp** cho **cùng giá trị** (31/12, 1/1) ⇒ đó chính là **island**. Ngày cách nhau (gap) cho giá trị khác.

### SQL mẫu (PostgreSQL)
~~~sql
WITH numbered AS (
    SELECT lh.user_id,
           lh.login_date,
           ROW_NUMBER() OVER (PARTITION BY lh.user_id ORDER BY lh.login_date) AS rn
    FROM login_history lh
),
grouped AS (
    SELECT n.user_id,
           n.login_date,
           -- grouping key: ngày trừ đi row_number (interval 1 ngày)
           n.login_date - (n.rn || ' days')::interval AS grp
    FROM numbered n
)
SELECT g.user_id,
       MIN(g.login_date) AS streak_start,
       MAX(g.login_date) AS streak_end,
       COUNT(*) AS streak_length
FROM grouped g
GROUP BY g.user_id, g.grp
ORDER BY g.user_id, streak_length DESC;
~~~

### Lấy streak dài nhất mỗi user
~~~sql
WITH streaks AS (
    -- CTE grouped như trên
    SELECT g.user_id,
           MIN(g.login_date) AS start_date,
           MAX(g.login_date) AS end_date,
           COUNT(*) AS length
    FROM grouped g
    GROUP BY g.user_id, g.grp
)
SELECT s.user_id, s.start_date, s.end_date, s.length
FROM (
    SELECT *, ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY length DESC, start_date DESC) AS rn
    FROM streaks
) s
WHERE s.rn = 1;
~~~

Ghi chú: trên PostgreSQL, {{date - interval}} trả về kiểu {{timestamp}}; vẫn group được, nhưng gọn hơn là {{n.login_date - n.rn::int}} (date trừ số nguyên ra date). Ở truy vấn "streak dài nhất", {{start_date DESC}} là tie-break: hai streak dài bằng nhau thì lấy streak gần nhất.

### MySQL / SQL Server
MySQL: {{DATE_SUB(login_date, INTERVAL rn DAY)}} hoặc {{login_date - INTERVAL rn DAY}}.
SQL Server: {{DATEADD(day, -rn, login_date)}}.

### Lưu ý về duplicate ngày
Nếu user đăng nhập **nhiều lần trong một ngày**, {{ROW_NUMBER}} sẽ đếm từng dòng ⇒ grouping key bị sai. Cần **distinct ngày trước**:
~~~sql
SELECT DISTINCT user_id, login_date::date AS login_date FROM login_history
~~~
Sau đó mới áp dụng window function.

### Ứng dụng rộng
Kỹ thuật này dùng cho mọi bài toán "chuỗi liên tiếp":
- Giao dịch liên tiếp (fraud detection: 5 giao dịch trong 5 phút)
- Sự kiện sensor IoT (mất tín hiệu bao lâu)
- Hành vi người dùng (ngày dùng app liên tiếp)

### Lỗi hay gặp
1. **Quên DISTINCT ngày**. Triệu chứng: nhiều đăng nhập/ngày làm vỡ streak (streak bị cắt vụn hoặc độ dài đếm cả số lần đăng nhập). Cách tránh: khử trùng {{(user_id, ngày)}} trước khi đánh số; nếu đếm độ dài thì {{COUNT(DISTINCT login_date)}}.
2. **Không xử lý múi giờ**. Triệu chứng: {{login_date}} lưu UTC, user ở múi giờ +07 đăng nhập lúc 6 giờ sáng bị tính sang ngày hôm trước ⇒ streak tính theo UTC sai so với quan điểm user. Cách tránh: luôn convert về múi giờ user trước khi cắt lấy ngày.
3. **Dùng RANGE thay vì ROWS** (không áp dụng ở đây vì không dùng window aggregate, nhưng nếu biến thể dùng SUM OVER thì nhớ ROWS).
4. **Thiếu index**. Triệu chứng: query chạy hàng phút trên bảng lớn. Cách tránh: cần index {{(user_id, login_date)}}; với app lớn, cập nhật streak tăng dần mỗi ngày vào bảng riêng thay vì tính lại toàn lịch sử.

### Trả lời miệng 1 phút
"Đây là bài Gaps and Islands. Đầu tiên tôi khử trùng để mỗi user mỗi ngày chỉ còn một dòng. Sau đó tôi đánh ROW_NUMBER theo ngày trong từng user và lấy ngày trừ đi số thứ tự đó. Trong một chuỗi ngày liên tiếp, ngày và số thứ tự cùng tăng 1 nên hiệu không đổi, còn khi có ngày bị bỏ thì hiệu nhảy sang giá trị mới. Tôi group theo user và hiệu đó để ra từng streak với ngày bắt đầu, kết thúc và độ dài, rồi lấy streak dài nhất bằng ROW_NUMBER. Cách này chỉ cần một lần sort, có index (user_id, login_date) là chạy tốt. Hai lỗi tôi đã gặp thật là quên khử trùng ngày và tính ngày theo UTC thay vì múi giờ của người dùng."

### Ví dụ đời thực
Triệu chứng: hệ thống gamification (PostgreSQL 15, bảng {{login_history}} 4,2 triệu dòng) tính chuỗi đăng nhập liên tiếp để trao huy hiệu "người kiên trì". Sau khi deploy sang production, 2,8% người dùng (khoảng 11.600 tài khoản) nhận sai huy hiệu: streak hiển thị 5–7 ngày nhưng thực tế chỉ 2–3 ngày. Log ứng dụng không báo lỗi, metric streak trung bình tăng bất thường từ 3,2 lên 4,7.
Điều tra: chạy query kiểm tra dữ liệu thô {{SELECT user_id, login_date, COUNT(*) OVER (PARTITION BY user_id ORDER BY login_date) FROM login_history WHERE user_id IN (mẫu 100 tài khoản bị lỗi)}} phát hiện: (1) user đăng nhập nhiều lần/ngày (2–5 lần) làm {{ROW_NUMBER}} tăng mà ngày không tăng, grouping key bị vỡ; (2) {{login_date}} lưu UTC, user ở múi giờ +07 đăng nhập lúc 6 giờ sáng bị tính sang ngày hôm trước, streak theo UTC lệch 1 ngày so với quan điểm người dùng. {{EXPLAIN (ANALYZE)}} cho thấy CTE numbered sort mất 8 ms, grouped 3 ms.
Nguyên nhân gốc: quên khử trùng theo (user, ngày) trước window function, và không convert múi giờ về giờ người dùng khi cắt ngày.
Cách xử lý: thêm CTE distinct {{SELECT DISTINCT user_id, (login_date AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS local_date FROM login_history}} rồi mới áp dụng Gaps and Islands trên {{local_date}}. Kết quả: tỷ lệ sai streak giảm từ 2,8% xuống 0%, query p95 3–8 ms, QA thêm case dữ liệu trùng ngày và múi giờ +07 vào bộ test hồi quy.

### Trả lời mẫu khi phỏng vấn
"Đây là bài Gaps and Islands. Đầu tiên tôi khử trùng để mỗi user mỗi ngày chỉ còn một dòng. Sau đó tôi đánh ROW_NUMBER theo ngày trong từng user và lấy ngày trừ đi số thứ tự đó. Trong một chuỗi ngày liên tiếp, ngày và số thứ tự cùng tăng 1 nên hiệu không đổi, còn khi có ngày bị bỏ thì hiệu nhảy sang giá trị mới. Tôi group theo user và hiệu đó để ra từng streak với ngày bắt đầu, kết thúc và độ dài, rồi lấy streak dài nhất bằng ROW_NUMBER. Cách này chỉ cần một lần sort, có index (user_id, login_date) là chạy tốt. Hai lỗi tôi đã gặp thật là quên khử trùng ngày và tính ngày theo UTC thay vì múi giờ của người dùng."
> Senior tip: đây là câu hỏi "có biết pattern không". Câu trả lời nhanh: "Gaps and Islands – trừ row_number khỏi ngày để tạo grouping key, rồi group by key đó". Nếu interviewer hỏi "làm sao khi có nhiều lần đăng nhập một ngày", bạn trả lời ngay "distinct ngày trước khi window function". Đó là dấu hiệu bạn đã thực sự giải quyết bài toán này trên production.
`,
  follow: [
    'Tại sao {{login_date - row_number}} lại cho cùng giá trị cho các ngày liên tiếp?',
    'Làm thế nào nếu cần tìm streak "ít nhất 1 lần/ngày trong 7 ngày" (cho phép bỏ lỡ 1 ngày)?'
  ],
  tags: ['gaps and islands', 'streak', 'consecutive days', 'window function', 'ROW_NUMBER'],
},
{
  id: 'sql-008',
  topic: 'sql',
  level: 'senior',
  q: 'Bảng sales(sale_date, product_id, amount): cần pivot doanh số theo tháng thành cột (Tháng 1, Tháng 2... Tháng 12), đồng thời so sánh cùng kỳ năm trước (YoY). Viết query động (dynamic) không hard-code 12 cột.',
  a: `**Tóm tắt:** Pivot dùng {{SUM(CASE WHEN EXTRACT(MONTH FROM sale_date) = m THEN amount ELSE 0 END)}} cho từng tháng. **Dynamic pivot** (không hard-code 12 cột) **không làm được trong SQL thuần** vì SQL yêu cầu danh sách cột xác định tại compile time. Giải pháp: (1) viết 12 cột tường minh – đủ cho báo cáo cố định, (2) dùng {{crosstab}} extension (PostgreSQL) hoặc dynamic SQL trong stored procedure, (3) tốt nhất: pivot ở **application layer** (Java) sau khi query dữ liệu gọn.

### Hiểu nhanh
Dữ liệu bán hàng trong DB giống một cuốn sổ ghi từng dòng "ngày – sản phẩm – tiền" (dạng **dọc**). Sếp lại muốn xem một bảng Excel **ngang**: mỗi sản phẩm một dòng, mỗi tháng một cột. Pivot là việc "xoay" sổ dọc thành bảng ngang. Trong SQL, mỗi cột tháng là một cái "rổ" {{SUM(CASE WHEN tháng = m ...)}}: duyệt từng dòng, dòng thuộc tháng nào thì bỏ tiền vào rổ tháng đó. Vấn đề là SQL phải biết **trước** có bao nhiêu rổ (bao nhiêu cột) trước khi chạy – giống như bạn phải kẻ sẵn khung bảng trước khi điền số.

### Thuật ngữ
- **Pivot**: xoay dữ liệu từ dạng dòng (long) sang dạng cột (wide).
- **Long format / wide format**: dạng dọc (mỗi dòng một cặp khóa–giá trị) và dạng ngang (mỗi giá trị một cột).
- **Conditional aggregation**: aggregate có điều kiện bên trong, ví dụ {{SUM(CASE WHEN … THEN amount ELSE 0 END)}}.
- **YoY (Year over Year)**: so sánh một kỳ với cùng kỳ năm trước.
- **crosstab / tablefunc**: hàm pivot của extension {{tablefunc}} trong PostgreSQL.
- **Dynamic SQL**: câu SQL được ghép thành chuỗi lúc chạy rồi mới thực thi.
- **Compile time (của câu SQL)**: lúc DB phân tích câu lệnh và phải biết chính xác các cột kết quả cùng kiểu dữ liệu.

### Cơ chế từng bước (conditional aggregation)
1. **Lọc khoảng ngày** bằng điều kiện dạng {{>= đầu năm AND < đầu năm sau}}. Vì sao: dùng được index trên {{sale_date}} (bọc hàm EXTRACT vào cột ở WHERE sẽ làm mất index).
2. **GROUP BY product_id**: mỗi sản phẩm thành một nhóm.
3. **Với mỗi dòng trong nhóm**, 12 biểu thức CASE cùng được đánh giá; chỉ biểu thức của đúng tháng đó trả {{amount}}, 11 cái còn lại trả 0.
4. **SUM từng cột**: rổ tháng nào nhận tiền của tháng đó. Vì sao ELSE 0: tháng không có giao dịch ra 0 thay vì NULL.
5. **YoY**: làm lại cho năm trước rồi LEFT JOIN theo product_id và {{yr = yr - 1}}.

~~~text
long format                    wide format
prod | tháng | tiền            prod | m1  | m2  | m3
A    | 1     | 100     ──►     A    | 100 | 0   | 70
A    | 3     | 70              B    | 0   | 50  | 0
B    | 2     | 50
YoY% = (m1_2026 - m1_2025) / NULLIF(m1_2025, 0) * 100
~~~

### Pivot tường minh (fixed 12 cột) – cách dùng nhiều nhất
~~~sql
SELECT s.product_id,
       SUM(CASE WHEN EXTRACT(MONTH FROM s.sale_date) = 1  THEN s.amount ELSE 0 END) AS m1,
       SUM(CASE WHEN EXTRACT(MONTH FROM s.sale_date) = 2  THEN s.amount ELSE 0 END) AS m2,
       SUM(CASE WHEN EXTRACT(MONTH FROM s.sale_date) = 3  THEN s.amount ELSE 0 END) AS m3,
       -- ... đến m12
       SUM(CASE WHEN EXTRACT(MONTH FROM s.sale_date) = 12 THEN s.amount ELSE 0 END) AS m12,
       SUM(s.amount) AS total_year
FROM sales s
WHERE s.sale_date >= DATE '2026-01-01'
  AND s.sale_date <  DATE '2027-01-01'
GROUP BY s.product_id
ORDER BY s.product_id;
~~~

### So sánh YoY (Year over Year)
Thêm cột năm vào GROUP BY, rồi self-join hoặc dùng window function {{LAG}} trên cột năm:
~~~sql
WITH yearly AS (
    SELECT EXTRACT(YEAR FROM s.sale_date)::int AS yr,
           EXTRACT(MONTH FROM s.sale_date)::int AS mo,
           s.product_id,
           SUM(s.amount) AS amount
    FROM sales s
    WHERE s.sale_date >= DATE '2025-01-01'
      AND s.sale_date <  DATE '2027-01-01'
    GROUP BY yr, mo, s.product_id
),
pivoted AS (
    SELECT product_id,
           yr,
           SUM(CASE WHEN mo = 1  THEN amount ELSE 0 END) AS m1,
           -- ... m12
           SUM(CASE WHEN mo = 12 THEN amount ELSE 0 END) AS m12
    FROM yearly
    GROUP BY product_id, yr
)
SELECT cur.product_id,
       cur.m1  AS m1_2026,  prv.m1  AS m1_2025,
       cur.m2  AS m2_2026,  prv.m2  AS m2_2025,
       -- ...
       cur.m12 AS m12_2026, prv.m12 AS m12_2025
FROM pivoted cur
LEFT JOIN pivoted prv ON prv.product_id = cur.product_id AND prv.yr = cur.yr - 1
WHERE cur.yr = 2026;
~~~

### Dynamic pivot với crosstab (PostgreSQL)
Cần extension {{tablefunc}}: {{CREATE EXTENSION tablefunc;}}
~~~sql
SELECT * FROM crosstab(
    $$
    SELECT product_id,
           EXTRACT(MONTH FROM sale_date)::int AS month,
           SUM(amount)
    FROM sales
    WHERE sale_date >= '2026-01-01' AND sale_date < '2027-01-01'
    GROUP BY product_id, month
    ORDER BY product_id, month
    $$,
    $$ SELECT generate_series(1,12) $$
) AS ct(product_id bigint, m1 numeric, m2 numeric, /* ... */ m12 numeric);
-- product_id phải khai báo đúng kiểu cột gốc; liệt kê đủ m1..m12
~~~
- Câu 1: dữ liệu (row header, category, value).
- Câu 2: danh sách category (1..12) – đảm bảo đủ 12 cột kể cả tháng không có dữ liệu.
- Nhược điểm: vẫn phải khai báo kiểu trả về ({{AS ct(...)}}), không thực sự dynamic.

### Dynamic SQL trong stored procedure
Viết PL/pgSQL build câu SELECT dưới dạng chuỗi rồi {{EXECUTE}}. Chỉ dùng khi **bắt buộc** trả về cột động cho client không biết trước schema (hiếm).

### Cách làm thực tế: pivot ở Java
Query SQL chỉ trả dữ liệu **long format** (product_id, year, month, amount) – rất gọn, index-friendly, không hard-code:
~~~sql
SELECT product_id,
       EXTRACT(YEAR FROM sale_date)::int AS yr,
       EXTRACT(MONTH FROM sale_date)::int AS mo,
       SUM(amount) AS amount
FROM sales
WHERE sale_date >= DATE '2025-01-01'
  AND sale_date <  DATE '2027-01-01'
GROUP BY product_id, yr, mo
ORDER BY product_id, yr, mo;
~~~
Ở Java: dùng {{Map<Integer, Map<Integer, BigDecimal>>}} hoặc stream {{Collectors.groupingBy}} để pivot thành matrix, tính YoY, fill 0 cho tháng thiếu. Linh hoạt, test được, không phụ thuộc DB vendor.

### Lỗi hay gặp
- **Chia cho 0 khi tính YoY %**. Triệu chứng: lỗi "division by zero" khi tháng năm trước bằng 0. Cách tránh: {{NULLIF(prev, 0)}} và hiển thị "mới" thay vì phần trăm.
- **Bọc hàm vào cột ở WHERE** ({{WHERE EXTRACT(YEAR FROM sale_date) = 2026}}). Triệu chứng: full scan dù có index trên {{sale_date}}. Cách tránh: dùng khoảng {{>= DATE '2026-01-01' AND < DATE '2027-01-01'}}.
- Hard-code 12 cột trong SQL ⇒ khi thêm năm mới phải sửa code SQL, migration phiền.
- {{CASE WHEN}} không có {{ELSE 0}}: SUM bỏ qua NULL nên các tháng có dữ liệu vẫn đúng, nhưng tháng **không có** giao dịch nào sẽ ra NULL thay vì 0 ⇒ cộng/chia ở bước sau (YoY %) thành NULL. Dùng {{ELSE 0}} hoặc {{COALESCE}}.
- So sánh YoY: sản phẩm mới năm nay không có dòng năm trước ⇒ INNER JOIN làm **mất** sản phẩm đó; dùng LEFT JOIN và xử lý {{prv}} NULL. Năm hiện tại chưa hết thì các tháng tương lai = 0 – đừng hiển thị là "giảm 100%".
- Múi giờ: {{sale_date}} lưu UTC, extract month theo UTC có thể khác tháng địa phương ⇒ convert timezone trước khi extract.

### Trả lời miệng 1 phút
"Pivot trong SQL thường làm bằng conditional aggregation: group theo sản phẩm, mỗi tháng một cột SUM CASE WHEN tháng bằng m thì lấy amount, ngược lại 0. Để so YoY tôi tính pivot cho hai năm rồi LEFT JOIN năm hiện tại với năm trước, để sản phẩm mới không bị mất, và dùng NULLIF khi tính phần trăm. Dynamic pivot thật sự thì SQL không làm được, vì danh sách cột và kiểu dữ liệu phải biết khi phân tích câu lệnh; crosstab của PostgreSQL vẫn bắt khai báo cột, còn dynamic SQL thì khó bảo trì và dễ bị injection. Vì vậy trong dự án, tôi để SQL trả dữ liệu dạng dọc gọn, dùng index trên sale_date, rồi pivot và fill tháng thiếu ở Java bằng groupingBy. Cách này test được và không phụ thuộc vendor."

### Ví dụ đời thực
Triệu chứng: hệ thống báo cáo bán hàng (PostgreSQL 14, bảng {{sales}} 1,8 triệu dòng) dùng query pivot động xây dựng bằng {{crosstab}} extension để xuất Excel, mỗi cột là một **danh mục sản phẩm** (category) – hiện có 12 category. Khi đội sản phẩm thêm category mới "ACCESSORIES" (phụ kiện), báo cáo tháng 6 hiển thị sai cột: cột "ACCESSORIES" chứa dữ liệu của category "ELECTRONICS", toàn bộ cột từ ELECTRONICS trở đi dịch sang phải một vị trí, tổng doanh thu năm lệch 4,2%. Log không báo lỗi vì {{crosstab}} vẫn chạy thành công – chỉ là giá trị bị điền vào sai cột.
Điều tra: so sánh kết quả {{crosstab}} với truy vấn long format {{SELECT product_id, category, SUM(amount) FROM sales GROUP BY product_id, category ORDER BY product_id, category}} (chạy 1,9s) phát hiện {{crosstab}} trả sai thứ tự cột khi số category thay đổi. Query pivot tĩnh các cột {{CASE WHEN}} cố định (chạy 6,5s) vẫn đúng vì cột đã được viết sẵn.
Nguyên nhân gốc: báo cáo dùng dạng một tham số {{crosstab(text)}}, hàm này điền giá trị vào cột theo thứ tự xuất hiện trong từng nhóm chứ không theo tên category; khi một sản phẩm thiếu category nào đó hoặc có category mới, giá trị bị dồn sang cột bên cạnh. Dạng hai tham số {{crosstab(source_sql, category_sql)}} ánh xạ theo giá trị category nên không bị dịch cột, nhưng vẫn phải cập nhật danh sách cột khi thêm category.
Cách xử lý: bỏ {{crosstab}}, dùng pivot các cột {{CASE WHEN}} cố định kết hợp với truy vấn long để đối chiếu tự động (chạy 1,9s + 0,3s so sánh = 2,2s). Kết quả: báo cáo khớp 100% với truy vấn long, thêm category mới không làm lệch cột, QA thêm test pivot-so-sánh-long vào CI.

### Trả lời mẫu khi phỏng vấn
"Pivot trong SQL thường làm bằng conditional aggregation: group theo sản phẩm, mỗi tháng một cột SUM CASE WHEN tháng bằng m thì lấy amount, ngược lại 0. Để so YoY tôi tính pivot cho hai năm rồi LEFT JOIN năm hiện tại với năm trước, để sản phẩm mới không bị mất, và dùng NULLIF khi tính phần trăm. Dynamic pivot thật sự thì SQL không làm được, vì danh sách cột và kiểu dữ liệu phải biết khi phân tích câu lệnh; crosstab của PostgreSQL vẫn bắt khai báo cột, còn dynamic SQL thì khó bảo trì và dễ bị injection. Vì vậy trong dự án, tôi để SQL trả dữ liệu dạng dọc gọn, dùng index trên sale_date, rồi pivot và fill tháng thiếu ở Java bằng groupingBy. Cách này test được và không phụ thuộc vendor."
> Senior tip: interviewer hỏi "dynamic pivot thế nào", câu trả lời mạnh là: "SQL không làm được dynamic pivot thực sự; tôi query long format rồi pivot ở Java. Nếu buộc phải SQL, tôi dùng crosstab extension hoặc 12 cột CASE WHEN tường minh". Điều này cho thấy bạn hiểu giới hạn của SQL và biết tách trách nhiệm đúng chỗ.
`,
  follow: [
    'Tại sao SQL không hỗ trợ dynamic pivot (cột không biết trước compile time)?',
    'Khi nào nên dùng crosstab extension, khi nào nên pivot ở application?'
  ],
  tags: ['pivot', 'crosstab', 'dynamic SQL', 'YoY', 'CASE WHEN'],
},
{
  id: 'sql-009',
  topic: 'sql',
  level: 'senior',
  q: 'Bảng category(id, name, parent_id): cây danh mục nhiều cấp không giới hạn độ sâu. Cần tìm tất cả danh mục con (tất cả cấp) của một danh mục cho trước. Viết query bằng Recursive CTE. Nếu cây có vòng lặp (cycle) thì sao?',
  a: `**Tóm tắt:** Dùng **Recursive CTE** ({{WITH RECURSIVE}}): phần **anchor** chọn node gốc, phần **recursive** join ngược lại {{parent_id = id}} để đi xuống. PostgreSQL/MySQL 8+ dùng {{WITH RECURSIVE}}; Oracle 11gR2+ và SQL Server dùng {{WITH}} (không có từ khoá RECURSIVE). Phòng vòng lặp bằng {{cycle}} clause (PostgreSQL 14+) hoặc cột {{path}} kiểm tra {{id}} đã xuất hiện chưa.

### Hiểu nhanh
Giống việc tìm toàn bộ con cháu trong gia phả: bạn bắt đầu từ ông tổ (anchor), hỏi "ai là con của ông?", được danh sách đời 2; rồi với **mỗi người** đời 2 lại hỏi "ai là con của người này?", được đời 3… Cứ lặp cho tới khi không còn ai có con nữa thì dừng. Recursive CTE làm đúng vòng lặp đó bên trong DB. Nếu gia phả bị ghi sai kiểu "A là cha B, B lại là cha A", vòng hỏi sẽ quay mãi; vì vậy ta mang theo một "sổ tay" ghi những người đã đi qua (path) để không quay lại.

### Thuật ngữ
- **Adjacency list**: cách lưu cây bằng cột {{parent_id}} trỏ về cha, phổ biến nhất trong DB quan hệ.
- **Anchor member**: phần SELECT chạy một lần đầu tiên, tạo tập dòng xuất phát.
- **Recursive member**: phần SELECT tham chiếu lại chính CTE, chạy lặp trên các dòng vừa sinh ở vòng trước.
- **Working table**: tập dòng mới của vòng lặp gần nhất; vòng sau chỉ join với tập này.
- **Cycle (vòng lặp)**: dữ liệu bẩn khiến một node là tổ tiên của chính nó.
- **CONNECT BY**: cú pháp truy vấn phân cấp riêng của Oracle, có trước chuẩn recursive CTE.
- **BOM (Bill of Materials)**: cây cấu thành sản phẩm từ linh kiện và linh kiện con.

### Minh hoạ các vòng lặp
~~~flow
title: Recursive CTE duyệt cây category từ gốc 5
dir: TB
root((5 Điện tử)) -> n12((12 Điện thoại)): vòng 1
root -> n13((13 Laptop)): vòng 1
n12 -> n40((40 Ốp lưng)): vòng 2, path 5-12-40
n13 -> n41((41 Balo laptop)): vòng 2
n40 -> stop{Không còn con: dừng ở vòng 3}
n41 -> stop
~~~

### Recursive CTE cơ bản
~~~sql
WITH RECURSIVE subcats AS (
    -- Anchor: node gốc
    SELECT c.id, c.name, c.parent_id, 1 AS level, ARRAY[c.id] AS path
    FROM category c
    WHERE c.id = 5  -- danh mục gốc cần tìm con

    UNION ALL

    -- Recursive: tìm con của các node đã tìm được
    SELECT c.id, c.name, c.parent_id, s.level + 1, s.path || c.id
    FROM category c
    JOIN subcats s ON c.parent_id = s.id
    -- Phòng cycle: không đi vào node đã có trong path
    WHERE c.id <> ALL (s.path)
)
SELECT id, name, parent_id, level
FROM subcats
WHERE level > 1  -- loại node gốc nếu chỉ muốn con cháu
ORDER BY level, path;
~~~

### Giải thích từng phần
1. **Anchor**: chạy một lần, chọn node gốc. Cột {{level}} = 1, {{path}} = mảng chứa id gốc (dùng để detect cycle và sắp xếp). Dùng **mảng** chứ không nối chuỗi rồi {{LIKE}}: path text '5>12' sẽ khớp nhầm {{LIKE '%1%'}} và chặn oan node id 1.
2. **UNION ALL**: không dùng {{UNION}} (để loại duplicate) vì cây không có duplicate theo thiết kế; {{UNION ALL}} nhanh hơn.
3. **Recursive term**: join {{c.parent_id = s.id}} – đi từ cha sang con. {{level}} tăng 1, {{path}} nối thêm id con.
4. **WHERE {{c.id <> ALL (s.path)}}**: phòng vòng lặp. Nếu dữ liệu bẩn (A cha B, B cha A), path sẽ chứa id lặp lại ⇒ điều kiện này chặn đệ quy vô hạn.
5. **Điều kiện dừng**: recursive term không trả về dòng nào nữa ⇒ CTE dừng. Vì sao chắc chắn dừng: mỗi vòng chỉ join với các dòng **mới** của vòng trước (working table), và path chặn việc thăm lại một node trên cùng nhánh, nên số vòng tối đa bằng độ sâu cây.

Lưu ý: kiểu mảng ({{ARRAY}}, {{<> ALL}}) là của PostgreSQL. MySQL 8 không có mảng; thường dùng path dạng chuỗi có dấu phân cách ở hai đầu, ví dụ {{CONCAT(s.path, c.id, ',')}} với path khởi tạo {{CONCAT(',', id, ',')}}, rồi kiểm tra {{FIND_IN_SET(c.id, s.path) = 0}} hoặc {{s.path NOT LIKE CONCAT('%,', c.id, ',%')}} (có dấu phẩy hai bên nên không khớp nhầm). Nhớ khai báo độ dài đủ lớn cho cột path ở anchor ({{CAST(... AS CHAR(1000))}}), vì MySQL lấy kiểu cột từ phần anchor.

### PostgreSQL 14+: clause CYCLE (chuẩn SQL)
~~~sql
WITH RECURSIVE subcats AS (
    SELECT id, name, parent_id, 1 AS level
    FROM category WHERE id = 5
    UNION ALL
    SELECT c.id, c.name, c.parent_id, s.level + 1
    FROM category c JOIN subcats s ON c.parent_id = s.id
)
CYCLE id SET is_cycle USING path
SELECT * FROM subcats WHERE NOT is_cycle;
~~~
- {{CYCLE id SET is_cycle USING path}}: tự động detect cycle, gán {{is_cycle = true}} cho dòng gây cycle, lưu path đã đi qua. Rất gọn, là cú pháp chuẩn SQL (có từ SQL:1999), Oracle 11gR2+ cũng có ({{CYCLE id SET is_cycle TO 'Y' DEFAULT 'N'}}).

### Oracle: CONNECT BY (cú pháp cũ nhưng vẫn dùng)
~~~sql
SELECT id, name, parent_id, LEVEL,
       CONNECT_BY_ISCYCLE AS is_cycle   -- chỉ dùng được khi có NOCYCLE
FROM category
START WITH id = 5
CONNECT BY NOCYCLE PRIOR id = parent_id;
~~~
- Không có {{NOCYCLE}}, gặp vòng lặp Oracle báo {{ORA-01436: CONNECT BY loop in user data}}. {{NOCYCLE}} dừng nhánh tại điểm lặp, {{CONNECT_BY_ISCYCLE}} = 1 đánh dấu dòng có con quay lại tổ tiên.
- Oracle 11gR2+ cũng hỗ trợ recursive {{WITH}} chuẩn (không có từ khoá RECURSIVE, phải liệt kê cột của CTE).

### Hiệu năng & index
- Index **bắt buộc** trên {{parent_id}} (FK index). Nếu không có, mỗi bước đệ quy full scan bảng category.
- Với cây lớn (hàng trăm nghìn node), Recursive CTE vẫn nhanh vì mỗi node chỉ được thăm một lần.
- Giới hạn độ sâu: thêm {{WHERE s.level < 100}} trong recursive term để an toàn (SQL Server có sẵn {{OPTION (MAXRECURSION n)}}, mặc định 100; MySQL có biến {{cte_max_recursion_depth}}, mặc định 1000).

### Ứng dụng khác
- Tìm tất cả cấp trên (ancestors): đổi join thành {{c.id = s.parent_id}}.
- Tính đường dẫn vật liệu (BOM): product -> components -> sub-components.
- Tìm đường đi giữa hai node (shortest path): cần thuật toán BFS, Recursive CTE không tối ưu.

### Lỗi hay gặp
1. **Không phòng cycle**. Triệu chứng: query chạy vô hạn, CPU 100%, temp file phình to cho tới khi bị cancel ({{pg_cancel_backend}}). Cách tránh: path/CYCLE clause, giới hạn level, và luôn đặt {{statement_timeout}} cho các query loại này; thêm constraint/trigger chặn tạo vòng khi ghi dữ liệu.
2. **Dùng UNION thay vì UNION ALL**. Triệu chứng: tốn sort/unique mỗi vòng lặp, chậm gấp nhiều lần. Cách tránh: {{UNION ALL}} + path.
3. **SELECT * trong recursive term**. Triệu chứng: kéo theo cột không cần, tốn memory. Cách tránh: chỉ select cột cần thiết.
4. **Path dạng text kiểm tra bằng LIKE không có dấu phân cách**. Triệu chứng: {{path}} nối chuỗi text vừa tốn bộ nhớ vừa dễ khớp nhầm (id 1 khớp trong "12") nên chặn oan node. Cách tránh: dùng mảng ({{ARRAY[id]}} và toán tử {{||}}) như ví dụ trên, hoặc có dấu phân cách hai đầu ở MySQL.

### Trả lời miệng 1 phút
"Với cây lưu bằng parent_id, tôi dùng recursive CTE. Phần anchor chọn danh mục gốc, phần recursive join category với chính CTE theo parent_id bằng id để đi xuống từng tầng, nối bằng UNION ALL; vòng lặp dừng khi một tầng không sinh thêm dòng nào. Để phòng dữ liệu bẩn có vòng, tôi mang theo path là mảng id đã đi qua và chặn id đã có trong path, hoặc dùng mệnh đề CYCLE trên PostgreSQL 14 trở lên; Oracle có CONNECT BY NOCYCLE. Bắt buộc có index trên parent_id, nếu không mỗi tầng là một full scan. Tôi cũng đặt statement_timeout và giới hạn độ sâu, vì tôi từng thấy một query đệ quy chạy vô hạn làm đầy ổ temp trên production."

### Ví dụ đời thực
Triệu chứng: hệ thống danh mục thương mại điện tử (PostgreSQL 15, bảng {{category}} 48.000 node, độ sâu tối đa 7 cấp) có API "lấy toàn bộ danh mục con" cho bộ lọc tìm kiếm. Sau khi thêm tính năng "danh mục ghim" (self-referencing cycle: node 1234 parent_id = 1234) và thiếu index {{parent_id}}, API timeout 22 giây và trả về lỗi 504 cho 340 request/phút lúc cao điểm. Log PostgreSQL ghi {{statement_timeout}} và temp file 1,2 GB.
Điều tra: {{EXPLAIN (ANALYZE)}} của query recursive CTE cho thấy mỗi vòng lặp recursion đều full scan bảng (Seq Scan) vì thiếu index {{parent_id}}; phát hiện cycle trong {{path}} (id 1234 xuất hiện 2 lần) – self-referencing cycle khiến query không dừng: PostgreSQL không có giới hạn vòng lặp recursion mặc định, nên query chạy liên tục tới khi admin can thiệp ({{pg_cancel_backend}}) hoặc hết tài nguyên. Thêm index {{(parent_id)}} giúp mỗi vòng chỉ cần tìm con qua index thay vì full scan; khi đã chặn cycle bằng điều kiện trên {{path}} thì số vòng recursion tối đa bằng độ sâu cây (7 cấp) và query thử nghiệm xong trong 180ms.
Nguyên nhân gốc: (1) thiếu index {{parent_id}} khiến mỗi đệ quy full scan; (2) dữ liệu bẩn có self-referencing cycle mà query không có {{WHERE c.id <> ALL(s.path)}}; (3) không đặt {{statement_timeout}} cho query đệ quy.
Cách xử lý: tạo index {{CREATE INDEX idx_cat_parent ON category(parent_id)}}, thêm điều kiện {{WHERE c.id <> ALL(s.path)}} vào recursive term, chuyển sang {{CYCLE id SET is_cycle USING path}} (PG 14+), đặt {{SET LOCAL statement_timeout = '5s'}} cho session API. Kết quả: API p95 180ms, query recursion chỉ cần tối đa 7 vòng (bằng độ sâu cây), cycle bị blocked ngay, QA thêm test case cycle vào migration script.

### Trả lời mẫu khi phỏng vấn
"Với cây lưu bằng parent_id, tôi dùng recursive CTE. Phần anchor chọn danh mục gốc, phần recursive join category với chính CTE theo parent_id bằng id để đi xuống từng tầng, nối bằng UNION ALL; vòng lặp dừng khi một tầng không sinh thêm dòng nào. Để phòng dữ liệu bẩn có vòng, tôi mang theo path là mảng id đã đi qua và chặn id đã có trong path, hoặc dùng mệnh đề CYCLE trên PostgreSQL 14 trở lên; Oracle có CONNECT BY NOCYCLE. Bắt buộc có index trên parent_id, nếu không mỗi tầng là một full scan. Tôi cũng đặt statement_timeout và giới hạn độ sâu, vì tôi từng thấy một query đệ quy chạy vô hạn làm đầy ổ temp trên production."
> Senior tip: khi phỏng vấn, hãy viết Recursive CTE trên giấy/whiteboard mà không cần nhớ cú pháp chính xác – interviewer quan tâm bạn biết **anchor**, **recursive term**, **termination condition**, và **cycle detection**. Nêu rõ: "Tôi dùng UNION ALL, có path để detect cycle, index trên parent_id là bắt buộc". Đó là câu trả lời của người đã deploy recursive query lên production.
`,
  follow: [
    'Tại sao dùng UNION ALL thay vì UNION trong Recursive CTE?',
    'Làm thế nào để tìm "đường đi ngắn nhất" giữa hai node trong cây (không phải tìm tất cả con)?'
  ],
  tags: ['recursive CTE', 'WITH RECURSIVE', 'tree', 'hierarchy', 'cycle detection', 'CYCLE clause'],
},
{
  id: 'sql-010',
  topic: 'sql',
  level: 'senior',
  q: 'Cần upsert (INSERT nếu chưa có, UPDATE nếu đã có) vào account_balance, khóa duy nhất (account_id, currency). Viết lệnh PostgreSQL ({{ON CONFLICT}}) và Oracle ({{MERGE}}) thế nào, và vì sao SELECT rồi INSERT/UPDATE dính race condition?',
  a: `**Tóm tắt:** Upsert bằng một câu lệnh ở DB: PostgreSQL {{INSERT … ON CONFLICT (account_id, currency) DO UPDATE …}}, Oracle {{MERGE INTO … USING … ON (…) WHEN MATCHED THEN UPDATE … WHEN NOT MATCHED THEN INSERT …}}. Tự viết {{SELECT}} check tồn tại rồi {{INSERT}}/{{UPDATE}} **có race condition**: hai luồng cùng thấy "chưa có" → cả hai INSERT → unique violation hoặc dữ liệu sai.

### Hiểu nhanh
Hãy tưởng tượng quầy gửi xe: nhân viên muốn "nếu xe chưa có vé thì phát vé mới, có rồi thì cập nhật giờ". Nếu hai nhân viên cùng lúc nhìn sổ, cùng thấy "chưa có", rồi cùng phát vé – xe có hai vé. Đó là race condition của kiểu "kiểm tra rồi mới làm" (check-then-act). Upsert ở DB giống việc **chỉ có một cái máy phát vé có khoá**: hỏi và phát vé là một động tác duy nhất, người thứ hai chạm vào máy sẽ tự động chuyển sang nhánh "cập nhật". Unique index chính là ổ khoá của cái máy đó.

### Thuật ngữ
- **Upsert**: INSERT nếu chưa có, UPDATE (hoặc bỏ qua) nếu đã có, trong một lệnh.
- **Race condition**: kết quả phụ thuộc vào thứ tự xen kẽ ngẫu nhiên giữa các luồng chạy đồng thời.
- **Check-then-act**: mẫu code đọc trạng thái rồi hành động dựa trên trạng thái đó; không an toàn nếu không có khoá.
- **Conflict target**: danh sách cột (hoặc tên constraint) mà ON CONFLICT dùng để nhận ra dòng trùng.
- **EXCLUDED**: bảng ảo trong PostgreSQL chứa dòng vừa định chèn nhưng bị conflict.
- **Optimistic / pessimistic locking**: kiểm tra xung đột lúc ghi bằng cột version / khoá dòng ngay khi đọc.
- **Gap lock**: khoá InnoDB đặt lên "khoảng trống" giữa các giá trị index để chặn INSERT vào khoảng đó.
- **Idempotency key**: khoá do client sinh để server nhận ra request lặp lại.

### Cơ chế từng bước của ON CONFLICT
1. PostgreSQL thử chèn dòng mới và kiểm tra unique index {{(account_id, currency)}}. Vì sao cần index: đây là chỗ duy nhất DB biết chắc "đã có dòng này chưa", kể cả dòng của transaction khác chưa commit.
2. Nếu không trùng ⇒ INSERT xong.
3. Nếu trùng với dòng **đang bị transaction khác ghi dở**, lệnh **chờ** transaction kia kết thúc rồi kiểm tra lại. Vì sao: để không bao giờ có hai dòng cùng khóa.
4. Nếu trùng với dòng đã commit ⇒ khoá dòng đó và chạy nhánh {{DO UPDATE}}. Ở READ COMMITTED, PostgreSQL đảm bảo kết quả luôn là insert **hoặc** update, không ném lỗi trùng khóa.

~~~seq
title: ON CONFLICT: luồng sau chờ rồi DO UPDATE
actors: Luồng A | Luồng B | PostgreSQL
Luồng A -> PostgreSQL: INSERT ON CONFLICT: OK, chưa commit
Luồng B -> PostgreSQL: INSERT ON CONFLICT: chờ A commit
Luồng A -> PostgreSQL: COMMIT
Luồng B -> PostgreSQL: DO UPDATE: OK, không lỗi trùng khóa
~~~

### PostgreSQL: INSERT … ON CONFLICT (UPSERT)
~~~sql
INSERT INTO account_balance (account_id, currency, balance, updated_at)
VALUES ('ACC123', 'VND', 1000000, NOW())
ON CONFLICT (account_id, currency) DO UPDATE
SET balance = EXCLUDED.balance,
    updated_at = EXCLUDED.updated_at;
~~~
- {{ON CONFLICT (account_id, currency)}}: chỉ định **unique constraint/index** làm điều kiện conflict. Phải có unique index trên (account_id, currency).
- {{EXCLUDED}}: pseudo-table chứa giá trị {{VALUES}} muốn insert. Dùng {{EXCLUDED.balance}} để lấy giá trị mới.
- Có thể thêm {{WHERE}} sau {{DO UPDATE}} để chỉ update khi điều kiện thỏa mãn (ví dụ chỉ cập nhật nếu balance mới lớn hơn).

### Oracle: MERGE
~~~sql
MERGE INTO account_balance ab
USING (SELECT 'ACC123' AS account_id, 'VND' AS currency, 1000000 AS balance, SYSTIMESTAMP AS updated_at FROM dual) src
ON (ab.account_id = src.account_id AND ab.currency = src.currency)
WHEN MATCHED THEN
    UPDATE SET ab.balance = src.balance, ab.updated_at = src.updated_at
WHEN NOT MATCHED THEN
    INSERT (account_id, currency, balance, updated_at)
    VALUES (src.account_id, src.currency, src.balance, src.updated_at);
~~~
- {{USING}} có thể là subquery, bảng tạm, hoặc {{dual}} cho single row.
- MERGE có từ Oracle 9i với cả hai nhánh {{WHEN MATCHED THEN UPDATE}} và {{WHEN NOT MATCHED THEN INSERT}} cùng bắt buộc xuất hiện; từ 10g hai nhánh trở nên tùy chọn (viết được chỉ INSERT hoặc chỉ UPDATE), thêm mệnh đề {{DELETE WHERE}} và WHERE riêng cho từng nhánh. Oracle **không** có cú pháp ON CONFLICT.
- **Lưu ý concurrency**: MERGE không "khoá trước" dòng chưa tồn tại. Hai session cùng MERGE một khóa mới có thể cùng rơi vào nhánh NOT MATCHED ⇒ session sau dính {{ORA-00001}} (unique violation) ⇒ phải bắt lỗi và retry. PostgreSQL {{ON CONFLICT}} thì đảm bảo atomic insert-or-update ngay cả khi chạy song song (PostgreSQL 15 cũng có MERGE, nhưng MERGE của PG cũng có thể ném unique violation khi chạy đồng thời).

### Race condition của pattern SELECT-then-INSERT/UPDATE (anti-pattern)
~~~java
// SAI: race condition
Optional<AccountBalance> existing = repo.findByAccountIdAndCurrency(id, ccy);
if (existing.isPresent()) {
    existing.get().setBalance(newBal);
    repo.save(existing.get());
} else {
    repo.save(new AccountBalance(id, ccy, newBal));
}
~~~
**Timeline lỗi:**
1. Luồng A: {{SELECT}} → không thấy bản ghi.
2. Luồng B: {{SELECT}} → không thấy bản ghi (A chưa commit).
3. Luồng A: {{INSERT}} → thành công.
4. Luồng B: {{INSERT}} → **unique constraint violation** (hoặc nếu catch exception thì retry, nhưng đã mất atomicity).

**Kết quả:** hoặc ném exception (PostgreSQL: {{ERROR: duplicate key value violates unique constraint}}), hoặc (nếu dùng {{INSERT IGNORE}} MySQL) thì luồng B lặng lẽ không cập nhật → dữ liệu cũ.

### Giải pháp đúng ở application layer
1. **Dùng upsert native query** (JPA {{@Query(nativeQuery = true)}} hoặc JdbcTemplate) – atomic ở DB.
2. **Optimistic locking**: cột {{version}}, {{WHERE version = ?}} khi update. Nếu {{UPDATE}} trả 0 dòng affected → retry toàn bộ logic. Vẫn cần upsert cho INSERT.
3. **Pessimistic locking**: {{SELECT … FOR UPDATE}} chỉ khóa dòng **đã tồn tại** – dòng chưa có thì PostgreSQL/Oracle không khóa gì, nên không chặn được hai INSERT song song (MySQL InnoDB ở REPEATABLE READ có gap lock nhưng hay gây deadlock). Tốn lock, không khuyến khích cho high throughput.
4. **Idempotent key**: client sinh {{idempotency_key}}, server {{INSERT … ON CONFLICT (idempotency_key) DO NOTHING}} – dùng cho payment, webhook.

### MySQL: INSERT … ON DUPLICATE KEY UPDATE
~~~sql
INSERT INTO account_balance (account_id, currency, balance, updated_at)
VALUES ('ACC123', 'VND', 1000000, NOW())
ON DUPLICATE KEY UPDATE
    balance = VALUES(balance),
    updated_at = VALUES(updated_at);
~~~
- Yêu cầu unique key trên (account_id, currency).
- Hàm {{VALUES(col)}} trong ON DUPLICATE KEY UPDATE bị deprecated từ MySQL 8.0.20; cú pháp mới dùng row alias: {{VALUES (...) AS new ON DUPLICATE KEY UPDATE balance = new.balance}}.

### Lỗi hay gặp
1. **Thiếu unique index cho conflict target**. Triệu chứng: PostgreSQL báo "there is no unique or exclusion constraint matching the ON CONFLICT specification"; MySQL thì không báo gì mà cứ insert dòng trùng. Cách tránh: tạo unique constraint trước, kiểm tra trong migration.
2. **Một lệnh upsert nhiều dòng có hai dòng cùng khóa**. Triệu chứng: PostgreSQL báo "ON CONFLICT DO UPDATE command cannot affect row a second time" (Oracle MERGE tương tự là ORA-30926). Cách tránh: gộp/khử trùng dữ liệu nguồn theo khóa trước khi gửi batch.
3. **Ghi đè thay vì cộng dồn**. Triệu chứng: số dư bị thay bằng số tiền giao dịch. Cách tránh: {{SET balance = account_balance.balance + EXCLUDED.balance}} khi nghiệp vụ là cộng.
4. **Dùng JPA save() và tưởng là upsert**. Triệu chứng: thỉnh thoảng {{DataIntegrityViolationException}} dưới tải cao. Cách tránh: native upsert hoặc bắt lỗi rồi retry.

### Pitfall production khác
- Không có unique index trên khóa upsert ⇒ ON CONFLICT không biết conflict cột nào ⇒ lỗi hoặc insert trùng.
- PostgreSQL: conflict target phải khớp **chính xác** một unique constraint/index (PK cũng là unique constraint). Nếu PK là {{id}} surrogate thì {{ON CONFLICT (account_id, currency)}} cần unique index riêng trên cặp này; với partial unique index phải lặp lại điều kiện WHERE của index trong ON CONFLICT.
- {{DO UPDATE SET col = EXCLUDED.col}} ghi đè **tất cả** cột trong SET. Nếu muốn "chỉ cộng dồn balance": {{SET balance = account_balance.balance + EXCLUDED.balance}}.
- Oracle MERGE: nếu {{USING}} trả nhiều dòng khớp cùng một target row → {{ORA-30926}} ("unable to get a stable set of rows"). Luôn đảm bảo source unique theo khóa join.
- Trong Hibernate: dùng {{@Query(nativeQuery = true)}} cho upsert; {{save()}}/{{saveAndFlush()}} không phải upsert.

### Trả lời miệng 1 phút
"Upsert là chèn nếu chưa có, cập nhật nếu đã có, và tôi luôn để DB làm việc đó trong một lệnh. Trên PostgreSQL tôi dùng INSERT ON CONFLICT với conflict target là unique index (account_id, currency), lấy giá trị mới qua EXCLUDED; ở READ COMMITTED nó đảm bảo kết quả là insert hoặc update, kể cả khi chạy song song. Oracle dùng MERGE, nhưng hai session cùng MERGE một khóa mới vẫn có thể dính ORA-00001, nên tôi bắt lỗi và retry; MySQL dùng ON DUPLICATE KEY UPDATE. Còn nếu tự SELECT rồi mới INSERT hoặc UPDATE thì có race condition: hai request cùng thấy chưa có, cùng insert, request sau lỗi duplicate key. Ở Java tôi viết native query hoặc JdbcTemplate, không dùng JPA save, và tôi từng sửa đúng lỗi này trong luồng nạp tiền."

### Ví dụ đời thực
Triệu chứng: hệ thống ví điện tử (PostgreSQL 14, bảng {{account_balance}} 3,2 triệu dòng) dùng JPA {{save()}} cho luồng đồng bộ số dư từ core banking (mỗi bản tin mang số dư mới nhất kèm thời điểm). Dưới tải cao (Black Friday, ~8.000 bản tin/giây), log ghi 20–60 lỗi {{DataIntegrityViolationException: duplicate key value violates unique constraint "uk_acc_ccy"}} mỗi ngày, và 12 tài khoản bị mất {{updated_at}} (giữ giá trị cũ) khiến đối soát sai số dư thực tế.
Điều tra: đọc code thấy pattern {{Optional<Bal> ex = repo.findByAccAndCcy(id, ccy); if (ex.isPresent()) ex.get().setBal(newBal); else repo.save(new Bal(...));}} – check-then-act race condition. Hai luồng cùng thấy "chưa có", cả hai INSERT, luồng sau lỗi unique violation; catch exception thì retry nhưng luồng đầu đã ghi xong, luồng sau update ghi đè {{updated_at}} bằng giá trị cũ. {{EXPLAIN ANALYZE}} của native upsert={{INSERT ... ON CONFLICT ... WHERE updated_at < EXCLUDED.updated_at}} chạy 18ms nhanh hơn JPA save 32ms (p95).
Nguyên nhân gốc: dùng JPA {{save()}} thay vì native upsert atomic, thiếu điều kiện {{WHERE updated_at < EXCLUDED.updated_at}} để bảo vệ timestamp.
Cách xử lý: viết native query {{INSERT INTO account_balance ... ON CONFLICT (account_id, currency) DO UPDATE SET balance = EXCLUDED.balance, updated_at = EXCLUDED.updated_at WHERE account_balance.updated_at < EXCLUDED.updated_at}} qua {{JdbcTemplate}}, bỏ {{repo.save()}}. Kết quả: 0 lỗi duplicate key/14 ngày, p95 giảm từ 32ms xuống 18ms, đối soát khớp tuyệt đối.

### Trả lời mẫu khi phỏng vấn
"Upsert là chèn nếu chưa có, cập nhật nếu đã có, và tôi luôn để DB làm việc đó trong một lệnh. Trên PostgreSQL tôi dùng INSERT ON CONFLICT với conflict target là unique index (account_id, currency), lấy giá trị mới qua EXCLUDED; ở READ COMMITTED nó đảm bảo kết quả là insert hoặc update, kể cả khi chạy song song. Oracle dùng MERGE, nhưng hai session cùng MERGE một khóa mới vẫn có thể dính ORA-00001, nên tôi bắt lỗi và retry; MySQL dùng ON DUPLICATE KEY UPDATE. Còn nếu tự SELECT rồi mới INSERT hoặc UPDATE thì có race condition: hai request cùng thấy chưa có, cùng insert, request sau lỗi duplicate key. Ở Java tôi viết native query hoặc JdbcTemplate, không dùng JPA save, và tôi từng sửa đúng lỗi này trong luồng nạp tiền."
> Senior tip: câu hỏi "upsert làm thế nào" là câu hỏi check "bạn có biết race condition không". Câu trả lời điểm cao: "Tôi dùng INSERT ON CONFLICT (PostgreSQL) – atomic ở DB; với Oracle MERGE tôi vẫn bắt ORA-00001 và retry vì MERGE song song trên khóa mới có thể đụng unique. Tự viết SELECT-INSERT/UPDATE có race condition: hai request cùng lúc đều thấy chưa có → cả hai INSERT → unique violation hoặc mất cập nhật. Ở Java tôi dùng native query hoặc JdbcTemplate, không dùng JPA save vì nó không atomic".
`,
  follow: [
    'Vì sao ON CONFLICT yêu cầu unique index/constraint mà không chấp nhận chỉ CHECK constraint?',
    'Khi nào nên dùng "INSERT … ON CONFLICT DO NOTHING" thay vì DO UPDATE?'
  ],
  tags: ['upsert', 'ON CONFLICT', 'MERGE', 'race condition', 'idempotent', 'unique constraint', 'core'],
},
{
  id: 'sql-011',
  topic: 'sql',
  level: 'mid',
  q: 'SQL: NULL không bằng NULL. Giải thích COUNT(*) vs COUNT(col) vs COUNT(DISTINCT col) khi cột có NULL. SUM trả NULL thay vì 0 khi toàn NULL? ORDER BY ASC/DESC đặt NULL ở đâu?',
  a: `**Tóm tắt:** NULL = "chưa biết/không có giá trị" – không bằng bất cứ giá trị nào, kể cả NULL. {{COUNT(*)}} đếm **tất cả dòng**; {{COUNT(col)}} chỉ đếm dòng **col NOT NULL**; {{COUNT(DISTINCT col)}} đếm giá trị **khác nhau** (loại NULL). {{SUM}}/{{AVG}} bỏ qua NULL nhưng trả **NULL** nếu **tất cả** dòng đều NULL (không có giá trị để tính). PostgreSQL/Oracle coi NULL **lớn nhất** ({{ASC}} → NULL cuối, {{DESC}} → NULL đầu); MySQL/SQL Server coi NULL **nhỏ nhất** ({{ASC}} → NULL đầu, {{DESC}} → NULL cuối) – luôn ghi rõ {{NULLS FIRST/LAST}} ở DB hỗ trợ.

### Hiểu nhanh
NULL giống một **ô khảo sát bị bỏ trống**: người đó không trả lời, chứ không phải trả lời "0". Hai ô bỏ trống không có nghĩa là hai người có cùng câu trả lời – ta chỉ biết là **không biết**. Vì vậy {{NULL = NULL}} không phải TRUE mà là UNKNOWN. Khi đếm: {{COUNT(*)}} là đếm số phiếu khảo sát; {{COUNT(col)}} là đếm số phiếu có điền câu đó; {{COUNT(DISTINCT col)}} là đếm có bao nhiêu kiểu câu trả lời khác nhau. Còn "tổng tiền của những người không ai điền" thì không phải 0 mà là "không có dữ liệu" – nên SUM trả NULL.

### Thuật ngữ
- **NULL**: đánh dấu "không có giá trị / chưa biết", không phải số 0 hay chuỗi rỗng.
- **Three-valued logic**: logic ba giá trị TRUE, FALSE, UNKNOWN; WHERE chỉ giữ dòng TRUE.
- **Aggregate function**: hàm gộp nhiều dòng thành một giá trị như {{SUM}}, {{AVG}}, {{COUNT}}.
- **COALESCE(a, b)**: trả về giá trị khác NULL đầu tiên trong danh sách.
- **NULLS FIRST / NULLS LAST**: chỉ thị chuẩn SQL quy định vị trí NULL khi sắp xếp.
- **Partial index**: index PostgreSQL chỉ chứa các dòng thoả một điều kiện WHERE.
- **IS DISTINCT FROM**: phép so sánh chuẩn SQL coi hai NULL là bằng nhau (PostgreSQL hỗ trợ; MySQL dùng toán tử {{<=>}}).

### Cơ chế từng bước khi DB tính aggregate
1. **COUNT(*)**: mỗi dòng đi qua tăng bộ đếm 1, không nhìn giá trị cột. Vì sao không bao giờ NULL: bộ đếm bắt đầu từ 0.
2. **COUNT(col), SUM, AVG, MIN, MAX**: với mỗi dòng, nếu {{col}} là NULL thì **bỏ qua**, ngược lại mới đưa vào phép tính. Vì sao: NULL không có giá trị để cộng.
3. **AVG** = tổng các giá trị khác NULL / **số giá trị khác NULL** (không chia cho tổng số dòng).
4. **Kết thúc**: nếu không có giá trị nào được đưa vào, SUM/AVG/MIN/MAX trả NULL (chuẩn SQL), còn COUNT trả 0.

~~~text
amount: 100, NULL, 200, 200, NULL
COUNT(*)              = 5
COUNT(amount)         = 3      (bỏ 2 NULL)
COUNT(DISTINCT amount)= 2      {100, 200}
SUM(amount)           = 500
AVG(amount)           = 500/3 = 166.67   (không phải 500/5 = 100)
SUM trên tập toàn NULL = NULL → COALESCE(SUM(amount), 0) = 0
~~~

### Ba loại COUNT – ví dụ minh họa
Bảng {{orders(customer_id, amount)}}:
| customer_id | amount |
|---|---|
| 1 | 100 |
| 1 | NULL |
| 2 | 200 |
| 2 | 200 |
| 3 | NULL |

~~~sql
SELECT
    COUNT(*)           AS cnt_all,        -- 5 (tất cả dòng)
    COUNT(amount)      AS cnt_amt,        -- 3 (chỉ dòng amount NOT NULL)
    COUNT(DISTINCT amount) AS cnt_dist,   -- 2 (100, 200; NULL không đếm)
    SUM(amount)        AS sum_amt,        -- 500 (bỏ qua NULL)
    AVG(amount)        AS avg_amt         -- 166.67 (500/3, không chia 5)
FROM orders;
~~~

### NULL trong aggregate
- {{SUM}}, {{AVG}}, {{MIN}}, {{MAX}} **bỏ qua** NULL trong tính toán.
- Nhưng nếu **không có dòng nào NOT NULL** (tất cả NULL hoặc không dòng) ⇒ kết quả **NULL** (không phải 0).
- {{COUNT}} không bao giờ trả NULL – trả 0 nếu không dòng.

**Tại sao SUM trả NULL?** SQL tuân thủ chuẩn: aggregate của tập rỗng là NULL. Điều này giúp phân biệt "tổng 0" (có dữ liệu, tổng bằng 0) với "không có dữ liệu". Luôn dùng {{COALESCE(SUM(col), 0)}} khi cần 0.

### NULL trong ORDER BY
| DB | ASC mặc định | DESC mặc định | Cú pháp chuẩn |
|---|---|---|---|
| PostgreSQL | NULLS LAST | NULLS FIRST | {{ORDER BY col ASC NULLS LAST}} |
| MySQL | NULLS FIRST | NULLS LAST | Không hỗ trợ NULLS FIRST/LAST (kể cả 8.x) – dùng {{ORDER BY col IS NULL, col}} |
| Oracle | NULLS LAST | NULLS FIRST | {{ORDER BY col ASC NULLS LAST}} |
| SQL Server | NULLS FIRST | NULLS LAST | Không hỗ trợ NULLS FIRST/LAST (dùng {{CASE WHEN col IS NULL THEN 1 ELSE 0 END}}) |

**Luôn ghi rõ thứ tự NULL** (NULLS FIRST/LAST hoặc biểu thức CASE) để không phụ thuộc default của DB.

### So sánh với NULL
- {{col = NULL}} → luôn UNKNOWN (không bao giờ TRUE). Dùng {{col IS NULL}}.
- {{col <> NULL}} → luôn UNKNOWN. Dùng {{col IS NOT NULL}}.
- {{col IN (1, 2, NULL)}}: nếu col = 3 → UNKNOWN (vì 3 = NULL là UNKNOWN) ⇒ không khớp; đảo thành {{NOT IN}} thì vẫn UNKNOWN ⇒ cũng không khớp. Đây là bẫy {{NOT IN}}.
- {{NULL = NULL}} → UNKNOWN. {{NULL IS NULL}} → TRUE.

### NOT IN vs NOT EXISTS (lưu ý lại)
{{NOT IN (subquery)}}: nếu subquery trả về **một** NULL ⇒ cả câu trả **0 dòng**. Đây là lý do {{NOT EXISTS}} an toàn hơn.

### Lỗi hay gặp
1. **WHERE col = NULL**. Triệu chứng: không báo lỗi mà trả 0 dòng – bug "mất dữ liệu" yên lặng. Cách tránh: {{IS NULL}} / {{IS NOT NULL}}; so sánh hai cột có thể NULL thì dùng {{IS NOT DISTINCT FROM}} (PostgreSQL) hoặc {{<=>}} (MySQL).
2. **Hiểu sai AVG**. Triệu chứng: điểm trung bình "cao bất thường" vì người chưa làm bài (NULL) không bị tính vào mẫu số. Cách tránh: quyết định nghiệp vụ rõ ràng; nếu NULL nghĩa là 0 thì {{AVG(COALESCE(col, 0))}}.
3. **SUM trả NULL lan ra Java**. Triệu chứng: {{NullPointerException}} khi unbox {{BigDecimal}}/{{Long}} hoặc giao diện hiện trống. Cách tránh: {{COALESCE(SUM(col), 0)}}.
4. **Cộng chuỗi/số với NULL**. Triệu chứng: {{price + NULL}} hoặc {{'a' || NULL}} (PostgreSQL) ra NULL cả biểu thức. Cách tránh: COALESCE từng toán hạng.

### Pitfall production khác
- {{GROUP BY col}}: mọi NULL được gom chung thành **một nhóm** (khác với phép so sánh {{=}}, GROUP BY/DISTINCT coi các NULL là "không phân biệt"). Nếu muốn đặt label: {{GROUP BY COALESCE(col, 'UNKNOWN')}}.
- {{COUNT(DISTINCT col)}} với cột **toàn** NULL ⇒ trả 0, không phải 1.
- Index và NULL: PostgreSQL B-tree **có** lưu NULL và dùng được cho {{IS NULL}}; MySQL InnoDB cũng vậy. Oracle B-tree **không** lưu entry khi mọi cột của key đều NULL ⇒ {{WHERE col IS NULL}} không dùng được index đơn cột (mẹo: index {{(col, 0)}}). Cột hầu hết NULL trên PG thì partial index {{WHERE col IS NOT NULL}} giúp index nhỏ hơn.

### Trả lời miệng 1 phút
"NULL nghĩa là không biết hoặc không có giá trị, nên mọi phép so sánh với NULL ra UNKNOWN, kể cả NULL bằng NULL, và WHERE chỉ giữ dòng TRUE; muốn kiểm tra phải dùng IS NULL. COUNT sao đếm mọi dòng, COUNT cột chỉ đếm dòng có giá trị, COUNT DISTINCT đếm số giá trị khác nhau và cũng bỏ NULL. SUM, AVG, MIN, MAX bỏ qua NULL; nếu không còn giá trị nào thì trả NULL chứ không phải 0, để phân biệt 'tổng bằng 0' với 'không có dữ liệu', nên tôi luôn bọc COALESCE. Về sắp xếp, PostgreSQL và Oracle coi NULL lớn nhất, MySQL và SQL Server coi NULL nhỏ nhất, nên tôi luôn ghi rõ NULLS LAST hoặc biểu thức IS NULL. Lỗi tôi gặp nhiều nhất là WHERE col = NULL trả rỗng mà không báo lỗi."

### Ví dụ đời thực
Triệu chứng: dashboard quản kho (PostgreSQL 15, bảng {{orders}} 1,4 triệu dòng, cột {{warehouse_id}} nullable) có ô "đơn không thuộc kho tổng (id 0)" dùng điều kiện {{WHERE warehouse_id <> 0}}. Sau khi luồng nhập đơn mới để {{warehouse_id}} là NULL cho đơn chưa phân kho, đội vận hành thấy 320 đơn biến mất khỏi báo cáo: số đơn giảm từ 1.850 xuống 1.530 dù dữ liệu gốc không đổi. Log không báo lỗi, query vẫn chạy 420 ms.
Điều tra: {{SELECT COUNT(*) FROM orders WHERE warehouse_id <> 0}} ra 1.530, {{SELECT COUNT(*) FROM orders WHERE warehouse_id IS NULL}} ra 320. Với dòng NULL, {{NULL <> 0}} cho UNKNOWN, mà WHERE chỉ giữ dòng TRUE, nên 320 đơn bị lọc mất.
Nguyên nhân gốc: dùng {{<>}} trên cột nullable mà không xét NULL, và thiếu quy ước review bắt buộc xử lý NULL.
Cách xử lý: sửa thành {{WHERE warehouse_id IS DISTINCT FROM 0}} (NULL được coi là khác 0; cách tương đương là {{warehouse_id <> 0 OR warehouse_id IS NULL}}), thêm partial index {{CREATE INDEX idx_ord_wh_null ON orders(id) WHERE warehouse_id IS NULL}} cho màn hình "đơn chưa phân kho", đặt quy ước PR: "cột nullable trong điều kiện phải xử lý NULL tường minh, cấm = NULL". Kết quả: báo cáo trở lại 1.850 đơn, code review phát hiện thêm 2 lỗi tương tự ở báo cáo doanh thu.

### Trả lời mẫu khi phỏng vấn
"NULL nghĩa là không biết hoặc không có giá trị, nên mọi phép so sánh với NULL ra UNKNOWN, kể cả NULL bằng NULL, và WHERE chỉ giữ dòng TRUE; muốn kiểm tra phải dùng IS NULL. COUNT(*) đếm mọi dòng, COUNT cột chỉ đếm dòng có giá trị, COUNT DISTINCT đếm số giá trị khác nhau và cũng bỏ NULL. SUM, AVG, MIN, MAX bỏ qua NULL; nếu không còn giá trị nào thì trả NULL chứ không phải 0, để phân biệt "tổng bằng 0" với "không có dữ liệu", nên tôi luôn bọc COALESCE. Về sắp xếp, PostgreSQL và Oracle coi NULL lớn nhất, MySQL và SQL Server coi NULL nhỏ nhất, nên tôi luôn ghi rõ NULLS LAST hoặc biểu thức IS NULL. Lỗi tôi gặp nhiều nhất là WHERE col = NULL trả rỗng mà không báo lỗi."
> Senior tip: "NULL không bằng NULL" là triết lý cốt lõi. Khi phỏng vấn, hãy demo nhanh: {{SELECT NULL = NULL}} → UNKNOWN, {{SELECT NULL IS NULL}} → TRUE. Và nhớ: {{COUNT(*)}} đếm dòng, {{COUNT(col)}} đếm giá trị không NULL – đây là câu hỏi filter ứng viên junior/mid rất hay.
`,
  follow: [
    'Tại sao SUM của tập rỗng là NULL chứ không phải 0?',
    'Làm thế nào để index cho truy vấn WHERE col IS NULL trên PostgreSQL?'
  ],
  tags: ['NULL', 'COUNT', 'aggregate', 'ORDER BY', 'three-valued logic', 'core'],
},
{
  id: 'sql-012',
  topic: 'sql',
  level: 'mid',
  q: 'So sánh DELETE vs TRUNCATE vs DROP. Khi nào dùng cái nào? View vs Materialized View: khác nhau ra sao, refresh thế nào, trade-off gì?',
  a: `**Tóm tắt:** {{DELETE}}: xoá dòng, có WHERE, ghi WAL/redo, trigger chạy, có thể rollback, chậm. {{TRUNCATE}}: xoá **toàn bộ** bảng, không WHERE, tối thiểu WAL, không trigger, **không rollback** được (trừ PostgreSQL trong transaction), nhanh. {{DROP}}: xoá **cấu trúc** bảng (schema, index, constraint, grant), dữ liệu mất luôn. {{View}}: truy vấn ảo, chạy real-time, không lưu dữ liệu. {{Materialized View}}: lưu snapshot dữ liệu, cần {{REFRESH}}, nhanh khi đọc nhưng dữ liệu có thể cũ.

### Hiểu nhanh
Hãy nghĩ tới một cuốn sổ ghi chép. **DELETE** là lấy bút gạch từng dòng bạn chọn – chậm, nhưng có thể "hoàn tác" và ai đang theo dõi (trigger) đều biết. **TRUNCATE** là xé hết ruột sổ, giữ lại bìa và khung kẻ – rất nhanh, nhưng không ai được báo từng dòng. **DROP** là vứt cả cuốn sổ, kể cả bìa và mục lục (index, quyền truy cập). Về view: **View** giống một **công thức nấu ăn** – mỗi lần ai hỏi thì nấu lại từ nguyên liệu tươi; **Materialized View** giống **món đã nấu sẵn để trong tủ lạnh** – lấy ra ăn ngay, nhưng có thể đã nguội từ sáng, muốn mới thì phải nấu lại (REFRESH).

### Thuật ngữ
- **DML / DDL**: lệnh thao tác dữ liệu (INSERT, UPDATE, DELETE) / lệnh thay đổi cấu trúc (CREATE, ALTER, DROP, TRUNCATE).
- **Implicit commit**: ở Oracle/MySQL, chạy lệnh DDL sẽ tự commit transaction đang mở, nên không rollback được.
- **WAL / redo log**: nhật ký ghi trước mọi thay đổi để khôi phục khi sập và để replica sao chép.
- **AccessExclusive lock**: khoá mạnh nhất của PostgreSQL, chặn cả SELECT trên bảng.
- **MVCC**: cơ chế giữ nhiều phiên bản dòng để người đọc không bị người ghi chặn.
- **Snapshot**: "ảnh chụp" dữ liệu tại một thời điểm mà một transaction nhìn thấy.
- **Stale data**: dữ liệu đã cũ so với bảng gốc.
- **Incremental refresh**: chỉ cập nhật phần thay đổi thay vì tính lại toàn bộ.

### Cơ chế từng bước
1. **DELETE**: với mỗi dòng khớp WHERE, DB đánh dấu dòng đã xoá (PostgreSQL ghi {{xmax}}, dòng thành dead tuple chờ VACUUM; InnoDB ghi undo log), ghi WAL/redo, kiểm tra FK, chạy trigger. Vì sao chậm: công việc tỉ lệ với số dòng.
2. **TRUNCATE**: DB không đụng từng dòng mà cấp file dữ liệu mới, trống cho bảng (PostgreSQL) hoặc drop rồi tạo lại bảng (InnoDB), chỉ ghi metadata. Vì sao nhanh: gần như không phụ thuộc số dòng; cái giá là khoá cả bảng và không chạy trigger từng dòng.
3. **DROP**: xoá định nghĩa trong system catalog cùng file dữ liệu, index, constraint, grant.
4. **View**: DB lưu câu SELECT; khi bạn query view, câu đó được "dán" vào query của bạn rồi tối ưu chung.
5. **Materialized view**: DB chạy câu SELECT một lần, ghi kết quả thành bảng thật trên đĩa; REFRESH chạy lại và thay toàn bộ kết quả.

~~~text
Xoá 10 triệu dòng (ước lượng, phụ thuộc phần cứng):
DELETE   : phút → hàng chục phút, WAL vài GB, bảng phình dead tuple
TRUNCATE : < 1 giây, WAL rất nhỏ, khoá toàn bảng trong chốc lát
View     : mỗi lần đọc = chạy lại join/aggregate (ví dụ 3 s)
MatView  : mỗi lần đọc ~ 5 ms; REFRESH đêm mất 3 s, dữ liệu cũ tới 24 h
~~~

### DELETE vs TRUNCATE vs DROP

| Đặc điểm | DELETE | TRUNCATE | DROP |
|---|---|---|---|
| Xoá gì | Dòng (có WHERE) | Toàn bộ bảng | Bảng (cấu trúc + dữ liệu) |
| WHERE | Có | Không | Không |
| WAL/Redo log | Ghi từng dòng | Chỉ ghi metadata (deallocate pages) | Ghi metadata |
| Trigger | {{BEFORE/AFTER DELETE}} chạy | **Không chạy** | N/A |
| Rollback | Có (trong transaction) | PostgreSQL: có trong TX; Oracle/MySQL: **không** (DDL implicit commit) | Không (DDL) |
| Identity/Sequence | Không reset | MySQL: **reset** AUTO_INCREMENT; PostgreSQL: chỉ reset khi ghi {{TRUNCATE … RESTART IDENTITY}} (mặc định CONTINUE IDENTITY); Oracle: không reset | Mất sequence gắn liền |
| Speed | Chậm (tương ứng số dòng) | Rất nhanh (O(1) metadata) | Nhanh |
| Lock | Row lock (SQL Server có thể escalate lên table lock) | AccessExclusive lock (PG) / Table lock | AccessExclusive lock |
| Foreign Key | Check FK each row | Cần disable FK hoặc {{TRUNCATE … CASCADE}} | Lỗi nếu bảng khác còn FK tham chiếu; cần {{DROP TABLE … CASCADE}} (PG) / {{CASCADE CONSTRAINTS}} (Oracle) |

### Khi nào dùng cái nào
- **DELETE**: xoá một số dòng, cần trigger/audit, cần rollback, có WHERE.
- **TRUNCATE**: dọn toàn bảng (staging, log, temp), không cần trigger, dữ liệu lớn (cần reset identity trên PG thì thêm RESTART IDENTITY).
- **DROP**: xoá hẳn bảng không dùng nữa, migration drop column/type.

### View vs Materialized View

| | View | Materialized View |
|---|---|---|
| Lưu dữ liệu | **Không** | **Có** (snapshot) |
| Đọc | Chạy query định nghĩa real-time | Đọc từ dữ liệu đã lưu – **rất nhanh** |
| Ghi | {{INSERT/UPDATE/DELETE}} trên view (nếu simple) hoặc {{INSTEAD OF trigger}} | **Không ghi trực tiếp** (cần refresh) |
| Độ mới dữ liệu | Luôn mới nhất | Tùy lịch refresh (có thể cũ) |
| Dung lượng | 0 | Bằng kích thước kết quả |
| Index | Không (dùng index bảng gốc) | **Có thể tạo index** trên MV |
| Refresh | N/A | {{REFRESH MATERIALIZED VIEW name}} (full) hoặc {{CONCURRENTLY}} (PG 9.4+) |

### Refresh Materialized View
- **Full refresh**: {{REFRESH MATERIALIZED VIEW mv_name}} – lock exclusive, chặn đọc lúc refresh.
- **Concurrently** (PostgreSQL): {{REFRESH MATERIALIZED VIEW CONCURRENTLY mv_name}} – cần **unique index** trên MV, không lock đọc, chậm hơn, tốn dung lượng tạm.
- **Incremental**: PostgreSQL không hỗ trợ sẵn; tự viết bảng tổng hợp cập nhật bằng trigger/job, hoặc dùng extension {{pg_ivm}} (Incremental View Maintenance); {{pg_cron}} chỉ để **lên lịch** REFRESH, không làm incremental. Oracle có {{FAST REFRESH}} với materialized view log.
- **MySQL**: không có materialized view; thường dùng bảng tổng hợp + event scheduler/job để tự refresh.

### Trade-off chọn MV
- **Dùng MV khi**: query phức tạp (join nhiều bảng, aggregate lớn), chạy thường xuyên, chấp nhận dữ liệu chậm vài phút/giờ.
- **Không dùng MV khi**: dữ liệu cần real-time (số dư tài khoản, giá cổ phiếu), bảng gốc ít dòng, query đơn giản.

### Lỗi hay gặp
1. **DELETE không WHERE để "dọn bảng log" hàng chục triệu dòng**. Triệu chứng: chạy rất lâu, WAL/binlog phình, replica trễ, bảng PostgreSQL vẫn chiếm nguyên dung lượng. Cách tránh: TRUNCATE nếu xoá hết; nếu xoá theo thời gian thì xoá theo lô hoặc partition theo tháng rồi drop partition cũ.
2. **TRUNCATE nhầm và tưởng rollback được**. Triệu chứng: trên MySQL/Oracle dữ liệu mất hẳn vì implicit commit. Cách tránh: phân quyền, chỉ cho TRUNCATE trên schema staging; backup trước.
3. **Đọc MV mà quên lịch refresh**. Triệu chứng: dashboard lệch với số liệu thật, người dùng phàn nàn "đã thanh toán mà chưa thấy". Cách tránh: hiển thị "cập nhật lúc …", giám sát độ trễ refresh.
4. **REFRESH thường (không CONCURRENTLY) giờ cao điểm**. Triệu chứng: mọi SELECT vào MV bị treo trong lúc refresh. Cách tránh: dùng CONCURRENTLY + unique index, hoặc refresh ngoài giờ.

### Pitfall production khác
- {{TRUNCATE}} trên bảng có FK: PostgreSQL yêu cầu {{TRUNCATE parent CASCADE}} hoặc disable FK trước. Oracle: {{TRUNCATE TABLE … CASCADE}} (12c+).
- {{TRUNCATE}} trong transaction dài: giữ lock {{AccessExclusive}} lâu ⇒ chặn **mọi** truy cập kể cả {{SELECT}} cho tới khi transaction kết thúc. TRUNCATE cũng **không MVCC-safe**: sau khi commit, transaction khác đang dùng snapshot cũ sẽ thấy bảng rỗng.
- MV {{REFRESH CONCURRENTLY}} không có unique index ⇒ lỗi. Unique index trên MV thường là khóa chính của kết quả.
- MV stale data: báo cáo sai số liệu. Luôn theo dõi thời điểm refresh gần nhất và độ trễ dữ liệu.

### Trả lời miệng 1 phút
"DELETE là DML: xoá từng dòng theo WHERE, ghi log từng dòng, chạy trigger, kiểm tra FK và rollback được, nhưng chậm theo số dòng. TRUNCATE xoá toàn bộ bảng bằng cách cấp lại vùng lưu trữ, gần như tức thì, không chạy trigger, khoá cả bảng; PostgreSQL rollback được trong transaction, còn MySQL và Oracle thì không vì DDL tự commit. DROP xoá luôn cấu trúc bảng, index và quyền. View chỉ là câu query được lưu, luôn mới nhưng mỗi lần đọc phải tính lại; materialized view lưu kết quả ra đĩa nên đọc rất nhanh, đánh index được, nhưng dữ liệu cũ tới lần REFRESH kế tiếp. Tôi dùng MV cho báo cáo tổng hợp refresh theo lịch với CONCURRENTLY, và không bao giờ dùng nó cho số dư cần real-time."

### Ví dụ đời thực
Triệu chứng: job dọn dữ liệu staging (PostgreSQL 15, bảng {{staging_txn}} 18 triệu dòng, ~12 GB) chạy {{DELETE FROM staging_txn WHERE created_at < NOW() - INTERVAL '7 days'}} mỗi đêm 2 giờ, mỗi lần xoá khoảng 2,5 triệu dòng. Job chạy 47 phút, sinh nhiều GB WAL, replica trễ 18 phút, dead tuple dồn lại khiến báo cáo sáng chậm 3 lần (p95 90 giây); log autovacuum ghi hàng triệu dead tuple và VACUUM mất 22 phút.
Điều tra: {{EXPLAIN (ANALYZE, BUFFERS)}} của DELETE cho thấy Seq Scan cả bảng vì không có index {{created_at}}, và mỗi dòng bị xoá đều sinh WAL lẫn dead tuple. Không dùng được {{TRUNCATE}} vì phải giữ dữ liệu 7 ngày gần nhất (TRUNCATE xoá sạch cả bảng).
Nguyên nhân gốc: dùng DELETE hàng loạt để xoá dữ liệu theo thời gian trên bảng lớn.
Cách xử lý: chuyển {{staging_txn}} sang partition theo ngày ({{PARTITION BY RANGE (created_at)}}); job đêm chỉ {{DETACH PARTITION}} rồi {{DROP TABLE}} các partition cũ hơn 7 ngày, là thao tác metadata nên gần như không sinh WAL hay dead tuple. Trong thời gian chuyển đổi, DELETE theo lô 10.000 dòng có index {{created_at}}. Kết quả: job còn dưới 1 giây, replica không còn trễ, p95 báo cáo sáng giảm 90s → 4s, autovacuum không còn chạy sau job dọn. Nếu bảng staging được xoá **toàn bộ** sau mỗi lần nạp thì {{TRUNCATE}} mới là lựa chọn đúng (PostgreSQL cho rollback TRUNCATE trong transaction; MySQL/Oracle coi TRUNCATE là DDL tự commit).

### Trả lời mẫu khi phỏng vấn
"DELETE là DML: xoá từng dòng theo WHERE, ghi log từng dòng, chạy trigger, kiểm tra FK và rollback được, nhưng chậm theo số dòng. TRUNCATE xoá toàn bộ bảng bằng cách cấp lại vùng lưu trữ, gần như tức thì, không chạy trigger, khoá cả bảng; PostgreSQL rollback được trong transaction, còn MySQL và Oracle thì không vì DDL tự commit. DROP xoá luôn cấu trúc bảng, index và quyền. View chỉ là câu query được lưu, luôn mới nhưng mỗi lần đọc phải tính lại; materialized view lưu kết quả ra đĩa nên đọc rất nhanh, đánh index được, nhưng dữ liệu cũ tới lần REFRESH kế tiếp. Tôi dùng MV cho báo cáo tổng hợp refresh theo lịch với CONCURRENTLY, và không bao giờ dùng nó cho số dư cần real-time."
> Senior tip: interviewer hỏi "TRUNCATE có rollback không?" – câu trả lời chuẩn: "PostgreSQL có rollback trong transaction (DDL có transaction – transactional DDL; dù vậy TRUNCATE không MVCC-safe), Oracle/MySQL không (DDL implicit commit)". Với MV: "Tôi dùng MV cho báo cáo tổng hợp ngày (refresh 1 lần/đêm), không dùng cho số dư real-time". Nêu được trade-off mới là senior.
`,
  follow: [
    'TRUNCATE có reset identity/sequence không trên PostgreSQL, MySQL và Oracle?',
    'Làm thế nào để refresh Materialized View tăng dần (incremental) trên PostgreSQL?'
  ],
  tags: ['DELETE', 'TRUNCATE', 'DROP', 'VIEW', 'MATERIALIZED VIEW', 'REFRESH', 'core'],
},
{
  id: 'sql-013',
  topic: 'sql',
  level: 'senior',
  q: 'Cần phát hiện giao dịch bất thường: giao dịch có số tiền lớn hơn 3 lần trung bình 30 ngày trước của **chính khách hàng đó**. Bảng transaction(id, customer_id, amount, created_at). Viết query dùng CTE + window function.',
  a: `**Tóm tắt:** Dùng CTE tính {{avg_30d}} cho mỗi giao dịch: window {{AVG(amount) OVER (PARTITION BY customer_id ORDER BY created_at RANGE BETWEEN INTERVAL '30 days' PRECEDING AND INTERVAL '1 day' PRECEDING)}}. Sau đó lọc {{amount > 3 * avg_30d}}. Lưu ý: {{RANGE}} với offset cần đúng một cột ORDER BY kiểu số/date/timestamp; PostgreSQL hỗ trợ offset {{INTERVAL}} trong frame từ bản 11.

### Hiểu nhanh
Giống ngân hàng gọi điện xác minh khi bạn bỗng quẹt thẻ 30 triệu trong khi bình thường bạn chỉ tiêu vài triệu: "bình thường" ở đây là **của chính bạn**, tính trên **khoảng thời gian gần đây**. Với mỗi giao dịch, ta nhìn lại một "cửa sổ trượt" 30 ngày trước đó của cùng khách, tính trung bình, rồi so: lớn hơn 3 lần thì gắn cờ. Cửa sổ trượt giống thước đo dài 30 ngày đặt lùi về sau mỗi giao dịch – giao dịch kế tiếp thì thước trượt theo.

### Thuật ngữ
- **Moving / rolling average**: trung bình trên một cửa sổ trượt theo thời gian hoặc theo số dòng.
- **Window frame**: phần dòng trong partition mà hàm AVG nhìn thấy khi tính cho dòng hiện tại.
- **RANGE với offset**: frame xác định bằng khoảng **giá trị** (ví dụ 30 ngày) chứ không phải số dòng.
- **EXCLUDE CURRENT ROW**: loại chính dòng hiện tại khỏi frame.
- **NULLIF(x, 0)**: trả NULL nếu x bằng 0, dùng để tránh lỗi chia cho 0.
- **Z-score**: số độ lệch chuẩn mà một giá trị cách trung bình.
- **False positive**: cảnh báo sai – giao dịch bình thường bị gắn cờ bất thường.
- **Stream processing**: xử lý dữ liệu liên tục khi sự kiện đến (Flink, Kafka Streams) thay vì query theo lô.

### Cơ chế từng bước
1. **Partition theo khách và sort theo created_at**. Vì sao: "trung bình của chính khách đó" và cửa sổ thời gian cần thứ tự thời gian.
2. **Với mỗi giao dịch tại thời điểm t**, xác định frame [t − 30 ngày, t − 1 ngày] theo **giá trị** created_at. Vì sao RANGE: số giao dịch mỗi ngày không đều, nên "30 dòng trước" không có nghĩa là "30 ngày trước".
3. **AVG các amount trong frame**: frame rỗng thì AVG là NULL.
4. **Lọc ở lớp ngoài**: {{amount > 3 * avg_30d}}, bỏ dòng có avg NULL. Vì sao lớp ngoài: window function chạy sau WHERE.

~~~text
Khách 42, giao dịch lúc 2026-03-31 10:00, amount = 9.000.000
frame = [2026-03-01 10:00, 2026-03-30 10:00]
  03-05: 1.000.000   03-12: 2.000.000   03-20: 1.500.000   03-29: 1.500.000
  avg_30d = 6.000.000 / 4 = 1.500.000
  9.000.000 > 3 * 1.500.000 = 4.500.000  → BẤT THƯỜNG (ratio = 6.0)
  (giao dịch 03-30 15:00 nằm trong 24h cuối nên không thuộc frame)
~~~

### Window frame RANGE vs ROWS
- {{ROWS BETWEEN 30 PRECEDING AND 1 PRECEDING}}: lấy **30 dòng trước** (số lượng dòng), không phù hợp vì số giao dịch/ngày không đều.
- {{RANGE BETWEEN INTERVAL '30 days' PRECEDING AND INTERVAL '1 day' PRECEDING}}: lấy các dòng có {{created_at}} trong khoảng **30 ngày trước đến 1 ngày trước** (dựa trên giá trị timestamp). Đây là đúng cho "trung bình 30 ngày trước".
- {{INTERVAL '1 day' PRECEDING}} tính theo **thời điểm**, không theo ngày lịch: loại chính giao dịch hiện tại và mọi giao dịch trong 24 giờ ngay trước nó; cửa sổ là [t - 30 ngày, t - 1 ngày].

### SQL mẫu (PostgreSQL)
~~~sql
WITH txn_with_avg AS (
    SELECT t.*,
           AVG(t.amount) OVER (
               PARTITION BY t.customer_id
               ORDER BY t.created_at
               RANGE BETWEEN INTERVAL '30 days' PRECEDING
                         AND INTERVAL '1 day' PRECEDING
           ) AS avg_30d
    FROM transaction t
)
SELECT t.id,
       t.customer_id,
       t.amount,
       t.created_at,
       t.avg_30d,
       t.amount / NULLIF(t.avg_30d, 0) AS ratio
FROM txn_with_avg t
WHERE t.avg_30d IS NOT NULL
  AND t.amount > 3 * t.avg_30d
ORDER BY t.customer_id, t.created_at;
~~~

### Xử lý edge case
- {{NULLIF(avg_30d, 0)}}: tránh chia cho 0 khi trung bình là 0.
- {{avg_30d IS NOT NULL}}: loại giao dịch không có giao dịch nào trong cửa sổ (khách mới hoặc lâu không giao dịch). AVG chỉ dựa trên 1–2 giao dịch thì rất nhiễu ⇒ thường thêm {{COUNT(*) OVER (cùng frame)}} và yêu cầu tối thiểu N giao dịch.
- Muốn lấy đủ 30 ngày tới sát giao dịch hiện tại nhưng loại chính nó: {{RANGE BETWEEN INTERVAL '30 days' PRECEDING AND CURRENT ROW EXCLUDE CURRENT ROW}} (PG 11+). Đừng chỉ dùng {{AND CURRENT ROW}}: giao dịch lớn sẽ tự kéo trung bình của chính nó lên.

### MySQL 8 / SQL Server
MySQL 8.0+ hỗ trợ {{RANGE}} với offset interval (cú pháp {{INTERVAL 30 DAY PRECEDING}}).
SQL Server: không hỗ trợ {{RANGE INTERVAL}}; dùng {{ROWS}} kết hợp với subquery hoặc {{DATEADD}} trong join.
Cách thay thế: self-join hoặc correlated subquery (cú pháp dưới là MySQL; PostgreSQL viết {{t.created_at - INTERVAL '30 days'}}):
~~~sql
SELECT t.*
FROM transaction t
WHERE t.amount > 3 * (
    SELECT AVG(t2.amount)
    FROM transaction t2
    WHERE t2.customer_id = t.customer_id
      AND t2.created_at >= DATE_SUB(t.created_at, INTERVAL 30 DAY)
      AND t2.created_at < DATE_SUB(t.created_at, INTERVAL 1 DAY)
);
~~~
Thường chậm hơn window function nhưng ý tưởng dùng được ở mọi DB.

### Hiệu năng & index
Index composite: {{(customer_id, created_at, amount)}}.
- Window function với {{RANGE}} buộc sort theo {{created_at}} cho mỗi partition. Index trên {{(customer_id, created_at)}} cho phép index scan không sort.
- {{amount}} trong index (INCLUDE hoặc cột cuối) giúp index-only scan.

### Mở rộng: isolation forest / z-score
Phương pháp "3 lần trung bình" đơn giản nhưng hay false positive (giao dịch lớn định kỳ). Production thường dùng:
- **Z-score**: {{(amount - avg) / stddev}} > 3. Cần {{STDDEV}} window function.
- **Percentile**: {{PERCENTILE_CONT(0.99) WITHIN GROUP (ORDER BY amount)}} theo khách – PostgreSQL không cho dùng ordered-set aggregate làm window function, phải GROUP BY rồi join lại (Oracle thì cho {{OVER (PARTITION BY …)}}).
- **Isolation Forest / ML**: offline training, online scoring.

### Lỗi hay gặp
1. **Dùng ROWS 30 PRECEDING**. Triệu chứng: khách giao dịch 50 lần/ngày thì "trung bình 30 dòng" chỉ phủ vài giờ; khách giao dịch 1 lần/tháng thì phủ cả năm ⇒ cảnh báo vô nghĩa. Cách tránh: RANGE với offset INTERVAL.
2. **Frame kết thúc ở CURRENT ROW**. Triệu chứng: giao dịch lớn kéo trung bình của chính nó lên nên bị bỏ lọt. Cách tránh: kết thúc ở {{1 day PRECEDING}} hoặc {{EXCLUDE CURRENT ROW}} (PostgreSQL; MySQL không hỗ trợ EXCLUDE).
3. **Trung bình trên quá ít mẫu**. Triệu chứng: khách mới có 1 giao dịch 100 nghìn, giao dịch 400 nghìn kế tiếp bị gắn cờ ⇒ nhiều false positive. Cách tránh: thêm {{COUNT(*) OVER}} cùng frame và yêu cầu tối thiểu N giao dịch.
4. **Chạy trên toàn lịch sử mỗi lần**. Triệu chứng: query chạy hàng phút. Cách tránh: chỉ chấm điểm giao dịch mới (ví dụ 1 ngày gần nhất) nhưng vẫn đọc thêm 30 ngày trước đó làm ngữ cảnh – lọc ở lớp ngoài, không lọc trước window (nếu lọc trước thì frame bị cắt).

### Pitfall production khác
- Offset {{INTERVAL}} chỉ dùng với cột {{TIMESTAMP}}/{{DATE}}; cột số (epoch seconds) thì offset phải là số ({{RANGE BETWEEN 2592000 PRECEDING AND 86400 PRECEDING}}) hoặc cast sang timestamp.
- PostgreSQL: {{RANGE}} frame yêu cầu ORDER BY chỉ **một** cột và kiểu dữ liệu hỗ trợ interval arithmetic.
- Không có index {{(customer_id, created_at)}} ⇒ full scan + sort toàn bộ dữ liệu theo (customer_id, created_at) ⇒ rất chậm và tràn work_mem ra đĩa trên bảng hàng chục triệu dòng.
- Chạy real-time trên luồng giao dịch: dùng materialized view refresh mỗi 5 phút hoặc stream processing (Flink, Kafka Streams) thay vì query ad-hoc.

### Trả lời miệng 1 phút
"Tôi dùng một CTE tính trung bình trượt cho từng giao dịch: AVG amount OVER partition theo customer_id, order theo created_at, với frame RANGE từ 30 ngày trước đến 1 ngày trước. Tôi chọn RANGE vì cửa sổ phải tính theo thời gian, không theo số dòng, mà số giao dịch mỗi ngày của mỗi khách rất khác nhau; và tôi loại giao dịch hiện tại khỏi frame để nó không tự kéo trung bình lên. Lớp ngoài lọc amount lớn hơn 3 lần trung bình, bỏ trường hợp không có lịch sử, và dùng NULLIF khi tính tỉ lệ. Cần index (customer_id, created_at) để khỏi sort lớn. Thực tế quy tắc 3 lần trung bình sinh nhiều false positive, nên tôi thêm số mẫu tối thiểu, cân nhắc z-score, và chạy theo lô hoặc stream thay vì per-request."

### Ví dụ đời thực
Triệu chứng: hệ thống thanh toán (PostgreSQL 15, bảng {{transaction}} 85 triệu dòng) có job phát hiện gian lận chạy mỗi 15 phút; sau đợt Black Friday, đội risk nhận 1.200 cảnh báo/ngày (tăng từ 180/ngày), trong đó 85% là false positive – khách mua sắm cuối tuần bình thường bị gắn cờ. Metric Grafana cho thấy p95 query job tăng từ 4,2 giây lên 38 giây, và CPU DB trung bình 65% trong khung giờ chạy.
Điều tra: chạy {{EXPLAIN (ANALYZE, BUFFERS)}} của query phát hiện trên production thấy Seq Scan trên toàn bảng 85 triệu dòng (cost 1.2M, actual time 35 giây) vì không có index phù hợp: window function {{AVG ... OVER (... RANGE ...)}} cần dữ liệu sắp theo {{(customer_id, created_at)}} nhưng index hiện có lại là {{(customer_id, amount)}}, nên planner phải sort cả bảng. Kiểm tra thêm phát hiện cửa sổ kết thúc ở {{CURRENT ROW}} thay vì {{1 day PRECEDING}}, khiến giao dịch lớn tự kéo trung bình của chính nó lên nên không bị cảnh báo (mất 12% true positive).
Nguyên nhân gốc: (1) thiếu index {{(customer_id, created_at, amount)}}, (2) frame RANGE kết thúc sai chỗ, (3) quy tắc cứng "3× trung bình" không có ngưỡng số mẫu tối thiểu.
Cách xử lý: tạo index {{CREATE INDEX CONCURRENTLY idx_txn_cust_created_amt ON transaction (customer_id, created_at) INCLUDE (amount)}}, sửa frame thành {{RANGE BETWEEN INTERVAL '30 days' PRECEDING AND INTERVAL '1 day' PRECEDING}}, và thêm {{COUNT(*) OVER (PARTITION BY customer_id ORDER BY created_at RANGE BETWEEN INTERVAL '30 days' PRECEDING AND INTERVAL '1 day' PRECEDING)}} vào CTE rồi lọc {{>= 5}} ở lớp ngoài (không lọc được trên kết quả window function trong cùng câu). Kết quả: false positive giảm từ 85% xuống 12%, true positive tăng từ 88% lên 96%, p95 job giảm 38s → 2,1s, CPU DB giờ chạy giảm 65% → 18%.

### Trả lời mẫu khi phỏng vấn
"Tôi dùng một CTE tính trung bình trượt cho từng giao dịch: AVG amount OVER partition theo customer_id, order theo created_at, với frame RANGE từ 30 ngày trước đến 1 ngày trước. Tôi chọn RANGE vì cửa sổ phải tính theo thời gian, không theo số dòng, mà số giao dịch mỗi ngày của mỗi khách rất khác nhau; và tôi loại giao dịch hiện tại khỏi frame để nó không tự kéo trung bình lên. Lớp ngoài lọc amount lớn hơn 3 lần trung bình, bỏ trường hợp không có lịch sử, và dùng NULLIF khi tính tỉ lệ. Cần index (customer_id, created_at) để khỏi sort lớn. Thực tế quy tắc 3 lần trung bình sinh nhiều false positive, nên tôi thêm số mẫu tối thiểu, cân nhắc z-score, và chạy theo lô hoặc stream thay vì per-request."
> Senior tip: "Tôi dùng window AVG với RANGE INTERVAL '30 days' PRECEDING vì nó tính trung bình theo thời gian thực chứ không phải theo số dòng. Index (customer_id, created_at) là bắt buộc. Trên production tôi sẽ không chạy query này per-request – tôi sẽ pre-compute vào bảng anomaly_score refresh 5 phút một lần, hoặc đẩy sang Flink stream processing".
`,
  follow: [
    'Tại sao dùng RANGE INTERVAL thay vì ROWS 30 PRECEDING?',
    'Làm thế nào để tính z-score thay vì ratio đơn giản?'
  ],
  tags: ['window function', 'RANGE', 'anomaly detection', 'fraud', 'AVG OVER', 'core'],
},
{
  id: 'sql-014',
  topic: 'sql',
  level: 'senior',
  q: 'Viết query lọc giao dịch tháng 3/2026 đúng cách. Giải thích tại sao không dùng WHERE MONTH(created_at) = 3, không dùng BETWEEN, và phải dùng "nửa mở" (>= start AND < end). Múi giờ ảnh hưởng thế nào?',
  a: `**Tóm tắt:** Cách đúng: {{WHERE created_at >= TIMESTAMPTZ '2026-03-01 00:00:00+07' AND created_at < TIMESTAMPTZ '2026-04-01 00:00:00+07'}}. **Không** dùng {{MONTH(created_at) = 3}} (không dùng index, sai múi giờ), **không** dùng {{BETWEEN}} (giới hạn trên inclusive dễ bị trùng/lỡ mili-giây). **Nửa mở** (half-open) [start, end) là chuẩn: bao gồm start, loại trừ end. Múi giờ: {{created_at}} lưu UTC, convert sang múi giờ user ({{AT TIME ZONE}}) **trước** khi so sánh, hoặc dùng literal {{TIMESTAMPTZ}} có offset.

### Hiểu nhanh
Index trên {{created_at}} giống **cuốn danh bạ đã xếp theo thời gian**. Hỏi "từ 1/3 đến trước 1/4" thì bạn lật thẳng tới trang 1/3 và đọc tới khi gặp 1/4 là dừng. Còn hỏi "những dòng có MONTH(...) bằng 3" thì danh bạ không được xếp theo "tháng của ngày" nên bạn phải đọc **từng trang** để tính tháng. Về ranh giới: "từ 1/3 đến **trước** 1/4" là cách nói không thể sai – không cần biết tháng có 30 hay 31 ngày, không cần biết giây có bao nhiêu chữ số thập phân. Còn múi giờ giống chuyện "nửa đêm ở Hà Nội là 17 giờ hôm trước ở London": cùng một khoảnh khắc nhưng thuộc hai ngày khác nhau.

### Thuật ngữ
- **Half-open interval [start, end)**: khoảng gồm điểm đầu, không gồm điểm cuối.
- **SARGable**: điều kiện viết sao cho DB dùng được index để tìm khoảng, thường là "cột trần" so với hằng số.
- **Index range scan**: đọc một đoạn liên tiếp trong index từ khóa đầu tới khóa cuối.
- **TIMESTAMPTZ**: kiểu PostgreSQL lưu một thời điểm tuyệt đối (quy về UTC), hiển thị theo múi giờ của session.
- **Session TimeZone**: múi giờ mặc định của kết nối, dùng để hiểu literal không ghi offset.
- **Expression / functional index**: index trên kết quả một biểu thức, ví dụ {{((created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date)}}; với cột TIMESTAMPTZ, PostgreSQL không cho index {{date(created_at)}} trực tiếp vì kết quả phụ thuộc TimeZone của session (hàm không IMMUTABLE).
- **Partition pruning**: DB bỏ qua các partition chắc chắn không chứa dữ liệu thoả điều kiện.
- **Instant / OffsetDateTime**: kiểu Java biểu diễn thời điểm tuyệt đối / thời điểm kèm offset.

### Cơ chế từng bước khi DB chạy điều kiện nửa mở
1. **Tính hai mốc**: {{2026-03-01 00:00+07}} = {{2026-02-28 17:00 UTC}}, {{2026-04-01 00:00+07}} = {{2026-03-31 17:00 UTC}}. Vì sao: cột TIMESTAMPTZ lưu UTC, nên so sánh trên cùng hệ quy chiếu.
2. **Seek vào B-tree** tới khóa đầu tiên {{>= start}}. Vì sao nhanh: index đã sắp xếp nên tìm được trong vài lần đọc trang (O(log n)).
3. **Đọc tuần tự** sang phải cho tới khóa đầu tiên {{>= end}} thì dừng. Vì sao dùng {{<}}: điểm cuối thuộc tháng sau, loại nó ra thì không bao giờ trùng giữa hai tháng liền nhau.
4. Với {{MONTH(created_at) = 3}}, DB phải tính hàm cho **mọi** dòng (không biết dòng nào thoả trước khi tính) ⇒ full scan.

~~~text
UTC  : ...02-28 17:00 ───────── tháng 3 giờ VN ───────── 03-31 17:00...
        ▲ start (bao gồm)                         end (loại trừ) ▲
tháng 3 [-------------------------------------------------)
tháng 4                                                     [---------)
→ hai tháng nối nhau khít, không chồng, không hở
BETWEEN '03-01' AND '03-31' : dừng ở 03-31 00:00:00 → mất gần trọn ngày 31/3
~~~

### Sai lầm phổ biến

| Cách viết | Vấn đề |
|---|---|
| {{WHERE MONTH(created_at) = 3}} (MySQL; PostgreSQL viết {{EXTRACT(MONTH FROM created_at) = 3}}) | Bọc hàm quanh cột → **không dùng được index** (full scan). Còn lấy tháng 3 của **mọi năm** nếu quên điều kiện năm. Sai múi giờ: {{created_at}} là UTC, {{MONTH()}} lấy tháng UTC, user ở +07 thấy tháng khác. |
| {{WHERE created_at BETWEEN '2026-03-01' AND '2026-03-31'}} | {{BETWEEN}} inclusive cả hai đầu. {{'2026-03-31'}} = {{'2026-03-31 00:00:00'}} → **mất gần trọn ngày 31/3** (mọi thời điểm sau 00:00:00). Nếu ghi {{'2026-03-31 23:59:59'}} → **mất phần lẻ giây** 23:59:59.000001–.999999 (PostgreSQL lưu tới micro-giây). |
| {{WHERE DATE(created_at) BETWEEN …}} | Vẫn bọc hàm → mất index. |
| {{WHERE created_at >= '2026-03-01' AND created_at <= '2026-03-31 23:59:59'}} | Cố gắng sửa BETWEEN nhưng vẫn sót mili-giây, và cứng nhắc (tháng 2, năm nhuận). |

### Cách đúng: nửa mở (half-open interval)
~~~sql
-- Tháng 3/2026 theo múi giờ Việt Nam (+07)
SELECT *
FROM transaction
WHERE created_at >= TIMESTAMPTZ '2026-03-01 00:00:00+07'
  AND created_at <  TIMESTAMPTZ '2026-04-01 00:00:00+07';
~~~
- {{>= start}}: bao gồm đúng 00:00:00.000 ngày 1/3.
- {{< end}}: loại trừ 00:00:00.000 ngày 1/4 → **bao trọn vẹn ngày 31/3 đến 23:59:59.999999**.
- Tự động đúng cho tháng 28/29/30/31 ngày, năm nhuận.

### Múi giờ (timezone) – điểm dễ sai nhất
- {{created_at}} nên lưu **UTC** ({{TIMESTAMPTZ}} / {{DATETIME}} UTC).
- User ở múi giờ +07: "tháng 3" của user = {{2026-03-01 00:00:00+07}} đến {{2026-04-01 00:00:00+07}}.
- Cách 1 (khuyên): Dùng literal {{TIMESTAMPTZ}} có offset như trên. DB tự convert về UTC để so sánh.
- Cách 2: Convert cột (mất index nếu không có functional index):
  {{WHERE (created_at AT TIME ZONE 'Asia/Ho_Chi_Minh') >= '2026-03-01' ...}}.
- Cách 3 (application): Java tính mốc đầu/cuối theo múi giờ user rồi bind parameter – **tốt nhất** vì DB thấy giá trị UTC thuần, dùng index tốt nhất.

### Index & SARGable
- {{WHERE created_at >= ? AND created_at < ?}} là **SARGable** (Search ARGument ABLE) – optimizer dùng index range scan.
- Bất kỳ hàm nào trên cột ({{MONTH()}}, {{DATE()}}, {{YEAR()}}, {{TRUNC()}}, {{CAST()}}) → **không SARGable** → full scan (trừ functional index / expression index).
- Composite index {{(customer_id, created_at)}}: điều kiện {{customer_id = ? AND created_at >= ? AND created_at < ?}} cho index range scan trên partition key.

### Java/Spring: bind parameter đúng cách
~~~java
// Tốt: tính Instant ở Java, bind parameter
ZoneId vn = ZoneId.of("Asia/Ho_Chi_Minh");
OffsetDateTime start = LocalDate.of(2026, 3, 1).atStartOfDay(vn).toOffsetDateTime();
OffsetDateTime end   = LocalDate.of(2026, 4, 1).atStartOfDay(vn).toOffsetDateTime();

List<Txn> txns = jdbc.query(
    "SELECT * FROM transaction WHERE created_at >= ? AND created_at < ?",
    rowMapper,
    start, end  // OffsetDateTime -> TIMESTAMPTZ (PgJDBC)
);
~~~
- Không concat string SQL → tránh SQL injection, plan cache hit.
- PgJDBC hỗ trợ {{OffsetDateTime}} cho {{TIMESTAMPTZ}} qua setObject; {{Instant}} thì nên để Hibernate 6/JPA map, hoặc đổi sang {{OffsetDateTime}} UTC khi dùng JDBC thuần.

### Lỗi hay gặp
1. **BETWEEN với ngày cuối tháng**. Triệu chứng: doanh thu tháng 3 thiếu gần trọn ngày 31/3; đối soát với kế toán lệch. Cách tránh: nửa mở {{>= start AND < end}}.
2. **Bọc hàm quanh cột**. Triệu chứng: query báo cáo chạy chậm dần theo kích thước bảng, plan là Seq Scan. Cách tránh: đưa phép tính sang phía hằng số (tính mốc ở Java), hoặc tạo expression index nếu buộc phải giữ hàm.
3. **Lệch múi giờ**. Triệu chứng: giao dịch lúc 6 giờ sáng 1/4 giờ VN (23 giờ 31/3 UTC) bị tính vào tháng 3. Cách tránh: mốc thời gian luôn có offset/zone rõ ràng, JVM và DB thống nhất UTC.
4. **Dùng LocalDateTime trong Java cho cột TIMESTAMPTZ**. Triệu chứng: kết quả thay đổi khi đổi server sang múi giờ khác. Cách tránh: dùng {{Instant}}/{{OffsetDateTime}}.

### Pitfall production khác
- Literal không có offset như {{created_at >= '2026-03-01'}} so với cột {{TIMESTAMPTZ}} được hiểu theo {{TimeZone}} của **session** ⇒ server/session để UTC thì lệch 7 giờ so với tháng của user VN. Luôn ghi offset hoặc bind giá trị từ Java.
- Báo cáo "tuần này": tính {{startOfWeek}} (Thứ 2 hoặc CN tuỳ locale) ở Java, bind parameter.
- Partition table theo tháng: điều kiện {{created_at}} nửa mở giúp **partition pruning** tự động.
- CDC / replication: {{wal2json}}, {{Debezium}} phát event theo commit time – vẫn dùng nửa mở để query lại dữ liệu nhất quán.

### Trả lời miệng 1 phút
"Tôi lọc tháng 3 bằng khoảng nửa mở: created_at lớn hơn hoặc bằng 0 giờ ngày 1/3 và nhỏ hơn 0 giờ ngày 1/4, theo múi giờ của người dùng. Viết như vậy thì cột đứng trần nên DB dùng index range scan, đúng cho mọi độ dài tháng, và hai tháng liền nhau không chồng cũng không hở. Tôi tránh MONTH(created_at) vì bọc hàm quanh cột làm mất index và lấy tháng theo UTC; tránh BETWEEN vì nó gồm cả điểm cuối, viết 31/3 thì chỉ lấy đúng 0 giờ ngày 31, viết 23:59:59 thì vẫn sót phần lẻ giây. Với múi giờ, tôi lưu UTC trong TIMESTAMPTZ, tính hai mốc ở Java bằng ZoneId Asia/Ho_Chi_Minh rồi bind parameter. Tôi từng sửa báo cáo doanh thu lệch đúng 7 tiếng vì literal không có offset."

### Ví dụ đời thực
Triệu chứng: hệ thống báo cáo doanh thu (PostgreSQL 14, bảng {{sales}} 4,2 triệu dòng) hiển thị doanh thu tháng 3/2026 thấp hơn kỳ vọng 1,8 tỷ VND (chênh lệch 3,2%) so với dữ liệu kế toán. Đội kinh doanh phản ánh báo cáo "thu hẹp" từ cuối tuần trước. Query báo cáo dùng {{WHERE EXTRACT(MONTH FROM created_at) = 3 AND EXTRACT(YEAR FROM created_at) = 2026}} chạy 8,4 giây (Seq Scan).
Điều tra: chạy {{EXPLAIN (ANALYZE, BUFFERS)}} cho thấy Seq Scan toàn bảng vì {{EXTRACT}} trên cột không dùng được index {{(created_at)}}. So sánh dữ liệu thô: {{SELECT COUNT(*) FROM sales WHERE created_at >= '2026-03-01 00:00:00+07' AND created_at < '2026-04-01 00:00:00+07'}} trả về 142.350 dòng, trong khi query cũ trả 138.120 dòng – thiếu 4.230 dòng. Phân tích các dòng thiếu thấy chúng đều rơi vào 00:00–06:59 giờ VN ngày 1/3 (tức 17:00–23:59 UTC ngày 28/2): session TimeZone của job là UTC nên {{EXTRACT(MONTH FROM created_at)}} tính tháng theo UTC; ngược lại, các đơn 00:00–06:59 giờ VN ngày 1/4 lại bị tính nhầm vào tháng 3.
Nguyên nhân gốc: (1) dùng {{EXTRACT(MONTH ...)}} thay vì khoảng nửa mở có múi giờ, (2) literal không có offset khiến session TimeZone UTC lệch 7 giờ so với múi giờ kinh doanh.
Cách xử lý: sửa query thành {{WHERE created_at >= TIMESTAMPTZ '2026-03-01 00:00:00+07' AND created_at < TIMESTAMPTZ '2026-04-01 00:00:00+07'}}, thêm index {{(created_at)}} (đã có). Kết quả: báo cáo khớp 100% với kế toán (142.350 dòng), thời gian query giảm 8,4s → 0,18s (Index Range Scan), team đặt quy tắc "báo cáo theo tháng phải dùng half-open + bind từ Java" vào coding standard.

### Trả lời mẫu khi phỏng vấn
"Tôi lọc tháng 3 bằng khoảng nửa mở: created_at lớn hơn hoặc bằng 0 giờ ngày 1/3 và nhỏ hơn 0 giờ ngày 1/4, theo múi giờ của người dùng. Viết như vậy thì cột đứng trần nên DB dùng index range scan, đúng cho mọi độ dài tháng, và hai tháng liền nhau không chồng cũng không hở. Tôi tránh MONTH(created_at) vì bọc hàm quanh cột làm mất index và lấy tháng theo UTC; tránh BETWEEN vì nó gồm cả điểm cuối, viết 31/3 thì chỉ lấy đúng 0 giờ ngày 31, viết 23:59:59 thì vẫn sót phần lẻ giây. Với múi giờ, tôi lưu UTC trong TIMESTAMPTZ, tính hai mốc ở Java bằng ZoneId Asia/Ho_Chi_Minh rồi bind parameter. Tôi từng sửa báo cáo doanh thu lệch đúng 7 tiếng vì literal không có offset."
> Senior tip: đây là câu hỏi "bạn có bao giờ debug báo cáo sai số liệu do múi giờ không". Câu trả lời mạnh: "Tôi luôn dùng half-open interval [start, end), bind mốc thời gian từ Java (không dùng hàm DB trên cột), index trên created_at. BETWEEN và MONTH() là hai cái bẫy tôi không bao giờ dùng". Nêu được "SARGable", "partition pruning", "plan cache" là điểm cộng lớn.
`,
  follow: [
    "Tại sao BETWEEN '2026-03-01' AND '2026-03-31' lại mất dữ liệu?",
    'Làm thế nào để tạo functional index cho WHERE DATE(created_at) = ? trên PostgreSQL?'
  ],
  tags: ['half-open interval', 'timezone', 'SARGable', 'index', 'BETWEEN', 'MONTH()', 'core'],
},
{
  id: 'sql-015',
  topic: 'sql',
  level: 'mid',
  q: 'Đọc {{EXPLAIN (ANALYZE, BUFFERS)}} thấy {{Seq Scan on orders}} kèm {{Rows Removed by Filter: 19980000}}, chỗ khác là {{Index Only Scan}}. Từng dòng plan nói gì, khi nào {{Seq Scan}} là đúng, {{Index Only Scan}} khác {{Index Scan}} ở đâu?',
  a: `**Tóm tắt:** {{EXPLAIN}} in ra **cây node**, thực thi từ lá lên gốc; mỗi node có hai hàng: cost/rows/width (ước lượng trước khi chạy) và actual time/rows (đo khi chạy thật). {{Seq Scan}} đọc tuần tự toàn bộ bảng, {{Index Scan}} seek theo index rồi lấy dòng từ heap, {{Index Only Scan}} chỉ đọc index. Dòng {{Rows Removed by Filter: X}} là số dòng **đã đọc rồi bị vứt** ⇒ X rất lớn nghĩa là "đọc gần cả bảng để trả về vài chục nghìn dòng".

### Hiểu nhanh
EXPLAIN giống **lộ trình Google Maps** mà DB định đi trước khi chạy: đi đường nào (index hay quét bảng), dự kiến mất bao lâu. {{EXPLAIN ANALYZE}} là **đi thật** rồi ghi lại hành trình thực tế, nên bạn so được "dự kiến 20 phút" với "thực tế 2 tiếng". Seq Scan giống đọc cả cuốn sách từ trang 1 để tìm một câu; Index Scan giống tra mục lục rồi lật tới từng trang; Index Only Scan giống câu trả lời **nằm ngay trong mục lục**, không cần lật sách. Đọc cả cuốn sách không phải lúc nào cũng dở: nếu bạn cần một nửa số trang thì đọc liền một mạch còn nhanh hơn lật qua lật lại.

### Thuật ngữ
- **Plan node**: một bước xử lý trong kế hoạch (scan, join, sort…); node con chạy trước và đẩy dòng lên node cha.
- **Cost**: đơn vị chi phí ước lượng tương đối của planner, không phải mili-giây.
- **Heap**: vùng lưu dữ liệu thật của bảng trong PostgreSQL, tách khỏi index.
- **Selectivity**: tỉ lệ dòng thoả điều kiện; càng nhỏ thì index càng có lợi.
- **Buffers shared hit / read**: số trang 8 KB tìm thấy trong shared buffers / phải xin từ hệ điều hành (có thể từ page cache của OS hoặc từ đĩa).
- **Visibility map**: bản đồ đánh dấu trang heap nào "mọi dòng đều đã visible với mọi transaction", do VACUUM cập nhật.
- **Heap Fetches**: số lần Index Only Scan vẫn phải đọc heap để kiểm tra visibility.
- **random_page_cost**: tham số cho planner biết đọc ngẫu nhiên đắt hơn đọc tuần tự bao nhiêu lần.

### Cơ chế từng bước khi đọc plan
1. **Đọc từ node gốc (dòng trên cùng)**: actual time của nó là tổng thời gian query. Vì sao: biết ngay query chậm thật hay không.
2. **Tìm node con tốn nhiều thời gian nhất** (nhớ nhân với {{loops}}). Vì sao: tối ưu chỗ khác là phí công.
3. **So rows ước tính với actual rows**: lệch 10 lần trở lên nghĩa là thống kê sai ⇒ planner chọn sai chiến lược. Vì sao quan trọng: mọi quyết định của planner dựa trên ước tính này.
4. **Nhìn Rows Removed by Filter và Buffers**: biết đọc thừa bao nhiêu, I/O thật bao nhiêu.
5. **Đề xuất sửa và đo lại** cùng điều kiện (cache nóng/lạnh như nhau).

~~~text
Seq Scan  : đọc 319.000 trang → giữ 20.000 dòng, bỏ 19.980.000   (15,2 s)
Index Scan: seek index (~4 trang) → 20.000 lần nhảy vào heap       (~0,2 s nếu dữ liệu nằm gần nhau)
Index Only: seek index → đọc lá index liên tiếp, Heap Fetches: 0   (~0,05 s)
Tỉ lệ dòng cần lấy:  0,1% → index thắng | 30% → seq scan thường thắng
~~~

### Đọc một plan cụ thể
~~~sql
Seq Scan on orders (cost=0.00..486320.00 rows=19980000 width=64)
                (actual time=0.42..15230.8 rows=20000 loops=1)
  Filter: ((status = 'PAID'::text) AND (created_at >= '2026-01-01'::date))
  Rows Removed by Filter: 19980000
  Buffers: shared hit=121000 read=198000
~~~
| Dòng trong plan | Ý nghĩa |
|---|---|
| {{cost=0.00..486320 rows=19980000}} | chi phí ước lượng và **số dòng ước tính** |
| {{actual time=.. rows=20000 loops=1}} | thời gian thật (ms) và **số dòng thực** |
| {{loops=1}} | node này chạy bao nhiêu lần; nested loop con có {{loops}} lớn thì actual {{rows}} chỉ là trung bình mỗi vòng ⇒ tổng = {{rows}} × {{loops}} |
| {{Rows Removed by Filter}} | số dòng bị đọc rồi bỏ đi – chỉ hiện ở node có Filter (Seq Scan / Index Scan / Bitmap Heap Scan) |
| {{Buffers: shared hit / read}} | trang có sẵn trong shared buffers / phải đọc qua OS (page cache hoặc đĩa) – thước đo I/O thật |

Ở ví dụ trên planner **ước khoảng 20 triệu dòng trả về nhưng thực tế chỉ 20.000** ⇒ selectivity thật chỉ ~0,1% ⇒ index đúng cột có lý do tồn tại. Nhưng kết luận cuối cùng vẫn phải lấy từ {{actual time}} và {{Buffers}} trước/sau, không phải từ cái tên node.

### Index Scan và Index Only Scan khác nhau thế nào
- **Index Scan**: seek trong B-tree theo điều kiện, mỗi dòng phù hợp lại đọc một bản ghi ở **heap** (I/O ngẫu nhiên) ⇒ hợp khi trả về ít dòng trên bảng rộng.
- **Index Only Scan**: mọi cột query cần đều nằm trong index (dùng {{INCLUDE}} hoặc đặt đúng thứ tự) ⇒ bỏ qua heap. Nhưng PostgreSQL vẫn phải kiểm tra dòng đã "visible" với snapshot hiện tại, bằng **visibility map**: trang heap nào bị sửa sau lần VACUUM gần nhất (chưa được đánh dấu all-visible) thì phải đọc heap ⇒ cột {{Heap Fetches}} lớn hơn 0, khi đó index-only chỉ là "nửa mùa". Bảng ghi nhiều cần autovacuum chạy đủ thường xuyên thì Index Only Scan mới phát huy.
- Chi phí: với random read PostgreSQL coi nặng gấp ~4 lần read tuần tự ({{random_page_cost}} mặc định 4) ⇒ seek + random đọc có thể đắt hơn một lần quét liên tục.

### Khi nào Seq Scan là lựa chọn đúng
1. Query cần phần lớn dòng bảng (planner ước > vài % tổng): đọc liên tục rẻ hơn tìm ngẫu nhiên.
2. Bảng nhỏ (vài MB): chi phí quản lý index không bù lại.
3. Index không chứa đủ cột cần ⇒ vẫn phải chạm heap, đôi khi seq scan nhanh hơn.
4. {{Buffers}} cho thấy phần lớn là {{hit}} (đã nằm trong RAM) ⇒ seq scan chỉ tốn CPU, không tốn đĩa.

### Cách kiểm chứng
- So **node gốc** (tổng thời gian) và {{Buffers}} trước/sau khi thêm index; đừng tối ưu theo cảm giác.
- {{Rows Removed by Filter}} khổng lồ ⇒ cân nhắc đưa cột lọc vào index hoặc index bao phủ để loại sớm ngay từ index.
- Node con có {{loops}} lớn ⇒ thiếu index cho vế trong của nested loop.

### Lỗi hay gặp
1. **EXPLAIN ANALYZE câu ghi trên production**. Triệu chứng: {{EXPLAIN ANALYZE}} trên câu {{UPDATE}}/{{DELETE}} là **thực thi thật** ⇒ dữ liệu bị sửa thật. Cách tránh: luôn bọc {{BEGIN}} rồi {{ROLLBACK}}.
2. **Đo trên staging rồi kết luận cho production**. Triệu chứng: plan trên staging khác production (thống kê, phân bố dữ liệu), index "chạy tốt" ở staging nhưng production vẫn chậm. Cách tránh: luôn đo lại trên dữ liệu thật hoặc bản sao có kích thước tương đương; dùng {{auto_explain}} để bắt plan thật.
3. **Thêm index vì ghét Seq Scan**. Triệu chứng: thấy chữ {{Seq Scan}} chưa phải lỗi; thêm index chỉ vì "tôi không thích seq scan" là cách làm chậm ghi vô ích, mà planner vẫn chọn seq scan. Cách tránh: xem selectivity và thời gian thật trước.
4. **Thống kê cũ**. Triệu chứng: rows ước tính lệch hàng trăm lần so với actual sau một đợt import lớn. Cách tránh: chạy {{ANALYZE orders}} sau khi nạp dữ liệu lớn, kiểm tra autovacuum/autoanalyze.

### Trả lời miệng 1 phút
"EXPLAIN cho tôi cây kế hoạch của planner, còn EXPLAIN ANALYZE BUFFERS chạy thật và ghi thời gian, số dòng thực và số trang đọc. Tôi đọc từ node gốc để biết tổng thời gian, tìm node tốn nhất nhân với loops, rồi so rows ước tính với thực tế. Ở plan này, Seq Scan đọc hai mươi triệu dòng để giữ hai mươi nghìn, Rows Removed by Filter rất lớn, tức selectivity chỉ khoảng 0,1 phần trăm, nên một index trên cột lọc là hợp lý. Seq Scan vẫn đúng khi cần phần lớn bảng, bảng nhỏ, hoặc dữ liệu đã nằm trong RAM, vì đọc tuần tự rẻ hơn nhiều lần đọc ngẫu nhiên. Index Scan seek index rồi vào heap lấy dòng, Index Only Scan lấy đủ cột từ index và chỉ chạm heap khi visibility map chưa xác nhận trang. Tôi luôn đo trước và sau trên dữ liệu thật."

### Ví dụ đời thực
Triệu chứng: API tìm đơn hàng theo trạng thái (PostgreSQL 15, bảng {{orders}} 22 triệu dòng) bị timeout ngẫu nhiên lúc cao điểm: p95 tăng từ 400 ms lên 28 giây, 12% request lỗi 504. Slow query log ghi {{Seq Scan on orders}} kèm {{Rows Removed by Filter: 21950000}}, {{Buffers: shared hit=85000 read=134000}}.
Điều tra: chạy {{EXPLAIN (ANALYZE, BUFFERS)}} trên production với parameter thực tế {{status = 'PAID' AND created_at >= '2026-03-01'}} cho thấy planner ước lượng 11,2 triệu dòng (selectivity 51%) nhưng actual chỉ 18.500 dòng (0,08%). Cột {{status}} có 8 giá trị, {{PAID}} chiếm 65% (là most common value), nhưng planner dùng histogram cho {{created_at}} nhân độc lập với {{status}} nên chọn Seq Scan. Index hiện có là {{(created_at)}} đơn lẻ.
Nguyên nhân gốc: (1) planner nhân selectivity độc lập giữa {{status}} (phổ biến) và {{created_at}} (khoảng) ⇒ ước lượng sai 600 lần, (2) thiếu composite index {{(status, created_at)}} cho phép seek chính xác.
Cách xử lý: tạo index {{CREATE INDEX CONCURRENTLY idx_ord_status_created ON orders (status, created_at) WHERE status IN ('PAID','SHIPPED')}} (partial index chỉ cho trạng thái hot), chạy {{ANALYZE orders}}. Kết quả: plan chuyển sang Index Scan, p95 API giảm 28s → 45 ms, Rows Removed by Filter = 0, CPU DB giờ cao điểm giảm 78% → 22%.

### Trả lời mẫu khi phỏng vấn
"EXPLAIN cho tôi cây kế hoạch của planner, còn EXPLAIN ANALYZE BUFFERS chạy thật và ghi thời gian, số dòng thực và số trang đọc. Tôi đọc từ node gốc để biết tổng thời gian, tìm node tốn nhất nhân với loops, rồi so rows ước tính với thực tế. Ở plan này, Seq Scan đọc hai mươi triệu dòng để giữ hai mươi nghìn, Rows Removed by Filter rất lớn, tức selectivity chỉ khoảng 0,1 phần trăm, nên một index trên cột lọc là hợp lý. Seq Scan vẫn đúng khi cần phần lớn bảng, bảng nhỏ, hoặc dữ liệu đã nằm trong RAM, vì đọc tuần tự rẻ hơn nhiều lần đọc ngẫu nhiên. Index Scan seek index rồi vào heap lấy dòng, Index Only Scan lấy đủ cột từ index và chỉ chạm heap khi visibility map chưa xác nhận trang. Tôi luôn đo trước và sau trên dữ liệu thật."
> Senior tip: quy tắc đọc plan của tôi: nhìn node gốc trước (tổng thời gian), tìm node con tốn nhất, rồi so rows ước tính với rows thực tế. Chữ "Seq Scan" không phải lỗi; lỗi thật là "Rows Removed by Filter: 19980000" cộng thời gian 15 giây trong khi ứng dụng chỉ cần 20.000 dòng.
`,
  follow: [
    'Vì sao index-only scan vẫn có thể phải đọc heap ({{Heap Fetches}} > 0)?',
    'Khi nào bạn quyết định **không** thêm index dù plan vẫn là {{Seq Scan}}?'
  ],
  tags: ['EXPLAIN', 'Seq Scan', 'Index Only Scan', 'execution plan', 'visibility map', 'core'],
},
{
  id: 'sql-016',
  topic: 'sql',
  level: 'mid',
  q: 'Hai bảng {{staging_order_a}} và {{staging_order_b}} cùng khoá {{order_id}} cần tách 4 nhóm: khớp, chỉ ở A, chỉ ở B, và lệch số tiền. Bạn viết query thế nào, và vì sao {{FULL OUTER JOIN}} tiện hơn hai lần anti-join?',
  a: `**Tóm tắt:** {{FULL OUTER JOIN}} hai bảng theo khóa, {{COALESCE}} hai khóa lại (dòng thiếu một phía thì khóa bên kia là NULL) rồi phân loại bằng {{CASE}} – cả **4 nhóm ra trong một lần quét**. Hai lần anti-join chỉ cho hai nhóm "thiếu", muốn so giá trị lại phải join thêm lần nữa.

### Hiểu nhanh
Giống việc đối chiếu sổ tiền mặt của bạn với sao kê ngân hàng cuối tháng. Bạn đặt hai tờ cạnh nhau và dò theo mã giao dịch: có ở cả hai và số tiền giống nhau (khớp), chỉ có trong sổ của bạn (ngân hàng chưa ghi), chỉ có trong sao kê (bạn quên ghi), có ở cả hai nhưng số tiền khác (lệch). {{FULL OUTER JOIN}} chính là việc "đặt hai tờ cạnh nhau và giữ mọi dòng của cả hai bên": bên nào thiếu thì ô bên đó để trống (NULL). Nhìn vào ô trống và so số tiền là xếp được mỗi dòng vào đúng một trong 4 nhóm.

### Thuật ngữ
- **Đối soát (reconciliation)**: so hai nguồn dữ liệu để tìm chênh lệch.
- **FULL OUTER JOIN**: phép nối giữ mọi dòng của cả hai bảng, điền NULL cho phía không khớp.
- **Anti-join**: lấy dòng bên này **không có** dòng khớp bên kia ({{NOT EXISTS}}).
- **EXCEPT / INTERSECT**: phép trừ / giao hai tập kết quả, so cả dòng và tự loại bản trùng.
- **IS DISTINCT FROM**: phép so sánh coi hai NULL là bằng nhau, NULL với giá trị là khác.
- **COALESCE**: trả giá trị khác NULL đầu tiên, dùng để lấy khóa của phía có dữ liệu.
- **Hash join**: dựng bảng băm từ một bảng rồi dò bằng bảng còn lại.
- **Minor units**: lưu tiền bằng số nguyên của đơn vị nhỏ nhất (đồng, cent) để tránh sai số.

### Cơ chế từng bước
1. **Nối hai bảng theo order_id, giữ mọi dòng hai phía**. Vì sao FULL: LEFT JOIN làm mất nhóm "chỉ B", RIGHT JOIN làm mất nhóm "chỉ A".
2. **Lấy khóa chung** bằng {{COALESCE(a.order_id, b.order_id)}}. Vì sao: dòng chỉ có ở B thì {{a.order_id}} là NULL.
3. **Phân loại theo thứ tự CASE**: thiếu A trước, thiếu B sau, rồi mới so tiền. Vì sao thứ tự này: khi một phía là NULL, phép so tiền không có nghĩa.
4. **So tiền bằng IS DISTINCT FROM**. Vì sao không dùng {{<>}}: {{100 <> NULL}} là UNKNOWN nên dòng lệch "có tiền vs không có tiền" sẽ bị xếp nhầm vào MATCHED.

~~~text
A: 1→100, 2→200, 3→300          B: 2→200, 3→350, 4→400
order | amount_a | amount_b | status
1     | 100      | NULL     | ONLY_A
2     | 200      | 200      | MATCHED
3     | 300      | 350      | MISMATCH
4     | NULL     | 400      | ONLY_B
~~~

### Query
~~~sql
SELECT COALESCE(a.order_id, b.order_id) AS order_id,
       CASE
         WHEN a.order_id IS NULL THEN 'ONLY_B'
         WHEN b.order_id IS NULL THEN 'ONLY_A'
         WHEN a.amount IS DISTINCT FROM b.amount THEN 'MISMATCH'
         ELSE 'MATCHED'
       END AS status,
       a.amount AS amount_a,
       b.amount AS amount_b
FROM staging_order_a a
FULL OUTER JOIN staging_order_b b
  ON b.order_id = a.order_id;
~~~
- {{FULL OUTER JOIN}} = {{LEFT JOIN}} (giữ hết dòng A kể cả không khớp) **ghép** {{RIGHT JOIN}} (giữ hết dòng B).
- {{IS DISTINCT FROM}} là so sánh không quan tâm NULL: {{NULL}} với {{NULL}} là **bằng**, {{100}} với {{NULL}} là **khác**. MySQL có toán tử {{a <=> b}} với nghĩa ngược lại ({{IS NOT DISTINCT FROM}}), nên dùng {{NOT (a <=> b)}} cho nghĩa {{IS DISTINCT FROM}}; DB nào không có thì viết bằng {{CASE WHEN a IS NULL AND b IS NULL THEN false WHEN a IS NULL OR b IS NULL THEN true ELSE a <> b END}}.
- Đếm 4 nhóm bằng CTE rồi {{GROUP BY status}}:
~~~sql
WITH diff AS ( /* query đối soát ở trên */ )
SELECT status, COUNT(*) AS orders FROM diff GROUP BY status ORDER BY orders DESC;
~~~

### So với anti-join và EXCEPT
| Cách | Trả được gì | Hạn chế |
|---|---|---|
| {{NOT EXISTS}} hai chiều | nhóm chỉ A, nhóm chỉ B | quét hai lần, không so được giá trị từng cột |
| {{FULL OUTER JOIN}} | cả 4 nhóm, kèm giá trị cả hai phía | phải chắc khóa bên trong là duy nhất |
| {{EXCEPT}} / {{INTERSECT}} | danh sách khóa thiếu / phần chung | không mang cột bên kia sang so sánh |

{{EXCEPT}} tiện khi chỉ cần **danh sách ID** (EXCEPT tự loại bản sao):
~~~sql
SELECT order_id FROM staging_order_a
EXCEPT
SELECT order_id FROM staging_order_b;   -- chỉ có ở A
~~~
Oracle dùng {{MINUS}} (từ 21c có thêm {{EXCEPT}}); MySQL hỗ trợ {{EXCEPT}}/{{INTERSECT}} từ 8.0.31.

**MySQL không có FULL OUTER JOIN**: giả lập bằng {{LEFT JOIN}} (A với B) {{UNION ALL}} phần "chỉ B" lấy bằng {{RIGHT JOIN … WHERE a.order_id IS NULL}} (hoặc anti-join NOT EXISTS). Dùng UNION ALL kèm điều kiện loại phần chung chứ không dùng UNION, vì UNION sẽ gộp mất những dòng trùng hợp lệ và tốn thêm sort.

### Hiệu năng
- Hash join **không cần index**: PostgreSQL thường chọn {{Hash Full Join}} – quét bảng nhỏ hơn để xây hash table trong {{work_mem}}, quét bảng còn lại để probe, rồi trả thêm các dòng chưa khớp của cả hai phía. Bảng nhỏ vượt {{work_mem}} thì hash chia batch và ghi tạm ra đĩa. Nếu cả hai đã có index/sort theo {{order_id}} thì planner có thể chọn {{Merge Full Join}}. Thứ thật sự cần là **unique constraint** trên {{order_id}} ở mỗi nguồn để không nhân bản dòng.
- Staging hàng triệu dòng: nên đếm theo nhóm trước, hoặc so **tổng theo ngày** ({{SUM(amount)}} {{GROUP BY}} ngày) để phát hiện lệch rồi mới đối soát chi tiết.
- Thu hẹp khoảng ngày trước khi join để giảm quét; chỉ đọc thì thêm {{WHERE}} ở hai vế.

### Lỗi hay gặp
1. **Khóa bị lặp trong staging**. Triệu chứng: {{order_id}} bị import lặp trong staging ⇒ join **nhân đôi** dòng, báo "mismatch" ảo, tổng tiền gấp đôi. Cách tránh: dedupe hoặc tạo unique index trước; kiểm tra {{GROUP BY order_id HAVING COUNT(*) > 1}} ở mỗi nguồn.
2. **Kiểu dữ liệu hai bên lệch** ({{BIGINT}} vs {{VARCHAR}}). Triệu chứng: không dòng nào khớp, hoặc '00123' không khớp 123. Cách tránh: chuẩn hoá khi nạp staging; nếu phải {{CAST}} cùng kiểu thì nhớ ép kiểu có thể làm mất index của vế kia.
3. **So tiền bằng số thực**. Triệu chứng: hàng nghìn dòng MISMATCH lệch 0.0000001. Cách tránh: dùng {{NUMERIC}} hoặc số nguyên minor units, không dùng {{double}} – phép tính dấu phẩy động sẽ sinh lệch ảo.
4. **So chuỗi** mà bỏ qua collation và khoảng trắng cuối chuỗi. Triệu chứng: mã "ABC " không khớp "ABC". Cách tránh: {{TRIM}} khi source là hệ legacy, thống nhất collation/hoa thường.

### Trả lời miệng 1 phút
"Bài đối soát tôi luôn chia 4 nhóm: khớp, chỉ có ở A, chỉ có ở B và có cả hai nhưng lệch tiền. Tôi dùng FULL OUTER JOIN theo order_id để giữ mọi dòng của cả hai phía, lấy khóa bằng COALESCE, rồi CASE: phía A NULL là chỉ B, phía B NULL là chỉ A, còn lại so tiền bằng IS DISTINCT FROM để NULL không làm sai phép so sánh. Cách này cho cả 4 nhóm kèm số tiền hai bên trong một lần quét, thường là một hash join, trong khi hai lần anti-join chỉ cho hai nhóm thiếu. EXCEPT hợp khi tôi chỉ cần danh sách ID. Trên MySQL không có FULL JOIN thì tôi ghép LEFT JOIN với phần chỉ có ở B. Điều đầu tiên tôi kiểm tra luôn là khóa có unique không, vì import lặp sẽ làm báo cáo đầy mismatch ảo."

### Ví dụ đời thực
Triệu chứng: hệ thống đối soát đơn hàng hàng ngày (PostgreSQL 14, {{staging_order_a}} 2,8 triệu dòng, {{staging_order_b}} 2,75 triệu dòng) báo 18.400 đơn MISMATCH (lệch tiền) và 3.200 đơn ONLY_B – tổng chênh lệch 2,6 tỷ VND. Đội vận hành mất 4 tiếng đối soát thủ công mỗi ngày. Query đối soát dùng FULL OUTER JOIN chạy 6,8 giây.
Điều tra: chạy {{SELECT order_id, COUNT(*) FROM staging_order_a GROUP BY order_id HAVING COUNT(*) > 1}} phát hiện 420 {{order_id}} trùng trong A (do job import retry), tương tự 310 trong B. Mỗi {{order_id}} trùng nhân đôi dòng khi join, tạo ra MISMATCH ảo. Thêm điều kiện lọc: chỉ so khớp đơn có {{created_at}} trong ngày hôm qua, nhưng staging A có cột {{order_date DATE}}, B có {{created_at TIMESTAMPTZ}} – so sánh ngày mất 12% đơn do lệch múi giờ (B lưu UTC, A lưu giờ VN).
Nguyên nhân gốc: (1) thiếu unique constraint trên {{order_id}} trong staging, (2) kiểu dữ liệu ngày không thống nhất giữa hai nguồn, (3) không dedupe trước khi join.
Cách xử lý: thêm {{CREATE UNIQUE INDEX ON staging_order_a (order_id)}} và B (bắt lỗi insert trùng ngay tại nguồn), chuẩn hoá cột ngày sang UTC {{DATE(created_at AT TIME ZONE 'UTC')}} ở cả hai bên trước khi load staging, thêm CTE dedupe {{ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY created_at DESC) = 1}}. Kết quả: MISMATCH giảm 18.400 → 127 (chỉ còn lệch thật do hoàn tiền), ONLY_B giảm 3.200 → 0, thời gian query 6,8s → 1,4s, đội vận hành đối soát tự động 100%, giảm 4 tiếng/ngày thủ công.

### Trả lời mẫu khi phỏng vấn
"Bài đối soát tôi luôn chia 4 nhóm: khớp, chỉ có ở A, chỉ có ở B và có cả hai nhưng lệch tiền. Tôi dùng FULL OUTER JOIN theo order_id để giữ mọi dòng của cả hai phía, lấy khóa bằng COALESCE, rồi CASE: phía A NULL là chỉ B, phía B NULL là chỉ A, còn lại so tiền bằng IS DISTINCT FROM để NULL không làm sai phép so sánh. Cách này cho cả 4 nhóm kèm số tiền hai bên trong một lần quét, thường là một hash join, trong khi hai lần anti-join chỉ cho hai nhóm thiếu. EXCEPT hợp khi tôi chỉ cần danh sách ID. Trên MySQL không có FULL JOIN thì tôi ghép LEFT JOIN với phần chỉ có ở B. Điều đầu tiên tôi kiểm tra luôn là khóa có unique không, vì import lặp sẽ làm báo cáo đầy mismatch ảo."
> Senior tip: khi được hỏi "đối soát hai nguồn thế nào", tôi nói luôn "tôi tách 4 nhóm: khớp, thiếu trái, thiếu phải, lệch giá trị" rồi mới viết SQL – interviewer thấy bạn nghĩ bằng **kết quả nghiệp vụ** trước, cú pháp sau. Tôi còn hỏi ngược lại: "khóa có unique không, nguồn có import lặp không?" – đó là câu quyết định báo cáo đối soát có đúng không.`,
  follow: [
    '{{FULL OUTER JOIN}} được thực thi thế nào (hash join) trên dữ liệu lớn?',
    'Nếu staging có hàng trăm triệu dòng, bạn đối soát theo lô ra sao?'
  ],
  tags: ['FULL OUTER JOIN', 'anti-join', 'EXCEPT', 'data reconciliation', 'IS DISTINCT FROM'],
},
{
  id: 'sql-017',
  topic: 'sql',
  level: 'senior',
  q: 'Plan ghi {{rows=12000000}} nhưng actual chỉ 20000, ước sai gấp 600 lần dù đã {{ANALYZE}}. Planner PostgreSQL dùng thống kê nào trong {{pg_stats}}, vì sao vẫn lệch và bạn xử lý ra sao?',
  a: `**Tóm tắt:** Planner ước **selectivity** cho từng điều kiện WHERE từ thống kê do {{ANALYZE}} sinh ra ({{most_common_vals}}, {{histogram_bounds}}, {{n_distinct}}, {{null_frac}}, {{correlation}} trong {{pg_stats}}), **nhân các tỉ lệ lại** rồi nhân với {{reltuples}} của bảng. Lệch lớn thường do cột **tương quan** (mất giả định độc lập), phân phối **lệch mạnh** (giá trị cần tìm nằm ngoài top giá trị hay gặp), thống kê cũ giữa hai lần nạp dữ liệu, và **generic plan** với {{PreparedStatement}}.

### Hiểu nhanh
Planner giống một người lập kế hoạch giao hàng chỉ có **số liệu thống kê** chứ không nhìn thấy từng kiện hàng. Hỏi "bao nhiêu đơn ở Hà Nội **và** giao bằng xe máy?", anh ta lấy "30% đơn ở Hà Nội" nhân "10% đơn đi xe máy" = 3%, vì anh ta **giả định hai chuyện không liên quan nhau**. Nhưng thực tế ở Hà Nội 80% đơn đi xe máy, nên con số đúng là 24% – gấp 8 lần. Ước sai số lượng thì chọn sai phương tiện: tưởng ít hàng nên gọi xe máy (nested loop), ai ngờ hàng nhiều phải dùng xe tải (hash join). {{ANALYZE}} chỉ cập nhật số liệu thống kê; nó không dạy planner rằng hai cột có liên quan – việc đó là của {{CREATE STATISTICS}}.

### Thuật ngữ
- **Selectivity**: tỉ lệ dòng thoả một điều kiện (0 đến 1).
- **reltuples**: số dòng ước tính của bảng, lưu trong {{pg_class}}, cập nhật bởi ANALYZE/VACUUM.
- **MCV (most common values)**: danh sách các giá trị hay gặp nhất của cột kèm tần suất.
- **Histogram bounds**: các mốc chia phần giá trị còn lại (ngoài MCV) thành các khoảng có số dòng bằng nhau.
- **n_distinct / null_frac**: số giá trị khác nhau ước tính / tỉ lệ NULL của cột.
- **Extended statistics**: thống kê nhiều cột ({{CREATE STATISTICS}}) để mô tả quan hệ giữa các cột.
- **Generic plan / custom plan**: plan dùng chung cho mọi giá trị tham số / plan lập riêng cho giá trị cụ thể.
- **default_statistics_target**: số mục MCV và số khoảng histogram mà ANALYZE thu thập (mặc định 100).

### Mô hình ước lượng
~~~text
estimate = reltuples × sel(status='REFUNDED') × sel(refund_state='DONE')   (giả định độc lập)
         = 20.000.000 × 0,02 × 0,018 = 7.200
thực tế  = mọi dòng refund_state='DONE' đều là REFUNDED
         = 20.000.000 × 0,018 = 360.000                → lệch 50 lần
hậu quả  : planner nghĩ 7 nghìn dòng → chọn Nested Loop + Index Scan
           thực tế 360 nghìn dòng → 360 nghìn lần nhảy index ngẫu nhiên, chậm hơn hash join nhiều lần
~~~

### Planner tính thế nào
Với {{WHERE status = 'REFUNDED' AND refund_state = 'DONE'}} trên bảng {{reltuples}} = 20 triệu:
1. Điều kiện **bằng** ({{status = 'REFUNDED'}}): nếu giá trị nằm trong {{most_common_vals}} thì lấy đúng tần suất đã ghi (vd 2%). Nếu không nằm trong MCV thì planner **không** dùng histogram mà chia đều phần còn lại: (1 − tổng tần suất MCV − {{null_frac}}) / (số giá trị distinct còn lại).
2. Điều kiện **khoảng** (ví dụ {{amount > 1000000}}): tìm mốc trong {{histogram_bounds}} rồi nội suy tỉ lệ dòng nằm trong khoảng (cộng thêm phần MCV thoả điều kiện).
3. Nhân các tỉ lệ: {{20.000.000 x 0,02 x 0,018 = 7.200}} – giả định **hai cột độc lập**. Thực tế {{refund_state}} chỉ có giá trị ở đơn đã hoàn tiền, nên {{refund_state = 'DONE'}} đã **kéo theo** {{status = 'REFUNDED'}} ⇒ con số thật là 360.000, ước lượng **thấp hơn 50 lần**.
4. Nhân kết quả với {{reltuples}} để ra số dòng ước tính của node; số này đi tiếp lên các node join/aggregate phía trên. Vì sao sai số nguy hiểm: mỗi tầng join lại nhân thêm một lần ước lượng nên sai số **cộng dồn**.

### Tình huống lệch dù statistics mới
| Tình huống | Vì sao estimate sai | Cách xử lý |
|---|---|---|
| Hai cột **tương quan** ({{refund_state}} chỉ có ở đơn REFUNDED) | nhân độc lập ⇒ sai số tích luỹ | {{CREATE STATISTICS st_pair (dependencies, mcv) ON status, refund_state FROM sales;}} rồi {{ANALYZE sales;}} (xem lưu ý bên dưới về loại điều kiện) |
| Phân phối lệch: 99% dòng là giá trị phổ biến, giá trị cần tìm nằm ngoài top MCV | giá trị ngoài MCV bị ước bằng "phần còn lại chia đều" cho mọi giá trị hiếm, lệch xa giá trị thật | tăng {{default_statistics_target}} cho bảng hot rồi {{ANALYZE}} |
| Bulk load / đổi pattern giữa hai lần {{ANALYZE}} | thống kê mô tả quá khứ | {{ANALYZE}} sau ETL; kiểm tra {{pg_stats}} theo bảng con của partition |
| {{PreparedStatement}} thành **generic plan** | planner không biết giá trị tham số | {{SET plan_cache_mode = force_custom_plan;}} cho câu critical, hoặc viết lại bằng literal/JOIN |
| Điều kiện bọc hàm / ép kiểu ({{lower(email) = ...}}) | không có thống kê cho biểu thức đó | viết lại query SARGable, hoặc tạo index biểu thức riêng cho {{lower(email)}} (ANALYZE sẽ thu thống kê cho biểu thức của index); PostgreSQL 14+ còn cho {{CREATE STATISTICS}} trên biểu thức |
| Join nhiều bảng | sai số **nhân dồn** qua từng bước | thống kê cho cột join, viết lại query gộp, đổi thứ tự join |

- Tăng {{default_statistics_target}} (100 → 500) cho bảng truy vấn đa dạng: histogram dày hơn nhưng {{ANALYZE}} lâu hơn và catalog to hơn – chỉ làm cho vài bảng nóng.
- {{CREATE STATISTICS st_pair (dependencies, ndistinct) ON status, refund_state FROM sales;}} (kinds ra mắt là {{dependencies}} và {{ndistinct}} từ PostgreSQL 10, {{mcv}} từ PostgreSQL 12) cho tổ hợp cột hay xuất hiện cùng nhau, rồi {{ANALYZE sales;}} để planner đọc lại.
- Lưu ý quan trọng: thống kê {{dependencies}} chỉ được planner dùng cho điều kiện **bằng** ({{=}}, và {{IN}} từ PostgreSQL 13); với điều kiện khoảng như {{status = 'PAID' AND amount > 1000000}} nó không giúp gì. Khi đó kind {{mcv}} (PostgreSQL 12+) có thể giúp nếu các tổ hợp giá trị lặp lại đủ nhiều; cột liên tục như số tiền thì hiệu quả hạn chế ⇒ cân nhắc cột phân loại (ví dụ {{amount_bucket}}), partial index cho tổ hợp hay dùng, hoặc viết lại query.
- Xem nhanh thống kê: {{SELECT attname, n_distinct, most_common_vals FROM pg_stats WHERE tablename = 'sales';}}

### Ước sai có nhất thiết dẫn đến plan sai?
Không hẳn. Cost cũng được tính trên chính ước lượng đó, nên planner vẫn chọn "plan tốt nhất **theo mô hình của nó**". Vấn đề là estimate lệch lớn ⇒ plan tốt với dữ liệu giả định, đến khi dữ liệu thật đổi thì sập. Chỉ xử lý khi đồng thời thấy: lệch mạnh ở node quan trọng **và** thời gian thực tế cao.

### Lỗi hay gặp
1. **Chạy ANALYZE giữa chừng bulk insert**. Triệu chứng: thống kê nửa vời, plan "nửa vời" theo; query sáng hôm sau ETL chậm bất thường. Cách tránh: ANALYZE ngay **sau** khi nạp xong, ngay trong job ETL.
2. **Tăng statistics target cho toàn bộ database**. Triệu chứng: catalog phình, ANALYZE lâu, planning time tăng không đáng có. Cách tránh: chỉ tăng cho cột nóng: {{ALTER TABLE sales ALTER COLUMN status SET STATISTICS 500;}}.
3. **Coi ANALYZE là thuốc chữa mọi lệch estimate**. Triệu chứng: chạy ANALYZE xong vẫn lệch y nguyên. Cách tránh: nhìn vào nguyên nhân (cột tương quan, giá trị hiếm, generic plan, biểu thức) theo bảng trên.
4. **Quên rằng plan đổi theo hạ tầng**. Triệu chứng: sau khi đổi index hay thêm trigger, plan có thể đổi dù câu SQL không đổi. Cách tránh: luôn đo lại sau mỗi thay đổi hạ tầng; bật {{auto_explain}} cho query chậm.

### Trả lời miệng 1 phút
"Planner ước số dòng bằng thống kê do ANALYZE thu vào pg_stats: danh sách giá trị phổ biến, histogram, n_distinct, tỉ lệ NULL. Với mỗi điều kiện nó tính một selectivity, rồi nhân các selectivity lại với số dòng của bảng, tức là giả định các cột độc lập. Vì vậy dù thống kê mới, estimate vẫn lệch khi cột tương quan, khi giá trị cần tìm hiếm và nằm ngoài danh sách phổ biến, khi điều kiện bọc hàm, khi prepared statement chuyển sang generic plan, hoặc qua nhiều tầng join. Tôi xử lý bằng CREATE STATISTICS cho cặp cột liên quan, tăng statistics target cho đúng cột nóng, viết lại điều kiện cho SARGable, và ép custom plan cho câu quan trọng. Tôi chỉ can thiệp khi lệch lớn nằm ở node tốn thời gian thật."

### Ví dụ đời thực
Triệu chứng: API tìm đơn chờ thu tiền (PostgreSQL 15, bảng {{orders}} 35 triệu dòng) chậm dần lúc cao điểm: p95 từ 120 ms lên 28 giây. Query: {{WHERE status = 'PENDING' AND payment_method = 'COD' AND created_at >= NOW() - INTERVAL '7 days'}} rồi JOIN sang {{order_items}}. {{EXPLAIN (ANALYZE, BUFFERS)}} cho thấy planner ước lượng khoảng 600 dòng nên chọn Nested Loop với Index Scan lặp lại trên {{order_items}}, nhưng actual là 360.000 dòng (lệch 600 lần), vòng lặp chạy 360.000 lần.
Điều tra: {{pg_stats}} cho thấy tần suất từng cột đúng: {{PENDING}} 0,8%, {{COD}} 35%. Planner nhân các điều kiện như thể độc lập: 35M × 0,8% × 35% × tỉ lệ 7 ngày gần nhất, rồi còn bị kéo thấp thêm vì thống kê {{created_at}} đã cũ (ANALYZE chạy từ hôm trước, chưa biết dữ liệu mới nhất). Thực tế các điều kiện **tương quan mạnh**: đơn PENDING hầu hết là đơn mới, và gần như đều là COD chờ thu tiền, nên lọc thêm COD và 7 ngày không loại bớt bao nhiêu.
Nguyên nhân gốc: (1) planner giả định các cột độc lập, (2) thống kê cột thời gian bị cũ trên bảng tăng nhanh.
Cách xử lý: {{CREATE STATISTICS st_ord_status_pm (dependencies, mcv) ON status, payment_method FROM orders;}} rồi {{ANALYZE orders;}}, giảm {{autovacuum_analyze_scale_factor}} riêng cho bảng để ANALYZE chạy thường xuyên hơn. Kết quả: estimate sát actual, plan chuyển sang Hash Join, p95 28 giây về 85 ms.

### Trả lời mẫu khi phỏng vấn
"Planner ước số dòng bằng thống kê do ANALYZE thu vào pg_stats: danh sách giá trị phổ biến, histogram, n_distinct, tỉ lệ NULL. Với mỗi điều kiện nó tính một selectivity, rồi nhân các selectivity lại với số dòng của bảng, tức là giả định các cột độc lập. Vì vậy dù thống kê mới, estimate vẫn lệch khi cột tương quan, khi giá trị cần tìm hiếm và nằm ngoài danh sách phổ biến, khi điều kiện bọc hàm, khi prepared statement chuyển sang generic plan, hoặc qua nhiều tầng join. Tôi xử lý bằng CREATE STATISTICS cho cặp cột liên quan, tăng statistics target cho đúng cột nóng, viết lại điều kiện cho SARGable, và ép custom plan cho câu quan trọng. Tôi chỉ can thiệp khi lệch lớn nằm ở node tốn thời gian thật."
> Senior tip: tôi chẩn đoán theo thứ tự: (1) so {{rows}} ước với {{actual}} ở node gốc; (2) mở {{pg_stats}} của các cột trong WHERE – có MCV không, {{n_distinct}} bao nhiêu, tương quan ra sao; (3) thử {{CREATE STATISTICS}} cho cặp cột hay đi kèm rồi {{ANALYZE}}. Khoảng 70% ca lệch estimate lớn tôi gặp là do cột tương quan hoặc giá trị hiếm, chứ không phải do "statistics cũ".`,
  follow: [
    '{{CREATE STATISTICS}} thay đổi plan của planner như thế nào sau {{ANALYZE}}?',
    'Generic plan và custom plan khác nhau ra sao và chỉnh bằng tham số nào?'
  ],
  tags: ['EXPLAIN', 'statistics', 'estimate', 'pg_stats', 'ANALYZE', 'query optimization'],
},
{
  id: 'sql-018',
  topic: 'sql',
  level: 'senior',
  q: 'Bảng {{message(id, thread_id, recipient_id, is_read, created_at, preview)}} hàng trăm triệu dòng với hai query hot: inbox của một user chỉ lấy tin **chưa đọc**, và báo cáo theo thread chỉ cần {{thread_id}} + {{created_at}}. Bạn thiết kế index nào, {{partial index}} và {{covering index (INCLUDE)}} hoạt động thế nào, vì sao query bind parameter không dùng được partial index, và kiểm chứng ra sao?',
  a: `**Tóm tắt:** Query (1) chỉ chạm khoảng 1% dòng tin chưa đọc ⇒ **partial index** (index chỉ chứa dòng thoả {{WHERE is_read = false}}) vừa nhỏ vừa đúng mục đích. Query (2) chỉ cần hai cột ⇒ **covering index** với {{INCLUDE (created_at)}} để chạy {{Index Only Scan}}, không cần chạm bảng.

### Hiểu nhanh
Partial index giống **cuốn sổ riêng chỉ ghi thư chưa đọc** của bưu điện: thay vì lật sổ tổng hàng trăm triệu lá thư, nhân viên mở sổ nhỏ này và tìm theo tên người nhận. Thư nào đã đọc thì tự động bị gạch khỏi sổ nhỏ, nên sổ luôn mỏng. Covering index giống **mục lục sách có ghi kèm luôn ngày xuất bản** cạnh mỗi chương: nếu bạn chỉ cần chương và ngày thì đọc mục lục là đủ, không phải lật vào từng trang. Cái bẫy: sổ nhỏ chỉ dùng được khi câu hỏi nói rõ "thư **chưa đọc**"; nếu câu hỏi là "thư có trạng thái = (một giá trị sẽ cho sau)" thì nhân viên không dám dùng sổ nhỏ.

### Thuật ngữ
- **Partial index**: index chỉ chứa các dòng thoả một điều kiện WHERE khai báo khi tạo index.
- **Predicate (của index)**: điều kiện WHERE gắn với partial index.
- **Covering index / INCLUDE**: index chứa thêm cột "hành khách" ở lá để trả lời query mà không đọc bảng; cột INCLUDE không tham gia sắp xếp.
- **Index Only Scan**: quét chỉ đọc index, không đọc heap (trừ khi visibility map chưa xác nhận trang).
- **Bind parameter ($1, ?)**: giá trị truyền vào sau khi câu SQL đã được chuẩn bị (prepared).
- **Generic plan**: plan lập một lần cho mọi giá trị tham số, nên planner không biết giá trị cụ thể.
- **CREATE INDEX CONCURRENTLY**: tạo index mà không chặn ghi, đổi lại chạy lâu hơn và có thể để lại index INVALID nếu lỗi.
- **pg_stat_user_indexes**: view thống kê số lần mỗi index được dùng ({{idx_scan}}).

### Cơ chế từng bước
1. **Lúc ghi**: mỗi INSERT/UPDATE, PostgreSQL đánh giá predicate {{is_read = false}}; dòng thoả thì thêm entry vào {{idx_msg_unread}}, không thoả thì bỏ qua. Vì sao rẻ: phần lớn tin đã đọc không tốn công ghi vào index này.
2. **Lúc lập plan**: planner kiểm tra WHERE của query có **bao hàm** (implies) predicate của index không. Vì sao bắt buộc: dùng index thiếu dòng cho một query cần cả dòng ngoài predicate sẽ trả kết quả **sai**.
3. **Lúc chạy inbox**: seek theo {{recipient_id}}, các entry đã sắp theo {{created_at DESC}} nên lấy 50 tin mới nhất là dừng.
4. **Với covering index**: lá index đã có {{created_at}}, planner chọn Index Only Scan; với trang heap chưa all-visible thì vẫn phải đọc heap để kiểm tra.

~~~text
Bảng message: 300 triệu dòng, 1% chưa đọc
index full (recipient_id, created_at)        ~ 9 GB
partial ... WHERE is_read = false            ~ 90 MB  → nằm gọn trong RAM
query: WHERE recipient_id=$1 AND is_read=false  → dùng partial index ✔
query: WHERE recipient_id=$1 AND is_read=$2     → generic plan: bỏ qua ✘
~~~

### Index đề xuất
~~~sql
-- (1) inbox chưa đọc của một user
CREATE INDEX CONCURRENTLY idx_msg_unread
  ON message (recipient_id, created_at DESC)
  WHERE is_read = false;

-- (2) báo cáo theo thread, chỉ cần thread_id + created_at
CREATE INDEX CONCURRENTLY idx_msg_thread_cover
  ON message (thread_id) INCLUDE (created_at);
~~~

### Partial index hoạt động thế nào
- Index chỉ chứa những dòng thoả predicate. Mỗi {{INSERT}}/{{UPDATE}} đều được kiểm tra predicate: dòng mới có {{is_read = false}} được thêm vào index; khi tin được đánh dấu đã đọc, phiên bản dòng mới không còn thoả nên không được đưa vào index (entry cũ trỏ tới phiên bản chết sẽ bị {{VACUUM}} dọn). Nếu 98% tin đã đọc thì index chỉ chứa 2% số dòng, tức cỡ 1–2% dung lượng index full ⇒ tốn ít RAM, ít lần đọc trang, và ghi cũng rẻ hơn index full.
- Planner dùng được chỉ khi **WHERE của query bao hàm được predicate của index**:
  - {{WHERE recipient_id = $1 AND is_read = false}} → đúng, dùng được.
  - {{WHERE recipient_id = $1 AND is_read = $2}} với {{is_read = false}}: ở **generic plan** planner không biết giá trị của {{is_read}} ⇒ không chứng minh được ⇒ **bỏ qua index**; custom plan (vài lần chạy đầu với giá trị cụ thể) thì có thể dùng.
  - Thực tế: giữ predicate là **hằng số trong SQL** (viết {{is_read = false}} trực tiếp) dù phần còn lại vẫn bind tham số.
- {{is_read}} nằm trong predicate nên không cần làm cột khóa; cột khóa đầu tiên phải là {{recipient_id}} vì hầu hết query đều theo user.

### Covering index và Index Only Scan
- {{INCLUDE (created_at)}} đặt cột **phụ** vào lá index: không tham gia seek (không làm đổi bài toán chọn key) nhưng cho phép trả lời query hoàn toàn từ index.
- Điều kiện còn lại là **visibility map**: planner chỉ chắc không cần heap khi mọi trang liên quan đã được {{VACUUM}} đánh dấu visible ⇒ xem {{Heap Fetches}} trong plan.
- Không cover cột lớn như {{preview}} hay cột {{jsonb}} chứa JSON dài – index phình thì mọi {{INSERT}}/{{UPDATE}} trên bảng hot đều mang theo gánh nặng đó.

### Kiểm chứng
~~~sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT thread_id, created_at FROM message
WHERE thread_id = 42 ORDER BY created_at DESC LIMIT 50;
-- mong đợi: Index Only Scan using idx_msg_thread_cover ... Heap Fetches: 0
-- (phía trên còn node Sort, vì cột INCLUDE không được sắp xếp)
~~~
- Lưu ý: cột trong {{INCLUDE}} **không có thứ tự** trong index, nên {{ORDER BY created_at}} vẫn cần Sort. Nếu báo cáo luôn sắp xếp hoặc lọc khoảng theo {{created_at}} thì đặt nó làm **cột khóa**: {{ON message (thread_id, created_at DESC)}} – vừa cover vừa bỏ được Sort. INCLUDE hợp với cột chỉ cần **trả về**, không dùng để lọc/sắp xếp.
- Lượt dùng index: {{SELECT relname, idx_scan FROM pg_stat_user_indexes WHERE relname = 'message';}} – {{idx_scan}} đứng yên ở 0 kéo dài thì index đó nên bị drop.
- Trước/sau: so {{actual time}}, {{Buffers}} của query đọc **và** độ trễ ghi (INSERT/UPDATE) trên bảng ghi nhiều.

### Lỗi hay gặp
1. **Predicate của query không bao hàm predicate của index**. Triệu chứng: partial index bị bỏ qua khi WHERE của query là {{WHERE is_read = false OR recipient_id = $1}}, {{WHERE COALESCE(is_read, false) = false}}… planner không chứng minh được ⇒ đành quét full. Cách tránh: viết điều kiện y hệt predicate của index, dạng hằng số.
2. **Bind tham số cho cột predicate** (ví dụ Spring Data {{findByRecipientIdAndIsRead(id, false)}} sinh {{is_read = ?}}). Triệu chứng: vài lần đầu nhanh (custom plan), nhưng nếu planner chuyển sang generic plan (hoặc cấu hình {{plan_cache_mode = force_generic_plan}}) thì chậm hẳn, rất khó tái hiện khi test tay. Cách tránh: method/{{@Query}} riêng có {{is_read = false}} viết cứng trong SQL.
3. **Chưa ANALYZE sau khi tạo index** hoặc tạo index thiếu CONCURRENTLY. Triệu chứng: planner ước số dòng sai, vẫn chọn seq scan; hoặc {{CREATE INDEX}} thường khoá ghi làm API treo. Cách tránh: bảng đang chạy phải dùng {{CONCURRENTLY}} (chạy nền, không khoá ghi) – đổi lại, nếu bị ngắt nó để lại index INVALID phải drop và làm lại; chạy ANALYZE sau đó.
4. **Kỳ vọng sai về covering index**. Triệu chứng: covering index thay được {{SELECT *}} cho cột đã cover, **không** thay được cột filter/orderBy không có trong khóa index; plan vẫn có Sort/Filter. Cách tránh: cột lọc và sắp xếp đặt ở phần khóa, cột chỉ trả về đặt ở INCLUDE.

### Trả lời miệng 1 phút
"Với inbox chưa đọc, tôi tạo partial index trên (recipient_id, created_at DESC) với WHERE is_read = false: chỉ khoảng 1% dòng vào index nên nó nhỏ, nằm gọn trong RAM, ghi cũng rẻ. Planner chỉ dùng partial index khi chứng minh được WHERE của query bao hàm predicate của index, nên nếu is_read là bind parameter, ở generic plan nó không biết giá trị và bỏ qua index; vì vậy tôi viết cứng is_read = false trong SQL. Với báo cáo theo thread, tôi dùng covering index: thread_id làm khóa, created_at ở INCLUDE, hoặc làm cột khóa nếu cần sắp xếp, để chạy Index Only Scan không chạm heap, với điều kiện autovacuum giữ visibility map tốt. Tôi kiểm chứng bằng EXPLAIN ANALYZE BUFFERS, xem Heap Fetches và idx_scan trong pg_stat_user_indexes."

### Ví dụ đời thực
Triệu chứng: hệ thống tin nhắn nội bộ (PostgreSQL 15, bảng {{message}} 280 triệu dòng, 1,2 TB) có API inbox "tin chưa đọc" bị chậm dần: p95 từ 45 ms (tháng 1) tăng lên 8,2 giây (tháng 6), CPU DB 85% lúc cao điểm, autovacuum không kịp dọn dead tuple. Query: {{SELECT * FROM message WHERE recipient_id = $1 AND is_read = false ORDER BY created_at DESC LIMIT 50}}. Index hiện có: {{(recipient_id, created_at DESC)}} full (không partial).
Điều tra: {{EXPLAIN (ANALYZE, BUFFERS)}} cho thấy Index Scan trên index full quét 2,8 triệu entry cho một user (1% chưa đọc nhưng index chứa 100% dòng) – {{Buffers: shared hit=185000 read=42000}}. Spring Data method {{findByRecipientIdAndIsRead(id, false)}} sinh SQL {{WHERE recipient_id = ? AND is_read = ?}} – ở generic plan planner không dùng partial index được vì không biết giá trị {{is_read}}. Bảng ghi 12.000 INSERT/giây, index full 9 GB khiến ghi chậm và vacuum nặng.
Nguyên nhân gốc: (1) dùng index full thay vì partial index cho {{is_read = false}}, (2) bind parameter cho cột predicate làm planner bỏ qua partial index ở generic plan, (3) thiếu covering index cho query báo cáo thread.
Cách xử lý: tạo partial index {{CREATE INDEX CONCURRENTLY idx_msg_unread ON message (recipient_id, created_at DESC) WHERE is_read = false;}} (chỉ 90 MB, nhỏ 100 lần), đổi Spring Data method thành {{@Query(value = "SELECT ... WHERE recipient_id = :id AND is_read = false", nativeQuery = true)}} để predicate là hằng số, thêm covering index {{CREATE INDEX CONCURRENTLY idx_msg_thread_cover ON message (thread_id) INCLUDE (created_at);}}. Chạy {{ANALYZE message}}. Kết quả: inbox p95 8,2s → 12 ms, Index Only Scan cho báo cáo thread Heap Fetches = 0, index inbox giảm 9 GB → 90 MB (nhỏ 100 lần), cộng thêm index covering ~9 GB cho báo cáo thread, CPU DB giờ cao điểm 85% → 28%, autovacuum **đủ kịp** dead tuple.

### Trả lời mẫu khi phỏng vấn
"Với inbox chưa đọc, tôi tạo partial index trên (recipient_id, created_at DESC) với WHERE is_read = false: chỉ khoảng 1% dòng vào index nên nó nhỏ, nằm gọn trong RAM, ghi cũng rẻ. Planner chỉ dùng partial index khi chứng minh được WHERE của query bao gồm predicate của index, nên nếu is_read là bind parameter, ở generic plan nó không biết giá trị và bỏ qua index; vì vậy tôi viết cứng is_read = false trong SQL. Với báo cáo theo thread, tôi dùng covering index: thread_id làm khóa, created_at ở INCLUDE, hoặc làm cột khóa nếu cần sắp xếp, để chạy Index Only Scan không chạm heap, với điều kiện autovacuum giữ visibility map tốt. Tôi kiểm chứng bằng EXPLAIN ANALYZE BUFFERS, xem Heap Fetches và idx_scan trong pg_stat_user_indexes."
> Senior tip: "inbox chưa đọc của một user chậm" là câu kinh điển. Câu trả lời mạnh gồm hai phần: partial index trên {{(recipient_id, created_at)}} {{WHERE is_read = false}} – nhỏ gấp vài chục lần; và giải thích được **vì sao query bind parameter lại không dùng được partial index**. Chi tiết thứ hai mới là thứ tách người từng dùng index khỏi người từng debug plan.`,
  follow: [
    '{{INCLUDE}} khác gì cột thường trong composite index, khi nào chọn cái nào?',
    'Khi predicate của partial index là giá trị người dùng chọn (vd theo tenant) thì xử lý ra sao?'
  ],
  tags: ['partial index', 'covering index', 'INCLUDE', 'index-only scan', 'visibility map', 'core'],
},
{
  id: 'sql-019',
  topic: 'sql',
  level: 'senior',
  q: 'Bảng {{app_session}} có phiên chồng lấp giữa thiết bị. Viết query gộp khoảng chồng thành phiên thống nhất mỗi user, tính tổng thời gian online, và khác gaps-and-islands chuỗi ngày liên tiếp thế nào?',
  a: `**Tóm tắt:** Với khoảng **chồng lấp** thì mẹo {{ngày - row_number}} không dùng được. Thay vào đó dùng **island marker bằng max tích luỹ**: nếu {{start_ts}} của dòng hiện tại vượt quá {{MAX(end_ts)}} của **mọi dòng trước nó** thì mở đảo mới, ngược lại gộp vào đảo đang mở. Cộng cờ rồi {{SUM}} tích luỹ thành số đảo ({{grp}}), cuối cùng {{GROUP BY user_id, grp}}.

### Hiểu nhanh
Hình dung bạn tô màu các đoạn thời gian lên một thước kẻ: điện thoại online 9h–10h, laptop online 9h30–11h, máy tính bảng 13h–14h. Phần bị tô chồng chỉ tính **một lần**, nên thời gian online thật là 9h–11h và 13h–14h, tổng 3 giờ, không phải 1 + 1,5 + 1 = 3,5 giờ. Cách làm: xếp các đoạn theo giờ bắt đầu, vừa đi vừa nhớ "điểm xa nhất mà mực đã tô tới". Đoạn mới bắt đầu **sau** điểm xa nhất đó thì có khoảng trắng ⇒ mở một vệt mới; bắt đầu trước hoặc đúng điểm đó thì nối vào vệt đang tô.

### Thuật ngữ
- **Interval**: một khoảng thời gian có điểm đầu và điểm cuối.
- **Overlapping intervals**: các khoảng có phần giao nhau.
- **Sessionization**: gộp các sự kiện/khoảng rời rạc thành phiên làm việc có nghĩa.
- **Island marker (cờ mở đảo)**: cột 0/1 đánh dấu dòng bắt đầu một nhóm mới.
- **Running max / running sum**: max hoặc tổng tích luỹ theo thứ tự, tính bằng window function có frame.
- **Frame ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING**: mọi dòng đứng trước, **không** gồm dòng hiện tại.
- **EXTRACT(EPOCH FROM interval)**: đổi một khoảng thời gian PostgreSQL thành số giây.

### Cơ chế từng bước
1. **Sắp xếp theo start_ts (rồi end_ts) trong từng user**. Vì sao: chỉ khi đi theo thứ tự bắt đầu, "đã vượt qua điểm xa nhất" mới có nghĩa là có khoảng trống.
2. **Tính prev_max_end** = max end_ts của mọi dòng phía trước. Vì sao max chứ không phải end của dòng ngay trước: một phiên dài phía trước (1–10) có thể "phủ" nhiều phiên ngắn phía sau (2–3, 5–6).
3. **Gắn cờ new_island** = 1 nếu là dòng đầu tiên hoặc {{start_ts > prev_max_end}}. Vì sao dùng {{>}}: phiên bắt đầu đúng lúc phiên trước kết thúc được coi là liền mạch và gộp lại.
4. **Cộng dồn cờ** thành {{grp}}: mỗi lần gặp cờ 1, số đảo tăng thêm 1, các dòng gộp vào giữ nguyên số đảo.
5. **GROUP BY user_id, grp**: MIN(start), MAX(end) là phiên gộp; muốn tổng online mỗi user thì {{SUM(online_seconds)}} thêm một lớp nữa.

~~~text
thời gian: 1    2    3    4    5    6 ...  10   11   12
[1,10]   : ██████████████████████████████████
[2,3]    :      █████
[5,6]    :                     █████
[11,12]  :                                       █████
đảo      : └────────────── đảo 1: [1,10] ─────┘ └đảo 2┘
online   = (10-1) + (12-11) = 10   (cộng từng dòng = 9+1+1+1 = 12, sai)
~~~

### Query (PostgreSQL)
~~~sql
WITH seq AS (
  SELECT s.user_id, s.start_ts, s.end_ts,
         -- max end_ts của MỌI dòng đứng trước (frame loại dòng hiện tại)
         MAX(s.end_ts) OVER (
           PARTITION BY s.user_id
           ORDER BY s.start_ts, s.end_ts
           ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
         ) AS prev_max_end
  FROM app_session s
),
flagged AS (
  SELECT f.*,
         CASE WHEN f.prev_max_end IS NULL
                   OR f.start_ts > f.prev_max_end
              THEN 1 ELSE 0 END AS new_island
  FROM seq f
),
islands AS (
  SELECT g.*,
         SUM(g.new_island) OVER (
           PARTITION BY g.user_id ORDER BY g.start_ts, g.end_ts
           ROWS UNBOUNDED PRECEDING) AS grp
  FROM flagged g
)
SELECT user_id, grp,
       MIN(start_ts) AS session_start,
       MAX(end_ts)   AS session_end,
       -- duration của đảo gộp = bề rộng nửa mở [min start, max end)
       -- (KHÔNG cộng duration từng dòng – sẽ đếm đúp phần chồng)
       EXTRACT(EPOCH FROM (MAX(end_ts) - MIN(start_ts))) AS online_seconds
FROM islands
GROUP BY user_id, grp
ORDER BY user_id, session_start;
~~~

### Tại sao marker lại đúng
Giả sử ba phiên chồng nhau rồi một phiên rời: [1,10], [2,3], [5,6], [11,12].
| start | prev_max_end | start > prev_max_end | đảo |
|---|---|---|---|
| 1 | NULL | – | 1 (mở) |
| 2 | 10 | không | 1 (gộp) |
| 5 | 10 | không | 1 (gộp) |
| 11 | 10 | có | 2 (mở) |

{{prev_max_end}} là max **của mọi dòng trước**, nên khi một khoảng bắt đầu sau giá trị đó thì nó không chồng với bất kỳ khoảng nào đã thấy ⇒ bắt đầu đảo mới. Frame {{ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING}} là điểm then chốt: nó **loại dòng hiện tại** ra khỏi max, nếu không thì dòng nào cũng "trùng" với chính nó.

### So với gaps-and-islands chuỗi ngày liên tiếp
| | Streak ngày liên tiếp (câu sql-007) | Khoảng chồng lấp |
|---|---|---|
| Đầu vào | mốc ngày rời, không chồng | interval có thể chồng nhau |
| Grouping key | {{ngày - row_number}} | cờ {{start > max(end) trước đó}} |
| Vì sao dùng cách đó | mọi island cách đều đúng 1 đơn vị | độ dài và độ lệch đều bất kỳ |
| Hàm window chính | {{ROW_NUMBER}} | {{MAX(end_ts)}} với frame {{... AND 1 PRECEDING}} |

### Edge cases
- {{end_ts IS NULL}} (phiên đang mở): chuẩn hoá **trước** khi chạy window ({{COALESCE(end_ts, now())}} hoặc loại dòng), vì {{MAX}} của PostgreSQL bỏ qua NULL sẽ làm {{prev_max_end}} nhỏ sai.
- Client gửi {{start_ts > end_ts}}: lọc {{WHERE end_ts >= start_ts}} và báo cáo lỗi dữ liệu nguồn.
- Dòng trùng y hệt: {{SELECT DISTINCT}} hoặc unique index {{(user_id, start_ts)}}.
- **Cộng duration từng dòng là sai** vì phần chồng bị đếm 2 lần – phải gộp trước rồi mới cộng (đúng như query trên).
- Muốn gộp theo thiết bị thì thêm {{device_id}} vào {{PARTITION BY}}.

### Hiệu năng
- Index {{(user_id, start_ts, end_ts)}}: vừa phục vụ sort cho window (bỏ sort), vừa cover đủ cột cho {{Index Only Scan}}.
- Window buộc sort theo {{PARTITION BY}} + {{ORDER BY}}; với hàng trăm triệu phiên, hãy gộp theo ngày rồi merge, hoặc pre-compute phiên đã gộp vào bảng riêng.

### Lỗi hay gặp
1. **Dùng mẹo ngày trừ row_number cho khoảng chồng lấp**. Triệu chứng: các phiên chồng nhau bị tách thành nhiều đảo, tổng thời gian sai. Cách tránh: dùng cờ {{start > max(end) trước đó}}.
2. **So với end_ts của dòng ngay trước (LAG) thay vì max tích luỹ**. Triệu chứng: với [1,10], [2,3], [5,6], dòng [5,6] so với end = 3 nên bị mở đảo mới dù vẫn nằm trong [1,10]. Cách tránh: {{MAX(end_ts) OVER (... ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING)}}.
3. **Frame có cả dòng hiện tại**. Triệu chứng: {{prev_max_end}} luôn ≥ end của chính dòng nên không bao giờ mở đảo mới, mọi phiên của user dính thành một. Cách tránh: frame kết thúc ở {{1 PRECEDING}}.
4. **Cộng duration từng dòng**. Triệu chứng: tổng online vượt 24 giờ/ngày với user dùng nhiều thiết bị. Cách tránh: gộp trước rồi mới cộng.

### Trả lời miệng 1 phút
"Với khoảng thời gian có thể chồng nhau, mẹo ngày trừ row_number không dùng được vì các khoảng không cách đều. Tôi sắp các phiên theo start_ts trong từng user và tính max end_ts của mọi dòng phía trước bằng window MAX với frame từ đầu tới dòng liền trước, không gồm dòng hiện tại. Nếu start_ts của dòng hiện tại lớn hơn max đó thì có khoảng trống, tôi gắn cờ mở đảo mới; sau đó SUM tích luỹ các cờ ra số đảo, group theo user và số đảo để lấy MIN start, MAX end. Thời gian online là bề rộng của từng đảo cộng lại, không cộng từng phiên vì phần chồng sẽ bị đếm hai lần. Trước khi chạy tôi chuẩn hoá end_ts NULL và loại phiên có end trước start, và đặt index (user_id, start_ts, end_ts) để bỏ sort."

### Ví dụ đời thực
Ứng dụng đọc tin 4 triệu MAU ghi phiên vào {{app_session}} từ 3 loại client (iOS, Android, web). **Triệu chứng:** dashboard "tổng thời gian online/ngày" của người dùng đa thiết bị cho ra 28–32 giờ/ngày; đội tăng trưởng nghi ngờ gian lận, còn team vận hành thấy CPU tăng cao đột ngột mỗi sáng khi job tính số liệu chạy. **Điều tra:** lấy mẫu một user có 6 phiên chồng nhau trong 2 giờ, đối chiếu log client thấy nhiều phiên bắt đầu khi phiên khác chưa kết thúc; query cũ dùng {{SUM(EXTRACT(EPOCH FROM (end_ts-start_ts)))}} trên từng dòng và có vài {{end_ts IS NULL}} (phiên đang mở) được lọc sai. **Nguyên nhân gốc:** (1) cộng duration từng dòng làm đếm đúp phần chồng (fan-out theo thời gian); (2) {{end_ts NULL}} chưa chuẩn hoá; (3) thiếu index {{(user_id, start_ts, end_ts)}} nên window sort quét ~120 triệu dòng/ngày. **Cách xử lý:** chuẩn hoá {{COALESCE(end_ts, now())}} và lọc {{end_ts >= start_ts}}; viết lại bằng island marker {{MAX(end_ts) OVER (PARTITION BY user_id ORDER BY start_ts, end_ts ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING)}} để gộp khoảng chồng rồi mới {{SUM}} bề rộng đảo; tạo index {{(user_id, start_ts, end_ts)}}. **Kết quả đo được:** tổng online tối đa còn 24 giờ/ngày, chênh lệch với nhật ký server < 1%; thời gian job buổi sáng giảm từ ~42 phút xuống ~6 phút nhờ bỏ sort và index-only scan một phần; không còn cảnh báo "online > 24h".

### Trả lời mẫu khi phỏng vấn
"Với khoảng thời gian có thể chồng nhau, mẹo ngày trừ row_number không dùng được vì các khoảng không cách đều. Tôi sắp các phiên theo start_ts trong từng user và tính max end_ts của mọi dòng phía trước bằng window MAX với frame từ đầu tới dòng liền trước, không gồm dòng hiện tại. Nếu start_ts của dòng hiện tại lớn hơn max đó thì có khoảng trống, tôi gắn cờ mở đảo mới; sau đó SUM tích luỹ các cờ ra số đảo, group theo user và số đảo để lấy MIN start, MAX end. Thời gian online là bề rộng của từng đảo cộng lại, không cộng từng phiên vì phần chồng sẽ bị đếm hai lần. Trước khi chạy tôi chuẩn hoá end_ts NULL và loại phiên có end trước start, và đặt index (user_id, start_ts, end_ts) để bỏ sort."
> Senior tip: câu hỏi quan trọng nhất khi gặp "bài toán chuỗi liên tiếp" là **các khoảng có chồng nhau không**. Nếu có, mọi công thức {{date - row_number}} đều sai. Tôi luôn vẽ ba interval lên bảng trắng rồi tính {{max(end)}} tích luỹ để interviewer thấy mình nắm bản chất: island marker nghĩa là "đầu khoảng mới đã vượt quá bề rộng mình từng thấy".`,
  follow: [
    'Nếu {{end_ts}} có thể NULL thì sửa query thế nào?',
    'Làm sao tính thời gian online theo **ngày** khi một phiên rơi sang nửa đêm?'
  ],
  tags: ['gaps and islands', 'sessionization', 'overlapping intervals', 'window function', 'frame'],
},
{
  id: 'sql-020',
  topic: 'sql',
  level: 'senior',
  q: 'Bảng {{sales}} cần tổng theo {{region, product}}, theo {{region}}, theo {{product}} và tổng cộng trong một lần quét: viết thế nào, {{GROUPING()}} để làm gì, {{ROLLUP}} khác {{GROUPING SETS}} và {{CUBE}} ra sao?',
  a: `**Tóm tắt:** Dùng {{GROUP BY GROUPING SETS (...)}}, {{ROLLUP}} hoặc {{CUBE}} – planner gom **nhiều cấp tổng hợp vào một lần đọc dữ liệu**, thay vì quét bốn lần. Cột nào bị gộp thì giá trị là NULL ⇒ phân biệt NULL "tổng" với NULL thật bằng {{GROUPING(col)}}.

### Hiểu nhanh
Hãy nghĩ tới một bảng Excel PivotTable có dòng "Subtotal" và "Grand Total": số chi tiết theo vùng–sản phẩm, rồi dòng cộng của từng vùng, cột cộng của từng sản phẩm, và ô tổng cộng ở góc. Viết 4 câu SQL rồi UNION ALL giống như in hoá đơn ra 4 lần và cộng tay 4 lần. GROUPING SETS là nói với DB một lần: "đọc dữ liệu một lượt, cộng giúp tôi theo 4 cách nhóm này". Ở các dòng tổng, ô "vùng" hay "sản phẩm" để trống (NULL) – và {{GROUPING()}} là cái nhãn nhỏ cho biết "ô này trống vì là dòng tổng", để không nhầm với dữ liệu thật bị thiếu vùng.

### Thuật ngữ
- **Grouping set**: một cách nhóm (danh sách cột) trong số nhiều cách được tính cùng lúc.
- **ROLLUP**: tạo các cấp tổng phân cấp từ chi tiết lên tổng cộng, bỏ dần cột từ phải sang trái.
- **CUBE**: tạo mọi tổ hợp nhóm có thể của các cột (2^n cấp).
- **GROUPING(col)**: trả 1 nếu cột bị gộp (dòng tổng), 0 nếu là giá trị thật.
- **Bitmask**: một số nguyên mà mỗi bit biểu diễn trạng thái bật/tắt của một cột.
- **Subtotal / grand total**: tổng con theo một chiều / tổng cộng toàn bộ.
- **Pre-aggregate**: tính sẵn tổng theo ngày vào bảng nhỏ để báo cáo đọc nhanh.

### Cơ chế từng bước
1. **Đọc và lọc dữ liệu một lần** (WHERE {{sale_date}}). Vì sao: điều kiện lọc viết một lần, mọi cấp tổng dùng chung tập dòng.
2. **Planner lập kế hoạch aggregate cho từng grouping set**: sort một lần rồi chạy GroupAggregate cho các cấp cùng thứ tự (ví dụ ROLLUP), hoặc dùng HashAggregate/MixedAggregate cho các cấp còn lại.
3. **Mỗi dòng dữ liệu được cộng vào nhiều "thùng"**: thùng (HN, Áo), thùng (HN), thùng (Áo), thùng tổng. Vì sao vẫn nhanh: chỉ đọc đĩa một lần, phần cộng thêm là CPU.
4. **Xuất kết quả**: cột không thuộc grouping set của dòng đó được điền NULL, và {{GROUPING()}} trả 1 cho cột đó.

~~~text
region | product | amount | GROUPING(region,product)
HN     | Áo      | 100    | 0  (chi tiết)
HN     | Quần    |  50    | 0
HCM    | Áo      |  70    | 0
HN     | NULL    | 150    | 1  (tổng HN)
HCM    | NULL    |  70    | 1  (tổng HCM)
NULL   | Áo      | 170    | 2  (tổng Áo)
NULL   | Quần    |  50    | 2  (tổng Quần)
NULL   | NULL    | 220    | 3  (tổng cộng)
~~~

### Query
~~~sql
SELECT CASE WHEN GROUPING(region)  = 1 THEN 'Tất cả' ELSE region  END AS region_label,
       CASE WHEN GROUPING(product) = 1 THEN 'Tất cả' ELSE product END AS product_label,
       GROUPING(region)  AS g_region,
       GROUPING(product) AS g_product,
       SUM(amount) AS amount
FROM sales
WHERE sale_date >= DATE '2026-01-01'
GROUP BY GROUPING SETS (
  (region, product),   -- chi tiết
  (region),            -- tổng theo region
  (product),           -- tổng theo product
  ()                   -- tổng cộng
)
ORDER BY region_label, product_label;
~~~
Bốn cấp số liệu trong **một** câu, điều kiện lọc {{sale_date}} viết một lần. Cách cũ là 4 câu {{UNION ALL}}: điều kiện lặp 4 lần, code dài, planner cũng phải đọc/aggregate nhiều lượt.

### ROLLUP, CUBE và GROUPING SETS
| Cú pháp | Các cấp sinh ra | Số nhóm với n cột |
|---|---|---|
| {{GROUPING SETS ((a,b),(a),())}} | đúng theo danh sách bạn liệt kê | theo liệt kê |
| {{ROLLUP(a, b)}} | {{((a,b), (a), ())}} – tổng **phân cấp** từ trái sang phải | n + 1 |
| {{CUBE(a, b)}} | mọi tổ hợp: {{(a,b), (a), (b), ()}} | 2^n |
- {{ROLLUP(region, product)}} có cấp {{(region)}} nhưng **không** có cấp {{(product)}} – đó chính là khác biệt lớn nhất với {{CUBE}}.
- {{GROUPING(region, product)}} trả về bitmask của các cột **bị** gộp, với bit thấp nhất ứng với cột **cuối cùng** của danh sách ({{product}}): 0 = cả hai có mặt (dòng chi tiết), 1 = {{product}} bị gộp (dòng tổng theo {{region}}), 2 = {{region}} bị gộp (dòng tổng theo {{product}}), 3 = cả hai bị gộp (tổng cộng).
- Hỗ trợ: PostgreSQL/Oracle có cả ba; MySQL 8 có {{WITH ROLLUP}} và {{GROUPING()}} nhưng **không** có {{CUBE}}/{{GROUPING SETS}}.

### Hiệu năng và giới hạn
- Xem trong {{EXPLAIN}}: dữ liệu được đọc **một lần** rồi nuôi các cấp aggregate (planner có thể chạy {{GroupAggregate}} nhiều lần trên cùng thứ tự sort, hoặc dùng {{HashAggregate}}), không phải quét bảng bốn lần như bốn câu {{UNION ALL}}.
- Dữ liệu lớn và báo cáo chạy giờ cao điểm: {{GROUPING SETS}} tiết kiệm code và một lần quét, **không** tiết kiệm I/O nếu mỗi ngày cần quét 500 triệu dòng ⇒ pre-aggregate theo ngày vào bảng tổng hợp / materialized view rồi union từ bảng nhỏ.
- {{CUBE}} với 6 cột sinh **64** grouping set ({{2^n}}) – chỉ dùng khi thật sự cần mọi chiều.

### Lỗi hay gặp
Mỗi lỗi dưới đây kèm triệu chứng và cách tránh:
- **NULL thật vs NULL tổng**: không có {{GROUPING()}} thì không phân biệt được "khách không rõ vùng" với "dòng tổng của cả vùng" – lỗi số liệu kinh điển khi xuất JSON thẳng cho frontend.
- {{ORDER BY}} sau {{GROUP BY}}: dùng cột {{GROUPING(...)}} để đặt nhóm chi tiết trước dòng tổng, đừng sort theo label nếu label đã bị thay bằng "Tất cả".
- Nhầm {{ROLLUP}} hai chiều: muốn tổng theo {{product}} riêng lẻ thì phải viết {{GROUPING SETS}} hoặc {{CUBE}}, {{ROLLUP(region, product)}} không sinh ra.
- Query báo cáo không có {{WHERE}} ngày trên bảng lịch sử ⇒ quét toàn bộ dữ liệu dù planner có aggregate giỏi đến đâu.
- **Cộng lại cột amount ở frontend**: triệu chứng là tổng cộng bị gấp đôi/gấp bốn vì frontend cộng cả dòng chi tiết lẫn dòng tổng. Cách tránh: trả kèm cột {{GROUPING(...)}} (hoặc tách thành các mảng chi tiết/tổng) và thống nhất "frontend không tự cộng".

### Trả lời miệng 1 phút
"Để có tổng theo vùng và sản phẩm, tổng theo vùng, tổng theo sản phẩm và tổng cộng trong một câu, tôi dùng GROUP BY GROUPING SETS với bốn nhóm đó. DB đọc dữ liệu một lần rồi cộng mỗi dòng vào nhiều cấp tổng, thay vì bốn câu UNION ALL quét bốn lần và lặp điều kiện lọc. Ở dòng tổng, cột bị gộp là NULL, nên tôi dùng GROUPING(col) để phân biệt với NULL thật và để gắn nhãn 'Tất cả'. ROLLUP(a, b) chỉ sinh các cấp phân cấp (a,b), (a) và tổng cộng, không có cấp theo b; CUBE sinh mọi tổ hợp, 2 mũ n cấp, nên với nhiều cột thì bùng nổ. MySQL chỉ có WITH ROLLUP. Với bảng rất lớn, tôi vẫn pre-aggregate theo ngày, vì GROUPING SETS tiết kiệm số lần quét chứ không giảm lượng dữ liệu phải đọc."

### Ví dụ đời thực
Hệ thống POS chuỗi siêu thị có bảng {{sales}} ~220 triệu dòng/năm, dashboard kinh doanh cần 4 con số cho tháng hiện tại: chi tiết (vùng, sản phẩm), tổng theo vùng, tổng theo sản phẩm, tổng cộng. **Triệu chứng:** phiên bản cũ dùng 4 câu {{UNION ALL}} cùng điều kiện {{sale_date}}; giờ cao điểm (8h sáng họp) dashboard mất 55–70 giây, đôi khi timeout; frontend còn hiển thị tổng cộng gấp ~3 lần vì vô tình cộng cả dòng chi tiết lẫn dòng subtotal. **Điều tra:** {{EXPLAIN (ANALYZE, BUFFERS)}} cho thấy bảng {{sales}} bị quét/aggregate 4 lần (buffers đọc lặp lại); kiểm tra payload JSON thấy các dòng tổng có {{region = null}} nhưng không có nhãn phân biệt với dữ liệu thật. **Nguyên nhân gốc:** query lặp 4 lần gây đọc dữ liệu dư; thiếu {{GROUPING()}} nên không phân biệt NULL "tổng" với NULL thật, frontend cộng sai. **Cách xử lý:** gộp thành 1 câu {{GROUP BY GROUPING SETS ((region,product),(region),(product),())}} với {{CASE WHEN GROUPING(...) = 1 THEN 'Tất cả'}} và trả kèm cột {{g_region/g_product}}; frontend chỉ cộng khi {{g_region=0 AND g_product=0}}; ngoài ra tạo bảng tổng hợp {{sales_daily_agg}} (materialized/pre-aggregate) refresh theo ngày cho khoảng thời gian cũ. **Kết quả đo được:** truy vấn tháng hiện tại (trên dữ liệu nóng) giảm còn ~9 giây nhờ 1 lần quét; truy vấn tháng trước đọc từ bảng tổng hợp còn < 300ms; lỗi "tổng cộng gấp đôi" biến mất sau khi frontend dùng cờ {{GROUPING}}.

### Trả lời mẫu khi phỏng vấn
"Để có tổng theo vùng và sản phẩm, tổng theo vùng, tổng theo sản phẩm và tổng cộng trong một câu, tôi dùng GROUP BY GROUPING SETS với bốn nhóm đó. DB đọc dữ liệu một lần rồi cộng mỗi dòng vào nhiều cấp tổng, thay vì bốn câu UNION ALL quét bốn lần và lặp điều kiện lọc. Ở dòng tổng, cột bị gộp là NULL, nên tôi dùng GROUPING(col) để phân biệt với NULL thật và để gắn nhãn "Tất cả". ROLLUP(a, b) chỉ sinh các cấp phân cấp (a,b), (a) và tổng cộng, không có cấp theo b; CUBE sinh mọi tổ hợp, 2 mũ n cấp, nên với nhiều cột thì bùng nổ. MySQL chỉ có WITH ROLLUP. Với bảng rất lớn, tôi vẫn pre-aggregate theo ngày, vì GROUPING SETS tiết kiệm số lần quét chứ không giảm lượng dữ liệu phải đọc."
> Senior tip: khi khách hỏi "cho tôi tổng theo vùng và tổng cộng trong một câu", tôi viết ngay {{GROUPING SETS}} kèm {{CASE WHEN GROUPING(x) = 1}} rồi nói thêm giới hạn của nó: "câu này tiết kiệm code và một lần quét; với bảng 500 triệu dòng/ngày tôi sẽ tách bảng tổng hợp". Phỏng vấn senior/lead thích nghe bạn nêu được **giới hạn** của giải pháp, không chỉ cú pháp.`,
  follow: [
    '{{CUBE}} với 6 cột sinh ra bao nhiêu nhóm, có nên dùng không?',
    'Làm sao phân biệt NULL thật với NULL do {{ROLLUP}} sinh ra khi trả JSON cho frontend?'
  ],
  tags: ['ROLLUP', 'GROUPING SETS', 'CUBE', 'GROUPING()', 'reporting', 'aggregate'],
},
{
  id: 'sql-021',
  topic: 'sql',
  level: 'lead',
  q: 'Query {{WITH}} (CTE) trong PostgreSQL đôi khi chậm hơn subquery, khi khác lại nhanh hơn. Planner xử lý CTE thế nào (optimization fence, inline từ bản 12, {{MATERIALIZED}}), và khi nào bạn chủ động ép hay không ép?',
  a: `**Tóm tắt:** Trước PostgreSQL 12, **mọi CTE là optimization fence**: planner không nhìn vào bên trong, thực thi đúng một lần, lưu kết quả (materialized) rồi dùng lại. Từ PostgreSQL 12, planner **được phép inline** CTE thành subquery (giống viết lồng) nếu nó chỉ được tham chiếu một lần và là SELECT thuần ⇒ điều kiện lọc của query ngoài đẩy được vào trong, planner tự do chọn join order. {{MATERIALIZED}} / {{NOT MATERIALIZED}} là công tắc bắt buộc ép planner theo ý bạn.

### Hiểu nhanh
CTE giống việc bạn **nấu sẵn một nồi nước dùng** (materialize) rồi múc ra dùng cho nhiều món. Nếu cả bữa chỉ có một món cần một chén nước dùng, nấu nguyên nồi là phí – tốt hơn là nấu đúng lượng cần ngay trong món đó (inline). Trước PostgreSQL 12, bếp luôn nấu nguyên nồi, kể cả khi món ăn cuối chỉ cần một muỗng (vì vậy điều kiện lọc ở ngoài không "chui" được vào trong). Từ bản 12, bếp trưởng (planner) tự quyết: dùng một lần thì nấu ngay trong món, dùng hai lần thì nấu nồi chung. {{MATERIALIZED}} / {{NOT MATERIALIZED}} là bạn ra lệnh thẳng cho bếp trưởng.

### Thuật ngữ
- **CTE (Common Table Expression)**: truy vấn con có tên khai báo bằng {{WITH}}.
- **Optimization fence**: ranh giới planner không tối ưu xuyên qua; bên trong được tính độc lập.
- **Inline**: thay CTE bằng chính câu subquery của nó, để planner tối ưu chung với query ngoài.
- **Materialize**: tính CTE một lần, lưu kết quả tạm (tuplestore) rồi đọc lại qua node {{CTE Scan}}.
- **Predicate pushdown**: đẩy điều kiện WHERE của query ngoài xuống sát nguồn dữ liệu bên trong.
- **Volatile function**: hàm có thể trả kết quả khác nhau mỗi lần gọi ({{random()}}, {{clock_timestamp()}}) hoặc có side-effect.
- **Planning time**: thời gian planner dùng để lập kế hoạch, tách khỏi thời gian thực thi.

### Cơ chế từng bước
1. **Parser đọc WITH** và đếm số chỗ tham chiếu tới mỗi CTE.
2. **Quyết định inline hay không** theo quy tắc bên dưới. Vì sao có quy tắc: inline một CTE dùng hai lần có thể khiến nó bị tính hai lần; inline một CTE có side-effect sẽ làm thay đổi ngữ nghĩa.
3. **Nếu inline**: CTE trở thành subquery; planner đẩy điều kiện ngoài vào trong, dùng index trên bảng gốc, chọn join order tự do.
4. **Nếu materialize**: CTE được tính đầy đủ một lần vào bộ nhớ (vượt work_mem thì ghi ra đĩa); query ngoài đọc kết quả bằng {{CTE Scan}}, **không có index**.

~~~flow
title: CTE inline hay materialize
dir: TB
cte[WITH CTE] -> dec{Inline được?}
dec -> sub[Inline thành subquery]: có
dec -> mat[Materialize một lần]: không
sub -> idx[Index scan trên bảng gốc]
mat -> scan[CTE Scan, không có index]
~~~

### Quy tắc inline từ PostgreSQL 12
CTE được inline khi **đủ mọi** điều kiện sau:
1. Không phải {{WITH RECURSIVE}}.
2. Được tham chiếu **đúng một lần** ở query cha (hai lần thì planner materialize để không tính lại).
3. **Không có side-effect**: là SELECT không chứa hàm volatile, và không chứa câu ghi dữ liệu ({{WITH x AS (INSERT ... RETURNING ...)}} luôn được thực thi riêng đúng một lần).
4. Bạn không ghi {{MATERIALIZED}}.

### Khi nào giữ CTE materialized
- CTE tham chiếu **hai lần** (join hai nhánh): planner tự materialize, tính một lần rồi dùng lại – đây là công dụng "thực sự" của CTE, và trước PostgreSQL 12 mọi CTE đều như vậy.
- Ép {{MATERIALIZED}} khi bạn muốn **chốt hành vi**: CTE chứa việc tính tốn kém ({{DISTINCT}}, aggregate, window trên tập lớn) và bạn không muốn nâng cấp hay đổi statistics làm nó bị lồng/tính lại – mục tiêu là plan **ổn định**, không phải nhanh hơn.
- Trung thực một điểm: CTE chỉ tham chiếu một lần mà chủ yếu là lớp lọc thì materialize thường **chậm hơn**, vì planner không đẩy được điều kiện của query ngoài vào trong.

### Khi nào nên để planner inline
- CTE chỉ là **lớp đặt tên** cho phần lọc/sắp xếp phức tạp, rồi query ngoài thêm điều kiện nữa ⇒ inline cho planner gộp điều kiện và chọn join order tốt hơn.
- Viết {{NOT MATERIALIZED}} để ép inline kể cả khi CTE tham chiếu hai lần: planner có thể đẩy điều kiện vào từng chỗ dùng (ví dụ CTE join với chính nó) – đổi lại có thể tính CTE nhiều lần, nên chỉ làm khi đã đo thấy lợi.
- Đừng mặc định coi CTE là "nhanh hơn subquery": cả hai chỉ là **cấu trúc code**; điểm khác thật sự nằm ở fence và inline.

### Cách kiểm chứng
~~~sql
EXPLAIN (ANALYZE, BUFFERS) WITH x AS (...) SELECT ...;
-- CTE Scan on x        -> đã materialize (tính một lần, lưu tạm)
-- node bên trong hiện thẳng (vd Seq Scan) và điều kiện ngoài được
--   đẩy vào trong, không còn CTE Scan  -> đã inline
~~~
- Chạy cả hai cách viết và so node, {{actual rows}} của CTE, cùng {{Planning Time}} – CTE lồng sâu làm planning lâu hơn.
- Nếu ORM hoặc query builder (Hibernate 6 có hỗ trợ CTE trong HQL, jOOQ, QueryDSL…) sinh ra {{WITH}} tham chiếu hai lần ⇒ mặc định materialized; đừng giả định nó sẽ inline, hãy xem SQL thật trong log.

### Lỗi hay gặp
Mỗi lỗi kèm triệu chứng và cách tránh:
- **Nâng cấp PostgreSQL 12+ làm plan đổi**: query cũ có thể nhanh hơn hoặc chậm hơn dù SQL không đổi. Sau nâng cấp phải đo lại các query trọng yếu; query nào từng **cố ý** dùng CTE làm fence thì thêm {{MATERIALIZED}} trước khi nâng cấp.
- Ép {{MATERIALIZED}} sai chỗ: planner phải tính toàn bộ tập con dù query ngoài chỉ cần 1% ⇒ tốn CPU và RAM (CTE materialized nằm trong work_mem, lớn thì spill ra đĩa).
- CTE tham chiếu 2 lần + tập kết quả lớn: nhân mức tiêu thụ bộ nhớ; cân nhắc viết lại thành join với tập đã lọc.
- Plan không ổn định còn do generic/custom plan và statistics – phải loại từng nguyên nhân, đừng đổ lỗi cho CTE ngay.
- **Viết lại CTE trên MySQL theo thói quen PostgreSQL**: MySQL 8 cũng có thể merge CTE vào query ngoài hoặc materialize thành bảng tạm (do optimizer tự quyết, có hint {{MERGE}}/{{NO_MERGE}}), không có cú pháp {{MATERIALIZED}} – luôn kiểm tra bằng EXPLAIN của chính DB đó.

### Trả lời miệng 1 phút
"Trước PostgreSQL 12, mọi CTE là optimization fence: planner tính CTE một lần, lưu kết quả tạm rồi query ngoài đọc qua CTE Scan, nên điều kiện lọc bên ngoài không đẩy vào trong được và không dùng được index của bảng gốc. Từ bản 12, CTE không đệ quy, không có side-effect và chỉ được tham chiếu một lần sẽ được inline như subquery, nên planner tối ưu chung với query ngoài. Tham chiếu hai lần thì mặc định vẫn materialize để khỏi tính lại. Tôi ép MATERIALIZED khi CTE chứa aggregate nặng dùng nhiều lần hoặc khi muốn chốt plan ổn định, và NOT MATERIALIZED khi đo thấy đẩy điều kiện vào từng chỗ dùng có lợi hơn. Tôi coi CTE là công cụ cho dễ đọc, còn tối ưu thì luôn xác nhận bằng EXPLAIN ANALYZE, đặc biệt sau mỗi lần nâng cấp."

### Ví dụ đời thực
Nền tảng đặt vé có bảng {{orders}} ~50 triệu dòng, truy vấn tra cứu "đơn của khách X trong 30 ngày" được viết kiểu {{WITH o AS (SELECT * FROM orders) SELECT * FROM o WHERE customer_id = :id AND created_at >= :d}} cho dễ đọc. **Triệu chứng:** sau khi nâng cấp từ PostgreSQL 11 lên 13, API tra cứu đơn khách hàng nhanh hẳn (từ ~600ms xuống ~15ms), nhưng một truy vấn khác vốn dựa vào CTE làm "hàng rào" tối ưu lại chậm đi 20–40 lần dù code không đổi. **Điều tra:** {{EXPLAIN (ANALYZE, BUFFERS)}} trên bản 11 cho thấy {{CTE Scan on o}} đọc toàn bộ 50 triệu dòng rồi lọc; trên bản 13 planner inline CTE ở một truy vấn khác nhưng ở truy vấn báo cáo (CTE được tham chiếu 2 lần) vẫn materialize – hành vi thay đổi đúng theo quy tắc mới. Với truy vấn tra cứu khách, bản 13 inline giúp dùng {{Index Scan}} trên {{(customer_id, created_at)}} (~200 dòng), còn một truy vấn khác đội phát triển từng dựa vào fence để chặn planner chọn join order tệ nay bị inline và plan xấu đi. **Nguyên nhân gốc:** hành vi mặc định của CTE thay đổi từ PG 12 (fence → inline có điều kiện); code cũ ngầm phụ thuộc vào fence. **Cách xử lý:** với các truy vấn tra cứu một lần, giữ inline (hưởng predicate pushdown + index); với CTE nặng dùng 2 lần hoặc cần plan ổn định, thêm {{WITH o AS MATERIALIZED (...)}} và ghi chú lý do; chạy {{EXPLAIN (ANALYZE)}} so sánh trước/sau trên bộ dữ liệu thật và thêm vào checklist nâng cấp. **Kết quả đo được:** p95 tra cứu đơn khách hàng trở về ~12–18ms; truy vấn báo cáo bị thoái hoá được chốt bằng {{MATERIALIZED}}, ổn định ~3,1 giây; checklist "đo lại query CTE sau nâng cấp PG" được thêm vào quy trình phát hành.

### Trả lời mẫu khi phỏng vấn
"Trước PostgreSQL 12, mọi CTE là optimization fence: planner tính CTE một lần, lưu kết quả tạm rồi query ngoài đọc qua CTE Scan, nên điều kiện lọc bên ngoài không đẩy vào trong được và không dùng được index của bảng gốc. Từ bản 12, CTE không đệ quy, không có side-effect và chỉ được tham chiếu một lần sẽ được inline như subquery, nên planner tối ưu chung với query ngoài. Tham chiếu hai lần thì mặc định vẫn materialize để khỏi tính lại. Tôi ép MATERIALIZED khi CTE chứa aggregate nặng dùng nhiều lần hoặc khi muốn chốt plan ổn định, và NOT MATERIALIZED khi đo thấy đẩy điều kiện vào từng chỗ dùng có lợi hơn. Tôi coi CTE là công cụ cho dễ đọc, còn tối ưu thì luôn xác nhận bằng EXPLAIN ANALYZE, đặc biệt sau mỗi lần nâng cấp."
> Senior tip: nguyên tắc của tôi là "CTE là công cụ **đọc code**, không phải công cụ tối ưu". Tôi viết CTE cho rõ ràng rồi đo bằng {{EXPLAIN (ANALYZE)}}; khi plan bị đổi sau nâng cấp hoặc ước lượng sai, tôi dùng {{MATERIALIZED}}/{{NOT MATERIALIZED}} để chốt hành vi và ghi chú **lý do** ngay trong SQL. Khi trao đổi với interviewer, câu trả lời ấn tượng là: "từ PostgreSQL 12 CTE không còn là fence mặc định, nên tôi luôn nhìn node {{CTE Scan}} hay {{Subquery Scan}} trong plan trước khi kết luận".`,
  follow: [
    'Làm sao kiểm tra CTE của bạn đã được inline hay chưa?',
    'Vì sao CTE tham chiếu hai lần khiến planner materialize?'
  ],
  tags: ['CTE', 'optimization fence', 'MATERIALIZED', 'PostgreSQL', 'query planner'],
},
{
  id: 'sql-022',
  topic: 'sql',
  level: 'lead',
  q: 'Báo cáo trên bảng 400 triệu dòng luôn chạy bằng một worker dù máy nhiều core rảnh. PostgreSQL quyết định chạy song song thế nào (mô hình chi phí, node {{Gather}}), khi nào planner không thể song song, bạn chỉnh gì — và khi nào không nên ép song song?',
  a: `**Tóm tắt:** Parallel query là **cost-based**, không phải công tắc bật/tắt: planner tính chi phí cho phương án chia việc ({{parallel_setup_cost}} + {{parallel_tuple_cost}} + lợi ích chia nhỏ bước quét) rồi so với phương án tuần tự. Chọn song song thì plan có node {{Gather}} (hoặc {{Gather Merge}} khi phải gộp kết quả theo thứ tự). Số core rảnh **không tự nhiên** làm plan song song – nếu bạn thấy một worker duy nhất thì hoặc chi phí không đủ, hoặc có điều kiện cấm parallel.

### Hiểu nhanh
Bạn phải kiểm 400 thùng hàng. Thuê thêm 3 người giúp thì nhanh hơn, nhưng **thuê người cũng tốn công**: gọi điện, giải thích, chia việc, rồi gom lại kết quả của từng người. Kiểm 5 thùng thì tự làm còn nhanh hơn đi thuê. Planner PostgreSQL tính đúng phép tính đó: chi phí "thuê" worker ({{parallel_setup_cost}}), chi phí "chuyển từng kết quả về" ({{parallel_tuple_cost}}), so với tiền tiết kiệm được khi chia nhỏ việc quét. Có những việc **không được phép** giao cho người ngoài (ghi dữ liệu, khoá dòng, hàm không an toàn) – khi đó dù có bao nhiêu người rảnh cũng phải tự làm.

### Thuật ngữ
- **Leader**: process backend nhận câu query; nó khởi động worker và tự làm một phần việc.
- **Parallel worker**: process nền được leader mượn để xử lý một phần dữ liệu.
- **Gather / Gather Merge**: node gom kết quả từ các worker về leader; bản Merge giữ thứ tự đã sắp xếp.
- **Partial / Finalize Aggregate**: mỗi worker tính tổng tạm trên phần của mình, leader cộng các tổng tạm lại.
- **GUC**: tham số cấu hình của PostgreSQL (đặt trong postgresql.conf hoặc bằng SET).
- **PARALLEL SAFE / RESTRICTED / UNSAFE**: nhãn cho biết hàm có chạy được trong worker hay không.
- **Oversubscription**: số process đòi CPU/IO vượt quá tài nguyên thật, làm mọi thứ chậm đi.
- **p99**: độ trễ mà 99% request nhanh hơn – thước đo "đuôi chậm" của hệ thống.

### Cơ chế từng bước
1. **Planner lập cả hai phương án**: tuần tự và song song (với số worker tính theo kích thước bảng, giới hạn bởi {{max_parallel_workers_per_gather}}). Vì sao cả hai: chỉ so chi phí mới biết cái nào rẻ.
2. **Kiểm tra điều kiện cấm**: có hàm PARALLEL UNSAFE, câu ghi, FOR UPDATE… thì loại phương án song song.
3. **Chọn phương án rẻ hơn**; nếu song song, đặt node {{Gather}} phía trên phần chia việc.
4. **Lúc chạy**: leader xin worker từ pool {{max_parallel_workers}}; worker chia nhau các block của bảng (Parallel Seq Scan), mỗi worker tính Partial Aggregate.
5. **Gom kết quả**: Gather nhận các dòng/tổng tạm, leader làm Finalize Aggregate. Thiếu worker thì leader tự làm phần còn lại.

~~~flow
title: Quyết định chạy song song của PostgreSQL
dir: TB
plan[Planner] -> seq[Phương án tuần tự]
plan -> par[Phương án song song]
par -> workers[Workers quét từng phần]
workers -> gather[Gather node]
gather -> finalize[Finalize Aggregate]
~~~

### Plan song song trông thế nào
~~~sql
Gather  (cost=1000.00..412000.00 rows=3800000 width=48)
             (actual time=84.2..1210.5 rows=3760000 loops=1)
  Workers Planned: 2
  Workers Launched: 2
  -> Parallel Seq Scan on sales (cost=0.00..411000.00 rows=...)
~~~
- {{Workers Planned}} / {{Workers Launched}}: số worker dự kiến và **đã chạy thật**.
- {{Gather Merge}}: gộp output từ nhiều worker mà vẫn giữ đúng thứ tự, dùng khi phía trên có {{ORDER BY}}/{{LIMIT}}.
- Worker là process riêng đọc chung snapshot; có chi phí spawn + giao tiếp nên query nhỏ luôn rẻ hơn khi chạy tuần tự.

### Điều kiện và tham số quyết định
| Yếu tố | Chi tiết |
|---|---|
| Chi phí | {{parallel_setup_cost}} (mặc định 1000), {{parallel_tuple_cost}} (0,1); bảng phải lớn hơn {{min_parallel_table_scan_size}} (8MB) |
| Node trong parallel portion | {{Parallel Seq Scan}}, {{Parallel Bitmap Heap Scan}}, {{Parallel Index Scan}} (chỉ btree), {{Parallel Hash Join}}; aggregate chia {{Partial Aggregate}} rồi {{Finalize Aggregate}} trên leader |
| GUC | {{max_parallel_workers_per_gather}} = 2, {{max_parallel_workers}} = 8, {{max_worker_processes}} = 8 (dùng chung cho mọi backend) |
| Hàm tuỳ chỉnh | mặc định là {{PARALLEL UNSAFE}} ⇒ planner phải chạy tuần tự; chỉ đánh dấu {{PARALLEL SAFE}} khi chắc chắn an toàn |
| Câu ghi dữ liệu hoặc khoá dòng | {{UPDATE}}/{{DELETE}}, câu có {{FOR UPDATE}}/{{FOR SHARE}}, hoặc CTE chứa câu ghi dữ liệu ⇒ không sinh plan song song |
| Aggregate có {{DISTINCT}}/{{ORDER BY}}, ordered-set aggregate, {{GROUPING SETS}} | không chia được bước aggregate (không có partial aggregate), dù phần quét vẫn có thể song song |
| Bảng nhỏ / {{LIMIT 5}} | chi phí setup worker đắt hơn lợi ích thu được |

- Plan song song nhưng **không lấy được worker** lúc chạy (hết {{max_worker_processes}}/{{max_parallel_workers}}) thì leader tự chạy phần dưới {{Gather}}: kết quả vẫn đúng mà bạn không được lợi gì.
- Override theo bảng khi bạn **đã đo**: {{ALTER TABLE sales SET (parallel_workers = 4);}}.
- Thúc planner dùng parallel hơn bằng cách giảm cost ({{SET parallel_setup_cost = 250;}}) – nhưng đó là can thiệp, phải kèm bằng chứng đo lường.

### Khi nào **không** nên ép song song
- Query trả vài nghìn dòng và đã chạy dưới ~100ms: overhead spawn + {{Gather}} có thể ăn hết phần lợi ích.
- Đĩa chậm hoặc IOPS có hạn: nhiều worker cùng đọc làm **tranh chấp** I/O, tổng thời gian tệ hơn.
- **Oversubscription**: 32 connection mỗi câu spawn 4 worker trên 8 core ⇒ hàng trăm process tranh CPU/đĩa, p99 tăng. Đây là tai nạn tôi thấy nhiều nhất khi team "bật parallel cho mọi thứ".

### Quy trình làm việc
1. {{EXPLAIN (ANALYZE, BUFFERS)}}: có node {{Gather}} không, {{Workers Launched}} bao nhiêu, thời gian node gốc là bao nhiêu.
2. Thử có kiểm soát: {{SET max_parallel_workers_per_gather = 4;}} rồi so {{actual time}}; không tốt hơn thì trả về mặc định, và xem {{pg_stat_activity}} để biết bao nhiêu worker đang chạy song song.
3. Nếu query chậm vì quét **quá nhiều dòng** thì parallel chỉ chia nỗi khổ – hướng đúng là thu hẹp dữ liệu: filter đúng cột, partition pruning, index, pre-aggregate.

### Lỗi hay gặp
1. **Hàm tự viết không khai báo PARALLEL SAFE**. Triệu chứng: query gọi hàm format/convert tự viết luôn chạy một worker dù bảng khổng lồ. Cách tránh: kiểm tra {{proparallel}} trong {{pg_proc}}; chỉ {{ALTER FUNCTION … PARALLEL SAFE}} khi hàm không ghi dữ liệu, không dùng biến session/temp table.
2. **Workers Launched nhỏ hơn Workers Planned**. Triệu chứng: plan đẹp trên staging nhưng production giờ cao điểm chậm vì hết worker trong pool. Cách tránh: theo dõi số worker đang chạy, cân đối {{max_parallel_workers}} với số core và số connection.
3. **Ép parallel toàn hệ thống** (đặt cost về 0, tăng workers_per_gather cho mọi session). Triệu chứng: CPU 100%, p99 của API OLTP tăng gấp đôi. Cách tránh: chỉ bật mức cao cho session/role chạy báo cáo ({{ALTER ROLE report_user SET max_parallel_workers_per_gather = 4;}}).
4. **Đọc báo cáo qua cursor/stream của JDBC**. Triệu chứng: plan không song song dù chạy tay thì có. Cách tránh: biết rằng query chạy qua cursor (ví dụ JDBC fetchSize với autocommit tắt) có thể không được dùng parallel; kiểm tra bằng {{auto_explain}} trên đúng đường đi của ứng dụng.

### Trả lời miệng 1 phút
"Parallel query trong PostgreSQL là quyết định dựa trên chi phí: planner so phương án tuần tự với phương án chia việc cho nhiều worker, có tính chi phí khởi động worker và chi phí chuyển từng dòng về leader qua node Gather; bảng nhỏ hơn min_parallel_table_scan_size hay query trả ít dòng thì tuần tự rẻ hơn. Có những thứ cấm song song: câu ghi dữ liệu, FOR UPDATE, hàm bị đánh dấu PARALLEL UNSAFE mà hàm tự viết mặc định là vậy, và một số aggregate không chia được. Khi chỉ thấy một worker, tôi kiểm tra plan có Gather không, Workers Launched bao nhiêu, hàm nào unsafe, rồi thử tăng max_parallel_workers_per_gather cho riêng session báo cáo và đo lại. Tôi không ép parallel cho hệ OLTP nhiều connection, vì oversubscription làm p99 tệ đi, và ưu tiên giảm lượng dữ liệu phải quét trước."

### Ví dụ đời thực
Hệ thống phân tích bán hàng chạy PostgreSQL 15 trên máy 8 vCPU, bảng {{sales}} 420 triệu dòng. **Triệu chứng:** báo cáo doanh thu tháng chạy 58–65 giây bằng 1 worker dù {{vmstat/top}} cho thấy còn ~4 core rảnh; sau khi một kỹ sư hạ tầng đặt {{parallel_setup_cost = 0}} và {{max_parallel_workers_per_gather = 8}} "cho nhanh", báo cáo giảm còn ~18 giây nhưng p99 của API đặt hàng (cùng cụm, 40 connection) tăng từ 180ms lên 750ms giờ cao điểm. **Điều tra:** {{EXPLAIN (ANALYZE)}} ban đầu không có {{Gather}} vì planner ước tính chi phí parallel cao hơn tuần tự và có một hàm {{format_region()}} tự viết mặc định {{PARALLEL UNSAFE}} ({{pg_proc.proparallel = 'u'}}) khiến phần lọc không chạy song song. Sau khi hạ cost về 0, {{pg_stat_activity}} cho thấy mỗi báo cáo xin 8 worker, 5–6 báo cáo đồng thời tạo hàng chục worker tranh 8 core với connection OLTP (oversubscription) và I/O đĩa bão hoà. **Nguyên nhân gốc:** (1) hàm UNSAFE + chi phí mặc định ngăn parallel đúng lúc; (2) ép parallel toàn hệ thống gây tranh chấp tài nguyên. **Cách xử lý:** đánh dấu {{ALTER FUNCTION format_region(...) PARALLEL SAFE}} (hàm thuần, không ghi dữ liệu); trả {{parallel_setup_cost}} về mặc định; chỉ đặt {{ALTER ROLE report_user SET max_parallel_workers_per_gather = 4}} cho user chạy báo cáo; giới hạn số báo cáo đồng thời ở tầng ứng dụng; cân nhắc pre-aggregate theo ngày cho truy vấn lặp lại. **Kết quả đo được:** báo cáo ổn định ~14–16 giây với {{Workers Launched = 4}}; p99 API đặt hàng trở về ~190ms; CPU không còn bão hoà giờ cao điểm.

### Trả lời mẫu khi phỏng vấn
"Parallel query trong PostgreSQL là quyết định dựa trên chi phí: planner so phương án tuần tự với phương án chia việc cho nhiều worker, có tính chi phí khởi động worker và chi phí chuyển từng dòng về leader qua node Gather; bảng nhỏ hơn min_parallel_table_scan_size hay query trả ít dòng thì tuần tự rẻ hơn. Có những thứ cấm song song: câu ghi dữ liệu, FOR UPDATE, hàm bị đánh dấu PARALLEL UNSAFE mà hàm tự viết mặc định là vậy, và một số aggregate không chia được. Khi chỉ thấy một worker, tôi kiểm tra plan có Gather không, Workers Launched bao nhiêu, hàm nào unsafe, rồi thử tăng max_parallel_workers_per_gather cho riêng session báo cáo và đo lại. Tôi không ép parallel cho hệ OLTP nhiều connection, vì oversubscription làm p99 tệ đi, và ưu tiên giảm lượng dữ liệu phải quét trước."
> Senior tip: "nhiều core rảnh" chưa bao giờ là lý do để ép parallel. Tôi từng chứng kiến đội hạ tầng đặt chi phí parallel về 0 cho hệ 32 connection trên 8 core ⇒ mỗi câu bung worker, tổng process vượt sức máy, p99 chậm gấp đôi. Nguyên tắc của tôi: đo bằng {{EXPLAIN (ANALYZE)}}, theo dõi số worker chạy đồng thời, và nhớ rằng parallel query là **thuật toán chia việc** chứ không phải đòn bẩy tăng tốc tất yếu.`,
  follow: [
    '{{Gather}} và {{Gather Merge}} khác nhau khi nào, vì sao cần bản merge?',
    'Khi nào thì việc đánh dấu hàm {{PARALLEL SAFE}} là sai lầm?'
  ],
  tags: ['parallel query', 'Gather', 'PostgreSQL', 'performance', 'planner'],
},
{
  id: 'sql-023',
  topic: 'sql',
  level: 'mid',
  q: 'Với bảng {{customer}} và {{orders}}, giải thích INNER/LEFT/FULL/CROSS JOIN bằng dữ liệu cụ thể thế nào? Vì sao báo cáo tổng tiền đơn và thanh toán theo khách bị gấp đôi khi join thêm {{payment}}, và sửa ra sao?',
  a: `**Tóm tắt:** JOIN ghép dòng của hai bảng theo điều kiện {{ON}}. INNER chỉ giữ cặp khớp; LEFT giữ **mọi** dòng bảng trái, phía phải không khớp thì điền NULL; FULL giữ cả hai phía; CROSS ghép mọi dòng với mọi dòng. Báo cáo bị gấp đôi vì join hai bảng con một-nhiều cùng lúc làm **nhân dòng** (fan-out): 2 đơn x 3 lần thanh toán = 6 dòng, SUM cộng lặp. Cách sửa: **gộp (aggregate) từng bảng con trước rồi mới join**.

### Hiểu nhanh
Hãy tưởng tượng hai danh sách giấy: danh sách khách và danh sách đơn. JOIN là việc bạn **ghim** mỗi tờ đơn vào đúng tờ khách của nó.
- INNER JOIN: chỉ giữ những tờ khách **có ghim** ít nhất một đơn.
- LEFT JOIN: giữ **mọi** tờ khách, ai không có đơn thì ghim một tờ trắng (NULL).
- CROSS JOIN: ghim **mọi** đơn vào **mọi** khách, kể cả không liên quan (thường là lỗi, trừ khi cố ý sinh tổ hợp như "mọi cửa hàng x mọi ngày").

### Thuật ngữ
- **Điều kiện join (ON)**: quy tắc quyết định hai dòng có "khớp" nhau không, ví dụ {{o.customer_id = c.id}}.
- **Quan hệ một-nhiều (1-n)**: một khách có nhiều đơn; join từ phía "1" sang phía "n" làm dòng phía "1" lặp lại.
- **Fan-out / nhân dòng**: số dòng sau join lớn hơn số thực thể bạn muốn đếm.
- **Anti-join**: tìm dòng **không** có cặp, ví dụ LEFT JOIN ... WHERE phải IS NULL hoặc NOT EXISTS.

### Dữ liệu mẫu và kết quả
~~~text
customer            orders
id | name           id | customer_id | amount
1  | An             10 | 1           | 100
2  | Bình           11 | 1           | 50
3  | Chi            12 | 9           | 70    <- khách 9 không tồn tại
~~~

| Loại join | Dòng kết quả | Giải thích |
|---|---|---|
| INNER | (An,10), (An,11) | chỉ cặp khớp; Bình, Chi, đơn 12 bị loại |
| LEFT (customer trái) | (An,10), (An,11), (Bình,NULL), (Chi,NULL) | giữ mọi khách |
| RIGHT | (An,10), (An,11), (NULL,12) | giữ mọi đơn; ít dùng, viết lại thành LEFT cho dễ đọc |
| FULL | 5 dòng: cả khách không đơn lẫn đơn mồ côi | dùng để đối soát hai nguồn |
| CROSS | 3 x 3 = 9 dòng | không có ON |

### Cơ chế nhân dòng từng bước
Bảng {{payment}}: An trả 3 lần (40, 40, 70). Câu sai:
~~~sql
SELECT c.name, SUM(o.amount) AS total_order, SUM(p.amount) AS total_paid
FROM customer c
JOIN orders  o ON o.customer_id = c.id
JOIN payment p ON p.customer_id = c.id     -- join bảng con thứ hai
GROUP BY c.name;
-- An: total_order = 450 (đúng 150), total_paid = 300 (đúng 150)
~~~
1. Join An với orders → 2 dòng (đơn 10, 11).
2. Mỗi dòng đó lại join với 3 payment → 2 x 3 = **6 dòng**.
3. SUM(o.amount) cộng mỗi đơn 3 lần: (100 + 50) x 3 = 450. SUM(p.amount) cộng mỗi payment 2 lần: 150 x 2 = 300.
4. Vì sao không báo lỗi: SQL đúng cú pháp, chỉ là dữ liệu bị lặp. Đây là lỗi "âm thầm" nguy hiểm nhất.

### Cách sửa: gộp trước, join sau
~~~sql
WITH o AS (SELECT customer_id, SUM(amount) AS total_order
           FROM orders GROUP BY customer_id),          -- mỗi khách 1 dòng
     p AS (SELECT customer_id, SUM(amount) AS total_paid
           FROM payment GROUP BY customer_id)          -- mỗi khách 1 dòng
SELECT c.name,
       COALESCE(o.total_order, 0) AS total_order,      -- khách chưa có đơn → 0
       COALESCE(p.total_paid, 0)  AS total_paid
FROM customer c
LEFT JOIN o ON o.customer_id = c.id
LEFT JOIN p ON p.customer_id = c.id;
~~~
Mỗi CTE trả tối đa **một dòng mỗi khách**, nên join 1-1 không còn nhân dòng. Có thể thay CTE bằng subquery tương quan trong SELECT nếu chỉ cần cho vài khách.

### Lỗi hay gặp
1. **Lọc bảng phải trong WHERE sau LEFT JOIN**. Triệu chứng: {{LEFT JOIN orders o ON ... WHERE o.status = 'PAID'}} làm mất khách không có đơn, LEFT biến thành INNER (vì NULL = 'PAID' không đúng). Cách tránh: đưa điều kiện vào {{ON o.customer_id = c.id AND o.status = 'PAID'}}.
2. **Join hai bảng con cùng lúc rồi SUM/COUNT**. Triệu chứng: số liệu gấp N lần, chỉ lộ ra khi đối chiếu với kế toán. Cách tránh: gộp trước, join sau; hoặc test bằng khách có nhiều dòng ở cả hai bảng.
3. **Vá bằng DISTINCT hay SUM(DISTINCT)**. Triệu chứng: hai đơn cùng 50 nghìn bị tính là một. Cách tránh: không dùng DISTINCT để che fan-out.
4. **Quên ON tạo CROSS JOIN ngầm** (cú pháp cũ {{FROM a, b}}). Triệu chứng: query chạy rất lâu, ra hàng triệu dòng. Cách tránh: luôn viết JOIN ... ON tường minh.
5. **MySQL không có FULL JOIN**. Cách tránh: LEFT JOIN UNION ALL phần chỉ có ở bảng phải.

### Trả lời miệng 1 phút
"INNER JOIN giữ các cặp khớp điều kiện ON, LEFT JOIN giữ mọi dòng bảng trái và điền NULL khi không khớp, FULL giữ cả hai phía, CROSS ghép mọi tổ hợp. Lỗi tôi gặp nhiều nhất là fan-out: join khách với hai bảng con một-nhiều như đơn hàng và thanh toán, số dòng thành tích của hai bên nên SUM bị nhân lên. Tôi sửa bằng cách gộp từng bảng con theo customer_id trong CTE trước, rồi mới LEFT JOIN vào bảng khách, kèm COALESCE về 0. Một bẫy khác là đặt điều kiện của bảng phải vào WHERE sau LEFT JOIN, làm nó thành INNER JOIN; điều kiện đó phải nằm trong ON."

### Ví dụ đời thực
Hệ thống bán lẻ có 1,2 triệu khách, 8 triệu đơn ({{orders}}) và 9,5 triệu lần thanh toán ({{payment}}, một đơn có thể trả nhiều lần). **Triệu chứng:** báo cáo "tổng đơn hàng và tổng đã thu theo khách" cho nhóm khách VIP hiển thị tổng doanh thu 4,8 tỷ đồng, trong khi sổ kế toán cùng kỳ chỉ ghi 1,5 tỷ; chênh lệch chỉ xuất hiện ở khách có nhiều đơn và nhiều lần thanh toán. **Điều tra:** chạy câu SQL báo cáo với {{COUNT(*)}} trước {{GROUP BY}} thấy số dòng tăng vọt (một khách 2 đơn x 3 lần thanh toán ra 6 dòng); dùng {{EXPLAIN (ANALYZE)}} xác nhận nested loop/ hash join tạo fan-out, không có lỗi cú pháp. So sánh tổng từng bảng riêng: {{SUM(orders.amount)}} và {{SUM(payment.amount)}} đều khớp kế toán. **Nguyên nhân gốc:** câu báo cáo {{JOIN orders}} rồi {{JOIN payment}} cùng lúc vào {{customer}}, làm nhân dòng 1-n x 1-n nên {{SUM}} cộng lặp. **Cách xử lý:** viết lại theo mẫu "gộp trước, join sau": CTE {{o}} {{GROUP BY customer_id}} ra {{total_order}}, CTE {{p}} ra {{total_paid}} (mỗi khách 1 dòng), rồi {{LEFT JOIN}} hai CTE vào {{customer}} với {{COALESCE(..., 0)}}. **Kết quả đo được:** số liệu khớp 100% với kế toán; thời gian chạy trên 8 triệu đơn giảm từ ~18 giây xuống ~2,4 giây vì bỏ được bước nhân dòng trung gian; thêm kiểm thử tự động so {{SUM}} trước/sau join cho 5 khách mẫu có nhiều đơn/thanh toán.

### Trả lời mẫu khi phỏng vấn
"INNER JOIN giữ các cặp khớp điều kiện ON, LEFT JOIN giữ mọi dòng bảng trái và điền NULL khi không khớp, FULL giữ cả hai phía, CROSS ghép mọi tổ hợp. Lỗi tôi gặp nhiều nhất là fan-out: join khách với hai bảng con một-nhiều như đơn hàng và thanh toán, số dòng thành tích của hai bên nên SUM bị nhân lên. Tôi sửa bằng cách gộp từng bảng con theo customer_id trong CTE trước, rồi mới LEFT JOIN vào bảng khách, kèm COALESCE về 0. Một bẫy khác là đặt điều kiện của bảng phải vào WHERE sau LEFT JOIN, làm nó thành INNER JOIN; điều kiện đó phải nằm trong ON."
> Senior tip: khi review một báo cáo tài chính, tôi luôn hỏi "mỗi dòng kết quả đại diện cho cái gì?" (grain) rồi đếm {{COUNT(*)}} trước và sau mỗi JOIN. Nếu số dòng tăng mà grain không đổi thì chắc chắn có fan-out. Thói quen 30 giây này bắt được phần lớn lỗi báo cáo lệch số mà unit test không thấy.`,
  follow: [
    'Vì sao đặt điều kiện của bảng phải trong WHERE lại biến LEFT JOIN thành INNER JOIN?',
    'Khi nào bạn thực sự cần CROSS JOIN trong báo cáo?',
    'Làm sao giả lập FULL OUTER JOIN trên MySQL?'
  ],
  tags: ['JOIN', 'LEFT JOIN', 'fan-out', 'GROUP BY', 'báo cáo', 'core']
},
{
  id: 'sql-024',
  topic: 'sql',
  level: 'mid',
  q: 'Java kiểm tra email chưa tồn tại rồi mới INSERT nhưng production vẫn trùng email, đơn hàng trỏ tới khách đã xóa. Vì sao kiểm tra ở app không đủ, và bạn dùng các constraint DB thế nào để database tự bảo vệ?',
  a: `**Tóm tắt:** Kiểm tra "đọc rồi mới ghi" ở Java có **khe hở thời gian**: hai request cùng đọc thấy "chưa có", cùng INSERT, thế là trùng. Constraint trong database được kiểm tra **ngay lúc ghi, có khoá**, nên không thể bị vượt qua dù có bao nhiêu instance hay script chạy tay. Quy tắc: luật dữ liệu bất biến (duy nhất, tham chiếu, miền giá trị) để DB đảm bảo; Java chỉ kiểm tra trước để báo lỗi thân thiện và **bắt exception** từ DB.

### Hiểu nhanh
Kiểm tra ở Java giống nhân viên lễ tân **nhìn sổ** xem phòng 12 còn trống không rồi mới đưa chìa. Hai lễ tân cùng nhìn sổ cùng lúc, cùng thấy trống, cùng đưa chìa: hai khách một phòng. Constraint giống **ổ khoá của chính căn phòng**: chỉ một chìa mở được, ai đến sau sẽ bị từ chối, không phụ thuộc lễ tân cẩn thận hay không.

### Thuật ngữ
- **PRIMARY KEY**: định danh duy nhất của dòng, ngầm định UNIQUE + NOT NULL, có index.
- **UNIQUE**: không cho hai dòng trùng giá trị trên cột (hoặc bộ cột); DB tạo unique index để kiểm tra nhanh.
- **FOREIGN KEY (FK)**: giá trị cột phải tồn tại ở bảng cha; chặn "đơn hàng mồ côi".
- **CHECK**: biểu thức phải đúng với mọi dòng, ví dụ {{amount > 0}}.
- **Race condition**: kết quả sai do hai luồng xen kẽ nhau đúng lúc.

### Vì sao check-then-insert thất bại: từng bước
~~~seq
title: Race condition khi check-then-insert
actors: Request A | Request B | DB
Request A -> DB: SELECT email (0 hàng)
Request B -> DB: SELECT email (0 hàng)
Request A -> DB: INSERT email (ok)
Request B -> DB: INSERT email
DB --> Request B: duplicate key
~~~
Dù dùng {{@Transactional}}, ở mức READ COMMITTED mặc định cả hai vẫn không nhìn thấy dòng chưa commit của nhau, nên vẫn trùng. Có UNIQUE thì ở t4, DB phát hiện key đã có (hoặc đang chờ A commit rồi kiểm tra), và B nhận lỗi {{duplicate key value violates unique constraint}} (PostgreSQL, SQLSTATE 23505).

### Khai báo constraint
~~~sql
CREATE TABLE customer (
  id     BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email  VARCHAR(255) NOT NULL,
  status VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE'
         CHECK (status IN ('ACTIVE', 'LOCKED', 'CLOSED')),
  CONSTRAINT uq_customer_email UNIQUE (email)     -- đặt tên để log lỗi dễ đọc
);
CREATE TABLE orders (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id BIGINT NOT NULL REFERENCES customer(id) ON DELETE RESTRICT,
  amount      NUMERIC(12,2) NOT NULL CHECK (amount > 0)
);
CREATE INDEX idx_orders_customer ON orders(customer_id);  -- PostgreSQL KHÔNG tự tạo
~~~

### Chọn hành vi ON DELETE
| Tuỳ chọn | Khi xoá khách | Dùng khi |
|---|---|---|
| RESTRICT / NO ACTION (mặc định) | báo lỗi nếu còn đơn | dữ liệu tài chính, không bao giờ xoá dây chuyền |
| CASCADE | xoá luôn mọi đơn | dữ liệu con vô nghĩa khi mất cha (ví dụ dòng giỏ hàng) |
| SET NULL | đặt customer_id = NULL | quan hệ tuỳ chọn |

### Bắt lỗi trong Spring
~~~java
try {
    customerRepository.saveAndFlush(c);           // flush để lỗi nổ ngay tại đây
} catch (DataIntegrityViolationException e) {     // Spring dịch lỗi 23505 thành exception này
    throw new EmailAlreadyUsedException(c.getEmail());  // trả 409 cho client
}
~~~
Vẫn nên kiểm tra trước bằng SELECT để báo lỗi đẹp trong trường hợp thường; UNIQUE là **lưới an toàn** cho trường hợp đua nhau.

### Lỗi hay gặp
1. **Không index cột FK trên PostgreSQL**. Triệu chứng: xoá một khách chậm vài giây vì DB phải quét toàn bảng orders để kiểm tra; JOIN theo customer_id cũng chậm. Cách tránh: tạo index cho cột FK (MySQL InnoDB tự tạo, PostgreSQL thì không).
2. **Email trùng khác hoa thường** ({{An@x.com}} và {{an@x.com}}). Cách tránh: chuẩn hoá về chữ thường trước khi lưu, hoặc unique index trên {{lower(email)}}.
3. **UNIQUE cho phép nhiều NULL**. Triệu chứng: cột tax_code UNIQUE nhưng có nhiều dòng NULL. Đây là hành vi chuẩn; nếu muốn chặn, thêm NOT NULL hoặc PostgreSQL 15+ dùng {{UNIQUE NULLS NOT DISTINCT}}.
4. **Thêm FK vào bảng lớn đang chạy**. Triệu chứng: lệnh khoá bảng lâu để kiểm tra toàn bộ dữ liệu cũ. Cách tránh (PostgreSQL): {{ADD CONSTRAINT ... NOT VALID}} rồi {{VALIDATE CONSTRAINT}} riêng, bước sau chỉ cần khoá nhẹ.
5. **Tin rằng CHECK chạy trên MySQL cũ**. MySQL trước 8.0.16 đọc cú pháp CHECK nhưng bỏ qua; kiểm tra phiên bản.

### Trả lời miệng 1 phút
"Kiểm tra tồn tại rồi mới insert ở tầng Java có khe hở: hai request trên hai pod cùng đọc thấy chưa có rồi cùng insert. Chỉ database mới kiểm tra được ở đúng thời điểm ghi, có khoá, nên tôi đặt UNIQUE cho email, FOREIGN KEY cho quan hệ cha con, CHECK cho miền giá trị và NOT NULL cho cột bắt buộc. Java vẫn kiểm tra trước để báo lỗi thân thiện, nhưng luôn bắt DataIntegrityViolationException và trả 409. Trên PostgreSQL tôi nhớ tạo index cho cột FK vì nó không tự tạo, và chọn ON DELETE RESTRICT cho dữ liệu tài chính."

### Ví dụ đời thực
Một nền tảng thương mại điện tử chạy 6 pod Spring Boot sau load balancer. **Triệu chứng:** trong chiến dịch flash sale, bộ phận chăm sóc khách hàng báo có 37 cặp tài khoản cùng địa chỉ email (chữ hoa/thường khác nhau hoặc trùng hệt), và một job đối soát phát hiện 124 đơn hàng có {{customer_id}} trỏ tới khách đã bị xoá. **Điều tra:** truy vấn {{SELECT lower(email), COUNT(*) FROM customer GROUP BY 1 HAVING COUNT(*) > 1}} xác nhận trùng; log ứng dụng (trace id theo thời gian) cho thấy hai request đăng ký cùng email đến hai pod cách nhau ~15ms, cả hai log "email chưa tồn tại" rồi đều {{INSERT}} thành công; bảng {{customer.email}} không có unique index. Đơn hàng mồ côi đến từ một script vận hành xoá khách trực tiếp bằng SQL mà không có FK chặn. **Nguyên nhân gốc:** logic check-then-insert ở Java có race condition, và luật dữ liệu (duy nhất, tham chiếu) không được DB đảm bảo. **Cách xử lý:** (1) chuẩn hoá email về chữ thường trong code, gộp/xoá dữ liệu trùng có kiểm soát; (2) {{CREATE UNIQUE INDEX CONCURRENTLY uq_customer_email ON customer (lower(email));}}; (3) thêm FK {{orders.customer_id REFERENCES customer(id) ON DELETE RESTRICT}} bằng {{NOT VALID}} rồi {{VALIDATE CONSTRAINT}} để tránh khoá bảng lâu; (4) {{saveAndFlush}} và bắt {{DataIntegrityViolationException}} (SQLSTATE 23505/23503) trả HTTP 409/422. **Kết quả đo được:** trong 30 ngày sau, không còn bản ghi trùng email; job đối soát báo 0 đơn mồ côi; p99 API đăng ký không đổi (unique index check thêm < 1ms trên bảng 12 triệu dòng).

### Trả lời mẫu khi phỏng vấn
"Kiểm tra tồn tại rồi mới insert ở tầng Java có khe hở: hai request trên hai pod cùng đọc thấy chưa có rồi cùng insert. Chỉ database mới kiểm tra được ở đúng thời điểm ghi, có khoá, nên tôi đặt UNIQUE cho email, FOREIGN KEY cho quan hệ cha con, CHECK cho miền giá trị và NOT NULL cho cột bắt buộc. Java vẫn kiểm tra trước để báo lỗi thân thiện, nhưng luôn bắt DataIntegrityViolationException và trả 409. Trên PostgreSQL tôi nhớ tạo index cho cột FK vì nó không tự tạo, và chọn ON DELETE RESTRICT cho dữ liệu tài chính."
> Senior tip: constraint là "unit test chạy mãi mãi trên production": nó chặn cả script sửa tay của DBA, job import, service khác dùng chung DB. Ở các dự án tôi review, gần như mọi lần dữ liệu bẩn (trùng, mồ côi, số âm) đều truy ra được một bảng thiếu constraint vì "đã kiểm tra trong code rồi".`,
  follow: [
    'Vì sao {{@Transactional}} ở READ COMMITTED không ngăn được việc insert trùng?',
    'Khi nào chọn ON DELETE CASCADE, khi nào RESTRICT?',
    'Thêm UNIQUE vào bảng đã có dữ liệu trùng thì bạn làm thế nào?'
  ],
  tags: ['constraint', 'UNIQUE', 'foreign key', 'CHECK', 'race condition', 'data integrity', 'core']
},
{
  id: 'sql-025',
  topic: 'sql',
  level: 'mid',
  q: 'Thiết kế bảng giao dịch ví điện tử: cột tiền nên dùng kiểu gì và vì sao không FLOAT/DOUBLE? Cột thời gian chọn {{timestamp}} hay {{timestamptz}} (PostgreSQL), {{DATETIME}} hay {{TIMESTAMP}} (MySQL), và map sang kiểu Java nào?',
  a: `**Tóm tắt:** Tiền dùng {{NUMERIC(p,s)}}/{{DECIMAL(p,s)}} (số thập phân chính xác) và {{BigDecimal}} trong Java; FLOAT/DOUBLE lưu số nhị phân gần đúng nên 0.1 + 0.2 không bằng 0.3. Thời điểm xảy ra sự kiện (giao dịch, đăng nhập) trên PostgreSQL dùng {{timestamptz}}, map sang {{Instant}}/{{OffsetDateTime}}; {{timestamp}} không múi giờ chỉ dành cho "giờ trên đồng hồ treo tường" như giờ mở cửa. Trên MySQL, TIMESTAMP tự đổi theo múi giờ nhưng chỉ tới năm 2038, DATETIME không đổi múi giờ: hay chọn DATETIME và quy ước luôn lưu UTC.

### Hiểu nhanh
- FLOAT giống **cân điện tử làm tròn**: đủ tốt để cân rau, nhưng ngân hàng cộng 1 triệu lần sai số nhỏ thì lệch tiền thật.
- NUMERIC giống **đếm tiền bằng tay**: từng đồng chính xác, chậm hơn chút nhưng không bao giờ lệch.
- {{timestamptz}} giống ghi **"lúc 3:00 giờ quốc tế"**: ai ở múi giờ nào đọc cũng quy đổi đúng. {{timestamp}} giống ghi **"lúc 10 giờ"** mà không nói ở đâu: người Hà Nội và người London hiểu khác nhau.

### Thuật ngữ
- **Precision (p)**: tổng số chữ số; **scale (s)**: số chữ số sau dấu phẩy. {{NUMERIC(19,4)}} chứa tối đa 15 chữ số phần nguyên, 4 chữ số lẻ.
- **Floating point (IEEE 754)**: lưu số dạng nhị phân với phần định trị và số mũ; nhiều số thập phân (0.1) không biểu diễn chính xác được.
- **UTC**: giờ chuẩn quốc tế, không có giờ mùa hè.
- **Session time zone**: múi giờ của kết nối, DB dùng để hiển thị và quy đổi.

### Vì sao FLOAT sai với tiền
~~~sql
SELECT 0.1::float8 + 0.2::float8 = 0.3::float8;   -- false (0.30000000000000004)
SELECT 0.1::numeric + 0.2::numeric = 0.3;         -- true
~~~
1. 0.1 trong hệ nhị phân là số vô hạn tuần hoàn (giống 1/3 = 0.333... trong hệ thập phân).
2. DOUBLE chỉ giữ 53 bit, nên phải làm tròn, sai số khoảng 1e-17.
3. Cộng dồn hàng triệu giao dịch, so sánh bằng ({{=}}) và làm tròn khi xuất hoá đơn sẽ lệch vài đồng, đủ để đối soát thất bại.
NUMERIC lưu **từng chữ số thập phân**, phép cộng trừ chính xác tuyệt đối; đổi lại tính toán chậm hơn số thực, nhưng với nghiệp vụ tiền thì không đáng kể.

### timestamptz thực sự lưu gì
~~~sql
SET TIME ZONE 'Asia/Ho_Chi_Minh';
INSERT INTO tx(created_at) VALUES ('2026-03-01 10:00:00+07');
-- PostgreSQL quy đổi và lưu 03:00 UTC (không lưu chữ "+07")
SET TIME ZONE 'UTC';
SELECT created_at FROM tx;      -- 2026-03-01 03:00:00+00, vẫn là cùng một thời điểm
~~~
Với cột {{timestamp}} (không múi giờ), DB lưu nguyên "10:00" và **không biết** đó là giờ Việt Nam; server ứng dụng chạy UTC đọc ra sẽ hiểu sai 7 tiếng.

### Bảng chọn kiểu
| Dữ liệu | PostgreSQL | MySQL | Java |
|---|---|---|---|
| Tiền | NUMERIC(19,4) | DECIMAL(19,4) | BigDecimal |
| Thời điểm sự kiện | timestamptz | DATETIME(6) lưu UTC (hoặc TIMESTAMP nếu chắc chắn trước 2038) | Instant / OffsetDateTime |
| Ngày sinh, ngày hiệu lực | date | DATE | LocalDate |
| Giờ mở cửa hằng ngày | time | TIME | LocalTime |
| Chuỗi | text hoặc varchar(n) | VARCHAR(n) | String |

PostgreSQL: {{text}} và {{varchar(n)}} có hiệu năng như nhau; {{n}} chỉ là ràng buộc độ dài. MySQL TIMESTAMP lưu UTC và đổi theo {{time_zone}} của session, giới hạn tới 2038-01-19.

### Phía Java
~~~java
BigDecimal fee = new BigDecimal("0.1");            // dùng String, KHÔNG dùng new BigDecimal(0.1)
BigDecimal total = amount.add(fee)
        .setScale(0, RoundingMode.HALF_UP);        // VND không có số lẻ: làm tròn rõ ràng
boolean same = a.compareTo(b) == 0;                // 2.0 và 2.00: equals() trả false!
Instant createdAt = Instant.now();                 // lưu vào timestamptz
~~~
Đặt {{spring.jpa.properties.hibernate.jdbc.time_zone=UTC}} và chạy JVM với {{-Duser.timezone=UTC}} để mọi tầng thống nhất; chỉ đổi sang giờ Việt Nam ở tầng hiển thị.

### Lỗi hay gặp
1. **Dùng double cho tiền trong entity**. Triệu chứng: tổng cuối ngày lệch vài đồng so với ngân hàng. Cách tránh: NUMERIC + BigDecimal ở mọi tầng, kể cả JSON (gửi dạng chuỗi hoặc số nguyên đơn vị nhỏ nhất).
2. **new BigDecimal(0.1)**. Triệu chứng: giá trị thành 0.1000000000000000055511151231257827. Cách tránh: {{new BigDecimal("0.1")}} hoặc {{BigDecimal.valueOf(0.1)}}.
3. **Cột timestamp không múi giờ + server khác múi giờ**. Triệu chứng: báo cáo "giao dịch trong ngày" thiếu 7 tiếng. Cách tránh: timestamptz, mọi server chạy UTC.
4. **Scale quá nhỏ**. Triệu chứng: tỉ giá, lãi suất bị cắt mất số lẻ. Cách tránh: tiền 2–4 số lẻ, tỉ giá/lãi suất 6–8 số lẻ.

### Trả lời miệng 1 phút
"Với tiền tôi dùng NUMERIC hoặc DECIMAL có precision và scale rõ ràng, map sang BigDecimal, vì FLOAT và DOUBLE lưu số nhị phân gần đúng nên 0.1 cộng 0.2 không bằng 0.3, cộng dồn sẽ lệch tiền. Trong Java tôi tạo BigDecimal từ chuỗi, so sánh bằng compareTo và làm tròn có RoundingMode rõ ràng. Với thời điểm sự kiện trên PostgreSQL tôi dùng timestamptz, nó quy đổi và lưu theo UTC nên đúng với mọi múi giờ, map sang Instant hoặc OffsetDateTime. Trên MySQL tôi thường dùng DATETIME và quy ước lưu UTC, vì TIMESTAMP chỉ tới năm 2038. Toàn hệ thống chạy UTC, chỉ đổi múi giờ khi hiển thị."

### Ví dụ đời thực
Hệ thống ví điện tử xử lý khoảng 20.000 giao dịch nạp/rút mỗi ngày. Cột amount dùng DOUBLE PRECISION, cột created_at dùng timestamp không múi giờ. Một sáng, báo cáo doanh thu hôm nay là 498.872.000 VND, lệch 123.000 VND so với đối chiếu ngân hàng. Điều tra bằng:

~~~sql
SELECT SUM(amount) FROM tx WHERE created_at::date = CURRENT_DATE;
SELECT amount FROM tx WHERE amount IS DISTINCT FROM ROUND(amount::numeric, 2) LIMIT 5;
~~~

Nhìn thấy số kỳ lạ như 50000.0000000001: FLOAT lưu nhị phân gần đúng, không chính xác. Cùng lúc, báo cáo thiếu toàn bộ giao dịch từ 17:00 đến 24:00 giờ Việt Nam, vì timestamp lưu "10:00" không ghi múi giờ trong khi app chạy UTC. Xử lý: thêm cột amount_new NUMERIC(19,4), copy và làm tròn HALF_UP, đổi tên cột; đổi created_at sang timestamptz, đặt {{-Duser.timezone=UTC}} cho JVM. Sau khi chạy lại, báo cáo khớp ngân hàng sai số 0 đồng và khung 24 giờ đầy đủ. Bảng lớn nên đổi kiểu (ghi cột mới theo lô) vào giờ ít truy cập.

### Trả lời mẫu khi phỏng vấn
"Với tiền tôi dùng NUMERIC hoặc DECIMAL có precision và scale rõ ràng, map sang BigDecimal, vì FLOAT và DOUBLE lưu số nhị phân gần đúng nên 0.1 cộng 0.2 không bằng 0.3, cộng dồn sẽ lệch tiền. Trong Java tôi tạo BigDecimal từ chuỗi, so sánh bằng compareTo và làm tròn có RoundingMode rõ ràng. Với thời điểm sự kiện trên PostgreSQL tôi dùng timestamptz, nó quy đổi và lưu theo UTC nên đúng với mọi múi giờ, map sang Instant hoặc OffsetDateTime. Trên MySQL tôi thường dùng DATETIME và quy ước lưu UTC, vì TIMESTAMP chỉ tới năm 2038. Toàn hệ thống chạy UTC, chỉ đổi múi giờ khi hiển thị."
> Senior tip: hãy quyết định kiểu dữ liệu tiền **một lần cho cả công ty** (ví dụ NUMERIC(19,4), làm tròn HALF_UP ở bước xuất hoá đơn) và ghi vào guideline. Lệch kiểu giữa các service (một bên double, một bên decimal) là nguồn gốc của những sự cố đối soát lệch vài đồng mỗi ngày, rất tốn thời gian để truy ra.`,
  follow: [
    'Vì sao {{new BigDecimal(0.1)}} cho kết quả lạ, còn {{BigDecimal.valueOf(0.1)}} thì không?',
    'timestamptz có lưu múi giờ gốc của client không? Nếu cần biết giờ địa phương lúc giao dịch thì lưu thêm gì?',
    'Khi nào lưu tiền dạng số nguyên (đơn vị nhỏ nhất) thay vì NUMERIC?'
  ],
  tags: ['NUMERIC', 'DECIMAL', 'BigDecimal', 'timestamptz', 'time zone', 'kiểu dữ liệu', 'core']
},
{
  id: 'sql-026',
  topic: 'sql',
  level: 'mid',
  q: 'Trong PostgreSQL, INSERT thứ hai lỗi thì các câu sau đều bị báo transaction đã aborted. autocommit, BEGIN/COMMIT/ROLLBACK, SAVEPOINT hoạt động thế nào, khác MySQL ra sao, và vì sao không nên mở transaction quá lâu?',
  a: `**Tóm tắt:** Mặc định mỗi câu SQL tự là một transaction (autocommit). {{BEGIN}} mở transaction nhiều câu, {{COMMIT}} ghi vĩnh viễn, {{ROLLBACK}} huỷ tất cả. PostgreSQL coi **một lỗi bất kỳ** làm hỏng cả transaction: các câu sau bị từ chối cho tới khi ROLLBACK (hoặc ROLLBACK TO SAVEPOINT). MySQL InnoDB với đa số lỗi chỉ huỷ **câu bị lỗi**, transaction vẫn tiếp tục (trừ deadlock: huỷ cả transaction). Transaction mở lâu giữ khoá, chặn người khác và cản dọn dẹp dữ liệu cũ, nên phải giữ transaction ngắn.

### Hiểu nhanh
Transaction giống **giỏ hàng khi đi siêu thị**: bạn bỏ nhiều món vào giỏ (nhiều câu SQL), tới quầy mới thanh toán một lần (COMMIT) hoặc bỏ cả giỏ lại (ROLLBACK). Autocommit giống **mua từng món, trả tiền ngay từng món**. SAVEPOINT giống **đánh dấu "từ đây trở đi"**: món nào bỏ sau dấu đó có thể trả lại mà không phải bỏ cả giỏ. Còn transaction mở lâu giống người **đứng chắn ở quầy thanh toán** để nghe điện thoại: cả hàng phía sau phải chờ.

### Thuật ngữ
- **Autocommit**: chế độ mỗi câu lệnh tự commit; JDBC bật mặc định, Spring {{@Transactional}} tắt nó trong phạm vi method.
- **SAVEPOINT**: điểm mốc bên trong transaction để rollback một phần.
- **Idle in transaction**: kết nối đã BEGIN nhưng đang không chạy câu nào (thường do code gọi API ngoài giữa transaction).
- **MVCC**: cơ chế giữ nhiều phiên bản dòng để người đọc không chặn người ghi; phiên bản cũ chỉ được dọn khi không còn transaction nào cần.

### Cơ chế từng bước trên PostgreSQL
~~~sql
BEGIN;
INSERT INTO account(id, balance) VALUES (1, 100);   -- ok
INSERT INTO account(id, balance) VALUES (1, 200);   -- ERROR: duplicate key
SELECT * FROM account;                              -- ERROR: current transaction is aborted
COMMIT;                                             -- PostgreSQL thực ra làm ROLLBACK
~~~
1. Lỗi ở câu thứ hai: PostgreSQL đánh dấu transaction là **aborted**.
2. Vì sao chặn mọi câu sau: DB không biết câu lỗi đã làm được một nửa hay chưa, nên chọn an toàn: không cho phép tiếp tục trên trạng thái có thể không nhất quán.
3. Lệnh COMMIT lúc này trả về ROLLBACK; câu INSERT đầu tiên **cũng mất**.

Muốn bỏ qua lỗi một câu mà giữ phần trước, dùng SAVEPOINT:
~~~sql
BEGIN;
INSERT INTO account VALUES (1, 100);
SAVEPOINT before_dup;
INSERT INTO account VALUES (1, 200);       -- lỗi
ROLLBACK TO SAVEPOINT before_dup;          -- quay về mốc, transaction sống lại
COMMIT;                                    -- dòng (1, 100) được lưu
~~~

### PostgreSQL vs MySQL khi có lỗi
| Tình huống | PostgreSQL | MySQL InnoDB |
|---|---|---|
| Lỗi duplicate key, sai kiểu | cả transaction aborted | chỉ câu đó bị huỷ, transaction tiếp tục |
| Deadlock | huỷ transaction bị chọn | huỷ cả transaction bị chọn |
| DDL (ALTER TABLE) trong transaction | có thể rollback | tự commit ngầm, không rollback được |

Hệ quả cho MySQL: code bắt exception rồi vẫn COMMIT sẽ lưu **một nửa** công việc. Trong Spring, exception unchecked thoát khỏi method {{@Transactional}} sẽ rollback cả hai DB, đó là cách an toàn.

### Vì sao transaction dài nguy hiểm
~~~java
@Transactional
public void checkout(Long orderId) {
    Order o = orderRepo.findByIdForUpdate(orderId);  // khoá dòng đơn hàng
    paymentClient.charge(o);                          // gọi API ngoài 5 giây!
    o.markPaid();                                     // khoá bị giữ suốt 5 giây
}
~~~
- **Khoá bị giữ**: request khác cùng đơn hàng phải chờ, pool kết nối cạn dần.
- **Cản dọn dẹp**: PostgreSQL không VACUUM được các phiên bản dòng cũ mà transaction này còn "nhìn thấy", bảng phình to; MySQL thì undo log tăng.
- Cách sửa: gọi API ngoài **trước hoặc sau** transaction, transaction chỉ bao các câu SQL.

### Lỗi hay gặp
1. **Bắt exception rồi chạy tiếp trong cùng transaction PostgreSQL**. Triệu chứng: lỗi "current transaction is aborted" ở câu sau, che mất lỗi gốc. Cách tránh: đọc lỗi **đầu tiên** trong log; dùng savepoint hoặc tách transaction nếu cần bỏ qua lỗi.
2. **Gọi HTTP, gửi email trong {{@Transactional}}**. Triệu chứng: nhiều kết nối "idle in transaction" trong {{pg_stat_activity}}. Cách tránh: đưa I/O ngoài ra khỏi transaction; đặt {{idle_in_transaction_session_timeout}} làm lưới an toàn.
3. **Quên COMMIT khi chạy tay trên DBeaver/psql** (đã tắt autocommit). Triệu chứng: bảng bị khoá, ứng dụng treo. Cách tránh: luôn kết thúc bằng COMMIT/ROLLBACK, kiểm tra pg_stat_activity.
4. **Tin rằng ALTER TABLE trên MySQL rollback được**. Cách tránh: migration DDL tách riêng, có kế hoạch quay lui.

### Trả lời miệng 1 phút
"Mỗi câu SQL mặc định là một transaction nhờ autocommit; BEGIN mở transaction nhiều câu, COMMIT lưu, ROLLBACK huỷ. Trên PostgreSQL, chỉ cần một câu lỗi là cả transaction ở trạng thái aborted, mọi câu sau bị từ chối và COMMIT thực chất thành ROLLBACK; muốn bỏ qua lỗi một câu thì dùng SAVEPOINT. MySQL InnoDB thì đa số lỗi chỉ huỷ câu đó, nên nếu code nuốt exception rồi commit sẽ lưu một nửa công việc. Tôi giữ transaction ngắn, không gọi API ngoài bên trong, vì transaction dài giữ khoá, làm cạn pool và cản PostgreSQL dọn dữ liệu cũ."

### Ví dụ đời thực
Trang thanh toán đơn hàng xử lý khoảng 300 đơn/giờ. Code dùng {{@Transactional}} bao lấy cả việc ghi đơn và gọi API cổng thanh toán. Một buổi chiều, khách bấm "Thanh toán", màn hình trắng, tiền đã trừ nhưng đơn không tạo. Log PostgreSQL lặp lại:

current transaction is aborted, commands ignored until end of transaction block

Điều tra bằng:

~~~sql
SELECT pid, state, query_start FROM pg_stat_activity WHERE state = 'idle in transaction';
~~~

Nhìn thấy 40 kết nối ở trạng thái "idle in transaction", mỗi kết nối khoá một dòng đơn hàng. Nguyên nhân: câu SQL thứ hai bị lỗi (ví dụ vi phạm khóa ngoại), code bắt exception rồi vẫn chạy câu tiếp theo trong cùng transaction; PostgreSQL coi toàn bộ transaction đã hỏng và từ chối mọi câu lệnh cho tới khi ROLLBACK. Gọi API bên ngoài 5 giây trong transaction cũng giữ khoá dòng hàng ngàn milliseconds. Xử lý: tách gọi API ra ngoài transaction, bắt lỗi sớm rồi ROLLBACK thay vì chạy tiếp, đặt {{idle_in_transaction_session_timeout = '5min'}} làm lưới an toàn. Tuần sau, số kết nối idle giảm từ 40 về 0.

### Trả lời mẫu khi phỏng vấn
"Autocommit là chế độ mặc định: mỗi câu SQL tự là một transaction. Khi cần nhiều câu nhất quán, tôi dùng BEGIN mở transaction, COMMIT để lưu vĩnh viễn, ROLLBACK để huỷ tất cả. Điểm khác biệt quan trọng: trên PostgreSQL, chỉ cần một câu lỗi là cả transaction vào trạng thái aborted, mọi câu sau bị từ chối cho tới khi ROLLBACK; MySQL InnoDB thì đa số lỗi chỉ huỷ câu đó, transaction vẫn tiếp tục, nên nếu code nuốt exception rồi commit sẽ lưu một nửa công việc. Để bỏ qua lỗi một câu mà giữ phần trước, tôi dùng SAVEPOINT. Tôi luôn giữ transaction ngắn, không gọi API ngoài bên trong, vì transaction dài giữ khoá, làm cạn pool kết nối và cản PostgreSQL dọn dữ liệu cũ qua VACUUM. Trên production, tôi theo dõi kết nối idle in transaction và đặt idle_in_transaction_session_timeout làm lưới an toàn."
> Senior tip: thêm cảnh báo trên metric "transaction lâu nhất đang mở" (tính từ {{xact_start}} trong {{pg_stat_activity}}). Ở một hệ thống tôi từng xử lý, một job báo cáo giữ transaction 6 tiếng làm bảng đơn hàng phình gấp 3 lần vì VACUUM không dọn được; cảnh báo ở ngưỡng 5 phút sẽ bắt được ngay từ đầu.`,
  follow: [
    'Spring {{@Transactional}} bật/tắt autocommit thế nào trên connection lấy từ HikariCP?',
    'Khi nào nên dùng SAVEPOINT (hoặc propagation NESTED) trong code Java?',
    'Bạn tìm và xử lý một kết nối "idle in transaction" đang giữ khoá trên production thế nào?'
  ],
  tags: ['transaction', 'autocommit', 'SAVEPOINT', 'PostgreSQL', 'MySQL', 'idle in transaction']
},
{
  id: 'sql-027',
  topic: 'sql',
  level: 'mid',
  q: 'Đơn hàng nằm ở {{orders}} (6 tháng gần nhất) và {{orders_archive}} (cũ hơn). Gộp hai bảng, tìm khách mua cả 2025 lẫn 2026 và khách mua 2025 chưa quay lại 2026 thế nào bằng UNION, UNION ALL, INTERSECT, EXCEPT? Khác nhau ra sao, bẫy nào hay gặp?',
  a: `**Tóm tắt:** Các phép tập hợp ghép **kết quả của hai câu SELECT** theo chiều dọc (chồng dòng lên nhau), khác JOIN ghép theo chiều ngang. {{UNION ALL}} nối hai kết quả, giữ nguyên dòng trùng, rẻ nhất; {{UNION}} nối rồi **loại trùng** (tốn sort/hash); {{INTERSECT}} lấy dòng có ở **cả hai**; {{EXCEPT}} lấy dòng có ở bên trái mà **không** có ở bên phải. Mặc định dùng UNION ALL, chỉ dùng UNION khi thật sự cần loại trùng.

### Hiểu nhanh
Hai danh sách khách mời của hai buổi tiệc:
- UNION ALL: **ghim hai tờ** lại với nhau, ai dự cả hai buổi xuất hiện hai lần.
- UNION: ghim lại rồi **gạch tên trùng**, mỗi người một lần.
- INTERSECT: những người **dự cả hai buổi**.
- EXCEPT: những người dự buổi 1 mà **vắng** buổi 2.

### Thuật ngữ
- **Set operation**: phép toán trên tập kết quả: UNION, INTERSECT, EXCEPT (Oracle gọi là MINUS).
- **Tương thích cột**: hai câu SELECT phải có **cùng số cột** và kiểu tương thích **theo thứ tự**; tên cột lấy theo câu đầu tiên.
- **Loại trùng (dedup)**: so sánh toàn bộ các cột của dòng; DB phải sort hoặc dựng bảng băm để làm việc này.

### Ví dụ với dữ liệu
~~~text
Khách mua năm 2025: {An, Bình, Chi}
Khách mua năm 2026: {Bình, Chi, Dũng}
UNION ALL  → An, Bình, Chi, Bình, Chi, Dũng   (6 dòng)
UNION      → An, Bình, Chi, Dũng              (4 dòng)
INTERSECT  → Bình, Chi                        (mua cả hai năm)
2025 EXCEPT 2026 → An                         (khách "ngủ đông")
~~~

### SQL mẫu
~~~sql
-- 1) Danh sách đơn gộp: hai bảng không chồng nhau nên UNION ALL là đủ
SELECT id, customer_id, amount, created_at FROM orders
UNION ALL
SELECT id, customer_id, amount, created_at FROM orders_archive
ORDER BY created_at DESC          -- ORDER BY áp dụng cho TOÀN BỘ kết quả
LIMIT 50;

-- 2) Khách mua 2025 nhưng chưa quay lại 2026
SELECT customer_id FROM all_orders
WHERE created_at >= '2025-01-01' AND created_at < '2026-01-01'
EXCEPT
SELECT customer_id FROM all_orders
WHERE created_at >= '2026-01-01' AND created_at < '2027-01-01';
~~~
({{all_orders}} có thể là một view bọc câu UNION ALL ở trên.)

### Cơ chế bên trong: vì sao UNION chậm hơn
1. UNION ALL: DB chạy câu 1, trả dòng; chạy câu 2, trả tiếp. Không cần nhớ gì, có thể **trả dòng ngay** (streaming).
2. UNION: DB phải biết dòng nào đã xuất hiện, nên phải **sort toàn bộ** rồi bỏ dòng liền kề trùng nhau, hoặc dựng **bảng băm** của mọi dòng. Với 10 triệu dòng, bước này có thể tràn ra đĩa và tốn hàng giây.
3. INTERSECT/EXCEPT cũng cần sort/hash tương tự. Với tập lớn, {{EXISTS}}/{{NOT EXISTS}} thường linh hoạt hơn vì dùng được index và chọn cột trả về tuỳ ý.

### So sánh nhanh
| Phép | Giữ trùng? | Chi phí | Dùng khi |
|---|---|---|---|
| UNION ALL | có | thấp | gộp bảng hiện tại + archive, gộp nhiều nguồn chắc chắn không trùng |
| UNION | không | sort/hash | gộp nguồn có thể trùng và cần mỗi dòng một lần |
| INTERSECT | không | sort/hash | "có ở cả hai", đối soát |
| EXCEPT | không | sort/hash | "có ở A mà không có ở B", đối soát, tìm khách rời bỏ |

Hỗ trợ: PostgreSQL có đủ; MySQL có INTERSECT và EXCEPT từ 8.0.31; Oracle dùng MINUS (bản mới hỗ trợ thêm EXCEPT).

### Lỗi hay gặp
1. **Dùng UNION theo thói quen**. Triệu chứng: query gộp hai bảng lớn chậm vì sort khổng lồ, lại còn **mất dòng hợp lệ** (hai đơn cùng khách, cùng số tiền, cùng ngày nếu không chọn id). Cách tránh: mặc định UNION ALL.
2. **Lệch thứ tự cột**. Triệu chứng: cột amount nằm dưới cột customer_id, không báo lỗi nếu cùng kiểu số. Cách tránh: liệt kê cột tường minh, không dùng SELECT *.
3. **Đặt ORDER BY/LIMIT ở câu đầu mà không có ngoặc**. Triệu chứng: lỗi cú pháp hoặc sắp xếp sai ý. Cách tránh: ORDER BY cuối cùng cho cả kết quả; cần LIMIT riêng từng nhánh thì bọc ngoặc: {{(SELECT ... ORDER BY ... LIMIT 10) UNION ALL (...)}}.
4. **Quên rằng phép tập hợp coi NULL bằng NULL**. Khác với dấu {{=}} trong WHERE, UNION/EXCEPT coi hai NULL là trùng nhau; kết quả đối soát có thể khác khi đổi sang JOIN.

### Trả lời miệng 1 phút
"UNION, UNION ALL, INTERSECT, EXCEPT ghép kết quả của hai câu SELECT theo chiều dọc, hai câu phải cùng số cột và kiểu tương thích theo thứ tự. UNION ALL chỉ nối, giữ dòng trùng và rẻ nhất; UNION nối rồi loại trùng nên DB phải sort hoặc hash toàn bộ. INTERSECT lấy phần chung, EXCEPT lấy phần có ở bên trái mà không có ở bên phải, rất tiện để đối soát hoặc tìm khách rời bỏ. Tôi mặc định dùng UNION ALL, ví dụ gộp bảng orders với orders_archive, chỉ dùng UNION khi thật sự cần loại trùng, và luôn liệt kê cột tường minh để không lệch thứ tự."

### Ví dụ đời thực
Marketing cần danh sách "mua năm 2025 nhưng chưa quay lại năm 2026" để gửi email khuyến mãi, dữ liệu ở bảng orders và orders_archive. Lần đầu viết:

~~~sql
SELECT customer_id, order_date, amount FROM orders
WHERE order_date BETWEEN '2025-01-01' AND '2025-12-31'
UNION
SELECT customer_id, order_date, amount FROM orders_archive
WHERE order_date BETWEEN '2025-01-01' AND '2025-12-31';
~~~

Kết quả sai theo ba cách: (1) UNION khử trùng các dòng giống hệt nhau (cùng khách, cùng ngày, cùng số tiền) nên đem cộng tiền sẽ thiếu; (2) {{order_date}} là timestamp nên BETWEEN đến '2025-12-31' bỏ sót đơn sau 00:00 ngày 31/12; (3) câu này mới chỉ lấy khách mua năm 2025, chưa loại khách đã quay lại năm 2026. Sửa sang UNION ALL để gộp hai bảng, rồi dùng EXCEPT trên customer_id (xét cả orders và orders_archive):

~~~sql
SELECT customer_id FROM orders
WHERE order_date >= '2025-01-01' AND order_date < '2026-01-01'
UNION ALL
SELECT customer_id FROM orders_archive
WHERE order_date >= '2025-01-01' AND order_date < '2026-01-01'
EXCEPT
SELECT customer_id FROM orders
WHERE order_date >= '2026-01-01' AND order_date < '2027-01-01';
~~~

Báo cáo mới ra đúng danh sách khách cần gửi; EXCEPT tự khử trùng customer_id nên không cần thêm DISTINCT.

### Trả lời mẫu khi phỏng vấn
"Khi dữ liệu lớn, tôi partition bảng theo thời gian: bảng orders chứa 6 tháng gần nhất, orders_archive chứa phần cũ. Query cần dữ liệu toàn bộ thì dùng UNION ALL giữa hai bảng, hoặc view kết hợp. Ưu điểm: bảng chính nhỏ, index nhẹ, backup/restore nhanh, có thể drop partition cũ thay vì DELETE. Cạm bẫy: phải đảm bảo không trùng id giữa hai bảng, và query không filter theo thời gian sẽ scan cả hai. Tôi đặt constraint CHECK trên partition key để planner prune partition. Khi cần dữ liệu lịch sử, job batch chạy trên archive với connection riêng, không ảnh hưởng traffic chính."
> Senior tip: khi thấy UNION trong code review, tôi hỏi "hai nhánh có thể trùng không?". Trong phần lớn trường hợp câu trả lời là không, và đổi sang UNION ALL bỏ được một bước sort lớn. Khi gộp bảng archive, thêm cột hằng {{'archive' AS source}} vào mỗi nhánh để biết dòng đến từ đâu, rất có ích khi điều tra dữ liệu.`,
  follow: [
    'Khi nào nên dùng NOT EXISTS thay cho EXCEPT?',
    'Vì sao UNION có thể làm "mất" dòng hợp lệ?',
    'Bạn lấy 10 đơn mới nhất từ mỗi bảng rồi gộp lại thế nào?'
  ],
  tags: ['UNION', 'UNION ALL', 'INTERSECT', 'EXCEPT', 'set operation']
},
{
  id: 'sql-028',
  topic: 'sql',
  level: 'senior',
  q: 'Mỗi đêm nhận {{staging_price(sku, price)}} 2 triệu dòng để cập nhật giá vào {{product}}, đồng thời đánh dấu hết hạn đơn PENDING quá 30 ngày (khoảng 5 triệu dòng). Viết UPDATE ... FROM / UPDATE JOIN / DELETE USING thế nào để an toàn, không khoá bảng lâu?',
  a: `**Tóm tắt:** Cập nhật từ bảng khác dùng {{UPDATE ... FROM}} (PostgreSQL) hoặc {{UPDATE ... JOIN}} (MySQL), một câu set-based thay vì vòng lặp Java từng dòng. Để an toàn: (1) xem trước bằng SELECT cùng điều kiện, (2) bảo đảm mỗi dòng đích khớp **tối đa một** dòng nguồn, (3) bỏ qua dòng không đổi ({{IS DISTINCT FROM}}), (4) với hàng triệu dòng thì **chia lô** vài nghìn dòng mỗi transaction để không giữ khoá lâu và không gây replication lag.

### Hiểu nhanh
Cập nhật giá giống **dán lại nhãn giá cho cả siêu thị**. Làm từng món một (vòng lặp Java, mỗi món một lượt đi lại) thì mất cả đêm. Làm một lần cho cả siêu thị (một câu UPDATE khổng lồ) thì phải **đóng cửa** suốt lúc dán. Cách đúng: dán **từng kệ một** (chia lô), khách vẫn mua bình thường ở các kệ khác.

### Thuật ngữ
- **Set-based**: một câu SQL xử lý cả tập dòng; DB tự tối ưu, ít round-trip.
- **Row lock**: UPDATE khoá từng dòng bị sửa cho tới khi COMMIT; người khác sửa cùng dòng phải chờ.
- **Replication lag**: replica chậm hơn primary vì phải áp lại một lượng lớn thay đổi.
- **WAL / binlog**: nhật ký thay đổi; câu UPDATE 5 triệu dòng sinh ra nhật ký hàng GB.

### Cú pháp theo từng DB
~~~sql
-- PostgreSQL: cập nhật giá từ staging, chỉ dòng thực sự thay đổi
UPDATE product p
SET    price = s.price, updated_at = now()
FROM   staging_price s
WHERE  p.sku = s.sku
  AND  p.price IS DISTINCT FROM s.price     -- bỏ dòng giá không đổi (an toàn với NULL)
RETURNING p.id;                             -- trả về id đã đổi để ghi audit

-- MySQL
UPDATE product p
JOIN   staging_price s ON s.sku = p.sku
SET    p.price = s.price
WHERE  NOT (p.price <=> s.price);           -- <=> là so sánh an toàn với NULL của MySQL

-- Xoá theo bảng khác: PostgreSQL / MySQL
DELETE FROM cart_item c USING product p WHERE c.product_id = p.id AND p.discontinued;
DELETE c FROM cart_item c JOIN product p ON p.id = c.product_id WHERE p.discontinued;
~~~
Vì sao cần {{IS DISTINCT FROM}}: PostgreSQL ghi **phiên bản dòng mới** cho mọi dòng được UPDATE, kể cả khi giá trị y hệt. Bỏ 1,9 triệu dòng không đổi giúp giảm WAL, giảm bloat và chạy nhanh hơn nhiều lần.

### Bẫy: một dòng đích khớp nhiều dòng nguồn
Nếu staging có 2 dòng cùng sku (giá 100 và 120), PostgreSQL chỉ dùng **một** trong hai và tài liệu nói rõ **không đoán trước được** là dòng nào. Không có lỗi nào được báo. Trước khi chạy:
~~~sql
SELECT sku, COUNT(*) FROM staging_price GROUP BY sku HAVING COUNT(*) > 1;  -- phải rỗng
~~~
Tốt hơn: thêm UNIQUE(sku) cho bảng staging để lỗi nổ ngay lúc nạp file.

### Chia lô cho 5 triệu dòng
~~~sql
-- Chạy lặp lại tới khi số dòng bị ảnh hưởng = 0, mỗi lần một transaction ngắn
WITH batch AS (
  SELECT id FROM orders
  WHERE  status = 'PENDING' AND created_at < now() - interval '30 days'
  ORDER  BY id
  LIMIT  5000
  FOR UPDATE SKIP LOCKED          -- bỏ qua dòng đang bị request khác khoá
)
UPDATE orders o SET status = 'EXPIRED'
FROM batch WHERE o.id = batch.id;
~~~
Cơ chế từng bước:
1. CTE chọn 5.000 id cần sửa (có index trên {{(status, created_at)}} thì rất nhanh).
2. UPDATE khoá đúng 5.000 dòng đó, commit sau vài trăm ms, khoá được nhả.
3. Request của người dùng chỉ phải chờ tối đa một lô, không phải chờ cả 5 triệu dòng.
4. Giữa các lô có thể nghỉ ngắn để replica theo kịp; theo dõi lag và dừng nếu vượt ngưỡng.

### So sánh cách làm
| Cách | Thời gian | Khoá | Rủi ro |
|---|---|---|---|
| Vòng lặp Java {{save()}} từng dòng | hàng giờ | ngắn | quá chậm, 5 triệu round-trip |
| Một câu UPDATE 5 triệu dòng | vài phút | giữ suốt câu lệnh | treo request, replication lag, rollback rất lâu nếu lỗi |
| Chia lô 5.000 dòng | vài phút | ngắn từng lô | phải viết vòng lặp, chạy lại được (idempotent) |

### Lỗi hay gặp
1. **Không xem trước**. Triệu chứng: quên một điều kiện WHERE, cập nhật cả bảng. Cách tránh: chạy SELECT COUNT(*) với đúng FROM/WHERE trước; chạy tay thì BEGIN, kiểm tra số dòng, rồi mới COMMIT.
2. **Staging có key trùng**. Triệu chứng: giá cập nhật ngẫu nhiên giữa các lần chạy. Cách tránh: UNIQUE trên staging, kiểm tra GROUP BY HAVING.
3. **Câu UPDATE khổng lồ trong giờ cao điểm**. Triệu chứng: API timeout, replica trễ vài phút, người dùng đọc dữ liệu cũ. Cách tránh: chia lô, chạy ngoài giờ cao điểm.
4. **Dùng LIMIT trực tiếp trong UPDATE trên PostgreSQL**. PostgreSQL không hỗ trợ {{UPDATE ... LIMIT}}; dùng CTE chọn id như trên. MySQL có UPDATE ... LIMIT nhưng chỉ với câu một bảng.

### Trả lời miệng 1 phút
"Tôi cập nhật từ bảng staging bằng một câu set-based: UPDATE FROM trên PostgreSQL hoặc UPDATE JOIN trên MySQL, thay vì vòng lặp save từng dòng. Trước khi chạy tôi kiểm tra staging không có key trùng, vì nếu một dòng đích khớp nhiều dòng nguồn, PostgreSQL chọn ngẫu nhiên mà không báo lỗi. Tôi thêm điều kiện IS DISTINCT FROM để bỏ các dòng không đổi, giảm WAL và bloat. Với hàng triệu dòng, tôi chia lô vài nghìn dòng mỗi transaction bằng CTE chọn id kèm FOR UPDATE SKIP LOCKED, lặp đến khi hết, để khoá ngắn và replica theo kịp."

### Ví dụ đời thực
Mỗi sáng 2 giờ, hệ thống cập nhật giá từ staging_price (2 triệu dòng) vào product và đánh dấu 5 triệu đơn PENDING quá 30 ngày thành EXPIRED. Lần đầu viết một câu UPDATE ... FROM khổng lồ trong một transaction. Buổi hôm đó khách khiếu nại ứng dụng chậm, replica đọc bị trễ 10 phút so với primary. Điều tra bằng:

~~~sql
SELECT pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn) FROM pg_replication_slots;
~~~

WAL tích lũy hàng GB vì câu UPDATE 5 triệu dòng tạo phiên bản dòng mới cho cả bảng và giữ khoá tới khi commit. Sửa sang chia lô 5.000 dòng, mỗi lô một transaction ngắn:

~~~sql
WITH batch AS (
  SELECT id FROM orders
  WHERE status = 'PENDING' AND created_at < now() - interval '30 days'
  ORDER BY id LIMIT 5000 FOR UPDATE SKIP LOCKED
)
UPDATE orders o SET status = 'EXPIRED' FROM batch WHERE o.id = batch.id;
~~~

Lặp cho tới khi số dòng bị ảnh hưởng bằng 0. Mỗi lô khoá chỉ 5.000 dòng trong vài trăm milliseconds, người dùng chờ tối đa một lô. Cuối tuần job vẫn xong đúng giờ, replica lag dưới 30 giây.

### Trả lời mẫu khi phỏng vấn
"Mỗi đêm nhận 2 triệu dòng staging_price, tôi dùng INSERT ... ON CONFLICT (sku) DO UPDATE SET price = EXCLUDED.price, updated_at = now() để upsert. Để nhanh, tôi batch insert qua JDBC với batch_size 1000 và tắt autocommit. Index trên sku phải có sẵn. Sau upsert, tôi ANALYZE bảng để planner cập nhật thống kê. Pitfall: nếu staging có trùng sku, ON CONFLICT xử lý từng dòng; nên dedup staging trước. Với 2 triệu dòng, thời gian khoảng vài phút; nếu chậm, cân nhắc partition staging theo sku hash và parallel worker."
> Senior tip: mọi job sửa dữ liệu hàng loạt nên **chạy lại được** (idempotent) và **dừng được giữa chừng**: điều kiện WHERE tự loại dòng đã xử lý (như {{status = 'PENDING'}}), mỗi lô log số dòng và thời gian. Khi job chết lúc 3 giờ sáng, bạn chỉ việc chạy lại, không cần tìm xem nó đã dừng ở đâu.`,
  follow: [
    'Vì sao PostgreSQL vẫn ghi phiên bản dòng mới khi UPDATE với giá trị không đổi?',
    'Khi nào nên dùng MERGE (PostgreSQL 15+) thay cho UPDATE ... FROM?',
    'Bạn chọn kích thước lô thế nào và theo dõi replication lag ra sao trong lúc chạy?'
  ],
  tags: ['UPDATE FROM', 'UPDATE JOIN', 'DELETE USING', 'batch', 'SKIP LOCKED', 'replication lag', 'core']
},
{
  id: 'sql-029',
  topic: 'sql',
  level: 'senior',
  q: 'Kế toán đòi số hoá đơn liên tục không nhảy số (HD-2026-000001, 000002...), nhưng sequence/AUTO_INCREMENT thỉnh thoảng nhảy từ 105 lên 107. Vì sao sequence luôn có lỗ hổng, bạn cấp số không lỗ thế nào và cái giá hiệu năng là gì?',
  a: `**Tóm tắt:** Sequence được thiết kế để **nhanh và không chặn nhau**, nên số đã cấp **không bao giờ được trả lại** khi transaction rollback; vì vậy lỗ hổng là bình thường. Muốn số liên tục, dùng **bảng bộ đếm** và tăng số **trong cùng transaction** với việc tạo hoá đơn: rollback thì bộ đếm cũng rollback. Cái giá: mọi giao dịch cùng một dãy số phải **xếp hàng** qua một dòng bị khoá, nên throughput bị giới hạn bởi thời gian giữ khoá.

### Hiểu nhanh
Sequence giống **máy bấm số thứ tự ở ngân hàng**: ai bấm cũng lấy được số ngay, không phải chờ ai. Nhưng nếu khách bấm số 106 rồi bỏ về, số 106 vẫn mất; máy không thu lại vé. Bảng bộ đếm giống **cuốn sổ hoá đơn giấy có một cây bút duy nhất**: muốn viết hoá đơn phải cầm được cây bút, viết xong mới chuyền cho người sau. Không bao giờ nhảy số, nhưng chỉ một người viết tại một thời điểm.

### Thuật ngữ
- **Sequence**: object sinh số tăng dần, độc lập với transaction.
- **Gap (lỗ hổng)**: số bị bỏ qua trong dãy.
- **Row lock**: khoá trên một dòng, giữ tới khi transaction kết thúc.
- **Contention**: nhiều transaction tranh nhau cùng một khoá.

### Vì sao sequence có lỗ hổng
1. **Rollback**: transaction A lấy 106 rồi lỗi. Nếu DB thu hồi 106, transaction B đang giữ 107 phải chờ A kết thúc mới biết lấy số nào, tức là mọi insert phải xếp hàng. DB chọn không thu hồi để không ai phải chờ.
2. **Cache / preallocate**: Hibernate với {{allocationSize = 50}} lấy trước 50 số; restart ứng dụng là mất phần chưa dùng. PostgreSQL cũng ghi log trước một nhóm giá trị sequence, nên sau crash có thể nhảy vài chục số.
3. **MySQL AUTO_INCREMENT**: insert lỗi (duplicate key), {{INSERT IGNORE}}, rollback, insert hàng loạt với {{innodb_autoinc_lock_mode = 2}} (mặc định từ 8.0) đều có thể tạo lỗ hổng.
Kết luận: **id kỹ thuật** dùng sequence là đúng; **số nghiệp vụ** cần liên tục phải là cột riêng với cơ chế riêng.

### Thiết kế bảng bộ đếm
~~~sql
CREATE TABLE invoice_counter (
  series  VARCHAR(20) PRIMARY KEY,       -- mỗi dãy số một dòng: 'HD-2026', 'HD-CN2-2026'
  last_no BIGINT NOT NULL
);

BEGIN;
-- 1) Lấy số tiếp theo: UPDATE khoá dòng, người khác cùng series phải chờ
UPDATE invoice_counter SET last_no = last_no + 1
WHERE  series = 'HD-2026'
RETURNING last_no;                       -- ví dụ trả về 106
-- 2) Tạo hoá đơn với số vừa lấy, TRONG CÙNG transaction
INSERT INTO invoice(series, invoice_no, customer_id, amount)
VALUES ('HD-2026', 106, 42, 1500000);
COMMIT;                                  -- nhả khoá; lỗi ở bước 2 thì ROLLBACK cả hai
~~~
MySQL không có RETURNING; dùng mẹo {{UPDATE invoice_counter SET last_no = LAST_INSERT_ID(last_no + 1) WHERE series = ?}} rồi {{SELECT LAST_INSERT_ID()}} (giá trị gắn với từng connection nên an toàn khi chạy song song). Thêm {{UNIQUE(series, invoice_no)}} làm lưới an toàn.

### Cái giá: tính throughput
~~~text
T1: [khoá counter ---- tạo hoá đơn ---- commit]
T2:        chờ.....................[khoá ---- ... ---- commit]
T3:                                       chờ.......................[...]
~~~
Nếu từ lúc UPDATE counter tới COMMIT mất 20 ms, một series tối đa khoảng **50 hoá đơn/giây**. Cách giữ hiệu năng:
| Kỹ thuật | Tác dụng |
|---|---|
| Lấy số ở **bước cuối** (chỉ khi phát hành), nháp dùng id thường | khoá chỉ giữ vài ms |
| Không gọi API ngoài trong transaction cấp số | tránh giữ khoá hàng giây |
| Mỗi chi nhánh/ký hiệu một series | chia khoá thành nhiều dòng độc lập |
| Một worker duy nhất phát hành theo lô | xếp hàng ở tầng ứng dụng thay vì ở DB |

### Lỗi hay gặp
1. **Dùng {{MAX(invoice_no) + 1}}**. Triệu chứng: hai transaction cùng đọc MAX = 105, cùng tạo 106. Cách tránh: bảng counter có khoá dòng, hoặc ít nhất UNIQUE để phát hiện.
2. **Lấy số trong transaction riêng ({{REQUIRES_NEW}})**. Triệu chứng: counter đã commit 106, hoá đơn lỗi rollback, vẫn lỗ hổng. Cách tránh: cùng một transaction.
3. **Xoá hoá đơn đã phát hành**. Triệu chứng: lỗ hổng do chính người dùng tạo. Cách tránh: không xoá, chuyển trạng thái "đã huỷ" và giữ số.
4. **Dùng sequence cho số nghiệp vụ rồi "vá" lỗ hổng bằng job**. Cách tránh: tách id kỹ thuật và số nghiệp vụ ngay từ thiết kế.

### Trả lời miệng 1 phút
"Sequence không bao giờ trả lại số khi transaction rollback, vì nếu trả lại thì mọi insert phải chờ nhau; cộng thêm cache và crash, lỗ hổng là bình thường. Vì vậy tôi dùng sequence cho id kỹ thuật, còn số hoá đơn liên tục là cột riêng, cấp từ bảng bộ đếm mỗi series một dòng: UPDATE last_no cộng 1 RETURNING trong cùng transaction với insert hoá đơn, rollback thì cả hai cùng rollback, kèm UNIQUE(series, invoice_no). Cái giá là các transaction cùng series xếp hàng qua một khoá dòng, nên tôi lấy số ở bước phát hành cuối cùng, giữ transaction thật ngắn và chia series theo chi nhánh nếu cần throughput cao."

### Ví dụ đời thực
Cửa hàng online phát hành khoảng 800 hoá đơn/ngày, số dạng HD-2026-000105, HD-2026-000106. Kế toán khiếu nại số nhảy: từ 105 nhảy thẳng lên 107, thiếu 106. Điều tra log thấy transaction A gọi nextval lấy 106, sau đó insert hoá đơn bị lỗi và rollback; sequence không trả lại số 106 (nextval không bị rollback cùng transaction). Còn Hibernate lấy trước 50 số mỗi lần (allocationSize = 50), khởi động lại app là mất số chưa dùng. Sửa: tạo bảng invoice_counter (series, last_no), khi phát hành:

~~~sql
BEGIN;
UPDATE invoice_counter SET last_no = last_no + 1 WHERE series = 'HD-2026' RETURNING last_no;
INSERT INTO invoice(series, invoice_no, ...) VALUES ('HD-2026', 106, ...);
COMMIT;
~~~

Cùng transaction nên insert thất bại thì số 106 cũng rollback, không còn lỗ hổng. Thêm UNIQUE(series, invoice_no) làm lưới an toàn. Mỗi series hỗ trợ khoảng 50 hoá đơn/giây vì transaction xếp hàng qua một khoá dòng; cần nhiều hơn thì chia series theo chi nhánh (HD-HN-2026, HD-HCMC-2026) để mỗi chi nhánh có counter riêng.

### Trả lời mẫu khi phỏng vấn
"Số hoá đơn phải liên tục, không nhảy số. Dùng SEQUENCE thông thường không đảm bảo vì rollback làm lở số. Tôi thiết kế bảng counter riêng với row lock: BEGIN; SELECT next_val FROM invoice_counter WHERE year=2026 FOR UPDATE; UPDATE ...; COMMIT. Hoặc dùng advisory lock để serialize. Chi phí: throughput thấp hơn vì serialize, nhưng đảm bảo liên tục. Alternative: PostgreSQL IDENTITY với cache 1, nhưng vẫn có gap khi rollback. Nếu yêu cầu nghiêm ngặt, chấp nhận serialize và batch cấp số cho từng worker trong transaction ngắn."
> Senior tip: trước khi xây cơ chế không lỗ hổng, hãy hỏi lại nghiệp vụ **chính xác** yêu cầu gì: thường chỉ số **hoá đơn đã phát hành** phải liên tục theo từng ký hiệu, còn mã đơn hàng, mã giao dịch thì không. Thu hẹp phạm vi như vậy giúp chỉ một bước nhỏ phải xếp hàng, phần còn lại của hệ thống vẫn chạy song song thoải mái.`,
  follow: [
    'Vì sao {{MAX(invoice_no) + 1}} sai ngay cả khi đặt trong {{@Transactional}}?',
    'Nếu cần 1.000 hoá đơn/giây trên một series thì bạn thiết kế lại thế nào?',
    'Hibernate allocationSize ảnh hưởng thế nào tới lỗ hổng id và hiệu năng insert?'
  ],
  tags: ['sequence', 'gapless', 'AUTO_INCREMENT', 'row lock', 'hoá đơn', 'contention']
},
{
  id: 'sql-030',
  topic: 'sql',
  level: 'lead',
  q: 'Cần biết giá tại một thời điểm bất kỳ trong quá khứ, đặt giá hiệu lực từ ngày tương lai mà không hai mức giá chồng nhau. Thiết kế bảng valid_from/valid_to và truy vấn as-of thế nào, DB chặn chồng lấp trên PostgreSQL, MySQL ra sao?',
  a: `**Tóm tắt:** Mỗi mức giá là một dòng có **khoảng hiệu lực nửa mở** [from, to): to = NULL nghĩa là còn hiệu lực. Truy vấn "as of t" lấy dòng có {{from <= t < to}}. Đổi giá = trong một transaction **đóng** dòng hiện tại và **chèn** dòng mới. PostgreSQL chặn chồng lấp ở mức DB bằng kiểu {{tstzrange}} và **exclusion constraint**; MySQL không có tính năng này nên phải tuần tự hoá việc ghi theo sản phẩm (khoá dòng cha) và kiểm tra chồng lấp trong cùng transaction. Đơn hàng vẫn phải **chụp lại giá** lúc mua, không tra lịch sử khi in hoá đơn.

### Hiểu nhanh
Bảng giá có hiệu lực giống **bảng niêm yết giá điện của EVN**: mỗi bậc giá ghi "áp dụng từ ngày X đến trước ngày Y". Muốn biết tháng 3/2025 trả giá nào, bạn tìm dòng có khoảng chứa tháng 3/2025. Quy tắc bất di bất dịch: tại mỗi thời điểm chỉ có **đúng một** giá, không chồng, không hở (nếu nghiệp vụ yêu cầu).

### Thuật ngữ
- **Khoảng nửa mở [from, to)**: gồm from, không gồm to. Hai khoảng liền nhau [1/1, 1/4) và [1/4, 1/7) không chồng, không hở.
- **As-of query**: truy vấn trạng thái tại một thời điểm.
- **SCD Type 2** (Slowly Changing Dimension): mô hình kho dữ liệu lưu mỗi lần thay đổi thành một dòng mới có khoảng hiệu lực.
- **Exclusion constraint**: ràng buộc PostgreSQL "không có hai dòng nào thoả cùng lúc các điều kiện so sánh", tổng quát hoá của UNIQUE.
- **Bitemporal**: lưu cả **thời gian hiệu lực** (giá áp dụng khi nào) lẫn **thời gian ghi nhận** (ta biết điều đó khi nào).

### Thiết kế trên PostgreSQL
~~~sql
CREATE EXTENSION IF NOT EXISTS btree_gist;   -- cho phép dùng toán tử = trong index GiST
CREATE TABLE product_price (
  id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id   BIGINT NOT NULL REFERENCES product(id),
  price        NUMERIC(12,2) NOT NULL CHECK (price >= 0),
  valid_during TSTZRANGE NOT NULL,            -- mặc định nửa mở [from, to)
  created_by   VARCHAR(50) NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- cùng product_id (=) thì khoảng hiệu lực không được giao nhau (&&)
  CONSTRAINT no_overlap EXCLUDE USING gist (product_id WITH =, valid_during WITH &&)
);

-- Giá tại một thời điểm (index GiST của constraint phục vụ luôn câu này)
SELECT price FROM product_price
WHERE  product_id = 42 AND valid_during @> timestamptz '2026-03-01 10:00+07';
~~~
Đổi giá từ 01/04/2026 (đặt trước cho tương lai):
~~~sql
BEGIN;
UPDATE product_price                                -- 1) đóng dòng đang mở
SET    valid_during = tstzrange(lower(valid_during), '2026-04-01 00:00+07')
WHERE  product_id = 42 AND upper_inf(valid_during);
INSERT INTO product_price(product_id, price, valid_during, created_by)
VALUES (42, 120000, tstzrange('2026-04-01 00:00+07', NULL), 'pricing-job');  -- 2) dòng mới
COMMIT;
~~~
Cơ chế: mỗi lần INSERT/UPDATE, PostgreSQL dùng index GiST tìm dòng cùng product_id có khoảng giao nhau; thấy là báo lỗi {{conflicting key value violates exclusion constraint}}. Kể cả hai request song song, request sau phải chờ request trước commit rồi mới kiểm tra, nên không lọt.

### Trên MySQL (không có range type và exclusion constraint)
~~~sql
-- cột valid_from DATETIME(6) NOT NULL, valid_to DATETIME(6) NULL, index (product_id, valid_from)
START TRANSACTION;
SELECT id FROM product WHERE id = 42 FOR UPDATE;    -- tuần tự hoá mọi thay đổi giá của SP 42
SELECT COUNT(*) FROM product_price                  -- [a1,a2) và [b1,b2) chồng nhau khi
WHERE  product_id = 42                              --   a1 < b2 AND b1 < a2
  AND  valid_from < '2026-07-01' AND COALESCE(valid_to, '9999-12-31') > '2026-04-01';
-- = 0 thì INSERT, ngược lại báo lỗi nghiệp vụ
COMMIT;
~~~
Vì sao phải khoá dòng product: hai transaction cùng kiểm tra "không chồng" rồi cùng insert là kiểu race kinh điển; khoá dòng cha bắt chúng xếp hàng.

### Trade-off các cách lưu lịch sử
| Cách | Ưu | Nhược |
|---|---|---|
| Chỉ cột price + bảng audit log | đơn giản | không trả lời được "giá có hiệu lực ngày X" một cách tin cậy, không đặt giá tương lai |
| Bảng hiệu lực [from, to) | as-of query nhanh, đặt giá tương lai | phải bảo đảm không chồng/hở |
| Bitemporal (thêm thời gian ghi nhận) | trả lời "ngày 5/3 hệ thống **tưởng** giá là bao nhiêu" (kiểm toán) | phức tạp, chỉ cần cho tài chính/bảo hiểm |

### Lỗi hay gặp
1. **Dùng khoảng đóng [from, to] hoặc BETWEEN**. Triệu chứng: đúng nửa đêm 01/04 có hai giá. Cách tránh: luôn nửa mở.
2. **valid_to = '9999-12-31' trộn lẫn với NULL**. Triệu chứng: query "giá hiện tại" bỏ sót dòng. Cách tránh: chọn một quy ước duy nhất.
3. **Hoá đơn tra lịch sử giá thay vì chụp giá**. Triệu chứng: in lại hoá đơn cũ ra số khác sau khi ai đó sửa lịch sử. Cách tránh: order_item lưu unit_price tại thời điểm mua.
4. **Sửa đè dòng lịch sử** (UPDATE price của dòng cũ). Triệu chứng: mất dấu vết kiểm toán. Cách tránh: chỉ đóng khoảng và thêm dòng mới; sửa sai quá khứ thì ghi nhận bằng bitemporal hoặc audit.
5. **Múi giờ của mốc hiệu lực**. "Từ 01/04" là 00:00 giờ Việt Nam, không phải UTC. Cách tránh: dùng timestamptz và ghi rõ offset.

### Trả lời miệng 1 phút
"Tôi lưu mỗi mức giá thành một dòng có khoảng hiệu lực nửa mở from tới to, to rỗng là còn hiệu lực; giá tại thời điểm t là dòng có from nhỏ hơn hoặc bằng t và t nhỏ hơn to. Đổi giá là đóng dòng đang mở và chèn dòng mới trong cùng transaction, nên đặt giá tương lai rất tự nhiên. Trên PostgreSQL tôi dùng cột tstzrange và exclusion constraint với btree_gist để database tự chặn hai khoảng chồng nhau, an toàn cả khi ghi song song. MySQL không có tính năng này nên tôi khoá dòng sản phẩm bằng FOR UPDATE rồi kiểm tra chồng lấp trước khi insert. Đơn hàng vẫn chụp lại giá lúc mua để hoá đơn không bao giờ thay đổi."

### Ví dụ đời thực
Hệ thống bán lưu niệm thay đổi giá theo mùa: áo 200.000 VND từ 01/01, giảm còn 150.000 VND từ 01/04. Lần đầu lưu hai cột valid_from, valid_to kiểu khoảng đóng [from, to] và kiểm tra "không chồng lấp" trong ứng dụng trước khi insert. Nửa đêm 01/04, hai admin cùng cập nhật: một người đóng giá cũ đến 01/04 00:00:00, người khác mở giá mới từ 01/04 00:00:00. Do khoảng đóng, lúc 00:00:00 có hai giá áp dụng, đơn hàng đêm đó tính sai 50.000 VND. Sửa sang khoảng nửa mở [from, to): giá cũ [01/01, 01/04), giá mới [01/04, NULL). PostgreSQL dùng cột tstzrange và exclusion constraint {{EXCLUDE USING gist (product_id WITH =, valid_during WITH &&)}} (cần extension btree_gist) để chặn hai khoảng chồng nhau. Hai request song song insert khoảng chồng nhau thì request sau chờ request trước commit, database tự báo lỗi. MySQL không có kiểu này nên khoá dòng sản phẩm SELECT ... FOR UPDATE, kiểm tra chồng lấp trong cùng transaction rồi mới insert. Đơn hàng luôn chụp unit_price lúc mua, hoá đơn cũ in ra số chính xác dù sau này ai sửa lịch sử giá.

### Trả lời mẫu khi phỏng vấn
"Giá tại một thời điểm bất kỳ: dùng temporal table với valid_from, valid_to, query WHERE valid_from <= t AND (valid_to > t OR valid_to IS NULL). PostgreSQL 15+ hỗ trợ range type và exclusion constraint để tránh overlap. Index trên (product_id, valid_from). Khi cập nhật giá mới: UPDATE valid_to = now() cho bản cũ, INSERT bản mới. Pitfall: clock skew giữa app và DB; dùng DB time. Nếu cần audit đầy đủ, thêm bảng history lưu mọi thay đổi. Hiệu năng: partition theo valid_from để prune."
> Senior tip: ở vai trò lead, hãy chuẩn hoá **một pattern temporal** dùng chung cho mọi bảng "có hiệu lực" (giá, biểu phí, lãi suất, hạn mức): cùng tên cột, cùng quy ước nửa mở, cùng cách đóng/mở trong một service dùng chung. Tôi từng gặp hệ thống có 5 bảng biểu phí với 5 quy ước khác nhau (đóng, mở, 9999, NULL), và mọi lỗi tính phí lệch một ngày đều đến từ sự không nhất quán đó.`,
  follow: [
    'Vì sao exclusion constraint vẫn đúng khi hai transaction cùng chèn khoảng chồng nhau?',
    'Bitemporal khác SCD Type 2 thế nào, khi nào thực sự cần?',
    'Nếu nghiệp vụ yêu cầu "không được hở" giữa các khoảng thì bạn kiểm tra thế nào?'
  ],
  tags: ['temporal', 'valid_from', 'tstzrange', 'exclusion constraint', 'SCD Type 2', 'as-of query']
}
,
{
  id: 'sql-031',
  topic: 'sql',
  level: 'senior',
  q: 'Planner PostgreSQL chọn index hay sequential scan dựa vào thống kê nào (Selectivity, n_distinct, histogram)? Khi nào planner chọn sai, và extended statistics (CREATE STATISTICS) giúp gì?',
  a: `**Tóm tắt:** Planner ước lượng số dòng trả về (cardinality) bằng thống kê cột: **n_distinct** (số giá trị khác nhau), **histogram** (phân bố giá trị), **correlation** (độ sắp xếp so với heap). Nếu ước lượng << tổng số dòng, chọn index scan; nếu ~ toàn bảng, chọn seq scan. Khi các cột có **tương quan** (city + zip), planner mặc định nhân selectivity từng cột → ước lượng sai → phải dùng {{CREATE STATISTICS}}.

### Thống kê PostgreSQL lưu ở đâu
Sau {{ANALYZE}}, mỗi cột có một hàng trong catalog {{pg_statistic}} (lưu dạng "khe" stakind/stanumbers/stavalues, khó đọc); thực tế nên xem qua view {{pg_stats}}:
- {{null_frac}}: tỷ lệ NULL.
- {{n_distinct}}: số giá trị khác nhau (số âm nghĩa là tỷ lệ so với tổng dòng, ví dụ -1 là mọi giá trị đều khác nhau).
- {{most_common_vals}} / {{most_common_freqs}}: danh sách giá trị phổ biến (MCV) và tần suất.
- {{histogram_bounds}}: biên histogram cho phần giá trị ngoài MCV.
- {{correlation}}: mức độ thứ tự giá trị cột khớp thứ tự vật lý trên đĩa.

### Selectivity là gì
Selectivity = tỷ lệ dòng thoả điều kiện. Ví dụ {{WHERE status='PAID'}}: nếu 'PAID' xuất hiện 30% số dòng → selectivity 0.3. Planner nhân selectivity với tổng số dòng để ra rows ước lượng. Nếu rows << tổng → index scan có lợi; nếu rows ~ tổng → seq scan rẻ hơn vì tránh random I/O.

### Histogram và MCV
- **MCV**: lưu top-N giá trị phổ biến kèm tần suất. Nếu giá trị trong WHERE nằm trong MCV → dùng tần suất chính xác.
- **Histogram**: chia các giá trị còn lại thành bucket đều về số dòng. Dùng cho range scan ({{created_at > '2025-01-01'}}): nội suy vị trí trong bucket.
- **Correlation**: hệ số Pearson giữa thứ tự giá trị cột và thứ tự vật lý trên đĩa (-1..1). Correlation cao → index scan rẻ (đọc theo thứ tự đĩa); thấp → random I/O nhiều.

### Vấn đề tương quan giữa cột
Planner giả định các điều kiện độc lập: {{P(city='HCM' AND zip LIKE '7%')}} = P(city) × P(zip). Nhưng thực tế zip phụ thuộc city → nhân làm underestimate → chọn index scan sai, hoặc overestimate → seq scan sai.

### CREATE STATISTICS
{{CREATE STATISTICS s (dependencies, ndistinct, mcv) ON city, zip FROM orders;}} rồi {{ANALYZE orders;}}. Planner dùng thống kê đa cột: dependencies biết zip phụ thuộc city; mcv biết tổ hợp phổ biến.

### Khi planner chọn sai
- Bảng vừa bulk load nhưng chưa ANALYZE → thống kê cũ.
- Cột có phân bố lệch (skew): giá trị truy vấn có thể không có trong MCV, và histogram không đủ bucket để ước lượng chính xác.
- Tham số truy vấn là placeholder (prepared statement) → planner dùng giá trị trung bình.
- Work_mem quá nhỏ → planner tránh hash join.

### Trên production
- Triệu chứng: query chậm bất ngờ sau khi insert nhiều dữ liệu; EXPLAIN thấy rows ước lượng << rows thực tế.
- Đo: {{EXPLAIN (ANALYZE, BUFFERS)}}; so sánh rows estimated vs actual.
- Fix: {{ANALYZE table;}} sau bulk load; tăng {{default_statistics_target}}; tạo extended statistics; dùng {{SET plan_cache_mode = force_custom_plan}} cho prepared statement.

### Ví dụ đời thực
Bảng {{orders}} 40 triệu dòng; truy vấn {{WHERE city = 'Hà Nội' AND district = 'Cầu Giấy'}} rồi join sang bảng order_items chạy 9 giây. EXPLAIN cho thấy ước lượng **1.200 dòng** nhưng thực tế **380.000** — planner nhân hai selectivity như thể hai cột độc lập, trong khi district phụ thuộc hoàn toàn vào city. Tin rằng chỉ có 1.200 dòng, nó chọn Index Scan rồi nested loop sang order_items, thành 380.000 lần tra index ngẫu nhiên. Sửa: {{CREATE STATISTICS orders_city_district (dependencies, ndistinct) ON city, district FROM orders; ANALYZE orders;}} → ước lượng 360.000, planner đổi sang hash join + index phù hợp, 9 giây → 650ms. Một lần khác, sau khi import 5 triệu dòng mới qua đêm, autovacuum chưa kịp ANALYZE nên thống kê cũ — thêm bước {{ANALYZE}} cuối job import.

### Trả lời mẫu khi phỏng vấn
"Planner PostgreSQL chọn kế hoạch theo chi phí ước lượng, dựa trên thống kê trong pg_statistic, xem qua view pg_stats: tỉ lệ null, n_distinct, danh sách giá trị phổ biến nhất kèm tần suất, và histogram cho phần còn lại. Selectivity là tỉ lệ dòng thoả điều kiện; nhân với số dòng ra ước lượng, và ước lượng quyết định chọn index scan hay seq scan, nested loop hay hash join. Vấn đề hay gặp là các cột có tương quan: planner mặc định coi chúng độc lập và nhân selectivity, nên ước lượng thấp hơn thực tế nhiều lần. CREATE STATISTICS với dependencies hoặc ndistinct, hay mcv, giúp planner hiểu tương quan đó. Khi query chậm, tôi chạy EXPLAIN ANALYZE so số dòng ước lượng với thực tế; lệch hàng chục lần là dấu hiệu thống kê sai, cần ANALYZE, tăng statistics target cho cột lệch hoặc thêm extended statistics."

> Senior tip: Thống kê là "bản đồ" của planner. Query chậm không phải lúc nào cũng do thiếu index — đôi khi chỉ cần ANALYZE lại. Luôn đọc rows estimated vs actual trước khi thêm index.`,
  follow: [
    'Tại sao planner đôi khi chọn seq scan dù có index phù hợp, và bạn ép planner dùng index như thế nào (SET enable_seqscan)?',
    'Correlation của cột ảnh hưởng thế nào đến chi phí index scan, và REINDEX/CLUSTER làm gì?',
    'Extended statistics supports dependencies, ndistinct, mcv — mỗi loại dùng khi nào?'
  ],
  tags: ['planner', 'statistics', 'selectivity', 'histogram', 'n_distinct', 'CREATE STATISTICS', 'correlation', 'core']
},
{
  id: 'sql-032',
  topic: 'sql',
  level: 'senior',
  q: 'Ba thuật toán join: nested loop, hash join, merge join. Planner chọn cái nào khi nào, work_mem ảnh hưởng thế nào, và hash spill ra đĩa trông ra sao?',
  a: `**Tóm tắt:** **Nested loop** tốt khi một bên nhỏ và có index trên bên kia. **Hash join** tốt cho equi-join lớn, cần work_mem đủ để build hash table trong RAM; nếu thiếu thì spill ra đĩa (batches). **Merge join** cần cả hai bên đã sort (hoặc index order), hợp với equi-join trên dữ liệu lớn đã có thứ tự sẵn (PostgreSQL không dùng merge join hay hash join cho range join – join theo khoảng là nested loop). Planner dựa vào cardinality và cost model.

### Nested loop join
- Vòng lặp: với mỗi dòng outer, tìm dòng inner khớp (index lookup hoặc seq scan).
- Chi phí: O(N × M) nếu scan; O(N × log M) nếu có index.
- Chọn khi: outer nhỏ, inner có index, hoặc join không equi ({{a.id < b.id}}).
- Lợi: streaming, không cần work_mem lớn; bất lợi: chậm nếu cả hai lớn.

### Hash join
- Build phase: đọc bên nhỏ hơn, build hash table trong work_mem.
- Probe phase: đọc bên lớn, probe hash table.
- Chọn khi: equi-join ({{a.id = b.id}}), cả hai lớn, không có index.
- work_mem: nếu hash table > work_mem → chia thành nhiều **batch** (partition), spill ra đĩa (temp files). Số batch = 2^k. EXPLAIN ANALYZE hiện "Batches: 4" ở node Hash, kèm "temp read/written" khi bật BUFFERS.
- Tuning: tăng work_mem cho session ({{SET work_mem = '256MB'}}) nếu RAM đủ; nhưng work_mem là per-operation, không phải per-connection.

### Merge join
- Cần cả hai input đã sort theo join key.
- Nếu đã có index theo key → sort miễn phí; nếu chưa → sort (external sort, có thể spill).
- Chọn khi: input đã sort sẵn theo khoá join (có index phù hợp), dữ liệu rất lớn mà hash không vừa bộ nhớ, hoặc kết quả cần sắp theo khoá join. Chỉ áp dụng cho điều kiện bằng; join theo khoảng trong PostgreSQL luôn là nested loop.
- Ưu: output đã sort theo join key → hữu ích cho ORDER BY tiếp theo.

### Bảng so sánh
| Tiêu chí | Nested loop | Hash join | Merge join |
|---|---|---|---|
| Equi-join | ok | tốt nhất | tốt |
| Range join ({{a.x BETWEEN b.lo AND b.hi}}) | lựa chọn duy nhất | không | không (PostgreSQL chỉ merge join với điều kiện bằng) |
| Cần index | thường có | không | không (cần sort) |
| Memory | thấp | cao (work_mem) | trung bình |
| Streaming | có | không (build xong mới probe) | có |

### Hash spill ra đĩa trông ra sao
EXPLAIN (ANALYZE, BUFFERS): node {{Hash}} (con của {{Hash Join}}) in {{Buckets: 65536  Batches: 8 (originally 1)  Memory Usage: 4096kB}}, và dòng Buffers có {{temp read=... written=...}}. Khi Batches > 1 → tăng work_mem hoặc giảm dữ liệu (filter sớm). (Dòng {{Disk Usage}} chỉ có ở HashAggregate; Sort tràn đĩa in {{Sort Method: external merge  Disk: ...kB}}.)

### Trên production
- Triệu chứng: query join lớn chậm, temp files đầy disk.
- Đo: {{EXPLAIN (ANALYZE, BUFFERS)}}, xem {{Temp Read/Write}} trong BUFFERS.
- Fix: tăng work_mem cho transaction; thêm index để planner chọn nested loop/merge; partition bảng; rewrite query filter sớm.

### Ví dụ đời thực
Báo cáo đối soát join {{transactions}} (8 triệu dòng/ngày) với {{settlements}} chạy 14 phút. EXPLAIN ANALYZE: {{Hash Join ... Batches: 64 (originally 1) Memory Usage: 4096kB}} và {{temp read=2.1M written=2.1M}} — bảng băm không vừa {{work_mem}} 4MB nên bị chia thành 64 lô và **tràn ra đĩa**. Đặt {{SET LOCAL work_mem = '256MB'}} **chỉ cho phiên chạy báo cáo** (không đổi toàn cục, vì work_mem áp dụng cho từng node sort/hash của từng kết nối — 200 kết nối × vài node × 256MB có thể làm DB hết RAM): Batches còn 1, thời gian còn 2 phút 10 giây. Đồng thời lọc theo ngày trước khi join để bảng băm nhỏ hơn. Một truy vấn khác dùng nested loop vì ước lượng sai chỉ 10 dòng ở bên ngoài nhưng thực tế 200.000 — sửa thống kê thì planner tự đổi sang hash join.

### Trả lời mẫu khi phỏng vấn
"Nested loop duyệt từng dòng bên ngoài và tìm dòng khớp bên trong, rất nhanh khi bên ngoài ít dòng và bên trong có index, nhưng thảm hoạ nếu bên ngoài thực tế lớn hơn ước lượng. Hash join dựng bảng băm từ bên nhỏ hơn rồi quét bên lớn, tốt cho join bằng trên dữ liệu lớn không có thứ tự sẵn; nếu bảng băm không vừa work_mem thì bị chia lô và ghi tạm ra đĩa, trong EXPLAIN ANALYZE thấy Batches lớn hơn 1 và temp read, written. Merge join cần hai bên đã sắp theo khoá join, hợp khi có index sắp sẵn hoặc dữ liệu rất lớn. Planner chọn theo ước lượng số dòng và chi phí, nên khi join chọn sai tôi kiểm tra ước lượng trước. Với work_mem, tôi tăng theo phiên cho báo cáo nặng bằng SET LOCAL thay vì toàn cục, vì nó được cấp cho từng node của từng kết nối."

> Senior tip: Hash join spill ra đĩa là "kẻ giết hiệu năng thầm lặng". Một dòng {{Batches: 64 (originally 1)}} kèm {{temp written}} hàng GB trong EXPLAIN (ANALYZE, BUFFERS) thường là nguyên nhân query chậm 10x. Luôn đọc hết EXPLAIN, không chỉ thời gian.`,
  follow: [
    'work_mem là per-operation hay per-connection, và đặt bao nhiêu là an toàn?',
    'Khi nào planner chọn nested loop dù cả hai bảng lớn?',
    'Parallel hash join trong PostgreSQL hoạt động thế nào?'
  ],
  tags: ['join', 'nested loop', 'hash join', 'merge join', 'work_mem', 'spill', 'planner', 'core']
},
{
  id: 'sql-033',
  topic: 'sql',
  level: 'senior',
  q: 'Đọc EXPLAIN (ANALYZE, BUFFERS) như senior: rows ước lượng vs thực tế, loops, shared hit/read, và cách phát hiện bottleneck.',
  a: `**Tóm tắt:** EXPLAIN ANALYZE chạy thật query và báo thời gian + rows thực tế. So sánh **rows estimated** (planner đoán) vs **actual rows** (thực tế): lệch lớn → thống kê sai. **loops**: số lần node chạy (nested loop inner chạy N lần). **shared hit/read**: cache hit vs đọc đĩa. Bottleneck thường là node có actual time lớn nhất hoặc seq scan trên bảng lớn.

### Các biến thể EXPLAIN
- {{EXPLAIN}}: chỉ plan, không chạy.
- {{EXPLAIN ANALYZE}}: chạy thật, báo actual time + rows.
- {{EXPLAIN (ANALYZE, BUFFERS)}}: thêm cache/disk I/O.
- {{EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)}}: dễ parse bằng tool.

### Đọc output từng node
Mỗi node có dạng: {{Seq Scan on orders (cost=0.00..1234.56 rows=100 width=32) (actual time=0.012..12.345 rows=98 loops=1)}}.
- **cost**: startup..total (đơn vị cost arbitrary, không phải ms).
- **rows**: ước lượng planner.
- **actual time**: ms thực tế (startup..total).
- **rows (actual)**: số dòng thực tế.
- **loops**: số lần node thực thi. Nếu loops=1000 và time=0.5ms → tổng 500ms.

### So sánh estimated vs actual rows
- Lệch < 2x: bình thường.
- Lệch 10x+: thống kê sai → ANALYZE hoặc extended statistics.
- Lệch 1000x+: thường do correlation, placeholder, hoặc function trong WHERE.

### shared hit / read
- **shared hit**: block đã có trong shared_buffers (RAM) → rẻ.
- **shared read**: phải đọc từ OS/disk → đắt.
- Tỷ lệ hit cao (>99%) là tốt. Nếu read nhiều → tăng shared_buffers hoặc index.
- **temp read/write**: spill ra đĩa (sort/hash). Cần tăng work_mem.

### Cách tìm bottleneck
1. Đọc từ dưới lên: node con chạy trước.
2. Node có **actual time** lớn nhất và loops lớn → bottleneck.
3. Seq Scan trên bảng lớn với filter → thiếu index hoặc selectivity cao (planner đúng khi chọn seq scan).
4. Nested Loop với inner seq scan và loops lớn → thiếu index inner.
5. Sort với "external merge" → spill, tăng work_mem.

### Ví dụ output
~~~text
Nested Loop  (cost=... rows=10) (actual time=0.1..45.2 rows=10 loops=1)
  -> Seq Scan on users (cost=... rows=1000) (actual time=0.01..0.5 rows=1000 loops=1)
  -> Index Scan on orders (cost=... rows=1) (actual time=0.02..0.04 rows=1 loops=1000)
        Index Cond: (user_id = users.id)
Planning Time: 0.2 ms
Execution Time: 45.5 ms
~~~
Inner index scan loops=1000 → 1000 lookup, mỗi 0.04ms → 40ms. Nếu thêm index composite có thể giảm.

### Trên production
- Triệu chứng: query chậm nhưng không rõ nguyên nhân.
- Đo: {{EXPLAIN (ANALYZE, BUFFERS)}}; lưu plan vào file; so sánh với baseline.
- Fix: theo bottleneck; không đoán. Dùng {{auto_explain}} để log plan của query chậm tự động: {{shared_preload_libraries = 'auto_explain'}} + {{auto_explain.log_min_duration = '1s'}}.

### Ví dụ đời thực
API lịch sử giao dịch p95 1,8 giây. Một node trong {{EXPLAIN (ANALYZE, BUFFERS)}}:
~~~text
Index Scan using idx_tx_account on transactions t
  (cost=0.56..8.58 rows=1 width=96) (actual time=0.031..0.044 rows=12 loops=48210)
  Buffers: shared hit=402118 read=91240
~~~
Đọc: ước lượng 1 dòng, thực tế 12 dòng **mỗi lần**, nhưng **loops=48.210** — node này chạy 48 nghìn lần (bên trong một nested loop), tổng thời gian ≈ 0,044ms × 48.210 ≈ 2,1 giây; {{read=91240}} là 91 nghìn block (khoảng 710MB) đọc từ đĩa thay vì từ shared buffers. Nguyên nhân: bên ngoài nested loop thực tế 48 nghìn dòng trong khi ước lượng 300. Sau khi thêm extended statistics và một index composite phù hợp, planner đổi sang hash join; truy vấn còn 120ms, {{read}} giảm còn vài trăm block.

### Trả lời mẫu khi phỏng vấn
"Tôi luôn dùng EXPLAIN với ANALYZE và BUFFERS, trên dữ liệu giống production, cẩn thận vì ANALYZE thực sự chạy câu lệnh, với UPDATE thì bọc trong transaction rồi rollback. Mỗi node tôi xem ba thứ. Một là rows ước lượng so với actual rows: lệch hàng chục lần nghĩa là thống kê sai và planner có thể đã chọn sai kế hoạch. Hai là loops: thời gian hiển thị là trung bình mỗi lần, phải nhân với loops mới ra tổng, node rẻ mà chạy hàng chục nghìn lần thường là thủ phạm. Ba là buffers: shared hit là đọc từ bộ nhớ, read là đọc đĩa, temp là tràn ra đĩa do work_mem. Tôi tìm node chiếm nhiều thời gian thực nhất, xem lý do, rồi quyết định sửa thống kê, thêm hay đổi index, hoặc viết lại truy vấn cho phù hợp."

> Senior tip: EXPLAIN là "X-quang" của query. Senior không đoán — senior đọc plan. Luôn bật auto_explain trên production để bắt plan của query chậm mà không cần tái hiện.`,
  follow: [
    'loops nhân với time như thế nào, và vì sao node có time nhỏ nhưng tổng lớn?',
    'Seq Scan không phải lúc nào cũng xấu — khi nào planner chọn đúng?',
    'auto_explain và pg_stat_statements dùng để giám sát query thế nào?'
  ],
  tags: ['EXPLAIN', 'ANALYZE', 'BUFFERS', 'loops', 'shared hit', 'shared read', 'bottleneck', 'core']
},
{
  id: 'sql-034',
  topic: 'sql',
  level: 'senior',
  q: 'Keyset pagination vs OFFSET: vì sao OFFSET chậm khi trang sâu, và window function (ROW_NUMBER, RANK) chạy thế nào (sort + frame)?',
  a: `**Tóm tắt:** {{OFFSET N}} buộc DB đọc và bỏ N dòng → O(N) mỗi trang, trang sâu thì chậm. **Keyset pagination** dùng điều kiện {{WHERE (created_at, id) > (last_ts, last_id)}} với index → O(log N) mỗi trang. **Window function** chạy qua sort + frame: sort theo PARTITION/ORDER BY, rồi tính aggregate trên "khung" (frame) của mỗi dòng.

### Vấn đề của OFFSET
{{SELECT * FROM orders ORDER BY created_at DESC LIMIT 20 OFFSET 100000;}}
DB phải sort toàn bảng, skip 100000 dòng, trả 20. Chi phí tỷ lệ với offset → trang 5000 chậm hơn trang 1 rất nhiều. Ngoài ra dữ liệu thay đổi giữa các trang → trùng/lạc dòng.

### Keyset pagination (seek method)
Lưu giá trị của dòng cuối trang trước: {{last_created_at, last_id}}.
Trang sau: {{SELECT * FROM orders WHERE (created_at, id) < (last_ts, last_id) ORDER BY created_at DESC, id DESC LIMIT 20;}}
- Dùng row constructor comparison → index trên (created_at, id) → seek O(log N).
- Ổn định khi dữ liệu thay đổi (không trùng/lạc).
- Nhược: không nhảy tới trang arbitrary; cần sort key unique (thêm id tie-breaker).

### Window function: cơ chế
{{SELECT user_id, amount, ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY created_at) AS rn FROM orders;}}
1. **Partition**: chia dòng thành nhóm theo user_id (hash hoặc sort).
2. **Sort**: trong mỗi partition sort theo created_at.
3. **Frame**: với mỗi dòng, tính hàm trên "khung" dòng liên quan. Mặc định frame = RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW (tất cả dòng từ đầu partition đến dòng hiện tại).
4. Tính ROW_NUMBER/RANK/SUM...

### Frame types
- {{ROWS BETWEEN 3 PRECEDING AND 3 FOLLOWING}}: 7 dòng vật lý.
- {{RANGE BETWEEN ...}}: theo giá trị ORDER BY (có thể nhiều dòng cùng giá trị).
- {{GROUPS}}: nhóm peer.

### Chi phí
Window function cần sort → có thể spill ra đĩa nếu dữ liệu lớn. Nếu đã có index theo (PARTITION, ORDER BY) → sort miễn phí. EXPLAIN hiện "WindowAgg" node với "Sort Method: external merge Disk".

### Ví dụ top-N mỗi nhóm
~~~sql
SELECT * FROM (
  SELECT o.*, ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY amount DESC) AS rn
  FROM orders o
) t WHERE rn <= 3;
~~~
Lấy 3 đơn lớn nhất mỗi user. Không có window function phải self-join phức tạp.

### Trên production
- Triệu chứng: API list chậm khi user scroll sâu; timeout ở trang > 100.
- Đo: EXPLAIN với OFFSET lớn; so sánh execution time trang 1 vs trang 100.
- Fix: chuyển keyset pagination; thêm index composite (created_at, id); cache tổng số nếu UI cần "trang X/Y" (chấp nhận approximate).

### Ví dụ đời thực
Màn hình quản trị cho phép nhảy tới trang bất kỳ của 30 triệu giao dịch, mỗi trang 50 dòng. Trang 1 mất 8ms, trang 200.000 ({{OFFSET 10000000}}) mất **11 giây** và đọc 10 triệu dòng chỉ để bỏ đi; bot cào dữ liệu duyệt các trang sâu làm DB CPU 90%. Đổi API sang keyset: {{WHERE (created_at, id) < (:lastCreatedAt, :lastId) ORDER BY created_at DESC, id DESC LIMIT 50}} với index {{(created_at DESC, id DESC)}} — mọi trang đều khoảng 5ms; giao diện đổi từ "nhảy tới trang N" sang "trang trước/sau" + bộ lọc theo ngày. Báo cáo "top 3 giao dịch lớn nhất mỗi merchant" viết bằng {{ROW_NUMBER() OVER (PARTITION BY merchant_id ORDER BY amount DESC)}} trên 5 triệu dòng mất 6 giây vì phải sắp toàn bộ; với index {{(merchant_id, amount DESC)}} và {{LATERAL}} lấy 3 dòng mỗi merchant thì còn 300ms.

### Trả lời mẫu khi phỏng vấn
"OFFSET chậm dần vì DB vẫn phải tìm, sắp xếp và bỏ đi toàn bộ số dòng phía trước, nên trang càng sâu càng tốn, và kết quả còn bị lệch khi dữ liệu thay đổi trong lúc phân trang. Keyset pagination nhớ giá trị của dòng cuối trang trước, thường là cột sắp xếp kèm id để duy nhất, rồi lấy các dòng sau giá trị đó bằng điều kiện so sánh trên index, nên trang nào cũng nhanh như trang đầu. Đổi lại không nhảy được tới trang bất kỳ, và cần index khớp đúng thứ tự sắp xếp. Window function như ROW_NUMBER, RANK tính trên từng partition sau khi sắp theo ORDER BY trong OVER, nên chi phí chủ yếu là sắp xếp; frame quyết định tập dòng cho các hàm như SUM chạy lũy kế. Với top N mỗi nhóm trên dữ liệu lớn, tôi cân nhắc index phù hợp kèm LATERAL thay vì sắp toàn bộ."

> Senior tip: OFFSET là "anti-pattern" cho pagination production. Keyset pagination là chuẩn cho feed vô hạn (Twitter, Instagram). Nếu UI bắt buộc số trang, cache count và chấp nhận sai số nhỏ.`,
  follow: [
    'RANK vs DENSE_RANK vs ROW_NUMBER khác nhau thế nào khi có giá trị bằng nhau?',
    'Frame mặc định RANGE vs ROWS khác nhau khi ORDER BY có duplicate?',
    'Làm sao paginate khi sort theo cột không unique mà không có id?'
  ],
  tags: ['pagination', 'keyset', 'offset', 'window function', 'ROW_NUMBER', 'frame', 'sort', 'core']
},
{
  id: 'sql-035',
  topic: 'sql',
  level: 'senior',
  q: 'Index composite: thứ tự cột, leftmost prefix, index cho ORDER BY + LIMIT, partial index, covering index (INCLUDE). Thiết kế index thế nào cho hiệu quả?',
  a: `**Tóm tắt:** Index B-tree composite sắp xếp theo thứ tự cột từ trái sang phải → chỉ dùng được **leftmost prefix**. Cột equality trước, range sau. Index có thể phục vụ **ORDER BY + LIMIT** nếu thứ tự khớp. **Partial index** chỉ index subset (WHERE active=true) → nhỏ và nhanh. **Covering index (INCLUDE)** thêm cột payload để index-only scan, tránh heap fetch.

### B-tree composite và leftmost prefix
Index trên (a, b, c) sort theo a rồi b rồi c. Query:
- {{WHERE a=1}} → dùng index (prefix a).
- {{WHERE a=1 AND b=2}} → dùng index.
- {{WHERE b=2}} → thường KHÔNG dùng được index (không có prefix a), nên tạo index riêng trên b. Ngoại lệ: **MySQL 8.0.13 (2018) có skip scan**, dùng được index khi cột a có ít giá trị khác nhau (nhảy qua từng giá trị a); **PostgreSQL 18 (released 2025-09-25) có skip scan cho B-tree**, các bản trước thì không; đừng thiết kế dựa vào nó cho truy vấn nóng.
- {{WHERE a=1 AND c=3}} → dùng prefix a, filter c sau.

### Thứ tự cột: equality trước, range sau
- Cột equality ({{=}}) đặt trước.
- Cột range ({{>, <, BETWEEN}}) đặt sau, vì sau range không dùng được prefix tiếp.
- Ví dụ filter {{WHERE status='PAID' AND created_at > '2025-01-01'}} → index (status, created_at). Đảo thành (created_at, status) → chỉ dùng created_at range, filter status sau → kém hơn.

### Index cho ORDER BY + LIMIT
{{SELECT * FROM orders WHERE user_id=5 ORDER BY created_at DESC LIMIT 20;}}
Index (user_id, created_at DESC) → planner đi index theo thứ tự, lấy 20 dòng đầu → không sort, không đọc hết. Nếu index (user_id, created_at ASC) → phải scan ngược (vẫn ok) hoặc sort.

### Partial index
{{CREATE INDEX idx_orders_pending ON orders(created_at) WHERE status='PENDING';}}
- Chỉ index dòng pending → index nhỏ (nếu pending ít).
- Query phải có cùng điều kiện {{WHERE status='PENDING' ...}} thì planner mới dùng.
- Dùng cho: soft delete ({{WHERE deleted_at IS NULL}}), trạng thái hot (pending, active).

### Covering index (INCLUDE)
{{CREATE INDEX idx_orders_user ON orders(user_id) INCLUDE (total, status);}}
- INCLUDE thêm cột vào leaf page nhưng không tham gia sort/search.
- Cho phép **index-only scan**: trả total, status từ index mà không fetch heap → nhanh nếu visibility map cho phép.
- PostgreSQL 11+; MySQL có "covering index" tự nhiên (secondary index chứa PK).

### Index-only scan điều kiện
Cần visibility map đánh dấu page "all visible" → sau VACUUM. Nếu không, phải fetch heap để check visibility → mất lợi ích.

### Trên production
- Triệu chứng: query có index nhưng vẫn chậm; EXPLAIN hiện "Index Only Scan" với "Heap Fetches" lớn (visibility map chưa cập nhật), hoặc "Index Scan" phải đọc heap nhiều vì index thiếu cột.
- Đo: {{EXPLAIN (ANALYZE, BUFFERS)}}; xem "Index Only Scan" vs "Index Scan".
- Fix: VACUUM ANALYZE; INCLUDE cột payload; partial index cho subset hot; tránh index thừa (mỗi index làm chậm write).

### Ví dụ đời thực
Truy vấn chính của màn hình đơn hàng: {{WHERE merchant_id = ? AND status = 'PENDING' ORDER BY created_at DESC LIMIT 20}}. Đã có 3 index đơn lẻ (merchant_id, status, created_at) nhưng p95 vẫn 900ms: planner dùng index merchant_id rồi lọc status và **sắp** 200.000 dòng của merchant lớn. Thay bằng một index composite {{(merchant_id, status, created_at DESC)}}: equality trước, cột sắp xếp sau → DB đọc thẳng 20 dòng đầu theo đúng thứ tự, 900ms → 3ms. Vì 97% đơn đã hoàn tất, chuyển thành **partial index** {{... WHERE status = 'PENDING'}}: kích thước index từ 2,4GB còn 90MB, ghi nhanh hơn. Sau đó xoá 2 index đơn lẻ không còn được dùng (kiểm tra bằng {{pg_stat_user_indexes.idx_scan = 0}} sau 30 ngày) — mỗi index thừa làm mọi INSERT/UPDATE chậm thêm.

### Trả lời mẫu khi phỏng vấn
"Index B-tree composite sắp theo cột đầu, rồi cột thứ hai trong cùng giá trị cột đầu, và cứ thế, nên dùng được cho điều kiện trên một tiền tố bên trái của danh sách cột. Quy tắc tôi theo: cột so sánh bằng đặt trước, cột khoảng hoặc cột sắp xếp đặt sau. Nếu index khớp cả điều kiện lọc lẫn ORDER BY, DB đọc thẳng N dòng đầu đúng thứ tự mà không phải sắp, rất hiệu quả với LIMIT. Partial index chỉ đánh index phần dữ liệu hay truy vấn, như đơn đang chờ xử lý, nên nhỏ và rẻ khi ghi. Covering index với INCLUDE thêm cột cần trả về để có index-only scan, cần visibility map được vacuum cập nhật. Tôi thiết kế index từ các truy vấn thật, kiểm chứng bằng EXPLAIN, và định kỳ xoá index không được dùng vì mỗi index làm chậm thao tác ghi."

> Senior tip: Mỗi index là "thuế" trên mọi write. Senior không thêm index theo cảm tính — senior đọc query plan, đo, rồi thêm đúng index. Index thừa còn tệ hơn thiếu index vì làm chậm insert/update và phình storage.`,
  follow: [
    'Index-only scan yêu cầu visibility map thế nào, và VACUUM làm gì?',
    'Khi nào nên dùng BRIN index thay vì B-tree?',
    'Index trên expression (CREATE INDEX ON t (lower(email))) dùng khi nào?'
  ],
  tags: ['index', 'composite', 'leftmost prefix', 'partial index', 'covering index', 'INCLUDE', 'ORDER BY', 'core']
},
{
  id: 'sql-036',
  topic: 'sql',
  level: 'senior',
  q: 'Hàm trên cột, implicit cast, OR làm mất index; LIKE với wildcard đầu chuỗi và pg_trgm. Vì sao query tưởng có index mà vẫn seq scan?',
  a: `**Tóm tắt:** Index trên cột {{email}} không dùng được khi query {{WHERE lower(email)=...}} (hàm trên cột); cast trên cột ({{WHERE created_at::date = ...}}) hay ép kiểu ngầm ({{WHERE phone = 12345}} với {{phone}} varchar trên MySQL/Oracle) cũng làm mất index tương tự. {{OR}} giữa các cột khác nhau có thể làm planner bỏ index. {{LIKE '%abc'}} (wildcard đầu) không dùng B-tree → cần **pg_trgm** + GIN index. Fix: expression index, rewrite OR thành UNION, trgm index.

### Hàm trên cột phá index
Index trên {{email}} lưu giá trị gốc. Query {{WHERE lower(email) = 'a@b.com'}} → planner không thể dùng index vì index không lưu lower(email). Phải tính lower() cho mọi dòng → seq scan.
Fix: expression index {{CREATE INDEX ON users (lower(email));}} và query phải khớp chính xác expression.

### Implicit cast
Cột {{phone VARCHAR}}, query {{WHERE phone = 12345}} (số). Hành vi khác nhau theo DB:
- **MySQL** và **Oracle** tự ép kiểu **cột** sang số để so sánh (tương đương bọc hàm quanh cột) → mất index, quét toàn bảng, lại còn khớp sai ('012345' bằng 12345).
- **PostgreSQL** không tự ép kiểu trong trường hợp này mà báo lỗi {{operator does not exist: character varying = integer}}; lỗi tương tự khi JDBC gửi tham số chuỗi cho cột số.
Cách đúng ở mọi DB: so sánh cùng kiểu ({{WHERE phone = '12345'}}), và kiểu tham số Java khớp kiểu cột.

### OR làm mất index
{{WHERE status='PAID' OR created_at > '2025-01-01'}}: nếu hai điều kiện dùng index khác nhau, planner có thể chọn seq scan vì bitmap OR tốn kém, hoặc không merge được. 
Fix: rewrite thành {{UNION}} của hai query có index riêng, hoặc dùng {{(status='PAID') OR (created_at > ...)}} với bitmap OR (planner tự chọn nếu có index cả hai).

### LIKE với wildcard đầu chuỗi
{{WHERE name LIKE '%abc'}}: B-tree sort theo prefix, không thể seek suffix → seq scan. {{LIKE 'abc%'}} → dùng index (prefix; trên PostgreSQL chỉ khi collation là C hoặc index tạo với {{text_pattern_ops}}/{{varchar_pattern_ops}}).
Fix pg_trgm:
1. {{CREATE EXTENSION pg_trgm;}}
2. {{CREATE INDEX ON products USING gin (name gin_trgm_ops);}}
3. Query {{WHERE name LIKE '%abc%'}} hoặc {{WHERE name ILIKE '%abc%'}} → GIN trgm index.
Trade-off: index lớn, write chậm; phù hợp search text vừa phải. Search lớn → Elasticsearch/OpenSearch.

### Collation và case-insensitive
{{ILIKE}} và {{COLLATE "und-x-icu"}}. Index phải cùng collation. {{CREATE INDEX ON t (name COLLATE "en-US-x-icu");}}

### Trên production
- Triệu chứng: query có index nhưng EXPLAIN hiện Seq Scan; hoặc query LIKE '%...%' chậm.
- Đo: EXPLAIN; kiểm tra kiểu dữ liệu cột vs literal; kiểm tra function trong WHERE.
- Fix: expression index; cast literal đúng kiểu; pg_trgm GIN; hoặc chuyển search sang ES.

### Ví dụ đời thực
Tìm khách hàng theo email chạy 4 giây dù có index {{customers(email)}}. Code Hibernate sinh {{WHERE lower(email) = lower(?)}} (tìm không phân biệt hoa thường) → hàm bọc cột, index thường không dùng được. Sửa: index biểu thức {{CREATE INDEX ON customers (lower(email))}} → 2ms. Một trường hợp khác (hệ thống MySQL cũ): cột {{phone}} kiểu {{varchar}} nhưng Java truyền tham số kiểu số qua native query → MySQL ép kiểu cột sang số để so sánh, mất index và quét 6 triệu dòng; sửa kiểu tham số thành chuỗi. Ô tìm kiếm "chứa từ khoá" dùng {{LIKE '%nguyen%'}} trên 6 triệu tên khách (4,5 giây) → thêm extension {{pg_trgm}} và index GIN {{gin_trgm_ops}}: 40ms; với tiếng Việt có dấu, kết hợp {{unaccent}} trong một index biểu thức để tìm được cả khi người dùng gõ không dấu.

### Trả lời mẫu khi phỏng vấn
"Index B-tree lưu giá trị gốc của cột, nên khi điều kiện bọc cột trong hàm như lower hay date, hoặc DB phải ép kiểu cột vì tham số khác kiểu, nó không dùng được index đó. Cách sửa là viết điều kiện trên cột gốc, ví dụ dùng khoảng thời gian thay vì date của cột, truyền tham số đúng kiểu, hoặc tạo index biểu thức như index trên lower của email. Điều kiện OR giữa các cột khác nhau thường làm planner bỏ index hoặc phải dùng bitmap OR; có thể viết lại thành UNION ALL. LIKE với ký tự đại diện ở đầu chuỗi không dùng được B-tree vì không biết bắt đầu từ đâu; dùng pg_trgm với index GIN hoặc full-text search. Khi gặp query có index mà vẫn seq scan, tôi xem EXPLAIN để biết điều kiện thật sự được áp dụng, rồi kiểm tra hàm, kiểu dữ liệu, collation."

> Senior tip: "Có index" không đồng nghĩa "dùng index". Index chỉ dùng được khi query khớp cấu trúc index. Một dấu {{%}} ở đầu chuỗi hay một hàm {{lower()}} là đủ để vô hiệu hoá index. Luôn đọc EXPLAIN, đừng tin vào sự tồn tại của index.`,
  follow: [
    'Expression index và partial index kết hợp thế nào cho case-insensitive unique email?',
    'pg_trgm có thể dùng cho similarity search (similarity()) ra sao?',
    'Bitmap scan và bitmap heap scan khác index scan thường thế nào?'
  ],
  tags: ['index', 'function on column', 'implicit cast', 'OR', 'LIKE', 'pg_trgm', 'GIN', 'expression index', 'core']
},
{
  id: 'sql-037',
  topic: 'sql',
  level: 'lead',
  q: 'Thiết kế schema cho hệ thống nhiều tenant (multi-tenant): row-level security, partition theo tenant, connection pooling và isolation. Trade-off và pitfall production.',
  a: `**Tóm tắt:** Ba mô hình: (1) **shared table + tenant_id** (rẻ, rủi ro leak), (2) **schema per tenant** (isolation tốt, migration nặng), (3) **database per tenant** (isolation tối đa, chi phí cao). Production thường dùng shared table + **RLS** (Row-Level Security) + index tenant_id, kết hợp partition theo tenant cho bảng lớn. Pool connection phải aware tenant.

### Mô hình 1: shared table + tenant_id
- Mọi bảng có cột {{tenant_id}}.
- Ưu: rẻ, migration đơn giản, backup đơn giản.
- Nhược: rủi ro leak dữ liệu nếu quên filter; noisy neighbor (tenant lớn ảnh hưởng tenant nhỏ).
- Bắt buộc: RLS + index (tenant_id, ...) + test leak.

### Row-Level Security (PostgreSQL)
{{ALTER TABLE orders ENABLE ROW LEVEL SECURITY;}}
{{CREATE POLICY tenant_isolation ON orders USING (tenant_id = current_setting('app.tenant_id')::uuid);}}
App set {{SET LOCAL app.tenant_id = '...'}} mỗi request trong transaction. DB tự filter → kể cả query quên WHERE tenant_id vẫn an toàn.
- Lưu ý: RLS bypass cho superuser/owner → app user phải không phải owner.
- Performance: RLS thêm predicate → planner xử lý như filter bình thường; cần index tenant_id.

### Mô hình 2: schema per tenant
- Mỗi tenant một schema ({{tenant_abc.orders}}).
- Ưu: isolation logic, backup per tenant dễ, có thể custom schema.
- Nhược: migration phải chạy N lần; connection pool phải set search_path; metadata lớn.

### Mô hình 3: database per tenant
- Isolation tối đa, compliance (GDPR), noisy neighbor không ảnh hưởng.
- Nhược: chi phí lớn, migration phức tạp, cross-tenant query khó.

### Partition theo tenant
Với bảng rất lớn: partition by tenant_id (LIST) hoặc by hash. Lợi: partition pruning khi query một tenant; VACUUM/drop partition nhanh. Nhược: partition management overhead.

### Connection pooling
- PgBouncer transaction mode: {{SET LOCAL}} hoạt động vì cùng transaction. Session-level state (search_path) có thể bị reset → dùng transaction mode cẩn thận.
- Tenant-aware pool: mỗi tenant có pool riêng (cost cao) hoặc pool chung + set tenant per transaction.

### Noisy neighbor
- Tenant lớn quét bảng → lock contention, cache eviction.
- Fix: rate limit per tenant; partition; resource quota; read replica per tenant lớn.

### Trên production
- Triệu chứng: data leak giữa tenant (security incident); query chậm khi một tenant lớn.
- Đo: audit log truy vấn; pg_stat_activity; latency per tenant.
- Fix: RLS bắt buộc; test integration kiểm tra leak; monitoring per tenant.

### Ví dụ đời thực
Một SaaS kế toán 3.000 tenant dùng bảng chung + cột {{tenant_id}}. Một endpoint báo cáo quên điều kiện {{tenant_id}} trong một query tự viết → khách hàng A xem được hoá đơn của khách hàng B (sự cố bảo mật nghiêm trọng, phải thông báo cho 14 khách). Sau sự cố: bật **Row-Level Security** trên các bảng có {{tenant_id}} với policy {{USING (tenant_id = current_setting('app.tenant_id')::bigint)}}, ứng dụng đặt {{SET LOCAL app.tenant_id}} ở đầu mỗi transaction (qua một interceptor của Spring); role của ứng dụng **không** có BYPASSRLS và không phải owner bảng (owner mặc định bỏ qua RLS trừ khi FORCE). Lưu ý với PgBouncer chế độ transaction: chỉ dùng {{SET LOCAL}} (theo transaction), không dùng {{SET}} theo phiên. Ba tenant lớn chiếm 40% tải được tách sang database riêng để tránh noisy neighbor.

### Trả lời mẫu khi phỏng vấn
"Có ba mô hình chính. Bảng chung với cột tenant_id rẻ nhất, dễ vận hành và mở rộng tới hàng nghìn tenant, nhưng rủi ro lớn nhất là quên điều kiện tenant gây lộ dữ liệu, và tenant lớn ảnh hưởng tenant nhỏ. Schema riêng cho mỗi tenant cô lập tốt hơn nhưng migration phải chạy trên hàng nghìn schema và số object trong catalog phình to. Database riêng cô lập mạnh nhất, hợp với khách lớn hoặc yêu cầu pháp lý, nhưng tốn chi phí và vận hành. Với bảng chung, tôi bật Row-Level Security của PostgreSQL làm lưới an toàn: policy so tenant_id với một biến phiên mà ứng dụng đặt bằng SET LOCAL đầu mỗi transaction, role ứng dụng không được bỏ qua RLS. Khi dùng PgBouncer chế độ transaction thì phải dùng SET LOCAL. Thực tế thường kết hợp: đa số tenant dùng chung, tenant lớn tách riêng."

> Senior tip: Multi-tenant là bài toán "security + performance" cùng lúc. RLS là phòng tuyến cuối cùng — dù code quên filter, DB vẫn chặn. Nhưng đừng quên test RLS với user không phải owner, vì owner bypass RLS là bẫy kinh điển.`,
  follow: [
    'RLS với FORCE ROW LEVEL SECURITY khác ENABLE thế nào?',
    'Làm sao test leak dữ liệu giữa tenant trong CI?',
    'Khi nào nên chuyển từ shared table sang database per tenant?'
  ],
  tags: ['multi-tenant', 'RLS', 'partition', 'connection pool', 'isolation', 'noisy neighbor']
},
{
  id: 'sql-038',
  topic: 'sql',
  level: 'lead',
  q: 'Thiết kế transaction và concurrency cho hệ thống tài chính: isolation level, phantom read, deadlock detection, optimistic vs pessimistic locking, và idempotency.',
  a: `**Tóm tắt:** Hệ thống tài chính cần **SERIALIZABLE** hoặc **REPEATABLE READ** + locking rõ ràng. **Pessimistic locking** ({{SELECT ... FOR UPDATE}}) cho số dư tài khoản. **Optimistic locking** (version column) cho dữ liệu ít tranh chấp. **Deadlock** do thứ tự lock khác nhau → chuẩn hoá thứ tự lock. **Idempotency key** để retry an toàn.

### Isolation levels
- **READ COMMITTED** (default PG): mỗi statement thấy commit mới nhất. Phantom read có thể xảy ra giữa hai statement.
- **REPEATABLE READ**: snapshot tại transaction start. Phantom read không xảy ra trong PG (dùng MVCC), nhưng serialization anomaly có thể.
- **SERIALIZABLE**: thực thi như chạy tuần tự (serial). An toàn nhất nhưng chậm và có thể fail với serialization error → phải retry.

### MVCC trong PostgreSQL
Mỗi transaction thấy snapshot dữ liệu tại thời điểm bắt đầu (hoặc statement). Update tạo version mới; old version giữ cho transaction cũ. VACUUM dọn version cũ. → Reader không block writer, writer không block reader.

### Phantom read
Transaction A đọc {{SELECT count(*) WHERE status='PENDING'}} = 5. Transaction B insert dòng mới pending và commit. A đọc lại → 6. Với REPEATABLE READ trong PG, A vẫn thấy 5 (snapshot). Với READ COMMITTED, A thấy 6.

### Pessimistic locking
{{SELECT balance FROM accounts WHERE id=1 FOR UPDATE;}} → lock dòng. Transaction khác muốn lock cùng dòng phải chờ. Dùng cho: chuyển tiền, trừ tồn kho.
- {{FOR UPDATE SKIP LOCKED}}: bỏ qua dòng đã lock → hữu ích cho queue worker.
- {{FOR UPDATE NOWAIT}}: fail ngay nếu lock bị giữ.

### Optimistic locking
Thêm cột {{version int}}. Update: {{UPDATE accounts SET balance=..., version=version+1 WHERE id=1 AND version=5;}}. Nếu 0 rows affected → conflict → retry. Dùng cho dữ liệu ít tranh chấp (profile, config).

### Deadlock
Hai transaction lock tài nguyên theo thứ tự ngược nhau:
- T1: lock A rồi B.
- T2: lock B rồi A.
→ deadlock. PostgreSQL phát hiện deadlock cycle (thường trong vòng 1s nhờ deadlock_timeout) và abort một transaction (victim).
Fix: chuẩn hoá thứ tự lock (luôn lock theo id tăng dần); retry transaction bị abort; giữ transaction ngắn.

### Idempotency
API thanh toán có thể retry (network timeout). Dùng **idempotency key** (UUID từ client) lưu trong bảng {{payments(idempotency_key, ...)}} với UNIQUE constraint. Retry cùng key → trả kết quả cũ, không thực hiện lại.

### Outbox pattern
Để publish event sau commit DB mà không mất: ghi event vào bảng {{outbox}} trong cùng transaction; worker riêng đọc outbox và publish. Đảm bảo at-least-once.

### Trên production
- Triệu chứng: deadlock error; lost update; duplicate charge.
- Đo: {{pg_stat_database}} deadlocks; log ERROR; tracing transaction duration.
- Fix: chuẩn hoá thứ tự lock; retry serialization failure; idempotency key; outbox.

### Ví dụ đời thực

Hệ thống thanh toán công ty (PostgreSQL 15, Spring Boot 3.x) xử lý khoảng 20.000 giao dịch mỗi giờ vào khung cao điểm. Một buổi chiều, đội vận hành nhận được khiếu nại: cùng một tài khoản nguồn thực hiện 2 lệnh chuyển 5 triệu đồng gần như đồng thời, nhưng số dư chỉ bị trừ 5 triệu thay vì 10 triệu; một giao dịch khác bị ghi nhận hai lần do client retry khi mạng timeout.

Triệu chứng và điều tra:
- Đối chiếu bảng {{account_ledger}} với {{accounts.balance}} thấy 12 ca lệch số dư trong ngày. Truy vết request cho thấy hai transaction T1, T2 cùng chạy ở mức {{READ COMMITTED}} (mặc định PostgreSQL): cả hai {{SELECT balance FROM accounts WHERE id = 1001}} đọc được 10 triệu, mỗi bên tính 10 - 5 = 5 và {{UPDATE}} ghi balance = 5. Transaction commit sau ghi đè transaction commit trước mà không báo lỗi — đây là **lost update** (mất cập nhật: ghi đè dựa trên dữ liệu đã cũ).
- Đồng thời, {{pg_stat_database.deadlocks}} tăng từ ~2 ca/ngày lên ~40 ca/ngày. Log PostgreSQL ghi {{ERROR: deadlock detected}} (SQLSTATE {{40P01}}): hai giao dịch chuyển tiền ngược chiều (A→B và B→A) khóa hai dòng tài khoản theo thứ tự khác nhau nên chờ nhau vòng tròn.

Nguyên nhân gốc:
- Không khóa dòng số dư khi đọc-ghi (read-modify-write) nên bị lost update ở {{READ COMMITTED}}.
- Không chuẩn hóa thứ tự lock khi chuyển giữa hai tài khoản nên phát sinh deadlock.
- API {{POST /transfer}} không có idempotency key nên retry tạo bản ghi trùng.

Cách xử lý:
- Pessimistic locking cho luồng chuyển tiền: trong một transaction, khóa **cả hai** tài khoản theo {{id}} tăng dần rồi mới tính toán, ví dụ {{SELECT id, balance FROM accounts WHERE id IN (?, ?) ORDER BY id FOR UPDATE}}. Khóa theo thứ tự cố định giúp tránh deadlock vòng.
- Thêm bảng {{idempotency_keys(key UUID PRIMARY KEY, response_json JSONB, created_at TIMESTAMPTZ)}}. Client gửi header {{Idempotency-Key}}; service kiểm tra/tạo key trong cùng transaction — request retry cùng key trả kết quả cũ, không trừ tiền lần hai.
- Với transaction bị abort do deadlock ({{40P01}}) hoặc serialization failure ({{40001}} nếu dùng {{SERIALIZABLE}}), retry có backoff ngắn (tối đa 3 lần) và chỉ khi thao tác idempotent.
- Ghi sự kiện {{TransferCompleted}} vào bảng {{outbox}} trong cùng transaction commit DB, worker riêng publish sau (at-least-once) để không mất message.

Kết quả đo được (48 giờ sau deploy): lệch số dư hằng ngày giảm từ 12 ca xuống 0; giao dịch trùng do retry giảm về 0; {{pg_stat_database.deadlocks}} trong giờ cao điểm giảm còn dưới 5 ca/ngày (phần còn lại do luồng khác, tiếp tục chuẩn hóa thứ tự lock).

### Trả lời mẫu khi phỏng vấn

"Với hệ thống tài chính trên PostgreSQL, tôi chọn isolation level theo mức rủi ro: {{READ COMMITTED}} đủ cho truy vấn đọc đơn giản, {{REPEATABLE READ}} an toàn hơn cho luồng nghiệp vụ nhiều bước vì PostgreSQL dùng MVCC nên tránh phantom read, còn {{SERIALIZABLE}} (SSI) tôi dùng khi cần đảm bảo không có serialization anomaly và chấp nhận retry lỗi {{40001}}. Để tránh lost update khi trừ số dư, tôi dùng pessimistic locking: {{SELECT ... FOR UPDATE}} và luôn khóa các dòng liên quan theo thứ tự {{id}} tăng dần để cắt vòng deadlock. Với dữ liệu ít tranh chấp như profile, tôi dùng optimistic locking bằng cột {{version}} ({{UPDATE ... WHERE id=? AND version=?}}). Mọi API có side-effect như chuyển tiền tôi gắn idempotency key (UNIQUE) để retry mạng an toàn. Sự kiện sau commit tôi ghi vào bảng outbox trong cùng transaction rồi publish at-least-once. Trên production tôi theo dõi {{pg_stat_database.deadlocks}}, thời gian transaction và log {{40P01}}/{{40001}} để quyết định retry hay chuẩn hóa thêm thứ tự lock."

> Senior tip: Trong tài chính, "đúng" quan trọng hơn "nhanh". Dùng SERIALIZABLE + retry cho logic phức tạp; pessimistic lock cho số dư; và idempotency key cho mọi API có side-effect. Deadlock không phải bug — là thiết kế sai thứ tự lock; chuẩn hoá thứ tự lock là cure.`,
  follow: [
    'SERIALIZABLE trong PostgreSQL dùng SSI (Serializable Snapshot Isolation) thế nào?',
    'FOR UPDATE và FOR SHARE khác nhau thế nào?',
    'Làm sao xử lý retry serialization failure trong Spring @Transactional?'
  ],
  tags: ['transaction', 'isolation', 'MVCC', 'deadlock', 'pessimistic locking', 'optimistic locking', 'idempotency', 'outbox']
},
{
  id: 'sql-039',
  topic: 'sql',
  level: 'senior',
  q: 'Một bảng event có payload JSONB với các thuộc tính thay đổi theo loại sự kiện. Bạn sẽ chọn JSONB hay tách thành cột quan hệ, và tạo index nào để truy vấn PostgreSQL vừa đúng vừa nhanh?',
  a: `**Tóm tắt:** Dùng {{JSONB}} cho phần dữ liệu linh hoạt, ít được lọc/join và cần giữ nguyên cấu trúc JSON; dùng cột quan hệ cho thuộc tính quan trọng cần ràng buộc, join, sắp xếp hoặc báo cáo ổn định. Với JSONB, chọn index theo toán tử truy vấn thật: GIN cho tìm kiếm trong JSON, nhưng index lớn và mỗi lần cập nhật payload cũng phải cập nhật index.

### Thuật ngữ từ đầu
- **JSON** là định dạng biểu diễn object/list; ví dụ một event có key device mang giá trị mobile và key version mang giá trị 3.
- **JSONB** là kiểu PostgreSQL lưu JSON ở dạng nhị phân đã phân tích, thường phù hợp truy vấn hơn JSON văn bản. Nó không giữ nguyên thứ tự key hay khoảng trắng.
- **GIN** là kiểu index gom nhiều thành phần của một giá trị vào index; giống mục lục cho các từ trong một tài liệu, hữu ích khi tìm key/value bên trong JSON.
- **Toán tử containment** {{@>}} hỏi "JSON bên trái có chứa cấu trúc bên phải không?".
- **Độ chọn lọc** là tỷ lệ dòng còn lại sau bộ lọc. Lọc ra 1% thường có ích cho index hơn lọc ra 90%.

### Chọn ranh giới giữa JSON và cột
Giả sử bảng {{event(id, tenant_id, event_type, created_at, payload)}}. {{tenant_id}}, {{event_type}} và {{created_at}} có ý nghĩa ổn định: đặt thành cột để có kiểu dữ liệu, NOT NULL, khóa ngoại và index rõ ràng. {{payload}} có thể giữ thông tin riêng theo loại event như phiên bản ứng dụng hoặc thuộc tính thiết bị.

Không nên đưa mọi thứ vào JSON chỉ vì schema linh hoạt: DB khó đảm bảo {{payload.amount}} luôn là số dương, join theo một key trong JSON khó đọc hơn, và sửa cấu trúc có thể làm nhiều query cùng hỏng. Ngược lại, tạo hàng chục cột nullable cho những thuộc tính hiếm dùng cũng làm schema và migration rối. Chọn theo cách dữ liệu được đọc và ràng buộc, không theo khẩu hiệu "NoSQL linh hoạt".

### Tạo index khớp toán tử
~~~sql
-- Tìm event theo loại và một trường JSON thường dùng
CREATE INDEX event_type_idx ON event (event_type);
CREATE INDEX event_payload_gin
    ON event USING GIN (payload jsonb_path_ops);

SELECT id, created_at
FROM event
WHERE event_type = 'login'
  AND payload @> '{"device":"mobile"}'::jsonb;
~~~
{{jsonb_path_ops}} nhỏ hơn trong nhiều trường hợp và tối ưu cho containment {{@>}}, nhưng không hỗ trợ đầy đủ các phép tìm key như {{?}}. GIN mặc định {{jsonb_ops}} linh hoạt hơn, hỗ trợ nhiều toán tử như kiểm tra key tồn tại, đổi lại index thường lớn hơn. Chọn sau khi liệt kê các query cần chạy, rồi kiểm tra bằng {{EXPLAIN (ANALYZE, BUFFERS)}}.

Nếu truy vấn chỉ đọc một giá trị, expression index có thể gọn hơn:
~~~sql
CREATE INDEX event_app_version_idx
    ON event ((payload ->> 'appVersion'));
SELECT id FROM event WHERE payload ->> 'appVersion' = '3';
~~~
Biểu thức trong truy vấn phải khớp biểu thức index. Nếu cần so sánh số học, cast nhất quán sang kiểu số và xử lý payload sai định dạng; JSON string {{"3"}} không tự động đồng nghĩa với số 3.

### Trade-off và pitfall
| Cách | Hợp khi | Chi phí / rủi ro |
|---|---|---|
| Cột quan hệ + B-tree | lọc bằng nhau, range, join, sort thường xuyên | schema cần migration khi thêm thuộc tính ổn định |
| JSONB + GIN | cấu trúc biến đổi, tìm nhiều key/value | index có thể lớn, ghi/update tốn hơn |
| JSONB + expression index | chỉ một vài đường dẫn hay lọc | phải tạo đúng biểu thức và kiểu cast |

JSONB không phải kho miễn phí: một lần UPDATE payload tạo phiên bản dòng mới theo MVCC và có thể làm lại nhiều entry GIN. GIN thường làm INSERT/UPDATE nặng hơn B-tree; PostgreSQL có cơ chế pending list để gom cập nhật, nên cần theo dõi vacuum và kích thước index. Đừng tạo GIN toàn bộ payload nếu chỉ lọc một key; cân nhắc index biểu thức hoặc cột riêng. Dữ liệu nhiều tenant cần index tenant riêng hoặc index kết hợp phù hợp, tránh query tenant vô tình quét phạm vi rộng.

### Ví dụ đời thực
Một dịch vụ thu thập 18 triệu event/tháng lưu {{tenant_id}}, loại event, thời gian và payload JSONB. Trang hỗ trợ cần tìm lần đăng nhập bằng thiết bị mobile. Ban đầu query chỉ có GIN mặc định trên toàn payload, index lên 24 GB và p95 khoảng 1,4 giây do kết hợp tenant, loại và thời gian chưa tốt. Team chuyển các trường ổn định thành cột, tạo B-tree theo tenant/type/time và GIN {{jsonb_path_ops}} chỉ khi containment thực sự cần. Sau khi xác nhận bằng plan và tải thử, p95 giảm còn 170 ms, dung lượng index giảm 9 GB; ghi event tăng nhẹ khoảng 6%. Đây là số liệu minh họa: phải đo trên dữ liệu và workload của hệ thống mình.

### Trả lời mẫu khi phỏng vấn
“Tôi bắt đầu từ workload và ràng buộc chứ không chọn JSONB chỉ vì schema linh hoạt. Tenant, loại event, thời gian và các trường cần join hoặc kiểm tra tính hợp lệ sẽ là cột quan hệ. JSONB phù hợp với phần mở rộng theo từng loại event, ít được lọc hoặc chưa ổn định. Sau đó tôi nhìn toán tử cụ thể: containment {{@>}} có thể dùng GIN; nếu chỉ lọc một đường dẫn như appVersion thì expression index có thể nhỏ hơn. {{jsonb_path_ops}} phù hợp containment nhưng không thay thế hoàn toàn {{jsonb_ops}} nếu cần tìm key tồn tại. Tôi cũng tính chi phí ghi: GIN làm cập nhật payload đắt và index lớn, nên không index mọi key. Cuối cùng tôi kiểm tra {{EXPLAIN ANALYZE}} cùng buffers, đo p95 và tốc độ ghi, rồi mới quyết định có tách trường JSON thành cột hay không.”

> Senior tip: ghi lại 2–3 query quan trọng và toán tử của chúng trước khi chọn operator class. Nếu một thuộc tính JSON đã trở thành điều kiện lọc/join cốt lõi, đó thường là tín hiệu nên chuyển nó thành cột có kiểu và constraint rõ ràng.`,
  follow: [
    'Khác nhau thực tế giữa {{jsonb_ops}} và {{jsonb_path_ops}} là gì, và bạn sẽ chọn dựa trên query nào?',
    'Khi nào expression index trên {{payload ->> key}} phù hợp hơn GIN toàn bộ payload?',
    'Bạn sẽ đo tác động của GIN đến tốc độ ghi và dung lượng index như thế nào?'
  ],
  tags: ['PostgreSQL', 'JSONB', 'GIN', 'index']
},
{
  id: 'sql-040',
  topic: 'sql',
  level: 'senior',
  q: 'Bảng order có rất nhiều đơn đã đóng nhưng API thường chỉ đọc đơn đang mở. Bạn muốn dùng partial index để giảm dung lượng; vì sao query dùng prepared statement có thể không dùng được index đó?',
  a: `**Tóm tắt:** Partial index chỉ lưu các dòng thỏa điều kiện cố định, ví dụ đơn {{status = 'OPEN'}}, nên nhỏ và rẻ hơn index toàn bảng khi phần lớn đơn đã đóng. PostgreSQL chỉ dùng index đó khi planner chứng minh được điều kiện query luôn bao hàm điều kiện index; plan generic của prepared statement với {{status = $1}} không biết giá trị tham số nên có thể không chứng minh được điều này.

### Thuật ngữ
- **Index** là cấu trúc phụ giúp tìm dòng mà không đọc toàn bộ bảng; đổi lại tốn đĩa và tăng chi phí ghi.
- **Partial index** là index chỉ chứa một phần dòng, được xác định bằng WHERE trong lệnh CREATE INDEX.
- **Prepared statement** là query được chuẩn bị rồi chạy lại với các giá trị khác nhau, thường giúp tái sử dụng plan và bind tham số an toàn.
- **Generic plan** là plan dùng chung cho nhiều giá trị tham số; **custom plan** được tối ưu cho giá trị lần chạy cụ thể.
- **Planner** là bộ phận PostgreSQL ước lượng chi phí các cách chạy và chọn plan.

### Vì sao không phải query nào cũng dùng được
Tạo index:
~~~sql
CREATE INDEX order_open_tenant_created_idx
    ON orders (tenant_id, created_at DESC)
    WHERE status = 'OPEN';
~~~
Index này chỉ có các đơn đang mở. Query với điều kiện cụ thể {{status = 'OPEN'}} chắc chắn chỉ yêu cầu dòng nằm trong index, nên planner có thể dùng nó. Nhưng query:
~~~sql
PREPARE orders_by_status(text, bigint) AS
SELECT id, created_at FROM orders
WHERE status = $1 AND tenant_id = $2
ORDER BY created_at DESC LIMIT 50;
~~~
khi dùng generic plan, PostgreSQL phải tạo một kế hoạch đúng cho cả {{'OPEN'}}, {{'CLOSED'}} và mọi trạng thái khác. Nếu chọn partial index chỉ chứa OPEN thì kết quả CLOSED sẽ thiếu dữ liệu. Vì vậy planner không thể mặc định dùng index đó. PostgreSQL có thể tạo custom plan cho một số lần chạy đầu, nhưng khi chuyển sang generic plan thì hành vi có thể đổi tùy thống kê và cấu hình.

### Cách xử lý an toàn
- Nếu endpoint chỉ phục vụ đơn mở, dùng một query riêng với predicate cố định {{status = 'OPEN'}}; các giá trị user nhập như tenant vẫn bind parameter bình thường.
- Nếu query thực sự phải nhận mọi status, dùng index đầy đủ như {{(status, tenant_id, created_at DESC)}} hoặc chấp nhận scan tùy phân bố dữ liệu.
- Không ghép chuỗi trạng thái tùy ý từ request để ép planner dùng index. SQL injection là rủi ro lớn hơn lợi ích; chỉ chọn giữa các câu query cố định đã kiểm soát.
- Kiểm tra plan cả query literal và prepared statement trong môi trường gần production. {{EXPLAIN EXECUTE}} cho thấy plan thực tế của prepared statement; đừng kết luận chỉ từ một query chạy tay.

### Khi nào partial index đáng dùng
| Điều kiện | Nên cân nhắc |
|---|---|
| Bảng lớn, phần cần truy vấn chiếm tỷ lệ nhỏ và có predicate ổn định | Partial index |
| Predicate thay đổi theo mọi request hoặc cần tìm mọi trạng thái | Index đầy đủ |
| Predicate có nhiều NULL/giá trị hiếm | Partial index theo điều kiện có chủ đích |

Partial index không làm query nhanh nếu predicate không trùng logic hoặc cột đầu index không khớp điều kiện/sắp xếp. Cập nhật status từ OPEN sang CLOSED cũng phải thêm hoặc gỡ entry khỏi index. Nếu phần lớn dòng OPEN thì tiết kiệm ít. Với Hibernate/Spring, query parameter hóa giúp bảo mật; không được tắt binding tùy tiện chỉ để planner đoán được trạng thái.

### Ví dụ đời thực
Một hệ thống fulfillment có 40 triệu đơn, chỉ 3% ở trạng thái OPEN. Endpoint của nhân viên kho luôn lấy 50 đơn mới nhất của một tenant. B-tree toàn bảng theo status/tenant/time chiếm 6,2 GB; nhóm thử partial index chỉ cho OPEN và đo query cụ thể thấy index 430 MB, p95 giảm từ 310 ms xuống 42 ms. Nhưng production dùng một prepared query chung cho OPEN và CLOSED, và sau khi plan chuyển sang generic, query OPEN lại đọc nhiều dòng rồi lọc. Điều tra {{EXPLAIN EXECUTE}} xác nhận không dùng partial index. Nhóm tách endpoint OPEN thành query cố định, giữ bind parameter cho tenant, rồi theo dõi tỉ lệ update status và kích thước index. Số liệu chỉ minh họa; lợi ích phụ thuộc tỷ lệ dữ liệu và workload.

### Trả lời mẫu khi phỏng vấn
“Partial index rất hữu ích khi một tập con nhỏ và có predicate ổn định, chẳng hạn chỉ 3% đơn còn OPEN. Tôi có thể index tenant và thời gian trong phần đó để giảm kích thước cũng như chi phí quét. Điều kiện quan trọng là PostgreSQL phải chứng minh query chỉ cần các dòng nằm trong index. Query literal status OPEN thỏa được; prepared statement tổng quát với status bằng tham số có thể không thỏa vì plan phải đúng cho CLOSED nữa. Tôi không khắc phục bằng nối chuỗi user input. Nếu endpoint chỉ xử lý OPEN, tôi dùng câu SQL riêng với predicate OPEN cố định và bind các giá trị khác. Nếu phải truy vấn mọi trạng thái, tôi cân nhắc index đầy đủ. Tôi kiểm tra plan của prepared statement thực tế, dữ liệu đại diện và chi phí ghi khi trạng thái thay đổi.”

> Senior tip: partial index là tối ưu hóa dựa trên điều kiện logic, không phải chỉ là index nhỏ. Trong PostgreSQL, điều kiện phải được chứng minh ở lúc lập plan; luôn kiểm tra plan query qua đúng driver và kiểu bind đang chạy ở ứng dụng.`,
  follow: [
    'Tại sao PostgreSQL không thể dùng partial index OPEN cho query generic {{status = $1}}?',
    'Làm sao giữ an toàn parameter binding mà vẫn để planner tận dụng predicate cố định?',
    'Những dấu hiệu nào cho thấy partial index không còn đáng duy trì?'
  ],
  tags: ['PostgreSQL', 'partial index', 'prepared statement', 'query planner']
},
{
  id: 'sql-041',
  topic: 'sql',
  level: 'senior',
  q: 'Một bảng con có hàng chục triệu dòng và tham chiếu bảng cha bằng foreign key nhưng chưa có index ở cột tham chiếu. Khi xóa hoặc sửa khóa của bảng cha có thể xảy ra gì, và bạn triển khai cách sửa ít ảnh hưởng production ra sao?',
  a: `**Tóm tắt:** PostgreSQL tự tạo index cho khóa chính/unique ở bảng cha nhưng không tự tạo index cho cột foreign key ở bảng con. Vì thế DELETE/UPDATE ở bảng cha có thể phải quét bảng con để kiểm tra tham chiếu, gây chậm và tăng thời gian giữ lock. Trên bảng lớn, tạo index bằng {{CREATE INDEX CONCURRENTLY}}, rồi thêm hoặc kiểm tra constraint theo từng bước thay vì chặn bảng bằng một migration dài.

### Thuật ngữ
- **Foreign key (FK)** là ràng buộc đảm bảo giá trị ở bảng con trỏ tới một dòng tồn tại ở bảng cha.
- **Index ở phía tham chiếu** là index trên cột FK của bảng con; nó giúp tìm nhanh các dòng con theo id cha.
- **Lock** là khóa phối hợp truy cập đồng thời; thao tác DDL có thể phải đợi hoặc chặn một số thao tác khác.
- **CONCURRENTLY** tạo index trong nhiều giai đoạn để cho phép INSERT/UPDATE/DELETE tiếp tục phần lớn thời gian; không có nghĩa là hoàn toàn không tốn tài nguyên.
- **NOT VALID** tạo FK mới mà chưa quét xác nhận toàn bộ dữ liệu cũ; dữ liệu ghi mới vẫn phải tuân theo constraint.

### Điều gì xảy ra nếu thiếu index
Giả sử {{invoice_line.invoice_id}} tham chiếu {{invoice.id}}. Khi xóa invoice với {{ON DELETE RESTRICT}}, DB cần tìm xem còn dòng invoice_line nào trỏ tới nó không. Không có index phù hợp thì có thể phải đọc hàng triệu dòng con. Với {{ON DELETE CASCADE}}, DB cũng phải tìm rồi xóa các dòng con; thiếu index khiến phần tìm kiếm này đắt. Vì sao PostgreSQL không tự tạo index FK? Cách truy vấn bảng con rất đa dạng, và không phải FK nào cũng cần index; DB để ứng dụng quyết định trade-off dung lượng và tốc độ ghi.

~~~sql
-- Tạo riêng ngoài transaction; nhiều migration tool cần bật chế độ autocommit
CREATE INDEX CONCURRENTLY invoice_line_invoice_id_idx
    ON invoice_line (invoice_id);

-- Thêm FK mới khi cần triển khai kiểm tra dữ liệu cũ riêng
ALTER TABLE invoice_line
    ADD CONSTRAINT invoice_line_invoice_fk
    FOREIGN KEY (invoice_id) REFERENCES invoice(id) NOT VALID;
ALTER TABLE invoice_line VALIDATE CONSTRAINT invoice_line_invoice_fk;
~~~
Nếu FK đã tồn tại thì chỉ cần index, không thêm constraint trùng. {{VALIDATE CONSTRAINT}} kiểm tra dữ liệu cũ; việc tách bước giúp tránh một lần thêm FK phải quét toàn bảng ngay trong thời điểm nhạy cảm. Cần xác nhận cú pháp và trạng thái migration với phiên bản PostgreSQL, công cụ deploy và constraint hiện hữu trước khi chạy.

### Triển khai và kiểm tra
1. Dùng catalog/metadata để xác nhận cột FK, constraint và index thực tế; không suy luận chỉ từ entity JPA.
2. Tạo index CONCURRENTLY trong migration không nằm trong transaction. Lệnh này quét bảng nhiều lượt, tiêu thụ I/O và có thể chờ transaction dài.
3. Nếu thêm FK mới, dùng NOT VALID khi phù hợp rồi VALIDATE ở bước riêng. Theo dõi lock wait, replication lag, I/O và thời gian chạy.
4. Chạy {{EXPLAIN}} cho thao tác truy vấn con theo FK và test DELETE/UPDATE ở staging. Xác nhận không tạo index trùng với index có cùng cột đầu.

| Thao tác | Hành vi |
|---|---|
| Tạo index thường | thường nhanh hơn, nhưng có thể chặn ghi trong lúc tạo |
| Tạo CONCURRENTLY | ghi tiếp tục phần lớn thời gian, nhưng lâu hơn/tốn I/O và không chạy trong transaction block |
| FK NOT VALID rồi VALIDATE | tách tạo constraint khỏi kiểm tra toàn bộ dữ liệu cũ |

Nếu CREATE INDEX CONCURRENTLY thất bại, PostgreSQL có thể để lại index INVALID; cần kiểm tra catalog và dọn đúng index lỗi trước khi retry. Không chạy hàng loạt index concurrently cùng lúc trên cùng storage khi đang có tải. Index cũng làm INSERT/UPDATE/DELETE tốn thêm ghi và chiếm dung lượng.

### Ví dụ đời thực
Một hệ thống hóa đơn có 32 triệu {{invoice_line}} và FK tới {{invoice}}. Xóa invoice hết hạn đôi lúc mất 19 giây, trong khi API xóa có timeout 5 giây; dashboard cho thấy lock wait ở bảng con. Plan/đo thử trên bản sao cho thấy kiểm tra quan hệ phải đọc phần lớn bảng vì chỉ có index ở bảng cha. Nhóm tạo index {{invoice_id}} bằng CONCURRENTLY ngoài giờ cao điểm; tác vụ tạo kéo dài 11 phút và I/O tăng, nhưng ghi vẫn hoạt động. Sau khi index hoàn tất, kiểm tra lại thao tác cùng dạng mất dưới 80 ms. Họ thêm cảnh báo cho migration và kiểm tra index FK trong schema review. Đây là ví dụ minh họa, không phải bảo đảm về thời gian.

### Trả lời mẫu khi phỏng vấn
“Tôi kiểm tra cả hai phía của foreign key. PostgreSQL đảm bảo khóa cha được index qua primary key hoặc unique constraint, nhưng không tự tạo index ở cột tham chiếu của bảng con. Khi xóa hoặc đổi khóa cha, DB cần tìm các dòng con để thực thi RESTRICT hay CASCADE; không có index thì có thể quét cả bảng lớn, kéo dài transaction và giữ lock lâu. Với bảng production, tôi không tạo index thường một cách bất ngờ. Tôi xem tải và migration tool, tạo index CONCURRENTLY trong chế độ không bao transaction, theo dõi I/O và lock wait, rồi xác nhận plan và thử thao tác xóa. Nếu đang thêm FK mới, có thể tách ADD NOT VALID và VALIDATE để kiểm tra dữ liệu cũ ở bước kiểm soát hơn. Tôi cũng kiểm tra index trùng và nhớ rằng mọi index bổ sung đều tăng chi phí ghi.”

> Senior tip: audit index phía con cho các FK mà ứng dụng thường xóa/cập nhật cha hoặc join theo FK. Không thêm máy móc cho mọi FK: đo truy vấn, tần suất ghi và kích thước bảng, rồi chọn thứ tự cột phù hợp.`,
  follow: [
    'Vì sao PostgreSQL không tự tạo index trên cột foreign key ở bảng con?',
    'Điều gì có thể còn lại sau khi {{CREATE INDEX CONCURRENTLY}} thất bại và bạn xử lý thế nào?',
    'ADD CONSTRAINT NOT VALID và VALIDATE CONSTRAINT giúp triển khai khác nhau ra sao?'
  ],
  tags: ['PostgreSQL', 'foreign key', 'CREATE INDEX CONCURRENTLY', 'migration']
},
{
  id: 'sql-042',
  topic: 'sql',
  level: 'mid',
  q: 'Bạn cần hiển thị ba giao dịch mới nhất cho mỗi tài khoản, nhưng chỉ tài khoản đang hoạt động mới có giao dịch. Khi nào {{LATERAL JOIN}} giúp viết query rõ và nhanh hơn, và cần index gì?',
  a: `**Tóm tắt:** {{LATERAL}} cho phép một subquery ở FROM tham chiếu các cột của dòng đứng trước nó. Với mỗi tài khoản, có thể tìm tối đa ba giao dịch mới nhất bằng {{ORDER BY created_at DESC LIMIT 3}}; index bắt đầu bằng account_id rồi đến created_at giúp DB dừng sớm thay vì xếp hạng toàn bộ giao dịch.

### Thuật ngữ
- **Subquery** là câu SELECT lồng trong câu SQL khác.
- **LATERAL** làm subquery được đánh giá với giá trị của dòng từ bảng đứng trước trong FROM, giống gọi một phép tra cứu riêng cho từng tài khoản.
- **Nested loop** là cách chạy lặp: lấy một tài khoản, tra giao dịch, rồi chuyển sang tài khoản kế tiếp.
- **B-tree index** là cấu trúc sắp xếp theo khóa, hỗ trợ tìm theo tiền tố và lấy dữ liệu theo thứ tự.

### Cách hoạt động
Không có LATERAL, subquery trong FROM thông thường không thể nhìn thấy alias của bảng trước đó. LATERAL mở khả năng đó:
~~~sql
SELECT a.id AS account_id, t.id AS transaction_id, t.created_at
FROM account a
JOIN LATERAL (
    SELECT id, created_at
    FROM transaction t
    WHERE t.account_id = a.id
    ORDER BY t.created_at DESC, t.id DESC
    LIMIT 3
) t ON true
WHERE a.active = true;
~~~
DB lấy từng account đang hoạt động, dùng id đó để tìm các transaction tương ứng, duyệt theo thứ tự mới nhất và dừng sau ba dòng. {{JOIN LATERAL}} loại tài khoản không có giao dịch; {{LEFT JOIN LATERAL (...) t ON true}} giữ cả tài khoản không có giao dịch và trả các cột transaction là NULL.

Index nên khớp điều kiện bằng và thứ tự:
~~~sql
CREATE INDEX transaction_account_created_idx
    ON transaction (account_id, created_at DESC, id DESC);
~~~
{{account_id}} đứng trước vì mỗi lần tra cứu đã biết account; thời gian và id sau đó cho phép lấy giao dịch mới nhất với thứ tự ổn định. {{id}} là tie-break khi hai giao dịch cùng timestamp. Cần xem plan để biết index có được chọn và số lần subplan chạy.

### Trade-off: LATERAL hay window function
| Cách | Phù hợp | Lưu ý |
|---|---|---|
| LATERAL + LIMIT | ít/vừa tài khoản cần lấy, mỗi nhóm chỉ cần top-N | có một lần tra cứu cho mỗi tài khoản |
| ROW_NUMBER theo account_id | cần xếp hạng/tính thêm nhiều dòng hoặc xử lý phạm vi lớn | thường phải đọc và xếp hạng nhiều giao dịch |

Nếu có 50 tài khoản và mỗi tài khoản có hàng triệu giao dịch, LATERAL cùng index có thể chỉ đọc khoảng 150 dòng cần thiết. Nếu phải lấy gần như toàn bộ tài khoản và top-N lớn, lặp nhiều lần có thể đắt; window function có thể tối ưu hơn tùy dữ liệu. Đừng khẳng định LATERAL luôn nhanh: cardinality, index, bộ lọc và cache quyết định. Kiểm tra {{EXPLAIN (ANALYZE, BUFFERS)}}.

### Lỗi hay gặp
- Quên {{id DESC}} khi thời gian trùng: kết quả top 3 có thể đổi giữa các lần chạy.
- Đặt điều kiện bảng con sai chỗ với LEFT JOIN: điều kiện trong WHERE có thể loại dòng NULL và biến kết quả thành inner join.
- Thiếu index account_id: mỗi tài khoản có thể kích hoạt scan lớn.
- Lấy account rất nhiều nhưng chỉ cần ít dòng trên toàn bảng: hàng loạt index lookup có thể tệ hơn một scan/sort tổng.

### Ví dụ đời thực
Trang tài khoản của support hiển thị 3 khoản mới nhất cho 240 tài khoản đang hoạt động. Bảng transaction có 26 triệu dòng. Query đầu dùng ROW_NUMBER trên toàn bảng để xếp hạng rồi lọc hạng nhỏ hơn hoặc bằng 3; p95 khoảng 680 ms và đọc 160 nghìn buffers. Sau khi index theo account_id, thời gian và id, nhóm thử LATERAL cho 240 tài khoản, thấy plan dừng sau vài dòng mỗi account; p95 giảm còn 95 ms và buffers xuống 7.800. Họ giữ window query cho báo cáo toàn bộ tài khoản, vì tập đầu vào ở báo cáo khác. Số liệu mang tính minh họa và phải được xác nhận trên workload thật.

### Trả lời mẫu khi phỏng vấn
“LATERAL hữu ích khi tôi cần một truy vấn con phụ thuộc vào từng dòng ngoài, chẳng hạn lấy ba giao dịch mới nhất của mỗi tài khoản. Tôi lọc tài khoản trước, rồi subquery LATERAL nhận account id, sắp theo thời gian giảm dần và giới hạn ba dòng. Index bắt đầu bằng account_id, tiếp theo là created_at và khóa id để xử lý timestamp trùng. Nếu cần giữ tài khoản không có giao dịch, tôi dùng LEFT JOIN LATERAL. Tôi không mặc định cách này tốt hơn window function: khi đầu vào ít và top-N nhỏ, index lookup có thể dừng sớm; khi cần xử lý gần như mọi dòng, window function có thể tránh quá nhiều lần tra cứu. Tôi so sánh hai plan bằng actual rows, loops và buffers trên dữ liệu có phân bố gần production. Nếu dữ liệu tăng, tôi lại xem lại plan vì cardinality thay đổi có thể đảo ngược lựa chọn giữa LATERAL và window function.”

> Senior tip: trong plan LATERAL, kiểm tra số {{loops}} của subplan. Nếu outer query trả hàng triệu dòng, một inner lookup rẻ nhưng lặp hàng triệu lần vẫn có thể thành nút thắt.`,
  follow: [
    'Khi nào dùng {{LEFT JOIN LATERAL}} thay cho {{JOIN LATERAL}}?',
    'Vì sao index cho truy vấn này nên bắt đầu bằng {{account_id}}?',
    'Bạn sẽ dựa vào dấu hiệu nào trong EXPLAIN để so sánh LATERAL với ROW_NUMBER?'
  ],
  tags: ['PostgreSQL', 'LATERAL', 'top-N', 'B-tree']
},
{
  id: 'sql-043',
  topic: 'sql',
  level: 'mid',
  q: 'Một API thỉnh thoảng treo vì transaction giữ connection lâu dù không chạy query. PostgreSQL có những timeout nào giúp giới hạn câu SQL, chờ lock và transaction bị bỏ quên, và nên áp dụng chúng ra sao?',
  a: `**Tóm tắt:** {{statement_timeout}} giới hạn thời gian một câu lệnh chạy; {{lock_timeout}} giới hạn thời gian chờ lock; {{idle_in_transaction_session_timeout}} chấm dứt session bị bỏ idle khi vẫn ở trong transaction. Chúng giải quyết ba tình huống khác nhau. Đặt timeout theo loại request và transaction, ưu tiên {{SET LOCAL}} cho phạm vi một transaction, rồi xử lý lỗi timeout có chủ đích ở ứng dụng.

### Thuật ngữ
- **Transaction** là nhóm thao tác cùng commit hoặc rollback.
- **Connection pool** là tập kết nối DB dùng lại; nếu mọi connection bị giữ, request mới phải xếp hàng.
- **Lock wait** là thời gian câu lệnh đợi transaction khác nhả khóa.
- **Idle in transaction** là session đã BEGIN nhưng đang không chạy câu lệnh và chưa commit/rollback.
- **Timeout** là giới hạn chờ/chạy; khi hết hạn PostgreSQL hủy câu lệnh hoặc session tùy loại.

### Ba timeout không thay thế nhau
| Setting | Giới hạn | Ví dụ dùng |
|---|---|---|
| {{statement_timeout}} | tổng thời gian thực thi một câu SQL | chặn query/report chạy vô hạn |
| {{lock_timeout}} | thời gian chờ lấy lock | fail nhanh thay vì chờ migration/ghi khác |
| {{idle_in_transaction_session_timeout}} | thời gian idle trong transaction mở | thu hồi connection bị code bỏ quên |

Nếu {{lock_timeout}} dài hơn {{statement_timeout}}, câu lệnh thường bị statement timeout trước; chọn giá trị có chủ đích. Timeout quá thấp cũng tạo lỗi giả dưới tải, khiến retry làm tình hình tệ hơn. Nó không thay thế tối ưu query, index, giới hạn concurrency hay deadline ở HTTP client.

Có thể giới hạn theo một transaction:
~~~sql
BEGIN;
SET LOCAL lock_timeout = '300ms';
SET LOCAL statement_timeout = '2s';
SELECT id FROM orders WHERE id = 42 FOR UPDATE;
-- ứng dụng xử lý kết quả rồi COMMIT hoặc ROLLBACK
COMMIT;
~~~
{{SET LOCAL}} chỉ tồn tại tới khi transaction kết thúc, tránh để cấu hình rò rỉ qua connection pool sang request kế tiếp. Câu {{FOR UPDATE}} lấy row lock để bảo vệ cập nhật; nếu transaction khác đang giữ lock, lock_timeout có thể hủy câu lệnh đang chờ. Trong Spring, đặt cài đặt này bên trong đúng transaction bằng JDBC hoặc cơ chế đã được kiểm chứng với DB driver; không dựa vào connection chưa chắc đã gắn với transaction.

### Xử lý ở Java/Spring
Khi timeout, câu lệnh bị hủy nhưng transaction thường ở trạng thái lỗi; ứng dụng phải rollback, không tiếp tục dùng transaction như bình thường. Bắt lỗi ở ranh giới phù hợp, log SQL state/định danh request và trả lỗi hoặc retry có giới hạn nếu thao tác idempotent. Không retry vô điều kiện: query chậm do thiếu index sẽ chỉ tăng tải. Với pool, theo dõi số active/idle, thời gian chờ lấy connection và transaction mở lâu.

### Pitfall production
- Global statement_timeout quá ngắn làm migration, batch hoặc query báo cáo hỏng dù endpoint tương tác vẫn ổn.
- Idle timeout quá gắt có thể kết thúc transaction của tác vụ hợp lệ đang tạm dừng.
- Hủy câu SQL không tự hoàn tác side effect ở hệ thống ngoài DB; transaction DB phải rollback và luồng nghiệp vụ cần thiết kế rõ.
- Timeout ở DB dài hơn timeout HTTP khiến client đã bỏ cuộc nhưng backend vẫn giữ connection chạy.

### Ví dụ đời thực
Một service có pool 40 connection, p99 tăng từ 120 ms lên 4 giây. Dashboard cho thấy 16 connection idle in transaction lâu hơn 90 giây; một luồng Java mở transaction trước khi gọi API đối tác nên giữ snapshot và connection khi chờ mạng. Nhóm sửa thứ tự để không giữ transaction qua network call, thêm timeout request 2 giây và timeout DB theo endpoint; lock_timeout 300 ms cho thao tác tương tác, còn báo cáo có ngân sách riêng. Sau triển khai, connection active cao điểm giảm từ 38 xuống 21, transaction lâu nhất dưới 3 giây. Đây là tình huống minh họa; timeout phải phù hợp SLO và tải thực tế.

### Trả lời mẫu khi phỏng vấn
“Tôi phân biệt timeout chạy query, timeout chờ khóa và timeout session bị bỏ trong transaction. statement_timeout bảo vệ DB khỏi một câu lệnh chạy quá lâu; lock_timeout làm thao tác ghi fail nhanh khi đang chờ lock; idle_in_transaction_session_timeout xử lý session đã mở transaction nhưng không làm gì. Tôi không đặt một giá trị ngắn toàn cục cho mọi workload. Tôi chọn ngân sách theo endpoint và loại query, có thể dùng SET LOCAL để phạm vi chỉ một transaction, và đặt timeout DB phù hợp với deadline HTTP. Khi timeout, ứng dụng rollback transaction, ghi nhận lỗi và chỉ retry nếu thao tác an toàn, có giới hạn. Đồng thời tôi điều tra nguyên nhân bằng query plan, lock monitoring và số liệu connection pool; timeout chỉ là hàng rào, không phải cách sửa query tệ. Tôi cũng cảnh báo khi timeout xảy ra quá nhiều lần thay vì lùi lùi giãn giới hạn, để điều tra nguyên gốc thay vì che giấu vấn đề.”

> Senior tip: đo cả thời gian lấy connection từ pool, thời gian chờ lock và thời gian chạy SQL. Nếu chỉ nhìn latency tổng, bạn dễ sửa nhầm query trong khi nguyên nhân là transaction giữ connection lúc chờ HTTP.`,
  follow: [
    'Khác nhau giữa {{lock_timeout}} và {{statement_timeout}} là gì?',
    'Vì sao {{SET LOCAL}} an toàn hơn việc đổi setting trên connection pool dùng chung?',
    'Ứng dụng Spring nên làm gì với transaction sau khi PostgreSQL hủy câu lệnh do timeout?'
  ],
  tags: ['PostgreSQL', 'timeout', 'transaction', 'connection pool']
},
{
  id: 'sql-044',
  topic: 'sql',
  level: 'senior',
  q: 'Một job cần nạp vài triệu dòng từ file vào PostgreSQL mỗi đêm. Bạn chọn JPA saveAll, JDBC batch hay COPY, và làm thế nào để dữ liệu lỗi không làm hỏng cả lần nạp?',
  a: `**Tóm tắt:** Với nạp dữ liệu lớn vào PostgreSQL, {{COPY FROM STDIN}} thường đạt thông lượng cao vì gửi nhiều dòng qua một giao thức chuyên dụng; JDBC batch là lựa chọn dễ tích hợp hơn khi cần xử lý từng nhóm và dùng câu INSERT chuẩn. {{saveAll}} của JPA không đảm bảo một lệnh bulk hay một round-trip: cần đo SQL và cấu hình batching. Để cô lập lỗi, nạp vào staging, validate, rồi chuyển dữ liệu trong transaction có kiểm soát.

### Thuật ngữ
- **Round-trip** là một lượt trao đổi giữa ứng dụng và DB; hàng triệu lượt nhỏ thường chậm hơn gửi theo lô.
- **Batch** là gom nhiều câu lệnh để gửi/xử lý cùng lượt.
- **COPY** là giao thức nạp/xuất dữ liệu hàng loạt của PostgreSQL.
- **Staging table** là bảng trung gian để tiếp nhận, kiểm tra và làm sạch dữ liệu trước khi đưa vào bảng chính.
- **Atomicity** nghĩa là thao tác được commit toàn bộ hoặc rollback toàn bộ trong một transaction.

### So sánh phương án
| Phương án | Hợp khi | Trade-off |
|---|---|---|
| JPA từng entity | khối lượng nhỏ, cần lifecycle/cascade/validation entity | overhead ORM, nhiều SQL và bộ nhớ persistence context |
| JDBC batch | muốn kiểm soát SQL, mapping Java và batch size | cần xử lý batch lỗi, commit và retry |
| PostgreSQL COPY | nạp hàng loạt file/dòng đơn giản, thông lượng cao | API thường phụ thuộc pgjdbc; cần tự quản validation và staging |

{{saveAll}} là API lưu nhiều entity nhưng không có nghĩa chắc chắn chỉ sinh một statement. Hibernate có thể gửi INSERT theo batch nếu bật batching và cấu hình phù hợp; identity generation có thể cản batching. Với hàng triệu dòng, giữ toàn bộ entity trong persistence context làm heap tăng. Đo số statement, batch size, allocation và thời gian commit trước khi chọn.

### Nạp qua staging
~~~sql
CREATE TEMP TABLE stage_event (
    external_id text,
    occurred_at timestamptz,
    amount numeric
) ON COMMIT DROP;

-- Ứng dụng nạp staging bằng COPY FROM STDIN hoặc JDBC batch
INSERT INTO event (external_id, occurred_at, amount)
SELECT external_id, occurred_at, amount
FROM stage_event
WHERE external_id IS NOT NULL AND amount >= 0
ON CONFLICT (external_id) DO UPDATE
SET occurred_at = EXCLUDED.occurred_at,
    amount = EXCLUDED.amount;
~~~
Trong code thật, {{COPY FROM STDIN}} được gọi từ driver PostgreSQL, không phải bằng cách để server DB đọc đường dẫn file tùy ý. Staging cho phép đếm dòng lỗi, kiểm tra schema/giá trị, loại bản trùng và so sánh số lượng trước khi sửa bảng chính. Nếu cần lưu dòng lỗi, thêm cột source row/error hoặc bảng reject riêng thay vì âm thầm bỏ chúng.

### Batch size và transaction
Batch quá nhỏ tạo nhiều round-trip; quá lớn làm tăng bộ nhớ, thời gian lock, WAL và độ khó retry. Thử các mức như 500, 2.000, 5.000 dòng trong môi trường gần production; chọn theo throughput và latency commit. Với COPY lớn, có thể nạp staging thành từng phần; quyết định transaction toàn file hay từng chunk dựa trên yêu cầu atomicity. Chunk commit nghĩa là job có thể dừng giữa chừng, nên cần checkpoint hoặc idempotent key để chạy lại không nhân đôi.

Sau khi nạp, index và constraint trên bảng chính có thể làm ghi chậm nhưng bảo vệ dữ liệu. Không tắt constraint một cách tùy tiện. Với upsert, khóa duy nhất là nền tảng chống race condition; thiết kế xung đột theo khóa nghiệp vụ và đảm bảo mỗi lô không chứa cùng key nhiều lần nếu query có thể cập nhật cùng dòng nhiều lần.

### Ví dụ đời thực
Một job nhận 2,4 triệu event/đêm. Phiên bản đầu gọi repository.saveAll với từng entity, giữ cả danh sách trong bộ nhớ và hoàn tất sau 31 phút; heap tăng thêm 1,1 GB. Đo SQL cho thấy cấu hình batching chưa hoạt động. Nhóm chuyển sang COPY vào staging theo lô, kiểm tra 0,07% dòng lỗi vào bảng reject, rồi upsert các dòng hợp lệ bằng khóa external_id. Job chạy 4 phút 20 giây, heap đỉnh thấp hơn 420 MB; retry cùng file không tạo bản ghi trùng. Đây là ví dụ minh họa, hiệu quả thực tế phụ thuộc disk, WAL, index và cấu hình DB.

### Trả lời mẫu khi phỏng vấn
“Tôi trước tiên hỏi yêu cầu về tốc độ, xử lý lỗi và atomicity. Với vài triệu dòng trên PostgreSQL, COPY thường là lựa chọn thông lượng cao; JDBC batch dễ dùng hơn nếu cần mapping hoặc xử lý theo chunk. Tôi không coi JPA saveAll là bulk insert tự động: Hibernate có thể cần cấu hình batch, và persistence context giữ nhiều entity có thể làm heap tăng. Tôi thường nạp vào staging, validate schema và business rule, thống kê dòng hợp lệ/lỗi, rồi merge vào bảng chính theo unique key. Nếu commit theo chunk, job phải idempotent và có checkpoint để chạy lại an toàn; nếu cần all-or-nothing thì phải chấp nhận transaction và WAL lớn hơn. Tôi benchmark batch size, đo thời gian commit, WAL, heap và replication lag, thay vì chỉ so số dòng mỗi giây. Việc theo dõi replication lag cũng đảm bảo replica không bị trễ quá mức ảnh hưởng truy vấn đọc.”

> Senior tip: theo dõi cả WAL generation và replication lag khi benchmark bulk load. Tốc độ nạp tăng không có ích nếu replica trễ hàng chục phút hoặc bảng chính bị khóa lâu.`,
  follow: [
    'Vì sao {{saveAll}} không bảo đảm chỉ gửi một lệnh INSERT tới database?',
    'Khi nào chọn COPY, JDBC batch hoặc JPA thay vì luôn chọn phương án nhanh nhất?',
    'Nếu job commit theo chunk rồi bị dừng giữa chừng, làm sao chạy lại không tạo dữ liệu trùng?'
  ],
  tags: ['PostgreSQL', 'COPY', 'JDBC batch', 'bulk load', 'staging']
},
{
  id: 'sql-045',
  topic: 'sql',
  level: 'lead',
  q: 'Bảng {{order}} có 800 triệu dòng và 5 truy vấn nóng dưới đây. Bạn thiết kế bộ index thế nào, và vì sao thứ tự cột trong composite index quyết định index có dùng được cho cả ORDER BY hay không?',
  a: `**Tóm tắt:** Index composite chỉ dùng được cho **tiền tố bên trái** và chỉ trả kết quả đúng thứ tự nếu các cột ORDER BY nằm ở đầu danh sách cột. Quy tắc thực dụng khi cả lọc lẫn sắp xếp đều quan trọng: **equality trước → ORDER BY tiếp → range sau cùng**. Ít index mà đúng còn tốt hơn nhiều index, vì mỗi index là "thuế ghi" trên mọi INSERT/UPDATE/DELETE.

### Index B-tree thực chất là gì
Hãy hình dung cuốn từ điển: từ được xếp theo alphabet, nên muốn tra "bắt đầu bằng AB" bạn chỉ cần mở đúng trang. Index B-tree của PostgreSQL cũng vậy: mỗi nút lá chứa cặp **(giá trị khóa, ctid)** — ctid là "trang vật lý + vị trí dòng" trỏ ngược về bảng (heap). Ba hệ quả quan trọng:

- Muốn tìm nhanh, điều kiện phải nằm trên **tiền tố bên trái** của danh sách cột trong index (leftmost prefix).
- Đọc theo index cho kết quả **đã sắp sẵn** theo thứ tự cột của index → DB không phải sort.
- Mỗi index phải chèn/sửa/xoá entry mỗi khi bảng thay đổi → ghi chậm hơn, tốn thêm đĩa và cache.

### Quy tắc thiết kế khi cả lọc lẫn ORDER BY đều quan trọng
1. **Cột equality** ({{=}}, {{IN}}) đặt trước: chúng biến điều kiện thành "một điểm trên cây".
2. **Cột ORDER BY** đặt tiếp: nhờ vậy kết quả trả về đúng thứ tự, không cần Sort.
3. **Cột range** ({{>}}, {{<}}, {{BETWEEN}}) đặt sau cùng.

Vì sao range phải đứng sau ORDER BY? Index {{idx(a, b, c)}} sắp theo {{a}}, rồi {{b}}, rồi {{c}}. Nếu điều kiện là {{a = 1 AND b > 5 ORDER BY c}}, thì các dòng thỏa {{b > 5}} nằm rải trên **nhiều nhóm b khác nhau**, trong mỗi nhóm c có thứ tự, nhưng **xuyên các nhóm thì c không còn thứ tự toàn cục** → DB vẫn phải sort. Nếu điều kiện là {{a = 1 AND c = 3 ORDER BY b}}, index dùng được: mọi dòng đều có {{c = 3}}, nên thứ tự theo {{b}} vẫn đúng.

Ngoại lệ: khi cột range **rất selective** (lọc còn vài trăm dòng), index {{a, b}} rồi sort có thể nhanh hơn index {{a, c}}; hãy so bằng {{EXPLAIN (ANALYZE, BUFFERS)}} thay vì đoán.

### Năm truy vấn nóng và index tương ứng
| # | Truy vấn | Index chọn | Vì sao |
|---|---|---|---|
| 1 | {{merchant_id = ? AND status = 'OPEN' ORDER BY created_at DESC LIMIT 20}} | {{idx_o_merchant_status_time(merchant_id, status, created_at DESC)}} | hai equality + ORDER BY khớp chiều index → đọc đúng 20 dòng |
| 2 | {{merchant_id = ? AND created_at BETWEEN ? AND ?}} (không lọc status) | {{idx_o_merchant_time(merchant_id, created_at DESC)}} | equality rồi range; không cần sort nếu ORDER BY cùng cột |
| 3 | {{status = 'OPEN' ORDER BY created_at DESC LIMIT 50}} (không có merchant) | {{idx_o_open_time(created_at DESC) WHERE status = 'OPEN'}} | partial index: nhỏ, chỉ chứa đơn đang mở |
| 4 | {{ORDER BY total_amount DESC LIMIT 20}} (bảng xếp hạng) | {{idx_o_total(total_amount DESC)}} | ORDER BY toàn cục, không có equality |
| 5 | tra cứu theo {{id}} | primary key | đã có sẵn |

~~~sql
-- 1) danh sách đơn đang mở của một merchant
SELECT id, created_at, total
FROM orders
WHERE merchant_id = $1 AND status = 'OPEN'
ORDER BY created_at DESC
LIMIT 20;
-- index khớp: (merchant_id, status, created_at DESC)

-- 2) tra cứu theo khoảng ngày, không filter status
SELECT id, created_at, total
FROM orders
WHERE merchant_id = $1
  AND created_at >= $2 AND created_at < $3
ORDER BY created_at DESC;
-- index khớp: (merchant_id, created_at DESC)
~~~

~~~text
Có index (merchant_id, status, created_at DESC):
  Limit
    -> Index Scan using idx_o_merchant_status_time on orders
         Index Cond: (merchant_id = 8841 AND status = 'OPEN')
       (actual rows=20, thời gian ~0,4 ms)          <- dừng ngay sau 20 dòng

Không có index:
  Limit
    -> Sort (top-N heapsort, Memory: 27kB)
         -> Seq Scan on orders  (actual rows=812.000.000, ~2,1 s)
       (phải đọc và sắp xếp toàn bảng)
~~~

Vì index {{idx_o_merchant_status_time}} bắt đầu bằng {{merchant_id}}, nó **không** giúp gì cho truy vấn #4 (ORDER BY total_amount toàn cục) và chỉ giúp một phần cho #2. Đó là lý do #2 cần index riêng: index (merchant_id, status, created_at) vẫn dùng được cho #2 nhưng phải đọc cả các entry {{status = 'OPEN'}}, {{status = 'CLOSED'}}… rồi lọc — nếu mỗi merchant có 200.000 đơn thì tốn hơn index chuyên biệt 3–5 lần.

### Vì sao không tạo 5 index
- Mỗi index tốn đĩa: trên 800 triệu dòng, một index 3 cột cỡ 60–90GB; 5 index là 300–450GB.
- Mỗi INSERT phải cập nhật mọi index (gây WAL, buffer eviction). Đo thực tế: thêm 3 index làm p95 ghi tăng khoảng 0,6–1,2 ms.
- Index làm loãng cache (shared_buffers) của cả truy vấn khác.
- Index có tiền tố trùng ({{a}}) và ({{a, b}}) là dư: index rộng hơn ({{a, b}}) thường đã phục vụ được truy vấn chỉ cần ({{a}}).

### Lỗi hay gặp
- **Bỏ sót cột đầu**: điều kiện {{WHERE status = 'OPEN'}} không dùng được index {{idx(merchant_id, status)}}; đây là bẫy phổ biến nhất.
- **OR làm mất index**: {{WHERE merchant_id = 1 OR status = 'OPEN'}} thường khiến planner chuyển sang Bitmap Scan hoặc Seq Scan; tách thành {{UNION ALL}} hai nhánh có index riêng thường nhanh hơn.
- **Thứ tự lẫn lộn trong ORDER BY**: {{ORDER BY created_at DESC, total ASC}} không khớp index một chiều đơn giản; PostgreSQL hiện đại cho phép khai báo hướng cho từng cột, nhưng index phải được tạo đúng cặp hướng đó.
- **NULLS FIRST/LAST**: mặc định PostgreSQL là {{ASC → NULLS LAST}}, {{DESC → NULLS FIRST}}; index phải cùng hướng NULL với ORDER BY thì mới tránh sort.
- **Cột select quá nhiều**: nếu index không chứa cột cần trả về, mỗi dòng vẫn phải đọc heap; cân nhắc INCLUDE (xem câu covering index).

### Ví dụ đời thực
Bảng {{orders}} 812 triệu dòng, 2,4TB, 5.000 merchant. Màn hình "đơn đang mở" của merchant lớn (1,8 triệu đơn) chạy p95 1,9 giây vì planner dùng index {{idx(merchant_id)}} rồi Sort 1,8 triệu dòng (đo bằng {{EXPLAIN (ANALYZE, BUFFERS)}}: {{Sort Method: external merge Disk: 210MB}} — tràn đĩa vì work_mem 4MB). Nhóm thêm {{idx_o_merchant_status_time(merchant_id, status, created_at DESC)}}: p95 còn 7 ms, không còn Sort. Truy vấn báo cáo theo ngày được thêm {{idx_o_merchant_time}}: 4,2 s → 180 ms. Sau 30 ngày, kiểm tra {{pg_stat_user_indexes}} thấy 4 index {{idx_scan = 0}} (do đổi contract API) và xoá chúng, tiết kiệm 168GB. Tổng dung lượng index giảm từ 420GB xuống 96GB; p95 ghi của API tạo đơn tăng 0,3 ms (chấp nhận được).

### Trả lời mẫu khi phỏng vấn
"Tôi bắt đầu từ các truy vấn thật, không thêm index theo cảm tính. Với mỗi truy vấn tôi hỏi ba thứ: cột nào so sánh bằng, cột nào sắp xếp, cột nào là khoảng. Quy tắc tôi theo là equality trước, cột ORDER BY tiếp, cột range sau cùng, vì sau một range thì thứ tự của cột phía sau không còn toàn cục nên DB vẫn phải sort. Nếu ORDER BY khớp với index, DB đọc thẳng N dòng đầu và dừng, rất nhanh với LIMIT. Với truy vấn không có equality, tôi dùng partial index cho phần dữ liệu nóng, còn truy vấn toàn cục thì dùng index riêng hoặc materialized view. Tôi kiểm chứng bằng EXPLAIN ANALYZE, và định kỳ xoá index không được dùng: mỗi index là thuế trên mọi lần ghi và làm loãng cache. Tôi cũng kiểm tra rằng index mới không làm trơn trệ các truy vấn ghi hiện có trên bảng lớn."

> Senior tip: index tốt là index **đúng cho một truy vấn cụ thể**, không phải index "cho mọi truy vấn". Trước khi thêm index, hãy hỏi "truy vấn nào sẽ chậm gấp 10 lần nếu thiếu nó?" — nếu không trả lời được, đừng thêm.

`,
  follow: [
    'Vì sao {{idx(merchant_id, status, created_at)}} không dùng được cho truy vấn chỉ lọc {{status = "OPEN"}}?',
    'Khi nào nên dùng partial index thay vì composite index, và planner dựa vào đâu để chọn nó?',
    'Bảng đã có index đúng nhưng EXPLAIN vẫn hiện Sort: bạn kiểm tra gì trước tiên?'
  ],
  tags: ['index', 'composite index', 'ORDER BY', 'index design', 'leftmost prefix']
},
{
  id: 'sql-046',
  topic: 'sql',
  level: 'lead',
  q: 'Covering index (INCLUDE) giúp tránh đọc bảng như thế nào? Vì sao một index-only scan vẫn có thể chậm gấp 50 lần dù index chứa đủ cột?',
  a: `**Tóm tắt:** Index-only scan chỉ xảy ra khi **mọi cột SELECT đều có trong index** (cột khóa hoặc cột INCLUDE) **và** trang heap được visibility map đánh dấu "all visible". Nếu thiếu một trong hai, DB phải **Heap Fetch** từng dòng (đọc ngẫu nhiên trang 8KB), và đó là lý do index "đủ cột" vẫn chậm. {{INCLUDE}} thêm cột vào **lá index** nhưng không tham gia tìm kiếm/sắp xếp; đổi lại index to hơn và ghi chậm hơn.

### Vì sao phải đọc heap nếu không có index-only scan
Mỗi index entry chứa ctid trỏ tới dòng trong bảng. Khi cần cột không có trong index, DB phải:
1. Dùng ctid tính ra trang dữ liệu (mỗi trang 8KB).
2. Đọc trang đó từ cache hoặc đĩa.
3. Tìm dòng theo offset, đọc cột.

Với 100.000 dòng nằm rải rác trên 100.000 trang, đó là 100.000 lần đọc ngẫu nhiên. Trên SSD NVMe mỗi lần ~50–100 micro giây, cộng lại là vài giây; trên đĩa mạng (EBS) còn tệ hơn. Index-only scan bỏ hẳn bước này nếu index đã có đủ dữ liệu.

### Visibility map: điều kiện bị bỏ quên
PostgreSQL cần biết một dòng có "nhìn thấy được với mọi transaction" hay không. **Visibility map (VM)** là bitmap 1 bit cho mỗi trang heap: bit = 1 nghĩa là mọi tuple trên trang đều visible với mọi snapshot. VM chỉ được bật bởi **VACUUM** khi trang được xác định là all-visible (ANALYZE một mình không bật VM), nên nếu bảng bị UPDATE liên tục mà autovacuum không theo kịp, VM cũ → index-only scan vẫn phải kiểm tra từng dòng trong heap.

~~~text
EXPLAIN (ANALYZE, BUFFERS) sau khi thêm INCLUDE nhưng chưa VACUUM:
Limit
  -> Index Only Scan using idx_msg_conv_time on message
       Index Cond: (conversation_id = 42 AND created_at >= '2026-02-20')
       Heap Fetches: 184233                 <- vẫn đọc heap cho 184k dòng
       Buffers: shared hit=4100 read=26200
       Execution Time: 812 ms

Sau khi VACUUM (ANALYZE) message:
Limit
  -> Index Only Scan using idx_msg_conv_time on message
       Index Cond: (conversation_id = 42 AND created_at >= '2026-02-20')
       Heap Fetches: 0                      <- VM đã bật, không cần đọc heap
       Buffers: shared hit=26100 read=1800
       Execution Time: 9 ms
~~~

Đọc con số: {{Heap Fetches}} là số dòng phải quay lại heap dù đang dùng Index Only Scan. Nếu nó gần bằng số dòng trả về, VM chưa có ích — hãy chạy VACUUM hoặc kiểm tra transaction dài đang chặn.

### INCLUDE khác gì thêm cột vào key
| | Thêm vào key | INCLUDE |
|---|---|---|
| Tìm kiếm/lọc theo cột | có | không |
| Sắp xếp theo cột | có | không |
| Nằm ở nút lá | có | có |
| Làm index to hơn | có (và làm chậm so sánh) | có (payload nhân bản) |
| Ảnh hưởng thứ tự | có | không |

Ví dụ {{CREATE INDEX idx_msg ON message (conversation_id, created_at DESC) INCLUDE (preview, is_read);}}. Truy vấn {{SELECT preview, is_read FROM message WHERE conversation_id = ? ORDER BY created_at DESC LIMIT 50}} giờ có thể trả kết quả hoàn toàn từ index.

### Khi nào KHÔNG nên dùng covering index
- Truy vấn {{SELECT *}} → không index nào cover được (trừ khi index toàn bộ cột, vô lý).
- Cột payload quá lớn ({{text}}, {{jsonb}}) → index phình, có thể vượt vài trăm GB.
- Bảng ghi nhiều, đọc ít → mỗi INSERT phải ghi thêm payload vào index.
- Cột thay đổi liên tục → VM liên tục bị xoá, index-only scan hiếm khi xảy ra.

### Ví dụ đời thực
Bảng {{message}} 400 triệu dòng, màn hình danh sách hội thoại: {{SELECT id, preview, is_read, created_at FROM message WHERE conversation_id = $1 ORDER BY created_at DESC LIMIT 50}}. Index cũ {{idx(conversation_id, created_at)}} buộc đọc heap cho từng dòng; p95 640 ms. Nhóm thêm {{INCLUDE (id, preview, is_read)}}: index từ 8GB lên 21GB, nhưng sau VACUUM thì p95 còn 7 ms (Heap Fetches = 0). Nhóm cũng phát hiện autovacuum "chạy nhưng không xong" vì một transaction phân tích được mở suốt 3 giờ giữ snapshot cũ khiến VACUUM không đặt được VM cho các trang mới sửa: sau khi đặt {{idle_in_transaction_session_timeout = 5min}} và theo dõi {{pg_stat_activity.state}}, VM được cập nhật đều đặn.

### Trả lời mẫu khi phỏng vấn
"Index-only scan cần hai điều kiện: mọi cột truy vấn phải nằm trong index, và trang heap phải được visibility map đánh dấu all-visible. Thực tế tôi hay gặp trường hợp thứ hai bị bỏ quên: index đã có INCLUDE nhưng bảng bị update liên tục, autovacuum không kịp, nên EXPLAIN vẫn hiện Heap Fetches rất lớn và query vẫn chậm. Tôi kiểm tra bằng EXPLAIN ANALYZE BUFFERS, xem Heap Fetches, rồi VACUUM ANALYZE và kiểm tra transaction dài. INCLUDE tôi dùng cho payload nhỏ như preview, trạng thái; với cột lớn thì tôi không đưa vào index vì index sẽ phình và ghi chậm. Tôi cũng cân nhắc chi phí ghi: mỗi cột INCLUDE là thêm dữ liệu phải ghi mỗi lần insert hoặc update. Khi truy vấn cần nhiều cột hơn INCLUDE có chứa, DB sẽ quay lại heap fetch và lợi ích của covering index mất đi, nên tôi chỉ INCLUDE những cột thực sự được SELECT thường xuyên."

> Senior tip: "index-only scan" trong kế hoạch không có nghĩa là "không đọc đĩa". Hãy luôn nhìn {{Heap Fetches}} và {{Buffers}}: nếu Heap Fetches lớn, bạn đang trả tiền cho một index-only scan giả.

`,
  follow: [
    'Visibility map được cập nhật khi nào, và một transaction dài ảnh hưởng thế nào tới nó?',
    'Vì sao cột trong {{INCLUDE}} không giúp được cho ORDER BY hoặc WHERE?',
    'Khi nào index-only scan lại tốn hơn index scan bình thường?'
  ],
  tags: ['covering index', 'INCLUDE', 'index-only scan', 'visibility map', 'VACUUM']
},
{
  id: 'sql-047',
  topic: 'sql',
  level: 'senior',
  q: 'So sánh READ COMMITTED, REPEATABLE READ và SERIALIZABLE trên PostgreSQL: mỗi mức chặn được anomaly nào (lost update, write skew, serialization anomaly)? Đưa ví dụ hai session và cách retry lỗi 40001.',
  a: `**Tóm tắt:** PostgreSQL có ba mức thực dụng: **READ COMMITTED** (mặc định — mỗi câu lệnh thấy snapshot mới nhất), **REPEATABLE READ** (snapshot cố định ở câu lệnh đầu tiên của transaction) và **SERIALIZABLE** (RR + phát hiện xung đột read/write bằng SSI, ném lỗi {{40001}}). PostgreSQL **không có dirty read**: {{READ UNCOMMITTED}} bị đối xử như {{READ COMMITTED}}. Lost update do ứng dụng đọc rồi ghi giá trị tuyệt đối vẫn xảy ra ở READ COMMITTED; REPEATABLE READ và SERIALIZABLE chặn nó bằng cách abort {{40001}} (phải retry), còn write skew chỉ SERIALIZABLE chặn. Không mức nào tự "sửa" giúp bạn — luồng tiền vẫn nên dùng update tương đối, {{SELECT FOR UPDATE}} hoặc cột version.

### Snapshot hoạt động thế nào
- **READ COMMITTED**: mỗi câu lệnh nhận một snapshot mới. Câu lệnh thứ hai trong cùng transaction thấy dữ liệu đã commit sau câu lệnh thứ nhất.
- **REPEATABLE READ**: snapshot được lấy tại **câu lệnh đầu tiên** (không phải tại {{BEGIN}}). Các câu sau trong transaction dùng lại snapshot đó; muốn thấy dữ liệu mới phải commit rồi mở transaction mới.
- **SERIALIZABLE**: giống RR về snapshot, nhưng thêm **predicate lock** (SIREAD) để phát hiện các chu trình read-write giữa các transaction. Nếu commit sẽ tạo ra kết quả không thể serialize, PostgreSQL abort một bên với {{ERROR: could not serialize access due to read/write dependencies among transactions}} (SQLSTATE {{40001}}).

### Bảng anomaly
| Anomaly | READ COMMITTED | REPEATABLE READ | SERIALIZABLE |
|---|---|---|---|
| Dirty read | không (PG không bao giờ) | không | không |
| Non-repeatable read (đọc lại khác) | có thể | không | không |
| Phantom read (đếm lại khác) | có thể | không (MVCC snapshot) | không |
| Lost update (đọc–sửa–ghi tuyệt đối) | có thể | **bị chặn** (PG abort 40001) | bị chặn |
| Write skew | có thể | có thể | bị chặn |
| Serialization anomaly | có thể | có thể | bị chặn |

### Lost update: ví dụ hai session
Bảng {{account(id, balance)}}, ban đầu id=1 có 1.000. Hai request trừ 100 cùng lúc:

~~~text
Session A (READ COMMITTED)                  Session B (READ COMMITTED)
BEGIN;
SELECT balance FROM account WHERE id=1;  -> 1000
                                            BEGIN;
                                            SELECT balance ... -> 1000
UPDATE account SET balance = 900 WHERE id=1;
COMMIT;
                                            UPDATE account SET balance = 900 WHERE id=1;
                                            COMMIT;
Kết quả: balance = 900  -> mất 100 (lẽ ra 800)
~~~

Ở REPEATABLE READ thì **không âm thầm mất 100**: khi B chạy {{UPDATE}}, B phải chờ A; A commit xong, PostgreSQL thấy dòng đã bị sửa **sau** snapshot của B nên **abort B** với {{could not serialize access due to concurrent update}} ({{40001}}) — không ghi đè, nhưng B phải retry cả transaction (đọc lại 800 rồi trừ 100). Ở READ COMMITTED thì đúng là **mất 100**, vì câu {{UPDATE}} của B áp lên phiên bản mới nhất của dòng và ghi đè kết quả của A. Cách đúng:

~~~sql
-- cách 1: update tương đối (DB đọc và ghi trong cùng một câu, atomic)
UPDATE account SET balance = balance - 100 WHERE id = 1;

-- cách 2: pessimistic lock trước khi đọc–tính–ghi
BEGIN;
SELECT balance FROM account WHERE id = 1 FOR UPDATE;  -- khoá dòng
-- tính toán ở Java...
UPDATE account SET balance = ? WHERE id = 1;
COMMIT;

-- cách 3: optimistic lock bằng version
UPDATE account SET balance = ?, version = version + 1
WHERE id = 1 AND version = ?;   -- 0 dòng -> có người sửa trước -> retry
~~~

Lưu ý: ở READ COMMITTED, {{UPDATE ... SET balance = balance - 100}} là atomic vì PostgreSQL đọc lại phiên bản mới nhất của dòng khi update (cơ chế EvalPlanQual). Ở REPEATABLE READ, nếu dòng đã bị transaction khác sửa sau snapshot, câu update sẽ nhận lỗi {{could not serialize access due to concurrent update}} ({{40001}}), không âm thầm ghi đè.

### Write skew: anomaly mà REPEATABLE READ KHÔNG chặn được
Quy tắc nghiệp vụ: "luôn có ít nhất 1 bác sĩ trực". Hai bác sĩ A và B cùng trực; mỗi người tự check rồi tắt ca của mình:

~~~text
Session A (REPEATABLE READ)                 Session B (REPEATABLE READ)
BEGIN;
SELECT count(*) FROM on_call WHERE on_call; -> 2
                                            BEGIN;
                                            SELECT count(*) ... -> 2
UPDATE on_call SET on_call=false WHERE doctor='A';
COMMIT;
                                            UPDATE on_call SET on_call=false WHERE doctor='B';
                                            COMMIT;
Kết quả: 0 bác sĩ trực  -> vi phạm ràng buộc, không transaction nào thấy lỗi
~~~

Đây là **write skew**: hai transaction đọc cùng một tập, rồi ghi vào các tập con khác nhau; không có xung đột trực tiếp nên RR không phát hiện. SERIALIZABLE chặn bằng cách theo dõi phụ thuộc đọc–ghi: một trong hai transaction sẽ bị abort {{40001}} khi commit.

### SERIALIZABLE và retry trong Spring
~~~java
@Service
public class TransferService {

  @Resource private AccountRepository accountRepository;

  // inner bean: mỗi lần gọi qua proxy là một transaction mới
  @Transactional(isolation = Isolation.SERIALIZABLE, timeout = 5)
  public TransferResult doTransfer(TransferCommand cmd) {
    Account from = accountRepository.findByIdForUpdate(cmd.fromId());
    Account to = accountRepository.findByIdForUpdate(cmd.toId());
    // ... kiểm tra số dư, ghi ledger, cộng/trừ
    return new TransferResult(from.getBalance(), to.getBalance());
  }
}

@Service
public class TransferFacade {

  @Resource private TransferService transferService;  // proxy, không phải this

  @Retryable(
    retryFor = { PessimisticLockingFailureException.class }, // lớp cha của CannotSerializeTransactionException (40001), DeadlockLoserDataAccessException (40P01), CannotAcquireLockException
    noRetryFor = { DataIntegrityViolationException.class },
    maxAttempts = 4,
    backoff = @Backoff(delay = 50, multiplier = 2, maxDelay = 400))
  public TransferResult transfer(TransferCommand cmd) {
    return transferService.doTransfer(cmd);   // gọi qua proxy -> transaction mới mỗi lần retry
  }
}
~~~

Ba lỗi hay gặp với retry:
1. **Tự gọi method trong cùng bean** ({{this.doTransfer()}}) → không có proxy → @Transactional không có tác dụng, retry chạy trong cùng một transaction đã đánh dấu rollback.
2. **Bắt exception bên trong transaction** rồi tiếp tục → transaction bị đánh dấu rollback-only, commit sẽ ném {{UnexpectedRollbackException}}.
3. **Retry không giới hạn** hoặc retry cả lỗi không thể retry ({{DataIntegrityViolationException}}).

### Chọn mức nào cho hệ thống nào
| Bài toán | Mức đề xuất | Lý do |
|---|---|---|
| Báo cáo, thống kê | READ COMMITTED (hoặc read replica) | cần dữ liệu mới nhất, không cần nhất quán toàn cục |
| Chuyển tiền, trừ số dư | REPEATABLE READ + {{FOR UPDATE}} hoặc SERIALIZABLE | tránh lost update và write skew |
| Đặt chỗ/tồn kho | SERIALIZABLE hoặc lock tường minh | tránh hai request cùng "giữ chỗ cuối" |
| Ghi log, event | READ COMMITTED | throughput cao, không có ràng buộc đọc–ghi |

### Ví dụ đời thực
Hệ thống thanh toán 20.000 giao dịch/giờ trên PostgreSQL 15. Ba tuần đầu chạy READ COMMITTED: 12 ca lệch số dư/tuần do read-modify-write với giá trị tuyệt đối. Nhóm chuyển luồng chuyển tiền sang SERIALIZABLE + {{FOR UPDATE}} theo thứ tự id tăng dần, đồng thời thêm retry 4 lần với backoff 50/100/200 ms. Kết quả sau 2 tuần: 0 ca lệch; tỷ lệ retry do {{40001}} là 0,4% giao dịch (tập trung giờ cao điểm); p95 tăng 2 ms. {{pg_stat_database.deadlocks}} giảm từ 40/ngày xuống dưới 5/ngày.

### Trả lời mẫu khi phỏng vấn
"PostgreSQL mặc định READ COMMITTED: mỗi câu lệnh thấy snapshot mới nhất, nên hai câu lệnh trong cùng transaction có thể thấy dữ liệu khác nhau. REPEATABLE READ giữ một snapshot từ câu lệnh đầu tiên, nên đọc lại ổn định và không có phantom, và chặn lost update bằng lỗi 40001 khi update dòng đã bị sửa sau snapshot, nhưng vẫn để lọt write skew; SERIALIZABLE thêm SSI để phát hiện write skew và serialization anomaly, đổi lại phải retry lỗi 40001. Với luồng tiền tôi không dựa vào isolation mà kết hợp: update tương đối hoặc SELECT FOR UPDATE để chống lost update, và luôn chuẩn hoá thứ tự lock để tránh deadlock. Tôi bọc retry ở lớp ngoài transaction, giới hạn số lần, backoff, và không retry lỗi toàn vẹn dữ liệu. Tôi theo dõi tỷ lệ 40001 và deadlock để biết isolation có quá chặt hay thứ tự lock còn sai."

> Senior tip: isolation level cao không tự động làm code đúng. SERIALIZABLE chỉ phát hiện xung đột và ném lỗi; nếu không có retry đúng chỗ, bạn chỉ đổi "sai số dư" thành "giao dịch thất bại". Hãy đo tỷ lệ 40001 trước khi tăng mức.

`,
  follow: [
    'Vì sao ở REPEATABLE READ, câu UPDATE ghi giá trị tuyệt đối vẫn có thể phải retry (40001) thay vì âm thầm ghi đè?',
    'Write skew khác serialization anomaly ở điểm nào, và SERIALIZABLE phát hiện nó bằng cơ chế gì?',
    'Nếu đặt @Retryable sai chỗ hoặc tự gọi method trong cùng bean thì hậu quả là gì?'
  ],
  tags: ['isolation level', 'READ COMMITTED', 'REPEATABLE READ', 'SERIALIZABLE', 'MVCC', '40001', 'core']
},
{
  id: 'sql-048',
  topic: 'sql',
  level: 'senior',
  q: 'Deadlock trong database xảy ra thế nào, PostgreSQL phát hiện ra sao, và bạn phòng ngừa nó trong một hệ thống Spring Boot như thế nào (kể cả khi code không hề lock tường minh)?',
  a: `**Tóm tắt:** Deadlock là vòng chờ: mỗi transaction giữ một khoá mà transaction kia cần. PostgreSQL phát hiện bằng wait-for graph sau {{deadlock_timeout}} (mặc định 1 giây), rồi abort một "victim" với SQLSTATE {{40P01}}. Phòng ngừa hiệu quả nhất: **luôn lấy khoá theo cùng một thứ tự**, giữ transaction ngắn, không gọi mạng trong transaction, dùng {{SKIP LOCKED}} cho queue, và retry có backoff.

### Lock trong PostgreSQL có nhiều mức
| Mode | Ai dùng | Chặn ai (conflict với) |
|---|---|---|
| {{ACCESS SHARE}} | SELECT | {{ACCESS EXCLUSIVE}} |
| {{ROW SHARE}} | SELECT FOR SHARE/UPDATE | {{EXCLUSIVE}}, {{ACCESS EXCLUSIVE}} |
| {{ROW EXCLUSIVE}} | INSERT/UPDATE/DELETE | {{SHARE}}, {{SHARE ROW EXCLUSIVE}}, {{EXCLUSIVE}}, {{ACCESS EXCLUSIVE}} |
| {{SHARE}} | CREATE INDEX (không CONCURRENTLY) | {{ROW EXCLUSIVE}}, {{SHARE ROW EXCLUSIVE}}, {{EXCLUSIVE}}, {{ACCESS EXCLUSIVE}} |
| {{SHARE ROW EXCLUSIVE}} | tạo foreign key, một số ALTER | {{ROW EXCLUSIVE}}, {{SHARE ROW EXCLUSIVE}}, {{EXCLUSIVE}}, {{ACCESS EXCLUSIVE}} |
| {{EXCLUSIVE}} | một số ALTER | mọi mode trừ {{ACCESS SHARE}} |
| {{ACCESS EXCLUSIVE}} | DROP, TRUNCATE, VACUUM FULL, LOCK TABLE | mọi mode |

Hai transaction chỉ deadlock được khi mỗi bên **đang giữ ít nhất một khoá** và cùng chờ một khoá mà bên kia giữ. Transaction chỉ đọc (ACCESS SHARE) gần như không deadlock với nhau; deadlock hay xảy ra khi UPDATE nhiều dòng theo thứ tự khác nhau, hoặc khi INSERT đụng unique index.

### PostgreSQL phát hiện deadlock thế nào
Khi một backend phải chờ khoá, nó đăng ký vào hàng chờ. PostgreSQL kiểm tra đồ thị "ai chờ ai"; nếu có chu trình và thời gian chờ vượt {{deadlock_timeout}} (mặc định 1s), nó chọn một transaction làm victim và abort. Log trông như sau:

~~~text
2026-03-11 10:22:31.884 UTC [4211] ERROR:  deadlock detected
2026-03-11 10:22:31.884 UTC [4211] DETAIL:
  Process 4211 waits for ShareLock on transaction 891233; blocked by process 4198.
  Process 4198 waits for ShareLock on transaction 891231; blocked by process 4211.
  Process 4211: UPDATE account SET balance = balance - 5000000 WHERE id = 1002;
  Process 4198: UPDATE account SET balance = balance - 3000000 WHERE id = 1001;
2026-03-11 10:22:31.884 UTC [4211] HINT:  See server log for query details.
~~~

Đọc log: 4211 giữ khoá trên transaction của 4198, còn 4198 giữ khoá trên transaction của 4211 → vòng. Câu SQL cho thấy hai bên update hai dòng theo thứ tự ngược nhau. Đây là dấu hiệu kinh điển của "lock theo thứ tự khác nhau".

### Truy vết khi hệ thống đang chạy
~~~sql
-- ai đang bị chặn, chặn bởi ai
SELECT a.pid,
       a.state,
       a.wait_event_type,
       a.wait_event,
       pg_blocking_pids(a.pid) AS blocked_by,
       left(a.query, 80) AS query
FROM pg_stat_activity a
WHERE a.state <> 'idle'
  AND cardinality(pg_blocking_pids(a.pid)) > 0;

-- chi tiết từng khoá
SELECT locktype, relation::regclass, mode, granted, pid
FROM pg_locks
WHERE NOT granted;
~~~

Bật thêm {{log_lock_waits = on}} (và giữ {{deadlock_timeout}} ở mức mặc định khi điều tra) để log ghi cả những trường hợp chờ lâu mà không thành deadlock. {{pg_stat_database.deadlocks}} cho biết tần suất; nếu tăng đột biến, hãy tìm câu lệnh trong log.

### Vì sao Spring Boot hay tự gây deadlock
1. **Transaction bao cả lời gọi HTTP**: {{@Transactional}} bọc toàn bộ method, bên trong gọi API thanh toán 3 giây; khoá bị giữ 3 giây, xác suất đụng tăng vọt.
2. **Thứ tự lock từ tập hợp không xác định**: {{items.stream()}} hoặc {{HashSet}} cho thứ tự khác nhau giữa các request → hai request cùng cập nhật hai tài khoản theo chiều ngược.
3. **Unique index**: hai transaction cùng insert cùng khóa (ví dụ mã đơn) — mỗi bên giữ một phần của unique index rồi chờ bên kia.
4. **JPA flush theo thứ tự entity**: save nhiều thực thể rồi flush, thứ tự câu lệnh có thể khác giữa các lần chạy.
5. **Lock trên bảng cha do foreign key**: insert vào bảng con cần khoá {{FOR KEY SHARE}} trên dòng cha (để không cho ai xoá/đổi khóa cha giữa lúc kiểm tra); hiếm khi deadlock nhưng vẫn có thể nếu transaction khác đang {{ALTER TABLE}} bảng cha.

### Phòng ngừa trong code
~~~java
// Repository: khai báo khoá bằng @Lock, KHÔNG truyền LockModeType làm tham số
public interface AccountRepository extends JpaRepository<Account, Long> {

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("select a from Account a where a.id in :ids order by a.id")
  List<Account> lockAllById(@Param("ids") List<Long> ids);
}

public void transfer(List<TransferItem> items) {
  // 1. chuẩn hoá thứ tự: mọi thread lock các tài khoản theo id tăng dần
  List<Long> ids = items.stream()
      .map(TransferItem::accountId)
      .distinct()
      .sorted()                       // <-- cắt vòng deadlock
      .toList();

  // 2. lock theo đúng thứ tự id tăng dần (ORDER BY id trong @Query), không gọi mạng
  List<Account> accounts = accountRepository.lockAllById(ids);

  // 3. nghiệp vụ thuần, không I/O ngoài; mỗi tài khoản chỉ nhận item của chính nó
  Map<Long, List<TransferItem>> byAccount =
      items.stream().collect(Collectors.groupingBy(TransferItem::accountId));
  accounts.forEach(a -> a.apply(byAccount.getOrDefault(a.getId(), List.of())));
  accountRepository.saveAll(accounts);
}

// 4. với queue: không chờ, lấy việc chưa bị khóa.
//    Thứ tự trong SELECT của PostgreSQL là: ... ORDER BY ... LIMIT ... FOR UPDATE
@Query(value = "SELECT * FROM job WHERE status = 'PENDING' ORDER BY id LIMIT 10 FOR UPDATE SKIP LOCKED",
       nativeQuery = true)
List<Job> claimJobs();
~~~

Kèm theo:
- {{SET lock_timeout = '2s'}} trong transaction dễ đụng: thà fail nhanh rồi retry còn hơn giữ kết nối 30 giây.
- Retry chỉ với {{40P01}} và {{40001}}, đặt ở lớp ngoài transaction (xem câu isolation).
- Giữ transaction ngắn: tính toán, gọi validation, gọi API ngoài transaction; chỉ mở transaction quanh phần ghi DB.
- Batch theo lô có thứ tự: sắp xếp theo khóa trước khi update, chia lô 500–1.000 dòng.

### Ví dụ đời thực
Job định giá chạy mỗi đêm cập nhật 10.000 SKU theo thứ tự nhận từ Kafka; API merchant cũng cho phép sửa giá một SKU bất kỳ. Trong 3 đêm, {{pg_stat_database.deadlocks}} tăng từ 2 lên 120/ngày; log cho thấy job update SKU 8841 rồi 8842, còn API update 8842 rồi 8841. Nhóm sửa: job gom SKU, sắp theo id tăng dần, chia lô 500, đặt {{lock_timeout = '2s'}}; API bọc retry 3 lần với backoff 50/100/200 ms. Sau 1 tuần: 0 deadlock, p95 API sửa giá từ 3,5 s (khi bị block) xuống 120 ms.

### Trả lời mẫu khi phỏng vấn
"Deadlock là vòng chờ giữa các transaction giữ khoá chéo. PostgreSQL phát hiện qua wait-for graph sau deadlock_timeout mặc định 1 giây và abort một victim với 40P01; tôi đọc log để biết hai câu SQL nào update hai dòng theo thứ tự ngược nhau. Phòng ngừa số một là chuẩn hoá thứ tự lock: mọi luồng update nhiều tài khoản hay nhiều SKU đều sắp theo id tăng dần trước khi lock. Tôi cũng giữ transaction ngắn, không gọi HTTP hay tính toán nặng trong transaction, dùng SELECT FOR UPDATE SKIP LOCKED cho queue để worker không chờ nhau, và đặt lock_timeout để fail nhanh. Khi vẫn có deadlock, tôi retry có backoff ở lớp ngoài transaction, chỉ với 40P01 và 40001, tối đa 3 đến 4 lần. Tôi cũng ghi log mỗi lần retry để theo dõi tần suất deadlock và biết khi nào cần thiết kế lại thứ tự lock."

> Senior tip: deadlock gần như luôn là lỗi **thiết kế thứ tự lock**, không phải lỗi hạ tầng. Nếu log cho thấy hai câu update hai dòng theo chiều ngược nhau, đừng tăng deadlock_timeout hay giảm tải — hãy sắp xếp thứ tự lock.

`,
  follow: [
    'Vì sao deadlock chỉ xảy ra giữa các transaction, và transaction chỉ đọc có thể gây deadlock không?',
    '{{FOR UPDATE SKIP LOCKED}} giúp gì cho worker queue, và có nguy cơ bỏ sót task không?',
    'Vì sao retry phải đặt ở lớp ngoài transaction, và tự gọi method trong cùng bean thì sao?'
  ],
  tags: ['deadlock', 'lock', 'FOR UPDATE', 'SKIP LOCKED', '40P01', 'Spring', 'core']
},
{
  id: 'sql-049',
  topic: 'sql',
  level: 'senior',
  q: 'Một dashboard chậm 12 giây. EXPLAIN (ANALYZE, BUFFERS) cho ra kế hoạch dưới đây. Bạn đọc nó thế nào, vì sao planner chọn Bitmap Heap Scan + Sort, và bạn sửa bằng cách nào?',
  a: `**Tóm tắt:** Đọc plan từ **trong ra ngoài**: mỗi nút có {{actual time}}, {{rows}}, {{loops}}, {{Buffers}}; thời gian của nút cha đã bao gồm nút con. Ở đây bitmap index scan trả về 3,68 triệu dòng, rồi Bitmap Heap Scan đọc heap và lọc bỏ 1,79 triệu dòng, cuối cùng Sort top-N — nguyên nhân là **hàm {{::date}} đặt trên cột {{created_at}}** làm index không dùng được cho điều kiện ngày, cộng với thống kê cũ. Sửa: viết lại predicate cho sargable, {{ANALYZE}}, tạo thống kê mở rộng, chỉnh {{random_page_cost}}/{{work_mem}}.

### Kế hoạch thật
~~~text
Limit (cost=18342.77..18342.82 rows=20 width=44) (actual time=8412.771..8412.795 rows=20 loops=1)
  Buffers: shared hit=120 read=1289221
  ->  Sort (cost=18342.77..18505.51 rows=65096 width=44) (actual time=8412.760..8412.773 rows=20 loops=1)
        Sort Key: created_at DESC
        Sort Method: top-N heapsort  Memory: 27kB
        Buffers: shared hit=120 read=1289221
        ->  Bitmap Heap Scan on public.orders  (cost=8821.10..18600.10 rows=65096 width=44)
              (actual time=28.412..8371.556 rows=1894213 loops=1)
              Recheck Cond: ((merchant_id = 8841) AND (status = 'OPEN'::text))
              Filter: ((created_at)::date >= '2026-02-01'::date)
              Rows Removed by Filter: 1789432
              Heap Blocks: exact=1289221
              Buffers: shared hit=120 read=1289221
              ->  Bitmap Index Scan on idx_orders_merchant_status
                    (cost=0.00..8813.62 rows=65096 width=0)
                    (actual time=28.101..28.102 rows=3683645 loops=1)
                    Index Cond: ((merchant_id = 8841) AND (status = 'OPEN'::text))
                    Buffers: shared read=8
~~~

### Đọc từng con số
- {{actual time=28.101..28.102}} của Bitmap Index Scan: thời điểm trả dòng đầu tiên đến dòng cuối, **tính trên một loop**. Vì {{loops=1}}, không phải nhân.
- {{rows=3683645}} ở Bitmap Index Scan là số entry index tìm được; ở Bitmap Heap Scan, {{rows=1894213}} là số dòng **sau khi lọc**, còn {{Rows Removed by Filter: 1789432}} là số dòng đã đọc heap nhưng bị bỏ. 1894213 + 1789432 = 3683645: khớp.
- {{actual time=28.412..8371.556}} ở Bitmap Heap Scan: 28 ms để trả dòng đầu, nhưng hơn 8,3 giây để đọc hết 3,68 triệu dòng và lọc. Đây là nút tốn thời gian nhất.
- {{Sort Method: top-N heapsort}} chỉ sắp 20 dòng cuối, nhưng nó phải nhận toàn bộ 1,89 triệu dòng từ nút con trước → vẫn phải đọc hết.
- {{Buffers: shared hit=120 read=1289221}}: 1,29 triệu trang đọc từ OS/đĩa × 8KB ≈ **10GB**; đây là bottleneck I/O.
- {{rows=65096}} là ước lượng của planner; thực tế 1,89 triệu → lệch 29 lần. Ước lượng sai là lý do planner chọn bitmap scan rồi sort thay vì index scan ngược.

### Vì sao planner ước lượng sai và chọn hướng xấu
1. **Hàm trên cột làm mất index**: {{created_at::date >= '2026-02-01'}} không dùng được index {{idx(merchant_id, status, created_at)}} vì index lưu giá trị timestamp, không phải date. Planner chỉ còn dùng được tiền tố {{merchant_id, status}}.
2. **Thống kê cũ**: sau khi nạp 40 triệu dòng, autovacuum chưa ANALYZE kịp; {{pg_class.reltuples}} và histogram của {{status}} phản ánh dữ liệu cũ → planner nghĩ merchant 8841 chỉ có ~65.000 đơn mở.
3. **Tương quan giữa cột**: {{merchant_id}} và {{status}} không độc lập (merchant lớn có nhiều đơn mở hơn); thống kê từng cột không nắm được điều này.
4. **Chi phí trang ngẫu nhiên**: với {{random_page_cost = 4}} (mặc định) và dữ liệu nằm trên EBS, planner đánh giá cao chi phí đọc ngẫu nhiên của index scan, nên chọn bitmap scan tuần tự.

### Cách sửa, theo thứ tự ưu tiên
~~~sql
-- 1. viết lại cho sargable: hằng số cast, không cast cột
SELECT id, created_at, total
FROM orders
WHERE merchant_id = $1
  AND status = 'OPEN'
  AND created_at >= '2026-02-01'::timestamp
ORDER BY created_at DESC
LIMIT 20;

-- 2. cập nhật thống kê
ANALYZE orders;

-- 3. thống kê mở rộng cho cặp cột tương quan (PostgreSQL 10+)
CREATE STATISTICS stx_orders_merchant_status (dependencies, ndistinct)
  ON merchant_id, status FROM orders;
ANALYZE orders;

-- 4. điều chỉnh tham số cho SSD (kiểm tra bằng EXPLAIN, không đoán)
SET random_page_cost = 1.1;
SET effective_cache_size = '24GB';
SET work_mem = '64MB';     -- chỉ trong session/job báo cáo, không đặt toàn cục
~~~

Sau khi sửa predicate và ANALYZE:

~~~text
Limit (cost=0.42..8.63 rows=20 width=44) (actual time=0.038..0.412 rows=20 loops=1)
  ->  Index Scan using idx_orders_merchant_status_time on public.orders
        Index Cond: ((merchant_id = 8841) AND (status = 'OPEN'::text)
                     AND (created_at >= '2026-02-01 00:00:00'))
        Buffers: shared hit=8
Execution Time: 0.412 ms
~~~

Không còn Sort, không còn đọc 10GB: chỉ đọc 8 trang.

### Những nút hay gặp và cách đọc nhanh
| Nút | Ý nghĩa | Dấu hiệu cần chú ý |
|---|---|---|
| {{Seq Scan}} | đọc toàn bảng | {{Rows Removed by Filter}} lớn, bảng nhỏ thì bình thường |
| {{Index Scan}} | lần theo từng entry index rồi đọc heap | số dòng lớn + heap đọc ngẫu nhiên → chậm |
| {{Bitmap Heap Scan}} | gom trang cần đọc rồi đọc tuần tự | {{Heap Blocks}}/{{Buffers}} lớn; {{Lossy}} = phải đọc lại trang |
| {{Nested Loop}} | lặp ngoài × tìm trong | {{loops}} ở nút trong rất lớn, nhân lên là thảm hoạ |
| {{Hash Join}} | dựng bảng băm rồi dò | {{Batches}} > 1 nghĩa là tràn work_mem ra đĩa |
| {{Sort}} | sắp xếp | {{external merge Disk}} → thiếu work_mem |
| {{Gather}} | tổng hợp worker song song | {{Workers Planned}} vs {{Workers Launched}} |

Ba mẹo đọc:
- {{EXPLAIN ANALYZE}} **thực thi thật câu lệnh**; với INSERT/UPDATE/DELETE hãy bọc {{BEGIN; … ROLLBACK;}}.
- Nút có {{actual rows=0}} (hoặc không có dòng actual) là chưa chạy; thời gian của nó không đáng tin.
- Dùng {{EXPLAIN (ANALYZE, BUFFERS, VERBOSE, SETTINGS)}} khi cần biết tham số đã dùng và từng cột đầu ra; dùng {{FORMAT JSON}} nếu muốn phân tích bằng script.

### Ví dụ đời thực
Dashboard "đơn đang mở" của merchant trả p95 12 giây. Plan trên (Bitmap Heap Scan đọc 1,29 triệu trang, 8,3 giây) lặp lại mỗi lần load. Điều tra {{pg_stat_statements}} thấy câu query chiếm 38% thời gian DB. Nguyên nhân gốc: một dev viết {{WHERE created_at::date >= :from}} để "cho chắc", làm mất phần created_at của index (chỉ còn dùng được tiền tố merchant_id, status); thêm nữa bảng vừa được nạp lại 40 triệu dòng và chưa ANALYZE. Nhóm đổi sang {{created_at >= :from}} (bên Java truyền {{LocalDate.atStartOfDay()}}), chạy ANALYZE, tạo thống kê mở rộng {{stx_orders_merchant_status}}, đặt {{random_page_cost = 1.1}} cho session báo cáo. Kết quả: p95 12 s → 140 ms; I/O giảm từ 10GB xuống vài trăm KB mỗi lần chạy; CPU DB giảm 31%.

### Trả lời mẫu khi phỏng vấn
"Tôi đọc plan từ trong ra ngoài, bắt đầu từ nút lá. Với mỗi nút tôi xem actual rows, loops, actual time và Buffers; thời gian nút cha đã gồm nút con, nên tôi tìm nút có actual time lớn nhất rồi giải thích nó bằng Rows Removed by Filter hoặc số loops. Ở ví dụ này bitmap index scan trả 3,68 triệu dòng, heap scan lọc còn 1,89 triệu, rồi sort top-N; dấu hiệu là Buffers read 1,29 triệu trang khoảng 10GB. Tôi kiểm tra predicate có sargable không: created_at::date làm mất phần created_at của index, đây là lỗi hay gặp. Tôi viết lại predicate, ANALYZE, tạo thống kê mở rộng cho cặp cột tương quan, chỉnh random_page_cost theo ổ đĩa, và chỉ chỉnh work_mem cho session báo cáo. Sau đó tôi đo lại bằng chính câu EXPLAIN đó. Nếu plan vẫn không ổn định sau khi sửa, tôi kiểm tra tham số planner và xem lại thống kê."

> Senior tip: đừng đọc {{cost}} như mili giây. Nó là đơn vị do planner tự chọn; chỉ {{actual time}} và {{Buffers}} phản ánh thực tế. Và trước khi đổi query, hãy kiểm tra predicate có đang bọc hàm lên cột không — đó là nguyên nhân số một của "có index mà vẫn Seq Scan".

`,
  follow: [
    '{{rows}} và {{loops}} khác nhau thế nào, và khi nào phải nhân hai giá trị này?',
    'Vì sao thống kê cũ lại khiến planner chọn bitmap scan thay vì index scan?',
    '{{work_mem}} thấp thì kế hoạch thay đổi ra sao, và nên đặt ở mức session hay toàn cục?'
  ],
  tags: ['EXPLAIN ANALYZE', 'BUFFERS', 'planner', 'statistics', 'sargable', 'work_mem']
},
{
  id: 'sql-050',
  topic: 'sql',
  level: 'lead',
  q: 'Bảng event 2,4 tỷ dòng khiến mọi truy vấn và VACUUM đều chậm. Bạn partition thế nào (range theo tháng), truy vấn có được lợi gì, và những cái bẫy nào khiến partition không những không nhanh mà còn tệ hơn?',
  a: `**Tóm tắt:** Partition range theo tháng biến một bảng khổng lồ thành nhiều bảng con; planner **loại partition** (partition pruning) dựa trên điều kiện hằng, nên truy vấn 7 ngày chỉ đọc 1–2 partition. Đổi lại: **unique index phải chứa partition key** (không đảm bảo unique toàn cục trên cột khác), index là **local** cho từng partition, và quá nhiều partition làm planner chậm. Quản lý vòng đời bằng {{DETACH}}/{{DROP}} thay vì DELETE.

### Vì sao partition giúp
Bảng event 2,4 tỷ dòng, 6,8TB, index 700GB. Ba vấn đề:
- Truy vấn 7 ngày vẫn phải duyệt index khổng lồ (dù chỉ cần 1,5% dữ liệu).
- Autovacuum phải quét toàn bảng, chạy nhiều giờ, không kịp trước khi bloat tích tụ.
- DELETE dữ liệu cũ 90 ngày tạo hàng trăm triệu dead tuple, WAL lớn, index phình.

Sau khi partition theo tháng: mỗi partition ~100 triệu dòng, 280GB; truy vấn 7 ngày chỉ đọc 1–2 partition; xoá dữ liệu cũ bằng {{DROP TABLE}} (gần như tức thì, không bloat); autovacuum chạy song song trên các partition.

### Cách tạo và quản lý
~~~sql
-- bảng cha: chỉ khai báo kiểu partition và khóa
CREATE TABLE event (
  id           bigint,
  account_id   bigint,
  kind         text,
  payload      jsonb,
  created_at   timestamptz NOT NULL
) PARTITION BY RANGE (created_at);

-- partition theo tháng (nửa mở: [from, to))
CREATE TABLE event_2026_01 PARTITION OF event
  FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');

CREATE TABLE event_2026_02 PARTITION OF event
  FOR VALUES FROM ('2026-02-01') TO ('2026-03-01');

-- index local: tạo trên bảng cha sẽ tự tạo trên mọi partition
CREATE INDEX idx_event_account_time ON event (account_id, created_at DESC);

-- truy vấn có pruning
SELECT id, kind, created_at
FROM event
WHERE account_id = $1
  AND created_at >= '2026-02-10'
  AND created_at <  '2026-02-17'
ORDER BY created_at DESC
LIMIT 50;
~~~

~~~text
Limit
  ->  Merge Append   (chỉ liệt kê event_2026_02)
        ->  Index Scan using event_2026_02_account_id_created_at_idx on event_2026_02
              Index Cond: (account_id = 8841 AND created_at >= ... AND created_at < ...)
~~~

Nếu điều kiện là biến ({{created_at >= $1}}), PostgreSQL vẫn prune được ở **execution time** (từ phiên bản 11, cải thiện ở 12): giá trị tham số chỉ biết khi chạy, nhưng planner vẫn loại partition trước khi thực thi. Kiểm tra bằng {{EXPLAIN}} thật (không phải ANALYZE giả định) hoặc xem log {{plan_cache_mode}}.

### Index và constraint: những quy tắc riêng
- **Unique/PK phải chứa partition key**: {{PRIMARY KEY (id)}} không hợp lệ nếu bảng partition theo {{created_at}}, vì id có thể trùng giữa các tháng. Phải dùng {{PRIMARY KEY (id, created_at)}} — khi đó không còn đảm bảo id duy nhất toàn cục. Đây là cái bẫy thiết kế lớn nhất.
- **Index là local**: mỗi partition có index riêng. Truy vấn không có điều kiện trên partition key sẽ phải tìm trên **mọi** partition → chậm hơn bảng đơn.
- **{{CREATE INDEX}} trên bảng cha vẫn chặn ghi, và không hỗ trợ CONCURRENTLY**: {{CREATE INDEX}} trên bảng cha lấy {{SHARE}} trên mọi partition (chặn ghi), còn {{CREATE INDEX CONCURRENTLY}} trực tiếp trên bảng cha partition thì không được hỗ trợ. Cách an toàn: {{CREATE INDEX ON ONLY event ...}}, rồi {{CREATE INDEX CONCURRENTLY}} trên từng partition, cuối cùng {{ALTER INDEX ... ATTACH PARTITION}}.
- **Foreign key**: từ PostgreSQL 12, bảng thường có thể tham chiếu **tới** bảng partition; bảng partition có thể tham chiếu bảng thường từ phiên bản 11.
- **Default partition**: chứa dòng không khớp bound nào. Tiện, nhưng khi {{ATTACH}} partition mới, PostgreSQL phải kiểm tra default partition (có thể quét toàn bộ) — nên tạo CHECK constraint khớp bound trước khi attach.
- **Quá nhiều partition**: planner phải duyệt danh sách; hàng nghìn partition làm planning mất hàng trăm ms và tốn RAM. Giữ ở mức vài trăm là hợp lý.
- **Partition-wise join**: {{enable_partitionwise_join}} (mặc định tắt) chỉ có lợi khi hai bảng cùng partition theo khóa join; bật bừa sẽ làm plan phức tạp.

### Chuyển đổi bảng đang chạy (zero-downtime)
~~~sql
-- 1. tạo bảng mới dạng partition + các partition cần thiết
-- 2. nạp dữ liệu theo lô (hoặc dùng pg_partman để tự tạo partition)
INSERT INTO event_new
SELECT * FROM event
WHERE created_at >= '2026-01-01' AND created_at < '2026-02-01';

-- 3. trong một transaction ngắn: đổi tên
BEGIN;
SET lock_timeout = '3s';
ALTER TABLE event RENAME TO event_old;
ALTER TABLE event_new RENAME TO event;
COMMIT;
~~~

Hoặc giữ nguyên tên và {{ATTACH}} từng tháng cũ làm partition (cần CHECK constraint để tránh scan). Cách này ít downtime hơn nhưng câu lệnh attach có thể lâu.

### Bẫy làm partition chậm hơn
- **Điều kiện không có partition key**: {{WHERE account_id = ?}} không prune, phải quét tất cả partition.
- **Join không có điều kiện ngày**: phải đọc mọi partition, cộng thêm chi phí Append.
- **Index không khớp thứ tự**: mỗi partition sắp xếp riêng; {{ORDER BY created_at}} cần {{Merge Append}}, tốn hơn một index toàn cục nếu chỉ đọc 1 partition.
- **Partition quá nhỏ**: hàng nghìn partition vài nghìn dòng → chi phí planning và mở quan hệ lớn hơn lợi ích.
- **Autovacuum không theo kịp**: mỗi partition có dead tuple riêng; nếu một tháng có 500 triệu dòng và scale factor 0.2, cần 100 triệu dead tuple mới trigger — quá muộn. Phải giảm {{autovacuum_vacuum_scale_factor}} cho các partition lớn (ví dụ 0.02) hoặc dùng {{pg_partman}} để đặt ngưỡng riêng.

### Ví dụ đời thực
Bảng {{event}} 2,4 tỷ dòng, 6,8TB, 24 tháng. Truy vấn 7 ngày gần nhất mất 48 giây (index scan toàn bảng), job DELETE dữ liệu 90 ngày chạy 6 giờ và tạo 900GB WAL mỗi đêm. Nhóm chuyển sang range partition theo tháng, giữ 3 tháng nóng trên SSD và các tháng cũ trên volume lớn, thêm BRIN index trên {{created_at}} cho partition cũ (append-only, BRIN rất nhẹ). Kết quả: truy vấn 7 ngày 1,9 giây; job dọn dữ liệu chỉ còn {{DROP TABLE}} mất 200 ms; WAL giảm 99%; dung lượng sau khi nén/dọn còn 4,1TB. Planning time tăng 12 ms (chấp nhận được), và nhóm đặt cảnh báo khi số partition vượt 200.

### Trả lời mẫu khi phỏng vấn
"Tôi chọn partition khi bảng rất lớn và truy vấn hầu như luôn có điều kiện trên khóa partition. Với event tôi partition range theo tháng: mỗi tháng một bảng con, truy vấn 7 ngày chỉ đọc 1–2 partition nhờ pruning, còn dữ liệu cũ thì DROP partition thay vì DELETE, nên không có bloat và WAL nhỏ. Tôi phải nhớ unique key phải chứa partition key, nên không thể đảm bảo id duy nhất toàn cục; index là local cho từng partition; và nếu truy vấn thiếu điều kiện ngày thì phải quét mọi partition, chậm hơn bảng đơn. Tôi cũng theo dõi số partition và planning time: vài trăm là ổn, hàng nghìn thì planner và autovacuum đều khổ. Khi chuyển đổi từ bảng cũ tôi tạo bảng mới, nạp theo lô, rồi đổi tên trong transaction ngắn với lock_timeout. Tôi cũng đặt cảnh báo khi số partition vượt ngưỡng để tránh planning chậm."

> Senior tip: partition không làm truy vấn nhanh hơn — nó làm truy vấn **đọc ít dữ liệu hơn**. Nếu mọi truy vấn đều quét toàn bộ partition, bạn chỉ vừa thêm chi phí planning và một unique key bị hạn chế.

`,
  follow: [
    'Vì sao unique index trên bảng partition phải chứa partition key, và hệ quả nghiệp vụ là gì?',
    '{{DETACH PARTITION CONCURRENTLY}} khác {{DETACH PARTITION}} ở điểm nào, và khi nào nên dùng?',
    'Partition theo hash khác range thế nào, và phù hợp với bài toán nào?'
  ],
  tags: ['partitioning', 'range partition', 'partition pruning', 'DETACH', 'pg_partman']
},
{
  id: 'sql-051',
  topic: 'sql',
  level: 'senior',
  q: 'Bạn dùng INSERT … ON CONFLICT cho upsert. Hãy giải thích nó chạy thế nào ở mức cơ chế, khác nhau giữa DO NOTHING và DO UPDATE, làm sao biết dòng là insert hay update, và những tình huống nào khiến nó lỗi hoặc deadlock.',
  a: `**Tóm tắt:** PostgreSQL thực hiện **speculative insertion**: chèn dòng, kiểm tra unique index; nếu trùng, chờ transaction đang giữ dòng đó rồi kiểm tra lại, sau đó {{DO NOTHING}} hoặc {{DO UPDATE}}. {{DO UPDATE}} khoá dòng đích (nên hai câu upsert cùng batch theo thứ tự khác nhau có thể deadlock), còn {{DO NOTHING}} không cần cập nhật. Muốn biết insert hay update, xem {{xmax = 0}} trong {{RETURNING}} — mẹo hữu ích nhưng không phải API chính thức.

### Cơ chế từng bước
1. Câu INSERT bắt đầu chèn tuple mới vào heap và entry vào unique index (speculative token).
2. Nếu unique index báo trùng, DB kiểm tra tuple đang giữ khóa: còn transaction khác đang chèn? → **chờ** (theo thứ tự hàng chờ).
3. Khi transaction kia commit: nếu nó đã chèn → chạy nhánh conflict; nếu nó abort → thử chèn lại.
4. Nếu tuple đã tồn tại và đã commit → khoá dòng đó, chạy {{DO UPDATE}} hoặc bỏ qua với {{DO NOTHING}}.

~~~text
A: INSERT ... ON CONFLICT (sku) DO UPDATE   -> chèn, giữ entry index
B: INSERT ... ON CONFLICT (sku) DO UPDATE   -> thấy A giữ -> CHỜ
A: COMMIT
B: kiểm tra lại -> thấy đã có -> DO UPDATE -> COMMIT
~~~

### DO NOTHING khác DO UPDATE ở đâu
| Khía cạnh | DO NOTHING | DO UPDATE |
|---|---|---|
| Kết quả | bỏ qua | ghi đè giá trị |
| {{RETURNING}} | **không trả dòng** bị bỏ qua | trả dòng sau update |
| Trigger | BEFORE INSERT vẫn chạy; không có UPDATE trigger | BEFORE INSERT + BEFORE/AFTER UPDATE |
| Khoá | không khoá dòng đích lâu | khoá dòng đích tới khi commit |
| WAL/index | không tạo version mới | tạo tuple mới, cập nhật index |
| Khi nào dùng | webhook trùng, nạp idempotency | đồng bộ dữ liệu, cộng dồn |

~~~sql
-- webhook: chỉ cần "một lần", trùng thì bỏ
INSERT INTO webhook_event (event_id, payload)
VALUES ($1, $2)
ON CONFLICT (event_id) DO NOTHING;

-- đồng bộ giá: chỉ ghi đè khi giá mới cao hơn
INSERT INTO price (sku, price, updated_at)
VALUES ($1, $2, now())
ON CONFLICT (sku) DO UPDATE
SET price = EXCLUDED.price,
    updated_at = EXCLUDED.updated_at
WHERE price.price < EXCLUDED.price;
~~~

Với {{WHERE}} trong {{DO UPDATE}}: nếu điều kiện sai, câu lệnh **không báo lỗi và không trả dòng nào** trong {{RETURNING}}. Code Java phải xử lý "0 dòng" như "không có gì thay đổi", đừng nhầm là lỗi.

### Biết insert hay update: xmax
~~~sql
INSERT INTO counter (name, n)
VALUES ('api_calls', 1)
ON CONFLICT (name) DO UPDATE
SET n = counter.n + 1
RETURNING name, n, (xmax = 0) AS inserted;
~~~

{{xmax}} là cột hệ thống: bằng 0 nghĩa là tuple chưa từng bị update/xoá → vừa được insert. Sau {{DO UPDATE}}, xmax khác 0. Lưu ý: xmax có thể bị "reset" khi VACUUM prune tuple cũ, nên đây là mẹo chẩn đoán, không phải hợp đồng API. Cách chắc chắn hơn: {{INSERT … DO NOTHING RETURNING *}} rồi nếu không có dòng thì SELECT/UPDATE, hoặc dùng cột {{updated_at}}/phiên bản.

### Bốn tình huống hay lỗi
1. **Nhiều dòng cùng khóa trong một câu**:
   ~~~sql
   INSERT INTO price (sku, price) VALUES ('A', 10), ('A', 12)
   ON CONFLICT (sku) DO UPDATE SET price = EXCLUDED.price;
   -- ERROR: ON CONFLICT DO UPDATE command cannot affect row a second time
   ~~~
   Với {{DO NOTHING}} thì không lỗi (dòng thứ hai bị bỏ). Cách sửa: khử trùng ở staging bằng {{DISTINCT ON (sku)}}, hoặc tách thành hai câu.
2. **Partial unique index**: unique index có {{WHERE}} thì câu upsert phải lặp lại đúng predicate.
   ~~~sql
   CREATE UNIQUE INDEX uk_user_email_active ON app_user (email) WHERE deleted_at IS NULL;
   INSERT INTO app_user (email) VALUES ($1)
   ON CONFLICT (email) WHERE deleted_at IS NULL DO UPDATE SET email = EXCLUDED.email;
   -- thiếu "WHERE deleted_at IS NULL" -> "there is no unique or exclusion constraint matching..."
   ~~~
3. **Hai unique index, hai thứ tự khác nhau**: batch 100 dòng, mỗi dòng đụng cả {{uk_email}} và {{uk_external_id}}; hai transaction xử lý batch theo thứ tự ngược nhau → deadlock trên unique index. Sửa: sắp batch theo khóa trước khi upsert.
4. **Bẫy trigger và sequence**: {{BEFORE INSERT}} trigger chạy **trước** khi phát hiện conflict, nên side-effect (ghi log, tăng sequence) vẫn xảy ra kể cả khi dòng bị bỏ. Identity/sequence cũng bị tiêu hao → số bị nhảy cách. Đừng dùng giá trị từ trigger để suy luận "đã insert hay chưa".

### Hiệu năng
- Speculative insertion tốn thêm index probe; với batch 500–5.000 dòng, throughput thường vẫn rất cao.
- {{DO UPDATE}} phải cập nhật mọi index chứa cột bị đổi; nếu update cột không nằm trong index nào và trang còn chỗ, PostgreSQL có thể HOT update (không tạo entry index mới).
- Upsert trên bảng partition: kiểm tra phiên bản; unique index phải nằm trên bảng partition (gồm partition key).
- Trong Hibernate: dùng native query qua {{JdbcTemplate}}/{{@Query(nativeQuery = true)}}; {{save()}}/{{saveAll()}} không phải upsert (xem câu upsert cơ bản).

### Ví dụ đời thực
Hệ thống nhận 50.000 webhook/giây, 3% trùng do provider retry. Bảng {{webhook_event}} 4 tỷ dòng. Ban đầu dùng {{INSERT … ON CONFLICT (event_id) DO NOTHING}} với batch 200: p95 2,8 ms, nhưng {{pg_stat_database.deadlocks}} tăng lên 4/giây vì mỗi batch có thứ tự event_id khác nhau và còn đụng unique index thứ hai {{uk_aggregate}}. Nhóm sắp batch theo {{event_id}} tăng dần và bỏ unique index thứ hai (thay bằng index thường + kiểm tra ở tầng nghiệp vụ): deadlock về 0; p95 2,1 ms; 0 bản ghi trùng sau 30 ngày.

### Trả lời mẫu khi phỏng vấn
"ON CONFLICT là upsert nguyên tử ở DB: PostgreSQL chèn trước, nếu trùng unique index thì chờ transaction kia commit xong rồi kiểm tra lại, sau đó bỏ qua hoặc cập nhật. Tôi chọn DO NOTHING cho webhook vì chỉ cần idempotency — bản ghi trùng thì bỏ qua, không báo lỗi. Chọn DO UPDATE khi đồng bộ dữ liệu, ghi đè giá trị mới. Muốn biết dòng là insert hay update, tôi xem xmax = 0 trong RETURNING (xmax bằng 0 có nghĩa tuple vừa được chèn), nhưng đây chỉ là mẹo chẩn đoán, không phải API chính thức; với logic quan trọng tôi dùng RETURNING rồi fallback SELECT nếu không có dòng trả về. Các lỗi tôi hay gặp: nhiều dòng cùng khóa trong một câu khiến DO UPDATE ném lỗi không ảnh hưởng hai lần đến cùng một dòng; partial index phải lặp lại đúng predicate WHERE; hai unique index có thể gây deadlock nếu hai transaction xử lý batch theo thứ tự ngược nhau. Tôi luôn khử trùng dữ liệu nguồn theo khóa, sắp thứ tự tăng dần trước khi upsert batch, và đặt idempotency key ở tầng ứng dụng."

> Senior tip: ON CONFLICT không làm bạn hết race condition — nó chỉ chuyển race xuống đúng một điểm (unique index). Hãy đảm bảo dữ liệu nguồn không có hai dòng cùng khóa trong một câu, và đừng dựa vào trigger để biết dòng đã được insert.

### follow
- Vì sao {{DO UPDATE}} có thể deadlock còn {{DO NOTHING}} thì hiếm khi?
- Làm sao biết câu upsert đã insert hay update một cách chắc chắn, không dùng xmax?
- Trigger {{BEFORE INSERT}} chạy khi conflict thì có nguy hiểm gì?
`,
  follow: [
    'Vì sao {{DO UPDATE}} có thể deadlock còn {{DO NOTHING}} thì hiếm khi?',
    'Làm sao biết câu upsert đã insert hay update một cách chắc chắn, không dựa vào xmax?',
    'Trigger {{BEFORE INSERT}} vẫn chạy khi conflict: nguy hiểm ở đâu và phòng ngừa thế nào?'
  ],
  tags: ['ON CONFLICT', 'upsert', 'EXCLUDED', 'xmax', 'deadlock', 'PostgreSQL']
},
{
  id: 'sql-052',
  topic: 'sql',
  level: 'lead',
  q: 'Giải thích MVCC của PostgreSQL: một UPDATE tạo ra gì, VACUUM dọn những gì, autovacuum hoạt động ra sao, và vì sao một transaction mở quá lâu có thể làm cả database chậm dần?',
  a: `**Tóm tắt:** PostgreSQL lưu **nhiều phiên bản** của mỗi dòng: UPDATE tạo tuple mới, tuple cũ vẫn nằm đó tới khi không snapshot nào cần nó. VACUUM tìm tuple chết, xoá khỏi heap và index, cập nhật visibility map/FSM. Autovacuum chạy nền theo ngưỡng dead tuple. Một transaction mở lâu giữ **xmin horizon**, khiến VACUUM không được phép dọn tuple mới hơn → bloat tăng, index phình, máy chậm dần; nặng hơn là nguy cơ **transaction ID wraparound**.

### Tuple header và ba cột quyết định
Mỗi tuple có header chứa {{xmin}} (transaction đã tạo ra nó), {{xmax}} (transaction đã update/xoá nó, hoặc 0 nếu chưa), và các hint bit (ví dụ {{HEAP_XMIN_COMMITTED}}).

- {{INSERT}}: tuple có {{xmin = txid}}, {{xmax = 0}}.
- {{UPDATE}}: tạo tuple mới {{xmin = txid}}; tuple cũ bị đặt {{xmax = txid}} (vẫn còn trên đĩa).
- {{DELETE}}: đặt {{xmax = txid}} trên tuple hiện tại; tuple không bị xoá ngay.
- Khi transaction commit, commit log ({{pg_xact}}) xác nhận; lần đọc sau dùng hint bit để khỏi tra commit log.

~~~text
Heap page trước UPDATE (id=1, balance=100):
  tuple A: xmin=100, xmax=0     -> đang là bản hiện hành
  tuple B: xmin=0,   xmax=0

Sau UPDATE id=1 (txid=555):
  tuple A: xmin=100, xmax=555   -> chết (dead), vẫn chiếm chỗ
  tuple B: xmin=555, xmax=0     -> bản hiện hành
  index: thêm entry trỏ tới B (trừ khi HOT update)
~~~

### Snapshot quyết định ai thấy gì
Mỗi transaction (hoặc mỗi câu lệnh ở READ COMMITTED) có một snapshot gồm danh sách transaction đang chạy và trạng thái commit. Một tuple được nhìn thấy nếu {{xmin}} đã commit trước snapshot và {{xmax}} chưa commit (hoặc commit sau snapshot). Vì vậy một transaction cũ vẫn cần đọc tuple mà transaction mới đã update — đó là lý do VACUUM **không được** xoá tuple còn có thể cần.

### VACUUM làm gì
1. Quét heap tìm tuple chết ({{xmax}} đã commit và nhỏ hơn oldest snapshot).
2. Xoá tuple khỏi heap, ghi lại không gian trống vào **FSM** (free space map).
3. Quét index để bỏ entry trỏ tới tuple chết.
4. Cập nhật **visibility map** cho trang all-visible (giúp index-only scan).
5. Cập nhật thống kê và {{relfrozenxid}} (chống wraparound).

VACUUM **không** trả dung lượng về hệ điều hành (trừ vài trang cuối); nó chỉ đánh dấu không gian tái sử dụng. Muốn thu hồi thật: {{VACUUM FULL}} (khoá {{ACCESS EXCLUSIVE}}, viết lại bảng) hoặc {{pg_repack}} (online, cần đĩa gấp đôi).

### Autovacuum theo dõi gì
- ngưỡng vacuum: {{autovacuum_vacuum_threshold + autovacuum_vacuum_scale_factor * reltuples}} (mặc định 50 + 0,2 × số dòng).
- ngưỡng analyze: {{autovacuum_analyze_threshold + autovacuum_analyze_scale_factor * reltuples}} (mặc định 50 + 0,1 × số dòng).
- worker bị giới hạn bởi {{autovacuum_max_workers}} (mặc định 3), nhịp kiểm tra {{autovacuum_naptime}} 60 giây.
- tốc độ bị tiết chế bởi {{autovacuum_vacuum_cost_limit}} (200) và {{autovacuum_vacuum_cost_delay}} (2 ms), để không tranh I/O với OLTP.
- từ PostgreSQL 13: {{autovacuum_vacuum_insert_threshold}} (mặc định 1000) cho bảng chỉ insert.

Hệ quả: bảng 100 triệu dòng cần 20 triệu dead tuple mới tự động vacuum. Nếu bảng lớn, hãy giảm scale factor (ví dụ 0,02) cho riêng bảng đó.

### Vì sao transaction dài làm chậm cả database
Autovacuum không thể xoá tuple có {{xmax}} hoặc {{xmin}} "mới hơn" xmin horizon — tức là tuple vẫn có thể cần cho transaction đang mở. Một session chạy {{BEGIN; SELECT …;}} rồi quên commit (idle in transaction) giữ horizon ở đó hàng giờ.

~~~sql
-- ai đang giữ horizon?
SELECT pid, state, now() - xact_start AS xact_age,
       backend_xmin, left(query, 60)
FROM pg_stat_activity
WHERE backend_xmin IS NOT NULL
ORDER BY xact_start
LIMIT 10;

-- bloat và dead tuple
SELECT relname, n_live_tup, n_dead_tup,
       last_vacuum, last_autovacuum
FROM pg_stat_user_tables
ORDER BY n_dead_tup DESC
LIMIT 10;
~~~

Kết quả: dead tuple tăng, index phình, trang đặc dần, autovacuum chạy liên tục nhưng không "về đích", truy vấn chậm vì phải đọc nhiều trang hơn. Nếu kéo dài hàng tháng, {{age(relfrozenxid)}} tăng; khi vượt {{autovacuum_freeze_max_age}} (200 triệu), PostgreSQL buộc vacuum chống wraparound và có thể ghi log cảnh báo; nếu không kịp trước khi transaction ID hết (2^31), database buộc dừng ghi — thảm hoạ production.

### Phòng ngừa và vận hành
- {{idle_in_transaction_session_timeout = 5min}} (hoặc thấp hơn) để cắt session treo.
- {{statement_timeout}} cho query báo cáo; {{lock_timeout}} cho DDL.
- Giám sát {{n_dead_tup}}, {{last_autovacuum}}, {{pg_stat_progress_vacuum}}.
- Với bảng lớn, hạ {{autovacuum_vacuum_scale_factor}} và tăng {{autovacuum_vacuum_cost_limit}} (ví dụ 1000) cho bảng đó.
- Dùng {{VACUUM (ANALYZE, VERBOSE)}} trong cửa sổ bảo trì; index bloat thì {{pg_repack}}.
- Tránh các pattern giữ transaction mở: vòng lặp gọi API trong {{@Transactional}}, đọc file rồi mới ghi DB, chờ hàng đợi trong transaction.

### Ví dụ đời thực
Bảng {{order}} 1,2TB, 900 triệu dòng. Dashboard chậm dần sau 6 tuần: p95 truy vấn tăng từ 400 ms lên 8 giây. {{pg_stat_user_tables}} cho thấy {{n_dead_tup = 700 triệu}}, {{last_autovacuum}} cách đó 3 ngày nhưng vẫn đang chạy. {{pg_stat_activity}} có một session {{idle in transaction}} đã 3 giờ (một job BI mở transaction rồi chờ API). Nhóm đặt {{idle_in_transaction_session_timeout = 5min}}, giảm {{autovacuum_vacuum_scale_factor}} của bảng xuống 0,03, tăng {{autovacuum_vacuum_cost_limit}} lên 1000, chạy {{VACUUM (ANALYZE)}} trong 2 giờ bảo trì và {{pg_repack}} cho 3 index phình. Kết quả: bảng từ 1,2TB còn 640GB, dead tuple < 1%, p95 về 300 ms, không còn cảnh báo wraparound.

### Trả lời mẫu khi phỏng vấn
"PostgreSQL dùng MVCC: mỗi UPDATE tạo tuple mới, tuple cũ vẫn còn tới khi không snapshot nào cần; DELETE chỉ đánh dấu xmax. VACUUM tìm tuple chết, xoá khỏi heap và index, cập nhật visibility map và FSM; nó không trả đĩa về hệ điều hành, muốn thu hồi thật thì VACUUM FULL hoặc pg_repack. Autovacuum chạy nền theo ngưỡng dead tuple, bị tiết chế bằng cost delay để không tranh I/O. Vấn đề tôi hay gặp là một transaction mở quá lâu giữ xmin horizon: VACUUM không dọn được tuple mới hơn horizon, dead tuple tăng, bảng và index phình, query chậm dần; nặng hơn là nguy cơ wraparound khi transaction ID gần hết. Tôi giám sát n_dead_tup, last_autovacuum, pg_stat_activity và age(relfrozenxid), đặt idle_in_transaction_session_timeout để cắt session treo, giảm scale factor cho bảng lớn, và tránh giữ transaction mở khi gọi API hay đọc file. Tôi cũng chạy VACUUM (ANALYZE) định kỳ cho bảng lớn, và dùng pg_repack khi index phình mà không thể chấp nhận downtime."

> Senior tip: bloat không đến từ một câu UPDATE — nó đến từ hàng triệu tuple chết không được dọn. Hãy theo dõi dead tuple và transaction dài như hai chỉ số sức khỏe của DB, cùng với QPS và p95.

### follow
- Vì sao VACUUM không thể xoá tuple mà một transaction cũ vẫn có thể cần?
- HOT update khác update thường thế nào, và nó giúp gì cho index?
- Transaction ID wraparound là gì, dấu hiệu nào cho thấy nó sắp xảy ra?
`,
  follow: [
    'Vì sao VACUUM không thể xoá tuple mà một transaction cũ vẫn có thể cần?',
    'HOT update khác update thường thế nào, và nó giúp gì cho index?',
    'Transaction ID wraparound là gì, dấu hiệu nào cho thấy nó sắp xảy ra?'
  ],
  tags: ['MVCC', 'VACUUM', 'autovacuum', 'bloat', 'wraparound', 'xmin']
},
{
  id: 'sql-053',
  topic: 'sql',
  level: 'senior',
  q: 'API danh sách đơn hàng chạy trên bảng 50 triệu dòng: vì sao OFFSET 200.000 chậm dần, keyset pagination (cursor) hoạt động thế nào ở mức chỉ mục, và thiết kế cursor ra sao khi sắp xếp theo nhiều cột hoặc có NULL?',
  a: `**Tóm tắt:** OFFSET chậm vì PostgreSQL phải duyệt và bỏ qua đúng bằng số dòng offset trước khi lấy 20 dòng; trang 200.000 trên bảng 50 triệu dòng nghĩa là đi qua 200.000 entry của index. Keyset pagination (còn gọi là seek method) thay bằng điều kiện so sánh theo bản ghi: {{WHERE (created_at, id) < (:ts, :id)}} để B-tree nhảy thẳng tới vị trí bắt đầu, chi phí gần như không đổi khi trang sâu hơn. Cursor phải chứa đủ khoá sắp xếp và một tie-breaker duy nhất (thường là {{id}}), được ký hoặc encode mờ để client không tự chế giá trị.

### OFFSET thực sự làm gì
Thứ tự logic của một câu SELECT là FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT/OFFSET. OFFSET không phải "nhảy tới trang" mà là "bỏ qua N dòng của kết quả đã sắp xếp". PostgreSQL vẫn phải tạo ra N dòng đầu tiên rồi mới trả 20 dòng cuối. Nếu có index phù hợp {{ORDER BY}}, nó có thể đi trên index và bỏ qua N entry mà không đọc heap, nhưng chi phí vẫn tỉ lệ với N. Nếu không có index phù hợp, planner phải sắp xếp (top-N heapsort nếu LIMIT nhỏ, sort toàn bộ nếu work_mem không đủ): với OFFSET lớn, chi phí vẫn tăng theo N và có thể tràn ra đĩa.

~~~text
Bảng 50 triệu dòng, trang 1:  OFFSET 0       -> đọc 20 dòng
Trang 100:                 OFFSET 2.000    -> bỏ 2.000 entry
Trang 10.000:              OFFSET 200.000  -> bỏ 200.000 entry
~~~
OFFSET còn có vấn đề "trôi": nếu giữa hai lần tải có đơn mới được chèn lên đầu danh sách, trang 2 bằng OFFSET 20 sẽ lặp lại một đơn đã thấy ở trang 1; nếu có đơn bị xoá, một đơn khác bị bỏ qua. Với bảng đang ghi liên tục, kết quả phân trang bằng OFFSET gần như luôn sai lệch ở mức nào đó.

### Keyset hoạt động thế nào
Giả sử sắp xếp theo {{created_at DESC, id DESC}}. Trang trước trả về dòng cuối có {{created_at = 2026-03-01 10:00:00}} và {{id = 98765}}. Câu tiếp theo là:

~~~sql
SELECT id, created_at, total
FROM orders
WHERE (created_at, id) < (:last_ts, :last_id)
ORDER BY created_at DESC, id DESC
LIMIT 20;
~~~
PostgreSQL hiểu so sánh theo bản ghi là so sánh từ trái sang phải: {{a < x}} đúng, hoặc {{a = x}} và {{b < y}}. Nó tương đương:

~~~sql
WHERE created_at < :last_ts
   OR (created_at = :last_ts AND id < :last_id)
~~~
Với index {{CREATE INDEX CONCURRENTLY idx_orders_created_id ON orders (created_at DESC, id DESC)}}, planner dùng Index Scan (hoặc Backward Index Scan), định vị ngay entry đầu tiên nhỏ hơn cặp khoá, rồi đọc tiếp 20 entry. Không có bước bỏ qua tuyến tính, nên trang thứ 10.000 vẫn khoảng vài millisecond thay vì vài giây.

Vì sao cần tie-breaker {{id}}? Vì {{created_at}} có thể trùng nhau: hai đơn cùng mili-giây là chuyện bình thường khi hệ thống ghi 500 đơn/giây. Nếu chỉ dùng {{created_at}}, các dòng cùng timestamp có thể xuất hiện ở cả hai trang hoặc biến mất. Thêm {{id}} làm thứ tự trở thành **toàn phần** (total order): không có hai dòng nào bằng nhau trên cả hai khoá, nên mỗi dòng có đúng một vị trí.

### Thiết kế cursor cho đúng
Cursor nên là một chuỗi mờ, ví dụ Base64URL của một JSON gồm ts và id. Server tự decode và kiểm tra chữ ký HMAC để client không sửa {{id}} thành giá trị bất kỳ. Không đưa cursor thô dạng "offset=200000" vì như thế lại quay về OFFSET. Không tin cursor từ client: nếu timestamp sai định dạng, trả 400 thay vì để database lỗi.

~~~java
// Cursor mờ: client chỉ thấy một chuỗi, server tự tách và xác thực.
record Cursor(OffsetDateTime ts, long id) { }

Cursor decode(String raw, SecretKey key) {
    byte[] bytes = Base64.getUrlDecoder().decode(raw);
    String json = new String(bytes, StandardCharsets.UTF_8);
    JsonNode n = objectMapper.readTree(json);          // kiểm tra HMAC trước khi tin
    return new Cursor(OffsetDateTime.parse(n.get("ts").asText()), n.get("id").asLong());
}

String sql = """
    SELECT id, created_at, total FROM orders
    WHERE (created_at, id) < (?, ?)
    ORDER BY created_at DESC, id DESC
    LIMIT ?
    """;

List<OrderRow> nextPage(JdbcTemplate jdbc, String rawCursor, int size) {
    Cursor c = decode(rawCursor, KEY);                 // 20 dòng, không offset
    return jdbc.query(sql, orderRowMapper(), c.ts(), c.id(), size + 1); // +1 để biết còn trang
}
~~~

### So sánh các cách phân trang
| Cách | Chi phí khi trang sâu | Ưu điểm | Nhược điểm |
|---|---|---|---|
| OFFSET | O(offset) | đơn giản, nhảy được trang bất kỳ | chậm dần, trôi kết quả khi dữ liệu đổi |
| Keyset/cursor | O(log n + limit) | nhanh ổn định, phù hợp infinite scroll | chỉ next/prev, khó nhảy trang, cần index đúng thứ tự |
| Keyset + count đã cache | O(log n + limit) | hiển thị được tổng gần đúng | tổng có thể lệch, phải làm mới định kỳ |
| Window function + OFFSET | O(n log n) | chia trang ổn định trong một snapshot | tốn bộ nhớ, không phù hợp bảng khổng lồ |

Với bảng 50 triệu dòng và API mobile, keyset là lựa chọn mặc định. Với màn hình admin cần "trang 3/2500", có thể dùng OFFSET nhưng giới hạn số trang hoặc dùng keyset kèm tổng số đã cache.

### Lỗi hay gặp trên production
- **NULL trong khoá sắp xếp**: mặc định {{ORDER BY col DESC}} đặt NULL lên đầu ({{NULLS FIRST}}). Điều kiện {{col < :v}} không bao giờ đúng với NULL, nên cursor sẽ dừng khi gặp NULL. Cách an toàn là chọn cột {{NOT NULL}} làm khoá, hoặc viết {{NULLS LAST}} kèm điều kiện riêng cho NULL, hoặc dùng một sentinel như {{created_at = '1970-01-01'}}.
- **Thiếu tie-breaker**: hai dòng cùng timestamp bị lặp hoặc mất.
- **Index không khớp thứ tự**: index {{ (tenant_id, created_at) }} không phục vụ {{WHERE tenant_id = ? ORDER BY created_at}} nếu thiếu cột đầu; ngược lại index {{ (created_at, id) }} không phục vụ nếu ORDER BY thêm cột khác. Luôn kiểm tra bằng EXPLAIN.
- **Đếm tổng mỗi trang**: {{SELECT count(*)}} trên 50 triệu dòng có thể mất vài giây; chỉ đếm một lần rồi cache, hoặc dùng ước lượng từ planner, hoặc bỏ tổng.
- **Cursor bị sửa**: nếu không ký, client có thể đọc dữ liệu của người khác bằng cách đổi id.
- **So sánh cột kiểu text**: thứ tự phụ thuộc collation; cursor và query phải dùng cùng collation, nếu không index có thể bị bỏ.

### Ví dụ đời thực
Một sàn thương mại điện tử có bảng {{orders}} 50 triệu dòng, API "đơn hàng của tôi" dùng OFFSET 20. Đo production: trang 1 khoảng 9 ms, trang 5.000 khoảng 480 ms, trang 10.000 khoảng 1,1 giây; p95 của API tăng từ 120 ms lên 2,4 giây khi người dùng cuộn sâu. Đổi sang keyset với index {{ (created_at DESC, id DESC) }}: mọi trang còn khoảng 6–11 ms, p95 còn 140 ms. Cursor được ký HMAC, có TTL 24 giờ. Sau một tháng, CPU database giảm 22% vì không còn các câu OFFSET quét hàng trăm nghìn entry.

### Trả lời mẫu khi phỏng vấn
“Tôi phân biệt hai vấn đề: chi phí bỏ qua dòng và tính đúng đắn khi dữ liệu thay đổi. OFFSET phải duyệt N dòng, nên trang càng sâu càng chậm; keyset dùng điều kiện so sánh bản ghi để index định vị thẳng vị trí bắt đầu, chi phí gần như không đổi. Tôi luôn thêm tie-breaker id để thứ tự là toàn phần, vì created_at có thể trùng. Cursor tôi encode mờ và ký HMAC để client không tự chế. Với cột nullable, tôi cố tình chọn cột NOT NULL làm khoá hoặc xử lý NULLS LAST riêng, vì so sánh thông thường sẽ bỏ qua NULL. Tôi cũng không đếm tổng mỗi trang trên bảng lớn; tôi cache số tổng hoặc dùng ước lượng. Cuối cùng tôi xác nhận bằng EXPLAIN rằng planner dùng đúng index và không có bước sort toàn bảng. Khi bảng nhỏ và cần nhảy trang, tôi vẫn dùng OFFSET; với bảng lớn, tôi đo ở trang sâu nhất rồi chọn keyset.”

> Senior tip: hãy đo bằng EXPLAIN (ANALYZE, BUFFERS) ở trang sâu nhất, không chỉ trang 1. Một index đúng cho trang 1 vẫn có thể bị bỏ nếu ORDER BY có cột phụ hoặc collation khác; khi đó keyset cũng chậm như OFFSET.`,

follow: [
  'Khi nào OFFSET vẫn là lựa chọn hợp lý dù bảng lớn, và làm sao giảm tác hại của nó?',
  'Cursor nên trả về opaque hay JSON đọc được? Bạn chống giả mạo cursor thế nào?',
  'Nếu người dùng lọc theo nhiều điều kiện rồi sắp xếp, bạn thiết kế index và cursor ra sao để không phải sort toàn bộ?'
],
tags: ['pagination', 'keyset', 'cursor', 'OFFSET', 'PostgreSQL', 'index']
},
{
  id: 'sql-054',
  topic: 'sql',
  level: 'senior',
  q: 'HikariCP maximumPoolSize bao nhiêu cho service Java 17 kết nối PostgreSQL 8 vCPU? Công thức, cách đo bằng load test, và metric nào cho biết pool quá nhỏ hay quá lớn?',
  a: `**Tóm tắt:** Điểm khởi đầu là công thức của PostgreSQL/HikariCP: {{connections ≈ (số nhân vật lý × 2) + số đĩa hiệu dụng}}. Với 8 vCPU và SSD, con số xung quanh 17 connection đang hoạt động là hợp lý, không phải 100. Nhưng con số cuối cùng phải đo: tăng pool chỉ tăng throughput tới khi database bão hoà, sau đó latency tăng còn CPU database có thể giảm vì tranh chấp. Theo dõi active/idle/pending, connectionTimeout và thời gian giữ connection để biết pool quá nhỏ hay quá lớn.

### Vì sao pool lớn không tốt hơn
Mỗi connection trong PostgreSQL là một backend process riêng. Nó tiêu tốn bộ nhớ (thường vài MB đến hơn chục MB tuỳ cấu hình), có chi phí context switch và các cấu trúc khoá nội bộ. Database chỉ có một số nhân vật lý nhất định; khi có 200 backend cùng chạy trên 8 vCPU, chúng không chạy nhanh hơn 17 backend, mà chỉ chuyển đổi qua lại nhiều hơn, cache bị chia nhỏ hơn và lock nội bộ nóng hơn. Đó là lý do HikariCP viết: “You want a small pool, saturated with threads waiting for connections” — hàng đợi nên nằm ở JVM, nơi chi phí chờ rẻ, thay vì ở database.

Công thức gốc lấy từ PostgreSQL wiki và HikariCP wiki: {{connections = ((core_count * 2) + effective_spindle_count)}}. {{core_count}} là số nhân vật lý, không tính hyper-threading như nhân thật. {{effective_spindle_count}} xấp xỉ số đĩa quay; nếu dữ liệu nóng nằm hết trong RAM/cache thì coi như 0; với SSD thường lấy 0 hoặc 1 làm điểm bắt đầu. Ví dụ 4 nhân vật lý + 1 SSD: {{4×2+1 = 9}}, làm tròn 10. 8 nhân vật lý: {{8×2+1 = 17}}.

### Little's law cho người không biết
Nếu mỗi request giữ connection trung bình {{h}} giây và hệ thống cần xử lý {{λ}} request/giây, số connection cần đồng thời xấp xỉ {{λ × h}}. Ví dụ 200 request/giây, mỗi request giữ 25 ms: {{200 × 0,025 = 5}} connection. Nếu 5% request chạy batch mất 2 giây: {{200 × 0,95 × 0,025 + 200 × 0,05 × 2 = 4,75 + 20 = 24,75}} connection. Vì vậy pool phải tính theo cả request thường lẫn request chậm, không chỉ trung bình.

### Cấu hình HikariCP
~~~java
@Bean
DataSource dataSource() {
    HikariConfig c = new HikariConfig();
    c.setJdbcUrl("jdbc:postgresql://db:5432/app");
    c.setMaximumPoolSize(12);            // bắt đầu từ công thức, đo lại
    c.setMinimumIdle(12);                // fixed-size: tránh tạo connection lúc tăng tải
    c.setConnectionTimeout(3_000);       // fail nhanh thay vì xếp hàng 30 giây
    c.setMaxLifetime(1_800_000);         // phải nhỏ hơn idle timeout của DB/LB
    c.setKeepaliveTime(120_000);         // giữ NAT/firewall không cắt connection chết
    c.setLeakDetectionThreshold(10_000); // cảnh báo khi một connection bị giữ quá 10 giây
    return new HikariDataSource(c);
}
~~~
{{minimumIdle = maximumPoolSize}} biến pool thành cố định: HikariCP không phải tạo connection mới lúc traffic tăng đột biến, đổi lại lúc rảnh vẫn giữ đủ connection. Nếu dùng pool động, hãy đặt {{minimumIdle}} thấp hơn và theo dõi thời gian tạo connection.

### Đo bằng load test
Đừng chọn 10 rồi tin là đúng. Chạy load test ở các mức 5, 10, 20, 40, 80 connection, mỗi mức đủ lâu để JIT và cache ổn định. Vẽ throughput (TPS) và p95 latency theo pool size. Thông thường TPS tăng tới một điểm rồi đi ngang hoặc giảm, trong khi p95 tăng. Điểm gãy (knee) trước khi latency bùng nổ chính là vùng nên chọn. Nếu database dùng chung cho nhiều service, tổng pool của tất cả instance phải nhỏ hơn {{max_connections}} trừ đi kết nối dành cho admin/migration.

### Metric cần xem
| Metric | Ý nghĩa | Dấu hiệu |
|---|---|---|
| hikaricp.connections.active | connection đang được dùng | bằng max liên tục là pool có thể quá nhỏ |
| hikaricp.connections.idle | connection rảnh | luôn bằng 0 và pending cao: thiếu hoặc query chậm |
| hikaricp.connections.pending | thread đang chờ connection | > 0 kéo dài là pool nhỏ hoặc connection bị giữ lâu |
| hikaricp.connections.usage | thời gian giữ connection | tăng đột biến: transaction dài, N+1, hoặc gọi mạng trong transaction |
| hikaricp.connections.timeout | số lần hết kiên nhẫn | tăng: connectionTimeout quá thấp hoặc pool quá nhỏ |
| pg_stat_activity | số backend theo state | active nhiều nhưng CPU thấp: có thể do lock |

Nếu {{active}} đã bằng {{max}} mà {{pending}} vẫn cao, pool có thể quá nhỏ hoặc connection đang bị giữ lâu. Nếu {{active}} chưa bằng {{max}} mà {{pending}} vẫn cao, việc tạo connection mới đang chậm (database quá tải) hoặc có connection bị rò rỉ. Trong cả hai trường hợp, hãy tìm câu query chậm, transaction quên commit hoặc lời gọi HTTP trong transaction trước khi tăng pool; tăng pool khi database đã quá tải chỉ làm mọi thứ chậm hơn.

### Lỗi hay gặp trên production
- **Pool quá lớn**: 6 instance × 50 connection = 300 backend, vượt {{max_connections = 100}} → lỗi “too many clients already” hoặc “remaining connection slots are reserved”. Giảm còn 10/instance, thêm PgBouncer nếu thật sự cần nhiều client.
- **Pool quá nhỏ**: request xếp hàng, {{Connection is not available, request timed out after 30000ms}}. Tăng pool hoặc giảm thời gian giữ connection.
- **maxLifetime lớn hơn timeout của DB/LB**: connection bị phía kia đóng im lặng, HikariCP phát hiện trễ, request lỗi. Đặt {{maxLifetime}} nhỏ hơn idle timeout của hạ tầng.
- **Transaction dài**: một batch 40 phút giữ một connection, pool 12 có thể cạn chỉ với vài batch chạy song song. Chia lô, commit thường xuyên.
- **Quên đóng connection**: {{leakDetectionThreshold}} giúp phát hiện, nhưng phải sửa code chứ không chỉ tăng pool.

### Ví dụ đời thực
Một service có 6 instance, mỗi instance đặt {{maximumPoolSize = 50}} vì “cho chắc”. Database PostgreSQL 8 vCPU có {{max_connections = 100}}. Khi traffic tăng, 300 backend làm CPU database 100%, p95 tăng từ 30 ms lên 2,8 giây, log đầy “too many clients”. Nhóm giảm còn 10 connection/instance (tổng 60), đặt {{connectionTimeout = 3s}}, chia batch job thành lô 2.000 dòng. Kết quả: p95 còn 34 ms, CPU database khoảng 45%, throughput không giảm. Bài học: pool không phải càng lớn càng nhanh; nó phải vừa với số nhân của database và thời gian giữ connection.

### Trả lời mẫu khi phỏng vấn
“Tôi bắt đầu từ công thức của HikariCP: pool xấp xỉ hai lần số nhân vật lý cộng số đĩa hiệu dụng, nên với 8 vCPU SSD tôi thử khoảng 17 connection đang hoạt động. Nhưng tôi không chốt bằng công thức: tôi load test các mức 5, 10, 20, 40, 80 rồi nhìn đường TPS và p95 để tìm điểm gãy. Tôi theo dõi active, idle, pending và usage. Nếu pending cao, tôi phân biệt: active đã bằng max thì pool có thể quá nhỏ hoặc connection bị giữ; active chưa bằng max mà pending cao thường là tạo connection chậm hoặc rò rỉ. Tôi tìm transaction dài, N+1 và connection quên đóng trước khi tăng pool, đồng thời kiểm tra tổng pool nhân với số instance so với max_connections, đặt maxLifetime nhỏ hơn idle timeout của hạ tầng, và bật leak detection để bắt connection quên đóng. Tôi còn xem CPU database: nếu CPU đã cao mà pool tăng, đó là dấu hiệu phải giảm pool hoặc tối ưu query.”

> Senior tip: pool đúng là pool mà database vẫn còn CPU dự phòng và pending gần 0. Khi thấy pending tăng, đừng tăng pool ngay: hãy tìm connection bị giữ lâu bằng pg_stat_activity và leak detection trước.`,

follow: [
  'Vì sao active chưa bằng maximumPoolSize mà pending vẫn cao? Bạn xử lý thế nào?',
  'Khi chạy nhiều instance trên Kubernetes, bạn tính tổng connection ra sao và khi nào cần PgBouncer?',
  'connectionTimeout, maxLifetime và keepaliveTime nên đặt bao nhiêu, và vì sao maxLifetime không được lớn hơn timeout của hạ tầng?'
],
tags: ['HikariCP', 'connection pool', 'PostgreSQL', 'performance', 'Little law']
},
{
  id: 'sql-055',
  topic: 'sql',
  level: 'senior',
  q: 'Một batch job mở một transaction chạy 40 phút để UPDATE 5 triệu dòng. Ngay sau đó DDL trên cùng bảng bị treo và mọi API đọc cũng chậm dần. Giải thích cơ chế khoá, xmin và VACUUM, rồi cách phòng ngừa và xử lý.',
  a: `**Tóm tắt:** Một transaction dài giữ khoá row-level trên hàng triệu dòng và giữ một xmin (snapshot) suốt 40 phút. VACUUM chỉ được xoá tuple chết khi không còn transaction nào có thể nhìn thấy nó, nên dead tuple tích tụ, bảng và index phình. DDL cần khoá ACCESS EXCLUSIVE phải chờ transaction đó; vì hàng đợi khoá của PostgreSQL, các request khoá phía sau — kể cả SELECT — cũng chờ theo, làm cả bảng “đứng”. Cách chữa là chia lô commit ngắn, đặt timeout, không để DDL chen vào giờ cao điểm, và theo dõi xmin/lock.

### Kiểm tra giả định: SELECT có bị block không?
Ở mức READ COMMITTED, SELECT thường không bị block bởi row lock của một UPDATE: MVCC cho phép đọc bản snapshot cũ. Nhưng có hai ngoại lệ lớn. Thứ nhất, nếu SELECT cần một loại khoá bảng xung đột với khoá đang được giữ bởi DDL, nó sẽ chờ. Thứ hai, khi một DDL như ALTER TABLE đang chờ ACCESS EXCLUSIVE, các request khoá mới — kể cả SELECT cần ACCESS SHARE — phải xếp hàng sau DDL. PostgreSQL không cho SELECT “chen ngang” qua một DDL đang chờ. Đây là lý do một câu ALTER TABLE tưởng như vô hại có thể làm tê liệt cả API đọc.

### Diễn biến từng bước
1. Batch BEGIN; UPDATE 5 triệu dòng. Mỗi dòng tạo một tuple mới, giữ row lock tới commit.
2. Một transaction khác chạy ALTER TABLE ... ADD COLUMN. Nó xin ACCESS EXCLUSIVE trên bảng.
3. ALTER TABLE chờ vì batch đang giữ ROW EXCLUSIVE (do UPDATE) và ACCESS SHARE (do SELECT).
4. Mọi câu SELECT mới xin ACCESS SHARE. Vì ALTER TABLE đang xếp hàng trước, chúng phải chờ sau ALTER TABLE. Hàng đợi lock hoạt động gần như FIFO, nên traffic dừng lại.
5. Batch chạy 40 phút; trong thời gian đó xmin của nó giữ lại mọi tuple mà nó có thể nhìn thấy. VACUUM không xoá được các tuple chết mới hơn xmin, nên dead tuple tích tụ, bảng phình, autovacuum chạy liên tục mà không dọn được.

### xmin và VACUUM hoạt động thế nào
PostgreSQL không xoá tuple ngay khi UPDATE/DELETE. Nó đánh dấu tuple cũ là chết, giữ lại cho tới khi mọi transaction có thể cần nó đã kết thúc. Mỗi transaction có một xmin: snapshot cho biết “tôi nhìn thấy dữ liệu tới thời điểm nào”. Nếu một transaction mở 40 phút, xmin của nó là một mốc cũ; VACUUM không được xoá tuple nào có thể hiển thị với mốc đó, vì nếu không, transaction sẽ đọc thiếu dữ liệu. Kết quả là dead tuple nằm lại, index phình theo, và autovacuum bị “chặn trên trần” — chạy mãi mà không giảm được bloat.

~~~sql
-- ai đang giữ transaction lâu?
SELECT pid, state, wait_event_type, wait_event,
       now() - xact_start AS xact_age,
       now() - state_change AS since,
       backend_xmin,
       left(query, 100) AS query
FROM pg_stat_activity
WHERE xact_start IS NOT NULL
ORDER BY xact_start
LIMIT 20;
~~~
~~~sql
-- ai đang chặn ai?
SELECT blocked.pid, blocking.pid, blocked.wait_event,
       left(blocked.query, 60) AS blocked_query,
       left(blocking.query, 60) AS blocking_query
FROM pg_stat_activity blocked
JOIN LATERAL unnest(pg_blocking_pids(blocked.pid)) AS b(pid) ON true
JOIN pg_stat_activity blocking ON blocking.pid = b.pid;
~~~
Ngoài ra xem {{pg_stat_progress_vacuum}} để biết VACUUM đang ở giai đoạn nào, và {{pg_stat_user_tables.n_dead_tup}} để biết bảng nào nhiều tuple chết. {{age(relfrozenxid)}} cho biết bảng đã bao lâu chưa freeze; nếu con số tiến gần 2 tỷ thì có nguy cơ wraparound, phải xử lý ngay.

### Sửa code: chia lô và commit riêng
~~~java
// SAI: cả vòng lặp nằm trong một @Transactional, lock giữ 40 phút.
// ĐÚNG: mỗi lô là một transaction độc lập, commit ngay sau khi xử lý.
int batchSize = 2_000;
long lastId = 0;
while (true) {
    List<Long> ids = jdbc.queryForList(
        "SELECT id FROM product WHERE id > ? ORDER BY id LIMIT ?",
        Long.class, lastId, batchSize);
    if (ids.isEmpty()) break;

    transactionTemplate.execute(status -> {
        jdbc.batchUpdate("""
            UPDATE product p SET price = s.price
            FROM staging_price s
            WHERE p.id = ? AND p.sku = s.sku
            """, ids.toArray(new Long[0]));
        return null;
    });

    lastId = ids.get(ids.size() - 1);   // keyset, không dùng OFFSET
    Thread.sleep(50);                   // nhường I/O và cho replica theo kịp
}
~~~
Mỗi lô giữ lock vài trăm millisecond. Nếu một lô lỗi, chỉ lô đó rollback; job có thể chạy lại từ {{lastId}} hoặc từ đầu với điều kiện idempotent. Không gọi HTTP, gửi email hay tính toán nặng bên trong transaction.

### Xử lý sự cố đang xảy ra
1. Tìm PID giữ transaction lâu bằng câu query ở trên.
2. Nếu chỉ là một câu query chậm, dùng {{pg_cancel_backend(pid)}} để huỷ câu query, giữ session.
3. Nếu session vẫn không chịu (ví dụ đang chờ I/O hoặc code không kiểm tra huỷ), dùng {{pg_terminate_backend(pid)}}; đây là thao tác mạnh, phải chắc chắn đúng PID và đã báo cho người liên quan.
4. Đặt {{idle_in_transaction_session_timeout}} (ví dụ 5 phút) để PostgreSQL tự đóng session “idle in transaction”; đặt {{lock_timeout}} cho DDL (ví dụ 3 giây) để DDL fail nhanh thay vì chặn cả hệ thống; đặt {{statement_timeout}} cho request thường.
5. Sau khi batch kết thúc, chạy {{VACUUM (VERBOSE)}} bảng chính; nếu bloat nặng, dùng {{pg_repack}} hoặc VACUUM FULL trong cửa sổ bảo trì. VACUUM FULL lấy ACCESS EXCLUSIVE và viết lại bảng, nên không chạy giờ cao điểm.

### Bảng so sánh cách chạy batch
| Cách | Lock giữ | Rủi ro |
|---|---|---|
| Một transaction 5 triệu dòng | suốt 40 phút | chặn DDL, bloat, replica lag, rollback rất lâu |
| Lô 5.000 dòng, commit mỗi lô | vài trăm ms | job dở dang nếu crash, cần checkpoint/idempotent |
| COPY vào staging rồi merge theo lô | ngắn | phức tạp hơn, cần bảng staging |
| Tăng autovacuum mạnh hơn (tăng cost_limit/scale_factor) | không giải quyết gốc | tốn I/O, không dọn được khi còn xmin |

### Ví dụ đời thực
Một hệ thống bán lẻ chạy batch cập nhật giá lúc 2 giờ sáng, ban đầu gói 5 triệu dòng trong một transaction. Bảng {{product}} 120 GB, sau ba đêm phình lên 380 GB; autovacuum chạy liên tục nhưng không giảm được. Đêm thứ tư, một deploy chạy ALTER TABLE thêm cột, bị batch giữ; DDL chờ 18 phút, mọi API đọc đơn hàng cũng chờ theo, p95 tăng từ 40 ms lên hơn 10 giây và có timeout. Đội chia batch thành lô 5.000 dòng, thêm {{idle_in_transaction_session_timeout = 5 phút}}, {{lock_timeout = 3 giây}} cho migration, đặt VACUUM sau mỗi lô lớn. Kết quả: batch còn 8 phút, lock mỗi lô dưới 300 ms, bloat giảm về 1,1 lần, p95 API trở lại 35 ms.

### Trả lời mẫu khi phỏng vấn
“Tôi trước hết tách hai vấn đề: lock bảng và xmin. Một transaction UPDATE 5 triệu dòng giữ row lock rất lâu; nếu có DDL cần ACCESS EXCLUSIVE, DDL phải chờ, và vì hàng đợi lock, cả SELECT phía sau cũng chờ theo. Song song, transaction giữ xmin cũ nên VACUUM không xoá được dead tuple, bảng phình dần. Tôi tìm PID bằng pg_stat_activity và pg_blocking_pids, huỷ câu query nếu được, rồi sửa gốc bằng cách chia lô vài nghìn dòng và commit mỗi lô để lock chỉ giữ vài trăm millisecond. Tôi cũng đặt idle_in_transaction_session_timeout, lock_timeout cho migration và statement_timeout cho API, đồng thời theo dõi n_dead_tup và age(relfrozenxid). Sau sự cố, tôi chạy VACUUM, cân nhắc pg_repack nếu bloat nặng, và thêm kiểm tra CI để không ai commit một transaction batch khổng lồ. Tôi cũng theo dõi hàng đợi lock và pg_locks để phát hiện sớm DDL bị chặn, và đặt lock_timeout cho migration để nó fail nhanh thay vì kéo cả hệ thống xuống.”

> Senior tip: hãy coi mỗi transaction là một khoảng thời gian giữ tài nguyên. Batch 5 triệu dòng không chỉ chậm; nó biến xmin thành “van chặn” của VACUUM và biến một ALTER TABLE thành nút chặn toàn cục. Đo bằng pg_stat_activity trước khi tăng bất kỳ timeout nào.`,

follow: [
  'Vì sao SELECT thường không bị row lock của UPDATE block, nhưng vẫn bị block khi có ALTER TABLE đang chờ?',
  'Bạn phân biệt pg_cancel_backend và pg_terminate_backend thế nào, và khi nào dùng cái nào?',
  'VACUUM FULL và pg_repack khác nhau ra sao, và vì sao không chạy VACUUM FULL giờ cao điểm?'
],
tags: ['PostgreSQL', 'transaction', 'lock', 'VACUUM', 'xmin', 'bloat']
},
{
  id: 'sql-056',
  topic: 'sql',
  level: 'lead',
  q: 'Bạn đọc từ read replica để giảm tải primary. Vì sao người dùng vừa cập nhật profile nhưng tải lại vẫn thấy dữ liệu cũ, replica lag đo bằng gì, và thiết kế đọc-sau-ghi (read-after-write) thế nào cho đúng?',
  a: `**Tóm tắt:** Replica áp WAL bất đồng bộ: primary commit trước, replica nhận và áp lại sau một khoảng trễ. “Lag” gồm write lag, flush lag và replay lag; đo bằng {{pg_last_wal_replay_lsn()}} trên standby và {{replay_lag}} trong {{pg_stat_replication}} trên primary. Đọc-sau-ghi cần đảm bảo request đọc nhìn thấy bản ghi vừa viết: route đọc về primary trong một cửa sổ ngắn, hoặc chờ tới LSN của write, hoặc dùng {{synchronous_commit = remote_apply}} cho thao tác quan trọng. Không có cách “miễn phí” nào đảm bảo đọc replica luôn mới.

### Cơ chế replication từng bước
1. Primary nhận transaction, ghi WAL (write-ahead log) và commit. Mỗi WAL record có một LSN (log sequence number) — số thứ tự byte trong log.
2. WAL sender trên primary stream WAL tới standby. Standby có WAL receiver, ghi vào đĩa (write), fsync (flush), rồi áp vào dữ liệu (replay).
3. Ba giai đoạn này có độ trễ khác nhau. Một standby có thể đã nhận WAL nhưng chưa fsync, hoặc đã fsync nhưng chưa replay. Chỉ sau replay, câu SELECT trên standby mới thấy dữ liệu mới.
4. Nếu primary có nhiều standby, mỗi standby có LSN riêng. “Lag bằng 0” trên một standby không có nghĩa standby khác cũng bằng 0.

Trên primary, {{pg_stat_replication}} cho biết từng standby đang ở đâu: {{sent_lsn}}, {{write_lsn}}, {{flush_lsn}}, {{replay_lsn}}, cùng {{write_lag}}, {{flush_lag}}, {{replay_lag}}. Trên standby, {{pg_last_wal_receive_lsn()}} là WAL đã nhận, {{pg_last_wal_replay_lsn()}} là WAL đã áp. Khoảng cách giữa hai giá trị là phần “nhận rồi nhưng chưa áp”.

~~~sql
-- trên primary: từng standby đang theo kịp tới đâu
SELECT client_addr, state, sent_lsn, write_lsn, flush_lsn, replay_lsn,
       write_lag, flush_lag, replay_lag
FROM pg_stat_replication;
~~~
~~~sql
-- trên standby: nhận tới đâu, áp tới đâu
SELECT pg_last_wal_receive_lsn() AS received,
       pg_last_wal_replay_lsn()  AS replayed,
       pg_last_xact_replay_timestamp() AS last_replay_ts;
~~~
Có thể tính chênh lệch bằng {{pg_wal_lsn_diff(primary_lsn, replay_lsn)}}. Nếu replay lag tăng liên tục, hãy xem standby có bị long query chặn không, hoặc có batch import lớn đang tạo WAL khủng.

### Vì sao user thấy dữ liệu cũ
Người dùng đổi tên lúc 10:00:00. Primary commit, WAL được stream. Replica đang có replay lag 2,4 giây. Người dùng tải lại lúc 10:00:01; request đọc được route tới replica, replica mới áp tới 09:59:59, nên trả về tên cũ. Đây không phải bug cache, mà là semantics của asynchronous replication. Với các thao tác “đọc ngay sau khi ghi” như đổi mật khẩu, xác nhận đơn, cập nhật số dư, dữ liệu cũ có thể gây hậu quả nghiệp vụ.

### Các cách đảm bảo đọc-sau-ghi
| Cách | Đảm bảo | Giá phải trả |
|---|---|---|
| Đọc từ primary trong N giây sau ghi | Mạnh, dễ hiểu | Tăng tải primary, cần chia sẻ trạng thái “vừa ghi” |
| Chờ LSN: primary trả LSN, standby poll tới khi replay >= LSN | Mạnh, đúng cho từng write | Thêm độ trễ, cần polling hoặc callback |
| synchronous_commit = remote_apply | Standby áp xong trước khi commit trả về | Ghi chậm hơn, standby phải sống |
| Token/version ở client, route theo token | Linh hoạt | Phức tạp, phải quản lý TTL |
| Chỉ đọc replica cho dữ liệu không nhạy cảm | Đơn giản | Không giải quyết được bài toán đọc-sau-ghi |

{{synchronous_commit}} có các mức: {{off}}, {{local}}, {{remote_write}}, {{on}} (mặc định là on: chờ WAL được flush trên standby), {{remote_apply}} (chờ standby áp xong). {{remote_apply}} cho đảm bảo mạnh nhất nhưng mỗi commit phải chờ network + apply, nên chỉ dùng cho thao tác quan trọng như thanh toán, không dùng cho toàn bộ hệ thống. Có thể dùng {{synchronous_standby_names = 'ANY 1 (s1, s2)'}} để không phụ thuộc một standby duy nhất.

### Thiết kế trong Spring
~~~java
// Đánh dấu "vừa ghi" trong session/request scope, TTL ngắn.
if (session.justWrote()) {
    return primaryJdbc.query("SELECT ...", mapper);   // đọc primary trong 5 giây
}
return replicaJdbc.query("SELECT ...", mapper);       // bình thường đọc replica
~~~
Có thể dùng {{AbstractRoutingDataSource}} với một lookup key “primary” hoặc “replica”, hoặc hai DataSource riêng. Nếu dùng Spring Data, {{@Transactional(readOnly = true)}} có thể đi tới replica nếu cấu hình routing theo readOnly; nhưng hãy cẩn thận: readOnly không đảm bảo route, và một transaction ghi vẫn phải về primary. Đặt TTL của cờ “vừa ghi” khoảng 5–10 giây, đủ dài hơn replay lag p95 nhưng không quá dài để không dồn tải về primary.

### Lỗi hay gặp trên production
- **Đọc replica cho số dư, tồn kho, ghế**: hai request đồng thời đọc replica cũ rồi cùng trừ, gây oversell. Các thao tác này phải đọc primary hoặc dùng điều kiện cập nhật nguyên tử.
- **Failover**: khi primary chết, một replica được promote. Replica đó có thể thiếu vài transaction cuối nếu asynchronous; cần kiểm tra LSN và có quy trình đối soát.
- **Long query trên replica**: một báo cáo chạy 10 phút có thể bị hủy khi replay cần áp WAL, hoặc làm replay lag tăng. {{max_standby_streaming_delay}} quyết định standby chờ bao lâu trước khi hủy query; {{hot_standby_feedback}} cho primary biết standby đang cần tuple cũ, tránh vacuum sớm nhưng có thể làm bloat trên primary.
- **Batch import lớn**: một câu COPY/UPDATE khổng lồ tạo WAL lớn, replica replay lâu; chia lô.
- **Connection pool**: replica cũng cần pool riêng, theo dõi lag trước khi tăng pool.

### Ví dụ đời thực
Một ứng dụng có 1 primary và 3 read replica, replay lag p95 2,4 giây. Sau khi user đổi mật khẩu, họ đăng nhập lại bằng mật khẩu cũ trong 3 giây, tạo hơn 200 ticket hỗ trợ mỗi tháng. Đội thêm cờ “vừa ghi” trong session TTL 10 giây: các request đọc ngay sau khi đổi mật khẩu đi về primary, còn lại vẫn đọc replica. Kết quả: 0 ticket đọc-sau-ghi trong tháng tiếp theo, tải primary tăng khoảng 6% vì chỉ một tỷ lệ nhỏ request bị route về primary. Với thanh toán, đội đặt {{synchronous_commit = remote_apply}} cho đúng một service, chấp nhận p99 ghi tăng từ 40 ms lên 90 ms.

### Trả lời mẫu khi phỏng vấn
“Tôi không coi read replica là bản sao tức thời; replication là bất đồng bộ nên luôn có cửa sổ trễ. Tôi đo bằng replay_lag trong pg_stat_replication và so pg_last_wal_receive_lsn với pg_last_wal_replay_lsn trên standby, vì nhận WAL khác với đã áp. Với đọc-sau-ghi, tôi chọn theo mức độ quan trọng: thao tác bình thường đọc replica, thao tác vừa ghi thì route về primary trong vài giây, hoặc chờ LSN cụ thể của write. Với thanh toán hoặc dữ liệu không được phép sai, tôi dùng synchronous_commit remote_apply cho service đó và chấp nhận ghi chậm hơn. Tôi cũng theo dõi long query trên replica vì nó làm replay lag tăng, và kiểm tra quy trình failover để biết replica được promote có thiếu WAL cuối hay không. Tôi đặt TTL của cờ vừa ghi dài hơn p99 replay lag một chút, và đo lại sau mỗi lần deploy. Tôi cũng kiểm tra luồng nào đang dùng synchronous replication và luồng nào chấp nhận bất đồng bộ, để không trả giá latency cho toàn hệ thống.”

> Senior tip: hãy viết rõ trong thiết kế “đọc replica chấp nhận trễ bao nhiêu giây”. Nếu không có con số đó, mọi bug đọc-sau-ghi sẽ bị đổ cho cache. Đo replay lag p95 và p99, đặt TTL của cờ “vừa ghi” dài hơn p99 một chút, và chỉ dùng synchronous_commit cho những luồng thật sự cần.`,

follow: [
  'replay_lag và write_lag khác nhau thế nào, và vì sao replay_lag có thể tăng dù mạng rất nhanh?',
  'hot_standby_feedback giúp gì cho query trên replica, nhưng gây hại gì cho primary?',
  'Khi failover, làm sao biết replica được promote có thiếu transaction cuối cùng không, và xử lý ra sao?'
],
tags: ['read replica', 'replication lag', 'read-after-write', 'PostgreSQL', 'synchronous_commit']
},
{
  id: 'sql-057',
  topic: 'sql',
  level: 'lead',
  q: 'Bạn phải thêm một cột NOT NULL và một index lớn vào bảng 2 tỷ dòng mà không downtime. Thiết kế migration Flyway theo expand–contract thế nào, và những câu SQL nào không được chạy trong transaction?',
  a: `**Tóm tắt:** Không bao giờ ALTER một bước rồi deploy. Làm ba pha: expand (thêm cột nullable, tạo index CONCURRENTLY, backfill theo lô), migrate (code viết và đọc cả hai), contract (drop cột cũ sau khi chắc chắn không còn ai đọc). Flyway chạy mỗi migration trong transaction theo mặc định; các lệnh như {{CREATE INDEX CONCURRENTLY}} không thể chạy trong transaction, nên phải khai báo {{executeInTransaction = false}} cho đúng script đó, nếu không sẽ lỗi “CREATE INDEX CONCURRENTLY cannot run inside a transaction block”.

### Vì sao không ALTER một bước
Một câu {{ALTER TABLE ... ADD COLUMN ... NOT NULL}} trên bảng 2 tỷ dòng phải scan toàn bảng để kiểm tra không có NULL, giữ khoá ACCESS EXCLUSIVE suốt thời gian đó. Một câu {{CREATE INDEX}} thường cũng giữ khoá SHARE, chặn mọi câu ghi trong hàng chục phút. Với hệ thống 24/7, đó là downtime dù không ai “tắt server”. Expand–contract chia nhỏ từng bước để mỗi bước giữ khoá ngắn, có thể chạy khi hệ thống đang sống, và có đường lùi nếu lỗi.

### Ba pha expand–contract
**Expand** — chỉ thêm, không sửa dữ liệu cũ:
1. Thêm cột nullable, không default hoặc default hằng số. {{ADD COLUMN}} chỉ đổi metadata; PostgreSQL 11+ không viết lại bảng khi default là hằng số.
2. Tạo index bằng {{CREATE INDEX CONCURRENTLY}}: hai lần quét bảng, không chặn ghi, nhưng không chạy trong transaction.
3. Backfill theo lô, mỗi lô một transaction ngắn. Không dùng một câu UPDATE 2 tỷ dòng.
4. Thêm ràng buộc {{CHECK (col IS NOT NULL) NOT VALID}} (không quét dữ liệu cũ), rồi {{VALIDATE CONSTRAINT}} (chỉ tốn SHARE UPDATE EXCLUSIVE, không chặn ghi).
5. Sau khi check đã hợp lệ, {{ALTER COLUMN SET NOT NULL}}. PostgreSQL 12+ có thể tận dụng check đã validate để không phải quét lại toàn bảng; vẫn nên kiểm tra plan.

**Migrate** — deploy code viết cả cột cũ và cột mới, đọc cột mới nhưng fallback về cột cũ khi cột mới null. Không có release nào chỉ đọc cột cũ sau pha này.

**Contract** — sau 1–2 tuần, khi metric xác nhận không còn đọc cột cũ, drop cột cũ trong một migration riêng. Drop cột là metadata nhanh, nhưng phải chắc chắn không còn view, index, code hay báo cáo phụ thuộc.

### Vì sao một số câu không chạy được trong transaction
PostgreSQL có thể rollback DDL trong transaction, nhưng {{CREATE INDEX CONCURRENTLY}}, {{REINDEX CONCURRENTLY}}, {{ALTER TYPE ... ADD VALUE}} (trong một số phiên bản), và {{VACUUM}} không chạy trong transaction. Flyway phát hiện một số trường hợp và đánh dấu script là non-transactional, nhưng đừng dựa vào may mắn: hãy khai báo rõ {{executeInTransaction = false}} trong file cấu hình script (ví dụ {{V2__expand_index.sql.conf}}), hoặc dùng Java migration và override {{canExecuteInTransaction()}} trả về false.

~~~sql
-- V1__expand_add_status.sql: metadata, lock rất ngắn
ALTER TABLE orders ADD COLUMN status text;
~~~
~~~text
# V2__expand_index_status.sql.conf
executeInTransaction=false
~~~
~~~sql
-- V2__expand_index_status.sql
CREATE INDEX CONCURRENTLY idx_orders_status_created
ON orders (status, created_at);
~~~
Nếu index build lỗi giữa chừng, PostgreSQL để lại một index ở trạng thái INVALID. Phải drop index đó rồi tạo lại; không được coi là đã xong. Kiểm tra bằng {{pg_index.indisvalid}}.

### Backfill theo lô
~~~java
// Mỗi lô là một transaction riêng: lock ngắn, không bloat khổng lồ.
int lastId = 0;
while (true) {
    List<Long> ids = jdbc.queryForList(
        "SELECT id FROM orders WHERE id > ? ORDER BY id LIMIT 5000",
        Long.class, lastId);
    if (ids.isEmpty()) break;

    transactionTemplate.execute(status -> {
        jdbc.batchUpdate("UPDATE orders SET status = 'NEW' WHERE id = ?", ids);
        return null;
    });

    lastId = ids.get(ids.size() - 1);
    Thread.sleep(50);              // nhường I/O và cho replica theo kịp
}
~~~
Backfill phải idempotent: nếu job dừng giữa chừng, chạy lại từ đầu vẫn đúng vì điều kiện {{WHERE status IS NULL}} hoặc {{id > lastId}} không tạo bản ghi trùng. Không commit một lô khổng lồ “cho nhanh”; bloat và WAL sẽ quay lại cắn bạn.

### Bảng mức khoá của từng câu
| Câu | Mức khoá | Chặn gì |
|---|---|---|
| ADD COLUMN nullable | ACCESS EXCLUSIVE rất ngắn | hầu như không chặn vì chỉ đổi catalog |
| CREATE INDEX | SHARE | chặn INSERT/UPDATE/DELETE |
| CREATE INDEX CONCURRENTLY | SHARE UPDATE EXCLUSIVE | không chặn DML, chặn DDL khác |
| ADD CONSTRAINT CHECK NOT VALID | SHARE ROW EXCLUSIVE | chặn ghi, không chặn đọc |
| VALIDATE CONSTRAINT | SHARE UPDATE EXCLUSIVE | không chặn DML |
| SET NOT NULL | ACCESS EXCLUSIVE + scan | chặn tất cả nếu không có check |
| DROP COLUMN | ACCESS EXCLUSIVE ngắn | chặn ngắn, nhưng phải chắc không còn phụ thuộc |

### Lỗi hay gặp trên production
- **Migration transaction che mất lỗi**: nếu migration lỗi giữa chừng, Flyway đánh dấu failed; phải {{repair}} hoặc sửa thủ công trước khi chạy tiếp. Đừng bỏ qua.
- **CREATE INDEX CONCURRENTLY trong transaction**: lỗi ngay, nhưng nếu đã có index INVALID thì phải dọn trước khi tạo lại.
- **ADD COLUMN DEFAULT volatile**: default như {{random()}} hoặc {{now()}} có thể buộc PostgreSQL viết lại bảng. Dùng default hằng số hoặc nullable rồi backfill.
- **Backfill không theo dõi được**: job chạy 8 tiếng, không biết đang ở đâu. Chia lô và ghi checkpoint.
- **Contract quá sớm**: drop cột khi còn một báo cáo cũ đọc nó → lỗi runtime. Kiểm tra log truy vấn, pg_stat_statements, dependency của view, rồi mới drop.
- **Out-of-order**: hotfix có version nhỏ hơn version đã chạy; bật {{outOfOrder}} chỉ khi thật sự cần và hiểu rủi ro.

### Ví dụ đời thực
Một bảng {{orders}} 2,1 tỷ dòng, 380 GB. Đề bài: thêm {{status}} NOT NULL và index {{ (status, created_at) }}. Bản nháp đầu chạy {{ALTER TABLE ... SET NOT NULL}} và {{CREATE INDEX}} thường; migration bị kill sau 3 giờ vì deploy timeout, bảng bị khoá khiến API đơn hàng timeout hàng loạt. Đội chia thành 7 migration Flyway qua 3 lần deploy: thêm cột nullable, tạo index CONCURRENTLY (18 phút, p95 ghi tăng 8%), backfill 2.000 dòng/lô (42 phút, không downtime), thêm check NOT VALID + validate, set NOT NULL, deploy code đọc/ghi hai cột, sau 2 tuần drop cột cũ. Tổng thời gian migration 1 giờ 6 phút, không có phút downtime nào; index 24 GB, dung lượng tăng 6%.

### Trả lời mẫu khi phỏng vấn
“Tôi không bao giờ coi một câu ALTER lớn là migration an toàn. Tôi làm expand–contract: thêm cột nullable, tạo index CONCURRENTLY, backfill từng lô, rồi mới ràng buộc NOT NULL. Flyway mặc định bọc mỗi script trong transaction, nên với CREATE INDEX CONCURRENTLY tôi phải đặt executeInTransaction=false ở script config; nếu không sẽ lỗi ngay. Tôi chia backfill thành lô vài nghìn dòng, mỗi lô một transaction, có checkpoint để chạy lại. Sau khi deploy code đọc/ghi cả hai, tôi theo dõi pg_stat_statements và log để chắc không còn ai đọc cột cũ, rồi mới drop trong một migration riêng. Tôi cũng chuẩn bị đường lùi: nếu index lỗi, drop index INVALID rồi tạo lại; nếu backfill lỗi, sửa idempotent và chạy tiếp. Trước khi chạy thật, tôi thử migration trên bản sao production, đo thời gian từng bước và kiểm tra lock_timeout. Mục tiêu là mỗi bước giữ khoá ngắn và có thể dừng giữa chừng mà hệ thống vẫn sống.”

> Senior tip: hãy viết migration như viết code có review. Mỗi script chỉ làm một việc, có thể chạy lại, và có câu lệnh kiểm tra trước khi deploy. Một migration 2 tỷ dòng không sai cú pháp vẫn có thể là một sự cố downtime nếu nó giữ ACCESS EXCLUSIVE.`,

follow: [
  'Vì sao VALIDATE CONSTRAINT không chặn ghi, còn ADD CONSTRAINT CHECK NOT VALID lại chặn ghi?',
  'Khi nào nên dùng CREATE INDEX CONCURRENTLY, và làm sao biết index vừa tạo có hợp lệ?',
  'Bạn làm gì nếu migration Flyway thất bại giữa chừng và schema history bị đánh dấu failed?'
],
tags: ['Flyway', 'zero-downtime', 'migration', 'expand-contract', 'PostgreSQL', 'lock']
},
{
  id: 'sql-058',
  topic: 'sql',
  level: 'senior',
  q: 'Bảng event 2 tỷ dòng có payload JSONB. Query lọc theo payload->>\'tenant_id\' và payload->>\'sku\', sắp xếp theo created_at, LIMIT 20. GIN index có giúp gì không, khi nào nên dùng expression index B-tree, và làm sao biết index thật sự được dùng?',
  a: `**Tóm tắt:** GIN index trên JSONB nhanh cho containment ({{@>}}, {{?}}) và không sắp xếp được; với filter equality + ORDER BY + LIMIT, B-tree composite trên expression {{((payload->>'tenant_id'), (payload->>'sku'), created_at)}} thường thắng vì nó vừa lọc vừa trả row theo thứ tự, dừng sớm ở LIMIT. Expression index chỉ được dùng khi câu query viết đúng expression đó, cùng cast và collation. Luôn xác nhận bằng {{EXPLAIN (ANALYZE, BUFFERS)}}: thấy Index Scan hay Bitmap Scan, rows thực tế, và có sort hay không.

### JSONB và các loại index
JSONB lưu JSON ở dạng nhị phân đã phân tích, giữ key và giá trị nhưng không giữ khoảng trắng hay thứ tự key. Để tìm trong JSONB, PostgreSQL có hai họ index chính:
- **GIN** (generalized inverted index): tạo một entry cho mỗi key/giá trị bên trong JSON. Truy vấn containment {{payload @> ...}} kiểm tra: JSON bên trái có chứa mọi key/value của JSON bên phải không (ví dụ {{tenant_id}} và {{sku}}). {{jsonb_ops}} hỗ trợ cả key existence ({{?}}, {{?|}}, {{?&}}); {{jsonb_path_ops}} chỉ hỗ trợ {{@>}}, nhỏ hơn và nhanh hơn cho containment nhưng không trả lời được “key có tồn tại không”.
- **B-tree expression**: index trên một biểu thức scalar, ví dụ {{payload->>'tenant_id'}}. Nó giống index trên cột text: hỗ trợ equality, range, ORDER BY, LIMIT.

GIN không trả row theo thứ tự. Nếu filter chọn 200.000 row, GIN phải bitmap heap scan 200.000 row rồi sort để lấy 20 row mới nhất; B-tree composite có thể đi thẳng theo {{created_at DESC}} và dừng sau 20 row. Đó là lý do “GIN có index rồi” không đồng nghĩa với “query nhanh”.

### Expression index hoạt động thế nào
PostgreSQL chỉ dùng expression index khi biểu thức trong index **trùng khớp** biểu thức trong query, kể cả cast và collation. Nếu index là {{((payload->>'sku'))}} (text), query phải so sánh với text: {{payload->>'sku' = 's1'}}. Nếu query viết {{payload->'sku' = '"s1"'::jsonb}}, planner không dùng index text đó. Nếu index dùng {{lower(payload->>'sku')}}, query cũng phải viết {{lower(payload->>'sku')}}.

Index cũng phải là IMMUTABLE. {{payload->>'x'}} là immutable; {{now()}} thì không, nên không thể index trực tiếp. Collation mặc định của index là collation của biểu thức (thường lấy theo cột hoặc database); nếu query thêm {{COLLATE "C"}} mà index không có, index bị bỏ.

### Index đề xuất
~~~sql
-- equality trước, cột sắp xếp sau
CREATE INDEX CONCURRENTLY idx_event_tenant_sku_created
ON event (((payload->>'tenant_id')), ((payload->>'sku')), created_at DESC);
~~~
~~~sql
SELECT id, payload, created_at
FROM event
WHERE payload->>'tenant_id' = $1
  AND payload->>'sku' = $2
ORDER BY created_at DESC
LIMIT 20;
~~~
Với index trên, planner có thể dùng Index Scan: định vị cặp (tenant_id, sku), rồi đọc theo created_at giảm dần, dừng sau 20 row. Nếu một trong hai điều kiện là range (ví dụ {{payload->>'tenant_id' >= 't1'}}), thì phần ORDER BY sau range không còn được sắp xếp sẵn; khi đó cần cân nhắc index riêng hoặc chấp nhận sort. Thứ tự cột trong index: cột equality có selectivity cao đặt trước, nhưng nếu cả hai đều equality thì thứ tự không ảnh hưởng khả năng dùng; điều quan trọng là created_at nằm sau để phục vụ ORDER BY.

~~~java
// Truyền tham số đúng kiểu text để expression index được dùng; không nối chuỗi SQL.
String sql = """
    SELECT id, created_at FROM event
    WHERE payload->>'tenant_id' = ? AND payload->>'sku' = ?
    ORDER BY created_at DESC
    LIMIT 20
    """;
List<EventRow> rows = jdbc.query(sql, eventMapper, tenantId, sku);
~~~

### Khi nào GIN vẫn tốt
- Lọc “có chứa” với nhiều key linh hoạt: {{payload @> ...}} với JSON chứa tenant_id và sku.
- Không biết trước key nào sẽ lọc; GIN không cần tạo một index cho mỗi key.
- Filter chọn ít row và không cần ORDER BY theo created_at; bitmap scan + sort nhỏ là chấp nhận được.
- Cần key existence: {{payload ? 'tenant_id'}}.

Có thể tạo cả hai: GIN cho truy vấn linh hoạt, B-tree expression cho truy vấn nóng có ORDER BY. Nhưng mỗi index tốn dung lượng và làm ghi chậm hơn, nên đo trước khi thêm.

### Lỗi hay gặp trên production
- **Nhầm ->> và ->**: {{->>}} trả text, {{->}} trả jsonb. Index một bên không phục vụ bên kia.
- **Sai kiểu khi so sánh**: {{->>}} trả về text, nên {{payload->>'amount' > 100}} không so sánh số mà so sánh theo thứ tự text: chuỗi {{'9'}} lớn hơn {{'100'}}, tức kết quả sai nghiệp vụ. Muốn so sánh số phải cast rõ ràng — {{((payload->>'amount')::numeric > 100)}} — rồi tạo expression index đúng trên biểu thức đã cast đó (cast text sang numeric là immutable nên index được). Còn nếu so sánh theo thứ tự jsonb thì dùng toán tử {{->}}, ví dụ {{(payload->'amount') > '100'::jsonb}}.
- **Collation**: {{COLLATE}} khác index làm index vô dụng.
- **LIKE với wildcard đầu chuỗi**: {{payload->>'sku' LIKE '%abc%'}} không dùng B-tree; cần pg_trgm hoặc GIN trigram.
- **GIN cho ORDER BY**: không có; đừng kỳ vọng.
- **Index INVALID sau CREATE CONCURRENTLY lỗi**: kiểm tra {{pg_index.indisvalid}}.
- **Bloat GIN**: {{fastupdate}} để bật mặc định, pending list có thể làm index chậm; với ghi nhiều, cân nhắc {{fastupdate = off}} hoặc tune {{gin_pending_list_limit}}.
- **Index không được dùng vì thống kê cũ**: chạy {{ANALYZE event}} sau khi nạp dữ liệu lớn.

### Ví dụ đời thực
Bảng event 2 tỷ dòng, payload JSONB, có GIN {{jsonb_path_ops}} 90 GB. Query “event của tenant t1, sku s1, mới nhất” mất 3,5 giây vì GIN trả 1,8 triệu row rồi sort. Đội thêm B-tree composite trên expression (tenant_id, sku, created_at DESC), dung lượng 24 GB; query còn 12 ms, p95 API từ 4,1 giây xuống 180 ms. Ghi chậm khoảng 8% do thêm một index; đội giữ GIN cho các truy vấn analytics linh hoạt. Index build CONCURRENTLY mất 26 phút, không downtime.

### Trả lời mẫu khi phỏng vấn
“Tôi phân biệt hai loại index: GIN cho containment và key existence, B-tree expression cho equality, range và ORDER BY. Với filter tenant_id, sku cộng ORDER BY created_at LIMIT 20, tôi chọn B-tree composite trên ba expression, vì nó có thể dừng sau 20 row; GIN phải tìm tất cả row khớp rồi sort, nên chậm khi filter chọn nhiều row. Tôi viết expression trong index và query giống hệt nhau, cùng cast và collation, nếu không planner sẽ bỏ index. Sau khi tạo, tôi chạy EXPLAIN (ANALYZE, BUFFERS) để xác nhận Index Scan, số row thực tế và không có Sort. Tôi cũng kiểm tra index INVALID sau CREATE CONCURRENTLY và cân nhắc chi phí ghi, vì mỗi index thêm sẽ làm INSERT/UPDATE chậm hơn. Nếu GIN đã có, tôi vẫn đo xem B-tree có đáng thêm chi phí ghi không; nếu query đổi key liên tục, tôi giữ GIN và chấp nhận sort.”

> Senior tip: một index JSONB không phải “một index cho mọi query”. Hãy bắt đầu từ 3–5 query nóng nhất, viết đúng expression của chúng, rồi đo bằng EXPLAIN. Nếu query thay đổi key liên tục, GIN là lưới an toàn; nếu query ổn định, B-tree expression gần như luôn nhanh hơn cho ORDER BY + LIMIT.`,

follow: [
  'jsonb_ops và jsonb_path_ops khác nhau thế nào, và bạn chọn cái nào dựa trên query nào?',
  'Khi nào expression index trên payload->>\'key\' không dùng được dù đã tạo, và bạn kiểm tra bằng cách nào?',
  'Bạn đo tác động của một GIN index tới tốc độ ghi và dung lượng như thế nào trên production?'
],
tags: ['JSONB', 'GIN', 'expression index', 'PostgreSQL', 'index', 'EXPLAIN']
},
{
  id: 'sql-059',
  topic: 'sql',
  level: 'senior',
  q: 'Bạn cần một hàng đợi job trong PostgreSQL cho 5 worker, mỗi job chạy vài giây. Thiết kế SELECT ... FOR UPDATE SKIP LOCKED thế nào để không worker nào nhận trùng, job không mất khi worker crash, và khi nào không nên dùng database làm hàng đợi?',
  a: `**Tóm tắt:** Mỗi worker chạy một transaction READ COMMITTED, dùng {{SELECT ... FOR UPDATE SKIP LOCKED LIMIT n}} để chỉ nhận row chưa bị worker khác khoá; cập nhật trạng thái và lease trong cùng transaction rồi commit ngay. Job không mất nhờ lease (visibility timeout) + số lần thử + dead-letter: worker crash thì lease hết hạn, worker khác nhận lại. Database queue hợp khi vài trăm job/giây và cần transaction với dữ liệu nghiệp vụ; throughput rất cao hoặc cần replay thì dùng Kafka/SQS.

### SKIP LOCKED làm gì
{{FOR UPDATE}} khoá row được chọn cho tới khi transaction kết thúc. Nếu hai worker cùng chạy {{SELECT ... FOR UPDATE}} trên cùng row, worker thứ hai phải chờ. {{SKIP LOCKED}} thay vì chờ, nó bỏ qua row đang bị khoá và lấy row khác. Kết quả: N worker chạy song song, mỗi worker nhận một tập row rời nhau, không có “thundering herd” (một đám đông cùng thức dậy tranh nhau một tài nguyên). Đây là cách PostgreSQL biến một bảng thành hàng đợi đơn giản.

Hai điều kiện quan trọng: nên chạy ở mức READ COMMITTED (mỗi câu thấy snapshot mới nhất tại thời điểm bắt đầu câu), và câu SELECT phải có ORDER BY + LIMIT để chọn tập nhỏ. {{FOR UPDATE}} không dùng được với {{GROUP BY}}, {{DISTINCT}}, aggregate hoặc {{UNION}}, vì row trả về không còn ánh xạ 1-1 với row bảng; khi đó phải bọc trong subquery/CTE.

### Câu claim
~~~sql
WITH claimed AS (
    SELECT id
    FROM job
    WHERE status = 'PENDING'
      AND run_after <= now()
    ORDER BY priority, id
    LIMIT 5
    FOR UPDATE SKIP LOCKED
)
UPDATE job j
SET status = 'RUNNING',
    owner = $1,
    lease_until = now() + interval '30 seconds',
    attempts = attempts + 1
FROM claimed
WHERE j.id = claimed.id
RETURNING j.*;
~~~
Sau câu này, commit ngay để nhả row lock. Việc xử lý job diễn ra ngoài transaction; không giữ lock trong lúc gọi API hay tính toán. Khi xong, worker chạy {{UPDATE job SET status='DONE' WHERE id=? AND owner=?}}; điều kiện {{owner}} là fencing token, tránh worker cũ ghi đè sau khi lease đã hết và worker khác nhận lại.

### Lease và retry
Job có thể mất nếu worker crash sau khi nhận nhưng trước khi đánh dấu DONE. Cách phòng ngừa:
- {{lease_until}}: nếu quá hạn mà vẫn RUNNING, worker khác được phép nhận lại.
- {{attempts}}: tăng mỗi lần claim; khi vượt {{max_attempts}}, chuyển sang trạng thái DEAD (dead-letter queue).
- {{run_after}}: retry với backoff, ví dụ {{now() + interval '1 minute' * attempts}}.
- Xử lý phải idempotent: nếu worker crash sau khi đã gọi API đối tác nhưng trước khi ghi DONE, job sẽ chạy lại; side effect phải an toàn khi lặp (dùng idempotency key).

~~~sql
-- reclaim job bị bỏ rơi
UPDATE job
SET status = 'PENDING', owner = NULL
WHERE status = 'RUNNING'
  AND lease_until < now();
~~~
Nếu dùng {{DELETE ... RETURNING}} để claim (at-most-once), worker crash sau khi delete sẽ làm mất job vĩnh viễn. Chỉ dùng khi job có thể tính lại hoặc mất một lần là chấp nhận được. Với đa số hệ thống, at-least-once + idempotent là lựa chọn đúng.

### Java
~~~java
// Claim ngắn, commit ngay, xử lý ngoài transaction.
List<Job> jobs = jdbc.query("""
    WITH claimed AS (
        SELECT id FROM job
        WHERE status = 'PENDING' AND run_after <= now()
        ORDER BY priority, id
        LIMIT 5
        FOR UPDATE SKIP LOCKED
    )
    UPDATE job j
    SET status = 'RUNNING', owner = ?, lease_until = now() + interval '30 seconds'
    FROM claimed WHERE j.id = claimed.id
    RETURNING j.*
    """, jobMapper(), workerId);

for (Job job : jobs) {
    try {
        handler.handle(job);
        markDone(job);                  // WHERE id = ? AND owner = ?
    } catch (Exception e) {
        markFailed(job);                // để lease hết hạn hoặc retry có backoff
    }
}
~~~
{{workerId}} là UUID của process, không phải biến đếm; nhiều instance có thể chạy cùng lúc.

### Database queue hay Kafka?
| Tiêu chí | PostgreSQL SKIP LOCKED | Kafka / SQS |
|---|---|---|
| Transaction với dữ liệu nghiệp vụ | Mạnh, cùng DB | Cần outbox pattern |
| Throughput | Trăm đến vài nghìn job/s | Rất cao, hàng trăm nghìn msg/s |
| Replay | Khó, cần lưu message | Dễ, theo offset |
| Thứ tự | Theo ORDER BY, không toàn cục | Theo partition |
| Vận hành | Không thêm hệ thống | Thêm cluster/broker |
| Phù hợp | Job nền, outbox, retry, ít throughput | Luồng event lớn, analytics, nhiều consumer |

Đừng dùng bảng DB làm queue cho hàng triệu message/giây: mỗi lần UPDATE tạo dead tuple, index phình, autovacuum chạy liên tục. Khi đó dùng Kafka/SQS, hoặc ít nhất là bảng partition + archive.

### Lỗi hay gặp trên production
- **Giữ transaction quá lâu**: claim xong mà xử lý trong transaction sẽ khoá row 30 giây, worker khác không nhận được. Commit trước khi xử lý.
- **Không có lease**: worker crash làm job kẹt RUNNING mãi.
- **Không có fencing**: worker cũ “sống lại” sau lease và ghi DONE đè kết quả mới.
- **Retry không backoff**: job lỗi liên tục quay vòng, làm queue nóng.
- **Bảng queue bloat**: thêm index {{ (status, run_after, priority) }}, partition theo ngày, archive job DONE.
- **SKIP LOCKED ở REPEATABLE READ**: snapshot cố định có thể gây serialization error khi row bị transaction khác sửa; queue nên dùng READ COMMITTED.
- **now() và timezone**: dùng {{timestamptz}}; so sánh {{run_after}} với {{now()}} cùng timezone.
- **LISTEN/NOTIFY**: nếu worker chỉ poll mỗi 5 giây, job mới chờ tối đa 5 giây; có thể dùng NOTIFY để đánh thức, nhưng vẫn cần poll dự phòng.

### Ví dụ đời thực
Một hệ thống gửi email có 5 worker, 1,2 triệu job/ngày. Bản đầu dùng {{SELECT ... FOR UPDATE}} không SKIP LOCKED; 5 worker chờ nhau, p95 xử lý 8,2 giây, nhiều job trùng vì timeout. Đổi sang SKIP LOCKED + lease 30 giây + owner fencing: p95 còn 240 ms, không có job trùng trong 2 tuần. Một lần worker bị kill giữa job, job được worker khác nhận sau 31 giây và hoàn tất; phía đối tác nhận đúng một email vì idempotency key. Bảng job 50 triệu row được partition theo tháng; job DONE cũ được archive, index chỉ còn vài triệu row nóng.

### Trả lời mẫu khi phỏng vấn
“Tôi dùng SKIP LOCKED cho hàng đợi trong PostgreSQL khi job không quá dày. Mỗi worker chạy một transaction READ COMMITTED, claim 5 job bằng CTE có ORDER BY và LIMIT FOR UPDATE SKIP LOCKED, rồi commit ngay để nhả lock; xử lý diễn ra ngoài transaction. Để job không mất khi worker crash, tôi dùng lease_until và attempts: job quá hạn lease được worker khác nhận lại, vượt max_attempts thì vào dead-letter. Tôi luôn có fencing token owner khi ghi DONE để worker cũ không đè kết quả mới. Tôi theo dõi queue depth, oldest pending, lease expired và dead-letter. Tôi cũng theo dõi số job RUNNING quá lease; nếu queue tăng liên tục, tôi kiểm tra worker có chậm hay job có retry vô hạn không. Nếu throughput cần hàng trăm nghìn message/giây hoặc cần replay, tôi chuyển sang Kafka/SQS, vì bảng DB sẽ bloat và autovacuum không theo kịp.”

> Senior tip: hãy thiết kế hàng đợi như một state machine, không phải một câu SELECT. PENDING → RUNNING → DONE/DEAD, mỗi lần chuyển trạng thái có điều kiện và có người dọn dẹp. Lease và fencing quan trọng hơn SKIP LOCKED; thiếu chúng, queue sẽ mất job hoặc chạy trùng trong lần worker đầu tiên bị crash.`,

follow: [
  'Vì sao SKIP LOCKED chỉ an toàn ở READ COMMITTED, và điều gì xảy ra nếu dùng REPEATABLE READ?',
  'Bạn thiết kế dead-letter queue và retry backoff thế nào để job lỗi không làm nghẽn worker?',
  'Khi nào nên chuyển từ database queue sang Kafka, và outbox pattern giải quyết vấn đề gì?'
],
tags: ['SKIP LOCKED', 'queue', 'PostgreSQL', 'worker', 'lease', 'idempotent']
},
{
  id: 'sql-060',
  topic: 'sql',
  level: 'senior',
  q: 'Bạn nghi một API chậm do database. Hãy đọc pg_stat_statements để tìm những query tốn kém nhất: cột nào cần xem, vì sao xếp theo total_exec_time chứ không phải mean_exec_time, và làm sao phân biệt N+1 với một query chậm đơn lẻ?',
  a: `**Tóm tắt:** {{pg_stat_statements}} tổng hợp theo {{queryid}} — hash của câu query đã chuẩn hoá, literal được thay bằng {{$1}}. Tìm theo {{total_exec_time}} giảm dần để thấy tổng gánh nặng; {{mean_exec_time}} chỉ cho biết độ chậm trung bình. {{calls}} rất cao + {{rows}} thấp thường là N+1; {{temp_blks_read/written}} cao là sort/hash tràn đĩa; {{shared_blks_read}} cao là đọc I/O; {{wal_bytes}} cao là ghi nhiều. Cần {{shared_preload_libraries}} và {{CREATE EXTENSION}} trước khi dùng.

### Bật và giới hạn
PostgreSQL không ghi sẵn thống kê này; phải nạp thư viện lúc khởi động: {{shared_preload_libraries = 'pg_stat_statements'}}, sau đó restart (trên RDS là sửa parameter group rồi reboot). Trong database, chạy {{CREATE EXTENSION pg_stat_statements;}}. Mặc định chỉ theo dõi câu top-level; {{pg_stat_statements.track = 'all'}} để thấy cả câu bên trong function. {{pg_stat_statements.max}} giới hạn số câu được theo dõi; nếu quá nhỏ, câu ít gặp bị đẩy ra. {{track_utility}} quyết định có theo dõi câu tiện ích như SET không.

### Những cột cần xem
- {{queryid}}: định danh câu query đã chuẩn hoá. Cùng một queryid có thể có nhiều plan khác nhau tuỳ giá trị tham số.
- {{query}}: text đã chuẩn hoá, literal thành {{$1}}; bị cắt ngắn theo {{track_activity_query_size}}.
- {{calls}}: số lần thực thi.
- {{total_exec_time}}: tổng thời gian thực thi (PG 13+; PG 12 trở về trước là {{total_time}}).
- {{mean_exec_time}}: trung bình (PG 13+; trước đó là {{mean_time}}).
- {{rows}}: tổng số row trả về; chia cho {{calls}} để biết mỗi lần trả bao nhiêu row.
- {{shared_blks_hit}}, {{shared_blks_read}}, {{shared_blks_dirtied}}, {{shared_blks_written}}: block đọc từ cache, đọc từ đĩa, bẩn, ghi.
- {{temp_blks_read}}, {{temp_blks_written}}: block tạm do sort/hash tràn đĩa.
- {{wal_bytes}}: lượng WAL sinh ra; hữu ích khi nghi ghi nhiều hoặc bloat.
- {{jit_*}}: thống kê JIT nếu bật.

### Câu truy vấn top
~~~sql
SELECT queryid,
       left(query, 120) AS query,
       calls,
       round(total_exec_time::numeric, 1) AS total_ms,
       round(mean_exec_time::numeric, 2) AS mean_ms,
       round(100 * total_exec_time / sum(total_exec_time) OVER ()::numeric, 1) AS pct,
       rows,
       round(rows::numeric / nullif(calls, 0), 1) AS rows_per_call,
       shared_blks_hit,
       shared_blks_read,
       temp_blks_read,
       temp_blks_written,
       wal_bytes
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 10;
~~~
Nếu nghi một query cụ thể chậm nhưng ít gọi, xem thêm theo {{mean_exec_time}} với điều kiện {{calls > 100}} để tránh nhiễu.

~~~java
// Đọc top query theo tổng thời gian để đưa vào dashboard giám sát.
List<QueryStat> top = jdbc.query("""
    SELECT left(query, 120) AS query, calls,
           total_exec_time, mean_exec_time, rows
    FROM pg_stat_statements
    ORDER BY total_exec_time DESC
    LIMIT 20
    """, queryStatMapper);
~~~

### Vì sao xếp theo total_exec_time
Giả sử query A mất 2 ms, gọi 1 triệu lần: tổng 2.000 giây. Query B mất 800 ms, gọi 10 lần: tổng 8 giây. Nếu chỉ nhìn mean, B có vẻ “tệ hơn” (800 ms so với 2 ms), nhưng A mới là thứ đang ăn CPU database và làm API chậm. {{total_exec_time}} trả lời câu hỏi “query nào đang tiêu tốn tài nguyên nhất”; {{mean_exec_time}} trả lời “một lần chạy có chậm không”. Cả hai đều cần, nhưng ưu tiên sửa theo tổng trước.

### Phân biệt N+1 với query chậm đơn lẻ
- **N+1**: {{calls}} rất lớn (hàng chục nghìn đến hàng triệu), {{mean_exec_time}} nhỏ (1–5 ms), {{rows_per_call}} thường 1–2. Mẫu query lặp lại như {{SELECT ... WHERE id = $1}}. Đây là dấu hiệu ORM load từng bản con thay vì join.
- **Query chậm đơn lẻ**: {{calls}} thấp, {{mean_exec_time}} cao (hàng trăm ms đến giây), {{total_exec_time}} lớn. Thường thiếu index, filter sai, hoặc plan xấu.
- **Query vừa chậm vừa nhiều**: cần tối ưu cả hai; sửa index trước, rồi giảm số lần gọi.

Cách xác nhận N+1: bật log SQL của Hibernate (hoặc p6spy), đếm số câu cùng queryid trong một request. Nếu một request sinh 200 câu {{SELECT ... WHERE id = ?}}, đó là N+1. Sửa bằng join fetch, {{@EntityGraph}}, hoặc batch size; sau đó {{calls}} phải giảm mạnh.

### Các dấu hiệu khác
- {{temp_blks_read/written}} > 0: sort/hash không đủ work_mem; tăng work_mem cho session báo cáo hoặc thêm index phù hợp.
- {{shared_blks_read}} cao, {{shared_blks_hit}} thấp: cache chưa đủ hoặc query quét nhiều; xem EXPLAIN.
- {{wal_bytes}} cao: nhiều INSERT/UPDATE; kiểm tra index thừa, bloat, hoặc batch quá lớn.
- {{jit_*}}: JIT compile có thể tốn thời gian với query ngắn; trong OLTP có thể đặt {{SET jit = off}} cho session, nhưng đo trước.
- {{rows}} lớn mà API chỉ cần vài row: thiếu LIMIT hoặc filter.

### Lỗi hay gặp
- **Reset quá thường xuyên**: {{pg_stat_statements_reset()}} xoá toàn bộ lịch sử; nếu reset mỗi giờ, bạn mất bức tranh dài hạn. Hãy chụp snapshot vào bảng riêng nếu cần so sánh.
- **Chỉ nhìn mean**: bỏ sót query được gọi rất nhiều lần.
- **Query text bị cắt**: literal đã chuẩn hoá, nhưng câu dài có thể bị cắt; dùng {{queryid}} để đối chiếu với log.
- **Plan generic vs custom**: prepared statement có thể dùng plan generic cho tham số khác; thống kê trung bình trên nhiều lần chạy không cho biết plan nào xấu. Dùng {{auto_explain}} hoặc EXPLAIN với giá trị thật.
- **Không thấy query đang chạy**: pg_stat_statements chỉ ghi câu đã hoàn tất; query đang chạy nằm ở {{pg_stat_activity}}.
- **Không phân biệt user/service**: thống kê gộp toàn database; nếu nhiều service dùng chung, cần tách theo user hoặc dùng nhiều database.

### Ví dụ đời thực
API p95 3,8 giây. {{pg_stat_statements}} cho thấy query {{SELECT * FROM "Order" WHERE customer_id = $1}} có 420.000 calls, mean 2,8 ms, total 1.176 giây, chiếm 38% thời gian DB — dấu hiệu N+1 trong service đơn hàng. Đội thay vì load từng order rồi query từng dòng, dùng một câu join hoặc {{@EntityGraph}}; số call giảm còn 18 cho cùng request, p95 còn 220 ms, CPU DB giảm 40%. Một báo cáo khác chỉ có 1 call nhưng mean 40 giây; thiếu index trên {{created_at}}, thêm index CONCURRENTLY đưa về 1,2 giây.

### Trả lời mẫu khi phỏng vấn
“Tôi bật pg_stat_statements bằng shared_preload_libraries rồi restart, sau đó tạo extension. Tôi xếp theo total_exec_time giảm dần vì nó cho biết query nào đang ăn tài nguyên tổng thể, không chỉ chậm một lần. Tôi xem calls, mean, rows_per_call, temp_blks và shared_blks_read. Nếu calls rất cao và rows_per_call bằng 1–2, tôi nghi N+1 và kiểm tra log SQL để đếm số câu trong một request. Nếu calls thấp mà mean cao, tôi xem EXPLAIN để tìm thiếu index hoặc filter sai. Tôi cũng chụp snapshot định kỳ thay vì reset liên tục, và dùng auto_explain khi cần plan thật với tham số thật. Tôi đối chiếu với log và pg_stat_activity, vì thống kê chỉ ghi câu đã hoàn tất; query đang chạy phải xem trực tiếp. Sau khi sửa, tôi đo lại cùng bộ metric để chắc tổng thời gian giảm, không chỉ mean. Tôi lưu snapshot vào bảng riêng để so sánh giữa các lần deploy và không mất lịch sử khi reset.”

> Senior tip: hãy coi pg_stat_statements là “hóa đơn tài nguyên” của database. Đừng tối ưu câu có mean cao nhất; hãy tối ưu câu có tổng lớn nhất trước, vì đó là thứ đang lấy CPU, I/O và làm API chậm. Sau mỗi lần sửa, chụp lại snapshot để so sánh.`,

follow: [
  'Vì sao queryid giống nhau nhưng mean_exec_time có thể thay đổi theo tham số, và bạn xử lý thế nào?',
  'auto_explain khác pg_stat_statements thế nào, và khi nào nên bật auto_explain trên production?',
  'Bạn làm gì nếu pg_stat_statements không thấy một query đang chạy chậm, dù API vẫn timeout?'
],
tags: ['pg_stat_statements', 'performance', 'N+1', 'PostgreSQL', 'EXPLAIN', 'monitoring']
},
{
  id: 'sql-061',
  topic: 'sql',
  level: 'senior',
  q: 'Bảng events(user_id, event_name, event_ts, properties JSONB): tính khoảng cách giữa \'view_product\' và \'add_to_cart\' liên tiếp của cùng user, gom session cách nhau tối đa 30 phút. Viết query bằng LAG, FIRST_VALUE và frame clause, và giải thích RANGE vs ROWS khi event_ts trùng giá trị.',
  a: `**Tóm tắt:** Dùng {{LAG(event_ts) OVER (PARTITION BY user_id ORDER BY event_ts)}} lấy timestamp sự kiện trước, trừ ra {{interval}} là thời gian chờ giữa hai sự kiện liên tiếp. Session hóa: tính gap = {{event_ts - LAG(event_ts) OVER (...)}}, nếu gap > 30 phút thì bắt đầu session mới; gán {{session_id}} bằng running count {{SUM(CASE WHEN gap > INTERVAL '30 minutes' THEN 1 ELSE 0 END) OVER (PARTITION BY user_id ORDER BY event_ts ROWS UNBOUNDED PRECEDING)}}. Funnel chuyển đổi: trong mỗi (user_id, session_id), dùng {{FIRST_VALUE(CASE WHEN event_name = 'add_to_cart' THEN 1 ELSE 0 END) OVER (PARTITION BY user_id, session_id ORDER BY event_ts ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING)}} để đánh dấu session có add_to_cart. {{ROWS}} frame an toàn khi timestamp trùng vì tính theo vị trí dòng vật lý; {{RANGE}} gom peer rows (cùng giá trị ORDER BY) nên FIRST_VALUE có thể trả giá trị từ dòng peer chứ không phải dòng đầu tiên thực sự.

### Hiểu nhanh
Hãy tưởng tượng bạn xem lại camera ghi hành vi khách trong siêu thị. **LAG** giống việc bạn quay ngược băng 1 giây để xem khách làm gì ngay trước khi đặt hàng vào giỏ. **Session hóa** giống việc chia video thành các đoạn: nếu khách đi ra khỏi cửa > 30 phút thì quay lại là một "lượt thăm" mới. **Funnel** giống việc đếm: trong mỗi lượt thăm, khách có "vò sản phẩm → đặt giỏ → thanh toán" hay không. **Frame clause** quyết định "cửa sổ nhìn" bao xa: ROWS nhìn theo số dòng vật lý (dòng 1, 2, 3...), RANGE nhìn theo giá trị thời gian (tất cả dòng cùng timestamp).

### Thuật ngữ
- **Event stream**: luồng sự kiện theo thời gian (event_ts), mỗi dòng là một hành động user.
- **Sessionization**: gom các sự kiện gần nhau theo thời gian thành một session (phiên).
- **Gap-and-islands**: kỹ thuật tìm "đảo" (session) bằng cách detect "khoảng trống" (gap > 30 phút).
- **FIRST_VALUE / LAST_VALUE**: window function lấy giá trị đầu/cuối trong frame.
- **Frame clause**: {{ROWS BETWEEN ...}} hoặc {{RANGE BETWEEN ...}} xác định tập dòng window function được phép "nhìn thấy".
- **Peer rows**: các dòng có cùng giá trị ORDER BY (cùng event_ts).

### Cơ chế từng bước
1. **Partition theo user_id, sort theo event_ts**: mỗi user có luồng sự kiện riêng, thứ tự thời gian quan trọng.
2. **LAG(event_ts)**: với mỗi sự kiện, lấy timestamp của sự kiện ngay trước nó trong cùng user.
3. **Tính gap = event_ts - prev_ts**: nếu gap > 30 phút ⇒ đây là sự kiện đầu của session mới.
4. **Running SUM của flag gap > 30p**: {{SUM(CASE WHEN gap > '30 min' THEN 1 ELSE 0 END) OVER (PARTITION BY user_id ORDER BY event_ts ROWS UNBOUNDED PRECEDING)}}. Mỗi lần gặp gap lớn, sum tăng 1 ⇒ session_id tăng.
5. **Funnel**: trong mỗi (user_id, session_id), dùng FIRST_VALUE trên cột flag {{CASE WHEN event_name = 'add_to_cart' THEN 1 ELSE 0 END}} với frame {{ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING}} (toàn bộ partition). Nếu session có add_to_cart, FIRST_VALUE = 1 cho mọi dòng trong session.
6. **Aggregate cuối**: GROUP BY user_id, session_id, lấy MIN(event_ts) AS session_start, COUNT(*) AS event_count, MAX(has_add_to_cart) AS converted.

### SQL mẫu
~~~sql
WITH lagged AS (
    SELECT
        e.user_id,
        e.event_name,
        e.event_ts,
        LAG(e.event_ts) OVER (PARTITION BY e.user_id ORDER BY e.event_ts) AS prev_ts
    FROM events e
),
gapped AS (
    SELECT
        l.*,
        l.event_ts - l.prev_ts AS gap,
        CASE WHEN l.prev_ts IS NULL OR l.event_ts - l.prev_ts > INTERVAL '30 minutes' THEN 1 ELSE 0 END AS new_session_flag
    FROM lagged l
),
sessionized AS (
    SELECT
        g.*,
        SUM(g.new_session_flag) OVER (PARTITION BY g.user_id ORDER BY g.event_ts ROWS UNBOUNDED PRECEDING) AS session_id
    FROM gapped g
),
funneled AS (
    SELECT
        s.*,
        FIRST_VALUE(CASE WHEN s.event_name = 'add_to_cart' THEN 1 ELSE 0 END) OVER (
            PARTITION BY s.user_id, s.session_id
            ORDER BY s.event_ts
            ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING
        ) AS has_add_to_cart
    FROM sessionized s
)
SELECT
    f.user_id,
    f.session_id,
    MIN(f.event_ts) AS session_start,
    MAX(f.event_ts) AS session_end,
    COUNT(*) AS event_count,
    MAX(f.has_add_to_cart) AS converted_to_cart
FROM funneled f
GROUP BY f.user_id, f.session_id
ORDER BY f.user_id, f.session_id;
~~~

### ROWS vs RANGE – tại sao quan trọng với FIRST_VALUE
- {{ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING}}: frame bao gồm **tất cả dòng vật lý** trong partition, từ dòng đầu đến dòng cuối. FIRST_VALUE trả giá trị của **dòng đầu tiên vật lý** (theo ORDER BY).
- {{RANGE BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING}}: frame bao gồm tất cả **peer rows** (dòng có cùng giá trị ORDER BY). Nếu 3 sự kiện cùng {{event_ts = '2026-03-15 10:00:00'}}, cả 3 là peer. FIRST_VALUE với RANGE sẽ thấy cả 3 dòng peer cùng lúc ⇒ kết quả phụ thuộc implementation, không đảm bảo là dòng đầu tiên theo ý nghĩa nghiệp vụ.
- **Khi event_ts có độ phân giải giây/ms**, trùng timestamp hiếm nhưng có thể xảy ra (batch import, đồng hồ hệ thống). Luôn dùng ROWS khi cần xác định chắc chắn "dòng đầu/cuối".

### Hiệu năng & index
- Index composite: {{(user_id, event_ts)}}. Window function cần sort theo (user_id, event_ts); index này cho phép index scan tránh sort.
- Với bảng lớn (hàng trăm triệu events), cân nhắc partition theo thời gian (ngày/tháng) + index local.

### Lỗi hay gặp
1. **Dùng RANGE cho FIRST_VALUE/LAST_VALUE khi timestamp có thể trùng**. Triệu chứng: kết quả funnel không ổn định, đôi khi chuyển đổi ra 0 dù session có add_to_cart. Cách tránh: luôn ghi rõ {{ROWS}}.
2. **Quên xử lý NULL ở dòng đầu mỗi user**. Với dòng đầu, {{prev_ts = NULL}} nên {{gap = NULL}}; so sánh {{NULL > INTERVAL '30 minutes'}} cho {{UNKNOWN}}, và {{CASE WHEN UNKNOWN THEN 1 ELSE 0 END}} rơi vào nhánh ELSE bằng 0. Khi đó {{session_id}} của session đầu tiên là 0 thay vì 1 — không sai về mặt gom nhóm, nhưng dễ gây hiểu nhầm khi ghép với bảng khác (id 0 trông như "chưa gán"). Cách tránh: viết rõ {{CASE WHEN prev_ts IS NULL OR gap > INTERVAL '30 minutes' THEN 1 ELSE 0 END}}.
3. **Session gap threshold hard-code**. Triệu chứng: đổi quy tắc từ 30p sang 15p phải sửa code SQL. Cách tránh: dùng parameter hoặc config table.
4. **FIRST_VALUE không có frame clause**. Triệu chứng: frame mặc định là {{RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW}} ⇒ FIRST_VALUE chỉ nhìn từ đầu đến dòng hiện tại, không thấy add_to_cart ở dòng sau. Cách tránh: luôn ghi frame toàn partition.

### Ví dụ đời thực
Triệu chứng: hệ thống e-commerce (PostgreSQL 15, bảng {{events}} 2,4 tỷ dòng mỗi tháng) dùng query funnel để báo cáo chuyển đổi "view → add_to_cart → purchase" theo session 30 phút. Sau khi thêm tính năng "quick view" (popup xem chi tiết không load trang mới), team data thấy tỷ lệ add_to_cart báo cáo dao động 12–18% giữa các lần chạy dù business metric thực tế không đổi. Điều tra: query funnel dùng {{FIRST_VALUE(...) OVER (PARTITION BY user_id, session_id ORDER BY event_ts RANGE BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING)}}. Client gửi event theo batch nên {{view_product}} và {{add_to_cart}} có thể cùng một {{event_ts}}; với RANGE, các dòng cùng timestamp là peer rows, và FIRST_VALUE có thể trả về dòng {{view_product}} (flag = 0) hoặc {{add_to_cart}} (flag = 1) tuỳ thứ tự vật lý ⇒ kết quả không xác định. Nguyên nhân gốc: dùng RANGE cho FIRST_VALUE khi timestamp có thể trùng. Cách xử lý: đổi sang {{ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING}}, thêm {{event_seq}} (sequence number client) vào ORDER BY để tie-break. Kết quả: tỷ lệ funnel ổn định ở 18%, query p95 không đổi.

### Trả lời mẫu khi phỏng vấn
"Để phân tích funnel theo session, tôi dùng LAG lấy timestamp sự kiện trước, tính gap, nếu gap > 30 phút thì đánh dấu session mới bằng running SUM. Trong mỗi session, tôi dùng FIRST_VALUE trên cột flag 'có add_to_cart không' với frame ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING để biết session đó có chuyển đổi không. Tôi chọn ROWS thay vì RANGE vì RANGE gom peer rows (cùng timestamp), khiến FIRST_VALUE không xác định khi có sự kiện cùng giây – một bug thực tế tôi từng gặp khi client gửi batch event. Về hiệu năng, index (user_id, event_ts) là bắt buộc để tránh sort lớn."

> Senior tip:
Khi phỏng vấn, hãy vẽ sơ đồ: "Event A (10:00) → Event B (10:05) → Gap 40p → Event C (10:45)". Giải thích: "LAG cho gap, SUM flag cho session_id, FIRST_VALUE cho funnel". Nêu rõ: "Tôi luôn dùng ROWS frame, không bao giờ RANGE cho FIRST_VALUE/LAST_VALUE, vì timestamp trùng là bug yên lặng". Đó là dấu hiệu bạn đã debug production thực sự.

`,
  follow: [
    'Tại sao dùng ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING thay vì RANGE cho FIRST_VALUE funnel?',
    'Làm thế nào để tính "thời gian trung bình từ view đến purchase" chỉ trên các session đã purchase?'
  ],
  tags: ['window function', 'LAG', 'FIRST_VALUE', 'sessionization', 'funnel', 'frame clause', 'ROWS vs RANGE']
},
{
  id: 'sql-062',
  topic: 'sql',
  level: 'senior',
  q: 'Trong PostgreSQL, CTE ({{WITH}}) từng là rào cản tối ưu thế nào, khi nào tốt hơn subquery và khi nào tệ hơn? Viết recursive CTE tìm mọi đường từ A đến B trong đồ thị có hướng, phòng vòng lặp bằng mảng path.',
  a: `**Tóm tắt:** Trong PostgreSQL, CTE (WITH) là một câu SELECT con có tên. Từ phiên bản 12, nếu CTE không đệ quy, không có side-effect và chỉ được tham chiếu **một lần**, planner **inline** nó vào truy vấn ngoài; ngược lại nó được **materialize** (chạy thành bảng tạm riêng). "Optimization fence" (rào cản tối ưu) là chuyện của PostgreSQL 11 trở về trước: khi đó mọi CTE đều materialize, predicate từ truy vấn cha không thể đẩy vào trong. Recursive CTE thì luôn materialize. Với đồ thị có hướng, dùng recursive CTE cộng mảng {{path}} để loại vòng lặp.

### CTE thực chất là gì
Hãy hình dung CTE như một "biến tạm" trong SQL: bạn đặt tên cho một câu SELECT rồi dùng lại tên đó ở câu chính. Nó giúp câu lệnh dài chia thành các bước có tên, dễ đọc và dễ kiểm thử. Ví dụ:

~~~sql
WITH active_users AS (
    SELECT id FROM users WHERE deleted_at IS NULL
)
SELECT count(*) FROM active_users WHERE created_at > '2026-01-01';
~~~

Điểm quan trọng: CTE không phải là biến được tính sẵn như biến trong lập trình. Việc nó được tính một lần rồi dùng lại hay được "trộn" vào truy vấn cha là do planner quyết định — và đó là lý do có khái niệm fence.

### Materialize và inline là gì
- **Materialize** (chất liệu hoá): PostgreSQL chạy CTE thành một bảng tạm riêng, ghi kết quả ra, rồi truy vấn cha đọc từ bảng tạm đó. Ưu điểm: tính một lần dùng nhiều lần; nhược điểm: planner không thấy bên trong nên không tối ưu xuyên qua được.
- **Inline** (nội tuyến): planner thay tham chiếu CTE bằng chính câu SELECT con, rồi tối ưu cả cây. Ưu điểm: predicate và join được đẩy xuống, chỉ đọc đúng phần cần; nhược điểm: nếu CTE được dùng nhiều lần thì câu con bị chạy lặp lại.

### Khi nào PostgreSQL 12+ inline
Một CTE được inline khi **cả ba** điều kiện sau đúng:
1. Không phải CTE đệ quy (không {{WITH RECURSIVE}}).
2. Không có side-effect: không gọi hàm {{VOLATILE}} (ví dụ {{random()}}, {{nextval()}}), không có {{INSERT/UPDATE/DELETE}} trong data-modifying CTE.
3. Được tham chiếu **đúng một lần**.

Nếu CTE được tham chiếu từ hai chỗ trở lên, PostgreSQL materialize để không phải chạy lại. Bạn có thể ghi đè bằng từ khoá {{MATERIALIZED}} (ép materialize) hoặc {{NOT MATERIALIZED}} (ép inline):

~~~sql
WITH exp AS MATERIALIZED (
    SELECT * FROM orders WHERE total > 1000
)
SELECT * FROM exp;
~~~

Lưu ý: các mệnh đề như {{DISTINCT}}, {{GROUP BY}}, {{LIMIT}} hay window function **không** tự động chặn inline; quy tắc thật là ba điều kiện ở trên. Khi nghi ngờ, hãy đọc {{EXPLAIN (ANALYZE, BUFFERS)}} để biết CTE có bị scan nhiều lần hay không.

### Khi nào CTE tốt, khi nào tệ hơn subquery
- **CTE tốt hơn**: khi bạn cần chia bài toán lớn thành các bước có tên (báo cáo nhiều tầng), khi CTE được dùng lại nhiều lần (materialize một lần), hoặc khi cần đệ quy.
- **CTE tệ hơn**: khi CTE trả về rất nhiều dòng nhưng truy vấn cha chỉ cần vài dòng, và planner không đẩy được filter xuống vì đã materialize. Khi đó nó quét toàn bộ kết quả trung gian rồi mới lọc.
- **Subquery trong FROM (derived table)**: thường được planner "pull up" (gộp) vào truy vấn ngoài nếu không có {{LIMIT}}/{{OFFSET}}, {{DISTINCT}}, {{GROUP BY}}, aggregate hay window function. Nếu có các mệnh đề đó, nó cũng bị materialize như một bước trung gian.

Vì vậy lựa chọn thực dụng: viết CTE cho dễ đọc trước, đọc {{EXPLAIN}}; nếu thấy một nhánh quét thừa, thử {{NOT MATERIALIZED}} hoặc chuyển sang subquery có predicate đẩy xuống.

### Recursive CTE duyệt đồ thị có hướng
Bảng cạnh: {{edges(from_node, to_node)}}. Mục tiêu: liệt kê mọi đường đi từ {{A}} đến {{B}}, không lặp vô hạn trong đồ thị có vòng.

~~~sql
WITH RECURSIVE paths AS (
    -- neo (anchor): bắt đầu từ A, đường đi hiện có [A]
    SELECT ARRAY['A']::text[] AS path,
           'A'::text AS node
  UNION ALL
    -- đệ quy: nối thêm một cạnh, loại nếu node đã có trong path
    SELECT p.path || e.to_node,
           e.to_node
    FROM paths p
    JOIN edges e ON e.from_node = p.node
    WHERE NOT (e.to_node = ANY (p.path))
      AND array_length(p.path, 1) < 10   -- chặn đường quá dài
)
SELECT path
FROM paths
WHERE node = 'B';
~~~

Cách đọc:
- {{ARRAY['A']}} là mảng khởi tạo chứa node xuất phát.
- {{p.path || e.to_node}} nối thêm node mới vào cuối mảng.
- {{NOT (e.to_node = ANY (p.path))}} kiểm tra node đích đã xuất hiện trong đường đi chưa; nếu có thì bỏ qua để không tạo vòng.
- {{array_length(p.path, 1) < 10}} là chốt an toàn thứ hai, tránh đệ quy vô hạn nếu đồ thị có lỗi dữ liệu hoặc quá sâu.

Điểm yếu: recursive CTE kiểu này duyệt **mọi** đường đi, nên với đồ thị nhiều cạnh nó có thể bùng nổ theo hàm mũ. Nếu chỉ cần đường đi ngắn nhất, thêm cột {{depth}} rồi {{ORDER BY depth}} {{LIMIT 1}}, hoặc dùng BFS/Dijkstra ở tầng ứng dụng, hoặc một graph database.

### Ví dụ đời thực
Một hệ thống quản lý cấu hình có bảng {{service_dep(service_id, depends_on)}} 40.000 cạnh, dùng để trả lời "nếu restart service X thì những service nào bị ảnh hưởng". Câu đầu viết bằng recursive CTE nhưng thiếu điều kiện {{NOT (e.to_node = ANY (p.path))}}; khi đồ thị có một chu trình {{A → B → A}}, query chạy 3 phút, chiếm 90% CPU database và trả về hàng triệu dòng trùng. Sau khi thêm mảng path và giới hạn độ sâu 10, query còn 180 ms, kết quả khớp với sơ đồ phụ thuộc. Bài học: recursive CTE bắt buộc phải có cơ chế chống lặp khi đồ thị không phải cây.

### Trả lời mẫu khi phỏng vấn
"CTE là câu SELECT con có tên. Từ PostgreSQL 12, planner inline CTE nếu nó không đệ quy, không có side-effect và chỉ được tham chiếu một lần; nếu tham chiếu nhiều lần thì materialize để không chạy lại. Vì vậy optimization fence — việc predicate không đẩy được vào trong — là đặc tính của bản 11 trở về trước, khi mọi CTE đều materialize. Tôi viết CTE để chia nhỏ và đặt tên cho các bước, nhưng luôn kiểm tra EXPLAIN: nếu planner materialize một CTE lớn rồi mới lọc, tôi thử NOT MATERIALIZED hoặc chuyển sang subquery để đẩy predicate xuống. Với đồ thị có hướng, tôi dùng recursive CTE với mảng path để loại vòng lặp, thêm giới hạn độ sâu, và nhớ rằng nó duyệt mọi đường đi nên có thể bùng nổ; nếu cần đường ngắn nhất thì dùng BFS hoặc graph database."

> Senior tip: đừng nhớ "CTE luôn materialize" như một chân lý. Hãy nhớ điều kiện inline của PostgreSQL 12+ và luôn xác nhận bằng EXPLAIN; một chữ MATERIALIZED hay NOT MATERIALIZED đúng chỗ có thể đổi thời gian chạy từ vài giây xuống vài chục ms.`,
  follow: [
    'PostgreSQL 12+ inline CTE khi nào, và làm sao để ép buộc materialize (hint)?',
    'Recursive CTE tìm "đường đi ngắn nhất" (shortest path) giữa hai node: tại sao CTE đệ quy thông thường không tối ưu, và giải pháp thực tế là gì?'
  ],
  tags: ['CTE', 'WITH', 'optimization fence', 'materialize', 'recursive CTE', 'graph traversal', 'cycle detection']
},
{
  id: 'sql-063',
  topic: 'sql',
  level: 'lead',
  q: 'Hệ thống tài chính cập nhật số dư nhiều tài khoản trong một transaction. Giải thích deadlock xảy ra ra sao (wait-for graph), và triển khai 3 lớp phòng thủ: (1) DB: khóa hàng theo thứ tự cố định (ORDER BY id) + SELECT FOR UPDATE SKIP LOCKED/NOWAIT, (2) Application: retry với exponential backoff + jitter, (3) Schema: advisory lock cho logic nghiệp vụ phức tạp. Code Java minh hoạ retry pattern.',
  a: `**Tóm tắt:** Deadlock là tình huống hai (hoặc nhiều) transaction mỗi bên giữ một khóa mà bên kia cần, tạo thành một vòng chờ (wait-for cycle). PostgreSQL phát hiện vòng này và hủy một transaction làm victim với lỗi {{40P01}} (deadlock_detected); ứng dụng phải retry. Phòng thủ gồm ba lớp: (1) database — luôn lấy khóa theo cùng một thứ tự, dùng {{NOWAIT}}/{{SKIP LOCKED}} khi hợp lý; (2) ứng dụng — retry có backoff cộng jitter, đặt **ngoài** transaction; (3) nghiệp vụ — advisory lock cho các bất biến phức tạp không biểu diễn được bằng unique constraint.

### Deadlock và wait-for graph
Hãy tưởng tượng hai người cùng đi qua một hành lang hẹp, mỗi người đứng ở một đầu và không chịu lùi. Transaction A giữ khóa hàng 1, chờ khóa hàng 2; transaction B giữ khóa hàng 2, chờ khóa hàng 1. Không ai nhả, không ai đi tiếp được. Vẽ thành đồ thị chờ (wait-for graph), mỗi mũi tên là "đang chờ ai", ta có một chu trình: A → B → A. Đó chính là deadlock.

~~~text
T1: giữ lock(A), muốn lock(B)
T2: giữ lock(B), muốn lock(A)
Wait-for: T1 → T2 → T1  (vòng kín)
~~~

### PostgreSQL phát hiện thế nào
PostgreSQL không chờ vô hạn. Mỗi khi một transaction phải chờ khóa quá {{deadlock_timeout}} (mặc định 1 giây), nó chạy bộ phát hiện deadlock: kiểm tra đồ thị chờ; nếu có chu trình, chọn một transaction làm victim và hủy nó. Victim nhận {{ERROR: deadlock detected}}, SQLSTATE {{40P01}}. Transaction bị hủy được rollback toàn bộ, mọi khóa của nó được nhả, nhờ đó vòng chờ bị phá vỡ và transaction còn lại chạy tiếp.

Lưu ý: victim thường là transaction vừa gửi yêu cầu khóa làm khép kín chu trình, không có gì đảm bảo đó là transaction "ít việc hơn". Vì vậy đừng dựa vào việc "transaction của tôi nhỏ nên không bị hủy".

### Lớp 1 — database: thứ tự khóa nhất quán
Cách rẻ nhất để không tạo vòng là **không bao giờ** lấy nhiều khóa theo thứ tự khác nhau. Nếu mọi transaction đều khóa theo {{ORDER BY id}} (hoặc theo một thứ tự toàn cục cố định), vòng chờ không thể hình thành.

~~~sql
-- Luôn sắp xếp theo id trước khi khóa
SELECT id, qty FROM stock
WHERE sku = ANY (ARRAY['A','B','C'])
ORDER BY id
FOR UPDATE;
~~~

Hai biến thể hữu ích:
- {{FOR UPDATE NOWAIT}}: nếu không lấy được khóa ngay, trả lỗi {{55P03}} (lock_not_available) thay vì chờ. Dùng cho API cần phản hồi nhanh.
- {{FOR UPDATE SKIP LOCKED}}: bỏ qua dòng đang bị khóa, lấy dòng khác. Dùng cho worker queue nhiều consumer.

### Lớp 2 — ứng dụng: retry đúng chỗ
Retry phải nằm **ngoài** transaction. Khi 40P01 xảy ra, transaction đã bị rollback; nếu bạn catch rồi retry bên trong {{@Transactional}}, các câu sau nhận {{25P02}} (current transaction is aborted). Mỗi lần thử phải là một transaction mới.

~~~java
// Bắt đúng lỗi tạm thời; KHÔNG bắt mọi Exception rồi retry.
static void retry(Runnable tx, int maxAttempts) {
    for (int attempt = 1; ; attempt++) {
        try {
            tx.run();
            return;
        } catch (RuntimeException e) {
            boolean retryable = e instanceof org.springframework.dao.CannotAcquireLockException
                    || e instanceof org.springframework.dao.CannotSerializeTransactionException;
            if (!retryable || attempt >= maxAttempts) throw e;
            long base = 50L * (1L << (attempt - 1));          // 50, 100, 200 ms
            long jitter = ThreadLocalRandom.current().nextLong(0, base / 2 + 1);
            LockSupport.parkNanos(TimeUnit.MILLISECONDS.toNanos(base + jitter));
        }
    }
}
~~~

Nếu dùng JDBC thuần, kiểm tra {{SQLException.getSQLState()}}: {{40P01}} là deadlock, {{55P03}} là không lấy được khóa. Backoff lũy tiến cộng jitter giúp tránh "thundering herd" (mọi client thử lại cùng lúc).

### Lớp 3 — advisory lock cho logic nghiệp vụ
Khi bất biến không thể biểu diễn bằng unique constraint (ví dụ "mỗi khách chỉ một giao dịch đang mở"), có thể dùng advisory lock theo khóa nghiệp vụ:

~~~sql
SELECT pg_try_advisory_xact_lock(hashtext('user:' || 42));
-- false: instance khác đang xử lý user này -> bỏ qua
~~~

{{pg_advisory_xact_lock}} tự nhả khi COMMIT/ROLLBACK, không lo rò rỉ. Nhược điểm: phải chọn khóa đủ mịn để không chặn oan, và vẫn phải giữ thứ tự lấy khóa nhất quán, nếu không advisory lock cũng deadlock được.

### Ví dụ đời thực
Một hệ thống chuyển tiền giữa hai tài khoản. Transaction A chuyển từ T1 sang T2, transaction B chuyển từ T2 sang T1, mỗi transaction chạy {{SELECT ... FOR UPDATE}} hai dòng theo thứ tự khác nhau. Hai bên khóa chéo, PostgreSQL hủy một bên với 40P01, tỷ lệ 0,8% giao dịch lỗi. Sửa bằng cách chuẩn hoá thứ tự: luôn {{ORDER BY account_id}} trước khi {{FOR UPDATE}}; thêm retry 3 lần với jitter ở tầng service. Sau một tuần, lỗi 40P01 về 0,02%, p99 giảm 40 ms.

### Trả lời mẫu khi phỏng vấn
"Deadlock là vòng chờ khóa giữa các transaction. PostgreSQL phát hiện bằng wait-for graph và hủy một victim với 40P01, nên ứng dụng phải retry. Tôi phòng thủ ba lớp: thứ nhất, database luôn lấy khóa theo cùng một thứ tự, ví dụ ORDER BY id, để vòng chờ không hình thành; khi cần phản hồi nhanh tôi dùng NOWAIT, khi cần bỏ qua dòng đang khóa thì SKIP LOCKED. Thứ hai, ứng dụng retry có backoff lũy tiến và jitter, đặt ngoài transaction vì mỗi lần thử phải là một transaction mới. Thứ ba, với bất biến phức tạp tôi dùng advisory lock theo khóa nghiệp vụ, nhưng vẫn giữ thứ tự lấy khóa nhất quán. Tôi theo dõi tỷ lệ 40P01 và số lần retry để biết hệ thống đang retry mù hay có kiểm soát."

> Senior tip: retry chỉ là băng gạc. Nếu tỷ lệ 40P01 tăng, hãy tìm thứ tự khóa bị vi phạm trước khi tăng số lần retry; retry nhiều chỉ làm database quá tải nhanh hơn.`,
  follow: [
    'Vì sao ORDER BY id trong SELECT FOR UPDATE không đủ nếu transaction còn UPDATE bảng khác theo thứ tự khác?',
    'FOR UPDATE SKIP LOCKED vs NOWAIT: khi nào dùng cái nào, và rủi ro của SKIP LOCKED là gì?'
  ],
  tags: ['deadlock', 'wait-for graph', 'SELECT FOR UPDATE', 'SKIP LOCKED', 'NOWAIT', 'advisory lock', 'retry pattern', 'exponential backoff']
},
{
  id: 'sql-064',
  topic: 'sql',
  level: 'senior',
  q: 'Soft delete bằng {{deleted_at}} nhưng unique (user_id, order_code) chỉ áp cho bản ghi chưa xoá: bạn làm thế nào trên PostgreSQL và MySQL (không có partial index), và chuyển từ hard delete sang soft delete an toàn ra sao?',
  a: `**Tóm tắt:** Soft delete là "đánh dấu đã xoá" thay vì xoá thật: thêm cột {{deleted_at}}, khi xoá chỉ {{UPDATE ... SET deleted_at = now()}}. Vấn đề khó nhất là unique constraint: {{UNIQUE (user_id, order_code)}} sẽ không cho tạo lại mã đã xoá. PostgreSQL giải quyết bằng **partial unique index** với {{WHERE deleted_at IS NULL}}. MySQL không có partial index nên dùng **generated column** trả về NULL khi đã xoá, kết hợp unique index (MySQL cho phép nhiều NULL). Khi JOIN phải nhớ predicate {{deleted_at IS NULL}} để planner dùng được index.

### Vì sao cần soft delete
Xoá thật thì mất dữ liệu: không thể khôi phục, không truy vết, và các bảng khác tham chiếu tới sẽ bị ảnh hưởng. Soft delete giữ lại bản ghi để audit, cho phép hoàn tác, và tránh phải xử lý khóa ngoại phức tạp. Cái giá là mọi truy vấn phải nhớ lọc bản ghi đã xoá, nếu không người dùng sẽ thấy đơn "ma".

### Partial unique index trong PostgreSQL
Partial index (index một phần) chỉ đánh index trên những dòng thỏa một điều kiện:

~~~sql
CREATE UNIQUE INDEX uk_orders_user_code_active
    ON orders (user_id, order_code)
    WHERE deleted_at IS NULL;
~~~

Ý nghĩa: chỉ những đơn **đang active** mới phải là duy nhất theo (user_id, order_code). Các đơn đã xoá không nằm trong index, nên có thể tạo lại mã {{HD-001}} nhiều lần — mỗi lần là một bản ghi đã xoá khác nhau. Đây là cách gọn nhất, không cần cột phụ.

Nếu muốn enforce unique kể cả bản ghi đã xoá thì dùng unique thường; nhưng thường nghiệp vụ không yêu cầu điều đó.

### MySQL: không có partial index
MySQL (InnoDB) không hỗ trợ index có điều kiện. Cách thay thế là thêm một cột generated (sinh tự động) chỉ chứa mã khi còn active:

~~~sql
ALTER TABLE orders
    ADD COLUMN active_code VARCHAR(64)
        GENERATED ALWAYS AS (
            CASE WHEN deleted_at IS NULL THEN order_code END
        ) STORED,
    ADD UNIQUE KEY uk_orders_user_code_active (user_id, active_code);
~~~

Vì MySQL unique index cho phép **nhiều giá trị NULL**, mọi bản ghi đã xoá có {{active_code = NULL}} và không đụng nhau. Cột {{STORED}} được lưu thật; {{VIRTUAL}} cũng tạo được index unique nhưng {{STORED}} dễ dự đoán hơn về hiệu năng.

### Hiệu năng: partial index và JOIN
Partial index nhỏ hơn index thường vì chỉ chứa dòng active — với bảng có nhiều đơn đã đóng, đây là khác biệt lớn về dung lượng và tốc độ. Nhưng có một cái bẫy: planner chỉ dùng partial index khi nó **chứng minh được** điều kiện {{deleted_at IS NULL}} đúng cho dòng đang xét. Vì vậy:
- Câu SELECT phải có {{WHERE deleted_at IS NULL}} (hoặc điều kiện tương đương suy ra được).
- Câu JOIN phải đặt điều kiện trong {{ON}} hoặc {{WHERE}} một cách tường minh, ví dụ {{JOIN orders o ON o.id = i.order_id AND o.deleted_at IS NULL}}. Nếu bạn lọc {{deleted_at}} ở tầng ứng dụng sau khi join, index partial sẽ không được dùng.

### Migration từ hard delete sang soft delete
1. Thêm cột {{deleted_at TIMESTAMPTZ NULL}}. Trong PostgreSQL 11+, thêm cột với NULL (không default) là thao tác metadata, gần như tức thì; tránh {{DEFAULT now()}} vì sẽ viết lại toàn bảng.
2. Backfill: bản ghi đang "đã xoá" trước đó không cần xử lý; bản ghi active để NULL.
3. Tạo partial unique index bằng {{CREATE INDEX CONCURRENTLY}} để không khóa bảng ghi.
4. Trước khi tạo index, kiểm tra dữ liệu trùng: {{SELECT user_id, order_code, count(*) FROM orders WHERE deleted_at IS NULL GROUP BY 1,2 HAVING count(*) > 1}}.
5. Đổi code: mọi SELECT thêm {{deleted_at IS NULL}}, đổi {{DELETE}} thành {{UPDATE ... SET deleted_at = now()}}, thêm {{CHECK}} nếu cần ràng buộc trạng thái.
6. Theo dõi: số bản ghi deleted_at khác NULL tăng; nếu bảng phình, cân nhắc job dọn bản ghi cũ sau N tháng.

### Ví dụ đời thực
Một hệ thống bán hàng có bảng {{orders}} 80 triệu dòng. Trước đây dùng hard delete, mỗi lần huỷ đơn là mất luôn lịch sử; khi đối soát với cổng thanh toán, không tìm được đơn đã huỷ để hoàn tiền. Chuyển sang soft delete: thêm {{deleted_at}}, tạo partial unique index CONCURRENTLY trong 6 phút, sửa 40 câu query thêm filter. Sau ba tháng, tỷ lệ query chậm tăng nhẹ 1–2% do mỗi câu phải kiểm tra {{deleted_at}}, nhưng bù lại hoàn toàn truy vết được. Một bug phát sinh: báo cáo doanh thu quên filter {{deleted_at}} nên tính cả đơn đã huỷ, lệch 3,7%; thêm một view {{orders_active}} và bắt buộc mọi báo cáo đọc từ view đó.

### Trả lời mẫu khi phỏng vấn
"Tôi dùng soft delete khi cần truy vết và hoàn tác: thêm cột deleted_at, xoá chỉ là update. Vấn đề lớn nhất là unique constraint, vì bản ghi đã xoá vẫn chiếm (user_id, order_code). Trong PostgreSQL tôi dùng partial unique index với WHERE deleted_at IS NULL, nên chỉ bản ghi active mới bị ràng buộc; MySQL không có partial index nên tôi dùng generated column trả về NULL khi đã xoá, rồi unique index trên cặp đó, vì MySQL cho phép nhiều NULL. Về hiệu năng, partial index nhỏ hơn nhưng chỉ dùng được khi câu query có điều kiện deleted_at IS NULL; khi JOIN tôi đặt điều kiện trong ON chứ không lọc ở Java. Khi migrate, tôi thêm cột NULL, kiểm tra trùng trước, tạo index CONCURRENTLY, rồi sửa code theo từng bước."

> Senior tip: soft delete là một quyết định thiết kế, không phải một dòng code. Hãy quyết định trước: bản ghi đã xoá có cần unique không, cần giữ bao lâu, và mọi báo cáo có được sửa để lọc deleted_at không — nếu không, bạn sẽ có một bảng "ma" làm sai số liệu.`,
  follow: [
    'Tại sao partial unique index cho phép nhiều bản ghi xoá có cùng (user_id, order_code)?',
    'Khi JOIN bảng orders (soft delete) với order_items, làm sao để planner dùng được partial index trên orders?'
  ],
  tags: ['soft delete', 'partial index', 'unique constraint', 'generated column', 'migration', 'deleted_at']
},
{
  id: 'sql-065',
  topic: 'sql',
  level: 'senior',
  q: 'Bảng events 500 triệu dòng cần {{COUNT(*)}} real-time cho dashboard. Vì sao {{COUNT(*)}} chậm trên PostgreSQL, và bạn chọn giữa {{pg_class.reltuples}}, trigger đếm và HyperLogLog thế nào (độ chính xác, chi phí ghi/đọc, vận hành)?',
  a: `**Tóm tắt:** {{COUNT(*)}} trên bảng 500 triệu dòng chậm vì PostgreSQL không lưu sẵn "số dòng hiện tại": nó phải quét và kiểm tra visibility của từng dòng theo MVCC. Ba cách: (1) {{pg_class.reltuples}} — ước lượng cực nhanh nhưng không chính xác; (2) trigger duy trì bảng đếm — chính xác nhưng mỗi lần ghi phải cập nhật cùng một hàng, gây tranh chấp; (3) HyperLogLog — đếm distinct xấp xỉ với sai số nhỏ và bộ nhớ cố định, nhưng không thay thế được COUNT(*). Trên production thường kết hợp: số tổng dùng ước lượng, số unique dùng HLL, số chính xác chỉ chạy khi đối soát.

### Vì sao COUNT(*) chậm
PostgreSQL dùng MVCC: mỗi dòng có {{xmin}} (transaction tạo ra) và {{xmax}} (transaction xoá/sửa). Một dòng chỉ "nhìn thấy được" với snapshot hiện tại nếu {{xmin}} đã commit trước snapshot và {{xmax}} chưa. Vì vậy để đếm chính xác, PostgreSQL phải đi qua **mọi** dòng của bảng (seq scan, hoặc index-only scan nếu có index phù hợp) và với mỗi dòng kiểm tra visibility. Trên bảng 500 triệu dòng, đây là hàng chục GB I/O, mất hàng chục giây. Đây không phải "bug" mà là hệ quả của việc không có metadata đếm dòng toàn cục.

### Cách 1: pg_class.reltuples
~~~sql
SELECT reltuples::bigint AS approx_rows
FROM pg_class
WHERE oid = 'events'::regclass;
~~~

{{reltuples}} là ước lượng do ANALYZE/VACUUM cập nhật, planner dùng nó để chọn plan. Ưu điểm: không đọc dữ liệu, trả về dưới 1 ms. Nhược điểm: có thể sai hàng chục phần trăm nếu bảng thay đổi nhanh và chưa ANALYZE; với bảng chưa từng ANALYZE, giá trị là -1. Dùng cho dashboard "khoảng bao nhiêu dòng", không dùng cho hoá đơn hay đối soát.

### Cách 2: trigger đếm
Tạo bảng {{table_counts(table_name, row_count)}} và trigger {{AFTER INSERT OR DELETE}} để cập nhật:

~~~sql
CREATE TABLE table_counts (table_name text PRIMARY KEY, row_count bigint NOT NULL);

CREATE FUNCTION bump_count() RETURNS trigger AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE table_counts SET row_count = row_count + 1 WHERE table_name = TG_TABLE_NAME;
    ELSE
        UPDATE table_counts SET row_count = row_count - 1 WHERE table_name = TG_TABLE_NAME;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_events_count
AFTER INSERT OR DELETE ON events
FOR EACH ROW EXECUTE FUNCTION bump_count();
~~~

Ưu điểm: chính xác tuyệt đối. Nhược điểm: mọi INSERT/DELETE phải cập nhật cùng một hàng counter → hàng đó là điểm nóng (hotspot), các transaction xếp hàng, throughput giảm (tùy tải, có thể 10–30%). Giảm nhẹ bằng cách chia counter theo ngày/bucket rồi cộng lại khi đọc.

### Cách 3: HyperLogLog
HyperLogLog (HLL) là thuật toán đếm số phần tử phân biệt (distinct) bằng hàm băm và một cấu trúc cố định vài KB. Extension {{hll}} của Citus cung cấp các hàm:

~~~sql
CREATE EXTENSION IF NOT EXISTS hll;

SELECT hll_cardinality(hll_add_agg(hll_hash_bigint(user_id))) AS approx_users
FROM events
WHERE event_date = DATE '2026-03-15';
~~~

Ưu điểm: bộ nhớ nhỏ, merge được (tổng hợp nhiều shard/ngày), sai số thường khoảng 1–2% (có thể cấu hình). Nhược điểm: **không** cho COUNT(*) chính xác, và không phải số đếm dòng. Nó chỉ dùng cho "có bao nhiêu user/session khác nhau".

### Bảng so sánh
| Cách | Độ chính xác | Độ trễ đọc | Chi phí ghi | Dùng cho |
|---|---|---|---|---|
| reltuples | xấp xỉ (sai số lớn) | < 1 ms | không | dashboard tổng quan |
| trigger counter | chính xác | < 1 ms | cao (hotspot) | số liệu cần chính xác, ghi không quá nhiều |
| HyperLogLog | xấp xỉ 1–2% | vài ms | không | đếm distinct (user, session) |

### Ví dụ đời thực
Một dashboard hiển thị "tổng số event hôm nay" và "số user hoạt động". Bản đầu gọi {{SELECT count(*)}} mỗi lần mở dashboard: 8–12 giây, dashboard gần như không dùng được. Chuyển sang: tổng event đọc từ {{table_counts}} (trigger, chính xác), user hoạt động dùng HLL theo ngày. Sau khi đổi, dashboard tải 300 ms; trigger thêm 4% thời gian ghi, chấp nhận được. Khi cần đối soát cuối tháng, một job đêm chạy COUNT(*) chính xác và so với counter, phát hiện lệch 0 vì không có xoá dòng nào ngoài trigger.

### Trả lời mẫu khi phỏng vấn
"COUNT(*) chậm vì PostgreSQL phải kiểm tra visibility từng dòng theo MVCC, không có sẵn số đếm. Tôi dùng ba cách tùy nhu cầu: reltuples cho ước lượng nhanh nhưng không chính xác; trigger duy trì bảng đếm cho số chính xác, đổi lại mọi lần ghi cập nhật cùng một hàng nên có hotspot, tôi chia counter theo ngày để giảm tranh chấp; HyperLogLog cho distinct count với sai số 1–2%, nhưng không dùng cho COUNT(*). Trên production tôi kết hợp: dashboard đọc số từ counter hoặc reltuples, số distinct dùng HLL, và chỉ chạy COUNT(*) trong job đối soát đêm."

> Senior tip: trước khi tối ưu COUNT(*), hãy hỏi "con số này dùng để làm gì". Nếu chỉ để hiển thị tương đối, reltuples là đủ và gần như miễn phí; nếu dùng để ra quyết định tài chính, đừng dùng trigger counter một hàng cho bảng ghi hàng nghìn dòng mỗi giây — hãy chia nhỏ.`,
  follow: [
    'Trigger counter gây hotspot row lock: làm thế nào để sharding counter (ví dụ counter per ngày) rồi cộng lại khi đọc?',
    'HyperLogLog không cho exact count: tại sao không dùng hll cho COUNT(*) mà chỉ dùng cho COUNT(DISTINCT)?'
  ],
  tags: ['COUNT', 'large table', 'MVCC', 'pg_class.reltuples', 'trigger counter', 'HyperLogLog', 'hll extension', 'write amplification']
},
{
  id: 'sql-066',
  topic: 'sql',
  level: 'senior',
  q: 'Viết query next/previous page cho phân trang keyset trên orders (sort {{created_at DESC, id DESC}}): vì sao cursor phải chứa đủ cột sort + tie-break PK, và page ổn định thế nào khi có INSERT song song?',
  a: `**Tóm tắt:** Keyset pagination (phân trang theo con trỏ) dùng điều kiện so sánh trên chính các cột sắp xếp thay vì {{OFFSET}}. Trang tiếp theo: {{WHERE (created_at, id) < (:cursor_ts, :cursor_id) ORDER BY created_at DESC, id DESC LIMIT 21}} (lấy 21 để biết còn trang sau, trả 20). Trang trước: đảo chiều so sánh và {{ORDER BY}} rồi reverse ở ứng dụng. Cursor phải chứa **đủ** mọi cột trong {{ORDER BY}} cộng khóa chính, vì thiếu tie-break sẽ bỏ sót hoặc lặp dòng khi có giá trị trùng. Keyset không ổn định tuyệt đối khi có INSERT song song; muốn "đóng băng" thì thêm mốc thời gian {{anchor_ts}} hoặc dùng snapshot REPEATABLE READ.

### Vì sao OFFSET chậm
{{OFFSET 200000}} không phải "đọc 20 dòng rồi bắt đầu": database phải sắp xếp toàn bộ tập kết quả và bỏ qua 200.000 dòng đầu để trả 20 dòng kế tiếp. Chi phí tăng tuyến tính theo độ sâu trang. Với bảng 50 triệu dòng và trang 50, đây là hàng triệu dòng bị quét mỗi request. Ngoài ra OFFSET không ổn định: nếu có dòng mới chèn vào trước vị trí hiện tại, các dòng bị đẩy xuống và trang sau bị lặp; nếu có dòng bị xoá, trang sau bị nhảy.

### Keyset hoạt động thế nào
Ý tưởng: nhớ "vị trí" cuối cùng đã xem, rồi lần sau bắt đầu từ sau vị trí đó. Với {{ORDER BY created_at DESC, id DESC}}, vị trí là cặp (created_at, id) của dòng cuối. So sánh tuple {{(created_at, id) < (:ts, :id)}} chính là "nằm sau vị trí này" theo đúng thứ tự sắp xếp.

~~~sql
-- Trang tiếp theo (sau dòng cuối của trang trước)
SELECT id, created_at, customer_id
FROM orders
WHERE customer_id = :customer_id
  AND (created_at, id) < (:cursor_ts, :cursor_id)
ORDER BY created_at DESC, id DESC
LIMIT 21;   -- 21 để phát hiện còn trang sau

-- Trang trước (trước dòng đầu của trang hiện tại)
SELECT id, created_at, customer_id
FROM orders
WHERE customer_id = :customer_id
  AND (created_at, id) > (:cursor_ts, :cursor_id)
ORDER BY created_at ASC, id ASC
LIMIT 21;
-- ứng dụng reverse danh sách để trả về thứ tự DESC
~~~

Toán tử so sánh tuple của PostgreSQL có đúng ngữ nghĩa từ điển: nó so sánh phần tử đầu, nếu bằng thì so phần tử kế tiếp. Nhờ đó chỉ cần một điều kiện duy nhất và index {{(customer_id, created_at, id)}} dùng được cho cả {{ORDER BY}} lẫn {{WHERE}}.

### Cursor phải đủ cột sort cộng tie-break
Nếu {{created_at}} trùng nhau (rất hay xảy ra: cùng một mili-giây, batch import), thiếu {{id}} trong cursor thì:
- Trang sau có thể **lặp** các dòng cùng created_at (vì điều kiện chỉ là {{created_at < :ts}} loại luôn cả nhóm).
- Hoặc **bỏ sót** nếu dùng {{<=}} mà không tie-break.

Vì vậy cursor phải chứa đúng các cột trong {{ORDER BY}} theo đúng thứ tự, và phải có khóa chính (hoặc một cột duy nhất) làm tie-break cuối. Đây là lý do cursor nên là một cấu trúc có phiên bản, không phải chỉ một số nguyên.

### Ổn định khi có INSERT song song
Keyset không tự "đóng băng" thế giới. Nếu giữa hai lần gọi, một đơn mới được chèn với {{created_at}} lớn hơn cursor (thuộc về trang đầu), trang tiếp theo vẫn đúng vì điều kiện {{< cursor}} loại nó ra. Nhưng nếu đơn mới có {{created_at}} **nằm giữa** hai trang, nó sẽ xuất hiện ở trang sau — điều này thường chấp nhận được (người dùng thấy dữ liệu mới). Nếu đơn bị xoá ở giữa, trang sau không bị lặp.

Trường hợp cần nhất quán tuyệt đối (ví dụ xuất báo cáo): thêm mốc {{anchor_ts}} khi mở phiên và luôn lọc {{created_at <= :anchor_ts}}; hoặc mở transaction {{REPEATABLE READ}} và giữ snapshot suốt phiên đọc (đánh đổi: giữ snapshot lâu làm tăng bloat). Ngoài ra có thể dùng {{xmin}} làm cursor phụ để phát hiện dòng mới, nhưng phức tạp và ít khi cần.

### Code Java: mã hoá cursor
~~~java
record Cursor(Instant ts, long id) {}

static String encode(Cursor c) {
    String json = """
        {"ts":"%s","id":%d}
        """.formatted(c.ts(), c.id());
    return Base64.getUrlEncoder().withoutPadding()
            .encodeToString(json.getBytes(StandardCharsets.UTF_8));
}

static Cursor decode(String raw) {
    String json = new String(Base64.getUrlDecoder().decode(raw), StandardCharsets.UTF_8);
    // dùng Jackson để parse; luôn kiểm tra null và định dạng
    ...
}
~~~

Vì base64 không mã hoá (chỉ chuyển biểu diễn), client có thể sửa cursor. Nếu cursor ảnh hưởng tới bảo mật hoặc giá tiền, hãy ký bằng HMAC và kiểm tra chữ ký ở server; hoặc coi cursor là opaque và chỉ validate cấu trúc.

### Ví dụ đời thực
API danh sách đơn hàng dùng {{OFFSET}} với pageSize 20. Khi người dùng kéo tới trang 200, response time tăng từ 80 ms lên 2,4 giây; CPU database tăng vì mỗi request sắp xếp 4.000 dòng. Đổi sang keyset với cursor {{(created_at, id)}} và index {{(customer_id, created_at, id)}}: mọi trang đều 60–90 ms bất kể độ sâu, CPU giảm 60%. Một bug phát sinh: cursor cũ chỉ chứa created_at, khách có hai đơn cùng mili-giây bị mất một đơn giữa hai trang; thêm id vào cursor và tăng version cursor từ 1 lên 2, vấn đề hết.

### Trả lời mẫu khi phỏng vấn
"Tôi dùng keyset pagination thay OFFSET vì OFFSET phải sắp xếp và bỏ qua toàn bộ các dòng phía trước, càng sâu càng chậm. Tôi so sánh tuple: WHERE (created_at, id) < (:ts, :id) ORDER BY created_at DESC, id DESC LIMIT 21, lấy 21 để biết còn trang sau. Cursor phải chứa đủ các cột ORDER BY cộng khóa chính làm tie-break, nếu không khi giá trị trùng sẽ bỏ sót hoặc lặp. Trang trước thì đảo chiều so sánh và ORDER BY rồi reverse ở app. Keyset không đóng băng dữ liệu: dòng chèn giữa hai trang sẽ xuất hiện ở trang sau, thường chấp nhận được; nếu cần nhất quán tuyệt đối thì thêm mốc anchor_ts hoặc dùng REPEATABLE READ. Cuối cùng, base64 chỉ là biểu diễn nên tôi coi cursor là opaque và ký HMAC nếu nó ảnh hưởng tới bảo mật."

> Senior tip: nếu bạn thấy mình đang viết OFFSET với số trang lớn, đó là tín hiệu cần đổi thiết kế, không phải cần tăng index. Keyset nhanh gấp nhiều lần ở trang sâu, nhưng đổi lại không nhảy ngẫu nhiên tới trang bất kỳ — hãy chọn theo nhu cầu UI.`,
  follow: [
    'Tại sao keyset pagination không hỗ trợ "nhảy tới trang 50" (random access) như OFFSET?',
    'Cursor encoding base64 có gì rủi ro (tampering, versioning), và cách chống lại?'
  ],
  tags: ['keyset pagination', 'cursor-based', 'composite sort', 'tie-break', 'concurrent insert', 'snapshot isolation', 'REPEATABLE READ']
},
{
  id: 'sql-067',
  topic: 'sql',
  level: 'senior',
  q: 'So sánh {{statement_timeout}}, {{lock_timeout}} và {{idle_in_transaction_session_timeout}} trong PostgreSQL: khi nào dùng cái nào, và bạn cấu hình chúng ở đâu (role, {{SET LOCAL}}, HikariCP, theo từng request)?',
  a: `**Tóm tắt:** Ba timeout giải quyết ba vấn đề khác nhau. {{statement_timeout}} giới hạn thời gian **một câu lệnh** chạy, vượt quá thì PostgreSQL hủy câu đó ({{57014}}). {{lock_timeout}} giới hạn thời gian **chờ khóa**, vượt quá thì hủy câu lệnh ({{55P03}}). {{idle_in_transaction_session_timeout}} giới hạn thời gian session **nhàn rỗi trong transaction** (đã BEGIN nhưng chưa COMMIT), vượt quá thì đóng session. Chúng đặt ở postgresql.conf, {{ALTER ROLE/DATABASE}}, hoặc {{SET LOCAL}} cho từng request. Không có cái nào thay được cái nào.

### Ba timeout khác nhau ở đâu
Hãy tưởng tượng một nhà hàng:
- {{statement_timeout}} là "món ăn quá 30 phút chưa ra thì huỷ món đó". Câu lệnh bị hủy, transaction chuyển sang trạng thái lỗi và phải rollback.
- {{lock_timeout}} là "chờ bàn quá 5 phút thì bỏ, không đứng chờ nữa". Chỉ áp dụng khi câu lệnh đang chờ một khóa.
- {{idle_in_transaction_session_timeout}} là "khách đã gọi món nhưng ngồi im 60 phút không ăn, nhân viên dọn bàn". Session bị đóng, transaction bị rollback.

Ba cái độc lập: một câu lệnh có thể chạy 10 ms nhưng chờ khóa 10 phút (lock_timeout cứu), hoặc chạy 5 phút (statement_timeout cứu), hoặc chạy xong rồi ngồi im 1 giờ (idle_in_transaction cứu).

### statement_timeout
~~~sql
SET statement_timeout = '30s';
-- hoặc per role/database:
ALTER ROLE reporting SET statement_timeout = '30s';
~~~

Mặc định là 0 (không giới hạn). Khi vượt, PostgreSQL hủy **câu lệnh hiện tại** với {{ERROR: canceling statement due to statement timeout}} ({{57014}}). Lưu ý: transaction không tự động commit; nó ở trạng thái aborted ({{25P02}}) và bạn phải {{ROLLBACK}}. Với một câu SELECT đơn lẻ (autocommit) thì thực tế không còn gì để rollback.

Dùng cho: báo cáo, query ad-hoc, migration, các endpoint có SLA rõ ràng. Đặt quá thấp sẽ giết cả query hợp lệ chạy 45 giây.

### lock_timeout
~~~sql
SET lock_timeout = '5s';
~~~

Chỉ tính thời gian **chờ khóa**. Nếu câu lệnh chạy 100 ms nhưng phải chờ row lock 10 giây, {{lock_timeout = 5s}} sẽ hủy ở giây thứ 5. Mã lỗi {{55P03}} (lock_not_available). Dùng cho OLTP ghi (UPDATE/DELETE/SELECT FOR UPDATE): thà báo lỗi cho người dùng còn hơn giữ connection và transaction mở.

Điểm hay bị nhầm: {{lock_timeout}} **không** giới hạn tổng thời gian câu lệnh, chỉ giới hạn thời gian chờ khóa. Một câu lệnh không gặp tranh chấp có thể chạy 10 phút mà không bị lock_timeout chạm tới.

### idle_in_transaction_session_timeout
~~~sql
ALTER ROLE app_user SET idle_in_transaction_session_timeout = '60s';
~~~

Đo thời gian session ở trạng thái {{idle in transaction}}: đã {{BEGIN}} nhưng chưa {{COMMIT/ROLLBACK}}. Khi vượt, PostgreSQL đóng session với mã {{25P03}}. Đây là lưới an toàn cho bug "mở transaction rồi quên đóng" — lỗi rất phổ biến khi gọi HTTP ở giữa transaction. Đặt ở mức role/database, không đặt ở session nếu bạn không kiểm soát được code.

### Cấu hình ở đâu
| Cách | Phạm vi | Khi nào dùng |
|---|---|---|
| postgresql.conf | toàn cluster | mặc định chung, cần reload |
| {{ALTER ROLE}} / {{ALTER DATABASE}} | user / database | mặc định theo loại tải (reporting, app) |
| {{SET LOCAL}} | chỉ transaction hiện tại | per-request, an toàn nhất |
| HikariCP {{connectionInitSql}} | connection mới | đặt timeout mặc định cho pool |

{{SET LOCAL}} chỉ có hiệu lực trong transaction; nếu dùng autocommit thì hãy dùng {{SET}} cho session. Với HikariCP, {{connectionInitSql}} chạy mỗi khi tạo connection mới, phù hợp đặt {{idle_in_transaction_session_timeout}}; đừng đặt {{statement_timeout}} cố định ở pool nếu một số request cần chạy lâu.

### Java: đặt timeout theo request
~~~java
int timeoutMs = 30_000;
transactionTemplate.executeWithoutResult(status -> {
    // SET không nhận tham số bind, nên ghép số nguyên đã validate
    jdbc.execute("SET LOCAL statement_timeout = " + timeoutMs);
    jdbc.query("SELECT id, created_at FROM orders WHERE customer_id = ?",
            (rs, i) -> new Order(rs.getLong("id"), rs.getTimestamp("created_at")), customerId);
});
~~~

Nếu cần per-request động, {{SET LOCAL}} trong cùng transaction là cách gọn nhất. Với Spring, {{TransactionTemplate}} cho phép đặt {{timeout}} theo từng lần gọi; với {{@Transactional(timeout = 30)}} timeout tính bằng giây cho cả transaction.

### Ví dụ đời thực
Một API báo cáo chạy trên primary. Một ngày, một query join thiếu index chạy 6 phút; nó giữ connection và không bị ai giới hạn. Trong 6 phút đó, HikariCP cạn connection, các request khác xếp hàng, p99 tăng từ 300 ms lên 15 giây. Bật {{statement_timeout = 30s}} cho role reporting và {{idle_in_transaction_session_timeout = 60s}}: query xấu bị hủy ở giây 30, pool không còn bị chiếm. Sau một tháng, một bug gọi HTTP trong transaction bị idle timeout đóng session, giúp phát hiện leak sớm thay vì để bảng phình.

### Trả lời mẫu khi phỏng vấn
"Tôi phân biệt ba timeout: statement_timeout giới hạn thời gian một câu lệnh chạy, lock_timeout giới hạn thời gian chờ khóa, còn idle_in_transaction_session_timeout giới hạn thời gian session ngồi im trong transaction. Chúng không thay thế nhau: một câu có thể chạy nhanh nhưng chờ khóa lâu, hoặc chạy xong rồi quên commit. Tôi đặt mặc định ở role/database (ví dụ reporting có statement_timeout 30s, app có idle_in_transaction 60s), và dùng SET LOCAL cho những request đặc biệt. HikariCP thì dùng connectionInitSql để đặt idle timeout cho connection mới. Tôi tránh đặt statement_timeout quá thấp vì sẽ giết cả query hợp lệ, và luôn theo dõi số câu bị hủy để biết ngưỡng có phù hợp không."

> Senior tip: timeout là một dạng hợp đồng với người dùng. Hãy đặt theo từng loại tải (OLTP, reporting, batch) thay vì một con số chung; và nhớ rằng timeout chỉ phát huy khi có người đo — hãy alert khi số câu bị hủy tăng.`,
  follow: [
    'statement_timeout có hủy cả transaction hay chỉ statement hiện tại?lock_timeout thì sao?',
    'HikariCP maximumPoolSize và idle_in_transaction_session_timeout có quan hệ gì? Khi pool đầy do leak transaction, timeout nào kích hoạt trước?'
  ],
  tags: ['statement_timeout', 'lock_timeout', 'idle_in_transaction_session_timeout', 'HikariCP', 'SET LOCAL', 'timeout', 'connection pool']
},
{
  id: 'sql-068',
  topic: 'sql',
  level: 'senior',
  q: 'Bạn chọn kiểu dữ liệu nào cho tiền ở DB và Java (precision, scale cho VND, USD, crypto; rounding mode), và vì sao thời điểm nên lưu {{TIMESTAMPTZ}} thay vì {{TIMESTAMP}} hay epoch trong {{BIGINT}}?',
  a: `**Tóm tắt:** Tiền dùng {{NUMERIC}}/{{DECIMAL}} (số thập phân chính xác), không bao giờ {{FLOAT}}/{{DOUBLE}} vì float nhị phân không biểu diễn chính xác 0.1. Precision/scale chọn theo đơn vị: VND không lẻ dùng {{NUMERIC(19,0)}}, USD dùng {{NUMERIC(19,4)}}, crypto dùng {{NUMERIC(38,18)}} nếu lưu số token (nếu lưu đơn vị nhỏ nhất như wei thì cần precision lớn hơn nhiều). Làm tròn: tài chính thường {{HALF_UP}}, thống kê dùng {{HALF_EVEN}}. Thời gian dùng {{TIMESTAMPTZ}} (lưu UTC, hiển thị theo timezone), không dùng {{TIMESTAMP}} hay epoch BIGINT. Java: {{BigDecimal}} cho tiền, {{Instant}}/{{OffsetDateTime}} cho thời điểm.

### Tiền tệ: vì sao không dùng float
{{FLOAT}}/{{DOUBLE}}/{{REAL}} lưu số theo dấu phẩy động nhị phân (giống {{double}} trong Java). Hệ thập phân 0.1 không có biểu diễn nhị phân hữu hạn, nên 0.1 cộng 0.2 trong double ra 0.30000000000000004. Với tiền, sai số này tích luỹ qua hàng triệu giao dịch và làm báo cáo lệch. {{NUMERIC}} lưu theo hệ thập phân với precision/scale cố định nên chính xác tuyệt đối trong phạm vi cho phép.

### Precision và scale
{{NUMERIC(p, s)}}: {{p}} là tổng số chữ số, {{s}} là số chữ số sau dấu phẩy. Ví dụ {{NUMERIC(19,4)}} chứa tối đa 19 chữ số, trong đó 4 chữ số thập phân, tức 15 chữ số nguyên (tối đa 999.999.999.999.999,9999). Chọn:
- **VND** (không có đơn vị nhỏ): {{NUMERIC(19,0)}}.
- **USD/EUR** (2 chữ số lẻ, tỷ giá 4 chữ số): {{NUMERIC(19,4)}} là mức thực dụng; nhiều hệ thống tách cột {{amount}} và {{currency}} thay vì nhân cứng.
- **Crypto**: nếu lưu số token (ví dụ 1.5 ETH), {{NUMERIC(38,18)}} đủ cho 20 chữ số nguyên; nếu lưu đơn vị nhỏ nhất (wei, 10 mũ 18), tổng cung ETH khoảng 1.2 nhân 10 mũ 26 wei cần khoảng 27 chữ số nguyên, nên {{NUMERIC(38,18)}} **không** đủ — phải dùng {{NUMERIC(60,0)}} hoặc lưu amount dạng token.
- **Tỷ giá**: nên dùng scale cao hơn (6–10) để không mất chính xác khi quy đổi nhiều bước.

### Rounding
- {{HALF_UP}}: 0.5 làm tròn lên (2.5 thành 3). Phù hợp hoá đơn, thuế, tiền mặt.
- {{HALF_EVEN}} (banker's rounding): 2.5 thành 2, 3.5 thành 4; giảm thiên lệch tích luỹ khi làm tròn nhiều giá trị.
- {{BigDecimal}} mặc định ném {{ArithmeticException}} nếu phép chia cho kết quả không dừng và không có scale/rounding. Luôn truyền {{RoundingMode}}: {{a.divide(b, 2, RoundingMode.HALF_UP)}}.

### Thời gian: TIMESTAMPTZ
PostgreSQL có hai kiểu:
- {{TIMESTAMP}} (without time zone): lưu "2026-03-01 10:00:00" mà không biết múi giờ.
- {{TIMESTAMPTZ}} (timestamp with time zone): lưu một thời điểm tuyệt đối (UTC), khi hiển thị thì đổi theo {{TimeZone}} của session.

Luôn dùng {{TIMESTAMPTZ}} cho thời điểm thực (created_at, event_ts). Nếu dùng {{TIMESTAMP}}, khi server đổi timezone hoặc client ở múi giờ khác, dữ liệu bị hiểu sai mà không có lỗi nào báo. Không lưu epoch trong {{BIGINT}}: mất khả năng dùng date function, khó debug, và dễ nhầm giây với mili-giây.

Java: {{Instant}} là thời điểm tuyệt đối (UTC), {{OffsetDateTime}} là thời điểm kèm offset (tốt cho JSON), {{ZonedDateTime}} có quy tắc DST (tốt cho hiển thị theo vùng). Với cột {{TIMESTAMPTZ}}, Hibernate 6 map sang {{OffsetDateTime}} hoặc {{Instant}}; tránh {{LocalDateTime}} vì nó không có timezone.

### Ví dụ đời thực
Một hệ thống ví lưu số dư bằng {{DOUBLE}}: sau 3 tháng, đối soát với sổ cái lệch 0.03 VND trên 1,2 triệu giao dịch. Nguyên nhân: float không biểu diễn chính xác, và mỗi lần cộng dồn sai số. Chuyển sang {{NUMERIC(19,2)}} cộng {{BigDecimal}}: lệch về 0, migration chạy 40 phút, không downtime. Một hệ thống khác lưu thời gian bằng {{TIMESTAMP}}: khi chuyển server từ UTC sang Asia/Ho_Chi_Minh, mọi báo cáo lệch 7 tiếng; sửa sang {{TIMESTAMPTZ}} và set session timezone theo người dùng.

### Trả lời mẫu khi phỏng vấn
"Tiền tôi luôn dùng NUMERIC/DECIMAL, không bao giờ float, vì float nhị phân không biểu diễn chính xác 0.1 và sai số tích luỹ. Precision/scale chọn theo đơn vị: VND không lẻ thì NUMERIC(19,0), USD dùng NUMERIC(19,4), crypto nếu lưu số token thì NUMERIC(38,18), còn nếu lưu wei thì phải precision lớn hơn. Rounding tôi chọn HALF_UP cho tiền, HALF_EVEN cho thống kê, và luôn truyền RoundingMode cho BigDecimal.divide để tránh ArithmeticException. Thời gian tôi dùng TIMESTAMPTZ vì nó lưu thời điểm tuyệt đối và đổi theo timezone khi hiển thị; TIMESTAMP không có timezone dễ sai khi server đổi vùng. Java dùng BigDecimal cho tiền, Instant hoặc OffsetDateTime cho thời điểm."

> Senior tip: chọn kiểu dữ liệu là quyết định khó sửa nhất trong schema — đổi cột tiền từ double sang numeric trên bảng lớn là một dự án migration. Hãy quyết định đúng từ đầu và luôn kèm currency/scale vào thiết kế.`,
  follow: [
    'Tại sao NUMERIC(19,4) đủ cho USD nhưng không đủ cho tỷ giá chuyển đổi nội bộ (ví dụ 1 USD = 23.456789 VND)?',
    'Java BigDecimal.divide() không có scale và rounding mode ném ArithmeticException: ví dụ thực tế và cách sửa?'
  ],
  tags: ['DECIMAL', 'NUMERIC', 'money', 'currency', 'TIMESTAMPTZ', 'TIMESTAMP', 'BigDecimal', 'OffsetDateTime', 'Instant', 'rounding', 'precision', 'scale']
},
{
  id: 'sql-069',
  topic: 'sql',
  level: 'senior',
  q: 'Hai request cùng trừ 600 trên kho còn 1.000: vì sao {{qty = qty - 600}} không mất cập nhật còn đọc về Java rồi {{SET qty = ?}} lại mất, và REPEATABLE READ báo lỗi 40001 thay vì ghi đè?',
  a: `**Tóm tắt:** Ở READ COMMITTED, khi câu UPDATE gặp một dòng vừa bị transaction khác sửa, PostgreSQL chờ rồi **đọc lại phiên bản mới nhất của dòng và kiểm tra lại điều kiện WHERE** — đó là cơ chế EvalPlanQual (EPQ). Vì phép trừ nằm ngay trong câu UPDATE, nó luôn trừ trên số hiện tại nên không mất cập nhật. Nếu ứng dụng đọc số dư về Java, tính rồi ghi đè bằng giá trị tuyệt đối, database không biết con số đó tính từ bản cũ nên vẫn ghi đè: đó là lost update, xảy ra ở mọi isolation level. Ở REPEATABLE READ, nếu dòng đã bị sửa sau snapshot, câu UPDATE bị hủy với {{could not serialize access due to concurrent update}} ({{40001}}), tức PostgreSQL thà báo lỗi còn hơn âm thầm ghi đè.

### Hiểu đúng mô hình MVCC trước
**MVCC** (Multi-Version Concurrency Control, kiểm soát đồng thời bằng nhiều phiên bản) là cách PostgreSQL cho phép đọc và ghi song song mà không chặn nhau. Mỗi dòng dữ liệu (gọi là **tuple**) trong bảng có hai cột hệ thống ẩn:
- {{xmin}}: id của transaction đã tạo ra bản này.
- {{xmax}}: id của transaction đã xóa bản này hoặc tạo bản kế tiếp; bằng 0 nếu bản này còn "hiện hành".

Câu **UPDATE không ghi đè tại chỗ**: nó chèn một bản mới, rồi đặt {{xmax}} cho bản cũ. Nhờ vậy một transaction đang đọc không phải chờ transaction đang ghi, và ngược lại. Cái giá phải trả là bảng phình ra (bloat) và cần VACUUM dọn — đó là chủ đề của một câu khác.

**Snapshot** (ảnh chụp) là "danh sách những transaction đang chạy" tại thời điểm một câu lệnh bắt đầu. Một bản chỉ **nhìn thấy được** nếu {{xmin}} đã commit trước snapshot, và {{xmax}} chưa commit tại thời điểm đó (hoặc {{xmax}} chính là transaction của mình).
- **READ COMMITTED**: mỗi câu lệnh chụp một ảnh mới. Câu thứ hai trong cùng transaction thấy dữ liệu đã commit sau câu thứ nhất.
- **REPEATABLE READ**: chỉ chụp một ảnh ở **câu lệnh đầu tiên** (không phải lúc {{BEGIN}}), các câu sau dùng lại ảnh đó.

### Kịch bản: kho còn 1.000, hai request cùng trừ 600
~~~text
Thời điểm  Session A (READ COMMITTED)                 Session B (READ COMMITTED)
t0         BEGIN; SELECT qty -> 1000
t1                                             BEGIN; SELECT qty -> 1000
t2                                             UPDATE ... - 600 -> qty = 400 (chưa commit)
t3         UPDATE stock SET qty = qty - 600
           WHERE sku = 'SKU1' AND qty >= 600
           -> gặp bản mới của B -> chờ
t4                                             COMMIT
t5         A đọc lại bản mới (400), chạy lại điều kiện
           WHERE: 400 >= 600 SAI -> bỏ dòng này, 0 row
~~~

Với đoạn code đọc-rồi-ghi đè, dòng thời gian là:
~~~text
A: SELECT qty -> 1000      B: SELECT qty -> 1000
A: tính 1000-600 = 400     B: tính 1000-600 = 400
A: UPDATE qty = 400        B: UPDATE qty = 400
Kết quả: 400  -> mất một lần trừ 600 (kết quả lẽ ra là -200, còn nhận được 400)
~~~

### EvalPlanQual chạy từng bước như thế nào
1. **Tìm dòng**: câu UPDATE dùng index (hoặc seq scan) tìm bản hiện hành của {{sku}}, thấy {{xmax = 0}} nên tưởng có thể ghi ngay.
2. **Phát hiện xung đột**: nếu dòng đó vừa bị một transaction khác UPDATE nhưng chưa COMMIT, PostgreSQL không được phép ghi đè lên bản chưa commit. Nó đặt hàng chờ trên row lock của dòng đó.
3. **Chờ và tỉnh dậy**: khi B COMMIT, A được đánh thức. Lúc này bản A định sửa (qty = 1000) đã bị đánh dấu {{xmax}}, tức là đã cũ.
4. **Đọc lại (recheck)**: thay vì dùng giá trị trong snapshot cũ, EPQ đọc **bản mới nhất** (qty = 400) và **chạy lại điều kiện WHERE của chính câu UPDATE** trên bản đó. Nếu điều kiện không còn đúng thì dòng bị bỏ qua, không báo lỗi. Nếu còn đúng thì phép tính chạy trên 400.
5. **COMMIT**: A ghi bản mới dựa trên 400.

Vì sao phải làm bước 4? Vì giữa lúc A đọc và lúc A được phép ghi, dữ liệu đã đổi. Nếu vẫn ghi đè, A sẽ "hồi sinh" một giá trị cũ — đúng là lost update. EPQ biến câu UPDATE thành "đọc bản mới nhất rồi mới quyết định", nên phép trừ tương đối luôn đúng.

Điều này áp dụng cho {{UPDATE}}, {{DELETE}}, {{SELECT ... FOR UPDATE}} và {{SELECT ... FOR SHARE}}. Nó **không** áp dụng cho câu đọc thường (không có lock) — câu đọc thường vẫn thấy snapshot cũ theo đúng isolation level.

### Vì sao ở REPEATABLE READ lại là lỗi 40001
Ở REPEATABLE READ, transaction đã hứa "mọi câu lệnh đều thấy cùng một ảnh". Khi A tỉnh dậy và thấy dòng đã bị B sửa sau snapshot, nếu A âm thầm update thì kết quả không thể giải thích bằng bất kỳ thứ tự tuần tự nào của các transaction — đó là **serialization anomaly**. PostgreSQL chọn cách an toàn: hủy câu lệnh với {{ERROR: could not serialize access due to concurrent update}}, SQLSTATE {{40001}} (serialization_failure). Ứng dụng phải bắt và retry; xem câu về retry để biết đặt retry ở đâu cho đúng.

### Code Java: trừ kho có điều kiện
~~~java
// jdbc.update trả về số dòng bị thay đổi; 0 nghĩa là không đủ hàng.
int updated = jdbc.update("""
    UPDATE stock SET qty = qty - ?, version = version + 1
    WHERE sku = ? AND qty >= ?
    """, qty, sku, qty);

if (updated == 0) {
    // hoặc không tồn tại, hoặc tồn kho không đủ: cùng một thông điệp để không lộ dữ liệu
    throw new ResponseStatusException(HttpStatus.CONFLICT, "Không đủ tồn kho: " + sku);
}
~~~

Điểm quan trọng: **luôn kiểm tra số dòng bị ảnh hưởng**. Câu UPDATE cú pháp đúng không có nghĩa là nó đã trừ được hàng. Trong ví dụ trên, request thứ hai nhận 0 dòng và phải trả 409 cho khách, chứ không được báo "đặt hàng thành công".

### Bảng so sánh các cách chống lost update
| Cách | Cơ chế | Khi nào dùng |
|---|---|---|
| UPDATE tương đối có điều kiện | DB đọc và ghi trong một câu, EPQ bảo vệ | Mặc định cho số lượng, số dư, lượt dùng |
| {{SELECT ... FOR UPDATE}} | Khóa dòng tới hết transaction | Cần đọc nhiều trường, tính toán phức tạp rồi ghi |
| Cột version (optimistic) | {{UPDATE ... WHERE version = ?}}, 0 dòng thì retry | Ít tranh chấp, không muốn giữ lock lâu |
| SERIALIZABLE | SSI phát hiện cả xung đột đọc–ghi | Có ràng buộc liên nhiều dòng, chấp nhận retry |

### Lỗi hay gặp trên production
- **Hibernate dirty checking**: {{entity.setQty(entity.getQty() - 600)}} rồi flush sẽ sinh {{UPDATE ... SET qty = 400}}, tức ghi giá trị tuyệt đối. Đây là lost update kinh điển dù bạn đang ở READ COMMITTED. Cách sửa: dùng bulk update {{@Modifying @Query("UPDATE Stock s SET s.qty = s.qty - :n WHERE ...")}} hoặc thêm {{@Version}}.
- **Code sinh tự động**: MyBatis/JPA repository thường sinh câu update ghi giá trị tuyệt đối (qty bằng đúng giá trị truyền vào) — không có điều kiện {{qty >= n}}.
- **Kiểm tra ở Java rồi update**: {{if (qty >= n) update}} vẫn có khe hở giữa đọc và ghi; điều kiện phải nằm trong câu UPDATE.
- **Giữ transaction mở khi gọi HTTP**: row lock bị giữ suốt thời gian gọi mạng, request khác xếp hàng dài.
- **Quên kiểm tra affected rows**: 0 dòng bị hiểu là thành công, khách nhận xác nhận nhưng kho không trừ.

### Ví dụ đời thực
Một sàn thương mại điện tử chạy flash sale: SKU hot còn 5.000 sản phẩm, 1.200 request trừ kho trong 8 phút, mỗi request trừ 1. Bản đầu dùng "đọc rồi ghi đè": cuối phiên còn -37, tức oversell 37 đơn, bộ phận chăm sóc phải liên hệ 37 khách để hủy. Chuyển sang UPDATE có điều kiện {{qty >= 1}} và kiểm tra affected rows: sau hai tuần không còn oversell; p95 của câu update là 1,8 ms; số lỗi 40001 bằng 0 vì hệ chạy READ COMMITTED; deadlock còn 3/ngày do hai luồng cập nhật nhiều SKU theo thứ tự khác nhau, xử lý bằng chuẩn hoá thứ tự {{ORDER BY sku}}.

### Trả lời mẫu khi phỏng vấn
"PostgreSQL ở READ COMMITTED dùng MVCC: mỗi UPDATE tạo một bản mới và bản cũ bị đánh dấu xmax. Khi câu UPDATE gặp dòng vừa bị transaction khác sửa, nó chờ, rồi dùng cơ chế EvalPlanQual đọc lại bản mới nhất và kiểm tra lại điều kiện WHERE, nên phép trừ tương đối luôn trừ trên số hiện tại. Nếu ứng dụng đọc số dư về Java rồi ghi đè bằng giá trị tuyệt đối, database không biết đó là số cũ nên vẫn ghi đè, và hai request cùng trừ sẽ mất một lần trừ. Ở REPEATABLE READ, transaction đã hứa một snapshot cố định, nên khi dòng bị sửa sau snapshot, PostgreSQL không âm thầm ghi đè mà báo lỗi 40001 để ứng dụng retry. Vì vậy tôi luôn viết điều kiện ngay trong câu UPDATE, ví dụ WHERE qty >= n, và kiểm tra số dòng bị ảnh hưởng; nếu bằng 0 thì trả 409 chứ không báo thành công. Tôi tránh ghi giá trị tuyệt đối từ Java, và khi cần tính toán nhiều bước thì dùng SELECT FOR UPDATE để khóa dòng trong suốt transaction."

> Senior tip: hãy coi "số dòng bị ảnh hưởng" là một phần của hợp đồng API. Một câu UPDATE trả về 0 dòng không phải là "không có gì xảy ra" — nó là câu trả lời "điều kiện không còn đúng", và thường đó mới là thông tin nghiệp vụ quan trọng nhất.
`,
  follow: [
    'Ở READ COMMITTED, SELECT ... FOR UPDATE sau khi chờ lock sẽ trả về bản mới nhất hay bản trong snapshot cũ? Vì sao?',
    'Vì sao REPEATABLE READ không chặn được lost update nếu ứng dụng vẫn ghi giá trị tuyệt đối, và khi đó nó báo lỗi gì?',
    'Nếu một transaction UPDATE 10 SKU theo thứ tự khác nhau thì có nguy cơ gì, và bạn chuẩn hoá thứ tự bằng cách nào?'
  ],
  tags: ['EvalPlanQual', 'EPQ', 'lost update', 'MVCC', 'READ COMMITTED', 'REPEATABLE READ', '40001', 'affected rows']
},
{
  id: 'sql-070',
  topic: 'sql',
  level: 'senior',
  q: 'Bốn mức row lock của PostgreSQL (từ {{FOR UPDATE}} đến {{FOR KEY SHARE}}) khác nhau ở đâu, và gây bẫy gì khi dùng thật (INSERT bảng con khóa dòng cha, FK thiếu index, {{FOR UPDATE}} với {{GROUP BY}}, {{SKIP LOCKED}} nhận thiếu job)?',
  a: `**Tóm tắt:** PostgreSQL có bốn mức row lock: {{FOR UPDATE}} mạnh nhất (chặn mọi lock khác), {{FOR NO KEY UPDATE}} (mặc định của câu UPDATE thường), {{FOR SHARE}} (khóa chia sẻ, chặn ghi), {{FOR KEY SHARE}} (yếu nhất, chỉ chặn đổi/xóa khóa). Câu {{INSERT}} vào bảng con phải lấy {{FOR KEY SHARE}} trên dòng cha để khóa cha không bị xóa trong lúc kiểm tra. {{FOR UPDATE}} không dùng được với {{GROUP BY}}, {{DISTINCT}}, aggregate, {{UNION}} hay window function vì kết quả không còn ánh xạ 1-1 với dòng bảng. {{SKIP LOCKED}} bỏ qua dòng đang bị khóa, và vì PostgreSQL chỉ khóa đủ số dòng cần trả về, worker có thể nhận ít hơn {{LIMIT}} nếu row bị sửa/ xóa trong lúc chờ — nên phải lặp cho tới khi hết job.

### Row lock là gì
Row lock là một dấu đánh dấu trên một bản (tuple) trong bảng: "transaction này đang giữ bản này, transaction khác muốn ghi phải chờ". Nó **không** chặn câu đọc thường ({{SELECT}} không có lock), vì câu đọc chỉ cần snapshot. Lock được nhả khi transaction COMMIT/ROLLBACK hoặc khi rollback tới savepoint.

Có bốn mức, khác nhau ở chỗ **mức nào xung đột với mức nào**:

| Mức | Chặn gì | Ai thường dùng |
|---|---|---|
| {{FOR KEY SHARE}} | Chặn {{FOR UPDATE}} và UPDATE/DELETE làm đổi khóa | Trigger khóa ngoại khi INSERT/UPDATE dòng con |
| {{FOR SHARE}} | Chặn ghi (UPDATE/DELETE) và {{FOR UPDATE}}/{{FOR NO KEY UPDATE}} | Khóa chia sẻ để đọc ổn định trong transaction |
| {{FOR NO KEY UPDATE}} | Chặn {{FOR UPDATE}}, {{FOR NO KEY UPDATE}}, {{FOR SHARE}}; **không** chặn {{FOR KEY SHARE}} | Mặc định của câu UPDATE không đổi khóa |
| {{FOR UPDATE}} | Chặn tất cả các mức còn lại | Khi cần độc quyền trên dòng |

Bảng xung đột (X là xung đột, trống là tương thích):
| Yêu cầu ↓ / Đang giữ → | KEY SHARE | SHARE | NO KEY UPDATE | UPDATE |
|---|---|---|---|---|
| {{FOR KEY SHARE}} | | | | X |
| {{FOR SHARE}} | | | X | X |
| {{FOR NO KEY UPDATE}} | | X | X | X |
| {{FOR UPDATE}} | X | X | X | X |

Điểm cần nhớ: câu **UPDATE thường** chỉ lấy {{FOR NO KEY UPDATE}}, nên nó **không** chặn {{FOR KEY SHARE}}. Đây là lý do một luồng INSERT vào bảng con vẫn chạy được khi dòng cha đang bị UPDATE một cột không phải khóa. Ngược lại, nếu câu UPDATE làm đổi chính cột khóa (ví dụ đổi {{id}} hay {{email}} có unique index dùng cho khóa ngoại), nó phải lấy {{FOR UPDATE}}, mạnh hơn, và sẽ chặn INSERT con.

### Vì sao INSERT vào bảng con khoá dòng cha
PostgreSQL không có "khóa ngoại vật lý" như một con trỏ; nó dùng **trigger** {{RI_FKey_check_ins}}: trước khi chèn dòng con, trigger kiểm tra dòng cha có tồn tại không. Giữa lúc kiểm tra và lúc transaction con COMMIT, dòng cha có thể bị xóa bởi transaction khác. Để chặn khe hở đó, trigger lấy {{FOR KEY SHARE}} trên dòng cha: nếu ai đó muốn xóa hoặc đổi khóa dòng cha, họ phải chờ tới khi transaction con kết thúc. Đây là **khóa chia sẻ**, nên nhiều transaction con có thể cùng chèn vào một dòng cha mà không chặn nhau.

Khi **xóa hoặc đổi khóa** dòng cha, PostgreSQL phải kiểm tra bảng con còn dòng nào tham chiếu không. Câu kiểm tra đó cần index trên cột khóa ngoại của bảng con; nếu không có, nó là **seq scan toàn bảng con** cho mỗi lần xóa/đổi khóa ở cha. Với bảng con 200 triệu dòng, một câu {{DELETE FROM customer WHERE id = ?}} có thể quét hàng trăm nghìn trang chỉ để trả lời "không có đơn nào". Vì vậy quy tắc thực hành: **luôn tạo index cho cột khóa ngoại** (và cho cặp khóa nếu khóa ngoại là composite).

### FOR UPDATE không dùng được với cái gì
PostgreSQL trả lỗi {{FOR UPDATE is not allowed with ...}} khi câu lệnh có {{GROUP BY}}, {{DISTINCT}}, {{HAVING}}, aggregate, {{UNION}}/{{INTERSECT}}/{{EXCEPT}}, hoặc window function. Lý do: sau các bước đó, một dòng kết quả có thể được tạo từ nhiều dòng bảng, hoặc là một con số tổng hợp — không còn ánh xạ 1-1 để "khóa dòng nguồn". Cách xử lý: khóa trong CTE hoặc subquery rồi mới group ở ngoài.

~~~sql
WITH picked AS (
    SELECT id FROM job
    WHERE status = 'PENDING'
    ORDER BY priority, id
    LIMIT 10
    FOR UPDATE SKIP LOCKED
)
SELECT j.*, count(*) OVER () AS total
FROM job j JOIN picked p ON p.id = j.id;
~~~

Ngoài ra: {{FOR UPDATE}} chỉ khóa **dòng đang tồn tại**; nó không có "gap lock" như InnoDB của MySQL, nên hai câu {{INSERT ... WHERE NOT EXISTS}} vẫn có thể cùng thành công. Muốn chống kiểu đó phải dùng unique constraint, advisory lock, hoặc SERIALIZABLE. Và {{FOR UPDATE}} trên bảng lớn sẽ khóa toàn bộ số dòng trả về, làm tăng WAL và bloat — đừng dùng nó cho câu báo cáo.

### SKIP LOCKED và cái bẫy LIMIT
{{SKIP LOCKED}} bỏ qua ngay những dòng đang bị transaction khác giữ, thay vì chờ. PostgreSQL dừng lấy khóa khi đã đủ số dòng cần trả về cho {{LIMIT}}; nếu một dòng thỏa điều kiện tại snapshot nhưng bị sửa/xóa sau khi chờ lock nên không còn thỏa, nó sẽ **không được trả về** dù đã được đếm. Kết quả là một lần claim có thể trả về ít hơn {{LIMIT}}. Vì vậy code phải lặp cho tới khi không còn job, đừng giả định "gọi một lần là đủ N".

~~~java
// Lặp claim cho tới khi không còn job pending; mỗi vòng là một transaction ngắn.
int batch = 10;
List<Long> ids;
do {
    ids = jdbc.queryForList("""
        WITH picked AS (
            SELECT id FROM job
            WHERE status = 'PENDING' AND run_after <= now()
            ORDER BY priority, id
            LIMIT 10
            FOR UPDATE SKIP LOCKED
        )
        UPDATE job j
        SET status = 'RUNNING', owner = ?, lease_until = now() + interval '30 seconds'
        FROM picked WHERE j.id = picked.id
        RETURNING j.id
        """, Long.class, workerId);

    process(ids);                 // xử lý NGOÀI transaction, sau khi đã commit
    batch = ids.size();
} while (batch == 10 && !Thread.currentThread().isInterrupted());
~~~

{{NOWAIT}} là lựa chọn khác: nếu không lấy được lock ngay, câu lệnh báo lỗi {{55P03}} (lock_not_available) thay vì chờ. Dùng cho API cần phản hồi ngay, ví dụ nút "Đặt chỗ" không muốn treo 30 giây.

### Lỗi hay gặp trên production
- **Khóa cả câu báo cáo**: viết {{SELECT ... FOR UPDATE}} cho danh sách 10 triệu dòng chỉ để "cho chắc" — khóa và WAL tăng vọt, autovacuum không theo kịp.
- **Quên index khóa ngoại**: xóa cha chậm hàng giây, và trong lúc đó giữ lock trên cha, làm nghẽn cả luồng con.
- **SKIP LOCKED mà không có lease**: worker nhận job rồi crash, job kẹt trạng thái RUNNING mãi.
- **Dùng {{FOR UPDATE}} để chống INSERT trùng**: nó không khóa dòng chưa tồn tại; phải dùng unique constraint.
- **{{FOR UPDATE}} + ORDER BY**: thứ tự trả về có thể đổi nếu cột sắp xếp bị cập nhật trong lúc chờ lock. Cách an toàn: khóa trong subquery/CTE rồi {{ORDER BY}} ở truy vấn ngoài.

### Ví dụ đời thực
Một hệ thống gửi thông báo có 5 worker, mỗi vòng claim 10 job. Bảng job 1,2 triệu bản ghi/ngày. Bản đầu dừng vòng lặp ngay khi nhận được ít hơn 10 job; vì tranh chấp SKIP LOCKED, mỗi worker chỉ nhận 2–3 job rồi dừng, queue depth tăng 20.000 sau một giờ. Chuyển sang vòng lặp {{do-while}} cho tới khi thật sự hết pending, và thêm lease 30 giây + cột owner: queue ổn định ở mức dưới 100, p95 thời gian claim là 12 ms, không có job trùng trong hai tuần.

### Trả lời mẫu khi phỏng vấn
"PostgreSQL có bốn mức row lock. FOR UPDATE mạnh nhất, chặn mọi mức khác; FOR NO KEY UPDATE là mức mặc định của UPDATE thường, nó không chặn FOR KEY SHARE; FOR SHARE là khóa chia sẻ, chặn ghi; FOR KEY SHARE yếu nhất, chủ yếu do trigger khóa ngoại dùng để giữ khóa cha không bị xóa trong lúc kiểm tra dòng con. Vì vậy INSERT vào bảng con làm cha bị khóa KEY SHARE, và nếu cột khóa ngoại ở con không có index thì câu kiểm tra khi xóa cha phải quét toàn bảng con, rất chậm. Tôi không dùng FOR UPDATE với GROUP BY, DISTINCT hay UNION vì kết quả không còn ánh xạ với dòng nguồn; tôi khóa trong CTE rồi mới group. Với queue tôi dùng SKIP LOCKED để worker không chờ nhau, nhưng luôn chạy vòng lặp vì một lần claim có thể nhận ít hơn LIMIT do row bị sửa khi đang chờ. Tôi cũng luôn có lease và owner để worker crash không làm job kẹt, và theo dõi queue depth cùng oldest pending."

> Senior tip: row lock là công cụ, không phải mục tiêu. Trước khi viết {{FOR UPDATE}}, hãy hỏi "có cách nào để database tự bảo vệ bằng unique constraint hoặc điều kiện UPDATE không?" — thường câu trả lời là có, và nó rẻ hơn khóa rất nhiều.
`,
  follow: [
    'Câu UPDATE của bạn làm đổi một cột có unique index dùng cho khóa ngoại: nó lấy mức lock nào, và điều đó ảnh hưởng gì tới INSERT ở bảng con?',
    'Vì sao FOR UPDATE không chống được hai request cùng INSERT một bản ghi mới, và ba cách khắc phục là gì?',
    'SKIP LOCKED ở REPEATABLE READ có an toàn không, và vì sao queue thường chạy READ COMMITTED?'
  ],
  tags: ['FOR UPDATE', 'FOR NO KEY UPDATE', 'FOR SHARE', 'FOR KEY SHARE', 'SKIP LOCKED', 'NOWAIT', 'foreign key', 'row lock', 'LIMIT']
},
{
  id: 'sql-071',
  topic: 'sql',
  level: 'senior',
  q: 'Sáu instance cùng chạy cron đối soát ví mỗi phút: bạn dùng advisory lock PostgreSQL thế nào để chỉ một instance chạy, và cần lưu ý gì (lock session hay transaction, rò rỉ trên HikariCP, key, deadlock, khi nào không dùng)?',
  a: `**Tóm tắt:** Advisory lock là "ổ khóa do ứng dụng tự đặt tên": database không biết nó bảo vệ dữ liệu nào, chỉ giữ và nhả theo yêu cầu. Có hai mức: **session** (giữ tới khi unlock hoặc hết kết nối) và **transaction** (tự nhả khi COMMIT/ROLLBACK). Cho cron nhiều instance, cách an toàn nhất là {{pg_try_advisory_xact_lock}} trong đúng transaction làm việc, hoặc {{pg_try_advisory_lock}} + {{finally unlock}} trên một connection cố định. Lock có phạm vi **theo database** (không theo schema), nằm trong shared memory nên có giới hạn số lượng, và **có** tham gia deadlock detection như lock thường. Không dùng advisory lock cho bất biến ở mức dòng — hãy dùng unique constraint hoặc row lock.

### Advisory lock là gì
Hãy tưởng tượng một ổ khóa treo trên cửa: bạn tự đặt tên ổ khóa, database chỉ giữ chìa và trao khi được yêu cầu. Nó **không** gắn với một dòng nào trong bảng, không tạo dead tuple, không cần bảng cờ. Ứng dụng tự quy ước: "ai giữ khóa tên {{recon-2026-11-14}} thì được chạy đối soát ngày đó". Các tình huống hợp:
- **Leader election cho cron**: nhiều pod cùng chạy, chỉ một pod làm việc.
- **Khóa migration**: hai lần deploy cùng chạy {{ALTER TABLE}} một lúc.
- **Khóa nghiệp vụ theo thực thể**: "mỗi hồ sơ chỉ một luồng xử lý", khi không muốn tạo bảng lock riêng.

### Hai mức khóa
| Hàm | Mức | Chờ nếu bị giữ? | Nhả khi nào |
|---|---|---|---|
| {{pg_advisory_lock(key)}} | session | Có, chờ vô hạn | unlock hoặc hết session |
| {{pg_try_advisory_lock(key)}} | session | Không, trả true/false | unlock hoặc hết session |
| {{pg_advisory_unlock(key)}} | session | Không | trả true nếu nhả được |
| {{pg_advisory_unlock_all()}} | session | Không | nhả mọi lock của session |
| {{pg_advisory_xact_lock(key)}} | transaction | Có | COMMIT hoặc ROLLBACK |
| {{pg_try_advisory_xact_lock(key)}} | transaction | Không | COMMIT hoặc ROLLBACK |

Ba chi tiết dễ sai:
1. **Session lock sống qua rollback**: nếu transaction bị rollback, lock session **vẫn còn**. Nó chỉ mất khi hết kết nối hoặc gọi unlock.
2. **Re-entrant theo session**: một session xin lại khóa nó đang giữ thì **luôn được**, và phải unlock đủ số lần mới thật sự nhả. Điều này làm bug rò rỉ khó thấy: session A giữ khóa, xin lại lần nữa vẫn true, nhưng session B vẫn bị chặn.
3. **Phạm vi là database**, không phải schema hay bảng. Hai schema khác nhau dùng cùng số key sẽ tranh nhau.

Key có hai dạng: một số {{bigint}} (64 bit) hoặc cặp hai số {{int4}}. Dùng cặp hai số cho gọn và đỡ trùng: số thứ nhất là **namespace** (ví dụ 7001 cho cron đối soát), số thứ hai là **id nghiệp vụ**. Nếu chỉ dùng {{hashtext('recon:' || id)}} thì hai chuỗi khác nhau vẫn có thể cho cùng một hash — hiếm nhưng có thật, và hậu quả là hai công việc không liên quan chặn nhau.

### Code Java: cron nhiều instance
~~~java
@Component
public class ReconciliationScheduler {

    private static final int NS_RECON = 7001;

    private final JdbcTemplate jdbc;
    private final ReconciliationService service;

    @Scheduled(fixedDelayString = "\${recon.interval-ms:60000}")
    public void run() {
        LocalDate day = LocalDate.now();
        int key = Math.floorMod(day.toEpochDay(), Integer.MAX_VALUE);
        // try: không chờ; false nghĩa là instance khác đang chạy
        Boolean got = jdbc.queryForObject(
            "SELECT pg_try_advisory_lock(?, ?)", Boolean.class, NS_RECON, key);
        if (!Boolean.TRUE.equals(got)) return;

        try {
            service.reconcile(day);
        } finally {
            // bắt buộc: nếu quên, connection trả về pool vẫn giữ khóa
            jdbc.queryForObject("SELECT pg_advisory_unlock(?, ?)", Boolean.class, NS_RECON, key);
        }
    }
}
~~~

Một biến thể tốt hơn cho công việc có transaction: {{pg_try_advisory_xact_lock}} ngay trong transaction. Khi transaction COMMIT hoặc ROLLBACK, lock tự nhả, không thể quên. Nhược điểm: phải giữ transaction mở suốt lúc làm việc, nên chỉ hợp với công việc ngắn.

### Vì sao lock session trên HikariCP dễ rò rỉ
HikariCP **tái sử dụng connection**: một connection vật lý phục vụ nhiều request. Nếu bạn gọi {{pg_advisory_lock}} trên connection đó rồi trả connection về pool mà không unlock, lock **vẫn còn** và bị gắn với connection. Ba hậu quả:
1. Instance khác không bao giờ lấy được khóa, cron "chết" âm thầm cho tới khi connection bị đóng.
2. Nếu sau này connection đó được dùng lại, session **vẫn giữ khóa**, và vì re-entrant nên {{pg_try_advisory_lock}} trả true ngay cả khi thực tế chưa ai được phép chạy.
3. Rất khó phát hiện: chỉ nhìn vào {{pg_locks}} mới thấy.

Vì vậy: hoặc luôn {{try/finally unlock}} (kể cả khi có exception), hoặc dùng biến thể xact, hoặc dùng một connection riêng không thuộc pool và đóng nó trong {{finally}} (đóng connection sẽ nhả mọi lock session).

### Deadlock và giới hạn
Advisory lock nằm trong lock manager như lock thường, nên **deadlock detector vẫn hoạt động**: nếu hai transaction giữ chéo hai advisory key, một bên bị hủy với {{40P01}}. Đừng nghĩ "advisory lock nên không bao giờ deadlock".

Lock nằm trong shared memory, kích thước phụ thuộc {{max_locks_per_transaction}} và {{max_connections}}. Hàng nghìn lock là bình thường; hàng triệu lock (ví dụ lock theo từng user) có thể làm cạn bộ nhớ lock và khiến **mọi** lock bị từ chối. Muốn theo dõi: {{SELECT locktype, objid, mode, granted, pid FROM pg_locks WHERE locktype = 'advisory';}}

### Khi nào KHÔNG nên dùng
- **Bảo vệ bất biến dữ liệu ở mức dòng**: dùng unique constraint hoặc {{SELECT ... FOR UPDATE}}. Advisory lock không ngăn được người khác ghi trực tiếp bằng SQL.
- **Thay cho hàng đợi job**: không có trạng thái, không có lease, không có retry; dùng bảng job + {{SKIP LOCKED}}.
- **Khoảng thời gian dài**: nếu công việc chạy 10 phút mà bạn giữ lock session, các instance khác sẽ bỏ qua cron 10 lần liên tiếp. Nên thiết kế để lần chạy sau bỏ qua (idempotent theo mốc thời gian) thay vì chờ.
- **Khi cần nhiều lock theo từng thực thể với số lượng lớn**: xem xét bảng lock chuyên dụng hoặc Redis, vì shared memory có giới hạn.

### Ví dụ đời thực
Một hệ thống ví điện tử có 6 instance chạy cron đối soát lúc 00:00. Mỗi lần chạy ghi 1.200 dòng vào bảng đối soát. Khi cả 6 instance cùng chạy, mỗi ngày sinh 7.200 dòng, trong đó 6.000 dòng trùng, khiến báo cáo cuối ngày sai và phải đối soát tay. Thêm {{pg_try_advisory_xact_lock}} với namespace riêng và key là ngày: chỉ một instance chạy, 1.200 dòng/ngày, sai số về 0. Sau đó phát hiện một lần deploy bị crash giữa transaction; nhờ lock xact, lock tự nhả khi connection đóng, cron của ngày hôm sau vẫn chạy đúng.

### Trả lời mẫu khi phỏng vấn
"Advisory lock là khóa do ứng dụng tự đặt tên, database chỉ giữ và nhả, không gắn với dòng nào. Tôi dùng nó cho leader election của cron nhiều instance và cho khóa migration. Với cron tôi thích biến thể transaction: pg_try_advisory_xact_lock trong đúng transaction làm việc, vì nó tự nhả khi commit hoặc rollback, không thể quên. Nếu buộc phải dùng lock session, tôi luôn try/finally unlock, vì HikariCP tái sử dụng connection: quên unlock thì connection trả về pool vẫn giữ khóa, instance khác bị chặn âm thầm, và vì khóa là re-entrant nên lần sau xin lại vẫn thấy true. Tôi dùng cặp hai int gồm namespace và id để tránh trùng hash, theo dõi bằng pg_locks, và nhớ rằng advisory lock vẫn có thể deadlock nên phải chuẩn hoá thứ tự lấy khóa. Tôi không dùng nó để bảo vệ dữ liệu ở mức dòng; việc đó là của unique constraint hoặc SELECT FOR UPDATE."

> Senior tip: với cron nhiều instance, hãy thiết kế để "chạy hai lần cũng không sao" trước khi nghĩ tới khóa. Khóa chỉ giảm tải; idempotency mới là thứ giữ cho dữ liệu đúng khi lock bị rò rỉ hoặc instance bị kill giữa lúc chạy.
`,
  follow: [
    'pg_advisory_xact_lock và pg_advisory_lock khác nhau ở điểm nào khi transaction bị rollback, và vì sao điều đó quan trọng với connection pool?',
    'Hai advisory key khác nhau có thể trả về cùng một giá trị không, và bạn thiết kế key thế nào để giảm rủi ro?',
    'Nếu cron chạy 30 giây nhưng có instance giữ lock 10 phút vì bị treo, hệ thống sẽ hành xử ra sao và bạn đặt timeout ở đâu?'
  ],
  tags: ['advisory lock', 'pg_advisory_lock', 'pg_advisory_xact_lock', 'leader election', 'cron', 'HikariCP', 'pg_locks', 'deadlock']
},
{
  id: 'sql-072',
  topic: 'sql',
  level: 'lead',
  q: 'Transaction REPEATABLE READ chạy báo cáo mở từ 9:00 đến 17:00 chưa commit, bảng 2 tỷ dòng bloat 40 GB. Vì sao transaction chỉ đọc lại chặn VACUUM, và bạn phát hiện, phòng thủ thế nào (timeout, isolation cho báo cáo)?',
  a: `**Tóm tắt:** VACUUM chỉ được xóa một bản (tuple) khi **không còn snapshot nào có thể nhìn thấy nó**. Một transaction REPEATABLE READ giữ snapshot từ câu lệnh đầu tiên tới lúc COMMIT/ROLLBACK; dù nó chỉ đọc và sau đó nằm im, snapshot vẫn còn, nên mọi bản mới hơn đều "có thể còn cần" và VACUUM phải để lại. Đó là **snapshot horizon**, theo dõi qua {{backend_xmin}} trong {{pg_stat_activity}}. Phòng thủ gồm: đặt timeout cho câu lệnh, cho trạng thái idle in transaction, cho cả transaction (PostgreSQL 17), chuyển báo cáo sang read replica, và theo dõi cảnh báo theo tuổi transaction.

### Vì sao VACUUM không xóa được bản cũ
Nhắc lại MVCC: UPDATE chèn bản mới, đánh dấu {{xmax}} cho bản cũ. Bản cũ thành **dead tuple** khi không còn transaction nào có thể nhìn thấy nó. VACUUM (hoặc autovacuum) đi tìm các dead tuple đó để dọn.

Nhưng "không còn ai nhìn thấy" được xác định bằng một mốc gọi là **OldestXmin**: id transaction nhỏ nhất mà **bất kỳ** snapshot đang hoạt động nào cũng có thể cần. Mọi bản có {{xmin >= OldestXmin}} đều phải giữ lại, vì một snapshot đang mở có thể vẫn nhìn thấy nó. Nguồn của OldestXmin gồm:
- Transaction đang chạy (kể cả chỉ đọc), theo dõi qua {{backend_xmin}} trong {{pg_stat_activity}}.
- Transaction prepared hai pha chưa commit ({{pg_prepared_xacts}}).
- Replication slot trên standby (nếu dùng hot standby feedback).
- Một số cấu hình khác như {{old_snapshot_threshold}}.

Hệ quả: một transaction mở lúc 9:00 giữ OldestXmin tại thời điểm đó; mọi UPDATE từ 9:00 tới 17:00 tạo ra bản mới, còn bản cũ không xóa được. Tới 18:00, bảng phình 40 GB, index cũng phình theo, autovacuum chạy nhưng "quét mãi không giảm", cache hit ratio giảm, p95 tăng.

### Vì sao chỉ đọc cũng giữ snapshot
REPEATABLE READ chụp snapshot ở **câu lệnh đầu tiên**, không phải lúc {{BEGIN}}. Nếu code mở transaction lúc 9:00, chạy một câu {{SELECT}} nhỏ, rồi rẽ sang nhánh không dùng database và quên {{commit}}/{{rollback}}, transaction vẫn mở. Trong {{pg_stat_activity}}, trạng thái của nó là {{idle in transaction}} — kết nối vẫn giữ, snapshot vẫn còn, OldestXmin vẫn bị chặn. Đây là bug rất phổ biến trong code dùng {{TransactionTemplate}} hoặc {{EntityManager}} mà quên đóng, hoặc gọi HTTP ở giữa transaction rồi chờ đối tác.

### Câu SQL phát hiện
~~~sql
-- 1. Ai đang giữ snapshot lâu nhất?
SELECT pid, state,
       now() - xact_start AS tx_age,
       now() - state_change AS state_age,
       age(backend_xmin) AS xmin_age,
       left(query, 80) AS query
FROM pg_stat_activity
WHERE backend_xmin IS NOT NULL
ORDER BY xact_start
LIMIT 20;

-- 2. Transaction prepared hai pha chưa commit (cũng giữ snapshot)
SELECT gid, prepared, owner, database FROM pg_prepared_xacts;

-- 3. Bảng nào nhiều dead tuple nhất?
SELECT relname, n_live_tup, n_dead_tup,
       last_vacuum, last_autovacuum
FROM pg_stat_user_tables
ORDER BY n_dead_tup DESC
LIMIT 10;

-- 4. Autovacuum đang chạy tới đâu (PostgreSQL 12+)
SELECT * FROM pg_stat_progress_vacuum;
~~~

Tuổi {{xmin}} tính bằng số transaction đã chạy từ đó tới nay; ví dụ 380 triệu nghĩa là snapshot đã giữ rất lâu. Với bảng lớn, có thể dùng extension {{pgstattuple}} để đo phần trăm dead tuple chính xác hơn ước lượng trong {{pg_stat_user_tables}}.

### Các lớp phòng thủ
| Thiết lập | Hủy cái gì | Đặt ở đâu | Dùng khi |
|---|---|---|---|
| {{statement_timeout}} | Câu lệnh chạy quá lâu | role/database/session, {{SET LOCAL}} | Truy vấn ad-hoc, báo cáo |
| {{idle_in_transaction_session_timeout}} | **Session** idle trong transaction | role/database | Sau khi đọc xong mà quên commit |
| {{transaction_timeout}} (PostgreSQL 17) | Cả transaction chạy quá hạn | role/database | Batch/service có SLA |
| {{lock_timeout}} | Câu đang chờ lock | session | OLTP ghi cần fail nhanh |

Ba cái đầu khác nhau ở "hủy cái gì": {{statement_timeout}} hủy câu lệnh hiện tại (transaction bị đánh dấu lỗi, phải rollback); {{idle_in_transaction_session_timeout}} hủy **cả session** (HikariCP sẽ loại connection đó); {{transaction_timeout}} hủy cả transaction dù đang chạy hay đang idle. Với bug "quên đóng transaction", chỉ {{idle_in_transaction_session_timeout}} và {{transaction_timeout}} mới thật sự cứu.

### Đọc báo cáo: isolation nào?
- **READ COMMITTED**: mỗi câu một snapshot, không giữ lâu; báo cáo nhiều câu có thể thấy dữ liệu "không nhất quán" giữa các câu.
- **REPEATABLE READ**: một snapshot cho cả báo cáo, nhất quán hơn; nhưng giữ snapshot lâu nếu báo cáo chạy chậm.
- **SERIALIZABLE READ ONLY DEFERRABLE**: PostgreSQL chờ tới một thời điểm mà nó biết chắc có thể chạy tuần tự mà không xung đột, rồi mới bắt đầu. Hợp với báo cáo dài, vì nó không bị hủy do 40001; đổi lại phải chờ và chỉ dùng cho transaction **chỉ đọc**.

Nếu báo cáo chạy trên primary, cân nhắc chuyển sang read replica: snapshot trên replica không ảnh hưởng VACUUM của primary (nếu không bật hot standby feedback).

### Lỗi hay gặp
- **Gọi HTTP trong transaction**: transaction mở 800 ms chỉ để chờ đối tác, và giữ snapshot suốt thời gian đó.
- **{{REPEATABLE READ}} cho mọi thứ**: mặc định thành "mặc định an toàn" nhưng vô tình giữ snapshot lâu; hãy đặt theo từng use case.
- **Chỉ đặt {{statement_timeout}}**: nó không cứu được transaction idle sau khi câu lệnh đã xong.
- **Không theo dõi {{idle in transaction}}**: tới lúc bảng phình 40 GB mới biết, khi đó {{VACUUM FULL}} phải khóa bảng, còn {{pg_repack}} là lựa chọn online nhưng cần đĩa trống.
- **Bật hot standby feedback mà không hiểu**: standby báo cáo "tôi vẫn cần bản này" lên primary, khiến primary cũng không VACUUM được.

### Ví dụ đời thực
Một hệ thống phân phối có bảng {{events}} 2 tỷ dòng, 1,2 TB. Báo cáo doanh thu mở REPEATABLE READ lúc 9:00; do một nhánh code gọi API bên thứ ba và quên đóng transaction, snapshot bị giữ tới 17:00. Tới 18:00, dead tuple chiếm 40 GB (khoảng 3% bảng), index phình 2,1 lần, p95 truy vấn tăng từ 42 ms lên 380 ms, autovacuum chạy 12 giờ mà không giảm. Điều tra bằng câu {{pg_stat_activity}} ở trên thấy {{state = 'idle in transaction'}}, {{tx_age = 8 giờ}}. Sửa: đóng transaction ngay sau khi đọc, đặt {{idle_in_transaction_session_timeout = 60s}} ở role báo cáo, chuyển báo cáo sang replica, và thêm cảnh báo khi có transaction mở quá 5 phút. Sau ba ngày, dead tuple về dưới 1%, p95 về 48 ms.

### Trả lời mẫu khi phỏng vấn
"VACUUM chỉ xóa được bản khi không còn snapshot nào cần nó, và mốc đó là OldestXmin. Một transaction REPEATABLE READ giữ snapshot từ câu lệnh đầu tiên tới lúc commit, nên nếu nó chỉ đọc rồi nằm im, nó vẫn chặn VACUUM. Tôi phát hiện bằng pg_stat_activity: lọc backend_xmin khác null, xem tuổi transaction và trạng thái; idle in transaction là dấu hiệu rõ nhất. Tôi cũng xem pg_prepared_xacts và replication slot vì chúng cũng giữ snapshot. Phòng thủ của tôi gồm ba tầng: câu lệnh có statement_timeout; session có idle_in_transaction_session_timeout để đóng kết nối treo; và với PostgreSQL 17 tôi đặt transaction_timeout cho batch. Về isolation, báo cáo tôi chuyển sang read replica, hoặc dùng SERIALIZABLE READ ONLY DEFERRABLE nếu cần nhất quán và chỉ đọc. Tôi cũng không gọi HTTP trong transaction, và thêm cảnh báo khi transaction mở quá vài phút thay vì đợi bảng phình rồi mới xử lý."

> Senior tip: hãy coi "tuổi transaction" là một metric hạng nhất, ngang với CPU và số kết nối. Một transaction mở 8 tiếng không làm gì vẫn có thể gây sự cố lớn hơn một câu query chậm, vì nó âm thầm chặn dọn dẹp của cả database.
`,
  follow: [
    'Nếu transaction chỉ đọc ở READ COMMITTED thì có giữ snapshot lâu không, và vì sao khác với REPEATABLE READ?',
    'Hot standby feedback ảnh hưởng thế nào tới VACUUM trên primary, và bạn bật/tắt nó khi nào?',
    'VACUUM FULL và pg_repack khác nhau ở đâu, và vì sao không nên dùng VACUUM FULL cho bảng 2 tỷ dòng trên production?'
  ],
  tags: ['VACUUM', 'snapshot horizon', 'backend_xmin', 'OldestXmin', 'idle in transaction', 'bloat', 'statement_timeout', 'transaction_timeout', 'read replica']
},
{
  id: 'sql-073',
  topic: 'sql',
  level: 'senior',
  q: '8 service gọi nhau, lỗi serialization 40001 xảy ra ở service giữ transaction. Bạn đặt retry ở tầng nào để tránh retry chồng retry, và viết retry thế nào (exception Spring nào, vì sao ngoài {{@Transactional}}, ngân sách, jitter, idempotency key)?',
  a: `**Tóm tắt:** Chỉ nên retry ở **đúng một tầng** — tầng mở transaction. Nếu mỗi service đều retry, một request của khách có thể biến thành hàng chục lần gọi database (retry amplification) và làm sự cố nặng hơn. Spring dịch {{40001}} thành {{CannotSerializeTransactionException}}, {{40P01}} thành {{CannotAcquireLockException}}, {{55P03}} cũng thành {{CannotAcquireLockException}} (đều thuộc nhóm lỗi tạm thời). Retry phải nằm **ngoài** transaction: khi 40001 xảy ra, transaction đã bị đánh dấu lỗi, mọi câu sau sẽ nhận {{25P02}} (current transaction is aborted). Ngoài retry cần ngân sách, deadline, jitter, idempotency key và bốn metric để biết hệ thống đang retry mù hay retry có kiểm soát.

### Ba mã lỗi và exception Spring
| SQLSTATE | Tên | Nghĩa | Spring dịch thành |
|---|---|---|---|
| {{40001}} | serialization_failure | Xung đột serialize, thường ở REPEATABLE READ/SERIALIZABLE | {{CannotSerializeTransactionException}} (TransientDataAccessException) |
| {{40P01}} | deadlock_detected | Vòng chờ lock, PostgreSQL chọn victim | {{CannotAcquireLockException}} (PessimisticLockingFailureException) |
| {{55P03}} | lock_not_available | {{NOWAIT}} hoặc {{lock_timeout}} hết hạn | {{CannotAcquireLockException}} |

Ba cái này **tạm thời**: thử lại có thể thành công. Ngược lại, {{23505}} (unique_violation), {{23503}} (foreign_key_violation) là lỗi dữ liệu — retry vô ích và phải báo cho người dùng. Đừng viết {{catch (Exception e)}} rồi retry mọi thứ, vì nó retry cả lỗi vĩnh viễn.

### Vì sao retry trong transaction là vô ích
Khi PostgreSQL hủy câu lệnh vì 40001, nó **rollback toàn bộ transaction** (hoặc ít nhất đánh dấu transaction ở trạng thái aborted). Từ lúc đó, mọi câu lệnh trên connection đó trả về {{ERROR: current transaction is aborted, commands ignored until end of transaction block}} ({{25P02}}). Nếu bạn viết:
~~~java
@Transactional
public void transfer(TransferCommand cmd) {
    for (int i = 0; i < 3; i++) {
        try { doTransfer(cmd); return; }
        catch (CannotSerializeTransactionException e) { /* retry ngay */ }
    }
}
~~~
lần thử thứ hai sẽ không chạy được câu SQL nào, vì transaction đã chết. Retry phải bắt đầu bằng một **transaction mới**, tức là ở lớp ngoài proxy {{@Transactional}}, hoặc dùng {{TransactionTemplate}} để mỗi lần thử là một transaction riêng.

### Retry amplification: vì sao chỉ retry một tầng
~~~text
Client
  -> API Gateway (retry 3) 
       -> Order Service (retry 3) 
            -> Payment Service (retry 3) 
                 -> PostgreSQL
1 request của khách -> tối đa 27 lần chạm database
~~~
Nếu mỗi tầng đều retry, một xung đột nhỏ ở database bị nhân lên 27 lần. Khi database đang quá tải, retry làm nó quá tải hơn — hiện tượng **retry storm**. Nguyên tắc:
- Chỉ tầng **mở transaction** retry; các tầng trên không retry (hoặc chỉ retry lỗi mạng, không retry lỗi nghiệp vụ).
- **Retry budget**: ví dụ tối đa 10% số request được retry; vượt ngân sách thì fail nhanh.
- **Deadline**: truyền thời hạn còn lại từ gateway xuống; service chỉ retry nếu còn thời gian.
- **Jitter**: backoff 50/100/200 ms cộng ngẫu nhiên ±25%, tránh "thundering herd".
- **Idempotency key**: nếu thao tác có side effect (gửi email, trừ tiền), key duy nhất trong DB để lần retry không làm hai lần.

### Code Java: TransactionTemplate + ngân sách + deadline
~~~java
@Service
public class TransferWriter {

    private final TransactionTemplate tx;
    private final JdbcTemplate jdbc;

    public void transfer(TransferCommand cmd, long deadlineNanos) {
        int maxAttempts = 4;
        for (int attempt = 1; ; attempt++) {
            try {
                tx.executeWithoutResult(status -> {
                    jdbc.update("UPDATE account SET balance = balance - ? WHERE id = ? AND balance >= ?",
                        cmd.amount(), cmd.fromId(), cmd.amount());
                    jdbc.update("UPDATE account SET balance = balance + ? WHERE id = ?",
                        cmd.amount(), cmd.toId());
                });
                return;                       // thành công
            } catch (CannotSerializeTransactionException | CannotAcquireLockException e) {
                boolean noTime = System.nanoTime() - deadlineNanos > 0;
                if (attempt >= maxAttempts || noTime) throw e;
                long backoff = (1L << attempt) * 50;          // 100, 200, 400 ms
                long jitter = ThreadLocalRandom.current().nextLong(0, backoff / 2 + 1);
                LockSupport.parkNanos(TimeUnit.MILLISECONDS.toNanos(backoff + jitter));
            }
        }
    }
}
~~~

Mỗi vòng {{tx.executeWithoutResult}} là một transaction mới, nên connection luôn sạch. Nếu dùng {{@Retryable}}, phải đặt trên **bean ngoài** gọi vào bean {{@Transactional}} qua proxy; tự gọi {{this.doTransfer()}} sẽ không có proxy và retry vô hiệu.

### Idempotency key và side effect
Retry chỉ an toàn nếu thao tác **idempotent**. Với chuyển tiền, hãy thêm bảng {{transfer(idempotency_key PRIMARY KEY, ...)}} và insert trước khi làm; nếu trùng key thì trả kết quả cũ. Với gửi email/SMS, đừng gửi trong transaction rồi retry — hãy ghi outbox trong cùng transaction, một worker khác đọc outbox và gửi, có key để không gửi hai lần.

### Bốn metric cần theo dõi
1. {{db_conflict_total}} (theo nhãn sqlstate): số lỗi 40001/40P01/55P03 theo thời gian; tăng đột biến nghĩa là isolation quá chặt hoặc thứ tự lock sai.
2. {{db_retry_total}} (theo nhãn attempt): phân bố số lần thử; nếu attempt=4 chiếm tỷ lệ cao, hệ thống đang cố retry quá nhiều.
3. {{db_retry_exhausted_total}}: số request thất bại sau khi hết retry — đây là con số ảnh hưởng trực tiếp tới người dùng.
4. {{db_retry_success_ratio}}: tỷ lệ retry thành công; nếu thấp, retry chỉ làm chậm thêm chứ không cứu được.

Bổ sung: p99 latency của API và số kết nối HikariCP đang chờ, vì retry giữ connection lâu hơn.

### Ví dụ đời thực
Một hệ thống bán vé có 8 service. Khi một cụm database gặp xung đột 40001 ở giờ cao điểm (tỷ lệ 0,4% giao dịch), cả 8 service đều retry 3 lần: số câu lệnh thực tế tăng 6,8 lần, CPU database từ 55% lên 95%, p99 từ 300 ms lên 4,1 giây, và nhiều request bị timeout. Sau khi chỉ retry ở service giữ transaction, thêm retry budget 10% và deadline 800 ms truyền từ gateway: CPU về 62%, p99 về 480 ms, 99,2% xung đột được retry thành công, số request thất bại cuối cùng giảm 70%.

### Trả lời mẫu khi phỏng vấn
"Tôi chỉ retry ở tầng mở transaction, vì retry ở nhiều tầng sẽ nhân số lần gọi database và gây retry storm khi database đang yếu. Spring dịch 40001 thành CannotSerializeTransactionException, 40P01 và 55P03 thành CannotAcquireLockException; tôi chỉ retry ba nhóm này, không retry lỗi unique hay foreign key. Retry phải ở ngoài transaction, vì 40001 đã rollback transaction và mọi câu sau sẽ nhận 25P02. Tôi dùng TransactionTemplate để mỗi lần thử là một transaction mới, backoff lũy tiến cộng jitter, tối đa 4 lần, và kiểm tra deadline còn lại trước khi thử tiếp. Tôi thêm retry budget để không quá 10% request bị retry, và idempotency key cho các thao tác có side effect. Tôi theo dõi bốn metric: số xung đột theo sqlstate, số lần retry, số request thất bại sau retry, và tỷ lệ retry thành công. Nếu tỷ lệ retry thành công thấp, tôi không tăng số lần retry mà đi tìm nguyên nhân gốc như thứ tự lock hoặc isolation quá chặt."

> Senior tip: retry là một dạng nợ kỹ thuật nếu không đo. Hãy đặt ngân sách và deadline trước khi tăng số lần thử; nếu không, hệ thống của bạn sẽ tự tạo ra sự cố mà nó đang cố sửa.
`,
  follow: [
    'Vì sao đặt @Retryable trên cùng bean với @Transactional lại không hoạt động, và cách sửa là gì?',
    'Retry có làm tăng nguy cơ deadlock không, và bạn kết hợp retry với chuẩn hoá thứ tự lock như thế nào?',
    'Nếu sau khi commit mà client không nhận được response, idempotency key giúp gì và cài đặt nó ở đâu?'
  ],
  tags: ['40001', 'serialization_failure', 'CannotSerializeTransactionException', 'retry', 'retry amplification', 'TransactionTemplate', '@Retryable', 'idempotency', 'Spring']
},
{
  id: 'sql-074',
  topic: 'sql',
  level: 'lead',
  q: 'Đặt phòng khách sạn và flash sale: vì sao SELECT kiểm tra rồi INSERT vẫn để lọt double-booking, kể cả có {{FOR UPDATE}} khi bản ghi chưa tồn tại, và bạn phòng thủ nhiều lớp thế nào, cả với SKU hot 100.000 request/phút?',
  a: `**Tóm tắt:** Double-booking xảy ra vì hai request cùng đọc "phòng còn trống" rồi cùng INSERT; không có gì ở database chặn. {{SELECT ... FOR UPDATE}} chỉ khóa **dòng đang tồn tại**, nên khi phòng chưa có bản ghi, nó không khóa gì. Lớp phòng thủ mạnh nhất là **ràng buộc ở database**: unique trên {{ (room_id, stay_date) }} cho từng đêm, hoặc exclusion constraint với {{tstzrange}} cho khoảng ngày; lớp hai là row lock trên phòng khi cần kiểm tra nhiều điều kiện; lớp ba là {{SERIALIZABLE}} + retry cho bất biến liên nhiều dòng. Với SKU nóng, một hàng bị khóa chỉ đạt vài trăm transaction/giây, nên phải chia bucket, dùng reservation có TTL và một buffer oversell nhỏ.

### Double-booking từng bước
~~~text
Thời điểm  Request A (khach 1)                 Request B (khach 2)
t0         SELECT 1 FROM booking
           WHERE room_id=10 AND stay_date='2026-12-24'
           -> 0 dong (con trong)
t1                                            SELECT ... -> 0 dong (con trong)
t2         INSERT INTO booking(room_id, stay_date, ...)
t3                                            INSERT INTO booking(...)  -> THANH CONG
Kết quả: 2 booking cho cùng một phòng, cùng một đêm
~~~
Cả hai câu SELECT đều đúng, vì chúng chạy trước khi có ai INSERT. Kiểm tra ở Java không thể đúng khi có đồng thời — đây là bản chất của race condition, không phải bug code.

### Vì sao SELECT FOR UPDATE không cứu được
{{SELECT ... FOR UPDATE}} chỉ khóa những dòng **đang tồn tại** và thỏa điều kiện. Nếu chưa có dòng nào, nó không khóa gì — PostgreSQL không có "gap lock" như InnoDB của MySQL. Muốn chống INSERT trùng phải dùng:
- **Unique constraint**: database tự chặn, kể cả khi có hàng chục request cùng lúc, và áp dụng cho mọi đường ghi (API, batch, script).
- **Exclusion constraint** với {{btree_gist}}: cho khoảng thời gian, ví dụ hai booking không được chồng nhau.
- **Advisory lock** trên khóa nghiệp vụ: {{pg_advisory_xact_lock(hashtext('room:10'))}}, nhưng đây là lớp hai, không thay thế được ràng buộc.

### Lớp 1: ràng buộc ở database
Với mô hình "mỗi đêm một bản ghi":
~~~sql
CREATE TABLE booking (
  id BIGSERIAL PRIMARY KEY,
  room_id BIGINT NOT NULL,
  stay_date DATE NOT NULL,
  guest_id BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (room_id, stay_date)            -- chống double-booking từng đêm
);
~~~
Với mô hình "khoảng ngày":
~~~sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE booking (
  id BIGSERIAL PRIMARY KEY,
  room_id BIGINT NOT NULL,
  stay_during TSTZRANGE NOT NULL,
  guest_id BIGINT NOT NULL,
  EXCLUDE USING gist (room_id WITH =, stay_during WITH &&)
);
~~~
Câu {{INSERT ... ON CONFLICT DO NOTHING}} cho biết có bị trùng hay không qua số dòng bị ảnh hưởng:
~~~sql
INSERT INTO booking (room_id, stay_date, guest_id)
VALUES (10, DATE '2026-12-24', 99)
ON CONFLICT (room_id, stay_date) DO NOTHING;
-- 0 dòng: đã có người đặt -> trả 409
~~~

### Lớp 2: row lock khi cần kiểm tra nhiều điều kiện
Nếu điều kiện đặt phòng phức tạp (giá theo hạng, số khách tối đa, chính sách hủy), hãy khóa **phòng** rồi kiểm tra trong cùng transaction:
~~~sql
BEGIN;
SELECT id, status FROM room WHERE id = 10 FOR UPDATE;   -- khóa phòng
-- kiem tra gia, so khach, chinh sach...
INSERT INTO booking (room_id, stay_date, guest_id) VALUES (10, DATE '2026-12-24', 99);
COMMIT;
~~~
Vì mọi request đều phải lấy lock trên cùng dòng phòng, chúng chạy tuần tự. Đổi lại, phòng hot là điểm nghẽn: nếu 5.000 request/giây cùng đặt một phòng, chúng xếp hàng và p99 tăng. Đây là lý do lớp 1 (ràng buộc) thường tốt hơn: nó không cần giữ lock trong lúc kiểm tra.

### Lớp 3: SERIALIZABLE khi bất biến liên nhiều dòng
Ví dụ "mỗi khách chỉ được giữ tối đa 2 phòng chưa thanh toán". Hai request cùng lúc có thể cùng đọc "khách đang có 1 phòng" rồi cùng chèn, thành 3. Ở READ COMMITTED và REPEATABLE READ, điều này vẫn xảy ra (write skew). SERIALIZABLE phát hiện phụ thuộc đọc–ghi và hủy một bên với 40001; ứng dụng retry. Đây là lựa chọn khi không thể biểu diễn ràng buộc bằng unique index.

### Trừ kho flash sale: hàng nóng
Một dòng {{stock}} bị 100.000 request/phút cùng khóa sẽ là bottleneck: mỗi transaction phải chờ row lock, mỗi lần cập nhật sinh WAL và bản mới, index phụ cũng phải cập nhật. Bốn kỹ thuật:
1. **UPDATE có điều kiện**: {{UPDATE stock SET qty = qty - 1 WHERE sku = ? AND qty >= 1}}; kiểm tra affected rows. Đúng, nhưng vẫn là một hàng nóng.
2. **Chia bucket**: mỗi SKU có 16 dòng {{stock(sku, bucket, qty)}}, mỗi bucket giữ 1/16 tồn. Request chọn bucket ngẫu nhiên; nếu bucket hết, thử bucket khác tối đa 3 lần. Khóa song song tăng gần 16 lần.
3. **Reservation có TTL**: cho khách giữ hàng 10 phút. Bảng {{reservation(sku, qty, expires_at)}}; job dọn hạn {{DELETE ... WHERE expires_at < now()}} và cộng trả tồn. Nếu không có TTL, hàng bị giữ đến khi khách thanh toán hoặc bỏ giỏ, và tồn "ảo" chặn người sau.
4. **Oversell buffer**: cho phép bán vượt 1–2% rồi bù bằng đơn hủy hoặc tồn dự phòng. Chỉ dùng khi phần trăm hủy đủ lớn để bù, và phải có quy trình đối soát.

### Code Java: đặt phòng và trừ kho
~~~java
// Lớp 1: ràng buộc lo chống trùng, 0 dòng nghĩa là đã có người đặt
int inserted = jdbc.update("""
    INSERT INTO booking (room_id, stay_date, guest_id)
    VALUES (?, ?, ?)
    ON CONFLICT (room_id, stay_date) DO NOTHING
    """, roomId, stayDate, guestId);
if (inserted == 0) throw new ResponseStatusException(HttpStatus.CONFLICT, "Phòng đã được đặt");

// Lớp 1 cho kho: điều kiện nằm trong câu UPDATE
int deducted = jdbc.update("UPDATE stock SET qty = qty - ? WHERE sku = ? AND qty >= ?",
    qty, sku, qty);
if (deducted == 0) throw new ResponseStatusException(HttpStatus.CONFLICT, "Không đủ hàng");
~~~

### Bảng so sánh ba lớp
| Lớp | Chặn được gì | Chi phí | Khi nào dùng |
|---|---|---|---|
| Unique/exclusion constraint | INSERT trùng, kể cả nhiều request đồng thời | Rẻ, một index | Mặc định cho booking, username, mã đơn |
| Row lock {{FOR UPDATE}} | Mọi ghi vào cùng dòng trong lúc kiểm tra | Lock giữ tới hết transaction | Cần kiểm tra nhiều điều kiện trước khi ghi |
| {{SERIALIZABLE}} + retry | Write skew giữa nhiều dòng | Retry, latency tăng | Bất biến liên nhiều dòng, không biểu diễn được bằng index |

### Lỗi hay gặp
- **Chỉ kiểm tra ở Java**: race condition, và càng nhiều instance càng dễ.
- **{{SELECT FOR UPDATE}} trên dòng chưa tồn tại**: không khóa gì, tưởng an toàn.
- **Không có TTL cho reservation**: tồn bị giữ vô hạn, flash sale "hết hàng" dù kho còn.
- **Chia bucket không đều**: bucket đầu tiên hết trong khi bucket khác còn; cần thử bucket khác hoặc chọn bucket theo round-robin.
- **Retry không giới hạn khi bucket hết**: vòng lặp có thể chạy mãi; đặt số lần thử tối đa.
- **{{SERIALIZABLE}} cho toàn bộ API**: tỷ lệ 40001 tăng, người dùng thấy lỗi; chỉ dùng cho phần thật sự cần.

### Ví dụ đời thực
Một chuỗi khách sạn có 120 phòng, mở bán đêm 24/12. Hai request cùng đặt phòng cuối: cả hai đều thành công, khách nhận hai xác nhận, phải hoàn tiền và xin lỗi một khách. Chuyển sang unique {{ (room_id, stay_date) }} + {{ON CONFLICT DO NOTHING}}: sau ba tháng không còn double-booking; 0,02% request nhận 409 do trùng, đúng như mong đợi.

Một sàn thương mại điện tử chạy flash sale 5.000 sản phẩm, 100.000 request/phút (~1.667 request/giây). Bản đầu dùng một dòng stock: p99 2,8 giây, oversell 1.800 đơn. Chia thành 16 bucket, cộng reservation TTL 10 phút và buffer 1%: oversell về 0, p99 180 ms, tồn cuối phiên lệch 0,3% do đơn hủy, được đối soát tự động.

### Trả lời mẫu khi phỏng vấn
"Tôi không bao giờ dựa vào kiểm tra ở Java cho double-booking, vì hai request có thể cùng đọc thấy phòng trống trước khi ai insert. Lớp mạnh nhất là ràng buộc ở database: unique trên room_id và stay_date cho từng đêm, hoặc exclusion constraint với tstzrange cho khoảng ngày; insert trùng sẽ bị chặn và tôi dùng ON CONFLICT DO NOTHING, kiểm tra số dòng bị ảnh hưởng để trả 409. SELECT FOR UPDATE không giúp khi phòng chưa tồn tại vì PostgreSQL không có gap lock. Khi cần kiểm tra nhiều điều kiện, tôi khóa dòng phòng trong transaction, nhưng chấp nhận nó là điểm nghẽn. Với bất biến liên nhiều dòng như giới hạn số phòng mỗi khách, tôi dùng SERIALIZABLE và retry 40001. Với flash sale, một dòng stock chỉ đạt vài trăm transaction mỗi giây, nên tôi chia 16 bucket, chọn bucket ngẫu nhiên và thử bucket khác khi hết, thêm reservation có TTL để hàng không bị giữ vô hạn, và một buffer oversell nhỏ có đối soát. Tôi theo dõi tỷ lệ 409, oversell và p99 để biết lớp phòng thủ nào đang quá tải."

> Senior tip: ràng buộc ở database là lớp phòng thủ duy nhất không thể bị bỏ qua bởi một lập trình viên mới hay một script vá nóng. Hãy đặt nó trước, rồi mới nghĩ tới khóa và isolation.
`,
  follow: [
    'Vì sao unique (room_id, stay_date) chỉ đúng cho mô hình mỗi đêm một bản ghi, và mô hình khoảng ngày cần ràng buộc nào?',
    'Chia bucket giúp tăng throughput bao nhiêu, và điều gì xảy ra nếu một bucket hết trong khi các bucket khác còn hàng?',
    'Reservation TTL và oversell buffer khác nhau ở điểm nào, và bạn theo dõi chỉ số nào để biết buffer có an toàn?'
  ],
  tags: ['double booking', 'unique constraint', 'exclusion constraint', 'btree_gist', 'tstzrange', 'FOR UPDATE', 'SERIALIZABLE', 'oversell', 'bucket', 'reservation TTL']
},
{
  id: 'sql-075',
  topic: 'sql',
  level: 'senior',
  q: 'Bạn có một query chạy 8 giây trên production. Làm thế nào đọc EXPLAIN ANALYZE để tìm ra bước nào chậm và vì sao?',
  a: `**Tóm tắt:** Chạy EXPLAIN (ANALYZE, BUFFERS) trước, nhìn node có Actual Time lớn nhất và Seq Scan trên bảng lớn; đối chiếu Rows với Rows Estimated để phát hiện misestimate; dùng BUFFERS để phân biệt CPU với IO.

### EXPLAIN ANALYZE là gì
EXPLAIN chỉ lập kế hoạch (plan) mà không chạy query. EXPLAIN ANALYZE thực sự chạy query rồi trả về kế hoạch kèm thời gian thực tế từng node. Vì vậy ANALYZE có thể làm thay đổi dữ liệu với INSERT/UPDATE/DELETE, nên với query ghi hãy bọc trong BEGIN ... ROLLBACK.

### Đọc plan từ trong ra ngoài
Plan là cây node lồng nhau. Đọc bottom-up: node lá là nguồn dữ liệu, node cha là join/filter/sort. Mỗi node có:
- Actual Time: startup..total (ms) cho node đó.
- Rows: số dòng thực tế node trả về.
- Loops: số lần node được gọi (nested loop join sẽ loops > 1).
- Buffers: shared hit/read (hit = cache, read = đọc disk).

### Ví dụ plan chậm
~~~sql
EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
SELECT o.id, c.name
FROM orders o JOIN customers c ON c.id = o.customer_id
WHERE o.status = 'PENDING' AND o.created_at > now() - interval '7 days';
~~~
~~~text
Hash Join  (cost=... ) (actual time=7980.123..7995.456 rows=1200 loops=1)
  Hash Cond: (o.customer_id = c.id)
  Buffers: shared hit=120 read=8900
  -> Seq Scan on orders o  (cost=... ) (actual time=0.050..7900.100 rows=1200 loops=1)
       Filter: (status = 'PENDING' AND created_at > ...)
       Rows Removed by Filter: 4800000
       Buffers: shared hit=50 read=8850
  -> Hash  (cost=... ) (actual time=40.000..40.000 rows=50000 loops=1)
       Buckets: 65536  Batches: 1
       -> Seq Scan on customers c  (cost=... ) (actual time=0.020..25.000 rows=50000 loops=1)
~~~
Nhìn vào: Seq Scan trên orders đọc 8850 block từ disk (read), lọc bỏ 4.8 triệu dòng, mất 7.9 giây. Đây là node chậm nhất. Cần index partial: CREATE INDEX ON orders (created_at) WHERE status = 'PENDING'; hoặc index (status, created_at).

### Misestimate và Rows Estimated
Nếu Estimated Rows = 10 nhưng Actual = 100000, planner chọn plan sai (ví dụ nested loop thay vì hash join). Nguyên nhân: thống kê cũ. Chạy ANALYZE orders; hoặc tăng default_statistics_target cho cột skew.

### BUFFERS: CPU hay IO
shared hit cao, read thấp: dữ liệu trong cache, chậm do CPU (sort/hash lớn, function phức tạp). read cao: đọc disk, cần index hoặc cache lớn hơn. temp read/written > 0: spill ra disk (work_mem nhỏ), tăng work_mem cho session.

### Các node hay gặp
- Seq Scan: quét toàn bảng. Không phải lúc nào cũng xấu (bảng nhỏ, hoặc cần phần lớn dữ liệu).
- Index Scan / Index Only Scan: dùng index. Index Only Scan còn đọc visibility map, nếu bảng bloat thì phải heap fetch.
- Nested Loop: tốt khi outer nhỏ và inner có index. Loops lớn + inner Seq Scan = thảm hoạ.
- Hash Join: tốt cho equality join lớn; memory spill nếu hash lớn.
- Sort: external merge nếu work_mem nhỏ.

### Pitfall thực tế
- EXPLAIN ANALYZE chạy query thật, với DELETE sẽ xoá dữ liệu. Luôn rollback.
- Plan thay đổi theo dữ liệu và cache; đo nhiều lần, trong giờ cao điểm.
- pg_stat_statements cho top query theo total time, không chỉ một lần.

### Ví dụ đời thực
Hệ thống order 5 triệu dòng, query dashboard 8 giây. EXPLAIN ANALYZE cho thấy Seq Scan orders 7.9s, read 8850 block. Thêm partial index (status, created_at) WHERE status IN ('PENDING','SHIPPING'). Sau đó Index Scan 12ms, dashboard < 50ms. Root cause: thiếu index cho predicate status + created_at; planner không thể dùng index cũ (chỉ trên customer_id).

### Trả lời mẫu khi phỏng vấn
Tôi bắt đầu bằng EXPLAIN (ANALYZE, BUFFERS) trên query chậm, đọc bottom-up để tìm node có actual time lớn nhất. Trong ví dụ tôi gặp Seq Scan trên orders 4.8 triệu dòng, read 8850 block disk, lọc còn 1200 dòng, mất 7.9 giây. Tôi kiểm tra Rows Estimated so với Actual để phát hiện misestimate. Sau đó thêm partial index khớp predicate, query xuống 12ms. Tôi cũng dùng pg_stat_statements để xác nhận query này thực sự là top theo total time, không phải một lần đo lệch.

> Senior tip: EXPLAIN ANALYZE là công cụ số 1; nhưng đừng quên pg_stat_statements và auto_explain (log_min_duration_statement) để bắt query chậm tự động trong production mà không cần chạy tay.`,
  follow: ['EXPLAIN ANALYZE có chạy query thật không, rủi ro với DELETE?', 'Khi nào Seq Scan nhanh hơn Index Scan?', 'work_mem ảnh hưởng thế nào đến Sort/Hash Join?'],
  tags: ['EXPLAIN', 'ANALYZE', 'BUFFERS', 'Seq Scan', 'Index Scan', 'pg_stat_statements', 'work_mem', 'misestimate']
},
{
  id: 'sql-076',
  topic: 'sql',
  level: 'senior',
  q: 'Composite index (a, b, c): khi nào được dùng và tại sao thứ tự cột lại quan trọng?',
  a: `**Tóm tắt:** Composite index chỉ dùng hiệu quả khi query lọc theo prefix trái (a, hoặc a+b, hoặc a+b+c) theo quy tắc leftmost prefix; cột có selectivity cao và xuất hiện trong WHERE/JOIN/ORDER BY nên đặt trước; thứ tự ảnh hưởng cả index-only scan.

### Composite index là gì
Index trên nhiều cột: CREATE INDEX idx ON t (a, b, c). B-tree lưu key là tuple (a, b, c) sắp xếp theo a rồi b rồi c. Vì vậy index hữu ích cho mọi predicate bắt đầu từ cột đầu.

### Leftmost prefix rule
- WHERE a = 1: dùng được (prefix length 1).
- WHERE a = 1 AND b = 2: dùng được (prefix length 2).
- WHERE b = 2 (không có a): KHÔNG dùng được index (trừ index skip scan trong một số DB, PostgreSQL chưa có).
- WHERE a = 1 AND c = 3 (thiếu b): dùng được cho a, rồi filter c trong index (Index Cond a, Filter c). Vẫn tốt hơn Seq Scan nếu a selectivity cao.

### Thứ tự cột: nguyên tắc
1. Equality trước, range sau. Nếu WHERE a = ? AND b > ?, đặt a trước b. Nếu b trước a thì range trên b làm mất khả năng dùng a? Thực ra b range đầu tiên thì a equality vẫn có thể dùng? B-tree: (b range, a equality) không contiguous vì b range trải rộng, a equality trong mỗi b không liên tục → index scan kém. Nên equality column trước range column.
2. Selectivity cao trước: cột phân biệt nhiều giá trị (user_id) trước cột ít giá trị (status) nếu cả hai equality. Nhưng nếu status luôn trong WHERE và user_id thay đổi, cân nhắc index riêng.
3. ORDER BY: nếu ORDER BY a, b và index (a,b) thì tránh sort. Nếu WHERE a = ? ORDER BY b, index (a,b) cho Index Scan không sort.
4. INCLUDE: PostgreSQL 11+ CREATE INDEX ... INCLUDE (c) để c là payload (covering index) mà không tham gia sort/search, giúp index-only scan.

### Ví dụ
~~~sql
CREATE INDEX idx_orders_cust_status_created ON orders (customer_id, status, created_at);
-- Query 1: dùng full index
SELECT * FROM orders WHERE customer_id = 42 AND status = 'PENDING' AND created_at > '2026-01-01';
-- Query 2: dùng prefix customer_id, filter status/created_at
SELECT * FROM orders WHERE customer_id = 42 AND created_at > '2026-01-01';
-- Query 3: không dùng index (thiếu customer_id)
SELECT * FROM orders WHERE status = 'PENDING';
~~~

### Index-only scan và visibility map
Index-only scan đọc index mà không chạm heap nếu tất cả cột cần có trong index và visibility map đánh dấu page all-visible. Bảng update nhiều → visibility map cũ → heap fetch → chậm. Cần VACUUM để refresh visibility map.

### Trade-off
- Mỗi index làm chậm write (INSERT/UPDATE/DELETE phải cập nhật index).
- Index lớn tốn disk và cache.
- Quá nhiều index → planner chọn sai, maintenance cost.

### Pitfall thực tế
- Tạo index (a,b,c) rồi query WHERE b=?; planner Seq Scan. Cần index riêng trên b nếu query đó thường xuyên.
- Index column order không nên chỉ theo selectivity; theo pattern query thực tế.
- Partial index: CREATE INDEX ... WHERE status = 'PENDING' nhỏ hơn nhiều và nhanh hơn cho query predicate cố định.

### Ví dụ đời thực
Bảng orders 10M. Index cũ (created_at) không giúp query WHERE customer_id=42 AND status='PENDING'. Thêm (customer_id, status, created_at). Query từ 4.2s xuống 8ms. Nhưng index làm INSERT order chậm 15%; chấp nhận vì read nhiều hơn write.

### Trả lời mẫu khi phỏng vấn
Composite index tuân leftmost prefix: chỉ hữu ích khi predicate bắt đầu từ cột đầu. Tôi đặt equality column trước range column, và các cột thường xuyên trong WHERE/JOIN/ORDER BY. Với query chỉ cần một số cột, dùng INCLUDE để covering index và index-only scan. Tôi luôn kiểm tra EXPLAIN để xác nhận index được dùng, và cân nhắc chi phí write.

> Senior tip: Đừng tạo index theo cảm giác. Dùng pg_stat_statements để tìm query top time, EXPLAIN để xác nhận, và pg_stat_user_indexes (idx_scan = 0) để xoá index vô dụng.`,
  follow: ['Index-only scan yêu cầu gì?', 'Khi nào nên dùng partial index thay vì composite?', 'CREATE INDEX CONCURRENTLY khác gì CREATE INDEX?'],
  tags: ['composite index', 'leftmost prefix', 'B-tree', 'covering index', 'INCLUDE', 'index-only scan', 'selectivity']
},
{
  id: 'sql-077',
  topic: 'sql',
  level: 'senior',
  q: 'Hai transaction cập nhật 2 bảng theo thứ tự ngược nhau gây deadlock. Cách điều tra bằng log PostgreSQL và cách phòng tránh?',
  a: `**Tóm tắt:** Deadlock xảy ra khi TX1 lock A rồi chờ B, TX2 lock B rồi chờ A; PostgreSQL phát hiện và abort một TX (victim) với lỗi 40P01. Điều tra bằng log_lock_waits và pg_locks; phòng tránh bằng thứ tự lock nhất quán, lock sớm, retry.

### Deadlock là gì
Deadlock (khoá chết) là hai (hoặc nhiều) transaction mỗi cái giữ lock trên tài nguyên mà transaction khác cần, và chờ nhau vô hạn. PostgreSQL có deadlock detector chạy mỗi deadlock_timeout (mặc định 1s), khi phát hiện sẽ abort một transaction (victim) để phá vỡ vòng chờ, ném lỗi ERROR: deadlock detected (SQLSTATE 40P01).

### Kịch bản điển hình
~~~sql
-- TX1
BEGIN;
UPDATE accounts SET balance = balance - 100 WHERE id = 1;  -- lock row 1
-- chờ...
UPDATE accounts SET balance = balance + 100 WHERE id = 2;  -- chờ lock row 2
COMMIT;

-- TX2 (chạy đồng thời)
BEGIN;
UPDATE accounts SET balance = balance - 50 WHERE id = 2;   -- lock row 2
-- chờ...
UPDATE accounts SET balance = balance + 50 WHERE id = 1;   -- chờ lock row 1
COMMIT;
~~~
TX1 giữ row1 chờ row2; TX2 giữ row2 chờ row1 → vòng tròn. Sau ~1s, PG abort một TX.

### Điều tra bằng log
Bật log_lock_waits = on và deadlock_timeout = '1s' (hoặc thấp hơn). Khi deadlock xảy ra, log ghi:
~~~text
ERROR: deadlock detected
DETAIL: Process 12345 waits for ShareLock on transaction 67890; blocked by process 12346.
Process 12346 waits for ShareLock on transaction 67890; blocked by process 12345.
HINT: See server log for query details.
CONTEXT: while updating tuple (0,5) in relation "accounts"
~~~
Log cũng in câu SQL đang chạy (nếu log_statement phù hợp). pg_stat_activity cho biết application_name, client_addr, state. pg_locks join pg_stat_activity cho thấy ai đang giữ lock nào:
~~~sql
SELECT l.locktype, l.relation::regclass, l.mode, l.granted, a.pid, a.state, a.query
FROM pg_locks l JOIN pg_stat_activity a ON a.pid = l.pid
WHERE NOT l.granted;
~~~

### Phòng tránh
1. Thứ tự lock nhất quán: mọi code path cập nhật nhiều bảng/row phải theo cùng thứ tự (ví dụ theo id tăng dần). Đây là cách hiệu quả nhất.
2. Lock sớm: SELECT ... FOR UPDATE trên tất cả row cần sửa trong một câu, theo thứ tự, trước khi UPDATE. Giảm window chờ.
3. Transaction ngắn: không gọi external API / gửi email trong transaction. Giảm thời gian giữ lock.
4. Retry ở application: bắt lỗi 40P01 và retry với exponential backoff + jitter. PG abort victim, retry thường thành công.
5. Giảm granularity: dùng advisory lock (pg_advisory_xact_lock) cho critical section theo entity.
6. SERIALIZABLE isolation tăng khả năng conflict; cân nhắc READ COMMITTED + lock rõ ràng.

### Retry pattern (Java)
~~~java
int attempts = 0;
while (true) {
  try {
    transfer(from, to, amount);
    break;
  } catch (PSQLException e) {
    if (e.getSQLState().equals("40P01") && attempts++ < 3) {
      Thread.sleep((long)(Math.pow(2, attempts) * 50 + Math.random() * 50));
      continue;
    }
    throw e;
  }
}
~~~

### Pitfall thực tế
- Deadlock không chỉ row-level; có thể là table lock (ALTER TABLE, CREATE INDEX không CONCURRENTLY) với row lock.
- Foreign key check cũng acquire lock trên bảng cha; update con có thể lock cha.
- Advisory lock và row lock trộn lẫn dễ tạo deadlock mới nếu thứ tự không nhất quán.

### Ví dụ đời thực
Hệ thống chuyển tiền: transfer A→B và B→A chạy đồng thời deadlock 50 lần/giờ. Log cho thấy victim bị abort. Fix: luôn lock account theo id tăng dần (SELECT ... FOR UPDATE ORDER BY id) trước khi update. Deadlock giảm về 0. Thêm retry 3 lần cho an toàn.

### Trả lời mẫu khi phỏng vấn
Deadlock là vòng chờ lock giữa các transaction. PostgreSQL phát hiện sau deadlock_timeout và abort một transaction với 40P01. Tôi điều tra bằng log_lock_waits và pg_locks join pg_stat_activity để xem ai giữ ai chờ. Phòng tránh bằng thứ tự lock nhất quán (theo id), lock sớm bằng SELECT FOR UPDATE, transaction ngắn, và retry ở application. Đây là vấn đề thường gặp trong money transfer và inventory.

> Senior tip: Deadlock không phải bug của DB mà là bug của thứ tự truy cập tài nguyên trong code. Quy ước "lock theo id tăng dần" viết vào coding standard của team, review trong PR.`,
  follow: ['deadlock_timeout mặc định là bao nhiêu và ảnh hưởng thế nào?', 'SERIALIZABLE isolation có tăng deadlock không?', 'Advisory lock dùng khi nào?'],
  tags: ['deadlock', 'lock', '40P01', 'log_lock_waits', 'pg_locks', 'FOR UPDATE', 'retry', 'advisory lock']
},
{
  id: 'sql-078',
  topic: 'sql',
  level: 'senior',
  q: 'Dùng SELECT ... FOR UPDATE SKIP LOCKED để xây dựng job queue trong PostgreSQL như thế nào?',
  a: `**Tóm tắt:** SKIP LOCKED cho phép nhiều worker đồng thời lấy job khác nhau mà không chờ nhau: mỗi worker BEGIN, SELECT ... FOR UPDATE SKIP LOCKED LIMIT 1, xử lý, UPDATE status, COMMIT. Kết hợp partial index trên status='queued' để nhanh.

### FOR UPDATE là gì
SELECT ... FOR UPDATE khoá các row được chọn (row-level lock) để transaction khác không sửa/xoá cho đến khi commit/rollback. Mặc định transaction khác sẽ CHỜ (block) cho đến khi lock được giải phóng.

### SKIP LOCKED là gì
SKIP LOCKED (PostgreSQL 9.5+) bỏ qua các row đang bị lock bởi transaction khác thay vì chờ. Kết quả: mỗi worker nhận row khác nhau, không block nhau. Đây là nền tảng để xây job queue concurrency cao.

### Schema job queue
~~~sql
CREATE TABLE jobs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  payload jsonb NOT NULL,
  status text NOT NULL DEFAULT 'queued',   -- queued | processing | done | failed
  attempts int NOT NULL DEFAULT 0,
  run_at timestamptz NOT NULL DEFAULT now(),
  locked_by text,
  locked_at timestamptz
);
CREATE INDEX idx_jobs_queued ON jobs (run_at) WHERE status = 'queued';
~~~

### Worker lấy job
~~~sql
BEGIN;
SELECT id, payload
FROM jobs
WHERE status = 'queued' AND run_at <= now()
ORDER BY run_at, id
FOR UPDATE SKIP LOCKED
LIMIT 1;
-- application xử lý payload
UPDATE jobs SET status = 'processing', locked_by = :worker, locked_at = now(), attempts = attempts + 1 WHERE id = :id;
COMMIT;
~~~
Sau xử lý thành công:
~~~sql
UPDATE jobs SET status = 'done' WHERE id = :id;
~~~
Nếu fail: UPDATE status='queued' (hoặc 'failed' nếu attempts >= max) để retry.

### Tại sao ORDER BY + LIMIT
SKIP LOCKED trả về row đầu tiên không bị lock theo thứ tự ORDER BY. Nếu không ORDER BY, thứ tự không xác định nhưng vẫn đúng. ORDER BY run_at cho phép scheduled job (run_at tương lai).

### Concurrency và throughput
N worker chạy song song, mỗi worker một transaction ngắn. Partial index trên status='queued' giữ index nhỏ. Throughput cao vì không có contention trên cùng row (SKIP LOCKED).

### Reclaim job treo
Worker crash giữa chừng để job ở 'processing' mãi. Cần sweeper:
~~~sql
UPDATE jobs SET status = 'queued', locked_by = NULL
WHERE status = 'processing' AND locked_at < now() - interval '5 minutes';
~~~
Chạy định kỳ (cron/pg_cron) hoặc khi worker khởi động.

### Pitfall thực tế
- SKIP LOCKED chỉ có trong PostgreSQL 9.5+, MySQL 8.0+. Oracle có SKIP LOCKED từ lâu.
- Nếu không có partial index, SELECT scan toàn bảng khi queue lớn.
- Job payload lớn trong bảng jobs → bloat; cân nhắc lưu payload ở object storage, jobs chỉ giữ reference.
- Idempotency: job có thể được xử lý 2 lần (crash sau xử lý trước khi mark done). Handler phải idempotent hoặc dùng unique constraint trên kết quả.
- FOR UPDATE trên bảng lớn không có WHERE selectivity cao → lock nhiều row, contention.

### Ví dụ đời thực
Hệ thống gửi email: 100k email/giờ. 8 worker dùng SKIP LOCKED lấy job, xử lý SMTP, mark done. Partial index idx_jobs_queued. Throughput 3000 email/phút, không deadlock. Sweeper chạy mỗi 1 phút reclaim job treo. Idempotency key theo (recipient, template, day) tránh gửi trùng.

### Trả lời mẫu khi phỏng vấn
SKIP LOCKED biến PostgreSQL thành job queue đơn giản: worker BEGIN, SELECT ... FOR UPDATE SKIP LOCKED LIMIT 1 theo thứ tự run_at, xử lý, UPDATE status, COMMIT. Nhiều worker không block nhau vì skip row đang lock. Tôi thêm partial index trên status='queued', sweeper reclaim job treo, và đảm bảo handler idempotent. Đây là giải pháp tốt cho workload vừa phải; với scale lớn hơn cân nhắc Kafka/RabbitMQ.

> Senior tip: SKIP LOCKED là "hidden gem" của PostgreSQL cho queue nhẹ. Nhưng nhớ idempotency và reclaim; nếu không, job mất hoặc gửi trùng.`,
  follow: ['SKIP LOCKED khác gì NOWAIT?', 'Khi nào nên dùng message broker thay vì DB queue?', 'Làm sao đảm bảo idempotency của job?'],
  tags: ['SKIP LOCKED', 'FOR UPDATE', 'job queue', 'partial index', 'concurrency', 'idempotency', 'sweeper']
},
{
  id: 'sql-079',
  topic: 'sql',
  level: 'senior',
  q: 'VACUUM và autovacuum hoạt động thế nào, và table bloat ảnh hưởng gì đến hiệu năng?',
  a: `**Tóm tắt:** PostgreSQL MVCC giữ row cũ khi UPDATE/DELETE; VACUUM dọn row chết (dead tuple) và cập nhật visibility map/statistics. Autovacuum tự chạy theo ngưỡng. Bloat làm bảng/index phình to, cache kém, query chậm; theo dõi bằng pg_stat_user_tables và pgstattuple.

### MVCC và dead tuple
PostgreSQL dùng MVCC (Multi-Version Concurrency Control): UPDATE không sửa tại chỗ mà tạo row mới (new tuple) và đánh dấu row cũ là dead (dead tuple) sau khi không transaction nào cần. DELETE cũng đánh dấu row là dead. Các dead tuple này vẫn chiếm chỗ trong page cho đến khi VACUUM dọn.

### VACUUM làm gì
- Dọn dead tuple, đánh dấu chỗ trống để tái sử dụng (không trả OS ngay, trừ VACUUM FULL).
- Cập nhật visibility map: page nào all-visible (để index-only scan) và all-frozen (để tránh wraparound).
- Cập nhật free space map (FSM) để INSERT mới dùng chỗ trống.
- Cập nhật thống kê (pg_stat) một phần; ANALYZE làm phần thống kê.

### VACUUM vs VACUUM FULL vs ANALYZE
- VACUUM: online, không lock bảng (chỉ lock nhẹ), không trả disk OS, dọn dead tuple.
- VACUUM FULL: rewrite toàn bảng, trả disk OS, nhưng lock bảng (AccessExclusiveLock) → downtime. Tránh trên bảng lớn production; dùng pg_repack thay thế.
- ANALYZE: cập nhật thống kê cho planner. Autovacuum chạy cả VACUUM và ANALYZE.

### Autovacuum
Tự động chạy VACUUM khi số dead tuple vượt ngưỡng: threshold + scale_factor * reltuples (mặc định scale_factor 0.2 = 20% bảng). Với bảng lớn 100M rows, 20% = 20M dead tuple mới vacuum → bloat lớn. Nên giảm scale_factor (0.05 hoặc 0.01) và tăng autovacuum_vacuum_cost_limit cho bảng hot.

Cấu hình per-table:
~~~sql
ALTER TABLE orders SET (autovacuum_vacuum_scale_factor = 0.05, autovacuum_vacuum_threshold = 1000, autovacuum_analyze_scale_factor = 0.02);
~~~

### Table bloat
Bảng phình to vì dead tuple chưa được dọn (vacuum không kịp) hoặc vì VACUUM không trả OS. Hậu quả:
- Seq Scan chậm hơn (đọc nhiều page).
- Cache (shared_buffers) chứa nhiều dead tuple → cache hit giảm.
- Index bloat: index cũng phình vì entry dead.
- Disk đầy.

### Theo dõi bloat
~~~sql
SELECT relname, n_live_tup, n_dead_tup, last_vacuum, last_autovacuum, last_analyze
FROM pg_stat_user_tables ORDER BY n_dead_tup DESC;
~~~
pgstattuple extension cho ước lượng bloat chính xác:
~~~sql
SELECT * FROM pgstattuple('orders');
-- dead_tuple_percent, free_percent
~~~
pgstattuple_approx cho bảng lớn (nhanh hơn, xấp xỉ).

### Transaction ID wraparound
PostgreSQL dùng 32-bit XID, sau ~2 tỷ transaction sẽ wrap. VACUUM freeze old tuple (đánh dấu frozen) để tránh. Nếu không vacuum kịp, DB vào chế độ chỉ đọc (shutdown để bảo vệ). Theo dõi age(relfrozenxid):
~~~sql
SELECT relname, age(relfrozenxid) FROM pg_class WHERE relkind='r' ORDER BY age(relfrozenxid) DESC;
~~~
Cảnh báo khi > 1 tỷ.

### Pitfall thực tế
- Long-running transaction / replication slot giữ dead tuple không được vacuum → bloat và wraparound risk. Kiểm tra pg_stat_activity (state idle in transaction) và pg_replication_slots (active=false, retained WAL).
- VACUUM FULL lock bảng → downtime; dùng pg_repack (online) cho bảng lớn.
- autovacuum bị disable hoặc quá chậm (cost limit thấp) trên bảng write nhiều.

### Ví dụ đời thực
Bảng events insert 50M/ngày, update status liên tục. Autovacuum mặc định scale 20% → vacuum mỗi 10M dead tuple, bloat lên 40%. Query count events chậm từ 200ms lên 4s. Fix: scale_factor 0.01, cost_limit 2000, cost_delay 2ms. Thêm pg_repack chạy cuối tuần. Bloat xuống 5%, query 250ms.

### Trả lời mẫu khi phỏng vấn
VACUUM dọn dead tuple do MVCC để tái sử dụng chỗ và cập nhật visibility map cho index-only scan. Autovacuum tự chạy theo ngưỡng dead tuple; bảng lớn cần giảm scale_factor. Bloat làm seq scan và cache kém; theo dõi qua pg_stat_user_tables và pgstattuple. Với bảng rất bloat, dùng pg_repack online thay vì VACUUM FULL. Và luôn chú ý transaction ID wraparound: vacuum freeze là bắt buộc.

> Senior tip: Bloat là "bệnh thầm lặng": không crash nhưng làm mọi query chậm dần. Monitor dead_tuple_percent và age(relfrozenxid) như metric bắt buộc, alert khi vượt ngưỡng.`,
  follow: ['VACUUM FULL khác gì pg_repack?', 'Tại sao long-running transaction gây bloat?', 'autovacuum_vacuum_cost_limit điều chỉnh thế nào?'],
  tags: ['VACUUM', 'autovacuum', 'MVCC', 'dead tuple', 'bloat', 'visibility map', 'wraparound', 'pgstattuple', 'pg_repack']
},
{
  id: 'sql-080',
  topic: 'sql',
  level: 'senior',
  q: 'Thiết kế ledger ví điện tử với {{entries}}, {{accounts}} và {{balance_snapshot}}: ghi entries và cập nhật số dư trong một transaction, snapshot giúp đối soát nhanh và rebuild khi lệch thế nào?',
  a: `**Tóm tắt:** Ledger dùng double-entry: mỗi giao dịch tạo ít nhất hai bản ghi trong {{entries}} (debit/credit) cùng {{transaction_id}}, và cập nhật {{accounts.balance}} + {{accounts.version}} trong cùng một transaction. Bảng {{balance_snapshot}} lưu số dư cuối ngày để đối soát O(1) thay vì SUM hàng triệu entries. Khi lệch, rebuild bằng cách chạy lại entries từ snapshot gần nhất hoặc dùng window function.
 
### Schema ledger cốt lõi
~~~sql
CREATE TABLE accounts (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL,
    currency CHAR(3) NOT NULL DEFAULT 'VND',
    balance NUMERIC(19,0) NOT NULL DEFAULT 0,  -- minor units
    version BIGINT NOT NULL DEFAULT 0,         -- optimistic lock
    status TEXT NOT NULL DEFAULT 'ACTIVE',     -- ACTIVE, FROZEN, CLOSED
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, currency)
);
 
CREATE TABLE entries (
    id BIGSERIAL PRIMARY KEY,
    transaction_id BIGINT NOT NULL,            -- groups debit/credit together
    account_id BIGINT NOT NULL REFERENCES accounts(id),
    amount NUMERIC(19,0) NOT NULL,             -- positive for credit, negative for debit
    type TEXT NOT NULL,                        -- DEPOSIT, WITHDRAW, TRANSFER_IN, TRANSFER_OUT, FEE, REWARD
    ref_id BIGINT,                             -- id của transfer, order, bill...
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT entries_amount_not_zero CHECK (amount <> 0)
);
CREATE INDEX idx_entries_txn ON entries (transaction_id);
CREATE INDEX idx_entries_acct_time ON entries (account_id, created_at DESC);
 
CREATE TABLE balance_snapshot (
    account_id BIGINT NOT NULL REFERENCES accounts(id),
    snapshot_date DATE NOT NULL,
    balance NUMERIC(19,0) NOT NULL,
    entry_count BIGINT NOT NULL,               -- số entries tính tới snapshot này
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (account_id, snapshot_date)
);
~~~
 
### Ghi entries + cập nhật accounts atomic
Mỗi giao dịch tiền (nạp, rút, chuyển, phí) chạy trong **một transaction duy nhất**:
~~~java
@Transactional
public void transfer(TransferCommand cmd) {
    // 1. Khóa hai tài khoản theo thứ tự id tăng để tránh deadlock
    List<Account> accounts = jdbc.query("""
        SELECT * FROM accounts WHERE id IN (?, ?) ORDER BY id FOR UPDATE
        """, (rs, i) -> map(rs), cmd.fromId(), cmd.toId());
 
    // 2. Kiểm tra số dư nguồn
    if (accounts.get(0).balance().compareTo(cmd.amount()) < 0) {
        throw new InsufficientFundsException();
    }
 
    // 3. Tạo transaction_id (dùng sequence hoặc UUID)
    long txnId = jdbc.queryForObject("SELECT nextval('txn_seq')", Long.class);
 
    // 4. Ghi entries (debit nguồn, credit đích)
    jdbc.update("""
        INSERT INTO entries (transaction_id, account_id, amount, type, ref_id)
        VALUES (?, ?, ?, 'TRANSFER_OUT', ?), (?, ?, ?, 'TRANSFER_IN', ?)
        """, txnId, cmd.fromId(), cmd.amount().negate(), cmd.refId(),
             txnId, cmd.toId(), cmd.amount(), cmd.refId());
 
    // 5. Cập nhật balance + version (optimistic lock)
    int updated = jdbc.update("""
        UPDATE accounts SET balance = balance - ?, version = version + 1
        WHERE id = ? AND version = ?
        """, cmd.amount(), cmd.fromId(), accounts.get(0).version());
    if (updated == 0) throw new OptimisticLockException();
 
    updated = jdbc.update("""
        UPDATE accounts SET balance = balance + ?, version = version + 1
        WHERE id = ? AND version = ?
        """, cmd.amount(), cmd.toId(), accounts.get(1).version());
    if (updated == 0) throw new OptimisticLockException();
}
~~~
Điểm quan trọng: **cùng một transaction** đảm bảo ACID — hoặc cả hai entries và cả hai balance đều ghi, hoặc không ghi gì. {{version}} chống lost update khi cùng lúc có nhiều giao dịch trên một tài khoản.
 
### Vì sao cần balance_snapshot
Đối soát cuối ngày: {{SELECT SUM(amount) FROM entries WHERE account_id = ? AND created_at <= ?}} trên hàng triệu dòng mất giây. {{balance_snapshot}} cho O(1):
~~~sql
-- Lấy số dư cuối ngày 2026-11-17
SELECT balance FROM balance_snapshot
WHERE account_id = 123 AND snapshot_date = DATE '2026-11-17';
~~~
Job hàng đêm (00:05) tính snapshot:
~~~sql
INSERT INTO balance_snapshot (account_id, snapshot_date, balance, entry_count)
SELECT a.id, CURRENT_DATE - 1, a.balance,
       (SELECT COUNT(*) FROM entries e WHERE e.account_id = a.id AND e.created_at < CURRENT_DATE)
FROM accounts a
WHERE a.status = 'ACTIVE'
ON CONFLICT (account_id, snapshot_date) DO UPDATE SET
    balance = EXCLUDED.balance,
    entry_count = EXCLUDED.entry_count;
~~~
 
### Rebuild snapshot khi lệch
Nếu đối soát phát hiện {{accounts.balance <> balance_snapshot.balance + SUM(entries sau snapshot)}}:
1. **Từ snapshot gần nhất**: chạy lại entries từ {{entry_count + 1}} tới nay.
2. **Full rebuild**: xóa snapshot, chạy lại từ đầu (chỉ khi ít dữ liệu).
~~~sql
-- Cách 1: chạy lại từ snapshot_date + 1
WITH latest_snap AS (
    SELECT * FROM balance_snapshot WHERE account_id = 123 ORDER BY snapshot_date DESC LIMIT 1
), entries_after AS (
    SELECT SUM(amount) AS delta FROM entries e, latest_snap s
    WHERE e.account_id = 123 AND e.created_at > s.snapshot_date
)
UPDATE balance_snapshot SET balance = s.balance + COALESCE(e.delta, 0)
FROM latest_snap s, entries_after e
WHERE account_id = 123 AND snapshot_date = s.snapshot_date;
~~~
 
### Lỗi hay gặp trên production
- **Quên FOR UPDATE khi đọc balance**: đọc balance rồi UPDATE không khóa -> lost update.
- **Không kiểm tra affected rows**: version tăng nhưng UPDATE trả 0 dòng -> silent failure.
- **Transaction_id không unique**: một transfer tạo 2 entries cùng txn_id, nhưng bug tạo 4 entries -> sai số dư.
- **Snapshot job chạy trùng với giao dịch**: snapshot đọc balance đang bị UPDATE -> snapshot sai. Cách sửa: snapshot đọc từ {{entries}} (immutable) chứ không đọc {{accounts.balance}}, hoặc chạy snapshot trên replica.
- **Currency mixing**: lưu VND và USD trong cùng cột balance -> sai khi cộng trừ. Luôn tách cột currency và UNIQUE (user_id, currency).
 
### Ví dụ đời thực
Ví điện tử 2 triệu user, 50 triệu entries/tháng. Đối soát thủ công từng ngày mất 4 giờ (SUM entries). Thêm {{balance_snapshot}} hàng đêm: đối soát 120.000 tài khoản trong 3 phút. Một lần bug ghi entries thiếu một bản credit (mất transaction_id khi retry), đối soát phát hiện lệch 500 tài khoản. Rebuild từ snapshot gần nhất: chạy lại entries từ {{entry_count}}, 500 tài khoản xong trong 2 phút. Thêm trigger kiểm tra SUM(amount) theo {{transaction_id}} bằng 0 (CHECK constraint không dùng được window function) để chặn entries không cân bằng.
 
### Trả lời mẫu khi phỏng vấn
Tôi thiết kế ledger theo double-entry: mỗi giao dịch sinh entries debit/credit cùng transaction_id, và cập nhật accounts.balance + version trong một transaction. Dùng FOR UPDATE theo thứ tự id để tránh deadlock, kiểm tra affected rows cho optimistic lock. Để đối soát nhanh, tôi tạo balance_snapshot hàng đêm lưu số dư và entry_count — O(1) thay vì SUM hàng triệu dòng. Khi lệch, tôi rebuild từ snapshot gần nhất bằng cách cộng dồn entries sau snapshot. Tôi không bao giờ đọc balance rồi UPDATE mà không khóa, và luôn tách currency. Unique constraint trên (user_id, currency) và CHECK cho entries cân bằng là bắt buộc.
 
> Senior tip: Ledger là "nhật ký không thể sửa". Đừng bao giờ UPDATE entries — nếu sai, ghi entry đảo ngược (reversal) với ref_id trỏ về entry gốc. Audit trail phải toàn vẹn cho tới khi heat death of the universe.
`,
  follow: [
    'Vì sao không nên UPDATE entries khi sai, mà phải ghi reversal?',
    'Snapshot job đọc từ entries thay vì accounts.balance thì an toàn hơn ở đâu?',
    'Nếu một transfer thất bại giữa chừng (ghi entries xong, update balance lỗi), hệ thống xử lý sao?'
  ],
  tags: ['ledger', 'double-entry', 'balance_snapshot', 'optimistic lock', 'FOR UPDATE', 'transaction_id', 'reconciliation', 'reversal']
},
{
  id: 'sql-081',
  topic: 'sql',
  level: 'senior',
  q: 'So sánh NUMERIC/DECIMAL vs BIGINT (minor units) cho cột tiền trong fintech. Precision/scale chọn như thế nào cho VND, USD, tỷ giá nội bộ, crypto. Rounding mode HALF_UP vs HALF_EVEN dùng khi nào. Tại sao không bao giờ dùng FLOAT/DOUBLE.',
  a: `**Tóm tắt:** Tiền luôn dùng **NUMERIC/DECIMAL** (chuẩn SQL) hoặc **BIGINT lưu minor units** (ví dụ VND * 1, USD * 10000, ETH wei * 1). Không bao giờ FLOAT/DOUBLE vì nhị phân không biểu diễn chính xác 0.1. Precision/scale: VND không lẻ -> NUMERIC(19,0) hoặc BIGINT; USD -> NUMERIC(19,4); tỷ giá nội bộ -> NUMERIC(19,8) trở lên; crypto token -> NUMERIC(38,18), wei -> BIGINT. Rounding: tiền dùng HALF_UP, thống kê dùng HALF_EVEN. Luôn truyền RoundingMode cho BigDecimal.divide.
 
### Tại sao FLOAT/DOUBLE là sai
IEEE 754 binary floating point: {{0.1}} không biểu diễn được chính xác (như {{1/3}} trong thập phân).
~~~java
double a = 0.1 + 0.2;  // 0.30000000000000004
BigDecimal b = BigDecimal.valueOf(0.1).add(BigDecimal.valueOf(0.2)); // 0.3
~~~
Trên production: tính lãi suất 0.05% trên 1 tỷ VND -> sai 50.000 VND/lần. Lũy theo hàng triệu giao dịch -> sai số tỷ VND. **Không bao giờ** dùng float cho tiền.
 
### NUMERIC/DECIMAL vs BIGINT minor units
| Cách | Ưu điểm | Nhược điểm | Khi nào dùng |
|---|---|---|---|
| {{NUMERIC(p,s)}} | Chuẩn SQL, tự xử lý scale, readable | Chậm hơn BIGINT ~10-20%, chiếm nhiều storage | Cần precision linh hoạt, nhiều currency khác scale |
| {{BIGINT}} (minor units) | Nhanh nhất, index nhỏ, atomic CPU | Application phải tự scale (×100, ×10000), dễ sai nếu quên | High-throughput, single currency (VND), latency critical |
 
BIGINT minor units: lưu VND * 1 (VND không lẻ), USD * 10000 (4 decimals), ETH wei * 1 (18 decimals). Application **luôn** nhân/chia theo scale trước khi ghi/đọc DB.
~~~java
// VND: scale = 0
long vndMinor = 1_000_000L;  // 1 triệu VND
 
// USD: scale = 4
long usdMinor = Math.round(123.4567 * 10000);  // 1234567
 
// Crypto wei: scale = 18 (BigInteger cho an toàn)
BigInteger wei = new BigInteger("1000000000000000000"); // 1 ETH
~~~
 
### Chọn precision/scale
| Loại tiền | Ví dụ | NUMERIC(p,s) | BIGINT scale | Ghi chú |
|---|---|---|---|---|
| VND | 1.000.000 | NUMERIC(19,0) | ×1 | Không lẻ, p=19 đủ 922 tỷ tỷ |
| USD | 123.4567 | NUMERIC(19,4) | ×10000 | 4 decimals chuẩn ISO |
| Tỷ giá nội bộ | 23.456789 | NUMERIC(19,6) | ×1000000 | Cần 6-8 decimals cho chính xác |
| Crypto token | 1.234567890123456789 ETH | NUMERIC(38,18) | ×10^18 (wei) | p=38 cho 10^18 * 10^18 |
| Chỉ số/VNIndex | 1234.56 | NUMERIC(10,2) | ×100 | Không phải tiền, dùng cho thống kê |
 
**Quy tắc**: {{p}} ≥ số chữ số nguyên tối đa + {{s}}. NUMERIC(19,4) cho phép 999.999.999.999.999,9999 (15 chữ số nguyên). NUMERIC(38,18) cho phép 10^20 * 10^18.
 
### Rounding mode: HALF_UP vs HALF_EVEN
| Mode | Ví dụ 1.5 | Ví dụ 2.5 | Dùng cho |
|---|---|---|---|
| {{HALF_UP}} | 2 | 3 | **Tiền** (ngân hàng, thanh toán) — người dùng mong đợi 0.5 lên |
| {{HALF_EVEN}} (Banker's) | 2 | 2 | **Thống kê, báo cáo** — giảm bias tích lũy |
| {{HALF_DOWN}} | 1 | 2 | Hiếm |
 
Luôn truyền {{RoundingMode}} cho {{BigDecimal.divide}}:
~~~java
// SAI: ném ArithmeticException khi không chia hết (1/3)
BigDecimal rate = amount.divide(BigDecimal.valueOf(3));
 
// ĐÚNG: scale 10, HALF_UP cho tiền
BigDecimal rate = amount.divide(BigDecimal.valueOf(3), 10, RoundingMode.HALF_UP);
 
// ĐÚNG: HALF_EVEN cho thống kê
BigDecimal avg = sum.divide(BigDecimal.valueOf(count), 4, RoundingMode.HALF_EVEN);
~~~
 
### TIMESTAMPTZ vs TIMESTAMP cho thời gian tiền
- {{TIMESTAMPTZ}}: lưu UTC, đổi theo timezone khi hiển thị. **Mặc định cho mọi cột thời gian**.
- {{TIMESTAMP}} (without time zone): không lưu timezone, giả định theo session. Dễ sai khi server đổi vùng, hoặc replication cross-region.
~~~sql
-- ĐÚNG
created_at TIMESTAMPTZ NOT NULL DEFAULT now()
 
-- SAI cho fintech
created_at TIMESTAMP NOT NULL DEFAULT now()
~~~
Java dùng {{Instant}} hoặc {{OffsetDateTime}}, không dùng {{LocalDateTime}} (mất timezone).
 
### Lỗi hay gặp
- **FLOAT cho lãi suất**: {{rate DOUBLE PRECISION}} -> sai số tích lũy.
- **NUMERIC(10,2) cho USD**: không chứa 1.234,56 (cần 19,4).
- **Quên RoundingMode**: {{divide()}} ném exception trên production khi chia 100/3.
- **Lưu tiền âm trong BIGINT**: Java {{long}} signed, nhưng logic nghiệp vụ phải kiểm tra riêng.
- **TIMESTAMP cho created_at**: server deploy ở Singapore, DB ở Virginia -> lệch 12h.
- **Mix currency**: một cột balance lưu cả VND và USD -> cộng 1000 VND + 1000 USD = 2000 (sai).
 
### Ví dụ đời thực
Hệ thống cho vay lưu lãi suất {{rate DOUBLE PRECISION}}. Tính lãi 100 triệu VND * 0.05%/ngày * 30 ngày: double ra 1.500.000,0000002 VND, BigDecimal HALF_UP ra 1.500.000 VND. Sai 0.0000002 VND/lần, 10 triệu hợp đồng mỗi tháng -> sai ~2 VND/tháng. Chuyển sang {{rate NUMERIC(19,8)}}, {{interest NUMERIC(19,0)}}, {{divide(..., 10, HALF_UP)}}: sai số về 0. Thêm BIGINT minor units cho VND (×1): INSERT/UPDATE nhanh hơn, index nhỏ hơn.
 
### Trả lời mẫu khi phỏng vấn
Tôi không bao giờ dùng FLOAT/DOUBLE cho tiền vì nhị phân không biểu diễn chính xác 0.1. Tôi dùng NUMERIC(p,s) theo chuẩn SQL hoặc BIGINT minor units cho high-throughput. VND: NUMERIC(19,0) hoặc BIGINT ×1; USD: NUMERIC(19,4) hoặc BIGINT ×10000; tỷ giá: NUMERIC(19,6+); crypto: NUMERIC(38,18). Rounding: tiền HALF_UP, thống kê HALF_EVEN. Luôn truyền RoundingMode cho divide(). Thời gian dùng TIMESTAMPTZ + Instant/OffsetDateTime. Currency tách cột, UNIQUE (user_id, currency). Chọn kiểu dữ liệu tiền là quyết định khó sửa nhất — đổi double sang numeric trên bảng lớn là dự án migration.
 
> Senior tip: Hãy test edge case: 100/3, 0.1+0.2, 1 tỷ * 0.0005% * 365. Nếu code không pass các case này trên CI, đừng deploy. Và luôn có integration test lưu số tiền, đọc lại, so sánh bit-by-bit.
`,
  follow: [
    'NUMERIC(19,4) đủ cho USD nhưng không đủ cho tỷ giá 1 USD = 23.456789 VND: precision bao nhiêu là đủ?',
    'BigDecimal.divide() không có scale và rounding mode ném ArithmeticException: ví dụ thực tế và cách sửa?',
    'BIGINT minor units cho crypto wei: Java long có chứa được 10^18 không, và khi nào cần BigInteger?'
  ],
  tags: ['NUMERIC', 'DECIMAL', 'BIGINT', 'minor units', 'money', 'currency', 'precision', 'scale', 'rounding', 'HALF_UP', 'HALF_EVEN', 'BigDecimal', 'TIMESTAMPTZ', 'FLOAT', 'DOUBLE']
},
{
  id: 'sql-082',
  topic: 'sql',
  level: 'senior',
  q: 'Bảng transactions 500 triệu dòng, partition by month (RANGE trên created_at). Viết DDL tạo partition, index strategy, query pruning, maintenance (detach/attach cho archival), và giải thích tại sao partition key phải là cột trong PRIMARY KEY/UNIQUE.',
  a: `**Tóm tắt:** Partition by RANGE trên {{created_at}} (monthly). Partition key **bắt buộc** nằm trong PRIMARY KEY/UNIQUE để PostgreSQL enforce uniqueness cục bộ. Index: local index trên mỗi partition (account_id, created_at) + global unique index trên id (nếu dùng). Query pruning tự động khi WHERE có created_at. Archival: {{ALTER TABLE ... DETACH PARTITION}} rồi {{ATTACH}} vào schema archive, hoặc {{DROP}} partition cũ. Maintenance: {{pg_partman}} tự động tạo partition mới.
 
### DDL partition by month
~~~sql
-- Bảng gốc (partitioned table)
CREATE TABLE transactions (
    id BIGSERIAL NOT NULL,
    account_id BIGINT NOT NULL,
    amount NUMERIC(19,0) NOT NULL,
    type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- PRIMARY KEY PHẢI chứa partition key (created_at)
    PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);
 
-- Tạo partition cho từng tháng (ví dụ 2026-01 tới 2026-12)
CREATE TABLE transactions_2026_01 PARTITION OF transactions
    FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');
CREATE TABLE transactions_2026_02 PARTITION OF transactions
    FOR VALUES FROM ('2026-02-01') TO ('2026-03-01');
-- ... tạo thêm cho các tháng còn lại
 
-- Default partition bắt lỗi data ngoài phạm vi
CREATE TABLE transactions_default PARTITION OF transactions DEFAULT;
~~~
 
### Vì sao partition key phải trong PRIMARY KEY/UNIQUE
PostgreSQL **không support global unique index** trên partitioned table (đến PG 17 vẫn vậy): mọi unique index/PRIMARY KEY **phải chứa partition key**. Để enforce uniqueness:
- PK/UNIQUE **phải chứa partition key** -> uniqueness chỉ cục bộ trong từng partition.
- Ví dụ: {{PRIMARY KEY (id, created_at)}} -> {{id}} unique trong cùng tháng, nhưng **có thể trùng id giữa các tháng**.
- Cách khắc phục: dùng {{BIGSERIAL}} (sequence global) cho {{id}} -> id không trùng global, dù PK local. Hoặc dùng UUIDv7 (time-ordered) làm id.
 
### Index strategy: local vs global
| Index | Cú pháp | Dùng cho |
|---|---|---|
| **Local** (mỗi partition có index riêng) | {{CREATE INDEX ON transactions (account_id, created_at);}} | Query filter theo account_id + created_at (pruning + index) |
| **Unique local trên id** | {{CREATE UNIQUE INDEX ON transactions (id, created_at);}} | Enforce unique id trong từng partition; id global unique nhờ BIGSERIAL/UUIDv7 |
 
Khuyên dùng **local index** cho hầu hết trường hợp: nhỏ hơn, maintain độc lập, VACUUM/REINDEX per partition.
~~~sql
-- Local index: tự tạo trên mỗi partition
CREATE INDEX idx_txn_acct_time ON transactions (account_id, created_at);
-- Thực tế tạo: idx_txn_acct_time trên transactions_2026_01, _02, ...
 
-- Partial index cho status pending (partition local)
CREATE INDEX idx_txn_pending ON transactions (account_id, created_at)
WHERE status = 'PENDING';
~~~
 
### Query pruning (partition elimination)
Planner **tự bỏ qua partition** khi WHERE chứa partition key với hằng số:
~~~sql
-- PRUNED: chỉ quét transactions_2026_11
SELECT * FROM transactions
WHERE created_at >= '2026-11-01' AND created_at < '2026-12-01'
  AND account_id = 123;
 
-- KHÔNG PRUNED: quét TẤT CẢ partition (Seq Scan từng partition)
SELECT * FROM transactions
WHERE account_id = 123;  -- thiếu created_at
 
-- PRUNED với parameter (PreparedStatement)
SELECT * FROM transactions
WHERE created_at >= $1 AND created_at < $2 AND account_id = $3;
~~~
**Luôn truyền created_at range** trong query, kể cả khi query theo account_id.
 
### Archival: detach/attach partition
Partition cũ (đã đóng tháng, không ghi nữa) di chuyển ra schema archive:
~~~sql
-- 1. Detach partition (metadata only, gần như instant, không lock dữ liệu)
ALTER TABLE transactions DETACH PARTITION transactions_2026_01;
 
-- 2. Tạo schema archive nếu chưa có
CREATE SCHEMA IF NOT EXISTS archive;
 
-- 3. Attach vào bảng archive (cũng metadata only)
ALTER TABLE archive.transactions_2026_01 SET SCHEMA archive;
-- HOẶC: ALTER TABLE archive.transactions ATTACH PARTITION transactions_2026_01
--       FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');
 
-- 4. Nếu không cần nữa: DROP TABLE transactions_2026_01; (instant)
~~~
Ưu điểm: **zero-downtime**, không copy dữ liệu, chỉ đổi metadata. Phục hồi nhanh nếu cần.
 
### Maintenance tự động với pg_partman
~~~sql
-- Cài extension
CREATE EXTENSION pg_partman;
 
-- Tạo partition tự động cho 12 tháng tới, giữ 24 tháng
SELECT partman.create_parent('public.transactions', 'created_at', 'native', 'monthly',
    p_start_partition := '2026-01-01',
    p_premake := 12,
    p_automatic_maintenance := 'on',
    p_retention := '24 months',
    p_retention_schema := 'archive',
    p_retention_keep_table := true);
 
-- Cron job chạy maintenance (pg_cron hoặc pgAgent)
SELECT cron.schedule('partman-maintenance', '0 2 * * *', 'SELECT partman.run_maintenance()');
~~~
{{pg_partman}} tự tạo partition mới, detach partition cũ sang schema {{archive}}, và drop/index maintenance.

### Lỗi hay gặp
- **Quên created_at trong PK**: {{PRIMARY KEY (id)}} -> ERROR: partition key must be part of primary key.
- **Id trùng giữa partition**: dùng BIGSERIAL (sequence global) hoặc UUIDv7 để id global unique.
- **Query thiếu created_at**: full partition scan, chậm 100x. Luôn thêm {{WHERE created_at BETWEEN ...}}.
- **Global unique index**: PG không support. Mọi unique index phải chứa partition key; dùng BIGSERIAL/UUIDv7 cho id global unique.
- **Default partition đầy**: data rơi vào default -> mất pruning. Monitor {{SELECT * FROM transactions_default;}}.
- **Foreign key tới partitioned table**: foreign key (khóa ngoại) là ràng buộc "dòng con chỉ được trỏ tới dòng cha có thật" (VD mỗi order_item phải thuộc một giao dịch tồn tại). Từ PG 12 PostgreSQL **đã hỗ trợ** FK trỏ tới partitioned table, nhưng cột được tham chiếu phải là unique/PK **chứa partition key**. Vì PK ở đây là {{(id, created_at)}} nên FK phải có **hai cột** và bảng con phải lưu thêm bản sao {{created_at}} của giao dịch cha:
~~~sql
-- Bảng con tham chiếu transactions (partitioned) — PG 12+
ALTER TABLE order_items ADD COLUMN transaction_created_at TIMESTAMPTZ;
UPDATE order_items oi SET transaction_created_at = t.created_at
FROM transactions t WHERE t.id = oi.transaction_id;
ALTER TABLE order_items ALTER COLUMN transaction_created_at SET NOT NULL;
ALTER TABLE order_items ADD CONSTRAINT fk_oi_txn
  FOREIGN KEY (transaction_id, transaction_created_at)
  REFERENCES transactions (id, created_at);
~~~
- **Hệ quả khi dùng FK hai cột**: bảng con mang thêm cột {{created_at}} (dư thừa có chủ đích, giống kèm "tháng" theo mã giao dịch); {{DETACH PARTITION}} cha khi còn dòng con tham chiếu sẽ bị chặn — phải xoá/migrate dữ liệu con trước. Trigger hoặc application-level check chỉ còn là phương án thay thế khi **không muốn mang partition key sang bảng con**; đánh đổi là mất enforce tự động của DB nên phải tự lo race condition và dữ liệu mồ côi.

### Ví dụ đời thực
Bảng transactions 500M rows, 2 TB. Partition by month: mỗi partition ~40M rows, 160 GB. Query đối soát tháng: pruning + local index -> 2 giây (trước 45 phút). Archival tháng 01/2026: {{DETACH PARTITION}} 50ms, {{ATTACH}} vào archive 30ms, zero downtime. {{pg_partman}} chạy 2h sáng: tự tạo partition 2026-12, detach 2024-11 sang archive. Index local: REINDEX partition 2026-11 mất 3 phút (vs 6 giờ full table). FK tới accounts (bảng thường, chiều từ partitioned table tới bảng thường): khai báo trực tiếp {{FOREIGN KEY (account_id) REFERENCES accounts(id)}} — PostgreSQL hỗ trợ chiều này.

### Trả lời mẫu khi phỏng vấn
Tôi partition transactions by RANGE trên created_at hàng tháng. PK phải chứa created_at -> {{PRIMARY KEY (id, created_at)}}, dùng BIGSERIAL để id global unique. Local index trên (account_id, created_at) cho query pruning. Query luôn truyền created_at range. Archival: {{DETACH PARTITION}} -> {{ATTACH}} vào schema archive, instant, zero downtime. Dùng pg_partman tự động tạo partition mới 12 tháng trước, detach cũ 24 tháng. Không có global unique index trên PostgreSQL, nhưng từ PG 12 FK tới partitioned table đã được hỗ trợ — với điều kiện FK gồm cả partition key {{(transaction_id, transaction_created_at) -> (id, created_at)}}; trigger chỉ là phương án thay thế khi không muốn mang partition key sang bảng con.
 
> Senior tip: Partition key selection quyết định mọi thứ. created_at tốt cho time-series (pruning tự nhiên), nhưng nếu query thường lọc theo account_id KHÔNG có time range, hãy cân nhắc hash partition trên account_id (PG 11+) hoặc composite range-hash (PG 13+). Đừng partition chỉ vì "bảng lớn" — partition phải giải quyết được query pattern thực tế.
`,
  follow: [
    'Tại sao unique index trên partitioned table phải chứa partition key, và cách nào có id global unique?',
    'Hash partition trên account_id khác gì range partition trên created_at, và khi nào chọn cái nào?',
    'Từ PG 12 làm sao tạo foreign key tới partitioned table, và vì sao FK phải gồm cả partition key?'
  ],
  tags: ['partition', 'RANGE', 'created_at', 'PRIMARY KEY', 'local index', 'global index', 'query pruning', 'DETACH PARTITION', 'ATTACH PARTITION', 'archival', 'pg_partman', 'zero-downtime']
},
{
  id: 'sql-083',
  topic: 'sql',
  level: 'senior',
  q: 'So sánh soft delete (cột deleted_at) vs audit table (bảng riêng lưu lịch sử) cho fintech. Khi nào chọn cái nào, impact lên query, index, unique constraint, FK, và GDPR right to be forgotten.',
  a: `**Tóm tắt:** Soft delete: thêm cột {{deleted_at}}/{{is_deleted}}, query thêm {{WHERE deleted_at IS NULL}}. Audit table: trigger ghi mọi thay đổi vào bảng lịch sử riêng. Fintech **bắt buộc audit table** cho ledger/accounts (luật bắt buộc lưu vết), soft delete chỉ cho dữ liệu reference (category, config). Soft delete phá vỡ unique constraint (cần partial unique index), FK trỏ tới bản đã xóa, GDPR khó xoá thật. Audit table tách biệt, query chính nhanh, unique/FK bình thường, GDPR xoá audit riêng.
 
### Soft delete (cột deleted_at)
~~~sql
ALTER TABLE accounts ADD COLUMN deleted_at TIMESTAMPTZ;
CREATE INDEX idx_accounts_active ON accounts (user_id, currency) WHERE deleted_at IS NULL;
-- Unique constraint: chỉ unique cho active
CREATE UNIQUE INDEX uq_accounts_active ON accounts (user_id, currency) WHERE deleted_at IS NULL;
 
-- Query phải luôn filter
SELECT * FROM accounts WHERE user_id = 123 AND deleted_at IS NULL;
 
-- Soft delete
UPDATE accounts SET deleted_at = now() WHERE id = 123;
 
-- Restore
UPDATE accounts SET deleted_at = NULL WHERE id = 123;
~~~
 
### Audit table (bảng lịch sử riêng)
~~~sql
CREATE TABLE accounts_audit (
    id BIGSERIAL PRIMARY KEY,
    account_id BIGINT NOT NULL,
    operation TEXT NOT NULL,          -- INSERT, UPDATE, DELETE
    old_data JSONB,                   -- null cho INSERT
    new_data JSONB,                   -- null cho DELETE
    changed_by BIGINT,                -- user/system
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    transaction_id BIGINT             -- link to business transaction
);
CREATE INDEX idx_audit_acct_time ON accounts_audit (account_id, changed_at DESC);
 
-- Trigger ghi audit
CREATE OR REPLACE FUNCTION audit_accounts() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        INSERT INTO accounts_audit (account_id, operation, old_data, changed_by)
        VALUES (OLD.id, 'DELETE', to_jsonb(OLD), current_user_id());
        RETURN OLD;
    ELSIF TG_OP = 'UPDATE' THEN
        INSERT INTO accounts_audit (account_id, operation, old_data, new_data, changed_by)
        VALUES (NEW.id, 'UPDATE', to_jsonb(OLD), to_jsonb(NEW), current_user_id());
        RETURN NEW;
    ELSIF TG_OP = 'INSERT' THEN
        INSERT INTO accounts_audit (account_id, operation, new_data, changed_by)
        VALUES (NEW.id, 'INSERT', to_jsonb(NEW), current_user_id());
        RETURN NEW;
    END IF;
    RETURN NULL;
END $$;
 
CREATE TRIGGER trg_audit_accounts
AFTER INSERT OR UPDATE OR DELETE ON accounts
FOR EACH ROW EXECUTE FUNCTION audit_accounts();
~~~
 
### So sánh chi tiết
| Tiêu chí | Soft delete | Audit table |
|---|---|---|
| **Query chính** | Phải {{WHERE deleted_at IS NULL}} mọi nơi (dễ quên) | Không ảnh hưởng, query bình thường |
| **Unique constraint** | Phải partial unique index {{WHERE deleted_at IS NULL}} (PG 15+) | Unique bình thường, không bị ảnh hưởng |
| **Foreign key** | FK trỏ tới bản soft-deleted -> dữ liệu "ma" | FK trỏ tới bản active, lịch sử tách biệt |
| **Index size** | Index chứa cả deleted row (trừ partial) | Bảng chính nhỏ gọn, index nhỏ |
| **Storage** | Dữ liệu xóa vẫn ở bảng chính | Lịch sử ở bảng riêng, có thể partition/archive |
| **GDPR right to be forgotten** | Khó: phải hard delete (UPDATE -> DELETE) hoặc anonymize cột | Dễ: {{DELETE FROM audit WHERE account_id = ? AND changed_at < ?}} |
| **Point-in-time query** | Khó: cần {{deleted_at > '2026-01-01'}} | Dễ: {{SELECT * FROM audit WHERE account_id = ? AND changed_at <= ? ORDER BY changed_at DESC LIMIT 1}} |
| **Performance** | Mọi query scan thêm deleted row (nếu không partial index) | Zero overhead cho query chính |
| **Complexity** | Đơn giản, nhưng dễ bug quên filter | Trigger + bảng riêng, nhưng tách biệt rõ ràng |
 
### Khi nào dùng cái nào
| Dữ liệu | Khuyên dùng | Lý do |
|---|---|---|
| **accounts, ledger, transactions, KYC** | **Audit table** | Luật fintech bắt buộc audit trail, point-in-time, GDPR xoá lịch sử riêng |
| **User profile, preferences** | Audit table (PII) | GDPR, lịch sử thay đổi PII |
| **Category, config, reference data** | Soft delete | Ít thay đổi, không cần audit chi tiết, restore dễ |
| **Idempotency key, nonce** | Hard delete (TTL) | Chỉ dùng một lần, TTL tự dọn |
| **Session, cache, temp** | Hard delete / TTL | Không cần lịch sử |
 
### Unique constraint với soft delete
Partial unique index hoạt động trên PostgreSQL hiện tại: {{CREATE UNIQUE INDEX ... WHERE deleted_at IS NULL}} -> chỉ unique cho row active, soft-deleted rows nằm ngoài index nên không chặn insert row mới cùng (user_id, currency).
{{INSERT ... ON CONFLICT}} cần mệnh đề {{WHERE deleted_at IS NULL}} khớp predicate index để phát hiện conflict đúng; thiếu predicate thì PostgreSQL không áp dụng partial index.
 
### GDPR right to be forgotten
Soft delete: user yêu cầu xoá -> phải {{UPDATE SET deleted_at = now(), email = 'deleted@...', phone = '...'}} (anonymize) VÀ {{DELETE FROM ... WHERE deleted_at IS NOT NULL AND ...}} (hard delete sau retention). Rối.
Audit table: {{DELETE FROM accounts_audit WHERE account_id = ?}} xong. Bảng chính {{DELETE FROM accounts WHERE id = ?}} (hard delete). Sạch.

### Lỗi hay gặp
- **Quên {{WHERE deleted_at IS NULL}}** trong query -> leak dữ liệu đã xóa (security bug).
- **Partial unique index + ON CONFLICT**: PG báo conflict với deleted row -> insert fail.
- **FK trỏ tới soft-deleted row**: {{JOIN}} vẫn thấy -> logic nghiệp vụ sai (ví dụ chuyển tiền cho tài khoản đã đóng).
- **Audit trigger chậm**: JSONB to_jsonb() trên row lớn. Chỉ audit cột cần thiết: {{jsonb_build_object('balance', NEW.balance, 'status', NEW.status)}}.
- **Audit table không partition**: audit lớn -> chậm. Partition audit by month trên changed_at.
- **Không có transaction_id trong audit**: không liên kết được business transaction -> khó debug.
 
### Ví dụ đời thực
Hệ thống ví 1M user. Bảng accounts dùng soft delete: query quên filter -> 500 tài khoản đã đóng vẫn hiển thị, khách chuyển tiền vào tài khoản đóng -> incident. Chuyển sang audit table: trigger ghi accounts_audit (partition by month), bảng accounts chỉ 1M rows active. Unique (user_id, currency) hoạt động bình thường. GDPR request: {{DELETE FROM accounts_audit WHERE account_id = ?}} 200ms, {{DELETE FROM accounts WHERE id = ?}} 5ms. Đối soát point-in-time: {{SELECT * FROM accounts_audit WHERE account_id = ? AND changed_at <= '2026-11-17' ORDER BY changed_at DESC LIMIT 1}}.
 
### Trả lời mẫu khi phỏng vấn
Fintech bắt buộc audit table cho ledger/accounts/transactions vì luật yêu cầu audit trail, point-in-time reconstruction, và GDPR right to be forgotten. Soft delete chỉ dùng cho reference data (category, config). Soft delete phá vỡ unique constraint (cần partial unique index PG 15+), FK trỏ tới bản xóa, mọi query phải filter deleted_at (dễ quên -> leak data), GDPR phải hard delete rối. Audit table tách biệt: bảng chính nhỏ, query nhanh, unique/FK bình thường, point-in-time query đơn giản, GDPR xoá audit riêng. Tôi dùng trigger AFTER INSERT/UPDATE/DELETE ghi JSONB vào audit table partition by month, có transaction_id để trace.
 
> Senior tip: Đừng bao giờ soft delete dữ liệu tiền. Luật ngân hàng/PCI-DSS/GDPR yêu cầu audit trail immutable. Soft delete là cho "danh mục hàng hóa", không phải cho "số dư ví". Nếu interviewer hỏi "tại sao không soft delete accounts?", câu trả lời: "vì tôi không muốn giải thích cho examiner tại sao số dư tài khoản đã đóng vẫn xuất hiện trong báo cáo".
`,
  follow: [
    'Partial unique index WHERE deleted_at IS NULL có hoạt động với ON CONFLICT không?',
    'Audit table partition by month trên changed_at: query point-in-time như thế nào?',
    'Trigger audit dùng to_jsonb(OLD) trên row 100 cột: impact performance và cách tối ưu?'
  ],
  tags: ['soft delete', 'deleted_at', 'audit table', 'trigger', 'JSONB', 'unique constraint', 'partial index', 'foreign key', 'GDPR', 'right to be forgotten', 'point-in-time', 'fintech compliance']
},
{
  id: 'sql-084',
  topic: 'sql',
  level: 'senior',
  q: 'Migration zero-downtime expand/contract với Flyway cho fintech (thêm cột NOT NULL có default, đổi tiền NUMERIC sang BIGINT minor units, xoá cột cũ, rename cột): bạn dùng callback beforeMigrate/afterMigrate để dual-write, backfill, verify thế nào?',
  a: `**Tóm tắt:** Zero-downtime migration dùng **expand/contract pattern**: mở rộng schema (thêm cột/bảng mới) -> dual-write -> backfill -> verify -> chuyển đọc -> thu hẹp (xóa cột cũ). Flyway callback {{beforeMigrate}}/{{afterMigrate}} phối hợp với deploy. Không bao giờ {{ALTER TABLE ... ADD COLUMN NOT NULL DEFAULT}} trên bảng lớn (lock AccessExclusive). Thay vào đó: thêm nullable -> backfill batch -> {{ALTER COLUMN SET NOT NULL}} (metadata only). Đổi kiểu: thêm cột mới -> dual-write -> backfill -> switch -> drop cũ.
 
### Nguyên tắc expand/contract
| Giai đoạn | Hành động | Deploy |
|---|---|---|
| **Expand** | Thêm cột/bảng/index mới (nullable, không break code cũ) | Deploy v1 (code ghi cả cũ và mới) |
| **Migrate** | Backfill dữ liệu cũ sang cột mới (batch, idempotent) | Chạy migration script |
| **Verify** | So sánh dữ liệu cũ vs mới, kiểm tra consistency | Chạy verification script |
| **Switch** | Chuyển đọc sang cột mới (feature flag hoặc deploy v2) | Deploy v2 (code chỉ đọc mới) |
| **Contract** | Xóa cột/bảng cũ, drop index không dùng | Deploy v3 (code gỡ dual-write) |
 
### Flyway callback orchestration
~~~sql
-- flyway/callbacks/beforeMigrate__init_dual_write.sql
-- Chạy TRƯỚC migration: bật feature flag dual-write (nếu dùng config table)
INSERT INTO app_config (key, value) VALUES ('dual_write_enabled', 'true')
ON CONFLICT (key) DO UPDATE SET value = 'true';
 
-- flyway/callbacks/afterMigrate__verify_and_cleanup.sql
-- Chạy SAU migration: verification + cleanup
-- 1. Verification: so sánh row count, sum, sample
DO $$
DECLARE
    old_count BIGINT; new_count BIGINT;
    old_sum NUMERIC; new_sum NUMERIC;
BEGIN
    SELECT COUNT(*), SUM(balance) INTO old_count, old_sum FROM accounts WHERE balance IS NOT NULL;
    SELECT COUNT(*), SUM(balance_minor) INTO new_count, new_sum FROM accounts WHERE balance_minor IS NOT NULL;
    IF old_count <> new_count OR old_sum <> new_sum THEN
        RAISE EXCEPTION 'Verification failed: count=% vs %, sum=% vs %', old_count, new_count, old_sum, new_sum;
    END IF;
    -- Sample check 1000 rows
    IF EXISTS (
        SELECT 1 FROM accounts
        WHERE balance IS NOT NULL AND balance_minor IS NOT NULL
        AND balance * 10000 <> balance_minor  -- scale 4 như Case 2
        LIMIT 1000
    ) THEN
        RAISE EXCEPTION 'Sample mismatch detected';
    END IF;
END $$;
 
-- 2. Tắt dual-write flag sau khi deploy v2 đã ổn định (tuần sau)
-- INSERT INTO app_config (key, value) VALUES ('dual_write_enabled', 'false') ...
~~~
 
### Case 1: Thêm cột NOT NULL có default (bảng lớn)
**SAI trên PG < 11** (rewrite toàn bảng, AccessExclusive lock, block toàn bảng). **PG 11+**: cùng câu lệnh metadata-only nếu default là hằng -> an toàn:
~~~sql
ALTER TABLE accounts ADD COLUMN status TEXT NOT NULL DEFAULT 'ACTIVE';
~~~
**ĐÚNG** (3 bước, zero-downtime):
~~~sql
-- V1: Expand - thêm nullable
ALTER TABLE accounts ADD COLUMN status TEXT;
-- Index nếu cần filter
CREATE INDEX CONCURRENTLY idx_accounts_status ON accounts (status) WHERE status IS NOT NULL;
 
-- V1 Deploy: code ghi status = 'ACTIVE' cho row mới, đọc {{COALESCE(status, 'ACTIVE')}}
 
-- V2 Migration: Backfill batch (mỗi batch 10k, commit, sleep 100ms)
DO $$
DECLARE
    batch_size CONSTANT INT := 10000;
    updated INT := 1;
BEGIN
    WHILE updated > 0 LOOP
        UPDATE accounts SET status = 'ACTIVE'
        WHERE status IS NULL
        AND id IN (SELECT id FROM accounts WHERE status IS NULL ORDER BY id LIMIT batch_size)
        RETURNING 1 INTO updated;
        COMMIT;
        PERFORM pg_sleep(0.1);  -- cho autovacuum, giảm replication lag
    END LOOP;
END $$;
 
-- V2: SET NOT NULL (full scan bảng; chạy low-traffic + lock_timeout)
SET lock_timeout = '5s';
ALTER TABLE accounts ALTER COLUMN status SET NOT NULL;
 
-- V3 Deploy: gỡ COALESCE, đọc trực tiếp status
 
-- V3 Migration (tuần sau): Contract - drop default nếu có
ALTER TABLE accounts ALTER COLUMN status DROP DEFAULT;
~~~
 
### Case 2: Đổi kiểu tiền NUMERIC(19,4) -> BIGINT minor units (×10000)
~~~sql
-- V1: Expand - thêm cột mới
ALTER TABLE accounts ADD COLUMN balance_minor BIGINT;
CREATE INDEX CONCURRENTLY idx_accounts_balance_minor ON accounts (balance_minor);
 
-- V1 Deploy: Dual-write
--   WRITE: UPDATE accounts SET balance = ?, balance_minor = round(? * 10000) WHERE id = ?
--   READ:  COALESCE(balance_minor, round(balance * 10000))
 
-- V2 Migration: Backfill
UPDATE accounts SET balance_minor = round(balance * 10000)
WHERE balance_minor IS NULL;
-- Batch nếu bảng lớn (như Case 1)
 
-- V2: Verification (callback afterMigrate)
-- So sánh balance_minor = round(balance * 10000) cho 100% rows
 
-- V3 Deploy: Switch read sang balance_minor, gỡ dual-write
 
-- V4 Migration: Contract
ALTER TABLE accounts DROP COLUMN balance;
ALTER TABLE accounts RENAME COLUMN balance_minor TO balance;
-- Primary key/unique/index tự động update
~~~
 
### Case 3: Xóa cột không dùng
**SAI**: {{ALTER TABLE DROP COLUMN}} ngay (lock, break code đang đọc).
**ĐÚNG**:
~~~sql
-- V1 Deploy: Code ngưng đọc cột (đã deploy v2 không dùng cột này)
-- V2 Migration: Đợi 1-2 tuần đảm bảo không còn query nào dùng cột
ALTER TABLE accounts DROP COLUMN old_column;
~~~
 
### Case 4: Rename cột
Không {{RENAME COLUMN}} trực tiếp (break code).
~~~sql
-- V1: Expand - thêm cột mới, dual-write
ALTER TABLE accounts ADD COLUMN new_name TEXT;
-- Trigger hoặc application dual-write
 
-- V2: Backfill + Verify
 
-- V3 Deploy: Switch read/write sang new_name
 
-- V4: Contract
ALTER TABLE accounts DROP COLUMN old_name;
~~~
 
### Backfill batch pattern (an toàn cho replication)
~~~sql
-- Function backfill dùng trong migration
CREATE OR REPLACE FUNCTION backfill_batch(
    p_table TEXT, p_set_col TEXT, p_where_col TEXT, p_batch_size INT DEFAULT 10000
) RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE
    updated INT := 1;
BEGIN
    WHILE updated > 0 LOOP
        EXECUTE format('
            UPDATE %I SET %I = %I
            WHERE %I IS NULL
            AND id IN (SELECT id FROM %I WHERE %I IS NULL ORDER BY id LIMIT %L)
        ', p_table, p_set_col, p_set_col, p_where_col, p_table, p_where_col, p_batch_size)
        INTO updated;
        COMMIT;
        PERFORM pg_sleep(0.1);
    END LOOP;
END $$;
 
-- Gọi: SELECT backfill_batch('accounts', 'status', 'status', 10000);
~~~
 
### Lỗi hay gặp
- **ADD COLUMN NOT NULL DEFAULT** trên bảng 500M rows: lock 30 phút, outage.
- **DROP COLUMN** trước khi code ngưng dùng: crash production.
- **Backfill không batch**: transaction quá lớn, WAL bloat, replication lag, rollback lâu.
- **Quên verification**: dữ liệu mới sai mà không biết, switch xong thì incident.
- **Không có feature flag dual-write**: phải deploy cùng lúc migration -> coupling, rollback khó.
- **RENAME COLUMN** mà không dual-write: code cũ đọc cột cũ -> NULL.
- **Flyway callback order sai**: {{beforeMigrate}} chạy sau migration -> dual-write chưa bật khi migration chạy.
 
### Ví dụ đời thực
Fintech đổi {{accounts.balance NUMERIC(19,4)}} -> {{BIGINT minor units}} cho 2M tài khoản, 500M transactions.
Tuần 1: V1 migration thêm {{balance_minor}}, V1 deploy dual-write (feature flag). Backfill 2M rows batch 10k, 45 phút, zero downtime.
Tuần 2: V2 migration verification (callback afterMigrate pass). V2 deploy switch read.
Tuần 3: V3 migration drop {{balance}}, rename {{balance_minor}} -> {{balance}}. INSERT/UPDATE nhanh 20%, index nhỏ 35%.
Flyway callbacks tự động bật/tắt feature flag, verification fail sẽ stop pipeline. Không có incident, p99 không tăng.

### Trả lời mẫu khi phỏng vấn
Tôi dùng expand/contract pattern cho zero-downtime migration. Nguyên tắc: expand (thêm cột nullable) -> dual-write deploy -> backfill batch -> verify -> switch read -> contract (drop cột cũ). Không bao giờ ADD COLUMN NOT NULL DEFAULT hay DROP COLUMN trực tiếp trên bảng lớn. Flyway callback beforeMigrate bật feature flag dual-write, afterMigrate chạy verification (so sánh count, sum, sample). Đổi kiểu tiền: thêm cột BIGINT, dual-write round(*10000), backfill, verify, switch, rename. Backfill batch 10k rows, commit, sleep 100ms để không chặn replication. Tuần 1 expand, tuần 2 verify+switch, tuần 3 contract.
 
> Senior tip: Migration là phần nguy hiểm nhất trong deploy. Hãy có runbook: rollback plan cho từng bước, verification script có thể chạy độc lập, feature flag để tắt dual-write ngay nếu sai. Và luôn test migration trên staging với dữ liệu production-scale (pg_dump --data-only -> anonymize -> restore) trước khi lên prod.
`,
  follow: [
    'Flyway callback beforeMigrate/afterMigrate chạy ở đâu trong lifecycle, và lỗi trong callback có rollback migration không?',
    'Dual-write với feature flag: nếu flag bật nhưng migration chưa chạy xong, code ghi cột mới NULL -> sai không?',
    'Backfill batch 10k rows: tại sao sleep 100ms, và replication lag monitor metric nào?'
  ],
  tags: ['Flyway', 'zero-downtime', 'expand/contract', 'migration', 'dual-write', 'backfill', 'beforeMigrate', 'afterMigrate', 'feature flag', 'verification', 'ALTER TABLE', 'NOT NULL', 'DROP COLUMN', 'RENAME COLUMN']
},
{
  id: 'sql-085',
  topic: 'sql',
  level: 'senior',
  q: 'Oracle và PostgreSQL xử lý MVCC khác nhau thế nào?',
  a: `**Tóm tắt:** Cả hai dùng MVCC nhưng Oracle lưu bản cũ trong undo segment (ORA-01555 nếu hết), PostgreSQL lưu bản cũ trong bảng (tuple version) và dọn bằng VACUUM (chậm dọn gây bloat).

### Oracle: undo segment
UPDATE/DELETE ghi bản cũ vào undo segment. Query dài đọc từ undo; nếu retention hết -> ORA-01555. Tuning: UNDO_RETENTION, tablespace đủ lớn, tránh transaction dài.

### PostgreSQL: tuple version + VACUUM
UPDATE tạo row mới và đánh dấu row cũ dead; VACUUM dọn. Chậm dọn -> bloat. Long transaction giữ snapshot -> dead tuple không dọn.

### So sánh
| Tiêu chí | Oracle | PostgreSQL |
|---|---|---|
| Bảng phình | không | có nếu VACUUM chậm |
| Long query | ORA-01555 | bloat |
| Hot update | chain row | HOT update |

### Ví dụ đời thực
Batch UPDATE 5 triệu row trong 1 transaction -> dead tuple 5 triệu, autovacuum blocked -> query 200ms lên 8s. Xử lý: batch 10k commit, monitor n_dead_tup.

### Trả lời mẫu khi phỏng vấn
Cả hai MVCC nhưng lưu bản cũ khác nhau. Oracle undo -> ORA-01555. PostgreSQL tuple version + VACUUM -> bloat. Tránh transaction dài, batch commit, monitor.

### Cơ chế chi tiết: tại sao Oracle báo ORA-01555
Oracle giữ bản cũ trong undo tablespace với retention time. Query dài cần đọc snapshot tại thời điểm bắt đầu; nếu undo bị ghi đè trước khi query xong -> ORA-01555. Điều này xảy ra khi có transaction ghi lớn đồng thời. Giải pháp: tăng UNDO_RETENTION, tablespace đủ lớn, tránh long-running query cùng lúc với batch lớn.

### Cơ chế chi tiết: vì sao PostgreSQL phình
Mỗi UPDATE tạo tuple mới, tuple cũ trở thành dead. Autovacuum dọn khi dead tuple vượt threshold. Nếu transaction dài giữ snapshot, dead tuple không dọn được -> bloat. HOT update giúp khi UPDATE không đổi indexed column và có chỗ trống trong page.

### Khi nào dùng cái nào
- Oracle: workload OLTP nhiều update, cần flashback query.
- PostgreSQL: chi phí thấp, community, nhưng cần monitor bloat và tuning autovacuum.

### Pitfall production
- PostgreSQL: autovacuum bị disable hoặc threshold quá cao -> bloat tăng dần.
- Oracle: UNDO tablespace nhỏ -> ORA-01555 trong báo cáo dài.

### Ví dụ đời thực (mở rộng)
Hệ thống e-commerce: batch update giá 5 triệu SKU trong 1 transaction -> PostgreSQL dead tuple 5 triệu, autovacuum blocked -> p95 query từ 200ms lên 8s. Xử lý: batch 10k commit, theo dõi n_dead_tup qua pg_stat_user_tables, đặt autovacuum_vacuum_scale_factor thấp hơn cho bảng lớn.
### Bảng trade-off tổng hợp
| Tiêu chí | Oracle | PostgreSQL |
|---|---|---|
| Lưu bản cũ | undo segment | tuple version trong heap |
| Long query | ORA-01555 snapshot too old | bloat, vacuum bị chặn |
| Hot update | chained rows | HOT update trong page |
| Chi phí storage | undo TS | heap + WAL |
| Khả năng flashback | có (Flashback Query) | không native |
| Dọn dẹp | tự động theo retention | VACUUM/autovacuum thủ công/cấu hình |

### Trả lời mẫu mở rộng
Khi phỏng vấn, nhấn mạnh: cả hai MVCC nhưng placement khác nhau dẫn tới failure mode khác nhau. Oracle undo retention -> ORA-01555 khi retention hết. PostgreSQL heap version -> bloat khi vacuum chậm. Production: batch commit, monitor n_dead_tup, đặt statement_timeout và idle_in_transaction_session_timeout.
> Senior tip: Long transaction là kẻ thù của cả hai; tránh giữ transaction mở lâu, trên PostgreSQL đặt statement_timeout và idle_in_transaction_session_timeout.
`,
  follow: ['HOT update là gì?', 'pg_repack vs VACUUM FULL?', 'Oracle Flashback query?'],
  tags: ['MVCC', 'Oracle', 'PostgreSQL', 'VACUUM', 'bloat']
}
,
{
  id: 'sql-086',
  topic: 'sql',
  level: 'senior',
  q: 'Dùng SELECT FOR UPDATE NOWAIT / SKIP LOCKED để xây job queue trong PostgreSQL?',
  a: `**Tóm tắt:** SKIP LOCKED cho nhiều worker claim job không chờ nhau; NOWAIT fail nhanh. Kết hợp transaction ngắn + status transition + idempotency.

### Cơ chế
FOR UPDATE khóa row. NOWAIT: nếu đã lock -> lỗi ngay. SKIP LOCKED: bỏ qua row đang lock, lấy row khác.

### Pattern
SELECT id, payload FROM jobs WHERE status='pending' ORDER BY created_at LIMIT 1 FOR UPDATE SKIP LOCKED;

Sau đó UPDATE status='processing' trong cùng transaction, commit. Worker khác không thấy row đó.

### Java/Hibernate
Dùng native query hoặc @Lock PESSIMISTIC_WRITE với hint skip locked. Transaction ngắn: claim + mark processing rồi commit, xử lý ngoài transaction, sau UPDATE completed/failed. Idempotency qua unique key.

### Pitfall
Worker crash sau claim -> job stuck. Cần heartbeat/reclaim job processing > X phút. Index trên (status, created_at).

### Ví dụ đời thực
5 worker Java, job 2-5s, SKIP LOCKED throughput ~1 job/worker, không contention. Reclaim job > 10 phút.

### Trả lời mẫu khi phỏng vấn
SKIP LOCKED là chuẩn làm queue trong PostgreSQL. Transaction ngắn claim + status update, xử lý ngoài transaction. Cần idempotency, heartbeat reclaim, index phù hợp.

### Khi nào không dùng SKIP LOCKED
Nếu job cần strict ordering hoặc xử lý toàn bộ batch theo thứ tự, SKIP LOCKED có thể bỏ sót job đang bị lock bởi worker khác. Dùng advisory lock hoặc queue table riêng. Monitor job stuck qua heartbeat.

### Bảng so sánh NOWAIT vs SKIP LOCKED
| Tiêu chí | NOWAIT | SKIP LOCKED |
|---|---|---|
| Row đang lock | lỗi ngay | bỏ qua |
| Throughput | thấp | cao |
| Phù hợp | claim duy nhất | nhiều worker |

### Senior tip mở rộng
Đặt statement_timeout và lock_timeout để tránh worker treo. Dùng partial index trên status='pending' để claim nhanh. Reclaim job stuck bằng cron mỗi 5 phút.
### Java code mẫu claim job
~~~java
@Transactional
public Optional<Job> claim() {
  List<Job> rows = em.createNativeQuery(
    "SELECT id, payload FROM jobs WHERE status='pending' ORDER BY created_at LIMIT 1 FOR UPDATE SKIP LOCKED", Job.class)
    .getResultList();
  if (rows.isEmpty()) return Optional.empty();
  Job j = rows.get(0);
  j.setStatus("processing");
  j.setClaimedAt(Instant.now());
  return Optional.of(j);
}
~~~

### Pitfall production (mở rộng)
- Worker crash sau claim -> job stuck processing. Cần reclaim job processing > 10 phút.
- Index thiếu -> claim scan toàn bảng.
- Transaction mở trong lúc xử lý -> lock giữ lâu -> contention.
### Quan sát và metric
Theo dõi: jobs_pending gauge, jobs_processing gauge, claim_latency histogram, reclaim_count. Alert khi jobs_processing > 2x worker count hoặc claim_latency p99 > 100ms. Dùng pg_stat_activity để xem transaction dài.

### Trả lời mẫu mở rộng
SKIP LOCKED là chuẩn làm queue trong PostgreSQL. Claim transaction ngắn: claim + status update rồi commit, xử lý ngoài transaction, sau UPDATE completed/failed. Cần idempotency, heartbeat reclaim, index partial trên status='pending'. Không giữ transaction mở trong lúc xử lý job.
> Senior tip: Đừng giữ transaction mở trong lúc xử lý job.
`,
  follow: ['NOWAIT vs SKIP LOCKED?', 'Reclaim job kẹt?', 'Hibernate 6 hỗ trợ SKIP LOCKED?'],
  tags: ['SKIP LOCKED', 'FOR UPDATE', 'job queue', 'PostgreSQL']
}
,
{
  id: 'sql-087',
  topic: 'sql',
  level: 'senior',
  q: 'Sequence vs IDENTITY trong PostgreSQL và batch insert với Hibernate?',
  a: `**Tóm tắt:** IDENTITY là cơ chế sinh id tự động của DB, đơn giản nhưng không hỗ trợ batch insert vì mỗi insert sẽ yêu cầu DB gán id ngay lập tức và transaction phải chờ. Sequence (PostgreSQL) cho phép pre-allocate id qua allocationSize trong Hibernate, giúp batch insert hiệu quả vì có thể lấy nhiều id cùng lúc mà không cần round-trip đến DB. Import lượng lớn nên dùng sequence + allocationSize phù hợp với kịch bản bulk operation. IDENTITY nên dùng cho id kỹ thuật của entity nhỏ, khi cần số liệu liên tục cho nghiệp vụ thì tách cơ chế sang bảng bộ đếm riêng.

### Cơ chế Sequence trong PostgreSQL
1. **Tạo sequence**: CREATE SEQUENCE hibernate_seq START 1 INCREMENT 1 – sequence là object độc lập với bảng, sinh số tăng dần.
2. **Lấy id**: nextval('hibernate_seq') trả ra id tiếp theo **trước** khi INSERT. Cách này cho phép client gọi nextval lấy nhiều id cùng lúc mà không cần insert ngay, vì sequence không nằm trong transaction – nếu transaction rollback, sequence vẫn giữ id đó (vì vậy có thể "lở mước").
3. **Hibernate allocation**: SequenceGenerator allocationSize=50 nói cho Hibernate lần đầu gọi nextval sẽ lấy 50 id liên tiếp (1–50), lưu vào cache trong JVM. Khi insert, Hibernate lấy từ cache không cần nói với DB. Khi cache hết, Hibernate gọi lại nextval để lấy bộ mới.
4. **Batch insert**: Với batch size 100, Hibernate có 50 id trong cache, có thể insert 50 row cùng một lúc thông qua PreparedStatement với nhiều giá trị, giảm thiểu network round-trips. Kết quả: import 1 triệu sản phẩm dùng sequence + batch có thể hoàn thành dưới 10 giây, trong khi IDENTITY cần insert từng row và chờ DB gán id → có thể mất 30–60 phút.

### Cơ chế IDENTITY trong PostgreSQL
1. **Định nghĩa**: {{code}}id BIGINT GENERATED BY DEFAULT AS IDENTITY{{code}} trên cột primary key.
2. **Hibernate**: {{code}}@GeneratedValue(strategy=IDENTITY){{code}} – Hibernate không biết trước id sẽ là gì. Khi INSERT, DB sẽ sinh id và return cho Hibernate thông qua {{code}}Statement.RETURN_GENERATED_KEYS{{code}}.
3. **Không có pre-allocate**: Mỗi INSERT phải thực hiện một câu lệnh, DB sinh id duy nhất và gán cho row. Hibernate không thể cache id trước vì mỗi id phụ thuộc vào state của sequence trên DB và có thể bị ảnh hưởng bởi transaction khác.
4. **Batch size bị ignore**: Dù thiết lập {{code}}hibernate.jdbc.batch_size=100{{code}}, Hibernate vẫn phải insert từng row riêng lẻ vì mỗi row cần id từ DB, và JDBC batch không có thể cache id trước cho nhiều row cùng một lúc như sequence. Do đó, throughput batch insert với IDENTITY thấp gấp 10–50 lần so với sequence.

### So sánh thực tế: Sequence vs IDENTITY

| Đặc điểm | Sequence | IDENTITY |
|---|---|---|
| **Pre-allocate id** | Có – có thể lấy nhiều id cùng lúc qua allocationSize | Không – mỗi insert phải chờ DB sinh id |
| **Batch insert** | Hiệu quả – có thể gửi nhiều row 1 lúc qua PreparedStatement | Kém – mỗi row cần round-trip để lấy id |
| **Lở mước khi rollback** | Sequence không thu hồi id sau rollback → lở mước nhỏ | Tương tự, nhưng vì không cache nên ít hơn |
| **Hiệu năng import lớn** | Rất nhanh – import 1 triệu bản ghi vài giây | Chậm – import 1 triệu bản ghi 30–60 phút |
| **Dùng cho nghiệp vụ** | Khuyến nghị – có thể kiểm soát, phù hợp bulk | Không khuyến nghị – id có thể bị gap |
| **Dùng cho id kỹ thuật** | Chấp nhận được | Mặc định lựa chọn |

### Ví dụ đời thực
Hệ thống nhập kho nhập 1 triệu sản phẩm mới mỗi ngày.

**Trường hợp sử dụng Sequence:**
- Thiết lập {{code}}@SequenceGenerator(allocationSize=100){{code}} và {{code}}hibernate.jdbc.batch_size=100{{code}}.
- import chạy vào 01:00 sáng, hoàn thành 01:05 sáng (5 phút cho 1 triệu bản ghi).
- CPU DB ít tải, WAL sinh ra ít hơn do ít round-trip.
- Nếu có lỗi batch một phần, các id còn lại vẫn có sẵn trong cache, có thể retry phần lỗi.

**Trường hợp sử dụng IDENTITY:**
- Thiết kế entity với {{code}}@GeneratedValue(strategy=IDENTITY){{code}}.
- import gọi repo.save() từng đối tượng.
- Mặc dù cài đặt {{code}}hibernate.jdbc.batch_size=100{{code}}, nhưng mỗi row vẫn phải chờ DB sinh id, JDBC batch chỉ gửi câu lệnh thưa tiền nhưng vẫn phải chờ ID.
- import chạy suốt 45 phút vẫn chưa hết, thời gian cơ sở dữ liệu cao do nhiều round-trip và lock index.
- Nếu có lỗi tại row thứ 500,000, phải rollback toàn bộ batch và retry – mất nhiều thời gian hơn.

### Khi nào dùng Sequence, khi nào dùng IDENTITY
- **Dùng Sequence khi**: cần import/list bulk dữ liệu thường xuyên, cần pre-allocate id cho hiệu năng, chấp nhận có thể có lở mước nếu rollback, muốn số hiệu quả hơn cho báo cáo.
- **Dùng IDENTITY khi**: id là kỹ thuật nội bộ, không quan trọng nghiệp vụ, muốn DB tự sinh và đơn giản, không cần batch insert cao throughput.

### Hibernate config chi tiết
~~~java
@Entity
@Table(name = "product")
public class Product {
    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, 
                    generator = "product_seq")
    @SequenceGenerator(
        name = "product_seq",
        sequenceName = "hibernate_seq",
        allocationSize = 100
    )
    private Long id;
    
    // ...
}
~~~
Kèm cài đặt trong {{code}}application.properties{{code}}:
~~~text
spring.jpa.properties.hibernate.jdbc.batch_size = 100
spring.jpa.properties.hibernate.order_inserts = true
~~~

### Lỗi hay gặp
1. **Dùng allocationSize = 1 nhưng vẫn chờ sequence**. Triệu chứng: không thấy lợi ích batch do allocationSize = 1 đồng nghĩa với mỗi lần gọi nextval chỉ lấy 1 id. Cách sửa: allocationSize >= batch_size dự kiến.
2. **Sai tên sequenceName**. Triệu chứng: {{code}}ORA-02714: sequence not found{{code}} (Oracle) hoặc lỗi tương đương PostgreSQL khi tên sequence sai. Cách sửa: kiểm tra tên sequence trong DB, dùng {{code}}SELECT sequence_name FROM information_schema.sequences{{code}}.
3. **Transaction rollback làm lở mước**. Triệu chứng: import 1 triệu, rollback một batch nhỏ làm lãng phí vài chục id ở đầu dãy. Cách tránh: không dùng sequence cho id phải liên tục tuyệt đối cho nghiệp vụ quan trọng, tách biệt id kỹ thuật và số hiệu nghiệp vụ.
4. **Hibernate sequence cache bị hết khi restart ứng dụng**. Triệu chứng: sau restart, allocationSize số id chưa được dùng sẽ bị mất. Cách tránh: đếm số id còn lại hoặc dùng strategie tự thiết kế bảng bộ đếm.

### Trả lời mẫu khi phỏng vấn
"Tôi dùng sequence cho id kỹ thuật vì nó cho phép pre-allocate và batch insert hiệu quả hơn đáng kể. Sequence trong PostgreSQL cho phép gọi nextval để lấy nhiều id cùng lúc, Hibernate cache trong JVM nên không cần round-trip đến DB cho mỗi insert. Khi cấu hình allocationSize phù hợp với batch size và bật hibernate.jdbc.batch_size + order_inserts, import 1 triệu bản ghi có thể hoàn thành dưới 10 giây trong khi IDENTITY có thể mất 30–60 phút vì mỗi row phải chờ DB sinh id. Tuy nhiên, sequence có tính side effect: nếu transaction rollback, sequence vẫn giữ id đó nên có thể xuất hiện lở mước trong dãy số. Vì vậy tôi chỉ dùng sequence cho id kỹ thuật, còn số hiệu nghiệp vụ quan trọng (như số hóa đơn, mã giao dịch) thì tôi thiết kế riêng qua bảng bộ đếm có transaction management rõ ràng. Senior tip: nếu dùng IDENTITY mà muốn batch, có thể cân nhắc UUID client-side để tránh conflict, nhưng sẽ làm giảm tính sắp xếp theo thời gian."
> Senior tip: allocationSize nên đặt bằng hoặc bội số của hibernate.jdbc.batch_size; tôi từng thấy allocationSize=1 với batch_size=100 → throughput còn thấp hơn IDENTITY vì mỗi insert vẫn gọi nextval. Kiểm tra bằng pg_stat_statements: số exec của nextval phải ≈ (số row / allocationSize), không phải số row.`,
  follow: ['allocationSize ảnh hưởng cache sequence?', 'UUID v7 lợi gì?', 'batch_size với IDENTITY?'],
  tags: ['sequence', 'identity', 'Hibernate', 'batch insert']
}
,
{
  id: 'sql-088',
  topic: 'sql',
  level: 'lead',
  q: 'Isolation level mặc định PostgreSQL READ COMMITTED: anomaly còn lại và khi nào cần REPEATABLE READ/SERIALIZABLE?',
  a: `**Tóm tắt:** PostgreSQL mặc định READ COMMITTED: mỗi câu SELECT snapshot riêng; anomaly còn non-repeatable read, phantom, write skew. REPEATABLE READ/SERIALIZABLE dùng snapshot transaction-level.

### READ COMMITTED
Mỗi câu lệnh snapshot riêng. Anomaly: non-repeatable read, phantom, write skew. Phù hợp OLTP.

### REPEATABLE READ
Snapshot tại transaction bắt đầu. Chống non-repeatable/phantom. Conflict nếu row đã đổi -> 40001.

### SERIALIZABLE
Snapshot + predicate lock (SSI) chống write skew. Throughput thấp hơn, nhiều conflict.

### Khi nào dùng
Báo cáo nhất quán: REPEATABLE READ. Logic đọc-rồi-ghi: SERIALIZABLE hoặc SELECT FOR UPDATE. Mặc định READ COMMITTED cho throughput.

### Ví dụ đời thực
Hai transaction đọc stock=10, mỗi trừ 6 -> write skew stock âm. Dùng SERIALIZABLE hoặc FOR UPDATE.

### Trả lời mẫu khi phỏng vấn
PostgreSQL mặc định READ COMMITTED; anomaly còn non-repeatable read, phantom, write skew. REPEATABLE READ cho báo cáo; SERIALIZABLE chống write skew. Với đọc-rồi-ghi dùng FOR UPDATE/SERIALIZABLE + retry 40001.

### Cơ chế snapshot từng level
READ COMMITTED: mỗi câu lệnh có snapshot riêng tại thời điểm câu lệnh bắt đầu. Anomaly còn: non-repeatable read (cùng câu SELECT hai lần trả khác nhau), phantom (tập dòng thay đổi), write skew (hai transaction đọc cùng dữ liệu rồi cùng ghi mâu thuẫn).

REPEATABLE READ: snapshot lấy tại câu truy vấn đầu tiên của transaction; mọi SELECT trong transaction thấy cùng tập dữ liệu. Nếu transaction khác UPDATE row bạn đã đọc rồi COMMIT, transaction này khi UPDATE sẽ nhận lỗi 40001 (could not serialize access). Phù hợp báo cáo nhất quán nhiều câu query.

SERIALIZABLE: snapshot + predicate lock (SSI - Serializable Snapshot Isolation) phát hiện write skew và abort. Throughput thấp hơn READ COMMITTED, nhiều conflict hơn.

### So sánh
| Tiêu chí | READ COMMITTED | REPEATABLE READ | SERIALIZABLE |
|---|---|---|---|
| Snapshot | per statement | per transaction | per transaction + SSI |
| Non-repeatable read | có | không | không |
| Phantom | có | không (PG) | không |
| Write skew | có | có | không |
| Throughput | cao | trung bình | thấp |

### Lỗi hay gặp
1. Dùng READ COMMITTED cho logic đọc-rồi-ghi → write skew (hai request cùng trừ kho). Cách sửa: FOR UPDATE hoặc SERIALIZABLE.
2. Retry 40001 không đúng → retry vô hạn hoặc fail. Cách sửa: retry tối đa 3 lần với backoff jitter, log số retry.
3. Giữ REPEATABLE READ cho OLTP throughput thấp. Cách sửa: READ COMMITTED mặc định, chỉ elevate khi cần.

### Ví dụ đời thực (bổ sung)
Hai request cùng trừ 600 trên kho còn 1000. READ COMMITTED: cả hai đọc 1000, cả hai UPDATE stock=400 → stock âm. SERIALIZABLE: transaction thứ hai abort 40001 khi UPDATE, retry → stock=400 đúng. Throughput giảm nhưng đúng.

### Java/Spring
@Transactional(isolation = Isolation.SERIALIZABLE) + retry. Hoặc SELECT ... FOR UPDATE trong READ COMMITTED.
### Quan sát và metric production
Theo dõi retry rate, lock wait time, dead tuple count, partition pruning effectiveness. Alert khi retry rate > 5% hoặc lock wait p99 > 100ms. Dùng pg_stat_statements và pg_stat_activity để chẩn đoán. Tuning autovacuum và partition maintenance theo tải thực tế.
> Senior tip: Retry serialization failure (40001) với backoff.
`,
  follow: ['Write skew ví dụ?', 'Predicate lock vs row lock?', 'Retry trong Spring?'],
  tags: ['isolation level', 'READ COMMITTED', 'SERIALIZABLE', 'write skew']
}
,
{
  id: 'sql-089',
  topic: 'sql',
  level: 'lead',
  q: 'Partitioning bảng giao dịch theo ngày trong PostgreSQL: RANGE, pruning, maintenance, index/constraint?',
  a: `**Tóm tắt:** Partition theo ngày giúp query theo thời gian chỉ scan partition liên quan (pruning), VACUUM/backup từng partition, drop partition cũ nhanh. Trade-off: PK include partition key, index local.

### Chiến lược
RANGE partition trên created_at (daily/monthly). Partition pruning với WHERE created_at. Drop partition cũ nhanh.

### Constraints & Index
PK phải bao gồm cột partition -> composite PK (id, created_at) hoặc UUID. Index propagate từ parent (local). Foreign key hỗ trợ PG12+.

### Maintenance
pg_partman tự tạo partition. Default partition cho dữ liệu ngoài range. Reindex/VACUUM per partition.

### Java/Hibernate
Entity map bình thường; pruning ở DB. Batch insert theo partition.

### Ví dụ đời thực
Bảng 500 triệu dòng partition by month: query tháng gần nhất scan 1 partition (~40 triệu). Drop partition cũ milliseconds.

### Trả lời mẫu khi phỏng vấn
Partition theo ngày giúp pruning và maintenance nhanh, PK include partition key, index local. Dùng pg_partman, default partition. Java entity không đổi.

### Chiến lược partition chi tiết
RANGE partition trên created_at (daily/monthly). pg_partman tự tạo partition theo schedule. Default partition catch dữ liệu ngoài range (tránh insert fail). Constraint exclusion/pruning: WHERE created_at >= ... AND < ... chỉ scan partition liên quan.

### Constraints & Index (bổ sung)
PK phải bao gồm cột partition → composite PK (id, created_at) hoặc UUID. Index propagate từ parent (local index). Foreign key hỗ trợ PG12+. Unique constraint phải include partition key.

### Maintenance (bổ sung)
VACUUM/ANALYZE per partition. Reindex per partition. Drop partition cũ milliseconds thay vì DELETE hàng triệu dòng. Backup/restore từng partition.

### Java/Hibernate (bổ sung)
Entity map bình thường; pruning ở DB. Batch insert theo partition. Prepared statement pruning: PG11+ hỗ trợ pruning với prepared statement.

### Ví dụ đời thực (bổ sung) (bổ sung)
Bảng 500 triệu dòng partition by month: query tháng gần nhất scan 1 partition (~40 triệu) thay vì 500 triệu. Drop partition cũ 12 tháng trước milliseconds. pg_partman retain 12 tháng tự drop.

### Lỗi hay gặp
1. Thiếu default partition → insert fail lúc 00:00 tháng mới. Cách sửa: luôn tạo default partition.
2. PK không include partition key → không tạo được partition. Cách sửa: composite PK.
3. Prepared statement không prune (PG < 11) → scan all. Cách sửa: upgrade PG hoặc dùng dynamic SQL.
### Quan sát và metric production
Theo dõi retry rate, lock wait time, dead tuple count, partition pruning effectiveness. Alert khi retry rate > 5% hoặc lock wait p99 > 100ms. Dùng pg_stat_statements và pg_stat_activity để chẩn đoán. Tuning autovacuum và partition maintenance theo tải thực tế.
### Java code / SQL mẫu và pitfall bổ sung
Luôn chuẩn hóa thứ tự lock theo id tăng dần, batch commit, monitor n_dead_tup và retry rate. Pitfall: transaction dài giữ lock, autovacuum bị chặn, partition pruning không hoạt động với prepared statement cũ. Test tải với dữ liệu thật trước production.
> Senior tip: Luôn có default partition và monitoring partition missing.
`,
  follow: ['Pruning với prepared statement?', 'pg_partman retain policy?', 'Partition vs sharding?'],
  tags: ['partitioning', 'RANGE', 'pruning', 'PostgreSQL']
},
{
  id: 'sql-090',
  topic: 'sql',
  level: 'senior',
  q: 'Bảng orders 500 triệu dòng, cần 20 đơn có total_amount lớn nhất của một merchant trong tháng này. Bạn chọn index (merchant_id, created_at DESC) hay (merchant_id, total_amount DESC), và vì sao?',
  a: `**Tóm tắt:** Dùng index (merchant_id, created_at DESC) khi khoảng tháng còn ít đơn: DB seek đúng merchant và tháng, sau đó Sort theo total_amount để lấy 20 lớn nhất. Dùng index (merchant_id, total_amount DESC) khi merchant có hàng trăm nghìn đơn/tháng và cần dừng sớm sau LIMIT 20: DB quét theo thứ tự tiền giảm dần, lọc ngày từng dòng, dừng khi đủ 20 đơn trong tháng. Không có cách nào luôn đúng — phụ thuộc tỷ lệ đơn tháng này so với lịch sử và mức độ tương quan giữa số tiền và thời gian; nếu vẫn chậm, tạo cả hai hoặc partial index cho merchant lớn, và luôn kiểm tra bằng EXPLAIN (ANALYZE, BUFFERS).

### Ba cách lập index
| Cách | Khi dùng | Ghi chú |
| (merchant_id, created_at DESC) + Sort | Khoảng tháng chọn ít đơn | Lọc nhanh, sau đó Sort theo total_amount; Sort spill nếu work_mem nhỏ |
| (merchant_id, total_amount DESC) | LIMIT nhỏ, đơn lớn tập trung gần đây | Dừng sớm sau 20 dòng, không Sort; nhưng lọc created_at từng dòng |
| Cả hai index | Merchant lớn và nhỏ có hành trình khác nhau | Planner tự chọn index phù hợp; mỗi index thêm chi phí ghi |

### Cơ chế từng bước và VÌ SAO
B-tree (merchant_id, created_at DESC) lưu entry theo merchant_id rồi created_at giảm dần. WHERE merchant_id = ? AND created_at >= ? AND created_at < ? là prefix đầy đủ → index range scan, chỉ đọc đơn của merchant trong tháng. ORDER BY total_amount DESC không khớp thứ tự index → DB phải Sort toàn bộ kết quả range trước LIMIT 20. Nếu tháng có 500.000 đơn, Sort đọc 500.000 dòng rồi xếp hạng — chậm nếu work_mem không đủ và spill ra đĩa.

Index (merchant_id, total_amount DESC) lưu theo merchant rồi tiền giảm dần. ORDER BY khớp index → DB đọc theo thứ tự tiền, LIMIT 20 dừng sớm. Nhưng created_at không dùng để sắp xếp → mỗi dòng đọc được phải lọc created_at trong tháng. Nếu đơn lớn nhất của merchant đều nằm tháng trước, DB quét hàng chục nghìn đơn cũ mới tìm đủ 20 đơn tháng này.

### SQL mẫu
~~~sql
CREATE INDEX CONCURRENTLY idx_orders_merchant_created ON orders (merchant_id, created_at DESC);
CREATE INDEX CONCURRENTLY idx_orders_merchant_amount ON orders (merchant_id, total_amount DESC);
~~~
~~~java
List<OrderRow> top20 = jdbc.query("""
    SELECT id, total_amount, created_at
    FROM orders
    WHERE merchant_id = ?
      AND created_at >= ? AND created_at < ?
    ORDER BY total_amount DESC
    LIMIT 20
    """, orderRowMapper(), merchantId, startOfMonth, startOfNextMonth);
~~~

### Lỗi hay gặp / pitfall production
1. LIMIT 20 không có index nào cũng nhanh: với index tiền, nếu tháng này chỉ có vài đơn lớn, DB quét gần toàn bộ lịch sử merchant → chậm hơn index ngày + Sort.
2. Hai index khiến mỗi INSERT cập nhật 2 cấu trúc B-tree và sinh thêm WAL; trên bảng 500 triệu dòng ghi nhiều, p95 ghi tăng. Chỉ tạo index thực sự cần và theo dõi idx_scan = 0 để xóa index thừa.
3. total_amount cho phép NULL: ORDER BY DESC đặt NULL đầu (PostgreSQL), có thể làm sai kết quả "20 lớn nhất". Thêm NOT NULL hoặc xử lý rõ ràng.

### Ví dụ đời thực
Hệ thống đơn hàng 500 triệu dòng, merchant lớn 500.000 đơn/tháng. Ban đầu chỉ có index (merchant_id). Query top 20 tháng này Sort 500.000 dòng, p95 3,2 giây. Thêm index (merchant_id, created_at DESC): range scan 500.000, Sort trong bộ nhớ, p95 450 ms. Thử index (merchant_id, total_amount DESC): vì 80% đơn lớn của merchant nằm tháng trước, DB quét 120.000 đơn cũ trước khi đủ 20 đơn tháng này, p95 1,1 giây — kém hơn. Cuối cùng giữ index (merchant_id, created_at DESC), p95 450 ms, CPU giảm 60%. Số liệu minh họa, phụ thuộc phân bổ thời gian của đơn lớn.

### Trả lời mẫu khi phỏng vấn
"Với query lọc merchant và tháng rồi sắp xếp theo tổng tiền, tôi sẽ thử hai index: (merchant_id, created_at DESC) để lọc trước rồi Sort, hoặc (merchant_id, total_amount DESC) để đọc theo thứ tự tiền và dừng sớm sau LIMIT 20. Nếu tháng này chỉ có một phần nhỏ lịch sử merchant, index ngày + Sort rẻ hơn; nếu đơn lớn tập trung gần đây, index tiền dừng sớm hơn. Tôi không đoán mà chạy EXPLAIN (ANALYZE, BUFFERS) để xem Sort đọc bao nhiêu dòng và có spill ra đĩa không. Nếu vẫn chậm, tôi tạo cả hai hoặc partial index cho merchant lớn, và nhớ mỗi index thêm là chi phí ghi cao hơn trên bảng 500 triệu dòng."

> Senior tip: quy tắc "equality trước, ORDER BY tiếp, range sau cùng" áp dụng khi cột ORDER BY cũng là cột lọc. Ở đây ORDER BY total_amount không xuất hiện trong WHERE, nên phải cân bằng giữa "lọc ít hàng rồi Sort" và "Sort miễn phí nhưng quét nhiều hàng để lọc" — EXPLAIN (ANALYZE, BUFFERS) là cơ sở duy nhất để quyết định.`,
  follow: [
    'Tại sao index (merchant_id, total_amount DESC) có thể quét gần toàn bộ lịch sử merchant thay vì dừng sau 20 dòng?',
    'Khi nào nên tạo cả hai index, và chi phí ghi là bao nhiêu?',
    'NULL trong total_amount ảnh hưởng ORDER BY DESC như thế nào?'
  ],
  tags: ['composite index', 'ORDER BY', 'LIMIT', 'EXPLAIN', 'index design'],
},
{
  id: 'sql-091',
  topic: 'sql',
  level: 'senior',
  q: 'Bảng orders 500 triệu dòng có index (merchant_id, status, created_at DESC), nhưng query lấy id, total_amount của 50 đơn mới nhất vẫn phải đọc heap. Thêm INCLUDE (id, total_amount) có giúp không, và khi nào index-only scan vẫn chậm?',
  a: `**Tóm tắt:** Thêm INCLUDE (id, total_amount) vào index (merchant_id, status, created_at DESC) cho phép Index Only Scan: DB lấy id và total_amount từ lá index, không đọc bảng heap. Lưu ý index B-tree phụ KHÔNG chứa khóa chính id (nó chỉ lưu cột khóa + cột INCLUDE + ctid trỏ heap), nên phải INCLUDE cả id thì SELECT id mới không phải chạm heap. Nhưng index-only scan chỉ thực sự tránh heap khi visibility map đánh dấu trang all-visible (sau VACUUM); bảng orders ghi nhiều (UPDATE status PENDING sang DONE) làm visibility map cũ, Heap Fetches lớn, index-only scan vẫn chậm. INCLUDE chỉ dành cho cột nhỏ, query nóng; không INCLUDE cột lớn (payload JSONB, note TEXT) và không dùng cho SELECT *.

### Cơ chế từng bước và VÌ SAO
Index entry chứa cột khóa (merchant_id, status, created_at) và cột INCLUDE (id, total_amount) ở lá. Query cần id, total_amount, merchant_id, status, created_at — tất cả có trong index → DB bỏ qua đọc heap. Nếu chỉ INCLUDE (total_amount), cột id (khóa chính) vẫn không có trong index phụ nên planner buộc đọc heap lấy id — index-only scan không xảy ra. Nhưng PostgreSQL phải biết tuple trên trang heap visible với mọi transaction (visibility map, do VACUUM cập nhật); trang chưa all-visible → Heap Fetch kiểm tra xmin/xmax của từng tuple.

~~~sql
CREATE INDEX CONCURRENTLY idx_orders_open_amount
ON orders (merchant_id, status, created_at DESC)
INCLUDE (id, total_amount);

SELECT id, total_amount
FROM orders
WHERE merchant_id = ? AND status = 'OPEN'
ORDER BY created_at DESC
LIMIT 50;
~~~
~~~java
List<OrderRow> top50 = jdbc.query("""
    SELECT id, total_amount FROM orders
    WHERE merchant_id = ? AND status = 'OPEN'
    ORDER BY created_at DESC
    LIMIT 50
    """, orderRowMapper(), merchantId);
~~~

### Bảng trade-off
| Cách | Đọc heap | Kích thước index | Chi phí ghi |
| (merchant_id, status, created_at DESC) | Có (mỗi dòng lấy id, total_amount từ heap) | Nhỏ | Thấp |
| + INCLUDE (id, total_amount) | Không, nếu visibility map all-visible | Lớn hơn (id, total_amount trên mọi entry) | Cao hơn (mỗi UPDATE ghi thêm vào index) |
| INCLUDE cột lớn (JSONB, TEXT) | Không | Rất lớn, có thể > 100 GB | Rất cao, tránh |

### Lỗi hay gặp / pitfall production
1. UPDATE status liên tục làm visibility map bị xoá lại; EXPLAIN vẫn cho Heap Fetches lớn → index-only scan chỉ "nửa mùa". Cần autovacuum kịp và không để transaction dài idle.
2. SELECT * không bao giờ được cover (trừ khi index toàn bộ bảng, vô lý).
3. Cột INCLUDE không tham gia tìm kiếm hay sắp xếp; ORDER BY created_at vẫn dùng cột khóa.
4. UPDATE status (cột khóa) di chuyển entry index; chi phí hơn UPDATE cột không có index.

### Ví dụ đời thực
Bảng orders 500 triệu dòng, report top 50 đơn OPEN mỗi merchant. Index (merchant_id, status, created_at DESC) 24 GB, Heap Fetches 48.000/50.000 dòng, p95 640 ms. Thêm INCLUDE (id, total_amount): index 32 GB, sau VACUUM ANALYZE Heap Fetches = 0, p95 7 ms. (Chỉ INCLUDE total_amount thì id vẫn phải đọc heap nên không đạt Heap Fetches = 0.) UPDATE status liên tục khiến visibility map bị xoá; sau khi đặt autovacuum kịp và idle_in_transaction_session_timeout = '5min', VM ổn định, p95 giữ dưới 10 ms.

### Trả lời mẫu khi phỏng vấn
"Tôi thêm INCLUDE (id, total_amount) vào index (merchant_id, status, created_at DESC) để query lấy id, total_amount hoàn toàn từ index, không đọc heap. Lưu ý index phụ không chứa khóa chính id, nên phải INCLUDE cả id — chỉ INCLUDE total_amount thì id vẫn buộc đọc heap. Điều kiện là mọi trang heap liên quan phải all-visible trong visibility map — nếu bảng ghi nhiều và VACUUM không kịp, EXPLAIN vẫn cho Heap Fetches lớn và query chậm như trước. Tôi chỉ INCLUDE cột nhỏ và cần thiết, không INCLUDE JSONB hay text lớn, và chắc chắn không dùng cho SELECT *. Tôi kiểm chứng bằng EXPLAIN (ANALYZE, BUFFERS): Index Only Scan kèm Heap Fetches = 0 mới là thật sự tránh heap."

> Senior tip: Index Only Scan trong kế hoạch không có nghĩa là "không đọc đĩa" — hãy luôn xem Heap Fetches và Buffers; Heap Fetches lớn nghĩa là bạn trả phí cho một index-only scan ảo.`,
  follow: [
    'Visibility map được cập nhật khi nào, và transaction dài ảnh hưởng thế nào?',
    'Tại sao cột INCLUDE không giúp ORDER BY hay WHERE?',
    'Khi nào index-only scan chậm hơn index scan thông thường?'
  ],
  tags: ['covering index', 'INCLUDE', 'index-only scan', 'visibility map', 'VACUUM'],
},
{
  id: 'sql-092',
  topic: 'sql',
  level: 'senior',
  q: 'API tải thêm đơn hàng của merchant sắp theo created_at DESC, id DESC, LIMIT 50 trên bảng 500 triệu dòng. Vì sao OFFSET chậm, và bạn viết query keyset cho trang tiếp thế nào (vì sao cursor phải có đủ cột ORDER BY cộng id)?',
  a: `**Tóm tắt:** OFFSET 200.000 buộc DB duyệt và bỏ qua 200.000 dòng trước khi trả 50 → chi phí tăng theo độ sâu, trang 10.000 mất hàng giây, và kém ổn định khi có đơn mới chèn. Keyset dùng điều kiện row constructor WHERE (merchant_id, status, created_at, id) < (:m, :s, :ts, :id) với index (merchant_id, status, created_at DESC, id DESC) → Index Scan định vị thẳng vị trí bắt đầu, chi phí gần như không đổi theo độ sâu. Cursor phải mã hóa đủ cột ORDER BY (merchant_id, status, created_at) cộng id làm tie-break; thiếu cột nào sẽ bỏ sót hoặc lặp đơn khi created_at trùng (nhiều đơn cùng mili-giây). Keyset chỉ hỗ trợ "tải thêm/trang sau", không nhảy trang ngẫu nhiên; UI cần số trang thì cache tổng số hoặc dùng OFFSET chỉ trên bảng nhỏ.

### Cơ chế từng bước
1. Trang trước trả đơn cuối: merchant M, status OPEN, created_at T, id I.
2. Trang sau: WHERE merchant_id = M AND status = 'OPEN' AND (created_at, id) < (T, I) ORDER BY created_at DESC, id DESC LIMIT 51. So sánh tuple từ trái sang phải: created_at < T, hoặc = T và id < I — đúng nghĩa "sau đơn cuối" theo thứ tự sắp xếp.
3. Index (merchant_id, status, created_at DESC, id DESC) Seek đến entry đầu tiên nhỏ hơn (T, I), đọc 50 entry liên tiếp, dừng. Không có bước bỏ qua tuyến tính như OFFSET.
4. Trang trước: đảo dấu >, ORDER BY ngược, rồi reverse danh sách ở ứng dụng.

~~~sql
-- Trang tiếp theo (sau đơn cuối theo cursor)
SELECT id, merchant_id, total_amount, created_at
FROM orders
WHERE merchant_id = ? AND status = ?
  AND (created_at, id) < (?, ?)
ORDER BY created_at DESC, id DESC
LIMIT 51;   -- 51 để biết có trang sau
~~~
~~~java
record OrderCursor(String merchantId, String status, OffsetDateTime createdAt, long id) {}

String encode(OrderCursor c) {
    String raw = c.merchantId() + "|" + c.status() + "|" + c.createdAt() + "|" + c.id();
    return Base64.getUrlEncoder().withoutPadding()
        .encodeToString(raw.getBytes(StandardCharsets.UTF_8));
}

List<OrderRow> nextPage(String cursor, int size) {
    OrderCursor c = decode(cursor);   // decode base64, tách theo "|", kiểm tra định dạng
    return jdbc.query("""
        SELECT id, merchant_id, total_amount, created_at FROM orders
        WHERE merchant_id = ? AND status = ?
          AND (created_at, id) < (?, ?)
        ORDER BY created_at DESC, id DESC
        LIMIT ?
        """, orderRowMapper(), c.merchantId(), c.status(), c.createdAt(), c.id(), size + 1);
}
~~~

### Bảng trade-off
| Cách | Chi phí trang sâu | Ưu điểm | Nhược điểm |
| OFFSET | Tăng theo N (bỏ N dòng) | Đơn giản, nhảy trang ngẫu nhiên | Chậm dần, trùng/lạc khi insert |
| Keyset | Gần như không đổi (index seek) | Nhanh ổn định, ổn định khi insert song song | Chỉ tải thêm/trang sau, cần index khớp ORDER BY, cursor mã hóa đủ cột |

### Lỗi hay gặp / pitfall production
1. Thiếu id trong cursor: nhiều đơn cùng created_at → trang sau bỏ sót hoặc lặp đơn.
2. Client sửa cursor để đọc đơn merchant khác: ký HMAC hoặc coi cursor là opaque và kiểm tra merchant_id của phiên.
3. created_at NULL: mặc định DESC đặt NULL đầu, điều kiện (created_at, id) < (...) bỏ qua NULL → dùng cột NOT NULL hoặc xử lý NULLS LAST rõ ràng.
4. Collation: nếu ORDER BY text, cursor và query phải cùng collation, không thì index bị bỏ.

### Ví dụ đời thực
Bảng orders 50 triệu dòng, pageSize 20. OFFSET trang 2.000 (bỏ 40.000 dòng) mất 3,2 giây, trang 5.000 mất 11 giây; bot cào dữ liệu làm CPU DB 90%. Đổi sang keyset với index (merchant_id, status, created_at DESC, id DESC) và cursor base64: mọi trang 8–12 ms, p95 140 ms, CPU giảm 22%. Cursor ký HMAC, TTL 24 giờ.

### Trả lời mẫu khi phỏng vấn
"Tôi dùng keyset thay OFFSET vì OFFSET phải duyệt và bỏ qua toàn bộ các dòng phía trước, càng sâu càng chậm và kém ổn định khi có đơn mới. Query dùng WHERE (merchant_id, status, created_at, id) < cursor ORDER BY created_at DESC, id DESC LIMIT 51 với index khớp chính xác thứ tự đó, nên mọi trang nhanh như trang đầu. Cursor phải mã hóa đủ cột ORDER BY cộng id làm tie-break; thiếu id thì đơn cùng mili-giây bị lặp hoặc mất. Tôi chỉ hỗ trợ "tải thêm", không nhảy trang ngẫu nhiên; nếu UI bắt buộc số trang thì cache tổng hoặc OFFSET chỉ trên bảng nhỏ. Cursor ký HMAC để client không giả mạo."

> Senior tip: Nếu thấy mình viết OFFSET với số trang lớn, đó là tín hiệu cần đổi thiết kế, không phải cần thêm index. Keyset nhanh gấp nhiều lần ở trang sâu nhưng mất quyền truy cập ngẫu nhiên — chọn theo nhu cầu UI.`,
  follow: [
    'Tại sao keyset không hỗ trợ nhảy ngẫu nhiên tới trang 50 như OFFSET?',
    'Cursor base64 có rủi ro giả mạo gì, và bạn kiểm tra chữ ký ở đâu?',
    'Lọc theo nhiều điều kiện thì cursor mã hóa gì, và index sắp xếp như thế nào?'
  ],
  tags: ['keyset pagination', 'cursor', 'OFFSET', 'row constructor', 'PostgreSQL', 'index'],
},
{
  id: 'sql-093',
  topic: 'sql',
  level: 'lead',
  q: 'Job hàng tối đọc file giá 5 triệu dòng và cập nhật bảng orders (giá, trạng thái). Bạn thiết kế batch update thế nào để không khóa bảng lâu, không chặn API, và crash giữa chừng thì chạy lại an toàn?',
  a: `**Tóm tắt:** Không nạp 5 triệu dòng trong một transaction. Nạp vào bảng staging UNLOGGED bằng COPY, sau đó chạy nhiều batch nhỏ: mỗi batch chọn 5.000 dòng cần cập nhật từ staging theo batch_token, MERGE vào orders, COMMIT ngay (vài trăm ms). Mỗi batch là transaction riêng và idempotent (batch_token hoặc điều kiện WHERE tự loại dòng đã xử lý), nên crash giữa chừng chỉ mất các batch chưa commit, chạy lại từ checkpoint không xử lý nhầm. Một transaction 40 phút giữ xmin, chặn VACUUM, làm bloat 40 GB, và DDL/SELECT xếp hàng sau lock hàng đợi.

### Cơ chế từng bước
1. Nạp file vào staging_price (UNLOGGED) bằng COPY — nhanh, không sinh nhiều WAL.
2. Mỗi batch: MERGE INTO orders o USING (SELECT sku, price FROM staging_price WHERE batch_token = ? LIMIT 5000) s ON o.sku = s.sku WHEN MATCHED THEN UPDATE SET price = s.price, updated_at = now(); COMMIT; — hoặc UPDATE ... FROM với CTE LIMIT N FOR UPDATE SKIP LOCKED khi chỉ cập nhật phần con.
3. Lặp tăng batch_token cho đến khi staging hết. Mỗi batch commit vài trăm ms → replica theo kịp, API không bị chặn lâu.
4. Crash giữa chừng: batch_token đã commit không xử lý lại (WHERE tự loại), batch chưa commit rerun an toàn.

~~~sql
-- Staging tạm, không sinh nhiều WAL
CREATE UNLOGGED TABLE staging_price (
    sku text,
    price numeric,
    batch_token integer
);
-- Nạp bằng COPY từ ứng dụng

-- Mỗi batch: cập nhật 5.000 dòng, commit ngay
MERGE INTO orders o
USING (SELECT sku, price FROM staging_price WHERE batch_token = ? LIMIT 5000) s
ON o.sku = s.sku
WHEN MATCHED THEN
    UPDATE SET price = s.price, updated_at = now();
~~~
~~~java
int token = 0;
while (true) {
    int updated = jdbc.update("""
        MERGE INTO orders o
        USING (SELECT sku, price FROM staging_price WHERE batch_token = ? LIMIT 5000) s
        ON o.sku = s.sku
        WHEN MATCHED THEN UPDATE SET price = s.price, updated_at = now()
        """, token);
    if (updated == 0) break;
    token++;
    Thread.sleep(50);   // nhường I/O, cho replica theo kịp
}
~~~

### Bảng trade-off
| Cách | Thời gian | Khoá | Rủi ro |
| Một transaction 5 triệu dòng | Vài phút | Giữ suốt lệnh | Treo API, replication lag, rollback lâu nếu lỗi |
| Batch 5.000 dòng, commit mỗi lô | Vài phút | Ngắn từng lô | Phải viết vòng lặp, idempotent, checkpoint |
| Java vòng lặp save() từng dòng | Hàng giờ | Ngắn | 5 triệu round-trip, quá chậm |

### Lỗi hay gặp / pitfall production
1. Một transaction 40 phút (như câu sql-055): giữ xmin → VACUUM không dọn dead tuple, bloat 40 GB; ALTER TABLE chờ, SELECT xếp hàng sau lock hàng đợi.
2. MERGE khóa các dòng đích tương ứng; batch lớn vẫn khóa lâu → phải chia nhỏ.
3. Staging có trùng sku → MERGE cập nhật một dòng đích hai lần gây lỗi "MERGE command cannot affect row a second time" (SQLSTATE 21000); khử trùng staging trước (GROUP BY sku).
4. FK: orders tham chiếu customers; cập nhật orders không đụng customers nên OK, nhưng nếu xóa đơn cha phải kiểm tra order_items → cần index FK trên order_items(order_id).
5. Crash rồi chạy lại mà không có batch_token/WHERE tự loại → xử lý nhầm đơn đã cập nhật. Lưu ý: bảng UNLOGGED bị **truncate khi crash recovery**, nên sau crash phải nạp lại staging (COPY) rồi mới chạy tiếp từ token đã checkpoint; nếu không, vòng lặp sẽ thấy staging rỗng và bỏ dở nửa job.

### Ví dụ đời thực
Hệ thống giá 500 triệu đơn, job hàng tối cập nhật 5 triệu dòng từ file nhà cung cấp. Ban đầu một transaction UPDATE ... FROM 5 triệu dòng: API đơn hàng timeout, replica trễ 10 phút, WAL vài GB. Sửa sang staging UNLOGGED + MERGE batch 5.000, commit mỗi lô, sleep 50 ms: job 8 phút, mỗi lô khoá dưới 300 ms, replica lag dưới 30 giây, p95 API không tăng. Crash ở batch 1.200 (UNLOGGED staging bị truncate khi recovery, nên nạp lại file vào staging): chạy lại từ token 1.200, không đơn nào bị cập nhật hai lần.

### Trả lời mẫu khi phỏng vấn
"Tôi không bao giờ để một transaction cập nhật 5 triệu dòng. Nạp file vào staging UNLOGGED bằng COPY, rồi chạy nhiều batch nhỏ: mỗi batch MERGE 5.000 dòng từ staging vào orders theo batch_token, commit ngay, tăng token và lặp đến khi hết. Mỗi batch là transaction riêng nên khoá vài trăm milliseconds, replica theo kịp, API không bị chặn. batch_token làm job idempotent: crash giữa chừng chỉ chạy lại các batch chưa commit, không cập nhật nhầm đơn. Tôi cũng khử trùng staging trước (tránh lỗi cập nhật cùng một dòng hai lần) và theo dõi replication lag giữa các batch."

> Senior tip: Mỗi batch commit riêng là điều tối thiểu; nếu batch vẫn lớn, hãy chia nhỏ hơn hoặc chuyển sang CDC/queue thay vì các lần cập nhật khổng lồ trực tiếp trên bảng production.`,
  follow: [
    'MERGE và UPDATE ... FROM khác nhau ở điểm nào cho batch lớn?',
    'Tại sao batch_token làm job idempotent, và gì xảy ra nếu thiếu nó?',
    'Replication lag monitor bằng cách nào trong khi batch chạy?'
  ],
  tags: ['batch update', 'MERGE', 'UNLOGGED', 'staging', 'idempotent', 'replication lag'],
},
{
  id: 'sql-094',
  topic: 'sql',
  level: 'senior',
  q: 'Giải thích nội bộ index B+tree: page, leaf, fanout và vì sao chỉ cần 3-4 lần đọc cho hàng triệu dòng.',
  a: `**Tóm tắt:** Index trên đĩa là một cây B+tree. Mỗi nút là một page 8KB; nút trong chỉ chứa khóa và con trỏ, còn leaf chứa khóa và con trỏ tới heap (gọi là TID). Vì fanout (số con mỗi nút) rất lớn nên cây chỉ sâu 3-4 tầng, nên tra cứu một khóa chính xác chỉ phải đọc 3-4 page thay vì quét cả bảng.

### Kiến thức cần biết trước
- **Page**: đơn vị đọc/ghi cơ bản của cơ sở dữ liệu (PostgreSQL dùng 8KB). Đọc một dòng nghĩa là đọc cả page chứa nó.
- **B+tree**: cây cân bằng, mọi dữ liệu thật nằm ở lá (leaf); các nút trong chỉ chứa khóa và con trỏ để dẫn đường; các leaf nối với nhau thành danh sách liên kết để quét dải (range).
- **Fanout**: số con tối đa của một nút. Một page 8KB chứa được hàng trăm cặp (khóa, con trỏ), nên fanout lên tới hàng trăm.
- **Heap**: nơi lưu row thật. Index không chứa toàn bộ dòng, chỉ trỏ tới dòng qua TID.
- **TID (tuple ID)**: con trỏ tới vị trí row trong heap, gồm cặp (số trang, offset trong trang).

### Cơ chế từng bước
1. Root page thường đã nằm sẵn trong buffer cache (RAM) nên tra ở tầng này tốn 0 I/O đĩa.
2. So sánh khóa cần tìm với khóa trong nút, chọn đúng nhánh con.
3. Đọc một page ở tầng kế tiếp (mỗi tầng tốn 1 I/O nếu chưa có trong cache).
4. Đến leaf, tìm khóa và lấy TID.
5. Đọc heap page để lấy các cột không có trong index (trừ khi là index-only scan).
6. Nếu leaf không chứa khóa, kết luận ngay là không tồn tại.

Ví dụ số: fanout 400 thì depth 3 chứa được 400 × 400 × 400 = 64 triệu khóa. Bảng hàng triệu dòng chỉ sâu 3-4, tức 3-4 × 8KB ≈ 32KB, thay vì quét hàng GB.

### Bảng trade-off
| Tiêu chí | B+tree index | Seq scan |
|---|---|---|
| Tra một khóa | 3-4 page | quét toàn bảng |
| Quét 30% bảng | chậm (random I/O) | nhanh (đọc tuần tự) |
| Ghi (INSERT/UPDATE) | tốn thêm (cập nhật index) | không tốn |
| Dung lượng | tăng 20-30% | không đổi |

### Lỗi hay gặp trên production
- Nhìn số rows thay vì số **page reads**; chính số page reads mới quyết định chi phí.
- Index "đúng" nhưng random I/O nhiều vẫn chậm hơn seq scan khi selectivity (tỉ lệ dòng khớp) thấp.
- Mỗi INSERT/UPDATE phải cập nhật mọi index liên quan, gây write amplification (một lần ghi bị nhân lên nhiều lần).

### Ví dụ đời thực
Một API tra {{WHERE id = 123}} trên bảng 50 triệu dòng. Khi chưa có index, seq scan mất 1.8 giây. Thêm primary key B+tree, cùng truy vấn còn 0.4ms (depth 4, 4 page reads). Nhưng khi đổi sang {{WHERE status = 'OPEN'}} (chiếm 30% bảng), planner lại bỏ index và chọn seq scan 0.9 giây, vì index sẽ phải đọc 15 triệu row rải rác (random I/O) mất 2.1 giây.

### Trả lời mẫu khi phỏng vấn
"Index là một cây B+tree trên đĩa. Mỗi nút là một page 8KB; nút trong chứa khóa và con trỏ, leaf chứa khóa và con trỏ tới heap. Fanout lớn nên cây chỉ sâu 3-4 tầng, tra khóa chính xác chỉ đọc 3-4 page thay vì quét cả bảng. Sau leaf, DB đọc heap để lấy các cột ngoài index, trừ khi là index-only scan. Cái giá phải trả là mỗi INSERT/UPDATE phải cập nhật index và index tốn thêm dung lượng. Tôi luôn nhìn số page reads chứ không chỉ số rows, vì một index đúng nhưng random I/O nhiều vẫn có thể chậm hơn seq scan khi selectivity thấp."

> Senior tip: Số page reads quan trọng hơn số rows; index đúng nhưng random I/O nhiều vẫn chậm.
`,
  follow: ['Index-only scan khác index scan ở điểm nào?', 'Vì sao index trên cột boolean thường không được planner dùng?', 'Khi nào seq scan nhanh hơn index scan?'],
  tags: ['B+tree', 'index internals', 'page', 'fanout'],
},
{
  id: 'sql-095',
  topic: 'sql',
  level: 'senior',
  q: 'Quy tắc leftmost prefix của composite index: vì sao range/ORDER BY làm cột sau không dùng được?',
  a: `**Tóm tắt:** Composite index (a,b,c) sắp xếp theo a, rồi đến b, rồi đến c. Cơ sở dữ liệu chỉ tận dụng được "tiền tố liên tục" tính từ cột đầu; nếu a là range (>, <, BETWEEN) thì b và c không dùng để nhảy index được nữa; ORDER BY cũng phải khớp prefix mới tránh được bước sort.

### Kiến thức cần biết trước
- **Composite index**: index trên nhiều cột, ví dụ (customer_id, status, created_at).
- **Leftmost prefix (tiền tố trái nhất)**: chỉ những tiền tố bắt đầu từ cột đầu mới dùng được: (a), (a,b), (a,b,c) hợp lệ; (b), (b,c) không hợp lệ.
- **Range condition**: điều kiện dải như >, <, BETWEEN, LIKE 'prefix%'.
- **Sort**: bước sắp xếp kết quả; nếu index đã sắp xếp sẵn thì tránh được bước này.

### Cơ chế từng bước
1. Index lưu entry theo thứ tự từ điển: sắp theo a trước, rồi b, rồi c.
2. WHERE a=5 AND b='open': nhảy tới leaf a=5, rồi tới b='open' → dùng được cả 2 cột.
3. WHERE a>5 AND b='open': các entry a>5 rải rác theo a; trong mỗi a, b có thể bất kỳ → chỉ dùng được a, còn b phải lọc ở heap.
4. WHERE b='open' (thiếu a): phải quét toàn index → planner thường bỏ qua index.
5. ORDER BY a,b: index đã sắp xếp → không cần sort. ORDER BY b: không khớp prefix → vẫn phải sort.

### Bảng trade-off
| Kiểu điều kiện | Dùng được cột | Ghi chú |
|---|---|---|
| a=? AND b=? AND c=? | a, b, c | seek thẳng tới leaf |
| a=? AND b>? | a, b (b chỉ filter) | c không dùng |
| a>? AND b=? | chỉ a | b lọc ở heap |
| b=? (thiếu a) | không | planner thường seq scan |

### Lỗi hay gặp trên production
- Sắp thứ tự cột trong index không theo tỉ lệ lọc thực tế, khiến cột selectivity cao lại nằm sau cột range.
- Dùng ORDER BY ngược hướng (DESC) trong khi index tạo ASC, gây sort dù đã khớp prefix.
- Thêm cột vào giữa làm hỏng prefix mà các query cũ đang dựa vào.

### Ví dụ đời thực
Bảng {{orders}} có index (customer_id, status, created_at). Truy vấn {{WHERE customer_id = 42 AND status = 'OPEN'}} dùng đủ 2 cột, 0.3ms. Nhưng {{WHERE status = 'OPEN'}} (thiếu customer_id) buộc seq scan 1.2 giây trên 8 triệu dòng. Đổi thành 2 index riêng (customer_id) và (status, created_at) thì cả hai truy vấn đều nhanh, đánh đổi là ghi chậm hơn và tốn thêm dung lượng.

### Trả lời mẫu khi phỏng vấn
"Composite index là B+tree sắp xếp theo thứ tự khai báo cột. Cơ sở dữ liệu chỉ tận dụng được tiền tố liên tục từ cột đầu: equality trên a, b, c thì cả ba dùng được; nhưng nếu a là range thì b và c không thể dùng để nhảy index nữa. Điều kiện chỉ trên b cũng không dùng được prefix. ORDER BY cũng phải khớp prefix và đúng hướng sort thì mới tránh được bước Sort. Vì vậy khi thiết kế tôi theo thứ tự: cột equality trước, cột range sau, cột ORDER BY cuối cùng, và luôn kiểm tra lại bằng EXPLAIN."

> Senior tip: Quy tắc vàng: equality columns -> range column -> ORDER BY columns.
`,
  follow: ['Tại sao LIKE \'abc%\' vẫn dùng index nhưng LIKE \'%abc\' thì không?', 'Index (a,b) có thể phục vụ WHERE a=? ORDER BY b không?', 'Khi nào nên tách thành 2 index?'],
  tags: ['composite index', 'leftmost prefix', 'range', 'ORDER BY'],
},
{
  id: 'sql-096',
  topic: 'sql',
  level: 'lead',
  q: 'Covering index và index-only scan trong PostgreSQL: visibility map đóng vai trò gì?',
  a: `**Tóm tắt:** Covering index là index chứa đủ mọi cột mà truy vấn cần (thường thêm bằng INCLUDE). Index-only scan đọc duy nhất index, không đọc heap. Nhưng PostgreSQL vẫn phải kiểm tra visibility map: nếu page heap chưa được VACUUM đánh dấu all-visible thì DB buộc phải đọc heap, và khi đó không còn là index-only scan thực sự.

### Kiến thức cần biết trước
- **Covering index**: index bao gồm tất cả cột trong SELECT/WHERE/JOIN của truy vấn.
- **Index-only scan**: planner chỉ đọc index, không đọc heap.
- **Heap**: bảng thật chứa row; index trỏ tới row qua TID.
- **MVCC**: mỗi row có nhiều phiên bản; transaction chỉ thấy row đã commit trước snapshot của nó.
- **Visibility map**: bitmap theo từng page, đánh dấu page nào all-visible (được VACUUM thiết lập).
- **INCLUDE**: thêm cột vào leaf mà không ảnh hưởng tới khóa sắp xếp.

### Cơ chế từng bước
1. Truy vấn SELECT col1, col2 FROM t WHERE key = x; index (key) INCLUDE (col1, col2).
2. Planner chọn Index Only Scan: đọc leaf → lấy key, col1, col2.
3. Với mỗi TID, kiểm tra bit trong visibility map của page heap:
   - Bit = 1 (all visible): bỏ qua heap → index-only scan thực sự.
   - Bit = 0: phải đọc heap page → "Heap Fetches" > 0.
4. Heap fetches càng nhiều thì lợi ích càng giảm; cần VACUUM/autovacuum để duy trì.

### Bảng trade-off
| Cách thêm cột | Ảnh hưởng sort key | Khi nào dùng |
|---|---|---|
| Thêm vào key | Có (đổi thứ tự sắp xếp) | khi cần seek theo cột đó |
| INCLUDE | Không | khi chỉ cần lấy cột ra, không lọc |

### Lỗi hay gặp trên production
- Thấy "Index Only Scan" trong EXPLAIN nhưng Heap Fetches vẫn cao, coi như không có lợi ích.
- Tắt autovacuum hoặc để bảng thay đổi liên tục khiến visibility map lỗi thời, index-only scan kém hiệu quả.
- Index INCLUDE quá nhiều cột làm phình dung lượng và chậm ghi.

### Ví dụ đời thực
Một truy vấn {{SELECT status, total FROM orders WHERE customer_id = 7}} chiếm 40% CPU. Thêm index (customer_id) INCLUDE (status, total), EXPLAIN cho thấy Heap Fetches = 0, thời gian giảm từ 85ms xuống 12ms. Sau một lần VACUUM, tỉ lệ all-visible tăng từ 60% lên 99%, Heap Fetches về gần 0.

### Trả lời mẫu khi phỏng vấn
"Covering index là index chứa đủ cột mà truy vấn cần, thường dùng INCLUDE để thêm cột mà không ảnh hưởng sort key. Khi planner chọn index-only scan, nó chỉ đọc index và lấy cột từ leaf. Nhưng PostgreSQL vẫn kiểm tra visibility map của page heap tương ứng: nếu page chưa được VACUUM đánh dấu all-visible, DB phải đọc heap để kiểm tra MVCC visibility, dẫn đến Heap Fetches. Vì vậy tôi luôn theo dõi Heap Fetches trong EXPLAIN ANALYZE và đảm bảo autovacuum hoạt động, vì index-only scan với Heap Fetches cao gần như không còn lợi ích."

> Senior tip: Index-only scan với Heap Fetches cao gần như không còn lợi ích.
`,
  follow: ['INCLUDE khác với thêm cột vào key ở điểm nào?', 'Vì sao InnoDB secondary index lookup cần đọc clustered index?', 'Khi nào nên chọn index-only scan thay vì materialized view?'],
  tags: ['covering index', 'index-only scan', 'visibility map', 'VACUUM'],
},
{
  id: 'sql-097',
  topic: 'sql',
  level: 'senior',
  q: 'Index Condition Pushdown (ICP) trong MySQL InnoDB: cơ chế và khi nào giúp giảm đọc heap?',
  a: `**Tóm tắt:** ICP là một tối ưu của MySQL: khi dùng secondary index, thay vì đọc heap rồi mới lọc, engine đẩy điều kiện WHERE xuống storage engine để lọc ngay trong lúc quét index, nhờ đó giảm số lần đọc heap. ICP chỉ áp dụng khi điều kiện liên quan tới cột có trong index nhưng không phải là prefix dùng để seek.

### Kiến thức cần biết trước
- **Secondary index**: index không clustered, lưu khóa + primary key (trong InnoDB).
- **Clustered index**: index lưu toàn bộ row theo primary key.
- **ICP (Index Condition Pushdown)**: tối ưu đẩy predicate xuống tầng storage.
- **Heap/table lookup**: đọc clustered index để lấy full row.
- **Selectivity**: tỉ lệ rows khớp trên tổng số rows.

### Cơ chế từng bước
1. Truy vấn WHERE a = ? AND b > ?; index (a, c) (b không có trong index).
2. Không ICP: storage quét các index entry a = ?, với mỗi entry đọc clustered index để lấy b, lọc b > ? → nhiều heap reads.
3. Với ICP: storage quét các index entry a = ?, dùng index entry + PK để lọc b > ? trước khi đọc clustered index → chỉ đọc heap cho các entry khớp.
4. Điều kiện phải tham chiếu cột trong index và không thể dùng để seek.

### Bảng trade-off
| | Không ICP | Có ICP |
|---|---|---|
| Số lần đọc heap | nhiều (mỗi entry) | ít (chỉ entry khớp) |
| Điều kiện áp dụng | mọi điều kiện | điều kiện trên cột index, không phải prefix |
| Giải pháp tốt nhất | index đúng cột | index đúng cột (ICP chỉ là bù đắp) |

### Lỗi hay gặp trên production
- Tưởng ICP thay được index đúng; thực chất ICP chỉ giảm bớt đọc heap khi index chưa tối ưu.
- Không xác nhận ICP trong EXPLAIN (Extra: Using index condition) nên tưởng đã được áp dụng.
- Điều kiện viết trên biểu thức (ví dụ YEAR(created_at)) khiến ICP không dùng được.

### Ví dụ đời thực
Bảng {{users}} 10 triệu dòng, index (country, name). Truy vấn {{WHERE country = 'VN' AND age > 30}} (age không có trong index). Không ICP: 220k heap reads, 1.4 giây. Bật ICP: storage lọc age > 30 ngay trên index entry, chỉ 18k heap reads, còn 0.3 giây (khoảng 4-5x). Trong EXPLAIN, Extra hiển thị "Using index condition".

### Trả lời mẫu khi phỏng vấn
"ICP là tối ưu của MySQL InnoDB: khi secondary index không chứa cột trong điều kiện lọc (ví dụ age), thay vì đọc clustered index cho mỗi entry rồi mới lọc, engine đẩy điều kiện xuống storage layer và lọc ngay trong index scan. Điều này giảm số lần đọc heap. Trong EXPLAIN, Extra hiển thị 'Using index condition'. ICP chỉ áp dụng khi điều kiện liên quan cột index nhưng không phải prefix seek, và giải pháp tốt nhất vẫn là tạo index đúng cột; ICP chỉ là lớp bù đắp khi index chưa tối ưu."

> Senior tip: ICP giúp 2-5x nhưng không thay được index đúng.
`,
  follow: ['Làm sao xác nhận ICP đang được dùng trong EXPLAIN?', 'ICP có áp dụng cho UPDATE/DELETE không?', 'PostgreSQL có cơ chế tương đương ICP không?'],
  tags: ['ICP', 'MySQL', 'InnoDB', 'secondary index'],
},
{
  id: 'sql-098',
  topic: 'sql',
  level: 'lead',
  q: '"Đã thêm index mà query vẫn chậm": nguyên nhân phổ biến và cách chẩn đoán.',
  a: `**Tóm tắt:** Index không được dùng thường vì: hàm đặt trên cột (tính sargable kém), ép kiểu ngầm, OR giữa các cột, selectivity thấp, thống kê cũ, hoặc index không khớp prefix. Chẩn đoán bằng EXPLAIN ANALYZE + BUFFERS, kiểm tra predicate rồi rewrite truy vấn.

### Kiến thức cần biết trước
- **Sargable**: điều kiện dùng được index, ví dụ col = value, col > value, col LIKE 'prefix%'. "Sargable" nghĩa là "Search ARGument ABLE" — điều kiện có thể đưa thẳng xuống index để tìm.
- **Non-sargable**: không dùng được index, ví dụ UPPER(col) = 'X', col + 1 = 5, col::text = '5'.
- **Selectivity**: tỉ lệ rows khớp; selectivity thấp (khớp ít) thì planner chọn seq scan.
- **Stale stats**: pg_statistic cũ → cardinality (số dòng ước lượng) sai.
- **OR**: điều kiện OR giữa các cột khác nhau khó dùng chung một index.

### Cơ chế chẩn đoán từng bước
1. Chạy EXPLAIN (ANALYZE, BUFFERS) → plan là Seq Scan hay Index Scan? rows estimated so với actual có lệch không?
2. Kiểm tra predicate: có hàm trên cột không? có ép kiểu không? có OR không?
3. Kiểm tra selectivity: rows actual/total. Nếu > 5-10% thì seq scan có thể hợp lý.
4. Kiểm tra stats: pg_stat_user_tables.last_analyze, n_mod_since_analyze. Chạy ANALYZE nếu quá cũ.
5. Kiểm tra index: dùng lệnh mô tả bảng trong psql, xem định nghĩa, thứ tự cột, điều kiện partial index.
6. Thử rewrite: bỏ hàm, dùng range thay OR, thêm index phù hợp, hoặc tạo expression index.

### Bảng trade-off
| Nguyên nhân | Cách xử lý | Chi phí |
|---|---|---|
| Hàm trên cột | expression index hoặc rewrite | thêm index / sửa code |
| Ép kiểu ngầm | đổi kiểu cột hoặc cast tường minh | migration |
| Selectivity thấp | chấp nhận seq scan | không cần làm gì |
| Stats cũ | ANALYZE | rất rẻ |
| OR | tách UNION hoặc thêm index | trung bình |

### Lỗi hay gặp trên production
- Vội vàng thêm index mới thay vì đọc EXPLAIN để biết nguyên nhân thật.
- Bỏ qua ép kiểu ngầm (ví dụ cột varchar so với số) khiến index vô dụng.
- Không chạy ANALYZE sau khi import dữ liệu lớn, dẫn tới cardinality sai.

### Ví dụ đời thực
Một truy vấn {{WHERE phone = 84912345678}} trên cột varchar mất 900ms dù đã có index. EXPLAIN cho thấy Seq Scan vì số literal bị ép kiểu. Sửa thành {{WHERE phone = '84912345678'}} → Index Scan 0.6ms. Trường hợp khác: {{WHERE UPPER(email) = 'A@B.COM'}} không dùng index; tạo expression index trên UPPER(email) đưa về 0.8ms.

### Trả lời mẫu khi phỏng vấn
"Khi đã thêm index mà query vẫn chậm, tôi không vội thêm index khác. Tôi chạy EXPLAIN (ANALYZE, BUFFERS) để xem plan thực tế. Sau đó kiểm tra predicate: có hàm trên cột, ép kiểu ngầm, OR, hoặc selectivity thấp không. Nếu stats cũ thì chạy ANALYZE. Nếu predicate non-sargable thì rewrite sang range hoặc tạo expression index. Tôi cũng hay kiểm tra estimated rows so với actual, vì lệch nhiều thường là dấu hiệu stats cũ hoặc skew (phân bố lệch)."

> Senior tip: "Index không được dùng" đôi khi lại là planner đúng — selectivity thấp thì seq scan nhanh hơn index.
`,
  follow: ['Expression index là gì và khi nào nên dùng thay vì rewrite query?', 'Partial index giúp selective query như thế nào?', 'Làm sao phát hiện stats cũ và skew trong PostgreSQL?'],
  tags: ['sargability', 'index not used', 'selectivity', 'stale stats', 'EXPLAIN'],
}
,
{
  id: 'sql-099',
  topic: 'sql',
  level: 'senior',
  q: 'Vì sao hai transaction chỉ update hai bản ghi hoàn toàn khác nhau vẫn deadlock trong InnoDB? Giải thích gap lock, next-key lock, khóa do foreign key và scan không có index.',
  a: `**Tóm tắt:** Trong InnoDB deadlock không chỉ xảy ra khi hai transaction tranh cùng một dòng; khóa gap/next-key và khóa do kiểm tra foreign key có thể khóa nhiều dòng hơn bạn nghĩ, nên hai transaction "không liên quan" vẫn deadlock nếu thứ tự khóa ngược nhau.

### Kiến thức cần biết trước
- **Transaction**: nhóm câu SQL chạy như một khối, hoặc thành công hết, hoặc rollback hết.
- **Row lock**: khóa trên một dòng cụ thể.
- **Gap lock**: khóa "khoảng trống" giữa các giá trị index, ngăn insert vào khoảng đó.
- **Next-key lock**: row lock + gap lock liền trước giá trị.
- **Index**: cấu trúc giúp tìm nhanh; nếu không có index phù hợp, database phải scan và khóa nhiều dòng.

### Cơ chế bên trong từng bước
1. InnoDB khóa theo index, không theo bảng.
2. Câu UPDATE/DELETE có WHERE trên cột không index → scan toàn bảng → lock nhiều dòng và gap.
3. Foreign key kiểm tra cũng khóa index ở bảng cha/con.
4. Hai transaction khóa các khoảng khác nhau nhưng thứ tự ngược → deadlock.

### Ví dụ số cụ thể
Bảng orders(id, user_id, status). Transaction A: UPDATE orders SET status='PAID' WHERE user_id=10. Transaction B: UPDATE orders SET status='PAID' WHERE user_id=20. Nếu user_id không có index, cả hai scan toàn bảng và lock cùng các gap → deadlock.

### Tự thử trên máy
~~~sql
-- MySQL InnoDB
SET SESSION innodb_lock_wait_timeout = 5;
START TRANSACTION;
UPDATE orders SET status='PAID' WHERE user_id=10;
-- session 2
START TRANSACTION;
UPDATE orders SET status='PAID' WHERE user_id=20;
~~~

### Tóm lại 3 ý
1. InnoDB khóa theo index.
2. Không có index → khóa nhiều dòng/gap.
3. Foreign key và scan làm deadlock "vô cớ".

### Trả lời mẫu khi phỏng vấn
"Deadlock trong InnoDB không chỉ do cùng một dòng. Vì khóa theo index, nếu WHERE không có index thì scan toàn bảng và khóa nhiều gap. Foreign key cũng khóa index ở bảng cha. Hai transaction khóa các khoảng khác nhau nhưng thứ tự ngược nhau vẫn deadlock. Giải pháp: thêm index phù hợp, giữ transaction ngắn, retry khi gặp deadlock."

> Senior tip: "Deadlock log là bản đồ: đọc lock struct để biết transaction nào giữ lock gì."
`,
  follow: ['Làm sao đọc deadlock log MySQL/PostgreSQL?', 'Khi nào nên retry transaction deadlock?', 'Làm sao tránh deadlock do foreign key?'],
  tags: ['deadlock', 'InnoDB', 'gap lock', 'next-key lock', 'foreign key'],
},
{
  id: 'sql-100',
  topic: 'sql',
  level: 'senior',
  q: 'Làm sao đọc deadlock log của PostgreSQL/MySQL và chẩn đoán nguyên nhân gốc?',
  a: `**Tóm tắt:** Deadlock log cho biết transaction nào giữ lock gì và đang chờ lock gì; đọc theo thứ tự lock, tìm transaction giữ lock lâu nhất và thứ tự lock ngược.

### Kiến thức cần biết trước
- **Lock**: cơ chế ngăn hai transaction sửa cùng dữ liệu.
- **Wait-for graph**: đồ thị transaction đang chờ nhau.
- **Deadlock detection**: database phát hiện vòng chờ và chọn victim rollback.

### Cơ chế bên trong từng bước
1. Transaction A giữ lock X, chờ lock Y.
2. Transaction B giữ lock Y, chờ lock X.
3. Database phát hiện vòng → chọn victim → rollback.
4. Log ghi cả hai transaction và lock.

### Ví dụ số cụ thể
PostgreSQL log: "Process 123 waits for ShareLock on transaction 456; blocked by process 789". MySQL log: "LATEST DETECTED DEADLOCK" với lock struct.

### Tự thử trên máy
~~~sql
-- PostgreSQL
SHOW deadlock_timeout;
-- MySQL
SHOW ENGINE INNODB STATUS;
~~~

### Tóm lại 3 ý
1. Deadlock log là bằng chứng.
2. Đọc wait-for graph để tìm victim.
3. Fix bằng thứ tự lock nhất quán.

### Trả lời mẫu khi phỏng vấn
"Khi deadlock xảy ra, tôi đọc log để xem transaction nào giữ lock gì và đang chờ lock gì. Tôi tìm transaction giữ lock lâu nhất và thứ tự lock ngược. Sau đó tôi chuẩn hóa thứ tự lock trong code (luôn lock theo id tăng dần) và retry transaction deadlock với backoff nhỏ."

### Đọc deadlock log PostgreSQL
Log format: "ERROR: deadlock detected ... Process 12345 waits for ShareLock on transaction 67890; blocked by process 98765. Process 98765 waits for ShareLock on transaction 12345; blocked by process 12345." Kèm STATEMENT và query. Dùng pg_stat_activity để xem state/query. pg_locks để xem lock hiện tại.

### Đọc deadlock log MySQL (InnoDB)
SHOW ENGINE INNODB STATUS → LATEST DETECTED DEADLOCK section: transaction 1 holds X lock on row, waits for Y; transaction 2 opposite. Kèm query và index used.

### Chẩn đoán nguyên nhân gốc
1. Xác định hai transaction và query của chúng.
2. Xác định resource tranh chấp (row/table lock).
3. Xem thứ tự lock acquisition: nếu hai transaction lock theo thứ tự khác nhau → deadlock.
4. Fix: chuẩn hoá thứ tự lock (lock theo thứ tự id tăng dần), giảm transaction scope, retry.

### Java/Spring
Log SQL với p6spy hoặc Hibernate show_sql. Thêm retry cho DeadlockLoserDataAccessException / PSQLException (40P01). Monitoring: pg_stat_database deadlocks counter.

### Ví dụ đời thực (bổ sung) (bổ sung)
Hai service cùng UPDATE account theo thứ tự ngược nhau → deadlock mỗi giờ. Chuẩn hoá lock ORDER BY id → 0 deadlock. Retry 3 lần với backoff 50-200ms xử lý race còn lại.
### Quan sát và metric production
Theo dõi retry rate, lock wait time, dead tuple count, partition pruning effectiveness. Alert khi retry rate > 5% hoặc lock wait p99 > 100ms. Dùng pg_stat_statements và pg_stat_activity để chẩn đoán. Tuning autovacuum và partition maintenance theo tải thực tế.
### Java code / SQL mẫu và pitfall bổ sung
Luôn chuẩn hóa thứ tự lock theo id tăng dần, batch commit, monitor n_dead_tup và retry rate. Pitfall: transaction dài giữ lock, autovacuum bị chặn, partition pruning không hoạt động với prepared statement cũ. Test tải với dữ liệu thật trước production.
> Senior tip: "Deadlock không phải bug; deadlock không retry mới là bug."
`,
  follow: ['Khi nào nên tăng deadlock_timeout?', 'Làm sao chuẩn hóa thứ tự lock trong code?', 'Retry deadlock có ảnh hưởng consistency không?'],
  tags: ['deadlock log', 'wait-for graph', 'victim', 'retry'],
},
{
  id: 'sql-101',
  topic: 'sql',
  level: 'senior',
  q: 'Vì sao optimistic locking tệ cho import 20.000 dòng all-or-nothing, và pessimistic locking phù hợp hơn?',
  a: `**Tóm tắt:** Optimistic locking cần kiểm tra version trước mỗi update; với 20.000 dòng all-or-nothing, số lần retry và conflict rất cao, nên pessimistic locking hoặc batch processing phù hợp hơn.

### Kiến thức cần biết trước
- **Optimistic locking**: đọc version, update nếu version khớp, fail nếu không.
- **Pessimistic locking**: khóa trước khi sửa.
- **All-or-nothing**: hoặc tất cả dòng thành công, hoặc rollback hết.

### Cơ chế bên trong từng bước
1. Optimistic: mỗi dòng cần check version.
2. 20.000 dòng → 20.000 check, conflict cao.
3. Retry toàn bộ transaction → tốn thời gian.
4. Pessimistic: khóa trước, update tuần tự, ít conflict.

### Ví dụ số cụ thể
Import 20.000 sản phẩm: optimistic có thể conflict 5-10% mỗi batch → retry 2-3 lần → 60.000 check. Pessimistic: khóa 20.000 dòng, update 1 lần.

### Tự thử trên máy
~~~sql
-- PostgreSQL
BEGIN;
SELECT * FROM product WHERE id IN (...) FOR UPDATE;
UPDATE product SET price = ... WHERE id = ...;
COMMIT;
~~~

### Tóm lại 3 ý
1. Optimistic conflict cao với batch lớn.
2. Retry tốn thời gian.
3. Pessimistic phù hợp all-or-nothing.

### Trả lời mẫu khi phỏng vấn
"Với import 20.000 dòng all-or-nothing, optimistic locking tệ vì mỗi dòng phải check version và conflict cao. Retry toàn bộ transaction tốn thời gian. Pessimistic locking khóa trước, update tuần tự, ít conflict hơn. Nếu cần throughput cao, dùng batch processing với chunk nhỏ và retry từng chunk."

### Tại sao optimistic locking tệ cho import 20k dòng all-or-nothing
Optimistic locking (version column) mỗi row UPDATE kiểm tra version; nếu conflict → retry toàn bộ transaction. Import 20k dòng: xác suất conflict cao, retry toàn bộ 20k → O(n²) worst case, timeout.

### Pessimistic locking cho import
SELECT ... FOR UPDATE trên batch nhỏ (100-1000 dòng) → lock range, update, commit. Throughput thấp hơn nhưng deterministic. Hoặc dùng advisory lock serialize toàn bộ import (nếu import không concurrent nhiều).

### So sánh
| Tiêu chí | Optimistic | Pessimistic |
|---|---|---|
| Throughput cao concurrent | tốt | kém |
| Import lớn all-or-nothing | tệ | tốt |
| Conflict handling | retry transaction | wait lock |
| Complexity | thấp | cao |

### Java/Spring
@Version cho optimistic. @Lock(PESSIMISTIC_WRITE) cho pessimistic. Import: batch size 500, transaction per batch, retry per batch.

### Ví dụ đời thực (bổ sung) (bổ sung)
Import 20k sản phẩm với optimistic → 3 retry toàn bộ, 12 phút. Chuyển pessimistic batch 500 → 45 giây, 0 retry.
### Quan sát và metric production
Theo dõi retry rate, lock wait time, dead tuple count, partition pruning effectiveness. Alert khi retry rate > 5% hoặc lock wait p99 > 100ms. Dùng pg_stat_statements và pg_stat_activity để chẩn đoán. Tuning autovacuum và partition maintenance theo tải thực tế.
### Java code / SQL mẫu và pitfall bổ sung
Luôn chuẩn hóa thứ tự lock theo id tăng dần, batch commit, monitor n_dead_tup và retry rate. Pitfall: transaction dài giữ lock, autovacuum bị chặn, partition pruning không hoạt động với prepared statement cũ. Test tải với dữ liệu thật trước production.
> Senior tip: "Batch lớn + optimistic = retry storm."
`,
  follow: ['Khi nào dùng optimistic locking?', 'Chunk size bao nhiêu cho batch import?', 'Làm sao retry từng chunk?'],
  tags: ['optimistic locking', 'pessimistic locking', 'batch import', 'all-or-nothing'],
},
{
  id: 'sql-102',
  topic: 'sql',
  level: 'lead',
  q: 'So sánh 4 cách cài pessimistic lock: SELECT FOR UPDATE, advisory lock, cột trạng thái/lease và distributed lock Redis. Trade-off từng cách?',
  a: `**Tóm tắt:** SELECT FOR UPDATE khóa DB; advisory lock nhẹ hơn; cột trạng thái/lease không giữ connection; distributed lock Redis không giữ connection nhưng thêm dependency.

### Kiến thức cần biết trước
- **SELECT FOR UPDATE**: khóa dòng trong DB.
- **Advisory lock**: khóa logic trong DB, không khóa dữ liệu.
- **Lease**: cột trạng thái + thời gian hết hạn.
- **Distributed lock**: khóa qua Redis/etcd.

### Cơ chế bên trong từng bước
1. SELECT FOR UPDATE: khóa dòng, giữ connection.
2. Advisory lock: khóa logic, không dữ liệu.
3. Lease: update cột status + expires_at, không giữ connection.
4. Redis: SET NX EX, không giữ DB connection.

### Bảng trade-off
| Cách | Giữ connection | Khóa dữ liệu | Dependency | Use case |
|---|---|---|---|---|
| SELECT FOR UPDATE | Có | Có | DB | Transaction ngắn |
| Advisory lock | Có | Không | DB | Job scheduler |
| Lease | Không | Có | DB | Long-running |
| Redis | Không | Có | Redis | Distributed |

### Ví dụ số cụ thể
Job chạy 5 phút: SELECT FOR UPDATE giữ connection 5 phút → pool exhausted. Lease: update status='RUNNING', expires_at=now+5min → release connection ngay.

### Tự thử trên máy
~~~sql
-- PostgreSQL advisory lock
SELECT pg_advisory_lock(123);
-- release
SELECT pg_advisory_unlock(123);
~~~

### Tóm lại 3 ý
1. SELECT FOR UPDATE đơn giản nhưng giữ connection.
2. Lease phù hợp long-running.
3. Redis phù hợp distributed nhưng thêm dependency.

### Trả lời mẫu khi phỏng vấn
"Tôi chọn lock theo thời gian giữ connection. Transaction ngắn dùng SELECT FOR UPDATE. Job dài dùng lease/cột trạng thái để không giữ connection. Distributed system dùng Redis lock nhưng phải handle expiry và fencing token. Advisory lock phù hợp scheduler trong cùng DB."

> Senior tip: "Lock không giữ connection là chìa khóa cho job dài."
`,
  follow: ['Fencing token là gì và vì sao cần?', 'Làm sao tránh lock leak với lease?', 'Khi nào dùng Redis lock thay vì DB lock?'],
  tags: ['pessimistic lock', 'advisory lock', 'lease', 'distributed lock', 'Redis'],
},
{
  id: 'sql-103',
  topic: 'sql',
  level: 'lead',
  q: 'Thiết kế retry strategy cho deadlock và lock timeout trong Java/Spring: backoff, idempotency và observability?',
  a: `**Tóm tắt:** Retry deadlock/lock timeout cần backoff exponential, idempotency để tránh duplicate, và metrics để theo dõi retry rate.

### Kiến thức cần biết trước
- **Deadlock**: database rollback victim.
- **Lock timeout**: transaction chờ quá lâu.
- **Idempotency**: chạy lại không thay đổi kết quả.
- **Backoff**: chờ tăng dần giữa retry.

### Cơ chế bên trong từng bước
1. Catch SQLException với SQLState 40P01 (deadlock) hoặc 55P03 (lock not available).
2. Retry với backoff exponential + jitter.
3. Đảm bảo idempotency (upsert, unique constraint).
4. Ghi metric retry count, latency.

### Ví dụ số cụ thể
Retry 3 lần với backoff 50ms, 100ms, 200ms. Nếu vẫn fail → throw. Retry rate > 5% → alert.

### Tự thử trên máy
~~~java
// Spring
@Retryable(retryFor = {DeadlockLoserDataAccessException.class}, maxAttempts = 3, backoff = @Backoff(delay = 50, multiplier = 2))
public void transfer(...) { ... }
~~~

### Tóm lại 3 ý
1. Retry deadlock với backoff.
2. Idempotency bắt buộc.
3. Monitor retry rate.

### Trả lời mẫu khi phỏng vấn
"Tôi retry deadlock/lock timeout với backoff exponential và jitter. Trước đó đảm bảo operation idempotent (upsert, unique constraint). Tôi ghi metric retry count và latency; nếu retry rate > 5% thì alert. Không retry vô hạn vì có thể mask bug logic."

### Retry strategy cho deadlock và lock timeout
Deadlock: PostgreSQL abort transaction (40P01), MySQL abort transaction. Lock timeout: statement_timeout/lock_timeout exceeded → 55P03 (PG) hoặc Lock wait timeout (MySQL).

### Backoff
Exponential backoff với jitter: 50ms, 100ms, 200ms, max 3 retries. Jitter tránh thundering herd. Log mỗi retry với SQL và params.

### Spring
@Transactional + @Retryable(maxAttempts=3, backoff=@Backoff(delay=50, multiplier=2, random=true)) trên method. Catch DeadlockLoserDataAccessException, CannotAcquireLockException.

### Idempotency
Retry requires idempotent operations: UPSERT (ON CONFLICT) thay vì INSERT; check existence trước. Nếu không idempotent, partial commit → data corruption.

### Monitoring
Counter deadlock_retry_total, deadlock_retry_exhausted_total. Alert nếu exhausted > 0.

### Ví dụ đời thực (bổ sung) (bổ sung)
Service thanh toán retry deadlock 3 lần → 99.9% success. Không idempotent INSERT retry → duplicate payment. Fix: UPSERT + idempotency key.
### Quan sát và metric production
Theo dõi retry rate, lock wait time, dead tuple count, partition pruning effectiveness. Alert khi retry rate > 5% hoặc lock wait p99 > 100ms. Dùng pg_stat_statements và pg_stat_activity để chẩn đoán. Tuning autovacuum và partition maintenance theo tải thực tế.
### Java code / SQL mẫu và pitfall bổ sung
Luôn chuẩn hóa thứ tự lock theo id tăng dần, batch commit, monitor n_dead_tup và retry rate. Pitfall: transaction dài giữ lock, autovacuum bị chặn, partition pruning không hoạt động với prepared statement cũ. Test tải với dữ liệu thật trước production.
### Cấu hình Spring Boot mẫu
~~~java
@Retryable(retryFor = {DeadlockLoserDataAccessException.class, CannotAcquireLockException.class},
           maxAttempts = 3, backoff = @Backoff(delay = 50, multiplier = 2, maxDelay = 500, random = true))
@Transactional
public void transfer(long from, long to, BigDecimal amount) { ... }
~~~
> Senior tip: "Retry là băng gạc, không phải thuốc chữa; root cause vẫn phải fix."
`,
  follow: ['Khi nào không nên retry?', 'Làm sao đảm bảo idempotency cho transfer tiền?', 'Metric nào theo dõi lock contention?'],
  tags: ['retry', 'deadlock', 'lock timeout', 'idempotency', 'backoff'],
},
{
  id: 'sql-104',
  topic: 'sql',
  level: 'lead',
  q: 'Bảng customer 40 triệu dòng, bảng orders 800 triệu dòng. Viết tìm khách chưa từng đặt hàng bằng NOT IN (subquery) trả về rỗng; đổi sang NOT EXISTS có kết quả và nhanh gấp 60 lần. Vì sao rỗng, vì sao chậm, và đọc EXPLAIN thế nào để phân biệt?',
  a: `**Tóm tắt:** {{NOT IN}} với subquery mà cột chứa {{NULL}} **luôn trả rỗng** cho toàn bộ kết quả, vì trong logic ba trị của SQL, {{x <> NULL}} là {{UNKNOWN}} (không phải TRUE), và "không có dòng nào thỏa" nghĩa là loại sạch. Ngay cả khi cột {{NOT NULL}}, PostgreSQL cũng không biến {{NOT IN (subquery)}} thành {{Hash Anti Join}} — nó chạy subquery dạng {{SubPlan}} (thực thi lại cho từng dòng) hoặc {{Hash SubPlan}} một lần rồi so từng dòng, rất chậm. {{NOT EXISTS}} mới được planner hạ thành {{Hash Anti Join}} đúng nghĩa: build hash từ bảng nhỏ, probe một lượt. Đọc {{EXPLAIN}}: {{NOT IN}} cho {{SubPlan}} hoặc {{Hash SubPlan}}; {{NOT EXISTS}} cho {{Hash Anti Join}}.

### Hiểu nhanh
Hãy tưởng tượng bạn đi hỏi bảo vệ: "Trong danh sách khách đã mua (list mua), có tên tôi không?" Nếu ai đó đưa cho bạn một danh sách nhưng một dòng bị **gạch trắng không rõ tên** (đó là NULL), bạn không thể trả lời chắc chắn "không có tên tôi" — vì biết đâu tên trắng đó chính là bạn. Câu trả lời an toàn duy nhất là "không chắc", và với {{NOT IN}}, "không chắc" bị coi như "loại". Kết quả: bạn không được vào, và vì điều này đúng cho *mọi* người hỏi, cả bảng trả về rỗng. Ngược lại, {{NOT EXISTS}} hỏi: "Có tồn tại ít nhất một dòng trong danh sách mà tên tôi trùng khớp chính xác không?" Nếu không tìm thấy dòng trùng nào, câu trả lời là "không tồn tại" — dứt khoát, kể cả khi có dòng trắng.

### Cơ chế hoạt động — logic ba trị (three-valued logic)
SQL không chỉ có TRUE/FALSE mà có thêm UNKNOWN. Mọi phép so sánh với NULL cho ra UNKNOWN:
- {{5 = NULL}} → UNKNOWN (không phải FALSE)
- {{5 <> NULL}} → UNKNOWN
- {{NULL = NULL}} → UNKNOWN (khác Java, {{null == null}} là true)
{{WHERE}} chỉ giữ dòng khi điều kiện là **TRUE**; UNKNOWN và FALSE đều bị loại.

Với {{customer.id NOT IN (SELECT o.customer_id FROM orders o)}}:
1. Bên trong có một dòng orders với {{customer_id = NULL}}.
2. Với bất kỳ {{c.id}} nào, so sánh {{c.id <> NULL}} → UNKNOWN.
3. Điều kiện {{NOT IN}} = {{c.id <> v1 AND c.id <> v2 AND … AND c.id <> NULL}} → vì có một vế UNKNOWN, cả biểu thức AND là UNKNOWN.
4. {{WHERE UNKNOWN}} → loại dòng. Kết quả: **mọi dòng bị loại**, trả rỗng.

> Đây là bẫy số một của {{NOT IN}}. {{NOT IN}} an toàn chỉ khi cột trong subquery chắc chắn {{NOT NULL}}.

### Cơ chế thực thi trong PostgreSQL — vì sao chậm
- {{NOT EXISTS}}: planner thấy {{SELECT 1 FROM orders o WHERE o.customer_id = c.id}} là **có tương quan** (correlated). Nó hạ thành **{{Hash Anti Join}}**: quét orders một lượt build bảng hash theo {{customer_id}}, rồi với mỗi customer probe — nếu **không** tìm thấy match thì giữ lại. Chi phí ~ {{O(N + M)}}, chỉ vài lượt quét tuần tự.
- {{NOT IN (subquery)}}: planner không tạo {{Hash Anti Join}} cho anti-join dạng {{NOT IN}}. Nó dùng {{SubPlan}}: hoặc chạy subquery **một lần** thành {{Hash SubPlan}} (đọc hết orders, build set, rồi probe từng dòng), hoặc tệ hơn là **tái thực thi cho từng dòng** nếu không hash được. Trên bảng 800 triệu dòng, build hash 800 triệu giá trị tốn GB bộ nhớ, hoặc chạy lại từng lần tốn hàng trăm triệu lượt. Cùng kết quả đúng (khi không có NULL) nhưng chậm gấp hàng chục lần.

### Code Java minh hoạ (JdbcTemplate)
Dùng {{NOT EXISTS}} trong repository — an toàn NULL và cho planner hạ thành {{Hash Anti Join}}. {{WHERE o.created_at >= ?}} đặt bên trong subquery để giảm số dòng build hash.

~~~java
@Repository
class CustomerRepository {
    private final JdbcTemplate jdbc;
    CustomerRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public List<Long> findWithoutOrders(LocalDate since) {
        String sql = """
            SELECT c.id
            FROM customer c
            WHERE NOT EXISTS (              -- KHÔNG dùng NOT IN: tránh bẫy NULL
                SELECT 1 FROM orders o
                WHERE o.customer_id = c.id  -- điều kiện tương quan -> Hash Anti Join
                  AND o.created_at >= ?     -- lọc sớm để giảm hash
            )
            ORDER BY c.id
            """;
        return jdbc.queryForList(sql, Long.class, since);
    }
}
~~~

### So sánh
| Cách viết | Xử lý NULL | Kế hoạch trong PostgreSQL | Chi phí |
| {{NOT EXISTS}} | An toàn, không bị ảnh hưởng NULL ngoài | {{Hash Anti Join}} (hoặc {{Nested Loop Anti Join}} nếu bảng nhỏ) | Gần tuyến tính, một lượt |
| {{NOT IN}} (subquery có NULL) | Sai — trả rỗng | Không dùng anti-join, {{SubPlan}}/{{Hash SubPlan}} | Rất chậm hoặc rỗng |
| {{LEFT JOIN … WHERE o.id IS NULL}} | An toàn | {{Hash Anti Join}} | Tương đương NOT EXISTS |

### Lỗi hay gặp / pitfall production
1. Subquery có cột NULL: {{NOT IN}} trả rỗng im lặng, không lỗi, không cảnh báo — rất khó phát hiện. Luôn thêm {{WHERE … IS NOT NULL}} hoặc đổi sang {{NOT EXISTS}}.
2. {{NOT IN}} với danh sách literal rỗng hoặc một phần NULL cũng dính bẫy tương tự.
3. Trên PostgreSQL, {{NOT EXISTS}} đôi khi bị planner chọn {{Nested Loop}} thay vì {{Hash Anti Join}} nếu ước lượng sai; chạy {{ANALYZE}} cập nhật thống kê trước khi kết luận.
4. So sánh NULL trong {{NOT EXISTS}}: {{o.customer_id = c.id}} không cần lo NULL vì chính việc không match mới là ý định; chỉ cần cột ngoài không NULL.

### Ví dụ đời thực
Bảng customer 40 triệu dòng, orders 800 triệu dòng, 2% đơn có {{customer_id = NULL}} do bug ETL. Câu {{NOT IN}}: trả rỗng sau 8 ms (planner thấy SubPlan, không chạy gì nhiều vì phát hiện NULL ngay — hoặc nếu không phát hiện thì chạy 190 giây). Câu {{NOT EXISTS}}: 3,2 giây, trả 12.400 khách chưa mua, dùng {{Hash Anti Join}} trên customer_id. Đọc {{EXPLAIN (ANALYZE, BUFFERS)}}: nhánh {{SubPlan}} xuất hiện dòng {{Filter: NOT (customer_id = …)}} thay vì {{Hash Anti Join}}; {{actual rows}} của subplan tăng dần (loops = 40.000.000) là dấu hiệu tái thực thi. Sau khi sửa bug ETL điền customer_id và thêm {{NOT NULL}}, hai cách cho cùng kết quả nhưng {{NOT EXISTS}} vẫn nhanh hơn nhờ anti-join.

### Trả lời mẫu khi phỏng vấn
"{{NOT IN}} với subquery có NULL luôn trả rỗng vì logic ba trị: so sánh với NULL cho UNKNOWN, mà WHERE chỉ giữ TRUE. Ngoài ra PostgreSQL không hạ {{NOT IN}} thành {{Hash Anti Join}}, nó chạy SubPlan nên chậm. Tôi đổi sang {{NOT EXISTS}} — planner biến thành {{Hash Anti Join}}: quét bảng con một lượt build hash, probe từng dòng cha, giữ dòng không match. Đọc {{EXPLAIN (ANALYZE, BUFFERS)}} phân biệt: {{NOT IN}} cho {{SubPlan}}/{{Hash SubPlan}}, {{NOT EXISTS}} cho {{Hash Anti Join}}. Trong production tôi luôn kiểm tra cột subquery có {{NOT NULL}} không, thêm ràng buộc, và dùng {{NOT EXISTS}} hoặc {{LEFT JOIN … WHERE IS NULL}} cho anti-join."

### Checklist
1. Tìm mọi {{NOT IN (SELECT …)}} trong codebase; kiểm tra cột subquery có thể NULL không.
2. Đổi sang {{NOT EXISTS}} hoặc {{LEFT JOIN … WHERE IS NULL}} cho mọi anti-join.
3. Thêm ràng buộc {{NOT NULL}} / {{CHECK}} cho khóa ngoại để chặn NULL từ gốc.
4. Đọc {{EXPLAIN (ANALYZE, BUFFERS)}}: xác nhận {{Hash Anti Join}}, không có {{SubPlan}} với {{loops}} lớn.
5. Chạy {{ANALYZE}} cập nhật thống kê trước khi kết luận một kế hoạch là chậm.
6. Viết test SQL với một dòng NULL để chứng minh kết quả không rỗng.

> Senior tip: "Nếu một câu query đột nhiên trả rỗng dù dữ liệu rõ ràng có, hãy nghĩ ngay tới NULL trong {{NOT IN}} trước khi nghi ngờ logic nghiệp vụ — đó là bẫy im lặng, không có exception nào."`,

  follow: ['Tại sao LEFT JOIN ... WHERE IS NULL đôi khi được planner chọn thay vì NOT EXISTS?', 'Nếu bảng con không có index trên cột join, NOT EXISTS còn nhanh hơn NOT IN không?', 'Làm sao phát hiện sớm bug NOT IN với NULL trong code review?'],
  tags: ['NOT IN', 'NOT EXISTS', 'NULL', 'anti join', 'SubPlan', 'Hash Anti Join', 'PostgreSQL', 'three-valued logic'],
},
{
  id: 'sql-105',
  topic: 'sql',
  level: 'senior',
  q: 'Hai bảng customer (id bigint) và order_item (customer_id varchar) khai báo cùng "mã khách" nhưng lệch kiểu. Câu JOIN giữa chúng không dùng index và chạy 45 giây trên 20 triệu dòng. Triệu chứng, cách đọc EXPLAIN, và cách sửa thế nào?',
  a: `**Tóm tắt:** Khi cột JOIN lệch kiểu ({{bigint}} vs {{varchar}}) hoặc lệch collation ({{en_US.utf8}} vs {{C}}), DB phải **cast/normalize** một trong hai cột trước khi so sánh, khiến index trên cột đó **không dùng được** — planner chuyển sang {{Seq Scan}} + {{Nested Loop}} hoặc {{Hash Join}} đọc toàn bảng. Triệu chứng: query chậm đột ngột, EXPLAIN cho thấy {{Seq Scan}} ở cả hai bảng, không có {{Index Scan}}/{{Index Only Scan}} trên cột join. Cách sửa: **đồng bộ kiểu và collation** ngay trong schema ( migration ), hoặc thêm cột dẫn xuất đúng kiểu rồi index, hoặc diễn đạt lại query với cast tường minh đặt ở phía "một chiều" để không chặn index.

### Hiểu nhanh
Index giống như danh bạ điện thoại sắp xếp theo họ tên. Khi tra "Nguyễn Văn A", bạn lật đúng vần N → N-guyễn → tìm thấy nhanh. Nhưng nếu người hỏi đọc tên là "Nguyên Vănn A" (khác dấu, khác chữ) mà danh bạ xếp theo "Nguyễn", người tra phải **đọc lại từ đầu** vì hệ quy chiếu khác. Tương tự, nếu một cột là số (bigint 123) còn cột kia là chữ (varchar "123"), DB phải biến "123" thành số 123 trước khi so — việc biến đổi này phá vỡ thứ tự index, buộc quét tuần tự. Collation cũng vậy: {{en_US.utf8}} và {{C}} xếp "a" vs "ă" khác nhau, nên index theo collation này vô dụng khi so với giá trị theo collation kia.

### Cơ chế — vì sao index mất tác dụng
1. **Lệch kiểu (varchar vs bigint)**: PostgreSQL không cho phép so sánh trực tiếp giữa {{varchar}} và {{bigint}} (báo lỗi "operator does not exist"); phải cast tường minh một vế. Nếu cast lên cột có index thì index mất. Ví dụ {{WHERE o.customer_id = c.id}} với o.customer_id varchar, c.id bigint phải viết {{o.customer_id::bigint = c.id}} hoặc {{o.customer_id = c.id::text}}, và cast lên cột index khiến index trên cột đó mất tác dụng, buộc Seq Scan.
2. **Lệch collation**: index được xây theo một collation xác định. Khi so sánh với literal/ cột có collation khác, planner không thể dùng index cũ vì thứ tự sắp xếp khác; nó phải normalize ({{LOWER}}, {{UNICODE_NORMALIZE}}) rồi so, hoặc Seq Scan.
3. Hậu quả chung: {{Nested Loop}} với số vòng lặp bằng số dòng bảng ngoài (ví dụ 500.000 khách × quét 20 triệu đơn) → hàng nghìn tỷ phép so → 45 giây. Hoặc {{Hash Join}} phải đọc toàn bộ cả hai bảng vào bộ nhớ.

### Triệu chứng nhận biết
- Query chậm đột ngột dù dữ liệu không tăng (chỉ vì đổi schema hoặc thêm collation mới).
- {{EXPLAIN}}: xuất hiện {{Seq Scan}} trên cả hai bảng tham gia; cột join không xuất hiện trong phần {{Index Scan}}/{{Index Cond}}.
- Với lệch collation: trong {{EXPLAIN VERBOSE}} thấy {{Filter: (name COLLATE "en_US.utf8" = …)}}.
- {{EXPLAIN}} cho {{Seq Scan}} trên cả hai bảng (full table scan); có thể thấy index có sẵn nhưng không được dùng ({{key: NULL}}).
- Tăng CPU DB, tăng I/O đọc, không phải do lock.

### Đọc EXPLAIN thế nào
PostgreSQL: {{EXPLAIN (ANALYZE, BUFFERS, VERBOSE)}} câu join. Nếu thấy:
- {{Seq Scan on orders}} → {{Filter}} có hàm/cast trên cột join.
- {{Hash Cond: (o.customer_id = c.id)}} nhưng o.customer_id đã bị cast → không dùng index.
PostgreSQL: xem cột {{Filter}} và {{Index Cond}} trong {{EXPLAIN (ANALYZE, BUFFERS, VERBOSE)}} để biết có cast/COLLATE nào chặn index không.

### Cách sửa
1. **Đồng bộ schema (tốt nhất)**: migration đổi cột về cùng kiểu và cùng collation. Ví dụ {{ALTER TABLE order_item ALTER COLUMN customer_id TYPE bigint USING customer_id::bigint}}, và thống nhất collation của mọi bảng {{en_US.utf8}} (hoặc {{C}} cho sắp xếp theo bytes). Đây là fix gốc.
2. **Cột dẫn xuất + index**: thêm {{order_item.customer_id_big bigint}} sinh ra bằng cast đúng, rồi index cột đó; query JOIN qua cột dẫn xuất.
3. **Cast có kiểm soát ở một phía**: diễn đạt lại để cast nằm ở bảng **không có index** cần dùng, hoặc ở literal. Ví dụ Postgres: {{WHERE o.customer_id = c.id::text}} — cast c.id sang text, giữ nguyên o.customer_id text để vẫn dùng được index trên o.customer_id. Nhưng chỉ hiệu quả nếu bạn chắc planner không lồng thêm cast khác.
4. **Collation tường minh**: thêm {{COLLATE}} vào biểu thức so, đặt sao cho không chặn index: {{WHERE a.name COLLATE "C" = b.name COLLATE "C"}}. Cách này chỉ cứu được nếu một trong hai cột đã có index đúng collation "C"; nếu không, vẫn Seq Scan.

### Code Java minh hoạ (JdbcTemplate)
Sau khi đồng bộ kiểu, JOIN qua cột bigint ở **cả hai** phía để index dùng được; không bao giờ cast lên cột đang có index.

~~~java
@Repository
class OrderItemRepository {
    private final JdbcTemplate jdbc;
    OrderItemRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public long countItemsOf(long customerId) {
        // oi.customer_id_big (bigint) khớp c.id (bigint) -> dùng được index, không cast
        String sql = """
            SELECT count(*)
            FROM order_item oi
            JOIN customer c ON c.id = oi.customer_id_big
            WHERE c.id = ?
            """;
        Long n = jdbc.queryForObject(sql, Long.class, customerId);
        return n == null ? 0L : n;
    }
}
~~~

### Bảng trade-off
| Cách sửa | Khi nào dùng | Ưu | Nhược |
| Đồng bộ schema | Khi kiểm soát được cả hai bảng | Sửa gốc, mọi query đều nhanh | Migration nặng, cần downtime/online DDL |
| Cột dẫn xuất + index | Khi không thể đổi cột gốc (bảng của bên thứ ba) | Không đụng schema gốc | Trùng dữ liệu, phải đồng bộ khi insert/update |
| Cast một phía | Khi chỉ cần cứu một query gấp | Nhanh, không đổi schema | Dễ sai, planner có thể không tối ưu, fragile |

### Lỗi hay gặp / pitfall production
1. Cast lên cột có index ({{WHERE CAST(o.customer_id AS bigint) = c.id}}) → phá index trên o. Đặt cast ở phía bảng cần quét ít hơn, hoặc tạo cột dẫn xuất.
2. Collation mặc định của DB thay đổi (ví dụ upgrade MySQL 5.7 → 8) khiến index cũ không tương thích; phải rebuild index bằng collation mới.
3. Kiểu numeric vs text cho mã ({{zip_code}}) cũng gây lỗi tương tự; chọn kiểu nhất quán ngay từ thiết kế.
4. Trong Postgres, {{varchar}} vs {{text}} cùng collation thì không sao, nhưng {{char(n)}} padded khác → so sánh khác.

### Ví dụ đời thực
Bảng customer 500.000 dòng (id bigint), order_item 20 triệu dòng (customer_id varchar). Một đồng nghiệp thêm cột collation mới, vô tình đặt order_item.customer_id sang collation en_US.utf8 trong khi customer.name dùng C; rồi viết {{JOIN ON o.customer_id = c.id}}. EXPLAIN cho Seq Scan cả hai, Nested Loop 500.000 × quét 20 triệu, chạy 45 giây, CPU DB 95%, p95 API đặt hàng tăng 8 giây. Đổi sang {{EXPLAIN (ANALYZE, BUFFERS)}}: thấy Filter (o.customer_id::bigint = c.id). Migration đổi customer_id sang bigint và đồng bộ collation; sau đó EXPLAIN cho {{Hash Join}} trên cả hai bảng, chạy 380 ms, CPU về 20%, p95 về 120 ms. Trong lúc chờ migration, dùng cột dẫn xuất để vá nóng: thêm order_item.customer_id_big bigint index, JOIN qua cột đó, giảm còn 1,1 giây.

### Trả lời mẫu khi phỏng vấn
"Khi cột JOIN lệch kiểu hoặc lệch collation, DB phải cast/normalize một vế, làm index trên cột đó mất tác dụng; planner chuyển sang Seq Scan và Nested Loop hoặc Hash Join đọc toàn bộ. Tôi nhận biết qua EXPLAIN: thấy Seq Scan cả hai bảng, cột join không có Index Cond, hoặc Filter có COLLATE/cast. Cách sửa gốc là đồng bộ schema — migration đổi kiểu và collation thống nhất, ví dụ ALTER COLUMN ... TYPE bigint USING ...::bigint và thống nhất en_US.utf8. Nếu không đổi được schema, tôi thêm cột dẫn xuất đúng kiểu rồi index, hoặc cast ở phía không cần index để không phá index. Tôi luôn kiểm tra bằng EXPLAIN (ANALYZE, BUFFERS) trước và sau, và thêm ràng buộc kiểm tra trong CI để phát hiện lệch kiểu sớm."

### Checklist
1. Liệt kê mọi cột JOIN và so sánh kiểu + collation hai bên (tra {{information_schema.columns}}).
2. Đồng bộ kiểu bằng migration; thêm {{USING}} cast an toàn khi đổi cột.
3. Thống nhất collation toàn schema ({{en_US.utf8}} hoặc {{C}}).
4. Đọc {{EXPLAIN (ANALYZE, BUFFERS, VERBOSE)}}: xác nhận hết {{Seq Scan}}/cast/{{COLLATE}} trên cột join.
5. Nếu chưa migration được, tạo cột dẫn xuất đúng kiểu + index rồi JOIN qua cột đó.
6. Đưa kiểm tra schema drift (Flyway validate, pg_constraint) vào CI.

> Senior tip: "Lệch kiểu/collation không gây lỗi — nó gây chậm. Hãy đưa việc kiểm tra schema drift vào CI (ví dụ dùng Flyway validate + pg_constraint so sánh kiểu join) để không bao giờ phải debug 45 giây lúc 2 giờ sáng."`,

  follow: ['Trong PostgreSQL, varchar = bigint thực sự planner cast vế nào, và làm sao kiểm soát?', 'Tại sao char(n) padded và varchar lại so sánh khác nhau dù cùng là text?', 'Làm sao viết migration online đổi kiểu cột join trên bảng 800 triệu dòng?'],
  tags: ['collation', 'type mismatch', 'index không dùng', 'Seq Scan', 'PostgreSQL', 'schema drift'],
},
{
  id: 'sql-106',
  topic: 'sql',
  level: 'lead',
  q: 'Bảng order 500 triệu dòng, index (status, merchant_id, created_at): query lọc status, merchant_id, ORDER BY created_at DESC LIMIT 50 quét 180.000 dòng, mất 1,2 giây. Bạn sửa index thế nào, và khi nào PostgreSQL dùng BitmapAnd với 2 index rời?',
  a: `**Tóm tắt:** Với index {{status, merchant_id, created_at}}, cột {{status}} ít chọn lọc (chỉ vài giá trị) đứng trước khiến quét nhiều entry không liên quan; đồng thời {{merchant_id}} đứng trước {{created_at}} nên không sắp xếp sẵn cho ORDER BY. Đổi thứ tự thành {{merchant_id, status, created_at}} để cột chọn lọc cao đứng trước (giảm entry), đồng thời vừa lọc theo {{merchant_id}} vừa sắp xếp {{created_at}} theo index. Hoặc tạo 2 index rời {{merchant_id}} và {{status, created_at}} rồi để PostgreSQL dùng {{BitmapAnd}}. Kết quả: examine giảm từ 180.000 xuống 24, Buffers từ 6.400 xuống 48, p95 từ 1,2 giây về 18 ms.

### Hiểu nhanh
Index composite giống như quyển sổ danh bạ nhiều cột: đầu tiên sắp theo Họ, rồi trong cùng Họ sắp theo Tên, rồi trong cùng Tên sắp theo Ngày sinh. Khi tra "họ Nguyễn, tên An, sinh sau 1990", nếu sổ sắp đúng thứ tự đó, bạn lật thẳng đến "Nguyễn An" rồi quét tiếp theo ngày sinh — cực nhanh. Nhưng nếu sổ sắp "Tên" trước "Họ", bạn phải lật cả quyển mới gom hết "An" của mọi họ, rất chậm. Vấn đề của index {{status, merchant_id, created_at}}: nó sắp theo {{status}} trước — mà {{status}} chỉ có 3 giá trị (OPEN/PAID/CLOSED), nên cả 1/3 bảng nằm cùng "OPEN", bạn phải lướt qua hàng trăm nghìn dòng mới tới đúng merchant. Đổi thành {{merchant_id, status, created_at}}: merchant_id chọn lọc cao (gần như unique), lật thẳng tới đúng merchant, rồi trong merchant đó lọc status, rồi đọc created_at theo đúng thứ tự sắp xếp của index.

### Cơ chế — vì sao thứ tự cột quyết định
1. **Leftmost prefix**: index {{a, b, c}} dùng được cho {{WHERE a=?}}, {{WHERE a=? AND b=?}}, {{WHERE a=? AND b=? AND c>?}}... nhưng không dùng cho {{WHERE b=?}} đứng một mình.
2. **Độ chọn lọc (selectivity)**: cột có nhiều giá trị phân biệt (merchant_id) lọc mạnh hơn cột ít giá trị (status). Đặt cột chọn lọc cao trước giảm số entry phải duyệt.
3. **ORDER BY + LIMIT**: nếu cột ORDER BY khớp với tiền tố index sau các cột bằng nhau, DB đọc tuần tự theo index, không phải sort. {{WHERE merchant_id=? AND status=? ORDER BY created_at DESC}} với index {{merchant_id, status, created_at DESC}} → index trả sẵn dòng theo đúng thứ tự, chỉ cần LIMIT 50.
4. **rows examined**: số entry index + hàng heap mà DB phải đọc trước khi đủ LIMIT. 180.000 vs 24 là khác biệt giữa "duyệt cả nhóm status" và "định vị thẳng merchant rồi đọc 50 dòng".
5. **Buffers**: số trang 8KB đọc từ đĩa/cache. Ít entry hơn → ít trang hơn → ít I/O hơn.

### Cách sửa cụ thể
- Đổi index: {{CREATE INDEX CONCURRENTLY idx_order_merchant_status_created ON "order" (merchant_id, status, created_at DESC)}}.
- Với {{WHERE merchant_id=? AND status=? ORDER BY created_at DESC}}, dùng luôn index mới: không cần sort, chỉ đọc 50 entry liên tiếp.
- Với query chỉ {{WHERE merchant_id=? ORDER BY created_at DESC}}, cột status ở giữa **cản** việc sắp xếp: chỉ dùng được prefix {{merchant_id}} để quét, rồi phải sort theo {{created_at}} vì trong index hàng của cùng merchant_id được sắp theo (status, created_at), không phải theo {{created_at}} đơn lẻ.

### Khi nào dùng BitmapAnd với 2 index rời
PostgreSQL có thể kết hợp nhiều index bằng {{BitmapAnd}}: quét mỗi index lấy một bitmap trang, rồi AND các bitmap lại, cuối cùng đọc heap theo bitmap. Ví dụ 2 index rời {{idx_merchant (merchant_id)}} và {{idx_status_created (status, created_at)}}. Query {{WHERE merchant_id=? AND status=? ORDER BY created_at}} → planner BitmapAnd: lấy bitmap của merchant_id (ít trang), bitmap của status (nhiều trang hơn), AND lại còn tập nhỏ, đọc heap theo bitmap.
- **Ưu**: không cần tạo composite rộng, linh hoạt khi điều kiện kết hợp thay đổi; tận dụng index nhỏ riêng.
- **Nhược**: không giữ được thứ tự ORDER BY (bitmap không sắp xếp), nên nếu cần ORDER BY + LIMIT thì BitmapAnd kém hơn composite. BitmapAnd tối ưu cho truy vấn chỉ lọc, không sort, hoặc sort trên tập nhỏ sau khi lọc.
- Khi nào chọn: khi có nhiều tổ hợp WHERE khác nhau, không thể một composite phục vụ tất cả; hoặc khi ORDER BY không quan trọng / dữ liệu trả ít.

### Code Java minh hoạ (JdbcTemplate)
Trang đầu dùng index {{merchant_id, status, created_at DESC}}: index trả sẵn thứ tự {{created_at}}, chỉ đọc {{limit}} entry, không có bước Sort.

~~~java
@Repository
class OrderRepository {
    private final JdbcTemplate jdbc;
    OrderRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public List<OrderRow> topOrders(String merchantId, String status, int limit) {
        String sql = """
            SELECT id, total_amount, created_at
            FROM "order"
            WHERE merchant_id = ? AND status = ?  -- khớp prefix index
            ORDER BY created_at DESC
            LIMIT ?                             -- đọc đúng 'limit' entry, dừng
            """;
        return jdbc.query(sql, orderRowMapper(), merchantId, status, limit);
    }
    // Kiểm chứng: EXPLAIN (ANALYZE, BUFFERS) phải cho Index Scan, KHÔNG có Sort.
}
~~~

### Bảng trade-off
| Thiết kế | rows examined | ORDER BY | Khi nào dùng |
| Composite đúng thứ tự chọn lọc + ORDER BY | Thấp (24) | Dùng index, không sort | Query cố định, cần ORDER BY + LIMIT |
| 2 index rời + BitmapAnd | Trung bình (bitmap AND) | Phải sort | Nhiều tổ hợp WHERE khác nhau, không cần sort |
| Index cũ (status đứng trước) | Cao (180.000) | Phải sort created_at | Tránh dùng khi status ít chọn lọc |

### Lỗi hay gặp / pitfall production
1. Đặt cột ít chọn lọc trước trong composite rồi ORDER BY cột sau: vừa quét nhiều, vừa phải sort. Luôn cân nhắc: cột lọc trước, cột ORDER BY sau cùng.
2. ORDER BY DESC vs index ASC: Postgres dùng được index ngược chiều, nhưng cẩn thận với NULLS FIRST/LAST.
3. BitmapAnd đọc heap ngẫu nhiên theo bitmap → nếu bitmap lớn (nhiều trang), I/O ngẫu nhiên chậm hơn seq scan; chỉ lợi khi bitmap nhỏ.
4. Thay đổi index trên bảng 500 triệu dòng phải dùng {{CREATE INDEX CONCURRENTLY}} để tránh lock ghi.
5. Không bỏ index cũ ngay; kiểm tra query khác còn dùng không.

### Ví dụ đời thực
Bảng order 500 triệu dòng, query trang merchant: WHERE merchant_id='M123' AND status='OPEN' ORDER BY created_at DESC LIMIT 50. Index cũ (status, merchant_id, created_at): status OPEN chiếm 1/3 bảng = 166 triệu dòng; planner Index Scan trên status rồi filter merchant, examine 180.000 entry, Buffers 6.400, p95 1,2 giây (vì phải lọc 180k rồi sort). Tạo index mới (merchant_id, status, created_at DESC) CONCURRENTLY (mất 8 phút, không lock ghi): examine 24, Buffers 48, p95 18 ms, CPU DB giảm 40%. Với một báo cáo khác WHERE status='PAID' AND merchant_id BETWEEN 'M1' AND 'M9' ORDER BY created_at, planner chọn BitmapAnd 2 index (merchant_id, status+created_at) và trả sau 240 ms, vì tổ hợp WHERE này không khớp prefix merchant_id đơn lẻ.

### Trả lời mẫu khi phỏng vấn
"Với index status, merchant_id, created_at, cột status ít chọn lọc đứng trước khiến quét nhiều entry, lại không khớp ORDER BY created_at sau merchant. Tôi đổi thứ tự thành merchant_id, status, created_at DESC để cột chọn lọc cao lọc trước, còn created_at khớp ORDER BY nên index trả sẵn thứ tự, không sort. Kết quả examine giảm 180.000 xuống 24, Buffers 6.400 xuống 48, p95 1,2 giây về 18 ms. Khi không thể một composite phục vụ mọi tổ hợp WHERE, tôi để PostgreSQL dùng BitmapAnd với 2 index rời — nó AND bitmap các index rồi đọc heap; cách này linh hoạt cho nhiều điều kiện nhưng không giữ ORDER BY, nên chỉ lợi khi không cần sort hoặc tập trả nhỏ. Tôi luôn kiểm tra bằng EXPLAIN (ANALYZE, BUFFERS) và tạo index CONCURRENTLY trên bảng lớn."

### Checklist
1. Đo {{EXPLAIN (ANALYZE, BUFFERS)}} query chậm: ghi rows examined, Buffers, có Sort không.
2. Xác định độ chọn lọc từng cột ({{count(DISTINCT col)}} / tổng dòng) để quyết định thứ tự.
3. Tạo index mới {{CREATE INDEX CONCURRENTLY}} với cột chọn lọc cao trước, cột ORDER BY sau.
4. Kiểm tra {{ORDER BY}} + {{LIMIT}} khớp tiền tố index để DB khỏi Sort.
5. Cân nhắc 2 index rời + {{BitmapAnd}} khi có nhiều tổ hợp WHERE và không cần sort.
6. So sánh rows examined / Buffers / p95 trước và sau; chỉ bỏ index cũ khi đã kiểm chứng.

> Senior tip: "Thứ tự cột trong composite index là quyết định thiết kế, không phải cosmetic. Đặt sai một cột, bạn trả giá bằng rows examined gấp 7.500 lần — hãy đọc số đo (rows, Buffers) thay vì đoán."`,

  follow: ['BitmapAnd và BitmapOr khác nhau thế nào, khi nào dùng BitmapOr?', 'Nếu ORDER BY created_at mà không có cột merchant_id trong WHERE thì index mới còn dùng được không?', 'Làm sao ước lượng selectivity của cột để quyết định thứ tự composite?'],
  tags: ['composite index', 'column order', 'selectivity', 'ORDER BY', 'LIMIT', 'BitmapAnd', 'rows examined', 'Buffers', 'PostgreSQL'],
},
{
  id: 'sql-107',
  topic: 'sql',
  level: 'senior',
  q: 'So sánh Oracle, PostgreSQL, MSSQL: sequence/identity, paging (OFFSET/FETCH vs ROWNUM), empty string = NULL, NVL/COALESCE/ISNULL, MERGE/upsert. Vì sao code chuyển DB bị sai lầm ở chỗ này?',
a: `**Tóm tắt:** Oracle dùng SEQUENCE, PostgreSQL dùng SEQUENCE/IDENTITY (GENERATED AS IDENTITY), MSSQL dùng IDENTITY; paging: Oracle 12c+ dùng OFFSET/FETCH, cũ dùng ROWNUM, PostgreSQL dùng OFFSET/FETCH, MSSQL dùng OFFSET/FETCH; empty string: Oracle coi '' = NULL, PostgreSQL/MSSQL phân biệt; NULL handling: Oracle NVL, PostgreSQL COALESCE, MSSQL ISNULL/COALESCE; upsert: Oracle MERGE, PostgreSQL INSERT ON CONFLICT, MSSQL MERGE. Chuyển DB thường sai vì giả định hành vi giống nhau.

### Sequence/Identity
Oracle: {{CREATE SEQUENCE seq}} -> {{seq.NEXTVAL}}, độc lập bảng. {{seq.CURRVAL}} lấy giá trị vừa sinh trong session (phải gọi NEXTVAL trước). PostgreSQL: {{CREATE SEQUENCE seq}} hoặc {{GENERATED AS IDENTITY}} (PG 10+), sequence độc lập. MSSQL: {{IDENTITY(1,1)}} gắn cột, không độc lập. {{lastval()}} PG, {{SCOPE_IDENTITY()}} MSSQL.
~~~sql
-- Oracle
CREATE SEQUENCE seq_order;
INSERT INTO orders (id, ...) VALUES (seq_order.NEXTVAL, ...);

-- PostgreSQL
CREATE SEQUENCE seq_order;
INSERT INTO orders (id, ...) VALUES (nextval('seq_order'), ...);
-- Hoặc GENERATED AS IDENTITY
INSERT INTO orders (...) VALUES (...); -- id tự động

-- MSSQL
CREATE TABLE orders (id BIGINT IDENTITY(1,1) PRIMARY KEY, ...);
INSERT INTO orders (...) VALUES (...);
SELECT SCOPE_IDENTITY();
~~~

### Paging
Oracle 12c+: {{OFFSET n ROWS FETCH NEXT m ROWS ONLY}}. Cũ: {{ROWNUM}} trong subquery (phức tạp, dễ sai). PostgreSQL: {{LIMIT m OFFSET n}} hoặc chuẩn {{OFFSET n ROWS FETCH NEXT m ROWS ONLY}}. MSSQL: {{OFFSET n ROWS FETCH NEXT m ROWS ONLY}} (2012+). {{OFFSET}} lớn chậm ở cả 3 (phải quét n dòng), keyset pagination tốt hơn.

### Empty string = NULL
Oracle: '' **bằng** NULL ({{LENGTH('') IS NULL}}). PostgreSQL/MSSQL: '' **khác** NULL. Hệ quả: {{WHERE col = ''}} ở Oracle được hiểu như {{col IS NULL}}, PG/MSSQL chỉ khớp chuỗi rỗng thật; {{UNIQUE}} Oracle cho nhiều '' (vì NULL), PG/MSSQL chỉ cho một ''.
~~~sql
-- Oracle: unique cho phép nhiều empty string
INSERT INTO t(col) VALUES (''); INSERT INTO t(col) VALUES (''); -- THÀNH CÔNG
-- PostgreSQL/MSSQL: lỗi duplicate key
~~~

### NULL handling
Oracle: {{NVL(expr1, expr2)}} (2 tham số). PostgreSQL: {{COALESCE}} (nhiều tham số, chuẩn SQL). MSSQL: {{ISNULL(expr1, expr2)}} (2 tham số, không chuẩn) và {{COALESCE}}. {{COALESCE}} portable nhất.
~~~sql
-- Oracle
NVL(commission, 0)
-- PostgreSQL
COALESCE(commission, 0)
-- MSSQL
ISNULL(commission, 0) -- hoặc COALESCE
~~~

### Upsert/MERGE
Oracle: {{MERGE INTO t USING ... ON (...) WHEN MATCHED THEN UPDATE ... WHEN NOT MATCHED THEN INSERT ...}}.
PostgreSQL: {{INSERT INTO t (...) VALUES (...) ON CONFLICT (pk) DO UPDATE SET ...}} (ngắn, atomic).
MSSQL: {{MERGE}} tương tự Oracle, hoặc {{UPSERT}} qua {{INSERT ... ON CONFLICT}} không hỗ trợ (dùng MERGE).
~~~sql
-- PostgreSQL (khuyên dùng)
INSERT INTO accounts (id, balance) VALUES (1, 100)
ON CONFLICT (id) DO UPDATE SET balance = accounts.balance + 100;

-- Oracle MERGE
MERGE INTO accounts a
USING (SELECT 1 AS id, 100 AS amt FROM dual) s
ON (a.id = s.id)
WHEN MATCHED THEN UPDATE SET a.balance = a.balance + s.amt
WHEN NOT MATCHED THEN INSERT (id, balance) VALUES (s.id, s.amt);

-- MSSQL MERGE
MERGE INTO accounts a
USING (VALUES (1, 100)) s(id, amt)
ON (a.id = s.id)
WHEN MATCHED THEN UPDATE SET a.balance = a.balance + s.amt
WHEN NOT MATCHED THEN INSERT (id, balance) VALUES (s.id, s.amt);
~~~

### Lỗi hay gặp khi chuyển DB
1. Code Oracle dùng {{NVL}} -> PG/MSSQL lỗi. Dùng {{COALESCE}}.
2. Code giả định empty string khác NULL -> Oracle sai logic unique/WHERE.
3. {{MERGE}} Oracle/MSSQL cần {{USING}} clause, PG dùng {{ON CONFLICT}} đơn giản hơn.
4. Sequence Oracle không reset khi truncate; PG sequence độc lập; MSSQL IDENTITY reset bằng {{TRUNCATE}} hoặc {{DBCC CHECKIDENT}}.
5. {{LAST_INSERT_ID()}} MySQL, {{SCOPE_IDENTITY()}} MSSQL, {{currval}} Oracle, {{lastval()}} PG — không portable.

### Ví dụ đời thực
Dự án chuyển từ Oracle sang PostgreSQL: code dùng {{NVL}} -> đổi {{COALESCE}}; {{ROWNUM}} paging -> {{OFFSET/FETCH}}; empty string check {{col = ''}} không còn khớp NULL -> thêm {{col IS NULL OR col = ''}}; {{MERGE}} -> {{ON CONFLICT}}; sequence migration: tạo sequence PG, set value = max(id)+1 từ Oracle. Test 2 tuần phát hiện 12 chỗ quên {{COALESCE}} gây NULL propagation.

### Trả lời mẫu khi phỏng vấn
"Tôi nhớ 5 khác biệt chính: (1) Sequence Oracle/PG độc lập, MSSQL IDENTITY gắn cột; (2) Paging Oracle 12c+ và PG/MSSQL dùng OFFSET/FETCH, Oracle cũ dùng ROWNUM; (3) Oracle '' = NULL, PG/MSSQL khác; (4) NVL Oracle, COALESCE chuẩn, ISNULL MSSQL; (5) Upsert: PG ON CONFLICT gọn, Oracle/MSSQL MERGE phức tạp. Khi chuyển DB tôi không copy-paste SQL, mà viết lại theo chuẩn của DB đích và có test integration so sánh kết quả."

> Senior tip: Đừng viết SQL "chạy được trên cả 3" — nó sẽ kém hiệu năng ở tất cả. Viết theo idiom của DB đang dùng, bọc trong repository pattern, test integration trên DB thật.`,
  follow: [
    'Oracle SEQUENCE cache size ảnh hưởng gì khi failover RAC?',
    'PostgreSQL GENERATED AS IDENTITY có reset khi TRUNCATE không?',
    'MERGE Oracle có atomic không, và race condition như thế nào?'
  ],
  tags: ['Oracle', 'PostgreSQL', 'MSSQL', 'sequence', 'identity', 'paging', 'empty string', 'NULL', 'NVL', 'COALESCE', 'MERGE', 'upsert', 'ON CONFLICT'],
},
{
  id: 'sql-108',
  topic: 'sql',
  level: 'senior',
  q: 'Nhà máy có 3 ca/ngày, 10 dây chuyền: viết query dùng window function tính sản lượng tích lũy, chênh lệch so với ca trước và ca giảm hơn 20% so với trung bình 7 ca gần nhất (kèm {{ROWS}}/{{RANGE}}, {{LAG}}, {{FIRST_VALUE}}, {{NTILE}}).',
a: `**Tóm tắt:** Window function cho phép tính toán trên cửa sổ dòng mà không GROUP BY làm mất chi tiết. Dùng {{SUM() OVER (PARTITION BY line_id, shift_date ORDER BY shift_id ROWS UNBOUNDED PRECEDING)}} cho tích lũy; {{LAG()}} so với ca trước; {{AVG() OVER (...) ROWS BETWEEN 6 PRECEDING AND CURRENT ROW}} cho trung bình 7 ca gần nhất; {{NTILE(3)}} phân chia hiệu suất 3 ca/ngày. {{ROWS}} đếm dòng vật lý, {{RANGE}} đếm theo giá trị ORDER BY (chỉ dùng cho số/ngày, không dùng cho timestamp có duplicate).

### Schema mẫu
~~~sql
CREATE TABLE production_log (
    id BIGSERIAL PRIMARY KEY,
    line_id INT NOT NULL,           -- 1..10
    shift_date DATE NOT NULL,       -- ngày sản xuất
    shift_id INT NOT NULL,          -- 1=sáng, 2=chiều, 3=đêm
    output_qty INT NOT NULL,        -- sản lượng ca
    good_qty INT NOT NULL,          -- đạt chất lượng
    created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_prod_line_date ON production_log (line_id, shift_date, shift_id);
~~~

### (1) Sản lượng tích lũy theo ca trong ngày
{{ROWS UNBOUNDED PRECEDING}} tính từ đầu partition tới dòng hiện tại.
~~~sql
SELECT
    line_id, shift_date, shift_id,
    output_qty,
    SUM(output_qty) OVER (PARTITION BY line_id, shift_date ORDER BY shift_id
        ROWS UNBOUNDED PRECEDING) AS cumulative_output,
    SUM(good_qty) OVER (PARTITION BY line_id, shift_date ORDER BY shift_id
        ROWS UNBOUNDED PRECEDING) AS cumulative_good
FROM production_log
ORDER BY line_id, shift_date, shift_id;
~~~
Kết quả: ca 1 = sản lượng ca 1; ca 2 = ca1+ca2; ca 3 = ca1+ca2+ca3.

### (2) Hiệu suất so với ca trước (delta %)
{{LAG}} lấy giá trị dòng trước trong cùng partition.
~~~sql
SELECT
    line_id, shift_date, shift_id,
    output_qty,
    LAG(output_qty) OVER (PARTITION BY line_id ORDER BY shift_date, shift_id) AS prev_shift_qty,
    CASE WHEN LAG(output_qty) OVER (PARTITION BY line_id ORDER BY shift_date, shift_id) = 0 THEN NULL
         ELSE round(100.0 * (output_qty - LAG(output_qty) OVER (PARTITION BY line_id ORDER BY shift_date, shift_id))
                          / LAG(output_qty) OVER (PARTITION BY line_id ORDER BY shift_date, shift_id), 2)
    END AS pct_change_vs_prev_shift
FROM production_log;
~~~
Tối ưu: dùng CTE tính LAG một lần.

### (3) Phát hiện ca giảm > 20% so với trung bình 7 ngày
{{AVG() OVER ... ROWS BETWEEN 6 PRECEDING AND CURRENT ROW}} cửa sổ trượt 7 ca (kể cả ca hiện tại).
~~~sql
WITH stats AS (
    SELECT
        line_id, shift_date, shift_id, output_qty,
        AVG(output_qty) OVER (PARTITION BY line_id ORDER BY shift_date, shift_id
            ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) AS avg_7_shifts
    FROM production_log
)
SELECT
    line_id, shift_date, shift_id, output_qty, avg_7_shifts,
    round(100.0 * (output_qty - avg_7_shifts) / NULLIF(avg_7_shifts, 0), 2) AS pct_vs_avg_7
FROM stats
WHERE output_qty < avg_7_shifts * 0.8  -- giảm > 20%
ORDER BY line_id, shift_date, shift_id;
~~~

### ROWS vs RANGE — quan trọng
- {{ROWS}}: đếm **số dòng vật lý**. {{ROWS BETWEEN 6 PRECEDING AND CURRENT ROW}} = 7 dòng gần nhất. An toàn cho mọi ORDER BY.
- {{RANGE}}: đếm theo **giá trị ORDER BY**. {{RANGE BETWEEN INTERVAL '6 days' PRECEDING AND CURRENT ROW}} lấy các dòng có shift_date trong 6 ngày trước. Chỉ dùng cho ORDER BY kiểu số/ngày, **không** dùng cho timestamp có duplicate (sẽ gom toàn bộ dòng cùng timestamp).
- Mặc định nếu không viết: {{RANGE UNBOUNDED PRECEDING}} (khác với ROWS!). Luôn viết tường minh {{ROWS}} cho cửa sổ trượt dòng.

### FIRST_VALUE / LAST_VALUE
{{FIRST_VALUE(output_qty) OVER (PARTITION BY line_id, shift_date ORDER BY shift_id)}} = sản lượng ca đầu tiên trong ngày.
{{LAST_VALUE}} cần {{ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING}} mới lấy đúng dòng cuối partition (mặc định frame dừng ở current row).
~~~sql
SELECT DISTINCT ON (line_id, shift_date)
    line_id, shift_date,
    FIRST_VALUE(output_qty) OVER (PARTITION BY line_id, shift_date ORDER BY shift_id) AS first_shift_qty,
    LAST_VALUE(output_qty) OVER (PARTITION BY line_id, shift_date ORDER BY shift_id
        ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING) AS last_shift_qty
FROM production_log;
~~~

### NTILE(3) — phân chia ba nhóm hiệu suất theo ngày
~~~sql
SELECT
    line_id, shift_date, shift_id, output_qty,
    NTILE(3) OVER (PARTITION BY line_id, shift_date ORDER BY output_qty DESC) AS performance_tertile
FROM production_log;
-- 1 = ca tốt nhất trong ngày, 3 = ca kém nhất trong ngày
~~~

### Lỗi hay gặp
1. Quên {{PARTITION BY}} -> tính trên toàn bảng, sai ngữ nghĩa.
2. Dùng {{RANGE}} cho timestamp có duplicate -> frame gom hết dòng cùng timestamp, kết quả nhảy.
3. {{LAST_VALUE}} không có frame đầy đủ -> trả giá trị dòng hiện tại thay vì dòng cuối.
4. {{LAG/LEAD}} truy cập ngoài partition -> trả NULL (không báo lỗi), dễ lầm tưởng dữ liệu thiếu.
5. Window function không dùng được trong WHERE -> phải bọc CTE/subquery.

### Ví dụ đời thực
Nhà máy 10 dây chuyền, 3 ca/ngày, 6 tháng dữ liệu (~54.000 bản ghi). Query báo cáo hiệu suất ca: trước đây dùng 3 CTE + self-join, chạy 4.2 giây. Chuyển sang window function (cumulative SUM, LAG, AVG 7 ca, NTILE(3)): một CTE duy nhất, chạy 180 ms. Phát hiện ca đêm dây chuyền 7 giảm 25% so với trung bình 7 ca liên tục 3 ngày -> bảo trì dự phòng thay giảm áp suất bơm, tránh downtime 4 tiếng.

### Trả lời mẫu khi phỏng vấn
"Tôi dùng window function thay vì self-join cho bài toán chuỗi thời gian trên cùng thực thể. Tích lũy: SUM(...) OVER (PARTITION BY line,date ORDER BY shift ROWS UNBOUNDED PRECEDING). So với ca trước: LAG(output) OVER (...). Trung bình 7 ca trượt: AVG(...) OVER (ROWS BETWEEN 6 PRECEDING AND CURRENT ROW). Phân chia ba nhóm: NTILE(3) PARTITION BY line,date. Luôn dùng ROWS cho cửa sổ đếm dòng, tránh RANGE với timestamp. Window function không dùng trong WHERE nên bọc CTE. Kết quả: query 180 ms thay vì 4 giây, code gọn, dễ bảo trì."

> Senior tip: Window function là "SQL nâng cao" nhưng thực tế chỉ là cách viết ngắn gọn cho self-join. Hãy thành thạo ROWS vs RANGE và frame mặc định (RANGE UNBOUNDED PRECEDING) — đó là nơi bug ẩn nhiều nhất.`,
  follow: [
    'Tại sao RANGE UNBOUNDED PRECEDING là frame mặc định, và nó gây bug gì với LAG?',
    'NTILE(3) phân chia như thế nào khi số dòng không chia hết 3?',
    'Cách tính "trung bình 7 ngày làm việc" (bỏ cuối tuần) thay vì 7 ca liên tiếp?'
  ],
  tags: ['window function', 'SUM OVER', 'LAG', 'LEAD', 'AVG OVER', 'ROWS', 'RANGE', 'FIRST_VALUE', 'LAST_VALUE', 'NTILE', 'PARTITION BY', 'frame clause'],
},
{
  id: 'sql-109',
  topic: 'sql',
  level: 'lead',
  q: 'Truy xuất nguồn gốc lot sản phẩm, một lot có thể có nhiều lot cha và nhiều lot con: bạn viết recursive CTE tìm mọi tổ tiên và hậu duệ của một lot (kể cả phát hiện cycle) thế nào, và so với Oracle CONNECT BY thì khác gì?',
a: `**Tóm tắt:** Recursive CTE (PostgreSQL/SQL Server) dùng {{WITH RECURSIVE}}: anchor (gốc) -> recursive term (lặp) -> UNION. Oracle {{CONNECT BY PRIOR}} ngắn gọn hơn nhưng ít portable. Cycle detection: PG14+ dùng mệnh đề {{CYCLE}} hoặc tự kiểm tra bằng {{ARRAY}} lưu đường đi; Oracle dùng {{NOCYCLE}} và {{CONNECT_BY_ISCYCLE}}. Đồ thị lot là DAG (có thể nhiều cha, nhiều con) -> cần CTE hai chiều (theo parent_lot_id và theo id).

### Schema lot traceability
~~~sql
CREATE TABLE lot (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,     -- mã lot nghiệp vụ
    parent_lot_id BIGINT REFERENCES lot(id), -- NULL = lot gốc (nguyên liệu nhập)
    qty NUMERIC(19,3) NOT NULL,
    unit VARCHAR(10) NOT NULL DEFAULT 'KG',
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, CONSUMED, ARCHIVED
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- một lot có thể có nhiều cha (trộn nguyên liệu) -> cần bảng trung gian
    -- nhưng ví dụ đơn giản: parent_lot_id đơn (một cha)
);
-- Mô hình thực tế nhiều-nhiều: lot_mix(lot_id, parent_lot_id, qty_contributed)
CREATE TABLE lot_mix (
    lot_id BIGINT NOT NULL REFERENCES lot(id),
    parent_lot_id BIGINT NOT NULL REFERENCES lot(id),
    qty_contributed NUMERIC(19,3) NOT NULL,
    PRIMARY KEY (lot_id, parent_lot_id)
);
~~~

### (1) Tìm tất cả tổ tiên (ancestors) của một lot — đi ngược lên gốc
~~~sql
WITH RECURSIVE ancestors AS (
    -- Anchor: lot xuất phát
    SELECT l.id, l.code, l.parent_lot_id, 1 AS level, l.code::TEXT AS path
    FROM lot l
    WHERE l.id = 12345  -- lot cần truy xuất
    
    UNION ALL
    
    -- Recursive term: tìm cha của dòng vừa tìm được
    SELECT l.id, l.code, l.parent_lot_id, a.level + 1, a.path || ' > ' || l.code
    FROM lot l
    JOIN ancestors a ON l.id = a.parent_lot_id
    WHERE a.level < 20  -- giới hạn độ sâu, phòng cycle
)
SELECT id, code, parent_lot_id, level, path
FROM ancestors
WHERE level > 1  -- bỏ qua chính lot xuất phát
ORDER BY level;
~~~
Với bảng {{lot_mix}} (nhiều cha):
~~~sql
WITH RECURSIVE ancestors AS (
    SELECT l.id, l.code, lm.parent_lot_id, 1 AS level, l.code::TEXT AS path
    FROM lot l
    JOIN lot_mix lm ON lm.lot_id = l.id
    WHERE l.id = 12345
    
    UNION ALL
    
    SELECT l.id, l.code, lm.parent_lot_id, a.level + 1, a.path || ' > ' || l.code
    FROM lot l
    JOIN lot_mix lm ON lm.lot_id = l.id
    JOIN ancestors a ON l.id = a.parent_lot_id
    WHERE a.level < 20
)
SELECT * FROM ancestors WHERE level > 1;
~~~

### (2) Tìm tất cả hậu duệ (descendants) từ một lot gốc — đi xuôi xuống
~~~sql
WITH RECURSIVE descendants AS (
    -- Anchor: lot gốc
    SELECT l.id, l.code, l.parent_lot_id, 1 AS level, l.code::TEXT AS path
    FROM lot l
    WHERE l.id = 999  -- lot gốc
    
    UNION ALL
    
    -- Recursive term: tìm con của dòng vừa tìm được
    SELECT l.id, l.code, l.parent_lot_id, d.level + 1, d.path || ' > ' || l.code
    FROM lot l
    JOIN descendants d ON l.parent_lot_id = d.id
    WHERE d.level < 20
)
SELECT id, code, parent_lot_id, level, path
FROM descendants
WHERE level > 1
ORDER BY level;
~~~
Với {{lot_mix}}: JOIN {{lot_mix lm ON lm.parent_lot_id = d.id}} thay vì {{l.parent_lot_id = d.id}}.

### Cycle detection — phòng lặp vô tận
Dữ liệu sai có thể tạo cycle: A -> B -> C -> A. Recursive CTE không có cycle detection sẽ chạy mãi (hoặc tới max recursion).

**PostgreSQL 14+**: {{CYCLE}} clause (chuẩn SQL).
~~~sql
WITH RECURSIVE ancestors AS (
    SELECT l.id, l.code, l.parent_lot_id, 1 AS level, ARRAY[l.id] AS path
    FROM lot l WHERE l.id = 12345
    
    UNION ALL
    
    SELECT l.id, l.code, l.parent_lot_id, a.level + 1, a.path || l.id
    FROM lot l
    JOIN ancestors a ON l.id = a.parent_lot_id
    WHERE NOT l.id = ANY(a.path)  -- kiểm tra cycle bằng mảng
    AND a.level < 20
)
SELECT * FROM ancestors;
~~~
**PostgreSQL 14+ CYCLE clause** (tự động):
~~~sql
WITH RECURSIVE ancestors AS (
    SELECT l.id, l.code, l.parent_lot_id, 1 AS level, ARRAY[l.id] AS path
    FROM lot l WHERE l.id = 12345
    
    UNION ALL
    
    SELECT l.id, l.code, l.parent_lot_id, a.level + 1, a.path || l.id
    FROM lot l
    JOIN ancestors a ON l.id = a.parent_lot_id
)
CYCLE id SET is_cycle USING path  -- tự dừng khi gặp id đã có trong path
SELECT * FROM ancestors WHERE NOT is_cycle;
~~~
**Oracle**: {{CONNECT BY NOCYCLE PRIOR parent_lot_id = id}} + {{CONNECT_BY_ISCYCLE}} pseudo-column.
~~~sql
SELECT id, code, parent_lot_id, LEVEL, SYS_CONNECT_BY_PATH(code, ' > ') AS path,
       CONNECT_BY_ISCYCLE AS is_cycle
FROM lot
START WITH id = 12345
CONNECT BY NOCYCLE PRIOR parent_lot_id = id;
~~~

### So sánh Recursive CTE vs CONNECT BY
| Tiêu chí | Recursive CTE (PG, SQL Server) | CONNECT BY (Oracle) |
|---|---|---|
| Chuẩn SQL | Có (SQL:1999) | Không (Oracle proprietary) |
| Cú pháp | Dài, tường minh (anchor + recursive) | Ngắn, khai báo (START WITH + CONNECT BY) |
| Cycle detection | {{CYCLE}} clause (PG14+), hoặc tự viết {{NOT IN path}} | {{NOCYCLE}} + {{CONNECT_BY_ISCYCLE}} |
| Multiple parents | Dễ (JOIN bảng trung gian) | Khó (CONNECT BY chỉ 1 cha) |
| Performance | Tương đương | Tương đương |
| Portable | Có (PG, SQL Server, MySQL 8+, DB2) | Chỉ Oracle |

**Kết luận**: Viết Recursive CTE cho code portable. Oracle 12c+ cũng hỗ trợ Recursive CTE.

### Tính tổng qty theo cây (rollup)
~~~sql
WITH RECURSIVE tree AS (
    SELECT l.id, l.code, l.parent_lot_id, l.qty, 1 AS level
    FROM lot l WHERE l.id = 999
    
    UNION ALL
    
    SELECT l.id, l.code, l.parent_lot_id, l.qty, t.level + 1
    FROM lot l JOIN tree t ON l.parent_lot_id = t.id
    WHERE t.level < 20
)
SELECT SUM(qty) AS total_qty_descendants FROM tree WHERE level > 1;
~~~

### Lỗi hay gặp
1. Quên giới hạn độ sâu ({{WHERE level < 20}}) -> truy vấn chạy mãi đến hết tài nguyên/bị hủy khi có cycle.
2. Dùng {{UNION}} thay {{UNION ALL}} -> loại trùng dòng, chậm và sai nếu có đường đi khác nhau tới cùng node.
3. Anchor không chọn đúng cột -> recursive term JOIN sai.
4. Cycle detection dùng {{NOT IN}} với subquery chậm -> dùng {{ARRAY}} hoặc {{CYCLE}} clause.
5. Recursive CTE trong VIEW: PostgreSQL cho phép (từ 9.3+), nhưng một số DB khác không hỗ trợ -> kiểm tra tài liệu DB đích.

### Ví dụ đời thực
Nhà máy thực phẩm 50.000 lot, đồ thị trộn/chia 3 cấp. Khách phàn nàn lot L-8888 có dị vật. Dùng recursive CTE tìm tổ tiên: 0.8 giây trả 12 lot nguyên liệu gốc (gồm 3 lô gà nhập ngày 12/11). Tìm hậu duệ từ 3 lô gà đó: 1.2 giây trả 84 lot thành phẩm (đã bán 67 lot). Thu hồi 67 lot trong 4 tiếng. Oracle CONNECT BY trước đây mất 3 giây và không hỗ trợ nhiều cha (lot_mix) -> phải viết PL/SQL phức tạp. Chuyển sang recursive CTE trên PostgreSQL: code ngắn 60%, hỗ trợ trộn nguyên liệu tự nhiên.

### Trả lời mẫu khi phỏng vấn
"Tôi dùng Recursive CTE {{WITH RECURSIVE}}: anchor chọn lot xuất phát, recursive term JOIN ngược (tìm cha) hoặc xuôi (tìm con) qua parent_lot_id hoặc bảng lot_mix nếu nhiều cha. Luôn có {{WHERE level < 20}} và cycle detection: PG14+ dùng {{CYCLE id SET is_cycle USING path}}, cũ hơn dùng {{ARRAY}} lưu path kiểm tra {{NOT id = ANY(path)}}. Oracle CONNECT BY ngắn hơn nhưng proprietary, không hỗ trợ nhiều cha. Với traceability lot, recursive CTE là lựa chọn chuẩn, portable, và xử lý đồ thị DAG tự nhiên."

> Senior tip: Recursive CTE thực thi breadth-first hoặc depth-first tuỳ planner. Để ổn định, hãy thêm {{ORDER BY level}} ở truy vấn ngoài. Và nhớ: anchor + recursive term phải trả VÙNG CÙNG SỐ CỘT, CÙNG KIỂU — đây là lỗi thường gặp nhất.`,
  follow: [
    'Recursive CTE thực thi breadth-first hay depth-first, và ảnh hưởng gì tới cycle detection?',
    'Cách tìm "lowest common ancestor" của hai lot trong cây traceability?',
    'Khi nào nên dùng materialized path (lưu path dạng chuỗi) thay vì recursive CTE truy vấn?'
  ],
tags: ['recursive CTE', 'WITH RECURSIVE', 'CONNECT BY', 'traceability', 'lot', 'ancestors', 'descendants', 'cycle detection', 'CYCLE clause', 'lot_mix', 'DAG'],
},
{
  id: 'sql-110',
  topic: 'sql',
  level: 'senior',
  q: 'API danh sách đơn 50 triệu dòng dùng keyset pagination với cursor base64 của {{created_at|id}}: viết query trang sau/trước thế nào, vì sao ổn định hơn OFFSET khi có INSERT song song, và xử lý nhảy tới trang 100 ra sao?',
a: `**Tóm tắt:** Keyset pagination dùng điều kiện so sánh tuple {{WHERE (created_at, id) < (:ts, :id)}} thay vì {{OFFSET}}. Next page: {{ORDER BY created_at DESC, id DESC LIMIT 21}} (lấy 21 để biết còn trang sau). Previous page: đảo chiều so sánh và {{ORDER BY}}, reverse ở app. Keyset không ổn định tuyệt đối khi có INSERT song song giữa cursor; muốn "đóng băng" thêm mốc {{anchor_ts}} hoặc dùng snapshot REPEATABLE READ. Với UI cần nhảy trang, dùng OFFSET trên view/materialized view đã cache, hoặc hybrid: keyset cho infinite scroll, OFFSET cho trang đầu/cuối với tổng số đã cache.

### Hiểu nhanh
OFFSET giống "đếm 200.000 cái bánh rồi lấy 20 cái tiếp theo" – càng sau càng mất công. Keyset giống "nhớ vị trí cái bánh cuối cùng đã lấy, lần sau bắt đầu từ ngay sau nó" – chi phí không đổi theo độ sâu. Cursor chứa đủ cột sort + tie-break PK: thiếu tie-break thì khi created_at trùng (cùng mili-giây) sẽ bỏ sót hoặc lặp dòng.

### Thuật ngữ
- **Keyset pagination / cursor-based pagination / seek method**: phân trang bằng con trỏ vị trí thay vì đếm offset.
- **Tuple comparison**: so sánh theo từ điển {{(a, b) < (x, y)}} <=> {{a < x OR (a = x AND b < y)}}.
- **Tie-breaker**: cột duy nhất (thường là PK) thêm vào ORDER BY để thứ tự thành toàn phần.
- **Anchor timestamp**: mốc thời gian cố định khi mở phiên đọc, dùng để "đóng băng" kết quả.

### Cơ chế từng bước
1. **Encode cursor**: base64 của JSON {{"ts": "...", "id": 123}}. Server ký HMAC nếu cursor nhạy cảm.
2. **Next page**: client gửi cursor trang hiện tại (dòng cuối). Server decode, chạy:
   ~~~sql
   SELECT id, created_at, total
   FROM orders
   WHERE (created_at, id) < (:cursor_ts, :cursor_id)
   ORDER BY created_at DESC, id DESC
   LIMIT 21;   -- 21 để phát hiện còn trang sau
   ~~~
   Trả 20 dòng đầu, dòng 21 dùng làm cursor trang sau. Nếu chỉ 20 dòng -> hết trang.
3. **Previous page**: client gửi cursor trang hiện tại (dòng đầu). Server decode, chạy:
   ~~~sql
   SELECT id, created_at, total
   FROM orders
   WHERE (created_at, id) > (:cursor_ts, :cursor_id)
   ORDER BY created_at ASC, id ASC
   LIMIT 21;
   ~~~
   App reverse danh sách để trả về thứ tự DESC.
4. **Index**: {{CREATE INDEX idx_orders_created_id ON orders (created_at DESC, id DESC);}}. Planner dùng Index Scan (hoặc Backward Index Scan), định vị thẳng vị trí bắt đầu, đọc 21 entry liên tiếp.

### Vì sao cursor phải đủ cột sort + tie-break PK
Nếu {{created_at}} trùng (cùng mili-giây, batch import), thiếu {{id}} trong cursor thì:
- Điều kiện {{created_at < :ts}} loại luôn cả nhóm cùng timestamp -> bỏ sót.
- Dùng {{<=}} không tie-break thì trang sau lặp lại các dòng cùng timestamp.
Vì vậy cursor **bắt buộc** chứa đúng các cột trong {{ORDER BY}} theo thứ tự, cuối cùng là khóa chính.

### Keyset vs OFFSET khi có INSERT song song
- OFFSET: dòng mới chèn trước vị trí hiện tại đẩy các dòng xuống -> trang sau bị lặp dòng đã xem; dòng bị xoá làm trang sau nhảy sót.
- Keyset: điều kiện {{(created_at, id) < cursor}} dựa trên giá trị tuyệt đối của dòng cuối. Dòng mới có created_at **lớn hơn** cursor (nằm trang trước) -> bị loại bởi điều kiện <, không ảnh hưởng trang sau. Dòng mới có created_at **nhỏ hơn** cursor (nằm trang sau) -> xuất hiện ở trang sau, thường chấp nhận được (dữ liệu mới). Dòng bị xoá ở giữa -> trang sau không bị lặp.
- **Nhược điểm**: keyset không hỗ trợ nhảy ngẫu nhiên tới trang N.

### Xử lý "nhảy tới trang 100" trong UI admin
1. **Hybrid**: infinite scroll dùng keyset; thanh trang (1, 2, 3... 100) dùng OFFSET trên **materialized view** hoặc **bảng cache** đã pre-aggregate (ví dụ {{order_page_cache(page_num, data_json)}} refresh 5 phút).
2. **Cached total + ước lượng**: cache {{COUNT(*)}} mỗi phút; trang 100 ≈ offset 100 * page_size. Chấp nhận lệch nhỏ, UI hiển thị "khoảng trang 100".
3. **Snapshot REPEATABLE READ**: mở transaction đọc, giữ snapshot, dùng OFFSET trong transaction đó. Nhược điểm: giữ snapshot lâu làm bloat, không phù hợp OLTP.
4. **Anchor timestamp**: khi user mở trang đầu, lưu {{anchor_ts = now()}}. Tất cả query sau thêm {{WHERE created_at <= :anchor_ts}}. Đảm bảo không thấy dữ liệu mới, nhưng user không thấy dữ liệu real-time.

### Code Java: encode/decode cursor
~~~java
record Cursor(Instant ts, long id) {}

static String encode(Cursor c) {
    String json = "{\"ts\":\"" + c.ts() + "\",\"id\":" + c.id() + "}";
    return Base64.getUrlEncoder().withoutPadding().encodeToString(json.getBytes(StandardCharsets.UTF_8));
}

static Cursor decode(String raw) {
    String json = new String(Base64.getUrlDecoder().decode(raw), StandardCharsets.UTF_8);
    // parse JSON, validate, verify HMAC nếu có
    return new Cursor(Instant.parse(...), ...);
}
~~~

### Trả lời mẫu khi phỏng vấn
"Tôi dùng keyset pagination thay vì OFFSET vì OFFSET phải sắp xếp và bỏ qua toàn bộ các dòng phía trước, chi phí tăng tuyến tính theo độ sâu trang. Keyset so sánh tuple trên các cột sort, index định vị thẳng vị trí, chi phí gần như không đổi. Cursor phải chứa đủ cột ORDER BY cộng tie-break PK, nếu không khi created_at trùng sẽ lặp hoặc mất dòng. Keyset ổn định hơn OFFSET khi có INSERT: dòng mới lớn hơn cursor không ảnh hưởng trang sau, dòng nhỏ hơn xuất hiện ở trang sau (chấp nhận được). Với UI admin cần nhảy trang, tôi dùng hybrid: keyset cho infinite scroll mobile, OFFSET trên materialized view cho thanh trang admin, hoặc cached total + anchor timestamp. Luôn ký HMAC cursor nếu nó ảnh hưởng bảo mật."

### Ví dụ đời thực
API danh sách đơn hàng dùng OFFSET với pageSize 20. Khi user kéo tới trang 200, response time tăng từ 80 ms lên 2,4 giây; CPU database tăng do mỗi request sắp xếp 4.000 dòng. Đổi sang keyset với cursor {{(created_at, id)}} và index {{(created_at DESC, id DESC)}}: mọi trang đều 60-90 ms bất kể độ sâu, CPU giảm 60%. Một bug: cursor cũ chỉ chứa created_at, khách có hai đơn cùng mili-giây bị mất một đơn giữa hai trang; thêm id vào cursor và tăng version cursor từ 1 lên 2, vấn đề hết. Với màn hình admin cần "trang 50/200", team tạo materialized view {{order_admin_cache}} refresh 2 phút, OFFSET trên view này chỉ 15 ms, tổng số dòng từ view cache.

> Senior tip: nếu thấy OFFSET với số trang lớn, đó là tín hiệu cần đổi thiết kế. Keyset nhanh gấp nhiều lần ở trang sâu, nhưng đổi lại không nhảy ngẫu nhiên – hãy chọn theo nhu cầu UI. Luôn thêm tie-break PK vào cursor, và encode base64 + HMAC để client không tự chế.
`,
  follow: [
    'Tại sao keyset pagination không hỗ trợ "nhảy tới trang 50" (random access) như OFFSET?',
    'Cursor encoding base64 có gì rủi ro (tampering, versioning), và cách chống lại?',
    'Nếu người dùng lọc theo nhiều điều kiện rồi sắp xếp, bạn thiết kế index và cursor ra sao để không phải sort toàn bộ?'
  ],
  tags: ['keyset pagination', 'cursor-based', 'composite sort', 'tie-break', 'concurrent insert', 'snapshot isolation', 'REPEATABLE READ']
},
{
  id: 'sql-111',
  topic: 'sql',
  level: 'senior',
  q: 'Partition bảng transaction theo tháng (range partition on created_at) trong PostgreSQL. Unique constraint trên (account_id, transaction_code) thế nào, query thiếu điều kiện partition key bị chậm ra sao, và migration từ bảng thường sang partition zero-downtime như thế nào?',
a: `**Tóm tắt:** Partition range theo tháng biến bảng khổng lồ thành nhiều bảng con; planner **partition pruning** loại partition dựa trên điều kiện hằng trên created_at. Unique index trên bảng partition **bắt buộc chứa partition key** (created_at), nên không đảm bảo unique toàn cục trên (account_id, transaction_code) – cần application-level check hoặc trigger. Query thiếu điều kiện created_at phải quét **tất cả partition**, chậm hơn bảng đơn do chi phí Append. Migration zero-downtime: tạo bảng partition, nạp dữ liệu theo lô, đổi tên trong transaction ngắn với lock_timeout.

### Hiểu nhanh
Partition giống việc chia một cuốn sổ khổng lồ thành 12 cuốn theo tháng: cần xem tháng 3 thì chỉ mở cuốn tháng 3. Planner tự "partition pruning" – bỏ qua các cuốn không liên quan – khi câu query có điều kiện trên cột partition (created_at). Nhưng unique index trên partitioned table **bắt buộc** chứa cột partition key, nên (account_id, transaction_code) không đủ; cần (account_id, transaction_code, created_at) – cho phép trùng mã nếu khác tháng. Query không lọc tháng phải mở 12 cuốn + chi phí gộp (Merge Append) -> chậm hơn bảng đơn.

### Thuật ngữ
- **Partition key**: cột dùng để phân chia dữ liệu (created_at).
- **Partition pruning**: planner loại bỏ partition chắc chắn không chứa dữ liệu thỏa điều kiện.
- **Local index**: mỗi partition có index riêng; index toàn cục không tồn tại trên bảng partition.
- **Merge Append**: node gộp kết quả từ nhiều partition đã sort sẵn.
- **DETACH / ATTACH PARTITION**: tách/gắn partition như thao tác metadata, gần như tức thì.
- **Zero-downtime migration**: chuyển đổi schema mà ứng dụng không bị ngắt kết nối.

### Unique constraint trên bảng partition
PostgreSQL yêu cầu **mọi unique index / PK phải chứa partition key**. Lý do: unique index là local cho từng partition; nếu không chứa partition key, hai partition khác nhau có thể cùng chứa giá trị trùng mà index không phát hiện.

~~~sql
-- SAI: thiếu created_at
CREATE UNIQUE INDEX uk_txn_acct_code ON transaction (account_id, transaction_code);
-- ERROR: unique constraint on partitioned table must include all partitioning columns

-- ĐÚNG: chứa partition key
CREATE UNIQUE INDEX uk_txn_acct_code_created ON transaction (account_id, transaction_code, created_at);
~~~
Hệ quả: hai giao dịch cùng account_id, cùng transaction_code nhưng **khác tháng** được coi là khác nhau (vì created_at khác). Nếu nghiệp vụ yêu cầu unique toàn cục tuyệt đối, hai giải pháp:
1. Application-level: check trùng trước khi insert (SELECT ... FOR UPDATE trên bảng điều khiển).
2. Trigger: BEFORE INSERT kiểm tra trùng trên tất cả partition (chậm, lock nhiều).
3. Không partition theo tháng, dùng bảng thường + index unique + archival job.

### Query thiếu điều kiện partition key
~~~sql
-- Có pruning: chỉ đọc partition tháng 3
SELECT * FROM transaction WHERE created_at >= '2026-03-01' AND created_at < '2026-04-01';

-- KHÔNG có pruning: quét TẤT CẢ partition, có Merge Append
SELECT * FROM transaction WHERE account_id = 42 AND status = 'PENDING';
~~~
Plan: {{Merge Append}} gộp kết quả từ 12 partition, mỗi partition Index Scan. Chi phí planning tăng (duyệt 12 partition), chi phí thực thi = tổng 12 lần Index Scan. Nếu mỗi partition 100 triệu dòng, chậm gấp 12 lần so với pruning, và chậm hơn bảng đơn do overhead Append.

Cách khắc phục:
- Luôn thêm điều kiện created_at vào query (dù là khoảng rộng như 6 tháng).
- Dùng partial index trên partition: {{CREATE INDEX ON transaction_p2026_03 (account_id) WHERE status = 'PENDING';}}.
- Nếu query thực sự cần full scan, cân nhắc không partition hoặc dùng BRIN index trên created_at.

### Migration zero-downtime từ bảng thường sang partition
1. **Tạo bảng partition mới** (không dữ liệu):
   ~~~sql
   CREATE TABLE transaction_new (
     id bigint,
     account_id bigint,
     transaction_code text,
     amount numeric,
     created_at timestamptz NOT NULL,
     ...
   ) PARTITION BY RANGE (created_at);
   ~~~
2. **Tạo partition cho các tháng hiện có** (có thể dùng pg_partman tự động):
   ~~~sql
   CREATE TABLE transaction_new_p2026_01 PARTITION OF transaction_new
     FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');
   -- ... lặp cho các tháng ...
   ~~~
3. **Nạp dữ liệu theo lô** (keyset, không OFFSET), mỗi lô một transaction:
   ~~~sql
   INSERT INTO transaction_new SELECT * FROM transaction
   WHERE id > :last_id ORDER BY id LIMIT 50000;
   ~~~
   Chạy lặp cho tới khi hết dữ liệu. Theo dõi replication lag, nghỉ 50ms giữa các lô.
4. **Sync dữ liệu mới** (CDC hoặc trigger ghi đôi, hoặc đọc WAL).
5. **Cutover** – transaction ngắn, lock_timeout:
   ~~~sql
   BEGIN;
   SET lock_timeout = '3s';
   ALTER TABLE transaction RENAME TO transaction_old;
   ALTER TABLE transaction_new RENAME TO transaction;
   COMMIT;
   ~~~
   {{lock_timeout}} giúp DDL fail nhanh thay vì chặn cả hệ thống nếu có transaction dài đang giữ lock.
6. **Dọn dẹp**: sau khi ổn định, drop transaction_old.

### Bẫy thường gặp
1. **Quên created_at trong unique index** -> migration báo lỗi lúc tạo index.
2. **Query không lọc created_at** -> chậm bất ngờ sau partition, debug lâu vì plan khác staging (staging ít partition).
3. **Tạo index CONCURRENTLY trên bảng partition** -> phải tạo trên từng partition riêng, rồi {{ALTER INDEX ... ATTACH PARTITION}}.
4. **Quá nhiều partition** (hàng nghìn) -> planning chậm, autovacuum quá tải. Giữ vài trăm partition.
5. **DEFAULT partition** chứa dòng không khớp bound nào; khi attach partition mới, Postgres quét DEFAULT partition để kiểm tra -> chậm nếu DEFAULT partition lớn. Thêm CHECK constraint khớp bound trước khi attach.

### Trả lời mẫu khi phỏng vấn
"Tôi partition range theo tháng trên created_at. Planner prune partition khi query có điều kiện trên created_at; query thiếu điều kiện này phải quét toàn bộ partition, chậm hơn bảng đơn do Merge Append. Unique index bắt buộc chứa partition key, nên (account_id, transaction_code) không đủ – phải thêm created_at, cho phép trùng mã nếu khác tháng; unique toàn cục thì cần application check. Migration zero-downtime: tạo bảng partition, nạp dữ liệu theo lô keyset, sync CDC, cutover bằng RENAME trong transaction ngắn có lock_timeout. Tôi cũng dùng pg_partman để tự tạo partition, và theo dõi số partition không vượt vài trăm."

### Ví dụ đời thực
Bảng transaction 2,4 tỷ dòng, 6,8TB. Query 7 ngày mất 48 giây; DELETE dữ liệu 90 ngày chạy 6 giờ, tạo 900GB WAL. Chuyển sang partition tháng: mỗi partition ~100 triệu dòng. Truy vấn 7 ngày chỉ đọc 1-2 partition -> 1,9 giây. Xoá dữ liệu cũ bằng {{DROP TABLE}} partition -> 200 ms, không WAL. Unique index trên (account_id, code, created_at) cho phép trùng mã giữa tháng; team thêm application-level check unique toàn cục. Migration mất 4 tiếng nạp dữ liệu (song song 4 luồng), cutover 2 giây. Sau partition, autovacuum chạy song song trên các partition, bloat giảm 95%.

> Senior tip: partition không làm query nhanh hơn – nó làm query **đọc ít dữ liệu hơn**. Nếu mọi query đều quét toàn bộ partition, bạn chỉ thêm chi phí planning và unique key bị hạn chế. Luôn đo partition pruning bằng EXPLAIN trước khi quyết định.
`,
  follow: [
    'Vì sao unique index trên bảng partition phải chứa partition key, và hệ quả nghiệp vụ là gì?',
    'DETACH PARTITION CONCURRENTLY khác DETACH PARTITION ở điểm nào, và khi nào nên dùng?',
    'Partition theo hash khác range thế nào, và phù hợp với bài toán nào?'
  ],
  tags: ['partitioning', 'range partition', 'partition pruning', 'unique constraint', 'DETACH', 'zero-downtime migration', 'pg_partman']
},
{
  id: 'sql-112',
  topic: 'sql',
  level: 'senior',
  q: 'Bảng giao dịch có account_id, amount, type IN/OUT, created_at. Viết query lấy giao dịch mới nhất mỗi tài khoản kèm số dư luỹ kế và khoảng cách đến giao dịch trước bằng ROW_NUMBER, SUM OVER, LAG; vì sao chọn frame ROWS hay RANGE khi created_at trùng?',
  a: `**Tóm tắt:** Dùng CTE với window function: {{ROW_NUMBER() OVER (PARTITION BY account_id ORDER BY created_at DESC, id DESC)}} để đánh dấu giao dịch mới nhất (rn = 1); {{SUM(delta) OVER (PARTITION BY account_id ORDER BY created_at, id ROWS UNBOUNDED PRECEDING)}} tính running balance; {{LAG(created_at) OVER (PARTITION BY account_id ORDER BY created_at, id)}} lấy timestamp giao dịch trước. Frame {{ROWS}} an toàn khi created_at trùng vì đếm theo vị trí dòng vật lý; {{RANGE}} gom peer rows (cùng timestamp) làm kết quả LAG/SUM không xác định.

### Hiểu nhanh
Hãy tưởng tượng cuốn sổ giao dịch của một tài khoản: mỗi dòng ghi tiền vào/ra và thời gian. Câu hỏi cần ba thông tin trên **mỗi dòng**: (1) đây có phải giao dịch mới nhất của tài khoản không? (2) tính tới dòng này số dư là bao nhiêu? (3) cách đây bao lâu thì có giao dịch trước đó? {{ROW_NUMBER}} giống việc ghim mác "MỚI NHẤT" lên dòng đầu khi đọc ngược từ dưới lên. {{SUM OVER}} giống việc cộng dồn từng dòng từ đầu sổ. {{LAG}} giống việc nhìn sang dòng ngay trên để lấy giờ.

### Thuật ngữ
- **Running balance / running total**: tổng cộng dồn từ đầu tới dòng hiện tại.
- **Delta**: giá trị có dấu (+amount cho IN, -amount cho OUT) để dùng SUM duy nhất.
- **Frame clause**: xác định "cửa sổ" các dòng mà hàm window được phép nhìn thấy khi tính cho dòng hiện tại.
- **ROWS**: frame tính theo số dòng vật lý (dòng 1, 2, 3...).
- **RANGE**: frame tính theo giá trị của ORDER BY (tất cả dòng cùng timestamp là peer).
- **Peer rows**: các dòng có cùng giá trị ORDER BY với dòng hiện tại.

### Cơ chế từng bước
1. **Tính delta**: IN = +amount, OUT = -amount. Vì sao: cho phép SUM một cột duy nhất thay vì CASE WHEN lồng nhau.
2. **Xếp thứ tự**: trong mỗi account_id, sắp theo {{created_at, id}}. Vì sao thêm id: tie-break khi hai giao dịch cùng timestamp, đảm bảo thứ tự toàn phần (total order).
3. **ROW_NUMBER giảm dần**: {{ORDER BY created_at DESC, id DESC}} -> dòng đầu mỗi partition là giao dịch mới nhất (rn = 1).
4. **SUM OVER với frame ROWS**: {{SUM(delta) OVER (PARTITION BY account_id ORDER BY created_at, id ROWS UNBOUNDED PRECEDING)}}. Vì sao ROWS: chỉ cộng các dòng đứng trước vật lý, không kéo theo peer rows.
5. **LAG**: {{LAG(created_at) OVER (PARTITION BY account_id ORDER BY created_at, id)}} lấy timestamp dòng ngay trước. Khoảng cách = {{created_at - prev_ts}}.
6. **Lọc ở lớp ngoài**: window function chạy sau WHERE, nên lấy rn = 1 ở CTE ngoài.

~~~text
account 42: created_at = 10:00, 10:00, 10:05
id         : 100      101      102
ROWS frame : dòng 1, 2, 3 riêng biệt
RANGE frame: dòng 1, 2 là peer (cùng 10:00) -> cùng frame

ROW_NUMBER (DESC) cho rn=1 là id=102 (10:05)
SUM ROWS    : 100->delta1, 101->delta1+delta2, 102->delta1+delta2+delta3
SUM RANGE   : 100,101 cùng frame -> cùng running sum
LAG ROWS    : id=101 prev=id=100, id=102 prev=id=101
LAG RANGE   : id=100,101 cùng peer -> LAG trả về cùng giá trị (dòng đầu partition)
~~~

### SQL mẫu
~~~sql
WITH delta AS (
    SELECT t.*,
           CASE WHEN t.type = 'IN'  THEN t.amount
                WHEN t.type = 'OUT' THEN -t.amount
           END AS delta
    FROM transaction t
),
numbered AS (
    SELECT d.*,
           ROW_NUMBER() OVER (PARTITION BY d.account_id ORDER BY d.created_at DESC, d.id DESC) AS rn_desc,
           SUM(d.delta) OVER (
               PARTITION BY d.account_id
               ORDER BY d.created_at, d.id
               ROWS UNBOUNDED PRECEDING
           ) AS running_balance,
           LAG(d.created_at) OVER (PARTITION BY d.account_id ORDER BY d.created_at, d.id) AS prev_created_at
    FROM delta d
)
SELECT n.account_id,
       n.id,
       n.type,
       n.amount,
       n.created_at,
       n.running_balance,
       n.created_at - n.prev_created_at AS gap_to_prev,
       CASE WHEN n.rn_desc = 1 THEN true ELSE false END AS is_latest
FROM numbered n
WHERE n.rn_desc = 1
ORDER BY n.account_id;
~~~

### ROWS vs RANGE – tại sao quan trọng
- {{ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW}}: frame chứa chính xác các dòng vật lý từ đầu partition đến dòng hiện tại. Dù bao nhiêu dòng cùng timestamp, mỗi dòng có frame riêng -> SUM/LAG đúng từng dòng.
- {{RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW}}: frame chứa **tất cả peer rows** (dòng cùng giá trị ORDER BY). Nếu 3 giao dịch cùng {{created_at = '10:00:00'}}, cả 3 cùng nằm trong frame của nhau -> SUM trả cùng giá trị cho 3 dòng, LAG trả cùng timestamp cho 3 dòng (timestamp của dòng đầu tiên trong peer group).
- Mặc định của PostgreSQL khi có ORDER BY mà không ghi frame là {{RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW}} => **luôn ghi rõ ROWS** khi cần tính đúng từng dòng.

### Index & hiệu năng
Index composite: {{(account_id, created_at, id)}}. Window function cần sort theo partition key + order key; index này cho phép index scan tránh sort, và frame ROWS cho phép streaming aggregate.

### Lỗi hay gặp
1. **Dùng RANGE mặc định cho running balance**. Triệu chứng: các giao dịch cùng giây có cùng running_balance, LAG trả cùng giá trị. Cách tránh: ghi rõ {{ROWS UNBOUNDED PRECEDING}}.
2. **Thiếu id trong ORDER BY**. Triệu chứng: thứ tự không ổn định giữa các lần chạy, ROW_NUMBER cho rn=1 nhảy giữa các dòng cùng timestamp. Cách tránh: luôn tie-break bằng khóa chính.
3. **Lọc rn = 1 trong CTE cùng cấp**. Triệu chứng: lỗi "window functions are not allowed in WHERE". Cách tránh: bọc CTE numbered, lọc ở SELECT ngoài.
4. **SUM chạy trước khi delta được tính**. Triệu chứng: dùng amount thay vì delta, IN/OUT bị cộng đều. Cách tránh: CTE delta trước, mới window function.

### Trả lời mẫu khi phỏng vấn
"Tôi dùng một CTE delta để đổi dấu IN/OUT, sau đó một CTE numbered chạy ba window function cùng lúc: ROW_NUMBER sắp giảm dần để lấy giao dịch mới nhất, SUM OVER với frame ROWS UNBOUNDED PRECEDING tính running balance từ đầu, LAG lấy timestamp giao dịch trước. Frame ROWS là bắt buộc vì created_at có thể trùng (batch import, đồng hồ hệ thống); RANGE sẽ gom peer rows làm SUM/LAG sai. Index (account_id, created_at, id) giúp tránh sort. Kết quả lọc rn = 1 ở lớp ngoài trả đúng giao dịch mới nhất kèm running balance và khoảng cách đến giao dịch trước."

### Ví dụ đời thực
Triệu chứng: hệ thống ngân hàng số (PostgreSQL 15, bảng {{transaction}} 120 triệu dòng) có widget "giao dịch gần nhất + số dư hiện tại" cho từng tài khoản. Query cũ dùng subquery correlated để lấy giao dịch mới nhất, rồi SUM OVER riêng cho running balance. Dưới tải cao, query chạy 2-3 giây do sort lặp. Điều tra {{EXPLAIN (ANALYZE, BUFFERS)}} thấy hai window function riêng chạy sort riêng, cộng 2 lần đọc 120 triệu dòng. Gộp ba window function vào một CTE numbered dùng chung {{PARTITION BY account_id ORDER BY created_at, id}}: chỉ sort một lần, Index Scan trên {{(account_id, created_at, id)}}, query còn 45 ms. Cụ thể, phát hiện một tài khoản có 3 giao dịch cùng timestamp (import batch) bị query cũ tính running balance sai (SUM RANGE mặc định gom 3 dòng), sửa sang ROWS thì đúng.

> Senior tip: khi có nhiều window function trên cùng partition + order, **gộp vào một CTE** để sort chia sẻ. Luôn ghi {{ROWS}} cho running total và LAG/LEAD, đừng tin vào mặc định RANGE. Index bắt đầu bằng partition key (account_id) rồi order key (created_at, id) để tránh sort.
`,
  follow: [
    'Tại sao SUM OVER với frame ROWS cho phép streaming aggregate, còn RANGE thì không?',
    'Nếu cần lấy 3 giao dịch mới nhất thay vì 1, sửa query thế nào?',
    'LAG và FIRST_VALUE khác nhau thế nào khi frame là ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING?'
  ],
  tags: ['window function', 'ROW_NUMBER', 'SUM OVER', 'LAG', 'running balance', 'ROWS vs RANGE', 'frame clause']
},
{
  id: 'sql-119',
  topic: 'sql',
  level: 'senior',
  q: 'Bạn cần báo cáo "giao dịch mới nhất của mỗi tài khoản" và "số dư luỹ kế theo thời gian" trong cùng một truy vấn. Dùng window function nào, và vì sao không dùng GROUP BY hay subquery?',
  a: `**Tóm tắt:** Dùng ROW_NUMBER() OVER (PARTITION BY account_id ORDER BY created_at DESC) để lấy giao dịch mới nhất mỗi tài khoản, và SUM(amount) OVER (PARTITION BY account_id ORDER BY created_at) để tính số dư luỹ kế. Window function giữ nguyên từng dòng gốc, aggregate theo cửa sổ; GROUP BY gộp dòng làm mất chi tiết.

### 1. ROW_NUMBER lấy giao dịch mới nhất mỗi tài khoản

~~~sql
WITH ranked AS (
  SELECT t.*,
    ROW_NUMBER() OVER (PARTITION BY account_id ORDER BY created_at DESC, id DESC) AS rn
  FROM transactions t
  WHERE created_at >= '2026-01-01'
)
SELECT * FROM ranked WHERE rn = 1;
~~~

Giải thích: PARTITION BY account_id chia các dòng thành nhóm theo tài khoản; ORDER BY created_at DESC sắp xếp trong nhóm; ROW_NUMBER gán số 1 cho dòng mới nhất. Tie-break bằng id DESC để deterministic. Vì giữ nguyên dòng gốc, có thể lấy toàn bộ cột.

So sánh với GROUP BY: GROUP BY chỉ trả một dòng tổng hợp mỗi nhóm, không thể lấy "dòng mới nhất" mà không dùng aggregate trick. Subquery correlated (SELECT ... WHERE created_at = (SELECT MAX...)) chậm và dễ sai khi có nhiều dòng cùng timestamp.

### 2. SUM OVER số dư luỹ kế

~~~sql
SELECT account_id, created_at, amount,
  SUM(amount) OVER (PARTITION BY account_id ORDER BY created_at
                    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_balance
FROM transactions
ORDER BY account_id, created_at;
~~~

ROWS vs RANGE: ROWS đếm theo số dòng vật lý; RANGE đếm theo giá trị ORDER BY. Với timestamp trùng, RANGE gộp tất cả dòng cùng timestamp vào cùng cửa sổ -> running balance sai. Luôn dùng ROWS để deterministic.

### 3. Performance và index

Index (account_id, created_at) giúp Sort node nhanh; planner có thể dùng WindowAgg. Trên 50 triệu dòng, partition theo tháng để prune. Materialize: window function cần sort toàn bộ partition -> memory work_mem; tăng work_mem hoặc dùng disk.

### Ví dụ đời thực

Báo cáo số dư tài khoản ví điện tử 50 triệu giao dịch. Query ROW_NUMBER + SUM OVER trên bảng đơn 18 giây. Thêm index (account_id, created_at), partition theo tháng, work_mem 256MB -> 2.1 giây. Pitfall: dev dùng RANGE thay ROWS -> số dư luỹ kế sai khi nhiều giao dịch cùng giây; sửa ROWS -> đúng.

### Trả lời mẫu khi phỏng vấn

"Tôi dùng ROW_NUMBER OVER PARTITION BY account_id ORDER BY created_at DESC để lấy giao dịch mới nhất, và SUM(amount) OVER PARTITION BY account_id ORDER BY created_at ROWS UNBOUNDED PRECEDING để số dư luỹ kế. Window function giữ dòng gốc, aggregate theo cửa sổ; GROUP BY gộp mất chi tiết. Luôn dùng ROWS thay RANGE để tránh gộp timestamp trùng. Cần index (account_id, created_at) và partition để prune; tăng work_mem cho sort."

  
> Senior tip: trên bảng 50M dòng, ROW_NUMBER + SUM OVER sort toàn partition → tăng work_mem lên 256MB-1GB và partition theo tháng; tôi từng giảm 18s → 2.1s chỉ bằng index (account_id, created_at) + partition. Luôn dùng ROWS thay RANGE khi có timestamp trùng, vì RANGE gộp cùng giá trị ORDER BY làm sai số dư.`,

  follow: [
    'LATERAL JOIN vs ROW_NUMBER: khi nào cái nào nhanh hơn, và tại sao?',
    'RANGE vs ROWS trong window frame: ví dụ timestamp trùng cho kết quả khác nhau như thế nào?',
    'Tối ưu window function trên 100 triệu dòng: partition, index, work_mem, materialize?'
  ],
  tags: ['window function', 'ROW_NUMBER', 'SUM OVER', 'running balance', 'ROWS vs RANGE', 'PostgreSQL', 'reporting']
},
{
  id: 'sql-120',
  topic: 'sql',
  level: 'senior',
  q: 'Phân trang danh sách giao dịch 50 triệu dòng: so sánh OFFSET/LIMIT và keyset pagination (seek method) về hiệu năng và correctness, khi nào chọn cái nào?',
  a: `**Tóm tắt:** OFFSET/LIMIT đơn giản nhưng O(offset) — trang 1000 cost như quét 1000 trang. Keyset pagination dùng WHERE (created_at, id) > (last_created_at, last_id) ORDER BY ... LIMIT n, O(log n) với index, nhưng không nhảy trang tuỳ ý. Chọn keyset cho feed vô hạn; OFFSET cho UI có số trang nhỏ.

### 1. OFFSET/LIMIT và vấn đề performance

~~~sql
SELECT * FROM transactions ORDER BY created_at DESC, id DESC
LIMIT 20 OFFSET 19980;  -- trang 1000
~~~

Planner phải scan và sort 20000 dòng rồi bỏ 19980. Cost tăng tuyến tính với offset. Trên 50 triệu dòng, trang 1000 ~ 3-5 giây. Ngoài ra nếu dữ liệu thay đổi giữa các trang, OFFSET bị skip/duplicate (phantom rows).

### 2. Keyset pagination (seek method)

~~~sql
-- Trang đầu
SELECT * FROM transactions ORDER BY created_at DESC, id DESC LIMIT 20;

-- Trang tiếp: dùng giá trị cuối trang trước
SELECT * FROM transactions
WHERE (created_at, id) < (:last_created_at, :last_id)
ORDER BY created_at DESC, id DESC
LIMIT 20;
~~~

Index (created_at DESC, id DESC) -> Index Only Scan, O(log n + 20). Không phụ thuộc số trang. Deterministic: tie-break bằng id duy nhất.

### 3. So sánh

| Tiêu chí | OFFSET/LIMIT | Keyset |
|---|---|---|
| Cost | O(offset + limit) | O(log n + limit) |
| Nhảy trang tuỳ ý | Có | Không (chỉ next/prev) |
| Tổng số trang / count | Dễ | Cần COUNT riêng (cost cao) |
| Ổn định khi insert/delete | Skip/duplicate | Ổn định (nếu key monotonic) |
| Index cần | (ORDER BY cols) | (ORDER BY cols) |

### 4. Khi nào dùng cái nào

- Feed vô hạn, scroll vô tận, API mobile -> keyset.
- Admin UI có số trang nhỏ (< 100) và cần count -> OFFSET chấp nhận được.
- Nếu cần cả hai: hybrid — keyset cho navigation, COUNT(*) OVER() trong cùng query trả tổng (vẫn cost count).

### Ví dụ đời thực

API lịch sử giao dịch ví điện tử. OFFSET trang 500 (10k rows) 4.2 giây, timeout. Chuyển keyset: WHERE (created_at,id) < ... -> 12 ms mọi trang. Mobile app scroll mượt. Pitfall: dev lưu last_id nhưng không lưu last_created_at -> skip dòng cùng timestamp; sửa composite key.

### Trả lời mẫu khi phỏng vấn

"OFFSET cost tuyến tính với offset, trang sâu chậm và không ổn định khi dữ liệu thay đổi. Keyset dùng WHERE (created_at, id) < (last values) với index composite -> O(log n), ổn định, nhưng không nhảy trang tuỳ ý và không cho tổng số trang. Chọn keyset cho feed lớn; OFFSET cho UI nhỏ cần count. Luôn tie-break bằng PK duy nhất."

  
> Senior tip: OFFSET > 100k trên bảng 50M → planner vẫn phải scan+sort toàn bộ trước khi offset; keyset pagination với index (created_at, id) cho p99 < 50ms. Nếu product bắt buộc nhảy trang, cache tổng số trang và chỉ cho phép nhảy trong 10 trang đầu.`,

  follow: [
    'Cursor-based pagination trong GraphQL/REST: thiết kế cursor opaque và xử lý sort tuỳ chọn thế nào?',
    'COUNT(*) trên 50 triệu dòng cost bao nhiêu và cách cache/estimate count?',
    'Keyset với ORDER BY tuỳ chọn (amount, status): index nào cần và trade-off?'
  ],
  tags: ['pagination', 'keyset', 'offset', 'seek method', 'cursor', 'PostgreSQL', 'performance']
},
{
  id: 'sql-121',
  topic: 'sql',
  level: 'lead',
  q: 'Thiết kế partition theo tháng cho bảng transactions 2 tỷ dòng: lợi ích quản lý, cạm bẫy unique key và query thiếu điều kiện partition, cùng migration zero-downtime.',
  a: `**Tóm tắt:** Partition RANGE theo created_at giúp archive zero-downtime, vacuum/index nhẹ, retention tức thì. Cạm bẫy: unique index bắt buộc chứa partition key -> unique chỉ trong tháng; query thiếu created_at bị Merge Append quét hết partition. Migration: tạo bảng partition, backfill lô, swap rename.

### 1. Lợi ích quản lý

~~~sql
CREATE TABLE transactions (id bigserial, account_id bigint, amount numeric, created_at timestamptz, PRIMARY KEY (id, created_at))
PARTITION BY RANGE (created_at);
~~~

- Archive: DETACH PARTITION CONCURRENTLY tách partition cũ ra bảng, không khóa đọc/ghi.
- Vacuum/index: partition active nhỏ, nhanh; partition cũ read-only không vacuum.
- Retention: DROP partition metadata-only tức thì.

### 2. Unique constraint

Mọi unique index phải chứa partition key. UNIQUE (account_id, ref_code) -> lỗi; phải UNIQUE (account_id, ref_code, created_at) -> unique chỉ trong tháng. Unique toàn cục cần app check hoặc trigger.

### 3. Query thiếu điều kiện partition

Thiếu created_at -> Merge Append quét mọi partition. Giải pháp: tạo index trên từng partition (local index) để mỗi partition tự dùng index riêng khi quét; PostgreSQL KHÔNG hỗ trợ global index (index dùng chung xuyên nhiều partition) trên bảng partition, nên muốn tra cứu nhanh cả khi thiếu created_at thì phải dựa vào local index từng partition hoặc bảng tra cứu riêng. PK phải chứa partition key.

### 4. Migration zero-downtime

Tạo bảng partition, backfill theo lô keyset, trigger sync, swap rename, drop bảng cũ. DETACH CONCURRENTLY dùng khi tách partition đã partition, không dùng khi migrate từ bảng đơn.

### Pitfall

FK chặn DETACH CONCURRENTLY; ép kiểu created_at phá pruning; PK phải chứa partition key; >100 partition làm planner chậm.

### Ví dụ đời thực

Ví điện tử 2 tỷ giao dịch. Query account_id thiếu created_at 12 giây Merge Append 24 partition. Index local -> 180 ms. Dev viết WHERE created_at::date = CURRENT_DATE -> quét 24 partition, CPU 100%. Sửa range literal -> 40 ms.

### Trả lời mẫu khi phỏng vấn

"Partition theo tháng trên created_at. Lợi ích: archive zero-downtime, vacuum/index nhẹ, retention tức thì. Cạm bẫy: unique index bắt buộc chứa partition key -> unique chỉ trong tháng; unique toàn cục cần app check. Query thiếu created_at bị Merge Append -> dựa vào local index từng partition (PostgreSQL không có global index). Migration: tạo bảng partition, backfill lô, swap rename. Pitfall: FK chặn CONCURRENTLY, ép kiểu phá pruning, PK chứa partition key."

  
> Senior tip: partition theo tháng cho 2 tỷ dòng: đặt default partition để catch data sai thời gian, và schedule job tạo partition trước 1 ngày; tôi từng miss partition tháng mới → insert fail lúc 00:00. Unique constraint phải gồm cột partition key.`,

  follow: [
    'DETACH PARTITION CONCURRENTLY với foreign key: quy trình an toàn?',
    'Global index vs index local: trade-off ghi/đọc?',
    'pg_partman tự tạo partition: rủi ro và giám sát?'
  ],
  tags: ['partitioning', 'monthly partition', 'DETACH PARTITION CONCURRENTLY', 'unique index', 'Merge Append', 'partition pruning', 'migration']
},
{
  id: 'sql-122',
  topic: 'sql',
  level: 'senior',
  q: 'Báo cáo doanh thu: so sánh tháng này/trước/năm ngoái (% thay đổi), top 10% khách (NTILE), running total theo ngày (SUM OVER RANGE INTERVAL). Giải thích frame RANGE vs ROWS khi ORDER BY DATE, và tại sao LAG/LEAD an toàn hơn subquery tương quan.',
a: `**Tóm tắt:** Một truy vấn có thể dùng LAG/LEAD cho so sánh chu kỳ, NTILE(10) cho phân vị, SUM OVER với frame RANGE INTERVAL '1 day' PRECEDING cho running total theo ngày, và FIRST_VALUE/LAST_VALUE cho min/max trong cửa sổ. Frame clause RANGE với ORDER BY DATE tính theo giá trị (gộp cùng ngày), ROWS tính theo vị trí dòng. LAG/LEAD an toàn hơn subquery vì optimizer có thể push predicate và dùng index, còn subquery thường bị thực thi lại cho mỗi dòng.

### 1. LAG/LEAD so sánh chu kỳ

~~~sql
WITH daily_revenue AS (
  SELECT date_trunc('day', created_at)::date AS day,
         SUM(amount) AS revenue
  FROM transactions
  WHERE status = 'COMPLETED'
    AND created_at >= (SELECT max(created_at) FROM transactions) - interval '14 months'
  GROUP BY 1
),
with_lag AS (
  SELECT day,
         revenue,
         LAG(revenue, 1) OVER (ORDER BY day) AS prev_day,
         LAG(revenue, 365) OVER (ORDER BY day) AS prev_year_same_day
  FROM daily_revenue
)
SELECT day,
       revenue,
       prev_day,
       prev_year_same_day,
       CASE WHEN prev_day > 0
            THEN round(100.0 * (revenue - prev_day) / prev_day, 2)
       END AS mom_pct,
       CASE WHEN prev_year_same_day > 0
            THEN round(100.0 * (revenue - prev_year_same_day) / prev_year_same_day, 2)
       END AS yoy_pct
FROM with_lag
ORDER BY day DESC;
~~~

LAG(revenue, n) lấy giá trị n dòng trước theo ORDER BY day. Với dữ liệu ngày (daily), MoM so sánh ngày hôm qua (LAG 1); YoY so sánh cùng ngày năm trước (LAG 365/366). Để chính xác hơn cho báo cáo tháng, nên aggregate lên tháng rồi dùng LAG 1/12. Dùng CTE tính doanh thu ngày, window function trên CTE — chỉ quét bảng transactions một lần. Subquery tương quan (SELECT SUM... WHERE day = d - interval '1 month') sẽ chạy lại cho mỗi ngày, chậm gấp hàng chục lần.

### 2. NTILE(10) — top 10% khách

~~~sql
WITH customer_revenue AS (
  SELECT customer_id, SUM(amount) AS total_revenue
  FROM transactions
  WHERE status = 'COMPLETED'
    AND created_at >= CURRENT_DATE - interval '12 months'
  GROUP BY customer_id
),
with_decile AS (
  SELECT customer_id, total_revenue,
         NTILE(10) OVER (ORDER BY total_revenue DESC) AS decile
  FROM customer_revenue
)
SELECT customer_id, total_revenue, decile
FROM with_decile
WHERE decile = 1;  -- top 10%
~~~

NTILE(10) chia kết quả thành 10 bucket bằng nhau (hoặc xấp xỉ). Bucket 1 là top 10% (do ORDER BY DESC). Lưu ý: NTILE phải dùng trong subquery hoặc CTE vì không thể dùng trực tiếp trong WHERE — PostgreSQL không cho phép window function ở WHERE.

### 3. SUM OVER frame RANGE INTERVAL cho running total theo ngày

~~~sql
SELECT day,
       revenue,
       SUM(revenue) OVER (
         ORDER BY day
         RANGE BETWEEN INTERVAL '30 days' PRECEDING AND CURRENT ROW
       ) AS rolling_30d
FROM daily_revenue;
~~~

Với ORDER BY day (kiểu DATE), **RANGE INTERVAL '30 days' PRECEDING** bao gồm tất cả dòng có day >= current_day - 30 days. Khác với ROWS 30 PRECEDING (chính xác 30 dòng vật lý), RANGE dùng giá trị ORDER BY nên tự động xử lý ngày thiếu (weekend/nghỉ lễ không có giao dịch). Nếu dùng ROWS, rolling 30 ngày sẽ sai khi có ngày không có dữ liệu.

### 4. FIRST_VALUE/LAST_VALUE với frame

~~~sql
SELECT day,
       revenue,
       FIRST_VALUE(revenue) OVER (ORDER BY day
                                  ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS first_so_far,
       LAST_VALUE(revenue) OVER (ORDER BY day
                                 ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING) AS last_overall
FROM daily_revenue;
~~~

FIRST_VALUE/LAST_VALUE mặc định frame là RANGE UNBOUNDED PRECEDING AND CURRENT ROW. Để LAST_VALUE lấy giá trị cuối cùng của toàn partition, phải mở rộng frame thành UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING.

### 5. Performance và index

- CTE daily_revenue: index (status, created_at) cho GROUP BY.
- Window function cần Sort theo ORDER BY; tăng work_mem (ví dụ 256MB) để tránh spill disk.
- Partition bảng transactions theo tháng giúp CTE prune partition.
- Tránh SELECT * trong CTE; chỉ chọn cột cần thiết cho window function.

### Lỗi hay gặp

- **Dùng ROWS cho running total theo ngày**: ngày thiếu làm sai kết quả; phải dùng RANGE INTERVAL.
- **LAST_VALUE không mở rộng frame**: trả giá trị dòng hiện tại thay vì cuối partition.
- **NTILE trong WHERE**: báo lỗi "window functions are not allowed in WHERE"; phải wrap CTE.
- **LAG trên partition không có ORDER BY deterministic**: thêm tie-break (id) khi created_at trùng.
- **Subquery tương quan thay vì LAG**: chậm gấp 50-100 lần trên bảng lớn.
- **LAG 12 trên dữ liệu ngày cho YoY**: sai — 12 dòng trước là 12 ngày trước, không phải cùng tháng năm ngoái. Cần LAG 365/366 hoặc aggregate lên tháng trước.

### Ví dụ đời thực

Báo cáo executive dashboard: doanh thu ngày, MoM/YoY, rolling 30 ngày, top 10% khách. Bảng transactions 500 triệu dòng, partition by month. Query cũ dùng 12 subquery tương quan: 45 giây. Viết lại dùng LAG/LEAD, NTILE, SUM OVER RANGE INTERVAL: 1.8 giây (prune 12 partition, work_mem 512MB, index-only scan trên CTE). Pitfall: dev dùng ROWS 30 PRECEDING cho rolling 30d -> sai vào cuối tuần vì thiếu ngày; sửa RANGE INTERVAL '30 days' -> đúng. Pitfall 2: dev dùng LAG 12 trên daily_revenue cho YoY -> kết quả so sánh 12 ngày trước; sửa aggregate lên monthly_revenue rồi LAG 1/12.

### Trả lời mẫu khi phỏng vấn

"Tôi dùng LAG/LEAD cho so sánh chu kỳ (MoM, YoY) vì nó cho optimizer đẩy predicate và dùng index, chỉ quét dữ liệu một lần thay vì chạy subquery cho mỗi dòng. NTILE(10) cho top 10% khách, SUM OVER với RANGE INTERVAL '30 days' PRECEDING cho rolling 30 ngày — RANGE dùng giá trị ORDER BY nên xử lý tự động ngày thiếu, khác ROWS đếm dòng vật lý. FIRST_VALUE/LAST_VALUE cần mở rộng frame UNBOUNDED FOLLOWING để lấy giá trị cuối partition. Tôi luôn để window function trên CTE đã aggregate, có index phù, partition prune, và tăng work_mem cho sort. Không bao giờ dùng subquery tương quan cho so sánh chu kỳ trên bảng lớn. Lưu ý: với dữ liệu ngày, YoY cần LAG 365/366 hoặc aggregate lên tháng trước khi dùng LAG 12."

> Senior tip: Frame clause là nơi dễ sai nhất. RANGE INTERVAL chỉ hoạt động với ORDER BY kiểu timestamp/date/numeric; với integer/id thì dùng ROWS. Luôn test case "ngày không có dữ liệu" cho rolling total. Với YoY trên daily data, hãy aggregate lên month trước — LAG 365 không xử lý được năm nhuận và DST.
`,
  follow: [
    'LAG(revenue, 1) OVER (ORDER BY day) khi day có gap (weekend) trả giá trị ngày nào?',
    'NTILE(10) khi số dòng không chia hết 10 phân bổ bucket như thế nào?',
    'SUM OVER RANGE INTERVAL có dùng được index không, và khi nào planner chọn WindowAgg vs Subquery Scan?'
  ],
  tags: ['window function', 'LAG', 'LEAD', 'NTILE', 'SUM OVER', 'RANGE INTERVAL', 'FIRST_VALUE', 'LAST_VALUE', 'frame clause', 'rolling total', 'percentile']
},
{
  id: 'sql-123',
  topic: 'sql',
  level: 'senior',
  q: 'API lịch sử giao dịch 50 triệu dòng, sắp xếp tuỳ chọn (created_at, amount, status) và lọc theo ngày/trạng thái: thiết kế keyset pagination thế nào (cursor encode cột nào, index composite, NULL trong ORDER BY, khi nào cần hybrid + ước lượng COUNT)?',
a: `**Tóm tắt:** Cursor phải encode đủ cột ORDER BY theo thứ tự + khóa chính (tie-break), ví dụ base64(JSON({sort: 'amount_desc', created_at: '...', amount: 12300, status: 'DONE', id: 456})). Index composite phải khớp từng sort order: (amount DESC, created_at DESC, id DESC), (status, created_at DESC, id DESC), v.v. NULL trong ORDER BY: dùng NULLS LAST/FIRST tường minh và cursor encode giá trị sentinel. Hybrid: keyset cho navigation, COUNT(*) OVER() hoặc pg_class.reltuples estimate cho total pages.

### 1. Cursor opaque encode toàn bộ sort key

Không hard-code cursor cho một sort order. Cursor là object chứa: sort_key (enum), các cột ORDER BY, và PK.

~~~java
record Cursor(String sort, OffsetDateTime createdAt, Long amount, String status, Long id) {}

String encode(Cursor c) {
    return Base64.getUrlEncoder().withoutPadding()
        .encodeToString(new ObjectMapper().writeValueAsBytes(c));
}

Cursor decode(String cursor) {
    return new ObjectMapper().readValue(Base64.getUrlDecoder().decode(cursor), Cursor.class);
}
~~~

Client chỉ thấy chuỗi base64 opaque; server decode, đọc sort, xây WHERE động.

### 2. Xây WHERE clause động cho keyset

Với sort = 'amount_desc' (ORDER BY amount DESC, created_at DESC, id DESC):

~~~sql
WHERE (amount, created_at, id) < (:amount, :created_at, :id)
  AND created_at >= :from_date          -- filter thêm
  AND status = :status                  -- filter thêm
ORDER BY amount DESC, created_at DESC, id DESC
LIMIT 51
~~~

Row constructor comparison (amount, created_at, id) < (...) so sánh từ trái sang phải: amount < val, hoặc = và created_at < val, hoặc = = và id < val. Đúng ngữ nghĩa "sau cursor" cho sort DESC.

Với sort = 'created_at_desc' (ORDER BY created_at DESC, id DESC):

~~~sql
WHERE (created_at, id) < (:created_at, :id)
  AND amount BETWEEN :min_amt AND :max_amt
ORDER BY created_at DESC, id DESC
LIMIT 51
~~~

### 3. Index composite cho từng sort order

Mỗi sort order cần index composite khớp thứ tự cột ORDER BY:

~~~sql
-- sort: created_at_desc (mặc định)
CREATE INDEX CONCURRENTLY idx_txn_created_id ON transactions (created_at DESC, id DESC);

-- sort: amount_desc
CREATE INDEX CONCURRENTLY idx_txn_amt_created_id ON transactions (amount DESC, created_at DESC, id DESC);

-- sort: status_created
CREATE INDEX CONCURRENTLY idx_txn_status_created_id ON transactions (status, created_at DESC, id DESC);

-- Partial index cho filter phổ biến
CREATE INDEX CONCURRENTLY idx_txn_completed_created_id
  ON transactions (created_at DESC, id DESC)
  WHERE status = 'COMPLETED';
~~~

Planner dùng index khớp ORDER BY để Index Scan dừng sớm sau LIMIT. Không có index khớp -> Seq Scan + Sort, chậm.

### 4. Xử lý NULL trong ORDER BY

PostgreSQL mặc định NULLS FIRST cho ASC, NULLS LAST cho DESC. Nếu amount có thể NULL:

~~~sql
ORDER BY amount DESC NULLS LAST, created_at DESC, id DESC
~~~

Cursor encode: NULL dùng sentinel (ví dụ amount = -1 cho NULLS LAST khi DESC, hoặc LONG_MAX cho NULLS FIRST). Query WHERE dùng COALESCE khớp logic sentinel:

~~~sql
WHERE (COALESCE(amount, -1), created_at, id) < (COALESCE(:amount, -1), :created_at, :id)
~~~

Khuyên dùng NOT NULL cho cột sort nếu có thể; nếu không, xử lý tường minh.

### 5. Hybrid approach: keyset + total count estimate

UI cần "trang 1 của 500" nhưng COUNT(*) trên 50 triệu dòng mất 2-5 giây. Hai cách:

1. **COUNT(*) OVER() trong cùng query** (PostgreSQL 8.4+):

~~~sql
SELECT *, COUNT(*) OVER() AS total_count
FROM transactions
WHERE ...
ORDER BY amount DESC, created_at DESC, id DESC
LIMIT 51;
~~~

Cost: window function Count thêm một pass quét tất cả dòng khớp WHERE (không chỉ 51 dòng), nhưng tránh query riêng. Phù hợp khi filter đủ chọn lọc (ít dòng kết quả).

2. **Estimate từ pg_class.reltuples** (nhanh, xấp xỉ):

~~~sql
SELECT reltuples::bigint FROM pg_class WHERE relname = 'transactions';
~~~

Kết hợp với filter selectivity ước lượng (ví dụ status='COMPLETED' 80%) -> estimate total pages. Dùng cho UI hiển thị "khoảng 1.200 trang", không cần chính xác.

### 6. Backward pagination (trang trước)

Dùng dấu > và ORDER BY ngược, rồi reverse ở application:

~~~sql
WHERE (amount, created_at, id) > (:amount, :created_at, :id)
ORDER BY amount ASC, created_at ASC, id ASC
LIMIT 51;
~~~

### Lỗi hay gặp

- **Thiếu tie-break PK trong cursor**: amount trùng -> skip/duplicate dòng.
- **Cursor không chứa sort key**: client đổi sort, server dùng cursor cũ -> sai logic WHERE.
- **Index không khớp ORDER BY**: Seq Scan + Sort, p95 tăng 100x ở trang sâu.
- **NULL sentinel không khớp logic WHERE**: dòng NULL bị mất hoặc lặp.
- **Filter thêm không có index hỗ trợ**: index (amount, created_at, id) không giúp filter status -> Bitmap Heap Scan chậm.

### Ví dụ đời thực

API mobile ví điện tử: 50 triệu giao dịch, 3 sort order, filter ngày/trạng thái. Cursor JSON base64 chứa {sort, created_at, amount, status, id}. 3 index composite + 1 partial index cho status=COMPLETED. Keyset: mọi trang 8-15 ms (vs OFFSET trang 500: 12 giây). COUNT(*) OVER() thêm 200ms khi filter chọn lọc; estimate pg_class cho UI hiển thị trang. Backward pagination dùng > + ASC + reverse. Pitfall: dev quên tie-break id -> amount trùng 1.000 dòng gây duplicate; sửa thêm id vào cursor và index.

### Trả lời mẫu khi phỏng vấn

"Tôi thiết kế cursor opaque encode đầy đủ: sort enum, các cột ORDER BY, và PK tie-break. Index composite phải khớp từng sort order (amount DESC, created_at DESC, id DESC), dùng partial index cho filter phổ biến. NULL trong ORDER BY dùng NULLS LAST tường minh và sentinel trong cursor. Hybrid: keyset cho navigation, COUNT(*) OVER() hoặc pg_class.reltuples estimate cho total pages. Backward pagination dùng dấu ngược và reverse ở app. Luôn tie-break bằng PK duy nhất, và kiểm tra EXPLAIN để xác nhận Index Scan dừng sớm sau LIMIT."

> Senior tip: Cursor opaque cho phép đổi sort/order bằng cách deploy server mới mà không break client cũ. Nếu UI bắt buộc số trang chính xác trên dữ liệu lớn, hãy cân nhắc materialized view refresh hàng giờ thay vì COUNT(*) real-time.
`,
  follow: [
    'Cursor opaque base64 có rủi ro tamper gì, và bạn ký chữ ký HMAC như thế nào?',
    'Khi sort order thêm cột mới (ví dụ fee), index composite cũ còn dùng được không?',
    'Bitmap Heap Scan vs Index Scan cho filter thêm trên keyset: ngưỡng selectivity bao nhiêu thì planner chuyển?'
  ],
  tags: ['keyset pagination', 'cursor', 'opaque cursor', 'composite index', 'row constructor', 'NULLS LAST', 'partial index', 'COUNT(*) OVER', 'pg_class', 'backward pagination']
},
{
  id: 'sql-124',
  topic: 'sql',
  level: 'lead',
  q: 'Bảng events 5 tỷ dòng: 90% query lọc theo created_at, 10% lọc theo user_id. Thiết kế sub-partitioning (RANGE created_at + HASH user_id), partition-wise join với bảng users, pg_partman retention per sub-partition, và migration zero-downtime từ bảng đơn.',
a: `**Tóm tắt:** Sub-partitioning: RANGE created_at (monthly) -> HASH user_id (16 buckets) cho 16 sub-partition/tháng (192 cho 12 tháng). Partition-wise join với users (partitioned by HASH user_id 16 buckets) loại bỏ shuffle. pg_partman quản lý RANGE cha, retention policy khác nhau cho sub-partition (raw 3 tháng, aggregated 2 năm). Migration: tạo bảng sub-partitioned, backfill lô keyset, trigger sync CDC, swap rename; DETACH CONCURRENTLY không hỗ trợ sub-partition (PG 15/16), dùng partition-level detach.

### 1. Sub-partitioning DDL

~~~sql
-- Bảng cha: partition by RANGE created_at
CREATE TABLE events (
    id bigserial,
    event_type text NOT NULL,
    user_id bigint NOT NULL,
    payload jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (id, created_at, user_id)  -- phải chứa cả hai partition key
) PARTITION BY RANGE (created_at);

-- Partition tháng (ví dụ 2026-01)
CREATE TABLE events_2026_01 PARTITION OF events
    FOR VALUES FROM ('2026-01-01') TO ('2026-02-01')
    PARTITION BY HASH (user_id);

-- 16 sub-partition cho tháng 2026-01
CREATE TABLE events_2026_01_h0 PARTITION OF events_2026_01 FOR VALUES WITH (MODULUS 16, REMAINDER 0);
CREATE TABLE events_2026_01_h1 PARTITION OF events_2026_01 FOR VALUES WITH (MODULUS 16, REMAINDER 1);
-- ... h2 .. h15

-- Default partition cho cả hai level
CREATE TABLE events_default PARTITION OF events DEFAULT;
CREATE TABLE events_2026_01_default PARTITION OF events_2026_01 DEFAULT;
~~~

Primary Key chứa (id, created_at, user_id) để unique enforcement hoạt động ở level sub-partition. id dùng BIGSERIAL (sequence global) -> giá trị id unique toàn cục nhờ sequence chung, nhưng PK constraint chỉ enforce unique trong mỗi sub-partition.

### 2. Index strategy

- **Local index trên sub-partition**: mỗi sub-partition tự có index (user_id, created_at) cho query per-user, và (event_type, created_at) cho query analytics.
- **Không có global index** (PG không hỗ trợ).
- **Partial index** trên sub-partition active: WHERE created_at >= '2026-01-01' (cần recreate định kỳ vì không dùng được volatile function như CURRENT_DATE trong index predicate).

~~~sql
-- Tạo index trên partition cha -> tự propagate xuống sub-partition
CREATE INDEX ON events (user_id, created_at DESC);
CREATE INDEX ON events (event_type, created_at DESC);

-- Partial index example (cần recreate khi window trượt)
CREATE INDEX ON events (user_id, created_at DESC) WHERE created_at >= '2026-01-01';
~~~

### 3. Partition-wise join với bảng users

Bảng users cũng partition by HASH(user_id) 16 buckets:

~~~sql
CREATE TABLE users (
    id bigserial PRIMARY KEY,
    email text NOT NULL UNIQUE,
    created_at timestamptz NOT NULL DEFAULT now()
) PARTITION BY HASH (id);

CREATE TABLE users_h0 PARTITION OF users FOR VALUES WITH (MODULUS 16, REMAINDER 0);
-- ... h1 .. h15
~~~

Join events.user_id = users.id: planner nhận thấy cùng partition key (user_id) và cùng số bucket (16) -> **partition-wise join**. Mỗi bucket events join với bucket users tương ứng, không cần shuffle dữ liệu giữa worker. Với 5 tỷ events, join time giảm từ giờ xuống phút.

### 4. Retention policy khác nhau per sub-partition

- Raw events (payload đầy đủ): giữ 3 tháng -> DETACH sub-partition cũ.
- Aggregated metrics (pre-computed daily): giữ 2 năm.

pg_partman cấu hình:

~~~sql
SELECT partman.create_parent('public.events', 'created_at', 'native', 'monthly',
    p_start_partition := '2026-01-01',
    p_premake := 12,
    p_automatic_maintenance := 'on',
    p_retention := '3 months',
    p_retention_schema := 'archive_raw',
    p_retention_keep_table := true,
    p_subpartition_type := 'hash',
    p_subpartition_col := 'user_id',
    p_subpartition_count := 16);

-- Bảng aggregated metrics riêng, partition by month, retention 2 năm
CREATE TABLE daily_metrics (...) PARTITION BY RANGE (day);
SELECT partman.create_parent('public.daily_metrics', 'day', 'native', 'monthly',
    p_retention := '24 months', p_retention_schema := 'archive_metrics');
~~~

pg_partman tự tạo partition mới, detach partition cũ sang schema archive. Sub-partition detach cùng lúc với partition cha.

### 5. Migration zero-downtime từ bảng đơn

1. **Tạo bảng sub-partitioned mới** (events_new) với DDL ở trên.
2. **Backfill lô theo keyset** (id tăng dần) từ bảng cũ sang mới, mỗi lô 100k rows, COMMIT, sleep 50ms:

~~~sql
INSERT INTO events_new (event_type, user_id, payload, created_at)
SELECT event_type, user_id, payload, created_at
FROM events
WHERE id > :last_id
ORDER BY id
LIMIT 100000;
~~~

3. **CDC trigger sync** trên bảng cũ: AFTER INSERT/UPDATE/DELETE ghi vào events_new.
4. **Verify**: so sánh count, sum, sample 10k rows giữa hai bảng.
5. **Swap rename**: ALTER TABLE events RENAME TO events_old; ALTER TABLE events_new RENAME TO events; (metadata only, lock ngắn).
6. **Drop bảng cũ** sau 1-2 tuần quan sát.

Lưu ý: DETACH CONCURRENTLY không hỗ trợ sub-partition (PG 15/16). Detach ở level partition cha (events_2026_01) sẽ detach cả 16 sub-partition cùng lúc.

### 6. Pitfall và monitoring

- **Quá nhiều sub-partition**: > 1000 partition làm planner chậm (partition pruning overhead). 12 tháng x 16 = 192 OK; 5 năm x 64 = 3840 quá nhiều -> gộp bucket hoặc dùng RANGE lớn hơn.
- **Skew user_id**: hash user_id có thể lệch (power user). Monitor pg_stat_user_tables.n_live_tup per sub-partition; nếu skew > 10x, cân nhắc HASH(user_id, event_type) hoặc LIST partition cho top user.
- **FK từ bảng khác tới events (partitioned/sub-partitioned)**: foreign key (khóa ngoại — ràng buộc dòng con chỉ trỏ tới dòng cha có thật) tới bảng partitioned được PostgreSQL 12+ hỗ trợ, nhưng unique/PK được tham chiếu phải chứa **mọi partition key** nên FK phải gồm cả {{created_at}} và {{user_id}}: {{FOREIGN KEY (event_id, event_created_at, event_user_id) REFERENCES events (id, created_at, user_id)}}. Bảng con phải lưu thêm hai cột bản sao này; hệ quả là {{DETACH PARTITION}} cha khi còn dòng con tham chiếu sẽ bị chặn — phải xử lý dữ liệu con trước. Trigger/app-check chỉ là phương án thay thế khi không muốn mang partition key sang bảng con, đổi lại mất enforce tự động của DB.
- **Query thiếu created_at**: Merge Append quét 192 sub-partition. Luôn có created_at trong WHERE, hoặc dùng index local (user_id, created_at) để mỗi sub-partition tự Index Scan.

### Ví dụ đời thực

Hệ thống analytics 5 tỷ events (tổng). Sub-partition RANGE month + HASH user_id 16. Query time-series (created_at range): prune 1 partition -> 16 sub-partition, parallel scan 8 worker -> 2 giây. Query per-user (user_id): hash prune 1 sub-partition -> 50 ms. Partition-wise join với users (cùng hash 16): join 5 tỷ x 50 triệu user -> 3 phút (vs 45 phút không partition-wise). Migration 5 tỷ rows: backfill 2 tuần (keyset 100k, sleep 50ms), CDC trigger sync, swap rename 2 giây downtime. pg_partman auto detach 3 tháng raw, keep 2 năm aggregated.

### Trả lời mẫu khi phỏng vấn

"Tôi dùng sub-partitioning: RANGE created_at hàng tháng (time-series query prune partition), trong mỗi tháng HASH user_id 16 buckets (per-user query prune sub-partition). PK chứa (id, created_at, user_id), id BIGSERIAL global unique. Cùng hash key và bucket count cho bảng users -> partition-wise join loại bỏ shuffle. pg_partman quản lý retention: raw 3 tháng, aggregated 2 năm. Migration: tạo bảng mới, backfill keyset 100k/lô + CDC trigger, swap rename metadata-only. Pitfall: >1000 partition làm planner chậm, skew user_id cần monitor, FK tới bảng partitioned được PG 12+ hỗ trợ nhưng phải gồm cả hai partition key (created_at, user_id) — bảng con lưu thêm hai cột bản sao này, trigger chỉ là phương án thay thế khi không muốn mang partition key sang. DETACH CONCURRENTLY không dùng cho sub-partition, detach ở level partition cha."

> Senior tip: Sub-partitioning chỉ giá trị khi có hai truy vấn pattern trực giao (time-series + per-entity). Nếu 99% query lọc created_at, single-level RANGE partition đơn giản hơn và planner nhanh hơn. Luôn đo partition count vs planner time trước khi scale bucket.
`,
follow: [
    'Partition-wise join yêu cầu gì về partition key và bucket count của hai bảng?',
    'Skew user_id trong HASH partition: làm sao phát hiện và khắc phục (HASH composite, LIST cho top user)?',
    'DETACH PARTITION CONCURRENTLY không hỗ trợ sub-partition: quy trình archive an toàn cho sub-partition là gì?'
  ],
  tags: ['sub-partitioning', 'RANGE', 'HASH', 'partition-wise join', 'pg_partman', 'retention', 'migration', 'zero-downtime', 'skew', 'CDC']
},
{
  id: 'sql-125',
  topic: 'sql',
  level: 'senior',
  q: 'Bảng order(customer_id, amount, status, created_at): cần lấy 3 đơn hàng có giá trị cao nhất của mỗi khách hàng, xử lý hoà (tie) bằng ROW_NUMBER vs RANK vs DENSE_RANK. Viết query và so sánh hiệu năng khi bảng 50 triệu dòng.',
  a: `**Tóm tắt:** Dùng ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY amount DESC, id DESC) rồi lọc rn <= 3. ROW_NUMBER cho đúng 3 dòng mỗi khách (tie-break bằng id); RANK cho có thể >3 dòng nếu hoà; DENSE_RANK cho thứ hạng không nhảy số. Luôn tie-break bằng khóa chính để kết quả xác định. Index (customer_id, amount DESC, id DESC) cho phép Index Scan.

### Hiểu nhanh
Bạn muốn "top 3 đơn hàng giá trị cao nhất của mỗi khách". ROW_NUMBER giống việc xếp hàng và đánh số 1,2,3 không trùng; nếu hai đơn cùng tiền, id nhỏ hơn đứng trước. RANK giống thi đấu: hai người cùng điểm thì cùng hạng, người sau nhảy số (1,1,3). DENSE_RANK giống "hạng 1, hạng 1, hạng 2" không nhảy.

### So sánh ba hàm
- ROW_NUMBER: luôn trả số thứ tự duy nhất (1,2,3,4) dù hoà. Phù hợp "lấy đúng N dòng mỗi group".
- RANK: hoà cùng hạng, số tiếp theo nhảy (1,1,3). Phù hợp "top N theo điểm, cho phép hoà".
- DENSE_RANK: hoà cùng hạng, số tiếp theo liên tục (1,1,2). Phù hợp "top N distinct giá trị".

### Query mẫu
~~~sql
WITH ranked AS (
  SELECT o.*,
         ROW_NUMBER() OVER (PARTITION BY o.customer_id ORDER BY o.amount DESC, o.id DESC) AS rn
  FROM "order" o
)
SELECT * FROM ranked WHERE rn <= 3 ORDER BY customer_id, rn;
~~~

### Tie handling
Nếu không tie-break bằng id, ROW_NUMBER vẫn chạy nhưng thứ tự giữa các dòng cùng amount không xác định giữa các lần chạy. Luôn thêm id vào ORDER BY.

### Hiệu năng và index
Index: (customer_id, amount DESC, id DESC) khớp đúng thứ tự ORDER BY nên planner dùng Index Scan, không cần Sort. Nếu thiếu index, window function phải sort theo (customer_id, amount DESC, id DESC); với 50 triệu dòng và 1 triệu customer, partition lớn tốn RAM, tăng work_mem 256MB. Tránh tính ba hàm cùng lúc nếu chỉ cần một.

### Lỗi hay gặp
1. Dùng RANK rồi lọc <= 3 có thể trả 4+ dòng khi hoà ở hạng 3. Cách tránh: dùng ROW_NUMBER nếu cần đúng N.
2. Thiếu tie-break kết quả không xác định.
3. ORDER BY amount DESC không có index Sort node trên 50M dòng, temp file lớn.
4. Lọc rn trong cùng CTE lỗi "window functions are not allowed in WHERE"; phải bọc CTE.

### Trả lời mẫu khi phỏng vấn
"Tôi dùng ROW_NUMBER OVER (PARTITION BY customer_id ORDER BY amount DESC, id DESC) rồi lọc rn <= 3 để lấy đúng 3 đơn cao nhất mỗi khách. ROW_NUMBER luôn trả số thứ tự duy nhất; RANK và DENSE_RANK xử lý hoà khác nhau (nhảy số vs không nhảy). Tie-break bằng id để kết quả xác định. Index (customer_id, amount DESC, id DESC) tránh sort. Trên 50 triệu dòng, tăng work_mem và kiểm tra EXPLAIN."

### Ví dụ đời thực
Triệu chứng: dashboard "top 3 sản phẩm bán chạy theo từng danh mục" trên PostgreSQL 15, bảng order 48 triệu dòng. Query cũ dùng correlated subquery chạy 90 giây. Viết lại bằng ROW_NUMBER OVER partition + filter rn <= 3: 14 giây với index. Khi tie-break thiếu id, QA phát hiện top-3 thay đổi giữa các lần chạy; thêm id ổn định. work_mem 256MB tránh spill.

> Senior tip: khi phỏng vấn hỏi ROW_NUMBER vs RANK vs DENSE_RANK, hãy trả lời bằng ví dụ hoà: cùng amount, ROW_NUMBER đánh số liên tục, RANK nhảy số, DENSE_RANK không nhảy. Chọn hàm theo ngữ nghĩa "đúng N dòng" hay "top N distinct giá trị".`,
  follow: [
    "Khi nào nên dùng FILTER trong aggregate thay vì window function?",
    "Làm thế nào tối ưu top-N per group trên bảng partition 100 triệu dòng?",
    "ROW_NUMBER với frame RANGE vs ROWS khác nhau thế nào?"
  ],
  tags: ['window function', 'ROW_NUMBER', 'RANK', 'DENSE_RANK', 'top-N per group', 'tie-break', 'PostgreSQL']
},
{
  id: 'sql-126',
  topic: 'sql',
  level: 'senior',
  q: 'API phân trang offset-based cho 50 triệu dòng: khi nào OFFSET/LIMIT vẫn chấp nhận được, chi phí thực tế của OFFSET lớn, và hybrid approach kết hợp offset cho trang đầu với keyset cho trang sâu. Giải thích planner behaviour và index strategy.',
  a: `**Tóm tắt:** OFFSET/LIMIT đơn giản nhưng chi phí tăng tuyến tính với offset vì DB phải đọc và bỏ qua offset dòng. Trên 50 triệu dòng, offset 100000 tốn 2-4 giây. Chấp nhận được cho trang đầu (offset < 1000) và dữ liệu nhỏ. Trang sâu nên chuyển sang keyset pagination. Hybrid: offset cho trang 1-5, keyset cho trang 6+; cache count tổng trong Redis.

### Chi phí thực tế của OFFSET
~~~sql
SELECT * FROM transaction ORDER BY created_at DESC, id DESC OFFSET 100000 LIMIT 20;
~~~
DB phải đọc 100020 dòng từ index, bỏ 100000, trả 20. Dù có index, Index Scan vẫn đi tuần tự 100020 bước. Chi phí O(offset + limit). Trên SSD, offset 100k ~ 200-400ms; offset 1M ~ 2-4s.

### Khi nào OFFSET vẫn chấp nhận được
- Trang đầu (offset < 1000): chi phí nhỏ, code đơn giản.
- Bảng < 1 triệu dòng: offset 100k vẫn < 100ms.
- UI cần "jump to page N" và dữ liệu thay đổi ít (admin dashboard).
- Export/report: không cần latency thấp.

### Hybrid approach
1. Trang 1-5: dùng OFFSET/LIMIT (đơn giản, hỗ trợ jump).
2. Trang 6+: client chuyển sang keyset (cursor từ trang 5).
3. Total count: cache Redis 5 phút hoặc pg_class.reltuples estimate; không COUNT(*) real-time.

### Index strategy
- Index (created_at DESC, id DESC) cho cả offset và keyset.
- Với offset lớn, planner vẫn chọn Index Scan nhưng chậm. EXPLAIN cho thấy "Index Scan ... rows=100020".
- Partial index cho filter phổ biến: (created_at DESC, id DESC) WHERE status='COMPLETED'.

### So sánh OFFSET vs Keyset
| Tiêu chí | OFFSET/LIMIT | Keyset |
|---|---|---|
| Chi phí trang đầu | Thấp | Thấp |
| Chi phí trang sâu | O(offset) | O(log n) |
| Jump to page N | Có | Không |
| Tổng số trang | Cần COUNT(*) | Không cần |

### Lỗi hay gặp
1. OFFSET trên 50M dòng không index Seq Scan + Sort timeout. Cách tránh: index hoặc keyset.
2. COUNT(*) OVER() trong cùng query WindowAgg quét toàn bộ chậm. Cách tránh: cache hoặc estimate.
3. Client gửi offset=999999 OOM/timeout. Cách tránh: cap offset (max 1000) và chuyển sang keyset.
4. Sort thay đổi giữa các trang kết quả sai. Cách tránh: giữ sort cố định hoặc reset.

### Trả lời mẫu khi phỏng vấn
"OFFSET/LIMIT chi phí tăng tuyến tính với offset vì DB phải đọc và bỏ qua offset dòng. Trên 50 triệu dòng, offset lớn tốn giây. Chấp nhận được cho trang đầu và dữ liệu nhỏ. Trang sâu dùng keyset pagination. Hybrid: offset cho trang 1-5, keyset cho sau đó. Cache total count trong Redis. Index (created_at DESC, id DESC) cho cả hai. Luôn cap offset và validate sort."

### Ví dụ đời thực
Triệu chứng: admin dashboard ví điện tử (PostgreSQL 15, transaction 52M) cho phép phân trang offset với "jump to page". User nhảy tới trang 5000 (offset 100000) query 8 giây, timeout gateway. Điều tra EXPLAIN: Index Scan đọc 100020 dòng, filter bỏ 100000. Nguyên nhân: OFFSET O(n) trên index. Cách xử lý: cap offset max 1000 (trang 50), trang sâu dùng keyset cursor; cache total count Redis 5 phút. Kết quả: p95 trang đầu 12ms, trang sâu keyset 18ms, 0 timeout.

> Senior tip: interviewer hỏi "offset có vấn đề gì?", hãy trả lời bằng số: offset 100k trên 50M dòng = đọc 100k index entries khoảng 200ms-4s tùy disk. Đó là lý do production dùng keyset cho deep pagination. Nếu UI bắt buộc jump, cân nhắc materialized view hoặc search engine.`,
  follow: [
    "Làm thế nào để hỗ trợ 'jump to page N' với keyset pagination (hybrid approach)?",
    "Cursor opaque chứa gì và tại sao phải versioning?",
    "Khi sort direction thay đổi, tại sao phải reset cursor?"
  ],
  tags: ['offset pagination', 'keyset pagination', 'LIMIT OFFSET', 'performance', 'PostgreSQL', 'index', 'hybrid']
},
{
  id: 'sql-127',
  topic: 'sql',
  level: 'lead',
  q: 'Bảng giao dịch 2 tỷ dòng partition RANGE theo tháng trên created_at. Bạn thiết kế schema, migration, pg_partman và monitoring thế nào (tạo/archive partition tự động, FK từ order_items tới bảng partitioned, partition-wise join với users)?',
  a: `**Tóm tắt:** (1) Dùng **pg_partman** quản lý partition: {{CREATE EXTENSION pg_partman;}} cấu hình {{partman.create_parent}} RANGE tháng, {{retention}} 36 tháng, {{premake}} 3 partition tương lai. (2) Từ PostgreSQL 12, FK tới bảng partitioned **được hỗ trợ** nhưng phải gồm **cả cột partition key**: {{FOREIGN KEY (transaction_id, transaction_created_at) REFERENCES transaction (id, created_at)}} — bảng con phải lưu thêm cột {{created_at}} của giao dịch cha, và {{DETACH PARTITION}} cha khi còn dòng con tham chiếu sẽ bị chặn. Trigger/application-check chỉ còn là phương án thay thế khi không muốn mang partition key sang bảng con. (3) Partition-wise join chỉ hoạt động khi **hai bảng cùng partition key, cùng partition method, cùng số partition**. users không partition → không partition-wise join; giải pháp: partition users theo hash(user_id) cùng bucket count, hoặc dùng **local join** trên từng partition transaction.

### Hiểu nhanh
Bảng transaction 2 tỷ dòng partition 12 tháng/năm = 24 partition (2 năm). pg_partman giống "người quản lý kho tự động": mỗi tháng 1h sáng tự tạo partition tháng sau, tự detach partition 36 tháng trước vào schema archive. FK (khóa ngoại: ràng buộc dòng con chỉ được trỏ tới dòng cha có thật, VD mỗi order_item phải thuộc một giao dịch tồn tại) từ order_items -> transaction: từ PG 12 khai báo được, nhưng không thể chỉ {{REFERENCES transaction(id)}} vì PK của transaction là {{(id, created_at)}} — unique của bảng partitioned bắt buộc chứa partition key nên FK phải tham chiếu cả hai cột {{(transaction_id, transaction_created_at) -> (id, created_at)}}; bảng con phải lưu thêm bản sao {{created_at}} của giao dịch cha (giống kèm thêm "tháng" theo mã giao dịch). Hệ quả: {{DETACH PARTITION}} cha khi còn dòng con tham chiếu sẽ bị chặn — phải xử lý dữ liệu con trước. Trigger kiểm tra tồn tại/app check chỉ còn là phương án thay thế khi không muốn mang partition key sang bảng con (đánh đổi: mất enforce tự động của DB, phải tự lo race condition và dữ liệu mồ côi). Join transaction + users: nếu users không partition, planner dùng Hash Join/Merge Join toàn bảng; muốn partition-wise join thì partition users theo hash(user_id) 16 bucket, transaction sub-partition HASH(user_id) 16 bucket → join 16 cặp partition độc lập, không shuffle.

### Thuật ngữ
- **pg_partman**: extension PostgreSQL tự động tạo/detach partition theo thời gian/ID.
- **Retention policy**: quy tắc giữ dữ liệu (ví dụ giữ 36 tháng, detach cũ).
- **Premake**: số partition tạo trước (pre-create) để INSERT không chờ tạo partition.
- **Partition-wise join**: planner join từng cặp partition tương ứng thay vì join toàn bảng rồi gộp.
- **Sub-partitioning**: partition bên trong partition (RANGE tháng + HASH user_id).
- **FK TO partitioned table**: ràng buộc khóa ngoại (dòng con chỉ trỏ tới dòng cha có thật) trỏ vào bảng đã partition – PostgreSQL 12+ **hỗ trợ**, nhưng phải tham chiếu unique/PK chứa partition key, VD {{(id, created_at)}} nên FK gồm cả cột partition key.
- **Trigger BEFORE INSERT ... FOR SHARE**: khoá dòng tham chiếu (shared lock) để tránh race condition xóa partition đang được tham chiếu.

### 1. pg_partman cấu hình cho RANGE tháng
~~~sql
-- Cài extension (superuser)
CREATE EXTENSION pg_partman;

-- Tạo bảng cha (partitioned table)
CREATE TABLE public.transaction (
    id bigint NOT NULL,
    account_id bigint NOT NULL,
    amount numeric(18,2) NOT NULL,
    type text NOT NULL CHECK (type IN ('IN','OUT')),
    status text NOT NULL DEFAULT 'COMPLETED',
    created_at timestamptz NOT NULL,
    -- PK phải chứa partition key
    PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);

-- Tạo partition cho tháng hiện tại + 3 tháng tương lai (premake = 3)
SELECT partman.create_parent(
    p_parent_table := 'public.transaction',
    p_control := 'created_at',
    p_type := 'range',
    p_interval := '1 month',
    p_premake := 3,
    p_automatic_maintenance := 'on'  -- bật background worker
);

-- Cấu hình retention: giữ 36 tháng, detach cũ vào schema archive
UPDATE partman.part_config
SET retention = '36 months',
    retention_schema = 'partman_archive',
    retention_keep_table = true,      -- không DROP, chỉ DETACH
    retention_keep_index = true,
    infinite_time_partitions = false
WHERE parent_table = 'public.transaction';
~~~
Background worker pg_partman (chạy mỗi phút) sẽ:
- Tự tạo partition tháng {{+1}}, {{+2}}, {{+3}} (premake).
- Tự {{DETACH PARTITION}} các partition > 36 tháng, chuyển sang schema {{partman_archive}}.
- Không DROP table – data an toàn, có thể {{ATTACH}} lại nếu cần.

### 2. Foreign key TO partitioned table – PG 12+: FK hai cột là giải pháp chính, trigger chỉ là phương án thay thế
**Vấn đề**: FK một cột {{ALTER TABLE order_items ADD CONSTRAINT fk_oi_txn FOREIGN KEY (transaction_id) REFERENCES transaction(id);}} sẽ lỗi kiểu "no unique constraint matching given keys for referenced table transaction" — vì {{(id)}} một mình **không phải** unique key của bảng partitioned (PK là {{(id, created_at)}}; unique của bảng partitioned bắt buộc chứa partition key {{created_at}}). Từ PostgreSQL 12, FK trỏ tới partitioned table được hỗ trợ đầy đủ miễn tham chiếu đúng unique key đó.

**Giải pháp chính (khuyến nghị): FK hai cột gồm partition key**
~~~sql
-- Bảng con lưu thêm bản sao partition key của giao dịch cha
ALTER TABLE order_items
  ADD COLUMN transaction_created_at timestamptz;

UPDATE order_items oi SET transaction_created_at = t.created_at
FROM transaction t WHERE t.id = oi.transaction_id;

ALTER TABLE order_items
  ALTER COLUMN transaction_created_at SET NOT NULL;

ALTER TABLE order_items ADD CONSTRAINT fk_oi_txn
  FOREIGN KEY (transaction_id, transaction_created_at)
  REFERENCES transaction (id, created_at);
~~~
- **Vì sao cần hai cột**: FK phải khớp đúng một unique/PK của bảng cha; với bảng partitioned, unique/PK luôn chứa partition key nên FK phải có cả {{created_at}}.
- **Hệ quả thực tế 1 — bảng con mang thêm dữ liệu**: order_items phải lưu thêm bản sao {{created_at}} của giao dịch cha (dữ liệu dòng cũ phải backfill đúng giá trị này từ transaction trước khi đặt NOT NULL + FK). Đây là cái giá phải trả để DB enforce toàn vẹn tự động — không còn race condition, không có dòng mồ côi, không phải viết trigger.
- **Hệ quả thực tế 2 — DETACH bị chặn**: {{DETACH PARTITION}} cha khi còn dòng order_items tham chiếu tới partition đó sẽ bị PostgreSQL chặn (FK còn hiệu lực) — phải xử lý dữ liệu con trước (xoá/migrate order_items của tháng đó), giống việc giữ một cuốn sổ cũ vì còn phiếu con trỏ vào nó.
- Trigger/application-check ở các phương án dưới đây chỉ còn là **phương án thay thế khi không muốn mang partition key sang bảng con**; đánh đổi là mất enforce tự động của DB.

**Phương án thay thế 1: Trigger BEFORE INSERT trên order_items (chỉ dùng khi không muốn mang partition key sang bảng con)**
~~~sql
CREATE OR REPLACE FUNCTION check_txn_exists()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    -- FOR SHARE: lấy shared lock trên dòng transaction, chặn DETACH/DROP partition đang tham chiếu
    IF NOT EXISTS (
        SELECT 1 FROM public.transaction
        WHERE id = NEW.transaction_id
        FOR SHARE
    ) THEN
        RAISE EXCEPTION 'transaction_id % does not exist', NEW.transaction_id;
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_oi_txn_exists
BEFORE INSERT OR UPDATE ON public.order_items
FOR EACH ROW EXECUTE FUNCTION check_txn_exists();
~~~
- {{FOR SHARE}}: nếu partition chứa transaction_id đang bị DETACH, DETACH sẽ chờ trigger xong (hoặc bị cancel bởi {{lock_timeout}}). Tránh dữ liệu mồ côi.
- Cost: 1 index lookup trên transaction PK {{(id, created_at)}} – rất nhanh (index unique).

**Phương án thay thế 2: Application-level check (cho throughput cực cao, chấp nhận rủi ro nhỏ)**
Trong service Java, trước khi insert order_items:
~~~java
// Spring Data JPA / JdbcTemplate
Integer count = jdbcTemplate.queryForObject(
    "SELECT COUNT(*) FROM transaction WHERE id = ? FOR SHARE", Integer.class, txnId);
if (count == null || count == 0) throw new IllegalArgumentException("Transaction not found: " + txnId);
// Sau đó insert order_items
~~~
- Cùng dùng {{FOR SHARE}} để khoá dòng tham chiếu.
- Race condition: giữa lúc check và insert, partition có thể bị detach. Xác suất thấp nếu retention chạy 1 lần/ngày. Có thể retry khi bị lỗi.

**Phương án thay thế 3: Không FK, dọn dẹp bằng batch job**
Chạy hàng đêm: {{DELETE FROM order_items oi WHERE NOT EXISTS (SELECT 1 FROM transaction t WHERE t.id = oi.transaction_id);}}
- Phù hợp cho dữ liệu ít quan trọng (log, analytics).
- Không chặn INSERT, nhưng dữ liệu mồ côi tồn tại tối đa 24h.

### 3. Partition-wise join transaction (partitioned) + users (non-partitioned)
**Mặc định**: users không partition → planner **không thể** dùng partition-wise join. Plan: Hash Join / Merge Join giữa toàn bộ transaction (tất cả partition) và users.

**Giải pháp 1: Partition users theo HASH(user_id) cùng bucket count**
~~~sql
-- users partition by HASH(user_id) 16 buckets
CREATE TABLE public.users (
    user_id bigint NOT NULL,
    full_name text NOT NULL,
    email text NOT NULL UNIQUE,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id)
) PARTITION BY HASH (user_id);

-- Tạo 16 partition
DO $$
DECLARE i int;
BEGIN
    FOR i IN 0..15 LOOP
        EXECUTE format('CREATE TABLE users_p%s PARTITION OF users FOR VALUES WITH (MODULUS 16, REMAINDER %s)', i, i);
    END LOOP;
END $$;

-- transaction sub-partition: RANGE created_at + HASH user_id 16 buckets
CREATE TABLE public.transaction (
    id bigint NOT NULL,
    user_id bigint NOT NULL,      -- thêm user_id để join
    account_id bigint NOT NULL,
    amount numeric(18,2) NOT NULL,
    type text NOT NULL,
    created_at timestamptz NOT NULL,
    PRIMARY KEY (id, created_at, user_id)
) PARTITION BY RANGE (created_at) SUBPARTITION BY HASH (user_id);

-- Tạo sub-partition cho từng partition tháng (pg_partman không hỗ trợ sub-partition tự động, cần script)
-- Mỗi partition tháng sẽ có 16 sub-partition (MODULUS 16, REMAINDER 0..15)
~~~
Khi join {{transaction t JOIN users u ON t.user_id = u.user_id}}:
- Planner nhận ra hai bảng **cùng partition key (user_id), cùng method (HASH), cùng bucket count (16)**.
- Dùng **Partition-wise Join**: join 16 cặp partition con độc lập (transaction_p2026_01_sp0 + users_p0, ...), song song nếu {{enable_partitionwise_join = on}} và {{max_parallel_workers_per_gather}} > 0.
- Cost: O(N/16) thay vì O(N), không shuffle dữ liệu qua mạng (nếu distributed) hoặc qua temp file.

**Giải pháp 2: Không partition users, dùng local index trên transaction**
Nếu không muốn partition users (bảng nhỏ, ít join), tạo index local trên từng partition transaction:
~~~sql
-- Trên từng partition transaction_p2026_01, transaction_p2026_02...
CREATE INDEX idx_txn_user_id ON transaction_p2026_01 (user_id);
-- Hoặc covering index cho query thường dùng
CREATE INDEX idx_txn_user_id_cover ON transaction_p2026_01 (user_id) INCLUDE (amount, type, created_at);
~~~
Query join sẽ dùng **Nested Loop** từ users (nhỏ) -> index scan từng partition transaction. Với users 50M, transaction 2B: planner có thể chọn Hash Join toàn bảng – monitor bằng {{EXPLAIN}}.

### 4. Migration zero-downtime từ bảng thường sang partition + sub-partition
1. **Tạo bảng mới partitioned + sub-partitioned** (không dữ liệu).
2. **Backfill keyset** theo lô 100k dòng, {{INSERT INTO transaction_new SELECT * FROM transaction WHERE id > :last_id ORDER BY id LIMIT 100000;}}, sleep 50ms giữa lô, theo dõi replication lag.
3. **CDC trigger** (pgoutput/logical replication) sync dữ liệu mới từ bảng cũ sang bảng mới.
4. **Cutover**: transaction ngắn, {{lock_timeout = '3s'}}, {{ALTER TABLE transaction RENAME TO transaction_old; ALTER TABLE transaction_new RENAME TO transaction;}}.
5. **Verify** ứng dụng hoạt động, sau 1 tuần drop transaction_old.

### 5. Monitoring & alerting
| Metric | Query | Ngưỡng cảnh báo |
|---|---|---|
| Số partition | {{SELECT count(*) FROM pg_class c JOIN pg_inherits i ON c.oid = i.inhrelid WHERE i.inhparent = 'transaction'::regclass;}} | > 100 (planner chậm) |
| Skew sub-partition | {{SELECT inhrelid::regclass, pg_relation_size(inhrelid) FROM pg_inherits WHERE inhparent = 'transaction_p2026_01'::regclass;}} | Max/Min > 10x |
| Partition pruning hiệu quả | {{EXPLAIN (ANALYZE) SELECT ... WHERE created_at >= '2026-01-01';}} | Partition pruned = 1, không có Merge Append thừa |
| FK trigger latency (chỉ khi dùng phương án trigger thay thế) | {{pg_stat_user_functions}} cho {{check_txn_exists}} | p99 > 5ms |
| Background worker pg_partman | {{pg_stat_activity}} where worker name like '%partman%' | Không chạy > 10 phút |

### Lỗi hay gặp
1. **Quên thêm partition key vào PK**. Triệu chứng: {{CREATE TABLE ... PARTITION BY RANGE (created_at)}} mà PK chỉ {{(id)}} → ERROR: partition key must be part of primary key. Cách tránh: PK = {{(id, created_at)}} hoặc {{(id, created_at, user_id)}} cho sub-partition.
2. **pg_partman không tạo sub-partition tự động**. Triệu chứng: partition cha có, nhưng INSERT báo "no partition for value" vì thiếu sub-partition. Cách tránh: script tạo sub-partition cho từng partition mới (dùng event trigger hoặc cron sau khi pg_partman tạo partition cha).
3. **DETACH partition khi còn dòng con tham chiếu**. Với FK hai cột, PostgreSQL **chặn** DETACH khi order_items còn tham chiếu tới partition đó — phải xử lý dữ liệu con trước (xoá/migrate), đừng cố detach. Nếu dùng phương án trigger thay thế: DETACH có thể treo chờ lock (FOR SHARE từ trigger) hoặc bị cancel bởi lock_timeout. Cách tránh: set {{lock_timeout = '30s'}} cho session DETACH, retry sau khi trigger xong; hoặc dừng ghi order_items trong lúc detach (maintenance window).
4. **Partition-wise join không kích hoạt**. Triệu chứng: plan vẫn Hash Join toàn bảng. Kiểm tra: (a) {{enable_partitionwise_join = on}}, (b) hai bảng cùng partition key, method, bucket count, (c) join condition là equality trên partition key. Cách tránh: {{SET enable_partitionwise_join = on;}} trong session, verify bằng {{EXPLAIN}}.
5. **Quá nhiều partition (>1000) làm planner chậm**. Triệu chứng: planning time 2-5 giây. Cách tránh: gộp bucket, tăng interval (RANGE 3 tháng), hoặc archive partition cũ sang schema riêng (pg_partman retention_keep_table = true).

### Trả lời miệng 1 phút
"Transaction 2 tỷ dòng partition RANGE tháng, pg_partman auto-create premake 3, retention 36 tháng detach sang archive. FK tới partitioned table (PG 12+) phải gồm cả partition key: order_items lưu thêm transaction_created_at, khai báo FK (transaction_id, transaction_created_at) -> transaction(id, created_at) để DB enforce tự động; DETACH partition cha khi còn dòng con tham chiếu sẽ bị chặn nên xử lý dữ liệu con trước; trigger FOR SHARE chỉ là phương án thay thế khi không muốn mang partition key sang bảng con. Partition-wise join cần hai bảng cùng partition key/method/bucket: partition users HASH(user_id) 16, transaction sub-partition HASH(user_id) 16 → join 16 cặp partition song song. Migration: tạo bảng mới, backfill keyset 100k + CDC trigger, swap rename lock_timeout 3s. Monitoring: partition count, skew sub-partition, pruning hiệu quả, FK trigger latency. Bẫy: PK thiếu partition key, pg_partman không auto sub-partition, DETACH treo lock FOR SHARE, partition-wise join không bật enable_partitionwise_join."

### Ví dụ đời thực
Triệu chứng: fintech 2,4 tỷ giao dịch, 50M users. Bảng transaction partition RANGE tháng (24 partition), users không partition. Query join {{transaction t JOIN users u ON t.user_id = u.user_id WHERE t.created_at >= '2026-01-01'}} chạy 45 phút, Hash Join 2,4B x 50M, temp file 1.2TB, parallel 8 worker vẫn chậm. Đồng thời cần FK từ order_items(transaction_id) -> transaction – dev khai báo một cột thì lỗi vì PK của transaction là (id, created_at).
Điều tra: {{EXPLAIN}} join cho thấy Hash Join toàn bảng transaction (tất cả 24 partition) với users; partition pruning chỉ lọc created_at nhưng join vẫn toàn bộ. FK một cột lỗi "no unique constraint matching given keys" vì (id) không phải unique key của bảng partitioned.
Nguyên nhân gốc: (1) users không partition → không partition-wise join; (2) FK một cột không khớp unique key (id, created_at) của bảng partitioned.
Cách xử lý:
- Partition users HASH(user_id) 16 buckets. Transaction thêm user_id vào PK, sub-partition HASH(user_id) 16.
- Bật {{enable_partitionwise_join = on}}, {{max_parallel_workers_per_gather = 8}}.
- FK hai cột trên order_items: thêm transaction_created_at (backfill từ transaction), khai báo FOREIGN KEY (transaction_id, transaction_created_at) REFERENCES transaction(id, created_at) — PG 12+ hỗ trợ, DB enforce tự động; trigger FOR SHARE chỉ giữ làm phương án thay thế nếu sau này không muốn mang partition key sang bảng con.
- pg_partman: premake 3, retention 36 months, retention_schema = partman_archive.
- Script cron tạo sub-partition 16 cho partition mới (pg_partman hook).
Kết quả: Join partition-wise 16 cặp, từ 45 phút giảm xuống **3 phút**, temp file 0 (streaming). FK hai cột enforce tự động, 0 dòng mồ côi; DETACH partition cũ chỉ chạy sau khi đã xử lý order_items tham chiếu (xoá/migrate sang archive) nên không lỗi do FK chặn. Migration 2 tuần backfill + CDC, cutover 2 giây downtime.

> Senior tip: Partition-wise join là "vũ khí thần thánh" cho join bảng lớn, nhưng yêu cầu cực kỳ khắt khe: **cùng partition key, cùng method, cùng bucket count, join bằng equality trên key đó**. Nếu không đáp ứng được (ví dụ users nhỏ, không muốn partition), hãy dùng local index trên từng partition + Nested Loop từ bảng nhỏ. Về FK: ưu tiên FK hai cột gồm partition key để DB enforce tự động trên production (trigger FOR SHARE chỉ là phương án thay thế khi không muốn mang partition key sang bảng con) — đừng chỉ check application level vì race condition detach partition là thực tế.
`,
  follow: [
    'pg_partman hook (p_post_script) để tự động tạo sub-partition khi partition cha mới được tạo: viết như thế nào?',
    'Partition-wise join với bucket count khác nhau (users 16, transaction 32) – planner xử lý thế nào?',
    'Khi DETACH partition, trigger FOR SHARE trên order_items có thể gây deadlock với INSERT order_items – cách phòng tránh?'
  ],
  tags: ['partitioning', 'RANGE', 'HASH', 'sub-partitioning', 'pg_partman', 'partition-wise join', 'foreign key', 'trigger', 'FOR SHARE', 'zero-downtime migration', 'retention', 'CDC', 'monitoring', 'fintech']
},
{
  id: 'sql-128',
  topic: 'sql',
  level: 'senior',
  q: 'Lấy giao dịch mới nhất của mỗi tài khoản (trùng timestamp thì lấy id lớn nhất): bạn viết query thế nào cho mọi tài khoản và cho 10 tài khoản trên dashboard, và vì sao với 10 tài khoản LATERAL join nhanh hơn window function?',
  a: `**Tóm tắt:** Câu "latest per account" khác "top-N per group": chỉ cần **một** dòng mỗi account, do đó **ROW_NUMBER()** với filter {{rn = 1}} là đúng (không dùng DENSE_RANK hay RANK). Tie-break bắt buộc: {{ORDER BY created_at DESC NULLS LAST, id DESC}} để deterministic. Cho **tất cả account**: window function + index {{(account_id, created_at DESC NULLS LAST, id DESC)}} đủ tốt. Cho **tập nhỏ account** (dashboard 10 account): **LATERAL join** {{CROSS JOIN LATERAL (SELECT … FROM transaction WHERE account_id = a.id ORDER BY created_at DESC NULLS LAST, id DESC LIMIT 1)}} đọc đúng 1 entry index mỗi account – tránh sort toàn bảng.

### Hiểu nhanh
Giống việc hỏi "chiếc xe cuối cùng đỗ ở mỗi bãi". Cách 1 (window function): bạn lật sổ toàn bộ bãi, đánh số thứ tự xe trong từng bãi từ mới đến cũ, rồi lấy số 1. Cách 2 (LATERAL): bạn chỉ vào **10 bãi được chỉ định**, ở mỗi bãi nhìn ngay chiếc xe đỗ cuối (index sẵn thứ tự) và lấy nó – không cần lật sổ những bãi khác. LATERAL giống vòng for lồng: với mỗi account ngoài, chạy subquery bên trong có LIMIT 1.

### Thuật ngữ
- **Latest per group / latest per account**: bài toán lấy 1 dòng mới nhất theo khóa nhóm, không phải top-N.
- **Tie-break**: cột phụ quyết định khi giá trị chính bằng nhau (timestamp trùng). Luôn dùng khóa chính {{id}}.
- **LATERAL join**: subquery trong FROM được tham chiếu cột từ bảng đứng trước nó (giống {{for}} loop).
- **Index skip scan / index seek**: DB nhảy thẳng đến entry index phù hợp thay vì quét dải lớn.
- **Correlated subquery**: subquery tham chiếu cột truy vấn cha; LATERAL là dạng mở rộng cho phép trả nhiều cột.

### Cơ chế từng bước (Window Function)
1. DB đọc index {{(account_id, created_at DESC NULLS LAST, id DESC)}} theo thứ tự (hoặc sort nếu không có index). Vì sao: partition theo account_id, order theo created_at, id.
2. Gán {{ROW_NUMBER}}: dòng đầu mỗi account = 1. Vì sao ROW_NUMBER: không bao giờ trùng ⇒ filter {{rn = 1}} chính xác 1 dòng.
3. Filter {{rn = 1}} ở CTE ngoài (window function không dùng được trong WHERE).
4. Kết quả: đúng 1 dòng mỗi account, kể cả account chỉ có 1 giao dịch.

~~~text
account 7: (id=100, t=10:00), (id=99, t=10:00), (id=98, t=09:00)
ROW_NUMBER: 1 (id=100), 2 (id=99), 3 (id=98) → rn=1 lấy id=100 (tie-break id DESC)
~~~

### Cơ chế từng bước (LATERAL cho tập nhỏ account)
1. Truy vấn cha lấy danh sách 10 account_id (từ dashboard, filter, v.v.).
2. Với **mỗi** account_id, LATERAL subquery chạy: {{SELECT * FROM transaction WHERE account_id = a.id ORDER BY created_at DESC NULLS LAST, id DESC LIMIT 1}}.
3. Subquery dùng index {{(account_id, created_at DESC NULLS LAST, id DESC)}} ⇒ **index seek** đến entry đầu tiên của account đó ⇒ O(1) đọc.
4. Không sort, không window function, không quét account không cần.

### SQL mẫu (Window Function – tất cả account)
~~~sql
WITH ranked AS (
    SELECT t.*,
           ROW_NUMBER() OVER (
               PARTITION BY t.account_id
               ORDER BY t.created_at DESC NULLS LAST, t.id DESC
           ) AS rn
    FROM transaction t
)
SELECT r.account_id, r.id, r.amount, r.created_at
FROM ranked r
WHERE r.rn = 1;
~~~

### SQL mẫu (LATERAL – tập nhỏ account)
~~~sql
SELECT a.account_id, t.id, t.amount, t.created_at
FROM account a
CROSS JOIN LATERAL (
    SELECT id, amount, created_at
    FROM transaction t
    WHERE t.account_id = a.account_id
    ORDER BY t.created_at DESC NULLS LAST, t.id DESC
    LIMIT 1
) t
WHERE a.account_id IN (1001, 1002, 1003, 1004, 1005, 1006, 1007, 1008, 1009, 1010);
-- hoặc JOIN với CTE danh sách account đang xem
~~~

### So sánh hiệu năng
| Chỉ số | Window Function (all) | LATERAL (10 account) |
|---|---|---|
| Index dùng | {{(account_id, created_at DESC NULLS LAST, id DESC)}} | Cùng index |
| Dòng đọc | Toàn bảng transaction | 10 entry index (1 mỗi account) |
| Sort | Có (nếu index không khớp) | Không |
| WindowAgg | Có | Không |
| Phù hợp khi | Báo cáo toàn hệ thống, ETL | Dashboard real-time, API đơn lẻ |

### Tại sao LATERAL tốt hơn khi account ít?
- Window function buộc DB xử lý **tất cả** partition (tất cả account) mới lọc rn=1. Với 100 triệu giao dịch, 1 triệu account, sort + WindowAgg tốn hàng trăm MB memory và giây latency.
- LATERAL biến bài toán thành **N lần index seek** (N = số account cần). Với index composite đúng, mỗi seek đọc 1 trang index ⇒ microsecond latency, không sort, không memory bloat.
- PostgreSQL 14+ có thể push LIMIT vào index scan trong LATERAL ({{Limit}} node ngay dưới {{Index Scan}}).

### Tie-break là bắt buộc
Nếu chỉ {{ORDER BY created_at DESC}} và có 2 giao dịch cùng timestamp, kết quả **không xác định** (khác nhau giữa các lần chạy). Luôn thêm {{, id DESC}} (hoặc ASC tuỳ quy ước) để deterministic. Và nhớ **NULLS LAST** cho created_at DESC để tránh NULL bị coi là mới nhất.

### Lỗi hay gặp
1. **Dùng DENSE_RANK cho latest per account**. Triệu chứng: nếu 2 giao dịch cùng timestamp mới nhất, DENSE_RANK trả cả 2 (rn=1) ⇒ 2 dòng cho 1 account, sai nghiệp vụ "mới nhất" (nghĩa là duy nhất). Cách tránh: ROW_NUMBER + tie-break.
2. **Quên NULLS LAST**. Triệu chứng: PostgreSQL đẩy {{created_at NULL}} lên đầu khi DESC ⇒ dòng NULL thành "mới nhất". Cách tránh: {{NULLS LAST}} hoặc {{WHERE created_at IS NOT NULL}}.
3. **Dùng LATERAL cho tập lớn account**. Triệu chứng: 10.000 account ⇒ 10.000 index seek, overhead planner/executor lớn hơn sort một lần. Cách tránh: window function khi account > ~100–500 (benchmark thực tế).
4. **Không có index composite**. Triệu chứng: window function sort toàn bảng, LATERAL seq scan mỗi subquery. Cách tránh: index {{(account_id, created_at DESC NULLS LAST, id DESC)}}.

### Trả lời miệng 1 phút
"Lấy giao dịch mới nhất mỗi tài khoản, tôi dùng ROW_NUMBER partition account_id order by created_at DESC NULLS LAST, id DESC rồi lọc rn=1. Tie-break id là bắt buộc vì timestamp có thể trùng. Với tất cả tài khoản, window function + index composite (account_id, created_at DESC NULLS LAST, id DESC) là đủ. Nhưng nếu chỉ cần cho 10 tài khoản trên dashboard, tôi dùng LATERAL join: với mỗi account, subquery LIMIT 1 đọc đúng 1 entry index – không sort, không window function, latency microsecond. Tôi từng tối ưu API dashboard từ 1,2 giây xuống 15 ms bằng cách đổi từ window function sang LATERAL khi client chỉ request 10 account."

### Ví dụ đời thực
Triệu chứng: ứng dụng ngân hàng số (PostgreSQL 15, bảng {{transaction}} 85 triệu dòng, 2,3 triệu account) có API "trạng thái tài khoản" cho dashboard admin. Admin chọn 10 tài khoản, API phải trả giao dịch mới nhất của 10 tài khoản đó. Query cũ dùng window function trên toàn bảng transaction, p95 **1.18 giây**, CPU spike lúc cao điểm. {{EXPLAIN (ANALYZE)}} cho thấy WindowAgg + Sort tiêu tốn 980 ms, đọc 85 triệu dòng.
Điều tra: API chỉ cần 10 account_id từ tham số request. Viết lại bằng LATERAL: {{CROSS JOIN LATERAL (SELECT … ORDER BY created_at DESC NULLS LAST, id DESC LIMIT 1)}}. Với index {{(account_id, created_at DESC NULLS LAST, id DESC)}}, plan cho thấy 10 {{Index Scan}} mỗi cái {{actual time}} 0,04 ms, không Sort, không WindowAgg.
Nguyên nhân gốc: dùng window function cho bài toán "latest per group cho tập nhỏ key" – overkill và ép DB xử lý dữ liệu không cần.
Cách xử lý: đổi sang LATERAL, thêm index composite, set {{enable_nestloop = on}} cho session API (mặc định đã on). Kết quả: p95 **12 ms**, CPU giảm 90%, QA thêm test case 10 account random vào bộ test hiệu năng.

> Senior tip: Bài "latest per group" là câu hỏi phân biệt junior/senior. Junior viết window function cho mọi trường hợp. Senior biết: **"Window function cho all groups, LATERAL cho few groups"**. Khi phỏng vấn, hãy vẽ hai plan: một có Sort + WindowAgg, một chỉ có 10 Index Scan – interviewer sẽ thấy bạn hiểu cost model của PostgreSQL. Và luôn nhớ **NULLS LAST** cho cột timestamp DESC.
`,
  follow: [
    'Tại sao ROW_NUMBER đúng cho "latest per account" mà DENSE_RANK sai?',
    'Khi nào LATERAL bắt đầu chậm hơn window function (ngưỡng số account)?',
    'Làm thế nào nếu cần latest transaction của 10 account KÈM total balance của từng account (cần aggregate) – có dùng được LATERAL không?'
  ],
  tags: ['window function', 'ROW_NUMBER', 'latest per group', 'LATERAL', 'tie-break', 'index seek', 'dashboard']
},
{
  id: 'sql-129',
  topic: 'sql',
  level: 'senior',
  q: 'Phân trang keyset 50 triệu dòng theo {{created_at DESC, status ASC, id DESC}} ({{status}} có thể NULL), có lọc {{amount > 1000}}: bạn viết query trang tiếp và trang trước thế nào, và xử lý NULL cùng filter không nằm trong sort key ra sao?',
  a: `**Tóm tắt:** Keyset pagination dùng **điều kiện WHERE trên khóa sort của dòng cuối trang trước** thay vì OFFSET. Với composite key {{(created_at DESC, status ASC, id DESC)}} có NULL: dùng {{ROW_NUMBER}} hoặc **chuẩn hóa NULL** ({{COALESCE(status, '')}} hoặc {{status IS NULL}} logic) để tạo khóa so sánh deterministic. **Previous page**: đảo ngược thứ tự sort và điều kiện so sánh ({{>}} thay {{<}}), rồi đảo kết quả lại ở ứng dụng. **Filter column ≠ sort column**: keyset chỉ hoạt động khi filter **không loại bỏ** dòng chốt (cursor); nếu filter có thể loại dòng cursor, phải dùng **subquery lấy cursor hợp lệ** hoặc chấp nhận skip/duplicate – không có giải pháp hoàn hảo mà không tốn chi phí.

### Hiểu nhanh
OFFSET giống "đếm 100.000 cuốn sách rồi lấy 20 cuốn tiếp" – chậm vì phải đếm. Keyset giống "nhìn cuốn sách cuối cùng trên kệ, nhớ vị trí nó, lần sau bắt đầu ngay sau nó". Với khóa composite {{(ngày, trạng thái, id)}}, "vị trí" là bộ ba giá trị. NULL trong {{status}} là vấn đề vì {{NULL < 'active'}} là UNKNOWN. Phân trang lùi là "quay ngược xe": sort ngược, so sánh ngược, lấy xong đảo lại. Filter {{amount > 1000}} không nằm trong khóa sort: nếu dòng cursor bị filter loại thì cursor "mất" ⇒ trang bị nhảy.

### Thuật ngữ
- **Keyset pagination / Seek method**: phân trang bằng điều kiện trên khóa sort của dòng cuối trang trước (cursor).
- **Cursor / Bookmark**: giá trị khóa sort của dòng cuối trang (ví dụ {{created_at='2026-01-15', status='pending', id=8821}}).
- **Composite sort key**: khóa sort gồm nhiều cột, thứ tự ưu tiên theo thứ tự khai báo.
- **NULLS FIRST / LAST**: quy ước vị trí NULL khi sort. PostgreSQL mặc định NULLS LAST khi ASC, FIRST khi DESC (tức NULL được coi như lớn nhất).
- **Tight index scan**: index scan chỉ đọc đúng dải cần thiết nhờ điều kiện trên cột dẫn đầu.
- **Filter pushdown**: optimizer đẩy điều kiện filter vào index scan.
- **Cursor drift**: cursor trỏ đến dòng bị filter loại ⇒ trang tiếp theo skip dòng hoặc duplicate.

### Cấu trúc index bắt buộc
Index **phải khớp thứ tự và hướng** sort key: {{CREATE INDEX idx_txn_keyset ON transaction (created_at DESC, status ASC NULLS FIRST, id DESC);}}
- {{status ASC NULLS FIRST}}: NULL về đầu nhóm ASC (để so sánh deterministic).
- Nếu sort {{status ASC NULLS LAST}} thì index cũng phải {{NULLS LAST}}.

### Trang đầu (First Page)
~~~sql
SELECT id, created_at, status, amount
FROM transaction
WHERE amount > 1000
ORDER BY created_at DESC, status ASC NULLS FIRST, id DESC
LIMIT 20;
~~~
Cursor của trang này: dòng cuối cùng trả về, ví dụ {{(created_at='2026-01-15 10:30:00', status='pending', id=8821)}}.

### Trang tiếp (Next Page) – Forward Pagination
So sánh **lexicographic** theo thứ tự sort. Lưu ý: điều kiện này chỉ đúng khi khóa so sánh **không có NULL**; với cột {{status}} nullable phải xử lý NULL riêng (xem mục "Xử lý NULL" bên dưới), nếu không dòng có {{status}} NULL sẽ bị loại sai.
Nếu khóa sort **không có NULL**, viết gọn bằng **tuple comparison** (PostgreSQL, MySQL 8, SQL Server):
~~~sql
SELECT id, created_at, status, amount
FROM transaction
WHERE amount > 1000
  AND (created_at, COALESCE(status, ''), id) < ('2026-01-15 10:30:00', 'pending', 8821)  -- NULL-safe với COALESCE
ORDER BY created_at DESC, status ASC NULLS FIRST, id DESC
LIMIT 20;
~~~
- Tuple comparison **không** tự xử lý NULL theo NULLS FIRST/LAST: gặp phần tử NULL thì kết quả row comparison là UNKNOWN và dòng bị loại. Muốn đúng khi khóa sort có NULL phải **chuẩn hóa NULL** ({{COALESCE(status, '')}}) hoặc viết điều kiện {{IS NULL}} mở rộng. **Quan trọng**: index và ORDER BY phải dùng **cùng NULLS FIRST/LAST** để tuple comparison khớp plan.

### Xử lý NULL trong status (chi tiết)
Sort {{status ASC NULLS FIRST}} nghĩa là NULL là giá trị **nhỏ nhất** về mặt hiển thị. NHƯNG tuple comparison {{('2026-01-15', NULL, 8821) < ('2026-01-15', 'pending', 8821)}} KHÔNG cho TRUE mà cho **UNKNOWN** (vì {{NULL < 'pending'}} là UNKNOWN) ⇒ WHERE loại dòng có status NULL. Vì vậy với cột nullable, tuple comparison thuần **không an toàn**: hãy chuẩn hóa {{COALESCE(status, '')}} (để NULL thành '' – nhỏ nhất, khớp NULLS FIRST) rồi so sánh, hoặc viết điều kiện {{IS NULL}} mở rộng. Khi đã chuẩn hóa thì index/ORDER BY/tuple comparison phải thống nhất.
Nếu dùng {{status ASC NULLS LAST}} thì NULL là lớn nhất ⇒ tuple comparison ngược. Luôn thống nhất giữa index, ORDER BY, và tuple comparison.

### Trang trước (Previous Page) – Backward Pagination
1. **Đảo ngược sort**: {{ORDER BY created_at ASC, status DESC NULLS LAST, id ASC}} (ngược hẳn).
2. **Điều kiện ngược**: {{(created_at, COALESCE(status, ''), id) > cursor}} (dùng cursor của trang **hiện tại** – dòng đầu trang hiện tại).
3. **LIMIT 20**, sau đó **đảo mảng kết quả ở ứng dụng** (Java: {{Collections.reverse(list)}}) để hiển thị đúng thứ tự DESC.

~~~sql
-- Lấy trang trước của trang hiện tại (cursor là dòng ĐẦU trang hiện tại)
SELECT id, created_at, status, amount
FROM transaction
WHERE amount > 1000
  AND (created_at, COALESCE(status, ''), id) > ('2026-01-15 10:30:00', 'pending', 8821)
ORDER BY created_at ASC, status DESC NULLS LAST, id ASC
LIMIT 20;
~~~
Lưu ý: cursor cho previous page là **dòng đầu** trang hiện tại, không phải dòng cuối trang trước.

### Vấn đề Filter Column ≠ Sort Column (amount > 1000)
Keyset pagination giả định **cursor luôn tồn tại** trong tập kết quả sau filter. Nếu filter {{amount > 1000}} loại bỏ dòng cursor:
- **Forward**: cursor bị bỏ qua ⇒ trang tiếp bắt đầu từ dòng **sau** cursor thực ⇒ **skip** các dòng giữa cursor cũ và cursor mới (mất dữ liệu).
- **Backward**: tương tự, duplicate hoặc skip.

~~~text
Dữ liệu sort theo created_at DESC:
A (amount=2000) ← cursor trang 1
B (amount=500)  ← bị filter loại
C (amount=1500)
Trang 2 với cursor A: WHERE ... < A AND amount > 1000 → bỏ qua B, trả C
Kết quả: A, C (mất B – đúng vì B không thỏa filter), NHƯNG nếu client mong đợi "20 dòng mỗi trang" thì trang 2 chỉ có 19 dòng (nếu B là dòng duy nhất bị lọc giữa A và C).
~~~

### Giải pháp thực tế cho Filter ≠ Sort
1. **Chấp nhận trang có số dòng không đều** (không phải 20 dòng chính xác) – đơn giản, phù hợp hầu hết UI.
2. **Subquery lấy cursor hợp lệ**: trước khi query trang tiếp, tìm dòng cuối cùng thỏa filter **trước** cursor cũ (dùng COALESCE cho NULL-safe comparison):
~~~sql
WITH valid_cursor AS (
    SELECT created_at, status, id
    FROM transaction
    WHERE amount > 1000
      AND (created_at, COALESCE(status, ''), id) < ('2026-01-15 10:30:00', 'pending', 8821)
    ORDER BY created_at DESC, status ASC NULLS FIRST, id DESC
    LIMIT 1
)
SELECT t.* FROM transaction t
CROSS JOIN valid_cursor vc
WHERE t.amount > 1000
  AND (t.created_at, COALESCE(t.status, ''), t.id) < (vc.created_at, COALESCE(vc.status, ''), vc.id)
ORDER BY t.created_at DESC, t.status ASC NULLS FIRST, t.id DESC
LIMIT 20;
~~~
Chi phí: 1 index seek thêm mỗi trang (tìm valid cursor). Với 50M dòng, index seek ~0.1 ms – chấp nhận được.

3. **Cursor encode toàn bộ khóa sort + filter**: client gửi cursor kèm điều kiện filter, server validate cursor vẫn thỏa filter trước khi dùng. Nếu không, fallback về subquery trên.

### So sánh OFFSET vs Keyset (50M dòng)
| Chỉ số | OFFSET 1.000.000 LIMIT 20 | Keyset (cursor) |
|---|---|---|
| Dòng quét | 1.000.020 | ~20 (index seek) |
| Thời gian | 2–8 giây | 1–5 ms |
| Memory | Sort 1M dòng | Không sort |
| Consistent | Không (INSERT giữa chen trang) | Có (cursor cố định) |
| Random access | Có (trang 50) | Không (chỉ next/prev) |

### Lỗi hay gặp
1. **Quên NULLS FIRST/LAST trong index**. Triệu chứng: tuple comparison dùng index nhưng sort key khác NULLS ⇒ plan Seq Scan hoặc sai thứ tự. Cách tránh: index, ORDER BY, tuple comparison phải **y hệt** nhau về NULLS.
2. **Dùng OFFSET cho trang sâu**. Triệu chứng: trang 10.000 timeout. Cách tránh: keyset bắt buộc cho dữ liệu lớn.
3. **Previous page dùng cursor sai**. Triệu chứng: previous page trả trang trùng hoặc lệch. Cách tránh: cursor = dòng ĐẦU trang hiện tại, đảo sort + đảo so sánh + đảo kết quả.
4. **Filter loại cursor mà không xử lý**. Triệu chứng: trang nhảy, mất dòng, duplicate. Cách tránh: subquery valid_cursor hoặc chấp nhận trang không đều.
5. **Tuple comparison trên MySQL < 8**. Triệu chứng: syntax error. Cách tránh: viết mở rộng {{WHERE created_at < ... OR (created_at = ... AND ...)}}.

### Trả lời miệng 1 phút
"50 triệu dòng phải dùng keyset pagination. Tôi tạo index (created_at DESC, status ASC NULLS FIRST, id DESC) khớp y hệt ORDER BY. Trang đầu LIMIT 20. Trang tiếp dùng tuple comparison (created_at, COALESCE(status, ''), id) < cursor để NULL-safe. NULL trong status: index và ORDER BY đều NULLS FIRST để tuple comparison đúng. Previous page: đảo sort (ASC/DESC ngược), điều kiện > cursor (cursor là dòng đầu trang hiện tại), LIMIT 20, rồi reverse mảng ở Java. Filter amount > 1000 không nằm trong sort key: nếu cursor bị filter loại thì trang nhảy. Tôi dùng subquery valid_cursor tìm dòng cuối thỏa filter trước cursor cũ – cost 1 index seek, chấp nhận được. OFFSET 1 triệu mất 5 giây, keyset 2 ms."

### Ví dụ đời thực
Triệu chứng: hệ thống log tập trung (PostgreSQL 15, bảng {{event_log}} 52 triệu dòng) có UI xem log với filter {{level = 'ERROR'}} và sort {{created_at DESC, level ASC, id DESC}}. Trang 1 load 120 ms, nhưng trang 500 (OFFSET 10.000) load **6,4 giây**, p95 API 8 giây, CPU PostgreSQL 95% lúc cao điểm. Admin không thể xem log cũ.
Điều tra: {{EXPLAIN (ANALYZE)}} trang 500 cho thấy Seq Scan + Filter + Sort 10.020 dòng, actual time 6.3s. Index {{(created_at DESC, level ASC, id DESC)}} đã có nhưng OFFSET làm mất tác dụng.
Nguyên nhân gốc: dùng OFFSET thay vì keyset pagination; filter {{level}} không nằm trong sort key (level là cột sort thứ 2 nên may mắn vẫn trong index, nhưng filter {{amount}} ví dụ thì không).
Cách xử lý: chuyển sang keyset pagination. Frontend gửi cursor {{created_at, level, id}} thay vì page number. Backend dùng tuple comparison. Với filter {{level = 'ERROR'}} (cùng cột sort), cursor luôn hợp lệ. Thử thêm filter {{source = 'payment'}} (không trong sort key) – phát hiện cursor drift, thêm subquery valid_cursor. Kết quả: trang 500 load **3 ms**, p95 API 8 ms, CPU giảm dưới 10%, UI đổi sang nút "Tải thêm" (infinite scroll) phù hợp keyset.

> Senior tip: Keyset pagination là **bắt buộc** cho bảng > 1 triệu dòng. Khi phỏng vấn, hãy nêu 3 điểm: (1) Index phải khớp y hệt ORDER BY kể cả NULLS FIRST/LAST. (2) Previous page: đảo sort, đảo so sánh, đảo kết quả. (3) Filter column khác sort column: cursor có thể drift – giải pháp thực tế là subquery valid_cursor (1 index seek) hoặc chấp nhận trang không đều. Đừng nói "không thể làm" – production luôn có cách.
`,
  follow: [
    'Tại sao tuple comparison (a, b, c) < (x, y, z) lại đúng cho keyset pagination?',
    'Nếu sort key có 4 cột và filter loại 30% dòng, subquery valid_cursor có tốn kém không?',
    'Làm thế nào để hỗ trợ "nhảy đến trang 50" (random access) với keyset pagination?'
  ],
  tags: ['keyset pagination', 'seek method', 'OFFSET', 'cursor', 'tuple comparison', 'NULLS FIRST', 'backward pagination', 'filter drift', 'large table']
},
{
  id: 'sql-130',
  topic: 'sql',
  level: 'senior',
  q: 'Bảng transaction PostgreSQL partition theo tháng trên {{created_at}}: vì sao PRIMARY KEY phải chứa cột này, và bạn xử lý thế nào (query thiếu {{created_at}}, DETACH partition có FK từ order_items, unique {{(user_id, external_id)}})?',
  a: `**Tóm tắt:** (1) PK phải chứa partition key vì PostgreSQL enforce uniqueness **trong từng partition** (local index); nếu PK không có {{created_at}}, hai dòng cùng {{id}} ở partition khác nhau sẽ không bị chặn ⇒ vi phạm uniqueness toàn cục. (2) Query thiếu {{created_at}} trong WHERE ⇒ **partition pruning thất bại**, planner quét **tất cả partition** (Merge Append / Append) ⇒ chậm gấp số partition lần. (3) Thêm partition: pg_partman tự động hoặc {{CREATE TABLE ... PARTITION OF ... FOR VALUES ...}}. DETACH an toàn: {{SET lock_timeout = '30s'; ALTER TABLE transaction DETACH PARTITION transaction_p2023_01;}}; FK từ order_items tới transaction (PG 12+) phải gồm cả partition key {{(transaction_id, transaction_created_at) -> (id, created_at)}} nên DETACH partition cha khi còn dòng con tham chiếu sẽ bị chặn — phải xử lý dữ liệu con trước; trigger FOR SHARE chỉ là phương án thay thế ở mục (3) khi không muốn mang partition key sang bảng con. (4) Unique constraint không chứa partition key **không được tạo trực tiếp** trên partitioned table. Giải pháp: (a) unique index trên **bảng con** (mỗi partition tự enforce cục bộ – **không** bảo toàn cục bộ), (b) trigger BEFORE INSERT kiểm tra tất cả partition (chậm), (c) **khuyến nghị**: redesign khóa unique thành {{(created_at, user_id, external_id)}} hoặc dùng **central sequence + application-level check** + unique index trên bảng non-partitioned mapping.

### Hiểu nhanh
Partitioning giống chia một sổ cái khổng lồ thành 12 sổ con theo tháng. PK là "mã số duy nhất" – nếu mã số chỉ là {{id}} (tự tăng), sổ tháng 1 có id=1, sổ tháng 2 cũng có id=1 ⇒ trùng mã. Vì vậy PK phải là {{(id, created_at)}} để "mã số + tháng" duy nhất. Query không nói "tháng nào" thì phải lật **tất cả 12 sổ** (pruning thất bại). DETACH tháng cũ: phải chắc chắn không ai đang tham chiếu (FK từ order_items gồm cả partition key sẽ chặn DETACH khi còn dòng con — phải xử lý dữ liệu con trước; nếu dùng trigger thay thế thì dùng lock timeout và FOR SHARE). Unique {{(user_id, external_id)}} không chứa tháng: PostgreSQL cấm tạo unique constraint trên partitioned table nếu không chứa partition key; phải dùng unique index local (mỗi tháng tự lo) hoặc trigger check cross-partition.

### Thuật ngữ
- **Declarative partitioning**: PostgreSQL 10+ syntax {{PARTITION BY RANGE/LIST/HASH}}.
- **Partition key**: cột (hoặc biểu thức) quyết định dòng thuộc partition nào.
- **Partition pruning**: planner loại bỏ partition không cần dựa trên điều kiện WHERE.
- **Local index / Global index**: index gắn liền partition (local) hoặc toàn bảng (global – PostgreSQL **không có** global unique index trên partitioned table).
- **pg_partman**: extension quản lý partition tự động (tạo, detach, retention).
- **FOR SHARE / FOR KEY SHARE**: khoá dòng đọc, cho phép INSERT cùng khóa nhưng chặn DELETE/UPDATE/DETACH.
- **Merge Append / Append**: node plan gộp kết quả từ nhiều partition.
- **Cross-partition uniqueness**: ràng buộc duy nhất vượt qua ranh giới partition.

### (1) PK bắt buộc chứa partition key
PostgreSQL implement partitioned table như một **tập hợp các bảng con** (partition). Mỗi partition có **riêng** index, constraint, trigger. Khi bạn khai báo {{PRIMARY KEY (id, created_at)}} trên bảng cha, PostgreSQL tạo **local PK index** trên từng partition: partition tháng 1 có PK {{(id, created_at)}}, partition tháng 2 cũng vậy. Vì {{created_at}} khác nhau giữa partition, {{id}} có thể trùng giá trị giữa các partition mà vẫn thỏa PK local.
Nếu bạn khai báo {{PRIMARY KEY (id)}} **không có created_at**: PostgreSQL **báo lỗi** ngay lúc {{CREATE TABLE ... PARTITION BY RANGE (created_at)}}: {{ERROR: partition key must be part of primary key}}.
Nguyên nhân: PostgreSQL không có global unique index. Nếu cho phép PK không chứa partition key, hai dòng cùng {{id}} ở hai partition khác nhau sẽ cùng pass local PK check ⇒ vi phạm uniqueness toàn cục.

~~~sql
-- ĐÚNG
CREATE TABLE transaction (
    id bigint GENERATED ALWAYS AS IDENTITY,
    created_at timestamptz NOT NULL,
    user_id bigint NOT NULL,
    amount numeric(18,2) NOT NULL,
    status text NOT NULL,
    PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);
~~~

### (2) Query thiếu điều kiện partition key
~~~sql
-- CHẬM: quét tất cả partition
SELECT * FROM transaction WHERE user_id = 12345;

-- NHANH: partition pruning hoạt động
SELECT * FROM transaction
WHERE created_at >= '2026-01-01' AND created_at < '2026-02-01'
  AND user_id = 12345;
~~~
Plan câu CHẬM: {{Merge Append}} (hoặc {{Append}}) 12 partition → {{Index Scan}} trên mỗi partition user_id → gộp kết quả. Với 24 partition, overhead planner + 24 index seek + gộp.
Plan câu NHANH: Pruning chỉ giữ 1 partition → 1 {{Index Scan}}.
**Luật**: mọi query production **bắt buộc** có điều kiện trên partition key (hoặc partition key trong JOIN condition để partition-wise join).

### (3) Thêm partition & DETACH an toàn (retention)
**Thêm partition tháng mới** (pg_partman khuyến nghị {{premake = 3}}):
~~~sql
-- Tự động bởi pg_partman background worker, hoặc thủ công:
CREATE TABLE transaction_p2026_04 PARTITION OF transaction
    FOR VALUES FROM ('2026-04-01') TO ('2026-05-01');
-- Index khai báo trên bảng cha (partitioned) tự động áp cho partition tạo về sau (PG 11+); pg_partman dùng template table để copy index
CREATE INDEX ON transaction_p2026_04 (user_id, status);
~~~

**DETACH partition cũ** (retention 36 tháng, archive):
~~~sql
BEGIN;
SET LOCAL lock_timeout = '30s';
ALTER TABLE transaction DETACH PARTITION transaction_p2023_01;
COMMIT;
-- Partition detached thành bảng thường, có thể ALTER TABLE ... SET SCHEMA partman_archive;
~~~
- {{lock_timeout}}: tránh DETACH treo vô hạn chờ lock từ trigger FK trên {{order_items}}.

**Trigger FK trên order_items (bảng con tham chiếu transaction)**:
PostgreSQL 12+ **có** FK trỏ vào partitioned table, nhưng FK phải tham chiếu **đủ khóa unique gồm partition key** ({{id, created_at}}). Vì PK ở đây là {{(id, created_at)}}, order_items muốn có FK phải lưu thêm cột {{created_at}} và tham chiếu cả hai; hệ quả là {{DETACH PARTITION}} cha khi còn dòng con tham chiếu sẽ bị chặn — phải xử lý dữ liệu con trước (giống giữ cuốn sổ cũ vì còn phiếu con trỏ vào). Nếu không thêm được cột đó thì dùng trigger dưới đây (phương án thay thế).
~~~sql
CREATE OR REPLACE FUNCTION check_txn_exists()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    -- FOR SHARE: khoá shared lock trên dòng transaction, chặn DETACH partition chứa dòng đó
    PERFORM 1 FROM transaction WHERE id = NEW.transaction_id FOR SHARE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'transaction_id % not found', NEW.transaction_id;
    END IF;
    RETURN NEW;
END $$;

CREATE TRIGGER fk_order_items_txn
BEFORE INSERT OR UPDATE ON order_items
FOR EACH ROW EXECUTE FUNCTION check_txn_exists();
~~~
- {{FOR SHARE}}: khi INSERT order_items, khoá shared lock trên dòng transaction. DETACH partition cần {{AccessExclusiveLock}} trên partition → bị chờ cho {{FOR SHARE}} release → an toàn, không detach nhầm partition đang tham chiếu.
- Nếu DETACH timeout (30s), retry sau maintenance window hoặc dừng ghi order_items tạm thời.

### (4) Unique constraint không chứa partition key
PostgreSQL **cấm** {{CREATE UNIQUE INDEX ... ON partitioned_table}} nếu index không chứa partition key (ERROR: {{unique index on partitioned table must contain partition key}}).

**Giải pháp 1: Unique index local (mỗi partition tự enforce)** – **KHÔNG bảo toàn cục bộ**
~~~sql
CREATE UNIQUE INDEX ON transaction_p2026_01 (user_id, external_id);
CREATE UNIQUE INDEX ON transaction_p2026_02 (user_id, external_id);
-- Lặp cho mọi partition (pg_partman hook auto tạo)
~~~
- Hai dòng {{(user_id=1, external_id='ABC')}} ở partition tháng 1 và tháng 2 **đều pass** local unique check ⇒ **vi phạm nghiệp vụ**.
- Chỉ dùng khi nghiệp vụ chấp nhận "unique trong tháng" (hiếm).

**Giải pháp 2: Trigger BEFORE INSERT check cross-partition** – **CHẬM**
~~~sql
CREATE OR REPLACE FUNCTION check_unique_user_external()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM transaction WHERE user_id = NEW.user_id AND external_id = NEW.external_id) THEN
        RAISE EXCEPTION 'duplicate (user_id, external_id)';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER unique_user_external
BEFORE INSERT ON transaction
FOR EACH ROW EXECUTE FUNCTION check_unique_user_external();
~~~
- {{SELECT 1 FROM transaction ...}} quét **tất cả partition** (Merge Append) ⇒ chậm, không scale.
- Race condition: hai INSERT cùng lúc cùng giá trị → cả hai pass check → duplicate (cần advisory lock hoặc serializable).

**Giải pháp 3 (Khuyến nghị): Redesign khóa unique chứa partition key**
~~~sql
-- Thêm created_at vào unique key: unique trong (tháng, user, external_id)
ALTER TABLE transaction ADD CONSTRAINT uk_txn_user_ext_month UNIQUE (created_at, user_id, external_id);
-- Hoặc: unique trên (user_id, external_id, created_at) – thứ tự cột không quan trọng miễn chứa partition key
~~~
- PostgreSQL cho phép tạo unique constraint **chứa partition key** ⇒ local unique index trên từng partition, **bảo toàn cục bộ** vì partition key khác nhau ⇒ khóa khác nhau.
- Nghiệp vụ: "mỗi user mỗi external_id chỉ được 1 lần **trong cùng tháng**" – thường chấp nhận được.

**Giải pháp 4: Bảng mapping non-partitioned** (central registry)
~~~sql
CREATE TABLE txn_external_id_map (
    user_id bigint NOT NULL,
    external_id text NOT NULL,
    transaction_id bigint NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, external_id)
);
-- Application INSERT vào bảng này TRƯỚC (hoặc CÙNG transaction) với INSERT transaction.
-- Bảng này không partition, có global PK/unique.
~~~
- Đảm bảo uniqueness toàn cục, không phụ thuộc partition.
- Cost: 1 INSERT thêm, quản lý transaction phân tán (hoặc same DB transaction).

### Lỗi hay gặp
1. **Quên created_at trong PK**. Triệu chứng: {{CREATE TABLE}} báo lỗi ngay. Cách tránh: nhớ luật "partition key ∈ PK".
2. **Query thiếu created_at**. Triệu chứng: báo cáo chậm, plan Merge Append 24 partition. Cách tránh: code review bắt buộc có partition key trong WHERE; linter tự động check.
3. **DETACH không có lock_timeout**. Triệu chứng: DETACH treo 10 phút, block autovacuum, pg_partman worker die. Cách tránh: luôn {{SET lock_timeout}}.
4. **Dùng trigger thay thế FK mà không dùng FOR SHARE**. Triệu chứng: DETACH partition đang có order_items tham chiếu thành công, sau đó order_items trỏ vào partition không còn tồn tại (dangling reference). Cách tránh: {{FOR SHARE}} bắt buộc khi đã chọn phương án trigger (hoặc dùng FK hai cột ở mục (3) để DB tự chặn DETACH).
5. **Tự tin unique index local bảo toàn cục bộ**. Triệu chứng: duplicate external_id cross-partition trên production. Cách tránh: redesign unique key chứa partition key hoặc bảng mapping.

### Trả lời miệng 1 phút
"Partition RANGE tháng: PK phải có created_at vì PostgreSQL chỉ có local index, không có global unique index. Query thiếu created_at quét toàn bộ partition – bắt buộc có điều kiện partition key trong WHERE. Thêm partition: pg_partman premake 3. DETACH: SET lock_timeout 30s + ALTER TABLE DETACH PARTITION. FK từ order_items: PG 12+ hỗ trợ FK hai cột (transaction_id, transaction_created_at) -> (id, created_at) — bảng con phải lưu thêm created_at, và DETACH partition cha bị chặn khi còn dòng con tham chiếu nên xử lý dữ liệu con trước; trigger BEFORE INSERT với FOR SHARE chỉ là phương án thay thế khi không muốn mang partition key sang bảng con. Unique (user_id, external_id) không chứa created_at: PostgreSQL cấm unique index trên partitioned table thiếu partition key. Giải pháp khuyến nghị: thêm created_at vào unique key thành (created_at, user_id, external_id) – unique cục bộ nhưng bảo toàn cục bộ nhờ partition key. Hoặc bảng mapping non-partitioned làm central registry."

### Ví dụ đời thực
Triệu chứng: fintech 2,4 tỷ giao dịch, partition RANGE tháng (28 partition). (1) Dev mới tạo báo cáo "tổng giao dịch theo user_id" quên WHERE created_at → query 45 giây, Merge Append 28 partition, temp file 200 GB. (2) DETACH partition tháng 2023-01 không SET lock_timeout, treo 12 phút chờ trigger FK trên order_items (không có FOR SHARE) release, pg_partman worker crash, retention không chạy 3 ngày. (3) Unique (user_id, external_id) chỉ tạo local index trên từng partition → duplicate external_id cross-partition, đối soát phát hiện 17 cặp trùng, mất uy tín đối tác.
Điều tra: (1) Missing partition key trong WHERE. (2) Trigger FK dùng {{SELECT 1 FROM transaction WHERE id = ...}} không FOR SHARE. (3) Hiểu lầm local unique index bảo toàn cục bộ.
Cách xử lý: (1) Thêm linter check partition key trong WHERE, rewrite query. (2) Rewrite trigger FOR SHARE, SET lock_timeout = '30s' cho DETACH, pg_partman config p_post_script tạo sub-partition. (3) Thêm created_at vào unique constraint: {{ALTER TABLE transaction ADD CONSTRAINT uk_user_ext_month UNIQUE (created_at, user_id, external_id);}} – migration 4 tiếng backfill index, 0 duplicate sau đó. Kết quả: báo cáo user_id < 200 ms, DETACH an toàn 0 lỗi, unique cross-partition enforced.

> Senior tip: Partitioning không phải "free lunch". Ba luật sắt: (1) **PK ⊇ partition key**. (2) **Query phải có partition key**. (3) **Unique cross-partition = thêm partition key vào unique key HOẶC bảng mapping riêng**. Về FK: chuẩn production là FK hai cột gồm partition key để DB enforce tự động và chặn DETACH khi còn dòng con tham chiếu (trigger FOR SHARE + lock_timeout chỉ là phương án thay thế khi không muốn mang partition key sang bảng con). Khi phỏng vấn, hãy vẽ sơ đồ: partitioned table + local index + FK hai cột + pg_partman workflow – đó là kiến trúc đã battle-test.
`,
  follow: [
    'Tại sao PostgreSQL không support global unique index trên partitioned table?',
    'pg_partman hook p_post_script để auto tạo index local cho partition mới: ví dụ cụ thể?',
    'Nếu business yêu cầu unique (user_id, external_id) TUYỆT ĐỐI toàn cục (không thêm created_at), bạn sẽ architect thế nào?'
  ],
  tags: ['partitioning', 'RANGE', 'declarative partitioning', 'primary key', 'partition pruning', 'DETACH', 'retention', 'pg_partman', 'foreign key', 'trigger', 'FOR SHARE', 'unique constraint', 'cross-partition uniqueness', 'lock_timeout']
}
 , 
{
  id: 'sql-131',
  topic: 'sql',
  level: 'senior',
  q: 'Báo cáo cần lấy "giao dịch mới nhất của mỗi tài khoản" và "số dư luỹ kế theo thời gian" trong cùng một query. Viết bằng window function thế nào và vì sao phải sort đúng thứ tự?',
  a: `**Tóm tắt:** Dùng {{ROW_NUMBER() OVER (PARTITION BY account_id ORDER BY created_at DESC)}} để lấy giao dịch mới nhất mỗi tài khoản, và {{SUM(amount) OVER (PARTITION BY account_id ORDER BY created_at ROWS UNBOUNDED PRECEDING)}} để tính số dư luỹ kế. Hai window khác nhau có thể đặt trong cùng SELECT; PostgreSQL thực thi sort riêng cho mỗi window.

### Vì sao cần window function
Cách cũ: correlated subquery {{SELECT ... WHERE created_at = (SELECT MAX(created_at) FROM t WHERE account_id = t.account_id)}}. Với 50 triệu dòng, correlated subquery chạy O(n^2) hoặc phải hash; window function làm một lần sort + scan, O(n log n).

### ROW_NUMBER lấy giao dịch mới nhất mỗi tài khoản
~~~sql
WITH ranked AS (
  SELECT t.*,
         ROW_NUMBER() OVER (PARTITION BY account_id ORDER BY created_at DESC, id DESC) AS rn
  FROM transaction t
)
SELECT * FROM ranked WHERE rn = 1;
~~~
- {{PARTITION BY account_id}} chia dữ liệu thành nhóm theo tài khoản; mỗi nhóm sort riêng.
- {{ORDER BY created_at DESC, id DESC}}: nếu hai giao dịch cùng timestamp, id là tie-breaker để kết quả deterministic.
- Tie-breaker quan trọng vì không có nó, thứ tự bản ghi trùng timestamp không xác định → cùng query chạy hai lần có thể trả bản ghi khác.

### SUM OVER số dư luỹ kế
~~~sql
SELECT account_id, created_at, amount,
       SUM(amount) OVER (PARTITION BY account_id ORDER BY created_at ROWS UNBOUNDED PRECEDING) AS running_balance
FROM transaction;
~~~
- {{ORDER BY created_at}} trong frame: default frame là {{RANGE UNBOUNDED PRECEDING TO CURRENT ROW}}, tức là cộng tất cả bản ghi có timestamp <= timestamp hiện tại (gồm cả bản ghi trùng timestamp) → số dư "nhảy" nếu nhiều giao dịch cùng thời điểm.
- Dùng {{ROWS UNBOUNDED PRECEDING}} để cộng theo thứ tự dòng thực sự, mỗi dòng cộng đúng một lần.

### Kết hợp cả hai trong một query
~~~sql
SELECT account_id, created_at, amount,
  ROW_NUMBER() OVER w_latest AS rn,
  SUM(amount) OVER w_running AS running_balance
FROM transaction
WINDOW w_latest AS (PARTITION BY account_id ORDER BY created_at DESC, id DESC),
       w_running AS (PARTITION BY account_id ORDER BY created_at, id ROWS UNBOUNDED PRECEDING);
~~~
- PostgreSQL cho phép định nghĩa window một lần bằng mệnh đề {{WINDOW}} rồi tái sử dụng → plan gọn, tránh sort lặp.

### Khi nào dùng / không dùng
- Dùng khi cần ranking, running total, lag/lead, gap detection.
- Không dùng khi chỉ cần aggregate đơn giản (GROUP BY nhanh hơn).
- Window function không thể xuất hiện trong WHERE trực tiếp → phải bọc CTE/subquery.

### Pitfall production
- Sort lớn trên 50 triệu dòng: {{work_mem}} nhỏ → spill ra disk, chậm 10-100x. Tăng {{work_mem}} cho session hoặc dùng index hỗ trợ sort.
- Partition pruning: nếu bảng partition theo tháng, query không có điều kiện partition key → quét mọi partition.
- Index {{(account_id, created_at)}} giúp sort nhanh hơn và index-only scan nếu covering.

### Ví dụ đời thực
Bảng transaction 60 triệu dòng, report "số dư từng tài khoản mỗi ngày". Trước: correlated subquery chạy 4 phút. Sau: ROW_NUMBER + SUM OVER chạy 18 giây. Tăng {{work_mem}} từ 4MB lên 64MB → 6 giây.

### Trả lời mẫu khi phỏng vấn
Tôi dùng ROW_NUMBER với PARTITION BY account_id và ORDER BY created_at DESC, id DESC để lấy giao dịch mới nhất mỗi tài khoản; id là tie-breaker để kết quả deterministic. Số dư luỹ kế dùng SUM OVER với frame ROWS UNBOUNDED PRECEDING thay vì mặc định RANGE, vì RANGE cộng cả bản ghi trùng timestamp gây nhảy số. Hai window có thể định nghĩa lại bằng mệnh đề WINDOW để tránh sort lặp. Window function không thể dùng trực tiếp trong WHERE nên phải bọc CTE. Production pitfall: sort lớn spill disk nếu work_mem nhỏ, và query không có điều kiện partition key sẽ quét mọi partition. Index (account_id, created_at) giúp index-only scan và sort nhanh.

> Senior tip: Luôn thêm tie-breaker (id) vào ORDER BY của window function và dùng ROWS thay vì RANGE cho running total; hai chi tiết nhỏ này tránh bug "số dư nhảy" và "kết quả không deterministic" trên production.
`,
  follow: ['Vì sao window function không thể xuất hiện trong WHERE và cách bọc CTE?', 'Khi nào nên dùng index để hỗ trợ sort của window function?', 'RANGE vs ROWS frame khác nhau thế nào khi có bản ghi trùng timestamp?'],
  tags: ['window function', 'ROW_NUMBER', 'SUM OVER', 'running total', 'tie-breaker', 'ROWS vs RANGE']
},
{
  id: 'sql-132',
  topic: 'sql',
  level: 'senior',
  q: 'API danh sách giao dịch 50 triệu dòng hỗ trợ sắp xếp tuỳ chọn và lọc theo tài khoản + khoảng thời gian. So sánh OFFSET/LIMIT và keyset pagination, vì sao OFFSET chậm khi trang sâu và khi nào bắt buộc dùng OFFSET?',
  a: `**Tóm tắt:** Keyset pagination (seek method) dùng điều kiện {{WHERE (created_at, id) < (last_created_at, last_id)}} để nhảy trực tiếp tới vị trí, O(log n) với index. OFFSET phải scan và bỏ qua N dòng đầu, O(n) theo độ sâu trang. Trên 50 triệu dòng, OFFSET 200.000 có thể chậm 5-20 giây; keyset pagination giữ < 50ms. OFFSET chỉ bắt buộc khi cần nhảy tới trang bất kỳ (page 47) hoặc sort tuỳ chọn không có cột monotonic.

### Vì sao OFFSET chậm
PostgreSQL thực thi: sort toàn bộ kết quả → scan và bỏ qua OFFSET dòng → trả LIMIT dòng. Chi phí = O(offset + limit) và phải sort nếu không có index phù hợp. Khi offset = 200.000, engine vẫn phải đọc và bỏ 200.000 dòng mỗi request → CPU + I/O tăng tuyến tính với độ sâu trang.

### Keyset pagination (seek method)
~~~sql
-- Trang đầu
SELECT id, account_id, amount, created_at
FROM transaction
WHERE account_id = ?
  AND created_at >= ? AND created_at < ?
ORDER BY created_at DESC, id DESC
LIMIT 20;

-- Trang tiếp: dùng cursor (last_created_at, last_id) từ trang trước
SELECT id, account_id, amount, created_at
FROM transaction
WHERE account_id = ?
  AND created_at >= ? AND created_at < ?
  AND (created_at, id) < (?, ?)   -- tuple comparison
ORDER BY created_at DESC, id DESC
LIMIT 20;
~~~
- Index {{(account_id, created_at DESC, id DESC)}} cho phép index scan trực tiếp tới cursor → O(log n + limit).
- Cursor phải bao gồm toàn bộ cột sort để deterministic.

### So sánh
| Tiêu chí | OFFSET/LIMIT | Keyset |
|---|---|---|
| Trang sâu | O(n) chậm | O(log n) nhanh |
| Nhảy tới trang bất kỳ | Có | Không (chỉ next/prev) |
| Sort tuỳ chọn | Dễ (ORDER BY bất kỳ) | Cần index cho từng sort |
| Tổng số trang | Dễ tính (COUNT) | Khó (phải estimate) |
| Consistency khi data thay đổi | Có thể skip/duplicate | Ổn định hơn |

### Khi nào bắt buộc OFFSET
- UI có "page 1..N" và người dùng nhảy arbitrary page.
- Report cần tổng số bản ghi và trang thứ k.
- Sort theo cột không monotonic (amount) → keyset khó vì cursor phải unique; vẫn làm được nhưng index phức tạp.
- Tập dữ liệu nhỏ (< 1 triệu dòng) → OFFSET đủ nhanh.

### Vì sao sort tuỳ chọn khó với keyset
Nếu user chọn sort theo {{amount DESC}}, cursor phải là {{(amount, id)}} và cần index {{(account_id, amount DESC, id DESC)}}. Mỗi sort option = 1 index → chi phí storage và write. Compromise: chỉ hỗ trợ sort theo created_at (mặc định) và amount (index riêng), còn các sort khác dùng OFFSET với giới hạn depth.

### Ví dụ đời thực
API lịch sử giao dịch: 50 triệu dòng, page size 50. OFFSET 100.000 → 8 giây, CPU 100%. Chuyển keyset: 12ms. Nhưng product yêu cầu "nhảy tới trang 500" → giữ OFFSET cho deep link với cache Redis 30 giây cho count.

### Pitfall production
- Cursor bị tamper: client gửi cursor giả → có thể skip data. Validate cursor bằng HMAC hoặc chỉ cho next/prev.
- Data thay đổi giữa các request: bản ghi mới chèn vào giữa → keyset có thể skip/duplicate. Dùng snapshot (REPEATABLE READ) hoặc chấp nhận eventual consistency.
- Index covering: nếu SELECT thêm cột không có trong index → heap fetch, chậm hơn.

### Trả lời mẫu khi phỏng vấn
OFFSET phải scan và bỏ N dòng đầu, O(offset+limit); trên 50 triệu dòng, offset 200.000 chậm 5-20 giây. Keyset pagination dùng điều kiện tuple (created_at, id) < (cursor) với index phù hợp, O(log n). Cursor phải bao gồm toàn bộ cột sort để deterministic. Bắt buộc dùng OFFSET khi UI cần nhảy arbitrary page, report cần count, hoặc sort theo cột không monotonic. Pitfall: cursor tamper, data thay đổi giữa request, và index không covering. Compromise thực tế: keyset cho infinite scroll, OFFSET có cache cho deep link.

> Senior tip: Thiết kế API phân trang theo "cursor opaque" (encode (created_at, id) bằng base64) thay vì để client thấy raw column; vừa bảo mật vừa cho phép đổi schema sau này.
`,
  follow: ['Vì sao index (account_id, created_at DESC, id DESC) giúp keyset pagination?', 'Làm sao validate cursor để tránh client tamper?', 'Khi data thay đổi giữa các request, keyset pagination có thể skip/duplicate bản ghi không?'],
  tags: ['pagination', 'keyset', 'seek method', 'OFFSET', 'cursor', 'index', 'performance']
},
{
  id: 'sql-133',
  topic: 'sql',
  level: 'lead',
  q: 'Partition bảng transaction theo tháng trong PostgreSQL: lợi ích, cạm bẫy (unique key, query không có điều kiện partition, cross-partition join) và chiến lược maintenance (pg_partman, DETACH/ATTACH)?',
  a: `**Tóm tắt:** Declarative partitioning (RANGE trên created_at) chia bảng lớn thành partition nhỏ → partition pruning giảm I/O, VACUUM/analyze nhanh hơn, retention dễ (DETACH + DROP), index nhỏ hơn. Cạm bẫy: primary key/unique phải bao gồm partition key; query không có điều kiện partition key → quét mọi partition; foreign key từ bảng khác tới partitioned table (PG 12+) phải gồm cả partition key; cross-partition join tốn kém. Maintenance dùng pg_partman để tự tạo partition và pg_cron để DETACH partition cũ.

### Vì sao partition
Bảng 2 tỷ dòng: VACUUM mất hàng giờ, index bloat, backup lâu, query full scan chậm. Partition theo tháng: mỗi partition ~ 50-100 triệu dòng, VACUUM nhanh, index nhỏ, có thể drop partition cũ thay vì DELETE (instant).

### Declarative partitioning
~~~sql
CREATE TABLE transaction (
  id BIGSERIAL,
  account_id BIGINT NOT NULL,
  amount NUMERIC(18,2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (id, created_at)   -- PK phải bao gồm partition key
) PARTITION BY RANGE (created_at);

CREATE TABLE transaction_2026_01 PARTITION OF transaction
  FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');
CREATE TABLE transaction_2026_02 PARTITION OF transaction
  FOR VALUES FROM ('2026-02-01') TO ('2026-03-01');
~~~
- {{PARTITION BY RANGE (created_at)}}: PostgreSQL tự route INSERT vào partition đúng theo giá trị.
- Primary key phải bao gồm partition key (created_at) → global unique không được hỗ trợ trực tiếp.

### Partition pruning
~~~sql
EXPLAIN SELECT * FROM transaction WHERE created_at >= '2026-01-01' AND created_at < '2026-02-01';
~~~
Plan chỉ scan partition_2026_01. Nếu query không có điều kiện created_at → quét mọi partition → chậm như bảng gốc. Đây là cạm bẫy số 1: developer viết {{WHERE account_id = ?}} mà quên khoảng thời gian → full scan.

### Cạm bẫy unique key
- Unique constraint phải bao gồm partition key: {{UNIQUE (id, created_at)}} OK, {{UNIQUE (id)}} không OK vì id có thể trùng giữa partition.
- Nếu cần global unique (email, external_id), phải dùng sequence global + check constraint hoặc bảng riêng lưu unique key.
- Foreign key (khóa ngoại — ràng buộc "dòng con chỉ được trỏ tới dòng cha có thật", VD mỗi dòng con phải thuộc một giao dịch tồn tại): từ PostgreSQL 12 **cả hai chiều đều được hỗ trợ**. FK **từ** partitioned table **tới** bảng thường hoạt động như bảng thường. FK **tới** partitioned table (từ bảng thường hoặc từ bảng partitioned khác) cũng được hỗ trợ, nhưng cột được tham chiếu phải là unique/PK **chứa partition key** (VD {{(id, created_at)}}) nên FK phải gồm đủ các cột đó — {{FOREIGN KEY (transaction_id, transaction_created_at) REFERENCES transaction (id, created_at)}}; bảng con phải lưu thêm bản sao {{created_at}}. Hệ quả: {{DETACH PARTITION}} cha khi còn dòng con tham chiếu sẽ bị chặn — phải xử lý dữ liệu con trước.

### Cross-partition join
- Join giữa transaction (partitioned) và account (non-partitioned) → planner có thể partition-wise join nếu cả hai partition cùng key, nhưng thường không → hash join trên toàn bộ.
- Partition-wise join yêu cầu cả hai bảng partition cùng scheme và GUC {{enable_partitionwise_join = on}}.
- Query aggregate trên nhiều partition: planner có thể parallel scan từng partition.

### Maintenance
- Tạo partition trước: pg_partman tự tạo partition theo lịch (premake 3 tháng) và detach partition cũ.
- Retention: {{CALL partman.run_maintenance_proc()}} hoặc cron job DETACH partition cũ → bảng nhỏ hơn, VACUUM nhanh.
~~~sql
ALTER TABLE transaction DETACH PARTITION transaction_2024_01 CONCURRENTLY;
DROP TABLE transaction_2024_01;
~~~
- DETACH CONCURRENTLY (PG 14+) không lock bảng chính → zero downtime.
- ATTACH partition cho data cũ: {{ALTER TABLE transaction ATTACH PARTITION ... FOR VALUES ...}} yêu cầu constraint check → có thể chậm trên partition lớn; dùng {{NOT VALID}} rồi VALIDATE sau.

### Ví dụ đời thực
Bảng transaction 2.4 tỷ dòng, query theo tháng: trước partition 45 giây (full scan), sau partition pruning 0.3 giây. VACUUM trước: 6 giờ; sau: 12 phút mỗi partition. Retention: drop partition cũ thay vì DELETE 100 triệu dòng (instant vs 2 giờ).

### Pitfall production
- Query không có điều kiện partition key → quét mọi partition (EXPLAIN để kiểm tra).
- Unique key global không được hỗ trợ → phải thiết kế lại schema.
- Too many partitions (> 1000) → planner overhead lớn, planning time tăng.
- Default partition: nếu có partition default, pruning không loại bỏ được → partition pruning fail.
- Foreign key và trigger trên partitioned table: trigger chạy trên từng partition, có thể chậm.

### Trả lời mẫu khi phỏng vấn
Partition theo RANGE(created_at) chia bảng lớn thành partition nhỏ, partition pruning giảm I/O khi query có điều kiện partition key, VACUUM nhanh, retention dễ bằng DETACH+DROP. Cạm bẫy: PK/unique phải bao gồm partition key nên global unique không được hỗ trợ trực tiếp; query không có điều kiện partition key quét mọi partition; foreign key và cross-partition join tốn kém. Maintenance dùng pg_partman tự tạo partition và DETACH partition cũ với CONCURRENTLY để zero downtime. Production pitfall: quá nhiều partition tăng planning time, default partition làm pruning fail, trigger chạy trên từng partition chậm. Luôn kiểm tra EXPLAIN để đảm bảo pruning hoạt động.

> Senior tip: Luôn thêm điều kiện partition key vào mọi query nóng và kiểm tra EXPLAIN cho "Partitions selected"; nếu thấy "All" thì partition chưa pruning được — thường do implicit cast hoặc function trên cột partition.
`,
  follow: ['Vì sao primary key phải bao gồm partition key trong declarative partitioning?', 'Làm sao kiểm tra partition pruning có hoạt động trong EXPLAIN?', 'Khi nào nên dùng pg_partman thay vì tự viết cron job?'],
  tags: ['partitioning', 'declarative partitioning', 'partition pruning', 'pg_partman', 'DETACH', 'unique constraint', 'maintenance']
},
{
  id: 'sql-134',
  topic: 'sql',
  level: 'senior',
  q: 'Frame {{ROWS}}/{{RANGE}}/{{GROUPS}} và {{EXCLUDE}} trong window function khác nhau thế nào? Cho ví dụ số dư lũy kế và trung bình 5 giao dịch gần nhất không tính hiện tại, vì sao frame mặc định gây sai im lặng?',
  a: `**Tóm tắt:** Frame (khung cửa sổ) quyết định "những dòng nào" mà hàm aggregate được phép nhìn thấy ở mỗi dòng. {{ROWS}} đếm theo **số dòng vật lý**, {{RANGE}} gộp các dòng **cùng giá trị ORDER BY** (peer rows) nên coi chúng như một vị trí, {{GROUPS}} đếm theo **nhóm giá trị trùng** (mỗi mốc giá trị là một nhóm). {{EXCLUDE}} loại bớt dòng khỏi frame: {{EXCLUDE CURRENT ROW}}, {{EXCLUDE GROUP}}, {{EXCLUDE TIES}}, {{EXCLUDE NO OTHERS}}. Bẫy kinh điển: khi có ORDER BY mà không ghi frame, mặc định là {{RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW}} → nếu nhiều giao dịch cùng timestamp thì số dư luỹ kế bị cộng dồn nhiều lần, **sai im lặng** vì câu query vẫn chạy bình thường.

### Hiểu nhanh (giải thích thuật ngữ từ đầu)
- **Frame (khung cửa sổ)**: tập dòng "liên quan" tới dòng hiện tại. Ví dụ "10 dòng phía trước", "từ đầu bảng tới dòng này", "cả nhóm".
- **Peer rows (dòng ngang hàng)**: những dòng có **cùng giá trị** ở cột ORDER BY. RANGE coi mọi peer là "cùng vị trí".
- **ROWS**: đếm như đánh số ghế trong rạp hát — ghế 1, 2, 3, mỗi ghế một người.
- **RANGE**: gom theo điểm số — ai cùng 8 điểm thì đứng cùng "bậc", không phân biệt người.
- **GROUPS**: giống RANGE nhưng **đếm theo bậc điểm** — bậc 8 là nhóm 1, bậc 7 là nhóm 2, bất kể mỗi bậc có bao nhiêu người. Yêu cầu PostgreSQL 17+.
- **EXCLUDE**: khi bạn muốn cộng cả nhóm nhưng **trừ chính dòng hiện tại** ra (ví dụ "trung bình của những người khác").

### Cơ chế từng bước — vì sao mặc định hay sai
1. Khi câu SELECT có {{ORDER BY}} mà không viết {{ROWS}}/{{RANGE}}, PostgreSQL tự dùng {{RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW}}.
2. RANGE kéo vào frame **mọi dòng có created_at <= hiện tại**, gồm cả các peer cùng timestamp.
3. Nếu 3 giao dịch cùng giây, cả 3 cùng "nhìn thấy" nhau → tại thời điểm đó số dư bị cộng 3 lần.
4. Sửa: ghi rõ {{ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW}} → mỗi dòng cộng đúng một lần theo thứ tự vật lý, cộng thêm tie-break {{id}} để thứ tự xác định.

### Ví dụ frame bằng số liệu
~~~text
account 7, sắp theo created_at ASC, id ASC
id=98  t=09:00  amount=100
id=99  t=10:00  amount=50
id=100 t=10:00  amount=20   <- id 99 và 100 CÙNG timestamp 10:00

ROWS  running: 100, 150, 170      (mỗi dòng cộng 1 lần, đúng)
RANGE running: 100, 170, 170      (99 và 100 là peer -> cùng ra 170, SAI)
~~~

### 1. Số dư luỹ kế đúng (ROWS + tie-break)
~~~sql
SELECT id, created_at, amount,
  SUM(amount) OVER (PARTITION BY account_id ORDER BY created_at, id
                    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS balance
FROM transaction;
~~~

### 2. Trung bình 5 giao dịch gần nhất KHÔNG tính hiện tại
Kết thúc frame ở {{1 PRECEDING}} để loại dòng hiện tại:
~~~sql
SELECT id, amount,
  AVG(amount) OVER (PARTITION BY account_id ORDER BY created_at, id
                    ROWS BETWEEN 5 PRECEDING AND 1 PRECEDING) AS avg_prev_5
FROM transaction;
~~~
Cách tương đương dùng EXCLUDE (giữ phạm vi tới CURRENT ROW nhưng trừ chính nó):
~~~sql
AVG(amount) OVER (PARTITION BY account_id ORDER BY created_at, id
                  ROWS BETWEEN 5 PRECEDING AND CURRENT ROW EXCLUDE CURRENT ROW)
~~~

### 3. GROUPS — đếm theo nhóm giá trị
~~~sql
-- Đếm số MỐC thời gian khác nhau đã xuất hiện (không phải số dòng)
COUNT(*) OVER (PARTITION BY account_id ORDER BY created_at
               GROUPS BETWEEN 3 PRECEDING AND CURRENT ROW) AS ts_marks_seen
~~~
{{GROUPS 3 PRECEDING}} nghĩa là 3 **nhóm giá trị** created_at trước, bất kể mỗi nhóm có 1 hay 100 dòng.

### Bảng so sánh frame
| Frame | Đơn vị đếm | Khi nào dùng |
|---|---|---|
| {{ROWS n PRECEDING}} | số dòng vật lý | trung bình N giao dịch, running total |
| {{RANGE INTERVAL '10 min' PRECEDING}} | khoảng giá trị thời gian | cửa sổ 10 phút, 30 ngày (xử lý ngày thiếu) |
| {{GROUPS n PRECEDING}} | số nhóm giá trị | "3 mốc thời gian gần nhất" |
| {{EXCLUDE CURRENT ROW}} | loại dòng hiện tại | thống kê "trước khi có giao dịch này" |

### Lỗi hay gặp
- **Bỏ frame, dùng mặc định RANGE** → sai số dư khi trùng timestamp, không có lỗi SQL.
- **Dùng ROWS cho cửa sổ thời gian** → "5 dòng" có thể trải 5 phút hoặc 5 tháng.
- **EXCLUDE chỉ có từ PostgreSQL 11+**; MySQL không hỗ trợ EXCLUDE.
- **GROUPS với ORDER BY NULL**: NULL tạo thành một nhóm riêng, dễ gây đếm lệch.
- **Thiếu tie-break id**: peer rows kéo nhau, kết quả không xác định giữa hai lần chạy.

### Ví dụ đời thực
Hệ thống ví điện tử (PostgreSQL 15, bảng {{transaction}} 60 triệu dòng) chạy báo cáo số dư cuối ngày bằng {{SUM(amount) OVER (PARTITION BY account_id ORDER BY created_at)}} — không ghi frame. Khi cổng thanh toán retry một giao dịch, hai dòng cùng mili-giây xuất hiện; số dư cuối ngày của 214 tài khoản **lệch 1.200.000 VND** so với sổ ledger. EXPLAIN không báo gì (kết quả sai im lặng). Điều tra: so sánh từng dòng với ledger, thấy đúng các mốc có timestamp trùng. Sửa sang {{ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW}} kèm {{ORDER BY created_at, id}}, đối soát lại: khớp ledger 100%, 0 sai lệch trong 30 ngày sau đó.

### Trả lời mẫu khi phỏng vấn
"Frame quyết định tập dòng mà hàm aggregate nhìn thấy. ROWS đếm theo số dòng vật lý, RANGE gộp các dòng cùng giá trị ORDER BY thành một vị trí, còn GROUPS đếm theo nhóm giá trị trùng. Mặc định khi có ORDER BY là RANGE UNBOUNDED PRECEDING AND CURRENT ROW, nên khi hai giao dịch cùng timestamp, số dư luỹ kế bị cộng dồn nhiều lần — sai im lặng, EXPLAIN không báo. Tôi luôn ghi rõ ROWS cho running balance và thêm tie-break id để kết quả xác định. Khi cần 'trung bình N giao dịch trước, không tính hiện tại', tôi dùng ROWS BETWEEN N PRECEDING AND 1 PRECEDING hoặc EXCLUDE CURRENT ROW. RANGE INTERVAL dùng cho cửa sổ thời gian vì tự xử lý ngày thiếu dữ liệu. EXCLUDE chỉ có PostgreSQL 11+. Trên production tôi từng sửa lệch số dư hơn một triệu đồng do dùng frame mặc định, và từ đó luôn đối soát với ledger."

> Senior tip: interviewer hay hỏi "ROWS hay RANGE?" để xem bạn có hiểu peer rows. Câu trả lời an toàn: mặc định là RANGE, và mặc định đó là cái bẫy — luôn viết frame tường minh. Với tiền tệ, sai số do frame không nổ ra lỗi, chỉ lệch số dư, nên phải có job đối soát định kỳ với ledger.

  `,

  follow: [
    'EXCLUDE GROUP và EXCLUDE TIES khác nhau thế nào khi có 3 dòng cùng timestamp?',
    'GROUPS frame dùng được với ORDER BY kiểu text hoặc NULL không, và kết quả ra sao?',
    'Làm sao tối ưu câu SUM OVER ROWS trên bảng 50 triệu dòng (index, work_mem, partition)?'
  ],
  tags: ['window function', 'frame clause', 'ROWS', 'RANGE', 'GROUPS', 'EXCLUDE', 'running balance', 'peer rows', 'PostgreSQL']
},
{
  id: 'sql-135',
  topic: 'sql',
  level: 'senior',
  q: 'Keyset pagination không nhảy trang tuỳ ý, nhưng UI cần nút đến trang 50 trên bảng 50 triệu dòng. Thiết kế landmark kết hợp keyset thế nào, chi phí maintenance ra sao, và trade-off với OFFSET/keyset thuần?',
  a: `**Tóm tắt:** Tạo bảng {{txn_landmark}} lưu **khoá sort** (created_at, id) tại mỗi mốc 1000 dòng — một "index thưa" (sparse index) chỉ lưu 1/1000 dòng. Muốn tới trang 50 (dòng thứ ~1000), tra landmark của block gần nhất phía trước (1 index seek) rồi chạy keyset tiến thêm tối đa 1000 dòng. Chi phí nhảy trang thành {{O(block + page)}} thay vì {{O(offset)}} của OFFSET. Trade-off: thêm 1 bảng nhỏ + một job cập nhật landmark, đổi lại nhảy trang nhanh và vẫn dùng được index.

### Hiểu nhanh
- **Landmark (mốc đánh dấu)**: như cái bookmark "trang 1000 bắt đầu ở giao dịch (t=..., id=...)".
- **Sparse index (index thưa)**: chỉ lưu 1/1000 dòng nên rất nhẹ, khác index đầy đủ lưu mọi dòng.
- **OFFSET thuần**: phải đếm từ dòng đầu → càng sâu càng chậm.
- **Keyset thuần**: chỉ next/prev → không nhảy được.
- **Hybrid landmark + keyset**: landmark cho "nhảy gần đúng", keyset cho "đi nốt quãng còn lại".

### Cơ chế từng bước
1. Landmark lưu các dòng (block_no, created_at, id) trong đó id là id của **dòng đầu mỗi block 1000** (theo thứ tự created_at DESC, id DESC).
2. Muốn trang 50, pageSize 20 → vị trí dòng đích = (50-1)*20 = 980. Block = 980 / 1000 = 0 → dùng landmark block 0, keyset tiến thêm 980 dòng. Nếu trang lớn hơn, chọn block lớn nhất mà <= vị trí đích.
3. Chạy keyset từ mốc landmark: {{WHERE (created_at, id) < (lm.created_at, lm.id) ORDER BY created_at DESC, id DESC LIMIT skip + pageSize}} rồi bỏ {{skip}} dòng đầu ở ứng dụng (hoặc dùng OFFSET nhỏ trong block).
4. Kết quả: 1 index seek vào landmark + đọc tối đa 1000 dòng → nhanh gần như trang đầu.

### DDL bảng landmark
~~~sql
CREATE TABLE txn_landmark (
  block_no   bigint PRIMARY KEY,
  created_at timestamptz NOT NULL,
  id         bigint NOT NULL
);

-- Nạp landmark theo lô (append-only, id tăng dần)
WITH numbered AS (
    SELECT created_at, id,
           row_number() OVER (ORDER BY created_at DESC, id DESC) AS rn
    FROM (SELECT created_at, id FROM transaction
          ORDER BY created_at DESC, id DESC LIMIT 1000000) s
)
INSERT INTO txn_landmark (block_no, created_at, id)
SELECT (rn - 1) / 1000, created_at, id
FROM numbered
WHERE (rn - 1) % 1000 = 0
ON CONFLICT (block_no) DO NOTHING;
~~~

### Java minh hoạ (JdbcTemplate)
~~~java
List<Row> jumpTo(int page, int size) {
  long target = (long) (page - 1) * size;          // vị trí dòng đích
  long block  = target / 1000;                      // block landmark
  long skip   = target % 1000;                       // offset nhỏ trong block
  Landmark lm = jdbc.queryForObject(
      "SELECT created_at, id FROM txn_landmark WHERE block_no = ?",
      (rs, i) -> new Landmark(rs.getTimestamp(1), rs.getLong(2)), block);
  return jdbc.query(
      "SELECT id, amount, created_at FROM transaction " +
      "WHERE (created_at, id) < (?, ?) " +
      "ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?",
      (rs, i) -> new Row(rs.getLong(1), rs.getLong(2), rs.getTimestamp(3)),
      lm.createdAt, lm.id, size, skip);             // skip < 1000, rẻ
}
~~~

### Trade-off
| Cách | Nhảy trang tuỳ ý | Chi phí trang sâu | Maintenance |
|---|---|---|---|
| OFFSET | Có | {{O(offset)}} rất chậm | Không |
| Keyset thuần | Không | {{O(log n)}} | Không |
| Landmark + keyset | Gần đúng (lệch <= 1 block) | {{O(block + page)}} | Job cập nhật landmark |

### Chi phí maintenance
- Landmark của các block cũ **ổn định** (dữ liệu append-only), chỉ block mới nhất thay đổi → cập nhật landmark mỗi 15–60 phút là đủ.
- Landmark lệch/lỗi (dòng đã archive) → validate, nếu mốc không tồn tại thì lùi về block gần nhất còn hiệu lực.
- Chọn {{block}} = 1000: lớn hơn (100k) thì vẫn chậm; nhỏ hơn (10) thì bảng landmark phình to.

### Lỗi hay gặp
- **Landmark không có tie-break id** → hai dòng cùng timestamp, nhảy sai vị trí.
- **Không validate landmark** khi dữ liệu cũ bị DETACH/archive → query rỗng, trang trắng.
- **Dùng OFFSET lớn trong block** → mất hết lợi ích, quay về chậm như OFFSET.
- **Cập nhật landmark toàn bảng mỗi lần** → tốn I/O; chỉ nên nạp phần dữ liệu mới.

### Ví dụ đời thực
Bảng {{transaction}} 50 triệu dòng, admin cần "đến trang 2.000". OFFSET bỏ 40.000 dòng mất **3,2 giây**, CPU DB 90% khi bot cào dữ liệu. Đội thêm bảng {{txn_landmark}} block 1000 và hàm {{jumpTo}}: tra landmark block ~2000 (1 index seek) + keyset 1000 dòng → **45 ms**. Job cập nhật landmark chạy mỗi 15 phút. Kết quả: CPU giờ cao điểm giảm 18%, không còn timeout trang sâu, mà vẫn giữ next/prev mượt.

### Trả lời mẫu khi phỏng vấn
"Keyset thuần không nhảy trang tuỳ ý, nên tôi dùng hybrid với bảng landmark — một sparse index lưu khoá sort (created_at, id) mỗi 1000 dòng. Muốn tới trang N, tôi tra landmark của block gần nhất phía trước bằng một index seek, rồi chạy keyset tiến thêm tối đa 1000 dòng. Chi phí thành O(block + page) thay vì O(offset), nên trang 2.000 trên 50 triệu dòng còn khoảng 45 ms thay vì 3 giây. Landmark của block cũ ổn định vì dữ liệu append-only, chỉ cần cập nhật block mới mỗi 15 phút. Trade-off là thêm một bảng nhỏ và một job maintenance, đổi lại vừa nhanh vừa dùng được index. Tôi luôn validate landmark khi dữ liệu bị archive và thêm tie-break id để không nhảy sai khi trùng timestamp."

> Senior tip: landmark là cách "lén" mang random access vào keyset mà không phá tính ổn định. Khi phỏng vấn, hãy nói rõ nó **không cho nhảy chính xác tuyệt đối** — nếu product cần chính xác từng trang thì quay về OFFSET trên tập nhỏ hoặc materialized view; landmark dành cho "đến khoảng trang N" là đủ.

  `,

  follow: [
    'Block size 1000 có phải luôn tối ưu không, và làm sao chọn block size theo tỉ lệ đọc/ghi?',
    'Khi dữ liệu bị DETACH partition cũ, landmark trỏ tới id đã archive thì xử lý thế nào?',
    'Landmark cập nhật đồng thời với backfill: làm sao tránh landmark cũ làm nhảy sai trang?'
  ],
  tags: ['keyset pagination', 'landmark', 'sparse index', 'OFFSET', 'random access', 'hybrid', 'PostgreSQL', 'performance']
},
{
  id: 'sql-136',
  topic: 'sql',
  level: 'lead',
  q: 'Bảng transaction 2 tỷ dòng đã partition theo tháng nhưng nhiều query nóng vẫn quét mọi partition. Vì sao partition pruning thất bại, và bạn phát hiện bằng {{EXPLAIN}}, phòng ngừa thế nào?',
  a: `**Tóm tắt:** Pruning chỉ hoạt động khi planner **chứng minh được** điều kiện WHERE loại trừ trọn vẹn một partition. Thất bại phổ biến: (1) hàm/ép kiểu trên created_at ({{date_trunc}}, {{::date}}) khiến planner không prune; (2) {{OR}} nối nhánh không prune; (3) bind parameter ở {{generic plan}} khiến planner không biết giá trị; (4) tồn tại {{DEFAULT}} partition nên planner buộc xét; (5) điều kiện nằm trong subquery/join không pushdown. Phát hiện bằng {{EXPLAIN}}: dòng {{Partitions selected: All}} thay vì con số. Phòng ngừa: viết range literal trên cột thô, bỏ default partition, thêm linter bắt buộc partition key trong mọi query nóng.

### Hiểu nhanh
- **Partition pruning (lược bỏ phân vùng)**: planner bỏ qua các partition không thể chứa dòng kết quả. Giống "chỉ lật sổ tháng 3 thay vì lật cả 12 sổ".
- **Generic plan (kế hoạch dùng chung)**: kế hoạch tái sử dụng cho mọi giá trị bind; planner không biết {{created_at = $1}} ứng với tháng nào nên không prune.
- **Default partition (phân vùng mặc định)**: sổ "chưa phân loại" chứa dòng lạc; planner buộc phải xét vì dòng cần tìm có thể nằm đó.

### Các nguyên nhân (cơ chế và vì sao)
1. **Hàm trên cột partition**: {{WHERE date_trunc('month', created_at) = '2026-03-01'}}. Planner không prune vì phải tính hàm cho từng dòng. Sửa: {{created_at >= '2026-03-01' AND created_at < '2026-04-01'}}.
2. **Ép kiểu (cast)**: {{created_at::date = '2026-03-01'}}. Cast phá khả năng prune. So sánh trực tiếp trên cột {{timestamptz}} thô.
3. **Điều kiện OR**: {{WHERE created_at = X OR status = 'A'}}. Nhánh {{status}} không prune → quét mọi partition. Tách thành {{UNION ALL}} hai nhánh.
4. **Bind + generic plan**: {{created_at = $1}} với plan generic → planner không prune. Dùng literal, hoặc tắt generic cho query đó.
5. **Default partition**: nếu tồn tại, planner không loại được nó. Cân nhắc bỏ default, bắt buộc INSERT rơi đúng range.
6. **Subquery / JOIN**: điều kiện partition nằm trong subquery hoặc điều kiện join không được pushdown xuống từng partition.

### EXPLAIN phát hiện
~~~text
-- SAI: quét mọi partition
Append (actual rows=...)
  -> Seq Scan on transaction_2026_01 ...
  -> Seq Scan on transaction_2026_02 ...
  -> Seq Scan on transaction_2026_03 ...
  (Partitions selected: All)

-- ĐÚNG: chỉ 1 partition
Append
  -> Index Scan on transaction_2026_03 ...
  (Partitions selected: 1 of 28)
~~~

### Phòng ngừa ở mức quy trình
- **Linter rule**: mọi câu truy vấn vào {{transaction}} phải có range literal trên {{created_at}}; chặn {{date_trunc}}/{{::date}} trên cột partition.
- **Bỏ default partition** nếu nghiệp vụ cho phép; nếu buộc phải có, giám sát số dòng trong default.
- **Đưa điều kiện partition vào cả nhánh JOIN** để planner prune từng bên.
- **Review EXPLAIN** trong CI cho các query nóng, fail nếu {{Partitions selected: All}}.

### Lỗi hay gặp
- **Viết {{WHERE created_at >= now() - interval '7 days'}}**: prune được, nhưng {{now()}} ổn định trong câu lệnh — OK; hãy tránh bọc hàm quanh cột.
- **Dùng {{IN}} danh sách tháng**: prune được nếu literal; không prune nếu là subquery.
- **Tin rằng partition tự prune**: luôn kiểm tra EXPLAIN, đừng suy đoán.

### Ví dụ đời thực
Fintech 2 tỷ giao dịch, 28 partition tháng. 30% query nóng dùng {{date_trunc('month', created_at)}} và một {{DEFAULT}} partition chứa 4 triệu dòng lạc → {{Partitions selected: All}}, p95 **12 giây**, CPU DB 100% giờ cao điểm. Điều tra bằng EXPLAIN thấy mọi query đều quét 28 partition. Xử lý: viết lại thành range literal {{created_at >= :from AND created_at < :to}}, chuyển 4 triệu dòng default về đúng partition rồi DROP default, thêm linter chặn hàm trên cột partition. Kết quả: prune còn 1 partition, p95 **180 ms**, planning time giảm 40%, CPU giờ cao điểm còn 35%.

### Trả lời mẫu khi phỏng vấn
"Partition pruning chỉ chạy khi planner chứng minh được điều kiện loại trừ cả partition. Trong thực tế nó thất bại vì năm lý do: hàm hoặc ép kiểu trên cột partition như date_trunc hay ::date; điều kiện OR có nhánh không prune; bind parameter ở generic plan; sự tồn tại của default partition; và điều kiện nằm trong subquery không pushdown. Tôi phát hiện bằng EXPLAIN — nếu thấy 'Partitions selected: All' thay vì một con số thì pruning đã hỏng. Phòng ngừa: viết range literal trên cột thô, bỏ default partition, đưa điều kiện partition vào cả hai nhánh join, và thêm linter trong CI bắt buộc mọi query nóng có partition key. Tôi từng sửa p95 từ 12 giây xuống 180 ms chỉ bằng cách viết lại date_trunc thành range literal và dọn default partition."

> Senior tip: "partition xong vẫn chậm" gần như luôn là pruning thất bại, không phải do partition. Câu hỏi knockout là "làm sao bạn biết pruning chạy?" — đáp án: EXPLAIN, tìm dòng "Partitions selected". Và nhớ: default partition là con dao hai lưỡi, nó cứu INSERT lạc nhưng giết pruning.

  `,

  follow: [
    'Vì sao now() trong điều kiện vẫn prune được còn date_trunc(created_at) thì không?',
    'DEFAULT partition giúp INSERT không lỗi nhưng hại pruning: khi nào nên bỏ, khi nào nên giữ?',
    'Làm sao viết linter/CI check bắt buộc partition key mà không chặn nhầm query admin?'
  ],
  tags: ['partitioning', 'partition pruning', 'EXPLAIN', 'generic plan', 'default partition', 'date_trunc', 'implicit cast', 'PostgreSQL', 'lead']
},
{
  id: 'sql-137',
  topic: 'sql',
  level: 'mid',
  q: 'Transaction là gì, và ACID (Atomicity, Consistency, Isolation, Durability) có nghĩa là gì? Hãy giải thích bằng ví dụ chuyển tiền giữa hai tài khoản ngân hàng.',
  a: `**Tóm tắt:** Transaction là một nhóm các thao tác đọc/ghi dữ liệu được coi như **một đơn vị duy nhất**: hoặc hoàn thành tất cả (commit), hoặc hủy bỏ hoàn toàn (rollback), không có chuyện làm nửa chừng. ACID là 4 tiêu chí đảm bảo transaction an toàn: **Atomicity** (vô phân chia – tất cả hoặc không gì cả), **Consistency** (tính nhất quán – dữ liệu luôn thoả mọi quy tắc ràng buộc), **Isolation** (độc lập – các transaction chạy song song không nhìn thấy tác động chưa commit của nhau), **Durability** (bền vững – dữ liệu đã commit sẽ không bị mất ngay cả khi máy mất điện).

### Hiểu nhanh
Hãy tưởng tượng bạn chuyển 1 triệu VND từ tài khoản A sang tài khoản B qua ứng dụng ngân hàng. Nếu không có transaction, có thể xảy ra: tiền đã trừ ở A nhưng ứng dụng bị treo trước khi cộng ở B ⇒ tiền biến mất ở không gian. Với transaction, việc \"trừ A\" và \"cộng B\" được gói thành một đơn vị: hoặc cả hai thành công, hoặc cả hai hủy bỏ ⇒ số tiền tổng cộng trong hệ thống không bao giờ thay đổi do lỗi hệ thống.

### Thuật ngữ
- **Transaction (giao dịch)**: nhóm các thao tác database được xử lý như một đơn vị duy nhất.
- **Commit**: xác nhận và lưu vĩnh viễn mọi thay đổi của transaction.
- **Rollback**: hủy bỏ hoàn toàn, đưa database về trạng thái trước khi transaction bắt đầu.
- **ACID**: 4 tiêu chí Atomicity, Consistency, Isolation, Durability.
- **Atomicity (vô phân chia)**: tất cả thành công, hoặc không có gì xảy ra.
- **Consistency (tính nhất quán)**: dữ liệu luôn thoả mọi ràng buộc (khóa chính, kiểm tra số dư…).
- **Isolation (độc lập)**: transaction khác không thấy dữ liệu chưa commit của bạn.
- **Durability (bền vững)**: sau khi commit, dữ liệu được ghi vào đĩa, không mất khi máy hỏng.
- **Log ghi trước (WAL – Write Ahead Logging)**: PostgreSQL ghi thay đổi vào nhật ký trước khi viết dữ liệu thực, dùng để khôi phục sau sự cố.
- **2PC (Two-Phase Commit)**: giao thức đảm bảo nhiều database cùng commit hoặc cùng hủy, dùng trong hệ thống phân tán.

### Ví dụ chuyển tiền (tính toán từng bước)
Bảng account(id, owner, balance). Chuyển 1.000.000 VND từ id=1 sang id=2.

~~~sql
BEGIN;                          -- bắt đầu transaction
UPDATE account SET balance = balance - 1000000 WHERE id = 1;   -- trừ tiền tại A
UPDATE account SET balance = balance + 1000000 WHERE id = 2;   -- cộng tiền tại B
COMMIT;                         -- lưu vĩnh viễn nếu cả hai đều thành công
~~~

Nếu lệnh thứ hai bị lỗi (ví dụ id=2 không tồn tại), chạy {{ROLLBACK}}: lệnh thứ nhất cũng bị hoãn ⇒ tiền không bị trừ ở A.

~~~text
Trước: A=5.000.000, B=2.000.000  (tổng = 7.000.000)
Sau commit: A=4.000.000, B=3.000.000  (tổng vẫn = 7.000.000 ✓)
Nếu rollback: A=5.000.000, B=2.000.000  (giữ nguyên, không mất tiền)
~~~

### Chi tiết 4 chữ cái ACID

**A – Atomicity (vô phân chia)**
Transaction giống một chiếc túi:nil bạn mang tới siêu thị: hoặc túi đầy hàng và bạn thanh toán hết, hoặc túi rỗng và bạn bỏ ra ngoài. Database không cho phép \"nửa túi\". Nếu ứng dụng bị treo, điện áp mất, hoặc lệnh SQL thứ hai lỗi, database tự động rollback hoàn toàn.
- Ví dụ sai nếu thiếu atomicity: trừ tiền tại A rồi ứng dụng crash trước khi cộng B ⇒ tiền mất 1 triệu.

**C – Consistency (tính nhất quán)**
Mọi ràng buộc của database phải luôn đúng trước và sau transaction. Ví dụ: cột balance có CHECK (balance >= 0) ⇒ không thể giao dịch làm số dư âm. Nếu transaction vi phạm, database từ chối commit.
- Ví dụ: chuyển 5 triệu khi tài khoản chỉ còn 2 triệu ⇒ CHECK thất bại ⇒ rollback.

**I – Isolation (độc lập)**
Khi hai transaction chạy cùng lúc, mỗi transaction nhìn thấy database như thể mình là người duy nhất đang vận hành. Dữ liệu chưa commit của transaction này không hiển thị cho transaction kia.
- Ví dụ: hai giao dịch cùng chuyển tiền từ tài khoản A cùng lúc. Nếu không có isolation, cả hai đều đọc số dư cũ 5 triệu, cả hai trừ 1 triệu, kết quả A còn 4 triệu thay vì 3 triệu (lost update).

**D – Durability (bền vững)**
Sau khi nhận thông báo COMMIT thành công, dữ liệu đã được ghi vào lưu trữ bền vững (đĩa). Ngay cả khi máy chủ bị mất điện ngay sau đó, dữ liệu vẫn còn khi khởi động lại.
- PostgreSQL dùng WAL: ghi nhật ký thay đổi trước, rồi mới cập nhật dữ liệu chính. Sau sự cố, Postgre replay WAL để khôi phục.
- Ví dụ: ngân hàng nhận \"giao dịch thành công\" từ ứng dụng di động, sau đó máy chủ hỏng ⇒ khi khôi phục, giao dịch đó vẫn được ghi nhận.

### Cấp độ isolation (để biết thêm)
PostgreSQL mặc định là **Read Committed**: mỗi câu lệnh chỉ nhìn thấy dữ liệu đã commit trước khi câu lệnh bắt đầu. Các cấp độ cao hơn (Repeatable Read, Serializable) ngăn được các hiện tượng đọc lại không đồng nhất nhưng tốn hiệu năng hơn. Mid-level cần nắm rõ Read Committed là đủ, biết có các cấp độ khác để tránh nhầm lẫn khi đọc code team.

### Lỗi hay gặp
1. **Quên BEGIN/COMMIT**: mỗi câu SQL chạy riêng (autocommit) ⇒ trừ tiền A thành công, cộng B lỗi ⇒ tiền bị mất.
2. **Giao dịch quá lâu**: giữ lock nhiều dòng trong nhiều giây ⇒ các transaction khác bị chờ, hệ thống treo giờ cao điểm. Cách xử lý: chia thành các transaction ngắn, xử lý nghiệp vụ phức tạp ngoài database.
3. **Tin rằng ứng dụng tự rollback khi crash**: không, database sẽ rollback transaction còn dang, nhưng logic nghiệp vụ (ví dụ email đã gửi) cần bù đắp riêng (saga/outbox pattern).

### Trả lời miệng 1 phút
"Transaction là nhóm các thao tác database được xử lý như một đơn vị duy nhất: hoặc thành công tất cả (commit), hoặc hủy bỏ hoàn toàn (rollback), không có việc làm nửa chừng. ACID gồm 4 tiêu chí: Atomicity đảm bảo tất cả hoặc không gì cả; Consistency đảm bảo dữ liệu luôn thoả mọi quy tắc ràng buộc như số dư không âm; Isolation đảm bảo các transaction chạy song song không nhìn thấy dữ liệu chưa commit của nhau; Durability đảm bảo dữ liệu đã commit được ghi vào đĩa, không bị mất khi máy hỏng. Ví dụ chuyển tiền: trừ tài khoản A và cộng tài khoản B phải được gói trong một transaction, nếu bước nào bị lỗi thì toàn bộ hủy bỏ, số tiền tổng cộng trong hệ thống không bao giờ thay đổi do lỗi hệ thống."

### Ví dụ đời thực
Triệu chứng: ứng dụng thanh toán (PostgreSQL 14, bảng {{account}}) có khiếu nại khách hàng \"tiền bị trừ nhưng ví điện tử chưa cộng\" vào khoảng 2h sáng, khi hệ thống chạy việc định kỳ đồng bộ số dư. Không có lỗi 500, giao diện ứng dụng vẫn bình thường.
Điều tra: xem log ứng dụng thấy luồng code trừ tiền ở bảng {{transaction}} rồi gọi API cộng ví; nếu API chậm hết thời gian, code ném exception nhưng **không gọi rollback** ⇒ tiền đã bị trừ ở CSDL nhưng chưa cộng ví. Xem pg_stat_activity thấy nhiều transaction idle in transaction giữ lâu.
Nguyên nhân gốc: thiếu transaction bao quanh hai thao tác \"trừ tiền + cộng ví\"; khi API chậm, transaction bị treo và tiền bị kẹt ở nửa chừng.
Cách xử lý: gói hai thao tác vào {{BEGIN … COMMIT}}; nếu bất kỳ bước nào thất bại thì {{ROLLBACK}} hoàn toàn; thêm yêu cầu API cộng ví phải idempotent (chạy lại không bị công hai lần) để retry an toàn. Sau khi sửa, số khiếu nại \"tiền bị kẹt\" giảm xuống 0 trong tháng sau.

### Trả lời mẫu khi phỏng vấn
"Transaction là nhóm các thao tác database được xử lý như một đơn vị duy nhất: hoặc thành công tất cả (commit), hoặc hủy bỏ hoàn toàn (rollback), không có việc làm nửa chừng. ACID gồm Atomicity (tất cả hoặc không gì cả), Consistency (dữ liệu luôn thoả các ràng buộc), Isolation (các transaction song song không nhìn thấy dữ liệu chưa commit của nhau), Durability (dữ liệu đã commit được ghi vào đĩa, không mất khi máy hỏng). Ví dụ chuyển tiền giữa hai tài khoản: trừ tài khoản A và cộng tài khoản B phải được gói trong một transaction, nếu bước cộng lỗi thì toàn bộ hủy bỏ, số tiền tổng cộng không thay đổi. PostgreSQL đảm bảo durabilty bằng WAL – ghi nhật ký trước khi cập nhật dữ liệu chính."

> Mid tip: câu trả lời tốt không chỉ liệt kê 4 chữ cái ACID, mà phải gắn từng chữ vào **hệ quả thực tế** nếu thiếu chữ đó (tiền bị mất, số dư sai, transaction khác thấy dữ liệu mid-way, dữ liệu biến mất sau mất điện). Nói thêm "PostgreSQL mặc định Read Committed" là điểm cộng cho vị trí mid.

`,
  follow: [
    'Vì sao cần cả Atomicity và Durability – thiếu một trong hai sẽ xảy ra gì?',
    'Read Committed là gì, và khác Repeatable Read ra sao?'
  ],
  tags: ['transaction', 'ACID', 'commit', 'rollback', 'isolation', 'durability', 'core']
},
{
  id: 'sql-138',
  topic: 'sql',
  level: 'mid',
  q: 'Index (chỉ mục) trong database là gì, và tại sao một số query dùng hàm hoặc LIKE "%x%" thì không dùng được index? Giải thích bằng ví dụ sách và mục lục.',
  a: `**Tóm tắt:** Index là cấu trúc dữ liệu riêng (thường là B-tree) giúp database tìm hàng theo cột mà không phải quét toàn bộ bảng, giống mục lục sách giúp bạn tìm trang theo từ khóa. Index hiệu quả khi điều kiện trong WHERE là **cột thô** so sánh với giá trị cố định (ví dụ {{id = 10}}). Nếu bạn bọc cột trong hàm ({{date_trunc('month', created_at)}}) hoặc viết LIKE bắt đầu bằng ký tự wildcard ({{LIKE '%x%'}}), database không thể duyệt mục lục theo thứ tự ⇒ phải quét toàn bộ bảng (Seq Scan), query chậm hơn rất nhiều.

### Hiểu nhanh
Hình dung bạn mua một cuốn sách giáo khoa 500 trang và muốn tìm trang nói về \"transaction\". Nếu sách có **mục lục**, bạn chỉ cần tra từ khóa → thấy trang → lật trực tiếp, không cần đọc từng trang từ đầu. Index trong database chính là mục lục đó: database sắp xếp các giá trị cột theo thứ tự và lưu địa chỉ trang chứa hàng. Nếu bạn không có mục lục, bạn phải đọc mỗi trang từ trang 1 đến trang 500 ⇒ đó là Seq Scan (quét toàn bộ bảng).

### Thuật ngữ
- **Index (chỉ mục)**: cấu trúc dữ liệu riêng giúp database tìm hàng nhanh theo cột, không cần đọc toàn bộ bảng.
- **B-tree**: loại index phổ biến nhất, lưu giá trị theo thứ tự tăng dần, tìm kiếm theo nhị phân (banyak nhánh, ít lần đọc đĩa).
- **Seq Scan (quét trật tự)**: database đọc bảng từ đầu đến cuối, kiểm tra từng hàng.
- **Index Scan**: database dùng index để tìm chỉ những hàng khớp, sau đó đọc trang dữ liệu tương ứng.
- **Index Only Scan**: database trả kết quả chỉ bằng index, không cần đọc bảng.
- **SARGable (có thể dùng index)**: điều kiện viết theo dạng index có thể hiểu (cột thô so sánh giá trị).
- **Wildcard**: ký tự %% hoặc _ trong LIKE đại diện cho một hoặc nhiều ký tự bất kỳ.

### Cơ chế B-tree bằng ví dụ mục lục
Giả sử mục lục sách có các mục: A–C, D–G, H–L, M–R, S–Z. Bạn muốn tìm từ \"Transaction\":
1. Xem mục M–R (vì T nằm trong khoảng) ⇒ bỏ qua nửa đầu sách.
2. Trong phần M–R, xem trang con M–P, Q–R ⇒ chọn Q–R.
3. Tiếp tục chia đôi đến khi tìm được trang chính xác.
Mỗi bước bạn loại bỏ khoảng nửa số trang còn lại ⇒ tìm nhanh thay vì đọc 500 trang.

Database làm tương tự với cột {{created_at}} hoặc {{id}}: index lưu các giá trị theo thứ tự, nên khi WHERE {{id = 10}} database đi thẳng đến nhánh chứa 10.

### Khi index DÙNG được (SARGable)
~~~sql
-- Dùng được index trên cột created_at
SELECT * FROM orders WHERE created_at >= '2026-03-01' AND created_at < '2026-04-01';

-- Dùng được index trên cột status
SELECT * FROM orders WHERE status = 'SHIPPED';

-- Dùng được index (LIKE đầu chuỗi)
SELECT * FROM products WHERE name LIKE 'iPhone%';
~~~

### Khi index KHÔNG dùng được

**1. Bọc cột trong hàm**
~~~sql
-- SAI: hàm date_trunc 'beng' cột, database không biết giá trị thô
SELECT * FROM orders WHERE date_trunc('month', created_at) = DATE '2026-03-01';
~~~
Vì sao: index lưu giá trị thô của {{created_at}}, không lưu \"tháng của created_at\". Để kiểm tra điều này, database phải tính date_trunc cho **mỗi hàng** rồi mới so sánh ⇒ phải quét toàn bộ bảng.
Cách sửa: viết điều kiện trên cột thô, dùng khoảng nửa mở:
~~~sql
-- ĐÚNG: dùng được index
SELECT * FROM orders
WHERE created_at >= TIMESTAMP '2026-03-01 00:00:00'
  AND created_at <  TIMESTAMP '2026-04-01 00:00:00';
~~~

**2. LIKE bắt đầu bằng %%**
~~~sql
-- SAI: không dùng index trên cột name
SELECT * FROM products WHERE name LIKE '%iPhone%';
~~~
Vì sao: %% ở đầu nghĩa là \"có thể có bất kỳ ký tự nào trước\". Mục lục chỉ giúp tìm từ đầu chuỗi (ví dụ \"iPhone...\") chứ không giúp tìm từ giữa hoặc cuối (ví dụ \"...iPhone...\"). Database phải kiểm tra từng hàng.
Cách sửa: nếu chỉ cần tìm từ đầu, dùng {{LIKE 'iPhone%'}}. Nếu thực sự cần tìm toàn văn, hãy dùng công cụ tìm kiếm chuyên biệt (Full-Text Search, Elasticsearch) thay vì LIKE.

**3. Ép kiểu ngầm (implicit cast)**
~~~sql
-- SAI nếu cột là INTEGER và bạn truyền chuỗi: database ép cột sang text
SELECT * FROM orders WHERE id = '10';
~~~
Vì sao: ép kiểu trên cột làm index không dùng được. Luôn truyền giá trị đúng kiểu (integer không nháy đơn).

### Ví dụ số liệu (giả định)
Bảng {{orders}} 1 triệu hàng, có index trên {{created_at}}.
- Câu dùng index: **5 ms**, đọc 50 trang index + 100 trang dữ liệu.
- Câu dùng {{date_trunc}} trên cột: **2 400 ms**, đọc toàn bộ 1 triệu hàng (Seq Scan).

### Lỗi hay gặp
1. **Viết {{WHERE YEAR(created_at) = 2026}}** ⇒ không dùng index, chậm trên bảng lớn. Cách sửa: dùng khoảng {{created_at >= '2026-01-01' AND created_at < '2027-01-01'}}.
2. **Viết {{LIKE '%search%'}} cho tìm kiếm sản phẩm** ⇒ quét toàn bộ bảng, làm chậm trang chủ khi dữ liệu tăng. Cách sửa: dùng Full-Text Search hoặc giới hạn tìm theo đầu chuỗi.
3. **Tạo quá nhiều index** ⇒ mỗi INSERT/UPDATE phải cập nhật mọi index, làm chậm ghi. Cách tạo: chỉ index cho các cột thường dùng trong WHERE, JOIN, ORDER BY.
4. **Quên rằng index giúp đọc nhưng làm chậm ghi** ⇒ bảng ghi nhiều (log, sự kiện) nên giữ ít index.

### Trả lời miệng 1 phút
"Index trong database giống mục lục sách: giúp tìm hàng theo cột mà không cần đọc toàn bộ bảng. Index phổ biến nhất là B-tree, lưu giá trị theo thứ tự để tìm kiếm nhị phân. Index chỉ hiệu quả khi điều kiện WHERE là cột thô so sánh với giá trị cố định, như id = 10 hoặc created_at trong một khoảng. Nếu bạn bọc cột trong hàm (ví dụ date_trunc trên created_at) hoặc viết LIKE bắt đầu bằng %% (ví dụ '%iPhone%'), database không thể dùng mục lục vì giá trị trong index là giá trị thô, không phải giá trị sau hàm ⇒ phải quét toàn bộ bảng. Cách sửa là viết điều kiện trên cột thô, dùng khoảng nửa mở cho thời gian, và chỉ dùng LIKE '%chuỗi%' khi tìm kiếm từ đầu chuỗi; tìm kiếm giữa chuỗi nên dùng công cụ tìm kiếm toàn văn."

### Ví dụ đời thực
Triệu chứng: trang tìm kiếm đơn hàng (PostgreSQL 15, bảng {{orders}} 3 triệu dòng) có bộ lọc theo tháng; sau khi đơn hàng tăng gấp 3, p95 API tăng từ 120 ms lên 3,8 giây, CPU DB tới 90%.
Điều tra: xem slow query log, chạy {{EXPLAIN (ANALYZE)}} thấy câu truy vấn dùng {{date_trunc('month', created_at) = DATE '2026-03-01'}} có plan "Seq Scan" và actual time 3,6 giây, đọc 3 triệu hàng. Mặc dù có index trên {{created_at}} nhưng hàm làm index không dùng được.
Nguyên nhân gốc: bọc cột {{created_at}} trong hàm ⇒ index không áp dụng ⇒ Seq Scan toàn bảng.
Cách xử lý: viết lại thành {{created_at >= TIMESTAMP '2026-03-01 00:00:00' AND created_at < TIMESTAMP '2026-04-01 00:00:00'}}. Kết quả: plan đổi thành Index Scan, actual time xuống còn 18 ms, CPU giờ cao điểm giảm từ 90% về 35%.

### Trả lời mẫu khi phỏng vấn
"Index là cấu trúc dữ liệu riêng (thường là B-tree) giúp database tìm hàng theo cột mà không phải đọc toàn bộ bảng, giống mục lục sách. Index hiệu quả khi điều kiện WHERE là cột thô so sánh giá trị cố định. Nếu bọc cột trong hàm như date_trunc hoặc viết LIKE bắt đầu bằng %%, database không thể duyệt mục lục theo thứ tự ⇒ phải quét toàn bộ bảng (Seq Scan). Cách sửa là viết điều kiện trên cột thô, dùng khoảng nửa mở cho thời gian, và chỉ dùng LIKE đầu chuỗi; tìm kiếm giữa chuỗi nên dùng Full-Text Search. Tôi từng sửa API tìm đơn hàng từ 3,8 giây xuống 18 ms bằng cách bỏ hàm date_trunc ra khỏi WHERE."

> Mid tip: khi phỏng vấn, hãy nhấn mạnh **index chỉ giúp đọc, làm chậm ghi**. Nếu bảng ghi nhiều (log, sự kiện) thì tạo ít index, chỉ cho cột thực sự cần tìm. Và luôn kèm ví dụ số thực (ms before/after) nếu có – điều này khiến câu trả lời đi từ lý thuyết sang kinh nghiệm thực tế.

`,
  follow: [
    'Vì sao LIKE "%x%" không dùng index nhưng LIKE "x%" thì dùng được?',
    'Tạo quá nhiều index có vấn đề gì không?'
  ],
  tags: ['index', 'B-tree', 'SARGable', 'LIKE', 'function', 'Seq Scan', 'core']
},
{
  id: 'sql-139',
  topic: 'sql',
  level: 'mid',
  q: 'INNER JOIN và LEFT JOIN khác nhau thế nào? Hãy giải thích bằng ví dụ 2 bảng nhỏ (khách hàng và đơn hàng), và nêu lỗi sai thường gặp khi dùng LEFT JOIN.',
  a: `**Tóm tắt:** {{INNER JOIN}} chỉ giữ các hàng có khớp ở **cả hai** bảng; {{LEFT JOIN}} giữ **tất cả** hàng bảng trái, và nếu không tìm hàng khớp ở bảng phải thì các cột bảng phải sẽ là NULL. Ví dụ: danh sách khách hàng kèm đơn hàng – INNER JOIN chỉ cho khách đã mua, LEFT JOIN cho tất cả khách (khách chưa mua thì cột đơn hàng là NULL). Lỗi phổ biến: đặt điều kiện lọc cột bảng phải ở {{WHERE}} thì LEFT JOIN bị biến thành INNER JOIN, làm mất khách chưa có đơn.

### Hiểu nhanh
Hình dung bạn có hai sổ: sổ khách hàng (tên, số điện thoại) và sổ đơn hàng (mã đơn, khách mua, số tiền). INNER JOIN giống việc bạn lấy từng trang sổ khách hàng, tra sổ đơn hàng, và chỉ ghi lại khách **có ít nhất một đơn** ⇒ khách chưa mua bị mất đi. LEFT JOIN giống việc bạn lấy **mọi** trang sổ khách hàng, tra sổ đơn hàng, nếu không tìm đơn nào thì vẫn ghi tên khách, cột đơn hàng để trống (NULL) ⇒ không khách nào bị bỏ lỡ.

### Thuật ngữ
- **INNER JOIN**: chỉ giữ hàng có khớp ở cả hai bảng theo điều kiện ON.
- **LEFT JOIN (outer join)**: giữ mọi hàng bảng trái; bảng phải trả NULL nếu không khớp.
- **NULL**: giá trị \"chưa có / không xác định\"; LEFT JOIN sinh NULL ở cột bảng phải khi không có hàng khớp.
- **Row explosion (nhân dòng)**: một khách có 3 đơn ⇒ sau JOIN ra 3 dòng, nhất là khi join thêm bảng thứ ba.
- **Cartesian product (tích cartesian)**: JOIN không có điều kiện ON ⇒ mỗi hàng bảng trái ghép với **mọi** hàng bảng phải, số dòng explosión.

### Ví dụ 2 bảng nhỏ
Bảng {{customers}}:

| id | full_name | phone |
|---|---|---|
| 1 | Nguyễn Văn A | 0901111111 |
| 2 | Trần Thị B | 0902222222 |
| 3 | Lê Văn C | 0903333333 |

Bảng {{orders}}:

| id | customer_id | amount | status |
|---|---|---|---|
| 101 | 1 | 500000 | SHIPPED |
| 102 | 1 | 1200000 | DELIVERED |
| 103 | 2 | 300000 | PENDING |

Khách id=3 (Lê Văn C) chưa có đơn hàng.

INNER JOIN:
~~~sql
SELECT c.full_name, o.amount, o.status
FROM customers c
INNER JOIN orders o ON o.customer_id = c.id;
~~~
Kết quả (chỉ khách đã mua):
| full_name | amount | status |
|---|---|---|
| Nguyễn Văn A | 500000 | SHIPPED |
| Nguyễn Văn A | 1200000 | DELIVERED |
| Trần Thị B | 300000 | PENDING |
(Lê Văn C biến mất)

LEFT JOIN:
~~~sql
SELECT c.full_name, o.amount, o.status
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id;
~~~
Kết quả (tất cả khách, chưa mua là NULL):
| full_name | amount | status |
|---|---|---|
| Nguyễn Văn A | 500000 | SHIPPED |
| Nguyễn Văn A | 1200000 | DELIVERED |
| Trần Thị B | 300000 | PENDING |
| Lê Văn C | NULL | NULL |

### Khi dùng cái nào
- Dùng **INNER JOIN** khi bạn chỉ quan tâm đến những đối tượng có liên kết (ví dụ danh sách khách **đã từng đặt hàng**, muốn xem chi tiết đơn).
- Dùng **LEFT JOIN** khi muốn xem **tất cả** đối tượng chủ thể và kèm theo thông tin liên kết nếu có (ví dụ danh sách **tất cả khách**, đánh dấu ai chưa mua để equipe chăm sóc gọi điện).

### Lỗi sai thường gặp
1. **Đặt điều kiện cột bảng phải ở WHERE ⇒ biến LEFT JOIN thành INNER JOIN**
~~~sql
-- SAI: muốn tất cả khách, nhưng o.amount > 1000000 ở WHERE làm khách chưa mua (amount NULL) bị loại
SELECT c.full_name, o.amount
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.amount > 1000000;
~~~
Vì so sánh {{NULL > 1000000}} là UNKNOWN ⇒ dòng bị loại ⇒ khách Lê Văn C biến mất.
Cách sửa: di chuyển điều kiện vào {{ON}} (nếu muốn giữ khách chưa mua) hoặc dùng NOT EXISTS / IS NULL cho khách chưa mua:
~~~sql
-- ĐÚNG: điều kiện vào ON, khách chưa mua vẫn giữ (amount NULL)
SELECT c.full_name, o.amount
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id AND o.amount > 1000000;
~~~

2. **Quên rằng LEFT JOIN sinh NULL ⇒ xử lý sai NULL ở ứng dụng**
Mã Java đọc {{o.amount}} có thể null ⇒ NullPointerException nếu không kiểm tra. Luôn dùng {{COALESCE(o.amount, 0)}} hoặc kiểm tra null ở Java.

3. **JOIN nhiều bảng ⇒ nhân dòng**
Khách A có 3 đơn và 2 thẻ thanh toán ⇒ JOIN đơn và thẻ ra 6 dòng. Nếu bạn dùng {{COUNT(*)}} để đếm đơn hàng, kết quả sai. Cách sửa: đếm trước trong subquery riêng, hoặc dùng {{COUNT(DISTINCT o.id)}}.

4. **JOIN thiếu điều kiện ON ⇒ tích cartesian**
~~~sql
SELECT * FROM customers, orders;   -- mỗi khách ghép mỗi đơn, số dòng = 3 × 3 = 9
~~~
Luôn ghi rõ {{ON}} (hoặc {{USING}}) để tránh explosion.

### Trả lời miệng 1 phút
"INNER JOIN chỉ giữ hàng có khớp ở cả hai bảng, còn LEFT JOIN giữ tất cả hàng bảng trái và nếu không tìm hàng khớp ở bảng phải thì các cột bảng phải là NULL. Ví dụ danh sách khách hàng kèm đơn hàng: INNER JOIN chỉ cho khách đã mua, LEFT JOIN cho tất cả khách (khách chưa mua thì cột đơn hàng là NULL). Lỗi hay gặp là đặt điều kiện lọc cột bảng phải ở WHERE – điều đó biến LEFT JOIN thành INNER JOIN, làm mất khách chưa có đơn; điều kiện đó phải đặt vào ON. Một lưu ý khác là LEFT JOIN sinh NULL nên code Java phải xử lý null, và JOIN nhiều bảng có thể nhân dòng, làm sai kết quả COUNT."

### Ví dụ đời thực
Triệu chứng: trang quản trị khách hàng (PostgreSQL 14, bảng {{customers}} 200.000 dòng, {{orders}} 1,5 triệu dòng) có nút \"Xuất Excel tất cả khách kèm đơn hàng gần nhất\"; sau khi dữ liệu tăng, file Excel bị trùng khách (một khách xuất 5 dòng vì có 5 đơn) và một số khách biến mất khỏi báo cáo.
Điều tra: code dùng {{INNER JOIN orders}} ⇒ khách chưa mua bị mất; sau đó đổi sang {{LEFT JOIN}} nhưng đặt {{WHERE o.created_at >= ...}} ở ngoài ⇒ khách có đơn nhưng đơn cũ bị loại, cũng biến mất. Xem dữ liệu xuất thấy một khách xuất nhiều dòng do một khách có nhiều đơn.
Nguyên nhân gốc: dùng INNER JOIN cho báo cáo cần tất cả khách, và đặt điều kiện thời gian ở WHERE thay vì ON ⇒ LEFT JOIN bị hỏng, không khớp yêu cầu \"tất cả khách\".
Cách xử lý: dùng {{LEFT JOIN}} và đưa điều kiện {{o.created_at}} vào {{ON}}; nếu chỉ muốn một đơn gần nhất per khách, dùng {{DISTINCT ON (c.id)}} hay window function {{ROW_NUMBER}} ở subquery. Kết quả báo cáo đúng 200.000 dòng, mỗi khách một dòng (hoặc NULL nếu chưa mua).

### Trả lời mẫu khi phỏng vấn
"INNER JOIN chỉ giữ hàng có khớp ở cả hai bảng, còn LEFT JOIN giữ tất cả hàng bảng trái và nếu không tìm hàng khớp ở bảng phải thì các cột bảng phải là NULL. Ví dụ danh sách khách hàng kèm đơn hàng: INNER JOIN chỉ cho khách đã mua, LEFT JOIN cho tất cả khách (khách chưa mua thì cột đơn hàng là NULL). Lỗi hay gặp là đặt điều kiện lọc cột bảng phải ở WHERE – điều đó biến LEFT JOIN thành INNER JOIN, làm mất khách chưa có đơn; điều kiện đó phải đặt vào ON. Một lưu ý khác là LEFT JOIN sinh NULL nên code Java phải xử lý null, và JOIN nhiều bảng có thể nhân dòng, làm sai kết quả COUNT."

> Mid tip: câu hỏi JOIN là câu hỏi cơ bản nhưng interviewer thường seguito \"vậy LEFT JOIN với điều kiện WHERE trên bảng phải thì ra sao?\" – hãy trả lời confidently: \"nó biến thành INNER JOIN, vì NULL không thoả điều kiện WHERE, trừ khi bạn đặt điều kiện vào ON\". Đó là điểm phân biệt giữa người chỉ biết cú pháp và người đã viết SQL production.

`,
  follow: [
    'Vì sao đặt điều kiện cột bảng phải ở WHERE biến LEFT JOIN thành INNER JOIN?',
    'LEFT JOIN nhiều bảng có thể nhân dòng: bạn xử lý COUNT thế nào?'
  ],
  tags: ['JOIN', 'INNER JOIN', 'LEFT JOIN', 'NULL', 'core']
},
{
  id: 'sql-140',
  topic: 'sql',
  level: 'mid',
  q: 'EXPLAIN ANALYZE là gì, và bạn đọc kết quả như thế nào? Hãy giải thích Seq Scan, Index Scan, rows, cost và actual time bằng ví dụ cụ thể.',
  a: `**Tóm tắt:** {{EXPLAIN}} cho database \"dự đoán\" kế hoạch thực thi (plan) mà không chạy query; {{EXPLAIN ANALYZE}} chạy thực sự và in ra thời gian thực. Kết quả quan trọng nhất là **tên node** (Seq Scan, Index Scan…), **rows** (số hàng dự kiến vs thực tế) và **actual time** (thời gian thực milliseconds). Nếu rows thực tế lệch jauh rows dự kiến, hoặc có Seq Scan trên bảng lớn ⇒ query cần tối ưu (thêm index, viết lại điều kiện WHERE…).

### Hiểu nhanh
Hãy tưởng tượng bạn đi mua sách ở thư viện. Th librarian có hai cách:
- **Seq Scan**: duyệt quyển sách từ quyển đầu đến quyển cuối trên kệ, xem quyển nào có từ khóa bạn cần ⇒ chậm nếu kệ có ngàn quyển.
- **Index Scan**: tra mục lục computer, thấy quyển nào cần ⇒ đi thẳng lấy quyển đó ⇒ nhanh.

{{EXPLAIN ANALYZE}} giống việc bạn nhờ librarian ghi lại: \"Dùng cách nào, xem bao nhiêu quyển, mất bao nhiêu phút\". Từ đó bạn biết cách nào nhanh và cần cải thiện gì.

### Thuật ngữ
- **EXPLAIN**: lệnh PostgreSQL (và MySQL) in ra kế hoạch thực thi mà **không chạy** query.
- **EXPLAIN ANALYZE**: chạy query thật và in ra thời gian thực tế kèm kế hoạch.
- **Seq Scan**: quét từng hàng của bảng từ đầu đến cuối.
- **Index Scan**: dùng index để tìm chỉ những hàng khớp, sau đó lấy dữ liệu.
- **Index Only Scan**: lấy kết quả trực tiếp từ index, không đọc bảng.
- **Bitmap Heap Scan**: dùng index xác định vùng chứa hàng, rồi đọc theo từng đợt (batch).
- **rows**: số hàng dự kiến (EXPLAIN) hoặc thực tế (EXPLAIN ANALYZE).
- **cost**: chi phí đơn vị ảo PostgreSQL dùng để so sánh kế hoạch (không phải ms).
- **actual time**: thời gian thực tính bằng milliseconds (ms).
- **Buffers**: số trang 8KB đọc từ bộ nhớ đệm/đĩa (shared hit = RAM, shared read = đĩa).

### Đọc EXPLAIN ANALYZE theo ví dụ
Bảng {{orders}} 1 triệu hàng, có index trên {{created_at}}.

**Câu 1: không có index ⇒ Seq Scan**
~~~sql
EXPLAIN ANALYZE SELECT * FROM orders WHERE created_at >= '2026-03-01';
~~~
Kết quả (định dạng text):
~~~text
Seq Scan on orders  (cost=0.00..14537.00 rows=83333 width=56)
  Filter: (created_at >= '2026-03-01'::date)
  Actual rows=83333 loops=1
  Planning Time: 0.123 ms
  Execution Time: 325.456 ms
~~~
Đọc từng phần:
- {{Seq Scan on orders}}: quét toàn bộ bảng orders.
- {{cost=0.00..14537.00}}: chi phí ước lượng (chỉ dùng so sánh nội bộ, không phải ms).
- {{rows=83333}}: database dự kiến trả 83.333 hàng.
- {{Actual rows=83333}}: thực tế trả đúng số đó (dự kiến chuẩn).
- {{Execution Time: 325.456 ms}}: thực sự mất 325 ms ⇒ chậm trên bảng lớn.

**Câu 2: có index ⇒ Index Scan**
Sau khi tạo index: {{CREATE INDEX idx_orders_created_at ON orders (created_at);}}
~~~text
Index Scan using idx_orders_created_at on orders  (cost=0.43..812.35 rows=83333 width=56)
  Index Cond: (created_at >= '2026-03-01'::date)
  Actual rows=83333 loops=1
  Planning Time: 0.123 ms
  Execution Time: 18.234 ms
~~~
- {{Index Scan using idx_orders_created_at}}: dùng index, không quét hết bảng.
- {{Execution Time: 18.234 ms}}: giảm từ 325 ms xuống 18 ms ⇒ nhanh gấp 18 lần.

### Bảng đọc nhanh các node phổ biến
| Node | Nghĩa | Dấu hiệu tốt/xấu |
|---|---|---|
| Seq Scan | quét toàn bảng | Xấu nếu bảng lớn (> vài nghìn hàng) và chỉ cần vài hàng |
| Index Scan | dùng index tìm hàng | Tốt khi chỉ lấy một phần nhỏ bảng |
| Index Only Scan | chỉ đọc index | Rất tốt, không đọc bảng |
| Bitmap Heap Scan | index xác định vùng rồi đọc tập | Tốt khi lấy khoảng phần trung bình bảng |
| Nested Loop | lặp từng hàng ngoài, tra index trong | Tốt khi bảng ngoài nhỏ |
| Hash Join | băm bảng nhỏ rồi quét bảng lớn | Tốt khi join hai bảng lớn |

### rows dự kiến vs thực tế – dấu hiệu vấn đề
Nếu {{rows}} (dự kiến) và {{Actual rows}} (thực tế) lệch nhiều (ví dụ dự kiến 10 hàng, thực tế 100.000 hàng) ⇒ thống kê bảng cũ hoặc estime sai ⇒ optimizer chọn kế hoạch xấu. Cách xử lý: chạy {{ANALYZE orders;}} để cập nhật thống kê.

### cost là gì (không phải ms)
{{cost}} là đơn vị ảo của PostgreSQL, dựa trên số trang đọc và CPU. Chỉ dùng để so sánh hai kế hoạch cho cùng một query: plan có cost thấp hơn thường được chọn. Không dùng cost để so sánh giữa hai query khác nhau, và không coi cost là milliseconds.

### Buffers (nên bật)
~~~sql
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM orders WHERE created_at >= '2026-03-01';
~~~
- {{shared hit}}: trang đọc từ RAM (nhanh).
- {{shared read}}: trang đọc từ đĩa (chậm).
Nếu shared read cao ⇒ dữ liệu không còn trong cache ⇒ query lần đầu chậm, lần sau nhanh.

### Lỗi hay gặp
1. **Chỉ đọc EXPLAIN, không đọc EXPLAIN ANALYZE**: EXPLAIN chỉ là dự đoán, có thể sai. Luôn dùng EXPLAIN ANALYZE để biết thời gian thực.
2. **Quên rằng EXPLAIN ANALYZE chạy thật**: với query ghi dữ liệu (UPDATE/DELETE) nó sẽ thay đổi dữ liệu ⇒ chạy trên staging, không phải production trực tiếp.
3. **Đừng nhìn đơn lẻ cost**: cost không phải ms. Hãy nhìn {{Execution Time}} và {{Actual rows}}.
4. **Tín hiệu seq scan trên bảng nhỏ là bình thường**: bảng vài trăm hàng, Seq Scan nhanh hơn index vì không cần tra index hai lần.

### Trả lời miệng 1 phút
"EXPLAIN ANALYZE là lệnh của database để xem query thực sự chạy thế nào: dùng index hay quét toàn bảng, xem bao nhiêu hàng, mất bao nhiêu milliseconds. Kết quả quan trọng là tên node (Seq Scan hay Index Scan), số hàng dự kiến vs thực tế (rows/Actual rows) và Execution Time. Nếu thấy Seq Scan trên bảng lớn, hoặc Actual rows lệch jauh rows dự kiến ⇒ cần thêm index hoặc cập nhật thống kê bằng ANALYZE. cost chỉ là đơn vị ảo dùng so sánh kế hoạch, không phải thời gian thực. Ví dụ tôi từng thấy query xuống từ 325 ms còn 18 ms chỉ bằng cách thêm index trên cột lọc trong WHERE, chấm bằng EXPLAIN ANALYZE trước và sau."

### Ví dụ đời thực
Triệu chứng: trang báo cáo doanh thu (PostgreSQL 15, bảng {{orders}} 2 triệu dòng) p95 tăng từ 300 ms lên 4,2 giây sau kỳ khuyến mãi lớn. Dashboard DB ghi nhận CPU cao liên tục.
Điều tra: chạy {{EXPLAIN (ANALYZE, BUFFERS)}} trên câu truy vấn nóng nhất thấy plan "Seq Scan on orders", Execution Time 4 100 ms, shared read 45 000 trang (đọc từ đĩa). Bảng có index trên {{created_at}} nhưng câu truy vấn dùng {{DATE(created_at)}} ⇒ hàm làm index không dùng được.
Nguyên nhân gốc: bọc cột lọc trong hàm ⇒ index bỏ qua ⇒ Seq Scan quét 2 triệu hàng mỗi lần.
Cách xử lý: viết lại thành khoảng nửa mở {{created_at >= '2026-11-01' AND created_at < '2026-12-01'}} ⇒ plan đổi thành Index Scan, Execution Time xuống 24 ms, shared hit thay vì shared read (dữ liệu trong RAM). CPU giờ cao điểm giảm từ 90% về 40%.

### Trả lời mẫu khi phỏng vấn
"EXPLAIN ANALYZE là lệnh của database để xem query thực sự chạy thế nào: dùng index hay quét toàn bảng, xem bao nhiêu hàng, mất bao nhiêu milliseconds. Kết quả quan trọng là tên node (Seq Scan hay Index Scan), số hàng dự kiến vs thực tế (rows/Actual rows) và Execution Time. Nếu thấy Seq Scan trên bảng lớn, hoặc Actual rows lệch jauh rows dự kiến ⇒ cần thêm index hoặc cập nhật thống kê bằng ANALYZE. cost chỉ là đơn vị ảo dùng so sánh kế hoạch, không phải thời gian thực. Tôi từng cải thiện báo cáo doanh thu từ 4,2 giây xuống 24 ms bằng cách viết lại điều kiện WHERE khỏi hàm và thêm index, chấm bằng EXPLAIN ANALYZE."

> Mid tip: khi phỏng vấn, hãy nhấn mạnh **luôn chạy EXPLAIN ANALYZE, không chỉ EXPLAIN**, vì dự đoán đôi khi sai. Và hãy biết phân biệt {{cost}} (đơn vị ảo, chỉ so sánh plan) với {{Execution Time}} (thời gian thực ms). Nếu có thể, nhắc đến {{BUFFERS}} để biết dữ liệu đọc từ RAM hay từ đĩa – điều đó cho thấy vấn đề là thiếu index hay thiếu RAM.

`,
  follow: [
    'Vì sao rows dự kiến và Actual rows lệch nhau nhiều là dấu hiệu xấu?',
    'cost trong EXPLAIN có nghĩa là milliseconds không?'
  ],
  tags: ['EXPLAIN', 'EXPLAIN ANALYZE', 'Seq Scan', 'Index Scan', 'cost', 'rows', 'core']
},
{
  id: 'sql-141',
  topic: 'sql',
  level: 'senior',
  q: 'Báo cáo sao kê tháng 11/2026 trên bảng transaction 50 triệu dòng: mỗi tài khoản cần giao dịch mới nhất trong tháng bằng ROW_NUMBER và số dư lũy kế bằng SUM OVER, nhưng số dư phải mở đầu bằng số dư đầu kỳ ngày 1/11. Bảng có giao dịch VOIDED bị hủy và REVERSAL đảo tiền. Vì sao lọc WHERE theo tháng trước rồi SUM OVER lại ra số dư sai, và viết query đúng thế nào?',
  a: `**Tóm tắt:** Lọc {{WHERE created_at >= '2026-11-01'}} rồi mới {{SUM(amount) OVER ...}} làm số dư **khởi động lại từ 0** ở giao dịch đầu tháng, vì WHERE chạy **trước** window function và "nuốt" mất toàn bộ lịch sử trước tháng 11. Cách đúng cho báo cáo theo kỳ: lấy **số dư đầu kỳ từ bảng snapshot cuối ngày 31/10** (snapshot là ảnh chụp số dư của mọi tài khoản tại một thời điểm, do job đêm tạo), cộng số dư đầu kỳ với **tổng lũy kế trong kỳ tính bằng SUM OVER**, và chỉ cộng tiền của dòng đã ghi sổ ({{status = 'POSTED'}} hoặc dòng đảo {{REVERSAL}} đã ghi sổ); dòng {{VOIDED}} (bị hủy, tiền chưa từng chạy) đóng góp 0, còn {{REVERSAL}} (giao dịch đảo tiền thật, tạo dòng mới ngược dấu) tính như giao dịch bình thường. {{ROW_NUMBER}} chạy trong kỳ cho biết dòng mới nhất **trong tháng**, khác với dòng mới nhất của toàn bộ lịch sử.

### Hiểu nhanh
Hãy tưởng tượng cuốn sổ tiết kiệm. Mỗi ngày ngân hàng ghi số dư mới vào sổ. Muốn in sao kê tháng 11, bạn không thể xé mất các trang trước tháng 11 rồi cộng dồn lại từ trang đầu tháng 11 — số dư ngày 2/11 phải bắt đầu từ số dư cuối 31/10 rồi mới cộng giao dịch ngày 2/11. Snapshot chính là "trang sổ cuối ngày 31/10 đã sao chụp sẵn". Ngược lại, nếu bạn cộng lại toàn bộ lịch sử từ ngày mở tài khoản tới giờ cho từng dòng trong sao kê, kết quả đúng tuyệt đối nhưng rất tốn vì phải đọc hàng chục triệu dòng cũ chỉ để in một tháng.

### Thuật ngữ dùng trong câu này
- **Số dư đầu kỳ (opening balance)**: số tiền tài khoản có ngay trước khi kỳ báo cáo bắt đầu, ở đây là cuối ngày 31/10/2026.
- **Số dư lũy kế (running balance)**: số dư sau từng giao dịch, tính bằng số dư đầu kỳ cộng tổng tiền đã chạy tới giao dịch đó.
- **Snapshot**: bảng ảnh chụp số dư của mọi tài khoản vào cuối mỗi ngày, ví dụ {{account_balance_snapshot(account_id, snapshot_date, balance)}}. Job đêm tạo bằng cách lấy snapshot hôm trước cộng giao dịch POSTED của ngày hôm đó.
- **POSTED**: giao dịch đã ghi sổ, tiền đã thật sự chạy qua tài khoản.
- **VOIDED**: giao dịch bị hủy trước khi ghi sổ, tiền chưa từng chạy; dòng vẫn còn trong bảng để kiểm tra nhưng không được cộng tiền.
- **REVERSAL**: giao dịch đảo ngược để sửa sai, là một dòng **mới** có số tiền ngược dấu với dòng gốc (gốc cộng 500.000 thì reversal trừ 500.000). Tiền thật sự chạy ngược lại nên phải tính.
- **signed_amount**: cột tiền có dấu, dương khi tiền vào, âm khi tiền ra, để cộng dồn chỉ cần một phép SUM thay vì phân nhánh IN/OUT.

### Vì sao lọc trước rồi chạy SUM OVER lại sai — cơ chế từng bước
Thứ tự xử lý logic của một câu SELECT trong PostgreSQL là: FROM → WHERE → GROUP BY → window function → SELECT → ORDER BY. Nghĩa là WHERE theo tháng được áp **trước** khi window function chạy. Database chỉ "nhìn thấy" các dòng từ 1/11 trở đi, nên SUM OVER cộng từ 0. Ví dụ tài khoản 7 cuối 31/10 có 10.000.000 VND; ngày 2/11 có giao dịch +500.000. Query lọc trước tháng cho running balance bằng 500.000, sai lệch đúng 10.000.000. Đây là lỗi **sai im lặng**: query chạy nhanh, không báo lỗi, chỉ sai số tiền đầu kỳ.

Ba cách sửa và trade-off của chúng:
| Cách | Số dư đầu kỳ lấy từ đâu | Chi phí | Rủi ro |
|---|---|---|---|
| Tính lại toàn bộ lịch sử rồi mới lọc kỳ ở vòng ngoài | Cộng mọi dòng POSTED từ đầu tới mỗi dòng | Đọc toàn bộ lịch sử của tài khoản, kỳ càng về sau càng chậm | Không phụ thuộc dữ liệu trung gian, đúng tuyệt đối |
| Snapshot cuối ngày trước kỳ, cộng lũy kế trong kỳ | Bảng snapshot đêm | Chỉ đọc dòng trong kỳ, nhanh | Snapshot sai thì mọi sao kê sai theo; backdate làm snapshot cũ |
| Cột balance_after lưu sẵn khi ghi giao dịch | Ghi tại lúc INSERT giao dịch | Đọc sao kê nhanh nhất | Ghi chậm hơn, phải tính lại mọi dòng sau nó khi có backdate |

Trên bảng 50 triệu dòng in sao kê hằng tháng cho hàng triệu tài khoản, cách snapshot là thực tế nhất, miễn là có job đối soát: mỗi đêm so sánh snapshot với tổng POSTED tính lại tới ngày đó, lệch thì cảnh báo và tạo lại snapshot.

### Query đúng cho sao kê tháng 11
Giả định {{transaction(id, account_id, signed_amount, status, created_at)}} với index {{(account_id, created_at, id)}} và bảng {{account_balance_snapshot(account_id, snapshot_date, balance)}} có dòng ngày 2026-10-31.

~~~sql
WITH period_txn AS (
    SELECT t.account_id,
           t.id,
           t.created_at,
           t.status,
           t.signed_amount,
           -- VOIDED đóng góp 0; POSTED và REVERSAL (đã có dấu ngược) tính bình thường
           SUM(CASE WHEN t.status IN ('POSTED', 'REVERSAL') THEN t.signed_amount ELSE 0 END)
               OVER (PARTITION BY t.account_id
                     ORDER BY t.created_at, t.id
                     ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS cum_movement,
           -- Đánh số ngược trong kỳ: 1 là giao dịch mới nhất TRONG THÁNG 11
           ROW_NUMBER() OVER (PARTITION BY t.account_id
                              ORDER BY t.created_at DESC, t.id DESC) AS rn_desc
    FROM transaction t
    WHERE t.created_at >= '2026-11-01' AND t.created_at < '2026-12-01'
)
SELECT p.account_id,
       p.id,
       p.created_at,
       p.status,
       p.signed_amount,
       o.balance + p.cum_movement AS running_balance,
       (p.rn_desc = 1) AS is_latest_in_period
FROM period_txn p
LEFT JOIN account_balance_snapshot o
       ON o.account_id = p.account_id AND o.snapshot_date = '2026-10-31'
ORDER BY p.account_id, p.created_at, p.id;
~~~

Giải thích từng bước vì sao viết như vậy:
1. **WHERE nửa mở** {{created_at >= '2026-11-01' AND created_at < '2026-12-01'}}: lấy đúng dòng trong tháng, đồng thời dùng được index và partition pruning nếu bảng partition theo tháng. Không viết hàm bao quanh cột (ví dụ ép ngày) vì làm mất khả năng dùng index.
2. **SUM OVER với ROWS và tie-break {{id}}**: cộng theo thứ tự từng dòng vật lý trong tài khoản. Hai giao dịch cùng timestamp vẫn có thứ tự xác định nhờ id, tránh số dư nhảy do frame mặc định RANGE gộp các dòng cùng thời điểm.
3. **CASE trong SUM**: dòng VOIDED vẫn xuất hiện trên sao kê để khách thấy nỗ lực giao dịch bị hủy, nhưng tiền cộng bằng 0. Dòng REVERSAL là dòng đảo đã ghi sổ với signed_amount ngược dấu nên tự động trừ lại đúng số tiền gốc — vì vậy CASE phải tính cả {{status = 'REVERSAL'}} lẫn {{status = 'POSTED'}}, không chỉ POSTED.
4. **Cộng số dư đầu kỳ ở vòng ngoài**: lúc này cum_movement chỉ là tổng tiền chạy từ đầu tháng tới dòng hiện tại, nên cộng thêm {{o.balance}} mới ra số dư thật. Dùng LEFT JOIN để tài khoản chưa có snapshot không bị mất dòng âm thầm; khi đó running_balance ra NULL và job báo thiếu snapshot thay vì sai số.
5. **ROW_NUMBER trong kỳ**: cho cờ "mới nhất trong tháng" để bộ phận đối soát biết dòng nào là dòng cuối kỳ. Lưu ý tài khoản không có giao dịch nào trong tháng sẽ không có dòng nào ở đây; muốn liệt kê cả các tài khoản im lặng thì phải LEFT JOIN từ danh sách tài khoản với snapshot.

Một bẫy riêng: "giao dịch mới nhất trong tháng" và "giao dịch mới nhất **có tiền thật**" là hai câu hỏi khác nhau nếu dòng cuối tháng là VOIDED. Sao kê liệt kê mọi dòng nên dùng ROW_NUMBER trên mọi dòng như trên; nhưng nếu nghiệp vụ hỏi lần cuối tiền thật sự chạy, phải đánh số chỉ trên dòng đã ghi sổ (POSTED/REVERSAL), ví dụ thêm cột ROW_NUMBER với ORDER BY đưa dòng đã ghi sổ lên trước theo CASE, hoặc chạy một truy vấn riêng lọc các dòng đã ghi sổ trước khi đánh số. Phải hỏi rõ nghiệp vụ trước khi viết, đừng tự đoán.

### Lỗi hay gặp
- **Lọc tháng trước, quên số dư đầu kỳ**: số dư đầu tháng bằng giao dịch đầu tiên, lệch đúng bằng số dư cuối tháng trước.
- **Cộng cả VOIDED**: số dư lệch tới khi kế toán đối soát với sổ cái mới phát hiện, thường muộn vài ngày.
- **Loại REVERSAL như VOIDED**: phải hiểu REVERSAL là tiền chạy thật ngược chiều, loại nó ra thì số dư không bao giờ về đúng sau khi đảo sai.
- **Chỉnh sửa trực tiếp dòng gốc thay vì tạo REVERSAL**: mất dấu vết kiểm tra; quy tắc kế toán là không sửa lịch sử đã ghi sổ, chỉ thêm dòng đảo.
- **Backdate phá snapshot**: giao dịch POSTED ghi muộn có created_at nằm trong kỳ đã chốt làm snapshot các ngày sau sai theo. Job đối soát phải tính lại từ ngày sớm nhất bị ảnh hưởng, và sao kê đã phát hành phải in lại.

### Ví dụ đời thực
Ví điện tử 50 triệu giao dịch, 2,1 triệu tài khoản chạy sao kê tháng 11/2026. Bản đầu viết WHERE tháng rồi SUM OVER trực tiếp: job chạy 19 giây nhưng số dư đóng kỳ của 214.000 tài khoản lệch so với sổ cái, lệch trung vị 8.400.000 VND, đúng bằng số dư đầu kỳ bị bỏ quên. Điều tra bằng cách lấy một tài khoản đối chiếu từng dòng: mọi dòng trong tháng lệch đúng một hằng số là số dư cuối 31/10. Sau khi chuyển sang snapshot đầu kỳ cộng lũy kế trong kỳ, cộng CASE loại VOIDED, job chạy 3,8 giây trên bản staging tương đương nhờ index (account_id, created_at, id) và chỉ phải tính lại phần đối soát snapshot lệch ở 0,02% tài khoản. Tháng sau, đối soát snapshot hằng đêm phát hiện 41 giao dịch backdate vào kỳ đã chốt trước khi sao kê phát hành, in lại kịp thời nên không có sao kê sai nào tới tay khách.

### Trả lời mẫu khi phỏng vấn
"Chỗ dễ sai nhất của bài toán này là thứ tự thực thi: WHERE chạy trước window function, nên nếu tôi lọc theo tháng trước rồi chạy SUM OVER thì số dư khởi động lại từ 0 và mất số dư đầu kỳ. Tôi xử lý bằng một snapshot đầu kỳ, tức số dư cuối ngày 31/10 do job đêm tạo, rồi cộng với tổng lũy kế trong kỳ tính bằng SUM OVER có ROWS và tie-break id. Trong SUM tôi dùng CASE để dòng VOIDED đóng góp 0 vì tiền chưa từng chạy, còn REVERSAL là dòng mới ngược dấu và có tiền thật nên tính bình thường. ROW_NUMBER trong kỳ cho giao dịch mới nhất của tháng, và tôi phân biệt rõ với lần cuối tiền thật sự chạy nếu dòng cuối là VOIDED. Trên production tôi đối soát snapshot mỗi đêm với tổng tính lại, vì giao dịch backdate vào kỳ đã chốt làm snapshot sai theo. Tôi từng sửa một job sao kê lệch số dư đầu kỳ cho hơn hai trăm nghìn tài khoản chỉ bằng cách cộng snapshot ở vòng ngoài và thêm đối soát backdate."

> Senior tip: Khi người phỏng vấn nghe SUM OVER cho số dư lũy kế, hãy chủ động nêu bẫy đầu kỳ trước khi họ hỏi. Câu trả lời ăn điểm là nói rõ WHERE chạy trước window function, nên bộ lọc theo kỳ và số dư lũy kế là hai phạm vi khác nhau; một trong hai phải xử lý bằng snapshot hoặc tính lại toàn lịch sử. Kèm thêm chuyện VOIDED khác REVERSAL cho thấy bạn đã làm việc với tiền thật, không chỉ viết SQL trên bảng mẫu.
`,
  follow: [
    'Giao dịch backdate vào kỳ đã chốt làm snapshot sai: quy trình phát hiện và in lại sao kê thế nào?',
    'Khi nào nên tính lại toàn bộ lịch sử thay vì dùng snapshot, và chi phí tăng theo thời gian ra sao?',
    'Dòng cuối tháng là VOIDED: "giao dịch mới nhất" và "lần cuối tiền chạy" khác nhau thế nào trong query?'
  ],
  tags: ['window function', 'ROW_NUMBER', 'SUM OVER', 'running balance', 'opening balance', 'snapshot', 'statement', 'REVERSAL', 'VOIDED', 'PostgreSQL']
},
{
  id: 'sql-142',
  topic: 'sql',
  level: 'senior',
  q: 'API lịch sử giao dịch 50 triệu dòng dùng OFFSET: trang 5.000 mất 2,8 giây, người dùng còn thấy dòng bị trùng hoặc thiếu khi lật trang lúc có giao dịch mới, nút "Trang x/y" cũng sai. Giải thích trùng/thiếu xảy ra thế nào với OFFSET và với keyset khi có ghi đồng thời, chi phí COUNT(*) để biết tổng số trang, và thiết kế chấp nhận được trên production?',
  a: `**Tóm tắt:** OFFSET không nhớ "dòng nào", nó chỉ đếm "bỏ qua N dòng đầu rồi lấy tiếp", nên một giao dịch INSERT ở đầu danh sách giữa hai lần lật trang làm mọi vị trí lệch một dòng: dòng cuối trang trước lặp lại ở trang sau (trùng), một DELETE dòng đã xem làm dòng chưa xem bị nhảy qua (thiếu). Keyset không đếm vị trí mà nhớ **danh tính** của dòng cuối đã xem qua một cursor (con trỏ đánh dấu vị trí đã đọc, gồm created_at và id), nên ghi mới ở đầu danh sách không ảnh hưởng các trang cũ hơn. Đổi lại keyset không tự cho tổng số trang: COUNT(*) chính xác trên 50 triệu dòng có lọc phải quét mọi dòng khớp qua index (index-only scan là cách đọc chỉ index mà không đọc bảng), tốn hàng trăm mili-giây tới hơn một giây mỗi request, nên production hoặc cache tổng số theo bộ lọc trong 30–60 giây, hoặc bỏ hẳn số trang và chỉ hiện nút Tải thêm.

### Hiểu nhanh
OFFSET giống người đọc sách chỉ nhớ "tôi đã đọc tới trang 40" chứ không nhớ câu cuối trang 40 là gì. Nếu ai đó chèn một trang mới ở đầu sách, lần mở tiếp theo theo số trang sẽ đọc lại một phần cũ. Keyset giống người đọc sách kẹp sẵn một chiếc bookmark ghi đúng câu cuối đã đọc: chèn trang mới ở đầu không làm bookmark trôi, lần sau đọc tiếp ngay sau đúng câu đó. Số trang "x/y" lại là câu hỏi khác hẳn: biết y chính xác buộc máy đếm lại toàn bộ sách mỗi lần hỏi.

### Thuật ngữ
- **OFFSET/LIMIT**: bỏ qua OFFSET dòng đầu theo thứ tự sắp xếp rồi lấy LIMIT dòng.
- **Cursor (con trỏ)**: bộ giá trị khóa sắp xếp của dòng cuối đã trả về trang trước, client gửi lại để lấy trang tiếp. Nên mã hóa cursor thành chuỗi opaque (client không cần đọc/hiểu cấu trúc bên trong; bản thân opaque chỉ là quy ước trình bày, muốn chống client tự sửa giá trị thì phải ký HMAC hoặc kiểm tra quyền ở server).
- **Ghi đồng thời (concurrent write)**: giao dịch khác INSERT/DELETE trong lúc người dùng đang lật trang.
- **Index-only scan**: PostgreSQL trả kết quả chỉ từ index, không phải đọc nội dung bảng, miễn là index có đủ cột và visibility map đã đánh dấu trang ổn định.
- **reltuples**: số dòng ước lượng của bảng do ANALYZE/VACUUM cập nhật trong catalog của PostgreSQL (catalog là nơi PostgreSQL lưu metadata mô tả bảng), dùng để biết tổng xấp xỉ rất nhanh nhưng có thể lệch sau đợt ghi lớn.
- **TTL (time to live)**: thời hạn một giá trị cache được coi là còn dùng được trước khi phải tính lại.

### Trùng và thiếu với OFFSET — đi theo từng bước
Danh sách sắp xếp mới nhất trước: A, B, C, D, E với page size 2. Trang 1 trả A, B. Trong lúc người dùng đọc, hệ thống INSERT X là giao dịch mới nhất, danh sách thành X, A, B, C, D, E. Trang 2 theo OFFSET 2 trả B, C: dòng B **trùng** với trang 1. Nếu đồng thời DELETE B (dòng đã xem), danh sách thành X, A, C, D, E và trang 2 theo OFFSET trả D, E: dòng C chưa ai xem đã bị **thiếu**. Ở hệ thống thật ghi khoảng 250 giao dịch mỗi giây, người dùng lật trang chậm vài giây nghĩa là hàng trăm dòng chen vào đầu danh sách, trang sau có thể trùng gần cả trang trước và người dùng tưởng ứng dụng lặp dữ liệu.
Nguyên nhân gốc về cơ chế: OFFSET là địa chỉ theo **thứ tự tại thời điểm chạy query**, không phải địa chỉ của dữ liệu. Mỗi INSERT/DELETE phía trước vị trí đọc làm mọi địa chỉ phía sau trôi đi một đơn vị. Không có lỗi nào trong câu SQL; lỗi nằm ở kỳ vọng "trang 2" là một khái niệm ổn định trong khi dữ liệu đang chảy.

### Vì sao keyset bền hơn khi ghi đồng thời
Trang tiếp theo của keyset hỏi: "cho tôi các dòng **cũ hơn** dòng cursor (created_at, id) của dòng cuối trang trước". Giao dịch mới X có created_at lớn hơn cursor nên nằm ngoài tập "cũ hơn cursor", không làm trang tiếp thay đổi. Xóa dòng đã xem cũng không sao, vì cursor là **giá trị đã lưu ở client**, không phải con trỏ vật lý vào dòng đó; dòng bị xóa rồi vẫn còn giá trị để so sánh.
~~~sql
-- Trang tiếp theo keyset (PK gồm cả created_at nên điều kiện là bộ đôi)
SELECT id, account_id, amount, created_at
FROM transaction
WHERE account_id = :account_id
  AND (created_at, id) < (:cursor_created_at, :cursor_id)
ORDER BY created_at DESC, id DESC
LIMIT 21;
~~~
Lấy LIMIT 21 thay vì 20 để **dòng thứ 21 cho biết còn trang tiếp hay không** mà không cần COUNT. Đây là mẹo chuẩn: has_next bằng việc có dòng thừa, không cần tổng số trang.

Giới hạn phải nói thẳng: keyset với dữ liệu **backdate** (giao dịch ghi muộn nhưng created_at cũ, nằm trong vùng chưa đọc) sẽ xuất hiện ở các trang sau khi tới đúng vị trí của nó — đó là hành vi đúng, không trùng không thiếu. Giao dịch backdate nằm trong vùng đã đọc thì người dùng đã lật qua sẽ không thấy trong lần cuộn này, phải làm mới danh sách. Và keyset không nhảy tới "trang 5.000" được vì nó không có khái niệm số trang.

### Chi phí COUNT(*) để có số trang — vì sao không đếm mỗi request
PostgreSQL không lưu sẵn số dòng chính xác theo bộ lọc (ví dụ account_id = 7 và amount > 1000 trong 50 triệu dòng). Muốn con số đúng phải duyệt mọi dòng khớp tiêu chí, tốt nhất là index-only scan trên index lọc. Trên bảng 50 triệu dòng đã ấm cache, một COUNT có lọc đơn giản thường tốn 260–400 mili-giây; lọc nhiều cột hoặc cache lạnh có thể 0,9–1,4 giây, ngang một lần gọi OFFSET trang sâu. COUNT(*) OVER() đặt trong cùng query không rẻ hơn, nó chỉ giấu chi phí đếm vào trong chính request lấy dữ liệu. Nếu UI bắt buộc hiện "Trang x/y" với y đổi liên tục theo bộ lọc từng người dùng, cách thực tế là:
- **Cache tổng số theo bộ lọc**: khóa cache gồm các tham số lọc đã chuẩn hoá, TTL 30–60 giây lưu trong Redis (kho lưu dữ liệu trên RAM để đọc rất nhanh). Số trang có thể lệch trong tối đa một phút; ghi rõ trong tài liệu sản phẩm là "tổng số xấp xỉ".
- **Ước lượng bằng reltuples khi không lọc**: nhanh gần như tức thì nhưng chỉ xấp xỉ cho toàn bảng, sau đợt backfill lớn có thể lệch 10–20% tới lần ANALYZE kế tiếp.
- **Bỏ số trang**: feed vô hạn chỉ có nút Tải thêm và dấu hiệu còn trang bằng dòng thừa thứ 21. Đây là lựa chọn của hầu hết ứng dụng người dùng cuối.

| Tiêu chí | OFFSET + COUNT mỗi request | Keyset + dòng thừa | Keyset + cache tổng số |
|---|---|---|---|
| Trang sâu 5.000 trên 50 triệu dòng | 2,8 giây | 8–15 mili-giây | 8–15 mili-giây |
| Trùng/thiếu khi ghi đồng thời | Có | Không ở vùng đã đọc | Không ở vùng đã đọc |
| Tổng số trang | Đúng tại thời điểm đếm | Không có | Xấp xỉ trong TTL |
| Nhảy tới trang bất kỳ | Có | Không | Không |
| Chi phí thêm khi request | Đếm toàn bộ tập khớp | Không | Đọc cache |

Một phương án nữa là giữ một snapshot bằng transaction REPEATABLE READ (mức cách ly đọc lại cùng một ảnh dữ liệu) trong suốt phiên lật trang: mọi trang đọc cùng một ảnh nên OFFSET cũng nhất quán. Đổi lại transaction giữ snapshot lâu sẽ chặn VACUUM dọn các dòng chết (hiện tượng bloat to dần), giữ một connection trong pool suốt phiên cuộn của người dùng, và phiên càng dài càng rủi ro. Chỉ nên dùng cho job xuất báo cáo ngắn theo kiểu quét một lần, không dùng cho API lật trang của người dùng thật.

### Lỗi hay gặp
- **Chuyển keyset nhưng vẫn COUNT(*) mỗi request để hiện tổng trang**: trang đầu chậm lại ngang OFFSET cũ vì phần đếm, người dùng tưởng chưa tối ưu.
- **Cursor chỉ chứa created_at**: giao dịch cùng timestamp bị trùng/thiếu; cursor bắt buộc chứa thêm tie-break id và index phải khớp thứ tự sort.
- **Để client tự sửa cursor**: người dùng đổi cursor là xem được trang không thuộc quyền; mã hoá opaque và kiểm tra quyền theo account_id ở server.
- **Tin reltuples là số đúng**: sau đợt nhập dữ liệu lớn, số trang ước lượng có thể sai hàng chục phần trăm tới lần ANALYZE sau.
- **Giữ REPEATABLE READ dài cho phiên cuộn trang**: bảng phình to vì dòng chết không dọn được, connection pool cạn dần.

### Ví dụ đời thực
Ứng dụng ví 50 triệu giao dịch, API lịch sử tài khoản sắp xếp mới nhất trước, page size 20, ghi trung bình 250 giao dịch mỗi giây giờ cao điểm. OFFSET trang 5.000 đo 2,8 giây qua EXPLAIN ANALYZE, p95 API 3,1 giây. Ticket người dùng báo "lật trang thấy giao dịch cũ lặp lại" khoảng 1 lần mỗi 40 lượt lật trang ở giờ cao điểm — khớp với cơ chế lệch vị trí khi có INSERT ở đầu danh sách. Chuyển sang keyset với cursor (created_at, id) và LIMIT 21: p95 còn 12 mili-giây, 14 ngày sau không còn ticket trùng/thiếu. Bản chuyển đổi đầu tiên vẫn gọi COUNT(*) mỗi request cho nút tổng trang nên p95 chỉ còn 900 mili-giây từ 3,1 giây — vẫn chậm. Team chuyển sang cache tổng số theo account_id với TTL 60 giây và bỏ tổng trang trên mobile: p95 12 mili-giây, số trang ở web có thể trễ tối đa một phút, được ghi trong hướng dẫn sản phẩm.

### Trả lời mẫu khi phỏng vấn
"Vấn đề của OFFSET có hai lớp. Lớp thứ nhất là hiệu năng: trang sâu buộc database đọc và bỏ qua hàng nghìn dòng. Lớp thứ hai tinh tế hơn là đúng đắn: OFFSET đếm vị trí chứ không nhớ danh tính, nên giao dịch mới chèn ở đầu danh sách làm trang sau trùng dòng cuối trang trước, còn xóa dòng đã xem làm dòng chưa xem bị bỏ qua. Keyset lưu cursor gồm created_at và id của dòng cuối đã trả, các trang sau lấy dòng cũ hơn cursor, ghi mới ở đầu không ảnh hưởng, xóa dòng đã xem cũng không vì cursor là giá trị phía client. Khó khăn còn lại là tổng số trang: COUNT chính xác trên 50 triệu dòng có lọc tốn vài trăm mili-giây tới hơn một giây, nên tôi không đếm mỗi request. Tôi lấy LIMIT page size cộng một để biết còn trang sau hay không, và nếu sản phẩm bắt buộc hiện tổng trang thì cache theo bộ lọc với TTL ngắn, chấp nhận xấp xỉ. Tôi cũng tránh giữ REPEATABLE READ dài cho phiên cuộn trang vì nó chặn VACUUM và giữ connection. Trên production tôi từng giảm p95 từ 3 giây xuống 12 mili-giây, và phần chậm còn lại 900 mili-giây chính là COUNT, không phải keyset."
`,

  follow: [
    'Cursor chỉ chứa created_at mà thiếu id thì trùng/thiếu xảy ra cụ thể ở đâu?',
    'COUNT có lọc trên 50 triệu dòng tốn bao nhiêu và khi nào reltuples đủ dùng thay cho COUNT chính xác?',
    'Vì sao giữ REPEATABLE READ cho cả phiên lật trang gây bloat bảng và cạn connection pool?'
  ],
  tags: ['keyset pagination', 'OFFSET', 'cursor', 'concurrent writes', 'COUNT', 'cache TTL', 'REPEATABLE READ', 'PostgreSQL', 'pagination correctness']
},
{
  id: 'sql-143',
  topic: 'sql',
  level: 'lead',
  q: 'Bảng transaction 2 tỷ dòng partition RANGE theo tháng trên created_at, nhưng kế toán báo cáo theo value_date, máy POS offline đồng bộ trễ 1–3 ngày và luật yêu cầu lưu 7 năm. Thiết kế partition key thế nào, xử lý giao dịch đến trễ vào tháng đã archive ra sao, và bảo đảm unique (account_id, external_id) toàn cục khi bảng đã partition?',
  a: `**Tóm tắt:** Đừng partition theo {{created_at}} (lúc database ghi nhận) nếu nghiệp vụ tính theo {{value_date}} (ngày giá trị, ngày giao dịch thật sự thuộc về). Hãy partition RANGE theo tháng trên **value_date bất biến** — gán một lần tại nguồn và không bao giờ UPDATE — còn created_at giữ làm mốc kiểm toán "server biết lúc nào". Giao dịch POS bán ngày 30/6 nhưng đồng bộ ngày 2/7 sẽ rơi đúng partition tháng 6. Partition chỉ được DETACH sang archive sau **thời gian ân hạn** (grace period, ví dụ 45 ngày) để dữ liệu đến trễ còn có chỗ đáp; đến trễ hơn nữa vào bảng staging nhỏ rồi gộp lại trong kỳ bảo trì. Unique toàn cục (account_id, external_id) không đặt trực tiếp trên bảng tháng vì PostgreSQL chỉ kiểm tra duy nhất trong từng partition, nên dùng một bảng registry partition HASH theo account_id: cùng cặp khóa luôn rơi vào cùng một bucket nên tính duy nhất cục bộ trong bucket chính là duy nhất toàn cục.

### Hiểu nhanh
Hãy nghĩ tới bưu điện. created_at là lúc bưu kiện tới kho trung tâm; value_date là ngày ghi trên hóa đơn gửi hàng. Hai ngày có thể khác nhau ba ngày vì xe tải kẹt đường, nhưng kế toán tính doanh thu theo ngày trên hóa đơn. Nếu chia kho theo ngày bưu kiện tới, cuối tháng sổ sách lệch vì kiện của ngày 30 gửi tới ngày 2 tháng sau bị xếp vào kho tháng sau. Chia kho theo ngày trên hóa đơn thì mọi báo cáo theo ngày hóa đơn đều đúng ngay cả khi kiện đến muộn. Archive giống chuyển kho tháng cũ xuống kho lưu trữ xa: vẫn mở xem được khi kiểm toán, nhưng không còn là nơi nhận kiện mới hằng ngày nữa.

### Thuật ngữ
- **Partition (phân vùng)**: chia một bảng logic thành nhiều bảng vật lý nhỏ theo giá trị cột khóa. PostgreSQL tự định tuyến mỗi INSERT vào đúng partition theo giá trị đó.
- **RANGE partition**: partition theo khoảng giá trị liên tục, ở đây là tháng của value_date.
- **value_date**: ngày giá trị do hệ thống nguồn (POS tại cửa hàng) gán lúc giao dịch xảy ra, theo múi giờ cửa hàng.
- **created_at**: mốc thời gian server ghi nhận dòng vào database, dùng cho kiểm toán và chẩn đoán độ trễ đồng bộ.
- **Bất biến (immutable)**: giá trị không đổi sau khi tạo; sai thì tạo dòng điều chỉnh mới chứ không UPDATE dòng cũ.
- **Late-arriving (đến trễ)**: giao dịch thuộc quá khứ nhưng tới database muộn, ví dụ POS mất mạng 3 ngày.
- **DETACH PARTITION**: tháo một partition khỏi bảng cha thành bảng thường độc lập; dữ liệu không mất, vẫn truy vấn được, có thể ATTACH lại.
- **Grace period (thời gian ân hạn)**: khoảng thời gian partition tháng vẫn gắn và ghi được sau khi tháng kết thúc, đủ cho POS đồng bộ trễ.
- **Registry**: bảng sổ đăng ký nhỏ chỉ lưu cặp khóa chống trùng, ghi cùng transaction với giao dịch thật.

### Vì sao partition key phải là value_date — cơ chế từng bước
1. **Query kế toán phải prune được**: báo cáo tháng 6 viết {{WHERE value_date >= '2026-06-01' AND value_date < '2026-07-01'}}. Nếu partition theo value_date, planner loại ngay 83 trong 84 partition. Nếu partition theo created_at, điều kiện value_date không chứng minh được partition nào chứa dòng (một dòng tháng 6 có thể nằm ở partition tháng 7 vì đến trễ) nên planner phải quét mọi partition, mất hết lợi ích partition cho query quan trọng nhất.
2. **Gán value_date tại nguồn và khóa cứng**: POS gửi kèm ngày bán theo giờ cửa hàng. Server kiểm tra vệ sinh dữ liệu: value_date không được ở tương lai quá 1 ngày và không cũ hơn 90 ngày nếu không có cờ ngoại lệ, để máy POS sai đồng hồ không thổi dữ liệu vào partition tương lai. Sau khi INSERT, không UPDATE value_date; điều chỉnh kế toán viết dòng mới giữ nguyên value_date gốc kèm tham chiếu tới dòng được điều chỉnh, nhưng mỗi dòng có value_date cố định.
3. **Giữ created_at làm bằng chứng trễ**: độ trễ = created_at trừ value_date cho biết cửa hàng nào đồng bộ chậm, phục vụ cảnh báo vận hành thay vì cộng vào doanh thu.
Partition theo tháng trên 7 năm là 84 partition kèm vài partition tương lai tạo trước (premake). Partition theo ngày sẽ thành hơn 2.500 partition, planner tốn thời gian lập kế hoạch cho mỗi câu truy vấn và bộ nhớ dùng chung phình lên mà lợi ích không thêm bao nhiêu.

~~~sql
CREATE TABLE transaction (
    id            bigint NOT NULL,
    account_id    bigint NOT NULL,
    external_id   text   NOT NULL,
    amount        numeric(18,2) NOT NULL,
    value_date    date   NOT NULL,
    created_at    timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (id, value_date)
) PARTITION BY RANGE (value_date);

CREATE TABLE transaction_2026_06 PARTITION OF transaction
    FOR VALUES FROM ('2026-06-01') TO ('2026-07-01');
~~~

### Dữ liệu đến trễ và vòng đời partition
Quy trình vận hành theo tháng:
1. **Trong tháng và 45 ngày ân hạn**: partition tháng 6 vẫn gắn với bảng cha ở trạng thái ghi được. POS bán 30/6 đồng bộ 2/7 INSERT bình thường vào đúng partition 2026_06, báo cáo tháng 6 tự đúng.
2. **Hết ân hạn mới DETACH**: job partman (extension tự quản lý partition) detach partition 2026_06 sang schema archive và đặt bảng archive ở storage rẻ hơn. Partition đã detach vẫn là bảng SQL truy vấn được; view kiểm toán UNION các partition nóng và bảng archive để trả lời truy vấn lưu trữ 7 năm, chấp nhận chậm vì đây là truy vấn hiếm.
3. **Đến trễ sau ân hạn**: INSERT vào bảng cha sẽ lỗi "no partition of relation \"transaction\" found for row" nếu cố ghi vào tháng đã detach. Route tầng ứng dụng kiểm tra trước: value_date thuộc partition còn gắn thì ghi thẳng; thuộc tháng đã archive thì ghi vào bảng staging {{transaction_late}} (không partition, vài nghìn dòng mỗi quý) kèm lý do. Báo cáo kế toán cộng thêm staging cho kỳ liên quan, và mỗi quý job bảo trì rẻ (đêm Chủ nhật, khoảng 11 phút) ATTACH tạm partition tháng đó lại — ATTACH lại rồi DETACH ra là thao tác bảo trì có chi phí, nên chỉ gộp khi số dòng staging đủ lớn để đáng làm — INSERT các dòng trễ, rồi DETACH ra archive lần nữa.
4. **Không để partition mặc định hứng trộm**: một DEFAULT partition sẽ cứu INSERT lỗi nhưng giấu dữ liệu đến trễ sau ân hạn vào một nơi không ai nhìn, và làm planner khó loại partition. Thà lỗi rõ ràng để staging xử lý còn hơn sai im lặng.

Sơ đồ luồng của một giao dịch POS:
~~~text
POS bán (value_date = 30/6) --mất mạng 2 ngày--> đồng bộ 2/7
   |
   +-- partition 2026_06 còn gắn (ân hạn 45 ngày) --> INSERT thẳng, báo cáo tháng 6 đúng
   |
   +-- partition 2026_06 đã archive --> transaction_late --> job quý gộp lại khi ATTACH
~~~

### Unique toàn cục khi bảng đã partition theo tháng
PostgreSQL thực thi ràng buộc duy nhất **trong từng partition**, và bắt buộc mọi unique index trên bảng partition phải chứa cột khóa partition. UNIQUE (account_id, external_id) không chứa value_date nên không tạo được; UNIQUE (account_id, external_id, value_date) chỉ chặn trùng trong cùng ngày giá trị, còn bản gửi lại đổi value_date một ngày là lọt. Giải pháp là bảng registry riêng partition HASH theo account_id:

~~~sql
CREATE TABLE txn_idempotency_registry (
    account_id  bigint NOT NULL,
    external_id text   NOT NULL,
    txn_id      bigint NOT NULL,
    PRIMARY KEY (account_id, external_id)
) PARTITION BY HASH (account_id);
-- 16 bucket (tạo đủ 16 partition con trước khi dùng): cùng một account_id luôn băm vào cùng một bucket
~~~

Vì cùng cặp (account_id, external_id) luôn rơi vào đúng một bucket, kiểm tra duy nhất cục bộ trong bucket đó **chính là** duy nhất toàn cục cho cặp đó. Ứng dụng ghi registry và transaction trong cùng một database transaction: chèn registry trước, đụng khóa thì rollback và coi là bản gửi lại của giao dịch cũ (idempotency là bảo đảm gửi lại nhiều lần vẫn chỉ tạo một kết quả). Đánh đổi là thêm một INSERT và dung lượng registry tăng theo số giao dịch, nhưng registry chỉ lưu khóa và txn_id nên nhẹ hơn nhiều bản giao dịch đầy đủ, và có thể archive theo chính sách riêng. Tuyệt đối không kiểm tra trùng bằng SELECT rồi tin rằng an toàn: hai request gửi lại đồng thời cùng lọt qua bước SELECT trống trước khi kịp INSERT (race condition), khóa chỉ an toàn khi database tự chặn lúc ghi.

### Bảng trade-off partition key
| Lựa chọn khóa partition | Báo cáo theo value_date | Dữ liệu đến trễ | Query theo thời gian hệ thống |
|---|---|---|---|
| created_at theo tháng | Lệch kỳ, không prune được | Vào sai tháng âm thầm | Nhanh |
| value_date theo tháng | Đúng kỳ, prune còn 1 partition | Rơi đúng tháng, cần ân hạn | Quét nhiều partition, thường là query admin hiếm |
| Tách bảng ingestion riêng theo created_at | Đúng kỳ cho bảng nghiệp vụ | Rơi đúng tháng | Tra bảng ingestion nhỏ thay vì bảng giao dịch |

### Lỗi hay gặp
- **Partition theo created_at rồi truy vấn kế toán theo value_date**: không báo lỗi, chỉ chậm và số liệu lệch kỳ, thường phát hiện vào ngày khóa sổ.
- **Cho phép UPDATE value_date sửa sai**: dòng nhảy partition, khóa và báo cáo cũ sai theo; sửa sai phải là dòng điều chỉnh mới.
- **DETACH ngay ngày 1 tháng sau**: POS đến trễ trong 72 giờ đầu tháng đổ lỗi hàng loạt vào staging hoặc tràn DEFAULT partition.
- **Quên tạo trước partition tháng sau (premake)**: INSERT ngày 1 lúc 00:00 lỗi "no partition of relation found for row" đúng vào giờ cao điểm.
- **Tin unique trong tháng là unique toàn cục**: đối tác gửi lại giao dịch đổi ngày giá trị làm trùng tiền thật.
- **Để POS sai đồng hồ gán value_date tương lai**: dữ liệu rơi vào partition chưa tạo hoặc sai kỳ; server phải chặn khoảng hợp lý ngay ở cổng nhận.

### Ví dụ đời thực
Chuỗi bán lẻ 4.200 cửa hàng POS offline, doanh thu tháng khoảng 5.200 tỷ VND, live partition theo tháng trên created_at giữ 7 năm. Đêm khóa sổ 30/6/2026, kế toán thấy doanh thu tháng 6 thiếu 0,8%. Điều tra: 18.400 giao dịch bán ngày 30/6 tại các cửa hàng mất mạng cuối tuần, đồng bộ 1–3/7 với tổng 41,6 tỷ VND, đã nằm trong partition tháng 7 nên báo cáo tháng 6 thiếu và tháng 7 sẽ thừa. Sau khi đổi khóa partition sang value_date bất biến có kiểm tra đồng hồ ở server, đặt ân hạn 45 ngày trước khi DETACH sang archive schema, và registry HASH 16 bucket cho (account_id, external_id) toàn cục: khóa sổ tháng 7 báo cáo tháng 6 chạy 45 mili-giây trên đúng 1 partition thay vì 6,2 giây quét 84 partition; riêng quý đó chỉ có 37 giao dịch đến trễ quá 45 ngày vào staging và được gộp ở lần ATTACH quý. Ba tháng sau không còn ticket lệch kỳ, và truy vấn kiểm toán 3 năm qua view hợp nhất partition nóng cộng archive chạy 11 giây được chấp nhận vì tần suất thấp.

### Trả lời mẫu khi phỏng vấn
"Điểm mấu chốt là phân biệt thời gian ghi nhận với ngày giá trị của nghiệp vụ. Tôi partition RANGE theo tháng trên value_date do POS gán và khóa cứng không cho UPDATE, vì báo cáo kế toán lọc theo value_date mới prune được xuống đúng một partition; partition theo created_at khiến mọi truy vấn kỳ đều quét hết 84 partition và giao dịch trễ rơi sai tháng. Để đỡ dữ liệu đến trễ, partition tháng vẫn ghi được trong 45 ngày ân hạn rồi mới DETACH sang archive; trễ hơn nữa vào bảng staging nhỏ và gộp lại mỗi quý bằng ATTACH tạm thời trong cửa sổ bảo trì, tránh DEFAULT partition giấu dữ liệu. Unique toàn cục không thể đặt trên bảng tháng vì PostgreSQL chỉ chặn trùng trong từng partition, nên tôi dùng registry partition HASH theo account_id: cùng cặp khóa luôn vào cùng bucket nên duy nhất cục bộ trong bucket là duy nhất toàn cục, ghi cùng transaction với giao dịch. Tôi từng sửa lệch khóa sổ 41 tỷ đồng của một chuỗi bán lẻ bằng đúng thiết kế này, còn premake partition và chặn đồng hồ POS sai là hai việc vận hành không thể quên."

> Senior tip: Khi được hỏi "partition theo tháng thế nào", câu trả lời ăn điểm không nằm ở cú pháp CREATE TABLE mà ở việc chọn partition key theo **ngày của nghiệp vụ** thay vì mốc thời gian hệ thống, cộng kỷ luật ân hạn trước DETACH và một registry chống trùng xuyên tháng. Nói thêm vì sao DEFAULT partition là cái bẫy im lặng cho thấy bạn đã vận hành partition thật chứ không chỉ học cú pháp.
`,
  follow: [
    'Vì sao UPDATE value_date để sửa sai lại nguy hiểm hơn tạo dòng điều chỉnh mới?',
    'ATTACH partition cũ để gộp dữ liệu đến trễ tốn chi phí ở bước nào và khi nào nên gộp thay vì giữ staging vĩnh viễn?',
    'Registry HASH theo account_id bảo đảm unique toàn cục bằng cơ chế nào, và khi nào 16 bucket là chưa đủ?'
  ],
  tags: ['partitioning', 'RANGE', 'value_date', 'late-arriving', 'DETACH', 'ATTACH', 'grace period', 'idempotency', 'unique constraint', 'HASH partition', 'retention', 'lead']
}
);