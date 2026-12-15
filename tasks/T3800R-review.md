# T3800R — Fact-check nội dung mới của T3800

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3800 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| spring-132 | Gộp 2 section "Ví dụ đời thực" trùng thành 1; thêm kinh nghiệm test restart kill job giữa chừng vào Trả lời mẫu | Đã sửa (nội dung từ trước) |
| spring-134 | Bổ sung kinh nghiệm áp dụng Modulith từng bước vào Trả lời mẫu | Đã sửa (nội dung từ trước) |
| spring-136 | Sửa đánh dấu list `+-` → `- `; bổ sung kinh nghiệm nâng qua Boot 3.5 trước | Đã sửa (nội dung từ trước) |
| spring-137 | Sửa đánh dấu list `+-` → `- `; bổ sung lưu ý idempotent + jitter | Đã sửa (nội dung từ trước) |
| spring-138 | Sửa đánh dấu list `+-` → `- `; bổ sung lưu ý header vs path versioning | Đã sửa (nội dung từ trước) |
| spring-139 | Sửa đánh dấu list `+-` → `- ` | Đã sửa (nội dung từ trước) |
| spring-140 | Sửa đánh dấu list `+-` → `- `; bổ sung lưu ý test đầu tiên chậm nhất do context cache | Đã sửa (nội dung từ trước) |
| spring-141 | Sửa đánh dấu list `+-` → `- `; bổ sung lưu ý @ServiceConnection cần container | Đã sửa (nội dung từ trước) |
| spring-162 | Sửa đánh dấu list `+-` → `- ` | Đã sửa (nội dung từ trước) |
| spring-163 | Sửa đánh dấu list `+-` → `- ` | Đã sửa (nội dung từ trước) |
| spring-164 | Sửa đánh dấu list `+-` → `- ` | Đã sửa (nội dung từ trước) |

Status: DONE
