/* Multiple-choice bank for the Trac nghiem view - owner: task T318. Format: see AGENTS.md */
(window.QUIZ = window.QUIZ || []).push(
{
  id: 'qz-claude-220',
  topic: 'claude',
  level: 'mid',
  q: '[Eval] Vì sao cần tách một tập held-out không dùng khi tinh chỉnh prompt?',
  options: [
    'Vì tập held-out thường nhỏ hơn nên chấm xong nhanh hơn và cho điểm đại diện hơn tập train dữ liệu',
    'Để điểm phản ánh đúng năng lực thật, tránh "học vẹt" bộ case; tinh chỉnh trên chính tập đó sẽ cho điểm lạc quan giả',
    'Vì tập held-out không cần chấm điểm, chỉ dùng để lưu trữ các case dự phòng khi cần làm lại sau này',
    'Vì tài liệu bắt buộc phải dùng đúng 10.000 case cho held-out, ít hơn thì không đạt tiêu chuẩn'
  ],
  answer: 1,
  explain: `**Đúng: tránh overfitting, điểm held-out gần với thực tế hơn.**

### Cơ chế
Nếu bạn tinh chỉnh prompt trên một tập case rồi lại báo cáo điểm trên chính tập đó, điểm sẽ **lạc quan giả** vì prompt đã "nhìn thấy" các case này (overfitting). Tập held-out không dùng khi tinh chỉnh cho biết năng lực thật trên input mới, gần với hành vi production hơn.

### Vì sao các phương án khác sai
- **Chạy nhanh hơn:** không phải lý do; kích thước hai tập có thể như nhau, held-out vẫn phải chấm đầy đủ.
- **Không cần chấm:** ngược lại — held-out vẫn phải được chấm để có điểm so sánh thực tế.
- **Buộc dùng 10.000 case:** docs không quy định con số cứng; "10.000" chỉ là ví dụ minh hoạ trong tài liệu.

> Thực hành tốt: tách train/dev (dùng để tinh chỉnh) và held-out (chỉ chấm cuối), và thêm mỗi lỗi production mới vào tập test.`
}
);
