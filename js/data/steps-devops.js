/* Màn chơi thật track devops. Format: AGENTS.md mục 19. */
(window.LESSON_STEPS = window.LESSON_STEPS || []).push(
{
  id: 'step-devops-001',
  lesson: 'lesson-devops-001',
  heading: 'Bộ nhớ container đi đâu ngoài heap?',
  type: 'order',
  prompt: 'Sắp xếp cách cộng bộ nhớ ngoài heap của một pod rồi so với memory limit của cgroup.',
  lines: [
    'Heap: -Xmx hoặc heap = M × MaxRAMPercentage / 100',
    'Metaspace: metadata class của app Spring Boot, thường 80–200 MiB',
    'Code cache: mã máy do JIT sinh ra, trần ReservedCodeCacheSize 240 MiB, thực tế 30–80 MiB',
    'Thread stacks: số thread × 1 MiB được dành địa chỉ trên Linux x64',
    'Direct buffers của Netty/NIO và native memory của JVM/GC (cấu trúc nội bộ của G1)',
    'Cộng hết rồi so với M: vượt là kernel OOM-kill, Java không kịp ném OutOfMemoryError'
  ],
  explain: 'Heap thường là phần lớn và dễ đo nhất, nhưng nó không phải toàn bộ bộ nhớ. Metaspace và code cache là hai khoản gần như cố định với app Spring Boot; thread stacks cộng theo số thread đang sống, mỗi thread được dành 1 MiB địa chỉ (RAM thật thường ít hơn). Direct buffers của Netty/NIO và native memory của GC nằm ngoài heap và cũng tính trong cgroup (nhóm giới hạn tài nguyên của kernel). Vì vậy chỉ cộng heap là sai: heap 75% của 1Gi vẫn chỉ là 768Mi, còn 256Mi còn lại phải gánh cả bốn khoản kia; nếu tổng vượt M thì kernel OOM-kill trước khi Java có cơ hội ném lỗi.'
},
{
  id: 'step-devops-002',
  lesson: 'lesson-devops-001',
  heading: 'Bẫy production hay gặp',
  type: 'predict',
  prompt: 'Container chỉ có 2 CPU quota nhưng không đặt CPU limit, node có 64 core. Runtime.availableProcessors() và ForkJoinPool.commonPool().getParallelism() là bao nhiêu?',
  options: [
    '64 và 63',
    '2 và 1',
    '2 và 63',
    '64 và 2'
  ],
  answer: 0,
  explain: 'Vì không có CPU limit (chỉ có requests), từ JDK 17.0.5/19 JVM không còn dùng cpu shares để đếm core, nên nó thấy đủ 64 core của node. commonPool mặc định là số core trừ 1, tức 63. Phương án 2 và 1 là trường hợp có CPU limit 2 core (khi đó commonPool 1). Phương án 2 và 63 sai vì commonPool luôn theo số core JVM thấy, không theo quota. Phương án 64 và 2 sai vì commonPool không bị khoá bởi CPU limit trong trường hợp này; các thread GC (ParallelGCThreads) cũng tính theo 64 core: 8 + (64 - 8) × 5/8 = 43. Đây là lý do phải đặt CPU limit hoặc chấp nhận nhiều thread GC/pool hơn đáng kể.'
},
{
  id: 'step-devops-003',
  lesson: 'lesson-devops-001',
  heading: 'Container "cho mượn" tài nguyên, JVM phải tự nhìn cho thấy',
  type: 'blank',
  prompt: 'Điền tên cờ của JVM để đặt heap tối đa theo phần trăm bộ nhớ container.',
  code: 'java -XX:InitialRAMPercentage=75.0 -XX:___=75.0 -XX:+UseG1GC -jar app.jar',
  blanks: [['MaxRAMPercentage']],
  explain: 'Điền MaxRAMPercentage: cờ đặt heap tối đa theo % của bộ nhớ container mà JVM tự đọc (mặc định 25.0). InitialRAMPercentage đặt heap khởi tạo; nếu cả hai cùng 75.0 thì heap không phình lên lúc khởi động, tránh tốn đỉnh và giảm đỉnh GC. Đừng điền -Xmx4g: Xmx cứng không biết limit của pod, sang môi trường khác là OOM-kill (kernel kill do vượt giới hạn bộ nhớ) hoặc lãng phí RAM; phải dùng % của cgroup rồi đặt resource limit thật trong manifest.'
},
{
  id: 'step-devops-004',
  lesson: 'lesson-devops-002',
  heading: 'Graceful shutdown: thứ tự quan trọng hơn tốc độ',
  type: 'order',
  prompt: 'Sắp xếp đúng trình tự khi một Pod bị xoá, từ lúc Kubernetes quyết định đến lúc process thoát.',
  lines: [
    't=0: Pod chuyển Terminating, đồng hồ terminationGracePeriodSeconds bắt đầu chạy',
    'Gỡ Pod khỏi EndpointSlice song song với chạy preStop sleep vài giây để load balancer kịp cập nhật',
    'Hết preStop: kubelet gửi SIGTERM cho JVM',
    'Web server ngừng nhận kết nối mới và chờ request đang chạy tối đa timeout-per-shutdown-phase',
    'Đóng bean theo phase và dọn tài nguyên; hết grace period thì SIGKILL exit 137'
  ],
  explain: 'Bước 1 và 2 chạy song song: đồng hồ grace tính từ t=0, nên preStop ăn vào ngân sách, không phải cộng thêm sau SIGTERM. SIGTERM đến sau preStop vì kubelet chạy hook trước khi gửi tín hiệu; JVM đăng ký shutdown hook của Spring Boot để đóng context. Request đang chạy không bị huỷ, chỉ được chờ đến hạn; nếu hết grace mà chưa xong thì SIGKILL (exit 137 = 128 + 9), request đó bị cắt và message chưa commit có thể được xử lý lại. Sắp xếp sai kiểu gửi SIGTERM ngay không có preStop thì request đến muộn có thể 502 vì load balancer chưa kịp gỡ Pod.'
},
{
  id: 'step-devops-005',
  lesson: 'lesson-devops-002',
  heading: 'Bẫy production hay gặp',
  type: 'tapline',
  prompt: 'preStop chạy lệnh true nên không có độ trễ. Chạm vào dòng làm hỏng vai trò của preStop.',
  code: 'spec:\n  template:\n    spec:\n      terminationGracePeriodSeconds: 30\n      containers:\n        - name: app\n          lifecycle:\n            preStop:\n              exec:\n                command: ["sh", "-c", "true"]',
  bad: [10],
  explain: 'Dòng 10 là lỗi: preStop chạy lệnh true tức là không chờ gì, nên không có thời gian để load balancer và EndpointSlice (bản ghi danh sách Pod nhận traffic) gỡ Pod trước khi SIGTERM. Việc gỡ Pod và gửi SIGTERM chạy song song, lan truyền tới kube-proxy/Ingress chậm vài giây, nên request đến muộn vẫn có thể tới Pod sắp chết và nhận 502. Sửa: preStop.sleep 5 (có sẵn từ Kubernetes 1.30) hoặc sh -c "sleep 5"; và phải giữ terminationGracePeriodSeconds lớn hơn preStop + các phase shutdown + dọn dẹp. Dòng 1–9 là khung cấu hình và giá trị grace, không phải nguyên nhân.'
},
{
  id: 'step-devops-006',
  lesson: 'lesson-devops-002',
  heading: 'Graceful shutdown: thứ tự quan trọng hơn tốc độ',
  type: 'blank',
  prompt: 'Điền giá trị server.shutdown để Spring dừng nhận việc mới và chờ request đang chạy.',
  code: 'server:\n  shutdown: ___\n  lifecycle:\n    timeout-per-shutdown-phase: 20s',
  blanks: [['graceful']],
  explain: 'Điền graceful: Spring Boot dừng nhận việc mới, chờ request đang chạy theo timeout-per-shutdown-phase rồi mới đóng context. Từ Spring Boot 3.4 giá trị này là mặc định, nhưng bản cũ hơn và mọi app chạy Boot cũ phải khai báo rõ; thiếu nó context đóng ngay khi nhận SIGTERM và request đang chạy bị cắt. Đừng điền immediate: immediate ngừng nhận và đóng ngay, mất khả năng drain.'
},
{
  id: 'step-devops-007',
  lesson: 'lesson-devops-003',
  heading: 'Bẫy production hay gặp',
  type: 'predict',
  prompt: 'Bản canary đã ghi dữ liệu với schema mới (cột mới) trong khi bản stable vẫn đọc schema cũ. Điều gì đúng?',
  options: [
    'Hạ canary về 0 rồi deploy lại schema cũ là xong, dữ liệu cũ vẫn còn',
    'Không rollback an toàn: bản canary đã ghi dữ liệu mới, phải dùng expand-contract để schema tương thích cả hai trước khi migrate',
    'Rollback không cần lo schema vì database tự chuyển kiểu khi đọc',
    'Chỉ cần hạ % traffic, schema tự hợp nhất khi có request mới'
  ],
  answer: 1,
  explain: 'Câu 2 đúng: canary đã ghi dữ liệu kiểu mới, hạ % traffic không hủy dữ liệu đó, và bản stable cũ có thể không đọc được cột mới (hoặc read model hỏng) nên không quay về stable an toàn. Expand-contract: mở rộng schema trước (cột mới không bắt buộc, cả hai bản đọc/ghi được), migrate dữ liệu, sau đó thu hẹp. Câu 1 sai vì rollback schema không phải thao tác tự động và dữ liệu đã ghi vẫn còn ở bản mới; câu 3 sai vì database không tự viết lại lịch sử và kiểu có thể không tương thích ngược; câu 4 sai vì giảm traffic không giải quyết được dữ liệu đã ghi.'
},
{
  id: 'step-devops-008',
  lesson: 'lesson-devops-003',
  heading: 'Chia traffic: hash ổn định thay vì "ngẫu nhiên mỗi request"',
  type: 'blank',
  prompt: 'Điền tham số trong công thức bucket < ___ để chọn phiên bản canary.',
  code: 'bucket = floorMod(userId.hashCode(), 100)\ncanary = bucket < ___',
  blanks: [['canaryPercent']],
  explain: 'Điền canaryPercent: số nguyên 0..100, bucket nằm trong 0..99 nên bucket < canaryPercent cho tỉ lệ xấp xỉ canaryPercent/100 trên tập user đủ lớn, và cùng một userId luôn ra cùng bucket nên luôn cùng version. Khi nâng 5% lên 20%, user đang ở canary (bucket < 5) vẫn < 20 nên không nhảy version; dùng random < percent hoặc đổi công thức hash giữa hai lần deploy thì user có thể nhảy. Đừng điền 0 (không còn canary) hay 100 (mọi user canary, không còn so sánh).'
},
{
  id: 'step-devops-009',
  lesson: 'lesson-devops-003',
  heading: 'Tự rollback: ngưỡng + mẫu tối thiểu + cửa sổ trượt',
  type: 'order',
  prompt: 'Sắp xếp các bước của quyết định auto-rollback canary, từ thu thập dữ liệu đến hành động và sau rollback.',
  lines: [
    'Gom metric theo version trên cửa sổ trượt 5 phút: version, thành công hay lỗi, p99',
    'So canary với baseline của stable trong cùng cửa sổ, không so với ngưỡng tuyệt đối suông',
    'Xác định có đủ mẫu để kết luận hay chưa (minSamples theo blast radius) và ngưỡng lỗi',
    'Đủ bằng chứng và vượt ngưỡng thì rollback: canaryPercent = 0, 100% traffic về stable',
    'Không đủ mẫu thì CONTINUE: không promote và không rollback; sau rollback giữ logs/traces để postmortem'
  ],
  explain: 'Thứ tự đúng: thu thập dữ liệu theo cửa sổ trượt trước, rồi so với baseline, rồi kiểm tra độ đủ mẫu, rồi mới hành động bằng cách hạ % về 0, và cuối cùng giữ bằng chứng để điều tra. Dùng cumulative từ đầu đời thì bug ở 10 phút cuối bị pha loãng bởi request đúng của buổi sáng; minSamples là chặn false positive (3 lỗi trên 3 request chưa đủ); rollback chỉ giảm % chứ không xóa version hay deploy lại; postmortem phải đọc dữ liệu của chính đoạn canary ngắn, nên không được xoá metric/log ngay. Không đủ mẫu thì kết luận duy nhất đúng là CONTINUE, không promote và không rollback.'
},
{
  id: 'step-devops-010',
  lesson: 'lesson-devops-004',
  heading: 'Exponential backoff có trần',
  type: 'order',
  prompt: 'Sắp xếp các bước tính và dùng thời gian chờ của một lần retry.',
  lines: [
    'Đếm retry đang chạy, bắt đầu từ 1',
    'Tính candidate = BASE_MS << min(retry - 1, 20) để không tràn khi dịch bit',
    'backoff = min(CAP_MS, candidate) để có trần (ví dụ 100ms base, 1000ms cap)',
    'sleep = ThreadLocalRandom.nextLong(backoff + 1) để có full jitter trong 0..backoff',
    'Chờ sleep rồi thử lại; hết lượt thì báo lỗi gốc kèm cause'
  ],
  explain: 'Thứ tự phải là đếm → tính → chặn trần → jitter → chờ/thử. Nếu jitter trước khi có backoff thì không có khoảng để random; nếu không chặn trần thì retry thứ 6 với base 100ms sẽ chờ 32s (100 × 2^5) thay vì 1s, và retry thứ 20 sẽ chờ khoảng 14h. Dùng min(retry - 1, 20) trước khi shift để tránh tràn long; min(CAP_MS, candidate) là trần tuyệt đối. Full jitter random cả 0, nên có thể retry ngay (mục đích là phân tán, không phải luôn chờ hết backoff). Hết lượt thì ném lỗi gốc, không nuốt.'
},
{
  id: 'step-devops-011',
  lesson: 'lesson-devops-004',
  heading: 'Bẫy production hay gặp',
  type: 'predict',
  prompt: 'HTTP client retry 3, service retry 3, message consumer retry 3 cho một lỗi gốc. Tổng số request tới provider là bao nhiêu (giả sử mỗi lớp retry đủ lượt)?',
  options: [
    '3',
    '9',
    '27',
    '81'
  ],
  answer: 2,
  explain: 'Ba lớp độc lập, mỗi lớp 3 lần: 3 × 3 × 3 = 27 request cho một lần thử gốc, và nếu provider đang sập thì 27 lần thử cũng thất bại, cộng dồn theo từng lỗi. Retry không chỉ tốn thời gian mà còn nhân tải lên provider đang yếu — đúng cái khiến provider không hồi phục. Chỉ retry ở một tầng (thường là tầng gần provider nhất hoặc một gateway), có tổng deadline và circuit breaker (mạch cắt, fail nhanh rồi thử lại dè dặt); backoff/jitter không làm giảm số lần retry, nó chỉ làm các lần retry rải đều thời gian.'
},
{
  id: 'step-devops-012',
  lesson: 'lesson-devops-004',
  heading: 'Bảng dịch mã lỗi theo provider',
  type: 'tapline',
  prompt: 'Adapter xếp lỗi sai. Chạm vào 2 dòng sai trong hàm phân loại RETRY/FINAL.',
  code: 'String classify(String code) {\n    switch (code) {\n        case "PERMISSION_DENIED": return "RETRY";\n        case "RATE_LIMIT": return "RETRY";\n        case "FILE_NOT_FOUND": return "FINAL";\n        default: return "RETRY";\n    }\n}',
  bad: [3, 6],
  explain: 'Dòng 3 và dòng 6 sai. Dòng 3 xếp PERMISSION_DENIED thành RETRY, nhưng thiếu quyền là lỗi vĩnh viễn: retry chỉ tốn thời gian/quota và có thể khiến provider khoá tài khoản tích hợp. Dòng 6 dùng default RETRY, vi phạm quy tắc "mã lạ mặc định FINAL": một mã chưa map có thể là lỗi vĩnh viễn, retry mù làm nhân tải. Cách sửa: cả hai về FINAL (hoặc ném lỗi chưa biết để adapter map rõ). Dòng 4 (RATE_LIMIT RETRY) và dòng 5 (FILE_NOT_FOUND FINAL) đúng, dòng 2 và 7–8 là khung switch hợp lệ.'
},
{
  id: 'step-devops-013',
  lesson: 'lesson-devops-005',
  heading: 'Vòng lặp ingestion theo chu kỳ',
  type: 'order',
  prompt: 'Sắp xếp các bước của một chu kỳ ingestion, từ kiểm tra credential đến đánh dấu phần còn lại.',
  lines: [
    'Kiểm tra credential: còn ít hơn ngưỡng an toàn thì lấy token mới',
    'Xử lý theo quota: lấy file theo thứ tự, mỗi file tiêu 1 token; hết token thì dừng chu kỳ này',
    'Tôn trọng Retry-After: nếu provider trả 429 kèm header thì chờ ít nhất khoảng đó',
    'Checkpoint: lưu tiến độ sau mỗi chu kỳ để job chết giữa chừng chạy tiếp từ chỗ dừng',
    'Giới hạn số chu kỳ: hết số chu kỳ mà còn file thì đánh dấu SKIPPED cho phiên sau'
  ],
  explain: 'Thứ tự đúng là chuẩn bị credential → chạy theo quota (không vòng tryConsume vô ích) → tôn trọng Retry-After → checkpoint cuối chu kỳ → giới hạn số chu kỳ. Nếu checkpoint trước khi xử lý xong một file, progress bị ghi sớm và dữ liệu có thể mất; nếu không giới hạn số chu kỳ, job sẽ chạy mãi khi còn file nhưng tài nguyên provider không cho, chiếm tài nguyên vô ích. Hết token thì dừng chu kỳ và chờ chu kỳ sau, không retry ngay. SKIPPED là để phiên sau biết còn việc, không phải lỗi.'
},
{
  id: 'step-devops-014',
  lesson: 'lesson-devops-005',
  heading: 'Xoay vòng credential chủ động',
  type: 'tapline',
  prompt: 'Pre-emptive rotation không bao giờ chạy. Chạm vào dòng sai trong hàm kiểm tra.',
  code: 'boolean needsRefresh() {\n    return token.expiresAtMillis() < 120_000;\n}',
  bad: [2],
  explain: 'Dòng 2 là lỗi: expiresAtMillis là mốc thời gian tuyệt đối (millis tính từ epoch, khoảng 1.7 × 10^12), so với hằng số 120000 (2 phút tính từ epoch) nên biểu thức gần như luôn false, rotation chủ động không bao giờ chạy và chỉ 401 mới phát hiện token hết hạn. Đúng là tính phần còn lại: remaining = expiresAtMillis - System.currentTimeMillis(), rồi return remaining < 120_000 (2 phút an toàn). Dòng 1 chỉ là chữ ký hàm. Ngay cả khi sửa, vẫn cần fallback: gặp 401 thì refresh một lần và thử lại một lần, vì token có thể bị thu hồi trước hạn.'
},
{
  id: 'step-devops-015',
  lesson: 'lesson-devops-005',
  heading: 'Bẫy production hay gặp',
  type: 'predict',
  prompt: 'Job có 4 instance, mỗi instance một token bucket capacity 10 và tốc độ 10 req/phút; quota tài khoản tại provider là 40 req/phút. Điều gì đúng?',
  options: [
    'An toàn: tổng 40 bằng quota nên không bao giờ nhận 429',
    'An toàn vì burst không bao giờ vượt capacity của mỗi bucket',
    'Rủi ro chỉ khi nhận Retry-After, không liên quan số instance',
    'Rủi ro: 4 bucket riêng cho quota tài khoản có thể vượt (burst cộng lại, cửa sổ lệch pha, retry bị đếm); phải chia quota cho số instance hoặc dùng bucket chung'
  ],
  answer: 3,
  explain: 'Câu 4 đúng: quota là của tài khoản tại provider, không phải của mỗi pod. 4 bucket 10/phút cho tổng bồn 40 và tốc độ 40/phút, nhưng burst của từng bucket cộng lại có thể dồn vào cùng một giây, cửa sổ đếm của provider lệch pha với bucket của bạn, và request retry cũng bị đếm, nên vẫn có thể 429. Cách xử lý: chia quota thật cho số instance (ví dụ 10/phút mỗi pod) hoặc dùng bucket chung (ví dụ trên Redis) để một nguồn duy nhất giới hạn. Câu 1 sai vì bằng số trên giấy không nghĩa là bằng nhau trong thời gian thực; câu 2 sai vì capacity chỉ giới hạn burst từng bucket, không giới hạn tổng; câu 3 sai vì Retry-After là dấu hiệu sau khi đã bị throttle, không phải nguyên nhân.'
},
{
  id: 'step-devops-016',
  lesson: 'lesson-devops-006',
  heading: 'Bên trong JVM: Spring đóng context theo thứ tự nào?',
  type: 'order',
  prompt: 'Sắp xếp đúng trình tự Spring Boot đóng context khi nhận SIGTERM.',
  lines: [
    'SIGTERM tới JVM, Spring Boot shutdown hook gọi context.close()',
    'Web context phát AvailabilityChangeEvent: readiness trả REFUSING_TRAFFIC (503)',
    'Dừng bean SmartLifecycle theo phase: web server ngừng nhận kết nối mới và chờ request đang chạy',
    'Destroy singleton bean theo @PreDestroy/DisposableBean, đóng pool và kết nối theo thứ tự',
    'Hook xong thì JVM halt exit 143; thread còn sống bị cắt, finally không chạy'
  ],
  explain: 'Thứ tự đúng: shutdown hook gọi context.close(), trước đó web context báo readiness REFUSING_TRAFFIC, rồi các bean SmartLifecycle dừng theo phase (phase cao dừng trước; web server ngừng nhận kết nối mới và chờ request cũ), sau đó destroy singleton bean (@PreDestroy/DisposableBean) và đóng pool/kết nối, cuối cùng hook xong thì JVM halt với exit 143 (128 + 15, tức SIGTERM). Nếu readiness vẫn 200 khi bắt đầu đóng, load balancer vẫn dồn request mới vào instance sắp chết. Thread non-daemon còn sống lúc JVM halt sẽ bị cắt tại chỗ, nên finally của chúng không chạy; vì vậy việc cần xong phải được chờ trong lúc context đóng (SmartLifecycle/@PreDestroy), không phải sau hook. exit 137 là SIGKILL, khác 143.'
},
{
  id: 'step-devops-017',
  lesson: 'lesson-devops-006',
  heading: 'Bẫy production hay gặp',
  type: 'blank',
  prompt: 'Điền số giây của preStop.sleep để có độ trễ cho load balancer kịp gỡ Pod.',
  code: 'spec:\n  template:\n    spec:\n      containers:\n        - name: app\n          lifecycle:\n            preStop:\n              sleep: ___',
  blanks: [['5']],
  explain: 'Điền 5: preStop.sleep 5 cho load balancer và EndpointSlice vài giây cập nhật trước khi SIGTERM, vì việc gỡ Pod và gửi tín hiệu chạy song song và lan truyền chậm. Khoảng 5 giây đủ cho hầu hết trường hợp; nếu hệ thống có nhiều hop/LB chậm, tăng 10–15s nhưng phải giữ terminationGracePeriodSeconds lớn hơn preStop + các phase shutdown + dọn dẹp. Đừng điền 0 (không độ trễ, 502 vẫn có) hay 60 (ăn hết grace và làm deploy chậm).'
},
{
  id: 'step-devops-018',
  lesson: 'lesson-devops-006',
  heading: 'Bẫy production hay gặp',
  type: 'tapline',
  prompt: 'ENTRYPOINT dạng shell nuốt SIGTERM. Chạm vào 2 dòng gây ra lỗi.',
  code: 'containers:\n  - name: app\n    image: myapp:1.0\n    command: ["/bin/sh", "-c"]\n    args: ["java -jar app.jar"]',
  bad: [4, 5],
  explain: 'Dòng 4 và 5 gọi /bin/sh -c với toàn bộ câu lệnh là một chuỗi: /bin/sh trở thành PID 1 (process đầu tiên) và không chuyển SIGTERM cho JVM, nên log không có "Commencing graceful shutdown", Pod giữ đúng terminationGracePeriodSeconds rồi bị SIGKILL exit 137 và request đang chạy bị cắt. Cách sửa: command dạng exec không qua shell, tức command: ["java", "-jar", "app.jar"], hoặc trong script dùng exec java -jar app.jar, hoặc dùng init nhỏ như tini. Dòng 1–3 chỉ mô tả Pod và image, không phải nguyên nhân.'
}
);