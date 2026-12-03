export async function loadFooterLinks() {
  const configUrl = new URL('../data/site.json', import.meta.url);

  try {
    const response = await fetch(configUrl);
    if (!response.ok) return;

    const { links } = await response.json();

    for (const placeholder of document.querySelectorAll('[data-link]')) {
      const key = placeholder.dataset.link;
      const value = links?.[key];
      if (typeof value !== 'string' || !URL.canParse(value)) continue;

      const url = new URL(value);
      if (url.protocol !== 'https:' && !(key === 'contact' && url.protocol === 'mailto:')) {
        continue;
      }

      const link = document.createElement('a');
      link.href = url.href;
      link.textContent = placeholder.textContent;
      placeholder.replaceWith(link);
    }
  } catch {
    // The static footer remains available if the configuration cannot be loaded.
  }
}
