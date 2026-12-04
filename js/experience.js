const timeline = document.getElementById('experience');
const status = document.getElementById('experience-status');
const dataUrl = new URL('../data/experience.json', import.meta.url);
const siteUrl = new URL('../', import.meta.url);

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
    const isLocalHttp = url.protocol === 'http:' && url.origin === siteUrl.origin;
    return url.protocol === 'https:' || isLocalHttp ? url : null;
  } catch {
    return null;
  }
}

function period(start, end) {
  const label = element('p', null, 'experience-period');
  const first = element('time', String(start));
  first.dateTime = String(start);
  label.append(first);

  if (start !== end) {
    label.append(' – ');
    if (end === null) {
      label.append('Aujourd’hui');
    } else {
      const last = element('time', String(end));
      last.dateTime = String(end);
      label.append(last);
    }
  }

  return label;
}

function organizationPeriod(roles) {
  const start = Math.min(...roles.map((role) => role.start));
  const end = roles.some((role) => role.end === null)
    ? null
    : Math.max(...roles.map((role) => role.end));

  return { start, end };
}

function appendCategories(parent, categories, heading) {
  for (const category of categories ?? []) {
    if (!category.items?.length) continue;

    const group = element('div', null, 'experience-category');
    if (category.title) group.append(element(heading, category.title));

    const list = element('ul');
    for (const item of category.items) list.append(element('li', item));
    group.append(list);
    parent.append(group);
  }
}

function appendLinks(parent, links) {
  const list = element('ul', null, 'experience-links');

  for (const entry of links ?? []) {
    const url = resourceUrl(entry.url);
    if (!url || !entry.label?.trim()) continue;

    const item = element('li');
    const link = element('a', entry.label);
    link.href = url.href;
    item.append(link);
    list.append(item);
  }

  if (list.childElementCount) parent.append(list);
}

function renderRole(role) {
  const item = element('li', null, 'experience-role');
  const heading = element('div', null, 'experience-heading');
  heading.append(element('h4', role.title), period(role.start, role.end));
  item.append(heading);
  appendCategories(item, role.categories, 'h5');
  appendLinks(item, role.links);
  return item;
}

function renderOrganization(organization) {
  const item = element('li', null, 'experience-organization');
  const heading = element('div', null, 'experience-heading experience-organization-heading');
  const name = element('h3');
  const websiteUrl = resourceUrl(organization.website);
  if (websiteUrl) {
    const link = element('a', organization.name, 'experience-website');
    link.href = websiteUrl.href;
    name.append(link);
  } else {
    name.textContent = organization.name;
  }
  const logoUrl = resourceUrl(organization.logo);

  if (logoUrl) {
    const image = element('img', null, 'experience-logo');
    image.alt = '';
    image.width = 40;
    image.height = 40;
    image.hidden = true;
    image.addEventListener('load', () => { image.hidden = false; }, { once: true });
    image.addEventListener('error', () => image.remove(), { once: true });
    image.src = logoUrl.href;
    name.prepend(image);
  }

  const dates = organizationPeriod(organization.roles);
  heading.append(name, period(dates.start, dates.end));
  item.append(heading);

  if (Object.hasOwn(organization, 'attestationUrl')) {
    const url = resourceUrl(organization.attestationUrl);
    if (url) {
      appendLinks(item, [{ label: organization.attestationLabel || 'Consulter l’attestation', url: url.href }]);
    } else {
      item.append(element('p', 'Attestation · Lien à venir', 'experience-attestation-pending'));
    }
  }

  const roles = element('ol', null, 'experience-roles');
  roles.setAttribute('role', 'list');
  for (const role of [...organization.roles].sort((a, b) => b.start - a.start)) {
    roles.append(renderRole(role));
  }
  item.append(roles);

  if (organization.highlights) {
    const highlights = element('div', null, 'experience-highlights');
    highlights.append(element('h4', organization.highlights.title));
    appendCategories(highlights, organization.highlights.categories, 'h5');
    item.append(highlights);
  }

  appendLinks(item, organization.links);
  return item;
}

function renderSection(section, index) {
  const container = element('section', null, 'experience-section');
  const heading = element('h2', section.title);
  heading.id = `experience-section-${index + 1}`;
  container.setAttribute('aria-labelledby', heading.id);

  const entries = element('ol', null, 'experience-timeline');
  entries.setAttribute('role', 'list');
  const organizations = section.organizations
    .map((organization) => ({ organization, ...organizationPeriod(organization.roles) }))
    .sort((a, b) => (b.end ?? Infinity) - (a.end ?? Infinity) || b.start - a.start);

  for (const { organization } of organizations) entries.append(renderOrganization(organization));
  container.append(heading, entries);
  return container;
}

async function loadExperience() {
  status.textContent = 'Chargement du parcours…';

  try {
    const response = await fetch(dataUrl);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const { sections } = await response.json();
    timeline.replaceChildren(...sections.map(renderSection));
    status.textContent = '';
  } catch {
    status.textContent = 'Le parcours est momentanément indisponible. Rechargez la page pour réessayer.';
  }
}

loadExperience();
