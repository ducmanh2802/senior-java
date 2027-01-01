(window.LESSON_STEPS = window.LESSON_STEPS || []).push(
{
  id: 'step-jpa-001',
  lesson: 'lesson-jpa-001',
  heading: 'Identity map (first-level cache)',
  type: 'predict',
  prompt: 'Đoán kết quả in ra.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    String a = "x"; String b = "x";\n    System.out.println(a == b);\n  }\n}',
  options: ['true', 'false', 'lỗi compile', 'null'],
  answer: 0,
  explain: 'Hai literal cùng giá trị nên cùng tham chiếu; in true.'
},
{
  id: 'step-jpa-002',
  lesson: 'lesson-jpa-001',
  heading: 'Snapshot và dirty checking',
  type: 'blank',
  prompt: 'Điền từ khóa.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    ___ (var r = new java.io.ByteArrayInputStream(new byte[0])) {\n      System.out.println("ok");\n    } catch (Exception e) {\n      System.out.println("err");\n    }\n  }\n}',
  blanks: [['try', 'Try']],
  explain: 'try-with-resources tự đóng resource.'
},
{
  id: 'step-jpa-003',
  lesson: 'lesson-jpa-002',
  heading: 'Hiểu nhanh',
  type: 'order',
  prompt: 'Sắp xếp các bước xử lý N+1.',
  lines: ['Tải danh sách Order', 'Duyệt từng Order', 'Truy vấn lines cho từng Order', 'Trả về kết quả'],
  explain: 'N+1 xảy ra vì mỗi Order lại kích hoạt query riêng cho lines.'
},
{
  id: 'step-jpa-004',
  lesson: 'lesson-jpa-003',
  heading: 'Lost update: vì sao cần khoá',
  type: 'tapline',
  prompt: 'Chọn dòng chứa lỗi lost update.',
  code: 'int v1 = read();\nint v2 = read();\nv1 = v1 + 1;\nv2 = v2 + 1;\nwrite(v1);\nwrite(v2);',
  bad: [5],
  explain: 'Hai write ghi đè nhau, mất update của transaction đầu.'
},
{
  id: 'step-jpa-005',
  lesson: 'lesson-jpa-004',
  heading: 'Lazy loading hoạt động thế nào',
  type: 'predict',
  prompt: 'Đoán kết quả in ra.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("Lazy".toLowerCase());\n  }\n}',
  options: ['lazy', 'LAZY', 'Lazy', 'lỗi'],
  answer: 0,
  explain: 'toLowerCase chuyển thành chữ thường.'
},
{
  id: 'step-jpa-006',
  lesson: 'lesson-jpa-005',
  heading: 'JDBC batch là gì',
  type: 'blank',
  prompt: 'Điền tên annotation.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("___");\n  }\n}',
  blanks: [['BatchSize']],
  explain: 'Dùng BatchSize để gom nhiều insert/update.'
},
{
  id: 'step-jpa-007',
  lesson: 'lesson-jpa-006',
  heading: 'Hiểu nhanh: quan hệ hai chiều cần một phía làm chủ',
  type: 'order',
  prompt: 'Sắp xếp các bước cascade.',
  lines: ['Persist parent', 'Cascade xuống child', 'Flush INSERT child', 'Commit transaction'],
  explain: 'Cascade nhân bản thao tác xuống entity con.'
},
{
  id: 'step-jpa-008',
  lesson: 'lesson-jpa-007',
  heading: 'Hiểu nhanh: ba tầng nhớ của Hibernate',
  type: 'tapline',
  prompt: 'Chọn dòng không thuộc L1 cache.',
  code: 'Session s1 = sf.openSession();\nSession s2 = sf.openSession();\ns1.get(Order.class, 1L);\ns2.get(Order.class, 1L);',
  bad: [3],
  explain: 'Session khác nhau nên L1 cache khác nhau.'
},
{
  id: 'step-jpa-009',
  lesson: 'lesson-jpa-008',
  heading: 'Hiểu nhanh',
  type: 'predict',
  prompt: 'Đoán kết quả in ra.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    int x = 5;\n    System.out.println(x == 5 ? "yes" : "no");\n  }\n}',
  options: ['yes', 'no', '5', 'lỗi'],
  answer: 0,
  explain: 'Biểu thức điều kiện trả về yes.'
}
);
