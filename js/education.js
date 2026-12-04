const container = document.getElementById('education-content');
const status = document.getElementById('education-status');
const dataUrl = new URL('../data/education.json', import.meta.url);
const siteUrl = new URL('../', import.meta.url);
const documentLabels = new Map([
  ['certificate', 'Consulter le certificat'],
  ['diploma', 'Consulter le diplôme'],
  ['apprenticeship', 'Certificat d’apprentissage'],
  ['cfc', 'CFC de polymécanicien'],
  ['professionalDevelopment', 'Justificatifs autres perfectionnements']
]);

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function resourceUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null;

  try {
    const url = new URL(value, siteUrl);
    const localHttp = url.protocol === 'http:' && url.origin === siteUrl.origin;
    return url.protocol === 'https:' || localHttp ? url : null;
  } catch {
    return null;
  }
}

function institution(entry) {
  const name = element('p', entry.institution, 'education-institution');
  const url = resourceUrl(entry.logo);
  if (!url) return name;

  const logo = element('img', null, 'education-logo');
  logo.alt = '';
  logo.width = 32;
  logo.height = 32;
  logo.hidden = true;
  logo.addEventListener('load', () => { logo.hidden = false; }, { once: true });
  logo.addEventListener('error', () => logo.remove(), { once: true });
  logo.src = url.href;
  name.prepend(logo);
  return name;
}

function appendDocument(details, documentEntry, title) {
  const label = documentLabels.get(documentEntry?.type);
  const url = resourceUrl(documentEntry?.url);
  if (!label || !url) return;

  const link = element('a', label, 'education-document');
  link.href = url.href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.setAttribute('aria-label', `${label} — ${title} (nouvel onglet)`);
  details.append(link);
}

function renderEntry(entry, panelId) {
  const row = element('li', null, 'education-row');
  if (entry.featured) row.classList.add('education-row-featured');

  const details = element('div', null, 'education-details');
  const heading = element('div', null, 'education-heading');
  heading.append(element('h3', entry.title));
  if (entry.status?.trim()) heading.append(element('span', entry.status, 'education-badge'));
  details.append(heading);
  if (entry.description?.trim()) {
    details.append(element('p', entry.description, 'education-description'));
  }
  row.append(element('p', entry.period, 'education-period'), institution(entry), details);

  const content = element('div', null, 'education-course-content');
  content.append(element('p', entry.content || 'Texte à saisir'));
  const documents = element('div', null, 'education-documents');
  for (const documentEntry of entry.documents ?? [entry.document]) {
    appendDocument(documents, documentEntry, entry.title);
  }
  if (documents.childElementCount) content.append(documents);
  content.id = panelId;
  content.hidden = true;

  const trigger = element('button', null, 'education-toggle');
  trigger.type = 'button';
  trigger.setAttribute('aria-controls', panelId);
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-label', `Contenu de la formation « ${entry.title} »`);
  trigger.addEventListener('click', () => {
    const expanded = content.hidden;
    content.hidden = !expanded;
    trigger.setAttribute('aria-expanded', String(expanded));
  });
  row.append(trigger, content);

  return row;
}

function renderSection({ title, entries, documents }, sectionIndex) {
  const section = element('section', null, 'education-section');
  const list = element('ul', null, 'education-list');
  list.setAttribute('role', 'list');
  list.append(...entries.map((entry, index) => renderEntry(entry, `education-course-${sectionIndex}-${index}`)));
  section.append(element('h2', title), list);
  for (const documentEntry of documents ?? []) appendDocument(section, documentEntry, title);
  return section;
}

async function loadEducation() {
  status.textContent = 'Chargement des formations…';

  try {
    const response = await fetch(dataUrl);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const { sections } = await response.json();
    container.replaceChildren(...sections.filter((section) => section.entries.length).map(renderSection));
    status.textContent = '';
  } catch {
    status.textContent = 'Les formations sont momentanément indisponibles. Rechargez la page pour réessayer.';
  }
}

loadEducation();
