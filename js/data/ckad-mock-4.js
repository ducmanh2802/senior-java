/* CKAD hands-on mock exam 4 (docs/CKAD-MOCK.md) — killer.sh-level difficulty, original tasks (T3050). */
(function () {
  'use strict';
  const H = `P=0; T=0
ok() { P=$((P+1)); T=$((T+1)); echo "PASS $1"; }
ko() { T=$((T+1)); echo "FAIL $1: $2"; }
`;
  const CTX = 'Context: {{kubectl config use-context kind-ckad}}\n\n';

  (window.CKAD_EXAMS = window.CKAD_EXAMS || []).push({
    id: 'ckad-4',
    title: 'Đề thi thử CKAD thực hành số 4',
    minutes: 120,
    passPct: 66,
    intro: `**Đề số 4** tập trung vào các chủ đề chưa đủ trong đề 1–3: Job với podFailurePolicy, sidecar gốc (init container restartPolicy: Always), CronJob múi giờ, NetworkPolicy egress DNS, Pod Security Admission (restricted), ServiceAccount token dự án, LimitRange, canary bằng 2 Deployment chung nhãn. 17 bài, 120 phút, đậu khi đạt 66%. Mọi bài chạy trên cluster kind tên ckad, đây là đề tự soạn để luyện, không sao chép đề kỳ thi chính thức.

### Môi trường: một cluster kind tên ckad

Tạo file {{kind-ckad.yaml}} (1 control-plane + 2 worker, tắt CNI mặc định để cài Calico, mapping cổng 80/443):

~~~yaml
kind: Cluster
apiVersion: kind.x-k8s.io/v1alpha4
name: ckad
networking:
  disableDefaultCNI: true
  podSubnet: 192.168.0.0/16
nodes:
- role: control-plane
  kubeadmConfigPatches:
  - |
    kind: InitConfiguration
    nodeRegistration:
      kubeletExtraArgs:
        node-labels: "ingress-ready=true"
  extraPortMappings:
  - containerPort: 80
    hostPort: 80
  - containerPort: 443
    hostPort: 443
- role: worker
- role: worker
~~~

~~~bash
kind create cluster --config kind-ckad.yaml          # context: kind-ckad
kubectl create -f https://raw.githubusercontent.com/projectcalico/calico/v3.28.0/manifests/calico.yaml
kubectl -n kube-system rollout status ds/calico-node --timeout=300s
kubectl apply -f https://kind.sigs.k8s.io/examples/ingress/deploy-ingress-nginx.yaml
kubectl -n ingress-nginx wait --for=condition=Ready pod -l app.kubernetes.io/component=controller --timeout=180s
sudo mkdir -p /opt/ckad && sudo chown "$(id -u):$(id -g)" /opt/ckad
~~~

### Cách làm từng bài

1. Chép script **setup** của bài vào file rồi chạy {{bash setup.sh}}. Setup idempotent: chạy lại đưa bài về trạng thái ban đầu.
2. Làm bài chỉ dùng terminal và tài liệu kubernetes.io, helm.sh.
3. Chạy script **verify**: in {{PASS tên}} / {{FAIL tên: chi tiết}}, dòng cuối {{RESULT đạt/tổng}}.
4. Mọi namespace của đề bắt đầu bằng {{m4-}}; dọn sau khi luyện: {{kubectl get ns -o name | grep m4- | xargs kubectl delete}}.

> Mẹo: cứ như trong phòng thi, chạy dòng Context đầu mỗi bài (kind-ckad) và để ý namespace. Bài khó thì đánh dấu và quay lại sau.`,
    tasks: [
      // ---------------------------------------------------------------- 01 Job podFailurePolicy
      {
        id: 'ckad-4-01', no: 1, domain: 'Design & Build', weight: 6, env: 'kind', minutes: 7,
        title: 'Job hoàn tất 4 lần, giới hạn retry và fail nhanh khi lỗi',
        task: CTX + `Trong namespace {{m4-batch}} tạo Job {{invoice-gen}}:
- image {{busybox:1.36}}, container tên {{invoice}}, lệnh {{sh -c "echo invoice; sleep 2"}}
- {{completions: 4}}, {{parallelism: 2}}, {{backoffLimit: 3}}, {{activeDeadlineSeconds: 100}}, {{restartPolicy: Never}}
- {{podFailurePolicy}}: nếu container thoát mã 1 thì đánh dấu FailJob ngay (không retry thêm)

Đợi Job Complete, sau đó ghi log **tất cả** pod thuộc Job vào {{/opt/ckad/m4-01/logs.txt}}, mỗi dòng {{invoice <tên pod>}}.`,
        setup: `kubectl create ns m4-batch --dry-run=client -o yaml | kubectl apply -f -
kubectl delete job invoice-gen -n m4-batch --ignore-not-found
mkdir -p /opt/ckad/m4-01 && rm -f /opt/ckad/m4-01/logs.txt
kubectl apply -f - <<'EOF'
apiVersion: batch/v1
kind: Job
metadata:
  name: invoice-gen
  namespace: m4-batch
spec:
  completions: 4
  parallelism: 2
  backoffLimit: 3
  activeDeadlineSeconds: 100
  podFailurePolicy:
    rules:
    - action: FailJob
      onExitCodes:
      - 1
  template:
    spec:
      restartPolicy: Never
      containers:
      - name: invoice
        image: busybox:1.36
        command: ["sh", "-c", "echo invoice; sleep 2"]
EOF`,
        verify: H + `NS=m4-batch
J=$(kubectl get job invoice-gen -n $NS -o jsonpath='{.spec.completions} {.spec.parallelism} {.spec.backoffLimit} {.spec.activeDeadlineSeconds}' 2>/dev/null)
[ "$J" = "4 2 3 100" ] && ok job-spec || ko job-spec "spec='$J'"
PF=$(kubectl get job invoice-gen -n $NS -o jsonpath='{.spec.podFailurePolicy.rules[0].action} {.spec.podFailurePolicy.rules[0].onExitCodes[0]}' 2>/dev/null)
[ "$PF" = "FailJob 1" ] && ok pod-failure-policy || ko pod-failure-policy "got '$PF'"
C=$(kubectl get job invoice-gen -n $NS -o jsonpath='{.spec.template.spec.containers[0].name} {.spec.template.spec.containers[0].image} {.spec.template.spec.restartPolicy}' 2>/dev/null)
[ "$C" = "invoice busybox:1.36 Never" ] && ok container || ko container "got '$C'"
kubectl wait --for=condition=complete job/invoice-gen -n $NS --timeout=90s >/dev/null 2>&1 && ok complete || ko complete "Job chưa Complete"
S=$(kubectl get job invoice-gen -n $NS -o jsonpath='{.status.succeeded}' 2>/dev/null)
[ "$S" = "4" ] && ok succeeded || ko succeeded "succeeded=$S"
N=$(grep -c '^invoice ' /opt/ckad/m4-01/logs.txt 2>/dev/null)
[ "$N" -ge 4 ] 2>/dev/null && ok logs-file || ko logs-file "cần ≥ 4 dòng 'invoice ...', có '$N'"
echo "RESULT $P/$T"`,
        solution: `**Ý chính:** Job không có cờ CLI cho completions/parallelism/podFailurePolicy, nên sinh YAML bằng {{kubectl create job $do}} rồi bổ sung field, hoặc viết đủ YAML tay.

~~~bash
kubectl config use-context kind-ckad
kubectl create job invoice-gen -n m4-batch --image=busybox:1.36 $do \\
  -- sh -c 'echo invoice; sleep 2' > /opt/ckad/m4-01/job.yaml
# sửa job.yaml: thêm completions: 4, parallelism: 2, backoffLimit: 3, activeDeadlineSeconds: 100,
# restartPolicy: Never, podFailurePolicy.failJob khi onExitCodes: [1]
kubectl apply -f /opt/ckad/m4-01/job.yaml
kubectl wait --for=condition=complete job/invoice-gen -n m4-batch --timeout=120s
kubectl logs -n m4-batch -l job-name=invoice-gen > /opt/ckad/m4-01/logs.txt
~~~

**Vì sao:** {{activeDeadlineSeconds}} giới hạn thời gian **cả Job** (hết hạn → mọi pod dừng, Job Failed reason DeadlineExceeded); {{backoffLimit}} giới hạn retry pod lỗi. {{podFailurePolicy}} cho phép fail ngayJob khi container thoát mã lỗi nhất định (ví dụ 1) thay vì chờ hết backoffLimit, giúp không lãng phí thời gian thi. Pod của Job gắn nhãn {{job-name}}, nên {{kubectl logs -l job-name=}} gom log mọi pod. Phải chờ Job Complete trước khi ghi log, nếu không pod mới tạo ra log chưa đủ.

> Mẹo tiết kiệm thời gian: {{kubectl explain job.spec.podFailurePolicy}} tra tên field nhanh hơn mở docs.`,
        refs: [{ type: 'doc', title: 'Jobs', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/job/' }],
        tags: ['job', 'podFailurePolicy', 'completions', 'parallelism', 'logs'],
      },
      // ---------------------------------------------------------------- 02 sidecar native
      {
        id: 'ckad-4-02', no: 2, domain: 'Design & Build', weight: 6, env: 'kind', minutes: 7,
        title: 'Sidecar gốc: init container restartPolicy Always đọc log chung',
        task: CTX + `Trong namespace {{m4-sidecar}} tạo Pod {{log-shipper}}:
- volume dùng chung {{emptyDir}} tên {{logs}}
- init container {{sidecar-log}} image {{busybox:1.36}}, {{restartPolicy: Always}}, mount {{/logs}} **chỉ đọc**, lệnh {{tail -F /logs/app.log}}
- container chính {{app}} image {{busybox:1.36}}, mỗi 2 giây ghi dòng {{tick}} vào {{/var/log/app/app.log}}, mount {{/var/log/app}}

Pod phải Running và container {{sidecar-log}} có thể đọc được {{tick}} từ container {{app}} qua volume dùng chung.`,
        setup: `kubectl create ns m4-sidecar --dry-run=client -o yaml | kubectl apply -f -
kubectl delete pod log-shipper -n m4-sidecar --ignore-not-found --wait=true
kubectl apply -f - <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: log-shipper
  namespace: m4-sidecar
spec:
  initContainers:
  - name: sidecar-log
    image: busybox:1.36
    restartPolicy: Always
    command: ["sh", "-c", "tail -F /logs/app.log"]
    volumeMounts:
    - name: logs
      mountPath: /logs
      readOnly: true
  containers:
  - name: app
    image: busybox:1.36
    command: ["sh", "-c", "while true; do echo tick >> /var/log/app/app.log; sleep 2; done"]
    volumeMounts:
    - name: logs
      mountPath: /var/log/app
  volumes:
  - name: logs
    emptyDir: {}
EOF`,
        verify: H + `NS=m4-sidecar
kubectl wait --for=condition=Ready pod/log-shipper -n $NS --timeout=60s >/dev/null 2>&1 && ok pod-ready || ko pod-ready "pod log-shipper chưa Ready"
IC=$(kubectl get pod log-shipper -n $NS -o jsonpath='{.spec.initContainers[0].name} {.spec.initContainers[0].image} {.spec.initContainers[0].restartPolicy}' 2>/dev/null)
[ "$IC" = "sidecar-log busybox:1.36 Always" ] && ok sidecar-init || ko sidecar-init "init='$IC'"
CN=$(kubectl get pod log-shipper -n $NS -o jsonpath='{.spec.containers[*].name}' 2>/dev/null)
[ "$CN" = "app" ] && ok app-container || ko app-container "containers='$CN'"
RO=$(kubectl get pod log-shipper -n $NS -o jsonpath='{.spec.initContainers[0].volumeMounts[?(@.mountPath=="/logs")].readOnly}' 2>/dev/null)
VN=$(kubectl get pod log-shipper -n $NS -o jsonpath='{.spec.volumes[*].name}' 2>/dev/null)
[ "$RO" = "true" ] && echo "$VN" | grep -qw logs && ok shared-volume || ko shared-volume "sidecar phải mount logs readOnly tại /logs"
sleep 3
kubectl logs log-shipper -c sidecar-log -n $NS --tail=5 2>/dev/null | grep -q tick && ok sidecar-reads || ko sidecar-reads "sidecar chưa đọc được tick"
echo "RESULT $P/$T"`,
        solution: `Từ Kubernetes 1.29, init container có thể đặt {{restartPolicy: Always}} → trở thành **sidecar gốc**: chạy cùng vòng đời pod, khởi động trước container chính và được khởi động lại nếu thoát. Cả hai mount cùng emptyDir nên app ghi ở {{/var/log/app}} thì sidecar thấy ở {{/logs}}. {{tail -F}} (F hoa) chờ file xuất hiện và theo dõi, khác {{tail -f}} thường thoát nếu file chưa có.

~~~bash
kubectl config use-context kind-ckad
kubectl get pod log-shipper -n m4-sidecar -o yaml   # xem restartPolicy: Always trên init container
kubectl logs log-shipper -c sidecar-log -n m4-sidecar -f   # xem log tick streaming
~~~

**Vì sao:** sidecar không phải container riêng biệt pod; nó là init container đặc biệt, trạng thái báo trong {{status.initContainerStatuses}}. Nên để các tập lệnh đọc log, đồng bộ file, proxy cục bộ… mà không sửa image chính. Hạn chế: sidecar không thể xoá riêng mà chỉ khi xoá pod.

> Mẹo tiết kiệm thời gian: pod kẹt {{PodInitializing}} thì xem log **init container** bằng {{-c <tên>}}, không phải container chính.`,
        refs: [{ type: 'doc', title: 'Init Containers', url: 'https://kubernetes.io/docs/concepts/workloads/pods/init-containers/' }],
        tags: ['sidecar', 'initContainers', 'restartPolicy', 'emptyDir', 'multi-container'],
      },
      // ---------------------------------------------------------------- 03 CronJob timeZone
      {
        id: 'ckad-4-03', no: 3, domain: 'Design & Build', weight: 4, env: 'kind', minutes: 6,
        title: 'CronJob chạy theo múi giờ Việt Nam, không chồng lpth',
        task: CTX + `Trong namespace {{m4-cron}} tạo CronJob {{db-backup}}:
- image {{busybox:1.36}}, container {{backup}}, lệnh {{sh -c "echo backup $(date)"}}
- {{schedule: "0 2 * * *"}} theo múi giờ {{timeZone: Asia/Ho_Chi_Minh}}
- {{concurrencyPolicy: Forbid}} (chạy trước chưa xong thì bỏ lượt sau)
- không suspend, jobTemplate có {{restartPolicy: Never}} và {{activeDeadlineSeconds: 3600}}

Kiểm tra spec CronJob đúng các giá trị trên.`,
        setup: `kubectl create ns m4-cron --dry-run=client -o yaml | kubectl apply -f -
kubectl delete cronjob db-backup -n m4-cron --ignore-not-found
kubectl apply -f - <<'EOF'
apiVersion: batch/v1
kind: CronJob
metadata:
  name: db-backup
  namespace: m4-cron
spec:
  schedule: "0 2 * * *"
  timeZone: "Asia/Ho_Chi_Minh"
  concurrencyPolicy: Forbid
  suspend: false
  jobTemplate:
    spec:
      template:
        spec:
          restartPolicy: Never
          activeDeadlineSeconds: 3600
          containers:
          - name: backup
            image: busybox:1.36
            command: ["sh", "-c", "echo backup $(date)"]
EOF`,
        verify: H + `NS=m4-cron
S=$(kubectl get cronjob db-backup -n $NS -o jsonpath='{.spec.schedule} {.spec.timeZone} {.spec.concurrencyPolicy} {.spec.suspend}' 2>/dev/null)
[ "$S" = "0 2 * * * Asia/Ho_Chi_Minh Forbid false" ] && ok spec || ko spec "spec='$S'"
JT=$(kubectl get cronjob db-backup -n $NS -o jsonpath='{.spec.jobTemplate.spec.template.spec.restartPolicy} {.spec.jobTemplate.spec.template.spec.activeDeadlineSeconds}' 2>/dev/null)
[ "$JT" = "Never 3600" ] && ok job-template || ko job-template "jobTemplate='$JT'"
C=$(kubectl get cronjob db-backup -n $NS -o jsonpath='{.spec.jobTemplate.spec.template.spec.containers[0].name} {.spec.jobTemplate.spec.template.spec.containers[0].image}' 2>/dev/null)
[ "$C" = "backup busybox:1.36" ] && ok container || ko container "got '$C'"
echo "RESULT $P/$T"`,
        solution: `~~~bash
kubectl config use-context kind-ckad
kubectl create cronjob db-backup -n m4-cron --image=busybox:1.36 --schedule="0 2 * * *" $do \\
  -- sh -c 'echo backup $(date)' > /opt/ckad/m4-03/cron.yaml
# sửa cron.yaml: thêm timeZone: Asia/Ho_Chi_Minh, concurrencyPolicy: Forbid,
# restartPolicy: Never, activeDeadlineSeconds: 3600 trong jobTemplate
kubectl apply -f /opt/ckad/m4-03/cron.yaml
kubectl get cronjob db-backup -n m4-cron -o yaml
~~~

**Vì sao:** {{schedule}} dùng cron UTC nếu không có {{timeZone}}; thêm {{timeZone}} để cron chạy theo giờ địa phương (Asia/Ho_Chi_Minh = UTC+7). {{concurrencyPolicy: Forbid}} tránh nhiều lần chạy cùng lúc chồng lên nhau. {{activeDeadlineSeconds}} dừng job chạy quá lâu, tránh treo hàng đợi. CronJob tạo Job tự động, mỗi Job có nhiều pod nếu parallelism > 1, nhưng ở đây chỉ 1 pod.

> Mẹo tiết kiệm thời gian: {{kubectl explain cronjob.spec.timeZone}} xác nhận field được hỗ trợ trên phiên bản cluster trước khi dùng.`,
        refs: [{ type: 'doc', title: 'CronJobs', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/' }],
        tags: ['cronjob', 'timeZone', 'concurrencyPolicy', 'schedule'],
      },
      // ---------------------------------------------------------------- 04 init container + emptyDir
      {
        id: 'ckad-4-04', no: 4, domain: 'Design & Build', weight: 4, env: 'kind', minutes: 6,
        title: 'Init container tạo file cấu hình, container chính đọc qua emptyDir',
        task: CTX + `Trong namespace {{m4-files}} tạo Pod {{config-server}}:
- init container {{gen-config}} image {{busybox:1.36}} ghi {{color=blue}} vào file {{app.cfg}} trong volume dùng chung
- container chính {{server}} image {{busybox:1.36}} đọc file đó và in ra, biến môi trường {{APP_CFG_PATH=/data/app.cfg}}
- volume dùng chung là {{emptyDir}} tên {{data}}, init container mount ghi, container chính mount **chỉ đọc**

Pod phải Running và container {{server}} in được nội dung file.`,
        setup: `kubectl create ns m4-files --dry-run=client -o yaml | kubectl apply -f -
kubectl delete pod config-server -n m4-files --ignore-not-found --wait=true
kubectl apply -f - <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: config-server
  namespace: m4-files
spec:
  initContainers:
  - name: gen-config
    image: busybox:1.36
    command: ["sh", "-c", "echo color=blue > /data/app.cfg && sleep 1"]
    volumeMounts:
    - name: data
      mountPath: /data
  containers:
  - name: server
    image: busybox:1.36
    command: ["sh", "-c", "cat /data/app.cfg; sleep 86400"]
    env:
    - name: APP_CFG_PATH
      value: /data/app.cfg
    volumeMounts:
    - name: data
      mountPath: /data
      readOnly: true
  volumes:
  - name: data
    emptyDir: {}
EOF`,
        verify: H + `NS=m4-files
kubectl wait --for=condition=Ready pod/config-server -n $NS --timeout=60s >/dev/null 2>&1 && ok pod-ready || ko pod-ready "pod config-server chưa Ready"
IC=$(kubectl get pod config-server -n $NS -o jsonpath='{.spec.initContainers[0].name} {.spec.initContainers[0].image}' 2>/dev/null)
[ "$IC" = "gen-config busybox:1.36" ] && ok init-container || ko init-container "init='$IC'"
VN=$(kubectl get pod config-server -n $NS -o jsonpath='{.spec.volumes[*].name}' 2>/dev/null)
RO=$(kubectl get pod config-server -n $NS -o jsonpath='{.spec.containers[0].volumeMounts[?(@.mountPath=="/data")].readOnly}' 2>/dev/null)
echo "$VN" | grep -qw data && [ "$RO" = "true" ] && ok shared-volume || ko shared-volume "volume data, container chính mount readOnly"
E=$(kubectl get pod config-server -n $NS -o jsonpath='{.spec.containers[0].name} {.spec.containers[0].env[?(@.name=="APP_CFG_PATH")].value}' 2>/dev/null)
[ "$E" = "server /data/app.cfg" ] && ok env-path || ko env-path "env='$E'"
CFG=$(kubectl exec config-server -n $NS -- cat /data/app.cfg 2>/dev/null)
[ "$CFG" = "color=blue" ] && ok config-content || ko config-content "file='$CFG'"
echo "RESULT $P/$T"`,
        solution: `Init container chạy **trước** container chính và phải exit 0. Cả hai mount cùng emptyDir tên {{data}}, nên init ghi {{/data/app.cfg}} thì server đọc được. Mount container chính để {{readOnly: true}} để phòng ghi ghi đè config. emptyDir sinh lại khi pod restart, nên file mất khi pod được tạo lại — dùng ConfigMap nếu cần bền vững.

~~~bash
kubectl config use-context kind-ckad
kubectl get pod config-server -n m4-files -o yaml   # xem initContainers, volumeMounts, readOnly
kubectl logs config-server -c gen-config -n m4-files  # init container đã chạy xong
kubectl exec config-server -n m4-files -- cat /data/app.cfg   # color=blue
~~~

**Vì sao:** init container dùng cho tác vụ chuẩn bị (tải config, chờ DB, migrate DB) trước khi app khởi động. emptyDir chia sẻ dữ liệu tạm thời giữa container trong cùng pod, sống theo pod. Ghi init xong rồi thoát, container chính mới bắt đầu.

> Mẹo tiết kiệm thời gian: {{kubectl explain pod.spec.initContainers}} tra trường init container; log init container xem bằng {{kubectl logs <pod> -c <tên init>}}.`,
        refs: [{ type: 'doc', title: 'Init Containers', url: 'https://kubernetes.io/docs/concepts/workloads/pods/init-containers/' }],
        tags: ['initContainer', 'emptyDir', 'multi-container', 'env'],
      },
      // ---------------------------------------------------------------- 05 canary 2 Deployment
      {
        id: 'ckad-4-05', no: 5, domain: 'Deployment', weight: 7, env: 'kind', minutes: 8,
        title: 'Canary: 2 Deployment chung nhãn app, Service chia Traffic theo replica',
        task: CTX + `Trong namespace {{m4-canary}} có Deployment {{orders-stable}} (3 replica, image {{nginx:1.25-alpine}}). Thực hiện canary:
1. Tạo Deployment {{orders-canary}}: 1 replica, image {{nginx:1.27-alpine}}, cả hai có nhãn pod {{app=orders}} plus {{track=stable}} và {{track=canary}}.
2. Service {{orders}} chọn các pod có nhãn {{app=orders}} (cả stable lẫn canary), cổng 80 → 80.
3. Chờ cả 4 pod Ready. Traffic chia khoảng 75% stable / 25% canary theo số replica.

Verify sẽ tạo pod busybox tạm trong {{m4-canary}} để gọi Service.`,
        setup: `kubectl create ns m4-canary --dry-run=client -o yaml | kubectl apply -f -
kubectl delete deploy orders-canary -n m4-canary --ignore-not-found
kubectl delete svc orders -n m4-canary --ignore-not-found
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: orders-stable
  namespace: m4-canary
spec:
  replicas: 3
  selector:
    matchLabels:
      app: orders
      track: stable
  template:
    metadata:
      labels:
        app: orders
        track: stable
    spec:
      containers:
      - name: web
        image: nginx:1.25-alpine
        ports:
        - containerPort: 80
---
apiVersion: v1
kind: Service
metadata:
  name: orders
  namespace: m4-canary
spec:
  selector:
    app: orders
  ports:
  - port: 80
    targetPort: 80
EOF`,
        verify: H + `NS=m4-canary
kubectl rollout status deploy/orders-canary -n $NS --timeout=90s >/dev/null 2>&1
ST=$(kubectl get deploy orders-stable -n $NS -o jsonpath='{.status.readyReplicas} {.spec.template.spec.containers[0].image} {.spec.template.metadata.labels.track}' 2>/dev/null)
[ "$ST" = "3 nginx:1.25-alpine stable" ] && ok stable || ko stable "orders-stable='$ST'"
CA=$(kubectl get deploy orders-canary -n $NS -o jsonpath='{.status.readyReplicas} {.spec.template.spec.containers[0].image} {.spec.template.metadata.labels.track}' 2>/dev/null)
[ "$CA" = "1 nginx:1.27-alpine canary" ] && ok canary || ko canary "orders-canary='$CA'"
SEL=$(kubectl get svc orders -n $NS -o jsonpath='{.spec.selector.app} {.spec.ports[0].port} {.spec.ports[0].targetPort}' 2>/dev/null)
[ "$SEL" = "orders 80 80" ] && ok service || ko service "service='$SEL'"
EXP=$(kubectl get pods -n $NS -l app=orders -o jsonpath='{range .items[*]}{.status.podIP}{"\\n"}{end}' 2>/dev/null | sort)
GOT=$(kubectl get endpoints orders -n $NS -o jsonpath='{range .subsets[*].addresses[*]}{.ip}{"\\n"}{end}' 2>/dev/null | sort)
[ -n "$GOT" ] && [ "$GOT" = "$EXP" ] && ok endpoints || ko endpoints "endpoints phải đúng 4 pod app=orders"
kubectl delete pod m4-05-check -n $NS --ignore-not-found >/dev/null 2>&1
OUT=$(kubectl run m4-05-check -n $NS --image=busybox:1.36 --restart=Never --rm -i --quiet -- wget -qO- -T 5 http://orders 2>&1)
echo "$OUT" | grep -qi "welcome to nginx" && ok http || ko http "không gọi được http://orders"
NSTABLE=$(kubectl get pods -n $NS -l app=orders,track=stable --field-selector=status.phase=Running | tail -n +2 | wc -l)
NCANARY=$(kubectl get pods -n $NS -l app=orders,track=canary --field-selector=status.phase=Running | tail -n +2 | wc -l)
[ "$NSTABLE" = "3" ] && [ "$NCANARY" = "1" ] && ok replica-split || ko replica-split "stable=$NSTABLE canary=$NCANARY"
echo "RESULT $P/$T"`,
        solution: `~~~bash
kubectl config use-context kind-ckad
kubectl create deploy orders-canary -n m4-canary --image=nginx:1.27-alpine --replicas=1 $do \\
  --port=80 > /opt/ckad/m4-05/canary.yaml
# sửa: thêm nhãn track=canary vào selector.matchLabels và template.metadata.labels
kubectl apply -f /opt/ckad/m4-05/canary.yaml
kubectl rollout status deploy/orders-canary -n m4-canary
kubectl get endpoints orders -n m4-canary -o wide   # 4 IP: 3 stable + 1 canary
kubectl run tmp -n m4-canary --image=busybox:1.36 --restart=Never --rm -i -- wget -qO- -T 5 http://orders
~~~

**Vì sao:** canary khác blue-green ở chỗ traffic **trộn lẫn** theo số replica: Service selector {{app=orders}} khớp cả stable lẫn canary (nhãn chung), kube-proxy phân phối Endpoints đều đặn → khoảng 75%/25%. Giữ cả hai Deployment, tăng replica canary từ từ để đẩy traffic. Không dùng Ingress vì Canical hết đơn giản là Service + nhãn.

> Mẹo tiết kiệm thời gian: theo dõi canary bằng {{kubectl get pods -l app=orders --show-labels}} và {{kubectl get endpoints orders}} xem IP stable vs canary.`,
        refs: [{ type: 'doc', title: 'Deployments', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/deployment/' }],
        tags: ['canary', 'deployment', 'service', 'selector'],
      },
      // ---------------------------------------------------------------- 06 rolling update pause/resume
      {
        id: 'ckad-4-06', no: 6, domain: 'Deployment', weight: 7, env: 'kind', minutes: 8,
        title: 'Rolling update: pause, đổi image, ghi change-cause, rồi resume',
        task: CTX + `Trong namespace {{m4-roll}} Deployment {{catalog}} (3 replica, image {{nginx:1.26-alpine}}), chiến lược RollingUpdate mặc định. Làm theo thứ tự:
1. **Pause** rollout của {{catalog}}.
2. Đổi image container thành {{nginx:1.27-alpine}}.
3. Ghi annotation {{kubernetes.io/change-cause}} = {{cap nhat 1.27}}.
4. **Resume** rollout, chờ 3 replica Ready với image mới.

Không xoá Deployment, không dùng rollout undo.`,
        setup: `kubectl create ns m4-roll --dry-run=client -o yaml | kubectl apply -f -
kubectl delete deploy catalog -n m4-roll --ignore-not-found --wait=true
kubectl create deploy catalog -n m4-roll --image=nginx:1.26-alpine --replicas=3
kubectl rollout status deploy/catalog -n m4-roll --timeout=120s
kubectl annotate deploy catalog -n m4-roll kubernetes.io/change-cause="ban dau 1.26" --overwrite`,
        verify: H + `NS=m4-roll
kubectl rollout status deploy/catalog -n $NS --timeout=120s >/dev/null 2>&1 && ok rollout-complete || ko rollout-complete "rollout chưa xong"
I=$(kubectl get deploy catalog -n $NS -o jsonpath='{.spec.template.spec.containers[0].image} {.status.readyReplicas} {.status.updatedReplicas}' 2>/dev/null)
[ "$I" = "nginx:1.27-alpine 3 3" ] && ok image || ko image "image/ready/updated='$I'"
A=$(kubectl get deploy catalog -n $NS -o jsonpath='{.metadata.annotations.kubernetes\\.io/change-cause}' 2>/dev/null)
[ "$A" = "cap nhat 1.27" ] && ok change-cause || ko change-cause "change-cause='$A'"
HIST=$(kubectl rollout history deploy/catalog -n $NS 2>/dev/null | tail -n +2 | wc -l)
[ "$HIST" -ge 2 ] && ok history || ko history "lịch sử < 2 revision"
echo "RESULT $P/$T"`,
        solution: `~~~bash
kubectl config use-context kind-ckad
kubectl rollout pause deploy/catalog -n m4-roll          # dừng, đổi config không tạo pod mới
kubectl set image deploy/catalog -n m4-roll nginx=nginx:1.27-alpine
kubectl annotate deploy catalog -n m4-roll kubernetes.io/change-cause="cap nhat 1.27" --overwrite
kubectl rollout resume deploy/catalog -n m4-roll          # tiếp tục, tạo RS mới
kubectl rollout status deploy/catalog -n m4-roll
kubectl rollout history deploy/catalog -n m4-roll         # revision 2 = 1.27-alpine
~~~

**Vì sao:** {{rollout pause}} khiến Deployment **không tạo ReplicaSet mới** khi bạn sửa spec, nên có thời gian đổi image và ghi annotation an toàn. {{rollout resume}} tiếp tục tạo RS mới theo strategy. Annotation {{kubernetes.io/change-cause}} lưu chú thích vào mỗi revision, hữu ích khi xem {{rollout history}} sau này. Không dùng {{undo}} vì bài yêu cầu giữ bản mới.

> Mẹo tiết kiệm thời gian: {{rollout pause}}/{{resume}} không tạo revision mới, chỉ cờ điều khiển controller — dùng khi muốn nhóm nhiều thay đổi thành một rollout.`,
        refs: [{ type: 'doc', title: 'Deployments: Rollout', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/deployment/#rolling-update-deployment' }],
        tags: ['rollout', 'pause', 'resume', 'change-cause', 'deployment'],
      },
      // ---------------------------------------------------------------- 07 maxSurge/maxUnavailable + undo
      {
        id: 'ckad-4-07', no: 7, domain: 'Deployment', weight: 6, env: 'kind', minutes: 7,
        title: 'Rollout bị lỗi image: undo về revision trước, rồi tune maxSurge/maxUnavailable',
        task: CTX + `Trong namespace {{m4-strat}} Deployment {{api}} (2 replica, image {{nginx:1.26-alpine}}) vừa được đổi sang {{nginx:1.27-broken}} (image không tồn tại) và rollout bị kẹt. Làm:
1. Xem {{rollout history}}, **undo** về revision chạy được ngay trước (image {{nginx:1.26-alpine}}).
2. Sau khi undo xong, đặt strategy RollingUpdate {{maxSurge: 2}} và {{maxUnavailable: 1}}.
3. Chờ 2 replica Ready, image {{nginx:1.26-alpine}}.

Không xoá Deployment.`,
        setup: `kubectl create ns m4-strat --dry-run=client -o yaml | kubectl apply -f -
kubectl delete deploy api -n m4-strat --ignore-not-found --wait=true
kubectl create deploy api -n m4-strat --image=nginx:1.26-alpine --replicas=2
kubectl rollout status deploy/api -n m4-strat --timeout=120s
kubectl set image deploy/api -n m4-strat nginx=nginx:1.27-broken
kubectl rollout status deploy/api -n m4-strat --timeout=60s || true`,
        verify: H + `NS=m4-strat
kubectl rollout status deploy/api -n $NS --timeout=120s >/dev/null 2>&1 && ok rollout-complete || ko rollout-complete "rollout chưa xong"
I=$(kubectl get deploy api -n $NS -o jsonpath='{.spec.template.spec.containers[0].image} {.status.readyReplicas} {.status.updatedReplicas}' 2>/dev/null)
[ "$I" = "nginx:1.26-alpine 2 2" ] && ok image || ko image "image/ready='$I'"
MS=$(kubectl get deploy api -n $NS -o jsonpath='{.spec.strategy.rollingUpdate.maxSurge} {.spec.strategy.rollingUpdate.maxUnavailable}' 2>/dev/null)
[ "$MS" = "2 1" ] && ok strategy || ko strategy "maxSurge/maxUnavailable='$MS'"
HIST=$(kubectl rollout history deploy/api -n $NS 2>/dev/null | tail -n +2 | wc -l)
[ "$HIST" -ge 3 ] && ok history || ko history "cần ≥ 3 revision (tạo + hỏng + undo)"
echo "RESULT $P/$T"`,
        solution: `~~~bash
kubectl config use-context kind-ckad
kubectl rollout history deploy/api -n m4-strat        # revision 1 = 1.26, revision 2 = 1.27-broken
kubectl rollout undo deploy/api -n m4-strat             # quay lại revision 1, tạo revision 3
kubectl rollout status deploy/api -n m4-strat
kubectl patch deploy api -n m4-strat --type=merge \\
  -p '{"spec":{"strategy":{"rollingUpdate":{"maxSurge":2,"maxUnavailable":1}}}}'
kubectl rollout history deploy/api -n m4-strat
kubectl get deploy api -n m4-strat -o wide
~~~

**Vì sao:** {{rollback undo}} quay về revision liền trước và **tạo revision mới** (không xoá lịch sử), nên đánh dấu vẫn còn. Sau khi undo về image 1.26-alpine, patch strategy: maxSurge=2 cho phép tạo pod mới trước khi xoá cũ (ít downtime), maxUnavailable=1 cho phép 1 pod bị sập trong lúc cập nhật. Lệnh {{rollback}}/{{undo}} dựa trên revision, không cần biết tên ReplicaSet.

> Mẹo tiết kiệm thời gian: {{kubectl rollout history}} xem revision, {{kubectl rollout undo deployment <name> --to-revision=<n>}} quay về revision cụ thể.`,
        refs: [{ type: 'doc', title: 'Deployments: Rollback', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/deployment/#rollout-rollback' }],
        tags: ['rollback', 'maxSurge', 'maxUnavailable', 'rollout history'],
      },
      // ---------------------------------------------------------------- 08 startupProbe
      {
        id: 'ckad-4-08', no: 8, domain: 'Observability & Maintenance', weight: 8, env: 'kind', minutes: 8,
        title: 'startupProbe chờ ứng dụng khởi động xong mới lấy readiness/liveness',
        task: CTX + `Trong namespace {{m4-probe}} tạo Deployment {{checkout}} (1 replica, image {{busybox:1.36}}), container {{app}}:
- lệnh {{sh -c "sleep 8; touch /tmp/ready; sleep 86400"}}
- {{startupProbe}} exec {{test -f /tmp/ready}}, periodSeconds 2, failureThreshold 5
- {{readinessProbe}} exec {{test -f /tmp/ready}}, periodSeconds 5
- {{livenessProbe}} exec {{test -f /tmp/ready}}, periodSeconds 10, failureThreshold 3

Pod phảiReady sau khi khởi động (khoảng 8 giây) và không restart do liveness.`,
        setup: `kubectl create ns m4-probe --dry-run=client -o yaml | kubectl apply -f -
kubectl delete deploy checkout -n m4-probe --ignore-not-found --wait=true
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: checkout
  namespace: m4-probe
spec:
  replicas: 1
  selector:
    matchLabels:
      app: checkout
  template:
    metadata:
      labels:
        app: checkout
    spec:
      containers:
      - name: app
        image: busybox:1.36
        command: ["sh", "-c", "sleep 8; touch /tmp/ready; sleep 86400"]
        startupProbe:
          exec:
            command: ["test", "-f", "/tmp/ready"]
          periodSeconds: 2
          failureThreshold: 5
        readinessProbe:
          exec:
            command: ["test", "-f", "/tmp/ready"]
          periodSeconds: 5
        livenessProbe:
          exec:
            command: ["test", "-f", "/tmp/ready"]
          periodSeconds: 10
          failureThreshold: 3
EOF`,
        verify: H + `NS=m4-probe
kubectl rollout status deploy/checkout -n $NS --timeout=90s >/dev/null 2>&1
kubectl wait --for=condition=Ready pod -l app=checkout -n $NS --timeout=90s >/dev/null 2>&1 && ok pod-ready || ko pod-ready "pod chưa Ready"
SP=$(kubectl get deploy checkout -n $NS -o jsonpath='{.spec.template.spec.containers[0].startupProbe.exec.command}' 2>/dev/null)
PS=$(kubectl get deploy checkout -n $NS -o jsonpath='{.spec.template.spec.containers[0].startupProbe.periodSeconds}' 2>/dev/null)
FT=$(kubectl get deploy checkout -n $NS -o jsonpath='{.spec.template.spec.containers[0].startupProbe.failureThreshold}' 2>/dev/null)
echo "$SP" | grep -q "test -f /tmp/ready" && [ "$PS" = "2" ] && [ "$FT" = "5" ] && ok startup-probe || ko startup-probe "startupProbe cmd='$SP' period='$PS' fail='$FT'"
RP=$(kubectl get deploy checkout -n $NS -o jsonpath='{.spec.template.spec.containers[0].readinessProbe.exec.command} {.spec.template.spec.containers[0].readinessProbe.periodSeconds}' 2>/dev/null)
echo "$RP" | grep -q "test -f /tmp/ready" && echo "$RP" | grep -q "5" && ok readiness-probe || ko readiness-probe "readinessProbe='$RP'"
LP=$(kubectl get deploy checkout -n $NS -o jsonpath='{.spec.template.spec.containers[0].livenessProbe.exec.command} {.spec.template.spec.containers[0].livenessProbe.periodSeconds} {.spec.template.spec.containers[0].livenessProbe.failureThreshold}' 2>/dev/null)
echo "$LP" | grep -q "test -f /tmp/ready" && echo "$LP" | grep -q "10" && echo "$LP" | grep -q "3" && ok liveness-probe || ko liveness-probe "livenessProbe='$LP'"
sleep 6
RC=$(kubectl get pods -n $NS -l app=checkout -o jsonpath='{range .items[*]}{.status.containerStatuses[0].restartCount}{"\\n"}{end}' 2>/dev/null | awk '$1==0{print; exit}')
[ "$RC" = "0" ] && ok no-restart || ko no-restart "container đã restart"
echo "RESULT $P/$T"`,
        solution: `~~~bash
kubectl config use-context kind-ckad
kubectl get deploy checkout -n m4-probe -o yaml   # xem startupProbe/readinessProbe/livenessProbe
kubectl get pod -l app=checkout -n m4-probe -w    # PodInitializing ~8s -> Running/Ready
kubectl describe pod -l app=checkout -n m4-probe | grep -A6 "Liveness\|Readiness\|Startup"
~~~

**Vì sao:** Container cần 8 giây để tạo file {{/tmp/ready}}. Nếu không có {{startupProbe}}, kubelet sẽ chạy {{livenessProbe}} ngay từ đầu; file chưa có → probe thất bại 3 lần → container bị khởi động lại liên tục (CrashLoop), chẳng bao giờ sẵn sàng. {{startupProbe}} **ngăn liveness chạy** trước khi ứng dụng khởi động xong (disables liveness/readiness finché startup thành công), sau đó mới chuyển sang readiness/liveness thường. Đây là cách khắc phục ứng dụng khởi động chậm mà không bị restart sai lầm.

> Mẹo tiết kiệm thời gian: startupProbe + failureThreshold x periodSeconds phải **läb hơn** thời gian khởi động thực tế; ở đây 5x2=10s > 8s.`,
        refs: [{ type: 'doc', title: 'Configure Liveness, Readiness and Startup Probes', url: 'https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/' }],
        tags: ['startupProbe', 'readinessProbe', 'livenessProbe', 'probe'],
      },
      // ---------------------------------------------------------------- 09 logs --previous + events
      {
        id: 'ckad-4-09', no: 9, domain: 'Observability & Maintenance', weight: 7, env: 'kind', minutes: 7,
        title: 'Đọc log lần trước của pod lỗi và xem events, ghi lý do vào file',
        task: CTX + `Namespace {{m4-debug}} có Pod {{report}} (restartPolicy: Never) in ra dòng lỗi rồi thoát mã 1. Nhiệm vụ:
1. Dùng {{kubectl logs --previous}} lấy **nguyên văn** dòng lỗi container in ra trước khi chết, ghi vào {{/opt/ckad/m4-09/error.txt}} (một giá trị duy nhất).
2. Xem {{kubectl events}} xác nhận pod trạng thái Failed và lý do.

Không khởi động lại pod.`,
        setup: `kubectl create ns m4-debug --dry-run=client -o yaml | kubectl apply -f -
kubectl delete pod report -n m4-debug --ignore-not-found --wait=true
mkdir -p /opt/ckad/m4-09 && rm -f /opt/ckad/m4-09/error.txt
kubectl apply -f - <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: report
  namespace: m4-debug
spec:
  restartPolicy: Never
  containers:
  - name: report
    image: busybox:1.36
    command: ["sh", "-c", "echo ERROR: config file missing; exit 1"]
EOF`,
        verify: H + `NS=m4-debug
grep -qx "ERROR: config file missing" /opt/ckad/m4-09/error.txt 2>/dev/null && ok error-file || ko error-file "error.txt phải chứa đúng dòng lỗi"
kubectl wait --for=condition=Failed pod/report -n $NS --timeout=30s >/dev/null 2>&1
PH=$(kubectl get pod report -n $NS -o jsonpath='{.status.phase}' 2>/dev/null)
[ "$PH" = "Failed" ] && ok phase-failed || ko phase-failed "phase='$PH'"
EC=$(kubectl get pod report -n $NS -o jsonpath='{.status.containerStatuses[0].state.terminated.exitCode} {.status.containerStatuses[0].state.terminated.reason}' 2>/dev/null)
[ "$EC" = "1 Error" ] && ok terminated || ko terminated "terminated='$EC'"
kubectl get events -n $NS --sort-by=.lastTimestamp 2>/dev/null | grep -q report && ok events || ko events "không có event của pod report"
echo "RESULT $P/$T"`,
        solution: `~~~bash
kubectl config use-context kind-ckad
kubectl get pod report -n m4-debug            # STATUS Failed
kubectl logs report -n m4-debug --previous    # ERROR: config file missing
kubectl logs report -n m4-debug --previous | grep ERROR > /opt/ckad/m4-09/error.txt
cat /opt/ckad/m4-09/error.txt
kubectl get events -n m4-debug --sort-by=.lastTimestamp | tail   # lý do pod Failed
kubectl describe pod report -n m4-debug | grep -A5 "Last State"
~~~

**Vì sao:** {{logs --previous}} đọc log của **lần chạy trước** đã kết thúc; mặc định {{kubectl logs}} chỉ đọc lần hiện tại (thường rỗng khi container đã thoát). Nếu restartPolicy: Always bạn sẽ thấy CrashLoopBackOff, phải dùng --previous để biết lý do lần đầu sterben. Exit code 1 + reason Error cho biết ứng dụng tự thoát vì lỗi (không phải OOM thì là 137). {{events}} ghi lại lifecycle pod để làm chứng thêm.

> Mẹo tiết kiệm thời gian: Crash pod thì lệnh thứ nhất luôn {{kubectl logs --previous}} + {{kubectl describe pod}}, đừng đoán dựa vào log lần hiện tại.`,
        refs: [{ type: 'doc', title: 'Debug Running Pods', url: 'https://kubernetes.io/docs/tasks/debug/debug-application/debug-running-pod/' }],
        tags: ['logs', '--previous', 'events', 'troubleshooting'],
      },
      // ---------------------------------------------------------------- 10 PSA restricted
      {
        id: 'ckad-4-10', no: 10, domain: 'Environment, Config & Security', weight: 7, env: 'kind', minutes: 8,
        title: 'Pod Security Admission restricted: non-root, seccomp, drop ALL, read-only rootfs',
        task: CTX + `Trong namespace {{m4-sec}} tạo Pod {{web}} thỏa mãn Pod Security Admission (PSA) **restricted**:
- cấp pod: {{runAsNonRoot: true}}, {{runAsUser: 1000}}, {{runAsGroup: 1000}}, {{seccompProfile.type: RuntimeDefault}}
- container {{nginx}} image {{nginxinc/nginx-unprivileged:1.27-alpine}}, cổng 8080
- cấp container: {{readOnlyRootFilesystem: true}}, {{allowPrivilegeEscalation: false}}, capabilities drop {{ALL}}
- volume {{emptyDir}} tên {{tmp}} mount tại {{/tmp}} (nginx cần ghi vào /tmp)

Pod phải được PSA chấp nhận (Running) và nginx trả trang chủ ở 127.0.0.1:8080.`,
        setup: `kubectl create ns m4-sec --dry-run=client -o yaml | kubectl apply -f -
kubectl delete pod web -n m4-sec --ignore-not-found --wait=true
kubectl apply -f - <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: web
  namespace: m4-sec
spec:
  securityContext:
    runAsNonRoot: true
    runAsUser: 1000
    runAsGroup: 1000
    fsGroup: 1000
    seccompProfile:
      type: RuntimeDefault
  containers:
  - name: nginx
    image: nginxinc/nginx-unprivileged:1.27-alpine
    ports:
    - containerPort: 8080
    securityContext:
      readOnlyRootFilesystem: true
      allowPrivilegeEscalation: false
      capabilities:
        drop: ["ALL"]
    volumeMounts:
    - name: tmp
      mountPath: /tmp
  volumes:
  - name: tmp
    emptyDir: {}
EOF`,
        verify: H + `NS=m4-sec
kubectl wait --for=condition=Ready pod/web -n $NS --timeout=90s >/dev/null 2>&1 && ok pod-ready || ko pod-ready "pod web chưa Ready (có thể PSA từ chối)"
PS=$(kubectl get pod web -n $NS -o jsonpath='{.spec.securityContext.runAsNonRoot} {.spec.securityContext.runAsUser} {.spec.securityContext.runAsGroup} {.spec.securityContext.seccompProfile.type}' 2>/dev/null)
[ "$PS" = "true 1000 1000 RuntimeDefault" ] && ok pod-securitycontext || ko pod-securitycontext "pod securityContext='$PS'"
CS=$(kubectl get pod web -n $NS -o jsonpath='{.spec.containers[0].securityContext.readOnlyRootFilesystem} {.spec.containers[0].securityContext.allowPrivilegeEscalation} {.spec.containers[0].securityContext.capabilities.drop[0]}' 2>/dev/null)
[ "$CS" = "true false ALL" ] && ok container-securitycontext || ko container-securitycontext "container securityContext='$CS'"
P1=$(kubectl get pods -n $NS --field-selector=status.phase=Running -o jsonpath='{.items[0].metadata.name}' 2>/dev/null)
[ "$(kubectl exec -n $NS $P1 -- id -u 2>/dev/null)" = "1000" ] && ok uid || ko uid "uid khác 1000"
kubectl exec -n $NS $P1 -- touch /etc/ro-test >/dev/null 2>&1 && ko readonly-root "ghi được vào /etc" || ok readonly-root
kubectl exec -n $NS $P1 -- touch /tmp/rw-test >/dev/null 2>&1 && ok tmp-writable || ko tmp-writable "/tmp không ghi được"
kubectl exec -n $NS $P1 -- wget -qO- -T 3 http://127.0.0.1:8080 2>/dev/null | grep -qi "welcome to nginx" && ok http || ko http "nginx không trả trang chủ"
echo "RESULT $P/$T"`,
        solution: `PSA restricted (bật mặc định từ Kubernetes 1.29) từ chối pod chạy root, có khả năng đặc quyền, hoặc không có seccomp. Đáp ứng restricted:
- pod securityContext: {{runAsNonRoot: true}} (không chạy root), {{runAsUser/Group}}, {{seccompProfile.type: RuntimeDefault}} (lọc calling hệ thống).
- container securityContext: {{readOnlyRootFilesystem: true}}, {{allowPrivilegeEscalation: false}}, capabilities drop {{ALL}}.
- nginx-unprivileged chạy dưới uid 101 và dùng {{/tmp}}; vì rootfs chỉ đọc, thêm emptyDir ở {{/tmp}} để nginx ghi cache/pid.

~~~bash
kubectl config use-context kind-ckad
kubectl get pod web -n m4-sec -o yaml          # xem securityContext
kubectl describe pod web -n m4-sec | grep -i "Forbidden\|Warning"   # nếu PSA từ chối
kubectl exec web -n m4-sec -- id -u            # 1000
kubectl exec web -n m4-sec -- wget -qO- -T 3 http://127.0.0.1:8080 | head
~~~

**Vì sao:** Các field pod-level và container-level **không giống nhau**: runAsNonRoot có ở cả hai (container ghi đè pod), còn readOnlyRootFilesystem/capabilities/seccimp chỉ ở container. Nếu thiếu seccompProfile hoặc runAsNonRoot, PSA restricted sẽ từ chối admit pod (sự kiện Forbidden). Không cần Privileged Escalation vì cổng 8080 > 1024.

> Mẹo tiết kiệm thời gian: pod bị PSA từ chối vẫn tạo được nhưng trạng thái Pending với event "Forbidden"; chạy {{kubectl describe pod}} xem lý do chính xác.`,
        refs: [{ type: 'doc', title: 'Pod Security Admission', url: 'https://kubernetes.io/docs/concepts/security/pod-security-admission/' }],
        tags: ['pod security admission', 'restricted', 'securityContext', 'seccomp', 'non-root'],
      },
      // ---------------------------------------------------------------- 11 ServiceAccount token projected
      {
        id: 'ckad-4-11', no: 11, domain: 'Environment, Config & Security', weight: 6, env: 'kind', minutes: 7,
        title: 'ServiceAccount token qua projected volume, không tự động mount',
        task: CTX + `Trong namespace {{m4-sa}}:
1. Tạo ServiceAccount {{reader}} với {{automountServiceAccountToken: false}} (không tự động gắn token).
2. Tạo Pod {{reader-pod}} image {{busybox:1.36}}, dùng ServiceAccount {{reader}}, mount **projected volume** chứa token của ServiceAccount vào {{/var/run/secrets/token}}, path {{token}}, expirationSeconds {{3600}}, audience {{api}}.
3. Container đọc được file token (không rỗng) và không có token nào được mount tự động vào /var/run/secrets/kubernetes.io/serviceaccount.

Verify sẽ đọc file token từ pod.`,
        setup: `kubectl create ns m4-sa --dry-run=client -o yaml | kubectl apply -f -
kubectl delete sa reader -n m4-sa --ignore-not-found
kubectl delete pod reader-pod -n m4-sa --ignore-not-found --wait=true
kubectl apply -f - <<'EOF'
apiVersion: v1
kind: ServiceAccount
metadata:
  name: reader
  namespace: m4-sa
  automountServiceAccountToken: false
---
apiVersion: v1
kind: Pod
metadata:
  name: reader-pod
  namespace: m4-sa
spec:
  serviceAccountName: reader
  containers:
  - name: app
    image: busybox:1.36
    command: ["sh", "-c", "sleep 86400"]
    volumeMounts:
    - name: token
      mountPath: /var/run/secrets/token
  volumes:
  - name: token
    projected:
      sources:
      - serviceAccountToken:
          path: token
          expirationSeconds: 3600
          audience: api
EOF`,
        verify: H + `NS=m4-sa
AT=$(kubectl get sa reader -n $NS -o jsonpath='{.automountServiceAccountToken}' 2>/dev/null)
[ "$AT" = "false" ] && ok automount-false || ko automount-false "automountServiceAccountToken='$AT'"
SA=$(kubectl get pod reader-pod -n $NS -o jsonpath='{.spec.serviceAccountName}' 2>/dev/null)
[ "$SA" = "reader" ] && ok service-account || ko service-account "serviceAccountName='$SA'"
PV=$(kubectl get pod reader-pod -n $NS -o jsonpath='{.spec.volumes[0].projected.serviceAccountToken.path} {.spec.volumes[0].projected.serviceAccountToken.expirationSeconds} {.spec.volumes[0].projected.serviceAccountToken.audience}' 2>/dev/null)
[ "$PV" = "token 3600 api" ] && ok projected-token || ko projected-token "projected='$PV'"
kubectl wait --for=condition=Ready pod/reader-pod -n $NS --timeout=60s >/dev/null 2>&1
kubectl exec reader-pod -n $NS -- test ! -e /var/run/secrets/kubernetes.io/serviceaccount/token 2>/dev/null && ok no-auto-token || ko no-auto-token "token bị mount tự động (sai automount)"
SZ=$(kubectl exec reader-pod -n $NS -- wc -c < /var/run/secrets/token/token 2>/dev/null | tr -d ' ')
[ -n "$SZ" ] && [ "$SZ" -gt 0 ] && ok token-file || ko token-file "file token rỗng"
echo "RESULT $P/$T"`,
        solution: `~~~bash
kubectl config use-context kind-ckad
kubectl create sa reader -n m4-sa
kubectl patch sa reader -n m4-sa --type=merge -p '{"automountServiceAccountToken": false}'
kubectl run reader-pod -n m4-sa --image=busybox:1.36 --serviceaccount=reader --command -- sleep 86400 $do > /opt/ckad/m4-11/pod.yaml
# thêm projected volume serviceAccountToken vào spec.volumes và volumeMounts, mount /var/run/secrets/token
kubectl apply -f /opt/ckad/m4-11/pod.yaml
kubectl exec reader-pod -n m4-sa -- ls /var/run/secrets/token   # token
kubectl exec reader-pod -n m4-sa -- ls /var/run/secrets/kubernetes.io/serviceaccount   # phải rỗng (automount false)
~~~

**Vì Sao:** {{automountServiceAccountToken: false}} ngăn Kubelet gắn token mặc định vào {{/var/run/secrets/kubernetes.io/serviceaccount}}. Nếu pod vẫn cần gọi API, dùng **projected volume** {{serviceAccountToken}} để kiểm soát đường dẫn, thời hạn (expirationSeconds) và đối tượng (audience). Token ngắn hạn giảm rủi Roz nếu file bị lộ. Giám sát kiểm tra xem pod có gọi API được không bằng token trong projected volume.

> Mẹo tiết kiệm thời gian: {{automountServiceAccountToken}} là bool, đặt false thì pod **không** có token mặc định — nhớ thêm projected volume nếu pod cần gọi Kubernetes API.`,
        refs: [{ type: 'doc', title: 'Configure Service Accounts for Pods', url: 'https://kubernetes.io/docs/tasks/configure-pod-container/configure-service-account/' }],
        tags: ['serviceAccount', 'projected volume', 'token', 'automount'],
      },
      // ---------------------------------------------------------------- 12 LimitRange
      {
        id: 'ckad-4-12', no: 12, domain: 'Environment, Config & Security', weight: 6, env: 'kind', minutes: 6,
        title: 'LimitRange tiêm requests/limits mặc định cho container không khai báo resources',
        task: CTX + `Trong namespace {{m4-limit}}:
1. Tạo LimitRange {{team-limits}} (type Container):
   - default (limits): cpu 100m, memory 128Mi
   - defaultRequest (requests): cpu 50m, memory 64Mi
   - min: cpu 30m, memory 32Mi
   - max: cpu 500m, memory 512Mi
2. Tạo Deployment {{web}} (2 replica, image {{nginxinc/nginx-unprivileged:1.27-alpine}}, cổng 8080), container **không** khai báo resources.

Verify: LimitRange đúng giá trị và container của web đã được tiêm requests/limits mặc định.`,
        setup: `kubectl create ns m4-limit --dry-run=client -o yaml | kubectl apply -f -
kubectl delete limitrange team-limits -n m4-limit --ignore-not-found
kubectl delete deploy web -n m4-limit --ignore-not-found --wait=true
kubectl apply -f - <<'EOF'
apiVersion: v1
kind: LimitRange
metadata:
  name: team-limits
  namespace: m4-limit
spec:
  limits:
  - type: Container
    default:
      cpu: "100m"
      memory: 128Mi
    defaultRequest:
      cpu: "50m"
      memory: 64Mi
    min:
      cpu: "30m"
      memory: 32Mi
    max:
      cpu: "500m"
      memory: 512Mi
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
  namespace: m4-limit
spec:
  replicas: 2
  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: web
    spec:
      containers:
      - name: web
        image: nginxinc/nginx-unprivileged:1.27-alpine
        ports:
        - containerPort: 8080
EOF`,
        verify: H + `NS=m4-limit
LR=$(kubectl get limitrange team-limits -n $NS -o jsonpath='{.spec.limits[0].type} {.spec.limits[0].default.cpu} {.spec.limits[0].default.memory} {.spec.limits[0].defaultRequest.cpu} {.spec.limits[0].defaultRequest.memory} {.spec.limits[0].min.cpu} {.spec.limits[0].min.memory} {.spec.limits[0].max.cpu} {.spec.limits[0].max.memory}' 2>/dev/null)
[ "$LR" = "Container 100m 128Mi 50m 64Mi 30m 32Mi 500m 512Mi" ] && ok limitrange || ko limitrange "limitrange='$LR'"
kubectl rollout status deploy/web -n $NS --timeout=90s >/dev/null 2>&1
R=$(kubectl get deploy web -n $NS -o jsonpath='{.spec.template.spec.containers[0].resources.requests.cpu} {.spec.template.spec.containers[0].resources.requests.memory} {.spec.template.spec.containers[0].resources.limits.cpu} {.spec.template.spec.containers[0].resources.limits.memory}' 2>/dev/null)
[ "$R" = "50m 64Mi 100m 128Mi" ] && ok injected-defaults || ko injected-defaults "resources='$R' (LimitRange chưa tiêm?)"
echo "RESULT $P/$T"`,
        solution: `LimitRange áp dụng **mặc định** vào container không khai báo resources, mà không sửa YAML workload:
- defaultRequest: requests tiêm nếu container không có (50m CPU, 64Mi memory).
- default: limits tiêm nếu container không có (100m CPU, 128Mi memory).
- min/max: ràng buộc giá trị container được phép khai báo (nếu container tự khai báo phải nằm trong khoảng).

~~~bash
kubectl config use-context kind-ckad
kubectl get limitrange team-limits -n m4-limit -o yaml
kubectl get deploy web -n m4-limit -o yaml | grep -A8 resources   # requests/limits đã được tiêm
kubectl describe pod -l app=web -n m4-limit | grep -A6 "Limits\|Requests"
~~~

**Vì sao:** Namespace mặc định không có requests/limits, pod có thể chạy thoải mái và chiếm tài nguyên node. LimitRange đảm bảo mọi container có mức tối thiểu và tối đa, giúp scheduler đặt pod và tránh một container làm hụt toàn bộ node. Các giá trị tiêm **không** hiện trong YAML Deployment mà chỉ hiện khi lấy pod/controller thực tế — phải xem {{kubectl get deploy -o yaml}} hoặc {{describe pod}}.

> Mẹo tiết kiệm thời gian: LimitRange chỉ ảnh hưởng container tạo **sau** khi LimitRange áp dụng; pod cũ chưa có resources vẫn giữ nguyên, cần xoá/restart pod để nhận giá trị mới.`,
        refs: [{ type: 'doc', title: 'Limit Range', url: 'https://kubernetes.io/docs/concepts/policy/limit-range/' }],
        tags: ['limitrange', 'resources', 'requests', 'limits', 'default'],
      },
      // ---------------------------------------------------------------- 13 ConfigMap immutable envFrom
      {
        id: 'ckad-4-13', no: 13, domain: 'Environment, Config & Security', weight: 6, env: 'kind', minutes: 7,
        title: 'ConfigMap immutable + envFrom: các biến môi trường không thể sửa cả đời',
        task: CTX + `Trong namespace {{m4-cm}}:
1. Tạo ConfigMap {{app-config}} **immutable**, dữ liệu {{APP_COLOR=blue}} và {{APP_LOG_LEVEL=info}}.
2. Tạo Deployment {{app}} (1 replica, image {{busybox:1.36}}, lệnh {{sleep 86400}}) dùng {{envFrom}} lấy toàn bộ biến từ ConfigMap {{app-config}}.

Verify: ConfigMap immutable, Deployment dùng envFrom, các biến môi trường có giá trị đúng. Cố sửa ConfigMap sẽ bị từ chối (PSA không liên quan, đây là immutable).`,
        setup: `kubectl create ns m4-cm --dry-run=client -o yaml | kubectl apply -f -
kubectl delete configmap app-config -n m4-cm --ignore-not-found
kubectl delete deploy app -n m4-cm --ignore-not-found --wait=true
kubectl apply -f - <<'EOF'
apiVersion: v1
kind: ConfigMap
metadata:
  name: app-config
  namespace: m4-cm
  immutable: true
data:
  APP_COLOR: blue
  APP_LOG_LEVEL: info
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: app
  namespace: m4-cm
spec:
  replicas: 1
  selector:
    matchLabels:
      app: app
  template:
    metadata:
      labels:
        app: app
    spec:
      containers:
      - name: app
        image: busybox:1.36
        command: ["sleep", "86400"]
        envFrom:
        - configMapRef:
            name: app-config
EOF`,
        verify: H + `NS=m4-cm
IM=$(kubectl get configmap app-config -n $NS -o jsonpath='{.immutable}' 2>/dev/null)
[ "$IM" = "true" ] && ok immutable || ko immutable "ConfigMap chưa immutable"
EF=$(kubectl get deploy app -n $NS -o jsonpath='{.spec.template.spec.containers[0].envFrom[0].configMapRef.name}' 2>/dev/null)
[ "$EF" = "app-config" ] && ok envfrom || ko envfrom "envFrom='$EF'"
kubectl rollout status deploy/app -n $NS --timeout=60s >/dev/null 2>&1
P1=$(kubectl get pods -n $NS -l app=app --field-selector=status.phase=Running -o jsonpath='{.items[0].metadata.name}' 2>/dev/null)
CL=$(kubectl exec -n $NS $P1 -- printenv APP_COLOR 2>/dev/null)
LL=$(kubectl exec -n $NS $P1 -- printenv APP_LOG_LEVEL 2>/dev/null)
[ "$CL" = "blue" ] && [ "$LL" = "info" ] && ok env-values || ko env-values "APP_COLOR='$CL' APP_LOG_LEVEL='$LL'"
echo "RESULT $P/$T"`,
        solution: `~~~bash
kubectl config use-context kind-ckad
kubectl create configmap app-config -n m4-cm --from-literal=APP_COLOR=blue --from-literal=APP_LOG_LEVEL=info --dry-run=client -o yaml | kubectl apply -f -
# edit YAML: thêm immutable: true vào metadata của ConfigMap
kubectl apply -f app-config.yaml
kubectl create deploy app -n m4-cm --image=busybox:1.36 -- sleep 86400 $do > /opt/ckad/m4-13/deploy.yaml
# thêm envFrom configMapRef app-config vào container
kubectl apply -f /opt/ckad/m4-13/deploy.yaml
kubectl exec deploy/app -n m4-cm -- printenv APP_COLOR APP_LOG_LEVEL   # blue / info
kubectl patch configmap app-config -n m4-cm --type=merge -p '{"data":{"APP_COLOR":"red"}}'   # phải thất bại: Immutable
~~~

**Vì sao:** {{envFrom}} đốt **tất cả** key của ConfigMap thành biến môi trường cho container (khác env từng key). ConfigMap {{immutable: true}} không thể sửa hoặc xoá key sau khi tạo — muốn đổi phải xoá và tạo ConfigMap mới, rồi restart pod dùng nó. Điều này tránh ứng dụng đọc sai giá trị do ConfigMap bị thay đổi lặng lẽ (pod cũ không tự nhận ConfigMap mới khi mount/envFrom, phải restart).

> Mẹo tiết kiệm thời gian: ConfigMap immutable không sửa được; nếu sai thì {{kubectl delete configmap}} và tạo lại. Dùng {{envFrom}} khi có nhiều biến liên quan, dùng {{env}} + {{secretKeyRef}}/{{configMapKeyRef}} khi chỉ cần một biến.`,
        refs: [{ type: 'doc', title: 'Configure a Pod to Use a ConfigMap', url: 'https://kubernetes.io/docs/tasks/configure-pod-container/configure-pod-configmap/' }],
        tags: ['configmap', 'immutable', 'envFrom', 'environment'],
      },
      // ---------------------------------------------------------------- 14 NetworkPolicy egress DNS
      {
        id: 'ckad-4-14', no: 14, domain: 'Services & Networking', weight: 6, env: 'kind', minutes: 8,
        title: 'NetworkPolicy egress: chỉ cho DNS và gọi API, từ chối mọi kết nối khác',
        task: CTX + `Cần Calico (xem phần giới thiệu). Namespace {{m4-net-data}} có Deployment + Service {{api}} (cổng 80). Namespace {{m4-net-app}} có Pod {{web}}.
Trong {{m4-net-app}} tạo NetworkPolicy {{default-deny-egress}}:
- policyTypes: {{Egress}}
- mặc định từ chối **mọi** egress
- cho phép egress TCP/UDP cổng 53 tới pod {{k8s-app=kube-dns}} trong {{kube-system}} (DNS)
- cho phép egress TCP cổng 80 tới pod {{app=api}} trong {{m4-net-data}}

Không xoá pod/api, không gắn thêm nhãn namespace. Kết quả: {{web}} gọi được {{http://api.m4-net-data}} (DNS hoạt động), nhưng không gọi được IP/port khác.`,
        setup: `for n in m4-net-data m4-net-app; do kubectl create ns $n --dry-run=client -o yaml | kubectl apply -f -; done
kubectl delete networkpolicy default-deny-egress -n m4-net-app --ignore-not-found
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
  namespace: m4-net-data
spec:
  replicas: 1
  selector:
    matchLabels:
      app: api
  template:
    metadata:
      labels:
        app: api
    spec:
      containers:
      - name: api
        image: nginx:1.27-alpine
        ports:
        - containerPort: 80
---
apiVersion: v1
kind: Service
metadata:
  name: api
  namespace: m4-net-data
spec:
  selector:
    app: api
  ports:
  - port: 80
    targetPort: 80
---
apiVersion: v1
kind: Pod
metadata:
  name: web
  namespace: m4-net-app
spec:
  containers:
  - name: app
    image: busybox:1.36
    command: ["sh", "-c", "sleep 86400"]
EOF`,
        verify: H + `NS=m4-net-app
kubectl wait --for=condition=Ready pod/web -n $NS --timeout=60s >/dev/null 2>&1
kubectl rollout status deploy/api -n m4-net-data --timeout=60s >/dev/null 2>&1
NP=$(kubectl get networkpolicy default-deny-egress -n $NS -o jsonpath='{.spec.policyTypes[*]}' 2>/dev/null)
echo "$NP" | grep -qw Egress || ko policy-types "policyTypes='$NP'"
kubectl get networkpolicy default-deny-egress -n $NS >/dev/null 2>&1 && ok policy-exists || ko policy-exists "chưa có default-deny-egress"
R1=$(kubectl get networkpolicy default-deny-egress -n $NS -o jsonpath='{.spec.egress[0].to[0].podSelector.matchLabels.k8s-app} {.spec.egress[0].to[0].namespaceSelector.matchLabels."kubernetes\.io/metadata.name"} {.spec.egress[0].ports[*].port} {.spec.egress[0].ports[*].protocol}' 2>/dev/null)
echo "$R1" | grep -qw kube-dns && echo "$R1" | grep -qw kube-system && echo "$R1" | grep -qw 53 && ok egress-dns || ko egress-dns "egress DNS='$R1'"
R2=$(kubectl get networkpolicy default-deny-egress -n $NS -o jsonpath='{.spec.egress[1].to[0].namespaceSelector.matchLabels."kubernetes\.io/metadata.name"} {.spec.egress[1].to[0].podSelector.matchLabels.app} {.spec.egress[1].ports[0].port}' 2>/dev/null)
[ "$R2" = "m4-net-data api 80" ] && ok egress-api || ko egress-api "egress api='$R2'"
kubectl exec web -n $NS -- wget -qO- -T 5 http://api.m4-net-data 2>/dev/null | grep -qi "welcome to nginx" && ok call-api || ko call-api "web không gọi được api.m4-net-data"
echo "RESULT $P/$T"`,
        solution: `NetworkPolicy mặc định **chấp nhận mọi thứ** nếu không có policyTypes; khi đặt {{policyTypes: [Egress]}} thì tất cả egress bị từ chối trừ các rule trong {{egress}}. Trong {{egress}}, mỗi phần tử có {{to}} (namespaceSelector + podSelector cùng lúc = AND: pod kube-dns **trong** namespace kube-system) và {{ports}}. Từ 1.21 namespace tự có nhãn {{kubernetes.io/metadata.name}}, không cần gắn nhãn thêm.

~~~bash
kubectl config use-context kind-ckad
kubectl apply -f default-deny-egress.yaml -n m4-net-app
kubectl exec web -n m4-net-app -- wget -qO- -T 5 http://api.m4-net-data   # OK (DNS + 80)
kubectl exec web -n m4-net-app -- wget -qO- -T 3 http://10.96.0.1:443   # bị chặn (không có rule)
kubectl describe networkpolicy default-deny-egress -n m4-net-app   # xem Allowing egress traffic
~~~

**Vì sao:** Calico cần thiết vì CNI mặc định của kind **không thực thi** NetworkPolicy. Rule được phép cộng dồn; mặc định từ chối nghĩa là chỉ đường nào được liệt kê mới đi qua. Nên luôn test cả đường được phép **và** đường bị chặn.

> Mẹo tiết kiệm thời gian: {{kubectl describe networkpolicy}} in phần "Allowing egress traffic" rõ ràng; nếu thiếu cổng 53 UDP thì pod không phân giải được tên miền.`,
        refs: [{ type: 'doc', title: 'Network Policies', url: 'https://kubernetes.io/docs/concepts/services-networking/network-policies/' }],
        tags: ['networkpolicy', 'egress', 'dns', 'calico'],
      },
      // ---------------------------------------------------------------- 15 headless Service DNS
      {
        id: 'ckad-4-15', no: 15, domain: 'Services & Networking', weight: 5, env: 'kind', minutes: 6,
        title: 'Headless Service: DNS trả A record trực tiếp tới IP pod',
        task: CTX + `Trong namespace {{m4-svc-dns}}:
1. Tạo Service **headless** {{db}}: {{clusterIP: None}}, cổng {{3306}}, selector {{app=db}}.
2. Tạo Deployment {{db}} (2 replica, image {{busybox:1.36}}, lệnh {{sleep 86400}}, nhãn {{app=db}}).

Verify: Service là headless (clusterIP None), Endpoints có 2 IP pod, và một pod tạm trong namespace có thể phân giải tên {{db.m4-svc-dns}} bằng DNS (không phải thông qua ClusterIP proxy).`,
        setup: `kubectl create ns m4-svc-dns --dry-run=client -o yaml | kubectl apply -f -
kubectl delete svc db -n m4-svc-dns --ignore-not-found
kubectl delete deploy db -n m4-svc-dns --ignore-not-found --wait=true
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: db
  namespace: m4-svc-dns
spec:
  replicas: 2
  selector:
    matchLabels:
      app: db
  template:
    metadata:
      labels:
        app: db
    spec:
      containers:
      - name: app
        image: busybox:1.36
        command: ["sh", "-c", "sleep 86400"]
---
apiVersion: v1
kind: Service
metadata:
  name: db
  namespace: m4-svc-dns
spec:
  clusterIP: None
  selector:
    app: db
  ports:
  - port: 3306
    targetPort: 3306
EOF`,
        verify: H + `NS=m4-svc-dns
kubectl rollout status deploy/db -n $NS --timeout=60s >/dev/null 2>&1
CI=$(kubectl get svc db -n $NS -o jsonpath='{.spec.type} {.spec.clusterIP}' 2>/dev/null)
[ "$CI" = "ClusterIP None" ] && ok headless || ko headless "type/clusterIP='$CI'"
EP=$(kubectl get endpoints db -n $NS -o jsonpath='{.subsets[0].addresses[*].ip}' 2>/dev/null | wc -w)
[ "$EP" = "2" ] && ok endpoints || ko endpoints "endpoints='$EP'"
kubectl run dns-check -n $NS --image=busybox:1.36 --rm -i --restart=Never --quiet -- nslookup db.m4-svc-dns >/dev/null 2>&1 && ok dns-resolve || ko dns-resolve "không phân giải được db.m4-svc-dns"
SEL=$(kubectl get svc db -n $NS -o jsonpath='{.spec.selector.app}' 2>/dev/null)
[ "$SEL" = "db" ] && ok selector || ko selector "selector='$SEL'"
echo "RESULT $P/$T"`,
        solution: `~~~bash
kubectl config use-context kind-ckad
kubectl get svc db -n m4-svc-dns -o wide        # CLUSTER-IP None
kubectl get endpoints db -n m4-svc-dns          # 2 IP pod
kubectl run tmp -n m4-svc-dns --image=busybox:1.36 --rm -i -- nslookup db.m4-svc-dns
# đầu ra in Name: db.m4-svc-dns và Address: <IP pod 1> / <IP pod 2> (A record, không có ClusterIP)
~~~

**Vì sao:** Headless Service ({{clusterIP: None}}) **không** có ClusterIP và kube-proxy **không** proxy; DNS (CoreDNS) trả trực tiếp **A record** chứa IP của mỗi pod có sẵn (Endpoints). Ứng dụng cần gọi từng pod riêng (ví dụ Cassandra, Elasticsearch, StatefulSet) thì dùng headless. Nếu cần load-balance, dùng Service thường (ClusterIP có IP). Headless không có EndpointSlice proxy, DNS là điểm duy nhất để tìm pod.

> Mẹo tiết kiệm thời gian: {{nslookup <ten-dich-vu>.<ns>.svc.cluster.local}} trên headless in ra **tất cả** IP pod; nếu chỉ muốn một IP thì dùng SRV record hoặc StatefulSet.`,
        refs: [{ type: 'doc', title: 'Services', url: 'https://kubernetes.io/docs/concepts/services-networking/service/' }],
        tags: ['service', 'headless', 'clusterIP None', 'dns', 'endpoints'],
      },
      // ---------------------------------------------------------------- 16 Ingress pathType Prefix + rewrite
      {
        id: 'ckad-4-16', no: 16, domain: 'Services & Networking', weight: 5, env: 'kind', minutes: 7,
        title: 'Ingress pathType Prefix + rewrite-target, chỉ một host',
        task: CTX + `Cần ingress-nginx (xem phần giới thiệu). Trong namespace {{m4-ing}} có Deployment + Service {{web-svc}} (trả chữ {{hello-app}}). Tạo/sửa Ingress {{shop}}:
- host {{store.m4.local}}, ingressClassName {{nginx}}
- path {{/app}}, {{pathType: Prefix}}, backend {{web-svc}} cổng 8080
- annotation {{nginx.ingress.kubernetes.io/rewrite-target: /}}

Verify gọi controller qua {{http://ingress-nginx-controller.ingress-nginx.svc.cluster.local}} với header Host.`,
        setup: `kubectl create ns m4-ing --dry-run=client -o yaml | kubectl apply -f -
kubectl delete ingress shop -n m4-ing --ignore-not-found
kubectl delete deploy web -n m4-ing --ignore-not-found --wait=true
kubectl delete svc web-svc -n m4-ing --ignore-not-found
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
  namespace: m4-ing
spec:
  replicas: 1
  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: web
    spec:
      containers:
      - name: echo
        image: hashicorp/http-echo:0.2.3
        args: ["-text=hello-app", "-listen=:8080"]
        ports:
        - containerPort: 8080
---
apiVersion: v1
kind: Service
metadata:
  name: web-svc
  namespace: m4-ing
spec:
  selector:
    app: web
  ports:
  - port: 8080
    targetPort: 8080
EOF`,
        verify: H + `NS=m4-ing
CL=$(kubectl get ingress shop -n $NS -o jsonpath='{.spec.ingressClassName}' 2>/dev/null)
[ "$CL" = "nginx" ] && ok ingress-class || ko ingress-class "ingressClassName='$CL'"
kubectl rollout status deploy/web -n $NS --timeout=60s >/dev/null 2>&1
PT=$(kubectl get ingress shop -n $NS -o jsonpath='{.spec.rules[0].http.paths[0].path} {.spec.rules[0].http.paths[0].pathType} {.spec.rules[0].http.paths[0].backend.service.name} {.spec.rules[0].http.paths[0].backend.service.port.number}' 2>/dev/null)
[ "$PT" = "/app Prefix web-svc 8080" ] && ok path || ko path "path='$PT'"
AN=$(kubectl get ingress shop -n $NS -o jsonpath='{.metadata.annotations.nginx\.ingress\.kubernetes\.io/rewrite-target}' 2>/dev/null)
[ "$AN" = "/" ] && ok rewrite || ko rewrite "rewrite-target='$AN'"
kubectl delete pod m4-16-check -n $NS --ignore-not-found >/dev/null 2>&1
OUT=$(kubectl run m4-16-check -n $NS --image=busybox:1.36 --restart=Never --rm -i --quiet --command -- sh -c 'U=http://ingress-nginx-controller.ingress-nginx.svc.cluster.local; echo A:$(wget -qO- -T 5 --header "Host: store.m4.local" $U/app); echo X:$(wget -qO- -T 5 --header "Host: other.m4.local" $U/app)' 2>&1)
echo "$OUT" | grep -q "A:hello-app" && ok app-path || ko app-path "/app không trả hello-app"
echo "$OUT" | grep -q "^X:" && ! echo "$OUT" | grep -q "X:hello-app" && ok other-host || ko other-host "host khác vẫn tới web-svc"
echo "RESULT $P/$T"`,
        solution: `~~~bash
kubectl config use-context kind-ckad
kubectl apply -f - <<'EOF'
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: shop
  namespace: m4-ing
  annotations:
    nginx.ingress.kubernetes.io/rewrite-target: /
spec:
  ingressClassName: nginx
  rules:
  - host: store.m4.local
    http:
      paths:
      - path: /app
        pathType: Prefix
        backend:
          service:
            name: web-svc
            port:
              number: 8080
EOF
kubectl run check -n m4-ing --image=busybox:1.36 --rm -i -- wget -qO- -T 5 --header "Host: store.m4.local" http://ingress-nginx-controller.ingress-nginx.svc.cluster.local/app
~~~

**Vì sao:** {{pathType: Prefix}} khớp theo đoạn path ({{/app}} khớp {{/app}} và {{/app/x}}). Annotation {{rewrite-target: /}} khiến ingress-nginx **xóa prefix /app** trước khi gửi tới backend, nên http-echo (nghe ở /) trả được {{hello-app}}. Rule có {{host}} chỉ nhận request đúng Header Host; host khác rơi vào default backend (404). Backend trỏ **cổng Service** (8080), không phải containerPort.

> Mẹo tiết kiệm thời gian: {{kubectl describe ingress shop}} hiển thị Backend mỗi path; nếu hiện "endpoints not found" thì service/targetPort sai.`,
        refs: [{ type: 'doc', title: 'Ingress', url: 'https://kubernetes.io/docs/concepts/services-networking/ingress/' }],
        tags: ['ingress', 'pathType', 'rewrite-target', 'ingressClassName'],
      },
      // ---------------------------------------------------------------- 17 NodePort service
      {
        id: 'ckad-4-17', no: 17, domain: 'Services & Networking', weight: 4, env: 'kind', minutes: 4,
        title: 'NodePort: mở port trên node, kiểm tra port/targetPort và nodeRange',
        task: CTX + `Trong namespace {{m4-node}}:
1. Tạo Deployment {{web}} (1 replica, image {{nginxinc/nginx-unprivileged:1.27-alpine}}, cổng 8080).
2. Tạo Service {{web-svc}} loại {{NodePort}}, cổng {{80}} → {{targetPort: 8080}}.

Verify: Service là NodePort, port 80, targetPort 8080, nodePort nằm trong khoảng {{30000-32767}}, Endpoints có IP pod, và gọi được từ một pod tạm trong cluster.`,
        setup: `kubectl create ns m4-node --dry-run=client -o yaml | kubectl apply -f -
kubectl delete svc web-svc -n m4-node --ignore-not-found
kubectl delete deploy web -n m4-node --ignore-not-found --wait=true
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
  namespace: m4-node
spec:
  replicas: 1
  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: web
    spec:
      containers:
      - name: web
        image: nginxinc/nginx-unprivileged:1.27-alpine
        ports:
        - containerPort: 8080
EOF`,
        verify: H + `NS=m4-node
kubectl rollout status deploy/web -n $NS --timeout=60s >/dev/null 2>&1
ST=$(kubectl get svc web-svc -n $NS -o jsonpath='{.spec.type} {.spec.ports[0].port} {.spec.ports[0].targetPort} {.spec.ports[0].nodePort}' 2>/dev/null)
echo "$ST" | grep -qw NodePort && echo "$ST" | awk '{print $1}' | grep -qw NodePort && [ "$(echo "$ST" | awk '{print $2}')" = "80" ] && [ "$(echo "$ST" | awk '{print $3}')" = "8080" ] && ok service || ko service "service='$ST'"
NP=$(echo "$ST" | awk '{print $4}')
[ -n "$NP" ] && [ "$NP" -ge 30000 ] 2>/dev/null && [ "$NP" -le 32767 ] 2>/dev/null && ok nodeport-range || ko nodeport-range "nodePort='$NP'"
EP=$(kubectl get endpoints web-svc -n $NS -o jsonpath='{.subsets[0].addresses[*].ip}' 2>/dev/null | wc -w)
[ "$EP" = "1" ] && ok endpoints || ko endpoints "endpoints='$EP'"
kubectl run check -n $NS --image=busybox:1.36 --rm -i --restart=Never --quiet -- wget -qO- -T 5 http://web-svc 2>/dev/null | grep -qi "welcome to nginx" && ok http || ko http "không gọi được http://web-svc"
echo "RESULT $P/$T"`,
        solution: `~~~bash
kubectl config use-context kind-ckad
kubectl expose deploy web -n m4-node --type=NodePort --port=80 --target-port=8080 --name=web-svc
kubectl get svc web-svc -n m4-node -o wide   # PORT 80:NPORT/TCP, TARGET 8080/TCP
kubectl get endpoints web-svc -n m4-node      # IP pod
kubectl run tmp -n m4-node --image=busybox:1.36 --rm -i -- wget -qO- -T 5 http://web-svc
# port 80 là Service port, targetPort 8080 là cổng container, nodePort được tự động chọn trong 30000-32767
~~~

**Vì sao:** NodePort mở một cổng trên **tất cả node** và forward tới Service; cluster trong cluster gọi trực tiếp tên Service (DNS + ClusterIP) mà không cần nodePort. NodePort dùng khi muốn truy cập từ ngoài cluster mà không có Ingress/LoadBalancer. kind mapping hostPort 80/443 thì có thể curl từ máy host qua {{localhost:<nodePort>}} nếu nodePort trùng hostPort, nhưng thường chỉ dùng nodePort từ pod/node.

> Mẹo tiết kiệm thời gian: {{kubectl get svc -o wide}} in trực tiếp NODE PORT; không cần tính toán. NodePort range mặc định là 30000–32767, có thể đổi qua {{--service-node-port-range}} của kube-apiserver.`,
        refs: [{ type: 'doc', title: 'Services: NodePort', url: 'https://kubernetes.io/docs/concepts/services-networking/service/#nodeport' }],
        tags: ['service', 'nodeport', 'targetPort', 'endpoints'],
      },
    ],
  });
})();
