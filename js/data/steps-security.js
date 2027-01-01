(window.LESSON_STEPS = window.LESSON_STEPS || []).push(
{
  id: 'step-security-001',
  lesson: 'lesson-security-001',
  heading: 'Vì sao lưu SHA-256 của mật khẩu vẫn là sai',
  type: 'predict',
  prompt: 'Hệ thống lưu SHA-256(mật khẩu). Attacker có rainbow table cho SHA-256. Điều gì xảy ra?',
  options: ['Không crack được vì hash một chiều', 'Crack offline nhanh vì SHA-256 rất nhanh', 'Crack được nhưng chỉ với GPU', 'An toàn nếu thêm salt'],
  answer: 1,
  explain: 'SHA-256 được thiết kế nhanh, attacker thử hàng tỷ mật khẩu/giây. Không salt thì rainbow table tra trực tiếp. Thêm salt chỉ chặn rainbow table, không làm SHA-256 chậm hơn. Cần KDF như PBKDF2/bcrypt/Argon2.'
},
{
  id: 'step-security-002',
  lesson: 'lesson-security-001',
  heading: 'So sánh không rò rỉ thời gian',
  type: 'tapline',
  prompt: 'Hàm so sánh hash rò rỉ thời gian. Chạm vào dòng sai.',
  code: 'boolean eq(byte[] a, byte[] b) {\n  if (a.length != b.length) return false;\n  for (int i = 0; i < a.length; i++) {\n    if (a[i] != b[i]) return false;\n  }\n  return true;\n}',
  bad: [4],
  explain: 'Dòng 4 trả về ngay khi gặp byte khác, thời gian phụ thuộc vào vị trí byte đầu tiên khác, attacker đo được. Phải dùng MessageDigest.isEqual để so sánh constant-time.'
},
{
  id: 'step-security-003',
  lesson: 'lesson-security-002',
  heading: 'Bẫy production với JWT',
  type: 'blank',
  prompt: 'Điền thuật toán bắt buộc khi verify JWT để tránh alg none.',
  code: 'Jws<Claims> jws = Jwts.parser()\n  .verifyWith(key)\n  .requireAlgorithm("___")\n  .build()\n  .parseSignedClaims(token);',
  blanks: [['HS256']],
  explain: 'Phải pin thuật toán HS256, nếu không attacker có thể gửi alg none hoặc đổi sang RS256 với public key làm secret.'
},
{
  id: 'step-security-004',
  lesson: 'lesson-security-002',
  heading: 'HS256 hay RS256?',
  type: 'predict',
  prompt: 'SPA gọi API của bên thứ ba, không thể giữ secret. Chọn thuật toán phù hợp.',
  options: ['HS256 với secret hardcode trong frontend', 'RS256 với private key ở auth server', 'HS256 với secret trong env browser', 'Không ký, chỉ base64'],
  answer: 1,
  explain: 'SPA không giữ được secret. RS256: auth server giữ private key ký, resource server dùng public key verify. HS256 cần shared secret ở cả hai bên, không phù hợp client công khai.'
},
{
  id: 'step-security-005',
  lesson: 'lesson-security-003',
  heading: 'Token bucket: hai tham số thay cho một con số',
  type: 'order',
  prompt: 'Sắp xếp luồng xử lý một request qua token bucket.',
  lines: ['Nhận request và lấy thời gian hiện tại (clock truyền vào)', 'Tính token được refill kể từ lần trước', 'Cộng vào bucket nhưng không vượt capacity', 'Nếu còn >= 1 token thì trừ 1 và cho phép', 'Nếu không đủ thì từ chối (429) và trả retry-after'],
  explain: 'Clock phải truyền vào để test được. Refill theo thời gian trôi, cap ở capacity, rồi mới quyết định allow/deny.'
},
{
  id: 'step-security-006',
  lesson: 'lesson-security-003',
  heading: 'Bẫy thường gặp',
  type: 'tapline',
  prompt: 'Rate limiter đọc System.currentTimeMillis() bên trong. Chạm vào dòng gây khó test và race.',
  code: 'class Limiter {\n  long lastRefill = System.currentTimeMillis();\n  boolean allow() {\n    long now = System.currentTimeMillis();\n    refill(now);\n    ...\n  }\n}',
  bad: [2, 4],
  explain: 'Dòng 2 và 4 đọc đồng hồ trực tiếp, không test được và khó kiểm soát. Truyền Clock/now vào method để deterministic và dễ test.'
},
{
  id: 'step-security-007',
  lesson: 'lesson-security-004',
  heading: 'Session fixation: đổi sid sau đăng nhập',
  type: 'predict',
  prompt: 'User đăng nhập thành công nhưng server giữ nguyên sid cũ. Rủi ro?',
  options: ['Không rủi ro vì đã xác thực', 'Attacker biết sid trước có thể dùng session của user', 'Cookie tự hết hạn ngay', 'CSRF token đổi nên an toàn'],
  answer: 1,
  explain: 'Session fixation: attacker đặt sid trước, user đăng nhập vào cùng session, attacker dùng sid đó. Phải regenerate sid sau login.'
},
{
  id: 'step-security-008',
  lesson: 'lesson-security-004',
  heading: 'CSRF token: vì sao cookie thôi là chưa đủ',
  type: 'blank',
  prompt: 'Điền attribute cookie để giảm CSRF cross-site.',
  code: 'Set-Cookie: sid=abc; HttpOnly; Secure; SameSite=___',
  blanks: [['Strict', 'Lax']],
  explain: 'SameSite=Strict/Lax ngăn browser gửi cookie trong request cross-site. HttpOnly chống XSS đọc cookie, Secure chỉ HTTPS.'
},
{
  id: 'step-security-009',
  lesson: 'lesson-security-005',
  heading: 'Deny-by-default',
  type: 'predict',
  prompt: 'RBAC check trả true nếu role có permission, false nếu không có rule. Nếu quên thêm rule mới, kết quả?',
  options: ['Cho phép vì default allow', 'Từ chối vì default deny', 'NPE', '404'],
  answer: 1,
  explain: 'Deny-by-default: không có rule matching => deny. Quên rule mới thì feature bị chặn, an toàn hơn là lộ quyền.'
},
{
  id: 'step-security-010',
  lesson: 'lesson-security-005',
  heading: 'Kiểm tra theo đối tượng: tenant và chủ sở hữu (IDOR)',
  type: 'tapline',
  prompt: 'Endpoint lấy document theo id không kiểm tra owner. Chạm vào dòng thiếu kiểm tra.',
  code: 'Document getDoc(long id, User u) {\n  Document d = repo.findById(id);\n  return d;\n}',
  bad: [3],
  explain: 'Dòng 3 trả document mà không kiểm tra tenant/owner, IDOR. Phải kiểm tra d.ownerId == u.id hoặc tenant.'
},
{
  id: 'step-security-011',
  lesson: 'lesson-security-006',
  heading: 'state: một lớp chống CSRF riêng, đừng nhầm với PKCE',
  type: 'predict',
  prompt: 'OAuth callback không verify state. Rủi ro?',
  options: ['Không vì code đã bind PKCE', 'CSRF: attacker ép user login vào account attacker', 'Token bị lộ', 'Không có rủi ro'],
  answer: 1,
  explain: 'state chống CSRF trong OAuth. Không verify state, attacker có thể ép victim hoàn tất flow login vào account attacker. PKCE không thay thế state.'
},
{
  id: 'step-security-012',
  lesson: 'lesson-security-006',
  heading: 'PKCE: một mật khẩu chỉ người tạo ra nó biết, và không đi qua kênh rò rỉ',
  type: 'order',
  prompt: 'Sắp xếp PKCE flow.',
  lines: ['Client tạo code_verifier ngẫu nhiên', 'Client gửi code_challenge = hash(verifier) trong authorize request', 'Auth server lưu challenge', 'Client gửi code + code_verifier trong token request', 'Auth server verify hash(verifier) == challenge'],
  explain: 'Verifier không đi qua redirect (kênh rò rỉ), chỉ challenge đi. Token request gửi verifier để server verify.'
},
{
  id: 'step-security-013',
  lesson: 'lesson-security-007',
  heading: 'IV 12 byte: vì sao lặp là chết',
  type: 'predict',
  prompt: 'AES-GCM dùng cùng key và IV cho hai message. Hậu quả?',
  options: ['Chỉ chậm hơn', 'Lộ keystream và có thể forge', 'Không ảnh hưởng', 'Tự đổi IV'],
  answer: 1,
  explain: 'GCM với IV lặp làm lộ keystream XOR và cho phép forgery. IV phải unique per key (counter/random 12 bytes).'
},
{
  id: 'step-security-014',
  lesson: 'lesson-security-007',
  heading: 'Blind index: tìm kiếm trên cột đã mã hoá',
  type: 'blank',
  prompt: 'Điền HMAC để tạo blind index deterministic.',
  code: 'byte[] idx = Mac.getInstance("___")\n  .doFinal(value.getBytes(StandardCharsets.UTF_8));',
  blanks: [['HmacSHA256']],
  explain: 'Blind index = HMAC(value) với secret key, deterministic để query WHERE idx = ?, nhưng không lộ plaintext.'
},
{
  id: 'step-security-015',
  lesson: 'lesson-security-008',
  heading: 'PreparedStatement làm gì mà chặn được',
  type: 'predict',
  prompt: 'SQL: SELECT * FROM users WHERE name = ? với input "a\' OR 1=1". Kết quả?',
  options: ['Trả tất cả user', 'Chỉ tìm name đúng chuỗi, không injection', 'Lỗi syntax', 'Trả user a'],
  answer: 1,
  explain: 'PreparedStatement gửi SQL và params riêng, input được treat as data, không parse thành SQL.'
},
{
  id: 'step-security-016',
  lesson: 'lesson-security-008',
  heading: 'PreparedStatement không cứu được mọi chỗ — vì placeholder chỉ thay được GIÁ TRỊ',
  type: 'tapline',
  prompt: 'ORDER BY dùng string concatenation. Chạm vào dòng không an toàn.',
  code: 'String sql = "SELECT * FROM t ORDER BY " + column + " " + dir;',
  bad: [1],
  explain: 'Placeholder không dùng được cho identifier (column/table). Phải whitelist column/dir, không concatenate input trực tiếp.'
}
);
