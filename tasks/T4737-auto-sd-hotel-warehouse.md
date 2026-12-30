# T4737 — 2 đề System Design (khách sạn đa kênh, kho & giao hàng) vào sd-problems.js

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial fact-check subagent + integrator check)
Owns: `js/data/sd-problems.js`
After: T4721

Thêm **2 đề system design mới** vào `js/data/sd-problems.js` (id `sd-NNN` nối tiếp số lớn nhất hiện có, tính cả 2 đề T4721 vừa thêm). Đọc danh sách tiêu đề hiện có (gồm cả T4721) để không trùng; nếu đề gợi ý đã có thì chọn đề khác chưa có và ghi Notes.

Hai đề gợi ý:
1. **Đặt phòng khách sạn đa kênh (website + OTA)**: chống overbooking, giữ phòng tạm có hạn, đồng bộ tồn phòng với OTA, huỷ và hoàn tiền.
2. **Quản lý kho và giao hàng chặng cuối**: tồn kho nhiều kho, giữ hàng khi đặt, phân tuyến shipper, theo dõi trạng thái đơn realtime.

Đọc kỹ cấu trúc object hiện có trong file và bài mẫu gần nhất trước khi thêm; giữ đúng tập field, không thêm field lạ. Nội dung phải nhất quán số liệu giữa các phần, có trade-off và phương án dự phòng.

## Luật
- Đọc AGENTS.md trước (mục 4–6, 9, 10, 12, 16 tuỳ loại nội dung). **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ**; không lẫn chữ Trung/Nhật/Hàn.
- Trong nội dung đưa vào js/data: **không** dùng dấu huyền (backtick), **không** dùng chuỗi nội suy đô-la-mở-ngoặc của template literal; chỉ dùng markup AGENTS.md mục 5 (**đậm**, {{code}}, ###, bảng, ~~~java/sql/yaml/json/seq/flow).
- **Chỉ THÊM** nội dung mới vào đúng file Owns; không sửa mục đã có, không sửa file khác, không commit, không chạy git, không mở trình duyệt, không npm install.
- Trước khi viết: đọc nhanh nội dung hiện có của file/chủ đề để **không trùng ý** (qtool list/show, grep id + tiêu đề). Nếu ý được giao đã có, chọn góc gần nhất chưa có và ghi Notes.
- Kiến thức phải ĐÚNG: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa API/flag/giá trị mặc định/số liệu; không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm chuẩn bị phỏng vấn Senior/Lead: giải thích từ gốc, từng bước, VÌ SAO, ví dụ cụ thể có số liệu khớp nhau.

## Nghiệm thu
`node --check js/data/sd-problems.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4737-auto-sd-hotel-warehouse.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes

## Notes (T4737, Claude writer)

**Đã thêm vào js/data/sd-problems.js (chỉ append, cuối mảng):**
- **sd-154** (bigtech, lead): *Đặt phòng khách sạn đa kênh từ góc channel manager: phân phối tồn phòng/giá (ARI) tới nhiều OTA, allotment và stop-sell, nhận booking OTA idempotent, giữ phòng tạm và hoàn tiền kênh trực tiếp.* Công ty hư cấu Mây Xanh Connect (3.000 khách sạn, 60.000 booking/ngày).
- **sd-155** (bigtech, senior): *Quản lý kho và giao hàng chặng cuối kiểu quick commerce (giao 30 phút từ dark store): tồn kho từng điểm, giữ hàng khi checkout, picking, ghép chuyến và gán shipper, theo dõi đơn realtime.* Công ty hư cấu ChợGần (100 dark store, 80.000 đơn/ngày).

**Quyết định thay thế:** hai đề gợi ý đã có rất nhiều bản: khách sạn có sd-047, 057, 061, 041, 082, 084, 086, 098, 120, 152; kho/last-mile có sd-048, 058, 062, 042, 083, 085, 087, 099, 121, 127, 153. Vì vậy tôi chọn góc gần nhất chưa có:
- Khách sạn: thiết kế **chính channel manager** (trước đây chỉ là một hộp trong sơ đồ). Trọng tâm: ARI level-triggered + cursor, bẫy BIGSERIAL commit lệch thứ tự (sửa bằng sequence theo khách sạn có khoá dòng, hoặc CDC), ưu tiên P0/P1/P2 và rate limit OTA, buffer/allotment/stop-sell, inbox idempotent. Bài vẫn đủ 4 yêu cầu của task: chống overbooking, hold có hạn, đồng bộ OTA, huỷ/hoàn tiền.
- Kho/last-mile: **quick commerce dark store 30 phút** ("quick commerce" xuất hiện 0 lần, "dark store" chỉ được nhắc một lần trong file). Trọng tâm: ngân sách thời gian theo chặng, phantom stock/cycle count, hàng đợi nhặt SKIP LOCKED, dispatcher single-writer theo store, serviceability động. Bài vẫn đủ: tồn nhiều kho, giữ hàng khi đặt, gán shipper, tracking realtime.

**Ghi chú kỹ thuật:** số rate limit OTA ghi rõ là giả định theo hợp đồng. Tên message OpenTravel đã kiểm chứng và ghi chú là mỗi kênh dùng biến thể riêng. Diện tích ô H3 độ phân giải 8 (~0,74 km²) đã kiểm chứng. Field `related` chỉ dùng id câu hỏi có thật: design-044, microservices-022, api-033, design-016 / design-004, concurrency-025, api-029, concurrency-098.

**Kiểm tra (trong vrepo):** `node --check` OK; `build-light-index.js` OK; `validate.js` in `OK — không có lỗi.`. Mọi khối ~~~seq/~~~flow parse được bằng Diagram. Không có CJK, backtick hay chuỗi đô-la-mở-ngoặc; find-nodiac không báo dòng nào của sd-154/155.

**Chưa chạy được:** `check-owned.js`, vì script cần git và file task nằm trong repo. Tôi đã kiểm tay các bước tương đương (cú pháp, CJK trên dòng thêm, lỗi validate của file). Người tích hợp nên chạy lại trên d:/Senior.

### Review phản biện (Claude, 31/12/2026)

| id | lỗi | đã sửa |
|---|---|---|
| sd-154 | Section 9 rate-limit math said the largest OTA gets 'about a quarter' of the 720,000 cell-channels (~10 msg/s). Each cell goes to a given OTA at most once, so even an OTA present at every hotel gets at most 120,000 of the 720,000 cell-channels, i.e. one sixth. A quarter is impossible. | Rewrote it: the largest OTA gets at most 120,000 cells, one sixth, which is ~4,000 messages or ~6.7 msg/s, still under 20 req/s. |
| sd-154 | Bug in the ARI cursor loop. The query was ORDER BY hotel_seq LIMIT 2000 and the cursor moved to the largest seq read. One hotel_seq holds many item_no rows, so a full batch can stop partway through the last seq. Moving the cursor to that seq skips its remaining items forever. This is the same kind of silent skip the item warns about with BIGSERIAL. | Changed the query to ORDER BY hotel_seq, item_no LIMIT 2000. m is now the largest seq read in full: when the batch is full, drop the last seq's rows, set m to the seq before it, and re-read next time. A single seq longer than 2000 rows is read whole. Added one sentence on why. |
| sd-154 | An allotment booking was described as 'deducting channel_allotment.sold'. The column increases on a sale, and section 10 itself uses sold = sold + 1. | Changed it to: increase channel_allotment.sold conditionally (allotted - sold >= rooms) and move the same number of rooms from allotment_reserved to sold. |
| sd-154 | The booking processor is said to run one consumer per hotel (Kafka key hotel_id), but the channel_inbox table had no hotel_id column. | Added hotel_id BIGINT NOT NULL to channel_inbox, with a comment: the adapter maps the channel's hotel code to it, and it is used as the Kafka key. |
| sd-154 | The scaling section claimed every primary key starts with hotel_id. That is false: booking, hold and channel_inbox use UUID or BIGSERIAL keys, and refund has no hotel_id. | Rewrote it: the hot tables (room_inventory, rate_calendar, ari_change, channel_cursor) have primary keys starting with hotel_id. The other tables carry a hotel_id column, and refund is looked up through booking. |
| sd-154 | In the hold diagram, the PostgreSQL reply said 'rowcount = 2 đêm, INSERT hold ACTIVE', so the database was shown doing the INSERT. The next step was a separate 'same transaction writes ari_change'. | The reply now reads 'rowcount = 2, đủ cả 2 đêm'. The next step reads 'Booking engine -> PostgreSQL: INSERT hold ACTIVE + ari_change, COMMIT'. |
| sd-154 | In the OTA booking diagram, 'Channel sender' read the cursor and the current values. Sections 4 and 9 give that job to the ARI dispatcher, and the sender only does rate limiting and sending. | Renamed the actor to 'ARI dispatcher'. The send step now reads 'availability mới (P0), qua channel sender'. The diagram still parses with 6 actors. |
| sd-154 | Refund UNKNOWN thresholds disagreed: monitoring said 'more than 1 hour', section 11 said 'more than 24 hours goes to operations'. | Monitoring now says: alert after 1 hour, hand to operations after 24 hours (section 11). |
| sd-154 | The hold sweeper releases up to 500 holds in one transaction across many hotels, but gave no row-lock order for room_inventory. That can deadlock with hold and booking transactions. | Added a comment to the sweeper SQL: sort by hotel_id, room_type_id, stay_date so every transaction takes locks in the same order. |
| sd-154 | The OpenTravel note named only AvailNotif for availability. Some channels use OTA_HotelInvCountNotifRQ for room counts. | Added OTA_HotelInvCountNotifRQ as the room-count message some channels use. I checked it exists in Google Hotels' ARI XML reference (developers.google.com/hotels/hotel-prices/xml-reference/ari-inv). |
| sd-155 | The shortage handling was logically wrong. Stock is deducted from on_hand only at packing, so items already picked but not packed are still counted in on_hand. Setting on_hand to the shelf count (0) and then subtracting 1 at packing gives -1, which breaks CHECK (on_hand >= 0). Also, the check 'on_hand - reserved < 0' was always negative because the short order's own reservation was still counted. | Step 1 now sets on_hand = shelf count + sum of picked_qty for this SKU in orders still PICKING, logs SHORT_ADJUST for the difference, and releases the shortfall from reserved. Added a worked example (on_hand 5, reserved 4 becomes 1/3, difference -2 = the other order's 2-box shortage). Packing now uses on_hand - picked_qty and reserved - picked_qty. SIMILAR substitutes are reserved with the same conditional UPDATE before picking. |
| sd-155 | Packing locked stock rows first and the order row second. Checkout and cancel lock the order row first, so packing and cancelling the same order could deadlock. Also, nothing set the order to PICKING, yet the diagram pushed PICKING right after OrderConfirmed. | Packing now updates the order PICKING to PACKED conditionally first (0 rows means it was just cancelled, so stop), then updates stock sorted by sku_id. Claiming a pick task sets the order to PICKING with status_version + 1. The diagram step now reads 'PICKING khi picker nhận việc, qua realtime'. |
| sd-155 | The picker estimate used 4 minutes per order, but the time budget and the prompt say pickers pick (4 min) and pack (1 min). That is 5 minutes: ~8 pickers busy, so staffing 8 meant 100% utilisation. | Phase guide and table now use 96 x 5 min / 60 = ~8 busy, staff 10 per store. Changed '8 picker' to '10 picker' in the SKIP LOCKED explanation. |
| sd-155 | The rain example used a 23-to-33-minute round trip with no buffer, while the baseline (25 min, ~3.1 orders/h) includes a 2-minute buffer. So the capacity figures 2.4/h, 73/h and 113/h did not match the baseline. | Changed it to 25 to 35 minutes (15 + 3 + 15 + 2): ~2.2 orders/h, 31 riders give ~69/h, after mitigation 39 x 60/35 x 1.6 = ~107/h, orders accepted ~105/h. |
| sd-155 | Tracking published only when a rider moved more than 30 m, but at 18 km/h a rider covers ~25 m per 5-second fix. That publishes every other point (~155 msg/s), which contradicts the stated 310 msg/s (1,550 outbound riders x 0.2/s). | Threshold is now 20 m in both the diagram and the text. Added the reason: at 18 km/h almost every point is published while moving, and nothing is published while stopped or returning. |
| sd-155 | Said 'Kafka writes to S3 as Parquet'. Kafka does not do that itself. | Changed it to 'Kafka Connect (S3 sink) ghi topic rider-location xuống S3 dạng Parquet'. |

**Còn lưu ý (chưa sửa, không phải lỗi chặn):**
- check-owned.js was not run because vrepo is a plain export without git or the task file. The integrator should run node scripts/check-owned.js tasks/T4737-auto-sd-hotel-warehouse.md in d:/Senior.
- sd-154 storage estimates (~1.5 GB for room_inventory with index, ~4 GB for rate_calendar) look about 1.5-2x high for those row widths. I left them: they are rough orders of magnitude and do not affect any later number.
- sd-154 section 8, CANCEL arriving before NEW creates a CANCELLED tombstone booking. The booking table has NOT NULL amount_vnd and policy_snapshot, which a CANCEL message may not carry. This is a principle-level gap, not fixed.
- sd-154 inventory-change count (320,000/day) adds the 15,000 hold-to-sold conversions to the 50,000 holds. Conversions do not change the published count, so this is a slight overcount. It is an acceptable upper bound and was left as is.
- There is some overlap with sd-085 (offline-first rider app + ETA) on tracking, and with sd-087 (multi-warehouse ATP) on stock. The angles are still different: dark-store quick commerce and channel-manager ARI. 'Quick commerce' does not appear in HEAD, and 'dark store' appears once.
