const dialog = document.querySelector('#preview');
const frameHost = document.querySelector('#preview-frame');
const title = document.querySelector('#preview-title');
const fullPage = document.querySelector('#preview-open');
let trigger;
for (const button of document.querySelectorAll('[data-preview]')) {
  button.addEventListener('click', () => {
    trigger = button;
    const url = `https://ogdevhq.github.io/${button.dataset.preview}/`;
    const frame = document.createElement('iframe');
    frame.title = `${button.dataset.title} interactive demo`;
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
