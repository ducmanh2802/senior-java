# T2983 — AWS SAP-C03: 40 câu chủ đề mới vào aws-sap-6.js

Status: TODO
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
