/* Màn chơi thật track aws. Format: AGENTS.md mục 19. */
(window.LESSON_STEPS = window.LESSON_STEPS || []).push(
{
  id: 'step-aws-001',
  lesson: 'lesson-aws-001',
  heading: 'Bức tranh tổng thể: ai được làm gì trên tài nguyên nào',
  type: 'predict',
  prompt: 'SDK Java gửi một request tới S3. Theo thứ tự AWS đánh giá, câu hỏi nào được trả lời trước tiên?',
  code: 'S3Client s3 = S3Client.builder().region(Region.AP_SOUTHEAST_1).build();\ns3.putObject(...)',
  options: [
    'Ai gọi (principal) qua chữ ký, rồi principal đó có quyền trên tài nguyên hay không',
    'Nội dung object có đúng định dạng PDF hay không',
    'Bucket có cùng region với máy khách hay không',
    'Request có đi qua VPC endpoint hay không'
  ],
  answer: 0,
  explain: 'AWS nhận request đã ký SigV4 và trả lời ba câu: Ai đang gọi (authentication) — chữ ký và principal xác định danh tính; principal đó có được phép làm hành động này trên tài nguyên này không (authorization) — AWS gom mọi policy liên quan và đánh giá; nếu được thì làm, nếu không trả AccessDenied (HTTP 403). Nội dung file, region của máy khách hay VPC endpoint không quyết định allow/deny ở bước này. Chữ ký xác minh danh tính nhưng không tự nói quyền: quyền đến từ policy gắn principal (identity-based hoặc resource-based).'
},
{
  id: 'step-aws-002',
  lesson: 'lesson-aws-001',
  heading: 'Policy: tài liệu JSON mô tả quyền',
  type: 'blank',
  prompt: 'Điền tên action để liệt kê (LIST) các object trong bucket acme-invoices. Resource là ARN của bucket, không phải ARN của object.',
  code: '{\n  "Effect": "Allow",\n  "Action": "s3:___",\n  "Resource": "arn:aws:s3:::acme-invoices"\n}',
  blanks: [['ListBucket']],
  explain: 's3:ListBucket là action liệt kê một bucket và ARN của nó chỉ là tên bucket (không có /*). s3:GetObject đọc một object, cần ARN object với /*. Viết ListBuckets sẽ liệt kê mọi bucket của account — quyền rộng hơn cần; đặt GetObject với ARN bucket cũng sai vì resource không khớp. Tên action không phân biệt hoa thường nhưng phải đúng tên API; thiếu ListBucket thì GetObject vẫn được nhưng không LIST được.'
},
{
  id: 'step-aws-003',
  lesson: 'lesson-aws-001',
  heading: 'Least privilege trong thực tế',
  type: 'predict',
  prompt: 'Service chỉ cần đọc prefix invoices/2026/ trong bucket acme-invoices (và liệt kê prefix đó để duyệt). Policy nào là least privilege?',
  options: [
    'Allow s3:* trên arn:aws:s3:::*',
    'Allow s3:GetObject trên arn:aws:s3:::acme-invoices/invoices/2026/* và s3:ListBucket trên arn:aws:s3:::acme-invoices',
    'Allow s3:GetObject trên arn:aws:s3:::acme-invoices/* và s3:* trên arn:aws:s3:::*',
    'Allow s3:GetObject* trên * trên mọi account'
  ],
  answer: 1,
  explain: 'Least privilege là đúng action, đúng resource, không wildcard thừa. Phương án 0 và 3 cho quyền toàn account hoặc toàn AWS; phương án 2 cho s3:* trên mọi resource, kể cả DeleteObject và thao tác quản trị bucket. Phương án 1 chỉ cho đọc object trong prefix và liệt kê đúng bucket; nếu code không cần LIST thì có thể bỏ s3:ListBucket. Nếu cần ghi thêm, phải thêm PutObject/DeleteObject trên đúng prefix, không nâng lên s3:*.'
},
{
  id: 'step-aws-004',
  lesson: 'lesson-aws-001',
  heading: 'Credentials dài hạn và credentials tạm thời',
  type: 'blank',
  prompt: 'Credentials tạm thời do STS cấp có access key ID bắt đầu bằng ___; access key dài hạn của IAM user bắt đầu bằng AKIA.',
  code: '// Temporary credentials returned by STS\naccessKeyId: ___\nsecretAccessKey: <secret>\nsessionToken: <token>',
  blanks: [['ASIA']],
  explain: 'Temporary credentials từ STS/AssumeRole có key ID bắt đầu bằng ASIA và kèm sessionToken; IAM user dài hạn dùng AKIA và không có sessionToken. ASIA không có nghĩa là khoá an toàn hơn mà là dấu hiệu credential có hạn. Rủi ro chính của key dài hạn là lộ mà không tự hết hạn (commit, log, image Docker); với workload trên AWS nên dùng role và credentials tạm thời thay vì key.'
},
{
  id: 'step-aws-005',
  lesson: 'lesson-aws-002',
  heading: 'S3 là gì, nhìn bằng mắt backend dev',
  type: 'predict',
  prompt: 'Client PUT một object 100 MB rồi muốn sửa chỉ một dòng trong nội dung. Điều gì đúng?',
  options: [
    'PATCH sửa một phần object mà không đụng phần còn lại',
    'PUT chỉ ghi được khi object chưa tồn tại, nếu có thì trả 409',
    'PUT ghi đè toàn bộ object; S3 không có API sửa một phần nội dung bằng PUT',
    'S3 giữ object như file system nên chỉ block sửa được'
  ],
  answer: 2,
  explain: 'S3 là object storage: mỗi PUT ghi (ghi đè) toàn bộ object, không có ở tầng object một API sửa một dòng. Muốn thay đổi một phần thì đọc ra, sửa, PUT lại toàn bộ (hoặc tách nội dung thành nhiều object). PUT không mặc định chỉ tạo khi chưa tồn tại; nếu muốn vậy phải dùng conditional write If-None-Match: *. PATCH không phải thao tác chuẩn S3 cho object, và object không phải file system với block dùng để sửa.'
},
{
  id: 'step-aws-006',
  lesson: 'lesson-aws-002',
  heading: 'Storage class và lifecycle',
  type: 'tapline',
  prompt: 'Tìm dòng cấu hình lifecycle sai: chuyển sang Standard-IA quá sớm so với thời gian lưu trữ tối thiểu.',
  code: 'Rules:\n  - Id: invoices-tier\n    Filter: Prefix: invoices/\n    Transitions:\n      - Days: 7\n        StorageClass: STANDARD_IA\n      - Days: 365\n        StorageClass: DEEP_ARCHIVE',
  bad: [5],
  explain: 'Dòng 5 là Days: 7 cho STANDARD_IA, nhưng Standard-IA có thời gian lưu trữ tối thiểu 30 ngày: chuyển sớm vẫn bị tính phí đủ 30 ngày và có thể bị tính phí chuyển. Sửa thành Days: 30 (hoặc 365/1095 theo nhu cầu). DEEP_ARCHIVE ở 365 ngày không vi phạm tối thiểu 180 ngày, nhưng phải chấp nhận chi phí restore; nên kiểm tra rule không chồng lấn và có AbortIncompleteMultipartUpload cho upload dở.'
},
{
  id: 'step-aws-007',
  lesson: 'lesson-aws-002',
  heading: 'Mã hoá và chặn public',
  type: 'predict',
  prompt: 'Bucket bật SSE-KMS với một CMK. User có s3:GetObject trên bucket nhưng không có kms:Decrypt trên key. Kết quả?',
  options: [
    'Đọc được vì S3 tự giải mã, KMS không cần',
    'Đọc được nhưng không ghi được log',
    'AccessDenied vì cần cả s3:GetObject và kms:Decrypt trên CMK',
    'AccessDenied vì SSE-KMS bị tắt mặc định'
  ],
  answer: 2,
  explain: 'Với SSE-KMS, object được mã hoá bằng KMS CMK; người đọc cần cả s3:GetObject trên object và kms:Decrypt trên key (qua key policy/IAM). Thiếu kms:Decrypt là AccessDenied dù s3:GetObject có. SSE-S3 (mặc định từ 01/2023) dùng key do S3 quản lý nên không cần kms:Decrypt. S3 Bucket Key giảm số lời gọi KMS và chi phí, không đổi yêu cầu quyền.'
},
{
  id: 'step-aws-008',
  lesson: 'lesson-aws-002',
  heading: 'Pitfall về hiệu năng và chi phí',
  type: 'blank',
  prompt: 'Một lần LIST của S3 trả tối đa bao nhiêu key mỗi trang (phải dùng trang tiếp theo để liệt kê đủ)?',
  code: 'ListObjectsV2:\n  maxKeys per page: ___',
  blanks: [['1000']],
  explain: 'LIST trả tối đa 1.000 key mỗi trang và kèm IsTruncated/NextContinuationToken; phải lặp với token để liệt kê đủ. LIST tính giá ngang PUT và chậm hơn GetItem; đừng LIST để tìm file theo điều kiện — lưu metadata trong DB hoặc dùng S3 Inventory. Về tốc độ: S3 hỗ trợ ít nhất 3.500 PUT/COPY/POST/DELETE và 5.500 GET/HEAD mỗi giây cho mỗi prefix, không cần hash ngẫu nhiên như khuyến nghị cũ.'
},
{
  id: 'step-aws-009',
  lesson: 'lesson-aws-003',
  heading: 'Vì sao cần message queue',
  type: 'predict',
  prompt: 'Service order gọi đồng bộ service email; email thường 2 giây nhưng đôi khi 30 giây và có thể sập. Trước khi có queue, điều gì xảy ra với order?',
  options: [
    'Order tự retry email xuyên suốt và không bao giờ chờ',
    'Email được ghi vào S3 và order không biết gì',
    'Queue tự tạo thêm thread cho order',
    'Order chờ theo email chậm/sập, phản hồi khách chậm hoặc lỗi theo email'
  ],
  answer: 3,
  explain: 'Gọi đồng bộ khiến order phụ thuộc availability và độ trễ của email: email chậm/sập là order chờ hoặc lỗi, và khách bị chậm theo. Queue tách rời: order gửi message rồi trả lời, worker email xử lý theo tốc độ của mình, có buffer và retry. Phương án 1 sai vì không có queue/retry chính thức thì không có cơ chế đó; 2 và 3 không giải quyết phụ thuộc đồng bộ.'
},
{
  id: 'step-aws-010',
  lesson: 'lesson-aws-003',
  heading: 'At-least-once: consumer phải idempotent',
  type: 'blank',
  prompt: 'Consumer ghi đã xử lý vào bảng có unique constraint để chống trùng. Điền tên bảng dùng trong bài.',
  code: 'INSERT INTO ___ (event_id) VALUES (?);  -- unique constraint',
  blanks: [['processed_events']],
  explain: 'Bài dùng bảng processed_events với event_id/business id và unique constraint; insert trùng nghĩa là message đã xử lý, bỏ qua và delete. Không có unique constraint thì hai lần giao vẫn ghi hai lần; dùng orderId thay eventId có thể coi trùng nhiều event cùng order tùy thiết kế. Cách khác là UPDATE có điều kiện trạng thái, hoặc truyền idempotency key cho side effect bên ngoài.'
},
{
  id: 'step-aws-011',
  lesson: 'lesson-aws-003',
  heading: 'DLQ và maxReceiveCount',
  type: 'tapline',
  prompt: 'Tìm dòng cấu hình redrive policy sai: maxReceiveCount quá nhỏ nên lỗi tạm thời đẩy message vào DLQ.',
  code: 'RedrivePolicy:\n  deadLetterTargetArn: arn:aws:sqs:ap-southeast-1:111122223333:orders-dlq\n  maxReceiveCount: 1',
  bad: [3],
  explain: 'Dòng 3 đặt maxReceiveCount: 1: chỉ một lần ReceiveMessage (kể cả lỗi tạm thời như timeout mạng) là message chuyển DLQ. Nên chọn 3–5 để lỗi tạm thời không đẩy message sang DLQ; poison message vẫn vào DLQ sau vài lần. Sau khi sửa, dùng redrive để đẩy message từ DLQ về queue nguồn và đặt alarm trên số message DLQ.'
},
{
  id: 'step-aws-012',
  lesson: 'lesson-aws-003',
  heading: 'Khi nào dùng Kafka / MSK thay vì SQS',
  type: 'blank',
  prompt: 'Khác biệt cốt lõi: SQS message bị xoá khi xử lý, còn Kafka giữ ___ theo thời gian retention để nhiều consumer đọc lại lịch sử.',
  code: 'Kafka:\n  giữ ___ theo retention để consumer đọc lại lịch sử (replay)',
  blanks: [['log', 'logs', 'lịch sử', 'event log']],
  explain: 'Kafka là log event: message nằm trong partition theo retention và consumer giữ offset, nên nhiều consumer group đọc lại cùng lịch sử; SQS là hàng đợi công việc, message bị xoá khi delete và không có replay lịch sử toàn bộ. Log và lịch sử đều chấp nhận; chỉ nói message là sai vì SQS cũng có message, khác biệt là khả năng đọc lại và nhiều consumer group.'
},
{
  id: 'step-aws-013',
  lesson: 'lesson-aws-004',
  heading: 'Bốn lựa chọn compute, khác nhau ở chỗ ai quản lý cái gì',
  type: 'predict',
  prompt: 'API Spring Boot chạy liên tục 24/7, tải dao động trong ngày, cần p99 ổn định và giữ pool kết nối DB dài lâu. Chọn nào hợp lý nhất?',
  options: [
    'Lambda với SnapStart',
    'EKS chỉ để có Kubernetes, chưa cần',
    'EC2 single instance không Auto Scaling',
    'ECS Fargate + ALB + target tracking (hoặc EC2 + ASG nếu cần tune sâu)'
  ],
  answer: 3,
  explain: 'Tải liên tục, cần độ trễ ổn định và kết nối DB dài hạn: container quản lý bằng ECS (hoặc EC2) tránh cold start và giữ pool kết nối. Lambda scale tốt nhưng cold start Java và nhiều Lambda cùng ghi RDS có thể cạn max_connections (cần RDS Proxy); EKS chỉ hợp lý khi đã chuẩn hoá Kubernetes; EC2 single không scale/độ bền. Nêu tiêu chí trước, dịch vụ sau.'
},
{
  id: 'step-aws-014',
  lesson: 'lesson-aws-004',
  heading: 'Auto Scaling: target tracking',
  type: 'order',
  prompt: 'Sắp xếp đúng thứ tự một vòng target tracking (bộ điều nhiệt) khi metric vượt target.',
  lines: [
    'Metric vượt target tracking (ví dụ CPU > 50%) trong khoảng đo',
    'CloudWatch alarm theo target tracking kích hoạt',
    'Application Auto Scaling tăng DesiredCount của service',
    'ECS/EC2 launch thêm instance/task mới',
    'Task mới qua health check rồi vào target group',
    'Tải dồn về task mới và metric quay lại quanh target'
  ],
  explain: 'Target tracking là bộ điều nhiệt: metric vượt target làm alarm kích hoạt, Application Auto Scaling tăng DesiredCount, launcher thêm task, task qua health check mới vào target group, tải dồn về và metric quay lại quanh target. Sai thường: scale-out khi metric cũ, không chờ health check (task chưa sẵn sàng), hoặc scale-in cùng lúc gây dao động; cooldown và grace period chặn dao động. Với Java, CPU lúc init cao nên dùng metric request hoặc grace period.'
},
{
  id: 'step-aws-015',
  lesson: 'lesson-aws-004',
  heading: 'Bảng quyết định',
  type: 'predict',
  prompt: 'Bạn cần xử lý sự kiện rời rạc (S3 upload, SQS message, cron hằng đêm), tải gai, không cần server thường trực. Chọn nào?',
  options: [
    'ECS Fargate luôn chạy 1 service',
    'Lambda (+ SnapStart nếu Java)',
    'EC2 instance 24/7',
    'EKS cluster'
  ],
  answer: 1,
  explain: 'Tải gai, sự kiện rời rạc, trả tiền theo request/thời gian chạy: Lambda phù hợp, scale về 0 khi không có việc. ECS/EC2/EKS tốn tiền kể cả khi không tải. Lambda Java cold start có thể đáng kể; SnapStart và cấu hình memory giảm, nhưng nếu p99 cực thấp ổn định thì container có thể tốt hơn.'
},
{
  id: 'step-aws-016',
  lesson: 'lesson-aws-005',
  heading: 'Đường đi thật của một request',
  type: 'order',
  prompt: 'Sắp xếp đúng thứ tự đường đi của một request HTTP từ client tới app trong private subnet và tới RDS.',
  lines: [
    'Client gửi HTTPS 443 tới ALB (public subnet qua IGW)',
    'ALB forward request tới app trên private subnet (ví dụ 8080)',
    'App gọi RDS (5432) từ security group của app',
    'RDS trả kết quả về app',
    'App trả HTTP 200 về ALB',
    'ALB trả HTTP 200 cho client'
  ],
  explain: 'Đường đi: client -> IGW -> ALB (public) -> app (private) -> RDS -> ngược lại. SG app cho 8080 từ SG của ALB; SG RDS cho 5432 từ SG app — ưu tiên tham chiếu SG thay vì CIDR để scale không phải sửa rule. App private không có IP public; ra internet/S3 qua NAT hoặc VPC endpoint. Nếu một lớp chặn, log có thể im lặng; dùng VPC Flow Logs/Reachability Analyzer.'
},
{
  id: 'step-aws-017',
  lesson: 'lesson-aws-005',
  heading: 'Ba lỗi mạng hay gặp khi đưa app Java lên AWS',
  type: 'predict',
  prompt: 'App và RDS ở private subnet khác nhau, SG của RDS chỉ cho một CIDR cũ, app không có IP public. Triệu chứng hợp lý nhất?',
  options: [
    'App connect timeout tới RDS, không phải lỗi certificate',
    'App đọc được dữ liệu ngay',
    'RDS tự mở cho mọi IP',
    'App bị 403 từ S3'
  ],
  answer: 0,
  explain: 'Nếu SG không cho IP/subnet hiện tại của app, gói TCP tới 5432 không tới RDS (hoặc RDS không phản hồi) nên app gặp connect timeout, không phải TLS/certificate (khi đó đã tới DB). Đừng nhầm với DNS hay route: nếu không có đường ra/subnet khác lỗi cũng timeout nhưng Flow Logs/Reachability Analyzer phân biệt được. Sửa: cập nhật SG theo SG app hoặc CIDR đúng, kiểm tra subnet group/AZ và route table.'
},
{
  id: 'step-aws-018',
  lesson: 'lesson-aws-005',
  heading: 'Ba lỗi mạng hay gặp khi đưa app Java lên AWS',
  type: 'blank',
  prompt: 'Một subnet /24 có 256 địa chỉ; AWS giữ 5 địa chỉ cho network, router, hai địa chỉ dự phòng và broadcast. Còn bao nhiêu IP dùng được?',
  code: '/24:\n  256 địa chỉ\n  AWS giữ 5 địa chỉ -> còn ___ IP dùng được',
  blanks: [['251']],
  explain: '256 - 5 = 251 IP dùng được cho tài nguyên (ECS task, ENI, RDS endpoint, NAT, endpoint interface...). Vì vậy /24 rất chật khi scale nhiều task hoặc thêm interface; tính CIDR theo số ENI tối đa dự kiến, không chỉ số task. Đây là lỗi scale âm thầm: hết IP nhưng app vẫn chạy với vài task.'
},
{
  id: 'step-aws-019',
  lesson: 'lesson-aws-006',
  heading: 'DynamoDB giải bài toán nào',
  type: 'blank',
  prompt: 'Mỗi item trong DynamoDB tối đa bao nhiêu KB?',
  code: 'Mỗi item: tối đa ___ KB',
  blanks: [['400', '400 KB', '400KB']],
  explain: 'Mỗi item tối đa 400 KB. Nếu dữ liệu lớn hơn phải tách thành nhiều item (ví dụ blob hoặc nội dung dài) hoặc dùng S3 cho blob và chỉ lưu reference trong DynamoDB. Giới hạn này ảnh hưởng thiết kế: đừng nhồi toàn bộ lịch sử vào một item; partition key/sort key giúp truy cập theo mục đích.'
},
{
  id: 'step-aws-020',
  lesson: 'lesson-aws-006',
  heading: 'Partition key: chọn sai là không vá được',
  type: 'predict',
  prompt: 'Bảng đơn hàng dùng pk = 2026-11 (tháng) cho mọi đơn của tháng. Điều gì xảy ra khi tháng sale có hàng triệu đơn?',
  options: [
    'DynamoDB tự hash ngẫu nhiên để chia đều',
    'Mỗi đơn nằm ở partition riêng, không sao',
    'Một partition chịu phần lớn traffic, dễ hot partition và chạm giới hạn, dù bảng tổng vẫn rộng',
    'Chỉ ảnh hưởng chi phí lưu trữ, không ảnh hưởng tốc độ'
  ],
  answer: 2,
  explain: 'pk được hash để chọn partition; mọi item cùng giá trị pk nằm trong một partition (khuyến nghị dưới khoảng 10 GB). Một pk như tháng hoặc status tạo hot partition: traffic dồn vào một vài partition, có thể chạm giới hạn và chậm. Cách đúng: pk có cardinality cao và theo đơn vị truy vấn (customer/order), thêm thời gian vào sk để thống kê tháng, không biến tháng thành pk.'
},
{
  id: 'step-aws-021',
  lesson: 'lesson-aws-006',
  heading: 'Khi nào KHÔNG nên dùng DynamoDB',
  type: 'predict',
  prompt: 'Bạn cần báo cáo ad-hoc số đơn theo khu vực và tháng, join nhiều bảng và lựa chọn thuộc tính linh hoạt. Nên dùng?',
  options: [
    'DynamoDB với 20 GSI cho mỗi cách lọc',
    'RDS/Aurora + SQL (hoặc Redshift/Athena cho analytics)',
    'DynamoDB với Scan định kỳ',
    'DynamoDB và đổi pk thành khu vực'
  ],
  answer: 1,
  explain: 'DynamoDB không có SQL/join và không linh hoạt truy cập theo bất kỳ thuộc tính nào; mỗi cách lọc thường cần GSI tốn WCU và phải thiết kế trước. Với báo cáo ad-hoc/join, RDS/Aurora + SQL (hoặc Athena/Redshift cho dữ liệu lớn) phù hợp. Scan trả tiền cho cả bảng và ngày càng tệ; đổi pk thành khu vực tạo hot partition nếu một khu vực lớn.'
}
);
