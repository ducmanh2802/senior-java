# Sơ đồ trong nội dung: `~~~seq` và `~~~flow`

Hai loại sơ đồ được vẽ thành SVG ngay trong trình duyệt bởi `js/core/diagram.js` (không thư viện, không ảnh).
Màu lấy từ class CSS (`.sq-*`, `.fl-*` trong `css/base.css`), nên light/dark mode tự đúng.
**Không chép hình của blog/sách khác** (bản quyền): hãy tự mô tả sơ đồ bằng cú pháp dưới đây.

Dùng được ở mọi field có markup (`a`, `body`, `explain`, `answer`, `fix`…). `node scripts/validate.js` parse từng khối và báo lỗi kèm số dòng.

| Loại | Khi nào dùng |
|---|---|
| `~~~seq` | Luồng **theo thời gian** giữa nhiều bên: request/response, OAuth, saga, chuyển tiền |
| `~~~flow` | **Kiến trúc** (ai nói chuyện với ai), **flowchart** có rẽ nhánh, **data-flow**, cấu trúc dữ liệu (cây, bucket) |

## `~~~flow`

### Cú pháp (mỗi dòng một lệnh, `#` là chú thích)

| Dòng | Ý nghĩa |
|---|---|
| `title: Luồng đặt hàng` | tiêu đề (tuỳ chọn), hiện ở trên sơ đồ |
| `dir: TB` / `dir: LR` | hướng: trên → dưới (mặc định, đọc tốt trên điện thoại) hoặc trái → phải |
| `api[Order API]` | hộp chữ nhật |
| `user((Khách hàng))` | hình tròn/elip: người dùng, actor, giá trị trong cây |
| `db[(PostgreSQL)]` | hình trụ: database, cache, storage |
| `ok{Còn hàng?}` | hình thoi: điểm rẽ nhánh |
| `a -> b: nhãn` | mũi tên liền, nhãn tuỳ chọn |
| `a --> b: nhãn` | mũi tên nét đứt (bất đồng bộ: event, message) |
| `a <-> b` / `a <--> b` | mũi tên hai chiều (liền / nét đứt) |
| `a -> b -> c` | chuỗi; **chuỗi không được gắn nhãn**, cần nhãn thì tách từng dòng |
| `group VPC: lb, api, db` | khung nét đứt bao các node (VPC, region, ranh giới service) |

Quy tắc:
- `id` chỉ gồm chữ cái, số, `_` (không dấu, không gạch ngang): `orderApi`, `db1`. Nhãn thì tiếng Việt thoải mái.
- Node có thể khai báo ngay trong mũi tên: `lb[ALB] -> api[Order API]`. Các lần sau chỉ cần `api`. Khai báo lại cùng id với nhãn khác là lỗi.
- Nhãn node và nhãn mũi tên ≤ 40 ký tự (tự xuống tối đa 2 dòng). Nhãn không được chứa ký tự đóng của chính nó (`]`, `}`, `))`).
- 2–16 node, tối đa 32 mũi tên, tối đa 4 group, mỗi node thuộc tối đa 1 group. Không có mũi tên tự trỏ (`a -> a`).
- Vòng lặp (`retry -> call -> ok`, `ok -> retry: lỗi`) được phép: mũi tên quay ngược vẽ thành cung vòng ra ngoài.
- Trong template literal: không backtick, không `${`; dấu `\` phải viết `\\`.

### Ví dụ 1: kiến trúc (LR + group + database + async)

~~~flow
title: Upload ảnh trên AWS
dir: LR
u((User)) -> cdn[CloudFront]
cdn -> s3[(S3 bucket)]
u -> api[Upload API]: presigned URL
api -> s3: PutObject URL
s3 --> q[SQS]: ObjectCreated
q --> w[Resize worker]
w -> s3: thumbnail
w -> db[(DynamoDB)]: metadata
group AWS region: cdn, s3, q, w, db
~~~

### Ví dụ 2: flowchart có rẽ nhánh (TB + decision)

~~~flow
title: Đường đi của put(key, value)
dir: TB
put[put key, value] -> h[hash = h ^ h >>> 16]
h -> idx[i = (n - 1) & hash]
idx -> empty{Bucket i trống?}
empty -> newn[Tạo node mới]: có
empty -> walk[Duyệt node trong bucket]: không
walk -> same{Cùng hash và equals?}
same -> over[Ghi đè value cũ]: có
same -> tail[Thêm node vào cuối]: không
newn -> grow{size > threshold?}
tail -> grow
grow -> resize[resize: gấp đôi table]: có
~~~

### Ví dụ 3: cấu trúc dữ liệu (cây)

~~~flow
title: Min-heap [1, 3, 2, 7, 4, 5]
r0((1 · i=0)) -> r1((3 · i=1)): 2i + 1
r0 -> r2((2 · i=2)): 2i + 2
r1 -> r3((7 · i=3))
r1 -> r4((4 · i=4))
r2 -> r5((5 · i=5))
~~~

### Mẹo để sơ đồ đẹp
- Ưu tiên `dir: TB` cho flowchart dài; `dir: LR` cho kiến trúc ≤ 5 tầng (sơ đồ rộng sẽ cuộn ngang trên điện thoại).
- Viết các mũi tên theo thứ tự luồng chính trước: thứ tự xuất hiện quyết định thứ tự node trong cùng tầng.
- Nhãn mũi tên ngắn (1–4 từ: `có`, `không`, `HTTPS`, `OrderCreated`); giải thích dài để ở đoạn văn bên cạnh.
- Group nên bao các node nằm liền nhau trong luồng (cùng tầng hoặc tầng kề nhau), nếu không khung sẽ phình to.
- ≤ 12 node là dễ đọc nhất; nhiều hơn thì tách thành 2 sơ đồ.

### Cách vẽ (cho người bảo trì)
`Diagram.parseFlow(text)` → `{title, dir, nodes[{id,label,shape}], edges[{from,to,dashed,both,label}], groups[{name,members}]}` (ném `Error` có số dòng khi sai).
`Diagram.flowSvg(d)` dàn trang theo lớp (layered, kiểu Sugiyama rút gọn, xác định — cùng input luôn ra cùng SVG):
1. Tìm cạnh quay ngược bằng DFS (phá chu trình), xếp tầng bằng longest path; node nguồn chỉ nối tới tầng sâu được kéo lại gần.
2. Cạnh vượt nhiều tầng được chèn node ảo ở mỗi tầng trung gian, nên đường cong vòng qua hộp thay vì cắt ngang.
3. Thứ tự trong tầng: theo thứ tự xuất hiện, rồi 8 lượt barycenter lên/xuống, giữ lại thứ tự ít giao cắt nhất; node cùng group luôn liền nhau.
4. Toạ độ ngang: đặt node tại trung bình vị trí hàng xóm, đẩy trái/đẩy phải để giữ khoảng cách tối thiểu rồi lấy trung bình.
5. Mũi tên là đường cong Bézier (tiếp tuyến theo hướng tầng), nhãn đặt trên "viên thuốc" nền ở giữa đường.

SVG có `viewBox`, `width: 100%` và `min-width` ≈ 62% kích thước thật: màn hình hẹp thu nhỏ tới mức đó rồi cuộn ngang trong `.diagram-scroll`.
`Diagram.flowBlock(text)` là thứ `App.md` gọi cho mỗi khối `~~~flow`; khối lỗi hiện nguyên văn kèm thông báo ⚠ thay vì làm hỏng trang.

## `~~~seq`

Xem bảng markup trong `AGENTS.md` mục 5. Ví dụ:

~~~seq
title: Chuyển tiền nội bộ
actors: App | Wallet API | DB
App -> Wallet API: POST /transfers
Wallet API -> DB: BEGIN, trừ ví A, cộng ví B
DB --> Wallet API: COMMIT
Wallet API --> App: 201 Created
~~~
