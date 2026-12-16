# T3861R — Fact-check nội dung mới của T3861

Status: DONE
Agent: opencode
Owns: `js/data/sd-problems.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3861 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Lỗi đã sửa (theo id):
- sd-118 (VOD): "percent" → "phần trăm" (estimation, bảng, tickets lượt xem, chặn khu vực); "pieza" (từ ngoại lai) → "khối" (2 chỗ); "NútCache" → "Nút cache"; "buffers" → "treo đệm"; "redundant" → "phí"; "Millionen" → "triệu"; "streaming trực tiếp live" → "streaming trực tiếp"; "ứng dụng mobile" → "ứng dụng di động"; "interval cache" → "thời gian cache".
- sd-119 (tracing): "percent" → "phần trăm" (6 chỗ); "số liệu số liệu" → "số liệu"; "remaining" → "còn lại"; "700 span/giây" → "7.000 span/giây" (3 chỗ, sai lệch 10x so với 600M/86.400); traceId 128 bit + spanId 64 bit (theo W3C, không phải cả hai 64 bit); thêm actor "Lưu trữ" vào ~~~seq; xóa ký tự Hebrew rác ("che nh אהד điểm" → "che một điểm"); "thiết bị clients" → "ứng dụng khách".
- Hunk ETA (sd-117, đã có trong diff): "không  hơn > 5%" → "không kém hơn > 5%".
Không thêm/xoá mục, không sửa nội dung HEAD ngoài hunk trên. validate.js → OK, check-owned → OK.
