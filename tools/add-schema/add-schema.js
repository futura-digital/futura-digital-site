#!/usr/bin/env node
/*
 * Adds GEO structured data and page furniture to the static site.
 * Safe to re-run: every block it writes is replaced, never duplicated.
 *
 *   node tools/add-schema/add-schema.js            (uses today's date)
 *   node tools/add-schema/add-schema.js 2026-12-14 (fixed "last updated" date)
 *
 * What it writes:
 *   1. <script type="application/ld+json" id="geo-schema"> in the head of every indexable page
 *   2. <nav class="crumbs wrap"> after <main> on industry, AI Office and case study pages
 *   3. <section class="page-meta wrap"> before </main> on those same pages
 *   4. lastmod in sitemap.xml for every page it changed
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SITE = 'https://futuradigital.app';
const TODAY = process.argv[2] || new Date().toISOString().slice(0, 10);
const PUBLISHED = '2026-12-07';
const LOGO = 'https://assets.cdn.filesafe.space/qlxAaqfjvbPeEfzYXTPS/media/683990cfadbd8f0487463872.png';
const HSE = 'https://www.hse.gov.uk/';
const ICO = 'https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/';

// kind: core | industry | aioffice | casestudy. label = short name used in breadcrumbs.
// siblings = two related industry pages for the visible "Related" row.
const PAGES = {
  'index.html':                         { kind: 'core', label: 'Home' },
  'missed-call-calculator.html':        { kind: 'core', label: 'Missed call calculator' },
  'ai-office.html':                     { kind: 'core', label: 'AI Office' },
  'case-studies.html':                  { kind: 'core', label: 'Case studies' },
  'book.html':                          { kind: 'core', label: 'Book your free call' },
  'privacy.html':                       { kind: 'core', label: 'Privacy policy' },
  'terms-and-conditions.html':          { kind: 'core', label: 'Terms and conditions' },
  'fire-safety.html':                   { kind: 'industry', label: 'Fire safety', siblings: ['electrical-compliance', 'health-and-safety'], compliance: true },
  'electrical-compliance.html':         { kind: 'industry', label: 'Electrical compliance', siblings: ['fire-safety', 'health-and-safety'], compliance: true },
  'health-and-safety.html':             { kind: 'industry', label: 'Health and safety consultants', siblings: ['fire-safety', 'electrical-compliance'], compliance: true },
  'plumbers.html':                      { kind: 'industry', label: 'Plumbers', siblings: ['heat-pumps', 'roofers'] },
  'roofers.html':                       { kind: 'industry', label: 'Roofers', siblings: ['plumbers', 'solar'] },
  'heat-pumps.html':                    { kind: 'industry', label: 'Heat pump installers', siblings: ['solar', 'plumbers'] },
  'solar.html':                         { kind: 'industry', label: 'Solar installers', siblings: ['heat-pumps', 'roofers'] },
  'locksmiths.html':                    { kind: 'industry', label: 'Locksmiths', siblings: ['field-service', 'plumbers'] },
  'field-service.html':                 { kind: 'industry', label: 'Field service', siblings: ['cleaning-companies', 'locksmiths'] },
  'cleaning-companies.html':            { kind: 'industry', label: 'Cleaning companies', siblings: ['field-service', 'locksmiths'] },
  'bike-shops.html':                    { kind: 'industry', label: 'Bike shops', siblings: ['self-storage', 'locksmiths'] },
  'self-storage.html':                  { kind: 'industry', label: 'Self storage', siblings: ['logistics', 'bike-shops'] },
  'logistics.html':                     { kind: 'industry', label: 'Logistics', siblings: ['self-storage', 'field-service'] },
  'accountants.html':                   { kind: 'industry', label: 'Accountants', siblings: ['mortgage-brokers', 'health-and-safety'] },
  'mortgage-brokers.html':              { kind: 'industry', label: 'Mortgage brokers', siblings: ['accountants', 'health-and-safety'] },
  'ai-office/roofing.html':             { kind: 'aioffice', label: 'Roofers and building contractors', siblings: ['roofers', 'ai-office/property-maintenance'] },
  'ai-office/property-maintenance.html':{ kind: 'aioffice', label: 'Property maintenance contractors', siblings: ['field-service', 'ai-office/roofing'] },
  'case-studies/coldproof.html':        { kind: 'casestudy', label: 'ColdProof', siblings: ['heat-pumps', 'solar'] },
};

const SIBLING_NAMES = {
  'fire-safety': 'Fire safety', 'electrical-compliance': 'Electrical compliance', 'health-and-safety': 'Health and safety consultants',
  'plumbers': 'Plumbers', 'roofers': 'Roofers', 'heat-pumps': 'Heat pump installers', 'solar': 'Solar installers',
  'locksmiths': 'Locksmiths', 'field-service': 'Field service', 'cleaning-companies': 'Cleaning companies',
  'bike-shops': 'Bike shops', 'self-storage': 'Self storage', 'logistics': 'Logistics', 'accountants': 'Accountants',
  'mortgage-brokers': 'Mortgage brokers', 'ai-office/roofing': 'AI Office for roofers',
  'ai-office/property-maintenance': 'AI Office for property maintenance',
};

const PARENT = {
  industry: { name: 'Industries', url: `${SITE}/#who`, href: '/#who' },
  aioffice: { name: 'AI Office', url: `${SITE}/ai-office`, href: '/ai-office' },
  casestudy: { name: 'Case studies', url: `${SITE}/case-studies`, href: '/case-studies' },
};

// ---------- helpers ----------
function decode(s) {
  return s
    .replace(/<[^>]+>/g, '')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&nbsp;/g, '\u00a0').replace(/&pound;/g, '£').replace(/&rsquo;/g, '\u2019').replace(/&lsquo;/g, '\u2018')
    .replace(/&ldquo;/g, '\u201c').replace(/&rdquo;/g, '\u201d').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function humanDate(iso) {
  const d = new Date(iso + 'T12:00:00Z');
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

function faqFor(html) {
  const qa = [];
  for (const m of html.matchAll(/<details[^>]*>\s*<summary[^>]*>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)) {
    qa.push([decode(m[1]), decode(m[2])]);
  }
  const faqSection = html.match(/<section[^>]*\bid="faq"[^>]*>([\s\S]*?)<\/section>/);
  if (faqSection) {
    const list = faqSection[1].match(/<ul class="who-list">([\s\S]*?)<\/ul>/);
    if (list) {
      for (const m of list[1].matchAll(/<li>\s*<strong>([\s\S]*?)<\/strong>\s*<span class="sub">([\s\S]*?)<\/span>\s*<\/li>/g)) {
        qa.push([decode(m[1]), decode(m[2])]);
      }
    }
  }
  return qa.filter(([q, a]) => q && a);
}

// ---------- schema ----------
function orgNode() {
  return {
    '@type': ['Organization', 'ProfessionalService'],
    '@id': `${SITE}/#org`,
    name: 'Futura Digital',
    legalName: 'Futura Digital App Ltd',
    url: `${SITE}/`,
    logo: LOGO,
    image: LOGO,
    description: 'AI receptionists and automated follow up for UK service businesses with 2 to 20 staff.',
    telephone: '+447401392914',
    email: 'info@futuradigital.app',
    address: { '@type': 'PostalAddress', addressRegion: 'Devon', addressCountry: 'GB' },
    areaServed: { '@type': 'Country', name: 'United Kingdom' },
    founder: { '@type': 'Person', '@id': `${SITE}/#founder`, name: 'Guilherme Svizzero', jobTitle: 'Founder', worksFor: { '@id': `${SITE}/#org` } },
    sameAs: ['https://www.linkedin.com/company/futura-digital-services/', 'https://maps.app.goo.gl/YkUFhfGbQXr9LCPB9'],
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Futura Digital plans',
      itemListElement: [
        { '@type': 'Offer', name: '30 day pilot', description: 'AI receptionist and follow up for 30 days, setup included. Live on your existing number within 7 days.', price: '297', priceCurrency: 'GBP' },
        { '@type': 'Offer', name: 'Monthly plan', description: 'AI receptionist and follow up after the pilot, from £99 a month, month to month.', priceCurrency: 'GBP',
          priceSpecification: { '@type': 'UnitPriceSpecification', minPrice: '99', priceCurrency: 'GBP', unitText: 'MONTH' } },
        { '@type': 'Offer', name: 'AI Office', description: 'Job intake, quotes, scheduling and customer updates in one system, from £299 a month plus setup.', priceCurrency: 'GBP',
          priceSpecification: { '@type': 'UnitPriceSpecification', minPrice: '299', priceCurrency: 'GBP', unitText: 'MONTH' } },
      ],
    },
  };
}

function buildGraph(file, html, cfg) {
  const canonical = (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
  if (!canonical) throw new Error(`${file}: no canonical link`);
  const title = decode((html.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '');
  const description = decode((html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '');

  const crumbs = [{ name: 'Home', url: `${SITE}/` }];
  if (PARENT[cfg.kind]) crumbs.push({ name: PARENT[cfg.kind].name, url: PARENT[cfg.kind].url });
  if (file !== 'index.html') crumbs.push({ name: cfg.label, url: canonical });

  const graph = [
    orgNode(),
    { '@type': 'WebSite', '@id': `${SITE}/#website`, url: `${SITE}/`, name: 'Futura Digital', inLanguage: 'en-GB', publisher: { '@id': `${SITE}/#org` } },
    {
      '@type': 'WebPage', '@id': `${canonical}#webpage`, url: canonical, name: title, description,
      inLanguage: 'en-GB', isPartOf: { '@id': `${SITE}/#website` }, about: { '@id': `${SITE}/#org` },
      author: { '@id': `${SITE}/#founder` }, datePublished: PUBLISHED, dateModified: TODAY,
      breadcrumb: { '@id': `${canonical}#breadcrumb` },
    },
    {
      '@type': 'BreadcrumbList', '@id': `${canonical}#breadcrumb`,
      itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.url })),
    },
  ];

  if (cfg.kind === 'industry') {
    graph.push({
      '@type': 'Service', '@id': `${canonical}#service`,
      name: title.replace(/\s*\|\s*Futura Digital\s*$/, ''),
      serviceType: 'AI receptionist',
      provider: { '@id': `${SITE}/#org` },
      areaServed: { '@type': 'Country', name: 'United Kingdom' },
      audience: { '@type': 'BusinessAudience', name: cfg.label },
      offers: { '@type': 'Offer', name: '30 day pilot', description: '30 days, setup included.', price: '297', priceCurrency: 'GBP' },
    });
  }

  const qa = faqFor(html);
  if (qa.length) {
    graph.push({
      '@type': 'FAQPage', '@id': `${canonical}#faq`,
      mainEntity: qa.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    });
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}

// ---------- visible blocks ----------
function crumbsHtml(cfg) {
  const p = PARENT[cfg.kind];
  return `<nav class="crumbs wrap" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li><a href="${p.href}">${esc(p.name)}</a></li><li><span aria-current="page">${esc(cfg.label)}</span></li></ol></nav>`;
}
function metaHtml(cfg) {
  const related = [
    ['/ai-office', 'AI Office'], ['/case-studies', 'Case studies'], ['/missed-call-calculator', 'Missed call calculator'],
    ['/book', 'Book a free call'], ...cfg.siblings.map((s) => [`/${s}`, SIBLING_NAMES[s]]),
  ];
  const sources = [];
  if (cfg.compliance) sources.push(`<li><a href="${HSE}">Health and Safety Executive (HSE)</a></li>`);
  sources.push(`<li><a href="${ICO}">ICO guidance on UK GDPR</a></li>`);
  return `<section class="page-meta wrap" aria-label="About this page">
  <p class="pm-byline">Written by Guilherme Svizzero, founder of Futura Digital. Last updated <time datetime="${TODAY}">${humanDate(TODAY)}</time>.</p>
  <div class="pm-row"><span class="pm-label">Related:</span><ul>${related.map(([h, t]) => `<li><a href="${h}">${esc(t)}</a></li>`).join('')}</ul></div>
  <div class="pm-row"><span class="pm-label">Useful sources:</span><ul>${sources.join('')}</ul></div>
</section>`;
}

// ---------- run ----------
const changed = [];
for (const [file, cfg] of Object.entries(PAGES)) {
  const full = path.join(ROOT, file);
  const before = fs.readFileSync(full, 'utf8');
  let html = before;

  // index.html: drop the old standalone ProfessionalService block (now part of the graph)
  html = html.replace(/<script type="application\/ld\+json">\s*\{"@context":"https:\/\/schema\.org","@type":"ProfessionalService"[\s\S]*?<\/script>\n?/, '');

  const json = JSON.stringify(buildGraph(file, html, cfg)).replace(/</g, '\\u003c');
  const block = `<script type="application/ld+json" id="geo-schema">${json}</script>`;
  if (/<script type="application\/ld\+json" id="geo-schema">[\s\S]*?<\/script>/.test(html)) {
    html = html.replace(/<script type="application\/ld\+json" id="geo-schema">[\s\S]*?<\/script>/, () => block);
  } else {
    html = html.replace(/<\/head>/, () => `${block}\n</head>`);
  }

  if (PARENT[cfg.kind]) {
    html = html.replace(/\n?<nav class="crumbs wrap"[\s\S]*?<\/nav>/, '');
    html = html.replace(/\n?<section class="page-meta wrap"[\s\S]*?<\/section>/, '');
    html = html.replace(/<main>/, () => `<main>\n${crumbsHtml(cfg)}`);
    html = html.replace(/<\/main>/, () => `${metaHtml(cfg)}\n</main>`);
  }

  if (html !== before) {
    fs.writeFileSync(full, html);
    changed.push(file);
  }
}

// sitemap lastmod for pages whose content changed in this run, or whose block is new
const smPath = path.join(ROOT, 'sitemap.xml');
let sm = fs.readFileSync(smPath, 'utf8');
for (const file of Object.keys(PAGES)) {
  const slug = file === 'index.html' ? '' : file.replace(/\.html$/, '');
  const loc = `${SITE}/${slug}`;
  const re = new RegExp(`(<loc>${loc.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}</loc><lastmod>)[^<]*(</lastmod>)`);
  if (changed.includes(file)) sm = sm.replace(re, `$1${TODAY}$2`);
}
fs.writeFileSync(smPath, sm);

console.log(`Date: ${TODAY}`);
console.log(`Pages changed this run: ${changed.length}`);
changed.forEach((f) => console.log('  ' + f));
