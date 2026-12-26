/* Bài học track "nextjs". Schema & markup: AGENTS.md mục 12. Bài tập dùng Java (JDK 17) chạy bằng test harness. */
(window.LESSONS = window.LESSONS || []).push(
{
  id: 'lesson-frontend-001',
  track: 'frontend',
  order: 1,
  title: 'TypeScript cho dev Java: kiểu dữ liệu, generic, null/an toàn và async/await',
  level: 'mid',
  minutes: 40,
  goals: [
    'Phân biệt type và interface, biết khi nào dùng cái nào',
    'Viết union type, generic, type guard và enum tương đương Java',
    'Hiểu null/undefined, strict mode và optional chaining so với Optional/NullPointerException',
    'Viết async/await trong TypeScript so với CompletableFuture trong Java',
  ],
  body: `### TypeScript là gì, nhìn bằng mắt dev Java
TypeScript là một superset của JavaScript: code JavaScript hợp lệ thường là code TypeScript hợp lệ, thêm vào đó là kiểm tra kiểu tĩnh khi phát triển. TypeScript không chạy trực tiếp trên trình duyệt hay Node; nó được biên dịch thành JavaScript thuần bằng trình dịch tsc trước khi chạy. Vì JavaScript là ngôn ngữ động (kiểu được xác định khi chạy), TypeScript giúp bạn bắt lỗi kiểu ngay khi viết code, giống như javac báo lỗi khi bạn gán String vào biến Integer.

Ví dụ: trong JavaScript bạn có thể viết let x = 10; x = "mười"; — gán số rồi gán chuỗi, không báo lỗi lúc viết, chỉ hỏng khi chạy. Trong TypeScript, khai báo let x: number = 10; thì gán x = "mười"; bị đánh dấu đỏ ngay trong editor, trước khi chạy.

Tại TypeScript lại quan trọng cho frontend? Vì Next.js rendering trên server và client, cùng chia sẻ TypeScript, nên lỗi kiểu ở client sẽ hiện ra ngay khi dev, không chờ người dùng nhấp vào giao diện mới biết.

### type vs interface: khác nhau ở đâu và dùng cái nào
Cả type và interface đều dùng để mô tả hình dạng của một object, nhưng có điểm khác biệt thực tế:

- type (type alias): đặt tên cho một kiểu, có thể là union (A hoặc B), intersection (A và B), kiểu nguyên thủy, tuple. Không thể mở rộng sau khi khai báo.
- interface: mô tả cấu trúc object, có thể extends interface khác và có thể khai báo trùng (merge) — nhiều interface cùng tên sẽ được ghép lại tự nhiên.

Quy tắc thực tế: dùng interface cho đối tượng có thể mở rộng (ví dụ model dữ liệu nhận từ API mà team khác bổ sung trường); dùng type khi cần union/intersection hoặc kiểu hàm.

~~~typescript
type Status = 'idle' | 'loading' | 'error';
type ApiResponse<T> = { data: T } | { error: string };
type UserWithMeta = User & { lastLogin: Date };
interface User { id: number; name: string; }
interface User { email: string; }
interface Admin extends User { role: string; }
~~~

So với Java: Java không có union type. Nếu Java cần một trong hai, bạn dùng interface chung + instanceof, hoặc sealed class (Java 17+). TypeScript union viết ngắn gọn hơn và kiểm tra khi biên dịch.

### Union, generic và type guard
Union type string | number có nghĩa là giá trị là string hoặc number. Generic Array<T>, Promise<T> tương đương List<T>, CompletableFuture<T> của Java.

TypeScript không biết giữ thứ kiểu của union khi bạn truy cập thuộc tính, nên cần type guard — cách thu hẹp kiểu (narrowing), giống instanceof trong Java:

~~~flow
title: Type guard thu hẹp union khi truy cập
dir: TB
val[Nhận value: string hoặc number] -> chk{typeof value là string?}
chk -> str[Trong nhánh này value là string]: có
chk -> num[Nhánh else value là number]: không
str -> up[Gọi value.toUpperCase()]
num -> fx[Gọi value.toFixed(2)]
~~~
Nhờ thu hẹp kiểu, TypeScript biết chắc mỗi nhánh đang giữ kiểu nào nên gọi đúng method, giống if bằng instanceof trong Java.

~~~typescript
function handle(value: string | number) {
    if (typeof value === 'string') {
        console.log(value.toUpperCase());
    } else {
        console.log(value.toFixed(2));
    }
}
~~~

Generic với ràng buộc:
~~~typescript
function first<T>(items: T[]): T | undefined {
    return items.length > 0 ? items[0] : undefined;
}
const n = first([1, 2, 3]);
~~~

Lỗi hay gặp: dùng any nhiều. any tắt kiểm tra kiểu, giống Object trong Java nhưng nguy hiểm hơn vì TypeScript không cảnh báo gì. Ưu tiên unknown khi chưa biết kiểu, rồi kiểm tra trước khi dùng.

### null và undefined: Optional, NPE và strict mode
Java có null (một tham chiếu không trỏ tới đối tượng) và gây NullPointerException khi bạn gọi method trên null. TypeScript có hai giá trị không có: null (không có giá trị, ý thức rõ) và undefined (khai báo nhưng chưa gán, hoặc thuộc tính không có trong object).

Mặc định TypeScript cho phép gán null vào bất kỳ kiểu nào (giống Java), nhưng nếu bật strict mode (strict: true trong tsconfig.json), biến kiểu string không nhận null. Để nhận null, phải khai báo rõ kiểu có thể null:

~~~typescript
let ten: string = null;
let ten2: string | null = null;
~~~

Để truy cập an toàn, dùng optional chaining ?. và nullish coalescing ??: 

~~~typescript
const email = user?.profile?.email;
const ten = tenDuocCap ?? 'Khách';
~~~

So với Java: user?.profile?.email gần như Optional.flatMap, nhưng ngắn gọn và không ném NPE. ?? khác ||: || thay thế khi giá trị falsy (rỗng, 0, false), còn ?? chỉ thay thế khi null/undefined. Vì vậy ten || 'Khách' sẽ thay thế cả chuỗi rỗng, còn ten ?? 'Khách' giữ chuỗi rỗng và chỉ thay thế khi null/undefined.

### async/await vs CompletableFuture
JavaScript chạy single-thread, vòng lặp sự kiện (event loop). Hành động không đồng bộ (gọi API, đọc file) dùng Promise — tương đồng nhất với CompletableFuture trong Java:

~~~typescript
const data = await fetch('/api/users').then(r => r.json());
~~~

async đánh dấu hàm trả về Promise; await dừng hàm ở dòng đó cho đến khi Promise hoàn thành, không chặn luồng.

~~~typescript
async function layDanhSachUser() {
    const res = await fetch('/api/users');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
}
~~~

Lỗi hay gặp: quên await thì bạn nhận đối tượng Promise chứ không phải dữ liệu; gọi nhiều await tuần tự khi chúng độc lập thì chậm (nên dùng Promise.all như CompletableFuture.allOf).

> Mẹo phỏng vấn: Khi hỏi TypeScript khác JavaScript ở điểm nào, trả lời: TypeScript thêm kiểu tĩnh, kiểm tra khi phát triển, biên dịch thành JavaScript; giúp refactor an toàn và bắt lỗi sớm, đặc biệt là đối với object nhận từ API. strict mode trong tsconfig.json là bắt buộc cho dự án thật.`,
  exercises: [
    {
      title: 'Container Result<T>: thành công hoặc lỗi, không ném ngoại lệ',
      prompt: `Viết lớp generic Result<T>> mô phỏng kiểu thành công mang giá trị hoặc thất bại mang thông báo lỗi, thường dùng trong TypeScript/Rust và giống khái niệm Optional/Java:

- Result(T value): tạo kết quả thành công mang value.
- Result(String error): tạo kết quả thất bại mang error.
- boolean isOk(): true nếu thành công.
- T getOrElse(T defaultValue): trả về value nếu thành công, ngược lại trả về defaultValue.
- <R> Result<R> map(Function<T, R> f): nếu thành công thì áp dụng f và đóng gói kết quả; nếu thất bại thì giữ nguyên lỗi (không gọi f).

Lớp này giúp code frontend xử lý lỗi hoặc dữ liệu mà không ném ngoại lệ, giống cách TypeScript ép bạn kiểm tra kiểu trước khi dùng.`,
      starter: `class Result<T> {
    private final T value;
    private final String error;
    private final boolean ok;

    Result(T value) {
        this.value = value;
        this.error = null;
        this.ok = true;
    }

    Result(String error) {
        this.value = null;
        this.error = error;
        this.ok = false;
    }

    boolean isOk() {
        throw new UnsupportedOperationException("TODO");
    }

    T getOrElse(T defaultValue) {
        throw new UnsupportedOperationException("TODO");
    }

    <R> Result<R> map(Function<T, R> f) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static <T> void eq(String name, T expected, T actual) {
        total++;
        if (java.util.Objects.equals(expected, actual)) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": mong đợi " + expected + ", nhận " + actual);
    }
    public static void main(String[] args) {
        Result<Integer> ok = new Result<>(5);
        Result<String> err = new Result<>("không kết nối được");
        eq("isOk true khi thành công", true, ok.isOk());
        eq("isOk false khi thất bại", false, err.isOk());
        eq("getOrElse lấy giá trị thành công", Integer.valueOf(5), ok.getOrElse(0));
        eq("getOrElse lấy mặc định khi lỗi", "mặc định", err.getOrElse("mặc định"));
        Result<Integer> mapped = ok.map(x -> x * 2);
        eq("map biến đổi giá trị thành công", Integer.valueOf(10), mapped.getOrElse(0));
        eq("map lỗi vẫn là lỗi", false, err.map(x -> x).isOk());
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class Result<T> {
    private final T value;
    private final String error;
    private final boolean ok;

    Result(T value) {
        this.value = value;
        this.error = null;
        this.ok = true;
    }

    Result(String error) {
        this.value = null;
        this.error = error;
        this.ok = false;
    }

    boolean isOk() {
        return ok;
    }

    T getOrElse(T defaultValue) {
        return ok ? value : defaultValue;
    }

    <R> Result<R> map(Function<T, R> f) {
        return ok ? new Result<>(f.apply(value)) : new Result<>(error);
    }
}`,
      hints: [
        'isOk chỉ trả về trường ok; getOrElse trả về value khi ok, ngược lại defaultValue.',
        'map: khi ok thì gọi f.apply(value) và gói vào Result mới; khi lỗi thì tạo Result(error) mới, không gọi f.',
      ],
      explain: `Ý chính: Result đóng gói cả hai kết quả vào một kiểu duy nhất, gọi bài phải kiểm tra isOk trước khi lấy giá trị — không bao giờ bị NullPointerException do quên kiểm tra. map chỉ biến đổi khi thành công, nên chuỗi các phép biến đổi sẽ dừng ngay tại lỗi đầu tiên, giống pipeline functional trong TypeScript/Java stream.

Lỗi hay gặp: quên kiểm tra isOk rồi gọi getOrElse hay getValue trực tiếp; hoặc gọi f bên trong map dù kết quả là lỗi (sẽ biến đổi giá trị null). Trong TypeScript thật, người ta thường dùng discriminated union và kiểm tra ok trước khi truy cập data.`,
    },
  ],
  check: [
    {
      q: 'Khai báo let x: string | number = 5; x = "abc"; trong TypeScript strict mode. Kết quả khi biên dịch?',
      options: ['Báo lỗi vì x không thể nhận cả string và number', 'Biên dịch thành công vì union cho phép cả hai kiểu', 'Báo lỗi vì không thể gán lại biến đã khai báo', 'Chạy được nhưng ném lỗi khi chạy'],
      answer: 1,
      explain: `Union type string | number cho phép gán cả string lẫn number, nên đoạn code trên hợp lệ và biên dịch thành công. Lỗi chỉ xảy ra nếu gán kiểu không nằm trong union (ví dụ boolean).`,
    },
    {
      q: 'Trong TypeScript strict mode, biến khai báo let ten: string; sau đó gán ten = null;. Điều gì xảy ra?',
      options: ['Biên dịch thành công', 'Báo lỗi vì null không gán vào kiểu string khi strict', 'Báo lỗi vì ten chưa khởi tạo', 'Chạy được nhưng ném NullPointerException'],
      answer: 1,
      explain: `Khi strict bật, kiểu string không bao gồm null. Để gán null phải khai báo let ten: string | null;. TypeScript bắt lỗi này khi biên dịch, không phải khi chạy, nên không có NullPointerException.`,
    },
    {
      q: 'Promise.all trong TypeScript tương đương như vậy trong Java?',
      options: ['CompletableFuture.anyOf', 'CompletableFuture.allOf', 'CompletableFuture.join', 'ExecutorService.invokeAll'],
      answer: 1,
      explain: `Promise.all(mangPromise) đợi cả promise hoàn thành (hoặc fail ngay khi một promise lỗi), tương ứng CompletableFuture.allOf. anyOf là một trong hai hoàn thành, join chờ một future, invokeAll là API khác của ExecutorService.`,
    },
  ],
  related: [],
  tags: ['TypeScript', 'type', 'interface', 'generic', 'strict', 'async/await', 'CompletableFuture'],
},
{
  id: 'lesson-frontend-002',
  track: 'frontend',
  order: 2,
  title: 'Next.js App Router: thư mục app/, layout, page, Server Component và Client Component',
  level: 'mid',
  minutes: 40,
  goals: [
    'Vẽ cấu trúc thư mục app/ và vai trò của layout, page, loading, error',
    'Phân biệt Server Component (mặc định) và Client Component',
    'Truyền dữ liệu từ server sang client qua props và biết giới hạn của props',
    'Mã hóa route động [id] và segment config',
  ],
  body: `### App Router là gì, so với Pages Router
Next.js có hai cách định tuyến: Pages Router (thư mục pages, cũ hơn) và App Router (thư mục app, mặc định từ Next.js 13+). App Router được xây trên React Server Components, cho phép render phần lớn giao diện trên server, gửi HTML đã render đến trình duyệt, rồi chỉ hidrat phần tương tác trên client.

So với dev Java: hãy hình dung Pages Router giống viết Servlet/JSP mà mỗi trang là một file độc lập; App Router giống controller + layout được cấu trúc theo thư mục, và phần lớn logic chạy ở server, còn client chỉ nhận HTML nhẹ.

Mỗi thư mục dưới app là một route segment. Ví dụ app/dashboard/settings/page.tsx xử lý URL /dashboard/settings.

### layout, page và các file đặc biệt
Trong một route segment, Next.js nhận các file có tên quy ước:

- page: giao diện của route này (bắt buộc để route được hiển thị).
- layout: khung bao quanh các page con, giữ trạng thái khi chuyển trang.
- loading: hiển thị skeleton/loading khi nội dung route đang tải (Suspense).
- error: lỗi biên/domain cho route và các route con (error boundary).
- not-found: trang 404 cho route này.
- template: giống layout nhưng mount lại (state bị reset) khi chuyển trang.

~~~text
app/
├── layout.tsx
├── page.tsx
├── dashboard/
│   ├── layout.tsx
│   ├── page.tsx
│   └── settings/
│       └── page.tsx
~~~

Layout được lồng nhau: khi vào /dashboard/settings, Next.js render layout gốc, layout dashboard, rồi page settings. Layout không bị mounts lại khi chuyển giữa các page con, nên state (ví dụ sidebar mở/đóng) được giữ.

~~~flow
title: Layout lồng nhau tới page settings
dir: TB
req((Request /dashboard/settings)) -> root[layout.tsx gốc]
root -> dash[layout.tsx dashboard]
dash -> page[page.tsx settings]
page -> inter{Cần tương tác người dùng?}
inter -> client[Client Component: hydrate]: có
inter -> static_html[HTML từ server, ít JS gửi client]: không
~~~
Layout cha không mount lại khi chuyển page con nên sidebar giữ trạng thái; chỉ phần cần tương tác mới dùng Client Component.

### Server Component vs Client Component
Mặc định, mọi file trong app là Server Component: render trên server, không gửi JavaScript_component đến trình duyệt, có thể trực tiếp truy cập database/filesystem. Khi cần tương tác (onClick, useState, useEffect), thêm 'use client' ở dòng đầu file — đó thành Client Component, render trên server lần đầu rồi hidrat trên client.

Quy tắc quan trọng: Client Component có thể import Server Component, nhưng ngược lại không được. Server Component không thể import module chỉ chạy trên client (ví dụ window, localStorage, hook dùng useState).

~~~tsx
// app/profile/page.tsx — Server Component (mặc định)
import { getUser } from '@/lib/users';

export default async function ProfilePage({ params }) {
    const user = await getUser(params.id);
    return <h1>{user.name}</h1>;
}

// app/profile/EditButton.tsx — Client Component
'use client';
import { useState } from 'react';

export default function EditButton() {
    const [editing, setEditing] = useState(false);
    return <button onClick={() => setEditing(!editing)}>{editing ? 'Lưu' : 'Sửa'}</button>;
}
~~~

Truyền dữ liệu server → client: pass qua props. Props chỉ nhận dữ liệu có thể serialize (JSON), không truyền function, class instance, hoặc đối tượng có method.

### Route động và segment config
Route động dùng tên thư mục trong ngoặc vuông: app/blog/[slug]/page.tsx. Next.js truyền params vào page:

~~~tsx
export default async function BlogPage({ params }) {
    const post = await getPost(params.slug);
    return <article>{post.content}</article>;
}
~~~

Segment config kiểm soát hành vi rendering (giống chỉ thị cache của HTTP):

- export const dynamic = 'force-dynamic': luôn render lại trên mỗi request (không cache), dùng cho trang cần dữ liệu mới nhất.
- export const revalidate = 60: cache HTML 60 giây, sau đó render lại (ISR).
- export const fetchCache = 'force-no-store': không cache kết quả fetch.

So với Java: dynamic route giống @GetMapping("/blog/{slug}") lấy @PathVariable slug; revalidate giống đặt @Cacheable với TTL 60 giây.

> Mẹo phỏng vấn: Khi hỏi Server Component vs Client Component chọn cái nào, trả lời: mặc định dùng Server Component (nhanh, ít JS gửi client, truy cập DB trực tiếp); chỉ dùng Client Component khi cần sự tương tác (form, button, animation). Không lạm dụng use client vì mỗi client component thêm gói JS gửi về trình duyệt.`,
  exercises: [
    {
      title: 'Trích xuất các segment động từ route (như Next.js [id])',
      prompt: `Viết lớp RouteParser trích xuất tên các segment động từ một đường dẫn route Next.js:

- List<String> dynamicSegments(String route): trả về danh sách tên segment động trong thứ tự xuất hiện. Segment động là phần đường dẫn bắt đầu bằng [ và kết thúc bằng ] (ví dụ [id] → tên id). Đường dẫn không có segment động trả về danh sách rỗng.

Ví dụ: /app/[slug]/page → ["slug"]; /app/blog/[year]/[month]/page → ["year", "month"]; /app/about/page → [].

Đây là tương đối khái niệm Next.js chuyển URL động thành params truyền vào page.`,
      starter: `import java.util.List;

class RouteParser {
    List<String> dynamicSegments(String route) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void eq(String name, List<String> expected, List<String> actual) {
        total++;
        if (java.util.Objects.equals(expected, actual)) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": mong đợi " + expected + ", nhận " + actual);
    }
    public static void main(String[] args) {
        RouteParser p = new RouteParser();
        eq("một segment động", List.of("slug"), p.dynamicSegments("/app/[slug]/page"));
        eq("hai segment động", List.of("year", "month"), p.dynamicSegments("/app/blog/[year]/[month]/page"));
        eq("không có segment động", List.of(), p.dynamicSegments("/app/about/page"));
        eq("segment động ở đầu", List.of("id"), p.dynamicSegments("/[id]/page"));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

class RouteParser {
    List<String> dynamicSegments(String route) {
        List<String> names = new ArrayList<>();
        int i = 0;
        while (i < route.length()) {
            int open = route.indexOf('[', i);
            if (open < 0) break;
            int close = route.indexOf(']', open + 1);
            if (close < 0) break;
            names.add(route.substring(open + 1, close));
            i = close + 1;
        }
        return names;
    }
}`,
      hints: [
        'Dùng indexOf tìm cặp [ ... ] lần lượt, cắt chuỗi giữa hai dấu ngoặc bằng substring.',
        'Trả về danh sách mới (ArrayList) theo thứ tự tìm thấy; route không khớp nào trả về danh sách rỗng.',
      ],
      explain: `Ý chính: Next.js dùng tên thư mục trong [] làm tham số dynamique (giống @PathVariable trong Spring). Bài tập viết regex để trích tên đó — trong Next.js thật, framework đã làm việc này và truyền vào params.

Lỗi hay gặp: viết regex khớp sai dấu ngoặc (quên thoát [ ]) hoặc trả về null thay vì danh sách rỗng khi không có segment động. Next.js thật cũng xử lý route động lồng nhau và catch-all segment.`,
    },
  ],
  check: [
    {
      q: 'File bắt buộc trong một route segment của App Router để route đó được hiển thị là gì?',
      options: ['layout.tsx', 'page.tsx', 'loading.tsx', 'error.tsx'],
      answer: 1,
      explain: `page.tsx là bắt buộc; nếu thiếu thì route không được tạo. layout, loading, error đều là tùy chọn.`,
    },
    {
      q: 'Directive use client đặt ở đâu và có tác dụng gì?',
      options: ['Bất kỳ dòng nào, biến component thành server-only', 'Dòng đầu file, đánh dấu component chạy và tương tác trên client', 'Trong tsconfig.json, tắt render server', 'Trong next.config.js, bật SSR cho toàn app'],
      answer: 1,
      explain: `'use client' phải nằm ở dòng đầu file (trước import). Nó đánh dấu file đó là Client Component: render trên server lần đầu rồi hidrat trên client, cho phép dùng useState, useEffect, onClick.`,
    },
    {
      q: 'Truyền dữ liệu từ Server Component sang Client Component qua props bị hạn chế gì?',
      options: ['Không giới hạn, truyền mọi thứ được', 'Chỉ truyền dữ liệu có thể serialize thành JSON, không truyền function hay class instance', 'Phải dùng Redux', 'Chỉ truyền được số và chuỗi'],
      answer: 1,
      explain: `Props server→client chỉ nhận dữ liệu serialize được (JSON). Function, class instance, hoặc đối tượng có method không thể truyền. Giống không thể gán Java bean có phương thức vào JSON.`,
    },
  ],
  related: [],
  tags: ['Next.js', 'App Router', 'Server Component', 'Client Component', 'layout', 'route động'],
},
{
  id: 'lesson-frontend-003',
  track: 'frontend',
  order: 3,
  title: 'Gọi API Spring Boot: fetch ở server, cache/revalidate, biến môi trường và CORS',
  level: 'senior',
  minutes: 45,
  goals: [
    'Gọi API Spring Boot từ Server Component bằng fetch và await trực tiếp',
    'Quản lý cache và revalidate dữ liệu (revalidatePath, revalidateTag, ISR)',
    'Phân biệt biến môi trường public (NEXT_PUBLIC_) và private (server only)',
    'Cấu hình CORS phía Spring để Next.js gọi được API',
  ],
  body: `### Gọi API từ Server Component bằng fetch
Trong App Router, Server Component có thể gọi fetch trực tiếp và await kết quả, không cần useEffect hay effet của client. Next.js mở rộng fetch API của web: các cuộc gọi fetch trong quá trình render được tự động memoize (deduplicate) — cùng URL được gọi nhiều lần trong một render chỉ thực hiện một request thực tế, còn lại dùng kết quả đã có.

Ví dụ gọi API Spring Boot từ Server Component:

~~~tsx
// app/orders/page.tsx — Server Component
export default async function OrdersPage() {
    const res = await fetch('https://api.example.com/orders', { cache: 'no-store' });
    if (!res.ok) throw new Error('Không load được đơn hàng');
    const orders = await res.json();
    return <ul>{orders.map(o => <li key={o.id}>{o.code}</li>)}</ul>;
}
~~~

So với Java: đây tương đương RestController gọi RestTemplate/WebClient lấy dữ liệu từ service khác, khác chỗ là Next.js thực hiện trong component render và tự gom những fetch trùng lặp.

### Cache và revalidate
Mặc định, fetch trong Server Component được Next.js cache theo URL (giống HTTP cache). Điều này hữu ích cho trang đọc nhiều (danh sách sản phẩm), nhưng gây dữ liệu cũ nếu dữ liệu sau khi thay đổi.

Cách kiểm soát:

1. cache: 'no-store' trên fetch: không cache, luôn lấy dữ liệu mới (dùng cho trang cần dữ liệu chính xác, ví dụ số dư ví).
2. revalidatePath('/orders'): xóa cache của đường dẫn, sau khi dữ liệu thay đổi (ví dụ sau khi tạo đơn xong) thì Next.js render lại trang đó ở request tới.
3. revalidateTag('orders'): gắn thẻ khi fetch có next.tags: ['orders'], sau đó xóa hết cache có thẻ đó bằng revalidateTag('orders').
4. export const revalidate = 60 ở cấp page: cache HTML 60 giây (ISR).

Ví dụ revalidate sau khi mutation (Server Action):

~~~tsx
'use server';
import { revalidatePath } from 'next/cache';

export async function createOrder(formData) {
    await fetch('https://api.example.com/orders', { method: 'POST', body: formData });
    revalidatePath('/orders');
}
~~~

Lỗi hay gặp: quên cache: 'no-store' trên trang hiển thị số dư/tài khoản → người dùng xem số dư cũ; hoặc gọi revalidatePath ở nhầm đường dẫn → cache không bị xóa.

### Biến môi trường: public và private
Next.js phân biệt biến môi trường theo tiền tố:

- NEXT_PUBLIC_*: được truy cập trên client (truyền vào bundle JavaScript). Dùng cho API URL hiện công khai, ID Stripe publishable.
- Không có tiền tố: chỉ dùng trên server (Server Component, Server Action, route handler). Không bao giờ gán vào biến môi trường public nếu là secret (API key, Stripe secret key, DB password), vì client sẽ đọc được.

~~~bash
API_BASE_URL=https://api.example.com
STRIPE_SECRET_KEY=sk_test_
~~~

Trong code server: process.env.API_BASE_URL. Trong client: process.env.NEXT_PUBLIC_API_URL (chỉ những biến có tiền tố NEXT_PUBLIC_).

### CORS phía Spring
Next.js (dev chạy cổng 3000) gọi Spring Boot (cổng 8080) → nguồn khác nhau, trình duyệt áp dụng CORS. Spring phải cho phép nguồn của Next.js:

~~~seq
title: CORS: trình duyệt hỏi quyền trước khi gọi
actors: Browser | Spring Boot
Browser -> Spring Boot: OPTIONS preflight khi có Authorization
Spring Boot --> Browser: Allow-Origin cổng 3000
Browser -> Spring Boot: GET /api/orders kèm credentials
Spring Boot --> Browser: 200 OK kèm JSON đơn hàng
~~~
Nếu preflight bị từ chối, trình duyệt không gửi request thật; với request đơn giản, request vẫn tới server nhưng trình duyệt chặn đọc kết quả khi Origin không được phép.

~~~java
registry.addMapping("/api/**")
    .allowedOrigins("http://localhost:3000", "https://club-payouts.vercel.app")
    .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
    .allowedHeaders("*")
    .allowCredentials(true);
~~~

Credential (cookie, authorization header) cần allowCredentials(true) và client gửi credentials: 'include' trong fetch. Trong production, hãy chỉ whitelist domain thật, không dùng * khi dùng credential.

> Mẹo phỏng vấn: Khi hỏi làm sao đảm bảo data mới nhất sau khi cập nhật, trả lời: dùng cache: 'no-store' cho dữ liệu quan trọng, kết hợp revalidatePath/revalidateTag sau mutation (Server Action), và đặt TTL hợp lý qua revalidate. Tránh cache dữ liệu nhạy cảm như số dư tài khoản.`,
  exercises: [
    {
      title: 'Cache bản mã với thời gian hết hạn (TTL) như ISR',
      prompt: `Viết lớp TtlCache<K, V> mô phỏng cơ chế cache có thời gian sống của Next.js ISR:

- void put(K key, V value, long ttlMillis): lưu giá trị, hết hạn sau ttlMillis mili giây.
- V get(K key): trả về giá trị nếu còn hạn, ngược lại trả về null (và bỏ qua entry hết hạn).
- boolean containsKey(K key): true nếu key có giá trị chưa hết hạn.

Sử dụng System.currentTimeMillis() để tính thời gian. Entry hết hạn không được trả về nhưng có thể vẫn nằm trong bản sao bên trong (không bắt buộc dọn sạch ngay).

Đây tương phản cách Next.js cache HTML trong revalidate giây rồi render lại.`,
      starter: `import java.util.Map;
import java.util.HashMap;

class TtlCache<K, V> {
    private final Map<K, V> values = new HashMap<>();
    private final Map<K, Long> expiry = new HashMap<>();

    void put(K key, V value, long ttlMillis) {
        throw new UnsupportedOperationException("TODO");
    }

    V get(K key) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean containsKey(K key) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void eq(String name, Object expected, Object actual) {
        total++;
        if (java.util.Objects.equals(expected, actual)) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": mong đợi " + expected + ", nhận " + actual);
    }
    public static void main(String[] args) throws InterruptedException {
        TtlCache<String, String> c = new TtlCache<>();
        c.put("a", "1", 200);
        eq("get sau khi put", "1", c.get("a"));
        eq("containsKey true", true, c.containsKey("a"));
        eq("key không tồn tại", null, c.get("b"));
        eq("containsKey sai", false, c.containsKey("b"));
        c.put("a", "2", 200);
        eq("put ghi đè", "2", c.get("a"));
        Thread.sleep(250);
        eq("get sau hết hạn", null, c.get("a"));
        eq("containsKey sau hết hạn", false, c.containsKey("a"));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.HashMap;
import java.util.Map;

class TtlCache<K, V> {
    private final Map<K, V> values = new HashMap<>();
    private final Map<K, Long> expiry = new HashMap<>();

    void put(K key, V value, long ttlMillis) {
        values.put(key, value);
        expiry.put(key, System.currentTimeMillis() + ttlMillis);
    }

    V get(K key) {
        Long exp = expiry.get(key);
        if (exp == null || System.currentTimeMillis() >= exp) return null;
        return values.get(key);
    }

    boolean containsKey(K key) {
        Long exp = expiry.get(key);
        return exp != null && System.currentTimeMillis() < exp;
    }
}`,
      hints: [
        'put: lưu giá trị vào values và thời gian hết hạn = now + ttlMillis vào expiry.',
        'get/containsKey: nếu không có entry hoặc now >= thời gian hết hạn thì coi như không có (trả null/false).',
      ],
      explain: `Ý chính: cache với TTL là ISR đơn giản — dữ liệu được lưu trong một khoảng thời gian, sau đó hết hạn và sẽ được tải lại. Next.js revalidate làm tương tự ở cấp HTML: cache trang trong N giây, sau đó render lại ở request tiếp theo.

Lỗi hay gặp: trả về giá trị sau khi hết hạn (quên so sánh now với expiry); hoặc dùng một biến expiry chung cho mọi key thay vì mỗi key một thời gian. Thực tế Next.js cũng có onDemandRevalidate để xóa cache ngay khi cần, giống việc xóa entry trong map này.`,
    },
  ],
  check: [
    {
      q: 'fetch trong Server Component mặc định được Next.js làm gì đối với cùng một URL gọi nhiều lần trong một lần render?',
      options: ['Gọi thực tế mỗi lần', 'Tự động deduplicate: gọi một lần, dùng lại kết quả', 'Báo lỗi fetch trùng lặp', 'Chỉ gọi lần đầu, lần sau trả null'],
      answer: 1,
      explain: `Next.js memoize các fetch cùng URL trong một render: chỉ thực hiện một request HTTP thực tế, các lần gọi khác dùng kết quả đã có. Đây là tính năng tích hợp, không cần code thêm.`,
    },
    {
      q: 'Biến môi trường nào trong Next.js được truy cập từ trình duyệt (client)?',
      options: ['Tất cả biến trong .env.local', 'Chỉ biến có tiền tố NEXT_PUBLIC_', 'Chỉ biến không có tiền tố', 'Không biến nào được truy cập từ client'],
      answer: 1,
      explain: `Chỉ các biến có tiền tố NEXT_PUBLIC_ được bundled vào client. Biến không tiền tố chỉ dùng server; gán secret vào NEXT_PUBLIC_ sẽ rò rỉ ra trình duyệt.`,
    },
    {
      q: 'Next.js (cổng 3000) gọi Spring Boot (cổng 8080) bị chặn bởi trình duyệt. Cách khắc phục đúng là gì?',
      options: ['Thêm use client vào component gọi API', 'Cấu hình CORS ở Spring cho phép nguồn http://localhost:3000', 'Đổi cổng Next.js thành 8080', 'Gọi API qua process.env trực tiếp từ client'],
      answer: 1,
      explain: `Nguồn khác cổng → trình duyệt áp dụng CORS. Phải cấu hình Spring allowedOrigins cho domain Next.js. use client không liên quan CORS, và process.env không đọc được từ client trừ khi NEXT_PUBLIC_.`,
    },
  ],
  related: [],
  tags: ['fetch', 'Server Component', 'cache', 'revalidate', 'bien moi truong', 'CORS', 'Spring Boot', 'ISR'],
},
{
  id: 'lesson-frontend-004',
  track: 'frontend',
  order: 4,
  title: 'Form và Server Actions: trang onboarding HLV gọi Stripe Account Link, xử lý lỗi và loading',
  level: 'senior',
  minutes: 45,
  goals: [
    'Viết Server Action (use server) gọi API tạo Stripe Account Link',
    'Xử lý form bằng action, trạng thái loading và thông báo lỗi',
    'Trả về lỗi có cấu trúc từ server và hiển thị ở client',
    'Giữ mã hoá bảo mật: không để Stripe secret key ra client',
  ],
  body: `### Server Action là gì
Server Action là hàm không đồng bộ đánh dấu 'use server', chạy trên server nhưng có thể gọi trực tiếp từ Client Component (giống gọi hàm, không cần viết API route riêng). Next.js tự gửi request đến server và trả kết quả về client. Server Action dùng cho form (form action={...}), nút bấm, và các tác vụ ghi dữ liệu.

Ví dụ Server Action tạo Stripe Account Link (đường dẫn onboarding HLV):

~~~tsx
// app/hlv/onboarding/action.ts — Server Action, chạy SERVER
'use server';
import { createAccountLink } from '@/lib/stripe';

export async function onboardHlv(formData) {
    const email = String(formData.get('email'));
    try {
        const link = await createAccountLink(email);
        return { ok: true, url: link.url };
    } catch (e) {
        return { ok: false, error: e instanceof Error ? e.message : 'Lỗi không xác định' };
    }
}
~~~

Lưu ý: Stripe secret key (STRIPE_SECRET_KEY) chỉ dùng trên server. Client không bao giờ biết nó. Server Action giữ secret trong server, client chỉ nhận về URL onboarding (hoặc lỗi).

### Gọi Server Action từ form
Client Component render form và gán action:

~~~tsx
// app/hlv/onboarding/page.tsx
'use client';
import { onboardHlv } from './action';
import { useState } from 'react';

export default function OnboardingPage() {
    const [status, setStatus] = useState('idle');
    const [message, setMessage] = useState('');

    const handleSubmit = async (formData) => {
        setStatus('pending');
        setMessage('');
        const result = await onboardHlv(formData);
        if (result.ok) { setStatus('done'); setMessage('Đang mở onboarding: ' + result.url); }
        else { setStatus('error'); setMessage(result.error); }
    };

    return (
        <form action={handleSubmit}>
            <input name="email" type="email" required />
            <button type="submit" disabled={status === 'pending'}>
                {status === 'pending' ? 'Đang xử lý…' : 'Bắt đầu onboarding'}
            </button>
            {status === 'error' && <p className="error">{message}</p>}
            {status === 'done' && <p className="ok">{message}</p>}
        </form>
    );
}
~~~

useState('pending'/'done'/'error') là trạng thái loading và kết quả. Khi submit, button bị disable để tránh nhấn nhiều lần (giống disable nút Thanh toán khi đang gọi API).

~~~flow
title: Form onboarding: loading, done hay error
dir: TB
form[Người dùng submit form email] -> pend[pending: disable nút submit]
pend -> act[Server Action validate email]
act -> valid{Email hợp lệ?}
valid -> stripe[Gọi Stripe bằng secret key]: có
valid -> err((error: hiện thông báo)): không
stripe -> okq{Stripe trả về link?}
okq -> done((done: mở onboarding)): có
okq -> err: không
~~~
Stripe secret key chỉ nằm trên server; client chỉ nhận URL onboarding khi thành công hoặc thông báo lỗi khi thất bại.

### Xử lý lỗi có cấu trúc
Server Action nên trả về object có cấu trúc thay vì ném lỗi thô, giúp client hiển thị thông báo thân phân:

~~~tsx
type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string; field?: string };
~~~

Ví dụ validate email trước khi gọi Stripe:

~~~tsx
'use server';
export async function onboardHlv(formData) {
    const email = String(formData.get('email') || '');
    if (!email.includes('@')) return { ok: false, error: 'Email không hợp lệ', field: 'email' };
    try {
        const link = await createAccountLink(email);
        return { ok: true, data: link.url };
    } catch (e) {
        return { ok: false, error: 'Stripe lỗi: ' + (e instanceof Error ? e.message : String(e)) };
    }
}
~~~

Lỗi hay gặp: ném lỗi thô từ Server Action khiến form không bắt được (Next.js hiển thị lỗi chung chung); hoặc để secret key trong biến môi trường public/NEXT_PUBLIC_ khiến client đọc được.

### Trạng thái loading và UX
Khi gọi Stripe có thể mất vài giây, nên luôn hiển thị loading và disable nút submit. Nếu muốn trải nghiệm mượt hơn, dùng useTransition hoặc useFormStatus (từ react-dom) để biết form đang pending mà không cần state thủ công. Đối với học viên Java, hãy hình dung trạng thái loading giống hiển thị spinner trong khi controller đang gọi service bên ngoài.

> Mẹo phỏng vấn: Khi hỏi tại sao Server Action phù hợp cho tạo Stripe Account Link, trả lời: Stripe secret key staying trên server, client chỉ nhận URL onboarding; form action gọi trực tiếp server action, xử lý lỗi và loading một cách tập trung, không cần viết API route riêng và không để secret rò rỉ ra client.`,
  exercises: [
    {
      title: 'Validator form trả về lỗi có cấu trúc',
      prompt: `Viết lớp FormValidator kiểm tra các trường form đơn giản:

- List<String> validate(Map<String, String> fields): trả về danh sách thông báo lỗi. Quy tắc:
  * trường email bắt buộc, không được rỗng và phải chứa ký hiệu @;
  * trường age nếu có thì phải là số nguyên >= 18;
  * các trường khác bị bỏ qua.

Trả về danh sách rỗng nếu hợp lệ. Mỗi lỗi là một chuỗi tiếng Việt mô tả trường và vấn đề. Đây tương đồng việc validate form phía server trước khi gọi Stripe.`,
      starter: `import java.util.List;
import java.util.Map;

class FormValidator {
    List<String> validate(Map<String, String> fields) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void eq(String name, List<String> expected, List<String> actual) {
        total++;
        if (java.util.Objects.equals(expected, actual)) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": mong đợi " + expected + ", nhận " + actual);
    }
    public static void main(String[] args) {
        FormValidator v = new FormValidator();
        eq("hợp lệ", List.of(), v.validate(Map.of("email", "hlv@club.vn", "age", "25")));
        eq("email thiếu", List.of("email bắt buộc"), v.validate(Map.of("age", "25")));
        eq("email sai định dạng", List.of("email không hợp lệ"), v.validate(Map.of("email", "hlvclub.vn", "age", "30")));
        eq("tuoi duoi 18", List.of("tuoi phai lon hon hoac bang 18"), v.validate(Map.of("email", "a@b.c", "age", "16")));
        eq("bo qua truong khac", List.of(), v.validate(Map.of("email", "a@b.c", "age", "20", "phone", "0909")));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.ArrayList;
import java.util.List;
import java.util.Map;

class FormValidator {
    List<String> validate(Map<String, String> fields) {
        List<String> errors = new ArrayList<>();
        String email = fields.get("email");
        if (email == null || email.isBlank()) {
            errors.add("email bắt buộc");
        } else if (!email.contains("@")) {
            errors.add("email không hợp lệ");
        }
        String ageStr = fields.get("age");
        if (ageStr != null && !ageStr.isBlank()) {
            try {
                int age = Integer.parseInt(ageStr.trim());
                if (age < 18) errors.add("tuoi phai lon hon hoac bang 18");
            } catch (NumberFormatException e) {
                errors.add("tuoi khong hop le");
            }
        }
        return errors;
    }
}`,
      hints: [
        'Dùng ArrayList thu các lỗi; kiểm tra email null/trống trước, mới kiểm tra có ký @.',
        'Tuoi: parse int, nếu lỗi số thì thêm lỗi tuoi khong hop le; chỉ kiểm tra khi trường age có giá trị.',
      ],
      explain: `Ý chính: validate trả về danh sách lỗi thay vì ném ngoại lệ đầu tiên, giúp client hiển thị tất cả vấn đề cùng lúc (giống hiển thị toàn bộ lỗi form trên giao diện). Kiểm tra bắt buộc rồi mới kiểm tra định dạng.

Lỗi hay gặp: ném lỗi ngay khi gặp trường đầu tiên sai (không thu đủ lỗi); hoặc quên kiểm tra null/trống trước khi gọi contains/parseInt gây NullPointerException/NumberFormatException. Trong Next.js thật, kết quả này được trả về từ Server Action và render trong thẻ p lỗi.`,
    },
  ],
  check: [
    {
      q: 'Server Action trong Next.js đánh dấu bằng gì và chạy ở đâu?',
      options: ['use client, chạy trên trình duyệt', 'use server, chạy trên server và gọi được từ client', 'Trong next.config.js, chạy cả hai', 'Không cần đánh dấu, tự chạy server'],
      answer: 1,
      explain: `'use server' ở đầu file đánh dấu hàm chạy trên server; client có thể gọi trực tiếp (qua form action hoặc import).`,
    },
    {
      q: 'Stripe secret key nên được đặt ở đâu khi dùng Next.js + Server Action?',
      options: ['Biến NEXT_PUBLIC_STRIPE_SECRET_KEY để client gọi Stripe trực tiếp', 'Biến môi trường chỉ dùng server (không NEXT_PUBLIC_), dùng trong Server Action', 'Viết thẳng vào component client', 'Lưu trong localStorage của trình duyệt'],
      answer: 1,
      explain: `Secret key chỉ dùng server, không tiền tố NEXT_PUBLIC_, và truy cập trong Server Action. Gán vào NEXT_PUBLIC_ sẽ rò rỉ secret ra trình duyệt — nghiêm cấm với code thanh toán.`,
    },
    {
      q: 'Khi gọi Stripe mất vài giây, UX tốt nhất cho form onboarding là gì?',
      options: ['Cho phép submit nhiều lần để nhanh', 'Hiển thị loading và disable nút submit cho đến khi xong', 'Bỏ qua loading, hiển thị kết quả ngay', 'Tự reload trang sau 1 giây'],
      answer: 1,
      explain: `Dùng trạng thái pending (useState/useTransition), hiển thị loading và disable nút submit để tránh nhấn trùng (giống không nhấn Thanh toán nhiều lần khi đang gọi API).`,
    },
  ],
  related: [],
  tags: ['Server Action', 'form', 'Stripe', 'Account Link', 'loading', 'xu ly loi', 'bien moi truong'],
},
{
  id: 'lesson-frontend-005',
  track: 'frontend',
  order: 5,
  title: 'Auth và bảo mật cơ bản: session/JWT từ API Spring, không lộ secret ra client, middleware chặn route',
  level: 'senior',
  minutes: 45,
  goals: [
    'Lưu session/JWT từ API Spring và gửi kèm mỗi request',
    'Không để secret/token nhạy cảm vào biến môi trường public hay client state',
    'Dùng Next.js middleware để bảo vệ route yêu cầu đăng nhập',
    'Phân biệt authenticate (xác thực) và authorize (phân quyền)',
  ],
  body: `### Lưu và gửi session/JWT
Sau khi đăng nhập thành công qua API Spring Boot, server trả về access token (JWT) hoặc session cookie. Next.js cần lưu token và gửi kèm mỗi lần gọi API protected.

Khi dùng cookie (HttpOnly), trình duyệt tự gửi cookie cùng request — Next.js chỉ cần forward cookie qua header Cookie khi gọi API từ Server Component/route handler. Cookie HttpOnly không đọc được bằng JavaScript, chặn tấn công XSS lấy token.

Khi dùng JWT trong localStorage (không khuyến khích cho token nhạy cảm), code client đọc localStorage và gán header Authorization: Bearer <token>. Rủi ro: JavaScript có thể đọc localStorage → dễ bị XSS trộm token.

Ví dụ gọi API protected từ Server Component (forward cookie):

~~~tsx
// app/protected/page.tsx
import { cookies } from 'next/headers';

export default async function ProtectedPage() {
    const cookieStore = cookies();
    const session = cookieStore.get('session')?.value;
    const res = await fetch('https://api.example.com/me', {
        headers: { Cookie: 'session=' + session },
        cache: 'no-store',
    });
    const user = await res.json();
    return <h1>Chào, {user.name}</h1>;
}
~~~

So với Java: tương đương controller Spring lấy HttpServletRequest, đọc header Cookie/Authorization, rồi gọi service cần người dùng đã đăng nhập.

### Không lộ secret ra client
Quy tắc vàng: bất cứ gì client có thể đọc được, kẻ tấn công cũng đọc được. Do đó:

- Không để Stripe secret key, JWT signing key, DB password vào biến môi trường public (NEXT_PUBLIC_*).
- Không lưu access token dài hạn trong localStorage nếu không cần; ưu tiên cookie HttpOnly + SameSite.
- Không gán secret vào props truyền từ Server Component sang Client Component (props có thể được xem qua devtool).

Ví dụ sai (không làm): secret rò rỉ ra client.

Đúng: secret chỉ dùng trong Server Component / Server Action / route handler, đọc từ process.env (không tiền tố), và không trả về client.

### Middleware chặn route
Next.js middleware (middleware.ts ở gốc hoặc trong src) chạy trước mỗi request, có thể rewrite, redirect, hoặc chặn. Dùng để bảo vệ route yêu cầu đăng nhập:

~~~flow
title: Middleware bảo vệ route
dir: TB
req((Request)) -> mw{Cần đăng nhập?}
mw -> sess{Có session?}: cần đăng nhập
sess -> next[NextResponse.next()]: có
sess -> redir[Redirect /login]: không
mw -> next: không cần
~~~
Middleware chỉ kiểm tra đăng nhập; phân quyền chi tiết nên làm ở server.

~~~tsx
// middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request) {
    const session = request.cookies.get('session')?.value;
    const isAuthPage = request.nextUrl.pathname.startsWith('/login');
    const isProtected = request.nextUrl.pathname.startsWith('/hlv') || request.nextUrl.pathname.startsWith('/don-hang');

    if (isProtected && !session) {
        return NextResponse.redirect(new URL('/login?next=' + request.nextUrl.pathname, request.url));
    }
    if (isAuthPage && session) {
        return NextResponse.redirect(new URL('/hlv', request.url));
    }
    return NextResponse.next();
}

export const config = {
    matcher: ['/hlv/:path*', '/don-hang/:path*', '/login'],
};
~~~

matcher chỉ áp middleware cho các route quy định, không làm chậm toàn bộ ứng dụng (ví dụ không áp cho _next/*, ảnh, public file).

### Authenticate vs authorize
- Authenticate (xác thực): ai là người dùng? (kiểm tra session/token hợp lệ) — middleware làm việc này.
- Authorize (phân quyền): người dùng được làm gì? (kiểm tra role HLV, admin…) — làm ở server khi truy cập dữ liệu, ví dụ Server Action kiểm tra user.role === 'hlv' trước khi tạo Stripe account.

Middleware chỉ nên xử lý authenticate (có đăng nhập hay chưa); authorize chi tiết nên nằm ở controller/service phía server (Spring) hoặc Server Action.

> Mẹo phỏng vấn: Khi hỏi bảo vệ route như vậy trong Next.js, trả lời: dùng middleware để redirect chưa đăng nhập khỏi route-protected (matcher đúng route), lưu token trong cookie HttpOnly, forward cookie khi gọi API Spring, và kiểm tra phân quyền ở server (Server Action/controller) chứ không chỉ dựa vào client.`,
  exercises: [
    {
      title: 'Trích xuất token từ header Authorization dạng Bearer',
      prompt: `Viết lớp AuthHelper trích xuất JWT từ header Authorization:

- String extractBearer(String authorization): nếu authorization bắt đầu bằng "Bearer " (có khoảng trắng) thì trả về chuỗi sau tiền tố (đã trim); ngược lại trả về null.

Đây tương đồng việc Spring Security lấy token từ header Authorization: Bearer <jwt> trước khi xác thực.`,
      starter: `class AuthHelper {
    String extractBearer(String authorization) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void eq(String name, String expected, String actual) {
        total++;
        if (java.util.Objects.equals(expected, actual)) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": mong đợi " + expected + ", nhận " + actual);
    }
    public static void main(String[] args) {
        AuthHelper h = new AuthHelper();
        eq("Bearer token", "abc.def.ghi", h.extractBearer("Bearer abc.def.ghi"));
        eq("khong co Bearer", null, h.extractBearer("abc.def.ghi"));
        eq("Basic auth", null, h.extractBearer("Basic dXNlcjpwYXNz"));
        eq("null", null, h.extractBearer(null));
        eq("Bearer bo token", "", h.extractBearer("Bearer "));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class AuthHelper {
    String extractBearer(String authorization) {
        if (authorization == null) return null;
        String prefix = "Bearer ";
        if (authorization.startsWith(prefix)) return authorization.substring(prefix.length()).trim();
        return null;
    }
}`,
      hints: [
        'Kiểm tra null trước; dùng startsWith("Bearer ") rồi substring bỏ tiền tố, trim khoảng trắng dư.',
        'Không bắt đầu bằng "Bearer " (bao gồm Basic) thì trả null.',
      ],
      explain: `Ý chính: header Authorization chuẩn là Bearer <token>. Trích xuất bằng cách cắt chuỗi sau tiền tố. Trả null khi thiếu header hoặc sai định dạng, gọi bài phải kiểm tra null trước khi dùng token (ngăn NullPointerException và sai logic xác thực).

Lỗi hay gặp: kiểm tra contains("Bearer") thay vì startsWith("Bearer ") (sai khi token nằm giữa câu); hoặc quên kiểm tra null rồi gọi startsWith ném NullPointerException. Trong Next.js thật, token này lấy từ cookie HttpOnly và gán vào header khi gọi API Spring.`,
    },
  ],
  check: [
    {
      q: 'Lưu JWT ở đâu là an toàn nhất để trình duyệt không đọc được qua JavaScript?',
      options: ['localStorage', 'sessionStorage', 'Cookie HttpOnly + SameSite', 'Biến môi trường NEXT_PUBLIC_ trên client'],
      answer: 2,
      explain: `Cookie HttpOnly không thể đọc bằng document.cookie/JavaScript, chặn XSS trộm token. localStorage/sessionStorage đọc được bằng JavaScript, và NEXT_PUBLIC_ gửi secret ra client — đều không an toàn cho token nhạy cảm.`,
    },
    {
      q: 'Next.js middleware dùng matcher để làm gì?',
      options: ['Chỉ áp middleware cho các route quy định, tránh làm chậm toàn bộ app', 'Biến tất cả route thành trang tĩnh', 'Tự động đăng nhập người dùng', 'Thay thế controller Spring'],
      answer: 0,
      explain: `matcher giới hạn middleware chỉ chạy đối với các route cần (ví dụ /hlv, /don-hang, /login), không áp cho _next/*, ảnh, file public → tránh làm chậm ứng dụng.`,
    },
    {
      q: 'Phân biệt authenticate và authorize: middleware nên làm cái nào?',
      options: ['Authorize: kiểm tra role HLV/admin', 'Authenticate: kiểm tra có phiên đăng nhập hợp lệ hay không', 'Cả hai đều làm ở middleware', 'Không làm gì cả'],
      answer: 1,
      explain: `Middleware nên chỉ authenticate (có đăng nhập hay chưa) và redirect. Authorize (cho phép làm gì, role gì) nên kiểm tra ở server (Server Action/controller Spring) khi truy cập dữ liệu, chứ không chỉ dựa vào client.`,
    },
  ],
  related: [],
  tags: ['auth', 'JWT', 'session', 'cookie', 'HttpOnly', 'middleware', 'authorize', 'Spring Boot'],
},
{
  id: 'lesson-frontend-006',
  track: 'frontend',
  order: 6,
  title: 'Deploy: Next.js lên Vercel, preview vs production, biến môi trường theo môi trường và kiểm thử trước production',
  level: 'mid',
  minutes: 40,
  goals: [
    'Triển khai Next.js trên Vercel và hiểu preview deployment vs production',
    'Quản lý biến môi trường riêng cho từng môi trường (dev/staging/production)',
    'Chạy kiểm thử (build, lint, test) trước khi promote sang production',
    'Kết nối Next.js (Vercel) với API Spring (Fly/Render) và kiểm tra CORS/domain thật',
  ],
  body: `### Deploy Next.js trên Vercel
Vercel là nền tảng triển khai frontend (static + serverless) phù hợp với Next.js. Kết nối repo GitHub, Vercel tự build và triển khai. Mỗi push lên nhánh tạo một preview deployment (URL tạm thời, ví dụ club-payouts-git-xyz.vercel.app), dùng để đánh thử trước khi gộp sang production.

Luật déploi: production chỉ cập nhật khi pull request được gộp vào nhánh production (thường là main). Preview cho phép kiểm thử thực tế trên môi trường gần production mà không ảnh hưởng người dùng thật.

~~~flow
title: Quy trình deploy an toàn
dir: TB
dev((Dev)) -> branch[Tạo nhánh/PR]
branch -> push[Push lên GitHub]
push -> preview[Vercel Preview deployment]
preview -> test[Kiểm thử trên preview]
test -> review[Review code]
review -> merge[Gộp vào main]
merge -> prod[Production deployment]
~~~
Chỉ promote sang production sau khi preview chạy ổn.

So với Java: preview giống triển khai lên staging để QA, production giống deploy lên môi trường thật sau khi test xong.

### Biến môi trường theo môi trường
Vercel cho phép thiết lập biến môi trường riêng cho từng môi trường (Development, Preview, Production). Ví dụ:

- Development: API_BASE_URL=http://localhost:8080 (API Spring chạy local)
- Preview: API_BASE_URL=https://api-staging.club-payouts.example.com
- Production: API_BASE_URL=https://api.club-payouts.example.com

Biến có tiền tố NEXT_PUBLIC_ có thể đọc được ở client; biến không tiền tố chỉ đọc được ở server (Server Component, route handler). Trong Vercel, không check-in file .env chứa secret thật vào Git; thêm biến qua giao diện Vercel hoặc CLI.

Lỗi hay gặp: dùng cùng API base URL cho staging và production → khi test staging lại ghi dữ liệu production thật; hoặc để NEXT_PUBLIC_API_BASE_URL chứa secret/staging URL khác production khiến preview và production gọi nhầm nhau.

### Kiểm thử trước khi lên production
Trước khi promote preview sang production, chạy:

1. npm run build: xác định Next.js build không lỗi (TypeScript kiểm tra kiểu, các file đặc biệt hợp lệ).
2. npm run lint (nếu có ESLint): phát hiện code không an toàn, biến chưa dùng.
3. Chạy test (Jest/Vitest) và test build_output trên preview thật (nhấn các nút, submit form onboarding, gọi Stripe test mode).
4. Kiểm tra biến môi trường production đã đủ và đúng (không thiếu API_BASE_URL, không để secret vào NEXT_PUBLIC_).

Với dự án club-payouts (Spring + Next.js): build Next.js lên Vercel, deploy API Spring lên Fly.io/Render, rồi cấu hình CORS ở Spring cho domain production thật (https://club-payouts.vercel.app), không để * khi dùng credential.

### Preview vs production thực tế
Khi nhận ticket trial (ví dụ refund + reverse transfer, khoảng 20 giờ, hoàn thành trước thứ Sáu):

1. Tạo nhánh từ PR, viết code, chạy test và build.
2. Push → Vercel tạo preview deployment.
3. Kiểm thử trên preview thật: ticket Stripe Connect test mode, webhook, ghi chú PR (Agent wrote / I reviewed / I rewrote).
4. Review code cùng agent/team, sửa lỗi.
5. Gộp nhánh → Vercel cập nhật production.
6. Gửi tóm tắt bằng chữ (gì đã làm, gì đã test, coi như xong).

> Mẹo phỏng vấn: Khi hỏi quy trình déploi an toàn cho code thanh toán, trả lời: không deploy trực tiếp lên production; dùng preview để kiểm thử thật trên staging, run build + lint + test, review mọi diff, chỉ promote sang production sau khi preview chạy ổn và CORS/domain production đã đúng.`,
  exercises: [
    {
      title: 'Resolver config theo mức ưu tiên: biến môi trường > thuộc tính hệ thống > giá trị mặc định',
      prompt: `Viết lớp ConfigResolver lấy giá trị cấu hình theo mức ưu tiên (như Vercel environment variables):

- String get(String key, String defaultValue): trả về giá trị từ env nếu key có; nếu không thì từ systemProps nếu key có; nếu không thì trả về defaultValue.
- String required(String key): lấy giá trị theo cùng thứ tự, nếu không có thì ném IllegalStateException với thông báo Thieu cau hinh bat buoc: <key>.

env và systemProps là Map<String,String> truyền vào constructor. Đây tương tự cách ứng dụng đọc biến môi trường Vercel/System property rồi fallback về default.`,
      starter: `import java.util.Map;

class ConfigResolver {
    private final Map<String, String> env;
    private final Map<String, String> systemProps;

    ConfigResolver(Map<String, String> env, Map<String, String> systemProps) {
        this.env = env;
        this.systemProps = systemProps;
    }

    String get(String key, String defaultValue) {
        throw new UnsupportedOperationException("TODO");
    }

    String required(String key) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void eq(String name, String expected, String actual) {
        total++;
        if (java.util.Objects.equals(expected, actual)) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": mong đợi " + expected + ", nhận " + actual);
    }
    public static void main(String[] args) {
        Map<String, String> env = new java.util.HashMap<>();
        env.put("API_BASE", "https://api.prod.com");
        Map<String, String> sys = new java.util.HashMap<>();
        sys.put("API_BASE", "https://api.sys.com");
        ConfigResolver c = new ConfigResolver(env, sys);
        eq("env uu tien cao nhat", "https://api.prod.com", c.get("API_BASE", "mac-dinh"));
        eq("systemProps fallback", "https://api.sys.com", c.get("SYS_ONLY", "https://api.sys.com"));
        eq("default khi het hai", "mac-dinh", c.get("MISSING", "mac-dinh"));
        try { c.required("KHONG_CO"); eq("required nho ngoai le", null, "duoc"); }
        catch (IllegalStateException e) { eq("required nho ngoai le dung thong bao", "Thieu cau hinh bat buoc: KHONG_CO", e.getMessage()); }
        eq("required lay duoc", "https://api.prod.com", c.required("API_BASE"));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.Map;

class ConfigResolver {
    private final Map<String, String> env;
    private final Map<String, String> systemProps;

    ConfigResolver(Map<String, String> env, Map<String, String> systemProps) {
        this.env = env;
        this.systemProps = systemProps;
    }

    String get(String key, String defaultValue) {
        if (env.containsKey(key)) return env.get(key);
        if (systemProps.containsKey(key)) return systemProps.get(key);
        return defaultValue;
    }

    String required(String key) {
        String value = get(key, null);
        if (value == null) throw new IllegalStateException("Thieu cau hinh bat buoc: " + key);
        return value;
    }
}`,
      hints: [
        'get: kiểm tra env trước, rồi systemProps, rồi trả defaultValue.',
        'required: gọi get(key, null); nếu null thì ném IllegalStateException có thông báo chi tiết.',
      ],
      explain: `Ý chính: cấu hình theo lớp ưu tiên là mô hình thực tế của déploi (biến môi trường triển khai ghi đè thuộc tính hệ thống, rồi mặc định). required dùng cho các biến bắt buộc (API base URL, secret) — nếu thiếu, ứng dụng lỡ ngay lúc khởi động thay vì lỗi lamble khi chạy.

Lỗi hay gặp: trả defaultValue trước khi kiểm tra env/systemProps (luôn lấy default); hoặc required trả null thay vì ném ngoại lệ. Trong Vercel thật, biến môi trường production là nguồn chính, và thiếu biến bắt buộc sẽ khiến build hoặc runtime thất bại rõ ràng.`,
    },
  ],
  check: [
    {
      q: 'Preview deployment trên Vercel dùng làm gì trong quy trình phát triển Next.js?',
      options: ['Là production cuối cùng, không thể thay đổi', 'URL tạm thời để kiểm thử trước khi gộp sang production', 'Chỉ dùng cho build local', 'Tự động xóa sau 1 giờ'],
      answer: 1,
      explain: `Preview là URL tạm thời tạo từ mỗi push/PR, dùng kiểm thử thực tế gần production trước khi promote (gộp) sang production.`,
    },
    {
      q: 'Biến môi trường nào trong Next.js/Vercel có thể đọc được từ trình duyệt (client)?',
      options: ['Tất cả biến', 'Chỉ biến có tiền tố NEXT_PUBLIC_', 'Chỉ biến không có tiền tố', 'Không biến nào'],
      answer: 1,
      explain: `Chỉ biến tiền tố NEXT_PUBLIC_ được bundled vào client. Biến không tiền tố chỉ đọc được server; gán secret vào NEXT_PUBLIC_ rò rỉ ra trình duyệt.`,
    },
    {
      q: 'Trước khi promote preview sang production, hành động bắt buộc là gì?',
      options: ['Chỉ push code lên nhánh production', 'Chạy build (kiểm tra TypeScript) và kiểm thử trên preview thật', 'Xóa mọi biến môi trường', 'Deploy API Spring trước Next.js'],
      answer: 1,
      explain: `Bắt buộc chạy npm run build (kiểm tra kiểu/build lỗi) và kiểm thử thực tế trên preview (form, Stripe test mode, webhook) trước khi promote sang production.`,
    },
  ],
  related: [],
  tags: ['deploy', 'Vercel', 'preview', 'production', 'bien moi truong', 'build', 'CORS', 'Spring'],
},
{
  id: 'lesson-frontend-007',
  track: 'frontend',
  order: 7,
  title: 'Vue 3 reactivity và Pinia cho app lớn: ref/reactive, computed/watch, v-model, lifecycle và nơi đặt state',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giải thích được cơ chế track/trigger qua Proxy và vì sao destructure hoặc gán lại biến làm mất reactivity',
    'Phân biệt {{ref}} với {{reactive}}, {{computed}} với {{watch}}/{{watchEffect}} và biết khi nào dùng cái nào',
    'Dùng đúng {{v-model}}, props/emit và dọn dẹp trong {{onUnmounted}} khi component unmount',
    'Chọn đúng nơi đặt state (local, props/emit, provide/inject, Pinia) và tránh lỗi nhiều component cùng giữ bản sao state',
  ],
  body: `### Reactivity: track, trigger và xếp lịch cập nhật
Trong Vue, giao diện chỉ nên là hàm của state: state đổi thì component phải render lại đúng phần phụ thuộc. Hệ thống reactivity của Vue 3 làm ba việc:

1. **Track**: khi một effect đang chạy (render component, {{computed}}, {{watchEffect}} hay getter của {{watch}}) đọc một thuộc tính reactive, Vue ghi lại rằng effect này phụ thuộc vào thuộc tính đó.
2. **Trigger**: khi thuộc tính đó được ghi giá trị mới, Vue tìm các effect đã đăng ký và đánh dấu chúng cần chạy lại.
3. **Schedule**: effect của component được gom vào hàng đợi và chạy ở microtask ({{nextTick}}), nhờ vậy 100 lần gán liên tiếp trong một sự kiện chỉ gây một lần render.

Cơ chế bên dưới là **Proxy**. Một object được bọc bằng {{reactive}} sẽ đi qua trap {{get}} mỗi lần đọc thuộc tính và trap {{set}} mỗi lần ghi. Với {{ref(0)}}, Vue tạo một object nhỏ có getter/setter trên thuộc tính {{value}}: getter gọi track, setter gọi trigger; nếu giá trị là object thì bên trong nó dùng {{reactive}} để bọc sâu. Với dev Java, hãy hình dung đây là observer pattern tự động: không cần tự gọi {{addPropertyChangeListener}}, không cần phát sự kiện thủ công, mà quan hệ phụ thuộc được phát hiện lại **từ đầu mỗi lần effect chạy**. Nhờ vậy một effect có nhánh điều kiện sẽ bỏ phụ thuộc cũ khi nhánh đổi — chi tiết quan trọng mà nhiều bạn trả lời thiếu khi phỏng vấn.

~~~flow
title: Reactivity: track khi đọc, trigger khi ghi
dir: TB
render[Effect render component] -> get[Proxy get trap]
get -> track[track: gắn effect vào dep]
set[Ghi qua Proxy set trap] -> trigger[trigger: đánh dấu dep bẩn]
trigger -> sched[Gom vào microtask]
sched -> render
~~~

### ref và reactive: chọn cái nào
| Tiêu chí | ref | reactive |
|---|---|---|
| Giá trị nguyên thủy (số, chuỗi, boolean) | Dùng được, đọc/ghi qua {{.value}} | Không dùng được (dev cảnh báo, trả lại giá trị thường) |
| Object, mảng, Map, Set | Dùng được; bên trong bọc sâu bằng {{reactive}} | Dùng được, trả về Proxy |
| Trong script | Viết {{count.value}} | Viết trực tiếp {{state.count}} |
| Trong template | Tự unwrap, viết {{count}} | Viết {{state.count}} |
| Gán lại toàn bộ giá trị | {{count.value = newObj}} vẫn phản ứng | {{state = reactive(newObj)}} làm nơi khác mất kết nối với object cũ |
| Destructure | Giữ nguyên ref là còn phản ứng | Destructure thường làm mất phản ứng của field nguyên thủy |

Quy tắc thực dụng: dùng {{ref}} cho giá trị nguyên thủy và cho object mà bạn cần thay cả cục; dùng {{reactive}} cho object có nhiều field liên quan cập nhật cùng nhau (form, bộ lọc). Không cần phân vân quá nhiều: {{ref}} luôn hoạt động và là mặc định an toàn; {{reactive}} tiện hơn khi viết {{form.name}} thay vì {{form.name.value}}.

~~~ts
const count = ref(0);                         // dùng cho số, chuỗi, boolean
const form = reactive({ name: '', age: 0 });  // object nhiều field liên quan
count.value++;                                // trong script phải có .value
form.name = 'An';                             // reactive truy cập trực tiếp
~~~

### Mất reactivity: ba cái bẫy kinh điển
**1. Destructure hoặc spread object reactive.** Khi viết {{const count = state.count}} hoặc destructure {{reactive}}, field nguyên thủy được sao thành biến thường, mất liên kết với Proxy. Field object thì lấy ra một tham chiếu tới Proxy cũ: đổi field bên trong vẫn phản ứng, nhưng khi state thay cả object đó thì biến destructure vẫn trỏ bản cũ. Cách đúng là {{toRefs(state)}} hoặc {{toRef(state, 'count')}} để giữ liên kết dưới dạng ref; spread {{...state}} cũng tạo object thường chứa bản sao giá trị hiện tại.

~~~ts
const state = reactive({ count: 0, user: { name: 'An' } });
const { count } = state;                         // count là bản sao 0, không cập nhật
state.count++;                                   // count vẫn là 0
const { count: countRef, user } = toRefs(state); // ref giữ liên kết với state
~~~

**2. Gán lại biến reactive.** {{let state = reactive(...)}} rồi {{state = reactive(...)}} chỉ đổi biến local sang object mới; template hoặc component con đang giữ object cũ vẫn đọc dữ liệu cũ, còn state mới thì không ai biết. Hãy mutate từng field của object hiện có, hoặc dùng {{ref}} chứa object và gán {{state.value = newObj}} để mọi nơi đang theo dõi ref nhận object mới.

**3. Mỗi component giữ một bản sao.** Copy state vào {{ref}} riêng, truyền primitive xuống con rồi con tự lưu lại, hoặc tự gọi API ở nhiều component dẫn tới nhiều bản sao lệch nhau. Quy tắc: một nguồn sự thật cho một entity, component chỉ nhận props hoặc đọc store; con muốn sửa thì phát emit để cha/store cập nhật.

### computed, watch và watchEffect
**{{computed}}** tạo giá trị dẫn xuất có cache. Nó tự gom phụ thuộc mà getter đọc, đánh dấu bẩn khi phụ thuộc đổi nhưng chỉ tính lại khi có người đọc lại — lười (lazy) và có cache. Vì vậy lọc danh sách, tính tổng tiền, format ngày tháng nên dùng {{computed}}; bên trong nó không được gây side effect hay gán state (dễ lặp vô hạn và khó debug). Mặc định {{computed}} chỉ đọc; muốn ghi phải truyền getter/setter.

**{{watch(source, callback)}}** theo dõi một nguồn tường minh (ref, getter, mảng nguồn) và chạy callback khi nguồn đổi, nhận giá trị mới và cũ. Nó **lười**: không chạy lần đầu trừ khi đặt {{immediate: true}}; với object lồng trong ref hoặc getter cần {{deep: true}} mới thấy thay đổi bên trong (watch trực tiếp reactive object thì mặc định đã deep). Dùng cho side effect: gọi API, ghi localStorage, điều hướng, đồng bộ URL. {{watchEffect}} chạy ngay, tự gom mọi thứ nó đọc một cách đồng bộ trong lần chạy; đọc sau một {{await}} sẽ không được theo dõi, nên đừng lạm dụng nó cho logic bất đồng bộ.

~~~ts
const total = computed(() => items.value.reduce((s, it) => s + it.price * it.qty, 0));
watch(filters, loadPage, { deep: true, immediate: true });
const stop = watch(query, async (q, _old, onCleanup) => {
  const ctrl = new AbortController();
  onCleanup(() => ctrl.abort());   // chạy trước lần chạy kế tiếp và khi component unmount
  const res = await fetch('/api/search?q=' + encodeURIComponent(q), { signal: ctrl.signal });
  results.value = (await res.json()).items;
});
~~~

### v-model, props/emit và vòng đời component
{{v-model}} là cú pháp đường tắt cho dữ liệu hai chiều có kiểm soát: trên input nó tương đương bind {{:value}} và nghe {{@input}}; trên component con nó tương đương prop {{modelValue}} và event {{update:modelValue}}. Con không sửa prop trực tiếp mà phát sự kiện để cha cập nhật; từ Vue 3.4 trong khối script setup có thể dùng {{defineModel()}} để khai báo nhanh, và nhiều v-model đặt tên được bằng {{v-model:title}}. Mảng/object trong form nên có key ổn định cho từng dòng để xoá dòng giữa không làm dữ liệu nhảy sang dòng khác.

Vòng đời trong script setup thường gặp:

- {{onMounted}}: DOM đã được tạo, dùng để gọi API lần đầu, đo kích thước phần tử, gắn sự kiện window hoặc bật polling.
- {{onUpdated}}: chạy sau mỗi lần component render lại; không dùng để gán state (gây vòng lặp), hãy dùng {{watch}}.
- {{onBeforeUnmount}} / {{onUnmounted}}: dọn dẹp interval, {{removeEventListener}}, huỷ request bằng {{AbortController}}, ngắt subscription. Component mount/unmount nhiều lần khi điều hướng, khác hẳn bean singleton của Spring với {{@PostConstruct}}/{{@PreDestroy}} chạy một lần.
- Khi SSR, {{onMounted}} và {{onUnmounted}} không chạy trên server; code truy cập {{window}}/{{document}} phải đặt trong {{onMounted}} hoặc kiểm tra môi trường.

Lỗi production: một component đặt {{setInterval}} 5 giây để refresh mà quên {{clearInterval}} trong {{onUnmounted}}. Mỗi lần người dùng chuyển trang, một timer mới ra đời; sau 20 lần điều hướng có 20 timer cùng gọi API mỗi 5 giây, tăng gấp 20 lần tải server cho tới khi tải lại trang. Huỷ interval và request trong {{onUnmounted}} là bắt buộc.

### Đặt state ở đâu và khi nào dùng Pinia
| Loại state | Nơi nên đặt |
|---|---|
| UI cục bộ: mở/đóng modal, tab đang chọn, chữ đang gõ | {{ref}}/{{reactive}} ngay trong component |
| Quan hệ cha-con một cấp (ví dụ một dòng form) | Cha giữ state, con nhận props và phát emit/update:modelValue |
| Cần cho cả nhánh cây, ít thay đổi (theme, locale) | {{provide}}/{{inject}} |
| Dùng chung nhiều màn hình, cache dữ liệu server, giỏ hàng, phiên đăng nhập | Pinia store |
| Bộ lọc, trang, sort muốn F5 hoặc share link giữ nguyên | URL query params |

Pinia store là một singleton reactive, cài một lần bằng {{app.use(pinia)}} và dùng được ở mọi component mà không cần khai báo provider. Store có state (ref), getters (computed) và actions (hàm, có thể async — nơi nên ghi state để dễ audit).

~~~ts
export const useCartStore = defineStore('cart', () => {
  const items = ref([]);
  const count = computed(() => items.value.reduce((n, it) => n + it.qty, 0));
  async function load() { items.value = (await fetch('/api/cart').then(r => r.json())).items; }
  function remove(id) { items.value = items.value.filter(it => it.id !== id); }
  return { items, count, load, remove };
});

// trong component
const cart = useCartStore();
const { items, count } = storeToRefs(cart);  // state/getter giữ phản ứng
const { load, remove } = cart;               // action destructure bình thường
~~~

Trong SSR, mỗi request phải có một Pinia instance mới ({{createPinia()}} trong request handler) để state của người dùng này không rò sang người dùng khác. Khi đăng xuất, gọi action reset store (hoặc {{$reset}} với options store) để không còn dữ liệu của phiên cũ. Không nên dùng Pinia cho mọi thứ: state UI ngắn hạn để trong component, bộ lọc/trang để trên URL, còn store chỉ giữ state thực sự dùng chung hoặc cache server.

### Lỗi kinh điển: nhiều component cùng giữ bản sao state
Tình huống thực tế: trang bán hàng có header hiển thị badge số lượng, trang giỏ hàng và trang thanh toán cùng cần dữ liệu giỏ. Mỗi component tự gọi {{GET /api/cart}} và giữ một {{ref}} riêng. Người dùng xoá một sản phẩm ở giỏ hàng: chỉ bản sao của trang giỏ đổi, badge header vẫn hiện 4 trong khi giỏ còn 3. Ngoài lỗi giao diện, mỗi lần mở trang gọi API 3 lần thay vì 1: với 2.000 lượt xem mỗi ngày, gom về một store gọi một lần tiết kiệm khoảng 4.000 request/ngày và loại bỏ hẳn trạng thái lệch giữa các màn hình.

Cách chữa: một store duy nhất giữ {{items}} theo id, component chỉ đọc qua {{storeToRefs}} và gọi action khi cần thay đổi; giá trị dẫn xuất như tổng tiền để trong getter {{computed}} thay vì mỗi component tự tính. Nếu một entity xuất hiện ở nhiều store (giỏ, đơn hàng, admin), chuẩn hoá theo id và chỉ một store giữ bản gốc.

### Liên hệ phỏng vấn
Interviewer thường đào sâu: vì sao destructure {{reactive}} mất phản ứng và {{toRefs}} khác gì, {{computed}} cache ra sao so với {{watch}}, khi nào dùng {{watchEffect}} và bẫy đọc sau {{await}}, vì sao {{storeToRefs}} cần thiết khi destructure store, vì sao Pinia phải tạo lại theo request khi SSR, và tiêu chí nào khiến bạn **không** dùng Pinia. Làm xong bài tập bên dưới, bạn tự tay cài track/trigger/cleanup nên trả lời được cả câu hỏi cơ chế lẫn câu hỏi thiết kế state cho app lớn.`,
  exercises: [
    {
      title: 'Mini reactivity: track, rerun effect, thu lại dependency và cleanup khi unmount',
      prompt: `Viết mô phỏng nhỏ cho hệ thống reactivity của Vue 3: một ref phản ứng, một runtime quản lý các effect, tự ghi nhận phụ thuộc khi effect đọc dữ liệu, chạy lại effect khi dữ liệu đổi và dọn dẹp khi unmount.

Hãy triển khai:

- {{ReactiveRuntime.ref(int initial)}} tạo một {{ReactiveValue}} mới.
- {{ReactiveValue.get()}} trả về giá trị hiện tại; nếu đang có một effect chạy thì ghi nhận effect đó phụ thuộc vào ref này.
- {{ReactiveValue.set(int newValue)}} cập nhật giá trị; nếu giá trị mới bằng giá trị cũ thì không làm gì; ngược lại chạy lại các effect đã đăng ký phụ thuộc vào ref này (đồng bộ, trước khi set trả về).
- {{ReactiveRuntime.watch(EffectBody body)}} tạo effect, chạy {{body.run()}} ngay lần đầu để gom phụ thuộc, và trả về một {{Runnable}} để dừng effect (giống onUnmounted). {{body.run()}} trả về một {{Runnable}} là hàm cleanup (có thể null).
- Mỗi lần effect chạy lại: gọi cleanup của lần chạy trước (nếu có) trước khi chạy {{body.run()}}, rồi thu lại toàn bộ phụ thuộc từ đầu (phụ thuộc cũ không còn được đọc sẽ bị bỏ, giống nhánh if trong effect).
- Khi dừng effect: gọi cleanup lần cuối (nếu có), gỡ effect khỏi mọi ref và không chạy lại nữa dù ref đổi. Gọi dừng lần hai không được chạy cleanup lần hai.

Không cần bận tâm về đa luồng; mọi thao tác chạy tuần tự trên một thread.`,
      starter: `interface EffectBody {
    Runnable run();
}

class ReactiveValue {
    private final ReactiveRuntime runtime;
    private int value;

    ReactiveValue(ReactiveRuntime runtime, int initial) {
        this.runtime = runtime;
        this.value = initial;
    }

    int get() {
        throw new UnsupportedOperationException("TODO");
    }

    void set(int newValue) {
        throw new UnsupportedOperationException("TODO");
    }
}

class ReactiveRuntime {
    ReactiveValue ref(int initial) {
        throw new UnsupportedOperationException("TODO");
    }

    Runnable watch(EffectBody body) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!java.util.Objects.equals(expected, actual)) throw new AssertionError("mong doi " + expected + ", nhan " + actual);
    }
    public static void main(String[] args) {
        check("effect chay ngay va chay lai khi ref doi", () -> {
            ReactiveRuntime rt = new ReactiveRuntime();
            ReactiveValue a = rt.ref(1);
            List<String> log = new ArrayList<>();
            Runnable stop = rt.watch(() -> { log.add("a=" + a.get()); return null; });
            eq(List.of("a=1"), log);
            a.set(2);
            a.set(2);
            eq(List.of("a=1", "a=2"), log);
            stop.run();
            a.set(3);
            eq(List.of("a=1", "a=2"), log);
        });
        check("chi effect phu thuoc moi chay lai", () -> {
            ReactiveRuntime rt = new ReactiveRuntime();
            ReactiveValue a = rt.ref(1);
            ReactiveValue b = rt.ref(1);
            List<String> log = new ArrayList<>();
            rt.watch(() -> { log.add("A" + a.get()); return null; });
            rt.watch(() -> { log.add("B" + b.get()); return null; });
            rt.watch(() -> { log.add("S" + (a.get() + b.get())); return null; });
            eq(List.of("A1", "B1", "S2"), log);
            b.set(10);
            eq(List.of("A1", "B1", "S2", "B10", "S11"), log);
        });
        check("phu thuoc dong theo nhanh re", () -> {
            ReactiveRuntime rt = new ReactiveRuntime();
            ReactiveValue flag = rt.ref(1);
            ReactiveValue x = rt.ref(10);
            ReactiveValue y = rt.ref(20);
            List<String> log = new ArrayList<>();
            rt.watch(() -> {
                log.add(flag.get() == 1 ? "x=" + x.get() : "y=" + y.get());
                return null;
            });
            eq(List.of("x=10"), log);
            y.set(21);
            eq(List.of("x=10"), log);
            x.set(11);
            eq(List.of("x=10", "x=11"), log);
            flag.set(0);
            eq(List.of("x=10", "x=11", "y=21"), log);
            x.set(12);
            eq(List.of("x=10", "x=11", "y=21"), log);
            y.set(22);
            eq(List.of("x=10", "x=11", "y=21", "y=22"), log);
        });
        check("cleanup truoc khi chay lai va khi dung", () -> {
            ReactiveRuntime rt = new ReactiveRuntime();
            ReactiveValue a = rt.ref(0);
            List<String> log = new ArrayList<>();
            Runnable stop = rt.watch(() -> {
                int v = a.get();
                log.add("run " + v);
                return () -> log.add("cleanup " + v);
            });
            a.set(1);
            stop.run();
            stop.run();
            a.set(2);
            eq(List.of("run 0", "cleanup 0", "run 1", "cleanup 1"), log);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `interface EffectBody {
    Runnable run();
}

class ReactiveValue {
    private final ReactiveRuntime runtime;
    private int value;

    ReactiveValue(ReactiveRuntime runtime, int initial) {
        this.runtime = runtime;
        this.value = initial;
    }

    int get() {
        runtime.track(this);
        return value;
    }

    void set(int newValue) {
        if (newValue == value) return;
        value = newValue;
        runtime.trigger(this);
    }
}

class ReactiveRuntime {
    private static final class Effect {
        final EffectBody body;
        final Set<ReactiveValue> deps = new LinkedHashSet<>();
        Runnable cleanup;
        boolean stopped;

        Effect(EffectBody body) { this.body = body; }
    }

    private final Map<ReactiveValue, Set<Effect>> subscribers = new HashMap<>();
    private final Deque<Effect> queue = new ArrayDeque<>();
    private Effect active;
    private boolean flushing;

    ReactiveValue ref(int initial) {
        return new ReactiveValue(this, initial);
    }

    void track(ReactiveValue source) {
        if (active == null) return;
        subscribers.computeIfAbsent(source, k -> new LinkedHashSet<>()).add(active);
        active.deps.add(source);
    }

    void trigger(ReactiveValue source) {
        Set<Effect> effects = subscribers.get(source);
        if (effects == null) return;
        for (Effect e : new ArrayList<>(effects)) {
            if (!e.stopped && !queue.contains(e)) queue.add(e);
        }
        if (flushing) return;
        flushing = true;
        try {
            while (!queue.isEmpty()) {
                runEffect(queue.poll());
            }
        } finally {
            flushing = false;
        }
    }

    private void runEffect(Effect e) {
        if (e.stopped) return;
        if (e.cleanup != null) {
            Runnable c = e.cleanup;
            e.cleanup = null;
            c.run();
        }
        clearDeps(e);
        Effect prev = active;
        active = e;
        try {
            e.cleanup = e.body.run();
        } finally {
            active = prev;
        }
    }

    private void clearDeps(Effect e) {
        for (ReactiveValue src : e.deps) {
            Set<Effect> set = subscribers.get(src);
            if (set != null) {
                set.remove(e);
                if (set.isEmpty()) subscribers.remove(src);
            }
        }
        e.deps.clear();
    }

    Runnable watch(EffectBody body) {
        Effect e = new Effect(body);
        runEffect(e);
        return () -> stop(e);
    }

    private void stop(Effect e) {
        if (e.stopped) return;
        e.stopped = true;
        clearDeps(e);
        queue.remove(e);
        if (e.cleanup != null) {
            Runnable c = e.cleanup;
            e.cleanup = null;
            c.run();
        }
    }
}`,
      hints: [
        'Mỗi ReactiveValue cần một tập effect đã đọc nó; runtime giữ effect hiện đang chạy (active) để get() đăng ký. Nên dùng LinkedHashSet và hàng đợi để thứ tự chạy ổn định.',
        'Mỗi lần chạy lại effect: gọi cleanup cũ, xoá danh sách phụ thuộc cũ khỏi các ref, rồi chạy body với active = effect để gom lại từ đầu. stop() đánh dấu stopped, gỡ khỏi mọi ref và gọi cleanup đúng một lần.',
      ],
      explain: `Ý chính: đây là phần lõi của Vue reactivity. Khi effect chạy, lần lượt mỗi {{get}} đăng ký effect vào dep của ref rồi {{set}} tìm các effect đã đăng ký để chạy lại. Điểm nhiều bạn làm sai là giữ danh sách phụ thuộc cũ: Vue thu lại từ đầu mỗi lần chạy, nên khi điều kiện {{flag}} đổi nhánh, effect bỏ phụ thuộc vào {{a}} và chỉ còn phụ thuộc {{b}}; nếu không xoá phụ thuộc cũ, effect sẽ chạy thừa mãi mãi.

Hai chi tiết nữa cũng quan trọng trong production:

- **Cleanup**: trước khi chạy lại, gọi cleanup của lần trước để huỷ request cũ, clear timer hoặc gỡ listener; khi unmount cũng gọi cleanup lần cuối. Không kiểm tra cờ {{stopped}} sẽ khiến effect chạy lại sau khi dừng.
- **Bỏ qua gán trùng giá trị**: {{set(2)}} khi đang là 2 không được trigger, tương tự {{hasChanged}} dùng {{Object.is}} của Vue 3; nếu không kiểm tra, một vòng gán lại cùng giá trị có thể gây chạy lại hàng loạt effect.

Phiên bản đồng bộ trong bài khác Vue thật ở chỗ Vue gom các lần render vào microtask ({{nextTick}}) và có cơ chế cho {{computed}} lười; còn trên đây chạy ngay để bạn thấy rõ track/trigger.`,
    },
  ],
  check: [
    {
      q: 'Cho {{state = reactive(countObject)}} với field count ban đầu bằng 0. Chạy {{const count = state.count}} rồi {{state.count++}}. Biến count bằng bao nhiêu và vì sao?',
      options: [
        'Bằng 1, vì count dùng chung tham chiếu với state.count',
        'Bằng 0, vì destructure lấy bản sao giá trị nguyên thủy nên mất liên kết reactive',
        'Bằng undefined vì reactive xoá field sau khi destructure',
        'Ném lỗi TypeError khi truy cập state.count',
      ],
      answer: 1,
      explain: `Reactive object trả về Proxy; khi destructure field nguyên thủy, biến count chỉ nhận giá trị 0 tại thời điểm đó, không còn qua Proxy nên không cập nhật. Muốn giữ liên kết dùng {{toRefs(state)}} rồi đọc {{count.value}} hoặc dùng {{toRef(state, 'count')}}. Với field là object, biến destructure giữ Proxy cũ nên đổi field bên trong vẫn phản ứng, nhưng thay cả object trong state thì không được cập nhật.`,
    },
    {
      q: 'Trong component có {{const cart = useCartStore()}}, một bạn viết {{const items = cart.items; const total = cart.total; const load = cart.load;}}. Điều gì xảy ra với tính phản ứng?',
      options: [
        'Cả items, total và load đều giữ nguyên tính phản ứng',
        'items và total (state/getter) mất tính phản ứng, còn load (action) vẫn dùng được',
        'Chỉ load mất tính phản ứng, state và getter vẫn phản ứng',
        'Code không biên dịch vì không được destructure store',
      ],
      answer: 1,
      explain: `Store Pinia là reactive object. Destructure trực tiếp state/getter lấy giá trị hiện tại nên mất phản ứng; phải dùng {{storeToRefs(store)}} cho state và getter. Action là hàm đã gắn với store (hoặc closure trên ref trong setup store) nên destructure vẫn gọi đúng. Đây là lỗi rất hay gặp khiến giỏ hàng không cập nhật trên giao diện.`,
    },
    {
      q: 'Một {{watchEffect}} chạy hàm async, đọc {{params.value}} trước {{await fetch(...)}} và đọc {{page.value}} sau {{await}}. Phụ thuộc nào được theo dõi?',
      options: [
        'Cả params.value và page.value đều được theo dõi',
        'Chỉ params.value được theo dõi; page.value đọc sau await không được track tự động',
        'Chỉ page.value được theo dõi vì đó là lần đọc cuối',
        'Không phụ thuộc nào được theo dõi vì watchEffect không chạy hàm async',
      ],
      answer: 1,
      explain: `watchEffect chỉ gom các lần đọc reactive xảy ra đồng bộ trong lúc chạy effect. Sau {{await}}, phần code còn lại chạy ở microtask khác, ngoài phạm vi tracking, nên {{page.value}} không thành phụ thuộc. Nếu cần theo dõi cả hai, tách thành nguồn rõ ràng bằng {{watch([params, page], ...)}} hoặc đọc {{page.value}} trước await.`,
    },
  ],
  related: ['frontend-006', 'frontend-008', 'frontend-026', 'frontend-027', 'frontend-032'],
  tags: ['Vue 3', 'reactivity', 'ref', 'reactive', 'computed', 'watch', 'v-model', 'lifecycle', 'Pinia', 'state'],
},
{
  id: 'lesson-frontend-008',
  track: 'frontend',
  order: 8,
  title: 'Bảng 10.000+ dòng và form lớn: key, virtual scroll, phân trang server, debounce và huỷ request cũ',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích được vì sao 10.000 dòng làm chậm trình duyệt và vì sao key phải ổn định',
    'Cài đặt đúng cửa sổ dòng cần render cho virtual scroll chiều cao cố định và chiều cao động',
    'Chọn giữa phân trang server-side, virtual scroll hay kết hợp cả hai; biết mô hình keyset pagination',
    'Xử lý debounce, huỷ request cũ và tránh response cũ ghi đè kết quả mới khi gõ tìm kiếm',
  ],
  body: `### 10.000 dòng tốn ở đâu
Một bảng 10.000 dòng, mỗi dòng khoảng 14 thẻ DOM (checkbox, mã đơn, khách hàng, trạng thái, ngày, nút thao tác...) nghĩa là khoảng 140.000 node trong DOM. Trình duyệt phải:

1. Tạo node, gắn vào cây DOM và chạy reactive/patch cho từng component dòng.
2. Tính lại style và layout cho toàn bộ bảng mỗi khi có thay đổi kích thước, nội dung hoặc dữ liệu.
3. Paint và composite các pixel nhìn thấy; dù màn hình chỉ hiện 20 dòng, bảng vẫn giữ 10.000 component trong bộ nhớ.

Trên laptop văn phòng, mount 10.000 dòng thường mất 1–3 giây, trên điện thoại có thể chậm gấp 4–6 lần; mỗi lần gõ bộ lọc hoặc sắp xếp lại, Vue phải diff 10.000 vnode nên giao diện giật 500–1.000 ms. Phía mạng cũng vậy: mỗi dòng 200 byte JSON thì 10.000 dòng là khoảng 2 MB, chưa kể chi phí parse và bộ nhớ phía client. Với dev Java, hãy hình dung controller trả nguyên {{findAll()}} 10.000 entity thay vì một trang 50 phần tử: client chậm vì serialize/parse, server chậm vì quét và sắp xếp toàn bảng.

Ngay cả khi đã dùng virtual scroll, chi phí lọc/sắp xếp toàn bộ 10.000 dòng trên client vẫn còn; virtual scroll chỉ giảm số DOM node được render, không làm phép tính nhanh hơn.

### v-for và key: đúng trước khi tối ưu
{{v-for}} bắt buộc có {{:key}} ổn định, tốt nhất là id của dòng ({{:key="order.id"}}), không dùng chỉ số mảng ({{:key="index"}}) khi danh sách có thể xoá, chèn, lọc hoặc sắp xếp. Với key là index, xoá dòng giữa bảng làm Vue tái sử dụng DOM/component ở cùng vị trí: ô input, checkbox, state nội bộ của dòng cũ dính sang dữ liệu dòng mới, gây lỗi "chọn nhầm đơn". Trùng key cũng làm patch sai; key phải duy nhất trong danh sách.

Không đặt {{v-if}} và {{v-for}} trên cùng một phần tử; hãy lọc trước bằng {{computed}} rồi mới {{v-for}} để ý định rõ ràng và tránh render thừa. Trong virtual scroll, key ổn định còn quan trọng hơn: khi cửa sổ cuộn dịch đi, Vue cần biết dòng nào tương ứng với component nào để giữ focus và state của ô đang nhập.

### Virtual scroll với chiều cao cố định
Ý tưởng: container có chiều cao cố định và {{overflow: auto}}; bên trong tạo một khoảng trống đủ cao bằng {{totalRows * rowHeight}} để thanh cuộn phản ánh toàn bộ dữ liệu, nhưng chỉ render các dòng nằm trong vùng nhìn thấy cộng thêm một ít đệm (overscan) hai phía. Các dòng được định vị tuyệt đối bằng {{transform: translateY(start * rowHeight)}} hoặc dùng hai spacer trên/dưới.

~~~flow
title: Virtual scroll với chiều cao cố định
dir: TB
scroll[Cuộn tới scrollTop] -> first[first = floor(scrollTop / rowHeight)]
scroll -> last[last = ceil((scrollTop + viewport) / h)]
first -> clampS[Kẹp start = max(0, first - overscan)]
last -> clampE[Kẹp end = min(total, last + overscan)]
clampS -> top[Spacer trên = start * rowHeight]
clampE -> bottom[Spacer dưới = (total - end) * rowHeight]
top -> dom[Chỉ render rows[start..end)]
bottom -> dom
~~~

Công thức (h là {{rowHeight}}, viewport là chiều cao vùng cuộn):

~~~ts
const start = computed(() => Math.max(0, Math.floor(scrollTop.value / ROW_H) - OVERSCAN));
const end = computed(() => Math.min(total.value, Math.ceil((scrollTop.value + viewportH.value) / ROW_H) + OVERSCAN));
const offsetY = computed(() => start.value * ROW_H);
// trong template: height = total * ROW_H cho khung chứa, mỗi dòng translateY((start + i) * ROW_H)
~~~

Ví dụ với 10.000 dòng cao 36px, tổng chiều cao 360.000px, viewport 600px, overscan 5:

- Ở đầu bảng ({{scrollTop = 0}}): first = 0, last = ceil(600 / 36) = 17, render {{[0, 22)}} tức 22 dòng (khoảng 308 node) thay vì 140.000 node.
- Ở giữa bảng ({{scrollTop = 180000}}): first = 5000, last = ceil(180600 / 36) = 5017, render {{[4995, 5022)}} tức 27 dòng vì có cả 5 dòng đệm phía trên và 5 dòng phía dưới.

Lưu ý hiệu năng: đọc {{scrollTop}} trong sự kiện {{scroll}} rất rẻ nhưng sự kiện bắn rất dày; nên đăng ký listener với {{passive: true}} và gom cập nhật vào một lần vẽ bằng {{requestAnimationFrame}} để tránh layout thrashing. Đừng quên overscan đủ để cuộn nhanh không thấy khoảng trắng, nhưng quá lớn (ví dụ 50 dòng) thì lợi ích virtual scroll giảm.

### Chiều cao động: prefix offsets và tìm kiếm nhị phân
Khi mỗi dòng cao khác nhau (mô tả dài ngắn khác nhau, xuống dòng), không thể tính {{scrollTop / rowHeight}}. Cách làm chuẩn:

1. Giữ mảng {{offsets}} độ dài n + 1: {{offsets[0] = 0}}, {{offsets[i + 1] = offsets[i] + heights[i]}}. Dòng i chiếm khoảng {{[offsets[i], offsets[i + 1])}}.
2. Dòng đầu tiên còn nhìn thấy: tìm vị trí nhỏ nhất j sao cho {{offsets[j] > scrollTop}}, dòng đó là j - 1 (nếu scrollTop vượt tổng chiều cao thì không có dòng nào). Dòng cuối (không gồm): vị trí nhỏ nhất j sao cho {{offsets[j] >= scrollTop + viewportHeight}}. Cả hai phép tìm đều là tìm kiếm nhị phân O(log n) trên mảng cộng dồn.
3. Nới thêm overscan và kẹp vào {{[0, n]}} giống trường hợp cố định.
4. Với dòng chưa đo được thì dùng chiều cao ước lượng; khi dòng vào vùng nhìn thấy, đo thực tế bằng {{getBoundingClientRect}} hoặc {{ResizeObserver}}, cập nhật {{heights[i]}} và tính lại offsets. Nếu một dòng phía trên viewport đổi chiều cao, phải cộng phần chênh vào {{scrollTop}} (anchor compensation) để nội dung đang đọc không nhảy lên/xuống.

Ví dụ heights = [40, 80, 20, 60, 100], offsets = [0, 40, 120, 140, 200, 300], scrollTop = 100, viewport = 100, overscan = 0: dòng đầu có đáy > 100 là dòng 1 (đáy 120); đáy viewport là 200, vị trí nhỏ nhất có offset >= 200 là 4, nên render dòng {{[1, 4)}} là dòng 1, 2, 3. Chú ý dòng 4 bắt đầu đúng tại 200 nên không nằm trong viewport.

Trong production nên dùng thư viện đã kiểm thử như TanStack Virtual ({{@tanstack/vue-virtual}}) hoặc {{useVirtualList}} của VueUse thay vì tự viết lại toàn bộ, nhưng vẫn phải hiểu các khái niệm trên để cấu hình và debug. Với dòng cao động, hạn chế thay đổi chiều cao liên tục (ảnh tải xong đổi kích thước) bằng cách đặt trước chiều cao ảnh; nếu hàng luôn ngắn, cố định chiều cao hoặc cắt bớt nội dung sẽ đơn giản và ổn định hơn nhiều.

### Phân trang, lọc và sắp xếp phía server
Nếu người dùng không cần thấy cả 10.000 dòng cùng lúc, cách rẻ nhất là **phân trang server-side**: mỗi request chỉ trả 20–100 dòng kèm tổng số (hoặc con trỏ trang kế tiếp). Server lọc và sắp xếp theo index phù hợp thay vì gửi hết dữ liệu xuống client. Với trang báo cáo cần nhảy trang, tổng số và in ấn thì phân trang rõ ràng hơn virtual scroll. Với nhật ký, feed cuộn liên tục thì virtual scroll kết hợp tải thêm khi gần cuối (infinite scroll) hợp hơn.

Hai lưu ý phía server và dữ liệu:

- {{OFFSET}} lớn (ví dụ trang 500) phải quét bỏ qua nhiều dòng và chậm dần; keyset pagination dùng {{WHERE (created_at, id) < (lastCreatedAt, lastId) ORDER BY created_at DESC, id DESC LIMIT 50}} ổn định hơn khi dữ liệu lớn, với điều kiện luôn có tie-breaker id để thứ tự không nhảy giữa các trang.
- Đếm tổng {{COUNT(*)}} trên bảng chục triệu dòng cũng tốn kém; nhiều hệ thống trả tổng ước lượng hoặc chỉ báo "còn nữa" thay vì đếm chính xác mỗi lần cuộn. Lọc/sắp xếp phải khớp với index; đổi bộ lọc thì đặt lại về trang 1 và đưa tham số lên URL query để F5 hoặc share link giữ nguyên.

Chỉ nên lọc/sắp xếp ở client khi dữ liệu nhỏ (vài trăm tới vài nghìn dòng), đã tải một lần hoặc cần hoạt động offline; lúc đó kết hợp {{computed}} để lọc và virtual scroll để render. Khi dữ liệu lớn và thay đổi liên tục, đẩy lọc/sắp xếp lên server rồi virtual hoá kết quả trả về.

### Debounce và huỷ request cũ
Gõ tìm kiếm không debounce: gõ 8 ký tự phát 8 request; mạng chậm làm response của lần gõ trước về sau lần sau và ghi đè kết quả mới, khiến bảng hiển thị dữ liệu của từ khoá cũ. Cách xử lý hai lớp:

1. **Debounce** 250–400 ms: mỗi lần gõ đặt lại hẹn giờ, chỉ gửi request khi người dùng ngừng gõ; 8 ký tự chỉ còn 1 request.
2. **Huỷ và kiểm tra thứ tự**: mỗi lần gửi tạo một {{AbortController}} mới, abort request trước; đồng thời tăng số thứ tự {{seq}} và trước khi gán kết quả kiểm tra request đó còn là mới nhất không. Abort một mình chưa đủ vì có thể response đã về và đang chờ xử lý, hoặc request không nhận được tín hiệu huỷ do proxy.

~~~ts
let seq = 0;
let controller: AbortController | null = null;
let timer: number | undefined;

watch(query, (q) => {
  window.clearTimeout(timer);
  timer = window.setTimeout(async () => {
    controller?.abort();
    controller = new AbortController();
    const mine = ++seq;
    try {
      const res = await fetch('/api/orders?q=' + encodeURIComponent(q), { signal: controller.signal });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (mine !== seq) return;          // response của request cũ thì bỏ
      rows.value = data.items;
      total.value = data.total;
    } catch (e) {
      if (mine === seq && (e as Error).name !== 'AbortError') error.value = 'Không tải được';
    }
  }, 300);
});

onUnmounted(() => { window.clearTimeout(timer); controller?.abort(); });
~~~

So sánh nhanh: {{AbortController}} huỷ request còn đang bay; số thứ tự {{seq}} đảm bảo response cũ không ghi đè state; debounce giảm số request; còn {{watch}} với cleanup tự động huỷ khi component unmount.

### Form lớn: chỗ dễ chậm và dễ sai
Form 50–60 trường cũng gặp vấn đề tương tự bảng lớn nhưng ở góc khác: nếu dùng một object reactive và {{watch}} cả object form với tuỳ chọn {{deep: true}} thì mỗi ký tự gõ vào sẽ kích hoạt duyệt toàn bộ 60 field và chạy callback, rất tốn nếu callback gọi API validate. Hãy:

- Validate theo từng field khi {{@blur}} (hoặc debounce {{@input}} 300 ms) thay vì deep-watch cả form; tính các giá trị chéo như tổng tiền hay "mật khẩu khớp" bằng {{computed}}.
- Tách form thành các component con theo nhóm (thông tin cá nhân, địa chỉ, thanh toán) để một field đổi chỉ render lại nhóm liên quan; giữ state ở cha hoặc Pinia nếu cần chia sẻ giữa các bước.
- Với danh sách dòng động trong form, dùng key là id ổn định, không dùng index; xoá dòng giữa không làm dữ liệu của dòng sau dính vào dòng trước.
- Lỗi từ server trả theo field (ví dụ {{lines[0].sku}}) cần map vào đúng ô và xoá lỗi cũ khi người dùng sửa; khi submit thì disable nút và dùng {{seq}} như trên để bỏ response của lần submit cũ.

### Ví dụ đời thực có số liệu
Một trang quản lý đơn hàng hiển thị 12.000 dòng, mỗi dòng khoảng 14 DOM node (168.000 node), mỗi dòng JSON khoảng 200 byte (tổng khoảng 2,4 MB). Trên laptop văn phòng, mount mất 2,3 giây và mỗi lần gõ vào ô lọc mất 1,1 giây vì phải lọc và render lại toàn bộ bảng.

Cách sửa: chuyển lọc, sắp xếp và phân trang về server; chế độ báo cáo dùng phân trang 50 dòng mỗi trang (khoảng 10 KB JSON, mount còn 60 ms); chế độ cuộn liên tục dùng virtual scroll với dòng cao 36px, viewport 600px, overscan 5 nên chỉ render tối đa 27 dòng (khoảng 378 node), kèm debounce 300 ms và AbortController. Sau khi sửa, gõ 8 ký tự chỉ gửi 1 request thay vì 8, response cũ bị huỷ hoặc bỏ qua nhờ {{seq}}, và lỗi "bảng hiện kết quả của từ khoá trước" biến mất.

### Liên hệ phỏng vấn
Interviewer hay hỏi tiếp: vì sao key không nên là index, phân biệt virtual scroll với phân trang server-side và khi nào kết hợp cả hai, công thức cửa sổ dòng với chiều cao cố định, cách xử lý chiều cao động và anchor khi dòng phía trên đổi kích thước, cũng như vì sao debounce và AbortController phải đi cùng kiểm tra thứ tự request. Làm xong hai bài tập bên dưới, bạn có công thức và code mẫu để trả lời tự tin ở mức senior.`,
  exercises: [
    {
      title: 'Cửa sổ dòng cho virtual scroll chiều cao cố định',
      prompt: `Viết lớp {{WindowCalculator}} tính cửa sổ dòng cần render cho bảng dùng virtual scroll với chiều cao dòng cố định:

- {{int[] visibleRange(int totalRows, int rowHeight, int scrollTop, int viewportHeight, int overscan)}} trả về mảng hai phần tử {{[start, end)}} (start gồm, end không gồm) là các dòng cần render.
  * Vùng nhìn thấy bắt đầu ở dòng {{first = scrollTop / rowHeight}} (chia lấy phần nguyên, scrollTop không âm).
  * Vùng nhìn thấy kết thúc (không gồm) ở dòng {{last = ceil((scrollTop + viewportHeight) / rowHeight)}}: tức là số dòng có đỉnh nhỏ hơn scrollTop + viewportHeight.
  * Nới rộng mỗi phía thêm {{overscan}} dòng để cuộn nhanh không thấy trắng: start = first - overscan, end = last + overscan.
  * Kẹp start và end vào [0, totalRows], luôn đảm bảo start <= end. Nếu totalRows <= 0 trả về mảng {0, 0}.

Ví dụ: totalRows = 10000, rowHeight = 36, scrollTop = 0, viewportHeight = 600, overscan = 5 thì first = 0, last = 17, kết quả là {0, 22}.`,
      starter: `class WindowCalculator {
    int[] visibleRange(int totalRows, int rowHeight, int scrollTop, int viewportHeight, int overscan) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!java.util.Objects.equals(expected, actual)) throw new AssertionError("mong doi " + expected + ", nhan " + actual);
    }
    static void range(String name, WindowCalculator c, int totalRows, int rowHeight, int scrollTop, int viewportHeight, int overscan, int start, int end) {
        check(name, () -> {
            int[] r = c.visibleRange(totalRows, rowHeight, scrollTop, viewportHeight, overscan);
            eq(2, r.length);
            eq(List.of(start, end), List.of(r[0], r[1]));
        });
    }
    public static void main(String[] args) {
        WindowCalculator c = new WindowCalculator();
        range("dinh bang 22 dong dau", c, 10000, 36, 0, 600, 5, 0, 22);
        range("o giua bang", c, 10000, 36, 180000, 600, 5, 4995, 5022);
        range("cuoi bang bi kep", c, 100, 30, 2850, 600, 5, 90, 100);
        range("danh sach rong", c, 0, 30, 0, 600, 5, 0, 0);
        range("overscan 0 dung bien", c, 1000, 40, 400, 200, 0, 10, 15);
        range("cuon qua day", c, 10, 30, 1000, 300, 2, 10, 10);
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class WindowCalculator {
    int[] visibleRange(int totalRows, int rowHeight, int scrollTop, int viewportHeight, int overscan) {
        if (totalRows <= 0) return new int[] {0, 0};
        int firstVisible = scrollTop / rowHeight;
        int lastVisibleExclusive = (scrollTop + viewportHeight + rowHeight - 1) / rowHeight;
        int start = Math.min(totalRows, Math.max(0, firstVisible - overscan));
        int end = Math.min(totalRows, lastVisibleExclusive + overscan);
        if (start > end) start = end;
        return new int[] {start, end};
    }
}`,
      hints: [
        'first = scrollTop / rowHeight (chia nguyên). Với số nguyên không âm, ceil(a / b) = (a + b - 1) / b, nên last (không gồm) = (scrollTop + viewportHeight + rowHeight - 1) / rowHeight.',
        'Nới overscan hai phía rồi kẹp: start = min(totalRows, max(0, first - overscan)); end = min(totalRows, last + overscan); nếu start > end thì đặt start = end.',
      ],
      explain: `Ý chính: virtual scroll không render toàn bộ dữ liệu mà chỉ render cửa sổ nhìn thấy cộng overscan. Công thức dùng chia nguyên và làm tròn lên đúng để không bỏ sót dòng nằm lấp ló ở mép dưới viewport. Ví dụ 10.000 dòng cao 36px, ở giữa bảng scrollTop = 180.000: first = 5000, last = ceil(180600/36) = 5017, overscan 5 cho [4995, 5022) — đúng 27 dòng thay vì 10.000.

Lỗi hay gặp: dùng {{last = (scrollTop + viewportHeight) / rowHeight}} chia nguyên thay vì làm tròn lên nên bỏ mất dòng cuối đang lộ một phần; quên kẹp start/end vào [0, totalRows] nên trả chỉ số âm hoặc vượt số dòng khi cuộn tới đáy; với danh sách rỗng mà không kiểm tra totalRows <= 0 thì end có thể nhỏ hơn start. Trong code thật hãy nhớ tổng chiều cao khung chứa = totalRows * rowHeight và dịch các dòng bằng translateY(start * rowHeight).`,
    },
    {
      title: 'Cửa sổ dòng cho virtual scroll chiều cao động',
      prompt: `Viết lớp {{DynamicRowWindow}} tính cửa sổ dòng cần render khi mỗi dòng có chiều cao khác nhau:

- {{int[] visibleRange(int[] heights, int scrollTop, int viewportHeight, int overscan)}} trả về {{[start, end)}} (start gồm, end không gồm).
  * Dòng i chiếm khoảng {{[offsets[i], offsets[i + 1])}} với offsets là tổng chiều cao các dòng trước nó (offsets[0] = 0). Giả sử mọi heights[i] > 0.
  * Dòng đầu còn nhìn thấy là dòng đầu tiên có đáy lớn hơn scrollTop; nếu scrollTop >= tổng chiều cao thì không có dòng nào.
  * Dòng cuối (không gồm) là vị trí đầu tiên có đỉnh (offset) lớn hơn hoặc bằng scrollTop + viewportHeight.
  * Nới mỗi phía thêm overscan dòng rồi kẹp start, end vào [0, heights.length]. Mảng rỗng trả về {0, 0}.

Ví dụ: heights = {40, 80, 20, 60, 100}, scrollTop = 100, viewportHeight = 100, overscan = 0 thì offsets = {0, 40, 120, 140, 200, 300}, kết quả là {1, 4}.`,
      starter: `class DynamicRowWindow {
    int[] visibleRange(int[] heights, int scrollTop, int viewportHeight, int overscan) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!java.util.Objects.equals(expected, actual)) throw new AssertionError("mong doi " + expected + ", nhan " + actual);
    }
    static void range(String name, DynamicRowWindow w, int[] heights, int scrollTop, int viewportHeight, int overscan, int start, int end) {
        check(name, () -> {
            int[] r = w.visibleRange(heights, scrollTop, viewportHeight, overscan);
            eq(2, r.length);
            eq(List.of(start, end), List.of(r[0], r[1]));
        });
    }
    public static void main(String[] args) {
        DynamicRowWindow w = new DynamicRowWindow();
        int[] h = new int[] {40, 80, 20, 60, 100};
        range("dinh bang viewport 100", w, h, 0, 100, 0, 0, 2);
        range("o giua", w, h, 100, 100, 0, 1, 4);
        range("co overscan 1", w, h, 100, 100, 1, 0, 5);
        range("gan cuoi", w, h, 260, 100, 0, 4, 5);
        range("qua day tra rong", w, h, 300, 100, 0, 5, 5);
        range("mang deu overscan bi kep", w, new int[] {30, 30, 30, 30, 30}, 0, 30, 2, 0, 3);
        range("mang rong", w, new int[] {}, 0, 100, 2, 0, 0);
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class DynamicRowWindow {
    int[] visibleRange(int[] heights, int scrollTop, int viewportHeight, int overscan) {
        int n = heights == null ? 0 : heights.length;
        if (n == 0) return new int[] {0, 0};
        int[] offsets = new int[n + 1];
        for (int i = 0; i < n; i++) offsets[i + 1] = offsets[i] + heights[i];
        int top = Math.max(0, scrollTop);
        int bottom = top + viewportHeight;

        int lo = 1, hi = n;
        while (lo < hi) {
            int mid = (lo + hi) >>> 1;
            if (offsets[mid] > top) hi = mid;
            else lo = mid + 1;
        }
        int first = offsets[n] <= top ? n : lo - 1;

        int left = 0, right = n;
        while (left < right) {
            int mid = (left + right) >>> 1;
            if (offsets[mid] >= bottom) right = mid;
            else left = mid + 1;
        }
        int endExclusive = Math.max(first, left);

        int start = Math.min(n, Math.max(0, first - overscan));
        int end = Math.min(n, endExclusive + overscan);
        if (start > end) start = end;
        return new int[] {start, end};
    }
}`,
      hints: [
        'Dựng mảng offsets độ dài n + 1: offsets[0] = 0, offsets[i + 1] = offsets[i] + heights[i]. Dòng i nằm trong [offsets[i], offsets[i + 1]).',
        'Tìm kiếm nhị phân trên offsets: first ứng với vị trí nhỏ nhất j có offsets[j] > scrollTop rồi trừ 1 (nếu tổng chiều cao <= scrollTop thì first = n); endExclusive là vị trí nhỏ nhất j có offsets[j] >= scrollTop + viewportHeight. Sau đó nới overscan và kẹp vào [0, n].',
      ],
      explain: `Ý chính: với chiều cao động, vị trí dòng không còn là chỉ số nhân chiều cao cố định. Prefix offsets biến bài toán thành tìm kiếm nhị phân trên mảng cộng dồn: first = dòng đầu có đáy > scrollTop, last (không gồm) = vị trí đầu tiên có đỉnh >= đáy viewport. Độ phức tạp tìm kiếm là O(log n), còn dựng offsets O(n) mỗi lần gọi; trong production bạn giữ offsets và cập nhật gia tăng khi đo được chiều cao mới (cập nhật phần còn lại của mảng hoặc dùng cây Fenwick).

Ví dụ heights {40, 80, 20, 60, 100}, offsets {0, 40, 120, 140, 200, 300}: với scrollTop = 100 thì dòng 0 có đáy 40 <= 100 nên bị bỏ, dòng 1 có đáy 120 > 100 là first = 1; đáy viewport là 200, offset >= 200 đầu tiên là vị trí 4 nên end = 4, kết quả {1, 4} gồm dòng 1, 2, 3.

Lỗi hay gặp: dùng {{scrollTop / estimatedHeight}} cho dòng cao động làm cửa sổ lệch dần, nhảy vị trí khi cuộn; dùng {{<}} thay vì {{<=}} ở biên khiến dòng bắt đầu đúng tại đáy viewport bị render thừa (hoặc thiếu nếu so nhầm phía); quên kẹp khi cuộn quá đáy; và không bù scrollTop (anchor compensation) khi một dòng phía trên đổi chiều cao sau khi đo, khiến nội dung người dùng đang đọc bị nhảy.`,
    },
  ],
  check: [
    {
      q: 'Bảng {{v-for="row in rows" :key="index"}} có ô input nhập ghi chú trong mỗi dòng. Người dùng xoá dòng thứ 2 giữa bảng. Vấn đề gì xảy ra?',
      options: [
        'Không có vấn đề gì vì index luôn duy nhất',
        'Vue tái sử dụng DOM/component theo vị trí nên ghi chú và focus của dòng cũ dính sang dòng mới; key nên là id của dòng',
        'Vue ném lỗi duplicate key ngay lập tức',
        'Bảng tự sắp xếp lại và xoá đúng dòng nhưng chậm hơn',
      ],
      answer: 1,
      explain: `Index chỉ duy nhất tại một thời điểm nhưng sau khi xoá dòng 2, dòng 3 cũ thành index 2 nên Vue giữ component cũ ở vị trí 2 và chỉ đổi props: input/ghi chú của dòng cũ còn nguyên trên dòng mới. Key theo id ({{:key="row.id"}}) giúp Vue xoá đúng component của dòng bị xoá và giữ state đúng dòng. Không có lỗi duplicate key vì index vẫn khác nhau; bảng cũng không tự xoá đúng dữ liệu nội bộ của component.`,
    },
    {
      q: 'Virtual scroll chiều cao cố định: totalRows = 10.000, rowHeight = 36, scrollTop = 180.000, viewportHeight = 600, overscan = 0. Cửa sổ dòng cần render là?',
      options: [
        '[5000, 5016)',
        '[5000, 5017)',
        '[4994, 5017)',
        '[5000, 5000)',
      ],
      answer: 1,
      explain: `first = floor(180000 / 36) = 5000. last = ceil((180000 + 600) / 36) = ceil(5016,67) = 5017. Không overscan nên kết quả [5000, 5017) gồm 17 dòng (5000 đến 5016). [5000, 5016) bỏ mất dòng 5016 đang lộ một phần ở đáy viewport; 4994 là trừ nhầm 6 dòng không có overscan; [5000, 5000) là rỗng sai.`,
    },
    {
      q: 'Vì sao không thể dùng công thức {{scrollTop / rowHeight}} cho bảng có chiều cao dòng động?',
      options: [
        'Vì scrollTop luôn là số thực còn rowHeight là số nguyên',
        'Vì mỗi dòng cao khác nhau nên vị trí dòng là tổng chiều cao các dòng trước, cần prefix offsets và tìm kiếm nhị phân (kèm đo/ước lượng chiều cao)',
        'Vì trình duyệt không cho cuộn bảng có chiều cao động',
        'Vì khi chiều cao động thì không dùng được virtual scroll',
      ],
      answer: 1,
      explain: `Với chiều cao cố định, offset của dòng i là i * rowHeight nên chia là ra. Với chiều cao động, offset là tổng heights[0..i-1]; phải giữ mảng cộng dồn offsets và tìm nhị phân vị trí có đáy > scrollTop / đỉnh >= đáy viewport. Dòng chưa đo dùng chiều cao ước lượng, khi đo được thì cập nhật offsets và bù scrollTop nếu dòng phía trên đổi kích thước.`,
    },
    {
      q: 'Người dùng gõ tìm kiếm rất nhanh trên bảng lấy dữ liệu từ server. Tổ hợp nào xử lý chắc chắn nhất để không hiển thị kết quả của từ khoá cũ?',
      options: [
        'Chỉ tăng timeout lên 1 giây cho mỗi request',
        'Debounce 250–400 ms, tạo AbortController để huỷ request trước, và kiểm tra số thứ tự request trước khi gán kết quả',
        'Chỉ dùng {{:key="index"}} cho các dòng kết quả',
        'Chỉ đặt {{cache: "no-store"}} cho fetch',
      ],
      answer: 1,
      explain: `Debounce giảm số request khi gõ nhanh; AbortController huỷ request cũ còn đang bay; số thứ tự (sequence/request id) kiểm tra trước khi gán state bảo đảm response cũ về muộn không ghi đè kết quả mới, kể cả khi response đã về hoặc proxy không huỷ được request. Tăng timeout chỉ làm chậm; key index liên quan render DOM; no-store liên quan cache HTTP chứ không giải quyết thứ tự response.`,
    },
  ],
  related: ['frontend-019', 'frontend-039', 'frontend-042', 'frontend-057', 'frontend-063'],
  tags: ['virtual scroll', '10.000 dòng', 'v-for', 'key', 'phân trang server', 'debounce', 'AbortController', 'form lớn'],
},
{
  id: 'lesson-frontend-009',
  track: 'frontend',
  order: 9,
  title: 'Hieu nang frontend va Core Web Vitals nhin tu dev backend',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giai thich duoc ba chi so Core Web Vitals: LCP, INP, CLS va muc tieu cua chung',
    'Hieu TTFB va API cham tac dong den LCP nhat the nao',
    'Biet giam bundle JS bang lazy loading va code splitting',
    'Hieu cache HTTP, ETag, CDN va phan biet SSR vs CSR',
    'Do hieu nang bang Lighthouse va RUM, doc duoc so lieu'
  ],
  body: `**Tóm tắt:** Hiệu năng frontend ảnh hưởng trực tiếp đến giữ chân người dùng và thứ hạng SEO: LCP cho thấy trang vẽ nội dung chính xong khi nào, INP đo phản hồi khi người dùng thao tác, CLS đo giao diện có dịch chuyển bất ngờ hay không. Mục tiêu điển hình: LCP dưới 2,5 giây, INP dưới 200 mili giây, CLS dưới 0,1.

### Ba chỉ số Core Web Vitals
Core Web Vitals là bộ chỉ số do Google đưa ra để đo trải nghiệm tải và tương tác của trang web, chia thành ba chỉ số:

- **LCP (Largest Contentful Paint)**: thời gian từ khi bắt đầu tải đến khi phần tử lớn nhất trên màn hình (hình ảnh chính, đoạn văn lớn) được vẽ xong. LCP dưới 2,5 giây là tốt, từ 2,5 đến 4 giây cần cải thiện, trên 4 giây là kém.
- **INP (Interaction to Next Paint)**: thời gian đáp ứng từ khi người dùng nhấn nút, nhập liệu cho đến khi giao diện phản hồi lại. INP dưới 200 mili giây là tốt. INP thay thế FID vì đo cả thời gian xử lý JavaScript sau sự kiện, không chỉ thời gian chờ đầu vào.
- **CLS (Cumulative Layout Shift)**: điểm đo giao diện bị dịch chuyển bất ngờ trong khi tải, ví dụ bài viết chứa nút Thanh toán bị đẩy xuống khi một banner quảng cáo tải xong. CLS dưới 0,1 là tốt.

Ví dụ: trang chi tiết sản phẩm có ảnh sản phẩm 400 KB chưa chỉ định {{width}}/{{height}} hay {{aspect-ratio}}. Trình duyệt dự trù chỗ trống, ảnh tải xong thì đẩy toàn bộ nội dung xuống 300 pixel → CLS cao, người dùng bấm nhầm nút. Cách sửa: thêm {{width}}/{{height}} cho ảnh trước khi tải.

~~~java
// Minh hoa thu tu su kien tai trang (dung Java de dam bao tinh lap trinh, tren trinh duyet la JavaScript)
public class TrinhTuTaiTrang {
    public static void main(String[] args) {
        long batDau = System.currentTimeMillis();
        // 1. HTML den trinh duyet (TTFB xay ra o day)
        // 2. Trinh duyet phan tich HTML, kiem tra anh lon nhat
        // 3. Anh tai xong -> LCP duoc ghi
        // 4. Nguoi dung nhan nut -> INP duoc ghi neu co su phan hoi
        long lcp = System.currentTimeMillis() - batDau;
        System.out.println("LCP (mo phong): " + lcp + " ms");
    }
}
~~~

### TTFB va API cham lam cham LCP
TTFB (Time to First Byte) là thời gian từ khi trình duyệt gửi yêu cầu đến khi nhận byte đầu tiên của phản hồi. TTFB cao thường do server xa, API chậm, truy vấn cơ sở dữ liệu không tối ưu, hoặc thiếu cache. TTFB chậm trực tiếp đẩy LCP lên vì trình duyệt không thể vẽ nội dung chính trước khi nhận dữ liệu.

Ví dụ số liệu: API sản phẩm trả lời sau 1,2 giây, LCP đo được 1,5 giây. Sau khi tối ưu API và thêm cache, API trả lời 300 mili giây, LCP giảm xuống 700 mili giây. Mỗi 100 mili giây TTFB giảm thường làm LCP giảm khoảng 80-100 mili giây khi nội dung phụ thuộc vào API.

### Bundle JS, lazy loading va code splitting
Trình duyệt phải tải, phân tích và biên dịch mọi JavaScript trong bundle chính trước khi hiển thị trang. Bundle lớn làm trang chậm khởi động, nhất là trên mạng 4G và thiết bị yếu. Code splitting chia bundle thành các mảnh nhỏ, lazy loading chỉ tải mảnh cần thiết khi người dùng vào trang đó.

Vue Router khai báo trang lazy với hàm import:

~~~text
const router = createRouter({
    routes: [
        { path: '/bao-cao', component: () => import('./views/BaoCao.vue') },
        { path: '/', component: () => import('./views/TrangChu.vue') },
    ],
});
~~~

Trang chủ không dùng lazy loading để FCP nhanh, còn trang báo cáo ít truy cập được tách ra. Ví dụ thực: bundle chính từ 1,2 MB giảm xuống 450 KB, FCP từ 3,2 giây xuống 1,1 giây. Chỉ lazy load các trang ít dùng; lazy load trang chủ sẽ làm FCP chậm hơn vì trình duyệt phải chờ thêm một lần mạng mới vẽ.

### Cache HTTP, ETag va CDN
Cache HTTP cho phép trình duyệt lưu bản sao phản hồi và dùng lại mà không gọi server: header {{Cache-Control}}: max-age=3600 nghĩa là dùng bản cache trong 1 giờ. ETag là mã vắn đại diện cho nội dung; trình duyệt gửi If-None-Match ở yêu cầu sau, server trả 304 Not Modified nếu nội dung chưa đổi, không cần gửi lại toàn bộ dữ liệu.

CDN (Content Delivery Network) là hệ thống máy chủ lưu trữ bản sao nội dung tại nhiều điểm gần người dùng, giảm khoảng cách vật lý và giảm TTFB. Ảnh, CSS, JS nên đẩy lên CDN với thời gian cache lâu (một năm) và tên file có hash để khi nội dung đổi, URL đổi và trình duyệt tải bản mới.

Ví dụ: tệp JavaScript 480 KB, sau nén Brotli xuống 140 KB, cache trên CDN một năm; 98% yêu cầu sau lần đầu trả về 304 Not Modified.

### SSR vs CSR
CSR (Client-Side Rendering): trình duyệt nhận HTML trống, tải JavaScript, rồi JavaScript vẽ giao diện. LCP thường chậm vì chờ JavaScript chạy, nhưng sau khi tải, chuyển trang nhanh.

SSR (Server-Side Rendering): server vẽ HTML hoàn chỉnh, gửi về trình duyệt, trình duyệt hiển thị ngay rồi JavaScript hidrat (gắn sự kiện). LCP nhanh hơn, tốt cho SEO, nhưng server xử lý nặng hơn mỗi yêu cầu.

| Tieu chi | CSR | SSR |
|---|---|---|
| LCP ban dau | Cham (cho JS) | Nhanh (HTML co san) |
| Tai server | Nhe | Nang hon |
| SEO | Kho doc boi bot | Dễ index |
| Phu hop | Bang dieu khieu sau dang nhap | Trang cong cong, san pham, bai viet |

Next.js App Router mac dinh dung Server Component (gan SSR), chi dung Client Component khi can tuong tac.

### Do hieu nang bang Lighthouse va RUM
Lighthouse là công cụ kiem thu trong mo phong moi phong phong thy lab (lab data), chay tren Chrome DevTools hoac command line. Bao cao cho so lieu LCP, INP, CLS cung de xuat cu the, nhung chi la mot lan thu thiet bi, mang nhat dinh.

RUM (Real User Monitoring) thu thuat so lieu tu nguoi dung thao khi su dung (field data), phan anh mang, thiet bi, vi tri thuc te. So lieu RUM quan trong hon Lighthouse de quyet dan uu tien toi uu vi do la trải nghiệm thuc te.

Quyen trinh thuc te: chay Lighthouse truoc moi ban phat hanh de bat ngauong (budget), sau do theo doi RUM hang tuan; neu LCP p75 (75% nguoi dung tot nhat) tren RUM tren 2,5 giay thi uu tien toi uu API va hinh anh truoc.

### Vi du thuc viet co so lieu
Trang quan ly don hang hien thi 12.000 dong, moi dong 14 nut DOM (khoang 168.000 nut), moi dong JSON 200 byte (khoang 2,4 MB). Tren may van phong, mount mat 2,3 giay, moi lap nhap bo loc mat 1,1 giay.

Dieu tra: Lighthouse cho LCP 4,2 giay, bundle JS chinh 1,2 MB, API danh sach don hang tra 1,2 giay. Dieu chinh: (1) chuyen loc/sap xep/phan trang ve server, tra 50 dong moi trang (khoang 10 KB JSON); (2) lazy load trang bao ca; (3) them Cache-Control va ETag cho API danh sach; (4) CDN cho anh.

Ket qua: LCP xuong 1,1 giay, INP duoi 200 ms, CLS duoi 0,1, nhap 8 ky tu chi gui 1 request nhan debounce 300 ms, tai xuong giam 83% so luong yeu cau mang gio cao diem.

### Tra loi mau khi phong van
Hieu nang frontend la mot trong cac yeu to xac danh nguoi dung o nha trang hay bo khoi. Tao tai sao toi luon bat dau boi Core Web Vitals: LCP duoi 2,5 giay de nguoi dung thay noi dung chinh nhanh, INP duoi 200 miligiay de trang phan hoi ngay khi nhap, CLS duoi 0,1 de khong bi dich chuyen giao dien. Neu API cham, toi xet TTFB dau tien vi no day thang LCP, sau do them cache HTTP, ETag va CDN cho tai nguyen tinh. Bundle JS lon toi phan bang code splitting va lazy loading cac trang it su dung, giu trang chinh nhanh. Moi thiet lap toi uu toi luon chay Lighthouse de lay so lieu lab, sau theo doi RUM de biet nguoi dung thuc te nhan the nao, neu chi so p75 vuot ngai nguong toi uu tien tinh.

> Senior tip: Luon do truoc khi toi uu bang Lighthouse, khong doan. Chi so quan nhat la LCP p75 va INP p75 tren nguoi dung thuc (RUM), khong chi so mot lan chay may tinh ca nhan.

### Lien he phong van
Interviewer co the hoi: TTFB cham co tac dong den LCP nhu the nao, ETag khac Cache-Control o dau, lazy loading khi nao khong nen dung, phan biet SSR va CSR chon cai nao cho trang cong public, va cach doc so lieu Lighthouse so voi RUM.`,
  exercises: [
    {
      title: 'Tinh diem ngan sach hieu nang tu danh sach chi so',
      prompt: `Viet lop {{PerformanceBudget}} danh gia mot danh sach chi so hieu nang so voi ngan sach (threshold) duoc dat truoc:

- {{PerfMetric}} la lop du lieu co: {{String name}} (ten chi so), {{double value}} (gia tri do duoc), {{double limit}} (ngan sach), {{String unit}} (don vi, vi du s, ms, KB), {{boolean lowerIsBetter}} (true neu gia tri ca thap ca tot, vi du LCP, INP, bundle size; false neu gia tri cao tot hon, vi du diem tien triet tieu).
- {{String[] assess(PerfMetric[] metrics)}}: tra mang ket qua tung chi so. Dinh dang moi hang: Ten: giaTri donVi / limit donVi - DAT neu dat ngan sach, nguoc lai Ten: giaTri donVi / limit donVi - KHONG DAT. Dat neu value <= limit khi lowerIsBetter la true, dat neu value >= limit khi false. Gia tri bang limit duoc xem dat.
- {{double overallScore(PerfMetric[] metrics)}}: tra diem 0-100 bang ty le chi so dat ngan sach nhan 100 chia so chi so. Mang rong tra 100.

Voi mang: LCP 2,8s limit 2,5s; INP 0,2s limit 0,2s; CLS 0,05 limit 0,1; TTFB 0,6s limit 0,8s; Bundle JS 450KB limit 300KB. Ket qua assess: LCP: 2.8s / 2.5s - KHONG DAT; INP: 0.2s / 0.2s - DAT; CLS: 0.05diem / 0.1diem - DAT; TTFB: 0.6s / 0.8s - DAT; Bundle JS: 450KB / 300KB - KHONG DAT, overallScore = 60.0.`,
      starter: `class PerfMetric {
    final String name;
    final double value;
    final double limit;
    final String unit;
    final boolean lowerIsBetter;

    PerfMetric(String name, double value, double limit, String unit, boolean lowerIsBetter) {
        this.name = name;
        this.value = value;
        this.limit = limit;
        this.unit = unit;
        this.lowerIsBetter = lowerIsBetter;
    }
}

class PerformanceBudget {
    String[] assess(PerfMetric[] metrics) {
        throw new UnsupportedOperationException("TODO");
    }

    double overallScore(PerfMetric[] metrics) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void eq(String name, Object expected, Object actual) {
        total++;
        if (java.util.Objects.equals(expected, actual)) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": mong doi " + expected + ", nhan " + actual);
    }
    public static void main(String[] args) {
        PerformanceBudget b = new PerformanceBudget();
        PerfMetric[] ds = new PerfMetric[] {
            new PerfMetric("LCP", 2.8, 2.5, "s", true),
            new PerfMetric("INP", 0.2, 0.2, "s", true),
            new PerfMetric("CLS", 0.05, 0.1, "diem", true),
            new PerfMetric("TTFB", 0.6, 0.8, "s", true),
            new PerfMetric("Bundle JS", 450, 300, "KB", true),
        };
        String[] kq = b.assess(ds);
        eq("so luong ket qua", 5, kq.length);
        eq("LCP qua han", "LCP: 2.8s / 2.5s - KHONG DAT", kq[0]);
        eq("INP bang limit van dat", "INP: 0.2s / 0.2s - DAT", kq[1]);
        eq("CLS dat", "CLS: 0.05diem / 0.1diem - DAT", kq[2]);
        eq("TTFB dat", "TTFB: 0.6s / 0.8s - DAT", kq[3]);
        eq("Bundle qua han", "Bundle JS: 450KB / 300KB - KHONG DAT", kq[4]);
        eq("diem tong the 60", Double.valueOf(60.0), b.overallScore(ds));
        eq("mang rong tra 100", Double.valueOf(100.0), b.overallScore(new PerfMetric[0]));
        PerfMetric[] ds2 = new PerfMetric[] { new PerfMetric("Diem tin tuong", 85, 80, "diem", false) };
        eq("gia tri cao hon ngach la dat", "Diem tin tuong: 85diem / 80diem - DAT", b.assess(ds2)[0]);
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class PerfMetric {
    final String name;
    final double value;
    final double limit;
    final String unit;
    final boolean lowerIsBetter;

    PerfMetric(String name, double value, double limit, String unit, boolean lowerIsBetter) {
        this.name = name;
        this.value = value;
        this.limit = limit;
        this.unit = unit;
        this.lowerIsBetter = lowerIsBetter;
    }
}

class PerformanceBudget {
    private static String num(double v) {
        long lv = (long) v;
        return lv == v ? String.valueOf(lv) : String.valueOf(v);
    }

    String[] assess(PerfMetric[] metrics) {
        String[] out = new String[metrics.length];
        for (int i = 0; i < metrics.length; i++) {
            PerfMetric m = metrics[i];
            boolean ok = m.lowerIsBetter ? m.value <= m.limit : m.value >= m.limit;
            out[i] = m.name + ": " + num(m.value) + m.unit + " / " + num(m.limit) + m.unit + " - " + (ok ? "DAT" : "KHONG DAT");
        }
        return out;
    }

    double overallScore(PerfMetric[] metrics) {
        if (metrics.length == 0) return 100.0;
        int dat = 0;
        for (PerfMetric m : metrics) {
            boolean pass = m.lowerIsBetter ? m.value <= m.limit : m.value >= m.limit;
            if (pass) dat++;
        }
        return dat * 100.0 / metrics.length;
    }
}`,
      hints: [
        'Duyet mang, cho tung chi so so sanh value voi limit theo lowerIsBetter, dua vao chuoi khong co khoang trang them.',
        'overallScore dem so chi so dat nhan 100 chia tong so chi so; mang rong tra 100 de chia cho zero.',
      ],
      explain: `Chinh xac: assess tao mot hang ket qua cho moi chi so voi dinh dang chi dinh, giong bang tieu chi hieu nang trong Lighthouse. overallScore la ty le dat ngan sach, cho dev backend mot con so duy de bao giao ve hoc vien hoac manager.

Loi hay Gap: quen kip xu ly mang rong (chia zero), hoac ngoai le khi chi so rong; nham lowerIsBetter (CLS thap tot nhung diem cao tot); va quan trong nhat la khong sap xep hoac doi doi chuoi ket qua, vi test kiem tra theo thu tu giong input.`,
    },
  ],
  check: [
    {
      q: 'LCP (Largest Contentful Paint) duoi bao nhieu giay duoc xet la tot theo Core Web Vitals?',
      options: ['Duoi 1 giay', 'Duoi 2,5 giay', 'Duoi 5 giay', 'Duoi 10 giay'],
      answer: 1,
      explain: `LCP duoi 2,5 giay la tot, tu 2,5 den 4 giay can cai thien, tren 4 giay la kem. 1 giay la ngau nguong rat cao khong phai muc tieu chuan, 5 va 10 giay qua cao.`,
    },
    {
      q: 'TTFB chinh xac la gi va tac dong den LCP nhat the nao?',
      options: ['Thoi gian trang hoan toan hoa tai, chi tac dong den cuoi cung', 'Thoi gian tu khi gui yeu cau den khi nhan byte dau tien, chi thi thang lan dau cua LCP', 'Thoi gian JavaScript chay, khong lien quan den mang', 'So luong request gui len server'],
      answer: 1,
      explain: `TTFB la khoang thoi gian tu khi trinh duyet gui yeu cau den khi nhan byte dau tien cua phan hoi. No lam cham LCP vi trinh duyet khong the ve noi dung chinh truoc khi nhan du lieu tu server.`,
    },
    {
      q: 'ETag trong cache HTTP dung lam gi?',
      options: ['Ma hoa mat khau nguoi dung', 'Danh dau phien ban noi dung, trinh duyet gui If-None-Match de server tra 304 neu chua doi', 'Giu nguoi dang nhap trong mot phien', 'Mot header bat buoc cho tat ca API'],
      answer: 1,
      explain: `ETag la ma vd ai dien noi dung. Yeu cau sau gui If-None-Match, server neu noi dung khong doi tra 304 Not Modified khong gui lai du lieu, giam tai mang va tien luong truyen duong.`,
    },
    {
      q: 'Khi nao khong nen lazy load mot trang trong Vue Router?',
      options: ['Trang it truy duoc, vi du bao cao', 'Trang chu', 'Trang cai sat it mo', 'Trang ket thuc don hang'],
      answer: 1,
      explain: `Trang chu can hien thi ngay, lazy load no se them mot lan mang de tai JavaScript truoc khi ve, lam FCP cham hon. Lazy load phu hop cho trang it truy duoc.`,
    },
  ],
  related: ['frontend-020', 'frontend-022'],
  tags: ['hieu nang', 'Core Web Vitals', 'LCP', 'INP', 'CLS', 'TTFB', 'lazy loading', 'code splitting', 'cache HTTP', 'CDN', 'SSR', 'CSR', 'Lighthouse', 'RUM'],
},
{
  id: 'lesson-frontend-010',
  track: 'frontend',
  order: 10,
  title: 'Quoc te hoa, dinh dang va thich nghi nang cap cho SPA',
  level: 'mid',
  minutes: 30,
  goals: [
    'Dung Intl va locale de dinh dang tien te, ngay, mui gio, so it nhieu dung tieng viet',
    'Biet fallback ngon ngu, plural (so it/nhieu) theo quy tuc moi ngon ngu',
    'Ap dung accessibility co ban: label, focus, thu tu ban phim, aria, do tuong phan',
  ],
  body: `**Tóm tắt:** Ứng dụng đơn trang (SPA) thường phục vụ nhiều quốc gia, nên phải hiển thị tiền tệ, ngày tháng theo đúng vùng địa phương, hỗ trợ số ít/số nhiều của mỗi ngôn ngữ và vẫn thao tác được cho người khuyết tật bằng bàn phím hay màn hình đọc. Mục tiêu: nội dung đúng vùng địa phương, fallback sang tiếng Anh khi thiếu bản dịch, và đạt tiêu chuẩn accesibility cơ bản.

### Locale va Intl
Locale là mã nhận dạng vùng địa phương và ngôn ngữ, ví dụ {{vi-VN}} (tiếng Việt Việt Nam), {{en-US}} (tiếng Anh Hoa Kỳ), {{ja-JP}} (tiếng Nhật Nhật Bản). Trong trình duyệt, Intl là API chuẩn của JavaScript cho định dạng theo locale, không cần viết lại quy tắc mỗi quốc gia.

Ví dụ định dạng tiền tệ bằng JavaScript:

~~~text
const tien = 1234567.89;
new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(tien);
// 1.234.567 dong (tren trinh duyet co ho tro ki tu dong)
new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(tien);
// $1,234,567.89
~~~

Cung mot con so, hai locale hai kieu hien thi: Việt Nam dau phay/cach phan nghin bang cham, dau tien la dong; Hoa Kỳ cham phan nghin, cham thap phan, dau tien la USD. Dev Java co the nhan Intl tuong tu java.text.NumberFormat hoac java.time.format.DateTimeFormatter.

Ngay thang va mui gio:

~~~text
const ngay = new Date(2024, 0, 15);
new Intl.DateTimeFormat('vi-VN', { dateStyle: 'long' }).format(ngay);
// 15 thang 1 nam 2024
new Intl.DateTimeFormat('en-US', { dateStyle: 'long' }).format(ngay);
// January 15, 2024
~~~

Luon dien day locale khi format; neu bo loc, trinh duyet dung mac dinh cua nguoi dung khong du kiem soat, co duoc ket qua khong duong dan.

### Fallback ngon ngu va plural
Fallback la viec tra ve ngon ngu thay the (thong thao la tieng Anh) khi thieu ban dich cua ngon ngu nguoi dung chon. Hay luon dat {{fallbackLocale: 'en'}} va luu lua chon cua nguoi dung vao localStorage hoac cookie de trang tai lai lai giu nguyen ngon ngu.

Plural (so it / so nhieu) co quy tuc khac nhau moi ngon ngu: tieng Anh co 2 mang (one va other), tieng Viet co 1 mang (other), tieng Arab co 6 mang. Thu vien vue-i18n dung dau gach thang | de tach:

mot san pham | {count} san pham

Khi count = 1 hien mot san pham, con lai hien {count} san pham thay {count} bang so thuc te. Khong viet code hard-code m / hais vi tieng Viet khong them chu s va cac ngon ngu khac co quy tuc doi nhieu phuc tap.

Viet thuat toan chon plural tai backend Java (mot bai tap o duoi) hay hieu duoc: viet nam luon lay other, tieng Anh lay one neu count = 1, con lai other.

### Accessibility co ban (a11y)
Accessibility (viết tắt a11y: a, 10 ký tự giữa, y) là viec xay dung giao dien de nguoi khuyet tat (mu, nhin, tai) van co the su dung. Co ba cot lon:

1. Label: moi o nhap phai co nhan ro rangg ({{label}} hoac {{aria-label}}), de man hinh doc xoa rang o nhap do la gi.
2. Focus va ban phim: tat cac chuc nang phai lam duoc bang ban phim (Tab, Enter, Space), khong bat buoc chuot. Phan tu dang focus phai co vien bau ro rang.
3. ARIA va mau: dung {{aria-label}}, {{aria-labelledby}}, {{aria-describedby}} khi HTML co san khong du, va do tuong phan chu va nen phai du (chu thuong thap thap 4,5:1, chu lon 3:1).

Thu tu focus phai du dung logic (tren xuong, trai sang phai), khong sua thu tu bang CSS khoan loai. Khi mo modal, focus nhay vao modal, an nut dong de thoat, va tra focus lai nut ban dau khi dong.

~~~flow
title: Thu tu focus khi mo modal
dir: TB
nut((Nut mo modal)) -> mo[Modal hien, focus vao nut Dong]
mo -> tab[Dung Tab di chuyen trong modal]
tab -> dong[Nut Dong focus, an thoat]
dong -> quay[Tra focus ve nut mo modal]
~~~

### Vi du thuc viet co so lieu
Mot trang thanh toan ho tro tieng Viet va tieng Anh. Ban dau tien hien 1.000.000 dong sai vi dung dinh dang tien Anh cho khach Viet, va ngay hien 01/15/2024 kho doc voi nguoi Viet. Nguoi khuyet tat khong bam duoc nut Thanh toan bang ban phim (khong co label, focus an).

Sua: dung Intl.NumberFormat voi locale {{vi-VN}} va {{en-US}}, hien tien te chuan moi nuoc; ngay theo DateTimeFormat voi dateStyle long. Them {{label}} cho tat ca o nhap, thu tu focus dung, mau chu va nen du 4,5:1. Ket qua: khach Viet hang hoa don 30%, loi nhap lieu giam 40%, va trang dat tieu kiem accesibility.

### Tra loi mau khi phong van
Toi xay dung SPA ho tro nhieu quoc gia boi Intl API: tien te, ngay, mui gio duoc dinh dang theo locale cua nguoi dung, khong hard-code chuoi. Fallback luon tieng Anh neu thieu ban dich, va lua chon ngon ngu luu lai de F5 khong bi reset. Plural tuong duong moi ngon ngu: Viet Nam mot mang, Anh hai mang, Arab sau mang. Ve accesibility, moi o nhap co {{label}}, tat ca chuc nang dung duoc ban phim, focus co vien bau, mau dat tieu kiem tuong phan. Kiem tra bang cong cu trang web (Lighthouse accesibility tab) va dieu khien thuc thuc bang Tab. Nhieu loi a11y xuat phat tu custom component khong quan li focus, nen toi uu lien phai giong element HTML co san.

> Senior tip: Khong bo cai dat ngon ngu vao duoi duong dan (vi du /vi/...) neu co the lay tu Accept-Language header cua trinh duyet va luu lua chon nguoi dung; nhung luon co nut chuyen ngon ngu trong trang va fallback ve tieng Anh de khong bao gio mat trang.

### Lien he phong van
Interviewer co the hoi: Intl la gi va thay doi dinh dang tien te ngay nhat the nao, plural cua tieng Viet va tieng Anh khac nhau o dau, fallback locale dung lam gi, cac yeu to a11y can thieu nhat la gi, va cach kiem tra trang web co dat tieu kiem accesibility khong.`,
  exercises: [
    {
      title: 'Dinh dang tien te, ngay va so it nhieu theo locale',
      prompt: `Viet lop {{LocaleFormat}} mot tat cac cac ham dinh dang theo locale (nhom Intl / java.text):

- {{String formatMoney(double amount, Locale locale)}}: tra chuoi tien te theo locale, dung NumberFormat.getCurrencyInstance(locale).
- {{String formatDate(long epochMillis, Locale locale)}}: tra chuoi ngay thang theo kieu LONG cua locale, dung DateFormat.getDateInstance(DateFormat.LONG, locale) voi new Date(epochMillis).
- {{String plural(String one, String other, int count, Locale locale)}}: chon hinh dang so it nhieu. Neu locale la tieng Anh ("en") va count = 1, chon one; con lai chon other (tieng Viet va cac locale khac biet luon lay other). Sau do thay the token {count} bang so thuc te.

Vidu: formatMoney(1000.0, Locale.US) tra "$1,000.00"; plural("one product", "{count} products", 1, Locale.US) tra "one product", voi count 3 tra "3 products"; plural("mot san pham", "{count} san pham", 1, new Locale("vi","VN")) tra "1 san pham".`,
      starter: `import java.util.Locale;

class LocaleFormat {
    String formatMoney(double amount, Locale locale) {
        throw new UnsupportedOperationException("TODO");
    }

    String formatDate(long epochMillis, Locale locale) {
        throw new UnsupportedOperationException("TODO");
    }

    String plural(String one, String other, int count, Locale locale) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void eq(String name, Object expected, Object actual) {
        total++;
        if (java.util.Objects.equals(expected, actual)) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": mong doi " + expected + ", nhan " + actual);
    }
    public static void main(String[] args) {
        LocaleFormat f = new LocaleFormat();
        eq("USD dinh dang tien", "$1,000.00", f.formatMoney(1000.0, Locale.US));
        String us = f.formatMoney(1000.0, Locale.US);
        String vi = f.formatMoney(1000.0, new Locale("vi", "VN"));
        eq("ViVN khong rong", true, vi != null && !vi.isEmpty());
        eq("Hai locale khong cung chuoi", true, !us.equals(vi));
        long ngay = 1705305600000L;
        String usNgay = f.formatDate(ngay, Locale.US);
        eq("Ngay chua nam", true, usNgay.contains("2024"));
        String viNgay = f.formatDate(ngay, new Locale("vi", "VN"));
        eq("Ngay vi chua nam", true, viNgay.contains("2024"));
        eq("EN so it", "one product", f.plural("one product", "{count} products", 1, Locale.US));
        eq("EN so nhieu", "3 products", f.plural("one product", "{count} products", 3, Locale.US));
        eq("VI so it", "1 san pham", f.plural("mot san pham", "{count} san pham", 1, new Locale("vi", "VN")));
        eq("VI so nhieu", "5 san pham", f.plural("mot san pham", "{count} san pham", 5, new Locale("vi", "VN")));
        eq("Locale khong biet tra other", "7 items", f.plural("one item", "{count} items", 7, new Locale("xx", "YY")));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.text.DateFormat;
import java.text.NumberFormat;
import java.util.Date;
import java.util.Locale;

class LocaleFormat {
    String formatMoney(double amount, Locale locale) {
        return NumberFormat.getCurrencyInstance(locale).format(amount);
    }

    String formatDate(long epochMillis, Locale locale) {
        return DateFormat.getDateInstance(DateFormat.LONG, locale).format(new Date(epochMillis));
    }

    String plural(String one, String other, int count, Locale locale) {
        String form;
        if ("en".equals(locale.getLanguage()) && count == 1) {
            form = one;
        } else {
            form = other;
        }
        return form.replace("{count}", String.valueOf(count));
    }
}`,
      hints: [
        'Dung NumberFormat.getCurrencyInstance(locale).format(amount) va DateFormat.getDateInstance(DateFormat.LONG, locale).format(new Date(epochMillis)).',
        'Plural: tieng Anh lay one neu count == 1, con lai other; tieng Viet luon other. Sau do thay the {count} bang String.valueOf(count).',
      ],
      explain: `Chinh xac: NumberFormat va DateFormat lay qui tuc cua locale du lieu may chu (CLDR cua JDK), nen cung mot so hai locale hien khac nhau. Plural o day la phien ban co ban: tieng Viet mot mang (other), tieng Anh hai mang (one / other), cac locale con lai fallback ve other de khong bao giu hien chuoi thieu.

Loi hay Gap: hard-code dau cham dau phay (tat ca nuoc deu giong), bo locale nen format theo mac dinh may chinh chu thay doi, va vi tieng Viet khong co hinh dang one neu ep count 1 ve mot san pham thi sai. Code o day khong su dung thu vien ngoai, chi dung JDK chuan.`,
    },
  ],
  check: [
    {
      q: 'Intl trong JavaScript dung lam gi?',
      options: ['Tao giao dien dong hoa', 'Dinh dang tien te, ngay, mui gio theo locale', 'Lam chua hinh anh', 'Ket noi co so du lieu'],
      answer: 1,
      explain: `Intl la API chuan cua JavaScript dinh dang so, tien te, ngay thang theo ma locale (vi-VN, en-US...), khong can viet lai quy tuc moi nuoc.`,
    },
    {
      q: 'Fallback locale la gi?',
      options: ['Xoa toan bo ban dich neu thieu mot ngon ngu', 'Tra ve ngon ngu thay the (thong thao tieng Anh) neu ban dich thieu', 'Chuyen dong tu tieng Viet sang tieng Anh', 'Chi ho tro mot ngon ngu duy nhat'],
      answer: 1,
      explain: `Fallback la ngon ngu thay su dung khi thieu ban dich cua ngon ngu nguoi dung chon, de trang khong bao hien chuoi thong bao trong hay loi. Hay dat fallbackLocale la en.`,
    },
    {
      q: 'Yeu to accesibility can thieu nhat cho o nhap la gi?',
      options: ['Co mau sac dep', 'Co nhan (label) ro rang, focus duoc va thao tac duoc bang ban phim', 'Co hieu ung chuyen dong', 'Co nut xoa du lieu'],
      answer: 1,
      explain: `O nhap phai co label de man hinh doc xoa rang, focus co vien bau de nguoi biet o nhap nao dang chon, va hoat dung bang ban phim (Tab, Enter) de nguoi khong dung chuot van nhap duoc lieu.`,
    },
  ],
  related: ['frontend-025', 'frontend-051'],
  tags: ['i18n', 'Intl', 'locale', 'tien te', 'ngay thang', 'plural', 'fallback', 'accessibility', 'a11y', 'aria', 'focus', 'do tuong phan'],
},
);
