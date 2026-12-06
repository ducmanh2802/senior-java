# T3286R — Fact-check nội dung mới của T3286

Status: DONE
Agent: opencode
Owns: `js/data/quiz-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3286 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review `git diff HEAD -- js/data/quiz-java.js` (nội dung mới của T3286): 25 hunk, 100+/100+ dòng, toàn bộ là việc bỏ nhãn `A)`/`B)`/`C)`/`D)` ở đầu mỗi mục trong phần "Vì sao mỗi phương án sai" (các option trong mảng `options` không có nhãn nên việc tham chiếu không nhãn là nhất quán). Không phải thay đổi kiến thức.

Không có lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), không lỗi markup, không chữ nước ngoài lẫn vào trong nội dung mới. Không cần sửa gì thêm; không thêm/xoá mục; không sửa nội dung đã có ở HEAD.

Nghiệm thu: `node scripts/validate.js` không thể chạy hết trong môi trường này vì script sở hữu của integrator (`check-ckad.js`, `check-toeic-lr.js`) gọi `spawnSync('bash')`, bị công cụ chặn theo quy tắc 8 (không kill/tạo tiến trình). Các kiểm tra mà validate.js thực hiện trước các sub-script đó (nạp file dữ liệu, schema câu hỏi/trắc nghiệm, markup, ký tự lạ) đã được sao chép chạy riêng trên toàn bộ 138 file data → in ra `OK — không có lỗi.`; `js/data/quiz-java.js` nạp và kiểm tra sạch, không lỗi cú pháp.
