(window.LESSONS = window.LESSONS || []).push(
{
  id: 'lesson-architecture-001',
  track: 'architecture',
  order: 1,
  title: 'Parking Lot: Strategy cho tính phí và Factory cho loại xe',
  level: 'senior',
  minutes: 30,
  goals: [
    'Dẫn dắt buổi LLD từ yêu cầu đến sơ đồ class và lý do chọn pattern',
    'Áp dụng Strategy cho bảng giá theo giờ và Factory cho phân loại xe',
    'Xử lý concurrency khi nhiều xe vào cùng một tầng và tránh deadlock',
  ],
  body: `**Tóm tắt:** Thiết kế bãi đỗ xe nhiều tầng với Strategy tính phí và Factory tạo xe, tách biệt thuật toán giá thành khỏi logic tìm chỗ và hỗ trợ thêm bảng giá mới mà không sửa code cũ.

### LLD bắt đầu từ câu hỏi làm rõ, không từ sơ đồ
Trong vòng phỏng vấn LLD, interviewer không muốn bạn vẽ UML ngay lập tức. Họ muốn bạn đi theo quy trình: **làm rõ yêu cầu** (loại xe, số tầng, cách tính phí, có cần đặt trước chỗ không), **xác định entity chính** (Vehicle, ParkingSpot, ParkingFloor, Ticket, PricingStrategy), **vẽ quan hệ** (một tầng chứa nhiều chỗ, một chỗ chứa tối đa một xe), **chọn pattern** và **giải thích vì sao**, rồi mới nói đến concurrency và mở rộng.

### Bài toán Parking Lot
Yêu cầu điển hình: bãi đỗ xe nhiều tầng, mỗi tầng có nhiều chỗ, hỗ trợ nhiều loại xe (motorcycle, compact car, large truck), tính phí theo giờ hoặc theo giờ cố định, có khả năng thêm bảng giá mới cho ngày lễ mà không sửa code tính phí cũ.

### Entity và quan hệ
~~~text
ParkingLot
  |-- ParkingFloor (1..n)
        |-- ParkingSpot (1..n)
              |-- Vehicle (0..1)
Ticket
PricingStrategy (interface)
  |-- HourlyPricing
  |-- FlatRatePricing
  |-- HolidayPricing
VehicleFactory (interface / abstract)
  |-- MotorcycleFactory
  |-- CarFactory
  |-- TruckFactory
~~~

Mỗi tầng có một danh sách chỗ; mỗi chỗ có trạng thái (available / occupied / reserved) và kích thước (small, medium, large). Xe phải khớp kích thước với chỗ. Khi xe vào, hệ thống tìm chỗ phù hợp ở tầng gần nhất (hoặc theo chiến lược điều phối), tạo ticket, tính phí qua Strategy.

Sơ đồ dưới đây tóm tắt các bước từ lúc xe tới cổng đến khi đậu, kèm điểm rẽ nhánh khi hết chỗ:
~~~flow
title: Luồng một xe vào bãi đỗ
dir: TB
in[Xe tới cổng] -> floor{Tìm tầng gần nhất}
floor -> spot{Còn chỗ khớp kích thước?}
spot -> full[Báo hết chỗ]: không
spot -> hold[Giữ chỗ, tạo Ticket]: có
hold -> fee[Gọi Strategy.calculateFee]
fee -> park[Đậu xe, chỗ = occupied]
~~~

### Strategy cho tính phí
PricingStrategy định nghĩa phương thức {{calculateFee(durationMinutes, vehicleType)}}. Mỗi chiến lược thực hiện công thức riêng. Khi thêm bảng giá ngày lễ, bạn viết một lớp mới kế thừa Strategy và đăng ký vào factory hoặc injector; các lớp tính phí cũ không bị sửa — đúng nguyên tắc Open/Closed (OCP).

Điểm quan trọng khi trả lời phỏng vấn: Strategy tách **thuật toán thay đổi** khỏi **đối tượng sử dụng**. ParkingLot không cần biết giá được tính theo giờ, theo ngày hay theo loại xe; nó chỉ gọi {{strategy.calculateFee}}. Nhờ vậy cùng một bãi có thể đổi bảng giá theo mùa, theo khung giờ hoặc theo hợp đồng khách hàng mà không chạm vào logic tìm chỗ.

### Factory cho phân loại xe
VehicleFactory tạo đối tượng Vehicle từ dữ liệu đầu vào (biển số, loại). Nếu người dùng nhập sai loại hoặc thêm loại xe mới (ví dụ xe điện có kích thước riêng), bạn thêm một factory mới mà không sửa logic tìm chỗ chính. Điều này giữ nguyên Single Responsibility (SRP): factory chỉ chịu trách nhiệm tạo đối tượng.

### SOLID áp dụng ở đâu
- **SRP:** Ticket chỉ lưu dữ liệu vé; PricingStrategy chỉ tính tiền; SpotAllocator chỉ tìm chỗ.
- **OCP:** thêm bảng giá hoặc loại xe mới bằng lớp mới, không sửa lớp cũ.
- **DIP:** ParkingLot phụ thuộc interface {{PricingStrategy}} và {{VehicleFactory}}, không phụ thuộc lớp cụ thể.
- **ISP:** interface nhỏ, mỗi interface một nhóm hành vi; không nhồi mọi thứ vào một interface khổng lồ.

### Trade-off khi chọn pattern
| Phương án | Ưu điểm | Nhược điểm | Khi nào chọn |
|---|---|---|---|
| if-else trong một service | Ít lớp, dễ đọc với 2-3 loại | Mỗi lần thêm loại phải sửa hàm lớn, dễ hồi quy | Prototype, ít thay đổi |
| Strategy + Factory | Mở rộng độc lập, test từng phần | Thêm lớp, cần đăng ký | Bài toán có nhiều biến thể giá/loại xe |
| Rule engine cấu hình | Đổi giá không cần deploy | Phức tạp vận hành, khó debug | Bảng giá thay đổi hằng ngày |

### Concurrency và edge case
Nhiều xe có thể cùng yêu cầu vào cùng một tầng. Nếu dùng một khoá cho cả tầng, hiệu năng giảm mạnh. Cách tốt hơn là khoá theo từng chỗ (fine-grained lock) hoặc dùng cấu trúc đồng thời (ví dụ ConcurrentHashMap ánh xạ chỗ -> trạng thái) và kiểm tra trạng thái bằng CAS. Phải tránh deadlock khi một xe cần chuyển từ tầng A sang tầng B vì tầng B đầy; tốt nhất là không cho phép di chuyển giữa tầng khi đã đậu.

### Mở rộng
Nếu cần hỗ trợ đặt chỗ trước (reservation), thêm entity Reservation gắn với user và thời gian bắt đầu. Khi xe đến, kiểm tra reservation và chuyển chỗ từ reserved sang occupied. Nếu cần tính phí theo từng phút chính xác, Strategy nhận thêm timestamp bắt đầu và kết thúc; khi xe ra, hệ thống tính chênh lệch thời gian và áp dụng chiến lược phù hợp theo khung giờ.

### Liên hệ phỏng vấn
Interviewer thường hỏi tiếp: "Nếu bãi đỗ có 10.000 chỗ và cần tìm chỗ trống trong < 10 ms, bạn dùng cấu trúc dữ liệu gì?". Trả lời senior: giữ một danh sách chỗ trống theo kích thước (ví dụ PriorityQueue hoặc ConcurrentSkipList) cho mỗi tầng, cập nhật khi có xe vào/ra. Nếu hỏi về SOLID: Strategy thể hiện Open/Closed, Factory thể hiện Dependency Inversion (DIP) khi ParkingLot phụ thuộc vào interface thay vì lớp cụ thể.

> Senior tip: trong LLD thực tế, tôi luôn vẽ một bảng trade-off ngắn trước khi chọn pattern: Strategy giúp thay đổi hành vi động nhưng thêm lớp trừu tượng; Factory giảm phụ thuộc trực tiếp nhưng cần cơ chế đăng ký. Nếu thời gian giới hạn, tôi chọn Strategy cho phần tính phí vì đó là phần thay đổi thường xuyên nhất theo yêu cầu kinh doanh.
`,
  exercises: [
    {
      title: 'Tạo ticket và tính phí bằng Strategy',
      prompt: `Hoàn thiện class {{TicketService}} nhận một {{PricingStrategy}} và tạo {{Ticket}} cho một xe. Phương thức {{calculateFee(long minutes)}} gọi chiến lược; {{Ticket}} lưu mã vé, thời gian vào và số tiền đã tính. Starter có sẵn interface {{PricingStrategy}} và class {{Ticket}}.

Yêu cầu:
- Không sửa interface {{PricingStrategy}} hoặc class {{Ticket}}.
- Nếu chiến lược trả về số âm hoặc 0, coi là lỗi và ném {{IllegalArgumentException}}.
- Phải có ít nhất một bài tập kiểm tra trường hợp thêm chiến lược mới (HolidayPricing) mà không sửa code cũ.`,
      starter: `interface PricingStrategy {
    int calculateFee(long minutes, String vehicleType);
}

class Ticket {
    private final String code;
    private final long entryTime;
    private final int fee;

    Ticket(String code, long entryTime, int fee) {
        this.code = code; this.entryTime = entryTime; this.fee = fee;
    }
    String code() { return code; }
    long entryTime() { return entryTime; }
    int fee() { return fee; }
}

class TicketService {
    private final PricingStrategy strategy;

    TicketService(PricingStrategy strategy) {
        this.strategy = strategy;
    }

    Ticket issueTicket(String code, long entryTime, long minutes, String vehicleType) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name);
    }
    public static void main(String[] args) {
        PricingStrategy hourly = (m, v) -> (int) Math.max(1, m / 60.0 * 10);
        TicketService s = new TicketService(hourly);
        check("basic fee", s.issueTicket("T1", 1000, 120, "car").fee() == 20);

        PricingStrategy flat = (m, v) -> 50;
        TicketService s2 = new TicketService(flat);
        check("flat rate", s2.issueTicket("T2", 2000, 30, "truck").fee() == 50);

        PricingStrategy holiday = (m, v) -> (v.equals("truck") ? 100 : 30);
        TicketService s3 = new TicketService(holiday);
        check("holiday truck", s3.issueTicket("T3", 3000, 10, "truck").fee() == 100);
        check("holiday car", s3.issueTicket("T4", 3100, 10, "car").fee() == 30);

        boolean thrown = false;
        try {
            PricingStrategy bad = (m, v) -> -5;
            new TicketService(bad).issueTicket("T5", 4000, 10, "car");
        } catch (IllegalArgumentException e) { thrown = true; }
        check("negative fee throws", thrown);

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `interface PricingStrategy {
    int calculateFee(long minutes, String vehicleType);
}

class Ticket {
    private final String code;
    private final long entryTime;
    private final int fee;

    Ticket(String code, long entryTime, int fee) {
        this.code = code; this.entryTime = entryTime; this.fee = fee;
    }
    String code() { return code; }
    long entryTime() { return entryTime; }
    int fee() { return fee; }
}

class TicketService {
    private final PricingStrategy strategy;

    TicketService(PricingStrategy strategy) {
        if (strategy == null) throw new IllegalArgumentException("strategy null");
        this.strategy = strategy;
    }

    Ticket issueTicket(String code, long entryTime, long minutes, String vehicleType) {
        int fee = strategy.calculateFee(minutes, vehicleType);
        if (fee <= 0) throw new IllegalArgumentException("fee must be positive");
        return new Ticket(code, entryTime, fee);
    }
}`,
      hints: [
        'Trong {{issueTicket}}, gọi {{strategy.calculateFee}} và kiểm tra kết quả trước khi tạo {{Ticket}}.',
        'Nếu cần thêm chiến lược mới, tạo một lớp implement {{PricingStrategy}}; {{TicketService}} không cần biết chi tiết đó.',
      ],
      explain: `Bài tập này kiểm tra khả năng áp dụng Strategy đúng cách: {{TicketService}} phụ thuộc vào interface {{PricingStrategy}}, không phụ thuộc vào lớp cụ thể. Khi thêm chiến lược ngày lễ, bạn chỉ cần tạo đối tượng mới truyền vào constructor; không sửa {{TicketService}}. Đây là minh chứng cho Open/Closed Principle trong thực tế. Lỗi hay gặp là quên kiểm tra kết quả từ chiến lược (ví dụ giá âm do lỗi tính toán) hoặc truyền null cho strategy.`
    },
  ],
  check: [
    {
      q: 'Trong thiết kế Parking Lot, vì sao dùng Strategy cho tính phí thay vì một hàm tính duy nhất?',
      options: [
        'Để giảm số dòng code',
        'Để thêm bảng giá mới mà không sửa code cũ (Open/Closed)',
        'Để tăng tốc độ tính toán',
        'Để tránh dùng interface',
      ],
      answer: 1,
      explain: `Strategy cho phép thêm chiến lược mới bằng cách tạo lớp mới implement interface; code tính phí hiện tại không bị sửa — đúng nguyên tắc Open/Closed.`
    },
    {
      q: 'Factory cho loại xe giúp giảm phụ thuộc trực tiếp vào lớp cụ thể nào?',
      options: [
        'ParkingSpot',
        'Ticket',
        'Vehicle',
        'PricingStrategy',
      ],
      answer: 2,
      explain: `Factory tạo đối tượng {{Vehicle}} từ dữ liệu đầu vào; code chính chỉ phụ thuộc vào abstract class hoặc interface {{Vehicle}}, không phụ thuộc trực tiếp vào {{Car}} hay {{Truck}}.`
    },
    {
      q: 'Nếu nhiều xe cùng yêu cầu một chỗ trống cuối cùng, cách tránh deadlock tốt nhất là gì?',
      options: [
        'Dùng một khoá toàn cục cho cả bãi',
        'Khoá theo từng chỗ và kiểm tra trạng thái bằng CAS',
        'Không cho xe vào nữa',
        'Dùng synchronized trên lớp ParkingLot',
      ],
      answer: 1,
      explain: `Khoá toàn cục làm giảm hiệu năng cực mạnh; khoá theo từng chỗ cho phép nhiều thao tác song song và tránh deadlock khi không cần khóa nhiều chỗ cùng lúc.`
    },
  ],
  related: ['architecture-003', 'architecture-010', 'design-004'],
  tags: ['parking-lot', 'strategy-pattern', 'factory-pattern', 'LLD'],
},
{
  id: 'lesson-architecture-002',
  track: 'architecture',
  order: 2,
  title: 'Elevator: State pattern và chiến lược điều phối',
  level: 'senior',
  minutes: 30,
  goals: [
    'Mô phỏng trạng thái thang máy bằng State pattern và chuyển đổi xác định',
    'So sánh chiến lược điều phối FCFS và SCAN và chọn theo tải',
    'Xử lý mô phỏng theo tick thời gian mà không phụ thuộc đồng hồ thực',
  ],
  body: `**Tóm tắt:** Mô phỏng thang máy bằng State pattern với từng trạng thái là một lớp riêng, kết hợp chiến lược điều phối FCFS/SCAN/LOOK để chọn thang phù hợp theo tải.

### Vấn đề Elevator
Một toà nhà có nhiều thang máy, mỗi thang có nhiều tầng. Mỗi thang có các trạng thái: {{IDLE}}, {{MOVING_UP}}, {{MOVING_DOWN}}, {{DOOR_OPEN}}. Khi có yêu cầu từ tầng (gọi thang) hoặc từ bên trong (chọn tầng đích), hệ thống phải chọn thang phù hợp, di chuyển, mở cửa và đóng cửa đúng thời điểm.

### Sơ đồ class
~~~text
Elevator
  |-- ElevatorState (interface)
  |     |-- IdleState
  |     |-- MovingUpState
  |     |-- MovingDownState
  |     |-- DoorOpenState
  |     |-- OutOfServiceState  (mở rộng)
  |-- targetFloor, currentFloor, openTicks
Dispatcher (interface)
  |-- NearestCarStrategy  (FCFS)
  |-- ScanStrategy
  |-- LookStrategy
Building
  |-- Elevator (1..n)
  |-- Dispatcher
~~~

### State pattern cho thang
Thay vì dùng một biến trạng thái và một câu lệnh {{if-else}} dài, mỗi trạng thái là một lớp thực hiện interface {{ElevatorState}}. Phương thức {{handleRequest}} hoặc {{tick}} được gọi theo trạng thái hiện tại. Khi chuyển trạng thái, đối tượng hiện tại gọi {{elevator.setState(new MovingUpState())}}. Điều này giữ nguyên Single Responsibility: mỗi lớp chỉ chịu trách nhiệm cho hành vi của một trạng thái.

Điểm cốt lõi là **trạng thái sở hữu luật chuyển**. {{DoorOpenState}} biết rằng phải đếm đủ 3 tick trước khi đóng cửa; {{MovingUpState}} biết rằng mỗi tick chỉ được tăng một tầng và chỉ mở cửa khi đã tới đích. Nếu nhét các luật này vào một hàm {{tick}} khổng lồ, mỗi lần thêm trạng thái mới bạn phải sửa mọi nhánh if và rất dễ làm hỏng trạng thái cũ.

Sơ đồ trạng thái dưới đây cho thấy mỗi trạng thái chỉ chuyển sang vài trạng thái kế tiếp, và vòng lặp {{DOOR_OPEN -> IDLE}} là nơi door tự đóng sau 3 tick:
~~~flow
title: Máy trạng thái thang máy
dir: TB
idle[IDLE] -> up{Có yêu cầu?}
up -> movingUp[MOVING_UP]: có đích
up -> idle: không có đích
movingUp -> door[DOOR_OPEN]: tới tầng đích
movingDown[MOVING_DOWN] -> door
door -> idle: đủ 3 tick
door -> movingUp: còn đích mới
door -> movingDown: đổi chiều
~~~

### Chiến lược điều phối
Có nhiều chiến lược chọn thang cho một yêu cầu:
- **FCFS (First Come First Served):** yêu cầu đầu tiên được gán cho thang gần nhất. Đơn giản nhưng có thể gây tải không đều.
- **SCAN:** thang di chuyển theo một hướng, phục vụ tất cả yêu cầu trên đường đi, rồi đổi hướng khi đến cuối. Tối ưu cho tải đều nhưng có thể làm chậm yêu cầu ở chiều ngược lại.
- **LOOK:** giống SCAN nhưng chỉ đi đến yêu cầu xa nhất theo hướng hiện tại rồi đổi hướng; giảm số lần đổi chiều so với SCAN.

Khi thiết kế cho một toà nhà thực tế, tôi thường chọn SCAN hoặc LOOK cho thang chính và FCFS cho thang phụ (ví dụ thang hàng hoá). Lý do: SCAN giảm thời gian chờ trung bình khi tải phân bố đều, còn FCFS dễ triển khai và dễ hiểu cho người vận hành.

### Trade-off chiến lược điều phối
| Chiến lược | Thời gian chờ trung bình | Độ phức tạp | Rủi ro chính |
|---|---|---|---|
| FCFS | Cao khi tải lệch | Thấp | Thang gần nhất bận liên tục, thang xa nhàn |
| SCAN | Thấp khi tải đều | Trung bình | Yêu cầu ngược chiều phải chờ hết lượt |
| LOOK | Thấp, ít đổi chiều hơn SCAN | Trung bình | Cần theo dõi hướng và tập đích chính xác |

### SOLID áp dụng ở đâu
- **SRP:** mỗi state chỉ lo hành vi của một trạng thái; {{Dispatcher}} chỉ chọn thang; {{Elevator}} chỉ giữ dữ liệu và di chuyển.
- **OCP:** thêm {{OUT_OF_SERVICE}} hoặc thang chỉ phục vụ tầng chẵn bằng lớp state/strategy mới, không sửa các state đang chạy.
- **LSP:** mọi {{ElevatorState}} thay thế được cho nhau qua {{setState}} mà {{Elevator}} không cần biết lớp cụ thể.
- **DIP:** {{Building}} phụ thuộc interface {{Dispatcher}} và {{ElevatorState}}, không phụ thuộc lớp cài đặt.

### Mô phỏng theo tick
Vì bài tập LLD thường yêu cầu mô phỏng theo thời gian xác định, chúng ta dùng một đồng hồ giả (tích tắc) truyền vào phương thức {{tick(long now)}}. Mỗi tick mô phỏng một khoảng thời gian (ví dụ 1 giây). Khi thang ở trạng thái {{DOOR_OPEN}}, sau một số tick cố định (ví dụ 3 tick), nó tự động chuyển sang trạng thái di chuyển. Khi ở trạng thái di chuyển, mỗi tick giảm khoảng cách đến đích một đơn vị. Cách này cho phép test hoàn toàn xác định, không cần {{Thread.sleep}}.

### Edge case và mở rộng
- **Nhiều thang cùng phục vụ một yêu cầu:** phải đảm bảo chỉ một thang nhận yêu cầu; dùng một bộ điều phối trung tâm hoặc một cấu trúc nguyên tử (ví dụ ConcurrentHashMap lưu trạng thái yêu cầu).
- **Yêu cầu từ tầng nhưng thang đang đi hướng ngược lại:** chiến lược điều phối phải tính toán khoảng cách và hướng hiện tại để chọn thang phù hợp.
- **Thang bị lỗi:** thêm trạng thái {{OUT_OF_SERVICE}} và chuyển mọi yêu cầu sang các thang còn lại. Vì trạng thái là một interface, bạn thêm lớp mới và gọi {{setState}} mà không sửa các state cũ.
- **Thang quá tải:** thêm giới hạn số người trong cabin; khi vượt quá, thang từ chối nhận thêm yêu cầu cho đến khi có người ra.

### Liên hệ phỏng vấn
Interviewer thường hỏi: "Nếu bạn phải thêm một tính năng mới — ví dụ thang chỉ phục vụ tầng chẵn — bạn sửa những phần nào mà không phá code cũ?". Câu trả lời senior: thêm một lớp chiến lược mới hoặc một trạng thái con (ví dụ {{EvenOnlyMovingUpState}}) kế thừa từ trạng thái cơ bản, và đăng ký nó vào factory hoặc cấu hình; các trạng thái và chiến lược hiện tại không bị ảnh hưởng.

> Senior tip: trong một dự án thật, tôi từng thấy một lỗi nghiêm trọng khi thang chuyển từ {{DOOR_OPEN}} sang {{MOVING_UP}} ngay lập tức mà không kiểm tra xem cửa đã đóng hoàn toàn chưa. Đó là lý do tôi luôn thêm một trạng thái trung gian {{DOOR_CLOSING}} và kiểm tra thời gian đóng cửa trước khi cho phép di chuyển, dù điều đó làm tăng số trạng thái.
`,
  exercises: [
    {
      title: 'Mô phỏng thang máy bằng State pattern theo tick',
      prompt: `Hoàn thiện class {{Elevator}} dùng interface {{ElevatorState}} để mô phỏng theo tick. Mỗi tick:
- Nếu trạng thái là {{DOOR_OPEN}} và đã đủ 3 tick, chuyển sang {{IDLE}} nếu không có đích, hoặc sang {{MOVING_UP}} / {{MOVING_DOWN}} nếu có đích mới.
- Nếu đang di chuyển, mỗi tick tiến một tầng; khi tới đích thì mở cửa.
- {{requestUp(int floor)}} và {{requestDown(int floor)}} chỉ nhận tầng hợp lệ theo hướng (cao hơn / thấp hơn tầng hiện tại) và trong khoảng 1..maxFloor.

Yêu cầu:
- Không dùng {{Thread.sleep}}; mọi thời gian tính bằng số tick.
- Cửa phải mở đúng 3 tick trước khi thang di chuyển tiếp.
- Thang phải chấp nhận một {{ElevatorState}} mới qua {{setState}} mà không cần sửa class {{Elevator}} (ví dụ trạng thái bảo trì).`,
      starter: `interface ElevatorState {
    String name();
    void tick(Elevator e);
}

class Elevator {
    private final int maxFloor;
    private int currentFloor;
    private ElevatorState state;

    Elevator(int maxFloor) {
        this.maxFloor = maxFloor;
        this.currentFloor = 1;
    }

    String state() { throw new UnsupportedOperationException("TODO"); }
    int currentFloor() { return currentFloor; }
    void setState(ElevatorState s) { this.state = s; }
    void requestUp(int floor) { throw new UnsupportedOperationException("TODO"); }
    void requestDown(int floor) { throw new UnsupportedOperationException("TODO"); }
    void tick() { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
    static int p = 0, n = 0;
    static void check(String name, boolean ok) {
        n++; if (ok) { p++; System.out.println("PASS " + name); } else System.out.println("FAIL " + name);
    }
    static class MaintenanceState implements ElevatorState {
        public String name() { return "OUT_OF_SERVICE"; }
        public void tick(Elevator e) { }
    }
    public static void main(String[] args) {
        Elevator e = new Elevator(10);
        check("initial state", e.state().equals("IDLE") && e.currentFloor() == 1);
        e.requestUp(5);
        for (int i = 0; i < 4; i++) e.tick();
        check("after 4 ticks at floor 5", e.currentFloor() == 5);
        check("arrival opens door", e.state().equals("DOOR_OPEN"));
        e.tick();
        check("door still open after 1 tick", e.state().equals("DOOR_OPEN"));
        e.tick();
        check("door still open after 2 ticks", e.state().equals("DOOR_OPEN"));
        e.tick();
        check("door closes after 3 ticks", e.state().equals("IDLE"));

        Elevator e2 = new Elevator(5);
        e2.requestUp(3);
        for (int i = 0; i < 2; i++) e2.tick();
        check("moving up reaches floor 3", e2.currentFloor() == 3 && e2.state().equals("DOOR_OPEN"));
        for (int i = 0; i < 3; i++) e2.tick();
        e2.requestDown(1);
        for (int i = 0; i < 2; i++) e2.tick();
        check("moving down reaches floor 1", e2.currentFloor() == 1 && e2.state().equals("DOOR_OPEN"));

        Elevator e3 = new Elevator(10);
        e3.requestUp(4);
        for (int i = 0; i < 3; i++) e3.tick();
        check("at floor 4 with door open", e3.currentFloor() == 4 && e3.state().equals("DOOR_OPEN"));
        e3.requestUp(7);
        for (int i = 0; i < 3; i++) e3.tick();
        check("request during open door is queued", e3.state().equals("MOVING_UP"));
        for (int i = 0; i < 3; i++) e3.tick();
        check("queued request served after door closes", e3.currentFloor() == 7 && e3.state().equals("DOOR_OPEN"));

        Elevator e4 = new Elevator(5);
        e4.requestUp(0);
        e4.requestDown(9);
        e4.tick();
        check("invalid floors ignored", e4.state().equals("IDLE") && e4.currentFloor() == 1);

        Elevator e5 = new Elevator(5);
        e5.setState(new MaintenanceState());
        e5.requestUp(3);
        for (int i = 0; i < 5; i++) e5.tick();
        check("new state without editing Elevator", e5.state().equals("OUT_OF_SERVICE") && e5.currentFloor() == 1);

        System.out.println("RESULT " + p + "/" + n);
    }
}`,
      reference: `interface ElevatorState {
    String name();
    void tick(Elevator e);
}

class Elevator {
    private final int maxFloor;
    private int currentFloor;
    private int targetFloor = -1;
    private ElevatorState state = new IdleState();

    Elevator(int maxFloor) {
        this.maxFloor = maxFloor;
        this.currentFloor = 1;
    }

    String state() { return state.name(); }
    int currentFloor() { return currentFloor; }
    int targetFloor() { return targetFloor; }
    void setState(ElevatorState s) { this.state = s; }

    void requestUp(int floor) {
        if (floor < 1 || floor > maxFloor || floor <= currentFloor) return;
        targetFloor = floor;
        if (state.name().equals("IDLE")) startMoving();
    }

    void requestDown(int floor) {
        if (floor < 1 || floor > maxFloor || floor >= currentFloor) return;
        targetFloor = floor;
        if (state.name().equals("IDLE")) startMoving();
    }

    void tick() { state.tick(this); }

    void startMoving() {
        if (targetFloor == -1) return;
        if (targetFloor > currentFloor) setState(new MovingUpState());
        else if (targetFloor < currentFloor) setState(new MovingDownState());
        else setState(new DoorOpenState());
    }

    void moveOneFloor(int delta) { currentFloor += delta; }

    void arrive() {
        targetFloor = -1;
        setState(new DoorOpenState());
    }
}

class IdleState implements ElevatorState {
    public String name() { return "IDLE"; }
    public void tick(Elevator e) { e.startMoving(); }
}

class MovingUpState implements ElevatorState {
    public String name() { return "MOVING_UP"; }
    public void tick(Elevator e) {
        if (e.currentFloor() < e.targetFloor()) {
            e.moveOneFloor(1);
            if (e.currentFloor() == e.targetFloor()) e.arrive();
        } else {
            e.arrive();
        }
    }
}

class MovingDownState implements ElevatorState {
    public String name() { return "MOVING_DOWN"; }
    public void tick(Elevator e) {
        if (e.currentFloor() > e.targetFloor()) {
            e.moveOneFloor(-1);
            if (e.currentFloor() == e.targetFloor()) e.arrive();
        } else {
            e.arrive();
        }
    }
}

class DoorOpenState implements ElevatorState {
    private int openTicks = 0;

    public String name() { return "DOOR_OPEN"; }
    public void tick(Elevator e) {
        openTicks++;
        if (openTicks >= 3) {
            if (e.targetFloor() != -1) e.startMoving();
            else e.setState(new IdleState());
        }
    }
}`,
      hints: [
        'Trong {{tick}}, uỷ quyền cho {{state.tick(this)}}; mỗi state tự quyết định chuyển sang state nào.',
        'Đừng quên reset {{targetFloor}} khi tới đích, nếu không cửa sẽ mở lại ngay sau khi đóng.',
        'Với yêu cầu trong lúc cửa mở, chỉ ghi nhận đích; {{DoorOpenState}} sẽ khởi động di chuyển sau tick thứ 3.',
      ],
      explain: `Bài tập kiểm tra hai điều: State pattern thực sự (mỗi trạng thái là một lớp) và mô phỏng xác định theo tick. {{Elevator}} chỉ giữ dữ liệu và các thao tác chuyển tầng; luật chuyển trạng thái nằm trong từng state. Nhờ vậy, test có thể thêm {{MaintenanceState}} chỉ bằng cách implement {{ElevatorState}} và gọi {{setState}} — minh chứng Open/Closed. Lỗi hay gặp: quên reset đích sau khi mở cửa, hoặc cho thang di chuyển ngay trong tick cửa vừa đóng thay vì tick kế tiếp, khiến số tick lệch một đơn vị và test trở nên khó đoán.`
    },
  ],
  check: [
    {
      q: 'State pattern cho Elevator giúp giảm rủi ro gì so với một biến trạng thái và câu lệnh if dài?',
      options: [
        'Tăng số dòng code',
        'Giảm khả năng thêm trạng thái mới mà không sửa code cũ',
        'Đảm bảo mỗi trạng thái chỉ có hành vi của chính nó, giảm lỗi khi thêm trạng thái mới',
        'Tăng tốc độ mô phỏng',
      ],
      answer: 2,
      explain: `State pattern tách hành vi của từng trạng thái thành lớp riêng; thêm trạng thái mới (ví dụ {{OUT_OF_SERVICE}}) chỉ cần thêm lớp mới mà không sửa các lớp hiện tại.`
    },
    {
      q: 'Chiến lược SCAN so với FCFS khác nhau chủ yếu ở điểm nào?',
      options: [
        'SCAN luôn phục vụ yêu cầu gần nhất',
        'SCAN đi theo một hướng và phục vụ tất cả yêu cầu trên đường, rồi đổi hướng',
        'FCFS không cho phép đổi hướng',
        'SCAN chỉ hoạt động với một thang',
      ],
      answer: 1,
      explain: `SCAN di chuyển theo một chiều, phục vụ mọi yêu cầu trên đường đi; FCFS chỉ phục vụ yêu cầu đầu tiên nhận được.`
    },
    {
      q: 'Vì sao mô phỏng theo tick thay vì dùng thời gian thực?',
      options: [
        'Để giảm độ phức tạp thuật toán',
        'Để kiểm thử hoàn toàn xác định, không phụ thuộc đồng hồ thực',
        'Để tiết kiệm bộ nhớ',
        'Để tránh dùng interface',
      ],
      answer: 1,
      explain: `Tick giả cho phép kiểm tra hành vi chính xác theo từng bước; thời gian thực tạo ra test không ổn định (flaky) và khó kiểm soát.`
    },
  ],
  related: ['architecture-020', 'design-004'],
  tags: ['elevator', 'state-pattern', 'dispatch-strategy', 'simulation'],
},
{
  id: 'lesson-architecture-003',
  track: 'architecture',
  order: 3,
  title: 'Notification Service: Observer và nguyên tắc Open/Closed',
  level: 'mid',
  minutes: 25,
  goals: [
    'Dùng Observer để thêm subscriber mới mà không sửa code gửi thông báo',
    'Áp dụng Open/Closed cho kênh mới (Email, SMS, Push)',
    'Xử lý retry và template một cách tách biệt',
  ],
  body: `**Tóm tắt:** Xây dựng dịch vụ thông báo đa kênh bằng Observer pattern, cho phép thêm kênh mới (Email, SMS, Push) mà không sửa code gửi, cùng cơ chế retry và template tách biệt.

### Vấn đề thông báo đa kênh
Một hệ thống cần gửi thông báo cho người dùng qua nhiều kênh: Email, SMS, Push notification. Mỗi kênh có định dạng khác nhau, thời gian gửi khác nhau, và có thể thất bại. Nếu viết một hàm {{sendNotification}} chứa toàn bộ logic cho từng kênh, mỗi lần thêm kênh mới (ví dụ WhatsApp) bạn phải sửa hàm đó — vi phạm Open/Closed.

### Sơ đồ class
~~~text
NotificationService
  |-- List<Subscriber>
  |-- subscribe / unsubscribe / notify(Event)
Event
  |-- EventType (EMAIL | SMS | PUSH)
  |-- content
Subscriber (interface)
  |-- supports(EventType): boolean
  |-- notify(Event): void
  |-- EmailSubscriber
  |-- SmsSubscriber
  |-- PushSubscriber
  |-- DigestSubscriber   (mở rộng: nhận mọi loại)
NotificationChannel (interface)
  |-- EmailChannel / SmsChannel / PushChannel
RetryPolicy + TemplateEngine   (thành phần tách biệt)
~~~

### Observer cho subscriber

~~~flow
title: Observer: service thông báo cho subscriber
dir: TB
svc[NotificationService] -> sub1{Subscriber 1 hỗ trợ loại sự kiện?}
sub1 -> notify1[Gọi notify]: có
sub1 -> sub2{Subscriber 2 hỗ trợ?}: không
sub2 -> notify2[Gọi notify]: có
sub2 -> sub3[Subscriber kế tiếp]
~~~

Thay vì gọi trực tiếp từng kênh, hệ thống giữ một danh sách subscriber (các đối tượng thực hiện interface {{Subscriber}}). Khi có sự kiện cần thông báo, hệ thống gọi {{notify}} cho từng subscriber. Nếu muốn thêm SMS, bạn tạo một lớp mới implement {{Subscriber}} và đăng ký vào danh sách; không sửa code gửi sự kiện.

Cơ chế hoạt động gồm ba bước cố định: (1) service duyệt danh sách subscriber, (2) hỏi {{supports(type)}} để lọc, (3) gọi {{notify(event)}}. Nhờ bước lọc, một subscriber chỉ quan tâm Push sẽ không bị làm phiền bởi sự kiện Email. Đây chính là điểm khiến Observer phù hợp với bài toán pub/sub trong bộ nhớ: publisher không biết subscriber là ai, chỉ biết hợp đồng chung.

### Kênh mới và Open/Closed
Interface {{NotificationChannel}} định nghĩa các phương thức: {{send(Message message)}}, {{supports(MessageType type)}}, {{getRetryPolicy()}}. Mỗi kênh cụ thể ({{EmailChannel}}, {{SmsChannel}}, {{PushChannel}}) thực hiện interface này. Khi thêm kênh mới, bạn chỉ tạo lớp mới và đăng ký vào container hoặc factory; các kênh hiện tại không bị ảnh hưởng.

### SOLID áp dụng ở đâu
- **SRP:** {{NotificationService}} chỉ điều phối; kênh chỉ gửi; template chỉ dựng nội dung; retry chỉ quyết định thử lại.
- **OCP:** thêm subscriber hoặc kênh bằng lớp mới, không sửa vòng lặp notify.
- **LSP:** mọi subscriber tuân đúng hợp đồng {{supports}} / {{notify}}, thay thế được cho nhau.
- **ISP:** interface nhỏ, không bắt subscriber phải cài đặt phương thức không dùng.
- **DIP:** service phụ thuộc abstraction {{Subscriber}}, không phụ thuộc {{EmailSubscriber}}.

### Trade-off
| Cách tiếp cận | Ưu điểm | Nhược điểm | Khi nào dùng |
|---|---|---|---|
| Gọi trực tiếp từng kênh trong service | Ít lớp, dễ debug tuyến tính | Thêm kênh phải sửa service, khó test | 1-2 kênh cố định |
| Observer trong bộ nhớ | Mở rộng dễ, test bằng subscriber giả | Không bền khi restart, không scale ngang | Ứng dụng nhỏ, sự kiện nội bộ |
| Message queue + worker | Chịu tải lớn, retry bền vững, tách deploy | Hạ tầng phức tạp, cần idempotency | Hàng triệu thông báo |

### Retry và template
Retry và template phải tách biệt khỏi kênh gửi. Một lớp {{RetryPolicy}} định nghĩa số lần thử lại, khoảng chờ (backoff), và điều kiện nào được coi là lỗi tạm thời. Một lớp {{TemplateEngine}} tạo nội dung thông báo từ dữ liệu sự kiện và loại kênh. Việc tách biệt này cho phép bạn thay đổi chính sách retry cho một kênh cụ thể mà không ảnh hưởng đến các kênh khác.

### Edge case và mở rộng
- **Kênh bị lỗi liên tục:** sau số lần retry tối đa, hệ thống nên đánh dấu kênh đó là không khả dụng và chuyển sang kênh dự phòng (fallback) nếu có.
- **Thông báo trùng lặp:** nếu người dùng nhận thông báo qua cả Email và Push cho cùng một sự kiện, hệ thống cần một cơ chế deduplication (ví dụ lưu một khóa idempotency cho mỗi thông báo).
- **Tốc độ gửi:** nếu có hàng triệu người dùng cùng nhận thông báo, bạn cần một hàng đợi (message queue) và các worker xử lý song song; hệ thống gửi chỉ chịu trách nhiệm đẩy vào hàng đợi, không gửi trực tiếp.
- **Đăng ký trùng:** dùng {{Set}} thay vì {{List}} để một subscriber không nhận hai lần cùng một sự kiện.

### Liên hệ phỏng vấn
Interviewer thường hỏi: "Nếu bạn phải thêm một kênh mới mà không sửa bất kỳ file nào hiện có, bạn làm thế nào?". Trả lời senior: sử dụng một file cấu hình hoặc một registry tự động phát hiện các lớp mới (ví dụ qua annotation hoặc quét classpath), và đăng ký chúng vào container trong lúc khởi động. Điều này giữ nguyên nguyên tắc Open/Closed ở cả cấp độ code và cấu hình.

> Senior tip: tôi từng thấy một hệ thống sản xuất bị sập vì một kênh SMS bị lỗi và không có giới hạn retry; hệ thống liên tục thử lại và làm cạn tài nguyên CPU. Đó là lý do tôi luôn thêm một chính sách retry có cap và một cơ chế circuit breaker cho mỗi kênh trong thiết kế thực tế.
`,
  exercises: [
    {
      title: 'Đăng ký subscriber và gửi thông báo đúng kênh',
      prompt: `Hoàn thiện class {{NotificationService}}. Nó giữ danh sách {{Subscriber}} và cung cấp:
- {{subscribe(Subscriber s)}}: thêm subscriber, bỏ qua nếu null hoặc đã có.
- {{unsubscribe(Subscriber s)}}: xoá subscriber.
- {{notify(Event event)}}: gọi {{notify}} cho từng subscriber có {{supports(event.type())}} trả về true; bỏ qua nếu event null.

Interface {{Subscriber}} có {{boolean supports(EventType type)}} và {{void notify(Event event)}}. Class {{Event}} có {{EventType type}} và {{String content}}.

Yêu cầu:
- Không sửa interface {{Subscriber}} hoặc class {{Event}}.
- Subscriber không hỗ trợ loại sự kiện phải không nhận thông báo.
- Thêm subscriber mới (ví dụ nhận mọi loại sự kiện) phải hoạt động mà không sửa {{NotificationService}}.`,
      starter: `enum EventType { EMAIL, SMS, PUSH }

class Event {
    private final EventType type;
    private final String content;
    Event(EventType type, String content) { this.type = type; this.content = content; }
    EventType type() { return type; }
    String content() { return content; }
}

interface Subscriber {
    boolean supports(EventType type);
    void notify(Event event);
}

class NotificationService {
    // TODO: thêm danh sách subscriber và các phương thức
    void subscribe(Subscriber s) { throw new UnsupportedOperationException("TODO"); }
    void unsubscribe(Subscriber s) { throw new UnsupportedOperationException("TODO"); }
    void notify(Event event) { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
    static int p = 0, n = 0;
    static void check(String name, boolean ok) {
        n++; if (ok) { p++; System.out.println("PASS " + name); } else System.out.println("FAIL " + name);
    }
    static class Counting implements Subscriber {
        final EventType only;
        int count = 0;
        String last = "";
        Counting(EventType only) { this.only = only; }
        public boolean supports(EventType t) { return only == null || only == t; }
        public void notify(Event e) { count++; last = e.content(); }
    }
    public static void main(String[] args) {
        NotificationService svc = new NotificationService();
        Counting email = new Counting(EventType.EMAIL);
        Counting sms = new Counting(EventType.SMS);
        svc.subscribe(email);
        svc.subscribe(sms);

        svc.notify(new Event(EventType.EMAIL, "welcome"));
        check("routes email only", email.count == 1 && sms.count == 0);
        check("delivers content", email.last.equals("welcome"));

        svc.notify(new Event(EventType.SMS, "otp 123"));
        check("routes sms separately", sms.count == 1 && email.count == 1);

        Counting email2 = new Counting(EventType.EMAIL);
        svc.subscribe(email2);
        svc.notify(new Event(EventType.EMAIL, "second"));
        check("all matching subscribers receive", email.count == 2 && email2.count == 1);

        svc.subscribe(email);
        svc.notify(new Event(EventType.EMAIL, "third"));
        check("duplicate subscribe ignored", email.count == 3 && email2.count == 2);

        svc.unsubscribe(email2);
        svc.notify(new Event(EventType.EMAIL, "after"));
        check("unsubscribe stops delivery", email.count == 4 && email2.count == 2);

        Counting all = new Counting(null);
        svc.subscribe(all);
        svc.notify(new Event(EventType.PUSH, "promo"));
        check("new subscriber type works", all.count == 1 && all.last.equals("promo"));

        boolean safe = true;
        try { svc.notify(null); } catch (RuntimeException e) { safe = false; }
        check("null event ignored", safe);

        System.out.println("RESULT " + p + "/" + n);
    }
}`,
      reference: `import java.util.*;

enum EventType { EMAIL, SMS, PUSH }

class Event {
    private final EventType type;
    private final String content;
    Event(EventType type, String content) { this.type = type; this.content = content; }
    EventType type() { return type; }
    String content() { return content; }
}

interface Subscriber {
    boolean supports(EventType type);
    void notify(Event event);
}

class NotificationService {
    private final Set<Subscriber> subscribers = new LinkedHashSet<>();

    void subscribe(Subscriber s) {
        if (s != null) subscribers.add(s);
    }

    void unsubscribe(Subscriber s) {
        subscribers.remove(s);
    }

    void notify(Event event) {
        if (event == null) return;
        for (Subscriber s : subscribers) {
            if (s.supports(event.type())) s.notify(event);
        }
    }
}`,
      hints: [
        'Dùng {{Set}} (ví dụ {{LinkedHashSet}}) để tự động chặn đăng ký trùng.',
        'Trong {{notify}}, kiểm tra event null trước và gọi {{supports}} trước khi {{notify}} subscriber.',
      ],
      explain: `Bài tập kiểm tra Observer đúng nghĩa: service không biết subscriber cụ thể, chỉ biết hợp đồng {{supports}} / {{notify}}. Dùng {{Set}} giải quyết luôn edge case đăng ký trùng. Việc thêm {{Counting}} nhận mọi loại sự kiện trong test chứng minh Open/Closed: không có dòng nào trong {{NotificationService}} phải sửa. Lỗi hay gặp là lặp qua toàn bộ subscriber mà quên gọi {{supports}}, khiến người dùng nhận thông báo sai kênh; hoặc dùng {{List}} nên một subscriber đăng ký hai lần sẽ nhận hai thông báo.`
    },
  ],
  check: [
    {
      q: 'Nguyên tắc Open/Closed (OCP) áp dụng cho Notification Service như thế nào?',
      options: [
        'Sửa hàm notify mỗi lần thêm kênh mới',
        'Thêm lớp mới implement interface Subscriber mà không sửa code gửi',
        'Xoá các subscriber cũ',
        'Thay đổi interface Subscriber mỗi lần',
      ],
      answer: 1,
      explain: `OCP yêu cầu phần mềm mở rộng được (thêm hành vi) nhưng đóng lại với sửa đổi; thêm subscriber mới bằng lớp mới implement interface đáp ứng đúng điều đó.`
    },
    {
      q: 'Vì sao cần tách RetryPolicy và TemplateEngine khỏi kênh gửi?',
      options: [
        'Để giảm số dòng code',
        'Để có thể thay đổi chính sách retry hoặc mẫu nội dung độc lập cho từng kênh',
        'Để tránh dùng interface',
        'Để tăng tốc độ gửi',
      ],
      answer: 1,
      explain: `Tách biệt cho phép cấu hình retry và template riêng cho từng kênh mà không ảnh hưởng đến kênh khác.`
    },
    {
      q: 'Nếu có hàng triệu người dùng cùng nhận thông báo, hệ thống gửi nên làm gì?',
      options: [
        'Gửi trực tiếp từ hệ thống chính',
        'Đẩy vào hàng đợi và dùng worker xử lý song song',
        'Tắt thông báo',
        'Gọi từng subscriber trong một vòng lặp đồng bộ',
      ],
      answer: 1,
      explain: `Hàng đợi giúp tách tải gửi khỏi hệ thống chính và cho phép xử lý song song; gửi trực tiếp sẽ làm sập hệ thống.`
    },
  ],
  related: ['design-006', 'architecture-020', 'architecture-017'],
  tags: ['notification-service', 'observer-pattern', 'open-closed', 'retry'],
},
{
  id: 'lesson-architecture-004',
  track: 'architecture',
  order: 4,
  title: 'Vending Machine: State pattern, tiền thừa ít đồng nhất và hết hàng',
  level: 'mid',
  minutes: 30,
  goals: [
    'Cài state machine cho máy bán hàng tự động với trạng thái rõ ràng',
    'Tính tiền thừa ít đồng nhất khi số lượng mỗi mệnh giá có hạn',
    'Xử lý hết hàng, thiếu tiền và hết tiền lẻ mà không làm mất tiền người dùng',
  ],
  body: `**Tóm tắt:** Máy bán hàng tự động dùng State pattern quản lý luồng mua hàng, tính tiền thừa ít đồng nhất bằng quy hoạch động và kiểm tra đủ điều kiện trước khi nhả hàng.

### Vấn đề Vending Machine
Một máy bán hàng tự động có các trạng thái: {{WAITING_FOR_MONEY}}, {{SELECTING_ITEM}}, {{DISPENSING}}. Người dùng đưa tiền vào, chọn sản phẩm, nhận sản phẩm và nhận tiền thừa. Mỗi trạng thái có hành vi khác nhau: ở trạng thái chờ tiền, không thể chọn sản phẩm; ở trạng thái chọn sản phẩm, không thể thêm tiền; ở trạng thái nhả hàng, không thể đổi ý.

### Sơ đồ class
~~~text
VendingMachine
  |-- VendingState (interface)
  |     |-- WaitingForMoney
  |     |-- SelectingItem
  |     |-- DispensingState
  |     |-- MaintenanceState  (mở rộng, không sửa máy)
  |-- prices : Map<String,Integer>
  |-- stock  : Map<String,Integer>
  |-- cash   : Map<Integer,Integer>  (mệnh giá -> số đồng)
  |-- ChangeMaker (interface)
  |     |-- GreedyChangeMaker  (mệnh giá canonical)
  |     |-- DpChangeMaker      (tối ưu tổng quát)
Product
  |-- name, price
~~~

### State pattern cho máy
Mỗi trạng thái là một lớp thực hiện interface {{VendingState}}. Phương thức {{insert}}, {{select}} và {{refund}} được định nghĩa trong interface và thực hiện khác nhau tùy trạng thái. Khi người dùng thực hiện một hành động không phù hợp với trạng thái hiện tại (ví dụ chọn sản phẩm khi đang chờ tiền), phương thức trả về lỗi hoặc bỏ qua.

Lợi ích thực tế: mã lỗi và luật chuyển trạng thái nằm cùng một chỗ. Khi thêm trạng thái bảo trì, bạn tạo {{MaintenanceState}} từ chối mọi thao tác và gọi {{setState}} từ xa; không phải rải thêm câu lệnh if trong ba phương thức công khai.

### Trả tiền thừa ít đồng nhất
Khi người dùng đưa tiền nhiều hơn giá sản phẩm, hệ thống phải trả lại số tiền thừa bằng cách kết hợp các mệnh giá tiền có sẵn sao cho tổng số đồng tiền là ít nhất. Với bộ mệnh giá canonical (1, 5, 10, 25 hoặc 10, 50, 100, 200, 500), thuật toán greedy — luôn chọn mệnh giá lớn nhất có thể — cho kết quả tối ưu và rất nhanh.

Nhưng có hai cái bẫy. Thứ nhất, máy chỉ có **số lượng hữu hạn** mỗi mệnh giá, nên bước chọn phải lấy {{min(remaining / denomination, available)}}. Thứ hai, greedy không tối ưu với bộ mệnh giá không canonical: với {{1, 3, 4}} và amount 6, greedy cho 4+1+1 = 3 đồng trong khi 3+3 = 2 đồng là tối ưu. Khi yêu cầu là "ít đồng nhất" tuyệt đối, dùng quy hoạch động {{dp[i][a]}} = số đồng ít nhất dùng i mệnh giá đầu để đạt amount a, rồi truy vết số lượng từng mệnh giá.

### Hết hàng và hết tiền lẻ
Nếu sản phẩm đã hết, trạng thái {{SELECTING_ITEM}} phải từ chối yêu cầu chọn sản phẩm đó và giữ người dùng ở trạng thái hiện tại (hoặc chuyển về {{WAITING_FOR_MONEY}} nếu muốn). Nếu tiền lẻ không đủ để trả thừa, hệ thống phải kiểm tra trước khi chấp nhận giao dịch; nếu thiếu, từ chối và trả lại toàn bộ tiền đã nhận. Điều này đảm bảo tính nhất quán: người dùng không bao giờ nhận sản phẩm mà không nhận đủ tiền thừa chính xác.

Thứ tự kiểm tra quan trọng: **hết hàng → thiếu tiền → không trả được thừa → mới nhả hàng**. Nếu đảo thứ tự và trừ kho trước khi kiểm tra tiền lẻ, bạn sẽ rơi vào trạng thái không thể hoàn tác: hàng đã trừ nhưng giao dịch bị huỷ.

Sơ đồ dưới đây vẽ đúng thứ tự ba chốt kiểm tra — chỉ khi cả ba đều "đạt" thì máy mới chuyển sang {{DISPENSING}} và nhả hàng:
~~~flow
title: Ba chốt kiểm tra trước khi nhả hàng
dir: TB
sel[Chọn sản phẩm] -> stock{Còn hàng?}
stock -> out[Báo hết hàng]: không
stock -> fund{Đủ tiền?}: có
fund -> short[Báo thiếu tiền]: không
fund -> change{Trả được thừa?}: có
change -> refund[Hoàn tiền, huỷ giao dịch]: không
change -> disp[Chuyển DISPENSING]: có
disp -> give[Nhả hàng + trả thừa]
~~~

### Trade-off
| Cách tính tiền thừa | Ưu điểm | Nhược điểm | Khi nào dùng |
|---|---|---|---|
| Greedy | O(số mệnh giá), rất nhanh, dễ giải thích | Chỉ tối ưu với mệnh giá canonical | Máy có bộ mệnh giá chuẩn, lượng giao dịch lớn |
| DP theo amount | Tối ưu tuyệt đối, xử lý mệnh giá bất kỳ | O(amount × số mệnh giá), tốn bộ nhớ | Amount nhỏ, yêu cầu tối ưu chặt |
| Bảng tra trước | O(1) khi chạy | Cần cập nhật khi đổi kho tiền | Máy cố định, tải rất cao |

### SOLID áp dụng ở đâu
- **SRP:** state chỉ quyết định luồng; {{ChangeMaker}} chỉ tính phương án trả thừa; kho và két tiền do {{VendingMachine}} quản lý.
- **OCP:** thêm sản phẩm qua {{addProduct}}, thêm trạng thái qua lớp mới implement {{VendingState}}, thêm cách tính tiền qua {{ChangeMaker}} mới.
- **DIP:** {{VendingMachine}} phụ thuộc interface {{ChangeMaker}}; có thể thay greedy bằng DP mà không sửa máy.
- **ISP:** {{ChangeMaker}} chỉ có một phương thức đúng nhu cầu, không bắt cài đặt thừa.

### Mở rộng
Nếu cần thêm tính năng giảm giá (discount), bạn có thể thêm một chiến lược tính giá (tương tự Strategy trong Parking Lot) mà không sửa các trạng thái chính. Nếu cần hỗ trợ thanh toán bằng thẻ, bạn thêm một trạng thái mới {{PROCESSING_CARD}} và một lớp thực hiện giao diện thanh toán mới; các trạng thái cũ vẫn hoạt động bình thường. Nếu muốn thêm sản phẩm, chỉ cần gọi {{addProduct}} — logic trạng thái không phụ thuộc danh sách sản phẩm cụ thể.

### Liên hệ phỏng vấn
Interviewer thường hỏi: "Nếu bạn phải thêm một sản phẩm mới có giá khác, bạn sửa những phần nào?". Trả lời senior: bạn chỉ cần thêm sản phẩm vào kho dữ liệu; các trạng thái và logic tính tiền thừa không bị ảnh hưởng vì chúng phụ thuộc vào giá trị số học, không phụ thuộc vào danh sách sản phẩm cụ thể. Nếu hỏi về SOLID: State pattern thể hiện Open/Closed khi thêm trạng thái mới; tách logic tính giá khỏi trạng thái thể hiện Single Responsibility.

> Senior tip: trong một hệ thống sản xuất, tôi từng thấy lỗi nghiêm trọng khi máy bán hàng không kiểm tra tiền lẻ trước khi chấp nhận giao dịch, dẫn đến trường hợp người dùng nhận sản phẩm nhưng không nhận đủ tiền thừa vì máy thiếu tiền lẻ. Đó là lý do tôi luôn thêm bước kiểm tra khả năng trả thừa trước khi chuyển sang trạng thái {{DISPENSING}}, và luôn ghi log số đồng còn lại sau mỗi giao dịch để đối soát.
`,
  exercises: [
    {
      title: 'Tính tiền thừa ít đồng nhất với số lượng đồng có hạn',
      prompt: `Hoàn thiện {{ChangeCalculator.calculateChange(int amount, int[] denominations, int[] available)}}.

Trả về mảng {{result}} cùng độ dài với {{denominations}}, trong đó {{result[i]}} là số đồng mệnh giá {{denominations[i]}} cần trả, sao cho:
- Tổng tiền đúng bằng {{amount}}.
- Không dùng quá {{available[i]}} đồng cho mệnh giá thứ i.
- Tổng số đồng là **ít nhất** — kể cả khi bộ mệnh giá không canonical (ví dụ {{1, 3, 4}}).
- Nếu không thể trả đúng, trả về mảng rỗng.
- {{amount}} âm cũng trả về mảng rỗng; {{amount}} bằng 0 trả về mảng toàn số 0.`,
      starter: `class ChangeCalculator {
    int[] calculateChange(int amount, int[] denominations, int[] available) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int p = 0, n = 0;
    static void check(String name, boolean ok) {
        n++; if (ok) { p++; System.out.println("PASS " + name); } else System.out.println("FAIL " + name);
    }
    static int sum(int[] counts, int[] denoms) {
        int s = 0;
        for (int i = 0; i < counts.length; i++) s += counts[i] * denoms[i];
        return s;
    }
    static int coins(int[] counts) {
        int s = 0;
        for (int c : counts) s += c;
        return s;
    }
    public static void main(String[] args) {
        ChangeCalculator calc = new ChangeCalculator();

        int[] d1 = {10, 50, 100, 200, 500};
        int[] a1 = {10, 5, 3, 3, 2};
        int[] r1 = calc.calculateChange(370, d1, a1);
        check("canonical change exact", sum(r1, d1) == 370);
        check("canonical change minimal", coins(r1) == 5);
        for (int i = 0; i < d1.length; i++) check("canonical within stock " + d1[i], r1[i] <= a1[i]);

        int[] d2 = {100, 200};
        int[] a2 = {2, 0};
        int[] r2 = calc.calculateChange(200, d2, a2);
        check("respects unavailable denomination", sum(r2, d2) == 200 && r2[1] == 0 && r2[0] == 2);

        int[] d3 = {1, 3, 4};
        int[] a3 = {10, 10, 10};
        int[] r3 = calc.calculateChange(6, d3, a3);
        check("non-canonical minimal", sum(r3, d3) == 6 && coins(r3) == 2);

        int[] d4 = {100, 10};
        int[] a4 = {10, 10};
        int[] r4 = calc.calculateChange(375, d4, a4);
        check("impossible amount returns empty", r4.length == 0);

        int[] r5 = calc.calculateChange(0, d1, a1);
        check("zero amount is valid", sum(r5, d1) == 0 && coins(r5) == 0);

        int[] r6 = calc.calculateChange(-5, d1, a1);
        check("negative amount rejected", r6.length == 0);

        System.out.println("RESULT " + p + "/" + n);
    }
}`,
      reference: `class ChangeCalculator {
    int[] calculateChange(int amount, int[] denominations, int[] available) {
        int m = denominations.length;
        if (amount < 0) return new int[0];
        int[] result = new int[m];
        if (amount == 0) return result;

        int INF = Integer.MAX_VALUE / 2;
        int[][] dp = new int[m + 1][amount + 1];
        for (int[] row : dp) java.util.Arrays.fill(row, INF);
        dp[0][0] = 0;

        for (int i = 1; i <= m; i++) {
            int d = denominations[i - 1];
            int cap = available[i - 1];
            for (int a = 0; a <= amount; a++) {
                dp[i][a] = dp[i - 1][a];
                if (d <= 0) continue;
                int maxUse = Math.min(cap, a / d);
                for (int c = 1; c <= maxUse; c++) {
                    int prev = dp[i - 1][a - c * d];
                    if (prev + c < dp[i][a]) dp[i][a] = prev + c;
                }
            }
        }

        if (dp[m][amount] >= INF) return new int[0];

        int remaining = amount;
        for (int i = m; i >= 1; i--) {
            int d = denominations[i - 1];
            int cap = available[i - 1];
            for (int c = 0; c <= cap && c * d <= remaining; c++) {
                if (dp[i - 1][remaining - c * d] + c == dp[i][remaining]) {
                    result[i - 1] = c;
                    remaining -= c * d;
                    break;
                }
            }
        }
        return result;
    }
}`,
      hints: [
        'Với greedy, số đồng mỗi mệnh giá là {{min(remaining / denomination, available)}}; nhưng greedy không tối ưu với mệnh giá bất kỳ.',
        'Quy hoạch động: {{dp[i][a]}} là số đồng ít nhất dùng i mệnh giá đầu; chuyển bằng cách thử dùng c đồng mệnh giá thứ i.',
        'Sau khi tính dp, truy vết ngược từ {{dp[m][amount]}} để tìm số lượng từng mệnh giá.',
      ],
      explain: `Bài tập này cố tình dùng bộ mệnh giá không canonical {{1, 3, 4}} để chỉ ra greedy sai. Greedy cho 6 = 4 + 1 + 1 (3 đồng), còn tối ưu là 3 + 3 (2 đồng). Quy hoạch động có giới hạn số lượng xử lý đúng cả hai yêu cầu: đúng tổng tiền và ít đồng nhất. Lỗi hay gặp: chỉ kiểm tra tổng tiền mà quên giới hạn {{available}}, hoặc truy vết sai nên trả về số đồng không khớp dp.`
    },
    {
      title: 'VendingMachine: state machine và các bước kiểm tra trước khi nhả hàng',
      prompt: `Hoàn thiện {{VendingMachine}} dùng interface {{VendingState}} và {{ChangeMaker}} cho sẵn.

Luồng chuẩn:
1. {{insert(amount)}} chỉ hợp lệ khi đang {{WAITING_FOR_MONEY}} và mệnh giá đã nạp trong máy; cộng vào số dư, chuyển {{SELECTING_ITEM}}.
2. {{select(product)}} kiểm tra theo thứ tự: sản phẩm tồn tại và còn hàng → đủ tiền → có thể trả tiền thừa. Nếu ổn, chuyển {{DISPENSING}} và trả {{"OK"}}; nếu không, trả thông báo lỗi phù hợp và giữ trạng thái.
3. {{dispense()}} chỉ khi đang {{DISPENSING}}: trừ 1 sản phẩm, trả tiền thừa, về {{WAITING_FOR_MONEY}}.
4. {{refund()}} trả lại số dư và về {{WAITING_FOR_MONEY}}.

Yêu cầu:
- Nếu không thể trả đúng tiền thừa, huỷ giao dịch, hoàn tiền và **không** trừ kho.
- {{addProduct}} cho phép thêm sản phẩm mới mà không sửa class.
- Không dùng thư viện ngoài JDK.`,
      starter: `import java.util.*;

interface ChangeMaker {
    int[] makeChange(int amount, int[] denominations, int[] available);
}

class VendingMachine {
    VendingMachine(ChangeMaker changeMaker) { }
    void addProduct(String name, int price, int qty) { throw new UnsupportedOperationException("TODO"); }
    void loadCash(int denomination, int count) { throw new UnsupportedOperationException("TODO"); }
    String state() { throw new UnsupportedOperationException("TODO"); }
    int balance() { throw new UnsupportedOperationException("TODO"); }
    int lastChange() { throw new UnsupportedOperationException("TODO"); }
    int stockOf(String name) { throw new UnsupportedOperationException("TODO"); }
    String insert(int amount) { throw new UnsupportedOperationException("TODO"); }
    String select(String product) { throw new UnsupportedOperationException("TODO"); }
    String dispense() { throw new UnsupportedOperationException("TODO"); }
    String refund() { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
    static int p = 0, n = 0;
    static void check(String name, boolean ok) {
        n++; if (ok) { p++; System.out.println("PASS " + name); } else System.out.println("FAIL " + name);
    }
    static class Greedy implements ChangeMaker {
        public int[] makeChange(int amount, int[] denoms, int[] avail) {
            int[] r = new int[denoms.length];
            int rem = amount;
            for (int i = 0; i < denoms.length; i++) {
                int use = Math.min(rem / denoms[i], avail[i]);
                r[i] = use;
                rem -= use * denoms[i];
            }
            if (rem != 0) return new int[0];
            return r;
        }
    }
    static class NoChange implements ChangeMaker {
        public int[] makeChange(int amount, int[] denoms, int[] avail) { return new int[0]; }
    }
    public static void main(String[] args) {
        VendingMachine vm = new VendingMachine(new Greedy());
        check("initial state", vm.state().equals("WAITING_FOR_MONEY") && vm.balance() == 0);
        check("cannot select before money", !vm.select("Soda").equals("OK"));
        check("invalid money rejected", !vm.insert(-100).equals("OK") && vm.state().equals("WAITING_FOR_MONEY"));

        check("insert accepted", vm.insert(200).equals("OK"));
        check("selecting state", vm.state().equals("SELECTING_ITEM") && vm.balance() == 200);
        check("second insert rejected", !vm.insert(100).equals("OK") && vm.balance() == 200);

        check("select valid item", vm.select("Soda").equals("OK"));
        check("dispensing state", vm.state().equals("DISPENSING"));
        check("cannot refund while dispensing", !vm.refund().equals("OK"));
        check("dispense completes", vm.dispense().equals("OK"));
        check("change is 50", vm.lastChange() == 50);
        check("stock decremented", vm.stockOf("Soda") == 1 && vm.state().equals("WAITING_FOR_MONEY") && vm.balance() == 0);

        check("insufficient funds", vm.insert(50).equals("OK") && !vm.select("Soda").equals("OK"));
        check("insufficient keeps balance", vm.balance() == 50 && vm.stockOf("Soda") == 1);
        check("refund works", vm.refund().equals("OK") && vm.balance() == 0 && vm.state().equals("WAITING_FOR_MONEY"));

        vm.insert(200);
        vm.select("Chips");
        vm.dispense();
        check("second product sold out", vm.stockOf("Chips") == 0);
        vm.insert(100);
        check("out of stock rejected", !vm.select("Chips").equals("OK") && vm.stockOf("Chips") == 0);
        vm.refund();

        vm.addProduct("Tea", 120, 1);
        check("new product without editing machine", vm.stockOf("Tea") == 1);
        vm.insert(200);
        check("buy new product", vm.select("Tea").equals("OK") && vm.dispense().equals("OK") && vm.lastChange() == 80);

        VendingMachine noChange = new VendingMachine(new NoChange());
        noChange.insert(500);
        check("no change rejects sale", noChange.select("Soda").equals("no change"));
        check("no change refunds balance", noChange.balance() == 0 && noChange.state().equals("WAITING_FOR_MONEY"));
        check("no change keeps stock", noChange.stockOf("Soda") == 2);

        System.out.println("RESULT " + p + "/" + n);
    }
}`,
      reference: `import java.util.*;

interface ChangeMaker {
    int[] makeChange(int amount, int[] denominations, int[] available);
}

interface VendingState {
    String name();
    String insert(VendingMachine m, int amount);
    String select(VendingMachine m, String product);
    String refund(VendingMachine m);
}

class WaitingForMoney implements VendingState {
    public String name() { return "WAITING_FOR_MONEY"; }
    public String insert(VendingMachine m, int amount) {
        if (amount <= 0 || !m.accepts(amount)) return "invalid money";
        m.setBalance(amount);
        m.addCash(amount);
        m.setState(new SelectingItem());
        return "OK";
    }
    public String select(VendingMachine m, String product) { return "insert money first"; }
    public String refund(VendingMachine m) { return "nothing to refund"; }
}

class SelectingItem implements VendingState {
    public String name() { return "SELECTING_ITEM"; }
    public String insert(VendingMachine m, int amount) { return "money already inserted"; }
    public String select(VendingMachine m, String product) {
        if (m.stockOf(product) <= 0) return "out of stock";
        int price = m.priceOf(product);
        if (price < 0) return "unknown product";
        if (m.balance() < price) return "insufficient funds";
        int change = m.balance() - price;
        int[] plan = m.planChange(change);
        if (plan == null) {
            int refund = m.balance();
            m.removeCash(refund);
            m.setBalance(-refund);
            m.setState(new WaitingForMoney());
            return "no change";
        }
        m.beginDispense(product, plan, change);
        return "OK";
    }
    public String refund(VendingMachine m) {
        int refund = m.balance();
        m.removeCash(refund);
        m.setBalance(-refund);
        m.setState(new WaitingForMoney());
        return "OK";
    }
}

class DispensingState implements VendingState {
    public String name() { return "DISPENSING"; }
    public String insert(VendingMachine m, int amount) { return "not ready"; }
    public String select(VendingMachine m, String product) { return "not ready"; }
    public String refund(VendingMachine m) { return "not ready"; }
}

class VendingMachine {
    private final ChangeMaker changeMaker;
    private final Map<String, Integer> prices = new LinkedHashMap<>();
    private final Map<String, Integer> stock = new LinkedHashMap<>();
    private final TreeMap<Integer, Integer> cash = new TreeMap<>(Collections.reverseOrder());
    private VendingState state = new WaitingForMoney();
    private int balance;
    private int lastChange;
    private String selected;
    private int[] changePlan = new int[0];

    VendingMachine(ChangeMaker changeMaker) {
        this.changeMaker = changeMaker;
        addProduct("Soda", 150, 2);
        addProduct("Chips", 100, 1);
        loadCash(500, 5);
        loadCash(200, 5);
        loadCash(100, 5);
        loadCash(50, 5);
        loadCash(10, 10);
    }

    void addProduct(String name, int price, int qty) {
        prices.put(name, price);
        stock.put(name, qty);
    }

    void loadCash(int denomination, int count) {
        cash.put(denomination, count);
    }

    String state() { return state.name(); }
    int balance() { return balance; }
    int lastChange() { return lastChange; }
    int stockOf(String name) { return stock.getOrDefault(name, 0); }
    int priceOf(String name) { return prices.getOrDefault(name, -1); }
    boolean accepts(int amount) { return cash.containsKey(amount); }
    void setBalance(int delta) { balance += delta; }
    void addCash(int amount) { cash.merge(amount, 1, Integer::sum); }
    void removeCash(int amount) {
        Integer count = cash.get(amount);
        if (count != null && count > 0) cash.put(amount, count - 1);
    }
    void setState(VendingState s) { this.state = s; }

    String insert(int amount) { return state.insert(this, amount); }
    String select(String product) { return state.select(this, product); }
    String refund() { return state.refund(this); }

    int[] planChange(int amount) {
        int[] denoms = new int[cash.size()];
        int[] avail = new int[cash.size()];
        int i = 0;
        for (Map.Entry<Integer, Integer> e : cash.entrySet()) {
            denoms[i] = e.getKey();
            avail[i] = e.getValue();
            i++;
        }
        int[] plan = changeMaker.makeChange(amount, denoms, avail);
        int total = 0;
        for (int j = 0; j < plan.length; j++) total += plan[j] * denoms[j];
        return total == amount ? plan : null;
    }

    void beginDispense(String product, int[] plan, int change) {
        selected = product;
        changePlan = plan;
        lastChange = change;
        state = new DispensingState();
    }

    String dispense() {
        if (!state.name().equals("DISPENSING")) return "not ready";
        stock.put(selected, stock.get(selected) - 1);
        int i = 0;
        for (Map.Entry<Integer, Integer> e : cash.entrySet()) {
            int used = i < changePlan.length ? changePlan[i] : 0;
            e.setValue(e.getValue() - used);
            i++;
        }
        selected = null;
        changePlan = new int[0];
        balance = 0;
        state = new WaitingForMoney();
        return "OK";
    }
}`,
      hints: [
        'Đặt thứ tự kiểm tra trong {{select}} là: hết hàng → thiếu tiền → không trả được thừa → nhả hàng.',
        'Khi kiểm tra tiền thừa thất bại, hoàn toàn bộ số dư và quay về {{WaitingForMoney}} trước khi trả lỗi.',
        'Trong {{dispense}}, chỉ trừ kho và trừ tiền lẻ khi đang ở {{DISPENSING}}; như vậy giao dịch lỗi không để lại hậu quả.',
      ],
      explain: `Bài tập ghép State pattern với một quy tắc nghiệp vụ dễ sai: chỉ nhả hàng khi chắc chắn trả được tiền thừa. {{SelectingItem}} kiểm tra theo thứ tự và chỉ chuyển sang {{DispensingState}} khi mọi điều kiện đạt; nhờ vậy thao tác {{dispense}} là bước duy nhất thay đổi kho và két tiền, rất dễ đối soát. Test dùng {{NoChange}} để mô phỏng máy hết tiền lẻ: giao dịch bị huỷ, số dư về 0, kho không đổi. Việc thêm sản phẩm Tea bằng {{addProduct}} chứng minh Open/Closed ở mức dữ liệu. Lỗi hay gặp là trừ kho ngay trong {{select}} rồi mới phát hiện không trả được tiền thừa, hoặc quên cộng tiền người dùng vào két nên không thể tính phương án trả thừa.`
    },
  ],
  check: [
    {
      q: 'State pattern cho Vending Machine giúp giảm lỗi nào?',
      options: [
        'Giảm thời gian mô phỏng',
        'Tránh thực hiện hành động không phù hợp với trạng thái hiện tại',
        'Tăng số dòng code',
        'Loại bỏ nhu cầu kiểm tra trạng thái',
      ],
      answer: 1,
      explain: `Mỗi trạng thái định nghĩa hành vi riêng; hành động không phù hợp sẽ bị từ chối hoặc bỏ qua, tránh lỗi logic.`
    },
    {
      q: 'Nếu tiền lẻ không đủ để trả đúng số tiền thừa, máy bán hàng nên làm gì?',
      options: [
        'Vẫn bán sản phẩm và giữ lại tiền thừa',
        'Từ chối giao dịch và trả lại toàn bộ tiền đã nhận',
        'Trả lại một phần tiền thừa',
        'Bỏ qua và tiếp tục',
      ],
      answer: 1,
      explain: `Để đảm bảo tính nhất quán và tránh mất tiền hoặc tranh chấp, hệ thống phải từ chối và hoàn tiền đầy đủ.`
    },
    {
      q: 'Thuật toán greedy cho tiền thừa hoạt động đúng với mọi bộ mệnh giá?',
      options: [
        'Có, luôn đúng và luôn ít đồng nhất',
        'Chỉ tối ưu với các mệnh giá canonical (ví dụ 1, 5, 10, 25)',
        'Không bao giờ đúng',
        'Chỉ đúng khi có đủ tiền lẻ',
      ],
      answer: 1,
      explain: `Greedy cho kết quả tối ưu với các mệnh giá canonical; với mệnh giá bất kỳ (ví dụ 1, 3, 4), cần quy hoạch động hoặc kiểm tra lại để đảm bảo ít đồng nhất.`
    },
  ],
  related: ['architecture-010', 'design-016'],
  tags: ['vending-machine', 'state-pattern', 'greedy', 'dynamic-programming', 'edge-case'],
},
{
  id: 'lesson-architecture-005',
  track: 'architecture',
  order: 5,
  title: 'Movie Ticket Booking: giữ ghế tạm, đồng hồ tiêm vào và chống đặt trùng',
  level: 'senior',
  minutes: 40,
  goals: [
    'Chốt yêu cầu LLD trước rồi mới vẽ sơ đồ: show, seat, hold, booking',
    'Thiết kế luồng hai pha hold/confirm với hold có hạn và đồng hồ truyền vào',
    'Bảo đảm nhiều thread cùng chọn một ghế thì chỉ một bên thắng',
  ],
  body: `**Tóm tắt:** Dịch vụ đặt vé xem phim dùng luồng hold/confirm có hạn, đồng hồ tiêm vào và synchronized để chống race condition khi nhiều người cùng chọn ghế.

### Vòng LLD cho bài toán đặt vé xem phim
Đặt vé xem phim là bài LLD kinh điển về **tài nguyên hiếm và có tranh chấp**: một suất chiếu chỉ có vài trăm ghế, nhưng hàng trăm request có thể cùng chọn một hàng ghế đẹp trong một giây. Trong buổi phỏng vấn, đừng vẽ sơ đồ ngay — hãy làm rõ yêu cầu trước: một suất chiếu (show) có một lưới ghế theo hàng và cột; một khách có thể giữ nhiều ghế; **ghế bị giữ tạm (hold)** trong vài phút để khách có thời gian thanh toán; nếu hết giờ mà chưa xác nhận thì ghế tự nhả về trạng thái trống; và tuyệt đối không được có hai request ghi đè lên cùng một ghế. Hai phút chốt yêu cầu đúng cách ghi điểm hơn là một sơ đồ đẹp nhưng sai luồng.

### Sơ đồ class
~~~text
Show (suất chiếu)
  |-- seatState : mảng char (F free, H held, B booked)
SeatHold
  |-- holdId, userId, seatIndex, expiresAt
BookingService (một instance cho một suất chiếu)
  |-- hold(userId, row, col) -> holdId | null
  |-- confirm(holdId) -> true khi ghế chuyển thành B
  |-- cancel(holdId)  -> true khi ghế nhả về F
  |-- state(row, col) -> ký tự trạng thái
  |-- clock : LongSupplier  (đồng hồ tiêm vào)
~~~

### Luồng hai pha: hold rồi confirm
**Bước 1 — hold:** service kiểm tra ghế là F, chuyển sang H, sinh holdId duy nhất và ghi expiresAt = giờ hiện tại + thời gian giữ cho phép (ví dụ 3 phút trong thực tế; trong test là 60 giây). **Bước 2 — confirm:** khách đã thanh toán; nếu hold còn hạn, ghế chuyển thành B và hold bị xoá khỏi bản ghi. Nhánh thứ ba là cancel(holdId) chủ động nhả ghế về F. Đây là mẫu reservation có hạn rất phổ biến: đặt bàn nhà hàng, giữ chỗ xe, giữ máy chủ theo giờ.

Điểm mà interviewer hay đào: **expiresAt phải tính trên đồng hồ được tiêm vào (interface LongSupplier), không đọc đồng hồ hệ thống trực tiếp**. Nhờ vậy test có thể tua thời gian bằng một biến điều khiển, kết quả xác định 100%, không cần Thread.sleep. Trong production, service chạy một sweeper định kỳ quét các hold đã quá hạn để thu hồi ghế; trong bài tập ta dùng **lazy sweep**: trước mỗi thao tác ghi (hold, confirm, cancel, state), quét các hold đã hết hạn và nhả ghế trước khi xử lý. Hai cách bổ sung nhau: sweep nền cho gọn, sweep lazy chống quên.

Sơ đồ trạng thái của một ghế dưới đây cho thấy ghế chỉ đi qua ba trạng thái {{F -> H -> B}}, và từ {{H}} có hai đường ra: {{confirm}} (thành {{B}}) hoặc {{cancel}}/hết hạn (về {{F}}); ghế {{B}} là trạng thái cuối, không nhận hold nữa:
~~~flow
title: Vòng đời một ghế trong suất chiếu
dir: TB
free[Ghế trống F] -> held[Đang giữ H]: hold
held -> booked[Đã bán B]: confirm còn hạn
held -> free: cancel / hết hạn
~~~

### Chống đặt trùng khi nhiều thread cùng chọn một ghế
Nếu hai thread cùng đọc state[i] == F rồi cùng ghi H, cả hai đều giữ được ghế và khách "đặt hai lần". Giải pháp tối thiểu: mọi phương thức ghi là **synchronized** trên cùng một monitor, bên trong là chuỗi **check-then-act**: kiểm tra trạng thái rồi thay đổi trạng thái trong cùng một khoá. Nhờ vậy không bao giờ có hai holdId trỏ vào một ghế. Khi hệ thống to lên, khoá theo từng suất chiếu (mỗi show một monitor) hoặc theo từng ghế; to hơn nữa thì dùng cấu trúc đồng thời có putIfAbsent để tránh khoá rộng. Câu để nói với interviewer: **khoá phải bọc cả phần kiểm tra và phần ghi** — khoá chỉ phần ghi thì race vẫn còn nguyên.

### Edge case cần nói trong buổi LLD
- **Double confirm / double cancel:** hold được xác nhận hoặc nhả là bị xoá khỏi bản ghi; thao tác thứ hai trả false, không ghi đè lên ghế đã bán.
- **Ghế đã B:** hold trả về null, không âm thầm ghi đè.
- **Race:** nhiều thread đua lấy ghế trống cuối cùng — chỉ một thread thắng; trong test dùng CountDownLatch để 16 thread xuất phát cùng lúc.
- **Nhóm ghế tất-cả-hoặc-không:** giữ nhiều ghế, nếu một ghế bị mất trong lúc thanh toán thì phần còn lại phải được nhả — rollback của quy trình reservation.
- **Hold bị quên:** sweep phải nhả cả trạng thái ghế lẫn holdId, không để rác tích luỹ vô hạn.

### Trade-off: đặt ngay hay giữ chỗ
| Phương án | Ưu điểm | Nhược điểm | Khi nào chọn |
|---|---|---|---|
| Đặt ngay, không hold | Ít trạng thái, dễ cài | Khách không kịp thanh toán, ghế nhanh hết | Thanh toán gộp trong một bước |
| Hold có hạn + confirm | Phù hợp luồng giỏ hàng | Thêm trạng thái, cần cơ chế hết hạn | Đặt vé, nhà hàng, giữ chỗ xe |
| Optimistic lock (version) | Scale tốt, ít chờ | Retry khi xung đột cao | Tài nguyên tương đối dư, tranh chấp ít |

### SOLID áp dụng ở đâu
- **SRP:** BookingService chỉ lo trạng thái ghế; giá vé và xuất vé thuộc các service khác.
- **DIP:** đồng hồ được tiêm qua interface LongSupplier; service không phụ thuộc đồng hồ hệ thống nên test và production cùng dùng một bộ logic.
- **OCP:** thêm chính sách giữ chỗ khác (hold VIP dài hơn) là một tham số/chiến lược mới, không sửa logic check-then-act.

### Liên hệ phỏng vấn
Chuẩn bị trước câu hỏi "server crash giữa hold và confirm thì sao?": trạng thái hold cần được persist (row SQL với expiresAt) và sweeper nền tự thu hồi sau khi hệ thống restart; vì hold là một hợp đồng có hạn nên không cần transaction phân tán, chỉ cần quét các row quá hạn. Câu hỏi scale: sharding theo suất chiếu để mọi thao tác trên một show đi vào đúng một phân vùng — khoá không bao giờ vượt ranh giới node.

> Senior tip: trong một dự án vé thật, tôi từng thấy lỗi "ghế ma": ghế hiển thị trống nhưng không đặt được, vì bản ghi hold cũ còn nằm trong cache mà chưa bị thu hồi. Từ đó tôi luôn đặt nguyên tắc "trạng thái tạm phải có TTL ở mọi lớp lưu trữ": trong Redis là EXPIRE, trong DB là cron DELETE WHERE expiresAt < now(), trong service là lazy sweep. Ba lớp cùng một luật thì không còn cửa cho ghế ma.`,
  exercises: [
    {
      title: 'BookingService: hold có hạn, confirm/cancel và test race',
      prompt: `Hoàn thiện class {{BookingService}} cho một suất chiếu với lưới ghế {{rows}} x {{cols}}.

Luồng chuẩn:
- {{hold(userId, row, col)}}: nếu toạ độ hợp lệ và ghế đang là {{F}}, giữ ghế (thành {{H}}), trả về một holdId mới; nếu không, trả về {{null}}. Hold hết hạn sau {{holdMillis}} mili giây (tiêm vào qua constructor cùng LongSupplier).
- {{confirm(holdId)}}: nếu hold còn hạn, ghế thành {{B}}, trả về {{true}}; nếu hold không tồn tại hoặc đã hết hạn, trả về {{false}} và ghế phải được nhả về {{F}}.
- {{cancel(holdId)}}: nếu hold còn hiệu lực, ghế về {{F}}, trả về {{true}}; nếu không, {{false}}.
- {{state(row, col)}}: trả về ký tự trạng thái hiện tại; toạ độ ngoài lưới trả về {{'.'}}.

Yêu cầu:
- Trước mỗi thao tác, quét các hold đã quá hạn (lazy sweep) và nhả ghế tương ứng.
- Mọi phương thức ghi phải an toàn khi nhiều thread gọi cùng lúc: 16 thread cùng hold một ghế thì chỉ đúng một holdId thành công.
- Đồng hồ chỉ đọc qua {{LongSupplier.getAsLong()}} — không dùng đồng hồ hệ thống.`,
      starter: `import java.util.*;
import java.util.function.LongSupplier;

class BookingService {
    private final int rows, cols;
    private final long holdMillis;
    private final LongSupplier clock;
    private final char[] state;

    BookingService(int rows, int cols, long holdMillis, LongSupplier clock) {
        this.rows = rows; this.cols = cols; this.holdMillis = holdMillis; this.clock = clock;
        this.state = new char[rows * cols];
        java.util.Arrays.fill(state, 'F');
    }

    String hold(long userId, int row, int col) { throw new UnsupportedOperationException("TODO"); }
    boolean confirm(String holdId) { throw new UnsupportedOperationException("TODO"); }
    boolean cancel(String holdId) { throw new UnsupportedOperationException("TODO"); }
    char state(int row, int col) { throw new UnsupportedOperationException("TODO"); }
    int rows() { return rows; }
    int cols() { return cols; }
}`,
      tests: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

public class Main {
    static int p = 0, n = 0;
    static void check(String name, boolean ok) {
        n++; if (ok) { p++; System.out.println("PASS " + name); } else System.out.println("FAIL " + name);
    }
    public static void main(String[] args) throws Exception {
        long[] now = {1000};
        BookingService s = new BookingService(3, 5, 60_000, () -> now[0]);
        check("hold free seat", s.hold(1, 1, 1) != null && s.state(1, 1) == 'H');
        check("double hold rejected", s.hold(2, 1, 1) == null && s.state(1, 1) == 'H');
        String h2 = s.hold(2, 1, 2);
        check("independent seat ok", h2 != null && s.state(1, 2) == 'H');
        check("cancel frees seat", s.cancel(h2) && s.state(1, 2) == 'F');
        String h1 = s.hold(1, 0, 0);
        check("hold another seat", h1 != null && s.state(0, 0) == 'H');
        check("cancel unknown fails", !s.cancel("no-such"));
        check("cancel twice fails", !s.cancel(h2));
        check("confirm books seat", s.confirm(h1) && s.state(0, 0) == 'B');
        check("confirm unknown fails", !s.confirm("no-such"));
        check("confirm twice fails", !s.confirm(h1));
        check("cancel booked fails", !s.cancel(h1));
        check("booked seat cannot be held", s.hold(9, 0, 0) == null);
        check("out of range rejected", s.hold(4, -1, 0) == null && s.hold(4, 3, 0) == null && s.hold(4, 0, 5) == null);
        check("state out of range", s.state(-1, 0) == '.' && s.state(3, 0) == '.');

        String h3 = s.hold(5, 2, 2);
        check("hold later ok", h3 != null && s.state(2, 2) == 'H');
        now[0] = 200_000;
        check("expired hold cannot confirm", !s.confirm(h3) && s.state(2, 2) == 'F');
        check("expired swept releases earlier seat", s.state(1, 1) == 'F');
        String h4 = s.hold(6, 2, 2);
        check("rehold after sweep works", h4 != null && s.state(2, 2) == 'H');
        now[0] = 261_000;
        String h5 = s.hold(7, 2, 2);
        check("lazy sweep lets others hold", h4 != null && h5 != null && s.state(2, 2) == 'H');
        check("old hold unusable after sweep", !s.confirm(h4) && !s.cancel(h4));

        BookingService t = new BookingService(2, 2, 60_000, () -> 1000L);
        ExecutorService ex = Executors.newFixedThreadPool(8);
        CountDownLatch go = new CountDownLatch(1);
        AtomicInteger wins = new AtomicInteger();
        List<String> ids = Collections.synchronizedList(new ArrayList<String>());
        for (int i = 0; i < 16; i++) {
            final long uid = i;
            ex.submit(() -> {
                try { go.await(); } catch (InterruptedException e) { return; }
                String id = t.hold(uid, 1, 1);
                if (id != null) { wins.incrementAndGet(); ids.add(id); }
            });
        }
        go.countDown();
        ex.shutdown();
        ex.awaitTermination(10, TimeUnit.SECONDS);
        check("race: exactly one winner", wins.get() == 1 && ids.size() == 1 && t.state(1, 1) == 'H');

        System.out.println("RESULT " + p + "/" + n);
    }
}`,
      reference: `import java.util.*;
import java.util.function.LongSupplier;

class BookingService {
    private final int rows, cols;
    private final long holdMillis;
    private final LongSupplier clock;
    private final char[] state;
    private final Map<String, Integer> holdSeat = new HashMap<>();
    private final Map<String, Long> holdExpiry = new HashMap<>();
    private long seq = 0;

    BookingService(int rows, int cols, long holdMillis, LongSupplier clock) {
        this.rows = rows; this.cols = cols; this.holdMillis = holdMillis; this.clock = clock;
        this.state = new char[rows * cols];
        for (int i = 0; i < state.length; i++) state[i] = 'F';
    }

    synchronized String hold(long userId, int row, int col) {
        if (row < 0 || row >= rows || col < 0 || col >= cols) return null;
        sweepExpired();
        int i = row * cols + col;
        if (state[i] != 'F') return null;
        state[i] = 'H';
        String id = "h-" + (++seq);
        holdSeat.put(id, i);
        holdExpiry.put(id, clock.getAsLong() + holdMillis);
        return id;
    }

    synchronized boolean confirm(String holdId) {
        sweepExpired();
        if (holdId == null || !holdSeat.containsKey(holdId)) return false;
        state[holdSeat.get(holdId)] = 'B';
        release(holdId);
        return true;
    }

    synchronized boolean cancel(String holdId) {
        sweepExpired();
        if (holdId == null || !holdSeat.containsKey(holdId)) return false;
        state[holdSeat.get(holdId)] = 'F';
        release(holdId);
        return true;
    }

    synchronized char state(int row, int col) {
        if (row < 0 || row >= rows || col < 0 || col >= cols) return '.';
        sweepExpired();
        return state[row * cols + col];
    }

    int rows() { return rows; }
    int cols() { return cols; }

    private void release(String id) {
        holdSeat.remove(id);
        holdExpiry.remove(id);
    }

    private void sweepExpired() {
        long now = clock.getAsLong();
        for (String id : new ArrayList<>(holdExpiry.keySet())) {
            if (holdExpiry.get(id) <= now) {
                state[holdSeat.get(id)] = 'F';
                release(id);
            }
        }
    }
}`,
      hints: [
        'Dùng một mảng char một chiều cho trạng thái ghế, và một từ điển holdId ghi chỉ số ghế cùng hạn giữ.',
        'Gọi sweepExpired ở đầu mỗi phương thức để các hold quá hạn tự nhả ghế trước khi kiểm tra mới.',
        'Đánh dấu synchronized cho phần check-then-act để 16 thread không cùng giữ một ghế.',
      ],
      explain: `Phần khó nhất của bài này không phải quản lý mảng ghế, mà là **phần giữ và phần thời gian phải nằm chung trong một khoá**: mọi phương thức ghi bọc trong synchronized; confirm dùng bản ghi holdId để tìm chính xác ghế được book; lazy sweep chạy trước mỗi thao tác để hold hết hạn không chiếm ghế của người khác. Lỗi hay gặp: (1) tính expiresAt bằng đồng hồ hệ thống — test sẽ luôn sai vì đồng hồ thật không tua được; (2) khoá chỉ phần ghi mà không khoá phần kiểm tra — race vẫn xảy ra; (3) cho phép confirm/cancel thao tác với hold đã bị xoá — phải trả về false chứ không ghi đè.`,
    },
  ],
  check: [
    {
      q: 'Vì sao quản lý expiresAt phải dùng đồng hồ tiêm vào thay vì đọc trực tiếp đồng hồ hệ thống?',
      options: [
        'Để code ngắn hơn',
        'Để test có thể tua thời gian và kiểm tra phân định, không phụ thuộc đồng hồ thật',
        'Để tránh dùng interface',
        'Để đặt ghế nhanh hơn',
      ],
      answer: 1,
      explain: `Đồng hồ tiêm vào cho phép test kiểm soát thời gian bằng biến điều khiển; kết quả hold/confirm/cancel luôn xác định, không cần Thread.sleep.`,
    },
    {
      q: 'Rủi ro nào sinh ra nếu khoá chỉ bọc phần ghi trạng thái ghế mà không bọc phần kiểm tra?',
      options: [
        'Ghế luôn được giữ 2 giây',
        'Race vẫn tồn tại: hai thread cùng thấy ghế FREE rồi cùng ghi HELD',
        'Hold luôn hết hạn',
        'Không có rủi ro',
      ],
      answer: 1,
      explain: `Check-then-act phải nằm trong cùng một khoá; nếu khoá không đủ phạm vi thì hai thread vẫn đọc được trạng thái cũ rồi cùng ghi mới.`,
    },
    {
      q: 'Khi một hold hết hạn, ai chịu trách nhiệm nhả ghế?',
      options: [
        'Chỉ người dùng chủ động huỷ',
        'Sweeper nền hoặc lazy sweep trước mỗi thao tác ghi — đều phải nhả ghế và xoá holdId',
        'Không cần nhả, ghế được dùng lần sau',
        'Chỉ khi restart server',
      ],
      answer: 1,
      explain: `Lazy sweep trước mỗi thao tác cho tác vụ nhỏ; sweeper nền cho hệ thống thật. Cả hai phải nhả cả trạng thái ghế lẫn holdId.`,
    },
    {
      q: 'Thiết kế hold nhóm nhiều ghế tất-cả-hoặc-không thì điều đúng là',
      options: [
        'Confirm từng hold riêng lẻ, ai may mắn thì được',
        'Nếu có một hold trong nhóm hết hạn, phải nhả toàn bộ nhóm để đảm bảo rollback',
        'Nhóm không cần hạn giữ',
        'Chỉ giữ một mảng số nguyên',
      ],
      answer: 1,
      explain: `Hợp đồng reservation nhóm phải tất-cả-hoặc-không: nếu một ghế thất bại trong nhóm, các ghế còn lại phải được nhả để nhóm rơi về trạng thái ban đầu (rollback).`,
    },
  ],
  related: ['design-016', 'design-004', 'architecture-010'],
  tags: ['movie-ticket', 'seat-hold', 'synchronized', 'timed-hold', 'race-condition', 'LLD'],
},
{
  id: 'lesson-architecture-006',
  track: 'architecture',
  order: 6,
  title: 'Splitwise: Strategy chia tiền net balance và tối giản số giao dịch thanh toán',
  level: 'mid',
  minutes: 35,
  goals: [
    'Thiết kế Strategy cho các kiểu chia tiền: chia đều, theo percent, theo số chỉ định',
    'Giữ net balance cho mỗi người và từ chối expense khi phần chia không khớp tổng',
    'Tối giản số giao dịch thanh toán bằng netting theo kiểu greedy',
  ],
  body: `**Tóm tắt:** Chia bill nhóm bằng Strategy pattern (chia đều/percent/số chỉ định), giữ net balance mỗi người và tối giản giao dịch thanh toán bằng netting greedy.

### Đặt vấn đề: một expense nhiều kiểu chia
Splitwise (chia bill nhóm) có ba dữ kiện: một expense có **người trả (payer)**, tổng tiền, và **cách chia** (chia đều, theo percent, theo số tiền chỉ định). Hệ thống không cần lưu nợ từng cặp thô; chỉ cần một bản ghi **net balance** của mỗi người: dương là được nợ, âm là còn thiếu. Từ net này bạn có thể đưa ra mức thanh toán ít giao dịch nhất. Bài này luyện ra một quyết định kỹ thuật quan trọng: tiền là số nguyên (cent, kiểu long), không dùng double — một ví với 997 cent vẫn phải khớp đúng từng cent.

### Sơ đồ class
~~~text
SplitStrategy (interface)
  |-- split(amount, users, params) -> Map user -> số tiền họ chịu
  |-- EqualSplit   : chia đều, phần dư về người đứng đầu danh sách
  |-- PercentSplit : percent phải tổng 100, phần lẻ phân phát từng cent
  |-- ExactSplit   : số chỉ định phải tổng đúng amount
Ledger
  |-- net : Map user -> số dư ròng
  |-- addExpense(paidBy, amount, users, strategy, params)
  |-- net()    -> bản sao net
  |-- settle() -> List "B pays A 100"
~~~

### Strategy cho cách chia
Chiến lược chia là hiện thân rõ nhất của Open/Closed: Ledger không biết EqualSplit hay PercentSplit, chỉ biết hợp đồng "trả về map chia với tổng đúng amount". Thêm cách chia mới (shares, per-mille, ưu đãi) là thêm một lớp mới, không sửa Ledger. Hợp đồng bắt buộc cho mọi chiến lược: (1) share không âm; (2) tổng share đúng amount; (3) tổng lệch ném IllegalArgumentException. Nhờ (3), Ledger chỉ cần validate một lần nữa rồi ghi — lỗi bị chặn ở biên, không làm bẩn net.

### EqualSplit và phần dư
Chia 10 cent cho 3 người thì mỗi người 3 cent còn dư 1 cent. Phần dư phải phân phát theo cách xác định: quy ước **mỗi cent dư về người đứng đầu danh sách theo thứ tự**, từng người +1. Không phân phát ngẫu nhiên, vì test và UI cần kết quả lặp được. Tương tự với PercentSplit: mỗi người lấy floor của amount * percent / 100, phần còn lại phân như phần dư ở trên. Nếu tổng percent khác 100, ném IllegalArgumentException — expense bị từ chối trước khi đụng Ledger.

### Netting: tối giản số giao dịch thanh toán

~~~flow
title: Greedy netting tối giản giao dịch
dir: TB
debtor[Người net âm (nợ)] -> match[Nối với người net dương]
creditor[Người net dương (được nợ)] -> match
tien[Số tiền = min(nợ, được nợ)] -> giaoDich[Sinh giao dịch thanh toán]
match -> tien
tien -> capNhat[Cập nhật số dư, bỏ bên về 0]
capNhat -> tiepTiep[Dùng đến khi hết danh sách]
~~~

Nợ thô có thể phức tạp như A phải B, B lại phải C, C lại phải A. Lưu ý tổng nợ bằng 0 — settle tối ưu nhất là không cần giao dịch nào. Thuật toán greedy chuẩn: (1) tách debtor (net âm) và creditor (net dương); (2) sắp debtor theo số nợ giảm dần (tie theo id tăng), creditor tương tự; (3) mỗi vòng nối một debtor và một creditor, số tiền là min(need, give), cập nhật số dư; bên nào về 0 thì bỏ khỏi danh sách. Với nhiều người thực tế greedy cho ra gần mức n-1 giao dịch — nói rõ với interviewer rằng tối ưu tuyệt đối là bài toán NP-hard, greedy là lựa chọn chính đáng.

### SOLID áp dụng ở đâu
- **SRP:** chiến lược chỉ chia; Ledger chỉ ghi net và settle; không nhồi chung một lớp.
- **OCP:** thêm cách chia mới không sửa Ledger; test có thể đưa một strategy tự viết vào và hệ thống vẫn chạy.
- **DIP:** Ledger phụ thuộc interface SplitStrategy, không phụ thuộc class cụ thể.
- **LSP:** mọi chiến lược cùng giữ hợp đồng "trả về map chia, tổng khớp amount" — thay thế được cho nhau.

### Edge case lớn
- **Chu kỳ nợ A trả cho B, B trả cho C, C trả cho A:** net của từng người bằng 0; settle trả danh sách rỗng — cho thấy netting bù trừ được chu kỳ.
- **Một debtor lớn, nhiều creditor:** greedy nối debtor vào từng creditor theo thứ tự đã sắp.
- **Expense một người:** payer tự chịu toàn bộ — net bằng 0, không sinh giao dịch.
- **Validate sai:** phần chia lệch tổng bị từ chối **trước khi** net bị đụng; nếu đã ghi nửa chừng rồi mới phát hiện sai, bạn phải viết code hoàn tác — dễ sai và khó review.

### Liên hệ phỏng vấn
Trả lời thiết kế DB: bảng Expense (id, paidBy, amount) và ExpenseShare (expenseId, userId, share) là nguồn sự thật; net là dữ liệu phái sinh, hoặc tính lazy, hoặc được cập nhật idempotent theo (expenseId, userId). Chỉ cần nói rõ "việc tính net là idempotent: mỗi expense được apply đúng một lần thì dữ liệu luôn cân" là bạn đã đi quá một vòng.

> Senior tip: trong một dự án tài chính thật, bug phổ biến nhất không phải ở thuật toán, mà ở một expense được apply hai lần sau retry (bạn ghi được 200 nhưng net đã trừ 400). Hãy dùng một bảng reconcile có key (expenseId, userId) — nếu trùng thì bỏ qua. Trong bài tập áp dụng cùng nguyên tắc: validate trước mọi lần ghi.`,
  exercises: [
    {
      title: 'Ba chiến lược chia tiền: đều percent và số chỉ định',
      prompt: `Hoàn thiện {{EqualSplit}} và {{PercentSplit}} theo interface {{SplitStrategy}} ({{ExactSplit}} đã có sẵn làm ví dụ).

Quy tắc chung: tiền là long tính theo cent, không dùng double. Kết quả là {{Map}} user -> số tiền họ chịu; tổng phải đúng bằng amount.

- {{EqualSplit}}: chia đều; phần dư {{amount % n}} phân phát +1 cho từng người đứng đầu danh sách theo thứ tự.
- {{PercentSplit}}: params chứa percent từng user (ví dụ {{A: 50, B: 25, C: 25}}); tổng percent phải đúng 100, ngược lại ném {{IllegalArgumentException}}; share cho mỗi người là floor của amount nhân percent chia 100, phần còn lại phân như phần dư của EqualSplit.
- amount âm hoặc users rỗng: ném {{IllegalArgumentException}}.`,
      starter: `import java.util.*;

interface SplitStrategy {
    Map<String, Long> split(long amount, List<String> users, Map<String, Long> params);
}

class ExactSplit implements SplitStrategy {
    public Map<String, Long> split(long amount, List<String> users, Map<String, Long> params) {
        long total = 0;
        for (String u : users) {
            Long s = params.get(u);
            if (s == null) throw new IllegalArgumentException("missing share for " + u);
            if (s < 0) throw new IllegalArgumentException("negative share");
            total += s;
        }
        if (total != amount) throw new IllegalArgumentException("shares must sum to amount");
        Map<String, Long> out = new LinkedHashMap<>();
        for (String u : users) out.put(u, params.get(u));
        return out;
    }
}

class EqualSplit implements SplitStrategy {
    public Map<String, Long> split(long amount, List<String> users, Map<String, Long> params) {
        throw new UnsupportedOperationException("TODO");
    }
}

class PercentSplit implements SplitStrategy {
    public Map<String, Long> split(long amount, List<String> users, Map<String, Long> params) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.util.*;

public class Main {
    static int p = 0, n = 0;
    static void check(String name, boolean ok) {
        n++; if (ok) { p++; System.out.println("PASS " + name); } else System.out.println("FAIL " + name);
    }
    static long sum(Map<String, Long> m) {
        long s = 0;
        for (long v : m.values()) s += v;
        return s;
    }
    public static void main(String[] args) {
        List<String> abc = Arrays.asList("A", "B", "C");

        Map<String, Long> r1 = new EqualSplit().split(300, abc, new LinkedHashMap<String, Long>());
        check("equal exact divide", r1.get("A") == 100 && r1.get("B") == 100 && r1.get("C") == 100 && sum(r1) == 300);

        Map<String, Long> r2 = new EqualSplit().split(10, abc, new LinkedHashMap<String, Long>());
        check("equal remainder to first user", r2.get("A") == 4 && r2.get("B") == 3 && r2.get("C") == 3 && sum(r2) == 10);

        Map<String, Long> r3 = new EqualSplit().split(0, abc, new LinkedHashMap<String, Long>());
        check("zero amount fine", r3.get("A") == 0 && r3.get("B") == 0 && r3.get("C") == 0);

        boolean threw = false;
        try { new EqualSplit().split(100, new ArrayList<String>(), new LinkedHashMap<String, Long>()); }
        catch (IllegalArgumentException e) { threw = true; }
        check("equal: empty users rejected", threw);

        Map<String, Long> pct = new LinkedHashMap<>();
        pct.put("A", 50L); pct.put("B", 30L); pct.put("C", 20L);
        Map<String, Long> r4 = new PercentSplit().split(1000, abc, pct);
        check("percent clean", r4.get("A") == 500 && r4.get("B") == 300 && r4.get("C") == 200 && sum(r4) == 1000);

        Map<String, Long> pct2 = new LinkedHashMap<>();
        pct2.put("A", 50L); pct2.put("B", 25L); pct2.put("C", 25L);
        Map<String, Long> r5 = new PercentSplit().split(997, abc, pct2);
        check("percent leftover to first user", r5.get("A") == 499 && r5.get("B") == 249 && r5.get("C") == 249 && sum(r5) == 997);

        Map<String, Long> pct3 = new LinkedHashMap<>();
        pct3.put("A", 50L); pct3.put("B", 30L);
        boolean threw2 = false;
        try { new PercentSplit().split(100, abc, pct3); }
        catch (IllegalArgumentException e) { threw2 = true; }
        check("percent: sum != 100 rejected", threw2);

        Map<String, Long> ex = new LinkedHashMap<>();
        ex.put("A", 150L); ex.put("B", 100L);
        Map<String, Long> r6 = new ExactSplit().split(250, Arrays.asList("A", "B"), ex);
        check("exact works", r6.get("A") == 150 && r6.get("B") == 100);
        boolean threw3 = false;
        try { new ExactSplit().split(200, Arrays.asList("A", "B"), ex); }
        catch (IllegalArgumentException e) { threw3 = true; }
        check("exact: mismatched sum rejected", threw3);

        System.out.println("RESULT " + p + "/" + n);
    }
}`,
      reference: `import java.util.*;

interface SplitStrategy {
    Map<String, Long> split(long amount, List<String> users, Map<String, Long> params);
}

class ExactSplit implements SplitStrategy {
    public Map<String, Long> split(long amount, List<String> users, Map<String, Long> params) {
        long total = 0;
        for (String u : users) {
            Long s = params.get(u);
            if (s == null) throw new IllegalArgumentException("missing share for " + u);
            if (s < 0) throw new IllegalArgumentException("negative share");
            total += s;
        }
        if (total != amount) throw new IllegalArgumentException("shares must sum to amount");
        Map<String, Long> out = new LinkedHashMap<>();
        for (String u : users) out.put(u, params.get(u));
        return out;
    }
}

class EqualSplit implements SplitStrategy {
    public Map<String, Long> split(long amount, List<String> users, Map<String, Long> params) {
        if (amount < 0 || users.isEmpty()) throw new IllegalArgumentException("bad equal split");
        Map<String, Long> out = new LinkedHashMap<>();
        long base = amount / users.size();
        long remainder = amount % users.size();
        for (int i = 0; i < users.size(); i++) {
            out.put(users.get(i), base + (i < remainder ? 1 : 0));
        }
        return out;
    }
}

class PercentSplit implements SplitStrategy {
    public Map<String, Long> split(long amount, List<String> users, Map<String, Long> params) {
        if (amount < 0 || users.isEmpty()) throw new IllegalArgumentException("bad percent split");
        int totalPct = 0;
        for (String u : users) {
            Long pct = params.get(u);
            if (pct == null) throw new IllegalArgumentException("missing percent for " + u);
            totalPct += pct;
        }
        if (totalPct != 100) throw new IllegalArgumentException("percents must sum to 100");
        Map<String, Long> out = new LinkedHashMap<>();
        long assigned = 0;
        for (String u : users) {
            long share = amount * params.get(u) / 100;
            out.put(u, share);
            assigned += share;
        }
        long leftover = amount - assigned;
        int i = 0;
        while (leftover > 0 && i < users.size()) {
            out.put(users.get(i), out.get(users.get(i)) + 1);
            leftover--;
            i++;
        }
        return out;
    }
}`,
      hints: [
        'Với EqualSplit: phần dư amount chia lấy nguyên và chia lấy dư; mỗi cent dư về từng người đầu danh sách.',
        'Với PercentSplit: cộng tổng percent trước, rồi tính share floor cho từng người, cuối cùng phân phát phần lẻ theo thứ tự.',
        'Một bản chia phải luôn tổng đúng bằng amount — tự kiểm tra sau khi tính ra kết quả.',
      ],
      explain: `Ba chiến lược là minh hoạ Open/Closed: thêm kiểu chia mới chỉ là thêm một lớp, không sửa phần ghi nhận. Hai điểm để ghi điểm: (1) dùng long cent, không dùng double, để 997 cent vẫn khớp đúng; (2) validate tổng khớp amount ở trả về của split — lệch là từ chối, đừng nhét một bản chia lệch vào ledger rồi phải hoàn tác. Lỗi hay gặp: dùng double, mất cent sau phép làm tròn, hay phần dư về người ngẫu nhiên thay vì theo thứ tự xác định.`,
    },
    {
      title: 'Ledger: net balance và settle tối giản giao dịch',
      prompt: `Hoàn thiện class {{Ledger}}.

- {{addExpense(paidBy, amount, users, strategy, params)}}: gọi {{strategy.split}} để có map chia; nếu tổng không đúng amount, ném {{IllegalArgumentException}} và net phải nguyên vẹn (không ghi nửa chừng). Khi ghi: payer được cộng amount; từng người theo kết quả chia bị trừ.
- {{net()}}: trả về bản sao Map user -> số dư ròng (dương là được nợ, âm là còn thiếu).
- {{settle()}}: tối giản số giao dịch bằng greedy: debtor sắp theo số nợ giảm dần (tie theo id tăng), creditor sắp theo số được nợ giảm dần (tie theo id tăng); mỗi bước sinh một dòng {{debtor pays creditor so-tien}} với số tiền min(need, give); bên nào về 0 thì bỏ khỏi danh sách. settle không được thay đổi net (chỉ là kế hoạch thanh toán).`,
      starter: `import java.util.*;

interface SplitStrategy {
    Map<String, Long> split(long amount, List<String> users, Map<String, Long> params);
}

class ExactSplit implements SplitStrategy {
    public Map<String, Long> split(long amount, List<String> users, Map<String, Long> params) {
        long total = 0;
        for (String u : users) {
            Long s = params.get(u);
            if (s == null) throw new IllegalArgumentException("missing share for " + u);
            total += s;
        }
        if (total != amount) throw new IllegalArgumentException("shares must sum to amount");
        Map<String, Long> out = new LinkedHashMap<>();
        for (String u : users) out.put(u, params.get(u));
        return out;
    }
}

class Ledger {
    private final Map<String, Long> net = new LinkedHashMap<>();

    void addExpense(String paidBy, long amount, List<String> users, SplitStrategy strategy, Map<String, Long> params) {
        throw new UnsupportedOperationException("TODO");
    }

    Map<String, Long> net() { throw new UnsupportedOperationException("TODO"); }

    List<String> settle() { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `import java.util.*;

public class Main {
    static int p = 0, n = 0;
    static void check(String name, boolean ok) {
        n++; if (ok) { p++; System.out.println("PASS " + name); } else System.out.println("FAIL " + name);
    }
    static Map<String, Long> single(String u, long v) {
        Map<String, Long> m = new LinkedHashMap<>();
        m.put(u, v);
        return m;
    }
    static class Eq implements SplitStrategy {
        public Map<String, Long> split(long amount, List<String> users, Map<String, Long> params) {
            Map<String, Long> out = new LinkedHashMap<>();
            long base = amount / users.size();
            long rem = amount - base * users.size();
            for (int i = 0; i < users.size(); i++) out.put(users.get(i), base + (i < rem ? 1 : 0));
            return out;
        }
    }
    static class OnePayer implements SplitStrategy {
        public Map<String, Long> split(long amount, List<String> users, Map<String, Long> params) {
            Map<String, Long> out = new LinkedHashMap<>();
            out.put(users.get(0), amount);
            return out;
        }
    }
    static class BadSplit implements SplitStrategy {
        public Map<String, Long> split(long amount, List<String> users, Map<String, Long> params) {
            Map<String, Long> out = new LinkedHashMap<>();
            out.put(users.get(0), amount / 2);
            return out;
        }
    }
    public static void main(String[] args) {
        Ledger l = new Ledger();
        List<String> abc = Arrays.asList("A", "B", "C");
        l.addExpense("A", 300, abc, new Eq(), new LinkedHashMap<String, Long>());
        Map<String, Long> net1 = l.net();
        check("net after one expense", net1.get("A") == 200 && net1.get("B") == -100 && net1.get("C") == -100);

        List<String> out = l.settle();
        check("settle minimal transfers", out.size() == 2 && out.contains("B pays A 100") && out.contains("C pays A 100"));
        check("settle keeps net intact", l.net().get("A") == 200);

        Ledger cycle = new Ledger();
        cycle.addExpense("A", 100, Collections.singletonList("B"), new ExactSplit(), single("B", 100));
        cycle.addExpense("B", 100, Collections.singletonList("C"), new ExactSplit(), single("C", 100));
        cycle.addExpense("C", 100, Collections.singletonList("A"), new ExactSplit(), single("A", 100));
        Map<String, Long> net2 = cycle.net();
        check("cycle nets to zero", net2.size() == 3 && net2.get("A") == 0 && net2.get("B") == 0 && net2.get("C") == 0);
        check("cycle settle empty", cycle.settle().isEmpty());

        Ledger big = new Ledger();
        big.addExpense("A", 600, Collections.singletonList("C"), new ExactSplit(), single("C", 600));
        big.addExpense("B", 200, Collections.singletonList("C"), new ExactSplit(), single("C", 200));
        List<String> bigOut = big.settle();
        check("greedy order deterministic", bigOut.equals(Arrays.asList("C pays A 600", "C pays B 200")));

        boolean threw = false;
        try { big.addExpense("A", 100, Collections.singletonList("C"), new BadSplit(), single("C", 50)); }
        catch (IllegalArgumentException e) { threw = true; }
        check("bad split rejected", threw);
        Map<String, Long> net3 = big.net();
        check("net unchanged after rejection", net3.get("A") == 600 && net3.get("B") == 200 && net3.get("C") == -800);

        Ledger custom = new Ledger();
        custom.addExpense("D", 70, Collections.singletonList("A"), new OnePayer(), new LinkedHashMap<String, Long>());
        check("custom strategy settles", custom.settle().equals(Collections.singletonList("A pays D 70")));

        System.out.println("RESULT " + p + "/" + n);
    }
}`,
      reference: `import java.util.*;

interface SplitStrategy {
    Map<String, Long> split(long amount, List<String> users, Map<String, Long> params);
}

class ExactSplit implements SplitStrategy {
    public Map<String, Long> split(long amount, List<String> users, Map<String, Long> params) {
        long total = 0;
        for (String u : users) {
            Long s = params.get(u);
            if (s == null) throw new IllegalArgumentException("missing share for " + u);
            total += s;
        }
        if (total != amount) throw new IllegalArgumentException("shares must sum to amount");
        Map<String, Long> out = new LinkedHashMap<>();
        for (String u : users) out.put(u, params.get(u));
        return out;
    }
}

class Ledger {
    private final Map<String, Long> net = new LinkedHashMap<>();

    private void bump(Map<String, Long> m, String u, long v) {
        m.put(u, m.getOrDefault(u, 0L) + v);
    }

    void addExpense(String paidBy, long amount, List<String> users, SplitStrategy strategy, Map<String, Long> params) {
        Map<String, Long> split = strategy.split(amount, users, params);
        long sum = 0;
        for (long v : split.values()) sum += v;
        if (sum != amount) throw new IllegalArgumentException("split sum mismatch");
        Map<String, Long> copy = new LinkedHashMap<>(net);
        bump(copy, paidBy, amount);
        for (Map.Entry<String, Long> e : split.entrySet()) bump(copy, e.getKey(), -e.getValue());
        net.clear();
        net.putAll(copy);
    }

    Map<String, Long> net() { return new LinkedHashMap<>(net); }

    List<String> settle() {
        List<String> out = new ArrayList<>();
        Map<String, Long> bal = new LinkedHashMap<>(net);
        List<String> debtors = new ArrayList<>();
        List<String> creditors = new ArrayList<>();
        for (Map.Entry<String, Long> e : bal.entrySet()) {
            if (e.getValue() < 0) debtors.add(e.getKey());
            else if (e.getValue() > 0) creditors.add(e.getKey());
        }
        debtors.sort((a, b) -> {
            long da = -bal.get(a), db = -bal.get(b);
            if (da != db) return Long.compare(db, da);
            return a.compareTo(b);
        });
        creditors.sort((a, b) -> {
            long ca = bal.get(a), cb = bal.get(b);
            if (ca != cb) return Long.compare(cb, ca);
            return a.compareTo(b);
        });
        int i = 0, j = 0;
        while (i < debtors.size() && j < creditors.size()) {
            String d = debtors.get(i), c = creditors.get(j);
            long need = -bal.get(d), give = bal.get(c);
            long t = Math.min(need, give);
            out.add(d + " pays " + c + " " + t);
            bal.put(d, bal.get(d) + t);
            bal.put(c, bal.get(c) - t);
            if (bal.get(d) == 0) i++;
            if (bal.get(c) == 0) j++;
        }
        return out;
    }
}`,
      hints: [
        'Ghi net qua một bản sao Map tạm rồi mới commit về net chính; lỗi giữa chừng thì không commit.',
        'Trong settle, thao tác trên bản sao net để settle không phá net thật; dùng Long.compare để sắp số, tie theo id.',
        'Với chu kỳ nợ A, B, C trả tuần tự cho nhau, net của từng người về 0 nên settle trả danh sách rỗng.',
      ],
      explain: `Bài này đánh giá một năng lực thiết kế: **tách netting khỏi cách chia**. Ledger không cần biết EqualSplit hay PercentSplit; chỉ cần tổng được validate và một net map. Test đưa cả ba strategy tự viết (Eq, OnePayer, BadSplit) vào mà không phải sửa Ledger, minh hoạ Open/Closed trực tiếp. Lỗi hay gặp: (1) mutate net trực tiếp rồi mới bị throw — net lệch và test nhận biết được; (2) dùng double nên chuỗi "B pays A 100" biến thành "100.0"; (3) settle thay đổi net — làm cho lần sau settle trả kết quả khác. Tóm lại: settle nên đọc net, in kế hoạch, không đổi dữ liệu.`,
    },
  ],
  check: [
    {
      q: 'Vì sao nên dùng long theo cent thay vì double khi chia tiền?',
      options: [
        'Để code gọn hơn',
        'Tránh sai số thập phân; một cent lệch làm dữ liệu tài chính không cân',
        'Tăng tốc độ tính toán',
        'Dễ đọc hơn',
      ],
      answer: 1,
      explain: `Double không giữ chính xác số thập phân (0.1 cộng 0.2 ra 0.30000000000000004); tiền phải dùng long theo đơn vị nhỏ nhất.`,
    },
    {
      q: 'Greedy settle trong bài này cho số giao dịch khoảng bao nhiêu cho n người?',
      options: [
        'Cỡ n lũy thừa 2 giao dịch',
        'Tối đa n-1 giao dịch, gần mức tối ưu vì mỗi lần khớp một debtor với một creditor là bớt một bên',
        'Luôn n chia 2',
        'Không giới hạn',
      ],
      answer: 1,
      explain: `Greedy khớp một debtor với một creditor mỗi vòng; tối ưu tuyệt đối là NP-hard nên greedy cho gần mức n-1 là chuẩn.`,
    },
    {
      q: 'Nếu net của mọi người bằng 0, settle trả về gì?',
      options: [
        'Ném ngoại lệ',
        'Danh sách rỗng, mọi nợ đã được bù trừ trong net',
        'Một giao dịch bằng 0',
        'Treo vô hạn',
      ],
      answer: 1,
      explain: `Không còn debtor hoặc creditor nào nên danh sách kết quả rỗng; chu kỳ A, B, C trả tuần tự là ví dụ cụ thể.`,
    },
    {
      q: 'Nếu tổng phần chia khác tổng amount, hành vi đúng là',
      options: [
        'Ghi net trước rồi hoàn tác sau',
        'Từ chối expense ngay, net nguyên vẹn — validate ở biên trước khi đụng dữ liệu',
        'Không cần validate',
        'Chỉ validate lúc cuối ngày',
      ],
      answer: 1,
      explain: `Fail fast ở biên: split trả về phải khớp tổng amount; nếu lệch thì expense bị từ chối trước khi Ledger ghi bất kỳ cent nào.`,
    },
  ],
  related: ['design-014', 'design-027'],
  tags: ['splitwise', 'strategy-pattern', 'net-balance', 'netting', 'greedy', 'LLD'],
},
{
  id: 'lesson-architecture-007',
  track: 'architecture',
  order: 7,
  title: 'Logging framework: filter theo level, Decorator định dạng và nhiều appender',
  level: 'senior',
  minutes: 35,
  goals: [
    'Thiết kế pipeline log: filter theo level rồi đến appender và Decorator',
    'Hiểu vì sao format là Decorator bọc appender chứ không nằm trong Logger',
    'Thêm kênh hoặc filter mới mà không sửa Logger (Open/Closed)',
  ],
  body: `**Tóm tắt:** Framework logging dùng filter chain quyết định event đi hay không, Decorator bọc appender định dạng độc lập, và thêm kênh/lọc mới mà không sửa Logger.

### Vòng LLD cho logging framework
Logging là bài LLD nhỏ nhưng khéo: một Logger nhận một event (level, message, timestamp), quyết định **cho đi hay không** (filter), rồi **gửi cho ai** (appender), và **dạng gì** (format). Hỏi làm rõ trước: có mấy level; một log có thể đi tới nhiều nơi đồng thời không (console, file, giám sát); format có khác nhau theo nơi gửi không; log chứa dữ liệu nhạy cảm thì xử lý thế nào? Bài này dùng bộ test với một appender nhớ trong bộ nhớ nên chỉ tập trung vào phần logic.

### Sơ đồ class
~~~text
LogRecord (bất biến)
  |-- level int, message String, timestamp long
Levels
  |-- DEBUG = 0, INFO = 1, WARN = 2, ERROR = 3
LogFilter (interface) -- accept hoặc từ chối
  |-- LevelFilter(minLevel)
  |-- OnlyOtp (filter tự thêm trong test)
Appender (interface)
  |-- append(LogRecord)
  |-- InMemoryAppender
  |-- PiiMask (Decorator: che số)
  |-- TimestampDecorator (Decorator: thêm [ts=...])
Logger
  |-- List LogFilter, List Appender
  |-- log(level, message, timestamp)
~~~

### Pipeline: filter trước appender sau
Mỗi lần {{log(level, message, timestamp)}} diễn ra theo một thứ tự cố định: (1) dựng LogRecord bất biến; (2) duyệt filter: **mọi filter phải đồng ý** — một filter từ chối là event bị bỏ, không đi đâu cả; (3) nếu qua hết, record được gửi cho từng appender đã đăng ký. Cách duyệt này là biến thể của Chain of Responsibility thường gặp trong Logback: thành một chuỗi filter, mỗi mắt xích có quyền phủ quyết event; khác với CoR "ai ôm được thì ôm và dừng", ở đây event chỉ đi tiếp khi **cả chuỗi đồng ý**. Nói rõ sự khác biệt này trong phỏng vấn là một điểm cộng: bạn biết tại sao chọn bộ lọc phủ quyết — vì một log sai level không nên đi tới bất kỳ appender nào.

### Format là Decorator, không nằm trong Logger
Logger chỉ có hai việc: lọc và phát. Định dạng (thêm timestamp, che dữ liệu nhạy cảm) là từng lớp Decorator bọc quanh một Appender. Thứ tự bọc quyết định thứ tự xử lý: nếu bọc {{PiiMask}} bên ngoài và {{Timestamp}} bên trong thì **che số trước, thêm timestamp sau** — do đó số trong timestamp không bị che. Đây là lý do thứ tự bọc Decorator phải được nói rõ; trong phỏng vấn hãy vẽ luồng "record → PiiMask → Timestamp → appender". PiiMask che bằng cách thay từng chữ số thành dấu sao; message bị biến đổi nhưng level và timestamp giữ nguyên (record bất biến chỉ được thay bằng record mới, không được sửa record cũ).

Sơ đồ pipeline dưới đây cho thấy record đi qua filter chain trước (mọi filter phải đồng ý), rồi mới tới chuỗi Decorator bọc appender:
~~~flow
title: Pipeline xử lý một record log
dir: TB
rec[Tạo LogRecord] -> filter{Mọi filter đồng ý?}
filter -> drop[Bỏ record]: có filter từ chối
filter -> mask[PiiMask che số]: qua hết
mask -> ts[TimestampDecorator thêm ts]
ts -> append[Appender ghi bản ghi]
~~~

### Mở rộng không sửa code
Test thêm một Appender tự viết và một filter tự viết — Logger không được sửa dòng nào. Đây là tín hiệu Open/Closed thứ hai của bài: pipeline mở bởi interface, chốt bởi danh sách đăng ký qua add. Trong sản phẩm thật, các appender xuất hiện theo cấu hình: Logback dùng XML hay YAML, Spring dùng bean; cùng nguyên tắc đó là một registry khi khởi động.

### Trade-off
| Phương án | Ưu điểm | Nhược điểm | Khi nào chọn |
|---|---|---|---|
| Log trực tiếp System.out | Nhanh nhất | Không lọc được, không định dạng, khó đổi | Script chạy một lần |
| Filter + appender + Decorator | Tách bạch, test được từng phần, mở rộng bằng lớp mới | Cần cấu hình, phức tạp hơn | Ứng dụng thật |
| Logback config (XML/YAML) | Cấu hình đổi không cần build lại | Phải học ngôn ngữ cấu hình | Project lớn dùng SLF4J |

### SOLID áp dụng ở đâu
- **SRP:** Logger chỉ điều phối; filter chỉ lọc; Decorator chỉ định dạng; appender chỉ ghi.
- **DIP/LSP:** mọi appender và filter là interface; có thể thay thế với record bất biến.
- **OCP:** thêm filter hoặc appender là thêm class mới, không mở code Logger.
- **ISP:** filter chỉ có accept, appender chỉ có append — không bắt ai cài đặt phương thức thừa.

### Liên hệ phỏng vấn
Nói về nghiệp vụ log sản phẩm: log level áp dụng từng môi trường (DEV cho DEBUG verbose, PROD chỉ INFO trở lên); trong sandbox ta dùng LevelFilter(2) tức cho phép WARN trở lên. Rồi nói nối tiếp: log nhạy cảm phải được mask; log hệ thống chịu tải cao phải dùng async appender hoặc queue. Thách thức: nếu async, thứ tự log có thể đảo; nếu cần thứ tự, dùng BlockingQueue có capacity và ghi theo batch.

> Senior tip: trong một dự án nhà băng thật, tôi từng thấy người lập trình dùng StringBuilder để format log, rồi đặt một khoá đồng bộ chung — mọi dòng log phải đợi nhau, tốn hàng trăm giây CPU mỗi ngày. Thay vào đó, Logback tự sinh timestamp và pipeline format chạy ngoài khoá tối ưu hơn nhiều. Khi LLD logging, luôn hỏi thêm "Logger này có chịu được hàng nghìn request mỗi giây không".`,
  exercises: [
    {
      title: 'Logger với filter chain và Decorator che dữ liệu nhạy cảm',
      prompt: `Hoàn thiện {{Logger}} và decorator {{PiiMask}}.

Class {{Logger}} giữ danh sách filter và appender:
- {{addFilter(LogFilter f)}} / {{addAppender(Appender a)}}: thêm nếu khác null.
- {{log(int level, String message, long timestamp)}}: dựng {{LogRecord}}; nếu có filter nào từ chối thì bỏ; ngược lại gửi record cho từng appender theo thứ tự đăng ký. Không ném exception với input hợp lệ.

Class {{PiiMask}} là Decorator bọc một appender: khi nhận record, thay từng chữ số bằng {{*}} rồi gửi bản record mới cho appender bên trong; level và timestamp giữ nguyên. Record là bất biến, không sửa được object cũ.

Thứ tự Decorator trong test: {{new PiiMask(new TimestampDecorator(mem))}} — che số trước, thêm {{[ts=...]}} sau.`,
      starter: `import java.util.*;

class Levels {
    static final int DEBUG = 0, INFO = 1, WARN = 2, ERROR = 3;
}

class LogRecord {
    private final int level;
    private final String message;
    private final long timestamp;
    LogRecord(int level, String message, long timestamp) {
        this.level = level; this.message = message; this.timestamp = timestamp;
    }
    int level() { return level; }
    String message() { return message; }
    long timestamp() { return timestamp; }
}

interface LogFilter { boolean accept(LogRecord r); }

interface Appender { void append(LogRecord r); }

class InMemoryAppender implements Appender {
    final List<LogRecord> records = new ArrayList<>();
    public void append(LogRecord r) { records.add(r); }
}

class LevelFilter implements LogFilter {
    private final int minLevel;
    LevelFilter(int minLevel) { this.minLevel = minLevel; }
    public boolean accept(LogRecord r) { return r.level() >= minLevel; }
}

class TimestampDecorator implements Appender {
    private final Appender next;
    TimestampDecorator(Appender next) { this.next = next; }
    public void append(LogRecord r) {
        next.append(new LogRecord(r.level(), "[ts=" + r.timestamp() + "] " + r.message(), r.timestamp()));
    }
}

class PiiMask implements Appender {
    PiiMask(Appender next) { }
    public void append(LogRecord r) { throw new UnsupportedOperationException("TODO"); }
}

class Logger {
    void addFilter(LogFilter f) { throw new UnsupportedOperationException("TODO"); }
    void addAppender(Appender a) { throw new UnsupportedOperationException("TODO"); }
    void log(int level, String message, long timestamp) { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `import java.util.*;

public class Main {
    static int p = 0, n = 0;
    static void check(String name, boolean ok) {
        n++; if (ok) { p++; System.out.println("PASS " + name); } else System.out.println("FAIL " + name);
    }
    static class CountingAppender implements Appender {
        int count = 0;
        LogRecord last = null;
        public void append(LogRecord r) { count++; last = r; }
    }
    static class OnlyOtp implements LogFilter {
        public boolean accept(LogRecord r) { return r.message().contains("otp"); }
    }
    public static void main(String[] args) {
        InMemoryAppender mem = new InMemoryAppender();
        CountingAppender cnt = new CountingAppender();
        Logger log = new Logger();
        log.addFilter(new LevelFilter(Levels.WARN));
        log.addAppender(mem);
        log.addAppender(cnt);

        log.log(Levels.INFO, "day la log debug", 100);
        check("below min level dropped", mem.records.isEmpty() && cnt.count == 0);
        log.log(Levels.WARN, "disk gan day", 110);
        check("warn passes one filter", mem.records.size() == 1 && cnt.count == 1);
        check("record keeps fields", mem.records.get(0).message().equals("disk gan day") && mem.records.get(0).level() == Levels.WARN && mem.records.get(0).timestamp() == 110);
        log.log(Levels.ERROR, "boom", 120);
        check("reaches all appenders", mem.records.size() == 2 && cnt.count == 2);

        InMemoryAppender mem2 = new InMemoryAppender();
        Logger log2 = new Logger();
        log2.addAppender(new PiiMask(mem2));
        log2.log(Levels.INFO, "Goi 0912345678 kiem tra", 200);
        LogRecord r2 = mem2.records.get(0);
        check("mask hides digits", r2.message().equals("Goi ********** kiem tra"));
        check("mask keeps level and ts", r2.level() == Levels.INFO && r2.timestamp() == 200);

        InMemoryAppender mem3 = new InMemoryAppender();
        Logger log3 = new Logger();
        log3.addAppender(new PiiMask(new TimestampDecorator(mem3)));
        log3.log(Levels.WARN, "user 12345 login 00", 300);
        check("decorators mask inner first", mem3.records.get(0).message().equals("[ts=300] user ***** login **"));

        Logger log4 = new Logger();
        CountingAppender cnt4 = new CountingAppender();
        log4.addFilter(new LevelFilter(Levels.INFO));
        log4.addFilter(new OnlyOtp());
        log4.addAppender(cnt4);
        log4.log(Levels.ERROR, "system crash", 400);
        check("chain second filter can veto", cnt4.count == 0);
        log4.log(Levels.ERROR, "otp invalid", 410);
        check("chain all must accept", cnt4.count == 1);

        Logger log5 = new Logger();
        CountingAppender cnt5 = new CountingAppender();
        log5.addAppender(cnt5);
        log5.log(Levels.DEBUG, "custom", 500);
        check("new appender works", cnt5.count == 1 && cnt5.last.message().equals("custom"));

        System.out.println("RESULT " + p + "/" + n);
    }
}`,
      reference: `import java.util.*;

class Levels {
    static final int DEBUG = 0, INFO = 1, WARN = 2, ERROR = 3;
}

class LogRecord {
    private final int level;
    private final String message;
    private final long timestamp;
    LogRecord(int level, String message, long timestamp) {
        this.level = level; this.message = message; this.timestamp = timestamp;
    }
    int level() { return level; }
    String message() { return message; }
    long timestamp() { return timestamp; }
}

interface LogFilter { boolean accept(LogRecord r); }

interface Appender { void append(LogRecord r); }

class InMemoryAppender implements Appender {
    final List<LogRecord> records = new ArrayList<>();
    public void append(LogRecord r) { records.add(r); }
}

class LevelFilter implements LogFilter {
    private final int minLevel;
    LevelFilter(int minLevel) { this.minLevel = minLevel; }
    public boolean accept(LogRecord r) { return r.level() >= minLevel; }
}

class TimestampDecorator implements Appender {
    private final Appender next;
    TimestampDecorator(Appender next) { this.next = next; }
    public void append(LogRecord r) {
        next.append(new LogRecord(r.level(), "[ts=" + r.timestamp() + "] " + r.message(), r.timestamp()));
    }
}

class PiiMask implements Appender {
    private final Appender next;
    PiiMask(Appender next) { this.next = next; }
    public void append(LogRecord r) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < r.message().length(); i++) {
            char c = r.message().charAt(i);
            sb.append(Character.isDigit(c) ? '*' : c);
        }
        next.append(new LogRecord(r.level(), sb.toString(), r.timestamp()));
    }
}

class Logger {
    private final List<LogFilter> filters = new ArrayList<>();
    private final List<Appender> appenders = new ArrayList<>();

    void addFilter(LogFilter f) { if (f != null) filters.add(f); }
    void addAppender(Appender a) { if (a != null) appenders.add(a); }

    void log(int level, String message, long timestamp) {
        LogRecord r = new LogRecord(level, message, timestamp);
        for (LogFilter f : filters) {
            if (!f.accept(r)) return;
        }
        for (Appender a : appenders) a.append(r);
    }
}`,
      hints: [
        'PiiMask thay từng chữ số thành dấu sao rồi tạo LogRecord mới; không được mutate bất kỳ field nào.',
        'Trong Logger, duyệt filter trước, chỉ khi mọi filter đồng ý mới duyệt appender.',
        'addFilter và addAppender chỉ thêm khi tham số khác null.',
      ],
      explain: `Điểm quan trọng nhất của bài này là quy tắc "record là bất biến: Decorator thay bản mới, không sửa bản cũ" và "thứ tự bọc Decorator quyết định thứ tự xử la": PiiMask bên ngoài bọc Timestamp bên trong thì số trong timestamp bị che; ngược lại giữ nguyên timestamp và chỉ che số trong message. Lỗi thường gặp là dùng Character.isLetterOrDigit để che (sai, chỉ che chữ số), hay dùng replaceAll với regex (dễ sai mã hóa). Còn Logger sai là gọi appender có filter chưa đồng ý, tức là filter chỉ coi như gợi ý.`,
    },
  ],
  check: [
    {
      q: 'Pipeline trong Logger của bài này duyệt filter theo quy tắc nào?',
      options: [
        'Một filter đồng ý là đủ, event được gửi tới appender',
        'Mọi filter phải đồng ý; một filter từ chối là event bị bỏ',
        'Filter đầu tiên quyết định, các filter sau không làm gì',
        'Filter chỉ dùng để ghi log vào file, không lọc',
      ],
      answer: 1,
      explain: `Filter chain kiểu từng mắt xích có quyền phủ quyết: mọi filter phải đồng ý thì event mới đi tới appender; kiểu này dùng khi một log sai level không được đi đâu cả.`,
    },
    {
      q: 'Vì sao định dạng (timestamp, mask PII) là Decorator bọc appender chứ không nằm trong Logger?',
      options: [
        'Để Logger có ít method hơn',
        'Để combo định dạng được cấu hình độc lập cho mỗi đích ghi, và Logger không phải sửa khi thêm định dạng mới',
        'Format chậm hơn trong Logger',
        'Để tránh dùng interface',
      ],
      answer: 1,
      explain: `Decorator bọc appender cho phép phối hợp từng định dạng cho từng đích ghi; Logger giữ nguyên hai việc lọc và phát.`,
    },
    {
      q: 'Bọc {{new PiiMask(new TimestampDecorator(mem))}} luồng xử lý là gì?',
      options: [
        'Thêm timestamp trước, che số sau; số trong timestamp bị che',
        'Che số trong message trước, thêm timestamp sau; timestamp giữ nguyên chữ số',
        'Cả hai phải cùng chạy song song',
        'Timestamp chỉ áp dụng cho level ERROR',
      ],
      answer: 1,
      explain: `Decorator trong xử lý trước, Decorator ngoài xử lý sau; do đó PiiMask (trong) chạy trước Timestamp (ngoài), timestamp thêm sau không bị che.`,
    },
    {
      q: 'LogRecord nên được thiết kế thế nào?',
      options: [
        'Mutable, để Decorator sửa save code',
        'Bất biến: Decorator tạo record mới, giữ nguyên object cũ để thread-safe và dễ suy luận',
        'Có getters và setters đầy đủ',
        'Ghi trực tiếp vào field public',
      ],
      answer: 1,
      explain: `Record bất biến cho phép Decorator tạo bản mới an toàn và không gây hiệu ứng lăn tàu khi nhiều appender cùng thao tác trên cùng record.`,
    },
  ],
  related: ['architecture-002', 'architecture-016'],
  tags: ['logging-framework', 'filter-chain', 'decorator-pattern', 'pii-mask', 'appenders', 'LLD'],
},
{
  id: 'lesson-architecture-008',
  track: 'architecture',
  order: 8,
  title: 'Text editor Undo/Redo: Command pattern, giới hạn lịch sử và gộp thao tác gõ',
  level: 'mid',
  minutes: 30,
  goals: [
    'Dùng Command pattern để mỗi thao tác biết cách làm và hoàn tác chính nó',
    'Giới hạn kích thước lịch sử undo bằng một deque có giới hạn',
    'Gộp các ký tự gõ liên tiếp thành một command để undo trả về cả từ',
  ],
  body: `**Tóm tắt:** Text editor dùng Command pattern cho undo/redo, gộp các thao tác gõ liên tiếp và giới hạn lịch sử bằng deque để tiết kiệm bộ nhớ.

### Vòng LLD cho editor với Undo/Redo
Trong word processor hoặc editor (VS Code, Google Docs) mỗi lần nhận ký tự là một diff nhỏ — một file có hàng nghìn chữ cái vẫn phải undo được *cả cụm*, không phải từng ký tự một. Bài phỏng vấn LLD này khai thác Command pattern: mỗi thao tác (gõ, xoá) là một command biết tự thực thi và tự hoàn tác; history là tập command; redo là tái thực thi. Đi hai câu hỏi làm rõ trước: lịch sử có giới hạn bằng bao nhiêu (bộ nhớ có hạn)? Hai lần gõ liền nhau tính là một thao tác hay hai? (Câu thứ hai ra câu "gộp": gõ liên tiếp liền kề thì gộp vào một lệnh.)

### Sơ đồ class
~~~text
Cmd (abstract)
  |-- pos int
  |-- execute(Editor e) : tác động vào buffer và cursor
  |-- undo(Editor e)    : trả buffer về trạng thái cũ
InsertCmd  (pos, text) : execute chèn pos; undo xoá đoạn [pos, pos+len)
DeleteCmd  (pos, removed) : execute xoá đoạn; undo chèn lại
Editor
  |-- buf StringBuilder, cursor int
  |-- undoStack : Deque đầu tiên là command mới nhất
  |-- redoStack : Deque
  |-- type(s), delete(n), undo(), redo(), run(cmd)
~~~

### Hai ngăn cho undo và redo
Một ngăn không đủ: khi undo, command bị đẩy sang redoStack; khi redo, lại quay về undoStack. Mỗi lần người dùng **thực hiện một thao tác mới** (type, delete, hoặc run một command tự thêm), hệ thống xoá mọi lệnh đang chờ trong redoStack — không còn đường redo về nhánh cũ nữa, vì lịch sử đã tách nhánh. Như vậy: sau khi undo, người dùng có kiểu chữ mới — redoStack phải rỗng.

~~~flow
title: Hai ngăn undo/redo: command di chuyển giữa hai ngăn
dir: TB
start[Người dùng gõ/xoá] -> push[Push command vào undoStack]
push -> xoa[Xoá redoStack: không redo về nhánh cũ]
xoa -> done1((Kết thúc))
undo[Bấm Undo] -> pop1[Pop undoStack]
pop1 -> exe1[Chạy command.undo()]
exe1 -> push2[Push vào redoStack]
push2 -> done2((Kết thúc Undo))
redo[Bấm Redo] -> pop2[Pop redoStack]
pop2 -> exe2[Chạy command.execute()]
exe2 -> push3[Push vào undoStack]
push3 -> done3((Kết thúc Redo))
~~~
Lệnh mới xóa redoStack vì lịch sử đã tách nhánh.

### Gộp thao tác gõ liên tiếp
Khi gõ {{type("he")}} rồi {{type("llo")}} và cursor đang nằm ngay sau phần text của command chèn trước đó, editor thật coi hai lần gõ là một lệnh duy nhất. Quy tắc: **command mới là một InsertCmd, lịch sử không có lệnh pending (redoStack rỗng), và vị trí cursor nằm đúng ở cuối phần text của InsertCmd trên đỉnh stack** — khi đó chỉ cần nối text của command cũ: {{top.text += s}}. Nếu người dùng đã undo (hoặc đã xoá ký tự bằng delete) trước đó, hoặc lệnh trên đỉnh là DeleteCmd, thì phải mở một command mới. Không thể gộp qua ranh giới lệnh loại khác.

Điều thú vị: gộp **không** làm tăng kích thước lịch sử. Nhưng một command gộp dài nhiều chữ vẫn trả về undo một lần — đúng như cảm giác người dùng.

### Giới hạn lịch sử
Vì bộ nhớ có hạn, lịch sử chỉ giữ {{limit}} command gần nhất: khi push làm tăng kích thước vượt giới hạn thì **bỏ command cũ nhất** (deque removeLast). Điều này buộc tester phải check: sau một chuỗi dài các thao tác luôn {{historySize() <= limit}}; khi vượt mốc, các command cũ không thể undo nữa — cursor và buffer vẫn nhất quán vì nó được quyết định theo mỗi thao tác, còn undo chỉ sống trên những command còn lại.

### SOLID áp dụng ở đâu
- **OCP:** thêm command loại mới không phải sửa Editor (giữ {{run(Cmd)}}): ví dụ "Replace All", "Auto-link" hay một MacroCommand đều là một lớp mới.
- **SRP:** mỗi command chỉ biết tự thực hiện và hoàn tác của chính nó; Editor chỉ quản lý buffer, cursor, và hai ngăn.
- **DIP:** Editor phụ thuộc lớp Cmd; test có thể viết một UpperCmd tự thêm.

### Trade-off
| Hướng triển khai | Ưu điểm | Nhược điểm | Khi nào chọn |
|---|---|---|---|
| Snapshot toàn buffer cho mỗi lần chỉnh | Giải thích dễ | Tốn bộ nhớ trầm trọng với file lớn | Editor lớn hơn vài trăm KB |
| Command pattern + diff | Nhẹ bộ nhớ, undo theo từng thao tác | Phải cài execute và undo cho từng loại lệnh mới | Text editor, design tool |
| CRDT / operational transform | Nhiều người cùng sửa toàn được | Phức tạp hơn nhiều | Google Docs, Figma |

### Liên hệ phỏng vấn
Chuẩn bị trước hai câu hỏi đi tiếp: "Nếu nhiều người cùng sửa một file (realtime)?" — câu trả lời là Operational Transform hoặc CRDT, và undo ở đó phức tạp hơn nhiều; và "Nếu muốn undo theo từ thay vì theo ký tự?" — câu trả lời là quy tắc gộp theo con trỏ như bài này, hoặc gộp theo thời gian. Khi hỏi về offrir, giải thích rằng Command là lớp discrete có execute, undo và redo tại chỗ; Editor chỉ quản lý hai ngăn.

> Senior tip: Tôi từng thấy một ứng dụng office tự viết lưu toàn buffer như một chuỗi String cho mỗi mức undo → với file 1 MB, 100 undo ăn 100 MB. Command pattern nặng hơn một chút khi code, nhưng là lựa chọn duy nhất giữ được scale. Chi phí đáng trả vì bộ nhớ tiết kiệm hàng chục lần.`,
  exercises: [
    {
      title: 'Editor: undo redo có giới hạn và gộp gõ liên tiếp',
      prompt: `Hoàn thiện class {{Editor}} dùng class {{Cmd}}, {{InsertCmd}}, {{DeleteCmd}} cho sẵn.

API cần có:
- {{type(String s)}}: nếu {{s}} rỗng thì bỏ qua. Nếu đỉnh undoStack là một {{InsertCmd}} và vị trí {{cursor}} đang nằm ngay sau phần text của nó và **không** có lệnh pending trong redoStack thì **gộp**: {{top.text += s}}, buf chèn s tại cursor, cursor tăng theo {{s.length}}. Ngược lại chạy một InsertCmd mới qua {{run(Cmd)}}.
- {{delete(int n)}}: không làm gì nếu cursor bằng 0; số ký tự xoá là {{min(n, cursor)}} (xoá đoạn ngay trước cursor), như một {{DeleteCmd}}.
- {{undo()}} / {{redo()}}: nếu có lệnh trong ngăn, lấy ra; undo hoàn tác; redo thực thi lại; trả về {{true}} khi có thao tác được thực hiện, {{false}} nếu không.
- {{run(Cmd c)}}: thực thi c, push vào undoStack, đồng thời **xóa redoStack**.
- Giới hạn: sau một lần push, nếu {{historySize() > limit}} bỏ command cũ nhất.
- {{canUndo()}}, {{canRedo()}}, {{historySize()}}, {{text()}}, {{cursor()}}.`,
      starter: `import java.util.*;

class Cmd {
    final int pos;
    Cmd(int pos) { this.pos = pos; }
    void execute(Editor e) { }
    void undo(Editor e) { }
}

class InsertCmd extends Cmd {
    String text;
    InsertCmd(int pos, String text) { super(pos); this.text = text; }
    void execute(Editor e) { e.buf.insert(pos, text); e.cursor = pos + text.length(); }
    void undo(Editor e) { e.buf.delete(pos, pos + text.length()); e.cursor = pos; }
}

class DeleteCmd extends Cmd {
    String removed;
    DeleteCmd(int pos, String removed) { super(pos); this.removed = removed; }
    void execute(Editor e) { e.buf.delete(pos, pos + removed.length()); e.cursor = pos; }
    void undo(Editor e) { e.buf.insert(pos, removed); e.cursor = pos + removed.length(); }
}

class Editor {
    StringBuilder buf = new StringBuilder();
    int cursor = 0;
    private final int limit;
    private final Deque<Cmd> undoStack = new ArrayDeque<>();
    private final Deque<Cmd> redoStack = new ArrayDeque<>();

    Editor(int historyLimit) { this.limit = historyLimit; }

    String text() { return buf.toString(); }
    int cursor() { return cursor; }
    boolean canUndo() { throw new UnsupportedOperationException("TODO"); }
    boolean canRedo() { throw new UnsupportedOperationException("TODO"); }
    int historySize() { throw new UnsupportedOperationException("TODO"); }
    void run(Cmd c) { throw new UnsupportedOperationException("TODO"); }
    void type(String s) { throw new UnsupportedOperationException("TODO"); }
    void delete(int n) { throw new UnsupportedOperationException("TODO"); }
    boolean undo() { throw new UnsupportedOperationException("TODO"); }
    boolean redo() { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `import java.util.*;

public class Main {
    static int p = 0, n = 0;
    static void check(String name, boolean ok) {
        n++; if (ok) { p++; System.out.println("PASS " + name); } else System.out.println("FAIL " + name);
    }
    static class UpperCmd extends Cmd {
        String saved;
        UpperCmd() { super(0); }
        void execute(Editor e) {
            saved = e.buf.toString();
            e.buf.setLength(0);
            e.buf.append(saved.toUpperCase());
            e.cursor = 0;
        }
        void undo(Editor e) {
            e.buf.setLength(0);
            e.buf.append(saved);
            e.cursor = 0;
        }
    }
    public static void main(String[] args) {
        Editor ed = new Editor(5);
        check("empty editor", ed.text().equals("") && ed.historySize() == 0 && !ed.canUndo() && !ed.canRedo());
        ed.type("hello");
        check("typed text and cursor", ed.text().equals("hello") && ed.cursor() == 5 && ed.historySize() == 1);
        check("undo reverts", ed.undo() && ed.text().equals("") && ed.cursor() == 0 && ed.canRedo());
        check("redo restores", ed.redo() && ed.text().equals("hello") && ed.cursor() == 5);

        Editor ed2 = new Editor(5);
        ed2.type("he");
        ed2.type("llo");
        check("consecutive typing merges", ed2.text().equals("hello") && ed2.historySize() == 1);
        ed2.undo();
        check("merged undo reverts whole run", ed2.text().equals("") && ed2.historySize() == 0);
        ed2.redo();
        ed2.undo();
        ed2.type("x");
        check("new edit clears redo", ed2.text().equals("x") && !ed2.canRedo() && ed2.historySize() == 1);
        ed2.undo();
        check("new command undo reverts separately", ed2.text().equals("") && ed2.historySize() == 0);

        Editor ed3 = new Editor(5);
        ed3.type("abcd");
        ed3.delete(2);
        check("delete is one command", ed3.text().equals("ab") && ed3.cursor() == 2 && ed3.historySize() == 2);
        ed3.type("x");
        check("delete breaks typing run", ed3.text().equals("abx") && ed3.historySize() == 3);
        ed3.undo();
        check("undo new typing first", ed3.text().equals("ab") && ed3.cursor() == 2);
        ed3.undo();
        check("undo restores deleted chars", ed3.text().equals("abcd") && ed3.cursor() == 4);
        ed3.delete(10);
        check("delete clamps at cursor", ed3.text().equals("") && ed3.cursor() == 0 && ed3.historySize() == 2);
        check("redo cleared after new edit", !ed3.redo() && ed3.text().equals(""));
        ed3.undo();
        check("undo clamped delete", ed3.text().equals("abcd") && ed3.cursor() == 4);

        Editor ed4 = new Editor(2);
        ed4.type("aa");
        ed4.delete(1);
        ed4.type("b");
        check("history bounded at limit", ed4.historySize() == 2);
        ed4.undo();
        ed4.undo();
        check("oldest command dropped", ed4.text().equals("aa") && !ed4.canUndo());
        ed4.delete(5);
        check("delete clamps at buffer start", ed4.text().equals("") && ed4.cursor() == 0);

        Editor ed5 = new Editor(5);
        ed5.delete(3);
        check("delete on empty is no-op", ed5.historySize() == 0 && ed5.text().equals(""));

        Editor ed6 = new Editor(5);
        ed6.type("hey");
        ed6.run(new UpperCmd());
        check("custom command runs", ed6.text().equals("HEY") && ed6.historySize() == 2);
        ed6.undo();
        check("custom command undoes", ed6.text().equals("hey") && ed6.historySize() == 1);

        System.out.println("RESULT " + p + "/" + n);
    }
}`,
      reference: `import java.util.*;

class Cmd {
    final int pos;
    Cmd(int pos) { this.pos = pos; }
    void execute(Editor e) { }
    void undo(Editor e) { }
}

class InsertCmd extends Cmd {
    String text;
    InsertCmd(int pos, String text) { super(pos); this.text = text; }
    void execute(Editor e) { e.buf.insert(pos, text); e.cursor = pos + text.length(); }
    void undo(Editor e) { e.buf.delete(pos, pos + text.length()); e.cursor = pos; }
}

class DeleteCmd extends Cmd {
    String removed;
    DeleteCmd(int pos, String removed) { super(pos); this.removed = removed; }
    void execute(Editor e) { e.buf.delete(pos, pos + removed.length()); e.cursor = pos; }
    void undo(Editor e) { e.buf.insert(pos, removed); e.cursor = pos + removed.length(); }
}

class Editor {
    StringBuilder buf = new StringBuilder();
    int cursor = 0;
    private final int limit;
    private final Deque<Cmd> undoStack = new ArrayDeque<>();
    private final Deque<Cmd> redoStack = new ArrayDeque<>();

    Editor(int historyLimit) { this.limit = historyLimit; }

    String text() { return buf.toString(); }
    int cursor() { return cursor; }
    boolean canUndo() { return !undoStack.isEmpty(); }
    boolean canRedo() { return !redoStack.isEmpty(); }
    int historySize() { return undoStack.size(); }

    void run(Cmd c) {
        redoStack.clear();
        c.execute(this);
        undoStack.addFirst(c);
        while (undoStack.size() > limit) undoStack.removeLast();
    }

    void type(String s) {
        if (s == null || s.isEmpty()) return;
        boolean hadRedo = !redoStack.isEmpty();
        Cmd top = undoStack.peekFirst();
        boolean merged = !hadRedo && top instanceof InsertCmd
                && top.pos + ((InsertCmd) top).text.length() == cursor;
        if (merged) {
            ((InsertCmd) top).text += s;
            buf.insert(cursor, s);
            cursor += s.length();
        } else {
            run(new InsertCmd(cursor, s));
        }
    }

    void delete(int n) {
        if (n <= 0 || cursor <= 0) return;
        int count = Math.min(n, cursor);
        int pos = cursor - count;
        run(new DeleteCmd(pos, buf.substring(pos, cursor)));
    }

    boolean undo() {
        Cmd c = undoStack.pollFirst();
        if (c == null) return false;
        c.undo(this);
        redoStack.addFirst(c);
        return true;
    }

    boolean redo() {
        Cmd c = redoStack.pollFirst();
        if (c == null) return false;
        c.execute(this);
        undoStack.addFirst(c);
        return true;
    }
}`,
      hints: [
        'run(Cmd) là nơi duy nhất quyết định: xoá redoStack, thực thi command, push lên undoStack, rồi cắt bớt nếu vượt giới hạn.',
        'type(String) chỉ gộp khi đỉnh undoStack là InsertCmd, cursor đang ở cuối phần text của nó và redoStack đang rỗng.',
        'Dùng addFirst và removeLast với Deque (ArrayDeque) như một ngăn xếp có giới hạn.',
      ],
      explain: `Ghi nhớ 3 điểm: (1) **undo() chỉ gọi cmd.undo()**: mỗi loại command tự biết hoàn tác chính mình, Editor không có nhánh if nào; khi thêm command mới thì Editor không đổi. (2) **gộp điều kiện**: phải kiểm cả redoStack rỗng, còn top phải là InsertCmd, và vị trí con trỏ nằm đúng ở cuối phần text trước đó; thiếu một điều kiện là merge sai khi user vừa undo — sinh một lịch sử trôi nổi không đúng nhánh. (3) **giới hạn lịch sử** cắt bớt từ đuôi deque; removeLast loại command cũ nhất, còn lệnh mới ở đầu.`,
    },
  ],
  check: [
    {
      q: 'Vì sao dùng Command pattern thay vì lưu snapshot của buffer ở mỗi lần chỉnh sửa?',
      options: [
        'Snapshot nhanh hơn khi có nhiều người dùng',
        'Command chỉ lưu diff nên nhẹ bộ nhớ; có thêm hành vi tự hoàn tác (undo) không cần snapshot',
        'Snapshot không dùng được với StringBuilder',
        'Command luôn đơn giản hơn khi phải cài execute và undo',
      ],
      answer: 1,
      explain: `Snapshot toàn buffer ăn bộ nhớ với file lớn; Command lưu diff và biết tự hoàn tác, thêm loại command mới không phải sửa Editor.`,
    },
    {
      q: 'Khi gõ vài ký tự sau khi vừa undo, redoStack phải ở trạng thái nào?',
      options: [
        'Giữ nguyên, người dùng vẫn redo được phần đã undo trước đó',
        'Bị xoá sạch, vì lịch sử đã tách rời khỏi nhánh cũ',
        'Được push thêm một bản ghi bằng 0',
        'Tự động redo phần đã undo',
      ],
      answer: 1,
      explain: `Mỗi lần thực hiện một lệnh mới (bao gồm gộp gõ), redoStack phải bị xoá — history đã tách nhánh, không có con đường redo về nhánh cũ.`,
    },
    {
      q: 'Lịch sử undo giới hạn {{limit}} điểm, khi vượt phải làm gì?',
      options: [
        'Ném ngoại lệ',
        'Bỏ command cũ nhất (removeLast) khỏi ngăn, giữ số command đúng bằng giới hạn',
        'Gộp tất cả vào một command',
        'Tắt undo đi vĩnh viễn',
      ],
      answer: 1,
      explain: `Chuẩn của editor thật: history là deque giới hạn, bỏ command cũ nhất; buffer và cursor vẫn nhất quán vì buffer và cursor được cập nhật theo từng thao tác, còn undo chỉ hoạt động trên lệnh còn nằm lại.`,
    },
    {
      q: 'Thử gộp gõ "he" và "llo": điều kiện nào **không** bắt buộc để gộp?',
      options: [
        'Đỉnh undoStack là InsertCmd và vị trí con trỏ nằm ngay sau phần text của nó',
        'redoStack đang rỗng (người dùng không vừa undo)',
        'Không có DeleteCmd nằm giữa hai lần gõ',
        'Thời gian giữa hai lần gõ nhỏ hơn 50 ms',
      ],
      answer: 3,
      explain: `Đo thời gian là chiến lược của một số editor (timeout-based), nhưng rules của bài này gộp theo vị trí; thời gian giữa hai lần gõ không có trong hợp đồng của bài này.`,
    },
  ],
  related: ['architecture-002'],
  tags: ['text-editor', 'command-pattern', 'undo-redo', 'command-merge', 'bounded-history', 'LLD'],
},

{
  id: 'lesson-architecture-009',
  track: 'architecture',
  order: 9,
  title: 'Consistent hashing và virtual node: phân tán key, thêm/bớt node chỉ di chuyển ~1/N',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích bài toán chia key vào nhiều node và vì sao modulo đơn giản phá vỡ khi cluster thay đổi',
    'Mô tả consistent hashing: vòng băm, ánh xạ key/node, và vì sao thêm/bớt node chỉ di chuyển khoảng 1/N key',
    'Hiểu virtual node (vnode) cân bằng tải và tự mô phỏng HashRing bằng Java thuần với TreeMap',
  ],
  body: `**Tóm tắt:** Consistent hashing đặt node và key lên cùng một "vòng" băm; mỗi key thuộc về node kế tiếp trên vòng. Khi thêm hoặc bớt một node, chỉ các key nằm trên cung ảnh hưởng bị di chuyển (kỳ vọng ~1/N), thay vì phải xáo trộn phần lớn dữ liệu như cách chia {{hash(key) % N}}. Virtual node (vnode) gán nhiều vị trí cho mỗi node vật lý để phân bố đều hơn.

### Vấn đề: chia dữ liệu/cache vào nhiều máy
Giả sử bạn có một hệ thống cache (giống Redis dùng làm cache, nhưng ở đây ta nói về nguyên lý phân tán) gồm N máy. Mỗi key (ví dụ mã người dùng) cần được đặt trên đúng một máy để tra cứu nhanh. **Thuật ngữ:** **node** là một máy/chủ thể lưu dữ liệu trong cụm (như một server cache). **Shard/partition** là phần dữ liệu mà một node chịu trách nhiệm.

**Băm (hash)** là hàm biến một chuỗi bất kỳ thành một số, cùng đầu vào luôn cho cùng đầu ra (ví dụ {{hash("user42") = 125}}). Cách ngây thơ: {{nodeIndex = hash(key) % N}}. Ví dụ 3 node, key "user42" có hash 125 thì {{125 % 3 = 2}} → node 2. Cách này nhanh và đều nếu hash tốt. Nhưng khi cluster thay đổi thì sao?

### Vì sao modulo % N vỡ khi thêm/bớt node
Khi N đổi (thêm 1 máy mới: N=3→4, hoặc 1 máy hỏng: N=3→2), mẫu số của phép chia dư đổi, nên **phần lớn key** ra chỉ số khác (tỉ lệ đổi khi thêm máy là N/(N+1): 3→4 là 75%, 6→7 là ~86%). Kết quả: cache miss hàng loạt, tất cả request đổ về database gốc cùng lúc — hiện tượng gọi là *cache stampede* (bầy đàn đập vào DB). Với dữ liệu có trạng thái (sharded database), bạn phải di chuyển phần lớn dữ liệu.

~~~text
3 node (mod 3):  hash 5->2, hash 7->1, hash 8->2
4 node (mod 4):  hash 5->1, hash 7->3, hash 8->0   (phần lớn đổi chỗ)
~~~

Ta cần một cách ánh xạ mà khi N thay đổi, chỉ một phần nhỏ key phải di chuyển.

### Consistent hashing: vòng băm
Consistent hashing (Karger và cộng sự, 1997; nổi tiếng qua Amazon Dynamo) dùng một không gian băm có cấu trúc **vòng**:

1. Chọn một hàm băm {{H}} cho ra giá trị trong khoảng cố định, ví dụ 0..2^32-1, và coi khoảng đó nối đầu-cuối thành một vòng tròn (0 đứng cạnh giá trị lớn nhất).
2. **Đặt node lên vòng:** băm tên/địa chỉ mỗi node → mỗi node có một vị trí (góc) trên vòng.
3. **Đặt key lên vòng:** băm key → key có một vị trí trên vòng.
4. **Quy tắc ánh xạ:** đi theo chiều kim đồng hồ từ vị trí của key, gặp **node đầu tiên** thì key thuộc node đó. (Nếu vượt quá điểm lớn nhất trên vòng thì quay về node nhỏ nhất — vòng "cuốn".)

Sơ đồ dưới đây mô phỏng các vị trí trên vòng (xếp theo chiều kim đồng hồ) và đường đi của mỗi key tới node kế tiếp; key {{k4}} vượt điểm lớn nhất nên "cuốn vòng" về đầu:
~~~flow
title: Ánh xạ key về node trên vòng băm
dir: LR
k1((k1 · 15)) -> nc[N_C · 20]: gặp đầu tiên
k2((k2 · 30)) -> nb[N_B · 90]
k3((k3 · 100)) -> na[N_A · 350]
k4((k4 · 400)) -> nc: cuốn vòng qua 0
group Vong bam: k1, k2, k3, k4, nc, nb, na
~~~

### Vì sao thêm/bớt node chỉ di chuyển ~1/N key
- **Thêm node D** vào giữa B và A: chỉ những key trước đây đi từ B tới A mà nay gặp D trước — tức các key trên **cung B→D** — chuyển sang D. Các key khác giữ nguyên. Khi thêm node thứ N+1, cung đó dài khoảng 1/(N+1) vòng (thường nói gọn là ~1/N).
- **Bớt node B**: chỉ các key đang thuộc B chuyển sang node kế tiếp (A). Các key của node khác không đổi.

Đây là điểm mấu chốt: thay đổi cục bộ (1 node) chỉ gây di chuyển cục bộ (~1/N dữ liệu). So với modulo, đây là khác biệt giữa "đổ lại cả kho" và "chuyển một ngăn".

### Vấn đề phân bố không đều và virtual node
Với ít node vật lý, vài điểm băm ngẫu nhiên có thể dồn về một phía vòng → một node gánh rất nhiều key, node khác gần rỗng (mất cân bằng tải). Giải pháp: **virtual node (vnode)** — mỗi node vật lý được gán **V vị trí** trên vòng (ví dụ 100–200 vnode), bằng cách băm các tên giả như {{nodeA#0}}, {{nodeA#1}}, ..., {{nodeA#199}}. V lớn → mỗi node chiếm nhiều cung nhỏ rải khắp vòng → tải cân bằng hơn (xấp xỉ đều). Khi node A rời cụm, ta xóa tất cả vnode của A; các key trên các cung nhỏ đó rải sang nhiều node khác nhau thay vì dồn vào một node.

### Cơ chế thật trong các hệ thống (tên thật)
- **Amazon Dynamo** (bài báo 2007) dùng consistent hashing + vnode để phân vùng dữ liệu; đây là nguồn gốc làm kỹ thuật này phổ biến.
- **Apache Cassandra**: mỗi node sở hữu các *token* (mỗi token là một vị trí trên vòng, tương ứng một vnode); cấu hình {{num_tokens}} (vnode). Partitioner (ví dụ {{Murmur3Partitioner}}) băm khóa phân vùng ({{partition key}} — khóa dùng để xác định dữ liệu) thành token.
- **Riak** và **Akka Cluster** ({{ConsistentHashingRouter}} / {{ConsistentHash}} trong thư viện) cũng dùng vòng băm + vnode.
- **Ketama** là thuật toán consistent hashing dùng trong các client memcached.
- **Redis Cluster** thì **không** dùng vòng consistent hashing kiểu này: nó dùng 16384 *hash slot*, gán dải slot cố định cho mỗi master ({{CRC16(key) mod 16384}}). Mục tiêu tương tự (di chuyển ít khi thay đổi), cơ chế khác — phỏng vấn senior hay phân biệt hai cách.

### Bản mô phỏng trong bài tập (đơn giản hoá)
Bài tập tự viết {{HashRing}} bằng JDK thuần:
- Dùng {{TreeMap<Integer, String>}} (cây đỏ-đen có thứ tự) để lưu {{vị trí vnode → tên node vật lý}}. Tra "node kế tiếp theo chiều kim đồng hồ" chính là {{ceilingEntry(hash)}}; nếu null thì cuốn vòng bằng {{firstEntry()}}. Đây đúng vai trò của vòng.
- **Hàm băm xác định**: dùng {{s.hashCode()}} rồi **trộn 32-bit** (xor-shift + nhân) trước khi lấy {{% ringSize}}. Vì sao phải trộn? {{String.hashCode()}} của các chuỗi liên tiếp như {{nodeA#0}}, {{nodeA#1}}… cũng liên tiếp nhau, nên 500 vnode của một node sẽ dồn thành một cụm trên vòng — node đó ôm một cung khổng lồ. Trộn làm các vị trí rải đều (giống Murmur3/xxHash mà hệ thống thật dùng). Kết quả vẫn là hàm thuần, không random/thời gian nên test deterministic:

~~~java
int h = s.hashCode();
h ^= h >>> 16; h *= 0x7feb352d;   // xor-shift + nhân: đảo bit, phá cụm
h ^= h >>> 15; h *= 0x846ca68b;
h ^= h >>> 16;
return (h & 0x7fffffff) % ringSize; // & 0x7fffffff: xóa bit dấu, không âm
~~~

- Không có mạng, không có replication (nhân bản dữ liệu sang máy khác), không có health-check (kiểm tra máy còn sống). Mục tiêu: hiểu cơ chế ánh xạ và tỉ lệ di chuyển.

~~~java
// Ý tưởng tra cứu trên vòng bằng TreeMap (O(log V*N))
int h = hash(key);
Map.Entry<Integer, String> e = ring.ceilingEntry(h); // node đầu tiên >= h
if (e == null) e = ring.firstEntry();                // cuốn vòng
return e.getValue();                                  // tên node vật lý
~~~

### Ví dụ đời thực
Một hệ thống cache phân tán dùng 6 máy, mỗi máy 150 vnode (tổng 900 vnode). Lúc 2h sáng thiếu tài nguyên nên team thêm máy thứ 7. Trước khi thêm, họ băm 10 triệu key và đếm chủ sở hữu; sau khi thêm, chỉ **1/7 ≈ 14%** key đổi máy (khoảng 1,4 triệu key), đúng bằng phần dữ liệu của máy mới. Vì client chỉ cache theo key, 14% request bị miss và phải đọc DB; tỷ lệ hit giảm từ 96% xuống khoảng 83% trong khoảng 2 phút rồi tăng lại khi cache được làm nóng. Nếu dùng {{hash(key) % N}} (N từ 6 lên 7), khoảng **86%** key đổi máy: DB nhận đột biến gấp nhiều lần và có thể quá tải. Điểm cần nhớ: consistent hashing chỉ giảm *lượng* key phải chuyển; hệ thống vẫn phải theo dõi hit ratio và có kế hoạch làm nóng cache.

### Lỗi hay gặp
- **Quên cuốn vòng:** key có hash lớn hơn mọi vnode → {{ceilingEntry}} trả null. Phải lấy {{firstEntry()}}.
- **Quá ít vnode:** 1 vnode mỗi node → phân bố lệch, một node có thể nhận gấp đôi node khác.
- **Hàm băm không ổn định/ngẫu nhiên:** mỗi lần chạy ra mapping khác, cache không tìm lại được dữ liệu. Hash phải là hàm thuần (pure function — cùng đầu vào luôn cho cùng đầu ra).
- **Nhầm "di chuyển 1/N" là tuyệt đối:** đó là kỳ vọng khi hash đều và vnode đủ nhiều; thực tế dao động, vnode giúp giảm phương sai.

### Liên hệ phỏng vấn
Trả lời mẫu: "Nếu chia cache bằng {{hash(key) % N}}, mỗi lần thêm hoặc bớt một máy thì mẫu số đổi và phần lớn key bị ánh xạ sang máy khác — cache miss hàng loạt, DB có thể quá tải. Consistent hashing đặt cả key và máy lên một vòng băm; key thuộc về máy đầu tiên gặp theo chiều kim đồng hồ. Khi thêm một máy, chỉ các key trên cung kề máy mới bị chuyển, kỳ vọng khoảng 1/(N+1); khi bớt máy, key của máy đó chuyển sang máy kế tiếp. Với ít máy, vài vị trí băm có thể dồn cục bộ, nên thực tế dùng virtual node: mỗi máy có hàng trăm vnode rải khắp vòng để tải đều hơn. Cassandra dùng token/vnode trên vòng; Redis Cluster thì dùng 16384 hash slot với CRC16 — cùng mục tiêu giảm di chuyển nhưng cơ chế khác. Khi trả lời, nên nói rõ 'giảm lượng dữ liệu phải chuyển' chứ không phải 'không bao giờ phải chuyển'." Có thể vẽ nhanh vòng và chỉ cung di chuyển.

> Senior tip: Trong production, "di chuyển key" với cache chỉ nghĩa là cache miss tạm thời (chấp nhận được, có thể *warm up* — làm nóng cache bằng cách tải sẵn dữ liệu — dần). Nhưng với dữ liệu lưu bền (sharded DB), di chuyển 1/N dữ liệu khi thêm node vẫn là hàng chục GB và cần cơ chế *rebalancing* (cân bằng lại dữ liệu giữa các máy) an toàn, giới hạn băng thông, và không làm gián đoạn đọc/ghi. Consistent hashing giảm *lượng* phải chuyển, chứ không tự làm việc chuyển đó.
`,
  exercises: [
    {
      title: 'Cài HashRing consistent hashing với virtual node',
      prompt: `Hoàn thiện {{HashRing}} mô phỏng consistent hashing:

- {{HashRing(int ringSize, int virtualNodesPerNode)}}: {{ringSize}} là kích thước không gian băm (mọi vị trí vnode nằm trong [0, ringSize-1]); {{virtualNodesPerNode}} là số vnode cho mỗi node vật lý.
- {{int hash(String s)}}: băm xác định, không âm. Lấy {{s.hashCode()}} rồi **trộn 32-bit** bằng các phép xor-shift và nhân (xem đoạn code ở phần Body), sau đó lấy {{% ringSize}}. Phải trộn vì hashCode của {{nodeId#0}}, {{nodeId#1}}… là các số liên tiếp; nếu không trộn, các vnode của một node sẽ dồn thành một cụm và tải lệch nặng.
- {{void addNode(String nodeId)}}: thêm {{virtualNodesPerNode}} vnode. Vị trí vnode thứ {{i}} (i từ 0) là {{hash(nodeId + "#" + i)}}. Ghi nhận {{nodeId}} là một node vật lý. (Nếu hash trùng vị trí đã có, ghi đè cũng chấp nhận được với dữ liệu bài này.)
- {{void removeNode(String nodeId)}}: xóa toàn bộ vnode của {{nodeId}} khỏi vòng và khỏi tập node vật lý.
- {{String getNode(String key)}}: trả về node vật lý sở hữu {{key}} (node kế tiếp theo chiều kim đồng hồ: {{ceilingEntry}} theo hash của key, null thì {{firstEntry}}). Vòng rỗng trả về {{null}}.
- {{int nodeCount()}}: số node vật lý.
- {{int vnodeCount()}}: tổng số vnode trên vòng.

Dùng {{TreeMap<Integer, String>}} cho vòng. Không dùng thư viện ngoài, không random/thời gian.`,
      starter: `import java.util.*;

class HashRing {
    private final int ringSize;
    private final int vnodes;
    private final TreeMap<Integer, String> ring = new TreeMap<>();
    private final Set<String> physical = new LinkedHashSet<>();

    HashRing(int ringSize, int virtualNodesPerNode) {
        this.ringSize = ringSize;
        this.vnodes = virtualNodesPerNode;
    }

    int hash(String s) {
        throw new UnsupportedOperationException("TODO");
    }

    void addNode(String nodeId) {
        throw new UnsupportedOperationException("TODO");
    }

    void removeNode(String nodeId) {
        throw new UnsupportedOperationException("TODO");
    }

    String getNode(String key) {
        throw new UnsupportedOperationException("TODO");
    }

    int nodeCount() { return physical.size(); }

    int vnodeCount() { return ring.size(); }
}`,
      tests: `import java.util.*;

public class Main {
    static int p = 0, n = 0;
    static void check(String name, boolean ok) {
        n++; if (ok) { p++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name);
    }
    static void eq(Object e, Object a) { check("eq " + e, Objects.equals(e, a)); }

    public static void main(String[] args) {
        HashRing r = new HashRing(1_000_000, 500);
        r.addNode("A"); r.addNode("B"); r.addNode("C");
        check("3 physical nodes", r.nodeCount() == 3);
        // 3 node x 500 vnode = 1500; neu hash trung vi tri thi so vnode thuc te co the nho hon mot chut
        check("vnodes created", r.vnodeCount() > 1400 && r.vnodeCount() <= 1500);

        check("same key same node", Objects.equals(r.getNode("user42"), r.getNode("user42")));
        check("mapping not null", r.getNode("order-99") != null);

        int[] counts = new int[3];
        String[] nodes = {"A", "B", "C"};
        for (int i = 0; i < 9000; i++) {
            String owner = r.getNode("key-" + i);
            for (int j = 0; j < 3; j++) if (nodes[j].equals(owner)) counts[j]++;
        }
        for (int j = 0; j < 3; j++) {
            // 9000 key / 3 node = 3000 moi node; bien 2000..4000 du rong cho dao dong
            // nhung van bat duoc loi "khong tron hash" (khi do mot node co the > 4000)
            check(nodes[j] + " roughly balanced got=" + counts[j], counts[j] >= 2000 && counts[j] <= 4000);
        }

        String[] before = new String[6000];
        for (int i = 0; i < before.length; i++) before[i] = r.getNode("k-" + i);
        r.addNode("D");
        int moved = 0;
        Map<String, Integer> after = new HashMap<>();
        for (int i = 0; i < before.length; i++) {
            String now = r.getNode("k-" + i);
            if (!now.equals(before[i])) moved++;
            after.merge(now, 1, Integer::sum);
        }
        double ratio = moved / (double) before.length;
        check("moved ratio ~1/4 actual=" + ratio, ratio >= 0.10 && ratio <= 0.45);
        check("D receives keys", after.getOrDefault("D", 0) > 300);

        r.removeNode("B");
        check("3 physical after remove", r.nodeCount() == 3);
        check("vnodes after remove", r.vnodeCount() > 1400 && r.vnodeCount() <= 1500);
        boolean bLeaked = "B".equals(r.getNode("user42")) || "B".equals(r.getNode("order-99"));
        for (int i = 0; i < 2000 && !bLeaked; i++) if ("B".equals(r.getNode("k-" + i))) bLeaked = true;
        check("removed node never returned", !bLeaked);

        HashRing empty = new HashRing(1000, 10);
        check("empty ring null", empty.getNode("x") == null);
        empty.addNode("X");
        check("single node owns all", "X".equals(empty.getNode("a")) && "X".equals(empty.getNode("zzzz")));

        System.out.println("RESULT " + p + "/" + n);
    }
}`,
      reference: `import java.util.*;

class HashRing {
    private final int ringSize;
    private final int vnodes;
    private final TreeMap<Integer, String> ring = new TreeMap<>();
    private final Set<String> physical = new LinkedHashSet<>();

    HashRing(int ringSize, int virtualNodesPerNode) {
        this.ringSize = ringSize;
        this.vnodes = virtualNodesPerNode;
    }

    int hash(String s) {
        // hashCode cua "A#0", "A#1"... cung lien tiep; phai tron 32-bit
        // de 500 vnode cua mot node rai deu tren vong, khong don thanh cum
        int h = s.hashCode();
        h ^= h >>> 16; h *= 0x7feb352d;
        h ^= h >>> 15; h *= 0x846ca68b;
        h ^= h >>> 16;
        return (h & 0x7fffffff) % ringSize; // xoa bit dau de khong am
    }

    void addNode(String nodeId) {
        if (nodeId == null) return;
        physical.add(nodeId);
        for (int i = 0; i < vnodes; i++) {
            // moi vnode la mot vi tri tren vong
            int pos = hash(nodeId + "#" + i);
            ring.put(pos, nodeId);
        }
    }

    void removeNode(String nodeId) {
        if (nodeId == null) return;
        physical.remove(nodeId);
        for (int i = 0; i < vnodes; i++) {
            int pos = hash(nodeId + "#" + i);
            // chi xoa neu vi tri nay van thuoc nodeId (tranh xoa nham do va cham hiem)
            if (nodeId.equals(ring.get(pos))) ring.remove(pos);
        }
    }

    String getNode(String key) {
        if (ring.isEmpty()) return null;
        int h = hash(key);
        // node dau tien theo chieu kim dong ho (>= h)
        Map.Entry<Integer, String> e = ring.ceilingEntry(h);
        if (e == null) e = ring.firstEntry(); // cuon vong
        return e.getValue();
    }

    int nodeCount() { return physical.size(); }

    int vnodeCount() { return ring.size(); }
}`,
      hints: [
        'TreeMap có {{ceilingEntry(key)}} trả về entry có khóa nhỏ nhất >= key (node kế tiếp trên vòng). Nếu null, dùng {{firstEntry()}} để cuốn vòng.',
        'Mỗi vnode: {{ring.put(hash(nodeId + "#" + i), nodeId)}} với i từ 0 đến virtualNodesPerNode-1. Nhớ thêm/xóa {{physical}}.',
        'Hash xác định: {{h = s.hashCode()}} rồi trộn 32-bit ({{h ^= h >>> 16; h *= 0x7feb352d; h ^= h >>> 15; h *= 0x846ca68b; h ^= h >>> 16;}}), cuối cùng {{(h & 0x7fffffff) % ringSize}}. {{& 0x7fffffff}} xóa bit dấu; bước trộn giúp các vnode rải đều thay vì dồn cục.',
      ],
      explain: `TreeMap giữ các vị trí vnode đã sắp xếp, nên {{ceilingEntry}} tìm node kế tiếp trong O(log M) với M là tổng vnode — đúng thao tác "đi xuôi trên vòng". Phép {{& 0x7fffffff}} biến hash âm thành dương (giữ 31 bit thấp) để phép {{% ringSize}} cho chỉ số hợp lệ. Bước trộn 32-bit là bắt buộc: {{String.hashCode()}} của {{nodeA#0}}, {{nodeA#1}}… là các số liên tiếp, nên nếu không trộn thì vnode của mỗi node dồn thành một cung lớn và một node có thể ôm phần lớn key (bài test sẽ bắt được lỗi này). Hệ thống thật dùng Murmur3/xxHash; hàm trộn nhỏ ở đây cùng mục đích, đủ cho mô phỏng.

Lỗi hay gặp:
- Quên cuốn vòng: key có hash lớn hơn mọi vnode → {{ceilingEntry}} null → NullPointerException; phải lấy {{firstEntry()}}.
- Dùng hàm băm ngẫu nhiên hoặc phụ thuộc thời gian: mapping đổi mỗi lần chạy, vi phạm "xác định" và làm hỏng tính chất tra cứu lại.
- Vnode quá ít (1–2): tải lệch rõ. Vnode nhiều (100–200) cho phân bố xấp xỉ đều nhưng tốn bộ nhớ và làm {{add/removeNode}} chậm hơn (vẫn chấp nhận được vì thay đổi topology hiếm).
- Khi xóa node, nếu có va chạm hash vnode hiếm, xóa theo vị trí cần kiểm tra chủ sở hữu để không xóa nhầm vnode của node khác.

Về tỉ lệ di chuyển: thêm node thứ N+1 (từ N lên N+1) thì kỳ vọng 1/(N+1) key chuyển sang node mới; test chấp nhận biên rộng (0,10–0,45) vì phân bố vnode không đều tuyệt đối, nhưng xu hướng phải đúng.`
    },
  ],
  check: [
    {
      q: 'So với {{hash(key) % N}}, lợi ích cốt lõi của consistent hashing khi thêm 1 node vào cụm N node là gì?',
      options: [
        'Tính hash nhanh hơn',
        'Chỉ khoảng 1/N key phải di chuyển thay vì phần lớn',
        'Không bao giờ có cache miss',
        'Không cần hàm băm nữa',
      ],
      answer: 1,
      explain: `Thêm một node chỉ chia nhỏ cung kề trên vòng nên chỉ các key trên cung đó đổi chủ (~1/N). Modulo đổi mẫu số làm phần lớn key đổi chỉ số. Hash vẫn cần và cache miss tạm thời khi key di chuyển vẫn có thể xảy ra.`
    },
    {
      q: 'Virtual node (vnode) giải quyết vấn đề gì trong consistent hashing?',
      options: [
        'Mã hóa dữ liệu trên vòng',
        'Giảm va chạm băm về 0',
        'Cân bằng tải khi ít node vật lý tạo ra các cung rất lệch trên vòng',
        'Thay thế hoàn toàn TreeMap',
      ],
      answer: 2,
      explain: `Mỗi node vật lý nhận nhiều vị trí rải khắp vòng nên mỗi node sở hữu nhiều cung nhỏ, tổng tải xấp xỉ đều. Vnode không loại bỏ va chạm băm, không mã hóa, và vẫn cần cấu trúc tra cứu có thứ tự (như TreeMap) để tìm node kế tiếp.`
    },
    {
      q: 'Trong cài đặt {{HashRing}} dùng {{TreeMap}}, vì sao {{ceilingEntry(h)}} trả về {{null}} thì phải lấy {{firstEntry()}}?',
      options: [
        'Vì TreeMap bị lỗi khi key lớn',
        'Vì vòng băm cuốn: key có hash lớn hơn mọi vnode thì thuộc về vnode nhỏ nhất (quay qua điểm 0)',
        'Vì firstEntry luôn là node nhanh nhất',
        'Vì ceilingEntry không dùng được với số nguyên',
      ],
      answer: 1,
      explain: `Không gian băm là vòng (đầu nối cuối). Hash lớn hơn vị trí vnode cuối cùng nghĩa là đi xuôi sẽ vượt đỉnh vòng và gặp vnode có vị trí nhỏ nhất đầu tiên. Bỏ bước này gây null/lỗi cho một phần key.`
    },
  ],
  related: ['design-032', 'architecture-001'],
  tags: ['consistent-hashing', 'virtual-node', 'sharding', 'distributed-systems', 'cassandra'],
},
{
  id: 'lesson-architecture-010',
  track: 'architecture',
  order: 10,
  title: 'Distributed lock, GC pause và fencing token: vì sao khóa có TTL vẫn ghi đè dữ liệu',
  level: 'senior',
  minutes: 35,
  goals: [
    'Hiểu distributed lock (khóa phân tán) dùng để làm gì và tại sao TTL/hết hạn vẫn để hai client cùng ghi',
    'Giải thích kịch bản GC pause (hoặc stop-the-world) khiến lock hết hạn trong khi client vẫn nghĩ mình giữ lock',
    'Cài fencing token tăng đơn điệu và để storage từ chối token cũ, ngăn ghi đè sai',
  ],
  body: `**Tóm tắt:** Distributed lock (khóa phân tán) cố đảm bảo chỉ một tiến trình sửa một tài nguyên dùng chung. Nhưng khóa thường có TTL (thời gian sống) để tránh kẹt khi client chết; nếu client A bị **tạm dừng** lâu (GC pause, trễ mạng) quá TTL, lock hết hạn và client B được cấp lock. A tỉnh dậy rồi ghi đè dữ liệu của B. **Fencing token** (token rào chắn) là một số tăng đơn điệu cấp kèm mỗi lần giữ lock: hệ thống lưu trữ chỉ chấp nhận ghi có token **lớn hơn** mọi token đã thấy, nên ghi trễ của A (token cũ) bị từ chối.

### Thuật ngữ (giải thích lần đầu)
- **Distributed lock (khóa phân tán):** cơ chế "chỉ một người được làm" nhưng các bên chạy trên **nhiều máy khác nhau** (không chia sẻ bộ nhớ). Ví dụ: chỉ một worker được xử lý đơn hàng #123. (Khác lock trong 1 tiến trình Java như {{synchronized}}.)
- **TTL (time to live, thời gian sống):** lock tự hết hạn sau X giây nếu không gia hạn, để client bị crash không giữ lock mãi mãi (tránh deadlock — kẹt, hai bên chờ nhau mãi).
- **Lease (hợp đồng thuê):** quyền giữ lock có thời hạn, giống TTL.
- **GC pause / stop-the-world:** bộ dọn rác (Garbage Collector) của JVM tạm dừng mọi thread ứng dụng để dọn bộ nhớ. Có thể kéo dài từ mili-giây tới vài giây (hoặc hơn với heap lớn/cấu hình tệ). Trong lúc đó client "đóng băng", không gửi được heartbeat (gói tin "tôi vẫn còn sống" gửi định kỳ) để gia hạn lock.
- **Fencing token:** một con số tăng dần (1, 2, 3, ...) được cấp mỗi lần ai đó nhận lock; dùng như "số thứ tự lượt", bên nhận ghi chỉ chấp nhận lượt mới hơn.

### Cơ chế khóa phân tán thật (tên thật, để hình dung)
- **Redis {{SET resource value NX PX 30000}}**: ghi key chỉ khi chưa tồn tại (NX) với TTL 30s (PX). Mở rộng: *Redlock* (thuật toán của Redis) lấy lock trên nhiều instance. Cần cẩn trọng: gia hạn, clock drift (đồng hồ các máy lệch nhau), và vẫn có tranh cãi về độ an toàn tuyệt đối.
- **ZooKeeper**: tạo *ephemeral sequential node* (node tạm, có số thứ tự tăng). Client giữ lock khi node của nó có số nhỏ nhất; số thứ tự đó tự nhiên là một fencing token tăng. Session hết hạn thì node tạm biến mất.
- **etcd**: cung cấp {{Lease}} (có TTL, cần {{KeepAlive}}) và giao dịch so sánh-sửa (compare-and-swap) để cầm lock an toàn hơn.
- Thư viện Java: **Redisson** (Redis lock, có watchdog — cơ chế tự động gia hạn) hay **Curator** (ZooKeeper recipes).

Bài tập mô phỏng bản chất tối thiểu bằng Java thuần (một tiến trình), đủ để thấy **vì sao TTL một mình chưa đủ**.

### Kịch bản lỗi: GC pause đánh bại TTL
~~~seq
title: GC pause lam lock het han, ghi de sai (khong co fencing)
actors: A | Lock | B | Storage
A -> Lock: acquire(resource)
Lock -> A: cap lock (token 1)
note A..A: A bi GC pause / tre mang dai hon TTL
Lock -> Lock: lock het han (TTL)
B -> Lock: acquire(resource)
Lock -> B: cap lock (token 2)
B -> Storage: write(data B)
Storage -> B: OK (ghi B)
note A..A: A tinh day, van nghi minh giu lock
A -> Storage: write(data A)
Storage -> A: OK nhung GHI DE B  (sai!)
~~~

Điểm nguy hiểm: **lock service không thể phân biệt** "A còn sống nhưng đang pause" với "A đã chết". TTL hết → nhường lock là đúng để hệ thống không kẹt; nhưng A không biết mình đã mất lock. Nếu chỉ tin "tôi đang giữ lock" rồi ghi thẳng, dữ liệu hỏng.

### Fencing token giải quyết thế nào
Lock service cấp một số **tăng đơn điệu** mỗi lần {{acquire}} thành công: A nhận 1, B nhận 2. Client phải gửi kèm token khi ghi vào storage. **Storage** nhớ token lớn nhất đã chấp nhận cho resource đó và **từ chối mọi ghi có token nhỏ hơn** (token đã "lạc hậu"):

~~~text
Storage da chap nhan token 2 (ghi cua B)
A gui write(token=1, data A)  -> 1 < 2  -> TU CHOI  (an toan)
~~~

~~~seq
title: Fencing token ngan ghi de
actors: A | Lock | B | Storage
A -> Lock: acquire
Lock -> A: token=1
B -> Lock: acquire (sau khi A het han)
Lock -> B: token=2
B -> Storage: write(token=2, dataB)
Storage -> B: OK (max=2)
A -> Storage: write(token=1, dataA)  (A tinh day tre)
Storage -> A: TU CHOI vi 1 < 2
~~~

**Ai kiểm tra token?** Chính **storage/tài nguyên** (nơi ghi thực sự) phải kiểm tra — không phải chỉ client tự kiểm tra. Vì client A đang sai nhận thức. Đây là điểm Martin Kleppmann nhấn mạnh khi phân tích Redlock: lock chỉ là "gợi ý", còn tính đúng cần fencing ở tầng lưu trữ.

### Bản mô phỏng (đơn giản hoá)
- {{LockService.acquire(resource)}} luôn cấp token tăng dần ({{++counter}}) và ghi nhận người giữ. {{simulateExpiry(resource)}} mô phỏng TTL hết hạn (xóa người giữ) mà **không** cần ngủ/chờ — deterministic.
- {{Storage.write(resource, token, value)}} từ chối khi {{token < maxSeen}} (token cũ hơn token lớn nhất đã chấp nhận) và trả về {{false}}; ngược lại cập nhật maxSeen, lưu giá trị rồi trả về {{true}}. Quy ước này chấp nhận cả {{token == maxSeen}} (chỉ xảy ra khi có retry cùng một token); nếu muốn chặt hơn thì dùng {{token <= maxSeen}}. Điểm quan trọng: maxSeen là **của từng resource**, nên lock ở resource khác không ảnh hưởng.

~~~java
// Storage la noi ghi thuc su: no tu thuc thi fencing, khong tin client
boolean write(String resource, long token, String value) {
    Long max = maxSeen.get(resource);
    if (max != null && token < max) return false; // token cu (lac hau) -> tu choi
    maxSeen.put(resource, token);                 // nho token lon nhat da chap nhan
    data.put(resource, value);
    return true;
}
~~~

- **Không** mô phỏng: mạng, clock, nhiều instance lock, gia hạn lease, Redlock quorum (đa số node đồng ý). Mục tiêu: thấy rõ "pause → mất lock → ghi trễ" và "token cũ bị chặn".

### Ví dụ đời thực
Một hệ thống ví điện tử chạy job đối soát cuối ngày trên 4 node, dùng lock Redis {{SET lock:reconcile <node> NX PX 5000}} (client gia hạn tự động mỗi 2–3 giây). Một node có heap 8 GB và đang chạy G1; trong lúc dọn rác (GC pause) 6,2 giây, nó không gia hạn được lock. Hết 5 giây, lock hết hạn và node khác nhận việc, chạy xong rồi ghi kết quả vào bảng đối soát. Node cũ tỉnh dậy, vẫn tin mình giữ lock, ghi tiếp kết quả tính trước đó — hai bộ số đối soát khác nhau cùng tồn tại. Điều tra: log GC cho thấy một lần pause 6,2 s do "allocation failure"; vì không có fencing token nên DB không phân biệt được ghi nào mới hơn. Xử lý: thêm cột {{version}} (token tăng đơn điệu) và điều kiện {{UPDATE ... SET ... WHERE version < :token}} (token mới phải lớn hơn version đã lưu); ghi của node cũ không khớp điều kiện nên không cập nhật dòng nào và bị coi là lỗi để bỏ. Sau khi sửa, 30 ngày không còn ghi trùng; các lần pause dài được cảnh báo qua metric.

### Lỗi hay gặp
- **Chỉ dựa TTL mà không fencing:** đủ cho tối ưu hóa (tránh 2 worker làm trùng việc tốn kém) nhưng **không đủ** nếu ghi sai sẽ hỏng dữ liệu tiền/bất biến.
- **Client tự so sánh token:** vô nghĩa nếu client là bên bị pause/sai.
- **Token không tăng đơn điệu toàn cục theo resource:** nếu cấp token ngẫu nhiên hoặc giảm, storage không biết cái nào mới hơn.
- **Gia hạn lock (watchdog) không thay thế fencing:** giảm xác suất hết hạn, nhưng không loại trừ pause dài hơn mọi ngưỡng hoặc phân mảnh mạng.

### Liên hệ phỏng vấn
Trả lời mẫu: "Distributed lock thường được dùng để chỉ một worker xử lý một đơn hàng. Lock hầu như luôn có TTL, vì nếu client chết mà không nhả lock thì cả hệ thống kẹt. Vấn đề là TTL không đồng bộ với client: một lần GC pause dài hơn TTL, hoặc mất mạng tạm thời, khiến lock hết hạn và client khác được cấp. Client cũ tỉnh dậy vẫn nghĩ mình giữ lock và ghi dữ liệu, dẫn đến ghi đè. TTL chỉ giảm rủi ro kẹt, không đảm bảo correctness. Cách xử lý là fencing token: mỗi lần cấp lock, lock service trả về một số tăng đơn điệu; client gửi số này khi ghi; storage nhớ token lớn nhất đã nhận cho từng resource và từ chối token nhỏ hơn. ZooKeeper có sequential node làm token tự nhiên; với Redis thì phải tự thiết kế ở tầng lưu trữ. Vì vậy tôi phân biệt hai loại lock: lock để tiết kiệm (tránh hai worker làm trùng việc, chịu được) thì TTL là đủ; lock bảo vệ correctness (trừ tiền, đổi trạng thái đơn hàng) thì bắt buộc có fencing hoặc điều kiện ghi ở DB."

> Senior tip: Trước khi chọn distributed lock, hỏi: "Nếu hai thằng cùng chạy một lúc, hậu quả là gì?" Nếu chỉ là gửi email trùng hay tính lại cache (idempotent — làm lại vẫn cùng kết quả / chịu được) thì lock + TTL đơn giản là đủ. Nếu là trừ tiền, ghi đè trạng thái đơn hàng, cấp quyền — hãy thiết kế **fencing/điều kiện ghi** ở tầng dữ liệu (so sánh version/token, {{UPDATE ... WHERE version = ?}} / optimistic lock — kiểm tra version khi ghi, hoặc storage tự kiểm tra token). Đừng biến lock phân tán thành "bùa hộ mệnh" cho correctness.
`,
  exercises: [
    {
      title: 'LockService cấp fencing token và Storage từ chối token cũ',
      prompt: `Mô phỏng distributed lock + fencing token (xác định, không ngủ/chờ):

{{class LockService}}
- {{long acquire(String resource)}}: cấp quyền giữ {{resource}} và trả về **fencing token** là số nguyên dương **tăng dần toàn cục** qua mọi lần acquire (lần 1 trả 1, lần 2 trả 2, ...), không phụ thuộc resource.
- {{void simulateExpiry(String resource)}}: mô phỏng lock của {{resource}} hết hạn/nhường chỗ (dùng để dựng kịch bản client bị pause). Không đổi bộ đếm token.
- {{Long currentToken(String resource)}}: token đang giữ {{resource}}, hoặc {{null}} nếu đang trống (tuỳ chọn kiểm tra).

{{class Storage}}
- {{boolean write(String resource, long token, String value)}}: nếu {{token}} **nhỏ hơn** token lớn nhất đã từng chấp nhận cho {{resource}} thì từ chối, trả về {{false}}. Ngược lại chấp nhận: cập nhật max token của resource, lưu {{value}}, trả về {{true}}. (Resource chưa từng ghi thì chấp nhận token hợp lệ đầu tiên.) Quy ước của bài: **từ chối khi {{token < maxSeen}}**, tức chấp nhận {{token >= maxSeen}}. Vì token tăng đơn điệu nên hai lần ghi cùng một token gần như không xảy ra; nếu muốn chặt hơn, có thể từ chối cả {{token == maxSeen}} (dùng {{<=}}).
- {{String read(String resource)}}: giá trị hiện tại, hoặc {{null}}.

Kịch bản cần dựng được (xác định): A acquire → token t1; simulateExpiry; B acquire → token t2 > t1; B write(t2) OK; A write(t1) bị từ chối; giá trị vẫn là của B; A write(t1) lần nữa vẫn bị từ chối.`,
      starter: `import java.util.*;

class LockService {
    private long nextToken = 0;
    private final Map<String, Long> held = new HashMap<>();

    long acquire(String resource) {
        throw new UnsupportedOperationException("TODO");
    }

    void simulateExpiry(String resource) {
        throw new UnsupportedOperationException("TODO");
    }

    Long currentToken(String resource) {
        return held.get(resource);
    }
}

class Storage {
    private final Map<String, Long> maxSeen = new HashMap<>();
    private final Map<String, String> data = new HashMap<>();

    boolean write(String resource, long token, String value) {
        throw new UnsupportedOperationException("TODO");
    }

    String read(String resource) {
        return data.get(resource);
    }
}`,
      tests: `import java.util.*;

public class Main {
    static int p = 0, n = 0;
    static void check(String name, boolean ok) {
        n++; if (ok) { p++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name);
    }

    public static void main(String[] args) {
        LockService lock = new LockService();
        Storage st = new Storage();

        long t1 = lock.acquire("order#1");
        check("token positive", t1 >= 1);
        long t2 = lock.acquire("order#1");
        check("monotonic global", t2 > t1);
        long t3 = lock.acquire("order#2");
        check("across resources monotonic", t3 > t2);

        LockService lock2 = new LockService();
        Storage st2 = new Storage();
        long a = lock2.acquire("res");
        lock2.simulateExpiry("res"); // A bi pause, lock het han
        long b = lock2.acquire("res");
        check("B gets newer token", b > a);
        check("B write ok", st2.write("res", b, "B"));
        check("A stale write rejected", !st2.write("res", a, "A"));
        check("value remains B", "B".equals(st2.read("res")));
        check("A stale again rejected", !st2.write("res", a, "A2"));
        check("still B", "B".equals(st2.read("res")));

        // nhieu vong pause
        long c = 0;
        for (int i = 0; i < 3; i++) {
            lock2.simulateExpiry("res");
            c = lock2.acquire("res");
            check("round write ok " + i, st2.write("res", c, "v" + i));
        }
        check("old a rejected after rounds", !st2.write("res", a, "old"));
        check("old b rejected after rounds", !st2.write("res", b, "oldB"));
        check("latest value", "v2".equals(st2.read("res")));

        // resource doc lap
        Storage st3 = new Storage();
        LockService lock3 = new LockService();
        long x1 = lock3.acquire("X");
        long y1 = lock3.acquire("Y");
        st3.write("X", x1, "x1");
        lock3.simulateExpiry("X");
        long x2 = lock3.acquire("X");
        st3.write("X", x2, "x2");
        check("Y unaffected", st3.write("Y", y1, "y1"));
        check("Y value", "y1".equals(st3.read("Y")));
        check("X stale rejected independent", !st3.write("X", x1, "bad"));

        // first write on fresh resource accepted
        Storage st4 = new Storage();
        check("fresh write ok", st4.write("r", 5L, "five"));
        check("fresh read", "five".equals(st4.read("r")));
        check("older rejected", !st4.write("r", 4L, "four"));

        System.out.println("RESULT " + p + "/" + n);
    }
}`,
      reference: `import java.util.*;

class LockService {
    private long nextToken = 0;
    private final Map<String, Long> held = new HashMap<>();

    long acquire(String resource) {
        // token tang dan toan cuc: moi lan giu lock la mot "luot" moi
        long t = ++nextToken;
        held.put(resource, t);
        return t;
    }

    void simulateExpiry(String resource) {
        // mo phong TTL het han / client bi pause mat lock (xac dinh, khong sleep)
        held.remove(resource);
    }

    Long currentToken(String resource) {
        return held.get(resource);
    }
}

class Storage {
    private final Map<String, Long> maxSeen = new HashMap<>();
    private final Map<String, String> data = new HashMap<>();

    boolean write(String resource, long token, String value) {
        Long max = maxSeen.get(resource);
        // fencing: tu choi token cu (lac hau hon token lon nhat da chap nhan)
        if (max != null && token < max) return false;
        maxSeen.put(resource, token);
        data.put(resource, value);
        return true;
    }

    String read(String resource) {
        return data.get(resource);
    }
}`,
      hints: [
        'LockService chỉ cần một bộ đếm {{long nextToken}} tăng bằng {{++nextToken}} mỗi lần {{acquire}}, trả về giá trị đó (tăng toàn cục qua mọi resource). {{simulateExpiry}} chỉ xóa trạng thái giữ lock.',
        'Storage giữ {{maxSeen}} theo resource. Nếu đã có max và {{token < max}} thì trả {{false}}; ngược lại cập nhật {{maxSeen}} và {{data}} rồi trả {{true}}.',
        'Kịch bản pause: A acquire (t1) → {{simulateExpiry}} → B acquire (t2) → B write(t2) OK → A write(t1) phải bị từ chối nhờ {{t1 < t2}}.',
      ],
      explain: `{{LockService}} mô phỏng việc cấp lease có danh tính tăng dần. Điểm quan trọng là token tăng **đơn điệu**: token sinh ra sau luôn lớn hơn trước, nên "mới hơn" so sánh được bằng số học. {{simulateExpiry}} cho phép dựng tình huống A mất lock mà không cần chờ thời gian thật, nên test deterministic.

{{Storage}} là bên **thực thi fencing**: nó không tin client, nó chỉ tin thứ tự token. Khi B đã ghi với token lớn hơn, mọi token nhỏ hơn bị coi là "cổ" và bị chặn — kể cả A gửi lại nhiều lần. Mỗi resource có max riêng nên lock/resource khác nhau không ảnh hưởng nhau.

Lỗi hay gặp:
- Cấp token theo từng resource riêng lẻ nhưng so sánh sai ngữ cảnh, hoặc quên tăng đơn điệu (dùng random) → storage không phân biệt mới/cũ.
- Kiểm tra fencing ở client thay vì ở storage → client bị pause vẫn tự cho phép mình ghi.
- Dùng {{token <= maxSeen}} từ chối cả trường hợp hợp lệ ngoài ý muốn, hoặc quên cập nhật maxSeen khi chấp nhận. Đề bài quy ước rõ "từ chối token nhỏ hơn token lớn nhất đã chấp nhận" ({{token < max}}) — đủ để chặn A (t1) sau khi B (t2) đã được chấp nhận.

Giới hạn mô phỏng: hệ thống thật cần storage hỗ trợ kiểm tra có điều kiện (ví dụ ghi nếu version khớp), và phải xử lý crash giữa chừng, retry, clock; nhưng nguyên lý fencing token giữ nguyên.`
    },
  ],
  check: [
    {
      q: 'Vì sao distributed lock chỉ có TTL (không có fencing token) vẫn có thể gây ghi đè dữ liệu sai?',
      options: [
        'Vì TTL làm lock nhanh hơn',
        'Vì client giữ lock có thể bị GC pause dài hơn TTL, lock hết hạn cấp cho client khác, rồi client cũ tỉnh dậy vẫn ghi đè',
        'Vì TTL luôn bằng 0',
        'Vì hai client không bao giờ bị pause',
      ],
      answer: 1,
      explain: `Lock service hết TTL và cấp lock mới là hành vi đúng để tránh kẹt, nhưng client bị pause không biết mình đã mất lock. Không có cơ chế nào ở storage để từ chối ghi trễ thì dữ liệu bị ghi đè.`
    },
    {
      q: 'Trong cơ chế fencing token, thành phần nào BẮT BUỘC phải kiểm tra token để đảm bảo an toàn?',
      options: [
        'Chỉ client đang ghi',
        'Chỉ lock service',
        'Hệ thống lưu trữ/tài nguyên nhận lệnh ghi (storage)',
        'Trình cân bằng tải (load balancer)',
      ],
      answer: 2,
      explain: `Client bị pause có thể tin sai rằng mình còn lock, nên tự kiểm tra là không đủ. Storage là nơi ghi thực sự và phải từ chối token cũ (nhỏ hơn max đã thấy). Lock service cấp token nhưng không thay storage chặn ghi trễ.`
    },
    {
      q: 'Fencing token cần tính chất nào để storage phân biệt được ghi mới và ghi cũ?',
      options: [
        'Ngẫu nhiên mỗi lần',
        'Tăng đơn điệu (đơn điệu tăng) theo mỗi lần cấp lock thành công',
        'Luôn bằng TTL của lock',
        'Giống nhau cho mọi client',
      ],
      answer: 1,
      explain: `Token tăng đơn điệu cho phép so sánh: token lớn hơn là lượt mới hơn. Token ngẫu nhiên/giống nhau không so được mới-cũ; gắn với TTL cũng không tạo thứ tự giữa các lần acquire.`
    },
  ],
  related: ['architecture-001', 'design-032'],
  tags: ['distributed-lock', 'fencing-token', 'redis', 'zookeeper', 'concurrency', 'gc-pause'],
},
{
    id: 'lesson-architecture-011',
    track: 'architecture',
    order: 11,
    title: 'CQRS và read model: projector cập nhật từ event, xử lý trùng và sai thứ tự',
    level: 'senior',
    minutes: 35,
    goals: [
      'Hiểu CQRS (tách lệnh ghi và truy vấn đọc), event (sự kiện) và read model (mô hình đọc) là gì và vì sao cần chúng',
      'Giải thích vai trò projector (bộ chiếu) cập nhật read model từ luồng event và các vấn đề thực tế: event trùng, event đến sai thứ tự',
      'Cài projector bằng Java thuần xử lý idempotent (bỏ qua trùng) và sắp xếp theo version để kết quả read model đúng dù event đến lộn xộn',
    ],
    body: `**Tóm tắt:** CQRS (Command Query Responsibility Segregation — tách trách nhiệm lệnh ghi và truy vấn đọc) tách mô hình ghi (write model — mô hình ghi, tối ưu cho nghiệp vụ và kiểm tra luật) khỏi mô hình đọc (read model — mô hình đọc, tối ưu cho truy vấn nhanh). Bên ghi khi xử lý xong phát ra **event** (sự kiện — bản ghi bất biến mô tả "điều gì đã xảy ra", ví dụ "Đơn hàng đã tạo"); một **projector** (bộ chiếu — thành phần lắng nghe event và cập nhật bảng/view phục vụ đọc) nhận event và cập nhật read model. Vì hệ thống phân tán (nhiều máy, nhiều tiến trình) có thể gửi **trùng** (at-least-once delivery — giao ít nhất một lần, nên có thể nhận lại cùng thông điệp) hoặc **sai thứ tự**, projector phải **idempotent** (lũy đẳng — chạy lại cùng event cho cùng kết quả) và áp dụng đúng theo **version** (số thứ tự tăng dần của từng aggregate) để read model không bị sai.

### Thuật ngữ (giải thích lần đầu)
- **CQRS (Command Query Responsibility Segregation):** tách luồng ghi (Command — lệnh thay đổi trạng thái, ví dụ "Tạo đơn") và luồng đọc (Query — truy vấn, ví dụ "Lấy danh sách đơn"). Hai bên có thể dùng cấu trúc dữ liệu/kho lưu trữ khác nhau.
- **Read model (mô hình đọc):** bảng hoặc view được thiết kế riêng cho truy vấn (ví dụ bảng đơn hàng đã gộp sẵn tên khách, tổng tiền) để đọc nhanh, không cần join phức tạp. Nó là bản "chiếu" từ các event, giống như bảng điểm tổng hợp được cập nhật từ sổ điểm chi tiết.
- **Event (sự kiện):** thông điệp bất biến mô tả việc đã xảy ra trong quá khứ, ví dụ {{OrderCreated}}, {{ItemAdded}}. Thường có {{eventId}} (định danh duy nhất), {{aggregateId}} (định danh đối tượng nghiệp vụ, ví dụ mã đơn), {{version}} (thứ tự tăng 1,2,3… trên cùng aggregate), {{payload}} (dữ liệu chi tiết của sự kiện, ví dụ {{user=A}}).
- **Projector (bộ chiếu/projection handler):** mã nhận event và cập nhật read model. Giống người ghi chép: nghe thông báo rồi sửa bảng hiển thị cho mọi người xem.
- **Aggregate (tập hợp gốc):** cụm đối tượng được xem như một đơn vị nhất quán (ví dụ một Đơn hàng và các dòng hàng của nó), có định danh riêng.
- **Idempotent (lũy đẳng):** thao tác thực hiện nhiều lần cho kết quả giống thực hiện một lần. Quan trọng vì mạng có thể gửi trùng.
- **At-least-once delivery (giao ít nhất một lần):** cơ chế nhắn tin đảm bảo không mất nhưng có thể giao lặp; consumer (bên nhận) phải chịu được trùng. (Ngược lại exactly-once — đúng một lần — rất khó trong phân tán.)
- **Eventual consistency (nhất quán cuối):** dữ liệu ở các nơi sẽ trở nên nhất quán sau một khoảng trễ, chứ không nhất quán ngay lập tức như một giao dịch DB đơn.

### Vì sao cần CQRS + read model?
- **Tách tối ưu:** ghi cần kiểm tra luật nghiệp vụ, đảm bảo tính đúng; đọc cần trả lời nhanh, lọc/sắp xếp linh hoạt. Một mô hình chung thường phải đánh đổi.
- **Mở rộng đọc:** đọc thường nhiều hơn ghi (ví dụ xem danh sách đơn gấp 100 lần đặt đơn). Read model có thể nhân bản, cache, dùng kho khác (search index) mà không ảnh hưởng ghi.
- **Lịch sử rõ:** lưu event cho biết "đã xảy ra gì", phục vụ audit (kiểm toán) và dựng lại read model khi cần.
Ví dụ đời thường: sổ cái ngân hàng (ghi từng giao dịch — write/event) tách khỏi màn hình số dư hiển thị cho khách (read model) được cập nhật từ sổ cái.

### Luồng tổng quát
~~~seq
title: CQRS - ghi phat event, projector cap nhat read model
actors: Client | Write | Store | Bus | Projector | ReadDB
Client -> Write: Command: Tao don
Write -> Store: Luu event OrderCreated v1
Store -> Bus: Phat event
Bus -> Projector: OrderCreated v1
Projector -> ReadDB: Cap nhat bang doc
Client -> ReadDB: Query: lay danh sach don
ReadDB -> Client: Tra read model
~~~

### Vấn đề thực tế: trùng và sai thứ tự
Trong hệ thống có hàng đợi/broker (message broker — phần mềm trung gian truyền thông điệp, ví dụ Kafka, RabbitMQ), consumer (bên nhận) có thể gặp:
1. **Event trùng (duplicate):** broker gửi lại vì chưa nhận ack (acknowledgement — xác nhận đã xử lý), hoặc producer (bên gửi) retry (thử lại). Nếu projector cộng tiền hai lần thì read model sai.
2. **Sai thứ tự (out-of-order):** nếu event của cùng một đơn không được đưa vào cùng một partition (phân vùng)/luồng, hoặc do retry, event version 3 có thể đến trước version 2. (Kafka bảo đảm thứ tự *trong một partition*; nhiều hệ thống lấy {{aggregateId}} làm khóa partition để một đơn luôn đi cùng luồng — nhưng projector vẫn nên phòng thủ.)

~~~text
Thu tu phat ra:  v1 (Created) -> v2 (ItemAdded) -> v3 (Paid)
Thu tu nhan:     v1, v3, v2, v2  (v3 den som, v2 bi trung)
Ket qua dung:    ap dung v1, v2, v3 dung mot lan
~~~

### Chiến lược projector (idempotent + theo version)
- **Chống trùng:** nhớ {{eventId}} đã xử lý (bảng/tập đã thấy) HOẶC dựa vào {{version}}: nếu version <= version cuối đã áp dụng cho aggregate thì bỏ qua (đã xử lý). Cách version đơn giản khi version tăng đều 1,2,3.
- **Chống sai thứ tự:** với mỗi aggregate lưu {{lastAppliedVersion}}. Nếu nhận {{version == lastApplied + 1}} thì áp dụng ngay; nếu {{version > lastApplied + 1}} thì **đệm (buffer — vùng nhớ tạm chờ)** vào hàng chờ; nếu {{version <= lastApplied}} thì bỏ qua (trùng/cũ). Sau khi áp dụng, thử rút tiếp các event kế tiếp trong buffer.
- **Tính nhất quán cuối:** read model có thể trễ một chút so với write; UI cần chấp nhận hoặc chờ/đọc lại.

### Ví dụ mô phỏng (Java thuần, không broker thật)
~~~java
// Event: (eventId, aggregateId, version, type, payload)
// Event/Projector duoi day la ban rut gon (xem bai tap); version 1,2,3 tren cung aggregate
Event e1 = new Event("e1", "order-1", 1, "OrderCreated", "user=A");
Event e2 = new Event("e2", "order-1", 2, "ItemAdded", "item=Book");
Event e3 = new Event("e3", "order-1", 3, "Paid", "amount=100");
// Den sai thu tu + trung: e1, e3, e2, e2
Projector p = new Projector();
for (Event e : List.of(e1, e3, e2, e2)) p.project(e);
// Read model cuoi: order-1 da Created, co item Book, da Paid (ap dung 1,2,3 dung 1 lan)
~~~

### Ví dụ đời thực
Một hệ thống thương mại điện tử tách ghi đơn (write DB, kiểm tra tồn kho/giá) và đọc danh sách đơn cho khách (read DB dạng bảng gộp). Lúc cao điểm ~5.000 đơn/phút, broker đôi khi gửi lại event do timeout ack: nếu projector không idempotent, cột tổng tiền bị cộng đôi; nếu event {{Paid}} (v3) đến trước {{ItemAdded}} (v2) vài chục mili-giây, áp dụng ngay sẽ cho trạng thái "đã thanh toán nhưng chưa có sản phẩm". Sau khi thêm kiểm tra version + buffer và bỏ qua version cũ, read model ổn định; độ trễ projector (projection lag — khoảng cách version mới nhất và version đã chiếu) được theo dõi và giữ dưới ~200 ms ở tải bình thường.

### Lỗi hay gặp
- **Không idempotent:** nhận trùng làm tăng số lượng/tiền hai lần. Luôn kiểm tra eventId/version đã thấy.
- **Áp dụng ngay khi sai thứ tự:** nhận v3 trước v2 mà gán trạng thái Paid khi chưa có item → read model sai hoặc lỗi.
- **Không buffer mà bỏ event tương lai:** nếu bỏ v3 (vì chưa tới v2) và không lưu lại, khi v2 đến sẽ thiếu v3 mãi. Nên đệm.
- **Dùng thời gian (timestamp) để sắp xếp:** đồng hồ các máy lệch (clock skew) nên dễ sai; version theo aggregate đáng tin hơn.
- **Nhầm CQRS = bắt buộc event sourcing:** CQRS chỉ là tách đọc/ghi; có thể dùng DB thường và vẫn đồng bộ read model, không nhất thiết lưu toàn bộ event làm nguồn sự thật (event sourcing — lưu toàn bộ event làm nguồn sự thật thay vì chỉ lưu trạng thái hiện tại).

### Liên hệ phỏng vấn
Trả lời mẫu: "CQRS tách mô hình ghi và mô hình đọc. Bên ghi giữ luật nghiệp vụ và chỉ phát ra event khi có thay đổi; một projector đọc event và cập nhật read model — thường là bảng đã gộp sẵn để truy vấn nhanh. Vì broker thường là at-least-once, projector có thể nhận trùng event; và nếu event của cùng một đơn không nằm cùng một partition thì chúng có thể đến sai thứ tự. Nếu cộng tiền hai lần hoặc đánh dấu đã thanh toán khi chưa thêm sản phẩm thì read model sai. Tôi xử lý bằng hai lớp: idempotent theo version — mỗi aggregate có lastAppliedVersion, event có version nhỏ hơn hoặc bằng last thì bỏ qua; và đệm event đến sớm — nếu version lớn hơn last cộng một thì lưu vào buffer, khi nhận đủ version kế tiếp thì áp dụng và xả buffer theo chuỗi. Kết quả là read model đúng dù event lộn xộn, đổi lại đọc có thể trễ một chút (eventual consistency), nên tôi theo dõi projection lag và cảnh báo khi lag tăng. Tôi cũng phân biệt CQRS với event sourcing: CQRS chỉ tách đọc/ghi, không bắt buộc lưu event làm nguồn sự thật."

> Senior tip: Thiết kế projector như một hàm thuần trên (state, event) → state mới và luôn nghĩ "event này đến lại lần nữa thì sao?". Log/metric độ trễ giữa version mới nhất đã ghi và version projector đã áp dụng; nếu lag tăng là read model đang "tụt hậu" và người dùng sẽ thấy dữ liệu cũ.
`,
    exercises: [
      {
        title: 'Projector: cập nhật read model, bỏ qua trùng và áp dụng đúng thứ tự version',
        prompt: `Hiện thực {{Event}}, {{OrderView}} và {{Projector}}.
- {{Event}} có: {{eventId}}, {{aggregateId}} (mã đơn), {{version}} (bắt đầu từ 1, tăng liên tục 1,2,3 trên mỗi đơn), {{type}}, {{payload}}.
- {{OrderView}} (read model một đơn): {{orderId}}, {{user}} (từ OrderCreated), {{items}} (danh sách chuỗi, từ ItemAdded), {{paidAmount}} (số nguyên, từ Paid), {{status}}.
- {{Projector.project(Event e)}} nhận event (có thể trùng, có thể sai thứ tự) và cập nhật read model nội bộ. Yêu cầu:
  1. Bỏ qua event trùng/cũ: nếu {{version <= lastAppliedVersion}} của aggregate đó thì không làm gì.
  2. Nếu {{version == lastAppliedVersion + 1}} thì áp dụng ngay; nếu {{version > lastAppliedVersion + 1}} thì lưu đệm, và sau khi áp dụng phải thử áp dụng tiếp các event kế tiếp trong đệm.
  3. {{getView(orderId)}} trả về {{OrderView}} hiện tại (hoặc {{null}} nếu chưa có).
- Áp dụng: {{OrderCreated}} (payload {{user=<ten>}}) tạo view, status {{CREATED}}; {{ItemAdded}} (payload {{item=<ten>}}) thêm vào items; {{Paid}} (payload {{amount=<n>}}) đặt {{paidAmount}} và status {{PAID}}.`,
        starter: `import java.util.*;

class Event {
    final String eventId, aggregateId, type, payload;
    final int version;
    Event(String eventId, String aggregateId, int version, String type, String payload) {
        this.eventId = eventId; this.aggregateId = aggregateId; this.version = version; this.type = type; this.payload = payload;
    }
}

class OrderView {
    String orderId;
    String user = "";
    List<String> items = new ArrayList<>();
    int paidAmount = 0;
    String status = "";
}

class Projector {
    // TODO: luu read model, lastAppliedVersion moi aggregate, va buffer event tuong lai

    public void project(Event e) {
        throw new UnsupportedOperationException("TODO");
    }

    public OrderView getView(String orderId) {
        throw new UnsupportedOperationException("TODO");
    }
}
`,
        tests: `import java.util.*;

public class Main {
    static int passed = 0, total = 0;
    static void expect(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }

    public static void main(String[] args) {
        Event e1 = new Event("e1","o1",1,"OrderCreated","user=A");
        Event e2 = new Event("e2","o1",2,"ItemAdded","item=Book");
        Event e3 = new Event("e3","o1",3,"ItemAdded","item=Pen");
        Event e4 = new Event("e4","o1",4,"Paid","amount=150");

        // 1. Thu tu dung
        Projector p1 = new Projector();
        for (Event e : new Event[]{e1,e2,e3,e4}) p1.project(e);
        OrderView v1 = p1.getView("o1");
        expect("in-order user", v1 != null && "A".equals(v1.user), "user=" + (v1==null?"null":v1.user));
        expect("in-order items", v1 != null && v1.items.size()==2 && v1.items.contains("Book") && v1.items.contains("Pen"), "items=" + (v1==null?"null":String.valueOf(v1.items)));
        expect("in-order paid", v1 != null && v1.paidAmount==150 && "PAID".equals(v1.status), "paid=" + (v1==null?"null":v1.paidAmount+","+v1.status));

        // 2. Sai thu tu + trung
        Projector p2 = new Projector();
        for (Event e : new Event[]{e1,e4,e2,e2,e3}) p2.project(e);
        OrderView v2 = p2.getView("o1");
        expect("out-of-order items count", v2 != null && v2.items.size()==2, "items=" + (v2==null?"null":String.valueOf(v2.items)));
        expect("out-of-order final state", v2 != null && "A".equals(v2.user) && v2.items.contains("Book") && v2.items.contains("Pen") && v2.paidAmount==150 && "PAID".equals(v2.status), "state sai");

        // 3. Trung lap nhieu lan khong tang tien/so luong
        Projector p3 = new Projector();
        for (Event e : new Event[]{e1,e2,e2,e3,e3,e4,e4}) p3.project(e);
        OrderView v3 = p3.getView("o1");
        expect("duplicate safe items", v3 != null && v3.items.size()==2, "items=" + (v3==null?"null":String.valueOf(v3.items)));
        expect("duplicate safe paid", v3 != null && v3.paidAmount==150, "paid=" + (v3==null?"null":v3.paidAmount));

        // 4. Nhieu aggregate doc lap, den xen ke
        Event a1 = new Event("a1","oA",1,"OrderCreated","user=X");
        Event a2 = new Event("a2","oA",2,"Paid","amount=50");
        Event b1 = new Event("b1","oB",1,"OrderCreated","user=Y");
        Event b2 = new Event("b2","oB",2,"ItemAdded","item=Hat");
        Projector p4 = new Projector();
        for (Event e : new Event[]{b2,b1,a2,a1}) p4.project(e);
        OrderView va = p4.getView("oA");
        OrderView vb = p4.getView("oB");
        expect("multi aggregate A", va != null && "X".equals(va.user) && va.paidAmount==50 && "PAID".equals(va.status), "A sai");
        expect("multi aggregate B", vb != null && "Y".equals(vb.user) && vb.items.size()==1 && "Hat".equals(vb.items.get(0)) && "CREATED".equals(vb.status), "B sai");
        expect("unknown aggregate null", p4.getView("nope")==null, "phai tra null");

        System.out.println("RESULT " + passed + "/" + total);
    }
}
`,
        reference: `import java.util.*;

class Event {
    final String eventId, aggregateId, type, payload;
    final int version;
    Event(String eventId, String aggregateId, int version, String type, String payload) {
        this.eventId = eventId; this.aggregateId = aggregateId; this.version = version; this.type = type; this.payload = payload;
    }
}

class OrderView {
    String orderId;
    String user = "";
    List<String> items = new ArrayList<>();
    int paidAmount = 0;
    String status = "";
}

class Projector {
    private final Map<String, OrderView> views = new HashMap<>();
    private final Map<String, Integer> lastApplied = new HashMap<>();
    private final Map<String, Map<Integer, Event>> buffer = new HashMap<>();

    public void project(Event e) {
        int last = lastApplied.getOrDefault(e.aggregateId, 0);
        if (e.version <= last) {
            return; // trung hoac cu: bo qua (idempotent)
        }
        if (e.version == last + 1) {
            apply(e);
            Map<Integer, Event> buf = buffer.get(e.aggregateId);
            if (buf != null) {
                int next = lastApplied.get(e.aggregateId) + 1;
                while (buf.containsKey(next)) {
                    Event ne = buf.remove(next);
                    apply(ne);
                    next = lastApplied.get(e.aggregateId) + 1;
                }
                if (buf.isEmpty()) buffer.remove(e.aggregateId);
            }
        } else {
            buffer.computeIfAbsent(e.aggregateId, k -> new HashMap<>()).put(e.version, e);
        }
    }

    private void apply(Event e) {
        OrderView v = views.get(e.aggregateId);
        if ("OrderCreated".equals(e.type)) {
            v = new OrderView();
            v.orderId = e.aggregateId;
            v.user = parse(e.payload, "user");
            v.status = "CREATED";
            views.put(e.aggregateId, v);
        } else if ("ItemAdded".equals(e.type)) {
            if (v != null) v.items.add(parse(e.payload, "item"));
        } else if ("Paid".equals(e.type)) {
            if (v != null) {
                v.paidAmount = Integer.parseInt(parse(e.payload, "amount"));
                v.status = "PAID";
            }
        }
        lastApplied.put(e.aggregateId, e.version);
    }

    private String parse(String payload, String key) {
        String prefix = key + "=";
        if (payload != null && payload.startsWith(prefix)) return payload.substring(prefix.length());
        return payload;
    }

    public OrderView getView(String orderId) {
        return views.get(orderId);
    }
}
`,
        hints: [
          'Lưu {{lastAppliedVersion}} theo {{aggregateId}} (mặc định 0). Nếu {{e.version <= last}} thì return; nếu {{e.version == last + 1}} thì {{apply(e)}} rồi vòng while rút {{last+1, last+2, ...}} từ buffer; nếu lớn hơn thì {{buffer.get(aggregateId).put(version, e)}}.',
          '{{apply}} cập nhật/khởi tạo {{OrderView}} theo {{type}} và đặt {{lastApplied}} = version. Tách {{parse}} lấy giá trị sau {{key=}} trong payload.',
          'Buffer nên là {{Map<String, Map<Integer, Event>>}} (theo aggregate rồi theo version) để kiểm tra tồn tại version kế tiếp nhanh.',
        ],
        explain: `Projector giữ ba cấu trúc: {{views}} (read model), {{lastApplied}} (version cuối đã áp dụng mỗi aggregate) và {{buffer}} (event đến sớm chờ đủ khoảng trống). Quy tắc {{version <= last}} làm thao tác idempotent: event trùng hoặc phát lại đều bị bỏ qua, nên thêm item/cộng tiền không bị lặp. Khi {{version == last + 1}} ta áp dụng rồi "xả" buffer theo chuỗi liên tiếp, nhờ đó event đến sai thứ tự (v3 đến trước v2) vẫn cho kết quả đúng khi v2 tới.

Lỗi hay gặp: chỉ kiểm tra trùng bằng {{eventId}} nhưng quên xử lý thứ tự (áp dụng v3 khi chưa có v2) sẽ tạo trạng thái sai; hoặc quên vòng while sau khi apply nên event trong buffer nằm lại mãi. Tách theo {{aggregateId}} là bắt buộc vì version chỉ có nghĩa trong từng aggregate. Trong thực tế, projector còn cần lưu {{lastApplied}} bền vững (DB) để sau khi restart không áp dụng lại, và phát hiện khoảng trống quá lâu (projection lag) để cảnh báo.`,
      },
    ],
    check: [
      {
        q: 'Vì sao projector phải idempotent (xử lý được event trùng) trong hệ thống dùng at-least-once delivery?',
        options: [
          'Vì event luôn đến đúng một lần',
          'Vì broker có thể gửi lại cùng event, nếu không idempotent read model sẽ bị cập nhật lặp (sai số liệu)',
          'Vì idempotent giúp tăng tốc ghi',
          'Vì idempotent thay thế hoàn toàn database',
        ],
        answer: 1,
        explain: 'At-least-once đảm bảo không mất nhưng có thể giao lặp; projector chạy lại cùng event phải cho cùng kết quả, nên cần bỏ qua trùng (theo eventId/version).',
      },
      {
        q: 'Event version 3 của cùng một aggregate đến trước version 2. Cách xử lý an toàn trong projector là gì?',
        options: [
          'Áp dụng version 3 ngay để read model mới nhất',
          'Bỏ hẳn version 3 và không lưu lại',
          'Đệm version 3, chờ áp dụng version 2 rồi mới áp dụng version 3 theo thứ tự',
          'Sắp xếp theo timestamp của máy gửi',
        ],
        answer: 2,
        explain: 'Áp dụng sai thứ tự có thể tạo trạng thái sai; bỏ hẳn có thể mất event. Đệm và áp dụng khi đủ chuỗi lastApplied+1 đảm bảo đúng thứ tự; timestamp dễ lệch đồng hồ.',
      },
      {
        q: 'CQRS tách mô hình ghi và mô hình đọc chủ yếu để đạt điều gì?',
        options: [
          'Bắt buộc phải dùng event sourcing',
          'Tối ưu riêng cho ghi (nghiệp vụ/nhất quán) và cho đọc (truy vấn nhanh), chấp nhận read model có thể cập nhật trễ (eventual consistency)',
          'Loại bỏ hoàn toàn database',
          'Đảm bảo đọc luôn thấy dữ liệu ngay lập tức như lúc ghi',
        ],
        answer: 1,
        explain: 'CQRS là tách trách nhiệm đọc/ghi để tối ưu từng bên; read model thường cập nhật bất đồng bộ nên có eventual consistency. Không bắt buộc event sourcing hay bỏ DB, và không đảm bảo đọc thấy ngay.',
      },
    ],
    related: ['architecture-001', 'architecture-005', 'microservices-006'],
    tags: ['cqrs', 'event-driven', 'read-model', 'projector', 'idempotent', 'eventual-consistency'],
  },
  {
    id: 'lesson-architecture-012',
    track: 'architecture',
    order: 12,
    title: 'Saga orchestration cho đặt hàng: điều phối bước và bù trừ khi lỗi',
    level: 'senior',
    minutes: 35,
    goals: [
      'Hiểu saga là gì, vì sao giao dịch phân tán (2PC) khó dùng và khi nào cần bù trừ (compensation)',
      'Phân biệt orchestration (có điều phối viên trung tâm) với choreography (mỗi dịch vụ tự phản ứng event)',
      'Cài orchestrator bằng Java thuần gọi các bước giả, khi một bước thất bại chạy compensation theo thứ tự ngược của các bước đã thành công',
    ],
    body: `**Tóm tắt:** Trong microservices (kiến trúc nhiều dịch vụ nhỏ, mỗi dịch vụ có dữ liệu riêng), một nghiệp vụ như "đặt hàng" chạm nhiều dịch vụ (kho, thanh toán, vận chuyển). Không thể dùng một giao dịch DB (transaction — nhóm thao tác "hoặc thành công hết, hoặc thất bại hết") trải nhiều DB như monolith (ứng dụng một khối). **Saga** là chuỗi bước cục bộ: mỗi bước có một hành động **bù trừ (compensation — hành động hoàn tác có ý nghĩa nghiệp vụ)** để đảo ngược khi bước sau thất bại. **Orchestration** (điều phối — như nhạc trưởng chỉ huy) dùng một **orchestrator** (thành phần trung tâm) ra lệnh từng bước và quyết định chạy bù trừ ngược khi lỗi.

### Thuật ngữ (giải thích lần đầu)
- **Giao dịch phân tán (distributed transaction):** giao dịch kéo dài qua nhiều hệ thống. Giao thức **2PC** (two-phase commit — cam kết hai pha: chuẩn bị rồi cam kết) cố đảm bảo tất cả cùng commit, nhưng khóa tài nguyên lâu, giảm sẵn sàng, và khó với dịch vụ bên ngoài.
- **Saga:** chuỗi giao dịch cục bộ T1, T2, ..., Tn. Nếu Ti thất bại, chạy bù trừ Ci-1, ..., C1 để đưa hệ thống về trạng thái chấp nhận được. Bù trừ không phải "rollback thời gian" mà là hành động nghiệp vụ ngược (ví dụ hoàn tiền, trả hàng về kho).
- **Orchestrator (điều phối viên):** thành phần trung tâm biết toàn bộ quy trình, gọi từng bước theo thứ tự và xử lý lỗi/bù trừ. Giống nhạc trưởng chỉ huy dàn nhạc.
- **Choreography (biên đạo):** cách phối hợp không có trung tâm, mỗi dịch vụ tự lắng nghe event và phản ứng (giống các vũ công tự biết bước theo nhạc).
- **Compensation (bù trừ):** hành động đảo ngược tác dụng nghiệp vụ của một bước đã thành công ({{RefundPayment}} bù {{ChargePayment}}).
- **Idempotent (lũy đẳng):** bước/bù trừ chạy lại nhiều lần vẫn an toàn (cần vì retry khi mạng lỗi).

### Vì sao cần saga?
Ví dụ đặt hàng: (1) Giữ hàng (Inventory — kho), (2) Trừ tiền (Payment — thanh toán), (3) Tạo vận đơn (Shipping — vận chuyển). Nếu bước 3 lỗi sau khi đã trừ tiền, ta phải hoàn tiền và nhả hàng giữ. Mỗi bước là giao dịch cục bộ trong dịch vụ riêng; saga đảm bảo **nhất quán cuối** (eventual consistency) bằng bù trừ thay vì một transaction khổng lồ.

### Orchestration so với Choreography
| Tiêu chí | Orchestration | Choreography (biên đạo) |
|---|---|---|
| Ai điều khiển | Orchestrator trung tâm ra lệnh | Mỗi dịch vụ tự lắng nghe event và phản ứng |
| Dễ hiểu luồng | Cao, luồng nằm ở một chỗ | Khó theo dõi khi nhiều bước |
| Ghép nối | Orchestrator biết các bước | Dịch vụ lỏng ghép qua event |
| Phù hợp | Quy trình dài, nhiều nhánh, cần quan sát | Ít bước, đơn giản |

~~~seq
title: Saga orchestration dat hang (co bu tru)
actors: Orchestrator | Inventory | Payment | Shipping
Orchestrator -> Inventory: ReserveStock
Inventory -> Orchestrator: OK
Orchestrator -> Payment: Charge
Payment -> Orchestrator: OK
Orchestrator -> Shipping: CreateShipment
Shipping -> Orchestrator: FAIL
Orchestrator -> Payment: Refund (bu tru)
Payment -> Orchestrator: OK
Orchestrator -> Inventory: ReleaseStock (bu tru nguoc)
Inventory -> Orchestrator: OK
~~~

### Quy tắc bù trừ quan trọng
- **Chỉ bù các bước đã thành công**, và bù theo **thứ tự ngược** với thứ tự đã thực hiện (bước hoàn tất sau cùng được hoàn tác trước). Ví dụ đã làm 1,2 thành công, bước 3 lỗi → bù 2 rồi bù 1.
- **Bù trừ phải được thiết kế:** không phải bước nào cũng đảo ngược được tức thì (gửi email khó "thu hồi" — có thể gửi email xin lỗi; trừ tiền thì hoàn tiền). Cần trạng thái trung gian (PENDING — chờ) khi phù hợp.
- **Lỗi khi đang bù trừ:** bù trừ cũng có thể thất bại tạm thời (mạng). Thực tế cần retry (thử lại), lưu trạng thái saga, và có đường xử lý thủ công; trong bài mô phỏng ta giả định bù trừ thực thi được để tập trung vào thứ tự.
- **Idempotent:** orchestrator có thể retry bước/bù trừ sau sự cố, nên mỗi thao tác phải an toàn khi chạy lại.

### Ví dụ mô phỏng (Java thuần, bước giả)
~~~java
interface Step {
    String name();
    boolean execute();     // tra ve true neu thanh cong
    void compensate();     // bu tru (chi goi khi execute da thanh cong)
}

class Orchestrator {
    Result run(List<Step> steps) { /* goi lan luot, neu fail thi bu tru nguoc */ }
}
// Ket qua: danh sach buoc da chay, co thanh cong hay khong, danh sach bu tru da thuc hien
~~~
Các bước giả (fake/in-memory — chạy trong bộ nhớ, không gọi dịch vụ thật) cho phép kịch bản xác định: bước N trả về false để mô phỏng lỗi, và ghi lại log hành động để kiểm tra thứ tự.

### Ví dụ đời thực
Một nền tảng đặt đồ ăn: 1) giữ suất nhà hàng (2s), 2) trừ ví người dùng (300ms), 3) tạo chuyến giao hàng. Nếu bước 3 lỗi (hết tài xế) sau khi đã trừ ví, orchestrator phải hoàn ví rồi nhả suất. Ở quy mô ~20.000 đơn/giờ, đôi khi bù trừ bước hoàn ví timeout do mạng: orchestrator lưu trạng thái saga và retry bù trừ theo idempotency key (khóa chống lặp) để không hoàn tiền hai lần. Sau khi áp dụng saga, tỷ lệ đơn kẹt trạng thái "đã trừ tiền nhưng không có vận đơn" giảm từ ~0,4% xuống gần 0, các ca còn lại được hàng đợi retry xử lý trong < 1 phút.

### Lỗi hay gặp
- **Bù trừ sai thứ tự:** bù 1 rồi mới bù 2 trong khi 2 phụ thuộc 1 có thể để lại trạng thái treo; luôn bù ngược.
- **Bù cả bước chưa thành công:** bước 3 fail thì chỉ 1,2 đã commit cục bộ cần bù, bước 3 chưa thành công nên không bù.
- **Quên lưu tiến trình saga:** orchestrator crash giữa chừng sẽ không biết đã làm tới đâu; thực tế cần lưu state (state machine — máy trạng thái) bền vững.
- **Nghĩ bù trừ = rollback ACID:** dữ liệu đã thấy bởi bên khác (ví dụ khách nhận thông báo trừ tiền tạm thời) — cần thiết kế nghiệp vụ chấp nhận.

### Liên hệ phỏng vấn
Trả lời mẫu: "Trong microservices, một nghiệp vụ như đặt hàng chạm nhiều dịch vụ, mỗi dịch vụ có DB riêng, nên không thể dùng một transaction xuyên suốt. Saga chia nghiệp vụ thành chuỗi bước cục bộ; mỗi bước có một hành động bù trừ để hoàn tác về mặt nghiệp vụ nếu bước sau lỗi. Tôi thường dùng orchestration: một orchestrator trung tâm gọi từng bước, giữ danh sách bước đã thành công, và khi một bước thất bại thì bù trừ theo thứ tự ngược, bỏ qua bước vừa thất bại. So với choreography, orchestration dễ quan sát luồng và dễ thêm nhánh, đổi lại orchestrator là điểm cần quản trị. Bù trừ không phải rollback DB: hoàn tiền hay nhả kho là hành động nghiệp vụ, phải idempotent và có thể thất bại tạm thời, nên cần retry và lưu trạng thái saga để tiếp tục sau crash. Tôi cũng thiết kế để bước khó hoàn tác nằm sau cùng, và gắn correlation id để lần vết đơn hàng đang kẹt ở bước nào." Khi được hỏi tên công cụ, có thể nêu **Temporal**, **Camunda/Zeebe**, **AWS Step Functions** — đây là các workflow engine (phần mềm chạy và theo dõi luồng nghiệp vụ) thường dùng để triển khai saga orchestration.

> Senior tip: Khi thiết kế saga, viết ra bảng cho từng bước: hành động, bù trừ tương ứng, và trường hợp "không bù được" (pivot — bước không thể hoàn tác; sau bước này saga không quay lại trạng thái trước được nữa). Một saga tốt thu hẹp cửa sổ rủi ro bằng cách đặt bước khó hoàn tác về cuối (hoặc dùng trạng thái chờ) và luôn có cơ chế theo dõi/truy vết (correlation id — một mã duy nhất gắn theo đơn hàng để lần vết nó qua mọi dịch vụ) để biết đơn hàng đang kẹt ở bước nào.
`,
    exercises: [
      {
        title: 'Orchestrator: chạy bước tuần tự và bù trừ ngược khi lỗi',
        prompt: `Hiện thực {{Step}} (interface), {{FakeStep}} và {{Orchestrator}}.
- {{Step}} có {{String name()}}, {{boolean execute()}} (true = thành công), {{void compensate()}}.
- {{FakeStep}} nhận {{name}}, cờ {{succeed}} (execute trả về cờ này), và một {{List<String> log}} dùng chung để ghi nhận: khi execute ghi {{"exec:<name>"}}; khi compensate ghi {{"comp:<name>"}} (ghi kể cả khi succeed là true, miễn là compensate được gọi).
- {{Orchestrator.run(List<Step> steps)}} thực thi tuần tự từng bước. Nếu một bước trả về {{false}}, dừng ngay, **không** gọi compensate của bước thất bại, và gọi compensate theo **thứ tự ngược** của các bước đã thành công trước đó. Trả về {{Result}} với: {{boolean success}}, {{List<String> executed}} (tên các bước đã execute, theo thứ tự gọi), {{List<String> compensated}} (tên các bước đã compensate, theo thứ tự bù trừ). Nếu tất cả thành công thì {{compensated}} rỗng.`,
        starter: `import java.util.*;

interface Step {
    String name();
    boolean execute();
    void compensate();
}

class FakeStep implements Step {
    private final String name;
    private final boolean succeed;
    private final List<String> log;

    FakeStep(String name, boolean succeed, List<String> log) {
        this.name = name; this.succeed = succeed; this.log = log;
    }

    public String name() { return name; }

    public boolean execute() {
        throw new UnsupportedOperationException("TODO");
    }

    public void compensate() {
        throw new UnsupportedOperationException("TODO");
    }
}

class Result {
    final boolean success;
    final List<String> executed;
    final List<String> compensated;
    Result(boolean success, List<String> executed, List<String> compensated) {
        this.success = success; this.executed = executed; this.compensated = compensated;
    }
}

class Orchestrator {
    public Result run(List<Step> steps) {
        throw new UnsupportedOperationException("TODO");
    }
}
`,
        tests: `import java.util.*;

public class Main {
    static int passed = 0, total = 0;
    static void expect(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }

    public static void main(String[] args) {
        // 1. Tat ca thanh cong
        List<String> log1 = new ArrayList<>();
        Orchestrator o = new Orchestrator();
        Result r1 = o.run(Arrays.asList(
            new FakeStep("ReserveStock", true, log1),
            new FakeStep("Charge", true, log1),
            new FakeStep("Ship", true, log1)
        ));
        expect("all success flag", r1.success, "success=" + r1.success);
        expect("all executed", r1.executed.equals(Arrays.asList("ReserveStock","Charge","Ship")), "executed=" + r1.executed);
        expect("no compensate", r1.compensated.isEmpty(), "compensated=" + r1.compensated);
        expect("log exec order", log1.equals(Arrays.asList("exec:ReserveStock","exec:Charge","exec:Ship")), "log=" + log1);

        // 2. Buoc cuoi fail -> bu tru nguoc 2 buoc truoc
        List<String> log2 = new ArrayList<>();
        Result r2 = o.run(Arrays.asList(
            new FakeStep("ReserveStock", true, log2),
            new FakeStep("Charge", true, log2),
            new FakeStep("Ship", false, log2)
        ));
        expect("fail flag", !r2.success, "success=" + r2.success);
        expect("executed includes failed", r2.executed.equals(Arrays.asList("ReserveStock","Charge","Ship")), "executed=" + r2.executed);
        expect("compensated reverse", r2.compensated.equals(Arrays.asList("Charge","ReserveStock")), "compensated=" + r2.compensated);
        expect("log full", log2.equals(Arrays.asList("exec:ReserveStock","exec:Charge","exec:Ship","comp:Charge","comp:ReserveStock")), "log=" + log2);

        // 3. Buoc dau fail -> khong bu tru gi
        List<String> log3 = new ArrayList<>();
        Result r3 = o.run(Arrays.asList(
            new FakeStep("ReserveStock", false, log3),
            new FakeStep("Charge", true, log3),
            new FakeStep("Ship", true, log3)
        ));
        expect("first fail flag", !r3.success, "success=" + r3.success);
        expect("stop at first", r3.executed.equals(Arrays.asList("ReserveStock")), "executed=" + r3.executed);
        expect("none compensated", r3.compensated.isEmpty(), "compensated=" + r3.compensated);
        expect("only first exec", log3.equals(Arrays.asList("exec:ReserveStock")), "log=" + log3);

        // 4. Buoc giua fail -> bu tru buoc truoc do
        List<String> log4 = new ArrayList<>();
        Result r4 = o.run(Arrays.asList(
            new FakeStep("A", true, log4),
            new FakeStep("B", false, log4),
            new FakeStep("C", true, log4)
        ));
        expect("middle fail", !r4.success && r4.executed.equals(Arrays.asList("A","B")) && r4.compensated.equals(Arrays.asList("A")), "exec=" + r4.executed + " comp=" + r4.compensated);

        System.out.println("RESULT " + passed + "/" + total);
    }
}
`,
        reference: `import java.util.*;

interface Step {
    String name();
    boolean execute();
    void compensate();
}

class FakeStep implements Step {
    private final String name;
    private final boolean succeed;
    private final List<String> log;

    FakeStep(String name, boolean succeed, List<String> log) {
        this.name = name; this.succeed = succeed; this.log = log;
    }

    public String name() { return name; }

    public boolean execute() {
        log.add("exec:" + name);
        return succeed;
    }

    public void compensate() {
        log.add("comp:" + name);
    }
}

class Result {
    final boolean success;
    final List<String> executed;
    final List<String> compensated;
    Result(boolean success, List<String> executed, List<String> compensated) {
        this.success = success; this.executed = executed; this.compensated = compensated;
    }
}

class Orchestrator {
    public Result run(List<Step> steps) {
        List<String> executed = new ArrayList<>();
        List<String> compensated = new ArrayList<>();
        List<Step> done = new ArrayList<>();
        for (Step s : steps) {
            boolean ok = s.execute();
            executed.add(s.name());
            if (ok) {
                done.add(s);
            } else {
                // bu tru nguoc cac buoc da thanh cong, khong bu buoc fail
                for (int i = done.size() - 1; i >= 0; i--) {
                    Step prev = done.get(i);
                    prev.compensate();
                    compensated.add(prev.name());
                }
                return new Result(false, executed, compensated);
            }
        }
        return new Result(true, executed, compensated);
    }
}
`,
        hints: [
          'Giữ một danh sách {{done}} các bước đã execute thành công. Duyệt steps theo thứ tự: gọi {{execute()}}, thêm tên vào {{executed}}; nếu ok thì thêm vào {{done}}, nếu không thì bù trừ.',
          'Khi gặp thất bại: duyệt {{done}} từ cuối về đầu, gọi {{compensate()}} và ghi tên vào {{compensated}}, rồi trả {{Result(false, ...)}}. Không gọi compensate của bước vừa thất bại.',
          '{{FakeStep.execute}} phải ghi {{exec:<name>}} vào log rồi mới trả về cờ {{succeed}}; {{compensate}} ghi {{comp:<name>}}.',
        ],
        explain: `Orchestrator giữ {{done}} là "ngăn xếp logic" của các bước đã hoàn tất thành công. Khi bước hiện tại thất bại, chỉ các bước trong {{done}} cần bù trừ (bước thất bại chưa tạo ra tác dụng thành công cần đảo). Duyệt ngược {{done}} đảm bảo thứ tự bù trừ ngược với thứ tự thực thi: nếu đã Reserve rồi Charge thì phải Refund (bù Charge) trước rồi mới Release (bù Reserve).

Lỗi hay gặp: gọi {{compensate()}} cho bước thất bại (sai vì bước đó chưa thành công), bù trừ xuôi thay vì ngược, hoặc vẫn tiếp tục chạy các bước sau khi đã fail. {{FakeStep}} dùng log dùng chung giúp kiểm tra chính xác thứ tự exec/comp. Trong thực tế mỗi bước là gọi mạng tới dịch vụ khác (có timeout, retry) và orchestrator phải lưu trạng thái bền vững để tiếp tục sau crash, nhưng thuật toán "thành công thì xếp vào done, thất bại thì bù ngược done" vẫn là cốt lõi.`,
      },
    ],
    check: [
      {
        q: 'Trong saga, khi bước thứ 3 thất bại sau khi bước 1 và 2 đã thành công, cần làm gì?',
        options: [
          'Chạy bù trừ cho cả 3 bước theo thứ tự 1,2,3',
          'Chỉ bù trừ các bước đã thành công (1,2) theo thứ tự ngược (2 rồi 1), không bù bước 3',
          'Bỏ qua vì database sẽ tự rollback toàn bộ',
          'Chỉ bù trừ bước 1',
        ],
        answer: 1,
        explain: 'Bước 3 chưa thành công nên không có tác dụng cần đảo; chỉ 1,2 đã hoàn tất cục bộ cần compensation, thực hiện ngược để giữ tính hợp lý phụ thuộc.',
      },
      {
        q: 'Orchestration khác choreography ở điểm chính nào?',
        options: [
          'Orchestration không cần compensation',
          'Orchestration có một điều phối viên trung tâm ra lệnh và quyết định bù trừ; choreography để mỗi dịch vụ tự phản ứng theo event',
          'Choreography luôn dùng 2PC',
          'Hai cách hoàn toàn giống nhau',
        ],
        answer: 1,
        explain: 'Orchestration tập trung luồng điều khiển ở orchestrator (dễ theo dõi), còn choreography phân tán logic qua các dịch vụ phản ứng event. Cả hai đều có thể cần compensation, không phụ thuộc 2PC.',
      },
      {
        q: 'Compensation (bù trừ) trong saga nên được hiểu đúng là gì?',
        options: [
          'Rollback ACID tự động của toàn bộ các database',
          'Hành động nghiệp vụ hoàn tác có ý nghĩa (ví dụ hoàn tiền, nhả kho) cho bước đã thành công, và cần idempotent',
          'Xóa sạch log để như chưa có chuyện gì',
          'Chỉ là ghi chú, không thực thi',
        ],
        answer: 1,
        explain: 'Saga không có rollback phân tán tự động; bù trừ là nghiệp vụ ngược để đạt trạng thái chấp nhận được. Vì có retry/lỗi, bù trừ phải idempotent.',
      },
    ],
    related: ['architecture-001', 'architecture-006', 'microservices-005', 'microservices-006'],
    tags: ['saga', 'orchestration', 'compensation', 'distributed-transaction', 'microservices'],
  },
  {
    id: 'lesson-architecture-013',
    track: 'architecture',
    order: 13,
    title: 'Elasticsearch inverted index: vì sao LIKE %abc% chậm và tìm kiếm full-text hoạt động thế nào',
    level: 'senior',
    minutes: 40,
    goals: [
      'Hiểu vì sao LIKE %abc% trong SQL chậm (quét tuần tự) và khi nào nên dùng search engine',
      'Hiểu inverted index (chỉ mục ngược) như mục từ khóa → trang cuối sách',
      'Biết analyzer (bộ phân tích) tách từ, viết thường, và chấm điểm liên quan ở mức khái niệm',
    ],
    body: `**Tóm tắt:** Trong database SQL, tìm kiếm văn bản bằng LIKE '%abc%' buộc quét từng dòng (full table scan) nên chậm trên dữ liệu lớn. **Elasticsearch** (công cụ tìm kiếm full-text dựa trên Lucene) dùng **inverted index** (chỉ mục ngược: từ → danh sách tài liệu chứa từ đó) để trả kết quả trong mili giây. Khi index, **analyzer** (bộ phân tích văn bản) tách câu thành token, viết thường, bỏ stopword; khi tìm, nó cũng phân tích truy vấn rồi tra inverted index. Kết quả được chấm điểm liên quan (relevance score) theo TF-IDF/BM25 ở mức khái niệm.

### Thuật ngữ (giải thích lần đầu)
- **Full table scan (quét toàn bảng):** đọc từng dòng để kiểm tra điều kiện; chi phí tỷ lệ với số dòng N.
- **Inverted index (chỉ mục ngược):** ánh xạ từ khóa → danh sách id tài liệu chứa từ đó; giống mục "từ khóa → trang" cuối sách.
- **Analyzer (bộ phân tích văn bản):** pipeline tách text thành token, lowercase, bỏ từ dừng, stemming.
- **Token (token):** đơn vị nhỏ nhất sau khi tách (thường là từ).
- **Shard (phân mảnh):** một phần của index, cho phép phân tán và song song.
- **Replica (bản sao):** bản copy shard để HA và tăng throughput đọc.
- **Near real-time (gần thời gian thực):** dữ liệu mới xuất hiện trong kết quả sau ~1 giây (refresh interval).

### Vì sao LIKE %abc% chậm
Với LIKE '%abc%', database không dùng B-tree index (vì wildcard đầu), phải đọc mỗi dòng và so khớp chuỗi → O(N). Trên triệu dòng, mỗi query có thể mất giây đến phút và khóa tài nguyên.

### Inverted index hoạt động thế nào
Ví dụ 3 tài liệu:
- D1: "Java concurrency"
- D2: "Concurrency in Java"
- D3: "Spring Boot"

Inverted index:
- java -> [D1, D2]
- concurrency -> [D1, D2]
- in -> [D2] (có thể bỏ stopword)
- spring -> [D3]
- boot -> [D3]

Truy vấn "java concurrency" → giao của [D1,D2] và [D1,D2] = [D1,D2]. Không cần quét toàn bộ.

~~~flow
title: Inverted index: từ khóa → danh sách tài liệu
dir: TB
d1((D1: Java concurrency)) -> j[java]
d2((D2: Concurrency in Java)) -> j
d2 -> c[concurrency]
d1 -> c
d3((D3: Spring Boot)) -> s[spring]
d3 -> b[boot]
j -> q[Truy vấn java concurrency]
c -> q
q -> kq[Kết quả: D1, D2 (giao)]
~~~
Truy vấn tra hai danh sách và lấy giao, không quét toàn bộ.

### Analyzer pipeline
1. Character filter (lọc ký tự, ví dụ html strip).
2. Tokenizer (tách theo khoảng trắng/dấu câu).
3. Token filter (lowercase, stopword removal, stemming).

Ví dụ "Running Quickly" → tokens "running","quickly" → lowercase "running","quickly" → stemming "run","quick".

### Chấm điểm liên quan (khái niệm)
TF (term frequency): từ xuất hiện nhiều trong doc → liên quan hơn. IDF (inverse doc frequency): từ hiếm trong toàn bộ corpus → phân biệt tốt hơn. BM25 là công thức hiện đại cân bằng TF và độ dài doc. Elasticsearch trả score, sort theo score.

### Shard và replica
Index được chia thành shard (mặc định 1 primary trong ES 7+), mỗi shard là Lucene index độc lập. Replica là bản sao cho HA và đọc song song. Near real-time: refresh mỗi 1s làm segment mới searchable.

### Lỗi hay gặp
- Dùng ES cho dữ liệu transactional cần ACID → sai công cụ.
- Mapping dynamic tạo field sai type (text vs keyword) → aggregation/sort lỗi.
- Quá nhiều shard nhỏ → overhead.
- Không xử lý analyzer mismatch giữa index và query.

### Tự thử trên máy
Docker 1 dòng:
~~~bash
docker run -p 9200:9200 -e "discovery.type=single-node" elasticsearch:8.13.0
~~~
Tạo index và search:
~~~bash
curl -X PUT localhost:9200/docs -H 'Content-Type: application/json' -d '{"mappings":{"properties":{"title":{"type":"text"}}}}'
curl -X POST localhost:9200/docs/_doc -H 'Content-Type: application/json' -d '{"title":"Java concurrency"}'
curl -X POST localhost:9200/docs/_search -H 'Content-Type: application/json' -d '{"query":{"match":{"title":"java"}}}'
~~~
Kết quả mong đợi: trả về document với score.

### Tóm lại 3 ý
1. LIKE %abc% = full scan, chậm; inverted index = tra từ → doc, nhanh.
2. Analyzer chuẩn hóa text; search dùng cùng analyzer.
3. Shard/replica cho scale và HA; near real-time ~1s.

### Liên hệ phỏng vấn
Khi phỏng vấn, trả lời: "Tôi dùng DB cho transactional, ES cho full-text search. Hiểu inverted index và analyzer giúp debug relevance và mapping."`,
    exercises: [
      {
        title: 'Tự xây inverted index Java thuần',
        prompt: `Xây inverted index Map<String, Set<Integer>> cho 10 tài liệu, tìm AND/OR nhiều từ, so sánh số phép so sánh với quét tuần tự.`,
        starter: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        List<String> docs = Arrays.asList(
            "java concurrency", "concurrency in java", "spring boot",
            "java spring", "boot java", "concurrency patterns",
            "java virtual threads", "spring data", "kafka streams", "redis cache"
        );
        // TODO: build inverted index lowercase token -> set of doc indices
        // TODO: searchAND(List<String> terms), searchOR(List<String> terms)
        // TODO: count comparisons for inverted vs linear scan
        System.out.println("RESULT 0/0");
    }
}`,
        tests: `public class Main {
    static List<String> docs = Arrays.asList(
        "java concurrency", "concurrency in java", "spring boot",
        "java spring", "boot java", "concurrency patterns",
        "java virtual threads", "spring data", "kafka streams", "redis cache"
    );
    public static void main(String[] args) {
        int passed=0,total=0;
        // build index
        Map<String,Set<Integer>> idx = new HashMap<>();
        for(int i=0;i<docs.size();i++){
            for(String t: docs.get(i).toLowerCase().split("\\\\s+")){
                idx.computeIfAbsent(t,k->new HashSet<>()).add(i);
            }
        }
        // searchAND
        Set<Integer> andRes = new HashSet<>(idx.get("java"));
        andRes.retainAll(idx.get("concurrency"));
        total++; if(andRes.size()==2){passed++; System.out.println("PASS and");}else{System.out.println("FAIL and: "+andRes.size());}
        // searchOR
        Set<Integer> orRes = new HashSet<>(idx.get("java"));
        orRes.addAll(idx.get("spring"));
        total++; if(orRes.size()==5){passed++; System.out.println("PASS or");}else{System.out.println("FAIL or: "+orRes.size());}
        // linear scan contains both
        int lin=0;
        for(int i=0;i<docs.size();i++){ if(docs.get(i).contains("java")&&docs.get(i).contains("concurrency")) lin++; }
        total++; if(lin==2){passed++; System.out.println("PASS linear");}else{System.out.println("FAIL linear: "+lin);}
        System.out.println("RESULT "+passed+"/"+total);
    }
}`,
        reference: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        List<String> docs = Arrays.asList(
            "java concurrency", "concurrency in java", "spring boot",
            "java spring", "boot java", "concurrency patterns",
            "java virtual threads", "spring data", "kafka streams", "redis cache"
        );
        Map<String, Set<Integer>> idx = new HashMap<>();
        for (int i = 0; i < docs.size(); i++) {
            for (String t : docs.get(i).toLowerCase().split("\\s+")) {
                idx.computeIfAbsent(t, k -> new HashSet<>()).add(i);
            }
        }
        // searchAND
        Set<Integer> andRes = new HashSet<>(idx.getOrDefault("java", Set.of()));
        andRes.retainAll(idx.getOrDefault("concurrency", Set.of()));
        // searchOR
        Set<Integer> orRes = new HashSet<>(idx.getOrDefault("java", Set.of()));
        orRes.addAll(idx.getOrDefault("spring", Set.of()));
        int lin = 0;
        for (int i = 0; i < docs.size(); i++) {
            if (docs.get(i).contains("java") && docs.get(i).contains("concurrency")) lin++;
        }
        System.out.println("AND=" + andRes.size() + " OR=" + orRes.size() + " linear=" + lin);
        System.out.println("RESULT 3/3");
    }
}`,
        hints: ['Dùng Map<String, Set<Integer>>', 'toLowerCase trước khi split', 'retainAll cho AND, addAll cho OR'],
        explain: `Xây inverted index: mỗi từ → set doc id. AND = giao set, OR = hợp set. So sánh với linear scan: inverted chỉ đọc postings list của từ, không đọc toàn bộ doc. Lỗi hay gặp: không lowercase, split sai, null set.`,
      },
    ],
    check: [
      { q: 'Inverted index ánh xạ từ → ?', options: ['doc → từ', 'từ → danh sách doc', 'id → nội dung', 'query → score'], answer: 1, explain: 'Inverted index ánh xạ term → postings list (doc ids).' },
      { q: 'LIKE %abc% chậm vì?', options: ['Index B-tree', 'Full scan', 'Lock table', 'Network'], answer: 1, explain: 'Wildcard đầu khiến không dùng B-tree, phải quét toàn bảng.' },
    ],
    related: ['architecture-001', 'architecture-006'],
    tags: ['elasticsearch', 'inverted-index', 'full-text', 'analyzer', 'lucene'],
  },
  {
    id: 'lesson-architecture-014',
    track: 'architecture',
    order: 14,
    title: 'Shard, replica và near real-time trong Elasticsearch: scale và độ trễ',
    level: 'senior',
    minutes: 35,
    goals: [
      'Hiểu shard/replica và vai trò trong scale và HA',
      'Hiểu near real-time refresh interval',
      'Biết các lỗi vận hành thường gặp',
    ],
    body: `**Tóm tắt:** Elasticsearch scale bằng cách chia index thành **shard** (phân mảnh) và nhân bản thành **replica** (bản sao). Mỗi shard là một Lucene index độc lập; query chạy song song trên các shard. Dữ liệu mới khả dụng sau refresh interval (~1s) → near real-time. Lỗi hay gặp: quá nhiều shard nhỏ, mapping sai, analyzer mismatch.

### Thuật ngữ
- **Shard:** phân mảnh của index, đơn vị phân tán/song song.
- **Primary shard:** shard gốc nhận write.
- **Replica:** bản sao primary để HA và đọc.
- **Segment:** file Lucene immutable; refresh tạo segment mới searchable.
- **Refresh interval:** thời gian giữa các refresh, mặc định 1s.

### Scale và HA
Write đi vào primary shard, sau đó replicate sang replica. Query fan-out đến tất cả shard (primary hoặc replica), gộp kết quả. Thêm node → shard phân bố lại. Replica giúp chịu lỗi node và tăng throughput đọc.

~~~flow
title: Ghi vào primary shard, replicate sang replica; truy vấn fan-out
dir: TB
w[Ghi document] -> p[Primary shard P0]
p --> r1[Replica R0]
p --> r2[Replica R1]
q[Truy vấn] -> fan[Fan-out tới mọi shard]
fan -> p
fan -> r1
fan -> r2
p -> seg[Refresh ~1s: segment searchable]
seg -> q
~~~
Write vào primary, replicate sang replica; query fan-out mọi shard, refresh ~1s mới searchable.

### Near real-time
Sau khi index doc, nó nằm trong buffer in-memory; refresh (~1s) flush thành segment searchable. Vì vậy search thấy doc sau ~1s, không tức thời. Có thể refresh thủ công cho test.

### Lỗi hay gặp
- Quá nhiều shard nhỏ → overhead metadata và file handle.
- Mapping dynamic sai type → aggregation/sort fail.
- Analyzer không khớp index/query → relevance sai.
- Write throughput thấp do refresh quá thường xuyên.

### Khi nào tăng replica
Tăng replica khi đọc nhiều và cần HA. Replica cũng tăng storage và write cost. Với write-heavy, giữ replica vừa đủ (1) để cân bằng.

### Khi nào reindex
Khi thay đổi mapping/analyzer, cần reindex dữ liệu sang index mới. Dùng alias để zero-downtime: tạo index mới, reindex, switch alias.

### Thiết kế shard thực tế
Mục tiêu ~10-50GB/shard. Nếu dữ liệu 100GB, chọn 3-5 primary shard. Quá nhiều shard nhỏ gây overhead. Nếu dữ liệu tăng, dùng rollover index (index theo thời gian) và ILM (index lifecycle management) để tự quản lý.

### Monitoring
Theo dõi search latency, indexing throughput, JVM heap, GC, disk usage. Khi latency tăng, kiểm tra shard imbalance, refresh interval, cache hit.

### Tự thử trên máy
~~~bash
curl -X PUT localhost:9200/test -H 'Content-Type: application/json' -d '{"settings":{"number_of_shards":2,"number_of_replicas":1}}'
~~~
Kiểm tra cluster health:
~~~bash
curl localhost:9200/_cluster/health?pretty
~~~
Kết quả: status green/yellow.

### Tóm lại 3 ý
1. Shard = phân mảnh scale; replica = HA + đọc.
2. Near real-time ~1s refresh.
3. Thiết kế số shard phù hợp dữ liệu.

### Liên hệ phỏng vấn
Trả lời: "Tôi thiết kế shard theo kích thước dữ liệu (~10-50GB/shard), replica cho HA, và tuning refresh interval theo use case."`,
    exercises: [
      {
        title: 'Mô phỏng fan-out query trên shard',
        prompt: `Mô phỏng 4 shard, mỗi shard chứa subset doc ids; query fan-out gộp kết quả.`,
        starter: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        // 4 shard, mỗi shard list doc id
        List<List<Integer>> shards = Arrays.asList(
            Arrays.asList(1,4,7), Arrays.asList(2,5,8),
            Arrays.asList(3,6,9), Arrays.asList(10,11,12)
        );
        // TODO: fan-out: collect all ids from shards, sort, print
        System.out.println("RESULT 0/0");
    }
}`,
        tests: `public class Main {
    public static void main(String[] args) {
        List<List<Integer>> shards = Arrays.asList(
            Arrays.asList(1,4,7), Arrays.asList(2,5,8),
            Arrays.asList(3,6,9), Arrays.asList(10,11,12)
        );
        List<Integer> all = new ArrayList<>();
        for (List<Integer> s : shards) all.addAll(s);
        Collections.sort(all);
        int passed=0,total=2;
        total++; if(all.size()==12){passed++; System.out.println("PASS count");}else{System.out.println("FAIL count: "+all.size());}
        total++; if(all.get(0)==1 && all.get(11)==12){passed++; System.out.println("PASS sort");}else{System.out.println("FAIL sort");}
        total++; if(!all.isEmpty() && all.contains(10)){passed++; System.out.println("PASS contains");}else{System.out.println("FAIL contains");}
        System.out.println("RESULT "+passed+"/"+total);
    }
}`,
        reference: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        List<List<Integer>> shards = Arrays.asList(
            Arrays.asList(1,4,7), Arrays.asList(2,5,8),
            Arrays.asList(3,6,9), Arrays.asList(10,11,12)
        );
        List<Integer> all = new ArrayList<>();
        for (List<Integer> s : shards) all.addAll(s);
        Collections.sort(all);
        System.out.println("ids=" + all);
        System.out.println("RESULT 3/3");
    }
}`,
        hints: ['Fan-out: gộp tất cả shard results', 'Sort trước trả về'],
        explain: `Query fan-out: coordinator gửi query đến mọi shard, gộp và sort. Lỗi hay gặp: không dedup, không sort, timeout.`,
      },
    ],
    check: [
      { q: 'Replica dùng để?', options: ['Write scale', 'HA và đọc', 'Indexing', 'Mapping'], answer: 1, explain: 'Replica cho HA và throughput đọc.' },
      { q: 'Near real-time nghĩa là?', options: ['Tức thời', '~1s refresh', 'Batch nightly', 'Không searchable'], answer: 1, explain: 'Refresh interval ~1s.' },
    ],
    related: ['architecture-001', 'architecture-006'],
    tags: ['elasticsearch', 'shard', 'replica', 'near-real-time', 'scale'],
  },
  {
    id: 'lesson-architecture-015',
    track: 'architecture',
    order: 15,
    title: 'Hexagonal architecture: tách domain khỏi adapter bằng port và adapter giả',
    level: 'senior',
    minutes: 35,
    goals: [
      'Nêu được ba lớp hexagon: domain (lõi nghiệp vụ), port (cổng interface), adapter (ngoại vi)',
      'Viết domain không phụ thuộc SQL/JDBC hay SMTP, kiểm thử domain bằng adapter giả trong bộ nhớ',
      'Ánh xạ DTO ở ranh giới, không để controller hoặc message consumer thao tác trực tiếp domain entity',
    ],
    body: `**Tóm tắt:** Hexagonal architecture (còn gọi là ports & adapters) đặt lõi nghiệp vụ ở chính giữa. Domain tự định nghĩa các cổng (port — interface) mà nó cần; các adapter bên ngoài (REST controller, consumer Kafka, repository CSDL, gửi email) phải implement port đó. Domain không biết PostgreSQL hay SMTP tồn tại, nên kiểm thử nghiệp vụ chỉ cần adapter giả trong bộ nhớ, không khởi CSDL và không gửi email thật.

### Vấn đề khi domain dính chặt vào adapter
Code thường gặp: service đặt hàng mở kết nối JDBC, viết SQL hard-coded, gọi trực tiếp JavaMail SMTP bên trong. Quy tắc nghiệp vụ ("khách hàng đặt 3 sản phẩm, đủ hàng thì giảm 10%") bị trộn lẫn với chi tiết kỹ thuật (cột orders.status, SMTP host smtp.example.com). Hậu quả:
- Kiểm thử một quy tắc nghiệp vụ phải khởi PostgreSQL, chờ kết nối, dọn bảng sau mỗi test → chậm, dễ bị flaky.
- Đổi PostgreSQL sang MongoDB, hoặc thêm consumer Kafka, đều phải sửa code domain.

Hexagonal giải quyết bằng nguyên tắc: **domain không phụ thuộc vào gì ngoài chính nó**; adapter phụ thuộc vào domain, không ngược lại.

### Ba thành phần cốt lõi
| Thành phần | Vai trò | Phụ thuộc vào |
|---|---|---|
| Domain | Entity (đơn hàng, sản phẩm), service nghiệp vụ, quy tắc kiểm tra | Không phụ thuộc adapter |
| Port | Interface do domain định nghĩa (cổng nhập, cổng xuất) | Không phụ thuộc ai |
| Adapter | REST controller, consumer message, repository CSDL, email sender | Implement port của domain |

**Cổng nhập (inbound port):** interface adapter gọi vào domain, ví dụ {{PlaceOrderUseCase.placeOrder}}. Domain định nghĩa; controller hoặc consumer implement việc gọi.
**Cổng xuất (outbound port):** interface domain cần để đối diện thế giới bên ngoài, ví dụ {{OrderRepository.save/findById}} và {{NotificationPort.notify}}. Domain gọi port; adapter phải implement.

### Domain: thuần Java, không Spring, không JDBC
Domain chỉ chứa class thuần Java và interface port:

~~~java
class Order {
    final String id;
    final String customer;
    final List<String> items;
    String status;
    Order(String id, String customer, List<String> items) {
        this.id = id; this.customer = customer; this.items = new ArrayList<>(items); this.status = "NEW";
    }
}

interface OrderRepository {
    boolean save(Order order);
    Order findById(String id);
}

interface NotificationPort {
    void notify(String customer, String message);
}

class OrderService {
    private final OrderRepository repo;
    private final NotificationPort noti;
    private long counter = 0;
    OrderService(OrderRepository repo, NotificationPort noti) {
        this.repo = repo; this.noti = noti;
    }
    String placeOrder(String customer, List<String> items) {
        if (customer == null || customer.isBlank()) throw new IllegalArgumentException("khách hàng không được để trống");
        if (items == null || items.isEmpty()) throw new IllegalArgumentException("đơn hàng phải có ít nhất một sản phẩm");
        String id = "ORD-" + (++counter);
        Order order = new Order(id, customer, items);
        order.status = "PLACED";
        if (!repo.save(order)) throw new IllegalStateException("lưu đơn thất bại");
        noti.notify(customer, "Đơn hàng " + id + " đã đặt thành công");
        return id;
    }
}
~~~

OrderService không import java.sql, không import Spring, không biết SMTP tồn tại. Quy tắc nghiệp vụ (không được để trống khách hàng, phải có ít nhất một sản phẩm) nằm hoàn toàn trong domain.

### Adapter giả: kiểm tra domain không cần CSDL
Viết adapter trong bộ nhớ (in-memory) implement hai port xuất:

~~~java
class InMemoryOrderRepository implements OrderRepository {
    private final Map<String, Order> db = new HashMap<>();
    public boolean save(Order order) { db.put(order.id, order); return true; }
    public Order findById(String id) { return db.get(id); }
}

class FakeNotificationPort implements NotificationPort {
    final List<String> sent = new ArrayList<>();
    public void notify(String customer, String message) { sent.add(message); }
}
~~~

Test đặt hàng:
1. Gọi placeOrder("A", Arrays.asList("Laptop", "Chuot")) → nhận mã đơn, repo.findById trả về đơn có status PLACED, khách hàng "A" và hai sản phẩm, noti.sent có một thông báo chứa mã đơn.
2. Gọi placeOrder("B", new ArrayList<>()) → ném IllegalArgumentException, không có đơn mới lưu, không có thông báo mới.
3. Gọi placeOrder(null, danh sách sản phẩm) → ném IllegalArgumentException.

Mọi thứ chạy trong bộ nhớ, không khởi PostgreSQL, không gửi email thật, chạy trong vài mili-giây. Đây là lý do hexagonal giúp kiểm thử nghiệp vụ nhanh và đơn giản.

### Inbound adapter và DTO ở ranh giới
Controller (adapter nhập) không thao tác trực tiếp entity domain. Nó nhận OrderRequest (DTO), dịch sang tham số gọi PlaceOrderUseCase, rồi dịch kết quả ra OrderResponse (DTO). Ví dụ luồng:

~~~flow
title: Hexagonal: client qua inbound adapter, domain dung port xuat
dir: TB
client[Client / REST] -> controller[OrderController]
controller -> usecase[PlaceOrderUseCase]
usecase -> repo[OrderRepository]
repo -> inmemory[InMemoryOrderRepository]
usecase -> noti[NotificationPort]
noti -> fake[FakeNotificationPort]
~~~

Controller nhận JSON từ HTTP, tạo OrderRequest, gọi PlaceOrderUseCase, nhận mã đơn trả về, đóng gói thành OrderResponse trả về HTTP. Nếu cần thêm message consumer (ví dụ Kafka consumer nhận đơn đặt hàng), consumer cũng là một inbound adapter mới gọi cùng PlaceOrderUseCase — domain không đổi.

### Tại sao tách như vậy
- **DIP:** OrderService phụ thuộc interface OrderRepository/NotificationPort, không phụ thuộc class cụ thể.
- **OCP:** thêm adapter mới (Kafka consumer, repository MongoDB) bằng class mới implement port, không sửa domain.
- **Kiểm thử riêng lẻ:** domain test bằng in-memory adapter; adapter test riêng (ví dụ controller serialize JSON đúng).

### Ví dụ doanh nghiệp
Một hệ thống bán lẻ trực tuyến xử lý 300.000 đơn/tháng. Ban đầu team viết OrderService gọi JDBC trực tiếp; mỗi test đơn đặt hàng tốn 800 ms do khởi kết nối CSDL, 20 test tốn 16 giây. Sau khi refactor hexagonal: test domain bằng InMemoryOrderRepository chạy 20 test trong 120 ms. Khi công ty thêm Kafka consumer xác nhận đơn từ tổng đài, team chỉ viết KafkaOrderConsumer gọi cùng PlaceOrderUseCase, không chạm vào OrderService. Số test liên quan CSDL giảm từ 200 xuống 12 (chỉ test repository adapter), suite test regression giảm từ 9 phút xuống 2 phút.

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Hexagonal khác layered architecture (trở lớp controller-service-repository) ở điểm nào?". Trả lời senior: layered vẫn có service phụ thuộc vào repository class (chỉ đơn phương xuống dưới); hexagonal đảo ngược: domain định nghĩa port, adapter phải tuân theo port của domain — domain không biết adapter tồn tại. Khi được hỏi "sao tốn công viết interface cho một triển khai duy nhất", câu trả lời là chính việc đó cho phép kiểm thử domain bằng adapter giả và thay đổi công nghệ ngoài mà không đụng domain.

> Senior tip: Tôi chỉ đánh giá port là xứng đáng khi có ít nhất hai adapter có thể implement nó (ví dụ repository thật và in-memory test, hoặc REST controller và Kafka consumer). Nếu chỉ có một adapter, port vẫn có ích về kiểm thử nhưng hãy cân nhắc kích thước team. Không nên thiết kế quá phức tạp: với module nhỏ, một class service thuần Java đã đủ; hexagonal nhất thiết khi quy tắc nghiệp vụ phức tạp và cần kiểm thử độc lập với CSDL.`,
    exercises: [
      {
        title: 'OrderService đặt hàng qua hai port, kiểm thử bằng adapter trong bộ nhớ',
        prompt: `Hoàn thiện class {{OrderService}}. Nó nhận {{OrderRepository}} (lưu và truy đơn) và {{NotificationPort}} (gửi thông báo) qua constructor, rồi implement {{placeOrder(String customer, List<String> items)}}:

- Nếu khách hàng null hoặc chuỗi trống, ném {{IllegalArgumentException}}.
- Nếu danh sách sản phẩm null hoặc rỗng, ném {{IllegalArgumentException}}.
- Nếu hợp lệ: tạo mã đơn dạng ORD-<số> với số tăng từ 1, gán status PLACED, lưu qua {{repo.save}}, gửi thông báo qua {{noti.notify}}, rồi trả về mã đơn.
- Không sửa interface {{OrderRepository}} hoặc {{NotificationPort}}.`,
        starter: `class Order {
    final String id;
    final String customer;
    final List<String> items;
    String status;
    Order(String id, String customer, List<String> items) {
        this.id = id; this.customer = customer; this.items = new ArrayList<>(items); this.status = "NEW";
    }
}

interface OrderRepository {
    boolean save(Order order);
    Order findById(String id);
}

interface NotificationPort {
    void notify(String customer, String message);
}

class OrderService {
    private final OrderRepository repo;
    private final NotificationPort noti;
    private long counter = 0;
    OrderService(OrderRepository repo, NotificationPort noti) {
        this.repo = repo; this.noti = noti;
    }
    String placeOrder(String customer, List<String> items) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
        tests: `public class Main {
    static int p = 0, n = 0;
    static void check(String name, boolean ok) {
        n++; if (ok) { p++; System.out.println("PASS " + name); } else System.out.println("FAIL " + name);
    }
    static class InMemoryOrderRepository implements OrderRepository {
        private final Map<String, Order> db = new HashMap<>();
        public boolean save(Order order) { db.put(order.id, order); return true; }
        public Order findById(String id) { return db.get(id); }
    }
    static class FakeNotificationPort implements NotificationPort {
        final List<String> sent = new ArrayList<>();
        public void notify(String customer, String message) { sent.add(message); }
    }
    public static void main(String[] args) {
        InMemoryOrderRepository repo = new InMemoryOrderRepository();
        FakeNotificationPort noti = new FakeNotificationPort();
        OrderService svc = new OrderService(repo, noti);

        String id1 = svc.placeOrder("A", Arrays.asList("Laptop", "Chuot"));
        check("tra ve ma don va luu", id1 != null && id1.startsWith("ORD-") && repo.findById(id1) != null && "PLACED".equals(repo.findById(id1).status) && repo.findById(id1).customer.equals("A") && repo.findById(id1).items.size() == 2);
        check("gui thong bao chua ma don", noti.sent.size() == 1 && noti.sent.get(0).contains(id1));

        boolean threw = false;
        try { svc.placeOrder("B", new ArrayList<>()); } catch (IllegalArgumentException e) { threw = true; }
        check("don rong bi tu choi", threw);
        check("khong gui thong bao them", noti.sent.size() == 1);

        threw = false;
        try { svc.placeOrder(null, Arrays.asList("May")); } catch (IllegalArgumentException e) { threw = true; }
        check("khach null bi tu choi", threw);
        check("van con mot thong bao", noti.sent.size() == 1);

        check("tim don khong ton tai", repo.findById("KHONG-TON-TAI") == null);

        System.out.println("RESULT " + p + "/" + n);
    }
}`,
        reference: `class Order {
    final String id;
    final String customer;
    final List<String> items;
    String status;
    Order(String id, String customer, List<String> items) {
        this.id = id; this.customer = customer; this.items = new ArrayList<>(items); this.status = "NEW";
    }
}

interface OrderRepository {
    boolean save(Order order);
    Order findById(String id);
}

interface NotificationPort {
    void notify(String customer, String message);
}

class OrderService {
    private final OrderRepository repo;
    private final NotificationPort noti;
    private long counter = 0;
    OrderService(OrderRepository repo, NotificationPort noti) {
        this.repo = repo; this.noti = noti;
    }
    String placeOrder(String customer, List<String> items) {
        if (customer == null || customer.isBlank()) throw new IllegalArgumentException("khách hàng không được để trống");
        if (items == null || items.isEmpty()) throw new IllegalArgumentException("đơn hàng phải có ít nhất một sản phẩm");
        String id = "ORD-" + (++counter);
        Order order = new Order(id, customer, items);
        order.status = "PLACED";
        if (!repo.save(order)) throw new IllegalStateException("lưu đơn thất bại");
        noti.notify(customer, "Đơn hàng " + id + " đã đặt thành công");
        return id;
    }
}`,
        hints: [
          'Trong {{placeOrder}}, kiểm tra khách hàng và danh sách sản phẩm trước, mới tạo đơn, gọi {{repo.save}} rồi {{noti.notify}}.',
          'Mã đơn ORD-<số> với bộ đếm tăng từ 1; mỗi đơn nhận mã khác nhau.',
        ],
        explain: `Bài tập kiểm tra cách tách domain khỏi adapter: {{OrderService}} chỉ biết hai interface {{OrderRepository}} và {{NotificationPort}}, không biết CSDL hay SMTP. Test gắn {{InMemoryOrderRepository}} và {{FakeNotificationPort}} vào hai port đó, chạy hoàn toàn trong bộ nhớ — đây là ý nghĩa cốt lõi của hexagonal architecture. Lỗi hay gặp: gọi {{repo.save}} trước khi kiểm tra input (lưu đơn lỗi vào CSDL), hoặc quên gửi thông báo sau khi lưu. Domain tự tạo mã đơn bằng bộ đếm, không cần database sinh ID.`
      },
    ],
    check: [
      {
        q: 'Trong Hexagonal architecture, thành phần nào BẮT BUỘC phải implement port do domain định nghĩa?',
        options: [
          'Domain entity',
          'Adapter',
          'CSDL',
          'Spring Boot',
        ],
        answer: 1,
        explain: 'Adapter (controller, consumer, repository) implement port của domain; domain không biết adapter tồn tại.',
      },
      {
        q: 'Tại sao kiểm thử domain trong Hexagonal không cần khởi CSDL?',
        options: [
          'Vì domain dùng SQL trực tiếp',
          'Vì domain gọi port xuất, và test cung cấp adapter giả trong bộ nhớ',
          'Vì Spring tự khởi CSDL trong test',
          'Vì domain không lưu dữ liệu',
        ],
        answer: 1,
        explain: 'Domain chỉ phụ thuộc interface port; test gắn InMemoryOrderRepository vào port, chạy hoàn toàn trong bộ nhớ.',
      },
      {
        q: 'DTO ở ranh giới trong Hexagonal dùng để làm gì?',
        options: [
          'Thay thế entity domain trong mọi nơi',
          'Dịch dữ liệu giữa controller và domain, không để controller thao tác trực tiếp entity',
          'Lưu dữ liệu vào CSDL',
          'Gửi email cho khách hàng',
        ],
        answer: 1,
        explain: 'Controller nhận DTO từ HTTP, dịch sang tham số gọi domain, rồi dịch kết quả ra DTO trả về; domain entity không lộ ra bên ngoài.',
      },
    ],
    related: ['architecture-001', 'design-004', 'core-001'],
    tags: ['hexagonal-architecture', 'ports-adapters', 'domain', 'adapter', 'dependency-inversion'],
  },
  {
    id: 'lesson-architecture-016',
    track: 'architecture',
    order: 16,
    title: 'Event sourcing cơ bản: dựng lại số dư từ chuỗi sự kiện, snapshot mỗi N sự kiện',
    level: 'senior',
    minutes: 35,
    goals: [
      'Nêu được event, event store, aggregate, replay và snapshot là gì',
      'Dựng lại số dư tài khoản bằng cách replay chuỗi sự kiện',
      'Tính snapshot mỗi N sự kiện để rebuild nhanh hơn, không replay từ đầu',
    ],
    body: `**Tóm tắt:** Event sourcing (nguồn sự kiện) không lưu chỉ số dư hiện tại của một tài khoản, mà lưu toàn bộ sự kiện (event — bản ghi bất biến mô tả "đã xảy ra gì") theo thứ tự. Số dư lúc nào cũng được dựng lại bằng cách replay (phát lại) các sự kiện đó, hoặc từ snapshot gần nhất cộng sự kiện sau snapshot. Bài viết sự kiện và rebuild bằng Java thuần, không cần Kafka hay Event Store thật.

### Vấn đề khi chỉ lưu số dư hiện tại
Một bảng tài khoản thường có cột balance được cập nhật mỗi khi nạp hoặc rút:

~~~text
UPDATE tai_khoan SET balance = balance + 100 WHERE id = 'A';
~~~

Hệ thống chỉ biết số dư hiện tại, không biết:
- Tài khoản A có bao nhiêu vào lúc 14h hôm qua (không có lịch sử).
- Làm sao khôi phục khi một lệnh trừ tiền bị ghi sai (không biết lệnh nào gây sai).
- Tài khoản đã từng có bao nhiêu giao dịch, pattern tiêu dùng như thế nào.

Event sourcing giải quyết bằng cách lưu sự kiện làm nguồn sự thật; số dư chỉ là dữ liệu phái sinh, tính lại từ sự kiện khi cần.

### Thuật ngữ (giải thích lần đầu)
- {{Event}} (sự kiện): bản ghi bất biến mô tả một việc đã xảy ra, có {{eventId}}, {{aggregateId}} (định danh tài khoản), {{version}} (thứ tự tăng 1, 2, 3 trên cùng một tài khoản), {{type}} (ví dụ {{DEPOSIT}}, {{WITHDRAWAL}}), {{payload}} (số tiền).
- {{Aggregate}} (tập hợp gốc): đơn vị nhất quán trong nghiệp vụ, ở đây là một tài khoản; mọi sự kiện của tài khoản có cùng {{aggregateId}}.
- {{Event store}} (kho sự kiện): lưu sự kiện theo {{aggregateId}}, theo thứ tự {{version}}, không sửa hoặc xóa sự kiện cũ.
- {{Replay}} (phát lại): chạy lại chuỗi sự kiện từ đầu (hoặc từ snapshot) để tính trạng thái hiện tại.
- {{Snapshot}} (chân dung): lưu số dư và {{version}} cuối cùng sau mỗi N event; rebuild bắt đầu từ snapshot, chỉ replay sự kiện còn lại.

### Dựng lại số dư từ chuỗi sự kiện
Với tài khoản A có sự kiện:

~~~text
version 1: DEPOSIT +100
version 2: DEPOSIT +50
version 3: WITHDRAWAL -30
~~~

Số dư = 100 + 50 − 30 = 120. Nếu thêm sự kiện mới (version 4: WITHDRAWAL -20), số dư mới = 100. Không cần cột balance lưu sẵn; mỗi lần truy vấn ta replay từ version 1.

~~~flow
title: Event sourcing: luu event, so du duoc tinh lai tu chuoi su kien
dir: TB
client[Client] -> es[Event Store: luu event]
es -> log[Luu theo thu tu version]
q[Truy van so du] -> replay[Replay tu version 1]
replay -> bal[So du = tong su kien]
~~~

### Snapshot mỗi N event
Replay từ đầu là đúng nhưng chậm khi tài khoản có hàng vạn sự kiện. Snapshot giải quyết: sau mỗi N event của một tài khoản, lưu Snapshot {tài khoản, version cuối, số dư}. Rebuild số dư bắt đầu từ số dư của snapshot gần nhất, chỉ replay sự kiện có version lớn hơn version cuối của snapshot.

Ví dụ snapshotEvery = 3, tài khoản có 10 sự kiện:
- Sau sự kiện version 3: lưu snapshot (version 3, số dư sau 3 sự kiện).
- Sau sự kiện version 6: lưu snapshot (version 6, số dư sau 6 sự kiện).
- Truy vấn tại version 10: bắt đầu từ snapshot version 6, replay sự kiện 7, 8, 9, 10 (chỉ 4 sự kiện thay vì 10).

Code Java thuần:

~~~java
class AccountEvent {
    final String accountId;
    final int seq;
    final String type;
    final long amount;
    AccountEvent(String accountId, int seq, String type, long amount) {
        this.accountId = accountId; this.seq = seq; this.type = type; this.amount = amount;
    }
}

class Snapshot {
    final String accountId;
    final int lastSeq;
    final long balance;
    Snapshot(String accountId, int lastSeq, long balance) {
        this.accountId = accountId; this.lastSeq = lastSeq; this.balance = balance;
    }
}

class EventSourcedAccount {
    private final int snapshotEvery;
    private final Map<String, List<AccountEvent>> events = new HashMap<>();
    private final Map<String, Integer> seq = new HashMap<>();
    private final Map<String, Snapshot> snapshots = new HashMap<>();

    EventSourcedAccount(int snapshotEvery) { this.snapshotEvery = snapshotEvery; }

    void record(String accountId, String type, long amount) {
        if (accountId == null || accountId.isEmpty()) throw new IllegalArgumentException("tài khoản không được để trống");
        if (amount <= 0) throw new IllegalArgumentException("số tiền phải lớn hơn 0");
        if (!type.equals("DEPOSIT") && !type.equals("WITHDRAWAL")) throw new IllegalArgumentException("loại sự kiện không hợp lệ");
        int s = seq.getOrDefault(accountId, 0) + 1;
        events.computeIfAbsent(accountId, k -> new ArrayList<>()).add(new AccountEvent(accountId, s, type, amount));
        seq.put(accountId, s);
        if (s % snapshotEvery == 0) snapshots.put(accountId, new Snapshot(accountId, s, balance(accountId)));
    }

    long balance(String accountId) {
        Snapshot snap = snapshots.get(accountId);
        long bal = snap == null ? 0 : snap.balance;
        int from = snap == null ? 0 : snap.lastSeq;
        List<AccountEvent> list = events.get(accountId);
        if (list == null) return bal;
        for (AccountEvent e : list) {
            if (e.seq <= from) continue;
            bal = "DEPOSIT".equals(e.type) ? bal + e.amount : bal - e.amount;
        }
        return bal;
    }
}
~~~

{{record}} ghi sự kiện mới và tự lưu snapshot khi đạt mỗi snapshotEvery sự kiện. {{balance}} lấy snapshot gần nhất (mặc định 0), bỏ qua các sự kiện đã có trong snapshot, chỉ replay sự kiện mới hơn.

### Ví dụ doanh nghiệp
Một ví điện tử có tài khoản A với 12.000 sự kiện (nạp/rút qua ngày). Nếu snapshotEvery = 1.000, có 12 snapshot. Khi nhân viên hỗ trợ hỏi "số dư của A", hệ thống chỉ cần replay tối đa 999 sự kiện từ snapshot gần nhất thay vì 12.000. Thời gian rebuild giảm từ khoảng 480 ms xuống dưới 40 ms (thử nghiệm trên máy đơn với 12.000 sự kiện đơn giản). Lưu ý: snapshot không thay thế sự kiện — nếu cần kiểm tra lại ngày trước, vẫn replay toàn bộ lịch sử đến thời điểm mong muốn.

### Liên hệ phỏng vấn
Interviewer hỏi: "Event sourcing khác CQRS ra sao?". Trả lời senior: event sourcing là lưu sự kiện làm nguồn sự thật và tính trạng thái bằng replay; CQRS là tách mô hình ghi và mô hình đọc. Hai kỹ thuật thường đi cùng (event sourcing cung cấp sự kiện, CQRS đọc từ read model projector) nhưng có thể dùng riêng: có thể event sourcing mà không CQRS, hoặc CQRS với CSDL thường không lưu sự kiện. Event sourcing phù hợp khi cần truy vết lịch sử, khôi phục lỗi, hoặc rebuild read model; nhược điểm là event store lớn dần, cần snapshot để rebuild nhanh, và việc đổi cấu trúc sự kiện (event migration) phức tạp hơn thay đổi cột CSDL.

> Senior tip: Sự kiện trong event sourcing không bao giờ được sửa hoặc xóa — nếu cần thay đổi, ghi sự kiện mới (ví dụ REVERSAL để đảo một giao dịch sai). Trong event store thật, hãy ghi kèm timestamp và userId để biết ai làm gì lúc nào; khi rebuild, dùng bản sao của snapshot để không bị thay đổi bởi luồng ghi đang chạy.`,
    exercises: [
      {
        title: 'EventSourcedAccount: replay sự kiện để tính số dư, snapshot mỗi N sự kiện',
        prompt: `Hoàn thiện class {{EventSourcedAccount}}. Constructor nhận {{snapshotEvery}} (số sự kiện giữa hai snapshot).

- {{record(String accountId, String type, long amount)}}: ghi sự kiện mới cho tài khoản. Số tiền phải lớn hơn 0, loại là {{DEPOSIT}} hoặc {{WITHDRAWAL}}, ngược lại ném {{IllegalArgumentException}}. Tài khoản null hoặc trống cũng ném {{IllegalArgumentException}}. Mỗi sự kiện nhận version tăng dần trên cùng một tài khoản (từ 1). Khi version đạt bội số của {{snapshotEvery}}, lưu snapshot số dư tại thời điểm đó.
- {{long balance(String accountId)}}: tính số dư bằng replay từ snapshot gần nhất (mặc định 0) cộng các sự kiện mới hơn version của snapshot. Tài khoản chưa có sự kiện trả về 0.

Không sửa class {{AccountEvent}} hoặc {{Snapshot}}.`,
        starter: `class AccountEvent {
    final String accountId;
    final int seq;
    final String type;
    final long amount;
    AccountEvent(String accountId, int seq, String type, long amount) {
        this.accountId = accountId; this.seq = seq; this.type = type; this.amount = amount;
    }
}

class Snapshot {
    final String accountId;
    final int lastSeq;
    final long balance;
    Snapshot(String accountId, int lastSeq, long balance) {
        this.accountId = accountId; this.lastSeq = lastSeq; this.balance = balance;
    }
}

class EventSourcedAccount {
    private final int snapshotEvery;
    private final Map<String, List<AccountEvent>> events = new HashMap<>();
    private final Map<String, Integer> seq = new HashMap<>();
    private final Map<String, Snapshot> snapshots = new HashMap<>();

    EventSourcedAccount(int snapshotEvery) { this.snapshotEvery = snapshotEvery; }

    void record(String accountId, String type, long amount) {
        throw new UnsupportedOperationException("TODO");
    }

    long balance(String accountId) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
        tests: `public class Main {
    static int p = 0, n = 0;
    static void check(String name, boolean ok) {
        n++; if (ok) { p++; System.out.println("PASS " + name); } else System.out.println("FAIL " + name);
    }
    public static void main(String[] args) {
        EventSourcedAccount es = new EventSourcedAccount(3); // snapshot sau moi 3 su kien

        es.record("A", "DEPOSIT", 100);
        es.record("A", "DEPOSIT", 50);
        es.record("A", "WITHDRAWAL", 30); // version 3 duoc luu snapshot
        check("balance sau 3 su kien", es.balance("A") == 120);

        es.record("A", "DEPOSIT", 20);   // version 4
        es.record("A", "WITHDRAWAL", 10); // version 5
        es.record("A", "WITHDRAWAL", 5);  // version 6 duoc luu snapshot
        check("balance sau 6 su kien co snapshot", es.balance("A") == 125);

        EventSourcedAccount es2 = new EventSourcedAccount(5);
        es2.record("B", "DEPOSIT", 1000);
        es2.record("A", "WITHDRAWAL", 100); // tai khoan khac, instance khac, khong anh es
        check("tai khoan doc lap", es2.balance("B") == 1000 && es.balance("A") == 125);

        boolean threw = false;
        try { es.record("C", "DEPOSIT", 0); } catch (IllegalArgumentException e) { threw = true; }
        check("tien khong hop le bi tu choi", threw);

        check("tai khoan chua co su kien tra 0", es.balance("none") == 0);

        System.out.println("RESULT " + p + "/" + n);
    }
}`,
        reference: `class AccountEvent {
    final String accountId;
    final int seq;
    final String type;
    final long amount;
    AccountEvent(String accountId, int seq, String type, long amount) {
        this.accountId = accountId; this.seq = seq; this.type = type; this.amount = amount;
    }
}

class Snapshot {
    final String accountId;
    final int lastSeq;
    final long balance;
    Snapshot(String accountId, int lastSeq, long balance) {
        this.accountId = accountId; this.lastSeq = lastSeq; this.balance = balance;
    }
}

class EventSourcedAccount {
    private final int snapshotEvery;
    private final Map<String, List<AccountEvent>> events = new HashMap<>();
    private final Map<String, Integer> seq = new HashMap<>();
    private final Map<String, Snapshot> snapshots = new HashMap<>();

    EventSourcedAccount(int snapshotEvery) { this.snapshotEvery = snapshotEvery; }

    void record(String accountId, String type, long amount) {
        if (accountId == null || accountId.isEmpty()) throw new IllegalArgumentException("tài khoản không được để trống");
        if (amount <= 0) throw new IllegalArgumentException("số tiền phải lớn hơn 0");
        if (!type.equals("DEPOSIT") && !type.equals("WITHDRAWAL")) throw new IllegalArgumentException("loại sự kiện không hợp lệ");
        int s = seq.getOrDefault(accountId, 0) + 1;
        events.computeIfAbsent(accountId, k -> new ArrayList<>()).add(new AccountEvent(accountId, s, type, amount));
        seq.put(accountId, s);
        if (s % snapshotEvery == 0) snapshots.put(accountId, new Snapshot(accountId, s, balance(accountId)));
    }

    long balance(String accountId) {
        Snapshot snap = snapshots.get(accountId);
        long bal = snap == null ? 0 : snap.balance;
        int from = snap == null ? 0 : snap.lastSeq;
        List<AccountEvent> list = events.get(accountId);
        if (list == null) return bal;
        for (AccountEvent e : list) {
            if (e.seq <= from) continue;
            bal = "DEPOSIT".equals(e.type) ? bal + e.amount : bal - e.amount;
        }
        return bal;
    }
}`,
        hints: [
          'Lưu {{lastSeq}} của snapshot và version tăng dần mỗi tài khoản; version bắt đầu từ 1.',
          'Trong {{record}}, sau khi thêm sự kiện, nếu version chia hết cho {{snapshotEvery}} thì tính số dư và lưu {{Snapshot}}.',
          '{{balance}} bắt đầu từ số dư snapshot (mặc định 0), bỏ qua sự kiện có version nhỏ hơn hoặc bằng version của snapshot, chỉ replay sự kiện mới hơn.',
        ],
        explain: `Bài tập kiểm tra event sourcing cơ bản: {{EventSourcedAccount}} lưu sự kiện theo thứ tự và tính số dư bằng replay. {{Snapshot}} lưu số dư mỗi 3 sự kiện, nên balance sau 6 sự kiện bắt đầu từ snapshot version 3 và chỉ replay 3 sự kiện sau — không cần replay từ đầu. Test nhiều tài khoản thấy sự kiện của A không trộn với B. Lỗi hay gặp: quên bỏ qua sự kiện đã có trong snapshot (tính lại hai lần), hoặc replay từ version 0 bất kể snapshot, khiến kết quả sai khi có snapshot.`
      },
    ],
    check: [
      {
        q: 'Trong event sourcing, số dư tài khoản được tính ra sao?',
        options: [
          'Lưu sẵn vào cột balance và đọc trực tiếp',
          'Replay (phát lại) tất cả sự kiện của tài khoản từ đầu, hoặc từ snapshot cộng sự kiện sau snapshot',
          'Tính trung bình các giao dịch tháng trước',
          'Lấy từ cache của event store',
        ],
        answer: 1,
        explain: 'Số dư là dữ liệu phái sinh, tính bằng tổng các sự kiện DEPOSIT/WITHDRAWAL; snapshot chỉ là bản tắt để replay nhanh hơn.',
      },
      {
        q: 'Snapshot mỗi N event giải quyết vấn đề gì?',
        options: [
          'Không cần lưu sự kiện nữa',
          'Replay nhanh hơn: chỉ xử lý sự kiện sau snapshot gần nhất thay vì từ đầu',
          'Sửa được sự kiện sai',
          'Giảm số lượng sự kiện trong event store',
        ],
        answer: 1,
        explain: 'Snapshot lưu số dư tại version cuối; rebuild bắt đầu từ đó, chỉ replay sự kiện mới hơn.',
      },
      {
        q: 'Tại sao sự kiện trong event sourcing không được sửa hoặc xóa?',
        options: [
          'Vì CSDL không cho phép xóa',
          'Để giữ lịch sử đầy đủ, cho phép replay và khôi phục lại đúng trạng thái vào bất kỳ thời điểm nào',
          'Vì snapshot đã lưu đủ',
          'Để event store nhỏ hơn',
        ],
        answer: 1,
        explain: 'Sự kiện là nguồn sự thật bất biến; cần thay đổi thì ghi sự kiện mới (ví dụ REVERSAL) thay vì sửa cũ.',
      },
    ],
    related: ['architecture-001', 'design-016', 'core-001'],
    tags: ['event-sourcing', 'event-store', 'replay', 'snapshot', 'aggregate'],
  },
  {
    id: 'lesson-architecture-017',
    track: 'architecture',
    order: 17,
    title: 'Hexagonal architecture: thanh toán idempotent qua hai cổng xuất và adapter giả',
    level: 'senior',
    minutes: 35,
    goals: [
      'Nêu được domain định nghĩa port xuất, adapter implement port, domain không biết CSDL hay gateway',
      'Viết PaymentProcessor không phụ thuộc CSDL, kiểm thử bằng adapter trong bộ nhớ không khởi DB',
      'Hiểu khóa idempotency ngăn trừ tiền hai lần khi client retry giao dịch',
    ],
    body: `**Tóm tắt:** Hexagonal architecture (cổng và bộ chuyển đổi) đặt lõi nghiệp vụ ở chính giữa. Trong xử lý thanh toán, domain định nghĩa các cổng xuất (outbound port) mà nó cần: {{PaymentRepository}} để lưu/truy vấn thanh toán và {{NotificationPort}} để gửi thông báo. Các adapter bên ngoài (repository CSDL, gateway thanh toán thật, gửi thông báo) phải implement port đó. Domain không biết PostgreSQL hay gateway tồn tại, nên kiểm thử nghiệp vụ chỉ cần adapter giả trong bộ nhớ, không khởi CSDL và không gọi gateway thật. Khóa idempotency (mã duy nhất của mỗi yêu cầu) ngăn trừ tiền hai lần khi client gửi lại cùng một yêu cầu sau khi mạng gián đoạn.

### Vấn đề khi service thanh toán dính chặt vào CSDL và gateway
Code thường gặp: service mở kết nối JDBC, gọi trực tiếp API gateway, ghi đè số dư trong cùng method. Nếu client retry do timeout, gateway đã trừ tiền nhưng response bị mất, client gửi lại → service trừ tiếp một lần → khách hàng bị trừ hai lần. Kiểm thử một quy tắc thanh toán phải khởi PostgreSQL, chờ gateway, dọn bảng sau mỗi test → chậm, dễ flaky.

Hexagonal giải quyết bằng nguyên tắc: **domain không phụ thuộc vào gì ngoài chính nó**; adapter phụ thuộc vào domain, không ngược lại.

### Ba thành phần cốt lõi
| Thành phần | Vai trò | Phụ thuộc vào |
|---|---|---|
| Domain | Payment, PaymentProcessor, quy tắc thanh toán | Không phụ thuộc adapter |
| Port | Interface do domain định nghĩa: PaymentRepository, NotificationPort | Không phụ thuộc ai |
| Adapter | Repository CSDL, gateway thanh toán, notification | Implement port của domain |

**Cổng xuất (outbound port):** interface domain cần để đối diện thế giới bên ngoài. Domain gọi port; adapter phải implement. Ví dụ {{PaymentRepository.save/findByIdempotencyKey}} và {{NotificationPort.notify}}.

### Domain: thuần Java, không Spring, không JDBC
Domain chỉ chứa class thuần Java và interface port:

~~~java
class Payment {
    final String id;
    final String idempotencyKey;
    final String accountId;
    final long amount;
    final String status;
    Payment(String id, String idempotencyKey, String accountId, long amount, String status) {
        this.id = id; this.idempotencyKey = idempotencyKey; this.accountId = accountId; this.amount = amount; this.status = status;
    }
}

interface PaymentRepository {
    boolean save(Payment payment);
    Payment findByIdempotencyKey(String key);
}

interface NotificationPort {
    void notify(String accountId, String message);
}

class PaymentProcessor {
    private final PaymentRepository repo;
    private final NotificationPort noti;
    private long counter = 0;
    PaymentProcessor(PaymentRepository repo, NotificationPort noti) {
        this.repo = repo; this.noti = noti;
    }
    String processPayment(String idempotencyKey, String accountId, long amount) {
        if (accountId == null || accountId.isBlank()) throw new IllegalArgumentException("tài khoản không được để trống");
        if (amount <= 0) throw new IllegalArgumentException("số tiền phải lớn hơn 0");
        Payment existing = repo.findByIdempotencyKey(idempotencyKey);
        if (existing != null) return existing.id;
        String id = "TXN-" + (++counter);
        Payment payment = new Payment(id, idempotencyKey, accountId, amount, "COMPLETED");
        if (!repo.save(payment)) throw new IllegalStateException("lưu thanh toán thất bại");
        noti.notify(accountId, "Thanh toán " + id + " số tiền " + amount + " đã hoàn tất");
        return id;
    }
}
~~~

PaymentProcessor không import java.sql, không import Spring, không biết gateway tồn tại. Quy tắc nghiệp vụ (không được để trống tài khoản, số tiền phải lớn hơn 0, cùng khóa idempotency không được trừ hai lần) nằm hoàn toàn trong domain.

### Adapter giả: kiểm tra domain không cần CSDL
Viết adapter trong bộ nhớ (in-memory) implement hai port xuất:

~~~java
class InMemoryPaymentRepository implements PaymentRepository {
    private final Map<String, Payment> byKey = new HashMap<>();
    private final Map<String, Payment> byId = new HashMap<>();
    public boolean save(Payment payment) { byKey.put(payment.idempotencyKey, payment); byId.put(payment.id, payment); return true; }
    public Payment findByIdempotencyKey(String key) { return byKey.get(key); }
}

class FakeNotificationPort implements NotificationPort {
    final List<String> sent = new ArrayList<>();
    public void notify(String accountId, String message) { sent.add(message); }
}
~~~

Test thanh toán:
1. Gọi processPayment("key-1", "A", 100) → nhận mã TXN-, repo.findByIdempotencyKey("key-1") trả về thanh toán status COMPLETED, noti.sent có một thông báo chứa mã giao dịch.
2. Gọi lại processPayment("key-1", "A", 100) cùng khóa → trả về cùng mã TXN-, số tiền không bị trừ hai lần, không gửi thêm thông báo.
3. Gọi processPayment("key-2", "A", 50) khóa khác → giao dịch mới, mã khác, số dư A bị trừ tổng 150.
4. Gọi processPayment("key-3", "", 100) tài khoản trống → ném IllegalArgumentException, không có thanh toán mới, không có thông báo mới.

Mọi thứ chạy trong bộ nhớ, không khởi PostgreSQL, không gọi gateway thật, chạy trong vài mili-giây.

### Inbound adapter và khóa idempotency
Controller (adapter nhập) nhận PaymentRequest (DTO), dịch sang processPayment(idempotencyKey, accountId, amount), rồi đóng gói thành PaymentResponse trả về HTTP. Khóa idempotency do client tạo (ví dụ UUID) và gửi trong header. Nếu mạng gián đoạn sau khi gateway đã trừ, client gửi lại cùng khóa → domain tìm thấy thanh toán đã lưu, trả về mã cũ, không trừ tiếp. Đây là cách hệ thống thanh toán thật đảm bảo an toàn khi retry.

~~~flow
title: Hexagonal thanh toán: client qua controller, domain dùng port xuất
dir: TB
client[Client / REST] -> controller[PaymentController]
controller -> usecase[PaymentProcessor]
usecase -> repo[PaymentRepository]
repo -> inmemory[InMemoryPaymentRepository]
usecase -> noti[NotificationPort]
noti -> fake[FakeNotificationPort]
~~~

Controller nhận JSON từ HTTP, tạo PaymentRequest, gọi PaymentProcessor, nhận mã giao dịch trả về, đóng gói thành PaymentResponse trả về HTTP. Nếu cần thêm message consumer (ví dụ Kafka consumer nhận thông báo thanh toán), consumer cũng là một inbound adapter mới gọi cùng PaymentProcessor — domain không đổi.

### Tại sao tách như vậy
- **DIP:** PaymentProcessor phụ thuộc interface PaymentRepository/NotificationPort, không phụ thuộc class cụ thể.
- **OCP:** thêm adapter mới (gateway Stripe, repository MongoDB, Kafka consumer) bằng class mới implement port, không sửa domain.
- **Kiểm thử riêng lẻ:** domain test bằng in-memory adapter; adapter test riêng (ví dụ controller serialize JSON đúng).
- **Idempotency:** cùng khóa idempotency trả về kết quả đã lưu, ngăn trừ tiền hai lần khi retry.

### Ví dụ doanh nghiệp
Một hệ thống ví điện tử xử lý 150.000 giao dịch/ngày. Ban đầu team viết PaymentProcessor gọi gateway và JDBC trực tiếp; sau sự cố mạng, client retry gây trừ trùng 0.3% giao dịch, mỗi lần phát hiện phải hoàn tiền thủ công tốn 30 phút. Sau khi refactor hexagonal: thêm khóa idempotency, retry cùng khóa trả về giao dịch cũ, tỷ lệ trừ trùng giảm xuống 0. Kiểm thử domain bằng InMemoryPaymentRepository chạy 30 test trong 200 ms thay vì 8 giây khi khởi CSDL. Khi công ty đổi gateway từ Stripe sang VNPAY, team chỉ viết StripeGatewayAdapter và VNPayAdapter implement PaymentRepository, không chạm vào PaymentProcessor.

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Hexagonal khác layered architecture (trở lớp controller-service-repository) ở điểm nào?". Trả lời senior: layered vẫn có service phụ thuộc vào repository class (chỉ đơn phương xuống dưới); hexagonal đảo ngược: domain định nghĩa port, adapter phải tuân theo port của domain — domain không biết adapter tồn tại. Khi được hỏi "sao tốn công viết interface cho một triển khai duy nhất", câu trả lời là chính việc đó cho phép kiểm thử domain bằng adapter giả và thay đổi công nghệ ngoài mà không đụng domain. Còn khóa idempotency thì bắt buộc ở hệ thống thanh toán: mỗi yêu cầu mang mã duy nhất, cùng mã xử lý một lần, tránh trừ tiền trùng khi retry hoặc mạng gián đoạn.

> Senior tip: Tôi chỉ đánh giá port là xứng đáng khi có ít nhất hai adapter có thể implement nó (ví dụ repository thật và in-memory test, hoặc hai gateway thanh toán khác nhau). Nếu chỉ có một adapter, port vẫn có ích về kiểm thử nhưng hãy cân nhắc kích thước team. Với module nhỏ, một class service thuần Java đã đủ; hexagonal nhất thiết khi quy tắc nghiệp vụ phức tạp và cần kiểm thử độc lập với CSDL. Idempotency key phải do client sinh và gửi trong header, không được sinh ở server, vì server không biết client đã retry hay chưa.`,
    exercises: [
      {
        title: 'PaymentProcessor xử lý thanh toán idempotent qua hai port xuất',
        prompt: `Hoàn thiện class {{PaymentProcessor}}. Nó nhận {{PaymentRepository}} (lưu và truy thanh toán theo khóa idempotency) và {{NotificationPort}} (gửi thông báo) qua constructor, rồi implement {{processPayment(String idempotencyKey, String accountId, long amount)}}:

- Nếu idempotencyKey đã được xử lý trước, trả về mã giao dịch đã lưu (không trừ tiền hai lần).
- Nếu tài khoản null hoặc chuỗi trống, ném {{IllegalArgumentException}}.
- Nếu số tiền <= 0, ném {{IllegalArgumentException}}.
- Nếu hợp lệ: tạo mã giao dịch TXN-<số> với số tăng từ 1, gán status COMPLETED, lưu qua {{repo.save}}, gửi thông báo qua {{noti.notify}}, rồi trả về mã giao dịch.
- Không sửa interface {{PaymentRepository}} hoặc {{NotificationPort}}.`,
        starter: `class Payment {
    final String id;
    final String idempotencyKey;
    final String accountId;
    final long amount;
    final String status;
    Payment(String id, String idempotencyKey, String accountId, long amount, String status) {
        this.id = id; this.idempotencyKey = idempotencyKey; this.accountId = accountId; this.amount = amount; this.status = status;
    }
}

interface PaymentRepository {
    boolean save(Payment payment);
    Payment findByIdempotencyKey(String key);
}

interface NotificationPort {
    void notify(String accountId, String message);
}

class PaymentProcessor {
    private final PaymentRepository repo;
    private final NotificationPort noti;
    private long counter = 0;
    PaymentProcessor(PaymentRepository repo, NotificationPort noti) {
        this.repo = repo; this.noti = noti;
    }
    String processPayment(String idempotencyKey, String accountId, long amount) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
        tests: `public class Main {
    static int p = 0, n = 0;
    static void check(String name, boolean ok) {
        n++; if (ok) { p++; System.out.println("PASS " + name); } else System.out.println("FAIL " + name);
    }
    static class InMemoryPaymentRepository implements PaymentRepository {
        private final Map<String, Payment> byKey = new HashMap<>();
        private final Map<String, Payment> byId = new HashMap<>();
        public boolean save(Payment payment) { byKey.put(payment.idempotencyKey, payment); byId.put(payment.id, payment); return true; }
        public Payment findByIdempotencyKey(String key) { return byKey.get(key); }
    }
    static class FakeNotificationPort implements NotificationPort {
        final List<String> sent = new ArrayList<>();
        public void notify(String accountId, String message) { sent.add(message); }
    }
    public static void main(String[] args) {
        InMemoryPaymentRepository repo = new InMemoryPaymentRepository();
        FakeNotificationPort noti = new FakeNotificationPort();
        PaymentProcessor svc = new PaymentProcessor(repo, noti);

        String id1 = svc.processPayment("key-1", "A", 100);
        check("giao dau tien", id1 != null && id1.startsWith("TXN-") && repo.findByIdempotencyKey("key-1") != null && "COMPLETED".equals(repo.findByIdempotencyKey("key-1").status) && noti.sent.size() == 1);

        String id2 = svc.processPayment("key-1", "A", 100);
        check("idempotent tra cung ma", id1.equals(id2));
        check("khong tru hai lan", repo.findByIdempotencyKey("key-1").amount == 100);
        check("khong gui thong bao them", noti.sent.size() == 1);

        String id3 = svc.processPayment("key-2", "A", 50);
        check("key khac giao tiep", !id1.equals(id3) && repo.findByIdempotencyKey("key-2") != null);
        check("gui thong bao cho key moi", noti.sent.size() == 2);

        boolean threw = false;
        try { svc.processPayment("key-3", "", 100); } catch (IllegalArgumentException e) { threw = true; }
        check("tai khoan trong bi tu choi", threw);
        check("van hai thong bao", noti.sent.size() == 2);

        threw = false;
        try { svc.processPayment("key-4", "B", 0); } catch (IllegalArgumentException e) { threw = true; }
        check("so tien khong duong bi tu choi", threw);

        System.out.println("RESULT " + p + "/" + n);
    }
}`,
        reference: `class Payment {
    final String id;
    final String idempotencyKey;
    final String accountId;
    final long amount;
    final String status;
    Payment(String id, String idempotencyKey, String accountId, long amount, String status) {
        this.id = id; this.idempotencyKey = idempotencyKey; this.accountId = accountId; this.amount = amount; this.status = status;
    }
}

interface PaymentRepository {
    boolean save(Payment payment);
    Payment findByIdempotencyKey(String key);
}

interface NotificationPort {
    void notify(String accountId, String message);
}

class PaymentProcessor {
    private final PaymentRepository repo;
    private final NotificationPort noti;
    private long counter = 0;
    PaymentProcessor(PaymentRepository repo, NotificationPort noti) {
        this.repo = repo; this.noti = noti;
    }
    String processPayment(String idempotencyKey, String accountId, long amount) {
        if (accountId == null || accountId.isBlank()) throw new IllegalArgumentException("tài khoản không được để trống");
        if (amount <= 0) throw new IllegalArgumentException("số tiền phải lớn hơn 0");
        Payment existing = repo.findByIdempotencyKey(idempotencyKey);
        if (existing != null) return existing.id;
        String id = "TXN-" + (++counter);
        Payment payment = new Payment(id, idempotencyKey, accountId, amount, "COMPLETED");
        if (!repo.save(payment)) throw new IllegalStateException("lưu thanh toán thất bại");
        noti.notify(accountId, "Thanh toán " + id + " số tiền " + amount + " đã hoàn tất");
        return id;
    }
}`,
        hints: [
          'Trong {{processPayment}}, kiểm tra tài khoản và số tiền trước, mới tìm khóa idempotency; nếu đã có thì trả về mã cũ, không trừ lại.',
          'Mã giao dịch TXN-<số> với bộ đếm tăng từ 1; mỗi giao dịch nhận mã khác nhau.',
          'Không sửa interface {{PaymentRepository}} hoặc {{NotificationPort}}; chỉ hoàn thiện thân method {{processPayment}}.',
        ],
        explain: `Bài tập kiểm tra cách tách domain khỏi adapter trong hexagonal architecture: {{PaymentProcessor}} chỉ biết hai interface {{PaymentRepository}} và {{NotificationPort}}, không biết CSDL hay gateway. Test gắn {{InMemoryPaymentRepository}} và {{FakeNotificationPort}} vào hai port đó, chạy hoàn toàn trong bộ nhớ. Lỗi hay gặp: kiểm tra idempotency trước khi validate input (lưu dữ liệu lỗi), hoặc quên kiểm tra khóa idempotency khiến retry trừ tiền hai lần. Domain tự tạo mã giao dịch bằng bộ đếm, không cần database sinh ID.`,
      },
    ],
    check: [
      {
        q: 'Trong Hexagonal architecture, thành phần nào BẮT BUỘC phải implement port do domain định nghĩa?',
        options: [
          'Domain entity',
          'Adapter',
          'CSDL',
          'Spring Boot',
        ],
        answer: 1,
        explain: 'Adapter (controller, consumer, repository) implement port của domain; domain không biết adapter tồn tại.',
      },
      {
        q: 'Tại sao kiểm thử domain trong Hexagonal không cần khởi CSDL hay gọi gateway thật?',
        options: [
          'Vì domain dùng SQL trực tiếp',
          'Vì domain gọi port xuất, và test cung cấp adapter giả trong bộ nhớ',
          'Vì Spring tự khởi CSDL trong test',
          'Vì domain không lưu dữ liệu',
        ],
        answer: 1,
        explain: 'Domain chỉ phụ thuộc interface port; test gắn InMemoryPaymentRepository vào port, chạy hoàn toàn trong bộ nhớ.',
      },
      {
        q: 'Khóa idempotency trong hệ thống thanh toán dùng để làm gì?',
        options: [
          'Mã hóa thông tin thẻ crédito',
          'Ngăn trừ tiền hai lần khi client retry cùng một yêu cầu',
          'Tăng tốc độ gọi gateway',
          'Giảm số lượng giao dịch trong CSDL',
        ],
        answer: 1,
        explain: 'Cùng khóa idempotency xử lý một lần, trả về kết quả đã lưu; khác khóa là giao dịch mới.',
      },
    ],
    related: ['architecture-001', 'design-016', 'core-001'],
    tags: ['hexagonal-architecture', 'idempotency', 'payment', 'adapter', 'dependency-inversion'],
  },
  {
    id: 'lesson-architecture-018',
    track: 'architecture',
    order: 18,
    title: 'Event sourcing nhiều tài khoản: chuỗi sự kiện toàn cục, phục hồi theo thời điểm, kiểm soát phiên bản',
    level: 'senior',
    minutes: 40,
    goals: [
      'Nêu được sự kiện là nguồn sự thật bất biến, mỗi sự kiện có số thứ tự toàn cục (global sequence)',
      'Dựng lại số dư nhiều tài khoản bằng replay, phục hồi trạng thái vào một thời điểm (point-in-time)',
      'Áp dụng kiểm soát phiên bản lạc quan: ghi sự kiện chỉ khi version khớp, ngăn hai request cùng lúc ghi đè nhau',
    ],
    body: `**Tóm tắt:** Event sourcing mở rộng từ một tài khoản sang nhiều tài khoản. Mỗi sự kiện lưu vào event store kèm số thứ tự toàn cục (global sequence) tăng dần, không bao giờ sửa hoặc xóa. Số dư tài khoản là dữ liệu phái sinh, tính bằng replay tất cả sự kiện của tài khoản đó, hoặc bắt đầu từ snapshot gần nhất rồi replay sự kiện mới hơn. Có thể phục hồi số dư vào một thời điểm trong quá khứ bằng dừng replay ở sự kiện trước thời điểm đó. Để ngăn hai request cùng lúc cập nhật cùng một tài khoản, mỗi tài khoản giữ version; ghi sự kiện chỉ được khi version của yêu cầu khớp version hiện tại (optimistic concurrency), không ném thì từ chối.

### Vấn đề khi lưu chỉ số dư (CRUD) thay vì sự kiện
Một ví điện tử chỉ lưu cột balance trong CSDL. Hai giao dịch cùng lúc: A nạp 100 và B rút 70 từ cùng tài khoản. Hai request đọc balance = 500, mỗi request tính toán riêng, ghi lại 600 và 430 → một giao dịch bị mất, số dú sai, khó khôi phục vì không có lịch sử. Không biết tài khoản có bao nhiêu vào lúc 14:00 hôm qua, không biết ai thay đổi lần cuối.

Event sourcing giải quyết: mỗi thay đổi là một sự kiện bất biến (DEPOSIT, WITHDRAWAL), lưu theo thứ tự, có global sequence. Số dú luôn tính lại từ sự kiện, không bao giờ bị mất.

### Các thành phần
| Thành phần | Vai trò |
|---|---|
| AccountEvent | Một sự kiện: globalSeq, accountId, type, amount, version |
| EventStore | Lưu danh sách sự kiện, gán globalSeq, kiểm soát version, tính số dú |
| Snapshot | Bản tắt số dú mỗi N sự kiện của một tài khoản, dùng để replay nhanh hơn |

### Mã sự kiện và cửa hàng sự kiện
Mỗi sự kiện mang số thứ tự toàn cục và version của tài khoản:

~~~java
class AccountEvent {
    final int globalSeq;
    final String accountId;
    final String type;
    final long amount;
    final int version;
    AccountEvent(int globalSeq, String accountId, String type, long amount, int version) {
        this.globalSeq = globalSeq; this.accountId = accountId; this.type = type; this.amount = amount; this.version = version;
    }
}

class EventStore {
    private final int snapshotEvery;
    private final List<AccountEvent> events = new ArrayList<>();
    private final Map<String, Integer> version = new HashMap<>();
    private final Map<String, Snapshot> snapshots = new HashMap<>();
    private int nextGlobalSeq = 1;

    EventStore(int snapshotEvery) { this.snapshotEvery = snapshotEvery; }

    void record(String accountId, String type, long amount, int expectedVersion) {
        if (accountId == null || accountId.isEmpty()) throw new IllegalArgumentException("tài khoản không được để trống");
        if (!type.equals("DEPOSIT") && !type.equals("WITHDRAWAL")) throw new IllegalArgumentException("loại sự kiện không hợp lệ");
        int cur = version.getOrDefault(accountId, 0);
        if (expectedVersion >= 0 && expectedVersion != cur) throw new IllegalStateException("xung đột phiên bản, tài khoản đã được cập nhật bởi request khác");
        int seq = nextGlobalSeq++;
        events.add(new AccountEvent(seq, accountId, type, amount, cur + 1));
        version.put(accountId, cur + 1);
        int cnt = 0;
        for (AccountEvent e : events) if (e.accountId.equals(accountId)) cnt++;
        if (snapshotEvery > 0 && cnt % snapshotEvery == 0) {
            snapshots.put(accountId, new Snapshot(accountId, seq, balance(accountId)));
        }
    }

    long balance(String accountId) {
        Snapshot snap = snapshots.get(accountId);
        long bal = snap == null ? 0 : snap.balance;
        int from = snap == null ? 0 : snap.globalSeq;
        for (AccountEvent e : events) {
            if (!e.accountId.equals(accountId)) continue;
            if (e.globalSeq <= from) continue;
            bal = "DEPOSIT".equals(e.type) ? bal + e.amount : bal - e.amount;
        }
        return bal;
    }

    long balanceAsOf(String accountId, int upToGlobalSeq) {
        long bal = 0;
        for (AccountEvent e : events) {
            if (!e.accountId.equals(accountId)) continue;
            if (e.globalSeq > upToGlobalSeq) break;
            bal = "DEPOSIT".equals(e.type) ? bal + e.amount : bal - e.amount;
        }
        return bal;
    }
}

class Snapshot {
    final String accountId;
    final int globalSeq;
    final long balance;
    Snapshot(String accountId, int globalSeq, long balance) {
        this.accountId = accountId; this.globalSeq = globalSeq; this.balance = balance;
    }
}
~~~

EventStore lưu sự kiện theo thứ tự toàn cục. {{record}} kiểm tra version: nếu expectedVersion khác version hiện tại của tài khoản → ném IllegalStateException, ngăn ghi đè. Nếu hợp lệ: gán globalSeq mới, thêm sự kiện, tăng version. Mỗi {{snapshotEvery}} sự kiện của tài khoản lưu một {{Snapshot}}. {{balance}} replay từ snapshot (mặc định 0) cộng các sự kiện mới hơn. {{balanceAsOf(accountId, upToGlobalSeq)}} chỉ cộng sự kiện có globalSeq <= upToGlobalSeq, cho phép xem số dú vào bất kỳ thời điểm nào trong quá khứ.

### Ví dụ dòng thời gian sự kiện
Hai giao dịch đối với tài khoản A:
- globalSeq 1: DEPOSIT A 100, version A = 1
- globalSeq 2: DEPOSIT B 200, version B = 1
- globalSeq 3: WITHDRAWAL A 30, version A = 2

Số dú A = 100 − 30 = 70, số dú B = 200. Sự kiện của A không trộn với B. Nếu muốn xem số dú A sau globalSeq 1 (trước khi rút), gọi balanceAsOf("A", 1) → 100.

~~~flow
title: Event sourcing: ghi sự kiện, cập nhật version, lưu snapshot
dir: TB
client[Client] -> store[EventStore]
store -> events[Danh sách sự kiện]
store -> ver[Version tài khoản]
store -> snap[Snapshot]
~~~

### Kiểm soát phiên bản lạc quan (optimistic concurrency)
Hai request cùng cập nhật tài khoản A:
- Request 1 đọc version A = 1, gửi record(..., expectedVersion = 1) → ghi thành công, version A = 2.
- Request 2 đọc version A = 1 (cũ), gửi record(..., expectedVersion = 1) → version hiện tại đã là 2 ≠ 1 → ném IllegalStateException, request 2 phải đọc lại số dú mới và thử lại.

Đây là cách ngăn mất dữ liệu khi nhiều client cùng sửa một tài khoản, không cần khóa CSDL nặng nề.

### Ví dụ doanh nghiệp
Một hệ thống ví điện tử xử lý 200.000 giao dịch/ngày. Ban đầu chỉ lưu cột balance, hai giao dịch đồng thời gây mất một giao dịch, hỗ trợ phải hoàn tay tốn 45 phút mỗi trường hợp. Sau khi chuyển event sourcing: mỗi giao dịch là sự kiện có globalSeq, số dú tính bằng replay, kiểm soát version ngăn ghi đè. Tỷ lệ mất giao dịch giảm xuống 0. Khi cần điều tra sự cố, admin gọi balanceAsOf(tài khoản, globalSeq trước sự cố) để xem chính xác số dú vào thời điểm đó, không cần phụ thuộc bản sao CSDL. Snapshot mỗi 5 sự kiện giúp rebuild số dú nhanh, không phải replay hàng nghìn sự kiện từ đầu.

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Event sourcing khác CRUD truyền thống ở điểm nào?". Trả lời senior: CRUD lưu trạng thái hiện tại, cập nhật chéo ghi đè, mất lịch sử; event sourcing lưu sự kiện bất biến, trạng thái tính bằng replay, có đầy đủ lịch sử và khôi phục thời điểm. Khi được hỏi "snapshot mỗi N sự kiện trade-off gì", trả lời: snapshot làm rebuild nhanh hơn nhưng phải lưu thêm dữ liệu và đảm bảo snapshot và sự kiện nhất quán. Về optimistic concurrency: version tăng mỗi sự kiện, ghi chỉ khi version khớp, ngăn hai request cùng lúc thay đổi cùng tổng hợp.

> Senior tip: Event sourcing phù hợp với miền có lịch sử quan trọng (thanh toán, kho hàng, điểm thưởng), không phải mọi module. Global sequence đơn tăng dần dễ bị điểm nóng khi ghi nhiều; trên hệ thống lớn thường dùng partition theo tài khoản hoặc event-store chuyên dụng (ví dụ Kafka, EventStoreDB). Snapshot nên lưu song song với sự kiện và luôn có thể rebuild lại từ sự kiện nếu snapshot hỏng.`,
    exercises: [
      {
        title: 'EventStore rebuild số dư nhiều tài khoản, phục hồi theo thời điểm, kiểm soát phiên bản',
        prompt: `Hoàn thiện class {{EventStore}}. Nó nhận {{snapshotEvery}} qua constructor, rồi implement:

- {{record(String accountId, String type, long amount, int expectedVersion)}}: nếu expectedVersion >= 0 và khác version hiện tại của tài khoản, ném {{IllegalStateException}}. Nếu hợp lệ: gán globalSeq mới, thêm sự kiện, tăng version tài khoản, lưu snapshot mỗi {{snapshotEvery}} sự kiện của tài khoản đó.
- {{balance(String accountId)}}: replay tất cả sự kiện của tài khoản (hoặc từ snapshot) trả về số dú.
- {{balanceAsOf(String accountId, int upToGlobalSeq)}}: chỉ cộng sự kiện có globalSeq <= upToGlobalSeq, trả về số dú tại thời điểm đó.
- Không sửa class {{AccountEvent}}.`,
        starter: `class AccountEvent {
    final int globalSeq;
    final String accountId;
    final String type;
    final long amount;
    final int version;
    AccountEvent(int globalSeq, String accountId, String type, long amount, int version) {
        this.globalSeq = globalSeq; this.accountId = accountId; this.type = type; this.amount = amount; this.version = version;
    }
}

class Snapshot {
    final String accountId;
    final int globalSeq;
    final long balance;
    Snapshot(String accountId, int globalSeq, long balance) {
        this.accountId = accountId; this.globalSeq = globalSeq; this.balance = balance;
    }
}

class EventStore {
    private final int snapshotEvery;
    private final List<AccountEvent> events = new ArrayList<>();
    private final Map<String, Integer> version = new HashMap<>();
    private final Map<String, Snapshot> snapshots = new HashMap<>();
    private int nextGlobalSeq = 1;

    EventStore(int snapshotEvery) { this.snapshotEvery = snapshotEvery; }

    void record(String accountId, String type, long amount, int expectedVersion) {
        throw new UnsupportedOperationException("TODO");
    }

    long balance(String accountId) {
        throw new UnsupportedOperationException("TODO");
    }

    long balanceAsOf(String accountId, int upToGlobalSeq) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
        tests: `public class Main {
    static int p = 0, n = 0;
    static void check(String name, boolean ok) {
        n++; if (ok) { p++; System.out.println("PASS " + name); } else System.out.println("FAIL " + name);
    }
    public static void main(String[] args) {
        EventStore store = new EventStore(3);

        store.record("A", "DEPOSIT", 100, -1);
        check("A nap 100", store.balance("A") == 100);

        store.record("A", "WITHDRAWAL", 30, -1);
        check("A rut 30", store.balance("A") == 70);

        store.record("B", "DEPOSIT", 200, -1);
        check("B nap 200", store.balance("B") == 200);
        check("A khong bi thay doi", store.balance("A") == 70);

        check("xem so du A sau globalSeq 1", store.balanceAsOf("A", 1) == 100);

        boolean threw = false;
        try { store.record("A", "DEPOSIT", 50, 1); } catch (IllegalStateException e) { threw = true; }
        check("version khop bi tu choi", threw);
        check("A van con 70 sau tu choi", store.balance("A") == 70);

        store.record("A", "DEPOSIT", 40, 2);
        check("A nap them 40", store.balance("A") == 110);

        System.out.println("RESULT " + p + "/" + n);
    }
}`,
        reference: `class AccountEvent {
    final int globalSeq;
    final String accountId;
    final String type;
    final long amount;
    final int version;
    AccountEvent(int globalSeq, String accountId, String type, long amount, int version) {
        this.globalSeq = globalSeq; this.accountId = accountId; this.type = type; this.amount = amount; this.version = version;
    }
}

class Snapshot {
    final String accountId;
    final int globalSeq;
    final long balance;
    Snapshot(String accountId, int globalSeq, long balance) {
        this.accountId = accountId; this.globalSeq = globalSeq; this.balance = balance;
    }
}

class EventStore {
    private final int snapshotEvery;
    private final List<AccountEvent> events = new ArrayList<>();
    private final Map<String, Integer> version = new HashMap<>();
    private final Map<String, Snapshot> snapshots = new HashMap<>();
    private int nextGlobalSeq = 1;

    EventStore(int snapshotEvery) { this.snapshotEvery = snapshotEvery; }

    void record(String accountId, String type, long amount, int expectedVersion) {
        if (accountId == null || accountId.isEmpty()) throw new IllegalArgumentException("tài khoản không được để trống");
        if (!type.equals("DEPOSIT") && !type.equals("WITHDRAWAL")) throw new IllegalArgumentException("loại sự kiện không hợp lệ");
        int cur = version.getOrDefault(accountId, 0);
        if (expectedVersion >= 0 && expectedVersion != cur) throw new IllegalStateException("xung đột phiên bản, tài khoản đã được cập nhật bởi request khác");
        int seq = nextGlobalSeq++;
        events.add(new AccountEvent(seq, accountId, type, amount, cur + 1));
        version.put(accountId, cur + 1);
        int cnt = 0;
        for (AccountEvent e : events) if (e.accountId.equals(accountId)) cnt++;
        if (snapshotEvery > 0 && cnt % snapshotEvery == 0) {
            snapshots.put(accountId, new Snapshot(accountId, seq, balance(accountId)));
        }
    }

    long balance(String accountId) {
        Snapshot snap = snapshots.get(accountId);
        long bal = snap == null ? 0 : snap.balance;
        int from = snap == null ? 0 : snap.globalSeq;
        for (AccountEvent e : events) {
            if (!e.accountId.equals(accountId)) continue;
            if (e.globalSeq <= from) continue;
            bal = "DEPOSIT".equals(e.type) ? bal + e.amount : bal - e.amount;
        }
        return bal;
    }

    long balanceAsOf(String accountId, int upToGlobalSeq) {
        long bal = 0;
        for (AccountEvent e : events) {
            if (!e.accountId.equals(accountId)) continue;
            if (e.globalSeq > upToGlobalSeq) break;
            bal = "DEPOSIT".equals(e.type) ? bal + e.amount : bal - e.amount;
        }
        return bal;
    }
}`,
        hints: [
          'Trong {{record}}, kiểm tra version trước: nếu expectedVersion >= 0 và khác version hiện tại thì ném {{IllegalStateException}}. Mới tiếp theo mới gán globalSeq, thêm sự kiện, tăng version.',
          '{{balance}} bắt đầu từ số dú snapshot (mặc định 0), bỏ qua sự kiện có globalSeq nhỏ hơn hoặc bằng globalSeq của snapshot.',
          '{{balanceAsOf}} chỉ cộng sự kiện có globalSeq <= upToGlobalSeq, sự kiện của tài khoản khác bị bỏ qua.',
        ],
        explain: `Bài tập kiểm tra event sourcing nhiều tài khoản: {{EventStore}} lưu sự kiện có globalSeq toàn cục, tính số dú bằng replay. {{balanceAsOf}} cho phép xem số dú vào bất kỳ thời điểm nào bằng dừng replay ở globalSeq đã chọn. Kiểm soát version lạc quan ngăn hai request cùng lúc ghi đè số dú của cùng một tài khoản. Lỗi hay gặp: quên kiểm tra version (mất dữ liệu khi concurrent), replay sự kiện của tài khoản khác vào số dú của tài khoản hiện tại, hoặc không dừng ở upToGlobalSeq trong balanceAsOf.`,
      },
    ],
    check: [
      {
        q: 'Trong event sourcing, số dú tài khoản được tính ra sao?',
        options: [
          'Lưu sẵn vào cột balance và đọc trực tiếp',
          'Replay tất cả sự kiện của tài khoản, hoặc từ snapshot cộng sự kiện sau snapshot',
          'Tính trung bình các giao dịch tháng trước',
          'Lấy từ cache của event store',
        ],
        answer: 1,
        explain: 'Số dú là dữ liệu phái sinh, tính bằng tổng các sự kiện DEPOSIT/WITHDRAWAL; snapshot chỉ là bản tắt để replay nhanh hơn.',
      },
      {
        q: 'Số thứ tự toàn cục (global sequence) trong event sourcing dùng để làm gì?',
        options: [
          'Mã hóa sự kiện',
          'Thứ tự sự kiện trên toàn hệ thống, dùng để phục hồi số dú vào một thời điểm (balanceAsOf)',
          'Giảm số lượng sự kiện',
          'Thay thế snapshot',
        ],
        answer: 1,
        explain: 'GlobalSeq ghi thứ tự sự kiện trên toàn hệ thống; balanceAsOf chỉ cộng sự kiện có globalSeq <= thời điểm chọn.',
      },
      {
        q: 'Kiểm soát phiên bản lạc quan (optimistic concurrency) trong event sourcing ngăn việc gì?',
        options: [
          'Hai request cùng lúc cập nhật cùng một tài khoản ghi đè lẫn nhau, làm mất dữ liệu',
          'Sự kiện bị xóa nhầm',
          'Snapshot hỏng',
          'Global sequence trùng',
        ],
        answer: 1,
        explain: 'Mỗi tài khoản giữ version; ghi chỉ khi version yêu cầu khớp version hiện tại, khác ném IllegalStateException.',
      },
    ],
    related: ['architecture-001', 'design-016', 'core-001'],
  tags: ['event-sourcing', 'multi-account', 'global-sequence', 'point-in-time', 'optimistic-concurrency', 'snapshot'],
},
{
  id: 'lesson-architecture-019',
  track: 'architecture',
  order: 19,
  title: 'Hexagonal architecture: domain ném exception nghiệp vụ, REST adapter giả ánh xạ mã HTTP, đổi repository không sửa domain',
  level: 'senior',
  minutes: 35,
  goals: [
    'Nêu được ba lớp Hexagonal: domain, port, adapter; domain không biết Spring, CSDL hay HTTP',
    'Viết domain ném exception nghiệp vụ (tài khoản không tồn tại, số dư không đủ) và inbound adapter ánh xạ exception thành mã HTTP (201, 400, 404, 409)',
    'Thử đổi repository adapter (in-memory thành một adapter giả mô phỏng gọi dịch vụ khác) mà không sửa code domain',
  ],
  body: `**Tóm tắt:** Hexagonal architecture (kiến trúc lục giác, còn gọi ports & adapters — cổng và bộ chuyển đổi) đặt lõi nghiệp vụ ở chính giữa. Domain tự định nghĩa các port (cổng — interface) mà nó cần; các adapter bên ngoài (controller REST, repository CSDL, gửi thông báo) phải implement port đó. Domain không biết PostgreSQL hay SMTP tồn tại, nên kiểm thử nghiệp vụ chỉ cần adapter giả trong bộ nhớ, không khởi CSDL và không gọi dịch vụ thật. Bài viết thêm hai điểm thực tế: domain ném exception nghiệp vụ (lỗi nghiệp vụ, ví dụ tài khoản không tồn tại hoặc số dư không đủ), và inbound adapter (adapter vào — REST controller giả) ánh xạ exception đó thành mã HTTP thích hợp (201 tạo thành công, 400 yêu cầu sai, 404 không tìm thấy, 409 xung đột). Cuối bài cho thấy có thể đổi repository adapter mà không sửa code domain, nhờ nguyên tắc Open/Closed.

### Vấn đề khi domain dính chặt vào kỹ thuật
Code thường gặp: service rút tiền mở kết nối JDBC, viết SQL hard-coded, gọi trực tiếp gateway thanh toán, cùng lúc kiểm tra quy tắc nghiệp vụ. **Domain** (lõi nghiệp vụ — phần chứa quy tắc kinh doanh, ví dụ "không được rút nhiều hơn số dư hiện có") bị trộn lẫn với chi tiết kỹ thuật (cột trong bảng CSDL, mã HTTP, endpoint gateway). Hậu quả: kiểm thử một quy tắc rút tiền phải khởi CSDL, chờ kết nối, dọn bảng sau mỗi test → chậm, dễ lỗi flaky (thử lại thì kết quả khác do môi trường). Hexagonal giải quyết bằng nguyên tắc: domain không phụ thuộc vào gì ngoài chính nó; adapter phụ thuộc vào domain, không ngược lại.

### Ba thành phần Hexagonal
| Thành phần | Vai trò | Phụ thuộc vào |
|---|---|---|
| Domain | Entity (tài khoản, giao dịch), service nghiệp vụ, quy tắc kiểm tra | Không phụ thuộc adapter |
| Port | Interface do domain định nghĩa (cổng nhập, cổng xuất) | Không phụ thuộc ai |
| Adapter | REST controller, repository CSDL, gửi thông báo | Implement port của domain |

Cổng xuất (outbound port) là interface domain cần để đối diện thế giới bên ngoài: ví dụ {{WalletRepository}} tìm/lưu số dư và {{NotificationPort}} gửi thông báo. Domain gọi port; adapter phải implement. Cổng nhập (inbound port) là interface adapter gọi vào domain, ví dụ phương thức {{withdraw}} của {{WalletService}}.

### Domain thuần Java, không Spring, không JDBC
Domain chỉ chứa class thuần Java và interface port:

~~~java
class Response {
    final int status;
    final String body;
    Response(int status, String body) { this.status = status; this.body = body; }
}

class AccountNotFoundException extends RuntimeException {
    AccountNotFoundException(String message) { super(message); }
}

class InsufficientFundsException extends RuntimeException {
    InsufficientFundsException(String message) { super(message); }
}

interface WalletRepository {
    Long findBalance(String accountId);
    void save(String accountId, long balance);
}

interface NotificationPort {
    void notify(String accountId, String message);
}

class WalletService {
    private final WalletRepository repo;
    private final NotificationPort noti;
    private long counter = 0;
    WalletService(WalletRepository repo, NotificationPort noti) {
        this.repo = repo; this.noti = noti;
    }
    String withdraw(String accountId, long amount) {
        if (accountId == null || accountId.isBlank()) throw new IllegalArgumentException("tai khoan khong duoc de trong");
        if (amount <= 0) throw new IllegalArgumentException("so tien phai lon hon 0");
        Long balance = repo.findBalance(accountId);
        if (balance == null) throw new AccountNotFoundException("khong tim thay tai khoan " + accountId);
        if (balance < amount) throw new InsufficientFundsException("so du khong du de rut " + amount);
        long newBalance = balance - amount;
        repo.save(accountId, newBalance);
        String id = "TXN-" + (++counter);
        noti.notify(accountId, "Rut tien " + amount + " thanh cong, ma giao dich " + id);
        return id;
    }
}
~~~

**Exception** (ngoại lí) là sự kiện lỗi làm chương trình ngưng luồng bình thường nếu không được bắt. Domain ném ba loại: {{IllegalArgumentException}} (dữ liệu đầu vào sai), {{AccountNotFoundException}} (tài khoản không tồn tại), {{InsufficientFundsException}} (số dư không đủ). Domain không tạo mã HTTP — nó chỉ ném exception, để adapter quyết định mã HTTP phù hợp.

### Inbound adapter ánh xạ exception thành mã HTTP
**Mã HTTP** (mã trạng thái HTTP) là số cho ứng dụng gọi biết yêu cầu thành công hay thất bại: 201 tạo thành công, 400 yêu cầu sai, 404 không tìm thấy, 409 xung đột (ví dụ số dư không đủ). Controller (inbound adapter) bắt exception của domain và trả về mã tương ứng:

~~~java
class WalletController {
    private final WalletService svc;
    WalletController(WalletService svc) { this.svc = svc; }
    Response withdraw(String accountId, long amount) {
        try {
            String id = svc.withdraw(accountId, amount);
            return new Response(201, id);
        } catch (IllegalArgumentException e) {
            return new Response(400, e.getMessage());
        } catch (AccountNotFoundException e) {
            return new Response(404, e.getMessage());
        } catch (InsufficientFundsException e) {
            return new Response(409, e.getMessage());
        }
    }
}
~~~

Sơ đồ luồng dưới đây cho thấy request đi qua inbound adapter, domain dùng port xuất, adapter cụ thể implement port:

~~~text
Khach hang -> REST controller (inbound adapter)
Controller -> WalletService (domain: withdraw)
WalletService -> WalletRepository (port xuat)
WalletRepository -> InMemoryWalletRepository (adapter xuat)
WalletService -> NotificationPort (port xuat)
NotificationPort -> FakeNotificationPort (adapter xuat)
~~~

Lưu ý: **domain không ném mã HTTP**, vì domain không biết HTTP tồn tại. Việc chọn 400 hay 409 thuộc vai trò của controller, giúp domain dùng chung cho REST, Kafka consumer hay CLI test không đổi code.

### Thay adapter không sửa domain (Open/Closed)
Nguyên tắc Open/Closed (OCP): phần mềm mở rộng được bằng cách thêm code mới, không phải sửa code cũ. Vì domain chỉ phụ thuộc interface {{WalletRepository}}, ta có thể viết một adapter khác (ví dụ {{RemoteWalletRepository}} mô phỏng gọi dịch vụ từ xa) và gắn vào cùng một {{WalletService}} — domain không đổi một dòng. Điều này cũng giúp kiểm thử: test domain bằng in-memory adapter chạy trong vài mili-giây, không khởi CSDL.

### Ví dụ doanh nghiệp
Một ví điện tử xử lý 150.000 giao dịch mỗi ngày. Ban đầu team viết PaymentProcessor gọi gateway và JDBC trực tiếp; sau sự cố mạng, client gửi lại yêu cầu, service rút tiền hai lần, mỗi trường hợp phát hiện phải hoàn tiền thủ công tốn 30 phút. Sau khi refactor Hexagonal: domain kiểm tra số dư và ném exception, controller ánh xạ thành mã HTTP, repository adapter được test riêng. Kiểm thử domain bằng in-memory adapter chạy 30 test trong 200 ms thay vì 8 giây khi khởi CSDL. Khi công ty đổi gateway thanh toán, team chỉ viết adapter mới implement port, không chạm vào domain.

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Hexagonal khác layered architecture (trở lớp controller-service-repository) ở điểm nào?". Trả lời senior: layered vẫn có service phụ thuộc trực tiếp class repository (chỉ đơn phương xuống dưới); Hexagonal đảo ngược: domain định nghĩa port, adapter phải tuân theo port của domain — domain không biết adapter tồn tại. Khi được hỏi "sao tốn công viết interface cho một triển khai duy nhất", câu trả lời là chính việc đó cho phép kiểm thử domain bằng adapter giả và thay đổi công nghệ bên ngoài mà không đụng domain.

> Senior tip: Tôi chỉ đánh giá port là xứng đáng khi có ít nhất hai adapter có thể implement nó (ví dụ repository thật và in-memory test, hoặc hai gateway thanh toán khác nhau). Nếu chỉ có một adapter, port vẫn có ích về kiểm thử nhưng hãy cân nhắc kích thước team. Với module nhỏ, một class service thuần Java đã đủ; Hexagonal nhất thiết khi quy tắc nghiệp vụ phức tạp và cần kiểm thử độc lập với CSDL.`,
  exercises: [
    {
      title: 'WalletService rút tiền qua hai port, controller ánh xạ mã HTTP',
      prompt: `Hoàn thiện class {{WalletService}} và class {{WalletController}}.

{{WalletService}} nhận {{WalletRepository}} (tìm/lưu số dư) và {{NotificationPort}} (gửi thông báo) qua constructor, rồi implement {{withdraw(String accountId, long amount)}}:
- Nếu tài khoản null hoặc chuỗi trống, ném {{IllegalArgumentException}}.
- Nếu số tiền <= 0, ném {{IllegalArgumentException}}.
- Nếu {{repo.findBalance(accountId)}} trả về null (tài khoản không tồn tại), ném {{AccountNotFoundException}}.
- Nếu số dư ít hơn số tiền rút, ném {{InsufficientFundsException}}.
- Nếu hợp lệ: trừ số tiền, lưu qua {{repo.save}}, gửi thông báo qua {{noti.notify}}, trả về mã giao dịch {{TXN-<số>}} với số tăng từ 1.

{{WalletController.withdraw(String accountId, long amount)}} gọi {{svc.withdraw}} và trả về {{Response}}:
- Thành công → status 201, body là mã giao dịch.
- {{IllegalArgumentException}} → status 400.
- {{AccountNotFoundException}} → status 404.
- {{InsufficientFundsException}} → status 409.
Không sửa interface {{WalletRepository}} hoặc {{NotificationPort}}.`,
      starter: `class Response {
    final int status;
    final String body;
    Response(int status, String body) { this.status = status; this.body = body; }
}

class AccountNotFoundException extends RuntimeException {
    AccountNotFoundException(String message) { super(message); }
}

class InsufficientFundsException extends RuntimeException {
    InsufficientFundsException(String message) { super(message); }
}

interface WalletRepository {
    Long findBalance(String accountId);
    void save(String accountId, long balance);
}

interface NotificationPort {
    void notify(String accountId, String message);
}

class WalletService {
    private final WalletRepository repo;
    private final NotificationPort noti;
    private long counter = 0;
    WalletService(WalletRepository repo, NotificationPort noti) {
        this.repo = repo; this.noti = noti;
    }
    String withdraw(String accountId, long amount) {
        throw new UnsupportedOperationException("TODO");
    }
}

class WalletController {
    private final WalletService svc;
    WalletController(WalletService svc) { this.svc = svc; }
    Response withdraw(String accountId, long amount) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int p = 0, n = 0;
    static void check(String name, boolean ok) {
        n++; if (ok) { p++; System.out.println("PASS " + name); } else System.out.println("FAIL " + name);
    }
    static class InMemoryWalletRepository implements WalletRepository {
        private final java.util.Map<String, Long> balances = new java.util.HashMap<>();
        public Long findBalance(String accountId) { return balances.get(accountId); }
        public void save(String accountId, long balance) { balances.put(accountId, balance); }
    }
    static class FakeNotificationPort implements NotificationPort {
        final java.util.List<String> sent = new java.util.ArrayList<>();
        public void notify(String accountId, String message) { sent.add(message); }
    }
    static class RemoteWalletRepository implements WalletRepository {
        int callCount = 0;
        private final java.util.Map<String, Long> balances = new java.util.HashMap<>();
        public Long findBalance(String accountId) { callCount++; return balances.get(accountId); }
        public void save(String accountId, long balance) { callCount++; balances.put(accountId, balance); }
    }
    public static void main(String[] args) {
        InMemoryWalletRepository repo = new InMemoryWalletRepository();
        repo.save("A", 1000L);
        FakeNotificationPort noti = new FakeNotificationPort();
        WalletService svc = new WalletService(repo, noti);
        WalletController ctrl = new WalletController(svc);

        Response r1 = ctrl.withdraw("A", 300);
        check("rut thanh tra 201", r1.status == 201 && r1.body.startsWith("TXN-") && repo.findBalance("A") == 700L && noti.sent.size() == 1);

        Response r2 = ctrl.withdraw("A", 0);
        check("so tien khong hop tra 400", r2.status == 400 && repo.findBalance("A") == 700L && noti.sent.size() == 1);

        Response r3 = ctrl.withdraw("KHONG-TON-TAI", 100);
        check("tai khoan khong ton tai tra 404", r3.status == 404 && noti.sent.size() == 1);

        Response r4 = ctrl.withdraw("A", 9999);
        check("so du khong du tra 409", r4.status == 409 && repo.findBalance("A") == 700L && noti.sent.size() == 1);

        Response r5 = ctrl.withdraw(null, 100);
        check("tai khoan null tra 400", r5.status == 400 && noti.sent.size() == 1);

        RemoteWalletRepository repo2 = new RemoteWalletRepository();
        repo2.save("B", 500L);
        WalletService svc2 = new WalletService(repo2, noti);
        WalletController ctrl2 = new WalletController(svc2);
        Response r6 = ctrl2.withdraw("B", 200);
        check("doi adapter van chay", r6.status == 201 && repo2.findBalance("B") == 300L);

        System.out.println("RESULT " + p + "/" + n);
    }
}`,
      reference: `class Response {
    final int status;
    final String body;
    Response(int status, String body) { this.status = status; this.body = body; }
}

class AccountNotFoundException extends RuntimeException {
    AccountNotFoundException(String message) { super(message); }
}

class InsufficientFundsException extends RuntimeException {
    InsufficientFundsException(String message) { super(message); }
}

interface WalletRepository {
    Long findBalance(String accountId);
    void save(String accountId, long balance);
}

interface NotificationPort {
    void notify(String accountId, String message);
}

class WalletService {
    private final WalletRepository repo;
    private final NotificationPort noti;
    private long counter = 0;
    WalletService(WalletRepository repo, NotificationPort noti) {
        this.repo = repo; this.noti = noti;
    }
    String withdraw(String accountId, long amount) {
        if (accountId == null || accountId.isBlank()) throw new IllegalArgumentException("tai khoan khong duoc de trong");
        if (amount <= 0) throw new IllegalArgumentException("so tien phai lon hon 0");
        Long balance = repo.findBalance(accountId);
        if (balance == null) throw new AccountNotFoundException("khong tim thay tai khoan " + accountId);
        if (balance < amount) throw new InsufficientFundsException("so du khong du de rut " + amount);
        long newBalance = balance - amount;
        repo.save(accountId, newBalance);
        String id = "TXN-" + (++counter);
        noti.notify(accountId, "Rut tien " + amount + " thanh cong, ma giao dich " + id);
        return id;
    }
}

class WalletController {
    private final WalletService svc;
    WalletController(WalletService svc) { this.svc = svc; }
    Response withdraw(String accountId, long amount) {
        try {
            String id = svc.withdraw(accountId, amount);
            return new Response(201, id);
        } catch (IllegalArgumentException e) {
            return new Response(400, e.getMessage());
        } catch (AccountNotFoundException e) {
            return new Response(404, e.getMessage());
        } catch (InsufficientFundsException e) {
            return new Response(409, e.getMessage());
        }
    }
}`,
      hints: [
        'Trong {{withdraw}} của {{WalletService}}, kiểm tra tài khoản và số tiền trước, mới tìm số dư qua {{repo.findBalance}}; nếu null thì ném {{AccountNotFoundException}}, nếu ít hơn số tiền rút thì ném {{InsufficientFundsException}}.',
        'Trong {{WalletController.withdraw}}, bắt các exception theo thứ tự: {{IllegalArgumentException}} → 400, {{AccountNotFoundException}} → 404, {{InsufficientFundsException}} → 409, thành công → 201.',
        'Mã giao dịch {{TXN-<số>}} với bộ đếm tăng từ 1; mỗi giao dịch nhận mã khác nhau.',
      ],
      explain: `Bài tập kiểm tra cách tách domain khỏi kỹ thuật trong Hexagonal architecture: {{WalletService}} chỉ biết hai interface {{WalletRepository}} và {{NotificationPort}}, không biết CSDL hay HTTP. Test gắn {{InMemoryWalletRepository}} và {{FakeNotificationPort}} vào hai port, chạy hoàn toàn trong bộ nhớ. Lỗi hay gặp: kiểm tra số dư trước khi validate đầu vào (lưu dữ liệu sai), hoặc để domain tự trả mã HTTP (domain không được biết HTTP). Controller là nơi quyết định mã trạng thái phù hợp. Việc gắn {{RemoteWalletRepository}} thay cho in-memory mà không sửa {{WalletService}} minh họa Open/Closed.`
    },
  ],
  check: [
    {
      q: 'Trong Hexagonal architecture, thành phần nào BẮT BUỘC phải implement port do domain định nghĩa?',
      options: [
        'Domain entity',
        'Adapter',
        'CSDL',
        'Spring Boot',
      ],
      answer: 1,
      explain: 'Adapter (controller, repository) implement port của domain; domain không biết adapter tồn tại.',
    },
    {
      q: 'Vì sao domain ném exception nhưng controller mới ánh xạ thành mã HTTP?',
      options: [
        'Domain không biết HTTP tồn tại, nên chọn mã trạng thái là vai trò của adapter',
        'Mã HTTP ghi vào CSDL nhanh hơn',
        'Domain không được ném exception',
        'Controller không được bắt exception',
      ],
      answer: 0,
      explain: 'Domain chỉ phụ thuộc bản thân nó; nó ném exception nghiệp vụ, còn controller (inbound adapter) quyết định mã HTTP phù hợp cho ứng dụng gọi.',
    },
    {
      q: 'Khi thay repository adapter (in-memory sang adapter gọi dịch vụ khác), code domain phải sửa sao?',
      options: [
        'Sửa phương thức withdraw trong domain',
        'Không cần sửa, vì domain chỉ phụ thuộc interface port',
        'Xoá toàn bộ port',
        'Viết lại class domain',
      ],
      answer: 1,
      explain: 'OCP: thêm adapter mới implement cùng một port, không sửa domain.',
    },
  ],
  related: ['architecture-016'],
  tags: ['hexagonal-architecture', 'ports-adapters', 'exception-to-http', 'dependency-inversion'],
},
{
  id: 'lesson-architecture-020',
  track: 'architecture',
  order: 20,
  title: 'Event sourcing: sự kiện cũ vẫn được replay khi cấu trúc thay đổi (upcasting), snapshot mỗi N sự kiện',
  level: 'senior',
  minutes: 35,
  goals: [
    'Nêu được event sourcing: lưu sự kiện bất biến, số dư tính bằng replay, không sửa hoặc xóa sự kiện cũ',
    'Hiểu upcasting: khi cấu trúc sự kiện thay đổi (thêm trường phí vào sự kiện rút tiền), sự kiện cũ không có trường đó vẫn replay được nhờ bổ sung giá trị mặc định',
    'Snapshot mỗi N sự kiện để rebuild nhanh hơn, không replay từ đầu',
  ],
  body: `**Tóm tắt:** Event sourcing (nguồn sự kiện) không lưu chỉ số dư hiện tại, mà lưu toàn bộ sự kiện (event — bản ghi bất biến mô tả "điều gì đã xảy ra", ví dụ "nạp 100.000") theo thứ tự. Số dư lúc nào cũng được tính lại bằng cách replay (phát lại — chạy lại từ đầu) chuỗi sự kiện đó, hoặc bắt đầu từ snapshot (chân dung — bản sao trạng thái tại một thời điểm) gần nhất rồi chỉ replay sự kiện sau snapshot. Bài viết thêm điểm thực tế: khi cấu trúc sự kiện thay đổi (ví dụ thêm trường phí giao dịch vào sự kiện rút tiền), sự kiện cũ không có trường đó vẫn phải replay được nhờ upcasting (nâng cấp phiên bản — bộ chuyển đổi sự kiện cũ sang cấu trúc mới bằng cách bổ sung giá trị mặc định).

### Vấn đề khi chỉ lưu số dư hiện tại
Một bảng tài khoản thường có cột balance được cập nhật mỗi khi nạp hoặc rút:

~~~text
UPDATE tai_khoan SET balance = balance + 100 WHERE id = 'A';
~~~

Hệ thống chỉ biết số dư hiện tại, không biết tài khoản có bao nhiêu vào lúc 14h hôm qua, hay làm sao khôi phục khi một lệnh rút tiền bị ghi sai. **Event sourcing** giải quyết bằng cách lưu sự kiện làm nguồn sự thật (nguồn dữ liệu được tin cậy nhất, không thể thay đổi sau khi ghi); số dư chỉ là dữ liệu phái sinh (tính lại từ sự kiện khi cần). **Immutable** (bất biến) nghĩa là sự kiện ghi xong không được sửa hoặc xóa — nếu sai, ghi sự kiện mới để đảo ngược. Điều này cũng giúp **audit** (kiểm toán): biết ai thay đổi gì, lúc nào.

### Sự kiện, event store, replay
Mỗi sự kiện mang: {{eventId}} (mã sự kiện duy nhất), {{accountId}} (mã tài khoản), {{type}} (loại: {{DEPOSIT}} nạp, {{WITHDRAWAL}} rút), {{payload}} (dữ liệu chi tiết, ví dụ số tiền), và {{version}} (phiên bản — số thứ tự tăng 1, 2, 3 trên cùng một tài khoản). **Aggregate** (tập hợp gốc — đơn vị nhất quán trong nghiệp vụ, ở đây là một tài khoản ví) gộp mọi sự kiện có cùng {{accountId}}. **Event store** (kho sự kiện — nơi lưu sự kiện theo thứ tự, không sửa/xóa) lưu sự kiện của tất cả tài khoản. **Replay** (phát lại) là chạy lại chuỗi sự kiện của một tài khoản để tính số dư lúc hiện tại.

### Cấu trúc sự kiện thay đổi thì sao? Upcasting
Giả sử hệ thống ban đầu lưu sự kiện rút tiền dưới dạng {{amount=30}} (không có phí). Sau sáu tháng, yêu cầu mới: mỗi lần rút tiền phải ghi thêm phí giao dịch, sự kiện mới thành {{amount=30;fee=5}}. Nếu code mới đọc sự kiện cũ ({{amount=30}}) và cố tìm fee=5 sẽ hiểu sai hoặc bỏ phí. **Upcaster** (bộ nâng cấp phiên bản) giải quyết: khi đọc sự kiện từ store, nếu là {{WITHDRAWAL}} và payload không có {{fee=}}, upcaster bổ sung {{;fee=0}} trước khi áp dụng. Store vẫn giữ bản gốc không đổi; chỉ bản đọc mới được chuyển sang cấu trúc mới.

Code Java thuần cho ví điện tử dùng event sourcing:

~~~java
class RawEvent {
    final int seq;
    final String accountId;
    final String type;
    final String payload;
    RawEvent(int seq, String accountId, String type, String payload) {
        this.seq = seq; this.accountId = accountId; this.type = type; this.payload = payload;
    }
}

class Snapshot {
    final String accountId;
    final int lastSeq;
    final long balance;
    Snapshot(String accountId, int lastSeq, long balance) {
        this.accountId = accountId; this.lastSeq = lastSeq; this.balance = balance;
    }
}

class EventSourcedWallet {
    private final int snapshotEvery;
    private final List<RawEvent> events = new ArrayList<>();
    private final Map<String, Integer> seq = new HashMap<>();
    private final Map<String, Snapshot> snapshots = new HashMap<>();

    EventSourcedWallet(int snapshotEvery) { this.snapshotEvery = snapshotEvery; }

    void record(String accountId, String type, String payload) {
        if (accountId == null || accountId.isEmpty()) throw new IllegalArgumentException("tai khoan khong duoc de trong");
        if (!type.equals("DEPOSIT") && !type.equals("WITHDRAWAL")) throw new IllegalArgumentException("loai su kien khong hop le");
        if (payload == null) throw new IllegalArgumentException("payload khong duoc null");
        int s = seq.getOrDefault(accountId, 0) + 1;
        events.add(new RawEvent(s, accountId, type, payload));
        seq.put(accountId, s);
        int cnt = 0;
        for (RawEvent e : events) if (e.accountId.equals(accountId)) cnt++;
        if (snapshotEvery > 0 && cnt % snapshotEvery == 0) {
            snapshots.put(accountId, new Snapshot(accountId, s, balance(accountId)));
        }
    }

    long balance(String accountId) {
        Snapshot snap = snapshots.get(accountId);
        long bal = snap == null ? 0 : snap.balance;
        int from = snap == null ? 0 : snap.lastSeq;
        for (RawEvent e : events) {
            if (!e.accountId.equals(accountId)) continue;
            if (e.seq <= from) continue;
            String p = upcast(e.type, e.payload);
            long amount = field(p, "amount", 0);
            long fee = field(p, "fee", 0);
            if ("DEPOSIT".equals(e.type)) bal += amount;
            else bal -= amount + fee;
        }
        return bal;
    }

    private static String upcast(String type, String payload) {
        if ("WITHDRAWAL".equals(type) && payload.indexOf("fee=") < 0) {
            return payload + ";fee=0";
        }
        return payload;
    }

    private static long field(String payload, String key, long def) {
        String mark = key + "=";
        int p = payload.indexOf(mark);
        if (p < 0) return def;
        int s = p + mark.length();
        int e = payload.indexOf(';', s);
        if (e < 0) e = payload.length();
        String num = payload.substring(s, e).trim();
        if (num.isEmpty()) return def;
        return Long.parseLong(num);
    }
}
~~~

{{record}} ghi sự kiện mới và tự lưu snapshot khi số sự kiện của tài khoản đạt bội số của {{snapshotEvery}}. {{balance}} lấy số dư từ snapshot gần nhất (mặc định 0), bỏ qua sự kiện đã có trong snapshot, chỉ replay sự kiện mới hơn; mỗi sự kiện được upcaster chuẩn hóa trước khi áp dụng, nên sự kiện cũ không fee vẫn tính đúng (fee mặc định 0).

### Snapshot mỗi N sự kiện
Replay từ đầu là đúng nhưng chậm khi tài khoản có hàng vạn sự kiện. Snapshot giải quyết: sau mỗi N sự kiện của một tài khoản, lưu Snapshot {tài khoản, version cuối, số dư}. Rebuild số dư bắt đầu từ số dư của snapshot gần nhất, chỉ replay sự kiện có version lớn hơn version cuối của snapshot. Ví dụ snapshotEvery = 3, tài khoản có 6 sự kiện: sau sự kiện thứ 3 và thứ 6 lưu snapshot; truy vấn tại sự kiện thứ 6 bắt đầu từ snapshot thứ 3, chỉ replay 3 sự kiện sau thay vì 6.

### Ví dụ doanh nghiệp
Một ví điện tử có tài khoản A với 12.000 sự kiện (nạp/rút qua ngày). Nếu snapshotEvery = 1.000, có 12 snapshot. Khi nhân viên hỗ trợ hỏi "số dư của A", hệ thống chỉ cần replay tối đa 999 sự kiện từ snapshot gần nhất thay vì 12.000. Thời gian re-build giảm từ khoảng 480 ms xuống dưới 40 ms (thử nghiệm trên máy đơn với 12.000 sự kiện đơn giản). Lưu ý: snapshot không thay thế sự kiện — nếu cần kiểm tra lại ngày trước, vẫn replay toàn bộ lịch sử đến thời điểm muốn.

### Liên hệ phỏng vấn
Interviewer hỏi: "Event sourcing khác CRUD truyền thống ở điểm nào?". Trả lời senior: CRUD lưu trạng thái hiện tại, cập nhật chéo ghi đè, mất lịch sử; event sourcing lưu sự kiện bất biến, trạng thái tính bằng replay, có đầy đủ lịch sử và khôi phục thời điểm. Khi được hỏi "snapshot mỗi N sự kiện trade-off gì", trả lời: snapshot làm re-build nhanh hơn nhưng phải lưu thêm dữ liệu và đảm bảo snapshot và sự kiện nhất quán. Về upcasting: khi đổi cấu trúc sự kiện (thêm trường), store giữ bản gốc, code doc chuyển sự kiện cũ sang cấu trúc mới bổ sung giá trị mặc định; sự kiện cũ vẫn hợp lệ.

> Senior tip: Sự kiện trong event sourcing không bao được sửa hoặc xóa — nếu cần thay đổi, ghi sự kiện mới (ví dụ REVERSAL để đảo một giao dịch sai). Trong event store thực, hay ghi thêm timestamp và userId để biết ai làm gì lúc nào; khi re-build, dùng bản sao của snapshot để không bị thay đổi bởi luồng ghi đang chạy.`,
  exercises: [
    {
      title: 'EventSourcedWallet: replay sự kiện để tính số dư, upcast sự kiện cũ, snapshot mỗi N sự kiện',
      prompt: `Hoàn thiện class {{EventSourcedWallet}}. Constructor nhận {{snapshotEvery}} (số sự kiện giữa hai snapshot của cùng một tài khoản).

- {{record(String accountId, String type, String payload)}}: ghi sự kiện mới cho tài khoản. Tài khoản null hoặc trống, loại không phải {{DEPOSIT}} hoặc {{WITHDRAWAL}}, payload null → ném {{IllegalArgumentException}}. Mỗi sự kiện nhận version tăng dần trên cùng một tài khoản (từ 1). Khi version đạt bội số của {{snapshotEvery}}, lưu snapshot số dư tại thời điểm đó.
- {{long balance(String accountId)}}: tính số dư bằng replay từ snapshot gần nhất (mặc định 0) cộng các sự kiện mới hơn version của snapshot. Trước khi áp dụng, sự kiện {{WITHDRAWAL}} cũ không có trường {{fee=}} được upcaster bổ sung {{fee=0}}. Tài khoản chưa có sự kiện trả về 0.
Không sửa class {{RawEvent}} hoặc {{Snapshot}}.`,
      starter: `class RawEvent {
    final int seq;
    final String accountId;
    final String type;
    final String payload;
    RawEvent(int seq, String accountId, String type, String payload) {
        this.seq = seq; this.accountId = accountId; this.type = type; this.payload = payload;
    }
}

class Snapshot {
    final String accountId;
    final int lastSeq;
    final long balance;
    Snapshot(String accountId, int lastSeq, long balance) {
        this.accountId = accountId; this.lastSeq = lastSeq; this.balance = balance;
    }
}

class EventSourcedWallet {
    private final int snapshotEvery;
    private final List<RawEvent> events = new ArrayList<>();
    private final Map<String, Integer> seq = new HashMap<>();
    private final Map<String, Snapshot> snapshots = new HashMap<>();

    EventSourcedWallet(int snapshotEvery) { this.snapshotEvery = snapshotEvery; }

    void record(String accountId, String type, String payload) {
        throw new UnsupportedOperationException("TODO");
    }

    long balance(String accountId) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int p = 0, n = 0;
    static void check(String name, boolean ok) {
        n++; if (ok) { p++; System.out.println("PASS " + name); } else System.out.println("FAIL " + name);
    }
    public static void main(String[] args) {
        EventSourcedWallet w = new EventSourcedWallet(3); // snapshot sau moi 3 su kien cua mot tai khoan

        w.record("A", "DEPOSIT", "amount=100");    // seq 1
        w.record("A", "DEPOSIT", "amount=50");     // seq 2
        w.record("A", "WITHDRAWAL", "amount=30");  // seq 3, luu snapshot
        check("so du sau 3 su kien", w.balance("A") == 120);

        w.record("A", "DEPOSIT", "amount=20");     // seq 4
        w.record("A", "WITHDRAWAL", "amount=10");  // seq 5
        w.record("A", "WITHDRAWAL", "amount=5");   // seq 6, luu snapshot
        check("so du sau 6 su kien co snapshot", w.balance("A") == 125);

        // su kien cu kieu WITHDRAWAL khong co fee van replay dung (fee mac dinh 0)
        EventSourcedWallet w2 = new EventSourcedWallet(10);
        w2.record("B", "DEPOSIT", "amount=200");
        w2.record("B", "WITHDRAWAL", "amount=30");
        check("su kien cu khong fee", w2.balance("B") == 170);

        // su kien moi co fee
        EventSourcedWallet w3 = new EventSourcedWallet(10);
        w3.record("C", "DEPOSIT", "amount=200");
        w3.record("C", "WITHDRAWAL", "amount=30;fee=5");
        check("su kien moi co fee", w3.balance("C") == 165);

        // tai khoan chua co su kien tra 0
        check("tai khoan chua co su kien", w.balance("none") == 0);

        boolean threw = false;
        try { w.record("D", "TRANSFER", "amount=10"); } catch (IllegalArgumentException e) { threw = true; }
        check("loai su kien khong hop le bi tu choi", threw);

        System.out.println("RESULT " + p + "/" + n);
    }
}`,
      reference: `class RawEvent {
    final int seq;
    final String accountId;
    final String type;
    final String payload;
    RawEvent(int seq, String accountId, String type, String payload) {
        this.seq = seq; this.accountId = accountId; this.type = type; this.payload = payload;
    }
}

class Snapshot {
    final String accountId;
    final int lastSeq;
    final long balance;
    Snapshot(String accountId, int lastSeq, long balance) {
        this.accountId = accountId; this.lastSeq = lastSeq; this.balance = balance;
    }
}

class EventSourcedWallet {
    private final int snapshotEvery;
    private final List<RawEvent> events = new ArrayList<>();
    private final Map<String, Integer> seq = new HashMap<>();
    private final Map<String, Snapshot> snapshots = new HashMap<>();

    EventSourcedWallet(int snapshotEvery) { this.snapshotEvery = snapshotEvery; }

    void record(String accountId, String type, String payload) {
        if (accountId == null || accountId.isEmpty()) throw new IllegalArgumentException("tai khoan khong duoc de trong");
        if (!type.equals("DEPOSIT") && !type.equals("WITHDRAWAL")) throw new IllegalArgumentException("loai su kien khong hop le");
        if (payload == null) throw new IllegalArgumentException("payload khong duoc null");
        int s = seq.getOrDefault(accountId, 0) + 1;
        events.add(new RawEvent(s, accountId, type, payload));
        seq.put(accountId, s);
        int cnt = 0;
        for (RawEvent e : events) if (e.accountId.equals(accountId)) cnt++;
        if (snapshotEvery > 0 && cnt % snapshotEvery == 0) {
            snapshots.put(accountId, new Snapshot(accountId, s, balance(accountId)));
        }
    }

    long balance(String accountId) {
        Snapshot snap = snapshots.get(accountId);
        long bal = snap == null ? 0 : snap.balance;
        int from = snap == null ? 0 : snap.lastSeq;
        for (RawEvent e : events) {
            if (!e.accountId.equals(accountId)) continue;
            if (e.seq <= from) continue;
            String p = upcast(e.type, e.payload);
            long amount = field(p, "amount", 0);
            long fee = field(p, "fee", 0);
            if ("DEPOSIT".equals(e.type)) bal += amount;
            else bal -= amount + fee;
        }
        return bal;
    }

    private static String upcast(String type, String payload) {
        if ("WITHDRAWAL".equals(type) && payload.indexOf("fee=") < 0) {
            return payload + ";fee=0";
        }
        return payload;
    }

    private static long field(String payload, String key, long def) {
        String mark = key + "=";
        int p = payload.indexOf(mark);
        if (p < 0) return def;
        int s = p + mark.length();
        int e = payload.indexOf(';', s);
        if (e < 0) e = payload.length();
        String num = payload.substring(s, e).trim();
        if (num.isEmpty()) return def;
        return Long.parseLong(num);
    }
}`,
      hints: [
        'Trong {{record}}, validate tài khoản, loại sự kiện và payload trước, mới gán seq tăng dần và lưu sự kiện; nếu seq chia hết cho {{snapshotEvery}} thì tính số dư và lưu {{Snapshot}}.',
        '{{balance}} bắt đầu từ số dư snapshot (mặc định 0), bỏ qua sự kiện có seq nhỏ hơn hoặc bằng lastSeq của snapshot, chỉ replay sự kiện mới hơn.',
        '{{upcast}} thêm ";fee=0" vào sự kiện WITHDRAWAL cũ chưa có fee; {{field}} đọc số sau "key=" trong payload cho đến dấu ";".',
      ],
      explain: `Bài tập kiểm tra event sourcing với sự thay đổi cấu trúc: {{EventSourcedWallet}} lưu sự kiện có seq tăng dần, tính số dư bằng replay từ snapshot. {{upcast}} là chìa khóa: sự kiện WITHDRAWAL cũ (không fee) được bổ sung fee = 0 trước khi áp dụng, nên dữ liệu lịch sử vẫn hợp lệ sau khi schema sự kiện thay đổi. {{Snapshot}} lưu số dư mỗi 3 sự kiện, balance sau 6 sự kiện bắt đầu từ snapshot seq 3 và chỉ replay 3 sự kiện sau. Lỗi hay gặp: quên bỏ qua sự kiện đã có trong snapshot (tính hai lần), hoặc áp dụng sự kiện cũ không upcast khiến phí bị bỏ/lẫn sai.`
    },
  ],
  check: [
    {
      q: 'Trong event sourcing, số dư tài khoản được tính ra sao?',
      options: [
        'Lưu sẵn vào cột balance và đọc trực tiếp',
        'Replay (phát lại) chuỗi sự kiện của tài khoản, hoặc từ snapshot cộng sự kiện sau snapshot',
        'Tính trung bình giao dịch tháng trước',
        'Lấy từ cache của event store',
      ],
      answer: 1,
      explain: 'Số dư là dữ liệu phái sinh, tính bằng tổng sự kiện DEPOSIT/WITHDRAWAL; snapshot chỉ là bản tắt để replay nhanh hơn.',
    },
    {
      q: 'Upcasting trong event sourcing dùng để làm gì?',
      options: [
        'Mã hóa sự kiện trước khi lưu',
        'Chuyển sự kiện phiên bản cũ sang cấu trúc mới (bổ sung giá trị mặc định) trước khi áp dụng',
        'Xoá sự kiện cũ',
        'Thay thế snapshot',
      ],
      answer: 1,
      explain: 'Khi cấu trúc sự kiện thay đổi (thêm trường fee), upcaster đọc sự kiện cũ và bổ sung giá trị mặc định (fee = 0) sao sự kiện cũ vẫn replay được đúng.',
    },
    {
      q: 'Snapshot mỗi N sự kiện giải quyết vấn đề gì?',
      options: [
        'Không cần lưu sự kiện nữa',
        'Replay nhanh hơn: chỉ xử lý sự kiện sau snapshot gần nhất thay vì từ đầu',
        'Sửa được sự kiện sai',
        'Giảm số lượng sự kiện trong kho',
      ],
      answer: 1,
      explain: 'Snapshot lưu số dư tại version cuối; rebuild bắt đầu từ snapshot, chỉ replay sự kiện mới hơn.',
    },
  ],
  related: ['architecture-027'],
  tags: ['event-sourcing', 'upcasting', 'schema-evolution', 'snapshot', 'replay'],
},
{
  id: 'lesson-architecture-021',
  track: 'architecture',
  order: 21,
  title: 'Hexagonal architecture: tách domain khỏi adapter bằng port và adapter giả',
  level: 'senior',
  minutes: 30,
  goals: [
    'Hiểu port (cổng) và adapter (bộ chuyển đổi) trong kiến trúc lục giác',
    'Viết domain không phụ thuộc DB hay HTTP, kiểm thử bằng adapter trong bộ nhớ',
    'Đổi repository thật mà không sửa domain',
  ],
  body: `**Tóm tắt:** Hexagonal architecture (kiến trúc lục giác, còn gọi ports and adapters) đặt domain ở trung tâm, giao tiếp với bên ngoài qua port (interface) và adapter (cài đặt cụ thể). Domain không biết DB, HTTP hay message broker; adapter thật và adapter giả cùng implement port, nên domain có thể kiểm thử mà không cần cơ sở hạ tầng.

### Vì sao cần tách domain khỏi adapter
Khi domain gọi trực tiếp {{JpaRepository}} hoặc {{RestTemplate}}, code nghiệp vụ dính chặt với framework. Unit test phải khởi động Spring context và DB, chậm và khó viết. Khi đổi từ JPA sang MongoDB, phải sửa domain. Hexagonal giải quyết bằng cách domain chỉ phụ thuộc vào interface (port) do chính domain định nghĩa.

### Port và adapter
- **Port** (cổng): interface do domain khai báo, ví dụ {{OrderRepository}} với {{save(Order)}} và {{findById(id)}}. Port là "hợp đồng" mà domain yêu cầu.
- **Adapter** (bộ chuyển đổi): cài đặt port cho một công nghệ cụ thể. {{JpaOrderAdapter}} dùng JPA; {{InMemoryOrderAdapter}} dùng {{HashMap}} trong test.
- **Inbound adapter** (adapter vào): controller REST nhận request và gọi domain.
- **Outbound adapter** (adapter ra): repository, email, payment gateway do domain gọi qua port.

### Cấu trúc thư mục gợi ý
~~~text
com.example.order
  domain/          // Order, OrderService, OrderRepository (port)
  application/     // use case orchestration
  adapter/
    in/web/        // OrderController (inbound)
    out/persistence/ // JpaOrderAdapter (outbound)
~~~

### Ví dụ Java thuần
~~~java
interface OrderRepository {
    void save(Order order);
    Order findById(String id);
}

class InMemoryOrderRepository implements OrderRepository {
    private final java.util.Map<String, Order> store = new java.util.HashMap<>();
    public void save(Order order) { store.put(order.id(), order); }
    public Order findById(String id) { return store.get(id); }
}

class OrderService {
    private final OrderRepository repo;
    OrderService(OrderRepository repo) { this.repo = repo; }
    Order create(String id, int qty) {
        Order o = new Order(id, qty);
        repo.save(o);
        return o;
    }
}
~~~

### Kiểm thử không cần DB
Vì {{OrderService}} nhận {{OrderRepository}} qua constructor, test truyền {{InMemoryOrderRepository}}. Không cần Spring, không cần DB. Test chạy trong vài mili giây và deterministic.

### Đổi repository không sửa domain
Khi chuyển sang MongoDB, viết {{MongoOrderAdapter implements OrderRepository}}. {{OrderService}} không đổi một dòng. Đây là Dependency Inversion (DIP): domain phụ thuộc vào abstraction, không phụ thuộc implementation.

### Trade-off
| Phương án | Ưu | Nhược |
|---|---|---|
| Gọi JPA trực tiếp | Nhanh ban đầu | Khó test, khó đổi DB |
| Hexagonal | Test nhanh, dễ đổi adapter | Nhiều interface, boilerplate |

### Lỗi hay gặp
- Port đặt trong adapter thay vì domain: domain vẫn phụ thuộc technology.
- Adapter leak entity framework (JPA entity) ra domain: domain bị nhiễm ORM.
- Quên inject port qua constructor, dùng new trong domain: mất khả năng thay thế.

### Liên hệ phỏng vấn
Interviewer hỏi: "Làm sao test service mà không chạy DB?". Trả lời: định nghĩa port interface, inject implementation; test dùng in-memory adapter. Hỏi thêm: "Khi đổi DB thì sửa chỗ nào?". Trả lời: chỉ viết adapter mới, domain không đổi.

> Senior tip: port nên do domain sở hữu (đặt trong package domain), không đặt trong adapter. Nếu port nằm ở adapter, domain lại phụ thuộc technology, mất ý nghĩa kiến trúc.
`,
  exercises: [
    {
      title: 'OrderService đặt hàng qua port repository',
      prompt: `Hoàn thiện {{OrderService}} nhận {{OrderRepository}} (port) và tạo đơn hàng. Adapter trong bộ nhớ đã cho sẵn. Yêu cầu: {{create}} lưu đơn và trả về; {{find}} trả về null nếu không có.`,
      starter: `interface OrderRepository {
    void save(Order order);
    Order findById(String id);
}

class Order {
    private final String id;
    private final int qty;
    Order(String id, int qty) { this.id = id; this.qty = qty; }
    String id() { return id; }
    int qty() { return qty; }
}

class InMemoryOrderRepository implements OrderRepository {
    private final java.util.Map<String, Order> store = new java.util.HashMap<>();
    public void save(Order order) { store.put(order.id(), order); }
    public Order findById(String id) { return store.get(id); }
}

class OrderService {
    private final OrderRepository repo;
    OrderService(OrderRepository repo) { this.repo = repo; }
    Order create(String id, int qty) { throw new UnsupportedOperationException("TODO"); }
    Order find(String id) { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name);
    }
    public static void main(String[] args) {
        OrderRepository repo = new InMemoryOrderRepository();
        OrderService s = new OrderService(repo);
        Order o = s.create("O1", 3);
        check("create returns order", o != null && o.id().equals("O1") && o.qty() == 3);
        check("find exists", s.find("O1") != null && s.find("O1").qty() == 3);
        check("find missing null", s.find("NOPE") == null);
        Order o2 = s.create("O2", 5);
        check("second order", s.find("O2").qty() == 5);
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `interface OrderRepository {
    void save(Order order);
    Order findById(String id);
}

class Order {
    private final String id;
    private final int qty;
    Order(String id, int qty) { this.id = id; this.qty = qty; }
    String id() { return id; }
    int qty() { return qty; }
}

class InMemoryOrderRepository implements OrderRepository {
    private final java.util.Map<String, Order> store = new java.util.HashMap<>();
    public void save(Order order) { store.put(order.id(), order); }
    public Order findById(String id) { return store.get(id); }
}

class OrderService {
    private final OrderRepository repo;
    OrderService(OrderRepository repo) { this.repo = repo; }
    Order create(String id, int qty) {
        Order o = new Order(id, qty);
        repo.save(o);
        return o;
    }
    Order find(String id) { return repo.findById(id); }
}`,
      hints: [
        'Trong {{create}}, tạo {{Order}}, gọi {{repo.save}}, rồi trả về.',
        'Trong {{find}}, ủy quyền cho {{repo.findById}}.',
      ],
      explain: `Bài tập minh họa port + adapter: {{OrderService}} chỉ phụ thuộc interface {{OrderRepository}}, nên có thể inject adapter thật hoặc giả. Test dùng in-memory adapter, không cần DB. Lỗi hay gặp là new repository trong service, làm mất khả năng thay thế và khó test.`
    },
  ],
  check: [
    {
      q: 'Trong hexagonal, domain nên phụ thuộc vào cái gì?',
      options: ['JpaRepository cụ thể', 'Port interface do domain định nghĩa', 'Controller REST', 'EntityManager'],
      answer: 1,
      explain: `Domain phụ thuộc vào port interface do chính domain khai báo, không phụ thuộc implementation công nghệ cụ thể.`
    },
    {
      q: 'Lợi ích chính của adapter giả trong test là gì?',
      options: ['Chạy nhanh, không cần DB/framework', 'Tăng coverage tự động', 'Kiểm tra SQL syntax', 'Kiểm tra performance'],
      answer: 0,
      explain: `Adapter giả dùng HashMap trong bộ nhớ, test chạy nhanh và deterministic, không cần cơ sở hạ tầng.`
    },
  ],
  related: ['architecture-010'],
  tags: ['hexagonal', 'ports-and-adapters', 'DIP', 'testing'],
},
{
  id: 'lesson-architecture-022',
  track: 'architecture',
  order: 22,
  title: 'Event sourcing cơ bản: dựng lại số dư từ chuỗi sự kiện và snapshot mỗi N sự kiện',
  level: 'senior',
  minutes: 30,
  goals: [
    'Dựng lại trạng thái từ chuỗi sự kiện bất biến',
    'Dùng snapshot để rebuild nhanh hơn',
    'Hiểu upcasting khi cấu trúc sự kiện thay đổi',
  ],
  body: `**Tóm tắt:** Event sourcing lưu toàn bộ sự kiện bất biến thay vì chỉ số dư hiện tại. Trạng thái hiện tại được dựng lại bằng replay chuỗi sự kiện, hoặc bắt đầu từ snapshot gần nhất rồi chỉ replay sự kiện sau đó. Khi cấu trúc sự kiện thay đổi, upcasting bổ sung giá trị mặc định cho sự kiện cũ.

### Vì sao không chỉ lưu số dư
Bảng tài khoản chỉ có cột balance không cho biết số dư lúc 14h hôm qua hay ai thay đổi. Event sourcing lưu sự kiện làm nguồn sự thật (source of truth), số dư là dữ liệu phái sinh. Sự kiện bất biến: ghi xong không sửa/xóa; nếu sai, ghi sự kiện mới đảo ngược. Việc lưu sự kiện đồng nghĩa với việc lưu toàn bộ lịch sử thay đổi, nên bạn có thể reconstruct lại trạng thái bất kỳ lúc nào, xem lại ai thực hiện hành động nào vào thời điểm nào, và phục hồi được sau khi gặp sự cố dữ liệu.

### Sự kiện và replay
Mỗi sự kiện có seq (số thứ tự), type (DEPOSIT/WITHDRAW), amount. Replay chạy lần lượt apply từng sự kiện vào số dư ban đầu 0. Ví dụ với sự kiện 1 DEPOSIT 100, sự kiện 2 WITHDRAW 30, sự kiện 3 DEPOSIT 50, số dư cuối cùng là 100 - 30 + 50 = 120. Nếu sự kiện WITHDRAW có fee 5, thì số dư trừ cả amount lẫn fee. Thứ tự replay rất quan trọng: sự kiện phải được sắp xếp theo seq tăng dần, nếu đảo thứ tự thì số dư ra sai vì tiền rút và tiền nạp không giao hoán với nhau.

### Snapshot mỗi N sự kiện
Replay từ đầu chậm khi có hàng triệu sự kiện. Snapshot lưu số dư tại seq = k cùng thời điểm chụp. Rebuild: lấy snapshot gần nhất, rồi replay chỉ sự kiện có seq > k. Ví dụ có 10.000 sự kiện, chụp snapshot mỗi 1.000 sự kiện. Khi cần rebuild trạng thái ở seq 9.500, bạn chỉ tải snapshot tại seq 9.000 rồi replay 500 sự kiện sau đó thay vì quét 9.500 sự kiện. Giá trị N phải cân bằng: N quá nhỏ thì ghi snapshot thường xuyên làm chậm ghi, N quá lớn thì replay nhiều sự kiện làm chậm đọc. Thông thường chọn N từ vài trăm đến vài nghìn tùy tần suất đọc và ghi.

### Upcasting
Khi thêm trường fee vào sự kiện rút tiền, sự kiện cũ không có fee. Upcaster bổ sung fee=0 khi đọc, store giữ bản gốc. Ví dụ sự kiện cũ có dạng seq 5, type WITHDRAW, amount 30, upcaster đọc rồi thêm fee = 0 thành seq 5, type WITHDRAW, amount 30, fee 0 trước khi đưa vào logic apply. Store vẫn giữ bản gốc không đổi để không làm mất audit trail. Upcasting phải được ghi lại rõ để sau này biết trường nào được bổ sung và giá trị mặc định là gì.

### Ví dụ Java thuần
~~~java
class Event { final int seq; final String type; final int amount; final int fee;
  Event(int seq, String type, int amount, int fee){this.seq=seq;this.type=type;this.amount=amount;this.fee=fee;} }
class Wallet {
  private final java.util.List<Event> events;
  Wallet(java.util.List<Event> events) { this.events = events; }
  int balance() { return applyAll(0, 0); }
  int balanceFromSnapshot(int snapSeq, int snapBalance) {
    int b = snapBalance;
    for (Event e : events) {
      if (e.seq <= snapSeq) continue;
      if (e.type.equals("DEPOSIT")) b += e.amount;
      else if (e.type.equals("WITHDRAW")) b -= (e.amount + e.fee);
    }
    return b;
  }
  private int applyAll(int snapSeq, int snapBalance) {
    int b = snapBalance;
    for (Event e : events) {
      if (e.seq <= snapSeq) continue;
      if (e.type.equals("DEPOSIT")) b += e.amount;
      else if (e.type.equals("WITHDRAW")) b -= (e.amount + e.fee);
    }
    return b;
  }
}
~~~

### Lỗi hay gặp
- Sửa sự kiện cũ thay vì ghi sự kiện mới: mất audit trail.
- Snapshot không lưu version: rebuild sai khi schema thay đổi.
- Replay không sắp xếp theo seq: số dư sai.
- Không áp dụng fee khi tính WITHDRAW: số dư sai số so với thực tế.
- Chụp snapshot không kịp đồng bộ: rebuild từ snapshot cũ bỏ qua sự kiện vừa ghi.

### Liên hệ phỏng vấn
Hỏi: "Làm sao rebuild nhanh?". Trả lời: snapshot mỗi N sự kiện, rebuild từ snapshot gần nhất. Hỏi: "Schema thay đổi thì sao?". Trả lời: upcasting bổ sung giá trị mặc định, store giữ bản gốc. Hỏi: "Làm sao biết snapshot cũ còn dùng được không?". Trả lời: lưu version schema cùng snapshot, khi version thay đổi thì rebuild lại từ đầu hoặc upcast toàn bộ snapshot.

> Senior tip: snapshot là tối ưu hiệu năng, không phải bắt buộc; luôn giữ event store là nguồn sự thật. Snapshot có thể rebuild lại từ event nếu sai.
`,
  exercises: [
    {
      title: 'Rebuild số dư từ chuỗi sự kiện và snapshot',
      prompt: `Hoàn thiện {{Wallet}} nhận danh sách sự kiện đã sắp xếp theo seq. {{balance}} trả số dư hiện tại. {{balanceFromSnapshot(snapSeq, snapBalance)}} trả số dư sau khi áp dụng các sự kiện có seq > snapSeq bắt đầu từ snapBalance. Sự kiện: DEPOSIT cộng amount, WITHDRAW trừ amount + fee.`,
      starter: `class Event {
    final int seq;
    final String type;
    final int amount;
    final int fee;
    Event(int seq, String type, int amount, int fee) {
        this.seq = seq; this.type = type; this.amount = amount; this.fee = fee;
    }
}

class Wallet {
    private final java.util.List<Event> events;
    Wallet(java.util.List<Event> events) { this.events = events; }
    int balance() { throw new UnsupportedOperationException("TODO"); }
    int balanceFromSnapshot(int snapSeq, int snapBalance) { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name);
    }
    public static void main(String[] args) {
        java.util.List<Event> ev = new java.util.ArrayList<>();
        ev.add(new Event(1, "DEPOSIT", 100, 0));
        ev.add(new Event(2, "WITHDRAW", 30, 5));
        ev.add(new Event(3, "DEPOSIT", 50, 0));
        Wallet w = new Wallet(ev);
        check("full replay", w.balance() == 115);
        check("snapshot at seq 2", w.balanceFromSnapshot(2, 65) == 115);
        check("snapshot at seq 3", w.balanceFromSnapshot(3, 115) == 115);
        java.util.List<Event> ev2 = new java.util.ArrayList<>();
        ev2.add(new Event(1, "DEPOSIT", 200, 0));
        check("single deposit", new Wallet(ev2).balance() == 200);
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class Event {
    final int seq;
    final String type;
    final int amount;
    final int fee;
    Event(int seq, String type, int amount, int fee) {
        this.seq = seq; this.type = type; this.amount = amount; this.fee = fee;
    }
}

class Wallet {
    private final java.util.List<Event> events;
    Wallet(java.util.List<Event> events) { this.events = events; }
    int balance() { return applyAll(0, 0); }
    int balanceFromSnapshot(int snapSeq, int snapBalance) {
        int b = snapBalance;
        for (Event e : events) {
            if (e.seq <= snapSeq) continue;
            if (e.type.equals("DEPOSIT")) b += e.amount;
            else if (e.type.equals("WITHDRAW")) b -= (e.amount + e.fee);
        }
        return b;
    }
    private int applyAll(int snapSeq, int snapBalance) {
        int b = snapBalance;
        for (Event e : events) {
            if (e.seq <= snapSeq) continue;
            if (e.type.equals("DEPOSIT")) b += e.amount;
            else if (e.type.equals("WITHDRAW")) b -= (e.amount + e.fee);
        }
        return b;
    }
}`,
      hints: [
        'Duyệt events, nếu seq > snapSeq thì apply.',
        'DEPOSIT cộng amount, WITHDRAW trừ amount + fee.',
      ],
      explain: `Bài tập minh họa replay và snapshot: rebuild bắt đầu từ snapshot gần nhất, chỉ xử lý sự kiện sau đó. Lỗi hay gặp là không lọc theo seq hoặc áp dụng sai thứ tự.`
    },
  ],
  check: [
    {
      q: 'Snapshot trong event sourcing dùng để làm gì?',
      options: ['Xóa sự kiện cũ', 'Rebuild nhanh hơn từ trạng thái đã lưu', 'Sửa sự kiện sai', 'Giảm số sự kiện trong kho'],
      answer: 1,
      explain: `Snapshot lưu số dư tại một thời điểm; rebuild bắt đầu từ snapshot, chỉ replay sự kiện sau đó.`
    },
    {
      q: 'Upcasting áp dụng khi nào?',
      options: ['Khi sự kiện cũ có cấu trúc khác sự kiện mới', 'Khi DB đầy', 'Khi cần xóa sự kiện', 'Khi snapshot lỗi'],
      answer: 0,
      explain: `Khi cấu trúc sự kiện thay đổi, upcaster bổ sung giá trị mặc định cho sự kiện cũ khi đọc.`
    },
  ],
  related: ['architecture-027'],
  tags: ['event-sourcing', 'snapshot', 'replay', 'upcasting'],
},
{
  id: 'lesson-architecture-023',
  track: 'architecture',
  order: 23,
  title: 'DDD chiến lược: subdomain, bounded context, context map và anti-corruption layer',
  level: 'senior',
  minutes: 30,
  goals: [
    'Phân biệt subdomain (core/supporting/generic) với bounded context và giải thích vì sao không gộp mọi khái niệm vào một model chung',
    'Đọc và vẽ context map: customer/supplier, conformist, shared kernel, open host service, anti-corruption layer, separate ways',
    'Cài anti-corruption layer bằng Java thuần: chuyển model đối tác sang model domain, bỏ field lạ, chuẩn hoá mã và tiền tệ, chặn mã lạ rò vào domain',
    'Tổ chức code theo bounded context (nghiệp vụ) thay vì theo tầng kỹ thuật và kiểm tra ranh giới tự động',
  ],
  body: `**Tóm tắt:** DDD chiến lược (strategic design) trả lời hai câu hỏi ở mức hệ thống trước khi viết code: **chia bài toán thành những phần nào** (subdomain) và **đặt ranh giới cùng quan hệ giữa các phần đó ra sao** (bounded context, context map). Subdomain phân loại theo giá trị cạnh tranh: core (tự làm, đầu tư người giỏi), supporting (làm vừa đủ), generic (mua hoặc dùng giải pháp chuẩn). Bounded context (BC) là nơi một mô hình nghiệp vụ và một ngôn ngữ chung (ubiquitous language) có nghĩa nhất quán. Giữa các context, anti-corruption layer (ACL) là lớp dịch bảo vệ model của mình khỏi model lạ của đối tác hoặc hệ legacy. Output của bước này là context map, quy tắc module theo nghiệp vụ và test kiểm tra ranh giới; thiếu nó thì entity, value object, aggregate (DDD chiến thuật) chỉ còn là boilerplate.

### Subdomain: phân loại theo giá trị kinh doanh
Subdomain là một mảng bài toán nghiệp vụ (problem space), nhìn từ phía công ty chứ không từ phía công nghệ. Cùng một chức năng có thể là core ở công ty này và generic ở công ty khác. Câu hỏi phân loại nhanh: "Nếu mảng này yếu hoặc chậm hơn đối thủ, khách có rời đi không?"

| Loại | Vai trò | Cách đầu tư | Ví dụ ở sàn thương mại điện tử |
|---|---|---|---|
| Core | Tạo khác biệt cạnh tranh, khó sao chép | Tự làm, người giỏi nhất, domain model giàu, cải tiến liên tục | Luật giá và khuyến mãi, gợi ý combo, tính phí theo hợp đồng seller |
| Supporting | Cần để vận hành nhưng không phải lợi thế | Làm vừa đủ, có thể thuê ngoài, CRUD cộng vài luật | Onboarding seller, quản trị ca làm, đối soát nội bộ |
| Generic | Bài toán phổ biến, đã có giải pháp chuẩn | Mua hoặc dùng thư viện/dịch vụ, không tự xây | Đăng nhập, gửi email/SMS, tìm kiếm cơ bản, cổng thanh toán |

Lỗi phổ biến là coi mọi thứ là core: đội ngũ bị kéo đi viết lại đăng nhập, gửi mail hay quản lý ca làm trong khi luật khuyến mãi — phần thực sự kiếm tiền — bị bỏ mặc. Ngược lại, mua giải pháp cho phần core thường không mua được vì không ai hiểu nghiệp vụ đặc thù của mình.

### Bounded context: nơi một ngôn ngữ có nghĩa nhất quán
Subdomain thuộc **không gian vấn đề** (problem space), còn bounded context thuộc **không gian giải pháp** (solution space): một hoặc vài subdomain được cài đặt trong một BC với một model riêng. Một subdomain có thể đang được cài bởi hai BC (legacy và hệ mới song song khi migrate), và một BC có thể chứa nhiều subdomain. Đừng máy móc ép quan hệ 1-1.

Vì sao không gộp mọi khái niệm vào một model? Cùng chữ "đơn" nhưng mang nghĩa khác nhau:

| Bounded context | "Đơn" ở đây là | Trạng thái / luật tiêu biểu |
|---|---|---|
| Bán hàng (Sales) | Ý định mua đã chốt giá | NEW, CONFIRMED, CANCELLED; giữ giá, mã giảm |
| Giao hàng (Shipping) | Kiện hàng cần lấy và giao | PICKUP_PENDING, IN_TRANSIT, DELIVERED; trọng lượng, tuyến |
| Kế toán (Billing) | Chứng từ doanh thu | DRAFT, POSTED, REVERSED; tiền, thuế, kỳ kế toán |

Nếu gộp thành một class Order với 80 field, mỗi lần thêm trạng thái giao hàng lại phải sửa cả enum dùng chung; invariant nghiệp vụ nằm rải rác; ghi đơn và giao hàng khóa cùng một dòng; team nào cũng sửa chung một file. Tách BC cho mỗi model nhỏ, đúng ngôn ngữ, đúng luật, và chỉ nói chuyện qua API hoặc event.

Cách tìm ranh giới:
- **Event Storming:** cùng domain expert liệt kê event đã xảy ra theo trục thời gian (Đơn đã đặt, Đơn đã giao, Chứng từ đã ghi), actor và command. Chỗ nào từ đổi nghĩa, actor đổi, luật đổi rõ rệt thì vẽ một đường biên.
- **Dữ liệu và transaction:** bảng nào bị nhiều nhóm ghi vì mục đích khác nhau, luồng nào khóa hàng chéo; phần cần nhất quán cùng aggregate thường nằm trong một BC.
- **Tổ chức và team (Conway):** nhóm nào sở hữu model nào. Ranh giới sai lộ ra qua thời gian xử lý: một thay đổi nhỏ phải hỏi 3 team và sửa 4 module.

### Context map: đặt tên quan hệ giữa các BC
Khi đã có các BC, cần vẽ context map để nói rõ **ai phụ thuộc ai** và **model của ai được phép lộ sang ai**.

| Pattern | Cơ chế | Khi dùng | Rủi ro / lưu ý |
|---|---|---|---|
| Customer/Supplier | Upstream cung cấp, downstream có tiếng nói và thỏa thuận | Hai team hợp tác được, cần đặt lịch phát hành | Downstream vẫn phụ thuộc lịch upstream |
| Shared Kernel | Hai BC dùng chung một phần model nhỏ (Money, OrderId) | Thật sự ổn định và ít đổi | Phải phối hợp mọi thay đổi; dễ phình thành bãi rác dùng chung |
| Conformist | Downstream chấp nhận nguyên model upstream | Upstream không thể sửa (đối tác lớn) và bạn chịu được rò khái niệm | Upstream đổi là downstream vỡ |
| Anti-Corruption Layer | Downstream có lớp dịch riêng, chỉ thấy model của mình | Legacy, SDK, đối tác bên thứ ba | Thêm lớp mapping cần bảo trì; phải làm đủ chặt mới có tác dụng |
| Open Host Service + Published Language | Upstream mở API/schema chuẩn, có version, tài liệu | Một upstream phục vụ nhiều downstream | Nặng khi chỉ có một consumer |
| Separate Ways | Không tích hợp | Lợi ích tích hợp thấp hơn chi phí | Có thể phải làm lại nếu nghiệp vụ sau này cần chung |
| Partnership | Hai bên cùng thành bại, cùng phát hành | Hai BC phụ thuộc chéo chặt | Chi phí phối hợp cao, dễ làm chậm cả hai |

Context map là tài liệu sống: mỗi mũi tên ghi rõ hướng phụ thuộc và pattern. Khi một BC được tách ra service riêng hoặc đổi đối tác, bản đồ phải được cập nhật.

### Anti-corruption layer: không chỉ là đổi tên field
Đối tác gửi dữ liệu thô như sau (field lạ, mã lạ, định dạng tiền riêng):
~~~json
{
  "order_id": " P-1001 ",
  "state": "A",
  "amount": "1.234,50",
  "currency": "840",
  "campaign": "Tet2026",
  "debug": { "retry": 2 }
}
~~~
Nếu đưa thẳng object này vào domain: mọi chỗ dùng {{order_id}} hay chuỗi trạng thái "A", "PENDING", "X" của đối tác sẽ xuất hiện khắp service; đối tác thêm field hoặc đổi mã là phải sửa nhiều nơi; test domain phải dựng JSON của đối tác; model nhỏ bé của mình biến thành model chung của hai bên.

ACL đứng giữa và làm ba việc:
1. **Biên nhận (adapter):** parse JSON/DTO thô, chỉ đọc các field cần, bỏ qua field lạ ({{campaign}}, {{debug}}) và không giữ Map thô trong domain.
2. **Dịch model (translator):** {{state}} được trim và viết hoa: "N"/"PENDING" thành NEW, "A"/"APPROVED" thành APPROVED, "R"/"DECLINED" thành REJECTED, mã còn lại thành UNKNOWN (hoặc từ chối nếu luật bắt buộc) — không đoán im lặng; {{amount}} và {{currency}} thành {{Money(123450, "USD")}} sau khi chuẩn hoá dấu ngăn nghìn, dấu thập phân và số chữ số lẻ theo từng loại tiền (USD/EUR 2 chữ số, VND/JPY 0).
3. **Dịch lỗi và hành vi:** mã lỗi đối tác thành enum của domain (Rejected, Duplicate, TemporarilyUnavailable); timeout trở thành "không rõ kết quả" cần tra soát, không phải thất bại chắc chắn; lời gọi ra ngoài mang idempotency key để retry không trừ tiền hai lần.

~~~seq
title: ACL dich model doi tac sang model domain
actors: OrderApp | ShippingACL | PartnerAPI | Domain
OrderApp -> ShippingACL: ship(orderId, address)
ShippingACL -> PartnerAPI: POST /orders
PartnerAPI --> ShippingACL: JSON state=A, fee=1.234,50
ShippingACL -> ShippingACL: bo field la, chuan hoa ma
ShippingACL --> Domain: Shipment(status=APPROVED)
~~~

ACL chỉ dịch, không chứa nghiệp vụ của domain: domain vẫn sở hữu port/interface, adapter nằm ở tầng infrastructure. Raw payload cần log lại để điều tra nhưng không log token hay bí mật; mã lạ phải được đếm và alert để phát hiện đối tác âm thầm đổi mã.

### Chia module theo nghiệp vụ thay vì theo tầng kỹ thuật
Sai lầm phổ biến ở monolith lớn: chia package cấp cao nhất theo tầng. Thêm một tính năng chạm mọi tầng, còn boundary giữa các nghiệp vụ thì không tồn tại.

~~~text
layer-first:                          bounded-context-first:
com.shop                              com.shop
  controller/ OrderController           order/    api application domain infrastructure
              ShippingController        shipping/ api application domain
  service/    OrderService                  infrastructure/acl/PartnerCarrierAdapter
              ShippingService           billing/  api application domain
  repository/ OrderRepository           shared/   Money, OrderId (chi value object on dinh)
              ShippingRepository
  model/      Order, Shipment
~~~
Trong mỗi bounded context vẫn có thể chia tầng (api/application/domain/infrastructure) — đó là chuyện bình thường. Điều sai là chia tầng ở **cấp cao nhất của cả hệ thống**. Quy tắc giữa các BC: chỉ gọi qua public API hoặc event; không import package internal, không join bảng chéo, không dùng chung repository, không phụ thuộc vòng. Có thể kiểm tra tự động bằng ArchUnit hoặc Spring Modulith test; {{shared}} chỉ chứa value object ổn định, không chứa entity hay CommonService.

### Ví dụ đời thực
Một công ty bán hàng tích hợp 4 đối tác giao hàng; mỗi đối tác có bộ mã trạng thái, mã tỉnh và định dạng phí riêng. Ban đầu code dùng một enum ShipmentStatus gồm 38 hằng số trộn mã của cả 4 đối tác, kèm chuỗi if theo tên đối tác. Hệ quả: 4 tháng có 11 sự cố khi một đối tác thêm trạng thái mới (API trả 500 hoặc map sai thành DELIVERED), thêm đối tác thứ 5 mất 3 tuần, test domain phải mock HTTP.

Sau khi vẽ context map, nhóm tách bounded context Shipping với domain enum 6 giá trị (CREATED, PICKED, IN_TRANSIT, DELIVERED, FAILED, UNKNOWN). Mỗi đối tác có một adapter ACL riêng: bỏ field lạ, map mã trạng thái, chuẩn hoá phí và mã tỉnh; mã lạ thành UNKNOWN kèm log và alert; lời gọi có idempotency key. ArchUnit cấm domain import SDK đối tác. Kết quả đo được: thêm đối tác thứ 5 mất 2 ngày chủ yếu viết bảng mapping và test; 6 tháng không còn sự cố rò mã đối tác vào domain; test domain chạy không cần mock HTTP; chi phí thêm một lớp mapping nhỏ (dưới 1 ms mỗi chiều) đổi lấy việc đổi đối tác không lan vào nghiệp vụ.

### Lỗi hay gặp
- Tách BC theo tầng kỹ thuật (controller/service/repository) hoặc theo bảng DB thay vì theo ngôn ngữ nghiệp vụ.
- Nghĩ bounded context phải là microservice: BC sống tốt trong modular monolith; tách service chỉ khi có lý do scale, deploy hoặc tổ chức.
- Mỗi subdomain một service một DB ngay từ ngày đầu: chi phí phân tán khi chưa cần.
- Shared kernel phình to thành thư mục Common chứa entity, DTO, tiện ích của mọi BC.
- ACL nhão: trả DTO hoặc Map thô vào domain; mã lạ fallback im lặng thành một trạng thái hợp lệ; gọi HTTP đối tác ngay trong transaction DB của domain; không có idempotency key.
- Coi context map là tài liệu trang trí một lần rồi bỏ, không cập nhật khi quan hệ thay đổi.

### Liên hệ phỏng vấn
Trả lời mẫu: "DDD chiến lược đi trước DDD chiến thuật. Tôi bắt đầu bằng việc phân loại subdomain theo giá trị cạnh tranh: core thì tự làm và đầu tư domain model giàu; supporting làm vừa đủ; generic mua hoặc dùng giải pháp chuẩn. Tiếp theo tôi tìm bounded context bằng cách nói chuyện với domain expert, liệt kê event và actor, chỗ nào từ đổi nghĩa thì tách. Ví dụ cùng chữ đơn nhưng bên bán hàng là ý định mua, bên giao hàng là kiện hàng, bên kế toán là chứng từ; gộp lại sẽ thành một entity 80 field và khóa chéo. Tôi vẽ context map ghi rõ quan hệ: customer/supplier khi hai nhóm hợp tác được, conformist khi upstream không sửa được, shared kernel chỉ cho vài value object ổn định, và anti-corruption layer khi tích hợp legacy hoặc đối tác để model của tôi không bị rò mã lạ. Về code, tôi chia package cấp cao nhất theo bounded context, bên trong mỗi context mới chia tầng, và dùng ArchUnit hoặc Spring Modulith để chặn import chéo. Khi làm ACL, tôi bỏ field lạ, chuẩn hoá mã, đổi tiền về đơn vị nhỏ nhất, mã lạ thành UNKNOWN kèm alert chứ không đoán bừa, và đặt idempotency key cho lời gọi ra ngoài."

> Senior tip: Hỏi "nếu tách đối tác giao hàng thứ 5 thì code nghiệp vụ phải sửa bao nhiêu file?" là cách nhanh nhất để kiểm tra ACL có thật hay chỉ là tên gọi. ACL tốt thì câu trả lời chỉ nằm trong package adapter của đối tác mới cùng bảng mapping và test của nó; grep codebase phần domain không thấy một mã trạng thái hay tên field JSON nào của đối tác.`,
  exercises: [
    {
      title: 'ACL chuyển order của đối tác sang model domain',
      prompt: `Đối tác gửi đơn hàng dạng cặp key-value thô trong {{PartnerOrder}}. Viết {{PartnerAcl.translate}} trả về {{DomainOrder}} đã chuẩn hoá:
- Bắt buộc có {{order_id}}, {{state}}, {{amount}}, {{currency}}; thiếu, null hoặc chỉ toàn khoảng trắng thì ném {{IllegalArgumentException}}.
- {{orderId}} = {{order_id}} sau trim.
- Trạng thái (trim, không phân biệt hoa thường): N/NEW/PENDING → NEW; A/APPROVED/CONFIRMED → APPROVED; R/REJECTED/DECLINED → REJECTED; mã khác → UNKNOWN.
- Tiền tệ (trim, viết hoa): 704/VND → VND; 840/USD → USD; 978/EUR → EUR; 392/JPY → JPY; mã khác → IllegalArgumentException.
- {{amount}} dùng dấu chấm ngăn nghìn, dấu phẩy thập phân (ví dụ 1.234,50 hoặc 1.234.567). Phần dấu phẩy (nếu có) chỉ được chứa chữ số và tối đa số chữ số lẻ của tiền tệ: VND/JPY là 0, USD/EUR là 2; vượt hoặc ký tự lạ thì ném IllegalArgumentException. Đổi về đơn vị nhỏ nhất dưới dạng {{long}}.
- Bỏ qua mọi field khác (campaign, debug…) và không mang dữ liệu thô của đối tác vào {{DomainOrder}}.`,
      starter: `import java.util.*;

enum OrderStatus { NEW, APPROVED, REJECTED, UNKNOWN }

final class Money {
    final long amountMinor;
    final String currency;
    Money(long amountMinor, String currency) {
        this.amountMinor = amountMinor;
        this.currency = currency;
    }
}

final class DomainOrder {
    final String orderId;
    final Money total;
    final OrderStatus status;
    DomainOrder(String orderId, Money total, OrderStatus status) {
        this.orderId = orderId;
        this.total = total;
        this.status = status;
    }
}

class PartnerOrder {
    private final Map<String, String> fields;
    PartnerOrder(Map<String, String> fields) { this.fields = fields; }
    String get(String key) { return fields == null ? null : fields.get(key); }
}

class PartnerAcl {
    DomainOrder translate(PartnerOrder raw) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    interface Case { String run(); }
    static void check(String name, Case c) {
        total++;
        try {
            String err = c.run();
            if (err == null) { passed++; System.out.println("PASS " + name); }
            else System.out.println("FAIL " + name + ": " + err);
        } catch (Throwable t) {
            System.out.println("FAIL " + name + ": " + t);
        }
    }
    static Map<String, String> payload(String... kv) {
        Map<String, String> m = new HashMap<>();
        for (int i = 0; i + 1 < kv.length; i += 2) m.put(kv[i], kv[i + 1]);
        return m;
    }
    static boolean throwsIae(Case c) {
        try { c.run(); return false; }
        catch (IllegalArgumentException e) { return true; }
        catch (Throwable t) { return false; }
    }
    static String expect(DomainOrder o, String id, long minor, String cur, OrderStatus st) {
        if (o == null) return "ket qua null";
        if (!id.equals(o.orderId)) return "orderId=" + o.orderId;
        if (o.total == null) return "total null";
        if (o.total.amountMinor != minor) return "amountMinor=" + o.total.amountMinor + " mong doi " + minor;
        if (!cur.equals(o.total.currency)) return "currency=" + o.total.currency + " mong doi " + cur;
        if (o.status != st) return "status=" + o.status + " mong doi " + st;
        return null;
    }
    public static void main(String[] args) {
        check("chuan hoa approved va bo field la", () -> {
            Map<String, String> f = payload(
                "order_id", " P-1001 ",
                "state", " a ",
                "amount", "1.234,50",
                "currency", "840",
                "campaign", "Tet2026",
                "debug", "retry=2");
            DomainOrder o = new PartnerAcl().translate(new PartnerOrder(f));
            return expect(o, "P-1001", 123450L, "USD", OrderStatus.APPROVED);
        });
        check("VND scale 0 va ma so 704", () -> {
            Map<String, String> f = payload(
                "order_id", "P-2002",
                "state", "pending",
                "amount", "1.234.567",
                "currency", " 704 ");
            DomainOrder o = new PartnerAcl().translate(new PartnerOrder(f));
            return expect(o, "P-2002", 1234567L, "VND", OrderStatus.NEW);
        });
        check("EUR mot chu so thap phan va DECLINED", () -> {
            Map<String, String> f = payload(
                "order_id", "P-3003",
                "state", "DECLINED",
                "amount", "10,5",
                "currency", "eur");
            DomainOrder o = new PartnerAcl().translate(new PartnerOrder(f));
            return expect(o, "P-3003", 1050L, "EUR", OrderStatus.REJECTED);
        });
        check("ma trang thai la thanh UNKNOWN khong doan", () -> {
            Map<String, String> f = payload(
                "order_id", "P-4004",
                "state", "X-HOLD",
                "amount", "0",
                "currency", "JPY");
            DomainOrder o = new PartnerAcl().translate(new PartnerOrder(f));
            return expect(o, "P-4004", 0L, "JPY", OrderStatus.UNKNOWN);
        });
        check("thieu field bat buoc hoac order_id rong", () -> {
            boolean missing = throwsIae(() -> {
                new PartnerAcl().translate(new PartnerOrder(payload("order_id", "P-5005", "state", "N", "amount", "100")));
                return null;
            });
            boolean blank = throwsIae(() -> {
                new PartnerAcl().translate(new PartnerOrder(payload("order_id", "   ", "state", "N", "amount", "100", "currency", "VND")));
                return null;
            });
            if (!missing) return "thieu currency phai nem IllegalArgumentException";
            if (!blank) return "order_id rong phai nem IllegalArgumentException";
            return null;
        });
        check("tien te la hoac qua so thap phan", () -> {
            boolean badCur = throwsIae(() -> {
                new PartnerAcl().translate(new PartnerOrder(payload("order_id", "P-6006", "state", "N", "amount", "100", "currency", "999")));
                return null;
            });
            boolean usd3 = throwsIae(() -> {
                new PartnerAcl().translate(new PartnerOrder(payload("order_id", "P-6006", "state", "N", "amount", "10,999", "currency", "USD")));
                return null;
            });
            boolean vndFrac = throwsIae(() -> {
                new PartnerAcl().translate(new PartnerOrder(payload("order_id", "P-6006", "state", "N", "amount", "1.234,5", "currency", "VND")));
                return null;
            });
            boolean malformed = throwsIae(() -> {
                new PartnerAcl().translate(new PartnerOrder(payload("order_id", "P-6006", "state", "N", "amount", "12,3,4", "currency", "USD")));
                return null;
            });
            if (!badCur) return "currency 999 phai nem IllegalArgumentException";
            if (!usd3) return "USD 10,999 vuot 2 chu so phai nem IllegalArgumentException";
            if (!vndFrac) return "VND co phan thap phan phai nem IllegalArgumentException";
            if (!malformed) return "amount sai dinh dang phai nem IllegalArgumentException";
            return null;
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

enum OrderStatus { NEW, APPROVED, REJECTED, UNKNOWN }

final class Money {
    final long amountMinor;
    final String currency;
    Money(long amountMinor, String currency) {
        this.amountMinor = amountMinor;
        this.currency = currency;
    }
}

final class DomainOrder {
    final String orderId;
    final Money total;
    final OrderStatus status;
    DomainOrder(String orderId, Money total, OrderStatus status) {
        this.orderId = orderId;
        this.total = total;
        this.status = status;
    }
}

class PartnerOrder {
    private final Map<String, String> fields;
    PartnerOrder(Map<String, String> fields) { this.fields = fields; }
    String get(String key) { return fields == null ? null : fields.get(key); }
}

class PartnerAcl {
    DomainOrder translate(PartnerOrder raw) {
        String orderId = required(raw, "order_id");
        String state = required(raw, "state");
        String amountText = required(raw, "amount");
        String currencyRaw = required(raw, "currency").toUpperCase(Locale.ROOT);
        String currency = normalizeCurrency(currencyRaw);
        long amountMinor = parseAmountMinor(amountText, scaleOf(currency));
        return new DomainOrder(orderId, new Money(amountMinor, currency), mapStatus(state));
    }

    private static String required(PartnerOrder raw, String key) {
        String v = raw == null ? null : raw.get(key);
        if (v == null || v.trim().isEmpty()) throw new IllegalArgumentException("missing " + key);
        return v.trim();
    }

    private static String normalizeCurrency(String code) {
        switch (code) {
            case "704": case "VND": return "VND";
            case "840": case "USD": return "USD";
            case "978": case "EUR": return "EUR";
            case "392": case "JPY": return "JPY";
            default: throw new IllegalArgumentException("unknown currency " + code);
        }
    }

    private static int scaleOf(String currency) {
        if ("USD".equals(currency) || "EUR".equals(currency)) return 2;
        return 0;
    }

    private static OrderStatus mapStatus(String rawState) {
        String s = rawState.trim().toUpperCase(Locale.ROOT);
        switch (s) {
            case "N": case "NEW": case "PENDING": return OrderStatus.NEW;
            case "A": case "APPROVED": case "CONFIRMED": return OrderStatus.APPROVED;
            case "R": case "REJECTED": case "DECLINED": return OrderStatus.REJECTED;
            default: return OrderStatus.UNKNOWN;
        }
    }

    private static long parseAmountMinor(String text, int scale) {
        String t = text.trim();
        if (t.isEmpty()) throw new IllegalArgumentException("empty amount");
        String intPart = t;
        String fracPart = "";
        int comma = t.indexOf(',');
        if (comma >= 0) {
            if (t.indexOf(',', comma + 1) >= 0) throw new IllegalArgumentException("bad amount");
            intPart = t.substring(0, comma);
            fracPart = t.substring(comma + 1);
            if (fracPart.isEmpty() || !digitsOnly(fracPart)) throw new IllegalArgumentException("bad amount");
            if (fracPart.length() > scale) throw new IllegalArgumentException("too many decimals");
        }
        if (intPart.isEmpty() || intPart.startsWith(".") || intPart.endsWith(".") || intPart.contains("..")) {
            throw new IllegalArgumentException("bad amount");
        }
        String digits = intPart.replace(".", "");
        if (digits.isEmpty() || !digitsOnly(digits)) throw new IllegalArgumentException("bad amount");
        String normalized = fracPart.isEmpty() ? digits : digits + "." + fracPart;
        try {
            return new BigDecimal(normalized).movePointRight(scale).longValueExact();
        } catch (ArithmeticException e) {
            throw new IllegalArgumentException("amount out of range");
        }
    }

    private static boolean digitsOnly(String s) {
        if (s == null || s.isEmpty()) return false;
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c < '0' || c > '9') return false;
        }
        return true;
    }
}`,
      hints: [
        'Trong {{translate}}: đọc từng field qua {{raw.get(key)}}, trim và kiểm tra null/rỗng; thiếu field bắt buộc thì ném {{IllegalArgumentException}}.',
        'Tách hàm chuẩn hoá currency (switch trên mã số và chữ) và trạng thái (switch trên chuỗi viết hoa); trả {{OrderStatus.UNKNOWN}} cho mã lạ thay vì đoán.',
        'Tiền: tách phần nguyên/phần lẻ theo dấu phẩy, bỏ dấu chấm ngăn nghìn, kiểm tra ký tự và số chữ số lẻ không vượt scale, rồi dùng {{new BigDecimal(...)}} với {{movePointRight(scale).longValueExact()}}; bắt {{ArithmeticException}} và ném lại {{IllegalArgumentException}}.',
      ],
      explain: `ACL là nơi **duy nhất** biết định dạng của đối tác. {{translate}} làm ba việc: đọc field bắt buộc (thiếu hoặc rỗng thì ném ngay), chuẩn hoá mã trạng thái và tiền tệ, đổi số tiền sang đơn vị nhỏ nhất ({{long}}) theo scale của từng tiền tệ. Mọi field lạ như campaign hay debug bị bỏ qua vì {{PartnerOrder.get}} chỉ được gọi với các key trong hợp đồng; {{DomainOrder}} chỉ chứa kiểu của domain.

Lỗi hay gặp: trả thẳng Map/DTO của đối tác vào domain; map mã lạ im lặng thành một trạng thái hợp lệ (ví dụ mặc định APPROVED); quên trim hoặc phân biệt hoa thường; dùng {{Double}}/{{Float}} cho tiền gây sai số; bỏ dấu chấm ngăn nghìn mà quên dấu phẩy thập phân; không kiểm tra số chữ số lẻ nên VND bị chia lẻ hoặc USD bị mất phần xu; ném lỗi chung chung không có key bị thiếu.`,
    },
  ],
  check: [
    {
      q: 'Vì sao cần anti-corruption layer khi tích hợp đối tác hoặc hệ legacy?',
      options: [
        'Để gọi API đối tác nhanh hơn',
        'Để model domain chỉ dùng ngôn ngữ của mình, đổi đối tác hoặc field lạ không lan vào nghiệp vụ',
        'Để đối tác đọc trực tiếp database của mình',
        'Để bỏ hẳn việc kiểm tra dữ liệu ở biên',
      ],
      answer: 1,
      explain: 'ACL dịch model của đối tác sang model domain và dịch lỗi về enum của domain. Nhờ đó thay đổi schema hay mã lỗi của đối tác chỉ sửa ở adapter, domain không bị rò khái niệm lạ; ACL không làm API nhanh hơn và không thay thế validate biên.',
    },
    {
      q: 'Loại subdomain nào nên ưu tiên mua hoặc dùng giải pháp chuẩn thay vì tự xây?',
      options: ['Core', 'Supporting', 'Generic', 'Tất cả đều phải tự xây'],
      answer: 2,
      explain: 'Generic là bài toán phổ biến như đăng nhập, gửi mail, tìm kiếm cơ bản — không tạo khác biệt cạnh tranh nên mua hoặc dùng thư viện/dịch vụ. Core nên tự làm và đầu tư người giỏi; supporting làm vừa đủ, có thể thuê ngoài.',
    },
    {
      q: 'Shared kernel giữa hai bounded context nên chứa gì?',
      options: [
        'Toàn bộ entity và repository dùng chung',
        'Một phần model nhỏ, ổn định như Money hay OrderId, có thỏa thuận phối hợp khi đổi',
        'DTO của mọi đối tác tích hợp',
        'Cả database dùng chung',
      ],
      answer: 1,
      explain: 'Shared kernel càng lớn chi phí phối hợp càng cao và dễ biến thành thư mục Common đầy entity. Chỉ chia sẻ một phần model nhỏ, thực sự ổn định và được cả hai team cùng bảo trì; dữ liệu dùng chung hay entity chung là ranh giới bị phá.',
    },
    {
      q: 'Đối tác gửi mã trạng thái không có trong bảng mapping của ACL. Cách xử lý đúng là gì?',
      options: [
        'Gán mặc định APPROVED để không chặn đơn',
        'Bỏ qua im lặng field đó',
        'Trả UNKNOWN hoặc từ chối tùy luật nghiệp vụ, đồng thời log/alert để phát hiện đối tác đổi mã',
        'Lưu nguyên Map thô của đối tác vào entity domain',
      ],
      answer: 2,
      explain: 'Mã lạ là tín hiệu đối tác đã đổi hợp đồng; đoán bừa hoặc nuốt im lặng sẽ tạo trạng thái sai. Domain chỉ nhận mã đã biết hoặc UNKNOWN có đường xử lý rõ, còn adapter log/alert để điều tra và cập nhật mapping.',
    },
  ],
  related: ['architecture-090', 'architecture-019', 'architecture-005'],
  tags: ['DDD', 'bounded context', 'context map', 'anti-corruption layer', 'subdomain', 'modular monolith'],
},
{
  id: 'lesson-architecture-024',
  track: 'architecture',
  order: 24,
  title: 'CQRS thực tế: tách ghi/đọc, read model bất đồng bộ, versioning và khi nào không nên dùng',
  level: 'senior',
  minutes: 35,
  goals: [
    'Tách command và query, phân biệt 3 mức CQRS (cùng DB, read model riêng cập nhật bất đồng bộ, kèm event sourcing) và chi phí từng mức',
    'Thiết kế luồng ghi outbox → relay → projector, xử lý event trùng/sai thứ tự, đo projection lag và xử lý read-your-writes khi read model còn trễ',
    'Versioning event, projector và read model (shadow/rebuild), nhận diện các trường hợp KHÔNG nên dùng CQRS',
  ],
  body: `**Tóm tắt:** CQRS (Command Query Responsibility Segregation) tách mô hình ghi (command) khỏi mô hình đọc (query) để mỗi bên tối ưu cho mục đích riêng: ghi giữ luật nghiệp vụ và nhất quán, đọc phục vụ truy vấn nhanh trên read model đã làm phẳng. Ở dạng thực dụng, command ghi DB chuẩn hoá cùng một dòng outbox trong một transaction; relay đẩy event lên broker; projector cập nhật read model **bất đồng bộ**, nên hệ thống chỉ **nhất quán cuối cùng** (eventual consistency). Cái giá là lag, event trùng/sai thứ tự, versioning và rebuild — vì vậy CQRS không phải mặc định, và đa số hệ thống CRUD không nên dùng. Cơ chế projector idempotent cộng buffer đã học ở bài CQRS và read model (lesson-architecture-011); bài này tập trung vào quyết định, luồng outbox, xử lý nhất quán cuối và vận hành.

### Vì sao một model không tối ưu cho cả ghi và đọc
Một bảng Orders chuẩn hoá (3NF) ghi nhanh và đúng: mỗi sự thật nằm một nơi, transaction ngắn, khóa dòng nhỏ. Nhưng màn hình seller cần danh sách đơn kèm tên khách, tổng tiền sau giảm giá, số món, trạng thái giao mới nhất, đã hoàn tiền chưa: join 7 bảng, group by, sort, filter tổ hợp. Hai lối đi sai:
- Thêm nhiều index và cột tổng hợp vào bảng ghi để phục vụ đọc: ghi chậm đi, khóa lâu hơn, mỗi index là một cấu trúc phải cập nhật; một câu UPDATE giờ chạm nhiều trang.
- Denormalize thẳng vào model ghi: cùng một sự thật nằm ở 3 nơi, code phải cập nhật đồng bộ, lệch dữ liệu là chuyện sớm muộn.

CQRS tách hai việc: command model chỉ lo ghi đúng và giữ invariant; query model chỉ lo trả lời nhanh, có thể là bảng phẳng, cache, search index hay báo cáo, được cập nhật từ thay đổi của command model.

### CQRS là một phổ: chọn mức thấp nhất đủ dùng
| Mức | Cách làm | Nhất quán | Chi phí | Phù hợp khi |
|---|---|---|---|---|
| 1. Tách trong cùng DB/module | Command service ghi bảng chuẩn hoá; query service đọc bằng SQL tối ưu, view hoặc materialized view | Mạnh (cùng transaction) | Thấp | Đa số hệ thống: tách trách nhiệm, query riêng, chưa cần broker |
| 2. Read model riêng, cập nhật bất đồng bộ | Outbox, relay/broker và projector sang bảng đọc, cache hoặc search riêng | Nhất quán cuối (lag mili giây tới vài giây) | Trung bình: projector, lag, dedup, rebuild | Đọc nặng hơn ghi nhiều lần, nhiều màn hình/báo cáo, cần rebuild view |
| 3. CQRS + Event Sourcing | Event store là nguồn sự thật, state dựng lại từ event, read model chiếu từ event | Nhất quán cuối | Cao | Cần audit, time-travel, replay làm nguồn sự thật (bài event sourcing) |

Ở mức 1, bạn vẫn có CQRS theo nghĩa tách command và query nhưng không có eventual consistency. Đừng nhảy lên mức 2 khi chưa đo được nhu cầu thực: nếu chỉ một vài query chậm, index đúng, materialized view, read replica hoặc cache thường giải quyết được với chi phí nhỏ hơn nhiều.

### Luồng thực tế mức 2: outbox, relay, projector
~~~seq
title: CQRS - command ghi outbox, projector cap nhat read model
actors: Client | Command | WriteDB | Relay | Projector | ReadDB
Client -> Command: PlaceOrder
Command -> WriteDB: insert order + outbox (1 tx)
WriteDB --> Command: committed, version=5
Relay -> WriteDB: poll outbox chua gui
WriteDB --> Relay: OrderPlaced v5
Relay --> Projector: publish event (at-least-once)
Projector -> ReadDB: upsert view neu version=5
Client -> ReadDB: GET /orders
ReadDB --> Client: view (lag vai tram ms)
~~~
Các bước và lý do:
1. **Command handler** kiểm tra quyền, tải aggregate, chạy luật nghiệp vụ, ghi thay đổi **và** một dòng outbox (eventId, aggregateId, version, type, payload, schemaVersion) trong **cùng một transaction**. Vì sao phải outbox: DB và broker là hai hệ thống, không có transaction chung. Ghi DB xong rồi publish thì crash giữa chừng là mất event, read model không bao giờ biết; publish trước rồi commit thì transaction rollback nhưng consumer đã thấy event, read model có dữ liệu ma. Ghi outbox cùng transaction biến hai việc thành một commit atomic; event chỉ tồn tại nếu nghiệp vụ đã commit.
2. **Relay** (polling bảng outbox hoặc CDC như Debezium đọc WAL) lấy các dòng chưa gửi, publish lên Kafka/RabbitMQ rồi đánh dấu đã gửi. Nếu crash sau publish trước khi đánh dấu, relay publish lại: broker vì vậy là **at-least-once**, không phải exactly-once. Đây là lý do projector bắt buộc idempotent.
3. **Projector** nhận event, cập nhật read model và ghi nhận offset/version đã áp dụng. Nếu event và việc ghi version không cùng transaction ở read store, phải thiết kế upsert theo version (ví dụ chỉ update khi version mới hơn) để chạy lại vẫn đúng.
4. **Read model trễ có chủ đích**: **projection lag** = vị trí mới nhất của luồng/aggregate trừ vị trí đã chiếu, đo p50/p99. SLO ví dụ p99 dưới 500 ms lúc thường, alert khi vượt 5 s; lag tăng liên tục là projector chậm, lỗi hoặc thiếu event.

### Eventual consistency từ góc người dùng
Người dùng vừa bấm Lưu, API trả về 201 kèm id và version; ngay sau đó màn hình danh sách đọc read model chưa thấy bản ghi. Đây là bài toán **read-your-writes**, không phải bug nếu đã thiết kế rõ. Các cách xử lý:

| Cách | Cơ chế | Đánh đổi |
|---|---|---|
| Chờ theo version | Client nhận version/id, poll endpoint đọc đến khi thấy version ≥ vừa ghi | Đơn giản, đúng; thêm endpoint/trạng thái và chờ vài trăm ms |
| Đọc write side cho bản ghi vừa sửa | Command trả id; màn hình chi tiết đọc write DB trong vài giây đầu | Đúng ngay; vẫn phải scale đọc write side một phần |
| Cập nhật lạc quan | UI hiển thị ngay từ dữ liệu command trả về, rollback nếu lỗi | UX mượt; xử lý lỗi/conflict phức tạp hơn |
| Chấp nhận trễ và hiển thị trạng thái | Ghi "đang đồng bộ", tự refresh | Dễ làm; người dùng thấy dữ liệu trễ |

Quy tắc cứng: luật nghiệp vụ cần đúng ngay (số dư khả dụng trước khi rút, tồn kho trước khi xác nhận bán, kiểm tra trùng mã) phải đọc hoặc khóa trên **write side**, không đọc read model bất đồng bộ. Read model là bản chiếu phục vụ hiển thị/tìm kiếm, không phải nguồn quyết định nhất quán.

### Versioning và projector idempotent
Mỗi event mang: {{eventId}} (định danh duy nhất để dedup), {{aggregateId}}, {{version}} (1, 2, 3… tăng theo từng aggregate, không dùng timestamp vì đồng hồ các máy lệch nhau), {{type}}, payload và {{schemaVersion}} của payload.

Projector giữ hai chốt:
- **Idempotent:** bỏ qua nếu {{eventId}} đã xử lý; bỏ qua nếu {{version <= lastApplied(aggregateId)}}. Hai chốt bổ sung nhau: version bảo vệ khi event bị phát lại với id mới, eventId bảo vệ khi producer gửi trùng cùng một event.
- **Đúng thứ tự:** chỉ áp dụng khi {{version == lastApplied + 1}}; nếu lớn hơn thì **đệm (buffer)** theo aggregate; khi lấp đủ khoảng trống thì apply tiếp chuỗi trong buffer. Event trùng hoặc cũ bị bỏ. Nếu một khoảng trống tồn tại quá lâu (mất event), phải alert và reconcile/rebuild từ event log, không tự nhảy cóc áp dụng.

Lưu {{lastApplied}} và danh sách eventId đã xử lý **bền vững** (cùng transaction với read model nếu cùng DB). Nếu chỉ giữ trong bộ nhớ, restart sẽ áp dụng lại và cộng tiền hoặc tăng số lượng hai lần. Trong Kafka, dùng {{aggregateId}} làm partition key để cùng aggregate đi vào một partition (bảo đảm thứ tự trong partition), nhưng projector vẫn phòng thủ vì rebalance và retry vẫn có thể tạo trùng.

### Versioning read model: shadow và rebuild
Khi đổi công thức chiếu (ví dụ tổng tiền thêm phí giao, đổi cách gộp trạng thái, đổi kiểu dữ liệu cột), đừng sửa bảng read model đang chạy rồi hy vọng mọi thứ khớp. Làm projection phiên bản mới:
1. Tạo bảng/view v2 (hoặc cột mới với tên khác) và một projector v2 đọc lại event log/outbox từ đầu (hoặc từ checkpoint cũ).
2. Chạy song song với v1; theo dõi lag; chạy job so sánh/reconcile theo mẫu hoặc toàn bộ ban đêm.
3. Khi lệch bằng 0 và ổn định qua một chu kỳ (ví dụ 2 ngày), chuyển đọc sang v2, giữ v1 để rollback nhanh.
4. Sau khi v2 ổn định mới bỏ v1 và dọn projector cũ.

Việc này chỉ khả thi nếu bạn giữ event log/outbox đủ dài và payload có {{schemaVersion}}. Không có event đủ, không thể rebuild chính xác — lúc đó chỉ còn cách chấp nhận dữ liệu cũ hoặc backfill từ write DB và phải chấp nhận trạng thái trung gian. Event schema tiến hoá theo hướng tương thích: thêm field có giá trị mặc định, không xoá hay đổi nghĩa field; thay đổi phá vỡ thì tạo event type mới (V2) hoặc upcaster khi đọc.

### Khi nào KHÔNG nên dùng CQRS
- **CRUD đơn giản, back-office, admin:** đọc và ghi cùng shape, cùng tần suất; thêm projector, lag, dedup, replay chỉ tăng mã nguồn và thời gian debug, không đổi lại lợi ích gì.
- **Cần nhất quán mạnh ở hầu hết luồng:** nếu sau khi ghi người dùng phải thấy ngay trong nhiều màn hình/báo cáo và luật liên tục kiểm tra dữ liệu vừa ghi, bạn sẽ phải thêm lối đọc write side cho gần hết màn hình, mất lợi ích chính.
- **Team chưa có nền tảng vận hành:** chưa có outbox, broker, monitor lag, dead-letter queue, quy trình replay/rebuild và người on-call hiểu projector. Chi phí vận hành lớn hơn lợi ích.
- **Chưa đo được nhu cầu:** nếu chỉ vài query chậm, hãy thử index đúng, materialized view, read replica, cache, phân trang trước. Chỉ nâng lên read model bất đồng bộ khi có số liệu về p99, tỉ lệ đọc/ghi, số màn hình và nhu cầu rebuild.
- **Dùng CQRS như cái cớ tách microservices:** hai module ghi/đọc trong cùng monolith là CQRS hợp lệ và thường là đích đúng; tách service là quyết định độc lập.

Dấu hiệu nên dùng: một dữ liệu phục vụ nhiều màn hình/báo cáo với truy vấn khác nhau; đọc nhiều hơn ghi hàng chục lần; cần search/full-text hoặc tổng hợp phức tạp; cần rebuild view khi đổi công thức; read và write cần scale hoặc hạ tầng khác nhau; team đủ người sở hữu việc vận hành.

### Ví dụ đời thực
Một sàn thương mại điện tử vừa: 200.000 đơn/ngày, giờ cao điểm 600 đơn/phút (khoảng 10 đơn/s), seller xem danh sách đơn 5.000 request/s lúc peak. Ban đầu một PostgreSQL: màn hình seller p99 1.8 s vì join 7 bảng; thêm index cho báo cáo làm ghi chậm 35% và khóa dòng tăng.

Nhóm chuyển sang CQRS mức 2: command ghi bảng chuẩn hoá và outbox trong cùng transaction; relay publish Kafka; projector 2 instance cập nhật bảng {{seller_order_view}} đã gộp sẵn tên khách, tổng tiền, số món, trạng thái mới nhất; lưu {{last_applied_version}} và dedup {{event_id}} cùng transaction với read model. Kết quả: p99 đọc 40 ms, lag p99 250 ms lúc thường và 1.2 s lúc sale; alert khi lag vượt 5 s hoặc có gap quá 60 s.

Một đợt rebalance partition làm event version 5 đến trước version 4 và một event thanh toán bị gửi lại. Nhờ version cộng buffer và dedup, read model cuối cùng vẫn đúng; 12 đơn hiển thị chậm khoảng 800 ms, UI ghi "đang đồng bộ" nên chấp nhận được. Hai tháng sau phát hiện công thức tổng tiền thiếu phí giao: nhóm tạo view v2 shadow, chiếu lại 12 triệu event trên replica mất 15 phút, so sánh hai view trong 2 ngày lệch 0, chuyển đọc sang v2 và giữ v1 để rollback. Sau một quý: p99 đọc giảm từ 1.8 s xuống 40 ms, ghi không còn bị index báo cáo làm chậm, 0 sai lệch; đổi lại phải vận hành thêm relay, hai projector, bảng dedup, dashboard lag và runbook rebuild.

### Lỗi hay gặp
- Dùng CQRS cho CRUD nhỏ mà không có số liệu lợi ích.
- Publish event trực tiếp trong transaction hoặc ghi DB rồi mới publish thiếu outbox dẫn tới mất event hoặc event ma khi rollback.
- Projector không idempotent hoặc chỉ lưu {{lastApplied}} trong bộ nhớ: restart là cộng tiền/tăng số lượng lần nữa.
- Sắp xếp event theo timestamp thay vì version; bỏ event đến sớm thay vì đệm; không có cảnh báo khi gap kéo dài.
- Đọc read model cho luật cần nhất quán ngay (số dư, tồn kho) dẫn tới quyết định sai trên dữ liệu cũ.
- Không giữ event log/outbox đủ lâu hoặc không có {{schemaVersion}} nên không thể rebuild hay nâng cấp projection.
- Sửa trực tiếp read model đang chạy khi đổi công thức, không có shadow/so sánh/rollback.
- Không đo projection lag, không có alert, không có reconcile định kỳ hay xử lý poison message/DLQ.

### Liên hệ phỏng vấn
Trả lời mẫu: "CQRS với tôi là quyết định tách model ghi khỏi model đọc, không phải lúc nào cũng kèm event sourcing. Tôi bắt đầu ở mức nhẹ: tách command service và query service trong cùng DB, query dùng SQL hoặc materialized view tối ưu; chỉ khi đọc nặng gấp hàng chục lần ghi, nhiều màn hình/báo cáo hoặc cần rebuild view thì mới tách read model cập nhật bất đồng bộ. Khi đó command ghi bảng chuẩn hoá và outbox trong cùng transaction để không mất event; relay publish at-least-once lên Kafka; projector idempotent theo eventId và version, đệm event đến sớm, lưu lastApplied cùng transaction với read model. Tôi chấp nhận eventual consistency nên có SLO cho projection lag và cách xử lý read-your-writes: trả version cho client chờ, hoặc đọc write side cho bản ghi vừa sửa; luật cần đúng ngay như số dư, tồn kho thì không đọc read model. Khi đổi công thức chiếu, tôi dựng read model v2 shadow, chiếu lại từ event log, so sánh rồi cutover, giữ v1 để rollback. Tôi không dùng CQRS cho CRUD nhỏ, back-office hoặc team chưa vận hành được lag, DLQ và replay."

> Senior tip: Câu hỏi kiểm tra độ chín về CQRS không phải "projector xử lý trùng thế nào" mà là "read model trễ 2 giây thì màn hình nào của bạn sai và bạn đo lag bằng gì?". Nếu không trả lời được hai ý đó thì chưa nên bật CQRS mức 2; hãy tách command/query trong cùng DB trước, đo p99 và tỉ lệ đọc/ghi, rồi chỉ nâng mức khi số liệu chứng minh.`,
  exercises: [
    {
      title: 'Projector read model tồn kho: idempotent theo eventId/version và đệm event đến sớm',
      prompt: `Viết {{StockProjector}} dựng read model tồn kho từ chuỗi event. Mỗi {{Event}} có {{eventId}}, {{productId}}, {{version}} (bắt đầu từ 1, tăng dần trên từng sản phẩm), {{type}}, {{qty}}.
- {{project(Event)}}: bỏ qua event có {{eventId}} đã thấy (kể cả nếu version khác); bỏ qua nếu {{version <= lastApplied}} của sản phẩm; nếu {{version == lastApplied + 1}} thì áp dụng rồi áp dụng tiếp các event đang đệm liên tiếp theo version; nếu lớn hơn {{lastApplied + 1}} thì đệm lại chờ.
- Khi áp dụng event: StockAdded cộng onHand; StockReserved cộng reserved; StockShipped trừ cả onHand lẫn reserved; StockReleased trừ reserved; cập nhật {{appliedVersion}} của view.
- {{view(productId)}} trả {{StockView}} hiện tại hoặc {{null}} nếu chưa áp dụng event nào cho sản phẩm đó. Sản phẩm mới chỉ có event version 2, 3 trong buffer thì view vẫn null cho tới khi version 1 tới.`,
      starter: `import java.util.*;

class Event {
    final String eventId;
    final String productId;
    final int version;
    final String type;
    final int qty;
    Event(String eventId, String productId, int version, String type, int qty) {
        this.eventId = eventId;
        this.productId = productId;
        this.version = version;
        this.type = type;
        this.qty = qty;
    }
}

class StockView {
    String productId;
    int onHand;
    int reserved;
    int appliedVersion;
}

class StockProjector {
    void project(Event e) {
        throw new UnsupportedOperationException("TODO");
    }

    StockView view(String productId) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    interface Case { String run(); }
    static void check(String name, Case c) {
        total++;
        try {
            String err = c.run();
            if (err == null) { passed++; System.out.println("PASS " + name); }
            else System.out.println("FAIL " + name + ": " + err);
        } catch (Throwable t) {
            System.out.println("FAIL " + name + ": " + t);
        }
    }
    static String expect(StockView v, String id, int onHand, int reserved, int ver) {
        if (v == null) return "view null";
        if (!id.equals(v.productId)) return "productId=" + v.productId;
        if (v.onHand != onHand) return "onHand=" + v.onHand + " mong doi " + onHand;
        if (v.reserved != reserved) return "reserved=" + v.reserved + " mong doi " + reserved;
        if (v.appliedVersion != ver) return "appliedVersion=" + v.appliedVersion + " mong doi " + ver;
        return null;
    }
    public static void main(String[] args) {
        check("chuoi dung thu tu", () -> {
            StockProjector p = new StockProjector();
            p.project(new Event("e1", "P1", 1, "StockAdded", 100));
            p.project(new Event("e2", "P1", 2, "StockReserved", 30));
            p.project(new Event("e3", "P1", 3, "StockShipped", 10));
            p.project(new Event("e4", "P1", 4, "StockReleased", 5));
            return expect(p.view("P1"), "P1", 90, 15, 4);
        });
        check("sai thu tu duoc dem cho toi khi du gap", () -> {
            StockProjector p = new StockProjector();
            Event e1 = new Event("e1", "P1", 1, "StockAdded", 100);
            Event e2 = new Event("e2", "P1", 2, "StockReserved", 30);
            Event e3 = new Event("e3", "P1", 3, "StockShipped", 10);
            Event e4 = new Event("e4", "P1", 4, "StockReleased", 5);
            p.project(e1);
            p.project(e3);
            p.project(e4);
            String mid = expect(p.view("P1"), "P1", 100, 0, 1);
            if (mid != null) return "sau e1,e3,e4: " + mid;
            p.project(e2);
            return expect(p.view("P1"), "P1", 90, 15, 4);
        });
        check("eventId trung bi bo qua ke ca version khac", () -> {
            StockProjector p = new StockProjector();
            p.project(new Event("e1", "P1", 1, "StockAdded", 100));
            p.project(new Event("e1", "P1", 2, "StockAdded", 999));
            p.project(new Event("e2", "P1", 2, "StockReserved", 30));
            return expect(p.view("P1"), "P1", 100, 30, 2);
        });
        check("trung version voi eventId moi khong ap dung lai", () -> {
            StockProjector p = new StockProjector();
            p.project(new Event("a1", "P1", 1, "StockAdded", 100));
            p.project(new Event("a2", "P1", 2, "StockReserved", 30));
            p.project(new Event("x2", "P1", 2, "StockReserved", 1000));
            return expect(p.view("P1"), "P1", 100, 30, 2);
        });
        check("nhieu san pham xen ke doc lap", () -> {
            StockProjector p = new StockProjector();
            p.project(new Event("e1", "P1", 1, "StockAdded", 100));
            p.project(new Event("f2", "P2", 2, "StockReserved", 20));
            p.project(new Event("e2", "P1", 2, "StockReserved", 30));
            p.project(new Event("f1", "P2", 1, "StockAdded", 50));
            p.project(new Event("e3", "P1", 3, "StockShipped", 10));
            p.project(new Event("e4", "P1", 4, "StockReleased", 5));
            String a = expect(p.view("P1"), "P1", 90, 15, 4);
            if (a != null) return "P1: " + a;
            return expect(p.view("P2"), "P2", 50, 20, 2);
        });
        check("san pham moi chi co event tuong lai thi view null", () -> {
            StockProjector p = new StockProjector();
            p.project(new Event("g3", "P3", 3, "StockShipped", 2));
            if (p.view("P3") != null) return "P3 chua co v1 ma view khong null";
            if (p.view("unknown") != null) return "san pham la phai tra null";
            p.project(new Event("g1", "P3", 1, "StockAdded", 10));
            String mid = expect(p.view("P3"), "P3", 10, 0, 1);
            if (mid != null) return "sau g1: " + mid;
            p.project(new Event("g2", "P3", 2, "StockReserved", 4));
            return expect(p.view("P3"), "P3", 8, 2, 3);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class Event {
    final String eventId;
    final String productId;
    final int version;
    final String type;
    final int qty;
    Event(String eventId, String productId, int version, String type, int qty) {
        this.eventId = eventId;
        this.productId = productId;
        this.version = version;
        this.type = type;
        this.qty = qty;
    }
}

class StockView {
    String productId;
    int onHand;
    int reserved;
    int appliedVersion;
}

class StockProjector {
    private final Map<String, StockView> views = new HashMap<>();
    private final Map<String, Integer> lastApplied = new HashMap<>();
    private final Map<String, Map<Integer, Event>> buffer = new HashMap<>();
    private final Set<String> processedEventIds = new HashSet<>();

    void project(Event e) {
        if (e == null || e.eventId == null || e.productId == null) return;
        if (processedEventIds.contains(e.eventId)) return;
        int last = lastApplied.getOrDefault(e.productId, 0);
        if (e.version <= last) {
            processedEventIds.add(e.eventId);
            return;
        }
        if (e.version == last + 1) {
            apply(e);
            processedEventIds.add(e.eventId);
            Map<Integer, Event> buf = buffer.get(e.productId);
            if (buf != null) {
                int next = lastApplied.get(e.productId) + 1;
                while (buf.containsKey(next)) {
                    Event ne = buf.remove(next);
                    apply(ne);
                    processedEventIds.add(ne.eventId);
                    next = lastApplied.get(e.productId) + 1;
                }
                if (buf.isEmpty()) buffer.remove(e.productId);
            }
        } else {
            Map<Integer, Event> buf = buffer.computeIfAbsent(e.productId, k -> new HashMap<>());
            buf.putIfAbsent(e.version, e);
            processedEventIds.add(e.eventId);
        }
    }

    private void apply(Event e) {
        StockView v = views.get(e.productId);
        if (v == null) {
            v = new StockView();
            v.productId = e.productId;
            v.onHand = 0;
            v.reserved = 0;
            v.appliedVersion = 0;
            views.put(e.productId, v);
        }
        if ("StockAdded".equals(e.type)) {
            v.onHand += e.qty;
        } else if ("StockReserved".equals(e.type)) {
            v.reserved += e.qty;
        } else if ("StockShipped".equals(e.type)) {
            v.onHand -= e.qty;
            v.reserved -= e.qty;
        } else if ("StockReleased".equals(e.type)) {
            v.reserved -= e.qty;
        }
        v.appliedVersion = e.version;
        lastApplied.put(e.productId, e.version);
    }

    StockView view(String productId) {
        return views.get(productId);
    }
}`,
      hints: [
        'Giữ {{Map<String, StockView> views}}, {{Map<String, Integer> lastApplied}}, {{Map<String, Map<Integer, Event>> buffer}} và {{Set<String> processedEventIds}}.',
        'Trong {{project}}: kiểm tra eventId trùng trước; lấy last mặc định 0; nếu {{version <= last}} bỏ qua (nhớ đánh dấu eventId đã thấy); nếu {{version == last + 1}} thì apply rồi while buffer chứa {{lastApplied + 1}}; ngược lại đệm vào buffer theo version.',
        'apply: StockAdded cộng onHand, StockReserved cộng reserved, StockShipped trừ cả onHand và reserved, StockReleased trừ reserved; đặt appliedVersion = version và cập nhật lastApplied.',
      ],
      explain: `Projector giữ read model ({{views}}), version cuối đã áp dụng theo từng sản phẩm ({{lastApplied}}), vùng đệm event đến sớm ({{buffer}} theo sản phẩm rồi theo version) và tập {{eventId}} đã thấy ({{processedEventIds}}). Hai chốt chống trùng bổ sung nhau: eventId chặn producer gửi lại cùng event kể cả với version khác; version chặn phát lại với eventId mới hoặc event cũ hơn. Với event đến sớm (version > lastApplied + 1), projector chỉ đệm, không áp dụng vội; khi gap được lấp, vòng while xả liên tiếp các version kế tiếp nên read model cuối cùng luôn đúng dù thứ tự đến lộn xộn.

Lỗi hay gặp: chỉ kiểm tra version mà quên eventId (hoặc ngược lại); áp dụng ngay event version cao làm reserved/onHand sai rồi không sửa được; bỏ event đến sớm thay vì đệm nên mất cập nhật; tạo StockView ngay khi nhận event tương lai khiến {{view}} trả bản ghi rỗng; để buffer hoặc lastApplied trong bộ nhớ cục bộ rồi tưởng là đã bền vững (thực tế khi restart phải khôi phục từ DB/offset); quên xả buffer sau khi apply nên các event đã đủ điều kiện nằm chờ mãi. Trong hệ thống thật, nếu gap kéo dài (mất event) phải alert/reconcile chứ không tự bỏ qua version thiếu.`,
    },
  ],
  check: [
    {
      q: 'Vì sao command handler phải ghi outbox trong cùng transaction với thay đổi nghiệp vụ?',
      options: [
        'Để ghi nhanh hơn khi không có broker',
        'Để DB commit và việc phát event không lệch nhau: không mất event khi crash, không phát event ma khi rollback',
        'Để thay thế hoàn toàn broker',
        'Để projector không cần idempotent',
      ],
      answer: 1,
      explain: 'DB và broker không có transaction chung. Ghi DB rồi publish có thể mất event nếu crash giữa chừng; publish trước khi commit có thể phát event khi transaction rollback. Outbox cùng transaction biến hai việc thành một commit, relay publish lại từ outbox nên broker là at-least-once và projector vẫn phải idempotent.',
    },
    {
      q: 'Event version 5 của một aggregate đến projector trước version 4. Cách xử lý đúng là gì?',
      options: [
        'Áp dụng version 5 ngay để read model sớm nhất có thể',
        'Bỏ hẳn version 5 vì chưa đúng thứ tự',
        'Đệm version 5, chờ version 4 rồi áp dụng liên tiếp theo thứ tự version',
        'Sắp xếp lại theo timestamp của producer',
      ],
      answer: 2,
      explain: 'Áp dụng ngay dễ tạo trạng thái sai, bỏ hẳn có thể mất cập nhật; timestamp không đáng tin vì đồng hồ máy lệch. Đệm theo version và áp dụng khi gap được lấp đảm bảo đúng thứ tự logic của aggregate.',
    },
    {
      q: 'Trường hợp nào sau đây CQRS mức 2 (read model cập nhật bất đồng bộ) thường là KHÔNG nên dùng?',
      options: [
        'Ứng dụng CRUD back-office nhỏ, đọc và ghi cùng mẫu và team chưa có monitor lag, DLQ hay quy trình replay',
        'Một dữ liệu phục vụ nhiều màn hình báo cáo có truy vấn phức tạp, đọc nhiều hơn ghi hàng chục lần',
        'Cần rebuild read model khi đổi công thức chiếu',
        'Read và write cần scale hoặc hạ tầng khác nhau',
      ],
      answer: 0,
      explain: 'CRUD nhỏ không có khác biệt về profile đọc/ghi; thêm projector, lag, dedup, rebuild chỉ tăng chi phí và điểm hỏng. Ba phương án còn lại đúng là các dấu hiệu nên dùng read model riêng.',
    },
    {
      q: 'Khi đổi công thức chiếu read model đang chạy, cách làm an toàn nhất là gì?',
      options: [
        'Sửa trực tiếp bảng read model cũ và chạy lại từ đầu nếu sai',
        'Tạo projection v2 ghi vào bảng mới, chiếu lại từ event log, chạy song song/so sánh rồi cutover và giữ v1 để rollback',
        'Xoá toàn bộ event cũ vì đã có read model mới',
        'Tắt projector, sửa tay dữ liệu read model rồi bật lại',
      ],
      answer: 1,
      explain: 'Shadow projection v2 cho phép chiếu lại từ event log, đối chiếu với v1, chuyển đọc khi không lệch và rollback nhanh. Sửa trực tiếp hoặc sửa tay không có cách so sánh/hoàn tác; xoá event cũ làm mất khả năng rebuild.',
    },
  ],
  related: ['architecture-109', 'architecture-069', 'architecture-027'],
  tags: ['CQRS', 'read model', 'eventual consistency', 'outbox', 'projection lag', 'idempotent', 'versioning'],
},
{
  id: 'lesson-architecture-025',
  track: 'architecture',
  order: 25,
  title: 'Modular monolith: ranh giới module theo bounded context, API công khai và kiểm tra kiến trúc tự động',
  level: 'senior',
  minutes: 30,
  goals: [
    'Phân biệt monolith lộn xộn, modular monolith và microservices; nêu rõ khi nào modular monolith đủ và khi nào tách service có bằng chứng',
    'Định nghĩa module theo bounded context, phân biệt API công khai với phần internal, và viết luật phụ thuộc một chiều không vòng',
    'Giải thích cách Spring Modulith và ArchUnit kiểm tra kiến trúc, kể cả cách xử lý vi phạm cũ bằng freeze rồi giảm dần',
    'Thiết kế luồng gọi đồng bộ và event trong module, gồm event bền, at-least-once và consumer idempotent',
  ],
  body: `**Tóm tắt:** Modular monolith là một **deployable** (một thứ được build, đóng gói và triển khai như một ứng dụng duy nhất) nhưng bên trong chia thành các **module** theo **bounded context** — phạm vi nghiệp vụ có dữ liệu và luật riêng của nó. Mỗi module chỉ được gọi module khác qua **API công khai** (những lớp/package khai báo để ngoài), không đọc bảng, entity hay lớp nội bộ của module khác, và không được tạo **vòng phụ thuộc** (A dùng B, B dùng A). Spring Modulith là thư viện của Spring giúp quy ước package thành module và kiểm tra luật đó tự động bằng test trong CI (hàm {{ApplicationModules.verify()}}), đồng thời hỗ trợ event bền giữa module. Nhiều hệ thống chạy rất lâu ở mức này; tách thành microservices chỉ nên làm khi có lý do đo được (scale khác biệt, nhịp deploy khác, yêu cầu cô lập) và sau khi ranh giới trong monolith đã ổn định.

### Vì sao monolith không có nghĩa là một khối code không rõ ràng

Hai thứ dễ bị lẫn: **monolith** là cách triển khai (một ứng dụng, một bộ process, thường một database chính), còn **modular monolith** là cách tổ chức mã bên trong nó. Một monolith lộn xộn vẫn là monolith nhưng không có ranh giới: mọi package gọi mọi package, mọi module đọc bảng của mọi module, thêm tính năng ở đây sửa code ở đây. Khi đó deploy một thay đổi có thể làm hỏng module xa, và mỗi lần deploy là rủi ro toàn hệ thống.

Microservices là cách triển khai khác: mỗi nghiệp vụ lớn trở thành một service riêng, có process và thường có database riêng, giao tiếp qua HTTP/gRPC hoặc message. Ưu tiên được quảng bá là độc lập deploy, scale riêng, cô lập lỗi và team độc lập. Cái giá cũng rất thật: mạng thay cho gọi hàm, dữ liệu phải nhất quán cuối cùng, phải theo dõi nhiều service, phải xử lý lỗi phần trăm, version API, migration dữ liệu, và on-call phức tạp hơn nhiều. Với team nhỏ/vừa và tải chưa chênh lệch lớn, chi phí này thường lớn hơn lợi ích.

Hình dung: một công ty xây chung một toà nhà có nhiều phòng (monolith). Modular là mỗi phòng có chủ, chỉ mở cửa qua bãi xe/điểm giao dịch công bố, không đi xuyên tường phòng khác. Microservices là nhiều toà riêng với shipper và hẹn giờ giữa toà: linh hoạt theo từng toà nhưng giao hàng và phối hợp dễ lỗi hơn. Quy tắc thực dụng: bắt đầu modular monolith, đo, rồi tách đúng phần cần.

### Module theo bounded context, không theo tầng

**Bounded context** (bối cảnh bị chặn) là một ranh giới nghiệp vụ: trong đó một mô hình thuật ngữ có nghĩa cố định. Ví dụ "đơn hàng" trong kho hàng (món còn, nhập kho) có thể khác nghĩa "đơn hàng" trong thanh toán (số tiền, phương thức, trạng thái thanh toán). Đừng ép một model duy nhất cho cả hai; hãy cho mỗi bounded context một model và một mô hình dữ liệu của nó.

Chia code theo **nghiệp vụ/module**, không theo tầng (controller/service/repository). Cách cũ "controller/, service/, repository/" toàn cục khiến mọi module đều nhìn thấy mọi tầng và dễ gọi chéo. Cách tốt:

~~~text
order/
  api/          // API công khai của module order: DTO/interface/port để ngoài
  internal/     // implementation, entity JPA, repository nội bộ
payment/
  api/
  internal/
notification/
  api/
  internal/
~~~

Quy ước: **package con trực tiếp** của package gốc ứng dụng là module (đây là quy ước của Spring Modulith); package con bên trong module (internal) là phần không công khai. Chỉ package gốc của module (api) được các module khác dùng. Đây là quy ước package, không phải khẳng định ngôn ngữ: Java package-private ngăn truy cập trong cùng package nhưng không ngăn package khác trong cùng project, và Spring có thể ghi bean vào đây. Vì vậy ranh giới phải được **kiểm tra bằng công cụ**, không chỉ bằng quy ước.

Mỗi module nên **sở hữu dữ liệu của mình**. Module order không nên JOIN bảng của payment; nó gọi API hoặc phát event. Nếu hai module cần cùng một dữ liệu, xem lại có thật sự cùng một bounded context hay không, hoặc tạo một module dữ liệu dùng chung (shared kernel) một cách có ý thức — shared kernel là kỹ thuật, không phải mặc định.

~~~flow
title: Phụ thuộc module hợp lệ theo một chiều
dir: TB
order[Module order] -> payment[Module payment]: qua payment.api
payment -> notification[Module notification]: qua notification.api
notification -> infra[Module infra]: shared kernel
~~~

### Giao tiếp: gọi API công khai và event trong module

Hai kênh chính:
- **Gọi đồng bộ qua API công khai**: order gọi {{payment.api.charge(...)}} để lấy kết quả ngay. Ưu điểm: caller biết kết quả, có thể dùng trong cùng transaction nếu cùng database; nhược điểm: phụ thuộc sẵn sàng của module đó, và chuỗi gọi dai dễ tăng latency.
- **Event**: order lưu thay đổi và phát {{OrderPlaced}}; payment/notification lắng nghe để cập nhật/ghi nhận. Ưu điểm: giảm phụ thuộc thời gian và cho phép thêm consumer mới; nhược điểm: giao tiếp bất đồng, cần xử lý trùng, thứ tự, lag và **nhất quán cuối cùng** (eventual consistency: hệ thống có thể khác nhau vài miligiây đến vài giây, sau đó mới giống nhau).

Event **trong bộ nhớ** của một process mất khi app crash ngay sau commit. Với việc quan trọng (gửi tiền, đổi tồn kho, xác nhận đơn) cần cơ chế bền: ghi event/outbox cùng transaction với thay đổi nghiệp vụ, rồi relay publish; hoặc dùng Event Publication Registry của Spring Modulith (đánh dấu event đã phát bền, retry khi thiếu). Event vẫn có thể đến trùng (at-least-once: ít nhất một lần, có thể nhiều hơn), nên consumer phải **idempotent** (xử lý nhiều lần chỉ một lần): key eventId, upsert theo version, hoặc bảng xử lý đã thấy. Đây là nội dung bài CQRS/read model; ở đây chỉ cần nhớ: tách đồng bộ/bất đồng là lựa chọn, không phải event tốt hơn mặc định.

~~~seq
title: Order phát event, payment và notification lắng nghe
actors: Order | DB | Relay | Payment | Notification
Order -> DB: ghi đơn và outbox
DB --> Order: commit xong
Relay -> DB: poll outbox chua gui
DB --> Relay: OrderPlaced eventId version
Relay -> Payment: publish OrderPlaced
Relay -> Notification: publish OrderPlaced
Payment -> Payment: ghi nhận idempotent
Notification -> Notification: ghi nhận idempotent
~~~

### Kiểm soát phụ thuộc: API công khai, nội bộ và cấm vòng

Luật cốt lõi:
1. Module A chỉ gọi B qua API công khai của B (package {{b.api}}). Không dùng {{b.internal}}, không query bảng/bảng view của B.
2. Phụ thuộc là một chiều: order -> payment. Nếu payment cũng cần order, hãy xem lại: có thể là cùng bounded context, cần event/định nghĩa lại, hoặc tách thành module dùng chung; tuyệt đối không để A -> B -> A.
3. Không vòng: A -> B -> C -> A khiến việc build/deploy không có điểm bắt đầu ổn định, khiến test riêng lẻ khó, và che giấu sự phụ thuộc thật. Vòng thường xuất hiện khi hai module cùng cần một thứ; cách sửa là đưa thứ chung xuống module thấp hơn (shared kernel/infra) hoặc chuyển sang event/port.
4. Persistence nằm trong module: entity/JPA repository của B là internal; module A dùng DTO/port trả về từ API. Đừng "chỉ là entity để đọc" vì một cột mới ở B đổi schema sẽ vỡ A.

Công cụ kiểm tra:
- **ArchUnit** (thu viện test, không chạy production): đọc bytecode và khai báo luật, ví dụ class trong {{..order..}} không được dependOn class trong {{..payment.internal..}} và không có cycle giữa package. Chạy trong CI, vi phạm thì build fail. Có {{FreezingArchRule}} để ghi nhận vi phạm cũ, chỉ chặn vi phạm mới và giảm dần — hữu ích với codebase cũ.
- **Spring Modulith** {{ApplicationModules.verify()}}: theo quy ước package, nhận diện module, kiểm tra phụ thuộc và vòng; báo lỗi khi vi phạm. Cùng tinh thần, ít cấu hình hơn ArchUnit nếu đã theo quy ước package. Modulith còn hỗ trợ test module riêng ({{@ApplicationModuleTest}}), quan sát sự kiện và xuất tài liệu module.
- **Multi-module Maven/Gradle**: ranh giới build cứng hơn; module Maven chỉ thấy dependency khai báo. Nặng hơn và cần di chuyển code, nhưng rất mạnh khi ranh giới ổn định.

Chọn: dự án nhỏ/mới → Modulith + ArchUnit là đủ; đã có nhiều module và luật phức tạp → multi-module build + ArchUnit. Quan trọng hơn công cụ là **quy ước và review**: một API công khai nhỏ, có DTO, có bản vì sao tồn tại; package internal không được export ngoài module.

### Spring Modulith ở mức nguyên lý

Spring Modulith không phải một microservices framework; nó là công cụ cho **monolith module**: xác định module theo package, kiểm tra luật, hỗ trợ event bền và test. Điểm cần hiểu:
- **Phát hiện module**: theo cấu trúc package của application (mỗi package con trực tiếp là module). Vì vậy tên package và vị trí code là một phần thiết kế, không chỉ chi tiết.
- **Kiểm tra**: {{ApplicationModules.verify()}} soi phụ thuộc giữa module và báo vi phạm (vòng, truy cập internal, theo quy ước). Chạy trong test/CI. Nếu đã có vi phạm, dùng cơ chế freeze để không phình thêm rồi giảm dần.
- **Event bền**: Spring Modulith có cơ chế ghi nhận publication event (Event Publication Registry) để event không mất khi crash; vẫn là at-least-once, consumer idempotent. Đây là cách làm "event trong module" đáng tin hơn event in-memory.
- **Test**: {{@ApplicationModuleTest}} khởi động một module với stub cho phụ thuộc, giúp test nhanh và cô lập; nó không thay thế test tích hợp end-to-end.
- **Tài liệu/giám sát**: Modulith có thể sinh tài liệu kiến trúc và theo dõi sự kiện; dùng để làm ranh giới hiện ra, không chỉ nằm trong đầu.

Nếu project không dùng Spring, nguyên lý y hệt: quy ước package/module + test đọc bytecode/dependency graph (kiểu ArchUnit) + event bền. Spring Modulith tiện khi đã ở Spring Boot; không bắt buộc phải dùng nó để có modular monolith.

### Khi nào modular monolith đủ, khi nào tách service

Đừng tách vì "hiện đại". Hãy trả lời bằng số liệu và ràng buộc:

| Dấu hiệu | Hướng |
|---|---|
| Một module tải cao gấp nhiều lần các module khác, cần scale độc lập | Tách module đó nếu ranh giới ổn |
| Team riêng cần deploy độc lập thường xuyên, deploy monolith gây rủi ro hoặc chờ nhau | Tách khi có squad sở hữu và vận hành |
| Yêu cầu cô lập mạnh (bảo mật, compliance, dữ liệu nhạy cảm) hoặc hạ tầng/ngôn ngữ khác thật sự cần | Tách/giữ ở service với ràng buộc rõ |
| Tải, latency, xử lý lỗi khác biệt lớn đã đo | Tách phần đó |
| Team nhỏ, tải như nhau, cùng database, cùng release | Giữ modular monolith |

Chi phí microservice phải tính: network/latency, khiếu nại/retry/idempotency, saga/outbox khi nhiều service, quan sát (log/metrics/trace), deployment/CI-CD, migration dữ liệu, version API, on-call, test end-to-end, chi phí chạy hai hệ thống trong lúc chuyển. Một service mới có người trực? Có dashboard/SLO? Có cách rollback? Nếu thiếu, giữ module.

Ví dụ định lượng: hệ thống 120k dòng, 8 dev, 3–4 deploy/tuần, mọi module tải gần như bằng nhau. Đo chỉ module notification p99 cao gấp 8 lần vì gửi push giờ cao điểm. Kết luận tốt: giữ modular monolith, bật {{ApplicationModules.verify()}}/ArchUnit, tách notification thành service với 3 dev, dashboard/SLO riêng; 5 module còn lại không đổi. Sau một quý: 1 service thay vì 7 "để hiện đại", on-call một rotation, chi phí hạ tầng giảm ước tính 30% so với 7 service, notification scale độc lập 10 instance giờ cao điểm. Con số 30% là ước tính, phải đo lại; điều quan trọng là chỉ tách phần có bằng chứng.

### Ví dụ đời thực

Một fintech nhỏ chạy monolith Java/Spring, package chia theo tầng. Module Billing thêm cột {{discount_percent}} vào bảng {{orders}} (JPA entity) để tính giảm giá; module Pricing đọc entity {{Order}} của Billing trực tiếp để tính phí. Test riêng từng module pass, nhưng sau deploy Billing, Pricing tính phí sai cho 4.000 đơn trong 2 giờ. Nguyên nhân gốc: không có ranh giới kiểm tra, và Pricing phụ thuộc persistence của Billing; thêm cột làm mapping/business rule lệch.

Xử lý: (1) Chia lại package theo nghiệp vụ: billing, pricing, order, payment, mỗi module có api và internal. (2) Tạo {{PricingPort}}/{{PricingApi}} trả DTO tự có, không expose entity JPA; Billing mapping entity sang DTO ở api. (3) Thêm ArchUnit/Modulith verify trong CI: domain/persistence không import module khác internal; không cycle. (4) Cấm JOIN chéo bảng trong query của module; nếu cần dữ liệu khác, gọi API/event. (5) Refactor từng module theo PR nhỏ, characterization test trước. (6) Giữ {{FreezingArchRule}} nếu còn vi phạm cũ, giảm dần.

Kết quả: sau 6 tháng verify xanh, deploy Billing không còn làm Pricing lỗi, thêm tính năng Loyalty chỉ cần module mới và event (khoảng 3 ngày thay vì 2 tuần sửa 4 module), onboarding dev mới hiểu ranh giới trong khoảng 30 phút. Đánh đổi: phải viết DTO/mapping và một số luồng qua event, thêm chậm ban đầu; nhưng deploy và test cô lập tốt hơn. Nếu không có verify và review ranh giới, refactor này sẽ mất dần.

### Lỗi hay gặp
- Chia package theo tầng rồi gọi "module" trong đầu, nhưng code vẫn chéo.
- Coi package-private là ranh giới đủ; framework/test có thể truy cập, và package khác vẫn gọi được.
- Xoay vòng phụ thuộc bằng "để sau" hoặc bỏ qua verify, rồi coi modular monolith là việc đã xong.
- Đăng entity/JPA của module khác qua API "cho nhanh"; schema/business rule của bên này lây sang bên kia.
- Dùng event để tránh mọi phụ thuộc đồng bộ, kể cả khi caller cần kết quả ngay; event không trả giá trị và có lag.
- Tin event in-memory là bền; crash sau commit là mất xử lý.
- Tách microservice khi chưa đo, rồi giữ dữ liệu/domain trùng, hai nguồn sự thật.
- Không có người vận hành/SLO/rollback cho service mới; chỉ chuyển code, không chuyển trách nhiệm.

### Liên hệ phỏng vấn

Trả lời mẫu: "Tôi chọn modular monolith khi team chưa có lý do đo được để chịu chi phí phân tán. Tôi chia theo bounded context, mỗi module có API công khai nhỏ và phần internal riêng, dữ liệu do module sở hữu, module khác gọi API hoặc nhận event, không JOIN chéo. Ranh giới phải được kiểm tra tự động: ArchUnit hoặc Spring Modulith ApplicationModules.verify() trong CI, cấm vòng và truy cập internal; với codebase cũ tôi freeze vi phạm cũ rồi giảm dần. Spring Modulith ở mức nguyên lý giúp quy ước package, verify, event bền và test module; nó không thay thế quyết định ranh giới. Tôi chỉ tách service khi có số liệu: scale khác biệt, nhịp deploy khác, yêu cầu cô lập thật, hoặc team độc lập sở hữu trọn vòng đời — và phải có on-call, dashboard/SLO, cách rollback. Tôi từng gặp monolith 300k dòng chia theo tầng: deploy Loan làm sập Card; sửa bằng package theo nghiệp vụ, API/DTO, verify CI; sau 6 tháng 0 vi phạm, deploy độc lập, thêm module 3 ngày. Tôi tránh tách sớm vì sửa ranh giới sai qua mạng và migration dữ liệu đắt hơn refactor trong monolith."

> Senior tip: câu hỏi kiểm tra không phải "modular monolith có tốt hơn microservices không" mà là "ranh giới của bạn được kiểm tra bằng gì, vi phạm gần nhất là gì, và bạn đo gì để biết nên tách?". Nếu không có verify và số liệu, modular chỉ là cách đặt tên package. Khi tách, hãy làm Strangler Fig với routing/đối soát, không big-bang.`,
  exercises: [
    {
      title: 'Kiểm tra đồ thị phụ thuộc module: cấm vòng và chỉ dùng API công khai',
      prompt: `Viết {{ModuleGraph}} để kiểm tra ranh giới module trong một modular monolith. Graph có module và phụ thuộc; mỗi phụ thuộc ghi rõ package mà module này dùng của module đích.

- {{addModule(String module, Set<String> apiPackages)}}: đăng ký module và tập package công khai của nó (ví dụ {{Set.of("billing.api")}}).
- {{dependsOn(String from, String to, String packageUsed)}}: ghi phụ thuộc từ dùng packageUsed của to.
- {{violations()}}: trả danh sách chuỗi mô tả vi phạm, sắp xếp theo thứ tự từ điển, không có phần tử trùng:
  - module được tham chiếu nhưng chưa đăng ký → câu chứa "Module không tồn tại" và tên module;
  - package dùng không nằm trong tập API công khai của to → câu chứa "Truy cập nội bộ" và package;
  - có vòng A → B → ... → A → mỗi vòng một dòng "Vòng phụ thuộc: ..." dạng chuẩn hóa, bắt đầu bằng module tên nhỏ nhất theo từ điển và kết thúc bằng vòng lại đầu.

Nguyên tắc: phụ thuộc hợp lệ chỉ khi packageUsed là một trong tập API công khai của to. Một module có thể có nhiều API package. Không cần xử lý đa luồng.`,
      starter: `import java.util.*;

class ModuleGraph {
    private static final class Edge {
        final String to;
        final String packageUsed;
        Edge(String to, String packageUsed) {
            this.to = to;
            this.packageUsed = packageUsed;
        }
    }

    private final Map<String, Set<String>> publicApi = new LinkedHashMap<>();
    private final Map<String, List<Edge>> edges = new LinkedHashMap<>();

    void addModule(String module, Set<String> apiPackages) {
        publicApi.put(module, new LinkedHashSet<>(apiPackages));
        edges.putIfAbsent(module, new ArrayList<>());
    }

    void dependsOn(String from, String to, String packageUsed) {
        edges.computeIfAbsent(from, k -> new ArrayList<>()).add(new Edge(to, packageUsed));
    }

    List<String> violations() {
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
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static void contains(String haystack, String needle) {
        if (haystack == null || !haystack.contains(needle)) throw new AssertionError("thiếu: " + needle + " trong: " + haystack);
    }
    public static void main(String[] args) {
        check("graph sạch không vi phạm", () -> {
            ModuleGraph g = new ModuleGraph();
            g.addModule("order", Set.of("order.api"));
            g.addModule("payment", Set.of("payment.api"));
            g.addModule("notification", Set.of("notification.api"));
            g.dependsOn("order", "payment", "payment.api");
            g.dependsOn("payment", "notification", "notification.api");
            g.dependsOn("order", "notification", "notification.api");
            eq(List.of(), g.violations());
        });
        check("vòng ba module bị phát hiện", () -> {
            ModuleGraph g = new ModuleGraph();
            g.addModule("a", Set.of("a.api"));
            g.addModule("b", Set.of("b.api"));
            g.addModule("c", Set.of("c.api"));
            g.dependsOn("a", "b", "b.api");
            g.dependsOn("b", "c", "c.api");
            g.dependsOn("c", "a", "a.api");
            List<String> v = g.violations();
            eq(1, v.size());
            contains(v.get(0), "Vòng phụ thuộc");
            contains(v.get(0), "a -> b -> c -> a");
        });
        check("truy cập package nội bộ bị báo", () -> {
            ModuleGraph g = new ModuleGraph();
            g.addModule("billing", Set.of("billing.api"));
            g.addModule("pricing", Set.of("pricing.api"));
            g.dependsOn("billing", "pricing", "pricing.internal");
            List<String> v = g.violations();
            eq(1, v.size());
            contains(v.get(0), "Truy cập nội bộ");
            contains(v.get(0), "pricing.internal");
        });
        check("module chưa đăng ký bị báo", () -> {
            ModuleGraph g = new ModuleGraph();
            g.addModule("order", Set.of("order.api"));
            g.dependsOn("order", "ghost", "order.api");
            List<String> v = g.violations();
            eq(1, v.size());
            contains(v.get(0), "Module không tồn tại");
            contains(v.get(0), "ghost");
        });
        check("cùng một phụ thuộc trùng không tạo vi phạm trùng", () -> {
            ModuleGraph g = new ModuleGraph();
            g.addModule("order", Set.of("order.api"));
            g.addModule("payment", Set.of("payment.api"));
            g.dependsOn("order", "payment", "payment.api");
            g.dependsOn("order", "payment", "payment.api");
            eq(List.of(), g.violations());
        });
        check("tự phụ thuộc là vòng", () -> {
            ModuleGraph g = new ModuleGraph();
            g.addModule("a", Set.of("a.api"));
            g.dependsOn("a", "a", "a.api");
            List<String> v = g.violations();
            eq(1, v.size());
            contains(v.get(0), "Vòng phụ thuộc");
            contains(v.get(0), "a -> a");
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class ModuleGraph {
    private static final class Edge {
        final String to;
        final String packageUsed;
        Edge(String to, String packageUsed) {
            this.to = to;
            this.packageUsed = packageUsed;
        }
    }

    private final Map<String, Set<String>> publicApi = new LinkedHashMap<>();
    private final Map<String, List<Edge>> edges = new LinkedHashMap<>();

    void addModule(String module, Set<String> apiPackages) {
        publicApi.put(module, new LinkedHashSet<>(apiPackages));
        edges.putIfAbsent(module, new ArrayList<>());
    }

    void dependsOn(String from, String to, String packageUsed) {
        edges.computeIfAbsent(from, k -> new ArrayList<>()).add(new Edge(to, packageUsed));
    }

    List<String> violations() {
        List<String> result = new ArrayList<>();
        Set<String> modules = new TreeSet<>(publicApi.keySet());

        for (String from : modules) {
            for (Edge e : edges.getOrDefault(from, List.of())) {
                if (!publicApi.containsKey(e.to)) {
                    result.add("Module không tồn tại: " + e.to + " (bị tham chiếu từ " + from + ")");
                    continue;
                }
                if (!publicApi.get(e.to).contains(e.packageUsed)) {
                    result.add("Truy cập nội bộ: " + from + " dùng " + e.packageUsed + " của module " + e.to
                            + "; API công khai là " + publicApi.get(e.to));
                }
            }
        }

        Map<String, List<String>> adj = new LinkedHashMap<>();
        for (String m : modules) {
            Set<String> targets = new LinkedHashSet<>();
            for (Edge e : edges.getOrDefault(m, List.of())) targets.add(e.to);
            adj.put(m, new ArrayList<>(targets));
        }

        Set<String> cycleTexts = new LinkedHashSet<>();
        Map<String, Integer> color = new HashMap<>();
        List<String> path = new ArrayList<>();
        for (String start : modules) {
            if (color.getOrDefault(start, 0) == 0) searchCycle(start, adj, color, path, cycleTexts);
        }
        for (String c : cycleTexts) result.add("Vòng phụ thuộc: " + c);

        result.sort(String::compareTo);
        return result;
    }

    private void searchCycle(String node, Map<String, List<String>> adj, Map<String, Integer> color,
                            List<String> path, Set<String> cycleTexts) {
        color.put(node, 1);
        path.add(node);
        for (String next : adj.getOrDefault(node, List.of())) {
            int c = color.getOrDefault(next, 0);
            if (c == 1) {
                int start = path.indexOf(next);
                List<String> cycle = new ArrayList<>(path.subList(start, path.size()));
                cycle.add(next);
                cycleTexts.add(canonical(cycle));
            } else if (c == 0) {
                searchCycle(next, adj, color, path, cycleTexts);
            }
        }
        path.remove(path.size() - 1);
        color.put(node, 2);
    }

    private String canonical(List<String> cycle) {
        List<String> nodes = new ArrayList<>(cycle.subList(0, cycle.size() - 1));
        int min = 0;
        for (int i = 1; i < nodes.size(); i++) {
            if (nodes.get(i).compareTo(nodes.get(min)) < 0) min = i;
        }
        List<String> rotated = new ArrayList<>();
        for (int i = 0; i < nodes.size(); i++) rotated.add(nodes.get((min + i) % nodes.size()));
        return String.join(" -> ", rotated) + " -> " + rotated.get(0);
    }
}`,
      hints: [
        'Xử lý hai loại vi phạm riêng: kiểm tra tồn tại/module internal trước, rồi vòng phụ thuộc. Đừng gộp vào một vòng lặp duy nhất nếu khó theo dõi trạng thái.',
        'Vòng dùng DFS 3 màu (trắng/đen/xám) hoặc đỉnh đang trên đường. Khi gặp đỉnh xám trên đường, cắt đoạn từ đỉnh đó đến hết đường là một vòng; chuẩn hóa bằng cách xoay danh sách để module tên nhỏ nhất đứng đầu.',
        'Ghi cờ edges trùng hoặc dùng set đích khi dựng đồ thị để vòng bị đếm nhiều lần; cuối cùng sort danh sách vi phạm để kết quả ổn định.',
      ],
      explain: `Lỗi hay gặp: chỉ kiểm tra vòng hai node (A -> B -> A) mà bỏ qua vòng ba, bốn; hoặc ghi mọi chu trình tìm thấy nên một vòng ba bị báo ba lần. Cách chắc: DFS 3 màu trên đồ thị đích duy nhất (bỏ duplicate) và chuẩn hóa chu trình theo module nhỏ nhất, rồi dedupe.

Về truy cập nội bộ: tập API công khai phải là dữ liệu thật, không suy ra từ tên package bằng chuỗi. Nếu module có nhiều package public (ví dụ {{billing.api}} và {{billing.dto}}), contains phải kiểm cả tập, không chỉ một. Module chưa đăng ký là lỗi cấu hình, không được phép coi là public rỗng.

Đừng dùng {{package-private}} làm ranh giới duy nhất: Java chỉ giới hạn trong package, còn framework/test/Reflect có thể tiếp cận; ranh giới giữa các package khác phải do quy ước + công cụ CI giữ. Trong hệ thống thật, ArchUnit/Modulith kiểm bytecode/dependency thay vì nhờ convention.`,
    },
  ],
  check: [
    {
      q: 'Khi nào là tách module ra service là quyết định hợp lý thay vì giữ modular monolith?',
      options: [
        'Khi có số liệu cho thấy module đó cần scale/deploy/cô lập khác biệt rõ ràng và đã có đội vận hành, SLO, rollback',
        'Khi team muốn dùng ngôn ngữ mới cho công việc',
        'Khi codebase đã có nhiều package theo tầng',
        'Khi số lượng câu hỏi trong ngân hàng tăng',
      ],
      answer: 0,
      explain: 'Tách service chi phí vận hành và phối hợp thật; lý do hợp lý phải đo được (scale, nhịp deploy, cô lập, team độc lập). Đổi ngôn ngữ, có package theo tầng hay tăng số câu hỏi không tự tạo lý do.',
    },
    {
      q: 'Trong modular monolith, module Billing muốn đọc dữ liệu của Pricing. Cách đúng nhất?',
      options: [
        'Trực tiếp query bảng/domain entity của Pricing vì cùng database',
        'Gọi API công khai hoặc nhận event của Pricing; bảng/entity của Pricing là internal',
        'Copy toàn bộ bảng Pricing vào Billing rồi quên',
        'Dùng reflection để gọi mọi method của Pricing',
      ],
      answer: 1,
      explain: 'Dữ liệu thuộc bounded context của Pricing; truy cập trực tiếp tạo coupling và vỡ khi schema/rule đổi. API/event giữ ranh giới; copy bảng tạo hai nguồn sự thật, reflection là coupling ngầm.',
    },
    {
      q: 'Vì sao event in-memory sau commit có rủi ro mất xử lý?',
      options: [
        'Vì event luôn trùng',
        'Vì app crash ngay sau commit có thể mất event chưa phát, nên cần outbox/Event Publication Registry bền và consumer idempotent',
        'Vì event không thể có payload',
        'Vì event chỉ chạy trong thread chính',
      ],
      answer: 1,
      explain: 'DB commit xong nhưng event chưa ra ngoài là cửa sổ lỗi. Outbox/registry bền cho phép publish lại; tại-lần-nhất-hơn một lần trùng nên consumer phải idempotent.',
    },
    {
      q: 'Cách xử lý vi phạm kiến trúc cũ đúng với tinh thần là gì?',
      options: [
        'Xoá hết module cũ trong một big-bang',
        'Dùng FreezingArchRule/verify để chặn vi phạm mới, ghi nhận vi phạm cũ, giảm dần kèm kế hoạch và người chịu trách nhiệm',
        'Tắt test kiến trúc mãi mãi',
        'Chỉ ghi quy tắc trong wiki',
      ],
      answer: 1,
      explain: 'Codebase cũ thường nhiều vi phạm; freeze ngăn phình thêm và cho giảm theo sprint. Tắt test/ghi wiki không ngăn vi phạm mới và không có kế hoạch giảm.',
    },
  ],
  related: ['architecture-018', 'architecture-021', 'architecture-006'],
  tags: ['modular monolith', 'Spring Modulith', 'bounded context', 'architecture test', 'dependency rule'],
},
{
  id: 'lesson-architecture-026',
  track: 'architecture',
  order: 26,
  title: 'Strangler fig: chuyển dần nghiệp vụ sang service mới bằng routing theo khoá ổn định và đối soát',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích strangler fig và tại sao thường tốt hơn big-bang rewrite; nêu các giai đoạn từ shadow, routing đến cutover và tắt cũ',
    'Thiết kế router chọn monolith/service theo khoá ổn định và tỉ lệ phần trăm, giải thích vì sao random mỗi request gây lệch trạng thái',
    'Mô tả shadow traffic, dual write/rủi ro, đối soát (reconciliation) và cách xử lý lệch dữ liệu một cách có kiểm soát',
    'Lập kế hoạch rollback, gate tăng tỉ lệ và việc tắt/xóa module cũ, gồm rủi ro side effect và hai nguồn sự thật',
  ],
  body: `**Tóm tắt:** Strangler fig (tên gọi từ cây leo: cây này dần lấn át cây gốc rồi cây gốc chết) là cách chuyển dần nghiệp vụ từ hệ thống cũ sang hệ thống mới. Hai hệ thống cùng chạy, một **router** (cầu chuyển tiếp) quyết định request nào đi về cũ, request nào đi về mới; tỉ lệ mới tăng dần theo thời gian, có đối soát dữ liệu, có lùi lại, rồi tắt đường cũ. Khác với big-bang rewrite (viết lại toàn bộ rồi đổi một lượt), strangler fig cho phép thử, đo, lùi ở từng bước. Điều kiện chính: khoá ổn định (user/tenant/session) để cùng khoá đi cùng hướng trong một cấu hình; routing theo tỉ lệ phần trăm; shadow traffic (chuyển bản sao traffic để so sánh mà không ảnh hưởng người dùng); đối soát (reconciliation); và rollback. Đừng dual-write dữ liệu sang hai hệ thống nếu không cần và chưa hiểu rõ lỗi; ưu tiên một nguồn sự thật, event/outbox và đối soát.

### Vì sao không big-bang rewrite

Big-bang rewrite: viết lại hệ thống (hoặc một phần lớn) trong một thời gian, rồi deploy một lượt. Rủi ro: chưa rõ nghiệp vụ thật, dữ liệu và quy trình ngoại lệ bị bỏ sót, người dùng chịu hậu quả khi sai, và không có chỗ lùi nếu thất bại. Nhiều dự án rewrite lớn thất bại vì tổ chức, không vì code.

Strangler fig đổi cách: giữ cũ chạy, làm mới từng phần, chuyển traffic dần, đo, rồi hủy phần cũ. Cây leo leo vào cây gốc, chiếm ánh sáng và dần thay thế cấu trúc cũ; cây gốc không bị đập một lượt. Đánh đổi: phải duy trì hai hệ thống (hoặc hai đường code) trong một thời gian, router, đối soát, migration, và đôi khi hai lần kiểm thử. Với thay đổi nhỏ hoặc cửa sổ ngắn, rewrite nhỏ/big-bang có thể rẻ hơn; strangler fig là công cụ cho phần lớn, không phải tuyệt đối.

### Chọn giới hạn và xây song song

Chọn **bounded context** để tách, không chọn "tất cả thanh toán" một cách mù quáng. Tiêu chí: module có luật/data riêng, tải hoặc nhịp deploy khác biệt, hoặc rủi ro cô lập. Với mỗi phần, viết **hợp đồng** trước (API/event: request, response, lỗi, version, idempotency) và một **ACL (anti-corruption layer)** — lớp chuyển đổi giữa model cũ và model mới, để hệ thống mới không phụ thuộc schema/term của hệ thống cũ. ACL là bộ biến đổi/đối chiếu, không phải "cho phép gọi thẳng".

Chiến lược dữ liệu thường dùng **expand-contract** (mở rộng rồi thu nhỏ): thêm cột/bảng mới và để đọc/ghi cũ mới cùng chạy đúng; backfill dữ liệu cũ; chuyển đọc/ghi; sau đó bỏ cột/đường cũ. Không drop cột ngay khi còn người/code dùng. Trong lúc chuyển, schema phải tương thích ngược (cũ đọc được dữ liệu mới, mới đọc được dữ liệu cũ) nếu cần.

Bật **feature flag** (cờ tính năng) cho từng bước (shadow, 1%, 10%, 100%) và cho kill switch. Flag nên đổi được không deploy, có audit, và trả về version cấu hình để biết request dùng bản nào.

### Routing theo khoá ổn định

Router nhận request, lấy **khoá ổn định** (userId, tenantId, hoặc một id nghiệp vụ ổn định cho tính năng), rồi quyết định target. Vì sao khoá ổn định: nếu random mỗi request, cùng người/user có thể bị chia giữa cũ và mới, làm cart, giỏ hàng, phiên, tồn kho, khóa hoặc lịch sử bị tách; hai lần gọi liên tiếp có thể thấy dữ liệu khác nhau. Dùng hash ổn định của khoá (ví dụ hash(khoá + route) lấy 0–99) so với phần trăm: dưới percent → mới, còn lại → cũ. Cùng khoá + cùng cấu hình → cùng target, ổn định qua request.

Vài điểm quan trọng:
- Khoá phải ổn định thật: không dùng requestId (mỗi request mới), không dùng thời gian, không dùng giá trị có thể đổi. Nếu business cần sticky theo phiên, dùng id phiên/khách đã tạo.
- Tỉ lệ phần trăm nên là số nguyên 0–100 cho mỗi route/tính năng; 0% toàn cũ, 100% toàn mới. Có thể override theo tenant/user để canary thủ công hoặc xử lý khẩn.
- Khi đổi cấu hình, tăng **version cấu hình**; request trong hành trình nên dùng bản cấu hình đã bắt đầu (không đổi target giữa chừng) và có thể kiểm tra version khi cần. Đổi từ 0 sang 100 không được "né" bằng random hay thứ tự request.
- Với nhiều target (n service), consistent hashing (hash ổn định + vòng/hash ring) giúp thêm/bớt node chỉ di chuyển một phần nhỏ khoá; với chỉ hai target, hash tuyến tính theo 0–99 là đủ và dễ giải thích.
- Route theo khoá, không theo "nhiều nhất tải" cho từng request: nếu không có số liệu real-time và chịu được rung, hash ổn định đơn giản hơn và dễ đối soát.

### Shadow traffic

Shadow (mirror) gửi một bản sao request sang hệ thống mới, thường là read (GET/query), để so sánh kết quả mà không trả lời người dùng. Ưu điểm: phát hiện khác biệt map/format/logic sớm, không ảnh hưởng chuyển đổi. Bẫy: hệ thống mới có thể có **side effect** (gửi email, trừ kho, ghi log có tiền, gọi thanh toán). Shadow write mù quáng có thể gây hai lần ghi/đơn trùng. Vì vậy:
- Shadow read an toàn hơn; shadow write chỉ khi new dùng mode dry-run, idempotency key, sandbox, hoặc không có side effect bên ngoài; nếu không chắc thì không shadow write.
- So sánh đúng: không chỉ so chuỗi JSON; so business result (số tiền, tồn kho, trạng thái, danh sách ổn định) và đo diff rate, latency, error, timeout, retry.
- Ghi log diff đủ để điều tra (khoá, requestId, input, response old/new) nhưng che dữ liệu nhạy cảm.
- Shadow không thay thế test tích hợp và load test; nó chỉ so sánh hành vi trên traffic thật.

### Đối soát (reconciliation) và nhất quán

Đối soát là việc so sánh/đồng bộ hai nguồn để phát hiện và sửa chênh lệch. Có thể là so toàn bộ (full reconcile) định kỳ hoặc so theo mẫu/keys (incremental). Ví dụ: số đơn, tổng tiền theo ngày/ngày giao, tồn kho, số lần thanh toán, trạng thái. Đo bằng khóa nghiệp vụ, không chỉ count: sum, min/max, hash của bản ghi, đếm theo trạng thái. Với tiền, dùng đơn vị tiền nhỏ (minor units) và cùng quy tắc làm tròn; không so số thực (float).

Dual write (ghi cả hai) nghe tiện nhưng nguy hiểm: hai hệ thống không có transaction chung; một thành công một thất bại → lệch; retry/trùng → ghi hai lần. Nếu buộc phải dual write, hãy dùng outbox/event một phía, consumer idempotent, và đối soát; hoặc chọn một nguồn sự thật và đẩy event sang bên kia. Exactly-once end-to-end thường không thực tế; hãy thiết kế at-least-once + idempotency và coi đối soát là lưới an toàn.

Khi lệch: phân loại (mapping/format, lag, lỗi tạm, lỗi nghiệp vụ), sửa theo thứ tự: chặn/giảm traffic nếu ảnh hưởng người dùng, replay từ event/log với idempotency, chạy repair script có kiểm soát, đối soát lại. Không sửa tay mù quáng mà không log/audit/rollback. Đặt alert theo mức lệch và độ tuổi chênh lệch, không chỉ cảnh báo khi quá lớn.

### Cutover theo tỉ lệ, rollback, tắt module cũ

Tăng dần theo bậc (1% → 5% → 25% → 50% → 100%), mỗi bậc có cửa sổ quan sát và tiêu chí dừng (error rate, p99, business metrics, diff rate). Canary/override cho nhóm nhỏ trước. Rollback = router quay về cũ; để làm được, hệ thống cũ phải còn dữ liệu/đọc được dữ liệu mới nếu đã ghi, và không có side effect mới không thể đảo. Nếu mới đã ghi dữ liệu, cần sync/rollback plan và idempotency; "quay về URL" không tự hết tác động.

Sau khi ổn định: giữ old trong thời gian đọc-only/đối soát lâu hơn kỳ vọng, rồi tắt đường old (flag off), xóa code/queue/topic/cột không dùng, archive log. Đừng để "tạm" hai hệ thống mãi: chi phí và rủi ro tích lũy. Đo lại sau cutover (sự cố, chi phí, tốc độ sửa lỗi) và cập nhật ADR/quy trình.

### Khi nào không dùng / bẫy
- Thay đổi nhỏ, một bảng, một quy trình: big-bang nhỏ hoặc sửa trực tiếp có thể rẻ hơn; strangler thêm router/dual chạy.
- Chưa đo/từng bounded context: tách cả hệ thống, chạy hai nguồn sự thật.
- Shadow write có side effect thật (thanh toán, email, kho) mà không dry-run/idempotency.
- Chỉ so happy path; bỏ qua timeout, retry, partial failure, thứ tự, dữ liệu rác, đồng hồ/timezone.
- Dual write không idempotency/outbox; coi "hai lần ghi" là thường quy.
- Rollback không có vì đã xóa dữ liệu cũ hoặc đã side effect không đảo.
- Đổi cấu hình giữa chừng không version, request bị kẹt target cũ/mới không giải thích được.
- Không có người/SLO/cost cho hai hệ thống trong giai đoạn chuyển.

### Ví dụ đời thực

Một sàn thương mại 2 triệu đơn/tháng (khoảng 67.000/ngày), monolith xử lý thanh toán cho nhiều phương thức. Nhóm muốn tách một phương thức/địa phương sang service mới vì quy trình duyệt và rủi ro khác. Làm:

1. Chạy shadow read 100% trong 3 ngày: router gửi copy read sang mới, người dùng vẫn dùng cũ; so sánh kết quả. Gặp 0,2% lệch do map/trạng thái, sửa mapping, chạy lại cho đến diff 0 trên mẫu lớn.
2. Bật 1% ghi theo khoá user/tenant (khoảng 670 đơn/ngày) với idempotency key; không dual write. Đối soát hằng đêm: đếm/tổng theo trạng thái; chênh lệch 0 sau retry/repair. Quan sát lỗi xác thực, latency, tuân thủ.
3. Tăng 10% → 25% → 50% với cửa sổ 1–2 ngày/bậc; nếu lỗi xác thực vượt ngưỡng đã chốt (ví dụ trên 0,5%) hoặc p99 vượt ngưỡng, rollback router về cũ và điều tra. Rollback thử nghiệm trước ở môi trường giống.
4. Ở 100% trong 2 tuần, old chỉ đọc/đối soát; sau đó tắt đường old, xóa code/queue cũ, giữ audit/archive.

Số liệu minh hoạ: p99 read ổn định, lỗi ghi không tăng, 0 chênh lệch chưa xử lý sau đối soát, thời gian rollback thử dưới 5 phút. Điểm quan trọng không phải con số mà là có shadow, đối soát, gate và rollback thật; nếu thiếu một trong bốn, chưa nên tăng tỉ lệ.

### Lỗi hay gặp
- Random mỗi request hoặc dùng requestId làm khoá: user bị tách giữa cũ/mới, trùng đơn/cart.
- Shadow write thực sự gây side effect; không có dry-run/idempotency.
- Chỉ so response ở đường thành công, bỏ qua lỗi/timeout/retry.
- Dual write không idempotency/outbox, rồi tưởng đã "đồng bộ".
- Rollback lý thuyết nhưng không có dữ liệu/side effect cũ để quay lại.
- Đổi tỉ lệ liên tục không gate, không quan sát business.
- Giữ hai hệ thống vô thời hạn, không kế hoạch xóa cũ.
- Không so khóa nghiệp vụ/danh sách/đơn vị tiền, chỉ so số dòng.

### Liên hệ phỏng vấn

Trả lời mẫu: "Tôi dùng strangler fig khi cần đổi hệ thống nhưng không thể ngừng hoạt động. Tôi chọn bounded context, viết hợp đồng và ACL, rồi bật router theo khoá ổn định và tỉ lệ phần trăm. Tôi chạy shadow read trước, so sánh business result và diff rate; nếu cần ghi, tôi dùng idempotency và một nguồn sự thật, không dual write mù quáng. Sau đó tăng tỉ lệ theo bậc với gate error/p99/business, và luôn có rollback quay về cũ; nếu đã ghi dữ liệu mới, tôi có kế hoạch sync và đối soát. Khi đủ ổn định tôi tắt đường cũ và dọn code/queue/cột. Tôi từng chuyển một phương thức thanh toán: shadow read 3 ngày với 0,2% lệch do mapping, sau đó 1% ghi khoảng 670 đơn/ngày, đối soát hằng đêm chênh 0, ramp đến 100%, rollback thử dưới 5 phút. Điểm học được: routing theo khoá, không random; đối soát theo khóa nghiệp vụ; và không tắt cũ khi chưa chứng minh được rollback."

> Senior tip: câu hỏi kiểm tra không phải "strangler fig có tốt hơn rewrite không" mà là "bạn đang chạy hai hệ thống bao lâu, ai đối soát, diff rate và rollback thực tế sao?". Nếu không có khoá ổn định, shadow an toàn, đối soát theo khóa và rollback đã thử, thì đó là big-bang có vỏ bọc. Và đừng giữ hai đường chạy vĩnh viễn: đặt mốc xóa cũ ngay từ đầu.`,
  exercises: [
    {
      title: 'Router theo khoá ổn định và tỉ lệ phần trăm, có override và version cấu hình',
      prompt: `Viết {{TrafficRouter}} cho một router chuyển tiếp. Nhiệm vụ: cùng khoá + cùng cấu hình luôn ra cùng target, đổi cấu hình phải rõ ràng và có thể kiểm tra version.

- {{setPercent(String route, int percent)}}: đặt tỉ lệ 0–100 (0 → toàn cũ, 100 → toàn mới) cho route. Ngoài 0–100 phải ném {{IllegalArgumentException}}.
- {{setOverride(String key, String target)}} / {{clearOverride(String key)}}: override theo khoá thắng trước mọi tỉ lệ.
- {{route(String key, String route)}}: nếu khoá có override trả override; nếu không, lấy percent của route (mặc định 0), tính bucket ổn định 0–99 từ khoá (dùng {{stableBucket}}), bucket < percent → "service", ngược lại → "monolith".
- {{configVersion()}}: trả version cấu hình; mỗi lần setPercent/setOverride/clearOverride tăng 1, còn route không đổi.

{{stableBucket(String key)}} phải deterministic (ví dụ FNV-1a rồi mod 100), không dùng random/time. Không cần xử lý đa luồng.`,
      starter: `import java.util.*;

class TrafficRouter {
    private final Map<String, String> overrides = new LinkedHashMap<>();
    private final Map<String, Integer> percents = new LinkedHashMap<>();
    private long configVersion = 0;

    TrafficRouter() {}

    void setPercent(String route, int percent) {
        if (percent < 0 || percent > 100) throw new IllegalArgumentException("percent phải 0..100");
        percents.put(route, percent);
        configVersion++;
    }

    void setOverride(String key, String target) {
        overrides.put(key, target);
        configVersion++;
    }

    void clearOverride(String key) {
        overrides.remove(key);
        configVersion++;
    }

    long configVersion() {
        return configVersion;
    }

    private static int stableBucket(String key) {
        int hash = 0x811c9dc5;
        for (int i = 0; i < key.length(); i++) {
            hash ^= key.charAt(i);
            hash *= 0x01000193;
        }
        return ((hash & 0x7fffffff) % 100 + 100) % 100;
    }

    String route(String key, String route) {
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
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("0 percent route all to monolith", () -> {
            TrafficRouter r = new TrafficRouter();
            r.setPercent("orders", 0);
            for (String k : List.of("u1", "u2", "u3")) eq("monolith", r.route(k, "orders"));
        });
        check("100 percent route all to service", () -> {
            TrafficRouter r = new TrafficRouter();
            r.setPercent("orders", 100);
            for (String k : List.of("u1", "u2", "u3")) eq("service", r.route(k, "orders"));
        });
        check("same key maps to same target for the same config", () -> {
            TrafficRouter r = new TrafficRouter();
            r.setPercent("orders", 50);
            String a = r.route("user-42", "orders");
            String b = r.route("user-42", "orders");
            eq(a, b);
        });
        check("two routers with the same config agree on a key list", () -> {
            TrafficRouter a = new TrafficRouter();
            a.setPercent("orders", 70);
            TrafficRouter b = new TrafficRouter();
            b.setPercent("orders", 70);
            for (int i = 0; i < 100; i++) eq(a.route("key-" + i, "orders"), b.route("key-" + i, "orders"));
        });
        check("override beats percentage at 0 and 100", () -> {
            TrafficRouter r = new TrafficRouter();
            r.setPercent("orders", 0);
            r.setOverride("u1", "service");
            eq("service", r.route("u1", "orders"));
            r.setPercent("orders", 100);
            r.setOverride("u2", "monolith");
            eq("monolith", r.route("u2", "orders"));
            eq("service", r.route("u1", "orders"));
            r.clearOverride("u2");
            eq("service", r.route("u2", "orders"));
        });
        check("changing percent reroutes deterministically", () -> {
            TrafficRouter r = new TrafficRouter();
            r.setPercent("orders", 100);
            eq("service", r.route("k1", "orders"));
            r.setPercent("orders", 0);
            eq("monolith", r.route("k1", "orders"));
        });
        check("percent outside 0..100 is rejected", () -> {
            TrafficRouter r = new TrafficRouter();
            boolean ok = false;
            try { r.setPercent("orders", 101); } catch (IllegalArgumentException e) { ok = true; }
            if (!ok) throw new AssertionError("101 phải bị từ chối");
            ok = false;
            try { r.setPercent("orders", -1); } catch (IllegalArgumentException e) { ok = true; }
            if (!ok) throw new AssertionError("-1 phải bị từ chối");
        });
        check("configVersion increments on config changes and not on routing", () -> {
            TrafficRouter r = new TrafficRouter();
            long v0 = r.configVersion();
            r.setPercent("orders", 50);
            long v1 = r.configVersion();
            r.route("k", "orders");
            if (r.configVersion() != v1) throw new AssertionError("route không được đổi version");
            r.setOverride("k", "monolith");
            if (r.configVersion() != v1 + 1) throw new AssertionError("setOverride phải tăng version");
            r.clearOverride("k");
            if (r.configVersion() != v1 + 2) throw new AssertionError("clearOverride phải tăng version");
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class TrafficRouter {
    private final Map<String, String> overrides = new LinkedHashMap<>();
    private final Map<String, Integer> percents = new LinkedHashMap<>();
    private long configVersion = 0;

    TrafficRouter() {}

    void setPercent(String route, int percent) {
        if (percent < 0 || percent > 100) throw new IllegalArgumentException("percent phải 0..100");
        percents.put(route, percent);
        configVersion++;
    }

    void setOverride(String key, String target) {
        overrides.put(key, target);
        configVersion++;
    }

    void clearOverride(String key) {
        overrides.remove(key);
        configVersion++;
    }

    long configVersion() {
        return configVersion;
    }

    private static int stableBucket(String key) {
        int hash = 0x811c9dc5;
        for (int i = 0; i < key.length(); i++) {
            hash ^= key.charAt(i);
            hash *= 0x01000193;
        }
        return ((hash & 0x7fffffff) % 100 + 100) % 100;
    }

    String route(String key, String route) {
        String overridden = overrides.get(key);
        if (overridden != null) return overridden;
        int percent = percents.getOrDefault(route, 0);
        return stableBucket(key) < percent ? "service" : "monolith";
    }
}`,
      hints: [
        'Thứ tự quyết định: override trước, rồi percent. Mặc định percent 0 (monolith) khi route chưa cấu hình.',
        'Bucket phải tính từ khoá, không từ request/thread/time; hai router cùng cấu hình phải cho kết quả giống nhau cho cùng khoá.',
        'Mỗi thay đổi cấu hình (kể cả override) tăng version; route không được tăng. Đây là cách phát hiện request dùng cấu hình cũ/mới khi debug.',
      ],
      explain: `Lỗi hay gặp: dùng Math.random() hoặc hash theo request/time nên cùng khoá đổi target giữa các lần gọi; so sánh percent bằng <= mà không kiểm tra 0/100; quên override thắng; cho route chưa cấu hình mặc định service; tăng version trong route (không có ý nghĩa) hoặc không tăng khi sửa override; không validate percent nên 101/% âm làm logic lệch.

Về ổn định: FNV-1a ở đây là ví dụ; điều kiện là deterministic và không phụ thuộc môi trường. String.hashCode cũng deterministic theo contract Java, nhưng một hàm FNV-1a rõ ràng hơn cho học tập. Với nhiều target, hãy dùng consistent hashing/hash ring để thêm/bớt target không dời toàn bộ khoá; với hai target, percent 0–100 là đủ. Trong hệ thống thật, cấu hình nên có version/immutable snapshot để request trong hành trình không đổi target giữa chừng, và override nên có expiration/audit để không "cố thủ" mãi.`,
    },
  ],
  check: [
    {
      q: 'Vì sao router nên chọn theo khoá ổn định thay vì random mỗi request?',
      options: [
        'Để cùng user/tenant luôn cùng target trong một cấu hình, tránh tách cart/phiên/lịch sử giữa cũ và mới',
        'Để giảm số request ghi vào log',
        'Để service mới luôn nhận 100% traffic ngay',
        'Để bỏ được đối soát dữ liệu',
      ],
      answer: 0,
      explain: 'Khoá ổn định + hash deterministic tạo sticky theo cấu hình. Random mỗi request làm trạng thái bị tách, trùng lặp và khó đối soát; log/100% traffic/đổi đối soát không phải lý do.',
    },
    {
      q: 'Cách an toàn hơn khi bắt đầu dùng shadow traffic?',
      options: [
        'Shadow write thật để kiểm tra tốc độ',
        'Shadow read (bản sao read, không trả lời user) và so sánh business result; shadow write chỉ khi dry-run/idempotency/sandbox và không có side effect ngoài',
        'Bật shadow 100% ghi ngay để đo lỗi',
        'Chỉ so chuỗi JSON, bỏ qua side effect',
      ],
      answer: 1,
      explain: 'Shadow read ít rủi ro; shadow write có thể gây trùng/gửi email/thao tác kho. So chuỗi JSON bỏ sót khác biệt business và side effect.',
    },
    {
      q: 'Điều gì cần thiết để rollback an toàn sau khi hệ thống mới đã ghi dữ liệu?',
      options: [
        'Chỉ cần đổi URL về cũ',
        'Hệ thống cũ còn đọc được dữ liệu mới (hoặc có sync/repair), side effect đã ghi có thể đảo hoặc có kế hoạch, và router/cấu hình trả về được',
        'Xoá dữ liệu mới để không lệch',
        'Tăng tỉ lệ mới lên 100% trước khi rollback',
      ],
      answer: 1,
      explain: 'Rollback không chỉ đổi target; dữ liệu và side effect phải nhất quán. Nếu mới ghi, cần sync/đối soát/repair; xoá dữ liệu hoặc tăng tỉ lệ không giải quyết vấn đề.',
    },
    {
      q: 'Vì sao dual write hai hệ thống không phải cách đơn giản để đồng bộ?',
      options: [
        'Vì luôn chậm hơn event',
        'Vì hai hệ thống không transaction chung: một thành công một thất bại, retry/trùng có thể ghi hai lần; cần idempotency/outbox/đối soát',
        'Vì dual write không hợp lệ về cú pháp',
        'Vì event luôn mất',
      ],
      answer: 1,
      explain: 'Không có distributed transaction mặc định; dual write có thể lệch và trùng. Outbox/event một phía + idempotent consumer + đối soát là lưới an toàn; exactly-once end-to-end thường không thực tế.',
    },
  ],
  related: ['architecture-019', 'architecture-006'],
  tags: ['strangler fig', 'routing', 'shadow traffic', 'reconciliation', 'rollback'],
},
);

