import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { titles } from '../src/site.mjs';

// Static HTML lets link previews read the page before React starts.
// Use the stable PR alias, not an individual deploy ID or the live domain.
const origin = new URL(process.env.DEPLOY_PRIME_URL || 'https://deploy-preview-1--efitrix-recovery-preview.netlify.app').origin;
const images = {
  stacks: ['shop/itb-stacks.jpg', 'EFItrix Gen 3 Viper velocity stacks and fuel rail'],
  lineup: ['shop/viper-gt500-c7-z06.jpg', 'An orange Shelby GT500 between a black Viper and a blue Corvette Z06 in the EFItrix composite'],
  corvette: ['shop/c6z-lingenfelter.jpg', 'Lingenfelter Corvette Z06 on the hub dyno at EFItrix'],
  viper: ['shop/viper-special.jpg', 'Black special edition Gen 5 Viper with red pinstripes against an edited backdrop'],
  dyno: ['shop/viper-9l.jpg', 'EFItrix 9.0-liter Viper connected to the hub dyno'],
  itb: ['shop/itb-assembly.jpg', 'Two banks of individual throttle bodies for a Gen 3 Viper'],
  fuel: ['images/fuelpouring.png', 'Race fuel being poured'],
};
const pages = {
  '/shop-policies': ['Review EFItrix tuning deposits, booking deadlines, shop billing, cancellation terms and dyno fees before your visit.', 'dyno'],
  '/privacy': ['How EFItrix handles appointment details, tuning files and private links, and how to ask about your records.', 'itb'],
  '/customer-portal': ['Manage EFItrix appointments, saved vehicles, build sheets and invoices in the customer portal preview.', 'viper'],
  '/admin': ['Authorized shop access for EFItrix scheduling and vehicle records.', 'dyno'],
  '/': ['Explore EFItrix in Germansville, PA for hub and AWD dyno tuning, remote ECU calibration, cylinder head porting and race fuel selection.', 'lineup'],
  '/services': ['Compare hub, AWD and remote tuning. Get help with ECU diagnostics, intake and cylinder head porting, injector testing and engine builds.', 'corvette'],
  '/equipment': ['Compare the hub dyno and Mustang MD500 AWD chassis dyno. See how EFItrix uses a SuperFlow SF-600 flow bench and ASNU injector testing.', 'dyno'],
  '/new-products': ['See the Gen 3 Dodge Viper individual throttle body assembly and CNC valve covers from EFItrix. Both prototypes are awaiting testing in 2027.', 'itb'],
  '/our-work': ['Explore a 9.0-liter Dodge Viper, a 700 whp Corvette Z06 and a 1,070 whp F-150. Compare intake porting photos and look inside an LT4 build.', 'viper'],
  '/faq': ['Find answers about EFItrix tuning prices, dyno selection, remote sessions, build sheets, deposits, shop billing and race fuel pickup.', 'stacks'],
  '/about': ['Meet Ryan Wilson, owner and lead calibrator at EFItrix. A twin-charged car at 17 helped launch a career in tuning and airflow research.', 'dyno'],
  '/contact': ['Contact EFItrix in Germansville, Pennsylvania about tuning, dyno time, engine builds, porting, injector service or race fuel pricing.', 'lineup'],
  '/race-fuels/vp': ['Ask EFItrix about VP Racing Fuels, compare X85 with pump E85 and request pricing and availability for the blend and quantity you need.', 'fuel'],
  '/fuel-factory': ['Explore Fuel Factory race fuels with EFItrix. Review F E1 specifications, compare race and pump E85 or request a blend recommendation and quote.', 'fuel'],
  '/schedule': ['Request a quote, plan a consultation, arrange in-shop or remote dyno time, schedule a vehicle drop-off or request a change with EFItrix.', 'dyno'],
  '/request-tune': ['Send EFItrix your vehicle, ECU, fuel and goals for a hub dyno, AWD chassis dyno or remote tuning inquiry. Get help choosing the right option.', 'corvette'],
  '/tuning-prep': ['Use the printable EFItrix checklist to prepare vehicle details, mechanical checks, fuel information and logs for dyno or remote tuning.', 'dyno'],
  '/dyno': ['Download the EFItrix waiver for hub and Mustang MD500 AWD chassis dyno sessions. Mark your setup and bring one signed copy to the shop.', 'dyno'],
  '/emissions': ['Discuss your vehicle, intended use and emissions requirements with EFItrix before planning calibration work for the street or competition.', 'lineup'],
};
const escape = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const dist = new URL('../dist/', import.meta.url);
const file = path => new URL(path, dist);
const template = readFileSync(file('index.html'), 'utf8');
const routes = [];
mkdirSync(file('page-heads/'), { recursive: true });
for (const [route, label] of Object.entries(titles)) {
  const [description, photo] = pages[route];
  const [path, alt] = images[photo];
  if (!existsSync(file(path))) throw Error('Missing sharing image for ' + route);
  const title = label + ' | EFItrix';
  const url = origin + route;
  const image = origin + '/' + path;
  const tags = [
    '<title>' + escape(title) + '</title>',
    '<link rel="canonical" href="' + escape(url) + '">',
  ];
  const fields = {
    description, 'og:type': 'website', 'og:site_name': 'EFItrix', 'og:locale': 'en_US',
    'og:title': title, 'og:description': description, 'og:url': url, 'og:image': image, 'og:image:alt': alt,
    'twitter:card': 'summary_large_image', 'twitter:title': title, 'twitter:description': description,
    'twitter:image': image, 'twitter:image:alt': alt,
  };
  for (const [key, value] of Object.entries(fields)) {
    const attribute = key.startsWith('og:') ? 'property' : 'name';
    tags.push('<meta ' + attribute + '="' + key + '" content="' + escape(value) + '">');
  }
  const output = route === '/' ? 'index.html' : 'page-heads/' + route.slice(1).replaceAll('/', '-') + '.html';
  const html = template.replace(/<meta name="description"[^>]*>/, '').replace(/<title>.*?<\/title>/, tags.join('\n    '));
  writeFileSync(file(output), html);
  if (route !== '/') routes.push(route + ' /' + output + ' 200');
}
writeFileSync(file('_redirects'), [...routes, '/* /index.html 404', ''].join('\n'));

// Check the output served to non-JavaScript clients, including the nested VP path.
const descriptions = new Set();
for (const route of Object.keys(titles)) {
  const target = route === '/' ? 'index.html' : routes.find(rule => rule.startsWith(route + ' ')).split(' ')[1].slice(1);
  const html = readFileSync(file(target), 'utf8');
  const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
  if (!description || descriptions.has(description) || !html.includes('noindex, nofollow') ||
      !html.includes('property="og:url" content="' + origin + route + '"') ||
      !html.includes('name="twitter:image"') || !html.includes('<title>' + escape(titles[route]) + ' | EFItrix</title>')) {
    throw Error('Invalid preview tags for ' + route);
  }
  descriptions.add(description);
}
console.log('Verified search and social tags for ' + descriptions.size + ' routes at ' + origin);
