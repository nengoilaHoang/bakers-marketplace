import type { Knex } from 'knex';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { MEMBERS } from '../seed-data/users.js';

const CUSTOMERS = [
  'minhanh@example.com', 'baongoc@example.com', 'hoangnam@example.com',
  'thaovy@example.com', 'quochuy@example.com', 'thutrang@example.com',
  ...Array.from({ length: 6 }, (_, index) => `hoang${index + 1}@gmail.com`),
  ...MEMBERS.filter((member) => member.role === 'CUSTOMER').map((member) => member.email),
];

// UUIDs and SHA-256 values are fixed for this batch. Each stepN.mp4 belongs to step_order N.
const RECIPES = [
  {
    id: 'ca6e1e01-1217-4a26-8b01-000000000001',
    folder: 'recipes1',
    slug: 'canele-bordeaux',
    title: 'Bánh Canelé Bordeaux',
    description:
      'Những chiếc bánh Canelé vùng Bordeaux vỏ ngoài caramel hóa nâu gụ giòn rụm, thơm quyện sáp ong bơ cháy nhẹ, ẩn bên trong là lớp ruột custard mềm dẻo ánh tổ ong mịn màng. Hương hạt vani Madagascar tươi hòa cùng rượu Rhum đen đậm đà mang lại dư vị ngọt thanh và sang trọng chuẩn tiệm bánh Pháp cổ điển.',
    portion: 12,
    coverImgId: 'ca6e1e01-1217-4a26-8b01-010000000001',
    tags: [
      { id: 'ca6e1e01-1217-4a26-8b01-020000000001', name: 'canele' },
      { id: 'ca6e1e01-1217-4a26-8b01-020000000002', name: 'banh-phap' },
      { id: 'ca6e1e01-1217-4a26-8b01-020000000003', name: 'vani-rum' },
      { id: 'ca6e1e01-1217-4a26-8b01-020000000004', name: 'vo-caramel' },
      { id: 'ca6e1e01-1217-4a26-8b01-020000000005', name: 'trang-mieng' },
    ],
    ingredients: [
      { id: 'ca6e1e01-1217-4a26-8b01-030000000001', name: 'Sữa tươi nguyên kem không đường', amount: 500, unit: 'ml' },
      { id: 'ca6e1e01-1217-4a26-8b01-030000000002', name: 'Quả vani Madagascar', amount: 1, unit: 'quả' },
      { id: 'ca6e1e01-1217-4a26-8b01-030000000003', name: 'Bơ lạt', amount: 50, unit: 'g' },
      { id: 'ca6e1e01-1217-4a26-8b01-030000000004', name: 'Trứng gà nguyên quả', amount: 2, unit: 'quả' },
      { id: 'ca6e1e01-1217-4a26-8b01-030000000005', name: 'Lòng đỏ trứng gà', amount: 2, unit: 'quả' },
      { id: 'ca6e1e01-1217-4a26-8b01-030000000006', name: 'Đường cát trắng mịn', amount: 220, unit: 'g' },
      { id: 'ca6e1e01-1217-4a26-8b01-030000000007', name: 'Bột mì đa dụng (protein 10–11%)', amount: 115, unit: 'g' },
      { id: 'ca6e1e01-1217-4a26-8b01-030000000008', name: 'Rượu Rhum đen (Dark Rum)', amount: 60, unit: 'ml' },
      { id: 'ca6e1e01-1217-4a26-8b01-030000000009', name: 'Muối tinh', amount: 1, unit: 'g' },
      { id: 'ca6e1e01-1217-4a26-8b01-030000000010', name: 'Sáp ong thực phẩm (tráng khuôn)', amount: 20, unit: 'g' },
      { id: 'ca6e1e01-1217-4a26-8b01-030000000011', name: 'Bơ lạt (tráng khuôn)', amount: 20, unit: 'g' },
    ],
    tools: [
      { id: 'ca6e1e01-1217-4a26-8b01-040000000001', name: 'Khuôn canelé bằng đồng hoặc thép chống dính (55mm)', amount: 12 },
      { id: 'ca6e1e01-1217-4a26-8b01-040000000002', name: 'Nồi đế dày', amount: 1 },
      { id: 'ca6e1e01-1217-4a26-8b01-040000000003', name: 'Âu trộn lớn', amount: 1 },
      { id: 'ca6e1e01-1217-4a26-8b01-040000000004', name: 'Phới lồng', amount: 1 },
      { id: 'ca6e1e01-1217-4a26-8b01-040000000005', name: 'Rây bột mịn', amount: 1 },
      { id: 'ca6e1e01-1217-4a26-8b01-040000000006', name: 'Dao nhọn nhỏ', amount: 1 },
      { id: 'ca6e1e01-1217-4a26-8b01-040000000007', name: 'Bình đong có vòi rót', amount: 1 },
      { id: 'ca6e1e01-1217-4a26-8b01-040000000008', name: 'Cọ quét silicon', amount: 1 },
      { id: 'ca6e1e01-1217-4a26-8b01-040000000009', name: 'Khay nướng phẳng', amount: 1 },
      { id: 'ca6e1e01-1217-4a26-8b01-040000000010', name: 'Lò nướng', amount: 1 },
      { id: 'ca6e1e01-1217-4a26-8b01-040000000011', name: 'Rack làm nguội', amount: 1 },
    ],
    steps: [
      {
        id: 'ca6e1e01-1217-4a26-8b01-050000000001',
        stepOrder: 1,
        description:
          'Rạch đôi quả vani Madagascar theo chiều dọc, dùng sống dao cạo sạch hạt đen cho vào nồi đế dày cùng phần vỏ quả, sữa tươi nguyên kem, 50g bơ lạt và muối. Đun lửa vừa đến khi sữa sôi lăn tăn quanh mép nồi (khoảng 85–90°C) và bơ tan chảy hoàn toàn thì tắt bếp, đậy nắp ủ 15 phút cho tinh dầu vani ngấm sâu rồi để nguội về khoảng 50°C.',
        coverImgId: 'ca6e1e01-1217-4a26-8b01-060000000001',
        sha256: 'IsSC2wYeWGzz7G8KHmKc9t4dqsomzdtydWQ9qFf2Hb8=',
      },
      {
        id: 'ca6e1e01-1217-4a26-8b01-050000000002',
        stepOrder: 2,
        description:
          'Cho 2 trứng gà nguyên quả, 2 lòng đỏ trứng và 220g đường cát mịn vào âu trộn lớn. Dùng phới lồng khuấy nhẹ nhàng theo vòng tròn sát đáy âu khoảng 1 phút cho đường vừa hòa quyện vào trứng thành hỗn hợp vàng sánh mịn; tuyệt đối không đánh mạnh làm nổi bọt khí vì bọt sẽ khiến bánh bị đội phồng và rỗ mặt khi nướng.',
        coverImgId: 'ca6e1e01-1217-4a26-8b01-060000000002',
        sha256: 'eqoBKJ6QcvzwtbjEhXMHuXO3qX+gsiMn+wcgqoOmyqk=',
      },
      {
        id: 'ca6e1e01-1217-4a26-8b01-050000000003',
        stepOrder: 3,
        description:
          'Rây 115g bột mì đa dụng trực tiếp vào âu trứng đường, khuấy nhẹ tay đến khi vừa hết vệt bột khô. Vớt bỏ vỏ quả vani trong nồi sữa, sau đó rót từ từ sữa ấm (khoảng 45–50°C) vào âu bột theo ba đợt, vừa rót vừa khuấy chậm rãi để tránh vón cục và tạo thành khối bột lỏng mịn mượt như kem tươi chưa đánh bông.',
        coverImgId: 'ca6e1e01-1217-4a26-8b01-060000000003',
        sha256: 'CL/Y/jS7mJ+w2co/lU/2XlSYsn4I7raG+5ovjIetdvQ=',
      },
      {
        id: 'ca6e1e01-1217-4a26-8b01-050000000004',
        stepOrder: 4,
        description:
          'Đợi bột nguội về nhiệt độ phòng, rót 60ml rượu Rhum đen vào khuấy đều rồi lọc toàn bộ bột qua rây mịn sang một âu sạch để loại bỏ hoàn toàn cặn nhỏ. Dùng màng bọc thực phẩm áp sát mặt bột (chống đóng váng) rồi cất ngăn mát tủ lạnh tối thiểu 24 giờ, lý tưởng nhất là 36–48 giờ để gluten nghỉ hẳn và hương vani – rhum hòa quyện sâu.',
        coverImgId: 'ca6e1e01-1217-4a26-8b01-060000000004',
        sha256: 'Z1EV3yFRFQ8Ks/PAQB+NP8KrOOjMOJLV2Chg42MFd5k=',
      },
      {
        id: 'ca6e1e01-1217-4a26-8b01-050000000005',
        stepOrder: 5,
        description:
          'Đun chảy 20g sáp ong thực phẩm cùng 20g bơ lạt ở lửa nhỏ đến khi trong suốt và hòa đều (khoảng 75–80°C), đồng thời làm ấm nhẹ 12 khuôn canelé. Rót hoặc quét nhanh một lượng nhỏ hỗn hợp sáp ong bơ tráng đều lòng từng khuôn, lập tức úp ngược khuôn lên rack trong 10 phút cho phần dư nhỏ xuống hết để chỉ còn lớp màng siêu mỏng, rồi cất khuôn vào ngăn mát 15 phút cho sáp đông cứng.',
        coverImgId: 'ca6e1e01-1217-4a26-8b01-060000000005',
        sha256: 'TxAX3wUVzZLX89WnWfTrONJ2YhoexlmoksEwV3Ibkw8=',
      },
      {
        id: 'ca6e1e01-1217-4a26-8b01-050000000006',
        stepOrder: 6,
        description:
          'Lấy âu bột từ tủ lạnh ra trước 30–45 phút để bột hồi về khoảng 18–20°C; khuấy nhẹ nhàng từ đáy âu để kéo phần bơ và hạt vani lắng ở đáy hòa quyện trở lại mà không tạo bọt, sau đó rót vào bình đong có vòi. Song song, làm nóng lò ở 240°C (chế độ hai lửa, tắt quạt) cùng khay nướng đặt sẵn ở rãnh dưới tối thiểu 25 phút.',
        coverImgId: 'ca6e1e01-1217-4a26-8b01-060000000006',
        sha256: 'x4J8LPJBxcz6vgaXXxhFUTxmFBaDpkdpTdAIBnZaG90=',
      },
      {
        id: 'ca6e1e01-1217-4a26-8b01-050000000007',
        stepOrder: 7,
        description:
          'Xếp 12 khuôn canelé đã đông lớp sáp ong bơ ngay ngắn trên khay nướng nguội lót giấy nến hoặc tấm silicon. Cầm bình rót từ từ từng khuôn, dừng lại khi mặt bột cách miệng khuôn khoảng 5–6mm để bánh có khoảng trống nở vồng nhẹ ở giai đoạn đầu rồi tự co xuống vừa khít khuôn.',
        coverImgId: 'ca6e1e01-1217-4a26-8b01-060000000007',
        sha256: 'inHZ3YNG+lS5NNf/CpAuZ/hlf8ChXk237UBv5lRvYC8=',
      },
      {
        id: 'ca6e1e01-1217-4a26-8b01-050000000008',
        stepOrder: 8,
        description:
          'Đặt khay khuôn lên trên mặt khay nướng đang nóng rực trong lò và nướng sốc nhiệt ở 240°C trong 12–15 phút đầu tiên. Ở giai đoạn này bơ và đường trong bột sôi mạnh, tạo lớp vỏ caramel ban đầu; quan sát nếu thấy bột phồng cao vượt miệng khuôn thì có thể kéo nhanh khay ra ngoài gõ nhẹ một cái lên mặt bàn để bánh hạ xuống rồi đẩy vào lò ngay.',
        coverImgId: 'ca6e1e01-1217-4a26-8b01-060000000008',
        sha256: '6oK8bgEeYoByhHrCTH3m+ndxs6dAFhQSOJRzVOFvOjE=',
      },
      {
        id: 'ca6e1e01-1217-4a26-8b01-050000000009',
        stepOrder: 9,
        description:
          'Hạ nhiệt lò xuống 180°C và nướng tiếp 45–55 phút cho đến khi phần mặt trên cùng của bánh chuyển màu nâu cánh gián đậm, sờ nhẹ thấy cứng và có mùi thơm bơ caramel nồng nàn. Lấy khay ra khỏi lò, dùng khăn dày cầm từng khuôn nóng úp ngược dứt khoát lên rack cho bánh trượt ra, để nguội hoàn toàn ít nhất 45 phút trên rack để lớp sáp đường đóng kính giòn rụm rồi cắt thử một chiếc kiểm tra ruột tổ ong.',
        coverImgId: 'ca6e1e01-1217-4a26-8b01-060000000009',
        sha256: 'UuF8WKhbHj04R8R/IUriWtvTfbb+0k3o66OK/hVk2EA=',
      },
    ],
    notes: [
      {
        id: 'ca6e1e01-1217-4a26-8b01-070000000001',
        content: 'Bắt buộc ủ lạnh bột tối thiểu 24 giờ: Nếu đem nướng ngay sau khi trộn, các bọt khí li ti và độ đàn hồi của gluten khiến bột trào vồng khỏi khuôn như mũ nấm và tách lớp khi nướng. Ủ đủ 24–48 giờ giúp ruột bánh đặc mịn, dẻo ẩm đúng chuẩn custard.',
      },
      {
        id: 'ca6e1e01-1217-4a26-8b01-070000000002',
        content: 'Thay thế sáp ong nếu chưa có sẵn: Có thể dùng bơ lạt mềm quét thật mỏng rồi làm lạnh sâu khuôn trước khi rót bột, tuy nhiên hỗn hợp sáp ong và bơ tỷ lệ 1:1 mới tạo được lớp vỏ mỏng như kính, giòn vang và ánh bóng đặc trưng không bị cháy khét.',
      },
      {
        id: 'ca6e1e01-1217-4a26-8b01-070000000003',
        content: 'Nhận biết đúng màu chín chuẩn Bordeaux: Canelé đạt chuẩn có lớp vỏ màu nâu gỗ gụ đậm (mahogany) chứ không phải vàng nhạt như bánh bông lan. Ở 20 phút cuối tại 180°C, nếu mặt đáy lộ trên miệng khuôn có dấu hiệu quá sậm màu, hãy đậy hờ một tờ giấy bạc lên trên.',
      },
      {
        id: 'ca6e1e01-1217-4a26-8b01-070000000004',
        content: 'Tháo khuôn khi còn nóng và không ủ kín: Luôn úp ngược lấy bánh ra ngay trong 2–3 phút đầu sau khi ra lò để hơi ẩm thoát hết; để nguội trong khuôn hoặc cất hộp kín lúc còn ấm sẽ làm vỏ bị hấp hơi mềm ỉu.',
      },
      {
        id: 'ca6e1e01-1217-4a26-8b01-070000000005',
        content: 'Bảo quản và làm giòn lại: Bánh ngon nhất trong 6–8 tiếng đầu ở nhiệt độ phòng thoáng mát (tuyệt đối không bỏ tủ lạnh). Nếu bánh sang ngày hôm sau bị mềm vỏ, nướng lại ở 200°C trong 5–6 phút rồi đặt lên rack 15 phút cho lớp caramel đông giòn trở lại.',
      },
    ],
  },
  {
    id: 'f0cacc1a-1217-4a26-8b02-000000000001',
    folder: 'recipes2',
    slug: 'focaccia-thao-moc-ca-chua-bi',
    title: 'Bánh Mì Focaccia Thảo Mộc Cà Chua Bi',
    description:
      'Ổ bánh mì focaccia kiểu Ý độ ẩm cao 80% với lớp vỏ rán dầu ô liu vàng giòn rụm, ruột bánh đàn hồi xốp nhẹ đầy lỗ khí tổ ong tự nhiên. Bề mặt lún sâu ôm trọn từng nửa cà chua bi ngọt mọng, lá hương thảo thơm nồng và những hạt muối biển giòn tan mằn mặn, thích hợp dùng kèm súp nóng, salad hoặc cắt lát kẹp thịt nguội.',
    portion: 8,
    coverImgId: 'f0cacc1a-1217-4a26-8b02-010000000001',
    tags: [
      { id: 'f0cacc1a-1217-4a26-8b02-020000000001', name: 'focaccia' },
      { id: 'f0cacc1a-1217-4a26-8b02-020000000002', name: 'banh-mi-y' },
      { id: 'f0cacc1a-1217-4a26-8b02-020000000003', name: 'thao-moc' },
      { id: 'f0cacc1a-1217-4a26-8b02-020000000004', name: 'ca-chua-bi' },
      { id: 'f0cacc1a-1217-4a26-8b02-020000000005', name: 'bread' },
    ],
    ingredients: [
      { id: 'f0cacc1a-1217-4a26-8b02-030000000001', name: 'Bột mì số 13 (bột bánh mì)', amount: 500, unit: 'g' },
      { id: 'f0cacc1a-1217-4a26-8b02-030000000002', name: 'Nước ấm (28–30°C)', amount: 400, unit: 'ml' },
      { id: 'f0cacc1a-1217-4a26-8b02-030000000003', name: 'Men instant', amount: 5, unit: 'g' },
      { id: 'f0cacc1a-1217-4a26-8b02-030000000004', name: 'Mật ong', amount: 10, unit: 'g' },
      { id: 'f0cacc1a-1217-4a26-8b02-030000000005', name: 'Muối biển mịn', amount: 10, unit: 'g' },
      { id: 'f0cacc1a-1217-4a26-8b02-030000000006', name: 'Dầu ô liu nguyên chất (Extra Virgin)', amount: 60, unit: 'ml' },
      { id: 'f0cacc1a-1217-4a26-8b02-030000000007', name: 'Cà chua bi đỏ', amount: 180, unit: 'g' },
      { id: 'f0cacc1a-1217-4a26-8b02-030000000008', name: 'Hương thảo tươi (rosemary)', amount: 10, unit: 'g' },
      { id: 'f0cacc1a-1217-4a26-8b02-030000000009', name: 'Húng tây tươi (thyme hoặc oregano)', amount: 5, unit: 'g' },
      { id: 'f0cacc1a-1217-4a26-8b02-030000000010', name: 'Tỏi tép', amount: 2, unit: 'tép' },
      { id: 'f0cacc1a-1217-4a26-8b02-030000000011', name: 'Muối biển hạt to (flaky sea salt)', amount: 6, unit: 'g' },
    ],
    tools: [
      { id: 'f0cacc1a-1217-4a26-8b02-040000000001', name: 'Tô trộn thủy tinh lớn', amount: 1 },
      { id: 'f0cacc1a-1217-4a26-8b02-040000000002', name: 'Cân điện tử', amount: 1 },
      { id: 'f0cacc1a-1217-4a26-8b02-040000000003', name: 'Cây vét bột silicon', amount: 1 },
      { id: 'f0cacc1a-1217-4a26-8b02-040000000004', name: 'Khay nướng chữ nhật 23 × 33 cm', amount: 1 },
      { id: 'f0cacc1a-1217-4a26-8b02-040000000005', name: 'Màng bọc thực phẩm', amount: 1 },
      { id: 'f0cacc1a-1217-4a26-8b02-040000000006', name: 'Cọ quét silicon', amount: 1 },
      { id: 'f0cacc1a-1217-4a26-8b02-040000000007', name: 'Lò nướng', amount: 1 },
      { id: 'f0cacc1a-1217-4a26-8b02-040000000008', name: 'Rack làm nguội', amount: 1 },
      { id: 'f0cacc1a-1217-4a26-8b02-040000000009', name: 'Dao răng cưa cắt bánh', amount: 1 },
    ],
    steps: [
      {
        id: 'f0cacc1a-1217-4a26-8b02-050000000001',
        stepOrder: 1,
        description:
          'Cân 500 g bột mì số 13 và 10 g muối biển mịn vào tô thủy tinh lớn. Hòa tan 5 g men instant và 10 g mật ong vào 400 ml nước ấm (28–30°C), chờ 5 phút cho men sủi bọt nhẹ rồi đổ cùng 15 ml dầu ô liu nguyên chất vào tô bột. Dùng cây vét bột trộn đều 2–3 phút đến khi toàn bộ bột thấm nước kết thành khối lổn nhổn còn ướt dính, không còn bột khô dưới đáy tô; đậy kín và để bột nghỉ 20 phút cho bột ngậm nước hoàn toàn.',
        coverImgId: 'f0cacc1a-1217-4a26-8b02-060000000001',
        sha256: 'EFYB5FpUnBKRLSEO/ZIEAT5toKYF+0xfRTTQK1JTRg0=',
      },
      {
        id: 'f0cacc1a-1217-4a26-8b02-050000000002',
        stepOrder: 2,
        description:
          'Làm ướt nhẹ hai bàn tay bằng nước sạch để bột độ ẩm cao không dính da. Luồn các đầu ngón tay xuống dưới một cạnh khối bột trong tô, kéo nhẹ thẳng lên trên cho đến khi cảm nhận được lực căng nhẹ mà không làm rách bột rồi gập phủ sang cạnh đối diện. Xoay tô 90 độ và lặp lại thao tác đủ 4 góc (1 vòng hoàn chỉnh), sau đó đậy kín tô và ủ nghỉ 30 phút ở nhiệt độ phòng (25–27°C).',
        coverImgId: 'f0cacc1a-1217-4a26-8b02-060000000002',
        sha256: 'U/hGGZO0z1kko28dIj34LeCRqzkGgZxSpVnhYdT/yEc=',
      },
      {
        id: 'f0cacc1a-1217-4a26-8b02-050000000003',
        stepOrder: 3,
        description:
          'Sau 30 phút nghỉ, mở nắp và tiếp tục làm ướt tay rồi thực hiện vòng kéo-gập thứ hai qua đủ 4 cạnh quanh tô. Lúc này khối bột đã ngậm nước sâu, có độ đàn hồi rõ rệt, bề mặt láng hơn và bắt đầu giữ lại các túi khí nhỏ bên trong. Đậy kín tô trở lại và ủ thêm 30 phút ở nhiệt độ phòng.',
        coverImgId: 'f0cacc1a-1217-4a26-8b02-060000000003',
        sha256: '1izzyPFpB8N5nJgVXBnnBcQDBcTzzUhU/Folj97y4Xo=',
      },
      {
        id: 'f0cacc1a-1217-4a26-8b02-050000000004',
        stepOrder: 4,
        description:
          'Thực hiện 1 lượt cuộn bột (coil fold): nhúng ướt hai bàn tay, luồn dưới phần giữa hai bên khối bột rồi nhấc nhẹ lên để hai đầu bột tự rủ xuống và cuộn gọn xuống dưới đáy; xoay tô 90 độ và nhấc cuộn thêm một lần nữa đến khi mặt bột căng bóng, tròn mịn. Đậy kín tô bằng màng bọc thực phẩm và ủ ở nhiệt độ phòng khoảng 60 phút (hoặc ủ lạnh 4°C trong 12–18 giờ) đến khi bột nở gấp đôi, rung nhẹ thấy khối bột phập phồng nảy khí và có nhiều bọt khí li ti qua thành tô thủy tinh.',
        coverImgId: 'f0cacc1a-1217-4a26-8b02-060000000004',
        sha256: '6AZrPchy+xXVZVoOMZEHhvyoDE/gJfA7hsCiD9/cSZg=',
      },
      {
        id: 'f0cacc1a-1217-4a26-8b02-050000000005',
        stepOrder: 5,
        description:
          'Rưới đều 25 ml dầu ô liu vào lòng khay nướng chữ nhật 23 × 33 cm, dùng cọ hoặc tay láng đều khắp đáy và góc khay. Nhẹ nhàng gỡ mép bột ra khỏi thành tô và trút khối bột đã nở gấp đôi vào giữa khay, lật nhẹ một lượt để mặt bột áo lớp dầu mỏng giúp không bị khô. Dùng các đầu ngón tay nhẹ nhàng dàn bột rộng ra hướng về 4 góc khay (nếu bột còn co lại thì đậy kín nghỉ 10 phút rồi kéo giãn tiếp cho phủ hết đáy khay), đậy hờ màng bọc và ủ lần hai 45–60 phút đến khi bột phồng cao gần đầy thành khay và xuất hiện nhiều bọt khí dưới lớp màng mặt.',
        coverImgId: 'f0cacc1a-1217-4a26-8b02-060000000005',
        sha256: 'S8HUQeb40ZZ5iQTo6xCrq9lTt8i98XDIQ3w2C5EGyLI=',
      },
      {
        id: 'f0cacc1a-1217-4a26-8b02-050000000006',
        stepOrder: 6,
        description:
          'Bật làm nóng lò trước ít nhất 25 phút ở 220°C (chế độ hai lửa, đặt rãnh thấp hơn giữa một nấc để đáy bánh giòn). Trong lúc chờ bột ủ xong, cắt đôi 180 g cà chua bi theo chiều dọc rồi đặt úp mặt cắt lên khăn giấy thấm ráo nước trong 10 phút; tước 10 g lá hương thảo và 5 g húng tây ngâm nhanh vào chén nhỏ chứa 20 ml dầu ô liu cùng 2 tép tỏi đập dập để thảo mộc ngậm dầu, giữ hương thơm và không bị cháy xém khi nướng ở nhiệt cao.',
        coverImgId: 'f0cacc1a-1217-4a26-8b02-060000000006',
        sha256: 'cUtsXkH42WZpx3e7WC/BWI1S5Q2aHwr7ubAw/aDrtHQ=',
      },
      {
        id: 'f0cacc1a-1217-4a26-8b02-050000000007',
        stepOrder: 7,
        description:
          'Rưới đều 20 ml dầu ô liu ngâm thảo mộc (bỏ phần xác tỏi) lên khắp bề mặt khối bột đã phồng đầy bọt khí trong khay. Nhúng ướt dầu vào các đầu ngón tay, nhấn thẳng đứng cả 10 đầu ngón tay sâu xuống chạm đáy khay rồi nhấc lên dứt khoát đều khắp mặt bột để tạo những hố sâu đọng dầu và kích hoạt hàng loạt bọt khí lớn phồng rộp lên mặt bánh. Xếp đều các nửa cà chua bi (mặt cắt hướng lên trên) ấn lún nhẹ nửa quả vào hố bột, rải đều lá hương thảo, húng tây và rắc 6 g muối biển hạt to lên khắp bề mặt.',
        coverImgId: 'f0cacc1a-1217-4a26-8b02-060000000007',
        sha256: 'b8GpBHkC7YloNKiwdZnNephNSkz6K8/y4Hdg2hQ0GiQ=',
      },
      {
        id: 'f0cacc1a-1217-4a26-8b02-050000000008',
        stepOrder: 8,
        description:
          'Đưa khay bánh vào lò đã đủ nhiệt 220°C và nướng 22–26 phút. Nhiệt cao kết hợp lượng dầu ô liu ở đáy và mặt khay sẽ tạo hiệu ứng rán giòn vỏ ngoài trong khi ruột vẫn mềm ẩm; nướng đến khi rìa bánh nâu giòn, mặt bánh vàng hổ phách rực rỡ, cà chua bi hơi nhăn xém nhẹ và nhiệt độ tâm bánh đạt 96–98°C.',
        coverImgId: 'f0cacc1a-1217-4a26-8b02-060000000008',
        sha256: '0k9cfGk5gisFiCaQ2o9u/h+qNEqbA3kLsMjmns3zPRk=',
      },
      {
        id: 'f0cacc1a-1217-4a26-8b02-050000000009',
        stepOrder: 9,
        description:
          'Để bánh nghỉ trong khay 3 phút cho dịu dầu rồi dùng xẻng mỏng nạy nhẹ quanh mép khay, chuyển nguyên ổ bánh sang rack làm nguội 15–20 phút để hơi ẩm thoát ra hết, giúp đáy bánh giòn rụm không bị ỉu. Dùng dao răng cưa cắt bánh thành 8 miếng vuông đều nhau, xé hoặc bẻ nhẹ một miếng để lộ kết cấu lỗ khí tổ ong ẩm mượt bên trong và thưởng thức khi còn ấm.',
        coverImgId: 'f0cacc1a-1217-4a26-8b02-060000000009',
        sha256: 'rHznCIKSphzil2dIyhriLRFXI92Aw4Jh7vyGuVGBedI=',
      },
    ],
    notes: [
      {
        id: 'f0cacc1a-1217-4a26-8b02-070000000001',
        content: 'Khắc phục bột dính tay với độ ẩm 80%: Luôn làm ướt bàn tay bằng nước sạch hoặc thoa lớp dầu ô liu mỏng trước khi kéo-gập bột; tuyệt đối không rắc thêm bột mì khô vì sẽ làm ruột bánh bị đặc và mất cấu trúc xốp mọng nước.',
      },
      {
        id: 'f0cacc1a-1217-4a26-8b02-070000000002',
        content: 'Ủ lạnh qua đêm giúp tăng chiều sâu hương vị: Sau Bước 4, có thể đậy kín tô cho vào ngăn mát 4°C trong 12–24 giờ rồi mới trút ra khay ở Bước 5 (để bột ở nhiệt độ phòng 20–30 phút cho dịu lạnh trước khi dàn khay); bánh sẽ nở bọt khí lớn hơn và thơm mùi lên men tinh tế hơn hẳn.',
      },
      {
        id: 'f0cacc1a-1217-4a26-8b02-070000000003',
        content: 'Ngăn thảo mộc bị cháy khét ở 220°C: Luôn nhúng hoặc trộn lá hương thảo và húng tây qua dầu ô liu trước khi xếp lên bánh, đồng thời ấn nửa quả cà chua bi hơi chìm vào mặt bột phồng để khi bánh nở thêm không đẩy bung phần nhân ra ngoài.',
      },
      {
        id: 'f0cacc1a-1217-4a26-8b02-070000000004',
        content: 'Bảo quản và làm nóng lại chuẩn giòn: Focaccia ngon nhất trong ngày; phần dư bọc kín để nhiệt độ phòng tối đa 2 ngày hoặc cấp đông từng miếng tối đa 1 tháng. Khi ăn lại, nướng ở 190°C trong 5–6 phút hoặc áp chảo khô lửa vừa để vỏ giòn rụm như mới.',
      },
      {
        id: 'f0cacc1a-1217-4a26-8b02-070000000005',
        content: 'Biến tấu nhân mặt bánh linh hoạt: Có thể thay thế hoặc kết hợp cà chua bi với ô liu đen tách hạt thái khoanh, hành tím thái lát mỏng ngâm dầu, hoặc thêm ít phô mai bào parmesan lên bề mặt trong 5 phút nướng cuối.',
      },
    ],
  },
];

const MEDIA = RECIPES.flatMap(({ slug, folder, coverImgId, steps }) => [
  {
    id: coverImgId,
    name: `recipe-${slug}.jpg`,
    source: `${folder}/bg.jpg`,
    type: 'image/jpeg',
    sha256: null,
  },
  ...steps.map((step) => ({
    id: step.coverImgId,
    name: `recipe-${slug}-step-${step.stepOrder}.mp4`,
    source: `${folder}/step${step.stepOrder}.mp4`,
    type: 'video/mp4',
    sha256: step.sha256,
  })),
]);

// Only missing S3 keys need local sources in RECIPE_MEDIA_DIR/{recipes1,recipes2}.
async function prepareFiles(knex: Knex) {
  const { AWS_REGION, S3_BUCKET_NAME, CLOUDFRONT_DOMAIN, RECIPE_MEDIA_DIR } = process.env;
  if (!AWS_REGION || !S3_BUCKET_NAME || !CLOUDFRONT_DOMAIN) {
    throw new Error('Thiếu AWS_REGION, S3_BUCKET_NAME hoặc CLOUDFRONT_DOMAIN.');
  }
  const hashes = MEDIA.filter((asset) => asset.sha256).map((asset) => asset.sha256);
  if (new Set(hashes).size !== hashes.length || new Set(MEDIA.map((m) => m.name)).size !== MEDIA.length) {
    throw new Error('Trùng nội dung video hoặc key S3.');
  }

  const cdn = CLOUDFRONT_DOMAIN.replace(/\/+$/, '');
  const files = MEDIA.map(({ id, name, type }) => ({
    id, originalName: name, displayName: name, contentType: type,
    url: `${cdn}/community/seed/${name}`,
    extName: type === 'video/mp4' ? 'mp4' : 'jpg',
    size: 0,
  }));
  const existing = await knex('files').select('id', 'url', 'content_type')
    .whereIn('id', files.map((file) => file.id))
    .orWhereIn('url', files.map((file) => file.url));
  for (const row of existing) {
    const file = files.find((item) => item.id === row.id);
    if (!file || file.url !== row.url || file.contentType !== row.contentType) {
      throw new Error(`Trùng UUID hoặc URL trong files: ${row.id}`);
    }
  }

  const { S3Client, S3ServiceException, HeadObjectCommand, GetObjectCommand, PutObjectCommand } =
    await import('@aws-sdk/client-s3');
  const s3 = new S3Client({ region: AWS_REGION });
  const digest = (data: Uint8Array) => createHash('sha256').update(data).digest('base64');
  const target = (name: string) => ({ Bucket: S3_BUCKET_NAME, Key: `community/seed/${name}` });

  async function check(asset: typeof MEDIA[number]) {
    const object = target(asset.name);
    const head = await s3.send(new HeadObjectCommand({ ...object, ChecksumMode: 'ENABLED' }))
      .catch((error) => {
        if (error instanceof S3ServiceException && error.name === 'NotFound' &&
            error.$metadata.httpStatusCode === 404) return null;
        throw error;
      });
    if (!head) return null;
    if (!head.ContentLength || head.ContentType !== asset.type) {
      throw new Error(`Sai định dạng hoặc file trống: ${object.Key}`);
    }
    if (asset.sha256) {
      let hash = head.ChecksumSHA256;
      if (!hash || head.ChecksumType === 'COMPOSITE') {
        const { Body } = await s3.send(new GetObjectCommand(object));
        if (Body) hash = digest(await Body.transformToByteArray());
      }
      if (hash !== asset.sha256) throw new Error(`Sai nội dung video: ${object.Key}`);
    }
    return head.ContentLength;
  }

  try {
    const sizes = await Promise.all(MEDIA.map(check));
    for (const [index, asset] of MEDIA.entries()) {
      let size = sizes[index];
      if (size === null) {
        if (!RECIPE_MEDIA_DIR) throw new Error(`Cần RECIPE_MEDIA_DIR để tải lên ${asset.source}`);
        const body = await readFile(join(RECIPE_MEDIA_DIR, asset.source));
        const hash = digest(body);
        if (asset.sha256 ? hash !== asset.sha256 : body.readUInt16BE() !== 0xffd8) {
          throw new Error(`Sai file nguồn: ${asset.source}`);
        }
        try {
          await s3.send(new PutObjectCommand({
            ...target(asset.name), Body: body, ContentType: asset.type,
            ChecksumSHA256: hash, IfNoneMatch: '*',
          }));
        } catch (error) {
          // Another uploader may have created the object since the preceding HEAD.
          if (!(error instanceof S3ServiceException && error.$metadata.httpStatusCode === 412)) throw error;
        }
        size = await check(asset);
        if (size === null) throw new Error(`Không tìm thấy trên S3: ${asset.name}`);
      }
      files[index].size = size;
    }
    return files;
  } finally {
    s3.destroy();
  }
}

export async function up(knex: Knex): Promise<void> {
  // Seed only a development database with existing users. Knex wraps the migration in a transaction.
  if (process.env.NODE_ENV === 'production' || process.env.NODE_ENV === 'test') return;
  if (!(await knex('users').first('id'))) return;
  await knex.raw("SELECT pg_advisory_xact_lock(hashtext('20261217000000_add_recipe_step_videos'))");
  await knex.raw("SELECT set_config('notifications.muted', 'on', true)");

  const recipes = [];
  for (const { id, title, description, portion, coverImgId } of RECIPES) {
    const matches = await knex('recipes').select('id', 'title', 'is_snapshot', 'cover_img_id')
      .where({ id })
      .orWhere((query) => query.where({ isSnapshot: false })
        .whereRaw('normalize_recipe_search_value(title) = normalize_recipe_search_value(?)', [title]));
    if (matches.some((row) => row.id !== id || row.title !== title ||
        row.isSnapshot || row.coverImgId !== coverImgId)) {
      throw new Error(`Trùng UUID hoặc tên công thức: ${title}`);
    }
    if (matches.length) continue;
    const author = await knex('users').select('id').whereIn('email', CUSTOMERS)
      .where({ role: 'CUSTOMER', status: 'ACTIVE' }).orderByRaw('random()').first();
    if (!author) throw new Error('Chưa có tài khoản seed CUSTOMER đang ACTIVE.');
    recipes.push({
      id, title, description, portion, coverImgId, userId: author.id,
      isPublic: true, isSnapshot: false,
    });
  }

  const files = await prepareFiles(knex);
  await knex('files').insert(files).onConflict('id').ignore();
  // Both cover_img_id foreign keys reference images.id. The MIME type and URL stay in files.
  await knex('images').insert(files.map(({ id }) => ({ id }))).onConflict('id').ignore();
  if (recipes.length) await knex('recipes').insert(recipes).onConflict('id').ignore();

  for (const recipe of RECIPES) {
    const recipeId = recipe.id;
    const relations = {
      recipe_ingredients: recipe.ingredients,
      recipe_tools: recipe.tools,
      recipe_tags: recipe.tags,
      recipe_notes: recipe.notes.map((note, index) => ({ ...note, noteOrder: index + 1 })),
      recipe_steps: recipe.steps.map(({ id, stepOrder, description, coverImgId }) => ({
        id, stepOrder, description, coverImgId,
      })),
    };
    for (const [table, rows] of Object.entries(relations)) {
      const existing = await knex(table).whereIn('id', rows.map((row) => row.id));
      if (existing.some((row) => row.recipeId !== recipeId)) {
        throw new Error(`UUID trong ${table} đã thuộc công thức khác.`);
      }
      const ids = new Set(existing.map((row) => row.id));
      const missing = rows.filter((row) => !ids.has(row.id));
      if (missing.length) {
        await knex(table).insert(missing.map((row) => ({ ...row, recipeId })))
          .onConflict('id').ignore();
      }
      if (table !== 'recipe_steps') continue;
      for (const row of existing) {
        const step = recipe.steps.find((item) => item.id === row.id);
        if (!step || step.stepOrder !== row.stepOrder ||
            (row.coverImgId && row.coverImgId !== step.coverImgId)) {
          throw new Error(`Bước đã có thứ tự hoặc media khác: ${row.id}`);
        }
        if (row.coverImgId === null) {
          await knex('recipe_steps').where({ id: row.id, recipeId, stepOrder: step.stepOrder })
            .whereNull('cover_img_id').update({ coverImgId: step.coverImgId });
        }
      }
    }
  }
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw("SELECT set_config('notifications.muted', 'on', true)");
  for (const { id, coverImgId } of RECIPES) {
    await knex('recipes').where({ id, coverImgId, isSnapshot: false }).del();
  }
  // Keep files used by snapshots, and leave the shared S3 objects intact.
  const unused = knex('files').whereIn('id', MEDIA.map((asset) => asset.id));
  for (const table of ['recipes', 'recipe_steps', 'recipe_ingredients', 'recipe_tools']) {
    unused.whereNotExists(knex(table).select('id').whereRaw('?? = files.id', [`${table}.cover_img_id`]));
  }
  await unused.del();
}
