# T3462R — Fact-check nội dung mới của T3462

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3462 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review nội dung mới của T3462 trong `js/data/quiz-ops.js` (chèn qz-ai-081 → qz-ai-090, topic `ai`, level senior/lead):
- qz-ai-081 Parent Document Retrieval: kỹ thuật đúng, markup OK.
- qz-ai-082 Self-Consistency (multi): đáp án [1,4] đúng, giải thích chính xác.
- qz-ai-083 Tool call validation: pattern tool message + retry đúng.
- qz-ai-084 Query Rewriting + HyDE (multi): đáp án [0,1] đúng.
- qz-ai-085 Semantic Cache: đúng, số liệu ước lượng được coi là minh họa.
- qz-ai-086 HNSW insert/delete: đúng (incremental insert + periodic rebuild / LSM).
- qz-ai-087 ReAct failure loop: circuit breaker per tool call đúng.
- qz-ai-088 LoRA vs full FT: đúng (rank/α, target modules, merge adapter).
- qz-ai-089 Speculative Decoding: đúng (draft/target, acceptance rate, EAGLE/Medusa).
- qz-ai-090 Utility metric vs correctness: đúng (task completion, CSAT, regeneration rate).

Không tìm thấy lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), không lỗi markup (không backtick/`${` trong template literal, fences đóng đúng), không chữ nước ngoài lạ. → "không có lỗi" đối với nội dung do task này sở hữu.

Đã chạy `node scripts/build-light-index.js` (sinh lại index-light.js vì dữ liệu trắc nghiệm mới) và `node scripts/validate.js`: không báo lỗi nào từ `quiz-ops.js`/`qz-ai-*`.

Các lỗi validate còn lại (q-spring-data.js spring-149.a, lessons-jvm-040, lessons-osnet-009, q-java core-109, q-banking 141-144, path.js, related-index.js, search-index.js) nằm trong file **không sở hữu** và đã break trước khi task này bắt đầu (`verify-staged.sh HEAD` → OK), do vậy không sửa (tuân thủ AGENTS.md §3, §9: không chạm file của người khác, không git checkout/restore).