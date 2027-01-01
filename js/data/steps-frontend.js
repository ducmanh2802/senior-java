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
}
);
