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
},
{
  id: 'step-security-017',
  lesson: 'lesson-security-009',
  heading: 'Quy trình kiểm tra một URL, theo thứ tự',
  type: 'order',
  prompt: 'Thứ tự kiểm tra URL trong bài SSRF. Chọn đúng thứ tự.',
  lines: [
    'Parse bằng java.net.URI và từ chối nếu không absolute hoặc thiếu host',
    'Cho chỉ http và https, từ chối file, gopher, jar',
    'Kiểm định host: label hợp lệ, không label toàn chữ số, không IPv6 literal',
    'Nếu có domain allowlist, so host đã chuẩn hoá trước khi resolve',
    'Resolve và kiểm từng địa chỉ, từ chối nếu có IP nội bộ',
    'Khi gọi: đặt timeout, giới hạn redirect và kiểm lại mỗi Location'
  ],
  explain: 'Đúng thứ tự: parse sớm loại URL không hợp lệ và userinfo giả (http://safe.com@evil.com) trước; allowlist scheme trước host; định dạng host là bước rẻ nhất để loại IP literal và IPv6; domain allowlist nên kiểm trước resolve vì rẻ; resolve và kiểm MỌI địa chỉ cuối vì DNS có thể trả nhiều IP và rebinding; timeout/redirect/giới hạn response ở cuối vì chỉ chạy khi sẵn sàng gọi. Các thứ tự khác sai vì chúng để redirect hay resolve đi qua lớp kiểm trước.'
},
{
  id: 'step-security-018',
  lesson: 'lesson-security-009',
  heading: 'Redirect và DNS rebinding: hai lần kiểm tra có thể cho hai kết quả khác nhau',
  type: 'predict',
  prompt: 'App kiểm URL gốc không phải IP nội bộ rồi để HTTP client tự follow redirect. Dịch vụ trả 302 Location: http://169.254.169.254/latest/meta-data/iam/security-credentials/x. Điều gì xảy ra?',
  options: ['Server follow redirect và lấy credential metadata của instance', 'Server không gọi vì URL gốc đã được kiểm', 'Redirect chỉ làm chậm request', 'Lỗi 302 khiến request tự dừng'],
  answer: 0,
  explain: 'Đúng vì lần kiểm áp cho URL gốc, còn redirect là lần request thứ hai không đi qua kiểm. Khi client tự follow, nó gọi metadata link-local và trả credential về cho attacker. Phương án sai: URL gốc được kiểm không bảo vệ bước redirect; redirect không chỉ chậm; 302 không tự dừng. Cách sửa: Redirect.NEVER, tự đọc Location và chạy lại toàn bộ kiểm cho mỗi bước, giới hạn số lần nhảy.'
},
{
  id: 'step-security-019',
  lesson: 'lesson-security-009',
  heading: 'Những kiểu qua mặt mà bộ lọc naive bỏ sót',
  type: 'tapline',
  prompt: 'Bộ lọc blacklist chuỗi để chặn SSRF. Dòng nào là lỗi?',
  code: 'String u = url.toLowerCase();\nif (u.contains("localhost")) return reject();\nif (u.contains("127.0.0.1")) return reject();\nreturn fetch(u);',
  bad: [3],
  explain: 'Dòng 3 chỉ chặn chuỗi đúng 127.0.0.1 nên 2130706433, 017700000001, 127.1 và [::1] đều trượt vì là cùng một loopback viết khác. Dòng 2 cũng naïve với localhost. Sửa: parse URI, từ chối host dạng số/IP literal, resolve rồi kiểm từng IP không thuộc dải nội bộ, không blacklist chuỗi.'
},
{
  id: 'step-security-020',
  lesson: 'lesson-security-010',
  heading: 'Verify: thứ tự kiểm tra quyết định an toàn',
  type: 'order',
  prompt: 'Thứ tự verify JWT. Chọn đúng thứ tự.',
  lines: [
    'Tách token thành 3 phần bằng dấu chấm và từ chối nếu khác 3',
    'Decode header và kiểm alg trước, chỉ chấp nhận HS256',
    'Tính lại HMAC trên header.payload bằng khoá đúng loại',
    'So sánh chữ ký bằng MessageDigest.isEqual constant-time',
    'Chỉ sau khi chữ ký hợp lệ mới đọc exp, nbf, iss, aud',
    'Từ chối nếu now >= exp hoặc now < nbf, có xử lý clock skew'
  ],
  explain: 'Đúng thứ tự: tách phần trước để có dữ liệu; kiểm alg trước HMAC để chống alg confusion; tính lại HMAC trên chính header.payload đã nhận; so constant-time để không rò rỉ thời gian; chỉ tin claim sau khi chữ ký hợp lệ; rồi kiểm thời gian theo quy tắc now >= exp là hết hạn và now < nbf là chưa có hiệu lực. Đảo bước 2 với 3 sẽ cho attacker cơ hội đổi alg; tin claim trước verify là ra quyết định trên dữ liệu chưa chứng thực.'
},
{
  id: 'step-security-021',
  lesson: 'lesson-security-010',
  heading: 'Tại sao alg phải kiểm trước HMAC (chống alg confusion)',
  type: 'predict',
  prompt: 'Server verify RS256 bằng public key nhưng đọc alg từ token. Attacker đổi alg thành HS256 và ký bằng public key như secret. Kết quả?',
  options: ['Chữ ký sai nên bị từ chối', 'Chỉ bị log, không thoát', 'Token giả được chấp nhận vì HMAC với public key khớp', 'Server tự đổi sang RS256'],
  answer: 2,
  explain: 'Đúng vì server tin alg và dùng public key làm khoá HMAC; attacker có public key nên ký được HMAC hợp lệ, token giả lọt. Phương án sai: nếu whitelist HS256 và RS256 thì server phải chọn khoá theo thuật toán mong đợi, không theo token; public key không phải secret HMAC. Cách chặn: danh sách trắng thuật toán, kiểm alg trước khi chọn khoá, không tin alg từ client.'
},
{
  id: 'step-security-022',
  lesson: 'lesson-security-010',
  heading: 'Lỗi hay gặp trên production',
  type: 'tapline',
  prompt: 'Code kiểm tra hạn token. Dòng nào sai?',
  code: 'if (now > exp) {\n    return userFrom(payload.get("sub"));\n}\nreturn null;',
  bad: [1],
  explain: 'Dòng 1 đảo logic: now > exp là token đã hết hạn nhưng lại trả user, còn hết hạn thì nên từ chối. RFC 7519 nói đúng thời điểm exp là hết hạn nên dùng now >= exp. Dòng 2 mới là chỗ từ chối. Sửa: if (now >= exp) return null; và kiểm nbf, iss, aud sau khi chữ ký hợp lệ.'
},
{
  id: 'step-security-023',
  lesson: 'lesson-security-011',
  heading: 'Cơ chế từng bước (S256)',
  type: 'order',
  prompt: 'Thứ tự luồng PKCE S256. Chọn đúng thứ tự.',
  lines: [
    'Client sinh code_verifier ngẫu nhiên bằng SecureRandom',
    'Client tính code_challenge = BASE64URL(SHA-256(verifier))',
    'Client gửi authorize kèm challenge, method S256 và state',
    'Server xác thực người dùng và phát code, lưu challenge theo code',
    'Client gửi token request kèm code và code_verifier',
    'Server băm verifier, so constant-time với challenge, cấp token và xoá code'
  ],
  explain: 'Đúng thứ tự: verifier trước để có đầu vào băm; challenge gửi đi trong authorize; server phát code và lưu challenge theo code; verifier chỉ đi kèm khi đổi token, không qua URL; server băm lại verifier và so constant-time, rồi xoá code để chống replay. Đảo bước 5 và 6 làm verifier có thể đi qua redirect; bỏ lưu challenge là không kiểm được verifier.'
},
{
  id: 'step-security-024',
  lesson: 'lesson-security-011',
  heading: 'Ví dụ Java: sinh challenge và kiểm tra',
  type: 'blank',
  prompt: 'Điền tên hàm băm dùng cho S256.',
  code: 'byte[] buf = new byte[32];\nnew SecureRandom().nextBytes(buf);\nString verifier = Base64.getUrlEncoder().withoutPadding().encodeToString(buf);\nString challenge = Base64.getUrlEncoder().withoutPadding()\n    .encodeToString(MessageDigest.getInstance("___").digest(buf));',
  blanks: [['SHA-256', 'SHA256', 'sha256']],
  explain: 'Đáp án chấp nhận là SHA-256 (cùng dạng SHA256, không phân biệt hoa thường). S256 nghĩa là SHA-256 rồi base64url bỏ padding, nên challenge không phải verifier. Sai: MD5 hoặc SHA-1 yếu hơn và không phải S256; dùng HMAC thì sai vì đây là hash một chiều của verifier.'
},
{
  id: 'step-security-025',
  lesson: 'lesson-security-012',
  heading: 'Vì sao không dùng SHA-256 trần?',
  type: 'predict',
  prompt: 'DB lộ bảng users, mỗi mật khẩu lưu SHA-256 trần, không salt. GPU tính hàng tỷ SHA-256 mỗi giây. Điều gì xảy ra với mật khẩu yếu?',
  options: ['Không thể crack vì hash một chiều', 'Chỉ crack được mật khẩu dài hơn 72 byte', 'An toàn vì SHA-256 không thể đảo', 'Crack nhanh với dictionary hoặc rainbow table, nhiều mật khẩu bị lộ'],
  answer: 3,
  explain: 'Đúng vì SHA-256 rất nhanh và không salt nên cùng mật khẩu cho cùng hash; attacker dựng rainbow table hoặc dò dictionary với tốc độ GPU rất cao. Phương án sai: hash một chiều không nghĩa là không crack được, chỉ không đảo ngược; giới hạn 72 byte là của BCrypt không phải SHA-256. Cách chặn: bcrypt/argon2id có salt riêng và cost làm chậm.'
},
{
  id: 'step-security-026',
  lesson: 'lesson-security-012',
  heading: 'Bẫy production hay gặp',
  type: 'tapline',
  prompt: 'Code lưu và kiểm tra hash mật khẩu. Dòng nào sai?',
  code: 'String hash = sha256Hex(password);\nif (Arrays.equals(storedHash, hash)) {\n    login(user);\n}',
  bad: [1],
  explain: 'Dòng 1 dùng SHA-256 trần: không salt nên cùng mật khẩu cho cùng hash và quá nhanh để chống brute-force. Dòng 3 dùng Arrays.equals nên có thể rò rỉ thời gian; nên dùng MessageDigest.isEqual. Sửa: băm bằng bcrypt/argon2id với salt ngẫu nhiên và cost phù hợp, rồi verify bằng API của encoder hoặc constant-time.'
},
{
  id: 'step-security-027',
  lesson: 'lesson-security-012',
  heading: 'BCrypt: salt + cost factor',
  type: 'blank',
  prompt: 'Điền kết quả khi tăng cost 10 lên 11.',
  code: 'cost 10 -> cost 11: thời gian băm ___',
  blanks: [['gấp đôi', 'x2', 'nhân 2']],
  explain: 'Đáp án chấp nhận là gấp đôi (x2, nhân 2), vì mỗi tăng 1 là gấp đôi số vòng lặp 2^cost. Từ 10 lên 12 gấp bốn lần so với 10, nên cost 12 chậm hơn khoảng 4 lần. Sai: tăng thêm 1 lần hay tăng 10 giây không đúng công thức BCrypt.'
},
{
  id: 'step-security-028',
  lesson: 'lesson-security-013',
  heading: 'Lỗi nghiêm trọng: {{alg: none}} và tin header từ client',
  type: 'predict',
  prompt: 'Thư viện JWT cũ lấy alg từ header. Attacker gửi token alg none với sub admin, không có chữ ký. Kết quả?',
  options: ['Bị từ chối vì không có chữ ký', 'Chỉ nhận nếu secret đúng', 'Đăng nhập thành admin vì server bỏ qua verify', 'Chỉ nhận nếu có exp'],
  answer: 2,
  explain: 'Đúng vì khi alg là none thì theo hành vi lỗi của thư viện, server bỏ qua việc kiểm chữ ký và chỉ đọc payload, nên attacker tự đặt sub là admin. Phương án sai: không có chữ ký không tự nhiên bị từ chối nếu verify bị bỏ qua; exp không ngăn được payload giả; secret không áp dụng khi bỏ verify. Sửa: whitelist thuật toán, từ chối none, kiểm alg trước HMAC.'
},
{
  id: 'step-security-029',
  lesson: 'lesson-security-013',
  heading: 'Lỗi nghiêm trọng: {{alg: none}} và tin header từ client',
  type: 'tapline',
  prompt: 'Cấu hình verify JWT. Dòng nào sai?',
  code: 'allowedAlgorithms: [HS256, none]\nsecret: from env\nverify(token, secret)',
  bad: [1],
  explain: 'Dòng 1 cho phép none nên server có thể bỏ qua chữ ký; phải loại none và chỉ chấp nhận danh sách trắng như HS256, đồng thời kiểm tra alg khớp và loại khoá phù hợp. Dòng 2 và 3 không sai, nhưng verify vẫn phải dùng khoá theo thuật toán đã chọn, không dùng alg từ token.'
},
{
  id: 'step-security-030',
  lesson: 'lesson-security-013',
  heading: 'Phải kiểm tra exp, iss, aud (không chỉ chữ ký đúng)',
  type: 'blank',
  prompt: 'Điền điều kiện token đã hết hạn theo RFC 7519.',
  code: 'Theo RFC 7519, token hết hạn when ___',
  blanks: [['now >= exp', 'now >= exp (epoch seconds)', 't >= exp']],
  explain: 'Đáp án chấp nhận là now >= exp, vì đúng thời điểm exp là đã hết hạn. Iss và aud phải khớp kỳ vọng sau khi chữ ký hợp lệ; exp chỉ giải quyết thời hạn, không thay thế issuer/audience. Sai: now > exp để lỗ hổng trong 1 giây sát hạn, hoặc chỉ kiểm sub.'
},
{
  id: 'step-security-031',
  lesson: 'lesson-security-014',
  heading: 'Làm sao để phòng chống?',
  type: 'order',
  prompt: 'Thứ tự các biện pháp chống IDOR. Chọn đúng thứ tự.',
  lines: [
    'Dùng UUID hoặc public id thay database id tăng dần',
    'Lấy user hiện tại từ context sau khi authenticate',
    'Truy đối tượng qua repository rồi kiểm owner hiện tại',
    'Tập trung quy tắc vào AccessPolicy hoặc Service Layer',
    'Đồng thời thêm điều kiện user_id vào mọi query',
    'Viết test User A cố truy cập dữ liệu User B'
  ],
  explain: 'Đúng thứ tự: đổi khóa công khai để giảm đoán; lấy danh tính từ context thay vì tin id client; kiểm owner sau khi load đối tượng; tập trung policy để không rải rác và dễ audit; thêm điều kiện owner vào query như lớp phòng thủ thứ hai; test A/B để giữ hành vi. Đảo load và kiểm là kiểm trên dữ liệu chưa lấy; bỏ test thì tái phát IDOR không được phát hiện.'
},
{
  id: 'step-security-032',
  lesson: 'lesson-security-014',
  heading: 'Authentication vs Authorization',
  type: 'predict',
  prompt: 'Alice đăng nhập thành công (AuthN). Alice gọi GET /api/accounts/1001 thuộc Bob. Server không kiểm tra owner. Đây là lỗi gì?',
  options: ['Lỗi AuthN vì Alice không đúng người', 'Lỗi SQL injection vì query', 'Lỗi CSRF vì thiếu token', 'Lỗi AuthZ/IDOR vì không kiểm quyền sở hữu tài nguyên'],
  answer: 3,
  explain: 'Đúng vì Alice đã xác thực đúng nhưng không được ủy quyền truy cập tài nguyên của Bob; IDOR là lỗi Authorization. Phương án sai: AuthN đã thành công nên không phải lỗi danh tính; đây không phải SQL injection vì query có thể đúng cú pháp; CSRF liên quan request giả từ trình duyệt, không phải truy cập trực tiếp bằng session hợp lệ.'
},
{
  id: 'step-security-033',
  lesson: 'lesson-security-014',
  heading: 'Bẫy thường gặp',
  type: 'tapline',
  prompt: 'Code tìm đơn hàng theo id từ request. Dòng nào sai?',
  code: 'String sql = "SELECT * FROM orders WHERE id = ?";\nreturn repo.query(sql, orderId);',
  bad: [1],
  explain: 'Dòng 1 chỉ lọc theo id, thiếu điều kiện user_id, nên order của người khác vẫn trả về; dòng 2 chỉ truyền orderId và không có ngữ cảnh người dùng. Sửa: WHERE id = ? AND user_id = ? với user lấy từ context đã authenticate, đồng thời tập trung policy ở Service Layer và thêm test User A truy cập đơn của User B.'
},
{
  id: 'step-security-034',
  lesson: 'lesson-security-009',
  heading: 'Vì sao nguy hiểm hơn một lỗi đọc dữ liệu thông thường',
  type: 'predict',
  prompt: 'SSRF đọc metadata cloud lấy credential tạm. Vì sao nguy hiểm hơn lỗi đọc một file cục bộ?',
  options: ['Credential có thể dùng để gọi API cloud với quyền instance', 'File cục bộ luôn chứa mật khẩu', 'SSRF chỉ ảnh hưởng giao diện', 'Credential không thể bị dùng lại'],
  answer: 0,
  explain: 'Đúng vì credential tạm gắn IAM role của instance; attacker dùng nó từ bên ngoài để gọi API cloud với quyền đó. File cục bộ thường chỉ chứa dữ liệu đã có, không mang quyền mạng cloud. Phương án sai: không phải mọi file có mật khẩu; SSRF tác động tới server và những gì server gọi được; credential tạm vẫn dùng trong thời hạn.'
},
{
  id: 'step-security-035',
  lesson: 'lesson-security-010',
  heading: 'Đồng hồ giả',
  type: 'predict',
  prompt: 'Verify nhận Clock giả có now = exp - 1. Token còn 1 giây, clock skew 60 giây. Kết quả?',
  options: ['Từ chối vì thiếu nbf', 'Từ chối vì đã hết hạn', 'Chấp nhận vì còn 1 giây', 'Chấp nhận vì skew'],
  answer: 2,
  explain: 'Đúng vì now < exp nên token chưa hết hạn; skew 60 giây chỉ cho phép lệch đồng hồ, không làm now vượt exp. Phương án sai: thiếu nbf không nhất thiết từ chối nếu nbf hợp lệ; từ chối vì hết hạn sai khi now còn nhỏ hơn exp; skew không đổi giá trị now.'
},
{
  id: 'step-security-036',
  lesson: 'lesson-security-011',
  heading: 'PKCE và state bổ sung cho nhau',
  type: 'predict',
  prompt: 'Client có PKCE nhưng không gửi state. Attacker có code và verifier của một flow riêng, rồi gắn code vào callback của victim. Điều gì xảy ra?',
  options: ['Victim đổi được code của attacker nếu verifier khớp', 'PKCE thay thế state nên vẫn an toàn', 'Không: PKCE chống đánh cắp code, state chống CSRF; thiếu state cho phép gắn code vào phiên victim', 'Chỉ cần xác thực bằng mã OTP'],
  answer: 2,
  explain: 'Đúng vì PKCE bảo vệ code không bị dùng bởi người khác khi không có verifier, nhưng không chống login CSRF gắn code vào callback của nạn nhân; state là giá trị ngẫu nhiên đối chiếu để bảo đảm callback thuộc request của victim. Phương án sai: verifier của attacker là của flow riêng, không giúp victim đổi code; state không thể thay thế bằng OTP trong luồng này.'
},
{
  id: 'step-security-037',
  lesson: 'lesson-security-012',
  heading: 'Ví dụ đời thực: DB lộ hash SHA-256 trần',
  type: 'predict',
  prompt: 'Trong ví dụ 2 triệu user, DB lộ SHA-256 trần và khoảng 90% mật khẩu dò ra trong 48 giờ. Yếu tố chính?',
  options: ['Hash nhanh, không salt, nên dò dictionary/GPU rất hiệu quả', 'Mật khẩu dài quá 72 byte', 'DB không có bảng users', 'Mật khẩu luôn rỗng'],
  answer: 0,
  explain: 'Đúng vì SHA-256 trần rất nhanh và không salt nên cùng mật khẩu cho cùng hash; GPU dò dictionary/rainbow table trong vài giờ. Phương án sai: giới hạn 72 byte là của BCrypt; ví dụ có bảng users; mật khẩu không nhất thiết rỗng.'
},
{
  id: 'step-security-038',
  lesson: 'lesson-security-013',
  heading: 'Cấu trúc JWT: header.payload.signature',
  type: 'predict',
  prompt: 'JWT có 3 phần base64url; attacker sửa payload thành sub admin nhưng giữ chữ ký cũ. Kết quả?',
  options: ['Token vẫn hợp lệ vì payload chỉ base64url', 'Server đọc sub admin và cho vào', 'Chỉ cần đổi exp', 'Chữ ký không khớp, bị từ chối'],
  answer: 3,
  explain: 'Đúng vì chữ ký tính trên header.payload; sửa payload làm HMAC không còn khớp, nên bị từ chối. Phương án sai: base64url chỉ là biểu diễn, không bảo vệ toàn vẹn; server không được tin payload trước khi verify; đổi exp cũng làm chữ ký sai.'
},
{
  id: 'step-security-039',
  lesson: 'lesson-security-014',
  heading: 'Tại sao lại xảy ra?',
  type: 'predict',
  prompt: 'Vì sao IDOR thường xảy ra khi dùng database id tăng dần?',
  options: ['Vì database không có khóa chính', 'Vì URL luôn mã hóa', 'Vì id tăng dần dễ đoán/enumerate và server không kiểm owner', 'Vì user không đăng nhập'],
  answer: 2,
  explain: 'Đúng vì id nguyên tăng dần cho attacker cách 1 để quét, còn thiếu kiểm ownership là lỗ hổng trực tiếp. Phương án sai: database vẫn có khóa chính; URL không nhất thiết mã hóa; không đăng nhập là lỗi AuthN khác, IDOR cần đã xác thực.'
},
{
  id: 'step-security-040',
  lesson: 'lesson-security-015',
  heading: 'Từ chối alg sai',
  type: 'predict',
  prompt: 'Server verify JWT và đọc alg từ header rồi chọn thuật toán theo header. Attacker gửi token alg "none" không signature. Điều gì xảy ra?',
  options: ['Bị từ chối vì thiếu signature', 'Server chấp nhận token không chữ ký', 'Chữ ký vẫn được kiểm', 'exp tự động chặn'],
  answer: 1,
  explain: 'Đúng vì server tin header nên alg none làm bỏ qua kiểm chữ ký. Phương án sai: nếu không cố định alg thì none hợp lệ; exp không liên quan; chữ ký không được kiểm khi alg none.'
},
{
  id: 'step-security-041',
  lesson: 'lesson-security-015',
  heading: 'Kiểm tra exp',
  type: 'order',
  prompt: 'Sắp xếp các bước verify JWT đúng thứ tự (từ đầu tới cuối).',
  lines: [
    'Cố định alg = HS256',
    'Tách đúng 3 phần với 2 dấu chấm',
    'Tính lại HMAC trên header.payload và so MessageDigest.isEqual',
    'Kiểm tra exp: now < exp',
    'Kiểm tra aud và iss'
  ],
  explain: 'Thứ tự này bảo đảm không tin dữ liệu chưa kiểm chứng: alg cố định trước, tách phần, verify chữ ký, rồi mới đọc claim exp/aud/iss.'
},
{
  id: 'step-security-042',
  lesson: 'lesson-security-016',
  heading: 'So sánh hằng thời gian',
  type: 'predict',
  prompt: 'So sánh hash mật khẩu bằng String.equals trong hệ thống login. Rủi ro chính là gì?',
  options: ['equals chậm hơn isEqual', 'equals thoát sớm ở byte khác đầu tiên, rò rỉ timing', 'equals không hỗ trợ hex', 'equals luôn false'],
  answer: 1,
  explain: 'Đúng vì equals dừng ngay khi gặp byte khác đầu tiên, thời gian phản hồi tiết lộ vị trí khác biệt. Phương án sai: tốc độ không phải vấn đề; equals xử lý chuỗi hex bình thường; equals không luôn false.'
},
{
  id: 'step-security-043',
  lesson: 'lesson-security-016',
  heading: 'PBKDF2',
  type: 'blank',
  prompt: 'Điền tên lớp JDK dùng để tính PBKDF2.',
  code: '___ f = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256");\nbyte[] hash = f.generateSecret(spec).getEncoded();',
  blanks: [['SecretKeyFactory']],
  explain: 'SecretKeyFactory là API JDK để tạo key từ password với thuật toán PBKDF2WithHmacSHA256.'
},
{
  id: 'step-security-044',
  lesson: 'lesson-security-017',
  heading: 'Phát hiện tái sử dụng và thu hồi cả chuỗi',
  type: 'order',
  prompt: 'Sắp xếp luồng verify và xoay vòng refresh token.',
  lines: [
    'Nhận token từ client',
    'Kiểm tra chữ ký HMAC-SHA256',
    'Kiểm tra exp (now < exp)',
    'Kiểm tra jti có phải bản hiệu lực',
    'Nếu khớp: xoay vòng cấp token mới',
    'Nếu không khớp: thu hồi cả chuỗi'
  ],
  explain: 'Luồng này kiểm chữ ký và exp trước, sau đó mới dùng jti để quyết định xoay vòng hay phát hiện tái sử dụng.'
},
{
  id: 'step-security-045',
  lesson: 'lesson-security-017',
  heading: 'Bẫy production',
  type: 'tapline',
  prompt: 'Tìm dòng sai trong pseudo-code xử lý refresh token.',
  code: 'if (jti.equals(activeJti)) {\n  rotate();\n} else {\n  grantNewToken();\n}',
  bad: [2],
  explain: 'Dòng 2 (rotate) đặt trong nhánh khớp là đúng; dòng sai là nhánh else cấp token mới cho token cũ. Đúng ra phải thu hồi cả chuỗi khi jti không khớp.'
},
{
  id: 'step-security-046',
  lesson: 'lesson-security-018',
  heading: 'Salt và pepper khác nhau ở đâu',
  type: 'predict',
  prompt: 'Pepper bị rò qua biến môi trường nhưng DB không lộ. Hậu quả?',
  options: ['Không sao vì DB còn an toàn', 'Pepper mất tác dụng defense in depth, cần xoay vòng pepper', 'Salt tự động thay pepper', 'PBKDF2 không cần salt nữa'],
  answer: 1,
  explain: 'Đúng vì pepper chỉ là lớp phòng thêm; rò pepper thì attacker có đủ đầu vào để dò. Phương án sai: salt không thay pepper; PBKDF2 vẫn cần salt; DB an toàn không bù cho pepper bị lộ.'
},
{
  id: 'step-security-047',
  lesson: 'lesson-security-018',
  heading: 'Trộn pepper bằng HMAC-SHA256 rồi PBKDF2',
  type: 'blank',
  prompt: 'Điền tên thuật toán HMAC dùng để trộn pepper vào mật khẩu.',
  code: 'Mac mac = Mac.getInstance("___");\nmac.init(new SecretKeySpec(pepper, "HmacSHA256"));',
  blanks: [['HmacSHA256']],
  explain: 'Dùng HMAC-SHA256 với pepper làm khoá để tạo peppered, sau đó đưa qua PBKDF2.'
},
{
  id: 'step-security-048',
  lesson: 'lesson-security-019',
  heading: 'Thứ tự kiểm tra bắt buộc',
  type: 'order',
  prompt: 'Sắp xếp các bước verify JWT có aud, iss, nbf, leeway.',
  lines: [
    'Cố định alg = HS256',
    'Tách đúng 3 phần',
    'Kiểm chữ ký HMAC',
    'Kiểm exp với leeway',
    'Kiểm nbf với leeway',
    'Kiểm iss và aud'
  ],
  explain: 'Thứ tự đúng để không tin dữ liệu chưa kiểm chứng và xử lý clock skew trước khi kiểm claim.'
},
{
  id: 'step-security-049',
  lesson: 'lesson-security-019',
  heading: 'Leeway: dung sai cho lệch đồng hồ',
  type: 'tapline',
  prompt: 'Tìm dòng sai trong cấu hình kiểm tra JWT.',
  code: 'if (now >= exp) reject();\nif (now < nbf) reject();\nif (!aud.equals(expectedAud)) reject();',
  bad: [1],
  explain: 'Dòng 1 sai vì không có leeway: should be now >= exp + leeway. Dòng 2 cũng nên now < nbf - leeway, nhưng bad chỉ dòng 1 theo bài; sửa leeway để tránh 401 oan.'
},
{
  id: 'step-security-050',
  lesson: 'lesson-security-020',
  heading: 'Username enumeration: thời gian phản hồi cũng là thông tin',
  type: 'predict',
  prompt: 'Form login trả về sai nhanh khi username không tồn tại, chậm khi có. Attacker làm gì?',
  options: ['Không làm được gì', 'Đo thời gian để liệt kê username có thật', 'Chỉ dò được password', 'Server tự chặn'],
  answer: 1,
  explain: 'Đúng vì chênh lệch thời gian tiết lộ username tồn tại. Phương án sai: attacker dùng timing để enumerate; password chưa dò ở bước này; server không tự chặn nếu không có dummy hash.'
},
{
  id: 'step-security-051',
  lesson: 'lesson-security-020',
  heading: 'Bẫy production',
  type: 'blank',
  prompt: 'Điền tên phương thức so sánh hằng thời gian nên dùng.',
  code: 'boolean ok = MessageDigest.___(storedHash, computedHash);',
  blanks: [['isEqual']],
  explain: 'MessageDigest.isEqual duyệt hết mảng và không thoát sớm, tránh timing attack.'
},
{
  id: 'step-security-052',
  lesson: 'lesson-security-020',
  heading: 'Bẫy production',
  type: 'tapline',
  prompt: 'Tìm dòng sai trong đoạn login dummy hash.',
  code: 'String stored = users.get(username);\nif (stored == null) stored = DUMMY_STORED;\nboolean ok = verify(password, stored);\nreturn ok;',
  bad: [4],
  explain: 'Dòng 4 sai vì khi username không tồn tại vẫn phải trả false. Đúng: return stored != DUMMY_STORED && ok.'
},
{
  id: 'step-security-053',
  lesson: 'lesson-security-015',
  heading: 'JWT là gì',
  type: 'predict',
  prompt: 'JWT payload chứa password hash. Rủi ro?',
  options: ['Không sao vì đã hash', 'Payload chỉ Base64URL, ai cũng đọc được', 'Chữ ký mã hóa payload', 'exp chặn đọc'],
  answer: 1,
  explain: 'Đúng vì JWT ký không mã hóa, payload ai cũng giải mã được. Phương án sai: hash vẫn lộ thông tin; chữ ký không mã hóa; exp không chặn đọc.'
}
);
