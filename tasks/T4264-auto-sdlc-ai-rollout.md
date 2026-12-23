# T4264 — Kịch bản SDLC: đưa AI coding assistant vào team 25 dev ở ngân hàng

Status: DONE
Agent: kilo
Owns: `js/data/sdlc.js`

## Việc cần làm
Thêm `sdlc-013` (level lead, domain 'Ngân hàng / Engineering productivity') theo AGENTS.md mục 16, mẫu `sdlc-001`. Không trùng sdlc-007 (trợ lý AI tổng đài) và sdlc-012 (tóm tắt khiếu nại): đây là triển khai AI **cho quy trình phát triển**, không phải tính năng AI cho khách.
8 giai đoạn nối nhau:
- requirement: ban lãnh đạo muốn "tăng 30% năng suất bằng AI"; làm rõ mục tiêu đo được, ràng buộc bảo mật/tuân thủ.
- analysis: baseline (lead time, tỉ lệ làm lại, bug lọt, thời gian review), rủi ro (lộ dữ liệu, license, code kém chất lượng).
- design: AI gateway nội bộ, chặn secret, audit log, file hướng dẫn repo cho AI, PR template ghi phần AI sinh.
- dev: pre-commit/CI check (secret scan, test coverage tối thiểu cho code mới), artifact java/yaml thật.
- review: checklist review code AI, ví dụ PR bị bắt lỗi.
- test: pilot 2 squad 4 tuần, A/B so với baseline, số liệu.
- deploy: rollout dần, đào tạo, chính sách.
- bugfix: sự cố bắt nguồn từ một giả định ở bước trước (ví dụ: rule chặn secret bỏ sót một định dạng → key lọt vào prompt; hoặc metric năng suất đo sai khuyến khích PR to).
interview: STAR có số liệu + ≥ 4 câu hỏi/đáp.

## Luật chung
- Đọc AGENTS.md (mục 4–6 và mục riêng của loại nội dung bên dưới) + bài mẫu được chỉ định. Chỉ sửa file Owns, chỉ THÊM, không sửa mục đã có. Không commit.
- Công ty/nhân vật HƯ CẤU. Không gắn `seen`. Không bịa tính năng/giá của sản phẩm AI cụ thể; nói ở mức nguyên lý khi không chắc. `refs` chỉ khi đã chạy `node scripts/check-links.mjs`.
- Không trùng nội dung đã có: grep q-ai.js (ai-193..200 về quy trình dùng AI coding assistant), q-soft.js (behavioral-141..148), lessons-ai.js trước khi viết.

## Nghiệm thu
`node scripts/build-light-index.js`; `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/T4264-auto-sdlc-ai-rollout.md` → OK. Xong: `Status: DONE` + Notes.

## Notes
- Đã thêm `sdlc-013` (level lead, domain 'Ngân hàng / Engineering productivity'): kịch bản triển khai AI coding assistant cho 25 dev ở ngân hàng, 8 giai đoạn nối nhau (requirement→bugfix), STAR interview 6 câu, artifact java/yaml. check-owned OK, validate OK.
Reviewed-by: verify-only (code/UI task)
