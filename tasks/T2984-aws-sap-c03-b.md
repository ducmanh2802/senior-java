# T2984 — AWS SAP-C03: 40 câu chủ đề mới vào aws-sap-7.js

Status: DONE
Agent: kilo
Owns: `js/data/aws-sap-7.js`

Người dùng vừa đọc review đề **SAP-C03** (thi 11/2026): vẫn 75 câu scenario dài, đáp án rất giống nhau chỉ khác 1–2 cụm từ; từ khoá "LEAST operational overhead", "MOST cost-effective", "MINIMUM changes", "preventive"; khoảng 12 câu Select TWO/THREE; **mới có ~7–8% câu Generative AI (Amazon Bedrock, Bedrock AgentCore)**. Bổ sung pool luyện cho sát đề mới.

## Việc cần làm
Thêm **40 câu** exam-style vào `js/data/aws-sap-7.js` (đang rỗng), id `sap-NNN` nối tiếp số lớn nhất trong toàn bộ `js/data/aws-sap-*.js` (`grep -ohE "sap-[0-9]+" js/data/aws-sap-*.js | sort -V | tail -1`). `exam: 'sap-c02'` (pool chung, validator chỉ nhận id này), `domain` là `sap-d1`..`sap-d4` hợp nhất.
Chủ đề:
- **Resiliency & DR (10 câu)**: Elastic Disaster Recovery, RDS cross-Region read replica, Global Accelerator; AWS Backup cross-Region copy, vault lock compliance mode; S3 CRR hai chiều + Multi-Region Access Point; Aurora Global Database; Route 53 failover vs geolocation/latency/multivalue.
- **Cost (10 câu)**: Compute vs EC2 Instance Savings Plans khi chuyển dần sang Lambda; NAT gateway → S3 gateway endpoint; AWS Batch + Spot SPOT_CAPACITY_OPTIMIZED; Service Catalog cho dev account; CUR + QuickSight; S3 Storage Lens advanced metrics + groups.
- **Compute/Serverless/CI-CD (10 câu)**: ASG warm pool + lifecycle hook; Step Functions chain + callback task token; Lambda quá 15 phút → ECS Fargate task + EventBridge; ECS Service Connect + TLS Private CA; ECR replication + Inspector enhanced scanning; CodeDeploy blue/green canary; StackSets termination protection + drift; CDK Python assertions + pytest.
- **Networking/Observability/DB (10 câu)**: IPv6 egress-only IGW; PrivateLink cho CIDR trùng; DynamoDB gateway endpoint + endpoint policy; CloudFront + WAF, Firewall Manager; CloudWatch Network Flow Monitor; Container Insights + cross-account observability; composite alarm AND; AWS/Usage + SERVICE_QUOTA(); Firehose + subscription filter → Splunk; RDS Proxy + init ngoài handler; MSK mTLS Private CA.
- Khoảng 1/3 câu multi "(Choose two.)" / "(Choose three.)". Đáp án đúng rải đều A–D. Distractor phải hợp lý, chỉ khác đáp án đúng ở 1–2 cụm từ (giống đề thật).
- Đọc `q` các câu đã có (`node scripts/qtool.js list js/data/aws-sap-5.js` và aws-sap-1..4) để **không trùng ý**.

## Luật
- Đúng định dạng, schema, độ dài như `js/data/aws-sap-1.js` và `docs/AWS-TRACK.md`: q/options tiếng Anh, explain tiếng Việt (Từ khoá → Vì sao đúng → Vì sao từng phương án sai → `> Exam tip:`), `services`, `refs` chỉ link docs.aws.amazon.com chắc chắn tồn tại.
- **Kiến thức phải ĐÚNG, dịch vụ/tính năng có thật** (AWS hiện hành). Bedrock AgentCore (Runtime, Gateway, Identity, Memory), Bedrock Guardrails + ApplyGuardrail, Knowledge Bases, RAG evaluation… chỉ mô tả ở mức chắc chắn; không bịa tên API/tham số. Không chắc thì bỏ chủ đề đó.
- Không chép nội dung bộ đề bên thứ ba; tự viết.
- Thêm bằng `node scripts/qtool.js append js/data/aws-sap-7.js logs/tmp-T2984.js`. Không backtick, không `${` trong nội dung. Chỉ sửa `js/data/aws-sap-7.js`.
- Nghiệm thu: `node scripts/check-aws.js` OK; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
- Xong: `Status: DONE`, Notes ghi id + phân bổ domain/chủ đề.

## Notes
Reviewed-by: verify-only (code/UI task)
