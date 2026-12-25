/*
 * Topic frontend (Vue 3 / JavaScript / TypeScript cho dev Java fullstack). Schema: AGENTS.md muc 4.
 */
(window.QUESTIONS = window.QUESTIONS || []).push(
{
  id: 'frontend-001',
  topic: 'frontend',
  level: 'senior',
  q: 'JavaScript là single-threaded, event loop xử lý bất đồng bộ như thế nào? Phân biệt microtask (Promise) và macrotask (setTimeout).',
  a: `**Tóm tắt:** JavaScript chỉ chạy trên một luồng chính. Khi cần chờ (timer, mạng, I/O) công việc được đẩy vào hàng đợi, event loop lấy từng việc chạy xong rồi mới lấy việc tiếp theo. Microtask (Promise) được ưu tiên chạy trước macrotask (setTimeout, setInterval, sự kiện trình duyệt).

### Cơ chế bên trong, từng bước
1. JS đọc code trên luồng chính, chạy các dòng đồng bộ ngay lập tức.
2. Khi gặp setTimeout hay fetch, trình duyệt nhận yêu cầu, giải phóng luồng JS, và hẹn chạy callback sau khi xong.
3. Callback được đẩy vào hàng đợi macrotask.
4. Khi một Promise hoàn thành, callback .then được đẩy vào hàng đợi microtask.
5. Event loop: chạy xong task hiện tại -> lấy tất cả microtask chạy hết -> vẽ lại giao diện (nếu có) -> lấy một macrotask tiếp theo -> lặp lại.

Vì chỉ có 1 luồng, JS giống một trình xử lý đơn luồng trong Java (single-threaded Executor), nhưng không cần pool luồng.

### Ví dụ code
~~~text
console.log('A: đồng bộ');

setTimeout(function () {
  console.log('B: macrotask setTimeout');
}, 0);

Promise.resolve().then(function () {
  console.log('C: microtask Promise');
});

console.log('D: đồng bộ kết thúc');
~~~

Thứ tự in ra: A, D, C, B.
Giải thích: A và D chạy ngay. C là microtask, chạy sau D nhưng trước B. B là macrotask, chờ lượt sau của event loop.

### So sánh microtask và macrotask
| Thuộc tính | Microtask | Macrotask |
|---|---|---|
| Nguồn phổ biến | Promise.then, await, queueMicrotask | setTimeout, setInterval, sự kiện click, I/O |
| Khi chạy | Hết task hiện tại, trước khi vẽ lại giao diện | Mỗi lượt mới của event loop |
| Ưu tiên | Cao hơn macrotask | Thấp hơn microtask |

### Lỗi hay gặp
- Vòng microtask vô hạn: Promise liên tục tạo Promise mới làm event loop không kịp vẽ giao diện, trang treo.
- Đặt quá nhiều công việc nặng vào microtask làm giao diện bị chậm vì microtask chạy trước vẽ giao diện (giai đoạn vẽ lại chạy sau microtask, trước macrotask tiếp theo).

### Ví dụ đời thực
Một trang admin gọi API lấy danh sách đơn hàng (khoảng 5000 đơn). Code đặt xử lý render trong Promise.then (microtask) rồi tiếp tục đặt setTimeout (bị hẹn chạy như một macrotask). Kết quả: microtask chạy liên tục 1200 ms, người dùng không bấm nút được trong khoảng đó, cảm giác trang bị đơ.

### Trả lời mẫu khi phỏng vấn
JavaScript chạy trên một luồng duy nhất nên nó không đồng bộ bằng cách tạo thread mới như Java. Thay vào đó, các tác vụ cần chờ được nhường cho trình duyệt hoặc Node.js, và kết quả được đẩy về hàng đợi. Event loop là vòng lặp lấy từng tác vụ từ hàng đợi chạy xong rồi lấy tác vụ tiếp theo. Microtask, ví dụ callback của Promise, được ưu tiên chạy ngay sau task hiện tại và trước macrotask như setTimeout. Vì microtask chạy trước vẽ giao diện, quá nhiều microtask có thể làm giao diện bị đơ. Trong phỏng vấn tôi nhấn mạnh điểm này để tránh việc viết code chặn luồng chính.

> Senior tip: Tránh đặt xử lý nặng trong microtask. Nếu cần chạy lâu, hãy chia nhỏ hoặc dùng setTimeout để event loop có thời gian vẽ giao diện và đáp ứng nhập chuột.
`,
  tags: ['javascript', 'event-loop'],
  follow: ['Promise.all', 'queueMicrotask', 'requestAnimationFrame']
},
{
  id: 'frontend-002',
  topic: 'frontend',
  level: 'senior',
  q: 'async/await trong JavaScript hoạt động như thế nào và xử lý lỗi ra sao? So sánh với Java CompletableFuture.',
  a: `**Tóm tắt:** async/await là cú pháp làm việc với Promise nhẹ nhàng hơn. Hàm đánh dấu async luôn trả về một Promise; từ khóa await tạm dừng hàm nhưng không chặn luồng chính, và lỗi được bắt bằng try/catch tương tự Java.

### Cơ chế hoạt động
1. Hàm async chạy đến dòng đầu tiên chứa await, tạm dừng và trả về Promise ngay lập tức.
2. Trình duyệt tiếp tục chạy các tác vụ khác, luồng JS không bị treo.
3. Khi Promise được await hoàn thành, phần còn lại của hàm được xếp vào microtask để chạy tiếp.
4. Lỗi trong hàm async thành Promise bị từ chối (rejected), bắt bằng try/catch.

async/await không tạo luồng mới; nó chỉ viết lại luồng thực thi bằng Promise và microtask dễ hiểu hơn.

### So sánh với Java CompletableFuture
| Đặc điểm | JavaScript async/await | Java CompletableFuture |
|---|---|---|
| Luồng thực thi | 1 luồng chính, không chặn | Có thể dùng pool nhiều luồng |
| Cách chờ | await (dừng hàm, không chặn luồng) | .join()/.get() (chặn luồng gọi) |
| Xử lý lỗi | try/catch | exceptionally / handle |
| Chạy song song | Promise.all | allOf / thenCompose |

### Ví dụ code
~~~text
function layDuLieu(id) {
  return new Promise(function (resolve, reject) {
    setTimeout(function () {
      if (id > 0) resolve({ id: id, ten: 'San pham ' + id });
      else reject(new Error('ID khong hop le'));
    }, 100);
  });
}

async function hienThi(id) {
  try {
    var sp = await layDuLieu(id);
    console.log(sp.ten);
  } catch (loi) {
    console.log('Loi: ' + loi.message);
  }
}

hienThi(1);
hienThi(-1);
~~~

### Lỗi hay gặp
- Bỏ qua await làm hàm tiếp tục chạy trước khi dữ liệu đến, biến số nhận giá trị undefined.
- Gọi await tuần tự cho các API độc lập làm tổng thời gian chờ bằng tổng từng API, thay vì bằng API chậm nhất. Dùng Promise.all để chạy song song.
- Quên try/catch làm lỗi không được bắt, ứng dụng bị treo mà không báo sai.

### Ví dụ đời thực
Trang chi tiết sản phẩm gọi 3 API độc lập: thông tin sản phẩm (300 ms), đánh giá (200 ms), tồn kho (100 ms). Nếu await tuần tự, tổng là 600 ms. Dùng Promise.all, tổng là khoảng 300 ms (chậm nhất), giảm nửa thời gian chờ của người dùng.

### Trả lời mẫu khi phỏng vấn
async/await là cách viết Promise để đọc hơn. Một hàm async luôn trả về Promise, và await tạm dừng hàm tại chỗ đó đến khi Promise hoàn thành, nhưng không chặn luồng chính của trình duyệt. Lỗi được bắt bằng try/catch, giống Java. Nếu gọi nhiều API độc lập, nên dùng Promise.all thay vì await từng cái một, để không làm chậm giao diện. Tôi cũng luôn bọc await trong try/catch để xử lý lỗi mạng một cách nhất quán.

> Senior tip: await không chặn luồng, nhưng vẫn chỉ chạy trên 1 luồng. Công việc CPU nặng (ví dụ mã hóa hình ảnh lớn) vẫn nên chạy trong Web Worker để tránh làm đơ giao diện.
`,
  tags: ['javascript', 'async-await'],
  follow: ['Promise.all', 'retry', 'top-level await']
},
{
  id: 'frontend-003',
  topic: 'frontend',
  level: 'senior',
  q: 'Closure trong JavaScript là gì và this hoạt động như thế nào? So sánh với Java lambda.',
  a: `**Tóm tắt:** Closure là hàm nhúng giữ được biến của hàm cha ngay sau khi hàm cha đã chạy xong. Từ khóa this trong JavaScript được quyết định theo cách hàm được GỌI, không theo nơi hàm được KHAI BÁO, khác hoàn toàn với Java.

### Closure
Closure xuất hiện khi một hàm con được định nghĩa bên trong hàm và sử dụng biến của hàm. Hàm con "kết lại" biến đó, nên biến vẫn tồn tại ngay sau khi hàm cha hoàn thành.

Ví dụ Java lambda cũng bắt biến từ vùng không gian xung quanh, nhưng Java yêu cầu biến bắt phải là effectively final, trong khi closure JavaScript cho phép thay đổi biến đã bắt.

### this
- Hàm thường: this được gán khi gọi (ví dụ obj.method() thì this là obj).
- Hàm mũi tên (arrow function): không có this riêng, kế thừa this từ hàm bao quanh (lexical this), khác với lambda Java - Java lambda kế thừa this của class bao quanh, còn arrow function kế thừa this từ phạm vi từ vựng (có thể là function, không nhất thiết là class).
- Hàm xử lý sự kiện (click, v.v.) thường bị mất this nếu gán trực tiếp.

### Ví dụ code
~~~text
function taoBoDem() {
  var dem = 0; // biến được closure bỏ nhớ

  return function () {
    dem = dem + 1;
    console.log('Dem: ' + dem);
  };
}

var boDem = taoBoDem();
boDem(); // Dem: 1
boDem(); // Dem: 2

var obj = {
  ten: 'May chu A',
  inTen: function () {
    setTimeout(function () {
      console.log(this.ten); // this là window, không phải obj
    }, 100);
  },
  inTenDung: function () {
    var that = this; // lưu this trước
    setTimeout(function () {
      console.log(that.ten); // May chu A
    }, 100);
  },
  inTenArrow: function () {
    setTimeout(() => {
      console.log(this.ten); // May chu A, arrow lấy this từ ngoài
    }, 100);
  }
};

obj.inTen();
obj.inTenDung();
obj.inTenArrow();
~~~

### Lỗi hay gặp
- Gán hàm xử lý sự kiện trực tiếp (button.onclick = obj.inTen) làm this trở thành nút nhấn, không phải obj.
- Quên rằng var trong closure là biến tham chiếu, nhiều hàm closure chia cùng một biến nếu tạo trong vòng lặp (với let/const thì mỗi vòng lặp có binding riêng).

### Ví dụ đời thực
Một thành phần Vue hiển thị danh sách 1000 mục. Mỗi mục có nút xóa. Nếu gán hàm xóa mất this, bấm xóa bị lỗi 'Cannot read property of undefined' và toàn bộ danh sách không cập nhật được, ảnh hưởng trực tiếp người dùng.

### Trả lời mẫu khi phỏng vấn
Closure là hàm nhúng lại biến của hàm sau khi kết thúc, tương tự lambda Java bắt biến từ vùng ngoài, tuy nhiên Java yêu cầu biến bắt phải effectively final còn JavaScript cho phép thay đổi biến đã bắt. this trong JavaScript được quyết định lúc gọi hàm không lúc khai báo, nên gán hàm làm sự kiện hoặc truyền callback rất dễ mất this. Cách khắc phục phổ biến là dùng arrow function để kế thừa this từ hàm bao quanh, hoặc lưu this vào biến tạm trước khi truyền callback.

> Senior tip: Trong callback sự kiện DOM, hãy dùng arrow function hoặc gọi bind(this) lúc đăng ký sự kiện, để không để this tùy ý cách trình duyệt gọi hàm.
`,
  tags: ['javascript', 'closure'],
  follow: ['bind', 'arrow function', 'memory leak']
},
{
  id: 'frontend-004',
  topic: 'frontend',
  level: 'senior',
  q: 'Trong JavaScript, == và === khác nhau thế nào? So sánh object và mảng với tập hợp trong Java.',
  a: `**Tóm tắt:** == so sánh sau khi ép kiểu hai vế sang cùng kiểu, còn === so sánh trực tiếp không ép kiểu. Object và mảng trong JavaScript so sánh theo tham chiếu (không giống Java so sánh nội dung qua equals).

### == và ===
- ==: ép kiểu trước khi so sánh. Ví dụ '5' == 5 là đúng vì chuỗi '5' được ép thành số 5.
- ===: không ép kiểu, cả giá trị và kiểu phải khớp. '5' === 5 là sai.

### Object và mảng so sánh tham chiếu
Hai object hoặc hai mảng có nội dung giống nhau vẫn được coi là khác nhau nếu chúng là hai đối tượng riêng biệt trong bộ nhớ. Điều này khác Java, nơi List hay Map so sánh nội dung thông qua equals().

### Ví dụ code
~~~text
console.log('5' == 5); // true, ép kiểu
console.log('5' === 5); // false, không ép kiểu
console.log(null == undefined); // true
console.log(null === undefined); // false
console.log([] == []); // false, hai mảng khác nhau ở bộ nhớ
console.log({} == {}); // false, hai object khác nhau

var a = { id: 1 };
var b = a; // cùng tham chiếu
console.log(a == b); // true
console.log(a === b); // true
~~~

### So sánh với Java
| Hành vi | JavaScript | Java |
|---|---|---|
| So sánh giá trị nguyên thủy | === so sánh trực tiếp | == cho nguyên thủy |
| Ép kiểu | == ép kiểu tự động | Không ép kiểu tự động cho == |
| So sánh object/mảng | Tham chiếu (khác nếu khác đối tượng) | equals() so sánh nội dung |

### Lỗi hay gặp
- Dùng == kiểm tra dữ liệu từ input (chuỗi) với số, gây sai lệch nhập liệu.
- So sánh hai mảng bằng === mong đợi nội dung giống nhau, nhưng kết quả luôn sai vì so sánh tham chiếu. Phải duyệt từng phần tử.

### Ví dụ đời thực
Form nhập số lượng sản phẩm. Code viết if (soLuong == 0) nhưng soLuong là chuỗi '0' từ ô input. Với ==, '0' == 0 là đúng nên vẫn chạy. Tuy nhiên đây là thói quen xấu: nên parse sang số trước rồi mới so sánh bằng ===. Nếu dùng if (soLuong === 0) mà quên parse, chuỗi '0' sẽ khác số 0, gây sai logic kiểm tra tồn kho.

### Trả lời mẫu khi phỏng vấn
Toán tử == sẽ ép kiểu hai vế sang cùng kiểu trước khi so sánh, nên '5' == 5 trả về đúng. Toán tử === không ép kiểu, cả giá trị và kiểu phải giống nhau nên '5' === 5 trả về sai. Object và mảng trong JavaScript được so sánh theo tham chiếu: hai object có nội dung giống nhau vẫn khác nhau nếu là hai đối tượng riêng biệt trong bộ nhớ. Điều này khác Java, trong List và Map dùng equals() để so sánh nội dung. Do đó, khi làm việc với dữ liệu từ form hoặc API, tôi luôn dùng === và so sánh đối tượng theo từng trường thay vì so sánh đối tượng trực tiếp.

> Senior tip: Luôn dùng === trong code production. Ép kiểu ngầm của == là nguồn lỗi khó phát hiện, đặc biệt khi dữ liệu từ input luôn là chuỗi.
`,
  tags: ['javascript', 'equality'],
  follow: ['Object.is', 'deep compare', 'Map Set']
},
{
  id: 'frontend-005',
  topic: 'frontend',
  level: 'lead',
  q: 'ES Modules và bundler (như Vite) hoạt động như thế nào ở mức khái niệm? Khi nào cần bundler?',
  a: `**Tóm tắt:** ES Modules là chuẩn module của JavaScript dùng import/export để chia code thành các tập tin nhỏ. Bundler (như Vite) gộp các tập tin này thành ít tập tin lớn hơn để trình duyệt tải nhanh hơn, và chỉ cần khi ứng dụng lớn hoặc cần tối ưu tải.

### ES Modules
- Mỗi tập tin là một module, có phạm vi biến riêng, không bị đụng độ tên toàn cục.
- Xuất bằng export, nhập bằng import. Trình duyệt phân tích câu lệnh import để xây dựng đồ thị module (module graph) và tải đúng thứ tự cần thiết.

### Bundler (Vite)
- Đọc file nhập vào, theo dõi các câu lệnh import, gộp tất thành một hoặc ít tập tin JavaScript.
- Vite ở chế độ phát triển không gộp toàn bộ ứng dụng, mà phục vụ từng module riêng lẻ, nên khởi động nhanh và hỗ trợ HMR (thay đổi module không tải lại trang).
- Khi build cho production, Vite gộp, loại bỏ code không dùng (tree-shaking), và chia nhỏ tập tin (code-splitting) để trình duyệt chỉ tải phần cần thiết.

### Khi nào cần bundler
- Ứng dụng chỉ có ít tập tin: có thể chạy thô trên trình duyệt hiện nay, không cần bundler.
- Ứng dụng lớn, nhiều thư viện ngoài, cần tối ưu kích thước và tốc độ tải: cần bundler.

### Ví dụ code
~~~text
// math.js
export function cong(a, b) {
  return a + b;
}

// app.js
import { cong } from './math.js';

console.log('Tong: ' + cong(2, 3));
~~~

Trình duyệt tải math.js trước, rồi mới chạy app.js vì app.js phụ thuộc vào math.js.

### Lỗi hay gặp
- Quên thêm type="module" vào thẻ script làm trình duyệt không hiểu import/export.
- Import từ đường dẫn sai hoặc thiếu ./ làm trình duyệt tìm module tại gốc trang thay cùng thư mục.
- Dùng biến toàn cục chia sẻ giữa các module làm code khó bảo trì và dễ bị ghi đè.

### Ví dụ đời thực
Một trang quản lý kho hàng có 200 tập tin JavaScript. Nếu không gộp, trình duyệt phải gửi 200 yêu cầu HTTP, mỗi yêu cầu tầm 50 ms, tổng 10 giây chỉ để tải code. Dùng Vite gộp thành 3 tập tin, tổng dung lượng 250 KB sau nén, thời gian tải giảm xuống dưới 1 giây trên mạng 4G.

### Trả lời mẫu khi phỏng vấn
ES Modules là tiêu chuẩn chia code JavaScript thành các tập tin riêng biệt bằng import và export. Mỗi module có biến riêng, không bị xung đột tên toàn cục. Bundler như Vite đọc đồ thị import, gộp các tập tin lại, và cho phát triển nhanh nhờ phục vụ từng module thay vì gộp toàn bộ ứng dụng. Khi build cho sản phẩm, Vite loại bỏ code không dùng và chia nhỏ tập tin để trình duyệt chỉ tải phần cần thiết. Ứng dụng nhỏ chỉ có ít tập tin có thể bỏ qua bundler; ứng dụng lớn thì cần bundler để tối ưu kích thước và tốc độ tải.

> Senior tip: Ở chế độ phát triển, Vite không gộp toàn bộ ứng dụng nên khởi động gần như ngay lập tức, nhưng luôn kiểm tra bản build production vì tree-shaking có thể loại bỏ code bạn còn cho đang sử dụng.
`,
  tags: ['javascript', 'esm', 'vite'],
  follow: ['code splitting', 'HMR', 'import maps']
},
{
  id: 'frontend-006',
  topic: 'frontend',
  level: 'senior',
  q: 'Vue 3 dùng ref và reactive để làm phản ứng dữ liệu như thế nào? Những khác biệt cơ bản giữa hai cách này là gì?',
  a: `**Tóm tắt:** Vue 3 có hệ thống phản ứng (reactivity system) tự động theo dõi dữ liệu và cập nhật giao diện khi dữ liệu thay đổi. ref dùng để gói giá trị nguyên thủy thành đối tượng phản ứng, reactive dùng để biến toàn bộ object thành đối tượng phản ứng; hai cách đều được xây dựng trên Proxy của JavaScript.

### Cơ chế bên trong, từng bước
Vue 3 gói dữ liệu vào một Proxy, đối tượng đặc biệt của JavaScript có thể bắt mọi lần đọc và ghi thuộc tính.
1. Khi bạn tạo ref(0) hoặc reactive({ soLuong: 0 }), Vue gói dữ liệu vào Proxy.
2. Lúc component hiển thị template, Vue đọc các thuộc tính dữ liệu. Proxy ghi nhận: "component này đang sử dụng thuộc tính soLuong".
3. Khi bạn thay đổi dữ liệu (soLuong = 5), Proxy bắt sự kiện ghi, tìm ra các component phụ thuộc và yêu cầu chúng hiển thị lại.
4. Vue chỉ vẽ lại những phần giao diện thực sự thay đổi, không vẽ lại toàn bộ trang.

Vì Proxy là cơ chế có sẵn trong JavaScript, Vue không cần quét lại toàn bộ dữ liệu để biết cái gì thay đổi, nên hiệu năng cao.

### ref và reactive khác nhau ở đâu
| Đặc điểm | ref | reactive |
|---|---|---|
| Dùng cho | Giá trị nguyên thủy (số, chuỗi, boolean) và object | Chỉ dùng cho object |
| Cách truy cập trong script | Phải dùng .value (ví dụ dem.value) | Truy cập trực tiếp (ví dụ state.soLuong) |
| Cách truy cập trong template | Không cần .value (viết dem) | Không cần .value |
| Tạo mới | ref(0), ref({ ten: 'A' }) | reactive({ soLuong: 0 }) |

### Ví dụ code
~~~text
import { ref, reactive } from 'vue';

// ref: gói giá trị vào đối tượng { value: ... }
var dem = ref(0);
console.log('Số hiện tại: ' + dem.value); // 0
dem.value = dem.value + 1;

// reactive: biến toàn bộ object thành phản ứng
var state = reactive({ ten: 'Máy chủ A', soLuong: 0 });
console.log('Tên: ' + state.ten);
state.soLuong = state.soLuong + 1;
~~~

Trong template của Vue, bạn viết dem (không cần .value) và state.soLuong, Vue tự động bổ sung .value khi cần.

### Lỗi hay gặp
- Thêm hoặc xóa thuộc tính mới vào đối tượng reactive sau khi tạo vẫn phản ứng được (Vue 3 dùng Proxy, khác Vue 2 cần Vue.set). Lỗi thường gặp là destructuring reactive object (var { a } = state) hoặc dùng spread ({...state}) làm mất bảo bóc Proxy, biến kết quả không còn phản ứng.
- Gán lại toàn bộ object cho reactive (state = newState) làm mất phản ứng vì biến trong template vẫn trỏ đến object cũ. Cần mutate các thuộc tính thay vì gán mới, hoặc dùng ref chứa object.
- Dùng .value ở trong template (viết dem.value) sẽ hiển thị undefined vì dem đã được auto-unwrap, chỉ dùng .value ở trong script.

### Ví dụ đời thực
Trang danh sách đơn hàng hiển thị tổng số đơn (1000 đơn). Kết thúc một đơn, cộng thêm 1 vào dem.value. Vue cập nhật ngay số hiển thị từ 1000 sang 1001, không cần tải lại trang. Nếu bạn dùng biến thường không có ref, số hiển thị được cập nhật trong bộ nhớ nhưng giao diện vẫn cũ, người dùng thấy dữ liệu sai.

### Trả lời mẫu khi phỏng vấn
Vue 3 sử dụng Proxy để bảo bọc dữ liệu và bắt mọi lần đọc, ghi thuộc tính. ref gói một giá trị thành đối tượng có thuộc tính value, phù hợp cho giá trị nguyên thủy. reactive biến toàn bộ object thành phản ứng, truy cập trực tiếp. Khi dữ liệu thay đổi, Proxy biết thành phần nào sử dụng dữ liệu đó và chỉ cập nhật phần giao diện liên quan. Tôi luôn dùng ref cho giá trị đơn lẻ, reactive cho bộ dữ liệu liên quan nhau, và bổ sung .value ở script nhưng không viết .value ở template.

> Senior tip: Với Vue 3, có thể thêm thuộc tính mới vào object reactive sau khi tạo và vẫn phản ứng được nhờ Proxy; tránh destructuring hoặc spread vì làm mất Proxy.`,
  tags: ['vue3', 'reactivity', 'ref', 'reactive'],
  follow: ['Proxy', 'ref vs reactive', 'computed'],
},
{
  id: 'frontend-007',
  topic: 'frontend',
  level: 'senior',
  q: 'Composition API và Options API trong Vue 3 khác nhau như thế nào? Khi nào nên dùng cái nào?',
  a: `**Tóm tắt:** Options API tổ chức component theo nhóm tùy chọn (data, methods, computed, mounted...), Composition API nhóm theo tính năng (feature) dùng setup() và ref/reactive. Composition API phù hợp hơn cho component lớn và truyền dụng logic qua composable.

### Cơ chế hoạt động
Options API: Vue tự kết nối các tùy chọn theo tên. Component được chia thành các nhóm phân loại, viết ở nhiều khoảng khác nhau trong cùng một file.
Composition API: tất cả logic viết trong setup(), trả về một đối tượng để template truy cập. Vue chạy setup() một lần khi component tạo ra, lấy kết quả trả về hiển thị.

### Ví dụ code
~~~text
// Options API
export default {
  data() { return { dem: 0 }; },
  methods: { tang() { this.dem = this.dem + 1; } },
  mounted() { console.log('Đã khởi tạo'); }
};

// Composition API
import { ref, onMounted } from 'vue';
export default {
  setup() {
    var dem = ref(0);
    function tang() { dem.value = dem.value + 1; }
    onMounted(function () { console.log('Đã khởi tạo'); });
    return { dem, tang };
  }
};
~~~

### Bảng so sánh
| Đặc điểm | Options API | Composition API |
|---|---|---|
| Tổ chức | Theo loại (data, methods...) | Theo tính năng (feature) |
| Phù hợp | Component nhỏ, đơn giản | Component lớn, phức tạp |
| Truyền dụng logic | Không dễ, phải mixin | Dễ qua composable |
| TypeScript | Hỗ trợ hạn chế | Hỗ trợ tốt |

### Lỗi hay gặp
- Viết setup() quá dài, không chia thành composable, component khó đọc và bảo trì.
- Quên trả về ref/reactive từ setup() làm template không truy cập được.
- Dùng this trong setup() (this không có ý nghĩa ở đây), phải trả về biến cần thiết.

### Ví dụ đời thực
Một trang quản lý đơn hàng có 800 dòng code. Với Options API, logic lấy đơn hàng, lọc đơn hàng, tính tổng tiền nằm ở nhiều khoảng (data, methods, computed), sửa lỗi khó tìm. Với Composition API, bạn viết composable useDonHang() gồm tất cả logic liên quan đến đơn hàng, component gọn hơn ít dòng, sửa lỗi và thêm tính năng mới nhanh hơn.

### Trả lời mẫu khi phỏng vấn
Options API sắp xếp code theo loại tùy chọn như data, methods, computed, mounted, phù hợp với component nhỏ. Composition API viết tất cả logic trong setup(), nhóm theo tính năng, trả về đối tượng để template sử dụng, phù hợp với component lớn và truyền dụng logic qua composable. Nếu component có dưới 100 dòng, Options API đủ dùng; nếu component lớn hoặc cần chia logic nhiều trang sử dụng, chọn Composition API. Tôi luôn chia setup() thành các composable nhỏ để component gọn gàng và dễ kiểm thử.

> Senior tip: Chọn một cách và duy trì nhất quán trong toàn dự án. Trộn lẫn Options API và Composition API trong cùng một component làm code khó đọc và khó bảo trì.`,
  tags: ['vue3', 'composition-api', 'options-api'],
  follow: ['composable', 'setup()', 'mixin'],
},
{
  id: 'frontend-008',
  topic: 'frontend',
  level: 'mid',
  q: 'computed và watch trong Vue 3 khác nhau như thế nào? Khi nào nên dùng computed, khi nào nên dùng watch?',
  a: `**Tóm tắt:** computed tính toán giá trị mới dựa trên các giá trị khác và lưu kết quả (cache), watch theo dõi sự thay đổi để thực hiện tác vụ phụ (side effect) như gọi API. computed dùng khi cần giá trị đã xử lý, watch dùng khi cần phản ứng với sự thay đổi.

### Cơ chế hoạt động
computed: phụ thuộc vào ref/reactive, chỉ tính lại khi giá trị phụ thuộc thay đổi, lưu kết quả lại nếu không có gì thay đổi. Như một biến tiền tính toán trong Java.
watch: chạy callback khi giá trị thay đổi, phù hợp cho tác vụ phụ (gọi API, lưu localStorage, thêm sự kiện). Không lưu kết quả, chỉ thực hiện hành động.

### Ví dụ code
~~~text
import { ref, computed, watch } from 'vue';

export default {
  setup() {
    var soLuong = ref(0);
    var donGia = ref(10000);

    // computed: tiền tố tiền hàng, chỉ tính lại khi soLuong hoặc donGia thay đổi
    var thanhTien = computed(function () {
      return soLuong.value * donGia.value;
    });

    // watch: gửi thông báo khi thành tiền thay đổi quá 1 triệu
    watch(thanhTien, function (moi, cu) {
      if (moi > 1000000) {
        console.log('Thành tiền quá 1 triệu: ' + moi);
      }
    });

    return { soLuong, donGia, thanhTien };
  }
};
~~~

### Bảng so sánh
| Đặc điểm | computed | watch |
|---|---|---|
| Mục đích | Tính giá trị đã xử lý | Thực hiện tác vụ phụ |
| Lưu kết quả | Có (cache) | Không |
| Chạy khi | Phụ thuộc thay đổi | Giá trị theo dõi thay đổi |
| Trả về | Giá trị | Không trả về (chạy hàm) |
| Ví dụ | Tính tổng tiền | Gửi thông báo, gọi API |

### Lỗi hay gặp
- Dùng watch để tính toán giá trị có thể dùng computed (không cần cache, code phức tạp hơn cần thiết).
- Quên dọn dẹp side effect trong watch (ví dụ hủy request API khi component bị xoá), làm lọt request và mất bộ nhớ.
- Dùng watch với giá trị không thay đổi, callback chạy lần đầu tiên luôn (nếu có immediate: true).

### Ví dụ đời thực
Trang tìm kiếm sản phẩm. Người dùng nhập từ khóa ở ô nhập. Bạn dùng watch theo dõi từ khóa, mỗi lần nhập gọi API tìm kiếm sau 300 mili-giây (debounce). Nếu dùng computed, API sẽ được gọi mỗi lần tiền tố tiền thành tiền được tính lại, không có nghĩa vì computed không làm side effect. Kết quả: danh sách sản phẩm cập nhật đúng lúc người dùng dừng nhập, không làm trễ trang.

### Trả lời mẫu khi phỏng vấn
computed tính toán giá trị mới dựa trên các giá trị khác và lưu kết quả, chỉ tính lại khi dữ liệu nhập thay đổi, thích hợp tính tổng tiền, lọc danh sách. watch theo dõi sự thay đổi để thực hiện tác vụ phụ như gọi API, gửi thông báo, lưu localStorage. Tôi dùng computed khi cần một giá trị đã xử lý, và dùng watch khi cần phản ứng với sự thay đổi để làm một hành động nào đó. Với tìm kiếm, tôi dùng watch với debounce để không gọi API quá nhiều lần.

> Senior tip: Luôn ưu tiên computed nếu chỉ cần giá trị đã xử lý, chỉ dùng watch khi cần side effect. Nếu gọi API trong watch, hãy dùng debounce và hủy request cũ khi component bị xoá để không làm lọt request và mất bộ nhớ.`,
  tags: ['vue3', 'computed', 'watch'],
  follow: ['debounce', 'immediate', 'deep watch'],
},
{
  id: 'frontend-009',
  topic: 'frontend',
  level: 'senior',
  q: 'Props, emit và v-model trong Vue 3 hoạt động như thế nào? Phân biệt truyền dữ liệu một chiều và hai chiều.',
  a: `**Tóm tắt:** Props truyền dữ liệu từ component cha sang component con, emit gửi sự kiện từ con lên cha, v-model là cách ngắn gọn để hai chiều liên kết dữ liệu giữa cha và con. Props là một chiều (cha -> con), emit là chiều ngược (con -> cha), v-model gộp hai chiều lại.

### Cơ chế hoạt động
Props: cha gõ thuộc tính xuống con, con chỉ đọc, không sửa props trực tiếp (Vue báo lỗi nếu sửa).
Emit: con gọi emit('ten-su-kien', giaTri) để thông báo lên cha, cha lắng nghe và cập nhật state của mình.
v-model: kết hợp props + emit. <con v-model="giaTri" /> tương đương <con :model-value="giaTri" @update:modelValue="giaTri = $event" />.

### Ví dụ code
~~~text
// Component con: ModalChinhSua.vue
export default {
  props: ['modelValue'],
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    function capNhat(moi) {
      emit('update:modelValue', moi);
    }
    return { capNhat };
  }
};

// Template con
// <input :value="modelValue" @input="capNhat($event.target.value)" />

// Component cha
export default {
  setup() {
    var ten = ref('Nguyen Van A');
    return { ten };
  }
};

// Template cha
// <ModalChinhSua v-model="ten" />
~~~

### Bảng so sánh
| Cách | Hướng | Dùng để |
|---|---|---|
| Props | Cha -> con | Truyền dữ liệu xuống con |
| Emit | Con -> cha | Thông báo sự kiện lên cha |
| v-model | Hai chiều | Liên kết dữ liệu hai chiều |

### Lỗi hay gặp
- Sửa props trực tiếp trong component con, Vue báo lỗi và dữ liệu không cập nhật đúng.
- Quên emit làm cha không biết state đã thay đổi, giao diện không cập nhật.
- Dùng v-model nhiều thuộc tính (v-model:ten, v-model:tuoi) nhưng quên khai báo emits cho mỗi thuộc tính.

### Ví dụ đời thực
Một form chỉnh sửa thông tin người dùng ở modal. Cha mở modal và dùng v-model="thongTinNguoiDung". Con hiển thị ô nhập, người dùng sửa tên, con emit 'update:modelValue' với giá trị mới, cha cập nhật thongTinNguoiDung. Lưu thành công, gửi API cập nhật. Nếu quên emit, người dùng sửa tên nhưng form vẫn hiện tên cũ, nghĩ app bị lỗi.

### Trả lời mẫu khi phỏng vấn
Props truyền dữ liệu từ cha xuống con, con chỉ đọc không sửa trực tiếp. Emit gửi sự kiện từ con lên để cha biết state đã thay đổi. v-model gộp hai chiều, tương đương props modelValue và sự kiện update:modelValue. Tôi dùng props để cấu hình con, emit để con báo lỗi thành công, v-model cho form hai chiều. Luôn khai báo emits cho mỗi sự kiện con gửi lên để Vue kiểm tra đúng.

> Senior tip: Nếu cần nhiều thuộc tính hai chiều, dùng v-model:ten, v-model:tuoi (mỗi tên dùng prop tương ứng và sự kiện update:<tên>). Không sửa props trong con, luôn emit để cha cập nhật, tránh dữ liệu không đồng bộ giữa các component.`,
  tags: ['vue3', 'props', 'emit', 'v-model'],
  follow: ['v-model', 'emits', 'provide/inject'],
},
{
  id: 'frontend-010',
  topic: 'frontend',
  level: 'lead',
  q: 'Pinia quản lý state trong Vue 3 như thế nào? Khác biệt giữa Pinia và Vuex là gì?',
  a: `**Tóm tắt:** Pinia là thư viện quản lý state chính thức của Vue 3, lưu trạng thái chung cho toàn bộ ứng dụng. Store chứa state (dữ liệu), getter (tính toán từ state), action (thay đổi state, có thể bất đồng bộ gọi API). Các component truy cập và cập nhật dữ liệu chung qua store.

### Cơ chế hoạt động
Pinia tạo store lưu state ở một nơi trung gian. Mọi component cùng store cùng thấy thay đổi nhau.
- state: dữ liệu chung (ví danh sách đơn hàng, thông tin người dùng đăng nhập).
- getter: tính toán từ state (giống computed), ví tổng số đơn hàng.
- action: thay đổi state, có thể gọi API bất đồng bộ, ví thêm đơn hàng, cập nhật thông tin.
Component gọi action, state thay đổi, tất cả component dùng store cập nhật lại giao diện.

### Ví dụ code
~~~text
import { defineStore } from 'pinia';

export const useDonHangStore = defineStore('donhang', {
  state: () => ({
    danhSach: [],
    tong: 0
  }),
  getters: {
    soLuongDon: (state) => state.danhSach.length
  },
  actions: {
    async layDanhSach() {
      var kq = await fetch('/api/don-hang');
      this.danhSach = await kq.json();
      this.tong = this.danhSach.length;
    },
    themDon(don) {
      this.danhSach.push(don);
      this.tong = this.danhSach.length;
    }
  }
});

// Dùng trong component
import { useDonHangStore } from '@/stores/donhang';
export default {
  setup() {
    var store = useDonHangStore();
    console.log('Tổng đơn: ' + store.tong);
    return { store };
  }
};
~~~

### Bảng so sánh Pinia và Vuex
| Đặc điểm | Pinia | Vuex |
|---|---|---|
| Store | Nhiều store, tên khác nhau | Một store trung tâm |
| Action | Có thể gọi API bất đồng bộ, dùng this để thay đổi state | Mutation đồng bộ; action có thể bất đồng bộ và commit mutation |
| TypeScript | Hỗ trợ tốt | Hỗ trợ tốt nhưng phức tạp hơn |
| Trạng thái | Chính thức Vue 3 | Đã giữ nguyên, không phát triển thêm |

### Lỗi hay gặp
- Thực hiện side effect (gọi API) trực tiếp trong component thay vì action, component khó kiểm thử và dính chéo.
- Lưu dữ liệu quá lớn vào store (ví danh sách 10000 bản ghi) làm hiệu năng giảm, chỉ lưu dữ liệu thực sự chung.

### Ví dụ đời thực
Một trang mua sách online có giỏ hàng. Người dùng thêm sách ở trang chi tiết, giỏ hàng ở header cập nhật luôn luôn. Pinia lưu giỏ hàng ở store chung, tất cả component thấy giỏ hàng hết số lượng sách. Sau 3 tháng, tổng số lượt thêm vào giỏ tăng lên 20000 đơn, trang hoạt động ổn định, không bị mất dữ liệu giỏ hàng khi chuyển trang.

### Trả lời mẫu khi phỏng vấn
Pinia là thư viện quản lý state chính thức của Vue 3, lưu trạng thái chung cho toàn ứng dụng. Store chứa state dữ liệu, getter tính toán từ state, action thay đổi state và có thể gọi API bất đồng bộ. Các component cùng store thấy thông tin nhau, cập nhật giao diện khi state thay đổi. Pinia khác Vuex ở chỗ cho phép nhiều store, hỗ trợ action bất đồng bộ có bản, và được ưu tiên cho Vue 3. Tôi dùng Pinia cho dữ liệu chung như thông tin người dùng, giỏ hàng, danh sách đơn hàng.

> Senior tip: Chia store theo tính năng (donhang, nguoidung, giohang) thay vì một store to. Chỉ lưu dữ liệu thực sự chung vào store, dữ liệu của một component lưu ở component. Khi gọi API trong action, luôn bắt lỗi và hiển thị thông báo người dùng hiểu được.`,
  tags: ['vue3', 'pinia', 'state-management', 'vuex'],
  follow: ['store', 'getter', 'action', 'vuex vs pinia']
},
{
  id: 'frontend-011',
  topic: 'frontend',
  level: 'senior',
  q: 'Vòng đời component trong Vue 3 (onMounted, onUnmounted, onUpdated...) hoạt động như thế nào? So sánh với lifecycle class component trong React hoặc @PostConstruct/@PreDestroy trong Spring.',
  a: `**Tóm tắt:** Vue 3 cung cấp các hook vòng đời trong Composition API (onMounted, onUnmounted, onUpdated, onBeforeMount, onBeforeUnmounted...) để chạy code tại các thời điểm chính xác của component. Giống @PostConstruct/@PreDestroy trong Spring, nhưng chạy trên luồng UI và gắn liền với việc render.
 
### Các hook chính và thứ tự chạy
1. onBeforeMount: chạy ngay trước component được gắn vào DOM, dữ liệu đã sẵn sàng nhưng DOM chưa có.
2. onMounted: chạy sau khi component đã có trong DOM, đây là lúc thường gọi API, thêm sự kiện DOM, khởi tạo thư viện thứ ba.
3. onBeforeUpdate: chạy khi dữ liệu thay đổi, trước khi DOM được cập nhật.
4. onUpdated: chạy sau khi DOM đã cập nhật xong do dữ liệu thay đổi.
5. onBeforeUnmount: chạy trước khi component bị xoá khỏi DOM, dùng để dọn dẹp (hủy timer, hủy đăng ký sự kiện, hủy WebSocket).
6. onUnmounted: chạy sau khi component đã bị xoá hoàn toàn.
 
### So sánh với Spring và React
| Đặc điểm | Vue 3 (Composition API) | Spring Bean | React Class Component |
|---|---|---|---|
| Khởi tạo | onMounted | @PostConstruct | componentDidMount |
| Hủy | onUnmounted | @PreDestroy | componentWillUnmount |
| Cập nhật | onUpdated | Không có khái niệm tương đương | componentDidUpdate |
| Phạm vi | Component UI | Bean toàn ứng dụng | Component UI |
 
### Ví dụ code
~~~text
import { ref, onMounted, onUnmounted, onUpdated } from 'vue';
 
export default {
  setup() {
    var thoiGian = ref(0);
    var timerId = null;
 
    onMounted(function () {
      console.log('Component đã gắn vào DOM');
      timerId = setInterval(function () {
        thoiGian.value = thoiGian.value + 1;
      }, 1000);
    });
 
    onUnmounted(function () {
      console.log('Component sắp bị xoá, dọn dẹp timer');
      clearInterval(timerId);
    });
 
    onUpdated(function () {
      console.log('DOM đã cập nhật, thời gian: ' + thoiGian.value);
    });
 
    return { thoiGian };
  }
};
~~~
 
### Lỗi hay gặp
- Quên clearInterval/clearTimeout trong onUnmounted gây rò rỉ bộ nhớ và callback chạy trên component đã chết.
- Gọi API trong onBeforeMount thay vì onMounted, component có thể bị xoá trước khi API xong dẫn đến lỗi cập nhật state trên component không còn tồn tại.
- Thực hiện side effect nặng trong onUpdated (ví dụ gọi API) gây vòng lặp vô hạn vì cập nhật state lại kích hoạt onUpdated.
 
### Ví dụ đời thực
Một dashboard theo dõi server real-time dùng WebSocket. onMounted mở kết nối, onUnmounted đóng kết nối. Nếu quên đóng trong onUnmounted, mỗi lần người dùng vào/ra trang dashboard tạo thêm một kết nối WebSocket. Sau 50 lần, server có 50 kết nối rác từ cùng một trình duyệt, tốn tài nguyên và làm chậm push dữ liệu thật.
 
### Trả lời mẫu khi phỏng vấn
Vue 3 Composition API cung cấp các hook vòng đời để component chạy code vào đúng thời điểm của giao diện. onMounted chạy sau khi component đã gắn vào DOM, dùng để gọi API, khởi tạo thư viện, gắn sự kiện. onUnmounted chạy trước khi component bị xoá khỏi DOM, bắt buộc dọn dẹp tài nguyên: clearInterval timer, đóng WebSocket, gỡ event listener, tránh rò rỉ bộ nhớ và callback chạy trên component đã chết. onUpdated chạy sau mỗi lần DOM cập nhật do state hay props thay đổi, không nên gọi API hay set state trong onUpdated vì dễ gây vòng lặp vô hạn. Giống @PostConstruct khởi tạo và @PreDestroy dọn dẹp trong Spring, nhưng gắn liền với render UI. Trong phỏng vấn, tôi trả lời: dùng onMounted để khởi tạo, onUnmounted để dọn dẹp tài nguyên, onUpdated chỉ đọc DOM sau render, không thay đổi state. Mẹo: luôn đặt clearInterval trong onUnmounted cùng lúc với setInterval trong onMounted, tạo cặp mở/đóng rõ ràng, không bị quên khi component dùng lại nhiều lần.
 
> Senior tip: Không dùng onUpdated để gọi API hoặc thay đổi state, rất dễ gây vòng lặp vô hạn. Nếu cần phản ứng với thay đổi dữ liệu, hãy dùng watch hoặc computed thay vì onUpdated.`,
  tags: ['vue3', 'lifecycle', 'onMounted', 'onUnmounted'],
  follow: ['onBeforeMount', 'onErrorCaptured', 'keep-alive']
},
{
  id: 'frontend-012',
  topic: 'frontend',
  level: 'senior',
  q: 'Vue Router navigation guard (beforeEach, beforeResolve, afterEach) dùng để làm gì? Viết guard kiểm tra quyền truy cập trang admin (chỉ cho phép role ADMIN).',
  a: `**Tóm tắt:** Navigation guard trong Vue Router cho phép chặn, cho phép hoặc chuyển hướng điều hướng trước khi trang thực sự hiển thị. beforeEach chạy trước mọi điều hướng, beforeResolve chạy sau khi các component async đã tải xong, afterEach chạy sau khi điều hướng hoàn tất (không thể chặn). Dùng để kiểm tra đăng nhập, phân quyền, tải dữ liệu trước, ghi log.
 
### Ba loại guard chính
- beforeEach(to, from, next): chạy đầu tiên, có thể next() cho phép, next(false) hủy, next('/login') chuyển hướng. Phù hợp kiểm tra token, role.
- beforeResolve(to, from, next): chạy sau beforeEach và sau khi các component lazy-load đã resolve. Dùng khi cần dữ liệu component trước khi quyết định cho phép.
- afterEach(to, from): chạy sau điều hướng xong, không có next(), không thể chặn. Dùng cho analytics, scroll to top, đóng loading.
 
### So sánh với Spring Security Filter Chain
| Vue Router Guard | Spring Security Filter |
|---|---|
| beforeEach | Filter đầu tiên (SecurityContextPersistenceFilter) |
| beforeResolve | Filter sau khi Authentication đã xác thực |
| afterEach | Filter cuối (LoggingFilter) |
Cả hai đều chạy theo chuỗi, có thể chặn request/điều hướng sớm.
 
### Ví dụ code: Guard phân quyền admin
~~~text
import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
 
const routes = [
  { path: '/', component: () => import('@/views/Home.vue') },
  { path: '/login', component: () => import('@/views/Login.vue') },
  { path: '/admin', component: () => import('@/views/Admin.vue'), meta: { requiresAuth: true, roles: ['ADMIN'] } },
  { path: '/user', component: () => import('@/views/User.vue'), meta: { requiresAuth: true } }
];
 
const router = createRouter({
  history: createWebHistory(),
  routes
});
 
router.beforeEach(async (to, from, next) => {
  const auth = useAuthStore();
 
  // Chờ auth khởi tạo xong (nếu load token từ localStorage)
  if (!auth.initialized) {
    await auth.init();
  }
 
  // Trang công khai
  if (!to.meta.requiresAuth) {
    return next();
  }
 
  // Chưa đăng nhập -> về login
  if (!auth.token) {
    return next({ path: '/login', query: { redirect: to.fullPath } });
  }
 
  // Kiểm tra role
  const requiredRoles = to.meta.roles || [];
  if (requiredRoles.length > 0 && !requiredRoles.includes(auth.role)) {
    return next({ path: '/403' }); // Không đủ quyền
  }
 
  // Đủ điều kiện
  next();
});
 
router.afterEach((to, from) => {
  // Ghi log, scroll top, analytics
  window.scrollTo(0, 0);
});
~~~
 
### Lỗi hay gặp
- Gọi next() nhiều lần trong một guard (ví dụ trong if/else quên return) gây lỗi "Navigation guard called next() multiple times".
- Quên await cho async function trong beforeEach, guard chạy xong trước khi dữ liệu sẵn sàng.
- Đặt logic phân quyền phức tạp trong component (mounted) thay vì guard, người dùng thấy trang lóe lên rồi bị chuyển hướng.
- Không xử lý trường hợp token hết hạn trong guard, dẫn đến API 401 lặp lại.
 
### Ví dụ đời thực
Hệ thống quản lý đơn hàng có 3 vai trò: ADMIN (xem tất cả), MANAGER (xem khu vực), STAFF (xem đơn của mình). Dùng beforeEach kiểm tra to.meta.roles. Nếu STAFF truy cập /admin, guard chuyển về /403 trong 50 ms, người dùng không bao giờ thấy giao diện admin. Log ghi nhận 1200 lần truy cập trái phép/tháng từ nhân viên mới, giúp team bảo mật audit.
 
### Trả lời mẫu khi phỏng vấn
Vue Router navigation guard là hàm chặn hoặc cho phép điều hướng trước khi trang hiển thị, giống Filter trong Spring Security. beforeEach chạy trước mọi điều hướng, dùng để kiểm tra token, đăng nhập, phân quyền; beforeResolve chạy sau khi component lazy-load xong, dùng khi cần dữ liệu trước khi quyết định; afterEach chạy sau khi điều hướng hoàn tất, không thể chặn, dùng cho analytics, scroll lên đầu. Để phân quyền admin, gắn meta.roles: ['ADMIN'] vào route, trong beforeEach đọc authStore: chưa đăng nhập chuyển về /login kèm redirect, đã đăng nhập nhưng role không khớp chuyển về /403. Luôn return next() một lần duy nhất, tránh gọi nhiều lần gây lỗi. Nếu token hết hạn, guard nhận 401, xóa token và chuyển về đăng nhập, tránh vòng lặp refresh. Lỗi hay gặp: quên return trong if/else khiến next() gọi hai lần, trình duyệt báo 'Navigation guard called next() multiple times'. Trong phỏng vấn: guard là lớp bảo vệ đầu tiên, beforeEach kiểm tra đăng nhập và phân quyền, luôn return next() một lần, tách guard ra file riêng khi app lớn.
 
> Senior tip: Đăng ký guard ở cấp router (router.beforeEach) thay vì per-route (beforeEnter) để logic tập trung, dễ bảo trì. Nếu app lớn, hãy tách guard thành file riêng (guards/auth.js, guards/permission.js) và import vào router.`,
  tags: ['vue3', 'vue-router', 'navigation-guard', 'auth', 'authorization'],
  follow: ['beforeEnter', 'lazy loading', 'scrollBehavior']
},
{
  id: 'frontend-013',
  topic: 'frontend',
  level: 'mid',
  q: 'provide/inject trong Vue 3 dùng để làm gì? Khác biệt với props truyền nhiều cấp (prop drilling) như thế nào?',
  a: `**Tóm tắt:** provide/inject cho phép component cha cung cấp dữ liệu/hàm cho bất kỳ component con cháu nào mà không cần truyền qua props từng cấp. Giải quyết vấn đề prop drilling (truyền props qua nhiều tầng component trung gian không cần dùng đến). Tương tự Dependency Injection trong Spring (@Autowired), nhưng ở cấp component UI.
 
### Cơ chế hoạt động
1. Component cha (hoặc tổ tiên) gọi provide('key', value) trong setup(). Value có thể là ref, reactive, hàm, object.
2. Component con cháu bất kỳ gọi inject('key') để nhận value. Mặc định inject không phản ứng, nếu cần phản ứng hãy provide một ref hoặc reactive.
3. Nếu không tìm thấy key, inject trả về undefined (hoặc giá trị mặc định inject('key', defaultValue)).
 
### So sánh provide/inject vs Prop Drilling
| Đặc điểm | Prop Drilling | provide/inject |
|---|---|---|
| Cách truyền | Props qua từng component trung gian | Cha provide, cháu inject trực tiếp |
| Component trung gian | Phải khai báo props, truyền tiếp | Không cần biết, không khai báo gì |
| Phản ứng | Tự động (props luôn phản ứng) | Cần provide ref/reactive mới phản ứng |
| TypeScript | Dễ infer type | Cần InjectionKey để type-safe |
| Phù hợp | 1-2 cấp, dữ liệu cục bộ | Nhiều cấp, dữ liệu toàn cục/theme/i18n |
 
### Ví dụ code
~~~text
import { ref, provide, inject, computed } from 'vue';
 
// Key duy nhất để tránh trùng lặp, dùng Symbol cho type-safe
const THEME_KEY = Symbol('theme');
 
// Component gốc App.vue
export default {
  setup() {
    var theme = ref('light'); // ref để con cháu thay đổi được
 
    function doiTheme() {
      theme.value = theme.value === 'light' ? 'dark' : 'light';
    }
 
    provide(THEME_KEY, { theme, doiTheme });
    return { theme, doiTheme };
  }
};
 
// Component con cháu bất kỳ (Button.vue, Card.vue, Modal.vue...)
export default {
  setup() {
    // inject trả về object { theme: ref, doiTheme: function }
    const { theme, doiTheme } = inject(THEME_KEY, { theme: ref('light'), doiTheme: () => {} });
    return { theme, doiTheme };
  }
};
 
// Template Button.vue
// <button @click="doiTheme" :class="theme">Chuyển theme</button>
~~~
 
### Lỗi hay gặp
- Provide giá trị nguyên thủy (string, number) thay vì ref/reactive: con cháu inject được nhưng khi cha thay đổi, con không cập nhật (mất phản ứng).
- Quên cung cấp giá trị mặc định cho inject: component dùng inject nhưng không có ancestor provide -> undefined, gây lỗi runtime.
- Lạm dụng provide/inject cho mọi thứ: chỉ dùng cho dữ liệu thực sự chia sẻ rộng (theme, locale, user info, config). Dữ liệu cục bộ 1-2 cấp nên dùng props.
 
### Ví dụ đời thực
Ứng dụng admin có 50 component. Theme (light/dark) và ngôn ngữ (vi/en) cần dùng ở khắp nơi: header, sidebar, modal, table, form. Nếu dùng props, 50 component đều phải khai báo theme, locale, và 20 component trung gian phải truyền tiếp. Dùng provide/inject: App.vue provide một lần, 50 component inject trực tiếp, không component trung gian nào phải sửa code. Thêm theme mới chỉ sửa App.vue.
 
### Trả lời mẫu khi phỏng vấn
provide/inject là tính năng Vue 3 cho phép component cha cung cấp dữ liệu hoặc hàm cho bất kỳ component con cháu nào, không truyền qua props từng cấp, giải quyết prop drilling. Cha gọi provide('key', value) trong setup(), value có thể là ref, reactive, hàm hoặc object. Cháu gọi inject('key') nhận giá trị. Mặc định inject không phản ứng, cần provide ref hoặc reactive. Nếu không tìm thấy key, inject trả về undefined, nên đặt giá trị mặc định inject('key', defaultValue). Tương tự Dependency Injection trong Spring: component cha là container, provide đăng ký bean, inject tương tự @Autowired. Dùng cho dữ liệu chia sẻ rộng như theme, locale, user info, config toàn cục. Không lạm dụng cho dữ liệu cục bộ 1-2 cấp, đó nên dùng props. Trong phỏng vấn: provide/inject chia sẻ dữ liệu cho con cháu bypass trung gian, giá trị nên là ref để giữ phản ứng, đặt default cho inject, chỉ dùng cho dữ liệu toàn cục thực sự. Mẹo: dùng Symbol làm key (const KEY = Symbol('name')) để tránh trùng tên và hỗ trợ TypeScript tốt hơn.
 
> Senior tip: Luôn dùng Symbol làm key (const KEY = Symbol('name')) để tránh trùng lặp và hỗ trợ TypeScript tốt. Đặt giá trị mặc định cho inject để component có thể test độc lập không cần ancestor.`,
  tags: ['vue3', 'provide', 'inject', 'dependency-injection'],
  follow: ['InjectionKey', 'prop drilling', 'global store vs provide']
},
{
  id: 'frontend-014',
  topic: 'frontend',
  level: 'senior',
  q: 'Slots trong Vue 3 (default slot, named slot, scoped slot) hoạt động như thế nào? Viết component Card có header, content, footer tùy chỉnh.',
  a: `**Tóm tắt:** Slot là chỗ trống trong component con để component cha truyền nội dung (HTML, component khác) vào. Default slot dùng khi có một nội dung duy nhất. Named slot (slot name="ten") cho phép nhiều khu vực nội dung riêng biệt. Scoped slot (v-slot:ten="props") cho phép component con truyền dữ liệu ra cho component cha quyết định hiển thị như thế nào. Giống children trong React nhưng mạnh hơn nhờ named slot và scoped slot.
 
### Ba loại slot
1. Default slot: <slot /> hoặc <slot>nội dung mặc định</slot>. Cha truyền nội dung không tên: <Child>nội dung</Child>.
2. Named slot: <slot name="header" />. Cha truyền: <template #header>nội dung header</template>.
3. Scoped slot: <slot name="item" :data="item" :index="index" />. Cha nhận props: <template #item="{ data, index }">...</template>.
 
### So sánh với React children
| Vue Slot | React |
|---|---|
| Default slot | props.children |
| Named slot | props.header, props.footer (cần tự quy ước) |
| Scoped slot | Render props pattern (props.renderItem(item)) |
Vue slot là first-class citizen, declarative trong template, React dùng JSX pattern.
 
### Ví dụ code: Component Card
~~~text
// Card.vue
export default {
  props: ['title'],
  setup(props, { slots }) {
    return () => (
      <div class="card">
        <div class="card-header">
          {slots.header ? slots.header() : props.title}
        </div>
        <div class="card-body">
          {slots.default ? slots.default() : 'Không có nội dung'}
        </div>
        <div class="card-footer">
          {slots.footer ? slots.footer() : ''}
        </div>
      </div>
    );
  }
};
 
// Hoặc viết template (thông dụng hơn)
~~~
 
~~~text
<!-- Card.vue template -->
<template>
  <div class="card">
    <div class="card-header">
      <slot name="header">{{ title }}</slot>
    </div>
    <div class="card-body">
      <slot>Không có nội dung</slot>
    </div>
    <div class="card-footer">
      <slot name="footer" />
    </div>
  </div>
</template>
 
<script>
export default { props: ['title'] };
</script>
 
<!-- Sử dụng Card.vue -->
<Card title="Đơn hàng #123">
  <template #header>
    <h3>Đơn hàng #123</h3>
    <Badge>Chờ xử lý</Badge>
  </template>
 
  <template #default>
    <OrderItems :items="donHang.items" />
  </template>
 
  <template #footer>
    <Button @click="huyDon">Hủy</Button>
    <Button variant="primary" @click="xemChiTiet">Xem chi tiết</Button>
  </template>
</Card>
~~~
 
### Scoped slot ví dụ: Bảng có thể tùy chỉnh cột
~~~text
<!-- DataTable.vue -->
<template>
  <table>
    <thead>
      <tr><th>STT</th><th>Tên</th><th>Thao tác</th></tr>
    </thead>
    <tbody>
      <tr v-for="(item, index) in items" :key="item.id">
        <td>{{ index + 1 }}</td>
        <td>{{ item.ten }}</td>
        <td>
          <slot name="actions" :item="item" :index="index">
            <button>Mặc định</button>
          </slot>
        </td>
      </tr>
    </tbody>
  </table>
</template>
 
<!-- Cha tùy chỉnh cột actions -->
<DataTable :items="danhSach">
  <template #actions="{ item, index }">
    <Button @click="sua(item)">Sửa</Button>
    <Button danger @click="xoa(item)">Xóa</Button>
  </template>
</DataTable>
~~~
 
### Lỗi hay gặp
- Quên kiểm tra slots.name trước khi render, slot trống vẫn tạo element wrapper rỗng làm CSS lệch.
- Dùng scoped slot nhưng quên destructure props trong v-slot: <template #actions="props"> phải dùng props.item thay vì item.
- Truyền quá nhiều dữ liệu qua scoped slot làm component cha phụ thuộc chặt vào cấu trúc dữ liệu con, khó tái cấu trúc.
 
### Ví dụ đời thực
Thư viện component nội bộ có DataTable dùng scoped slot cho cột actions. 15 trang dùng DataTable, mỗi trang tùy chỉnh nút Sửa/Xóa/Xem/In khác nhau. Khi yêu cầu thêm nút "Xuất Excel", team chỉ cập nhật DataTable.vue thêm slot action mặc định, 15 trang không cần sửa code. Nếu không có scoped slot, DataTable phải nhận mảng config cột phức tạp, khó bảo trì.
 
### Trả lời mẫu khi phỏng vấn
Slot là chỗ trống trong component con để component cha truyền nội dung vào, tương tự children trong React nhưng mạnh hơn. Default slot (<slot />) dùng khi chỉ có một nội dung, cha truyền thẻ không tên. Named slot (<slot name="header" />) cho nhiều khu vực nội dung, cha dùng <template #header>. Scoped slot (<slot name="item" :data="item">) cho component con truyền dữ liệu ra, cha nhận qua <template #item="{ data }"> và quyết định render. Card dùng named slot header, default, footer. DataTable dùng scoped slot truyền item, index để cha render nút hành động. Khác React children: Vue slot là first-class citizen, khai báo trong template, hỗ trợ named và scoped sẵn. Lỗi hay gặp: quên kiểm tra slots.name trước khi render gây wrapper rỗng; scoped slot quên destructure props thì dùng props.item thay vì item. Trong phỏng vấn: default slot cho một nội dung, named slot cho nhiều khu vực, scoped slot cho con truyền dữ liệu ra cho cha render; Card dùng named slot, DataTable dùng scoped slot. Mẹo: luôn đặt nội dung mặc định trong <slot>nội dung mặc định</slot>, scoped slot định nghĩa rõ props truyền ra và ghi chú JSDoc.
 
> Senior tip: Luôn đặt nội dung mặc định trong <slot>nội dung mặc định</slot> cho default/named slot. Với scoped slot, hãy định nghĩa rõ ràng props truyền ra (item, index, v.v.) và ghi chú JSDoc để IDE gợi ý cho người dùng component.`,
  tags: ['vue3', 'slot', 'named-slot', 'scoped-slot'],
  follow: ['slot fallback', 'dynamic slot name', 'renderless component']
},
{
  id: 'frontend-015',
  topic: 'frontend',
  level: 'lead',
  q: 'Async component (defineAsyncComponent), Suspense và Teleport trong Vue 3 giải quyết vấn đề gì? Khi nào nên dùng từng cái?',
  a: `**Tóm tắt:** Ba tính năng nâng cao của Vue 3: defineAsyncComponent tải component khi cần (code splitting), Suspense hiển thị fallback trong khi chờ async component/async setup, Teleport render nội dung vào DOM node khác (modal, tooltip). Ba cái cùng mục đích: cải thiện trải nghiệm tải và vị trí render.
 
### defineAsyncComponent (Code Splitting)
Cho phép chia nhỏ bundle, chỉ tải component khi thực sự cần. Mặc định Vue tải lazy (khi component được render lần đầu).
 
~~~text
import { defineAsyncComponent } from 'vue';
 
// Tải khi cần, có loading/error/delay/timeout
const HeavyChart = defineAsyncComponent({
  loader: () => import('./HeavyChart.vue'),
  loadingComponent: ChartSkeleton,
  errorComponent: ChartError,
  delay: 200, // Chỉ hiện loading sau 200ms (tránh nháy)
  timeout: 10000 // 10s timeout -> hiện error
});
 
// Dùng trong template: <HeavyChart />
~~~
 
### Suspense (Chờ async)
Bọc component có setup() async hoặc async component, hiển thị #fallback trong khi chờ. Cần đặt ở component cha.
 
~~~text
<!-- Parent.vue -->
<template>
  <Suspense>
    <template #default>
      <Dashboard />  <!-- Dashboard.setup() là async, hoặc dùng HeavyChart -->
    </template>
    <template #fallback>
      <PageSkeleton />  <!-- Hiển thị khi chờ -->
    </template>
  </Suspense>
</template>
 
<!-- Dashboard.vue -->
<script>
export default {
  async setup() {
    const data = await fetchDashboardData(); // Chờ dữ liệu xong mới render
    return { data };
  }
};
</script>
~~~
 
### Teleport (Dịch chuyển DOM)
Render nội dung template vào DOM node khác (thường là body) thay vì vị trí component. Dùng cho modal, tooltip, dropdown, toast để tránh vấn đề z-index, overflow: hidden, stacking context.
 
~~~text
<!-- Modal.vue -->
<template>
  <Teleport to="body">
    <div class="modal-overlay" v-if="hienThi">
      <div class="modal-box">
        <slot />
        <button @click="$emit('close')">Đóng</button>
      </div>
    </div>
  </Teleport>
</template>
 
<script>
export default { props: ['hienThi'], emits: ['close'] };
</script>
 
<!-- Dùng: <Modal :hienThi="show" @close="show=false">Nội dung</Modal> -->
~~~
 
### Bảng so sánh khi dùng cái nào
| Tính năng | Vấn đề giải quyết | Khi nào dùng |
|---|---|---|
| defineAsyncComponent | Bundle quá lớn, tải chậm trang đầu | Component nặng (biểu đồ, editor, bản đồ), trang ít truy cập |
| Suspense | UI nháy, layout shift khi chờ dữ liệu | Trang cần dữ liệu trước khi hiển thị, tránh spinner lẻ tẻ |
| Teleport | Modal bị cắt bởi overflow, z-index loạn | Modal, tooltip, dropdown, toast cần hiển thị trên tất cả |
 
### Lỗi hay gặp
- Dùng Suspense mà quên component con có async setup hoặc defineAsyncComponent -> Suspense không chờ, fallback không hiện.
- Teleport to="body" nhưng body chưa sẵn sàng (SSR) hoặc multiple root app -> Teleport không tìm thấy target. Cần to="#modal-root" với &lt;div id="modal-root"&gt;&lt;/div&gt; trong index.html.
- Async component không có errorComponent: khi mạng lỗi, ứng dụng trắng trang không thông báo.
- Lồng Suspense trong Suspense không cần thiết, chỉ một cấp cha đủ.
 
### Ví dụ đời thực
Trang admin có Dashboard (tải 5 widget), Báo cáo (biểu đồ nặng 300KB), Cài đặt. Dùng defineAsyncComponent cho Báo cáo: bundle chính giảm từ 450KB xuống 150KB, First Contentful Paint cải thiện từ 2.1s xuống 1.3s. Dashboard dùng Suspense với PageSkeleton: người dùng thấy khung sườn ngay 0.8s, dữ liệu đổ vào 1.5s, không bị layout shift. Modal xác nhận xóa dùng Teleport to="#modal-root": không bị cắt bởi sidebar overflow: hidden, z-index luôn trên cùng.
 
### Trả lời mẫu khi phỏng vấn
Ba tính năng nâng cao của Vue 3 cải thiện tốc độ tải và trải nghiệm người dùng. defineAsyncComponent chia nhỏ bundle, tải component chỉ khi cần (lazy loading), cấu hình loadingComponent, errorComponent, delay, timeout; dùng cho component nặng như biểu đồ, editor, bản đồ. Suspense bọc component có setup async hoặc async component, hiển thị #fallback trong khi chờ, tránh spinner rải rác và layout shift; đặt ở component cha. Teleport render nội dung template vào nút DOM khác (body hoặc #modal-root), giải quyết modal, tooltip, dropdown bị cắt bởi overflow: hidden hoặc z-index. Trong phỏng vấn: defineAsyncComponent tải component khi cần, Suspense chờ component async xong rồi hiển thị, Teleport chuyển modal ra body; dùng async component cho trang nặng, Suspense cho trang cần dữ liệu, Teleport cho modal/tooltip. Lỗi hay gặp: Suspense mà component con không async thì không chờ; Teleport to="body" trên SSR có thể không tìm thấy target, nên dùng to="#modal-root"; async component không có errorComponent thì mạng lỗi gây trang trắng. Có thể kết hợp ba cái. Senior tip: đo trước khi tối ưu bằng Lighthouse, không đoán.
 
> Senior tip: Kết hợp ba cái: defineAsyncComponent tải component, Suspense chờ component đó xong (kèm dữ liệu async setup), Teleport đảm bảo modal hiển thị đúng chỗ. Trong vite.config.js, hãy cấu hình manualChunks để tách vendor và async component thành file riêng, tránh duplicate code.`,
  tags: ['vue3', 'async-component', 'suspense', 'teleport', 'code-splitting'],
  follow: ['defineAsyncComponent options', 'Suspense events', 'Teleport SSR']
},
{
  id: 'frontend-016',
  topic: 'frontend',
  level: 'lead',
  q: 'Gọi REST API bằng axios trong SPA Vue cần làm gì để an toàn? Hãy trình bày interceptor gắn JWT, cách xử lý refresh token khi hết hạn, xử lý phản hồi 401, và so sánh lưu token ở bộ nhớ trong, localStorage và cookie HttpOnly.',
  a: `**Tóm tắt:** axios là thư viện JavaScript gọi HTTP từ trình duyệt, tương tự RestTemplate hoặc WebClient trong Spring. Interceptor là hàm can thiệp trước khi yêu cầu gửi đi và sau khi phản hồi về, giống Spring Servlet Filter. JWT (JSON Web Token) là mã thông báo đăng nhập do server ký, client không thể giả mạo. XSS (Cross-Site Scripting) là lỗ hổng cho attacker chèn JavaScript vào trang để trộm token. Nên lưu access token ở bộ nhớ trong của JavaScript hoặc cookie HttpOnly, không để trong localStorage vì JavaScript đọc được localStorage và attacker có thể trộm qua XSS.

### Gọi API bằng axios, từng bước

1. Tạo axios instance với baseURL và timeout, dùng chung cho mọi yêu cầu (giống cấu hình RestTemplate một lần).
2. Gọi axios.get(...) trả về Promise (giống CompletableFuture Java): .then xử lý thành công, .catch xử lý lỗi.
3. Phản hồi có data (nội dung JSON đã chuyển đổi), status (200, 401, 500…), headers.
4. Lỗi mạng hoặc server 4xx/5xx đều ném vào .catch.

~~~text
import axios from 'axios';

var api = axios.create({
  baseURL: 'https://api.example.com',
  timeout: 10000 // dùng 10 giây, quá thời gian sẽ bỏ qua
});

api.get('/san-pham?trang=1&kichThuoc=20')
  .then(function (phanHoi) {
    console.log('Danh sách: ' + JSON.stringify(phanHoi.data));
  })
  .catch(function (loi) {
    console.log('Lỗi gọi API: ' + loi.message);
  });
~~~

phanHoi.data là mảng hoặc object JSON đã được axios chuyển đổi tự động, không cần JSON.parse như fetch thuần.

### Interceptor gắn JWT vào mọi yêu cầu

Sau khi đăng nhập, server trả JWT. Client lưu vào biến, interceptor request gắn header Authorization: Bearer <jwt> trước mỗi lần gửi. Không phải gắn thủ công ở mỗi axios.get, giảm lỗi quên và tập trung ở một nơi (giống Filter hoặc ControllerAdvice tập trung).

~~~text
var token = null; // bộ nhớ trong, mất khi tải lại trang
var refreshToken = null; // mã dài hạn để đổi access token mới

api.interceptors.request.use(function (config) {
  if (token) {
    config.headers.Authorization = 'Bearer ' + token;
  }
  return config;
}, function (loi) {
  return Promise.reject(loi);
});
~~~

### Refresh token và xử lý 401

401 Unauthorized nghĩa là chưa xác thực hoặc JWT hết hạn. Refresh token là mã dài hạn (ví dụ 7 ngày) dùng để đổi JWT mới mà không bắt người dùng nhập lại mật khẩu.

Khi nhận 401: gọi POST /auth/refresh với refresh token; nếu thành công, lưu JWT mới và gửi lại yêu cầu cũ; nếu refresh cũng hết hạn, xóa token và về trang đăng nhập. Đánh dấu yêu cầu đã thử lại (_retry = true) để tránh vòng lặp vô hạn.

~~~text
api.interceptors.response.use(function (phanHoi) {
  return phanHoi;
}, async function (loi) {
  var yeuCau = loi.config;
  if (loi.response && loi.response.status === 401 && !yeuCau._retry) {
    yeuCau._retry = true;
    try {
      var moi = await api.post('/auth/refresh', { refreshToken: refreshToken });
      token = moi.data.accessToken;
      yeuCau.headers.Authorization = 'Bearer ' + token;
      return api(yeuCau); // gửi lại yêu cầu cũ
    } catch (loiRefresh) {
      token = null;
      window.location.href = '/dang-nhap';
      return Promise.reject(loiRefresh);
    }
  }
  return Promise.reject(loi);
});
~~~

### Lưu token ở đâu

| Vị trí | JavaScript đọc được | XSS trộm được | Gửi tự động | Ghi chú |
|---|---|---|---|---|
| Biến JS (bộ nhớ trong) | Có | Có | Không | Mất khi tải lại trang |
| localStorage | Có | Có | Không | Không lưu JWT nhạy cảm |
| Cookie HttpOnly | Không | Không | Có | Cần SameSite và CSRF token |

Biến JS và localStorage đều có thể bị XSS đọc (XSS chạy JavaScript trong trang). Cookie HttpOnly JavaScript không đọc được, nên XSS không trộm được token, nhưng trình duyệt tự động gửi cookie với mỗi yêu cầu đến cùng domain, cần CSRF protection (SameSite cookie, CSRF token).

Phòng XSS: không dùng innerHTML với dữ liệu người dùng, dùng v-text của Vue (tự thoát), sanitize HTML, đặt header Content-Security-Policy.

### Lỗi hay gặp

- Lưu JWT trong localStorage: XSS trộm được token, attacker gọi API thay người dùng.
- Quên đánh dấu _retry: mỗi lần 401 gọi refresh, refresh lại 401, vòng lặp vô hạn.
- Refresh token lưu cùng chỗ với access token, hoặc quá dài hạn.
- Gắn token cho mọi domain (bao gồm API thứ ba): token rò rỉ ra ngoài mạng.
- Xử lý 401 tại mỗi component thay vì interceptor: code phân tán, không bao giờ hết.

### Ví dụ đời thực

Hệ thống quản lý đơn hàng, 2000 nhân viên. JWT access token hết hạn sau 15 phút, refresh token 7 ngày. Nhân viên làm việc hết ngày trong một tab: lúc 10h00 JWT hết hạn, axios tự gọi /auth/refresh, lấy JWT mới, gửi lại yêu cầu lấy đơn hàng, người dùng không biết gì. Nếu không xử lý 401, yêu cầu bị từ chối, trang báo lỗi 401 lặp lại.

### Trả lời mẫu khi phỏng vấn

axios là thư viện gọi HTTP từ trình duyệt, trả về Promise (giống CompletableFuture Java), dùng gọi REST API trong SPA Vue. Tạo axios instance với baseURL và timeout, dùng chung mọi yêu cầu. Interceptor là hàm can thiệp trước khi gửi (request) và sau khi phản hồi (response), giống Servlet Filter trong Spring. Tôi dùng request interceptor gắn header Authorization: Bearer JWT vào mọi yêu cầu, tập trung một nơi. JWT (JSON Web Token) là mã thông báo đăng nhập do server ký, client đọc được nhưng không thể giả mạo. Khi server trả 401 Unauthorized (JWT hết hạn), response interceptor gọi POST /auth/refresh lấy JWT mới, lưu và gửi lại yêu cầu cũ; nếu refresh hết hạn, xóa token và chuyển về đăng nhập. Đánh dấu yêu cầu đã thử lại (_retry = true) tránh vòng lặp vô hạn. Về lưu trữ, ưu tiên cookie HttpOnly (XSS không đọc được) hoặc biến JS trong bộ nhớ (mất khi F5, nhưng XSS chạy trong trang vẫn có thể đọc biến JS), không lưu JWT trong localStorage. Phòng XSS: không dùng innerHTML với dữ liệu người dùng, dùng v-text của Vue. Cookie HttpOnly cần SameSite và CSRF token. Trong phỏng vấn: axios gắn JWT qua interceptor, 401 gọi /auth/refresh lấy token mới và gửi lại yêu cầu, luôn _retry, ưu tiên cookie HttpOnly, không lưu localStorage.

> Senior tip: JWT hết hạn ngắn (15 phút) giúp giảm nguy cơ nếu token bị mất, nhưng phải có refresh token để không phải nhập mật khẩu liên tục. CORS không thay thế Spring Security: CORS chỉ chuyên ở trình duyệt, an toàn thực sự ở server (kiểm tra JWT, phân quyền).`,
  tags: ['axios', 'jwt', 'refresh-token', 'xss', 'security'],
  follow: ['refresh token', 'cookie HttpOnly', 'xử lý 401 tự động']
},
{
  id: 'frontend-017',
  topic: 'frontend',
  level: 'senior',
  q: 'CORS là gì, tại sao trình duyệt chặn gọi API từ domain khác, và cấu hình Spring Boot như thế nào?',
  a: `**Tóm tắt:** CORS (Cross-Origin Resource Sharing) là cơ chế trình duyệt cho phép trang web ở domain A gọi API ở domain B khi server B cho phép. Trình duyệt tuân theo Same-Origin Policy (nguyên tác cùng nguồn gốc) để trang độc hại không đọc được dữ liệu của trang khác. Origin bao gồm giao thức, tên miền, cổng (ví dụ http://localhost:3000 và http://localhost:8080 là hai origin khác nhau vì cổng khác nhau). Cấu hình ở Spring Boot bởi lớp WebMvcConfigurer, addCorsMapping, chọn origin, method, header được phép.

### Các bước xảy ra

1. Trang Vue (http://localhost:3000) gọi API Spring (http://localhost:8080/api/don-hang).
2. Nếu yêu cầu "đơn giản" (GET, header thông thường), trình duyệt vẫn gửi nhưng hủy phản hồi nếu header Access-Control-Allow-Origin không chứa origin của trang.
3. Nếu yêu cầu "phức tạp" (PUT, DELETE, header Authorization…), trình duyệt gửi yêu cầu trước OPTIONS (preflight) hỏi server có cho phép không.
4. Server trả 200 kèm Access-Control-Allow-Origin: http://localhost:3000, Access-Control-Allow-Methods, Access-Control-Allow-Headers. Mới lần sau trình duyệt gửi yêu cầu thực.

~~~seq
title: CORS preflight: OPTIONS trước GET thật
actors: Trang Vue | Spring Boot
Trang Vue -> Spring Boot: OPTIONS /api/don-hang (preflight)
Spring Boot --> Trang Vue: 200 + Allow-Origin localhost:3000
Trang Vue -> Spring Boot: GET /api/don-hang (request thật)
Spring Boot --> Trang Vue: 200 + dữ liệu, trình duyệt chấp nhận
~~~

### Code cấu hình Spring Boot

~~~text
@Configuration
public class CorsConfig implements WebMvcConfigurer {
  @Override
  public void addCorsMappings(CorsRegistry registry) {
    registry.addMapping("/api/**")           // áp dụng tất cả dưới /api/**
      .allowedOrigins("http://localhost:3000") // chỉ cho trang này gọi (không dùng * khi cần mật khẩu)
      .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
      .allowedHeaders("*")
      .allowCredentials(true)               // cho phép gửi cookie và Authorization header
      .maxAge(3600);                        // trình duyệt lưu kết quả phép 1 giờ, không cần OPTIONS lần sau
  }
}
~~~

WebMvcConfigurer chạy như một Filter: kiểm tra origin trước khi controller chạy. Cơ chế allowedOrigins("*") cho phép mọi trang gọi, chỉ dùng cho API công khai. Nếu allowCredentials(true) thì không thể dùng "*" (trình duyệt sẽ chặn).

### Bảng trade-off

| Cách | Ưu điểm | Nhược điểm | Khi dùng |
|---|---|---|---|
| Dùng "*" | Cấu hình ngắn, tất cả domain đều gọi được | Không dùng với cookie/Authorization; dễ bị attacker gọi API | API công khai không mật khẩu |
| Liệt kê origin | Chuẩn xác domain client | Cần cập nhật khi thêm domain mới | API cần đăng nhập, dữ liệu nhạy cảm |

### Lỗi hay gặp

- Cấu hình CORS ở Spring mà quên thêm origin của frontend: console trình duyệt báo "blocked by CORS policy" (lỗi ở trình duyệt, không phải server trả 403).
- allowCredentials(true) cùng allowedOrigins("*"): Spring khởi động thất bại hoặc trình duyệt chặn.
- Quên preflight OPTIONS cho PUT/DELETE kèm header Authorization: gọi bị lỗi trước khi đến controller.
- Lỗi CORS chỉ xảy ra ở trình duyệt; gọi bằng Postman/curl vẫn OK, dùng để phân biệt lỗi CORS với lỗi server.

### Ví dụ đời thực

Trang Vue chạy localhost:3000, Spring Boot localhost:8080. Gọi API đăng nhập kèm cookie, console báo CORS blocked. Sau addCorsMapping với allowedOrigins("http://localhost:3000") và allowCredentials(true), lỗi mất. Ở production: frontend https://app.example.com, API https://api.example.com, cấu hình tương tự. Một lần deploy thêm miền https://m.example.com, team thêm vào danh sách allowedOrigins.

### Trả lời mẫu khi phỏng vấn

CORS (Cross-Origin Resource Sharing) là cơ chế trình duyệt cho phép trang web ở domain A gọi API ở domain B khi server B cho phép. Trình duyệt tuân theo Same-Origin Policy (giống nhau chỉ khi cùng giao thức, tên miền, cổng). Mục đích ngăn trang độc hại đọc dữ liệu của trang khác. Yêu cầu đơn giản (GET) vẫn gửi nhưng trình duyệt hủy phản hồi nếu Access-Control-Allow-Origin không chứa origin của trang. Yêu cầu phức tạp (PUT, DELETE, header Authorization) gửi OPTIONS preflight trước để hỏi server, server trả 200 kèm Access-Control-Allow-Origin, mới gửi yêu cầu thật. Ở Spring Boot, tạo class implements WebMvcConfigurer, addCorsMapping("/api/**"), allowedOrigins(domain frontend), allowedMethods, allowedHeaders, allowCredentials(true) nếu dùng cookie hoặc Authorization, maxAge cache preflight. Không dùng "*" khi allowCredentials(true) vì trình duyệt chặn. Lỗi hay gặp: quên thêm origin frontend, console báo "blocked by CORS policy"; allowCredentials(true) cùng allowedOrigins("*") bị chặn. CORS chỉ xảy ra ở trình duyệt, gọi bằng Postman/curl vẫn OK. Trong phỏng vấn: CORS là cơ chế trình duyệt cho phép cross-origin, Spring dùng WebMvcConfigurer addCorsMapping, liệt kê rõ domain frontend, không dùng "*" khi cần đăng nhập, bảo mật thực sự ở Spring Security.

> Senior tip: Luôn liệt kê rõ domain frontend thay vì "*" cho API cần đăng nhập. CORS không phải tường lửa: attacker vẫn có thể gọi API bằng curl, nên bảo mật thực sự ở Spring Security (xác thực JWT, phân quyền) chứ không chỉ CORS.`,
  tags: ['cors', 'spring-boot', 'webmvconfigurer', 'same-origin'],
  follow: ['Same-Origin Policy', 'OPTIONS preflight', 'WebMvcConfigurer']
},
{
  id: 'frontend-018',
  topic: 'frontend',
  level: 'senior',
  q: 'Form nhiều trường trong Vue cần kiểm tra ở client và ở server (Spring Boot) như thế nào? Tại sao cần validation 2 phía?',
  a: `**Tóm tắt:** Validation 2 phía: client-side kiểm tra trước khi gửi, phản hồi ngay, UX tốt; server-side kiểm tra lại cuối cùng, an toàn vì client có thể bị bỏ qua (tắt JavaScript, gọi API bằng Postman). Ở client viết hàm kiểm tra từng trường (email, số điện thoại, độ dài), hiển thị lỗi dưới ô nhập, ẩn nút Submit nếu chưa hợp lệ. Ở server Spring Boot dùng Jakarta Bean Validation (@NotBlank, @Size, @Email, @Pattern) kèm @Valid, nếu sai trả HTTP 400 kèm chi tiết từng trường. Client nhận lỗi và hiển thị tương ứng từng trường.

### Các bước triển khai

1. Xác định form lớn (ví dụ thông tin khách hàng: họ tên, email, số điện thoại, địa chỉ, danh sách sản phẩm).
2. Client: biến form (ref/reactive), hàm kiểmTra() chạy khi bấm nút hoặc khi thay đổi, lưu lỗi từng trường, hiển thị dưới ô nhập.
3. Gửi bằng axios POST nếu kiểmTra() trả về true.
4. Server: DTO có @Valid, controller có BindingResult, nếu có lỗi trả 400 body là map {trường: thông báo lỗi}.
5. Client hiển thị loiServer tương ứng.

Code client:

~~~text
export default {
  setup() {
    var form = reactive({ hoTen: '', email: '', soDienThoai: '', loi: {}, loiServer: null });

    function kiểmTra() {
      var loi = {};
      if (!form.hoTen || form.hoTen.trim().length < 2) loi.hoTen = 'Họ tên phải ít nhất 2 kí tự';
      var emailRegex = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;
      if (!emailRegex.test(form.email)) loi.email = 'Email không hợp lệ';
      if (!/^\\d{10,11}$/.test(form.soDienThoai)) loi.soDienThoai = 'Số điện thoại phải 10-11 chữ số';
      form.loi = loi;
      return Object.keys(loi).length === 0;
    }

    async function gửi() {
      if (!kiểmTra()) return;
      try {
        await axios.post('/api/khach-hang', form);
        alert('Gửi thành công');
      } catch (loi) {
        form.loiServer = (loi.response && loi.response.status === 400) ? loi.response.data : 'Hệ thống lỗi, vui lòng thử lại sau';
      }
    }

    return { form, kiểmTra, gửi };
  }
};
~~~

Regex ở JavaScript viết giữa hai dấu gạch ngang, không cần gọi thư viện thêm.

Code server:

~~~text
public class KhachHangDto {
  @NotBlank(message = "Họ tên không được để trống")
  @Size(min = 2, max = 100)
  private String hoTen;

  @NotBlank
  @Email(message = "Email không hợp lệ")
  private String email;

  @Pattern(regexp = "\\\\d{10,11}", message = "Số điện thoại phải 10-11 chữ số")
  private String soDienThoai;
}

@RestController
@RequestMapping("/api/khach-hang")
public class KhachHangController {
  @PostMapping
  public ResponseEntity<?> thêm(@Valid @RequestBody KhachHangDto dto, BindingResult result) {
    if (result.hasErrors()) {
      var loi = result.getFieldErrors().stream().collect(
        Collectors.toMap(fe -> fe.getField(), fe -> fe.getDefaultMessage(), (a, b) -> a));
      return ResponseEntity.badRequest().body(loi);
    }
    return ResponseEntity.status(201).build();
  }
}
~~~

@Valid tự động chạy Bean Validation trước khi controller chạy (giống AOP/interceptor ở Spring). BindingResult chứa lỗi từng trường.

### Bảng trade-off

| Bước | Client-side | Server-side |
|---|---|---|
| Tốc độ | Ngay lập tức, không gửi mạng | Phải chờ phản hồi server |
| UX | Báo lỗi ngay khi nhập sai | Báo lỗi sau bấm Submit |
| Toàn cầu | Dễ bị bỏ qua (tắt JS, Postman) | Không thể bỏ qua, quyết định cuối |
| Ví dụ | Email đúng định dạng, số dt 10 chữ số | Email đã tồn tại, đủ tiền, quyền truy cập |

### Lỗi hay gặp

- Chỉ validation client: attacker gọi API trực tiếp bằng Postman, dữ liệu rác vào CSDL.
- Quên @Valid ở controller: Bean Validation không chạy, dữ liệu không kiểm tra.
- Trả lời chung chung ("Có lỗi xảy ra"): người dùng không biết sửa trường nào.
- Kiểm tra phức tạp (email đã tồn tại) ở client: chưa, dữ liệu client cũ.

### Ví dụ đời thực

Form tạo đơn hàng 25 trường, 500 đơn/ngày. Chỉ validation client, 3% đơn bị thiếu số điện thoại do công cụ tự động gọi API. Sau thêm @Valid server và trả lời từng trường, tỉ lệ đơn thiếu thông tin giảm xuống dưới 0.2%, team giảm 10 giây làm thủ tục mỗi tháng.

### Trả lời mẫu khi phỏng vấn

Validation 2 phía nghĩa là kiểm tra dữ liệu cả ở client (trình duyệt) và ở server (Spring Boot), vì client có thể bị bỏ qua. Client-side: viết hàm JavaScript kiểm tra từng trường (họ tên, email, số điện thoại) khi nhập hoặc bấm Submit, hiển thị lỗi dưới ô nhập, ẩn nút Submit nếu chưa hợp lệ, giúp phản hồi ngay. Nhưng client dễ bị bỏ qua (tắt JavaScript, gọi API bằng Postman), không bao giờ tin cậy. Server-side: Spring Boot dùng Jakarta Bean Validation (@NotBlank, @Size, @Email, @Pattern) trên DTO kèm @Valid, controller có BindingResult; nếu có lỗi trả HTTP 400 kèm map {trường: thông báo lỗi} chi tiết từng trường. Client xử lý lỗi định dạng, server xử lý lỗi nghiệp vụ (email đã tồn tại, đủ tiền, quyền truy cập). Lỗi hay gặp: chỉ validation client để attacker gọi API trực tiếp đưa dữ liệu rác vào CSDL; quên @Valid khiến Bean Validation không chạy. Trong phỏng vấn: validation 2 phía là kiểm tra client và server, client cho UX nhanh, server cho chính xác an toàn, client dùng hàm JavaScript hiển thị lỗi từng trường, server dùng @Valid với BindingResult trả HTTP 400, luôn validation server trước khi ghi CSDL.

> Senior tip: Validation client chỉ cho trải nghiệm người dùng, không bao giờ tin cậy. Luôn validation server trước khi ghi CSDL. Form lớn chia thành nhiều bước (multi-step form) và lưu tạm dữ liệu không nhạy cảm vào localStorage để không mất dữ liệu khi tải lại trang.`,
  tags: ['form', 'validation', 'spring-boot', 'axios'],
  follow: ['Jakarta Bean Validation', 'BindingResult', 'hiển thị lỗi từng trường']
},
{
  id: 'frontend-019',
  topic: 'frontend',
  level: 'senior',
  q: 'Bảng hiển thị hàng nghìn dòng ở Vue làm chậm trình duyệt. Phân trang server-side và virtual scroll giải quyết như thế nào, nào dùng cái nào?',
  a: `**Tóm tắt:** Phân trang server-side: client chỉ yêu cầu trang hiện tại (ví dụ 20 dòng), server trả dữ liệu và tổng số dòng, trình duyệt render ít phần tử. Virtual scroll: chỉ render các dòng hiển thị trên màn hình (ví dụ 20 dòng), khi cuộn thay đổi nội dung của các phần tử đã có. Cả hai giúp bảng mượt với dữ liệu lớn.

### Phân trang server-side

1. Người dùng chọn trang/kích thước trang, client gửi GET /api/don-hang?trang=1&kichThuoc=20.
2. Server lấy DB với LIMIT/OFFSET (PostgreSQL), trả danh sách 20 dòng và tổng 45230 dòng.
3. Vue render 20 dòng, hiển thị thanh phân trang (trang 1 / 2262).
4. Chuyển trang, gửi yêu cầu mới, thay thế danh sách.

Code client:

~~~text
export default {
  setup() {
    var danhSach = ref([]);
    var tongTrang = ref(1);
    var đangTải = ref(false);

    async function load(trang) {
      đangTải.value = true;
      var kq = await axios.get('/api/don-hang', {
        params: { page: trang, size: 20 }
      });
      danhSach.value = kq.data.danhSach; // 20 dòng
      tongTrang.value = Math.ceil(kq.data.tong / 20);
      đangTải.value = false;
    }

    return { danhSach, tongTrang, đangTải, load };
  }
};
~~~

Code server:

~~~text
@GetMapping("/don-hang")
public Page<DonHangDto> danhSach(
    @RequestParam(defaultValue = "0") int page,
    @RequestParam(defaultValue = "20") int size) {
  Pageable pageable = PageRequest.of(page, size, Sort.by("ngayTao").descending());
  return donHangRepository.findAll(pageable);
}
~~~

Page chứa content, totalElements, totalPages. Ở PostgreSQL, Spring Data sinh câu truy vấn LIMIT/OFFSET.

### Virtual scroll

Với 100.000 dòng, render hết -> DOM lớn, treo. Virtual scroll chỉ render dòng nhìn thấy + kê đệm, khi cuộn thay đổi nội dung của các ô DOM đã có (giống RecyclerView Android hoặc JTable chỉ ô hiển thị).

Code cơ chế:

~~~text
<div class="khung" :style="{ height: tổngDòng * chiềuCaoDòng + 'px' }" @scroll="xửLýCuộn">
  <div class="nộiDung" :style="{ transform: 'translateY(' + bắtĐầu * chiềuCaoDòng + 'px)' }">
    <div v-for="(item, i) in hiểnThị" :key="item.id">{{ item.tên }}</div>
  </div>
</div>
~~~

Khung cao bằng tổng dòng * chiều cao một dòng, phần hiển thị dịch chuyển theo vị trí cuộn. Thư viện vue-virtual-scroller làm việc tương tự.

### Nào dùng cái nào

| Tính năng | Dùng khi | Không dùng khi |
|---|---|---|
| Phân trang server-side | Dữ liệu ở DB, tổng số lớn, cần tìm theo trang, xuất Excel | Dữ liệu ít (dưới 200 dòng), muốn cuộn liên tục không chia trang |
| Virtual scroll | Đã load hết dữ liệu ở client (ví dụ 5000 dòng), muốn cuộn liên tục | Dòng cao không bằng nhau và chưa xác định chiều cao cố định |
| Kết hợp | Lấy dữ liệu bởi phân trang server, render trang hiện tại bởi virtual scroll | Ít gặp, thêm phức tạp |

### Lỗi hay gặp

- Phân trang client-side với 100.000 dòng: render hết, treo một số giây.
- Virtual scroll với dòng cao không bằng nhau (văn bản nhiều dòng) chưa chiều cao cố định: vị trí cuộn bị sai.
- Quên :key="item.id" ở virtual scroll: Vue dùng nhầm dữ liệu khi cuộn.
- Phân trang server-side ORDER BY không có cột duy nhất: thứ tự dòng trôi dời giữa các trang.

### Ví dụ đời thực

Bảng lịch sử giao dịch ngân hàng 2 triệu dòng. Ban đầu load hết vào client: trình duyệt treo 8 giây. Chuyển sang phân trang server-side 50 dòng/trang: mỗi yêu cầu 120 ms, render ngay. Thanh cuộn hiển thị trang 1 / 40.000. Nhân viên tìm giao dịch tháng trước nhanh hơn.

### Trả lời mẫu khi phỏng vấn

Phân trang server-side: client chỉ yêu cầu trang hiện tại (ví dụ trang 1, kích thước 20 dòng), server lấy DB bằng LIMIT/OFFSET, trả danh sách 20 dòng kèm tổng số dòng và tổng trang. Vue render ít phần tử, hiển thị thanh phân trang; chuyển trang gửi yêu cầu mới và thay thế danh sách. Virtual scroll: với hàng nghìn hoặc hàng chục nghìn dòng, render hết DOM lớn và treo trình duyệt; virtual scroll chỉ render các dòng hiển thị trên màn hình plus kê đệm, khi cuộn thay đổi nội dung của các ô DOM đã có. Nào dùng cái nào: phân trang server-side khi dữ liệu lớn ở DB, cần tìm theo trang; virtual scroll khi đã load hết dữ liệu ở client, muốn cuộn liên tục. Lỗi hay gặp: phân trang client-side với 100.000 dòng render hết, treo vài giây; virtual scroll với dòng cao không bằng nhau chưa xác định chiều cao cố định, vị trí cuộn bị sai; quên :key="item.id" khiến Vue dùng nhầm dữ liệu khi cuộn. Trong phỏng vấn: phân trang server-side chỉ lấy trang hiện tại, server trả dữ liệu kèm tổng số, virtual scroll chỉ render dòng nhìn thấy, dùng phân trang khi dữ liệu lớn ở DB, virtual scroll khi cuộn liên tục dữ liệu đã load.

> Senior tip: Ở PostgreSQL, OFFSET lớn (trang 10.000+) chậm vì database quét qua tất cả dòng trước. Nếu người dùng cuộn sâu, dùng "seek method" (WHERE id > cuốiTrangTrước ORDER BY id LIMIT 20) hoặc chỉ cho vào trang gần đầu.`,
  tags: ['pagination', 'virtual-scroll', 'table', 'spring-data-jpa'],
  follow: ['LIMIT OFFSET', 'seek method', 'vue-virtual-scroller']
},
{
  id: 'frontend-020',
  topic: 'frontend',
  level: 'senior',
  q: 'Trang Vue chậm khi tải lần đầu và tìm kiếm gặp gọi API nhiều lần. Lazy load route và debounce giúp như thế nào?',
  a: `**Tóm tắt:** Hiệu năng trang đo bằng FCP (First Contentful Paint: lúc vẽ nội dung đầu tiên, mục tiêu dưới 1.8s), LCP (nội dung lớn nhất, dưới 2.5s), TTI (trang tương tác được, dưới 3.8s). Lazy load route chia bundle thành tập file, chỉ tải file khi người dùng vào trang đó, bundle chính nhỏ, FCP giảm. Debounce: chờ người dùng ngừng gõ 300-500ms mới gọi API, giảm số lượt yêu cầu mạng.

### Lazy load route

Ở Vue Router, khai báo component như hàm import:

~~~text
const routes = [
  { path: '/', component: HomeView },
  { path: '/don-hang', component: () => import('./views/DonHang.vue') },
  { path: '/bao-cao', component: () => import('./views/BaoCao.vue') }
];
~~~

Vite build tách DonHang.vue và Báo cáo thành file JS riêng, chỉ tải khi vào trang. Bundler chính không chứa code các trang ít truy cập. Giống lazy loading ở Spring (proxy tải cần) nhưng ở mức file JavaScript.

~~~text
Không lazy load:                      Có lazy load:
[app.js 1.2 MB]                     [app.js 450 KB]  [don-hang.js 400 KB]
                                    [bao-cao.js 350 KB]
~~~

### Debounce tìm kiếm

Người dùng gõ "iphone" (6 ký tự), gõ liên tục 6 lần trong 1 giây. Không debounce: 6 yêu cầu API. Có debounce 300ms: chỉ 1 yêu cầu, giảm 5/6 mạng.

~~~text
export default {
  setup() {
    var từKhóa = ref('');
    var timerId = null;
    var kếtQuả = ref([]);

    function tìmKiếm(moi) {
      từKhóa.value = moi;
      if (timerId) {
        clearTimeout(timerId);
      }
      timerId = setTimeout(function () {
        gọiApi();
      }, 300); // cho 300ms không gõ, nếu gõ tiếp bỏ timer cũ
    }

    async function gọiApi() {
      var kq = await axios.get('/api/san-pham', {
        params: { q: từKhóa.value }
      });
      kếtQuả.value = kq.data;
    }

    return { từKhóa, tìmKiếm, kếtQuả };
  }
};
~~~

setTimeout đặt hàm vào macrotask, chạy sau 300ms. Nếu gõ tiếp, clearTimeout bỏ timer cũ, đếm mới. Giống ScheduledExecutorService.schedule ở Java nhưng ở luồng trình duyệt.

### Hình ảnh

Dùng <img loading="lazy"> để tải hình khi cuộn đến, dùng kích thước chính xác (không tải ảnh 2 MB để hiển thị thumbnail 200px), chuyển sang WebP.

### Lỗi hay gặp

- Lazy load tất cả route gồm trang chủ: trang chủ cũng chờ tải file riêng, FCP không giảm. Chỉ lazy load trang ít truy cập (báo cáo, cài đặt).
- Debounce quá ngắn (50ms) còn nhiều yêu cầu; quá dài (1000ms) người dùng thấy chậm. 300-500ms phù hợp tìm kiếm.
- Gọi API mỗi lần thay đổi ref ở watch không debounce: tác động server.
- Quên clearTimeout sau khi component unmounted: timer chạy vùt ve, gọi API sau khi đã thoát trang.

### Ví dụ đời thực

Trang tìm kiếm sản phẩm 50.000 mục. Ban đầu bundle 1.2 MB, FCP 3.2s. Sau lazy load route: bundle chính 450 KB, FCP 1.1s. Thêm debounce 300ms: yêu cầu tìm kiếm giảm từ 1200 xuống 200 mỗi phút ở giờ cao điểm, giảm 83% tải server.

### Trả lời mẫu khi phỏng vấn

Hiệu năng trang đo bằng Core Web Vitals: FCP (vẽ nội dung đầu tiên, mục tiêu dưới 1.8s), LCP (nội dung lớn nhất, dưới 2.5s), TTI (trang tương tác được, dưới 3.8s). Lazy load route: ở Vue Router, khai báo component như hàm import () => import('./views/DonHang.vue'), Vite build tách thành file JS riêng, chỉ tải khi vào trang. Bundle chính nhỏ, FCP giảm; ví dụ bundle 1.2 MB giảm xuống 450 KB, FCP từ 3.2s xuống 1.1s. Chỉ lazy load trang ít truy cập, không lazy load trang chủ. Debounce tìm kiếm: chờ người dùng ngừng gõ 300-500ms mới gọi API, giảm lượt yêu cầu mạng; ví dụ gõ "iphone" 6 lần trong 1 giây, không debounce gửi 6 yêu cầu, có debounce 300ms chỉ gửi 1 yêu cầu. setTimeout đặt hàm vào macrotask, chạy sau 300ms; gõ tiếp thì clearTimeout bỏ timer cũ. Lỗi hay gặp: debounce quá ngắn còn nhiều yêu cầu; quá dài người dùng thấy chậm; quên clearTimeout sau khi component unmounted, timer chạy vùt ve, gọi API sau khi thoát trang. Trong phỏng vấn: lazy load giảm bundle đầu vào, debounce giảm tải server, hai vấn đề khác nhau, đo trước khi tối ưu bằng Lighthouse, chọn phương án giải quyết vấn đề chính.

> Senior tip: Đo trước khi tối ưu (Lighthouse), không đoán. Lazy load route giảm bundle đầu vào, debounce giảm tải server, cái nào giải quyết vấn đề khác nhau, đo theo cái cần thiết nhất.`,
  tags: ['performance', 'lazy-load', 'debounce', 'vite'],
  follow: ['Lighthouse Core Web Vitals', 'Vite manualChunks', 'debounce vs throttle']
},
{
  id: 'frontend-021',
  topic: 'frontend',
  level: 'senior',
  q: 'TypeScript cho dev Java: type vs interface, generics, union/narrowing, any vs unknown khác nhau thế nào?',
  a: `**Tóm tắt:** TypeScript thêm kiểu tĩnh cho JavaScript; type và interface tương tự nhau nhưng interface hợp nhất khai báo và extends dễ hơn, type linh hoạt hơn với union/intersection. Generics tương tự Java. any tắt kiểm tra kiểu, unknown bắt buộc kiểm tra trước khi dùng.

### type vs interface
- interface: khai báo cấu trúc object, có thể merge (declaration merging), extends.
- type: alias cho mọi kiểu, hỗ trợ union, intersection, tuple.

### Generics
Tương tự Java: function f<T>(x: T): T. Constraint: <T extends Foo>.

### Union và narrowing
union: string | number. Narrowing: typeof (primitive), discriminant property (interface), instanceof (class).

### any vs unknown
- any: bỏ qua kiểm tra, nguy hiểm.
- unknown: an toàn, phải narrow trước khi dùng.

### Ví dụ đời thực
API response có thể {data} hoặc {error}: dùng union và narrowing để xử lý.

### Trả lời mẫu khi phỏng vấn
TypeScript thêm kiểu tĩnh cho JavaScript, nên với dev Java là bước chuyển tự nhiên. type và interface đều mô tả shape của object, nhưng interface hỗ trợ declaration merging và extends rõ ràng hơn, còn type linh hoạt hơn với union, intersection và tuple. Generics cũng giống Java: function f<T>(x: T): T, và dùng T extends Foo để ràng buộc. Union gộp nhiều kiểu như string | number, narrowing thu hẹp kiểu bằng typeof, instanceof hoặc thuộc tính discriminant. any tắt toàn bộ kiểm tra kiểu và lan truyền, nên tránh; unknown an toàn hơn vì buộc kiểm tra loại trước khi dùng. Với response API, dùng union {data} | {error} và narrowing thay vì any. Trong dự án tôi dùng interface cho model domain và type cho union, utility type. Pitfall thật là any lọt vào một chỗ rồi lan khắp project, mất hết lợi ích kiểu; vì vậy bật strict và noImplicitAny.

> Senior tip: Bật strict: true và noUncheckedIndexedAccess; tránh any bằng unknown + narrowing.`,
  tags: ['typescript', 'generics', 'narrowing'],
  follow: ['strict mode', 'utility types', 'declaration merging']
},
{
  id: 'frontend-022',
  topic: 'frontend',
  level: 'lead',
  q: 'Build và deploy SPA Vue cùng Spring Boot: Vite build, serve static, history mode fallback, cache-busting hoạt động thế nào?',
  a: `**Tóm tắt:** Vite build ứng dụng Vue thành thư mục dist/ chứa các file tĩnh (HTML, CSS, JS) có tên file băm (hashed). Spring Boot phục vụ các file này từ classpath (src/main/resources/static) hoặc cấu hình ResourceHandler. Với Vue Router history mode, mọi route client-side (ví dụ /users/123) không có file thật nên server phải trả về index.html (fallback). Cache-busting nhờ tên file hashed cho phép cache assets lâu dài (immutable), trong khi index.html không cache hoặc cache ngắn.

### Quy trình build Vite, từng bước

1. Chạy {{npm run build}} → Vite dùng Rollup bundle code, sinh thư mục {{dist/}}.
2. Mỗi file JS/CSS được đặt tên kèm hash nội dung: {{index-B7fK9a.js}}, {{style-C3mN1p.css}}. Hash thay đổi khi nội dung thay đổi → trình duyệt thấy URL mới và tải lại.
3. {{index.html}} **không có hash** trong tên, luôn tên {{index.html}}, nhưng tham chiếu tới file JS/CSS đã hash.
4. Vite tự động chèn {{<script type="module" src="/assets/index-B7fK9a.js">}} vào {{index.html}}.
5. Chunking: Vite tách {{vendor}} (thư viện), {{async component}} (lazy load) thành file riêng → trình duyệt tải song song và cache riêng từng chunk.

### Phục vụ file tĩnh từ Spring Boot

Cách 1: Copy toàn bộ {{dist/}} vào {{src/main/resources/static/}} → Spring Boot tự phục vụ qua {{DefaultServlet}} (không code thêm).
Cách 2: Giữ {{dist/}} ngoài, cấu hình {{ResourceHandler}} trỏ đến thư mục tuyệt đối (linh hoạt khi frontend/build tách repo).

~~~java
@Configuration
public class StaticResourceConfig implements WebMvcConfigurer {
    @Value("\${frontend.dist.path:classpath:/static}")
    String distPath;

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/**")
                .addResourceLocations(distPath)
                .setCacheControl(CacheControl.maxAge(365, ChronoUnit.DAYS).cachePublic()) // assets hashed
                .resourceChain(true)
                .addResolver(new PathResourceResolver() {
                    @Override
                    protected Resource getResource(String resourcePath, Resource location) throws IOException {
                        Resource requested = location.createRelative(resourcePath);
                        if (requested.exists() && requested.isReadable()) return requested;
                        // Fallback CHỈ cho route frontend (history mode): route API (/api/**) không tìm thấy để Spring trả 404
                        if (resourcePath.startsWith("/api")) return null;
                        return location.createRelative("index.html");
                    }
                });
    }
}
~~~

Giải thích: {{resourceChain(true)}} bật resolver chuỗi; {{PathResourceResolver}} tùy chỉnh: nếu file tồn tại thì trả file, không thì trả {{index.html}} (fallback history mode). {{CacheControl.maxAge(365 days)}} cho assets hashed; {{index.html}} không cache (xem dưới).

### History mode fallback: tại sao cần và cách hoạt động

Vue Router history mode dùng {{pushState}} thay đổi URL mà không tải lại trang. Khi người dùng F5 tại {{/users/123}} hoặc chia sẻ link, trình duyệt gửi {{GET /users/123}} đến server. Server **không có file** {{/users/123}} → phải trả {{index.html}} để Vue Router tiếp quản route client-side.

Spring Boot fallback: {{PathResourceResolver}} ghi đè {{getResource}} → nếu không tìm thấy file thì trả {{index.html}}. Lưu ý: **chỉ fallback cho route không phải API** (API nên trả 404 để client biết lỗi). Cách tách: API đặt dưới {{/api/**}}, frontend route đặt các path khác.

### Cache-busting và header cache

| Loại file | Tên file | Cache-Control | Giải thích |
|---|---|---|---|
| JS/CSS/assets | Có hash ({{index-B7fK9a.js}}) | {{public, max-age=31536000, immutable}} | Nội dung không bao giờ đổi, cache 1 năm an toàn |
| index.html | Không hash | {{no-cache, must-revalidate}} | Luôn kiểm tra server (ETag/Last-Modified) trước khi dùng bản cache |
| favicon, manifest | Có thể có hash | {{public, max-age=86400}} | Cache 1 ngày |

{{immutable}} báo cho trình duyệt: file này **không bao giờ thay đổi** khi đã tải, không cần gửi request kiểm tra (conditional request) nữa.

### So sánh deploy: Jar đơn lẻ vs Tách frontend/backend

| Cách | Ưu điểm | Nhược điểm | Khi dùng |
|---|---|---|---|
| Build frontend → copy vào {{resources/static}} → {{mvn package}} → 1 JAR | CI/CD đơn giản (1 artifact), deploy 1 lần, không cần CDN | Build chậm hơn, frontend/backend gắn chặt version | Team nhỏ, deploy đơn giản, ít thay đổi frontend |
| Tách build: CI build frontend đẩy lên S3/CDN, backend deploy riêng | Build song song, CDN nhanh toàn cầu, rollback frontend riêng | CORS, version sync phức tạp, 2 pipeline | Team lớn, traffic cao, cần CDN toàn cầu |

### Lỗi hay gặp (production pitfalls)

- **Quên fallback index.html** → F5 trang con báo 404. Nguyên nhân: {{ResourceHandler}} không xử lý route không có file.
- **Cache {{index.html}} quá lâu** → người dùng thấy giao diện cũ sau deploy. Phải {{no-cache}} hoặc {{max-age=0, must-revalidate}}.
- **Không tách API path** → fallback {{index.html}} nuốt lỗi 404/500 của API, client nhận HTML thay vì JSON.
- **Hash không đổi khi code thay** → Vite config {{build.assetsDir}} sai hoặc không bật {{cssCodeSplit}}.
- **Gzip/Brotli chưa bật** → file JS 500 KB tải chậm. Nginx/Spring Boot {{CompressionFilter}} nên bật nén.
- **Content-Security-Policy chặn inline script** → Vite dev inject script, production build không inline (trừ preload), nhưng CSP {{script-src 'self'}} vẫn cần cho phép {{'unsafe-eval'}} nếu dùng một số thư viện (tránh bằng cách không dùng {{new Function}}).

### Ví dụ đời thực

Hệ thống quản lý kho 200 màn hình, 5000 người dùng đồng thời. Deploy 1 JAR (frontend + backend) lên Kubernetes.
- Build CI: {{npm ci && npm run build}} (45 giây) → {{mvn package -DskipTests}} (2 phút) → JAR 45 MB.
- Assets hashed cache 1 năm: log CDN thấy 98% request assets trả 304 Not Modified sau lần đầu.
- {{index.html}} {{no-cache}}: mỗi lần deploy mới, người dùng F5 thấy giao diện mới ngay, không cần xóa cache thủ công.
- Một lần quên fallback history mode: nhân viên F5 trang {{/admin/users/123}} gặp trang trắng 404, mất 30 phút debug. Sau khi thêm {{PathResourceResolver}} fallback, không còn sự cố.
- Bật Brotli trên Nginx: {{index-B7fK9a.js}} từ 480 KB xuống 140 KB, FCP giảm từ 1.8s xuống 1.1s trên 4G.

### Trả lời mẫu khi phỏng vấn

Vite build ra thư mục dist với file JS/CSS có tên hash (ví dụ index-B7fK9a.js), index.html tham chiếu đến chúng. Spring Boot phục vụ static từ classpath:/static hoặc cấu hình ResourceHandler trỏ thư mục dist. History mode cần fallback: route client như /users/123 không có file thật, server phải trả index.html để Vue Router tiếp quản; tôi dùng PathResourceResolver ghi đè getResource, chỉ cho route không phải API để API vẫn trả 404 thay vì nhận HTML. Cache-busting nhờ tên file hash: assets cache 1 năm với immutable, index.html no-cache để mỗi deploy thấy giao diện mới mà không phải xóa cache. Pitfall: quên fallback gây 404 khi F5, cache index.html lâu gây giao diện cũ, và fallback nuốt lỗi 404 của API nếu không tách path /api; vì vậy tách build frontend trong CI rồi copy vào resources/static, bật Brotli/Gzip và CSP chỉ cho self, đồng thời đo FCP/LCP sau mỗi thay đổi.

> Senior tip: Assets hash = immutable cache 1 năm; index.html = no-cache; fallback index.html CHỈ cho route không phải API (API để 404). Đo bằng Lighthouse: FCP < 1.8s, LCP < 2.5s. Nginx bật Brotli + gzip_static cho assets.`,
  tags: ['vite', 'deploy', 'spring-boot', 'spa'],
  follow: ['hash routing vs history', 'nginx fallback', 'cache headers', 'brotli compression']
},
{
  id: 'frontend-023',
  topic: 'frontend',
  level: 'senior',
  q: 'Test frontend (Vitest + Vue Test Utils) ở mức khái niệm: unit test component, mock API, coverage như thế nào?',
  a: `**Tóm tắt:** Vitest là test runner chạy trên Vite (transform ESM nhanh, không cần babel), Vue Test Utils (VTU) mount component ảo để kiểm tra render, interaction, emitted events. Mock API bằng {{vi.mock()}} (module mock) hoặc MSW (Mock Service Worker - intercept network ở cấp HTTP). Coverage đo bởi v8/istanbul, nhưng mục tiêu là test **behavior** (hành vi người dùng nhìn thấy) chứ không phải implementation details.

### Unit test component với Vue Test Utils, từng bước

1. {{mount(Component, options)}} → trả về {{wrapper}}. Options của {{mount}} gồm {{props}} và {{global}} (chứa plugins, stubs, mocks).
2. {{wrapper.find(selector)}} / {{wrapper.findAll(selector)}} tìm element/component con (hỗ trợ CSS selector, {{data-testid}}, component reference).
3. {{wrapper.text()}}, {{wrapper.html()}}, {{wrapper.attributes()}} lấy nội dung để assert.
4. {{await wrapper.find('button').trigger('click')}} kích hoạt sự kiện (click, input, submit...). {{await}} bắt buộc vì Vue cập nhật DOM bất đồng bộ (nextTick).
5. {{wrapper.emitted('event-name')}} kiểm tra component emit event đúng payload.
6. {{flushPromises()}} (từ VTU) chờ tất cả microtask (Promise, await) xong trước khi assert kết quả async.

Ví dụ test form đăng nhập:

~~~text
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import LoginForm from '@/components/LoginForm.vue'
import { useAuthStore } from '@/stores/auth'

vi.mock('@/stores/auth') // mock store

describe('LoginForm', () => {
  let wrapper
  let authStore

  beforeEach(() => {
    authStore = { login: vi.fn().mockResolvedValue(true), error: null }
    vi.mocked(useAuthStore).mockReturnValue(authStore)

    wrapper = mount(LoginForm, {
      global: { stubs: { 'router-link': true } } // stub component con phức tạp
    })
  })

  it('hiện lỗi khi để trống email', async () => {
    await wrapper.find('button[type="submit"]').trigger('click')
    expect(wrapper.text()).toContain('Email là bắt buộc')
  })

  it('gọi store.login và chuyển hướng khi đúng', async () => {
    await wrapper.find('input[type="email"]').setValue('a@b.c')
    await wrapper.find('input[type="password"]').setValue('123456')
    await wrapper.find('button[type="submit"]').trigger('click')
    await flushPromises() // chờ await login() xong

    expect(authStore.login).toHaveBeenCalledWith('a@b.c', '123456')
    expect(wrapper.emitted('navigate')).toBeTruthy()
  })
})
~~~

### Mock API: vi.mock vs MSW (Mock Service Worker)

| Cách | Cách hoạt động | Ưu điểm | Nhược điểm | Khi dùng |
|---|---|---|---|---|
| {{vi.mock('axios')}} | Thay thế module {{axios}} bằng object mock tại lúc import | Nhanh, không cần setup server, kiểm soát chính xác trả về gì | Không test được logic axios interceptor, retry, timeout thực tế | Unit test component, logic gọi API đơn giản |
| MSW ({{setupWorker}}/{{setupServer}}) | Intercept request ở cấp HTTP (Service Worker browser / Node {{http}}) | Sát thực tế: test được interceptor, retry, CORS, network error, streaming | Setup phức tạp hơn, chạy chậm một chút | Integration test, E2E test, test error handling mạng |

Ví dụ {{vi.mock}} cho axios:

~~~text
import axios from 'axios'
vi.mock('axios')

it('xử lý lỗi 401 từ API', async () => {
  vi.mocked(axios.post).mockRejectedValueOnce({
    response: { status: 401, data: { message: 'Unauthorized' } }
  })
  const wrapper = mount(LoginForm)
  await wrapper.find('button').trigger('click')
  await flushPromises()
  expect(wrapper.text()).toContain('Phiên đăng nhập hết hạn')
})
~~~

Ví dụ MSW (file {{mocks/handlers.js}}):

~~~text
import { http, HttpResponse } from 'msw'

export const handlers = [
  http.post('/api/login', async ({ request }) => {
    const body = await request.json()
    if (body.email === 'fail@test.com') {
      return HttpResponse.json({ message: 'Sai mật khẩu' }, { status: 401 })
    }
    return HttpResponse.json({ token: 'fake-jwt-token' })
  })
]
~~~

Setup trong {{vitest.setup.js}}:
~~~text
import { setupServer } from 'msw/node'
import { handlers } from './mocks/handlers'
export const server = setupServer(...handlers)
beforeAll(() => server.listen())
afterEach(() => server.resetHandlers())
afterAll(() => server.close())
~~~

### Coverage: đo lường và hiểu đúng

{{vitest run --coverage}} dùng v8 (mặc định) hoặc istanbul. Báo cáo: {{lines}}, {{functions}}, {{branches}}, {{statements}}.

- **Ngưỡng CI phổ biến**: 80% lines/branches, 100% functions quan trọng.
- **Coverage là chỉ số, không phải mục tiêu**: 100% coverage có thể vẫn bỏ sót bug nếu test implementation details.
- **Test behavior**: kiểm tra *người dùng thấy gì* (text, class, disabled, emit) thay vì *biến nội bộ là gì*.

### Lỗi hay gặp (production pitfalls)

- **Test implementation details**: assert {{wrapper.vm.internalVar === 5}} → refactor code làm vỡ test mà behavior không đổi. Chỉ test public API: props, events, DOM, emitted events.
- **Quên {{await}} / {{flushPromises()}}**: test async chạy trước khi Vue cập nhật DOM → false positive (test pass nhưng thực tế sai).
- **Mock quá sâu**: mock hàm helper nội bộ thay vì mock boundary (axios, store, router) → test không phản ánh thực tế.
- **Không cleanup**: {{vi.useFakeTimers()}} không {{vi.useRealTimers()}} → test sau bị ảnh hưởng. Dùng {{afterEach(() => vi.restoreAllMocks())}}.
- **Mount component có {{provide/inject}} hoặc Pinia/router** mà không setup global plugins → lỗi {{injection "Symbol(xxx)" not found}}.
- **Snapshot test lạm dụng**: snapshot UI thay đổi thường xuyên → CI fail liên tục, team bỏ qua review snapshot.

### Ví dụ đời thực

Dự án 150 component, 400 test case. CI chạy {{vitest run --coverage}} mất 35 giây (Vite transform ESM nhanh, không bundle).
- Trước đây dùng Jest + babel: 2 phút 30 giây. Chuyển sang Vitest giảm 75% thời gian CI.
- Team đặt ngưỡng coverage 80% lines, 70% branches. Một PR mới thêm feature nhưng coverage giảm 2% → CI fail, buộc viết test cho branch {{error}} chưa cover.
- Bug production: component {{OrderTable}} không hiển thị empty state khi API trả mảng rỗng. Test đã gọi:
~~~text
mount(OrderTable, { props: { data: [] } })
~~~
và assert {{wrapper.text().includes('Không có dữ liệu')}} → bug bị bắt trước khi merge.
- Dùng MSW cho integration test: 20 test case API error (timeout, 500, 401, network error) chạy 3 giây, bắt được 3 bug interceptor axios retry logic sai.

### Trả lời mẫu khi phỏng vấn

Vitest chạy test trên Vite, transform ESM trực tiếp nên nhanh, không cần babel. Vue Test Utils mount component ảo, cho phép tìm element, trigger sự kiện, kiểm tra emit. Mock API hai cách: vi.mock('axios') cho unit test nhanh, MSW intercept HTTP thật cho integration test sát thực tế, giúp test interceptor, retry và lỗi mạng. Coverage đo bằng v8/istanbul, ngưỡng CI 80% lines, nhưng mục tiêu là test behavior (người dùng thấy gì) không phải implementation details, vì 100% coverage vẫn có thể bỏ sót bug. Pitfall: quên await flushPromises khiến test pass mà thực tế sai, test implementation details vỡ khi refactor, mock quá sâu không phản ánh thực tế, và không restore mock làm ảnh hưởng test sau. Selector nên dùng data-testid để ổn định, mock ở boundary (axios, store, router) thay vì hàm nội bộ, và luôn await flushPromises sau trigger async.

> Senior tip: Test behavior (DOM, emit, props) chứ không test biến private. Selector dùng data-testid. Mock axios/store/router ở boundary. Coverage là chỉ số, không phải mục tiêu.`,
  tags: ['vitest', 'vue-test-utils', 'testing'],
  follow: ['msw', 'e2e playwright', 'testing library', 'vi.mock vs msw']
},
{
  id: 'frontend-024',
  topic: 'frontend',
  level: 'senior',
  q: 'Form phức tạp nhiều bước (wizard) trong Vue cần quản lý state, validation và điều hướng như thế nào?',
  a: `**Tóm tắt:** Wizard chia form thành các bước (step), mỗi bước là một component con. State tập trung (Pinia store hoặc reactive ở parent) giữ toàn bộ dữ liệu qua các bước. Validation chạy **từng bước** trước khi cho next, và **toàn bộ** trước submit cuối. Điều hướng next/back có guard ngăn chuyển bước nếu validation fail. Persist draft vào {{sessionStorage}} để không mất dữ liệu khi người dùng F5 hoặc đóng tab.

### Kiến trúc state tập trung

Không để state rải rác ở từng step component. Step component **chỉ render UI**, bind {{v-model}} vào state tập trung, emit event khi người dùng tương tác (nhưng **không** tự validate hay điều hướng).

~~~text
// stores/wizard.js (Pinia setup store)
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useWizardStore = defineStore('wizard', () => {
  // State: toàn bộ dữ liệu form
  const formData = ref({
    step1: { fullName: '', email: '', phone: '' },
    step2: { address: '', city: '', zipCode: '' },
    step3: { cardNumber: '', expiry: '', cvv: '' }
  })

  // State: bước hiện tại (1-based)
  const currentStep = ref(1)
  const totalSteps = 3

  // Validation rules cho từng bước (dùng object đơn giản, hoặc Zod/VeeValidate)
  const rules = {
    1: {
      fullName: [(v) => v.length >= 2 || 'Họ tên ít nhất 2 ký tự'],
      email: [(v) => /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(v) || 'Email không hợp lệ'],
      phone: [(v) => /^\\d{10,11}$/.test(v) || 'SĐT 10-11 số']
    },
    2: {
      address: [(v) => v.length >= 5 || 'Địa chỉ quá ngắn'],
      city: [(v) => v.length > 0 || 'Chọn thành phố'],
      zipCode: [(v) => /^\\d{5,6}$/.test(v) || 'Mã bưu chính 5-6 số']
    },
    3: {
      cardNumber: [(v) => /^\\d{16}$/.test(v.replace(/\\s/g, '')) || 'Số thẻ 16 số'],
      expiry: [(v) => /^(0[1-9]|1[0-2])\\/\\d{2}$/.test(v) || 'MM/YY'],
      cvv: [(v) => /^\\d{3}$/.test(v) || 'CVV 3 số']
    }
  }

  // Computed: errors của bước hiện tại
  const currentErrors = computed(() => {
    const stepData = formData.value['step' + currentStep.value]
    const stepRules = rules[currentStep.value]
    const errors = {}
    Object.keys(stepRules).forEach(key => {
      for (const rule of stepRules[key]) {
        const msg = rule(stepData[key])
        if (msg !== true) { errors[key] = msg; break }
      }
    })
    return errors
  })

  // Computed: bước hiện tại có valid không
  const isCurrentStepValid = computed(() => Object.keys(currentErrors.value).length === 0)

  // Actions
  function nextStep() {
    if (isCurrentStepValid.value && currentStep.value < totalSteps) {
      currentStep.value++
      persistDraft()
    }
  }

  function prevStep() {
    if (currentStep.value > 1) {
      currentStep.value--
    }
  }

  function goToStep(step) {
    // Chỉ cho đi tới bước đã hoàn thành hoặc bước hiện tại
    const allPreviousValid = Array.from({ length: step - 1 }, (_, i) => i + 1)
      .every(s => validateStep(s))
    if (allPreviousValid || step === currentStep.value) {
      currentStep.value = step
    }
  }

  function validateStep(step) {
    const stepData = formData.value['step' + step]
    const stepRules = rules[step]
    return Object.keys(stepRules).every(key => stepRules[key].every(rule => rule(stepData[key]) === true))
  }

  function validateAll() {
    return [1, 2, 3].every(validateStep)
  }

  // Persist/restore draft
  const DRAFT_KEY = 'wizard-draft-registration'
  function persistDraft() {
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({
        formData: formData.value,
        currentStep: currentStep.value,
        timestamp: Date.now()
      }))
    } catch (e) { /* quota exceeded, ignore */ }
  }

  function restoreDraft() {
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY)
      if (raw) {
        const draft = JSON.parse(raw)
        // Chỉ restore nếu draft không quá cũ (24h)
        if (Date.now() - draft.timestamp < 24 * 60 * 60 * 1000) {
          formData.value = draft.formData
          currentStep.value = draft.currentStep
        }
      }
    } catch (e) { /* corrupted, ignore */ }
  }

  function clearDraft() {
    sessionStorage.removeItem(DRAFT_KEY)
  }

  // Submit cuối
  async function submit() {
    if (!validateAll()) return { success: false, errors: 'Form chưa hợp lệ' }
    try {
      const res = await api.post('/register', formData.value)
      clearDraft()
      return { success: true, data: res.data }
    } catch (e) {
      return { success: false, errors: e.response?.data }
    }
  }

  return {
    formData, currentStep, totalSteps, currentErrors, isCurrentStepValid,
    nextStep, prevStep, goToStep, validateStep, validateAll, submit,
    persistDraft, restoreDraft, clearDraft
  }
})
~~~

### Component cha điều phối (WizardContainer.vue)

~~~text
<script setup>
import { onMounted } from 'vue'
import { useWizardStore } from '@/stores/wizard'
import Step1 from './Step1.vue'
import Step2 from './Step2.vue'
import Step3 from './Step3.vue'
import StepIndicator from './StepIndicator.vue'

const store = useWizardStore()

onMounted(() => store.restoreDraft())

const steps = [
  { id: 1, title: 'Thông tin cá nhân', component: Step1 },
  { id: 2, title: 'Địa chỉ', component: Step2 },
  { id: 3, title: 'Thanh toán', component: Step3 }
]
const CurrentStep = computed(() => steps.find(s => s.id === store.currentStep)?.component)
</script>

<template>
  <div class="wizard">
    <StepIndicator :steps="steps" :current="store.currentStep" />

    <component :is="CurrentStep" v-bind="store.formData['step' + store.currentStep]" />

    <div class="wizard-actions">
      <button @click="store.prevStep" :disabled="store.currentStep === 1">Quay lại</button>
      <button v-if="store.currentStep < store.totalSteps"
              @click="store.nextStep"
              :disabled="!store.isCurrentStepValid">Tiếp theo</button>
      <button v-else @click="handleSubmit" :disabled="store.submitting">
        {{ store.submitting ? 'Đang xử lý...' : 'Hoàn tất' }}
      </button>
    </div>

    <div v-if="store.currentErrors" class="errors">
      <span v-for="(msg, field) in store.currentErrors" :key="field">{{ msg }}</span>
    </div>
  </div>
</template>
~~~

### Validation: client-side và server-side

| Lớp | Vị trí | Kiểm tra gì | Ví dụ |
|---|---|---|---|
| Client step | Trước {{nextStep()}} | Định dạng, bắt buộc, độ dài | Email regex, SĐT 10 số |
| Client all | Trước {{submit()}} | Cross-field, logic nghiệp vụ | Tổng tiền > 0, ngày hết hạn > hôm nay |
| Server | API {{/register}} | Toàn vẹn dữ liệu, trùng lặp, quyền | Email đã tồn tại, thẻ hết hạn, hạn mức |

**Quan trọng**: Client validation cho UX (phản hồi ngay), Server validation cho bảo mật (không thể bypass). Không bao giờ tin client validation.

### Điều hướng có guard (Navigation Guard)

- {{nextStep()}} chỉ cho chuyển nếu {{isCurrentStepValid === true}}.
- {{goToStep(step)}} kiểm tra tất cả bước trước đó đã valid (ngăn nhảy bước).
- Vue Router {{beforeRouteLeave}} guard: nếu form {{dirty}} (có thay đổi so với draft ban đầu) và chưa submit, hiện confirm "Bạn có thay đổi chưa lưu, thoát sẽ mất dữ liệu?".

~~~text
// Trong component cha hoặc composable useWizardGuard
import { useRouter } from 'vue-router'

const router = useRouter()
let initialDraft = null

function markInitial() {
  initialDraft = JSON.stringify(store.formData.value)
}

function isDirty() {
  return JSON.stringify(store.formData.value) !== initialDraft
}

router.beforeEach((to, from, next) => {
  if (from.name === 'wizard' && to.name !== 'wizard' && isDirty() && !store.submitted) {
    if (confirm('Bạn có thay đổi chưa lưu. Thoát sẽ mất dữ liệu?')) {
      next()
    } else {
      next(false)
    }
  } else {
    next()
  }
})

// Cũng cần beforeunload cho F5/đóng tab
window.addEventListener('beforeunload', (e) => {
  if (isDirty() && !store.submitted) {
    e.preventDefault()
    e.returnValue = ''
  }
})
~~~

### Persist draft: sessionStorage vs localStorage

| Đặc điểm | sessionStorage | localStorage |
|---|---|---|
| Đời sống | Mất khi đóng tab/trình duyệt | Vô hạn cho đến khi xóa |
| Phù hợp | Wizard session-based (đăng ký, checkout) | Form dài ngày (bài viết, cấu hình) |
| Dung lượng | ~5-10 MB | ~5-10 MB |
| An toàn | Tự xóa khi session kết thúc | Cần clear thủ công |

Wizard dùng {{sessionStorage}}: người dùng đóng tab -> draft tự mất, không rác. Key draft nên chứa version/form ID để invalidate khi schema thay đổi.

### Lỗi hay gặp (production pitfalls)

- **State rải rác ở step component**: step tự validate, tự next → logic phân tán, khó debug, bug "bước 2 valid nhưng bước 1 sai vẫn next được".
- **Validation chỉ client**: attacker POST trực tiếp API → dữ liệu rác. Luôn validate server.
- **Quên persist draft**: người dùng F5 mất 10 phút nhập liệu → phàn nàn, churn.
- **Không guard điều hướng**: người dùng bấm Back browser khi ở bước 3 → mất dữ liệu bước 2,3.
- **Submit trùng (double submit)**: không disable nút khi submitting, không idempotency key → tạo 2 tài khoản.
- **Draft không invalidate khi deploy**: schema form đổi (thêm field), draft cũ load ra lỗi. Thêm {{version}} vào draft key.
- **Validation cross-field ở client phức tạp**: ví dụ "nếu chọn quốc gia Việt Nam thì zipCode bắt buộc 5 số, Mỹ thì 5 hoặc 9 số". Nên đẩy logic này lên server, client chỉ validate cơ bản.

### Ví dụ đời thực

Hệ thống đăng ký tài khoản ngân hàng 3 bước: Thông tin cá nhân → Địa chỉ → Xác minh OTP.
- 5000 lượt bắt đầu/ngày, 35% drop ở bước 2 (địa chỉ phức tạp).
- Thêm {{sessionStorage}} draft: người dùng F5 ở bước 3 vẫn quay lại bước 3, dữ liệu giữ nguyên. Tỷ lệ hoàn thành tăng từ 65% lên 78%.
- Validation server bắt email trùng: trước đây client không check, server trả 400, người dùng quay lại bước 1 nhập lại. Thêm debounced check email API ở bước 1 (blur) → giảm 40% lỗi trùng ở submit.
- Double submit: không disable nút "Hoàn tất", network chậm → người dùng bấm 2 lần → 2 tài khoản trùng. Thêm {{submitting}} flag + idempotency key → 0 case trùng sau fix.

### Trả lời mẫu khi phỏng vấn

Wizard chia form thành các bước, state tập trung ở Pinia (hoặc parent reactive) để giữ dữ liệu qua bước. Mỗi bước là component con chỉ render UI, bind v-model vào state chung. Validation chạy từng bước trước khi next (client-side: định dạng, bắt buộc), và toàn bộ trước submit cuối. Điều hướng có guard: nextStep chỉ cho khi step hiện tại valid, goToStep kiểm tra các bước trước đã valid. Persist draft vào sessionStorage để F5/đóng tab không mất dữ liệu. Server validate lại toàn bộ (email trùng, logic nghiệp vụ) và dùng idempotency key chống double submit. Pitfall: state rải rác, chỉ validate client, quên persist draft, không guard điều hướng.

> Senior tip: State tập trung 1 chỗ, step component "ngu" chỉ render. Validation client cho UX, server cho bảo mật. sessionStorage draft tự mất khi đóng tab. Idempotency key trên nút submit cuối. Guard beforeRouteLeave + beforeunload cho dirty form.`,
  tags: ['form', 'wizard', 'validation'],
  follow: ['vuelidate', 'zod', 'sessionStorage', 'idempotency key']
},
{
  id: 'frontend-025',
  topic: 'frontend',
  level: 'mid',
  q: 'i18n trong Vue/Spring Boot: quản lý bản dịch, pluralization, lazy load locale như thế nào?',
  a: `**Tóm tắt:** {{vue-i18n}} quản lý bản dịch theo locale (vi, en, ja...), dùng key-based message ({{$t('key')}}), hỗ trợ pluralization (số ít/nhiều) theo quy tắc từng ngôn ngữ, và lazy-load locale file khi người dùng chuyển ngôn ngữ để giảm bundle ban đầu. Backend Spring Boot có thể dùng {{MessageSource}} trả về message theo {{Accept-Language}}, hoặc frontend tự quản lý toàn bộ i18n (backend chỉ trả error code).

### vue-i18n cốt lõi

1. **Cài đặt**: {{npm i vue-i18n@9}} (Vue 3 dùng v9+).
2. **Tạo instance**: cấu hình {{legacy: false}} (dùng Composition API), {{fallbackLocale: 'en'}}, {{globalInjection: true}} (cho phép {{$t}} trong template không cần {{useI18n}}).
3. **Message format**: JSON phẳng hoặc nested object. Key nên **namespace theo feature** để tránh trùng: {{auth.login.title}}, {{product.list.empty}}.
4. **Dùng trong template**: dùng directive {{v-t}} hoặc interpolation.
5. **Dùng trong Composition API**: {{useI18n()}} trả về {{t}}, {{n}} (plural), {{d}} (datetime/number), {{locale}}.

~~~text
// i18n/index.js
import { createI18n } from 'vue-i18n'

export const i18n = createI18n({
  legacy: false,
  globalInjection: true,
  locale: 'vi',
  fallbackLocale: 'en',
  messages: {
    vi: { auth: { login: { title: 'Đăng nhập', btn: 'Đăng nhập' } } },
    en: { auth: { login: { title: 'Sign In', btn: 'Sign In' } } }
  },
  // Pluralization rules tùy chỉnh (mặc định đã có cho vi, en, ja...)
  pluralizationRules: {
    // Vi: không phân biệt số ít/nhiều (1 item, 2 items -> cùng dạng)
    'vi': (choice, choicesLength) => 0
  }
})

// main.js
app.use(i18n)
~~~

### Pluralization (số ít/nhiều) chi tiết

Mỗi ngôn ngữ có quy tắc plural khác nhau. {{vue-i18n}} dùng **CLDR plural rules** (Unicode). Cú pháp message dùng pipe {{|}} tách các form.

| Ngôn ngữ | Forms (CLDR) | Ví dụ key {{apple}} |
|---|---|---|
| English (en) | 2: {{one}}, {{other}} | no apples | one apple | {count} apples |
| Vietnamese (vi) | 1: {{other}} | {count} quả táo (chỉ 1 form) |
| Japanese (ja) | 1: {{other}} | {count} items (dùng bản dịch) |
| Arabic (ar) | 6: {{zero}}, {{one}}, {{two}}, {{few}}, {{many}}, {{other}} | Phức tạp, cần 6 form |

Trong template: dùng directive {{v-tc}}.

~~~text
// messages/en.json
{
  "cart": {
    "itemCount": "no items | one item | {count} items"
  }
}

// messages/vi.json
{
  "cart": {
    "itemCount": "{count} món hàng"
  }
}

// Component
// count = 0 -> "no items" (en) / "0 món hàng" (vi)
// count = 1 -> "one item" (en) / "1 món hàng" (vi)
// count = 5 -> "5 items" (en) / "5 món hàng" (vi)
~~~

**ICU MessageFormat** (nâng cao): cho phép điều kiện phức tạp, select, date/time format. {{vue-i18n}} hỗ trợ qua {{@intlify/message-compiler}}.

### Lazy load locale file (giảm bundle size)

Mặc định {{messages}} nạp tất cả locale → bundle to. Chỉ nạp locale hiện tại, load locale khác khi cần.

~~~text
// i18n/index.js (lazy load pattern)
import { createI18n } from 'vue-i18n'

// Chỉ nạp locale mặc định (vi) ngay
import vi from './locales/vi.json'

const i18n = createI18n({
  legacy: false,
  globalInjection: true,
  locale: 'vi',
  fallbackLocale: 'en',
  messages: { vi },
  missingWarn: false,
  fallbackWarn: false
})

// Hàm load locale động
export async function loadLocale(locale) {
  if (i18n.global.availableLocales.includes(locale)) return

  try {
    // Dynamic import: Vite/Webpack tách file chunk per locale
    const messages = await import('./locales/' + locale + '.json')
    i18n.global.setLocaleMessage(locale, messages.default)
    // Nếu locale hiện tại là fallback và locale mới load xong, có thể switch
  } catch (e) {
    console.warn('Locale ' + locale + ' không tồn tại')
  }
}

// Component chuyển ngôn ngữ
// async function switchLang(lang) {
//   await loadLocale(lang)
//   i18n.global.locale.value = lang
//   localStorage.setItem('locale', lang)
// }
~~~

File locale tách biệt (Vite tự động code-split):
- {{locales/vi.json}} (load ngay)
- {{locales/en.json}}, {{locales/ja.json}} (load khi cần, chunk riêng)

### Backend Spring Boot: MessageSource vs Frontend-only

**Cách 1: Backend trả message đã dịch (MessageSource)**
- Spring {{MessageSource}} nạp {{messages_vi.properties}}, {{messages_en.properties}}.
- Controller nhận {{Accept-Language}} header hoặc {{LocaleContextHolder}}, trả {{messageSource.getMessage(key, args, locale)}}.
- Ưu: logic dịch tập trung backend, frontend chỉ hiển thị.
- Nhược: mỗi request cần header locale, API response to hơn, khó cache CDN.

**Cách 2: Backend chỉ trả error code / i18n key, frontend tự dịch (khuyên dùng cho SPA)**
- API trả object chứa {{errorCode}} và {{i18nKey}}.
- Frontend dùng {{$t}} với {{i18nKey}} hoặc map {{errorCode}} -> {{i18nKey}}.
- Ưu: API response nhẹ, cacheable, frontend kiểm soát UX (toast, inline error), offline-capable.
- Nhược: phải sync key giữa FE/BE, bản dịch FE có thể lệch BE.

~~~java
// Spring Boot: trả error code thay vì message đã dịch
@PostMapping("/register")
ResponseEntity<?> register(@Valid @RequestBody RegisterDto dto) {
  if (userRepo.existsByEmail(dto.email())) {
    return ResponseEntity
      .status(HttpStatus.CONFLICT)
      .body(new ErrorResponse("AUTH.EMAIL_EXISTS", "auth.errors.emailExists"));
  }
  // ...
}

record ErrorResponse(String errorCode, String i18nKey) {}
~~~

### Cấu trúc thư mục khuyến nghị

~~~text
src/
├── i18n/
│   ├── index.js              # createI18n, loadLocale()
│   └── locales/
│       ├── vi.json           # load ngay
│       ├── en.json           # lazy load
│       ├── ja.json           # lazy load
│       └── index.js          # export all (optional)
├── components/
│   └── LanguageSwitcher.vue  # dùng loadLocale()
~~~

### Lỗi hay gặp (production pitfalls)

- **Hardcode text trong component**: thẻ heading nội dung cố định thay vì {{$t('auth.login.title')}} → không thể dịch.
- **Key không namespace**: {{title}} trùng ở 10 chỗ → sửa 1 chỗ bị ảnh hưởng 9 chỗ khác. Dùng {{feature.component.key}}.
- **Thiếu fallbackLocale**: key thiếu ở locale hiện tại → hiển thị raw key ({{auth.login.title}}) thay vì fallback sang tiếng Anh.
- **Pluralization sai**: copy message EN sang VI nhưng giữ pipe {{|}} → VI hiển thị "no items | one item | 5 items". VI chỉ cần 1 form.
- **Lazy load locale nhưng quên await**: chuyển ngôn ngữ rồi {{$t}} chạy trước khi message load xong → hiện key raw.
- **Không sync key FE/BE**: BE thêm error code mới, FE thiếu key -> hiển thị key raw cho người dùng. CI cần check key coverage.
- **Date/Number format không locale-aware**: {{new Date().toLocaleDateString()}} dùng locale trình duyệt, không dùng {{i18n.global.locale}}. Dùng {{$d(date, 'short')}} của vue-i18n.

### Ví dụ đời thực

Ứng dụng bán hàng đa quốc gia (Việt Nam, Mỹ, Nhật), 200k user/ngày.
- Bundle locale: {{vi.json}} (45 KB), {{en.json}} (42 KB), {{ja.json}} (38 KB). Chỉ load {{vi}} mặc định → bundle chính giảm 80 KB.
- Chuyển ngôn ngữ: user bật Settings -> chọn English -> {{loadLocale('en')}} dynamic import (chunk 42 KB) -> 300ms trên 4G -> giao diện đổi ngôn ngữ ngay, không reload trang.
- Pluralization: giỏ hàng hiển thị "5 món hàng" (VI), "5 items" (EN), "5 items" (JA). Không cần logic {{if count === 1}} trong component.
- Backend chỉ trả {{i18nKey}}: API {{/checkout}} trả object chứa {{errorCode}} và {{i18nKey}}. Frontend toast:
~~~text
$t('checkout.errors.insufficientFunds', { amount: 50000 })
// → "Số dư không đủ, thiếu 50,000đ"
~~~
- CI check: script scan tất cả {{$t('...')}} trong source, đối chiếu với {{vi.json}}, {{en.json}} -> báo key thiếu. Một lần deploy thiếu key {{ja}} cho feature mới -> user Nhật thấy raw key -> rollback 15 phút. Sau khi thêm CI check, 0 incident.

### Trả lời mẫu khi phỏng vấn

vue-i18n quản lý bản dịch theo locale, dùng key-based message {{$t('key')}} với namespace theo feature tránh trùng. Pluralization theo quy tắc CLDR: tiếng Anh 2 form (one/other), tiếng Việt 1 form (other), tiếng Ả Rập 6 form. Message dùng pipe {{|}}: no items | one item | {count} items. Lazy load locale bằng dynamic import: chỉ nạp locale mặc định, load locale khác khi user chuyển ngôn ngữ, Vite tách chunk. Backend Spring Boot nên chỉ trả error code/i18nKey, frontend tự dịch cho UX tốt và API cacheable. Pitfall: hardcode text, key không namespace, thiếu fallbackLocale, plural sai, quên await lazy load. CI cần check key coverage. Nếu locale chưa được load, hãy chờ loadLocale xong trước khi render; đồng thời đọc Accept-Language làm fallback và lưu lựa chọn ngôn ngữ để F5 không bị về mặc định.

> Senior tip: Namespace key: {{feature.component.key}}. FallbackLocale luôn 'en'. Plural VI chỉ 1 form. Backend trả i18nKey, FE tự dịch. Lazy load locale chunk. CI check key coverage giữa source và JSON.`,
  tags: ['i18n', 'vue-i18n', 'localization'],
  follow: ['ICU message format', 'Spring MessageSource', 'locale detection', 'vue-i18n pluralization']
},
{
  id: 'frontend-026',
  topic: 'frontend',
  level: 'senior',
  q: 'Vue 3 reactivity hoạt động từ gốc như thế nào? Hãy giải thích Proxy, cơ chế track/trigger, vì sao destructure reactive làm mất phản ứng, và khi nào dùng toRef/toRefs, shallowRef, markRaw.',
  a: `**Tóm tắt:** Vue 3 bọc dữ liệu trong Proxy. Khi component render, mọi lần đọc thuộc tính được ghi nhận là một phụ thuộc (track); khi có lệnh ghi, Vue tìm đúng những effect phụ thuộc và xếp lịch chạy lại (trigger). ref là một object { value } có getter/setter nên thay thế cả giá trị vẫn bắt được; reactive chỉ nhận object và trả về proxy. Destructure reactive lấy giá trị ra khỏi proxy, giống Java truyền primitive theo giá trị, nên thay đổi biến local không ảnh hưởng object gốc.

### Cơ chế bên trong, từng bước

1. Mỗi component có một effect chính là hàm render. Khi chạy, Vue đặt effect đó vào biến toàn cục activeEffect.
2. Trong lúc render, đọc {{state.count}} làm Proxy chạy get trap, gọi track(target, 'count'): tìm map phụ thuộc của object và thêm effect vào tập effect của key count.
3. Khi gán {{state.count}} = 5, Proxy chạy set trap: ghi giá trị bằng Reflect.set rồi gọi trigger(target, 'count') lấy đúng tập effect ở bước 2 và đưa vào hàng đợi job.
4. Vue gom job trong cùng một tick (nextTick), khử trùng lặp, sau đó chạy lại component. Nhờ vậy 10 lần đổi giá trị trong một hàm chỉ render 1 lần.

ref khác reactive ở chỗ nào:

- {{ref(0)}} tạo object có value; getter/setter nằm trong value nên gán {{page.value}} = 2 là một phép ghi thuộc tính, Proxy bắt được. Dùng cho number, string, boolean, hoặc khi cần thay thế cả object.
- {{reactive(obj)}} chỉ nhận object và trả proxy; đọc thuộc tính lồng nhau cũng được bọc proxy (deep, lazy: chỉ bọc khi có truy cập).
- Trong template, ref tự động bọc: viết {{page}} in ra 1, không cần {{page.value}}. Trong JavaScript phải viết {{page.value}}.

### Vì sao destructure làm mất phản ứng

~~~text
const state = reactive({ count: 0 });
const { count } = state;              // count là số 0, đã rời proxy
state.count = 1;                      // state đổi, count vẫn 0
const { count: c } = toRefs(state);   // c là ref, giữ liên kết
c.value = 2;                          // state.count = 2
~~~

Giống Java: {{state}} là một object, destructure là copy field ra biến local. Muốn giữ liên kết phải giữ reference (toRef/toRefs), không copy giá trị.

### Bảng chọn công cụ

| Công cụ | Dùng khi | Lưu ý |
|---|---|---|
| ref | primitive, hoặc cần thay cả object | trong JS phải .value |
| reactive | object có cấu trúc, không gán lại cả biến | không destructure |
| toRef / toRefs | cần destructure mà vẫn giữ liên kết | toRefs trả object gồm nhiều ref |
| shallowRef | mảng hoặc object lớn, chỉ thay cả khối | sửa bên trong không cập nhật |
| markRaw | class instance, object thư viện thứ ba | Vue không bao giờ bọc proxy |

### Ví dụ code

~~~text
import { reactive, ref, toRefs, shallowRef, markRaw } from 'vue';

const state = reactive({ count: 0, user: { name: 'An' } });
const { count: countRef } = toRefs(state);  // giữ liên kết
countRef.value++;                           // state.count = 1

const page = ref(1);                        // ref bọc trong { value }
page.value++;                               // trong JS phải có .value

const big = shallowRef({ rows: [] });       // chỉ theo dõi khi thay cả object
big.value = { rows: [1, 2, 3] };            // cập nhật
big.value.rows.push(4);                     // KHÔNG cập nhật (shallow)

const map = markRaw(new Map());             // Vue không bọc map này
~~~

### Lỗi hay gặp

- Destructure reactive rồi gán: giao diện không đổi, thường mất 1–2 giờ mới thấy nguyên nhân.
- Viết {{page.value}} trong template: template đã tự bọc, .value trở thành undefined nên ô trống.
- Bọc object của thư viện (axios instance, dayjs, Three.js) bằng reactive: proxy làm chậm và có thể hỏng this; dùng markRaw.
- So sánh reference (===) giữa proxy và object gốc: chúng là hai object khác nhau, thư viện bên thứ ba dễ hiểu nhầm.
- watch một reactive object: mặc định deep, vô tình theo dõi cả danh sách 5000 dòng.
- Gán lại biến reactive (state = reactive(...)): biến mất khỏi mọi component đang dùng proxy cũ.

### Ví dụ đời thực

Bảng 5000 dòng, mỗi dòng là một object trong reactive([]). Khi đổi sắp xếp, Vue phải bọc proxy 5000 phần tử; đo bằng performance.now thấy một lần sort mất 1,9 giây. Đổi sang shallowRef và thay cả mảng mới, cùng thao tác còn 18 ms. Lý do: component chỉ đọc cả mảng, không cần theo dõi từng field của từng dòng, nên bọc sâu là lãng phí.

### Trả lời mẫu khi phỏng vấn

Vue 3 dùng Proxy để bọc dữ liệu. Khi component render, mỗi lần đọc thuộc tính được ghi nhận là phụ thuộc; khi ghi, Vue chỉ chạy lại những component phụ thuộc đúng thuộc tính đó. ref là object có value với getter setter, dùng cho primitive hoặc khi cần thay cả object; reactive bọc object và trả proxy, đọc lồng nhau vẫn được theo dõi. Trong template ref tự bọc, trong JS phải dùng .value. Destructure reactive làm mất phản ứng vì nó copy giá trị ra khỏi proxy, giống Java truyền primitive theo giá trị; muốn giữ liên kết thì dùng toRef hoặc toRefs. shallowRef dùng cho mảng lớn khi chỉ thay cả khối, markRaw cho object của thư viện để Vue không bọc proxy. Tôi chọn theo dữ liệu: primitive thì ref, object có cấu trúc thì reactive, danh sách lớn thì shallowRef, object bên thứ ba thì markRaw.

> Senior tip: Đo trước khi tối ưu: proxy chỉ đắt khi component đọc từng field của hàng nghìn object. Danh sách lớn thì shallowRef và thay mảng mới; đừng reactive từng phần tử.`,
  tags: ['vue3', 'reactivity', 'proxy', 'ref', 'reactive'],
  follow: ['toRef và toRefs khác nhau thế nào', 'computed cache hoạt động ra sao', 'watch deep và shallow']
},
{
  id: 'frontend-027',
  topic: 'frontend',
  level: 'senior',
  q: 'Trong Vue 3, state nên đặt ở đâu: ref trong component, props/emit, provide/inject hay Pinia? Hãy đưa ra tiêu chí quyết định và dấu hiệu cho thấy một Pinia store đang bị dùng sai.',
  a: `**Tóm tắt:** Chọn theo phạm vi và vòng đời của state. Chỉ một component dùng thì để ref cục bộ; quan hệ cha–con trực tiếp thì props/emit; truyền sâu 3–4 cấp trong cùng một feature thì provide/inject; state dùng ở nhiều route, nhiều component không cùng cây, cần devtools, SSR hoặc persist thì Pinia. Dữ liệu lấy từ server (danh sách đơn hàng, hồ sơ người dùng) không phải client state: nó cần cache và invalidate, không nên nhân bản vào store rồi tự đồng bộ.

### Ba loại state

| Loại | Ví dụ | Nơi đặt |
|---|---|---|
| UI state | đang mở modal, tab đang chọn, nội dung gõ dở | ref cục bộ trong component |
| Client state | giỏ hàng, người dùng đã đăng nhập, theme | Pinia; provide/inject nếu phạm vi hẹp |
| Server state | đơn hàng, sản phẩm, kết quả tìm kiếm | cache riêng (TanStack Query) hoặc Pinia chỉ giữ trạng thái tải và lỗi |

### Tiêu chí quyết định, 5 câu hỏi

1. Chỉ component này dùng? Để ref cục bộ, không đưa lên store.
2. Cha–con 1–2 cấp? props/emit: dữ liệu một chiều, sự kiện ngược lại.
3. Sâu 3–4 cấp nhưng cùng một feature (theme, cấu hình form)? provide/inject, tránh prop drilling.
4. Dùng ở nhiều route hoặc nhiều component không cùng cây? Pinia.
5. Là dữ liệu từ API? cache cộng invalidate, đừng copy vào nhiều store.

### Ví dụ code

~~~text
// props/emit: cha giữ dữ liệu, con chỉ hiển thị và báo sự kiện
const props = defineProps({ user: Object });
const emit = defineEmits(['update:name']);
~~~

~~~text
// Pinia setup store: state, getter, action, dùng lại ở mọi nơi
export const useUserStore = defineStore('user', function () {
  const profile = ref(null);
  const isAdmin = computed(function () {
    return profile.value?.role === 'ADMIN';
  });
  async function load() {
    profile.value = await api.get('/me');
  }
  function reset() {
    profile.value = null;
  }
  return { profile, isAdmin, load, reset };
});
~~~

So sánh với Java: props/emit giống gọi method và truyền callback; provide/inject giống bean trong DI container có scope; Pinia giống singleton @Service giữ state toàn ứng dụng, nên phải cẩn thận như biến static.

### Dấu hiệu store bị dùng sai

- Copy state từ store vào data cục bộ: const { user } = store làm mất liên kết, phải dùng storeToRefs hoặc computed.
- Sửa trực tiếp props: Vue cảnh báo, component cha không biết dữ liệu đã đổi.
- Store giữ dữ liệu server và không invalidate sau POST/PUT: danh sách cũ, người dùng thấy bản ghi đã xoá.
- Reset store bằng cách gán object mới thay vì gọi action reset: component đang giữ tham chiếu cũ vẫn thấy dữ liệu cũ.
- Gọi useUserStore() ngoài setup (trong module hoặc callback global): chưa có active pinia nên lỗi.
- SSR dùng chung một store cho mọi request: người dùng A thấy dữ liệu người dùng B. Mỗi request phải tạo pinia mới.

### Ví dụ đời thực

Hệ thống 40 màn hình dùng chung một store user. Khi đăng xuất, code chỉ xoá token mà không reset store: người kế tiếp đăng nhập trên cùng máy thấy tên và avatar của người trước trong khoảng 2 giây, ghi nhận 12 báo cáo mỗi quý. Sửa bằng action reset gọi trong guard đăng xuất và sau khi đổi user, thêm test tự động kiểm tra store rỗng sau đăng xuất.

### Trả lời mẫu khi phỏng vấn

Tôi chọn theo phạm vi: ref cục bộ cho UI state, props/emit cho quan hệ cha–con 1–2 cấp, provide/inject khi phải truyền sâu trong cùng một feature, Pinia khi state sống qua nhiều route hoặc nhiều component không cùng cây. Với dữ liệu từ server, tôi không nhân bản vào store mà dùng một lớp cache có invalidate sau mutation, vì bản sao trong store rất dễ lệch. Store là singleton nên tôi luôn có action reset và gọi nó khi đăng xuất hoặc đổi người dùng, tránh rò dữ liệu giữa các phiên, nhất là khi SSR dùng chung một instance cho mọi request. Nếu state chỉ dùng cho một feature thì provide/inject ở mức component còn Pinia cho toàn app; đừng đưa mọi thứ vào Pinia vì store dễ thành god store.

> Senior tip: Trước khi tạo store, hỏi hai câu: state này có sống lâu hơn component không, và có ai ngoài cây component này cần nó không. Hai câu trả lời "không" thì đừng tạo store.`,
  tags: ['vue3', 'pinia', 'props', 'emit', 'provide-inject', 'state-management'],
  follow: ['storeToRefs dùng khi nào', 'state colocation là gì', 'pinia trên SSR mỗi request một instance']
},
{
  id: 'frontend-028',
  topic: 'frontend',
  level: 'lead',
  q: 'Form lớn khoảng 50 trường, có upload file và gọi API: bạn thiết kế luồng submit thế nào để không double submit, không nhận response cũ, và hiển thị lỗi từng trường từ server?',
  a: `**Tóm tắt:** Coi mỗi lần submit là một giao dịch ở client với bốn trạng thái: idle, submitting, success, error. Vừa bấm là khoá ngay bằng cờ đồng bộ (không chờ await), sinh một idempotency key gửi kèm header; mỗi lần bấm tăng request id và chỉ áp dụng kết quả của id mới nhất; huỷ request cũ bằng AbortController khi người dùng sửa dữ liệu hoặc rời trang. Lỗi 4xx có body dạng ProblemDetail với map lỗi từng trường thì đổ vào errors theo tên field.

### Máy trạng thái của nút submit

| Trạng thái | Nút submit | Thông báo |
|---|---|---|
| idle | bấm được | ẩn |
| submitting | disabled, có spinner | Đang gửi… |
| success | disabled 1–2 giây | Đã tạo đơn hàng |
| error | bấm lại được | lỗi tổng cộng lỗi từng field |

### Chống double submit

- Cờ submitting đặt đồng bộ trước await: hai sự kiện click trong cùng một tick vẫn bị chặn.
- Idempotency-Key là UUID sinh một lần cho mỗi lần mở form; gửi lại cùng key thì server trả kết quả cũ thay vì tạo bản ghi mới. Lưu key trong Redis với TTL 24 giờ.
- Chỉ sinh key mới khi người dùng sửa dữ liệu sau khi lỗi, vì lúc đó là một giao dịch khác.

### Chống response cũ

- Mỗi lần submit tăng seq; callback chỉ áp dụng nếu seq còn khớp.
- AbortController huỷ request đang bay khi form đổi hoặc component unmount.
- Không dùng chung một cờ loading cho nhiều request khác nhau.

### Ví dụ code client

~~~text
let seq = 0;
let controller = null;
let submitKey = null;

async function submit() {
  if (submitting.value) return;        // chặn ngay trong cùng tick
  const my = ++seq;                    // id của lần bấm này
  controller = new AbortController();
  submitKey = submitKey || crypto.randomUUID();
  submitting.value = true;
  errors.value = {};
  try {
    await api.post('/orders', form, {
      headers: { 'Idempotency-Key': submitKey },
      signal: controller.signal
    });
    if (my !== seq) return;            // đã có lần bấm mới hơn
    status.value = 'success';
  } catch (e) {
    if (e.name === 'AbortError' || my !== seq) return;
    errors.value = e.response?.data?.errors || {};
    status.value = 'error';
  } finally {
    if (my === seq) submitting.value = false;
  }
}
~~~

### Ví dụ code server

~~~java
@PostMapping("/orders")
ResponseEntity<OrderDto> create(@Valid @RequestBody OrderDto dto,
                                @RequestHeader("Idempotency-Key") String key) {
  // Redis SET key response NX EX 86400: nếu đã có thì trả lại response cũ
  return ResponseEntity.ok(orderService.create(dto));
}

@ExceptionHandler(MethodArgumentNotValidException.class)
ProblemDetail invalid(MethodArgumentNotValidException e) {
  ProblemDetail pd = ProblemDetail.forStatus(HttpStatus.BAD_REQUEST);
  Map<String, String> errors = new HashMap<>();
  e.getBindingResult().getFieldErrors()
    .forEach(f -> errors.put(f.getField(), f.getDefaultMessage()));
  pd.setProperty("errors", errors);
  return pd;
}
~~~

### Ánh xạ mã lỗi sang hành vi

| Mã | Ý nghĩa | Client làm gì |
|---|---|---|
| 400 kèm errors | sai từng field | đổ vào errors, focus field đầu tiên |
| 401 | hết hạn token | refresh rồi gửi lại đúng một lần |
| 409 | bản ghi đã tồn tại | hiện liên kết tới bản ghi, không tạo lại |
| 422 | đúng cú pháp, sai nghiệp vụ | hiện lỗi tổng, giữ nguyên dữ liệu |
| 5xx, timeout | lỗi tạm | cho thử lại, không xoá form |

### Lỗi hay gặp

- Dùng một cờ loading chung: hai request song song, request ngắn kết thúc tắt loading của request dài.
- Không có idempotency key: người dùng bấm lại sau timeout tạo hai đơn.
- Bỏ qua thứ tự response: form đổi số lượng khi request cũ đang bay, kết quả cũ ghi đè.
- Hiện "Có lỗi xảy ra": người dùng không biết field nào sai.
- Xoá form khi lỗi: mất toàn bộ dữ liệu đã nhập.
- Gửi lại vô hạn khi 401: vòng lặp refresh.

### Ví dụ đời thực

Trang tạo đơn 50 trường, 1200 đơn mỗi ngày. Trước đây không có idempotency: khoảng 3% số lần bấm là double submit, tức 36 đơn trùng mỗi ngày, kế toán mất 2 giờ đối soát. Sau khi thêm idempotency key TTL 24 giờ và khoá nút đồng bộ, đơn trùng về 0. Ngoài ra thống kê 8 đơn sai số lượng do response cũ ghi đè; thêm seq và AbortController thì hết.

### Trả lời mẫu khi phỏng vấn

Tôi coi submit là một giao dịch ở client. Khi bấm, tôi khoá nút ngay bằng cờ đồng bộ, sinh idempotency key và tăng request id; chỉ response của id mới nhất mới được áp dụng, request cũ bị AbortController huỷ. Server nhận Idempotency-Key, lưu kết quả trong Redis 24 giờ để lần gửi lại cùng key trả về bản ghi cũ, không tạo trùng. Lỗi 400 có map lỗi từng field trong ProblemDetail, tôi đổ vào errors theo tên field và focus ô đầu tiên; 401 thì refresh token và gửi lại đúng một lần; 5xx thì giữ dữ liệu và cho thử lại. Tôi luôn giữ lại dữ liệu khi lỗi và chỉ sinh key mới khi người dùng thực sự sửa form, vì đó là một giao dịch khác.

> Senior tip: Double submit không phải lỗi UI mà là lỗi thiết kế API: nếu server không idempotent thì client có làm gì cũng không an toàn tuyệt đối. Idempotency-Key cộng unique constraint ở DB là lớp phòng thủ cuối.`,
  tags: ['form', 'submit', 'idempotency', 'abortcontroller', 'problem-detail'],
  follow: ['idempotency key hoạt động thế nào', 'ProblemDetail RFC 7807', 'AbortController khi unmount']
},
{
  id: 'frontend-029',
  topic: 'frontend',
  level: 'senior',
  q: 'Bảng dữ liệu 45 nghìn dòng: bạn tổ chức phân trang, sắp xếp, lọc phía server và xử lý race condition khi người dùng gõ tìm kiếm nhanh thế nào? Khi nào dùng keyset pagination thay OFFSET?',
  a: `**Tóm tắt:** Đưa page, size, sort, q lên query string; server trả rows, total, page, pageSize và client chỉ render 20–50 dòng. Mỗi lần đổi bộ lọc là một request mới, nên phải debounce 300 ms cho ô tìm kiếm, huỷ request cũ bằng AbortController và đánh số request để bỏ response đến sau. Với trang sâu, OFFSET chậm vì DB phải bỏ qua N dòng; keyset pagination dùng WHERE (createdAt, id) < (?, ?) ORDER BY ... LIMIT n, chỉ đọc đúng 20 dòng.

### Luồng một request

1. URL là nguồn dữ liệu: /orders?page=3&size=20&sort=-createdAt&q=abc.
2. watch các ref page, sort, q; q debounce 300 ms, sort và page phản hồi ngay.
3. Gọi abort request trước, tăng seq.
4. Gửi GET /api/orders với page, size, sort, q.
5. Server dùng Pageable cộng Specification, chạy hai câu: SELECT dữ liệu với LIMIT/OFFSET và SELECT count(*).
6. Client chỉ thay rows khi seq còn khớp, đồng thời hiện thông báo Đang tải cho screen reader.

### Ví dụ code client

~~~text
let seq = 0;
let controller = null;

async function load() {
  const my = ++seq;
  if (controller) controller.abort();
  controller = new AbortController();
  loading.value = true;
  try {
    const res = await api.get('/orders', {
      params: { page: page.value, size: 20, sort: sort.value, q: q.value },
      signal: controller.signal
    });
    if (my !== seq) return;              // response cũ, bỏ
    rows.value = res.data.rows;
    total.value = res.data.total;
  } finally {
    if (my === seq) loading.value = false;
  }
}
watch(q, debounce(load, 300));
watch([page, sort], load);
~~~

### Ví dụ code server

~~~java
@GetMapping("/orders")
Page<OrderDto> list(@RequestParam int page, @RequestParam int size,
                    @RequestParam(defaultValue = "createdAt,desc") String sort,
                    @RequestParam(required = false) String q) {
  Sort s = Sort.by(Sort.Direction.DESC, "createdAt");
  Pageable p = PageRequest.of(page, size, s);
  return orderRepo.search(q, p);
}
~~~

### OFFSET so với keyset

| Tiêu chí | OFFSET/LIMIT | Keyset |
|---|---|---|
| Cú pháp | LIMIT 20 OFFSET 200000 | WHERE (created_at, id) < (?, ?) ORDER BY ... LIMIT 20 |
| Trang đầu | nhanh | nhanh |
| Trang sâu | chậm, DB bỏ qua N dòng | ổn định, chỉ đọc 20 dòng |
| Nhảy ngẫu nhiên tới trang 57 | được | không |
| Tổng số trang | có count(*) | không, chỉ next và prev |

Câu SQL keyset:

~~~sql
SELECT id, code, total, created_at
FROM orders
WHERE (created_at, id) < (:lastCreatedAt, :lastId)
ORDER BY created_at DESC, id DESC
LIMIT 20;
~~~

Điều kiện dùng row constructor phải cùng thứ tự với ORDER BY; nếu các cột sắp xếp có chiều khác nhau thì không dùng được row constructor, phải viết điều kiện OR.

### Lỗi hay gặp

- Không huỷ request cũ: gõ ba ký tự sinh ba request, response của ký tự đầu về sau ghi đè kết quả của ký tự cuối.
- ORDER BY nhận chuỗi từ client rồi nối vào SQL: nguy cơ injection; phải whitelist tên cột và sort qua enum.
- count(*) với 10 triệu dòng mất vài trăm ms: dùng hasNext (LIMIT size + 1) hoặc đếm gần đúng.
- Quên URL state: người dùng F5 hoặc bấm back mất bộ lọc.
- Selection theo index: khi đổi sort, checkbox chọn nhầm dòng; lưu theo id trong Set.
- Không có empty state: tìm kiếm 0 kết quả hiện bảng trống không lời giải thích.
- Debounce đặt sai chỗ: debounce cả hàm load dùng cho phân trang làm nút chuyển trang bị trễ 300 ms.

### Ví dụ đời thực

Bảng đơn hàng 45.230 dòng. Trang đầu với OFFSET 0 mất 18 ms; trang 2.000 với OFFSET 40.000 mất 1,4 giây vì PostgreSQL quét 40.020 dòng rồi bỏ 40.000. Chuyển sang keyset theo (created_at, id), mọi trang còn 22–26 ms. Gõ tìm kiếm nhanh trước đây sinh 6 request và 2 lần hiện sai kết quả; debounce 300 ms cộng abort giảm còn 1 request mỗi lần ngừng gõ.

### Trả lời mẫu khi phỏng vấn

Tôi để page, size, sort, q trên URL để chia sẻ và F5 được. Với ô tìm kiếm tôi debounce 300 ms, mỗi lần load tăng request id và abort request trước, chỉ áp dụng response của id mới nhất. Server trả rows và total, dùng Pageable với sort whitelist; với trang sâu tôi dùng keyset pagination theo (createdAt, id) để tránh OFFSET quét N dòng, đổi lại không nhảy ngẫu nhiên tới trang 57. Với 45 nghìn dòng, OFFSET trang 2.000 mất 1,4 giây còn keyset khoảng 25 ms. Tôi lưu selection theo id trong Set, không theo index, và luôn có empty state khi 0 kết quả.

> Senior tip: Đo bằng EXPLAIN (ANALYZE, BUFFERS) trên chính dữ liệu thật: OFFSET 200000 có thể đọc hàng trăm nghìn buffer. Nếu người dùng cần nhảy trang, giữ OFFSET nhưng giới hạn số trang; nếu cần cuộn liên tục hoặc đi sâu, dùng keyset.`,
  tags: ['pagination', 'keyset', 'table', 'debounce', 'abortcontroller', 'spring-data-jpa'],
  follow: ['keyset pagination', 'EXPLAIN ANALYZE', 'debounce cộng AbortController']
},
{
  id: 'frontend-030',
  topic: 'frontend',
  level: 'senior',
  q: 'Thiết kế composable useAsyncResource cho Vue 3: hủy request khi rời màn hình, bỏ response đến sau khi đã có request mới hơn, giữ data cũ khi đang tải, trả về data/error/loading/reload. Giải thích vì sao dùng shallowRef và markRaw, và vì sao reload không được tạo vòng lặp.',
  a: `**Tóm tắt:** Composable useAsyncResource gom ba việc mà mọi màn hình gọi API đều lặp lại: giữ trạng thái loading, error, data; hủy request khi rời màn hình; và bỏ qua response đến sau khi đã có request mới hơn. Điểm cốt lõi là mỗi lần chạy được đánh số phiên; chỉ phiên mới nhất được ghi vào state, còn AbortController hủy phần việc ở tầng mạng để tiết kiệm băng thông và tránh cập nhật state sau khi component đã bị hủy.

### Vì sao cần một composable riêng

Ba màn hình (danh sách đơn hàng, chi tiết sản phẩm, tìm kiếm khách hàng) nếu viết tay mỗi chỗ phải có: ba ref data, loading, error; onUnmounted để abort; một biến đếm để bỏ response cũ; và try/catch/finally. Đó là khoảng 40 dòng nhân ba, và bug kinh điển là thiếu bước đếm: người dùng gõ nhanh 5 ký tự sinh 5 request, response của ký tự thứ 2 về sau và ghi đè kết quả của ký tự thứ 5, người dùng thấy sai dữ liệu. Đóng gói một lần, ba màn hình dùng chung, mỗi chỗ chỉ cần truyền hàm fetch.

### Cơ chế hoạt động, từng bước

1. Gọi useAsyncResource(fetcher, { immediate: true }) trong setup của component.
2. Bên trong tạo ba ref: loading, error, và data bằng shallowRef.
3. Mỗi lần chạy: seq tăng 1, tạo AbortController mới, abort controller cũ nếu còn, loading = true, error = null.
4. Await fetcher(signal). Nếu seq của lần chạy này khác seq hiện tại thì bỏ kết quả: đã có lần chạy mới hơn bắt đầu.
5. catch: chỉ nhận lỗi khi seq còn khớp và lỗi không phải AbortError. Request bị chính mình hủy không phải lỗi người dùng cần thấy.
6. finally: chỉ đặt loading = false khi seq còn khớp, nếu không sẽ tắt spinner của request đang chạy.
7. onScopeDispose (hook chạy khi component unmount, kể cả khi composable nằm lồng trong composable khác) gọi abort và tăng seq để mọi await còn treo bị vô hiệu.
8. reload() để gọi lại sau khi lưu form hoặc bấm nút thử lại.

### Code composable

~~~text
import { ref, shallowRef, onScopeDispose } from 'vue';

export function useAsyncResource(fetcher, opts = {}) {
  const data = shallowRef(null);   // data lớn: không cần reactive sâu
  const loading = ref(false);
  const error = ref(null);
  let seq = 0;
  let ctrl = null;

  async function run() {
    const my = ++seq;                      // phiên của lần chạy này
    if (ctrl) ctrl.abort();
    ctrl = new AbortController();
    loading.value = true;
    error.value = null;
    try {
      const res = await fetcher(ctrl.signal);
      if (my !== seq) return;              // đã có phiên mới hơn
      data.value = res;
    } catch (e) {
      if (my !== seq || e.name === 'AbortError') return;
      error.value = e;
    } finally {
      if (my === seq) loading.value = false;
    }
  }

  onScopeDispose(() => { if (ctrl) ctrl.abort(); seq++; });
  if (opts.immediate !== false) run();
  return { data, loading, error, reload: run };
}
~~~

Dùng trong component:

~~~text
const { data, loading, error, reload } = useAsyncResource(
  signal => api.get('/orders', { signal })
);
~~~

Vì sao shallowRef thay ref: ref bọc object lớn bằng reactive sâu, mỗi lần đọc field đi qua Proxy; với 5000 dòng thì chi phí này vô ích vì ta luôn thay cả object. markRaw dùng khi fetcher trả instance class có method: reactive sẽ bọc Proxy làm mất private field và danh tính object. Nếu dữ liệu về rồi chỉ đọc, không sửa từng field, shallowRef cộng gán lại là đủ và nhanh hơn.

### Phía server: cho reload rẻ bằng ETag

~~~java
@GetMapping("/orders")
ResponseEntity<OrderPage> list(@RequestParam int page,
        @RequestHeader(value = "If-None-Match", required = false) String inm) {
  OrderPage data = service.page(page);          // server là nơi tính
  String tag = data.etag();                     // hash ổn định của nội dung
  if (tag.equals(inm)) {
    return ResponseEntity.status(HttpStatus.NOT_MODIFIED).eTag(tag).build();
  }
  return ResponseEntity.ok().eTag(tag).body(data);
}
~~~

Client bấm reload vẫn gọi mạng nhưng nếu nội dung không đổi thì server trả 304 với body rỗng, không phải serialize lại 20 dòng JSON. Kết hợp với composable, đây là cách giảm tải khi nhiều người cùng mở một trang.

### Bảng trade-off

| Cách | Ưu | Nhược | Khi nào dùng |
|---|---|---|---|
| watch cộng ref trong component | không cần thêm file | lặp code, dễ quên abort | 1–2 chỗ, form nhỏ |
| Composable useAsyncResource | dùng chung, tự abort | cần quy ước đặt tên và nơi giữ cache | từ 3 màn hình gọi API trở lên |
| Pinia store giữ data | nhiều màn hình chia sẻ dữ liệu | dễ thành god store | dữ liệu dùng chéo như giỏ hàng |

### Lỗi hay gặp

- Quên nhánh e.name === 'AbortError': request bị hủy lại hiện toast lỗi đỏ.
- Dùng reactive cho data lớn rồi push thêm dòng: mỗi lần thêm phải đi qua Proxy, chậm dần.
- Đặt composable ở module scope (ngoài setup): dùng chung một data cho mọi component, trang sau thấy dữ liệu trang trước.
- Gọi reload trong watch mà fetcher phụ thuộc chính data đang tải: vòng lặp vô hạn.
- Không có trạng thái rỗng: data là mảng rỗng thì spinner tắt mà không có lời giải thích.
- Chưa có timeout: mạng treo thì loading bật mãi; nên bọc AbortSignal.timeout hoặc setTimeout 10 giây.

### Ví dụ đời thực

Trang chi tiết sản phẩm gọi 3 request song song: sản phẩm, tồn kho, đánh giá. Người dùng gõ tìm kiếm 5 ký tự, mỗi ký tự kích hoạt bộ 3 request, tổng 15 request. Không có seq nên kết quả của ký tự thứ 2 về sau ghi đè ký tự thứ 5, khách hàng thấy đúng một sản phẩm rồi nhảy sang sản phẩm khác. Sau khi tách composable và thêm AbortController, chỉ 6 request thực sự chạy (hai bộ bị hủy giữa đường), không còn hiện sai, và số lần bật tắt spinner giảm từ 15 xuống 3.

### Trả lời mẫu khi phỏng vấn

Tôi không viết lại loading và error ở từng component mà tách một composable useAsyncResource. Bên trong có shallowRef cho data, ref cho loading và error, và một biến seq đếm phiên. Mỗi lần chạy tăng seq, tạo AbortController mới và abort cái cũ; sau khi await, nếu seq không còn khớp thì tôi bỏ kết quả, còn finally chỉ tắt loading khi seq khớp. Khi component unmount, onScopeDispose abort request và tăng seq để các await còn treo bị vô hiệu. Tôi dùng shallowRef vì data là object lớn, không cần reactive sâu, và markRaw cho instance class để không mất danh tính. Ở server tôi trả ETag để lần reload sau không phải tính lại. Kết quả đo được: trang tìm kiếm 5 ký tự giảm từ 15 request xuống 6 và không còn hiện sai dữ liệu.

> Senior tip: Composable chỉ bảo vệ được UI; nếu proxy hay service worker trả response chậm bất thường thì seq vẫn đúng nhưng băng thông vẫn tốn. Ghép thêm timeout phía client, và kiểm tra bằng Network tab với throttling Slow 3G chứ đừng chỉ test trên máy local.`,
  tags: ['vue3', 'composable', 'abortcontroller', 'race-condition', 'shallowref'],
  follow: ['onScopeDispose khác onUnmounted thế nào', 'ETag và 304 hoạt động ra sao', 'composable có nên giữ cache toàn cục không']
},
{
  id: 'frontend-031',
  topic: 'frontend',
  level: 'senior',
  q: 'Form có danh sách dòng động (nhiều số điện thoại, nhiều dòng chi tiết đơn hàng): bạn quản lý state, key khi render, validate chéo (ví dụ tổng tiền), dirty tracking và map lỗi từ server như thế nào để xóa dòng ở giữa không làm nội dung nhảy chỗ?',
  a: `**Tóm tắt:** Danh sách dòng động là mảng reactive các object, mỗi dòng có id ổn định; v-for phải dùng :key là id đó chứ không phải index, nếu không khi xóa dòng ở giữa Vue tái sử dụng DOM theo vị trí và nội dung người dùng đang gõ bị đổ sang dòng khác. Validate chéo như tổng tiền phải chạy lại khi bất kỳ dòng nào đổi nhưng có debounce và chỉ validate field liên quan. Lỗi server phải được map theo id dòng, vì chỉ số phía client có thể đã lệch so với lúc server nhận.

### Vì sao key bằng index gây lỗi

1. Vue dùng key để quyết định phần tử DOM nào được tái sử dụng cho phần tử dữ liệu nào.
2. Với key = index, mảng [A, B, C] sau khi xóa dòng thứ hai thành [A, C]; key của C vẫn là 1, giống key của B trước đó.
3. Vue giữ lại DOM của B, gồm cả chữ đã gõ, vị trí con trỏ và focus, rồi đổ dữ liệu của C vào đó. Người dùng thấy dòng mình đang gõ biến thành dòng khác.
4. key = id dòng (1, 2, 3) thì C luôn được nối với đúng DOM của nó, việc xóa chỉ gỡ DOM của B.

### Cơ chế form động

- Thêm: push object mới với id tăng dần, rồi nextTick và focus ô đầu của dòng mới.
- Xóa: tìm theo id rồi splice; chặn xóa dòng cuối để form luôn còn một dòng, hoặc cho xóa hết và validate riêng.
- Validate: watch deep trên mảng dòng cộng debounce 250 ms; mỗi lần chỉ validate dòng vừa đổi cộng các trường phụ thuộc như tổng.
- Gửi: mỗi dòng kèm id; server trả lỗi dạng lines[2].amount nhưng client phải dò theo id dòng tương ứng, không theo chỉ số.
- Dirty: so sánh JSON hiện tại với snapshot lúc mở form; nếu dirty và người dùng điều hướng thì chặn bằng beforeRouteLeave và beforeunload.

### Code state và thao tác

~~~text
const form = reactive({
  email: '',
  lines: [{ id: 1, name: '', amount: 0 }],
});
let nextId = 2;
const lineRefs = {};

function setLineRef(id, el) { if (el) lineRefs[id] = el; }

function addLine() {
  const id = nextId++;
  form.lines.push({ id, name: '', amount: 0 });
  nextTick(() => lineRefs[id] && lineRefs[id].focus());
}

function removeLine(id) {
  if (form.lines.length === 1) return;      // luôn giữ một dòng
  const i = form.lines.findIndex(l => l.id === id);
  if (i >= 0) form.lines.splice(i, 1);
}

const total = computed(() =>
  form.lines.reduce((s, l) => s + (Number(l.amount) || 0), 0)
);
~~~

Template:

~~~text
<div v-for="line in form.lines" :key="line.id">
  <input :ref="el => setLineRef(line.id, el)" v-model="line.name" />
  <input v-model.number="line.amount" type="number" min="0" />
  <button @click="removeLine(line.id)">Xóa</button>
</div>
<p>Tổng: {{ total }}</p>
~~~

v-model.number quan trọng: nếu không, amount là chuỗi và phép cộng sẽ nối chuỗi, tổng thành 010 thay vì 10.

### Phía server: DTO và map lỗi

~~~java
public record OrderForm(@Email String email,
                        @NotEmpty List<@Valid Line> lines) {
  public record Line(Long id, @NotBlank String name,
                     @Positive BigDecimal amount) {}
}
~~~

Server trả ProblemDetail có errors kèm id dòng để client dò lại:

~~~java
@PostMapping("/orders")
ResponseEntity<OrderView> create(@Valid @RequestBody OrderForm form,
                                 BindingResult br) {
  if (br.hasErrors()) {
    ProblemDetail pd = ProblemDetail.forStatus(HttpStatus.BAD_REQUEST);
    Map<String, String> errors = new HashMap<>();
    br.getFieldErrors().forEach(f -> errors.put(f.getField(), f.getDefaultMessage()));
    pd.setProperty("errors", errors);
    return ResponseEntity.badRequest().body(pd);
  }
  return ResponseEntity.ok(service.create(form));
}
~~~

### Bảng trade-off validate

| Cách | Ưu | Nhược | Dùng khi |
|---|---|---|---|
| Chỉ validate field khi blur | nhẹ, thông báo rõ | bỏ sót lỗi chéo | form dưới 10 trường |
| Validate toàn form mỗi keystroke | bắt hết ngay | lag, nhiễu thông báo | form rất nhỏ |
| Watch deep cộng debounce 250 ms | cân bằng | phải dọn watcher khi unmount | form nhiều dòng như ở đây |
| Validate ở server rồi map về | đúng nghiệp vụ | tốn một vòng mạng | luôn cần, nhưng không thay client |

### Lỗi hay gặp

- key bằng index, hoặc v-model trên phần tử mảng theo index sau khi splice.
- Dùng v-model với type=number mà thiếu .number.
- Gửi id dòng bằng index; khi client xóa dòng thì chỉ số lệch và map lỗi sai dòng.
- Không chặn xóa dòng cuối, server trả 400 với @NotEmpty khó hiểu với người dùng.
- Watch deep không debounce: mỗi ký tự chạy validate toàn bộ, form 200 dòng giật.
- Reset bằng form.lines = [] làm mất tham chiếu, component con đang giữ props cũ; nên splice hoặc gán mảng mới rồi nextTick.
- Quên beforeunload nên người dùng F5 mất dữ liệu đã gõ.

### Ví dụ đời thực

Form đơn hàng 200 dòng. Mỗi lần gõ amount, watcher deep chạy validate toàn bộ 200 dòng cộng parse 200 số, mất 320 ms mỗi ký tự, cảm giác lag rõ. Sau khi chỉ validate dòng đang sửa cộng tổng, thêm debounce 250 ms và .number, còn 45 ms. Một ca khác: người dùng xóa dòng thứ 3, nội dung của dòng 4 nhảy lên ô đang focus vì key bằng index; đổi sang key bằng id là hết.

### Trả lời mẫu khi phỏng vấn

Tôi giữ form là một reactive object với mảng lines, mỗi dòng có id tăng dần, và v-for dùng key là id đó; nếu dùng index thì xóa dòng ở giữa làm DOM bị tái sử dụng sai và nội dung nhảy chỗ. Thêm dòng thì push rồi nextTick focus ô đầu; xóa thì tìm theo id và splice, luôn giữ ít nhất một dòng. Tổng tiền là computed, và watcher deep có debounce 250 ms chỉ validate dòng vừa đổi cộng tổng, không validate cả form mỗi ký tự. Khi gửi, mỗi dòng kèm id; server trả lỗi kèm id dòng, tôi dò theo id chứ không theo chỉ số vì client có thể đã xóa dòng. Tôi thêm dirty tracking so với snapshot ban đầu và chặn điều hướng khi còn thay đổi chưa lưu.

> Senior tip: v-model trên mảng theo index là nguồn bug âm thầm nhất trong form động, vì nó chỉ sai sau khi xóa hoặc sắp xếp lại. Luôn gắn id nghiệp vụ cho từng dòng ngay từ lúc tạo, đừng dùng id tạm bằng index.`,
  tags: ['vue3', 'form', 'form-array', 'validation', 'key', 'dirty'],
  follow: ['key bằng id khác index thế nào', 'watch deep và debounce phối hợp ra sao', 'beforeRouteLeave chặn điều hướng thế nào']
},
{
  id: 'frontend-032',
  topic: 'frontend',
  level: 'senior',
  q: 'Pinia store 40 field, 12 action dùng cho giỏ hàng, thanh toán và admin: chia lại theo miền thế nào, khi nào dùng storeToRefs? SSR mỗi request làm gì để không lẫn dữ liệu người dùng, và logout reset ra sao?',
  a: `**Tóm tắt:** Chia store theo miền nghiệp vụ giống như backend chia service: cart, checkout, session, ui; store chỉ giữ state, getter suy diễn và action gọi API. Dấu hiệu god store là nhiều màn hình không liên quan dùng chung một file, action gọi nhiều API khác nhau, và phải reset thủ công sau khi logout. Với SSR, mỗi request phải tạo một Pinia instance riêng, vì nếu dùng biến toàn cục thì người dùng A đọc được state của người dùng B. Setup store không có $reset, phải tự viết hàm reset.

### Cơ chế bên trong Pinia

1. defineStore(id, setup) nhận một hàm setup trả về các ref, computed và hàm; Pinia biến ref thành state, computed thành getter, hàm thành action.
2. State là reactive thật: gán store.lines = [] là đổi state và component dùng nó sẽ cập nhật.
3. Destructure state làm mất kết nối reactive, phải dùng storeToRefs. Destructure action thì được, vì action chỉ là hàm.
4. Store khác gọi được bằng cách gọi useOtherStore() bên trong action hoặc setup, lúc đó đã có active pinia.
5. $reset chỉ tồn tại ở option store, vì Pinia lưu state khởi tạo; setup store phải tự viết hàm reset hoặc tạo store mới.
6. SSR: mỗi request tạo createPinia(), gọi app.use(pinia), rồi mới render; state nằm trong pinia đó nên không dùng chung giữa các request.
7. Devtools hiển thị timeline action và snapshot state, hữu ích để thấy action nào làm đổi field nào.

### Code store chia theo miền

~~~text
export const useCartStore = defineStore('cart', () => {
  const lines = ref([]);                     // [{ sku, qty, price }]
  const count = computed(() => lines.value.reduce((s, l) => s + l.qty, 0));
  const total = computed(() => lines.value.reduce((s, l) => s + l.qty * l.price, 0));

  async function load() {
    const res = await api.get('/cart');      // server tính total, client chỉ hiển thị
    lines.value = res.data.lines;
  }
  function add(sku, qty) {
    const line = lines.value.find(l => l.sku === sku);
    if (line) line.qty += qty;
    else lines.value.push({ sku, qty, price: 0 });
  }
  function $reset() { lines.value = []; }    // setup store phải tự viết
  return { lines, count, total, load, add, $reset };
});

export const useCheckoutStore = defineStore('checkout', () => {
  const address = ref(null);
  const shipping = ref('standard');
  function $reset() { address.value = null; shipping.value = 'standard'; }
  return { address, shipping, $reset };
});

export const useUiStore = defineStore('ui', () => {
  const sidebarOpen = ref(false);
  const modal = ref(null);
  return { sidebarOpen, modal };
});
~~~

Log out:

~~~text
function logout() {
  useCartStore().$reset();
  useCheckoutStore().$reset();
  useSessionStore().$reset();
  router.push('/login');
}
~~~

Component dùng store đúng cách:

~~~text
const cart = useCartStore();
const { count, total } = storeToRefs(cart);   // giữ reactive
const { add } = cart;                          // action destructure được
~~~

### Phía server: tổng tiền do server tính

~~~java
record CartLine(String sku, int qty, BigDecimal price) {}
record CartView(List<CartLine> lines, BigDecimal total, int count) {}

@GetMapping("/cart")
CartView cart(Principal p) {
  List<CartLine> lines = cartService.linesOf(p.getName());
  BigDecimal total = lines.stream()
      .map(l -> l.price().multiply(BigDecimal.valueOf(l.qty)))
      .reduce(BigDecimal.ZERO, BigDecimal::add);
  return new CartView(lines, total, lines.size());
}
~~~

Client không tự tính tổng để làm nguồn chân lý, vì giá có thể đổi sau khi thêm vào giỏ; client chỉ hiển thị và gọi lại API khi cần.

### Bảng trade-off

| Cách | Ưu | Nhược | Khi nào |
|---|---|---|---|
| Một store duy nhất | dễ chia sẻ, ít file | god store, khó test, dễ lệch | app dưới 5 màn hình |
| Store theo miền cộng store session, ui | ranh giới rõ, test dễ | phải quy ước gọi chéo | hầu hết SPA vừa và lớn |
| Pinia cộng TanStack Query cho server state | cache, invalidate, retry sẵn | thêm dependency | nhiều màn hình đọc cùng dữ liệu |

### Lỗi hay gặp

- Destructure state: const { count } = store làm mất reactive; phải dùng storeToRefs.
- Gọi useCartStore() ở top-level module trước khi app.use(pinia) nên không có active pinia.
- Logout quên reset: người dùng B vẫn thấy tên và giỏ hàng của người dùng A trên cùng trình duyệt.
- Persist plugin lưu cả token hoặc dữ liệu cá nhân vào localStorage.
- SSR dùng một pinia global nên state của request trước rò sang request sau.
- Store chứa cả state chỉ một màn hình dùng, làm state colocation biến mất và khó biết field nào còn sống.

### Ví dụ đời thực

Store cart 40 field, 12 action, dùng chung cho giỏ hàng, thanh toán và trang admin. Sau khi logout, dropdown vẫn hiện tên khách cũ vì không reset; mỗi lần sửa một field nhỏ thì cả layout re-render. Chia thành cart (lines, count, total), checkout (address, shipping) và ui (sidebar, modal) giảm file từ 620 xuống 180 dòng; reset chỉ còn ba lời gọi, và số component re-render khi gõ địa chỉ giảm vì chúng chỉ đọc checkout.

### Trả lời mẫu khi phỏng vấn

Tôi chia Pinia store theo miền nghiệp vụ giống backend chia service: cart, checkout, session, ui. Mỗi store chỉ giữ state, getter suy diễn và action gọi API; tổng tiền để server tính, client chỉ hiển thị, tránh lệch khi giá đổi. Destructure state làm mất reactive nên tôi dùng storeToRefs(cart) để lấy count, total, còn action thì destructure trực tiếp được. Logout phải gọi $reset từng store, vì setup store không có sẵn $reset nên tôi tự viết action reset và gọi trong guard đăng xuất. Với SSR, mỗi request phải tạo createPinia() mới rồi app.use(pinia), nếu không state của người dùng trước sẽ rò sang người sau. Tôi cũng không persist token vào localStorage để tránh XSS. Trước khi tạo store, tôi hỏi hai câu: state này sống lâu hơn component không, và có ai ngoài cây component này cần nó không. Hai câu trả lời 'không' thì để trong component cha, dùng props/emit, không tạo store thừa.

> Senior tip: Store lớn thường là dấu hiệu backend chưa có endpoint đúng miền, khiến client phải giữ tạm nhiều dữ liệu. Trước khi chia store, hãy xem có API nào gộp được dữ liệu không; chia store mà API vẫn trả từng mảnh thì chỉ dời chỗ rắc rối.`,
  tags: ['vue3', 'pinia', 'state-management', 'ssr', 'storetores', 'reset'],
  follow: ['$reset khác nhau giữa option store và setup store thế nào', 'storeToRefs khác toRefs ra sao', 'Pinia trên SSR vì sao mỗi request một instance']
},
{
  id: 'frontend-033',
  topic: 'frontend',
  level: 'lead',
  q: 'SPA lưu JWT thế nào cho an toàn (localStorage, sessionStorage, bộ nhớ, cookie HttpOnly)? Luồng refresh token cần rotation, phát hiện tái sử dụng, single-flight khi nhiều request cùng 401 và CSRF ra sao, và vì sao guard ở client không phải là bảo mật?',
  a: `**Tóm tắt:** Nơi lưu token quyết định mô hình đe dọa: localStorage tiện nhưng mọi lỗ hổng XSS đều đọc được token và gửi về máy kẻ tấn công; cookie HttpOnly chặn JavaScript đọc nhưng trình duyệt tự đính kèm cookie nên mở cửa cho CSRF; biến trong bộ nhớ an toàn nhất với XSS nhưng mất sau F5. Kiến trúc thường dùng là access token ngắn hạn 5–15 phút giữ trong bộ nhớ, refresh token dài hạn trong cookie HttpOnly cộng Secure cộng SameSite, mỗi lần refresh xoay token, và nếu token cũ bị dùng lại thì thu hồi cả chuỗi.

### Cơ chế, từng bước

1. Đăng nhập thành công: server đặt cookie rt với HttpOnly, Secure, SameSite=Strict, path giới hạn ở /api/auth, Max-Age 14 ngày; trả access token cho client giữ trong biến JS.
2. Mỗi request API gắn Authorization: Bearer cộng access token, kèm credentials include để cookie rt được gửi khi gọi refresh.
3. Access token hết hạn thì server trả 401. Client không để từng request tự refresh, vì mười request cùng 401 sẽ sinh mười lần refresh.
4. Client dùng single-flight: mọi request 401 xếp hàng chờ một lời gọi refresh duy nhất.
5. Server nhận cookie rt, kiểm tra chữ ký và trạng thái thu hồi, cấp access token mới cộng refresh token mới, đồng thời đánh dấu token cũ là đã dùng.
6. Nếu token cũ xuất hiện lần hai, coi như bị đánh cắp: thu hồi toàn bộ chuỗi của thiết bị đó và buộc đăng nhập lại.
7. Logout gọi API thu hồi refresh token ở server, xóa cookie, xóa state.

### Vì sao cần rotation cộng reuse detection

Refresh token sống 14 ngày. Nếu không xoay, một lần lộ là kẻ tấn công dùng được 14 ngày, kể cả khi người dùng đã đổi mật khẩu. Rotation làm mỗi token chỉ dùng một lần; khi kẻ tấn công dùng token đã bị xoay, hệ thống phát hiện ngay và thu hồi chuỗi. Đây là cách các nhà cung cấp lớn làm, vì nó biến một lần lộ token thành một lần đăng nhập lại chứ không phải mất tài khoản.

### Code client: single-flight

~~~text
let accessToken = null;          // chỉ trong bộ nhớ, không localStorage
let refreshing = null;           // một Promise dùng chung cho mọi request

async function refresh() {
  const res = await fetch('/api/auth/refresh', {
    method: 'POST', credentials: 'include',   // cookie rt đi kèm tự động
  });
  if (!res.ok) { accessToken = null; throw new Error('refresh failed'); }
  accessToken = res.headers.get('X-Access-Token');
}

async function request(url, opts = {}) {
  const send = () => fetch(url, {
    ...opts, credentials: 'include',
    headers: {
      ...(opts.headers || {}),
      ...(accessToken ? { Authorization: 'Bearer ' + accessToken } : {}),
    },
  });
  let res = await send();
  if (res.status !== 401) return res;
  if (!refreshing) refreshing = refresh().finally(() => { refreshing = null; });
  await refreshing;
  if (!accessToken) throw new Error('session expired');
  return send();                  // phát lại đúng một lần
}
~~~

### Code server: cookie và rotation

~~~java
@PostMapping("/auth/refresh")
ResponseEntity<Void> refresh(@CookieValue("rt") String rt,
                             HttpServletResponse res) {
  Session s = tokenService.rotate(rt);   // thu hồi rt cũ, cấp rt mới
  ResponseCookie cookie = ResponseCookie.from("rt", s.refreshToken())
      .httpOnly(true).secure(true).sameSite("Strict")
      .path("/api/auth").maxAge(Duration.ofDays(14)).build();
  res.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
  return ResponseEntity.ok()
      .header("X-Access-Token", s.accessToken())
      .build();
}
~~~

Nếu không muốn trả access token qua header, có thể để access token trong bộ nhớ bằng cách trả trong body JSON, nhưng khi đó phải đảm bảo response không bị log. Header chỉ là một lựa chọn, điểm chính là cookie rt không bao giờ cho JavaScript đọc.

### Bảng so sánh nơi lưu token

| Nơi lưu | XSS đọc được | CSRF | Mất khi F5 | Ghi chú |
|---|---|---|---|---|
| localStorage | Có | Không | Không | Tiện nhất, rủi ro nhất |
| sessionStorage | Có | Không | Có | Ít rủi ro hơn chút, vẫn đọc được |
| Biến trong bộ nhớ | Không | Không | Có | Phải ghép refresh cookie |
| Cookie HttpOnly | Không | Có | Không | Phải có SameSite cộng CSRF token |

### Lỗi hay gặp

- Lưu cả access và refresh token ở localStorage: một lỗ hổng XSS ở thư viện render markdown là mất tài khoản.
- Refresh không rotation, token lộ dùng được đến hết hạn.
- Nhiều tab cùng hết hạn: năm tab cùng refresh, các token bị xoay lẫn nhau làm người dùng bị đăng xuất.
- SameSite=None mà thiếu Secure: trình duyệt không gửi cookie, hoặc gửi trong ngữ cảnh không an toàn.
- Access token trong query string: vào access log và header Referer.
- Chỉ dựa vào guard ở client: guard chỉ để điều hướng, API vẫn phải kiểm tra token.
- Logout chỉ xóa token ở client mà không thu hồi ở server.
- Không đặt timeout cho refresh; mạng treo thì mọi request đứng im.

### CSRF khi dùng cookie

Cookie được trình duyệt tự gửi, kể cả khi request đến từ site khác, nên kẻ tấn công có thể dựng form POST tới /api/transfer. Ba lớp phòng thủ: SameSite=Strict hoặc Lax để cookie không đi kèm request cross-site; kiểm tra Origin hoặc Referer ở server; và CSRF token dạng double submit, server cấp một token ngẫu nhiên, client gửi lại ở header, server so khớp. Với API thuần JSON và CORS whitelist, SameSite cộng kiểm tra Origin thường đã đủ, nhưng vẫn nên có CSRF token cho các request ghi.

### Ví dụ đời thực

Một SPA lưu refresh token trong localStorage. Thư viện render markdown chèn HTML không escape tạo lỗ hổng XSS; kẻ tấn công đọc localStorage và gửi token về. Bốn tài khoản bị chiếm, kẻ tấn công dùng token trong 11 ngày. Sau khi chuyển sang cookie HttpOnly cộng Secure cộng SameSite=Strict, thêm rotation và CSP, cùng lỗ hổng XSS vẫn còn nhưng không đọc được token; thêm rotation thì cửa sổ lạm dụng giảm từ 14 ngày xuống 2 phút.

### Trả lời mẫu khi phỏng vấn

Tôi tách hai loại token: access token ngắn hạn 10 phút giữ trong biến JS, refresh token 14 ngày trong cookie HttpOnly, Secure, SameSite=Strict và path giới hạn ở /api/auth. Khi 401, client không cho mỗi request tự refresh mà dùng single-flight: các request xếp hàng chờ một lời gọi refresh, xong thì phát lại. Server xoay refresh token mỗi lần dùng và đánh dấu token đã dùng; nếu token cũ xuất hiện lần hai thì thu hồi cả chuỗi, coi như bị đánh cắp. Vì refresh dựa vào cookie, tôi thêm CSRF token double submit và kiểm tra Origin ở server. Guard ở client chỉ để điều hướng, mọi API vẫn kiểm tra token ở server. Tôi đo được cửa sổ lạm dụng giảm từ 14 ngày xuống 2 phút.

> Senior tip: Câu hỏi này không có đáp án đúng tuyệt đối, vì localStorage cộng CSP nghiêm ngặt cũng là lựa chọn hợp lệ trong một số hệ thống nội bộ. Điều quan trọng là bạn nêu được mô hình đe dọa: XSS đọc được gì, CSRF gửi được gì, và mỗi lớp phòng thủ chặn được kịch bản nào.`,
  tags: ['security', 'jwt', 'refresh-token', 'csrf', 'xss', 'single-flight'],
  follow: ['rotation và reuse detection hoạt động thế nào', 'SameSite Lax khác Strict ra sao', 'guard ở client vì sao không phải bảo mật']
},
{
  id: 'frontend-034',
  topic: 'frontend',
  level: 'mid',
  q: 'React là gì, và đối với dev Java, component, props, state, useEffect hiểu đơn giản như thế nào? So sánh nhanh với Vue mà file đã có, và nêu lỗi hay gặp khi dùng useEffect.',
  a: `**Tóm tắt:** React là thư viện JavaScript xây dựng giao diện người dùng bằng component; mỗi component là một hàm JavaScript trả về JSX (cú pháp trộn HTML và JavaScript), chạy trên trình duyệt và tự vẽ lại DOM khi dữ liệu thay đổi. Props là dữ liệu cha truyền xuống con, state là dữ liệu component tự quản, useEffect chạy tác vụ bên ngoài (gọi API, đặt timer) sau khi render.

### Component, props và state
Component là hàm nhận một đối tượng props duy nhất và trả về JSX. Tương tự @Component trong Spring tạo bean xử lý request, React component tạo phần tử giao diện. Props chỉ đọc, component con không được sửa props (giống tham số Java final).
State tạo bằng useState: component nhớ giá trị giữa các lần render; khi gọi setState, React đánh dấu component cần render lại. Tương tự data() trong Vue hoặc trường state của một model Spring MVC.

useEffect(callback, deps) chạy sau khi React vẽ DOM lên trình duyệt:
- deps là []: chạy một lần sau lần render đầu (giống onMounted của Vue, hoặc @PostConstruct trong Spring).
- deps là [loai]: chạy lại khi biến loai đổi.
- Hàm trả về từ useEffect là cleanup: dùng để hủy timer, ngắt kết nối, hủy AbortController (giống onUnmounted của Vue, hoặc @PreDestroy).

### Vòng đời render, từng bước
1. React gọi hàm component, nhận JSX.
2. React so sánh JSX mới với cây trước (reconciliation), tính toán phần DOM thực sự cần đổi (virtual DOM).
3. Trình duyệt vẽ lại các phần tử đã đổi.
4. State đổi hoặc useEffect cập nhật state → quay lại bước 1 cho các component liên quan.

### So sánh React với Vue 3
| Điểm | React | Vue 3 |
|---|---|---|
| Khai báo giao diện | JSX trong JavaScript | Template HTML hoặc JSX |
| Theo dõi dữ liệu | Chạy lại hàm component khi setState | Proxy theo dõi, vẽ lại phần đổi |
| State cục bộ | useState | ref / reactive |
| Side effect sau render | useEffect | onMounted / watch |
| Truyền dữ liệu cha-con | Props xuống, hàm xuống con để gọi | Props + emit |

### Ví dụ code
~~~text
import { useState, useEffect } from 'react';

function DanhSachDonHang({ loai }) {               // props: loai (loại: tổng/hiển thị)
  const [donHangs, setDonHangs] = useState([]);     // state: danh sách đơn hàng
  const [daTai, setDaTai] = useState(false);

  useEffect(function () {
    fetch('/api/don-hang?loai=' + loai)             // gọi API sau khi render
      .then(function (res) { return res.json(); })
      .then(function (ds) {
        setDonHangs(ds);
        setDaTai(true);
      });
  }, [loai]);                                         // chỉ chạy lại khi loai đổi

  return (
    <div>
      {daTai ? <div>Có {donHangs.length} đơn</div> : <div>Đang tải...</div>}
    </div>
  );
}
~~~

### Lỗi hay gặp
- Quên dependency array: useEffect chạy lại mỗi lần render, nếu cập nhật state ở trong → render lặp vô hạn, trang treo.
- Thiếu biến trong dependency array: callback sử dụng giá trị cũ (stale closure), vì đổi loại không gọi lại API.
- Gọi setState trực tiếp trong khối thực thi component (ngoài sự kiện/useEffect) → lỗi 'Too many re-renders'.
- Quên cleanup (timer, sự kiện, AbortController) -> callback chạy trên component đã bị xóa, rò rỉ bộ nhớ.

### Ví dụ đời thực
Trang đăng ký bảo hiểm online có 3 bước. Bước 2 hiển thị danh sách gói bảo hiểm. Dev viết useEffect không có dependency array: mỗi lần người dùng gõ tên, component render lại, useEffect gọi API lấy gói, setState, render lại... sau 5 lần gõ đã gọi API 5 lần, trang bị giật. Sửa bằng thêm [loai] và chỉ gọi khi cần. Đo trên trình duyệt: trước khi sửa, 12 API call trong 1 giây nhập liệu; sau khi sửa, 1 call.

### Trả lời mẫu khi phỏng vấn
React là thư viện xây dựng giao diện bằng component, mỗi component là hàm JavaScript trả về JSX. Props là dữ liệu cha truyền xuống con, chỉ đọc; state là dữ liệu component tự quản bằng useState, khi đổi render lại component. useEffect chạy tác vụ bên ngoài sau khi render, dependency array kiểm soát khi chạy lại, cleanup hủy timer hoặc kết nối. Khác Vue: React chạy lại hàm component mỗi khi state đổi, Vue dùng Proxy theo dõi dữ liệu và chỉ vẽ lại phần cần thiết. Lỗi hay gặp là quên dependency array gây render lặp, và thiếu biến trong array dẫn đến sử dụng giá trị cũ. Tôi luôn viết useEffect với dependency array rõ ràng và trả về hàm cleanup khi gọi API.

> Senior tip: State của một component React mất khi component bị xóa khỏi DOM. Nếu dữ liệu cần tồn tại khi người dùng nhấn nút quay lại trình duyệt hoặc chuyển tab, lưu vào sessionStorage (bản nháp) hoặc state chung (Zustand/Redux), không được bảo giữ state cơ bản của component.
`,
  tags: ['react', 'javascript', 'frontend', 'jd-2026-12'],
  follow: ['useState', 'useEffect dependency array', 'virtual DOM'],
},
{
  id: 'frontend-035',
  topic: 'frontend',
  level: 'senior',
  q: 'Bạn thiết kế form đăng ký bảo hiểm online nhiều bước trong React như thế nào: quản lý state, validation client và server (Bean Validation), lưu nháp, chống submit hai lần, hiển thị lỗi từ API?',
  a: `**Tóm tắt:** Form nhiều bước chia dữ liệu thành các bước (thông tin cá nhân, nội dung bảo hiểm, thanh toán). State tập trung ở component cha hoặc store ngân hàng (Zustand/Context) gồm bước hiện tại, dữ liệu form, lỗi, trạng thái đang gửi. Validation client phản hồi ngay, validation server (Spring Bean Validation) là định đoạt cuối cùng. Lưu nháp vào sessionStorage để không mất khi F5. Dùng cờ submitting + idempotency-key để chống submit hai lần. Hiển thị lỗi server theo từng trường.

### Các bước thiết kế
1. State tập trung: đối tượng form có các trường theo từng bước, plus bước hiện tại, errors, submitting.
2. Validation client: mỗi bước có hàm kiểm tra (họ tên không trống, CMND 9-12 chữ số, ngày sinh hợp lệ...), ẩn nút Tiếp theo nếu chưa hợp lệ.
3. Gọi server: axios POST /api/dang-ky-bao-hiểm, Spring Boot dùng @Valid với Bean Validation (@NotBlank, @Size, @Pattern, @Past), nếu sai trả HTTP 400 kèm map lỗi từng trường.
4. Hiển thị lỗi: nhận body lỗi, gán errors[tênTrường], hiển thị dưới ô nhập, focus ô đầu tiên bị lỗi.
5. Lưu nháp: sau mỗi lần thay đổi, ghi form vào sessionStorage; vào lại trang, khôi phục.
6. Chống submit hai lần: cờ submitting đặt true ngay đồng bộ khi bấm, idempotency-key UUID gửi kèm header, server lưu phản hồi trong Redis 24 giờ.

### Ví dụ code client (React)
~~~text
import { useState, useEffect } from 'react';

function FormDangKy() {
  const [step, setStep] = useState(1);                  // bước hiện tại
  const [form, setForm] = useState({ hoTen: '', cmnd: '', goiBaoHiem: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState(null);

  // khôi phục nháp khi vào trang
  useEffect(function () {
    var luu = sessionStorage.getItem('form-dang-ky');
    if (luu) setForm(JSON.parse(luu));
  }, []);

  useEffect(function () {
    sessionStorage.setItem('form-dang-ky', JSON.stringify(form));
  }, [form]);

  function kiểmTra() {
    var loi = {};
    if (!form.hoTen || form.hoTen.trim().length < 2) loi.hoTen = 'Họ tên ít nhất 2 ký tự';
    if (/^\\d{9,12}$/.test(form.cmnd) === false) loi.cmnd = 'CMND phải 9-12 chữ số';
    setErrors(loi);
    return Object.keys(loi).length === 0;
  }

  async function gui() {
    if (!kiemTra() || submitting) return;
    setSubmitting(true);
    try {
      var key = form.idempotencyKey || crypto.randomUUID();
      setForm(function (cu) { return Object.assign({}, cu, { idempotencyKey: key }); });
      await axios.post('/api/dang-ky-bao-hiem', form, {
        headers: { 'Idempotency-Key': key }
      });
      setStep(step + 1);
    } catch (e) {
      if (e.response && e.response.status === 400) setServerError(e.response.data); // {hoTen: '...', cmnd: '...'}
      else setServerError({ _: 'Hệ thống lỗi, vui lòng thử lại' });
    } finally {
      setSubmitting(false);
    }
  }
}
~~~

### Ví dụ code server (Spring Boot)
~~~java
public class DangKyDto {
  @NotBlank(message = "Họ tên không được để trống")
  @Size(min = 2, max = 100)
  private String hoTen;

  @Pattern(regexp = "\\\\d{9,12}", message = "CMND phải 9-12 chữ số")
  private String cmnd;
}

@RestController
@RequestMapping("/api/dang-ky-bao-hiem")
public class DangKyController {
  @PostMapping
  public ResponseEntity<?> dangKy(@Valid @RequestBody DangKyDto dto,
                                  BindingResult result) {
    if (result.hasErrors()) {
      var loi = result.getFieldErrors().stream().collect(
        Collectors.toMap(fe -> fe.getField(), fe -> fe.getDefaultMessage(), (a, b) -> a));
      return ResponseEntity.badRequest().body(loi);
    }
    return ResponseEntity.status(201).build();
  }
}
~~~

@Valid chạy Bean Validation trước khi controller chạy (giống AOP). BindingResult chứa lỗi từng trường.

### Lỗi hay gặp
- Chỉ validation client: attacker gọi API trực tiếp bằng Postman/curl, dữ liệu rác vào CSDL.
- Quên @Valid ở controller: Bean Validation không chạy.
- Trả lời chung chung 'Có lỗi xảy ra': người dùng không biết sửa trường nào.
- Lưu nháp dữ liệu nhạy cảm (CMND, số thẻ) vào sessionStorage: vi phạm bảo mật tài chính, chỉ lưu dữ liệu không nhạy cảm.
- Không khóa nút submit: người dùng bấm nhầm hai lần tạo hai đơn bảo hiểm.
- Xoá form khi lỗi server: người dùng phải nhập lại 10 trường.

### Ví dụ đời thực
Hệ thống đăng ký bảo hiểm online, 1500 đăng ký/ngày. Ban đầu chỉ validation client, 4% đơn thiếu CMND do công cụ gọi API trực tiếp. Thêm @Valid server và trả lời từng trường, tỉ lệ sai giảm xuống 0.3%. Thêm idempotency-key: đơn trùng từ 3% xuống 0. Lưu nháp sessionStorage: sau một tháng, số lần khách hàng bỏ form do mất dữ liệu khi F5 giảm 60 lần.

### Trả lời mẫu khi phỏng vấn
Tôi chia form đăng ký bảo hiểm thành các bước và giữ state tập trung (step, form, errors, submitting). Validation client kiểm tra từng trường ngay khi nhập và ẩn nút Tiếp theo nếu sai, nhưng tôi không bao giờ tin cậy client: Spring Boot dùng @Valid Bean Validation (@NotBlank, @Size, @Pattern) với BindingResult, sai trả HTTP 400 kèm map lỗi từng trường, React hiển thị dưới ô tương ứng và focus ô đầu tiên. Dữ liệu nháp ghi vào sessionStorage sau mỗi lần thay đổi, không lưu thông tin nhạy cảm. Chống submit hai lần bằng cờ submitting đặt ngay khi bấm và idempotency-key gửi kèm header, server lưu phản hồi trong Redis 24 giờ để lần gửi lại cùng key trả về đơn cũ, không tạo trùng.

> Senior tip: Chỉ lưu nháp dữ liệu không nhạy cảm vào sessionStorage (CMND, số thẻ không được lưu). Validation client chỉ phục vụ trải nghiệm người dùng, server mới là định đoạt cuối cùng.
`,
  tags: ['react', 'form', 'validation', 'spring-boot', 'jd-2026-12'],
  follow: ['Bean Validation @Valid', 'sessionStorage lưu nháp', 'idempotency-key chống submit hai lần'],
},
{
  id: 'frontend-036',
  topic: 'frontend',
  level: 'senior',
  q: 'Gọi REST API từ React tới Spring Boot cần xử lý gì: trạng thái tải, lỗi, hủy yêu cầu, retry, CORS và chuẩn lỗi RFC 9457 ProblemDetail của Spring 6?',
  a: `**Tóm tắt:** Mọi gọi API từ React cần ba trạng thái: loading, data, error. Dùng AbortController để hủy yêu cầu khi component unmount hoặc người dùng thay đổi, tránh cập nhật state cho yêu cầu cũ. Retry hạn chế số lần (2–3 lần) với khoảng cách tăng dần (exponential backoff), không retry POST không idempotent. CORS cấu hình ở Spring Boot (WebMvcConfigurer), trình duyệt kiểm tra trước khi gửi. Lỗi server tuân theo RFC 9457 ProblemDetail (type, title, status, detail, instance) của Spring 6, client hiển thị detail cho người dùng.

### Ba trạng thái của mỗi gọi API
loading = true khi bắt đầu, data = null. Xong thì loading = false, data = kết quả. Bị lỗi thì error = thông báo, data giữ giá trị cũ (không xóa data cũ khi đang tải lại).

### Ví dụ code
~~~text
import { useState, useEffect } from 'react';

function useDanhSachDonHang(loai) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(function () {
    var ctrl = new AbortController();
    setLoading(true);
    setError(null);
    fetch('/api/don-hang?loai=' + loai, { signal: ctrl.signal })
      .then(function (res) {
        if (!res.ok) throw new Error('Lỗi ' + res.status);
        return res.json();
      })
      .then(function (ds) {
        setData(ds);
      })
      .catch(function (e) {
        if (e.name === 'AbortError') return; // bị hủy, không phải lỗi người dùng
        setError(e.message);
      })
      .finally(function () {
        setLoading(false);
      });
    return function () { ctrl.abort(); }; // cleanup khi unmount hoặc loai đổi
  }, [loai]);

  return { data, loading, error };
}
~~~

### Hủy yêu cầu (AbortController)
Khi người dùng đổi loại đơn hàng nhanh, yêu cầu cũ có thể về sau yêu cầu mới (race condition). Cleanup trả ctrl.abort() trong useEffect, và callback kiểm tra xem yêu cầu còn mới nhất không (dùng biến đếm hoặc cờ) trước khi setState.

### Retry
Lưu số lần thất bại. Nếu lỗi mạng hoặc 5xx, đợi 1s, 2s, 4s rồi thử lại tối đa 3 lần. Không retry POST tạo đơn hàng nếu không có idempotency-key, tránh tạo đơn trùng.

### CORS
Trang React chạy http://localhost:3000, Spring API http://localhost:8080 là hai origin khác nhau. Trình duyệt chặn phản hồi nếu server không gửi Access-Control-Allow-Origin. Yêu cầu phức tạp (có header Authorization) gửi OPTIONS preflight trước. Spring cấu hình:

~~~java
@Configuration
public class CorsConfig implements WebMvcConfigurer {
  public void addCorsMappings(CorsRegistry registry) {
    registry.addMapping("/api/**")
      .allowedOrigins("http://localhost:3000")
      .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
      .allowedHeaders("*")
      .allowCredentials(true)
      .maxAge(3600);
  }
}
~~~

allowCredentials(true) không dùng chung với allowedOrigins("*") (trình duyệt sẽ chặn). CORS chỉ kiểm soát trình duyệt; curl/Postman vẫn gọi được, nên bảo mật thực sự là Spring Security (JWT + phân quyền).

### RFC 9457 ProblemDetail (Spring 6)
Spring 6 có ProblemDetail: đối tượng lỗi chuẩn có type (URI kiểu lỗi), title, status, detail, instance. ControllerAdvice bắt lỗi và trả ProblemDetail:

~~~java
@RestControllerAdvice
public class GlobalExceptionHandler {
  @ExceptionHandler(MethodArgumentNotValidException.class)
  public ProblemDetail validationInvalid(MethodArgumentNotValidException ex) {
    ProblemDetail pd = ProblemDetail.forStatus(HttpStatus.BAD_REQUEST);
    pd.setTitle("Dữ liệu không hợp lệ");
    pd.setDetail("Vui lòng kiểm tra các trường dưới đây");
    Map<String, String> errors = new HashMap<>();
    ex.getBindingResult().getFieldErrors()
      .forEach(f -> errors.put(f.getField(), f.getDefaultMessage()));
    pd.setProperty("errors", errors);
    return pd;
  }
}
~~~

Client nhận body gồm {{type}}, {{title}}, {{status}}, {{detail}} và {{errors}} (map tên trường sang thông báo, ví dụ {{hoTen}}), hiển thị detail và map lỗi từng trường, không hard-code chuỗi lỗi ở client.

### Lỗi hay gặp
- setState trong .then của yêu cầu đã bị hủy → cảnh báo 'Can\'t perform a React state update on an unmounted component'.
- Không kiểm tra res.ok: HTTP 404/500 vẫn vào .then, client coi như thành công.
- Retry POST không idempotent: tạo nhiều đơn hàng khi mạng giật.
- Dùng '*' cho allowedOrigins("*") khi allowCredentials(true): Spring khởi động lỗi hoặc trình duyệt chặn.
- Quên credentials: 'include' ở fetch/axios: cookie và Authorization không được gửi.
- Hard-code thông báo lỗi client: khi server thay đổi message, client hiển thị sai.

### Ví dụ đời thực
Trang quản lý đơn bảo hiểm, 2000 lượt truy cập/giờ. Gọi API danh sách đơn mỗi 30 giây, người dùng chuyển tab nhanh. Trước đây không có AbortController, phản hồi của tab cũ ghi đè dữ liệu của tab mới, khách hàng xem sai đơn. Sau khi thêm AbortController và kiểm tra seq, sai dữ liệu về 0, và số request rác giảm 700 call/giờ.

### Trả lời mẫu khi phỏng vấn
Tôi gọi API từ React bằng axios/fetch và luôn giữ ba trạng thái loading, data, error. Mỗi effect tạo AbortController, trả hàm cleanup abort khi component unmount hoặc tham số đổi, tránh cập nhật state cho yêu cầu cũ. Lỗi mạng hoặc 5xx tôi retry tối đa 3 lần với thời gian chờ tăng dần; POST tạo đơn không retry nếu không có idempotency-key. CORS cấu hình ở Spring Boot bằng WebMvcConfigurer, liệt kê domain frontend và allowCredentials(true) khi dùng cookie, không dùng '*'. Lỗi server theo RFC 9457 ProblemDetail (type, title, status, detail, instance), client hiển thị detail và map lỗi từng trường thay vì hard-code chuỗi. CORS chỉ điều khiển trình duyệt, bảo mật thực sự vẫn ở Spring Security.

> Senior tip: Không bao giờ retry POST không idempotent tự động nếu không xác nhận server đã chưa xử lý; nếu không chắc, hiển thị 'Giao dịch đang xử lý, vui lòng kiểm tra lại sau phút' thay vì tạo đơn trùng.
`,
  tags: ['react', 'rest-api', 'spring-boot', 'cors', 'problemdetail', 'jd-2026-12'],
  follow: ['AbortController', 'RFC 9457 ProblemDetail', 'CORS WebMvcConfigurer'],
},
{
  id: 'frontend-037',
  topic: 'frontend',
  level: 'senior',
  q: 'Xác thực trên SPA tài chính (ngân hàng/bảo hiểm) lưu token ở đâu: cookie HttpOnly hay localStorage? Giải thích CSRF, refresh token và thời gian hết hạn phiên theo quy định ngành tài chính.',
  a: `**Tóm tắt:** JWT access token ngắn hạn (10–15 phút) lưu trong biến JavaScript hoặc cookie HttpOnly; refresh token dài hạn trong cookie HttpOnly, Secure, SameSite. Cookie HttpOnly JavaScript không đọc được nên XSS không trộm được token, nhưng trình duyệt tự động gửi cookie nên cần CSRF protection. Theo quy định ngân hàng/bảo hiểm, phiên chờ thao tác hết hạn 15–30 phút, phiên làm việc tối đa 4–8 giờ, sau đó bắt nhập lại mật khẩu.

### Nơi lưu token
| Nơi lưu | JavaScript đọc được | XSS trộm được | Trình duyệt gửi kèm yêu cầu | Ghi chú |
| localStorage | Có | Có | Không | Không dùng cho token tài chính |
| sessionStorage | Có | Có | Không | Mất khi đóng tab, vẫn bị XSS |
| Biến JS (bộ nhớ trong) | Không | Không | Không | Mất khi F5 |
| Cookie HttpOnly | Không | Không | Có | Cần SameSite + CSRF token |

Kiến trúc khuyên dùng cho tài chính: access token 10–15 phút trong biến JS, refresh token trong cookie HttpOnly/Secure/SameSite=Strict, path=/api/auth. Khi access hết hạn, server trả 401, client gọi /api/auth/refresh kèm cookie refresh, server xoay token (phát refresh mới, đánh dấu cũ đã dùng). Nếu refresh bị dùng lại → thu hồi toàn bộ phiên, bắt đăng nhập lại.

### CSRF
Cookie được trình duyệt gửi vào mọi yêu cầu cùng domain, kể cả yêu cầu từ trang kẻ tấn công. Ba lớp phòng thủ: SameSite=Strict hoặc Lax; kiểm tra Origin/Referer ở server; CSRF token double-submit (server cấp token ngẫu nhiên, client gửi lại trong header, server so khớp). Với API JSON và CORS whitelist, SameSite + Origin thường đã đủ, vẫn nên có CSRF token cho các yêu cầu ghi (chuyển tiền, thanh toán bảo hiểm).

### Thời gian hết hạn phiên theo quy định tài chính
- Thời gian chờ không thao tác (idle timeout): 15–30 phút, sau đó bắt đăng nhập lại trước khi thực thi giao dịch nhạy cảm.
- Thời gian phiên tối đa (absolute timeout): 4–8 giờ, bắt nhập lại mật khẩu dù vẫn đang thao tác.
- Refresh token dài hạn (7–14 ngày) chỉ dùng để lấy access token mới, không tự gia hạn phiên làm việc vô thời hạn.
- Logout phải gọi server thu hồi refresh token, xóa cookie, xóa state client. Chỉ xóa token ở client thì session ở server vẫn còn, attacker với session cookie cũ vẫn có thể gọi API nếu cookie chưa thu hồi.

### Ví dụ code client: single-flight refresh
~~~text
let accessToken = null;
let refreshing = null;

async function refresh() {
  const res = await fetch('/api/auth/refresh', {
    method: 'POST', credentials: 'include' // cookie refresh gửi kèm tự động
  });
  if (!res.ok) { accessToken = null; throw new Error('Hết hạn'); }
  accessToken = res.headers.get('X-Access-Token');
}

async function request(url, opts = {}) {
  const send = () => fetch(url, {
    ...opts, credentials: 'include',
    headers: { ...(opts.headers || {}), ...(accessToken ? { 'Authorization': 'Bearer ' + accessToken } : {}) }
  });
  let res = await send();
  if (res.status !== 401) return res;
  if (!refreshing) refreshing = refresh().finally(function () { refreshing = null; });
  await refreshing;
  if (!accessToken) throw new Error('Hết hạn session');
  return send(); // gửi lại đúng một lần
}
~~~

### Ví dụ code server: cookie và xoay token
~~~java
@PostMapping("/auth/refresh")
ResponseEntity<Void> refresh(@CookieValue("rt") String rt, HttpServletResponse res) {
  Session s = tokenService.rotate(rt); // thu hồi rt cũ, cấp rt mới
  ResponseCookie cookie = ResponseCookie.from("rt", s.refreshToken())
    .httpOnly(true).secure(true).sameSite("Strict")
    .path("/api/auth").maxAge(Duration.ofDays(14)).build();
  res.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
  return ResponseEntity.ok().header("X-Access-Token", s.accessToken()).build();
}
~~~

### Lỗi hay gặp
- Lưu cả access và refresh trong localStorage: một lỗ hổng XSS là mất tài khoản, attacker dùng token 14 ngày.
- Refresh không xoay token: token đã lộ dùng được đến hết hạn.
- Nhiều tab cùng hết hạn: 5 tab cùng refresh, các token bị xoay lẫn nhau, người dùng bị đăng xuất lẻ tẻ.
- Chỉ dựa vào guard ở client để chặn truy cập: guard client chỉ điều hướng, API vẫn phải kiểm tra token ở mọi endpoint.
- Logout chỉ xóa token ở client mà không thu hồi ở server: session cookie cũ vẫn hiệu lực.
- SameSite=None thiếu Secure: trình duyệt không gửi cookie hoặc gửi trong ngữ cảnh không an toàn.

### Ví dụ đời thực
Ứng dụng quản lý bảo hiểm, 11.000 nhân viên. Ban đầu lưu JWT trong localStorage. Thư viện render markdown có lỗ hổng XSS, attacker đọc localStorage, chiếm 4 tài khoản và dùng token trong 11 ngày. Chuyển sang access token biến JS (15 phút) + refresh cookie HttpOnly/Secure/SameSite=Strict, thêm xoay token: cùng lỗ hổng XSS không đọc được token, và cửa sổ lạm dụng giảm từ 11 ngày xuống 2 phút. Áp dụng idle timeout 20 phút và absolute timeout 8 giờ theo quy định bảo mật thông tin ngân hàng.

### Trả lời mẫu khi phỏng vấn
Tôi tách hai loại token trên SPA tài chính: access token ngắn hạn 15 phút lưu trong biến JavaScript (XSS không đọc được vì không ghi vào localStorage), refresh token 14 ngày trong cookie HttpOnly, Secure, SameSite=Strict. Khi 401, client dùng single-flight: các yêu cầu chờ một lời gọi refresh duy nhất, xong mới phát lại. Server xoay refresh token mỗi lần và đánh dấu đã dùng; token cũ dùng lại hai lần thì thu hồi toàn bộ phiên. Theo quy định ngân hàng/bảo hiểm, phiên chờ hết hạn 20 phút và phiên tối đa 8 giờ, sau đó bắt nhập lại mật khẩu. Logout gọi server thu hồi refresh token và xóa cookie, không chỉ xóa ở client. CSRF phòng bằng SameSite, kiểm tra Origin và CSRF token double-submit cho các yêu cầu ghi.

> Senior tip: Cookie HttpOnly chặn XSS đọc token nhưng mở cửa CSRF; nên luôn kết hợp SameSite, kiểm tra Origin và CSRF token cho yêu cầu ghi. Guard ở client chỉ dùng để điều hướng, mọi endpoint API vẫn kiểm tra token và phân quyền ở server.
`,
  tags: ['react', 'security', 'jwt', 'csrf', 'session', 'spring-boot', 'jd-2026-12'],
  follow: ['cookie HttpOnly vs localStorage', 'refresh token xoay', 'CSRF double-submit'],
},
{
  id: 'frontend-038',
  topic: 'frontend',
  level: 'senior',
  q: 'Form lớn chia thành nhiều component con (thông tin cá nhân, địa chỉ, thẻ thanh toán), state của form nên đặt ở đâu: Pinia store, props/emit từ component cha, hay ref trong mỗi component con?',
  a: `**Tóm tắt:** State của form lớn nên giữ ở component cha gần nhất, truyền dữ liệu xuống component con bằng props, và component con báo sự kiện ngược lại bằng emit; Pinia chỉ dùng khi form cần lưu nháp qua nhiều trang hoặc dữ liệu dùng chung ở nhiều nơi. Đặt toàn bộ form vào Pinia store toàn cục dễ gây rác dữ liệu, khó reset khi hủy form, và làm component render lại nhiều hơn cần thiết.

### Tại sao component cha là nơi state hợp lý nhất
1. Một form lớn là một nghiệp vụ duy nhất, trạng thái của nó không cần sống ngoài form (khác giỏ hàng hoặc thông tin người dùng đăng nhập).
2. Props đưa dữ liệu một chiều (component cha → component con), emit đưa sự kiện ngược lại (component con → component cha), nên component cha luôn là nguồn sự thật duy nhất và không có hai component sửa cùng một trường.
3. Component con chỉ hiển thị và gọi emit, nên dễ tái sử dụng và dễ kiểm thử.
4. Khi người dùng nhấn Hủy hoặc rời trang, state ở component cha bị hủy cùng component, không còn rác trong bộ nhớ.

### Luồng dữ liệu giữa component cha và con
~~~seq
title: Nhập liệu ở component con, cha giữ state
actors: Người dùng | Con | Cha
Người dùng -> Con: chỉnh input
Con -> Cha: emit giá trị mới
Cha -> Cha: cập nhật state form
Cha -> Con: trả giá trị mới qua props
~~~

### Ví dụ code component con (Composition API)
~~~text
const props = defineProps({
  value: String,   // nhận từ cha, chỉ đọc
  fieldName: String
});
const emit = defineEmits(['update']);

function handleChange(event) {
  // KHÔNG sửa props trực tiếp; emit sự kiện lên cha để cập nhật state
  emit('update', props.fieldName, event.target.value);
}
~~~

Component cha gom tất cả sự kiện emit vào một hàm cập nhật state ref/reactive, sau đó truyền giá trị mới về cho từng component con qua props.

### Khi nào dùng Pinia thay vì props/emit
| Tình huống | Nên dùng | Lý do |
|---|---|---|
| Form sống trong một trang, nhiều component con | props/emit từ cha | state ngắn hạn, không rác, dễ theo dõi |
| Form chia nhiều trang, cần lưu nháp khi F5 | Pinia + sessionStorage | state sống lâu hơn một component |
| Dữ liệu form dùng ở nhiều trang không liên quan | Pinia | props/emit không đi qua được nhiều component không cùng cây |
| Chỉ một component nhập liệu | ref cục bộ | không cần chia sẻ state |

### Lỗi hay gặp
- Đưa toàn bộ form vào Pinia store: sau khi đăng xuất hoặc hủy form, state cũ vẫn còn, nên người dùng mở form lần sau thấy dữ liệu cũ.
- Component con sửa props trực tiếp: Vue báo cảnh báo, component cha không biết dữ liệu đã đổi, giao diện bị động lạn.
- Truyền props qua năm sáu cấp component trung gian (prop drilling): component trung gian không cần dữ liệu nhưng phải khai báo và truyền tiếp, rất khó bảo trì.
- Dùng ref trong mỗi component con mà không có nơi tổng hợp: validate toàn form và gửi API rất khó.

### Ví dụ đời thực
Form đặt hàng hàng hóa có sáu mươi trường chia thành bốn thành phần (thông tin người nhận, địa chỉ, danh sách sản phẩm, thanh toán). Ban đầu team để toàn bộ sáu mươi trường trong Pinia store. Kết quả: mỗi lần người dùng nhập một chữ, store thay đổi, tất cả bốn thành phần render lại, cảm giác gõ chữ bị giật khoảng một trăm hai mươi mili-giây mỗi phím. Sau khi chuyển state về component cha, dùng props/emit giữa cha và bốn thành phần, mỗi thành phần chỉ render lại khi trường của nó đổi, thời gian phản hồi giảm xuống dưới hai mươi mili-giây. Pinia chỉ được lưu bản nháp form trong sessionStorage để người dùng không mất dữ liệu khi refresh trang.

### Trả lời mẫu khi phỏng vấn
Tôi đặt state của form lớn ở component cha gần nhất, truyền xuống component con bằng props và con báo thay đổi ngược lại bằng emit, nên cha luôn là nguồn sự thật duy nhất, không có hai thành phần sửa cùng một trường. Component con chỉ hiển thị và gọi emit, nên dễ tái sử dụng và kiểm thử. Khi người dùng nhấn Hủy hoặc rời trang, state bị hủy cùng component, không còn rác trong bộ nhớ. Chỉ dùng Pinia khi form cần lưu nháp qua nhiều trang hoặc dữ liệu dùng chung ở nhiều nơi, ví dụ giỏ hàng hay thông tin người dùng. Với form sáu mươi trường chia thành bốn thành phần, chuyển từ Pinia sang props/emit làm thời gian phản hồi mỗi lần nhập giảm từ khoảng một trăm hai mươi mili-giây xuống dưới hai mươi mili-giây. Nếu form chỉ có một component, tôi dùng ref cục bộ, không tạo store thừa.

> Senior tip: Trước khi đưa state vào Pinia, hãy hỏi: state này có cần sống sau khi form đóng hay dùng ở nhiều trang không? Hai câu trả lời "không" thì để trong component cha, dùng props/emit.
`,
  tags: ['vue3', 'pinia', 'props', 'emit', 'state-management', 'colocation'],
  follow: ['prop drilling là gì và khắc phục như thế nào', 'Pinia store nên reset ra sao khi logout', 'composable dùng chung cho form quản lý thế nào'],
},
{
  id: 'frontend-039',
  topic: 'frontend',
  level: 'senior',
  q: 'Bảng hiển thị 10.000 dòng, mỗi dòng cao khác nhau (mô tả dài ngắn khác nhau), virtual scroll như thế nào không bị sai vị trí cuộn, và khi dữ liệu cập nhật liên tục thì giữ được vị trí cuộn và lựa chọn ra sao?',
  a: `**Tóm tắt:** Virtual scroll chỉ render các dòng nằm trong khung nhìn, dùng một khung ảo cao bằng tổng chiều cao tất cả dòng và dịch phần nội dung theo vị trí cuộn. Với dòng cao không đồng nhất, cần đo chiều cao thực của từng dòng theo id và lưu lại; khi dữ liệu cập nhật, chỉ thay đổi dòng tương ứng theo id, giữ nguyên scrollTop, và lưu lựa chọn theo id dòng chứ không phải chỉ số, để màn hình không bị nhảy.

### Cơ chế virtual scroll, từng bước
1. Tạo một khung ngoài có chiều cao cố định (ví dụ 500px) và một phần nội dung bên trong cao bằng tổng chiều cao tất cả các dòng (10.000 dòng × khoảng 48px = 480.000px).
2. Khi người dùng cuộn, tính chỉ số dòng bắt đầu = scrollTop chia chiều cao trung bình một dòng.
3. Render đoạn dòng từ chỉ số bắt đầu đến chỉ số bắt đầu plus số dòng hiển thị trên màn hình, plus hai dòng đệm trên và dưới.
4. Dịch phần nội dung lên bằng chỉ số bắt đầu nhân chiều cao trung bình, nên người dùng thấy đoạn dòng đúng vị trí cuộn.
5. Khi cuộn tiếp, tính lại chỉ số bắt đầu và render lại đoạn dòng khác, DOM vẫn chỉ có khoảng hai mươi hai dòng thay vì 10.000 dòng.

### Vì sao dòng cao không đồng nhất cần đo thật
Nếu mỗi dòng được coi cao bằng nhau (48px) nhưng một dòng thực tế cao 200px vì mô tả dài, sau khi cuộn đến dòng đó, vị trí cuộn sẽ bị lệch dần, và lúc cuối bảng vị trí cuộn không khớp với nội dung. Cách khắc phục: khi mỗi dòng render xong, đo chiều cao thực qua thuộc tính offsetHeight, lưu vào map theo id dòng, và tính tổng chiều cao bằng tổng các chiều cao thực thay vì nhân số dòng với số cố định. Khi chưa có dữ liệu chiều cao thực, dùng chiều cao ước tính đã chỉnh (ví dụ 48px) và cập nhật sau khi đã đo.

### Giữ vị trí cuộn và lựa chọn khi dữ liệu cập nhật
- Lưu scrollTop vào biến. Khi dữ liệu mới về, cập nhật các dòng theo id, không thay thế toàn bộ mảng (thay thế toàn bộ mảng sẽ tạo DOM mới, mất vị trí cuộn).
- Lưu lựa chọn (selection) trong một Set chứa id dòng, không lưu chỉ số. Nếu lưu chỉ số, xóa dòng ở giữa sẽ dịch chuyển chỉ số của các dòng sau, người dùng chọn nhảy chính.
- Chỉ cập nhật scrollTop nếu người dùng không đang cuộn ở vùng đó, tránh bị chập chững khi dữ liệu cập nhật liên tục (ví dụ giá cổ phiếu cập nhật mỗi 5 giây).

### Ví dụ code
~~~text
<div class="viewport" :style="{ height: viewportHeight + 'px' }" @scroll="onScroll">
  <div class="content" :style="{ transform: 'translateY(' + startIndex * avgRowHeight + 'px)' }">
    <div v-for="row in visibleRows" :key="row.id" @click="select(row.id)">
      {{ row.name }} - {{ row.description }}
    </div>
  </div>
</div>
~~~

~~~java
public class VirtualWindow {
  public static int[] visibleRange(int scrollTop, int avgRowHeight, int totalRows, int screenRows) {
    int start = Math.max(0, scrollTop / avgRowHeight);
    int end = Math.min(totalRows, start + screenRows + 2);
    return new int[] { start, end };
  }

  public static long totalHeight(Map<Integer, Integer> heightById, Set<Integer> ids) {
    long total = 0;
    for (int id : ids) total += heightById.getOrDefault(id, 48);
    return total;
  }
}
~~~

### Bảng trade-off
| Tính năng | Dùng khi | Không dùng khi |
|---|---|---|
| Virtual scroll chiều cao cố định | 10.000 dòng, mỗi dòng cao bằng nhau | Đang tải dữ liệu từ server, cần hiển thị toàn bộ trang |
| Virtual scroll chiều cao không đồng nhất | Dòng mô tả dài, thông báo lỗi dài | Chưa có chiều cao thực, cần cập nhật tần suất cao |
| Phân trang server-side | Dữ liệu ở CSDL, tổng số lớn | Muốn cuộn liên tục không chia trang |
| Lưu lựa chọn theo id | Xóa dòng ở giữa, sắp xếp lại | Cần chọn theo vị trí hiển thị |

### Lỗi hay gặp
- Dùng key là chỉ số trong v-for: xóa dòng ở giữa làm Vue tái sử dụng DOM, nội dung người dùng đang gõ bị đổ sang dòng khác (xem chi tiết câu frontend-031).
- Tính toán tổng chiều cao bằng số dòng nhân chiều cao cố định khi dòng cao không đồng nhất: vị trí cuộn lệch dần theo thứ tự cuộn.
- Thay thế toàn bộ mảng dữ liệu mỗi lần nhận dữ liệu cập nhật: tạo DOM mới, mất vị trí cuộn và trang nhảy màn hình.
- Lưu lựa chọn theo chỉ số: xóa hoặc sắp xếp dòng thì chỉ số lệch, người dùng chọn nhảy chính.
- Quên dòng đệm (buffer) hai dòng trên dưới: cuộn đến cuối màn hình sẽ thay hết dữ liệu lúc cùng, hình ảnh nhấp nháy.

### Ví dụ đời thực
Bảng báo cáo giao dịch 10.000 dòng, mỗi dòng cao từ 32 đến 200 pixel. Ban đầu render hết: trình duyệt treo khoảng 3 giây. Dùng virtual scroll chỉ render hai mươi hai dòng: render dưới 50 mili-giây. Dữ liệu cập nhật mỗi 5 giây (giá cổ phiếu): cập nhật theo id dòng, giữ nguyên scrollTop, màn hình không nhảy. Lưu lựa chọn theo id trong Set: xóa dòng ở giữa 200 dòng đã chọn, lựa chọn vẫn đúng dòng.

### Trả lời mẫu khi phỏng vấn
Tôi dùng virtual scroll cho bảng 10.000 dòng: chỉ render các dòng nằm trong khung nhìn, dùng khung ảo cao bằng tổng chiều cao tất cả dòng và dịch nội dung theo vị trí cuộn. Với dòng cao không đồng nhất, tôi đo chiều cao thực của từng dòng qua offsetHeight, lưu vào map theo id và tính tổng chiều cao từ map, không lấy số dòng nhân số cố định. Khi dữ liệu cập nhật, tôi cập nhật từng dòng theo id, không thay thế toàn bộ mảng, giữ nguyên scrollTop, và lưu lựa chọn trong Set theo id dòng chứ không phải theo chỉ số, nên xóa dòng ở giữa không làm màn hình nhảy. Nếu dữ liệu cập nhật liên tục (ví dụ giá cổ phiếu mỗi giây), tôi chỉ cập nhật phần hiển thị khi người dùng không đang cuộn ở vùng đó, tránh bị nhảy màn hình. Với 10.000 dòng báo cáo giao dịch, render giảm từ 3 giây xuống dưới 50 mili-giây, và cuộn mượt khi dữ liệu cập nhật liên tục.

> Senior tip: Luôn dùng :key là id nghiệp vụ của dòng (không phải chỉ số) trong virtual scroll, và lưu lựa chọn theo id. Nếu chiều cao dòng thay đổi sau khi render, hãy đo lại và điều chỉnh tổng chiều cao khung ảo, không để vị trí cuộn bị lệch dần theo thời gian.
`,
  tags: ['vue3', 'virtual-scroll', 'table', 'performance', 'scroll-position'],
  follow: ['virtual scroll với chiều cao dòng không đồng nhất làm sao', 'lưu lựa chọn theo id không phải chỉ số', 'phân trang server-side vs virtual scroll khi nào dùng cái nào'],
},
{
  id: 'frontend-040',
  topic: 'frontend',
  level: 'lead',
  q: 'Form đăng ký phức tạp có kiểm tra chéo (mật khẩu và nhập lại) và kiểm tra trùng email bất đồng bộ, server trả lỗi theo từng trường bằng Bean Validation. Bạn thiết kế validate thế nào và xử lý lỗi server đúng trường khi form đã thay đổi giữa lúc chờ phản hồi?',
  a: `**Tóm tắt:** Validate client theo ba tầng: kiểm tra ngay khi rời ô (bắt buộc, định dạng), kiểm tra chéo các trường (mật khẩu và nhập lại phải khớp), kiểm tra trùng email/username bất đồng bộ với debounce 400 mili-giây trước khi gửi. Chỉ gửi form khi toàn bộ hợp lệ. Server dùng Jakarta Bean Validation (@Valid, @NotBlank, @Email, @Size và @AssertTrue cho kiểm tra chéo) trả HTTP 400 kèm map lỗi từng trường. Client nhận lỗi, ánh xạ theo tên trường và hiển thị dưới ô tương ứng; nếu người dùng đã sửa form trong khi chờ phản hồi, bỏ qua kết quả cũ hoặc chỉ áp dụng lỗi cho trường chưa đổi.

### Ba tầng validate client, từng bước
1. Validate ngay khi blur: trường bắt buộc không trống, email đúng định dạng, mật khẩu tối thiểu tám ký tự. Hiển thị lỗi ngay dưới ô nhập, người dùng sửa được ngay mà không cần bấm Gửi.
2. Validate chéo các trường: hàm so sánh mật khẩu và nhập lại mật khẩu, chỉ chạy khi một trong hai trường đổi. Lỗi gán cho trường nhập lại mật khẩu, hiển thị "Mật khẩu và nhập lại mật khẩu không khớp".
3. Validate trùng email bất đồng bộ: sau khi người dùng ngừng gõ email 400 mili-giây, gọi API kiểm tra email đã tồn tại chưa. Dùng debounce để tránh gửi nhiều request khi người dùng gõ liên tục, và đánh dấu phiên request để bỏ qua kết quả cũ nếu người dùng đổi email lại trước khi phản hồi về.

### Ví dụ code server (Spring Boot, Bean Validation)
~~~java
public class RegisterDto {
  @NotBlank(message = "Email is required")
  @Email(message = "Invalid email format")
  private String email;

  @NotBlank(message = "Password is required")
  @Size(min = 8, message = "Password must be at least 8 characters")
  private String password;

  @NotBlank(message = "Please confirm password")
  private String confirmPassword;

  @AssertTrue(message = "Password and confirm password do not match")
  public boolean isPasswordMatch() {
    return password != null && password.equals(confirmPassword);
  }
}

@RestController
public class RegisterController {
  @PostMapping("/register")
  public ResponseEntity<?> register(@Valid @RequestBody RegisterDto dto, BindingResult result) {
    if (result.hasErrors()) {
      Map<String, String> errors = result.getFieldErrors().stream().collect(
        Collectors.toMap(fe -> fe.getField(), fe -> fe.getDefaultMessage(), (a, b) -> a));
      return ResponseEntity.badRequest().body(errors);
    }
    return ResponseEntity.status(201).build();
  }
}
~~~

### Ví dụ code client (debounce kiểm tra trùng và gửi với seq)
~~~text
let seq = 0;
let emailCheckSeq = 0;
const errors = {}; // { fieldName: errorMessage }

function checkEmailDuplicate(email) {
  const my = ++emailCheckSeq;
  setTimeout(async function () {
    if (my !== emailCheckSeq) return; // newer request exists
    const exists = await api.checkEmail(email);
    if (my !== emailCheckSeq) return;
    errors.email = exists ? 'Email already in use' : null;
    updateErrorDisplay();
  }, 400);
}

async function submit() {
  if (!validateAll()) return; // includes cross-field password check
  const my = ++seq;
  try {
    const res = await api.post('/register', formData);
    if (my !== seq) return; // form changed while waiting, ignore
    notify('Registration successful');
  } catch (err) {
    if (my !== seq) return;
    if (err.response && err.response.status === 400) {
      Object.assign(errors, err.response.data); // { email: '...', password: '...' }
    }
    updateErrorDisplay();
  }
}
~~~

### Bảng trade-off validate
| Cách | Ưu điểm | Nhược điểm | Dùng khi |
|---|---|---|---|
| Validate ngay khi blur | Nhận báo lỗi ngay, sửa ngay | Hết nếu chỉ validate từng trường | Form lớn, người dùng cần sử dụng ngay |
| Validate chéo các trường | Bắt lỗi logic như nhập lại mật khẩu | Chỉ chạy khi một trong các trường liên quan đổi | Mật khẩu, nhập lại mật khẩu, ngày bắt đầu kết thúc |
| Kiểm tra trùng email bất đồng bộ | Bắt trùng trước khi gửi | Cần debounce, cần hủy yêu cầu cũ | Email, tên đăng nhập, số chứng minh nhân dân |
| Validate server Bean Validation | Không thể bỏ qua, xác định cuối | Phải chờ mạng, lỗi trả sau bấm Gửi | Luôn cần, ngôn ngữ lập trình khác cũng gọi cùng API |

### Lỗi hay gặp
- Chỉ validate client: attacker gọi API trực tiếp bằng Postman, dữ liệu rác vào CSDL.
- Kiểm tra trùng email không co debounce: người dùng gõ chuỗi email 20 ký tự sinh 20 request, tác động server.
- Map lỗi server theo tên trường nhưng client đã đổi tên trường: lỗi hiển thị sai ô, hoặc không hiển thị.
- Bỏ qua kết quả cũ khi form đã thay đổi: người dùng sửa email sau khi bấm gửi, lỗi cũ về hiển thị thông báo sai cho email mới.
- Trả lời chung chung "Có lỗi xảy ra": người dùng không biết sửa ô nào.
- Xoá form khi lỗi server: người dùng phải nhập lại thông tin toàn bộ.

### Ví dụ đời thực
Form đăng ký tài khoản 20 trường, 15.000 đăng ký mỗi ngày. Kiểm tra trùng email không debounce: khoảng 900 request mỗi phút tại giờ cao điểm. Thêm debounce 400 mili-giây: giảm còn 200 request mỗi phút. Server trả lỗi theo từng trường bằng Bean Validation: tỷ lệ khách hàng liên hệ hỗ trợ do sai trường giảm 70%. Người dùng sửa email giữa lúc gửi, dùng seq bỏ qua kết quả cũ, không hiển thị lỗi cũ cho email mới.

### Trả lời mẫu khi phỏng vấn
Tôi validate client theo ba tầng: kiểm tra ngay khi rời ô (bắt buộc, định dạng), kiểm tra chéo mật khẩu và nhập lại mật khẩu, và kiểm tra trùng email bất đồng bộ với debounce 400 mili-giây, chỉ gửi khi toàn bộ hợp lệ. Server dùng Jakarta Bean Validation (@Valid, @NotBlank, @Email, @Size, @AssertTrue) với BindingResult, sai trả HTTP 400 kèm map lỗi từng trường, client hiển thị dưới ô tương ứng. Nếu người dùng sửa form trong khi chờ phản hồi, tôi dùng biến seq để bỏ qua kết quả cũ, không hiển thị lỗi cũ cho trường mới. Tôi cũng không xoá form khi có lỗi server, người dùng không phải nhập lại từ đầu, và chỉ đánh dấu phiên mới khi nhấn Gửi, không đánh dấu ở mỗi phím bấm. Với 15.000 đăng ký mỗi ngày, debounce 400 mili-giây giảm yêu cầu kiểm tra trùng email từ 900 xuống 200 mỗi phút, và lỗi theo từng trường giảm 70% lượt liên hệ hỗ trợ do sai trường.

> Senior tip: Kiểm tra chéo và kiểm tra trùng email chỉ hỗ trợ trải nghiệm người dùng, không thay thế validation server. Bean Validation phải chạy ở mọi entry point (controller, service) và trả lỗi theo từng trường, client chỉ hiển thị, không tự quyết định dữ liệu hợp lệ hay không.
`,
  tags: ['form', 'validation', 'spring-boot', 'bean-validation', 'cross-field', 'async-validation'],
  follow: ['Bean Validation @AssertTrue kiểm tra chéo các trường như thế nào', 'debounce kiểm tra trùng email trước khi gửi', 'xử lý lỗi server map theo tên trường'],
},
{
  id: 'frontend-041',
  topic: 'frontend',
  level: 'senior',
  q: 'Pinia quản lý state cho app Vue lớn như thế nào? Khi nào nên tách store theo domain, và cross-store action xử lý ra sao?',
  a: `**Tóm tắt:** Pinia là store chính thức của Vue 3, mỗi store là một composition function trả về state/getters/actions. App lớn nên tách store theo domain (auth, cart, product) để tránh một store phình lớn; store có thể gọi store khác qua useXxxStore() trong action.

### Cơ chế bên trong
Pinia dựa trên Vue reactivity: state là ref/reactive, getter là computed, action là hàm thường. Khi component gọi store, Pinia inject dependency và theo dõi reactivity tự động. Store được tạo lazy khi first use.

### Vì sao tách store
Một store 40 field + 12 action khó test, khó reset, dễ coupling. Tách theo domain giúp reset theo phạm vi (logout reset auth + cart), dễ code-split.

### Cross-store
Trong action của cart store, gọi useAuthStore() để lấy userId; tránh import vòng tròn bằng gọi trong action, không ở top-level.

### Persist & reset
Pinia plugin persist để lưu localStorage; cần chọn field cần persist, không lưu toàn bộ (token không nên lưu localStorage). Reset dùng $reset() (Options API style) hoặc set state về initial.

### Pitfall production
- Store chứa UI state (modal open) trộn domain state -> khó reset.
- Persist toàn bộ store làm lộ token.
- Gọi useStore() ngoài setup (trong router guard) cần ensure Pinia đã install.

### Ví dụ đời thực
App thương mại 6 store: auth, catalog, cart, checkout, ui, notification. Logout action reset auth + cart + checkout, giữ catalog cache. Persist chỉ cart items (không token). Bundle size giảm 12% do code-split theo route.

### Trả lời mẫu khi phỏng vấn
Tôi tách Pinia store theo domain, mỗi store giữ state, getters và actions của một bounded context. Ví dụ auth, cart, catalog, checkout; mỗi store chỉ biết những gì mình cần. Khi cart cần userId, tôi gọi useAuthStore() bên trong action chứ không gọi ở top-level, để không tạo vòng import và để Pinia resolve đúng active instance lúc chạy. Persist tôi chọn field cần thiết, ví dụ cart items, nhưng không lưu token vào localStorage vì XSS đọc được; token nên thuộc httpOnly cookie. Reset tôi có $reset() cho options store hoặc tự viết cho setup store, và logout gọi reset theo phạm vi: auth, cart, checkout, còn catalog cache giữ nguyên. Lỗi hay gặp là để UI state như modal mở trộn vào domain state, khiến reset khó và test phức tạp; tôi đặt UI state trong component hoặc store ui riêng. Với app 6 store, logout reset 3 store, giữ cache catalog, bundle khởi đầu giảm 12% nhờ code-split theo route. Với cross-store, tôi xử lý vòng tròn bằng gọi lazy trong action, không ở thời gian module.

> Senior tip: Store là domain state, không phải global dumping ground. UI state đặt trong component hoặc store UI riêng.
`,
  tags: ['frontend', 'vue', 'pinia', 'state-management'],
  follow: ['Pinia plugin persist hoạt động như thế nào', 'cross-store action tránh circular import', 'reset store khi logout'],
},
{
  id: 'frontend-042',
  topic: 'frontend',
  level: 'senior',
  q: 'Bảng 10.000 dòng với chiều cao dòng động: virtual scroll hoạt động thế nào và khi nào dùng phân trang server?',
  a: `**Tóm tắt:** Virtual scroll chỉ render các dòng trong viewport + buffer, dùng tổng chiều cao ảo và offset transform. Với chiều cao động cần đo thực tế và cache. Phân trang server phù hợp khi dữ liệu rất lớn hoặc cần sắp xếp/lọc phía server.

### Cơ chế windowing
Tính startIndex = floor(scrollTop / estimatedRowHeight), endIndex = startIndex + visibleCount + buffer. Render slice rows[startIndex:endIndex], set container height = totalRows * estimatedRowHeight, transform translateY(startIndex*height).

### Chiều cao động
Row height không cố định -> ước lượng ban đầu, sau mount đo getBoundingClientRect và cache theo index; nếu lệch, điều chỉnh offset và scroll position để tránh nhảy.

### Phân trang server
Khi > 100k dòng hoặc cần sort/filter DB: gửi page/size/sort/filter, nhận slice + total. Virtual scroll chỉ cho dữ liệu đã tải (client-side) hoặc infinite scroll.

### Trade-off
Virtual scroll: UX liên tục, tốn RAM cho data; khó với accessibility và print. Server pagination: nhẹ, SEO-friendly, nhưng UX gián đoạn.

### Pitfall production
- Ước lượng sai gây scroll giật.
- Thiếu buffer gây flicker khi scroll nhanh.
- Keyboard navigation/accessibility bị hỏng nếu không quản lý focus.
- Infinite scroll không có tổng -> khó jump to page.

### Ví dụ đời thực
Bảng 10.000 log, row height 24-80px. Virtual scroll với buffer 10 dòng: DOM node từ 10k xuống 40, scroll 60fps. Sort/filter đẩy lên server vì cần index DB.

### Trả lời mẫu khi phỏng vấn
Tôi dùng virtual scroll với windowing: chỉ render các dòng nằm trong viewport cộng thêm buffer, thường 5-10 dòng. Tôi ước lượng chiều cao dòng ban đầu, tính startIndex từ scrollTop chia chiều cao ước lượng, rồi render slice và đặt chiều cao khung bằng tổng số dòng nhân chiều cao ước lượng, đồng thời dịch nội dung bằng transform translateY. Khi dòng cao không cố định, tôi đo getBoundingClientRect sau mount, cache theo index và điều chỉnh offset để tránh nhảy khi cuộn. Buffer giảm flicker khi cuộn nhanh; thiếu buffer thì nội dung bị chạm mép. Với dữ liệu hơn 100k dòng hoặc cần sort, filter, aggregate ở DB, tôi chuyển sang phân trang server: client gửi page, size, sort, filter, server trả slice và total, nên tải ít dữ liệu và tận dụng index. Trade-off là virtual scroll cho UX liền mạch nhưng tốn RAM cho toàn bộ data và khó accessibility, print, jump to page; server pagination nhẹ nhưng UX gián đoạn. Với 10.000 log chiều cao 24-80px, DOM giảm từ 10k xuống khoảng 40 node và cuộn 60fps. Pitfall còn lại là ước lượng sai gây giật, không quản lý focus với keyboard, và infinite scroll không có tổng thì không thể nhảy tới trang.

> Senior tip: Đừng virtual scroll dữ liệu chưa tải đủ; kết hợp infinite scroll + virtual window cho dataset lớn.
`,
  tags: ['frontend', 'vue', 'virtual-scroll', 'performance', 'pagination'],
  follow: ['vue-virtual-scroller hoạt động như thế nào', 'đo chiều cao động và cache', 'accessibility với virtual scroll'],
},
{
  id: 'frontend-043',
  topic: 'frontend',
  level: 'lead',
  q: 'Form phức tạp validate đồng bộ client và server: map lỗi Bean Validation theo field như thế nào và xử lý race condition submit?',
  a: `**Tóm tắt:** Client validate format/bắt buộc ngay khi rời ô; server dùng Jakarta Bean Validation @Valid và trả HTTP 400 với map field->message; client map lỗi theo tên property. Submit dùng idempotency key và seq để bỏ qua kết quả cũ, không xoá form khi lỗi.

### Đồng bộ client-server
Client: required, format, cross-field (password match). Server: @NotBlank, @Email, @Size, @AssertTrue, plus business rule (unique email). Client không quyết định hợp lệ, chỉ UX.

### Map lỗi theo field
Server trả object errors với key là tên field. Client set errors[field] = message, hiển thị dưới input. Tên field phải khớp property name (camelCase) giữa client và server; nếu rename, map sai.

### Race condition submit
Người dùng sửa form trong khi chờ response -> response cũ áp dụng cho data mới. Dùng submitSeq tăng mỗi lần submit; khi response về, nếu seq không khớp thì bỏ qua. Ngoài seq, tôi gửi idempotency key (khóa duy nhất của lần submit) và server ghi key đã xử lý để không tạo trùng đơn khi client retry do timeout. Chỉ reset form khi submit thành công.

### Debounce async validation
Kiểm tra trùng email với debounce 400ms; hủy request cũ bằng AbortController.

### Pitfall production
- Map lỗi theo index mảng thay vì field name -> sai ô.
- Xoá form khi lỗi server -> mất input.
- Không debounce -> spam server.
- Hiển thị lỗi cũ cho data mới.

### Ví dụ đời thực
Form 20 trường, 15k đăng ký/ngày. Debounce giảm request kiểm tra email từ 900 xuống 200/phút. Bean Validation trả lỗi theo field giảm 70% ticket hỗ trợ sai trường. Seq bỏ qua kết quả cũ khi user sửa email giữa lúc gửi.

### Trả lời mẫu khi phỏng vấn
Tôi validate ở nhiều tầng nhưng để server là quyết định cuối. Client kiểm tra bắt buộc và định dạng khi blur, kiểm tra chéo mật khẩu với nhập lại, và kiểm tra trùng email bất đồng bộ bằng debounce 400ms, hủy request cũ bằng AbortController để tránh response xếp sai thứ tự. Server dùng Jakarta Bean Validation: @NotBlank, @Email, @Size, @AssertTrue cho rule chéo, và rule nghiệp vụ như email đã tồn tại ở service. Khi lỗi, controller trả 400 với map field->message; client map theo tên property camelCase và hiển thị dưới ô tương ứng, focus ô đầu tiên, không xoá form. Với submit, tôi dùng seq tăng mỗi lần và idempotency key gửi kèm request: seq để bỏ qua response cũ khi người dùng submit lại, idempotency key để server không tạo trùng khi client gửi lại do timeout hoặc retry. Nếu response về mà seq không khớp, tôi bỏ qua; nếu 400 thì merge lỗi vào state lỗi. Với 15k đăng ký/ngày, debounce giảm request kiểm tra email từ 900 xuống 200/phút, lỗi theo field giảm 70% ticket. Client chỉ UX, server mới là sự thật.

> Senior tip: Validation client là UX, server là sự thật. Bean Validation chạy mọi entry point và trả lỗi theo field; client không tự quyết định.
`,
  tags: ['frontend', 'form', 'validation', 'bean-validation', 'race-condition'],
  follow: ['@AssertTrue kiểm tra chéo field', 'AbortController hủy request cũ', 'idempotency key cho submit'],
},
{ id: 'frontend-047', topic: 'frontend', level: 'senior',
  q: 'Quản lý state Vue (Pinia) và props/emit khi ứng dụng lớn: bạn quyết định state đặt ở đâu như thế nào? Hãy đưa ra tiêu chí, ví dụ cụ thể, và lỗi hay gặp khi dùng sai.',
  a: `**Tóm tắt:** Chọn nơi đặt state theo phạm vi sống và số lượng component dùng: ref cục bộ cho UI state trong một component, props/emit cho quan hệ cha–con trực tiếp (1–2 cấp), provide/inject khi truyền sâu 3–4 cấp trong cùng một feature, Pinia khi state sống qua nhiều route hoặc nhiều component không cùng cây. Dữ liệu từ server không nhân bản vào store mà dùng lớp cache có invalidate (TanStack Query). Dấu hiệu store bị dùng sai: destructure state mất reactive, logout không reset, SSR dùng chung instance cho mọi request.

### Tiêu chí quyết định, 5 câu hỏi
1. Chỉ component này dùng? Để ref cục bộ, không đưa lên store.
2. Cha–con 1–2 cấp? props/emit: dữ liệu một chiều, sự kiện ngược lại.
3. Sâu 3–4 cấp nhưng cùng một feature (theme, cấu hình form)? provide/inject, tránh prop drilling.
4. Dùng ở nhiều route hoặc nhiều component không cùng cây? Pinia.
5. Là dữ liệu từ API? Dùng cache + invalidate, đừng copy vào nhiều store.

### Cơ chế so sánh
| Đặc điểm | ref cục bộ | props/emit | provide/inject | Pinia |
|---|---|---|---|---|
| Phạm vi | 1 component | cây component | subtree | toàn app |
| Vòng đời | cùng component | cùng cây | cùng subtree | singleton app |
| Reactive | tự động | tự động | cần ref/reactive | tự động |
| DevTools | không | không | không | có timeline action |

### Ví dụ code: Pinia setup store chuẩn
~~~text
import { defineStore } from 'pinia';
import { ref, computed } from 'vue';

export const useUserStore = defineStore('user', () => {
  const profile = ref(null);
  const isAdmin = computed(() => profile.value?.role === 'ADMIN');
  async function load() {
    profile.value = await api.get('/me');
  }
  function $reset() { profile.value = null; }
  return { profile, isAdmin, load, $reset };
});
~~~

Component dùng store đúng cách:
~~~text
import { storeToRefs } from 'pinia';

const user = useUserStore();
const { profile, isAdmin } = storeToRefs(user); // giữ reactive
const { load } = user; // action destructure trực tiếp được
~~~

### Lỗi hay gặp (production pitfalls)
- Destructure state: hàm destructure cú pháp const làm mất reactive, phải dùng {{storeToRefs}}.
- Gọi {{useUserStore()}} ở top-level module trước khi {{app.use(pinia)}}: không có active pinia.
- Logout quên reset: người dùng B thấy tên và giỏ hàng của người dùng A trên cùng trình duyệt.
- Persist plugin lưu token vào localStorage: XSS đọc được.
- SSR dùng một pinia global cho mọi request: state người dùng trước rò sang người sau.
- Store chứa state chỉ một màn hình dùng: state colocation biến mất, khó biết field nào còn sống.

### Ví dụ đời thực
Hệ thống 40 màn hình dùng chung một store user 40 field. Khi đăng xuất, code chỉ xoá token mà không reset store: người kế tiếp đăng nhập trên cùng máy thấy tên và avatar của người trước trong 2 giây, ghi nhận 12 báo cáo mỗi quý. Sửa bằng action {{$reset()}} gọi trong guard đăng xuất và sau khi đổi user, thêm test tự động kiểm tra store rỗng sau đăng xuất. Chia store theo domain (auth, cart, checkout, ui) giảm file từ 620 xuống 180 dòng, reset chỉ còn 3 lời gọi.

### Trả lời mẫu khi phỏng vấn
Tôi chọn nơi đặt state theo ba câu hỏi: state này sống bao lâu, bao nhiêu component cần nó, và nó có phải dữ liệu từ server không. UI state chỉ một component thì để ref cục bộ; quan hệ cha-con 1-2 cấp dùng props/emit; truyền sâu 3-4 cấp trong cùng feature dùng provide/inject; state sống qua nhiều route hoặc nhiều cây không cùng cha dùng Pinia. Với dữ liệu từ server, tôi không nhân bản vào store mà dùng lớp cache có invalidate sau mutation, vì bản sao trong store dễ lệch và khó tin. Mỗi store tôi đều có $reset() (tự viết cho setup store) và gọi khi đăng xuất hoặc đổi người dùng, tránh rò dữ liệu giữa các phiên, nhất là SSR dùng chung một instance cho mọi request. Lỗi hay gặp là destructure state bằng const làm mất reactive (phải dùng storeToRefs), để UI state trộn domain state, hoặc quên reset khiến người kế tiếp thấy tên và giỏ hàng của người trước. Chia store theo domain cũng giúp reset theo phạm vi và code-split.

> Senior tip: Trước khi tạo store, hỏi hai câu: state này có sống lâu hơn component không, và có ai ngoài cây component này cần nó không. Hai câu trả lời "không" thì đừng tạo store.
`,
  tags: ['vue3', 'pinia', 'props', 'emit', 'provide-inject', 'state-management'],
  follow: ['storeToRefs dùng khi nào', 'state colocation là gì', 'pinia trên SSR mỗi request một instance']
},
{ id: 'frontend-048', topic: 'frontend', level: 'senior',
  q: 'Bảng 10.000 dòng làm chậm trình duyệt. Phân trang server-side và virtual scroll giải quyết như thế nào, nào dùng cái nào, và khi nào kết hợp cả hai?',
  a: `**Tóm tắt:** Phân trang server-side: client chỉ yêu cầu trang hiện tại (ví dụ 20 dòng), server trả dữ liệu và tổng số dòng, trình duyệt render ít phần tử. Virtual scroll: chỉ render các dòng hiển thị trên màn hình (ví dụ 20 dòng), khi cuộn thay đổi nội dung của các phần tử DOM đã có. Cả hai giúp bảng mượt với dữ liệu lớn. Dùng phân trang server khi dữ liệu ở DB, tổng số lớn, cần tìm theo trang; dùng virtual scroll khi đã load hết dữ liệu ở client (dưới 50.000 dòng) muốn cuộn liên tục; có thể kết hợp: lấy dữ liệu bằng phân trang server, render trang hiện tại bằng virtual scroll.

### Phân trang server-side
1. Người dùng chọn trang/kích thước trang, client gửi {{GET /api/don-hang?trang=1&kichThuoc=20}}.
2. Server lấy DB với {{LIMIT/OFFSET}} (PostgreSQL), trả danh sách 20 dòng và tổng 45.230 dòng.
3. Vue render 20 dòng, hiển thị thanh phân trang (trang 1 / 2.262).
4. Chuyển trang, gửi yêu cầu mới, thay thế danh sách.

Code client:
~~~text
export default {
  setup() {
    const danhSach = ref([]);
    const tongTrang = ref(1);
    const dangTai = ref(false);

    async function load(trang) {
      dangTai.value = true;
      const kq = await axios.get('/api/don-hang', { params: { page: trang - 1, size: 20 } });
      danhSach.value = kq.data.content; // 20 dòng
      tongTrang.value = Math.ceil(kq.data.totalElements / 20);
      dangTai.value = false;
    }
    return { danhSach, tongTrang, dangTai, load };
  }
};
~~~

Code server (Spring Data JPA):
~~~java
@GetMapping("/don-hang")
public Page<DonHang> danhSach(
    @RequestParam(defaultValue = "0") int page,
    @RequestParam(defaultValue = "20") int size) {
  Pageable pageable = PageRequest.of(page, size, Sort.by("ngayTao").descending());
  return donHangRepository.findAll(pageable);
}
~~~
{{Page}} chứa {{content}}, {{totalElements}}, {{totalPages}}. Nếu API trả DTO, dùng DTO projection hoặc map Page sau khi đọc; đừng trả entity đầy đủ để tránh lazy loading và lộ dữ liệu. Ở PostgreSQL, Spring Data sinh câu truy vấn {{LIMIT/OFFSET}}.

### Virtual scroll
Với 10.000 dòng, render hết -> DOM lớn, treo. Virtual scroll chỉ render dòng nhìn thấy + đệm, khi cuộn thay đổi nội dung của các ô DOM đã có (giống RecyclerView Android).

Cơ chế:
~~~text
<div class="khung" :style="{ height: tongDong * chieuCaoDong + 'px' }" @scroll="xuLyCuon">
  <div class="noiDung" :style="{ transform: 'translateY(' + batDau * chieuCaoDong + 'px)' }">
    <div v-for="(item, i) in hienThi" :key="item.id">{{ item.ten }}</div>
  </div>
</div>
~~~
Khung cao bằng tổng dòng × chiều cao một dòng, phần hiển thị dịch chuyển theo vị trí cuộn. Thư viện {{vue-virtual-scroller}} làm việc tương tự.

### Nào dùng cái nào
| Tính năng | Dùng khi | Không dùng khi |
|---|---|---|
| Phân trang server-side | Dữ liệu ở DB, tổng số lớn, cần tìm theo trang, xuất Excel | Dữ liệu ít (dưới 200 dòng), muốn cuộn liên tục không chia trang |
| Virtual scroll | Đã load hết dữ liệu ở client (ví dụ 5.000 dòng), muốn cuộn liên tục | Dòng cao không bằng nhau và chưa xác định chiều cao cố định |
| Kết hợp | Lấy dữ liệu bởi phân trang server, render trang hiện tại bởi virtual scroll | Ít gặp, thêm phức tạp |

### Lỗi hay gặp
- Phân trang client-side với 10.000 dòng: render hết, treo một số giây.
- Virtual scroll với dòng cao không bằng nhau (văn bản nhiều dòng) chưa chiều cao cố định: vị trí cuộn bị sai.
- Quên {{:key="item.id"}} ở virtual scroll: Vue dùng nhầm dữ liệu khi cuộn.
- Phân trang server-side {{ORDER BY}} không có cột duy nhất: thứ tự dòng trôi dời giữa các trang.
- Keyset pagination (seek method) cho trang sâu: {{WHERE (createdAt, id) < (?, ?) ORDER BY ... LIMIT 20}} thay {{OFFSET}} lớn.

### Ví dụ đời thực
Bảng lịch sử giao dịch ngân hàng 2 triệu dòng. Ban đầu load hết vào client: trình duyệt treo 8 giây. Chuyển sang phân trang server-side 50 dòng/trang: mỗi yêu cầu 120 ms, render ngay. Thanh cuộn hiển thị trang 1 / 40.000. Nhân viên tìm giao dịch tháng trước nhanh hơn. Với virtual scroll cho trang báo cáo 5.000 dòng đã load: render từ 2 giây xuống 40 ms, cuộn 60 fps.

### Trả lời mẫu khi phỏng vấn
Phân trang server-side chỉ yêu cầu trang hiện tại, ví dụ 20 dòng; server đọc DB với LIMIT/OFFSET, trả content và tổng số dòng, trình duyệt chỉ render 20 phần tử nên nhẹ và không phụ thuộc toàn bộ dữ liệu. Virtual scroll chỉ render dòng nhìn thấy plus buffer, khi cuộn thay đổi nội dung của các DOM đã có, nên tốt khi dữ liệu đã nằm trong client và muốn cuộn liền mạch. Tôi chọn phân trang server khi dữ liệu lớn ở DB, cần sort/filter/aggregate, hoặc cần tổng trang để người dùng nhảy; chọn virtual scroll khi đã load hết dữ liệu client và cần cuộn liên tục. Có thể kết hợp: phân trang server lấy từng trang, virtual scroll render trang đó nếu trang nhiều dòng, nhưng thường chỉ cần một trong hai. Với 2 triệu dòng giao dịch, phân trang 50 dòng/trang giảm render từ 8 giây xuống 120 ms; với trang báo cáo 5.000 dòng đã tải, virtual scroll giảm từ 2 giây xuống 40 ms và cuộn 60 fps. Lỗi hay gặp là ORDER BY không có cột duy nhất khiến thứ tự trôi giữa các trang, OFFSET lớn chậm, và virtual scroll với dòng cao thay đổi dễ sai vị trí.

> Senior tip: Ở PostgreSQL, OFFSET lớn (trang 10.000+) chậm vì database quét qua tất cả dòng trước. Nếu người dùng cuộn sâu, dùng "seek method" (WHERE id > cuốiTrangTrước ORDER BY id LIMIT 20) hoặc chỉ cho vào trang gần đầu.
`,
  tags: ['pagination', 'virtual-scroll', 'table', 'spring-data-jpa'],
  follow: ['LIMIT OFFSET', 'seek method', 'vue-virtual-scroller']
},
{ id: 'frontend-049', topic: 'frontend', level: 'lead',
  q: 'Form phức tạp validate đồng bộ cả client và server: client kiểm tra định dạng/bắt buộc, server dùng Jakarta Bean Validation (@Valid, @NotBlank, @Email, @Pattern) trả HTTP 400 kèm map lỗi từng trường (field -> message). Bạn thiết kế luồng map lỗi thế nào để người dùng thấy đúng ô bị sai, và xử lý race condition khi người dùng sửa form trong khi chờ phản hồi?',
  a: `**Tóm tắt:** Validation 2 phía: client-side kiểm tra trước khi gửi (định dạng, bắt buộc, cross-field như mật khẩu nhập lại), phản hồi ngay, UX tốt; server-side Jakarta Bean Validation (@Valid + BindingResult) là định đoạt cuối cùng, an toàn vì client có thể bị bỏ qua. Server trả HTTP 400 kèm map lỗi từng trường, client đổ vào {{errors[fieldName]}} hiển thị dưới ô tương ứng. Chống race condition: mỗi lần submit tăng {{seq}}, response chỉ áp dụng nếu {{seq}} còn khớp; AbortController hủy request cũ khi người dùng sửa form. Không bao giờ xoá form khi lỗi server.

### Các bước triển khai
1. Xác định form (ví dụ đăng ký: họ tên, email, mật khẩu, nhập lại mật khẩu).
2. Client: biến {{form}} (ref/reactive), hàm {{kiemTra()}} chạy khi blur hoặc submit, lưu lỗi từng trường, hiển thị dưới ô nhập.
3. Validate chéo (cross-field): so sánh {{password}} và {{confirmPassword}}, gán lỗi cho {{confirmPassword}}.
4. Kiểm tra trùng email bất đồng bộ: debounce 400 ms, AbortController hủy request cũ, đánh dấu phiên.
5. Gửi bằng axios POST nếu {{kiemTra()}} trả true.
6. Server: controller có {{@Valid}} trên tham số DTO, và {{BindingResult}} để nhận lỗi; nếu sai trả 400 body là map lỗi từng trường, ví dụ { fieldName: message }.
7. Client nhận lỗi, map theo {{fieldName}} (camelCase khớp property DTO), hiển thị, focus ô đầu tiên.
8. Race condition: biến {{seq}} tăng mỗi submit, chỉ áp dụng response khi {{seq}} khớp; AbortController hủy request đang bay khi form thay đổi.

Code client (Vue 3 Composition API):
~~~text
export default {
  setup() {
    const form = reactive({ hoTen: '', email: '', password: '', confirmPassword: '' });
    const errors = ref({});
    const submitting = ref(false);
    let seq = 0;
    let emailCheckSeq = 0;
    let emailCtrl = null;

    function kiemTra() {
      const loi = {};
      if (!form.hoTen || form.hoTen.trim().length < 2) loi.hoTen = 'Họ tên ít nhất 2 ký tự';
      const emailRegex = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;
      if (!emailRegex.test(form.email)) loi.email = 'Email không hợp lệ';
      if (form.password.length < 8) loi.password = 'Mật khẩu ít nhất 8 ký tự';
      if (form.password !== form.confirmPassword) loi.confirmPassword = 'Mật khẩu và nhập lại không khớp';
      errors.value = loi;
      return Object.keys(loi).length === 0;
    }

    function checkEmailDuplicate(email) {
      const my = ++emailCheckSeq;
      if (emailCtrl) emailCtrl.abort();
      emailCtrl = new AbortController();
      setTimeout(async () => {
        if (my !== emailCheckSeq) return;
        const exists = await api.checkEmail(email, { signal: emailCtrl.signal });
        if (my !== emailCheckSeq) return;
        errors.value = { ...errors.value, email: exists ? 'Email đã tồn tại' : null };
      }, 400);
    }

    async function gui() {
      if (!kiemTra() || submitting.value) return;
      const my = ++seq;
      submitting.value = true;
      errors.value = {};
      try {
        await api.post('/register', form);
        if (my !== seq) return;
        alert('Đăng ký thành công');
      } catch (e) {
        if (e.name === 'AbortError' || my !== seq) return;
        if (e.response?.status === 400) {
          Object.assign(errors.value, e.response.data); // { hoTen: '...', email: '...' }
        } else {
          errors.value._ = 'Hệ thống lỗi, vui lòng thử lại sau';
        }
      } finally {
        if (my === seq) submitting.value = false;
      }
    }

    return { form, errors, submitting, kiemTra, checkEmailDuplicate, gui };
  }
};
~~~

Code server (Spring Boot 3.x, Jakarta Bean Validation):
~~~java
public class RegisterDto {
  @NotBlank(message = "Họ tên không được để trống")
  @Size(min = 2, max = 100)
  private String hoTen;

  @NotBlank
  @Email(message = "Email không hợp lệ")
  private String email;

  @NotBlank
  @Size(min = 8, message = "Mật khẩu ít nhất 8 ký tự")
  private String password;

  @NotBlank(message = "Vui lòng nhập lại mật khẩu")
  private String confirmPassword;

  @AssertTrue(message = "Mật khẩu và nhập lại mật khẩu không khớp")
  public boolean isPasswordMatch() {
    return password != null && password.equals(confirmPassword);
  }
  // getters/setters
}

@RestController
@RequestMapping("/api")
public class RegisterController {
  @PostMapping("/register")
  public ResponseEntity<?> dangKy(@Valid @RequestBody RegisterDto dto, BindingResult result) {
    if (result.hasErrors()) {
      Map<String, String> loi = result.getFieldErrors().stream().collect(
        Collectors.toMap(fe -> fe.getField(), fe -> fe.getDefaultMessage(), (a, b) -> a));
      return ResponseEntity.badRequest().body(loi);
    }
    return ResponseEntity.status(201).build();
  }
}
~~~

{{@Valid}} tự động chạy Bean Validation trước khi controller chạy. {{BindingResult}} chứa lỗi từng trường. {{@AssertTrue}} cho phép validate cross-field trong DTO.

### Bảng trade-off
| Bước | Client-side | Server-side |
|---|---|---|
| Tốc độ | Ngay lập tức, không gửi mạng | Phải chờ phản hồi server |
| UX | Báo lỗi ngay khi nhập sai | Báo lỗi sau bấm Submit |
| Toàn cầu | Dễ bị bỏ qua (tắt JS, Postman) | Không thể bỏ qua, quyết định cuối |
| Ví dụ | Email đúng định dạng, số dt 10 chữ số | Email đã tồn tại, đủ tiền, quyền truy cập |

### Lỗi hay gặp
- Chỉ validation client: attacker gọi API trực tiếp bằng Postman, dữ liệu rác vào CSDL.
- Quên {{@Valid}} ở controller: Bean Validation không chạy, dữ liệu không kiểm tra.
- Trả lời chung chung "Có lỗi xảy ra": người dùng không biết sửa trường nào.
- Kiểm tra phức tạp (email đã tồn tại) ở client: dữ liệu client cũ.
- Map lỗi server theo index mảng thay vì {{fieldName}}: hiển thị sai ô khi form đã thay đổi.
- Xoá form khi lỗi server: người dùng mất toàn bộ dữ liệu đã nhập.
- Không dùng {{seq}} + AbortController: response cũ ghi đè dữ liệu mới, hiển thị lỗi sai ô.

### Ví dụ đời thực
Form tạo đơn hàng 25 trường, 500 đơn/ngày. Chỉ validation client, 3% đơn bị thiếu số điện thoại do công cụ tự động gọi API. Sau thêm {{@Valid}} server và trả lời từng trường, tỉ lệ đơn thiếu thông tin giảm xuống dưới 0.2%, team giảm 10 giờ làm thủ tục mỗi tháng. Thêm {{seq}} + AbortController: người dùng sửa email giữa lúc gửi, response cũ bị bỏ qua, không còn hiện lỗi "Email đã tồn tại" cho email mới.

### Trả lời mẫu khi phỏng vấn
Validation 2 phía nghĩa là kiểm tra ở client và ở server, nhưng client chỉ là UX. Client kiểm tra bắt buộc, định dạng email, độ dài mật khẩu, và validate chéo mật khẩu với nhập lại; tôi chạy khi blur hoặc submit, hiển thị lỗi dưới ô và ẩn nút gửi khi chưa hợp lệ. Với trùng email, tôi debounce 400ms và hủy request cũ bằng AbortController để response cũ không ghi đè lỗi mới. Server Spring Boot 3.x dùng Jakarta Bean Validation: @Valid trên tham số DTO, các ràng buộc @NotBlank, @Email, @Size, @Pattern và @AssertTrue cho rule chéo; nếu sai, controller trả 400 với map field->message. Client map theo tên property camelCase, hiển thị dưới ô tương ứng, focus ô đầu tiên và không xoá form. Chống race condition, mỗi submit tăng seq và gửi idempotency key; seq để bỏ qua response cũ, idempotency key để server không tạo trùng khi client retry. Nếu response về mà seq không khớp, tôi bỏ qua; nếu 400 thì merge lỗi vào state. Với 500 đơn/ngày, thêm @Valid server giảm đơn thiếu thông tin từ 3% xuống dưới 0.2%.

> Senior tip: Validation client chỉ cho trải nghiệm người dùng, không bao giờ tin cậy. Luôn validation server trước khi ghi CSDL. Form lớn chia thành nhiều bước (multi-step form) và lưu tạm dữ liệu không nhạy cảm vào sessionStorage để không mất dữ liệu khi tải lại trang. Email, mật khẩu, CMND không được lưu nháp vào localStorage/sessionStorage.
`,
  tags: ['form', 'validation', 'spring-boot', 'axios', 'bean-validation', 'race-condition'],
  follow: ['Jakarta Bean Validation', 'BindingResult', 'hiển thị lỗi từng trường', 'cross-field validation', 'AbortController']
},
{
  id: 'frontend-050',
  topic: 'frontend',
  level: 'senior',
  q: 'Khi ứng dụng Vue lớn có nhiều Pinia store (giỏ hàng, thanh toán, đơn hàng), bạn đồng bộ state giữa các store như thế nào? Optimistic update và rollback khi server lỗi hoạt động ra sao?',
  a: `**Tóm tắt:** Các Pinia store là singleton nên store A có thể gọi store B bằng useOtherStore() trong action. Optimistic update cập nhật UI ngay trước khi server phản hồi; nếu server lỗi, rollback về snapshot state trước đó để UI không hiển thị dữ liệu sai.

### Cơ chế đồng bộ cross-store, từng bước
1. Cart store giữ danh sách sản phẩm (lines), checkout store đọc tổng tiền từ cart qua getter, không nhân bản state riêng.
2. Khi người dùng thêm vào giỏ, cart store gọi thêm vào lines ngay (optimistic), đồng thời gửi API /cart/lines.
3. Nếu server thành công (201), giữ state mới. Nếu server lỗi (500), rollback lines về snapshot đã lưu trước khi thay đổi.
4. Checkout store luôn thấy tổng mới nhất vì đọc getter total của cart, không cần event hay pub/sub.
5. Tránh gọi store khác ở top-level module (circular import), chỉ gọi trong action khi đã có active pinia.

### Ví dụ code: optimistic add vào giỏ (Vue/Pinia)
~~~text
export const useCartStore = defineStore('cart', () => {
  const lines = ref([]);
  const pending = ref(null); // snapshot trước khi optimistic

  async function addOptimistic(sku, qty) {
    pending.value = lines.value.map(l => ({ ...l })); // snapshot
    const line = lines.value.find(l => l.sku === sku);
    if (line) line.qty += qty;
    else lines.value.push({ sku, qty, price: 0 });
    try {
      await api.post('/cart/lines', { sku, qty });
    } catch (e) {
      lines.value = pending.value; // rollback khi server lỗi
      throw e;
    } finally {
      pending.value = null;
    }
  }
  return { lines, addOptimistic };
});
~~~

### Ví dụ code: server Spring Boot xử lý thêm vào giỏ
~~~java
@PostMapping("/cart/lines")
ResponseEntity<Void> addLine(@RequestBody CartLineReq req, Principal p) {
  if (!productService.exists(req.sku())) {
    return ResponseEntity.status(HttpStatus.NOT_FOUND).build(); // SKU không tồn tại
  }
  cartService.addLine(p.getName(), req.sku(), req.qty());
  return ResponseEntity.status(HttpStatus.CREATED).build();
}
~~~

### Bảng trade-off
| Cách | Ưu điểm | Nhược điểm | Khi dùng |
|---|---|---|---|
| Optimistic update | UX mượt, phản hồi ngay | Cần rollback, phức tạp | Thao tác ít lỗi (thêm vào giỏ, like bài viết) |
| Pessimistic (chờ server) | Dữ liệu luôn chính xác | UX chậm, hiển spinner | Thao tác quan trọng (thanh toán, chuyển tiền) |
| Cross-store getter | Luôn đồng bộ, không nhân bản | Store dễ bị phụ thuộc chặt chẽ nếu lạm dụng | State chia sẻ giữa nhiều store |

### Lỗi hay gặp (production)
- Circular import: store A import store B ở top-level, store B import store A, module không khởi tạo được.
- Không rollback khi server lỗi: UI hiển thị dữ liệu giả, người dùng bấm thanh toán thấy giỏ sai.
- Dùng optimistic cho giao dịch tiền tệ: nếu server từ chối, người dùng bị lừa rằng đã chuyển tiền thành công.
- Gọi useStore() ở module scope ngoài setup: chưa có active pinia, ném lỗi.
- Quên snapshot state: rollback không có dữ liệu để quay về.

### Ví dụ đời thực
Hệ thống thương mại điện tử, 10.000 đơn/ngày. Khi bấm "Thêm vào giỏ", cart store cập nhật badge số lượng ngay (optimistic). Server trả 500 do hết hàng, cart rollback về số cũ và hiển thị toast "Hết hàng". Trước đây không rollback, badge hiển thị sai, khách hàng bấm thanh toán thấy giỏ trống, phàn nàn 50 lượt mỗi tháng. Sau rollback, phàn nàn giảm xuống 0.

### Trả lời mẫu khi phỏng vấn
Tôi quản lý cross-store state bằng cách gọi useOtherStore() bên trong action, không import ở top-level để tránh vòng tròn module. Khi cần optimistic update, tôi lưu snapshot state trước khi thay đổi, gửi API, và rollback nếu server trả lỗi. Checkout store đọc tổng tiền từ cart store qua getter, không nhân bản state riêng tránh dữ liệu lệch. Tôi chỉ dùng optimistic cho thao tác ít lỗi (thêm vào giỏ, like bài viết), cho thao tác quan trọng (thanh toán, chuyển tiền) thì chờ server phản hồi mới cập nhật UI. Lỗi hay gặp là circular import khi hai store import lẫn nhau ở module scope, và quên rollback khiến UI hiển thị dữ liệu sai so với server. Với hệ thống 10.000 đơn/ngày, thêm vào giỏ optimistic làm UX mượt, nhưng tôi vẫn rollback khi server báo hết hàng để không lừa khách hàng. Tôi cũng luôn có action $reset() cho mỗi store để logout sạch sẽ, không để state người dùng cũ rò sang phiên sau.

> Senior tip: Optimistic update không thay thế validation server. Nếu server từ chối, phải rollback hoàn toàn và thông báo người dùng. Đối với giao dịch tiền tệ, đừng dùng optimistic vì chi phí sai lệch quá cao.
`,
  tags: ['vue3', 'pinia', 'cross-store', 'optimistic-update', 'rollback'],
  follow: ['storeToRefs giữ reactive khi destructure', 'circular import giữa hai store tránh như thế nào', 'optimistic update khi nào không nên dùng']
},
{
  id: 'frontend-051',
  topic: 'frontend',
  level: 'senior',
  q: 'Bảng 10.000 dòng dùng virtual scroll cần hỗ trợ điều hướng bàn phím, screen reader và focus management. Bạn triển khai accessibility (ARIA) như thế nào để người khuyết tật vẫn thao tác được?',
  a: `**Tóm tắt:** Virtual scroll chỉ render dòng trong viewport, nhưng nếu thiếu ARIA và keyboard navigation, screen reader không đọc được dữ liệu ẩn, bàn phím không cuộn được, focus bị mất khi cuộn. Giải pháp: dùng role="grid", aria-rowindex, aria-rowcount, quản lý focus bằng tabIndex=-1, và announce loading qua aria-live.

### Cơ chế accessibility virtual scroll, từng bước
1. Container có role="grid" hoặc role="treegrid", aria-rowcount="10000" báo tổng số dòng.
2. Mỗi dòng (role="row") có aria-rowindex="i" (theo chỉ số thực 1-based), cells có role="gridcell".
3. Khi cuộn, cập nhật aria-rowindex cho dòng hiển thị, thêm tabIndex=0 cho dòng đang focus, các dòng khác tabIndex=-1.
4. Bắt phím ArrowDown/ArrowUp: di chuyển focus đến dòng trước/sau, nếu ra khỏi viewport thì cuộn container (scrollIntoView).
5. Home/End: nhảy về dòng đầu/cuối, cập nhật scrollTop tương ứng.
6. aria-live="polite" region cho thông báo "Đang tải thêm..." khi fetch dữ liệu mới.

### Ví dụ code: virtual scroll có ARIA + keyboard
~~~text
<template>
  <div class="vs-container" role="grid" :aria-rowcount="totalRows" @keydown="onKeyDown" ref="gridRef">
    <div class="vs-content" :style="{ height: totalHeight + 'px' }">
      <div class="vs-buffer" :style="{ height: bufferTop + 'px' }" />
      <div v-for="(row, i) in visibleRows"
           :key="row.id"
           role="row"
           :aria-rowindex="row.realIndex"
           :tabindex="focusedId === row.id ? 0 : -1"
           @focus="focusedId = row.id"
           @click="selectRow(row.id)">
        <div role="gridcell">{{ row.code }}</div>
        <div role="gridcell">{{ row.name }}</div>
        <div role="gridcell">{{ row.price }}</div>
      </div>
      <div class="vs-buffer" :style="{ height: bufferBottom + 'px' }" />
    </div>
  </div>
  <div aria-live="polite" class="sr-only">{{ liveMsg }}</div>
</template>

<script>
export default {
  setup() {
    const focusedId = ref(null);
    const liveMsg = ref('');
    function onKeyDown(e) {
      if (e.key === 'ArrowDown') moveFocus(1);
      else if (e.key === 'ArrowUp') moveFocus(-1);
      else if (e.key === 'Home') moveFocus(-Infinity);
      else if (e.key === 'End') moveFocus(Infinity);
    }
    function moveFocus(dir) { /* tìm dòng kế tiếp, focus, scrollIntoViewIfNeeded */ }
    return { focusedId, liveMsg, onKeyDown };
  }
};
</script>
~~~

### Ví dụ code: server Spring Boot phục vụ paginated data cho virtual scroll
~~~java
@GetMapping("/orders")
public Page<OrderDto> list(
    @RequestParam int page,
    @RequestParam int size,
    @RequestParam(required = false) String q) {
  Sort sort = Sort.by(Sort.Direction.DESC, "createdAt");
  Pageable p = PageRequest.of(page, size, sort);
  return orderRepository.search(q, p); // content, totalElements, totalPages
}
~~~

### Bảng trade-off
| Tính năng | Có ARIA/keyboard | Không có |
|---|---|---|
| Screen reader | Đọc được hàng, vị trí, tổng | Chỉ đọc viewport hiện tại |
| Keyboard | Arrow/Home/End cuộn & focus | Chỉ dùng chuột |
| Focus management | Giữ focus khi cuộn | Mất focus, người dùng bị lạc hướng |

### Lỗi hay gặp (production)
- Quên aria-rowcount: screen reader không biết tổng số dòng.
- aria-rowindex sai (dùng chỉ số viewport thay vì chỉ số thực): screen reader báo dòng 1, 2, 3 cho mọi trang.
- Không cập nhật tabIndex khi cuộn: dòng focus mất khỏi DOM, bàn phím kẹt.
- Không bắt Home/End: người dùng không nhảy được đầu/cuối nhanh.
- Thiếu aria-live cho loading: screen reader im lặng khi fetch, người dùng không biết đang tải.
- focus() mà không scrollIntoView: focus ra khỏi viewport, người dùng không thấy dòng đang chọn.

### Ví dụ đời thực
Bảng báo cáo 10.000 giao dịch ngân hàng. QA test accessibility (axe + NVDA) phát hiện: screen reader chỉ đọc 20 dòng viewport, không biết còn 9.980 dòng nữa; ArrowDown không hoạt động. Sau thêm role="grid", aria-rowcount, aria-rowindex, keyboard handler, và aria-live cho loading: NVDA đọc "Hàng 1 của 10.000", ArrowDown cuộn mượt, Home/End nhảy ngay. Thời gian test accessibility giảm từ 2 giờ xuống 15 phút.

### Trả lời mẫu khi phỏng vấn
Tôi làm virtual scroll accessible bằng cách gán role="grid" cho container, aria-rowcount tổng số dòng, mỗi dòng role="row" có aria-rowindex là chỉ số thực 1-based. Quản lý focus: chỉ dòng đang focus có tabIndex=0, các dòng khác tabIndex=-1. ArrowDown/ArrowUp di chuyển focus, nếu ra khỏi viewport thì scrollIntoView. Home/End nhảy đầu/cuối. aria-live="polite" thông báo loading. Server Spring Boot trả Page<OrderDto> cho pagination, client map vào viewport. Lỗi hay gặp: aria-rowindex sai (dùng viewport index), quên cập nhật tabIndex khi cuộn, thiếu aria-live cho loading. Với 10.000 dòng giao dịch, NVDA đọc đúng vị trí, bàn phím cuộn mượt, test axe đạt 0 vi phạm. Ngoài ra tôi kiểm tra hành vi bàn phím và luồng đọc với screen reader thật (NVDA trên Windows, VoiceOver trên macOS), vì axe-core chỉ phát hiện thiếu ARIA mà không bắt được cách bàn phím điều hướng hay thông báo khi dữ liệu thay đổi. Khi nạp thêm dữ liệu, tôi cập nhật aria-live để người dùng biết bảng đã mở rộng và giữ nguyên vị trí focus thay vì reset về đầu bảng.

> Senior tip: Virtual scroll không chỉ là hiệu năng; nếu thiếu ARIA, ứng dụng vi phạm quy định accessibility (WCAG 2.1 AA). Luôn test bằng NVDA/JAWS và axe-core trong CI, không chỉ test bằng mắt.
`,
  tags: ['vue3', 'virtual-scroll', 'accessibility', 'aria', 'keyboard-navigation'],
  follow: ['aria-rowindex khác row index viewport thế nào', 'scrollIntoViewIfNeeded hoạt động ra sao', 'virtual scroll kết hợp server pagination']
},
{
  id: 'frontend-052',
  topic: 'frontend',
  level: 'lead',
  q: 'Form đăng ký bảo hiểm 3 bước (thông tin cá nhân, nội dung bảo hiểm, thanh toán) có validate cross-step (ngày sinh quyết định phí, tổng phí quyết định phương thức thanh toán). Server Bean Validation trả lỗi nghiệp vụ theo từng field. Bạn thiết kế validate thế nào?',
  a: `**Tóm tắt:** Form multi-step cần validate ở 3 tầng: client-step (bắt buộc, định dạng), cross-step (ngày sinh -> phí, phí -> phương thức thanh toán), server (Bean Validation @Valid + business rule trong service). Dùng Pinia store tập trung state, computed cho cross-step validation, server trả ProblemDetail RFC 9457 map field->message. Accessibility: aria-invalid, aria-describedby, error summary trên mỗi step.

### Cơ chế validate cross-step, từng bước
1. State tập trung Pinia: formData (3 step), currentStep, errors object key = step.field.
2. Step component chỉ render, bind v-model vào formData, emit blur để trigger validate.
3. Computed validateStep(step): kiểm tra trường trong step, cộng cross-step rule phụ thuộc step trước (ví dụ step2 fee phụ thuộc step1 birthDate).
4. Nút "Tiếp" chỉ enable khi validateStep(currentStep) === true.
5. Trước submit cuối, chạy validateAll() (3 step). Nếu có cross-step rule fail, focus step đó.
6. Server: DTO có @Valid, @AssertTrue cho cross-field, service throw BusinessException -> @ExceptionHandler map thành ProblemDetail { field: message }.

### Ví dụ code: Pinia store multi-step validation
~~~text
export const useInsuranceStore = defineStore('insurance', () => {
  const formData = ref({ step1: { birthDate: '', fullName: '' }, step2: { coverage: '', fee: 0 }, step3: { paymentMethod: '' } });
  const currentStep = ref(1);
  const errors = ref({});

  const validateStep1 = computed(() => {
    const e = {};
    if (!formData.value.step1.fullName?.trim()) e.fullName = 'Bắt buộc';
    if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(formData.value.step1.birthDate)) e.birthDate = 'Sai định dạng YYYY-MM-DD';
    return e;
  });

  const validateStep2 = computed(() => {
    const e = { ...validateStep1.value }; // cross-step: birthDate -> fee
    const age = calcAge(formData.value.step1.birthDate);
    const fee = calcFee(age, formData.value.step2.coverage);
    formData.value.step2.fee = fee;
    if (!formData.value.step2.coverage) e.coverage = 'Chọn gói';
    return e;
  });

  const isStepValid = (step) => Object.keys(step === 1 ? validateStep1.value : validateStep2.value).length === 0;

  return { formData, currentStep, errors, validateStep1, validateStep2, isStepValid };
});
~~~

### Ví dụ code: server Spring Boot ProblemDetail
~~~java
@RestController
@RequestMapping("/api/insurance")
public class InsuranceController {
  @PostMapping("/register")
  public ResponseEntity<?> register(@Valid @RequestBody RegisterDto dto) {
    return ResponseEntity.status(201).body(service.register(dto));
  }
}

@ControllerAdvice
public class GlobalHandler {
  @ExceptionHandler(BusinessException.class)
  public ProblemDetail biz(BusinessException ex) {
    ProblemDetail pd = ProblemDetail.forStatus(HttpStatus.UNPROCESSABLE_ENTITY);
    pd.setTitle("Vi phạm quy tắc nghiệp vụ");
    pd.setProperty("errors", ex.getFieldErrors()); // Map<String, String>
    return pd;
  }
}
~~~

### Bảng trade-off
| Validate layer | Phạm vi | UX | Bảo mật |
|---|---|---|---|
| Client step | Trường trong step | Phản hồi ngay | Không tin cậy |
| Cross-step computed | Phụ thuộc step trước | Hiện lỗi step trước | Không tin cậy |
| Server Bean Validation | Toàn bộ + business rule | Sau submit | Quyết định cuối |

### Lỗi hay gặp (production)
- Cross-step rule chỉ chạy ở step sau: người dùng quay lại sửa step trước, step sau vẫn hiển valid nhưng thực ra invalid.
- Không focus step lỗi khi submit: người dùng không biết sửa ở đâu.
- Server trả 400 chung chung không map field: client không biết hiển lỗi ô nào.
- Thiếu aria-invalid/aria-describedby: screen reader không báo lỗi.
- Error summary ở đầu form nhưng không scroll tới: người dùng mobile không thấy.

### Ví dụ đời thực
Form bảo hiểm 3 bước, 50 trường. Cross-step: tuổi (từ birthDate step1) tính phí step2, phí > 50tr bắt buộc chuyển khoản step3. Trước đây validate chỉ step hiện tại: user sửa birthDate, fee step2 không cập nhật, submit bị từ chối server. Sau computed cross-step + error summary + aria-invalid: user sửa birthDate, step2 fee tự cập nhật, nếu fee > 50tr step3 tự chọn chuyển khoản. Tỷ lệ submit fail giảm từ 12% xuống 1.5%, ticket hỗ trợ giảm 80%.

### Trả lời mẫu khi phỏng vấn
Tôi thiết kế form multi-step với state tập trung Pinia, mỗi step là component con bind v-model vào formData. Validate chia 3 tầng: step computed (bắt buộc, định dạng), cross-step computed (tuổi -> phí, phí -> phương thức thanh toán), server Bean Validation @Valid + @AssertTrue + business rule. Nút "Tiếp" chỉ bật khi step hiện tại valid. Submit cuối chạy validateAll(), nếu cross-step fail thì focus step đó. Server trả ProblemDetail RFC 9457 map field->message, client set aria-invalid, aria-describedby, hiển error summary. Accessibility: error summary có role="alert", focus step lỗi, screen reader đọc ngay. Lỗi hay gặp: cross-step không chạy khi sửa step trước, thiếu ARIA, server trả lỗi chung chung. Với form 50 trường 3 bước, cross-step computed + ARIA làm submit fail giảm từ 12% xuống 1.5%. Tôi cũng nhấn mạnh server luôn là nguồn sự thật cuối: nếu client validate sai hoặc bị bypass, business rule trên server vẫn chặn, và lỗi nghiệp vụ được map về field để client hiển thị đúng ô.

> Senior tip: Cross-step validation phải reactive (computed), không phải watch thủ công, để sửa step trước tự động cập nhật step sau. Server business rule trả ProblemDetail map field->message, không hard-code chuỗi ở client. Accessibility không phải thêm sau, phải thiết kế ngay từ đầu: aria-invalid, aria-describedby, error summary role="alert".
`,
  tags: ['form', 'multi-step', 'validation', 'cross-step', 'bean-validation', 'accessibility', 'problem-detail'],
  follow: ['@AssertTrue validate cross-field như thế nào', 'ProblemDetail RFC 9457 map field->message', 'aria-invalid aria-describedby dùng cho form lỗi']
},
{
  id: 'frontend-053',
  topic: 'frontend',
  level: 'senior',
  q: 'Trang tìm kiếm đơn hàng lớn có nhiều bộ lọc (trang, kích thước trang, ngày, trạng thái). Bạn quản lý bộ lọc ở đâu: trong Pinia state, trên URL query params, hay cả hai? Tại sao F5 và share link phải giữ nguyên bộ lọc?',
  a: `**Tóm tắt:** Bộ lọc của trang tìm kiếm là một loại state. Pinia state chỉ tồn tại trong phiên trình duyệt (biến mất khi F5 hoặc đóng tab), còn URL query params (đoạn sau dấu ? trong URL, ví dụ /don-hang?trang=2&kichThuoc=20&trangThai=CHO_XU_LY) tồn tại lâu hơn: F5 giữ nguyên, sao chép link gửi cho đồng nghiệp mở được cùng trang, nút Quay lại của trình duyệt hoạt động đúng. Với trang tìm kiếm lớn, nên giữ cả hai: Pinia state dùng để component đọc và hiển thị nhanh, URL query params dùng làm nguồn sự thật duy nhất (source of truth) để chia sẻ và khôi phục sau F5.

### Bộ lọc là state, và URL là nơi lưu state dài hạn
Query params là cặp khóa-giá trị gắn sau dấu ? trong URL, ngăn cách bằng &, ví dụ ?trang=2&kichThuoc=20. Nó là một phần của địa chỉ trang, nên:
- Nếu sao chép link và gửi cho đồng nghiệp, họ mở trình duyệt và thấy ngay cùng danh sách đã lọc.
- Nếu bấm F5, trình duyệt gửi lại cùng URL, code đọc URL và khôi phục bộ lọc, người dùng không phải chọn lại từ đầu.
- Nút Quay lại (back) của trình duyệt đi theo lịch sử URL, nên bộ lọc trước đó vẫn còn.

Pinia state khác URL ở chỗ chỉ sống trong bộ nhớ trình duyệt tab hiện tại. Đóng tab hoặc F5 (nếu không đọc URL) thì Pinia mất hết. Do đó Pinia dùng cho việc đọc/ghi nhanh trong component, URL dùng cho việc chia sẻ và khôi phục.

### Hai chiều đồng bộ Pinia với URL, từng bước
1. Khi trang khởi tạo (component mount): đọc query params từ URL, ghi vào Pinia state, rồi gọi API tải dữ liệu theo bộ lọc đó. Đây là chiều URL -> Pinia.
2. Khi người dùng thay đổi bộ lọc trên giao diện (chọn trạng thái, đổi số dòng mỗi trang): cập nhật Pinia state ngay, đồng thời ghi giá trị mới lên URL bằng history.replaceState (ghi đè entry hiện tại, không tải lại trang và không thêm mục mới vào lịch sử). Đây là chiều Pinia -> URL.
3. Khi người dùng bấm nút Quay lại hoặc Trang tiếp của trình duyệt: URL thay đổi, code lắng nghe sự kiện popstate, đọc query params mới, ghi vào Pinia, gọi API lại. Đây là chiều URL -> Pinia lần nữa.

Tránh vòng lặp vô hạn: chỉ ghi URL khi giá trị thực sự thay đổi, và chỉ đọc URL vào Pinia khi sự kiện popstate hoặc mount, không đọc liên tục mỗi khi Pinia đổi.

### Ví dụ code (Vue 3 + Pinia + Vue Router)
~~~text
// stores/orderFilter.js
import { defineStore } from 'pinia';
import { ref } from 'vue';
import { useRouter } from 'vue-router';

export const useOrderFilterStore = defineStore('orderFilter', () => {
  const router = useRouter();
  const trang = ref(1);
  const kichThuoc = ref(20);
  const trangThai = ref('');

  // Chiều URL -> Pinia: đọc bộ lọc từ URL khi khởi tạo trang
  function init() {
    const query = router.currentRoute.value.query;
    trang.value = Number(query.trang) || 1;
    kichThuoc.value = Number(query.kichThuoc) || 20;
    trangThai.value = query.trangThai || '';
  }

  // Chiều Pinia -> URL: ghi bộ lọc lên URL, không tải lại trang
  function setTrang(moi) {
    trang.value = moi;
    router.replace({
      query: { ...router.currentRoute.value.query, trang: String(moi) }
    });
  }

  function setTrangThai(moi) {
    trangThai.value = moi;
    trang.value = 1; // về trang đầu khi đổi bộ lọc
    router.replace({
      query: { ...router.currentRoute.value.query, trangThai: moi, trang: '1' }
    });
  }

  return { trang, kichThuoc, trangThai, init, setTrang, setTrangThai };
});
~~~

Trong component, gọi store.init() trong onMounted, và gọi store.setTrangThai(...) khi người dùng chọn trạng thái mới. history.replaceState thay cho history.pushState để mỗi lần đổi bộ lọc không thêm một mục mới vào lịch trình trình duyệt; nếu không, người dùng phải bấm Quay lại nhiều lần mới thoát khỏi trang.

### Khi nào dùng URL, khi nào dùng Pinia
| Tình huống | Nên dùng | Lý do |
|---|---|---|
| Bộ lọc tìm kiếm, phân trang, sắp xếp | URL query params | F5 giữ bộ lọc, share link được, nút back dùng |
| UI state tạm (modal đang mở, đang nhập nháp) | Pinia hoặc ref cục bộ | Không cần chia sẻ, không cần lưu URL |
| Cần cả hai (bộ lọc tối ưu UX và chia sẻ) | Pinia đọc hiển thị, URL lưu nguyên thông tin | Tất cả lợi ích hai bên |

### Lỗi hay gặp
- Cập nhật URL xong component đọc lại URL, ghi lại Pinia, Pinia xong ghi lại URL: vòng lặp vô hạn. Cần kiểm tra giá trị cũ và giá trị mới để chỉ ghi khi thực sự thay đổi.
- Dùng history.pushState thay vì replaceState cho từng lần đổi bộ lọc: mỗi lần nhập là một mục lịch sử, nút Quay lại bị mét nhiều lần. Dùng replaceState.
- Quên encodeURIComponent khi xây dựng query params thủ công: ký tự khoảng trắng, dấu & và dấu = trong giá trị sẽ hỏng URL.
- Chỉ lưu bộ lọc ở Pinia: F5 mất bộ lọc, share link không được, nút back không hoạt động, khách hàng phàn nàn.

### Ví dụ đời thực
Hệ thống đơn hàng có 200.000 đơn, nhân viên kho hàng lọc theo trạng thái CHO_GIAO và trang 5, cửa sổ hiển thị 20 đơn/trang. Ban đầu bộ lọc chỉ lưu ở Pinia. Nhân viên sửa lỗi nhập liệu, bấm F5 để tải lại trang, bộ lọc bị mất, phải chọn lại trạng thái và đánh về trang 5. Khoảng 15 lần mỗi ngày. Sau khi bỏ bộ lọc lên URL (don-hang?trang=5&kichThuoc=20&trangThai=CHO_GIAO), F5 vẫn giữ bộ lọc, nhân viên sao chép liên link thành phần giao cấp để trưởng phòng xem cùng một danh sách, tổng thời gian chọn bộ lọc giảm xuống dưới 10 giây mỗi lần.

### Trả lời mẫu khi phỏng vấn
Bộ lọc của trang tìm kiếm lớn là một loại state, và ta nên quản lý nó theo hai chiều: Pinia state để component đọc hiển thị nhanh, URL query params để lưu nguyên thông tin, chia sẻ và khôi phục sau F5. Khi trang khởi tạo, ta đọc query params từ URL vào Pinia (chiều URL đến Pinia). Khi người dùng thay đổi bộ lọc, ta cập nhật Pinia và ghi lên URL bằng history.replaceState, không tải lại trang (chiều Pinia đến URL). Nút Quay lại của trình duyệt kích sự kiện popstate, ta đọc URL mới và tải dữ liệu lại. Để tránh vòng lặp vô hạn, chỉ ghi URL khi giá trị thực sự thay đổi. history.pushState thêm mục lịch sử mới mỗi lần, nên cho bộ lọc ta dùng replaceState để nút Quay lại không bị mét. Ví dụ trong hệ thống đơn hàng, bỏ bộ lọc lên URL giảm thời gian chọn bộ lọc xuống dưới 10 giây mỗi lần và cho phép share link xem cùng danh sách.

> Senior tip: Query params lành lạnh, có thể đọc được bởi các công cụ khác (logs, proxy, user share link), nên không lưu thông tin nhạy cảm (mã số thẻ, CMND, token) vào URL. Lưu chỉ mã số đơn hàng hoặc mã trạng thái với giá trị ít nhất.
`,
  tags: ['vue3', 'pinia', 'url', 'query-params', 'state-management', 'router'],
  follow: ['history.pushState và replaceState khác nhau thế nào', 'URL query params là gì', 'bộ lọc lưu Pinia còn URL']
},
{
  id: 'frontend-054',
  topic: 'frontend',
  level: 'senior',
  q: 'Bảng hiển thị 10.000 dòng trở lên và dữ liệu vẫn tiếp tục tăng (ví dụ log hệ thống, lịch sử giao dịch). Bạn kết hợp virtual scroll với tải thêm trang khi cuộn gần cuối như thế nào, để người dùng cuộn liên tục mà không cần biết tổng số trang trước?',
  a: `**Tóm tắt:** Virtual scroll chỉ render các dòng đang nằm trong khung nhìn (viewport), giúp bảng hàng nghìn dòng vẫn mượt. Nhược điểm của virtual scroll thuần là cần biết tổng số dòng để tính chiều cao của khung ảo. Khi dữ liệu vẫn tiếp tục tăng và ta chưa biết tổng số, ta kết hợp với infinite scroll: khi người dùng cuộn gần cuối màn hình, gọi API lấy trang tiếp theo, gộp vào danh sách hiện tại, chiều cao khung ảo tự tăng, người dùng cuộn liên tục không thấy ngắt và không cần biết tổng số trang trước.

### Virtual scroll là gì, và tại sao cần thêm tải thêm trang
Virtual scroll dùng một khung ngoài có chiều cao cố định (ví dụ 500px), và một phần nội dung trong đó cao bằng tổng chiều cao tất cả các dòng. Khi cuộn, chỉ render đoạn dòng đang nhìn thấy plus hai dòng đệm trên và dưới, DOM luôn ít (hàng nghìn dòng còn chục dòng). Nhưng để tính tổng chiều cao của khung ảo, cần biết tổng số dòng.

Infinite scroll giải quyết nhược điểm này: không cần biết tổng số trước. Khi cuộn đến mức giới hạn (ví dụ còn 300px đến cuối), gọi API lấy trang tiếp theo, thêm vào danh sách hiện tại. Tổng chiều cao khung tăng dần, cuộn tiếp tục được.

### Kết hợp hai cái, từng bước
1. Khởi tạo: gọi API trang 1, nhận 50 dòng, hiển thị bằng virtual scroll.
2. Người dùng cuộn: khi scrollTop đạt ngưỡng (còn 300px đến cuối khung), bắt sự kiện cuộn.
3. Gọi API trang tiếp theo: nếu đang tải (loading) hoặc đã hết dữ liệu (hasMore = false) thì bỏ qua, tránh gọi trùng.
4. Gộp dữ liệu: mảng cũ nhận thêm mảng mới (concat), không thay thế toàn bộ mảng. Tổng chiều cao của khung ảo tăng theo số dòng mới.
5. Giữ vị trí cuộn: sau khi thêm dòng, không reset scrollTop. Màn hình không nhảy lên trên, người dùng tiếp tục cuộn ở vị trí cũ.
6. Khi dừng: API trả ít hơn kích thước trang, hoặc có trường hasMore = false, hiện Thông báo Hết dữ liệu.

### Ví dụ code
~~~text
import { ref } from 'vue';

export function useInfiniteVirtualScroll(fetchPage, pageSize = 50) {
  const rows = ref([]);           // tất cả dòng đã tải
  const page = ref(1);            // trang hiện tại của API
  const hasMore = ref(true);
  const loading = ref(false);
  let nearBottomFired = false;    // tránh gọi trùng khi cuộn nhanh

  async function loadMore() {
    if (loading.value || !hasMore.value) return;
    loading.value = true;
    try {
      const res = await fetchPage({ page: page.value, size: pageSize });
      const moi = res.data.rows;
      rows.value = rows.value.concat(moi); // gộp vào cuối, không thay thế
      page.value = page.value + 1;
      hasMore.value = moi.length === pageSize;
    } finally {
      loading.value = false;
    }
  }

  function onScroll(event) {
    const el = event.target;
    const conLai = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (conLai < 300 && !nearBottomFired) {
      nearBottomFired = true;
      loadMore().finally(() => { nearBottomFired = false; });
    }
  }

  return { rows, loading, hasMore, onScroll };
}
~~~

Trong template, gắn onScroll sự kiện cuộn vào khung ngoài, và dùng v-for qua rows với :key là id của từng dòng (không dùng chỉ số, xem câu frontend-031).

### Virtual scroll thuần vs kết hợp tải thêm trang
| Tính năng | Dùng khi | Không dùng khi |
|---|---|---|
| Virtual scroll thuần | Đã biết tổng số dòng, dữ liệu ít biến đổi | Chưa biết tổng số, dữ liệu tiếp tục tăng |
| Kết hợp virtual scroll + tải thêm trang | Log, lịch sử giao dịch mới tiếp tục thêm | Cần nhảy tới trang cụ thể, cần tổng số trang |
| Phân trang server | Cần sắp xếp, lọc, truy vấn CSDL, tổng ít hơn | Muốn cuộn liên tục không chia trang |

### Lỗi hay gặp
- Cuộn nhanh gọi nhiều API cùng lúc: bị trùng dữ liệu, cần có cờ đang tải và biến lập đầu (nearBottomFired) để gọi một lần duy nhất.
- Không giữ scrollTop sau khi thêm dòng: màn hình nhảy lên trên, người dùng bị bỏ lỡ luồng.
- Tổng chiều cao khung sai sau khi thêm dữ liệu: cuộn bị giật, vị trí không khớp nội dung.
- Không giới hạn tổng số dòng trong bộ nhớ: RAM tăng dần theo thời gian. Nếu không cần dữ liệu cũ, xóa dòng cũ hoặc chỉ giữ N trang gần nhất.
- Thiếu dòng đệm (buffer): cuộn đến cuối màn hình sẽ thay hết dữ liệu cùng lúc, hình ảnh nhấp nháy.

### Ví dụ đời thực
Bảng lịch sử giao dịch ngân hàng 10.000 giao dịch và mỗi ngày thêm 2.000 giao dịch mới. Ban đầu render hết: trình duyệt treo khoảng 3 giây. Dùng virtual scroll chỉ render 20-25 dòng: render dưới 50 miligiay. Người dùng cuộn đến cuối trang 1, hệ thống tự động gọi lấy trang 2, thêm 50 giao dịch vào cuối danh sách, chiều cao khung tăng, cuộn liên tục không cần biết tổng số. Lượt gọi API giảm vì có cờ đang tải, ít nhất những lần gọi trùng khi cuộn nhanh.

### Trả lời mẫu khi phỏng vấn
Virtual scroll chỉ render dòng ở trong khung nhìn được, dùng một khung ngoài có chiều cao bằng tổng chiều cao tất cả dòng và dịch nội dung theo vị trí cuộn, nên bảng 10.000 dòng vẫn mượt. Nhưng virtual scroll thuần cần biết tổng số dòng trước để tính chiều cao khung. Với dữ liệu tiếp tục tăng (log, lịch sử giao dịch), ta kết hợp với infinite scroll: khi cuộn gần cuối màn hình (còn 300px), gọi API lấy trang tiếp, gộp vào danh sách hiện tại bằng concat, chiều cao khung tự tăng, không reset scrollTop nên màn hình không nhay. Có cờ đang tải và biến lập đầu tránh gọi trùng khi cuộn nhanh. API trả ít hơn kích thước trang thì hiện Hết dữ liệu. Với bảng lịch sử 10.000 giao dịch thêm 2.000 mỗi ngày, render giảm từ 3 giây xuống dưới 50 miligiay và cuộn liên tục mượt.

> Senior tip: Nếu cần nhảy tới trang cụ thể (trang 57) hoặc biết tổng số trang, dùng phân trang server thay vì tải thêm trang. Nếu chỉ cần cuộn liên tục, kết hợp virtual scroll + infinite scroll là lựa chọn tốt, nhưng nhớ trong bộ nhớ chỉ giữ số liệu cần thiết để tránh RAM tăng dần.
`,
  tags: ['vue3', 'virtual-scroll', 'infinite-scroll', 'pagination', 'table', 'performance'],
  follow: ['virtual scroll và infinite scroll khác nhau thế nào', 'giữ vị trí cuộn khi thêm dữ liệu', 'giới hạn bộ nhớ cho danh sách dài']
},
{
  id: 'frontend-055',
  topic: 'frontend',
  level: 'lead',
  q: 'Form đặt hàng có trường Phương thức thanh toán (thẻ tín dụng / chuyển khoản). Nếu chọn thẻ tín dụng, các trường số thẻ, ngày hết hạn, CVV trở nên bắt buộc; nếu chọn chuyển khoản, các trường này không cần và lỗi cũ phải bị mất. Bạn validate điều kiện này đồng bộ ở client và ở server (Jakarta Bean Validation) như thế nào?',
  a: `**Tóm tắt:** Validate điều kiện (conditional validation) là quy tắc: trường A bắt buộc chỉ khi trường B có giá trị X, ví dụ số thẻ bắt buộc khi phương thức thanh toán là thẻ tín dụng. Ở client, theo dõi thay đổi của trường điều kiện, bật tắt quy tắc, và xóa lỗi cũ của trường không còn cần. Ở server, dùng Jakarta Bean Validation (@AssertTrue hoặc kiểm tra trong service) và trả HTTP 400 kèm map lỗi theo từng trường, không trả lời chung chung. Client chỉ hỗ trợ trải nghiệm người dùng, server là quyết định cuối cùng.

### Điều kiện validate là gì
Trong form đặt hàng, số thẻ, ngày hết hạn, CVV chỉ cần khi người dùng chọn thẻ tín dụng. Nếu chọn chuyển khoản, ba trường này bỏ trống, không báo lỗi. Nếu chọn thẻ tín dụng nhưng để trống số thẻ, báo lỗi Số thẻ bắt buộc. Điều kiện này phải kiểm tra ở hai bên: client báo lỗi ngay để người dùng sửa, server kiểm tra lại vì client có thể bỏ qua (gọi API trực tiếp bằng Postman).

### Ở client: theo dõi, bật tắt, xóa lỗi cũ
1. Tạo biến form chứa phuongThuc, soThe, ngayHetHan, cvv, và biến lỗi chứa lỗi từng trường.
2. Khi người dùng đổi phuongThuc (chọn thẻ tín dụng hay chuyển khoản), chạy lại validate cho các trường liên quan:
   - Nếu phuongThuc = THE_TIN_DUNG: soThe, ngayHetHan, cvv bắt buộc. Thiếu thì lỗi ở từng trường.
   - Nếu phuongThuc = CHUYEN_KHOAN: xóa lỗi cũ của soThe, ngayHetHan, cvv (vì trường này không còn cần), cho phép trống.
3. Chỉ gửi form khi toàn bộ hợp lệ.

### Ở server: Jakarta Bean Validation
Dùng @AssertTrue trên phương thức kiểm tra điều kiện, hoặc kiểm tra trong @Service và ném BusinessException được @ExceptionHandler chuyển thành ProblemDetail có map field -> message.

~~~text
// Client (Vue 3 Composition API)
export default {
  setup() {
    const form = reactive({ phuongThuc: '', soThe: '', ngayHetHan: '', cvv: '' });
    const errors = ref({});

    function kiemTra() {
      const loi = {};
      if (!form.phuongThuc) loi.phuongThuc = 'Chọn phương thức thanh toán';
      if (form.phuongThuc === 'THE_TIN_DUNG') {
        if (!form.soThe || form.soThe.trim().length < 13) loi.soThe = 'Số thẻ bắt buộc';
        if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(form.ngayHetHan)) loi.ngayHetHan = 'Định dạng MM/YY';
        if (!/^\d{3}$/.test(form.cvv)) loi.cvv = 'CVV phải 3 chữ số';
      } else {
        // Chuyển khoản: xóa lỗi cũ của trường không còn cần
        delete loi.soThe;
        delete loi.ngayHetHan;
        delete loi.cvv;
      }
      errors.value = loi;
      return Object.keys(loi).length === 0;
    }

    // Gọi khi người dùng đổi phương thức
    function doiPhuongThuc(moi) {
      form.phuongThuc = moi;
      kiemTra();
    }

    return { form, errors, kiemTra, doiPhuongThuc };
  }
};
~~~

~~~java
// Server (Spring Boot 3.x, Jakarta Bean Validation)
public class OrderDto {
  @NotBlank(message = "Chọn phương thức thanh toán")
  private String phuongThuc;

  private String soThe;
  private String ngayHetHan;
  private String cvv;

  @AssertTrue(message = "Số thẻ bắt buộc khi chọn thẻ tín dụng")
  public boolean isCardFieldsValid() {
    if (!"THE_TIN_DUNG".equals(phuongThuc)) {
      return true; // chuyển khoản: không cần kiểm tra thẻ
    }
    return soThe != null && soThe.trim().length() >= 13
        && ngayHetHan != null && ngayHetHan.matches("(0[1-9]|1[0-2])/\\d{2}")
        && cvv != null && cvv.matches("\\d{3}");
  }
}

@RestController
@RequestMapping("/api")
public class OrderController {
  @PostMapping("/orders")
  public ResponseEntity<?> datHang(@Valid @RequestBody OrderDto dto, BindingResult result) {
    if (result.hasErrors()) {
      Map<String, String> loi = result.getFieldErrors().stream().collect(
        Collectors.toMap(fe -> fe.getField(), fe -> fe.getDefaultMessage(), (a, b) -> a));
      return ResponseEntity.badRequest().body(loi);
    }
    return ResponseEntity.status(201).build();
  }
}
~~~

### Bảng trade-off
| Tính năng | Client | Server |
|---|---|---|
| Kiểm tra bắt buộc, định dạng | Ngay lập tức, không mạng | Sau bấm gửi, có mạng |
| Điều kiện (thẻ tín dụng => số thẻ bắt buộc) | Bật tắt theo phương thức chọn | @AssertTrue hoặc business rule |
| Quan trọng | UX, người dùng sửa ngay | Quyết định cuối, không bỏ qua được |

### Lỗi hay gặp
- Đổi phương thức thanh toán nhưng không xóa lỗi cũ: người dùng chọn chuyển khoản vẫn coi lỗi Số thẻ bắt buộc, khó hiểu sai tại sao.
- Chỉ validate client: người dùng sửa JSON gửi trực tiếp đến server, bỏ qua quy tắc điều kiện, dữ liệu rác vào CSDL.
- Server trả lời chung chung (Có lỗi xảy ra): client không biết highlight ô nào.
- Map lỗi theo tên trường nhưng client đã đổi tên trường: lỗi hiển thị sai ô, hoặc không hiển.
- Xóa form khi lỗi server: người dùng nhập lại từ đầu.

### Ví dụ đời thực
Form đặt hàng 25 trường, 500 đơn/ngày. Ban đầu chỉ validate client, 3% đơn thiếu số thẻ do công cụ gọi API trực tiếp. Sau thêm @AssertTrue ở server và lỗi theo từng trường, tỷ lệ đơn thiếu thông tin giảm xuống dưới 0.2%. Them xóa lỗi cũ khi đổi phương thức: người dùng chọn chuyển khoản, lỗi số thẻ cũ mất, không báo lỗi sai ô, tổng thời gian xử lý thu công giảm 10 giờ mỗi tháng.

### Trả lời mẫu khi phỏng vấn
Tôi validate điều kiện ở hai bên. Ở client, form chứa phuongThuc, soThe, ngayHetHan, cvv. Khi người dùng đổi phương thức, ta chạy kiểmTra(): nếu chọn THE_TIN_DUNG, số thẻ, ngày hết hạn, CVV bắt buộc, lỗi ở từng trường; nếu chọn CHUYEN_KHOAN, xóa lỗi cũ của ba trường này bằng delete, bỏ trống. Chỉ gửi form khi toàn bộ hợp lệ. Ở server, Dto có @AssertTrue isCardFieldsValid: nếu phương thuc khác THE_TIN_DUNG thì trả true, ngược lại kiểm tra số thẻ, ngày hết hạn (MM/YY), CVV (3 chữ số). Thua sai, controller trả HTTP 400 kèm map field -> message bằng BindingResult. Client map lỗi theo tên trường camelCase, hiển thị dưới ô tương ứng, focus ô đầu tiên, không xóa form. Lỗi hay gặp là đổi phương thức không xóa lỗi cũ, chỉ validate client để bị bỏ qua, và lỗi chung chung không biết ô nào. Với 500 đơn/ngày, @AssertTrue giảm đơn thiếu từ 3% xuống dưới 0.2%.

> Senior tip: Điều kiện validate ở server phải có trong mọi entry point (controller hoặc service), chỉ ở client là không đủ. Nếu có nhiều quy tắc điều kiện phức hợp (thẻ, chuyển khoản, tiền mặt), xem xét tách thành class validator riêng, không đè tất cả vào một @AssertTrue dài, để test và bảo trì dễ dàng.
`,
  tags: ['form', 'validation', 'conditional-validation', 'spring-boot', 'bean-validation', 'asserttrue'],
  follow: ['@AssertTrue kiểm tra điều kiện thế nào', 'xóa lỗi cũ khi đổi điều kiện', 'validate ở client còn ở server']
},
{ id: 'frontend-056', topic: 'frontend', level: 'senior',
  q: 'Trong app Vue lớn, cùng một entity (ví dụ đơn hàng hoặc sản phẩm) xuất hiện ở giỏ hàng, trang đơn hàng và admin, và dữ liệu đó lấy từ server. Bạn giữ một nguồn sự thật nào để không có hai bản sao lệch, làm sao cập nhật/xoá cache sau khi mutation và đồng bộ giữa nhiều tab? props/emit, provide/inject và Pinia dùng ở đâu?',
  a: `**Tóm tắt:** Server là nguồn sự thật cho dữ liệu nghiệp vụ. Client chỉ giữ một bản cache có chìa khoá là id, thường nằm trong một Pinia store (hoặc query cache), và các store khác tham chiếu bằng id thay vì copy object. Sau mutation, cập nhật bằng response hoặc invalidate đúng key; với nhiều tab, dùng BroadcastChannel, storage event hoặc refetch khi focus. props/emit chỉ cho giao tiếp cha–con cục bộ; provide/inject cho một subtree cùng feature; Pinia cho state dùng nhiều nơi hoặc dữ liệu server dùng chung.

### 1. Vì sao không nên copy entity vào nhiều store
Khi một sản phẩm hoặc đơn hàng nằm trong ba store, mỗi store có một object riêng. Vue chỉ theo dõi object nào được đọc ghi trong store đó; không có cầu nối tự động giữa chúng. Admin đổi giá sản phẩm, chỉ store admin nhận response mới; giỏ hàng và trang đơn vẫn giữ giá cũ, nên tổng tiền hiển thị sai dù server đã đúng. Đây là lỗi nguồn sự thật, không phải lỗi Vue.

Chuẩn hoá (normalize) là dùng một map id -> entity và một mảng id cho danh sách. Ví dụ store catalog có {{entities}} Map productId -> product và {{ids}}; store orders chỉ lưu order object với items là {productId, qty, priceAtOrder}; store cart lưu productId và qty. Component cần sản phẩm gọi getter {{getProduct(productId)}} thay vì nhận object sản phẩm qua props từ nhiều nơi. Khi catalog cập nhật, một lần {{entities.set}} làm mọi component đọc productId thấy giá mới.

Lưu ý quan trọng: không phải mọi dữ liệu đều phải normalize. Đơn hàng/hóa đơn cũ phải giữ snapshot giá, tên, thuế tại thời điểm giao dịch, vì lịch sử không được đổi theo giá hiện tại. Phân biệt: dữ liệu tham chiếu hiện tại (giá bán, tồn kho, tên hiển thị) dùng chung một nguồn; dữ liệu giao dịch (đơn đã đặt) chụp lại giá tại lúc đặt. Nếu đơn chỉ lưu productId và luôn đọc giá hiện tại, hóa đơn cũ sẽ thay đổi khi admin sửa giá — đó là sai nghiệp vụ.

### 2. Cập nhật và invalidate sau mutation
Mô hình: server authoritative, client cache có version/updatedAt. Luồng sửa trạng thái đơn: user bấm Cập nhật, gửi PATCH /api/admin/orders/123/status kèm version hiện tại (If-Match/ETag hoặc field version). Server kiểm tra version, trong transaction cập nhật, rồi trả 200 kèm entity đã cập nhật và version mới, hoặc 204. Client: nếu response đủ entity thì {{apply(entity)}} vào map và danh sách; nếu chỉ 204 thì refetch đúng id hoặc invalidate key danh sách hiện tại. Không refetch toàn app.

Với mutation làm thay đổi danh sách hoặc sắp xếp (đổi trạng thái từ CHỜ XỬ LÝ sang ĐÃ GIAO), item có thể chuyển vị trí; cập nhật ở chỗ cũ sẽ làm danh sách sai thứ tự. Khi đó refetch trang/danh sách hiện tại với cùng bộ lọc, giữ scroll và bộ lọc, hoặc server trả danh sách mới trong response. Với thao tác ít rủi ro như thêm vào giỏ có thể optimistic, nhưng giá và tổng tiền phải tính lại ở server; nếu server lỗi thì rollback, chi tiết ở câu frontend-050.

Conflict: nếu version không khớp, server trả 409 Conflict; client refetch entity, báo người dùng đã có bản sửa và để họ quyết định ghi đè hay không, không tự gộp mù. Nếu không có version, ít nhất dùng updatedAt để so sánh, nhưng version chính xác hơn.

Java ngắn:
~~~java
@Transactional
public OrderDto changeStatus(long orderId, String newStatus, long expectedVersion) {
  Order o = repo.findById(orderId).orElseThrow(() -> new NotFoundException("Không tìm thấy đơn"));
  if (o.getVersion() != expectedVersion) throw new ConflictException("Đơn đã bị sửa ở nơi khác");
  o.changeStatus(newStatus); // cập nhật trạng thái và tăng version
  return mapper.toDto(repo.save(o)); // trả entity mới để client áp dụng
}
~~~

Vue ngắn:
~~~text
const useOrderStore = defineStore('orders', () => {
  const entities = ref(new Map()); // id -> order, một bản cache duy nhất
  const ids = ref([]);

  function apply(order) {
    entities.value.set(order.id, order);
    if (!ids.value.includes(order.id)) ids.value.push(order.id);
  }
  function remove(id) {
    entities.value.delete(id);
    ids.value = ids.value.filter((x) => x !== id);
  }
  function get(id) { return entities.value.get(id); }
  return { entities, ids, apply, remove, get };
});
~~~

Component dùng {{const order = orderStore.get(id)}}; nếu cần tính toán thì dùng computed. Đừng truyền object order qua props cho nhiều nhánh rồi sửa prop; prop là một chiều, sửa nên gọi action/store.

### 3. Đồng bộ giữa nhiều tab
Hai tab cùng mở app; tab A sửa địa chỉ, tab B vẫn thấy địa chỉ cũ. Cách gọn là BroadcastChannel, API của trình duyệt để gửi tin giữa các tab cùng origin; message chỉ nên có id/version, không gửi toàn bộ object nhạy cảm. Tab B nghe message rồi refetch id hoặc áp dụng nếu đủ dữ liệu. Fallback là storage event: khi localStorage hoặc sessionStorage thay đổi, trình duyệt phát sự kiện ở các tab khác, không phát ở tab đang ghi; hoặc refetch khi {{visibilitychange}}/{{focus}}, hoặc polling. Nếu server authoritative và chấp nhận được độ trễ, refetch khi focus là đơn giản nhất; nếu cần tức thì, dùng BroadcastChannel.

~~~text
const ch = new BroadcastChannel('app-sync');
ch.onmessage = (e) => {
  if (e.data.type === 'order-updated') refetchOrder(e.data.id);
};
function notifyOrderUpdated(id) { ch.postMessage({ type: 'order-updated', id }); }
~~~

Lưu ý: không lắng nghe localStorage chứa token hoặc CMND để đồng bộ; chỉ đồng bộ id/version hoặc state UI không nhạy cảm. Khi đăng xuất, các tab nên đăng xuất cùng nhau bằng message hoặc sự kiện storage, nhưng token nên nằm ở cookie HttpOnly nếu thiết kế cho phép, để JavaScript không đọc được.

### 4. Chọn props/emit, provide/inject, Pinia
| Cách | Phạm vi | Dùng khi | Không dùng khi |
|---|---|---|---|
| props/emit | cha–con trực tiếp, 1–2 cấp | UI state cục bộ, dữ liệu một chiều, sự kiện ngược lại | sibling, component không cùng cha, hoặc muốn sửa prop |
| provide/inject | subtree cùng feature, sâu 3–4 cấp | theme, ngữ cảnh form, inject dependency | dữ liệu server global, nhiều route không cùng subtree |
| Pinia | nhiều route/component không cùng cây | cache entity server, auth, giỏ, thanh toán | state chỉ dùng một component |
| ref cục bộ | một component | UI tạm, modal, input đang gõ | cần chia sẻ ra ngoài component |

Quy tắc thực dụng: state chỉ một component thì dùng ref; quan hệ cha–con trực tiếp dùng props/emit; cùng feature nhưng truyền sâu thì provide/inject; nhiều nơi hoặc dữ liệu server dùng chung thì Pinia. Store không phải mặc định cho mọi thứ; store càng lớn càng khó reset và test.

### 5. Lỗi hay gặp
- Copy entity vào nhiều store, mỗi store tự cập nhật một phần → lệch giá/ngày/trạng thái.
- Cập nhật danh sách theo index thay vì id → sau sort/filter, dữ liệu nằm sai dòng.
- Refetch toàn bộ danh sách sau mỗi edit → nhấp nháy, mất scroll và bộ lọc, tải thừa.
- Optimistic cho tiền/đơn mà không có version/rollback → hiệu ứng hai lần hoặc dữ liệu sai.
- Chỉ đồng bộ một tab; storage event không phát ở tab đang ghi.
- Lưu danh sách lớn hoặc object nhạy cảm trong localStorage → quota và lộ dữ liệu.
- Không phân biệt snapshot giao dịch và dữ liệu tham chiếu → hóa đơn cũ đổi giá theo giá hiện tại.

### 6. Ví dụ đời thực
Chỗ bán bảo hiểm/thương mại điện tử, 2.000 đơn/ngày và 5 màn hình. Admin sửa phí bảo hiểm, nhưng giỏ hàng và hóa đơn vẫn hiển thị phí cũ; khoảng 40 khiếu nại/tháng và 2% đơn phải tính lại. Sau: catalog store là nguồn sản phẩm/phí hiện tại, order store giữ snapshot giá tại thời điểm đặt, mutation trả entity mới, selectors đọc chung, tab khác cập nhật qua BroadcastChannel. Khiếu nại giảm từ 40 xuống 0; refetch sau edit giảm từ 1,2 giây toàn danh sách xuống 80 ms theo id; bộ nhớ giảm vì không giữ ba bản giống nhau.

### Trả lời mẫu khi phỏng vấn
Tôi tách dữ liệu thành hai loại: dữ liệu tham chiếu hiện tại như giá, tồn, tên sản phẩm nên có một nguồn sự thật client duy nhất, thường là một Pinia store chuẩn hoá theo id, còn dữ liệu giao dịch như đơn, hóa đơn nên giữ snapshot giá và tên tại thời điểm đặt vì lịch sử không được đổi theo giá hiện tại. Các store khác chỉ lưu id và state UI, không copy object; component đọc qua getter hoặc computed để một lần cập nhật ảnh hưởng mọi chỗ. Sau mutation, tôi dùng response nếu trả đủ entity, nếu không thì refetch đúng id hoặc invalidate đúng key danh sách; nếu item có thể di chuyển theo sort thì refetch trang hiện tại với bộ lọc cũ. Có version/updatedAt để xử lý 409 khi hai nơi sửa cùng đơn. Với nhiều tab, dùng BroadcastChannel hoặc storage event để gợi ý refetch, không broadcast token hay dữ liệu nhạy cảm. props/emit chỉ cho cha–con trực tiếp, provide/inject cho subtree cùng feature, Pinia cho state dùng nhiều nơi. Lỗi hay gặp là copy entity vào nhiều store, cập nhật theo index, hoặc refetch toàn bộ danh sách sau mỗi thao tác.

> Senior tip: Trước khi thêm một bản sao state, hỏi: dữ liệu này có nguồn sự thật server không, và nếu nó đổi thì chỗ nào cần biết? Nếu chỉ một component, đừng đưa vào store; nếu nhiều nơi, chuẩn hoá theo id và cập nhật qua một action, không copy rải rác. Với dữ liệu giao dịch, chụp giá tại lúc đặt; với dữ liệu tham chiếu, luôn đọc từ nguồn chung.
`,
  tags: ['vue3', 'pinia', 'state-management', 'normalization', 'cache-invalidation', 'multi-tab', 'props-emit'],
  follow: ['normalize state là gì và khi nào không nên dùng', 'BroadcastChannel khác storage event thế nào', 'xử lý 409 conflict khi hai tab sửa cùng đơn']
},
{ id: 'frontend-057', topic: 'frontend', level: 'senior',
  q: 'Bảng 10.000 dòng có ô tìm kiếm và bộ lọc chạy trên server. Người dùng gõ liên tục và đổi lọc nhanh, đôi khi thấy dữ liệu của lần gõ cũ; đồng thời dữ liệu tự cập nhật theo thời gian. Bạn đảm bảo UI luôn hiển thị kết quả đúng lần gõ cuối, giảm tải server, và xử lý dữ liệu realtime mà không làm bảng nhảy/lệch? Chi phí của câu lệnh lọc/sắp xếp/đếm tổng ảnh hưởng thế nào?',
  a: `**Tóm tắt:** Debounce input khoảng 250–300 ms, hủy request cũ bằng AbortController, và dùng seq/requestId để response cũ không ghi đè. Khi loading, giữ dữ liệu cũ và báo nhẹ, không xoá bảng; chỉ hiển thị rỗng khi kết quả mới thật sự rỗng. Server: index cho cột lọc/sắp xếp, chỉ chọn cột cần, cân nhắc chi phí COUNT; realtime: event kèm id/version, merge theo id, giữ scroll/anchor, bỏ event của bộ lọc cũ; nếu item có thể di chuyển theo sort thì refetch trang hiện tại.

### 1. Vì sao response cũ có thể về sau
HTTP là không đồng bộ và không bảo đảm thứ tự: request tìm "a" có thể gửi trước, request "ab" sau; server hoặc mạng xử lý/hoàn trả đảo lại. UI chỉ thấy response theo thứ tự đến, không theo thứ tự gửi. Nếu mỗi lần gõ đều gán danhSach = response, kết quả "a" có thể đè kết quả "ab", người dùng thấy dữ liệu cũ. Tương tự khi đổi trang hoặc lọc trong lúc request đang bay.

### 2. Debounce + AbortController + seq
Debounce: đợi người dùng ngừng gõ khoảng 250 ms rồi mới gửi; quá ngắn thì nhiều request, quá dài thì trễ cảm nhận. AbortController: gửi signal với request, hủy request cũ khi có request mới; tiết kiệm băng thông và có thể giảm tải server nếu server hỗ trợ hủy. Nhưng hủy là best-effort: request có thể đã được xử lý hoặc response đã về, nên vẫn cần seq. Mỗi lần gửi tăng seq; khi response về, chỉ áp dụng nếu seq bằng seq hiện tại và bộ lọc/trang/sort đang chọn. Nếu không, bỏ qua.

Với loading, đừng xoá danh sách ngay; giữ dữ liệu cũ, thêm lớp mờ/spinner nhỏ hoặc text "Đang cập nhật", để người dùng không thấy bảng nhấp nháy. Khi response mới về mới thay thế. Trạng thái rỗng chỉ đặt sau khi response mới thành công và mảng rỗng. Nếu request bị hủy, không coi là lỗi để báo thông báo.

~~~text
let seq = 0;
let ctrl = null;

async function timKiem(from, trang) {
  const my = ++seq;
  if (ctrl) ctrl.abort();
  ctrl = new AbortController();
  dangTai.value = true;
  try {
    const res = await axios.get('/api/don-hang', {
      params: { q: from, page: trang, size: 20 },
      signal: ctrl.signal,
    });
    if (my !== seq) return;
    danhSach.value = res.data.content;
    tongTrang.value = res.data.totalPages;
  } catch (e) {
    if (e.name === 'AbortError' || my !== seq) return;
    thongBaoLoai.value = 'Không tải được dữ liệu';
  } finally {
    if (my === seq) dangTai.value = false;
  }
}
~~~

Debounce thường làm bằng setTimeout: mỗi lần gõ hủy timer cũ rồi đặt timer mới. Nếu người dùng đổi trang hoặc sort, cũng tăng seq để response trang cũ không đè trang mới.

### 3. Server: index, cột chọn, COUNT
Với bảng 10.000 dòng, thậm chí 2 triệu, chi phí chính ở WHERE + ORDER BY + LIMIT. Index hỗ trợ lọc và sắp xếp: nếu lọc theo trang_thai và sắp xếp theo ngay_tao giảm dần, index (trang_thai, ngay_tao, id) thường hữu ích; thứ tự cột trong index quan trọng, cột lọc trước, cột sắp xếp sau, và cần cột tie-breaker id để thứ tự ổn định. Database có thể không dùng index nếu lọc quá nhiều dòng hoặc hàm bọc cột; dùng EXPLAIN ANALYZE để xem index scan hay seq scan và số dòng ước lượng.

Chỉ SELECT cột cần, không SELECT * nếu dòng rộng; DTO projection giảm băng thông và CPU. Nếu lọc dùng %chuỗi% có ký tự trống ở đầu, index B-tree thường không dùng được cho tìm kiếm con; cần full-text/trigram hoặc chấp nhận quét. Nếu lọc/sort dùng hàm như LOWER(ten) hoặc DATE(ngay) thì index thường vô hiệu trừ functional index; thiết kế schema/index tương ứng.

COUNT(*) cho tổng số trang có thể đắt trên bảng lớn vì phải đếm đủ dòng thỏa điều kiện. Hai lựa chọn: trả tổng và cache/ tính lại khi bộ lọc thay đổi; hoặc không trả tổng, chỉ trả trang hiện tại và cờ hasNext, UI hiện trang x hoặc có trang tiếp theo. Nếu sản phẩm bắt buộc hiển thị 1/2262 thì phải trả tổng; cân nhắc count riêng, cache, hoặc count theo điều kiện phổ biến. Đừng chạy count cho mỗi lần gõ nếu không cần.

Java ngắn:
~~~java
@GetMapping("/don-hang")
public Page<DonHangDto> timKiem(
    @RequestParam(defaultValue = "") String q,
    @RequestParam(defaultValue = "0") int trang,
    @RequestParam(defaultValue = "20") int kichThuoc) {
  Pageable p = PageRequest.of(trang, kichThuoc, Sort.by(Sort.Direction.DESC, "ngayTao", "id"));
  return donHangRepository.timKiem(q, p).map(mapper::toDto);
}
~~~

Sort phải có tie-breaker duy nhất như id nếu sort theo cột không unique; nếu không, cùng giá trị có thể khiến dòng bị lặp hoặc thiếu giữa các trang.

### 4. Xử lý realtime mà không làm bảng nhảy
WebSocket hoặc SSE đẩy event dạng {id, version, updatedAt, các field đổi}. Client giữ map id -> entity hoặc danh sách có id. Khi event đến: kiểm tra event có thuộc scope hiện tại (bộ lọc/trang/sort) không; nếu không, bỏ qua hoặc đánh dấu cần refresh. Nếu item có và version mới hơn, thay thế theo id, không theo index. Nếu item mới và danh sách append-only như log, thêm vào cuối nếu chưa có; nếu danh sách sắp xếp theo ngày/giá và item có thể nhảy vị trí, refetch trang hiện tại để đúng thứ tự, hoặc cập nhật vị trí nếu server trả rõ. Với bảng dòng cao động, chèn dòng phía trên viewport có thể làm scroll nhảy; giữ anchor dòng đang xem/focus và điều chỉnh scrollTop, hoặc dùng virtual scroll với chiều cao ước lượng.

Debounce/throttle event 100–200 ms để gộp nhiều cập nhật, tránh re-render hàng loạt; nhiều event cho cùng item thì chỉ giữ bản mới nhất. Khi reconnect, refetch trang hiện tại, và có thể refetch toàn bộ nếu filter lớn, vì có thể mất event trong lúc ngắt. Đừng thay toàn bộ danh sách bằng response của request cũ hoặc scope khác.

### 5. Lỗi hay gặp
- Không debounce/abort/seq → response cũ đè dữ liệu mới.
- AbortController chỉ hủy phía client; server vẫn có thể chạy, nên đặt timeout/giới hạn query ở server.
- Xoá bảng khi loading → nhấp nháy, mất scroll.
- SELECT * hoặc sort cột không index hoặc count mỗi lần gõ → database tải thừa.
- Realtime thay toàn bộ list → nhảy scroll, mất filter; merge theo index → sai dòng.
- Áp event của bộ lọc cũ → dữ liệu sai scope.
- Không xử lý reconnect → thiếu cập nhật.

### 6. Ví dụ đời thực
Bảng đơn hàng 10.000 dòng, 200 nhân viên dùng; mỗi người gõ 4–8 ký tự trong 2 giây. Trước: mỗi người tạo khoảng 6 request/giờ, p95 900 ms, khoảng 15% phiên thấy kết quả cũ hoặc không thấy đơn vừa tạo. Sau: debounce 250 ms, AbortController, seq, index (trang_thai, ngay_tao, id), chỉ SELECT cột cần, count chỉ khi cần; socket 5 event/phút, merge theo id, debounce event 150 ms, giữ scroll. Request/người giảm còn khoảng 0,5/giờ, p95 khoảng 180 ms, lỗi stale xuống dưới 1%, chi phí DB giảm khoảng 40%.

### Trả lời mẫu khi phỏng vấn
Tôi dùng ba lớp bảo vệ: debounce khoảng 250 ms để giảm request, AbortController hủy request cũ, và seq để chỉ áp dụng response của lần gõ/trang/sort hiện tại; abort không đảm bảo server dừng nên seq vẫn cần. Khi loading tôi giữ dữ liệu cũ và báo nhẹ, không xoá bảng, để không nhấp nháy; trạng thái rỗng chỉ sau khi response mới về và rỗng thật. Trên server, tôi index cột lọc và sort kèm id tie-breaker, chỉ chọn cột cần, và cân nhắc chi phí COUNT; nếu không cần tổng số trang thì trả hasNext thay vì count mỗi lần gõ. Với realtime, server đẩy event kèm id/version; client merge theo id, bỏ event của scope cũ, debounce event, và nếu item có thể di chuyển theo sort thì refetch trang hiện tại để giữ thứ tự, đồng thời giữ vị trí scroll/anchor để bảng không nhảy. Lỗi hay gặp là thiếu seq, xoá danh sách khi loading, thay list thay vì merge theo id, và không xử lý reconnect.

> Senior tip: Với bảng có tìm kiếm realtime, hãy đo p95 latency và số request/người dùng trước khi tối ưu; debounce quá dài làm trễ cảm nhận, quá ngắn làm tốn database. Ưu tiên API trả đúng scope hiện tại và có version/updatedAt để client merge an toàn, thay vì đẩy toàn bộ danh sách.
`,
  tags: ['vue3', 'table', 'virtual-scroll', 'pagination', 'debounce', 'abort-controller', 'realtime', 'websocket', 'index'],
  follow: ['debounce khác throttle thế nào', 'AbortController có đảm bảo server dừng không', 'realtime socket/polling chọn thế nào']
},
{ id: 'frontend-058', topic: 'frontend', level: 'lead',
  q: 'Form phức tạp có nhiều rule: bắt buộc, định dạng, điều kiện, và rule nghiệp vụ cần dữ liệu server (đơn hàng đã tồn tại, tồn kho, hạn mức). Bạn tổ chức validation để không trùng lặp giữa client và server, xử lý nhiều lỗi cùng lúc (field, cross-field, toàn cục) và trả về đúng status/format để client hiển thị? Bean Validation có đủ không?',
  a: `**Tóm tắt:** Bean Validation (Jakarta) xử lý rule thuần dữ liệu trên DTO: bắt buộc, độ dài, định dạng, điều kiện giữa các field trong class. Rule cần database/business logic (trùng email, tồn kho, hạn mức, chuyển trạng thái) nằm ở service/domain trong transaction, không nhét repository vào custom validator. Client là UX, server là quyết định cuối; thu thập tất cả lỗi field/global/cross-field, trả 400/422 với ProblemDetail map theo field, client hiện summary và từng ô; validation groups có thể dùng cho từng bước nhưng server luôn validate DTO cuối.

### 1. Phân loại rule và nơi đặt
Ba nhóm: cú pháp/định dạng (bắt buộc, email, điện thoại, độ dài, pattern) dùng constraint trên DTO theo Jakarta Bean Validation. Đây là declarative, tái sử dụng, test dễ, không nhồi logic vào controller. Điều kiện/cross-field (mật khẩu nhập lại, A bắt buộc khi B là X, tổng tiền không vượt hạn mức) có thể dùng @AssertTrue trong DTO nếu thuần; nếu phụ thuộc entity/database thì xuống service. Nghiệp vụ/business (email đã tồn tại, tồn kho đủ, hạn mức vay, chuyển trạng thái hợp lệ) nằm ở service/domain, trong transaction, sau khi load entity và kiểm tra quyền.

Bean Validation mặc định không truy cập database; custom validator gọi repository là anti-pattern: validation có thể chạy ngoài transaction hoặc trước authorization, nhiều entry point có thể bỏ qua, khó test, dễ có side effect. Bean Validation có đủ không? Đủ cho rule dữ liệu và điều kiện thuần; không đủ cho rule cần persistence/business context. Kết hợp: DTO cho cú pháp và điều kiện trong DTO, service cho nghiệp vụ, client chỉ UX. Đừng đặt cùng một rule ở cả client và server nếu rule phụ thuộc trạng thái server; nếu phải lặp cú pháp (độ dài, định dạng) thì dùng schema chung/OpenAPI/JSON Schema hoặc hằng số chung, và test để tránh lệch.

### 2. Nhiều lỗi cùng lúc: field, cross-field, toàn cục
Hibernate Validator mặc định thu thập tất cả vi phạm của một bean, không dừng ở lỗi đầu, trừ khi bạn cấu hình ngược. Vì vậy một lần submit có thể trả nhiều lỗi, tốt cho UX: người dùng sửa nhiều thứ một lần. BindingResult có getFieldErrors() và getGlobalErrors(); lỗi cross-field thường gắn vào field (ví dụ confirmPassword) nếu annotation trên getter, còn class-level constraint thường là global error có object name và không có field. Map lỗi global thành key form hoặc summary, không đẩy vào ô cụ thể nếu không biết field.

Đừng dựa vào thứ tự lỗi; thứ tự không được đảm bảo. Nếu cần fail-fast (kiểm tra quyền/định dạng trước khi tốn công), hãy kiểm tra theo bước trong service hoặc cấu hình validator, nhưng mặc định cho form lớn là thu thập hết để người dùng sửa hiệu quả. Trả status: 400 Bad Request cho body sai định dạng/thiếu bắt buộc; 422 Unprocessable Content cho JSON hợp lệ nhưng vi phạm nghiệp vụ. Nhiều API dùng 400 cho tất cả; điều quan trọng là chọn một quy ước và docs, không lẫn lộn.

ProblemDetail (RFC 9457, trước là RFC 7807) có type, title, status, detail, instance và có thể thêm property tuỳ ý. Spring Boot 3.x (Spring Framework 6.x) và 4.x (Spring Framework 7.x) đều hỗ trợ ProblemDetail/@ControllerAdvice; khác biệt chủ yếu ở version/framework, không phải ở khái niệm. Trả errors map field -> message hoặc field -> mảng lỗi kèm code, không trả stack trace. Với i18n, ưu tiên trả error code và tham số để client localize, hoặc trả message đã localize theo Accept-Language; đừng trả message tiếng Việt cho client tiếng Anh rồi client hiển thị lại.

Java ngắn:
~~~java
@RestControllerAdvice
public class ApiExceptionHandler {
  @ExceptionHandler(MethodArgumentNotValidException.class)
  ProblemDetail invalid(MethodArgumentNotValidException ex) {
    Map<String, String> errors = new LinkedHashMap<>();
    // Thu thập lỗi field và global, trả map cho client
    ex.getBindingResult().getFieldErrors()
      .forEach(e -> errors.putIfAbsent(e.getField(), e.getDefaultMessage()));
    ex.getBindingResult().getGlobalErrors()
      .forEach(e -> errors.putIfAbsent("form", e.getDefaultMessage()));
    ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Dữ liệu không hợp lệ");
    pd.setProperty("errors", errors);
    return pd;
  }
}
~~~

### 3. Validation groups và multi-step
Validation group là tập constraint con: gắn group vào constraint, rồi @Validated(GroupA.class) trên tham số để chỉ chạy nhóm đó. Có thể dùng cho từng bước form: bước 1 validate nhóm cơ bản, bước 2 thêm rule phụ thuộc bước 1. Nhưng submit cuối trên server phải validate DTO đầy đủ với tất cả rule hoặc nhóm cuối, nếu không người dùng có thể gọi endpoint cuối với dữ liệu chưa qua rule bước sau. Nhiều team tránh groups và chỉ validate toàn bộ trên server, dùng client validate bước cho UX; groups hữu ích khi API có endpoint từng bước và cần tách luật rõ ràng.

Với multi-step, client validate bước hiện tại để bật/ẩn Tiếp, nhưng bước sau có thể ảnh hưởng bước trước (ngày sinh -> tuổi -> phí). Server không tin trạng thái đã validate bước trước; khi submit, validate toàn bộ payload và ràng buộc chéo, kể cả ràng buộc giữa các bước. Nếu API lưu tạm từng bước, mỗi bước có DTO riêng và group, nhưng final DTO vẫn validate đầy đủ; tránh hai lần validate khác nhau dẫn tới kết quả lệch.

### 4. Trùng lặp client/server
Client lặp lại rule chỉ để phản hồi ngay (required, format, length) và để disable submit; đây là projection của quy tắc, không phải nguồn sự thật. Server luôn validate lại. Rule phụ thuộc dữ liệu server (trùng email, tồn kho, hạn mức) không nên lặp ở client với giả định cũ; gửi lên và hiển thị lỗi. Nếu lặp, rủi ro lệch khi đổi luật/ngôn ngữ/dữ liệu; giảm bằng schema chung (OpenAPI/JSON Schema) hoặc hằng số chung, test contract, và ghi rõ client không được dùng để bảo mật.

Với lỗi server, client map theo tên field (camelCase khớp DTO hoặc map tường minh), xử lý lỗi global, lỗi array/nested (ví dụ items[0].sku), và hiện summary/focus lỗi. Không xoá form; giữ giá trị người dùng đã nhập. Nếu server trả message riêng từng trường, dùng trực tiếp; nếu trả code, client map sang ngôn ngữ đang dùng.

### 5. Testing
Unit test constraint với Validator của Jakarta: kiểm tra từng rule, group, lỗi nhiều field, lỗi global/cross-field. Service test với fake repository/mock: nghiệp vụ trùng/không đủ tồn kho/hạn mức, transaction, quyền. Integration test MockMvc/RestAssured post payload không hợp lệ, assert status 400/422 và keys trong errors, assert trả nhiều lỗi cùng lúc, assert không trả stack trace. Test conflict 409 khi version không khớp. Test client mapping với vài payload đại diện, gồm field lỗi và global. Nếu có schema chung, test schema/version để phát hiện lệch.

### 6. Ví dụ đời thực
Form đặt hàng 60 trường, 3% lỗi ở lần submit đầu. Trước: service ném lỗi chung hoặc chỉ trả lỗi đầu, người dùng sửa từng field và gửi lại, mỗi lần có 5 lỗi mới; khoảng 20 ticket hỗ trợ/ngày. Sau: DTO constraints cho cú pháp/điều kiện, service thu thập lỗi nghiệp vụ (trùng mã, tồn kho, hạn mức) vào cùng map, trả 422 ProblemDetail với errors field/form; client hiện summary và lỗi dưới ô, giữ form. Lần submit đầu sửa xong đúng: 3% xuống 0,8%; ticket 20 xuống 8/ngày; thời gian xử lý thu công giảm đáng kể. Ba case thử: nhiều lỗi cùng lúc, lỗi global, và lỗi nghiệp vụ cần database.

### Trả lời mẫu khi phỏng vấn
Tôi chia validation theo nơi phụ thuộc dữ liệu: cú pháp và điều kiện thuần dùng Jakarta Bean Validation trên DTO, vì declarative và test dễ; rule cần database như trùng email, tồn kho, hạn mức, chuyển trạng thái thì ở service/domain trong transaction, không custom validator gọi repository vì dễ chạy ngoài transaction, bỏ qua ở entry point khác và khó test. Bean Validation không đủ một mình cho nghiệp vụ, nhưng đủ cho phần lớn form. Với lỗi, tôi thu thập hết field/global/cross-field thay vì fail-fast, vì form lớn người dùng cần sửa nhiều thứ một lần; map global vào summary, không gán lỗi vào ô. Status 400 cho sai định dạng, 422 cho vi phạm nghiệp vụ, trả ProblemDetail với map field -> message/code; client map theo tên field, hiện summary và lỗi từng ô, không xoá form. Client chỉ lặp rule để UX, server là nguồn sự thật; tránh lặp rule phụ thuộc server state. Test unit constraint, service với fake repository, integration MockMvc assert status/keys/nhiều lỗi.

> Senior tip: Đừng để validation chỉ ở client và đừng nhét repository vào custom constraint. Hãy vẽ sơ đồ rule -> nơi chạy -> lỗi trả về; nếu một rule cần database và UI cũng cần báo sớm, dùng API kiểm tra riêng với debounce để có UX, còn submit vẫn kiểm tra ở server và trả lỗi theo field.
`,
  tags: ['form', 'validation', 'bean-validation', 'spring-boot', 'problem-detail', 'error-handling', 'backend'],
  follow: ['@AssertTrue và class-level constraint khác nhau thế nào', '400 và 422 nên chọn khi nào', 'validation groups dùng cho multi-step có rủi ro gì']
},
{
  id: 'frontend-059',
  topic: 'frontend',
  level: 'lead',
  q: 'Trong app Vue lớn, form nhập đơn hàng có 15 trường, người dùng có thể nhập nửa vừa rồi thoát trang mà không nhấn Lưu. Bản nháp (draft) của form nên lưu ở ref trong component hay Pinia store? Hãy đưa ra tiêu chí quyết định, ví dụ cụ thể, và lỗi hay gặp khi dùng sai.',
  a: `**Tóm tắt:** Bản nháp form (draft) — dữ liệu người dùng đang nhập nhưng chưa nhấn nút Lưu — nên để trong ref của chính component (trạng thái cục bộ component), không đẩy vào Pinia store. Pinia store là kho chung tồn tại suốt phiên làm việc, dùng cho dữ liệu nhiều trang cùng cần (thông tin người dùng, giỏ hàng); draft để trong component thì khi người dùng rời trang, component bị gỡ, draft biến mất theo, không ram rác store, và mỗi tab trình duyệt quản lý draft riêng (Pinia không đồng bộ giữa các tab).

### Thuật ngữ ở lần đầu xuất hiện
- Component (thành phần Vue): một khối giao diện có thể tái sử dụng, ví dụ form nhập đơn hàng, nút bấm, bảng dữ liệu. Tương tự một lớp Java nhưng dùng để render giao diện.
- ref: hàm của Vue 3 tạo ra một giá trị phản ứng, thay đổi thì giao diện cập nhật lại; dùng cho giá trị đơn (số, chuỗi) hoặc chứa object.
- Component-local state (trạng thái cục bộ của component): biến ref/reactive khai báo trong setup() của một component, chỉ component đó nhìn thấy, biến mất khi component bị gỡ khỏi DOM.
- Pinia store: kho dữ liệu chung của ứng dụng Vue, tạo bằng defineStore, mọi component cùng store nhìn thấy dữ liệu nhau, tồn tại cho đến khi tải lại trình duyệt (giống Spring bean với phạm vi toàn ứng dụng).
- Draft (bản nháp): dữ liệu chưa lưu, ví dụ họ tên, địa chỉ, số điện thoại đang nhập trong form đơn hàng.
- Singleton: mẫu thiết kế chỉ tạo một đối tượng duy nhất dùng chung; Pinia store mỗi id chỉ tạo một lần.

Hình dung: ref của component như tủ lạnh nhà mỗi gia đình, đồ để ở đó chỉ nhà mình dùng, nhà xốp rồi đồ biến mất. Pinia store như kho hàng chung của siêu thị, mọi chi nhánh (component) cùng xem kho, không nên để đồ mua sắm cá nhân của khách hàng A để khách hàng B nhầm lấy.

### Tiêu chí quyết định state đặt ở đâu

| Câu hỏi | Nên đặt ở |
| Chỉ dùng trong 1 form hoặc 1 trang? | Component-local (ref/reactive trong setup) |
| Nhiều trang/component khác nhau cùng xem hoặc sửa? | Pinia store |
| Biến mất khi người dùng rời trang là chấp nhận được? | Component-local |
| Phải còn lại sau F5, đóng tab hoặc chuyển sang tab khác? | Pinia store (kèm localStorage nếu cần) |

### Tại sao draft không nên để trong Pinia
1. Pinia store tồn tại lâu: tạo một lần (singleton), tồn tại suốt phiên làm việc. Nếu lưu draft vào store, người dùng vào form đơn hàng A, nhập nửa vừa, thoát ra, sau đó vào form đơn hàng B — draft của A còn dính trong store nếu lập trình viên không xóa thủ công → form B hiển thị dữ liệu cũ của A, người dùng nhập nhầm đơn hàng.
2. Mỗi tab trình duyệt có một bản Pinia riêng: nhập draft ở tab A không hiển thị ở tab B. Điều này đúng với local state, nhưng lập trình viên mới thường nhầm cho rằng Pinia đồng bộ tự động giữa các tab (không, mỗi tab một store).
3. Store chứa quá nhiều field rác (hàng trăm draft cũ) làm devtools khó theo dõi, và component khác có thể đọc nhầm field draft.

### Ví dụ code: draft ở component-local

~~~text
import { ref, reactive } from 'vue';

export default {
  setup() {
    // Chỉ component này nhìn thấy, thoát trang là biến mất theo component
    var form = ref({ hoTen: '', diaChi: '', soDienThoai: '' });
    var loi = ref({});

    function luu() {
      // Gọi API lưu đơn hàng. Thành công thì xong; form ref vẫn giữ dữ liệu
      // cho đến khi người dùng rời trang, không cần đẩy vào Pinia.
    }

    return { form, loi, luu };
  }
};
~~~

Thông tin người dùng đăng nhập (đặt ở Pinia vì header, sidebar, trang đơn hàng cùng cần):

~~~text
import { defineStore } from 'pinia';

export const useNguoiDungStore = defineStore('nguoidung', {
  state: () => ({ ten: '', email: '', vaiTro: '' }),
  actions: {
    setNguoiDung(nd) { this.ten = nd.ten; this.email = nd.email; this.vaiTro = nd.vaiTro; },
    dangXuat() { this.ten = ''; this.email = ''; this.vaiTro = ''; } // xóa sạch, tránh tab khác đọc nhầm
  }
});
~~~

### Lỗi hay gặp
- Lưu form draft vào Pinia, rồi quên xóa khi người dùng thoát form: store ram rộn, form mới mở lại thấy dữ liệu draft của form cũ.
- Nhầm lẫn cho rằng Pinia đồng bộ dữ liệu giữa hai tab trình duyệt: sai, mỗi tab có store riêng, tab A nhập xong tab B không biết.
- Đăng xuất không xóa state người dùng trong Pinia: tab mới tải lại vẫn hiển thị tên và vai trò của người dùng cũ, nguy cơ bảo mật.

### Ví dụ đời thực
Hệ thống nhập đơn hàng, 500 đơn/ngày. Nhân viên mở form tạo đơn, nhập 15 trường, máy tính tắt đột ngột trước khi nhấn Lưu. Với draft ở ref trong component, dữ liệu nửa dưới biến mất — đây là kỳ vọng vì chưa nhấn Lưu. Nếu team lưu draft vào Pinia để phục hồi sau khi F5, sau 3 tháng store giữ hàng trăm draft cũ, devtools hiển thị nhiều trăm field rác, và một nhân viên mới vào form thấy điền sẵn số điện thoại của khách hàng cũ, gọi sai người nhận. Khắc phục: nếu bắt buộc phải phục hồi sau khi F5, hãy lưu draft vào localStorage của chính tab đó (không phải Pinia), gắn theo ID form, và xóa ngay sau khi lưu thành công; không bao giờ lưu draft vào store chung cho nhiều tab.

### Trả lời mẫu khi phỏng vấn
Bản nháp form (draft) — dữ liệu đang nhập chưa nhấn Lưu — nên để trong ref của chính component, không ném vào Pinia store. Pinia là kho chung tồn tại suốt phiên làm việc, dùng cho dữ liệu nhiều trang cần cùng xem như thông tin người dùng, giỏ hàng. Draft để trong component có lợi: component gỡ thì biến mất, không ram rác store; mỗi tab trình duyệt tự quản lý draft riêng vì Pinia không đồng bộ giữa các tab. Tiêu chí: chỉ dùng 1 trang và biến mất khi rời trang thì component-local; nhiều trang cùng dùng thì Pinia. Lỗi hay gặp: lưu draft vào Pinia quên xóa khiến form mới thấy dữ liệu cũ, hoặc cho rằng Pinia đồng bộ giữa hai tab. Khi đăng xuất, luôn xóa state người dùng trong Pinia để tránh hiển thị thông tin người cũ. Nếu bắt buộc phục hồi sau khi F5, lưu vào localStorage của chính tab, gắn theo ID form, xóa sau khi lưu thành công.

> Senior tip: Trạng thái tạm thời của form (draft) sống trong component-local; trạng thái chia sẻ thực sự (người dùng đăng nhập, giỏ hàng) mới vào Pinia. Đăng xuất thì phải xóa state Pinia liên quan, không để lại rác cho phiên sau.
`,
  tags: ['vue3', 'pinia', 'state-management', 'form', 'local-state'],
  follow: ['component-local state vs Pinia store', 'mỗi tab trình duyệt có Pinia riêng', 'xóa state Pinia khi đăng xuất']
},
{
  id: 'frontend-060',
  topic: 'frontend',
  level: 'senior',
  q: 'Bảng hiển thị 10.000 đơn hàng có phân trang server-side (mỗi trang 50 dòng) và virtual scroll (chỉ render dòng nhìn thấy). Người dùng đánh dấu chọn nhiều đơn trên các trang khác nhau, rồi nhấn nút Xóa hàng loạt hoặc Xuất Excel. Làm sao lưu trạng thái chọn mà không bị mất khi chuyển trang, và gửi danh sách ID lên server đúng cách?',
  a: `**Tóm tắt:** Lưu danh sách mã đơn hàng (business ID, ví dụ 1001, 1005, 1009) của các dòng đã chọn trong một biến duy nhất (ref hoặc Pinia store), không lưu chỉ số hàng (stt 0, 1, 2). Khi cuộn hay chuyển trang, trạng thái chọn gắn với mã đơn hàng nên không bị mất. Nút Xóa/Xuất Excel gửi mảng mã đó lên server trong một yêu cầu, server xử lý toàn bộ và trả kết quả.

### Thuật ngữ ở lần đầu xuất hiện
- Business ID (mã nghiệp vụ): mã định danh duy nhất của dữ liệu trong cơ sở dữ liệu, ví dụ đơn hàng số 1001. Khác với chỉ số hàng trên màn hình (stt 1, 2, 3...).
- Chỉ số hàng (row index): vị trí của dòng trong bảng hiển thị (0, 1, 2...), thay đổi mỗi khi cuộn hoặc chuyển trang.
- Virtual scroll (cuộn ảo): kỹ thuật chỉ render các dòng nằm trong khung nhìn (khoảng 20-30 dòng), khi cuộn thay đổi nội dung của các ô DOM đã có thay vì tạo 10.000 ô. Giúp trình duyệt nhẹ, không treo với bảng lớn.
- Phân trang server-side: mỗi yêu cầu chỉ lấy một trang dữ liệu (ví dụ trang 2, 50 dòng), server trả về danh sách và tổng số dòng.
- Set (trong JavaScript): tập hợp không chứa phần tử trùng, thích hợp lưu danh sách mã đã chọn (thêm, xóa, kiểm tra tồn tại nhanh).

### Tại sao không lưu chỉ số hàng
Virtual scroll chỉ tạo khoảng 30 ô DOM, ô đầu tiên lúc nào cũng hiển thị dòng đầu của khung nhìn. Khi cuộn từ trang 1 sang trang 2, ô index 0 bây giờ hiển thị đơn hàng khác. Nếu lưu đã chọn index 0, sau khi cuộn nghĩa là chọn đơn hàng sai. Chỉ số hàng thay đổi theo cuộn và theo trang, còn mã đơn hàng không đổi.

Ví dụ: người dùng chọn đơn hàng #1001 (index 0 trang 1), chuyển sang trang 2, index 0 giờ là đơn hàng #1021. Nếu lưu chỉ số, bấm Xóa sẽ xóa đơn #1021 thay vì #1001 — sự cố nghiêm trọng.

### Cách triển khai

~~~text
import { ref } from 'vue';

export default {
  setup() {
    // Lưu mã đơn hàng (số) của các dòng đã chọn, không trùng
    var daChon = ref(new Set());

    function toggleChon(id, daDuocChon) {
      if (daDuocChon) {
        daChon.value.add(id);
      } else {
        daChon.value.delete(id);
      }
    }

    async function xoaDaChon() {
      var ids = Array.from(daChon.value); // [1001, 1005, 1009]
      if (ids.length === 0) return;
      if (!confirm('Xóa ' + ids.length + ' đơn hàng?')) return;
      await axios.delete('/api/don-hang/nhieu', { data: { ids: ids } });
      daChon.value.clear(); // xóa trạng thái chọn sau khi xóa thành công
      loadTrangHienTai(); // tải lại trang hiện tại
    }

    return { daChon, toggleChon, xoaDaChon };
  }
};
~~~

Khi render mỗi dòng, kiểm tra daChon.value.has(item.id) để đánh dấu ô checkbox checked. Khung virtual scroll thay đổi nội dung của mỗi dòng khi cuộn, nhưng has(item.id) vẫn đúng vì gắn theo mã đơn hàng, không theo vị trí.

### Bảng trade-off

| Cách lưu chọn | Ưu điểm | Nhược điểm |
|---|---|---|
| Lưu chỉ số hàng (index) | Code ngắn | Bị sai khi cuộn virtual scroll hoặc chuyển trang |
| Lưu mã business ID | Đúng dù cuộn, chuyển trang, dữ liệu đổi thứ tự | Dùng bộ nhớ hơn một chút (mảng mã) |

### Lỗi hay gặp
- Dùng v-for với :key="index" ở virtual scroll: Vue gán nhầm dữ liệu khi cuộn, checkbox chọn nhầm dòng. Luôn dùng :key="item.id".
- Không xóa trạng thái chọn sau khi xóa thành công: nút Xóa vẫn hiển thị active, người dùng bấm lại gọi API xóa mã không còn tồn tại → lỗi 404.
- Gửi từng mã một yêu cầu API: 100 đơn chọn = 100 yêu cầu, chậm và dễ thất bại một phần. Gửi mảng mã trong một yêu cầu.
- Quên xác nhận (confirm) trước khi xóa hàng loạt: người dùng bấm nhầm xóa 1000 đơn không khôi phục được.

### Ví dụ đời thực
Kho vận hàng hóa, bảng 10.000 dòng, mỗi trang 50 dòng, 200 trang. Nhân viên chọn 45 đơn hàng trên 6 trang khác nhau (trang 3, 7, 12...) để xuất file Excel giao cho vận tải. Nếu lưu chỉ số hàng, sau khi cuộn và chuyển trang, file Excel sẽ chứa 45 đơn sai. Với lưu mã ID: mảng 45 mã được gửi một lần, server trả file Excel chứa đúng 45 đơn, xử lý khoảng 800 mili-giây. Sau khi xuất, xóa trạng thái chọn để tránh bấm xuất hai lần.

### Trả lời mẫu khi phỏng vấn
Với bảng 10.000 dòng kèm phân trang server-side và virtual scroll, tôi lưu trạng thái chọn bằng danh sách mã business ID (mã đơn hàng), không phải chỉ số hàng. Lý do: virtual scroll tái sử dụng cùng khoảng 30 ô DOM cho các dòng khác nhau khi cuộn, và mỗi trang server có chỉ số riêng, nên chỉ số hàng không đồng nhất dữ liệu; mã đơn hàng không đổi dù cuộn hay chuyển trang. Triển khai: ref(new Set()), thêm/xóa mã khi người dùng tick checkbox, render checkbox checked bằng has(item.id) với :key="item.id". Nút Xóa/Xuất Excel gửi mảng mã lên server trong một yêu cầu, sau đó clear trạng thái chọn và tải lại trang. Lỗi hay gặp: dùng index làm key gây chọn nhầm dòng khi cuộn; gửi từng mã một yêu cầu làm chậm và thất bại một phần; quên clear sau khi xóa gây bấm lại xóa mã không còn tồn tại. Trong phỏng vấn tôi nhấn mạnh: chọn theo ID, gửi mảng ID một lần, xác nhận trước khi xóa hàng loạt.

> Senior tip: Nếu bảng cho phép chọn tất cả dòng trên trang hiện tại, hãy thêm mã của toàn bộ trang vào Set, chứ không đánh dấu một cờ chọn tất cả trang — vì khi cuộn trong trang (virtual scroll), danh sách dòng trên trang thay đổi, cờ chọn-tất cả sẽ bị sai.
`,
  tags: ['vue3', 'virtual-scroll', 'pagination', 'table', 'pinia'],
  follow: ['lưu chọn theo business ID không theo index', 'gửi mảng ID lên server một yêu cầu', 'virtual scroll và :key item.id']
},
{
  id: 'frontend-061',
  topic: 'frontend',
  level: 'senior',
  q: 'Form phức tạp có quy tắc thay đổi theo giá trị của trường khác (ví dụ chọn phương thức thanh toán thẻ tín dụng thì bắt buộc nhập số thẻ và mã CVV; chọn chuyển khoản thì không cần). Client kiểm tra ngay khi trường điều khiển thay đổi, server dùng Jakarta Bean Validation trả lỗi theo từng field. Bạn thiết kế validate thế nào?',
  a: `**Tóm tắt:** Phân thành hai lớp: client-side validation chạy ngay khi người dùng thay đổi trường điều khiển (ví dụ chọn phương thức thanh toán) và khi rời khỏi từng ô (blur), hiển thị lỗi ngay dưới ô liên quan; server-side validation dùng Spring Boot + Jakarta Bean Validation (@Valid, @NotBlank, @Email, @Pattern) kiểm tra lại cuối cùng trước khi ghi cơ sở dữ liệu và trả HTTP 400 kèm map {tên trường: thông báo lỗi}. Client nhận map lỗi server, gán vào từng field tương ứng; nếu field đang ẩn (do điều kiện), hiển thị toast tổng hợp thay vì tìm ô không thấy.

### Thuật ngữ ở lần đầu xuất hiện
- Jakarta Bean Validation: tiêu chuẩn Java kiểm tra dữ liệu đầu vào bằng chú thích, ví dụ @NotBlank (không để trống), @Email (định dạng email), @Pattern (khớp mẫu), @Size (độ dài). Spring Boot chạy nó trước khi controller xử lý qua @Valid.
- Field error (lỗi theo field): lỗi gắn vào một trường cụ thể, ví dụ soThe: Số thẻ không hợp lệ, khác với lỗi chung (Có lỗi xảy ra).
- Conditional validation (validation theo điều kiện): quy tắc kiểm tra thay đổi tùy giá trị của trường khác, ví dụ nếu phương thức = thẻ tín dụng thì số thẻ bắt buộc.
- Cross-field validation (validation chéo field): kiểm tra mối quan hệ giữa hai trường, ví dụ ngày kết thúc phải sau ngày bắt đầu, mật khẩu và nhập lại phải khớp.
- Blur: sự kiện khi người dùng nhấn vào một ô rồi nhấn ra ngoài (bỏ focus).

### Luồng validate client, từng bước
1. Biến form lưu giá trị từng trường (ref/reactive), biến loiServer lưu lỗi từ server.
2. Khi trường phương thức thanh toán thay đổi: chạy lại validate toàn bộ form (vì số thẻ có thể bắt buộc hoặc không tùy giá trị mới), xóa lỗi cũ của các trường bị ảnh hưởng.
3. Khi người dùng rời khỏi một ô (blur): validate ngay trường đó (định dạng, bắt buộc nếu điều kiện hiện tại yêu cầu), hiển thị lỗi dưới ô. Không đợi bấm Lưu.
4. Khi bấm Lưu: validate toàn bộ form. Nếu có lỗi client, hiển thị tất cả, không gửi API.
5. Nếu client sạch: gửi API. Server trả 200 (thành công) hoặc 400 kèm map lỗi field. Client gán map vào loiServer theo tên field, hiển thị dưới ô tương ứng.

### Ví dụ code client

~~~text
export default {
  setup() {
    var form = reactive({ phuongThuc: '', soThe: '', cvv: '', ngayBatDau: '', ngayKetThuc: '', loi: {}, loiServer: {} });

    function validate() {
      var loi = {};
      // Trường bắt buộc luôn
      if (!form.phuongThuc) loi.phuongThuc = 'Vui lòng chọn phương thức thanh toán';
      // Điều kiện: nếu chọn thẻ tín dụng, số thẻ và CVV bắt buộc
      if (form.phuongThuc === 'the_tin_dung') {
        if (!form.soThe || form.soThe.length < 12) loi.soThe = 'Số thẻ không hợp lệ';
        if (!form.cvv || form.cvv.length !== 3) loi.cvv = 'Mã CVV phải 3 chữ số';
      }
      // Cross-field: ngày kết thúc phải sau ngày bắt đầu
      if (form.ngayBatDau && form.ngayKetThuc && form.ngayKetThuc <= form.ngayBatDau) {
        loi.ngayKetThuc = 'Ngày kết thúc phải sau ngày bắt đầu';
      }
      form.loi = loi;
      return Object.keys(loi).length === 0;
    }

    async function luu() {
      if (!validate()) return;
      try {
        await axios.post('/api/don-hang', form);
        form.loiServer = {};
        alert('Lưu thành công');
      } catch (loi) {
        if (loi.response && loi.response.status === 400) {
          form.loiServer = loi.response.data; // { soThe: '...', cvv: '...' }
        } else {
          form.loiServer = { _toanBo: 'Hệ thống lỗi, vui lòng thử lại sau' };
        }
      }
    }

    return { form, validate, luu };
  }
};
~~~

Template hiển thị lỗi: gán class loi vào ô khi loi.soThe hoặc loiServer.soThe có giá trị, và hiển thị chuỗi lỗi của chúng dưới ô.

### Code server (Spring Boot)

~~~text
public class DonHangDto {
  @NotBlank(message = "Vui lòng chọn phương thức thanh toán")
  private String phuongThuc;

  @Size(min = 12, max = 19, message = "Số thẻ không hợp lệ")
  private String soThe;

  @Size(min = 3, max = 3, message = "Mã CVV phải 3 chữ số")
  private String cvv;

  @NotNull(message = "Ngày bắt đầu không được để trống")
  private LocalDate ngayBatDau;

  @NotNull(message = "Ngày kết thúc không được để trống")
  private LocalDate ngayKetThuc;
}

@RestController
@RequestMapping("/api/don-hang")
public class DonHangController {
  @PostMapping
  public ResponseEntity<?> tao(@Valid @RequestBody DonHangDto dto, BindingResult result) {
    if (result.hasErrors()) {
      var loi = result.getFieldErrors().stream().collect(
        Collectors.toMap(fe -> fe.getField(), fe -> fe.getDefaultMessage(), (a, b) -> a));
      // Rule nghiệp vụ: ngày kết thúc phải sau ngày bắt đầu
      if (dto.getNgayBatDau() != null && dto.getNgayKetThuc() != null && !dto.getNgayKetThuc().isAfter(dto.getNgayBatDau())) {
        loi.put("ngayKetThuc", "Ngày kết thúc phải sau ngày bắt đầu");
      }
      return ResponseEntity.badRequest().body(loi);
    }
    return ResponseEntity.status(201).build();
  }
}
~~~

@Valid tự động chạy Bean Validation trước khi controller (giống AOP/interceptor). BindingResult chứa lỗi từng field.

### Bảng trade-off

| Lúc kiểm tra | Ưu điểm | Nhược điểm |
|---|---|---|
| Client (blur + đổi trường điều khiển) | Ngay lập tức, UX mượt, không chờ mạng | Dễ bị bỏ qua (tắt JavaScript, gọi API trực tiếp) |
| Server (@Valid) | Quyết định cuối, an toàn, không thể bỏ qua | Chờ phản hồi mạng, hiển thị lỗi sau bấm Lưu |

### Lỗi hay gặp
- Chỉ validate client: attacker gọi API trực tiếp, bỏ qua số thẻ/CVV, dữ liệu rác vào cơ sở dữ liệu.
- Kiểm tra điều kiện chỉ một lần khi tạo form: người dùng đổi từ chuyển khoản sang thẻ tín dụng, ô số thẻ hiện ra nhưng không đánh bắt buộc, bấm Lưu không báo lỗi.
- Gắn lỗi server vào field đang ẩn: người dùng không thấy ô, không biết sửa gì. Giải pháp: toast tổng hợp cho lỗi field ẩn.
- Quên validate chéo (ngày kết thúc trước ngày bắt đầu) ở server: client có thể bỏ qua, dữ liệu ngược ngày vào cơ sở dữ liệu.

### Ví dụ đời thực
Form đặt hàng bảo hiểm, 2000 đơn/tháng. Ban đầu chỉ validate khi bấm Lưu, 6% đơn nhập sai số thẻ (ít hơn 12 chữ số) mới biết sau khi chờ server 2 giây. Thêm validate ngay khi blur và khi đổi phương thức thanh toán: tỉ lệ đơn bị từ chối do số thẻ sai giảm xuống dưới 0.5%, thời gian chờ phản hồi server giảm vì không gửi form sai định dạng. Một ngày, server trả 400 lỗi soThe đã tồn tại (đơn hàng trùng), client gán vào ô số thẻ, người dùng sửa và gửi lại thành công.

### Trả lời mẫu khi phỏng vấn
Tôi thiết kế validate hai lớp. Client-side: biến form lưu từng trường, hàm validate chạy ngay khi trường điều khiển thay đổi (ví dụ chọn thẻ tín dụng thì số thẻ và CVV trở thành bắt buộc) và khi người dùng rời khỏi mỗi ô (blur), hiển thị lỗi ngay dưới ô liên quan, không đợi bấm Lưu. Server-side: Spring Boot dùng Jakarta Bean Validation (@Valid, @NotBlank, @Email, @Pattern) trên DTO, controller có BindingResult; nếu sai trả HTTP 400 kèm map {tên trường: thông báo lỗi}. Client nhận map, gán vào từng field tương ứng; nếu field đang ẩn do điều kiện, hiển thị toast tổng hợp. Cross-field validation (ngày kết thúc sau ngày bắt đầu) chạy cả client và server. Lỗi hay gặp: chỉ validate client thì attacker gọi API trực tiếp đưa dữ liệu rác vào cơ sở dữ liệu; kiểm tra điều kiện một lần lúc tạo form thì đổi phương thức không kích hoạt bắt buộc mới; lỗi server gắn vào field ẩn khiến người dùng không biết sửa gì. Trong phỏng vấn tôi nhấn mạnh: client để trải nghiệm, server là nguồn sự thật, validate điều kiện phải chạy lại khi trường điều khiển thay đổi, map lỗi server theo field, toast cho lỗi ẩn.

> Senior tip: Luôn validation server trước khi ghi cơ sở dữ liệu, coi client validation chỉ là hỗ trợ trải nghiệm. Rule nghiệp vụ cần database (trùng mã đơn hàng, tồn kho, hạn mức) viết trong service/controller và trả lỗi theo field để client hiển thị chính xác, không trả lỗi chung chung.
`,
  tags: ['vue3', 'form', 'validation', 'spring-boot', 'bean-validation', 'conditional-validation'],
  follow: ['validate lại khi trường điều khiển thay đổi', 'map lỗi Bean Validation theo field', 'toast cho lỗi field ẩn']
},
{
  id: 'frontend-062',
  topic: 'frontend',
  level: 'lead',
  q: 'Ở một app Vue 3 lớn có khoảng 60 màn hình, bạn phân loại state thành state server (dữ liệu lấy từ API), state UI (modal, tab, bộ lọc, nháp form) và state URL (trang, tìm kiếm, sắp xếp, kích thước trang). Nơi nào nên giữ từng loại, Pinia khác props/emit/provide/inject thế nào khi app lớn, và khi nào KHÔNG nên dùng Pinia? Hãy nêu tiêu chí, ví dụ, lỗi production như đăng xuất, SSR và nhiều tab, cách đồng bộ URL, và cách test.',
  a: `**Tóm tắt:** Chia state thành ba loại: state server (dữ liệu từ API), state UI (modal, tab, nháp form) và state URL (filter, trang, sắp xếp). Dữ liệu server nên có một lớp cache/store theo entity, không nhân bản vào nhiều nơi; state UI chỉ một component thì để trong component, phải sống xuyên route hoặc dùng bởi nhiều cây không cùng cha thì dùng Pinia; state URL nên nằm trong query string để chia sẻ, F5 và back/forward đúng. props/emit cho quan hệ cha-con trực tiếp, provide/inject cho một subtree feature, Pinia cho state toàn app. Không dùng Pinia cho dữ liệu server đã có cache tốt, state chỉ một màn hình, hoặc secret.

### Ba loại state và nơi đặt
| Loại | Ví dụ | Nơi đặt | Vì sao |
|---|---|---|---|
| State server | danh sách đơn hàng, profile, tồn kho | một cache/store theo entity, key gồm bộ lọc/sort/trang | nhiều component cần cùng dữ liệu và nguồn là server |
| State UI cục bộ | dropdown mở, hover, vị trí scroll, nháp form một màn hình | ref/reactive trong component | chết khi component unmount là hợp lý, tránh store phình |
| State UI sống xuyên route | wizard, giỏ hàng, cài đặt | Pinia | cần tồn tại khi rời/return và dùng bởi nhiều cây không cùng cha |
| State URL | filter, trang, sắp xếp, tab, từ khóa tìm kiếm | router query | link chia sẻ được, F5/back/forward giữ đúng ngữ cảnh |
| Auth/session | token, profile người dùng | cookie HttpOnly ở server; Pinia chỉ chứa profile sau login | secret không nên nằm trong localStorage hay store persist |

### Pinia, props/emit, provide/inject: tiêu chí
- props/emit: dữ liệu đi từ cha xuống con theo một chiều, sự kiện ngược lại lên cha. Hợp cho quan hệ trực tiếp một đến hai cấp; con không sửa prop trực tiếp, mà emit thay đổi hoặc gọi action ở cha.
- provide/inject: truyền dữ liệu qua nhiều cấp trong cùng một subtree, ví dụ theme, ngữ cảnh form, ngôn ngữ. Hợp cho subtree feature, không nên dùng cho state toàn app vì coupling ẩn và khó test; nên expose computed/readonly để consumer không sửa trực tiếp.
- Pinia: state sống xuyên route, cần nhiều action/computed dùng chung, hoặc phải reset rõ ràng khi đăng xuất. Dùng setup store với ref/reactive, computed, action; dùng storeToRefs khi destructure state/computed để giữ reactive, action có thể destructure vì đã bind.
- Khi KHÔNG dùng Pinia: state chỉ một component và chết với component; dữ liệu server đã có lớp cache tốt và không cần logic phức tạp; app nhỏ mà một store sẽ phình toàn cục; secret hoặc dữ liệu cá nhân nhạy cảm không nên persist.

### URL là nguồn sự thật của view state
Filter, trang, sắp xếp, kích thước trang và tab mà người dùng có thể muốn chia sẻ hoặc quay lại nên nằm trong query string. Input search có thể giữ trạng thái cục bộ, nhưng sau debounce thì viết vào URL; khi URL đổi, đọc lại state và tải dữ liệu. Đừng đồng bộ hai chiều vô hạn: input cục bộ -> URL sau debounce, URL -> state khi dữ liệu ngoài hoặc back/forward. Đổi filter thường phải reset trang về 1; giữ page cũ sẽ dẫn tới trang rỗng. Không đưa toàn bộ object form dài vào URL, và không đưa secret/token vào query.

~~~text
const route = useRoute();
const router = useRouter();
const filter = computed(() => String(route.query.q ?? ''));
const page = computed(() => Number(route.query.page ?? 1) || 1);

watch(filter, () => router.replace({ query: { ...route.query, page: 1 } }));
watch(page, () => router.replace({ query: { ...route.query, page: String(page.value) } }));
~~~

### Pinia, reset, SSR, nhiều tab
Pinia tạo một instance Pinia cho app; store là singleton trong app đó, state reactive, action có thể gọi API. Với setup store, $reset không có sẵn nên tự viết để đưa state về ban đầu, gồm cả state lỗi và trạng thái loading. Khi đăng xuất, reset đúng store và xoá cache server-side; nếu có persist plugin, chỉ persist field an toàn, không persist token hay PII toàn bộ. Với SSR, mỗi request cần Pinia riêng; dùng Pinia module-level chung cho mọi request có thể làm state người dùng trước rò sang người sau. Với nhiều tab, có thể lắng nghe storage event hoặc refetch khi focus, nhưng không ghi đè dữ liệu mới hơn một cách mù quáng; ưu tiên server làm nguồn sự thật và so sánh updatedAt/version nếu cần.

~~~java
@PostMapping("/auth/logout")
public ResponseEntity<Void> logout(HttpServletResponse response) {
  // Xoá cookie session ở server; client reset Pinia/cache sau khi nhận 204
  ResponseCookie cookie = ResponseCookie.from("SESSION", "")
    .path("/").maxAge(0).httpOnly(true).secure(true).sameSite(SameSite.Lax).build();
  response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
  return ResponseEntity.noContent().build();
}
~~~

### Bảng trade-off
| Lựa chọn | Ưu điểm | Nhược điểm |
|---|---|---|
| Component local | Ít state, sống đúng vòng đời | Mất khi rời route, khó chia sẻ |
| props/emit | Rõ ràng, một chiều, dễ test | Phải truyền qua nhiều cấp, dễ nặng |
| provide/inject | Giảm prop drilling trong subtree | Coupling ẩn, không hợp state toàn app |
| Pinia | Chia sẻ xuyên route, action/reset rõ | Phình global nếu lạm dụng, phải reset |
| URL | Share, refresh, back/forward | Không phù hợp dữ liệu lớn/secret, cần đồng bộ |

### Lỗi hay gặp
- Nhân bản dữ liệu server trong nhiều store hoặc trong component: hai bản lệch sau mutation; chỉ một nguồn, invalidate đúng entity/tag sau khi sửa.
- Filter/page có cả trong store và URL: hai nguồn sự thật, back/refresh sai; chọn URL cho view state.
- Logout chỉ xoá token nhưng không reset Pinia/cache: người kế tiếp thấy giỏ hàng, filter, tên của người trước; test trên cùng trình duyệt.
- SSR dùng một Pinia/module-level cho mọi request: state rò giữa request; mỗi request tạo app/Pinia riêng.
- Persist toàn bộ store vào localStorage: XSS đọc được token/PII; chỉ persist field an toàn, xoá khi logout, ưu tiên cookie HttpOnly cho session.
- Destructure state bằng const mà không storeToRefs: mất reactive; action thì destructure được.
- Dùng provide/inject cho state toàn app: coupling ẩn, khó biết ai thay đổi; chỉ dùng cho subtree.
- Form nháp một màn hình nằm trong Pinia toàn cục: store phình, khó undo; dùng local hoặc draft storage có debounce, chỉ lên Pinia khi wizard/xuyên route.

### Ví dụ đời thực
App bán bảo hiểm có khoảng 60 màn hình, 8.000 phiên/ngày. Lỗi: logout chỉ xoá token localStorage, không reset Pinia, nên sau 2 giây người B đăng nhập trên cùng máy thấy giỏ hàng và bộ lọc cuối của người A; khoảng 14 ticket hỗ trợ/quý. Đồng thời filter/page nằm cả trong store và URL, nên bấm back về trang 3 sau khi đã đổi filter. Sửa: logout gọi $reset cho store auth/cart/checkout/ui, xoá cache và key persist không cần, server huỷ session, đồng bộ filter/page sang query string và reset page khi đổi filter; tách 4 store theo domain, mỗi store có $reset rõ ràng. Test đăng xuất assert cart rỗng và URL về mặc định. Kết quả: 0 ticket về dữ liệu người dùng cũ, back/refresh đúng trang, store giảm từ 620 xuống 180 dòng và reset chỉ còn vài chỗ gọi.

### Trả lời mẫu khi phỏng vấn
Tôi phân loại state theo nguồn sống và phạm vi. Dữ liệu từ server là state server: tôi dùng một lớp cache/store theo entity, key gồm bộ lọc, sắp xếp và trang, và chỉ một bản sao; sau mutation tôi invalidate đúng tag/entity, không copy dữ liệu này vào ba store. State UI chỉ dùng trong một component thì để ref cục bộ; nếu phải sống qua route hoặc dùng bởi nhiều cây không cùng cha, tôi dùng Pinia setup store với action và reset. State của view như filter, trang, sắp xếp, tab nên nằm trong query string vì link chia sẻ được, F5 và back/forward vẫn đúng; không đưa cả object form dài vào URL. props/emit cho cha-con trực tiếp một đến hai cấp, provide/inject cho subtree feature như theme hoặc ngữ cảnh form, còn Pinia cho state toàn app. Lỗi hay gặp là logout chỉ xoá token mà không reset Pinia và cache nên người B thấy dữ liệu A; SSR dùng một Pinia module-level cho mọi request nên rò user; persist cả token/PII vào localStorage bị XSS. Tôi sửa bằng logout gọi reset, xoá cache, server huỷ session, mỗi request SSR có Pinia riêng, và test assert rỗng sau đăng xuất. Tôi cũng tách store theo domain và chỉ persist field an toàn.

> Senior tip: Coi URL là nguồn sự thật của view state, server là nguồn sự thật của dữ liệu, Pinia là nơi tạm của state client sống xuyên route; ba nguồn này không được trùng lặp.
`,
  tags: ['vue3', 'pinia', 'state-management', 'router', 'ssr', 'architecture'],
  follow: ['vì sao không nên lặp dữ liệu server trong nhiều store', 'cách reset Pinia và cache khi đăng xuất', 'khi nào dùng provide/inject thay Pinia trong một feature']
},
{
  id: 'frontend-063',
  topic: 'frontend',
  level: 'senior',
  q: 'Bảng 10.000 dòng đã bật virtual scroll nhưng khi gõ tìm kiếm hoặc bấm sắp xếp ở client, mỗi lần tốn 700–900 ms, CPU máy trạm 100% và bị nhảy frame; dữ liệu vẫn nằm trong client vì app cần xem nhanh khi lọc. Bạn đo và sửa thế nào? Vì sao virtual scroll không giải quyết được? Chi phí nào, ngưỡng nào, khi nào chuyển lọc/sắp xếp lên server, khi nào giữ client (offline/báo cáo), và làm sao đo trước/sau để tránh tối ưu sai?',
  a: `**Tóm tắt:** Virtual scroll chỉ giảm số node DOM và lần render, không giảm công xử lý dữ liệu. Mỗi gõ vẫn phải filter 10.000 dòng, sắp xếp O(n log n), định dạng cột, rồi mới cập nhật cửa sổ khoảng 40 dòng; 700–900 ms là pipeline dữ liệu cộng layout/paint, không phải 10.000 node. Cần đo trên dữ liệu thật, tách pha filter/sort/format/render/paint, debounce và hủy kết quả cũ; khi dữ liệu lớn và cần index thì chuyển filter/sort lên server, trả DTO từng trang; khi cần offline/báo cáo hoặc rule phức tạp thì giữ client nhưng giảm work bằng index prebuilt, Web Worker, memo, row component, chiều cao cố định, và đặt ngưỡng bằng đo. Tránh tối ưu sai: thêm memo khi gốc là O(n log n), hoặc đẩy lên server khi dữ liệu 2.000 dòng và cần offline.

### Vì sao virtual scroll không đủ
- 10.000 dòng, 30 cột: mỗi keystroke filter O(n), sort O(n log n), tạo mảng mới, có thể format 300.000 ô (10.000 x 30) nếu computed format toàn bộ, dù chỉ 40 dòng hiển thị.
- Virtual scroll tái sử dụng DOM, nhưng vẫn phải tính dữ liệu và cập nhật nội dung 40 dòng; chi phí chính nằm trước render.
- Long task trên 50 ms làm mất frame; CPU 100%, mobile tệ hơn; đo chiều cao động thêm chi phí đo/layout.
- Sort comparator dùng locale/date/Object có thể đắt; thiếu tie-breaker khiến thứ tự không ổn định.
- Nếu filtered array mới, v-for và virtual scroll recompute; nếu row component nhận prop object mới, có thể re-render nhiều hơn cần.

### Đo trước khi sửa
- Dùng dataset production-size: 10.000 dòng, 30 cột, dữ liệu thật (đơn hàng, ngày, tiền), không phải 100 dòng.
- Chrome DevTools Performance: ghi lại khi gõ một ký tự; xem long task, phân bổ Scripting/Rendering/Painting, call tree của hàm filter/sort/format, FPS/CPU, số node DOM, memory.
- Thêm performance.mark/measure quanh từng pha (filter, sort, format, vnode, paint) và đo p95 qua 20 thao tác, cả cold và warm; một lần 890 ms không đủ kết luận.
- Kiểm tra network: dữ liệu đã trong RAM thì không tính parse; nếu gọi API thì tách thời gian mạng và thời gian xử lý.
- Ví dụ số: filter 120 ms, sort 260 ms, format 180 ms, diff/vnode 180 ms, paint 150 ms, tổng khoảng 890 ms; virtual scroll chỉ giảm phần diff/paint của 10.000 xuống 40 node.

### Thiết kế lại
- Debounce input 150–300 ms; dùng requestAnimationFrame để gộp nhiều lần gõ; với server, hủy request cũ và dùng token/phiên bản để response cũ không ghi đè response mới.
- Nếu giữ client: chuẩn hoá dữ liệu tìm kiếm (chuẩn hoá chữ, hoa/thường, khoang trống), dựng index sẵn (Map hoặc trigram) thay vì duyệt 10.000 object mỗi gõ; tách format hiển thị khỏi dữ liệu (chỉ format dòng hiển thị hoặc cache theo giá trị); dùng Web Worker cho filter/sort nặng nếu đo cho thấy main thread bị chặn, nhưng chuyển data có chi phí nên không mặc định; memo kết quả theo (query, sort, version dữ liệu); key ổn định, row component memo, tránh tạo object/function mới trong render; chiều cao dòng cố định nếu có thể để virtual scroll không phải đo động; CSS contain và tránh đọc/ghi layout trong vòng lặp.
- Nếu lên server: gửi query/sort/pagination; server dùng index trên cột lọc/sort, tránh LIKE bắt đầu bằng % nếu không có full-text/trigram; trả DTO projection không trả entity có lazy relation; tránh N+1; cân nhắc cost COUNT; nén response; không gửi 10.000 dòng chỉ để lọc. Nếu cần chọn/xoá hết, dùng job/export server thay vì load all.
- Ngưỡng: không có con số tuyệt đối; dưới 2.000 dòng, dòng đơn giản, cần offline thì client thường ổn; 5.000–10.000 dòng với 30 cột/format nặng thì server hoặc worker; nhưng phải đo p95 trên máy yếu và mạng thật. Với báo cáo offline, chỉ cache phần cần (ví dụ 2.000 dòng) chứ không phải toàn bộ.
- Chọn/xem toàn bộ: export/streaming server; selection theo ID, không load toàn bộ chỉ để export.

~~~java
@Service
public class DonHangTimKiemService {
  private final DonHangRepository repo;

  public DonHangTimKiemService(DonHangRepository repo) { this.repo = repo; }

  public Page<DonHangVo> timKiem(String q, Pageable pageable) {
    // Trả DTO projection: không trả entity, tránh lazy loading và lộ field
    return repo.timKiem(q, pageable).map(DonHangVo::from);
  }
}
~~~

### Bảng trade-off
| Yếu tố | Giữ client | Chuyển server |
|---|---|---|
| Kích thước | Nhỏ, cần offline | Lớn, nhiều dữ liệu |
| Độ trễ | 0 ms, tức thì | 50–300 ms cộng mạng |
| Index | Index in-memory, hạn chế | Index DB, mạnh hơn |
| Offline | Có thể | Không |
| Chi phí | CPU/máy trạm, RAM | Server/DB, latency |
| Phức tạp | Ít endpoint | Nhiều query/index, cache |

### Lỗi hay gặp
- Tối ưu sai: thêm memo/virtual scroll khi bottleneck là sort O(n log n) hoặc query DB; đo trên 1.000 dòng rồi production 10.000.
- Debounce quá dài (500–800 ms) thấy lag; quá ngắn tốn server; không hủy request cũ nên response cũ đè response mới.
- Sort client mặc định string cho ngày/số, locale, thiếu tie-breaker; server sort khác client nên trang nhảy/trùng/thiếu.
- Server query thiếu index, LIKE bắt đầu bằng %, COUNT đắt, N+1, trả entity nên DB CPU cao dù client nhẹ.
- Virtual scroll với danh sách lọc: tổng chiều cao thay đổi nên scroll nhảy; cần reset/anchor khi filter đổi; chiều cao động đo sai.
- Gửi 10.000 dòng cho search/export; JSON parse/memory/bandwidth, mobile; export nên job/stream.
- Web Worker chuyển 10.000 object có chi phí; đo trước, ưu tiên index/cache.
- Cache sau mutation stale; invalidate theo entity/tag; optimistic update phải rollback.

### Ví dụ đời thực
Bảng đơn hàng nội bộ 10.000 dòng, 30 cột, 2.000 người dùng/ngày. Trước: gõ 3 ký tự tốn 890 ms, CPU 100%, 15 frame drop; virtual scroll chỉ 40 node nhưng filter/sort/format tốn 560 ms. Sửa: debounce 200 ms, server filter/sort với index trên ma_donhang và ngay_tao, trả DTO 50 dòng/trang; p95 180 ms, CPU 25%, không drop. Báo cáo offline 2.000 dòng giữ client với index prebuilt và Web Worker, 120 ms. Ticket bảng chậm giảm từ 40 xuống 4/ngày.

### Trả lời mẫu khi phỏng vấn
Tôi không kết luận chỉ vì virtual scroll; tôi đo pha trên dữ liệu 10.000 dòng và 30 cột. Kết quả thường là filter/sort/format tốn nhiều hơn render: 120 ms filter, 260 ms sort, 180 ms format, 180 ms diff, 150 ms paint. Virtual scroll chỉ giảm 10.000 node xuống khoảng 40 node, nên nó không cứu được O(n log n) của sort hay việc format 300.000 ô. Tôi debounce 200 ms, hủy request cũ và ưu tiên kết quả mới; nếu dữ liệu lớn và cần index, tôi chuyển filter/sort lên server, trả DTO 50 dòng/trang, dùng index và tránh LIKE bắt đầu bằng %; nếu cần offline hoặc rule phức tạp, tôi giữ client nhưng dựng index prebuilt, format lazy/cache, memo, row component, chiều cao cố định, và chỉ cân nhắc Web Worker khi đo cho thấy main thread bị chặn. Tôi đặt ngưỡng bằng p95 trên máy yếu, không bằng cảm giác; export/all-selection dùng job server thay vì load hết. Kết quả: p95 180 ms, CPU 25%, ticket giảm 90%.

> Senior tip: Profile theo pha và đo trên dữ liệu thật; virtual scroll chỉ giải quyết render, không giải quyết filter/sort/format. Chuyển lên server khi dữ liệu lớn và cần index, giữ client khi offline/nhánh phức tạp, đặt ngưỡng bằng đo.
`,
  tags: ['vue3', 'performance', 'virtual-scroll', 'large-table', 'profiling', 'pagination'],
  follow: ['vì sao debounce và hủy request cũ cần cùng nhau', 'khi nào Web Worker đáng cho 10.000 dòng', 'cách xử lý scroll khi danh sách lọc thay đổi']
},
{
  id: 'frontend-064',
  topic: 'frontend',
  level: 'senior',
  q: 'Form đặt hàng 60 trường, server trả lỗi theo field (Bean Validation và rule nghiệp vụ). Bạn thiết kế luồng validate và hiển thị lỗi để người dùng không bị phiền: khi nào validate onBlur, onChange hay chỉ submit, debounce thế nào, sao cho không re-render toàn bộ form mỗi ký tự, làm sao map lỗi server lồng nhau/global (ví dụ lines[0].sku) vào đúng ô và summary, aria-invalid/aria-describedby, focus lỗi đầu tiên, và xử lý lỗi 400/422 khi đang sửa? Hãy nêu contract client-server, lỗi hay gặp và production example.',
  a: `**Tóm tắt:** Validate theo chuỗi tương tác: chưa chạm thì không báo lỗi; khi blur hoặc submit thì báo; sau khi đã có lỗi thì validate realtime với debounce để lỗi tự hết khi sửa. Không validate mỗi ký tự ngay từ đầu, và không gán object lỗi mới để buộc toàn form re-render; chỉ cập nhật field hoặc section. Server là nguồn sự thật, trả lỗi theo field/path lồng (ví dụ lines[0].sku) và global; client map về đúng ô, lỗi global vào summary, field ẩn vào toast/summary; 400 cho sai định dạng/thiếu, 422 cho nghiệp vụ, giữ nguyên dữ liệu, focus lỗi đầu tiên, dùng aria-invalid/aria-describedby, summary role alert. Contract dùng chung và test để tránh lệch; async unique/limit chỉ server hoặc endpoint kiểm tra riêng debounce, submit vẫn kiểm tra lại.

### Khi nào validate
- Chưa interact: không báo lỗi đỏ, chỉ có marker bắt buộc nếu cần; tránh nói bắt buộc khi người dùng đang gõ.
- Blur: validate field khi người dùng rời ô; hợp lý vì đã xong ô đó.
- Change: chỉ rule realtime (mạnh mật khẩu, định dạng nhanh) hoặc sau khi đã có lỗi; debounce 200–400 ms cho async; abort/token để response cũ không áp dụng.
- Submit: validate toàn bộ, focus lỗi đầu tiên, scroll vào view, hiện summary; nếu lỗi ở field ẩn do điều kiện, đưa vào summary/toast.
- Sau lỗi đầu: validate field khi sửa để dọn lỗi; không bật lỗi mới cho field chưa chạm.
- Cross-field/conditional: computed reactive khi dependency đổi; server validate lại; field ẩn required thì clear giá trị/lỗi hoặc server không yêu cầu khi ẩn; đừng để lỗi field ẩn chặn submit mà người dùng không thấy.

### Tránh re-render toàn form
- Vue: form reactive/deep, errors reactive object; cập nhật errors.value[field] = msg thay vì errors.value = {...}; nếu dùng computed cho từng lỗi, chỉ component field phụ thuộc mới re-render.
- Tách form theo section/component; truyền form object hoặc composable context, tránh một component 60 trường với nhiều subtree nặng; props/emit hoặc provide/inject cho form context.
- Tránh tạo mảng/object mới trong template/computed mỗi keystroke nếu không cần; key ổn định; dùng v-memo cho row/static nếu đo cho cần.
- Disable submit khi submitting bằng flag, không disable toàn bộ input; chặn double submit; server vẫn kiểm tra trùng/quyền.
- Accessibility: aria-invalid, aria-describedby trỏ tới id lỗi, error summary ở đầu role alert hoặc aria-live polite, focus lỗi đầu tiên và scroll vào view; không focus mỗi keystroke; màu không phải chỉ dấu duy nhất; hiển thị marker bắt buộc.

### Map lỗi server và contract
Response nên có shape ổn định, ví dụ { errors: { "lines[0].sku": "Mã hàng không tồn tại", form: "..." } } hoặc ProblemDetail. Map đường dẫn bracket/dot sang field component; nhiều lỗi cùng field thì hiện list hoặc lỗi đầu kèm tổng số; lỗi global vào summary, không gắn vào field đầu; field ẩn vào toast/summary; field lạ vào summary và log. Dùng code lỗi thay vì message hardcode nếu client đa ngôn ngữ. 400 cho body sai định dạng/thiếu bắt buộc, 422 cho JSON hợp lệ nhưng vi phạm nghiệp vụ, 409 cho conflict (trùng/version) nếu API dùng; thống nhất contract và test. Chỉ lặp rule cú pháp ở client cho UX; rule phụ thuộc dữ liệu server (trùng, tồn kho, hạn mức) để server, có thể có endpoint kiểm tra riêng debounce nhưng submit vẫn kiểm tra lại.

~~~java
public class OrderFormDto {
  @NotBlank private String customerId;
  @NotEmpty @Valid private List<LineDto> lines;
  @NotNull private BigDecimal total;
}
public class LineDto {
  @NotBlank private String sku;
  @Min(1) private int qty;
}
~~~

~~~java
@Service
public class OrderService {
  private final SkuRepository repo;

  public OrderService(SkuRepository repo) { this.repo = repo; }

  public Map<String, String> nguoiDungSai(OrderFormDto dto) {
    Map<String, String> errors = new LinkedHashMap<>();
    for (int i = 0; i < dto.getLines().size(); i++) {
      if (!repo.skuTonTai(dto.getLines().get(i).getSku()))
        errors.put("lines[" + i + "].sku", "Mã hàng không tồn tại");
    }
    return errors; // gộp với lỗi Bean Validation trước khi trả 422
  }
}
~~~

### Bảng thời điểm validate
| Tình huống | Nên validate | Lý do |
|---|---|---|
| Chưa nhập, chưa blur | Không báo đỏ | Tránh làm phiền |
| Blur | Field | Người dùng đã xong ô |
| Đã có lỗi, đang sửa | Field realtime, debounce | Dọn lỗi, không nhảy |
| Submit | Toàn bộ + summary + focus | Chốt trước khi gửi |
| Async unique/limit | Debounce, abort, server | Tránh race/leakage |

### Lỗi hay gặp
- Validate mỗi ký tự từ đầu: người dùng thấy bắt buộc khi mới gõ, dễ bỏ cuộc.
- Gán object errors/form mới mỗi lần: toàn form re-render, 200 ms/keystroke, mobile jank; cập nhật theo key và tách component.
- Chỉ client: attacker gọi API trực tiếp, dữ liệu rác vào database; server là nguồn sự thật.
- Path lỗi lồng không khớp: server lines[0].sku, client lines.0.sku hoặc flat, lỗi không hiện; cần canonical path/map.
- Global error gắn field đầu: sai ô; phải summary.
- Field ẩn vẫn required/error: submit không chạy mà không thấy lỗi; clear/handle, server rule theo điều kiện.
- Async race: response cũ đè mới; abort/token/cache theo giá trị.
- Double submit: không flag/disabled nên tạo đơn trùng; client flag + server unique/409.
- 400/422 không thống nhất: client coi 422 là lỗi mạng nên không hiện lỗi; thống nhất contract.
- Mất dữ liệu khi lỗi/reload: giữ form/draft, không reset.
- i18n: server message hardcode tiếng Việt cho client tiếng Anh; trả code và localize client.

### Ví dụ đời thực
Form đặt hàng 60 trường, 3.000 đơn/ngày. Trước: chỉ validate khi submit, 18% abandon, 45 ticket/ngày, mỗi lần sửa một lỗi, gõ mỗi ký tự re-render 220 ms. Sau: validate onBlur, sau lỗi đầu realtime debounce 250 ms, cập nhật errors theo key, tách section, summary và aria, map lines[0].sku, thống nhất 400/422; abandon 8%, ticket 12/ngày, render 20 ms, không mất dữ liệu.

### Trả lời mẫu khi phỏng vấn
Tôi validate theo chuỗi tương tác. Khi người dùng chưa chạm ô thì không báo lỗi đỏ; khi blur tôi validate field, khi submit tôi validate toàn bộ và focus lỗi đầu tiên. Sau khi đã có lỗi, tôi validate realtime với debounce 250 ms để lỗi tự hết khi người dùng sửa, nhưng không validate mỗi ký tự ngay từ đầu vì gây khó chịu. Trên Vue tôi không gán object errors mới mỗi lần gõ; tôi cập nhật theo key và tách form theo section, nên chỉ phần liên quan re-render; với 60 trường, thời gian render giảm từ 220 ms xuống 20 ms. Server là nguồn sự thật: DTO dùng Jakarta Bean Validation cho cú pháp, service trả lỗi nghiệp vụ như mã hàng không tồn tại, gộp thành map path lồng như lines[0].sku và lỗi global; 400 cho sai định dạng, 422 cho nghiệp vụ. Client map path về đúng ô, lỗi global vào summary, field ẩn vào toast, giữ nguyên dữ liệu, dùng aria-invalid/aria-describedby và focus lỗi đầu tiên. Async unique/check có debounce và hủy request cũ, submit vẫn kiểm tra lại. Tôi cũng dùng schema/hằng số chung và test contract để client-server không lệch.

> Senior tip: Validate theo chuỗi tương tác: chưa chạm thì im lặng, blur thì báo, sau lỗi đầu thì realtime để dọn; server là nguồn sự thật và map path lồng về đúng ô.
`,
  tags: ['vue3', 'form', 'validation', 'accessibility', 'spring-boot', 'bean-validation', 'ux'],
  follow: ['vì sao không nên validate mỗi ký tự ngay từ đầu', 'cách map path lồng lines[0].sku về ô', 'xử lý lỗi global và field ẩn']
},
);
