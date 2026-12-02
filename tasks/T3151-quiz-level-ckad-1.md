# T3151 — Gắn độ khó (level) cho mọi câu trắc nghiệm trong quiz-ckad-1.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ckad-1.js`

File `js/data/quiz-ckad-1.js` có **40 câu** (topic: devops). Bài test năng lực `#/assess` trộn câu dễ/khó theo field `level` của câu trắc nghiệm
và tính điểm có trọng số (mid 1 · senior 1.5 · lead 2), xem AGENTS.md mục 4 ("Câu trắc nghiệm") và `docs/ASSESS.md` (T3138).
Nhiệm vụ: gắn `level: 'mid' | 'senior' | 'lead'` cho **MỌI** câu trong file, đúng với độ khó thật.

## Các bước
1. Xem gợi ý (chỉ in ra, không ghi file):
   `node scripts/tag-quiz-level.js --file js/data/quiz-ckad-1.js`
   Mỗi dòng: id, level gợi ý, điểm heuristic và lý do (multi, độ dài, từ khoá). Heuristic chỉ là điểm khởi đầu.
2. **Đọc từng câu và tự quyết định độ khó thật**, đừng nhận gợi ý một cách mù quáng. Thước đo:
   - **mid**: kiến thức nền, một khái niệm, một API/lệnh, đọc code ngắn có một bẫy quen thuộc; dev 2–4 năm phải trả lời được.
   - **senior**: hiểu cơ chế bên trong, debug/tuning, sự cố production, nhiều yếu tố tương tác (concurrency, transaction, cache…), câu (Chọn N) khó.
   - **lead**: quyết định kiến trúc / trade-off giữa nhiều phương án, chi phí, vận hành ở quy mô lớn, rủi ro tổ chức/migration.
3. Ghi vào file: `node scripts/tag-quiz-level.js --file js/data/quiz-ckad-1.js --apply` (chỉ chèn `level: '…'` ngay sau `topic: '…'` cho câu chưa có level,
   không đổi gì khác; script tự từ chối nếu file lỗi cú pháp). Sau đó **sửa tay giá trị level** của những câu bạn thấy gợi ý sai.
   Hoặc bỏ qua `--apply` và tự thêm `level: '…',` ngay sau `topic: '…',` cho từng câu.
4. Phân bố mục tiêu cho cả file: khoảng **30% mid / 50% senior / 20% lead** (lệch ±10% được nếu nội dung file thật sự dễ/khó hơn; ghi lý do vào Notes).
   Kiểm tra: `node scripts/tag-quiz-level.js --file js/data/quiz-ckad-1.js --summary` → dòng "đã gắn level: 40/40 (mid … · senior … · lead …)".

## Luật
- Đọc AGENTS.md trước (mục 2, 4).
- **Chỉ thêm/sửa field `level`** trong file sở hữu. Không sửa q, options, answer, explain, không thêm/xoá câu, không sửa file khác.
- Không chạy `--apply` cho file khác. Đếm số câu trước/sau phải bằng nhau (40).

## Nghiệm thu
`node --check js/data/quiz-ckad-1.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi số câu mid / senior / lead và các câu đã đổi so với gợi ý (vài ví dụ kèm lý do).

## Notes
Phân bố cuối: **mid 17 (42.5%) · senior 17 (42.5%) · lead 6 (15%)**. CKAD question bank thiên về kiến thức thực hành (lệnh, API, manifest) nên mid/senior chiếm đa số; lead chỉ dành cho câu về kiến trúc/triển khai quy mô (canary, NetworkPolicy zero-trust, immutable config, cluster migration, egress control, incident response).

Các câu đã đổi so với gợi ý heuristic (34 mid / 5 senior / 1 lead):
- 003: mid→senior (native sidecar K8s 1.29+ pattern mới, hiểu lifecycle sidecar)
- 005: mid→senior (CronJob concurrencyPolicy: Forbid — scheduling production, tránh job chồng)
- 007: mid→senior (RollingUpdate maxSurge/maxUnavailable — chiến lược zero-downtime deployment)
- 009: mid→lead (Canary 2 Deployment shared selector — kiến trúc traffic splitting)
- 012: mid→senior (Readiness fail → remove endpoints — tác động traffic production)
- 013: mid→senior (kubectl logs --previous — debug production container crash)
- 015: mid→senior (Startup probe disable liveness/readiness — tương tác 3 probe)
- 022: mid→senior (Empty Endpoints debugging — selector + readiness interaction)
- 024: mid→senior (Ingress rewrite-target — cấu hình routing production ingress-nginx)
- 025: mid→lead (NetworkPolicy default deny ingress — kiến trúc zero-trust network)
- 027: mid→senior (Liveness fail → container restart — hành vi production quan trọng)
- 028: mid→senior (rollout pause — kiểm soát deployment production)
- 029: mid→senior (kubectl top cần metrics-server — observability production)
- 030: mid→lead (ConfigMap immutable — pattern immutable infrastructure)
- 031: mid→senior (Ingress pathType Prefix — routing production)
- 034: mid→lead (Ingress API migration v1beta1→v1 — chiến lược upgrade cluster)
- 036: mid→lead (NetworkPolicy egress DNS/HTTPS — kiến trúc egress control)
- 037: mid→senior (Job backoffLimit — retry policy batch production)
- 039: lead (giữ nguyên — methodology debug CrashLoopBackOff incident response)
Reviewed-by: kilo (T3151R)
