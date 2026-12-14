import type { FaqSection } from './faqSearch';

// English version of vendorFaq.vi.ts. Keep the same ids, paths, links and number of steps
// (checked by components/vendor/help/__tests__/contentParity.test.ts).
export const VENDOR_FAQ_EN: readonly FaqSection[] = [
  {
    id: 'bat-dau',
    title: 'Getting started',
    paths: ['/vendors'],
    items: [
      {
        id: 'viec-dau-tien',
        question: 'I just opened my shop. What should I do first?',
        answer: 'Follow these steps so customers can start ordering:',
        steps: [
          'Create products under Products (name, price, cost, unit, initial stock, photos).',
          'If you left initial stock empty, stock is 0 and customers can’t order yet: add a quantity under Stock.',
          'Set your domain and logo in Storefront → Brand, then edit your storefront page in Storefront → Overview.',
          'Turn on order notifications in Settings so you never miss a new order.',
        ],
        links: [
          { label: 'Create product', href: '/vendors/products/new' },
          { label: 'Stock', href: '/vendors/stocks' },
        ],
      },
      {
        id: 'trang-tong-quan',
        question: 'What does the Overview page tell me?',
        answer:
          'The "Awaiting approval" panel lists up to 5 orders and recurring orders waiting for your approval, nearest deadline first (deadlines under 1 hour turn red). Below that are four counters: number of products, products out of stock, products running low, and overstocked products. The "Needs attention" panel lists up to 5 products with unusual stock (out of stock, running low, overstocked); click one to adjust its stock right away.',
        links: [{ label: 'Open Overview', href: '/vendors' }],
      },
    ],
  },
  {
    id: 'don-hang',
    title: 'Orders',
    paths: ['/vendors/orders'],
    items: [
      {
        id: 'duyet-don',
        question: 'How do I approve a new order?',
        answer:
          'New orders are under the "Awaiting your approval" filter. Approving accepts all of your shop’s items in the order; you can’t approve items one by one.',
        steps: [
          'Go to Orders and click "Approve" on the order you want to handle.',
          'Check the items, the customer’s note and the "Ship to" address.',
          'Click "Approve your items".',
        ],
        links: [{ label: 'Orders to approve', href: '/vendors/orders' }],
      },
      {
        id: 'han-duyet',
        question: 'How long do I have to approve an order?',
        answer:
          '12 hours from when the customer places it; the "Approval deadline" column and the countdown in the order show how much time is left. If you don’t respond in time, your shop’s items are removed from the order (status "Approval expired") and the quantities go back into stock.',
      },
      {
        id: 'tu-choi',
        question: 'I’m out of stock or can’t deliver. How do I decline?',
        answer:
          'In the order, enter a "Reason for declining" (required, up to 500 characters) and click "Decline your items". Your items are removed from the order and the quantities are added back to stock automatically; other shops’ items in the same order aren’t affected.',
      },
      {
        id: 'sua-so-luong-don',
        question: 'Can I change the quantity or price of items in an order?',
        answer:
          'No. The customer chooses the quantity, and the price is locked when they order. If you can’t fulfill it, decline your shop’s items with a reason so the customer can order again.',
      },
      {
        id: 'giao-hang',
        question:
          'How does shipping work after I approve? When is an order "Completed"?',
        answer:
          'Once you approve, a shipment is created automatically (Giao Hàng Nhanh, with a tracking number, about 3 days) — see the "Shipping" panel in the order. Pickup, transit and delivery are updated by an admin; shops don’t have a ship or complete button. When the shipment reaches "Delivered", the order becomes "Completed".', // i18n-ignore: tên đơn vị vận chuyển
      },
      {
        id: 'nhieu-tiem',
        question: 'Why does an order include items from other shops?',
        answer:
          'One order can contain products from several shops. Each shop approves or declines only its own items. The order waits until every shop has responded: if at least one shop approves, it becomes "Confirmed"; if all decline, it becomes "Declined".',
      },
      {
        id: 'khach-huy',
        question: 'What happens if the customer cancels?',
        answer:
          'Customers can only cancel while the order is awaiting approval. The order becomes "Cancelled" and the quantities go back into stock automatically; you don’t need to do anything. Once approved, the customer can no longer cancel.',
      },
      {
        id: 'loi-duyet',
        question:
          'I clicked approve and got "This order is no longer awaiting approval" or "The approval deadline for this order has passed"?',
        answer:
          'The order changed status before you clicked: the customer just cancelled, the order was already settled, or the 12 hours had passed. Reload the page to see the new status; there’s nothing else to do.',
      },
    ],
  },
  {
    id: 'dat-dinh-ky',
    title: 'Recurring orders',
    paths: ['/vendors/pre-orders'],
    items: [
      {
        id: 'la-gi',
        question: 'What is a recurring order?',
        answer:
          'A Baker orders repeat deliveries: "Once a month" or "Twice a month" (the start date and 14 days later), for 1–12 months. Each repeat is one delivery.',
      },
      {
        id: 'duyet-dinh-ky',
        question: 'How do I approve a recurring order?',
        answer:
          'You approve only once for the whole run: open the request and click "Approve the whole run". If you don’t agree, enter a reason and click "Decline your items" — your items are removed from every delivery. The deadline to respond is also 12 hours.',
        links: [
          { label: 'Recurring order requests', href: '/vendors/pre-orders' },
        ],
      },
      {
        id: 'moi-ky',
        question: 'What do I need to do for each delivery?',
        answer:
          'No need to approve again. At 00:00 on the delivery date, an order is created automatically as confirmed (marked "Created automatically for delivery X of Y"), stock is deducted and a shipment is created. You only need to prepare the goods. Prices stay as they were when the customer ordered.',
      },
      {
        id: 'kho-dinh-ky',
        question: 'Does approving a recurring order reserve stock?',
        answer:
          'No. Stock is only deducted when each delivery’s order is created. If there isn’t enough stock then, that item is declined for that delivery ("Not enough stock for this delivery") and the customer isn’t charged. Remember to restock before each delivery date.',
        links: [{ label: 'Stock', href: '/vendors/stocks' }],
      },
      {
        id: 'bo-qua-huy',
        question:
          'What if the customer skips a delivery or cancels the recurring order?',
        answer:
          'Customers can skip a delivery before its date (except the last remaining one), or cancel the whole run. Cancelling only stops upcoming deliveries; orders already created for past deliveries stay as they are.',
      },
    ],
  },
  {
    id: 'thong-ke',
    title: 'Statistics',
    paths: ['/vendors/statistics'],
    items: [
      {
        id: 'doanh-thu-tinh',
        question: 'How is revenue calculated?',
        answer:
          'Only "Completed" orders count, by completion date. "Your earnings" = revenue minus the 5% marketplace commission. Orders that are confirmed but not yet delivered appear in the "Shipping (not counted)" tile — this tile doesn’t depend on the selected date range.',
      },
      {
        id: 'khoang-ngay',
        question: 'How do I view statistics for a different period?',
        answer:
          'Choose "Last 7 days", "Last 30 days", "This month", "This year" or "Custom range" (up to about 3 years). For ranges up to 62 days the chart shows days; longer ranges show months.',
      },
      {
        id: 'cac-tab',
        question:
          'What’s the difference between the Revenue, Orders and Ratings tabs?',
        answer:
          'Revenue: money and your 20 best-selling products. Orders: orders received by order date, average approval time, approve/decline/expired rates and recurring order figures (upcoming deliveries, deliveries skipped by customers, deliveries you were short on stock). Ratings: average score, star breakdown, filter by stars or product.',
        links: [{ label: 'Open Statistics', href: '/vendors/statistics' }],
      },
    ],
  },
  {
    id: 'vi',
    title: 'Wallet',
    paths: ['/vendors/wallet'],
    items: [
      {
        id: 'so-du',
        question: 'When does money reach my wallet?',
        answer:
          'Automatically, per order: when an order is confirmed, your share (order value minus the 5% commission) sits under "Pending (orders shipping)"; when the order is "Completed", it moves to "Balance". Declined, expired or cancelled orders don’t count.',
      },
      {
        id: 'cod',
        question: 'Do cash on delivery (COD) orders count toward my wallet?',
        answer: 'Yes, COD orders count the same as prepaid orders.',
      },
      {
        id: 'rut-tien',
        question: 'How do I withdraw money?',
        answer:
          'Withdrawals aren’t available yet; the wallet is only for tracking what your shop has earned.',
      },
      {
        id: 'lich-su',
        question: 'Where can I see the money from each order?',
        answer:
          'The "Earnings history" table in Wallet: filter by "Pending (orders shipping)" or "Added to balance"; each row shows the order value, commission and your earnings. Orders from recurring orders are tagged "Recurring".',
        links: [{ label: 'Open Wallet', href: '/vendors/wallet' }],
      },
    ],
  },
  {
    id: 'san-pham',
    title: 'Products',
    paths: ['/vendors/products'],
    items: [
      {
        id: 'tao-san-pham',
        question: 'How do I create a new product?',
        answer:
          'Click "Create product" and fill in: Brand, Product name, Slug (filled in from the name, must be unique), Price, Cost, Unit (for example piece, box, kg). Description, expiry, initial stock, collections and photos (up to 10 per save) are optional. Empty initial stock means 0, and customers can’t order until you restock.',
        links: [{ label: 'Create product', href: '/vendors/products/new' }],
      },
      {
        id: 'gia-ban-gia-von',
        question: 'Why do I see "Price can’t be lower than cost"?',
        answer:
          'The price must be greater than or equal to the cost. Fix one of the two numbers and save.',
      },
      {
        id: 'sua-san-pham',
        question: 'Where do I edit a product or add tags and notes?',
        answer:
          'Open the product: "Edit product" to change details and photos; the "Tags" and "Notes" panels to add tags or notes; "Add to collection" to put it in a collection. Changing the price doesn’t affect orders already placed.',
      },
      {
        id: 'an-san-pham',
        question: 'I want to stop selling a product for a while?',
        answer:
          'Products don’t have a hide button. The simplest way is to set stock to 0 (customers can no longer order it), or delete the product if you won’t sell it again.',
        links: [{ label: 'Stock', href: '/vendors/stocks' }],
      },
      {
        id: 'xoa-san-pham',
        question: 'Why can’t I delete a product?',
        answer:
          'A product that’s still in an unfinished order (awaiting approval or confirmed) or in an ongoing recurring order can’t be deleted. Wait for those orders to finish, then delete it. Deleting is permanent and can’t be undone.',
      },
    ],
  },
  {
    id: 'ton-kho',
    title: 'Stock',
    paths: ['/vendors/stocks'],
    items: [
      {
        id: 'nhap-kho',
        question: 'How do I add or remove stock?',
        answer: 'The quick way, right in the Stock table:',
        steps: [
          'On the product’s row, enter a quantity in the quick adjust field.',
          'Click + to add stock, or − to remove it.',
        ],
        links: [{ label: 'Open Stock', href: '/vendors/stocks' }],
      },
      {
        id: 'sua-so-luong',
        question: 'I want to set stock to an exact number?',
        answer:
          'Open the product’s stock details (click the product name in the table):',
        steps: [
          'In the "Adjust stock" panel, set "Adjustment" to "Set new count".',
          'Enter the new quantity.',
          'Click "Update".',
        ],
      },
      {
        id: 'kho-am',
        question: 'Why do I see "Stock must be a whole number, 0 or more"?',
        answer:
          'You tried to remove more than you have, or entered a decimal or negative number. Stock is always a whole number from 0 up.',
      },
      {
        id: 'tu-dong',
        question: 'When does stock change on its own?',
        answer:
          'It’s deducted as soon as a customer orders. It’s added back when an order is declined, its approval expires or the customer cancels. Completed orders no longer change stock. Recurring orders deduct stock when each delivery’s order is created.',
      },
      {
        id: 'moc-canh-bao',
        question: 'How do I set a low-stock alert?',
        answer:
          'In the stock details, the "Alert thresholds" panel has three optional thresholds: "Minimum", "Reorder" and "Maximum" — they must go up in that order. Click "Save thresholds". When stock reaches a threshold or runs out, you get a notification (bell) and the product shows up on Overview.',
      },
      {
        id: 'lich-su-kho',
        question: 'Can I see a history of stock changes?',
        answer: 'Not yet; the page only keeps each product’s current stock.',
      },
    ],
  },
  {
    id: 'bo-suu-tap',
    title: 'Collections',
    paths: ['/vendors/collections'],
    items: [
      {
        id: 'tao-bst',
        question: 'What are collections for, and how do I create one?',
        answer:
          'A collection groups products by theme to show on your storefront. Each shop has its own collections; other shops can’t see or edit them, and the slug only needs to be unique within your shop. Create one with a Name, Slug and Description, and tick "Active (visible to customers)" so customers can see it.',
        links: [
          { label: 'Create collection', href: '/vendors/collections/new' },
        ],
      },
      {
        id: 'them-sp-bst',
        question: 'Where do I add products to a collection?',
        answer:
          'From the product, not from the collection: when creating a product, tick the collections in the "Collections" panel; for an existing product, open it, pick a collection and click "Add to collection".',
        links: [{ label: 'Product list', href: '/vendors/products' }],
      },
    ],
  },
  {
    id: 'storefront',
    title: 'Storefront',
    paths: ['/vendors/storefronts', '/storefront'],
    items: [
      {
        id: 'ten-mien',
        question: 'Where do I change my storefront’s logo and domain?',
        answer:
          'Storefront → Brand. The logo can be PNG, JPG or WebP, up to 5 MB. Your storefront lives at /store/<domain>; if you change the domain, old links will stop working. Click "Save changes". The brand name can’t be changed.',
        links: [{ label: 'Brand', href: '/vendors/storefronts/brand' }],
      },
      {
        id: 'chinh-trang',
        question: 'How do I customize my storefront’s look?',
        answer:
          'Once approved, your shop already has an empty storefront with a home page, a Products page and a product detail page. In Storefront → Overview, adjust colors and fonts in the right-hand column, then click Save. Click the preview to open the page editor (drag and drop blocks). Watch the step-by-step video in Guide.',
        links: [
          { label: 'Storefront', href: '/vendors/storefronts' },
          { label: 'Video guide', href: '/vendors/guide#tao-cua-hang' },
        ],
      },
      {
        id: 'phien-ban',
        question: 'What is a release? When do customers see my changes?',
        answer:
          'Each release is a set of storefront designs. The active release (Activate) is the one customers see; editing the active release shows changes to customers as soon as you save. To try things out without affecting customers: Copy it to a new release, edit it, then Activate it. You can’t delete the active release.',
      },
    ],
  },
  {
    id: 'cai-dat',
    title: 'Account and notifications',
    paths: [],
    items: [
      {
        id: 'thong-bao',
        question: 'How do I get notified about new orders or low stock?',
        answer:
          'Go to Settings → Notifications, turn on "Shop orders", "Shop recurring orders" and "Stock", then click "Save preferences". Notifications appear under the bell icon in the app (not sent by email yet).',
        links: [{ label: 'Settings', href: '/settings' }],
      },
      {
        id: 'mat-khau',
        question: 'Where do I change my email or password?',
        answer:
          'Settings → Account. Changing your password sends a link by email (valid for 15 minutes). Accounts that log in with Google can’t change their email.',
      },
    ],
  },
];
