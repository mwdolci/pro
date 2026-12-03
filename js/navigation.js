export function setupMenu() {
  const toggle = document.querySelector('.menu-toggle');
  const navigation = document.getElementById('navigation');
  const mobile = window.matchMedia('(max-width: 48rem)');

  function setExpanded(expanded) {
    toggle.setAttribute('aria-expanded', String(expanded));
    navigation.hidden = mobile.matches && !expanded;
  }

  function updateLayout() {
    const focused = document.activeElement;
    toggle.hidden = !mobile.matches;
    setExpanded(false);

    if (mobile.matches && navigation.contains(focused)) {
      toggle.focus();
    } else if (!mobile.matches && focused === toggle) {
      navigation.querySelector('[aria-current="page"]').focus();
    }
  }

  toggle.addEventListener('click', () => {
    setExpanded(toggle.getAttribute('aria-expanded') === 'false');
  });

  toggle.closest('header').addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setExpanded(false);
      toggle.focus();
    }
  });

  mobile.addEventListener('change', updateLayout);
  updateLayout();
}
