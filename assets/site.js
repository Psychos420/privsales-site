(() => {
  // Clickjacking guard: never render inside a foreign frame
  if (window.top !== window.self) {
    try { window.top.location.replace(window.location.href); } catch (_) {}
    document.documentElement.style.display = 'none';
    return;
  }
  const UI = {
    en: {
      menu: 'MENU', close: 'CLOSE',
      invalid: 'Please fill in name, company and a valid business email.',
      thanks: 'Thanks! Your email app should open now.',
      subject: 'Inquiry: ', n: 'Name', c: 'Company', e: 'Email', t: 'Interested in', l: 'Preferred language'
    },
    de: {
      menu: 'MENÜ', close: 'SCHLIESSEN',
      invalid: 'Bitte Name, Unternehmen und eine gültige geschäftliche E-Mail angeben.',
      thanks: 'Danke! Ihr E-Mail-Programm sollte sich jetzt öffnen.',
      subject: 'Anfrage: ', n: 'Name', c: 'Unternehmen', e: 'E-Mail', t: 'Interesse', l: 'Bevorzugte Sprache'
    }
  };
  const DE = window.I18N_DE || { text: {}, meta: {} };
  let lang = 'en';
  let T = UI.en;

  const header = document.getElementById('top');
  const toggle = document.querySelector('.toggle');
  const menu = document.getElementById('menu');
  const metaDesc = document.querySelector('meta[name="description"]');
  const msg = document.getElementById('f-msg');

  // Remember the English originals once, so switching back is lossless
  const nodes = [...document.querySelectorAll('[data-i18n]')];
  nodes.forEach(el => { el.dataset.en = el.innerHTML; });
  const EN_META = { title: document.title, description: metaDesc ? metaDesc.content : '', placeholder: msg ? msg.placeholder : '' };

  const store = {
    get() { try { return localStorage.getItem('ps-lang'); } catch (_) { return null; } },
    set(v) { try { localStorage.setItem('ps-lang', v); } catch (_) {} }
  };

  function setLang(next, save) {
    lang = next === 'de' ? 'de' : 'en';
    T = UI[lang];
    const de = lang === 'de';
    nodes.forEach(el => {
      const v = de ? DE.text[el.dataset.i18n] : el.dataset.en;
      if (v != null && el.innerHTML !== v) el.innerHTML = v;
    });
    const m = de ? DE.meta : EN_META;
    const sub = document.body.dataset.page; // sub-pages keep their own title/description
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-only]').forEach(el => { el.hidden = el.dataset.only !== lang; });
    document.title = sub ? (de ? document.body.dataset.titleDe : EN_META.title) : m.title;
    if (metaDesc && !sub) metaDesc.content = m.description;
    if (msg) msg.placeholder = m.placeholder;
    document.querySelectorAll('.lang [data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    toggle.textContent = toggle.getAttribute('aria-expanded') === 'true' ? T.close : T.menu;
    const sel = document.getElementById('f-lang');
    if (sel) sel.selectedIndex = de ? 1 : 0;
    const note = document.getElementById('formNote');
    if (note) note.style.color = '';
    if (save) store.set(lang);
  }

  document.querySelectorAll('.lang [data-lang]').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang, true)));

  // Initial language: ?lang= > saved choice > browser language
  const q = new URLSearchParams(location.search).get('lang');
  const initial = (q === 'de' || q === 'en') ? q : (store.get() || ((navigator.language || '').toLowerCase().startsWith('de') ? 'de' : 'en'));
  if (initial !== 'en') setLang(initial, false);

  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 30);
  onScroll(); window.addEventListener('scroll', onScroll, { passive: true });

  const setMenu = open => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? T.close : T.menu;
    menu.classList.toggle('open', open);
    header.classList.toggle('menu-open', open);
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  menu.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', () => setMenu(false)));

  // Only one service open at a time
  const svcs = document.querySelectorAll('.svc');
  svcs.forEach(d => d.addEventListener('toggle', () => { if (d.open) svcs.forEach(o => o !== d && (o.open = false)); }));

  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .1 });
  document.querySelectorAll('.rv').forEach(el => io.observe(el));

  // Contact form -> mailto (no backend needed)
  const form = document.getElementById('contactForm');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target, note = document.getElementById('formNote');
    if (!f.name.value.trim() || !f.company.value.trim() || !f.email.value || !f.email.checkValidity()) {
      note.textContent = T.invalid; note.style.color = '#ff6b66'; return;
    }
    const body = `${T.n}: ${f.name.value}\n${T.c}: ${f.company.value}\n${T.e}: ${f.email.value}\n${T.t}: ${f.topic.value}\n${T.l}: ${f.language.value}\n\n${f.message.value}`;
    window.location.href = 'mailto:info@privsales.com?subject=' + encodeURIComponent(T.subject + f.topic.value) + '&body=' + encodeURIComponent(body);
    note.textContent = T.thanks; note.style.color = '';
  });

  document.getElementById('yr').textContent = new Date().getFullYear();
})();
