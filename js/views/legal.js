/* View "legal" — owner: task T34. Contract: see AGENTS.md "Views". */
(function () {
  'use strict';

  App.i18n.add({
    vi: {
      'legal.about': 'Giới thiệu',
      'legal.privacy': 'Quyền riêng tư',
      'legal.terms': 'Điều khoản',
      'legal.updated': 'Cập nhật lần cuối:',
      'legal.hint': 'Phím tắt: <kbd>1</kbd>/<kbd>2</kbd>/<kbd>3</kbd> để đổi trang.',
      'legal.aboutTitle': 'Về Senior Java Prep',
      'legal.aboutLead': 'App ôn luyện phỏng vấn miễn phí, chạy ngay trong trình duyệt.',
      'legal.privacyTitle': 'Quyền riêng tư',
      'legal.privacyLead': 'Nói đúng những gì app thật sự làm — không che giấu, không câu chữ pháp lý rườm rà.',
      'legal.termsTitle': 'Điều khoản sử dụng',
      'legal.termsLead': 'Vài quy tắc ngắn gọn khi dùng app.',
    },
    en: {
      'legal.about': 'About',
      'legal.privacy': 'Privacy',
      'legal.terms': 'Terms',
      'legal.updated': 'Last updated:',
      'legal.hint': 'Shortcuts: <kbd>1</kbd>/<kbd>2</kbd>/<kbd>3</kbd> to switch pages.',
      'legal.aboutTitle': 'About Senior Java Prep',
      'legal.aboutLead': 'Free interview prep app, runs in the browser.',
      'legal.privacyTitle': 'Privacy',
      'legal.privacyLead': 'What the app actually does — no hiding, no legalese.',
      'legal.termsTitle': 'Terms of Use',
      'legal.termsLead': 'A few simple rules for using the app.',
    }
  });

  var UPDATED = '02/12/2026';
  // T3137: ngày hiệu lực của điều khoản thanh toán / hoàn tiền / bên xử lý dữ liệu.
  var EFFECTIVE = '02/12/2026';
  // BẢN MẪU: chủ site phải rà soát các mục thanh toán, hoàn tiền, bên xử lý dữ liệu (nên hỏi ý kiến pháp lý),
  // điền SUPPORT_EMAIL rồi đặt TEMPLATE_REVIEWED = true để ẩn dòng cảnh báo "bản mẫu" trên trang.
  var TEMPLATE_REVIEWED = false;
  var SUPPORT_EMAIL = '';   // ví dụ 'support@ten-mien-cua-ban.vn' — để trống thì trang hiện chỗ cần điền
  var REPO = 'https://github.com/ducmanh2802/senior-java';
  var ISSUES = 'https://github.com/ducmanh2802/senior-java/issues';

  function h(s) { return App.esc(s); }

  function supportContact() {
    if (SUPPORT_EMAIL) return '<a href="mailto:' + h(SUPPORT_EMAIL) + '">' + h(SUPPORT_EMAIL) + '</a>';
    return '<mark class="lg-todo">[EMAIL HỖ TRỢ: chủ site cần điền SUPPORT_EMAIL trong js/views/legal.js]</mark>';
  }

  function templateNotice() {
    return TEMPLATE_REVIEWED ? '' : '<blockquote class="lg-template"><b>Bản mẫu, chưa rà soát pháp lý.</b> Các mục về thanh toán, hoàn tiền và bên xử lý dữ liệu là văn bản mẫu; chủ site cần rà soát và chỉnh cho đúng thực tế trước khi nhận thanh toán.</blockquote>';
  }

  /* ---------- static page content ---------- */

  var PRIVACY_BODY =
    '<h2>Tóm tắt nhanh</h2>' +
    '<ul>' +
    '<li>Không đăng nhập: toàn bộ tiến độ học nằm trong <code>localStorage</code> của trình duyệt bạn, không gửi đi đâu cả.</li>' +
    '<li>Đăng nhập: dữ liệu nằm trong database Supabase; mỗi tài khoản chỉ đọc/ghi được dữ liệu của chính mình.</li>' +
    '<li>AI chấm điểm: câu trả lời và code được gửi tới server của app rồi tới API của một nhà cung cấp AI (danh sách ở mục <b>Bên xử lý dữ liệu</b>) để chấm.</li>' +
    '<li>Thanh toán (nếu bạn mua gói): xử lý qua payOS / VietQR; app chỉ lưu mã đơn, gói, số tiền và trạng thái, không lưu số tài khoản ngân hàng của bạn.</li>' +
    '<li>Chạy code: code Java được gửi tới Wandbox (wandbox.org, dịch vụ chạy code công khai) để biên dịch và chạy.</li>' +
    '<li>Không bán dữ liệu, không quảng cáo, không cookie theo dõi của bên thứ ba.</li>' +
    '</ul>' +

    '<h2>Dữ liệu khi không đăng nhập</h2>' +
    '<p>App không bắt buộc tạo tài khoản. Tiến độ học (câu hỏi đã tự chấm, flashcard, kết quả trắc nghiệm, phỏng vấn thử, thuật toán, lộ trình 26 tuần), giao diện sáng/tối và mật mã truy cập AI đều được lưu trong <code>localStorage</code> của chính trình duyệt (các key <code>sjp.v1</code> và <code>sjp.passcode</code>). Mọi thứ chỉ tồn tại trên máy bạn — app không gửi đi đâu.</p>' +
    '<ul>' +
    '<li>Đổi máy, đổi trình duyệt hoặc dọn dẹp dữ liệu duyệt web là mất tiến độ. Hãy dùng <b>Xuất tiến độ</b> ở footer để sao lưu ra file JSON và <b>Nhập tiến độ</b> để khôi phục.</li>' +
    '<li>Xoá mọi thứ: nút <b>Xoá tiến độ</b> ở footer, hoặc xoá dữ liệu trang này trong phần cài đặt của trình duyệt.</li>' +
    '</ul>' +

    '<h2>Dữ liệu khi đăng nhập</h2>' +
    '<p>Đăng nhập qua Google hoặc email (magic link) sẽ tạo tài khoản để đồng bộ tiến độ và chia sẻ hạn mức AI. App lưu:</p>' +
    '<div class="table-wrap"><table>' +
    '<thead><tr><th>Dữ liệu</th><th>Nội dung</th></tr></thead><tbody>' +
    '<tr><td>Hồ sơ</td><td>    Email, tên, avatar lấy từ Google khi đăng nhập; tên hiển thị (bạn tự sửa được trên trang #/account), vai trò, hạn mức AI mỗi ngày, gói đang dùng (Free/Pro), hạn gói và số phiên phỏng vấn mua lẻ (chỉ server sửa được).</td></tr>' +
    '<tr><td>Tiến độ học</td><td><code>user_state</code>: một bản JSON giống hệt file "Xuất tiến độ", được đồng bộ lên cloud.</td></tr>' +
    '<tr><td>Đơn thanh toán</td><td><code>payments</code>: mã đơn, gói, số tiền, trạng thái, thời điểm tạo/thanh toán và mã tham chiếu giao dịch từ payOS. Không lưu số tài khoản, tên chủ tài khoản hay ngân hàng của người trả.</td></tr>' +
    '<tr><td>Lượt dùng AI</td><td><code>ai_usage</code>: tổng số lượt gọi AI mỗi ngày, theo từng loại (chấm câu hỏi, review code, chạy code, phỏng vấn AI). Chỉ dùng để đếm hạn mức.</td></tr>' +
    '</tbody></table></div>' +
    '<p>Database là <b>Supabase</b> (PostgreSQL). Mọi bảng bật Row Level Security: tài khoản chỉ đọc/ghi được đúng hàng của mình, không đụng được tới dữ liệu người khác. Số lượt dùng AI và vai trò chỉ server ghi — tài khoản không thể tự tăng hạn mức của mình.</p>' +

    '<h2>AI chấm điểm và chạy code</h2>' +
    '<p>Khi bạn bấm <b>AI chấm</b> / <b>AI review</b>, app gửi lên server <code>/api/grade</code> trên Vercel chứa: câu hỏi, đáp án mẫu của app, câu trả lời hoặc code của bạn (tối đa vài nghìn ký tự), các lượt đào sâu trước đó (nếu có) và một số số liệu giọng nói (thời lượng, số từ, tốc độ, từ đệm — nếu dùng micro). Server sau đó gọi API của một trong các nhà cung cấp AI ở mục <b>Bên xử lý dữ liệu</b> bên dưới để chấm.</p>' +
    '<p>Khi bạn bấm <b>Chạy code</b>, mã nguồn Java (ghép với test harness có sẵn của bài) được gửi tới <b>Wandbox</b> (wandbox.org, dịch vụ biên dịch công khai của bên thứ ba; app gửi với tuỳ chọn không tạo link chia sẻ) qua server của app để biên dịch và chạy bằng OpenJDK 21, giới hạn thời gian và bộ nhớ theo Wandbox; stdout, stderr và lỗi biên dịch được trả về để hiển thị.</p>' +
    '<p>Khi bạn dùng <b>Phỏng vấn AI</b>, mỗi lượt app gửi tới <code>/api/interview</code>: cấu hình buổi phỏng vấn (ngôn ngữ, level, thời lượng, chủ đề hoặc công ty), toàn bộ transcript hội thoại đến thời điểm đó và tối đa 12 câu hỏi gợi ý lấy từ ngân hàng câu hỏi; server gọi nhà cung cấp AI để sinh lượt hỏi tiếp theo và bản đánh giá cuối buổi. Transcript chỉ được lưu trong trình duyệt của bạn (và lịch sử phỏng vấn thử nếu bạn đăng nhập), server không lưu lại.</p>' +
    '<blockquote>Để dùng AI, bạn cần <b>đăng nhập</b>: trình duyệt gửi kèm token phiên đăng nhập, server kiểm tra token với Supabase và trừ 1 lượt trong <b>hạn mức mỗi ngày</b> của tài khoản. Phỏng vấn AI có hạn mức riêng: mỗi buổi tính 1 phiên (gói Free 2 phiên/tuần, Pro 30 phiên/tháng, sau đó dùng phiên mua lẻ nếu có). Chủ site có thêm một <b>mật mã quản trị</b> (biến môi trường APP_PASSCODE) để dùng không giới hạn. Server cũng giới hạn tần suất gọi theo IP.</blockquote>' +

    '<h2>Bên xử lý dữ liệu</h2>' +
    '<p class="lg-effective">Hiệu lực từ ' + EFFECTIVE + '.</p>' +
    '<p>Khi bạn dùng tính năng AI, nội dung bạn gửi chấm (câu hỏi, đáp án mẫu, câu trả lời hoặc code, transcript phỏng vấn) được server của app chuyển tới <b>một</b> nhà cung cấp AI dưới đây. Server thử lần lượt các nhà cung cấp được chủ site bật (bằng khoá API trên máy chủ) và chuyển sang nhà cung cấp khác khi một bên hết lượt hoặc lỗi; phiếu kết quả hiện tên model đã chấm. App không gửi email, tên hay token đăng nhập của bạn cho nhà cung cấp AI.</p>' +
    '<div class="table-wrap"><table>' +
    '<thead><tr><th>Bên xử lý</th><th>Vai trò</th></tr></thead><tbody>' +
    '<tr><td>OpenRouter</td><td>Cổng gọi nhiều model AI (chuyển tiếp tới nhà phát triển model được chọn)</td></tr>' +
    '<tr><td>Groq</td><td>Chạy model AI (chấm điểm, phỏng vấn)</td></tr>' +
    '<tr><td>Google (Gemini API)</td><td>Chạy model AI (chấm điểm, phỏng vấn)</td></tr>' +
    '<tr><td>GitHub Models (Microsoft)</td><td>Chạy model AI (chấm điểm, phỏng vấn)</td></tr>' +
    '<tr><td>Cerebras</td><td>Chạy model AI (chấm điểm, phỏng vấn)</td></tr>' +
    '<tr><td>Mistral AI</td><td>Chạy model AI (chấm điểm, phỏng vấn)</td></tr>' +
    '<tr><td>Anthropic (Claude)</td><td>Dự phòng khi các nhà cung cấp trên đều bận; chính sách: ' +
    '<a href="https://www.anthropic.com/legal/privacy" target="_blank" rel="noopener noreferrer">anthropic.com/legal/privacy</a></td></tr>' +
    '<tr><td>Wandbox (wandbox.org)</td><td>Biên dịch và chạy code Java khi bạn bấm Chạy code</td></tr>' +
    '<tr><td>payOS</td><td>Cổng thanh toán VietQR: tạo link thanh toán, báo kết quả chuyển khoản</td></tr>' +
    '<tr><td>Supabase</td><td>Đăng nhập và cơ sở dữ liệu (tài khoản, tiến độ, lượt dùng, đơn thanh toán)</td></tr>' +
    '<tr><td>Vercel</td><td>Lưu trữ site và chạy các hàm API</td></tr>' +
    '</tbody></table></div>' +
    '<p>Mỗi nhà cung cấp xử lý dữ liệu theo điều khoản API của họ. Một số gói API miễn phí có thể cho phép nhà cung cấp dùng nội dung gửi lên để cải thiện dịch vụ, vì vậy <b>đừng đưa thông tin cá nhân, bí mật công ty hay mã nguồn nội bộ</b> vào câu trả lời gửi chấm.</p>' +

    '<h2>Giọng nói</h2>' +
    '<p>Nút micro dùng <b>Web Speech API</b> có sẵn trong trình duyệt. Ở Chrome/Edge, trình duyệt của bạn sẽ gửi âm thanh tới dịch vụ nhận dạng giọng nói của Google hoặc Microsoft để chuyển thành chữ — điều này nằm ngoài kiểm soát của app. Bản thân app <b>không ghi âm và không lưu file âm thanh nào</b>. Chỉ văn bản cuối cùng và một vài số liệu (thời lượng, số từ, tốc độ, từ đệm) được tính, và chỉ được gửi kèm lời trả lời đi chấm khi bạn bấm nút chấm điểm.</p>' +

    '<h2>Nơi chạy và lưu trữ</h2>' +
    '<ul>' +
    '<li>Site tĩnh chạy trên <b>Vercel</b>; các hàm API (chấm AI, chạy code) cũng chạy trên Vercel.</li>' +
    '<li>Database <b>Supabase</b> (PostgreSQL), hệ thống login của Supabase.</li>' +
    '<li>Dịch vụ bên thứ ba duy nhất khi không dùng AI là font chữ (Be Vietnam Pro, JetBrains Mono tải từ Google Fonts — trình duyệt thay bạn tải font). Không có script tracking, không cookie theo dõi, không analytics.</li>' +
    '</ul>' +

    '<h2>Quyền của bạn</h2>' +
    '<ul>' +
    '<li><b>Tải toàn bộ dữ liệu</b> ra file JSON: tại trang <a href="#/account">#/account</a>, nút "Tải dữ liệu của tôi" (gồm cả dữ liệu local và cloud).</li>' +
    '<li><b>Xoá tài khoản</b> cùng toàn bộ dữ liệu trên cloud: tại <a href="#/account">#/account</a>, yêu cầu xác nhận hai bước.</li>' +
    '<li>Dữ liệu không đăng nhập: xoá bằng nút "Xoá tiến độ" ở footer của mọi trang.</li>' +
    '<li>Câu hỏi về quyền riêng tư: tạo issue tại ' + ISSUES + '.</li>' +
    '</ul>';

  var TERMS_BODY =
    '<h2>1. Mục đích sử dụng</h2>' +
    '<p>Senior Java Prep (gọi tắt là "app") làm sẵn cho bạn để <b>học và ôn luyện cá nhân</b>. Bạn có thể dùng tự do cho bản thân: học offline, xuất/nhập tiến độ, dùng sandbox thuật toán. Ứng dụng được cung cấp "nguyên trạng" (as-is).</p>' +

    '<h2>2. Độ chính xác của nội dung</h2>' +
    '<p>Câu hỏi, đáp án, trắc nghiệm, gợi ý thuật toán… chỉ nhằm mục đích học, có thể sai hoặc lỗi thời (mặc dù được review và kiểm chứng thực tế — xem trang <a href="#/legal/about">Giới thiệu</a> để biết nội dung được tạo ra như thế nào). Hãy luôn kiểm chứng với tài liệu chính thức trước khi áp dụng mạnh tay vào công việc hay phỏng vấn thật. Nếu thấy sai, hãy tạo issue giúp app tốt hơn: ' + h(ISSUES) + '</p>' +

    '<h2>3. Thông tin công ty</h2>' +
    '<p>Trang <a href="#/companies">Công ty</a> tổng hợp thông tin (định hướng phỏng vấn, các vòng, mức lương…) từ <b>nguồn công khai</b>, có ghi nguồn ở cuối mỗi trang. Thông tin thay đổi theo thời gian, nên luôn kiểm tra lại với nguồn gốc. Nếu bạn là chủ sở hữu hay đại diện hợp pháp của công ty được nhắc và muốn gỡ hoặc sửa một phần nào, tạo issue tại ' + h(ISSUES) + ' — sẽ được xử lý kịp thời.</p>' +

    '<h2>4. Hạn mức AI và quy tắc dùng dịch vụ AI</h2>' +
    '<ul>' +
    '<li>Chấm bằng AI có <b>hạn mức mỗi ngày</b> theo tài khoản (gói Free: số lượt ghi ở <a href="#/pricing">Bảng giá</a>; Pro: tối thiểu 40 lượt/ngày). Phỏng vấn AI có hạn mức riêng: Free 2 phiên/tuần, Pro 30 phiên/tháng, cộng phiên mua lẻ. Hạn mức của gói Free có thể thay đổi hoặc dịch vụ miễn phí tạm dừng bất cứ lúc nào.</li>' +
    '<li>Tính năng AI yêu cầu đăng nhập; mỗi tài khoản có hạn mức riêng. Mỗi người dùng một tài khoản của chính mình.</li>' +
    '<li>Cấm: dùng bot / script tự động gọi API, cố gắng vượt hạn mức (ví dụ tạo nhiều tài khoản), chia sẻ tài khoản, hoặc gửi nội dung trái pháp luật / nội dung không phải dạng câu trả lời phỏng vấn. Vi phạm có thể bị thu hồi quyền truy cập.</li>' +
    '</ul>' +

    '<h2>5. Không bảo đảm kết quả phỏng vấn</h2>' +
    '<p>Điểm AI (1–5) là ước lượng theo thang rubric của app, không phải đánh giá chính thức từ bất kỳ công ty nào. App không hợp tác với các ngân hàng / fintech / big tech nào được nhắc trên trang Công ty, và không cam kết bạn sẽ đậu hay nhận được lời mời. Kết quả vẫn phụ thuộc vào kiến thức của bạn và cách trình bày trong phòng phỏng vấn.</p>' +

    '<h2>6. Thay đổi điều khoản</h2>' +
    '<p>Điều khoản có thể được cập nhật; thay đổi được công bố trực tiếp trên chính trang này. Ngày cập nhật mới nhất ở đầu các trang. Thay đổi về giá hoặc quyền lợi không áp dụng ngược cho gói bạn đã thanh toán.</p>' +
    '<h2>7. Thanh toán và gia hạn</h2>' +
    '<p class="lg-effective">Hiệu lực từ ' + EFFECTIVE + '.</p>' +
    '<ul>' +
    '<li>Gói Pro (1, 3 hoặc 12 tháng) và gói phiên phỏng vấn lẻ là <b>gói trả trước</b>, thanh toán một lần qua <b>payOS / VietQR</b> bằng ứng dụng ngân hàng. Giá và quyền lợi hiện hành ở trang <a href="#/pricing">Bảng giá</a>.</li>' +
    '<li><b>Không tự động gia hạn</b>, không lưu thẻ, không trừ tiền định kỳ. Hết hạn thì tài khoản tự về gói Free; tiến độ học và dữ liệu vẫn giữ nguyên.</li>' +
    '<li>Mua thêm khi gói Pro còn hạn: thời gian được <b>cộng dồn</b> vào hạn hiện tại. Phiên phỏng vấn mua lẻ có hạn 90 ngày kể từ lần mua gói phiên gần nhất và chỉ bị trừ khi đã dùng hết lượt phỏng vấn của gói.</li>' +
    '<li>Giá niêm yết bằng VND. Thuế (nếu có) được thể hiện theo hoá đơn / chứng từ thanh toán.</li>' +
    '<li>Gói được kích hoạt tự động khi ngân hàng xác nhận giao dịch, thường trong vài phút. Nếu đã chuyển tiền mà sau 24 giờ gói chưa được kích hoạt, liên hệ ' + supportContact() + ' kèm mã đơn (xem ở trang <a href="#/account">Tài khoản</a>, mục Lịch sử thanh toán).</li>' +
    '<li>Không chuyển nhượng gói sang tài khoản khác. Tài khoản bị thu hồi quyền do vi phạm mục 4 không được hoàn tiền.</li>' +
    '</ul>' +

    '<h2>8. Hoàn tiền</h2>' +
    '<p class="lg-effective">Hiệu lực từ ' + EFFECTIVE + '.</p>' +
    '<p>Bạn được hoàn <b>toàn bộ</b> số tiền đã trả cho một đơn khi gửi yêu cầu trong vòng <b>7 ngày</b> kể từ lúc thanh toán và thuộc một trong các trường hợp:</p>' +
    '<ul>' +
    '<li>Kể từ khi gói được kích hoạt, bạn chưa dùng quá <b>10 lượt AI</b> và chưa dùng phiên phỏng vấn nào của gói phiên lẻ; hoặc</li>' +
    '<li>Có lỗi kỹ thuật từ phía app khiến quyền lợi của gói không dùng được và không khắc phục được trong vòng <b>3 ngày làm việc</b> kể từ khi bạn báo lỗi; hoặc</li>' +
    '<li>Bạn bị trừ tiền nhưng gói không được kích hoạt và app không kích hoạt bù được.</li>' +
    '</ul>' +
    '<p>Cách yêu cầu: gửi email tới ' + supportContact() + ' với email tài khoản, mã đơn và lý do. Tiền được chuyển khoản trả lại tài khoản đã thanh toán trong khoảng 7 ngày làm việc sau khi yêu cầu được chấp nhận; quyền lợi của đơn đó bị thu hồi khi hoàn tiền. Ngoài các trường hợp trên, gói đã kích hoạt không được hoàn tiền theo thời gian chưa dùng.</p>' +
    '<p>Nếu app ngừng cung cấp tính năng trả phí, chủ site sẽ thông báo trước trên trang này và hoàn tiền phần thời gian Pro còn lại cho các gói đang còn hạn.</p>';

  function aboutBody() {
    // counts only: the light index (route group 'index') is enough, no need for the ~29 MB of full content
    var nQ = App.lite('questions').length;
    var nQz = App.lite('quiz').length;
    var nA = App.lite('algos').length;
    var nT = App.topics().length;
    return '' +
      '<h2>App là gì, dành cho ai</h2>' +
      '<p><b>Senior Java Prep</b> là một web app tĩnh giúp bạn ôn luyện phỏng vấn Senior Java Backend: Java core, concurrent / JVM, Spring & database, microservices, system design, AWS, kỹ năng mềm và cách nói khi phỏng vấn. Xây dựng cho dev Java có 4–8 năm kinh nghiệm chuẩn bị vòng phỏng vấn Senior / Lead / Architect tại các ngân hàng, fintech, big tech Việt Nam.</p>' +
      '<p>Miễn phí, chạy ngay trong trình duyệt, không cần tạo tài khoản (chỉ cần tài khoản nếu bạn muốn đồng bộ tiến độ cloud và chia sẻ hạn mức AI).</p>' +

      '<h2>Tính năng chính</h2>' +
      '<ul>' +
      '<li><b>Tổng quan</b> hôm nay: câu đến hạn ôn, tiến độ, streak và kế hoạch.</li>' +
      '<li><b>Lộ trình</b> 26 tuần kèm nhật ký học từng ngày.</li>' +
      '<li><b>Ngân hàng câu hỏi</b>: ' + nQ + ' câu tự luận cho ' + nT + ' chủ đề, đáp án mẫu chi tiết và lặp lại theo spaced repetition.</li>' +
      '<li><b>Flashcard</b> và <b>trắc nghiệm</b> (' + nQz + ' câu) để tự kiểm tra nhanh.</li>' +
      '<li><b>Thuật toán</b>: ' + nA + ' bài kèm gợi ý từng bước, editor Java chạy được trên Wandbox, và AI review.</li>' +
      '<li><b>Phỏng vấn thử</b>: preset các vòng, bấm giờ, ghi chú, luyện nói với nhận dạng giọng nói và AI chấm.</li>' +
      '<li><b>Phỏng vấn AI</b>: hội thoại liên tục bằng giọng nói với interviewer AI, hỏi đào sâu theo câu trả lời của bạn, chấm và nhận xét cuối buổi.</li>' +
      '<li><b>Công ty</b>: thông tin tổng hợp từ nguồn công khai về định hướng phỏng vấn từng ngân hàng / fintech / big tech.</li>' +
      '<li><b>Debug lab</b>: cho bạn một đợt sự cố production mô phỏng — đọc dump jstack, GC log, EXPLAIN plan thật để suy luận nguyên nhân gốc; AI chấm phân tích theo rubric.</li>' +
      '<li><b>Tài khoản</b>: đăng ký/đăng nhập qua Supabase, đồng bộ tiến độ cloud, bạn có thể tải toàn bộ dữ liệu về máy bất cứ lúc nào.</li>' +
      '</ul>' +

      '<h2>Nội dung được tạo ra như thế nào</h2>' +
      '<p>Mỗi câu hỏi và đáp án được <b>agent AI viết</b> theo outline chi tiết của người chủ repo, sau đó được một <b>AI khác (Claude) fact-check</b> từng câu dựa trên Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL và AWS hiện hành, sửa API bịa, số liệu sai và đoạn văn lỗi trước khi đưa lên web. Validator tự động kiểm tra định dạng của mọi câu. Dù vậy, sai sót vẫn có thể sót lại — nếu bạn phát hiện chỗ nào sai, hãy cho repo biết bằng cách tạo issue.</p>' +

      '<h2>Mã nguồn & liên hệ</h2>' +
      '<ul>' +
      '<li>Mã nguồn công khai: <a href="' + h(REPO) + '" target="_blank" rel="noopener noreferrer">github.com/ducmanh2802/senior-java</a></li>' +
      '<li>Báo lỗi, tính năng đề xuất hoặc yêu cầu gỡ nội dung: <a href="' + h(ISSUES) + '" target="_blank" rel="noopener noreferrer">tạo issue trên GitHub</a></li>' +
      '</ul>';
  }

  var PAGES = [
    { id: 'about', tabKey: 'legal.about', h1Key: 'legal.aboutTitle', leadKey: 'legal.aboutLead' },
    { id: 'privacy', tabKey: 'legal.privacy', h1Key: 'legal.privacyTitle', leadKey: 'legal.privacyLead' },
    { id: 'terms', tabKey: 'legal.terms', h1Key: 'legal.termsTitle', leadKey: 'legal.termsLead' },
  ];
  function bodyFor(id) {
    if (id === 'privacy') return templateNotice() + PRIVACY_BODY;
    if (id === 'terms') return templateNotice() + TERMS_BODY;
    return aboutBody();
  }

  function renderTabBar(current) {
    return '<nav class="chips lg-tabs" aria-label="' + (App.lang === 'en' ? 'Privacy / Terms pages' : 'Trang quyền riêng tư / điều khoản') + '">' +
      PAGES.map(function (p, i) {
        var active = p.id === current;
        return '<a class="chip' + (active ? ' active' : '') + '" href="#/legal/' + p.id + '"' +
          (active ? ' aria-current="page"' : '') +
          '><kbd>' + (i + 1) + '</kbd> ' + h(App.t(p.tabKey)) + '</a>';
      }).join('') + '</nav>';
  }

  function renderPage(root, page) {
    var title = App.t(page.h1Key) + ' · Senior Java Prep';
    document.title = title;
    root.innerHTML =
      '<div class="page-head"><div><h1>' + h(App.t(page.h1Key)) + '</h1><p>' + h(App.t(page.leadKey)) + '</p></div></div>' +
      renderTabBar(page.id) +
      '<article class="card legal-doc md" lang="vi">' +
      '<p class="lg-updated">' + App.t('legal.updated') + ' <b>' + h(UPDATED) + '</b></p>' +
      bodyFor(page.id) +
      '</article>' +
      '<p class="lg-hint">' + App.t('legal.hint') + '</p>';
  }

  App.registerView('legal', {
    // Tiêu đề từng trang được đặt riêng trong render, nên không khai title chung ở đây.
    get title() { return App.t('legal.about'); },
    render(root, params) {
      var id = params && params.length ? params[0] : 'about';
      var page = PAGES.find(function (p) { return p.id === id; });
      if (!page) page = PAGES[0];
      renderPage(root, page);
      // Phím tắt 1/2/3 đổi trang; cleanup gỡ handler khi rời view.
      return App.onKey(function (e) {
        var i = ['1', '2', '3'].indexOf(e.key);
        if (i >= 0 && PAGES[i] && PAGES[i].id !== page.id) App.navigate('#/legal/' + PAGES[i].id);
      });
    },
  });
})();
