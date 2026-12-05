# T3182R — Fact-check nội dung mới của T3182

Status: DONE
Agent: opencode
Owns: `js/data/q-devops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3182 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa (trong nội dung MỚI của T3182, file js/data/q-devops.js), theo từng id:

- devops-191/devops-192: sửa lỗi ghép mất `},` và `{` ở ranh giới hai object (diff hunk devops-193 rewrite) → devops-191 bị hấp thụ vào devops-192 (id bị overwrite thành devops-192, câu MaxRAMPercentage bị mất, stt ids không tăng dần). Tách lại thành hai object: devops-191 giữ câu JVM MaxRAMPercentage, devops-192 giữ câu liveness/readiness/startup probe. Các id devops-190…199 lại tăng dần, duy nhất.
- devops-191: xoá cờ JVM không tồn tại `-XX:MinRAMPercentage` khỏi bảng cấu hình (chỉ có `-XX:InitialRAMPercentage` / `-XX:MaxRAMPercentage`).
- devops-190 (Trả lời mẫu mới): sửa "JFR event streaming (JDK 18+)" → "(JDK 14+)" — JEP 349 JFR Event Streaming ra JDK 14.
- devops-204 (Trả lời mẫu mới): xoá thuộc tính bịa `{{credential.cache=true}}` của Spring Cloud Vault (không tồn tại; Vault credential được quản lý qua lease/renewal lifecycle).

Không sửa (đã xác thực đúng hoặc là nội dung HEAD, không nằm trong sở hạng reviewed):
- JEP 483 / `-XX:AOTCache` / `-XX:AOTCacheOutput`: thật, JDK 24 (openjdk.org/jeps/483) — giữ nguyên.
- `JDK 8 dưới 8u372 / JDK 11 dưới 11.0.16 không đọc cgroup v2`: phù hợp với nội dung HEAD đã có (js/data/q-devops.js:136) — không động.
- Nội dung HEAD của các câu devops-190…204 (đáp án cũ, ví dụ thực tế, Vault `cache-ttl` ở dòng 18973): không thuộc bản mới T3182, không sửa theo quy tắc.

validate.js: `node scripts/validate.js` báo LỖI chỉ cho file của các agent khác (lessons-nextjs.js track frontend, path.js lessons không trong PATH, related-index.js cũ) — không liên quan q-devops.js; topic devops không báo lỗi. Không được sửa file ngoài sở hữu (luật AGENTS.md #3). Chạy `node scripts/build-light-index.js` rồi `node scripts/validate.js` sau mỗi lần sửa; `node --check js/data/q-devops.js` OK.
