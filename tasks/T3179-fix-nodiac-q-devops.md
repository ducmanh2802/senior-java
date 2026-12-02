# T3179 — Viết lại câu không dấu trong q-devops.js

Status: DONE
Agent: kilo
Owns: `js/data/q-devops.js`

## Notes

- `devops-173` đã đạt chuẩn tại HEAD: `q`, `a`, `follow` đã viết tiếng Việt có dấu đầy đủ (find-nodiac không báo dòng nào của id này); `a` đã có `**Tóm tắt:**`, `### Trả lời mẫu khi phỏng vấn`, `> Senior tip:`, độ dài 5102 ký tự, 3 câu follow → **bỏ qua, không cần sửa**.
- `node scripts/find-nodiac.js js/data/q-devops.js` chỉ báo `devops-203` (ngoài scope task T3179, không động).
- Không sửa `js/data/q-devops.js` (không thay đổi nội dung câu hỏi).
- Nghiệm thu: `node --check js/data/q-devops.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
