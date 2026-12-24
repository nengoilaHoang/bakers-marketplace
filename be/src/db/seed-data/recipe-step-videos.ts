import type { IngredientImageKey, ToolImageKey } from './image-keys.js';

// SHA-256 (base64) của thumbnail.mp4 và step1.mp4, step2.mp4, ... theo đúng thứ tự.
type VideoRecipeSeed = {
  idPrefix: string;
  folder: string;
  slug: string;
  title: string;
  description: string;
  portion: number;
  thumbnailSha256: string;
  tags: string[];
  ingredients: Array<[name: string, amount: number, unit: string, image: IngredientImageKey]>;
  tools: Array<[name: string, amount: number, image: ToolImageKey]>;
  steps: Array<{ description: string; sha256: string }>;
  notes: string[];
  // Người đăng công thức (và bài viết chia sẻ nó). Một bài chỉ được gắn công thức của chính người đăng.
  authorEmail: string;
  // Bài viết giới thiệu công thức. Trên bảng tin diễn đàn các bài này xen kẽ với bài cũ có ảnh,
  // feedOrder là vị trí của bài trong nhóm bài video (1 = bài đầu tiên của bảng tin).
  post: {
    feedOrder: number;
    title: string;
    content: string;
    tags: string[];
    // Bình luận, hoặc [bình luận, các trả lời]; trả lời bắt đầu bằng "@author:" là của người đăng.
    comments: Array<string | [string, string[]]>;
  };
};

export const VIDEO_RECIPES: VideoRecipeSeed[] = [
  {
    idPrefix: 'ca6e1e01-1217-4a26-8b01',
    folder: 'recipes1',
    slug: 'canele-bordeaux',
    title: 'Bánh Canelé Bordeaux',
    description: 'Những chiếc bánh Canelé vùng Bordeaux vỏ ngoài caramel hóa nâu gụ giòn rụm, thơm quyện sáp ong bơ cháy nhẹ, ẩn bên trong là lớp ruột custard mềm dẻo ánh tổ ong mịn màng. Hương hạt vani Madagascar tươi hòa cùng rượu Rhum đen đậm đà mang lại dư vị ngọt thanh và sang trọng chuẩn tiệm bánh Pháp cổ điển.',
    portion: 12,
    thumbnailSha256: 'TOZM5oqs+Pv/OiklxiH9xCbRS59asFoSd2r9fLSc85w=',
    tags: ['canele', 'banh-phap', 'vani-rum', 'vo-caramel', 'trang-mieng'],
    ingredients: [
      ['Sữa tươi nguyên kem không đường', 500, 'ml', 'milk'],
      ['Quả vani Madagascar', 1, 'quả', 'vanilla'],
      ['Bơ lạt', 50, 'g', 'butter'],
      ['Trứng gà nguyên quả', 2, 'quả', 'eggs'],
      ['Lòng đỏ trứng gà', 2, 'quả', 'egg-yolks'],
      ['Đường cát trắng mịn', 220, 'g', 'sugar'],
      ['Bột mì đa dụng (protein 10–11%)', 115, 'g', 'flour'],
      ['Rượu Rhum đen (Dark Rum)', 60, 'ml', 'rum'],
      ['Muối tinh', 1, 'g', 'salt'],
      ['Sáp ong thực phẩm (tráng khuôn)', 20, 'g', 'beeswax'],
      ['Bơ lạt (tráng khuôn)', 20, 'g', 'butter'],
    ],
    tools: [
      ['Khuôn canelé bằng đồng hoặc thép chống dính (55mm)', 12, 'canele-mold'],
      ['Nồi đế dày', 1, 'saucepan'],
      ['Âu trộn lớn', 1, 'mixing-bowl'],
      ['Phới lồng', 1, 'whisk'],
      ['Rây bột mịn', 1, 'sieve'],
      ['Dao nhọn nhỏ', 1, 'knife'],
      ['Bình đong có vòi rót', 1, 'measuring-jug'],
      ['Cọ quét silicon', 1, 'pastry-brush'],
      ['Khay nướng phẳng', 1, 'baking-tray'],
      ['Lò nướng', 1, 'oven'],
      ['Rack làm nguội', 1, 'cooling-rack'],
    ],
    steps: [
      {
        description: 'Rạch đôi quả vani Madagascar theo chiều dọc, dùng sống dao cạo sạch hạt đen cho vào nồi đế dày cùng phần vỏ quả, sữa tươi nguyên kem, 50g bơ lạt và muối. Đun lửa vừa đến khi sữa sôi lăn tăn quanh mép nồi (khoảng 85–90°C) và bơ tan chảy hoàn toàn thì tắt bếp, đậy nắp ủ 15 phút cho tinh dầu vani ngấm sâu rồi để nguội về khoảng 50°C.',
        sha256: 'IsSC2wYeWGzz7G8KHmKc9t4dqsomzdtydWQ9qFf2Hb8=',
      },
      {
        description: 'Cho 2 trứng gà nguyên quả, 2 lòng đỏ trứng và 220g đường cát mịn vào âu trộn lớn. Dùng phới lồng khuấy nhẹ nhàng theo vòng tròn sát đáy âu khoảng 1 phút cho đường vừa hòa quyện vào trứng thành hỗn hợp vàng sánh mịn; tuyệt đối không đánh mạnh làm nổi bọt khí vì bọt sẽ khiến bánh bị đội phồng và rỗ mặt khi nướng.',
        sha256: 'eqoBKJ6QcvzwtbjEhXMHuXO3qX+gsiMn+wcgqoOmyqk=',
      },
      {
        description: 'Rây 115g bột mì đa dụng trực tiếp vào âu trứng đường, khuấy nhẹ tay đến khi vừa hết vệt bột khô. Vớt bỏ vỏ quả vani trong nồi sữa, sau đó rót từ từ sữa ấm (khoảng 45–50°C) vào âu bột theo ba đợt, vừa rót vừa khuấy chậm rãi để tránh vón cục và tạo thành khối bột lỏng mịn mượt như kem tươi chưa đánh bông.',
        sha256: 'CL/Y/jS7mJ+w2co/lU/2XlSYsn4I7raG+5ovjIetdvQ=',
      },
      {
        description: 'Đợi bột nguội về nhiệt độ phòng, rót 60ml rượu Rhum đen vào khuấy đều rồi lọc toàn bộ bột qua rây mịn sang một âu sạch để loại bỏ hoàn toàn cặn nhỏ. Dùng màng bọc thực phẩm áp sát mặt bột (chống đóng váng) rồi cất ngăn mát tủ lạnh tối thiểu 24 giờ, lý tưởng nhất là 36–48 giờ để gluten nghỉ hẳn và hương vani – rhum hòa quyện sâu.',
        sha256: 'Z1EV3yFRFQ8Ks/PAQB+NP8KrOOjMOJLV2Chg42MFd5k=',
      },
      {
        description: 'Đun chảy 20g sáp ong thực phẩm cùng 20g bơ lạt ở lửa nhỏ đến khi trong suốt và hòa đều (khoảng 75–80°C), đồng thời làm ấm nhẹ 12 khuôn canelé. Rót hoặc quét nhanh một lượng nhỏ hỗn hợp sáp ong bơ tráng đều lòng từng khuôn, lập tức úp ngược khuôn lên rack trong 10 phút cho phần dư nhỏ xuống hết để chỉ còn lớp màng siêu mỏng, rồi cất khuôn vào ngăn mát 15 phút cho sáp đông cứng.',
        sha256: 'TxAX3wUVzZLX89WnWfTrONJ2YhoexlmoksEwV3Ibkw8=',
      },
      {
        description: 'Lấy âu bột từ tủ lạnh ra trước 30–45 phút để bột hồi về khoảng 18–20°C; khuấy nhẹ nhàng từ đáy âu để kéo phần bơ và hạt vani lắng ở đáy hòa quyện trở lại mà không tạo bọt, sau đó rót vào bình đong có vòi. Song song, làm nóng lò ở 240°C (chế độ hai lửa, tắt quạt) cùng khay nướng đặt sẵn ở rãnh dưới tối thiểu 25 phút.',
        sha256: 'x4J8LPJBxcz6vgaXXxhFUTxmFBaDpkdpTdAIBnZaG90=',
      },
      {
        description: 'Xếp 12 khuôn canelé đã đông lớp sáp ong bơ ngay ngắn trên khay nướng nguội lót giấy nến hoặc tấm silicon. Cầm bình rót từ từ từng khuôn, dừng lại khi mặt bột cách miệng khuôn khoảng 5–6mm để bánh có khoảng trống nở vồng nhẹ ở giai đoạn đầu rồi tự co xuống vừa khít khuôn.',
        sha256: 'inHZ3YNG+lS5NNf/CpAuZ/hlf8ChXk237UBv5lRvYC8=',
      },
      {
        description: 'Đặt khay khuôn lên trên mặt khay nướng đang nóng rực trong lò và nướng sốc nhiệt ở 240°C trong 12–15 phút đầu tiên. Ở giai đoạn này bơ và đường trong bột sôi mạnh, tạo lớp vỏ caramel ban đầu; quan sát nếu thấy bột phồng cao vượt miệng khuôn thì có thể kéo nhanh khay ra ngoài gõ nhẹ một cái lên mặt bàn để bánh hạ xuống rồi đẩy vào lò ngay.',
        sha256: '6oK8bgEeYoByhHrCTH3m+ndxs6dAFhQSOJRzVOFvOjE=',
      },
      {
        description: 'Hạ nhiệt lò xuống 180°C và nướng tiếp 45–55 phút cho đến khi phần mặt trên cùng của bánh chuyển màu nâu cánh gián đậm, sờ nhẹ thấy cứng và có mùi thơm bơ caramel nồng nàn. Lấy khay ra khỏi lò, dùng khăn dày cầm từng khuôn nóng úp ngược dứt khoát lên rack cho bánh trượt ra, để nguội hoàn toàn ít nhất 45 phút trên rack để lớp sáp đường đóng kính giòn rụm rồi cắt thử một chiếc kiểm tra ruột tổ ong.',
        sha256: 'UuF8WKhbHj04R8R/IUriWtvTfbb+0k3o66OK/hVk2EA=',
      },
    ],
    notes: [
      'Bắt buộc ủ lạnh bột tối thiểu 24 giờ: Nếu đem nướng ngay sau khi trộn, các bọt khí li ti và độ đàn hồi của gluten khiến bột trào vồng khỏi khuôn như mũ nấm và tách lớp khi nướng. Ủ đủ 24–48 giờ giúp ruột bánh đặc mịn, dẻo ẩm đúng chuẩn custard.',
      'Thay thế sáp ong nếu chưa có sẵn: Có thể dùng bơ lạt mềm quét thật mỏng rồi làm lạnh sâu khuôn trước khi rót bột, tuy nhiên hỗn hợp sáp ong và bơ tỷ lệ 1:1 mới tạo được lớp vỏ mỏng như kính, giòn vang và ánh bóng đặc trưng không bị cháy khét.',
      'Nhận biết đúng màu chín chuẩn Bordeaux: Canelé đạt chuẩn có lớp vỏ màu nâu gỗ gụ đậm (mahogany) chứ không phải vàng nhạt như bánh bông lan. Ở 20 phút cuối tại 180°C, nếu mặt đáy lộ trên miệng khuôn có dấu hiệu quá sậm màu, hãy đậy hờ một tờ giấy bạc lên trên.',
      'Tháo khuôn khi còn nóng và không ủ kín: Luôn úp ngược lấy bánh ra ngay trong 2–3 phút đầu sau khi ra lò để hơi ẩm thoát hết; để nguội trong khuôn hoặc cất hộp kín lúc còn ấm sẽ làm vỏ bị hấp hơi mềm ỉu.',
      'Bảo quản và làm giòn lại: Bánh ngon nhất trong 6–8 tiếng đầu ở nhiệt độ phòng thoáng mát (tuyệt đối không bỏ tủ lạnh). Nếu bánh sang ngày hôm sau bị mềm vỏ, nướng lại ở 200°C trong 5–6 phút rồi đặt lên rack 15 phút cho lớp caramel đông giòn trở lại.',
    ],
    authorEmail: 'yen.bakehouse@example.com',
    post: {
      feedOrder: 1,
      title: 'Canelé Bordeaux: vỏ caramel giòn, ruột custard mềm như tiệm Pháp',
      content:
        'Canelé là món mình mê nhất mỗi lần ghé tiệm bánh Pháp, nên tháng này quyết tự làm cho bằng được. Bí quyết nằm ở bột ủ lạnh qua đêm (ít nhất 24 tiếng) và lớp sáp ong trộn bơ tráng khuôn thật mỏng, nướng ra vỏ nâu gụ giòn rụm mà ruột vẫn mềm dẻo ánh tổ ong.\nMình quay video từng bước để mọi người dễ theo, nhất là đoạn nướng hai mức nhiệt: 240°C trong 12–15 phút đầu cho vỏ lên màu, rồi hạ còn 180°C nướng tiếp 45–55 phút cho chín đều. Ai làm thử nhớ kể mình nghe nha!',
      tags: ['canele', 'banh-phap', 'video-tung-buoc'],
      comments: [
        ['Khuôn đồng đắt quá, dùng khuôn silicon có ra vỏ giòn không bạn?', ['@author: Khuôn silicon vỏ sẽ mềm hơn và khó lên màu đều, nếu dùng thì nướng lâu hơn 10 phút và tráng sáp kỹ nha.']],
        'Video từng bước dễ hiểu ghê, lưu lại cuối tuần làm liền.',
        'Nhìn lát cắt tổ ong mê thật sự!',
      ],
    },
  },
  {
    idPrefix: 'f0cacc1a-1217-4a26-8b02',
    folder: 'recipes2',
    slug: 'focaccia-thao-moc-ca-chua-bi',
    title: 'Bánh Mì Focaccia Thảo Mộc Cà Chua Bi',
    description: 'Ổ bánh mì focaccia kiểu Ý độ ẩm cao 80% với lớp vỏ rán dầu ô liu vàng giòn rụm, ruột bánh đàn hồi xốp nhẹ đầy lỗ khí tổ ong tự nhiên. Bề mặt lún sâu ôm trọn từng nửa cà chua bi ngọt mọng, lá hương thảo thơm nồng và những hạt muối biển giòn tan mằn mặn, thích hợp dùng kèm súp nóng, salad hoặc cắt lát kẹp thịt nguội.',
    portion: 8,
    thumbnailSha256: 'Zm3sbKvMjEGQsRNHxkzCwrjrr7lh+JBAIjs/MYm3RRQ=',
    tags: ['focaccia', 'banh-mi-y', 'thao-moc', 'ca-chua-bi', 'bread'],
    ingredients: [
      ['Bột mì số 13 (bột bánh mì)', 500, 'g', 'bread-flour'],
      ['Nước ấm (28–30°C)', 400, 'ml', 'water'],
      ['Men instant', 5, 'g', 'yeast'],
      ['Mật ong', 10, 'g', 'honey'],
      ['Muối biển mịn', 10, 'g', 'salt'],
      ['Dầu ô liu nguyên chất (Extra Virgin)', 60, 'ml', 'olive-oil'],
      ['Cà chua bi đỏ', 180, 'g', 'tomato'],
      ['Hương thảo tươi (rosemary)', 10, 'g', 'rosemary'],
      ['Húng tây tươi (thyme hoặc oregano)', 5, 'g', 'thyme'],
      ['Tỏi tép', 2, 'tép', 'garlic'],
      ['Muối biển hạt to (flaky sea salt)', 6, 'g', 'salt'],
    ],
    tools: [
      ['Tô trộn thủy tinh lớn', 1, 'mixing-bowl'],
      ['Cân điện tử', 1, 'scale'],
      ['Cây vét bột silicon', 1, 'spatula'],
      ['Khay nướng chữ nhật 23 × 33 cm', 1, 'baking-tray'],
      ['Màng bọc thực phẩm', 1, 'cling-film'],
      ['Cọ quét silicon', 1, 'pastry-brush'],
      ['Lò nướng', 1, 'oven'],
      ['Rack làm nguội', 1, 'cooling-rack'],
      ['Dao răng cưa cắt bánh', 1, 'bread-knife'],
    ],
    steps: [
      {
        description: 'Cân 500 g bột mì số 13 và 10 g muối biển mịn vào tô thủy tinh lớn. Hòa tan 5 g men instant và 10 g mật ong vào 400 ml nước ấm (28–30°C), chờ 5 phút cho men sủi bọt nhẹ rồi đổ cùng 15 ml dầu ô liu nguyên chất vào tô bột. Dùng cây vét bột trộn đều 2–3 phút đến khi toàn bộ bột thấm nước kết thành khối lổn nhổn còn ướt dính, không còn bột khô dưới đáy tô; đậy kín và để bột nghỉ 20 phút cho bột ngậm nước hoàn toàn.',
        sha256: 'EFYB5FpUnBKRLSEO/ZIEAT5toKYF+0xfRTTQK1JTRg0=',
      },
      {
        description: 'Làm ướt nhẹ hai bàn tay bằng nước sạch để bột độ ẩm cao không dính da. Luồn các đầu ngón tay xuống dưới một cạnh khối bột trong tô, kéo nhẹ thẳng lên trên cho đến khi cảm nhận được lực căng nhẹ mà không làm rách bột rồi gập phủ sang cạnh đối diện. Xoay tô 90 độ và lặp lại thao tác đủ 4 góc (1 vòng hoàn chỉnh), sau đó đậy kín tô và ủ nghỉ 30 phút ở nhiệt độ phòng (25–27°C).',
        sha256: 'U/hGGZO0z1kko28dIj34LeCRqzkGgZxSpVnhYdT/yEc=',
      },
      {
        description: 'Sau 30 phút nghỉ, mở nắp và tiếp tục làm ướt tay rồi thực hiện vòng kéo-gập thứ hai qua đủ 4 cạnh quanh tô. Lúc này khối bột đã ngậm nước sâu, có độ đàn hồi rõ rệt, bề mặt láng hơn và bắt đầu giữ lại các túi khí nhỏ bên trong. Đậy kín tô trở lại và ủ thêm 30 phút ở nhiệt độ phòng.',
        sha256: '1izzyPFpB8N5nJgVXBnnBcQDBcTzzUhU/Folj97y4Xo=',
      },
      {
        description: 'Thực hiện 1 lượt cuộn bột (coil fold): nhúng ướt hai bàn tay, luồn dưới phần giữa hai bên khối bột rồi nhấc nhẹ lên để hai đầu bột tự rủ xuống và cuộn gọn xuống dưới đáy; xoay tô 90 độ và nhấc cuộn thêm một lần nữa đến khi mặt bột căng bóng, tròn mịn. Đậy kín tô bằng màng bọc thực phẩm và ủ ở nhiệt độ phòng khoảng 60 phút (hoặc ủ lạnh 4°C trong 12–18 giờ) đến khi bột nở gấp đôi, rung nhẹ thấy khối bột phập phồng nảy khí và có nhiều bọt khí li ti qua thành tô thủy tinh.',
        sha256: '6AZrPchy+xXVZVoOMZEHhvyoDE/gJfA7hsCiD9/cSZg=',
      },
      {
        description: 'Rưới đều 25 ml dầu ô liu vào lòng khay nướng chữ nhật 23 × 33 cm, dùng cọ hoặc tay láng đều khắp đáy và góc khay. Nhẹ nhàng gỡ mép bột ra khỏi thành tô và trút khối bột đã nở gấp đôi vào giữa khay, lật nhẹ một lượt để mặt bột áo lớp dầu mỏng giúp không bị khô. Dùng các đầu ngón tay nhẹ nhàng dàn bột rộng ra hướng về 4 góc khay (nếu bột còn co lại thì đậy kín nghỉ 10 phút rồi kéo giãn tiếp cho phủ hết đáy khay), đậy hờ màng bọc và ủ lần hai 45–60 phút đến khi bột phồng cao gần đầy thành khay và xuất hiện nhiều bọt khí dưới lớp màng mặt.',
        sha256: 'S8HUQeb40ZZ5iQTo6xCrq9lTt8i98XDIQ3w2C5EGyLI=',
      },
      {
        description: 'Bật làm nóng lò trước ít nhất 25 phút ở 220°C (chế độ hai lửa, đặt rãnh thấp hơn giữa một nấc để đáy bánh giòn). Trong lúc chờ bột ủ xong, cắt đôi 180 g cà chua bi theo chiều dọc rồi đặt úp mặt cắt lên khăn giấy thấm ráo nước trong 10 phút; tước 10 g lá hương thảo và 5 g húng tây ngâm nhanh vào chén nhỏ chứa 20 ml dầu ô liu cùng 2 tép tỏi đập dập để thảo mộc ngậm dầu, giữ hương thơm và không bị cháy xém khi nướng ở nhiệt cao.',
        sha256: 'cUtsXkH42WZpx3e7WC/BWI1S5Q2aHwr7ubAw/aDrtHQ=',
      },
      {
        description: 'Rưới đều 20 ml dầu ô liu ngâm thảo mộc (bỏ phần xác tỏi) lên khắp bề mặt khối bột đã phồng đầy bọt khí trong khay. Nhúng ướt dầu vào các đầu ngón tay, nhấn thẳng đứng cả 10 đầu ngón tay sâu xuống chạm đáy khay rồi nhấc lên dứt khoát đều khắp mặt bột để tạo những hố sâu đọng dầu và kích hoạt hàng loạt bọt khí lớn phồng rộp lên mặt bánh. Xếp đều các nửa cà chua bi (mặt cắt hướng lên trên) ấn lún nhẹ nửa quả vào hố bột, rải đều lá hương thảo, húng tây và rắc 6 g muối biển hạt to lên khắp bề mặt.',
        sha256: 'b8GpBHkC7YloNKiwdZnNephNSkz6K8/y4Hdg2hQ0GiQ=',
      },
      {
        description: 'Đưa khay bánh vào lò đã đủ nhiệt 220°C và nướng 22–26 phút. Nhiệt cao kết hợp lượng dầu ô liu ở đáy và mặt khay sẽ tạo hiệu ứng rán giòn vỏ ngoài trong khi ruột vẫn mềm ẩm; nướng đến khi rìa bánh nâu giòn, mặt bánh vàng hổ phách rực rỡ, cà chua bi hơi nhăn xém nhẹ và nhiệt độ tâm bánh đạt 96–98°C.',
        sha256: '0k9cfGk5gisFiCaQ2o9u/h+qNEqbA3kLsMjmns3zPRk=',
      },
      {
        description: 'Để bánh nghỉ trong khay 3 phút cho dịu dầu rồi dùng xẻng mỏng nạy nhẹ quanh mép khay, chuyển nguyên ổ bánh sang rack làm nguội 15–20 phút để hơi ẩm thoát ra hết, giúp đáy bánh giòn rụm không bị ỉu. Dùng dao răng cưa cắt bánh thành 8 miếng vuông đều nhau, xé hoặc bẻ nhẹ một miếng để lộ kết cấu lỗ khí tổ ong ẩm mượt bên trong và thưởng thức khi còn ấm.',
        sha256: 'rHznCIKSphzil2dIyhriLRFXI92Aw4Jh7vyGuVGBedI=',
      },
    ],
    notes: [
      'Khắc phục bột dính tay với độ ẩm 80%: Luôn làm ướt bàn tay bằng nước sạch hoặc thoa lớp dầu ô liu mỏng trước khi kéo-gập bột; tuyệt đối không rắc thêm bột mì khô vì sẽ làm ruột bánh bị đặc và mất cấu trúc xốp mọng nước.',
      'Ủ lạnh qua đêm giúp tăng chiều sâu hương vị: Sau Bước 4, có thể đậy kín tô cho vào ngăn mát 4°C trong 12–24 giờ rồi mới trút ra khay ở Bước 5 (để bột ở nhiệt độ phòng 20–30 phút cho dịu lạnh trước khi dàn khay); bánh sẽ nở bọt khí lớn hơn và thơm mùi lên men tinh tế hơn hẳn.',
      'Ngăn thảo mộc bị cháy khét ở 220°C: Luôn nhúng hoặc trộn lá hương thảo và húng tây qua dầu ô liu trước khi xếp lên bánh, đồng thời ấn nửa quả cà chua bi hơi chìm vào mặt bột phồng để khi bánh nở thêm không đẩy bung phần nhân ra ngoài.',
      'Bảo quản và làm nóng lại chuẩn giòn: Focaccia ngon nhất trong ngày; phần dư bọc kín để nhiệt độ phòng tối đa 2 ngày hoặc cấp đông từng miếng tối đa 1 tháng. Khi ăn lại, nướng ở 190°C trong 5–6 phút hoặc áp chảo khô lửa vừa để vỏ giòn rụm như mới.',
      'Biến tấu nhân mặt bánh linh hoạt: Có thể thay thế hoặc kết hợp cà chua bi với ô liu đen tách hạt thái khoanh, hành tím thái lát mỏng ngâm dầu, hoặc thêm ít phô mai bào parmesan lên bề mặt trong 5 phút nướng cuối.',
    ],
    authorEmail: 'yen.bakehouse@example.com',
    post: {
      feedOrder: 3,
      title: 'Focaccia thảo mộc cà chua bi: không cần nhồi, chỉ cần kéo gập',
      content:
        'Ai sợ nhồi bột thì thử focaccia đi, độ ẩm 80% nhưng chỉ cần kéo gập bột vài lượt là ruột bánh đàn hồi, đầy lỗ khí to. Lớp đáy rán trong dầu ô liu nên vàng giòn, bên trên ấn cà chua bi, hương thảo và rắc muối biển.\nMình có quay video cho từng bước, đoạn quan trọng nhất là lúc dùng ngón tay ấn lỗ trên mặt bột: ấn sâu chạm đáy khay thì bánh mới có những hõm đặc trưng. Ăn nóng chấm dầu ô liu với giấm balsamic là hết sẩy.',
      tags: ['focaccia', 'banh-mi', 'video-tung-buoc'],
      comments: [
        ['Ủ lạnh qua đêm thì sáng ra có cần để bột về nhiệt độ phòng không bạn?', ['@author: Có nha, để bột ở nhiệt độ phòng 20–30 phút cho dịu lạnh rồi mới dàn ra khay.']],
        'Bánh của bạn lỗ khí đẹp quá trời.',
        'Mình làm theo được ngay lần đầu, cả nhà khen nức nở.',
        'Thay hương thảo bằng lá húng tây được không ta?',
      ],
    },
  },
  {
    idPrefix: 'c8e9e003-1217-4a26-8b03',
    folder: 'recipes3',
    slug: 'mille-crepe-earl-grey',
    title: 'Bánh Crêpe Ngàn Lớp Trà Bá Tước',
    description: 'Bánh crêpe ngàn lớp trà Bá Tước chinh phục vị giác với gần hai mươi lớp vỏ bánh mỏng tang, mềm mịn đan xen lớp kem tươi mascarpone ủ trà thơm dịu hương cam bergamot. Hương vị thanh tao, béo nhẹ mà không ngấy khiến từng lát bánh tan chảy êm ái ngay đầu lưỡi.',
    portion: 8,
    thumbnailSha256: '7M1gnF1fBzlv5BpolcJZq5g7NctRBrbX8gNQrFVgTlw=',
    tags: ['mille-crepe', 'tra-ba-tuoc', 'earl-grey', 'banh-crepe', 'kem-tuoi'],
    ingredients: [
      ['Sữa tươi không đường', 580, 'ml', 'milk'],
      ['Lá trà Bá Tước (Earl Grey)', 10, 'g', 'tea'],
      ['Trứng gà', 4, 'quả', 'eggs'],
      ['Đường cát mịn', 55, 'g', 'sugar'],
      ['Bột mì số 8 (bột làm bánh ngọt)', 160, 'g', 'cake-flour'],
      ['Tinh bột bắp', 15, 'g', 'cornstarch'],
      ['Bơ lạt', 45, 'g', 'butter'],
      ['Chiết xuất vani', 1, 'thìa cà phê', 'vanilla'],
      ['Muối tinh', 1, 'g', 'salt'],
      ['Kem tươi (Whipping Cream 35% béo)', 500, 'ml', 'heavy-cream'],
      ['Lá trà Bá Tước ủ kem', 8, 'g', 'tea'],
      ['Phô mai Mascarpone', 150, 'g', 'mascarpone'],
      ['Đường bột (icing sugar)', 55, 'g', 'powdered-sugar'],
      ['Bột trà Bá Tước xay siêu mịn', 3, 'g', 'tea'],
    ],
    tools: [
      ['Chảo chống dính đáy phẳng (đường kính 20 cm)', 1, 'pan'],
      ['Nồi nhỏ đáy dày', 1, 'saucepan'],
      ['Tô trộn lớn', 2, 'mixing-bowl'],
      ['Phới lồng cầm tay', 1, 'whisk'],
      ['Rây lọc mịn', 1, 'sieve'],
      ['Vá múc bột (dung tích ~40 ml)', 1, 'ladle'],
      ['Bàn xoay trang trí bánh', 1, 'turntable'],
      ['Dao chà láng (offset spatula)', 1, 'offset-spatula'],
      ['Vòng cắt bánh mousse (đường kính 18 cm)', 1, 'mousse-ring'],
      ['Máy đánh trứng cầm tay', 1, 'hand-mixer'],
    ],
    steps: [
      {
        description: 'Đun 580 ml sữa tươi không đường trong nồi nhỏ ở lửa vừa đến khoảng 80–85°C (sủi tăm lăn tăn quanh mép nồi, chưa sôi bùng). Tắt bếp, cho 10 g lá trà Bá Tước vào khuấy nhẹ, đậy nắp ủ kín 15 phút để chiết xuất trọn vẹn tinh dầu cam bergamot. Lọc qua rây mịn và ép nhẹ bã trà để thu khoảng 550 ml sữa trà ấm. Đồng thời đun chảy 45 g bơ lạt đến khi bốc mùi thơm nhẹ, để nguội về mức 35–40°C.',
        sha256: 'p05JbJxCfIJzLXZj2W9lc901c3bHStTKA0b9LdY7tdY=',
      },
      {
        description: 'Đập 4 quả trứng gà vào tô lớn, thêm 55 g đường cát, 1 g muối và 1 thìa cà phê chiết xuất vani, dùng phới lồng đánh tan đều nhẹ nhàng (không đánh bông tạo nhiều bọt). Rây trực tiếp 160 g bột mì số 8 và 15 g tinh bột bắp vào tô trứng, trộn theo chiều xoắn ốc từ tâm ra ngoài thành hỗn hợp sệt đặc mịn. Rót từ từ sữa trà ấm (khoảng 40°C) vào thành dòng nhỏ vừa rót vừa khuấy đều, sau cùng trộn quyện 45 g bơ tan nguội ấm.',
        sha256: 'CefeQbWG+oBiRT6MOULDZk8ECkWsQVpuWUzYb3FGSo8=',
      },
      {
        description: 'Rót toàn bộ bột crêpe qua rây lưới siêu mịn sang một tô sạch thứ hai để loại bỏ hoàn toàn cặn bột nhỏ và mảnh vụn lá trà lớn, chỉ giữ lại các hạt tinh trà li ti tự nhiên. Dùng màng bọc thực phẩm bọc sát bề mặt hoặc phủ kín miệng tô, cho vào ngăn mát tủ lạnh nghỉ tối thiểu 1 giờ (tốt nhất 2–4 giờ) để tinh bột ngậm đủ nước, gluten thư giãn và bọt khí tan hết.',
        sha256: 'oqKrp43ZpbURmia2qmj/IuBdCtJ7oKvhvrfIAgGKTpg=',
      },
      {
        description: 'Lấy bột khỏi tủ lạnh, khuấy nhẹ đáy tô rồi làm nóng chảo chống dính đáy phẳng 20 cm ở lửa vừa nhỏ (khoảng 150–160°C), phết một lớp dầu thực vật siêu mỏng rồi lau sạch bằng khăn giấy. Nhấc chảo khỏi bếp, dùng tay phải múc 1 vá đầy (~40 ml) bột rót vào giữa lòng chảo trong lúc tay trái nghiêng xoay cổ tay tròn đều để bột lan thành đĩa tròn mỏng dính. Áp chảo 45–60 giây đến khi mép bánh hơi ráo và mặt trên khô hẳn, dùng spatula lật úp 10–15 giây cho se mặt còn lại rồi trút ra khay lót giấy nến. Lặp lại cho đến hết bột để thu 18–22 vỏ bánh và để nguội hoàn toàn.',
        sha256: 'mIXCuJt7CBTC42/bHh6cEHNufWFhP3oNGMuG8zAiVK0=',
      },
      {
        description: 'Khi toàn bộ vỏ crêpe đã nguội hẳn về nhiệt độ phòng, xếp chồng ngay ngắn từng xấp 5–6 vỏ trên tấm thớt hoặc mặt giấy nến sạch (chọn 1–2 vỏ đẹp, phẳng và ít vết chảo nhất làm lớp phủ trên cùng). Đặt vòng cắt bánh đường kính 18 cm (hoặc đĩa tròn 18 cm) đè gọn lên tâm chồng bánh, dùng mũi dao nhỏ sắc lia một vòng gọn gàng để cắt bỏ phần viền hơi dày bên ngoài, tạo ra các lớp vỏ tròn đều tăm tắp.',
        sha256: '9baOUcPZnEhQU5NLQoDULB9NBFosberKqkjPw+Sbx2I=',
      },
      {
        description: 'Trước đó đã đun ấm 200 ml kem tươi với 8 g lá trà Bá Tước đến 75°C, ủ 20 phút, lọc bỏ bã và làm lạnh sâu ít nhất 4 giờ (hoặc qua đêm) cùng 300 ml kem tươi còn lại. Cho toàn bộ 500 ml kem lạnh (đạt 2–4°C), 150 g mascarpone lạnh và 55 g đường bột rây mịn vào tô inox đã làm lạnh. Đánh máy ở tốc độ trung bình–cao khoảng 3–4 phút đến khi kem nổi vân rõ, đặc bóng và tạo chóp đứng vừa (medium-stiff peaks), dừng ngay để tránh tách nước.',
        sha256: 'hB9iT+crX/HC82YEJq+THI3kRhgy7OFGxonPfsUBYas=',
      },
      {
        description: 'Phết một chấm nhỏ kem tươi lên tâm đĩa lót đặt trên bàn xoay để cố định vỏ bánh đầu tiên. Đặt vỏ crêpe thứ nhất vào giữa, múc khoảng 1,5 thìa canh (~25–30 g) kem tươi trà Bá Tước đặt vào tâm rồi dùng dao chà láng (offset spatula) phết đều ra sát mép tạo lớp kem mỏng khoảng 2–3 mm. Tiếp tục đặt vỏ bánh tiếp theo chồng khít lên trên, miết nhẹ lòng bàn tay từ giữa ra ngoài cho phẳng khí rồi phết lớp kem mới. Lặp lại đều tay qua 18–20 lớp bánh, giữ mặt ngoài phẳng và kết thúc bằng lớp vỏ crêpe đẹp nhất ở trên cùng.',
        sha256: 'Bx0n2LYiKQ0MN+LI5doRDv6b9ks7aWeZoEzFp6hM+/8=',
      },
      {
        description: 'Dùng màng bọc thực phẩm hoặc chụp lồng kín ổ bánh vừa ráp xong (tránh làm xẹp mặt bánh hoặc ám mùi tủ lạnh). Cho bánh vào ngăn mát tủ lạnh ở mức 3–5°C để nghỉ ít nhất 4 giờ, lý tưởng nhất là qua đêm (6–8 giờ), giúp lớp kem mascarpone đông se chắc chắn và hòa quyện độ ẩm dịu nhẹ vào từng lớp vỏ crêpe.',
        sha256: 'LqepdhJufGd4exTdeEcvIIIKRYFfGIjjyzNYk6ggXA0=',
      },
      {
        description: 'Lấy bánh từ tủ lạnh ra ngay trước khi thưởng thức. Dùng rây lọc mịn rắc đều 3 g bột trà Bá Tước xay siêu mịn lên khắp mặt bánh tạo lớp phủ nhung nâu xám thanh nhã (có thể bóp thêm vài chóp kem nhỏ trang trí rìa trên). Nhúng lưỡi dao dài bản mỏng vào nước nóng rồi lau thật khô bằng khăn sạch, dứt khoát ấn dao từ tâm xuống cắt từng lát bánh tam giác (lau khô và làm ấm dao sau mỗi nhát cắt) để lộ rõ gần 20 tầng vỏ và kem thẳng tắp.',
        sha256: 'KMgEBNJ3TudOe5LhcSFm3sqvovooqLh7EoMA+nDzAIo=',
      },
    ],
    notes: [
      'Bắt buộc ủ bột và lọc rây kỹ: Bột crêpe vừa đánh xong chứa nhiều bọt khí và sợi gluten căng, nếu đem tráng ngay vỏ bánh dễ bị rỗ lỗ, giòn gãy hoặc dai nhăn khi nguội. Ủ lạnh ít nhất 1 giờ giúp bột lắng bọt và đạt độ dẻo mượt hoàn hảo.',
      'Kiểm soát nhiệt độ chảo chống dính: Nên giữ lửa vừa nhỏ; nếu chảo quá nóng bột sẽ chín cứng ngay trước khi kịp láng tròn dẫn đến vỏ chỗ dày chỗ mỏng. Sau mỗi 3–4 cái, nếu thấy bề mặt chảo nóng gắt hãy nhấc ra hạ nhiệt trên khăn ẩm 5 giây rồi tráng tiếp.',
      'Tránh tách nước khi đánh kem ủ trà: Phần kem tươi đã đun nóng để ủ trà bắt buộc phải làm lạnh sâu xuống dưới 4°C trong ít nhất 4 giờ trước khi đánh cùng phần kem lạnh còn lại và mascarpone. Đánh kem ở tô inox đã ướp lạnh cũng giúp kem lên bông nhanh và giữ độ bóng mịn lâu hơn.',
      'Cắt lát bánh không bị bết kem: Bánh ngàn lớp chỉ cắt đẹp khi đã được làm lạnh định hình tối thiểu 4 giờ. Luôn nhúng dao vào nước nóng, lau thật khô trước mỗi đường cắt và cắt thẳng một nhát dứt khoát thay vì kéo cưa qua lại.',
      'Bảo quản và thay thế nguyên liệu: Bánh ngon nhất trong vòng 48–72 giờ khi bảo quản kín trong ngăn mát tủ lạnh (3–5°C), không nên cấp đông vì vỏ crêpe và kem mascarpone dễ bị bở tách nước khi rã đông. Nếu thích hương vị đậm đà hơn, có thể thay 10 g đường cát trong kem bằng 15 g mật ong hoa nhãn.',
    ],
    authorEmail: 'thaovy@example.com',
    post: {
      feedOrder: 2,
      title: 'Crêpe ngàn lớp trà Bá Tước, cắt ra thấy rõ từng lớp',
      content:
        'Mille crêpe nhìn cầu kỳ nhưng thật ra chỉ cần kiên nhẫn tráng khoảng 20 lớp vỏ thật mỏng. Mình ủ trà Bá Tước vào sữa để làm vỏ, ủ thêm vào kem tươi để làm nhân, nên mỗi miếng đều thơm mùi cam bergamot nhè nhẹ.\nMẹo nhỏ: lọc bột qua rây và ủ lạnh ít nhất 1 giờ cho vỏ không bị rỗ, kem tươi đánh vừa bông mềm thôi để phết mỏng đều. Để bánh trong tủ lạnh 4 tiếng rồi mới cắt thì lát cắt mới thẳng đẹp như trong video.',
      tags: ['mille-crepe', 'tra-earl-grey', 'video-tung-buoc'],
      comments: [
        'Từng lớp đều tăm tắp, chắc bạn tráng chảo quen tay lắm rồi.',
        ['Chảo bạn dùng cỡ bao nhiêu vậy?', ['@author: Mình dùng chảo chống dính 20 cm, mỗi lớp khoảng 1 vá nhỏ bột thôi nè.']],
        'Mùi trà Bá Tước với kem là combo mình thích nhất.',
      ],
    },
  },
  {
    idPrefix: 'c4077004-1217-4a26-8b04',
    folder: 'recipes4',
    slug: 'churros-sot-chocolate',
    title: 'Bánh Churros Giòn Sốt Chocolate',
    description: 'Những thanh churros tạo hình đui sao vàng ruộm, giòn rụm bên ngoài nhưng vẫn mềm ẩm, nhẹ xốp bên trong và thơm nồng hương bơ quế. Khi ăn còn nóng, lớp đường quế lấp lánh bám đều từng rãnh bánh hòa quyện hoàn hảo cùng chén sốt chocolate đen 70% sánh mịn, đắng nhẹ quyến rũ.',
    portion: 4,
    thumbnailSha256: '2E1knF2VbriXFK00pEJgAsSr2I4cVizbvDUYhtz8610=',
    tags: ['churros', 'chien-gion', 'sot-chocolate', 'banh-ngot', 'tay-ban-nha'],
    ingredients: [
      ['Nước lọc', 240, 'ml', 'water'],
      ['Bơ lạt', 60, 'g', 'butter'],
      ['Đường cát trắng (nấu bột)', 20, 'g', 'sugar'],
      ['Muối tinh', 3, 'g', 'salt'],
      ['Bột mì đa dụng (số 11)', 150, 'g', 'flour'],
      ['Trứng gà', 1, 'quả', 'eggs'],
      ['Tinh chất vani', 5, 'ml', 'vanilla'],
      ['Dầu thực vật (hướng dương hoặc hạt cải)', 800, 'ml', 'vegetable-oil'],
      ['Đường cát mịn (áo ngoài)', 80, 'g', 'sugar'],
      ['Bột quế Ceylon', 6, 'g', 'cinnamon'],
      ['Chocolate đen 70% cacao', 120, 'g', 'dark-chocolate'],
      ['Kem tươi whipping cream (35% béo)', 150, 'ml', 'heavy-cream'],
      ['Sữa tươi không đường', 30, 'ml', 'milk'],
      ['Bơ lạt (nấu sốt)', 10, 'g', 'butter'],
      ['Muối biển mịn (nấu sốt)', 1, 'g', 'salt'],
    ],
    tools: [
      ['Nồi đế dày (đun bột)', 1, 'saucepan'],
      ['Chảo sâu lòng đường kính 24–26 cm', 1, 'pan'],
      ['Đui bắt kem hình sao hở (Wilton 1M hoặc 8B)', 1, 'piping-bag'],
      ['Túi bắt kem vải hoặc nhựa dày', 1, 'piping-bag'],
      ['Kéo nhà bếp sạch', 1, 'kitchen-scissors'],
      ['Nhiệt kế thực phẩm đo dầu', 1, 'thermometer'],
      ['Phới dẹt silicon (spatula)', 1, 'spatula'],
      ['Phới lồng cầm tay', 1, 'whisk'],
      ['Đũa dài hoặc kẹp gắp chịu nhiệt', 1, 'tongs'],
      ['Khay lưới ráo dầu kèm giấy thấm dầu', 1, 'cooling-rack'],
      ['Nồi nhỏ (làm sốt chocolate)', 1, 'saucepan'],
      ['Đĩa trẹt lòng sâu (trộn đường quế)', 1, 'plate'],
    ],
    steps: [
      {
        description: 'Trộn đều 80 g đường cát mịn với 6 g bột quế Ceylon trong đĩa trẹt lòng sâu rồi để sang một bên dùng lăn bánh lúc còn nóng. Rây mịn sẵn 150 g bột mì đa dụng ra tô sạch; lắp đui bắt kem hình sao hở (Wilton 1M hoặc 8B, 6–8 cánh) vào túi bắt kem loại dày, cắt đầu túi vừa khít miệng đui và lồng túi vào ly cao để lát nữa dễ múc bột.',
        sha256: '0eDIj5tMOitr/DBJspVkiIkP8oWDzpBvNRRs3PTFD+g=',
      },
      {
        description: 'Cho 240 ml nước lọc, 60 g bơ lạt cắt khối nhỏ, 20 g đường cát trắng và 3 g muối tinh vào nồi đế dày đặt trên bếp. Bật lửa vừa, khuấy nhẹ bằng phới dẹt silicon cho bơ tan chảy hoàn toàn trước khi chất lỏng bắt đầu sôi bùng lên ở mép nồi (~100°C).',
        sha256: 'H2ZbcrKR3+fdUBPFF5fI34+0Szdr0GEMJgTwec/IJEk=',
      },
      {
        description: 'Hạ lửa xuống mức nhỏ nhất, đổ dứt khoát toàn bộ 150 g bột mì đã rây vào nồi nước bơ đang sôi lăn tăn. Dùng phới dẹt silicon đảo mạnh, ép và miết liên tục trong 1,5–2 phút đến khi bột kết thành khối dẻo mịn không còn lợn cợn bột sống, tách sạch khỏi thành nồi và dưới đáy nồi phủ một lớp màng tinh bột mỏng hơi sém trắng (nhiệt độ khối bột đạt khoảng 75–80°C).',
        sha256: 'VT8wXfFCRuHxBtD2O6kDU6xXqHCC9CW0BbUDS1AkeAM=',
      },
      {
        description: 'Nhấc nồi ra khỏi vùng nhiệt, dàn nhẹ khối bột ra xung quanh thành nồi và đảo tơi 3–4 phút cho bớt hơi nóng xuống khoảng 50–55°C (sờ ngoài thành nồi thấy ấm vừa để trứng không bị chín vón). Rót từ từ 1 quả trứng gà đã đánh tan cùng 5 ml tinh chất vani vào, khuấy mạnh và đều tay theo một chiều trong 2 phút cho tới khi bột ngậm hết trứng, bóng mượt, dẻo nặng và khi nhấc phới lên bột rủ xuống tạo hình chữ V mềm.',
        sha256: 'LIxdMrcGHI2OHkfPcSXLFueylopiiPVNcZfxtc/4wdI=',
      },
      {
        description: 'Xúc toàn bộ khối bột choux mượt dẻo vào túi bắt kem đã lắp đui sao, dùng phới vuốt phẳng từ trên xuống để ép hết túi khí bên trong (tránh nổ dầu khi chiên), sau đó xoắn chặt cổ túi. Đổ 800 ml dầu thực vật vào chảo sâu lòng sao cho mực dầu cao tối thiểu 5–6 cm, đun lửa vừa tới khi nhiệt kế chạm mức ổn định **175–180°C** (nhúng đầu đũa gỗ thấy sủi tăm nhỏ đều liên tục).',
        sha256: 'Zk+osaPUpQctPUDyKkSVql2DjZoqpX8zL0L1G6kCvfM=',
      },
      {
        description: 'Giữ túi bắt kem phía trên mặt dầu nóng khoảng 2–3 cm, tay phải bóp đều từ trên cổ túi để ép dải bột dài 12–14 cm có rãnh sao sắc nét rơi nhẹ vào dầu sôi, đồng thời tay trái dùng kéo sạch (đã nhúng sơ đầu kéo qua dầu nóng) cắt ngang dứt khoát sát miệng đui. Chiên mỗi mẻ 4–5 thanh trong **3,5–4 phút**, dùng đũa lật nhẹ cho chín đều đến khi vỏ ngoài vàng nâu hổ phách, rãnh sao cứng giòn và tiếng dầu xèo dịu lại.',
        sha256: 'nK5DR7qeTFt8RqY4hEr/lIRGqcLKFkSLlpXoJ+mQKK4=',
      },
      {
        description: 'Gắp từng thanh churros vàng giòn đặt lên khay lưới lót giấy thấm dầu trong 30–45 giây cho ráo bớt dầu thừa nhưng vỏ bánh vẫn còn nóng ấm. Khi bánh vừa ráo mặt, chuyển ngay vào đĩa đường quế đã chuẩn bị ở Bước 1, lăn xoay đều tay để các tinh thể đường quế bám phủ lấp lánh vào từng khe rãnh mà không bị ướt vón.',
        sha256: '2xVt5sHNQL0mb1dgDN1cD6rx3SEVG8soH2j3Q2HMKK8=',
      },
      {
        description: 'Cho 150 ml whipping cream và 30 ml sữa tươi không đường vào nồi nhỏ, đun lửa vừa-nhỏ đến khi mép nồi vừa sôi lăn tăn (~85°C) thì tắt bếp ngay. Đổ 120 g chocolate đen 70% băm nhỏ cùng 1 g muối biển mịn vào, đậy nắp ủ yên 1 phút cho chocolate tự mềm rồi dùng phới lồng khuấy tròn từ tâm ra ngoài; thêm 10 g bơ lạt và tiếp tục khuấy đến khi sốt chuyển màu nâu đen bóng mượt, đặc sánh chảy thành ruy băng.',
        sha256: '2rIsFE0Q6I7TVgtY2NCetsH2KWJlFQkygw+oC91Kt3E=',
      },
      {
        description: 'Rót sốt chocolate ấm ra chén gốm nhỏ, xếp chồng các thanh churros áo đường quế vàng giòn lên đĩa gốm cạnh bên. Dùng tay bẻ hoặc nhúng thẳng một thanh churros nóng hổi vào lòng chén sốt chocolate sánh đặc, cảm nhận rõ vỏ ngoài giòn rụm, ruột bánh mềm thoáng bơ quế hòa quyện cùng lớp sốt cacao đậm đà.',
        sha256: 'H6NB/kov2zhpqJWwKoOE2CwThGq6ct51fGCXE/S2i6o=',
      },
    ],
    notes: [
      'Kiểm soát nhiệt độ dầu 175–180°C: Dầu quá nguội (<165°C) khiến bột hút dầu bị ngấm ỉu; dầu quá nóng (>190°C) làm vỏ cháy sậm nhanh trong khi lõi bột bên trong còn sống ướt. Giữa các mẻ chiên nên chờ 1–2 phút cho nhiệt độ dầu hồi lại chuẩn rồi mới bơm tiếp.',
      'Bắt buộc dùng đui sao nhiều cánh và ép hết bọt khí: Rãnh khía sâu của đui sao (Wilton 1M hoặc 8B) giúp tăng diện tích tiếp xúc dầu để vỏ bánh giòn đều và giúp hơi nước thoát ra từ từ. Nếu dùng đui tròn trơn hoặc còn túi khí trong bột, khối bột dễ phồng nổ nguy hiểm khi gặp dầu nóng.',
      'Làm nguội bột trước khi đánh trứng: Chỉ cho trứng vào khi khối bột choux đã hạ xuống khoảng 50–55°C; nếu cho lúc bột còn nóng bỏng, trứng sẽ vón chín ngay lập tức làm bột không kết dính và bánh mất độ nở xốp bên trong.',
      'Lăn đường quế đúng thời điểm: Lăn bánh ngay sau khi thấm bớt dầu 30–45 giây lúc vỏ còn ấm nóng để đường quế bám chặt vào rãnh bánh. Nếu để nguội hẳn đường sẽ trôi tuột, còn vớt từ chảo thả thẳng vào đĩa đường sẽ làm dầu ướt vón cục lớp đường quế.',
      'Bảo quản và làm giòn lại: Churros ngon nhất trong 1–2 giờ đầu sau khi chiên. Nếu dư, bọc kín bánh nguội để ngăn mát tối đa 2 ngày rồi làm nóng bằng nồi chiên không dầu ở 175°C trong 3–4 phút; sốt chocolate bảo quản tủ lạnh được 5 ngày, khi ăn quay nhẹ lò vi sóng 15–20 giây hoặc chưng cách thủy cho mềm bóng lại.',
    ],
    authorEmail: 'thaovy@example.com',
    post: {
      feedOrder: 4,
      title: 'Churros giòn rụm chấm sốt chocolate đậm đặc',
      content:
        'Cuối tuần mưa thì không gì hợp bằng một đĩa churros nóng giòn lăn đường quế chấm sốt chocolate. Bột choux kiểu Tây Ban Nha này chỉ cần 1 quả trứng nên chiên lên giòn lâu, không bị ỉu.\nĐiều mình rút ra sau vài lần hỏng: dầu phải đủ 180°C, bắt bột bằng đui sao to để churros không bị nổ, và chiên từng mẻ nhỏ thôi. Sốt là chocolate đen 70% ủ trong kem tươi nóng, khuấy bóng mịn là chấm được ngay. Video từng bước có hết ở dưới nha.',
      tags: ['churros', 'chocolate', 'video-tung-buoc'],
      comments: [
        ['Không có nhiệt kế thì thử dầu sao bạn?', ['@author: Nhúng đầu đũa gỗ vào dầu, thấy sủi tăm nhỏ đều liên tục là khoảng 180°C rồi nha.']],
        'Nhìn giòn rụm luôn, tối nay làm liền.',
      ],
    },
  },
  {
    idPrefix: 'b0da0005-1217-4a26-8b05',
    folder: 'recipes5',
    slug: 'banh-quy-bo-dau-phong',
    title: 'Bánh Quy Bơ Đậu Phộng Nứt Mặt',
    description: 'Những chiếc bánh quy bơ đậu phộng dày dặn mang dấu ấn họa tiết caro ấn nĩa cổ điển cùng các vết nứt rạn tự nhiên đầy hấp dẫn trên mặt bánh. Khi cắn vào, phần rìa bánh giòn thơm bơ đậu phộng rang quyện đường nâu, còn tâm bánh giữ trọn độ mềm ẩm, bùi béo tan nhẹ nơi đầu lưỡi.',
    portion: 12,
    thumbnailSha256: 'X+ytzWiZ0JQIVwPucXVsgoz6Y0qS3N+7fDnDvfk3AEU=',
    tags: ['banh-quy', 'bo-dau-phong', 'cookies', 'nuong-lo', 'an-vat'],
    ingredients: [
      ['Bơ đậu phộng mịn (creamy peanut butter)', 200, 'g', 'peanut-butter'],
      ['Bơ lạt mềm', 115, 'g', 'butter'],
      ['Đường nâu đậm hoặc vàng', 110, 'g', 'brown-sugar'],
      ['Đường cát trắng (trộn bột)', 90, 'g', 'sugar'],
      ['Trứng gà', 1, 'quả', 'eggs'],
      ['Tinh chất vani', 5, 'ml', 'vanilla'],
      ['Bột mì đa dụng (số 11)', 190, 'g', 'flour'],
      ['Muối nở (baking soda)', 4, 'g', 'baking-soda'],
      ['Bột nở (baking powder)', 2, 'g', 'baking-powder'],
      ['Muối biển mịn', 2, 'g', 'salt'],
      ['Đậu phộng rang giã dập vừa', 45, 'g', 'peanut'],
      ['Đường cát hạt vừa (lăn mặt bánh)', 40, 'g', 'sugar'],
    ],
    tools: [
      ['Tô trộn lớn', 1, 'mixing-bowl'],
      ['Máy đánh trứng cầm tay hoặc phới lồng', 1, 'hand-mixer'],
      ['Phới dẹt silicon (spatula)', 1, 'spatula'],
      ['Rây bột', 1, 'sieve'],
      ['Muỗng múc kem 30 ml (hoặc cân tiểu ly)', 1, 'measuring-cups'],
      ['Nĩa ăn inox (tạo vân caro)', 1, 'fork'],
      ['Khay nướng phẳng cỡ 30×40 cm', 1, 'baking-tray'],
      ['Giấy nến nướng bánh (parchment paper)', 2, 'parchment'],
      ['Giá lưới để nguội (cooling rack)', 1, 'cooling-rack'],
      ['Lò nướng', 1, 'oven'],
    ],
    steps: [
      {
        description: 'Cho 190 g bột mì đa dụng, 4 g muối nở, 2 g bột nở và 2 g muối biển mịn qua rây vào một tô vừa, dùng phới lồng trộn đều cho các chất tạo nở phân tán đồng nhất không bị vón cục. Trải sẵn giấy nến phẳng lên khay nướng 30×40 cm và rót 40 g đường cát hạt vừa ra chén nhỏ đặt cạnh chiếc nĩa inox.',
        sha256: 'Y845aPG3nHjTTDS2JIhrztLHAxdkRYWHLmpOKYlW/do=',
      },
      {
        description: 'Cho 115 g bơ lạt mềm ở nhiệt độ phòng, 110 g đường nâu và 90 g đường cát trắng vào tô trộn lớn. Dùng máy đánh trứng cầm tay đánh ở tốc độ trung bình trong **2–2,5 phút** cho đến khi hỗn hợp chuyển màu vàng kem nhạt, kết cấu tơi xốp mượt mà và hòa quyện đều đường nâu không còn cục đường vón.',
        sha256: 'Xe9G9lIgoCg4ajg2RLMZ5WYJ/U+76ptRTZKHGOc7HyA=',
      },
      {
        description: 'Thêm 200 g bơ đậu phộng mịn vào tô bơ đường, đánh thêm khoảng 1 phút cho hỗn hợp sánh mịn đồng màu caramel ấm. Đập 1 quả trứng gà nhiệt độ phòng và rưới 5 ml tinh chất vani vào, tiếp tục đánh ở tốc độ thấp-vừa trong **45–60 giây** đến khi hỗn hợp bóng mượt hoàn toàn, không bị tách nước hay lợn cợn.',
        sha256: 'GxDP/iI5BXlFWhvKoJhwkLx/puPuv5D9qrVuHrCIK68=',
      },
      {
        description: 'Đổ toàn bộ hỗn hợp bột khô đã rây cùng 45 g đậu phộng rang giã dập vào tô nguyên liệu ướt. Dùng phới dẹt silicon vét từ đáy tô hất lên và gập nhẹ trong 45–60 giây cho tới khi vừa hết vệt bột trắng; dừng trộn ngay khi khối bột quyện dẻo, mịn ẩm vừa tay để bánh nướng xong giữ được độ bùi xốp không bị chai cứng.',
        sha256: '6iExOBKM2lMu9GlGu7qotLUkvstmARjaUBxcoxNN/qo=',
      },
      {
        description: 'Bọc kín miệng tô bột bằng màng bọc thực phẩm rồi cho vào ngăn mát tủ lạnh nghỉ **30–40 phút** (4°C) để chất béo se cứng lại, giúp viên bánh giữ phom dày và nứt mặt đẹp khi nướng. Trong 15 phút cuối thời gian ủ bột, bật làm nóng lò nướng trước ở **175°C** chế độ hai lửa trên dưới.',
        sha256: '5EOvEjX9xQkwRX/1hbVL4+/PjSIArCy5deN79LqlmnY=',
      },
      {
        description: 'Dùng muỗng múc kem 30 ml (hoặc cân mỗi viên khoảng 35–38 g) múc bột rồi vo tròn đều giữa hai lòng bàn tay thành khối cầu mịn không rạn sâu. Lăn từng viên bột qua chén đường cát trắng để tạo độ giòn lấp lánh bên ngoài, rồi xếp lên khay có giấy nến, đặt cách nhau tối thiểu **5–6 cm** để bánh có đủ chỗ nở.',
        sha256: 'PGz6IstpTNl7C40F1US0EdKpwnbl80FFkPCC2hrtY5U=',
      },
      {
        description: 'Nhúng đầu nĩa ăn inox vào chén đường cát cho khỏi dính bột, đặt ngang lên đỉnh viên bột và ấn nhẹ xuống tới độ dày khoảng 1,2–1,4 cm để tạo dãy rãnh song song. Xoay nĩa góc 90 độ và ấn dứt khoát lần thứ hai nhằm tạo họa tiết caro vuông vắn, đồng thời mép viền bánh rạn nhẹ tự nhiên.',
        sha256: 'uejo68dTEfpClvJZBbsy01I6I33tfk7R3TMdhsxSJ3A=',
      },
      {
        description: 'Đưa khay bánh vào rãnh giữa lò đã đạt **175°C** và nướng trong **11–13 phút**. Quan sát thấy phần rìa bánh chuyển vàng nâu ấm, bề mặt se khô và xuất hiện những vết nứt tự nhiên dọc theo các rãnh caro trong khi phần tâm bánh vẫn còn hơi phồng mềm (lấy ra ở thời điểm này để tâm bánh giữ được độ mềm dẻo sau khi nguội).',
        sha256: 'ZYSjXHSyFU59ZDuxSJr7JsYLK0XGihO1IN5e9CcFj2A=',
      },
      {
        description: 'Để nguyên bánh nghỉ trên khay nóng **5 phút** cho cấu trúc bơ đường ổn định lại không bị vỡ vụn, sau đó dùng xẻng phẳng chuyển từng chiếc bánh sang giá lưới để nguội hẳn 20–25 phút. Khi bánh nguội, nhấc một chiếc bẻ đôi để thưởng thức độ giòn bùi ở viền ngoài và thớ bánh mềm ẩm đậm vị đậu phộng bên trong.',
        sha256: 'rGZ3x3J7nbflRqYO8A2EtyTRWrOBVwyOSrzGR/LjhJg=',
      },
    ],
    notes: [
      'Chọn đúng loại bơ đậu phộng: Nên dùng loại bơ đậu phộng mịn thương mại (đã ổn định nhũ hóa, không tách dầu). Nếu dùng bơ đậu phộng xay nguyên chất tự nhiên hay nổi lớp dầu trên mặt, cần khuấy cực đều trước khi cân và giảm bớt khoảng 10–15 g bơ lạt để bánh không bị chảy bẹt khi nướng.',
      'Không bỏ qua bước ủ lạnh 30–40 phút: Bột bánh quy bơ đậu phộng có hàm lượng chất béo cao; nếu nướng ngay khi vừa trộn, bánh rất dễ chảy loang mỏng và mất họa tiết caro. Ủ lạnh giúp bột giữ độ dày, nướng xong nứt mặt rõ và mềm tâm hơn.',
      'Lấy bánh ra khi tâm còn hơi mềm: Bánh quy tiếp tục chín âm ỉ nhờ nhiệt dư của khay trong 5 phút nghỉ đầu tiên. Nếu chờ bánh cứng hẳn trong lò mới lấy ra, lúc nguội hoàn toàn bánh sẽ bị khô cứng và dễ cháy đáy.',
      'Mẹo ấn nĩa không dính bột: Luôn nhúng đầu nĩa vào chén đường cát trước mỗi 1–2 lần ấn; lớp đường mỏng vừa giúp nĩa tách sạch khỏi bề mặt bột ẩm, vừa tạo thêm độ óng giòn khi nướng.',
      'Bảo quản và cấp đông tiện lợi: Bánh đã nướng nguội hẳn giữ được độ ngon đến 7 ngày trong hộp kín ở nhiệt độ phòng. Phần bột đã vo viên chưa nướng có thể xếp khay cấp đông cứng rồi cho vào túi zip trữ đông tới 2 tháng; khi ăn chỉ cần tăng thêm 1–2 phút nướng trực tiếp từ ngăn đá.',
    ],
    authorEmail: 'yen.bakehouse@example.com',
    post: {
      feedOrder: 5,
      title: 'Bánh quy bơ đậu phộng nứt mặt, viền giòn tâm mềm',
      content:
        'Mẻ bánh quy dễ nhất mà mình hay làm tặng bạn bè: bơ đậu phộng mịn, đường nâu, ấn nĩa tạo hoa văn caro rồi nướng 175°C chừng 12 phút. Lấy ra khi tâm còn hơi mềm, để nghỉ trên khay 5 phút là bánh tự se lại, viền giòn mà ruột vẫn ẩm.\nĐừng bỏ qua bước ủ lạnh bột 30–40 phút nhé, bột nhiều béo mà nướng ngay là chảy bẹt mất họa tiết. Mình quay đủ từng bước trong công thức, ai mới tập làm bánh quy thử món này là chắc ăn.',
      tags: ['banh-quy', 'bo-dau-phong', 'video-tung-buoc'],
      comments: [
        'Mẹo nhúng nĩa vào đường hay quá, lần trước mình bị dính bột hoài.',
        ['Dùng bơ đậu phộng loại hạt được không bạn?', ['@author: Được nha, bánh sẽ có thêm miếng đậu giòn, chỉ cần khuấy đều bơ trước khi cân.']],
        'Làm xong cả hộp hết trong một buổi chiều.',
      ],
    },
  },
];
