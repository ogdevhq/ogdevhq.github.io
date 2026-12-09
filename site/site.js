// Translations: English stays in the HTML; i18n/<lang>.json replaces every tagged string.
const root = document.documentElement;
const languages = ['en', 'es', 'zh', 'ja', 'ko', 'de'];
let english;
let strings = {};
const loadStrings = lang => fetch(`i18n/${lang}.json`).then(r => (r.ok ? r.json() : {})).catch(() => ({}));
const translate = () => {
  for (const el of document.querySelectorAll('[data-i18n]')) if (strings[el.dataset.i18n]) el.textContent = strings[el.dataset.i18n];
  for (const el of document.querySelectorAll('[data-i18n-attr]')) {
    const [attr, key] = el.dataset.i18nAttr.split(':');
    if (strings[key]) el.setAttribute(attr, strings[key]);
  }
};
// A saved choice wins; otherwise the first browser language we support; otherwise English.
const pickLanguage = () => {
  try { const saved = localStorage.getItem('lang'); if (languages.includes(saved)) return saved; } catch {}
  for (const tag of navigator.languages || [navigator.language]) {
    const base = tag.toLowerCase().split('-')[0];
    if (languages.includes(base)) return base;
  }
  return 'en';
};
const langToggle = document.querySelector('#lang-toggle');
const langMenu = document.querySelector('#lang-menu');
let wantedLanguage;
const applyLanguage = async lang => {
  wantedLanguage = lang;
  english ??= await loadStrings('en');
  const loaded = lang === 'en' ? english : { ...english, ...(await loadStrings(lang)) };
  if (lang !== wantedLanguage) return; // a newer choice arrived while this one loaded
  strings = loaded;
  root.lang = lang === 'zh' ? 'zh-Hans' : lang;
  translate();
  for (const button of langMenu.querySelectorAll('[data-lang]')) button.setAttribute('aria-current', button.dataset.lang === lang);
};
const setMenu = open => {
  langMenu.hidden = !open;
  langToggle.setAttribute('aria-expanded', open);
};
langToggle.addEventListener('click', () => setMenu(langMenu.hidden));
langMenu.addEventListener('click', event => {
  const choice = event.target.closest('[data-lang]');
  if (!choice) return;
  setMenu(false);
  langToggle.focus();
  try { localStorage.setItem('lang', choice.dataset.lang); } catch {}
  applyLanguage(choice.dataset.lang);
});
document.addEventListener('click', event => { if (!event.target.closest('.lang')) setMenu(false); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !langMenu.hidden) { setMenu(false); langToggle.focus(); }
});
applyLanguage(pickLanguage());

// Theme toggle: the inline script in <head> already applied the starting theme.
const themeToggle = document.querySelector('#theme-toggle');
const themeMeta = document.querySelector('meta[name="theme-color"]');
const applyTheme = theme => {
  root.dataset.theme = theme;
  // English fallback so the label is right before (or without) the translation files.
  const [key, fallback] = theme === 'light' ? ['theme.toDark', 'Switch to dark theme'] : ['theme.toLight', 'Switch to light theme'];
  themeToggle.dataset.i18nAttr = `aria-label:${key}`;
  themeToggle.setAttribute('aria-label', strings[key] || fallback);
  themeMeta?.setAttribute('content', theme === 'light' ? '#fdf6e3' : '#141110');
};
applyTheme(root.dataset.theme === 'light' ? 'light' : 'dark');
themeToggle.addEventListener('click', () => {
  const theme = root.dataset.theme === 'light' ? 'dark' : 'light';
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) root.classList.add('theme-changing');
  applyTheme(theme);
  clearTimeout(applyTheme.timer);
  applyTheme.timer = setTimeout(() => root.classList.remove('theme-changing'), 450);
  try { localStorage.setItem('theme', theme); } catch {}
});

const dialog = document.querySelector('#preview');
const frameHost = document.querySelector('#preview-frame');
const title = document.querySelector('#preview-title');
const fullPage = document.querySelector('#preview-open');
let trigger;
for (const button of document.querySelectorAll('[data-preview]')) {
  button.addEventListener('click', () => {
    trigger = button;
    const url = `https://ogdevhq.com/${button.dataset.preview}/`;
    const frame = document.createElement('iframe');
    frame.title = (strings['preview.frame'] || '{name} interactive demo').replace('{name}', button.dataset.title);
    frame.src = url;
    frame.referrerPolicy = 'no-referrer';
    title.textContent = button.dataset.title;
    fullPage.href = url;
    frameHost.replaceChildren(frame);
    dialog.showModal();
    document.querySelector('#preview-close').focus();
  });
}
document.querySelector('#preview-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => { frameHost.replaceChildren(); trigger?.focus(); });

// Hero terminal: reveal one line at a time. The full text is already in the HTML,
// so it reads correctly without JavaScript or with reduced motion.
const term = document.querySelector('#term');
if (term && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const lines = term.innerHTML.split('\n');
  term.innerHTML = '';
  let shown = 0;
  const next = () => {
    shown += 1;
    term.innerHTML = lines.slice(0, shown).join('\n');
    if (shown < lines.length) setTimeout(next, lines[shown].includes('class="p"') ? 520 : 200);
  };
  setTimeout(next, 300);
}
