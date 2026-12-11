/* AWS SAP practice pool, part 7: chủ đề mới của SAP-C03 (theo review đề thi 11/2026). exam id vẫn 'sap-c02' (pool chung).
 * Schema: docs/AWS-TRACK.md. Check: node scripts/check-aws.js */
(window.AWS_QUESTIONS = window.AWS_QUESTIONS || []).push(
{
  id: 'sap-317', exam: 'sap-c02', domain: 'sap-d3',
  q: `A company runs 200 on-premises VMware virtual machines in its data center. It needs a disaster recovery (DR) solution on AWS with a Recovery Point Objective (RPO) of seconds and a Recovery Time Objective (RTO) under 2 hours. The team wants to minimize changes on-premises and avoid paying for idle EC2 instances in AWS all the time. Which solution meets these requirements?`,
  options: [
    `Install the AWS Elastic Disaster Recovery (DRS) replication agent on each on-premises VM; AWS continuously replicates data to a staging area, and you launch recovery instances in AWS only during drills or failover.`,
    `Use AWS Application Migration Service (MGN) with continuous replication and keep 200 EC2 instances running in a staging subnet at all times.`,
    `Copy nightly VM backups to Amazon S3 with AWS Backup and restore EC2 instances manually after a disaster.`,
    `Create Amazon Machine Images (AMIs) of the on-premises VMs every week with AWS VM Import/Export and keep them ready to launch.`,
  ],
  answer: 0,
  explain: `**Tóm tắt:** DR cho 200 VM on-premises, RPO giây, RTO dưới 2 giờ, ít thay đổi on-premises, không giữ EC2 chơi → AWS Elastic Disaster Recovery (DRS).

### Vì sao A đúng
- **AWS Elastic Disaster Recovery (DRS)** là dịch vụ phục hồi hóa tháp của AWS: cài đặt replication agent trên mỗi VM on-premises, AWS liên tục replicate dữ liệu về một **staging area** (vùng lưu tạm ở AWS, không chạy EC2 ứng dụng). Khi xảy ra sự cố hoặc tập huấn drill, bạn **launch recovery instance** từ các điểm phục hồi gần nhất → RPO tính bằng giây (replication liên tục gần real-time), RTO vài phút đến vài giờ. Không phải thay đổi ứng dụng on-premises nhiều, và không trả tiền cho EC2 idle liên tục.

### Vì sao các phương án khác sai
- **B:** AWS Application Migration Service (MGN) phục vụ **di chuyển vĩnh viễn** (rehost) lên AWS, không phải giải pháp DR quay lui. Ngoài ra giữ 200 EC2 chạy liên tục trong staging rất tốn kém, vi phạm "avoid paying for idle EC2".
- **C:** AWS Backup nightly backup → RPO khoảng 24 giờ (không đáp ứng RPO giây), và restore EC2 từ snapshot rất lâu (RTO giờ-ngày), thủ công dễ sai.
- **D:** Tạo AMI tuần một lần → dữ liệu chỉ mới nhất đến hôm qua (RPO đến 7 ngày), không phải liên tục, và restore từ AMI cũng chậm hơn recovery instance của DRS.

> Exam tip: DR on-premises → AWS, RPO giây/RTO giờ, không idle EC2 → Elastic Disaster Recovery (DRS). MGN là migrate, không phải DR.`,
  services: ['AWS Elastic Disaster Recovery', 'Amazon EC2', 'AWS Application Migration Service'],
  refs: [{ type: 'doc', title: 'What is AWS Elastic Disaster Recovery?', url: 'https://docs.aws.amazon.com/drs/latest/userguide/what-is-drs.html' }],
},
{
  id: 'sap-318', exam: 'sap-c02', domain: 'sap-d3',
  q: `A company runs an Amazon RDS for PostgreSQL Multi-AZ database in us-east-1. The application must survive an entire Region failure with a Recovery Point Objective (RPO) under 5 minutes and a Recovery Time Objective (RTO) under 1 hour, with the LEAST operational overhead. Which solution meets these requirements?`,
  options: [
    `Create a cross-Region read replica in us-west-2; during failover, promote the replica and redirect the application through an Amazon Route 53 failover record.`,
    `Take manual Amazon RDS snapshots every day, copy them to us-west-2 with the AWS CLI, and restore a new database after a disaster.`,
    `Use AWS Database Migration Service (DMS) to continuously replicate data to a new RDS instance in us-west-2.`,
    `Enable Amazon RDS automated backups with cross-Region backup copy and perform a point-in-time restore in us-west-2.`,
  ],
  answer: 0,
  explain: `**Tóm tắt:** RDS Multi-AZ us-east-1, tồn tại khi mất toàn bộ Region, RPO dưới 5 phút, RTO dưới 1 giờ, ít vận hành nhất → cross-Region read replica + promote + Route 53 failover.

### Vì sao A đúng
- **Cross-Region read replica** là bản sao chỉ đọc của cơ sở dữ liệu RDS ở Region khác (us-west-2), replication liên tục (thường dưới vài phút, có thể gần real-time) → đáp ứng RPO dưới 5 phút. Khi us-east-1 bị sự cố, bạn **promote** replica thành cơ sở dữ liệu độc lập và dùng **Amazon Route 53 failover record** (gắn health check) để chuyển ứng dụng sang Region mới → RTO dưới 1 giờ. Toàn bộ được quản lý bởi RDS, ít vận hành nhất.

### Vì sao các phương án khác sai
- **B:** Snapshot hàng ngày + sao chép thủ công → RPO đến 24 giờ, restore từ snapshot rất lâu, và phải chạy script thủ công. Không đáp ứng RPO/RTO và nhiều vận hành.
- **C:** AWS DMS phục vụ di chuyển/replicate dữ liệu giữa các engine khác nhau, thiết kế phức tạp (replication instance, endpoint, task) so với read replica built-in của RDS.
- **D:** Automated backup + cross-Region copy rồi point-in-time restore: thời gian sao chép + restore có thể vượt 1 giờ, và RPO phụ thuộc vào chén backup cuối cùng. Không nhanh và tự động như read replica.

> Exam tip: RDS tồn tại khi mất Region, RPO ngắn, ít can thiệp → cross-Region read replica + Route 53 failover. Snapshot thủ công/PITR không đủ nhanh.`,
  services: ['Amazon RDS', 'Amazon Route 53', 'AWS Database Migration Service'],
  refs: [{ type: 'doc', title: 'Working with DB instance read replicas', url: 'https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_ReadRepl.html' }],
},
{
  id: 'sap-319', exam: 'sap-c02', domain: 'sap-d3',
  q: `A financial company must back up Amazon EBS volumes and Amazon RDS databases to a second AWS Region for compliance. Backups must be immutable: even the AWS account administrator must not be able to delete or change backup retention before the retention period expires. The company wants a fully managed solution with the LEAST operational effort. Which solution meets these requirements?`,
  options: [
    `AWS Backup with cross-Region copy jobs and a backup vault in Vault Lock compliance mode.`,
    `Amazon Data Lifecycle Manager (DLM) policies with cross-Region snapshot copy.`,
    `AWS Backup with cross-Region copy jobs and S3 Object Lock compliance mode on the backup bucket.`,
    `Copy Amazon EBS snapshots manually to the second Region with the AWS CLI and deny deletion with IAM policies.`,
  ],
  answer: 0,
  explain: `**Tóm tắt:** Sao lưu EBS + RDS sang Region thứ hai, bất biến (ngay cả admin cũng không xoá/thay đổi retention), quản trị hoàn toàn, ít vận hành nhất → AWS Backup cross-Region copy + Vault Lock compliance mode.

### Vì sao A đúng
- **AWS Backup** là dịch vụ sao lưu tập trung hỗ trợ Amazon EBS, Amazon RDS, Amazon EFS… **Cross-Region copy job** tự động sao các bản sao lưu sang Region thứ hai theo lịch định kỳ.
- **Backup Vault Lock compliance mode** khóa kho lưu trữ sao lưu: trong thời gian giữ dữ liệu, không ai — ngay cả người quản trị tài khoản hay root user — có thể xoá hoặc thay đổi chế độ giữ dữ liệu. Điều này chống cả lỗi do người quản trị gây ra và phần mềm hủy dữ liệu (ransomware). Đáp ứng yêu cầu "immutable" và "fully managed, ít vận hành nhất".

### Vì sao các phương án khác sai
- **B:** Amazon DLM chỉ quản lý chu AWS EBS snapshot, không hỗ trợ Amazon RDS, và không có chế độ Vault Lock bất biến.
- **C:** S3 Object Lock áp dụng cho đối tượng Amazon S3, không áp dụng cho kho lưu trữ sao lưu của AWS Backup (backup vault).
- **D:** Sao chép thủ công bằng AWS CLI tốn công, dễ sai, và chính sách IAM từ chối xoá có thể bị người quản trị tài khoản sửa hoặc xoá lại — không bất biến thực sự.

> Exam tip: Sao lưu tập trung nhiều dịch vụ sang Region khác → AWS Backup cross-Region copy. Bất biến ngay cả với admin → AWS Backup Vault Lock compliance mode.`,
  services: ['AWS Backup', 'Amazon EBS', 'Amazon RDS'],
  refs: [{ type: 'doc', title: 'What is AWS Backup?', url: 'https://docs.aws.amazon.com/aws-backup/latest/devguide/whatisbackup.html' }],
},
{
  id: 'sap-320', exam: 'sap-c02', domain: 'sap-d2',
  q: `A company runs active-active web applications in us-east-1 and eu-west-1. Users upload files to Amazon S3 in either Region, and uploads must be available in the other Region within minutes for a global catalog. The company wants users to access uploads through a single global endpoint that routes to the nearest healthy S3 bucket, with the LEAST operational overhead. Which combination of steps should the solutions architect take? (Choose two.)`,
  options: [
    `Enable S3 Cross-Region Replication (CRR) from us-east-1 to eu-west-1 only, so all uploads converge to one Region.`,
    `Enable S3 versioning on both buckets and create two CRR rules: one from us-east-1 to eu-west-1 and one from eu-west-1 to us-east-1.`,
    `Create an Amazon S3 Multi-Region Access Point with both buckets as sources and use its global alias endpoint in the application.`,
    `Use Amazon Route 53 latency routing to send users to an S3 static website endpoint in the nearest Region.`,
    `Replicate objects with AWS DataSync between the two S3 buckets every hour.`,
  ],
  answer: [1, 2],
  multi: true,
  explain: `**Tóm tắt:** Active-active 2 Region, upload S3 ở bất kỳ Region nào sau vài phút sẵn sàng ở Region kia, 1 endpoint toàn cầu chạy đến bucket gần nhất, ít vận hành nhất → CRR hai chiều + S3 Multi-Region Access Point.

### Vì sao B, C đúng
- **B (CRR hai chiều):** CRR cần bật **versioning** trên cả hai bucket và tạo **hai quy tắc replication** (một chiều mỗi hướng) → đối tượng tải lên ở bất kỳ Region nào được sao sang Region kia trong vài phút. Đúng yêu cầu "uploads must be available in the other Region within minutes".
- **C (S3 Multi-Region Access Point - MRAP):** Một điểm cuối toàn cầu duy nhất (global alias endpoint), AWS tự định tuyến kết nối đến bucket gần nhất và khỏe mạnh. Ứng dụng chỉ gọi 1 endpoint thay vì quản lý 2 endpoint Region. Đáp ứng "single global endpoint" và ít vận hành nhất.

### Vì sao các phương án khác sai
- **A:** CRR chỉ 1 chiều (us-east-1 → eu-west-1) thì dữ liệu upload ở eu-west-1 không bao giờ về us-east-1, không đáp ứng active-active.
- **D:** Route 53 latency routing đến S3 static website endpoint không phải global alias của S3, không tự chuyển khi bucket khỏe mạnh hay không, và quản lý 2 endpoint website.
- **E:** AWS DataSync mỗi giờ không đáp ứng "within minutes" và tốn vận hành hơn CRR tự động.

> Exam tip: Dữ liệu S3 phải có ở cả 2 Region trong vài phút → CRR hai chiều (versioning + 2 quy tắc). 1 endpoint toàn cầu đến bucket gần nhất → S3 Multi-Region Access Point.`,
  services: ['Amazon S3', 'S3 Multi-Region Access Point', 'S3 Cross-Region Replication'],
  refs: [{ type: 'doc', title: 'Cross-Region Replication (CRR)', url: 'https://docs.aws.amazon.com/AmazonS3/latest/userguide/CRR.html' }],
},
{
  id: 'sap-321', exam: 'sap-c02', domain: 'sap-d3',
  q: `A company uses Amazon Aurora PostgreSQL in us-east-1. The business requires a disaster recovery copy in eu-west-1 with a Recovery Point Objective (RPO) under 1 second and a Recovery Time Objective (RTO) of minutes. The solution must also support read traffic in eu-west-1 to reduce latency for European users. Which solution meets these requirements?`,
  options: [
    `Create an Aurora cross-Region secondary in eu-west-1 using Amazon Aurora Global Database; read-only applications connect to the secondary endpoint.`,
    `Create an Amazon RDS for PostgreSQL cross-Region read replica in eu-west-1 and promote it during a disaster.`,
    `Export Amazon Aurora snapshots to Amazon S3 in eu-west-1 every day and restore a new cluster.`,
    `Use AWS DataSync to replicate the Aurora cluster volume to eu-west-1.`,
  ],
  answer: 0,
  explain: `**Tóm tắt:** Aurora PostgreSQL, bản sao DR ở eu-west-1, RPO dưới 1 giây, RTO vài phút, hỗ trợ đọc ở châu Âu → Amazon Aurora Global Database.

### Vì sao A đúng
- **Amazon Aurora Global Database** replicate lưu trữ (storage-based replication) từ primary Region (us-east-1) sang tới 5 secondary Region, độ trễ thường **dưới 1 giây**. Secondary chỉ đọc → ứng dụng đọc ở eu-west-1 kết nối qua secondary endpoint, giảm độ tr lượt cho người dùng châu Âu. Khi primary Region bị sự cố, bạn **promote** secondary thành primary mới, RTO vài phút. Đúng đủ mọi ràng buộc.

### Vì sao các phương án khác sai
- **B:** Amazon RDS for PostgreSQL cross-Region read replica (không phải Aurora Global Database) có độ trễ replication cao hơn, không đảm bảo dưới 1 giây.
- **C:** Xuất snapshot ra S3 hàng ngày → RPO 24 giờ, restore cluster mới rất chậm (RTO giờ-ngày).
- **D:** AWS DataSync không replicate volume của Amazon Aurora (Aurora dùng lưu trữ phân tán đặc biệt, không phải volume filesystem thông thường).

> Exam tip: Aurora, RPO dưới 1 giây, RTO vài phút, đọc ở Region thứ hai → Aurora Global Database. Snapshot hàng ngày không đáp ứng RPO giây.`,
  services: ['Amazon Aurora', 'Amazon Aurora Global Database'],
  refs: [{ type: 'doc', title: 'Using Amazon Aurora Global Database', url: 'https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/aurora-global-database.html' }],
},
{
  id: 'sap-322', exam: 'sap-c02', domain: 'sap-d3',
  q: `A company has an application running in two Regions: a primary in us-east-1 and a disaster recovery standby in ap-southeast-2. The company wants DNS to send all traffic to the primary Region while it is healthy, and automatically fail over to the standby only when the primary fails. Which Amazon Route 53 routing policy should the company use?`,
  options: [
    `Failover routing with a PRIMARY record and a SECONDARY record, each attached to an Amazon Route 53 health check.`,
    `Geolocation routing, sending users based on the continent they connect from.`,
    `Latency routing to both Regions so users always reach the Region with the lowest network latency.`,
    `Multivalue answer routing with up to eight healthy records for both Regions.`,
  ],
  answer: 0,
  explain: `**Tóm tắt:** Active-passive DR, toàn bộ traffic đến primary nếu khỏe, tự chuyển sang standby chỉ khi primary hỏng → Route 53 failover routing.

### Vì sao A đúng
- **Failover routing** là mô hình chủ động-dự phòng (active-passive): Route 53 chạy **health check** trên primary. Khi primary khỏe mạnh, toàn bộ trafic về bản ghi PRIMARY; khi primary unhealthy, Route 53 tự động chuyển trafic sang bản ghi SECONDARY (standby ở ap-southeast-2). Đúng mô hình DR chuẩn và tự động.

### Vì sao các phương án khác sai
- **B:** Geolocation routing chia trafic theo lục địa/quốc gia người dùng kết nối (ví dụ châu Á sang một Region), không failover theo khỏe mạnh của primary.
- **C:** Latency routing gửi người dùng đến Region có độ trễ mạng thấp nhất (active-active theo hiệu năng), không đảm bảo ưu tiên primary và không phải failover khi primary hỏng nhưng latency vẫn thấp.
- **D:** Multivalue answer trả về tới 8 bản ghi khỏe mạnh, dùng cho cân bằng tải đơn giản, không phải mô hình DR active-passive.

> Exam tip: Mất Region chính, tự chuyển sang dự phòng khi chính hỏng, toàn bộ traffic trước đó đến chính → Route 53 failover routing (PRIMARY/SECONDARY + health check).`,
  services: ['Amazon Route 53'],
  refs: [{ type: 'doc', title: 'Route 53 health checks and DNS failover', url: 'https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/dns-failover.html' }],
},
{
  id: 'sap-323', exam: 'sap-c02', domain: 'sap-d2',
  q: `A company has a critical three-tier web application in a single Region. Management requires a Recovery Point Objective (RPO) under 5 minutes and a Recovery Time Objective (RTO) under 1 hour, while keeping disaster recovery costs as low as possible. Which disaster recovery strategy should the company choose?`,
  options: [
    `Backup and restore: nightly Amazon EBS snapshots and Amazon RDS automated backups, then restore EC2 and RDS in a second Region after a disaster.`,
    `Pilot light: replicate critical data (for example, databases) to a second Region and keep a minimal version of the core system ready to scale out when needed.`,
    `Warm standby: run a scaled-down copy of the full application in a second Region at all times.`,
    `Multi-site active-active: run the full application in both Regions and split traffic by DNS.`,
  ],
  answer: 1,
  explain: `**Tóm tắt:** RPO dưới 5 phút, RTO dưới 1 giờ, chi phí DR thấp nhất → chiến lược pilot light.

### Vì sao B đúng
- Ba chục chiến lược DR phổ biến (từ rẻ/nhẹ đến đắt/nhanh): **backup & restore**, **pilot light**, **warm standby**, **multi-site active-active**.
- **Backup & restore** (A): snapshot đêm, RPO đến 24 giờ, restore sau sự cố → không đáp ứng RPO dưới 5 phút.
- **Pilot light** (B): giữ "nhọn nến cháy nhỏ" — dữ liệu quan trọng (cơ sở dữ liệu) replicate liên tục sang Region thứ hai, chỉ chạy phiên bản tối thiểu của hệ thống (ví dụ 1 database, ít EC2). Khi sự cố, scale lên hệ thống từ nhọn nến này → RPO giây-phút, RTO vài giờ, chi phí thấp vì phần lớn thành phần không chạy toàn thời gian. Đáp ứng RPO <5 phút, RTO <1 giờ, chi phí thấp nhất trong các đáp án thỏa mãn RPO/RTO.
- **Warm standby** (C): chạy phiên bản thu nhỏ của toàn bộ hệ thống ngay -> RTO nhanh hơn nhưng đắt hơn pilot light.
- **Multi-site active-active** (D): chạy toàn bộ hệ thống ở cả 2 Region, chi phí cao nhất.

> Exam tip: RPO/RTO ngắn nhưng chi phí thấp nhất → pilot light (dữ liệu replicate liên tục, chỉ chạy core tối thiểu, scale khi sự cố). Backup & restore RPO quá dài (24 giờ).`,
  services: ['Amazon EC2', 'Amazon RDS', 'AWS Backup'],
  refs: [{ type: 'doc', title: 'Disaster Recovery of Workloads on AWS', url: 'https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-workloads-on-aws.html' }],
},
{
  id: 'sap-324', exam: 'sap-c02', domain: 'sap-d3',
  q: `A company uses AWS Backup to protect Amazon RDS databases and Amazon EFS file systems. The compliance team requires monthly backups to be retained for 7 years in a low-cost storage tier, while daily backups are kept for 30 days in the primary Region. The company also wants monthly backups copied to a second Region automatically. Which configuration meets these requirements? (Choose two.)`,
  options: [
    `One AWS Backup plan containing both a daily rule (30-day retention) and a monthly rule (7-year retention, transition to cold storage).`,
    `A cross-Region copy job in the same plan that copies monthly recovery points to the second Region.`,
    `One backup plan with only a monthly 7-year rule and manual snapshot copy each month.`,
    `Amazon Data Lifecycle Manager (DLM) with cross-Region copy and 7-year retention.`,
    `Amazon S3 Lifecycle rules on the S3 bucket that stores AWS Backup data, deleting objects after 7 years.`,
  ],
  answer: [0, 1],
  multi: true,
  explain: `**Tóm tắt:** AWS Backup, hàng ngày 30 ngày, hàng tháng 7 năm lưu trữ rẻ, sao chép hàng tháng sang Region 2 tự động → 1 Backup plan có 2 quy tắc lifecycle + cross-Region copy job cho quy tắc hàng tháng.

### Vì sao A, B đúng
- **A:** Một AWS Backup plan chứa cả quy tắc hàng ngày (giữ 30 ngày) và quy tắc hàng tháng (giữ 7 năm, chuyển sang cold storage - tầng lưu trữ rẻ nhất của AWS Backup) → tự động theo lịch, không cần can thiệp thủ công.
- **B:** Cross-Region copy job trong cùng plan sao chép các recovery point hàng tháng sang Region thứ hai tự động → đáp ứng "copied to a second Region automatically".

### Vì sao các phương án khác sai
- **C:** Chỉ quy tắc hàng tháng + sao chép thủ công mỗi tháng → không tự động, và thiếu bản sao hàng ngày 30 ngày.
- **D:** Amazon DLM chỉ quản lý chu AWS EBS snapshot, không quản lý sao lưu RDS/EFS qua AWS Backup, và không có chế độ giữ dữ liệu bất biến như Vault Lock.
- **E:** Dữ liệu lưu trữ của AWS Backup được dịch vụ quản lý; không nên áp dụng S3 Lifecycle trực tiếp lên bucket chứa bản sao lưu (có thể làm hỏng quản lý bản sao lưu của AWS Backup).

> Exam tip: Giữ theo lịch khác nhau (ngày/tháng) + lưu trữ rẻ + sao chép Region khác → 1 AWS Backup plan có nhiều quy tắc lifecycle + cross-Region copy job.`,
  services: ['AWS Backup', 'Amazon RDS', 'Amazon EFS'],
  refs: [{ type: 'doc', title: 'What is AWS Backup?', url: 'https://docs.aws.amazon.com/aws-backup/latest/devguide/whatisbackup.html' }],
},
{
  id: 'sap-325', exam: 'sap-c02', domain: 'sap-d2',
  q: `A company runs its application behind Application Load Balancers in two Regions. The company wants two static anycast IP addresses that clients can use permanently, and if the primary Region becomes unhealthy, traffic must shift to the secondary Region within seconds. Which service meets these requirements?`,
  options: [
    `Amazon Route 53 failover routing with alias records pointing to the two ALBs.`,
    `AWS Global Accelerator with two static anycast IP addresses, endpoints in both Regions, and health checks with regional failover.`,
    `Amazon CloudFront with origin failover to a second origin ALB.`,
    `An AWS Network Load Balancer in each Region connected by VPC peering.`,
  ],
  answer: 1,
  explain: `**Tóm tắt:** 2 IP anycast tĩnh dùng vĩnh viễn, failover cấp Region trong vài giây khi primary hỏng → AWS Global Accelerator.

### Vì sao B đúng
- **AWS Global Accelerator** cung cấp **hai địa chỉ IP anycast tĩnh** (anycast = nhiều địa điểm trên mạng AWS quảng bá cùng một IP, trafic tự động tuyến đến điểm gần nhất/khỏe nhất). Khách dùng 2 IP này vĩnh viễn. Bạn gán endpoint là ALB ở 2 Region và bật health check theo Region → khi primary Region unhealthy, Global Accelerator chuyển trafic sang Region thứ hai trong vài giây, IP khách không đổi.

### Vì sao các phương án khác sai
- **A:** Route 53 failover routing cũng chuyển khi primary hỏng, nhưng dựa trên DNS (phải chờ TTL của bản ghi hết hạn), thường chậm hơn mức "trong vài giây", và không cung cấp IP anycast tĩnh cho khách.
- **C:** CloudFront origin failover là cho nội dung web qua CloudFront, không phải cung cấp 2 IP anycast toàn cầu cho ứng dụng nói chung.
- **D:** Network Load Balancer ở mỗi Region kết nối bằng VPC peering không cung cấp IP anycast toàn cầu và không có failover tự động cấp Region như Global Accelerator.

> Exam tip: IP anycast tĩnh dùng vĩnh viễn + failover cấp Region trong giây → AWS Global Accelerator. Route 53 failover chậm hơn (DNS TTL) và không có IP anycast tĩnh.`,
  services: ['AWS Global Accelerator', 'Application Load Balancer', 'Amazon Route 53'],
  refs: [{ type: 'doc', title: 'What is AWS Global Accelerator?', url: 'https://docs.aws.amazon.com/global-accelerator/latest/dg/what-is-global-accelerator.html' }],
},
{
  id: 'sap-326', exam: 'sap-c02', domain: 'sap-d3',
  q: `A company configures S3 Cross-Region Replication (CRR) between a source bucket in us-east-1 and a destination bucket in eu-west-1 owned by a different AWS account. Objects must be replicated, and deletions in the source bucket must NOT create delete markers in the destination bucket. Which two requirements must be met for CRR to work correctly in this setup? (Choose two.)`,
  options: [
    `Versioning must be enabled on both the source bucket and the destination bucket.`,
    `The destination bucket policy must grant the source account access, and replication must use owner override so the destination bucket owner owns the replicas.`,
    `Delete marker replication must be enabled so that deletes appear in the destination bucket.`,
    `Objects must use S3 Object Lock compliance mode in both buckets.`,
    `A replication rule must exist only on the destination bucket, pointing back to the source.`,
  ],
  answer: [0, 1],
  multi: true,
  explain: `**Tóm tắt:** CRR giữa 2 bucket thuộc 2 account khác nhau, sao chép đối tượng, xóa ở source KHÔNG tạo delete marker ở destination → versioning cả 2 + bucket policy destination cấp quyền source + owner override.

### Vì sao A, B đúng
- **A:** CRR yêu cầu **versioning bật trên cả source và destination bucket**. Không có versioning thì CRR không hoạt động.
- **B (khác account):** Bucket policy của destination phải cấp quyền cho source account (ví dụ s3:ReplicateObject), và bật **owner override** để bản sao (replica) thuộc về chủ sở hữu destination bucket — nếu không source account có thể không đọc được bản sao replicas.

### Vì sao các phương án khác sai
- **C:** Mặc định CRR **không replicate delete markers** (xóa ở source không tạo delete marker ở destination) — đúng yêu cầu đề, không cần bật thêm. Bật thêm thì ngược yêu cầu.
- **D:** S3 Object Lock không bắt buộc cho CRR.
- **E:** Quy tắc replication đặt trên **source bucket** (không phải destination), trỏ về destination.

> Exam tip: CRR cần versioning cả 2 bucket. Khác account → destination bucket policy cấp quyền source + owner override. Xóa source không tạo delete marker ở destination theo mặc định.`,
  services: ['Amazon S3', 'S3 Cross-Region Replication'],
  refs: [{ type: 'doc', title: 'Cross-Region Replication (CRR)', url: 'https://docs.aws.amazon.com/AmazonS3/latest/userguide/CRR.html' }],
},
{
  id: 'sap-327', exam: 'sap-c02', domain: 'sap-d3',
  q: `A company runs a Java application on Amazon EC2 instances and is gradually migrating workloads to AWS Lambda. The company wants to commit to a consistent hourly spend (for example, $10 per hour) for 1 year and apply the discount to both EC2 and Lambda usage as the mix shifts. Which Savings Plans offering should the company choose?`,
  options: [
    `EC2 Instance Savings Plans with a specific instance family, Region, and Availability Zone commitment.`,
    `Compute Savings Plans with a dollar-per-hour commitment for 1 year.`,
    `EC2 Reserved Instances plus On-Demand pricing for AWS Lambda.`,
    `EC2 Instance Savings Plans that convert to AWS Lambda automatically after migration.`,
  ],
  answer: 1,
  explain: `**Tóm tắt:** Cam kết chi tiêu cố định theo giờ ($10/giờ) trong 1 năm, giảm giá áp dụng vừa EC2 vừa Lambda khi tỷ lệ chuyển đổi thay đổi → Compute Savings Plans.

### Vì sao B đúng
- **Compute Savings Plans** = cam kết chi tiêu theo số tiền mỗi giờ (vd $10/giờ) trong 1 hoặc 3 năm. Giảm giá tự động áp dụng cho **Amazon EC2** (bất kỳ họ instance, AZ, tenancy, hệ điều hành), **AWS Lambda** và **AWS Fargate**. Khi công ty chuyển dần workload từ EC2 sang Lambda, khoản cam kết vẫn được áp dụng, không cần đổi gói hay cấu hình lại. Đúng "apply the discount to both EC2 and Lambda usage as the mix shifts".

### Vì sao các phương án khác sai
- **A:** EC2 Instance Savings Plans chỉ giảm cho EC2, và gán chặt vào một họ instance, Region (+ tuỳ chọn AZ). Không áp dụng cho Lambda, và không linh hoạt khi đổi họ instance.
- **C:** EC2 Reserved Instances chỉ cho EC2; Lambda vẫn tính theo On-Demand (đắt), không có giảm giá chung.
- **D:** Không có cơ chế tự động chuyển EC2 Instance Savings Plans thành giảm giá cho AWS Lambda.

> Exam tip: Giảm giá cùng lúc cho EC2 và Lambda, cam kết theo giờ, linh hoạt khi đổi loại instance/dịch vụ → Compute Savings Plans. EC2 Instance SP chỉ cho EC2 cố định họ instance.`,
  services: ['AWS Compute Savings Plans', 'AWS Lambda', 'Amazon EC2'],
  refs: [{ type: 'doc', title: 'What are Savings Plans?', url: 'https://docs.aws.amazon.com/savingsplans/latest/userguide/what-is-savings-plans.html' }],
},
{
  id: 'sap-328', exam: 'sap-c02', domain: 'sap-d3',
  q: `A company has private subnets that access Amazon S3 through a NAT gateway. The NAT gateway is generating significant hourly charges and data-processing fees. The company wants to reduce cost with the LEAST architectural change while keeping traffic private (not over the public internet). Which change should the company make?`,
  options: [
    `Add a gateway VPC endpoint for Amazon S3 to the private subnet route tables and route Amazon S3 traffic through it; keep the NAT gateway for other internet traffic.`,
    `Replace the NAT gateway with an internet gateway and attach public IP addresses to the private instances.`,
    `Create an AWS PrivateLink interface endpoint for Amazon S3 and update the application SDK endpoint.`,
    `Move all Amazon S3 traffic to an AWS Direct Connect connection.`,
  ],
  answer: 0,
  explain: `**Tóm tắt:** Private subnet truy cập S3 qua NAT gateway (tốn phí giờ + phí xử lý dữ liệu), muốn giảm chi phí, ít thay đổi kiến trúc, lưu lượng riêng (không qua internet công khai) → gateway VPC endpoint cho Amazon S3.

### Vì sao A đúng
- **Gateway VPC endpoint** (dành cho Amazon S3 và DynamoDB) là **miễn phí** (không tính phí giờ, không tính phí xử lý dữ liệu). Thêm route trong route table của private subnet (prefix list của S3 → gateway endpoint), trafic đến S3 đi qua mạng riêng của AWS (không rời mạng AWS, không qua internet công khai) và **không qua NAT gateway** → không còn phí NAT cho trafic S3. NAT gateway chỉ giữ lại cho trafic internet khác. Không đổi mã ứng dụng, thay đổi kiến trúc nhỏ nhất.

### Vì sao các phương án khác sai
- **B:** Thay NAT gateway bằng internet gateway và gán public IP cho instances = lộ instances ra internet công khai (kém bảo mật) và không phải cách giảm phí NAT cho S3 đúng nghĩa.
- **C:** PrivateLink interface endpoint cho S3 cũng có nhưng tính phí theo giờ (đắt hơn gateway endpoint miễn phí) và cần cập nhật endpoint SDK ứng dụng.
- **D:** AWS Direct Connect là kết nối dedicated từ trung tâm dữ liệu đến AWS, chi phí cao và phức tạp, quá mức cần thiết cho yêu cầu này.

> Exam tip: Trafic private subnet đến S3/DynamoDB không cần NAT gateway → gateway VPC endpoint miễn phí, lưu lượng không rời mạng AWS. NAT gateway chỉ giữ lại cho trafic internet khác.`,
  services: ['Amazon VPC', 'AWS NAT Gateway', 'Amazon S3'],
  refs: [{ type: 'doc', title: 'Gateway VPC endpoints', url: 'https://docs.aws.amazon.com/vpc/latest/userguide/vpc-gateway-endpoints.html' }],
},
{
  id: 'sap-329', exam: 'sap-c02', domain: 'sap-d2',
  q: `A company runs nightly AWS Batch jobs that process thousands of independent Java workloads. Jobs can be interrupted and restarted, and the company wants to minimize compute cost. Which configuration should the company use for the Batch compute environment?`,
  options: [
    `On-Demand instances with the BEST_FIT allocation strategy.`,
    `Spot instances with the SPOT_CAPACITY_OPTIMIZED allocation strategy.`,
    `Reserved Instances with a 1-year All Upfront payment.`,
    `Spot instances using a single fixed instance type to maximize capacity.`,
  ],
  answer: 1,
  explain: `**Tóm tắt:** AWS Batch jobs đêm, hàng nghìn workload Java độc lập, chịu gián đoạn và khởi lại được, muốn giảm chi phí compute tối đa → Spot instances + SPOT_CAPACITY_OPTIMIZED.

### Vì sao B đúng
- **Spot Instance** là dung lượng EC2 thừa mà AWS cho thuê với giá giảm lên đến 90% so với On-Demand, nhưng AWS có thể thu hồi (reclaim) với thông báo 2 phút. Phù hợp workload chịu gián đoạn, có thể khởi lại (batch, xử lý ngân hàng, render).
- **AWS Batch compute environment** dùng Spot + allocation strategy **SPOT_CAPACITY_OPTIMIZED**: tự chọn tổ hợp loại instance và Availability Zone có dung lượng Spot tốt nhất (cân bằng giá và khả dụng) → giảm chi phí tối đa và giảm nguy cơ bị gián đoạn. Đúng workload batchNightly, độc lập, khởi lại được.

### Vì sao các phương án khác sai
- **A:** On-Demand đắt nhất, không tận dụng giá rẻ của Spot.
- **C:** Reserved Instances yêu cầu cam kết 1 năm, không linh hoạt cho workload chỉ chạy vào ban đêm.
- **D:** Một loại instance cố định dễ bị thiếu dung lượng Spot (không đủ khả năng), dẫn đến job không chạy được.

> Exam tip: Workload chịu gián đoạn, khởi lại được, muốn giảm chi phí EC2 tối đa → Spot + SPOT_CAPACITY_OPTIMIZED. Không chọn 1 loại instance cố định.`,
  services: ['AWS Batch', 'Amazon EC2 Spot'],
  refs: [{ type: 'doc', title: 'What is AWS Batch?', url: 'https://docs.aws.amazon.com/batch/latest/userguide/what-is-batch.html' }],
},
{
  id: 'sap-330', exam: 'sap-c02', domain: 'sap-d1',
  q: `A platform team wants developers in many AWS accounts to launch only approved, pre-configured products (for example, a VPC with security baselines, or an Amazon RDS database with encryption). Developers must not be able to change the underlying AWS CloudFormation templates. Which service meets these requirements?`,
  options: [
    `AWS Service Catalog portfolios and products shared with the accounts through AWS Resource Access Manager (RAM).`,
    `AWS Control Tower guardrails that deny unapproved services.`,
    `AWS Systems Manager Automation documents run by developers.`,
    `AWS CloudFormation StackSets deployed from the management account.`,
  ],
  answer: 0,
  explain: `**Tóm tắt:** Developers nhiều account chỉ khởi động sản phẩm đã phê duyệt (VPC có baseline bảo mật, RDS mã hóa), không được sửa template CloudFormation đằng sau → AWS Service Catalog.

### Vì sao A đúng
- **AWS Service Catalog** là "công viên dịch vụ": quản trị viên đóng gói các sản phẩm đã duyệt (template CloudFormation đã cấu hình an toàn) vào **portfolio**, chia sẻ portfolio cho các tài khoản qua **AWS Resource Access Manager (RAM)**. Developers khởi động sản phẩm qua giao diện Service Catalog, không thấy và không thể sửa template CloudFormation bên trong. Đúng yêu cầu "chỉ khởi động sản phẩm được phê duyệt, không đổi template".

### Vì sao các phương án khác sai
- **B:** AWS Control Tower guardrails (SCP) cấm các hành động chưa được phê duyệt ở cấp tổ chức, không phải danh mục sản phẩm cho developers tự khởi động.
- **C:** AWS Systems Manager Automation dùng để chạy tác vụ vận hành (ví dụ vá, sao chép), không quản lý danh mục sản phẩm được phê duyệt.
- **D:** AWS CloudFormation StackSets triển khai stack tới nhiều tài khoản từ phía quản trị, không phải mô hình self-service cho developers chọn sản phẩm đã duyệt.

> Exam tip: Danh mục sản phẩm đã phê duyệt, self-service cho nhiều account, không sửa template → AWS Service Catalog chia sẻ qua AWS RAM.`,
  services: ['AWS Service Catalog', 'AWS Resource Access Manager', 'AWS Control Tower'],
  refs: [{ type: 'doc', title: 'What is AWS Service Catalog?', url: 'https://docs.aws.amazon.com/servicecatalog/latest/adminguide/what-is-servicecatalog.html' }],
},
{
  id: 'sap-331', exam: 'sap-c02', domain: 'sap-d3',
  q: `A company wants finance teams to build self-service dashboards showing AWS spending by service, linked account, and usage type, with data refreshed daily. The company wants the LEAST effort to collect and visualize detailed billing data. Which combination meets these requirements? (Choose two.)`,
  options: [
    `Enable AWS Cost and Usage Report (CUR) to deliver detailed billing reports to an Amazon S3 bucket.`,
    `Visualize the CUR data with Amazon QuickSight (using Amazon Athena or SPICE).`,
    `Use AWS Budgets alerts and send emails to the finance team.`,
    `Open the Cost Explorer console and export CSV reports manually every day.`,
    `Use Amazon CloudWatch AWS/Usage metrics to chart spending per account.`,
  ],
  answer: [0, 1],
  multi: true,
  explain: `**Tóm tắt:** Tài chính tự build dashboard chi phí AWS theo dịch vụ, tài khoản liên kết, loại sử dụng, refresh hàng ngày, ít vận hành nhất → AWS Cost and Usage Report (CUR) vào S3 + Amazon QuickSight.

### Vì sao A, B đúng
- **A (AWS CUR):** Báo cáo chi phí và sử dụng chi tiết nhất của AWS, gửi hàng ngày vào Amazon S3, chứa từng dòng sử dụng theo dịch vụ, tài khoản liên kết (linked account), loại sử dụng (usage type). Là nguồn dữ liệu chi tiết để phân tích chi phí.
- **B (Amazon QuickSight):** Dịch vụ dashboard tự phục vụ: kết nối dữ liệu CUR qua Amazon Athena (truy vấn trực tiếp S3) hoặc SPICE (bộ nhớ đệm nhanh), nhóm tài chính tự builds biểu đồ lọc theo dịch vụ/tài khoản/loại sử dụng, refresh dữ liệu hàng ngày. Ít vận hành nhất vì không phải xuất CSV thủ công.

### Vì sao các phương án khác sai
- **C:** AWS Budgets chỉ gửi cảnh báo (alert) khi chi tiêu vượt ngưỡng qua email, không xây dựng dashboard chi tiết.
- **D:** Cost Explorer xuất CSV thủ công mỗi ngày = tốn công, không tự động hóa, không phải self-service dashboard.
- **E:** CloudWatch AWS/Usage là số đo dùng lượng dịch vụ (ví dụ số lượng bucket S3), không phải chi tiêu theo đơn vị tiền chi tiết cho tài chính.

> Exam tip: Dashboard chi phí chi tiết, tự phục vụ, refresh hàng ngày, ít vận hành → CUR gửi S3 + QuickSight (Athena/SPICE). Budgets chỉ cảnh báo, Cost Explorer xuất thủ công.`,
  services: ['AWS Cost and Usage Report', 'Amazon QuickSight', 'Amazon Athena'],
  refs: [{ type: 'doc', title: 'What is AWS Cost and Usage Report?', url: 'https://docs.aws.amazon.com/cur/latest/userguide/what-is-cur.html' }],
},
{
  id: 'sap-332', exam: 'sap-c02', domain: 'sap-d3',
  q: `A company has 2,000 Amazon S3 buckets across many accounts and wants to find buckets with incomplete multipart uploads, non-current versions, and missing encryption, grouped by account and prefix, to reduce storage cost. Which S3 feature should the company use?`,
  options: [
    `Amazon S3 Storage Lens with advanced metrics, account and prefix groups, dashboards, and cost-optimization insights.`,
    `Amazon S3 Inventory reports delivered to a single bucket, analyzed with Amazon Athena.`,
    `Amazon Macie to classify sensitive data in all buckets.`,
    `AWS Cost and Usage Report filtered by S3 usage type.`,
  ],
  answer: 0,
  explain: `**Tóm tắt:** 2,000 bucket S3 nhiều account, tìm bucket có tải lên chưa hoàn thành (incomplete multipart uploads), phiên bản không hiện tại (non-current versions), thiếu mã hóa, nhóm theo account và prefix, giảm chi phí lưu trữ → Amazon S3 Storage Lens.

### Vì sao A đúng
- **Amazon S3 Storage Lens** là bảng điều khiển quản lý lưu trữ cho toàn tổ chức: đo số lượng đối tượng, dung lượng, số yêu cầu. **Advanced metrics** thêm chi tiết chi phí tối ưu: tải lên chưa hoàn thành, phiên bản không hiện tại, đối tượng chưa mã hóa... **Buckets/prefix groups** và nhóm theo account giúp chia báo cáo theo đơn vị doanh nghiệp. Có insight giảm chi phí (ví dụ chuyển sang S3 Intelligent-Tiering). Đúng mọi yêu cầu trong đề.

### Vì sao các phương án khác sai
- **B:** S3 Inventory liệt kê chi tiết từng đối tượng ra file rồi phân tích bằng Athena — nặng nề, không phải bảng điều khiển tổng quan và không nhóm dễ dàng theo account/prefix để giảm chi phí nhanh.
- **C:** Amazon Macie dùng để phát hiện dữ liệu nhạy cảm (an ninh thông tin), không tập trung vào chi phí lưu trữ hay các vấn đề multipart/phiên bản.
- **D:** AWS Cost and Usage Report cho chi phí tổng thể theo dịch vụ, không rõ rãi đến mức từng bucket/prefix và không liệt kê tải lên chưa hoàn thành hay thiếu mã hóa.

> Exam tip: Tổng quan storage toàn tổ chức, tìm multipart upload chưa xong/phiên bản cũ/thiếu mã hóa, nhóm theo account và prefix → S3 Storage Lens advanced metrics.`,
  services: ['Amazon S3 Storage Lens', 'Amazon S3 Inventory', 'Amazon Macie'],
  refs: [{ type: 'doc', title: 'Amazon S3 Storage Lens', url: 'https://docs.aws.amazon.com/AmazonS3/latest/userguide/storage-lens.html' }],
},
{
  id: 'sap-333', exam: 'sap-c02', domain: 'sap-d3',
  q: `A company has petabytes of Amazon S3 objects with unknown or changing access patterns. The company wants to reduce storage cost automatically without writing lifecycle rules and without paying to retrieve objects before checking access patterns. Which two options help the company achieve this? (Choose two.)`,
  options: [
    `S3 Intelligent-Tiering, which automatically moves objects between access tiers based on changing access patterns.`,
    `S3 Lifecycle rules that transition all objects to S3 Glacier Deep Archive after 30 days regardless of access pattern.`,
    `S3 Standard for all objects to avoid retrieval fees.`,
    `S3 Intelligent-Tiering automatic archiving tiers (Archive Access and Deep Archive Access) for rarely accessed data.`,
    `Amazon S3 Glacier Instant Retrieval for all new uploads.`,
  ],
  answer: [0, 3],
  multi: true,
  explain: `**Tóm tắt:** Petabyte đối tượng S3, mẫu truy cập không biết trước hoặc thay đổi, giảm chi phí tự động, không viết quy tắc lifecycle, không trả phí lấy đối tượng trước khi kiểm tra → S3 Intelligent-Tiering.

### Vì sao A, D đúng
- **A:** **S3 Intelligent-Tiering** tự động di chuyển đối tượng giữa các tầng truy cập (Frequent Access, Infrequent Access, Instant Access, Archive Access, Deep Archive Access) khi mẫu truy cập thay đổi, không cần quy tắc lifecycle thủ công, và **không có phí lấy đối tượng** (chỉ phí giám sát nhỏ cho mỗi đối tượng). Đúng mẫu truy cập không biết trước/thay đổi.
- **D:** Archive Access và Deep Archive Access là tùy chọn lưu trữ tự động trong Intelligent-Tiering cho dữ liệu hiếm khi truy cập, chi phí lưu trữ thấp hơn S3 Glacier và không tính phí lấy đối tượng khi truy cập ngẫu nhiên.

### Vì sao các phương án khác sai
- **B:** S3 Lifecycle chuyển **tất cả** đối tượng về Glacier Deep Archive sau 30 ngày bất kể mẫu truy cập — dữ liệu nóng vẫn bị chuyển, sai yêu cầu.
- **C:** S3 Standard cho tất cả đối tượng = đắt nhất, không tiết kiệm chi phí.
- **E:** S3 Glacier Instant Retrieval cho tất cả upload mới = phí lưu và phí lấy cao nếu dữ liệu được truy cập thường xuyên.

> Exam tip: Mẫu truy cập không biết trước/thay đổi, giảm chi phí tự động, không viết lifecycle, không phí lấy đối tượng → S3 Intelligent-Tiering (có thể thêm Archive Access/Deep Archive Access).`,
  services: ['Amazon S3 Intelligent-Tiering', 'Amazon S3 Glacier', 'Amazon S3 Lifecycle'],
  refs: [{ type: 'doc', title: 'S3 Intelligent-Tiering', url: 'https://docs.aws.amazon.com/AmazonS3/latest/userguide/intelligent-tiering.html' }],
},
{
  id: 'sap-334', exam: 'sap-c02', domain: 'sap-d3',
  q: `A company wants to reduce Amazon EC2 costs for workloads that can tolerate interruptions. Which two workloads are suitable for Spot Instances? (Choose two.)`,
  options: [
    `Nightly batch report generation that can be restarted if an instance is reclaimed by AWS.`,
    `A production Amazon RDS primary database with Multi-AZ.`,
    `Development and test environments used only during office hours.`,
    `A single-instance legacy application with local state that cannot be recreated.`,
    `A cache layer that must provide sub-millisecond latency with no interruption.`,
  ],
  answer: [0, 2],
  multi: true,
  explain: `**Tóm tắt:** Giảm chi phí EC2 cho workload chịu gián đoạn → Spot Instance phù hợp batch đêm có thể khởi lại và môi trường phát triển/thử nghiệm giờ làm việc.

### Vì sao A, C đúng
- **Spot Instance** là dung lượng EC2 thừa giá rẻ (tối đa 90% so với On-Demand) nhưng AWS có thể thu hồi với thông báo 2 phút. Phù hợp workload chịu gián đoạn, không giữ trạng thái quan trọng, có thể khởi lại:
  - **A:** Báo cáo batch ban đêm — nếu instance bị thu hồi, job chạy lại được.
  - **C:** Môi trường phát triển và kiểm tra chỉ dùng trong giờ làm việc — tắt được không ảnh hưởng sản xuất.

### Vì sao các phương án khác sai
- **B:** Amazon RDS primary database sản xuất cần sẵn sàng cao và giữ trạng thái, không thể bị thu hồi bất ngờ.
- **D:** Ứng dụng di động (legacy) một instance lưu trạng thái cục bộ không thể tái tạo → mất dữ liệu khi Spot bị thu hồi.
- **E:** Lớp cache yêu cầu độ trễ dưới mili giây và không gián đoạn không nên dùng Spot cho node chính (nên dùng On-Demand hoặc thiết kế cẩn thận với node lưu trạng thái).

> Exam tip: Spot Instance cho batch đêm khởi lại được và dev/test giờ làm việc. Không dùng cho cơ sở dữ liệu sản xuất, ứng dụng giữ trạng thái không tái tạo, hoặc cache không gián đoạn.`,
  services: ['Amazon EC2 Spot', 'Amazon RDS'],
  refs: [{ type: 'doc', title: 'Spot Instances', url: 'https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/using-spot-instances.html' }],
},
{
  id: 'sap-335', exam: 'sap-c02', domain: 'sap-d2',
  q: `A company can commit to $5 per hour for Compute Savings Plans for 1 year. It can pay All Upfront, Partial Upfront, or No Upfront. The company wants the lowest effective hourly rate and can pay the full term upfront. Which payment option should the company choose?`,
  options: [
    `No Upfront: pay monthly with no upfront payment; the lowest effective rate among the three options.`,
    `All Upfront: pay the entire term upfront; the lowest effective rate but requires capital upfront.`,
    `Partial Upfront: pay part upfront and the rest monthly; a middle option.`,
    `Convertible Reserved Instances: exchangeable for other instance families.`,
  ],
  answer: 1,
  explain: `**Tóm tắt:** Compute Savings Plans $5/giờ trong 1 năm, muốn mức chi phí hiệu quả thấp nhất và có thể trả toàn bộ trước → All Upfront.

### Vì sao B đúng
- Compute Savings Plans có 3 cách thanh toán:
  - **No Upfront:** không trả trước, trả hàng tháng → mức giảm nhẹ nhất trong ba lựa chọn.
  - **Partial Upfront:** trả một phần trước, phần còn lại hàng tháng → mức giảm trung bình.
  - **All Upfront:** trả toàn bộ khoản cam kết ngay đầu kỳ → **mức giảm lớn nhất** (chi phí hiệu quả thấp nhất), nhưng cần vốn trước.
- Đề yêu cầu mức giảm lớn nhất và có thể trả toàn bộ trước → All Upfront.

### Vì sao các phương án khác sai
- **A:** No Upfront không đòi hỏi vốn nhưng mức giảm kém hơn All Upfront (việc "lowest effective rate" trong phương án này sai sự thật).
- **C:** Partial Upfront là mức trung bình, không phải thấp nhất.
- **D:** Convertible Reserved Instances là loại RI (đổi được loại instance), không phải Savings Plans, và không áp dụng cho AWS Lambda.

> Exam tip: Muốn mức giảm lớn nhất và có thể trả toàn bộ đầu kỳ → All Upfront. Không muốn vốn trước → No Upfront (mức giảm kém hơn).`,
  services: ['AWS Compute Savings Plans', 'AWS Convertible Reserved Instances'],
  refs: [{ type: 'doc', title: 'What are Savings Plans?', url: 'https://docs.aws.amazon.com/savingsplans/latest/userguide/what-is-savings-plans.html' }],
},
{
  id: 'sap-336', exam: 'sap-c02', domain: 'sap-d3',
  q: `A company has hundreds of Amazon EC2 instances and AWS Lambda functions running for months. The finance team wants to reduce compute cost without changing application code, based on actual utilization history. Which AWS service should the company use?`,
  options: [
    `AWS Compute Optimizer, which analyzes utilization history and recommends instance types, Lambda memory sizes, and Savings Plans.`,
    `Amazon CloudWatch alarms to stop instances manually at night.`,
    `AWS Trusted Advisor service limits (quota) checks.`,
    `Amazon EC2 Auto Scaling with target tracking.`,
  ],
  answer: 0,
  explain: `**Tóm tắt:** Trăm EC2 instances và Lambda chạy nhiều tháng, muốn giảm chi phí compute không đổi mã, dựa trên lịch sử sử dụng thực tế → AWS Compute Optimizer.

### Vì sao A đúng
- **AWS Compute Optimizer** phân tích lịch sử sử dụng (CPU, bộ nhớ của EC2; thời gian chạy, bộ nhớ của Lambda) và khuyên loại instance, kích thước bộ nhớ Lambda, và khuyến nghị Savings Plans để giảm chi phí mà không cần đổi mã ứng dụng (ví dụ thay instance quá lớn bằng loại nhỏ hơn, giảm bộ nhớ Lambda quá lớn).

### Vì sao các phương án khác sai
- **B:** CloudWatch alarm chỉ cảnh báo, cần can thiệp thủ công (xoá instance vào buổi tối) và không khuyên loại instance thích hợp.
- **C:** AWS Trusted Advisor kiểm tra hạn mức dịch vụ (quota), an ninh, chi phí tổng quát, không phân tích lịch sử sử dụng chi tiết để gợi ý loại instance.
- **D:** EC2 Auto Scaling target tracking điều chỉnh số lượng instances theo tỷ lệ CPU, không gợi ý giảm loại instance để tiết kiệm chi phí.

> Exam tip: Giảm chi phí compute không đổi mã, dựa trên lịch sử sử dụng thực tế (EC2, Lambda, EBS, ECS, RDS) → AWS Compute Optimizer.`,
  services: ['AWS Compute Optimizer', 'Amazon EC2', 'AWS Lambda'],
  refs: [{ type: 'doc', title: 'What is AWS Compute Optimizer?', url: 'https://docs.aws.amazon.com/compute-optimizer/latest/ug/what-is-compute-optimizer.html' }],
},
{
  id: 'sap-337', exam: 'sap-c02', domain: 'sap-d2',
  q: `A company's Java application on Amazon EC2 takes 5 minutes to bootstrap after launch, so Auto Scaling is too slow during traffic spikes. The company wants new instances to serve traffic within seconds, and before any instance is terminated during scale-in, connections must be drained. Which combination meets these requirements? (Choose two.)`,
  options: [
    `An Auto Scaling warm pool of pre-initialized (stopped) instances that can be launched within seconds.`,
    `Increase the Auto Scaling group maximum size so instances are always running.`,
    `A terminating lifecycle hook that puts instance termination on hold to drain connections before shutdown.`,
    `Use a launch configuration with user data scripts that run every hour.`,
    `Enable detailed monitoring (1-minute metrics) on the Auto Scaling group.`,
  ],
  answer: [0, 2],
  multi: true,
  explain: `**Tóm tắt:** Ứng dụng Java bootstrap 5 phút, Auto Scaling chậm khi tăng tải, muốn instance phục vụ trong giây, và thoát kết nối trước khi chấm dứt instance khi scale-in → warm pool + terminating lifecycle hook.

### Vì sao A, C đúng
- **A (Warm pool):** Nhóm các EC2 đã được khởi tạo trước (trạng thái Stopped). Khi Auto Scaling cần thêm sức mạnh, khởi động instance từ warm pool trong vài giây (không phải đợi bootstrap 5 phút) → giảm thời gian scale-out, phục vụ trafic trong giây.
- **C (Terminating lifecycle hook):** Khi scale-in, Auto Scaling treo quá trình chấm dứt instance (trạng thái Terminating:Wait), cho phép script hoặc hook đóng kết nối, flush cache, rồi mới hoàn tất terminate → thoát kết nối an toàn, không làm gián đoạn khách hàng.

### Vì sao các phương án khác sai
- **B:** Tăng maximum size = chạy nhiều instance idle luôn, tốn tiền và không giải quyết vấn đề bootstrap 5 phút khi thực sự cần scale.
- **D:** User data chạy mỗi giờ không liên quan đến khởi tạo nhanh hoặc thoát kết nối khi scale-in.
- **E:** Detailed monitoring chỉ đo lường thường xuyên hơn (1 phút), không làm khởi động instance nhanh hơn.

> Exam tip: Muốn instance sẵn sàng trong giây khi tăng tải → warm pool (instance đã init, trạng thái Stopped). Muốn thoát kết nối trước khi chấm dứt khi scale-in → terminating lifecycle hook (Terminating:Wait).`,
  services: ['Amazon EC2 Auto Scaling'],
  refs: [{ type: 'doc', title: 'Warm pools for Amazon EC2 Auto Scaling', url: 'https://docs.aws.amazon.com/autoscaling/ec2/userguide/warm-pools.html' }],
},
{
  id: 'sap-338', exam: 'sap-c02', domain: 'sap-d2',
  q: `A company uses AWS Step Functions to orchestrate an order process that includes a manual approval step by an external system. The external system may take days to respond, and the workflow must wait for the approval result before continuing. Which Step Functions feature should the company use?`,
  options: [
    `A task with the callback pattern (.waitForTaskToken): the workflow generates a task token, waits for the external system to call SendTaskSuccess with the token, then continues.`,
    `A Wait state with a fixed timer of 3 days, followed by a Choice state.`,
    `A Map state with concurrency set to 1 to process approvals one by one.`,
    `Two parallel branches, one for approval and one for the next step, racing to finish first.`,
  ],
  answer: 0,
  explain: `**Tóm tắt:** Step Functions, bước duyệt manos của hệ thống bên ngoài có thể mất vài ngày, workflow phải chờ kết quả duyệt trước khi tiếp tục → callback pattern (.waitForTaskToken).

### Vì sao A đúng
- **Callback pattern (.waitForTaskToken):** Task tạo một mã thông báo (task token) gửi đến hệ thống bên ngoài, rồi workflow **treo chờ** (wait) mà không tiêu thụ thời gian chạy workflow (Step Functions Standard có thể chạy lên đến 1 năm). Khi hệ thống bên ngoài duyệt xong, nó gọi **SendTaskSuccess** (hoặc SendTaskFailure) kèm token, workflow tiếp tục. Phù hợp chờ nhiều ngày mà không bị timeout chặt chẽ.

### Vì sao các phương án khác sai
- **B:** Wait state với timer cố định 3 ngày = chờ cố định, không biết hệ thống bên ngoài duyệt khi nào (có thể sớm hơn hoặc muộn hơn 3 ngày).
- **C:** Map state dùng để lặp qua danh sách các mục, không phải chờ sự kiện duyệt từ bên ngoài.
- **D:** Hai nhánh parallel đua nhau không đảm bảo chờ kết quả duyệt xong trước khi tiếp tục bước kế tiếp.

> Exam tip: Chờ sự kiện bên ngoài (duyệt, chamada API bên ngoài) có thể mất nhiều ngày → Step Functions callback pattern (.waitForTaskToken) + SendTaskSuccess/SendTaskFailure.`,
  services: ['AWS Step Functions'],
  refs: [{ type: 'doc', title: 'What is AWS Step Functions?', url: 'https://docs.aws.amazon.com/step-functions/latest/dg/welcome.html' }],
},
{
  id: 'sap-339', exam: 'sap-c02', domain: 'sap-d4',
  q: `A company has an AWS Lambda function that processes large files and regularly exceeds the 15-minute Lambda timeout. The company wants to move the workload to a serverless container platform that can run for hours, triggered on a schedule. Which combination meets these requirements? (Choose two.)`,
  options: [
    `Run the workload as an Amazon ECS task on AWS Fargate (serverless containers, no EC2 to manage).`,
    `Use Amazon EventBridge (scheduled rule) to start the ECS task on a schedule.`,
    `Increase the Lambda timeout to 2 hours in the function configuration.`,
    `Run the workload on Amazon EC2 instances in an Auto Scaling group.`,
    `Use AWS Batch with On-Demand instances only.`,
  ],
  answer: [0, 1],
  multi: true,
  explain: `**Tóm tắt:** Lambda hàm xử lý file lớn thường vượt quá thời gian chờ 15 phút, muốn dịch vụ container serverless chạy được nhiều giờ, kích hoạt theo lịch → Amazon ECS trên AWS Fargate + Amazon EventBridge scheduled rule.

### Vì sao A, B đúng
- **A:** Lambda có giới hạn thời gian chạy tối đa **15 phút (900 giây)**, không thể cấu hình lên 2 giờ. **Amazon ECS trên AWS Fargate** là nền tảng container serverless (không quản lý EC2), task có thể chạy trong nhiều giờ (giới hạn khác, phụ thuộc task), phù hợp xử lý file lớn.
- **B:** Amazon EventBridge scheduled rule kích hoạt task ECS theo lịch (ví dụ mỗi ngày, mỗi giờ) mà không cần quay polls hay quản lý server.

### Vì sao các phương án khác sai
- **C:** Lambda timeout không thể tăng lên 2 giờ (giới hạn cứng 15 phút).
- **D:** EC2 Auto Scaling yêu cầu quản lý server (không phải serverless) và nhiều vận hành hơn.
- **E:** AWS Batch On-Demand only chạy được nhưng không tận dụng chi phí thấp và không phải nền tảng container serverless theo nghĩa trong đề.

> Exam tip: Lambda vượt quá 1 phút 15 giây (15 phút) và chạy theo lịch → ECS Fargate (serverless container, chạy nhiều giờ) + EventBridge scheduled rule.`,
  services: ['AWS Lambda', 'Amazon ECS', 'AWS Fargate', 'Amazon EventBridge'],
  refs: [{ type: 'doc', title: 'What is AWS Lambda?', url: 'https://docs.aws.amazon.com/lambda/latest/dg/welcome.html' }],
},
{
  id: 'sap-340', exam: 'sap-c02', domain: 'sap-d2',
  q: `A company runs microservices on Amazon ECS Fargate. Services must discover each other without hard-coding IP addresses, and traffic between services must be encrypted with mutual TLS (mTLS) using certificates from a private certificate authority the company controls. Which combination should the company use?`,
  options: [
    `Amazon ECS Service Connect for service discovery and traffic management, with AWS Certificate Manager (ACM) Private CA issuing private certificates for mTLS between tasks.`,
    `Amazon Route 53 private hosted zones for service discovery and AWS Certificate Manager public certificates for TLS.`,
    `A transit gateway with VPC peering and IPsec tunnels between every pair of services.`,
    `An Application Load Balancer in front of every service with public certificates.`,
  ],
  answer: 0,
  explain: `**Tóm tắt:** Microservice ECS Fargate, khám phá dịch vụ không hard-code IP, traffic giữa dịch vụ mã hóa mTLS bằng chứng chỉ từ private CA do công ty kiểm soát → ECS Service Connect + ACM Private CA.

### Vì sao A đúng
- **Amazon ECS Service Connect:** khám phá dịch vụ (service discovery) và quản lý traffic trong ECS. Mỗi dịch vụ có một tên trong tenancy, client gọi bằng tên, ECS tự phân giải và điều phối (load balancing, retry, circuit breaker) mà không cần hard-coding địa chỉ IP.
- **AWS Certificate Manager (ACM) Private CA:** thẩm dự chứng chỉ riêng (private certificate authority) do công ty kiểm soát, cấp chứng chỉ riêng cho mTLS (hai bên chứng thực lẫn nhau) giữa các tasks → mã hóa và xác thực danh tính dịch vụ.

### Vì sao các phương án khác sai
- **B:** Route 53 private hosted zone chỉ giải quyết DNS nội bộ, không quản lý traffic hay cấp chứng chỉ mTLS. ACM công khai là chứng chỉ công cộng (truy cập từ internet), không dùng cho mTLS nội bộ do công ty kiểm soát.
- **C:** Transit gateway + VPC peering + IPsec tunnel từng cặp dịch vụ quá phức tạp, không phải service discovery.
- **D:** ALB trước mỗi dịch vụ với chứng chỉ công khai = thiết kế sai cho microservice nội bộ, không giải quyết khám phá dịch vụ giữa các task.

> Exam tip: Khám phá dịch vụ + quản lý traffic trong ECS → ECS Service Connect. mTLS với chứng chỉ riêng do công ty kiểm soát → ACM Private CA.`,
  services: ['Amazon ECS', 'AWS Fargate', 'AWS Certificate Manager Private CA'],
  refs: [{ type: 'doc', title: 'Amazon ECS Service Connect', url: 'https://docs.aws.amazon.com/AmazonECS/latest/developerguide/service-connect.html' }],
},
{
  id: 'sap-341', exam: 'sap-c02', domain: 'sap-d2',
  q: `A company stores container images in Amazon ECR and wants images scanned for vulnerabilities automatically, with results available across multiple AWS Regions and accounts. The company also wants to use Amazon Inspector enhanced scanning. Which two steps meet these requirements? (Choose two.)`,
  options: [
    `Configure Amazon ECR registry replication rules to copy images from the source Region to destination Regions and accounts.`,
    `Enable Amazon Inspector enhanced scanning, which includes Amazon ECR image scanning (SBOM and vulnerability findings).`,
    `Push the same image manually to every Region with the Docker CLI.`,
    `Use Amazon EC2 Systems Manager Patch Manager to patch container images.`,
    `Store images in Amazon S3 and scan them with Amazon Macie.`,
  ],
  answer: [0, 1],
  multi: true,
  explain: `**Tóm tắt:** Hình ảnh container trong Amazon ECR, quét lỗ hổng tự động, kết quả có sẵn nhiều Region và account, dùng Amazon Inspector enhanced scanning → ECR replication + Inspector enhanced scanning.

### Vì sao A, B đúng
- **A (Amazon ECR registry replication):** Sao chép hình ảnh (container images) tự động từ Registry nguồn sang các Region và account đích qua quy tắc replication → hình ảnh có sẵn gần nơi triển khai, hỗ trợ multi-Region và multi-account.
- **B (Amazon Inspector enhanced scanning):** Quét đánh giá bảo mật bao gồm **quét hình ảnh Amazon ECR** (tìm lỗ hổng vulnerabilities, tạo SBOM - danh sách thành phần phần mềm), đưa ra kết quả quét quản trị trung tâm.

### Vì sao các phương án khác sai
- **C:** Đẩy thủ công cùng một hình ảnh qua Docker CLI đến mọi Region = tốn công, không tự động, dễ sai.
- **D:** Systems Manager Patch Manager dùng để vá hệ điều hành EC2, không quét lỗ hổng hình ảnh container.
- **E:** Lưu hình ảnh trong Amazon S3 và quét bằng Amazon Macie = lưu trữ và phân loại dữ liệu nhạy cảm, không phải quét lỗ hổng hình ảnh container.

> Exam tip: Hình ảnh container có sẵn nhiều Region/account → Amazon ECR replication. Quét lỗ hổng hình ảnh ECR (SBOM, vulnerabilities) → Amazon Inspector enhanced scanning.`,
  services: ['Amazon ECR', 'Amazon Inspector'],
  refs: [{ type: 'doc', title: 'What is Amazon ECR?', url: 'https://docs.aws.amazon.com/AmazonECR/latest/userguide/what-is-ecr.html' }],
},
{
  id: 'sap-342', exam: 'sap-c02', domain: 'sap-d2',
  q: `A company deploys a Java application on Amazon ECS using AWS CodeDeploy. The company wants to shift traffic gradually (for example, 10% first, then the rest after 5 minutes) and automatically roll back if errors increase. Which combination meets these requirements? (Choose two.)`,
  options: [
    `Use a CodeDeploy blue/green deployment with a canary deployment configuration (for example, Canary10Percent5Minutes).`,
    `Attach a CloudWatch alarm on the Errors metric and enable automatic rollback on alarm in the deployment group.`,
    `Use an in-place deployment so the same instances are updated one by one.`,
    `Create a second ECS cluster and switch the Application Load Balancer manually when ready.`,
    `Use AWS Elastic Beanstalk with immutable deployment instead of CodeDeploy.`,
  ],
  answer: [0, 1],
  multi: true,
  explain: `**Tóm tắt:** Triển khai Java trên ECS qua CodeDeploy, chuyển dần trafic (10% đầu, rồi phần còn lại sau 5 phút), tự động quay lại nếu lỗi tăng → blue/green canary + automatic rollback on CloudWatch alarm.

### Vì sao A, B đúng
- **A (CodeDeploy blue/green + canary):** Chạy phiên bản mới (green) song song với phiên bản cũ (blue), chuyển dần trafic qua cấu hình canary (ví dụ Canary10Percent5Minutes: chuyển 10% đầu, đợi 5 phút, chuyển phần còn lại) → giảm rủi ro và quay lại nhanh nếu cần.
- **B (Automatic rollback on alarm):** Gắn CloudWatch alarm (ví dụ metric Errors, 5xx) vào nhóm triển khai (deployment group); khi cảnh báo bật, CodeDeploy tự động chuyển trafic về phiên bản cũ → khôi phục nhanh mà không can thiệp thủ công.

### Vì sao các phương án khác sai
- **C:** In-place deployment cập nhật trên cùng các instance, có downtime và quay lại chậm hơn.
- **D:** Tạo cluster thứ hai và chuyển ALB bằng tay = chậm, dễ sai, không tự động.
- **E:** AWS Elastic Beanstalk immutable deployment là dịch vụ khác, không phải CodeDeploy.

> Exam tip: Triển khai dần (10% sau đó phần còn lại) + tự động quay lại khi lỗi tăng → CodeDeploy blue/green canary (Canary10Percent5Minutes) + automatic rollback trên CloudWatch alarm.`,
  services: ['AWS CodeDeploy', 'Amazon ECS', 'Amazon CloudWatch'],
  refs: [{ type: 'doc', title: 'What is AWS CodeDeploy?', url: 'https://docs.aws.amazon.com/codedeploy/latest/userguide/welcome.html' }],
},
{
  id: 'sap-343', exam: 'sap-c02', domain: 'sap-d2',
  q: `A company uses AWS CloudFormation StackSets to deploy a standard logging bucket to 50 accounts through AWS Organizations. The company wants to prevent accidental deletion of the stack and to detect when resources in an account have been changed outside CloudFormation. Which combination meets these requirements? (Choose two.)`,
  options: [
    `Enable termination protection on the stack instances so they cannot be deleted accidentally.`,
    `Run drift detection on the StackSet/stack instances to find resources changed outside CloudFormation.`,
    `Use AWS Config conformance packs instead of CloudFormation.`,
    `Disable the CloudFormation service role so accounts cannot modify stacks.`,
    `Create an SCP that allows cloudformation:DeleteStack for all accounts.`,
  ],
  answer: [0, 1],
  multi: true,
  explain: `**Tóm tắt:** CloudFormation StackSets triển khai bucket log chuẩn cho 50 account qua AWS Organizations, ngăn xoá vô tình stack và phát hiện tài nguyên bị thay đổi bên ngoài CloudFormation → termination protection + drift detection.

### Vì sao A, B đúng
- **A (Termination protection):** Bật bảo vệ chấm dứt trên các stack instance → ngăn stack bị xoá vô tình qua console hay API.
- **B (Drift detection):** Phát hiện sai lệch (drift) so sánh cấu hình thực tế của tài nguyên với template CloudFormation, tìm tài nguyên bị thay đổi bên ngoài CloudFormation (ví dụ admin sửa tay bucket policy) và báo cáo sai lệch.

### Vì sao các phương án khác sai
- **C:** AWS Config conformance packs kiểm tra quy tắc cấu hình, không thay thế CloudFormation cho việc triển khai stack.
- **D:** Vô hiệu hóa service role = hỏng quá trình triển khai, không phải cách bảo vệ stack.
- **E:** SCP cho phép cloudformation:DeleteStack = ngược lại yêu cầu (cần ngăn xoá, không cho phép xoá).

> Exam tip: Ngăn xoá stack vô tình → termination protection trên stack instances. Phát hiện tài nguyên thay đổi bên ngoài CloudFormation → drift detection.`,
  services: ['AWS CloudFormation StackSets', 'AWS Organizations'],
  refs: [{ type: 'doc', title: 'StackSets', url: 'https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/what-is-cfnstacksets.html' }],
},
{
  id: 'sap-344', exam: 'sap-c02', domain: 'sap-d4',
  q: `A company defines infrastructure with the AWS Cloud Development Kit (CDK) in Python. The team wants to automatically verify that every synthesized AWS::S3::Bucket template has block public access enabled, using the same test runner they use for application code. Which approach meets these requirements?`,
  options: [
    `Write unit tests with pytest using the CDK assertions library (for example, Template.hasResourceProperties with BlockPublicAccess).`,
    `Deploy the stack to a test account and check the bucket manually in the console.`,
    `Use AWS CloudFormation drift detection after every cdk deploy.`,
    `Write a Python script that parses the cdk synth output with regular expressions.`,
  ],
  answer: 0,
  explain: `**Tóm tắt:** CDK Python định nghĩa hạ tầng, muốn kiểm tra tự động mọi template AWS::S3::Bucket tổng hợp có bật chặn truy cập công khai (BlockPublicAccess), dùng cùng test runner với mã ứng dụng → CDK assertions + pytest.

### Vì sao A đúng
- **AWS CDK (Python):** Định nghĩa hạ tầng bằng code, {{cdk synth}} tổng hợp thành template CloudFormation. Thư viện **CDK Assertions** cho phép viết kiểm thử đơn vị (unit test): kiểm tra template tổng hợp có chứa resource AWS::S3::Bucket với thuộc tính BlockPublicAccess chính xác. Chạy bằng **pytest** — cùng test runner nhóm đã dùng cho mã ứng dụng → kiểm tra tự động trong CI/CD trước khi triển khai.

### Vì sao các phương án khác sai
- **B:** Triển khai thử sang tài khoản test rồi kiểm tay console = chậm, không tự động, chỉ kiểm tra sau khi đã triển khai.
- **C:** Drift detection phát hiện thay đổi sau khi triển khai, không kiểm tra template trước khi triển khai.
- **D:** Regex phân tích đầu ra cdk synth dễ hỏng và không dùng API assertions chính thức của CDK.

> Exam tip: Kiểm tra template CDK trước khi triển khai (resource, thuộc tính) → CDK Assertions + pytest (hoặc Jest cho TypeScript/Java).`,
  services: ['AWS Cloud Development Kit (CDK)', 'AWS CloudFormation'],
  refs: [{ type: 'doc', title: 'AWS CDK', url: 'https://docs.aws.amazon.com/cdk/latest/home.html' }],
},
{
  id: 'sap-345', exam: 'sap-c02', domain: 'sap-d3',
  q: `A company has a Java AWS Lambda function invoked rarely, and users complain about slow first response (cold start) after long idle periods. The company wants to keep instances initialized and ready to respond immediately without provisioning EC2 servers. Which feature should the company use?`,
  options: [
    `Lambda provisioned concurrency, which keeps a specified number of execution environments initialized and ready to respond immediately.`,
    `Increase the Lambda memory setting so the function starts faster.`,
    `Use Amazon API Gateway caching to return cached responses for all requests.`,
    `Move the function to Amazon EC2 with Auto Scaling so instances are always running.`,
  ],
  answer: 0,
  explain: `**Tóm tắt:** Lambda Java được gọi hiếm, phản hồi đầu tiên chậm (cold start) sau thời gian nghỉ dài, muốn giữ môi trường thực thi sẵn sàng phản hồi ngay mà không quản lý EC2 → Lambda provisioned concurrency.

### Vì sao A đúng
- **Lambda provisioned concurrency:** Giữ sẵn số lượng môi trường thực thi (execution environment) đã được khởi tạo (đã chạy code khởi tạo) nên khi có yêu cầu, phản hồi ngay lập tức, không bị cold start. Phù hợp ứng dụng nhạy cảm độ trễ được gọi hiếm.

### Vì sao các phương án khác sai
- **B:** Tăng bộ nhớ Lambda cũng tăng CPU tương ứng nhưng không loại bỏ hoàn toàn cold start (vẫn phải khởi tạo môi trường khi không có môi trường sẵn sàng).
- **C:** Amazon API Gateway caching chỉ trả lời những yêu cầu trùng vào cache, không giải quyết cold start của hàm cho các yêu cầu khác.
- **D:** Di chuyển sang EC2 Auto Scaling = quản lý server, chi phí và vận hành cao hơn Lambda, trái yêu cầu "không provisioning EC2 servers".

> Exam tip: Hàm gọi hiếm nhưng cần phản hồi đầu tiên ngay lập tức (không cold start) → Lambda provisioned concurrency.`,
  services: ['AWS Lambda', 'Amazon API Gateway'],
  refs: [{ type: 'doc', title: 'What is AWS Lambda?', url: 'https://docs.aws.amazon.com/lambda/latest/dg/welcome.html' }],
},
{
  id: 'sap-346', exam: 'sap-c02', domain: 'sap-d2',
  q: `A company runs a batch workload on Amazon ECS Fargate that can tolerate interruptions and wants to reduce compute cost. Which capacity provider should the company use for the Fargate tasks?`,
  options: [
    `Fargate Spot, which runs tasks on spare Fargate capacity at a lower price and can be interrupted by AWS.`,
    `Fargate On-Demand with Reserved Instances.`,
    `EC2 Spot Instances in an Auto Scaling group managed by the company.`,
    `AWS Lambda with provisioned concurrency.`,
  ],
  answer: 0,
  explain: `**Tóm tắt:** Tác vụ batch trên Amazon ECS Fargate chịu gián đoạn, muốn giảm chi phí compute → Fargate Spot.

### Vì sao A đúng
- **Fargate Spot:** Chạy các tác vụ (tasks) Fargate trên dung lượng Fargate thừa với giá thấp hơn so với Fargate On-Demand, nhưng AWS có thể thu hồi (interrupt) tác vụ. Phù hợp workload batch chịu gián đoạn.

### Vì sao các phương án khác sai
- **B:** Fargate không có Reserved Instances (RI là của EC2, không áp dụng Fargate On-Demand).
- **C:** EC2 Spot Instances trong Auto Scaling group do công ty quản lý = quản lý EC2 và Auto Scaling (không phải Fargate, nhiều vận hành hơn).
- **D:** AWS Lambda là mô hình khác (sự kiện, thời gian chạy tối đa 15 phút), không phải chạy tác vụ Fargate.

> Exam tip: Tác vụ Fargate chịu gián đoạn, muốn giảm chi phí → Fargate Spot.`,
  services: ['AWS Fargate', 'Amazon ECS'],
  refs: [{ type: 'doc', title: 'What is Amazon ECS?', url: 'https://docs.aws.amazon.com/AmazonECS/latest/developerguide/Welcome.html' }],
},
{
  id: 'sap-347', exam: 'sap-c02', domain: 'sap-d2',
  q: `A company runs Amazon EC2 instances in an IPv6-only subnet. The instances need to initiate outbound connections to the internet over IPv6, but the internet must not be able to initiate connections to the instances. Which VPC component should the company use?`,
  options: [
    `An egress-only internet gateway, with a route from the IPv6-only subnet to the gateway for ::/0.`,
    `A NAT gateway with IPv6 translation enabled.`,
    `An internet gateway attached to the VPC with public IPv6 addresses on the instances.`,
    `AWS PrivateLink with an interface endpoint for the internet.`,
  ],
  answer: 0,
  explain: `**Tóm tắt:** EC2 trong subnet chỉ IPv6, instances khởi động kết nối ra internet qua IPv6, nhưng internet không được khởi động kết nối vào instances → egress-only internet gateway.

### Vì sao A đúng
- **Egress-only internet gateway** là cổng internet chỉ cho xuôi (egress-only): instances trong VPC có thể khởi động kết nối ra internet qua IPv6, nhưng internet **không thể khởi tạo kết nối vào** instances (stateful, chỉ cho phản hồi của kết nối đã khởi tạo từ bên trong). Thêm route ::/0 (tất cả lưu lượng IPv6) trong route table của subnet chỉ IPv6 trỏ tới egress-only internet gateway. Đúng mọi yêu cầu.

### Vì sao các phương án khác sai
- **B:** NAT gateway là cho IPv4 (không có NAT gateway cho IPv6 trong trường hợp này).
- **C:** Internet gateway + địa chỉ IPv6 công khai trên instances = cho phép internet khởi tạo kết nối vào instances, vi phạm yêu cầu bảo mật.
- **D:** AWS PrivateLink dùng để kết nối dịch vụ riêng, không phải cổng ra internet chung cho toàn bộ subnet.

> Exam tip: Subnet chỉ IPv6, khởi động kết nối ra internet qua IPv6, không cho internet kết nối vào → egress-only internet gateway + route ::/0.`,
  services: ['Amazon VPC'],
  refs: [{ type: 'doc', title: 'IPv6 addresses and your VPC', url: 'https://docs.aws.amazon.com/vpc/latest/userguide/vpc-ipv6.html' }],
},
{
  id: 'sap-348', exam: 'sap-c02', domain: 'sap-d1',
  q: `A company has two VPCs with overlapping CIDR blocks in different AWS accounts and wants an application in one VPC to call a service in the other VPC over private networking. VPC peering is not possible because the CIDR blocks overlap. Which solution meets these requirements?`,
  options: [
    `AWS PrivateLink: expose the service as a VPC endpoint service in the provider VPC and connect through an interface VPC endpoint in the consumer VPC.`,
    `Create a transit gateway and attach both VPCs, relying on transitive routing.`,
    `Use a VPC peering connection and change the CIDR blocks of both VPCs.`,
    `Use AWS Site-to-Site VPN between the two VPCs over the public internet.`,
  ],
  answer: 0,
  explain: `**Tóm tắt:** 2 VPC có CIDR trùng nhau ở 2 account khác nhau, ứng dụng ở VPC này gọi dịch vụ ở VPC kia qua mạng riêng, VPC peering không thể vì CIDR trùng → AWS PrivateLink.

### Vì sao A đúng
- **AWS PrivateLink:** Phía cung cấp dịch vụ exposes service thành một **VPC endpoint service** (phía sau Network Load Balancer hoặc Gateway Load Balancer) trong VPC cung cấp. Phía tiêu dùng tạo một **interface VPC endpoint** trong VPC của mình. Trafic đi qua mạng riêng của AWS (không qua internet công khai) và **không yêu cầu CIDR không trùng**. Đúng trường hợp CIDR trùng.

### Vì sao các phương án khác sai
- **B:** Transit gateway cũng yêu cầu các VPC attach có CIDR không trùng để routing hoạt động (tương tự VPC peering về vấn đề trùng CIDR).
- **C:** VPC peering không hỗ trợ hai VPC có CIDR trùng, và thay đổi CIDR VPC phải tái tạo tài nguyên, rất tốn công.
- **D:** AWS Site-to-Site VPN qua internet công khai không phải private networking và thiết lập phức tạp hơn.

> Exam tip: Kết nối dịch vụ riêng giữa 2 VPC, CIDR trùng, không qua internet công khai → AWS PrivateLink (interface VPC endpoint). VPC peering và Transit Gateway không dùng được khi CIDR trùng.`,
  services: ['AWS PrivateLink', 'Amazon VPC'],
  refs: [{ type: 'doc', title: 'What is AWS PrivateLink?', url: 'https://docs.aws.amazon.com/vpc/latest/privatelink/what-is-privatelink.html' }],
},
{
  id: 'sap-349', exam: 'sap-c02', domain: 'sap-d2',
  q: `A company runs Amazon EC2 instances in a private subnet with no NAT gateway. The instances must access Amazon DynamoDB privately, and the company wants to restrict which DynamoDB actions and principals can be used through the connection. Which combination meets these requirements? (Choose two.)`,
  options: [
    `Create a gateway VPC endpoint for DynamoDB and add a route in the private subnet route table to the endpoint.`,
    `Attach an endpoint policy to the gateway endpoint that allows only the required DynamoDB actions and principals.`,
    `Create an AWS PrivateLink interface endpoint for DynamoDB and update the application SDK endpoint.`,
    `Attach a NAT gateway to the private subnet and route all DynamoDB traffic through it.`,
    `Use an Amazon VPC VPN connection to DynamoDB.`,
  ],
  answer: [0, 1],
  multi: true,
  explain: `**Tóm tắt:** EC2 trong private subnet không có NAT gateway, truy cập DynamoDB riêng, muốn giới hạn hành động DynamoDB và principal được dùng qua kết nối → gateway VPC endpoint cho DynamoDB + endpoint policy.

### Vì sao A, B đúng
- **A (Gateway VPC endpoint):** Dành cho Amazon S3 và DynamoDB, **miễn phí**. Thêm route trong route table của private subnet (prefix list của DynamoDB → endpoint). Instances trong private subnet gọi DynamoDB qua mạng riêng của AWS, không cần NAT gateway, không qua internet công khai.
- **B (Endpoint policy):** Chính sách gắn vào gateway endpoint, chỉ cho phép các hành động DynamoDB cần thiết (ví dụ dynamodb:PutItem, dynamodb:GetItem) và principal (role/user) được phép thông qua endpoint → kiểm soát chi tiết quyền.

### Vì sao các phương án khác sai
- **C:** PrivateLink interface endpoint cho DynamoDB có thể dùng nhưng tính phí theo giờ (đắt hơn gateway endpoint miễn phí) và cần cập nhật endpoint SDK — không phải lựa chọn giảm chi phí nhất.
- **D:** NAT gateway có phí theo giờ và phí xử lý dữ liệu, và không giới hạn hành động DynamoDB.
- **E:** Không có Amazon VPC VPN connection đến DynamoDB (DynamoDB không có endpoint VPN).

> Exam tip: Private subnet truy cập DynamoDB không cần NAT gateway → gateway VPC endpoint (miễn phí, lưu lượng không rời mạng AWS). Giới hạn hành động/principal qua kết nối → endpoint policy.`,
  services: ['Amazon DynamoDB', 'Amazon VPC'],
  refs: [{ type: 'doc', title: 'VPC endpoints for DynamoDB', url: 'https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/VPCEndpoints.html' }],
},
{
  id: 'sap-350', exam: 'sap-c02', domain: 'sap-d2',
  q: `A company serves a global web application through Amazon CloudFront and wants to block common web exploits (for example, SQL injection and cross-site scripting) at the edge, with rules managed centrally across many AWS accounts. Which combination meets these requirements? (Choose two.)`,
  options: [
    `Associate an AWS WAF web ACL with the CloudFront distribution to filter requests at edge locations.`,
    `Use AWS Firewall Manager to centrally create and manage WAF rules across the AWS accounts in the organization.`,
    `Use AWS Shield Standard alone to filter SQL injection and cross-site scripting.`,
    `Create network ACLs in every VPC to filter HTTP traffic.`,
    `Use Amazon Route 53 Resolver DNS Firewall to block web exploits.`,
  ],
  answer: [0, 1],
  multi: true,
  explain: `**Tóm tắt:** Ứng dụng web toàn cầu qua Amazon CloudFront, chặn lỗ hổng web phổ biến (SQL injection, cross-site scripting) ở vị trí phía trước (edge), quy tắc quản trị tập trung nhiều account → AWS WAF trên CloudFront + AWS Firewall Manager.

### Vì sao A, B đúng
- **A (AWS WAF):** Tường lửa ứng dụng web kiểm tra HTTP/HTTPS tại các edge location của CloudFront, chặn SQL injection (SQLi), cross-site scripting (XSS), bot... qua web ACL (danh sách quy tắc) gắn vào CloudFront distribution. Yêu cầu xấu bị chặn ở phía trước mạng trước khi đến origin.
- **B (AWS Firewall Manager):** Quản trị bảo mật tập trung trong AWS Organizations: tạo WAF rule group một lần, áp dụng cho nhiều tài khoản và nhiều CloudFront distribution/ALB → nhất quán, giảm vận hành. Đúng "rules managed centrally across many AWS accounts".

### Vì sao các phương án khác sai
- **C:** AWS Shield Standard bảo vệ DDoS tầng 3/4 tự động, không lọc SQL injection hay cross-site scripting (đó là vai trò của AWS WAF).
- **D:** Network ACL lọc cấp subnet (tầng IP/cổng), không kiểm tra nội dung HTTP (SQLi/XSS).
- **E:** Route 53 Resolver DNS Firewall lọc truy vấn DNS dựa trên tên miền, không kiểm tra các lỗ hổng web HTTP.

> Exam tip: Chặn SQL injection/XSS ở edge của CloudFront → AWS WAF web ACL. Quản trị quy tắc WAF tập trung nhiều account → AWS Firewall Manager.`,
  services: ['Amazon CloudFront', 'AWS WAF', 'AWS Firewall Manager'],
  refs: [{ type: 'doc', title: 'What is AWS WAF?', url: 'https://docs.aws.amazon.com/waf/latest/developerguide/waf-chapter.html' }],
},
{
  id: 'sap-351', exam: 'sap-c02', domain: 'sap-d3',
  q: `A company has an application in Amazon VPC that calls an on-premises database over AWS Direct Connect. Users report slow database responses, and the network team needs to find whether the problem is network latency or packet loss between the VPC and the on-premises endpoint. Which service should the company use?`,
  options: [
    `Amazon CloudWatch Network Flow Monitor to monitor network performance (latency, packet loss) between VPC resources and on-premises endpoints.`,
    `Amazon CloudWatch Logs with VPC Flow Logs to see accepted and rejected packets.`,
    `Amazon CloudWatch Synthetics canaries to call the database endpoint repeatedly.`,
    `AWS X-Ray to trace database queries inside the application code.`,
  ],
  answer: 0,
  explain: `**Tóm tắt:** Ứng dụng trong VPC gọi cơ sở dữ liệu on-premises qua AWS Direct Connect, phản hồi chậm, nhóm mạng cần biết vấn đề là độ trễ mạng hay mất gói giữa VPC và endpoint on-premises → Amazon CloudWatch Network Flow Monitor.

### Vì sao A đúng
- **Amazon CloudWatch Network Flow Monitor:** Dịch vụ theo dõi hiệu năng mạng. Tạo network flow monitor, đo độ trễ (latency), mất gói (packet loss), throughput giữa tài nguyên trong VPC (EC2, Load Balancer...) và endpoint on-premises hoặc internet qua Direct Connect/VPN → định vị vấn đề là mạng hay ứng dụng.

### Vì sao các phương án khác sai
- **B:** VPC Flow Logs ghi nhận thông tin lưu lượng IP vào/ra giao diện mạng (chấp nhận/từ chối), không đo độ trễ hay mất gói chi tiết theo luồng.
- **C:** CloudWatch Synthetics canaries gọi endpoint ứng dụng (HTTP) từ bên ngoài vào, không đo mạng từ VPC đến on-premises.
- **D:** AWS X-Ray theo dõi yêu cầu bên trong mã ứng dụng (gọi cơ sở dữ liệu, gọi dịch vụ), không đo độ trễ tầng mạng dưới ứng dụng.

> Exam tip: Đo độ trễ và mất gói giữa VPC và endpoint on-premises/internet → Amazon CloudWatch Network Flow Monitor. VPC Flow Logs chỉ chờ chấp nhận/từ chối gói, không đo latency.`,
  services: ['Amazon CloudWatch', 'AWS Direct Connect'],
  refs: [{ type: 'doc', title: 'What is Amazon CloudWatch?', url: 'https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/what-is-cloudwatch.html' }],
},
{
  id: 'sap-352', exam: 'sap-c02', domain: 'sap-d3',
  q: `A company runs Amazon ECS clusters in multiple AWS accounts and wants centralized observability: container CPU/memory metrics and logs in a single monitoring account, with the ability to view dashboards across accounts. Which combination meets these requirements? (Choose two.)`,
  options: [
    `Enable Amazon ECS Container Insights in each account to collect container-level CPU, memory, and logs into CloudWatch.`,
    `Use CloudWatch cross-account observability: link the source accounts to a central monitoring account and view metrics and logs across accounts.`,
    `Use AWS CloudTrail to record container CPU and memory metrics.`,
    `Install the CloudWatch agent on every container instance to send metrics to a single S3 bucket.`,
    `Use Amazon Managed Service for Prometheus without Container Insights.`,
  ],
  answer: [0, 1],
  multi: true,
  explain: `**Tóm tắt:** Nhiều cluster ECS trên nhiều account, muốn quan sát tập trung: metrics/ logs cấp container (CPU, bộ nhớ) trong 1 account giám sát, xem dashboard xuyên các account → Container Insights + CloudWatch cross-account observability.

### Vì sao A, B đúng
- **A (Amazon ECS Container Insights):** Thu thập metrics cấp container (CPU, bộ nhớ) và logs từ ECS/EKS vào Amazon CloudWatch → thấy từng container tiêu thụ bao nhiêu tài nguyên.
- **B (CloudWatch cross-account observability):** Kết nối (link) các tài khoản nguồn vào một tài khoản giám sát trung tâm → xem metrics, logs, dashboard xuyên các tài khoản mà không cần đăng nhập từng tài khoản → tập trung vận hành.

### Vì sao các phương án khác sai
- **C:** AWS CloudTrail ghi sự kiện API (ai làm gì, khi nào), không thu thập metrics CPU/bộ nhớ của container.
- **D:** Cài CloudWatch agent trên mỗi instance gửi lên 1 bucket S3 đơn lẻ = phức tạp, không phải mô hình cross-account chuẩn (và task Fargate không cài agent được).
- **E:** Amazon Managed Service for Prometheus có thể thu thập metrics nhưng không phải giải pháp tích hợp sẵn của ECS như Container Insights.

> Exam tip: Metrics/logs cấp container (CPU, bộ nhớ) ECS/EKS → Container Insights. Xem qua nhiều account trong 1 account giám sát → CloudWatch cross-account observability.`,
  services: ['Amazon ECS', 'Amazon CloudWatch'],
  refs: [{ type: 'doc', title: 'Container Insights', url: 'https://docs.aws.amazon.com/AmazonECS/latest/developerguide/container-insights.html' }],
},
{
  id: 'sap-353', exam: 'sap-c02', domain: 'sap-d3',
  q: `A company uses Amazon CloudWatch and wants an alarm that goes off only when both conditions are true at the same time: (1) EC2 usage is approaching the service quota, and (2) the error rate alarm is active. Which combination meets these requirements? (Choose two.)`,
  options: [
    `Create a metric math expression with the SERVICE_QUOTA() function on the AWS/Usage namespace to get the service quota value, and alarm on the ratio of usage to quota.`,
    `Create a CloudWatch composite alarm with the AND operator so it enters ALARM state only when both child alarms are in ALARM state.`,
    `Create a single standard CloudWatch alarm on the EC2 CPU utilization metric.`,
    `Use AWS Budgets to send an email when usage approaches the quota.`,
    `Use Amazon EventBridge to react to every API call and evaluate conditions manually.`,
  ],
  answer: [0, 1],
  multi: true,
  explain: `**Tóm tắt:** Cảnh báo chỉ bật khi CẢ 2 điều kiện đồng thời đúng: (1) sử dụng EC2 cận hạn mức dịch vụ, (2) cảnh báo lỗi đang kích hoạt → SERVICE_QUOTA() metric math + composite alarm AND.

### Vì sao A, B đúng
- **A (SERVICE_QUOTA()):** Hàm trong CloudWatch metric math (phép toán chỉ số) làm việc với namespace AWS/Usage: lấy giá trị hạn mức (quota) của dịch vụ, kết hợp với metric sử dụng hiện tại → tính tỉ lệ sử dụng/hạn mức và đặt cảnh báo khi vượt ngưỡng (ví dụ 80%) → biết trước khi hết hạn mức dịch vụ.
- **B (Composite alarm AND):** Cảnh báo tổng hợp với toán tử AND chỉ chuyển sang trạng thái ALARM khi **tất cả** cảnh báo con đều ALARM → giảm cảnh báo sai (chỉ báo khi cùng lúc xảy ra cả hai điều kiện).

### Vì sao các phương án khác sai
- **C:** Cảnh báo đơn lẻ trên CPU EC2 chỉ đo tỷ lệ sử dụng CPU, không liên quan đến hạn mức dịch vụ và không yêu cầu 2 điều kiện đồng thời.
- **D:** AWS Budgets cảnh báo chi tiêu (tiền), không quota dịch vụ.
- **E:** Amazon EventBridge phản ứng sự kiện API, không đánh giá điều kiện chỉ số tự động như mô tả.

> Exam tip: Lấy giá trị hạn mức dịch vụ và báo tỷ lệ sử dụng/hạn mức → SERVICE_QUOTA() trên AWS/Usage. Chỉ báo khi CẢ 2 điều kiện đồng thời đúng → composite alarm AND.`,
  services: ['Amazon CloudWatch'],
  refs: [{ type: 'doc', title: 'What is Amazon CloudWatch?', url: 'https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/what-is-cloudwatch.html' }],
},
{
  id: 'sap-354', exam: 'sap-c02', domain: 'sap-d3',
  q: `A company sends application logs to Amazon CloudWatch Logs and wants to deliver them in near real time to a third-party Splunk environment for security analysis, with the LEAST operational effort. Which solution meets these requirements?`,
  options: [
    `Create a CloudWatch Logs subscription filter that sends log events to Amazon Kinesis Data Firehose, which delivers to Splunk over HTTP Event Collector (HEC).`,
    `Write an AWS Lambda function that reads CloudWatch Logs and uploads files to Splunk every hour.`,
    `Export CloudWatch Logs to Amazon S3 daily and have Splunk pull files from S3.`,
    `Use AWS DataSync to synchronize CloudWatch Logs to Splunk.`,
  ],
  answer: 0,
  explain: `**Tóm tắt:** Log ứng dụng gửi đến Amazon CloudWatch Logs, muốn chuyển gần real-time đến Splunk cho phân tích bảo mật, ít vận hành nhất → CloudWatch Logs subscription filter + Amazon Kinesis Data Firehose → Splunk HTTP Event Collector (HEC).

### Vì sao A đúng
- **CloudWatch Logs subscription filter:** Gán bộ lọc vào nhóm log, đẩy sự kiện log đến điểm đến gần real-time.
- **Amazon Kinesis Data Firehose:** Dịch vụ đẩy tải dữ liệu hoàn toàn quản lý: nhận log từ subscription filter, chuyển tới Splunk qua HTTP Event Collector (HEC — endpoint nhận dữ liệu của Splunk), không quản lý server, tự động scaling, có bộ đệm và xử lý lỗi → ít vận hành nhất.

### Vì sao các phương án khác sai
- **B:** Viết hàm Lambda đọc CloudWatch Logs rồi upload lên Splunk = phải viết và vận hành mã, xử lý lỗi, timeout, tốn vận hành.
- **C:** Xuất CloudWatch Logs ra Amazon S3 hàng ngày = không near real-time (trì hoãn cả ngày).
- **D:** AWS DataSync dùng để đồng bộ hệ thống file/lưu trữ đối tượng, không dùng để đẩy log CloudWatch Logs sang Splunk.

> Exam tip: Log CloudWatch Logs → đích thứ ba gần real-time, ít vận hành → subscription filter + Kinesis Data Firehose (đến Splunk qua HEC).`,
  services: ['Amazon CloudWatch Logs', 'Amazon Kinesis Data Firehose'],
  refs: [{ type: 'doc', title: 'What is Amazon Data Firehose?', url: 'https://docs.aws.amazon.com/firehose/latest/dev/what-is-this-service.html' }],
},
{
  id: 'sap-355', exam: 'sap-c02', domain: 'sap-d2',
  q: `A company runs a Java AWS Lambda function that connects to an Amazon RDS database. During traffic spikes, thousands of concurrent Lambda invocations open too many database connections, causing connection exhaustion. The company wants to manage database connections efficiently and initialize the database connection outside the Lambda handler so it is reused across invocations. Which solution meets these requirements?`,
  options: [
    `Amazon RDS Proxy: a database proxy that pools and shares connections, with the Lambda function connecting through the proxy endpoint and initializing the connection outside the handler.`,
    `Increase the maximum connections on the Amazon RDS instance and create a new connection inside the Lambda handler on every invocation.`,
    `Use Amazon ElastiCache for Redis to cache database query results instead of connecting to RDS.`,
    `Move the database to Amazon DynamoDB and use the DynamoDB Lambda integration.`,
  ],
  answer: 0,
  explain: `**Tóm tắt:** Hàm Java Lambda kết nối Amazon RDS, giờ cao điểm hàng nghìn invocation đồng thời mở quá nhiều kết nối cơ sở dữ liệu → conexión exhaustion. Muốn quản lý kết nối hiệu quả và khởi tạo kết nối bên ngoài handler để tái sử dụng → Amazon RDS Proxy.

### Vì sao A đúng
- **Amazon RDS Proxy:** Proxy cơ sở dữ liệu nằm giữa ứng dụng và Amazon RDS: nhóm kết nối (connection pooling) và chia sẻ kết nối giữa nhiều invocation Lambda, xử lý failover tự động, bảo vệ cơ sở dữ liệu khỏi hàng ngàn kết nối đồng thời → giải quyết connection exhaustion. Hàm Lambda kết nối qua endpoint của RDS Proxy; khởi tạo kết nối (hay client proxy) **bên ngoài hàm handler** (biến ngoài hàm) để tái sử dụng trên các lần gọi tiếp theo → tránh khởi tạo lại kết nối mỗi invocation, giảm độ trễ và tải trên cơ sở dữ liệu.

### Vì sao các phương án khác sai
- **B:** Tăng tối đa kết nối trên RDS + tạo kết nối mới bên trong handler mỗi lần invoke = vẫn gây áp lực lên cơ sở dữ liệu và chậm hơn (handshake TLS mỗi lần).
- **C:** Amazon ElastiCache for Redis dùng để đệm kết quả truy vấn, không thay thế kết nối cơ sở dữ liệu khi ứng dụng cần ghi dữ liệu.
- **D:** Di chuyển cơ sở dữ liệu sang Amazon DynamoDB = dịch vụ NoSQL khác, không phải "di chuyển cơ sở dữ liệu" mà không đổi ứng dụng.

> Exam tip: Nhiều Lambda đồng thời kết nối RDS causing connection exhaustion → Amazon RDS Proxy (connection pooling) + khởi tạo kết nối bên ngoài Lambda handler để tái sử dụng.`,
  services: ['Amazon RDS', 'Amazon RDS Proxy', 'AWS Lambda'],
  refs: [{ type: 'doc', title: 'Amazon RDS Proxy', url: 'https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/rds-proxy.html' }],
},
{
  id: 'sap-356', exam: 'sap-c02', domain: 'sap-d2',
  q: `A company uses Amazon Managed Streaming for Apache Kafka (Amazon MSK) and wants clients to authenticate to the cluster using mutual TLS (mTLS) with certificates issued by a private certificate authority that the company controls. Which solution meets these requirements?`,
  options: [
    `Configure MSK client authentication with mutual TLS and use AWS Certificate Manager (ACM) Private CA to issue the client certificates.`,
    `Use SASL/SCRAM authentication with usernames and passwords stored in AWS Secrets Manager.`,
    `Use AWS IAM roles for MSK clients and attach an IAM policy to each client.`,
    `Disable authentication and rely on VPC security groups to control access.`,
  ],
  answer: 0,
  explain: `**Tóm tắt:** Amazon MSK, client xác thực bằng mutual TLS (mTLS) với chứng chỉ từ private CA do công ty kiểm soát → MSK mTLS + ACM Private CA.

### Vì sao A đúng
- **Amazon MSK:** Apache Kafka được quản lý trên AWS. **Client authentication với mTLS:** cả client và broker đều trình chứng chỉ để chứng thực, mã hóa kết nối.
- **AWS Certificate Manager (ACM) Private CA:** Thẩm dự chứng chỉ riêng do công ty kiểm soát, cấp chứng chỉ riêng cho client MSK → đáp ứng "chứng chỉ do công ty kiểm soát".

### Vì sao các phương án khác sai
- **B:** SASL/SCRAM dùng tên người/mật khẩu (có thể lưu trong AWS Secrets Manager), không phải mTLS bằng chứng chỉ riêng.
- **C:** IAM roles for MSK là phương án xác thực khác của MSK (dùng AWS IAM), không dùng chứng chỉ mTLS từ Private CA.
- **D:** Tắt xác thực và dựa vào VPC security groups = không mã hóa, không chứng thực client, không đáp ứng yêu cầu bảo mật.

> Exam tip: Xác thực MSK bằng mTLS với chứng chỉ riêng do công ty kiểm soát → MSK client authentication mTLS + ACM Private CA.`,
  services: ['Amazon MSK', 'AWS Certificate Manager Private CA'],
  refs: [{ type: 'doc', title: 'What is Amazon MSK?', url: 'https://docs.aws.amazon.com/msk/latest/developerguide/what-is-msk.html' }],
}
);