const filters = document.getElementById('project-filters');
const grid = document.getElementById('projects-grid');
const status = document.getElementById('projects-status');
const github = document.getElementById('projects-github');
const dialog = document.getElementById('project-dialog');
const dialogTitle = document.getElementById('project-dialog-title');
const dialogContent = document.getElementById('project-dialog-content');
const dataUrl = new URL('../data/projects.json', import.meta.url);
const siteUrl = new URL('../', import.meta.url);
const linkLabels = {
  github: 'GitHub',
  website: 'Site web',
  documentation: 'Documentation',
  patent: 'Brevet'
};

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

function imageFrom(source) {
  const url = resourceUrl(source?.src);
  if (!url) return null;
  const image = element('img');
  image.alt = source.alt ?? '';
  image.loading = 'lazy';
  image.decoding = 'async';
  image.src = url.href;
  return image;
}

function renderCover(source) {
  const cover = element('div', null, 'project-cover');
  const placeholder = element('span', 'Visuel à venir');
  cover.append(placeholder);
  const image = imageFrom(source);
  if (image) {
    image.addEventListener('load', () => {
      image.classList.add('project-cover-ready');
      placeholder.hidden = true;
    }, { once: true });
    image.addEventListener('error', () => image.remove(), { once: true });
    cover.append(image);
  }
  return cover;
}

function renderList(items, className) {
  const list = element('ul', null, className);
  if (className) list.setAttribute('role', 'list');
  for (const item of items) list.append(element('li', item));
  return list;
}

function appendGroup(parent, title, content) {
  const section = element('section', null, 'project-detail-group');
  section.append(element('h3', title), content);
  parent.append(section);
}

function renderGallery(project) {
  const gallery = element('div', null, 'project-gallery');
  const sources = [project.coverImage, ...(project.images ?? [])];
  for (const source of sources) {
    const image = imageFrom(source);
    if (!image) continue;
    image.addEventListener('error', () => image.remove(), { once: true });
    gallery.append(image);
  }
  return gallery;
}

function appendVideo(parent, video) {
  const url = resourceUrl(video?.src);
  if (!url) return;

  const player = element('video');
  player.controls = true;
  player.preload = 'metadata';
  player.playsInline = true;
  player.setAttribute('aria-label', video.title || 'Vidéo de démonstration');
  player.src = url.href;

  const captions = resourceUrl(video.captions);
  if (captions) {
    const track = element('track');
    track.kind = 'captions';
    track.srclang = video.captionsLanguage || 'fr';
    track.label = video.captionsLabel || 'Français';
    track.src = captions.href;
    player.append(track);
  }

  const fallback = element('a', 'Ouvrir la vidéo');
  fallback.href = url.href;
  const media = element('div', null, 'project-video');
  media.append(player, fallback);
  player.addEventListener('error', () => { player.hidden = true; }, { once: true });
  appendGroup(parent, 'Vidéo de démonstration', media);
}

function appendLinks(parent, links) {
  const list = element('ul', null, 'project-links');
  list.setAttribute('role', 'list');
  const documents = (links?.documents ?? []).map(({ label, url }) => [label, url]);
  const entries = Object.entries(linkLabels).map(([key, label]) => [label, links?.[key]]);

  for (const [label, value] of [...entries, ...documents]) {
    const url = resourceUrl(value);
    if (!label?.trim() || !url) continue;
    const item = element('li');
    const link = element('a', label);
    link.href = url.href;
    item.append(link);
    list.append(item);
  }
  if (list.childElementCount) appendGroup(parent, 'Liens et documents', list);
}

let opener;
function showProject(project, trigger) {
  const content = document.createDocumentFragment();
  const gallery = renderGallery(project);
  if (gallery.childElementCount) content.append(gallery);
  if (project.description?.trim()) content.append(element('p', project.description, 'project-summary'));

  for (const [title, value] of [['Contexte', project.context], ['Objectif', project.objective]]) {
    if (value?.trim()) appendGroup(content, title, element('p', value));
  }
  for (const [title, items, className] of [
    ['Fonctionnalités', project.features],
    [project.benefitsTitle || 'Bénéfices', project.benefits],
    ['Technologies', project.technologies, 'project-tags']
  ]) {
    if (items?.length) appendGroup(content, title, renderList(items, className));
  }

  appendVideo(content, project.video);
  appendLinks(content, project.links);
  dialogTitle.textContent = project.title;
  dialogContent.replaceChildren(content);
  opener = trigger;
  dialog.showModal();
  dialog.scrollTop = 0;
}

function renderCard(project) {
  const card = element('article', null, 'project-card');
  if (project.featured) card.classList.add('project-card-featured');
  const body = element('div', null, 'project-card-body');
  if (project.categories?.length) {
    body.append(element('p', project.categories.join(' · '), 'project-category'));
  }
  body.append(element('h2', project.title));
  const summary = project.description?.trim() || project.objective?.trim();
  if (summary) body.append(element('p', summary, 'project-summary'));
  if (project.technologies?.length) {
    const tags = renderList(project.technologies, 'project-tags');
    tags.setAttribute('aria-label', 'Technologies');
    body.append(tags);
  }
  const trigger = element('button', 'Découvrir le projet', 'project-open');
  trigger.type = 'button';
  trigger.setAttribute('aria-label', `Découvrir le projet « ${project.title} »`);
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.addEventListener('click', () => showProject(project, trigger));
  body.append(trigger);
  card.append(renderCover(project.coverImage), body);
  return card;
}

function setupFilters(categories, projects) {
  const choices = [null, ...categories].map((category) => {
    const button = element('button', category ?? 'Tous', 'project-filter');
    button.type = 'button';
    button.addEventListener('click', () => select(category));
    return { category, button };
  });

  function select(category) {
    for (const choice of choices) {
      choice.button.setAttribute('aria-pressed', String(choice.category === category));
    }
    const matches = projects.filter((project) => category === null || project.categories?.includes(category));
    grid.replaceChildren(...matches.map(renderCard));
    const count = matches.length;
    status.classList.toggle('projects-status-empty', count === 0);
    status.textContent = count ? `${count} projet${count > 1 ? 's' : ''}` : 'Aucun projet dans cette catégorie.';
  }

  filters.replaceChildren(...choices.map(({ button }) => button));
  filters.hidden = false;
  select(null);
}

function renderGitHub(value) {
  const url = resourceUrl(value);
  if (!url) return;
  const link = element('a', 'Découvrir mes autres réalisations sur GitHub');
  link.href = url.href;
  github.replaceChildren(link);
}

let pressedBackdrop = false;
dialog.addEventListener('pointerdown', (event) => { pressedBackdrop = event.target === dialog; });
dialog.addEventListener('click', (event) => {
  if (pressedBackdrop && event.target === dialog) dialog.close();
  pressedBackdrop = false;
});
dialog.addEventListener('close', () => {
  dialogContent.replaceChildren();
  opener?.focus();
  opener = null;
});

async function loadProjects() {
  status.textContent = 'Chargement des projets…';
  try {
    const response = await fetch(dataUrl);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const { categories, githubUrl, projects } = await response.json();
    const visible = projects.filter((project) => project.visible !== false).sort((a, b) =>
      Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || (a.order ?? Infinity) - (b.order ?? Infinity)
    );
    setupFilters(categories, visible);
    renderGitHub(githubUrl);
  } catch {
    status.classList.add('projects-status-empty');
    status.textContent = 'Les projets sont momentanément indisponibles. Rechargez la page pour réessayer.';
  }
}

loadProjects();
