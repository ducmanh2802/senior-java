# T3002R — Fact-check nội dung mới của T3002

Status: DONE
Agent: opencode (kilo)
Owns: `js/data/q-english.js`

Đã review 4 câu hỏi mới của T3002 trong js/data/q-english.js: english-283, english-284, english-285, english-286.

Không phát hiện lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, hay chữ nước ngoài lẫn vào. Nội dung về RAG / fine-tuning / phân quyền / token cost / làm việc với stakeholder đúng kỹ thuật, không bịa API, phù hợp chuẩn Java 17/21 + Spring Boot 3.x.

Không chỉnh văn phong, độ dài, bố cục hay thêm nội dung (quy định T3002R), nên không sửa gì trong q-english.js.

Đã chạy `node scripts/build-light-index.js` rồi `node scripts/validate.js q-english.js` → `OK — không có lỗi.`

(Lưu ý: `node scripts/validate.js` toàn repo báo lỗi ở `lessons-modern.js` — file không thuộc sở hữu task này và lỗi đã tồn tại trước, không nằm trong phạm vi T3002R, không sửa.)

## Notes
- english-283 (lead, RAG trên Confluence 6 tuần): đúng kỹ thuật, markup hợp lệ, không lỗi.
- english-284 (lead, RAG vs fine-tuning): bảng so sánh đúng, không lỗi.
- english-285 (senior, giới hạn AI đối với stakeholder): analogies đúng, không lỗi.
- english-286 (senior, demo sai / thông báo trì hoãn): chỉ là tư vấn giao tiếp, kỹ thuật đúng ("re-index + freshness check"), không lỗi.
- Không có lỗi kiến thức nào cần sửa; ghi Notes "không có lỗi".
