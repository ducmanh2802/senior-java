/* Topic scm — nghiệp vụ chuỗi cung ứng: nhập/xuất kho, tồn kho, đơn hàng, mua hàng; dữ liệu và SQL/Python cho các nghiệp vụ này. Format: AGENTS.md mục 4–6. */
(window.QUESTIONS = window.QUESTIONS || []).push(
  {
    id: 'scm-001',
    topic: 'scm',
    level: 'mid',
    q: 'Bạn chưa từng làm chuỗi cung ứng. Hãy mô tả luồng hàng và luồng chứng từ từ lúc mua hàng tới lúc giao cho khách (PO, GRN, SO, DO, invoice), và mỗi bước để lại dữ liệu gì trong các bảng orders, order_lines, inventory, stock_movements, purchase_orders?',
    a: `**Tóm tắt:** Chuỗi cung ứng có hai nửa nối nhau qua **tồn kho**: nửa mua (đặt hàng nhà cung cấp bằng **PO**, nhận hàng bằng **GRN** làm tồn tăng) và nửa bán (khách đặt **SO**, kho soạn và xuất bằng **DO** làm tồn giảm, rồi xuất **invoice**). Mỗi bước tạo một chứng từ và một hoặc nhiều dòng trong sổ chuyển động kho; dữ liệu đúng khi số lượng chứng từ khớp với số lượng hàng đã đi qua cửa kho.

### Luồng hàng và luồng chứng từ
Hàng hoá đi một chiều (nhà cung cấp → kho → khách), còn chứng từ là "bằng chứng" cho từng bước. Mỗi chứng từ trả lời một câu hỏi: ai cam kết gì, ai giao gì, ai trả tiền gì.

~~~flow
title: Luồng chứng từ cơ bản
dir: LR
sup((Nhà cung cấp)) -> po[PO: đơn mua]
po -> grn[GRN: phiếu nhập kho]
grn -> inv[(inventory + stock_movements)]
cus((Khách hàng)) -> so[SO: đơn bán]
so -> inv: giữ hàng
inv -> dlv[DO: phiếu xuất / giao]
dlv -> bill[Invoice: hoá đơn]
~~~

| Chứng từ | Ai tạo | Ý nghĩa | Ảnh hưởng tồn kho |
|---|---|---|---|
| PO (Purchase Order) | phòng mua | cam kết mua X cái giá Y | không đổi on-hand, tăng **on-order** |
| GRN (Goods Receipt Note) | thủ kho | đã nhận thực tế bao nhiêu | **tăng on-hand** (+qty) |
| SO (Sales Order) | bán hàng | khách cam kết mua | tăng **reserved** (giữ hàng) |
| DO (Delivery Order) | kho | đã soạn và giao bao nhiêu | **giảm on-hand** (-qty), giảm reserved |
| Invoice | kế toán | đề nghị thanh toán theo số đã giao | không đổi tồn, ghi doanh thu |

Vì sao tách SO và DO: khách đặt 100 nhưng kho chỉ giao được 60 hôm nay (giao một phần), nên "đã đặt" và "đã giao" là hai con số khác nhau. Tương tự PO 500 nhưng GRN chỉ 480 vì thiếu hàng.

### Dữ liệu từng bước để lại
- {{purchase_orders}}: po_id, supplier_id, sku_id, qty, unit_price, order_date, expected_date, status (OPEN, PARTIAL, CLOSED).
- {{stock_movements}}: sku_id, warehouse_id, movement_date, qty (dương nhập, âm xuất), move_type (GRN, DO, ADJ, TRANSFER), ref_doc (số PO hoặc SO). Đây là **sổ cái** của kho, chỉ thêm, không sửa.
- {{inventory}}: sku_id, warehouse_id, on_hand, reserved: số dư hiện tại, được cập nhật cùng transaction với stock_movements.
- {{orders}} / {{order_lines}}: order_id, customer_id, warehouse_id, status, created_at; dòng có qty, shipped_qty.

~~~sql
-- Đối chiếu: PO đã CLOSED nhưng tổng nhập thực tế khác số đặt
SELECT po.po_id, po.qty AS ordered_qty,
       NVL(SUM(sm.qty), 0) AS received_qty
FROM purchase_orders po
LEFT JOIN stock_movements sm
       ON sm.ref_doc = po.po_id AND sm.move_type = 'GRN'
WHERE po.status = 'CLOSED'
GROUP BY po.po_id, po.qty
HAVING NVL(SUM(sm.qty), 0) <> po.qty;   -- nhận thiếu/thừa mà vẫn đóng PO
~~~

### Bẫy dữ liệu thường gặp
- Một PO có nhiều GRN (giao nhiều đợt), một SO có nhiều DO: luôn join theo quan hệ 1-n, đừng giả định 1-1.
- Đơn vị tính khác nhau: PO đặt theo thùng (1 thùng = 24 lon), kho nhập theo lon. Thiếu bảng quy đổi UoM là lệch số ngay.
- Ngày: order_date (ngày đặt), movement_date (ngày hàng thực đi qua cửa), ngày hạch toán có thể khác nhau; báo cáo phải nói rõ dùng ngày nào.

### Ví dụ đời thực
Công ty hư cấu **Minh Phát Distribution** có 3 kho, 8.000 SKU. Báo cáo "hàng đang về" lấy thẳng từ purchase_orders status OPEN nên báo 1,2 tỷ đồng hàng đang về, trong khi kho đã nhận một phần 40% số PO đó. Sửa thành on-order = qty đặt trừ tổng GRN theo từng PO; con số thật còn 0,74 tỷ, phòng mua ngừng đặt trùng khoảng 15% đơn tháng sau.

### Trả lời mẫu khi phỏng vấn
"Tôi hình dung chuỗi cung ứng là hai nửa nối nhau qua tồn kho. Nửa mua bắt đầu bằng PO gửi nhà cung cấp; PO chỉ là cam kết, chưa làm tăng tồn. Khi hàng tới, thủ kho đếm thực tế và lập GRN, lúc đó on-hand mới tăng và một dòng nhập được ghi vào stock_movements. Nửa bán bắt đầu bằng SO của khách, hệ thống giữ hàng bằng cách tăng reserved. Kho soạn hàng, đóng gói và xuất theo DO, on-hand giảm, cuối cùng kế toán xuất invoice theo số đã giao chứ không theo số đặt. Điểm tôi luôn chú ý khi làm dữ liệu là quan hệ một-nhiều: một PO có nhiều đợt nhận, một SO có nhiều đợt giao, và đơn vị tính có thể khác nhau giữa mua và kho. Tôi coi stock_movements là sổ cái chỉ thêm, còn inventory là số dư tính từ sổ cái đó, nên mọi báo cáo đối chiếu tôi đều kiểm bằng cách cộng lại sổ chuyển động."

> Senior tip: Trong tuần đầu ở dự án SCM, hãy xin một chứng từ thật của mỗi loại (PO, GRN, SO, DO) và lần theo nó qua từng bảng. Vẽ được đường đi của một mã hàng từ PO tới invoice giúp bạn hiểu dữ liệu nhanh hơn đọc 50 trang tài liệu.`,
    follow: [
      'Vì sao on-order không nên lấy thẳng từ trạng thái OPEN của PO?',
      'Một PO đặt theo thùng nhưng kho nhập theo cái: bạn thiết kế bảng quy đổi đơn vị thế nào?',
      'Invoice tính theo số đặt hay số giao? Lệch nhau thì xử lý ra sao?'
    ],
    tags: ['scm', 'PO', 'GRN', 'SO', 'DO', 'document-flow']
  },
  {
    id: 'scm-002',
    topic: 'scm',
    level: 'mid',
    q: 'Quy trình nhập kho (inbound) gồm những bước nào từ lúc xe hàng tới cửa kho? Bạn xử lý dữ liệu thế nào khi nhận thiếu, nhận thừa, hàng lỗi QC, và putaway ghi gì vào stock_movements?',
    a: `**Tóm tắt:** Inbound gồm: hẹn lịch nhận (ASN), dỡ hàng và đếm đối chiếu với PO, kiểm tra chất lượng (QC), lập **GRN**, rồi **putaway** (cất hàng vào vị trí kệ). Hàng chỉ được tính là **available** sau QC đạt và putaway xong; trước đó nằm ở trạng thái chờ (receiving, QC hold). Nhận thiếu thì PO còn mở phần còn lại, nhận thừa thì từ chối hoặc nhận trong ngưỡng dung sai, hàng lỗi thì chuyển sang tồn bị chặn (blocked) và lập phiếu trả nhà cung cấp.

### Từng bước và vì sao cần
1. **ASN** (Advance Shipping Notice): nhà cung cấp báo trước sẽ giao gì, bao nhiêu, xe nào. Kho dùng để sắp xếp nhân lực và cửa dỡ hàng.
2. **Đếm và đối chiếu**: so số thực nhận với PO. Đây là chỗ phát hiện thiếu/thừa. Đếm sai ở đây thì mọi số sau đều sai.
3. **QC**: kiểm mẫu hoặc toàn bộ. Hàng chưa qua QC không được bán, vì vậy phải có trạng thái tồn riêng.
4. **GRN**: chứng từ xác nhận đã nhận; kế toán dựa vào GRN để ghi nhận công nợ phải trả (đối chiếu ba bên: PO, GRN, hoá đơn nhà cung cấp).
5. **Putaway**: chuyển từ khu nhận (dock) lên vị trí kệ (bin). Đây là một lần chuyển nội bộ, không đổi tổng tồn của kho nhưng đổi vị trí và trạng thái.

| Tình huống | Xử lý nghiệp vụ | Dữ liệu |
|---|---|---|
| Nhận thiếu (480/500) | GRN 480, PO sang PARTIAL | còn 20 on-order hoặc đóng PO nếu nhà cung cấp huỷ |
| Nhận thừa (520/500, +4%) | dung sai ví dụ 2%: nhận tối đa 510, 10 cái vượt thì trả lại hoặc chờ phòng mua duyệt | cờ over-receipt, cần duyệt |
| QC lỗi 15 cái | chuyển sang trạng thái BLOCKED | movement QC_BLOCK, sau đó RTV (return to vendor) |
| Sai mã hàng | không nhập, lập biên bản | không tạo movement |

### Ghi vào stock_movements thế nào
Mỗi bước đổi trạng thái là một dòng movement, nên lịch sử tái dựng được. Ví dụ PO-7781, 500 cái SKU 1001, nhận 480, lỗi 15:

~~~sql
-- Sổ chuyển động của một lần nhận (Oracle 19c)
SELECT movement_date, move_type, stock_status, qty, ref_doc
FROM stock_movements
WHERE ref_doc = 'PO-7781' AND sku_id = 1001
ORDER BY movement_date;
-- 08:10 GRN        RECEIVING  +480  PO-7781
-- 10:30 QC_PASS    RECEIVING  -465  PO-7781
-- 10:30 QC_PASS    AVAILABLE  +465  PO-7781   (sau putaway)
-- 10:30 QC_BLOCK   RECEIVING  -15   PO-7781
-- 10:30 QC_BLOCK   BLOCKED    +15   PO-7781
~~~
Mỗi lần chuyển trạng thái ghi một cặp âm/dương, tổng toàn kho vẫn +480. Vì sao không chỉ UPDATE cột status: mất dấu vết ai chuyển, khi nào, bao nhiêu; kiểm kê và kiểm toán cần dấu vết đó.

~~~text
# Polars: PO nào nhận lệch quá 2% so với số đặt
import polars as pl
grn = (pl.scan_parquet("stock_movements/*.parquet")
         .filter(pl.col("move_type") == "GRN")
         .group_by("ref_doc").agg(pl.col("qty").sum().alias("received")))
po = pl.scan_parquet("purchase_orders/*.parquet").select("po_id", "qty")
diff = (po.join(grn, left_on="po_id", right_on="ref_doc", how="left")
          .with_columns(pl.col("received").fill_null(0))
          .with_columns(((pl.col("received") - pl.col("qty")) / pl.col("qty")).alias("gap"))
          .filter(pl.col("gap").abs() > 0.02)
          .collect())
~~~

### Bẫy dữ liệu
- Tính hàng RECEIVING là available: bán hàng chưa QC, rồi phải thu hồi.
- GRN lập trước khi đếm xong (để kịp chốt ngày) rồi sửa lại bằng UPDATE: sổ cái mất tính chỉ-thêm. Đúng là lập movement điều chỉnh.
- Ngày GRN và ngày hoá đơn nhà cung cấp khác tháng: báo cáo hàng đã nhận chưa có hoá đơn (GRNI) phải tính riêng.

### Ví dụ đời thực
Công ty hư cấu **Hải Đăng Foods** nhận 120 xe/ngày. App bán hàng đọc on-hand gồm cả hàng đang QC, trung bình 2 giờ mỗi lô. Tháng 6 có 210 đơn bán hàng chưa QC, 18 đơn dính lô lỗi phải thu hồi. Sau khi tách stock_status và chỉ bán AVAILABLE, số đơn thu hồi về 0, đổi lại thời gian từ xe tới kệ được đo và rút từ 2,1 giờ xuống 1,3 giờ.

### Trả lời mẫu khi phỏng vấn
"Inbound với tôi gồm năm bước: nhà cung cấp gửi ASN, kho dỡ hàng và đếm đối chiếu với PO, QC, lập GRN, rồi putaway lên kệ. Điểm quan trọng nhất về dữ liệu là hàng vừa nhận chưa phải hàng bán được. Tôi tách tồn theo trạng thái: RECEIVING, AVAILABLE, BLOCKED, và mỗi lần chuyển trạng thái ghi một cặp movement âm dương thay vì update, để tổng kho không đổi mà lịch sử vẫn đầy đủ. Nhận thiếu thì PO chuyển PARTIAL, phần còn lại vẫn là on-order hoặc đóng nếu nhà cung cấp huỷ. Nhận thừa thì chỉ nhận trong dung sai đã thoả thuận, ví dụ 2%, vượt thì cần duyệt. Hàng lỗi QC chuyển BLOCKED rồi trả nhà cung cấp. Khi làm báo cáo tôi thường viết một query đối chiếu PO với tổng GRN để bắt các PO đóng sai, vì đó là nguồn lệch công nợ phổ biến."

> Senior tip: Hỏi ngay nghiệp vụ "dung sai nhận hàng" và "ai được duyệt nhận thừa". Hai quy tắc này thường chỉ nằm trong đầu thủ kho; khi migrate mà không mã hoá chúng thành dữ liệu, báo cáo lệch PO sẽ báo động giả hàng trăm dòng mỗi ngày.`,
    follow: [
      'Đối chiếu ba bên (three-way match) PO, GRN, hoá đơn là gì và lệch thì xử lý ra sao?',
      'Vì sao chuyển trạng thái tồn bằng cặp movement âm/dương thay vì UPDATE cột status?',
      'Báo cáo GRNI (đã nhận chưa có hoá đơn) cuối tháng tính thế nào?'
    ],
    tags: ['scm', 'inbound', 'GRN', 'QC', 'putaway', 'stock_movements']
  },
  {
    id: 'scm-003',
    topic: 'scm',
    level: 'mid',
    q: 'Quy trình xuất kho (outbound) gồm picking, packing, shipping hoạt động thế nào? FIFO, FEFO và LIFO khác nhau ra sao, và bạn viết SQL chọn lô theo FEFO cho một dòng đơn cần 300 cái thế nào?',
    a: `**Tóm tắt:** Outbound gồm: tạo lệnh soạn (pick list) từ đơn đã giữ hàng, **picking** lấy hàng từ kệ theo lô/vị trí, **packing** đóng gói và kiểm đếm, **shipping** bàn giao cho vận chuyển và trừ tồn. Chọn lô nào để lấy theo quy tắc: **FIFO** (nhập trước xuất trước), **FEFO** (hết hạn trước xuất trước, bắt buộc với thực phẩm, dược), **LIFO** (nhập sau xuất trước, ít dùng, thường cho hàng rời như cát, than). Chọn lô FEFO bằng SQL dùng tổng lũy kế {{SUM() OVER (ORDER BY expiry_date)}} để phân bổ dần cho tới khi đủ số cần.

### Từng bước và dữ liệu
1. **Wave/pick list**: gom nhiều đơn thành một đợt soạn theo khu vực để giảm quãng đường đi.
2. **Picking**: hệ thống chỉ định lấy lô nào, ở bin nào. Nhân viên quét mã để xác nhận. Lấy sai lô là lỗi nghiêm trọng với hàng có hạn dùng.
3. **Packing**: kiểm đếm lần hai, cân, in nhãn vận đơn.
4. **Shipping**: xe rời kho, lập DO, ghi movement âm, giảm on-hand và giảm reserved của đơn.

| Quy tắc | Sắp lô theo | Dùng khi | Rủi ro nếu sai |
|---|---|---|---|
| FIFO | ngày nhập tăng dần | hàng không hạn dùng, điện tử, may mặc | hàng cũ tồn lâu, lỗi thời |
| FEFO | hạn dùng tăng dần | thực phẩm, sữa, dược, mỹ phẩm | hàng hết hạn phải huỷ |
| LIFO | ngày nhập giảm dần | hàng rời xếp chồng | hàng đáy không bao giờ ra |

Lưu ý: FIFO ở đây là **quy tắc lấy hàng vật lý**, khác với FIFO là **phương pháp tính giá vốn** (xem câu định giá tồn kho). Hai cái có thể khác nhau trong cùng công ty.

### SQL phân bổ lô theo FEFO
Bảng {{inventory_lots}}(sku_id, warehouse_id, lot_no, expiry_date, qty_on_hand). Cần 300 cái SKU 2001 tại kho 3, và khách yêu cầu hạn dùng còn ít nhất 30 ngày:

~~~sql
SELECT lot_no, expiry_date, qty_on_hand,
       LEAST(qty_on_hand, :need - cum_before) AS pick_qty
FROM (
  SELECT l.lot_no, l.expiry_date, l.qty_on_hand,
         -- tổng các lô đứng TRƯỚC lô này theo FEFO
         NVL(SUM(l.qty_on_hand) OVER (
               ORDER BY l.expiry_date, l.lot_no
               ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING), 0) AS cum_before
  FROM inventory_lots l
  WHERE l.sku_id = :sku AND l.warehouse_id = :wh
    AND l.qty_on_hand > 0
    AND l.expiry_date >= TRUNC(SYSDATE) + 30   -- hạn còn tối thiểu
)
WHERE cum_before < :need          -- dừng khi đã đủ
ORDER BY expiry_date, lot_no;
~~~
Ví dụ chạy ngày 20/12/2026 (hạn tối thiểu 19/01/2027, nên một lô hạn 10/01/2027 nếu có sẽ bị loại ngay ở WHERE): lô A hạn 25/01/2027 còn 120, lô B hạn 10/02/2027 còn 150, lô C hạn 25/02/2027 còn 200. cum_before lần lượt 0, 120, 270, nên lấy A 120, B 150, C 30. Thêm {{lot_no}} vào ORDER BY để thứ tự **xác định** khi hai lô cùng hạn; thiếu nó thì mỗi lần chạy có thể chọn khác nhau.

~~~text
# Cùng logic bằng Polars (một SKU, một kho)
import polars as pl
lots = (df.filter((pl.col("qty_on_hand") > 0) & (pl.col("expiry_date") >= min_expiry))
          .sort(["expiry_date", "lot_no"])
          .with_columns((pl.col("qty_on_hand").cum_sum() - pl.col("qty_on_hand")).alias("cum_before"))
          .filter(pl.col("cum_before") < need)
          .with_columns(pl.min_horizontal("qty_on_hand", need - pl.col("cum_before")).alias("pick_qty")))
~~~

### Bẫy thực tế
- Query trên chỉ đọc; hai đơn đồng thời có thể chọn cùng lô. Phải giữ lô ({{SELECT ... FOR UPDATE SKIP LOCKED}} hoặc cột reserved theo lô) trong cùng transaction.
- Hạn dùng tối thiểu khác nhau theo khách (siêu thị đòi còn 2/3 hạn): tham số hoá, đừng hard-code 30.
- Lô bị BLOCKED (QC) vẫn có qty_on_hand: phải lọc theo trạng thái.

### Ví dụ đời thực
Công ty hư cấu **Sữa Đồng Xanh** soạn hàng theo FIFO ngày nhập. Một lô nhập muộn nhưng hạn ngắn hơn (nhà cung cấp giao hàng cũ) nằm kho tới hết hạn: huỷ 1.800 thùng, khoảng 540 triệu đồng một quý. Chuyển sang FEFO kèm hạn tối thiểu theo khách, hàng huỷ do hết hạn giảm 72% trong quý tiếp theo.

### Trả lời mẫu khi phỏng vấn
"Outbound gồm tạo pick list từ các đơn đã giữ hàng, picking theo lô và vị trí, packing có kiểm đếm lần hai, rồi shipping, lúc đó mới ghi movement âm và giảm tồn. Chọn lô theo quy tắc của ngành hàng: FIFO cho hàng không có hạn, FEFO cho thực phẩm và dược, LIFO hiếm khi dùng. Tôi cũng phân biệt FIFO lấy hàng vật lý với FIFO tính giá vốn, hai khái niệm khác nhau. Về SQL, tôi phân bổ FEFO bằng tổng lũy kế các lô đứng trước theo expiry_date, lấy lô nào có tổng trước nhỏ hơn số cần, và số lấy là min giữa tồn lô với phần còn thiếu. Tôi luôn thêm lot_no vào ORDER BY để kết quả xác định, lọc lô bị khoá QC và tham số hoá hạn dùng tối thiểu theo khách. Cuối cùng query chọn lô phải đi cùng cơ chế giữ lô trong transaction, nếu không hai đơn đồng thời sẽ lấy trùng."

> Senior tip: Khi migrate logic chọn lô sang Python, chạy song song bản cũ và bản mới trên một tuần đơn thật, so từng cặp (đơn, lô, số lượng). Khác biệt hầu như luôn đến từ thứ tự khi hai lô cùng hạn, không phải từ công thức.`,
    follow: [
      'Hai đơn đồng thời cùng chọn một lô: bạn dùng SKIP LOCKED hay cột reserved theo lô, vì sao?',
      'Khách đòi hạn dùng còn ít nhất 2/3 vòng đời sản phẩm: bạn biểu diễn ràng buộc đó trong dữ liệu thế nào?',
      'Wave picking giảm quãng đường nhân viên đi bằng cách nào?'
    ],
    tags: ['scm', 'outbound', 'picking', 'FIFO', 'FEFO', 'window-function']
  },
  {
    id: 'scm-004',
    topic: 'scm',
    level: 'senior',
    q: 'Phân biệt on-hand, reserved, available (ATP) và in-transit. Bạn tính tồn kho tại một thời điểm bất kỳ trong quá khứ thế nào: cộng dồn sổ chuyển động (event sourcing) hay lưu snapshot? Trade-off ra sao?',
    a: `**Tóm tắt:** **On-hand** là số đang nằm vật lý trong kho; **reserved** là phần đã hứa cho đơn chưa xuất; **available** = on-hand trừ reserved trừ hàng bị khoá; **ATP** (Available To Promise) mở rộng thêm theo thời gian: available hôm nay cộng hàng sắp về (PO, in-transit) trừ nhu cầu đã cam kết theo từng ngày. Tồn quá khứ tính được bằng **cộng dồn stock_movements** (chính xác tuyệt đối nhưng chậm khi bảng lớn) hoặc **snapshot cuối ngày/tháng cộng movement sau snapshot** (nhanh, là cách dùng thực tế).

### Các con số tồn kho
| Khái niệm | Công thức | Ai dùng |
|---|---|---|
| On-hand | tổng movement đã thực hiện tại kho | kế toán, kiểm kê |
| Reserved | tổng qty các dòng đơn đã giữ chưa xuất | bán hàng |
| Blocked | hàng QC lỗi, hư hỏng, chờ trả | QA |
| Available | on-hand - reserved - blocked | màn hình bán hàng |
| In-transit | đã xuất kho A, chưa nhận ở kho B (chuyển kho) hoặc nhà cung cấp đã gửi hàng nhưng kho chưa nhận | điều phối |
| On-order | PO đặt nhưng chưa nhận | mua hàng |
| ATP theo ngày d | available + nhận dự kiến đến d - cam kết đến d | hứa ngày giao |

Vì sao cần in-transit: khi chuyển 200 cái từ Hà Nội vào TP.HCM, hàng đã rời kho HN (on-hand HN giảm) nhưng chưa tới HCM. Không có in-transit thì tổng tồn công ty "mất" 200 cái trong 3 ngày xe chạy.

### Tồn tại thời điểm bất kỳ
**Event sourcing**: on-hand tại thời điểm T = tổng mọi movement có movement_date nhỏ hơn hoặc bằng T. Đúng tuyệt đối vì sổ cái chỉ thêm, nhưng với 600 triệu dòng thì mỗi lần hỏi phải quét lịch sử nhiều năm.

**Snapshot + delta**: mỗi cuối ngày lưu bảng {{inventory_snapshot}}(snap_date, sku_id, warehouse_id, on_hand). Tồn tại T = snapshot gần nhất trước T cộng movement từ sau snapshot tới T.

~~~sql
-- Tồn on-hand lúc 14:00 ngày 15/12/2026, theo sku và kho
SELECT s.sku_id, s.warehouse_id,
       s.on_hand + NVL(SUM(m.qty), 0) AS on_hand_at_t
FROM inventory_snapshot s
LEFT JOIN stock_movements m
       ON m.sku_id = s.sku_id AND m.warehouse_id = s.warehouse_id
      AND m.movement_date >= DATE '2026-12-15'                 -- sau snapshot 14/12 cuối ngày
      AND m.movement_date <  TIMESTAMP '2026-12-15 14:00:00'
WHERE s.snap_date = DATE '2026-12-14'
GROUP BY s.sku_id, s.warehouse_id, s.on_hand;
~~~
Lưu ý: SKU lần đầu nhập trong khoảng delta không có dòng snapshot nên bị thiếu; bản đầy đủ phải UNION các cặp (sku, kho) mới xuất hiện trong movement. Cách đọc plan và partition cho stock_movements đã nằm ở nhóm câu SQL, ở đây tập trung vào nghiệp vụ.

| Tiêu chí | Event sourcing thuần | Snapshot + delta | Chỉ bảng số dư |
|---|---|---|---|
| Hỏi tồn quá khứ | được, chậm | được, nhanh | không được |
| Lưu trữ | chỉ movement | movement + snapshot | nhỏ nhất |
| Sửa sai lịch sử | thêm movement bù | phải tính lại snapshot từ ngày sai | không truy được |
| Dùng cho | kiểm toán, đối soát | báo cáo, BI | màn hình realtime |

### Kiểm tra nhất quán
Bất biến quan trọng nhất: snapshot ngày d cộng movement ngày d+1 phải bằng snapshot ngày d+1. Chạy kiểm tra này hằng ngày bắt được movement ghi lùi ngày (back-dated) hoặc snapshot chạy trước khi giao dịch cuối ngày commit.

### Ví dụ đời thực
Công ty hư cấu **Thành An Retail** có 25 kho. Báo cáo tồn cuối tháng tính bằng cộng dồn toàn bộ 4 năm movement, chạy 40 phút. Thêm snapshot cuối ngày (8 triệu dòng/ngày nén parquet khoảng 90 MB) và tính delta: báo cáo còn 25 giây. Kiểm tra bất biến hằng ngày phát hiện 0,3% dòng chênh do một job nhập điều chỉnh ghi movement_date lùi 2 ngày sau khi snapshot đã chốt.

### Trả lời mẫu khi phỏng vấn
"Tôi tách rõ năm con số. On-hand là hàng vật lý trong kho. Reserved là phần đã hứa cho đơn chưa xuất. Available bằng on-hand trừ reserved trừ hàng bị khoá, đây là số màn hình bán hàng dùng. In-transit là hàng đang trên đường chuyển kho, để tổng tồn công ty không bị hụt. ATP thì thêm chiều thời gian: available cộng hàng dự kiến về trừ cam kết theo từng ngày, dùng để hứa ngày giao. Với câu hỏi tồn tại một thời điểm quá khứ, về lý thuyết chỉ cần cộng dồn stock_movements vì đó là sổ cái chỉ thêm, nhưng trên bảng hàng trăm triệu dòng thì chậm. Thực tế tôi dùng snapshot cuối ngày cộng movement sau snapshot. Tôi luôn chạy một kiểm tra bất biến hằng ngày: snapshot hôm qua cộng movement hôm nay phải bằng snapshot hôm nay, để bắt giao dịch ghi lùi ngày."

> Senior tip: Hỏi nghiệp vụ "giờ chốt ngày" là mấy giờ. Nhiều kho chạy ca đêm và chốt ngày lúc 6:00 sáng hôm sau, không phải 0:00; snapshot theo giờ hệ thống sẽ lệch với số thủ kho báo.`,
    follow: [
      'Movement bị ghi lùi ngày sau khi snapshot đã chốt: bạn tính lại snapshot thế nào cho rẻ?',
      'ATP theo ngày khác available ở điểm nào? Viết công thức ATP cho 7 ngày tới.',
      'Chuyển kho hai bước (xuất A, nhận B) ghi movement và in-transit thế nào?'
    ],
    tags: ['scm', 'inventory', 'ATP', 'in-transit', 'snapshot', 'event-sourcing']
  },
  {
    id: 'scm-005',
    topic: 'scm',
    level: 'senior',
    q: 'Định giá tồn kho theo bình quân gia quyền (weighted average) và FIFO khác nhau thế nào? Hãy tính một ví dụ cụ thể, giải thích ảnh hưởng tới giá vốn (COGS) và lợi nhuận, và cách tính lại giá bình quân khi migrate từ Oracle sang Python.',
    a: `**Tóm tắt:** Định giá tồn kho trả lời câu "hàng đã bán có giá vốn bao nhiêu". **Bình quân gia quyền** (weighted average, kiểu tính lại sau mỗi lần nhập) gộp mọi lô thành một giá trung bình, cập nhật mỗi lần nhập: giá mới = (giá trị tồn cũ + giá trị nhập) / (số lượng tồn cũ + số lượng nhập). **FIFO** giả định hàng nhập trước bán trước, nên giá vốn lấy theo giá các lô cũ nhất. Khi giá mua tăng, FIFO cho giá vốn thấp hơn và lợi nhuận cao hơn bình quân; tổng giá trị (giá vốn + tồn cuối) luôn bằng nhau.

### Ví dụ số
Đầu kỳ: 100 cái giá 50.000. Nhập 300 cái giá 54.000. Bán 250 cái.

**Bình quân gia quyền**: giá mới = (100 x 50.000 + 300 x 54.000) / 400 = 21.200.000 / 400 = **53.000**.
- COGS = 250 x 53.000 = 13.250.000
- Tồn cuối = 150 x 53.000 = 7.950.000

**FIFO**: lấy 100 cái lô cũ rồi 150 cái lô mới.
- COGS = 100 x 50.000 + 150 x 54.000 = 13.100.000
- Tồn cuối = 150 x 54.000 = 8.100.000

Cả hai: COGS + tồn cuối = 21.200.000. Khác biệt chỉ là **phân bổ** giữa kỳ này và kỳ sau.

| Tiêu chí | Bình quân gia quyền | FIFO |
|---|---|---|
| Giá vốn khi giá tăng | cao hơn | thấp hơn (lãi cao hơn) |
| Tồn cuối kỳ | sát giá trung bình | sát giá mua gần nhất |
| Dữ liệu cần | số lượng + giá trị tồn hiện tại | từng lớp (layer) lô còn lại |
| Độ phức tạp | thấp | cao: phải theo dõi layer |
| Nhạy với thứ tự giao dịch | có: nhập trước hay xuất trước trong ngày đổi giá | ít: tổng giá vốn kỳ không đổi (khi tồn không âm), chỉ đổi giá vốn gán cho từng lần xuất |

Chế độ kế toán doanh nghiệp Việt Nam (Thông tư 99/2025/TT-BTC, thay Thông tư 200/2014/TT-BTC từ 01/01/2026) và IFRS đều cho phép bình quân gia quyền và FIFO; IFRS **không** cho phép LIFO. Chọn phương pháp là quyết định của kế toán, dev chỉ phải tính đúng và nhất quán.

### Vì sao thứ tự giao dịch quan trọng
Giá bình quân tính lại tại **mỗi lần nhập**, nên lần xuất phải dùng giá tại đúng thời điểm xuất. Nếu trong ngày xuất 50 cái lúc 9:00 rồi nhập lúc 14:00, xuất lúc 9:00 phải dùng giá cũ. Gom theo ngày rồi tính một giá là sai. Đây là lý do logic này trên Oracle thường viết bằng PL/SQL vòng lặp theo thứ tự movement.

~~~text
# Tính lại giá bình quân gia quyền theo đúng thứ tự movement (một sku, một kho)
def moving_average(moves):            # moves đã sort theo (movement_date, movement_id)
    qty, value = 0, 0.0
    out = []
    for m in moves:
        if m["qty"] > 0:              # nhập: giá trị cộng theo giá nhập
            value += m["qty"] * m["unit_cost"]
            qty += m["qty"]
            cost = m["unit_cost"]
        else:                         # xuất: định giá theo giá bình quân hiện tại
            avg = value / qty if qty else 0.0
            cost = avg
            value += m["qty"] * avg   # qty âm nên value giảm
            qty += m["qty"]
        out.append((m["movement_id"], cost, round(value / qty, 2) if qty else 0.0))
    return out
~~~
Vòng lặp này mang tính tuần tự nên không vector hoá trọn được; với Polars, cách thực tế là {{group_by("sku_id", "warehouse_id")}} rồi chạy hàm trên từng nhóm, hoặc dùng {{map_groups}} khi số nhóm vừa phải. Dùng Decimal hoặc làm tròn theo đúng quy tắc của hệ thống cũ, nếu không sẽ lệch vài đồng mỗi dòng và cộng lại thành lệch lớn.

### Bẫy dữ liệu
- Tồn về 0 hoặc âm (xuất trước khi nhập được ghi): chia cho 0, hoặc giá bình quân âm. Hệ thống cũ xử lý thế nào thì phải copy đúng quy tắc đó.
- Hàng trả lại từ khách: nhập lại theo giá vốn lúc bán, không theo giá mua mới.
- Chi phí vận chuyển, thuế nhập khẩu được phân bổ vào giá nhập (landed cost) sau khi đã có GRN: phải tính lại giá từ thời điểm nhập.

### Ví dụ đời thực
Công ty hư cấu **Phú Gia Electronics** migrate báo cáo giá vốn từ PL/SQL sang Python. Bản đầu gom movement theo ngày rồi tính bình quân, kết quả lệch 0,8% COGS tháng (khoảng 1,9 tỷ đồng) so với sổ kế toán. Sửa sang tính theo đúng thứ tự (movement_date, movement_id), dùng Decimal làm tròn 2 chữ số như PL/SQL: lệch còn dưới 1.000 đồng trên toàn bộ 12.000 SKU.

### Trả lời mẫu khi phỏng vấn
"Định giá tồn kho quyết định giá vốn hàng bán. Với bình quân gia quyền, mỗi lần nhập tôi tính lại giá bằng tổng giá trị chia tổng số lượng; mỗi lần xuất lấy giá bình quân tại thời điểm đó. Với FIFO, giá vốn đi theo các lớp lô cũ nhất. Ví dụ tồn 100 cái giá 50 nghìn, nhập 300 giá 54 nghìn, bán 250: bình quân ra giá 53 nghìn, giá vốn 13,25 triệu; FIFO ra 13,1 triệu. Tổng giá vốn cộng tồn cuối của hai cách luôn bằng nhau, chỉ khác phân bổ giữa các kỳ. Khi migrate, điều tôi cẩn thận nhất là thứ tự giao dịch: giá bình quân phụ thuộc nhập trước hay xuất trước, nên không được gom theo ngày rồi tính. Tôi sort theo ngày và id movement, xử lý theo từng sku và kho, dùng Decimal làm tròn giống hệ thống cũ, rồi đối chiếu tổng giá vốn từng tháng với kế toán."

> Senior tip: Trước khi viết dòng code nào, xin kế toán một tháng sổ giá vốn đã chốt làm dữ liệu chuẩn (golden dataset). Migrate định giá mà không có số đối chiếu thì không ai ký nghiệm thu.`,
    follow: [
      'Tồn kho về âm rồi mới có phiếu nhập: giá bình quân tính thế nào cho đúng?',
      'Landed cost (phí vận chuyển, thuế) về sau GRN 10 ngày: bạn tính lại giá vốn ra sao?',
      'Vì sao vòng lặp giá bình quân khó vector hoá? Bạn tăng tốc nó thế nào trên 12.000 SKU?'
    ],
    tags: ['scm', 'inventory-valuation', 'weighted-average', 'FIFO', 'COGS']
  },
  {
    id: 'scm-006',
    topic: 'scm',
    level: 'senior',
    q: 'Thiết kế vòng đời trạng thái của đơn bán (order lifecycle): giữ hàng, giao một phần, huỷ, trả hàng. Khi nhiều người đặt cùng một SKU cùng lúc, bạn chống bán vượt tồn (oversell) trên Oracle thế nào?',
    a: `**Tóm tắt:** Đơn đi qua các trạng thái rõ ràng: NEW → CONFIRMED (đã giữ hàng) → PICKING → PARTIALLY_SHIPPED / SHIPPED → DELIVERED, cùng các nhánh CANCELLED và RETURNED. Chuyển trạng thái chỉ được theo các cạnh cho phép. Chống oversell bằng **cập nhật có điều kiện nguyên tử**: {{UPDATE inventory SET reserved = reserved + :q WHERE ... AND on_hand - reserved >= :q}} rồi kiểm tra số dòng bị ảnh hưởng; đọc rồi mới ghi ở hai câu riêng sẽ có race condition.

### Vòng đời và tác động tồn kho
~~~flow
title: Vòng đời đơn bán
dir: TB
new[NEW] -> conf[CONFIRMED: reserved tăng]
conf -> pick[PICKING]
pick -> part[PARTIALLY_SHIPPED]
pick -> ship[SHIPPED: on-hand giảm]
part -> ship
ship -> dlv[DELIVERED]
dlv -> ret[RETURNED: nhập lại]
new -> canc[CANCELLED]
conf -> canc: nhả reserved
~~~

| Chuyển trạng thái | on_hand | reserved | Ghi chú |
|---|---|---|---|
| NEW → CONFIRMED | 0 | +qty | giữ hàng, có hạn giữ |
| CONFIRMED → CANCELLED | 0 | -qty | nhả hàng |
| PICKING → PARTIALLY_SHIPPED (60/100) | -60 | -60 | giao một phần, còn giữ 40 |
| DELIVERED → RETURNED (5) | +5 | 0 | vào khu chờ QC, chưa available |

Vì sao cần hạn giữ hàng: đơn online chưa thanh toán giữ hàng mãi sẽ "khoá" tồn; job định kỳ nhả reserved cho đơn quá 30 phút chưa thanh toán.

### Race condition khi đặt đồng thời
Tồn available = 1. Hai request cùng đọc thấy 1, cùng ghi reserved + 1: bán 2 cái trong khi có 1. Ba cách chống:

~~~sql
-- Cách 1: cập nhật có điều kiện, nguyên tử trên một dòng
UPDATE inventory
SET reserved = reserved + :qty
WHERE sku_id = :sku AND warehouse_id = :wh
  AND on_hand - reserved >= :qty;
-- rowcount = 0 nghĩa là không đủ hàng, rollback dòng đơn

-- Cách 2: khoá bi quan khi cần logic phức tạp (nhiều kho, nhiều lô)
SELECT on_hand, reserved FROM inventory
WHERE sku_id = :sku AND warehouse_id = :wh
FOR UPDATE WAIT 3;              -- chờ tối đa 3 giây rồi báo lỗi
~~~
Vì sao cách 1 đúng: Oracle khoá dòng khi UPDATE, phiên thứ hai chờ, rồi **đánh giá lại điều kiện WHERE trên dữ liệu đã commit mới nhất** (restart update), nên thấy available = 0 và cập nhật 0 dòng.

~~~text
# python-oracledb: giữ hàng nhiều dòng trong một transaction
with conn.cursor() as cur:
    for line in order_lines:
        cur.execute(RESERVE_SQL, sku=line.sku_id, wh=wh, qty=line.qty)
        if cur.rowcount == 0:            # thiếu hàng ở một dòng
            conn.rollback()              # nhả toàn bộ, không giữ dở dang
            raise OutOfStock(line.sku_id)
    cur.execute(CONFIRM_ORDER_SQL, order_id=order_id)
conn.commit()
~~~
Sắp các dòng theo sku_id trước khi khoá để hai đơn cùng chứa SKU A và B không khoá ngược thứ tự nhau gây deadlock (ORA-00060).

| Cách | Ưu | Nhược |
|---|---|---|
| UPDATE có điều kiện | nhanh, một round-trip | khó với logic phân bổ nhiều kho |
| SELECT FOR UPDATE | linh hoạt | giữ khoá lâu, dễ chờ |
| Optimistic (cột version) | không khoá lâu | nhiều retry khi hàng hot |

### Bẫy
- Kiểm tra tồn ở tầng app (đọc rồi so) rồi mới ghi: sai khi đồng thời.
- Huỷ đơn đã PICKING mà quên trả hàng từ khu soạn về kệ: tồn hệ thống đúng, tồn vị trí sai.
- Trả hàng cộng thẳng vào available: phải qua QC như hàng nhập.

### Ví dụ đời thực
Công ty hư cấu **Nam Sơn Mart** chạy flash sale 500 nồi chiên. Code cũ đọc available rồi update, trong 4 phút bán ra 563 cái, phải huỷ 63 đơn và tặng voucher khoảng 95 triệu đồng. Đổi sang UPDATE có điều kiện kiểm tra rowcount: đợt sale sau bán đúng 500, p99 thời gian giữ hàng 18 ms với 1.200 request/giây vào cùng một dòng.

### Trả lời mẫu khi phỏng vấn
"Tôi mô hình hoá đơn bằng một máy trạng thái: NEW, CONFIRMED khi đã giữ hàng, PICKING, giao một phần hoặc giao đủ, DELIVERED, cùng hai nhánh huỷ và trả. Mỗi cạnh có tác động tồn rõ ràng: xác nhận tăng reserved, giao giảm cả on-hand và reserved đúng số đã giao, huỷ nhả reserved, trả hàng nhập lại vào khu QC. Để chống bán vượt tồn, tôi không bao giờ đọc available ở app rồi mới ghi, vì hai request đồng thời cùng thấy còn hàng. Tôi dùng một câu UPDATE có điều kiện on_hand trừ reserved lớn hơn hoặc bằng số cần, rồi kiểm tra rowcount. Oracle khoá dòng và đánh giá lại điều kiện sau khi phiên trước commit, nên phiên sau thấy hết hàng. Với đơn nhiều dòng, tôi sắp theo sku_id để tránh deadlock và rollback toàn bộ nếu một dòng thiếu. Ngoài ra cần job nhả hàng giữ quá hạn."

> Senior tip: SKU hot trong flash sale biến một dòng inventory thành điểm nghẽn. Giải pháp thực tế là chia tồn thành nhiều "bucket" (vd 10 dòng mỗi dòng 50 cái) và giữ hàng ngẫu nhiên một bucket; đo trước khi làm, vì đa số SKU không cần.`,
    follow: [
      'Vì sao UPDATE có điều kiện trên Oracle không bị lost update? Restart update xảy ra thế nào?',
      'Đơn online giữ hàng chưa thanh toán: bạn thiết kế job nhả hàng quá hạn ra sao để không nhả nhầm?',
      'Giao một phần 60/100 rồi khách huỷ phần còn lại: tồn và trạng thái đơn đổi thế nào?'
    ],
    tags: ['scm', 'order-management', 'reservation', 'oversell', 'concurrency', 'oracle']
  },
  {
    id: 'scm-007',
    topic: 'scm',
    level: 'senior',
    q: 'Phòng mua hỏi khi nào và đặt bao nhiêu. Giải thích reorder point, safety stock, EOQ và lead time, các công thức đi kèm, rồi viết đoạn Polars tính đề xuất đặt hàng cho từng SKU từ lịch sử bán 90 ngày.',
    a: `**Tóm tắt:** **Khi nào đặt**: khi tồn khả dụng cộng hàng đang về rơi xuống **reorder point** (ROP) = nhu cầu trong thời gian chờ hàng (lead time) + **safety stock**. **Đặt bao nhiêu**: **EOQ** = căn bậc hai của (2 x D x S / H), cân bằng chi phí đặt hàng và chi phí giữ hàng. Safety stock cho biến động nhu cầu ≈ z x σ nhu cầu ngày x căn bậc hai lead time (ngày), với z theo mức phục vụ mong muốn (95% → 1,65).

### Từng khái niệm
- **Lead time (LT)**: số ngày từ lúc đặt PO tới lúc hàng available. Gồm thời gian nhà cung cấp chuẩn bị, vận chuyển, nhận và QC.
- **Nhu cầu trong lead time**: bán trung bình mỗi ngày x LT. Nếu bán đều thì đặt đúng lúc tồn bằng số này, hàng về vừa lúc hết.
- **Safety stock**: nhu cầu không đều, nên cần đệm. σ nhu cầu ngày càng lớn hoặc LT càng dài thì đệm càng lớn. Căn bậc hai LT xuất hiện vì phương sai các ngày độc lập cộng lại, độ lệch chuẩn tăng theo căn.
- **EOQ**: D là nhu cầu năm, S là chi phí mỗi lần đặt (xử lý PO, vận chuyển cố định), H là chi phí giữ một đơn vị một năm (vốn, kho, hư hao). Đặt ít mỗi lần thì tốn S nhiều lần; đặt nhiều thì tốn H. EOQ là điểm tổng hai chi phí nhỏ nhất.

### Ví dụ số
Bán trung bình 100 cái/ngày, σ ngày 40, LT 9 ngày, mức phục vụ 95% (z = 1,65):
- Safety stock = 1,65 x 40 x căn 9 = 1,65 x 40 x 3 = **198**
- ROP = 100 x 9 + 198 = **1.098**
- D = 100 x 365 = 36.500 cái/năm, S = 500.000 đồng/lần, H = 36.500 đồng/cái/năm (vd 25% của giá vốn 146.000): EOQ = căn(2 x 36.500 x 500.000 / 36.500) = căn(1.000.000) = **1.000 cái**

| Mức phục vụ | z | Safety stock (σ=40, LT=9) |
|---|---|---|
| 90% | 1,28 | 154 |
| 95% | 1,65 | 198 |
| 99% | 2,33 | 280 |

Từ 95% lên 99% tốn thêm 41% safety stock: mức phục vụ cao có giá rất đắt, nên thường phân theo nhóm ABC (hàng A 98%, hàng C 90%).

### Polars: đề xuất đặt hàng
~~~text
import polars as pl
Z = 1.65
sales = (pl.scan_parquet("sales_daily/*.parquet")     # sku_id, sale_date, qty (đã điền 0 cho ngày không bán)
           .filter(pl.col("sale_date") >= pl.date(2026, 9, 24))
           .group_by("sku_id")
           .agg(pl.col("qty").mean().alias("avg_d"),
                pl.col("qty").std().alias("sd_d")))
params = pl.scan_parquet("sku_params.parquet")        # sku_id, lead_time_days, order_cost, hold_cost_year
stock = pl.scan_parquet("inventory_position.parquet") # sku_id, available, on_order
plan = (sales.join(params, on="sku_id").join(stock, on="sku_id", how="left")
  .with_columns(
      (Z * pl.col("sd_d") * pl.col("lead_time_days").sqrt()).ceil().alias("safety"),
      ((2 * pl.col("avg_d") * 365 * pl.col("order_cost")) / pl.col("hold_cost_year")).sqrt().ceil().alias("eoq"))
  .with_columns((pl.col("avg_d") * pl.col("lead_time_days") + pl.col("safety")).ceil().alias("rop"),
                (pl.col("available").fill_null(0) + pl.col("on_order").fill_null(0)).alias("position"))
  .filter(pl.col("position") <= pl.col("rop"))       # chỉ SKU cần đặt
  .select("sku_id", "position", "rop", "safety", "eoq")
  .collect())
~~~
So với vị trí tồn (inventory position = available + on-order), không chỉ on-hand: quên on-order sẽ đặt trùng khi PO trước chưa về.

### Bẫy dữ liệu
- **Ngày không bán không có dòng**: mean và std tính trên ngày có bán sẽ thổi phồng trung bình và làm sai σ. Phải sinh lịch đủ 90 ngày rồi điền 0.
- Ngày hết hàng (stockout) bán 0 không phải vì không có nhu cầu: nên loại hoặc đánh dấu, nếu không dự báo thấp dần.
- Lead time cũng biến động: công thức đầy đủ thêm thành phần σ lead time; nếu nhà cung cấp hay trễ, đây mới là nguồn chính.
- EOQ ra 1.000 nhưng nhà cung cấp bán theo thùng 48 hoặc MOQ 1.200: làm tròn lên bội số và tối thiểu.

### Ví dụ đời thực
Công ty hư cấu **Kim Long Pharma** đặt hàng theo cảm tính, tồn 75 ngày nhưng vẫn hết hàng 6% mã mỗi tháng. Áp ROP và safety stock theo ABC (A 98%, B 95%, C 90%) với dữ liệu 90 ngày đã điền 0: tồn giảm còn 48 ngày, tỷ lệ mã hết hàng còn 2,1% sau hai tháng.

### Trả lời mẫu khi phỏng vấn
"Tôi tách câu hỏi thành khi nào đặt và đặt bao nhiêu. Khi nào đặt là khi vị trí tồn, tức available cộng hàng đang về, xuống dưới reorder point. Reorder point bằng nhu cầu trung bình ngày nhân lead time cộng safety stock. Safety stock xử lý biến động nhu cầu, xấp xỉ z nhân độ lệch chuẩn nhu cầu ngày nhân căn bậc hai lead time; với 95% mức phục vụ z khoảng 1,65. Đặt bao nhiêu thì dùng EOQ bằng căn của hai D S chia H, cân bằng chi phí đặt và chi phí giữ hàng, sau đó làm tròn theo MOQ và quy cách thùng. Trong Polars tôi gom 90 ngày bán theo sku để lấy mean và std, join tham số lead time, chi phí, rồi tính ROP và EOQ bằng biểu thức vector. Bẫy lớn nhất là dữ liệu: ngày không bán phải điền 0, ngày hết hàng phải loại, nếu không σ và trung bình đều sai."

> Senior tip: Trước khi tối ưu công thức, đo xem lead time thực tế từ PO tới GRN của từng nhà cung cấp lệch bao nhiêu so với số khai báo. Ở nhiều công ty, sửa tham số lead time cho đúng mang lại nhiều hơn mọi mô hình dự báo phức tạp.`,
    follow: [
      'Lead time cũng biến động: công thức safety stock thay đổi thế nào?',
      'Vì sao phải điền 0 cho ngày không bán? Điều gì xảy ra với std nếu không điền?',
      'EOQ giả định gì? Khi nào EOQ không còn phù hợp (giảm giá theo số lượng, hàng theo mùa)?'
    ],
    tags: ['scm', 'purchasing', 'reorder-point', 'safety-stock', 'EOQ', 'polars']
  },
  {
    id: 'scm-008',
    topic: 'scm',
    level: 'senior',
    q: 'Tồn trên hệ thống và tồn đếm thực tế lệch nhau. Bạn tổ chức cycle count thế nào, ghi điều chỉnh vào dữ liệu ra sao, và điều tra nguyên nhân gốc gây lệch bằng dữ liệu như thế nào?',
    a: `**Tóm tắt:** **Cycle count** là đếm luân phiên một phần kho mỗi ngày thay vì đóng cửa kiểm kê toàn bộ một lần mỗi năm; tần suất theo nhóm **ABC** (hàng giá trị cao đếm thường xuyên hơn). Lệch được ghi bằng **movement điều chỉnh** (ADJ) có lý do, người duyệt, không bao giờ UPDATE thẳng on_hand. Nguyên nhân gốc tìm bằng cách phân loại lệch theo vị trí, ca, loại giao dịch và đối chiếu với các movement gần nhất của SKU đó.

### Vì sao không kiểm kê toàn bộ
Kiểm kê toàn bộ phải dừng nhập xuất 1–2 ngày, đếm vội nên sai, và chỉ phát hiện lệch một lần mỗi năm. Cycle count đếm ít mã mỗi ngày, kho vẫn chạy, lệch được phát hiện sớm khi còn nhớ nguyên nhân.

| Nhóm | Tiêu chí (ví dụ) | Tần suất đếm |
|---|---|---|
| A | 20% mã chiếm 80% giá trị xuất | mỗi tháng |
| B | 30% mã tiếp theo | mỗi quý |
| C | còn lại | mỗi năm hoặc khi tồn về 0 |

Kỹ thuật đi kèm: **đếm mù** (blind count, nhân viên không thấy số hệ thống để tránh "đếm cho khớp"), đếm khi vị trí gần trống, và đóng băng giao dịch của vị trí trong lúc đếm hoặc ghi lại thời điểm đếm chính xác.

### Ghi nhận và điều chỉnh
~~~sql
-- Phiếu đếm: so số đếm với số hệ thống TẠI thời điểm đếm
SELECT c.count_id, c.sku_id, c.warehouse_id, c.bin_code,
       c.counted_qty, c.system_qty_at_count,
       c.counted_qty - c.system_qty_at_count AS variance_qty,
       (c.counted_qty - c.system_qty_at_count) * k.unit_cost AS variance_value
FROM cycle_counts c
JOIN sku_costs k ON k.sku_id = c.sku_id
WHERE c.count_date = DATE '2026-12-22'
  AND ABS(c.counted_qty - c.system_qty_at_count) * k.unit_cost > 1000000  -- vượt ngưỡng: đếm lại
ORDER BY ABS(variance_value) DESC;
~~~
Quy trình: lệch nhỏ dưới ngưỡng thì tự điều chỉnh; lệch lớn thì **đếm lại** bởi người khác; vẫn lệch thì quản lý kho duyệt. Điều chỉnh tạo một dòng stock_movements move_type = 'ADJ', reason_code (DAMAGE, THEFT, MISPICK, DATA_ERROR), ref_doc = count_id.

### Điều tra nguyên nhân gốc
Lệch hiếm khi ngẫu nhiên. Các nguyên nhân phổ biến và dấu hiệu trong dữ liệu:
- **Soạn nhầm mã cạnh nhau**: mã A thiếu 12, mã B cùng kệ thừa 12 cùng tuần.
- **Giao dịch treo**: hàng đã xuất nhưng DO chưa ghi (scan lỗi), lệch tự biến mất vài ngày sau.
- **Sai đơn vị**: lệch đúng bội số quy cách (24, 48).
- **Thời điểm**: đếm lúc 10:00 nhưng so với số đầu ngày, trong khi 9:30 đã xuất 30.

~~~text
# Polars: tìm cặp SKU lệch bù nhau cùng kệ cùng tuần (dấu hiệu soạn nhầm)
import polars as pl
# dt.week() là tuần ISO nên phải đi cùng dt.iso_year(): ngày 30/12/2024 thuộc tuần 1 của năm ISO 2025
v = counts.filter(pl.col("variance_qty") != 0).with_columns(pl.col("count_date").dt.iso_year().alias("yr"), pl.col("count_date").dt.week().alias("wk"))
pairs = (v.join(v, on=["warehouse_id", "rack", "yr", "wk"], suffix="_b")
          .filter((pl.col("sku_id") < pl.col("sku_id_b")) &
                  (pl.col("variance_qty") + pl.col("variance_qty_b") == 0)))
~~~

### KPI theo dõi
- **Inventory record accuracy** (IRA) = số vị trí đếm khớp (trong dung sai) / số vị trí đếm. Mục tiêu thường 97–99%.
- Giá trị lệch tuyệt đối / giá trị tồn đếm: dùng giá trị tuyệt đối, vì lệch dương và âm cộng lại triệt tiêu, nhìn tưởng tốt.

### Ví dụ đời thực
Công ty hư cấu **Bình Minh Parts** có IRA 88%. Phân loại 3 tháng lệch cho thấy 41% số dòng lệch là cặp mã cạnh nhau bù trừ nhau, tập trung ở 2 dãy kệ có mã hàng gần giống (ốc vít M6 và M8). Tách hai mã ra dãy khác và bắt buộc quét mã vị trí khi soạn: IRA lên 97,5% sau 10 tuần, giá trị điều chỉnh mỗi tháng giảm từ 310 triệu còn 70 triệu đồng.

### Trả lời mẫu khi phỏng vấn
"Tôi ưu tiên cycle count thay vì kiểm kê toàn bộ: mỗi ngày đếm một nhóm nhỏ, tần suất theo ABC, hàng A mỗi tháng, hàng C mỗi năm. Nhân viên đếm mù, không thấy số hệ thống. Khi so sánh, tôi lấy số hệ thống tại đúng thời điểm đếm, vì nếu dùng số đầu ngày thì mọi giao dịch trong buổi sáng thành lệch giả. Lệch vượt ngưỡng giá trị thì đếm lại bởi người khác, sau đó mới duyệt điều chỉnh. Điều chỉnh luôn là một movement ADJ có lý do và người duyệt, không update trực tiếp on_hand, để kiểm toán truy được. Phần giá trị nhất là điều tra nguyên nhân: tôi tìm mẫu trong dữ liệu như hai mã cạnh nhau lệch bù trừ, lệch đúng bội số quy cách, hay lệch tự hết sau vài ngày do giao dịch treo. Tôi đo IRA và giá trị lệch tuyệt đối, không dùng lệch ròng vì âm dương triệt tiêu nhau."

> Senior tip: Khi báo cáo lệch kho cho lãnh đạo, luôn trình bày cả lệch ròng và lệch tuyệt đối. Kho lệch ròng 0 đồng có thể đang lệch tuyệt đối 500 triệu, nghĩa là dữ liệu sai nhiều nhưng hai chiều bù nhau.`,
    follow: [
      'Đếm mù là gì và vì sao nó làm tăng độ chính xác?',
      'Kho không thể đóng băng giao dịch khi đếm: bạn tính system_qty_at_count thế nào?',
      'Bạn phân nhóm ABC bằng SQL/Polars thế nào từ giá trị xuất 12 tháng?'
    ],
    tags: ['scm', 'cycle-count', 'inventory-accuracy', 'adjustment', 'ABC']
  },
  {
    id: 'scm-009',
    topic: 'scm',
    level: 'senior',
    q: 'Lãnh đạo muốn dashboard KPI chuỗi cung ứng: inventory turnover, days of inventory, fill rate, OTIF và tỷ lệ hàng chậm luân chuyển. Bạn định nghĩa từng chỉ số, viết query tính và tránh những bẫy định nghĩa nào?',
    a: `**Tóm tắt:** **Inventory turnover** = giá vốn hàng bán (COGS) / tồn kho bình quân; **days of inventory** (DOI) = 365 / turnover (số ngày tồn kho đủ bán). **Fill rate** = số lượng giao ngay từ tồn / số lượng khách đặt. **OTIF** (On Time In Full) = số đơn giao đúng hạn và đủ số / tổng số đơn. **Slow-moving** = tỷ lệ giá trị tồn của các mã không xuất trong N ngày (thường 90 hoặc 180). Bẫy lớn nhất không phải công thức mà là **định nghĩa**: tính theo dòng hay theo đơn, theo số lượng hay giá trị, "đúng hạn" so với ngày nào.

### Định nghĩa và vì sao
| KPI | Công thức | Ý nghĩa | Tốt khi |
|---|---|---|---|
| Inventory turnover | COGS kỳ / tồn bình quân (theo giá vốn) | vốn quay vòng mấy lần | cao (nhưng quá cao dễ hết hàng) |
| Days of inventory | 365 / turnover | tồn đủ bán bao nhiêu ngày | thấp vừa phải |
| Fill rate (số lượng) | qty giao lần đầu / qty đặt | khả năng đáp ứng từ tồn | cao |
| OTIF | đơn giao đúng hạn VÀ đủ / tổng đơn | trải nghiệm khách | cao |
| Slow-moving % | giá trị tồn mã không xuất 90 ngày / tổng giá trị tồn | rủi ro hàng chết | thấp |

Turnover dùng COGS chứ không dùng doanh thu vì tồn tính theo giá vốn; dùng doanh thu (có lãi) sẽ thổi phồng số vòng. Tồn bình quân nên lấy trung bình các snapshot cuối tháng, không chỉ (đầu kỳ + cuối kỳ) / 2, vì tồn giữa kỳ có thể rất khác.

Ví dụ: COGS năm 120 tỷ, tồn bình quân 12 tháng 20 tỷ: turnover = 6 vòng, DOI = 365 / 6 ≈ 61 ngày.

### Query OTIF và fill rate (Oracle 19c)
~~~sql
WITH line_stat AS (
  SELECT ol.order_id, ol.sku_id, ol.qty,
         ol.shipped_qty,
         o.promised_date, MAX(d.delivered_at) AS last_delivered_at
  FROM orders o
  JOIN order_lines ol ON ol.order_id = o.order_id
  LEFT JOIN deliveries d ON d.order_id = ol.order_id AND d.sku_id = ol.sku_id
  WHERE o.promised_date >= DATE '2026-11-01' AND o.promised_date < DATE '2026-12-01'
    AND o.status <> 'CANCELLED'                  -- CANCELLED chỉ gồm đơn khách huỷ; huỷ do hết hàng có trạng thái riêng, vẫn tính
  GROUP BY ol.order_id, ol.sku_id, ol.qty, ol.shipped_qty, o.promised_date
)
SELECT SUM(LEAST(NVL(shipped_qty, 0), qty)) / SUM(qty)          AS fill_rate_qty,
       COUNT(DISTINCT CASE WHEN ontime_full = 1 THEN order_id END)
         / COUNT(DISTINCT order_id)                             AS otif
FROM (SELECT ls.*,
             MIN(CASE WHEN NVL(shipped_qty, 0) >= qty
                       AND last_delivered_at < promised_date + 1 THEN 1 ELSE 0 END)
               OVER (PARTITION BY order_id) AS ontime_full      -- đơn OTIF khi MỌI dòng đạt
      FROM line_stat ls);
~~~
Query dùng shipped_qty cuối cùng nên là "fill rate cuối"; fill rate đúng nghĩa đo phần giao **lần đầu**. {{LEAST}} chặn giao thừa vượt 100%.

~~~text
# Polars: tỷ lệ giá trị tồn chậm luân chuyển (không xuất 90 ngày)
import polars as pl
last_out = (moves.filter(pl.col("move_type") == "DO")   # chỉ xuất bán, loại chuyển kho/ADJ
                 .group_by("sku_id", "warehouse_id")
                 .agg(pl.col("movement_date").max().alias("last_out")))
slow = (stock.join(last_out, on=["sku_id", "warehouse_id"], how="left")
             .with_columns((pl.col("last_out").is_null() |
                            (pl.col("last_out") < pl.lit(asof) - pl.duration(days=90))).alias("is_slow"))
             .select((pl.col("stock_value").filter(pl.col("is_slow")).sum()
                      / pl.col("stock_value").sum()).alias("slow_pct")))
~~~
### Bẫy định nghĩa
- OTIF theo dòng hay theo đơn cho kết quả rất khác: đơn 10 dòng thiếu 1 dòng là đơn không OTIF nhưng 90% dòng đạt.
- "Đúng hạn" so với ngày khách yêu cầu hay ngày công ty hứa? Ngày giao lúc 23:00 có tính đúng hạn? Ghi rõ trong tài liệu KPI.
- Đơn khách huỷ khác đơn công ty huỷ do hết hàng: cái sau phải tính là thất bại, nếu loại đi OTIF sẽ đẹp giả.

### Ví dụ đời thực
Công ty hư cấu **Đông Á Home** báo OTIF 96%. Kiểm tra lại: tính theo dòng, so với ngày hứa đã bị dời sau khi trễ, và loại đơn huỷ do hết hàng. Định nghĩa lại theo đơn, ngày hứa ban đầu, tính cả đơn huỷ do hết hàng: OTIF thật 81%. Sau 2 quý tăng safety stock nhóm A, OTIF đạt 90%.

### Trả lời mẫu khi phỏng vấn
"Trước khi viết query tôi chốt định nghĩa với nghiệp vụ, vì KPI sai thường do định nghĩa chứ không do công thức. Inventory turnover là giá vốn chia tồn bình quân theo giá vốn, tôi lấy trung bình snapshot cuối tháng; days of inventory là 365 chia turnover. Fill rate đo phần số lượng giao được ngay từ tồn trên số đặt. OTIF đo theo đơn: một đơn chỉ đạt khi mọi dòng giao đủ và đúng hạn so với ngày hứa ban đầu. Trong SQL tôi gom theo dòng trước, rồi dùng MIN trên partition theo đơn để biết đơn có đạt hết không. Hàng chậm luân chuyển là giá trị tồn của mã không có xuất bán 90 ngày, chỉ tính DO, loại chuyển kho. Tôi cũng ghi chú các quyết định như đơn huỷ do hết hàng phải tính là thất bại, vì loại nó đi sẽ làm OTIF đẹp giả."

> Senior tip: Mỗi KPI trên dashboard nên có một trang định nghĩa (công thức, nguồn, ngày cắt, các loại trừ) do nghiệp vụ ký. Khi migrate từ Oracle sang hệ mới, so KPI cũ và mới theo từng tháng trước khi tắt báo cáo cũ.`,
    follow: [
      'Turnover cao luôn tốt? Khi nào turnover cao là dấu hiệu xấu?',
      'Fill rate theo dòng, theo đơn và theo số lượng khác nhau thế nào? Lãnh đạo nên xem cái nào?',
      'Ngày hứa giao bị dời sau khi trễ: dữ liệu cần lưu gì để OTIF không bị đẹp giả?'
    ],
    tags: ['scm', 'kpi', 'inventory-turnover', 'OTIF', 'fill-rate', 'slow-moving']
  },
  {
    id: 'scm-010',
    topic: 'scm',
    level: 'lead',
    q: 'Bạn dẫn dắt việc chuyển báo cáo chuỗi cung ứng từ Oracle sang Python + Polars trên data lake (Hadoop trên cloud). Bạn thiết kế mô hình fact/dimension, partition và quy trình chốt số cuối kỳ thế nào để số liệu khớp với hệ thống cũ và kế toán?',
    a: `**Tóm tắt:** Thiết kế theo **star schema**: fact là sự kiện có số đo (fact_stock_movement, fact_inventory_daily snapshot, fact_order_line, fact_po_line), dimension mô tả (dim_sku, dim_warehouse, dim_supplier, dim_date) với **SCD type 2** cho thuộc tính thay đổi như nhóm hàng. Lưu Parquet, partition theo ngày nghiệp vụ. **Chốt số cuối kỳ** là đóng băng snapshot và giá vốn của kỳ: sau khi chốt, sửa sai chỉ bằng bút toán điều chỉnh ở kỳ mở, không ghi đè kỳ đã chốt. Nghiệm thu bằng đối chiếu tự động với Oracle theo từng kỳ.

### Mô hình dữ liệu
~~~flow
title: Star schema SCM trên data lake
dir: TB
ora[(Oracle 19c)] -> raw[Raw: bản sao nguyên trạng]
raw -> fm[fact_stock_movement]
raw -> fo[fact_order_line]
raw -> fp[fact_po_line]
fm -> fs[fact_inventory_daily]
dsku[dim_sku SCD2] -> fm
dwh[dim_warehouse] -> fm
fs -> rpt[Báo cáo, KPI]
fo -> rpt
group Lớp curated: fm, fo, fp, fs
~~~

| Bảng | Grain (một dòng là) | Partition | Ghi chú |
|---|---|---|---|
| fact_stock_movement | một movement | movement_date (ngày) | chỉ thêm; khoá nghiệp vụ movement_id |
| fact_inventory_daily | sku x kho x ngày | snap_date | snapshot đã chốt, có cờ is_closed |
| fact_order_line | một dòng đơn | order_date (tháng) | trạng thái mới nhất + ngày hứa ban đầu |
| fact_po_line | một dòng PO | order_date (tháng) | qty đặt, nhận, lead time thực tế |
| dim_sku | phiên bản thuộc tính sku | không | valid_from, valid_to, is_current |

Vì sao **grain** phải ghi rõ: báo cáo sai số phổ biến nhất là join hai fact khác grain (dòng đơn với snapshot ngày) làm nhân dòng. Vì sao SCD2: SKU đổi nhóm hàng tháng 7 thì doanh số tháng 3 vẫn phải thuộc nhóm cũ khi xem báo cáo lịch sử.

### Nạp dữ liệu từ Oracle
- Trích xuất tăng dần theo khoá tăng (movement_id) hoặc cột thời gian cập nhật, kèm cửa sổ chồng lấp (vd lùi 2 ngày) để bắt giao dịch commit muộn; khử trùng bằng khoá nghiệp vụ khi ghi.
- Bảng có UPDATE (orders đổi trạng thái): nạp bản mới nhất theo khoá và giữ lịch sử trạng thái ở bảng riêng, vì OTIF cần ngày hứa ban đầu.
- Phần nào push down cho Oracle, phần nào kéo về Polars đã bàn ở nhóm câu SQL; ở đây tập trung vào mô hình và chốt số.

### Chốt số cuối kỳ (period close)
1. Ngày làm việc thứ 2 của tháng: kế toán xác nhận hết giao dịch tháng trước (kể cả chứng từ ghi trễ).
2. Job tính snapshot cuối kỳ và giá vốn, ghi vào partition kỳ với cờ is_closed = true.
3. Sau chốt, movement có ngày thuộc kỳ đã đóng bị **từ chối** hoặc chuyển sang ngày đầu kỳ mở (posting date) kèm lý do.
4. Báo cáo kỳ đã chốt chỉ đọc từ partition đã đóng, nên chạy lại bao nhiêu lần cũng ra cùng số.

~~~text
# Đối chiếu kỳ: tổng giá trị tồn theo kho giữa Oracle và lake, ngưỡng lệch 0,01%
import polars as pl
lake = (pl.scan_parquet("curated/fact_inventory_daily/snap_date=2026-11-30/*.parquet")
          .group_by("warehouse_id").agg(pl.col("stock_value").sum().alias("lake_value")))
ora = pl.read_database(ORACLE_TOTALS_SQL, connection=conn).lazy()   # tính trên Oracle
cmp = (lake.join(ora, on="warehouse_id", how="full", coalesce=True)
          .with_columns(((pl.col("lake_value") - pl.col("ora_value")).abs()
                         / pl.col("ora_value")).alias("gap"))
          .filter(pl.col("gap").is_null() | (pl.col("gap") > 0.0001))
          .collect())
assert cmp.height == 0, cmp          # fail pipeline nếu lệch
~~~

### Lộ trình migrate
| Giai đoạn | Việc | Tiêu chí qua |
|---|---|---|
| Song song 2 kỳ | chạy cả Oracle và lake | lệch dưới ngưỡng ở mọi kho, mọi KPI |
| Chuyển đọc | người dùng xem báo cáo mới | Oracle vẫn chạy để đối chiếu |
| Tắt cũ | dừng báo cáo Oracle | kế toán ký biên bản |

### Ví dụ đời thực
Công ty hư cấu **Việt Hưng Logistics** (40 kho, 2,5 tỷ movement) chuyển 30 báo cáo. Kỳ song song đầu tiên lệch giá trị tồn 0,4% ở 6 kho: nguyên nhân là chứng từ ghi lùi ngày sau khi job lake đã chạy. Thêm cửa sổ chồng lấp 3 ngày và quy tắc chốt kỳ: kỳ thứ hai lệch dưới 0,005%. Báo cáo tồn cuối tháng từ 3 giờ trên Oracle còn 6 phút trên lake.

### Trả lời mẫu khi phỏng vấn
"Tôi bắt đầu từ mô hình chứ không từ code. Tôi thiết kế star schema với grain ghi rõ cho từng fact: movement, snapshot tồn theo ngày, dòng đơn, dòng PO; dimension sku dùng SCD type 2 để báo cáo lịch sử giữ đúng nhóm hàng tại thời điểm đó. Dữ liệu lưu Parquet partition theo ngày nghiệp vụ. Nạp tăng dần từ Oracle với cửa sổ chồng lấp vài ngày và khử trùng theo khoá nghiệp vụ, vì chứng từ hay ghi trễ. Phần quan trọng nhất với kế toán là chốt kỳ: sau khi chốt, snapshot và giá vốn của kỳ đó bất biến, sửa sai chỉ bằng điều chỉnh ở kỳ mở. Cuối cùng là nghiệm thu: tôi chạy song song ít nhất hai kỳ, có job đối chiếu tự động tổng giá trị tồn và từng KPI theo kho với ngưỡng lệch, lệch thì pipeline fail. Chỉ khi kế toán ký mới tắt báo cáo Oracle."

> Senior tip: Rủi ro lớn nhất của dự án migrate báo cáo không phải hiệu năng mà là niềm tin. Công bố bảng đối chiếu hằng ngày cho nghiệp vụ xem ngay từ tuần đầu; khi họ tự thấy số khớp, việc tắt hệ thống cũ gần như không cần thuyết phục.`,
    follow: [
      'Chứng từ ghi lùi vào kỳ đã chốt: bạn chọn từ chối hay chuyển posting date, vì sao?',
      'SCD type 2 cho dim_sku: join với fact theo ngày giao dịch viết thế nào trong Polars?',
      'Bạn thiết kế job đối chiếu Oracle với lake ra sao để không tốn quá nhiều tải trên Oracle?'
    ],
    tags: ['scm', 'data-modeling', 'star-schema', 'period-close', 'migration', 'polars']
  },
  {
    id: 'scm-011',
    topic: 'scm',
    level: 'mid',
    q: 'Phòng kế hoạch đang đặt hàng theo phản xạ "hết hàng mới mua". Bạn thuyết phục họ chuyển sang dự báo nhu cầu và S&OP hằng tháng thế nào: dữ liệu dự báo lưu theo phiên bản nào, safety stock tính theo chu kỳ đặt hàng lại (review period) ra sao, và luồng từ forecast đã duyệt tới đề nghị mua (PR) trong hệ thống hoạt động thế nào?',
    a: `**Tóm tắt:** S&OP là nhịp hằng tháng để sales, marketing và supply chốt **một con số nhu cầu**, rồi supply biến nó thành kế hoạch cung ứng. Hệ thống không ghi đè forecast mà lưu **các forecast run bất biến** (cutoff_date, model, DRAFT/APPROVED); chỉ bản APPROVED được tính safety stock, mức đặt hàng và sinh đề nghị mua. Với chu kỳ review R, safety stock phủ cả R + lead time L: SS ≈ z × σ_ngày × căn(R + L).

### Vì sao có phiên bản forecast và nhịp S&OP
Sales dự báo theo khách, marketing theo khuyến mãi, kho chỉ thấy đơn đã về; thiếu nhịp S&OP thì phòng mua nhận ba con số. Chu kỳ chuẩn: demand review → supply review (tồn, lead time, năng lực) → reconciliation → executive chốt.

~~~flow
title: Chu kỳ S&OP hằng tháng
dir: TB
sales[Sales: dự báo nhu cầu] -> fc[Forecast run DRAFT]
hist[(Bán thực tế 104 tuần)] -> fc
fc -> dem[Demand + supply review]
dem -> rec[Reconciliation cung cầu]
rec -> exec[Executive S&OP duyệt]
exec -> plan[Plan APPROVED bất biến]
plan -> pr[Đề nghị mua PR]
~~~

### Dữ liệu cần lưu
- {{demand_forecast_run}}(run_id, cutoff_date, model, status, approved_by): APPROVED rồi không sửa; đổi phải tạo run mới có lý do, người duyệt.
- {{demand_forecast_line}}(run_id, sku_id, week_start, qty).
- {{sku_policy}}(sku_id, warehouse_id, review_period_days, lead_time_days, safety_stock).
- Vị trí tồn để đặt: position = on_hand + on_order - backorder, không chỉ on_hand.

Giữ run lịch sử để 6 tháng sau giải trình "vì sao tháng 3 đặt 4.000 cái" và đo chất lượng dự báo; ghi đè là mất bằng chứng.

### Safety stock theo chu kỳ review
| Nhịp review | Khi nào đặt | Khoảng bảo vệ | Safety stock |
|---|---|---|---|
| Liên tục (s, Q) | chạm reorder point, xét mỗi giao dịch | L | z × σ_ngày × căn(L) |
| Định kỳ (R, S) | mỗi R ngày, đặt bù lên mức S | R + L | z × σ_ngày × căn(R + L) |

Với định kỳ: S = nhu cầu (R + L) + SS, cuối kỳ review lấy S trừ position. Ví dụ trung bình 120 cái/ngày, σ_ngày 35, L = 10, R = 7, phục vụ 95% (z = 1,65): SS ≈ 1,65 × 35 × căn 17 ≈ 238 (làm tròn 239); S = 120 × 17 + 239 = **2.279**. Nếu position = 1.350 thì đặt 929 cái. R dài làm SS tăng theo căn(R + L): tiết kiệm phí đặt nhưng tốn vốn tồn; rút R cho nhóm A, giữ dài cho nhóm C.

### Luồng từ forecast duyệt tới PR
~~~sql
-- Đặt bù lên S = forecast chu kỳ + SS, chỉ dùng forecast APPROVED
WITH need AS (
  SELECT f.sku_id, SUM(f.qty) AS fcast_cycle
  FROM demand_forecast_line f
  JOIN demand_forecast_run r ON r.run_id = f.run_id
  WHERE r.run_id = :run_id AND r.status = 'APPROVED'
    AND f.week_start >= :cycle_start AND f.week_start < :cycle_end
  GROUP BY f.sku_id
)
SELECT p.sku_id, p.warehouse_id, n.fcast_cycle + p.safety_stock AS order_up_to,
       pos.position,
       GREATEST(0, n.fcast_cycle + p.safety_stock - pos.position) AS order_qty
FROM sku_policy p
JOIN need n ON n.sku_id = p.sku_id
JOIN inventory_position pos
  ON pos.sku_id = p.sku_id AND pos.warehouse_id = p.warehouse_id
WHERE p.warehouse_id = :wh
  AND n.fcast_cycle + p.safety_stock > pos.position;
~~~
{{order_up_to}} = forecast (R + L) + SS, tính lại khi duyệt plan; lưu cả {{raw_order_qty}} và {{rounded_order_qty}} sau khi làm tròn thùng 24 hoặc MOQ để giải thích độ lệch.

### Đo chất lượng dự báo
- **Bias** = tổng(forecast − actual) / tổng actual; bias −10% là đặt thiếu kế hoạch cả năm.
- **WAPE** = tổng|actual − forecast| / tổng actual; dùng thay MAPE vì MAPE nổ khi actual nhỏ hoặc bằng 0.
- Đo theo tầm dự báo (1, 4, 12 tuần), theo nhóm hàng và so với baseline ngây thơ (tuần trước cùng kỳ hoặc trung bình 4 tuần); model thua baseline thì đừng dùng.

### Bẫy production
- Sửa bản APPROVED giữa kỳ làm plan/PO đã sinh không còn khớp; thay đổi phải là run mới kèm diff và lý do.
- Quên on-order: tuần nào cũng đặt lại cùng nhu cầu, tạo đơn trùng.
- Khuyến mãi, ngày lễ chưa đánh dấu trong lịch sử: model học cú tăng thành xu hướng, đặt dư cả năm.
- Lead time tăng từ 10 lên 25 ngày mà không cập nhật SS: SS tăng theo căn 35 thay vì căn 17, gần gấp rưỡi.

### Ví dụ đời thực
Công ty hư cấu **Đại Phát Home** (1.200 SKU) ghi đè forecast mỗi tháng và phòng mua tự đặt theo cảm tính. WAPE tháng đầu đo được 34%, hết hàng nhóm A 7,5% số ngày. Đổi sang forecast run có phiên bản, review hằng tuần cho nhóm A (R = 7, L trung bình 10, σ 35), safety stock theo R + L và S tính lại từ forecast đã duyệt: WAPE giảm còn 24% sau 3 chu kỳ, ngày tồn bình quân từ 62 xuống 47 ngày, hết hàng nhóm A còn 2,8%, và phòng mua ngừng đặt trùng khoảng 18% số dòng PR.

### Trả lời mẫu khi phỏng vấn
"Tôi coi dự báo là dữ liệu có phiên bản, không phải ô số bị ghi đè. Mỗi chu kỳ S&OP tạo forecast run với cutoff_date, model và trạng thái; khi duyệt thì bản đó bất biến, plan và đề nghị mua trỏ tới run_id, nên sáu tháng sau vẫn giải trình được vì sao đặt ngần đó. Về tồn, rà soát mỗi R ngày thì hàng phải phủ tới lần đặt kế tiếp cộng lead time, nên safety stock dùng căn của R cộng L. Ví dụ mỗi ngày bán 120, sigma 35, lead time 10, review 7, mức 95%: safety stock khoảng 239, mức đặt 2.279; cuối kỳ lấy mức đó trừ vị trí tồn gồm hàng đang về. Tôi đo bằng WAPE và bias theo tầm dự báo, so với baseline ngây thơ, vì MAPE nổ trên mã bán ít, và luôn rà bẫy: sửa bản đã duyệt, quên on-order, lead time chưa cập nhật."

> Senior tip: Hãy hỏi phòng mua xem ai thực sự bấm nút đặt hàng và dữ liệu nào họ nhìn. Nếu hệ thống đưa ra đề nghị mà họ vẫn sửa 40% số dòng, đừng vội tăng độ phức tạp của model; hãy ghi lại lý do sửa vài tuần, thường lỗi nằm ở lead time hoặc lịch khuyến mãi chưa có trong dữ liệu.`,
    follow: [
      'Vì sao safety stock đặt định kỳ dùng căn(R + L) còn đặt liên tục chỉ dùng căn(L)?',
      'Bản forecast đã duyệt nhưng khách lớn báo tăng đột biến giữa kỳ: bạn xử lý trong hệ thống thế nào?',
      'WAPE khác MAPE ở đâu và vì sao dùng WAPE cho hàng bán chậm?'
    ],
    tags: ['scm', 'sop', 'demand-forecast', 'safety-stock', 'reorder-cycle']
  },
  {
    id: 'scm-012',
    topic: 'scm',
    level: 'senior',
    q: 'Một SKU đang có hàng ở 3 kho, tồn mỗi kho không đủ cho một đơn lớn và cùng lúc nhiều đơn tranh nhau. Bạn thiết kế tầng phân bổ đa kho và ATP (available-to-promise) thế nào để vừa không bán vượt tồn, vừa chọn được kho hay tổ hợp kho hợp lý? Nêu cách xử lý khi hàng thiếu so với tổng nhu cầu.',
    a: `**Tóm tắt:** ATP là lời hứa "giao được bao nhiêu, ngày nào"; với nhiều kho nó là **lưới** (kho × ngày), không phải một con số. Khi đơn tới, hệ thống xếp hạng phương án nguồn (một kho đủ hàng, hoặc tổ hợp kho theo chi phí và ngày giao) rồi **giữ hàng nguyên tử** trên từng kho trong một transaction; thiếu thì chia sẻ theo chính sách ưu tiên/thị phần. ATP chỉ để tư vấn, còn sự thật nằm ở bút toán giữ chỗ có điều kiện.

### ATP theo kho và theo ngày
Với cặp (kho, SKU), ATP ngày D = on_hand + hàng về dự kiến (PO/ASN, chuyển kho) có ETA ≤ D − reserved − safety floor − allocation CONFIRMED hứa tới D. Cộng dồn theo ngày: ngày 10/12 có 80, ngày 15/12 thêm 100 thì đơn hứa 15/12 được 180.

Hai quy ước dễ sai: **reserved** đã nằm trong inventory nên không trừ lại; cam kết tương lai chưa xuất trừ riêng; **safety floor** không được hứa bán.

### Chọn nguồn hàng: không chỉ "kho gần nhất còn hàng"
Xếp hạng nguồn (sourcing) nên là điểm số, không phải một if duy nhất:

| Tiêu chí | Ảnh hưởng | Vì sao |
|---|---|---|
| Giao đủ trong MỘT kho | rất cao | giảm phí đóng gói |
| Ngày giao sớm nhất (gần khách, cut-off) | cao | SLA giao hàng |
| Chi phí vận chuyển + phí xử lý | trung bình | split 3 kho có thể lỗ |
| Ràng buộc khách (kho chỉ định, hàng đông lạnh) | cứng | loại phương án |

Giới hạn số kho mỗi đơn (ví dụ 2) và phạt mỗi lần chia: tối ưu ngây thơ tạo 3 kiện cho đơn 20 cái, phí vận chuyển tăng hơn tiết kiệm. Một kho đủ cả đơn thì chọn kho điểm cao nhất; nếu không, chia theo tổ hợp kho trong giới hạn, rồi mới giữ chỗ.

### Giữ chỗ khi nhiều đơn tranh nhau
Đọc ATP rồi mới UPDATE là bẫy kinh điển: hai request cùng thấy còn 20, cùng giữ 20. Cách đúng là UPDATE có điều kiện từng kho, kiểm rowcount, cả đơn trong một transaction; thiếu một kho thì rollback hoặc lùi phương án.

~~~sql
-- Giữ hàng ở một kho, lần lượt các kho trong cùng transaction
UPDATE inventory
SET reserved = reserved + :take
WHERE sku_id = :sku AND warehouse_id = :wh
  AND on_hand - reserved - safety_floor >= :take;
-- rowcount = 1: ghi stock_allocation; rowcount = 0: thiếu hàng -> đổi take hoặc rollback
~~~

~~~java
@Transactional
public List<Allocation> allocate(long lineId, long sku, int qty, List<WhPlan> plans) {
    List<Allocation> out = new ArrayList<>();
    int left = qty;
    for (WhPlan p : plans) {                    // xếp theo điểm sourcing
        if (left == 0) break;
        int take = Math.min(left, p.atp());
        if (inventoryRepo.reserve(sku, p.warehouseId(), take) == 0) continue;
        out.add(allocationRepo.insert(lineId, sku, p.warehouseId(), take));
        left -= take;
    }
    if (left > 0) throw new InsufficientStock(sku, left); // rollback toàn bộ
    return out;
}
~~~
Lưu ý: {{plans}} có thể lấy ATP hơi cũ; bước {{reserve}} mới quyết định. Sắp theo {{sku, warehouse_id}} trước khi khoá để tránh deadlock; thiếu kho thì rollback rồi thử phương án khác.

### Khi tổng cung nhỏ hơn tổng cầu
Phải chọn chính sách nghiệp vụ và ghi vào dữ liệu:
- **Ưu tiên**: khách SLA vàng, đơn y tế, đã trả trước; dùng {{priority_tier}} và ngưỡng giữ chỗ mỗi khách.
- **Fair-share** trong cùng hạng: đơn trong 24 giờ nhận cùng tỷ lệ (ví dụ 70%), phần còn lại vào backorder; tránh FCFS kẻo đơn nhỏ đến trước làm đói khách lớn.
- **Backorder có ngày hứa** tính từ ATP tương lai, không hứa bừa.
- **Hết hạn giữ chỗ**: đơn chưa thanh toán giữ tối đa 30 phút; job nhả reserved, xoá allocation.

Bảng {{stock_allocation}} thay cột {{reserved}}: một dòng đơn có thể chia nhiều kho, cần biết phần nào hứa ngày nào để huỷ/hết hạn nhả đúng và báo cáo tỷ lệ chia.

### Bẫy production
- Cộng ATP 3 kho rồi giữ ở một kho: 12 + 8 + 20 = 40 nhưng không kho nào đủ 40 cho một kiện.
- Giữ chỗ kho A xong mới phát hiện kho B hết, không rollback: đơn thất bại nhưng kho A vẫn bị khoá.
- Dùng cache ATP để giữ hàng là oversell; cache chỉ được dùng để hiển thị.
- Quên cut-off (đơn sau 16:00 đi chuyến hôm sau) làm ngày hứa lệch một ngày.

### Ví dụ đời thực
**VinaShop Retail** có 3 kho (HN, ĐN, HCM). Đợt sale còn 40 cái SKU 2001 (HN 12, ĐN 8, HCM 20), 90 đơn tranh nhau trong 2 phút. Code cũ cộng tồn 40 rồi trừ ở kho mặc định: nhận 40 đơn, oversell 19 cái, 63% đơn phải xin lỗi khách. Tầng mới xếp hạng nguồn, giữ chỗ bằng UPDATE có điều kiện trong một transaction, ưu tiên SLA vàng rồi fair-share: 22 đơn đầu được giao đủ/một phần có ngày hứa, 18 đơn vào backorder; oversell 0, p95 giữ chỗ 38 ms. Đơn chia 2 kho tăng lên 12%, phí vận chuyển tăng khoảng 4%, đổi lại không còn huỷ vì hết hàng.

### Trả lời mẫu khi phỏng vấn
"Với nhiều kho, tôi coi ATP là lưới kho nhân ngày: on-hand cộng hàng về dự kiến trừ reserved, safety floor và cam kết tương lai. Khi đơn tới, tôi xếp hạng phương án nguồn: ưu tiên một kho giao đủ, rồi ngày giao, chi phí, giới hạn số kho chia và ràng buộc khách. ATP chỉ để tư vấn; quyết định thật là UPDATE có điều kiện trên từng kho, kiểm rowcount, cả đơn trong một transaction, thiếu thì rollback rồi chọn phương án kế tiếp hoặc backorder, nhờ vậy hai đơn không cùng đọc thấy còn hàng rồi cùng giữ. Khi cung thiếu, tôi ưu tiên theo hạng khách, fair-share trong cùng hạng, phần thiếu có ngày hứa theo ATP tương lai. Tôi lưu allocation theo từng kho thay vì chỉ cộng reserved để huỷ hay hết hạn nhả đúng phần, và tránh cộng tồn nhiều kho, dùng cache ATP để giữ hàng."

> Senior tip: Ở công ty bán lẻ đa kho, hãy đo tỷ lệ đơn phải chia kho và phí vận chuyển tăng thêm trước khi mở rộng "lấy từ mọi kho còn hàng". Một quy tắc đơn giản là chỉ cho chia kho khi đơn trên ngưỡng giá trị hoặc khách trả phí, phần còn lại đi từ một kho dù chậm hơn một ngày.`,
    follow: [
      'Vì sao không dùng cache ATP để quyết định giữ hàng? Cache được dùng ở đâu?',
      'Fair-share trong 24 giờ tính thế nào cho đơn đến ở các thời điểm khác nhau?',
      'Một đơn chia 2 kho: nếu một kho xuất lỗi, bạn xử lý allocation và ngày hứa ra sao?'
    ],
    tags: ['scm', 'atp', 'multi-warehouse', 'allocation', 'reservation']
  },
  {
    id: 'scm-013',
    topic: 'scm',
    level: 'senior',
    q: 'Khách trả hàng vì nhiều lý do (hư hỏng, không vừa ý, giao nhầm). Bạn thiết kế quy trình reverse logistics từ RMA tới nhập lại kho và hoàn tiền thế nào để tồn kho đúng, hoàn tiền không bị trùng, và hàng trả không bị bán nhầm là hàng mới?',
    a: `**Tóm tắt:** Hàng trả đi ngược luồng: **RMA** duyệt theo chính sách → vận chuyển về trung tâm trả → **nhận và QC phân loại** (nguyên vẹn, refurbish, trả nhà cung cấp, huỷ) → chỉ phần đạt mới nhập lại AVAILABLE theo giá vốn gốc → **hoàn tiền** một lần theo trạng thái quyết định. Hai điểm sống còn: tồn không tăng trước khi QC xong, và hoàn tiền là máy trạng thái có idempotency key chống retry/gọi trùng.

### Luồng và trạng thái
~~~flow
title: Vòng đời hàng trả
dir: TB
req[Yêu cầu trả RMA] -> appr[Duyệt theo chính sách]
appr -> qc[Nhận tại trung tâm trả, QC]
restock[Nhập lại AVAILABLE]
refurb[Refurbish / grade B]
rtv[Trả NCC RTV]
scrap[Huỷ, ghi ADJ]
refund[Hoàn tiền]
qc --> restock: Nguyên vẹn
qc --> refurb: Móp hộp
qc --> rtv: Lỗi NSX
qc --> scrap: Hỏng nặng
qc --> refund: Hoàn theo chính sách
~~~
Trạng thái: REQUESTED → APPROVED → IN_TRANSIT → RECEIVED → INSPECTED → RESTOCKED/REFURB/RTV/SCRAPPED → CLOSED (hoặc REJECTED/CANCELLED); ghi người bấm và bằng chứng.

### Dữ liệu
- {{returns}}(return_id, order_id, customer_id, reason_code, status, requested_at, received_at, policy_code)
- {{return_lines}}(return_id, order_line_id, sku_id, qty_requested, qty_received, disposition, lot_id)
- {{refunds}}(refund_id, return_id, order_id, amount, status, idempotency_key, gateway_ref, done_at)
- Movement: hàng vào RETURN_QC (chưa AVAILABLE); sau QC mới nhập AVAILABLE hoặc BLOCKED/SCRAP; dòng trỏ về dòng đơn gốc để giữ giá bán, giảm giá, thuế, lô.

### Chính sách trả hàng mã hoá thành dữ liệu
Lưu luật vào {{return_policy}}(policy_code, window_days, allowed_reasons, restocking_fee_pct, refund_mode, requires_qc): hàng thường 30 ngày hoàn 100% nếu nguyên vẹn, khuyến mãi 7 ngày hoàn 70%, đồ lót mở niêm phong không nhận trừ lỗi. Hệ thống tính {{refund_eligible_amount}} khi tạo RMA. Cửa sổ ngày tính từ **lúc khách nhận** (delivered_at): đặt 25/11 nhận 2/12 thì hạn 1/1; lấy giờ hệ thống.

### Nhận hàng và phân loại
Khi kiện về, quét RMA và mã vận đơn để ghi {{received_at}}, kiểm tra và ghi {{disposition}}:

| Phân loại | Điều kiện ví dụ | Tác động tồn |
|---|---|---|
| Restock AVAILABLE | nguyên vẹn, còn hạn, đủ phụ kiện | tăng tồn bán được, giá vốn gốc |
| Refurbish / Grade B | móp hộp, còn dùng được | tăng tồn nhưng khoá bán mới, mở bán clearance |
| RTV (return to vendor) | lỗi nhà sản xuất, lỗi hàng loạt | không tăng tồn, chờ NCC claim |
| Scrap / huỷ | hỏng nặng, hết hạn, mất vệ sinh | ADJ giảm/không nhập lại, ghi lỗ |

Vì sao qua RETURN_QC: hàng khách trả có thể đã dùng thử, thiếu phụ kiện, móp hộp; nhập thẳng AVAILABLE biến hàng qua tay khách thành hàng mới, gây khiếu nại dây chuyền và phá dữ liệu hạn dùng. Hàng nhập lại theo giá vốn lần giao đầu, phí restocking ghi khoản riêng.

### Hoàn tiền an toàn
Rủi ro: retry tạo hai lệnh; hai yêu cầu cùng đơn hoàn vượt số đã thu; hoàn trước khi hàng về. Quy tắc:
- Tổng hoàn một đơn ≤ số đã thanh toán sau giảm giá, phân bổ giảm giá theo tỷ lệ dòng; phí hoàn tuỳ chính sách.
- Mỗi yêu cầu có idempotency key UNIQUE; UPDATE có điều kiện chuyển PENDING → PROCESSING, chỉ một request thắng.
- Timeout cổng: để PROCESSING, job đối soát hỏi lại cổng bằng {{gateway_ref}}/idempotency key, không gọi lệnh mới; chỉ ghi DONE khi cổng xác nhận, cuối ngày đối chiếu tổng refund DONE với bảng refunds.

~~~sql
-- Một request thắng PENDING -> PROCESSING
UPDATE refunds SET status = 'PROCESSING', gateway_req_at = SYSTIMESTAMP
WHERE refund_id = :refund_id AND status = 'PENDING';
-- rowcount = 0: request khác xử lý, đọc trạng thái; 1: gọi cổng với idempotency_key
~~~
Ví dụ đơn 1.000.000 đồng giảm 10% còn 900.000, trả dòng 1/3: hoàn 300.000 × 0,9 = 270.000 đồng. Lưu tiền theo đơn vị nhỏ nhất (VND, USD cent). Hai yêu cầu cùng đơn chạy đồng thời: khoá dòng đơn ({{SELECT ... FOR UPDATE}}) hoặc cập nhật điều kiện tổng hoàn còn lại. Instant refund khi carrier quét lấy hàng đổi lấy rủi ro hàng không về; giới hạn theo hạng khách và giá trị đơn.

### Bẫy production
- Nhập thẳng hàng trả vào AVAILABLE rồi bán như mới: tỷ lệ khiếu nại lần hai tăng.
- Cộng tồn khi khách báo trả nhưng hàng chưa về: tồn "ảo" bán tiếp, hết hàng thật.
- Nhập lại theo giá hiện hành hoặc retry hoàn tiền không idempotency: lệch giá vốn, double refund.
- Hàng theo lô: nhập lại giữ đúng lô cũ, không sinh lô mới; chuỗi lạnh đứt thì không nhập AVAILABLE. Đếm tỷ lệ trả theo số kiện thay vì giá trị dễ đánh giá sai.

### Ví dụ đời thực
**Mộc Trà Beauty** bán online 35.000 đơn/tháng, tỷ lệ trả 9%. Trước đây hàng trả nhập thẳng và hoàn tiền ngay khi carrier quét lấy hàng; ba tháng phát hiện 1,8% hàng trả không bán lại được và 180 triệu đồng hoàn trùng do timeout rồi retry. Sau khi thêm RETURN_QC, mã hoá phân loại và hoàn tiền theo trạng thái có idempotency key: 71% nhập lại AVAILABLE, 17% refurbish bán clearance, 6% RTV, 6% huỷ; hoàn trùng về 0; hoàn tiền trung bình 2,1 ngày (trước 5,4); chi phí reverse logistics mỗi đơn trả giảm 14% nhờ gom kiện.

### Trả lời mẫu khi phỏng vấn
"Tôi tách hàng trả làm hai phần nối nhau bằng trạng thái: dòng hàng và dòng tiền. Hàng về vào khu RETURN_QC, chưa tăng tồn bán được; QC phân loại thành nhập lại AVAILABLE, refurbish, trả nhà cung cấp hay huỷ, chỉ phần đạt mới cộng tồn theo giá vốn gốc. Hoàn tiền theo chính sách mã hoá dữ liệu: cửa sổ ngày tính từ lúc khách nhận, lý do được nhận, phí restocking, giảm giá phân bổ theo tỷ lệ. Điểm tôi cẩn thận nhất là chống hoàn trùng: mỗi yêu cầu có idempotency key, chuyển trạng thái bằng UPDATE có điều kiện để chỉ một request thắng; timeout thì để PROCESSING chờ đối soát, không gọi lệnh mới; tổng hoàn không vượt số đã thanh toán. Tôi lưu link về dòng đơn gốc để giữ giá vốn, lô, hạn dùng, và theo dõi phân loại hàng trả theo giá trị chứ không chỉ số kiện."

> Senior tip: Đừng để chính sách trả hàng nằm trong đầu nhân viên CS. Viết nó thành bảng return_policy có version và ngày hiệu lực; khi luật đổi, tạo bản mới chứ không sửa bản cũ, vì đơn trả của tháng trước phải áp dụng đúng chính sách tại thời điểm khách mua.`,
    follow: [
      'Khi khách trả một phần đơn đã dùng mã giảm giá, số tiền hoàn tính thế nào cho đúng?',
      'Cổng thanh toán timeout sau khi gửi lệnh hoàn: bạn xử lý trạng thái refund và job đối soát ra sao?',
      'Hàng trả là hàng theo lô và hạn dùng: nhập lại kho cần kiểm tra gì để không phá dữ liệu truy xuất?'
    ],
    tags: ['scm', 'reverse-logistics', 'returns', 'refund', 'idempotency']
  },
  {
    id: 'scm-014',
    topic: 'scm',
    level: 'senior',
    q: 'Nhà cung cấp thông báo thu hồi một lô sữa. Hệ thống của bạn lưu lô và hạn sử dụng thế nào, FEFO được thực thi ra sao, và làm sao truy xuất xuôi tới từng đơn khách cũng như ngược về PO gốc trong vài phút thay vì vài ngày?',
    a: `**Tóm tắt:** Mỗi lần nhận theo lô tạo **lot master** bất biến (mã lô, NSX, hạn dùng, NCC, PO/GRN gốc); mọi tồn kho và dòng xuất phải mang {{lot_id}}. Trạng thái lô (QUARANTINE, AVAILABLE, BLOCKED, EXPIRED, RECALLED) tách khỏi số lượng; **FEFO** bắt buộc khi giữ chỗ và soạn (lấy lô hạn sớm nhất còn đủ hạn tối thiểu); **truy xuất** là hai truy vấn join ngược/xuôi theo chuỗi PO → GRN → lô → DO → khách. Thiếu {{lot_id}} trên dòng xuất, thu hồi phải đoán theo giấy tờ mất nhiều ngày.

### Mô hình dữ liệu lô
- {{lot_master}}(lot_id, sku_id, supplier_id, supplier_lot_no, mfg_date, expiry_date, shelf_life_days, source_grn_id, source_po_id, status): bất biến sau khi nhận; đính chính hạn dùng bằng phiếu riêng có người duyệt.
- {{lot_inventory}}(lot_id, warehouse_id, bin_code, qty_on_hand, qty_reserved, status): tồn theo lô, vị trí; một lô có thể ở nhiều kho/kệ.
- {{order_line_lots}}(order_line_id, movement_id, lot_id, qty): lô nào đã đi trên từng dòng xuất; bắt buộc ghi khi soạn hàng.
- {{lot_relation}}(parent_lot_id, child_lot_id, qty, reason): khi tách lô/đóng gói lại/trộn mẻ; thiếu bảng này, thu hồi lô cha không tìm được lô con đã giao.

Phân biệt: {{expiry_date}} là ngày dùng được cuối cùng hay ngày đầu tiên hết hạn — ghi rõ một quy ước. Ví dụ {{expiry_date}} là ngày đầu tiên hết hạn: lô ghi 2027-01-15 bán được tới hết 14/01/2027 theo giờ kho. Hàng tươi, sữa tiệt trùng có thể cần {{expiry_at}} timestamp; hàng khô dùng ngày là đủ. DD/MM/YYYY hay MM/DD/YYYY là nguồn lỗi kinh điển: lưu ISO và giữ giá trị gốc.

### FEFO được thực thi ở ba chỗ
1. **Nhận hàng**: kiểm tra hạn còn lại tối thiểu theo chính sách (bán lẻ ≥ 2/3 vòng đời, distributor ≥ 70%); không đạt thì BLOCKED chờ trả NCC.
2. **Giữ hàng**: xác nhận đơn phải giữ lô cụ thể theo hạn tăng dần, không chỉ giữ số lượng; nếu không, hai đơn sẽ cùng "nghĩ" mình được lấy lô sắp hết hạn.
3. **Soạn hàng**: pick list chỉ định lô và vị trí; quét mã lô để xác nhận, sai thì chặn. Job hằng ngày chuyển lô hết hạn sang EXPIRED và rời ATP trước nửa đêm.

SQL chọn lô FEFO theo lũy kế đã có ở câu xuất kho; **hệ quả dữ liệu**: mọi lần lấy lô phải ghi {{order_line_lots}}, kể cả khi giao một phần hay đổi lô.

### Truy xuất hai chiều
~~~flow
title: Truy xuất lô hai chiều
dir: LR
sup((NCC)) -> grn[GRN theo lô]
grn -> lot[(lot_master)]
lot -> ship[DO ghi lot_id từng dòng]
ship -> cust((Khách))
lot --> ship: xuôi tới đơn
ship --> lot: ngược về PO, GRN
~~~

Truy xuất xuôi (forward): từ lô bị thu hồi, tìm mọi dòng đã giao cho khách.

~~~sql
-- Xuôi: lô thu hồi đã giao cho đơn nào
SELECT o.order_id, o.customer_id, SUM(oll.qty) AS qty_shipped
FROM order_line_lots oll
JOIN order_lines ol ON ol.order_line_id = oll.order_line_id
JOIN orders o ON o.order_id = ol.order_id
WHERE oll.lot_id = :recall_lot_id AND o.status IN ('SHIPPED', 'DELIVERED')
GROUP BY o.order_id, o.customer_id;
~~~

Truy xuất ngược (backward): từ đơn/khách tới lô và PO gốc.

~~~sql
-- Ngược: đơn 88123 nhận lô nào, từ PO nào
SELECT DISTINCT oll.lot_id, lm.supplier_lot_no, lm.expiry_date,
       lm.source_grn_id, lm.source_po_id
FROM order_line_lots oll
JOIN lot_master lm ON lm.lot_id = oll.lot_id
JOIN order_lines ol ON ol.order_line_id = oll.order_line_id
WHERE ol.order_id = 88123;
~~~
Lô đã tách/đóng gói lại: mở rộng truy vấn đệ quy theo {{lot_relation}} (CONNECT BY trên Oracle, WITH RECURSIVE trên PostgreSQL) để lấy cả lô con/lô cha.

Quy trình thu hồi:
1. Đánh dấu lô RECALLED trong một transaction, block {{lot_inventory}}, loại khỏi ATP; lan theo {{lot_relation}} nếu có lô con.
2. Forward trace → danh sách đơn, khách, số lượng → CS gọi khách và thu hồi.
3. Backward trace xác nhận PO, GRN, NCC; đối chiếu nhận/bán/tồn/đang chuyển để claim.
4. Ghi hồ sơ: lý do, phạm vi, người duyệt, kết quả; hàng khách trả đi RMA nhưng **không** nhập lại kho vì lô RECALLED.
5. Diễn tập mỗi quý, đo thời gian trace; mục tiêu xong 100% đơn trong 30 phút.

### Bẫy production
- Chỉ lưu lô ở GRN, không lưu ở dòng xuất: biết kho từng có lô nhưng không biết lô đi đơn nào.
- Hạn dùng lưu chuỗi tuỳ định dạng hoặc so bằng giờ UTC: 03/04/2027 không rõ 3/4 hay 4/3; lệch nửa ngày làm lô "hết hạn sớm" hoặc bán quá hạn.
- Lô BLOCKED/RECALLED vẫn trong ATP do trạng thái chỉ ghi ở lot_master, không đồng bộ lot_inventory.
- Soạn nhầm lô cùng SKU: bắt buộc quét mã lô, lưu cả lô dự kiến và thực tế.
- Hàng trả cùng lô nhập lại đúng lô cũ; chuỗi lạnh đứt thì không nhập AVAILABLE. Thu hồi phải lan qua lot_relation khi tách/đóng gói.

### Ví dụ đời thực
**Sữa Mộc Châu Xanh** có 2.400 SKU, khoảng 12.000 lô/năm. NCC thu hồi một lô sữa tiệt trùng 18.000 hộp. Lần đầu chỉ lưu lô ở phiếu nhập, phải lục chứng từ giấy và DO mất 3 ngày mới gom đủ đơn. Sau khi gắn {{lot_id}} vào mọi dòng xuất, thêm lot_relation và FEFO kèm kiểm tra hạn khi nhận: diễn tập thu hồi lô đó xong trong 11 phút, ra 92 đơn của 18 khách với 4.300 hộp đã giao và 13.700 hộp tồn/chờ giao được khoá ngay. Tỷ lệ huỷ do hết hạn giảm từ 1,2% xuống 0,48% giá trị tồn; kiện trả NCC vì hạn quá ngắn cũng giảm.

### Trả lời mẫu khi phỏng vấn
"Với hàng có lô và hạn dùng, tôi giữ lot master bất biến từ lúc nhận: mã lô, ngày sản xuất, hạn dùng, PO/GRN và NCC; trạng thái lô tách khỏi số lượng. Tồn theo lô và vị trí, mọi dòng xuất đều ghi lô đã giao; khi tách hay đóng gói lại có bảng quan hệ lô cha con. FEFO thực thi ở ba chỗ: kiểm tra hạn tối thiểu khi nhận, giữ lô theo hạn tăng dần khi xác nhận đơn, bắt quét mã lô khi soạn; lô hết hạn chuyển trạng thái trước nửa đêm. Khi thu hồi, tôi khoá lô và lô con trong một transaction, chạy truy vấn xuôi từ lô sang dòng xuất để ra đơn, khách, số lượng, và truy vấn ngược về PO, GRN để claim. Tôi chốt quy ước hạn dùng, múi giờ kho từ ngày đầu và diễn tập thu hồi định kỳ."

> Senior tip: Hãy định nghĩa expiry_date là "ngày hết hạn" hay "ngày còn dùng được" ngay từ ngày đầu dự án và ghi vào từ điển dữ liệu. Hai quy ước lệch nhau đúng một ngày, nhưng với hàng sữa và dược phẩm, bán chậm một ngày là rủi ro pháp lý và phải thu hồi cả lô.`,
    follow: [
      'Vì sao phải giữ lô ngay lúc xác nhận đơn thay vì để lúc picking mới chọn lô?',
      'Khi tách lô/đóng gói lại, lot_relation ghi thế nào để thu hồi lô cha vẫn tìm được lô con?',
      'Hạn dùng lưu theo ngày hay timestamp? Xử lý thế nào cho kho có nhiều múi giờ?'
    ],
    tags: ['scm', 'lot', 'expiry', 'FEFO', 'traceability', 'recall']
  },
  {
    id: 'scm-015',
    topic: 'scm',
    level: 'lead',
    q: 'Bạn là tech lead tích hợp: 40 nhà cung cấp qua EDI/API, 2 kho 3PL, khoảng 8.000 đơn/ngày. Bạn thiết kế kiến trúc luồng chứng từ, cách chống trùng/lệch thứ tự và quy trình đối soát ASN–GRN, tồn 3PL, hoá đơn như thế nào để lệch được phát hiện trong ngày thay vì cuối tháng?',
    a: `**Tóm tắt:** Dùng **integration hub** ở giữa: nhận EDI (X12/EDIFACT) qua SFTP hoặc API/webhook, lưu payload nguyên trạng, validate/map về mô hình chung rồi phát qua hàng đợi nội bộ tới service **idempotent**. Mọi chứng từ có khoá tự nhiên (đối tác + loại + số + phiên bản); trùng thì trả kết quả cũ. Đối soát chạy hằng ngày theo cặp (ASN–GRN, tồn 3PL–sổ nội bộ, hoá đơn–PO–GRN), tạo exception có owner.

### Kiến trúc và trách nhiệm
~~~flow
title: Tích hợp nhà cung cấp và 3PL
dir: LR
erp[ERP / OMS] -> hub[EDI/API gateway]
hub -> map[Validate + mapping]
map -> bus[(Kafka edi.inbound)]
bus -> app[SCM integration service]
app -> wms[(3PL WMS API)]
wms --> app: tồn, xuất nhập
app -> erp: PO, GRN
map --> err[Dead-letter, cảnh báo]
group Cổng: hub, map, bus
~~~

Các mảnh chính:
- **Gateway**: EDI X12 (850 PO, 855 Ack, 856 ASN, 810 Invoice, 997 ack) hoặc EDIFACT (ORDERS, DESADV, INVOIC); API REST xác thực, webhook có chữ ký/chống replay.
- **Raw + audit**: lưu payload gốc, hash, correlation id, schema version (2–3 năm theo kiểm toán) — bằng chứng khi đối tác nói "đã gửi rồi".
- **Mapping**: mã đối tác → mã nội bộ (SKU, UoM, kho, thuế), ngày ISO; lỗi trả ack lỗi/997 hoặc exception có mã, không im lặng bỏ.
- **Hàng đợi**: Kafka 3.x hoặc SQS; partition theo (partner + doc number) giữ thứ tự; consumer idempotent; outbox phía gửi để không mất event khi DB commit xong nhưng gửi message lỗi.
- **3PL & outbound**: WMS API (lệnh xuất, picking/shipped, tồn theo lô, hàng trả) hoặc file/SFTP; PO/lệnh xuất có idempotency key, retry backoff, theo dõi ack/ASN theo SLA, không gọi đồng bộ trong request khách.

| Tiêu chí | EDI (X12/EDIFACT) | REST API / webhook |
|---|---|---|
| Phù hợp | NCC lớn, hệ thống cũ, volume cao | đối tác hiện đại, 3PL có API |
| Chuẩn dữ liệu | tài liệu chuẩn, mapping theo đối tác | JSON schema riêng, cần versioning |
| Vận hành | SFTP, PGP, hồ sơ file | OAuth2/mTLS, chữ ký webhook, rate limit |
| Rủi ro | file trùng, thiếu 997 | retry trùng, đổi schema đột ngột |

Chọn theo đối tác, không theo công nghệ; hub che khác biệt để nghiệp vụ chỉ thấy một mô hình chứng từ.

### Chống trùng, lệch thứ tự, lỗi
- **Idempotency**: UNIQUE (partner_id, doc_type, external_id, doc_version) trên {{integration_message}}; gửi lại 856 cùng ASN: trả ack cũ, không tạo GRN thứ hai.
- **Lệch thứ tự**: 856 có thể tới trước 850, 810 trước GRN; không drop, lưu WAITING_FOR_REFERENCE/PENDING_MATCH và retry.
- **At-least-once**: consumer khoá tự nhiên, kiểm tra trạng thái trước khi áp dụng; bảng nghiệp vụ + inbox/idempotency cùng transaction.
- **Dead-letter**: message lỗi schema/mapping vào DLQ có mã lỗi; màn hình vận hành sửa mapping rồi replay payload gốc; cảnh báo DLQ tồn quá ngưỡng hoặc chờ quá SLA 15 phút.
- **Bảo mật**: credential theo đối tác trong secret manager; SFTP khoá riêng + PGP; API dùng OAuth2/mTLS, IP allowlist; không log PII/giá vốn.

### Đối soát: đưa lệch ra trong ngày
Chạy hằng ngày/giờ, kết quả là **exception có owner**:

1. **ASN vs GRN**: đối tác báo giao bao nhiêu theo PO/dòng, kho nhận bao nhiêu. Lệch trong ngưỡng (ví dụ 2% hàng pallet) tự chấp nhận; vượt ngưỡng tạo exception cho mua hàng làm việc với NCC/3PL:

~~~sql
-- ASN tới hạn tới hôm qua nhưng GRN chưa khớp số lượng
SELECT a.partner_id, a.po_no, a.line_no, a.shipped_qty, NVL(SUM(g.qty), 0) AS received_qty
FROM asn_lines a
LEFT JOIN grn_lines g ON g.po_no = a.po_no AND g.line_no = a.line_no
WHERE a.delivery_date <= DATE '2026-12-24' AND a.status NOT IN ('CANCELLED', 'CLOSED')
GROUP BY a.partner_id, a.po_no, a.line_no, a.shipped_qty
HAVING NVL(SUM(g.qty), 0) <> a.shipped_qty;
~~~

2. **Tồn 3PL vs sổ nội bộ**: snapshot tồn theo SKU/lô/vị trí của 3PL join nội bộ theo (sku, lot, bin). Lệch quá ngưỡng giá trị tạo phiếu điều tra, **không tự sửa** on_hand; người duyệt mới ghi movement điều chỉnh. Chạy sau cut-off, so hai ảnh liên tiếp để tránh nhiễu.
3. **Hoá đơn (810) – PO – GRN**: three-way match; lệch giá, số lượng, trùng số hoá đơn cùng NCC chặn thanh toán; điều kiện thanh toán ghi trên {{invoice_match}}, exception có SLA.

Báo cáo tuần: tuổi exception, tỷ lệ auto-match, lỗi theo đối tác/loại; dashboard on-call: tỷ lệ message thành công, p95 trễ ack, đơn thiếu ASN quá SLA.

### Mở rộng và quản trị (phần lead)
- **Onboarding**: hồ sơ đối tác (mã, GLN/GS1, chứng từ, bảng mã SKU/UoM/kho, kênh truyền, cut-off, escalation), test mapping trên UAT, chạy parallel 1–2 tuần, thử lỗi (file trùng, thiếu PO, sai SKU, mất kết nối).
- **Thay đổi**: mapping có version; đổi schema phải review, backward-compatible trong một cửa sổ.
- **Make vs buy**: EDI managed cho chuẩn phức tạp nếu team nhỏ; tự giữ hub cho logic và mapping; quyết theo chi phí vận hành và khả năng sở hữu lỗi.
- **SLO & chi phí lỗi**: 99,5% chứng từ xử lý trong 15 phút; log/ack phân định lỗi bên nào; dữ liệu lỗi dùng đàm phán phạt/claim.

### Bẫy production
- Chỉ lưu bản đã map, không lưu payload gốc: không đối chất được khi lệch.
- Khoá chỉ là số PO (thiếu partner) hoặc webhook retry không idempotent: ASN trùng tạo hai GRN, tồn nhân đôi.
- Commit offset Kafka trước khi ghi DB hoặc side-effect đồng bộ: mất message/treo partition; dùng inbox/outbox.
- Thiếu 997/ack lỗi không ai xem, hoặc đối soát 3PL giữa ngày: nhiễu tới mức bỏ qua cảnh báo.
- Exception không owner/hạn: lệch nhỏ dồn thành lệch lớn cuối năm.

### Ví dụ đời thực
**An Nam Distribution** (8.000 đơn/ngày) nối 40 NCC (25 EDI X12, 15 API) và 2 kho 3PL. Trước đây chứng từ qua email PDF, đối soát hoá đơn cuối tháng mất 5–7 ngày, tỷ lệ lệch 3,2%, có tháng trả trùng 2 hoá đơn cùng số 190 triệu đồng. Sau khi dựng hub (raw, idempotent theo partner/loại/external_id, DLQ/replay; đối soát ASN–GRN mỗi 2 giờ, tồn 3PL lúc 00:30): 93% lệch ASN–GRN phát hiện trong ngày, auto-match hoá đơn 87%, chặn 1,4% message ASN trùng, chính xác tồn 3PL 99,2%, khoá sổ từ 7 còn 2 ngày; một đối tác gửi lại 1.200 ASN sau timeout không tạo GRN trùng.

### Trả lời mẫu khi phỏng vấn
"Tôi đặt integration hub ở giữa để nghiệp vụ phía sau chỉ thấy một mô hình chứng từ. Đầu vào là EDI X12/EDIFACT qua SFTP và API/webhook; tôi lưu payload nguyên trạng, hash và correlation id làm bằng chứng khi tranh luận với đối tác. Sau validate và map mã nội bộ, message qua Kafka, consumer idempotent theo đối tác, loại, số chứng từ, phiên bản; gửi lại thì trả kết quả cũ. ASN tới trước PO thì giữ trạng thái chờ, retry thay vì drop; phía gửi dùng outbox để không mất message. Đối soát chạy hằng ngày: ASN với GRN theo dòng PO, snapshot tồn 3PL với sổ nội bộ sau cut-off, three-way match hoá đơn–PO–GRN; vượt ngưỡng thì tạo exception có owner và tuổi, không tự sửa tồn theo 3PL. Phần lead gồm onboarding, UAT, chạy parallel, mapping có version, SLO và dashboard tỷ lệ tự khớp. Mục tiêu là lệch phát hiện trong ngày."

> Senior tip: Khi đàm phán với 3PL hoặc nhà cung cấp lớn, hãy đưa điều khoản "ai gửi lệch phải chịu chi phí đối soát" và yêu cầu họ cung cấp ack theo chuẩn. Một hub không có ack và biên bản lỗi rõ ràng sẽ biến team kỹ thuật thành đội trực điện thoại mỗi lần cuối tháng.`,
    follow: [
      'ASN tới trước PO do file PO gửi lỗi: bạn giữ và xử lý ở đâu, có cần ack không?',
      'Đối soát tồn 3PL lệch 3% giá trị ở một kho: quy trình điều tra và ghi điều chỉnh thế nào để không tự ý sửa sổ?',
      'Onboarding một nhà cung cấp EDI mới: các bước kiểm thử tối thiểu trước khi bật production là gì?'
    ],
    tags: ['scm', 'integration', 'edi', '3pl', 'reconciliation', 'idempotency']
  }
);
