# T3452R — Fact-check nội dung mới của T3452

Status: DONE
Agent: opencode
Owns: `js/data/quiz-gaps.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3452 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check toàn bộ nội dung mới của T3452 (`qz-remote-001`..`010` trong `js/data/quiz-gaps.js`). Chỉ sửa lỗi kiến thức/mâu thuẫn số học, không đổi văn phong, đáp án hay số mục. Đã sửa 2 câu:

- `qz-remote-005`: explain định nghĩa overlap là "cả hai bên đều đang trong giờ làm việc", nhưng cửa sổ đề xuất 20:00–23:00 giờ Việt Nam = 06:00–09:00 bờ Tây Mỹ (PDT) nằm ở rìa giờ làm (tối ở Việt Nam, sáng sớm ở Mỹ) chứ không phải giờ làm chính thức của cả hai phía; đồng thời gọi 06:00 là "đầu giờ làm việc của họ" là sai lệch. Đã sửa định nghĩa thành khoảng giờ trùng hai bên thỏa thuận còn online ở rìa giờ làm và diễn đạt lại mốc 06:00–09:00 cho khớp. Phần số học múi giờ giữ nguyên vì đúng: chênh 14 giờ khi Mỹ ở PDT (UTC-7), 15 giờ khi chuyển PST (UTC-8); 09:00 Việt Nam = 19:00 tối hôm trước bờ Tây cũng đúng.
- `qz-remote-009`: mâu thuẫn số học trong cùng một câu — đề nêu vòng phản hồi "khoảng 12 giờ" nhưng lại viết "nhận phản hồi tối hôm sau", và explain viết "Vòng phản hồi 12 giờ nghĩa là mỗi vòng qua lại tốn một ngày đêm" (12 giờ là nửa ngày, không phải một ngày đêm). Đã sửa đề thành "nhận phản hồi sáng hôm sau" (gửi tối giờ Việt Nam, nhận sáng hôm sau ≈ 12 giờ) và explain thành "tốn khoảng nửa ngày". Đáp án (chia lát dọc nhỏ) không đổi.

Các câu còn lại (`qz-remote-001`..`004`, `006`..`008`, `010`): đã rà soát từng phương án đúng/sai và mốc thời gian — không có lỗi kiến thức, lỗi markup hay chữ lạ. Cụ thể: mốc 14 giờ Việt Nam–bờ Tây ở `001` đúng (PDT); các câu multi có đủ "(Chọn N)" khớp `answer.length` và mảng đáp án tăng dần; không có backtick/`${` nào trong phần mới; thuật ngữ được chú thích ngay trong câu hỏi/đáp án.

Kiểm tra: `node --check js/data/quiz-gaps.js` OK. `node scripts/validate.js` không báo lỗi nào thuộc `quiz-gaps.js`/`qz-remote-*` (đếm đúng remote: 10 trắc nghiệm), nhưng toàn repo chưa in OK vì lỗi ngoài phạm vi sở hữu của task này: `q-osnet.js` và `lessons-osnet.js` lỗi cú pháp (file của các agent song song đang sửa dở), `path.js` pf-01 trỏ tới `lesson-osnet-001..003` chưa tồn tại, và `index-light.js`/`related-index.js`/`search-index.js` đã cũ. Integrator chạy `node scripts/build-light-index.js` (và các script sinh index liên quan) sau khi các task osnet hoàn tất.
