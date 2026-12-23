import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse, parseFragment, serialize, serializeOuter } from 'parse5';
import sharp from 'sharp';

const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = resolve(project, '..');
const contentDir = join(project, 'src/content');
await mkdir(contentDir, { recursive: true });
await mkdir(join(project, 'src/data'), { recursive: true });
await mkdir(join(project, 'public/assets'), { recursive: true });

const children = node => node.childNodes || [];
const attr = (node, name) => node.attrs?.find(attribute => attribute.name === name)?.value;
const hasClass = (node, name) => (attr(node, 'class') || '').split(/\s+/).includes(name);
const find = (node, predicate) => {
  if (predicate(node)) return node;
  for (const child of children(node)) {
    const result = find(child, predicate);
    if (result) return result;
  }
};
const walk = (node, callback) => {
  callback(node);
  for (const child of children(node)) walk(child, callback);
};
const setAttr = (node, name, value) => {
  const attribute = node.attrs.find(item => item.name === name);
  if (attribute) attribute.value = value;
  else node.attrs.push({ name, value });
};
const text = node => node?.childNodes?.map(child => child.value || text(child)).join('') || '';
const serializeNodes = nodes => nodes.map(node => serializeOuter(node)).join('\n');
const files = (await readdir(source)).filter(file => file.endsWith('.html')).sort();
const dimensions = new Map();
for (const image of await readdir(join(source, 'assets/images'))) {
  if (!/\.(jpe?g|png|webp)$/i.test(image)) continue;
  const { width, height } = await sharp(join(source, 'assets/images', image)).metadata();
  dimensions.set(image, { width, height });
}
const pages = [];

for (const file of files) {
  const sourceHtml = (await readFile(join(source, file), 'utf8')).replace(/^\uFEFF/, '');
  const document = parse(sourceHtml);
  const body = find(document, node => node.tagName === 'body');
  const head = find(document, node => node.tagName === 'head');
  const menuIndex = children(body).findIndex(node => hasClass(node, 'mobile-menu'));
  const footerIndex = children(body).findIndex(node => node.tagName === 'footer');
  if (menuIndex < 0 || footerIndex <= menuIndex) throw new Error(`Could not locate content in ${file}`);

  const content = children(body).slice(menuIndex + 1, footerIndex);
  for (const node of content) walk(node, element => {
    if (element.tagName === 'img') {
      if (!element.attrs.some(item => item.name === 'loading')) setAttr(element, 'loading', 'lazy');
      setAttr(element, 'decoding', 'async');
      const imageName = decodeURIComponent((attr(element, 'src') || '').split('/').pop());
      const size = dimensions.get(imageName);
      if (size) {
        setAttr(element, 'width', String(size.width));
        setAttr(element, 'height', String(size.height));
      }
      if (imageName === 'mr newton image.jpeg') {
        setAttr(element, 'src', 'assets/images/newton-960.webp');
        setAttr(element, 'srcset', 'assets/images/newton-480.webp 480w, assets/images/newton-720.webp 720w, assets/images/newton-960.webp 960w');
        setAttr(element, 'sizes', '(max-width: 768px) 90vw, 480px');
        if (file === 'index.html') {
          setAttr(element, 'loading', 'eager');
          setAttr(element, 'fetchpriority', 'high');
        }
      }
    }
    if (hasClass(element, 'stat-num') && attr(element, 'data-count')) {
      element.childNodes = [{ nodeName: '#text', value: attr(element, 'data-count') + (attr(element, 'data-suffix') || ''), parentNode: element }];
    }
    if (element.tagName === 'a' && attr(element, 'href') === 'consult.html') {
      walk(element, child => {
        if (child.nodeName === '#text') child.value = child.value.replace(/Book Free Audit|Book a Free (?:Strategy )?Audit|Free Consultation|Book Your Free Consultation/gi, 'Book a Consultation');
      });
    }
    if (element.tagName === 'form' && attr(element, 'data-type')) {
      const notice = parseFragment('<p class="form-notice">Continue to WhatsApp to review and send your message. Your inquiry is not sent until you send it there. If WhatsApp does not open, <a href="https://wa.me/2348054666622">contact us on WhatsApp</a> or <a href="mailto:info@blisnetwork.com">email us</a>.</p>');
      for (const child of notice.childNodes) child.parentNode = element;
      element.childNodes.push(...notice.childNodes);
      const button = find(element, child => child.tagName === 'button' && attr(child, 'type') === 'submit');
      if (button) button.childNodes = [{ nodeName: '#text', value: 'Continue to WhatsApp', parentNode: button }];
    }
  });
  const track = content.map(node => find(node, element => hasClass(element, 'marquee-track'))).find(Boolean);
  if (track) {
    const logos = children(track).filter(node => hasClass(node, 'logo-item'));
    for (const logo of logos.slice(logos.length / 2)) setAttr(logo, 'aria-hidden', 'true');
  }

  let html = serializeNodes(content);
  html = html.replace(/Schedule a free strategy audit with Newton King and discover exactly how to scale your business leads and online sales\./g, 'Inquiries are free. Book a one-on-one strategy consultation with Newton King for $100 per session.');
  html = html.replace(/Get a free web audit from BLIS Network and discover how to optimize your digital conversion rate\./g, 'Contact BLIS Network about your website. Inquiries are free; strategy consultation sessions are $100.');
  html = html.replace(/Book a free strategy session[^<]*\./gi, 'Inquiries are free; a one-on-one strategy consultation costs $100 per session.');
  html = html.replace(/Submit your details and our team will contact you to confirm your session date, time, and payment\./g, 'Send your inquiry on WhatsApp to discuss your session date, time, and payment.');
  await writeFile(join(contentDir, file), html);

  const meta = name => attr(find(head, node => node.tagName === 'meta' && (attr(node, 'name') === name || attr(node, 'property') === name)) || {}, 'content') || '';
  pages.push({
    slug: file.slice(0, -5),
    title: text(find(head, node => node.tagName === 'title')),
    description: meta('description'),
    ogTitle: meta('og:title'),
    ogDescription: meta('og:description'),
    styles: children(head).filter(node => node.tagName === 'style').map(node => serializeOuter(node)).join('\n'),
  });

  if (file === 'index.html') {
    const footer = children(body)[footerIndex];
    walk(footer, element => {
      if (element.tagName === 'a' && attr(element, 'href') === '#location') setAttr(element, 'href', 'contact.html#location');
    });
    let markup = serializeOuter(footer).replace(/<a href="#">Privacy Policy<\/a>/, '');
    await writeFile(join(project, 'src/content/footer.html'), markup);
  }
}

await writeFile(join(project, 'src/data/pages.json'), JSON.stringify(pages, null, 2) + '\n');
const css = await readFile(join(source, 'assets/css/styles.css'), 'utf8');
await writeFile(join(project, 'src/styles/legacy.css'), css.replace(/^@import url\([^\n]+\);\s*/m, ''));
await cp(join(source, 'assets/images'), join(project, 'public/assets/images'), { recursive: true, filter: path => !path.endsWith('.DS_Store') });
for (const width of [480, 720, 960]) {
  await sharp(join(source, 'assets/images/mr newton image.jpeg')).resize({ width, withoutEnlargement: true }).webp({ quality: 78 }).toFile(join(project, `public/assets/images/newton-${width}.webp`));
}
await cp(join(source, 'assets/snaptik_7569588565978434836_v3.mp4'), join(project, 'public/assets/snaptik_7569588565978434836_v3.mp4'));
console.log(`Migrated ${pages.length} pages.`);