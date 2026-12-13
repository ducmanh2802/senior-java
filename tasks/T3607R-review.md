# T3607R — Fact-check nội dung mới của T3607

Status: DONE
Agent: opencode
Owns: `js/data/q-ai.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3607 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- Không có lỗi. Phần mới duy nhất của T3607 (`git diff HEAD -- js/data/q-ai.js`) là gắn `seen` cho `ai-011`: `{ company: 'Grab', year: 2025, round: 'technical', url: 'https://viblo.asia/p/rao-can-nao-khi-dau-offer-nhung-van-khong-the-gia-nhap-grab-AWVpXXpYV05' }`. Đã mở trực tiếp URL Viblo: bài đăng ngày 17/10/2025 (khớp `year: 2025`), kể quá trình ứng tuyển Grab; ở Vòng 2 – Technical có ghi rõ câu bonus được interviewer hỏi: “Cách bạn dùng ChatGPT để hỗ trợ viết code hiệu quả?” — khớp chủ đề của `ai-011` (dùng AI coding assistant trong team), nên company/round/url đều đúng, có nguồn thật theo AGENTS.md mục 13, không bịa thông tin. Schema `seen` (company 2–60 ký tự, year nguyên 2015–2030, round ≤ 40 ký tự, url https) đạt. Không sửa dòng nào trong `js/data/q-ai.js`.
- Đã chạy `node --check js/data/q-ai.js` (OK) và `node scripts/validate.js` → `OK — không có lỗi.` (3 cảnh báo cũ về path/related-index/search-index không liên quan phần mới).

