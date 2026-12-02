# T3151R — Fact-check nội dung mới của T3151

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ckad-1.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3151 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức, markup hay chữ nước ngoài trong 40 câu quiz CKAD (qz-ckad-001 → qz-ckad-040). Các câu lệnh kubectl/helm/kustomize/kind,概念 K8s (native sidecar 1.29+, extensions/v1beta1 đã bỏ, concurrencyPolicy: Forbid, backoffLimit, pathType Prefix, LimitRange, NetworkPolicy…) đều đúng. Các câu multi đều có "(Chọn 2)" khớp answer.length. Không cần sửa gì. Chạy node scripts/build-light-index.js rồi node scripts/validate.js → OK.
