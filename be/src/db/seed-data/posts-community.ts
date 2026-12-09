import type { PostData } from './types.js';

export const COMMUNITY_POST_DATA: PostData[] = [
  {
    title: 'Bánh chiffon vừa ra lò cao đẹp, úp ngược 10 phút thì xẹp hẳn một nửa',
    content:
      'Mình làm chiffon lá dứa khuôn 20cm, lúc trong lò bánh nở lên tận miệng khuôn, mặt nứt đều rất đẹp. Mình nướng 160 độ trong 45 phút rồi lấy ra úp ngược ngay. Vậy mà khoảng 10 phút sau bánh co lại, phần đáy bị lõm vào và có một lớp ướt ướt dính khuôn. Khuôn mình là khuôn nhôm không chống dính, không bôi dầu. Mọi người cho mình hỏi lỗi do nướng chưa chín hay do đánh trứng chưa tới ạ?',
    tags: ['chiffon', 'hoi-dap', 'banh-bong-lan'],
    kind: 'question',
    comments: [
      [
        'Đáy lõm và có lớp ướt thì 80% là do lòng đỏ trộn chưa đều hoặc bột bị lắng xuống đáy khi trộn với lòng trắng. Bạn trộn kiểu gì, dùng phới lồng hay spatula?',
        [
          '@author: Mình dùng spatula, trộn 3 lần, lần cuối đổ hết lòng trắng vào. Chắc lần cuối trộn hơi lâu nên bị vỡ bọt.',
          'Đúng rồi, lần cuối đổ ngược phần bột lòng đỏ vào âu lòng trắng rồi vét nhẹ từ đáy lên, khoảng 15–20 lần là đủ.',
        ],
      ],
      'Lò mỗi nhà mỗi khác, 160 độ 45 phút với khuôn 20cm có thể vẫn hơi non. Bạn thử thêm 5–8 phút, ấn nhẹ mặt bánh thấy đàn hồi ngay mới lấy ra.',
      'Mình từng bị y chang, sau mua nhiệt kế lò mới biết lò mình chỉ lên 145 độ dù vặn 160. Nên đo thử trước khi đổi công thức.',
      'Lòng trắng đánh tới chóp cong thôi nhé, đánh quá cứng thì bánh nở mạnh trong lò rồi co lại cũng nhiều.',
      'Nhớ gõ khuôn xuống bàn một cái thật mạnh ngay khi ra lò rồi mới úp ngược, giúp hơi nóng thoát ra và đỡ co.',
    ],
  },
  {
    title: 'Làm nóng lò đúng cách: đừng tin cái đèn báo nhiệt',
    content:
      'Hồi mới tập mình cứ thấy đèn lò tắt là cho bánh vào, kết quả bánh lúc nào cũng nở kém và lâu chín. Sau này mới biết đèn tắt chỉ có nghĩa là không khí gần cảm biến đạt nhiệt, còn thành lò và khay vẫn còn nguội. Mình chia sẻ cách mình làm bây giờ:\n- Lò 25–35L: làm nóng ít nhất 15 phút, lò lớn hơn thì 20 phút.\n- Để sẵn khay nướng hoặc một viên đá nướng trong lò để giữ nhiệt.\n- Đặt nhiệt cao hơn công thức 10–15 độ khi làm nóng, cho bánh vào rồi mới hạ về đúng nhiệt.\n- Mở cửa lò thật nhanh, mỗi lần mở là mất 20–30 độ.\nTừ hồi làm vậy bánh mì và su kem nhà mình nở đẹp hơn hẳn.',
    tags: ['meo-lam-banh', 'lo-nuong', 'co-ban'],
    kind: 'tip',
    comments: [
      'Mẹo đặt nhiệt cao hơn rồi hạ xuống hay quá, đặc biệt với su kem cần cú sốc nhiệt ban đầu.',
      'Lò mini 18L thì có cần làm nóng lâu vậy không bạn?',
      'Mình để một viên gạch nung sạch trong lò, giữ nhiệt cực tốt mà rẻ.',
      'Cảm ơn bạn, giờ mới hiểu sao bánh mì mình vỏ cứ nhạt màu.',
    ],
  },
  {
    title: 'Bánh sinh nhật khủng long cho bé Su tròn 5 tuổi',
    content:
      'Cuối tuần rồi con trai mình tròn 5 tuổi, bé mê khủng long nên mình thức tới 1 giờ sáng để hoàn thành chiếc bánh này. Cốt bánh là bông lan cam 3 tầng, nhân kem phô mai và mứt dâu nhà làm. Phủ ngoài là kem bơ Thụy Sĩ màu xanh lá, rồi mình nặn mấy con khủng long bằng fondant, con nào cũng hơi méo nhưng bé vẫn khen đẹp. Núi lửa trên đỉnh là bánh quy chocolate vụn với kem màu cam. Lúc bé thổi nến và reo lên là mình quên hết mệt luôn.',
    tags: ['banh-sinh-nhat', 'fondant', 'banh-kem'],
    kind: 'showoff',
    comments: [
      'Con khủng long cổ dài dễ thương xỉu, méo đâu mà méo!',
      [
        'Kem bơ Thụy Sĩ mà màu xanh đều vậy là giỏi lắm, bạn dùng màu gel hay màu nước?',
        ['@author: Màu gel bạn ơi, mình pha một chút xíu vàng chanh vào xanh lá cho ra tông xanh cỏ.'],
      ],
      'Nhìn núi lửa là biết mẹ đầu tư rồi. Chúc bé Su sinh nhật vui vẻ!',
      'Mình cũng định làm bánh khủng long cho con, cho mình hỏi fondant nặn trước mấy ngày thì vẫn đứng được?',
      'Bánh 3 tầng mà cắt ra đều tăm tắp, mặt cắt nhìn ngon quá.',
    ],
  },
  {
    title: 'Khuôn silicon mua ở Bếp Bánh Supply: dùng 2 tháng thấy thế nào',
    content:
      'Mình mua bộ khuôn silicon 12 ô hình tròn ở Bếp Bánh Supply để làm muffin và bánh bông lan mini. Khuôn dày, cầm chắc tay, không có mùi nhựa như mấy loại rẻ mình từng mua. Bánh ra khuôn rất dễ, chỉ cần để nguội 10 phút là lật ra sạch sẽ. Điểm trừ là khuôn mềm nên lúc đổ bột phải đặt lên khay trước, nếu không bê vào lò rất dễ đổ. Bánh nướng bằng khuôn silicon cũng lên màu nhạt hơn khuôn kim loại một chút, mình phải tăng thêm 5 phút. Shop đóng gói cẩn thận, giao trong 2 ngày. Nhìn chung đáng tiền.',
    tags: ['review', 'dung-cu', 'khuon-banh'],
    kind: 'review',
    comments: [
      'Đúng là khuôn silicon thì bánh lên màu nhạt, mình hay đặt khuôn lên khay sắt đã làm nóng sẵn là đỡ hơn.',
      'Bếp Bánh Supply mình mua spatula với phới lồng rồi, đồ ổn mà giá hợp lý.',
      'Khuôn này dùng cho nồi chiên không dầu được không bạn?',
      'Cảm ơn review chi tiết, đang phân vân giữa khuôn silicon và khuôn chống dính.',
    ],
  },
  {
    title: 'Bỏ việc kế toán 8 năm để mở tiệm bánh 12 mét vuông',
    content:
      'Năm ngoái mình quyết định nghỉ công việc kế toán sau 8 năm, ai nghe cũng bảo mình liều. Thật ra mình đã làm bánh nhận đơn online được 3 năm, mỗi tối sau giờ làm và cả cuối tuần. Đến lúc đơn nhiều tới mức phải từ chối khách thì mình biết đã đến lúc. Tiệm của mình chỉ 12 mét vuông, một lò đối lưu, một tủ mát và một quầy nhỏ. Tháng đầu tiên doanh thu chỉ đủ trả mặt bằng, có hôm ngồi cả buổi không ai ghé. Giờ đã sang tháng thứ 10, có khách quen sáng nào cũng ghé lấy bánh mì hoa cúc. Mệt hơn đi làm văn phòng nhiều, nhưng mỗi sáng thức dậy mình thấy háo hức chứ không còn sợ thứ Hai nữa.',
    tags: ['cau-chuyen', 'kinh-doanh', 'tiem-banh'],
    kind: 'story',
    comments: [
      'Đọc mà nổi da gà, mình cũng đang làm văn phòng và ấp ủ mở tiệm. Cảm ơn bạn đã truyền động lực.',
      [
        'Bạn có lời khuyên gì cho người muốn chuyển từ bán online sang mở tiệm không?',
        [
          '@author: Tính kỹ chi phí cố định trước, mình dự trù đủ tiền mặt bằng 6 tháng mà không cần lời. Và đừng làm quá nhiều loại bánh lúc đầu, tập trung 5–6 món bán chạy nhất.',
        ],
      ],
      'Kế toán mở tiệm bánh thì sổ sách chắc chuẩn chỉnh lắm haha.',
      '10 tháng mà có khách quen sáng nào cũng ghé là thành công rồi đó bạn.',
      'Chúc tiệm ngày càng đông khách, có dịp ghé mình sẽ mua thử bánh mì hoa cúc.',
    ],
  },
  {
    title: 'Lò nướng 30L hay 45L cho gia đình 4 người, hay làm bánh mì?',
    content:
      'Nhà mình 4 người, mình mới bắt đầu làm bánh được 3 tháng bằng lò mini 18L mượn của chị gái. Giờ muốn sắm lò riêng nhưng đang phân vân giữa 30L và 45L. Mình chủ yếu làm bánh mì gối, bánh bông lan và thỉnh thoảng nướng gà. Bếp chung cư hơi chật, ngân sách khoảng 3–4 triệu. Lò 45L có tốn điện hơn nhiều không, và có cần chức năng đối lưu không ạ?',
    tags: ['hoi-dap', 'lo-nuong', 'dung-cu'],
    kind: 'question',
    comments: [
      'Làm bánh mì gối thì nên lấy từ 40L trở lên, lò 30L khuôn bánh mì gối nở cao sát thanh nhiệt trên rất dễ cháy mặt.',
      'Mình dùng lò 45L có đối lưu, mỗi lần nướng 40 phút điện tăng không đáng kể đâu bạn. Quan trọng là lò có chỉnh nhiệt trên dưới riêng.',
      'Đo kích thước chỗ đặt trước nhé, lò 45L cần chừa 10cm mỗi bên cho thoát nhiệt.',
      'Đối lưu không bắt buộc nhưng có thì nướng 2 khay cùng lúc đều hơn, làm cookie rất tiện.',
      'Tầm 3–4 triệu lò 40–45L có đủ chức năng cơ bản rồi, đừng ham lò nhiều nút mà nhiệt không chuẩn.',
    ],
  },
  {
    title: 'Cân thay vì đong: thay đổi nhỏ khiến bánh mình ổn định hẳn',
    content:
      'Một cốc bột mì có thể nặng từ 110g đến 150g tùy cách bạn múc, chênh nhau gần 40%. Đó là lý do cùng một công thức mà lúc thành công lúc thất bại. Từ khi mua cân điện tử loại 1g, mình chuyển hết công thức sang gram và kết quả ổn định thấy rõ. Vài lưu ý nhỏ:\n- Đặt âu lên cân rồi bấm nút trừ bì trước khi cho nguyên liệu.\n- Trứng cũng nên cân, quả to quả nhỏ chênh nhau cả chục gram.\n- Men, muối, bột nở thì nên dùng cân tiểu ly 0.1g nếu có.\n- Chất lỏng như sữa, nước cũng cân luôn, 1ml nước xấp xỉ 1g.\nMột chiếc cân vài trăm nghìn là khoản đầu tư đáng nhất trong bếp.',
    tags: ['meo-lam-banh', 'co-ban', 'dung-cu'],
    kind: 'tip',
    comments: [
      'Chuẩn luôn, mình làm macaron thì phải cân từng gram, đong là xác định hỏng.',
      'Cân tiểu ly để cân men đúng là cứu tinh, trước mình hay cho dư men nên bánh mì bị chua.',
      [
        'Công thức nước ngoài ghi cup thì bạn quy đổi thế nào?',
        [
          '@author: Bột mì đa dụng mình tính 1 cup khoảng 125g, đường cát 200g, bơ 227g. Nhưng tốt nhất tìm công thức gốc có ghi gram.',
        ],
      ],
      'Mình thêm một ý: thay pin cân thường xuyên, pin yếu cân sẽ báo sai.',
    ],
  },
  {
    title: 'Mẻ bánh mì đầu tiên trong đời, xấu nhưng tự hào',
    content:
      'Sau gần một tháng chỉ đọc và xem video, cuối cùng mình cũng dám nhào mẻ bánh mì đầu tiên. Nhào tay mất gần 25 phút, mỏi rã cả vai, nhưng tới lúc kéo được màng mỏng thì vui như trúng số. Bánh nở hơi lệch, một ổ còn bị nứt hông vì mình khía chưa đủ sâu. Nhưng ruột bánh mềm, xé ra có thớ, cả nhà ăn sạch trong một buổi sáng với trứng ốp la. Lần sau mình sẽ cố khía cho đẹp hơn.',
    tags: ['banh-mi', 'nguoi-moi', 'khoe-banh'],
    kind: 'showoff',
    comments: [
      'Mẻ đầu mà ruột có thớ vậy là giỏi lắm rồi, mình mẻ đầu ra cục gạch.',
      'Nứt hông là do khía nông hoặc ủ lần 2 chưa đủ, lần sau ủ thêm chút là bánh nở đều.',
      'Bạn khía bằng dao gì vậy?',
      'Vui thật sự khi nhìn bánh của chính tay mình nướng. Cố lên bạn!',
    ],
  },
  {
    title: 'Thay bơ bằng dầu ăn trong bông lan được không?',
    content:
      'Nhà mình có người đang kiêng chất béo bão hòa nên mình muốn thử thay bơ bằng dầu trong mấy công thức bánh. Mình biết chiffon vốn dùng dầu rồi, nhưng còn bánh bông lan bơ, muffin, cookie thì sao ạ? Tỉ lệ thay thế là 1:1 hay phải giảm bớt? Mình sợ bánh bị mất mùi thơm và kết cấu khác đi nhiều.',
    tags: ['hoi-dap', 'thay-the-nguyen-lieu', 'banh-bong-lan'],
    kind: 'question',
    comments: [
      'Bơ có khoảng 80% chất béo, còn dầu gần 100%, nên 100g bơ thay bằng khoảng 80g dầu cộng 15–20ml sữa.',
      'Muffin thay dầu thì ngon, thậm chí ẩm hơn và để được lâu hơn. Cookie thì không nên, bánh sẽ chảy và không giòn.',
      [
        'Bông lan bơ (pound cake) thì công đoạn đánh bông bơ với đường là để tạo bọt khí, dùng dầu thì phải đổi cách làm sang đánh bông trứng.',
        ['@author: À ra vậy, thảo nào mình thử thay trực tiếp thì bánh đặc quánh.'],
      ],
      'Dùng dầu không mùi như dầu hướng dương hoặc dầu hạt cải, đừng dùng dầu ô liu nguyên chất vì mùi rất gắt.',
      'Muốn giữ mùi thơm thì thêm chút vani hoặc vỏ cam bào, bù lại được phần nào.',
    ],
  },
  {
    title: 'Bột mì từ Hoa Sen Bakery làm bánh mì rất ổn, chỉ hơi tiếc bao bì',
    content:
      'Mình đặt thử 2kg bột mì số 13 ở Hoa Sen Bakery vì thấy nhiều người khen. Bột mịn, trắng ngà, hút nước tốt hơn loại mình mua ở siêu thị, công thức cũ mình phải tăng thêm khoảng 10ml nước. Bánh mì gối làm ra nở cao, ruột dai mềm và xé được thành sợi. Điểm mình chưa ưng là bao bì chỉ là túi zip trong, không ghi ngày sản xuất rõ ràng, mình phải nhắn hỏi shop. Shop trả lời nhanh và nhiệt tình nên mình vẫn sẽ mua lại, mong shop cải thiện phần nhãn mác.',
    tags: ['review', 'bot-mi', 'banh-mi'],
    kind: 'review',
    comments: [
      'Mình cũng thấy bột Hoa Sen hút nước nhiều, lần đầu làm bột bị khô quá.',
      'Góp ý về nhãn mác rất hợp lý, mong shop đọc được.',
      'Bột số 13 làm bánh mì hoa cúc có ổn không bạn?',
      'Bạn bảo quản bột thế nào khi mở túi zip ra?',
    ],
  },
  {
    title: 'Những buổi chiều nướng bánh bông lan nồi gang với bà ngoại',
    content:
      'Hồi nhỏ nhà bà ngoại không có lò nướng, mỗi lần làm bánh bông lan bà dùng cái nồi gang đen sì đặt trên bếp than. Bà đánh trứng bằng đôi đũa tre, đánh tới mức tay mình nhìn còn thấy mỏi. Rồi bà xếp than hồng lên nắp nồi, cứ một lúc lại mở hé ra xem. Mùi bánh thơm lan ra tận đầu ngõ, đám trẻ con hàng xóm kéo sang ngồi chờ. Bánh của bà mặt hơi cháy, đáy hơi khô, nhưng tới giờ mình vẫn chưa ăn được cái bánh nào ngon như thế. Bây giờ có lò, có máy đánh trứng, mình vẫn hay làm bông lan vào những ngày nhớ bà.',
    tags: ['cau-chuyen', 'ky-niem', 'banh-bong-lan'],
    kind: 'story',
    comments: [
      'Đọc mà nhớ bà nội mình quá, bà cũng làm bánh bằng nồi gang y chang vậy.',
      'Đánh trứng bằng đũa tre thì phải gọi là đỉnh cao công lực luôn.',
      [
        'Bạn có còn giữ cái nồi gang của bà không?',
        [
          '@author: Còn bạn ơi, mẹ mình cất kỹ lắm. Thỉnh thoảng mình vẫn mang ra nấu thử, nhưng chưa dám nướng bánh bằng than.',
        ],
      ],
      'Có những vị bánh ngon vì kỷ niệm chứ không vì công thức.',
    ],
  },
  {
    title: 'Macaron bị nứt mặt và không có chân, mình sai ở đâu?',
    content:
      'Mình làm macaron theo phương pháp Pháp, đã thử 3 mẻ mà mẻ nào cũng nứt mặt, chân không lên hoặc lên lệch một bên. Bột hạnh nhân mình đã rây 2 lần, lòng trắng để nhiệt độ phòng. Mình phơi bánh khoảng 30 phút tới khi chạm tay không dính, nướng 150 độ 14 phút. Bếp mình ở Sài Gòn, độ ẩm khá cao. Có ai từng gặp và khắc phục được chưa ạ?',
    tags: ['macaron', 'hoi-dap', 'banh-phap'],
    kind: 'question',
    comments: [
      'Sài Gòn ẩm thì phơi 30 phút là chưa đủ, mình phải phơi 60–90 phút, hoặc bật quạt nhẹ. Bề mặt phải tạo màng khô hẳn.',
      'Chân lên lệch thường do lò nóng không đều, bạn thử xoay khay giữa chừng hoặc dùng 2 khay chồng lên nhau ở dưới.',
      'Thử chuyển sang phương pháp Ý (đun siro đường), meringue ổn định hơn nhiều với khí hậu nóng ẩm.',
      'Macaronage cũng quan trọng, bột phải chảy thành dải như dung nham và tự liền mặt sau 10 giây.',
      'Gõ khay xuống bàn vài lần sau khi bắt để đuổi bọt khí, bọt khí to cũng gây nứt mặt.',
      'Kiên trì lên bạn, mình mất 8 mẻ mới có mẻ macaron đầu tiên ra hồn.',
    ],
  },
  {
    title: 'Làm bơ nâu trong 10 phút để cookie thơm gấp đôi',
    content:
      'Bơ nâu là bơ được đun tới khi phần đạm sữa chuyển sang màu hạt dẻ, mùi thơm như hạt phỉ rang. Chỉ cần thay bơ thường bằng bơ nâu là cookie, financier hay blondie đều thơm hơn hẳn. Cách làm:\n- Dùng nồi đáy dày, lòng nồi màu sáng để dễ nhìn màu.\n- Cắt bơ thành miếng nhỏ, đun lửa vừa, khuấy liên tục.\n- Bơ sẽ sủi bọt mạnh rồi lắng xuống, đáy xuất hiện những hạt nâu nhỏ.\n- Khi ngửi thấy mùi hạt rang và màu như trà sữa thì nhấc ra, đổ ngay sang bát khác để không bị cháy.\nLưu ý bơ nâu mất khoảng 15–20% lượng nước, công thức cookie nên thêm 1 muỗng canh sữa để bù lại.',
    tags: ['meo-lam-banh', 'bo', 'cookie'],
    kind: 'tip',
    comments: [
      'Lần đầu làm bơ nâu mình để lửa to, quay đi trả lời tin nhắn là cháy đen luôn. Đúng là phải đứng canh.',
      'Mẹo thêm sữa bù nước hay quá, trước giờ cookie bơ nâu của mình hơi khô mà không biết tại sao.',
      [
        'Bơ nâu làm xong để tủ lạnh dùng dần được không bạn?',
        ['@author: Được nhé, để ngăn mát khoảng 1 tuần. Nó sẽ đông lại, khi dùng để nhiệt độ phòng cho mềm là được.'],
      ],
      'Cho thêm chút muối biển rắc lên cookie bơ nâu là hết sảy.',
    ],
  },
  {
    title: 'Bánh Trung Thu nhà làm biếu ông bà nội ngoại',
    content:
      'Năm nay là năm thứ hai mình tự làm bánh Trung Thu thay vì mua. Mình làm 24 cái bánh nướng nhân đậu xanh lá dứa, hạt sen và thập cẩm, thêm 12 cái bánh dẻo nhân khoai môn. Nhân thập cẩm mình tự rang hạt, sên mỡ đường từ hai tuần trước. Bánh nướng để hồi dầu 3 ngày thì vỏ mềm bóng, màu nâu đỏ đúng ý. Ông nội ăn xong khen nhân thập cẩm ít ngọt mà thơm, còn bà ngoại thì mê bánh dẻo khoai môn. Cả nhà ngồi uống trà phá cỗ dưới hiên, ấm áp lắm.',
    tags: ['trung-thu', 'banh-nuong', 'banh-deo'],
    kind: 'showoff',
    comments: [
      'Màu vỏ bánh nướng đẹp như ngoài tiệm luôn, bạn quét mấy lớp trứng vậy?',
      'Tự sên mỡ đường từ 2 tuần trước là chuyên nghiệp rồi đó!',
      'Bánh dẻo khoai môn màu tím nhạt nhìn thích quá.',
      'Hoa văn khuôn sắc nét ghê, bạn dùng khuôn lò xo hay khuôn gỗ?',
      'Bánh nhà làm biếu ông bà là món quà ý nghĩa nhất rồi.',
    ],
  },
  {
    title: 'Bột mì số 8 và số 11 khác nhau thế nào, làm bánh gì thì dùng loại nào?',
    content:
      'Mình đi siêu thị thấy bột mì đánh số 8, số 11, số 13 mà không hiểu lắm. Đọc trên mạng thì người bảo số là độ đạm, người bảo là mã sản phẩm. Mình muốn làm bánh bông lan, bánh quy và bánh bao. Mua một loại đa dụng dùng cho tất cả được không, hay nhất định phải mua riêng từng loại ạ?',
    tags: ['hoi-dap', 'bot-mi', 'co-ban'],
    kind: 'question',
    comments: [
      'Con số đó gần đúng với hàm lượng protein (gluten) trong bột. Số 8 khoảng 8% đạm, hợp làm bông lan, bánh quy. Số 11 là đa dụng, số 13 trở lên cho bánh mì.',
      [
        'Bánh bao thì dùng bột chuyên làm bánh bao hoặc bột số 8 trộn chút tinh bột, mới trắng và xốp mềm.',
        [
          '@author: Vậy số 11 làm bánh bao có được không ạ?',
          'Được nhưng vỏ sẽ dai và hơi ngả vàng, không trắng mịn bằng.',
        ],
      ],
      'Mới bắt đầu thì mua số 11 là linh hoạt nhất. Muốn bông lan mềm hơn thì thay 20% bột bằng bột bắp.',
      'Mẹo nhỏ: tự làm bột cake từ bột số 11 bằng cách lấy 100g bột bỏ ra 15g rồi thay bằng 15g bột bắp, rây 3 lần.',
    ],
  },
  {
    title: 'Set hộp quà matcha của Matcha House Đà Lạt, bột thơm nhưng hơi đắng với mình',
    content:
      'Mình mua hộp bột matcha 100g loại dùng làm bánh của Matcha House Đà Lạt để làm cookie và bánh cuộn. Màu bột xanh tươi, không bị ngả vàng, rây rất mịn. Khi làm bánh cuộn màu xanh lên rất đẹp, giữ được màu sau khi nướng chứ không bị xỉn như loại mình dùng trước. Có điều vị khá đắng chát, phù hợp với ai thích matcha đậm, còn nhà mình có trẻ con thì phải giảm từ 15g xuống 10g. Shop có tư vấn rằng loại này đúng là để làm bánh nên vị đậm hơn loại pha uống. Giá hơi cao so với mặt bằng nhưng chất lượng tương xứng.',
    tags: ['review', 'matcha', 'nguyen-lieu'],
    kind: 'review',
    comments: [
      'Matcha làm bánh mà đắng đậm là chuẩn, vì nướng xong vị nhạt đi nhiều.',
      'Bạn có làm thử kem matcha phủ bánh không, có bị đắng quá không?',
      'Mình dùng của shop này rồi, màu bánh cuộn xanh mướt luôn.',
      'Giá cao nhưng một hộp dùng được nhiều mẻ thì cũng ổn.',
    ],
  },
  {
    title: 'Ủ bột bánh mì trong lò tắt với cốc nước nóng: mẹo cho ngày lạnh',
    content:
      'Mùa đông ở Hà Nội nhiệt độ trong nhà có khi chỉ 15 độ, bột bánh mì ủ 3 tiếng vẫn chưa nở gấp đôi. Mình dùng cách này cả mùa đông năm ngoái:\n- Đặt âu bột vào lò, lò tắt hoàn toàn.\n- Để một cốc nước sôi vừa đun ở góc lò, đóng cửa lại.\n- Cứ 30–40 phút thay cốc nước nóng mới.\n- Nhiệt độ trong lò sẽ khoảng 28–32 độ, độ ẩm cao nên mặt bột không bị khô.\nNhớ lấy âu bột và cốc nước ra trước khi làm nóng lò để nướng nhé, mình từng quên và phải ngồi đợi lò nguội lại.',
    tags: ['meo-lam-banh', 'banh-mi', 'u-bot'],
    kind: 'tip',
    comments: [
      'Mình hay bật đèn lò thôi cũng ấm được khoảng 28 độ, kết hợp cốc nước nóng thì càng tốt.',
      'Cảm ơn bạn, Hà Nội mấy hôm nay lạnh quá bột không chịu nở.',
      [
        'Có cần đậy âu bột lại không hay để hở?',
        ['@author: Vẫn đậy màng bọc hoặc khăn ẩm nhé, cốc nước chỉ giúp tăng độ ẩm xung quanh thôi.'],
      ],
      'Câu cuối đúng là kinh nghiệm xương máu haha.',
    ],
  },
  {
    title: 'Lần đầu nhận đơn bánh kem 20 cái cho công ty, mình đã suýt khóc',
    content:
      'Tháng trước một chị đồng nghiệp cũ đặt mình 20 bánh kem bento cho sự kiện nội bộ công ty. Đó là đơn lớn nhất từ trước tới giờ, mà mình chỉ có một lò 38L và một tủ lạnh gia đình. Mình chia ra nướng cốt từ tối hôm trước, 3 mẻ, rồi thức tới 3 giờ sáng để phủ kem và viết chữ. Tủ lạnh không đủ chỗ, mình phải nhờ nhà hàng xóm cất giúp 8 hộp. Sáng hôm sau trời mưa to, mình bọc túi chống nước từng thùng và gọi xe 7 chỗ chở đi. Lúc nhận được tin nhắn mọi người khen bánh ngon, mình ngồi trong xe khóc vì vừa mệt vừa mừng.',
    tags: ['cau-chuyen', 'nhan-don', 'banh-kem'],
    kind: 'story',
    comments: [
      'Nhờ hàng xóm cất bánh giúp đáng yêu quá, nhớ biếu họ một hộp nhé.',
      'Bạn tính giá thế nào cho đơn số lượng lớn vậy?',
      'Mình từng làm đơn 30 cupcake mà đã muốn xỉu, 20 bánh bento là quá đỉnh.',
      'Lần sau bạn có thể nướng cốt trước 2 ngày, bọc kỹ để ngăn mát, đỡ dồn việc hơn.',
      'Đọc tới đoạn khóc trong xe mà thương ghê. Chúc mừng bạn!',
    ],
  },
  {
    title: 'Cách bảo quản bánh kem qua đêm mà kem không bị chảy, không ám mùi tủ lạnh?',
    content:
      'Mình hay làm bánh kem tối hôm trước để sáng hôm sau mang tặng, nhưng lần nào bánh cũng bị ám mùi hành tỏi từ tủ lạnh, kem phủ thì đổ mồ hôi lấm tấm. Mình dùng kem tươi đánh bông và cốt bông lan vani. Có nên để bánh trong hộp kín không, hay đặt màng bọc lên trên? Bánh kem bơ thì có khác không ạ?',
    tags: ['hoi-dap', 'banh-kem', 'bao-quan'],
    kind: 'question',
    comments: [
      'Cho bánh vào hộp nhựa hoặc hộp giấy có nắp, đừng để màng bọc chạm vào kem. Để một bát baking soda hoặc vài lát chanh trong tủ để khử mùi.',
      [
        'Kem đổ mồ hôi là do chênh nhiệt khi lấy ra ngoài. Lấy bánh ra trước 15–20 phút và để trong hộp cho tới khi bánh bớt lạnh rồi mới mở nắp.',
        ['@author: À, mình hay mở hộp ngay khi lấy ra nên hơi nước đọng lên bề mặt.'],
      ],
      'Kem bơ ổn định hơn kem tươi, để ngăn mát 2–3 ngày vẫn ổn, nhưng phải lấy ra 30 phút trước khi ăn cho kem mềm lại.',
      'Kem tươi nên thêm chút mascarpone hoặc gelatin để ổn định, qua đêm vẫn giữ form.',
      'Đặt bánh ở ngăn trên cùng, xa rau và đồ ăn có mùi.',
    ],
  },
  {
    title: 'Hộp bánh quy bơ của The Cookie Jar: quà Tết nhà mình chốt luôn',
    content:
      'Năm nay mình đặt 5 hộp bánh quy bơ tổng hợp của The Cookie Jar để biếu Tết. Mỗi hộp có 4 vị: bơ sữa, chocolate chip, hạnh nhân lát và matcha, bánh xếp gọn trong khay giấy. Bánh giòn tan, vị bơ rõ nhưng không ngấy, độ ngọt vừa phải. Hộp thiếc in hoa văn đẹp, ăn xong giữ lại đựng đồ được. Mình đặt trước 10 ngày, shop giao đúng hẹn và còn tặng kèm thiệp viết tay. Chỉ tiếc vị matcha hơi nhạt, mong shop đậm thêm chút.',
    tags: ['review', 'banh-quy', 'qua-tet'],
    kind: 'review',
    comments: [
      'Hộp thiếc đẹp thật, nhà mình còn giữ 3 cái từ năm ngoái để đựng kim chỉ.',
      'Năm ngoái mình cũng đặt ở đây, bánh để 3 tuần vẫn giòn.',
      'Bạn đặt bao nhiêu ngày trước Tết thì kịp vậy?',
      'Thiệp viết tay là điểm cộng lớn, cảm giác rất chu đáo.',
    ],
  },
  {
    title: 'Công thức ghi 180 độ, lò đối lưu thì nên chỉnh bao nhiêu?',
    content:
      'Mình vừa đổi từ lò điện thường sang lò có quạt đối lưu. Hôm qua nướng bông lan theo công thức cũ 170 độ 35 phút, bật quạt, kết quả mặt bánh vàng sậm và nứt toác trong khi bên trong vẫn hơi ẩm. Mình nghe nói lò đối lưu phải giảm nhiệt nhưng không rõ giảm bao nhiêu. Có phải loại bánh nào cũng nên bật quạt không ạ?',
    tags: ['hoi-dap', 'lo-nuong', 'nhiet-do'],
    kind: 'question',
    comments: [
      'Quy tắc chung là giảm 15–20 độ so với công thức cho lò thường, thời gian giữ nguyên hoặc giảm vài phút.',
      [
        'Bông lan, chiffon, cheesecake mình không bật quạt, quạt làm mặt bánh khô và nở lệch. Quạt hợp với cookie, bánh mì, su kem, nướng nhiều khay.',
        [
          '@author: Vậy là lò có quạt nhưng không phải lúc nào cũng nên dùng nhỉ.',
          'Đúng rồi, cứ coi quạt như một công cụ, bánh cần mặt giòn khô thì bật, bánh cần ẩm mềm thì tắt.',
        ],
      ],
      'Mặt nứt toác mà trong ẩm là dấu hiệu nhiệt quá cao rồi bạn, lần sau thử 150 độ có quạt xem.',
      'Mua thêm nhiệt kế lò để biết chính xác, lò đối lưu nhiều khi còn nóng hơn số trên núm vặn.',
    ],
  },
  {
    title: 'Đo nhiệt độ thật của lò bằng nhiệt kế: lò mình lệch tới 25 độ',
    content:
      'Sau nhiều lần bánh cháy đáy mà sống mặt, mình mua một chiếc nhiệt kế lò loại kim treo giá chưa tới trăm nghìn. Kết quả: vặn 180 độ nhưng tầng giữa chỉ đạt 158 độ, còn sát thanh nhiệt dưới lên tới 200 độ. Cách mình kiểm tra:\n- Treo nhiệt kế ở giữa khay tầng giữa, làm nóng lò 20 phút rồi đọc số.\n- Đo lại ở 3 mức 150, 180, 200 độ và ghi vào một tờ giấy dán cạnh lò.\n- Di chuyển nhiệt kế ra 4 góc để biết góc nào nóng hơn.\n- Nhìn qua cửa kính, hạn chế mở cửa khi đọc số.\nGiờ mình luôn vặn cao hơn khoảng 20 độ so với công thức và xoay khay giữa chừng, bánh ra đều màu hẳn.',
    tags: ['meo-lam-banh', 'lo-nuong', 'nhiet-do'],
    kind: 'tip',
    comments: [
      'Tờ giấy dán cạnh lò là ý hay, mình đo xong toàn quên.',
      'Nhiệt kế kim với nhiệt kế điện tử có que thì nên mua loại nào?',
      'Lò mình thì ngược lại, nóng hơn 15 độ, thảo nào cookie lúc nào cũng cháy viền.',
      'Lò dùng lâu năm thì càng lệch nhiều, nên đo lại mỗi năm một lần.',
    ],
  },
  {
    title: 'Hộp bánh Tết nhà làm: 6 loại bánh quy cho mùa xuân',
    content:
      'Tết này mình quyết không mua bánh hộp mà tự làm một set cho nhà và biếu họ hàng. Mình làm 6 loại: bánh quy bơ đường nâu, quy hạnh nhân lát, bánh dừa nướng, bánh hoa mai nhân mứt dứa, cookie chocolate hạt điều và bánh quy gừng. Tổng cộng 4 ngày làm, mỗi tối 2 loại. Mình xếp vào 10 hộp thiếc đỏ, lót giấy nến và thêm gói hút ẩm. Bánh hoa mai mình tỉa từng cánh bằng tăm, mất cả buổi nhưng xếp vào hộp nhìn rất có không khí Tết.',
    tags: ['qua-tet', 'banh-quy', 'khoe-banh'],
    kind: 'showoff',
    comments: [
      'Bánh hoa mai xinh xỉu, nhân mứt dứa tự sên luôn hả bạn?',
      [
        'Bánh quy để được bao lâu với gói hút ẩm vậy?',
        ['@author: Mình thử để 3 tuần vẫn giòn, chỉ có bánh dừa nướng sau 10 ngày hơi mềm đi một chút.'],
      ],
      'Hộp thiếc đỏ lót giấy nến nhìn sang quá, làm quà biếu thì không ai chê được.',
      'Mình định làm năm sau, bạn có thể chia sẻ thứ tự làm loại nào trước loại nào sau không?',
      'Nhìn mấy hộp bánh mà thấy Tết đến gần thật rồi.',
    ],
  },
  {
    title: 'Croissant của Sunrise Patisserie: lớp vỏ giòn tách từng lớp',
    content:
      'Mình là người hay tự làm bánh nhưng croissant thì chưa dám thử, nên đặt 6 cái croissant bơ và 4 pain au chocolat ở Sunrise Patisserie để tham khảo. Croissant lớp vỏ giòn rụm, cắn vào vụn rơi đầy đĩa, ruột có tổ ong rõ ràng và thơm bơ. Pain au chocolat có 2 thanh sô cô la đắng, không quá ngọt. Bánh được giao trong hộp giấy có lỗ thoát hơi nên không bị ỉu. Mình hâm lại bằng lò 160 độ 4 phút thì giòn như mới ra lò. Giá nhỉnh hơn tiệm gần nhà nhưng chất lượng chênh lệch rõ.',
    tags: ['review', 'croissant', 'banh-phap'],
    kind: 'review',
    comments: [
      'Hâm lò 4 phút là đúng bài, đừng bao giờ hâm croissant bằng lò vi sóng.',
      'Mình mua ở đây rồi, pain au chocolat là món mình thích nhất.',
      'Bạn có định tự làm croissant sau khi ăn thử không?',
      'Tổ ong ruột bánh đều vậy là cán gấp rất chuẩn.',
    ],
  },
  {
    title: 'Học làm bánh qua video suốt mùa giãn cách và những thứ mình nhận lại',
    content:
      'Năm 2021 mình ở nhà gần 4 tháng, công việc dừng hẳn, ngày nào cũng lo lắng. Một hôm mình mở thử một video làm bánh chuối nướng và làm theo bằng nồi chiên không dầu. Bánh chẳng đẹp, nhưng lần đầu tiên sau nhiều tuần mình thấy đầu óc nhẹ nhõm. Từ đó mỗi ngày mình học một món, ghi chép lại vào một cuốn sổ, bánh nào hỏng thì ghi lý do. Hết giãn cách, cuốn sổ đã dày 80 trang và mình đã mua được lò nướng đầu tiên. Bây giờ mình vẫn giữ thói quen ghi sổ, và vẫn nhớ cái cảm giác bánh chuối giúp mình qua những ngày khó khăn ấy.',
    tags: ['cau-chuyen', 'hoc-lam-banh', 'nguoi-moi'],
    kind: 'story',
    comments: [
      'Mình cũng bắt đầu từ mùa dịch, làm bánh giống như một liều thuốc tinh thần vậy.',
      [
        'Cuốn sổ 80 trang nghe mê quá, bạn ghi những gì trong đó?',
        ['@author: Công thức, nhiệt độ lò thực tế, thời gian, kết quả và lần sau sửa gì. Có cả ảnh in dán vào nữa.'],
      ],
      'Thói quen ghi lý do bánh hỏng là cách học nhanh nhất, mình sẽ bắt chước.',
      'Bánh chuối nồi chiên là món khởi đầu của bao nhiêu người haha.',
    ],
  },
  {
    title: 'Đánh kem tươi lúc nào cũng bị lợn cợn rồi tách nước, cứu mình với',
    content:
      'Mình đánh 200ml kem tươi bằng máy đánh trứng cầm tay, lúc đầu kem bông lên đẹp nhưng chỉ cần thêm vài giây là bị lợn cợn như sữa chua rồi tách ra nước. Đã thử để kem trong ngăn mát qua đêm mà vẫn bị. Bếp mình không có điều hòa, khoảng 30 độ. Có cách nào cứu kem đã bị tách không, và làm sao để biết lúc nào nên dừng ạ?',
    tags: ['hoi-dap', 'kem-tuoi', 'banh-kem'],
    kind: 'question',
    comments: [
      'Bếp 30 độ thì phải ngâm âu đánh kem vào một âu đá lạnh, và để cả que đánh vào ngăn đá 15 phút trước khi đánh.',
      'Dừng khi kem vừa tạo chóp cứng, nhấc que lên kem đứng thẳng nhưng bề mặt vẫn mịn bóng. Gần tới thì chuyển số nhỏ và canh từng giây.',
      'Kem bị lợn cợn nhẹ thì cho thêm 2–3 muỗng kem lỏng lạnh vào, trộn tay bằng phới là mịn lại.',
      'Kem tách nước hẳn thì không cứu được thành kem bông nữa, nhưng đánh tiếp sẽ ra bơ, dùng làm bánh hoặc phết bánh mì vẫn ngon.',
      'Chọn kem có hàm lượng béo từ 35% trở lên sẽ dễ đánh và ổn định hơn.',
    ],
  },
  {
    title: 'Bảo quản men khô và men tươi để không bị chết men',
    content:
      'Có lần mình làm hỏng liền 2 mẻ bánh mì vì gói men khô mở ra để ngoài bếp gần một tháng. Từ đó mình rút ra mấy nguyên tắc:\n- Men khô chưa mở: để nơi khô mát, dùng trước hạn in trên bao.\n- Men khô đã mở: gấp kín miệng, cho vào hũ có nắp, để ngăn mát được 3–4 tháng, ngăn đá được lâu hơn.\n- Men tươi: luôn để ngăn mát, dùng trong 2 tuần; có thể cắt thành phần nhỏ bọc kín để ngăn đá.\n- Không đổ men trực tiếp lên muối hoặc đường trong âu khi chưa trộn.\nKhông chắc men còn sống không thì thử: hòa 1 muỗng cà phê men với chút đường và 50ml nước ấm 35 độ, sau 10 phút sủi bọt và có mùi thơm là men còn tốt.',
    tags: ['meo-lam-banh', 'men-banh', 'bao-quan'],
    kind: 'tip',
    comments: [
      'Mẹo thử men cứu mình mấy lần, nhất là gói men để lâu không nhớ mở từ bao giờ.',
      [
        'Men để ngăn đá thì khi dùng có cần rã đông không bạn?',
        ['@author: Men khô thì dùng trực tiếp luôn, men tươi thì nên để ngăn mát rã từ từ vài tiếng.'],
      ],
      'Mình hay ghi ngày mở lên miệng túi bằng bút lông, khỏi phải đoán.',
      'Nước để thử men đừng quá 45 độ nhé, nóng quá men chết luôn đó.',
    ],
  },
  {
    title: 'Khay tart trái cây cho buổi picnic cuối tuần',
    content:
      'Chủ nhật vừa rồi nhóm bạn thân rủ nhau đi picnic ở công viên, mình nhận phần tráng miệng. Mình làm 16 chiếc tart mini vỏ bơ giòn, nhân kem custard vani, bên trên xếp dâu tây, kiwi, việt quất và xoài. Phết một lớp gel trong để trái cây bóng và không bị khô khi mang ra ngoài trời. Vỏ tart mình nướng mù trước rồi quét một lớp sô cô la trắng mỏng bên trong để chống ỉu. Cả khay hết sạch trong 15 phút, có đứa còn xin gói mang về cho mẹ.',
    tags: ['tart', 'trai-cay', 'khoe-banh'],
    kind: 'showoff',
    comments: [
      'Quét sô cô la trắng chống ỉu là mẹo hay, mình hay bị vỏ mềm khi để lâu.',
      'Màu trái cây tươi rói, nhìn qua màn hình mà thèm.',
      'Bạn mang ra công viên có bị chảy custard không?',
      'Vỏ tart mỏng đều ghê, bạn cán bột dày khoảng bao nhiêu?',
      'Bạn bè có người làm bánh đúng là sướng.',
    ],
  },
  {
    title: 'Bột bánh mì ủ 2 tiếng mà không nở chút nào',
    content:
      'Mình làm bánh mì sữa, nhào bằng tay khoảng 15 phút, bột dẻo nhưng vẫn hơi dính. Mình cho men khô trộn chung với bột, đường, muối rồi đổ sữa ấm vào. Ủ trong âu đậy màng bọc 2 tiếng, bột vẫn y nguyên kích thước ban đầu, ấn vào thấy chắc nịch. Men mình mới mua tuần trước, sữa hâm trong lò vi sóng khoảng 1 phút. Có phải men bị chết không ạ?',
    tags: ['hoi-dap', 'banh-mi', 'men-banh'],
    kind: 'question',
    comments: [
      [
        'Sữa hâm vi sóng 1 phút có khi lên tới 60–70 độ, men gặp nhiệt đó là chết ngay. Sữa chỉ nên ấm như nhiệt độ cơ thể.',
        [
          '@author: Trời, mình không đo, chỉ thấy cầm cốc hơi nóng tay.',
          'Vậy gần như chắc chắn là do sữa quá nóng rồi. Lần sau nhỏ thử lên cổ tay, thấy âm ấm là được.',
        ],
      ],
      'Muối tiếp xúc trực tiếp với men cũng làm men yếu đi, nên trộn men với bột trước rồi muối cho vào sau.',
      'Nhào 15 phút bằng tay có thể chưa đủ, bột còn dính là gluten chưa phát triển. Nhưng nếu men sống thì bột vẫn nở được, chỉ nở kém thôi.',
      'Mẻ bột đó đừng bỏ, cán mỏng làm bánh quy giòn hoặc đế pizza mỏng vẫn ăn được.',
      'Thử men trước bằng nước ấm và đường là chắc ăn nhất.',
    ],
  },
  {
    title: 'Máy đánh trứng cầm tay mua ở Bếp Bánh Supply: mạnh nhưng hơi ồn',
    content:
      'Sau 2 năm đánh trứng bằng phới tay, mình sắm một chiếc máy đánh trứng cầm tay 5 tốc độ ở Bếp Bánh Supply. Máy khỏe, đánh 4 lòng trắng tới chóp cứng chỉ mất khoảng 3 phút, nhào được cả bột bánh mì lượng nhỏ với que xoắn. Que đánh bằng inox, tháo lắp dễ, rửa nhanh. Điểm trừ là máy khá ồn, ở số 5 nghe như máy khoan, và đánh liên tục 8–10 phút thì thân máy nóng lên nên mình phải cho nghỉ. Shop bảo hành 12 tháng, nhân viên hướng dẫn sử dụng tận tình. Với tầm giá này mình thấy vẫn đáng mua.',
    tags: ['review', 'dung-cu', 'may-danh-trung'],
    kind: 'review',
    comments: [
      'Máy cầm tay nào cũng nóng nếu nhào bột lâu, nhào bánh mì thì chỉ nên làm mẻ dưới 300g bột.',
      'Bảo hành 12 tháng là đổi mới hay sửa vậy bạn?',
      'Ồn thì chịu thôi, máy nào mạnh cũng ồn haha.',
      'Cảm ơn bạn, mình đang tìm máy cho người mới, nghe ổn đó.',
    ],
  },
  {
    title: 'Làm bánh trong căn bếp 3 mét vuông ở chung cư',
    content:
      'Căn hộ thuê của vợ chồng mình rộng 40 mét vuông, bếp chỉ là một dải tủ dài chừng 2 mét, mặt bàn trống đúng 60cm. Lò nướng 35L phải đặt trên nóc tủ lạnh, mỗi lần lấy khay mình phải kiễng chân. Máy trộn bột thì cất dưới gầm giường, làm bánh mới lôi ra. Nhào bột mình dùng luôn bàn ăn, trải tấm thảm silicon rồi làm. Mỗi lần làm bánh xong căn hộ nóng như xông hơi vì không có cửa sổ bếp. Vậy mà hai năm qua mình đã làm hơn 300 mẻ bánh trong căn bếp bé xíu đó. Bếp nhỏ không ngăn được người mê làm bánh, chỉ khiến mình gọn gàng hơn thôi.',
    tags: ['cau-chuyen', 'bep-nho', 'chung-cu'],
    kind: 'story',
    comments: [
      'Lò trên nóc tủ lạnh thì phải cẩn thận nhiệt nhé bạn, nhớ chừa khoảng thoát nhiệt.',
      [
        'Bạn có mẹo sắp xếp dụng cụ nào cho bếp nhỏ không?',
        [
          '@author: Mình dùng thanh nam châm dán tường treo dao, phới, spatula. Khuôn bánh thì xếp lồng vào nhau theo kích cỡ, cất trong một thùng nhựa.',
        ],
      ],
      'Câu cuối hay quá, bếp nhỏ khiến mình gọn gàng hơn.',
      '300 mẻ trong 2 năm là siêng thật sự!',
      'Mình cũng bếp chung cư không cửa sổ, mua thêm quạt hút mini cắm USB thấy đỡ nóng phần nào.',
    ],
  },
  {
    title: 'Mẹo cắt bánh kem ra từng miếng sắc nét như ngoài tiệm',
    content:
      'Bánh kem làm đẹp mà lúc cắt ra kem dính bết, lớp nhân bị đè bẹp thì tiếc lắm. Mấy bước mình luôn làm:\n- Để bánh trong ngăn mát ít nhất 2 tiếng cho kem đông lại.\n- Dùng dao dài, lưỡi mỏng, không có răng cưa.\n- Nhúng dao vào ca nước nóng rồi lau khô trước mỗi nhát cắt.\n- Ấn thẳng xuống một lần, không cưa qua lại, rồi rút dao ra theo hướng ngang từ phía dưới.\n- Lau dao sạch sau mỗi lát.\nCheesecake hay mousse thì có thể dùng chỉ nha khoa không mùi, kéo căng và ấn xuống, mặt cắt mịn như gương.',
    tags: ['meo-lam-banh', 'banh-kem', 'trang-tri'],
    kind: 'tip',
    comments: [
      'Chỉ nha khoa cắt cheesecake là đỉnh, mình dùng mấy năm nay rồi.',
      'Rút dao từ phía dưới ra là bước mình hay bỏ qua, thảo nào mặt cắt bị kéo kem lên.',
      'Bánh có lớp thạch hoặc trái cây bên trong thì cắt sao cho khỏi nát?',
      'Lưu lại để cắt bánh sinh nhật tuần sau, cảm ơn bạn!',
    ],
  },
  {
    title: 'Bánh cuộn dâu tây không nứt sau 5 lần thất bại',
    content:
      'Bánh cuộn là món mình sợ nhất, 5 lần trước lần nào cuộn tới vòng thứ hai là nứt đôi. Lần này mình nướng cốt mỏng hơn, chỉ 12 phút ở 170 độ, ra lò là đậy ngay tấm giấy nến lên để giữ ẩm. Đợi cốt còn hơi ấm mình khía nhẹ đầu cuộn rồi phết kem tươi trộn mascarpone, xếp một hàng dâu tây nguyên trái. Cuộn một mạch, mặt bánh căng mịn không một vết nứt. Cắt ra thấy hàng dâu đỏ nằm giữa vòng xoáy kem trắng, mình chụp cả chục tấm.',
    tags: ['banh-cuon', 'dau-tay', 'khoe-banh'],
    kind: 'showoff',
    comments: [
      'Mặt cắt đẹp như trong tạp chí luôn, chúc mừng bạn đã chinh phục bánh cuộn!',
      [
        'Khía đầu cuộn là khía sâu cỡ nào bạn?',
        [
          '@author: Khía 3–4 đường song song cách nhau 1cm, sâu khoảng một nửa độ dày cốt, chỉ ở mép bắt đầu cuộn thôi.',
        ],
      ],
      'Nướng mỏng và đậy giấy giữ ẩm là hai điểm then chốt, mình cũng mất mấy lần mới hiểu.',
      'Hàng dâu ở giữa nhìn mê quá.',
    ],
  },
  {
    title: 'Cookie bị chảy bè ra như bánh tráng, phải làm sao?',
    content:
      'Mình làm cookie chocolate chip, bột viên tròn đẹp nhưng vào lò 5 phút là chảy loang ra thành từng miếng mỏng dính, dính cả vào nhau. Bơ mình để mềm ở nhiệt độ phòng rồi đánh với đường khoảng 5 phút. Mình nướng 180 độ trên khay lót giấy nến. Cookie ăn vẫn ngon nhưng giòn rụm chứ không có phần ruột dẻo như mình muốn.',
    tags: ['hoi-dap', 'cookie', 'banh-quy'],
    kind: 'question',
    comments: [
      'Thời tiết nóng ở mình thì bơ để nhiệt độ phòng rất dễ bị quá mềm. Bơ chỉ nên mềm tới mức ấn ngón tay để lại vết lõm, chứ không chảy dầu.',
      'Ủ bột cookie trong ngăn mát ít nhất 2 tiếng, tốt nhất là qua đêm. Bột lạnh vào lò sẽ chảy ít và ruột dẻo hơn.',
      'Đánh bơ đường 5 phút có thể hơi lâu cho cookie, đánh lâu quá cho nhiều bọt khí và bơ ấm lên. Với cookie dẻo chỉ cần 1–2 phút.',
      'Kiểm tra lại tỉ lệ bột, thiếu bột cũng làm cookie chảy. Cân chứ đừng đong cốc nhé.',
      'Khay nóng từ mẻ trước cũng làm chảy cookie, nhớ để khay nguội hẳn mới xếp mẻ mới.',
    ],
  },
  {
    title: 'Chọn khuôn bánh cho người mới: nhôm, chống dính hay thủy tinh?',
    content:
      'Hồi mới bắt đầu mình mua đủ thứ khuôn rồi bỏ xó gần hết. Từ kinh nghiệm đó, mình tóm tắt thế này:\n- Khuôn nhôm anod màu sáng: truyền nhiệt đều, bánh ít bị cháy đáy, hợp chiffon (không bôi dầu) và bông lan.\n- Khuôn chống dính màu tối: hấp nhiệt nhanh, bánh lên màu đậm, nên giảm 10 độ so với công thức.\n- Khuôn thủy tinh, sứ: nóng lâu nhưng giữ nhiệt lâu, hợp bánh flan, pudding, gratin.\n- Khuôn đáy rời: bắt buộc với cheesecake và bánh mousse.\nNếu chỉ được mua 3 cái, mình chọn khuôn tròn đáy rời 20cm, khuôn chữ nhật bánh mì gối và một khay nướng phẳng.',
    tags: ['meo-lam-banh', 'khuon-banh', 'nguoi-moi'],
    kind: 'tip',
    comments: [
      'Khuôn chống dính màu tối phải giảm nhiệt, đúng thật, cookie của mình trên khay đen hay cháy đáy.',
      'Bộ 3 khuôn khởi đầu rất hợp lý, mình đồng ý hoàn toàn.',
      [
        'Khuôn chiffon thì có nhất thiết phải mua loại có ống giữa không?',
        [
          '@author: Nên mua, ống giữa giúp bánh chín đều ở tâm và có chỗ bám để nở cao. Khuôn tròn thường làm chiffon rất dễ sụp.',
        ],
      ],
      'Mình thêm ý: khuôn nhôm đừng rửa bằng máy rửa chén, sẽ bị xỉn và sần mặt.',
    ],
  },
  {
    title: 'Bánh entremet của Maison Rose cho sinh nhật mẹ',
    content:
      'Sinh nhật 60 tuổi của mẹ, mình đặt một chiếc entremet chanh dây xoài size 18cm ở Maison Rose. Lớp tráng gương màu vàng cam bóng loáng, không một vết xước, trên trang trí hoa tươi và vài lá vàng ăn được. Bên trong có 5 lớp: đế bánh quy hạnh nhân giòn, cốt bông lan dừa, mousse chanh dây, thạch xoài và kem phô mai. Vị chua ngọt cân bằng, mát lạnh, người lớn tuổi ăn không bị ngán. Mẹ mình khen mãi, còn hỏi xin tên tiệm để lần sau tự đặt. Chỉ là phải đặt trước 3 ngày, và bánh cần giữ lạnh liên tục nên mình phải tự đến lấy.',
    tags: ['review', 'entremet', 'banh-sinh-nhat'],
    kind: 'review',
    comments: [
      'Lớp tráng gương không xước là tay nghề cao lắm đó.',
      'Mình từng đặt bánh mousse dâu ở Maison Rose, vị cũng rất cân bằng.',
      'Size 18cm đủ cho bao nhiêu người ăn vậy bạn?',
      'Chúc mẹ bạn sinh nhật 60 tuổi luôn mạnh khỏe!',
    ],
  },
  {
    title: 'Con gái 8 tuổi tự tay làm bánh quy tặng cô giáo',
    content:
      'Trước ngày 20/11, con gái mình nằng nặc đòi tự làm bánh tặng cô chủ nhiệm. Mình chỉ đứng cạnh cân nguyên liệu và lo phần lò nướng, còn lại con làm hết. Con nhào bột, cán bằng chai thủy tinh vì cây cán bột hơi to so với tay con, rồi dùng khuôn cắt hình trái tim và ngôi sao. Phần trang trí con dùng icing đường màu hồng, viết chữ "Cô" ngoằn ngoèo lên từng cái. Bánh hơi dày mỏng không đều, có cái cháy cạnh, nhưng con xếp vào hộp giấy và tự tay buộc nơ. Hôm sau về con kể cô giáo ôm con và nói là món quà dễ thương nhất cô nhận được.',
    tags: ['cau-chuyen', 'tre-em', 'banh-quy'],
    kind: 'story',
    comments: [
      'Đọc tới đoạn cô giáo ôm con mà mình rưng rưng luôn.',
      [
        'Bạn dùng công thức bánh quy nào cho trẻ con làm vậy?',
        [
          '@author: Bánh quy bơ đơn giản tỉ lệ 1-2-3: 100g đường, 200g bơ, 300g bột, thêm 1 quả trứng. Bột dễ nhào, ít dính tay nên trẻ con làm được.',
        ],
      ],
      'Cho con vào bếp từ nhỏ hay lắm, vừa vui vừa học được tính kiên nhẫn.',
      'Chữ ngoằn ngoèo mới đáng yêu, chẳng cô giáo nào chê được.',
    ],
  },
  {
    title: 'Bánh bông lan nhà mình ăn còn mùi tanh trứng, khử thế nào?',
    content:
      'Mình làm bông lan và bánh bông lan cuộn khá thành công về hình thức, nhưng chồng mình bảo ăn vẫn còn nghe mùi trứng, nhất là khi bánh để nguội hôm sau. Mình dùng trứng gà công nghiệp ở siêu thị, có cho 1 muỗng cà phê vani. Có phải do trứng không tươi hay do nướng chưa đủ? Ngoài vani còn cách nào khử mùi trứng nữa ạ?',
    tags: ['hoi-dap', 'banh-bong-lan', 'trung'],
    kind: 'question',
    comments: [
      'Vài giọt nước cốt chanh hoặc một chút vỏ chanh bào vào lòng trắng khi đánh vừa giúp ổn định bọt vừa khử mùi rất tốt.',
      'Bạn dùng vani dạng gì? Vani tổng hợp loại rẻ thường mùi yếu, nướng xong gần như bay mất.',
      'Bánh chưa chín kỹ cũng có mùi tanh rõ hơn, bạn thử tăng 3–5 phút xem.',
      'Thêm 1 muỗng canh rượu rum hoặc vài giọt nước cốt lá dứa cũng rất thơm.',
      'Trứng gà ta mùi nhẹ hơn trứng công nghiệp, nếu có điều kiện thì dùng thử.',
    ],
  },
  {
    title: 'Ổ sourdough đầu tiên từ men tự nuôi 2 tháng',
    content:
      'Sau 2 tháng chăm sóc hũ men tự nhiên mình đặt tên là Bông, cuối cùng mình cũng có ổ sourdough đầu tiên đúng nghĩa. Bột 75% nước, ủ lạnh qua đêm 14 tiếng trong ngăn mát. Mình nướng trong nồi gang đậy nắp 20 phút ở 250 độ, mở nắp nướng tiếp 22 phút ở 230 độ. Vỏ bánh nứt tai rõ ràng, giòn lách tách khi để nguội, ruột có những lỗ khí không đều rất đẹp. Vị chua nhẹ, thơm mùi lúa mì. Nghe tiếng vỏ bánh kêu tí tách lúc nguội là thấy 2 tháng chờ đợi xứng đáng.',
    tags: ['sourdough', 'banh-mi', 'men-tu-nhien'],
    kind: 'showoff',
    comments: [
      'Cái tai bánh đẹp quá, tiếng kêu tí tách đúng là âm thanh hạnh phúc nhất của người làm bánh mì.',
      [
        'Bạn cho men ăn tỉ lệ bao nhiêu và mấy lần một ngày?',
        [
          '@author: Tỉ lệ 1:1:1 men, bột, nước, ngày 2 lần ở nhiệt độ phòng. Giờ men khỏe rồi thì mình để ngăn mát, mỗi tuần cho ăn 1 lần.',
        ],
      ],
      'Bông là cái tên dễ thương ghê, hũ men nhà mình tên là Mập haha.',
      'Ruột bánh lỗ khí không đều vậy là ủ rất chuẩn.',
      'Nồi gang nóng 250 độ nhớ dùng găng tay chịu nhiệt dày nhé, mình bị bỏng một lần rồi.',
    ],
  },
  {
    title: 'Bơ lạnh, bơ mềm, bơ chảy: dùng sai là bánh hỏng',
    content:
      'Nhiều công thức chỉ ghi "100g bơ" mà không nói trạng thái, trong khi mỗi trạng thái cho ra kết cấu bánh rất khác. Mình ghi lại để mọi người tham khảo:\n- Bơ lạnh cắt hạt lựu: vỏ tart, scone, bánh quy giòn xốp, vỏ bánh ngàn lớp. Bơ lạnh tạo các túi hơi nên vỏ tách lớp.\n- Bơ mềm (khoảng 18–20 độ, ấn có vết lõm): đánh bông với đường cho bông lan bơ, cookie, kem bơ.\n- Bơ chảy: brownie, muffin, một số loại cookie dẻo, cho kết cấu đặc và ẩm.\nỞ miền Nam trời nóng, bơ để ngoài 20 phút là đã quá mềm. Mình hay cắt bơ thành miếng nhỏ và canh bằng ngón tay thay vì đợi theo giờ.',
    tags: ['meo-lam-banh', 'bo', 'co-ban'],
    kind: 'tip',
    comments: [
      'Brownie dùng bơ chảy, cookie dùng bơ mềm, giờ mới hiểu sao brownie của mình đặc ẩm mà cookie lại khác.',
      'Làm vỏ tart mà tay mình nóng, bơ chảy nhanh quá thì sao bạn?',
      'Đánh bông bơ mà bơ quá mềm thì kem bơ bị chảy, đúng y chang mình hồi đầu.',
      'Lưu lại liền, thông tin rất hữu ích.',
    ],
  },
  {
    title: 'Su kem phồng đẹp trong lò, lấy ra 2 phút là xẹp lép',
    content:
      'Mình làm su kem lần thứ 3, vỏ trong lò phồng tròn và vàng đều rất đẹp. Mình nướng 200 độ 15 phút rồi hạ 180 độ thêm 10 phút, thấy vàng là lấy ra. Ra ngoài chừng 2 phút thì vỏ nhăn nheo rồi xẹp xuống, bên trong ướt và dính. Bột choux mình nấu tới khi đáy nồi có lớp màng mỏng, trứng cho từ từ tới khi bột chảy hình chữ V. Có phải do nướng chưa đủ lâu không ạ?',
    tags: ['hoi-dap', 'su-kem', 'banh-phap'],
    kind: 'question',
    comments: [
      [
        'Đúng rồi, vỏ su vàng chưa có nghĩa là khô. Bạn cần nướng thêm 10–15 phút ở 160–170 độ cho tới khi vỏ cứng chắc, gõ nghe cộp cộp.',
        [
          '@author: Mình sợ nướng lâu sẽ cháy nên lấy ra sớm.',
          'Hạ nhiệt xuống thì không cháy đâu, màu chỉ đậm thêm chút thôi. Vỏ su phải màu nâu vàng mới chắc.',
        ],
      ],
      'Sau khi tắt lò, hé cửa lò bằng một chiếc đũa và để su trong đó thêm 10 phút cho khô hẳn.',
      'Tuyệt đối không mở cửa lò trong 20 phút đầu, hơi nước thoát ra là su xẹp ngay.',
      'Dùng tăm chọc một lỗ nhỏ dưới đáy mỗi vỏ su ngay khi lấy ra để hơi nước bên trong thoát đi.',
      'Bột chữ V là đúng rồi, nên lỗi gần như chắc chắn ở khâu nướng.',
    ],
  },
  {
    title: 'Bánh kem bắt hoa kem bơ tặng mẹ ngày 20/10',
    content:
      'Mình học bắt hoa kem bơ được 2 tháng, ngày 20/10 năm nay quyết định làm hẳn một chiếc bánh tặng mẹ. Mình bắt 15 bông hồng, 8 bông cúc nhỏ và một ít lá, tông màu hồng phấn, kem và xanh xám. Mỗi bông hồng mình bắt trên đinh hoa rồi cho vào tủ đông 15 phút mới gắp lên bánh. Mất trọn buổi tối, hỏng chừng chục bông, nhưng khi xếp xong vòng hoa quanh mặt bánh thì đẹp hơn mình tưởng. Mẹ không nỡ cắt, để ngắm tới tận sáng hôm sau mới chịu ăn.',
    tags: ['banh-kem', 'bat-hoa', 'trang-tri'],
    kind: 'showoff',
    comments: [
      'Học 2 tháng mà bắt hồng có lớp cánh mỏng vậy là có năng khiếu đó bạn.',
      'Bạn dùng đui số mấy để bắt hồng và cúc?',
      'Tông hồng phấn với xanh xám sang quá, nhìn rất nhẹ nhàng.',
      'Mẹ không nỡ cắt là hiểu bánh đẹp cỡ nào rồi.',
      'Kem bơ bắt hoa của bạn là kem bơ Hàn hay kem bơ Thụy Sĩ vậy?',
    ],
  },
  {
    title: 'Bảo quản bánh mì nhà làm để 1 tuần vẫn mềm',
    content:
      'Bánh mì nhà làm không có chất bảo quản nên qua ngày thứ hai là bắt đầu khô cứng. Đây là cách nhà mình xử lý:\n- Để bánh nguội hoàn toàn mới cho vào túi, còn ấm mà cho vào túi sẽ đọng hơi nước và nhanh mốc.\n- Ăn trong 2 ngày: để túi kín ở nhiệt độ phòng, tránh ngăn mát vì tủ lạnh làm bánh cứng nhanh nhất.\n- Ăn lâu hơn: cắt lát sẵn, chia túi zip, để ngăn đá được 1 tháng.\n- Hâm lại: lát bánh đông lạnh cho thẳng vào máy nướng bánh mì hoặc lò 180 độ 5 phút, không cần rã đông.\n- Ổ nguyên bị khô: vẩy chút nước lên vỏ, nướng 160 độ 8 phút là mềm lại.',
    tags: ['meo-lam-banh', 'banh-mi', 'bao-quan'],
    kind: 'tip',
    comments: [
      'Không để ngăn mát là điều mình mới biết, trước giờ cứ nghĩ tủ lạnh là để lâu nhất.',
      [
        'Bánh mì có nhân như bánh mì xúc xích thì cấp đông được không?',
        ['@author: Được, bọc từng cái bằng màng bọc rồi mới cho vào túi zip, hâm lò 170 độ khoảng 10 phút.'],
      ],
      'Mẹo vẩy nước rồi nướng lại hay ghê, bánh mì baguette cũng áp dụng được.',
      'Nhà mình hay thêm chút tangzhong vào bột, bánh để 3 ngày vẫn mềm.',
    ],
  },
  {
    title: 'Bánh mì nguyên cám của Green Leaf Bakery: lành mạnh nhưng hơi khô',
    content:
      'Mình đang ăn kiêng giảm tinh bột tinh chế nên đặt thử combo bánh mì nguyên cám và bánh mì hạt của Green Leaf Bakery. Bánh mì hạt có hạt bí, hạt hướng dương, mè đen, vị bùi và thơm, ăn kèm bơ đậu phộng rất hợp. Bánh mì nguyên cám 100% thì vị đúng chất nguyên cám, hơi chát nhẹ, ít ngọt. Có điều ruột bánh khá khô và đặc, để qua ngày thứ hai là phải nướng lại mới ăn được. Shop có ghi rõ thành phần và lượng calo trên nhãn, cái này mình rất thích. Với ai ăn healthy thì vẫn là lựa chọn ổn, mình sẽ mua lại bánh mì hạt.',
    tags: ['review', 'banh-mi', 'healthy'],
    kind: 'review',
    comments: [
      'Bánh mì 100% nguyên cám thường đặc và khô vậy đó bạn, vì cám cắt đứt mạng gluten.',
      'Bạn thấy bánh mì hạt có ngọt không, mình cần loại ít đường?',
      'Ghi rõ calo trên nhãn là điểm cộng lớn với người ăn kiêng.',
      'Nướng lát mỏng với chút dầu ô liu thì bánh nguyên cám ngon hơn hẳn.',
    ],
  },
  {
    title: 'Lần đầu bày bánh ở hội chợ cuối tuần: bán hết sạch trong 3 tiếng',
    content:
      'Một chị trong nhóm làm bánh rủ mình chung sạp ở hội chợ đồ handmade cuối tuần. Mình chuẩn bị 60 hộp bánh: bánh quy bơ, brownie cắt miếng và bánh chuối nướng, cứ lo bán không hết thì mang về cho cả xóm ăn. Sáng đó mình ngại tới mức không dám mời khách, chỉ đứng cười. May có chị bạn chung sạp mở lời giúp và cho khách nếm thử. Tới trưa thì hết sạch, có khách quay lại hỏi mua thêm mà không còn. Mình về nhà ngồi đếm tiền mà tay vẫn run, không phải vì nhiều mà vì không tin nổi người lạ lại thích bánh mình.',
    tags: ['cau-chuyen', 'kinh-doanh', 'hoi-cho'],
    kind: 'story',
    comments: [
      'Cho khách nếm thử là bí quyết bán hàng hội chợ, người ta ăn thấy ngon là mua liền.',
      [
        'Bạn có định quay lại hội chợ lần sau không?',
        ['@author: Có, tháng sau mình đăng ký sạp riêng luôn và sẽ làm gấp đôi số lượng.'],
      ],
      'Đoạn đứng cười không dám mời khách giống hệt mình lần đầu haha.',
      'Brownie cắt miếng bán hội chợ lúc nào cũng chạy nhất.',
      'Chúc mừng bạn, khởi đầu tuyệt vời!',
    ],
  },
  {
    title: 'Bánh flan bị rỗ tổ ong, không mịn như ngoài hàng',
    content:
      'Mình hấp flan bằng nồi hấp, bánh chín nhưng cắt ra thấy đầy lỗ rỗ li ti như tổ ong, ăn không mịn mượt. Công thức mình dùng 4 trứng, 500ml sữa tươi, 1 lon sữa đặc nhỏ. Mình đánh trứng bằng phới lồng cho tan rồi đổ sữa ấm vào khuấy đều. Hấp lửa lớn khoảng 20 phút. Mình nên sửa ở bước nào ạ?',
    tags: ['hoi-dap', 'banh-flan', 'hap'],
    kind: 'question',
    comments: [
      'Hấp lửa lớn là nguyên nhân chính, nước sôi mạnh làm hỗn hợp sôi bên trong và tạo lỗ. Hấp lửa thật nhỏ, hé vung một khe nhỏ, khoảng 25–30 phút.',
      'Khuấy trứng nhẹ nhàng bằng đũa, đừng đánh bằng phới vì sẽ tạo bọt. Sau đó lọc hỗn hợp qua rây 2 lần.',
      'Dùng khăn sạch quấn quanh nắp nồi để nước không nhỏ xuống mặt bánh.',
      'Đậy mỗi khuôn bằng giấy bạc cũng giúp mặt flan láng và không bị rỗ.',
      'Sữa chỉ ấm khoảng 50–60 độ thôi, nóng quá làm trứng chín lợn cợn.',
    ],
  },
  {
    title: 'Mẻ bánh bao nhân thịt trứng muối cho bữa sáng cả tuần',
    content:
      'Chủ nhật này mình dành cả buổi sáng làm 20 cái bánh bao nhân thịt băm, trứng cút, lạp xưởng và lòng đỏ trứng muối. Vỏ bánh trắng mịn, xốp mềm, mình dùng bột chuyên làm bánh bao và ủ 2 lần. Lần này mình gấp được 18 nếp trên mỗi cái, đỉnh xoắn gọn gàng chứ không bị bung như mấy lần trước. Hấp xong để nguội, mình chia túi zip cất ngăn đá, sáng nào cũng lấy 2 cái hấp lại 10 phút cho cả nhà. Hai đứa nhỏ nhà mình giờ không đòi ăn bánh mì nữa, cứ đòi bánh bao của mẹ.',
    tags: ['banh-bao', 'hap', 'bua-sang'],
    kind: 'showoff',
    comments: [
      '18 nếp đều tăm tắp, tay nghề gấp bánh bao xịn quá.',
      [
        'Vỏ bánh bao trắng vậy bạn có thêm gì không?',
        ['@author: Mình thêm vài giọt giấm vào nước hấp và vài giọt nước cốt chanh vào bột, vỏ trắng hơn hẳn.'],
      ],
      'Chuẩn bị bữa sáng cả tuần trong một buổi là mẹ đảm thật sự.',
      'Có trứng muối nữa thì ngon hết nấc.',
    ],
  },
  {
    title: 'Làm bánh cho bố bị tiểu đường: thay đường bằng gì thì an toàn?',
    content:
      'Bố mình bị tiểu đường type 2 nhưng rất thích ăn bánh ngọt. Mình muốn làm bánh bông lan và bánh quy với chất tạo ngọt thay đường. Trên thị trường có cỏ ngọt, erythritol, đường ăn kiêng các loại nhưng mình không biết loại nào nướng được và tỉ lệ thay thế thế nào. Ngoài đường thì bột mì có cần thay không ạ?',
    tags: ['hoi-dap', 'it-duong', 'thay-the-nguyen-lieu'],
    kind: 'question',
    comments: [
      'Erythritol chịu nhiệt tốt, nướng được, độ ngọt khoảng 70% đường mía nên thay 1:1 thì bánh ít ngọt hơn một chút, rất hợp người lớn tuổi.',
      'Đường ăn kiêng không giúp bánh giữ ẩm và lên màu như đường thật, nên bánh sẽ khô và nhạt màu hơn. Thêm sữa chua hoặc chuối nghiền để bù độ ẩm.',
      'Bột mì cũng ảnh hưởng đường huyết nhiều đấy bạn, có thể thay một phần bằng bột hạnh nhân hoặc bột yến mạch.',
      'Bạn nên hỏi bác sĩ của bố về lượng tinh bột mỗi ngày trước nhé, rồi điều chỉnh khẩu phần cho phù hợp.',
      'Cỏ ngọt rất ngọt nhưng có hậu vị đắng, chỉ nên dùng phối hợp với erythritol.',
    ],
  },
  {
    title: 'Tách trứng nhanh, sạch và tận dụng hết lòng trắng dư',
    content:
      'Làm bánh hay phải tách trứng, mà chỉ một giọt lòng đỏ lẫn vào là lòng trắng không đánh bông được. Mình chia sẻ cách của mình:\n- Tách trứng khi còn lạnh, lòng đỏ chắc hơn và ít vỡ.\n- Dùng 3 bát: tách từng quả trên bát nhỏ, sạch mới đổ sang bát lòng trắng chung. Lỡ vỡ cũng chỉ hỏng 1 quả.\n- Dùng chai nhựa rỗng bóp nhẹ rồi hút lòng đỏ lên rất nhanh.\n- Đánh bông thì đợi lòng trắng về nhiệt độ phòng.\nLòng trắng dư có thể cấp đông trong khay đá, mỗi ô 1 lòng trắng, dùng làm macaron, financier, bánh dừa nướng hoặc meringue đều được.',
    tags: ['meo-lam-banh', 'trung', 'co-ban'],
    kind: 'tip',
    comments: [
      'Mẹo 3 bát cứu mình bao nhiêu lần, có lần vỡ quả thứ 6 mà không ảnh hưởng 5 quả trước.',
      [
        'Lòng trắng cấp đông rã ra có đánh bông được không bạn?',
        [
          '@author: Được, thậm chí còn đánh bông tốt hơn. Rã đông trong ngăn mát qua đêm rồi để nhiệt độ phòng trước khi đánh.',
        ],
      ],
      'Lòng đỏ dư thì làm custard, kem trứng hoặc tart trứng là hết sạch.',
      'Cái chai nhựa hút lòng đỏ nhìn vui ghê, con mình rất thích làm phụ.',
    ],
  },
  {
    title: 'Mẹ chồng dạy mình làm bánh bò nướng',
    content:
      'Ngày mới về làm dâu mình chẳng biết nấu nướng gì, chỉ biết làm vài loại bánh Tây học trên mạng. Mẹ chồng mình là người miền Tây, món tủ của mẹ là bánh bò nướng lá dứa với nước cốt dừa. Lần đầu mẹ rủ vào bếp làm cùng, mình lóng ngóng làm đổ cả chén nước cốt dừa, mẹ chỉ cười bảo không sao. Mẹ không có công thức ghi chép, cái gì cũng một nắm, một vá, nên mình phải lén cân lại rồi ghi vào điện thoại. Giờ thì mẹ hay gọi điện hỏi mình công thức bánh bông lan, còn mình hay hỏi mẹ chuyện bánh dân gian. Cái bánh bò rỗ ruột tre hôm đó là bước đầu tiên để hai mẹ con gần nhau hơn.',
    tags: ['cau-chuyen', 'banh-dan-gian', 'gia-dinh'],
    kind: 'story',
    comments: [
      'Lén cân lại công thức của mẹ chồng, thông minh ghê haha.',
      'Bạn có chia sẻ công thức bánh bò nướng đó lên đây không?',
      'Đọc mà ấm lòng, làm bánh đúng là cách để gắn kết gia đình.',
      'Bánh bò nướng rỗ ruột tre là khó lắm đó, mẹ chồng bạn giỏi thật.',
    ],
  },
  {
    title: 'Cheesecake nướng lần nào cũng nứt một đường giữa mặt',
    content:
      'Mình làm New York cheesecake khuôn 18cm, nướng cách thủy 160 độ 60 phút. Mặt bánh mịn đẹp lúc trong lò, nhưng khi để nguội thì nứt một đường dài ở giữa. Mình đánh phô mai kem với đường bằng máy ở tốc độ cao cho mịn rồi cho trứng vào. Mình có thắc mắc là nứt do nhiệt độ hay do cách đánh bột ạ?',
    tags: ['hoi-dap', 'cheesecake', 'nuong-cach-thuy'],
    kind: 'question',
    comments: [
      [
        'Đánh tốc độ cao làm bột ngậm quá nhiều không khí. Trong lò bánh nở phồng, khi nguội co lại đột ngột là nứt. Cheesecake chỉ nên trộn tốc độ thấp nhất.',
        [
          '@author: Vậy là đánh mịn bằng tốc độ thấp thì lâu lắm nhỉ?',
          'Để phô mai thật mềm ở nhiệt độ phòng 1–2 tiếng trước, tốc độ thấp vẫn mịn nhanh.',
        ],
      ],
      'Sau khi tắt lò để bánh trong lò hé cửa 1 tiếng rồi mới lấy ra, tránh sốc nhiệt.',
      'Dùng dao lạng quanh thành khuôn ngay khi ra lò, bánh co lại mà bị dính thành khuôn thì kéo căng mặt và nứt.',
      'Nhỡ nứt rồi thì phủ một lớp sốt chua kem hoặc mứt việt quất lên, chẳng ai biết haha.',
    ],
  },
  {
    title: 'Bánh chocolate lava cho tối Valentine',
    content:
      'Năm nay hai vợ chồng không ra ngoài ăn mà mình nấu bữa tối ở nhà, món tráng miệng là chocolate lava. Mình dùng sô cô la đen 70%, nướng trong cốc sứ nhỏ ở 220 độ đúng 9 phút. Úp ngược ra đĩa, rắc chút đường bột và đặt bên cạnh vài trái dâu tây với một viên kem vani. Lúc chồng cắt thìa vào, sô cô la nóng chảy tràn ra đúng như mình mong đợi. Cả hai ngồi im lặng ăn hết rồi mới nói được câu đầu tiên: làm thêm cái nữa đi.',
    tags: ['chocolate', 'valentine', 'khoe-banh'],
    kind: 'showoff',
    comments: [
      'Câu cuối dễ thương ghê, làm thêm cái nữa đi haha.',
      'Bạn có chuẩn bị bột trước được không, sợ đang ăn tối phải đứng làm?',
      'Lava chảy đẹp vậy là canh thời gian chuẩn lắm, chỉ cần quá 1 phút là đặc ruột.',
      'Kem vani đặt cạnh lava nóng là combo kinh điển.',
      'Một bữa tối ở nhà như vậy còn lãng mạn hơn nhà hàng.',
    ],
  },
  {
    title: 'Ngọc Mai Cake giao bánh bento sinh nhật gấp trong 3 tiếng',
    content:
      'Hôm sinh nhật đồng nghiệp mình mới nhớ ra lúc 10 giờ sáng, nhắn thử Ngọc Mai Cake hỏi có làm gấp được không. Shop nhận và hẹn giao lúc 1 giờ chiều, cuối cùng giao sớm 15 phút. Bánh bento size 10cm, cốt vani nhân kem sữa chua việt quất, phủ kem tươi màu xanh mint, trên viết chữ theo yêu cầu. Kem không quá ngọt, cốt mềm ẩm, chữ viết gọn đẹp. Hộp có kèm nến, dao nhựa và túi đá giữ lạnh nhỏ. Với đơn gấp như vậy thì mình rất hài lòng, chỉ là phụ phí làm gấp hơi cao một chút.',
    tags: ['review', 'banh-kem', 'banh-sinh-nhat'],
    kind: 'review',
    comments: [
      'Làm gấp mà vẫn chỉn chu vậy là đáng phụ phí rồi.',
      'Mình hay đặt bento ở đây, cốt sữa chua việt quất là vị mình thích nhất.',
      [
        'Phụ phí làm gấp khoảng bao nhiêu vậy bạn?',
        ['@author: Khoảng 20% giá bánh, shop báo trước khi nhận đơn nên mình đồng ý.'],
      ],
      'Có kèm túi đá giữ lạnh là shop rất chu đáo.',
    ],
  },
  {
    title: 'Tạo màu bánh từ nguyên liệu tự nhiên: lá dứa, gấc, đậu biếc, củ dền',
    content:
      'Nhà có trẻ nhỏ nên mình hạn chế dùng màu tổng hợp, chuyển sang màu từ nguyên liệu tự nhiên. Đây là những màu mình dùng thường xuyên:\n- Xanh lá: lá dứa xay với ít nước, lọc lấy nước cốt, để ngăn mát qua đêm cho lắng phần màu đậm.\n- Xanh dương, tím: hoa đậu biếc ngâm nước nóng. Thêm vài giọt chanh sẽ chuyển sang tím.\n- Đỏ cam: thịt gấc trộn chút rượu trắng, màu rất bền khi hấp.\n- Hồng: nước ép củ dền, hợp với bánh hấp hơn bánh nướng vì nướng lâu dễ ngả nâu.\n- Vàng: bột nghệ hoặc bí đỏ hấp nghiền.\nLưu ý màu tự nhiên nhạt dần khi nướng ở nhiệt cao, nên dùng đậm tay hơn mong muốn một chút.',
    tags: ['meo-lam-banh', 'mau-tu-nhien', 'trang-tri'],
    kind: 'tip',
    comments: [
      'Đậu biếc thêm chanh chuyển tím, con mình xem mà tưởng ảo thuật.',
      'Bột matcha làm màu xanh có được không, so với lá dứa thì sao?',
      'Mẹo để nước lá dứa lắng qua đêm hay quá, màu đậm hơn nhiều.',
      'Bột củ dền sấy khô dùng cũng tiện, đỡ làm loãng bột.',
    ],
  },
  {
    title: 'Nhồi bột bánh mì bằng máy trộn thì bao lâu là đủ?',
    content:
      'Mình mới mua máy trộn bột để bàn, công thức cũ nhồi tay 20 phút thì giờ nhồi máy bao lâu? Hôm qua mình để máy chạy tốc độ 4 khoảng 15 phút, bột trông rất mịn nhưng khi kiểm tra màng thì bị rách ngay. Bột cũng ấm lên khá nhiều. Có phải máy nhồi quá lâu không ạ?',
    tags: ['hoi-dap', 'banh-mi', 'nhoi-bot'],
    kind: 'question',
    comments: [
      [
        'Bột ấm lên nhiều thì có thể đã nhồi quá đà. Nhiệt độ bột sau khi nhồi lý tưởng khoảng 24–27 độ. Bạn có nhiệt kế que không?',
        [
          '@author: Có, mình chưa đo lần nào.',
          'Lần sau đo nhé, nếu quá 28 độ thì dùng nước đá thay nước thường khi trộn bột.',
        ],
      ],
      'Thường nhồi máy tốc độ thấp 3–4 phút cho bột quyện, rồi tốc độ vừa 6–8 phút. Cho bơ vào sau khi bột đã mịn rồi nhồi thêm 4–5 phút.',
      'Màng rách ngay mà bột vẫn mịn thì có thể do bột mì đạm thấp, kiểm tra lại loại bột nhé.',
      'Đừng để máy chạy tốc độ cao với bột bánh mì, vừa hại máy vừa làm bột nóng.',
    ],
  },
  {
    title: 'Bánh mì hoa cúc tết bím 6 sợi cho sáng Chủ nhật',
    content:
      'Tết bím 6 sợi là thứ mình xem video cả chục lần mới dám thử. Mình dùng bột brioche nhiều bơ và trứng, ủ lạnh qua đêm cho bột dễ tạo hình. Sáng ra chia 6 phần đều 80g, vê thành sợi dài 35cm rồi bắt đầu tết. Lúc đầu nhầm thứ tự hai lần phải gỡ ra, sau đó quen tay thì chỉ mất 5 phút. Quét 2 lớp trứng sữa rồi rắc đường hạt, ổ bánh ra lò vàng óng, các múi tết căng đều. Xé ra ruột mềm như bông, vàng ươm vì nhiều lòng đỏ.',
    tags: ['banh-mi-hoa-cuc', 'brioche', 'khoe-banh'],
    kind: 'showoff',
    comments: [
      'Múi tết đều như ngoài tiệm, nhìn ruột xé thấy thèm ghê.',
      'Thứ tự tết 6 sợi khó nhớ quá, bạn có mẹo gì không?',
      'Ủ lạnh qua đêm giúp bột brioche dễ tạo hình hơn hẳn, mình đồng ý.',
      'Rắc đường hạt nhìn sang hẳn ra.',
    ],
  },
  {
    title: 'Đơn hàng online đầu tiên và chuyện giao nhầm địa chỉ',
    content:
      'Ba năm trước mình đăng tấm ảnh bánh tiramisu lên trang cá nhân và bất ngờ có một chị không quen nhắn đặt 2 hộp. Mình hồi hộp làm cả buổi tối, sáng hôm sau gọi xe giao. Một tiếng sau chị nhắn hỏi sao chưa thấy bánh. Mình kiểm tra lại mới biết mình ghi nhầm số nhà, 15 thành 51. May mà người nhận ở số 51 là một bác lớn tuổi, bác gọi lại cho tài xế và trả bánh nguyên vẹn. Mình gửi tặng bác một hộp bánh khác để cảm ơn, còn chị khách thì vì chuyện đó lại thành khách quen tới tận bây giờ. Từ đó mình luôn đọc lại địa chỉ cho khách xác nhận trước khi giao.',
    tags: ['cau-chuyen', 'nhan-don', 'ban-online'],
    kind: 'story',
    comments: [
      'Gặp được bác tốt bụng ở số 51 là may mắn lắm đó.',
      [
        'Chị khách có giận không bạn?',
        [
          '@author: Chị không giận mà còn cười bảo đây là đơn hàng đáng nhớ nhất. Mình giảm giá 20% và tặng thêm một hũ cookie.',
        ],
      ],
      'Bài học xác nhận địa chỉ trước khi giao, mình cũng rút ra từ một lần tương tự.',
      'Câu chuyện dễ thương quá, cảm ơn bạn đã chia sẻ.',
    ],
  },
  {
    title: 'Lót giấy nến khuôn tròn nhanh gọn trong 1 phút',
    content:
      'Lót giấy nến cho khuôn tròn là việc nhỏ nhưng mình từng mất cả chục phút cắt xén. Giờ mình làm thế này:\n- Đáy: đặt khuôn lên tờ giấy, vẽ quanh đáy bằng bút chì rồi cắt theo đường vẽ, cắt hơi lùi vào trong 2mm.\n- Hoặc gấp đôi tờ giấy vuông nhiều lần thành hình tam giác nhọn, đặt mũi vào tâm khuôn, cắt theo bán kính rồi mở ra là có hình tròn.\n- Thành: cắt dải giấy cao hơn thành khuôn 2cm, bôi chút bơ lên thành để giấy bám vào.\n- Bôi một chấm bơ dưới đáy để tấm giấy tròn không bị xê dịch.\nVới chiffon thì không lót giấy và không bôi dầu nhé, bánh cần bám thành khuôn để nở cao.',
    tags: ['meo-lam-banh', 'khuon-banh', 'co-ban'],
    kind: 'tip',
    comments: [
      'Cách gấp tam giác cắt một lần là xong, hay quá!',
      'Câu nhắc về chiffon rất cần thiết, mình từng lót giấy cho chiffon và bánh sụp ngay.',
      'Có thể cắt sẵn nhiều tờ để dành không bạn?',
      'Mua giấy nến cắt sẵn hình tròn cũng tiện mà không đắt lắm.',
    ],
  },
  {
    title: 'Nồi chiên không dầu có nướng bánh bông lan được không?',
    content:
      'Nhà mình chưa có lò nướng, chỉ có nồi chiên không dầu 5.5L. Mình thấy nhiều video làm bánh bằng nồi chiên nhưng không biết có ổn không. Mình muốn làm bông lan, bánh chuối và cookie. Cần chỉnh nhiệt độ và thời gian thế nào so với công thức dùng lò, và khuôn gì cho vừa ạ?',
    tags: ['hoi-dap', 'noi-chien-khong-dau', 'nguoi-moi'],
    kind: 'question',
    comments: [
      [
        'Được nhưng phải giảm nhiệt khoảng 20 độ so với lò, vì thanh nhiệt ở rất gần mặt bánh. Bông lan mình nướng 150 độ khoảng 25–30 phút.',
        [
          '@author: Mặt bánh có bị cháy trước khi trong chín không ạ?',
          'Có thể, nên khi mặt đã vàng thì đậy một miếng giấy bạc lên rồi nướng tiếp cho chín ruột.',
        ],
      ],
      'Khuôn nhôm tròn 14–16cm là vừa với nồi 5.5L, nhớ chừa khoảng trống xung quanh cho khí nóng lưu thông.',
      'Bánh chuối và muffin nướng nồi chiên rất ngon, dễ thành công nhất.',
      'Cookie thì làm từng mẻ 4–5 cái, lót giấy nến có đục lỗ, nướng 150 độ 10–12 phút.',
      'Bánh mì và chiffon thì khó vì nồi thấp, bánh nở chạm thanh nhiệt là cháy.',
    ],
  },
  {
    title: 'Bánh bông lan trứng muối chà bông cho cả xóm',
    content:
      'Hôm rồi mình làm thử bông lan trứng muối khay 25x25cm cho nhà ăn, ai ngờ hàng xóm sang chơi ăn thử rồi đặt luôn. Thế là cuối tuần mình làm 6 khay. Cốt bông lan mềm ẩm, phết sốt bơ trứng nhà làm, rắc chà bông gà cay và lòng đỏ trứng muối nướng bóp vụn. Sốt mình làm bằng lòng đỏ, dầu ăn và chút sữa đặc, đánh tới khi đặc sệt như mayonnaise. Khay cuối cùng mình cắt miếng vuông xếp vào hộp, chia cho mấy bác lớn tuổi đầu ngõ. Ai cũng khen béo mà không ngấy.',
    tags: ['banh-bong-lan', 'trung-muoi', 'cha-bong'],
    kind: 'showoff',
    comments: [
      'Chà bông gà cay rắc lên nhìn hấp dẫn quá, mặn ngọt cân bằng chắc ngon lắm.',
      'Trứng muối bạn nướng bao lâu cho bùi?',
      'Có hàng xóm như bạn thì ai cũng mê.',
      'Sốt bơ trứng tự đánh thì thơm hơn mua sẵn nhiều.',
      'Khay 25x25 cắt được bao nhiêu miếng vậy bạn?',
    ],
  },
  {
    title: 'Kem bơ Thụy Sĩ bị vón như phô mai tươi khi cho bơ vào',
    content:
      'Mình đánh meringue Thụy Sĩ rất đẹp, bóng mịn và chóp cứng. Nhưng khi cho bơ vào từng miếng thì hỗn hợp bỗng vón cục, lổn nhổn như phô mai tươi, có chút nước rỉ ra. Mình hoảng quá nên dừng lại, chưa dám đổ đi. Bơ mình lấy từ tủ lạnh ra khoảng 30 phút. Mẻ kem này còn cứu được không ạ?',
    tags: ['hoi-dap', 'kem-bo', 'banh-kem'],
    kind: 'question',
    comments: [
      [
        'Cứu được! Cứ tiếp tục đánh ở tốc độ vừa thêm 5–10 phút, phần lớn trường hợp kem sẽ tự mịn lại. Vón là giai đoạn bình thường.',
        [
          '@author: Thật hả bạn, mình tưởng hỏng rồi nên dừng ngay.',
          'Thật đó, rất nhiều người đổ đi oan. Đánh tiếp tới khi nghe tiếng kem đập vào thành âu đều đều là mịn.',
        ],
      ],
      'Nếu đánh lâu mà vẫn vón và lạnh thì là do kem quá lạnh, hơ nhẹ thành âu bằng khăn ấm hoặc máy sấy tóc 10 giây rồi đánh tiếp.',
      'Nếu kem chảy lỏng như súp thì ngược lại, kem quá nóng, cho âu vào ngăn mát 15 phút rồi đánh lại.',
      'Đợi meringue nguội hẳn về khoảng 25 độ mới cho bơ, sờ thành âu không còn ấm.',
    ],
  },
  {
    title: 'Làm bánh mùa nồm ẩm miền Bắc: mấy điều mình ước đã biết sớm',
    content:
      'Mỗi năm cứ tới tháng 2, tháng 3 là bếp nhà mình ẩm ướt, sàn nhà đổ mồ hôi, bánh làm ra cũng khác hẳn. Mình tổng hợp lại vài kinh nghiệm:\n- Bột mì hút ẩm từ không khí, nên giảm 5–10% lượng nước trong công thức bánh mì, thêm dần nếu bột khô.\n- Meringue và macaron rất khó lên, hãy chọn làm vào buổi trưa và bật máy hút ẩm hoặc điều hòa chế độ khô.\n- Bánh quy ra lò để nguội trên giá lưới rồi cho ngay vào hộp kín có gói hút ẩm.\n- Đường bột vón cục thì rây lại trước khi dùng.\n- Bột mì, bột hạnh nhân, ca cao chuyển hết vào hũ kín có gioăng.\nMùa nồm thì ưu tiên làm bánh mì, bánh hấp, ít khi thất bại hơn bánh cần độ khô.',
    tags: ['meo-lam-banh', 'thoi-tiet', 'bao-quan'],
    kind: 'tip',
    comments: [
      'Giảm nước bột bánh mì mùa nồm là chuẩn, mình từng làm theo công thức mà bột nhão nhoét.',
      'Bạn dùng máy hút ẩm loại bao nhiêu lít cho bếp vậy?',
      'Miền Nam mùa mưa cũng y như vậy, cảm ơn bạn.',
      'Gói hút ẩm nhớ dùng loại an toàn thực phẩm nhé mọi người.',
    ],
  },
  {
    title: 'Bánh cưới 2 tầng cho đám cưới em gái',
    content:
      'Em gái mình cưới tháng trước và nhất quyết muốn chị làm bánh cưới. Mình chưa từng làm bánh nhiều tầng nên tập trước 2 lần bằng bánh nhỏ. Bánh gồm tầng dưới 20cm vị vani mâm xôi, tầng trên 15cm vị chocolate cam. Phủ kem bơ trắng ngà, vuốt mặt gợn sóng nhẹ, trang trí hoa baby trắng và lá bạch đàn tươi. Mình dùng 4 ống hút trà sữa cắm vào tầng dưới làm trụ đỡ để tầng trên không lún. Lúc em gái và em rể cắt bánh, mình đứng sau bàn tiệc mà tim đập thình thịch, sợ bánh nghiêng. May là mọi thứ suôn sẻ và khách ăn hết sạch.',
    tags: ['banh-cuoi', 'banh-kem', 'khoe-banh'],
    kind: 'showoff',
    comments: [
      'Ống hút trà sữa làm trụ đỡ, mẹo này hay mà rẻ quá.',
      [
        'Bạn vận chuyển bánh 2 tầng tới tiệc thế nào?',
        [
          '@author: Mình chở riêng từng tầng trong hộp, tới nơi mới ráp và trang trí hoa. Mang theo túi bắt kem để sửa lại chỗ trầy.',
        ],
      ],
      'Hoa baby với lá bạch đàn nhìn mộc mạc mà sang, đúng kiểu bánh cưới bây giờ.',
      'Bánh cưới do chị gái làm, ý nghĩa hơn bất kỳ chiếc bánh nào mua ngoài.',
      'Vani mâm xôi tầng dưới nghe ngon quá.',
    ],
  },
  {
    title: 'Bánh mì que và pate của Bánh Mì Sài Gòn Xưa: đúng vị tuổi thơ',
    content:
      'Mình là dân Sài Gòn ra Hà Nội làm việc, thèm bánh mì que lâu rồi nên đặt thử combo 20 bánh mì que và một hũ pate gan của Bánh Mì Sài Gòn Xưa. Bánh mì que mỏng, dài, vỏ giòn rụm khi nướng lại, ruột rỗng vừa đủ để phết pate. Pate béo, mịn, thơm tiêu và hành phi, không bị tanh gan. Bánh được hút chân không và giao kèm hướng dẫn hâm lò 180 độ 5 phút. Ăn miếng đầu tiên là nhớ ngay mấy xe bánh mì que gần trường cấp hai. Hũ pate 300g hơi nhỏ so với 20 cái bánh, mong shop có combo pate lớn hơn.',
    tags: ['review', 'banh-mi', 'pate'],
    kind: 'review',
    comments: [
      'Bánh mì que phết pate, rưới chút tương ớt là đúng vị Sài Gòn.',
      'Bánh hút chân không thì để được bao lâu vậy bạn?',
      'Đọc review mà thèm ghê, đặt liền thôi.',
      'Góp ý combo pate lớn hơn hợp lý, mình cũng thấy pate hết trước bánh.',
    ],
  },
  {
    title: 'Mẹ mình đi học làm bánh ở tuổi 55',
    content:
      'Mẹ mình về hưu được nửa năm thì bắt đầu buồn chán, suốt ngày chỉ xem tivi. Mình đăng ký cho mẹ một khóa làm bánh cơ bản 8 buổi ở trung tâm gần nhà, nghĩ mẹ đi cho vui. Ai ngờ mẹ học nghiêm túc hơn cả mình hồi đi học, về nhà ghi chép lại vào vở, buổi nào cũng chụp ảnh gửi vào nhóm gia đình. Bây giờ mẹ làm bánh bông lan, bánh flan và bánh quy đều ngon, tháng nào cũng nướng bánh mang lên chùa và tặng mấy bà bạn tập dưỡng sinh. Mẹ bảo đầu óc minh mẫn hẳn vì phải nhớ công thức. Mình chưa bao giờ thấy mẹ vui như bây giờ.',
    tags: ['cau-chuyen', 'hoc-lam-banh', 'gia-dinh'],
    kind: 'story',
    comments: [
      'Đọc mà muốn đăng ký cho bố mẹ mình đi học luôn.',
      [
        'Mẹ bạn học có khó theo kịp các bạn trẻ không?',
        [
          '@author: Mẹ nói lúc đầu hơi chậm, nhưng cô giáo kiên nhẫn và các bạn cùng lớp hay giúp. Giờ mẹ còn chỉ ngược lại cho mấy bạn trẻ cách đánh trứng bằng tay haha.',
        ],
      ],
      'Làm bánh tặng chùa và bạn bè, mẹ bạn sống ý nghĩa quá.',
      'Món quà tuyệt nhất cho cha mẹ về hưu là một sở thích mới.',
    ],
  },
  {
    title: 'Bánh mì gối nướng xong bị lõm hai bên hông',
    content:
      'Bánh mì gối mình làm khuôn 450g, nở cao đẹp, lúc ra lò thấy ổn. Nhưng để nguội chừng 15 phút thì hai bên hông bị thót vào như cái eo, phần đáy cũng hơi ẩm. Mình nướng 175 độ 30 phút, có đậy nắp. Mình đổ bánh ra giá ngay khi lấy khỏi lò. Lỗi này do đâu và có cách khắc phục không ạ?',
    tags: ['hoi-dap', 'banh-mi-goi', 'banh-mi'],
    kind: 'question',
    comments: [
      'Hiện tượng này thường do bánh chưa chín đủ, thành bánh còn yếu nên khi hơi nước bên trong co lại thì hông bị hóp vào. Thử tăng lên 35–38 phút.',
      'Ngay khi ra lò, gõ mạnh khuôn xuống bàn một cái để hơi nước thoát ra, rồi mới đổ bánh ra giá.',
      'Ủ lần 2 quá lâu cũng gây lõm hông, bột mất sức nâng đỡ. Bánh đậy nắp thì ủ tới khi bột cách miệng khuôn khoảng 1cm là được.',
      'Lượng bột nhiều quá so với khuôn cũng là một nguyên nhân, kiểm tra lại dung tích khuôn nhé.',
    ],
  },
  {
    title: 'Tính giá bán bánh nhà làm sao cho không lỗ',
    content:
      'Nhiều bạn mới nhận đơn hay chỉ tính tiền nguyên liệu rồi nhân đôi, làm một thời gian mới thấy không có lãi. Đây là cách mình tính:\n- Nguyên liệu: tính theo gram thực dùng, kể cả thứ nhỏ như vani, muối, giấy nến.\n- Bao bì: hộp, đế, nến, thiệp, túi. Phần này có khi chiếm 15–20% giá vốn.\n- Điện, gas: ước tính theo số giờ chạy lò.\n- Công làm: tính số giờ bỏ ra nhân với mức lương bạn mong muốn mỗi giờ.\n- Hao hụt: cộng thêm 5–10% cho bánh hỏng, thử nghiệm.\nTổng các mục trên mới là giá vốn, sau đó cộng lợi nhuận mong muốn. Ghi lại vào một bảng tính để lần sau chỉ cần cập nhật giá nguyên liệu.',
    tags: ['meo-lam-banh', 'kinh-doanh', 'ban-online'],
    kind: 'tip',
    comments: [
      'Phần công làm là cái mình hay quên nhất, cứ nghĩ công mình là miễn phí.',
      [
        'Bạn có mẫu bảng tính chia sẻ không?',
        [
          '@author: Mình làm đơn giản lắm, mỗi bánh một trang, cột tên nguyên liệu, giá mua, khối lượng mua, khối lượng dùng, thành tiền. Bạn tự lập theo vài phút là xong.',
        ],
      ],
      'Bao bì chiếm 15–20% là thật, hộp bánh kem bây giờ không rẻ đâu.',
      'Tính đúng rồi mới dám nói giá với khách, cảm ơn bạn.',
    ],
  },
  {
    title: 'Mẻ tart trứng Bồ Đào Nha cháy sém đúng điệu',
    content:
      'Món mình thèm nhất sau chuyến du lịch là tart trứng kiểu Bồ Đào Nha với mặt cháy sém lốm đốm. Lò nhà mình chỉ lên tối đa 230 độ, nên mình đặt khay ở tầng trên cùng và nướng 15 phút. Vỏ bánh mình làm từ bột ngàn lớp cuộn tròn rồi cắt khoanh, ấn vào khuôn bằng ngón tay cái nhúng nước. Nhân kem trứng có vỏ chanh và quế, nấu sơ trên bếp cho hơi sánh. Ra lò mặt bánh có những đốm nâu đen y như mình nhớ, vỏ giòn tách lớp, nhân run run khi lắc nhẹ. Mẻ 12 cái, chưa kịp chụp đủ ảnh thì đã hết 5.',
    tags: ['tart-trung', 'banh-ngan-lop', 'khoe-banh'],
    kind: 'showoff',
    comments: [
      'Đốm cháy sém đẹp quá, lò 230 độ mà làm được vậy là khéo lắm.',
      'Vỏ bánh bạn dùng bột ngàn lớp tự cán hay mua sẵn?',
      'Ấn vỏ bằng ngón tay nhúng nước là kỹ thuật chuẩn, vỏ mỏng dần lên thành rất đẹp.',
      'Chưa kịp chụp đã hết 5 cái, chứng tỏ ngon thật rồi.',
    ],
  },
  {
    title: 'Vỏ tart bị co rút và phồng đáy khi nướng mù',
    content:
      'Mình làm vỏ tart bơ khuôn 22cm, cán bột dày khoảng 4mm, ấn vào khuôn rất cẩn thận. Nhưng nướng xong thì thành vỏ co tụt xuống gần một nửa, đáy thì phồng lên như cái gối. Mình có xăm lỗ đáy bằng nĩa nhưng không chặn giấy và đá nướng. Có phải do bột chưa nghỉ đủ không ạ?',
    tags: ['hoi-dap', 'tart', 'banh-phap'],
    kind: 'question',
    comments: [
      [
        'Co rút thường do gluten bị kéo căng khi cán và ấn khuôn. Sau khi lót khuôn, cho vào ngăn đá 20–30 phút rồi mới nướng, vỏ sẽ giữ form tốt hơn nhiều.',
        [
          '@author: Mình chỉ cho bột vào tủ lạnh trước khi cán, sau khi lót khuôn thì nướng luôn.',
          'Lần nghỉ sau khi lót khuôn mới là quan trọng nhất đó bạn.',
        ],
      ],
      'Lót giấy nến và đổ đầy đá nướng hoặc đậu khô vào, đầy tới sát mép thì thành mới không tụt.',
      'Khi ấn vào khuôn đừng kéo bột, hãy nhấc mép bột lên và để nó rơi xuống tự nhiên vào góc khuôn.',
      'Để dư một chút mép bột trên thành khuôn, nướng xong mới cắt bằng, phòng trường hợp co.',
      'Nhồi bột vỏ tart quá kỹ cũng làm gluten phát triển, chỉ trộn tới khi bột vừa quyện là dừng.',
    ],
  },
  {
    title: 'Bánh in và bánh pía của Bánh Quê Hương: vị ngon nhưng giao hơi chậm',
    content:
      'Mình đặt một set bánh quê gồm bánh in nhân đậu xanh, bánh pía sầu riêng trứng muối và bánh khô mè để làm quà cho đồng nghiệp người nước ngoài. Bánh in mềm mịn, thơm mùi bột nếp rang, nhân đậu xanh bùi mà không quá ngọt. Bánh pía vỏ nhiều lớp mỏng, nhân sầu riêng thơm đậm, có lòng đỏ trứng muối nguyên viên. Hộp quà đóng gói đẹp, có ghi tên từng loại bánh bằng cả tiếng Việt và tiếng Anh. Điểm trừ là đơn của mình giao chậm 2 ngày so với hẹn, shop có nhắn xin lỗi và giải thích do đơn tăng đột biến. Mình vẫn đánh giá cao chất lượng bánh và sẽ đặt sớm hơn lần sau.',
    tags: ['review', 'banh-dan-gian', 'qua-tang'],
    kind: 'review',
    comments: [
      'Ghi tên bánh song ngữ là chi tiết rất tinh tế khi làm quà cho người nước ngoài.',
      'Đồng nghiệp nước ngoài có ăn được bánh pía sầu riêng không bạn?',
      'Mùa cao điểm thì đặt sớm cả tuần là chắc nhất.',
      'Shop chủ động xin lỗi là thái độ tốt, mình cũng sẽ ủng hộ.',
    ],
  },
  {
    title: 'Có cần rây bột không? Khi nào bắt buộc, khi nào bỏ qua được',
    content:
      'Hồi đầu mình rây mọi thứ, mất thời gian và rửa rây cũng mệt. Sau này mình rút ra:\n- Bắt buộc rây: macaron (bột hạnh nhân và đường bột), chiffon, bánh bông lan, génoise, ca cao, matcha, đường bột làm icing. Những thứ này hay vón hoặc cần thật mịn và nhẹ.\n- Nên rây chung: bột mì với bột nở, baking soda, muối để phân bố đều.\n- Có thể bỏ qua: bột bánh mì, bột làm cookie, bánh quy giòn vì sẽ nhào trộn kỹ sau đó.\nMẹo: rây trực tiếp lên một tờ giấy nến, sau đó cầm hai mép giấy đổ vào âu, đỡ phải rửa thêm bát.',
    tags: ['meo-lam-banh', 'co-ban', 'bot-mi'],
    kind: 'tip',
    comments: [
      'Rây lên giấy nến là mẹo mình dùng hằng ngày, đỡ được bao nhiêu chén bát.',
      [
        'Bột ca cao vón cục cứng quá rây không lọt thì làm sao bạn?',
        [
          '@author: Bóp nhẹ bằng muỗng trên mặt rây, hoặc trộn ca cao với một phần đường rồi rây chung, đường giúp tách các cục vón.',
        ],
      ],
      'Mình từng bỏ qua rây ca cao làm brownie, kết quả có mấy cục ca cao khô nằm trong bánh.',
      'Thông tin gọn gàng dễ hiểu, cảm ơn bạn.',
    ],
  },
  {
    title: 'Chiếc bánh sinh nhật đổ nhào trên đường giao và bài học đắt giá',
    content:
      'Đó là đơn bánh kem 3 tầng đầu tiên mình nhận, cho tiệc sinh nhật 1 tuổi của một bé. Mình tự chở bằng xe máy, đặt hộp bánh ở sàn trước. Đến một đoạn đường đang sửa, xe xóc mạnh và mình nghe tiếng bịch trong hộp. Mở ra thì tầng trên đã trượt nghiêng, kem bết vào thành hộp. Mình đứng bên đường gọi cho khách, giọng run run xin lỗi. Khách thông cảm cho mình thêm 2 tiếng, mình chạy về làm lại tầng trên và lần này gọi taxi. Từ đó mình luôn cắm trụ đỡ xuyên tầng, làm lạnh bánh thật kỹ, và không bao giờ tự chở bánh nhiều tầng bằng xe máy nữa.',
    tags: ['cau-chuyen', 'nhan-don', 'banh-kem'],
    kind: 'story',
    comments: [
      'Đọc mà thót tim theo, khách hàng thông cảm cho bạn là may lắm.',
      'Trụ đỡ xuyên tầng là sao bạn, có thể giải thích thêm không?',
      'Ai làm bánh cũng có một lần như vậy, quan trọng là bạn đã xử lý rất trách nhiệm.',
      'Bánh nhiều tầng thì nên dùng ô tô và đặt bánh trên tấm chống trượt ở sàn xe.',
      'Làm lại trong 2 tiếng là quá đỉnh rồi.',
    ],
  },
  {
    title: 'Bánh mì nhà làm có mùi men chua nồng, ăn không ngon',
    content:
      'Bánh mì mình làm nở đẹp, ruột mềm nhưng có mùi men rất nồng, hơi chua, như mùi bia. Chồng mình ăn xong bảo không quen. Công thức mình dùng 500g bột và 10g men khô, ủ lần 1 khoảng 2 tiếng ở nhiệt độ phòng tầm 32 độ. Có phải mình dùng quá nhiều men không ạ?',
    tags: ['hoi-dap', 'banh-mi', 'men-banh'],
    kind: 'question',
    comments: [
      [
        '10g men khô cho 500g bột ở 32 độ là khá nhiều. Trời nóng thì giảm còn 5–6g, ủ đến khi bột nở gấp đôi là dừng, đừng ủ theo giờ.',
        [
          '@author: Bột nhà mình 1 tiếng đã nở gấp đôi rồi mà mình vẫn đợi đủ 2 tiếng.',
          'Đúng rồi, ủ quá lâu là men lên men quá đà, sinh ra mùi chua và mùi rượu.',
        ],
      ],
      'Thử ủ lạnh: nhào xong cho bột vào ngăn mát qua đêm, men hoạt động chậm nên mùi thơm dịu và vị ngon hơn hẳn.',
      'Dùng nước lạnh thay nước ấm khi nhào bột trong ngày nóng cũng giúp kiểm soát tốc độ lên men.',
      'Một số loại men khô cũng có mùi đậm hơn, đổi thử loại men khác xem sao.',
    ],
  },
  {
    title: 'Ngôi nhà bánh gừng đầu tiên cho mùa Noel',
    content:
      'Năm nay mình cùng hai đứa con làm một ngôi nhà bánh gừng để trang trí bàn ăn dịp Noel. Mình nướng các tấm tường và mái từ trước một ngày cho khô cứng. Keo dán là icing lòng trắng trứng đánh với đường bột thật đặc, mình dùng lon nước ngọt chống tạm các bức tường cho tới khi khô. Hai đứa nhỏ phụ trách mái nhà, gắn kẹo dẻo, kẹo bạc hà và vẽ băng tuyết trắng dọc mép mái. Cửa sổ mình làm bằng kẹo cứng đập vụn, nướng chảy trong khung nên trong suốt như kính. Ngôi nhà hơi nghiêng một chút nhưng cả nhà đều thấy nó đẹp nhất thế giới.',
    tags: ['noel', 'banh-gung', 'tre-em'],
    kind: 'showoff',
    comments: [
      'Cửa sổ bằng kẹo cứng nướng chảy, ý tưởng hay quá, nhìn như kính thật.',
      'Nhà bánh gừng xong rồi có ăn được không hay chỉ để trưng?',
      'Dùng lon nước ngọt chống tường là mẹo thông minh.',
      'Nghiêng một chút mới có hồn, nhìn ấm cúng quá.',
      'Năm sau mình cũng muốn làm cùng con, lưu lại bài này.',
    ],
  },
  {
    title: 'Đun chảy sô cô la không bị khét, không bị vón',
    content:
      'Sô cô la rất dễ bị khét hoặc bị đặc quánh, vón cục khi đun. Vài nguyên tắc mình luôn tuân theo:\n- Băm nhỏ sô cô la cho đều để chảy cùng lúc.\n- Đun cách thủy: nồi nước chỉ hơi lăn tăn, đáy bát không chạm nước, tắt bếp khi sô cô la tan được 2/3 rồi khuấy cho tan hết.\n- Nếu dùng lò vi sóng: mỗi lần 20–30 giây ở mức vừa, lấy ra khuấy rồi mới quay tiếp.\n- Tuyệt đối không để giọt nước hay hơi nước lọt vào, chỉ một chút là sô cô la bị đặc quánh.\n- Sô cô la trắng dễ cháy nhất, nên đun ở nhiệt thấp hơn và kiên nhẫn hơn.\nLỡ bị đặc quánh thì thêm 1 muỗng cà phê dầu ăn hoặc bơ, khuấy đều có thể cứu được để làm sốt hay ganache.',
    tags: ['meo-lam-banh', 'chocolate', 'co-ban'],
    kind: 'tip',
    comments: [
      'Tắt bếp khi tan 2/3 là mẹo quan trọng, mình hay đun tới tan hết nên sô cô la bị quá nhiệt.',
      [
        'Sô cô la phủ bánh để khô mà không bị mờ có phải tempering không bạn?',
        [
          '@author: Đúng rồi, muốn bóng và giòn tách thì cần tempering. Cách dễ nhất là đun tan 2/3 lượng sô cô la tới 45 độ rồi cho 1/3 còn lại vào khuấy cho tới khi hạ xuống khoảng 31–32 độ với sô cô la đen.',
        ],
      ],
      'Sô cô la trắng của mình từng cháy vàng trong lò vi sóng chỉ sau 1 phút.',
      'Thìa và bát phải khô tuyệt đối, cảm ơn bạn nhắc.',
    ],
  },
  {
    title: 'Combo nguyên liệu bánh Trung Thu của Hoa Sen Bakery cho người mới',
    content:
      'Năm nay lần đầu tự làm bánh nướng nên mình mua combo nguyên liệu của Hoa Sen Bakery cho 12 bánh 150g. Combo có bột bánh nướng, nước đường bánh nướng đã nấu sẵn, nước tro tàu, nhân đậu xanh, 12 lòng đỏ trứng muối và một khuôn lò xo kèm 4 mặt hoa văn. Mọi thứ được chia sẵn đúng định lượng, kèm tờ hướng dẫn từng bước rất dễ hiểu. Nước đường để lâu năm nên màu vàng nâu đẹp, vỏ bánh sau hồi dầu mềm bóng. Nhân đậu xanh hơi ngọt so với khẩu vị nhà mình, lần sau mình sẽ mua nhân riêng loại ít ngọt. Với người mới như mình thì combo này giúp tiết kiệm rất nhiều thời gian đi mua lẻ.',
    tags: ['review', 'trung-thu', 'nguyen-lieu'],
    kind: 'review',
    comments: [
      'Combo chia sẵn như vậy hợp người mới quá, đỡ phải mua cả chai nước đường to dùng không hết.',
      'Khuôn lò xo trong combo có chắc chắn không bạn?',
      'Trứng muối sẵn trong combo có tanh không bạn?',
      'Nhân ít ngọt thì nhiều shop có bán riêng, bạn tìm thử nhé.',
    ],
  },
  {
    title: 'Tự xay đường cát thành đường bột để làm icing được không?',
    content:
      'Mình cần làm icing trang trí bánh quy nhưng ở nhà hết đường bột, cửa hàng gần nhà cũng không có. Mình có máy xay sinh tố và cối xay khô. Tự xay đường cát thì có mịn như đường bột mua không, và có cần thêm bột bắp như loại bán sẵn không ạ? Mình sợ icing bị sạn.',
    tags: ['hoi-dap', 'icing', 'thay-the-nguyen-lieu'],
    kind: 'question',
    comments: [
      [
        'Được, dùng cối xay khô xay khoảng 1–2 phút, để yên vài phút cho bụi đường lắng rồi mới mở nắp. Sau đó rây lại, phần hạt còn sót thì xay tiếp.',
        [
          '@author: Cối xay khô nhà mình hơi nhỏ, xay từng mẻ bao nhiêu là vừa?',
          'Mỗi mẻ khoảng 100g thôi, ít thì xay mịn đều hơn và máy không bị nóng.',
        ],
      ],
      'Thêm khoảng 1 muỗng cà phê bột bắp cho mỗi 100g đường để chống vón nếu bạn định để dành, còn dùng ngay thì không cần.',
      'Icing hoàng gia dùng đường tự xay vẫn ổn, chỉ cần rây thật kỹ là không sạn.',
      'Máy xay sinh tố cối to thì đường bị văng lên thành, không mịn bằng cối xay khô đâu.',
    ],
  },
  {
    title: 'Ông xã chưa từng vào bếp và chiếc bánh bông lan méo cho ngày kỷ niệm',
    content:
      'Chồng mình là kiểu người đến luộc trứng cũng phải hỏi bao nhiêu phút. Ngày kỷ niệm 5 năm cưới, anh ấy lén xem video và nhắn hỏi bạn mình cách làm bánh bông lan, trong khi mình đi làm. Tối về mở cửa thấy bếp tràn ngập bột, cái bánh trên bàn thì phồng một bên, xẹp một bên, mặt cháy xém. Anh ấy bảo đây là cái thứ ba, hai cái trước đã vào thùng rác. Bánh hơi khô và ngọt quá tay, nhưng mình ăn hết một nửa và chụp ảnh lại làm hình nền điện thoại. Từ hôm đó, cuối tuần nào hai vợ chồng cũng làm bánh cùng nhau.',
    tags: ['cau-chuyen', 'gia-dinh', 'banh-bong-lan'],
    kind: 'story',
    comments: [
      'Cái thứ ba mới thành, anh nhà kiên trì đáng yêu quá.',
      'Bây giờ anh ấy làm bánh có tiến bộ không bạn?',
      'Làm hình nền điện thoại luôn thì đúng là chiếc bánh vô giá.',
      'Đọc xong muốn đưa cho chồng mình xem để lấy cảm hứng.',
    ],
  },
  {
    title: 'Cupcake cho buổi liên hoan cuối năm lớp mẫu giáo của con',
    content:
      'Cô giáo lớp mẫu giáo của bé Na nhờ phụ huynh góp đồ ăn cho buổi liên hoan cuối năm, mình xung phong làm 30 cái cupcake. Cốt vani mềm ẩm, mình giảm đường xuống còn 70% vì là cho trẻ con. Phần kem phủ là kem phô mai đánh với một ít kem tươi để nhẹ hơn, tạo màu hồng bằng nước củ dền và xanh bằng bột trà xanh. Trên mỗi cái mình cắm một lá cờ nhỏ in hình con vật mà các bé thích. Tới nơi các bé xúm lại chọn, có bạn chọn mãi không được vì bảo cái nào cũng muốn ăn. Bé Na về khoe với cả nhà là mẹ bạn ấy làm bánh ngon nhất lớp.',
    tags: ['cupcake', 'tre-em', 'khoe-banh'],
    kind: 'showoff',
    comments: [
      'Dùng màu tự nhiên cho trẻ con là rất chu đáo.',
      [
        'Kem phô mai trộn kem tươi có giữ form tốt khi mang đi xa không bạn?',
        [
          '@author: Giữ được khoảng 2 tiếng ở nhiệt độ phòng có điều hòa. Mình để cupcake trong hộp có khay đỡ từng chiếc và túi đá bên dưới.',
        ],
      ],
      'Lá cờ hình con vật dễ thương ghê, các bé chắc thích lắm.',
      'Mẹ làm bánh ngon nhất lớp, câu khen này đáng giá hơn mọi lời khen khác.',
      'Giảm đường 70% thì bánh có bị khô không bạn?',
    ],
  },
  {
    title: 'Bánh hỏng đừng vội bỏ: 5 cách biến thất bại thành món ngon',
    content:
      'Làm bánh thì ai cũng có lúc thất bại, nhưng phần lớn bánh hỏng vẫn ăn được nếu biết cách biến tấu. Mấy cách mình hay dùng:\n- Bông lan bị xẹp, nứt: cắt khối vuông, xếp ly với kem tươi và trái cây thành trifle.\n- Cốt bánh khô, vụn: bóp vụn trộn với kem phô mai hoặc ganache, vo viên nhúng sô cô la thành cake pop.\n- Bánh mì bị đặc, không nở: cắt lát mỏng, nướng giòn làm bánh mì bơ tỏi, hoặc làm pudding bánh mì.\n- Cookie bị chảy mỏng: bẻ vụn làm topping cho kem, sữa chua hoặc đế cheesecake.\n- Bánh cuộn bị nứt: cắt khoanh, xếp vào ly như bánh tầng, hoặc phủ thêm lớp kem che đi vết nứt.\nNhiều khi món biến tấu lại được cả nhà khen hơn bánh gốc.',
    tags: ['meo-lam-banh', 'tan-dung', 'nguoi-moi'],
    kind: 'tip',
    comments: [
      'Bánh mì đặc làm pudding bánh mì thì ngon thật, nhà mình còn mong bánh mì hỏng để được ăn haha.',
      'Cake pop có cần que chuyên dụng không bạn?',
      'Mình hay dùng bánh quy chảy làm đế cheesecake, tận dụng triệt để.',
      'Bài này nên ghim lên đầu nhóm cho người mới đỡ nản.',
      'Trifle từ bông lan xẹp là món mình mang đi tiệc nhiều nhất, không ai biết là bánh hỏng.',
    ],
  },
];
