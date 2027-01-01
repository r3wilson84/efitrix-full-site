import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { titles } from '../src/site.mjs';

// Normal builds always emit noindex pages. The launch rehearsal is offline only.
const previewOrigin = 'https://deploy-preview-1--efitrix-recovery-preview.netlify.app';
const launchOrigin = 'https://efitrix.com';
const site = fileURLToPath(new URL('../', import.meta.url));
// Any future route stays excluded until it is explicitly cleared for search.
const searchable = new Set(['/', '/services', '/equipment', '/new-products', '/our-work', '/faq', '/about',
  '/contact', '/race-fuels/vp', '/fuel-factory', '/schedule', '/request-tune', '/tuning-prep',
  '/dyno', '/emissions', '/shop-policies', '/privacy']);
const privateRoutes = new Set(Object.keys(titles).filter(route => !searchable.has(route)));
const sensitiveQueries = {
  '/request-tune': ['portal', 'visit', 'checkout', 'demo', 'trial'],
  '/dyno': ['demo'],
};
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
  '/customer-portal': ['Manage saved EFItrix appointments, review build sheets and access tuning files through a private sign-in link.', 'portal'],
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
  '/dyno': ['Read the EFItrix waiver for hub and AWD chassis dyno sessions, review the terms before your visit or download a PDF copy.', 'dyno'],
  '/emissions': ['Discuss your vehicle, intended use and emissions requirements with EFItrix before planning calibration work for the street or competition.', 'lineup'],
};
const escape = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const routeFile = route => route === '/' ? 'index.html' : 'page-heads/' + route.slice(1).replaceAll('/', '-') + '.html';
const read = path => readFileSync(path,'utf8');

// Use only the phone, city, logo and social profile published in SiteLayout.
// Appointment start times are not the shop's business hours.
const business = {
  '@context':'https://schema.org', '@type':'Organization', name:'EFItrix', url:launchOrigin+'/',
  telephone:'+14846331483', logo:launchOrigin+'/assets/efitrix-logo.png',
  address:{'@type':'PostalAddress', addressLocality:'Germansville', addressRegion:'PA', addressCountry:'US'},
  sameAs:['https://www.instagram.com/efitrix_tuning'],
};
function page(template, tags, indexable=false, privatePage=false) {
  const directives = '<meta name="robots" content="'+(indexable?'index, follow':'noindex, nofollow')+'" />';
  return template.replace(/\s*<(?:meta (?:name="(?:twitter:[^"]+|description|referrer)"|property="og:[^"]+")|link rel="canonical")[^>]*>/g,'')
    .replace(/<meta name="robots"[^>]*>/, directives +
      (privatePage?'\n    <meta name="referrer" content="no-referrer" />':''))
    .replace(/<title>.*?<\/title>/, tags.join('\n    '));
}

function publicTags(route, origin, rehearsal) {
  const title = titles[route]+' | EFItrix';
  const [description, photo] = pages[route];
  const [path, alt] = images[photo];
  const url = origin+route, image = origin+'/'+path;
  const tags = [
    '<title>'+escape(title)+'</title>',
    '<link rel="canonical" href="'+escape(url)+'">',
  ];
  const fields = {
    description, 'og:type':'website', 'og:site_name':'EFItrix', 'og:locale':'en_US',
    'og:title':title, 'og:description':description, 'og:url':url, 'og:image':image, 'og:image:alt':alt,
    'og:image:type':path.endsWith('.png')?'image/png':'image/jpeg',
    'twitter:card':'summary_large_image', 'twitter:title':title, 'twitter:description':description,
    'twitter:image':image, 'twitter:image:alt':alt,
  };
  for (const [key, value] of Object.entries(fields)) {
    const attribute = key.startsWith('og:')?'property':'name';
    tags.push('<meta '+attribute+'="'+key+'" content="'+escape(value)+'">');
  }
  if (rehearsal && route === '/') tags.push('<script type="application/ld+json">'+JSON.stringify(business)+'</script>');
  return tags;
}

// Return the files in memory for tests. No environment variable enables indexing.
// In the rehearsal, private links and demo views have no canonical or sharing URL.
export function headFiles(template, rehearsal=false) {
  const files = new Map(), routes = [], urls = [];
  const origin = rehearsal?launchOrigin:previewOrigin;
  if (!template.includes('noindex, nofollow') || !template.includes('<title>')) throw Error('Missing safe HTML template');
  for (const route of Object.keys(titles)) {
    const hidden = privateRoutes.has(route);
    const tags = rehearsal && hidden ? ['<title>'+escape(titles[route])+' | EFItrix</title>'] : publicTags(route,origin,rehearsal);
    const path = routeFile(route);
    files.set(path,page(template,tags,rehearsal&&!hidden,hidden||!!sensitiveQueries[route]));
    if (!hidden) urls.push(origin+route);
    if (rehearsal) for (const key of sensitiveQueries[route]||[]) {
      routes.push(route+' '+key+'=:'+key+' /page-heads/private.html 200');
    }
    if (route!=='/') routes.push(route+' /'+path+' 200');
  }
  if (rehearsal) {
    files.set('page-heads/private.html',page(template,['<title>Private visit | EFItrix</title>'],false,true));
    files.set('404.html',page(template,['<title>Page not found | EFItrix</title>']));
    files.set('_headers',[...privateRoutes,'/__forms.html','/page-heads/private.html','/404.html'].map(path=>
      path+'\n  X-Robots-Tag: noindex, nofollow\n  Referrer-Policy: no-referrer\n').join(''));
    files.set('robots.txt','User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n');
    files.set('sitemap.xml',['<?xml version="1.0" encoding="UTF-8"?>','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls.map(url=>'  <url><loc>'+escape(url)+'</loc></url>'),'</urlset>',''].join('\n'));
  }
  files.set('_redirects',[...routes,rehearsal?'/* /404.html 404':'/* /index.html 404',''].join('\n'));
  return files;
}

function emitAndCheck(folder, rehearsal) {
  const assets = rehearsal?join(site,'public'):folder;
  const template = read(join(rehearsal?site:folder,'index.html'));
  const files = headFiles(template,rehearsal);
  const file = name => join(folder,name);
  if (!rehearsal && (!/\/\*\s+X-Robots-Tag:\s*noindex,\s*nofollow/i.test(read(file('_headers'))) ||
    existsSync(file('sitemap.xml')))) throw Error('Preview must remain unindexed without a sitemap.');
  mkdirSync(file('page-heads'),{recursive:true});
  for (const [name,content] of files) writeFileSync(file(name),content);
  const descriptions = new Set(), photos = new Set();
  const origin = rehearsal?launchOrigin:previewOrigin;
  for (const route of Object.keys(titles)) {
    const html = read(file(routeFile(route)));
    const hidden = privateRoutes.has(route);
    if (html.includes('noindex, nofollow')!==(!rehearsal||hidden) ||
        !html.includes('<title>'+escape(titles[route])+' | EFItrix</title>')) throw Error('Invalid title or robots tag at '+route);
    if (rehearsal && hidden) continue;
    const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
    const image = images[pages[route][1]][0];
    if (!existsSync(join(assets,image))) throw Error('Missing sharing image for '+route);
    if (!description || descriptions.has(description) || !html.includes('property="og:url" content="'+origin+route+'"') ||
        !html.includes('rel="canonical" href="'+origin+route+'"') || !html.includes('name="twitter:image" content="'+origin+'/'+image+'"')) {
      throw Error('Invalid search or social tags for '+route);
    }
    descriptions.add(description);
    photos.add(image);
  }
  if (rehearsal && !existsSync(join(assets,'assets/efitrix-logo.png'))) throw Error('Missing organization logo');
  console.log((rehearsal?'Offline rehearsal':'Noindex preview')+' · '+descriptions.size+' distinct descriptions, '+photos.size+' sharing images at '+origin);
}

function launchAudit() {
  // Never write launch files to the preview, a caller-specified path, or a publish directory.
  const root = resolve(tmpdir());
  const scratch = mkdtempSync(join(root,'efitrix-seo-'));
  if (dirname(scratch)!==root) throw Error('Unexpected temporary location');
  try {
    emitAndCheck(scratch,true);
    const sitemap=read(join(scratch,'sitemap.xml'));
    if (/netlify\.app|\/admin|customer-portal|[?#](?:visit|portal|demo|access|checkout)=/i.test(sitemap)) throw Error('Unexpected private sitemap URL');
    console.log('Offline sitemap and robots.txt verified. No publication or indexing changes.');
  } finally {
    rmSync(scratch,{recursive:true,force:true});
  }
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  if (process.argv.length===2) emitAndCheck(join(site,'dist'),false);
  else if (process.argv.length===3 && process.argv[2]==='--launch-audit') launchAudit();
  else throw Error('Use --launch-audit for an isolated, offline rehearsal.');
}
