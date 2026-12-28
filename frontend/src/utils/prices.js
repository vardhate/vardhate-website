// Prices shown on /pricing, on each service page and to search engines.
// "from" is the starting price in rupees. With null the page asks people to message us instead.
export const PRICES = [
  { service: 'meta-ads', name: 'Meta Ads management', from: null, unit: 'month' },
  { service: 'video-editing', name: 'Video editing', from: null, unit: 'reel' },
  { service: 'content-creation', name: 'UGC video', from: null, unit: 'video' },
  { service: 'social-media', name: 'Social media management', from: null, unit: 'month' },
  { service: 'branding', name: 'Branding and logo', from: null, unit: 'project' },
  { service: 'brand-strategy', name: 'Brand strategy', from: null, unit: 'project' },
  { service: 'graphic-design', name: 'Graphic design', from: null, unit: 'design' },
  { service: 'web-dev', name: 'Website', from: null, unit: 'project' },
  { service: 'ai-automation', name: 'AI automation', from: null, unit: 'project' }
];

export const priceText = ({ from, unit }) => `from ₹${from.toLocaleString('en-IN')} per ${unit}`;
export const pricesFor = (slug) => PRICES.filter(p => p.service === slug && p.from);
