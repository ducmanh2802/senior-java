/* Màn chơi thật track frontend. Format: AGENTS.md mục 19. */
(window.LESSON_STEPS = window.LESSON_STEPS || []).push(
{
  id: 'step-frontend-001',
  lesson: 'lesson-frontend-001',
  heading: 'TypeScript là gì, nhìn bằng mắt dev Java',
  type: 'predict',
  prompt: 'Đoán kết quả biên dịch.',
  code: 'let x: number = 10;\nx = "muoi";\nconsole.log(x);',
  options: ['Biên dịch thành công, in muoi', 'Lỗi biên dịch: Type string is not assignable to type number', 'Chạy được nhưng in undefined', 'Lỗi khi chạy: TypeError'],
  answer: 1,
  explain: 'TypeScript kiểm tra kiểu tĩnh nên gán chuỗi vào biến number bị lỗi biên dịch trước khi chạy. Chỉ JavaScript thuần mới cho phép gán tuỳ ý.'
},
{
  id: 'step-frontend-002',
  lesson: 'lesson-frontend-001',
  heading: 'null và undefined: Optional, NPE và strict mode',
  type: 'blank',
  prompt: 'Điền toán tử truy cập an toàn.',
  code: 'const email = user___profile___email;',
  blanks: [['?.', '? .'], ['?.', '? .']],
  explain: 'Optional chaining ?. dừng và trả undefined nếu user hoặc profile là null/undefined, không ném lỗi như truy cập trực tiếp trong JavaScript.'
},
{
  id: 'step-frontend-003',
  lesson: 'lesson-frontend-001',
  heading: 'async/await vs CompletableFuture',
  type: 'order',
  prompt: 'Sắp xếp thứ tự đúng để gọi API và xử lý lỗi.',
  lines: ['const res = await fetch("/api/users");', 'if (!res.ok) throw new Error("HTTP " + res.status);', 'const data = await res.json();', 'return data;'],
  explain: 'Phải fetch trước, kiểm tra trạng thái HTTP, rồi parse JSON, cuối cùng trả dữ liệu. Bỏ qua kiểm tra res.ok thì lỗi HTTP vẫn bị parse thành JSON và gây lỗi khó hiểu.'
},
{
  id: 'step-frontend-004',
  lesson: 'lesson-frontend-002',
  heading: 'Server Component vs Client Component',
  type: 'predict',
  prompt: 'Component có "use client" ở đầu file. Đoán đúng.',
  code: 'export default function Counter() {\n  const [n, setN] = useState(0);\n  return <button onClick={() => setN(n + 1)}>{n}</button>;\n}',
  options: ['Chạy trên server, state reset mỗi request', 'Lỗi biên dịch vì thiếu import', 'Chạy trên client, state giữ trong trình duyệt', 'Chạy cả server và client cùng lúc'],
  answer: 2,
  explain: '"use client" đánh dấu component chạy trên trình duyệt, nên useState và onClick hoạt động bình thường. Không có chỉ thị này, component mặc định là Server Component và không dùng hook tương tác.'
},
{
  id: 'step-frontend-005',
  lesson: 'lesson-frontend-002',
  heading: 'layout, page và các file đặc biệt',
  type: 'tapline',
  prompt: 'layout.tsx sai cấu trúc. Chạm vào 2 dòng sai.',
  code: 'export default function RootLayout({ children }) {\n  return (\n    <html>\n      <body>{children}</body>\n    </html>\n  );\n}\nexport default function Page() {\n  return <h1>Home</h1>;\n}',
  bad: [6, 7],
  explain: 'Trong Next.js App Router, layout và page là hai file riêng (layout.tsx và page.tsx), không thể export default hai component trong cùng một file. Dòng 6-7 nên tách sang page.tsx.'
},
{
  id: 'step-frontend-006',
  lesson: 'lesson-frontend-002',
  heading: 'Route động và segment config',
  type: 'blank',
  prompt: 'Điền tên thư mục cho route động id.',
  code: 'app/users/[___]/page.tsx',
  blanks: [['id']],
  explain: 'Route động dùng cặp ngoặc vuông chứa tên tham số, ví dụ [id], và params.id chứa giá trị trên URL.'
},
{
  id: 'step-frontend-007',
  lesson: 'lesson-frontend-003',
  heading: 'Gọi API từ Server Component bằng fetch',
  type: 'predict',
  prompt: 'Server Component fetch dữ liệu. Đoán kết quả.',
  code: 'export default async function Page() {\n  const res = await fetch("https://api.example.com/users");\n  const users = await res.json();\n  return <ul>{users.map(u => <li key={u.id}>{u.name}</li>)}</ul>;\n}',
  options: ['Render HTML danh sách user trên server', 'Lỗi vì Server Component không async được', 'fetch chạy trên trình duyệt', 'Lỗi vì thiếu "use client"'],
  answer: 0,
  explain: 'Server Component có thể là async function và fetch trực tiếp trên server, nên HTML được render sẵn và gửi về trình duyệt.'
},
{
  id: 'step-frontend-008',
  lesson: 'lesson-frontend-003',
  heading: 'Cache và revalidate',
  type: 'order',
  prompt: 'Sắp xếp thứ tự đúng khi revalidate cache.',
  lines: ['fetch(url, { next: { revalidate: 60 } })', 'Dữ liệu cũ được trả ngay', 'Sau 60 giây request tiếp theo kích hoạt regeneration', 'Cache mới thay thế cache cũ'],
  explain: 'Next.js trả dữ liệu cũ ngay, sau thời gian revalidate thì request kế tiếp regenerate và thay cache mới, không chặn người dùng.'
},
{
  id: 'step-frontend-009',
  lesson: 'lesson-frontend-003',
  heading: 'CORS phía Spring',
  type: 'blank',
  prompt: 'Điền annotation cho phép CORS ở controller Spring.',
  code: '@___(origins = "https://app.example.com")\n@RestController\npublic class UserController {}',
  blanks: [['CrossOrigin']],
  explain: 'Annotation @CrossOrigin cấu hình origin được phép gọi API, tương tự cấu hình CORS trong Spring Security.'
},
{
  id: 'step-frontend-010',
  lesson: 'lesson-frontend-004',
  heading: 'Server Action là gì',
  type: 'predict',
  prompt: 'Server Action có "use server". Đoán đúng.',
  code: 'async function saveUser(formData: FormData) {\n  "use server";\n  const name = formData.get("name");\n  await db.user.create({ data: { name } });\n}',
  options: ['Chạy trên client, thao tác DB trực tiếp', 'Lỗi vì FormData không có trên server', 'Chỉ chạy khi có JavaScript tắt', 'Chạy trên server, an toàn để truy cập DB'],
  answer: 3,
  explain: '"use server" biến hàm thành Server Action chạy trên server, nên có thể truy cập DB và secret an toàn. FormData được hỗ trợ trong Server Action.'
},
{
  id: 'step-frontend-011',
  lesson: 'lesson-frontend-004',
  heading: 'Gọi Server Action từ form',
  type: 'order',
  prompt: 'Sắp xếp thứ tự gửi form với Server Action.',
  lines: ['<form action={saveUser}>', 'Người dùng submit form', 'Server Action chạy trên server', 'Trang được revalidate và cập nhật'],
  explain: 'Form action trỏ trực tiếp Server Action; submit kích hoạt hàm server, sau đó UI revalidate để phản ánh dữ liệu mới.'
},
{
  id: 'step-frontend-012',
  lesson: 'lesson-frontend-004',
  heading: 'Xử lý lỗi có cấu trúc',
  type: 'tapline',
  prompt: 'try/catch trong Server Action sai. Chạm vào dòng gây lỗi.',
  code: 'try {\n  await db.user.create({ data });\n} catch (e) {\n  throw new Error("Lỗi");\n  return { ok: false };\n}',
  bad: [5],
  explain: 'Dòng throw làm hàm kết thúc ngay, nên return ở dòng 5 không bao giờ chạy (unreachable). Nên return object lỗi thay vì throw nếu muốn client xử lý.'
},
{
  id: 'step-frontend-013',
  lesson: 'lesson-frontend-005',
  heading: 'Lưu và gửi session/JWT',
  type: 'predict',
  prompt: 'Token lưu ở đâu an toàn nhất?',
  code: 'document.cookie = "token=" + jwt + "; HttpOnly; Secure; SameSite=Strict";',
  options: ['Cookie HttpOnly Secure SameSite', 'localStorage vì dễ đọc', 'sessionStorage vì tự xoá khi đóng tab', 'Biến global JavaScript'],
  answer: 0,
  explain: 'Cookie HttpOnly không bị JavaScript đọc nên chống XSS đánh cắp token; Secure chỉ gửi qua HTTPS; SameSite chống CSRF.'
},
{
  id: 'step-frontend-014',
  lesson: 'lesson-frontend-005',
  heading: 'Middleware chặn route',
  type: 'blank',
  prompt: 'Điền hàm kiểm tra token trong middleware Next.js.',
  code: 'export function middleware(req) {\n  const token = req.cookies.get("token");\n  if (!token) {\n    return ___(new URL("/login", req.url));\n  }\n}',
  blanks: [['NextResponse.redirect']],
  explain: 'Middleware chạy ở edge, kiểm tra cookie và redirect về trang login nếu chưa xác thực, bảo vệ route trước khi render.'
},
{
  id: 'step-frontend-015',
  lesson: 'lesson-frontend-005',
  heading: 'Authenticate vs authorize',
  type: 'order',
  prompt: 'Sắp xếp thứ tự đúng cho bảo vệ route.',
  lines: ['Xác thực danh tính (authenticate)', 'Kiểm tra quyền truy cập (authorize)', 'Cho phép hoặc từ chối request', 'Ghi log truy cập'],
  explain: 'Phải xác thực trước rồi mới authorize; sau đó quyết định cho phép và ghi log. Đảo thứ tự sẽ cho phép truy cập chưa xác thực.'
},
{
  id: 'step-frontend-016',
  lesson: 'lesson-frontend-006',
  heading: 'Biến môi trường theo môi trường',
  type: 'predict',
  prompt: 'Biến NEXT_PUBLIC_ trong Next.js. Đoán đúng.',
  code: 'console.log(process.env.NEXT_PUBLIC_API_URL);\nconsole.log(process.env.DB_PASSWORD);',
  options: ['Cả hai đều lộ ra trình duyệt', 'Cả hai đều an toàn', 'Chỉ NEXT_PUBLIC_API_URL lộ ra trình duyệt', 'Chỉ DB_PASSWORD lộ ra trình duyệt'],
  answer: 2,
  explain: 'Tiền tố NEXT_PUBLIC_ khiến biến được nhúng vào bundle client; biến không có tiền tố chỉ dùng trên server, không lộ ra trình duyệt.'
},
{
  id: 'step-frontend-017',
  lesson: 'lesson-frontend-006',
  heading: 'Kiểm thử trước khi lên production',
  type: 'tapline',
  prompt: 'Script test sai. Chạm vào dòng gây lỗi.',
  code: 'npm run build\nnpm run test\n# nếu test fail vẫn deploy\nvercel --prod',
  bad: [4],
  explain: 'Dòng 4 deploy production ngay cả khi test fail. Nên dừng pipeline khi test fail (set -e hoặc CI gate) để không đẩy code lỗi lên production.'
},
{
  id: 'step-frontend-018',
  lesson: 'lesson-frontend-006',
  heading: 'Preview vs production thực tế',
  type: 'blank',
  prompt: 'Điền lệnh deploy preview trên Vercel.',
  code: 'vercel ___',
  blanks: [['deploy']],
  explain: 'Chạy vercel deploy (không --prod) tạo preview deployment để kiểm tra trước khi promote lên production.'
},
{
  id: 'step-frontend-019',
  lesson: 'lesson-frontend-007',
  heading: 'Reactivity: track, trigger và xếp lịch cập nhật',
  type: 'order',
  prompt: 'Sắp xếp đúng chu trình reactivity khi một state reactive thay đổi.',
  lines: [
    'Effect render hoặc computed chạy và đọc thuộc tính reactive',
    'Proxy trap get ghi effect đang chạy vào dependency của thuộc tính đó',
    'Ghi qua trap set đánh dấu dependency là bẩn',
    'Vue gom các effect bẩn vào microtask và chạy lại mỗi effect một lần',
    'Render xong, code sau nextTick đọc được state mới'
  ],
  explain: 'Proxy là đối tượng bọc gốc để JavaScript chặn mọi truy cập thuộc tính; trap là hàm xử lý cho từng thao tác (get đọc, set ghi). Khi effect (component render, getter của computed, watchEffect) chạy, nó đọc các thuộc tính; trap get ghi nhận rằng effect này phụ thuộc vào key đó, tức là thêm effect vào danh sách dependency. Khi ghi qua trap set, Vue gọi trigger: đánh dấu các dependency bẩn và xếp effect vào scheduler. Scheduler gom cập nhật vào microtask (hàng đợi nhỏ chạy trước khi vẽ/trước code tiếp theo), nên 100 lần gán trong một sự kiện chỉ gây một lần render; nextTick là API chờ xong lần render DOM đó. Nếu giá trị là plain object không bọc reactive, hoặc destructure field nguyên thủy, không có get nào qua Proxy nên không track và không cập nhật. computed cũng là effect nhưng lazy: chỉ tính lại khi bị đọc sau khi bẩn. Nếu đảo thứ tự, ví dụ set trước khi get, dependency chưa được ghi nhận nên effect không biết phải chạy lại.'
},
{
  id: 'step-frontend-020',
  lesson: 'lesson-frontend-007',
  heading: 'ref và reactive: chọn cái nào',
  type: 'predict',
  prompt: 'Component này in ra gì và cập nhật thế nào khi count.value tăng?',
  code: "<script setup>\nimport { ref, reactive } from 'vue';\nconst count = ref(0);\nconst state = reactive({ count: 0 });\n</script>\n\n<template>\n  <p>{{ count }} {{ state.count }}</p>\n</template>",
  options: [
    'In 0 0; ref không dùng được trong template nên phải viết count.value',
    'In 0 0; Vue tự unwrap ref trong template nên count hiển thị giá trị của count.value, còn state.count đọc qua Proxy; khi count.value tăng cả hai cập nhật',
    'In 0 0; chỉ state.count cập nhật, count luôn là 0 vì ref bị bỏ qua',
    'Lỗi compile vì hai biến cùng tên count'
  ],
  answer: 1,
  explain: 'Trong template, Vue có cơ chế tự unwrap ref: biến count được thay bằng count.value khi render, nên không cần viết dấu chấm. Trong script thì vẫn phải dùng count.value. reactive bọc object bằng Proxy; mỗi đọc state.count đi qua trap get và được track, nên khi state.count đổi, component render lại. Option 0 sai vì template unwrapping là tính năng của Vue, không phải JavaScript thuần; option 2 sai vì ref cũng được unwrap; option 3 sai vì count là ref riêng còn state.count là property của object khác, không trùng tên binding. Cảnh báo: nếu viết const { count } = state thì field nguyên thủy bị sao thành bản thường và mất phản ứng; dùng toRefs(state) để giữ ref.'
},
{
  id: 'step-frontend-021',
  lesson: 'lesson-frontend-007',
  heading: 'v-model, props/emit và vòng đời component',
  type: 'blank',
  prompt: 'Điền hàm dọn dẹp timer khi component unmount.',
  code: 'let timer = null;\n\nonMounted(() => {\n  timer = setInterval(() => {\n    seconds.value = seconds.value + 1;\n  }, 1000);\n});\n\nonUnmounted(() => {\n  ___ (timer);\n});',
  blanks: [['clearInterval']],
  explain: 'setInterval trả một id (số trong trình duyệt, có thể là object ở Node) và gọi lại hàm mỗi 1000 ms; clearInterval(id) ngừng vòng lặp đó. onUnmounted chạy sau khi component bị gỡ khỏi DOM, nên chỗ này là chỗ đúng để huỷ timer, gỡ event listener, huỷ AbortController hoặc bỏ subscription. Nếu không dọn, mỗi lần vào/mở component thì thêm một timer; sau 20 lần điều hướng có 20 timer cùng tăng seconds và gọi side effect mỗi giây, tăng tải và có thể cập nhật component đã unmount. Vue lifecycle hook gắn với từng component/thẻ, không giống bean singleton của Spring (một context, khởi tạo/destroy một lần); nguyên tắc dọn dẹp vẫn giống @PreDestroy nhưng phạm vi là component. Dùng onBeforeUnmount nếu cần chạy trước khi DOM bị gỡ; với timer, onUnmounted là đủ.'
},
{
  id: 'step-frontend-022',
  lesson: 'lesson-frontend-007',
  heading: 'Lỗi kinh điển: nhiều component cùng giữ bản sao state',
  type: 'tapline',
  prompt: 'Hai component cùng tự gọi GET /api/cart. Chạm vào 2 dòng gây lỗi lệch state.',
  code: "const HeaderBadge = {\n  async setup() {\n    const res = await fetch('/api/cart');\n    return { count: (await res.json()).total };\n  }\n};\n\nconst CartPage = {\n  async setup() {\n    const res = await fetch('/api/cart');\n    return { items: (await res.json()).items };\n  }\n};",
  bad: [3, 10],
  explain: 'Dòng 3 và dòng 10 mỗi component fetch riêng một bản sao /api/cart. Khi người dùng xoá một sản phẩm ở CartPage, chỉ items của CartPage đổi; HeaderBadge vẫn giữ count cũ, nên badge hiển thị 4 trong khi giỏ còn 3. Ngoài lỗi giao diện, mỗi lần mở trang có 2 request thay vì 1, và với 2.000 lượt xem/ngày là 4.000 request so với 2.000 nếu dùng một store, tức thừa 2.000. Cách chữa: một Pinia store giữ items/total làm nguồn sự thật, action load/remove ghi store, component đọc qua storeToRefs và gọi action; hoặc composable dùng chung có cache, nhưng vẫn một nơi sở hữu dữ liệu. Nếu dữ liệu có thể đổi từ nhiều nơi, store phải có action refresh rõ ràng thay vì mỗi component tự fetch; key ổn định khi map danh sách cũng cần.'
},
{
  id: 'step-frontend-023',
  lesson: 'lesson-frontend-008',
  heading: '10.000 dòng tốn ở đâu',
  type: 'predict',
  prompt: 'Bảng 10.000 dòng, mỗi dòng 14 node DOM, mỗi dòng JSON khoảng 200 byte (khoảng 2 MB). Điều gì gây chi phí lớn nhất khi mount?',
  options: [
    'Chỉ chi phí mạng 2 MB JSON; DOM không quan trọng vì màn hình chỉ hiện khoảng 20 dòng',
    'Chỉ thời gian biên dịch JavaScript của trình duyệt',
    'Tạo khoảng 140.000 node DOM và chạy layout/paint cho toàn bảng, dù màn hình chỉ hiện khoảng 20 dòng',
    'Chỉ số lưới của màn hình quyết định số node cần tạo'
  ],
  answer: 2,
  explain: '10.000 dòng x 14 node = 140.000 node. Trình duyệt phải tạo các node này, gắn vào DOM, tính lại style/layout và paint/composite; chỉ vì 20 dòng nhìn thấy thì chi phí tạo/patch toàn bảng vẫn nằm trong mount, và mỗi lần lọc/sắp xếp Vue phải diff 10.000 vnode (thường 500-1.000 ms). Số liệu bài học: mount 1-3 giây trên laptop văn phòng, 4-6 lần chậm trên điện thoại. 2 MB JSON cũng là chi phí thật (mạng, parse, bộ nhớ) nhưng virtual scroll không giảm nó, nên muốn giảm phải phân trang server. Option 0 sai vì bỏ qua DOM dù chỉ 20 dòng hiển thị; option 1 quá hẹp vì biên dịch JS không phải nút thắt chính; option 3 sai vì số node phụ thuộc số dòng và node mỗi dòng, không phải độ phân giải màn hình.'
},
{
  id: 'step-frontend-024',
  lesson: 'lesson-frontend-008',
  heading: 'Phân trang, lọc và sắp xếp phía server',
  type: 'order',
  prompt: 'Sắp xếp đúng luồng xử lý một trang danh sách đơn hàng trên server.',
  lines: [
    'Gửi tham số page, size, sort và q lên server',
    'Lọc và sắp xếp trong database bằng index phù hợp với sort',
    'Với trang sâu, dùng keyset (created_at, id) thay vì OFFSET lớn',
    'Trả đúng 50 dòng kèm tổng số hoặc con trỏ trang kế tiếp',
    'Khi bộ lọc hoặc sort thay đổi, đặt lại page = 1 và giữ tham số trên URL'
  ],
  explain: 'Trước hết server phải nhận tham số phân trang/filter/sort; nếu client tự lọc 10.000 dòng thì vẫn phải tải hết và tính sai. Lọc/sắp xếp trong database nhờ index mới nhanh; index phải khớp cột lọc/sort, nếu không DB vẫn quét. OFFSET lớn (trang 500) phải quét và bỏ qua nhiều dòng nên chậm dần; keyset dùng WHERE (created_at, id) < (lastCreatedAt, lastId) ORDER BY created_at DESC, id DESC LIMIT 50, với id là tie-breaker để thứ tự ổn định khi có nhiều dòng cùng timestamp. Phản hồi nên gồm 50 dòng và tổng số hoặc con trỏ kế tiếp; đếm COUNT(*) trên bảng rất lớn có thể tốn, nên có hệ thống trả ước lượng hoặc has-more. Khi bộ lọc/sort đổi, kết quả trang cũ có thể rỗng hoặc lệch, nên reset page = 1; đưa tham số lên URL để F5 và share link giữ nguyên.'
},
{
  id: 'step-frontend-025',
  lesson: 'lesson-frontend-008',
  heading: 'Form lớn: chỗ dễ chậm và dễ sai',
  type: 'blank',
  prompt: 'Điền hàm tạo giá trị dẫn xuất có cache.',
  code: "const form = reactive({ password: '', confirm: '' });\nconst passwordMatches = ___(() => form.password === form.confirm);",
  blanks: [['computed']],
  explain: 'computed tạo một giá trị dẫn xuất có cache. Nó đọc các reactive bên trong getter, tự ghi nhớ dependency, và chỉ tính lại khi dependency đổi và có người đọc giá trị. Dùng cho kiểm tra chéo như mật khẩu khớp, tổng tiền, format ngày: không lưu một ref riêng, cũng không deep-watch cả form. Nếu dùng watch với deep: true trên object 60 trường, mỗi ký tự gõ sẽ duyệt toàn bộ form và chạy callback, tốn; computed lazy và chỉ tính khi đọc sau khi bẩn. Đừng gán state bên trong computed vì đó là side effect và có thể gây vòng lặp; nếu form là reactive thì form.password là reactive, nếu form là ref thì dùng form.value.password. computed có thể getter/setter nếu cần ghi, nhưng mặc định chỉ đọc.'
},
{
  id: 'step-frontend-026',
  lesson: 'lesson-frontend-008',
  heading: 'Ví dụ đời thực có số liệu',
  type: 'order',
  prompt: 'Sắp xếp đúng thứ tự sửa trang quản lý đơn hàng 12.000 dòng (mỗi dòng 14 node, khoảng 2,4 MB JSON).',
  lines: [
    'Chuyển lọc, sắp xếp và phân trang sang server, trả 50 dòng mỗi trang (khoảng 10 KB JSON)',
    'Cho chế độ cuộn liên tục dùng virtual scroll: dòng cao 36px, viewport 600px, overscan 5',
    'Bọc tìm kiếm bằng debounce 300ms, AbortController và số thứ tự request',
    'Đo lại mount, LCP/INP/CLS và số request so với baseline'
  ],
  explain: 'Bước một giảm lượng dữ liệu ở nguồn: server trả 50 dòng mỗi trang (khoảng 10 KB JSON) thay vì 12.000 dòng/2,4 MB, và lọc/sắp xếp nằm ở database. Bước hai xử lý chế độ cuộn liên tục bằng virtual scroll, chỉ render khoảng 27 dòng (khoảng 378 node) thay vì 168.000 node, nhưng virtual scroll không làm lọc/sắp xếp nhanh hơn nên phải đi kèm phân trang server. Bước ba giảm số request và chặn response cũ: debounce 300ms làm 8 ký tự chỉ còn 1 request, AbortController huỷ request trước, số thứ tự seq đảm bảo response cũ không ghi đè. Bước bốn đo lại mount, LCP/INP/CLS và số request so với baseline để biết có cải thiện thật; nếu chỉ sửa mà không đo thì không biết kết quả. Thứ tự này giảm dữ liệu trước, tối ưu render sau, cuối cùng xác nhận bằng đo.'
},
{
  id: 'step-frontend-027',
  lesson: 'lesson-frontend-009',
  heading: 'SSR vs CSR',
  type: 'predict',
  prompt: 'Trang sản phẩm công khai cần LCP nhanh và nội dung được crawler index. Chọn cách render hợp lý nhất.',
  options: [
    'CSR: trình duyệt nhận HTML trống rồi JavaScript vẽ; nội dung sẵn cho crawler và LCP nhanh nhất',
    'Không có khác biệt: SSR và CSR đều chỉ gửi JavaScript',
    'SSR không phù hợp trang cần tương tác mạnh như bảng điều khiển sau đăng nhập',
    'SSR: server vẽ HTML sản phẩm, gửi sẵn nội dung nên LCP nhanh và tốt cho SEO; sau đó JavaScript hydrate để bật sự kiện; trang cần tương tác mạnh sau đăng nhập có thể dùng CSR'
  ],
  answer: 3,
  explain: 'CSR là client-side rendering: trình duyệt nhận một lớp HTML mỏng, tải và chạy JavaScript, rồi mới vẽ nội dung; LCP phải chờ JavaScript chạy, và việc crawler có thực thi JS hay không không nên là cơ sở cho trang công khai. SSR là server-side rendering: server vẽ HTML sản phẩm hoàn chỉnh, gửi sẵn, nên LCP nhanh và nội dung có ngay cho crawler; sau đó JavaScript hydrate (gắn lại sự kiện vào DOM đã vẽ) để component hoạt động. Đánh đổi: mỗi request server phải render, server tải hơn; CSR phù hợp bảng điều khiển cần đăng nhập, SEO không quan trọng và chuyển trang sau khi tải là nhanh. Next.js App Router mặc định dùng Server Component (gần SSR), chỉ dùng Client Component khi cần hook/tương tác. Option 0 sai vì CSR chậm LCP và không đảm bảo index; option 1 sai vì hai cách khác nhau về ai vẽ; option 2 sai vì SSR vẫn dùng được cho trang tương tác, chỉ là cần hydrate và cân nhắc tải server.'
},
{
  id: 'step-frontend-028',
  lesson: 'lesson-frontend-009',
  heading: 'Do hieu nang bang Lighthouse va RUM',
  type: 'order',
  prompt: 'Sắp xếp đúng quy trình đo và cải thiện hiệu năng frontend.',
  lines: [
    'Chạy Lighthouse trên môi trường production-like, ghi LCP/INP/CLS và bundle',
    'Đặt budget theo chỉ số p75 (ví dụ LCP dưới 2,5 giây, INP dưới 200 ms, CLS dưới 0,1)',
    'Theo dõi RUM (field data) theo p75 trên thiết bị/mạng thật hằng tuần',
    'Ưu tiên TTFB/API, ảnh và bundle JS trước khi tối ưu chi tiết nhỏ',
    'Deploy lại, đo lại và so sánh với baseline để biết có cải thiện thật'
  ],
  explain: 'Lighthouse là công cụ đo lab: chạy trên một máy/mạng mô phỏng, hữu ích để đặt budget và bắt lỗi hồi quy nhưng không đại diện cho tất cả người dùng. RUM là real-user monitoring, thu thập field data từ người dùng thật; p75 là chỉ số mà 75% người dùng ở dưới ngưỡng đó, tốt hơn trung bình vì ít bị vài phiên chậm làm sai lệch. Budget theo p75 (LCP dưới 2,5 giây, INP dưới 200 ms, CLS dưới 0,1) giúp chặn tải phát sinh. Ưu tiên TTFB/API vì nó trực tiếp đẩy LCP lên, rồi ảnh và bundle JS; tối ưu chi tiết nhỏ trước khi xử lý những điểm này thường không đáng. Sau khi deploy, đo lại và so sánh với baseline; nếu không có baseline và dữ liệu RUM theo thời gian, không biết cải thiện thật hay chỉ một lần đo may mắn.'
},
{
  id: 'step-frontend-029',
  lesson: 'lesson-frontend-009',
  heading: 'Vi du thuc viet co so lieu',
  type: 'tapline',
  prompt: 'Code này vẫn lỗi khi người dùng lọc theo trạng thái. Chạm vào dòng sai.',
  code: "const res = await fetch('/api/orders?page=1&size=50&q=' + encodeURIComponent(q));\nconst page = await res.json();\nconst filtered = page.items.filter(o => o.status === filter.value);\nrows.value = filtered;",
  bad: [3],
  explain: 'Dòng 1 gửi page=1, size=50 và q lên server, dòng 2 parse JSON, dòng 4 gán kết quả. Dòng 3 lọc tiếp 50 dòng đã nhận theo filter.value phía client. Nếu đơn hợp lệ nằm ở trang 2,3,... thì không bao giờ xuất hiện, vì chỉ 50 dòng đầu được nhận; lọc phải là tham số server, ví dụ thêm status=..., và server trả đúng trang đã lọc kèm total hoặc has-more. Với vài trăm dòng đã có sẵn, lọc client có thể chấp nhận, nhưng với 12.000 dòng và phân trang thì sai về đúng dữ liệu. Ngoài ra vẫn cần debounce, AbortController và kiểm tra số thứ tự request để response cũ không ghi đè, như phần debounce của bài này.'
},
{
  id: 'step-frontend-030',
  lesson: 'lesson-frontend-010',
  heading: 'Fallback ngon ngu va plural',
  type: 'predict',
  prompt: 'Người dùng Việt Nam xem số sản phẩm. Gì là cách hiển thị đúng theo quy tắc plural?',
  options: [
    'Anh: 1 product vs 2 products; Việt: chỉ một dạng other, nên 0 sản phẩm, 1 sản phẩm, 2 sản phẩm đều dùng cùng mẫu',
    'Việt có 6 dạng như tiếng Ả Rập, chọn theo số lẻ hoặc chẵn',
    'Mọi ngôn ngữ dùng đúng hai dạng one và other',
    'Việt dùng 1 sản phẩm nhưng 2 sản phẩm phải là 2 sản phẩm này'
  ],
  answer: 0,
  explain: 'Quy tắc plural phụ thuộc locale, không phải quy tắc chung. Tiếng Anh có hai dạng: one cho 1, other cho còn lại. Tiếng Việt chỉ có một dạng other, nên 0, 1, 2 đều hiển thị cùng mẫu sản phẩm; không cần m/hai. Tiếng Ả Rập có six dạng (zero, one, two, few, many, other) và chọn theo số và loại số. Dùng Intl.PluralRules hoặc vue-i18n pluralization theo locale, đừng hard-code m/hai hay một mẫu duy nhất cho mọi ngôn ngữ. Ví dụ trong bài mot san pham | {count} san pham là cách tách hai dạng cho ngôn ngữ có hai dạng, không áp dụng cho Việt Nam.'
},
{
  id: 'step-frontend-031',
  lesson: 'lesson-frontend-010',
  heading: 'Vi du thuc viet co so lieu',
  type: 'blank',
  prompt: 'Điền locale để hiển thị tiền Việt Nam đúng chuẩn.',
  code: "const formatted = new Intl.NumberFormat('___', {\n  style: 'currency',\n  currency: 'VND'\n}).format(1234567.89);",
  blanks: [['vi-VN']],
  explain: 'Locale là mã nhận diện ngôn ngữ và vùng, dạng ngôn ngữ - vùng, ví dụ vi-VN là tiếng Việt ở Việt Nam, en-US là tiếng Anh ở Hoa Kỳ. Intl.NumberFormat dùng locale để chọn cách nhóm chữ số, dấu thập phân và cách hiển thị tiền tệ theo runtime; không truyền locale thì trình duyệt dùng ngôn ngữ mặc định của người dùng, có thể là en-US và ra dạng không đúng nhu cầu khách Việt. Trong ví dụ lỗi, tiền hiển thị kiểu USD/điểm câu; với vi-VN, grouping kiểu Việt Nam. Luôn truyền locale do người dùng chọn hoặc locale ứng dụng, và có fallback về en khi thiếu bản dịch; đừng hard-code một locale cho toàn bộ ứng dụng. Lưu ý ký tự tiền tệ (ký tự đồng hoặc chữ dong) có thể khác nhau theo runtime/browser, nên test trên đúng môi trường hiển thị.'
}
);
