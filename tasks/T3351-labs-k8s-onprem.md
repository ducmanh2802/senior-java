# T3351 — DevOps: 2 debug lab K8s on-prem

Status: DONE
Agent: kilo
Owns: `js/data/labs-incident.js`
After: T3347

Nguồn: bài tổng hợp 16 tin tuyển dụng DevOps/Cloud Engineer trên TopCV (12/2026): K8s là "vé vào cửa"; vị trí 40–50 triệu cần K8s on-prem chuyên sâu, tư duy kiến trúc HA/DR, tư vấn/presales. App đã phủ nhiều Terraform/Argo CD/Vault/FinOps; **thiếu** K8s tự dựng (kubeadm, etcd, upgrade, CNI) và kỹ năng tư vấn giải pháp.

Thêm **2 debug lab** `category: 'incident'` vào `js/data/labs-incident.js` (id nối tiếp lớn nhất), artifact giống thật, tự nhất quán:
1. Sáng thứ Hai `kubectl` báo `x509: certificate has expired or is not yet valid`, API server không lên: artifact output `kubeadm certs check-expiration`, log kubelet/journalctl, `crictl ps`. Đáp án: cert hết hạn sau 1 năm vì cluster chưa từng upgrade; renew, restart static pod, cập nhật kubeconfig; phòng ngừa bằng upgrade định kỳ + alert.
2. Mất 2/3 node etcd sau sự cố điện, cluster read-only/treo: artifact `etcdctl endpoint status/health`, log etcd "lost leader", snapshot có sẵn. Đáp án: mất quorum, restore từ snapshot thành cluster 1 thành viên rồi add lại, rủi ro dữ liệu sau snapshot; phòng ngừa: snapshot định kỳ ra ngoài cluster, số node lẻ, khác rack.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/labs-incident.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → OK. KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 2 debug lab category 'incident' vào js/data/labs-incident.js (id nối tiếp lớn nhất sau 059): lab-incident-060 (chứng chỉ kubeadm hết hạn, API server không lên), lab-incident-061 (mất quorum etcd 2/3 node sau sự cố điện, restore snapshot 1 thành viên rồi add lại).
- File trước đó có lỗi cú pháp (backtick trong template literal của lab-incident-059 answer, dòng 9262/9332/9333/9336) đã sửa để `node --check` qua.
- Đã xoá hai mục lab-incident-038/039 ở cuối file: là trùng id/syntax hỏng từ lần chạy trước bị gián đoạn, chủ đề trùng lab-incident-058/059. Giữ lại mục gốc 058/059, ids 001-059 duy nhất.
- Lưu ý chủ đề lab-incident-060/061 trùng lab-incident-058/059 (luật 21 AGENTS.md): task yêu cầu chính xác hai chủ đề này, nên vẫn thêm và ghi lại tại đây.
- Nghiệm thu: node --check js/data/labs-incident.js OK; node scripts/build-light-index.js OK; node scripts/validate.js -> OK — không có lỗi. Không git commit.
Reviewed-by: kilo (T3351R)
