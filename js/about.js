const container = document.getElementById('about-content');
const status = document.getElementById('about-status');
const dataUrl = new URL('../data/about.json', import.meta.url);
const siteUrl = new URL('../', import.meta.url);

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function visibleItems(items = []) {
  return items
    .filter((item) => item.visible !== false)
    .sort((a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER));
}

function webUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null;

  try {
    const url = new URL(value, siteUrl);
    const localHttp = url.protocol === 'http:' && url.origin === siteUrl.origin;
    return url.protocol === 'https:' || localHttp ? url : null;
  } catch {
    return null;
  }
}

function externalLink({ label, url, visible }) {
  const destination = webUrl(url);
  if (visible === false || !label?.trim() || !destination) return null;

  const link = element('a', label, 'about-link');
  link.href = destination.href;
  return link;
}

function insertImage(parent, source, className, alt = '') {
  const url = webUrl(source?.src);
  if (!url || source.visible === false) return false;

  const image = element('img', null, className);
  image.alt = source.alt ?? alt;
  image.decoding = 'async';
  image.addEventListener('load', () => parent.prepend(image), { once: true });
  image.src = url.href;
  return true;
}

function section(title, className) {
  const block = element('section', null, `about-section ${className}`);
  block.append(element('h2', title));
  return block;
}

function renderIntro({ name, portrait, biography = [], personalInformation }) {
  const block = section('À propos de moi', 'about-introduction');
  const layout = element('div', null, 'about-intro-layout');
  const details = element('div', null, 'about-intro-details');
  const paragraphs = biography.filter((paragraph) => paragraph.trim());
  const facts = visibleItems(personalInformation).filter(({ label, value }) => label?.trim() && value?.trim());

  if (paragraphs.length) {
    const bio = element('div', null, 'about-biography');
    for (const paragraph of paragraphs) bio.append(element('p', paragraph));
    details.append(bio);
  }

  if (facts.length) {
    const list = element('dl', null, 'about-facts');
    for (const { label, value } of facts) {
      const fact = element('div');
      fact.append(element('dt', label), element('dd', value));
      list.append(fact);
    }
    details.append(list);
  }

  if (details.childElementCount) layout.append(details);
  const hasPortrait = insertImage(layout, portrait, 'about-portrait', name || '');
  if (!layout.childElementCount && !hasPortrait) return null;
  block.append(layout);
  return block;
}

function renderValues(values) {
  const block = section('Valeurs personnelles', 'about-values');
  const list = element('ul', null, 'about-values-list');
  list.setAttribute('role', 'list');

  for (const { title, description } of values) {
    const item = element('li');
    item.append(element('h3', title));
    if (description?.trim()) item.append(element('p', description));
    list.append(item);
  }

  block.append(list);
  return block;
}

function renderInterests(interests) {
  const block = section('Centres d’intérêt', 'about-interests');
  const grid = element('div', null, 'about-interests-grid');

  for (const { title, description, image, link, featured } of interests) {
    const article = element('article', null, 'about-interest');
    if (featured) article.classList.add('about-interest-featured');

    const text = element('div');
    text.append(element('h3', title));
    if (description?.trim()) text.append(element('p', description));
    const anchor = link && externalLink(link);
    if (anchor) text.append(anchor);

    article.append(text);
    insertImage(article, image, 'about-interest-image');
    grid.append(article);
  }

  block.append(grid);
  return block;
}

function renderContact(contact = {}, socialLinks) {
  if (contact.visible === false) return null;

  const links = visibleItems(socialLinks).map(externalLink).filter(Boolean);
  const email = contact.email?.trim();
  if (email) {
    const link = element('a', email, 'about-link');
    link.href = `mailto:${encodeURIComponent(email).replace('%40', '@')}`;
    links.unshift(link);
  }

  if (!links.length && !contact.description?.trim()) return null;
  const block = section(contact.title || 'Contact', 'about-contact');
  if (contact.description?.trim()) block.append(element('p', contact.description));

  if (links.length) {
    const list = element('ul', null, 'about-contact-links');
    list.setAttribute('role', 'list');
    for (const link of links) {
      const item = element('li');
      item.append(link);
      list.append(item);
    }
    block.append(list);
  }

  return block;
}

async function loadAbout() {
  status.textContent = 'Chargement de la page…';
  try {
    const response = await fetch(dataUrl);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();
    const values = visibleItems(data.values).filter(({ title }) => title?.trim());
    const interests = visibleItems(data.interests).filter(({ title }) => title?.trim());
    const blocks = [];
    const intro = renderIntro(data);
    if (intro) blocks.push(intro);
    if (values.length) blocks.push(renderValues(values));
    if (interests.length) blocks.push(renderInterests(interests));
    const contact = renderContact(data.contact, data.socialLinks);
    if (contact) blocks.push(contact);
    container.replaceChildren(...blocks);
    status.textContent = '';
  } catch {
    status.textContent = 'Cette page est momentanément indisponible. Rechargez la page pour réessayer.';
  }
}

loadAbout();
