/* CKAD quiz part 1 (task T2834): 40 tình huống lý thuyết CKAD, topic devops. */
(window.QUIZ = window.QUIZ || []).push(
{
  id: 'qz-devops-154',
  topic: 'devops', level: 'mid',
  q: '[Design & Build] Bạn cần tạo nhanh một Pod tên web chạy image nginx:1.25 và kiểm tra manifest trước khi apply. Lệnh nào đúng?',
  options: ['kubectl run web --image=nginx:1.25 --dry-run=client -o yaml', 'kubectl create pod web --image=nginx:1.25 --dry-run=client -o yaml', 'kubectl apply -f web.yaml --validate=false', 'kubectl run web nginx:1.25 -o yaml'],
  answer: 0,
  explain: `**Đáp án đúng: {{kubectl run web --image=nginx:1.25 --dry-run=client -o yaml}}.** {{kubectl run}} tạo Pod một cách imperatively; cờ {{--dry-run=client}} chỉ sinh manifest ở phía client mà không gửi lên API server, còn {{-o yaml}} in manifest ra để bạn xem và sửa trước khi apply.

### Vì sao các phương án còn lại sai
- Phương án {{kubectl create pod web --image=nginx:1.25 --dry-run=client -o yaml}} sai vì {{kubectl create pod}} không phải cú pháp chuẩn (phải dùng {{kubectl create deployment}} hoặc {{kubectl run}}).
- Phương án {{kubectl apply -f web.yaml --validate=false}} sai vì apply cần file web.yaml có sẵn, không tạo nhanh manifest; thêm {{--validate=false}} còn tắt kiểm tra schema, rất rủi ro.
- Phương án {{kubectl run web nginx:1.25 -o yaml}} sai vì thiếu {{--image=}} (nginx:1.25 bị coi là tham số lạ) và thiếu {{--dry-run}} nên sẽ tạo Pod thật.`
},
{
  id: 'qz-devops-155',
  topic: 'devops', level: 'mid',
  q: '[Design & Build] Pod có 2 container chia sẻ volume emptyDir. Volume khai báo ở đâu?',
  options: ['spec.volumes và volumeMounts', 'Chỉ khai báo ở container đầu', 'metadata.annotations của Pod', 'spec.initContainers của Pod'],
  answer: 0,
  explain: `**Đáp án đúng: khai báo ở {{spec.volumes}} và mount qua {{volumeMounts}}.** emptyDir là volume tạm do kubelet tạo trên node, dùng chung giữa các container trong cùng Pod. Bạn khai báo volume một lần ở cấp Pod trong {{spec.volumes}}, rồi mỗi container cần dùng phải khai báo {{volumeMounts}} để gắn volume đó vào một đường dẫn bên trong container.

### Vì sao các phương án còn lại sai
- Phương án "Chỉ khai báo ở container đầu" sai vì volume là tài nguyên của Pod, mọi container đều mount được chứ không riêng container đầu.
- Phương án "metadata.annotations của Pod" sai vì annotations chỉ chứa mô tả, không phải nơi khai báo volume.
- Phương án "spec.initContainers của Pod" sai vì initContainers là danh sách container khởi tạo, không phải chỗ khai báo volume.`
},
{
  id: 'qz-devops-156',
  topic: 'devops', level: 'senior',
  q: '[Design & Build] Init container Kubernetes 1.29+ có thể dùng restartPolicy: Always để chạy sidecar. Đúng hay sai?',
  options: ['Đúng', 'Sai, init container không hỗ trợ', 'Chỉ áp dụng cho Deployment', 'Chỉ áp dụng cho Job'],
  answer: 0,
  explain: `**Đáp án đúng: Đúng.** Từ Kubernetes 1.29, init container hỗ trợ {{restartPolicy: Always}} (gọi là native sidecar). Khi đó init container khởi động trước, chạy song song và sống lâu như container chính, chỉ tắt sau khi container chính kết thúc — rất hợp cho proxy mạng hay log shipper.

### Vì sao các phương án còn lại sai
- Phương án "Sai, init container không hỗ trợ" sai vì đây là tính năng đã GA từ 1.29, không còn là alpha.
- Phương án "Chỉ áp dụng cho Deployment" sai vì native sidecar dùng được cho mọi workload chạy Pod (Deployment, StatefulSet, Job, Pod rời).
- Phương án "Chỉ áp dụng cho Job" sai vì Job chỉ là một loại workload, không giới hạn tính năng này.`
},
{
  id: 'qz-devops-157',
  topic: 'devops', level: 'senior',
  multi: true,
  q: '[Design & Build] Job cần 5 pod, tối đa 2 chạy song song. Cấu hình? (Chọn 2)',
  options: ['completions: 5', 'parallelism: 2', 'backoffLimit: 5', 'restartPolicy: Always'],
  answer: [0, 1],
  explain: `**Đáp án đúng: {{completions: 5}} và {{parallelism: 2}}.** {{completions}} quy định tổng số pod phải hoàn thành (ở đây là 5); {{parallelism}} quy định số pod chạy song song tối đa (ở đây là 2). Job sẽ chạy tối đa 2 pod mỗi đợt cho tới khi đủ 5 pod hoàn thành.

### Vì sao các phương án còn lại sai
- Phương án {{backoffLimit: 5}} sai vì đây là số lần thử lại tối đa khi pod lỗi, không liên quan số pod hay mức song song.
- Phương án {{restartPolicy: Always}} sai vì Job yêu cầu restartPolicy là Never hoặc OnFailure; Always sẽ khiến Job không bao giờ kết thúc.`
},
{
  id: 'qz-devops-158',
  topic: 'devops', level: 'senior',
  q: '[Design & Build] CronJob không cho chạy chồng job. Field?',
  options: ['concurrencyPolicy: Forbid', 'suspend: true', 'startingDeadlineSeconds: 0', 'successfulJobsHistoryLimit: 0'],
  answer: 0,
  explain: `**Đáp án đúng: {{concurrencyPolicy: Forbid}}.** Field này quyết định hành vi khi lịch hẹn tới mà job trước vẫn đang chạy: {{Forbid}} bỏ qua lần chạy mới, {{Allow}} cho chạy chồng, còn {{Replace}} huỷ job cũ rồi chạy job mới.

### Vì sao các phương án còn lại sai
- Phương án {{suspend: true}} sai vì nó tạm dừng toàn bộ CronJob, không phải chống chạy chồng.
- Phương án {{startingDeadlineSeconds: 0}} sai vì nó liên quan thời hạn trễ cho phép của lịch, không điều khiển đồng thời.
- Phương án {{successfulJobsHistoryLimit: 0}} sai vì nó chỉ giới hạn số job thành công được giữ lại trong lịch sử.`
},
{
  id: 'qz-devops-159',
  topic: 'devops', level: 'mid',
  q: '[Design & Build] Nạp image local vào kind. Lệnh?',
  options: ['kind load docker-image myapp:1.0 --name ckad', 'kubectl load image myapp:1.0 --name ckad', 'docker push myapp:1.0 --cluster kind-ckad', 'kind import image myapp:1.0 --name ckad'],
  answer: 0,
  explain: `**Đáp án đúng: {{kind load docker-image myapp:1.0 --name ckad}}.** kind chạy Kubernetes bằng các node là container Docker; lệnh này nạp image từ Docker daemon của bạn vào đúng node container của cluster tên ckad, để Pod dùng được image local mà không cần registry.

### Vì sao các phương án còn lại sai
- Phương án {{kubectl load image myapp:1.0 --name ckad}} sai vì kubectl không có lệnh con load image.
- Phương án {{docker push myapp:1.0 --cluster kind-ckad}} sai vì docker push đẩy image lên registry, không nạp vào node kind.
- Phương án {{kind import image myapp:1.0 --name ckad}} sai vì kind không có lệnh con import image.`
},
{
  id: 'qz-devops-160',
  topic: 'devops', level: 'senior',
  q: '[Deployment] Rolling update với maxSurge 1, maxUnavailable 0. Ý nghĩa?',
  options: ['Zero downtime', 'Xoá hết rồi tạo mới', 'Canary từng phần', 'Chỉ scale số bản'],
  answer: 0,
  explain: `**Đáp án đúng: Zero downtime.** {{maxUnavailable: 0}} đảm bảo không pod cũ nào bị xoá trước khi pod mới Ready; {{maxSurge: 1}} cho phép tạo thêm 1 pod mới vượt số mong muốn. Nhờ vậy luôn có đủ pod phục vụ, không gián đoạn.

### Vì sao các phương án còn lại sai
- Phương án "Xoá hết rồi tạo mới" sai vì đó là chiến lược Recreate, ngược với rolling update.
- Phương án "Canary từng phần" sai vì canary là phát hành thử cho một nhóm nhỏ, không phải cơ chế maxSurge/maxUnavailable.
- Phương án "Chỉ scale số bản" sai vì cấu hình này liên quan cách thay thế pod, không phải tăng/giảm số lượng.`
},
{
  id: 'qz-devops-161',
  topic: 'devops', level: 'mid',
  q: '[Deployment] Rollback Deployment. Lệnh?',
  options: ['kubectl rollout undo deployment/web', 'kubectl rollout restart deployment/web', 'kubectl apply -f deployment-old.yaml', 'kubectl scale deployment/web --replicas=0'],
  answer: 0,
  explain: `**Đáp án đúng: {{kubectl rollout undo deployment/web}}.** Lệnh này đưa Deployment về revision (bản) ngay trước đó, khôi phục image và cấu hình cũ; thêm {{--to-revision=N}} nếu muốn về một bản cụ thể.

### Vì sao các phương án còn lại sai
- Phương án {{kubectl rollout restart deployment/web}} sai vì nó khởi động lại pod bằng cách tạo revision mới, không quay về bản cũ.
- Phương án {{kubectl apply -f deployment-old.yaml}} sai vì cần file manifest cũ có sẵn và không đảm bảo đúng revision; đây không phải cách rollback chuẩn.
- Phương án {{kubectl scale deployment/web --replicas=0}} sai vì nó đưa số bản về 0, làm dừng dịch vụ chứ không rollback.`
},
{
  id: 'qz-devops-162',
  topic: 'devops', level: 'lead',
  q: '[Deployment] Canary với 2 Deployment cùng label selector, replica 9:1. Đúng?',
  options: ['Đúng', 'Sai', 'Chỉ dùng Ingress', 'Chỉ dùng HPA'],
  answer: 0,
  explain: `**Đáp án đúng: Đúng.** Service chọn pod theo label; khi hai Deployment cùng label và tỉ lệ replica 9:1, số endpoint của mỗi nhóm tỉ lệ 9:1, nên traffic (cân bằng theo endpoint) cũng chia khoảng 90% cho bản cũ và 10% cho bản mới — đó chính là canary thủ công.

### Vì sao các phương án còn lại sai
- Phương án "Sai" sai vì cơ chế hoàn toàn khả thi và được dùng phổ biến.
- Phương án "Chỉ dùng Ingress" sai vì canary theo tỉ lệ endpoint không bắt buộc Ingress.
- Phương án "Chỉ dùng HPA" sai vì HPA chỉ auto-scaling số bản, không chia traffic.`
},
{
  id: 'qz-devops-163',
  topic: 'devops', level: 'mid',
  q: '[Deployment] Helm install với values override. Lệnh?',
  options: ['helm install myrel chart/ -f values.yaml --set image.tag=1.2', 'helm upgrade myrel chart/ -f values.yaml --set image.tag=1.2', 'helm template myrel chart/ -f values.yaml --set image.tag=1.2', 'helm pull myrel chart/ -f values.yaml --set image.tag=1.2'],
  answer: 0,
  explain: `**Đáp án đúng: {{helm install myrel chart/ -f values.yaml --set image.tag=1.2}}.** {{helm install}} cài một release mới; {{-f values.yaml}} nạp file values, còn {{--set image.tag=1.2}} ghi đè một giá trị lẻ. Cả hai đều override giá trị mặc định trong chart.

### Vì sao các phương án còn lại sai
- Phương án {{helm upgrade myrel chart/ -f values.yaml --set image.tag=1.2}} sai vì upgrade dùng khi release đã tồn tại, không phải cài mới.
- Phương án {{helm template myrel chart/ -f values.yaml --set image.tag=1.2}} sai vì chỉ render manifest ra stdout, không cài gì.
- Phương án {{helm pull myrel chart/ -f values.yaml --set image.tag=1.2}} sai vì chỉ tải chart về máy, không cài.`
},
{
  id: 'qz-devops-164',
  topic: 'devops', level: 'mid',
  q: '[Deployment] Kustomize apply overlay. Lệnh?',
  options: ['kubectl apply -k ./overlays/prod', 'kubectl apply -f kustomization.yaml', 'kustomize build | kubectl apply -f -', 'Cả cách -k và kustomize build đều đúng'],
  answer: 3,
  explain: `**Đáp án đúng: cả {{kubectl apply -k ./overlays/prod}} lẫn {{kustomize build | kubectl apply -f -}} đều dùng được.** {{kubectl apply -k}} build overlay rồi apply trực tiếp; cách còn lại build ra stdout rồi pipe cho apply, cho cùng kết quả. Vì hai cách đều đúng nên đáp án "cả hai" là chính xác.

### Vì sao phương án còn lại sai
- Phương án {{kubectl apply -f kustomization.yaml}} sai vì apply -f không hiểu file kustomization.yaml; phải dùng -k hoặc build trước rồi mới apply.`
},
{
  id: 'qz-devops-165',
  topic: 'devops', level: 'senior',
  q: '[Observability] Readiness probe fail. Kết quả?',
  options: ['Remove khỏi Service endpoints', 'Pod bị xoá và khởi tạo lại', 'Container bị restart liên tục', 'Số bản replica bị giảm xuống'],
  answer: 0,
  explain: `**Đáp án đúng: Pod bị remove khỏi Service endpoints.** Readiness probe fail nghĩa là pod chưa sẵn sàng nhận traffic; kubelet gỡ IP của pod khỏi danh sách endpoint của Service, nên không còn request nào được gửi tới, nhưng pod vẫn chạy (khác với liveness).

### Vì sao các phương án còn lại sai
- Phương án "Pod bị xoá và khởi tạo lại" sai vì đó là hành vi của liveness probe khi fail, không phải readiness.
- Phương án "Container bị restart liên tục" sai vì readiness fail không restart container.
- Phương án "Số bản replica bị giảm xuống" sai vì readiness không tác động tới số lượng replica.`
},
{
  id: 'qz-devops-166',
  topic: 'devops', level: 'senior',
  q: '[Observability] Xem log container trước trong pod nhiều container. Lệnh?',
  options: ['kubectl logs pod -c ctr --previous', 'kubectl logs pod --all-containers', 'kubectl describe pod ctr --previous', 'kubectl top pod ctr --previous'],
  answer: 0,
  explain: `**Đáp án đúng: {{kubectl logs pod -c ctr --previous}}.** {{-c ctr}} chọn đúng container trong pod nhiều container; {{--previous}} lấy log của instance container trước (instance đã chết hoặc vừa khởi động lại) thay vì instance hiện tại.

### Vì sao các phương án còn lại sai
- Phương án {{kubectl logs pod --all-containers}} sai vì in log của mọi container và không lấy instance trước.
- Phương án {{kubectl describe pod ctr --previous}} sai vì describe không có cờ --previous và không in log.
- Phương án {{kubectl top pod ctr --previous}} sai vì top hiển thị tài nguyên, không phải log.`
},
{
  id: 'qz-devops-167',
  topic: 'devops', level: 'senior',
  q: '[Observability] kubectl debug mục đích chính?',
  options: ['Debug pod không có shell mà không restart', 'Thay thế toàn bộ container chính đang chạy', 'Tăng số lượng bản replica của Deployment', 'Cập nhật image mới cho container chính'],
  answer: 0,
  explain: `**Đáp án đúng: Debug pod không có shell mà không restart.** {{kubectl debug}} gắn một ephemeral container vào pod đang chạy để bạn mở shell hoặc kiểm tra (ví dụ image distroless không có shell), mà không phải restart hay thay đổi container gốc.

### Vì sao các phương án còn lại sai
- Phương án "Thay thế toàn bộ container chính đang chạy" sai vì ephemeral container chỉ chèn thêm, không thay container chính.
- Phương án "Tăng số lượng bản replica của Deployment" sai vì debug không liên quan scaling.
- Phương án "Cập nhật image mới cho container chính" sai vì debug không đổi image của container.`
},
{
  id: 'qz-devops-168',
  topic: 'devops', level: 'senior',
  q: '[Observability] Startup probe dùng để?',
  options: ['Cho app khởi động chậm', 'Thay thế readiness probe', 'Kiểm tra rò rỉ bộ nhớ', 'Tự động scale số bản'],
  answer: 0,
  explain: `**Đáp án đúng: Cho app khởi động chậm.** Startup probe chạy trước liveness/readiness; trong khi nó chưa pass, hai probe kia bị tạm vô hiệu, nên app có thời gian khởi động (ví dụ JVM, migrate DB) mà không bị kill oan.

### Vì sao các phương án còn lại sai
- Phương án "Thay thế readiness probe" sai vì startup chỉ hoãn readiness/liveness lúc đầu, không thay thế vai trò của readiness.
- Phương án "Kiểm tra rò rỉ bộ nhớ" sai vì đó không phải mục đích của startup probe.
- Phương án "Tự động scale số bản" sai vì scaling là việc của HPA, không phải probe.`
},
{
  id: 'qz-devops-169',
  topic: 'devops', level: 'mid',
  q: '[Config & Security] Tạo Secret từ file env. Lệnh?',
  options: ['kubectl create secret generic db --from-env-file=.env', 'kubectl create secret generic db --from-literal-file=.env', 'kubectl apply secret db --from-file=.env', 'kubectl create secret db .env'],
  answer: 0,
  explain: `**Đáp án đúng: {{kubectl create secret generic db --from-env-file=.env}}.** {{--from-env-file}} đọc file dạng KEY=VALUE (mỗi dòng một cặp) rồi tạo Secret generic với mỗi key là một entry dữ liệu.

### Vì sao các phương án còn lại sai
- Phương án {{kubectl create secret generic db --from-literal-file=.env}} sai vì không có cờ --from-literal-file; --from-literal mới nhận giá trị trực tiếp.
- Phương án {{kubectl apply secret db --from-file=.env}} sai vì apply cần manifest, không có cú pháp secret + from-file như vậy.
- Phương án {{kubectl create secret db .env}} sai vì thiếu loại secret (generic/docker-registry/tls) và cờ nguồn dữ liệu.`
},
{
  id: 'qz-devops-170',
  topic: 'devops', level: 'mid',
  q: '[Config & Security] Mount Secret key password thành file pass.txt. Field?',
  options: ['items key/path', 'subPath: file', 'envFrom: secret', 'readOnly: true'],
  answer: 0,
  explain: `**Đáp án đúng: {{items}} với {{key}} và {{path}}.** Trong {{volumeMounts}}, dùng {{items}} để ánh xạ từng key của Secret thành một file cụ thể, ví dụ key password ghi ra file pass.txt; {{subPath}} không làm được việc đổi key thành tên file.

### Vì sao các phương án còn lại sai
- Phương án {{subPath: file}} sai vì subPath chọn một file/thư mục con để mount, không ánh xạ key sang tên file mới.
- Phương án {{envFrom: secret}} sai vì nó đưa toàn bộ key thành biến môi trường, không tạo file.
- Phương án {{readOnly: true}} sai vì chỉ đặt quyền đọc, không quyết định tên file.`
},
{
  id: 'qz-devops-171',
  topic: 'devops', level: 'mid',
  q: '[Config & Security] runAsNonRoot true và runAsUser 1000. Ý nghĩa?',
  options: ['Chạy UID 1000, không root', 'Chạy bằng tài khoản root', 'Container chạy privileged', 'Mở toàn bộ capabilities'],
  answer: 0,
  explain: `**Đáp án đúng: Chạy UID 1000, không root.** {{runAsNonRoot: true}} buộc container không được chạy bằng UID 0 (root); {{runAsUser: 1000}} chỉ định UID cụ thể là 1000. Đây là bước hardening cơ bản để giảm rủi ro leo thang đặc quyền.

### Vì sao các phương án còn lại sai
- Phương án "Chạy bằng tài khoản root" sai vì runAsNonRoot: true cấm root.
- Phương án "Container chạy privileged" sai vì privileged là quyền cao, ngược với cấu hình này.
- Phương án "Mở toàn bộ capabilities" sai vì đây là cấu hình an toàn, không mở capabilities.`
},
{
  id: 'qz-devops-172',
  topic: 'devops', level: 'mid',
  q: '[Config & Security] ResourceQuota áp dụng ở cấp nào?',
  options: ['Namespace', 'Pod', 'Node', 'Container'],
  answer: 0,
  explain: `**Đáp án đúng: Namespace.** ResourceQuota đặt trong một namespace và giới hạn tổng tài nguyên (CPU, memory, số pod, số PVC...) mà toàn bộ namespace đó được dùng, giúp một team không chiếm hết tài nguyên của cluster.

### Vì sao các phương án còn lại sai
- Phương án "Pod" sai vì giới hạn theo pod là LimitRange, không phải ResourceQuota.
- Phương án "Node" sai vì node là tài nguyên vật lý, không phải phạm vi của ResourceQuota.
- Phương án "Container" sai vì giới hạn theo container là requests/limits trong LimitRange.`
},
{
  id: 'qz-devops-173',
  topic: 'devops', level: 'mid',
  q: '[Config & Security] Tắt auto-mount SA token. Cách?',
  options: ['automountServiceAccountToken: false', 'serviceAccountName: default-token', 'serviceAccountToken: disabled', 'automountServiceAccountToken: true'],
  answer: 0,
  explain: `**Đáp án đúng: {{automountServiceAccountToken: false}}.** Đặt field này ở ServiceAccount (hoặc trên Pod) sẽ chặn kubelet tự động mount token của ServiceAccount vào pod, giảm bề mặt tấn công khi app không cần gọi API server.

### Vì sao các phương án còn lại sai
- Phương án {{serviceAccountName: default-token}} sai vì đây không phải field hợp lệ để tắt mount.
- Phương án {{serviceAccountToken: disabled}} sai vì không có field tên như vậy trong Pod spec.
- Phương án {{automountServiceAccountToken: true}} sai vì gán true là bật auto-mount, ngược yêu cầu.`
}
);
(window.QUIZ = window.QUIZ || []).push(
{
  id: 'qz-devops-174',
  topic: 'devops', level: 'senior',
  multi: true,
  q: '[Config & Security] Kiểm tra quyền RBAC của SA. Lệnh? (Chọn 2)',
  options: ['kubectl auth can-i list pods --as=system:serviceaccount:ns:sa', 'kubectl auth can-i create deployments --as=system:serviceaccount:ns:sa', 'kubectl get rolebinding -A', 'kubectl describe sa'],
  answer: [0, 1],
  explain: `**Đáp án đúng: {{kubectl auth can-i ... --as=system:serviceaccount:ns:sa}}.** {{kubectl auth can-i}} hỏi API server xem một chủ thể có quyền làm một hành động không; {{--as=...}} giả lập đúng ServiceAccount (namespace ns, tên sa) để kiểm tra quyền list pods và create deployments.

### Vì sao các phương án còn lại sai
- Phương án {{kubectl get rolebinding -A}} sai vì chỉ liệt kê binding, không cho biết SA có thực sự được phép làm hành động nào.
- Phương án {{kubectl describe sa}} sai vì chỉ xem thông tin ServiceAccount, không kiểm tra quyền RBAC.`
},
{
  id: 'qz-devops-175',
  topic: 'devops', level: 'senior',
  q: '[App Networking] Endpoints rỗng thường vì?',
  options: ['Selector không match label hoặc pod chưa Ready', 'Service port khai báo không khớp container', 'Cluster DNS phân giải sai tên Service', 'DNS cache trong node trả về bản ghi cũ'],
  answer: 0,
  explain: `**Đáp án đúng: Selector không match label hoặc pod chưa Ready.** Endpoints của một Service được sinh tự động từ các pod khớp selector và đang Ready; nếu không pod nào khớp label, hoặc pod còn chưa qua readiness, danh sách endpoint sẽ rỗng và request bị lỗi kết nối.

### Vì sao các phương án còn lại sai
- Phương án "Service port khai báo không khớp container" sai vì port sai gây lỗi kết nối tới một endpoint, không làm rỗng danh sách.
- Phương án "Cluster DNS phân giải sai tên Service" sai vì DNS chỉ phân giải tên, không quyết định danh sách endpoint.
- Phương án "DNS cache trong node trả về bản ghi cũ" sai vì cache DNS không tạo ra danh sách endpoint.`
},
{
  id: 'qz-devops-176',
  topic: 'devops', level: 'mid',
  q: '[App Networking] targetPort trong Service là gì?',
  options: ['Port container lắng nghe', 'Port client gọi Service', 'Port node expose', 'Port ingress backend'],
  answer: 0,
  explain: `**Đáp án đúng: Port container lắng nghe.** Trong Service, {{port}} là port mà client gọi tới, còn {{targetPort}} là port thực tế trên pod/container mà traffic được chuyển tới (thường trùng containerPort). Service dựa vào targetPort để mở đúng đường tới app.

### Vì sao các phương án còn lại sai
- Phương án "Port client gọi Service" sai vì đó là vai trò của {{port}}, không phải targetPort.
- Phương án "Port node expose" sai vì đó là NodePort, một khái niệm khác.
- Phương án "Port ingress backend" sai vì targetPort không liên quan cấu hình Ingress.`
},
{
  id: 'qz-devops-177',
  topic: 'devops', level: 'senior',
  q: '[App Networking] Ingress rewrite path /api về /. Annotation?',
  options: ['nginx.ingress.kubernetes.io/rewrite-target: /', 'nginx.ingress.kubernetes.io/use-regex: "true"', 'nginx.ingress.kubernetes.io/proxy-pass: "/"', 'nginx.ingress.kubernetes.io/rewrite: "/"'],
  answer: 0,
  explain: `**Đáp án đúng: {{nginx.ingress.kubernetes.io/rewrite-target: /}}.** Annotation này của ingress-nginx quy định đường dẫn sau khi rewrite; kết hợp với regex capture trong path, request /api/... được viết lại về / trước khi chuyển tới backend.

### Vì sao các phương án còn lại sai
- Phương án {{nginx.ingress.kubernetes.io/use-regex: "true"}} sai vì nó chỉ bật diễn giải regex cho path, không rewrite.
- Phương án {{nginx.ingress.kubernetes.io/proxy-pass: "/"}} sai vì không có annotation proxy-pass trong ingress-nginx.
- Phương án {{nginx.ingress.kubernetes.io/rewrite: "/"}} sai vì tên annotation rewrite không tồn tại; phải là rewrite-target.`
},
{
  id: 'qz-devops-178',
  topic: 'devops', level: 'lead',
  q: '[App Networking] NetworkPolicy default deny ingress, cho phép pod frontend cùng namespace. Field?',
  options: ['podSelector trong ingress.from', 'namespaceSelector trong ingress', 'egress section trong policy', 'policyTypes: Egress only'],
  answer: 0,
  explain: `**Đáp án đúng: {{podSelector}} trong {{ingress.from}}.** Khi policy mặc định deny mọi ingress, bạn thêm một rule {{ingress}} với {{from.podSelector}} chọn đúng label của pod frontend trong cùng namespace; traffic từ các pod đó sẽ được phép vào.

### Vì sao các phương án còn lại sai
- Phương án {{namespaceSelector trong ingress}} sai vì namespaceSelector chọn theo namespace, không chọn pod cùng namespace.
- Phương án {{egress section trong policy}} sai vì egress điều khiển traffic đi ra, không phải chiều vào.
- Phương án {{policyTypes: Egress only}} sai vì cần Ingress trong policyTypes để rule ingress có hiệu lực.`
},
{
  id: 'qz-devops-179',
  topic: 'devops', level: 'mid',
  q: '[App Networking] DNS service cùng namespace. Format?',
  options: ['svc-name', 'svc-name.namespace.svc.cluster.local', 'Cả tên ngắn svc-name lẫn FQDN svc-name.namespace.svc.cluster.local', 'svc-name.cluster.local'],
  answer: 2,
  explain: `**Đáp án đúng: cả tên ngắn lẫn FQDN.** Trong cùng namespace, pod có thể giải quyết tên Service bằng tên ngắn {{svc-name}} hoặc FQDN đầy đủ {{svc-name.namespace.svc.cluster.local}}; cả hai đều được CoreDNS phân giải đúng.

### Vì sao các phương án còn lại sai
- Phương án {{svc-name}} sai vì dù đúng nhưng chưa đủ — FQDN cũng hoạt động.
- Phương án {{svc-name.namespace.svc.cluster.local}} sai vì dù đúng nhưng chưa đủ — tên ngắn cũng hoạt động.
- Phương án {{svc-name.cluster.local}} sai vì thiếu phần {{namespace.svc}}; đây không phải FQDN hợp lệ của Kubernetes.`
},
{
  id: 'qz-devops-180',
  topic: 'devops', level: 'senior',
  q: '[Design & Build] Liveness probe exec trả exit code khác 0. Điều gì xảy ra?',
  options: ['Container restart', 'Pod bị xoá', 'Traffic ngắt', 'Không gì'],
  answer: 0,
  explain: `**Đáp án đúng: {{Container restart}}.** Liveness probe thất bại (exit code ≠ 0) khiến kubelet khởi động lại container theo {{restartPolicy}} của Pod (mặc định Always), không xoá Pod hay ngắt traffic.

### Vì sao các phương án còn lại sai
- Phương án {{Pod bị xoá}} sai vì liveness fail chỉ restart container, Pod vẫn tồn tại.
- Phương án {{Traffic ngắt}} sai vì traffic ngắt là hành vi của readiness probe fail, không phải liveness.
- Phương án {{Không gì}} sai vì liveness probe có tác dụng rõ ràng: restart container khi fail.`
},
{
  id: 'qz-devops-181',
  topic: 'devops', level: 'senior',
  q: '[Deployment] Tạm dừng rollout. Lệnh?',
  options: ['kubectl rollout pause deployment/web', 'kubectl rollout hold', 'kubectl scale 0', 'kubectl rollout status'],
  answer: 0,
  explain: `**Đáp án đúng: {{kubectl rollout pause deployment/web}}.** Lệnh này tạm dừng rollout đang chạy của Deployment; để tiếp tục dùng {{kubectl rollout resume deployment/web}}.

### Vì sao các phương án còn lại sai
- Phương án {{kubectl rollout hold}} sai vì không có sub-command {{hold}} trong {{kubectl rollout}}.
- Phương án {{kubectl scale 0}} sai vì scale về 0 sẽ dừng toàn bộ Pod, không phải tạm dừng rollout.
- Phương án {{kubectl rollout status}} sai vì chỉ theo dõi tiến trình rollout, không tác động đến nó.`
},
{
  id: 'qz-devops-182',
  topic: 'devops', level: 'senior',
  q: '[Observability] {{kubectl top pod}} cần gì?',
  options: ['metrics-server', 'kube-state-metrics', 'prometheus', 'node-exporter'],
  answer: 0,
  explain: `**Đáp án đúng: {{metrics-server}}.** {{kubectl top pod}} (và {{kubectl top node}}) gọi Metrics API ({{metrics.k8s.io}}) do {{metrics-server}} cung cấp; không có metrics-server thì lệnh báo lỗi "metrics not available".

### Vì sao các phương án còn lại sai
- Phương án {{kube-state-metrics}} sai vì nó xuất metric trạng thái object (pod, deployment...) cho Prometheus, không phục vụ Metrics API cho kubectl top.
- Phương án {{prometheus}} sai vì Prometheus là hệ thống thu thập/lưu metric, không cung cấp Metrics API cho kubectl.
- Phương án {{node-exporter}} sai vì nó thu thập metric cấp node (CPU, disk, network) cho Prometheus, không liên quan kubectl top.`
},
{
  id: 'qz-devops-183',
  topic: 'devops', level: 'lead',
  q: '[Config & Security] ConfigMap {{immutable: true}}. Chú ý?',
  options: ['Không thể sửa; phải tạo mới và update Pod', 'Tự động reload', 'Giảm tải etcd', 'Mount read-only'],
  answer: 0,
  explain: `**Đáp án đúng: {{Không thể sửa; phải tạo mới và update Pod}}.** ConfigMap {{immutable: true}} không thể update, patch, hay replace; thay đổi nội dung buộc phải tạo ConfigMap mới (tên khác) rồi cập nhật Pod trỏ sang ConfigMap mới — giúp giảm tải etcd và tránh thay đổi ngẫu nhiên.

### Vì sao các phương án còn lại sai
- Phương án {{Tự động reload}} sai vì immutable không liên quan cơ chế reload; Pod phải restart hoặc dùng wave để nhận ConfigMap mới.
- Phương án {{Giảm tải etcd}} sai vì đây là lợi ích phụ, không phải hành vi bắt buộc khi dùng immutable.
- Phương án {{Mount read-only}} sai vì immutable chỉ cấm ghi ở API server, volume mount vẫn có thể read-only hoặc không tuỳ cấu hình.`
},
{
  id: 'qz-devops-184',
  topic: 'devops', level: 'senior',
  q: '[App Networking] Ingress {{pathType: Prefix}}, request {{/api/users}} có match {{/api}} không?',
  options: ['Có', 'Không', 'Chỉ {{/api/}}', 'Chỉ root'],
  answer: 0,
  explain: `**Đáp án đúng: {{Có}}.** {{pathType: Prefix}} so khớp theo tiền tố; {{/api}} là tiền tố của {{/api/users}} nên request khớp.

### Vì sao các phương án còn lại sai
- Phương án {{Không}} sai vì Prefix match chính xác tiền tố, {{/api/users}} bắt đầu bằng {{/api}}.
- Phương án {{Chỉ /api/}} sai vì Prefix không yêu cầu dấu gạch chéo cuối.
- Phương án {{Chỉ root}} sai vì root {{/}} khớp mọi đường dẫn, không chỉ {{/api}}.`
},
{
  id: 'qz-devops-185',
  topic: 'devops', level: 'senior',
  multi: true,
  q: '[Design & Build] Native sidecar K8s 1.29+. Đặc điểm? (Chọn 2)',
  options: ['Khởi động trước main', 'Chạy song song với main', 'Chỉ chạy một lần', 'Không mount volume'],
  answer: [0, 1],
  explain: `**Đáp án đúng: {{Khởi động trước main}} và {{Chạy song song với main}}.** Native sidecar (init container với {{restartPolicy: Always}}) khởi động trước container chính, chạy song song suốt vòng đời Pod, và chỉ dừng sau khi container chính kết thúc — khác init container truyền thống chỉ chạy một lần và thoát.

### Vì sao các phương án còn lại sai
- Phương án {{Chỉ chạy một lần}} sai vì đó là init container truyền thống, không phải native sidecar.
- Phương án {{Không mount volume}} sai vì native sidecar vẫn mount volume bình thường như container khác.`
},
{
  id: 'qz-devops-186',
  topic: 'devops', level: 'mid',
  q: '[Deployment] Helm rollback về revision 2. Lệnh?',
  options: ['helm rollback myrel 2', 'helm undo', 'helm upgrade --version 2', 'helm revert'],
  answer: 0,
  explain: `**Đáp án đúng: {{helm rollback myrel 2}}.** {{helm rollback <release> <revision>}} đưa release về bản revision chỉ định; {{helm history myrel}} để xem danh sách revision.

### Vì sao các phương án còn lại sai
- Phương án {{helm undo}} sai vì không có lệnh {{helm undo}}.
- Phương án {{helm upgrade --version 2}} sai vì {{--version}} của upgrade chỉ định version chart, không phải revision release.
- Phương án {{helm revert}} sai vì không có lệnh {{helm revert}} trong Helm.`
},
{
  id: 'qz-devops-187',
  topic: 'devops', level: 'lead',
  q: '[Observability] Manifest dùng {{extensions/v1beta1}} Ingress trên K8s 1.30+. Cần gì?',
  options: ['Migrate sang {{networking.k8s.io/v1}}', 'Giữ nguyên', 'Dùng {{v1beta1}} networking', 'Xoá Ingress'],
  answer: 0,
  explain: `**Đáp án đúng: {{Migrate sang networking.k8s.io/v1}}.** {{extensions/v1beta1}}, {{apps/v1beta1}}, {{networking.k8s.io/v1beta1}} đã bị xoá hoàn toàn từ Kubernetes 1.22+; trên 1.30+ bắt buộc dùng {{networking.k8s.io/v1}} (GA từ 1.19).

### Vì sao các phương án còn lại sai
- Phương án {{Giữ nguyên}} sai vì API version này không còn tồn tại, apply sẽ báo lỗi "no matches for kind".
- Phương án {{Dùng v1beta1 networking}} sai vì {{networking.k8s.io/v1beta1}} cũng đã bị xoá từ 1.22.
- Phương án {{Xoá Ingress}} sai vì không cần xoá, chỉ cần chuyển apiVersion và điều chỉnh field (ví dụ {{pathType}} bắt buộc).`
},
{
  id: 'qz-devops-188',
  topic: 'devops', level: 'mid',
  q: '[Config & Security] LimitRange default request/limit. Nếu Pod không specify resources?',
  options: ['Áp dụng default', 'Pod bị reject', 'Dùng node capacity', 'Không limit'],
  answer: 0,
  explain: `**Đáp án đúng: {{Áp dụng default}}.** LimitRange trong namespace có thể định nghĩa {{default}} (và {{defaultRequest}}) cho container; khi Pod tạo container không khai báo resources, kubelet tự động gán giá trị default này.

### Vì sao các phương án còn lại sai
- Phương án {{Pod bị reject}} sai vì Pod chỉ bị reject nếu vi phạm {{max}} hoặc {{min}} của LimitRange, không phải khi thiếu resources.
- Phương án {{Dùng node capacity}} sai vì không có cơ chế tự dùng capacity node; container không limit có thể dùng hết resource node (OOM risk).
- Phương án {{Không limit}} sai vì LimitRange default chính là cơ chế gán limit mặc định để tránh trường hợp này.`
},
{
  id: 'qz-devops-189',
  topic: 'devops', level: 'lead',
  q: '[App Networking] NetworkPolicy egress cho phép DNS và HTTPS. Phải khai báo gì?',
  options: ['egress UDP 53 và TCP 443', 'Chỉ policyTypes Ingress', 'podSelector rỗng', 'namespaceSelector'],
  answer: 0,
  explain: `**Đáp án đúng: {{egress UDP 53 và TCP 443}}.** Khi {{policyTypes}} có {{Egress}} (default deny egress), Pod không thể ra ngoài trừ khi rule egress cho phép. DNS dùng UDP 53 (và đôi khi TCP 53), HTTPS dùng TCP 443 — cần allow cả hai.

### Vì sao các phương án còn lại sai
- Phương án {{Chỉ policyTypes Ingress}} sai vì Ingress chỉ kiểm soát traffic vào, không kiểm soát traffic ra (egress).
- Phương án {{podSelector rỗng}} sai vì
~~~text
podSelector: {}
~~~
chọn tất cả Pod trong namespace, không định nghĩa rule allow port cụ thể.
- Phương án {{namespaceSelector}} sai vì nó chọn namespace cho rule, không thay thế việc khai báo port/protocol trong {{egress.to.ports}}.`
},
{
  id: 'qz-devops-190',
  topic: 'devops', level: 'senior',
  q: '[Design & Build] Job {{backoffLimit: 4}}. Ý nghĩa?',
  options: ['Tối đa 4 lần retry', '4 pod song song', 'Hoàn thành 4 pod', 'Timeout 4 phút'],
  answer: 0,
  explain: `**Đáp án đúng: {{Tối đa 4 lần retry}}.** {{backoffLimit}} chỉ định số lần thử lại (retry) tối đa của Pod khi Job fail trước khi Job được đánh dấu Failed; mặc định là 6.

### Vì sao các phương án còn lại sai
- Phương án {{4 pod song song}} sai vì đó là {{parallelism}}, không phải backoffLimit.
- Phương án {{Hoàn thành 4 pod}} sai vì đó là {{completions}}.
- Phương án {{Timeout 4 phút}} sai vì timeout là {{activeDeadlineSeconds}}, không liên quan backoffLimit.`
},
{
  id: 'qz-devops-191',
  topic: 'devops', level: 'mid',
  q: '[Deployment] Kustomize patch image. Khai báo?',
  options: ['images: [{name, newTag}]', 'patches: [{image}]', 'resources: [image]', 'configMapGenerator'],
  answer: 0,
  explain: `**Đáp án đúng: dùng transformer {{images}} trong {{kustomization.yaml}}.** Cú pháp:
~~~text
images: [{name: myapp, newTag: v1}]
~~~
Cho phép thay đổi name, newTag, newName, digest của image mà không cần viết patch phức tạp.

### Vì sao các phương án còn lại sai
- Phương án
~~~text
patches: [{image}]
~~~
sai vì {{patchesStrategicMerge}} hoặc {{patchesJson6902}} dùng cho patch tài nguyên chung, không có field {{image}} chuyên biệt.
- Phương án {{resources: [image]}} sai vì {{resources}} liệt kê file manifest, không patch image.
- Phương án {{configMapGenerator}} sai vì nó sinh ConfigMap, không liên quan image container.`
},
{
  id: 'qz-devops-192',
  topic: 'devops', level: 'lead',
  multi: true,
  q: '[Observability] Pod CrashLoopBackOff debug. Bước? (Chọn 2)',
  options: ['kubectl logs --previous', 'kubectl describe pod', 'kubectl delete pod', 'kubectl scale 0'],
  answer: [0, 1],
  explain: `**Đáp án đúng: {{kubectl logs --previous}} và {{kubectl describe pod}}.** {{kubectl logs --previous}} xem log của container instance trước (đã crash), {{kubectl describe pod}} hiện Events (OOMKilled, BackOff, ImagePull...) giúp xác định nguyên nhân gốc.

### Vì sao các phương án còn lại sai
- Phương án {{kubectl delete pod}} sai vì xóa Pod mất bằng chứng debug; nên lấy log/events trước.
- Phương án {{kubectl scale 0}} sai vì scale Deployment về 0 không giúp debug Pod đang crash, chỉ tạm dừng workload.`
},
{
  id: 'qz-devops-193',
  topic: 'devops', level: 'mid',
  q: '[App Networking] Service NodePort expose 30080. Client truy cập qua?',
  options: ['<NodeIP>:30080', 'ClusterIP:30080', 'PodIP:30080', 'Service name:30080'],
  answer: 0,
  explain: `**Đáp án đúng: {{<NodeIP>:30080}}.** NodePort mở port cố định (30000–32767) trên **mọi Node** trong cluster; client truy cập qua IP của bất kỳ Node nào kèm port đó. ClusterIP chỉ truy cập được trong cluster, PodIP là động, Service name chỉ resolve nội bộ.

### Vì sao các phương án còn lại sai
- Phương án {{ClusterIP:30080}} sai vì ClusterIP không lắng nghe NodePort; NodePort là port riêng trên Node.
- Phương án {{PodIP:30080}} sai vì PodIP không cố định và Pod không lắng nghe NodePort.
- Phương án {{Service name:30080}} sai vì DNS Service resolve ra ClusterIP, không phải NodeIP:NodePort.`
}
);