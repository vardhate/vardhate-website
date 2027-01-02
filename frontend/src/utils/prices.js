// Prices shown on /pricing, on each service page and to search engines. Confirmed by the owner on 2 January 2027.
// "price" is in rupees without GST. With "from: true" it is a starting price, otherwise it is the full price.
// Without a price the table shows the "note" and asks people to message us.
export const PRICES = [
  { service: 'meta-ads', name: 'Meta Ads management', price: 50000, unit: 'month' },
  { service: 'social-media', name: 'Social media management', price: 25000, from: true, unit: 'month' },
  { service: 'content-creation', name: 'UGC video', price: 4500, from: true, unit: 'video' },
  { service: 'graphic-design', name: 'Graphic design', price: 500, from: true, unit: 'post' },
  { service: 'branding', name: 'Branding and logo', price: 10000, from: true, unit: 'project' },
  { service: 'web-dev', name: 'Website', price: 25000, from: true, unit: 'project' },
  { service: 'ai-automation', name: 'AI automation', note: 'Depends on the project' }
];

export const GST_NOTE = 'GST is not included in these prices and is charged extra.';
export const priceText = ({ price, from, unit }) => `${from ? 'from ' : ''}₹${price.toLocaleString('en-IN')} per ${unit}`;
export const pricesFor = (slug) => PRICES.filter(p => p.service === slug);
