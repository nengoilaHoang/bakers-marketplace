import type { PostData } from './types.js';

/** Community posts where each recipe author shares their own recipe (one post per non-core recipe). */
export const RECIPE_POST_DATA: PostData[] = [
  // ---------------------------------------------------------------- Cakes
  {
    title: 'Bông lan trứng muối sốt phô mai: lần thứ 4 mới ưng',
    content:
      'Ba lần đầu bánh mình toàn bị lõm đáy, cắt ra thấy một lớp ướt sát khuôn. Lần này mình hạ lò còn 150°C, nướng cách thủy thêm 10 phút và để bánh nguội hẳn trong lò hé cửa, cuối cùng bánh đứng dáng, cắt ra mịn từ trên xuống dưới.\nSốt phô mai mình đánh hơi đặc một chút để quét không bị chảy xuống chân bánh. Trứng muối nhớ nướng sơ với chút rượu trắng cho hết tanh rồi mới tán nhỏ. Mẹ mình ăn hai miếng liền, khen béo mà không ngấy. Công thức để dưới, ai làm thử nhớ chụp hình khoe nha!',
    tags: ['bong-lan', 'trung-muoi', 'pho-mai'],
    kind: 'showoff',
    recipeSlug: 'bong-lan-trung-muoi',
    comments: [
      ['Chà bông bạn dùng loại gà hay heo vậy? Mình thấy heo hơi mặn.', ['@author: Mình dùng chà bông gà xé sợi, vị nhạt hơn nên hợp với trứng muối và sốt phô mai nha.']],
      'Nhìn lát cắt mịn quá trời, lưu lại cuối tuần làm liền.',
      'Mình cũng từng bị ướt đáy y chang, hóa ra là do mở lò sớm quá.',
      ['Sốt phô mai để tủ lạnh được mấy ngày bạn ơi?', ['@author: Sốt để hộp kín được 3 ngày, lúc dùng khuấy lại cho mịn là ổn.', 'Mình để 2 ngày vẫn ngon nè.']],
    ],
  },
  {
    title: 'Bánh kem dâu cho sinh nhật mẹ, phủ kem lần đầu không bị lem',
    content:
      'Sinh nhật mẹ năm nay mình quyết tự làm bánh thay vì đặt tiệm. Cốt bánh là gato vani cơ bản, kem tươi đánh bông cứng với chút mascarpone nên đứng form cả buổi tiệc không chảy.\nMấy mẹo mình rút ra:\n- Dâu cắt xong thấm khô bằng giấy, không là nước rỉ ra làm kem bị loang hồng.\n- Cốt bánh để tủ lạnh 30 phút trước khi phủ kem sẽ đỡ vụn.\n- Lớp kem lót mỏng trước, cho lạnh rồi mới phủ lớp ngoài.\nMẹ cắt bánh mà cứ hỏi "con đặt ở đâu vậy", nghe mà vui muốn xỉu.',
    tags: ['banh-kem', 'dau-tay', 'sinh-nhat'],
    kind: 'showoff',
    recipeSlug: 'banh-kem-dau-tuoi',
    comments: [
      'Mẹo thấm khô dâu hay quá, lần trước mình bị loang hồng hết một mặt bánh.',
      'Không có mascarpone thì thay bằng gì được bạn?',
      'Bánh đẹp như ngoài tiệm luôn, mẹ bạn chắc vui lắm.',
      'Kem tươi bạn dùng loại béo bao nhiêu phần trăm vậy?',
      'Lưu lại để sinh nhật bé nhà mình làm thử.',
    ],
  },
  {
    title: 'Tiramisu không cần lò, làm tối nay sáng mai ăn',
    content:
      'Tiramisu là món mình hay làm nhất mỗi khi có khách vì không cần bật lò, chỉ cần tủ lạnh và kiên nhẫn. Bí quyết là nhúng bánh ladyfinger thật nhanh, chừng một giây mỗi mặt thôi, nhúng lâu là bánh nhũn thành cháo.\nMình dùng cà phê phin pha đậm để nguội, thêm một muỗng rum. Lớp kem mascarpone đánh với lòng đỏ đã trụng cách thủy nên ăn yên tâm hơn. Để qua đêm ít nhất 8 tiếng thì các lớp mới quyện vào nhau, cắt ra đứng thẳng thớm.',
    tags: ['tiramisu', 'khong-lo', 'ca-phe'],
    kind: 'share',
    recipeSlug: 'tiramisu',
    comments: [
      ['Không dùng rượu được không bạn? Nhà có con nhỏ.', ['@author: Được nha, bỏ rum đi và thêm chút vani vào cà phê là vẫn thơm.']],
      'Cà phê phin Việt Nam làm tiramisu thơm hơn espresso nhiều luôn.',
      'Mình mua ladyfinger ở siêu thị nhập khẩu, có tiệm nguyên liệu bán lẻ nữa.',
      'Làm theo rồi, khách khen nức nở. Cảm ơn bạn!',
    ],
  },
  {
    title: 'Cheesecake New York mặt không nứt, nhờ ba điều này',
    content:
      'Ai làm cheesecake chắc cũng từng khóc vì mặt bánh nứt toác như ruộng hạn. Mình thử 5 lần mới tìm ra công thức ổn định.\n1. Cream cheese, trứng, kem chua đều để nhiệt độ phòng.\n2. Đánh tốc độ thấp, không đánh bông lên, chỉ cần mịn.\n3. Nướng cách thủy 160°C, xong tắt lò để bánh nguội dần 1 tiếng.\nĐế bánh quy bơ mình nén thật chặt và nướng sơ 10 phút để không bị bở. Bánh đặc, mịn, béo, ăn với mứt việt quất là hết sảy.',
    tags: ['cheesecake', 'new-york', 'pho-mai'],
    kind: 'share',
    recipeSlug: 'cheesecake-new-york',
    comments: [
      'Điều số 2 là chuẩn nhất, mình toàn đánh tốc độ cao nên bánh phồng rồi nứt.',
      'Khuôn đế rời bị rỉ nước khi nướng cách thủy thì sao bạn?',
      'Đế bánh dùng bánh quy gì vậy bạn?',
      'Mặt bánh láng như gương, phục ghê.',
      'Lưu lại, tháng sau sinh nhật chồng làm.',
    ],
  },
  {
    title: 'Japanese cheesecake rung rinh, cuối cùng cũng không bị nứt',
    content:
      'Món này hành mình cả tháng: lần thì nứt mặt, lần thì xẹp, có lần còn bị tách lớp dưới đáy. Mấu chốt hóa ra nằm ở meringue: chỉ đánh tới chóp mềm, nhấc phới lên chóp cong như mỏ chim là dừng.\nMình nướng hai giai đoạn: 140°C trong 20 phút cho bánh nở từ từ, sau đó hạ xuống 120°C thêm 50 phút. Bánh ra lò lắc nhẹ rung rinh mà cắt ra mịn như bông. Bé nhà mình gọi là "bánh mây".',
    tags: ['japanese-cheesecake', 'pho-mai', 'meringue'],
    kind: 'showoff',
    recipeSlug: 'japanese-cheesecake',
    comments: [
      'Chóp mỏ chim là chìa khóa luôn, mình đánh cứng quá nên bánh nứt suốt.',
      ['Lò nhỏ 25 lít làm được không bạn?', ['@author: Được nha, bạn dùng khuôn 18cm và để khay ở tầng dưới cùng, nhiệt giữ nguyên.']],
      'Bánh mây, tên dễ thương ghê.',
      'Mình làm theo, lần đầu đã không nứt. Cảm ơn bạn nhiều!',
    ],
  },
  {
    title: 'Basque burnt cheesecake: cháy mặt mới là đúng điệu',
    content:
      'Đây là cheesecake dễ nhất mình từng làm: không đế, không cách thủy, không sợ nứt. Mặt bánh phải cháy đen sậm mới đúng chất, lần đầu mình sợ quá rút ra sớm nên mặt chỉ vàng, ăn mất hẳn vị caramel đắng nhẹ.\nNướng 220°C khoảng 25–28 phút, lắc khuôn thấy giữa bánh còn rung mạnh là được. Để nguội rồi cho tủ lạnh qua đêm, lõi bánh sánh như kem. Mình làm cho buổi tụ tập cuối năm của công ty, hết sạch trong 10 phút.',
    tags: ['cheesecake', 'basque', 'de-lam'],
    kind: 'share',
    recipeSlug: 'basque-cheesecake',
    comments: [
      'Lò nhà mình chỉ lên tới 200°C, có làm được không?',
      'Ăn lạnh hay ăn ấm ngon hơn bạn?',
      'Giấy nến nhăn nhúm quanh bánh nhìn mộc mạc mà đẹp ghê.',
      'Làm rồi, lõi sánh mịn đúng như mô tả. Ngon xuất sắc.',
      'Mình giảm đường còn 80g vẫn ngọt vừa.',
    ],
  },
  {
    title: 'Red velvet cho Valentine, màu đỏ không bị ngả nâu',
    content:
      'Năm nào Valentine mình cũng làm red velvet tặng anh xã. Năm đầu dùng màu nước nên cốt bánh ra màu đỏ gạch hơi nâu, không đẹp chút nào. Từ đó mình chuyển sang màu gel, chỉ cần một ít là đỏ rực.\nButtermilk mình tự làm bằng sữa tươi trộn giấm, để 10 phút là dùng được. Kem phô mai phải để lạnh trước khi phết, không là chảy lòng thòng. Bánh mềm ẩm, vị cacao thoảng nhẹ, ăn kèm kem phô mai chua chua là hợp nhất.',
    tags: ['red-velvet', 'valentine', 'kem-pho-mai'],
    kind: 'showoff',
    recipeSlug: 'red-velvet',
    comments: [
      'Màu gel đúng là khác hẳn, mình cũng bị đỏ gạch hồi trước.',
      ['Buttermilk dùng giấm táo hay giấm gạo được bạn?', ['@author: Giấm gạo hay nước cốt chanh đều được nha, 1 muỗng canh cho 240ml sữa.']],
      'Anh xã bạn sướng ghê!',
      'Kem phô mai bạn để bao nhiêu đường vậy, mình sợ ngọt.',
    ],
  },
  {
    title: 'Bánh cà rốt óc chó, ẩm mềm cả tuần',
    content:
      'Mình hay làm bánh cà rốt vào mùa mưa, cắt một miếng ăn với trà gừng nóng là thấy đời bình yên. Cà rốt nạo sợi nhỏ, không vắt nước vì chính nước đó làm bánh ẩm.\nÓc chó mình rang sơ 8 phút ở 160°C cho thơm và giòn hơn. Quế với chút hạt nhục đậu khấu là linh hồn của bánh. Bánh để hộp kín trong tủ lạnh ăn cả tuần vẫn mềm, thậm chí ngày thứ hai còn ngon hơn ngày đầu.',
    tags: ['carrot-cake', 'oc-cho', 'mua-mua'],
    kind: 'share',
    recipeSlug: 'carrot-cake',
    comments: [
      'Không có hạt nhục đậu khấu thì bỏ được không bạn?',
      'Thay dầu ăn bằng bơ được không?',
      'Mưa Sài Gòn mà có miếng bánh này thì tuyệt vời.',
      'Mình thêm nho khô vào, cũng ngon lắm.',
    ],
  },
  {
    title: 'Banana bread cứu mấy nải chuối chín nẫu',
    content:
      'Nhà mình mua chuối nhiều quá, chín đen vỏ không ai ăn nên mình đem làm banana bread. Chuối càng chín càng ngọt và thơm, nên đừng tiếc mấy quả lốm đốm đen.\nMình giảm đường còn 80g vì chuối đã ngọt sẵn, thêm một nắm hạt óc chó cho giòn. Bánh nướng 170°C khoảng 55 phút, nếu mặt vàng sớm thì đậy giấy bạc lên. Sáng nào cũng cắt một lát, nướng lại với chút bơ, uống với cà phê sữa, hết ý.',
    tags: ['banana-bread', 'chuoi', 'an-sang'],
    kind: 'share',
    recipeSlug: 'banana-bread',
    comments: [
      'Chuối sứ hay chuối già làm ngon hơn bạn?',
      ['Có thể thay bột mì bằng bột yến mạch không?', ['@author: Bạn thay được tối đa một nửa thôi nha, thay hết bánh sẽ bị đặc và nặng.']],
      'Nướng lại với bơ là ý tưởng hay quá.',
      'Nhà mình cũng hay dư chuối, cảm ơn bạn chia sẻ.',
      'Làm rồi, thơm cả nhà. Bánh nứt mặt đẹp y hình.',
    ],
  },
  {
    title: 'Lemon pound cake thơm vỏ chanh, quét siro cho ẩm',
    content:
      'Mình mê vị chanh nên công thức này dùng cả vỏ lẫn nước cốt. Vỏ chanh mình chà với đường bằng tay trước để tinh dầu tiết ra, mùi thơm khác hẳn so với chỉ trộn vào bột.\nBánh vừa ra lò còn nóng mình đục vài lỗ tăm rồi quét siro chanh, để nguội rồi mới rưới lớp glaze đường bột. Lần đầu mình quét siro khi bánh nguội nên không thấm, phí cả chén siro. Bánh chặt, ẩm, chua ngọt cân bằng, hợp mang đi picnic.',
    tags: ['pound-cake', 'chanh', 'tea-time'],
    kind: 'share',
    recipeSlug: 'lemon-pound-cake',
    comments: [
      'Mẹo chà vỏ chanh với đường hay thật, thơm khác hẳn.',
      'Dùng chanh vàng hay chanh xanh bạn?',
      'Mình làm cho buổi tea party, ai cũng hỏi công thức.',
    ],
  },
  {
    title: 'Bông lan cuộn kem dâu, cuộn không nứt nhờ mẹo cuộn nóng',
    content:
      'Cuộn bánh là nỗi sợ của mình suốt một năm trời, cứ cuộn là nứt toác. Rồi mình học được cách cuộn khi bánh còn ấm: lót giấy nến, cuộn nhẹ cả giấy lại để định hình, chờ nguội mới mở ra phết kem.\nCốt bánh nướng 180°C chỉ 12 phút thôi, nướng lâu là khô và giòn mép, cuộn kiểu gì cũng gãy. Kem tươi mình trộn mứt dâu cho có màu hồng nhẹ, thêm dâu tươi cắt hạt lựu. Làm tặng bạn thân hôm cô ấy về nhà mới.',
    tags: ['banh-cuon', 'dau-tay', 'bong-lan'],
    kind: 'showoff',
    recipeSlug: 'bong-lan-cuon-dau',
    comments: [
      ['Khay nướng bạn dùng kích thước bao nhiêu?', ['@author: Khay 28x28cm nha, khay to hơn thì bánh mỏng và nướng nhanh hơn.']],
      'Cuộn nóng là chân ái, mình cũng thử rồi, không nứt nữa.',
      'Đường xoắn ốc đẹp quá trời.',
      'Bạn có dùng siro quét bánh không?',
    ],
  },
  {
    title: 'Bánh cuộn matcha đậu đỏ, vị Nhật mà nguyên liệu dễ kiếm',
    content:
      'Mình làm món này vì nhớ vị bánh cuộn ăn hồi đi Nhật. Matcha mình rây hai lần với bột để không bị vón, màu xanh lên đều và đẹp.\nĐậu đỏ mình tự nấu, ngâm qua đêm rồi hầm với đường phèn tới khi mềm bở, sên cho sệt lại. Lần đầu đậu còn nhiều nước làm kem bị chảy, lần sau mình sên kỹ hơn thì ổn. Vị matcha đắng nhẹ, kem béo, đậu bùi ngọt, ăn với trà nóng là đúng bài.',
    tags: ['matcha', 'dau-do', 'banh-cuon'],
    kind: 'share',
    recipeSlug: 'matcha-roll-dau-do',
    comments: [
      'Matcha loại nào làm bánh không bị đắng gắt bạn?',
      'Đậu đỏ đóng lon dùng được không?',
      'Tự nấu đậu thì ngon hơn hẳn, mua sẵn hay bị ngọt quá.',
      'Màu xanh đẹp quá, lưu lại.',
      'Mình thêm chút mascarpone vào kem, béo hơn mà vẫn hợp.',
    ],
  },
  {
    title: 'Black Forest cho đám cưới bạn thân, ba tầng mà không đổ',
    content:
      'Bạn thân cưới, mình xung phong làm bánh. Black Forest là món cô ấy thích nhất hồi đại học. Mình nướng cốt chocolate trước một ngày, bọc màng thực phẩm để qua đêm cho bánh ổn định, sáng hôm sau cắt lớp dễ hơn hẳn.\nAnh đào ngâm siro mình mua lọ, giữ lại siro để quét cốt bánh, thêm chút kirsch cho đúng vị. Chocolate bào phủ ngoài mình dùng dao cạo trên thanh chocolate để ở nhiệt độ phòng, ra vụn cong rất đẹp. Bánh được cô dâu khen nhiều hơn cả váy cưới, haha.',
    tags: ['black-forest', 'chocolate', 'dam-cuoi'],
    kind: 'showoff',
    recipeSlug: 'black-forest',
    comments: [
      'Bào chocolate bằng dao ra vụn cong đẹp thiệt, mình dùng nạo ra vụn nát.',
      ['Không có kirsch thay bằng gì bạn?', ['@author: Bỏ hẳn cũng được, hoặc thêm chút rum. Siro anh đào là đủ thơm rồi.']],
      'Bánh cưới tự làm ý nghĩa ghê.',
      'Anh đào mua ở đâu vậy bạn?',
    ],
  },
  {
    title: 'Bánh Opera: 7 lớp, 2 ngày và rất nhiều kiên nhẫn',
    content:
      'Đây là món khó nhất mình từng làm. Bảy lớp gồm joconde hạnh nhân, siro cà phê, kem bơ cà phê và ganache chocolate, lớp nào cũng phải mỏng và phẳng.\nMình chia ra hai ngày: ngày đầu nướng joconde và nấu kem bơ, ngày sau lắp ráp và tráng gương. Mẹo quan trọng là để lạnh từng lớp trước khi phết lớp kế, không là các lớp trộn vào nhau. Cắt bằng dao nhúng nước nóng lau khô, mỗi nhát một lần lau. Thành quả là những lát cắt sọc vằn đẹp như ngoài tiệm Pháp.',
    tags: ['opera', 'banh-phap', 'ca-phe'],
    kind: 'showoff',
    recipeSlug: 'opera-cake',
    comments: [
      'Lát cắt đẹp như sách giáo khoa luôn. Ngưỡng mộ.',
      'Bột hạnh nhân mua ở đâu được giá tốt bạn?',
      'Hai ngày cho một cái bánh, phải yêu nghề lắm mới làm.',
      'Kem bơ kiểu Pháp hay kiểu Ý bạn?',
      'Lớp tráng gương láng quá trời.',
    ],
  },
  {
    title: 'Castella Đài Loan lắc lư, nướng cách thủy là bắt buộc',
    content:
      'Hồi trước thấy video bánh castella khổng lồ lắc lư mình mê lắm, về làm thử thì bánh nứt và co lại một nửa. Sau đó mình mới hiểu bột phải được trụng bằng dầu nóng (phương pháp tangzhong kiểu dầu) để bánh ẩm và mềm.\nMình nướng cách thủy 150°C khoảng 60 phút, khay nước nóng ngay từ đầu. Bánh ra lò thả từ độ cao 10cm xuống bàn để thoát hơi, nhờ vậy không bị co. Cắt khối vuông chia cho hàng xóm, ai cũng hỏi mua ở đâu.',
    tags: ['castella', 'dai-loan', 'bong-lan'],
    kind: 'share',
    recipeSlug: 'castella-dai-loan',
    comments: [
      'Thả bánh xuống bàn để thoát hơi, mẹo này hay quá.',
      ['Khuôn gỗ hay khuôn nhôm bạn dùng?', ['@author: Mình dùng khuôn nhôm vuông 20cm lót giấy nến cao hơn thành khuôn 3cm nha.']],
      'Bánh mềm xốp nhìn muốn cắn một miếng.',
      'Mình làm lần đầu bị nhăn da mặt, chắc do lò nóng quá.',
    ],
  },
  {
    title: 'Mousse xoài chanh leo mát lạnh cho ngày nắng',
    content:
      'Sài Gòn nắng muốn chảy mỡ, mình chỉ thèm món gì lạnh lạnh chua chua. Mousse xoài chanh leo là chân ái: xoài cát chín ngọt, chanh leo chua thơm, gelatin vừa đủ để mousse mềm mà vẫn đứng khuôn.\nLần đầu mình cho gelatin vào hỗn hợp xoài lạnh nên bị vón cục. Giờ mình luôn hòa gelatin với một ít puree ấm trước rồi mới trộn phần còn lại. Lớp thạch chanh leo trên mặt đổ khi mousse đã đông, để có đường ranh rõ nét. Mẹ mình bảo ăn như ăn kem.',
    tags: ['mousse', 'xoai', 'chanh-leo'],
    kind: 'share',
    recipeSlug: 'mousse-xoai-chanh-leo',
    comments: [
      'Xoài cát Hòa Lộc làm thơm nhất, đúng chuẩn.',
      'Gelatin lá với gelatin bột quy đổi sao bạn?',
      'Lớp thạch trên mặt bóng đẹp quá.',
      'Làm cho buổi tiệc hè, hết sạch.',
    ],
  },
  {
    title: 'Chocolate lava: chảy hay không là ở phút thứ 12',
    content:
      'Món tráng miệng mình làm khi muốn gây ấn tượng mà không có nhiều thời gian. Bột trộn trong 10 phút, nướng đúng 12 phút ở 200°C. Lố một phút là lõi đặc lại, thành brownie luôn.\nMình đã đốt 4 cái bánh để tìm đúng thời gian cho lò nhà mình, nên khuyên mọi người nướng thử một cái trước. Khuôn nhớ phết bơ kỹ và rắc bột cacao để bánh tuột ra nguyên vẹn. Ăn nóng với một viên kem vani, chocolate chảy tràn ra đĩa, anh xã mê tít.',
    tags: ['chocolate', 'lava-cake', 'trang-mieng'],
    kind: 'share',
    recipeSlug: 'chocolate-lava',
    comments: [
      ['Chuẩn bị trước rồi để tủ lạnh được không bạn?', ['@author: Được nha, đổ bột vào khuôn rồi để tủ lạnh tối đa 1 ngày, lúc nướng cộng thêm 2 phút.']],
      'Nướng thử một cái trước là lời khuyên vàng.',
      'Chocolate dark bao nhiêu phần trăm thì hợp bạn?',
      'Làm hôm kỷ niệm ngày cưới, chồng khen như nhà hàng.',
      'Mình dùng nồi chiên không dầu 190°C 10 phút cũng chảy ngon.',
    ],
  },
  {
    title: 'Cupcake vani kem bơ cho tiệc sinh nhật lớp của con',
    content:
      'Con mình học lớp 2, cô giáo tổ chức sinh nhật chung cho cả lớp nên mình xung phong làm 30 cái cupcake. Cốt vani mềm ẩm nhờ thêm sữa chua, bắt kem bơ kiểu Mỹ nên dễ làm và đứng dáng.\nKem bơ mình đánh bơ ít nhất 5 phút cho trắng bông rồi mới cho đường bột vào từ từ. Pha màu gel hồng, xanh, vàng cho từng nhóm, đầu bắt 1M xoáy hoa hồng. Bọn nhỏ tranh nhau chọn màu, cô giáo còn xin công thức.',
    tags: ['cupcake', 'kem-bo', 'sinh-nhat'],
    kind: 'showoff',
    recipeSlug: 'cupcake-vani-kem-bo',
    comments: [
      'Kem bơ kiểu Mỹ có bị ngọt quá không bạn?',
      'Bắt kem xong để ngoài được bao lâu?',
      'Màu pastel dễ thương quá trời.',
      'Đầu 1M đúng là dễ bắt nhất cho người mới.',
    ],
  },
  {
    title: 'Gato cà phê sữa: vị Sài Gòn trong một chiếc bánh',
    content:
      'Mình là dân ghiền cà phê sữa đá nên muốn làm một chiếc bánh mang đúng vị đó. Cốt gato mình pha cà phê phin đậm vào bột, quét thêm siro cà phê sữa đặc giữa các lớp.\nKem tươi đánh với sữa đặc và chút cà phê hòa tan, vị ngọt béo đắng nhẹ y như ly cà phê sáng. Lần đầu mình cho cà phê lỏng vào kem nên kem bị tách nước, giờ chỉ dùng cà phê hòa tan pha thật đặc. Làm tặng ba nhân ngày của Cha, ông khen "đúng vị cà phê vỉa hè".',
    tags: ['gato', 'ca-phe', 'sua-dac'],
    kind: 'share',
    recipeSlug: 'gato-ca-phe-sua',
    comments: [
      'Ý tưởng hay quá, đúng chất Việt Nam.',
      ['Không có cà phê hòa tan thì sao bạn?', ['@author: Bạn pha cà phê phin thật đặc, nấu cô lại còn khoảng 2 muỗng canh rồi để nguội hẳn mới cho vào kem.']],
      'Ba bạn khen là thành công rồi.',
      'Làm theo rồi, thơm cà phê cực kỳ.',
    ],
  },
  {
    title: 'Chiffon lá dứa nước cốt dừa, xanh tự nhiên không phẩm màu',
    content:
      'Mình nhất quyết không dùng tinh chất lá dứa đóng chai vì mùi gắt. Công thức này dùng nước cốt lá dứa tươi xay, lọc kỹ, để lắng 1 tiếng rồi chỉ lấy phần đậm đặc phía dưới, màu xanh lên tự nhiên mà thơm dịu.\nNước cốt dừa thay sữa nên bánh béo và thơm hơn chiffon thường. Lưu ý đừng phết bơ khuôn chiffon nhé, bánh cần bám thành để leo lên. Nướng xong úp ngược khuôn ngay, để nguội hẳn mới gỡ. Mẹ mình bảo giống bánh bà ngoại làm hồi xưa.',
    tags: ['chiffon', 'la-dua', 'cot-dua'],
    kind: 'share',
    recipeSlug: 'chiffon-la-dua-cot-dua',
    comments: [
      'Để lắng lấy phần đặc là mẹo hay, màu đậm hơn hẳn.',
      'Lá dứa bao nhiêu lá thì đủ bạn?',
      'Bánh xanh tự nhiên nhìn thích ghê.',
      'Khuôn chiffon bao nhiêu cm vậy bạn?',
      'Mình làm bị xẹp lúc úp ngược, chắc do nướng chưa đủ.',
    ],
  },

  // ---------------------------------------------------------------- Breads
  {
    title: 'Bánh mì vỏ giòn rụm, ruột rỗng như ngoài lò',
    content:
      'Làm bánh mì Việt Nam ở nhà khó nhất là cái vỏ giòn và ruột xốp nhẹ. Sau gần chục mẻ, mình thấy hơi nước là thứ quyết định: đặt một khay nước sôi dưới đáy lò và xịt nước lên bánh trước khi nướng.\nBột mì số 13 mình trộn thêm chút bột gạo cho vỏ mỏng và giòn hơn. Rạch bánh dứt khoát một đường bằng lưỡi lam, nghiêng 30 độ. Bánh ra lò nghe tiếng tí tách là biết thành công. Kẹp pate, chả lụa, đồ chua cho cả nhà ăn sáng Chủ nhật.',
    tags: ['banh-mi', 'vo-gion', 'an-sang'],
    kind: 'showoff',
    recipeSlug: 'banh-mi-viet-nam',
    comments: [
      'Tiếng tí tách lúc ra lò đúng là âm thanh hạnh phúc nhất.',
      ['Lò nhà mình không có chế độ hơi nước thì sao bạn?', ['@author: Bạn đặt khay gang hoặc khay sắt dưới đáy lò làm nóng cùng, cho bánh vào thì đổ nước sôi vào khay là được.']],
      'Bột gạo thêm bao nhiêu phần trăm vậy bạn?',
      'Mình làm bị vỏ dày, chắc do nướng nhiệt thấp quá.',
      'Ruột bánh nhìn rỗng đẹp quá.',
    ],
  },
  {
    title: 'Brioche hoa cúc thơm bơ, xé ra từng thớ',
    content:
      'Bánh mì hoa cúc ngoài tiệm giá cao quá nên mình tự làm. Bột nhồi rất nhiều bơ nên phải kiên nhẫn: nhồi bột tới khi mịn rồi mới cho bơ vào từng chút, mỗi lần đợi bơ ngấm hết mới cho tiếp.\nMình ủ lạnh qua đêm cho bột dễ tạo hình và thơm hơn. Bện ba sợi thả vào khuôn, ủ lần hai tới khi gấp đôi. Quét trứng hai lần cho mặt bánh bóng đẹp. Xé ra từng thớ dai mềm, thơm bơ và hương cam nhẹ, ăn với trà sữa buổi chiều.',
    tags: ['brioche', 'banh-mi-hoa-cuc', 'bo'],
    kind: 'share',
    recipeSlug: 'banh-mi-hoa-cuc',
    comments: [
      'Nhồi tay được không hay phải có máy bạn?',
      'Thớ bánh dai đẹp thật sự.',
      'Bơ lạt loại nào nhồi brioche ngon bạn?',
      'Ủ lạnh qua đêm đúng là thơm hơn nhiều.',
    ],
  },
  {
    title: 'Sandwich sữa tươi cho con mang đi học',
    content:
      'Bé nhà mình không chịu ăn bánh mì sandwich mua sẵn vì "khô khô", nên mình tự làm. Thay toàn bộ nước bằng sữa tươi không đường, bánh ra trắng mịn, mềm và thơm sữa.\nMình nhồi tới khi bột kéo được màng mỏng không rách, ủ hai lần đủ thời gian. Nướng xong để nguội hẳn trên rack mới cắt, cắt nóng là ruột bánh bị dính dao và xẹp. Một ổ làm được khoảng 14 lát, mình kẹp trứng, phô mai cho con ăn sáng cả tuần.',
    tags: ['sandwich', 'sua-tuoi', 'cho-be'],
    kind: 'share',
    recipeSlug: 'banh-mi-sandwich-sua',
    comments: [
      'Bé thích là quý rồi, mẹ đảm ghê.',
      ['Bánh để được mấy ngày mà vẫn mềm vậy bạn?', ['@author: Để túi kín nhiệt độ phòng 3 ngày, muốn lâu hơn thì cắt lát cấp đông, lúc ăn nướng lại.']],
      'Khuôn sandwich có nắp hay không nắp bạn?',
      'Mình làm theo, ruột trắng mịn đẹp lắm.',
    ],
  },
  {
    title: 'Bánh mì sữa Hokkaido mềm như bông nhờ tangzhong',
    content:
      'Bí mật của bánh mì sữa Hokkaido là tangzhong: nấu một phần bột với sữa thành hỗn hợp sệt như hồ, để nguội rồi mới nhồi chung. Nhờ vậy bánh giữ nước tốt, mềm cả mấy ngày.\nLần đầu mình nấu tangzhong lửa to nên bị khét đáy, vị bánh hơi đắng. Giờ mình nấu lửa nhỏ, khuấy liên tục tới khi kéo phới thấy vệt rõ là tắt bếp. Thêm sữa bột và kem tươi vào bột nên bánh thơm sữa đậm đà. Xé ra thấy sợi bông mịn, ai ăn cũng ghiền.',
    tags: ['hokkaido', 'tangzhong', 'banh-mi-sua'],
    kind: 'share',
    recipeSlug: 'banh-mi-hokkaido',
    comments: [
      'Tangzhong đúng là thần thánh, bánh mềm hẳn.',
      'Sữa bột dùng loại nguyên kem hay tách béo bạn?',
      'Không có kem tươi thì bỏ được không?',
      'Sợi bông nhìn như kẹo bông gòn.',
    ],
  },
  {
    title: 'Croissant tự cán bơ: 3 ngày, 27 lớp và một gian bếp đầy bột',
    content:
      'Đây là thử thách mình tự đặt cho năm nay. Croissant khó ở chỗ bơ và bột phải cùng độ dẻo: bơ quá lạnh thì gãy thành mảng, quá mềm thì chảy vào bột.\nMình gấp 3 lần gấp ba, giữa mỗi lần để tủ lạnh 30 phút. Phòng phải bật máy lạnh hết cỡ, Sài Gòn mà cán bơ giữa trưa là thua chắc. Lần đầu bơ chảy tràn khay khi nướng vì ủ ở chỗ nóng quá. Lần ba thì lát cắt ra tổ ong rõ ràng, vỏ giòn vụn rơi đầy bàn. Đáng công lắm!',
    tags: ['croissant', 'banh-phap', 'lamination'],
    kind: 'showoff',
    recipeSlug: 'croissant-bo-phap',
    comments: [
      'Tổ ong đẹp như sách luôn, phục bạn.',
      ['Bơ lá dùng loại nào bạn? Bơ thường có được không?', ['@author: Bơ lá chuyên dụng dễ cán hơn, nhưng bơ thường loại béo 82% vẫn làm được nếu giữ lạnh kỹ.', 'Mình dùng bơ thường, cán trong túi zip cho phẳng rồi để đông 15 phút, ổn áp.']],
      'Ủ ở nhiệt độ bao nhiêu thì bơ không chảy bạn?',
      'Câu "Sài Gòn cán bơ giữa trưa là thua" chuẩn không cần chỉnh.',
      'Vụn rơi đầy bàn là dấu hiệu thành công.',
    ],
  },
  {
    title: 'Pain au chocolat từ phần bột croissant còn dư',
    content:
      'Mẻ croissant lần trước mình chia nửa bột làm pain au chocolat, giờ lại thích món này hơn. Mỗi miếng cuộn hai thanh chocolate đen, nướng xong chocolate chảy nhẹ bên trong.\nMẹo nhỏ: đặt mép cuộn úp xuống dưới để bánh không bị bung khi nở. Ủ ở nhiệt độ không quá 27°C, lắc khay thấy bánh rung rinh là được. Mình quét trứng hai lần, lần hai ngay trước khi vào lò. Bạn mình ăn xong bảo "giống ở Paris", dù cô ấy chưa đi Paris bao giờ.',
    tags: ['pain-au-chocolat', 'banh-phap', 'chocolate'],
    kind: 'share',
    recipeSlug: 'pain-au-chocolat',
    comments: [
      'Câu cuối làm mình cười quá trời.',
      'Không có thanh chocolate chuyên dụng thì dùng gì?',
      'Mép cuộn úp xuống, ghi nhớ.',
      'Bánh vàng óng đẹp quá.',
    ],
  },
  {
    title: 'Cinnamon roll cho sáng Chủ nhật lười biếng',
    content:
      'Mình ủ bột từ tối thứ Bảy, cuộn xong để tủ lạnh, sáng Chủ nhật lấy ra để 1 tiếng rồi nướng, cả nhà dậy là có bánh nóng. Nhân quế mình trộn đường nâu với bơ mềm thành dạng sệt, phết dễ và không bị chảy ra khay.\nCắt cuộn bằng chỉ nha khoa thay vì dao, khoanh bánh tròn đẹp không bị dẹp. Lớp phủ cream cheese mình rưới khi bánh còn ấm để chảy xuống các rãnh. Mùi quế lan khắp nhà, hàng xóm còn qua hỏi đang làm gì.',
    tags: ['cinnamon-roll', 'que', 'an-sang'],
    kind: 'share',
    recipeSlug: 'cinnamon-roll',
    comments: [
      'Cắt bằng chỉ nha khoa là mẹo xịn nhất mình từng biết.',
      'Ủ lạnh qua đêm hay quá, sáng chỉ việc nướng.',
      ['Đường nâu thay bằng đường thốt nốt được không bạn?', ['@author: Được nha, đường thốt nốt thơm kiểu khác, bạn đập nhỏ hoặc xay mịn trước.']],
      'Làm rồi, cả nhà xử hết khay trong 15 phút.',
      'Quế loại nào thơm nhất bạn?',
    ],
  },
  {
    title: 'Bánh mì chà bông sốt bơ, món ăn vặt quốc dân',
    content:
      'Món này mình làm để bán thử ở chỗ làm, ai ngờ đồng nghiệp đặt mỗi tuần. Bánh mì sữa mềm, phết sốt bơ trứng, lăn chà bông gà và rắc chút hành lá sấy.\nSốt bơ là phần quan trọng nhất: đánh lòng đỏ với dầu ăn từng chút như làm mayonnaise, thêm chút đường, muối, nước cốt chanh. Lần đầu mình đổ dầu nhanh quá nên sốt bị tách, phải làm lại từ đầu. Bánh ăn trong ngày là ngon nhất, để qua đêm sốt hơi thấm vào ruột.',
    tags: ['banh-mi-cha-bong', 'sot-bo', 'an-vat'],
    kind: 'share',
    recipeSlug: 'banh-mi-cha-bong',
    comments: [
      'Sốt bị tách thì cứu được không bạn?',
      'Chà bông gà hay heo ngon hơn bạn?',
      'Bán được là quá đỉnh, chúc bạn đông khách.',
      'Mình thêm chút rong biển sấy, cũng hợp.',
    ],
  },
  {
    title: 'Bánh mì nho khô óc chó, ăn sáng no tới trưa',
    content:
      'Mình đang ăn kiêng nhẹ nhưng không bỏ được bánh mì, nên làm ổ này với một phần bột nguyên cám, nho khô và óc chó. Ổ bánh đặc ruột vừa phải, vỏ dày giòn, nhai thấy bùi.\nNho khô mình ngâm nước ấm 15 phút rồi thấm khô, nếu không nho sẽ hút nước của bột làm bánh khô. Óc chó rang sơ trước cho thơm. Mình nướng trong nồi gang có nắp 20 phút đầu rồi mở nắp nướng tiếp, vỏ lên màu nâu đẹp. Cắt lát mỏng ăn với phô mai và cà phê đen.',
    tags: ['banh-mi', 'nho-kho', 'oc-cho'],
    kind: 'share',
    recipeSlug: 'banh-mi-nho-kho-oc-cho',
    comments: [
      'Ngâm nho khô trước là chi tiết hay, nhiều người bỏ qua.',
      'Không có nồi gang thì nướng khay được không bạn?',
      ['Thay óc chó bằng hạt điều được không?', ['@author: Được nha, hạt điều rang hợp lắm, hạt hạnh nhân cũng ok.']],
      'Ăn với phô mai thì đúng bài.',
    ],
  },
  {
    title: 'Bánh bao nhân thịt trứng cút, vỏ trắng không bị nhăn',
    content:
      'Mình làm bánh bao cả chục lần, lần nào vỏ cũng vàng ngà và nhăn nheo sau khi hấp. Lần này mình dùng bột chuyên làm bánh bao, thêm chút giấm vào nước hấp và mở vung từ từ sau khi tắt bếp 5 phút.\nNhân thịt băm trộn mộc nhĩ, củ sắn, lạp xưởng và một quả trứng cút. Bọc khăn quanh vung nồi để hơi nước không nhỏ xuống mặt bánh. Bánh trắng phau, căng bóng, cả nhà ăn sáng mỗi người hai cái. Mình hấp sẵn rồi cấp đông, sáng nào cũng có đồ ăn nhanh.',
    tags: ['banh-bao', 'hap', 'an-sang'],
    kind: 'share',
    recipeSlug: 'banh-bao-nhan-thit',
    comments: [
      'Bọc khăn vung nồi đúng là quan trọng, trước mình toàn bị rỗ mặt.',
      'Bột bánh bao pha sẵn có ngon bằng tự trộn không bạn?',
      'Cấp đông rồi hấp lại có bị nhão không bạn?',
      'Trắng phau đẹp như ngoài hàng.',
      'Thêm củ sắn vào nhân giòn ngon hơn hẳn.',
    ],
  },
  {
    title: 'Bánh mì bơ tỏi phô mai, phiên bản Hàn Quốc làm ở nhà',
    content:
      'Trend bánh mì bơ tỏi Hàn Quốc làm mình ghiền, mua ngoài thì đắt mà ít nhân. Mình nướng ổ bánh mì tròn, cắt 6 múi không đứt đáy, nhồi kem phô mai ngọt vào khe rồi ngâm cả ổ vào sốt bơ tỏi.\nSốt bơ tỏi gồm bơ chảy, tỏi băm, mật ong, trứng và chút mùi tây. Đừng ngại ngâm nhiều sốt, bánh phải ướt đẫm mới đúng điệu. Nướng thêm 15 phút ở 170°C cho mặt giòn. Mùi tỏi thơm lừng, cắn vào là kem phô mai chảy ra, ăn hoài không chán.',
    tags: ['banh-mi-bo-toi', 'pho-mai', 'han-quoc'],
    kind: 'share',
    recipeSlug: 'banh-mi-bo-toi-pho-mai',
    comments: [
      'Nhìn ướt đẫm sốt là biết ngon rồi.',
      ['Kem phô mai bạn trộn với gì cho ngọt?', ['@author: Cream cheese đánh với đường bột và chút sữa đặc nha, tỉ lệ khoảng 200g phô mai, 30g đường.']],
      'Mình dùng bánh mì mua sẵn cho nhanh, vẫn ngon.',
      'Tỏi phi hay tỏi sống bạn?',
    ],
  },
  {
    title: 'Su kem nở phồng lần đầu tiên sau ba năm thất bại',
    content:
      'Ba năm, chục lần thử, toàn ra những cái bánh xẹp lép như bánh quy. Cuối cùng mình nhận ra lỗi là bột chín chưa tới: phải khuấy trên bếp tới khi đáy nồi có một lớp màng mỏng bám vào.\nTrứng mình cho từ từ, thử độ đặc bằng cách nhấc muỗng lên thấy bột rơi xuống thành hình chữ V là đủ. Nướng 200°C 15 phút đầu, sau đó hạ 170°C, tuyệt đối không mở lò. Nhân custard vani bơm đầy, cắn một miếng là kem tràn ra. Cảm giác thành công khó tả lắm!',
    tags: ['su-kem', 'choux', 'custard'],
    kind: 'showoff',
    recipeSlug: 'banh-su-kem',
    comments: [
      'Chúc mừng bạn! Hình chữ V là dấu hiệu mình cũng hay dùng.',
      'Bánh nở rồi ra lò lại xẹp thì sao bạn?',
      'Ba năm mới thành công, kiên trì quá.',
      'Custard bạn có thêm kem tươi không?',
      'Lớp màng đáy nồi, ghi nhớ.',
    ],
  },
  {
    title: 'Éclair chocolate thẳng tắp, không bị nứt bụng',
    content:
      'Sau khi làm su kem ổn định, mình chuyển sang éclair, tưởng dễ mà khó hơn nhiều vì bánh dài hay bị cong hoặc nứt ngang. Mình đổi sang đầu bắt răng cưa nhỏ, bánh nở đều và không nứt lung tung.\nBột choux mình làm hơi đặc hơn su kem một chút để bánh giữ form dài. Nhân là kem chocolate pastry cream, phủ mặt bằng ganache bóng. Nhúng mặt bánh vào ganache khi ganache khoảng 35°C là lớp phủ đẹp và mỏng nhất. Tặng chị đồng nghiệp sắp nghỉ sinh, chị cảm động lắm.',
    tags: ['eclair', 'chocolate', 'choux'],
    kind: 'share',
    recipeSlug: 'eclair-chocolate',
    comments: [
      'Đầu răng cưa đúng là cứu tinh cho éclair.',
      ['Ganache bị đặc quá thì làm sao bạn?', ['@author: Bạn hâm cách thủy lại cho về khoảng 35°C, hoặc thêm 1 muỗng kem tươi ấm khuấy đều.']],
      'Éclair thẳng tắp như hàng quân.',
      'Bánh để tủ lạnh được bao lâu bạn?',
    ],
  },
  {
    title: 'Tart trứng Bồ Đào Nha cháy xém mặt như ngoài tiệm',
    content:
      'Mình mê tart trứng Bồ Đào Nha từ lần ăn ở một tiệm dim sum. Vỏ là bột ngàn lớp mình tự cán kiểu đơn giản, cuộn thành ống rồi cắt khoanh, ấn vào khuôn bằng ngón cái nhúng nước.\nNhân trứng sữa có kem tươi và lòng đỏ, lọc qua rây hai lần cho mịn. Bí quyết để có đốm cháy trên mặt là nướng nhiệt cao 230°C, để khay ở tầng trên. Lò nhà mình hơi yếu nên phải bật thêm chế độ nướng trên 3 phút cuối. Vỏ giòn tan, nhân sánh mịn, ăn nóng là số một.',
    tags: ['tart-trung', 'bo-dao-nha', 'ngan-lop'],
    kind: 'share',
    recipeSlug: 'tart-trung-bo-dao-nha',
    comments: [
      'Dùng vỏ tart đông lạnh mua sẵn được không bạn?',
      'Đốm cháy trên mặt là linh hồn của tart.',
      'Nướng xong để qua đêm có bị ỉu vỏ không?',
      'Mình làm cho buổi trà chiều, hết veo.',
    ],
  },
  {
    title: 'Pateso nhân thịt, gợi nhớ hàng bánh đầu ngõ',
    content:
      'Hồi nhỏ mỗi sáng mẹ hay mua cho mình một cái pateso nóng hổi ở tiệm đầu ngõ. Tiệm đóng cửa rồi nên mình tự làm lại vị đó. Bột ngàn lớp mình dùng loại cán sẵn cho đỡ cực, tập trung vào phần nhân.\nNhân gồm thịt heo xay, pate gan, hành tím phi và chút tiêu, trộn với một muỗng nước tương. Viền bánh nhớ ép chặt bằng nĩa, không là nước thịt rỉ ra cháy khét khay. Nướng 200°C khoảng 20 phút tới khi phồng lớp vàng ruộm. Ba mình ăn mà nói giống y tiệm cũ.',
    tags: ['pateso', 'ngan-lop', 'an-sang'],
    kind: 'share',
    recipeSlug: 'banh-pateso',
    comments: [
      'Đọc mà nhớ tuổi thơ quá, cũng có một tiệm như vậy gần nhà mình.',
      'Pate gan tự làm hay mua sẵn vậy bạn?',
      ['Có thể làm sẵn rồi cấp đông không?', ['@author: Được nha, tạo hình xong cấp đông sống, lúc nướng không cần rã đông, cộng thêm 5–7 phút.']],
      'Ép viền bằng nĩa vừa chắc vừa đẹp.',
    ],
  },
  {
    title: 'Bánh mì ngọt nhân dừa, nhân sên kỹ không chảy',
    content:
      'Bánh mì nhân dừa là món ăn vặt tuổi thơ của mình. Dừa nạo sợi sên với đường, sữa đặc và chút bơ tới khi khô ráo, để nguội rồi mới gói, nhân không chảy và thơm béo.\nLần đầu nhân còn ướt nên lúc nướng chảy ra làm cháy đáy bánh. Bột mì ngọt mình nhồi với sữa tươi, tạo hình xoắn kiểu lá cho đẹp mắt. Quét trứng, rắc mè trắng rồi nướng 175°C khoảng 18 phút. Mấy đứa cháu qua chơi ăn hết sạch một khay.',
    tags: ['banh-mi-ngot', 'dua', 'an-vat'],
    kind: 'share',
    recipeSlug: 'banh-mi-ngot-nhan-dua',
    comments: [
      'Dừa nạo tươi hay dừa khô sấy được bạn?',
      'Cách tạo hình xoắn lá như hình làm sao bạn?',
      'Bánh đẹp quá, nhìn như ngoài tiệm.',
      'Thêm chút lá dứa vào nhân cũng thơm lắm.',
    ],
  },
  {
    title: 'Bagel mè dai chuẩn nhờ luộc nước mật ong',
    content:
      'Bagel khác bánh mì thường ở bước luộc trước khi nướng. Mình luộc bánh trong nước có pha mật ong và chút baking soda, mỗi mặt 30 giây, vỏ bánh bóng và dai đặc trưng.\nBột bagel cứng hơn bột bánh mì nên nhồi tay hơi mỏi, mình chia làm 2 lần, nghỉ 10 phút giữa chừng. Luộc xong nhúng ngay vào đĩa mè trắng cho mè bám chắc. Bánh cắt đôi nướng lại, phết cream cheese, thêm cá hồi xông khói là bữa sáng sang chảnh.',
    tags: ['bagel', 'me', 'an-sang'],
    kind: 'share',
    recipeSlug: 'bagel-me',
    comments: [
      ['Không có mật ong thì luộc với đường được không?', ['@author: Được nha, đường nâu là hợp nhất, 1 muỗng canh cho 2 lít nước.']],
      'Bagel tự làm ở nhà đỉnh quá.',
      'Luộc lâu hơn thì vỏ dày hơn đúng không bạn?',
      'Cream cheese với cá hồi là combo không bao giờ sai.',
      'Mình thử thêm hành phi lên mặt, thơm lắm.',
    ],
  },
  {
    title: 'Bánh mì nguyên cám mật ong cho người ăn kiêng',
    content:
      'Bác sĩ khuyên mình hạn chế tinh bột trắng nên mình chuyển sang bánh mì nguyên cám. Bánh 100% nguyên cám thường đặc và nặng, nên mình trộn 70% nguyên cám với 30% bột bánh mì để ruột vẫn xốp.\nMật ong thay đường giúp bánh ẩm và có vị ngọt dịu. Bột nguyên cám hút nước nhiều nên mình ngâm bột với nước 30 phút trước khi nhồi (autolyse), bột mềm và dễ nhồi hơn hẳn. Ruột bánh nâu ấm, thơm mùi lúa mì rang, ăn với bơ đậu phộng là bữa sáng đủ chất.',
    tags: ['nguyen-cam', 'healthy', 'mat-ong'],
    kind: 'share',
    recipeSlug: 'banh-mi-nguyen-cam-mat-ong',
    comments: [
      'Autolyse giúp bột nguyên cám dễ chịu hơn thật.',
      'Làm 100% nguyên cám được không bạn?',
      'Mình cũng đang ăn kiêng, lưu ngay.',
      'Bột nguyên cám mua ở đâu chất lượng vậy bạn?',
    ],
  },
  {
    title: 'Donut phủ đường mềm xốp, chiên không ngấm dầu',
    content:
      'Bạn mình mở quán cà phê nhỏ, nhờ mình làm donut thử bán. Bánh mềm xốp nhờ ủ đủ, nhưng điểm quyết định là nhiệt độ dầu: 170–175°C, mỗi mặt chừng 1 phút.\nDầu nguội quá thì bánh ngấm dầu, nóng quá thì ngoài cháy trong sống. Mình dùng nhiệt kế kẹp nồi cho chắc ăn. Chiên xong để ráo 1 phút rồi lăn đường ngay khi còn ấm, đường bám đều mà không bị chảy. Đợt bán thử hết 60 cái trong buổi sáng!',
    tags: ['donut', 'chien', 'an-vat'],
    kind: 'share',
    recipeSlug: 'donut-phu-duong',
    comments: [
      ['Không có nhiệt kế thì thử dầu sao bạn?', ['@author: Bạn thả một mẩu bột nhỏ vào, nếu nổi lên sau 2–3 giây và sủi đều là được nha.']],
      'Hết 60 cái là quá thành công.',
      'Donut tròn có lỗ giữa đẹp quá, dùng khuôn gì vậy bạn?',
      'Lăn đường quế cũng ngon lắm.',
    ],
  },
  {
    title: 'Sourdough đầu tiên với men tự nuôi 14 ngày',
    content:
      'Mình nuôi men tự nhiên từ bột và nước suốt 14 ngày, hôm nào cũng cho ăn đúng giờ như nuôi con. Tới khi men nở gấp đôi sau 4–6 tiếng thì mới đủ khỏe để làm bánh.\nBột ủ lâu với nhiều lần gấp kéo (stretch and fold) thay vì nhồi. Mình ủ lạnh qua đêm trong rổ mây, sáng nướng trong nồi gang 250°C. Lần đầu bánh bè ra như cái bánh tráng vì ủ quá lâu. Lần này rạch xong bánh bung "tai" đẹp, ruột có lỗ to nhỏ không đều, vị chua nhẹ. Hạnh phúc ghê!',
    tags: ['sourdough', 'men-tu-nhien', 'banh-mi'],
    kind: 'showoff',
    recipeSlug: 'sourdough-co-ban',
    comments: [
      'Cái tai bánh đẹp quá trời!',
      'Men nuôi xong cất tủ lạnh được không bạn?',
      'Bè như bánh tráng, mình cũng từng như vậy, đọc mà cười.',
      'Không có rổ mây thì dùng gì thay?',
      'Nuôi men 14 ngày đúng là như nuôi con.',
    ],
  },

  // ---------------------------------------------------------------- Vietnamese
  {
    title: 'Bánh bò nướng lá dứa rễ tre đều từ đáy lên mặt',
    content:
      'Bánh bò nướng đẹp là phải có rễ tre chạy dọc từ đáy lên, cắt ra thấy từng sợi xốp dai. Mình mất 3 lần mới làm được: hai lần đầu bánh đặc lì vì bột năng không đủ và lò chưa đủ nóng.\nKhuôn phải làm nóng trong lò cùng với dầu trước khi đổ bột, nghe tiếng xèo là đúng. Bột để nghỉ 30 phút cho bọt khí lắng bớt. Nước cốt lá dứa tươi cộng nước cốt dừa, thơm dịu không cần tinh chất. Bánh vỏ ngoài hơi giòn, ruột dai mềm, ăn nguội ngon hơn ăn nóng.',
    tags: ['banh-bo', 'la-dua', 'banh-viet'],
    kind: 'showoff',
    recipeSlug: 'banh-bo-nuong-la-dua',
    comments: [
      'Rễ tre đẹp quá, cắt ra nhìn đã mắt.',
      ['Bột năng loại nào làm bánh bò ngon bạn?', ['@author: Bạn chọn bột năng mịn, trắng, sờ vào kêu lạo xạo nhẹ là được. Mình hay mua loại gói 400g ở chợ.']],
      'Làm nóng khuôn với dầu là bí quyết mình mới biết.',
      'Bánh bị cháy đáy thì sao bạn?',
      'Mình thử bằng nồi chiên không dầu, rễ tre cũng lên được.',
    ],
  },
  {
    title: 'Bánh bò hấp đường thốt nốt, nứt miệng cười tươi',
    content:
      'Hồi nhỏ ở Châu Đốc, mỗi lần đi chợ mẹ đều mua bánh bò thốt nốt cho mình. Giờ ở Sài Gòn mình tự làm, đường thốt nốt mua tận An Giang gửi lên cho đúng vị.\nBột gạo ủ với men và cơm rượu qua đêm, bột nổi bọt li ti và có mùi thơm chua nhẹ là được. Nồi hấp phải sôi thật mạnh rồi mới cho khuôn vào, lửa yếu bánh không nứt miệng. Bánh nở xòe như bông hoa, vị ngọt thanh, thơm mùi thốt nốt. Ăn với dừa nạo là nhớ quê dữ lắm.',
    tags: ['banh-bo', 'thot-not', 'banh-viet'],
    kind: 'share',
    recipeSlug: 'banh-bo-hap-thot-not',
    comments: [
      'Đọc mà nhớ chợ quê, bánh bò nứt miệng đẹp quá.',
      'Không có cơm rượu thì làm được không bạn?',
      'Bánh không nứt miệng là do lửa yếu đúng không bạn?',
      'Đường thốt nốt cục hay thốt nốt nước bạn dùng?',
    ],
  },
  {
    title: 'Bánh da lợn đậu xanh lá dứa, 9 lớp thẳng tắp',
    content:
      'Món này cần kiên nhẫn: hấp từng lớp một, mỗi lớp 5–7 phút, lớp trước chín mới đổ lớp sau. Mình làm 9 lớp xen kẽ lá dứa và đậu xanh, cắt ra thấy sọc đều như ý.\nĐậu xanh phải hấp chín rồi xay thật mịn với nước cốt dừa, lọc qua rây cho không lợn cợn. Mẹo: lấy khăn lau hơi nước đọng trên mặt bánh trước khi đổ lớp mới, không là các lớp bị tách khi cắt. Để nguội hoàn toàn (ít nhất 4 tiếng) rồi mới cắt bằng dao phết dầu. Bánh dẻo, béo, thơm, cả nhà mê.',
    tags: ['banh-da-lon', 'dau-xanh', 'la-dua'],
    kind: 'share',
    recipeSlug: 'banh-da-lon',
    comments: [
      'Lau hơi nước giữa các lớp, đúng là mẹo hay mà ít ai nói.',
      ['Cắt bánh bị dính dao thì làm sao bạn?', ['@author: Bạn dùng dao nhựa hoặc dây cước, hoặc phết dầu lên dao, mỗi nhát lau một lần nha.', 'Mình dùng chỉ nha khoa cắt cũng sắc nét lắm.']],
      '9 lớp đều tăm tắp, phục bạn quá.',
      'Bánh để được mấy ngày vậy bạn?',
    ],
  },
  {
    title: 'Flan caramel mịn như lụa, không một lỗ rỗ',
    content:
      'Flan rỗ là chuyện mình gặp suốt cho tới khi biết hai điều: không đánh trứng mà chỉ khuấy nhẹ, và hấp lửa thật nhỏ. Hỗn hợp trứng sữa lọc qua rây hai lần, để yên 10 phút cho bọt lắng rồi hớt sạch bọt.\nCaramel thắng tới màu hổ phách thì tắt bếp, đổ ngay vào khuôn. Mình đậy từng khuôn bằng giấy bạc và hé nắp nồi hấp một khe nhỏ. Flan ra khuôn mịn, mặt láng như gương, caramel đắng nhẹ chảy xuống. Ăn với đá bào và cà phê là đúng kiểu Sài Gòn.',
    tags: ['flan', 'caramel', 'banh-viet'],
    kind: 'share',
    recipeSlug: 'banh-flan-caramel',
    comments: [
      'Flan với cà phê đá bào là ký ức tuổi thơ.',
      'Hấp bao lâu thì chín bạn?',
      'Caramel bị kết tinh đường thì sao bạn?',
      'Hé nắp nồi hấp là bí quyết, mình làm theo hết rỗ.',
      'Mịn quá trời, nhìn thôi đã thèm.',
    ],
  },
  {
    title: 'Bánh chuối nướng nước cốt dừa, công thức của bà ngoại',
    content:
      'Bà ngoại mình làm bánh chuối nướng ngon nhất xóm, giờ bà yếu rồi nên mình xin công thức để làm cho bà ăn. Chuối xiêm chín vỏ lốm đốm, ép dẹt, ướp đường cho ra nước rồi mới trộn với bánh mì ngâm nước cốt dừa.\nNướng 180°C khoảng 1 tiếng tới khi mặt vàng caramel và chuối chuyển màu đỏ au. Bà dặn đừng tiếc chuối, xếp dày mới thơm. Lần đầu mình nướng thiếu lửa nên bánh bị ướt, phải nướng thêm 20 phút. Bà ăn xong cười móm mém bảo "giống rồi đó con".',
    tags: ['banh-chuoi', 'cot-dua', 'banh-viet'],
    kind: 'share',
    recipeSlug: 'banh-chuoi-nuong',
    comments: [
      'Đọc câu cuối mà rưng rưng.',
      ['Chuối già có làm được không bạn?', ['@author: Được nhưng không đỏ au và thơm bằng chuối xiêm. Chuối xiêm chín kỹ là chuẩn nhất nha.']],
      'Bánh mì ngâm nước cốt dừa đúng kiểu miền Tây.',
      'Màu đỏ au đẹp quá, mình làm toàn bị nhạt.',
    ],
  },
  {
    title: 'Bánh khoai mì nướng dẻo thơm, viền giòn cháy cạnh',
    content:
      'Khoai mì nạo tươi là bắt buộc, khoai mì đông lạnh ra bánh không dẻo bằng. Mình vắt bớt nước nhưng không vắt khô, giữ lại phần tinh bột lắng dưới đáy trộn ngược vào bột.\nTrộn với nước cốt dừa, đường, trứng và chút bơ, nướng trong khuôn đã phết dầu tới khi viền cháy xém giòn rụm. Lần đầu mình cắt khi bánh còn nóng nên dính bết hết dao. Để nguội hoàn toàn mới cắt, bánh dẻo dai, béo ngậy. Mình làm mang lên công ty, mấy chị em ăn xong hỏi tới tấp.',
    tags: ['banh-khoai-mi', 'cot-dua', 'banh-viet'],
    kind: 'share',
    recipeSlug: 'banh-khoai-mi-nuong',
    comments: [
      'Giữ phần tinh bột dưới đáy, chi tiết quan trọng quá.',
      'Viền cháy cạnh là phần ngon nhất luôn.',
      'Nạo khoai mì bằng máy xay được không bạn?',
      'Bánh để tủ lạnh có bị cứng không?',
    ],
  },
  {
    title: 'Bánh trung thu nướng thập cẩm: tự làm mới biết mẹ cực',
    content:
      'Trung Thu năm nay mình tự làm 20 cái bánh nướng thập cẩm biếu ông bà. Nhân gồm hạt dưa, hạt sen, mè, mứt bí, lạp xưởng, lá chanh và mỡ đường ngâm từ tuần trước.\nVỏ bánh dùng nước đường bánh nướng ngâm ít nhất 2 tuần, bột nghỉ 4 tiếng mới mềm và không bị nứt khi in khuôn. Nướng 3 lần: lần đầu 10 phút cho định hình, quét trứng, nướng thêm 2 lần nữa cho lên màu nâu bóng. Để bánh "hồi dầu" 2–3 ngày, vỏ mềm và bóng hẳn lên. Ông ăn khen nhân đậm vị hơn bánh mua.',
    tags: ['banh-trung-thu', 'trung-thu', 'banh-nuong'],
    kind: 'showoff',
    recipeSlug: 'banh-trung-thu-thap-cam',
    comments: [
      ['Nước đường bánh nướng tự nấu được không bạn?', ['@author: Được nha, nhưng phải nấu từ trước Trung Thu ít nhất 2 tuần. Mình gửi công thức nước đường trong ghi chú của công thức.']],
      'Hồi dầu xong bánh bóng đẹp như ngoài tiệm.',
      'Mỡ đường ngâm bao lâu thì trong bạn?',
      '20 cái bánh, bạn chăm quá trời.',
      'Hoa văn in sắc nét quá, khuôn bao nhiêu gram vậy bạn?',
    ],
  },
  {
    title: 'Trung thu đậu xanh trứng muối: nhân mịn, vỏ mỏng',
    content:
      'Nhiều người trong nhà không thích thập cẩm nên mình làm thêm mẻ đậu xanh trứng muối. Đậu xanh cà vỏ hấp chín, xay mịn, sên với đường và dầu tới khi nhân dẻo, không dính tay.\nTrứng muối ngâm rượu trắng 15 phút, nướng sơ 5 phút cho chín nhẹ và bay mùi tanh. Tỉ lệ vỏ:nhân mình để 3:7 cho vỏ mỏng, nhân nhiều. Lần đầu nhân sên chưa tới nên in khuôn bị bè. Cắt đôi ra lòng đỏ tròn trịa giữa nhân vàng mịn, ăn với trà sen nóng thì hết ý.',
    tags: ['banh-trung-thu', 'dau-xanh', 'trung-muoi'],
    kind: 'share',
    recipeSlug: 'banh-trung-thu-dau-xanh',
    comments: [
      'Tỉ lệ 3:7 vỏ mỏng nhìn sang hơn hẳn.',
      'Nhân sên rồi để được bao lâu bạn?',
      'Lòng đỏ tròn ở giữa đẹp quá.',
      'Ăn với trà sen là chuẩn Trung Thu.',
    ],
  },
  {
    title: 'Bánh dẻo nhân hạt sen, mềm dẻo không cứng sau 3 ngày',
    content:
      'Bánh dẻo khó nhất là để lâu không bị cứng. Mình dùng bột bánh dẻo (bột nếp rang), nước đường nấu với lá dứa và một chút dầu ăn, bánh mềm tới ngày thứ 4 vẫn dẻo.\nHạt sen hấp chín bở, xay mịn và sên với đường, cuối cùng thêm chút dầu hoa bưởi cho thơm. Trộn bột vỏ xong để nghỉ 30 phút trong túi kín, đừng để bột khô gió. Bánh trắng mịn, hoa văn rõ, vị ngọt thanh. Mình làm cho cả lớp học vẽ Trung Thu, ai cũng khen không ngọt gắt.',
    tags: ['banh-deo', 'hat-sen', 'trung-thu'],
    kind: 'share',
    recipeSlug: 'banh-deo-hat-sen',
    comments: [
      ['Bánh dẻo bị chảy nước sau một ngày là do sao bạn?', ['@author: Thường là nước đường chưa đủ đặc hoặc nhân còn ướt. Bạn nấu nước đường tới khi nhỏ giọt vào nước lạnh không tan nha.']],
      'Dầu hoa bưởi thơm đúng chất bánh dẻo.',
      'Bột bánh dẻo mua ở đâu vậy bạn?',
      'Bánh trắng mịn hoa văn sắc nét quá.',
      'Mình thử nhân đậu xanh lá dứa cũng ngon.',
    ],
  },
  {
    title: 'Bánh pía sầu riêng trứng muối, vỏ ngàn lớp bong như giấy',
    content:
      'Là dân Sóc Trăng xa quê, mình nhớ bánh pía da diết nên học làm. Vỏ bánh gồm hai loại bột: bột nước và bột dầu, cán gấp hai lần để ra lớp vỏ mỏng bong từng lớp.\nNhân đậu xanh sên với sầu riêng Ri6 cơm vàng, mỗi bánh một lòng đỏ trứng muối. Lần đầu mình cán quá mỏng nên vỏ rách lộ nhân khi nướng. Nướng 180°C, lật mặt giữa chừng cho hai mặt đều vàng. Bánh vừa ra lò mùi sầu riêng thơm nức cả xóm trọ.',
    tags: ['banh-pia', 'sau-rieng', 'trung-muoi'],
    kind: 'showoff',
    recipeSlug: 'banh-pia-sau-rieng',
    comments: [
      'Vỏ bong lớp đẹp như bánh Sóc Trăng chính gốc.',
      'Sầu riêng đông lạnh làm được không bạn?',
      'Mùi sầu riêng cả xóm trọ, hàng xóm chắc vừa thèm vừa sợ.',
      'Bột dầu dùng mỡ heo hay dầu ăn bạn?',
    ],
  },
  {
    title: 'Bánh cam nhân đậu xanh tròn vo, không bị nứt khi chiên',
    content:
      'Bánh cam ngoài chợ nhiều khi dầu mỡ quá nên mình tự làm. Vỏ bột nếp trộn chút bột gạo và khoai lang hấp nghiền, bánh giòn ngoài, dẻo trong và giữ hình tròn tốt.\nMẹo chống nứt: vo bánh thật kỹ cho không còn khe hở, lăn qua mè rồi bóp nhẹ cho mè bám. Chiên dầu ấm khoảng 140°C trước, bánh nổi lên mới tăng lửa, vừa chiên vừa ấn nhẹ bằng muôi cho bánh nở phồng. Rưới thêm chút nước đường gừng là thành bánh cam kiểu miền Bắc, nhà mình chiều nào cũng đòi.',
    tags: ['banh-cam', 'dau-xanh', 'chien'],
    kind: 'share',
    recipeSlug: 'banh-cam-dau-xanh',
    comments: [
      'Thêm khoai lang vào vỏ là ý hay quá.',
      ['Chiên lửa to ngay từ đầu thì sao bạn?', ['@author: Lửa to bánh vàng ngoài nhanh nhưng không kịp nở, dễ bị nứt và cứng. Phải bắt đầu dầu ấm nha.']],
      'Bánh tròn vo đều như quả cam thật.',
      'Rưới nước đường gừng là món tuổi thơ mình.',
    ],
  },
  {
    title: 'Bánh tiêu mè rỗng ruột, phồng căng như quả bóng',
    content:
      'Bánh tiêu rỗng ruột là bánh tiêu thành công. Mình mất cả buổi chiều mới tìm ra bí quyết: cán bột mỏng đều, dầu đủ nóng và vừa chiên vừa dùng đũa nhấn nhẹ vào giữa bánh.\nBột ủ với men và chút baking powder, rắc mè trắng lên mặt trước khi cán để mè dính chặt. Chiên một mặt tới khi phồng hẳn mới lật. Lần đầu dầu nguội nên bánh xẹp lép và ngấm dầu. Bánh giòn mỏng, rỗng ruột, xé đôi kẹp với bánh bò là món ăn xế quen thuộc.',
    tags: ['banh-tieu', 'me', 'chien'],
    kind: 'share',
    recipeSlug: 'banh-tieu-me',
    comments: [
      'Kẹp bánh bò là ăn kiểu Sài Gòn chính hiệu.',
      'Dùng đũa nhấn giữa bánh, mẹo này mình thấy các cô bán hàng hay làm.',
      'Bánh để nguội có bị dai không bạn?',
      'Phồng căng tròn đẹp quá.',
    ],
  },
  {
    title: 'Bánh chuối hấp nước cốt dừa cho buổi chiều mưa',
    content:
      'Chiều mưa Sài Gòn, ngồi ăn bánh chuối hấp ấm với nước cốt dừa rưới lên là thấy đủ. Chuối xiêm cắt lát dày, trộn với bột năng, bột gạo và nước cốt dừa, đường vừa phải vì chuối đã ngọt.\nMình thêm chút nước lá dứa để bánh có màu xanh nhẹ và thơm. Hấp lửa vừa khoảng 40 phút tới khi bánh trong. Nước cốt dừa đun với chút bột năng, muối và đường cho sánh, rắc đậu phộng rang giã dập. Lần đầu mình hấp lửa to quá làm mặt bánh rỗ, giờ chỉ để lửa vừa thôi.',
    tags: ['banh-chuoi', 'hap', 'cot-dua'],
    kind: 'share',
    recipeSlug: 'banh-chuoi-hap',
    comments: [
      'Chiều mưa ăn món này thì đúng bài.',
      ['Bột năng có thể thay hết bằng bột gạo không bạn?', ['@author: Không nên nha, bột năng giúp bánh trong và dẻo. Thay hết bằng bột gạo bánh sẽ bở và đục.']],
      'Đậu phộng rang giã dập là phần không thể thiếu.',
      'Mình thêm khoai lang cắt hạt lựu, ngon lắm.',
      'Màu xanh lá dứa nhìn mát mắt ghê.',
    ],
  },
  {
    title: 'Bánh ít trần nhân đậu xanh cho ngày giỗ ông',
    content:
      'Giỗ ông nội năm nào nhà mình cũng có bánh ít trần, năm nay lần đầu mẹ giao cho mình làm. Bột nếp nhào với nước ấm tới khi mịn, không dính tay, bột quá khô thì bánh nứt.\nNhân đậu xanh cà vỏ trộn với hành phi, tiêu, chút thịt mỡ xào thơm, vo viên trước cho dễ gói. Luộc bánh trong nồi nước sôi, bánh nổi lên thêm 2 phút là vớt ra thả vào thau nước lạnh. Lăn bánh qua dầu hành để không dính. Mẹ nếm thử, gật đầu một cái là mình biết đã ổn.',
    tags: ['banh-it', 'dau-xanh', 'banh-viet'],
    kind: 'share',
    recipeSlug: 'banh-it-tran',
    comments: [
      'Cái gật đầu của mẹ quý hơn mọi lời khen.',
      'Bột nếp bị cứng sau khi nguội thì sao bạn?',
      'Dầu hành thơm quá, nhìn mà thèm.',
      'Nhân có tôm khô nữa thì ngon hơn đó bạn.',
    ],
  },
  {
    title: 'Bánh gan nướng kiểu Khmer, thơm béo lạ miệng',
    content:
      'Mình học món này từ một bà cô người Khmer ở Trà Vinh. Bánh gan không có gan, tên gọi do màu nâu sậm giống gan sau khi nướng. Nguyên liệu chỉ có trứng vịt, nước cốt dừa, đường thốt nốt và chút bột mì.\nĐường thốt nốt nấu chảy với nước cốt dừa rồi để nguội, trộn với trứng đánh tan, lọc qua rây cho mịn. Nướng nhiệt thấp 150°C khoảng 1 tiếng tới khi mặt bánh nâu sậm, cắm tăm không dính. Bánh mềm mịn như flan nhưng dày hơn, vị thốt nốt đậm đà khó quên.',
    tags: ['banh-gan', 'khmer', 'thot-not'],
    kind: 'share',
    recipeSlug: 'banh-gan-nuong',
    comments: [
      'Lần đầu mình nghe về bánh này, nghe hấp dẫn quá.',
      ['Trứng gà thay trứng vịt được không bạn?', ['@author: Được nha, nhưng trứng vịt cho bánh béo và màu đậm hơn. Dùng trứng gà thì tăng thêm 1 quả.']],
      'Hồi đi Trà Vinh mình có ăn, ngon thật sự.',
      'Bánh để được mấy ngày bạn?',
    ],
  },
  {
    title: 'Rau câu dừa hai lớp: lớp trong lớp đục, không bị tách',
    content:
      'Món này nhìn đơn giản mà mình thất bại hai lần vì hai lớp tách rời nhau. Bí quyết là đổ lớp sau khi lớp trước vừa se mặt, chạm tay thấy hơi dính chứ chưa đông cứng hẳn.\nLớp trong dùng nước dừa tươi, lớp đục là nước cốt dừa, đều nấu với bột rau câu dẻo. Mình làm trong trái dừa luôn cho đẹp, cạo bớt cơm dừa trộn vào lớp trong. Để tủ lạnh 3 tiếng, cắt múi cau ra thấy hai màu rõ ràng. Món giải nhiệt mùa hè bọn trẻ trong nhà thích nhất.',
    tags: ['rau-cau', 'dua', 'giai-nhiet'],
    kind: 'showoff',
    recipeSlug: 'rau-cau-dua-hai-lop',
    comments: [
      'Làm trong trái dừa nhìn sang quá.',
      'Bột rau câu dẻo và giòn khác nhau sao bạn?',
      'Chạm tay thấy hơi dính, mẹo rất cụ thể, cảm ơn bạn.',
      'Mình thêm lá dứa vào lớp trong, ra màu xanh đẹp lắm.',
      'Mát lạnh ngày hè thì không gì bằng.',
    ],
  },
  {
    title: 'Bánh khoai lang chiên mè, giòn ngoài dẻo trong',
    content:
      'Khoai lang mật Đà Lạt hấp chín, nghiền với bột nếp và chút đường, vo viên dẹt rồi lăn mè. Món này cực dễ, mình làm cho con ăn xế mà cả nhà tranh nhau.\nTỉ lệ khoai và bột nếp khoảng 2:1, bột quá ít bánh sẽ bị chảy khi chiên, quá nhiều thì cứng. Chiên lửa vừa, lật đều tay tới khi vàng giòn. Mình thử thêm phô mai mozzarella vào giữa, cắn vào kéo sợi, con mình thích mê. Ăn nóng là ngon nhất, nguội thì nướng lại bằng nồi chiên không dầu.',
    tags: ['khoai-lang', 'me', 'an-vat'],
    kind: 'share',
    recipeSlug: 'banh-khoai-lang-chien-me',
    comments: [
      'Nhân phô mai kéo sợi là ý tưởng tuyệt vời.',
      ['Khoai lang tím làm được không bạn?', ['@author: Được nha, khoai tím ra màu đẹp nhưng hơi khô hơn, bạn thêm chút sữa tươi khi nghiền.']],
      'Món dễ làm mà ngon, cảm ơn bạn.',
      'Chiên bằng nồi chiên không dầu được không?',
    ],
  },
  {
    title: 'Bánh bí đỏ hấp dừa, màu vàng tươi tự nhiên',
    content:
      'Vườn nhà ngoại có mấy trái bí đỏ to, mình đem về làm bánh hấp. Bí đỏ hấp chín, nghiền mịn, trộn với bột năng, bột gạo, đường và nước cốt dừa, màu vàng cam lên tự nhiên rất đẹp.\nMình hấp từng lớp mỏng xen với dừa nạo sợi, cắt ra thấy vân trắng vàng. Bí đỏ tùy trái mà nhiều ít nước, nên mình thêm nước cốt dừa từ từ tới khi bột sánh như sữa đặc. Bánh dẻo mềm, ngọt dịu, thơm mùi bí và dừa. Ngoại bảo cháu khéo tay.',
    tags: ['bi-do', 'hap', 'banh-viet'],
    kind: 'share',
    recipeSlug: 'banh-bi-do-hap-dua',
    comments: [
      'Màu vàng tươi đẹp quá, không cần phẩm màu.',
      'Bí đỏ hồ lô hay bí tròn làm ngon hơn bạn?',
      'Bánh để qua đêm bị cứng thì sao?',
      'Ngoại khen là đủ rồi.',
    ],
  },
  {
    title: 'Bánh su sê cho lễ hỏi của em gái',
    content:
      'Em gái mình đính hôn, cả nhà tự làm bánh su sê thay vì đặt. Bánh phu thê là biểu tượng gắn kết vợ chồng nên mình làm thật kỹ. Vỏ bột năng trộn nước lá dứa, nhân đậu xanh, dừa sợi và hạt sen.\nBột vỏ khuấy trên lửa nhỏ tới khi trong và sánh, đổ vào khuôn lá dừa, cho nhân vào giữa rồi đổ lớp bột phủ lên. Lần đầu bột vỏ đặc quá nên bánh bị đục và cứng. Hấp 15 phút tới khi vỏ trong suốt nhìn thấy nhân. Gói thành từng cặp, đẹp lắm.',
    tags: ['banh-su-se', 'phu-the', 'le-hoi'],
    kind: 'showoff',
    recipeSlug: 'banh-su-se',
    comments: [
      'Tự làm bánh phu thê cho em gái, ý nghĩa quá.',
      ['Khuôn lá dừa tự gấp hay mua sẵn vậy bạn?', ['@author: Mình mua khuôn lá dừa gấp sẵn ở chợ, tự gấp thì mất thời gian lắm.', 'Có khuôn nhựa vuông cũng tiện mà không đẹp bằng.']],
      'Vỏ trong thấy nhân vàng bên trong đẹp ghê.',
      'Chúc mừng em gái bạn nha.',
    ],
  },
  {
    title: 'Bánh tai heo giòn rụm, làm một lần ăn cả tháng',
    content:
      'Bánh tai heo là món ăn vặt mình hay làm trữ trong hũ. Hai phần bột: một trắng, một có cacao, cán mỏng chồng lên nhau rồi cuộn lại, cắt lát mỏng là ra hình xoắn ốc như tai heo.\nBột phải cán thật mỏng và cắt đều tay, dày quá chiên không giòn. Chiên lửa nhỏ, bánh nổi lên vàng nhẹ là vớt, để nguội bánh sẽ giòn thêm. Lần đầu mình chiên lửa to nên ngoài cháy trong còn mềm. Cho vào hũ kín có gói hút ẩm, để cả tháng vẫn giòn rụm. Tết năm nay mình làm thêm biếu họ hàng.',
    tags: ['banh-tai-heo', 'an-vat', 'tet'],
    kind: 'share',
    recipeSlug: 'banh-tai-heo',
    comments: [
      'Tuổi thơ ùa về luôn bạn ơi.',
      'Cuộn hai lớp bột bị tách khi cắt thì sao bạn?',
      'Làm quà Tết thì quá hợp.',
      'Có thể nướng thay vì chiên không bạn?',
      'Hình xoắn ốc đều đẹp quá.',
    ],
  },

  // ---------------------------------------------------------------- Cookies & desserts
  {
    title: 'Cookies chocolate chip mềm dẻo: ủ bột qua đêm là khác bọt',
    content:
      'Mình thử hơn 10 công thức cookies, cuối cùng chốt cái này: bơ nâu, nhiều đường nâu hơn đường trắng, và ủ bột trong tủ lạnh ít nhất 24 tiếng. Bơ nâu cho vị hạt dẻ thơm lừng, ủ lạnh giúp bánh không bè và vị caramel đậm hơn.\nNướng 180°C khoảng 10–11 phút, rút ra khi viền vàng mà giữa còn hơi ướt, để nguội trên khay bánh sẽ tự chín tới. Rắc vài hạt muối biển lên mặt khi bánh còn nóng. Giòn viền, dẻo lõi, chocolate chảy, ăn xong ai cũng xin thêm.',
    tags: ['cookies', 'chocolate', 'bo-nau'],
    kind: 'share',
    recipeSlug: 'cookies-chocolate-chip',
    comments: [
      'Bơ nâu đúng là level up cookies.',
      ['Ủ 24 tiếng lâu quá, ủ 2 tiếng có được không bạn?', ['@author: Được nha, 2 tiếng bánh vẫn ngon, chỉ là ủ lâu thì vị caramel đậm và bánh dày hơn.']],
      'Muối biển rắc lên mặt là chân ái.',
      'Bánh bè quá thì là do bơ chảy quá đúng không?',
      'Làm hộp quà tặng đồng nghiệp, ai cũng khen.',
    ],
  },
  {
    title: 'Bánh quy bơ Đan Mạch cho hộp quà Tết',
    content:
      'Tết nào nhà mình cũng có hộp bánh quy bơ, năm nay mình tự làm 4 hộp biếu họ hàng. Bơ lạt đánh với đường bột tới khi bông nhẹ, thêm lòng trắng trứng thay vì cả quả để bánh giòn xốp hơn.\nBột hơi mềm để dễ bắt bằng túi và đầu bắt sao 8 cánh. Mình bắt bánh rồi để tủ lạnh 15 phút trước khi nướng để giữ đường vân sắc nét. Lần đầu bánh bị chảy mất vân vì bơ quá mềm. Nướng 160°C khoảng 15 phút, viền vàng nhẹ là được. Xếp vào hộp thiếc có giấy lót, nhìn sang như hàng ngoại.',
    tags: ['banh-quy-bo', 'tet', 'qua-tang'],
    kind: 'showoff',
    recipeSlug: 'banh-quy-bo-dan-mach',
    comments: [
      'Để tủ lạnh trước khi nướng, mẹo hay để giữ vân.',
      'Bột cứng quá bắt không nổi thì sao bạn?',
      'Hộp thiếc xếp bánh đẹp quá trời.',
      'Đầu bắt sao bao nhiêu số vậy bạn?',
    ],
  },
  {
    title: 'Macaron có chân sau 7 mẻ hỏng',
    content:
      'Macaron là món mình gọi là "ác mộng màu pastel". Bảy mẻ đầu toàn nứt mặt, rỗng ruột hoặc không có chân. Mẻ thứ 8 cuối cùng cũng đẹp: mặt láng, chân xòe đều.\nNhững gì mình rút ra:\n- Lòng trắng để tách ra từ hôm trước cho bớt nước.\n- Macaronage tới khi bột chảy như dung nham, vẽ được số 8 không đứt.\n- Để bánh khô mặt 30–45 phút, chạm không dính tay mới nướng.\n- Lò phải có nhiệt kế riêng, lò mình lệch tận 15°C.\nNhân ganache chocolate đen, để tủ lạnh 24 tiếng cho vỏ ẩm vừa, ăn mềm dẻo.',
    tags: ['macaron', 'banh-phap', 'ganache'],
    kind: 'showoff',
    recipeSlug: 'macaron-ganache',
    comments: [
      'Ác mộng màu pastel, chuẩn không cần chỉnh.',
      ['Không có bột hạnh nhân siêu mịn thì có rây được không bạn?', ['@author: Được nha, bạn rây bột hạnh nhân với đường bột 2 lần, phần hạt còn lại trên rây bỏ đi.']],
      'Mình cũng phải mua nhiệt kế lò mới biết lò lệch.',
      'Vẽ số 8 không đứt là cách kiểm tra rất dễ nhớ.',
      ['Màu gel hay màu bột làm macaron tốt hơn?', ['@author: Màu bột hoặc gel đậm đặc đều được, tránh màu nước vì làm loãng meringue.', 'Mình dùng màu bột, màu lên tươi mà không ảnh hưởng gì.']],
    ],
  },
  {
    title: 'Brownies fudgy có lớp vỏ bóng như giấy',
    content:
      'Cái lớp vỏ bóng mỏng nứt nẻ trên mặt brownies là thứ mình theo đuổi lâu nhất. Bí quyết hóa ra là đánh trứng với đường thật kỹ, khoảng 5 phút tới khi bông nhạt màu, rồi mới đổ chocolate bơ còn ấm vào.\nBột mì chỉ dùng rất ít, trộn vừa đều là dừng. Nướng 175°C khoảng 22 phút, tăm cắm vào rút ra có vụn ẩm dính là được, đừng đợi tăm sạch. Để nguội hẳn, cho tủ lạnh 1 tiếng rồi mới cắt cho đường cắt gọn. Bánh đặc, dẻo, đậm chocolate, ăn với ly sữa lạnh là nhất.',
    tags: ['brownies', 'chocolate', 'fudgy'],
    kind: 'share',
    recipeSlug: 'brownies-fudgy',
    comments: [
      'Đánh trứng với đường 5 phút, mình làm theo và có vỏ bóng thật.',
      'Thêm hạt óc chó vào được không bạn?',
      'Cắt khi lạnh đường cắt đẹp hơn hẳn.',
      'Dùng chocolate compound được không hay phải chocolate thật?',
    ],
  },
  {
    title: 'Madeleine có "cái bướu" nhờ sốc nhiệt',
    content:
      'Madeleine đẹp phải có cái bướu phồng lên ở lưng bánh. Mình học được là bột phải ủ lạnh ít nhất 3 tiếng, khuôn cũng để tủ lạnh, rồi cho vào lò nóng 210°C. Chênh lệch nhiệt làm bánh nở bung ở giữa.\nSau 4 phút mình hạ còn 180°C để bánh chín đều. Bơ nâu và vỏ chanh làm bánh thơm lừng. Lần đầu mình nướng ngay không ủ, bánh phẳng lì như bánh bông lan thường. Ra lò gõ khuôn cho bánh rơi ra ngay, ăn ấm với trà là tuyệt nhất.',
    tags: ['madeleine', 'banh-phap', 'chanh'],
    kind: 'share',
    recipeSlug: 'madeleine-bo-chanh',
    comments: [
      'Cái bướu dễ thương quá trời.',
      ['Khuôn silicon có ra bướu không bạn?', ['@author: Có nhưng không đẹp và vàng viền bằng khuôn kim loại. Nếu dùng silicon bạn đặt lên khay sắt đã làm nóng nha.']],
      'Sốc nhiệt là bí quyết, làm theo rồi thành công.',
      'Ăn ấm với trà Earl Grey là đúng điệu.',
    ],
  },
  {
    title: 'Financier hạnh nhân bơ nâu: tận dụng lòng trắng dư',
    content:
      'Làm custard xong dư cả chục lòng trắng, mình đem làm financier. Bánh chỉ cần lòng trắng, bột hạnh nhân, đường bột, chút bột mì và bơ nâu. Không cần đánh bông gì cả.\nBơ nấu tới khi có màu hạt dẻ và mùi thơm như bánh quy, lọc bỏ cặn đen. Lần đầu mình nấu bơ quá lửa nên bị đắng khét. Nướng trong khuôn chữ nhật 200°C khoảng 12 phút, viền vàng giòn, ruột ẩm mềm. Thêm vài quả mâm xôi lên mặt cho có vị chua nhẹ.',
    tags: ['financier', 'hanh-nhan', 'bo-nau'],
    kind: 'share',
    recipeSlug: 'financier-hanh-nhan',
    comments: [
      'Món cứu tinh cho lòng trắng dư, cảm ơn bạn.',
      'Bơ nâu đúng là thơm như bánh quy.',
      'Không có khuôn financier thì dùng khuôn muffin được không?',
      'Thêm việt quất cũng ngon lắm.',
    ],
  },
  {
    title: 'Tart chanh meringue cho buổi trà chiều của hội bạn',
    content:
      'Hội bạn thân mình tụ tập mỗi tháng, lần này tới lượt mình làm bánh. Tart chanh meringue vừa đẹp vừa đủ chua ngọt để ăn không ngấy. Vỏ tart bơ nướng mù (blind bake) với đá nướng để đáy không phồng.\nKem chanh nấu lửa nhỏ, khuấy liên tục tới khi sánh như sữa chua, cho bơ vào cuối cùng để kem bóng mượt. Meringue kiểu Ý nấu siro đường tới 118°C rồi đổ vào lòng trắng đang đánh, meringue bóng, cứng và không chảy nước. Khò lửa cho mặt meringue cháy xém, cả hội chụp hình rần rần.',
    tags: ['tart', 'chanh', 'meringue'],
    kind: 'showoff',
    recipeSlug: 'tart-chanh-meringue',
    comments: [
      'Meringue kiểu Ý ổn định hơn kiểu Pháp nhiều.',
      ['Không có đèn khò thì làm sao bạn?', ['@author: Bạn bật chế độ nướng trên, để tart ở tầng cao nhất khoảng 2–3 phút, canh kỹ kẻo cháy nha.']],
      'Đá nướng có thể thay bằng đậu xanh hay gạo được không?',
      'Hình đẹp như tạp chí.',
      'Mình giảm đường trong kem chanh còn 100g, chua hơn mà thích.',
    ],
  },
  {
    title: 'Apple pie đan lưới, nhân không bị chảy nước',
    content:
      'Nhân bánh táo chảy nước làm đế bị ướt nhão là lỗi mình gặp lần đầu. Lần này mình xào sơ táo với bơ, đường nâu, quế cho táo ra bớt nước, thêm chút bột bắp để nước sánh lại, để nguội rồi mới cho vào vỏ.\nVỏ bánh làm với bơ thật lạnh cắt hạt lựu, không nhồi nhiều để vỏ giòn xốp. Mình đan lưới mặt bánh, quét trứng và rắc đường thô. Nướng 200°C 20 phút đầu rồi hạ 180°C thêm 30 phút. Mùi quế táo thơm cả nhà, ăn ấm với kem vani tan chảy.',
    tags: ['apple-pie', 'tao', 'que'],
    kind: 'share',
    recipeSlug: 'apple-pie',
    comments: [
      'Táo loại nào làm pie ngon bạn?',
      'Lưới đan đều quá, khéo tay thật.',
      'Xào táo trước là bí quyết chống ướt đế, cảm ơn bạn.',
      'Kem vani với pie ấm là combo kinh điển.',
    ],
  },
  {
    title: 'Panna cotta chanh dây, món tráng miệng 15 phút chuẩn bị',
    content:
      'Mỗi lần có khách mà lười, mình làm panna cotta. Chỉ cần kem tươi, sữa, đường, gelatin và 15 phút, còn lại để tủ lạnh lo. Lớp sốt chanh dây chua thanh trên mặt làm món này không bị ngấy.\nGelatin mình cho vừa đủ để panna cotta rung rinh khi lắc ly, đừng cho nhiều quá kẻo cứng như thạch. Đổ vào ly nghiêng trong khay trứng để tạo lớp xéo đẹp mắt. Sốt chanh dây nấu với chút đường và bột bắp, để nguội mới rưới lên. Bạn mình ăn xong đòi công thức ngay tại bàn.',
    tags: ['panna-cotta', 'chanh-day', 'trang-mieng'],
    kind: 'share',
    recipeSlug: 'panna-cotta-chanh-day',
    comments: [
      'Đổ ly nghiêng trong khay trứng, ý tưởng hay quá.',
      ['Dùng bột agar thay gelatin được không bạn?', ['@author: Được nha, nhưng agar cho kết cấu giòn hơn, không mềm rung bằng. Dùng khoảng 1/3 lượng gelatin.']],
      'Món lý tưởng cho người lười như mình.',
      'Chanh dây chua chua làm món này hết ngấy.',
    ],
  },
  {
    title: 'Crème brûlée gõ thìa nghe tách, đúng như phim',
    content:
      'Hồi xem phim Amélie mình đã mơ được gõ thìa lên lớp đường cháy của crème brûlée. Giờ mình tự làm được rồi. Kem trứng dùng kem tươi, lòng đỏ, đường và quả vani thật, cạo hạt vào nấu cho thơm.\nNướng cách thủy 150°C khoảng 35 phút, lắc thấy giữa còn rung nhẹ là lấy ra, để lạnh ít nhất 4 tiếng. Rắc đường mỏng đều rồi khò tới khi chuyển màu hổ phách. Lần đầu mình rắc dày quá nên đường cháy đen mà dưới vẫn sống. Gõ thìa nghe tách một cái, sướng không tả nổi.',
    tags: ['creme-brulee', 'vani', 'banh-phap'],
    kind: 'share',
    recipeSlug: 'creme-brulee-vani',
    comments: [
      'Cảnh gõ thìa trong Amélie, mình cũng mê y chang.',
      'Không có quả vani thì dùng tinh chất được không?',
      'Rắc đường mỏng, ghi nhớ.',
      'Nướng ở nhiệt cao bị rỗ thì sao bạn?',
      'Mình dùng ramekin sứ, đẹp lắm.',
    ],
  },
  {
    title: 'Muffin việt quất nở đỉnh tròn như ngoài tiệm',
    content:
      'Muffin của mình trước đây toàn phẳng mặt, cho tới khi biết mẹo nướng nhiệt cao lúc đầu: 220°C trong 5 phút để bánh bung đỉnh, rồi hạ còn 180°C nướng tiếp 15 phút.\nĐổ bột đầy gần miệng khuôn, đừng sợ tràn. Việt quất lăn qua chút bột mì trước khi trộn để không chìm xuống đáy. Trộn bột chỉ vừa đều, còn vài vệt bột khô cũng được, trộn quá tay bánh sẽ dai. Phủ thêm lớp crumble bơ đường trên mặt cho giòn. Con mình mang đi học chia bạn, về khoe được khen.',
    tags: ['muffin', 'viet-quat', 'an-sang'],
    kind: 'share',
    recipeSlug: 'muffin-viet-quat',
    comments: [
      'Lăn việt quất qua bột, mẹo đơn giản mà hiệu quả.',
      ['Việt quất đông lạnh dùng được không bạn?', ['@author: Được nha, cho vào thẳng không rã đông, nếu không bột sẽ bị loang tím.']],
      'Đỉnh tròn đẹp như tiệm thật.',
      'Crumble trên mặt giòn rụm ngon lắm.',
    ],
  },
  {
    title: 'Scone nho khô ăn với mứt dâu và kem đặc',
    content:
      'Sau chuyến đi Anh về, mình nhớ nhất là buổi trà chiều với scone ấm, mứt dâu và kem đặc. Scone đẹp phải nở cao và có "eo" nứt ngang giữa thân bánh.\nBơ phải thật lạnh, cắt vào bột bằng đầu ngón tay tới khi giống vụn bánh mì. Đừng nhồi, chỉ gom bột lại và gấp hai lần. Cắt bằng khuôn tròn ấn thẳng xuống, không xoay khuôn, xoay là bánh nở lệch. Nướng 210°C khoảng 13 phút. Mình làm cho buổi trà chiều sinh nhật mẹ, mẹ vui lắm.',
    tags: ['scone', 'nho-kho', 'tea-time'],
    kind: 'share',
    recipeSlug: 'scone-nho-kho',
    comments: [
      'Không xoay khuôn khi cắt, mẹo hay mà ít ai biết.',
      'Kem đặc (clotted cream) ở Việt Nam khó kiếm, thay bằng gì bạn?',
      'Eo bánh nứt ngang đẹp quá.',
      'Trà chiều sinh nhật mẹ, nghe ấm áp ghê.',
      'Mình thay nho khô bằng mứt cam, cũng ngon.',
    ],
  },
  {
    title: 'Bánh quy yến mạch nho khô, ít đường mà vẫn ngon',
    content:
      'Mình làm loại bánh quy này cho ba mẹ ăn vì ít đường và nhiều chất xơ. Yến mạch cán dẹt trộn với bột mì nguyên cám, nho khô, quế và đường nâu chỉ 60g.\nĐể bánh không khô, mình thêm một quả chuối chín nghiền vào bột, vừa ngọt tự nhiên vừa giữ ẩm. Nướng 170°C khoảng 14 phút, bánh vẫn còn mềm khi lấy ra, nguội sẽ cứng lại vừa ăn. Ba mình bị tiểu đường nhẹ, ăn một hai cái với trà buổi chiều mà không lo lắm.',
    tags: ['yen-mach', 'it-duong', 'healthy'],
    kind: 'share',
    recipeSlug: 'banh-quy-yen-mach',
    comments: [
      ['Yến mạch ăn liền dùng được không bạn?', ['@author: Được nhưng bánh sẽ mềm và ít nhai hơn. Yến mạch cán dẹt (rolled oats) cho kết cấu ngon hơn nha.']],
      'Thêm chuối nghiền là ý hay, ngọt tự nhiên.',
      'Mình làm cho bé ăn dặm lớn, bé thích lắm.',
      'Thay nho khô bằng nam việt quất sấy được không?',
    ],
  },
  {
    title: 'Bánh ngói hạnh nhân mỏng như tờ giấy',
    content:
      'Tuile là món mình hay làm để trang trí bánh kem và để ăn vặt. Bột rất lỏng, chỉ có lòng trắng, đường, bơ chảy, chút bột mì và hạnh nhân lát.\nMẹo là dàn bột thật mỏng bằng mặt sau muỗng, mỏng tới mức gần thấy khay bên dưới. Nướng 170°C khoảng 8 phút, viền vàng nâu là lấy ra, ngay lập tức vắt bánh lên cán lăn bột để tạo hình cong như viên ngói. Phải nhanh tay vì chỉ có khoảng 10 giây trước khi bánh cứng. Bánh giòn tan, thơm bơ và hạnh nhân.',
    tags: ['tuile', 'hanh-nhan', 'an-vat'],
    kind: 'share',
    recipeSlug: 'tuile-hanh-nhan',
    comments: [
      '10 giây nghe căng thẳng ghê, haha.',
      'Bánh bị cứng trước khi kịp tạo hình thì sao bạn?',
      'Dùng tấm silicon nướng bánh thì gỡ dễ hơn nhiều.',
      'Để được bao lâu mà vẫn giòn bạn?',
    ],
  },
  {
    title: 'Cookies matcha chocolate trắng, xanh mướt mà không đắng',
    content:
      'Mình là fan matcha nên thử nghiệm phiên bản cookies này. Matcha rây chung với bột, thêm chocolate trắng cắt khối để cân bằng vị đắng.\nĐể giữ màu xanh, mình nướng nhiệt thấp hơn bình thường: 165°C khoảng 11 phút. Nướng lâu hoặc nhiệt cao là bánh ngả nâu xỉn, mất hết vẻ đẹp. Bột cũng ủ lạnh 2 tiếng để bánh dày và không bè. Lần đầu dùng matcha rẻ tiền nên bánh vàng úa và đắng chát. Bánh dẻo, thơm trà, chocolate trắng ngọt béo, tặng chị bạn thân dịp sinh nhật.',
    tags: ['cookies', 'matcha', 'chocolate-trang'],
    kind: 'share',
    recipeSlug: 'cookies-matcha-chocolate-trang',
    comments: [
      'Nướng nhiệt thấp để giữ màu xanh, mình sẽ thử.',
      ['Matcha bao nhiêu gram cho một mẻ vậy bạn?', ['@author: Mẻ 12 cái mình dùng 10g matcha, thích đậm hơn thì tăng lên 12g nha.']],
      'Xanh mướt nhìn mát mắt quá.',
      'Thay chocolate trắng bằng hạt macca cũng hợp lắm.',
    ],
  },
  {
    title: 'Tart trái cây kem custard rực rỡ cho tiệc tân gia',
    content:
      'Bạn mình tân gia, mình mang tới một chiếc tart trái cây to, ai cũng trầm trồ. Vỏ tart bơ giòn, kem custard vani mịn, trên mặt xếp kiwi, dâu, nho, xoài và việt quất.\nMẹo quan trọng: quét một lớp chocolate trắng mỏng lên đáy vỏ tart trước khi cho kem để vỏ không bị ỉu. Trái cây xếp xong quét lớp gel (mứt mơ đun với chút nước) để bóng đẹp và không bị khô. Lần đầu mình bỏ qua bước này, sau 2 tiếng trái cây khô héo và vỏ ỉu xìu.',
    tags: ['tart', 'trai-cay', 'custard'],
    kind: 'showoff',
    recipeSlug: 'tart-trai-cay-custard',
    comments: [
      'Quét chocolate trắng lót đáy, mẹo xịn quá.',
      'Không có mứt mơ thì quét gì cho bóng bạn?',
      'Màu sắc rực rỡ đẹp như tranh.',
      'Custard để được bao lâu trong tủ lạnh bạn?',
      'Tân gia mà có bánh này thì sang quá.',
    ],
  },
  {
    title: 'Pudding xoài sữa dừa, món giải nhiệt mùa xoài',
    content:
      'Mùa xoài cát ở quê ngoại, nhà mình được gửi lên cả thùng nên mình làm pudding cho cả xóm. Xoài xay mịn với sữa dừa, đường và gelatin, đổ vào ly nhỏ để tủ lạnh 3 tiếng.\nMình giữ lại một ít xoài cắt hạt lựu để rắc lên mặt, thêm hạt é ngâm và một thìa nước cốt dừa. Xoài ngọt tùy trái nên nếm trước khi cho đường, đừng cho theo công thức máy móc. Pudding mềm mịn, thơm mùi xoài chín, béo nhẹ vị dừa. Mấy bà hàng xóm qua xin công thức về làm cho cháu.',
    tags: ['pudding', 'xoai', 'giai-nhiet'],
    kind: 'share',
    recipeSlug: 'pudding-xoai-sua-dua',
    comments: [
      'Thêm hạt é là đúng kiểu Việt.',
      ['Xoài keo làm được không bạn?', ['@author: Được nha, xoài keo hơi chua và xơ hơn nên bạn lọc qua rây và tăng chút đường.']],
      'Nếm trước khi cho đường, lời khuyên chuẩn.',
      'Mình làm cho con, con ăn liền 3 ly.',
    ],
  },
  {
    title: 'Bread pudding từ bánh mì cũ, ngon không ngờ',
    content:
      'Nhà mình hay dư bánh mì sandwich để quá ngày, bỏ thì tiếc nên mình làm bread pudding. Bánh mì cắt khối, ngâm trong hỗn hợp trứng, sữa, kem tươi, đường nâu và quế ít nhất 30 phút cho thấm đều.\nBánh mì càng khô càng hút nước tốt, nên bánh mì cũ 2–3 ngày là lý tưởng. Mình thêm nho khô ngâm rum và rải bơ cắt hạt lên mặt trước khi nướng. Nướng 175°C khoảng 40 phút tới khi mặt vàng giòn, ruột mềm như custard. Rưới sốt caramel muối lên, ăn ấm vào ngày mưa thì không gì bằng.',
    tags: ['bread-pudding', 'tan-dung', 'trang-mieng'],
    kind: 'share',
    recipeSlug: 'bread-pudding',
    comments: [
      'Món tận dụng đồ thừa mà ngon thế này thì tuyệt.',
      'Bánh mì Việt Nam làm được không bạn?',
      'Sốt caramel muối làm món này nâng tầm hẳn.',
      'Mình thêm chuối cắt lát, ngon lắm.',
    ],
  },
  {
    title: 'Waffle giòn rụm cho bữa sáng cuối tuần',
    content:
      'Mua máy waffle cả năm mà làm toàn ra bánh mềm ỉu, cho tới khi mình thử công thức này. Bí quyết là tách trứng: lòng đỏ trộn với bột, lòng trắng đánh bông rồi fold vào sau cùng, thêm chút bột bắp cho vỏ giòn.\nMáy waffle phải làm nóng thật kỹ, quét mỏng bơ. Đừng mở nắp sớm, chờ đến khi hơi nước bốc lên gần hết mới mở. Bánh ra khỏi máy để trên rack, đừng xếp chồng lên nhau kẻo hơi nước làm ỉu. Ăn với mật ong, dâu tươi và chút kem tươi, cả nhà ăn sáng vui vẻ.',
    tags: ['waffle', 'an-sang', 'cuoi-tuan'],
    kind: 'share',
    recipeSlug: 'waffle-gion',
    comments: [
      'Không xếp chồng, mình toàn mắc lỗi này.',
      ['Bột làm từ tối hôm trước được không bạn?', ['@author: Phần lòng đỏ trộn bột thì được, để tủ lạnh. Lòng trắng nên đánh vào buổi sáng trước khi nướng nha.']],
      'Bột bắp làm vỏ giòn thật, cảm ơn bạn.',
      'Ăn với kem vani và sốt chocolate cũng ngon.',
      'Máy waffle tròn hay vuông làm đều được bạn nhỉ?',
    ],
  },
  {
    title: 'Pancake Nhật bông xốp, cao 4cm mà không xẹp',
    content:
      'Món này hot trend mấy năm trước, mình thử hoài toàn bị xẹp như bánh tráng. Cuối cùng mình tìm ra 3 điều: meringue đánh tới chóp cứng nhưng vẫn mịn, chảo lửa thật nhỏ, và đậy nắp có thêm vài giọt nước để tạo hơi nước.\nMỗi bánh chồng 3 muỗng bột lên nhau thành tháp, sau 2 phút thêm một muỗng nữa lên đỉnh. Chiên mỗi mặt 4–5 phút, lật thật nhẹ nhàng. Bánh cao rung rinh, mềm như mây, ăn với bơ, mật ong và dâu. Mình làm cho em gái vào sáng sinh nhật, nó chụp hình cả chục tấm mới chịu ăn.',
    tags: ['pancake', 'souffle', 'an-sang'],
    kind: 'showoff',
    recipeSlug: 'souffle-pancake',
    comments: [
      'Cao rung rinh đúng chuẩn, phục bạn.',
      'Không có chảo chống dính thì làm được không?',
      'Thêm nước vào chảo rồi đậy nắp, mẹo hay quá.',
      'Em gái bạn chắc vui lắm.',
      'Mình làm bị sống bên trong, chắc lửa chưa đủ nhỏ để chín từ từ.',
    ],
  },
];
