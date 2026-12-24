// Runs last in "npm run build". Fills in the homepage and writes the service, about, contact and
// 404 pages as plain HTML. These pages work without JavaScript and do not load the app.
import {
  ADDRESS_LINE, GOOGLE_RATING, HOME_DESCRIPTION, HOME_HEADING, HOME_TITLE, LOCAL_BUSINESS, MAIN_LINKS, MAP_URL,
  PHONE, PHONE_DISPLAY, SERVICES, SITE_URL, SOCIALS, whatsappUrl
} from '../src/utils/site.js';
import { appPage, breadcrumbs, escapeHtml as e, headTags, write } from './page-template.js';

const FOUNDERS = ['Manthan Donga', 'Jaydeep Talaviya'];
const link = ([label, href]) => `<a href="${href}">${e(label)}</a>`;
const list = (items) => `<ul>${items.map(item => `<li>${item}</li>`).join('')}</ul>`;
const graph = (...items) => ({ '@context': 'https://schema.org', '@graph': items });
const { '@context': _context, ...business } = LOCAL_BUSINESS;

const staticPage = ({ content, ...meta }) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  ${headTags(meta)}
  <link rel="icon" type="image/png" href="/assets/vardhate_icon.png">
  <link rel="stylesheet" href="/pages.css">
</head>
<body>
  <header class="site-header">
    <a href="/"><img src="/assets/vardhate-logo-header.webp" alt="Vardhate home" width="342" height="160"></a>
    <nav aria-label="Main">${MAIN_LINKS.map(link).join('')}</nav>
  </header>
  <main>${content}</main>
  <footer class="site-footer">
    <p><strong>Vardhate</strong><br>${e(ADDRESS_LINE)}<br><a href="tel:${PHONE}">${PHONE_DISPLAY}</a></p>
    <p>${SOCIALS.map(link).join(' ')}</p>
  </footer>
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
  content: `<div class="boot-intro boot-intro-static"><h1>${HOME_HEADING.map(line => `<span>${e(line)}</span>`).join(' ')}</h1><p>${e(HOME_DESCRIPTION)}</p><nav aria-label="Main">${MAIN_LINKS.map(link).join('')}</nav></div>`
}));

write('services.html', staticPage({
  title: 'Marketing Services in Surat: Ads, Video, Design, Web | Vardhate',
  description: 'See what Vardhate does: Meta ads, video editing, UGC, social media, branding, design, websites and AI automation for businesses in Surat and across India.',
  path: '/services',
  data: graph(business, breadcrumbs([['Home', '/'], ['Services', '/services']])),
  content: `<h1>Our marketing services</h1>
<p class="lead">Vardhate is a marketing agency in Surat. Choose one service, or let us handle the full journey from the first ad to the final sale.</p>
${serviceCards(SERVICES)}
${callToAction('Not sure what you need?', 'Hello Vardhate, please help me choose a service.')}`
}));

SERVICES.forEach((s, i) => {
  const path = `/services/${s.slug}`;
  const others = [1, 2, 3].map(step => SERVICES[(i + step) % SERVICES.length]);
  write(`services/${s.slug}.html`, staticPage({
    title: `${s.title} | Vardhate`,
    description: `${s.summary} Vardhate, Surat. Call ${PHONE_DISPLAY}.`,
    path,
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
<h2>Common questions</h2>
${s.questions.map(([q, a]) => `<h3>${e(q)}</h3><p>${e(a)}</p>`).join('\n')}
${callToAction(`Talk to us about ${s.name}`, `Hello Vardhate, I am interested in ${s.name}.`)}
<h2>Other services</h2>${serviceCards(others)}`
  }));
});

write('about.html', staticPage({
  title: 'About Vardhate | Marketing Agency in Surat, Gujarat',
  description: `Vardhate is a marketing agency in Surat, founded in 2020 by ${FOUNDERS.join(' and ')}. See who we are and how we work.`,
  path: '/about',
  data: graph(
    { ...business, foundingDate: '2020', founder: FOUNDERS.map(name => ({ '@type': 'Person', name })) },
    breadcrumbs([['Home', '/'], ['About', '/about']])
  ),
  content: `<h1>About Vardhate</h1>
<p class="lead">Vardhate is a marketing agency in Surat, Gujarat. We combine consumer psychology, creative work and paid ads to help businesses in India sell more.</p>
<h2>Who founded Vardhate?</h2><p>Vardhate was founded in 2020 by ${FOUNDERS.join(' and ')}.</p>
<h2>How do we work?</h2>
<p>We start with the customer: what they want, what they compare and what makes them hesitate. Then we plan the message, make the ads, videos and pages, and improve them using the results.</p>
<h2>What do clients say?</h2><p>Vardhate has a rating of ${GOOGLE_RATING.value} out of 5 from ${GOOGLE_RATING.count} Google reviews (${GOOGLE_RATING.asOf}). <a href="${MAP_URL}">Read them on Google</a>.</p>
<h2>Where are we based?</h2><p>Our office is at ${e(ADDRESS_LINE)}. <a href="${MAP_URL}">See it on Google Maps</a>. We work with businesses across India.</p>
<h2>What do we do?</h2>${serviceCards(SERVICES)}
${callToAction('Want to work with us?', 'Hello Vardhate, I would like to know more.')}`
}));

write('contact.html', staticPage({
  title: 'Contact Vardhate | Marketing Agency in Surat',
  description: `Call or WhatsApp Vardhate on ${PHONE_DISPLAY}, or visit us at ${ADDRESS_LINE}.`,
  path: '/contact',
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

console.log(`Wrote the homepage, ${SERVICES.length} service pages, about, contact and 404`);
