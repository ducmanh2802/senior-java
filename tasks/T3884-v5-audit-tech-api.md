# T3884 — Audit api/ và bảo mật/chi phí

Status: DONE
Agent: kilo
Owns: `docs/drafts/plan-v5/audit-tech-api.md`

Đọc api/*.js, js/core/ai.js, js/core/auth.js, supabase/schema.sql: số function (giới hạn 12 Vercel Hobby), kiểm passcode/hạn mức/rate-limit, lỗi xử lý, secret không lộ ở client, chỗ thiếu test. KHÔNG gọi api thật. KHÔNG in giá trị secret. Mã mục: TA.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ.**
- Chỉ sửa file trong Owns. Cần đổi file khác (core, index.html, base.css, data-manifest) thì ghi đề xuất vào Notes, không tự sửa.
- File data: chỉ THÊM, không sửa/xoá mục có sẵn. Không backtick, không `${` trong template literal.
- Kiến thức phải đúng (Java 17/21/25, Spring Boot 3.x/4.x). Không chắc thì viết ở mức nguyên lý.
- KHÔNG commit, không git stash/checkout/reset.

## Nghiệm thu
Chỉ ĐỌC code/data (dùng node -e, grep; không đọc nguyên file data lớn), chỉ GHI file trong Owns. Định dạng giống docs/drafts/plan-v5/analyze-ux-flow.md: `# Khu vực`, tóm tắt 5–10 câu, `## Điểm mạnh`, `## Lỗ hổng & đề xuất` mỗi mục `### <MÃ>-NN — tiêu đề` + Tác động (high/medium/low) · Effort (S/M/L) · Ai làm (free-agent/integrator/user) + Bằng chứng (file, số đếm) + Đề xuất cụ thể (file nào, bao nhiêu mục). 8–15 mục, không đoán, không trùng với 2 báo cáo đã có trong docs/drafts/plan-v5/. KHÔNG commit.
Xong: `Status: DONE`.

## Notes

Đã viết báo cáo vào docs/drafts/plan-v5/audit-tech-api.md với 11 mục TA-01..TA-11:
- TA-01: 11/12 hàm Vercel Hobby đã dùng, chỉ còn 1 chỗ (high/S).
- TA-02: Chưa có test tự động cho bất kỳ hàm api/ nào (medium/M).
- TA-03: Rate limit per-IP chỉ đúng trong mỗi serverless instance (medium/S).
- TA-04: APP_PASSCODE lưu plaintext trong localStorage (medium/S).
- TA-05: interview.js ký token bằng SUPABASE_SECRET_KEY/APP_PASSCODE nếu thiếu INTERVIEW_SECRET (low/S).
- TA-06: ai.js fetch không có timeout client-side (medium/S).
- TA-07: digest.js và news.js công khai đọc-only (low/S, theo thiết kế).
- TA-08: Thiếu header bảo mật trên API response (low/M).
- TA-09: /api/run phụ thuộc Wandbox miễn phí, chưa hiển thị lượt chạy còn lại (medium/M).
- TA-10: Không có circuit breaker client-side khi hết lượt AI (low/M).
- TA-11: /api/me xóa tài khoản không yêu cầu xác nhận lại (medium/S).

Không gọi API thật, không in giá trị secret, không commit, không sửa file ngoài Owns.
Reviewed-by: verify-only (code/UI task)
