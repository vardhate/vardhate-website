// Meta ads results, copied from Ads Manager screenshots for 24 November to 23 December 2026.
// Each row is one full row of the screenshot in public/assets/meta-ads, so the totals can be checked
// against it. They cover those rows only, not the whole ad account.
const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);
const rupees = (amount) => `₹${Math.round(amount).toLocaleString('en-IN')}`;
const lakh = (amount) => `₹${(amount / 100000).toFixed(2)} lakh`;

const websiteSales = [
  { purchases: 119, value: 118068.55, spent: 50337.30 },
  { purchases: 105, value: 106692.10, spent: 29695.07 },
  { purchases: 115, value: 119746.60, spent: 37682.67 },
  { purchases: 138, value: 144200.55, spent: 45296.58 },
  { purchases: 323, value: 397896.70, spent: 123691.42 },
  { purchases: 179, value: 184307.80, spent: 57419.78 },
  { purchases: 59, value: 51899.00, spent: 12742.06 }
];
const onlineSales = [
  { value: 7194, spent: 687.11 },
  { value: 1100, spent: 379.10 },
  { value: 11990, spent: 2861.48 },
  { value: 43164, spent: 12665.93 },
  { value: 43773, spent: 12662.85 },
  { value: 58784, spent: 15438.28 },
  { value: 87494, spent: 12144.86 }
];
const messages = [
  { chats: 18, spent: 125.68 },
  { chats: 12, spent: 112.35 },
  { chats: 288, spent: 2577.75 },
  { chats: 260, spent: 2597.35 },
  { chats: 183, spent: 2595.99 },
  { chats: 197, spent: 2616.67 },
  { chats: 118, spent: 3117.26 }
];

const salesFigures = (rows) => [
  ['Sales from ads', lakh(sum(rows, 'value'))],
  ['Ad spend', rupees(sum(rows, 'spent'))],
  ['Sales per ₹1 spent', `₹${(sum(rows, 'value') / sum(rows, 'spent')).toFixed(2)}`]
];

export const META_ADS_PERIOD = '24 November to 23 December 2026';
export const META_ADS = [
  {
    slug: 'website-sales', name: 'Website sales', image: [1179, 535],
    results: [['Website purchases', sum(websiteSales, 'purchases').toLocaleString('en-IN')], ...salesFigures(websiteSales)]
  },
  {
    slug: 'online-sales', name: 'Online sales on a smaller budget', image: [1136, 534],
    results: salesFigures(onlineSales)
  },
  {
    slug: 'messages', name: 'Customer messages', image: [1002, 520],
    results: [
      ['Conversations started', sum(messages, 'chats').toLocaleString('en-IN')],
      ['Ad spend', rupees(sum(messages, 'spent'))],
      ['Cost per conversation', `₹${(sum(messages, 'spent') / sum(messages, 'chats')).toFixed(2)}`]
    ]
  }
];
