import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { titles } from '../src/site.mjs';

// Static HTML lets link previews read the page before React starts.
// Use the stable PR alias, not an individual deploy ID or the live domain.
const origin = new URL(process.env.DEPLOY_PRIME_URL || 'https://deploy-preview-1--efitrix-recovery-preview.netlify.app').origin;
const images = {
  camaro: ['shop/camaro-ls3.jpg', '1968 Camaro with a 416 CI EFItrix engine on the hub dyno'],
  contact: ['shop/gen4-nitrous.jpg', 'Orange Gen 4 Viper on the dyno at EFItrix'],
  schedule: ['shop/s550-turbo.jpg', 'Single-turbo Mustang in the EFItrix shop'],
  vp: ['images/vp-drums.jpg', 'VP Racing Fuels drums'],
  portal: ['shop/shelby-viper-portal.jpg', 'Shelby GT500 and Dodge Viper outside EFItrix'],
  equipment: ['shop/blue-gen2.jpg', 'Blue Gen 2 Dodge Viper on the hub dyno'],
  prep: ['shop/chevy-ss.jpg', 'Supercharged Chevrolet SS engine bay'],
  about: ['shop/two-snakes.jpg', 'Dodge Viper and Shelby GT500 outside the shop'],
  policy: ['shop/havik-viper-9l.jpg', 'Twin-turbo Viper on the EFItrix hub dyno'],
  detail: ['shop/cover-coil.jpg', 'Ignition coil fitted to a billet Viper valve cover'],
  stacks: ['shop/itb-stacks.jpg', 'EFItrix Gen 3 Viper velocity stacks and fuel rail'],
  lineup: ['shop/viper-gt500-c7-z06.jpg', 'An orange Shelby GT500 between a black Viper and a blue Corvette Z06 in the EFItrix composite'],
  corvette: ['shop/c6z-lingenfelter.jpg', 'Lingenfelter Corvette Z06 on the hub dyno at EFItrix'],
  viper: ['shop/viper-special.jpg', 'Black special edition Gen 5 Viper with red pinstripes against an edited backdrop'],
  dyno: ['shop/viper-9l.jpg', 'EFItrix 9.0-liter Viper connected to the hub dyno'],
  itb: ['shop/itb-assembly.jpg', 'Two banks of individual throttle bodies for a Gen 3 Viper'],
  fuel: ['images/fuelpouring.png', 'Race fuel being poured'],
};
const pages = {
  '/shop-policies': ['Review EFItrix tuning deposits, booking deadlines, shop billing, cancellation terms and dyno fees before your visit.', 'policy'],
  '/privacy': ['How EFItrix handles appointment details, tuning files and private links, and how to ask about your records.', 'detail'],
  '/customer-portal': ['Manage EFItrix appointments, saved vehicles, build sheets and invoices in the customer portal preview.', 'portal'],
  '/admin': ['Authorized shop access for EFItrix scheduling and vehicle records.', 'dyno'],
  '/': ['Explore EFItrix in Germansville, PA for hub and AWD dyno tuning, remote ECU calibration, cylinder head porting and race fuel selection.', 'lineup'],
  '/services': ['Compare hub dyno, AWD and remote tuning. Explore EFItrix engine builds, head porting, injector testing, standalone ECUs and race car wiring.', 'camaro'],
  '/equipment': ['Compare the hub dyno and Mustang MD500 AWD chassis dyno. See how EFItrix uses a SuperFlow SF-600 flow bench and ASNU injector testing.', 'equipment'],
  '/new-products': ['See EFItrix Gen 3 Viper prototypes, including individual throttles, billet valve covers and 6-stage NA and 7-stage turbo dry sump systems.', 'itb'],
  '/our-work': ['Explore a 9.0-liter Dodge Viper, a 700 whp Corvette Z06 and a 1,070 whp F-150. Compare intake porting photos and look inside an LT4 build.', 'viper'],
  '/faq': ['Find answers about EFItrix tuning prices, dyno selection, remote sessions, build sheets, deposits, shop billing and race fuel pickup.', 'stacks'],
  '/about': ['Meet Ryan Wilson, owner and lead calibrator at EFItrix. A twin-charged car at 17 helped launch a career in tuning and airflow research.', 'about'],
  '/contact': ['Contact EFItrix in Germansville, Pennsylvania about tuning, dyno time, engine builds, porting, injector service or race fuel pricing.', 'contact'],
  '/race-fuels/vp': ['Check C85 and Nitro 50-50 stock at EFItrix in Germansville, PA. Allow about one week for special orders of other VP Racing Fuels.', 'vp'],
  '/fuel-factory': ['Check Fuel Factory stock and pickup in Germansville, PA. Compare race E85 with pump E85 or request a blend recommendation and quote.', 'fuel'],
  '/schedule': ['Request a quote, plan a consultation, arrange in-shop or remote dyno time, schedule a vehicle drop-off or request a change with EFItrix.', 'schedule'],
  '/request-tune': ['Choose hub dyno, AWD or remote tuning. Review deposits, request a startup base file or schedule a 15-minute consultation with EFItrix.', 'corvette'],
  '/tuning-prep': ['Use the printable EFItrix checklist to prepare vehicle details, mechanical checks, fuel information and logs for dyno or remote tuning.', 'prep'],
  '/dyno': ['Review the combined hub and AWD chassis dyno waiver. Download the PDF or try the electronic signature demo with a sample appointment.', 'dyno'],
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
