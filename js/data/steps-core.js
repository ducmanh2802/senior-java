(window.LESSON_STEPS = window.LESSON_STEPS || []).push(
{
  id: 'step-core-001',
  lesson: 'lesson-core-001',
  heading: 'Exception đi qua các tầng như thế nào',
  type: 'predict',
  prompt: 'Đoán kết quả in ra.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    try { throw new IllegalArgumentException("bad"); }\n    catch (RuntimeException e) { System.out.println("caught: " + e.getMessage()); }\n  }\n}',
  options: ['caught: bad', 'bad', 'Exception', 'không in gì'],
  answer: 0,
  explain: 'RuntimeException là cha của IllegalArgumentException, nên catch bắt được.'
},
{
  id: 'step-core-002',
  lesson: 'lesson-core-001',
  heading: '',
  type: 'blank',
  prompt: 'Điền từ khóa.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    ___ (var r = new java.io.ByteArrayInputStream(new byte[0])) {\n      System.out.println("ok");\n    } catch (Exception e) {\n      System.out.println("err");\n    }\n  }\n}',
  blanks: [['try', 'Try']],
  explain: 'try-with-resources tự đóng resource.'
}
);
