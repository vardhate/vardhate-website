// Runs last in "npm run build". Fills in the homepage and writes the service, area, about, contact and
// 404 pages as plain HTML. These pages work without JavaScript and do not load the app.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import {
  ADDRESS_LINE, GOOGLE_RATING, HOME_DESCRIPTION, HOME_TITLE, LOCAL_BUSINESS, MAIN_LINKS, MAP_URL,
  PHONE, PHONE_DISPLAY, SERVICES, SITE_URL, whatsappUrl
} from '../src/utils/site.js';
import { AREAS, areaPath } from '../src/utils/areas.js';
import { CLIENTS } from '../src/utils/clients.js';
import { GST_NOTE, PRICES, priceText, pricesFor } from '../src/utils/prices.js';
import { META_ADS, META_ADS_PERIOD } from '../src/utils/meta-ads.js';
import { appPage, breadcrumbs, escapeHtml as e, headTags, read, write } from './page-template.js';

// The entry screen, header, dock and sound button are React components, so Vite loads them here to turn them into plain HTML
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { default: EntryScreen } = await vite.ssrLoadModule('/src/components/EntryScreen.jsx');
const { default: SiteHeader } = await vite.ssrLoadModule('/src/components/SiteHeader.jsx');
const { default: SocialDock } = await vite.ssrLoadModule('/src/components/SocialDock.jsx');
const { default: SoundControl } = await vite.ssrLoadModule('/src/components/SoundControl.jsx');
const entryScreen = renderToStaticMarkup(createElement(EntryScreen));
const socialDock = renderToStaticMarkup(createElement(SocialDock));
const soundControl = renderToStaticMarkup(createElement(SoundControl, { inRoom: true }));
await vite.close();

// The plain pages use the header, dock and fonts of the app. The version in the address makes browsers
// fetch the new styles together with the new pages.
const builtFiles = readdirSync(new URL('../dist/build/', import.meta.url));
const frameCss = readFileSync(new URL('../src/frame.css', import.meta.url), 'utf8')
  .replace(/\.\/fonts\/([\w-]+)\.woff2/g, (_, name) => {
    const file = builtFiles.find(f => f.endsWith('.woff2') && f.slice(0, -'-12345678.woff2'.length) === name);
    if (!file) throw new Error(`Font not found in the build: ${name}`);
    return `/build/${file}`;
  });
const pagesCss = `${frameCss}\n${read('pages.css')}`;
write('pages.css', pagesCss);
const hash = (text) => createHash('sha256').update(text).digest('hex').slice(0, 8);
const cssVersion = hash(pagesCss);

// The music player of the app. Files in /build are kept by browsers for a year, so the name holds a hash.
const musicCode = readFileSync(new URL('../src/utils/music.js', import.meta.url), 'utf8');
const musicFile = `/build/music-${hash(musicCode)}.js`;
write(musicFile.slice(1), musicCode);
const MUSIC_SCRIPT = `import { createMusic } from '${musicFile}';
  const button = document.querySelector('.sound-toggle');
  const music = createMusic((playing) => {
    document.querySelector('.visualizer-container').classList.toggle('active', playing);
    button.textContent = playing ? '🔊' : '🔇';
    button.setAttribute('aria-pressed', playing);
  });
  button.addEventListener('click', music.toggle);
  // The page comes first, then the music
  if (document.readyState === 'complete') music.start();
  else window.addEventListener('load', music.start);`;

// Back returns to the page the visitor came from on this site. For a visitor from Google or without
// JavaScript, the link opens the page one level up.
const HEADER_SCRIPT = `document.querySelector('.site-back').addEventListener('click', function (e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || history.length < 2 || document.referrer.indexOf(location.origin + '/') !== 0) return;
    e.preventDefault();
    history.back();
  });
  // On phones the header links scroll sideways, so bring the current one into view
  var current = document.querySelector('.site-header [aria-current]');
  if (current) current.parentElement.scrollLeft = current.offsetLeft - 60;`;

// Roles and introductions come from each founder's own profile
const FOUNDERS = [
  {
    name: 'Manthan Donga', role: 'co-founder',
    intro: 'Manthan also makes MD Talks on Instagram: short talks inspired by the Shrimad Bhagavad Gita.',
    links: [['LinkedIn', 'https://in.linkedin.com/in/manthan-donga-42396a230'], ['Instagram', 'https://www.instagram.com/md.donga/']]
  },
  {
    name: 'Jaydeep Talaviya', role: 'co-founder and Meta ads specialist',
    intro: 'Jaydeep is a performance marketer with more than 4 years of experience in ads, focused on lead generation and business growth.',
    links: [['Instagram', 'https://www.instagram.com/mr_talaviya/']]
  }
];
const FOUNDER_NAMES = FOUNDERS.map(f => f.name).join(' and ');
const link = ([label, href]) => `<a href="${href}">${e(label)}</a>`;
const list = (items) => `<ul>${items.map(item => `<li>${item}</li>`).join('')}</ul>`;
const graph = (...items) => ({ '@context': 'https://schema.org', '@graph': items });
const { '@context': _context, ...business } = LOCAL_BUSINESS;

const staticPage = ({ content, sector, back = '/#menu', ...meta }) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  ${headTags(meta)}
  <link rel="icon" type="image/png" href="/assets/icon-96.png">
  <link rel="stylesheet" href="/pages.css?v=${cssVersion}">
</head>
<body>
  ${renderToStaticMarkup(createElement(SiteHeader, { backHref: back, current: back === '/services' ? back : meta.path }))}
  <main>${sector ? `<p class="sector-label">SECTOR ${sector} // ONLINE</p>` : ''}${content}</main>
  <footer class="site-footer">
    <p><strong>Vardhate</strong><br>${e(ADDRESS_LINE)}<br><a href="tel:${PHONE}">${PHONE_DISPLAY}</a></p>
    <nav aria-label="Our services"><strong>Our services</strong> ${SERVICES.map(s => link([s.name, `/services/${s.slug}`])).join(' ')}</nav>
    <nav aria-label="Areas we serve"><strong>Areas we serve</strong> ${AREAS.map(a => link([a.place, areaPath(a)])).join(' ')}</nav>
  </footer>
  ${socialDock}
  ${soundControl}
  <script>${HEADER_SCRIPT}</script>
  <script type="module">${MUSIC_SCRIPT}</script>
</body>
</html>
`;

const callToAction = (text, message) => `<section class="cta">
  <h2>${e(text)}</h2>
  <p><a class="button" href="${e(whatsappUrl(message))}">Message us on WhatsApp</a> <a class="button secondary" href="tel:${PHONE}">Call ${PHONE_DISPLAY}</a></p>
</section>`;

const serviceCards = (services) =>
  `<div class="cards">${services.map(s => `<a class="card" href="/services/${s.slug}"><h3>${e(s.name)}</h3><p>${e(s.summary)}</p></a>`).join('')}</div>`;

write('index.html', appPage({
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  path: '/',
  data: graph(business, { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, name: 'Vardhate', url: `${SITE_URL}/`, publisher: { '@id': business['@id'] } }),
  content: `<div class="app-shell">${entryScreen}<p class="boot-description">${e(HOME_DESCRIPTION)}</p></div>`
}));

write('services.html', staticPage({
  title: 'Marketing Services in Surat: Ads, Video, Design, Web | Vardhate',
  description: 'See what Vardhate does: Meta ads, video editing, UGC, social media, branding, design, websites and AI automation for businesses in Surat and across India.',
  path: '/services',
  sector: '01',
  data: graph(business, breadcrumbs([['Home', '/'], ['Services', '/services']])),
  content: `<h1>Our marketing services</h1>
<p class="lead">Vardhate is a marketing agency in Surat. Choose one service, or let us handle the full journey from the first ad to the final sale.</p>
${serviceCards(SERVICES)}
${callToAction('Not sure what you need?', 'Hello Vardhate, please help me choose a service.')}`
}));

const priced = PRICES.filter(p => p.price);
const capital = (text) => text[0].toUpperCase() + text.slice(1);
const askPrice = (p) => `<a href="${e(whatsappUrl(`Hello Vardhate, what is the price for ${p.name}?`))}">Ask us on WhatsApp</a>`;

const priceOffer = (p) => ({
  '@type': 'Offer',
  name: p.name,
  url: `${SITE_URL}/pricing`,
  priceSpecification: { '@type': 'UnitPriceSpecification', [p.from ? 'minPrice' : 'price']: p.price, priceCurrency: 'INR', unitText: p.unit, valueAddedTaxIncluded: false },
  itemOffered: { '@type': 'Service', name: p.name, url: `${SITE_URL}/services/${p.service}` }
});

const PRICE_QUESTIONS = [
  ['What is the price of Vardhate?', `${priced.map(p => `${p.name}: ${priceText(p)}`).join('. ')}. AI automation is priced for each project. ${GST_NOTE}`],
  ['Is GST included?', `No. ${GST_NOTE}`],
  ['Is the ad budget included in the price?', 'No. The money you spend on Facebook and Instagram ads is paid to Meta and is separate from our fee.'],
  ['How do I get an exact price?', `Send us your goal on WhatsApp or call ${PHONE_DISPLAY}. We will tell you what we would do first and what it costs.`]
];

write('pricing.html', staticPage({
  title: 'Vardhate Price List: Ads, Video, Branding, Websites',
  description: `Vardhate prices in Surat: ${priced.slice(0, 3).map(p => `${p.name} ${priceText(p)}`).join(', ')}. GST extra.`,
  path: '/pricing',
  data: graph(
    { ...business, makesOffer: priced.map(priceOffer) },
    { '@type': 'FAQPage', mainEntity: PRICE_QUESTIONS.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })) },
    breadcrumbs([['Home', '/'], ['Pricing', '/pricing']])
  ),
  content: `<h1>Vardhate price list</h1>
<p class="lead">Where a price says "from", it is the starting price, and the final price depends on how much work you need. ${GST_NOTE}</p>
<table class="prices">
<thead><tr><th scope="col">Service</th><th scope="col">Price</th></tr></thead>
<tbody>${PRICES.map(p => `<tr><th scope="row"><a href="/services/${p.service}">${e(p.name)}</a></th><td>${p.price ? e(capital(priceText(p))) : `${e(p.note)}. ${askPrice(p)}`}</td></tr>`).join('')}</tbody>
</table>
<h2>Common questions</h2>
${PRICE_QUESTIONS.map(([q, a]) => `<h3>${e(q)}</h3><p>${e(a)}</p>`).join('\n')}
${callToAction('Get a price for your work', 'Hello Vardhate, I would like to know the price for my business.')}`
}));

SERVICES.forEach((s) => {
  const path = `/services/${s.slug}`;
  write(`services/${s.slug}.html`, staticPage({
    title: `${s.title} | Vardhate`,
    description: `${s.summary} Vardhate, Surat. Call ${PHONE_DISPLAY}.`,
    path,
    back: '/services',
    data: graph(
      business,
      { '@type': 'Service', name: s.name, description: s.summary, url: SITE_URL + path, areaServed: 'IN', provider: { '@id': business['@id'] } },
      breadcrumbs([['Home', '/'], ['Services', '/services'], [s.name, path]])
    ),
    content: `<p class="crumbs"><a href="/">Home</a> / <a href="/services">Services</a> / ${e(s.name)}</p>
<h1>${e(s.name)} in Surat</h1>
<p class="lead">${e(s.summary)}</p>
<p>${e(s.intro)}</p>
<h2>What is included?</h2>${list(s.includes.map(e))}
<h2>Who is it for?</h2><p>${e(s.fit)}</p>
${pricesFor(s.slug).map(p => `<h2>What does it cost?</h2><p>${p.price ? `${e(p.name)}: ${e(priceText(p))}, plus GST.` : `The price depends on the project. ${askPrice(p)}.`} See the <a href="/pricing">full price list</a>.</p>`).join('')}
${s.slug === 'meta-ads' ? `<h2>What results have our ads had?</h2><p>See sales, ad spend and cost per message from ${META_ADS_PERIOD}, with Ads Manager screenshots, on our <a href="/results#meta-ads">results page</a>.</p>` : ''}
<h2>Common questions</h2>
${s.questions.map(([q, a]) => `<h3>${e(q)}</h3><p>${e(a)}</p>`).join('\n')}
${callToAction(`Talk to us about ${s.name}`, `Hello Vardhate, I am interested in ${s.name}.`)}`
  }));
});

const resultFigures = (results) =>
  `<dl class="figures">${results.map(([label, value]) => `<div><dt>${e(label)}</dt><dd>${e(value)}</dd></div>`).join('')}</dl>`;

const clientResult = ({ slug, name, period, instagram, logo: [width, height], results }) => `<section class="client" id="${slug}">
  <div class="client-logo"><img src="/assets/clients/${slug}.webp" alt="${e(name)} logo" width="${width}" height="${height}" loading="lazy"></div>
  <div>
    <h2>${e(name)}</h2>
    <p>${e(period)} · <a href="${instagram}">See their Instagram</a></p>
    ${resultFigures(results)}
  </div>
</section>`;

const adResult = ({ slug, name, image: [width, height], results }) => `<section class="ad-result">
  <h3>${e(name)}</h3>
  ${resultFigures(results)}
  <a href="/assets/meta-ads/${slug}.webp"><img src="/assets/meta-ads/${slug}.webp" alt="Ads Manager screenshot: ${e(name.toLowerCase())}, ${META_ADS_PERIOD}" width="${width}" height="${height}" loading="lazy"></a>
</section>`;

write('results.html', staticPage({
  title: 'Client Results: Meta Ads, Reels, Leads and Sales | Vardhate',
  description: `Results from ${CLIENTS.length} Vardhate clients, such as ${CLIENTS[0].name} and ${CLIENTS[2].name}: Meta ads sales, reels, views and leads.`,
  path: '/results',
  sector: '02',
  data: graph(business, breadcrumbs([['Home', '/'], ['Results', '/results']])),
  content: `<h1>Client results</h1>
<p class="lead">These are ${CLIENTS.length} businesses Vardhate has worked with, how long we worked together, and what was counted in that time. You can also see <a href="#meta-ads">our Meta ads results</a>.</p>
<p class="hint">The figures come from Vardhate's own client records. Results differ for every business.</p>
${CLIENTS.map(clientResult).join('\n')}
<h2 id="meta-ads">Meta ads results</h2>
<p>These are ads on Facebook and Instagram from ${META_ADS_PERIOD}. Client names are left out.</p>
<p class="hint">Each total adds up the rows in the Ads Manager screenshot below it. Other ads in the same accounts are not included, and some did worse. Sales are the purchases Meta linked to the ads. Tap a screenshot to see it larger.</p>
${META_ADS.map(adResult).join('\n')}
<h2>How do we do this?</h2><p>Reels were part of the work for all ${CLIENTS.length} clients. Read about our <a href="/services/social-media">social media management</a>, <a href="/services/video-editing">video editing</a> and <a href="/services/content-creation">content creation</a>.</p>
${callToAction('Want to talk about your business?', 'Hello Vardhate, I saw your client results and would like to talk.')}`
}));

const areaCards = (areas) =>
  `<div class="cards">${areas.map(a => `<a class="card" href="${areaPath(a)}"><h3>${e(a.place)}</h3><p>${e(a.description)}</p></a>`).join('')}</div>`;

// Section text and points in areas.js may hold links, so they are written as HTML
const areaSection = ({ heading, text = [], points, areaLinks }, area) => [
  `<h2>${e(heading)}</h2>`,
  ...text.map(t => `<p>${t}</p>`),
  points && list(points.map(([name, detail]) => `<strong>${e(name)}.</strong> ${detail}`)),
  areaLinks && areaCards(AREAS.filter(a => a !== area))
].filter(Boolean).join('\n');

const GUJARAT = AREAS.find(a => a.type === 'State');
for (const area of AREAS) {
  const path = areaPath(area);
  const parents = area === GUJARAT ? [['Home', '/']] : [['Home', '/'], [GUJARAT.place, areaPath(GUJARAT)]];
  const clients = area.clients.map(slug => CLIENTS.find(c => c.slug === slug));
  write(`${area.slug}.html`, staticPage({
    title: area.title,
    description: area.description,
    path,
    data: graph(
      business,
      {
        '@type': 'Service', name: `Digital marketing in ${area.place}`, serviceType: 'Digital marketing', description: area.description,
        url: SITE_URL + path, areaServed: { '@type': area.type, name: area.place }, provider: { '@id': business['@id'] }
      },
      breadcrumbs([...parents, [area.place, path]])
    ),
    content: `<p class="crumbs">${parents.map(link).join(' / ')} / ${e(area.place)}</p>
<h1>Digital marketing agency ${area.place === 'Surat' || area === GUJARAT ? 'in' : 'for'} ${e(area.place)}</h1>
<p class="lead">${e(area.lead)}</p>
<p>Rated ${GOOGLE_RATING.value} out of 5 from ${GOOGLE_RATING.count} Google reviews (${GOOGLE_RATING.asOf}). <a href="${MAP_URL}">Read them on Google</a>.</p>
${area.sections.map(section => areaSection(section, area)).join('\n')}
<h2>Which services fit best?</h2>${serviceCards(area.services.map(slug => SERVICES.find(s => s.slug === slug)))}
<h2>What have we done for clients?</h2>
${clients.map(c => `<h3><a href="/results#${c.slug}">${e(c.name)}</a></h3><p>${e(c.period)}: ${c.results.slice(0, 2).map(([label, value]) => `${e(value)} ${e(label.toLowerCase())}`).join(', ')}.</p>`).join('\n')}
<p class="hint">Figures come from Vardhate's own client records. Results differ for every business. <a href="/results">See all client results</a>.</p>
<h2>Common questions</h2>
${area.questions.map(([q, a]) => `<h3>${e(q)}</h3><p>${e(a)}</p>`).join('\n')}
${callToAction('Tell us about your business', `Hello Vardhate, I have a business in ${area.place} and need help with digital marketing.`)}`
  }));
}

write('about.html', staticPage({
  title: 'About Vardhate | Marketing Agency in Surat, Gujarat',
  description: `Vardhate is a marketing agency in Surat, founded in 2020 by ${FOUNDER_NAMES}. See who we are and how we work.`,
  path: '/about',
  sector: '03',
  data: graph(
    { ...business, foundingDate: '2020', founder: FOUNDERS.map(({ name, links }) => ({ '@type': 'Person', name, sameAs: links.map(([, url]) => url) })) },
    breadcrumbs([['Home', '/'], ['About', '/about']])
  ),
  content: `<h1>About Vardhate</h1>
<p class="lead">Vardhate is a marketing agency in Surat, Gujarat. We combine consumer psychology, creative work and paid ads to help businesses in India sell more.</p>
<h2>Who founded Vardhate?</h2><p>Vardhate was founded in 2020 by ${FOUNDER_NAMES}.</p>
${FOUNDERS.map(f => `<h3>${e(f.name)}, ${e(f.role)}</h3><p>${e(f.intro)} Find ${e(f.name.split(' ')[0])} on ${f.links.map(link).join(' and ')}.</p>`).join('\n')}
<h2>How do we work?</h2>
<p>We start with the customer: what they want, what they compare and what makes them hesitate. Then we plan the message, make the ads, videos and pages, and improve them using the results.</p>
<h2>What do clients say?</h2><p>Vardhate has a rating of ${GOOGLE_RATING.value} out of 5 from ${GOOGLE_RATING.count} Google reviews (${GOOGLE_RATING.asOf}). <a href="${MAP_URL}">Read them on Google</a>, or see our <a href="/results">client results</a>.</p>
<h2>Where are we based?</h2><p>Our office is at ${e(ADDRESS_LINE)}. <a href="${MAP_URL}">See it on Google Maps</a>. We work with businesses across India.</p>
<h2>Which areas do we serve?</h2>${areaCards(AREAS)}
<h2>What do we do?</h2>${serviceCards(SERVICES)}
${callToAction('Want to work with us?', 'Hello Vardhate, I would like to know more.')}`
}));

write('contact.html', staticPage({
  title: 'Contact Vardhate | Marketing Agency in Surat',
  description: `Call or WhatsApp Vardhate on ${PHONE_DISPLAY}, or visit us at ${ADDRESS_LINE}.`,
  path: '/contact',
  sector: '11',
  data: graph(business, breadcrumbs([['Home', '/'], ['Contact', '/contact']])),
  content: `<h1>Contact Vardhate</h1>
<p class="lead">Tell us what you sell and what you want help with.</p>
<form action="https://wa.me/${PHONE.slice(1)}" method="get" target="_blank">
  <label for="message">Your message</label>
  <textarea id="message" name="text" rows="5" required placeholder="My name is... I need help with..."></textarea>
  <button class="button" type="submit">Continue in WhatsApp</button>
  <p class="hint">WhatsApp opens with your message ready. Press send there to reach us.</p>
</form>
<h2>Phone and WhatsApp</h2><p><a href="tel:${PHONE}">${PHONE_DISPLAY}</a></p>
<h2>Office</h2><p>${e(ADDRESS_LINE)}<br><a href="${MAP_URL}">Open in Google Maps</a></p>`
}));

write('404.html', staticPage({
  title: 'Page not found | Vardhate',
  noindex: true,
  content: `<h1>Page not found</h1><p class="lead">This address does not exist. Try one of these instead.</p>${list(MAIN_LINKS.map(link))}`
}));

console.log(`Wrote the homepage, ${SERVICES.length} service pages, ${AREAS.length} area pages, pricing, results, about, contact and 404`);
