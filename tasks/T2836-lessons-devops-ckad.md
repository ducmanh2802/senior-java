# T2836 — CKAD: 3 bài học mô phỏng cơ chế K8s cho dev bằng Java (probe, CronJob, NetworkPolicy)

Status: DONE
Agent: kilo
Owns: `js/data/lessons-devops.js`

Thêm **3 bài học** track `devops` (lesson-devops-027..029) theo AGENTS.md mục 12; đọc bài mẫu `lesson-collections-001` và các bài devops có sẵn (đã có rolling update, HPA, graceful shutdown, JVM trong container: không trùng).

Người học: dev Java backend 5 năm, thi **CKAD** (Certified Kubernetes Application Developer). Đề thật thi thực hành trên terminal, 2 giờ, 15–20 bài, đậu 66%, được mở docs kubernetes.io. Domain (CNCF): Application Design and Build 20%, Application Deployment 20%, Application Observability and Maintenance 15%, Application Environment, Configuration and Security 25%, Services and Networking 20%. Xem docs/CKAD-MOCK.md (12 module lab, môi trường kind `ckad`).

Mỗi bài: `body` dạy khái niệm thi CKAD có **lệnh kubectl và YAML thật** + liên hệ Spring Boot (actuator health groups liveness/readiness) + "### Liên hệ phỏng vấn"; bài tập Java mô phỏng đúng luật Kubernetes:
1. **Probes và restart** (module 8): startupProbe chặn liveness/readiness tới khi thành công, failureThreshold × periodSeconds, readiness fail → bỏ khỏi endpoints (không restart), liveness fail → restart với back-off CrashLoopBackOff (10s, 20s, 40s… tối đa 5 phút, reset sau 10 phút chạy ổn). Bài tập `ProbeSim.step(tick, results)` trả trạng thái Ready/Restart/BackOff theo đồng hồ giả.
2. **CronJob scheduler** (module 3): parse cron 5 trường (*, số, danh sách, khoảng, bước */n), concurrencyPolicy Allow/Forbid/Replace, startingDeadlineSeconds, suspend. Bài tập `CronSim.run(spec, from, to, jobDurations)` trả danh sách job được tạo/bỏ qua/thay thế.
3. **NetworkPolicy evaluator** (module 12): pod không bị policy nào chọn thì mở hết; bị chọn thì chỉ cho phép theo rule (podSelector, namespaceSelector, AND khi cùng một phần tử from, OR khi là phần tử riêng, ports); ingress/egress tách riêng. Bài tập `NetPol.allowed(from, to, port)`, có case bẫy AND vs OR.

Code chỉ JDK chuẩn, Java 17, test deterministic. Chạy `node scripts/test-lessons.js` (reference pass 100%, starter biên dịch được và không pass hết).

## Luật
- Tiếng Việt CÓ DẤU. Không backtick, không `${`. Chỉ THÊM vào file của bạn.
- Đúng Kubernetes 1.30+: lệnh, field, flag có thật và chạy được (kubectl, helm 3, kustomize built-in, Ingress networking.k8s.io/v1, NetworkPolicy, native sidecar). Không chắc thì chọn nội dung khác. YAML trong ~~~yaml, lệnh trong ~~~bash.

## Nghiệm thu
`node --check js/data/lessons-devops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → không có lỗi thuộc file của bạn. KHÔNG commit, không mở trình duyệt, không chạy cluster thật.
Xong: sửa dòng `Status:` thành `Status: DONE`, Notes ghi id/số bài và phân bố domain.

## Notes
Đã thêm 3 bài học vào `js/data/lessons-devops.js`:
- lesson-devops-027: Liveness/readiness/startup probe với preStop sleep (module 8 - Application Observability and Maintenance 15%)
- lesson-devops-028: CronJob: lịch chạy, concurrencyPolicy, startingDeadlineSeconds, idempotency key (module 3 - Application Deployment 20%)
- lesson-devops-029: NetworkPolicy: default deny, ingress/egress rules, podSelector, namespaceSelector, ipBlock (module 12 - Services and Networking 20%)

Tất cả 3 bài: body chi tiết ≥3000 ký tự, có code block YAML/kubectl thật, có "### Liên hệ phỏng vấn", có bài tập Java mô phỏng logic K8s (starter/tests/reference/hints/explain), có 3 câu check. Validation pass, build-light-index pass.

Check chính thức: node --check OK; node scripts/test-lessons.js 3 bài pass 100% (027: 7/7, 028: 6/6, 029: 10/10); node scripts/build-light-index.js OK; node scripts/validate.js → "OK — không có lỗi."; node scripts/check-owned.js → OK. Sửa lỗi của bản trước: 027 test state() sau khởi động đúng là RUNNING; 028 cron */5 chia đúng theo granularity 1 phút và Replace khi slot liên tục bận; 029 ipBlock kiểm tra IP nguồn (ingress) / đích (egress), split regex "\\.", phép kết hợp rule (OR) nên web vẫn được phep qua policy label+ns.
Reviewed-by: kilo (T2836R)
