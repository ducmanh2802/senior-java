# T4659R — Fact-check nội dung mới của T4659

Status: DONE
Agent: opencode
Owns: `js/data/labs-review.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4659 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- lab-review-030: sửa `(mặc định)` thành `(đặt trong PR)` (enable.auto.commit mặc định là false); làm rõ REST đồng bộ 2s/msg vượt max.poll.interval.ms (mặc định batch 500 tin → ~1.000s > 300s); làm rõ idempotency cần credit và insert dedup cùng transaction.
- lab-review-031: sửa JPQL nối chuỗi literal `"sort"` thành concatenation `sort` để khớp tuyên bố lỗ hổng; đổi nhãn "SQL injection" thành "JPQL injection" (nối vào JPQL, không phải SQL thuần; drop table không chạy như SQL) ở summary/bảng/gợi ý/test/comment/rubric; sửa mâu thuẫn PR What bullet 2.
- check-owned: OK (js/data/labs-review.js). Validate còn lỗi unrelated ở lessons-modern.js (syntax) và index-light.js (stale) do thay đổi chưa ổn định của tác vụ khác; không thuộc file sở hữu.
