# T4257 — 8 câu: làm việc hiệu quả với AI coding assistant (Java backend)

Status: DONE
Agent: claude
Owns: `js/data/q-ai.js`

## Bối cảnh
Cùng được trang bị AI, năng suất giữa các dev chênh nhau rất xa. Khác biệt nằm ở kỹ thuật dùng AI: cung cấp bối cảnh đúng, chia nhỏ việc, kiểm chứng bằng test, biết khi nào AI sai. Bộ câu này dạy kỹ năng đó cho dev Java Senior, kèm cách trả lời khi bị hỏi trong phỏng vấn.

## Việc cần làm
Thêm ĐÚNG 8 câu, topic `ai`, id `ai-193` → `ai-200`, đẩy vào cuối `js/data/q-ai.js`:
1. ai-193 (mid): Vì sao "bảo AI fix đi fix lại" thường thất bại và đốt token? Quy trình debug đúng khi làm cùng AI (tái hiện → giả thuyết → bằng chứng → sửa nhỏ → test).
2. ai-194 (senior): Cung cấp bối cảnh cho AI coding assistant thế nào trong một codebase Spring Boot lớn (file liên quan, ràng buộc, quy ước, ví dụ, tiêu chí xong; file hướng dẫn kiểu AGENTS.md/CLAUDE.md)?
3. ai-195 (senior): Chia một tính năng lớn thành các bước để AI làm chính xác: plan trước, làm từng bước nhỏ, kiểm từng bước. So với giao một prompt khổng lồ.
4. ai-196 (senior): Dùng test làm "hợp đồng" với AI: viết test trước / TDD với AI, vì sao giảm vòng sửa lỗi. Ví dụ JUnit 5 ngắn.
5. ai-197 (senior): Những lỗi điển hình AI hay mắc trong code Java/Spring (API bịa, @Transactional self-invocation, N+1, thread-safety, xử lý exception nuốt lỗi, version lệch Boot 2/3) và cách phát hiện nhanh.
6. ai-198 (lead): Đo và quản lý chi phí token/năng suất khi team dùng AI: dấu hiệu lãng phí, chỉ số nên theo dõi (lead time, tỉ lệ làm lại, bug lọt), quy ước dùng chung.
7. ai-199 (senior): Dùng AI để đọc tài liệu nghiệp vụ/spec và sinh phân tích, use case, edge case — kiểm chứng thế nào để không tin nhầm ảo giác (hallucination)?
8. ai-200 (lead): Bảo mật và tuân thủ khi dùng AI coding assistant ở ngân hàng/fintech: dữ liệu nhạy cảm, secret trong prompt, review bắt buộc, license code sinh ra.

Mỗi đáp án theo AGENTS.md mục 6: **Tóm tắt:**, các mục ### (cơ chế/quy trình từng bước, VÌ SAO), ví dụ cụ thể (prompt tồi vs tốt, code Java ngắn ≤ 30 dòng), bảng trade-off, ### Ví dụ đời thực (công ty HƯ CẤU, có số liệu), ### Trả lời mẫu khi phỏng vấn (150–220 từ), kết bằng > Senior tip:. 3000–5000 ký tự. `follow` 2–3 câu. Không nêu tên sản phẩm AI với tính năng/giá bịa; nói ở mức nguyên lý khi không chắc. Không trùng câu ai-* đã có (grep trước).

## Luật
- Đọc AGENTS.md mục 4–6. Chỉ sửa file Owns, chỉ THÊM. Không commit.
- Không gắn `seen`. Không thêm `refs` trừ khi đã chạy `node scripts/check-links.mjs`.

## Nghiệm thu
`node --check js/data/q-ai.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4257-auto-q-ai-workflow.md` → `check-owned: OK`. Xong: `Status: DONE` + Notes ngắn.

## Notes

- claude: thêm ai-193..ai-200 (8 câu, 4296–4926 ký tự/đáp án) vào cuối q-ai.js, build-light-index, validate OK, check-owned OK.
