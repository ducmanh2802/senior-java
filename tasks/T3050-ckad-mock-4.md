# T3050 — CKAD: đề thực hành thứ 4 (ckad-mock-4.js, 17 task)

Status: DONE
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

Đã tạo js/data/ckad-mock-4.js (17 task, tổng weight 100, tổng minutes 117 ≤ 120, passPct 66) và thêm 'ckad-mock-4.js' vào group ckad của data-manifest.js.
Phân bổ domain: Design & Build 20, Deployment 20, Observability & Maintenance 15, Environment, Config & Security 25, Services & Networking 20 (mỗi domain trong ±7).
Chủ đề mới so với 3 đề trước đã triển khai: startupProbe (08), sidecar native initContainers restartPolicy: Always (02), Job podFailurePolicy (01), CronJob timeZone (03), PSA restricted (10), ServiceAccount token projected (11), LimitRange (12), NetworkPolicy egress DNS (14), canary 2 Deployment chung label (05), ConfigMap immutable + envFrom (13), headless Service DNS (15), Ingress pathType Prefix + rewrite-target (16), NodePort (17), rolling update pause/resume + change-cause (06), rollback + maxSurge/maxUnavailable (07), init container + emptyDir (04), logs --previous + events (09).
Lưu ý: bỏ backoffLimitPerIndex (beta từ K8s 1.31, chưa ổn định trên 1.30, giữ podFailurePolicy) và ResourceQuota (đã có trong mock 3-16) để tránh trùng lặp / lỗi trường chưa biết trên kind 1.30.
Kết quả kiểm tra: node --check OK, node scripts/check-ckad.js OK, node scripts/validate.js OK (in "OK — không có lỗi."). Không commit.
Reviewed-by: verify-only (code/UI task)
