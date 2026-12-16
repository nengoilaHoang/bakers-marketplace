import type { TourTexts } from './vendorTours';

// English text for the guided tours. Step order matches TOUR_LAYOUTS in vendorTours.ts
// (step counts checked by components/vendor/help/__tests__/contentParity.test.ts).
export const VENDOR_TOUR_TEXT_EN: TourTexts = {
  'lam-quen': {
    title: 'Get to know your dashboard',
    description: 'The menu, orders to approve, counters, stock that needs attention and where notifications appear.',
    steps: [
      {
        title: 'Welcome to your new shop',
        body: 'It takes about a minute to look around your dashboard. Click "Next" or press the right arrow key to go on, and Esc to exit.',
      },
      {
        title: 'Dashboard menu',
        body: 'Everything for your shop is here: orders, recurring orders, statistics, wallet, products, stock, collections and your storefront.',
      },
      {
        title: 'Awaiting approval',
        body: 'Up to 5 orders and recurring orders waiting for your approval, nearest deadline first; deadlines under 1 hour turn red. Click "Approve" to open an order.',
      },
      {
        title: 'Quick numbers',
        body: 'Four counters: products, out of stock, running low and overstocked. Click a counter to open the matching list.',
      },
      {
        title: 'Needs attention',
        body: 'Up to 5 products with unusual stock: out of stock, running low or overstocked, most urgent first. Click a name to adjust its stock right away.',
      },
      {
        title: 'Notifications',
        body: 'New orders, recurring orders and stock alerts show up under this bell. Turn each group on or off in Settings.',
      },
      {
        title: 'Need more help?',
        body: 'Come back to Guide any time to replay the tours and watch the video. For specific questions, check FAQ just below.',
      },
    ],
  },
  'san-pham': {
    title: 'List your first product',
    description: 'Name, price, cost, unit, initial stock, collections and photos for a new product.',
    steps: [
      {
        title: 'Products',
        body: 'All of your shop’s products. From here you can search, open or edit them.',
      },
      {
        title: 'Create product',
        body: 'Click this button to add a new product. The next step opens the create product page for you.',
      },
      {
        title: 'General info',
        body: 'Choose a brand and name your product. The slug is filled in from the name and must be unique; the description is optional.',
      },
      {
        title: 'Price and unit',
        body: 'The price must be greater than or equal to the cost. The unit is how you sell it: piece, box, kg… Expiry is optional.',
      },
      {
        title: 'Initial stock',
        body: 'Enter the quantity you have so it’s on sale right away. Leave it empty for 0, and customers can’t order yet; set stock alerts later on the Stock page.',
      },
      {
        title: 'Collections',
        body: 'Tick the collections you want this product in, if any. Only your shop’s collections appear; create one under Collections if you have none.',
      },
      {
        title: 'Product images',
        body: 'Add a few clear photos to help customers choose. Photos are optional, but products with photos sell much better.',
      },
      {
        title: 'Save product',
        body: 'Click "Create product" to save. To add or remove stock or set alerts, check out the stock tour next.',
      },
    ],
  },
  'ton-kho': {
    title: 'Restock and track stock',
    description: 'Add stock, remove stock and filter products that are running low.',
    steps: [
      {
        title: 'Stock',
        body: 'How many of each product you have left. Stock goes down automatically when customers order, and back up when an order is declined, expires or is cancelled.',
      },
      {
        title: 'Filter by status',
        body: 'Each tile counts products by stock status. Click a tile to see only those products.',
      },
      {
        title: 'Add or remove stock',
        body: 'On a product’s row, type a quantity in the adjust field, then click + to add stock or − to remove it.',
      },
      {
        title: 'Alert thresholds',
        body: 'Click a product name to open its details: set an exact new amount and the Minimum, Reorder and Maximum thresholds. You get a notification when stock hits one.',
      },
    ],
  },
  'cua-hang': {
    title: 'Design your storefront',
    description: 'Logo, domain, colors, fonts and the drag-and-drop page editor.',
    steps: [
      {
        title: 'Storefront',
        body: 'Your shop’s own storefront. Once approved, your shop already has an empty storefront with a home page, a Products page and a product detail page.',
      },
      {
        title: 'Logo',
        body: 'Upload your shop’s logo: PNG, JPG or WebP, up to 5 MB.',
      },
      {
        title: 'Domain',
        body: 'The address customers use to visit your storefront. Pick something short and memorable; changing it breaks old links. Then click "Save changes".',
      },
      {
        title: 'Colors',
        body: 'Background, text and brand colors for your storefront. The Primary color is used for buttons and prices.',
      },
      {
        title: 'Fonts',
        body: 'Fonts and weights for headings and body text. When you’re done, click Save at the bottom of the column.',
      },
      {
        title: 'Page editor',
        body: 'Click the preview to open the page editor: drag in a cover image, an intro, a product grid… The video in Guide walks through every step.',
      },
      {
        title: 'Releases',
        body: 'The active release is what customers see; edits show up as soon as you save. To try things out without affecting customers: Copy it to a new release, edit it, then click Activate.',
      },
    ],
  },
  'bo-suu-tap': {
    title: 'Collections',
    description: 'Group products by theme to show on your storefront.',
    steps: [
      {
        title: 'Collections',
        body: 'A collection groups products by theme, for example "Mooncake molds", to show on your storefront. Each shop has its own collections that other shops can’t see.',
      },
      {
        title: 'Create collection',
        body: 'Give it a name, slug and description, and tick "Active" so customers can see it.',
      },
      {
        title: 'Add products to a collection',
        body: 'Do it from the product: tick the collection when creating a product, or open an existing product and click "Add to collection".',
      },
    ],
  },
  'don-hang': {
    title: 'Approve orders',
    description: 'Find orders awaiting approval, then approve or decline your shop’s items.',
    steps: [
      {
        title: 'Orders',
        body: 'Orders that include your products. One order can contain items from several shops; each shop approves only its own items.',
      },
      {
        title: 'Orders to approve',
        body: 'Choose "Awaiting your approval" to see only new orders. You have 12 hours from when the customer orders; after that, your items are removed from the order.',
      },
      {
        title: 'Approve or decline',
        body: 'Click "Approve" on an order to open it: check the items, note and shipping address. If you can’t deliver, enter a reason and decline; stock is added back automatically.',
      },
      {
        title: 'After approval',
        body: 'A Giao Hàng Nhanh shipment is created automatically. You only need to prepare the goods; an admin updates the shipping status.', // i18n-ignore: tên đơn vị vận chuyển
      },
    ],
  },
  'dinh-ky': {
    title: 'Recurring orders',
    description: 'Approve once for the whole run, and an order is created for each delivery.',
    steps: [
      {
        title: 'Recurring orders',
        body: 'Bakers order repeat deliveries once or twice a month, for 1–12 months; each one is a delivery.',
      },
      {
        title: 'Filter requests',
        body: 'Choose "Awaiting your approval" to see requests waiting for you. Open one and click "Approve the whole run": you only approve once.',
      },
      {
        title: 'Each delivery',
        body: 'At 00:00 on the delivery date, a confirmed order is created and stock is deducted. Stock isn’t reserved in advance, so restock before each delivery date.',
      },
    ],
  },
  'doanh-thu': {
    title: 'Statistics and wallet',
    description: 'Revenue, orders, ratings and what your shop has earned.',
    steps: [
      {
        title: 'Three kinds of statistics',
        body: 'Revenue (with best sellers), Orders (approval time, approve/decline rates) and customer Ratings.',
      },
      {
        title: 'Time range',
        body: 'Choose 7 days, 30 days, this month, this year or a custom range. Revenue only counts completed orders, by completion date.',
      },
      {
        title: 'Shop wallet',
        body: 'When an order is confirmed, your share (minus the 5% commission) sits under "Pending"; once the order is completed it moves to "Balance". COD orders count too.',
      },
      {
        title: 'Earnings history',
        body: 'Each row shows the order value, commission and your earnings. Withdrawals aren’t available yet; the wallet is for tracking.',
      },
    ],
  },
  'thong-bao': {
    title: 'Turn on notifications',
    description: 'So you never miss new orders, recurring orders or stock alerts.',
    steps: [
      {
        title: 'Shop notifications',
        body: 'Turn on "Shop orders", "Shop recurring orders" and "Stock", then click "Save preferences". Notifications appear under the bell in the app.',
      },
      {
        title: 'Account',
        body: 'Change your display name, avatar and email here. To change your password, we’ll send you a link by email.',
      },
    ],
  },
};
