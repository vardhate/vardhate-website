// Facts and page copy shared by the app and the static pages written at build time.
export const SITE_URL = 'https://vardhate.com';
export const HOME_TITLE = 'Vardhate | Marketing Agency in Surat: Ads, Video, Branding';
// Shown as two lines on the entry screen, read as one sentence
export const HOME_HEADING = ['Marketing agency in Surat', 'for ads, video and branding'];
export const HOME_DESCRIPTION =
  'Vardhate is a marketing agency in Surat, Gujarat. We run Meta ads, make and edit videos, build brands and websites, and set up AI automation for businesses in India.';

export const PHONE = '+919081105344';
export const PHONE_DISPLAY = '+91 90811 05344';
export const MAP_URL = 'https://share.google/FVoWmvWHrcLeOxae0';
export const GOOGLE_RATING = { value: '4.9', count: 22, asOf: 'December 2026' };
export const ADDRESS = { street: '403, Yamuna Chowk, KBC', city: 'Surat', region: 'Gujarat', postalCode: '394101' };
export const ADDRESS_LINE = `${ADDRESS.street}, ${ADDRESS.city}, ${ADDRESS.region} ${ADDRESS.postalCode}`;
export const SOCIALS = [
  ['Facebook', 'https://www.facebook.com/vardhate.in'],
  ['Instagram', 'https://www.instagram.com/vardhate.in/'],
  ['YouTube', 'https://www.youtube.com/@Vardhate-in'],
  ['LinkedIn', 'https://www.linkedin.com/company/vardhate.in']
];

export const whatsappUrl = (text) => `https://wa.me/${PHONE.slice(1)}?text=${encodeURIComponent(text)}`;

export const MAIN_LINKS = [
  ['Services', '/services'],
  ['Pricing', '/pricing'],
  ['Results', '/results'],
  ['About', '/about'],
  ['Blog', '/blog'],
  ['Contact', '/contact']
];

// Everything in the menu of the app, for the header. A "/#" link opens a room inside the app.
export const HEADER_LINKS = [
  ['Home', '/'],
  ['Services', '/services'],
  ['Pricing', '/pricing'],
  ['Results', '/results'],
  ['About', '/about'],
  ['Brand Lab', '/#brand-lab'],
  ['Growth Engine', '/#growth-engine'],
  ['Trust Wall', '/#trust-wall'],
  ['Creative Studio', '/#creative-studio'],
  ['AI Systems', '/#ai-systems'],
  ['Insights', '/#insights'],
  ['Blog', '/blog'],
  ['Contact', '/contact']
];

// Kept here, not read from areas.js, so the entry screen does not load the text of those pages
export const AREA_LINKS = [
  ['Surat', '/digital-marketing-agency-surat'],
  ['South Gujarat', '/digital-marketing-agency-south-gujarat'],
  ['Ahmedabad', '/digital-marketing-agency-ahmedabad'],
  ['Vadodara', '/digital-marketing-agency-vadodara'],
  ['Rajkot', '/digital-marketing-agency-rajkot'],
  ['Gujarat', '/digital-marketing-agency-gujarat']
];

export const SERVICES = [
  {
    slug: 'meta-ads',
    name: 'Meta Ads',
    title: 'Meta Ads Agency in Surat: Facebook and Instagram Ads',
    summary: 'We plan, make and manage Facebook and Instagram ads that aim for sales and enquiries, not only views.',
    intro: 'Meta ads are paid ads on Facebook and Instagram. Vardhate handles the whole job: who to reach, what the ad says, the video or image, the budget, and what to change once results come in.',
    includes: ['Campaign plan and budget split', 'Ad scripts, videos and images', 'Pixel and Conversions API setup', 'Retargeting for people who visited but did not buy', 'Regular reports on spend, leads and sales'],
    fit: 'Online shops, local businesses and service companies that want enquiries or orders and can reply to them quickly.',
    questions: [
      ['How much should I spend on Meta ads?', 'Start with an amount you can afford to test with for a few weeks. The right figure depends on your product price, your margin and how many enquiries you can handle. We suggest a budget after looking at those three things.'],
      ['Do I need a website to run Meta ads?', 'No. Ads can send people to WhatsApp, Instagram messages or a lead form. A website helps when you sell online or when customers want to read more before they decide.']
    ]
  },
  {
    slug: 'video-editing',
    name: 'Video Editing',
    title: 'Video Editing Services in Surat: Reels, Ads and YouTube',
    summary: 'We edit reels, ads and YouTube videos with clean cuts, captions, colour and sound.',
    intro: 'Send us your raw footage and we turn it into a finished video. We cut the slow parts, add captions, balance the sound, correct the colour and export the right size for each platform.',
    includes: ['Reels and Shorts in vertical format', 'Ad edits with different opening hooks', 'Captions and on-screen text', 'Sound clean-up, music and effects', 'Colour correction'],
    fit: 'Founders, creators and brands that already record videos but do not have time to edit them.',
    questions: [
      ['Can you edit videos I shoot on my phone?', 'Yes. Phone footage works well for reels and ads. Good light and clear sound matter more than the camera.'],
      ['Can you add Gujarati or Hindi captions?', 'Yes. Tell us which language your audience reads and we will caption the video in it.']
    ]
  },
  {
    slug: 'content-creation',
    name: 'Content Creation and UGC',
    title: 'UGC and Content Creation Agency in Surat',
    summary: 'We write and produce creator-style videos and product photos that feel real and explain why to buy.',
    intro: 'UGC means user-generated content: videos that look like a real customer or creator talking about a product. We write the script, find the right person, and produce the video and photos.',
    includes: ['UGC ad videos', 'Scripts with several opening hooks', 'Creator selection', 'Product photos', 'Versions for reels, ads and product pages'],
    fit: 'Brands whose ads look too polished to be believed, or who need fresh creatives often.',
    questions: [
      ['What is a UGC video?', 'It is a video in the style of a real customer showing or reviewing a product, usually shot on a phone. Brands use it in ads and on product pages because it feels like advice from a person.'],
      ['Is UGC the same as an influencer post?', 'No. An influencer posts to their own followers. A UGC video is made for your brand to use in your own ads and pages.']
    ]
  },
  {
    slug: 'social-media',
    name: 'Social Media Management',
    title: 'Social Media Management in Surat',
    summary: 'We plan, create and post your Instagram, Facebook, YouTube and LinkedIn content.',
    intro: 'We take care of your social media from planning to posting. You get a content calendar to approve, finished posts and reels, and a clear view of what is working.',
    includes: ['Monthly content calendar', 'Posts, reels and stories', 'Captions and hashtags', 'Profile clean-up', 'Monthly review of results'],
    fit: 'Businesses that post irregularly, or post often but get few enquiries from it.',
    questions: [
      ['How often should a business post?', 'Post as often as you can keep up with good quality. A steady three posts a week is better than daily posts for one month followed by silence.'],
      ['Which platform should I start with?', 'Start where your customers already spend time. For most local and consumer businesses that is Instagram. For companies selling to other companies, look at LinkedIn first.']
    ]
  },
  {
    slug: 'branding',
    name: 'Branding and Identity',
    title: 'Branding and Logo Design in Surat',
    summary: 'We design logos, colours, fonts and brand guidelines that keep your business looking consistent.',
    intro: 'Branding is how people recognise you before they read a word. We create your logo, colours, fonts and simple rules, so your packaging, posts and website look like one business.',
    includes: ['Logo in all common formats', 'Colour palette and fonts', 'Brand guidelines', 'Templates for social media', 'Stationery and packaging direction'],
    fit: 'New businesses, and established ones whose look has grown without a plan.',
    questions: [
      ['What is the difference between a logo and a brand?', 'A logo is one mark. A brand is the full impression people have of you, including your colours, words, service and reputation. The logo is one part of it.'],
      ['Can you refresh an existing logo?', 'Yes. If customers already know your logo, a careful refresh is often better than starting again.']
    ]
  },
  {
    slug: 'brand-strategy',
    name: 'Brand Strategy',
    title: 'Brand Strategy and Consumer Psychology | Surat',
    summary: 'We work out who your customer is, why they buy and what your brand should say.',
    intro: 'Brand strategy comes before design and ads. We study your customers, your competitors and your offers, then agree on one clear reason to choose you and how to present your prices.',
    includes: ['Customer profile', 'Competitor review', 'Main brand message', 'Offer and pricing structure', 'Plan for the first campaigns'],
    fit: 'Businesses that compete mostly on price, or that find it hard to explain why they are different.',
    questions: [
      ['Do small businesses need a brand strategy?', 'Yes, but it can be short. One page that says who you serve, what you offer and why to choose you is enough to guide your ads and posts.'],
      ['How does consumer psychology help marketing?', 'It explains how people compare options and what makes them hesitate. That helps you write clearer offers, remove doubts and present prices in a way that is easy to judge.']
    ]
  },
  {
    slug: 'graphic-design',
    name: 'Graphic Design',
    title: 'Graphic Design Services in Surat',
    summary: 'We design ad creatives, social posts, banners and brochures that are easy to read.',
    intro: 'Good design makes the message quick to understand. We design for the place it will be seen, from a phone screen to a printed brochure.',
    includes: ['Ad creatives', 'Social media posts and carousels', 'Banners and hoardings', 'Brochures and catalogues', 'Product mockups'],
    fit: 'Teams that need regular designs in a consistent style.',
    questions: [
      ['Will I get the files?', 'Tell us at the start which files you need, such as print-ready PDFs or editable files, and we will include them in the scope.'],
      ['Can you follow our existing brand style?', 'Yes. Share your logo, colours, fonts and a few past designs, and we will work within them.']
    ]
  },
  {
    slug: 'web-dev',
    name: 'Website Design and Development',
    title: 'Website Design and Development Company in Surat',
    summary: 'We build fast, mobile-friendly websites and landing pages that make it easy to buy or enquire.',
    intro: 'We design and build business websites, landing pages for ads, and online shops. Every page has one clear next step, whether that is a call, a WhatsApp message or an order.',
    includes: ['Mobile-first design', 'Landing pages for ad campaigns', 'Short forms and simple checkout', 'Basic SEO setup', 'WhatsApp and call buttons'],
    fit: 'Businesses without a website, or with one that is slow or brings no enquiries.',
    questions: [
      ['What do you need to start a website?', 'Your logo, a list of products or services, contact details and a few good photos. If you do not have text yet, we can help you write it.'],
      ['What is a landing page?', 'It is a single page made for one campaign. It repeats the promise from the ad and asks the visitor to do one thing, so fewer people get lost.']
    ]
  },
  {
    slug: 'ai-automation',
    name: 'AI Automation',
    title: 'AI Automation for Business in Surat: Leads and WhatsApp',
    summary: 'We connect your ads, WhatsApp and customer list so new leads get a quick reply.',
    intro: 'Many leads are lost because nobody replies in time. We set up simple automations that answer first questions, collect details and pass serious buyers to your team.',
    includes: ['Automatic first replies on WhatsApp', 'Lead capture from Meta ads', 'Follow-up reminders', 'Sorting leads by interest', 'Connection to your CRM or sheet'],
    fit: 'Businesses that get more messages than they can answer by hand.',
    questions: [
      ['Will AI replace my sales team?', 'No. It handles first replies and routine questions. Your team still speaks with people who are ready to buy.'],
      ['Which tasks should I automate first?', 'Begin with the message you type most often. For many businesses that is the first reply to a new enquiry.']
    ]
  }
];

// Which service page fits each blog category best
const SERVICE_BY_CATEGORY = {
  'Paid Ads': 'meta-ads',
  'AI Tools': 'ai-automation',
  'AI Rules': 'meta-ads',
  'Video Editing': 'video-editing',
  UGC: 'content-creation',
  Conversion: 'web-dev'
};
export const serviceForCategory = (category) =>
  SERVICES.find(s => s.slug === (SERVICE_BY_CATEGORY[category] || 'brand-strategy'));

export const LOCAL_BUSINESS = {
  '@context': 'https://schema.org',
  '@type': 'LocalBusiness',
  '@id': `${SITE_URL}/#business`,
  name: 'Vardhate',
  alternateName: 'Vardhate Digital Solution',
  description: HOME_DESCRIPTION,
  url: `${SITE_URL}/`,
  logo: `${SITE_URL}/assets/vardhate_icon.png`,
  image: `${SITE_URL}/assets/share.png`,
  telephone: PHONE,
  address: {
    '@type': 'PostalAddress',
    streetAddress: ADDRESS.street,
    addressLocality: ADDRESS.city,
    addressRegion: ADDRESS.region,
    postalCode: ADDRESS.postalCode,
    addressCountry: 'IN'
  },
  geo: { '@type': 'GeoCoordinates', latitude: 21.2321332, longitude: 72.8779271 },
  areaServed: [
    { '@type': 'City', name: 'Surat' },
    { '@type': 'State', name: 'Gujarat' },
    { '@type': 'Country', name: 'India' }
  ],
  sameAs: SOCIALS.map(([, url]) => url)
};
