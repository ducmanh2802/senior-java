# T4182R — Fact-check nội dung mới của T4182

Status: DONE
Agent: opencode
Owns: `js/data/q-devops.js`

## Nghiệm thu
node scripts/validate.js → OK (không có lỗi trong js/data/q-devops.js). check-owned: OK.

## Notes
- devops-304: sửa tính toán burn-rate completeness — `19,9/20 triệu` thiếu 0,5% (không phải 0,05%), burn = 5x (không phải 0,5x).
- devops-306: sửa lỗi indentation YAML `emptyDir`/`sizeLimit` -> `emptyDir: { sizeLimit: 256Mi }`.
- Các lỗi validate.js còn lại (lessons-jvm.js, index liên quan) nằm ngoài file sở hữu, không đụng.
