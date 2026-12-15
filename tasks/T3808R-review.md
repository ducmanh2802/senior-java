# T3808R — Fact-check nội dung mới của T3808

Status: DONE
Agent: opencode
Owns: `js/data/lessons-modern.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3808 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check nội dung MỚI của T3808 trong `js/data/lessons-modern.js` (lesson-modern-024, lesson-modern-025). Đã sửa các lỗi kiến thức sau, không đổi văn phong/bố cục, không thêm/xoá mục, không đụng nội dung ở HEAD:

lesson-modern-024:
- Mục "Ví dụ đời thực" + Pitfall đầu tiên: bản cũ nói code Java 21 có `case Payment p` tổng quát đứng trước vẫn biên dịch vì "có {{default}} ở cuối nên nhánh hẹp bị nuốt lặng lẽ". Sai cơ chế: dominance là lỗi biên dịch bất kể có `default` hay không (JEP 441 không có ngoại lệ default cho unreachable pattern). Đã viết lại ví dụ thành bản Java 17 chuỗi `instanceof` (compiler không kiểm tra dominance ở đó nên sai số tiền âm thầm là hợp lý), và nêu rõ bản Java 21 bị compiler chặn, thêm `default` cũng không cứu được.
- Đã kiểm chứng ĐÚNG, giữ nguyên: selector null ném NullPointerException khi thiếu `case null` (theo JEP 441, `default` KHÔNG khớp null); guard không đóng góp exhaustiveness; record pattern lồng không khớp khi component trung gian null; điều kiện lược bỏ `permits` (chỉ khi mọi subtype trực tiếp cùng compilation unit; cùng module/package); record là final nên không làm non-sealed được.

lesson-modern-025:
- Khai báo sai IDENTITY_FINISH: bản cũ nói stream trả thẳng heap, "lỗi sai thứ tự mà không có ngoại lệ". Sai với collector này: container là PriorityQueue còn kết quả là List, stream bỏ qua finisher và trả thẳng container nên nổ ClassCastException khi gán kết quả (đã kiểm chứng thực tế trên JDK 17). Đã sửa ở body (mục Characteristics), Pitfall và câu trắc nghiệm kiểm tra số 2 (đáp án + explain).
- Độ chính xác "K nhân số luồng": combiner quên cắt cho kết quả là bội số của K theo số heap tạm/phần việc được gộp, chứ không "chính xác bằng K nhân số luồng". Đã sửa wording ở Tóm tắt, mục Combiner, ví dụ đời thực, Pitfall và câu kiểm tra số 1.

Kiểm chứng đã chạy:
- node --check js/data/lessons-modern.js: OK. Không có ký tự Trung/Nhật/Hàn lẫn vào.
- node scripts/test-lessons.js lesson-modern-024 và lesson-modern-025: đều OK 2/2 bài tập (biên dịch thật JDK 17, không dùng cache).
- node scripts/check-owned.js tasks/T3808R-review.md: check-owned: OK.
- node scripts/validate.js: file sở hữu (lessons-modern.js) không có lỗi; còn 2 lỗi thuộc file ngoài phạm vi T3808R ở worktree chung — labs-thread.js lỗi cú pháp (agent khác đang sửa dở) và index-light.js đã cũ. Integrator cần chạy lại node scripts/build-light-index.js (và các index liên quan) trước khi commit.

