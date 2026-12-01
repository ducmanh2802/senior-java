/*
 * Học đầu tư (#/invest, CHỈ tài khoản admin thấy trên UI) — window.INVEST.
 * Nội dung GIÁO DỤC chung cho kỹ sư phần mềm ở Việt Nam, KHÔNG phải khuyến nghị mua/bán. Không nêu mã cổ phiếu cụ thể,
 * không ghi phí/thuế/luật "chính xác hiện hành" mà mô tả cơ chế + chỉ chỗ kiểm tra. Xem docs/INVEST.md.
 * LƯU Ý: đây là file tĩnh, ai cũng tải được qua repo/CDN — chỉ để nội dung chung, không có gì cá nhân.
 *
 * Schema (kiểm tra bởi scripts/check-invest.js, gọi từ scripts/validate.js):
 * {
 *   id: 'inv-01',                 // inv-NN, duy nhất
 *   order: 1,                     // 1..n, duy nhất, tăng dần theo id
 *   title: '…',
 *   level: 'basic',               // 'basic' | 'intermediate' | 'advanced'
 *   minutes: 20,                  // 5..90
 *   goals: ['…'],                 // 2–5 mục
 *   body: `markup App.md`,        // ≥ 1500 ký tự; không backtick, không ${; KẾT THÚC bằng dòng
 *                                 // "> Lưu ý: nội dung giáo dục, không phải khuyến nghị đầu tư."
 *   check: [{ q, options: [4 chuỗi khác nhau], answer: 0..3, explain }],   // 2–3 câu
 *   tags: ['…']                   // tuỳ chọn
 * }
 */
(window.INVEST = window.INVEST || []).push(
{
  id: 'inv-01', order: 1, level: 'basic', minutes: 20,
  title: 'Nền tảng tài chính cá nhân: quỹ dự phòng, nợ, bảo hiểm, tỷ lệ tiết kiệm',
  goals: [
    'Biết thứ tự ưu tiên trước khi đầu tư: dòng tiền dương → quỹ dự phòng → trả nợ lãi cao → bảo hiểm → đầu tư',
    'Tự tính quỹ dự phòng phù hợp với nghề IT (rủi ro layoff, thời gian tìm việc)',
    'Phân biệt nợ "tốt" và nợ "xấu" bằng lãi suất thực, không bằng cảm giác',
    'Đặt tỷ lệ tiết kiệm mục tiêu và tự động hoá nó',
  ],
  body: `**Tóm tắt:** Đầu tư chỉ có ý nghĩa khi nền tảng đã vững: chi tiêu thấp hơn thu nhập, có quỹ dự phòng 3–12 tháng chi phí thiết yếu, không gánh nợ lãi cao và có bảo hiểm cho rủi ro lớn. Bỏ qua bước này, một biến cố nhỏ (mất việc, ốm) sẽ buộc bạn bán tài sản đúng lúc giá thấp.

### Vì sao phải có thứ tự ưu tiên
Thị trường không quan tâm bạn cần tiền lúc nào. Nếu toàn bộ tiền nằm trong cổ phiếu và bạn bị cho nghỉ việc đúng lúc thị trường giảm 30%, bạn phải bán ở đáy để trả tiền nhà. Quỹ dự phòng tồn tại để **bạn không bao giờ bị ép bán**. Thứ tự hợp lý cho phần lớn người đi làm:

1. **Dòng tiền dương**: biết chính xác mỗi tháng tiền vào, tiền ra. Ghi chép 2–3 tháng là đủ thấy bức tranh.
2. **Quỹ dự phòng khẩn cấp**: tiền mặt / tiền gửi có thể rút ngay.
3. **Trả nợ lãi cao**: thẻ tín dụng quá hạn, vay tiêu dùng, "app vay" — lãi thường cao hơn mọi kỳ vọng lợi nhuận đầu tư hợp lý.
4. **Bảo hiểm cho rủi ro lớn**: sức khoẻ, tai nạn; nhân thọ thuần (term) nếu có người phụ thuộc.
5. **Đầu tư dài hạn** bằng phần tiền chắc chắn không cần trong 3–5 năm tới.

### Quỹ dự phòng: bao nhiêu là đủ
Công thức: **chi phí thiết yếu hằng tháng × số tháng**. Chi phí thiết yếu = nhà, ăn, đi lại, điện nước, học phí con, bảo hiểm, trả nợ tối thiểu — **không** tính du lịch, mua sắm.

| Tình huống | Số tháng gợi ý |
|---|---|
| Độc thân, kỹ năng dễ tìm việc, công ty ổn định | 3–6 |
| Có người phụ thuộc, một nguồn thu nhập | 6–9 |
| Freelance / startup / ngành đang cắt giảm | 9–12 |

Ngành phần mềm có những đợt layoff dồn dập; thời gian tìm việc ở level Senior có thể 2–6 tháng, nên kỹ sư IT thường chọn mức **6 tháng trở lên**. Để quỹ ở nơi **thanh khoản cao, không biến động**: tài khoản tiết kiệm có thể rút trước hạn, tiền gửi kỳ hạn ngắn chia nhiều sổ. Không để quỹ dự phòng trong cổ phiếu, vàng hay crypto.

### Nợ: so lãi suất, đừng so cảm giác
- Lãi thẻ tín dụng khi quá hạn và vay tiêu dùng thường ở mức rất cao (hai con số mỗi năm). Trả hết khoản này là "khoản đầu tư" có lợi suất chắc chắn nhất.
- Vay mua nhà để ở có lãi thả nổi: cân nhắc lãi sau thời gian ưu đãi, không chỉ lãi năm đầu.
- Quy tắc thô: nợ có lãi suất **cao hơn** lợi nhuận kỳ vọng hợp lý của danh mục → ưu tiên trả nợ.
- Đọc kỹ phí trả nợ trước hạn trong hợp đồng vay.

### Bảo hiểm: mua bảo vệ, không mua "đầu tư"
- Bảo hiểm y tế bắt buộc (BHYT) là nền; bảo hiểm sức khoẻ bổ sung giúp chi phí viện lớn.
- Nếu có người phụ thuộc: bảo hiểm nhân thọ **thuần bảo vệ** (term) có phí thấp, quyền lợi rõ.
- Sản phẩm bảo hiểm liên kết đầu tư thường có phí ban đầu và phí quản lý cao, hủy sớm bị mất nhiều tiền. Hãy đọc bảng minh hoạ quyền lợi, hỏi rõ phí hủy hợp đồng, và tách bạch "bảo vệ" với "đầu tư".

### Tỷ lệ tiết kiệm
Tỷ lệ tiết kiệm = (thu nhập sau thuế − chi tiêu) / thu nhập sau thuế. Với người mới, **tỷ lệ tiết kiệm quan trọng hơn lợi suất**: tăng tiết kiệm từ 10% lên 30% thu nhập có tác động lớn hơn nhiều so với tăng lợi suất từ 8% lên 10%/năm trong 5 năm đầu.

~~~text
Ví dụ: lương net 40 triệu/tháng
- Tiết kiệm 10%  →  4 triệu/tháng  →  48 triệu/năm
- Tiết kiệm 30%  → 12 triệu/tháng  → 144 triệu/năm
Chênh lệch 96 triệu/năm, lớn hơn lợi nhuận 10%/năm trên 500 triệu.
~~~

Tự động hoá: đặt lệnh chuyển tiền tự động ngay ngày nhận lương sang tài khoản tiết kiệm / tài khoản đầu tư ("trả cho mình trước").

### Ví dụ đời thực
Một kỹ sư có 300 triệu, dồn hết vào cổ phiếu năm thị trường đang lên. Năm sau thị trường giảm sâu, công ty cắt giảm, anh mất việc 4 tháng. Không có quỹ dự phòng, anh phải bán danh mục khi đang lỗ khoảng 35% để trả tiền nhà. Nếu giữ 6 tháng chi phí (khoảng 120 triệu) trong tiền gửi, anh không phải bán và có thời gian chờ thị trường hồi.

> Thực hành: dùng tab Công cụ → "Quỹ dự phòng" để tính con số của bạn.

> Lưu ý: nội dung giáo dục, không phải khuyến nghị đầu tư.`,
  check: [
    {
      q: 'Bạn có 200 triệu tiền nhàn rỗi, đang nợ thẻ tín dụng quá hạn 30 triệu và chưa có quỹ dự phòng. Thứ tự hợp lý nhất là gì?',
      options: [
        'Mua cổ phiếu 200 triệu vì thị trường đang tăng, trả thẻ sau',
        'Trả hết nợ thẻ, lập quỹ dự phòng, phần còn lại mới đầu tư dài hạn',
        'Gửi tiết kiệm 200 triệu, nợ thẻ trả tối thiểu hằng tháng',
        'Mua vàng 200 triệu để phòng lạm phát',
      ],
      answer: 1,
      explain: '**Đáp án B.** Lãi thẻ quá hạn rất cao, trả hết là lợi suất chắc chắn; quỹ dự phòng giúp không bị ép bán tài sản. A bỏ qua rủi ro và trả lãi cao. C: lãi tiền gửi thấp hơn lãi thẻ nhiều nên vẫn lỗ ròng. D: vàng không giải quyết nợ lãi cao và biến động giá, không phù hợp làm quỹ dự phòng.',
    },
    {
      q: 'Đâu là nơi phù hợp nhất để giữ quỹ dự phòng khẩn cấp?',
      options: [
        'Cổ phiếu blue-chip vì cổ tức đều',
        'Crypto stablecoin trên sàn nước ngoài',
        'Tiền gửi ngân hàng có thể rút nhanh, chia nhiều sổ kỳ hạn ngắn',
        'Bất động sản đất nền',
      ],
      answer: 2,
      explain: '**Đáp án C.** Quỹ dự phòng cần thanh khoản cao và giá trị ổn định. A: cổ phiếu biến động, có thể phải bán lỗ. B: rủi ro sàn, pháp lý và mất neo. D: thanh khoản rất thấp, không bán được trong vài ngày.',
    },
  ],
  tags: ['quỹ dự phòng', 'nợ', 'bảo hiểm', 'tiết kiệm'],
},
{
  id: 'inv-02', order: 2, level: 'basic', minutes: 20,
  title: 'Lãi kép, lạm phát và lợi suất thực',
  goals: [
    'Hiểu cơ chế lãi kép và vì sao thời gian quan trọng hơn số vốn ban đầu',
    'Tính lợi suất thực từ lợi suất danh nghĩa và lạm phát',
    'Ước lượng nhanh bằng quy tắc 72',
    'Nhận ra vì sao "giữ tiền mặt" cũng là một quyết định có rủi ro',
  ],
  body: `**Tóm tắt:** Lãi kép là lãi sinh ra trên cả gốc lẫn lãi cũ, nên giá trị tăng theo hàm mũ và thời gian là biến số mạnh nhất. Lạm phát làm mất sức mua; thứ bạn thật sự nhận được là **lợi suất thực** ≈ lợi suất danh nghĩa − lạm phát.

### Lãi kép hoạt động thế nào
Với lãi suất r mỗi kỳ, sau n kỳ, số tiền P trở thành:

~~~text
FV = P × (1 + r)^n
Ví dụ: 100 triệu, 8%/năm, 20 năm → 100 × 1,08^20 ≈ 466 triệu
        cùng số tiền, 10 năm      → 100 × 1,08^10 ≈ 216 triệu
~~~

Nửa sau của thời gian tạo ra phần lớn tăng trưởng: 10 năm đầu thêm 116 triệu, 10 năm sau thêm 250 triệu. Đây là lý do bắt đầu sớm có lợi thế lớn.

### Góp đều hằng tháng
Phần lớn người đi làm không có cục tiền lớn mà góp hằng tháng. Với góp C mỗi tháng, lãi tháng i, n tháng (góp cuối mỗi tháng):

~~~text
FV = C × ((1 + i)^n − 1) / i
Ví dụ: góp 5 triệu/tháng, 10%/năm (i ≈ 0,833%/tháng), 15 năm (180 tháng)
→ tổng góp 900 triệu, giá trị cuối ≈ 2,07 tỷ (danh nghĩa)
~~~

Lưu ý: kết quả phụ thuộc giả định lợi suất **đều đặn**; thực tế lợi suất thay đổi mỗi năm, có năm âm.

### Quy tắc 72
Số năm để tiền tăng gấp đôi ≈ 72 / lãi suất (%). 6%/năm → khoảng 12 năm; 12%/năm → khoảng 6 năm. Quy tắc này cũng áp dụng ngược cho lạm phát: lạm phát 4%/năm làm sức mua giảm một nửa sau khoảng 18 năm.

### Lạm phát và lợi suất thực
Công thức chính xác (Fisher):

~~~text
(1 + lợi suất thực) = (1 + lợi suất danh nghĩa) / (1 + lạm phát)
Ví dụ: gửi tiết kiệm 5%/năm, lạm phát 4%  → thực ≈ 1,05/1,04 − 1 ≈ 0,96%
        lợi suất 3%, lạm phát 4%           → thực ≈ −0,96% (mất sức mua)
~~~

| Kênh (minh hoạ) | Danh nghĩa | Lạm phát | Thực |
|---|---|---|---|
| Tiền mặt để ở nhà | 0% | 4% | ≈ −3,8% |
| Tiền gửi | 5% | 4% | ≈ +1% |
| Danh mục cổ phiếu dài hạn (giả định) | 10% | 4% | ≈ +5,8% |

Con số trên chỉ minh hoạ cơ chế, **không** phải dự báo. Lạm phát thực tế của bạn còn phụ thuộc giỏ chi tiêu (học phí, nhà ở, y tế thường tăng nhanh hơn chỉ số CPI chung). Số liệu CPI chính thức xem tại Tổng cục Thống kê.

### Thuế và phí cũng "ăn" lãi kép
Phí quản lý 2%/năm nghe nhỏ, nhưng trong 20 năm có thể lấy đi gần một phần ba giá trị cuối so với phí 0,5%. Khi so sánh sản phẩm, luôn so **lợi suất sau phí, sau thuế, sau lạm phát**.

### Pitfall thường gặp
- Ngoại suy lợi nhuận 1–2 năm tốt thành 20 năm.
- Quên rằng chuỗi lợi nhuận có năm âm: +50% rồi −50% không về hoà mà còn 75% vốn.
- So lãi danh nghĩa giữa các đồng tiền khác nhau mà bỏ qua tỷ giá.

### Ví dụ đời thực
Hai đồng nghiệp cùng góp 3 triệu/tháng với giả định 9%/năm. Người A bắt đầu năm 25 tuổi và dừng năm 35 tuổi (góp 10 năm). Người B bắt đầu năm 35 tuổi và góp đến 60 tuổi (25 năm). Đến 60 tuổi, A có thể có giá trị tương đương hoặc hơn B dù góp ít hơn nhiều, vì tiền của A có thêm 10 năm để kép. Kiểm tra bằng tab Công cụ.

> Lưu ý: nội dung giáo dục, không phải khuyến nghị đầu tư.`,
  check: [
    {
      q: 'Lãi tiết kiệm 6%/năm, lạm phát 6,5%/năm. Lợi suất thực xấp xỉ bao nhiêu?',
      options: ['+12,5%', '+0,5%', '−0,5%', '0% vì danh nghĩa vẫn dương'],
      answer: 2,
      explain: '**Đáp án C.** 1,06/1,065 − 1 ≈ −0,47%, tức sức mua giảm nhẹ. A cộng nhầm hai số. B đảo dấu. D nhầm danh nghĩa với thực: số tiền tăng nhưng mua được ít hơn.',
    },
    {
      q: 'Theo quy tắc 72, với lợi suất 9%/năm, tiền tăng gấp đôi sau khoảng bao lâu?',
      options: ['4 năm', '8 năm', '12 năm', '18 năm'],
      answer: 1,
      explain: '**Đáp án B.** 72/9 = 8 năm. 4 năm tương ứng 18%/năm; 12 năm tương ứng 6%; 18 năm tương ứng 4%.',
    },
    {
      q: 'Danh mục tăng 50% năm đầu, giảm 50% năm sau. So với vốn ban đầu, bạn đang ở đâu?',
      options: ['Hoà vốn', 'Lãi 25%', 'Lỗ 25%', 'Lỗ 50%'],
      answer: 2,
      explain: '**Đáp án C.** 100 → 150 → 75, tức lỗ 25%. A sai vì phần trăm tính trên các gốc khác nhau. B và D tính sai phép nhân liên tiếp 1,5 × 0,5 = 0,75.',
    },
  ],
  tags: ['lãi kép', 'lạm phát', 'quy tắc 72'],
},
{
  id: 'inv-03', order: 3, level: 'basic', minutes: 25,
  title: 'Các lớp tài sản: tiền gửi, trái phiếu, cổ phiếu, quỹ, vàng, bất động sản, crypto',
  goals: [
    'So sánh các lớp tài sản theo 3 trục: rủi ro, lợi nhuận kỳ vọng, thanh khoản',
    'Hiểu rủi ro đặc thù ở Việt Nam của từng kênh (trái phiếu doanh nghiệp, vàng miếng, BĐS)',
    'Biết vì sao đa dạng hoá giảm rủi ro mà không nhất thiết giảm lợi nhuận kỳ vọng',
  ],
  body: `**Tóm tắt:** Mỗi lớp tài sản đánh đổi giữa rủi ro, lợi nhuận kỳ vọng và thanh khoản. Không có kênh "tốt nhất"; có kênh phù hợp với mục tiêu, thời gian và khả năng chịu đựng của bạn.

### Ba trục để so sánh
- **Rủi ro**: mức biến động giá và khả năng mất vốn vĩnh viễn (khác nhau: biến động có thể hồi, phá sản thì không).
- **Lợi nhuận kỳ vọng**: dài hạn, sau phí và thuế.
- **Thanh khoản**: bán được nhanh không, chênh lệch mua–bán bao nhiêu, có bị ép giá không.

| Lớp tài sản | Rủi ro | Lợi nhuận kỳ vọng dài hạn | Thanh khoản | Ghi chú |
|---|---|---|---|---|
| Tiền gửi ngân hàng | Thấp | Thấp, sát lạm phát | Cao | Có bảo hiểm tiền gửi trong hạn mức |
| Trái phiếu chính phủ | Thấp | Thấp–vừa | Vừa | Giá giảm khi lãi suất tăng |
| Trái phiếu doanh nghiệp | Vừa–cao | Vừa | Thấp–vừa | Rủi ro tín dụng của tổ chức phát hành |
| Cổ phiếu | Cao | Cao | Cao (cổ phiếu lớn) | Biến động mạnh ngắn hạn |
| Quỹ mở / ETF | Tuỳ tài sản bên dưới | Tuỳ | Cao | Đa dạng hoá sẵn, có phí quản lý |
| Vàng | Vừa | Bảo toàn sức mua dài hạn | Vừa | Không tạo dòng tiền, chênh lệch mua–bán |
| Bất động sản | Vừa | Vừa | Thấp | Vốn lớn, phí giao dịch, pháp lý |
| Crypto | Rất cao | Không chắc chắn | Cao trên sàn lớn | Rủi ro sàn, pháp lý, lừa đảo |

### Tiền gửi
Lãi suất cố định theo kỳ hạn. Rút trước hạn thường chỉ nhận lãi không kỳ hạn. Ở Việt Nam có cơ chế bảo hiểm tiền gửi với **hạn mức chi trả tối đa cho mỗi người tại mỗi tổ chức tín dụng** — kiểm tra hạn mức hiện hành tại Bảo hiểm tiền gửi Việt Nam. Cẩn thận: sản phẩm bảo hiểm hoặc trái phiếu được "tư vấn" ngay tại quầy ngân hàng **không phải** tiền gửi.

### Trái phiếu
Bạn cho tổ chức phát hành vay, nhận coupon và gốc khi đáo hạn. Hai rủi ro chính:
- **Rủi ro lãi suất**: khi lãi suất thị trường tăng, giá trái phiếu đang lưu hành giảm (kỳ hạn càng dài, giảm càng mạnh).
- **Rủi ro tín dụng**: doanh nghiệp không trả được nợ. Giai đoạn 2022, thị trường trái phiếu doanh nghiệp Việt Nam có nhiều đợt chậm trả gốc lãi; nhiều nhà đầu tư cá nhân mua mà không đọc bản công bố thông tin. Hãy hỏi: tài sản bảo đảm là gì, doanh nghiệp có dòng tiền trả nợ không, ai là nhà đầu tư chứng khoán chuyên nghiệp được phép mua.

### Cổ phiếu
Bạn sở hữu một phần doanh nghiệp: hưởng cổ tức và tăng trưởng lợi nhuận, nhưng giá biến động mạnh. Dài hạn, lợi nhuận cổ phiếu đến từ **lợi nhuận doanh nghiệp tăng trưởng**, không phải từ "đoán sóng".

### Quỹ mở và ETF
- **Quỹ mở**: mua/bán chứng chỉ quỹ với công ty quản lý quỹ theo giá NAV của ngày giao dịch; có phí mua, phí bán (giảm theo thời gian nắm giữ), phí quản lý.
- **ETF**: quỹ mô phỏng một chỉ số (ví dụ các chỉ số như VN30, VNDiamond…), giao dịch trên sàn như cổ phiếu, phí quản lý thường thấp hơn quỹ chủ động.
- So sánh bằng: chỉ số tham chiếu, sai lệch so với chỉ số (tracking error), tổng chi phí, quy mô quỹ.

### Vàng
Không tạo dòng tiền, nhưng có xu hướng giữ sức mua trong dài hạn và thường tăng khi có khủng hoảng. Ở Việt Nam, giá vàng miếng trong nước có lúc chênh đáng kể so với giá thế giới quy đổi, và chênh lệch giá mua–bán của cửa hàng có thể vài phần trăm — mua rồi bán ngay là lỗ.

### Bất động sản
Vốn lớn, thường dùng đòn bẩy (vay ngân hàng), thanh khoản thấp, chi phí giao dịch và thuế phí khi sang tên. Rủi ro pháp lý (sổ, quy hoạch) là đặc thù quan trọng. Lợi suất cho thuê căn hộ ở các thành phố lớn thường thấp so với giá mua; tính kỹ dòng tiền sau lãi vay.

### Crypto
Biến động cực mạnh (giảm 70–80% từ đỉnh đã xảy ra nhiều lần), rủi ro sàn sụp đổ hoặc bị hack, và khung pháp lý tại Việt Nam đang trong giai đoạn hình thành — kiểm tra văn bản pháp luật mới nhất trước khi tham gia. Nếu có, chỉ dùng phần tiền chấp nhận mất toàn bộ.

### Đa dạng hoá
Các lớp tài sản không giảm cùng lúc với cùng mức độ. Kết hợp chúng giúp danh mục bớt "rơi tự do" khi một kênh gặp khủng hoảng. Đa dạng hoá thật là khác **nguồn rủi ro**, không phải mua 10 cổ phiếu cùng ngành.

### Ví dụ đời thực
Một người giữ 80% tài sản trong một lô đất nền và 20% tiền gửi. Khi cần tiền chữa bệnh cho người nhà, thị trường đất trầm lắng, rao bán 6 tháng không có người mua dù giảm giá 15%. Tài sản "lãi trên giấy" không giúp được nhu cầu tiền mặt — đó là rủi ro thanh khoản.

> Lưu ý: nội dung giáo dục, không phải khuyến nghị đầu tư.`,
  check: [
    {
      q: 'Lãi suất thị trường tăng mạnh. Điều gì thường xảy ra với giá trái phiếu dài hạn đang lưu hành?',
      options: ['Tăng mạnh', 'Giảm, và giảm mạnh hơn trái phiếu ngắn hạn', 'Không đổi vì coupon cố định', 'Chỉ giảm nếu doanh nghiệp phá sản'],
      answer: 1,
      explain: '**Đáp án B.** Trái phiếu cũ trả coupon thấp hơn trái phiếu mới nên giá phải giảm để lợi suất ngang mặt bằng mới; kỳ hạn dài nhạy hơn (duration lớn). A ngược chiều. C nhầm: coupon cố định chính là lý do giá phải điều chỉnh. D nhầm rủi ro lãi suất với rủi ro tín dụng.',
    },
    {
      q: 'Rủi ro nào là đặc trưng nổi bật nhất của bất động sản so với cổ phiếu niêm yết?',
      options: ['Thanh khoản thấp và vốn lớn', 'Không bao giờ giảm giá', 'Biến động giá hằng ngày cao hơn', 'Không chịu thuế phí'],
      answer: 0,
      explain: '**Đáp án A.** Bán BĐS mất nhiều tuần đến nhiều tháng, cần vốn lớn và chi phí giao dịch. B sai: giá BĐS có thể giảm và có giai đoạn không có giao dịch. C sai: BĐS không có giá niêm yết hằng ngày nên trông ít biến động. D sai: có thuế phí khi chuyển nhượng.',
    },
  ],
  tags: ['lớp tài sản', 'trái phiếu', 'vàng', 'crypto'],
},
{
  id: 'inv-04', order: 4, level: 'basic', minutes: 25,
  title: 'Thị trường chứng khoán Việt Nam: sàn, T+2, biên độ, tài khoản, phí và thuế',
  goals: [
    'Phân biệt HOSE, HNX, UPCoM và các chỉ số chính',
    'Hiểu chu kỳ thanh toán, biên độ dao động, phiên khớp lệnh và loại lệnh cơ bản',
    'Biết các loại phí/thuế phát sinh và nơi kiểm tra con số hiện hành',
    'Mở tài khoản và bảo mật tài khoản đúng cách',
  ],
  body: `**Tóm tắt:** Cổ phiếu Việt Nam giao dịch trên HOSE, HNX và UPCoM qua tài khoản tại một công ty chứng khoán. Giá mỗi phiên bị giới hạn bởi biên độ, tiền và cổ phiếu được thanh toán theo chu kỳ T+2, và mỗi lần bán phát sinh phí giao dịch và thuế. Con số cụ thể có thể thay đổi — luôn kiểm tra trên website sàn, công ty chứng khoán và văn bản pháp luật hiện hành.

### Các sàn và chỉ số
| Thị trường | Đặc điểm | Chỉ số tiêu biểu |
|---|---|---|
| HOSE (Sở GDCK TP.HCM) | Doanh nghiệp lớn nhất, điều kiện niêm yết cao nhất | VN-Index, VN30 |
| HNX (Sở GDCK Hà Nội) | Doanh nghiệp quy mô vừa; cũng là nơi giao dịch phái sinh, trái phiếu | HNX-Index, HNX30 |
| UPCoM | Công ty đại chúng chưa niêm yết, điều kiện thấp, thông tin ít hơn | UPCoM-Index |

Các sở này thuộc Sở Giao dịch Chứng khoán Việt Nam; cơ quan quản lý là Ủy ban Chứng khoán Nhà nước (UBCKNN). Lưu ký và thanh toán do Tổng công ty Lưu ký và Bù trừ chứng khoán Việt Nam (VSDC) đảm nhiệm.

### Biên độ dao động
Mỗi phiên, giá cổ phiếu chỉ được dao động trong một khoảng quanh **giá tham chiếu** (thường là giá đóng cửa phiên trước). Tại thời điểm viết, mức phổ biến là khoảng ±7% (HOSE), ±10% (HNX), ±15% (UPCoM) cho cổ phiếu thông thường; ngày giao dịch đầu tiên và ngày giao dịch lại sau thời gian dài có quy định riêng. Giá **trần** (tím) và **sàn** (xanh lam) là hai giới hạn này. Hệ quả: khi tin xấu, cổ phiếu có thể "nằm sàn" nhiều phiên liên tiếp mà không bán được — rủi ro thanh khoản thật.

### Chu kỳ thanh toán T+2
Mua cổ phiếu ngày T, cổ phiếu về tài khoản vào khoảng ngày T+2 (ngày làm việc) và từ đó mới bán được. Tiền bán cũng về theo chu kỳ tương tự (nhiều công ty cho ứng trước tiền bán, có tính phí). Vì vậy bạn không thể "mua sáng bán chiều" với cổ phiếu cơ sở như ở một số thị trường khác.

### Phiên giao dịch và lệnh
- Phiên định kỳ mở cửa (ATO), phiên khớp lệnh liên tục, phiên định kỳ đóng cửa (ATC), và giao dịch thoả thuận. Giờ cụ thể và loại lệnh từng sàn hỗ trợ: xem quy chế giao dịch trên website sàn.
- **LO (lệnh giới hạn)**: mua/bán ở giá bạn chỉ định hoặc tốt hơn. Người mới nên dùng LO.
- **ATO/ATC**: khớp tại giá mở/đóng cửa; **MP/MTL/MOK/MAK**: các dạng lệnh thị trường, chỉ có ở một số sàn.
- Lô chẵn thường là 100 cổ phiếu; giao dịch lô lẻ có cơ chế riêng.
- Bước giá phụ thuộc vùng giá và sàn.

### Mở tài khoản
- Chọn công ty chứng khoán được UBCKNN cấp phép (tra danh sách trên website UBCKNN).
- Mở online bằng eKYC với CCCD; bạn có **tiểu khoản thường** và có thể đăng ký tiểu khoản ký quỹ (margin) — không bắt buộc, người mới nên tránh.
- Bảo mật: bật xác thực 2 lớp (OTP/Smart OTP), không đưa mật khẩu đặt lệnh cho "chuyên gia" hay "môi giới quản lý hộ".

### Phí và thuế: cơ chế, không phải con số
| Khoản | Cơ chế | Kiểm tra ở đâu |
|---|---|---|
| Phí giao dịch của công ty chứng khoán | % giá trị khớp, mỗi chiều mua và bán; nhiều nơi có gói 0 đồng kèm điều kiện | Biểu phí trên website công ty chứng khoán |
| Phí của sàn / VSDC | Thường đã gộp trong phí công ty thu | Biểu phí công ty, thông báo của sàn/VSDC |
| Thuế TNCN khi bán | Lâu nay tính theo % trên **giá trị bán** (không phải trên lãi), khấu trừ tại nguồn — lỗ vẫn phải nộp | Văn bản pháp luật thuế TNCN hiện hành |
| Thuế cổ tức tiền mặt | % trên cổ tức nhận, khấu trừ khi chi trả | Văn bản thuế hiện hành |
| Phí lưu ký | Theo số lượng chứng khoán/tháng | Biểu phí công ty / VSDC |
| Lãi margin, phí ứng trước | Lãi suất năm tính theo ngày | Hợp đồng ký quỹ |

Luật thuế TNCN có thể được sửa đổi; đừng dựa vào con số trên mạng xã hội. Hỏi trực tiếp công ty chứng khoán hoặc đọc văn bản trên cổng thông tin pháp luật.

### Room ngoại và công bố thông tin
Một số ngành có giới hạn sở hữu nước ngoài ("room"). Mọi công ty niêm yết phải công bố báo cáo tài chính, nghị quyết đại hội cổ đông, giao dịch cổ đông nội bộ trên website sàn và website công ty — nguồn chính thống hơn mọi nhóm chat.

### Ví dụ đời thực
Một người mới dùng lệnh thị trường mua một cổ phiếu thanh khoản thấp trên UPCoM, khớp ở giá cao hơn 6% so với giá vừa thấy vì sổ lệnh mỏng. Sau đó cổ phiếu giảm sàn hai phiên, anh muốn bán nhưng cổ phiếu chưa về tài khoản (T+2) và khi về thì không có người mua. Bài học: kiểm tra thanh khoản (khối lượng trung bình phiên), dùng lệnh LO, hiểu T+2 trước khi giao dịch.

> Lưu ý: nội dung giáo dục, không phải khuyến nghị đầu tư.`,
  check: [
    {
      q: 'Bạn mua cổ phiếu sáng thứ Hai (ngày làm việc bình thường). Theo chu kỳ T+2, sớm nhất khi nào bạn bán được số cổ phiếu đó?',
      options: ['Chiều thứ Hai', 'Thứ Ba', 'Thứ Tư (khi cổ phiếu về tài khoản)', 'Thứ Hai tuần sau'],
      answer: 2,
      explain: '**Đáp án C.** T là thứ Hai, T+2 là thứ Tư (giả sử không có ngày nghỉ). A và B: cổ phiếu chưa về tài khoản. D: không cần chờ lâu như vậy. Giờ cụ thể cổ phiếu về trong ngày T+2 phụ thuộc quy định hiện hành và công ty chứng khoán.',
    },
    {
      q: 'Thuế TNCN khi bán cổ phiếu ở Việt Nam (theo cơ chế áp dụng lâu nay) được tính trên cơ sở nào?',
      options: ['Trên phần lãi sau khi trừ giá vốn', 'Trên tổng giá trị bán, kể cả khi bán lỗ', 'Chỉ khi lãi vượt một ngưỡng', 'Không phải nộp thuế'],
      answer: 1,
      explain: '**Đáp án B.** Cơ chế lâu nay là tỷ lệ % trên giá trị mỗi lần bán, khấu trừ tại nguồn, nên bán lỗ vẫn nộp. A và C mô tả cách tính trên lãi vốn ở một số nước khác. D sai. Luật thuế có thể thay đổi — kiểm tra văn bản hiện hành.',
    },
    {
      q: 'Vì sao người mới nên ưu tiên lệnh LO thay vì lệnh thị trường với cổ phiếu thanh khoản thấp?',
      options: ['LO luôn được khớp nhanh hơn', 'LO giới hạn giá khớp, tránh mua đắt/bán rẻ khi sổ lệnh mỏng', 'LO không mất phí', 'LO được ưu tiên hơn mọi lệnh khác'],
      answer: 1,
      explain: '**Đáp án B.** Lệnh giới hạn bảo vệ bạn khỏi khớp ở giá bất lợi. A sai: LO có thể không khớp. C sai: phí như nhau. D sai: lệnh thị trường thường được ưu tiên khớp trước trong phiên liên tục.',
    },
  ],
  tags: ['HOSE', 'HNX', 'UPCoM', 'T+2', 'biên độ', 'thuế'],
},
{
  id: 'inv-05', order: 5, level: 'intermediate', minutes: 30,
  title: 'Đọc báo cáo tài chính cơ bản: P/E, P/B, ROE, nợ/vốn, dòng tiền',
  goals: [
    'Đọc được ba báo cáo chính: kết quả kinh doanh, cân đối kế toán, lưu chuyển tiền tệ',
    'Tính và diễn giải P/E, P/B, ROE, nợ/vốn chủ sở hữu, dòng tiền tự do',
    'Nhận ra các dấu hiệu cảnh báo phổ biến (lợi nhuận không ra tiền, phải thu tăng nhanh)',
  ],
  body: `**Tóm tắt:** Báo cáo tài chính cho biết doanh nghiệp kiếm tiền thế nào (kết quả kinh doanh), sở hữu và nợ gì (cân đối kế toán) và tiền thật đi đâu (lưu chuyển tiền tệ). Các chỉ số P/E, P/B, ROE, nợ/vốn chỉ có ý nghĩa khi so sánh trong cùng ngành và theo thời gian, và phải kiểm tra bằng dòng tiền.

### Ba báo cáo, đọc như một hệ thống
- **Kết quả kinh doanh**: doanh thu → giá vốn → lợi nhuận gộp → chi phí bán hàng/quản lý → lợi nhuận từ hoạt động kinh doanh → lợi nhuận trước thuế → lợi nhuận sau thuế.
- **Cân đối kế toán**: Tài sản = Nợ phải trả + Vốn chủ sở hữu, tại một thời điểm.
- **Lưu chuyển tiền tệ**: dòng tiền từ hoạt động kinh doanh (CFO), đầu tư (CFI), tài chính (CFF).

Đọc kèm **thuyết minh** — nơi giải thích phải thu, hàng tồn kho, nợ vay, giao dịch với bên liên quan. Ưu tiên báo cáo **đã kiểm toán** (năm) và soát xét (bán niên); để ý ý kiến kiểm toán ngoại trừ.

### Các chỉ số cốt lõi
| Chỉ số | Công thức | Ý nghĩa | Bẫy |
|---|---|---|---|
| EPS | Lợi nhuận sau thuế cho cổ đông / số cổ phiếu lưu hành bình quân | Lợi nhuận trên mỗi cổ phiếu | Lợi nhuận bất thường (bán tài sản) làm EPS phồng |
| P/E | Giá / EPS (thường dùng EPS 4 quý gần nhất) | Trả bao nhiêu đồng cho 1 đồng lợi nhuận | P/E thấp có thể vì lợi nhuận sắp giảm |
| P/B | Giá / giá trị sổ sách mỗi cổ phiếu | Hữu ích cho ngân hàng, tài chính | Tài sản có thể bị ghi nhận cao hơn thực tế |
| ROE | Lợi nhuận sau thuế / vốn chủ sở hữu bình quân | Hiệu quả dùng vốn của cổ đông | ROE cao do vay nợ nhiều |
| Nợ/Vốn (D/E) | Nợ vay (ngắn + dài hạn) / vốn chủ sở hữu | Mức đòn bẩy | Ngành khác nhau có chuẩn khác nhau |
| FCF | CFO − chi đầu tư tài sản cố định (capex) | Tiền thật có thể trả cổ tức, trả nợ | Capex dao động theo chu kỳ đầu tư |

### Ví dụ tính tay
~~~text
Doanh nghiệp X (đơn vị: tỷ đồng)
Lợi nhuận sau thuế: 500     Số cổ phiếu: 250 triệu
Vốn chủ sở hữu bình quân: 3.000     Nợ vay: 1.500
CFO: 420     Capex: 150     Giá thị trường: 30.000 đ/cp

EPS  = 500 tỷ / 250 triệu cp = 2.000 đ
P/E  = 30.000 / 2.000 = 15
BVPS = 3.000 tỷ / 250 triệu = 12.000 đ  →  P/B = 2,5
ROE  = 500 / 3.000 ≈ 16,7%
D/E  = 1.500 / 3.000 = 0,5
FCF  = 420 − 150 = 270 tỷ  (FCF/lợi nhuận = 54%)
~~~

Diễn giải: P/E 15 chưa nói "rẻ" hay "đắt" nếu không so với cùng ngành và tốc độ tăng trưởng lợi nhuận. FCF chỉ bằng 54% lợi nhuận — cần xem vì sao (đang mở rộng nhà máy? hay phải thu tăng?).

### Phân tích DuPont: ROE đến từ đâu
ROE = biên lợi nhuận ròng × vòng quay tài sản × đòn bẩy tài chính (tài sản / vốn chủ). Hai doanh nghiệp cùng ROE 20%: một nhờ biên lợi nhuận cao, một nhờ vay nợ nhiều — rủi ro rất khác nhau.

### Dấu hiệu cảnh báo
- Lợi nhuận tăng đều nhưng **CFO âm nhiều năm**.
- Phải thu khách hàng hoặc hàng tồn kho tăng nhanh hơn doanh thu nhiều.
- Lợi nhuận đột biến từ thu nhập khác, thanh lý tài sản, đánh giá lại.
- Nhiều giao dịch với bên liên quan, cho vay cổ đông lớn.
- Nợ vay ngắn hạn lớn hơn nhiều tiền và khả năng tạo tiền.
- Thay đổi công ty kiểm toán liên tục, ý kiến kiểm toán ngoại trừ, nộp báo cáo trễ.

### So sánh đúng cách
- So với chính doanh nghiệp đó trong 5–10 năm (chu kỳ).
- So với 3–5 doanh nghiệp cùng ngành, cùng mô hình.
- Ngân hàng, bảo hiểm, chứng khoán có cấu trúc báo cáo riêng — đừng áp D/E của doanh nghiệp sản xuất cho ngân hàng.

### Nguồn dữ liệu
Báo cáo gốc trên website doanh nghiệp và website sàn (mục công bố thông tin). Dữ liệu tổng hợp trên các app có thể sai hoặc điều chỉnh khác cách — đối chiếu với báo cáo gốc khi ra quyết định.

### Ví dụ đời thực
Một doanh nghiệp báo lãi tăng 40% liên tục 3 năm, P/E chỉ 8. Đọc lưu chuyển tiền tệ thấy CFO âm cả 3 năm, phải thu tăng gấp ba, phần lớn là phải thu từ công ty liên quan. Sau đó doanh nghiệp phải trích lập dự phòng lớn, lợi nhuận về âm, giá giảm hơn 60%. Chỉ số "rẻ" là cái bẫy khi lợi nhuận không chuyển thành tiền.

> Lưu ý: nội dung giáo dục, không phải khuyến nghị đầu tư.`,
  check: [
    {
      q: 'Doanh nghiệp A có ROE 25% nhưng tỷ lệ nợ/vốn là 4. Doanh nghiệp B ROE 18%, nợ/vốn 0,3, cùng ngành. Nhận định nào hợp lý nhất?',
      options: [
        'A chắc chắn tốt hơn vì ROE cao hơn',
        'B kém hiệu quả vì không dùng nợ',
        'ROE không liên quan đến nợ',
        'ROE của A phần lớn đến từ đòn bẩy; cần xem rủi ro nợ trước khi kết luận',
      ],
      answer: 3,
      explain: '**Đáp án D.** Theo DuPont, đòn bẩy cao làm ROE phồng lên, nhưng tăng rủi ro khi lãi suất tăng hoặc doanh thu giảm. A bỏ qua rủi ro. B: ít nợ là lựa chọn an toàn, không phải kém hiệu quả. C sai vì đòn bẩy là một thành phần của ROE.',
    },
    {
      q: 'Dấu hiệu nào đáng lo ngại nhất trong các dấu hiệu sau?',
      options: [
        'Lợi nhuận tăng, CFO dương và tăng tương ứng',
        'Capex tăng trong năm mở rộng nhà máy',
        'Lợi nhuận tăng 3 năm liền nhưng CFO âm cả 3 năm, phải thu tăng gấp ba',
        'Doanh nghiệp trả cổ tức tiền mặt đều đặn',
      ],
      answer: 2,
      explain: '**Đáp án C.** Lợi nhuận không chuyển thành tiền, phải thu phình to là cảnh báo kinh điển về chất lượng lợi nhuận. A là trạng thái lành mạnh. B có thể hợp lý nếu đầu tư có hiệu quả. D thường là dấu hiệu tích cực (nếu cổ tức được tài trợ bằng dòng tiền thật, không phải bằng vay).',
    },
  ],
  tags: ['báo cáo tài chính', 'P/E', 'ROE', 'dòng tiền'],
},
{
  id: 'inv-06', order: 6, level: 'intermediate', minutes: 25,
  title: 'Đầu tư thụ động: DCA, phân bổ tài sản, tái cân bằng, ETF',
  goals: [
    'Hiểu vì sao phần lớn nhà đầu tư cá nhân khó thắng chỉ số sau phí',
    'Xây kế hoạch DCA hằng tháng và chính sách phân bổ tài sản',
    'Biết khi nào và cách tái cân bằng danh mục',
  ],
  body: `**Tóm tắt:** Đầu tư thụ động nghĩa là sở hữu cả thị trường qua quỹ chỉ số/ETF chi phí thấp, góp đều đặn (DCA), giữ tỷ lệ phân bổ tài sản cố định và tái cân bằng định kỳ. Cách này không hứa lợi nhuận cao nhất, nhưng giảm sai lầm hành vi và chi phí — hai thứ ăn mòn lợi nhuận nhiều nhất.

### Vì sao thụ động thường hiệu quả
- Lợi nhuận trung bình của tất cả nhà đầu tư **trước phí** bằng lợi nhuận thị trường; **sau phí**, trung bình thấp hơn thị trường. Đây là phép số học, không phải quan điểm.
- Các báo cáo so sánh quỹ chủ động với chỉ số (ví dụ báo cáo SPIVA của S&P Dow Jones Indices ở nhiều thị trường) nhiều năm cho thấy đa số quỹ chủ động thua chỉ số tham chiếu trong dài hạn.
- Thụ động giải phóng thời gian — với kỹ sư, thời gian nâng cấp kỹ năng thường có "lợi suất" cao hơn nhiều so với việc ngồi canh bảng điện.

### DCA (Dollar-Cost Averaging — bình quân giá)
Góp một số tiền cố định theo lịch (ví dụ ngày nhận lương), bất kể giá.

~~~text
Tháng   Giá CCQ   Góp 3 triệu → số CCQ
1       10.000    300
2        8.000    375
3       12.000    250
Tổng góp 9 triệu, nhận 925 CCQ → giá vốn bình quân ≈ 9.730 (thấp hơn trung bình giá 10.000)
~~~

DCA không đảm bảo lãi; lợi ích chính là **kỷ luật**: không phải đoán thời điểm, không bị cảm xúc chi phối. Nếu đã có sẵn một khoản lớn, đầu tư một lần thường cho kỳ vọng lợi nhuận cao hơn (vì thị trường tăng nhiều hơn giảm theo thời gian), nhưng DCA giảm hối tiếc nếu thị trường giảm ngay sau đó — chọn cách bạn có thể **giữ vững**.

### Phân bổ tài sản: quyết định quan trọng nhất
Tỷ lệ giữa các lớp (cổ phiếu / trái phiếu & tiền gửi / vàng…) quyết định phần lớn mức biến động của danh mục. Viết ra một **chính sách đầu tư** một trang:

~~~text
Mục tiêu: tích luỹ hưu trí, thời gian 20 năm
Phân bổ mục tiêu: 60% quỹ cổ phiếu (ETF/quỹ mở chỉ số),
                  30% trái phiếu/tiền gửi, 10% vàng
Biên cho phép: ±5 điểm % mỗi lớp
Góp: 8 triệu/tháng ngày 5 hằng tháng
Tái cân bằng: mỗi năm một lần, hoặc khi lệch quá biên
Không làm: margin, mua theo tin đồn, bán vì tin tức ngắn hạn
~~~

Các quy tắc như "110 − tuổi = % cổ phiếu" chỉ là điểm khởi đầu minh hoạ; điều chỉnh theo thu nhập ổn định, người phụ thuộc và khả năng chịu đựng thật (bạn đã từng thấy danh mục giảm 30% chưa và đã làm gì?).

### Tái cân bằng
Khi cổ phiếu tăng mạnh, tỷ lệ cổ phiếu vượt mục tiêu → bán bớt phần vượt (hoặc dồn tiền góp mới vào lớp đang thiếu). Khi cổ phiếu giảm, mua thêm. Tái cân bằng ép bạn **bán cao mua thấp** một cách cơ học.
- Theo lịch (năm/nửa năm) hoặc theo ngưỡng (lệch > 5 điểm %).
- Ưu tiên dùng tiền góp mới để tái cân bằng, giảm phí và thuế khi bán.

### Chọn ETF / quỹ chỉ số
| Tiêu chí | Câu hỏi |
|---|---|
| Chỉ số tham chiếu | Gồm những gì, phương pháp chọn và trọng số? Tập trung ngành nào? |
| Chi phí | Tổng chi phí hằng năm, phí mua/bán (quỹ mở) |
| Tracking error | Quỹ bám chỉ số sát đến đâu qua nhiều năm? |
| Quy mô, thanh khoản | Khối lượng giao dịch, chênh lệch giá với NAV |
| Đơn vị quản lý | Được UBCKNN cấp phép, lịch sử hoạt động |

Lưu ý thị trường Việt Nam: một số chỉ số tập trung nhiều vào ngân hàng và bất động sản — "mua cả thị trường" vẫn có thể tập trung ngành. Đọc bản cáo bạch và báo cáo định kỳ của quỹ.

### Pitfall
- Dừng DCA khi thị trường giảm — đúng lúc giá đang rẻ hơn.
- Thay đổi chính sách mỗi khi đọc tin tức.
- Mua quá nhiều quỹ trùng danh mục, tưởng là đa dạng hoá.

### Ví dụ đời thực
Một kỹ sư DCA 5 triệu/tháng vào quỹ chỉ số trong một giai đoạn thị trường giảm khoảng 40% rồi hồi phục. Anh không bán vì có chính sách viết sẵn và quỹ dự phòng đủ. Khi chỉ số chỉ mới hồi về gần mức cũ, danh mục của anh đã có lãi vì nhiều đơn vị quỹ được mua ở giá thấp. Đồng nghiệp ngừng góp và bán ở giữa đợt giảm thì vẫn đang lỗ.

> Lưu ý: nội dung giáo dục, không phải khuyến nghị đầu tư.`,
  check: [
    {
      q: 'Mục tiêu 60% cổ phiếu / 40% trái phiếu. Sau một năm cổ phiếu tăng mạnh, danh mục thành 72/28. Tái cân bằng nghĩa là gì?',
      options: [
        'Mua thêm cổ phiếu vì đang có đà tăng',
        'Bán bớt cổ phiếu hoặc dồn tiền mới vào trái phiếu để về gần 60/40',
        'Bán hết cổ phiếu để chốt lời',
        'Không làm gì vì tỷ lệ không quan trọng',
      ],
      answer: 1,
      explain: '**Đáp án B.** Tái cân bằng đưa rủi ro về mức đã chọn. A làm rủi ro tăng thêm (đuổi theo đà). C là đoán thời điểm, phá vỡ chính sách. D bỏ qua việc danh mục 72/28 rủi ro hơn mức bạn đã chấp nhận.',
    },
    {
      q: 'Lợi ích chính của DCA với người đi làm là gì?',
      options: [
        'Đảm bảo không bao giờ lỗ',
        'Luôn cho lợi nhuận cao hơn đầu tư một lần',
        'Tạo kỷ luật đầu tư đều, không phải đoán thời điểm',
        'Miễn phí giao dịch',
      ],
      answer: 2,
      explain: '**Đáp án C.** DCA chủ yếu giải quyết vấn đề hành vi. A sai: vẫn có thể lỗ. B sai: với khoản tiền có sẵn, đầu tư một lần thường có kỳ vọng cao hơn. D sai: mỗi lần mua vẫn có phí.',
    },
  ],
  tags: ['DCA', 'ETF', 'phân bổ tài sản', 'tái cân bằng'],
},
{
  id: 'inv-07', order: 7, level: 'advanced', minutes: 30,
  title: 'Cổ phiếu Mỹ & IPO: S-1, lock-up, ngày đầu giao dịch, quy định ngoại hối, cổ phiếu thật vs CFD vs token "pre-IPO"',
  goals: [
    'Hiểu quy trình IPO ở Mỹ và đọc được các phần quan trọng của S-1',
    'Biết vì sao biến động ngày đầu và thời điểm hết lock-up là rủi ro với người mua sau',
    'Nắm bối cảnh pháp lý ngoại hối với cá nhân Việt Nam và biết cần hỏi ai',
    'Phân biệt sở hữu cổ phiếu thật với CFD và token "pre-IPO"',
  ],
  body: `**Tóm tắt:** IPO ở Mỹ bắt đầu bằng hồ sơ S-1 nộp lên SEC, định giá qua roadshow, rồi giao dịch trên sàn với biến động lớn những ngày đầu và áp lực bán khi hết thời gian lock-up. Với cá nhân Việt Nam, việc chuyển tiền ra nước ngoài để mua cổ phiếu chịu quy định quản lý ngoại hối chặt — hãy hỏi luật sư hoặc ngân hàng trước. Và phải phân biệt rõ cổ phiếu thật với CFD hay token "pre-IPO", những thứ không cho bạn quyền cổ đông.

### Quy trình IPO ở Mỹ
1. Công ty chọn ngân hàng bảo lãnh (underwriter), chuẩn bị hồ sơ.
2. Nộp **S-1** lên SEC (có thể nộp bảo mật trước, công khai sau). Hồ sơ công khai tra được trên **SEC EDGAR**.
3. **Roadshow**: giới thiệu với nhà đầu tư tổ chức, xây sổ lệnh (book building), đưa ra khoảng giá.
4. **Định giá** tối trước ngày niêm yết; nhà đầu tư tổ chức được phân bổ cổ phiếu ở giá IPO.
5. Ngày đầu giao dịch: giá mở cửa có thể cách xa giá IPO. Nhà đầu tư cá nhân thường chỉ mua được **sau khi** cổ phiếu mở cửa giao dịch, ở giá thị trường.

Một số công ty niêm yết qua direct listing hoặc sáp nhập SPAC — cơ chế và rủi ro khác IPO truyền thống.

### Đọc S-1: những phần nên đọc trước
| Phần | Tìm gì |
|---|---|
| Prospectus Summary | Mô hình kinh doanh, số liệu chính |
| Risk Factors | Rủi ro công ty tự liệt kê; để ý rủi ro đặc thù, không phải câu chung chung |
| Use of Proceeds | Tiền huy động dùng làm gì; cổ đông cũ bán bao nhiêu |
| MD&A | Ban điều hành giải thích tăng trưởng, biên lợi nhuận, dòng tiền |
| Financial Statements | Doanh thu, lỗ/lãi, dòng tiền, cash burn |
| Dilution | Bạn mua ở giá cao hơn giá trị sổ sách bao nhiêu |
| Principal Stockholders, cấu trúc cổ phần | Cổ phiếu nhiều quyền biểu quyết (dual-class), ai kiểm soát |

### Biến động ngày đầu và sau đó
- Nhiều IPO tăng mạnh ngày đầu ("pop"): người được phân bổ ở giá IPO hưởng lợi, người mua đuổi ở giá mở cửa thì không.
- Nghiên cứu học thuật về IPO Mỹ (ví dụ các tổng hợp dữ liệu của giáo sư Jay Ritter) cho thấy lợi nhuận trung bình ngày đầu đáng kể, nhưng nhiều IPO có kết quả kém thị trường chung trong vài năm sau. Trung bình che giấu phân tán rất lớn.
- Số cổ phiếu tự do giao dịch (float) ban đầu thường nhỏ → biến động mạnh.

### Lock-up và quiet period
- **Lock-up**: cổ đông nội bộ và nhà đầu tư trước IPO cam kết không bán trong một thời gian, phổ biến khoảng 180 ngày (điều khoản cụ thể nằm trong S-1, có thể có mốc mở khoá sớm theo điều kiện giá). Khi hết lock-up, lượng cung lớn có thể gây áp lực giá.
- Sau IPO có giai đoạn chuyên viên phân tích của ngân hàng bảo lãnh chưa phát hành báo cáo; khi kết thúc, nhiều báo cáo khuyến nghị xuất hiện cùng lúc.

### Thị trường Mỹ: vài điểm khác Việt Nam
- Không có biên độ trần/sàn theo ngày như Việt Nam, nhưng có cơ chế tạm ngừng giao dịch khi biến động mạnh (circuit breaker, LULD).
- Chu kỳ thanh toán cổ phiếu Mỹ là T+1 (từ năm 2024).
- Có lệnh hậu kỳ (pre-market, after-hours) với thanh khoản thấp hơn.

### Cá nhân Việt Nam và quy định ngoại hối
Việt Nam quản lý ngoại hối và đầu tư ra nước ngoài theo Pháp lệnh Ngoại hối và các nghị định, thông tư liên quan. Nói chung, cá nhân cư trú **không được tự do chuyển tiền ra nước ngoài để mua chứng khoán**; có một số kênh theo quy định (ví dụ chương trình cổ phiếu thưởng cho nhân viên (ESOP) của công ty mẹ ở nước ngoài, hoặc đầu tư gián tiếp qua tổ chức được cấp phép). Nhiều ứng dụng môi giới nước ngoài cho người Việt mở tài khoản, nhưng việc **chuyển tiền** và **khai thuế thu nhập** vẫn là trách nhiệm của bạn. Quy định thay đổi theo thời gian — **hãy tham khảo luật sư hoặc ngân hàng** trước khi làm, và giữ hồ sơ chứng từ đầy đủ.

Kỹ sư làm cho công ty nước ngoài có RSU/ESOP: hỏi bộ phận HR/legal của công ty về thủ tục tại Việt Nam, nghĩa vụ thuế TNCN khi nhận và khi bán, và cách chuyển tiền về hợp lệ.

### Cổ phiếu thật vs CFD vs token "pre-IPO"
| | Cổ phiếu thật | CFD trên cổ phiếu | Token "pre-IPO" / "tokenized stock" |
|---|---|---|---|
| Bạn sở hữu gì | Cổ phần, đăng ký qua broker/lưu ký | Hợp đồng chênh lệch giá với nhà cung cấp | Thường là token đại diện quyền lợi gián tiếp (qua SPV, hợp đồng) hoặc chỉ theo dõi giá |
| Quyền cổ đông | Có (biểu quyết, cổ tức) | Không | Thường không; công ty phát hành có thể không công nhận |
| Đối tác | Hệ thống lưu ký được quản lý | Nhà cung cấp CFD (rủi ro đối tác) | Nền tảng phát hành token (rủi ro pháp lý, đối tác, thanh khoản) |
| Đòn bẩy | Không (trừ margin) | Thường có | Tuỳ |
| Rủi ro đặc thù | Biến động giá | Bị thanh lý, phí qua đêm | Có thể không quy đổi được thành cổ phiếu khi IPO, lừa đảo |

Một số công ty tư nhân nổi tiếng đã công khai tuyên bố các token mang tên họ **không phải** cổ phần của công ty. Khi thấy lời mời "mua cổ phần trước IPO" qua app, nhóm chat hay token: hỏi pháp nhân nào phát hành, cơ quan nào cấp phép, bạn có tên trong sổ cổ đông không, khi IPO thì nhận được gì.

### Ví dụ đời thực
Một người mua cổ phiếu ngay phút đầu tiên sau IPO của một công ty công nghệ đang nổi, giá mở cửa cao hơn giá IPO 70%. Sáu tháng sau, hết lock-up, doanh thu tăng chậm hơn kỳ vọng, giá về dưới giá IPO. Người mua ở giá IPO vẫn lỗ ít; người mua đuổi ở giá mở cửa lỗ hơn 40%. Đọc S-1 phần Risk Factors và lịch lock-up trước khi mua có thể giúp tránh quyết định dựa trên cảm xúc.

> Lưu ý: nội dung giáo dục, không phải khuyến nghị đầu tư.`,
  check: [
    {
      q: 'Khi hết thời gian lock-up của một cổ phiếu mới IPO, điều gì thường đáng lo ngại?',
      options: [
        'Lượng cổ phiếu cổ đông nội bộ được phép bán tăng mạnh, có thể gây áp lực giá',
        'Công ty phải trả lại tiền IPO',
        'Cổ phiếu bị huỷ niêm yết',
        'Nhà đầu tư cá nhân không được bán nữa',
      ],
      answer: 0,
      explain: '**Đáp án A.** Lock-up hạn chế cổ đông trước IPO bán; khi hết hạn, cung tăng. B, C, D không phải cơ chế của lock-up: công ty không trả lại tiền, cổ phiếu không bị huỷ niêm yết và nhà đầu tư thường vẫn giao dịch bình thường.',
    },
    {
      q: 'Bạn mua một "token pre-IPO" của một công ty tư nhân trên một nền tảng crypto. Rủi ro lớn nhất là gì?',
      options: [
        'Token chắc chắn được đổi thành cổ phiếu thật khi IPO',
        'Bạn có thể không có quyền cổ đông nào và công ty không công nhận token',
        'Token được SEC bảo hiểm',
        'Không có rủi ro vì có blockchain',
      ],
      answer: 1,
      explain: '**Đáp án B.** Token thường chỉ là quyền lợi gián tiếp hoặc theo dõi giá, phụ thuộc vào nền tảng phát hành. A không có gì đảm bảo. C sai: SEC không bảo hiểm khoản đầu tư. D sai: blockchain ghi nhận giao dịch, không tạo ra quyền pháp lý với công ty.',
    },
    {
      q: 'Cá nhân cư trú tại Việt Nam muốn chuyển tiền ra nước ngoài mua cổ phiếu Mỹ. Bước đầu tiên hợp lý nhất?',
      options: [
        'Chuyển qua người quen ở nước ngoài để nhanh',
        'Mua USDT rồi nạp vào broker',
        'Tìm hiểu quy định quản lý ngoại hối hiện hành và hỏi ngân hàng hoặc luật sư về kênh hợp lệ',
        'Không cần quan tâm vì chỉ là khoản nhỏ',
      ],
      answer: 2,
      explain: '**Đáp án C.** Chuyển tiền đầu tư ra nước ngoài chịu quy định ngoại hối; cần kênh hợp lệ và hồ sơ thuế. A và B có thể vi phạm quy định, rủi ro mất tiền và khó chứng minh nguồn gốc khi chuyển về. D sai vì quy định không miễn trừ theo quy mô.',
    },
  ],
  tags: ['IPO', 'S-1', 'lock-up', 'ngoại hối', 'CFD', 'tokenized stock'],
},
{
  id: 'inv-08', order: 8, level: 'advanced', minutes: 25,
  title: 'Phái sinh, đòn bẩy, CFD, margin — vì sao người mới thua lỗ và cách nhận diện lừa đảo',
  goals: [
    'Hiểu đòn bẩy khuếch đại cả lãi lẫn lỗ và cơ chế call margin/force sell',
    'Biết các sản phẩm phái sinh hợp pháp ở Việt Nam ở mức khái niệm',
    'Nhận diện dấu hiệu lừa đảo đầu tư phổ biến',
  ],
  body: `**Tóm tắt:** Đòn bẩy (margin, hợp đồng tương lai, CFD) khuếch đại cả lãi lẫn lỗ, thêm chi phí lãi vay và rủi ro bị bán giải chấp đúng lúc tệ nhất. Phần lớn người mới thua lỗ vì giao dịch quá thường xuyên với đòn bẩy, không có quy tắc cắt lỗ và đánh giá thấp chi phí. Lừa đảo đầu tư thường hứa lợi nhuận cao, ổn định, "không rủi ro" và giục bạn nạp tiền nhanh.

### Đòn bẩy làm gì với kết quả
~~~text
Vốn tự có 100 triệu, vay margin thêm 100 triệu (tỷ lệ 1:1), mua 200 triệu cổ phiếu
Giá +10% → tài sản 220, trả nợ 100 → còn 120  (lãi 20% vốn, trước lãi vay)
Giá −10% → tài sản 180, trả nợ 100 → còn  80  (lỗ 20% vốn)
Giá −30% → tài sản 140, trả nợ 100 → còn  40  (lỗ 60% vốn) — trước đó đã có thể bị call margin
~~~

Lãi vay tính theo ngày bất kể giá lên hay xuống. Đòn bẩy càng cao, biên an toàn trước khi bị thanh lý càng mỏng.

### Margin ở Việt Nam
- Công ty chứng khoán cho vay theo danh mục cổ phiếu được phép ký quỹ; tỷ lệ ký quỹ ban đầu tối thiểu do UBCKNN quy định (lâu nay ở mức cho vay tối đa khoảng 50% giá trị) và mỗi công ty có tỷ lệ riêng theo từng mã — kiểm tra hợp đồng.
- Khi tỷ lệ ký quỹ duy trì giảm dưới ngưỡng: **call margin** (yêu cầu nộp thêm tiền/bán bớt). Không đáp ứng → **force sell** (công ty tự bán).
- Khi thị trường giảm mạnh, nhiều tài khoản bị force sell cùng lúc tạo vòng xoáy bán tháo; cổ phiếu giảm sàn nhiều phiên có thể khiến tài khoản âm (nợ lớn hơn tài sản).

### Phái sinh ở Việt Nam (khái niệm)
- **Hợp đồng tương lai chỉ số** (ví dụ chỉ số VN30) và hợp đồng tương lai trái phiếu chính phủ giao dịch trên HNX; ký quỹ ban đầu theo tỷ lệ do VSDC quy định, lãi/lỗ được thanh toán hằng ngày (mark-to-market), có ngày đáo hạn. Giao dịch được trong ngày (T+0), nên rất dễ giao dịch quá mức.
- **Chứng quyền có bảo đảm (CW)** niêm yết trên HOSE: quyền mua cổ phiếu cơ sở ở giá thực hiện, có thời hạn, giá trị thời gian giảm dần — về 0 nếu hết hạn mà không có lãi.
- Phái sinh có vai trò phòng ngừa rủi ro cho tổ chức; với cá nhân mới, chủ yếu là công cụ đầu cơ.

### CFD và forex qua sàn nước ngoài
- CFD là hợp đồng chênh lệch giá với nhà cung cấp, thường đòn bẩy cao. Tại các thị trường quản lý chặt (ví dụ EU, Anh), nhà cung cấp phải công bố tỷ lệ tài khoản cá nhân thua lỗ, thường nằm trong khoảng **70–80% hoặc hơn**.
- Tại Việt Nam, nhiều "sàn forex/CFD" quảng cáo trên mạng xã hội **không được cơ quan quản lý Việt Nam cấp phép** cho cá nhân; nhiều vụ việc là lừa đảo (sàn tự điều khiển giá, không cho rút tiền). Kiểm tra danh sách tổ chức được cấp phép trên website UBCKNN và Ngân hàng Nhà nước.

### Vì sao người mới thua lỗ
- Đòn bẩy cao + không cắt lỗ → một lần sai xoá sạch nhiều lần đúng.
- Giao dịch quá nhiều: phí, thuế và chênh lệch giá cộng dồn.
- Thiên kiến tự tin quá mức sau vài lần thắng; "gỡ" sau thua lỗ bằng cách tăng khối lượng.
- Không hiểu sản phẩm: giá trị thời gian của chứng quyền, cơ chế thanh toán hằng ngày của hợp đồng tương lai.

### Nhận diện lừa đảo đầu tư
| Dấu hiệu | Ví dụ lời mời |
|---|---|
| Cam kết lợi nhuận cao, cố định | "Lãi 2–5% mỗi tuần, không rủi ro" |
| Áp lực thời gian | "Chỉ còn 3 suất, nạp trong hôm nay" |
| Kênh không chính thống | Nhóm Telegram/Zalo, "chuyên gia" nhắn tin trước, "trợ lý" xinh đẹp |
| Rút tiền khó | Phải nộp thêm "phí", "thuế" mới rút được |
| Thưởng giới thiệu nhiều tầng | Mô hình đa cấp, lãi trả bằng tiền người sau |
| Dùng tên tổ chức uy tín | Mạo danh công ty chứng khoán, ngân hàng, người nổi tiếng |
| Đòi quyền truy cập | Xin mật khẩu, mã OTP, cài app điều khiển từ xa |

Quy tắc: **lợi nhuận cao và ổn định, không rủi ro** là mâu thuẫn. Không bao giờ đưa OTP; xác minh tổ chức qua kênh chính thức (website, hotline đã biết), không qua đường link người lạ gửi. Nếu bị lừa: dừng chuyển tiền, lưu bằng chứng, báo ngân hàng và cơ quan công an.

### Ví dụ đời thực
Một nhóm chat "đầu tư chứng khoán quốc tế" cho thành viên lãi ảo 20% trong hai tuần đầu, cho rút thử 2 triệu thành công. Nạn nhân nạp tiếp 300 triệu, khi muốn rút thì được yêu cầu nộp 15% "thuế thu nhập" trước. Nộp xong vẫn không rút được, nhóm biến mất. Tất cả dấu hiệu đều có trong bảng trên.

> Lưu ý: nội dung giáo dục, không phải khuyến nghị đầu tư.`,
  check: [
    {
      q: 'Vốn 100 triệu, vay margin 100 triệu, mua 200 triệu cổ phiếu. Giá giảm 20% (bỏ qua lãi vay, phí). Vốn tự có còn bao nhiêu?',
      options: ['60 triệu', '80 triệu', '40 triệu', '20 triệu'],
      answer: 0,
      explain: '**Đáp án A.** Tài sản còn 160 triệu, trừ nợ 100 triệu = 60 triệu, tức lỗ 40% vốn. B là kết quả khi không dùng đòn bẩy. C ứng với giá giảm 30%. D ứng với giá giảm 40%.',
    },
    {
      q: 'Dấu hiệu nào KHÔNG điển hình của lừa đảo đầu tư?',
      options: [
        'Cam kết lãi cố định 3%/tuần',
        'Yêu cầu nộp "phí" trước khi được rút tiền',
        'Công bố bản cáo bạch, được cơ quan quản lý cấp phép và nói rõ có thể lỗ vốn',
        'Liên tục giục nạp tiền trong ngày',
      ],
      answer: 2,
      explain: '**Đáp án C.** Sản phẩm hợp pháp công bố thông tin, có giấy phép và cảnh báo rủi ro (vẫn cần tự kiểm tra giấy phép qua kênh chính thức). A, B, D đều là dấu hiệu kinh điển của lừa đảo: lợi nhuận cao cố định, chặn rút tiền và áp lực thời gian.',
    },
  ],
  tags: ['margin', 'phái sinh', 'CFD', 'lừa đảo'],
},
{
  id: 'inv-09', order: 9, level: 'intermediate', minutes: 20,
  title: 'Tâm lý & quy trình: thiên kiến, nhật ký đầu tư, checklist trước khi mua',
  goals: [
    'Nhận diện các thiên kiến phổ biến: FOMO, sợ lỗ, neo giá, xác nhận, tự tin quá mức',
    'Viết nhật ký đầu tư theo mẫu: luận điểm, rủi ro, điều kiện sai, quyết định',
    'Dùng checklist trước khi mua để làm chậm quyết định cảm xúc',
  ],
  body: `**Tóm tắt:** Sai lầm lớn nhất của nhà đầu tư cá nhân thường là hành vi, không phải thiếu thông tin. Một quy trình viết ra giấy — luận điểm, rủi ro, điều kiện để biết mình sai, kích thước vị thế — giúp tách quyết định khỏi cảm xúc và cho phép học từ sai lầm.

### Các thiên kiến thường gặp
| Thiên kiến | Biểu hiện | Cách giảm |
|---|---|---|
| FOMO | Mua vì "ai cũng đang lãi", giá đã tăng mạnh | Quy tắc chờ 48 giờ, đọc checklist |
| Sợ lỗ (loss aversion) | Giữ cổ phiếu lỗ quá lâu, bán cổ phiếu lãi quá sớm | Đặt điều kiện thoát trước khi mua |
| Neo giá (anchoring) | "Giá từng 50.000 nên 30.000 là rẻ" | Định giá theo kinh doanh hiện tại, không theo giá cũ |
| Thiên kiến xác nhận | Chỉ đọc tin ủng hộ quyết định | Bắt buộc viết luận điểm phản biện |
| Tự tin quá mức | Giao dịch nhiều sau vài lần thắng | Ghi lại tỷ lệ đúng thật trong nhật ký |
| Hiệu ứng đám đông | Theo nhóm chat, "room" khuyến nghị | Chỉ hành động theo kế hoạch đã viết |
| Kế toán tinh thần | Coi tiền lãi là "tiền chùa" để mạo hiểm | Mọi đồng tiền đều là tiền của bạn |
| Thiên kiến gần đây | Ngoại suy 6 tháng gần nhất ra mãi mãi | Xem dữ liệu nhiều chu kỳ |

Nghiên cứu tài chính hành vi (Kahneman và Tversky với lý thuyết triển vọng) cho thấy nỗi đau mất một khoản tiền lớn hơn niềm vui được cùng khoản đó — vì thế ta hay "gồng lỗ".

### Nhật ký đầu tư
Mỗi quyết định (mua, bán, không làm gì) ghi một mục:

~~~text
Ngày: 2026-03-10            Mã/Chủ đề: (tên)
Luận điểm: vì sao kỳ vọng giá trị tăng, trong bao lâu
Bằng chứng: số liệu nào ủng hộ (nguồn gốc: BCTC quý …)
Rủi ro: 3 điều có thể làm luận điểm sai
Điều kiện thoát: nếu X xảy ra thì bán, bất kể giá
Kích thước: bao nhiêu % danh mục, lỗ tối đa chấp nhận
Cảm xúc lúc quyết định: bình tĩnh / hào hứng / lo sợ
Kết quả sau 6–12 tháng: đúng/sai vì lý do gì
~~~

Giá trị nằm ở phần **xem lại**: bạn sẽ thấy mình thường sai ở đâu (mua đuổi? cắt lỗ muộn?). Dùng tab **Nhật ký** trong mục này để ghi.

### Checklist trước khi mua
1. Tôi có hiểu doanh nghiệp/sản phẩm này kiếm tiền thế nào, giải thích được trong 3 câu?
2. Quỹ dự phòng và nợ lãi cao đã ổn chưa?
3. Khoản này chiếm bao nhiêu % danh mục? Nếu về 0 thì sao?
4. Tôi biết điều kiện nào thì bán (cả khi đúng lẫn khi sai)?
5. Tôi đã đọc nguồn gốc (báo cáo tài chính, bản cáo bạch), không chỉ tóm tắt trên mạng?
6. Ai đang bán cho tôi, và họ được lợi gì?
7. Nếu giá giảm 30% ngày mai, tôi sẽ làm gì?
8. Quyết định này có nằm trong chính sách đầu tư tôi đã viết?

Không qua được câu 1, 3, 4 → không mua.

### Quy trình đơn giản
- Ra quyết định vào thời điểm cố định (ví dụ cuối tuần), không trong giờ giao dịch.
- Tắt thông báo giá; xem danh mục theo tuần hoặc tháng.
- Đánh giá quyết định theo **quy trình**, không chỉ theo kết quả: quyết định tốt vẫn có thể ra kết quả xấu do may rủi.

### Ví dụ đời thực
Một kỹ sư xem lại 20 mục nhật ký sau một năm và thấy 7 lần mua đuổi sau khi cổ phiếu tăng hơn 20% trong một tháng, trong đó 6 lần lỗ. Anh thêm quy tắc "không mua cổ phiếu vừa tăng hơn 20% trong 20 phiên nếu chưa đợi 1 tuần". Năm sau số giao dịch giảm một nửa, chi phí giao dịch giảm và kết quả ổn định hơn.

> Lưu ý: nội dung giáo dục, không phải khuyến nghị đầu tư.`,
  check: [
    {
      q: 'Bạn giữ một cổ phiếu đang lỗ 40% và nghĩ "chưa bán thì chưa lỗ". Đây là biểu hiện của thiên kiến nào?',
      options: ['FOMO', 'Tự tin quá mức', 'Thiên kiến gần đây', 'Sợ lỗ (loss aversion)'],
      answer: 3,
      explain: '**Đáp án D.** Không muốn hiện thực hoá khoản lỗ là biểu hiện điển hình của sợ lỗ. A là mua vì sợ bỏ lỡ. B là đánh giá quá cao khả năng của mình. C là ngoại suy xu hướng gần nhất.',
    },
    {
      q: 'Phần nào trong nhật ký đầu tư giúp chống thiên kiến xác nhận hiệu quả nhất?',
      options: ['Ghi giá mua', 'Ghi 3 rủi ro và điều kiện để biết mình sai', 'Ghi số lượng cổ phiếu', 'Ghi tên người giới thiệu'],
      answer: 1,
      explain: '**Đáp án B.** Buộc bạn tìm bằng chứng phản bác và đặt trước tiêu chí sai. A, C là dữ liệu giao dịch cần thiết nhưng không chống thiên kiến. D có ích để đánh giá nguồn tin nhưng không thay được việc tự phản biện.',
    },
  ],
  tags: ['tâm lý', 'thiên kiến', 'nhật ký', 'checklist'],
},
{
  id: 'inv-10', order: 10, level: 'intermediate', minutes: 20,
  title: 'Kế hoạch dài hạn cho kỹ sư phần mềm: mục tiêu, thời gian, khẩu vị rủi ro',
  goals: [
    'Chia mục tiêu tài chính theo thời gian và gán kênh phù hợp',
    'Đánh giá khẩu vị rủi ro thật (khả năng và ý muốn chịu rủi ro)',
    'Xem "vốn con người" (kỹ năng, thu nhập tương lai) như một tài sản và bảo vệ nó',
  ],
  body: `**Tóm tắt:** Kế hoạch dài hạn bắt đầu từ mục tiêu có thời hạn: tiền cần trong vòng 3 năm không nên ở tài sản biến động, tiền cho 10–20 năm có thể chịu biến động để đổi lấy tăng trưởng. Với kỹ sư, tài sản lớn nhất những năm đầu là năng lực kiếm tiền — đầu tư vào kỹ năng và bảo vệ thu nhập thường mang lại nhiều hơn việc tối ưu vài phần trăm lợi suất.

### Chia mục tiêu theo "xô" thời gian
| Xô | Thời gian | Ví dụ | Kênh phù hợp (minh hoạ) |
|---|---|---|---|
| Ngắn | dưới 3 năm | Quỹ dự phòng, cưới, xe, học phí năm tới | Tiền gửi, quỹ thị trường tiền tệ/trái phiếu ngắn hạn |
| Trung | 3–7 năm | Đặt cọc nhà, chuyển việc, nghỉ dài hạn | Hỗn hợp, tỷ trọng cổ phiếu vừa phải |
| Dài | trên 7 năm | Hưu trí, tự do tài chính, học cho con | Tỷ trọng cổ phiếu cao hơn, DCA, tái cân bằng |

Mỗi mục tiêu ghi: số tiền (theo giá hiện tại), thời điểm, mức linh hoạt (có thể lùi không?), số tiền góp mỗi tháng cần thiết (dùng tab Công cụ, nhớ tính lạm phát).

### Khẩu vị rủi ro: khả năng và ý muốn
- **Khả năng chịu rủi ro**: thu nhập ổn định, quỹ dự phòng, người phụ thuộc, thời gian đến mục tiêu. Kỹ sư thu nhập cao, độc thân, thời gian dài → khả năng cao.
- **Ý muốn chịu rủi ro**: bạn phản ứng thế nào khi danh mục giảm 30%? Nếu sẽ mất ngủ và bán tháo, ý muốn thấp — kế hoạch phải tính tới điều đó, vì một kế hoạch "tối ưu" mà bạn bỏ giữa chừng thì kém hơn kế hoạch vừa phải bạn giữ được 20 năm.
- Dùng con số thấp hơn trong hai cái để chọn phân bổ.

### Vốn con người
Thu nhập tương lai của bạn là một "tài sản" lớn và tương đối giống trái phiếu nếu công việc ổn định. Nhưng thu nhập ngành công nghệ gắn với chu kỳ ngành — layoff thường xảy ra cùng lúc thị trường cổ phiếu công nghệ giảm. Hệ quả:
- Không nên dồn quá nhiều vào cổ phiếu của chính công ty bạn làm hoặc cùng ngành (RSU/ESOP tích tụ là rủi ro tập trung kép).
- Đầu tư vào kỹ năng (chứng chỉ, tiếng Anh, chuyên môn sâu) có lợi suất kỳ vọng rất cao ở giai đoạn đầu sự nghiệp.
- Bảo vệ thu nhập: sức khoẻ, bảo hiểm phù hợp, quỹ dự phòng dày hơn.

### Lộ trình gợi ý theo giai đoạn (minh hoạ)
1. **0–2 năm đi làm**: ghi chép chi tiêu, quỹ dự phòng 3–6 tháng, không nợ tiêu dùng, bắt đầu DCA nhỏ để học.
2. **2–5 năm**: tăng tỷ lệ tiết kiệm khi lương tăng (không tăng chi tiêu tương ứng), viết chính sách đầu tư, mục tiêu trung hạn.
3. **5–10 năm**: mục tiêu nhà ở, con cái; xem lại bảo hiểm; tái cân bằng hằng năm; tránh rủi ro tập trung.
4. **Mọi giai đoạn**: xem lại kế hoạch mỗi năm hoặc khi có thay đổi lớn (cưới, con, chuyển việc, ra nước ngoài).

### Tự do tài chính: một cách ước lượng
Một quy tắc phổ biến từ nghiên cứu ở Mỹ là "quy tắc 4%": rút 4%/năm từ danh mục cân bằng có xác suất cao kéo dài 30 năm trong dữ liệu lịch sử Mỹ. Quy tắc này dựa trên dữ liệu và giả định thị trường Mỹ; áp dụng ở Việt Nam (lạm phát, lợi suất, tuổi thọ khác) nên dùng tỷ lệ rút thận trọng hơn và chỉ coi là ước lượng thô. Ví dụ: chi tiêu 300 triệu/năm, rút 3,5% → cần khoảng 8,6 tỷ (giá hiện tại).

### Pitfall
- Kế hoạch quá chi tiết nhưng không làm; kế hoạch đơn giản tự động hoá tốt hơn.
- Lifestyle creep: lương tăng 30%, chi tiêu tăng 30%.
- Mua nhà vượt khả năng trả nợ, mất quỹ dự phòng.

### Ví dụ đời thực
Hai kỹ sư cùng lương. Người A tăng chi tiêu theo lương; người B giữ chi tiêu cố định, mỗi lần tăng lương thì chuyển một nửa phần tăng vào DCA. Sau 8 năm, B có một danh mục đủ để chủ động nghỉ 1 năm học thạc sĩ khi bị layoff; A phải nhận việc đầu tiên tìm được với mức lương thấp hơn.

> Lưu ý: nội dung giáo dục, không phải khuyến nghị đầu tư.`,
  check: [
    {
      q: 'Bạn cần 500 triệu để đặt cọc mua nhà sau 18 tháng. Kênh nào phù hợp nhất cho số tiền này?',
      options: ['Cổ phiếu tăng trưởng', 'Crypto để tăng nhanh', 'Hợp đồng tương lai chỉ số', 'Tiền gửi hoặc quỹ trái phiếu ngắn hạn ít biến động'],
      answer: 3,
      explain: '**Đáp án D.** Mục tiêu ngắn hạn, số tiền và thời điểm cố định → ưu tiên bảo toàn vốn. A có thể giảm 30% đúng lúc cần tiền. B và C biến động rất mạnh, có thể mất phần lớn vốn.',
    },
    {
      q: 'Vì sao kỹ sư nhận nhiều RSU của công ty mình nên cân nhắc đa dạng hoá?',
      options: [
        'Vì RSU không có giá trị',
        'Vì thu nhập và tài sản cùng phụ thuộc vào một công ty/ngành — rủi ro tập trung kép',
        'Vì luật bắt buộc bán ngay',
        'Vì cổ phiếu công ty luôn giảm sau khi nhân viên nhận',
      ],
      answer: 1,
      explain: '**Đáp án B.** Nếu công ty gặp khó, bạn có thể mất việc và tài sản cùng lúc. A sai: RSU có giá trị. C sai: không có quy định chung như vậy (có thể có khoảng thời gian cấm giao dịch nội bộ). D là khái quát sai.',
    },
  ],
  tags: ['kế hoạch', 'khẩu vị rủi ro', 'vốn con người', 'FIRE'],
}
);
