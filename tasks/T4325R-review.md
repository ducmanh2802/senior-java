# T4325R — Fact-check nội dung mới của T4325

Status: DONE
Agent: opencode
Owns: `js/data/q-patterns.js`

## Notes
- Sửa lỗi đánh đầu patterns-018: `### Trả lời mẫu khi phỏng văn` → `### Trả lời mẫu khi phỏng vấn` (týp của T4325, không phải từ tiếng Việt).
- Các nội dung thêm mới của T4325 đã kiểm tra kỹ thuật và đánh dấu đúng: patterns-015 (seam/sprout/wrap legacy: bắt đầu test nhỏ rồi mở rộng), patterns-016 (Template Method: proxy không override method final — đúng với Spring AOP), patterns-018 (Builder: test build() giá trị không hợp lệ, không chia sẻ builder giữa các luồng), patterns-018/019 (ghi lý do chọn pattern vào ADR, validate key trùng khi khởi động). Không sai kiến thức (Java 17/21, Spring Boot 3.x).
- Không thay đổi cấu trúc, không bổ sung/bỏ mục, không sửa nội dung đã có ở HEAD ngoài phép chỉnh lỗi trên.
- validate.js: OK. check-owned: OK.
