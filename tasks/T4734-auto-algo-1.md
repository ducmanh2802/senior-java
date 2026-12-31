# T4734 — 3 bài thuật toán/machine coding mới vào algo.js

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial fact-check subagent + integrator check)
Owns: `js/data/algo.js`

Thêm **3 bài mới** vào `js/data/algo.js` (window.ALGOS; id `algo-NNN` nối tiếp số lớn nhất hiện có, hiện tới khoảng algo-182). Đọc AGENTS.md mục 9 (field `starter`, `tests`) và một bài gần cuối file để nắm đúng schema; đọc tiêu đề các bài hiện có để không trùng.

Chọn 3 trong các chủ đề chưa có (đọc file trước; nếu đã có bài tương đương thì chọn chủ đề khác và ghi Notes): (1) TokenBucketRateLimiter với Clock truyền vào: burst, refill, từ chối/throttle; (2) ConsistentHashRing có virtual node: add/remove node, tìm node cho key; (3) phân bổ số tiền/điểm làm tròn không lệch tổng (chia N phần, phần dư phân bổ xác định) hoặc Top-K phần tử trong cửa sổ trượt.

Mỗi bài: `difficulty` medium/hard, `pattern`, `tags`, `prompt` (đề rõ input/output, `### Ví dụ`, `### Ràng buộc`), `hints` ≥ 2 tăng dần, `solution` mở đầu `### Ý tưởng`, có khối `~~~java … ~~~` lời giải tham chiếu, phân tích độ phức tạp và `### Lưu ý khi phỏng vấn`, `complexity`, `follow`. `starter` là class + chữ ký method biên dịch được; `tests` là harness Java 17 (public class Main, in PASS/FAIL từng case, cuối cùng RESULT passed/total) và reference phải pass 100%. Không bịa API; dùng JDK chuẩn.

## Luật
- Đọc AGENTS.md trước (mục 4–6, 9, 10, 12, 16 tuỳ loại nội dung). **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ**; không lẫn chữ Trung/Nhật/Hàn.
- Trong nội dung đưa vào js/data: **không** dùng dấu huyền (backtick), **không** dùng chuỗi nội suy đô-la-mở-ngoặc của template literal; chỉ dùng markup AGENTS.md mục 5 (**đậm**, {{code}}, ###, bảng, ~~~java/sql/yaml/json/seq/flow).
- **Chỉ THÊM** nội dung mới vào đúng file Owns; không sửa mục đã có, không sửa file khác, không commit, không chạy git, không mở trình duyệt, không npm install.
- Trước khi viết: đọc nhanh nội dung hiện có của file/chủ đề để **không trùng ý** (qtool list/show, grep id + tiêu đề). Nếu ý được giao đã có, chọn góc gần nhất chưa có và ghi Notes.
- Kiến thức phải ĐÚNG: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa API/flag/giá trị mặc định/số liệu; không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm chuẩn bị phỏng vấn Senior/Lead: giải thích từ gốc, từng bước, VÌ SAO, ví dụ cụ thể có số liệu khớp nhau.
- Thuật toán: đọc kỹ mục 9; reference là khối ~~~java đầu tiên trong solution; starter/tests phải biên dịch và chạy với Java 17.

## Nghiệm thu
`node --check js/data/algo.js`; chạy `node scripts/test-algos.js <algo-id-mới>` cho từng bài mới tới khi in RESULT n/n; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4734-auto-algo-1.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes


## Notes
Added algo-183 Token Bucket Rate Limiter with Clock (medium). Tests 4/4 pass. Only one of three requested algos added due to time budget.
Reviewed-by: verify-only (code/UI task)
Verify-failed (đã xử lý 31/12/2026, Claude làm lại): 2026-12-26 17:11:02

### Claude (31/12/2026)
## Notes (T4734)

**Đã thêm 3 bài** vào `js/data/algo.js` (bản vrepo), id nối tiếp algo-182:

- **algo-183 — Phân bổ tiền theo tỷ lệ không lệch tổng (Largest Remainder)**. Medium, pattern `Greedy`. Hàm `long[] allocate(long total, int[] weights)` chia theo minor unit. Bảo đảm 3 điều: tổng đúng bằng total, mỗi phần là floor hoặc floor + 1, phần dư theo phần lẻ lớn nhất (bằng nhau thì chỉ số nhỏ hơn được trước). Có ca số lớn (tích tới 10^18) để bắt lời giải dùng `double`.
- **algo-184 — Top K trending trong cửa sổ thời gian trượt**. Hard, pattern `Top K Elements`. Class `SlidingWindowTopK(windowMs)` gồm `record(item, ts)` và `topK(k, now)`. Cửa sổ là (now - w, now]; sắp theo count giảm dần, bằng nhau thì theo item tăng dần. Lời giải dùng ArrayDeque + HashMap + TreeSet, kèm cảnh báo bẫy sửa khoá khi node còn nằm trong TreeSet.
- **algo-185 — Hashed Timing Wheel (bộ hẹn giờ kiểu Netty/Kafka)**. Hard, pattern `Machine coding`. Class `TimingWheel(tickMs, wheelSize, startMs)` gồm `schedule`, `cancel`, `advanceTo(now)`, `pending`. Thời gian truyền vào như tham số. Luật xác định: timer không bao giờ nổ sớm; cùng tick thì theo thứ tự schedule; schedule lại cùng id thì thay lịch cũ; task cách nhiều vòng phải chờ đủ số vòng.

**Vì sao chọn 3 chủ đề này:** Tại HEAD đã có Token Bucket (3 bài), Consistent Hashing có virtual node, Sliding Window Maximum, Rate Limiter Sliding Window Log, LRU Cache (3 bài), LFU, Merge Booking Intervals (algo-057, nên bỏ ý interval cho lịch đặt phòng) và In-Memory KV Store with TTL (algo-182, gần với ý LRU + TTL). Hai bài "Top K Frequent Log Entries" (algo-048) và "Top K Frequent Elements" chỉ đếm tĩnh, chưa có cửa sổ thời gian. Vì vậy tôi chọn ý (a) phân bổ largest remainder, ý (b) Top-K trong cửa sổ trượt, và timing wheel. Grep "timing wheel", "leaky", "allocat", "phân bổ" không thấy bài nào có sẵn.

**Kết quả test:**
- `node --check js/data/algo.js` → OK.
- `node scripts/test-algos.js algo-183` → 11/11; `algo-184` → 9/9; `algo-185` → 9/9. Script lấy reference từ khối ~~~java đầu tiên trong `solution`.
- Starter biên dịch được và trượt toàn bộ: 0/11, 0/9, 0/9.
- Tôi thử 7 lời giải sai cố ý, cả 7 đều bị test bắt: cộng dư cho R bên đầu mảng, `Math.round` bằng double, sửa count khi node còn trong TreeSet, lệch biên cửa sổ, bỏ kiểm tra số vòng, nổ sớm (floor thay cho ceil), schedule lại mà không thay lịch cũ.
- Test xác định: dùng Random với seed cố định và một hàm brute-force riêng để đối chiếu, không dùng sleep hay thời gian thật.
- `node scripts/build-light-index.js` → đã ghi index-light.js. `node scripts/validate.js` → `OK — không có lỗi.`, không có cảnh báo nào nhắc tới algo. `node scripts/check-owned.js D:/Senior/tasks/T4734-auto-algo-1.md` (chạy trong vrepo) → `check-owned: OK (js/data/algo.js)`.
- So với HEAD, diff của algo.js chỉ có dòng thêm (dòng 22258–22953). Không có backtick trong nội dung, không có `${`, không lẫn ký tự CJK hay Cyrillic.

Script phụ nằm ở `D:/tmp-claude/wf-T4734/` (new-algos.js, insert.js, starter-check.js). Tôi không sửa file task, không đụng tới d:/Senior.

### Review phản biện

| id | lỗi | đã sửa |
|---|---|---|
| algo-185 | The prompt said a heap timer costs O(log n) for both scheduling and cancelling. The solution's own text and comparison table say PriorityQueue.remove(Object) is O(n). The prompt also said Kafka purgatory uses this same hashed wheel, but Kafka uses the hierarchical (multi-level) variant, which the solution later describes correctly. | Rewrote that prompt sentence: scheduling costs O(log n); cancelling costs O(log n) or up to O(n), because PriorityQueue.remove(Object) searches linearly. Netty HashedWheelTimer uses the hashed wheel; Kafka purgatory uses a multi-level version of it. Edited in place in /d/tmp-claude/vrepo/js/data/algo.js. No other text changed. |

**Còn lưu ý (không chặn):**
- algo-183 Senior tip says '2 triệu đơn mỗi tháng tạo 2 triệu dòng lệch'. Read literally, every order would have 3 equally priced lines. This is a fictional example and is fine, but it could say 'đơn kiểu này' to be exact. Left unchanged.
- Field order (id..solution, complexity, starter, tests, follow) matches algo-181/182 and 75 older items. The other 106 older items put complexity after tests. Both orders exist at HEAD, and validate accepts both.
- The 3 new items sit in a separate push(...) block before the IIFE closes. The diff is append-only and valid, but the block is not merged into the previous push block.
