// Màn chơi thật (AGENTS.md mục 19): steps cho track ai. Chỉ THÊM object vào push(...); id step-ai-NNN tăng dần.
(window.LESSON_STEPS = window.LESSON_STEPS || []).push(
{
  id: 'step-ai-001',
  lesson: 'lesson-ai-001',
  heading: '2. Một cuộc gọi LLM trông như thế nào?',
  type: 'predict',
  prompt: 'Bạn tạo HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)) nhưng không đặt HttpRequest.timeout(). Provider nhận request và trả sau 40 giây; server có 200 request chạy gần như cùng lúc. Điều gì có thể xảy ra?',
  options: [
    'HttpClient tự coi 5 giây là giới hạn toàn request và ném timeout sau 5 giây',
    'Provider tự ngắt kết nối sau 5 giây vì connectTimeout là giới hạn toàn cục',
    'Request bị treo tới khi provider đóng kết nối; nhiều request như vậy có thể cạn pool thread của server, kể cả các API không liên quan AI',
    'HttpClient ném lỗi ngay lập tức vì không có timeout đọc response'
  ],
  answer: 2,
  explain: 'Đáp án đúng là phương án 3 (index 2). connectTimeout chỉ giới hạn lúc nối TCP/TLS, không áp cho việc đọc response; HttpRequest.timeout() mới là giới hạn toàn cuộc gọi và nếu không đặt thì HttpClient chờ không hạn. Vì vậy request có thể treo tới khi provider đóng hoặc server tắt. 200 request treo như vậy có thể chiếm hết pool thread (Tomcat/Netty mặc định vài trăm), kéo sập cả các API không liên quan AI. Phương án 1 sai vì connectTimeout không phải requestTimeout; phương án 2 sai vì provider không biết giới hạn của bạn; phương án 4 sai vì lỗi chỉ ném khi có timeout hoặc kết nối lỗi, không có timeout thì không ném sớm.'
},
{
  id: 'step-ai-002',
  lesson: 'lesson-ai-001',
  heading: '3. Lỗi và retry: phần quyết định độ ổn định',
  type: 'order',
  prompt: 'Sắp xếp một vòng retry có backoff, jitter và deadline cho một request LLM.',
  lines: [
    'Nhận status 429 hoặc 5xx từ provider và đọc header retry-after nếu có',
    'Tính delay = min(capMs, baseMs * 2^attempt) theo công thức backoff',
    'Cộng jitter ngẫu nhiên để nhiều client không retry cùng nhịp',
    'Kiểm tra còn đủ thời gian cho một lần thử trong deadline của request',
    'Đợi delay rồi gửi lại request giống hệt (kèm idempotency key nếu có tác dụng phụ)',
    'Đến khi hết số lần thử hoặc gặp lỗi không retryable thì chuyển sang fallback',
    'Ghi requestId, status, số lần thử và delay để đo retry rate'
  ],
  explain: 'Thứ tự đúng: nhận lỗi và đọc retry-after, tính backoff, thêm jitter, kiểm tra deadline, đợi và gửi lại, cuối cùng là giới hạn số lần/đi fallback rồi mới log. Tính backoff trước khi đợi để delay không vượt cap; kiểm tra deadline trước khi sleep để không đợi hết deadline rồi mới gọi. Log nên ở cuối vì nó mô tả kết quả của cả vòng, và phải ghi cả khi fallback để đo retry rate.'
},
{
  id: 'step-ai-003',
  lesson: 'lesson-ai-001',
  heading: '4. Measurement: đo bằng số, không bằng cảm giác',
  type: 'blank',
  prompt: 'Điền mẫu số của công thức recall@k: tổng số tài liệu đúng, không phải k.',
  code: 'double recallAtK = (double) relevantFound / ___;',
  blanks: [['relevant.size()']],
  explain: 'recall@k = số tài liệu đúng nằm trong top-k / tổng số tài liệu đúng. Mẫu số là kích thước tập relevant (relevant.size()), không phải k: nếu mẫu số là k thì câu hỏi có một tài liệu đúng vẫn cho recall 1.0 dù chỉ tìm được một phần, và đo vô nghĩa. precision@k thì mẫu số là k. Khi relevant rỗng phải quy ước rõ (thường trả 1.0 hoặc bỏ case) để tránh chia cho 0.'
},
{
  id: 'step-ai-004',
  lesson: 'lesson-ai-001',
  heading: '5. Checklist production',
  type: 'tapline',
  prompt: 'Chạm vào 2 dòng vi phạm checklist production (không log prompt/PII; retry có giới hạn, backoff và chỉ lỗi retryable). Đánh số dòng từ 1.',
  code: 'void callAi(Request req) {\n    log.info("prompt={}", req.prompt());\n    String reply = llm.call(req);\n    for (int i = 0; i < 10; i++) retry(req);\n}',
  bad: [2, 4],
  explain: 'Dòng 2 log cả prompt, có thể chứa PII/secret và rò rỉ dữ liệu người dùng; checklist chỉ cho log requestId, model, token, latency, cost. Dòng 4 retry 10 lần không điều kiện, không backoff/jitter và không kiểm tra deadline: lỗi 4xx cũng được retry, đốt quota và có thể gây thundering herd. Dòng 3 gọi model một lần là đúng; cách sửa dòng 2 là log không nội dung, dòng 4 là gọi qua policy retry có retryable, backoff + jitter + cap + tổng thời gian, rồi fallback.'
},
{
  id: 'step-ai-005',
  lesson: 'lesson-ai-002',
  heading: 'Cơ chế từng bước: từ văn bản gốc đến câu trả lời đã khôi phục',
  type: 'order',
  prompt: 'Sắp xếp các bước của pipeline mask/unmask cho một request LLM.',
  lines: [
    'Nhận văn bản gốc của người dùng',
    'Chạy regex theo thứ tự email → phone → CCCD → card, chỉ che card khi qua Luhn',
    'Thay từng PII bằng placeholder riêng có bộ đếm [TYPE_n]',
    'Lưu placeholder → giá trị gốc trong LinkedHashMap ở scope request',
    'Gửi văn bản đã che cho LLM và nhận câu trả lời',
    'Unmask trên biên trả về bằng mapping, rồi xóa mapping',
    'Dọn mapping khỏi bộ nhớ để tránh tràn và rò rỉ'
  ],
  explain: 'Thứ tự đúng: nhận gốc, phát hiện theo ưu tiên (email trước vì email chứa số có thể trùng phone), thay bằng placeholder, lưu mapping có thứ tự, gửi, unmask, dọn. Lưu mapping ngay sau khi thay để không mất khả năng khôi phục; unmask sau khi nhận để dữ liệu gốc không đi qua LLM. Dọn mapping sau khi unmask tránh rò rỉ bộ nhớ; giữ lâu hơn chỉ khi cần session với TTL.'
},
{
  id: 'step-ai-006',
  lesson: 'lesson-ai-002',
  heading: '9. Regex chi tiết',
  type: 'blank',
  prompt: 'Điền số chữ số còn lại sau tiền tố trong pattern phone của bài.',
  code: 'phone:  (?:\\+84|0)\\d{___}',
  blanks: [['9']],
  explain: 'Pattern trong bài là (?:\\+84|0)\\d{9}: bắt đầu bằng +84 hoặc 0 và theo sau đúng 9 chữ số. Với 0 thì tổng 10 số (0 + 9); với +84 thì +84 là quốc tế và 9 số còn lại là số nội địa, ví dụ +84 901 234 567. Nếu để {10} thì số 10 chữ số bắt đầu 0 sẽ không match, nếu để {8} thì thiếu số. Đây là lý do regex phải gắn với quy tắc domain (10 hoặc 11 số, +84), không chỉ "một dãy số".'
},
{
  id: 'step-ai-007',
  lesson: 'lesson-ai-002',
  heading: '6. Ví dụ tổng hợp',
  type: 'predict',
  prompt: 'Văn bản gốc: "Liên hệ 0901234567 hoặc a@b.com, CCCD 012345678901, thẻ 4532015112830366". Nếu pipeline chạy phone trước CCCD mà pattern phone không có ranh giới từ ở hai đầu, điều gì xảy ra?',
  options: [
    'CCCD vẫn được che đúng vì pattern phone chỉ match 10 số',
    '012345678901 bị cắt thành [PHONE_1]01, nên unmask trả về chuỗi sai và hai số cuối bị mất',
    'Hệ thống ném lỗi biên dịch vì hai regex chồng nhau',
    'Phone không bao giờ match vì CCCD dài hơn 10 số nên an toàn'
  ],
  answer: 1,
  explain: 'Đáp án đúng là phương án 2 (index 1). Phone 10 số bắt đầu 0 khớp được 10 số đầu của CCCD 012345678901, còn "01" còn lại; nếu không có \\b thì không có gì chặn phép ghép. Kết quả là placeholder sai và mapping trỏ tới chuỗi đã cắt, nên unmask không khôi phục đúng. Phương án 1 sai vì độ dài không tự bảo vệ; phương án 3 sai vì regex không gây lỗi biên dịch; phương án 4 sai vì không có ranh giới từ thì pattern vẫn match bên trong chuỗi dài.'
},
{
  id: 'step-ai-008',
  lesson: 'lesson-ai-002',
  heading: '5. Pitfall production',
  type: 'tapline',
  prompt: 'Chạm vào dòng làm lộ dữ liệu gốc ra log.',
  code: 'String sendToLlm(String raw) {\n    String masked = mask(raw);\n    log.debug("raw={}", raw);\n    String reply = llm.call(masked);\n    return unmask(reply);\n}',
  bad: [3],
  explain: 'Dòng 3 log nguyên văn raw, kể cả CCCD/số thẻ/email; debug log thường bị bật ở môi trường vận hành hoặc bị thu thập vào ELK, nên PII rời khỏi vùng được bảo vệ. Cách sửa: log chỉ requestId, số lượng PII đã che và loại PII, không log raw hay mapping. Dòng 2 và 4 đúng: che trước khi gọi, unmask sau khi nhận.'
},
{
  id: 'step-ai-009',
  lesson: 'lesson-ai-003',
  heading: 'Ví dụ mã: tính cosine similarity bằng tay',
  type: 'predict',
  prompt: 'Đoạn code tính cosine của a = [1, 1, 0] và b = [1, 0, 1] (đã guard vector toàn 0). Đoạn code in ra gì?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    int[] a = {1, 1, 0};\n    int[] b = {1, 0, 1};\n    long dot = 0;\n    double sumA = 0, sumB = 0;\n    for (int i = 0; i < a.length; i++) {\n      dot += (long) a[i] * b[i];\n      sumA += (double) a[i] * a[i];\n      sumB += (double) b[i] * b[i];\n    }\n    double cos = (sumA == 0.0 || sumB == 0.0) ? 0.0 : dot / (Math.sqrt(sumA) * Math.sqrt(sumB));\n    System.out.println(cos);\n  }\n}',
  options: ['0.4999999999999999', '0.5', '1.0', 'NaN'],
  answer: 0,
  explain: 'Đáp án đúng là phương án 1 (index 0). dot = 1, sumA = sumB = 2, nên cos = 1 / (sqrt(2) * sqrt(2)). Toán học ra 0.5, nhưng Java dùng double và sqrt(2) * sqrt(2) không bằng 2 chính xác (ra 2.0000000000000004), nên kết quả in ra 0.4999999999999999. Phương án 2 là giá trị lý tưởng nếu tính chính xác tuyệt đối; phương án 3 sai vì hai vector không cùng hướng (a có "spring", b không), nên cosine không thể 1; phương án 4 sai vì vector không toàn 0 nên không có 0/0. Khi so sánh điểm, dùng epsilon (chênh lệch nhỏ) thay vì == 0.5.'
},
{
  id: 'step-ai-010',
  lesson: 'lesson-ai-003',
  heading: '3. Vector hoá và similarity',
  type: 'blank',
  prompt: 'Điền điều kiện bắt buộc để hai vector so sánh được.',
  code: '// vector chỉ so sánh được nếu cùng embedding model và cùng ___',
  blanks: [['version']],
  explain: 'Vector chỉ có nghĩa trong không gian của một model/version nhất định: đổi model, đổi version, đổi chiều hoặc đổi chuẩn hoá thì cùng văn bản có thể ra vector khác, và cosine giữa hai không gian khác nhau vô nghĩa. Đây là lý do phải version hóa index và tính lại toàn bộ embedding khi đổi model; vector của model cũ không được so với model mới.'
},
{
  id: 'step-ai-011',
  lesson: 'lesson-ai-003',
  heading: '5. Top-k và ghép prompt',
  type: 'order',
  prompt: 'Sắp xếp các bước từ lọc quyền đến ghép prompt trong một truy vấn RAG.',
  lines: [
    'Lọc chunk theo allowedRoles của người dùng trước khi tìm',
    'Tính similarity giữa vector câu hỏi và mỗi ứng viên',
    'Bỏ chunk có similarity dưới ngưỡng (ví dụ 0.25)',
    'Sắp xếp giảm dần theo điểm, break tie theo docId để kết quả ổn định',
    'Cắt top-k (thường 3–5) sau khi đã lọc và xếp hạng',
    'Đánh số chunk [1]..[k] và gắn nguồn docId/page',
    'Ghép vào prompt có ràng buộc chỉ dùng ngữ cảnh và trích [số]'
  ],
  explain: 'Thứ tự đúng: lọc quyền trước, tính similarity, ngưỡng, sắp xếp kèm tie-break, cắt top-k, đánh số/nguồn, rồi ghép prompt. Lọc trước tránh tài liệu cấm chiếm chỗ top-k; ngưỡng trước khi cắt để bỏ rác; tie-break sau khi sort bằng điểm để hai lần gọi ra cùng kết quả; đánh số sau khi cắt vì số [n] phải khớp đúng chunk trong prompt. Ghép prompt cuối cùng vì nó cần danh sách đã chọn.'
},
{
  id: 'step-ai-012',
  lesson: 'lesson-ai-003',
  heading: 'Metadata của chunk và ngưỡng top-k',
  type: 'tapline',
  prompt: 'Chạm vào dòng khiến top-5 có thể toàn tài liệu người dùng không được thấy. Đánh số dòng từ 1.',
  code: 'List<Chunk> top50 = store.search(queryVec, 50);\nList<Chunk> top5 = top50.stream().limit(5).toList();\nList<Chunk> allowed = top5.stream().filter(c -> c.allowedRoles.contains(userRole)).toList();',
  bad: [3],
  explain: 'Dòng 3 lọc quyền sau khi đã cắt top-5: nếu 5 kết quả đầu đều thuộc phòng khác, allowed rỗng và người dùng nhận "không có tài liệu" dù trong 50 ứng viên có chunk đúng của họ. Cách đúng: lọc allowedRoles trên danh sách ứng viên (50) trước khi sort/limit, hoặc lọc ngay trong truy vấn vector. Dòng 1 và 2 không sai về quyền, nhưng nên sort/cắt sau khi lọc; nếu còn phải sort thì làm trên danh sách đã lọc.'
},
{
  id: 'step-ai-013',
  lesson: 'lesson-ai-004',
  heading: '2. Token và chi phí',
  type: 'predict',
  prompt: '10.000 request, mỗi request 5.000 token input và 500 token output. Giá giả định 3 USD mỗi 1 triệu token input và 15 USD mỗi 1 triệu token output. Code tính chi phí in ra gì?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    long requests = 10_000;\n    int inTokens = 5_000;\n    int outTokens = 500;\n    double cost = requests * (inTokens / 1_000_000.0 * 3 + outTokens / 1_000_000.0 * 15);\n    System.out.println(cost);\n  }\n}',
  options: ['0.225', '2250.0', '450.0', '225.0'],
  answer: 3,
  explain: 'Đáp án đúng là phương án 4 (index 3). Tính từng phần: 5.000/1.000.000 * 3 = 0.015 USD input; 500/1.000.000 * 15 = 0.0075 USD output; mỗi request 0.0225 USD; nhân 10.000 = 225.0 USD. Phương án 1 (0.225) là thiếu nhân 10.000 hoặc chia nhầm 1 tỷ; phương án 2 (2250.0) là gấp 10; phương án 3 (450.0) là chỉ tính input hoặc nhân đôi output. Vì input và output có giá khác nhau, không được dùng một đơn giá cho cả hai.'
},
{
  id: 'step-ai-014',
  lesson: 'lesson-ai-004',
  heading: 'Cơ chế từng bước: từ request đến quyết định an toàn',
  type: 'blank',
  prompt: 'Điền tên trường/nguồn ngân sách được kiểm tra trước khi gọi model.',
  code: 'int est = ticket.length() / 4 + 100;\nif (used + est > ___) throw new IllegalStateException("budget exceeded");',
  blanks: [['dailyBudget']],
  explain: 'dailyBudget là ngân sách theo ngày (hoặc theo feature) đã dùng ở field/class, so sánh trước khi gọi model. Nếu không có bước này, một request dài có thể vượt ngân sách đơn lẻ và gây bill shock. Sau khi có kết quả, phải cộng token thực tế vào used (input + output), không chỉ ước lượng, và cập nhật audit log.'
},
{
  id: 'step-ai-015',
  lesson: 'lesson-ai-004',
  heading: '9. Cost optimization',
  type: 'tapline',
  prompt: 'Chạm vào dòng làm cache trả câu trả lời cũ sau khi đổi model hoặc prompt. Đánh số dòng từ 1.',
  code: 'String classify(String ticket) {\n    String key = "classify:" + ticket;\n    String cached = cache.get(key);\n    if (cached != null) return cached;\n    String result = model.apply(ticket);\n    cache.put(key, result);\n    return result;\n}',
  bad: [2],
  explain: 'Dòng 2 tạo key chỉ từ tên tác vụ và ticket, không gồm modelId, prompt version, tham số (temperature, schema) hay tenant/user nếu kết quả phụ thuộc chúng. Đổi model hoặc sửa prompt mà key cũ vẫn có trong cache thì trả kết quả cũ, có thể sai nhãn. Cách sửa: key = tác vụ + modelId + promptVersion + tham số + (nếu có) tenant; dùng TTL và xoá key theo version khi deploy. Các dòng khác đúng: đọc cache trước khi gọi model, ghi sau khi có kết quả.'
},
{
  id: 'step-ai-016',
  lesson: 'lesson-ai-004',
  heading: '10. Confidence scoring và prompt injection',
  type: 'predict',
  prompt: 'Model trả confidence 0.70, ngưỡng human-in-the-loop là 0.7, và code so sánh "dưới ngưỡng" bằng dấu không bằng nhau (confidence < 0.7). Hệ thống làm gì?',
  options: [
    'Chuyển cho người duyệt vì 0.70 nằm trong ngưỡng',
    'Từ chối request vì confidence không đúng',
    'Tự động hành động vì 0.70 không nhỏ hơn 0.7',
    'Gọi lại model ba lần để lấy confidence cao hơn'
  ],
  answer: 2,
  explain: 'Đáp án đúng là phương án 3 (index 2). Vì dùng "<" chứ không phải "<=", 0.70 không nhỏ hơn 0.7 nên qua ngưỡng và tự động hành động. Nếu business muốn 0.70 cũng cần người duyệt, phải viết <= hoặc đặt ngưỡng 0.7000001 và nói rõ quy ước. Phương án 1 sai vì nhầm "dưới" với "nhỏ hơn hoặc bằng"; phương án 2 sai vì confidence hợp lệ; phương án 4 sai vì gọi lại không làm confidence tất định và tốn thêm chi phí.'
},
{
  id: 'step-ai-017',
  lesson: 'lesson-ai-005',
  heading: '4. Cosine similarity: công thức tính được bằng tay',
  type: 'predict',
  prompt: 'Hai vector đều toàn 0 (đoạn rỗng). Code dưới đây không có guard và in ra gì?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    double dot = 0, sa = 0, sb = 0;\n    int[] a = {0, 0}, b = {0, 0};\n    for (int i = 0; i < a.length; i++) {\n      dot += a[i] * b[i];\n      sa += a[i] * a[i];\n      sb += b[i] * b[i];\n    }\n    double cos = dot / (Math.sqrt(sa) * Math.sqrt(sb));\n    System.out.println(cos);\n  }\n}',
  options: ['NaN', 'Infinity', '0.0', 'IllegalArgumentException'],
  answer: 0,
  explain: 'Đáp án đúng là phương án 1 (index 0). dot = 0, sqrt(0) * sqrt(0) = 0, nên 0 / 0 trong double cho NaN, không ném exception. NaN phá sắp xếp: mọi so sánh với NaN đều false, thứ tự có thể thành ngẫu nhiên và điểm NaN lan sang kết quả. Cách đúng là guard norm bằng 0 rồi trả 0.0 hoặc bỏ chunk. Infinity chỉ xảy ra khi tử khác 0 và mẫu 0; với vector toàn 0 tử cũng 0 nên là NaN. Phương án 3 sai vì double không tự trả 0 khi thiếu guard; phương án 4 sai vì không có kiểm tra chia 0.'
},
{
  id: 'step-ai-018',
  lesson: 'lesson-ai-005',
  heading: '6. Re-ranking: vì sao chia thành hai giai đoạn',
  type: 'blank',
  prompt: 'Điền hằng số trong công thức reciprocal rank fusion (RRF).',
  code: '// điểm RRF của tài liệu = tổng 1 / (___ + hạng) trên từng danh sách xếp hạng',
  blanks: [['60']],
  explain: 'RRF dùng 1 / (60 + rank), với rank bắt đầu từ 1. Hằng số 60 làm phẳng ảnh hưởng của hạng: vị trí 1 chỉ được 1/61, vị trí 10 được 1/70, nên danh sách xếp hạng tốt không áp đảo tuyệt đối và hai nguồn (vector + BM25) cộng lại được. Đổi 60 thành 1 làm hạng 1 mạnh hơn hẳn, có thể lấn át nguồn kia; đổi thành 1000 làm gần như chỉ cộng hạng thô. Đây là lựa chọn tham số, không phải phép toán phổ quát.'
},
{
  id: 'step-ai-019',
  lesson: 'lesson-ai-005',
  heading: '7. Trích nguồn (citations): biến câu trả lời thành thứ kiểm chứng được',
  type: 'order',
  prompt: 'Sắp xếp quy trình kiểm chứng trích dẫn của server.',
  lines: [
    'Đánh số từng chunk trong context [1]..[k] kèm docId/page',
    'Yêu cầu model trong system prompt chỉ dùng ngữ cảnh và trích [số] sau mỗi nhận định',
    'Nhận câu trả lời và trích ra mọi id mà model đã ghi',
    'Kiểm tra mỗi id có nằm trong tập id đã gửi không',
    'Id lạ: gắn cờ, bỏ câu không có căn cứ hoặc yêu cầu model trả lời lại',
    'Không dựng link từ text model bịa; chỉ render nguồn theo id hợp lệ',
    'Hiển thị danh sách nguồn để người dùng đối chiếu'
  ],
  explain: 'Thứ tự đúng: đánh số trong prompt, ràng buộc model, trích id từ output, validate, xử lý id lạ, render an toàn, hiển thị nguồn. Nếu validate sau khi render thì link sai đã lọt xuống UI; nếu không trích id thì không có gì để kiểm tra; nếu bỏ id lạ mà không gắn cờ thì mất dấu vết để debug hallucination. Render sau validate là bắt buộc.'
},
{
  id: 'step-ai-020',
  lesson: 'lesson-ai-005',
  heading: '9. Lỗi hay gặp trên production',
  type: 'tapline',
  prompt: 'Chạm vào dòng gây kết quả đổi lung tung giữa hai lần gọi giống hệt. Đánh số dòng từ 1.',
  code: 'List<Chunk> results = store.search(queryVec);\nresults.sort(Comparator.comparingDouble(Chunk::score).reversed());\nList<Chunk> top = new ArrayList<>(results.subList(0, 5));',
  bad: [2],
  explain: 'Dòng 2 sort chỉ theo điểm, không break tie. Khi nhiều chunk có điểm bằng nhau (hoặc điểm float gần bằng nhưng trình tự input từ store đổi), thứ tự trong top-5 có thể thay đổi giữa hai lần gọi, dẫn tới prompt khác nhau và câu trả lời "chính xác" khác đi. Cách sửa: tie-break theo docId hoặc updatedAt ổn định, ví dụ thenComparing(Chunk::id). Dòng 1 lấy ứng viên đúng, dòng 3 cắt top-5 sau sort là đúng.'
},
{
  id: 'step-ai-021',
  lesson: 'lesson-ai-005',
  heading: '6. Re-ranking: vì sao chia thành hai giai đoạn',
  type: 'predict',
  prompt: 'recall@50 của vector + BM25 là 0.95 (không bỏ sót tài liệu đúng), nhưng top-5 sau đó xếp hạng sai và chất lượng câu trả lời kém. Thay đổi nào nên làm trước?',
  options: [
    'Thêm cross-encoder re-rank cho 50 ứng viên rồi cắt top-5',
    'Tăng top-k lên 200 để model có nhiều lựa chọn',
    'Bỏ hybrid search và chỉ dùng vector',
    'Tăng độ dài chunk lên để chứa đủ ngữ cảnh'
  ],
  answer: 0,
  explain: 'Đáp án đúng là phương án 1 (index 0). Recall cao nghĩa là tài liệu đúng có trong 50 ứng viên; lỗi nằm ở xếp hạng, nên re-rank (model đọc cặp câu hỏi-chunk) là khoản đầu tư sinh lời. Tăng top-k lên 200 không sửa thứ hạng, chỉ làm prompt dài và tốn token; bỏ hybrid có thể làm giảm recall; chunk to hơn làm embedding loãng, không giúp xếp hạng.'
},
{
  id: 'step-ai-022',
  lesson: 'lesson-ai-006',
  heading: '5. Retry có kiểm soát',
  type: 'order',
  prompt: 'Sắp xếp một vòng retry có kiểm soát trong một request LLM.',
  lines: [
    'Gửi request với deadline tổng còn lại của caller',
    'Nhận response, kiểm tra status và body; lưu lastStatus',
    'Xác định lỗi có retryable không (429, 500/502/503/504/529; không 4xx/501/505)',
    'Đọc retry-after nếu có, tính delay = min(cap, base * 2^(attempt-1))',
    'Cộng jitter và kiểm tra còn đủ thời gian cho một lần thử',
    'Đừng retry khi đã stream một phần; nếu hết lần thì đi fallback',
    'Ghi số lần thử, delay, status vào log/metric'
  ],
  explain: 'Thứ tự đúng: gửi, đọc kết quả, quyết định retryable, tính delay (ưu tiên retry-after), thêm jitter và kiểm tra deadline, dừng/streaming đã bắt đầu, rồi log. Retry-after phải được tôn trọng vì provider nói chờ bao lâu; không đọc nó thì có thể đợi quá ngắn và bị 429 tiếp. Kiểm tra deadline trước khi sleep để không vượt hạn mức của caller, và không retry khi stream đã phát chữ để tránh in trùng.'
},
{
  id: 'step-ai-023',
  lesson: 'lesson-ai-006',
  heading: '6. Circuit breaker: đừng tiếp tục gọi một nhà cung cấp đang chết',
  type: 'blank',
  prompt: 'Điền ngưỡng tỷ lệ lỗi để mở circuit trong cấu hình Resilience4j.',
  code: 'resilience4j:\n  circuitbreaker:\n    instances:\n      llm:\n        sliding-window-size: 50\n        minimum-number-of-calls: 20\n        failure-rate-threshold: ___\n        wait-duration-in-open-state: 30s\n        permitted-number-of-calls-in-half-open-state: 1',
  blanks: [['50']],
  explain: 'failure-rate-threshold: 50 nghĩa là khi ít nhất 20 request trong cửa sổ 50 và tỷ lệ lỗi >= 50% thì mở circuit. minimum-number-of-calls 20 tránh mở circuit chỉ vì 1/1 lỗi; sliding-window-size 50 là cửa sổ đếm; wait-duration 30s là thời gian chờ trước half-open; permitted-number-of-calls-in-half-open-state 1 để probe. Ngưỡng quá thấp (ví dụ 1) mở circuit quá sớm do nhiễu; quá cao (ví dụ 99) giữ gọi provider đang hỏng.'
},
{
  id: 'step-ai-024',
  lesson: 'lesson-ai-006',
  heading: '7. Fallback: thang hành động khi LLM không trả lời được',
  type: 'predict',
  prompt: 'Provider chính mở circuit, cache miss, model dự phòng cũng lỗi. Việc nào đúng?',
  options: [
    'Trả câu trả lời của model chính từ lần gọi trước dù không còn đúng ngữ cảnh',
    'Giữ chờ provider đến khi trả xong, dù đã hết deadline',
    'Trả thành công với nội dung rỗng để không báo lỗi',
    'Chuyển xuống tầng 4: trả giá trị thay thế có ý nghĩa (danh sách tài liệu/nhãn "cần người xem") và ghi degraded'
  ],
  answer: 3,
  explain: 'Đáp án đúng là phương án 4 (index 3). Nguyên tắc là không bao giờ bịa kết quả để vượt qua lỗi; tầng 4 là "không AI mà vẫn có giá trị": trả danh sách tài liệu liên quan, nhãn "cần người xem" hoặc thông báo đang chậm, kèm ghi degraded và log. Trả lại câu trả lời cũ có thể sai ngữ cảnh; giữ chờ vượt deadline làm treo request; trả rỗng thành công che lỗi và khiến downstream tin dữ liệu. Nếu cần, tầng 5 là nói thẳng và đẩy job vào hàng đợi xử lý lại.'
},
{
  id: 'step-ai-025',
  lesson: 'lesson-ai-006',
  heading: '8. Log chi phí và observability',
  type: 'tapline',
  prompt: 'Chạm vào 2 dòng vi phạm logging (không log prompt/PII; phải có requestId/cost). Đánh số dòng từ 1.',
  code: 'void call(Request req) {\n    log.info("prompt={}", req.prompt());\n    log.info("reply={}", reply);\n    metrics.counter("llm.cost").increment(costUsd);\n}',
  bad: [2, 3],
  explain: 'Dòng 2 và 3 log prompt và reply thô: có thể chứa PII, secret hoặc dữ liệu người dùng, và không có requestId nên không truy vết được. Dòng 4 chỉ tăng bộ đếm chi phí, đúng hướng nhưng thiếu trường requestId/model/tokens/latency để tối ưu. Cách sửa: log requestId, model, status, latency, input/output tokens, cost và feature; log prompt/reply ở mức debug có kiểm soát, tắt ở production, hoặc chỉ log sau khi che.'
},
{
  id: 'step-ai-026',
  lesson: 'lesson-ai-006',
  heading: '2. Token: đơn vị tính tiền và đơn vị giới hạn',
  type: 'predict',
  prompt: 'Một câu tiếng Việt 100 ký tự và câu tiếng Anh tương đương về ý (~100 ký tự). Vì sao token tiếng Việt thường nhiều hơn (khoảng 40–60 so với ~25)?',
  options: [
    'Tiếng Việt có từ dài hơn nên tokenizer gộp nhiều ký tự hơn',
    'Tokenizer BPE chia theo byte UTF-8 và nguyên âm có dấu thường tách thành nhiều mảnh, nên 2–3 ký tự/token thay vì ~4',
    'Model tiếng Việt không có vocab cho chữ có dấu nên từ chối xử lý',
    'Tiếng Việt dùng kí tự emoji nên mỗi chữ cái tính 2 token'
  ],
  answer: 1,
  explain: 'Đáp án đúng là phương án 2 (index 1). Token không phải chữ; BPE làm việc trên byte/subword, nên nguyên âm có dấu (ă, ê, ơ, ị) và tiếng Việt nói chung bị tách thành nhiều mảnh hơn, làm chi phí token tăng so với tiếng Anh cùng độ dài. Phương án 1 sai vì token phụ thuộc vocab và cách cắt, không phải độ dài từ; phương án 3 sai vì model vẫn xử lý; phương án 4 sai vì không có quy tắc emoji cho mọi chữ cái.'
},
{
  id: 'step-ai-027',
  lesson: 'lesson-ai-007',
  heading: '3. Mô hình hóa bằng Java thuần',
  type: 'predict',
  prompt: 'FakeModel trả 2 tool call rồi text cuối; maxSteps = 2. Agent chạy xong có trạng thái gì?',
  options: [
    'Trả text cuối, completed=true',
    'Ném exception vì hết bước trước khi có câu trả lời',
    'Tự động trả lời bằng tool result cuối mà không hỏi model',
    'Vòng lặp dừng, trả AgentResult với text rỗng và completed=false, dù text cuối vẫn nằm trong kịch bản'
  ],
  answer: 3,
  explain: 'Đáp án đúng là phương án 4 (index 3). maxSteps đếm số lần gọi model, gồm cả lần trả text cuối. Với maxSteps=2 và hai tool call trước, vòng lặp dùng hết 2 lượt, không gọi lần thứ ba nên text cuối không bao giờ được thấy; code trả incomplete với text rỗng. Nếu muốn luôn có một bước tổng hợp, phải để dành bước cuối hoặc đặt maxSteps = số tool call + 1 và nói rõ quy ước. Phương án 1 sai vì code không throw; phương án 2 sai vì không tự động trả lời; phương án 3 sai vì đã hết bước trước khi nhận text.'
},
{
  id: 'step-ai-028',
  lesson: 'lesson-ai-007',
  heading: '3. Mô hình hóa bằng Java thuần',
  type: 'blank',
  prompt: 'Điền điều kiện lặp: trần số lần gọi model.',
  code: '// chốt chống vòng lặp vô hạn: đếm số lần gọi MODEL, không phải số lần gọi tool\nfor (int step = 1; step <= ___; step++) {\n    Response r = model.next(List.copyOf(results));',
  blanks: [['maxSteps']],
  explain: 'maxSteps là trần số lần gọi model, gồm cả lần trả text cuối, nên phải khai báo và kiểm tra trước khi dùng (0 hoặc âm bị từ chối). Nếu trần chỉ đếm tool call thì một agent có thể gọi model thêm một lượt tổng hợp không giới hạn, hoặc ngược lại. Trong code minh họa, khi hết trần mà chưa có text, kết quả là AgentResult rỗng với completed=false; ứng dụng phải trả trạng thái dừng rõ ràng thay vì im lặng.'
},
{
  id: 'step-ai-029',
  lesson: 'lesson-ai-007',
  heading: '2. Một vòng gọi đi qua những bước nào?',
  type: 'order',
  prompt: 'Sắp xếp các bước của một vòng agent (một lần gọi model).',
  lines: [
    'Gửi câu hỏi, lịch sử và mô tả tool cho model',
    'Nhận response: text cuối hay tool_use có tên và input',
    'Nếu text cuối thì trả lời người dùng và dừng',
    'Tra tool trong registry allowlist, xác thực principal, kiểm tra quyền',
    'Validate schema và điều kiện nghiệp vụ trước khi chạy',
    'Thi hành tool, gắn kết quả đúng id của tool call và gửi lại model',
    'Lặp đến khi có text cuối hoặc chạm maxSteps/deadline'
  ],
  explain: 'Thứ tự đúng: gửi, nhận response, phân nhánh text/tool, authorize (registry + principal + quyền), validate, thực thi và gắn kết quả, lặp. Nếu làm auth/schema sau khi đã chạy tool thì bảo mật vô nghĩa; nếu không gắn kết quả đúng id của tool call thì model nhận sai ngữ cảnh và provider có thể trả lỗi (400) do tool_use thiếu tool_result. Gửi lại lịch sử chỉ sau khi có kết quả mới.'
},
{
  id: 'step-ai-030',
  lesson: 'lesson-ai-007',
  heading: '5. Lỗi thường gặp và cách xử lý',
  type: 'tapline',
  prompt: 'Chạm vào dòng khiến hệ thống tin lời nói của model thay vì kết quả hệ thống thật. Đánh số dòng từ 1.',
  code: 'String reply = model.next(history);\nif (reply.contains("đã thanh toán")) {\n    order.markPaid(orderId);\n}\nreturn reply;',
  bad: [3],
  explain: 'Dòng 3 gọi markPaid dựa trên điều kiện dòng 2 kiểm tra chuỗi trong câu trả lời tự do của model: model có thể bịa, bị prompt injection hoặc chỉ diễn giải kết quả cũ. Chỉ nên xác nhận sau khi tool ghi dữ liệu thành công và trả mã giao dịch, tốt nhất trong cùng transaction; nếu tool lỗi/timeout thì không được coi là đã thanh toán. Dòng 1 nhận response là đúng, dòng 4 trả lời cũng đúng.'
},
{
  id: 'step-ai-031',
  lesson: 'lesson-ai-008',
  heading: '2. Luồng dispatch an toàn',
  type: 'predict',
  prompt: 'Hai pod nhận cùng một idempotency key và cùng payload gần như đồng thời; database có unique constraint và transaction đúng. Hành vi an toàn là gì?',
  options: [
    'Cả hai ghi được, rồi commit thứ hai thất bại và trả lỗi 500',
    'Pod nào insert trước thắng; pod sau nhận conflict và có thể trả kết quả đã lưu của pod đó nếu đọc được',
    'Cả hai đều thực thi vì key chỉ trong RAM',
    'Hệ thống tự tạo key mới cho pod thứ hai để tránh xung đột'
  ],
  answer: 1,
  explain: 'Đáp án đúng là phương án 2 (index 1). Unique constraint trên (principal, tool, key) chỉ cho một record thắng; pod thứ hai nhận conflict (ví dụ 409) và nên đọc kết quả đã lưu để trả cùng kết quả, hoặc trả conflict nếu chưa đọc được. Cả hai thực thi là điều cần tránh; tự tạo key mới phá idempotency. Cách làm: ghi trạng thái trong transaction, dùng unique constraint, và xử lý race bằng cách đọc lại record sau conflict (nếu chưa có kết quả thì trả 409/retry an toàn).'
},
{
  id: 'step-ai-032',
  lesson: 'lesson-ai-008',
  heading: '3. Idempotency là gì, không phải gì?',
  type: 'blank',
  prompt: 'Điền tên trường lưu dấu vân tay payload để so với key cũ.',
  code: 'Map<String, Stored> results = new ConcurrentHashMap<>();\nStored s = results.get(key);\nif (s != null) {\n    if (!Objects.equals(s.payloadHash, ___)) throw new ConflictException();\n    return s.result;\n}',
  blanks: [['payloadHash']],
  explain: 'payloadHash là dấu vân tay (hash) của input đã chuẩn hoá, lưu kèm key. Cùng key cùng hash thì trả kết quả đã lưu (idempotent); cùng key nhưng hash khác thì reject conflict, vì âm thầm trả kết quả cũ sẽ khiến client tưởng giao dịch mới đã chạy. Hash phải tính trên payload đã chuẩn hoá (không chỉ chuỗi thô) để các lần retry giống nhau có cùng hash. Lưu cả trạng thái đang xử lý/thành công/thất bại và TTL theo nghiệp vụ.'
},
{
  id: 'step-ai-033',
  lesson: 'lesson-ai-008',
  heading: '2. Luồng dispatch an toàn',
  type: 'order',
  prompt: 'Sắp xếp các bước dispatch của một tool call ở server.',
  lines: [
    'Tra tool trong registry allowlist; thiếu tool thì từ chối',
    'Lấy principal từ session/token server đã kiểm, không từ prompt/input',
    'Kiểm tra role và quyền trên đúng tài nguyên',
    'Validate schema, giới hạn độ dài và điều kiện nghiệp vụ',
    'Với tool ghi, đọc idempotency key và so payload hash',
    'Chưa có key: thực thi và lưu result cùng key trong transaction có unique constraint',
    'Key có: cùng payload thì trả result đã lưu, khác payload thì reject conflict'
  ],
  explain: 'Thứ tự đúng: allowlist, danh tính từ server, quyền, schema/invariant, idempotency, rồi thực thi/lưu. Nếu authorize sau khi chạy handler thì quyền không được bảo đảm; nếu validate sau khi ghi DB thì dữ liệu rác đã commit; nếu xử lý idempotency sau khi side effect thì có thể trừ hai lần. Unique constraint và transaction phải bảo đảm không hai instance cùng tạo hai giao dịch.'
},
{
  id: 'step-ai-034',
  lesson: 'lesson-ai-008',
  heading: '5. Pitfall production',
  type: 'tapline',
  prompt: 'Chạm vào dòng đánh dấu key thành công trước khi thao tác nghiệp vụ, để crash giữa hai bước.',
  code: 'Map<String, String> results = new ConcurrentHashMap<>();\nString refund(String key, String id) {\n    results.put(key, "DONE");\n    return paymentService.refund(id);\n}',
  bad: [3],
  explain: 'Dòng 3 ghi "DONE" trước khi gọi paymentService.refund: nếu crash hoặc timeout giữa hai dòng, key đã là DONE nhưng giao dịch chưa xảy ra; retry sau đó thấy DONE và trả kết quả giả, mất tiền/đơn hàng. Thứ tự và trạng thái đúng: ghi nhận "đang xử lý" (PENDING) kèm key, thực thi, rồi ghi DONE/FAILED một cách nguyên tử (transaction/unique constraint/outbox), hoặc tra trạng thái với bên thanh toán khi mơ hồ. Dòng 1 và 4 chỉ khai báo/đọc map.'
},
{
  id: 'step-ai-035',
  lesson: 'lesson-ai-008',
  heading: '1. Vì sao mô tả tool trong prompt không phải biện pháp bảo vệ?',
  type: 'predict',
  prompt: 'Model mô tả trong prompt rằng input phải là mã PAY-###. Vì sao điều đó không phải biện pháp bảo vệ?',
  options: [
    'Vì model luôn tuân thủ system prompt nên không cần server kiểm tra',
    'Vì prompt chỉ để đẹp output, schema không cần',
    'Vì prompt không phải validator và model không phải ranh giới bảo mật; input vẫn có thể sai hoặc bị thao túng, nên server phải validate và authorize',
    'Vì tool chỉ chạy ở client nên prompt không ảnh hưởng'
  ],
  answer: 2,
  explain: 'Đáp án đúng là phương án 3 (index 2). Prompt có thể giúp model tạo đúng định dạng hơn, nhưng không phải validator và model không phải ranh giới bảo mật: input vẫn có thể sai, bị prompt injection, hoặc đến từ client khác. Server phải coi mọi trường do model gửi là input bên ngoài, validate schema/invariant, kiểm tra authorization và idempotency. Phương án 1 sai vì model có thể bị lừa; phương án 2 sai vì schema vẫn cần; phương án 4 sai vì tool chạy ở server, không phải client.'
},
{
  id: 'step-ai-036',
  lesson: 'lesson-ai-009',
  heading: '1. Vì sao cần cắt tài liệu thành chunk?',
  type: 'predict',
  prompt: 'Overlap trong chunking có tác dụng chính là gì?',
  options: [
    'Tạo thêm dữ liệu mới cho model',
    'Thay embedding model mà không re-index',
    'Giữ ngữ cảnh khi một ý nằm vắt qua ranh giới chunk',
    'Làm cosine similarity luôn bằng 1'
  ],
  answer: 2,
  explain: 'Overlap lặp lại phần cuối chunk trước ở đầu chunk sau, giúp giữ nghĩa khi ý nằm gần ranh giới. Nó không tạo dữ liệu mới, không đổi model và không làm vector giống nhau tự động.'
},
{
  id: 'step-ai-037',
  lesson: 'lesson-ai-009',
  heading: '2. Tìm đoạn liên quan bằng vector',
  type: 'blank',
  prompt: 'Điền khái niệm: embedding biến văn bản thành dãy số gọi là ___.',
  code: 'double cosine(double[] a, double[] b) {\n    // đo góc giữa hai ___\n}',
  blanks: [['vector']],
  explain: 'Embedding là phép biến văn bản thành vector, một dãy số. Cosine similarity đo góc giữa hai vector đó.'
},
{
  id: 'step-ai-038',
  lesson: 'lesson-ai-009',
  heading: '3. Ghép context và citation',
  type: 'tapline',
  prompt: 'Chạm vào dòng sai: server tạo link citation trực tiếp từ chuỗi model trả về.',
  code: 'List<String> sent = List.of("policy-12", "policy-18");\nString answer = llm.answer(context);\nfor (String c : answer.citations()) {\n    ui.link(c); // dùng id model viết\n}',
  bad: [4],
  explain: 'Dòng 4 tạo link từ id model viết mà không kiểm tra id đó có nằm trong tập chunk đã gửi. Model có thể bịa id; server chỉ được render link từ allowlist source id của lần retrieval hiện tại.'
},
{
  id: 'step-ai-039',
  lesson: 'lesson-ai-010',
  heading: '1. Vì sao cần eval set?',
  type: 'order',
  prompt: 'Sắp xếp các bước đánh giá prompt theo thứ tự hợp lý.',
  lines: [
    'Tạo eval set có nhãn từ tình huống thật',
    'Chạy baseline và candidate trên cùng eval set',
    'Tính pass rate và so sánh theo từng case id',
    'Quyết định release nếu không có regression critical'
  ],
  explain: 'Phải có bộ nhãn trước, rồi chạy hai bản trên cùng input, sau đó so kết quả theo id để phát hiện regression, cuối cùng mới quyết định release.'
},
{
  id: 'step-ai-040',
  lesson: 'lesson-ai-010',
  heading: '2. Chạy eval và tính pass rate',
  type: 'predict',
  prompt: 'Điều kiện tối thiểu để phép đo pass rate công bằng khi so baseline và candidate là gì?',
  options: [
    'Chạy mỗi prompt trên bộ câu hỏi do prompt đó tự chọn',
    'Dùng cùng eval case, expected behavior và cấu hình được ghi nhận',
    'Chỉ chạy candidate vì baseline đã cũ',
    'Chọn output đẹp nhất trong nhiều lần chạy'
  ],
  answer: 1,
  explain: 'Hai bản phải gặp cùng input và expected criteria; đồng thời cần ghi model/config vì chúng cũng làm output thay đổi. Bộ input khác nhau hoặc chỉ giữ lần chạy đẹp nhất tạo thiên lệch.'
},
{
  id: 'step-ai-041',
  lesson: 'lesson-ai-011',
  heading: '2. Ngân sách token của một request',
  type: 'blank',
  prompt: 'Điền tên: phần gửi cho model trong request gọi là chat ___.',
  code: 'memory = [ system ] + [ tóm tắt ] + [ 6 lượt gần nhất ] + [ user mới ]\n// phần gửi cho model trong request gọi là chat ___',
  blanks: [['memory']],
  explain: 'Chat memory là tập message thực sự được nhồi vào request, khác với chat history đầy đủ và long-term memory lưu ở database.'
},
{
  id: 'step-ai-042',
  lesson: 'lesson-ai-011',
  heading: '3. Cắt thế nào cho đúng: cắt trọn lượt, không cắt giữa cặp',
  type: 'predict',
  prompt: 'Vì sao không nên cắt history bằng cách bỏ message cũ nhất cho đủ 10 message?',
  options: [
    'Vì message cũ luôn quan trọng hơn message mới',
    'Vì có thể cắt mất system prompt hoặc để lại tool call/tool result mồ côi, khiến provider trả lỗi hoặc model hiểu sai',
    'Vì provider không cho phép quá 10 message',
    'Vì token của message cũ tính đắt hơn'
  ],
  answer: 1,
  explain: 'Số message không tỉ lệ với token, và một lượt gồm nhiều message. Cắt mù theo số có thể bỏ system message hoặc bỏ tool call mà giữ tool result; nhiều provider từ chối tool result mồ côi. Đơn vị cắt đúng là lượt (turn), và phải tính theo token.'
},
{
  id: 'step-ai-043',
  lesson: 'lesson-ai-012',
  heading: '1. Thành phần và luồng gọi',
  type: 'order',
  prompt: 'Sắp xếp luồng gọi tool qua MCP theo thứ tự đúng.',
  lines: [
    'Client xin danh sách tool (tools/list)',
    'Server trả tên, mô tả và inputSchema',
    'Model đề xuất tool call',
    'Client gửi tools/call tới server',
    'Server validate, kiểm quyền, chạy handler',
    'Kết quả được trả lại để model diễn giải'
  ],
  explain: 'Discovery (liệt kê tool) xảy ra trước execution (gọi tool). Chỉ server chạy handler; model không tự chạm database.'
},
{
  id: 'step-ai-044',
  lesson: 'lesson-ai-012',
  heading: '2. Vì sao registry cần schema?',
  type: 'tapline',
  prompt: 'Chạm vào dòng sai: tin tenantId do model gửi vì schema yêu cầu trường đó.',
  code: 'String tenantId = (String) args.get("tenantId");\nOrder o = orderRepo.findById(tenantId, orderId);\nreturn o;',
  bad: [1],
  explain: 'Dòng 1 lấy tenantId từ input model là không tin cậy, dù schema yêu cầu trường đó. Backend phải lấy identity/tenant từ principal đã xác thực và kiểm quyền trong service sở hữu dữ liệu.'
},
{
  id: 'step-ai-045',
  lesson: 'lesson-ai-013',
  heading: '1. Fake client: test xác định không tốn tiền',
  type: 'blank',
  prompt: 'Điền tên class fake client giữ hàng đợi kịch bản response.',
  code: 'LlmClient c = new ___(List.of(new LlmResponse(429, ""), new LlmResponse(200, "OK")));',
  blanks: [['ScriptedLlmClient']],
  explain: 'ScriptedLlmClient giữ List<LlmResponse> và trả phần tử kế tiếp mỗi lần call, giúp test deterministic không tốn tiền.'
},
{
  id: 'step-ai-046',
  lesson: 'lesson-ai-013',
  heading: '2. Retry có kiểm soát: chỉ retry lỗi tạm thời',
  type: 'predict',
  prompt: 'Lỗi nào KHÔNG nên retry tự động?',
  options: [
    '429 Too Many Requests',
    '529 Overloaded',
    '503 Service Unavailable',
    '401 Unauthorized (sai API key)'
  ],
  answer: 3,
  explain: '401/403/400 là lỗi do request hoặc xác thực sai: thử lại y như cũ sẽ vẫn thất bại. 429, 529, 5xx là lỗi tạm thời/tải cao nên có thể retry với backoff và giới hạn số lần.'
},
{
  id: 'step-ai-047',
  lesson: 'lesson-ai-014',
  heading: '3. Precision@k và Recall@k',
  type: 'predict',
  prompt: 'relevant = {C1, C3}, ranked = [C1, C7, C3, C9], k=3. Precision@3 và Recall@3 là bao nhiêu?',
  options: [
    'precision@3 = 1/2, recall@3 = 1/2',
    'precision@3 = 2/3, recall@3 = 1.0',
    'precision@3 = 2/4, recall@3 = 2/3',
    'precision@3 = 1.0, recall@3 = 2/3'
  ],
  answer: 1,
  explain: 'Top-3 là [C1, C7, C3] có 2 phần tử đúng (C1, C3). Precision@3 = 2/3 (chia cho k). Recall@3 = 2/2 = 1.0 (tìm đủ cả 2 chunk đúng).'
},
{
  id: 'step-ai-048',
  lesson: 'lesson-ai-014',
  heading: '4. Hai chiến lược chunking: Fixed-size vs Delimiter-based',
  type: 'tapline',
  prompt: 'Chạm vào dòng sai: chunk lớn luôn tăng recall@1 lên 1.0.',
  code: 'FixedSizeChunker c = new FixedSizeChunker(500);\n// chunk lớn luôn tăng recall@1 lên 1.0\n// vector store vẫn lưu được chunk lớn',
  bad: [2],
  explain: 'Chunk lớn chứa nhiều nội dung khác nhau nên vector đại diện kém đặc thù, dễ match rộng và đưa nhiễu vào context; không đảm bảo recall@1 tăng. Vector store vẫn lưu được chunk lớn, và LLM đọc được đoạn dài nhưng chi phí token tăng.'
}
,
{
  id: 'step-ai-049',
  lesson: 'lesson-ai-015',
  heading: '2. Gọi LLM API từ Spring Boot: timeout, retry, giới hạn token',
  type: 'predict',
  prompt: 'Nếu không đặt read timeout khi gọi LLM, điều gì có thể xảy ra?',
  options: [
    'Cuộc gọi luôn trả về 200 nhanh hơn',
    'Một cuộc gọi treo có thể chiếm luồng Tomcat và làm service không trả lời được API khác',
    'Chi phí token giảm xuống 0',
    'Retry tự động thành công'
  ],
  answer: 1,
  explain: 'LLM gọi mạng chậm; không timeout thì luồng bị chiếm. Các đáp án khác sai: không có timeout không làm nhanh hơn, không giảm chi phí, và không retry tự động.'
},
{
  id: 'step-ai-050',
  lesson: 'lesson-ai-015',
  heading: '3. Cau hinh bang {{@ConfigurationProperties}}',
  type: 'blank',
  prompt: 'Điền tên annotation cấu hình tập trung cho thuộc tính rag.llm.',
  code: '___(prefix = "rag.llm")\npublic class RagLlmProperties { }',
  blanks: [['ConfigurationProperties']],
  explain: 'Spring Boot dùng @ConfigurationProperties để bind application.yml vào POJO cấu hình.'
},
{
  id: 'step-ai-051',
  lesson: 'lesson-ai-016',
  heading: '1. Chunking: kích thước, overlap, giữ tiêu đề',
  type: 'order',
  prompt: 'Sắp xếp các bước chunking hợp lý.',
  lines: [
    'Chọn kích thước chunk (200-500 token)',
    'Thêm overlap 10-20% giữa chunk kế tiếp',
    'Giữ tiêu đề/headingChain trong metadata',
    'Lưu chunk kèm docId và trang'
  ],
  explain: 'Chunk phải có kích thước hợp lý, overlap để không mất ý ở ranh giới, metadata tiêu đề để truy xuất nguồn, rồi lưu.'
},
{
  id: 'step-ai-052',
  lesson: 'lesson-ai-016',
  heading: '3. Schema bảng pgvector và index HNSW',
  type: 'tapline',
  prompt: 'Chạm vào dòng sai: HNSW lưu văn bản gốc của chunk.',
  code: 'CREATE INDEX ON rag_chunk USING hnsw (embedding vector_cosine_ops);\n// HNSW lưu văn bản gốc của chunk\n// HNSW tìm hàng xóm gần đúng',
  bad: [2],
  explain: 'HNSW là cấu trúc đồ thị tìm hàng xóm gần đúng, không lưu văn bản gốc. Dòng 2 sai, dòng 3 đúng.'
},
{
  id: 'step-ai-053',
  lesson: 'lesson-ai-017',
  heading: '1. Cosine similarity — "gần nghĩa" được đo thế nào?',
  type: 'predict',
  prompt: 'Cosine similarity = 1 nghĩa là gì?',
  options: [
    'Hai vector vuông góc',
    'Hai vector ngược hướng',
    'Không liên quan',
    'Hai vector cùng hướng (gần nghĩa nhất)'
  ],
  answer: 3,
  explain: 'Cosine = 1 là cùng hướng, gần nghĩa nhất; 0 là không liên quan; -1 là ngược hướng.'
},
{
  id: 'step-ai-054',
  lesson: 'lesson-ai-017',
  heading: '4. Ghép prompt có trích nguồn',
  type: 'blank',
  prompt: 'Điền tên khái niệm: top-k chunk được ghi vào prompt kèm nhãn số.',
  code: 'Ghép top-k chunk kèm nhãn [1]...[k] vào ___.',
  blanks: [['prompt']],
  explain: 'Top-k chunk được ghép vào prompt kèm nhãn [1]...[k] để LLM trích nguồn.'
},
{
  id: 'step-ai-055',
  lesson: 'lesson-ai-018',
  heading: '2. Recall@k và precision@k',
  type: 'predict',
  prompt: 'Precision@k được tính bằng gì?',
  options: [
    'Số chunk đúng trong top-k chia cho tổng số chunk đúng trong corpus',
    'k chia cho số chunk đúng',
    'Số chunk đúng trong top-k chia cho k',
    '1 trừ recall@k'
  ],
  answer: 2,
  explain: 'Precision@k = số chunk đúng trong top-k / k. Recall@k = số chunk đúng trong top-k / tổng số chunk đúng.'
},
{
  id: 'step-ai-056',
  lesson: 'lesson-ai-018',
  heading: '4. Log chi phí và giám sát',
  type: 'order',
  prompt: 'Sắp xếp các bước giám sát chi phí RAG.',
  lines: [
    'Log requestId, model, token, latency',
    'Tính chi phí theo token',
    'So sánh với ngân sách',
    'Cảnh báo khi vượt ngưỡng'
  ],
  explain: 'Giám sát chi phí bắt đầu từ log, tính chi phí, so sánh ngân sách và cảnh báo vượt ngưỡng.'
},
{
  id: 'step-ai-057',
  lesson: 'lesson-ai-019',
  heading: '4. RRF gộp BM25 + vector',
  type: 'blank',
  prompt: 'Điền tên kỹ thuật gộp kết quả BM25 và vector search.',
  code: 'Gộp hai danh sách xếp hạng bằng ___.',
  blanks: [['RRF', 'Reciprocal Rank Fusion']],
  explain: 'RRF (Reciprocal Rank Fusion) gộp nhiều danh sách xếp hạng thành một.'
},
{
  id: 'step-ai-058',
  lesson: 'lesson-ai-019',
  heading: '1. Vì sao vector search bở sót mã?',
  type: 'tapline',
  prompt: 'Chạm vào dòng sai: vector search luôn tìm được mã số chính xác.',
  code: 'Vector search tìm theo nghĩa.\n// Vector search luôn tìm được mã số chính xác\n// BM25 phù hợp cho mã và từ khóa chính xác',
  bad: [2],
  explain: 'Vector search theo nghĩa nên có thể bỏ sót mã số chính xác; BM25 phù hợp cho từ khóa/mã chính xác.'
},
{
  id: 'step-ai-059',
  lesson: 'lesson-ai-020',
  heading: '2. Công thức MMR',
  type: 'predict',
  prompt: 'MMR dùng để làm gì?',
  options: [
    'Cân bằng relevance và diversity trong top-k',
    'Tăng chi phí embedding',
    'Xóa duplicate chunk',
    'Giảm kích thước chunk'
  ],
  answer: 0,
  explain: 'MMR (Maximal Marginal Relevance) cân bằng mức liên quan và đa dạng, tránh top-k toàn đoạn giống nhau.'
},
{
  id: 'step-ai-060',
  lesson: 'lesson-ai-020',
  heading: '4. Khi nào dùng MMR',
  type: 'order',
  prompt: 'Sắp xếp ý nghĩa triển khai MMR.',
  lines: [
    'Tính relevance của mỗi candidate',
    'Trừ penalty cho candidate quá giống đã chọn',
    'Chọn candidate có điểm MMR cao nhất',
    'Lặp đến đủ k'
  ],
  explain: 'MMR chọn từng candidate dựa trên relevance trừ penalty đa dạng, lặp đến đủ k.'
}
);