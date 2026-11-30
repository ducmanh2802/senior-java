# T3050 — CKAD: đề thực hành thứ 4 (ckad-mock-4.js, 17 task)

Status: TODO
Agent: kilo
Owns: `js/data/ckad-mock-4.js`, `js/core/data-manifest.js`

Người học làm hết 3 đề và muốn thêm (người thi thật luyện 8–10 đề). Viết đề `ckad-4` mới, **tự viết**, không chép đề từ killer.sh/KodeKloud/ckad-dojo.

## Làm
- Đọc kỹ `docs/CKAD-MOCK.md` và mẫu `js/data/ckad-mock-3.js`; tạo `js/data/ckad-mock-4.js` cùng cấu trúc, **17 task**, phân bổ đúng trọng số domain của CKAD trong docs, độ khó mức killer.sh, mỗi task có setup / verify (in `RESULT passed/total`) / solution chạy được trên kind.
- Chủ đề **chưa có** trong 3 đề trước (đọc chúng): ví dụ startupProbe, sidecar native (initContainers restartPolicy: Always), Job podFailurePolicy / backoffLimitPerIndex, CronJob timeZone, Pod Security Admission (restricted), ServiceAccount token projected, ResourceQuota + LimitRange, NetworkPolicy egress DNS, Ingress pathType, Helm upgrade/rollback, kustomize overlay, `kubectl debug`, canary bằng 2 Deployment chung label. Chỉ dùng tính năng ổn định ở Kubernetes ≥ 1.30.
- Thêm `'ckad-mock-4.js'` vào group `ckad` trong `js/core/data-manifest.js` (chỉ dòng đó).

## Nghiệm thu
`node --check js/data/ckad-mock-4.js`; `node scripts/check-ckad.js` OK; `node scripts/validate.js` OK. Không commit.
Xong: `Status: DONE` + Notes.

## Notes
