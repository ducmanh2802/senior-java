// Màn chơi thật (AGENTS.md mục 19): steps cho track microservices. Chỉ THÊM object vào push(...); id step-microservices-NNN tăng dần.
(window.LESSON_STEPS = window.LESSON_STEPS || []).push(
{
  id: 'step-microservices-001',
  lesson: 'lesson-microservices-001',
  heading: 'Cơ chế từng bước',
  type: 'order',
  prompt: 'Sắp xếp đúng thứ tự luồng transactional outbox khi một request tạo đơn hàng thành công (từ nhận request tới consumer xử lý).',
  lines: [
    'Nhận request tạo đơn và mở một transaction trên database của service',
    'INSERT đơn vào bảng orders và INSERT event OrderCreated vào bảng outbox trong CÙNG transaction',
    'COMMIT: cả đơn hàng lẫn dòng outbox cùng bền vững; lúc này Kafka chưa nhận được message nào',
    'Relay quét các dòng outbox chưa gửi và publish payload lên Kafka topic',
    'Broker trả ACK, lúc này relay mới cập nhật sent_at để đánh dấu đã gửi',
    'Consumer nhận event và xử lý idempotent theo event_id ổn định (event có thể bị gửi lặp khi relay crash)'
  ],
  explain: '**Vì sao thứ tự này đúng:** outbox gom hai việc "ghi state nghiệp vụ" và "ghi ý định phát event" vào CÙNG một transaction database, nên database đảm bảo chúng cùng commit hoặc cùng rollback. Nếu tạo đơn xong mới INSERT outbox ở transaction khác thì đúng lúc process chết giữa hai việc, đơn có mà event mất; nếu INSERT outbox trước rồi mới tạo đơn thì khi tạo đơn lỗi, outbox lại chứa event cho một đơn không tồn tại. Sau COMMIT, việc publish mới do relay làm ở tiến trình riêng.\n\n**Vì sao relay publish trước rồi mới đánh dấu sent_at:** ACK là xác nhận của broker rằng message đã được nhận. Nếu đánh dấu trước rồi broker lỗi, event coi như đã gửi nhưng thực tế mất. Làm ngược lại (publish rồi mới đánh dấu) có cửa sổ crash giữa hai bước, dẫn tới gửi lặp — đó là at-least-once có chủ đích, nên bước cuối consumer phải idempotent theo event_id.',
  code: ''
},
{
  id: 'step-microservices-002',
  lesson: 'lesson-microservices-001',
  heading: 'Lỗi hay gặp trên production',
  type: 'predict',
  prompt: 'Điều gì xảy ra trên production khi relay gửi song song nhiều dòng outbox của cùng một đơn hàng, Kafka producer không đặt aggregate_id làm partition key và payload không có sequence/version?',
  options: [
    'Kafka tự sắp xếp lại theo thời gian tạo event nên consumer luôn nhận OrderCreated trước OrderShipped',
    'Consumer luôn nhận đúng thứ tự vì mỗi event có event_id duy nhất',
    'OrderShipped có thể đến trước OrderCreated vì các event cùng đơn rơi vào partition khác nhau; cần dùng aggregate_id làm partition key và thêm sequence/version trong payload',
    'Relay sẽ bị Kafka từ chối các message sai thứ tự và tự gửi lại sau'
  ],
  answer: 2,
  explain: '**Vì sao đáp án đúng:** Kafka chỉ đảm bảo thứ tự message TRONG một partition. Khi không đặt partition key là aggregate_id (ví dụ order id), các event OrderCreated và OrderShipped của cùng đơn có thể được băm vào hai partition khác nhau và được các consumer đọc theo tốc độ khác nhau, nên event sau có thể tới trước. Cách sửa: dùng aggregate_id làm partition key để mọi event của cùng đơn vào cùng partition, đồng thời thêm sequence/version để consumer bỏ qua hoặc buffer event đến lệch thứ tự.\n\n**Vì sao các phương án khác sai:** Kafka không sắp xếp theo timestamp khi producer gửi vào nhiều partition — thứ tự chỉ có trong từng partition; event_id duy nhất chỉ giúp chống trùng chứ không tạo thứ tự; Kafka không kiểm tra quy tắc nghiệp vụ kiểu "OrderCreated phải trước OrderShipped" và không từ chối message sai thứ tự.'
},
{
  id: 'step-microservices-003',
  lesson: 'lesson-microservices-001',
  heading: 'Cơ chế từng bước',
  type: 'blank',
  prompt: 'Điền tên cột mà relay cập nhật sau khi nhận ACK từ broker (xem schema bảng outbox trong bài).',
  code: '-- Relay chỉ đánh dấu SAU KHI publish thành công và nhận ACK\nUPDATE outbox\n   SET ___ = now()\n WHERE event_id = ?',
  blanks: [['sent_at']],
  explain: '**Vì sao:** bảng outbox dùng cột {{sent_at}} (thời điểm đã gửi) làm dấu hiệu để relay không quét lại dòng đó. Quy tắc an toàn là publish trước, nhận ACK rồi mới UPDATE sent_at = now(). Nếu cập nhật trước khi publish mà broker lỗi thì dòng bị coi là "đã gửi" và event bị mất; nếu process chết ngay sau publish nhưng trước UPDATE thì lần quét sau dòng vẫn có sent_at NULL và được publish lại (gửi lặp, at-least-once). Ví dụ relay quét {{WHERE sent_at IS NULL ORDER BY created_at LIMIT 100}}; job purge xoá các dòng có sent_at cũ hơn vài ngày để bảng không phình to.'
},
{
  id: 'step-microservices-004',
  lesson: 'lesson-microservices-002',
  heading: 'Cơ chế từng bước',
  type: 'order',
  prompt: 'Sắp xếp các bước xử lý một message trong consumer idempotent (dùng bảng inbox và version theo aggregate).',
  lines: [
    'Broker giao message kèm message_id ổn định và version/sequence của aggregate',
    'Consumer mở một transaction trên database của chính nó',
    'INSERT vào bảng inbox với unique key (consumer, message_id); nếu đụng unique thì rollback và kết thúc, không làm side effect',
    'Nếu là event thay thế state: chỉ áp dụng khi version của message lớn hơn version hiện tại đã lưu',
    'Cập nhật projection/state nghiệp vụ trong cùng transaction với dòng inbox',
    'COMMIT database: dòng inbox và state cùng bền vững',
    'Commit offset lên broker sau khi database đã commit'
  ],
  explain: '**Vì sao thứ tự này đúng:** bước dedup và bước áp dụng nghiệp vụ phải nằm trong CÙNG một transaction DB để không bao giờ có chuyện "đã ghi inbox nhưng chưa cập nhật state" hay ngược lại. Unique key (consumer, message_id) là trọng tài nguyên tử: hai replica cùng xử lý cùng lúc, chỉ một INSERT thắng, replica kia nhận lỗi unique và dừng mà không trừ tiền lần hai. Kiểm tra version phải làm trước khi ghi state để event cũ đến muộn không ghi đè trạng thái mới; và nên dùng sequence tăng đơn điệu thay vì timestamp vì đồng hồ các máy có thể lệch.\n\n**Vì sao commit offset sau cùng:** nếu commit offset trước rồi DB lỗi, broker coi message đã xong và không giao lại → mất hiệu ứng. Commit offset sau tạo at-least-once (có thể giao trùng khi chết giữa DB commit và offset commit), và chính bảng inbox chặn phần trùng đó.',
  code: ''
},
{
  id: 'step-microservices-005',
  lesson: 'lesson-microservices-002',
  heading: 'Phân biệt event và command',
  type: 'predict',
  prompt: 'Đoán kết quả in ra. Mỗi message được coi là một command với message_id riêng; command phải thanh toán 100 cho cả m1 và m2.',
  code: 'import java.util.*;\n\npublic class Main {\n  static Set<String> inbox = new HashSet<>();\n  static int handled = 0;\n\n  static void handle(String msgId, int amount) {\n    if (!inbox.add(msgId)) return;\n    handled += amount;\n  }\n\n  public static void main(String[] args) {\n    handle("m1", 100);\n    handle("m2", 100);\n    handle("m1", 100);\n    System.out.println(handled + " " + inbox.size());\n  }\n}',
  options: ['100 1', '200 2', '300 3', '200 3'],
  answer: 1,
  explain: '**Vì sao đáp án đúng là 200 2:** {{inbox.add("m1")}} lần đầu trả true nên cộng 100; {{m2}} có id khác cũng là command hợp lệ nên cộng tiếp 100 thành 200. Lần gọi lại {{m1}} bị {{add}} trả false vì đã có trong set, nên không cộng thêm. Set cuối cùng có 2 phần tử m1 và m2 vì lần thêm trùng không thay đổi kích thước.\n\n**Vì sao các phương án khác sai:** "100 1" hiểu nhầm là bỏ cả m2 chỉ vì payload giống m1 — đó là bẫy của việc dedup theo payload/số tiền thay vì message_id; hai giao dịch hợp lệ có thể cùng số tiền. "300 3" sai vì lần gửi lại m1 phải bị chặn bởi chính inbox, nếu không thì dedup vô nghĩa. "200 3" sai vì HashSet không thêm phần tử trùng, size vẫn là 2.'
},
{
  id: 'step-microservices-006',
  lesson: 'lesson-microservices-002',
  heading: 'Lỗi hay gặp trên production',
  type: 'tapline',
  prompt: 'Đoạn code dedup dưới đây chạy trong nhiều replica và mất trạng thái khi restart. Tìm dòng thể hiện check-then-act không nguyên tử (và cũng không bền).',
  code: 'Set<String> seen = new HashSet<>();\nvoid handle(Message msg) {\n  if (!seen.contains(msg.id())) {\n    charge(msg.amount());\n    seen.add(msg.id());\n  }\n}',
  bad: [3],
  explain: '**Dòng 3 là lỗi:** {{if (!seen.contains(msg.id()))}} là check-then-act tách rời. Hai replica cùng thấy id chưa có, cả hai cùng đi vào nhánh và cùng gọi {{charge}}, trừ tiền hai lần. Ngoài ra {{HashSet}} chỉ nằm trong RAM một process: restart là mất hết, replica khác không thấy, và process chết giữa dòng 4 và dòng 5 cũng gây trừ tiền lần nữa khi broker giao lại.\n\n**Cách sửa:** dùng bảng inbox có unique constraint {{(consumer, message_id)}} và cập nhật state trong CÙNG transaction DB; xử lý lỗi unique như tín hiệu duplicate (rollback, không side effect). Khi đó database là trọng tài nguyên tử, không phải một phép kiểm tra rồi mới hành động.'
},
{
  id: 'step-microservices-007',
  lesson: 'lesson-microservices-002',
  heading: 'Dedup và version',
  type: 'blank',
  prompt: 'Điền biểu thức cần so sánh để chỉ áp dụng event snapshot mới hơn state đã lưu.',
  code: '// Chỉ áp event dạng snapshot khi nó mới hơn trạng thái hiện tại\nif (incoming.version() > ___) {\n    apply(incoming);\n}',
  blanks: [['current.version()', 'current.version']],
  explain: '**Vì sao:** với event thay thế state (ví dụ {{OrderStatusChanged}} mang snapshot mới), consumer lưu version/sequence theo aggregate. Chỉ khi {{incoming.version() > current.version()}} mới ghi đè state; event cũ đến muộn (version nhỏ hơn hoặc bằng) bị bỏ qua phần áp dụng state, tránh chuyện đơn đã Shipped lại bị ghi đè về Paid. Không dùng timestamp đồng hồ để so vì clock skew giữa các máy làm so sánh sai. Với event cộng dồn (trừ tiền, tăng số dư) thì version không thay thế được dedup theo message_id, vẫn phải có inbox.'
},
{
  id: 'step-microservices-008',
  lesson: 'lesson-microservices-003',
  heading: 'Cơ chế từng bước',
  type: 'order',
  prompt: 'Sắp xếp các bước của saga đặt hàng khi bước giữ kho thất bại sau khi tiền đã được authorize (trừ).',
  lines: [
    'Order service tạo đơn ở trạng thái PENDING và commit trong database của nó',
    'Orchestrator gọi Payment service authorize/trừ tiền; Payment commit trong database của mình',
    'Orchestrator gọi Inventory service reserve kho',
    'Reserve kho thất bại, trả về cho orchestrator biết bước 2 (tính từ 0) đã lỗi',
    'Orchestrator gọi compensation: Payment thực hiện refund cho khoản đã trừ',
    'Orchestrator đánh dấu đơn CANCELLED/FAILED và lưu trạng thái saga bền vững'
  ],
  explain: '**Vì sao thứ tự này đúng:** mỗi service có database riêng và mỗi bước là một local transaction đã commit, nên không có lệnh rollback nào xoá được tiền đã trừ ở Payment. Khi reserve kho lỗi, orchestrator phải tạo hành động nghiệp vụ MỚI là refund (compensation) cho các bước đã thành công, rồi mới chuyển đơn sang CANCELLED. Không thể refund trước khi authorize xong vì chưa có gì để hoàn; không thể bỏ qua refund vì khách sẽ bị giữ tiền oan.\n\n**Điểm cần nhớ:** compensation không phải rollback thời gian — phí có thể không hoàn, tiền về chậm. Trạng thái từng bước phải được lưu bền vững để orchestrator restart vẫn biết đã trừ tiền hay chưa mà không gọi lại từ đầu (tránh trừ hai lần).',
  code: ''
},
{
  id: 'step-microservices-009',
  lesson: 'lesson-microservices-003',
  heading: 'Orchestration và choreography',
  type: 'predict',
  prompt: 'Chương trình mô phỏng một orchestrator chạy tuần tự các bước đặt hàng; reserve kho trả về false. Đoán dòng log in ra.',
  code: 'import java.util.*;\n\npublic class Main {\n  static List<String> log = new ArrayList<>();\n\n  static boolean reserve() {\n    log.add("reserve:FAIL");\n    return false;\n  }\n\n  public static void main(String[] args) {\n    log.add("createPending");\n    log.add("authorize:OK");\n    if (!reserve()) {\n      log.add("refund");\n      log.add("cancel");\n    }\n    System.out.println(String.join(" -> ", log));\n  }\n}',
  options: [
    'createPending -> authorize:OK -> reserve:FAIL -> cancel -> refund',
    'createPending -> reserve:FAIL -> cancel',
    'createPending -> authorize:OK -> reserve:FAIL -> cancel',
    'createPending -> authorize:OK -> reserve:FAIL -> refund -> cancel'
  ],
  answer: 3,
  explain: '**Vì sao đáp án đúng:** log ghi theo đúng thứ tự gọi. Orchestrator tạo đơn, authorize tiền thành công, rồi reserve kho và ghi reserve:FAIL. Vì {{reserve()}} trả false, nhánh if chạy {{log.add("refund")}} trước rồi mới {{log.add("cancel")}}, nên dòng in ra có refund rồi cancel ở cuối.\n\n**Vì sao các phương án khác sai:** phương án đảo cancel trước refund sai vì phải hoàn tác bước đã thành công (tiền đã trừ) trước khi đánh dấu đơn huỷ — nếu huỷ đơn trước rồi refund lỗi thì đơn đã huỷ mà tiền vẫn mất. Phương án bỏ authorize sai vì authorize nằm trước reserve trong luồng. Phương án thiếu refund sai vì bỏ mất compensation cho bước đã trừ tiền — đúng lỗi kinh điển làm khách bị giữ tiền. Đây cũng là lý do bài khuyên nên có orchestrator trung tâm cho luồng nhiều nhánh cần audit: nó biết rõ bước nào đã xong để bù đúng bước đó.'
},
{
  id: 'step-microservices-010',
  lesson: 'lesson-microservices-003',
  heading: 'Pitfall production',
  type: 'tapline',
  prompt: 'Chọn dòng tạo ra nguy cơ bù trừ sai khi lệnh gọi payment bị timeout (chưa rõ provider đã trừ tiền hay chưa).',
  code: 'void onAuthorizeTimeout(Order order) {\n  // Dịch vụ gọi không trả lời kịp, chưa biết provider đã trừ tiền chưa\n  paymentService.refund(order.id(), order.amount());\n  orderService.cancel(order.id());\n}',
  bad: [3],
  explain: '**Dòng 3 là lỗi:** timeout chỉ có nghĩa "không nhận được câu trả lời trong thời gian chờ", KHÔNG có nghĩa "thao tác thất bại". Lệnh authorize có thể vẫn đang chạy hoặc đã thành công ở provider. Refund ngay có thể hoàn tiền cho một khoản chưa từng bị trừ (mất tiền cho khách), còn nếu sau đó authorize mới commit thì khách bị trừ mà đơn đã huỷ. Đây là gốc của hoàn tiền hai lần và kho bị nhả oan.\n\n**Cách sửa:** đánh dấu bước là UNKNOWN, tra cứu kết quả theo sagaId hoặc gửi lại ĐÚNG idempotency key cũ để provider trả kết quả đã có; chỉ khi chắc chắn đã charge mới refund. Sau đó mới quyết định đi tiếp hay bù trừ và lưu trạng thái bền vững.'
},
{
  id: 'step-microservices-011',
  lesson: 'lesson-microservices-003',
  heading: 'An toàn thực thi',
  type: 'blank',
  prompt: 'Điền tên key dùng lại khi hỏi lại provider sau timeout, thay vì gửi một lệnh mới không liên quan.',
  code: '// authorize bị timeout: gửi lại ĐÚNG key cũ để provider trả kết quả cũ\nChargeResult r = paymentClient.queryOrRetry(sagaId, ___);',
  blanks: [['idempotencyKey', 'idempotencyKey()']],
  explain: '**Vì sao:** mỗi command trong saga nên mang theo sagaId và một idempotency key (khóa chống trùng do phía gọi sinh, ổn định qua các lần retry). Khi authorize timeout, gửi lại với CÙNG idempotency key để provider nhận ra đây là lệnh cũ: nếu đã charge thì trả lại kết quả cũ, nếu chưa thì mới charge một lần. Nếu sinh key mới mỗi lần retry, provider coi là hai lệnh khác nhau và trừ tiền hai lần. Thiết kế này cũng giúp compensation idempotent: refund gửi lặp với cùng key chỉ hoàn tiền một lần.'
},
{
  id: 'step-microservices-012',
  lesson: 'lesson-microservices-004',
  heading: 'Cơ chế từng bước',
  type: 'order',
  prompt: 'Sắp xếp luồng xử lý một message khi processor ném lỗi: phân loại lỗi, backoff và DLQ.',
  lines: [
    'Consumer nhận message kèm số lần thử (attempt) đã lưu',
    'Chạy processor; nếu thành công thì message rời hàng đợi',
    'Phân loại lỗi: lỗi permanent (schema sai, thiếu field, poison message) chuyển thẳng vào DLQ',
    'Lỗi transient: tăng attempts; nếu đã đạt maxAttempts thì chuyển DLQ kèm metadata (message id, topic, offset, lỗi rút gọn)',
    'Còn ngân sách thử: tính thời gian chờ bằng exponential backoff (gấp đôi mỗi lần) cộng jitter ngẫu nhiên',
    'Chờ tới dueAt rồi đưa message lại hàng đợi để thử lần sau'
  ],
  explain: '**Vì sao thứ tự này đúng:** phải phân loại lỗi TRƯỚC khi quyết định retry. Lỗi permanent không bao giờ tự hết khi thử lại; retry nó chỉ làm chậm các message khác trong cùng partition và có thể khiến consumer vượt max.poll.interval.ms rồi bị loại khỏi group. Lỗi transient (mạng reset, 429, 503) mới đáng thử lại, nhưng phải có trần số lần và trần thời gian.\n\n**Vì sao cần backoff + jitter:** thử lại ngay lập tức dồn nhiều request vào dependency đang suy yếu (retry storm). Backoff tăng dần giãn các lần thử; jitter làm lệch thời điểm giữa nhiều client để chúng không cùng "thức dậy" tạo đợt tải đồng bộ làm sập lại dịch vụ vừa hồi phục. DLQ chỉ có ích khi kèm alert, người sở hữu và quy trình replay có idempotency.',
  code: ''
},
{
  id: 'step-microservices-013',
  lesson: 'lesson-microservices-004',
  heading: 'Retry có nhịp',
  type: 'predict',
  prompt: 'Chương trình tính tổng thời gian chờ của 3 lần backoff đầu tiên với baseDelay = 100 ms. Đoán kết quả in ra.',
  code: 'public class Main {\n  static long delay(int attempt, long base) {\n    return base * (1L << (attempt - 1));\n  }\n\n  public static void main(String[] args) {\n    long total = 0;\n    for (int a = 1; a <= 3; a++) total += delay(a, 100);\n    System.out.println(total);\n  }\n}',
  options: ['700', '400', '300', '1500'],
  answer: 0,
  explain: '**Vì sao đáp án đúng là 700:** {{1L << (attempt - 1)}} là 2 mũ (attempt - 1). Lần 1: 100 * 2^0 = 100; lần 2: 100 * 2^1 = 200; lần 3: 100 * 2^2 = 400. Tổng cộng 100 + 200 + 400 = 700.\n\n**Vì sao các phương án khác sai:** 400 là delay của riêng lần thứ 3, không phải tổng. 300 là tổng nếu delay tăng tuyến tính (100 + 100 + 100 kiểu nhầm) hoặc bỏ mất lần 3; 1500 không khớp công thức nào (nếu nhân 3 mỗi lần thì 100 + 300 + 900 = 1300, còn cộng dồn sai kiểu khác mới ra số khác). Trên production công thức còn phải cộng jitter ngẫu nhiên và có maxDelay để tổng thời gian retry không vượt SLA nghiệp vụ.'
},
{
  id: 'step-microservices-014',
  lesson: 'lesson-microservices-004',
  heading: 'DLQ và khả năng vận hành',
  type: 'tapline',
  prompt: 'Chọn dòng khiến một poison message (payload hỏng gây exception mọi lần) làm tắc partition và không bao giờ tới DLQ.',
  code: 'void handle(Message msg) throws Exception {\n  while (true) {\n    try {\n      processor.handle(msg);\n      return;\n    } catch (Exception e) {\n      log.warn("retry", e);\n    }\n  }\n}',
  bad: [2],
  explain: '**Dòng 2 là lỗi:** {{while (true)}} thử lại vô hạn trên cùng thread consumer, không phân biệt lỗi transient hay permanent, không đếm attempt, không backoff và không có nhánh chuyển DLQ. Với một poison message (schema sai, thiếu field bắt buộc), processor ném exception ở MỌI lần thử, vòng lặp không bao giờ thoát: consumer không poll tiếp message sau, partition bị tắc, và nếu giữ lâu vượt {{max.poll.interval.ms}} (mặc định 300000 ms) thì broker loại consumer khỏi group gây rebalance liên tục.\n\n**Cách sửa:** đếm attempt; lỗi validation/permanent chuyển DLQ ngay; lỗi transient thì chỉ schedule thử lại khi còn ngân sách, có backoff + jitter, hết ngân sách cũng đưa vào DLQ kèm metadata để điều tra và replay.'
},
{
  id: 'step-microservices-015',
  lesson: 'lesson-microservices-005',
  heading: 'Cơ chế từng bước',
  type: 'order',
  prompt: 'Sắp xếp luồng giữ trace context từ client qua Service A, một thread pool và Service B.',
  lines: [
    'Client gửi request HTTP kèm header traceparent (version, trace-id, parent-id, flags)',
    'Service A extract header, tạo span gốc dùng đúng traceId và spanId mới',
    'Caller ở Service A capture Context hiện tại trước khi submit task vào thread pool',
    'Worker set context đã capture vào ThreadLocal/MDC rồi tạo span con cho công việc async',
    'Worker restore hoặc clear context trong finally khi task kết thúc (dù thành công hay ném exception)',
    'Service A gọi Service B và inject traceparent mới; các span kết thúc được đẩy vào batch exporter'
  ],
  explain: '**Vì sao thứ tự này đúng:** traceId phải được sinh một lần ở client/gateway rồi truyền đi để mọi span thuộc cùng một request nối thành một trace hoàn chỉnh; mỗi service tự sinh traceId mới sẽ làm trace đứt thành nhiều mảnh rời. Qua HTTP, ThreadLocal không đi theo network nên header traceparent là cầu nối duy nhất. Qua thread pool, ThreadLocal của thread caller không hiển thị ở worker tái sử dụng, nên phải capture context lúc submit, set trên worker, rồi restore/clear trong finally.\n\n**Vì sao finally bắt buộc:** nếu task ném exception mà không clear, context cũ nằm lại trên worker; task kế tiếp chạy trên cùng worker sẽ log nhầm traceId của request trước (thread leak). OpenTelemetry hỗ trợ sẵn {{Context.current().wrap(...)}} hoặc {{Context.taskWrapping(executor)}} để làm đúng việc capture/restore này.',
  code: ''
},
{
  id: 'step-microservices-016',
  lesson: 'lesson-microservices-005',
  heading: 'ThreadLocal không phải propagation',
  type: 'predict',
  prompt: 'Chương trình dùng một thread pool chỉ có một worker. Task đầu đặt ThreadLocal là trace-A nhưng không xoá; task sau chạy trên cùng worker chỉ gọi get(). Đoán kết quả in ra.',
  code: 'import java.util.concurrent.*;\n\npublic class Main {\n  static final ThreadLocal<String> TRACE = new ThreadLocal<>();\n\n  public static void main(String[] args) throws Exception {\n    ExecutorService pool = Executors.newSingleThreadExecutor();\n    pool.submit(() -> TRACE.set("trace-A")).get();\n    String seen = pool.submit(() -> TRACE.get()).get();\n    System.out.println(seen);\n    pool.shutdown();\n  }\n}',
  options: ['null', 'trace-A', 'trace-B', 'Ném NullPointerException'],
  answer: 1,
  explain: '**Vì sao đáp án đúng là trace-A:** ThreadLocal gắn giá trị với THREAD chứ không với task. Pool chỉ có một worker, task đầu chạy trên worker đó và đặt trace-A. Task sau được submit vào cùng worker, {{TRACE.get()}} đọc lại đúng giá trị còn sót trên thread đó nên in trace-A — dù task sau thuộc một request hoàn toàn khác. Đây chính là lỗi rò context giữa các task.\n\n**Vì sao các phương án khác sai:** null là điều mình MONG đợi nếu task đầu clear trong finally hoặc nếu mỗi task chạy trên thread mới; thực tế pool tái sử dụng worker nên không có null. trace-B không tồn tại trong chương trình, nếu có task sau set trace-B thì mới thấy B. NullPointerException sai vì {{ThreadLocal.get()}} trả null chứ không ném lỗi khi chưa set; chỉ {{System.out.println}} với null vẫn in ra "null". Cách đúng: mỗi task capture context của nó, set trước khi làm việc và restore/clear trong finally.'
},
{
  id: 'step-microservices-017',
  lesson: 'lesson-microservices-005',
  heading: 'Lỗi hay gặp trên production',
  type: 'tapline',
  prompt: 'Chọn dòng khiến traceId rò sang task kế tiếp trên cùng worker khi doWork() ném exception.',
  code: 'executor.submit(() -> {\n  MDC.put("traceId", captured);\n  doWork();\n  MDC.remove("traceId");\n});',
  bad: [4],
  explain: '**Dòng 4 là lỗi:** {{MDC.remove("traceId")}} nằm ngoài khối finally. Nếu {{doWork()}} ném exception ở dòng 3, luồng nhảy ra khỏi task, dòng 4 không bao giờ chạy, và traceId vẫn còn trên worker. Task kế tiếp chạy trên cùng worker (nếu nó quên set context) sẽ log bằng traceId cũ của request trước, làm tracing UI hiển thị sai luồng và rất khó điều tra.\n\n**Cách sửa:** lưu {{Map previous = MDC.getCopyOfContextMap()}} trước khi set, đặt phần set + work vào try, và trong finally restore lại previous (hoặc clear nếu trước đó không có context). Với OpenTelemetry, dùng {{try (Scope scope = captured.makeCurrent())}} — scope tự restore khi đóng, kể cả khi có exception.'
},
{
  id: 'step-microservices-018',
  lesson: 'lesson-microservices-005',
  heading: 'Cơ chế từng bước',
  type: 'blank',
  prompt: 'Điền method OpenTelemetry-style của Scope để context đã capture được set làm current cho task và tự restore khi đóng.',
  code: 'try (Scope scope = captured.___()) {\n    doWork();\n} finally {\n    if (span != null) span.end();\n}',
  blanks: [['makeCurrent']],
  explain: '**Vì sao:** trong OpenTelemetry, {{Context}} là đối tượng bất biến giữ trace context hiện tại; gọi {{makeCurrent()}} đặt context đó làm current cho thread hiện tại và trả về một {{Scope}}. Đặt trong try-with-resources thì khi ra khỏi khối (bình thường hoặc exception), {{Scope.close()}} tự restore context trước đó — không cần tự quản lý ThreadLocal và không sợ quên clear. Đây là lý do nên dùng wrapper của thư viện hoặc Java agent đã cấu hình thay vì tự set/remove MDC bằng tay; nhưng vẫn phải kiểm tra mọi thư viện async có thực sự được instrument không. Khi truyền sang thread pool, capture {{Context.current()}} ở thread submit rồi truyền vào task như trong đoạn code.'
},
{
  id: 'step-microservices-019',
  lesson: 'lesson-microservices-006',
  heading: 'Chuyển trạng thái nguyên tử',
  type: 'order',
  prompt: 'Sắp xếp các bước xử lý một request có idempotency key mới (key chưa tồn tại trong store) cho tới khi request thứ hai cùng key nhận kết quả cũ.',
  lines: [
    'Request gửi key + hash body; store.begin xử lý nguyên tử bằng ConcurrentHashMap.compute hoặc UPDATE có điều kiện',
    'Chưa có entry cho (tenant, endpoint, key): ghi trạng thái PENDING và nhận quyền BEGIN',
    'Chạy nghiệp vụ đúng một lần',
    'Gán result vào entry trước',
    'Đặt trạng thái COMPLETED sau khi result đã có (hoặc FAILED nếu nghiệp vụ lỗi chắc chắn)',
    'Request thứ hai cùng key thấy COMPLETED thì nhận REPLAY kết quả đã lưu và không chạy lại nghiệp vụ'
  ],
  explain: '**Vì sao thứ tự này đúng:** bước chiếm quyền BEGIN phải nguyên tử để hai request đồng thời không cùng thấy "key chưa có" rồi cùng chạy nghiệp vụ và trừ tiền hai lần. {{ConcurrentHashMap.compute}} khóa theo từng key/bin nên các key khác nhau vẫn chạy song song; ở store thật (DB/Redis) dùng unique index {{(tenant, endpoint, key)}} và UPDATE có điều kiện hoặc transaction.\n\n**Vì sao gán result TRƯỚC rồi mới đặt COMPLETED:** nếu đặt COMPLETED trước, một request khác có thể thấy trạng thái COMPLETED nhưng đọc result còn null và trả null cho client. Thứ tự đúng là lưu result xong mới công bố trạng thái; trong JVM {{compute}} tạo quan hệ happens-before giữa các lần compute cùng key, còn ở DB thì gói cả hai trong một câu UPDATE/transaction.',
  code: ''
},
{
  id: 'step-microservices-020',
  lesson: 'lesson-microservices-006',
  heading: 'Máy trạng thái',
  type: 'predict',
  prompt: 'Đoán kết quả in ra: process được gọi hai lần với CÙNG key k1, lần đầu tạo entry rồi đặt COMPLETED, lần sau đọc lại entry đó.',
  code: 'import java.util.concurrent.*;\n\npublic class Main {\n  record Entry(String state, String result) {}\n\n  static ConcurrentHashMap<String, Entry> store = new ConcurrentHashMap<>();\n  static int businessRuns = 0;\n\n  static String handle(String key, String payload) {\n    businessRuns++;\n    return "R:" + payload;\n  }\n\n  static String process(String key, String payload) {\n    String[] out = new String[1];\n    store.compute(key, (k, e) -> {\n      if (e == null) {\n        out[0] = handle(key, payload);\n        return new Entry("COMPLETED", out[0]);\n      }\n      out[0] = e.result();\n      return e;\n    });\n    return out[0];\n  }\n\n  public static void main(String[] args) {\n    System.out.println(process("k1", "pay") + " " + process("k1", "pay") + " runs=" + businessRuns);\n  }\n}',
  options: [
    'R:pay R:pay runs=2',
    '409 409 runs=1',
    'R:pay R:pay runs=1',
    'null null runs=0'
  ],
  answer: 2,
  explain: '**Vì sao đáp án đúng là R:pay R:pay runs=1:** lần gọi đầu {{compute}} thấy entry null, chạy {{handle}} (businessRuns tăng lên 1), trả về Entry state COMPLETED với result R:pay. Lần gọi thứ hai {{compute}} thấy entry đã có, KHÔNG gọi handle mà gán {{out[0] = e.result()}} là R:pay, trả lại entry cũ. Kết quả hai lần đều là R:pay và nghiệp vụ chỉ chạy một lần.\n\n**Vì sao các phương án khác sai:** "runs=2" là điều xảy ra khi không có idempotency store (trừ tiền hai lần). "409 409 runs=1" sai vì 409 dành cho PENDING in-flight hoặc hash khác; ở đây entry đã COMPLETED nên phải REPLAY kết quả cũ, không phải từ chối cả hai. "null null runs=0" sai vì lần đầu key chưa có thì phải BEGIN và chạy nghiệp vụ, không thể trả null; null chỉ xảy ra ở lỗi thứ tự ghi result sau khi đã đặt COMPLETED.'
},
{
  id: 'step-microservices-021',
  lesson: 'lesson-microservices-006',
  heading: 'Pitfall production',
  type: 'tapline',
  prompt: 'Chọn dòng sai thứ tự ghi trạng thái khiến request khác có thể thấy COMPLETED nhưng đọc result còn null.',
  code: 'void finish(Store store, String key, String result) {\n  store.markCompleted(key);\n  store.saveResult(key, result);\n}',
  bad: [2],
  explain: '**Dòng 2 là lỗi:** {{markCompleted(key)}} chạy trước {{saveResult(key, result)}}. Giữa hai dòng có một cửa sổ mà entry đã mang trạng thái COMPLETED nhưng result chưa được ghi; request khác cùng key tới đúng lúc đó sẽ đi nhánh REPLAY và trả về null (hoặc dữ liệu cũ) cho client. Nếu process chết giữa hai dòng thì key kẹt vĩnh viễn ở COMPLETED với result null.\n\n**Cách sửa:** lưu result trước rồi mới chuyển trạng thái COMPLETED, lý tưởng nhất là ghi cả hai trong một thao tác nguyên tử (một câu UPDATE trong DB hoặc một lần {{compute}} trong map). Tương tự với FAILED: chỉ đánh FAILED sau khi chắc chắn nghiệp vụ đã rollback hết, không để lại side effect đã xảy ra một phần.'
},
{
  id: 'step-microservices-022',
  lesson: 'lesson-microservices-006',
  heading: 'Vì sao retry luôn xảy ra',
  type: 'blank',
  prompt: 'Điền cột còn thiếu trong unique index để khóa idempotency được scope theo tenant và endpoint.',
  code: '-- Key phải scope theo tenant và endpoint, không dùng key toàn cục\nCREATE UNIQUE INDEX ux_idem ON idempotency (tenant, endpoint, ___);',
  blanks: [['key', 'idempotency_key']],
  explain: '**Vì sao:** unique index gồm {{(tenant, endpoint, key)}} bảo đảm hai điều. Thứ nhất, khóa được cô lập theo tenant: nếu key là toàn cục, tenant A gửi trùng key của tenant B có thể nhận dữ liệu hoặc kết quả của B — lỗi bảo mật rất nặng. Thứ hai, cùng một key nhưng khác endpoint (ví dụ tạo đơn với xoá đơn) là hai thao tác khác nhau nên không được chặn nhau. Ngoài key, bảng còn lưu hash của body để chặn trường hợp client tái sử dụng key với payload khác: hash khác thì trả 409 CONFLICT thay vì replay kết quả của payload cũ. Với DB thật, unique index này cũng là thứ giúp hai instance/pod đồng thời không cùng chiếm key.'
},
{
  id: 'step-microservices-023',
  lesson: 'lesson-microservices-007',
  heading: 'Thứ tự và mã trả về',
  type: 'order',
  prompt: 'Sắp xếp luồng xoá một id trong lô khi bước xoá blob bị lỗi, từ đầu tới lúc job reconcile hoàn tất.',
  lines: [
    'Xoá row trong database cho id đó',
    'Row không tồn tại: coi như đã xoá (idempotent) và bỏ qua các bước blob, notify của id này',
    'Xoá blob trong object store cho id đó',
    'Blob lỗi: ghi compensation ledger đánh dấu việc còn dang dở cho id này',
    'Tổng hợp cả lô: có ít nhất một id lỗi nên trả 207 Multi-Status kèm detail code và msg từng id',
    'Job reconcile đọc ledger, thử lại bước blob còn thiếu rồi notify downstream khi dữ liệu đã biến mất'
  ],
  explain: '**Vì sao thứ tự này đúng:** ba hệ thống (Database, Object Store, Downstream) có transaction riêng, không có 2PC thực dụng bao trùm cả ba. Thứ tự DB → Blob → Notify được chọn theo quan hệ phụ thuộc: DB là source of truth nên xoá trước để nếu DB lỗi thì không tạo blob mồ côi; Notify đi cuối vì downstream chỉ nên hành động khi dữ liệu thực sự đã biến mất, nếu notify sớm downstream đọc DB vẫn còn row sẽ sai.\n\n**Vì sao khi blob lỗi vẫn trả 207 chứ không 500:** 500 che mất thông tin id nào đã xoá xong; 207 Multi-Status cho client biết chính xác từng id (200 hay 500) để quyết định retry hay báo cáo. Ledger ghi phần đã làm (không ghi bước chưa làm) để job reconcile chỉ chạy nốt bước còn thiếu, không xoá lại row hay gửi notify hai lần.',
  code: ''
},
{
  id: 'step-microservices-024',
  lesson: 'lesson-microservices-007',
  heading: 'Cơ chế từng bước',
  type: 'predict',
  prompt: 'Chương trình mô phỏng xoá blob cho ba id; deleteBlob trả về false với id o2. Đoán dòng kết quả tổng hợp in ra.',
  code: 'import java.util.*;\n\npublic class Main {\n  static boolean deleteBlob(String id) {\n    return !id.equals("o2");\n  }\n\n  public static void main(String[] args) {\n    List<String> rows = new ArrayList<>();\n    boolean anyFail = false;\n    for (String id : List.of("o1", "o2", "o3")) {\n      if (!deleteBlob(id)) {\n        anyFail = true;\n        rows.add(id + "=500");\n        continue;\n      }\n      rows.add(id + "=200");\n    }\n    System.out.println((anyFail ? "207 " : "200 ") + String.join(",", rows));\n  }\n}',
  options: [
    '200 o1=200,o2=200,o3=200',
    '207 o1=200,o2=500,o3=200',
    '500 o2=500',
    '207 o2=500'
  ],
  answer: 1,
  explain: '**Vì sao đáp án đúng là 207 o1=200,o2=500,o3=200:** vòng lặp xử lý từng id độc lập. o1 và o3 xoá blob thành công nên ghi =200; o2 thất bại nên anyFail thành true và ghi o2=500, sau đó continue sang id tiếp theo chứ không dừng cả lô. Cuối cùng vì anyFail true nên trả mã 207 Multi-Status kèm detail của cả ba id.\n\n**Vì sao các phương án khác sai:** phương án 200 là khi orchestrator bỏ qua lỗi blob và báo thành công — đúng lỗi production khiến dữ liệu mồ côi tồn tại âm thầm. Phương án 500 o2=500 sai vì 500 toàn cục làm client không biết o1 và o3 đã xoá xong, mất thông tin thành công một phần. Phương án 207 o2=500 thiếu detail o1, o3 — client không thể biết id nào đã xong. Nhớ rằng client phải đọc từng dòng trong detail, không được coi 207 là thành công hoàn toàn.'
},
{
  id: 'step-microservices-025',
  lesson: 'lesson-microservices-007',
  heading: 'Lỗi hay gặp trên production',
  type: 'tapline',
  prompt: 'Chọn dòng khiến API trả 200 OK dù blob chưa bị xoá, tạo dữ liệu mồ côi âm thầm.',
  code: 'Detail deleteOne(String id) {\n  if (!db.deleteRows(id)) return new Detail(id, 200, "absent");\n  try { objects.deleteBlob(id); } catch (Exception ignored) { }\n  downstream.notify(id);\n  return new Detail(id, 200, "deleted");\n}',
  bad: [3],
  explain: '**Dòng 3 là lỗi:** khối catch rỗng nuốt exception của {{deleteBlob}}. Row DB đã bị xoá, blob lỗi thì còn lại file mồ côi, nhưng chương trình vẫn chạy tiếp notify và trả 200 "deleted" như mọi thứ đã xong. Không có ledger ghi lại việc dang dở nên không có job nào quay lại xoá blob; lỗi này âm thầm, cả client lẫn monitoring đều tưởng ổn.\n\n**Cách sửa:** không nuốt exception. Bắt lỗi, ghi compensation ledger cho phần đã làm (row DB đã xoá), trả Detail code 500 với msg cho id đó để lô tổng hợp thành 207; job reconcile sẽ đọc ledger và thử lại xoá blob (idempotent: blob không còn thì coi như thành công) rồi notify.'
},
{
  id: 'step-microservices-026',
  lesson: 'lesson-microservices-007',
  heading: 'Tiến độ và compensation',
  type: 'blank',
  prompt: 'Điền method của Set kiểm tra id đã hoàn tất cả ba bước để lần retry trả 200 ngay, không xoá hay notify lại.',
  code: '// Retry / reconcile chỉ chạy bước chưa xong của id\nif (completed.___(id)) {\n    return new Detail(id, 200, "already deleted");\n}',
  blanks: [['contains']],
  explain: '**Vì sao:** tập {{completed}} (hoặc {{EnumSet<Step> done}} theo từng id) lưu các bước đã thành công. Đầu mỗi lần xử lý, nếu id đã hoàn tất thì trả 200 ngay; nếu mới xong một phần thì chỉ chạy những bước còn thiếu. Nhờ vậy retry không gửi notify lần hai (người dùng nhận hai email hoặc hai webhook — rất nguy hiểm), không xoá blob hai lần và không tạo side effect trùng. Trên production tiến độ và ledger phải nằm trong DB/Redis bền vững, không để trong RAM như bài tập, để restart vẫn biết đang ở bước nào; ngoài ra bước phía đối tác (xoá blob, notify) cũng nên idempotent.'
},
{
  id: 'step-microservices-027',
  lesson: 'lesson-microservices-008',
  heading: 'Vì sao compensation phải chạy ngược thứ tự',
  type: 'order',
  prompt: 'Sắp xếp đúng thứ tự các bước của saga bốn bước khi bước giao hàng (bước cuối) thất bại vì hết xe.',
  lines: [
    'Bước 0: Kho reserve SKU-42 thành công (hàng đã được giữ)',
    'Bước 1: Thanh toán authorize 250000 thành công (tiền đã được giữ)',
    'Bước 2: Vận chuyển schedulePickup thất bại vì hết xe',
    'Compensation bước 1: gọi refund 250000 với cùng idempotency key',
    'Compensation bước 0: gọi release kho đã giữ cho SKU-42'
  ],
  explain: '**Vì sao phải ngược thứ tự:** bước sau được xây trên kết quả bước trước. Nếu nhả kho trước rồi mới refund/hủy giao vận, đội giao vận có thể vẫn tới lấy hàng trong khi chỗ hàng đã bị bán cho khách khác; nếu refund trước khi hủy lệnh giao thì đơn còn sống mà tiền đã mất. Engine hoạt động như một stack undo: lỗi ở bước k thì chỉ compensate các bước 0..k-1 theo thứ tự k-1, k-2, ..., 0. Bước vừa lỗi (bước 2) không được compensate vì nó chưa thành công, không có gì để bù.\n\n**Lưu ý về compensation:** refund phải dùng cùng idempotency key để retry không hoàn tiền hai lần; và nếu bước schedPickup là timeout chứ không phải lỗi rõ ràng thì phải đánh dấu UNKNOWN, tra cứu trạng thái trước khi quyết định bù trừ.',
  code: ''
},
{
  id: 'step-microservices-028',
  lesson: 'lesson-microservices-008',
  heading: 'Khung engine tổng quát',
  type: 'predict',
  prompt: 'Chương trình mô phỏng vòng lặp compensation của engine: compensations[0] là releaseStock, compensations[1] là refund; bước lỗi là failedStep = 2. Đoán kết quả in ra.',
  code: 'import java.util.*;\n\npublic class Main {\n  static List<String> log = new ArrayList<>();\n\n  public static void main(String[] args) {\n    List<String> compensations = List.of("releaseStock", "refund");\n    int failedStep = 2;\n    for (int i = failedStep - 1; i >= 0; i--) {\n      log.add(compensations.get(i));\n    }\n    System.out.println(String.join(" -> ", log));\n  }\n}',
  options: [
    'refund -> releaseStock',
    'releaseStock -> refund',
    'refund',
    'releaseStock'
  ],
  answer: 0,
  explain: '**Vì sao đáp án đúng là refund -> releaseStock:** vòng lặp bắt đầu từ i = failedStep - 1 = 1 và giảm dần về 0. Lần đầu lấy compensations.get(1) là refund (bù bước 1 thanh toán), lần sau lấy compensations.get(0) là releaseStock (bù bước 0 giữ kho). Đây là thứ tự ngược 1, 0 như quy tắc k-1, ..., 0.\n\n**Vì sao các phương án khác sai:** "releaseStock -> refund" là vòng lặp xuôi i = 0 tới 1 — nhả kho trước khi hủy/hoàn tiền, phá quan hệ phụ thuộc giữa các bước. "refund" và "releaseStock" chỉ chạy một bước, bỏ sót compensation của bước kia, nghĩa là một phần nghiệp vụ không bao giờ được hoàn tác. Chú ý vòng lặp cũng phải dừng ở 0 (i >= 0) và không được compensate bước failedStep vì bước đó chưa thành công.'
},
{
  id: 'step-microservices-029',
  lesson: 'lesson-microservices-008',
  heading: 'Lỗi hay gặp trên production',
  type: 'tapline',
  prompt: 'Chọn dòng sai khiến compensation chạy theo thứ tự xuôi thay vì ngược từ k-1 về 0.',
  code: 'void compensateFrom(Saga saga, int failedStep) {\n  for (int i = 0; i < failedStep; i++) {\n    saga.steps().get(i).compensate().run(saga.id());\n  }\n}',
  bad: [2],
  explain: '**Dòng 2 là lỗi:** vòng lặp {{for (int i = 0; i < failedStep; i++)}} chạy xuôi 0, 1, 2... tới failedStep - 1. Nhưng bước sau dựa trên kết quả bước trước, nên phải bù ngược: nhả tài nguyên của bước sau cùng trước rồi mới tới bước đầu. Ví dụ failedStep = 2: vòng lặp này bù bước 0 (nhả kho) trước rồi mới bù bước 1 (refund tiền); nếu refund lỗi, kho đã nhả còn đơn vẫn ở trạng thái cần hoàn tiền, hoặc đội giao vận vẫn tới lấy hàng đã bị bán.\n\n**Cách sửa:** {{for (int i = failedStep - 1; i >= 0; i--)}} để chạy k-1, k-2, ..., 0, và chỉ compensate các bước đã thành công (bước failedStep chưa có gì để bù). Ngoài ra nếu compensation của một bước lỗi, không được chỉ log ERROR rồi bỏ qua — phải retry có giới hạn, lưu COMPENSATION_PENDING và alert.'
},
{
  id: 'step-microservices-030',
  lesson: 'lesson-microservices-008',
  heading: 'Trạng thái saga lưu ở đâu',
  type: 'blank',
  prompt: 'Điền trạng thái còn dang dở (đang bù trừ) mà scanner phục hồi cũng phải nhặt lại sau restart.',
  code: '-- Scanner tìm saga kẹt cần làm tiếp sau restart\nSELECT * FROM saga_state\n WHERE status IN (\'RUNNING\', \'___\')\n   AND updated_at < now() - interval \'5 minutes\';',
  blanks: [['COMPENSATING']],
  explain: '**Vì sao:** bảng {{saga_state}} lưu trạng thái tổng và trạng thái từng bước ({{step_states}}). Một saga có thể kẹt ở hai trạng thái: RUNNING (đang chạy các bước thuận) hoặc COMPENSATING (bước thuận đã lỗi, đang chạy bù trừ). Scanner phục hồi sau crash/restart phải tìm cả hai để tiếp tục làm nốt; nếu chỉ quét RUNNING, saga đang bù dở sẽ nằm chết mãi, khách bị giữ tiền hoặc kho bị giữ hàng. Điều kiện {{updated_at < now() - interval "5 minutes"}} tránh nhặt nhầm saga đang được instance khác xử lý bình thường (lease/timeout). Nguyên tắc gốc: ghi transition của saga vào DB TRƯỚC hoặc cùng transaction với lúc phát command bước kế (kết hợp outbox ở bài 001) để restart biết chính xác đang đứng ở đâu.'
},
{
  id: 'step-microservices-031',
  lesson: 'lesson-microservices-008',
  heading: 'Vì sao compensate có thể bị gọi hai lần',
  type: 'predict',
  prompt: 'Engine gửi refund, payment đã hoàn tiền thành công nhưng engine crash TRƯỚC khi kịp ghi "refund xong" vào state. Sau restart, engine thấy bước chưa được bù nên gọi refund lần nữa. Nếu payment chưa có cơ chế chống trùng, hậu quả và phòng thủ đúng là gì?',
  options: [
    'Không thể xảy ra vì việc ghi state nằm trong cùng transaction với lệnh refund ở payment',
    'Payment tự bỏ qua lệnh trùng vì request có cùng sagaId, nên không cần phòng thủ gì thêm',
    'Chỉ cần tăng timeout HTTP để engine kịp ghi state trước khi bị restart',
    'Khách có thể được hoàn tiền hai lần; phòng thủ ở cả hai tầng: engine lưu trạng thái compensation theo sagaId + bước để không gọi lại bước đã bù xong, và phía nhận giữ idempotency key để lệnh trùng trả kết quả cũ thay vì hoàn thêm tiền'
  ],
  answer: 3,
  explain: '**Vì sao đáp án đúng:** đây là khoảng trống giữa "refund thành công ở payment" và "engine ghi nhận refund xong vào state". Vì hai hệ thống khác nhau, không có transaction chung, crash đúng lúc đó là hoàn toàn có thể; restart sẽ gọi compensate lần hai và nếu payment không chống trùng thì khách nhận hai lần tiền. Phòng thủ phải hai tầng: (1) engine lưu trạng thái compensation theo sagaId + bước, ghi trước/cùng lúc phát lệnh, để retry không gọi lại việc đã bù xong; (2) phía nhận (payment) giữ idempotency key để lệnh trùng trả kết quả cũ.\n\n**Vì sao các phương án khác sai:** phương án đầu sai vì không có transaction phân tán bao cả DB của engine lẫn payment — đó chính là lý do dùng saga/outbox. Phương án sagaId tự chống trùng sai: sagaId chỉ là mã quy trình, nếu payment không dùng nó làm idempotency key thì mỗi HTTP request vẫn là một lệnh hoàn tiền mới. Tăng timeout không xoá được cửa sổ crash sau khi payment thành công nhưng trước khi engine ghi state; crash vẫn xảy ra được.'
}
);
