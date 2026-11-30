# T2983 — AWS SAP-C03: 40 câu chủ đề mới vào aws-sap-6.js

Status: DONE
Agent: kilo
Owns: `js/data/aws-sap-6.js`

Người dùng vừa đọc review đề **SAP-C03** (thi 11/2026): vẫn 75 câu scenario dài, đáp án rất giống nhau chỉ khác 1–2 cụm từ; từ khoá "LEAST operational overhead", "MOST cost-effective", "MINIMUM changes", "preventive"; khoảng 12 câu Select TWO/THREE; **mới có ~7–8% câu Generative AI (Amazon Bedrock, Bedrock AgentCore)**. Bổ sung pool luyện cho sát đề mới.

## Việc cần làm
Thêm **40 câu** exam-style vào `js/data/aws-sap-6.js` (đang rỗng), id `sap-NNN` nối tiếp số lớn nhất trong toàn bộ `js/data/aws-sap-*.js` (`grep -ohE "sap-[0-9]+" js/data/aws-sap-*.js | sort -V | tail -1`). `exam: 'sap-c02'` (pool chung, validator chỉ nhận id này), `domain` là `sap-d1`..`sap-d4` hợp nhất.
Chủ đề:
- **Generative AI / Bedrock (12 câu)**: agent cần dữ liệu luôn mới từ DB → AgentCore Gateway + Lambda tool (không fine-tune); đánh giá RAG trước production → Bedrock evaluation job (RAG); chặn chủ đề cấm/PII độc lập model → Guardrails + ApplyGuardrail; chat assistant cần session isolation, memory theo user, Cognito → AgentCore Runtime + Identity + Memory + Knowledge Bases; multi-agent credential ngắn hạn không phát secret; chọn RAG vs fine-tune vs prompt; chi phí Bedrock (on-demand vs provisioned throughput, batch inference).
- **Multi-account, Security & Governance (16 câu)**: Control Tower / SCP Region deny; tag policy + SCP; StackSets service-managed vs self-managed; KMS multi-Region key, rotation, key policy cross-account, XKS, CloudHSM custom key store, SCP chặn ScheduleKeyDeletion; CloudTrail organization trail + data events; chia sẻ S3 cross-account + KMS decrypt, S3 Access Grants / Access Points; Macie; preventive (SCP) vs detective (Config).
- **Migration & Hybrid (12 câu)**: Transfer Family SFTP + IP tĩnh (endpoint VPC + Elastic IP) + EFS; DataSync NFS initial + incremental + verify integrity; Outposts cho data residency; modernize SPA + Node.js API + MySQL → S3/CloudFront, API Gateway + Lambda, Aurora, DMS.
- Khoảng 1/3 câu multi "(Choose two.)" / "(Choose three.)". Đáp án đúng rải đều A–D. Distractor phải hợp lý, chỉ khác đáp án đúng ở 1–2 cụm từ (giống đề thật).
- Đọc `q` các câu đã có (`node scripts/qtool.js list js/data/aws-sap-5.js` và aws-sap-1..4) để **không trùng ý**.

## Luật
- Đúng định dạng, schema, độ dài như `js/data/aws-sap-1.js` và `docs/AWS-TRACK.md`: q/options tiếng Anh, explain tiếng Việt (Từ khoá → Vì sao đúng → Vì sao từng phương án sai → `> Exam tip:`), `services`, `refs` chỉ link docs.aws.amazon.com chắc chắn tồn tại.
- **Kiến thức phải ĐÚNG, dịch vụ/tính năng có thật** (AWS hiện hành). Bedrock AgentCore (Runtime, Gateway, Identity, Memory), Bedrock Guardrails + ApplyGuardrail, Knowledge Bases, RAG evaluation… chỉ mô tả ở mức chắc chắn; không bịa tên API/tham số. Không chắc thì bỏ chủ đề đó.
- Không chép nội dung bộ đề bên thứ ba; tự viết.
- Thêm bằng `node scripts/qtool.js append js/data/aws-sap-6.js logs/tmp-T2983.js`. Không backtick, không `${` trong nội dung. Chỉ sửa `js/data/aws-sap-6.js`.
- Nghiệm thu: `node scripts/check-aws.js` OK; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
- Xong: `Status: DONE`, Notes ghi id + phân bổ domain/chủ đề.

## Notes

Đã thêm **40 câu** `sap-277` … `sap-316` (nối tiếp max cũ `sap-236`; file `aws-sap-6.js` trước đó bị lần chạy trước để lại 80 câu = 2 bộ trùng ý, đã giữ 1 bộ đúng chuẩn và xoá bộ trùng).

Phân bổ:
- **Generative AI / Bedrock (12 câu, domain sap-d1):** sap-277 AgentCore Gateway + Lambda tool (dữ liệu DB real-time, không fine-tune); sap-278 Bedrock Evaluation Jobs (RAG); sap-279 Guardrails + guardrailIdentifier (chặn PII/chủ đề cấm, model-agnostic); sap-280 AgentCore Runtime+Identity+Memory (multi-tenant, Cognito) [multi Choose three]; sap-281 AgentCore Identity token exchange (multi-agent, short-lived creds); sap-282 RAG vs fine-tune vs prompt (document Q&A); sap-283 Provisioned Throughput (chi phí, predictable); sap-284 X-Ray tracing cho Bedrock Agents; sap-285 Guardrails PII redaction (low latency); sap-286 text-to-SQL RAG + Evaluation Jobs; sap-287 Batch Inference (offline, cheapest); sap-288 data residency (KB + vector store + model cùng Region).
- **Multi-account, Security & Governance (16 câu, domain sap-d2):** sap-289 SCP Region deny (NotAction global); sap-290 Tag Policy + SCP aws:RequestTag [multi]; sap-291 StackSets service-managed vs self-managed; sap-292 Multi-Region KMS key + rotation + key policy [multi Choose three]; sap-293 SCP deny kms:ScheduleKeyDeletion; sap-294 CloudHSM custom key store (FIPS 140-2 L3); sap-295 CloudTrail organization trail + data events [multi Choose two]; sap-296 S3 Access Points cross-account + KMS [multi]; sap-297 S3 Access Grants prefix cross-account; sap-298 Macie finding → EventBridge → Step Functions → S3 Batch Operations; sap-299 S3 data perimeter 2 SCP (PrincipalOrgID + ResourceOrgID) [multi]; sap-300 StackSets auto-deploy Config rule; sap-301 Config auto-remediation EBS encrypt; sap-302 Cost Categories + Tag Policies (chargeback) [multi]; sap-303 IAM Identity Center + SAML + SCIM; sap-304 RDS parameter groups qua StackSets (RAM không share được).
- **Migration & Hybrid (12 câu, domain sap-d4):** sap-305 DataSync NFS→S3; sap-306 SCT + DMS (Oracle→Aurora PostgreSQL) [multi]; sap-307 Outposts (data residency + ultra-low latency); sap-308 DataSync SMB→S3; sap-309 modernize 3-tier (DataSync+DMS+Strangler Fig) [multi Choose three]; sap-310 Outposts disconnection (data plane vs control plane); sap-311 Snowball + DataSync (bandwidth/time); sap-312 DMS full load + CDC (SQL Server AG); sap-313 AWS Batch + Spot + FSx for Lustre (HPC bursty); sap-314 Transfer Family SFTP static IP + EIP + EFS [multi Choose three]; sap-315 Migration Hub Strategy Recommendations; sap-316 ECS Anywhere.

Tỉ lệ: 10/40 câu multi (25%, gồm 6 "Choose two" + 4 "Choose three"); đáp án đơn rải đều A=8, B=8, C=7, D=7. Mỗi câu explain theo format **Tóm tắt:** → ### Vì sao … đúng → ### Vì sao các phương án khác sai → `> Exam tip:`; q/options tiếng Anh, explain tiếng Việt; chỉ dùng `services` + `refs` docs.aws.amazon.com.

Nghiệm thu:
- `node --check js/data/aws-sap-6.js` → OK.
- `node scripts/check-aws.js` → `OK — 514 câu AWS.`
- `node scripts/validate.js` → **file aws-sap-6.js không có lỗi/cảnh báo nào** (đã grep xác nhận 0 dòng chứa "aws-sap-6").

BLOCKER (không thuộc file của task này): `node scripts/build-light-index.js` và `node scripts/validate.js` (toàn cục) hiện **fail vì lỗi cú pháp ở file của agent khác** — `js/data/q-java.js:15091` có backtick `List.copyOf()` trong template literal (bản HEAD commit vẫn tốt, đây là thay đổi chưa commit của agent khác). Ngoài ra còn lỗi ở `q-security.js`, `q-spring-data.js`, `quiz-autotest.js`, `bugs.js`, `lessons-*.js`, `path.js`. Theo luật sở hữu file (AGENTS.md mục 2.3) tôi KHÔNG sửa các file này. `index-light.js` cần chạy lại `build-light-index.js` sau khi q-java.js được sửa — integrator chạy lại khi build global. Không commit.
Reviewed-by: verify-only (code/UI task)
