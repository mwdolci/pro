const container = document.getElementById('skills-content');
const status = document.getElementById('skills-status');
const dataUrl = new URL('../data/skills.json', import.meta.url);

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function appendList(parent, values, label, className) {
  const items = (values ?? []).map((value) => value.trim()).filter(Boolean);
  if (!items.length) return;

  const list = element('ul', null, className);
  list.setAttribute('role', 'list');
  list.setAttribute('aria-label', label);
  for (const item of items) list.append(element('li', item));
  parent.append(list);
}

function renderDomain(domain) {
  const card = element('section', null, 'skills-card');
  card.append(element('h2', domain.title));
  if (domain.description?.trim()) {
    card.append(element('p', domain.description, 'skills-description'));
  }

  appendList(card, domain.skills, 'Compétences', 'skills-list');
  appendList(card, domain.technologies, 'Technologies', 'skills-technologies');
  return card;
}

function renderLanguages(languages) {
  const section = element('section', null, 'skills-languages');
  section.append(element('h2', 'Langues'));
  const list = element('ul');
  list.setAttribute('role', 'list');

  for (const { name, level } of languages) {
    const item = element('li');
    item.append(element('span', name));
    if (level?.trim()) item.append(element('span', level, 'skills-language-level'));
    list.append(item);
  }

  section.append(list);
  return section;
}

async function loadSkills() {
  status.textContent = 'Chargement des compétences…';

  try {
    const response = await fetch(dataUrl);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const { domains = [], languages = [] } = await response.json();
    const content = document.createDocumentFragment();

    if (domains.length) {
      const grid = element('div', null, 'skills-grid');
      grid.append(...domains.map(renderDomain));
      content.append(grid);
    }

    if (languages.length) content.append(renderLanguages(languages));
    container.replaceChildren(content);
    status.textContent = '';
  } catch {
    status.textContent = 'Les compétences sont momentanément indisponibles. Rechargez la page pour réessayer.';
  }
}

loadSkills();
