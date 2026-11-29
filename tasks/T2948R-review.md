# T2948R — Fact-check nội dung mới của T2948

Status: DONE
Agent: opencode
Owns: `js/data/sd-problems.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2948 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review 2 đề mới của T2948 trong `js/data/sd-problems.js` (chỉ sửa file này, đúng luật 3 AGENTS.md):

- **sd-072** BNPL platform (senior): không lỗi kỹ thuật (không flag/API bịa, cơ chế không ngược, số liệu không vô căn cứ). Số liệu tự khớp: phí 1% + 2% = 3%; merchant nhận 9.700.000/10.000.000 VNĐ; chia rủi ro 20/10/70 → 2.000.000/1.000.000/7.000.000 VNĐ; mismatch 200/200k = 0.1%. Markup sạch: không backtick/`${`/HTML trong nội dung, fence `~~~` cân bằng, không `###` thụt đầu dòng, không ký tự lạ. `related` (sd-043, design-005, banking-004) đều là id có thật.
- **sd-073** eKYC auto-decision (lead): không lỗi kỹ thuật. Số liệu khớp (1.16 hồ sơ/s, peak 5.8/s, auto-decision 85% / video 15%, 1.000h agent/ngày). Markup sạch (1 khối `~~~text` cân bằng). `related` (sd-044, ai-001, security-001, design-028) đều là id có thật.

Không có lỗi kiến thức cần sửa → **không có lỗi**. `node --check js/data/sd-problems.js` → OK; `validate.js` không báo lỗi cho file này.

Lưu ý: `validate.js` vẫn báo lỗi trước đó ở `lessons-microservices.js` (lesson-microservices-035/036 body quá ngắn) và `lessons-db.js` (lesson-db-028/029 id sai dạng) — file không thuộc quyền sở hữu task này, không được sửa theo luật 3 AGENTS.md. Do đó validate toàn repo không thể OK mà không sửa file của task khác.
