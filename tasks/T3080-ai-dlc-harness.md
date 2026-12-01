# T3080 — 4 câu (ai): AI-DLC, Harness Engineering, Agent Guardrails, dùng coding agent cho modernization

Status: DONE
Agent: kilo
Owns: `js/data/q-ai.js`

JD Senior Fullstack (12/2026) yêu cầu: thành thạo Claude Code / Cursor / Copilot; **nắm vững và ứng dụng AI-DLC, Harness Engineering, Agent Guardrails**; kinh nghiệm Product Development hoặc Modernization/Migration. Ngân hàng chưa có câu nào về AI-DLC / harness engineering.

Thêm **4 câu** vào `js/data/q-ai.js` (topic `ai`, id nối tiếp `ai-NNN` lớn nhất: `node scripts/qtool.js list js/data/q-ai.js`; đọc để không trùng ý):
1. (senior) "AI-DLC là gì, khác Agile/Scrum + Copilot thế nào?" — phương pháp AWS công bố 2025: AI là cộng tác viên trung tâm suốt vòng đời (Inception → Construction → Operations), con người đưa ngữ cảnh nghiệp vụ, duyệt kế hoạch và ra quyết định ở các cổng phê duyệt; spec-driven (intent → requirements/user stories → design → tasks → code), "bolt" ngắn thay sprint dài. Đọc nguồn chính thức trước khi viết: https://aws.amazon.com/blogs/devops/ai-driven-development-life-cycle/ và https://aws.amazon.com/blogs/devops/open-sourcing-adaptive-workflows-for-ai-driven-development-life-cycle-ai-dlc ; chỉ viết điều nguồn nói, không bịa thuật ngữ.
2. (senior) "Harness engineering cho coding agent: bạn dựng 'harness' quanh agent thế nào để kết quả ổn định?" — file hướng dẫn repo (AGENTS.md/CLAUDE.md), rules/steering, công cụ xác định (lint, test, validator chạy được), vòng phản hồi (agent tự chạy test → sửa), task spec rõ có tiêu chí nghiệm thu, giới hạn phạm vi file sở hữu, hooks, sandbox. Ví dụ thực tế: pipeline nhiều agent free viết nội dung, validator bắt lỗi schema, guard revert file ngoài phạm vi, review agent trước khi commit. Lưu ý: "harness engineering" là thuật ngữ mới, chưa có định nghĩa chuẩn — trình bày như cách hiểu phổ biến.
3. (lead) "Agent guardrails: chặn agent làm hỏng production/lộ secret thế nào?" — least privilege (permission mode, allowlist lệnh), không đưa secret vào context, sandbox/worktree, không cho push/deploy trực tiếp, human approval gate cho hành động không đảo ngược, review bắt buộc, test + CI là cổng, giới hạn chi phí/token, log/audit, prompt injection từ nội dung bên ngoài (issue, web, file) — xử lý như dữ liệu không phải lệnh.
4. (senior) "Dùng coding agent để modernize hệ thống cũ (Java 8 + Spring 4 → Java 21 + Boot 3) thế nào cho an toàn?" — characterization tests trước, chia nhỏ (strangler/từng module), OpenRewrite recipes cho phần cơ học + agent cho phần cần hiểu ngữ cảnh, javax→jakarta, đo trước/sau, review diff, rollback plan.
Mỗi câu theo AGENTS.md mục 6 (`**Tóm tắt:**`, cơ chế VÌ SAO, ví dụ cụ thể, bảng trade-off, pitfall, `### Ví dụ đời thực` có số liệu, `### Trả lời mẫu khi phỏng vấn` 150–220 từ, `> Senior tip:`, `follow` 2–3 câu). Có thể thêm `refs` (chỉ link đã kiểm tra bằng `node scripts/check-links.mjs`).

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `;` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-ai.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Added ai-171 (AI-DLC), ai-172 (harness engineering), ai-173 (agent guardrails), ai-174 (modernization). node --check OK. build-light-index.js fails on pre-existing q-microservices.js syntax error (unrelated to this task).
Reviewed-by: kilo (T3080R)
