# T3445R — Fact-check nội dung mới của T3445

Status: DONE
Agent: opencode
Owns: `js/data/q-ai.js`

Nội dung MỚI của T3445 (`git diff HEAD -- js/data/q-ai.js`) là 3 câu mới ai-178, ai-179, ai-180 do model free viết, chưa review.

Fact-check xong: không tìm thấy lỗi kỹ thuật (metric RAG recall@k/faithfulness/answer relevance, selective prediction coverage–độ chính xác, held-out set; phòng thủ indirect injection reader/writer + spotlighting + output guard + least privilege + red-team CI; token bucket toán chính xác; số liệu ví dụ nội tại nhất quán), không lỗi markup (`node --check` OK, không backtick/`${` trong nội dung, seq diagram hợp lệ), không chữ nước ngoài ngoài thuật ngữ kỹ thuật (để nguyên tiếng Anh theo AGENTS.md). Không sửa gì vì không có lỗi kiến thức.

`node scripts/validate.js`: không báo lỗi nào trên `q-ai.js` / ai-178/179/180. Các lỗi còn lại (labs-thread-057/058, path.js, related-index.js, search-index.js, q-java.js, q-banking.js) nằm ở file **không sở hữu** (không phải q-ai.js), không sửa theo luật 3 AGENTS.md, ghi vào Notes này.

## Notes
- ai-178 (lead, RAG eval): không lỗi.
- ai-179 (senior, indirect prompt injection): không lỗi.
- ai-180 (senior, chi phí LLM đa team): không lỗi.
- validate.js sạch đối với q-ai.js; lỗi pre-existing ở file khác (labs-thread, path, related-index, search-index, q-java, q-banking) không phải sở hữu task này, bỏ qua.
