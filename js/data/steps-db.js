(window.LESSON_STEPS = window.LESSON_STEPS || []).push(
{
  id: 'step-db-001',
  lesson: 'lesson-db-001',
  heading: 'Cơ chế từng bước',
  type: 'predict',
  prompt: 'Đoán kết quả isolation READ COMMITTED.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    int x = 0;\n    // Tx1 reads then Tx2 commits update\n    x = 10;\n    System.out.println(x);\n  }\n}',
  options: ['0', '10', 'null', 'Exception'],
  answer: 1,
  explain: 'Sau commit Tx2, READ COMMITTED thấy giá trị mới 10.'
},
{
  id: 'step-db-002',
  lesson: 'lesson-db-001',
  heading: '',
  type: 'order',
  prompt: 'Sắp xếp các bước xảy ra trong dirty read.',
  lines: ['Tx1 UPDATE row', 'Tx2 SELECT row (chưa commit)', 'Tx1 ROLLBACK', 'Tx2 dùng dữ liệu bẩn'],
  answer: [0,1,2,3],
  explain: 'Dirty read xảy ra khi Tx2 đọc dữ liệu Tx1 chưa commit.'
},
{
  id: 'step-db-003',
  lesson: 'lesson-db-002',
  heading: 'Version là điều kiện của UPDATE',
  type: 'predict',
  prompt: 'UPDATE với version sai trả về bao nhiêu row?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    int affected = 0; // UPDATE ... WHERE version=5 but current=6\n    System.out.println(affected);\n  }\n}',
  options: ['0', '1', '-1', 'Exception'],
  answer: 0,
  explain: 'Version không khớp nên 0 row affected -> conflict.'
},
{
  id: 'step-db-004',
  lesson: 'lesson-db-002',
  heading: '',
  type: 'blank',
  prompt: 'Điền từ khóa optimistic.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    int version = 1;\n    if (version == 1) {\n      System.out.println("___");\n    }\n  }\n}',
  blanks: [['OK', 'ok']],
  explain: 'Update thành công khi version khớp.'
},
{
  id: 'step-db-005',
  lesson: 'lesson-db-003',
  heading: 'B-tree trong PostgreSQL',
  type: 'predict',
  prompt: 'Index B-tree giúp gì?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("O(log n)");\n  }\n}',
  options: ['O(n)', 'O(log n)', 'O(1)', 'O(n log n)'],
  answer: 1,
  explain: 'B-tree lookup O(log n).'
},
{
  id: 'step-db-006',
  lesson: 'lesson-db-003',
  heading: '',
  type: 'tapline',
  prompt: 'Tìm dòng sai trong config index.',
  code: 'CREATE INDEX idx ON t(col);\nSELECT * FROM t WHERE col2 = 1;\nANALYZE t;',
  bad: [1],
  explain: 'Query dùng col2 không có index.'
},
{
  id: 'step-db-007',
  lesson: 'lesson-db-004',
  heading: 'Pool như semaphore',
  type: 'predict',
  prompt: 'Pool size 10, 10 đang dùng, request thứ 11?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("wait timeout");\n  }\n}',
  options: ['tạo connection mới', 'chờ rồi timeout', 'lỗi compile', 'trả null'],
  answer: 1,
  explain: 'Pool cạn -> chờ acquisition timeout.'
},
{
  id: 'step-db-008',
  lesson: 'lesson-db-004',
  heading: '',
  type: 'order',
  prompt: 'Sắp xếp vòng đời connection.',
  lines: ['borrow', 'execute', 'commit', 'return'],
  answer: [0,1,2,3],
  explain: 'Borrow -> execute -> commit -> return.'
},
{
  id: 'step-db-009',
  lesson: 'lesson-db-005',
  heading: 'Offset bỏ qua từ đầu',
  type: 'predict',
  prompt: 'OFFSET 1000000 chi phí?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("O(offset)");\n  }\n}',
  options: ['O(1)', 'O(log n)', 'O(offset)', 'O(n^2)'],
  answer: 2,
  explain: 'DB phải scan và bỏ qua offset rows.'
},
{
  id: 'step-db-010',
  lesson: 'lesson-db-005',
  heading: '',
  type: 'tapline',
  prompt: 'Tìm dòng sai pagination.',
  code: 'SELECT * FROM t ORDER BY id LIMIT 10 OFFSET 1000;\nSELECT * FROM t WHERE id > 1000 ORDER BY id LIMIT 10;',
  bad: [1],
  explain: 'Offset lớn không hiệu quả; keyset tốt hơn.'
},
{
  id: 'step-db-011',
  lesson: 'lesson-db-006',
  heading: 'Bên trong pool: slot, permit và hàng đợi FIFO',
  type: 'predict',
  prompt: 'Leak connection gây gì?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("pool exhausted");\n  }\n}',
  options: ['nhanh hơn', 'pool exhausted', 'rollback tự động', 'không ảnh hưởng'],
  answer: 1,
  explain: 'Connection leak làm cạn pool.'
},
{
  id: 'step-db-012',
  lesson: 'lesson-db-006',
  heading: '',
  type: 'order',
  prompt: 'Sắp xếp xử lý leak.',
  lines: ['borrow', 'forget close', 'timeout', 'pool exhausted'],
  answer: [0,1,2,3],
  explain: 'Quên close -> timeout -> cạn pool.'
},
{
  id: 'step-db-013',
  lesson: 'lesson-db-007',
  heading: 'Kịch bản kinh điển: chuyển tiền ngược chiều',
  type: 'predict',
  prompt: 'Deadlock xảy ra khi?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("lock cycle");\n  }\n}',
  options: ['single tx', 'lock cycle', 'no index', 'timeout'],
  answer: 1,
  explain: 'Hai tx khoá ngược chiều tạo cycle.'
},
{
  id: 'step-db-014',
  lesson: 'lesson-db-007',
  heading: '',
  type: 'tapline',
  prompt: 'Tìm dòng gây deadlock.',
  code: 'BEGIN; UPDATE a SET x=1 WHERE id=1; -- tx1\nBEGIN; UPDATE a SET x=2 WHERE id=2; -- tx2\n-- tx1 UPDATE id=2; tx2 UPDATE id=1;',
  bad: [2],
  explain: 'Update chéo gây deadlock.'
},
{
  id: 'step-db-015',
  lesson: 'lesson-db-008',
  heading: 'Một "hàng" thật ra là một chuỗi phiên bản',
  type: 'predict',
  prompt: 'MVCC UPDATE làm gì?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("new tuple");\n  }\n}',
  options: ['ghi đè', 'new tuple', 'delete', 'lock only'],
  answer: 1,
  explain: 'UPDATE tạo tuple mới, tuple cũ đánh dấu dead.'
},
{
  id: 'step-db-016',
  lesson: 'lesson-db-008',
  heading: '',
  type: 'blank',
  prompt: 'Điền từ khóa visibility.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    boolean visible = true;\n    System.out.println(visible ? "___" : "hidden");\n  }\n}',
  blanks: [['visible', 'VISIBLE']],
  explain: 'Tuple visible nếu snapshot chứa nó.'
}
,
{
  id: 'step-db-017',
  lesson: 'lesson-db-009',
  heading: 'Hai quy tắc của write-ahead log',
  type: 'predict',
  prompt: 'Theo WAL, cái gì phải bền trước khi báo commit?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    boolean logDurable = true;\n    boolean dataFlushed = false;\n    System.out.println(logDurable && !dataFlushed);\n  }\n}',
  options: ['true', 'false', 'Exception', 'null'],
  answer: 0,
  explain: 'Chỉ cần log durable; data có thể flush sau.'
},
{
  id: 'step-db-018',
  lesson: 'lesson-db-009',
  heading: '',
  type: 'blank',
  prompt: 'Điền từ khóa durability.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("___");\n  }\n}',
  blanks: [['WAL', 'wal']],
  explain: 'WAL đảm bảo durability trước commit.'
},
{
  id: 'step-db-019',
  lesson: 'lesson-db-010',
  heading: 'Insert và tách node (split)',
  type: 'order',
  prompt: 'Sắp xếp bước split lá trong B+ tree.',
  lines: ['Node đầy', 'Tạo node mới', 'Chia khóa', 'Cập nhật sibling pointer'],
  answer: [0,1,2,3],
  explain: 'Khi node đầy thì split: tạo node mới, chia khóa, nối sibling.'
},
{
  id: 'step-db-020',
  lesson: 'lesson-db-010',
  heading: '',
  type: 'tapline',
  prompt: 'Tìm dòng sai trong mô tả index.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("B+ tree lưu dữ liệu ở lá");\n    System.out.println("Lá không nối chuỗi");\n  }\n}',
  bad: [2],
  explain: 'Lá phải nối chuỗi để range scan.'
},
{
  id: 'step-db-021',
  lesson: 'lesson-db-011',
  heading: 'Crash xảy ra ở đâu?',
  type: 'predict',
  prompt: 'Crash sau COMMIT đã fsync thì recovery làm gì?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    boolean committed = true;\n    System.out.println(committed ? "redo" : "skip");\n  }\n}',
  options: ['skip', 'redo', 'abort', 'nothing'],
  answer: 1,
  explain: 'Đã commit durable thì phải redo.'
},
{
  id: 'step-db-022',
  lesson: 'lesson-db-011',
  heading: '',
  type: 'blank',
  prompt: 'Điền từ khóa checkpoint.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("___");\n  }\n}',
  blanks: [['checkpoint', 'CHECKPOINT']],
  explain: 'Recovery bắt đầu từ checkpoint.'
},
{
  id: 'step-db-023',
  lesson: 'lesson-db-012',
  heading: 'Leftmost prefix: quy tắc vàng',
  type: 'predict',
  prompt: 'Index (a,b,c) có hỗ trợ WHERE b = ? không?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("full scan");\n  }\n}',
  options: ['seek', 'exact', 'full scan', 'error'],
  answer: 2,
  explain: 'b không phải tiền tố bên trái.'
},
{
  id: 'step-db-024',
  lesson: 'lesson-db-012',
  heading: '',
  type: 'order',
  prompt: 'Sắp xếp thứ tự cột hợp lý.',
  lines: ['Equality cột', 'Range cột', 'ORDER BY cột'],
  answer: [0,1,2],
  explain: 'Equality trước, range sau, ORDER BY cùng nhóm.'
},
{
  id: 'step-db-025',
  lesson: 'lesson-db-013',
  heading: 'Lịch giao dịch (schedule) là gì',
  type: 'predict',
  prompt: 'Non-repeatable read là gì?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    int first = 100;\n    int second = 80;\n    System.out.println(first != second);\n  }\n}',
  options: ['false', 'null', 'Exception', 'true'],
  answer: 3,
  explain: 'Cùng hàng hai lần đọc ra giá trị khác nhau.'
},
{
  id: 'step-db-026',
  lesson: 'lesson-db-013',
  heading: '',
  type: 'blank',
  prompt: 'Điền mức isolation chặn phantom bằng snapshot.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("___");\n  }\n}',
  blanks: [['REPEATABLE READ', 'repeatable read']],
  explain: 'REPEATABLE READ giữ snapshot.'
},
{
  id: 'step-db-027',
  lesson: 'lesson-db-014',
  heading: 'B-tree hoạt động thế nào từ gốc',
  type: 'predict',
  prompt: 'Vì sao fanout lớn làm cây thấp?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("many keys per page");\n  }\n}',
  options: ['few keys', 'many keys per page', 'no heap', 'random access'],
  answer: 1,
  explain: 'Mỗi page chứa nhiều khóa nên chiều cao thấp.'
},
{
  id: 'step-db-028',
  lesson: 'lesson-db-014',
  heading: '',
  type: 'tapline',
  prompt: 'Tìm dòng sai trong mô tả index-only scan.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("Index-only scan không cần visibility map");\n    System.out.println("Cần đủ cột trong index");\n  }\n}',
  bad: [1],
  explain: 'Cần visibility map all-visible.'
}
);
