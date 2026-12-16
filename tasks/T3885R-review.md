# T3885R — Fact-check nội dung mới của T3885

Status: DONE
Agent: opencode
Owns: `js/data/q-soft.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3885 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Sửa lỗi trong nội dung mới (behavioral-106 → behavioral-114), không chạm nội dung đã có ở HEAD:
- behavioral-106: "tự-reflect" → "tự đánh giá"; "công ty/application" → "công ty bạn ứng tuyển"; "vi mật tư tế" → "vi phạm bí mật thương mại".
- behavioral-107: "exposes con số" → "nêu con số"; "gross" → "trước thuế"; "Thoả thuận" (viết hoa sai) → "thoả thuận"; "phúc xuất" → "phúc lợi"; "mức median" → "mức trung vị"; "walk-away" → "mức từ chối nếu thấp hơn".
- behavioral-108: "Thứ hai" bị lặp (nên là "Thứ ba") ở câu trả lời mẫu; "cosa nhận được" → "cái bạn nhận được"; "contributes" → "đóng góp"; "báo cáo anual" → "báo cáo hàng năm"; "tôi từng migration" → "tôi từng di chuyển"; "giảm downtime" → "giảm thời gian ngừng hoạt động".
- behavioral-110: "range tác động" → "phạm vi tác động"; "vấn diện production" → "vấn đề production" (2 chỗ).
- behavioral-111: "Công kích cá nhân" → "Tấn công cá nhân"; "mentor ba thành viên" → "hướng dẫn ba thành viên".
- behavioral-113: "recuperación" / "recuperar" → "phục hồi"; "cùng team wheel on-call" → "cùng team luân phiên on-call".
- behavioral-114: "internasional" → "quốc tế" (3 chỗ).

Không có lỗi kiến thức, không chỉnh văn phong/độ dài/bố cục, không thêm/xoá mục.
node scripts/build-light-index.js → OK.
node scripts/validate.js → OK — không có lỗi.
node scripts/check-owned.js tasks/T3885R-review.md → OK (js/data/q-soft.js).
node --check js/data/q-soft.js → cú pháp OK.
