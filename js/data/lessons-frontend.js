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
);