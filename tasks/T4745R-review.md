# T4745R — Fact-check nội dung mới của T4745

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4745 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check `git diff HEAD -- js/data/quiz-spring.js` (T4745: 10 câu qz-security-088..097 mới + 15 câu được sửa: qz-api-052, 053, 055, 057, 059, 060, 061, 063, 065, 067, 068, 070, 072, 073, 075; qz-spring-945, 946, 956, 958, 959, 967; qz-testing-051, 054, 055; qz-db-950).

KHÔNG có lỗi kiến thức nào: không API/flag bịa, không mặc định sai, không cơ chế nói ngược, không số liệu vô căn cứ. Các câu mới qz-security-088..097 đúng kỹ thuật (self-invocation/@PreAuthorize, NumericDate giây vs millis, state vs nonce, SameSite site=eTLD+1, bind không phải identifier ORDER BY, tenant từ claim, hasRole prefix ROLE_, client credentials vs authorization code, GraphQL entry point riêng, bcrypt/Argon2id). 15 câu cũ chỉ đổi wording/indent, đáp án giữ nguyên và đúng.

Đã sửa (chỉ markup/ngôn ngữ, không đổi nội dung kiến thức):
- qz-spring-945: explain có một đoạn tiếng Anh hoàn toàn trong câu trả lời tiếng Việt → viết lại bằng Vietnamese, giữ nguyên kỹ thuật (suspend, transaction riêng, overhead 2 transaction, không thay thế REQUIRED khi chỉ cần join).
- qz-api-052, 053, 055, 060, 061: bullet/danh sách bị gộp thành một dòng (marker "- " nằm giữa câu, render ra chữ "-" thô) → tách lại thành list thật, nội dung giữ nguyên.
- qz-api-067: danh sách "1..5." (Hoạt động) bị gộp một dòng → tách 5 dòng list.
- qz-security-095: "403/403 lựa chọn design" (câu rời) → "403 (hoặc 404 theo thiết kế)".
- qz-security-096: "introsption" → "introspection"; "( từ context" → "(từ context".

Không sửa nội dung đã có ở HEAD; không thêm/xoá câu. Không commit/push/branch.

Verify: `node --check js/data/quiz-spring.js` OK; `node scripts/validate.js` → OK — không có lỗi; `node scripts/check-owned.js tasks/T4745R-review.md` → check-owned: OK.
